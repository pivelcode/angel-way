#!/usr/bin/env python3
"""C-05d · Revisa el presupuesto de peso de docs/02 §Presupuesto de peso.

Límites:
  primera carga (HTML, CSS, JS de web/ y la imagen de portada)  <= 1,5 MB
  frames de C1 escritorio                                       <= 12 MB
  frames de C1 móvil                                            <= 6 MB
  video del dron                                                <= 5 MB
  JS propio (web/*.js)                                          <= 30 KB

Sale con código 1 si algo se pasa. Lo que todavía no existe se informa
como «falta» y no cuenta como error.

Uso: python3 scripts/check_budget.py
"""
from __future__ import annotations

import argparse
import sys

from _util import ROOT, frame_files, load_manifest, mb

LIMITS = {
    "primera carga": 1_500_000,
    "frames C1 escritorio": 12_000_000,
    "frames C1 móvil": 6_000_000,
    "video del dron": 5_000_000,
    "JS propio": 30_000,
}


def main() -> int:
    argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter).parse_args()
    data = load_manifest()
    web = ROOT / "web"
    sizes: dict[str, int | None] = {}

    js = sum(p.stat().st_size for p in web.glob("*.js"))
    sizes["JS propio"] = js
    shell = sum(p.stat().st_size for p in web.iterdir() if p.suffix in {".html", ".css", ".js"}) if web.is_dir() else 0
    hero = next((h["image"] for h in data["hotspots"] if h["camera"] == "c2"), None)
    hero_path = ROOT / hero if hero else None
    sizes["primera carga"] = shell + (hero_path.stat().st_size if hero_path and hero_path.exists() else 0)

    c1 = [s for s in data["sequences"] if s["camera"] == "c1" and s.get("transition") != "crossfade"]
    d = sum(p.stat().st_size for s in c1 for p in frame_files(s["pattern"]["desktop"]))
    m = sum(p.stat().st_size for s in c1 for p in frame_files(s["pattern"]["mobile"]))
    sizes["frames C1 escritorio"] = d or None
    sizes["frames C1 móvil"] = m or None

    drone = next((v for v in data.get("videos", []) if v["id"] == "drone"), None)
    dp = ROOT / drone["src"] if drone else None
    sizes["video del dron"] = dp.stat().st_size if dp and dp.exists() else None

    over = 0
    for name, limit in LIMITS.items():
        size = sizes[name]
        if size is None:
            print(f"falta  {name}")
            continue
        ok = size <= limit
        over += not ok
        print(f"{'ok    ' if ok else 'PASADO'} {name}: {mb(size)} de {mb(limit)}")
    if over:
        print("bajar la calidad WebP 5 puntos (docs/02) y volver a extraer", file=sys.stderr)
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
