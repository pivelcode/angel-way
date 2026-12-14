#!/usr/bin/env python3
"""C-05c · Actualiza count y bytes de cada tramo en media/manifest.json.

Cuenta los frames que hay en las carpetas de 'pattern' (escritorio y móvil).
Los tramos 'crossfade' quedan con count 0 y sin bytes. Después valida el
manifiesto contra docs/contratos/manifest.schema.json.

Uso: python3 scripts/build_manifest.py [--check]
  --check  no escribe; sale con código 1 si el manifiesto está desactualizado.
"""
from __future__ import annotations

import argparse
import copy
import sys

from _util import frame_files, load_manifest, mb, save_manifest, validate


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="solo comprobar, no escribir")
    args = ap.parse_args()

    data = load_manifest()
    before = copy.deepcopy(data)
    problems = 0

    for seq in data["sequences"]:
        if seq.get("transition") == "crossfade":
            seq["count"] = 0
            seq.pop("bytes", None)
            print(f"{seq['id']}: fundido, sin frames")
            continue
        d = frame_files(seq["pattern"]["desktop"])
        m = frame_files(seq["pattern"]["mobile"])
        if len(d) != len(m):
            print(f"{seq['id']}: error: {len(d)} frames de escritorio y {len(m)} de móvil", file=sys.stderr)
            problems += 1
        seq["count"] = min(len(d), len(m))
        if seq["count"]:
            seq["bytes"] = {"desktop": sum(p.stat().st_size for p in d),
                            "mobile": sum(p.stat().st_size for p in m)}
            print(f"{seq['id']}: {seq['count']} frames, {mb(seq['bytes']['desktop'])} escritorio, "
                  f"{mb(seq['bytes']['mobile'])} móvil")
        else:
            seq.pop("bytes", None)
            print(f"{seq['id']}: sin frames todavía")

    msg = validate(data)
    if msg:
        print(msg, file=sys.stderr)
        if msg.startswith("error"):
            return 1

    if args.check:
        if data != before:
            print("el manifiesto está desactualizado: corre scripts/build_manifest.py", file=sys.stderr)
            return 1
        print("manifiesto al día")
        return 1 if problems else 0

    if data != before:
        save_manifest(data)
        print("manifiesto actualizado")
    else:
        print("sin cambios")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
