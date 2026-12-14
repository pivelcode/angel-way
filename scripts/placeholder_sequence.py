#!/usr/bin/env python3
"""C-05b · Genera media de prueba para construir la web sin esperar a vidIQ.

Lee media/manifest.json y crea solo lo que falte:
  - las imágenes fijas de cada etapa (k0…k4) y la portada de C2, derivadas de
    las vistas de source/ y del ancla k3 con filtros (lote, estructura, noche);
  - los frames de cada tramo 'frames' como un fundido entre sus dos etapas,
    en d/ (1366x768) y m/ (720x1280, recorte centrado 9:16).

Nunca pisa un archivo que ya exista: la media real de Andrés siempre gana.
Todo lo que crea lleva la marca «PRUEBA» y queda anotado en
media/.placeholders (ignorado por git). No se sube al repo.

Uso:
  python3 scripts/placeholder_sequence.py            crear lo que falte
  python3 scripts/placeholder_sequence.py --clean    borrar lo creado
Después: python3 scripts/build_manifest.py
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

from _util import PLACEHOLDERS, ROOT, load_manifest

FRAMES = 48
DESK = (1366, 768)
MOB = (720, 1280)
SRC = ROOT / "source" / "vistas"

created: list[Path] = []


def mark(img: Image.Image, text: str) -> Image.Image:
    img = img.copy()
    d = ImageDraw.Draw(img)
    w, h = img.size
    pad = max(6, w // 160)
    box = d.textbbox((0, 0), text)
    tw, th = box[2] - box[0], box[3] - box[1]
    d.rectangle((pad, pad, pad + tw + 2 * pad, pad + th + 2 * pad), fill=(200, 30, 30))
    d.text((2 * pad, 2 * pad - box[1]), text, fill=(255, 255, 255))
    return img


def tint(img: Image.Image, rgb: tuple[int, int, int], amount: float) -> Image.Image:
    layer = Image.new("RGB", img.size, rgb)
    return Image.blend(img, layer, amount)


def derive_stage(sid: str, anchor: Image.Image) -> Image.Image:
    """Imitación burda de cada etapa, alineada con el ancla para probar la secuencia."""
    if sid == "k0":  # plano técnico: elevación sobre papel, contenida
        plan = Image.open(SRC / "elev-sur-piscina.png").convert("RGB")
        canvas = Image.new("RGB", anchor.size, (246, 245, 241))
        fit = ImageOps.contain(plan, (int(anchor.width * 0.9), int(anchor.height * 0.8)), Image.LANCZOS)
        canvas.paste(fit, ((anchor.width - fit.width) // 2, (anchor.height - fit.height) // 2))
        return canvas
    if sid == "k1":  # lote: tierra, sin edificio legible
        g = ImageOps.grayscale(anchor.filter(ImageFilter.GaussianBlur(anchor.width / 60))).convert("RGB")
        return tint(ImageEnhance.Contrast(g).enhance(0.6), (150, 118, 80), 0.45)
    if sid == "k2":  # estructura: maqueta gris de concreto
        g = ImageOps.grayscale(anchor).convert("RGB")
        g = ImageOps.posterize(ImageEnhance.Contrast(g).enhance(1.3), 3)
        return tint(g, (170, 170, 165), 0.25)
    if sid == "k4":  # noche: gradación azul profunda (la real trae las ventanas encendidas)
        g = ImageEnhance.Color(anchor).enhance(0.4)
        return ImageEnhance.Brightness(tint(g, (12, 28, 70), 0.45)).enhance(0.45)
    return anchor


def night_grade(img: Image.Image) -> Image.Image:
    return derive_stage("k4", img)


def save(img: Image.Image, path: Path, **kw) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, **kw)
    created.append(path)


def write_frames(seq: dict, a: Image.Image, b: Image.Image) -> None:
    d_pat, m_pat = ROOT / seq["pattern"]["desktop"], ROOT / seq["pattern"]["mobile"]
    if d_pat.parent.exists() and any(d_pat.parent.iterdir()):
        print(f"{seq['id']}: ya tiene frames, no se toca")
        return
    a_d, b_d = ImageOps.fit(a, DESK, Image.LANCZOS), ImageOps.fit(b, DESK, Image.LANCZOS)
    for i in range(FRAMES):
        t = i / (FRAMES - 1)
        t = t * t * (3 - 2 * t)  # suavizado
        f = mark(Image.blend(a_d, b_d, t), f"PRUEBA {seq['id'].upper()} {i + 1:03d}")
        n = i + 1
        save(f, Path(str(d_pat) % n), format="WEBP", quality=80, method=4)
        m = ImageOps.fit(Image.blend(a_d, b_d, t), MOB, Image.LANCZOS, centering=(0.5, 0.5))
        save(mark(m, f"PRUEBA {seq['id'].upper()} {n:03d}"), Path(str(m_pat) % n), format="WEBP", quality=72, method=4)
    print(f"{seq['id']}: {FRAMES} frames de prueba ({seq['from']} → {seq['to']})")


def clean() -> int:
    if not PLACEHOLDERS.exists():
        print("no hay media de prueba que borrar")
        return 0
    n = 0
    for line in PLACEHOLDERS.read_text().splitlines():
        p = ROOT / line
        if p.is_file():
            p.unlink()
            n += 1
    for line in PLACEHOLDERS.read_text().splitlines():  # carpetas que quedaron vacías
        for parent in (ROOT / line).parents:
            if parent == ROOT / "media":
                break
            if parent.is_dir() and not any(parent.iterdir()):
                parent.rmdir()
    PLACEHOLDERS.unlink()
    print(f"{n} archivos de prueba borrados")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--clean", action="store_true", help="borrar la media de prueba creada antes")
    args = ap.parse_args()
    if args.clean:
        return clean()

    data = load_manifest()
    stages = {s["id"]: s for s in data["stages"]}
    anchor_path = ROOT / next(c["base"] for c in data["cameras"] if c["id"] == "c1")
    if anchor_path.exists():
        anchor = Image.open(anchor_path).convert("RGB")
    else:
        anchor = ImageOps.fit(Image.open(SRC / "render-aereo-piscina.jpg").convert("RGB"), (2048, 1152), Image.LANCZOS)
    anchor = ImageOps.fit(anchor, (2048, 1152), Image.LANCZOS)

    stills: dict[str, Image.Image] = {}
    for sid, st in stages.items():
        p = ROOT / st["still"]
        if p.exists():
            stills[sid] = Image.open(p).convert("RGB")
            continue
        img = derive_stage(sid, anchor)
        stills[sid] = img
        save(mark(img, f"PRUEBA {sid.upper()}"), p, quality=85)
        print(f"{sid}: imagen fija de prueba en {st['still']}")

    for h in data["hotspots"]:  # portada de C2 (una sola vez)
        p = ROOT / h["image"]
        if not p.exists():
            base = ImageOps.fit(Image.open(SRC / "render-oeste-dia.jpg").convert("RGB"), (2048, 1152), Image.LANCZOS)
            save(mark(night_grade(base), "PRUEBA C2"), p, quality=85)
            print(f"c2: portada de prueba en {h['image']}")

    for seq in data["sequences"]:
        if seq.get("transition", "frames") == "crossfade":
            continue
        write_frames(seq, stills[seq["from"]], stills[seq["to"]])

    if created:
        old = PLACEHOLDERS.read_text().splitlines() if PLACEHOLDERS.exists() else []
        rel = [str(p.relative_to(ROOT)) for p in created]
        PLACEHOLDERS.write_text("\n".join(sorted(set(old + rel))) + "\n")
    print(f"{len(created)} archivos de prueba creados. Siguiente: python3 scripts/build_manifest.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
