#!/usr/bin/env python3
"""Unidades (C-15): pasa el Excel que llena el cliente a web/3d/units.json, con revisión previa.

Uso:
  python3 scripts/unidades.py revisar  datos-cliente/angel-way.xlsx     dice qué falta o está mal; no escribe
  python3 scripts/unidades.py importar datos-cliente/angel-way.xlsx     escribe units.json si no hay errores
  python3 scripts/unidades.py vaciar                                   vuelve a «por confirmar» y oculta la sección
  opción --plano-3d-confirmado: la numeración del 3D ya se revisó contra las plantas de Baena;
         sin ella, el 3D no usa estos datos (podría pintar «vendido» el apartamento que no es)

Acepta .xlsx y .csv, sin instalar nada. La plantilla está en docs/plantillas/datos-angel-way.xlsx, hoja «Unidades».
units.json es público: los precios sin «Publicar precio = sí» y las columnas que no conoce no se copian.
"""
import csv
import json
import re
import sys
import unicodedata
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/3d/units.json"
FT2 = 10.7639
# numeración del modelo 3D ilustrativo (unitLayout en web/3d/units.js): 24 por nivel en los niveles 2 y 3
IDS_3D = [f"{lvl}{n:02d}" for lvl in (2, 3) for n in range(1, 25)]
STATES = {"disponible": "disponible", "reservado": "reservado", "reservada": "reservado", "vendido": "vendido",
          "vendida": "vendido", "por confirmar": "por-confirmar", "por-confirmar": "por-confirmar"}
VIEWS = {"exterior norte": "north", "exterior sur": "south", "patio y piscina": "patio",
         "frente a la piscina": "pool", "calle": "street"}
COLS = {"unidad": "id", "nivel": "nivel", "tipo": "tipo", "habitaciones": "habitaciones", "banos": "banos",
        "area": "area", "medida": "medida", "vista": "vista", "estado": "estado",
        "precio usd": "precio", "publicar precio": "publicar"}
NOTE = ("Lo escribe scripts/unidades.py (C-15, docs/08-unidades.md); no se edita a mano. "
        "confirmado: la web muestra «Residencias». plano_3d_confirmado: el 3D usa estos datos.")


def norm(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[*?()]", " ", s)).strip()


def sheet_part(z, name):
    """Archivo interno de la hoja con ese nombre (aunque la hayan movido), o None si no está."""
    main = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    rid = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    for sh in ET.fromstring(z.read("xl/workbook.xml")).iter(main + "sheet"):
        if norm(sh.get("name")) == norm(name):
            target = rels[sh.get(rid)]
            return target.lstrip("/") if target.startswith("/") else "xl/" + target
    return None


def read_xlsx(path, name="Unidades", only=False):
    """Hoja como lista de filas; los números llegan como float y el resto como texto.
    Si no hay una hoja con ese nombre usa la primera, o devuelve None con only=True."""
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns):
                # sin las guías fonéticas (rPh), que no son parte del texto
                shared.append("".join(t.text or "" for t in si.findall("m:t", ns) + si.findall("m:r/m:t", ns)))
        part = sheet_part(z, name)
        if not part and only:
            return None
        sheet = ET.fromstring(z.read(part or "xl/worksheets/sheet1.xml"))
    rows = []
    for row in sheet.iterfind(".//m:row", ns):
        cells = {}
        for c in row.findall("m:c", ns):
            col = 0
            for ch in re.match(r"[A-Z]+", c.get("r", "A")).group(0):
                col = col * 26 + ord(ch) - 64
            v, kind = c.find("m:v", ns), c.get("t", "n")
            if kind == "inlineStr":
                val = "".join(t.text or "" for t in c.iterfind(".//m:t", ns))
            elif v is None or v.text is None:
                continue
            elif kind == "s":
                val = shared[int(v.text)]
            else:
                val = float(v.text) if kind == "n" else v.text
            cells[col - 1] = val
        rows.append((int(row.get("r", len(rows) + 1)), [cells.get(i, "") for i in range(max(cells, default=-1) + 1)]))
    return rows


