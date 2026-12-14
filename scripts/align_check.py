#!/usr/bin/env python3
"""C-05e · Mide y corrige el desfase de keyframes contra el ancla de su cámara.

Compara bordes (gradientes), no colores, para que funcione entre día, noche,
lote o estructura. Prueba escalas de 0,94 a 1,06 y, para cada una, estima la
traslación con correlación de fase (numpy). Se queda con la mejor.

El desfase que reporta es el mayor movimiento de un punto de la imagen
(traslación más el efecto de la escala en las esquinas), en % del ancho:
  < 1 %   ok
  1–3 %   corregir con --fix
  > 3 %   repetir la imagen (docs/02 §Cámaras)

Uso:
  python3 scripts/align_check.py <ancla.jpg> <imagen.jpg> [<imagen2.jpg> …]
  python3 scripts/align_check.py <ancla.jpg> <imagen.jpg> --fix <salida.jpg>

Con --fix (una sola imagen) aplica la escala y la posición y recorta al
tamaño exacto del ancla. Imprime una línea por imagen.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

WORK_W = 768
SCALES = np.round(np.arange(0.94, 1.0601, 0.005), 4)


def warp(img: Image.Image, size: tuple[int, int], s: float, tx: float, ty: float,
         resample=Image.BICUBIC) -> Image.Image:
    """Escala 's' alrededor del centro y mueve (tx, ty) px; salida de tamaño 'size'.
    out(x) = in((x - c - t) / s + c)"""
    w, h = size
    cx, cy = w / 2, h / 2
    a = 1 / s
    coeffs = (a, 0, cx - (cx + tx) * a, 0, a, cy - (cy + ty) * a)
    return img.transform(size, Image.AFFINE, coeffs, resample=resample)


def edges(img: Image.Image) -> np.ndarray:
    g = np.asarray(ImageOps.autocontrast(img.convert("L")), dtype=np.float64)
    gy, gx = np.gradient(g)
    e = np.hypot(gx, gy)
    e = np.log1p(e)  # que dominen las formas, no los brillos
    e -= e.mean()
    return e


def phase_corr(a: np.ndarray, b: np.ndarray) -> tuple[float, float, float]:
    """Devuelve (dx, dy, pico) tal que a(x) ≈ b(x - d)."""
    win = np.outer(np.hanning(a.shape[0]), np.hanning(a.shape[1]))
    fa, fb = np.fft.fft2(a * win), np.fft.fft2(b * win)
    r = fa * np.conj(fb)
    r /= np.abs(r) + 1e-12
    c = np.real(np.fft.ifft2(r))
    iy, ix = np.unravel_index(np.argmax(c), c.shape)
    peak = c[iy, ix]
    h, w = c.shape

    def sub(c0, cm, cp):  # ajuste parabólico subpíxel
        d = cm - 2 * c0 + cp
        return 0.0 if d == 0 else 0.5 * (cm - cp) / d

    fx = sub(peak, c[iy, (ix - 1) % w], c[iy, (ix + 1) % w])
    fy = sub(peak, c[(iy - 1) % h, ix], c[(iy + 1) % h, ix])
    dx = ix + fx if ix <= w // 2 else ix + fx - w
    dy = iy + fy if iy <= h // 2 else iy + fy - h
    return dx, dy, peak


def estimate(anchor: Image.Image, img: Image.Image) -> tuple[float, float, float, float]:
    """Devuelve (escala, dx, dy, pico) en píxeles del ancla."""
    aw, ah = anchor.size
    k = WORK_W / aw
    ws = (WORK_W, round(ah * k))
    a_small = anchor.resize(ws, Image.LANCZOS)
    b_small = img.resize(ws, Image.LANCZOS)
    ea = edges(a_small)
    best = None
    for s in SCALES:
        eb = edges(warp(b_small, ws, float(s), 0, 0))
        dx, dy, peak = phase_corr(ea, eb)
        if best is None or peak > best[3]:
            best = (float(s), dx, dy, peak)
    s, dx, dy, peak = best
    return s, dx / k, dy / k, peak


def offset_pct(size: tuple[int, int], s: float, dx: float, dy: float) -> float:
    w, h = size
    half_diag = np.hypot(w, h) / 2
    return 100 * (np.hypot(dx, dy) + abs(s - 1) * half_diag) / w


def verdict(pct: float) -> str:
    if pct < 1:
        return "ok"
    if pct <= 3:
        return "corregir con --fix"
    return "REPETIR (más del 3 %)"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anchor", type=Path, help="imagen ancla de la cámara (p. ej. media/c1/k3.jpg)")
    ap.add_argument("images", type=Path, nargs="+", help="keyframes a comparar")
    ap.add_argument("--fix", type=Path, metavar="SALIDA", help="guardar la imagen alineada (solo con una imagen)")
    args = ap.parse_args()

    if args.fix and len(args.images) != 1:
        ap.error("--fix funciona con una sola imagen")

    anchor = Image.open(args.anchor).convert("RGB")
    worst = 0.0
    for path in args.images:
        src = Image.open(path).convert("RGB")
        # misma base de tamaño: la imagen se lleva al tamaño del ancla (cover, centrada)
        img = ImageOps.fit(src, anchor.size, Image.LANCZOS)
        s, dx, dy, peak = estimate(anchor, img)
        pct = offset_pct(anchor.size, s, dx, dy)
        worst = max(worst, pct)
        conf = "" if peak > 0.02 else " (confianza baja: revisar a ojo)"
        line = (f"{path.name}: desfase {pct:.2f} % · escala {s:.3f} · "
                f"dx {dx:+.1f} px · dy {dy:+.1f} px → {verdict(pct)}{conf}")
        if args.fix:
            out = warp(img, anchor.size, s, dx, dy)
            args.fix.parent.mkdir(parents=True, exist_ok=True)
            out.save(args.fix, quality=92)
            s2, dx2, dy2, _ = estimate(anchor, out)
            line += f" · corregida en {args.fix} (queda {offset_pct(anchor.size, s2, dx2, dy2):.2f} %)"
        print(line)
    return 1 if worst > 3 else 0


if __name__ == "__main__":
    sys.exit(main())
