#!/usr/bin/env python3
"""Lanzamiento (S-04): revisa qué falta para abrir la web a los buscadores y cambia la indexación en un solo paso.

Uso:
  python3 scripts/lanzamiento.py revisar          lista bloqueos y avisos; sale con 1 si hay bloqueos
  python3 scripts/lanzamiento.py indexar si       abre /web/ a los buscadores (se niega si hay bloqueos)
  python3 scripts/lanzamiento.py indexar no       vuelve a cerrarla (staging)

Con la indexación abierta solo entra /web/; /web/recorrido/, /web/3d/ y /web/folleto/ quedan «noindex, follow»:
se pueden compartir, pero no compiten con la portada en Google. robots.txt y sitemap.xml los arma
scripts/build_site.sh leyendo el estado de web/index.html, así que el estado vive en un solo lugar.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "web/index.html"
SUBPAGES = [ROOT / "web/recorrido/index.html", ROOT / "web/3d/index.html", ROOT / "web/folleto/index.html"]
VERCEL = ROOT / "vercel.json"
MANIFEST = ROOT / "media/manifest.json"
BRIEF = ROOT / "docs/04-brief-cliente.md"
UNITS = ROOT / "web/3d/units.json"

ROBOTS_RE = re.compile(r'<meta name="robots" content="[^"]*">')
CLOSED = "noindex, nofollow"
OPEN_MAIN = "index, follow"
OPEN_SUB = "noindex, follow"


def pending(s):
    return isinstance(s, str) and re.match(r"(PENDIENTE|PENDING)", s, re.I) is not None


def is_open():
    m = ROBOTS_RE.search(INDEX.read_text(encoding="utf-8"))
    return bool(m) and "noindex" not in m.group(0)


def canonical():
    m = re.search(r'<link rel="canonical" href="([^"]+)"', INDEX.read_text(encoding="utf-8"))
    return m.group(1) if m else ""


def review():
    blocks, notes = [], []
    copy = json.loads(MANIFEST.read_text(encoding="utf-8")).get("copy", {})

    href = copy.get("contact.href", {})
    for lang, v in href.items():
        if pending(v) or not re.match(r"(mailto:|tel:|https://)", v or "", re.I):
            blocks.append(f"manifest: contact.href.{lang} no es un canal público (mailto:, tel: o https://)")
    amen = []                                     # C-22: las amenidades sin confirmar van en un solo aviso
    for key, vals in copy.items():
        if key == "contact.href":
            continue
        if key.startswith("amen.") and any(pending(v) for v in vals.values()):
            amen.append(key.split(".")[1])
            continue
        for lang, v in vals.items():
            if pending(v):
                notes.append(f"manifest: {key}.{lang} sigue PENDIENTE (la web lo oculta)")
    if amen:
        notes.append(f"amenidades sin confirmar, la web no las muestra: {', '.join(amen)} (docs/12)")

    for n, line in enumerate(BRIEF.read_text(encoding="utf-8").splitlines(), 1):
        if "PENDIENTE:" not in line or not line.lstrip().startswith("- "):
            continue
        label = re.sub(r"^\s*-\s*", "", line.split(":")[0])[:70]
        msg = f"docs/04 línea {n}: {label}"
        (blocks if "(obligatorio)" in line else notes).append(msg)

    # C-21 · la ciudad va en dos lugares: el manifiesto (la web la oculta si está PENDIENTE) y la cabecera fija de
    # web/index.html (descripción, vista previa al compartir y datos para buscadores), que no se oculta sola
    city = copy.get("location.city", {}).get("es", "")
    head = INDEX.read_text(encoding="utf-8").split("</head>")[0]
    town = city.split(",")[0].strip()
    if pending(city) and "addressLocality" in head:
        blocks.append("web/index.html: la cabecera nombra la ciudad, pero location.city está PENDIENTE; quitarla de la descripción y del JSON-LD")
    elif town and not pending(city) and town not in head:
        notes.append(f"web/index.html: la cabecera no nombra {town}; agregarla a la descripción y al JSON-LD")

    if not json.loads(UNITS.read_text(encoding="utf-8")).get("confirmado"):
        notes.append("unidades sin confirmar: la web oculta «Residencias» (scripts/unidades.py, docs/08)")

    url = canonical()
    if not url:
        blocks.append("web/index.html no tiene <link rel=\"canonical\">")
    elif ".vercel.app" in url:
        notes.append(f"el dominio sigue siendo {url.split('/')[2]}: decidir el dominio propio antes de indexar")
    return blocks, notes


def set_robots(path, value):
    text = path.read_text(encoding="utf-8")
    if not ROBOTS_RE.search(text):
        sys.exit(f"{path.relative_to(ROOT)}: no encuentro <meta name=\"robots\">")
    path.write_text(ROBOTS_RE.sub(f'<meta name="robots" content="{value}">', text, count=1), encoding="utf-8")


def set_vercel(open_):
    """Quita o vuelve a poner solo la línea de X-Robots-Tag, sin reformatear el resto."""
    text = VERCEL.read_text(encoding="utf-8")
    line = re.compile(r'\n\s*\{ "key": "X-Robots-Tag", "value": "[^"]*" \},?')
    text = line.sub("", text)
    if not open_:
        anchor = re.search(r'"source": "/\(\.\*\)",\s*"headers": \[', text)
        if not anchor:
            sys.exit("vercel.json: no encuentro las cabeceras de /(.*)")
        indent = " " * 8
        text = text[:anchor.end()] + f'\n{indent}{{ "key": "X-Robots-Tag", "value": "{CLOSED}" }},' + text[anchor.end():]
    json.loads(text)  # sigue siendo JSON válido
    VERCEL.write_text(text, encoding="utf-8")


def main(argv):
    if len(argv) < 2 or argv[1] in ("-h", "--help"):
        print(__doc__.strip())
        return 0
    blocks, notes = review()
    if argv[1] == "revisar":
        print(f"Indexación: {'abierta' if is_open() else 'cerrada (staging)'} · canonical {canonical() or '—'}")
        print(f"Bloqueos ({len(blocks)}):" + "".join(f"\n  ✗ {b}" for b in blocks))
        print(f"Avisos ({len(notes)}):" + "".join(f"\n  · {n}" for n in notes))
        return 1 if blocks else 0
    if argv[1] == "indexar" and len(argv) >= 3 and argv[2] in ("si", "sí", "no"):
        open_ = argv[2] != "no"
        if open_ and blocks and "--forzar" not in argv:
            print("No abro la indexación: hay bloqueos. Mira «revisar» (o usa --forzar si el equipo lo decidió).")
            print("".join(f"  ✗ {b}\n" for b in blocks), end="")
            return 1
        set_robots(INDEX, OPEN_MAIN if open_ else CLOSED)
        for p in SUBPAGES:
            set_robots(p, OPEN_SUB if open_ else CLOSED)
        set_vercel(open_)
        print(f"Indexación {'abierta' if open_ else 'cerrada'}: web/index.html, recorrido, 3d, folleto y vercel.json. "
              "Corre scripts/build_site.sh para ver robots.txt y sitemap.xml.")
        return 0
    print(__doc__.strip())
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
