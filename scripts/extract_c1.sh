#!/usr/bin/env bash
# C-05a · Extrae los frames de los tres tramos de C1 con los recortes acordados.
# Recortes (A-09, docs/qa/fidelidad.md): casi todo el cambio de T1 y T2 pasa al
# inicio, así que se usan solo los primeros frames del clip original de 24 fps.
#   T1: frames 0–73  (END_FRAME=74)
#   T2: frames 0–84  (END_FRAME=85)
#   T3: completo
# Después: python3 scripts/build_manifest.py
set -euo pipefail
[[ "${1:-}" == "-h" || "${1:-}" == "--help" ]] && { sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0; }
here="$(cd "$(dirname "$0")" && pwd)"; root="$here/.."
END_FRAME=74 "$here/extract_frames.sh" "$root/media/c1/t1/clip-768.mp4" "$root/media/c1/t1"
END_FRAME=85 "$here/extract_frames.sh" "$root/media/c1/t2/clip-768.mp4" "$root/media/c1/t2"
"$here/extract_frames.sh" "$root/media/c1/t3/clip-768.mp4" "$root/media/c1/t3"
