#!/usr/bin/env python3
"""C-05e · Mide el desfase y la escala de una imagen contra el ancla (correlación de fase).

Uso: python3 scripts/align_check.py <ancla.jpg> <imagen.jpg> [<imagen2.jpg> ...] [--fix salida.jpg]
  Imprime una línea por imagen: desfase en % del ancho y del alto, escala y si pasa (< 1 %).
  --fix  (con una sola imagen) aplica escala y posición y la recorta al tamaño del ancla.
La escala se estima probando factores entre 0,94 y 1,06 y quedándose con el pico más alto.
"""
import argparse
import sys

import numpy as np
from PIL import Image

WORK_W = 1024
TOL = 1.0  # % del ancho


def gray(im: Image.Image, size: tuple[int, int]) -> np.ndarray:
    a = np.asarray(im.convert("L").resize(size, Image.LANCZOS), dtype=np.float64)
    a -= a.mean()
    return a * np.outer(np.hanning(size[1]), np.hanning(size[0]))


def phase(a: np.ndarray, b: np.ndarray) -> tuple[float, float, float]:
    """Desplazamiento (dx, dy) que lleva b sobre a, y altura del pico."""
    R = np.fft.fft2(a) * np.conj(np.fft.fft2(b))
    R /= np.abs(R) + 1e-12
    r = np.abs(np.fft.ifft2(R))
    y, x = np.unravel_index(r.argmax(), r.shape)
    h, w = r.shape
    return (x - w if x > w / 2 else x), (y - h if y > h / 2 else y), float(r.max())


def scaled(im: Image.Image, s: float, size: tuple[int, int]) -> Image.Image:
    """Escala alrededor del centro y recorta o rellena a size."""
    w, h = size
    big = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    left, top = (big.width - w) // 2, (big.height - h) // 2
    canvas = Image.new(im.mode, size)
    canvas.paste(big, (-left, -top))
    return canvas


def estimate(anchor: Image.Image, img: Image.Image):
    size = (WORK_W, round(WORK_W * anchor.height / anchor.width))
    a = gray(anchor, size)
    base = img.resize(size, Image.LANCZOS)
    best = None
    for s in np.linspace(0.94, 1.06, 25):
        dx, dy, peak = phase(a, gray(scaled(base, s, size), size))
        if best is None or peak > best[3]:
            best = (s, dx, dy, peak)
    s, dx, dy, peak = best
    return s, dx / size[0] * 100, dy / size[1] * 100, peak


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("ancla")
    ap.add_argument("imagenes", nargs="+")
    ap.add_argument("--fix", metavar="salida.jpg")
    args = ap.parse_args()
    if args.fix and len(args.imagenes) != 1:
        ap.error("--fix funciona con una sola imagen")

    anchor = Image.open(args.ancla).convert("RGB")
    worst = 0.0
    for path in args.imagenes:
        img = Image.open(path).convert("RGB").resize(anchor.size, Image.LANCZOS)
        s, px, py, peak = estimate(anchor, img)
        worst = max(worst, abs(px), abs(py))
        verdict = "OK" if max(abs(px), abs(py)) < TOL else "CORREGIR"
        print(f"{path}: dx {px:+.2f} %, dy {py:+.2f} %, escala {s:.3f}, pico {peak:.3f} → {verdict}")
        if args.fix:
            fixed = scaled(img, s, anchor.size)
            shift = (round(px / 100 * anchor.width), round(py / 100 * anchor.height))
            out = Image.new("RGB", anchor.size)
            out.paste(fixed, shift)
            out.save(args.fix, quality=92)
            print(f"guardado {args.fix}")
    return 0 if worst < TOL or args.fix else 1


if __name__ == "__main__":
    sys.exit(main())
