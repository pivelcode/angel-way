#!/usr/bin/env bash
# C-05a · Extrae los frames de un tramo para la web, en AVIF.
# Uso: scripts/extract_frames.sh <clip.mp4> <carpeta_tramo> [fps=12] [hasta_segundos]
#   d/%03d.avif  escritorio, ancho nativo del clip (1344x768 en 768p)
#   m/%03d.avif  móvil, recorte centrado 9:16 nativo (432x768), sin ampliar
# hasta_segundos recorta el final del clip (ver docs/qa/fidelidad.md, A-09).
# Requiere ffmpeg y Pillow con AVIF (python3 -c "from PIL import features;print(features.check('avif'))").
set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" || $# -lt 2 ]]; then
  sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'
  exit 0
fi

clip="$1"; out="$2"; fps="${3:-12}"; hasta="${4:-}"
QUALITY="${AVIF_QUALITY:-50}"
[[ -f "$clip" ]] || { echo "No existe el clip: $clip" >&2; exit 1; }

trim=()
[[ -n "$hasta" ]] && trim=(-t "$hasta")

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/d" "$tmp/m"
ffmpeg -v error -y "${trim[@]}" -i "$clip" -an -vf "fps=$fps" "$tmp/d/%03d.png"
ffmpeg -v error -y "${trim[@]}" -i "$clip" -an -vf "fps=$fps,crop=ih*9/16:ih" "$tmp/m/%03d.png"

rm -rf "$out/d" "$out/m"
mkdir -p "$out/d" "$out/m"
python3 - "$tmp" "$out" "$QUALITY" <<'EOF'
import sys
from pathlib import Path
from PIL import Image
tmp, out, q = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3])
for kind in ("d", "m"):
    for png in sorted((tmp / kind).glob("*.png")):
        Image.open(png).convert("RGB").save(out / kind / (png.stem + ".avif"), quality=q, speed=6)
EOF

nd=$(find "$out/d" -name '*.avif' | wc -l)
nm=$(find "$out/m" -name '*.avif' | wc -l)
kd=$(du -sk "$out/d" | cut -f1)
km=$(du -sk "$out/m" | cut -f1)
echo "$(basename "$out"): $nd frames escritorio (${kd} KB), $nm móvil (${km} KB)"
