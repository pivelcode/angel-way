#!/usr/bin/env python3
"""C-05d · Revisa el presupuesto de peso de docs/02 y sale con código 1 si se pasa.

Uso: python3 scripts/check_budget.py
Mide: primera carga (web/ + portada .webp), frames de escritorio y de móvil,
video del dron y JS propio. Imprime una línea por medida.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MB = 1024 * 1024
LIMITS = {
    "primera carga": 1.5 * MB,
    "frames escritorio": 12 * MB,
    "frames móvil": 6 * MB,
    "video del dron": 5 * MB,
    "JS propio": 30 * 1024,
}


def webp(path: str) -> Path:
    return ROOT / Path(path).with_suffix(".webp")


def main() -> int:
    if len(sys.argv) > 1 and sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return 0
    m = json.loads((ROOT / "media/manifest.json").read_text())
    web = ROOT / "web"
    web_files = [p for p in web.glob("*") if p.is_file()] if web.is_dir() else []
    portada = webp(next(c["base"] for c in m["cameras"] if c["id"] == "c2"))
    sizes = {
        "primera carga": sum(p.stat().st_size for p in web_files) + (portada.stat().st_size if portada.exists() else 0),
        "frames escritorio": sum(s.get("bytes", {}).get("desktop", 0) for s in m["sequences"]),
        "frames móvil": sum(s.get("bytes", {}).get("mobile", 0) for s in m["sequences"]),
        "video del dron": sum((ROOT / v["src"]).stat().st_size for v in m.get("videos", []) if (ROOT / v["src"]).exists()),
        "JS propio": sum(p.stat().st_size for p in web_files if p.suffix == ".js"),
    }
    over = False
    for k, limit in LIMITS.items():
        ok = sizes[k] <= limit
        over |= not ok
        unit = (f"{sizes[k] / 1024:.0f} KB de {limit / 1024:.0f} KB" if limit < MB
                else f"{sizes[k] / MB:.2f} MB de {limit / MB:.1f} MB")
        print(f"{'OK ' if ok else 'PASA'} {k}: {unit}")
    if over:
        print("Se pasa del presupuesto: bajar AVIF_QUALITY 5 puntos (docs/02).")
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