def read_csv(path):
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp1252")       # Excel en Windows
    first = text.splitlines()[0] if text.strip() else ""
    return list(enumerate(csv.reader(text.splitlines(), delimiter=";" if first.count(";") > first.count(",") else ","), 1))


def number(v):
    """Número de una celda, o None si está vacía. ValueError si no se entiende."""
    if isinstance(v, float):
        return v
    s = re.sub(r"(?i)usd|us\$|\$|ft²|ft2|m²|m2|\s", "", str(v))
    if not s:
        return None
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", s):              # 1.250 o 250,000: miles
        return float(re.sub(r"[.,]", "", s))
    if "," in s and "." in s:                                   # el último signo es el decimal
        s = s.replace("." if s.rfind(",") > s.rfind(".") else ",", "")
    return float(s.replace(",", "."))


def text(v):
    return str(int(v)) if isinstance(v, float) and v.is_integer() else str(v).strip()


def parse(path):
    rows = read_csv(path) if path.suffix.lower() == ".csv" else read_xlsx(path)
    errors, notes, units = [], [], {}
    head = next((i for i, (_, r) in enumerate(rows) if norm(r[0] if r else "") == "unidad"), None)
    if head is None:
        return {}, ["no encuentro la fila de títulos (la primera columna debe ser «Unidad»)"], []
    keys = [COLS.get(norm(h)) for h in rows[head][1]]
    ignored = [str(h) for h, k in zip(rows[head][1], keys) if h and not k]
    if ignored:
        notes.append(f"{len(ignored)} columna(s) que no conozco; no se copian: {', '.join(ignored)}")
    missing = {"id", "nivel", "estado"} - set(keys)
    if missing:
        return {}, [f"falta la columna «{m}»" for m in sorted(missing)], notes

    private = 0
    for line, raw in rows[head + 1:]:
        r = {k: v for k, v in zip(keys, raw) if k and str(v).strip()}
        if not r:
            continue
        err = lambda msg: errors.append(f"fila {line}: {msg}")
        uid = text(r.get("id", ""))
        if not uid:
            err("falta la unidad")
            continue
        if not re.fullmatch(r"[A-Za-z0-9-]{1,8}", uid):
            err(f"unidad «{uid}» no válida (letras, números y guion, hasta 8)")
            continue
        if uid in units:
            err(f"la unidad {uid} está repetida")
            continue
        num = {}
        for k, lo, hi, what in (("nivel", 1, 3, "nivel"), ("habitaciones", 0, 6, "habitaciones"),
                                ("banos", 0, 8, "baños"), ("area", 1, 20000, "área"), ("precio", 1000, 1e8, "precio")):
            if k == "habitaciones" and norm(r.get(k)) == "estudio":
                num[k] = 0
                continue
            try:
                num[k] = number(r.get(k, ""))
            except ValueError:
                err(f"{uid}: no entiendo {what} «{r[k]}»")
                num[k] = None
                continue
            if num[k] is not None and not lo <= num[k] <= hi:
                err(f"{uid}: {what} {num[k]:g} fuera de rango")
        if "nivel" not in r:
            err(f"{uid}: falta el nivel")
        for k, what in (("nivel", "nivel"), ("habitaciones", "habitaciones")):
            if num[k] is not None and num[k] % 1:
                err(f"{uid}: {what} debe ser un número entero")
        state = STATES.get(norm(r.get("estado", "")))
        if not state:
            err(f"{uid}: estado «{r.get('estado', '')}» no válido (Disponible, Reservado, Vendido o Por confirmar)")
        view = VIEWS.get(norm(r["vista"])) if "vista" in r else None
        if "vista" in r and not view:
            err(f"{uid}: vista «{r['vista']}» no está en la lista")
        ft2 = m2 = None
        if num["area"]:
            unit = norm(str(r.get("medida", "")).replace("²", "2"))
            if unit not in ("ft2", "m2"):
                err(f"{uid}: di si el área está en ft² o en m²")
            else:
                ft2 = round(num["area"] if unit == "ft2" else num["area"] * FT2)
                m2 = round(num["area"] if unit == "m2" else num["area"] / FT2, 1)
                if not 200 <= ft2 <= 6000:
                    notes.append(f"{uid}: {ft2} ft² es raro para un apartamento; ¿la medida es correcta?")
        whole = lambda v: int(v) if v is not None and v % 1 == 0 else v
        u = {"estado": state, "nivel": whole(num["nivel"]), "tipo": text(r["tipo"]) if "tipo" in r else None,
             "habitaciones": whole(num["habitaciones"]), "banos": whole(num["banos"]),
             "area_ft2": ft2, "area_m2": m2, "vista": view}
        if num["precio"]:
            if norm(r.get("publicar", "")) in ("si", "yes"):
                u["precio_usd"] = whole(num["precio"])
            else:
                private += 1
        units[uid] = u
    if private:
        notes.append(f"{private} precio(s) sin permiso de publicar: no salen en la web ni en el archivo")
    if not units and not errors:
        errors.append("la hoja no tiene unidades")
    for k, what in (("area_ft2", "área"), ("habitaciones", "habitaciones"), ("banos", "baños"), ("vista", "vista")):
        n = sum(u[k] is None for u in units.values())
        if n:
            notes.append(f"{n} de {len(units)} sin {what}: la web dirá «Por confirmar»")
    return units, errors, notes


