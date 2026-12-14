#!/usr/bin/env python3
"""C-05b · Genera frames de prueba (fundidos entre las fijas) para trabajar la web sin clips.

Uso: python3 scripts/placeholder_sequence.py [--n 48] [--salida /tmp/aw-prueba]
Por cada tramo "frames" del manifiesto mezcla la fija de `from` con la de `to`
y escribe d/%03d.avif y m/%03d.avif en <salida>/<tramo>/. No toca media/.
Para probar la web con ellos, copia las carpetas sobre media/c1/tN/ en una rama
de prueba y corre build_manifest.py.
"""
import argparse
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    left, top = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((left, top, left + w, top + h))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--n", type=int, default=48, help="frames por tramo")
    ap.add_argument("--salida", default="/tmp/aw-prueba")
    args = ap.parse_args()

    m = json.loads((ROOT / "media/manifest.json").read_text())
    stills = {s["id"]: ROOT / s["still"] for s in m["stages"]}
    for seq in m["sequences"]:
        if seq.get("transition", "frames") != "frames":
            continue
        a = Image.open(stills[seq["from"]]).convert("RGB")
        b = Image.open(stills[seq["to"]]).convert("RGB")
        out = Path(args.salida) / seq["id"]
        for kind, (w, h) in (("d", (1344, 768)), ("m", (432, 768))):
            fa, fb = cover(a, w, h), cover(b, w, h)
            (out / kind).mkdir(parents=True, exist_ok=True)
            for i in range(args.n):
                Image.blend(fa, fb, i / (args.n - 1)).save(out / kind / f"{i + 1:03d}.avif", quality=50, speed=8)
        print(f"{seq['id']}: {args.n} frames de prueba en {out}")


if __name__ == "__main__":
    main()
