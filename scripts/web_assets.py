#!/usr/bin/env python3
"""Genera las versiones web de las fijas y del dron a partir de los maestros de media/.

Uso: python3 scripts/web_assets.py
- Cada imagen del manifiesto (cámaras y etapas) → mismo nombre con .webp, 1920 px de ancho
  máximo. Si existe <nombre>-4k.jpg se usa como fuente. La web siempre pide el .webp.
- K0 (media/c1/k0.png) se arma si falta: la elevación sur centrada en un lienzo 16:9 blanco.
- Dron → media/c3/dron-web.mp4: sin audio, H.264 CRF 24, recortado a 6,5 s (A-09).
"""
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MAX_W = 1920


def make_k0(dst: Path) -> None:
    src = ROOT / "source/vistas/elev-sur-piscina.png"
    el = Image.open(src).convert("RGB")
    w = 2048
    h = round(w * 9 / 16)
    el.thumbnail((round(w * 0.9), h), Image.LANCZOS)
    canvas = Image.new("RGB", (w, h), "white")
    canvas.paste(el, ((w - el.width) // 2, (h - el.height) // 2))
    canvas.save(dst)


def to_webp(still: Path) -> Path:
    src = still.with_name(still.stem + "-4k.jpg")
    src = src if src.exists() else still
    im = Image.open(src).convert("RGB")
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    out = still.with_suffix(".webp")
    im.save(out, quality=78, method=6)
    return out


def main() -> int:
    if len(sys.argv) > 1 and sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return 0
    m = json.loads((ROOT / "media/manifest.json").read_text())
    k0 = ROOT / "media/c1/k0.png"
    if not k0.exists():
        make_k0(k0)
        print("K0 armado desde la elevación sur")
    paths = {ROOT / c["base"] for c in m["cameras"]} | {ROOT / s["still"] for s in m["stages"]}
    total = 0
    for p in sorted(paths):
        total += to_webp(p).stat().st_size
    print(f"{len(paths)} fijas en .webp ({total / 1024:.0f} KB en total)")

    dron = ROOT / "media/c3/dron-768.mp4"
    web = ROOT / "media/c3/dron-web.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(dron), "-t", "6.5", "-an",
                    "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", str(web)], check=True)
    print(f"dron web: {web.stat().st_size / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
