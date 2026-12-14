#!/usr/bin/env bash
# Extrae los frames de T1, T2 y T3 con los recortes de A-09 y actualiza el manifiesto.
# Uso: scripts/extract_all.sh   (desde la raíz del repo)
# T1 se corta en el frame 73 de 24 fps (3,04 s) y T2 en el 84 (3,5 s): después
# de ese punto el clip casi no cambia y el scroll se sentiría quieto.
set -euo pipefail
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then sed -n '2,5p' "$0" | sed 's/^# \{0,1\}//'; exit 0; fi
cd "$(dirname "$0")/.."

scripts/extract_frames.sh media/c1/t1/clip-768.mp4 media/c1/t1 12 3.04
scripts/extract_frames.sh media/c1/t2/clip-768.mp4 media/c1/t2 12 3.5
scripts/extract_frames.sh media/c1/t3/clip-768.mp4 media/c1/t3 12
python3 scripts/web_assets.py
python3 scripts/build_manifest.py
python3 scripts/check_budget.py