def save(units, confirmed, plan3d):
    data = {"_nota": NOTE, "confirmado": confirmed, "plano_3d_confirmado": plan3d, "unidades": units}
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def main(argv):
    flags = {a for a in argv[1:] if a.startswith("--")}
    args = [a for a in argv[1:] if not a.startswith("--")]
    if args == ["vaciar"] and not flags:
        save({i: {"estado": "por-confirmar", "nivel": int(i[0])} for i in IDS_3D}, False, False)
        print(f"{OUT.relative_to(ROOT)}: {len(IDS_3D)} unidades ilustrativas, sin confirmar. La web oculta «Residencias».")
        return 0
    if len(args) != 2 or args[0] not in ("revisar", "importar") or flags - {"--plano-3d-confirmado"}:
        print(__doc__.strip())
        return 0 if flags & {"-h", "--help"} else 2
    path = Path(args[1])
    if not path.is_file():
        sys.exit(f"no encuentro {path}")
    try:
        units, errors, notes = parse(path)
    except (zipfile.BadZipFile, KeyError, ET.ParseError):
        sys.exit(f"{path.name}: no parece un Excel .xlsx válido (si es .xls, guárdalo como .xlsx)")
    plan3d = "--plano-3d-confirmado" in flags
    diff = set(units) ^ set(IDS_3D)
    if diff and plan3d:
        errors.append(f"el 3D no tiene las mismas unidades ({len(diff)} de diferencia): primero ajusta unitLayout() en web/3d/units.js")
    elif units and not plan3d:
        notes.append("el 3D sigue en «Por confirmar» hasta revisar su numeración con las plantas (--plano-3d-confirmado)")
    counts = {s: sum(u["estado"] == s for u in units.values()) for s in ("disponible", "reservado", "vendido", "por-confirmar")}
    print(f"{len(units)} unidades · " + " · ".join(f"{n} {s}" for s, n in counts.items() if n))
    print(f"Errores ({len(errors)}):" + "".join(f"\n  ✗ {e}" for e in errors))
    print(f"Avisos ({len(notes)}):" + "".join(f"\n  · {n}" for n in notes))
    if errors:
        print("No escribí nada: corrige el Excel y vuelve a correrlo.")
        return 1
    if args[0] == "importar":
        save(units, True, plan3d)
        print(f"Escrito {OUT.relative_to(ROOT)}. Revisa la web en local antes de abrir el PR.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
