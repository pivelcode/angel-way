#!/usr/bin/env python3
"""C-05c · Actualiza count y bytes de cada tramo en media/manifest.json y lo valida.

Uso: python3 scripts/build_manifest.py [--check]
  --check  no escribe: solo dice si el manifiesto está al día y es válido.
Los tramos con transition "crossfade" quedan con count 0 (la web no lee frames).
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "media/manifest.json"
SCHEMA = ROOT / "docs/contratos/manifest.schema.json"


def frames(pattern: str) -> list[Path]:
    folder = ROOT / Path(pattern).parent
    return sorted(folder.glob("*.avif")) if folder.is_dir() else []


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="solo verificar, no escribir")
    args = ap.parse_args()

    m = json.loads(MANIFEST.read_text())
    changed = []
    for seq in m["sequences"]:
        if seq.get("transition", "frames") == "crossfade":
            new_count, new_bytes = 0, None
        else:
            d, mo = frames(seq["pattern"]["desktop"]), frames(seq["pattern"]["mobile"])
            if len(d) != len(mo):
                print(f"{seq['id']}: {len(d)} frames de escritorio y {len(mo)} de móvil", file=sys.stderr)
                return 1
            new_count = len(d)
            new_bytes = {"desktop": sum(p.stat().st_size for p in d),
                         "mobile": sum(p.stat().st_size for p in mo)}
        if seq["count"] != new_count or seq.get("bytes") != new_bytes:
            changed.append(seq["id"])
            seq["count"] = new_count
            if new_bytes is None:
                seq.pop("bytes", None)
            else:
                seq["bytes"] = new_bytes

    try:
        import jsonschema
        jsonschema.validate(m, json.loads(SCHEMA.read_text()))
    except ImportError:
        print("Falta jsonschema: pip install jsonschema", file=sys.stderr)
        return 1
    except jsonschema.ValidationError as e:
        print(f"Manifiesto inválido: {e.message}", file=sys.stderr)
        return 1

    total = sum(s["count"] for s in m["sequences"])
    if args.check:
        print(f"manifiesto válido; {total} frames; " + ("desactualizado: " + ", ".join(changed) if changed else "al día"))
        return 1 if changed else 0
    MANIFEST.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n")
    print(f"manifiesto válido; {total} frames; actualizados: {', '.join(changed) or 'ninguno'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
