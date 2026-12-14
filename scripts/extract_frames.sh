#!/usr/bin/env bash
# C-05a · Extrae los frames de un tramo para la web.
#   escritorio: <carpeta>/d/%03d.webp, 1366 px de ancho (nativo del clip 768p)
#   móvil:      <carpeta>/m/%03d.webp, recorte centrado 9:16 a tamaño nativo
#               (432x768 desde un clip 768p: agrandar a 720x1280 solo suma peso)
# Calidad WebP: QD (escritorio) y QM (móvil), 60 por defecto. Ver docs/02 §Frames.
# Recorte: END_FRAME=N usa solo los primeros N frames del clip original
# (antes de bajar a 12 fps). Los recortes acordados están en scripts/extract_c1.sh.
# Si ffmpeg no trae libwebp, saca PNG temporales y los convierte con Pillow.
set -euo pipefail

usage() {
  cat <<'EOF'
Uso: scripts/extract_frames.sh <clip.mp4> <carpeta_tramo> [fps=12]

Ejemplo: scripts/extract_frames.sh media/c1/t1/clip-768.mp4 media/c1/t1

Escribe <carpeta_tramo>/d/001.webp… (ancho nativo, hasta 1366 px) y
<carpeta_tramo>/m/001.webp… (recorte 9:16 nativo). Calidad con QD y QM
(por defecto 60): QD=55 QM=55 scripts/extract_frames.sh … Borra los frames
anteriores de esas dos carpetas. Imprime una línea de resumen.
EOF
}

[[ "${1:-}" == "-h" || "${1:-}" == "--help" ]] && { usage; exit 0; }
[[ $# -lt 2 ]] && { usage >&2; exit 2; }

clip="$1"; out="$2"; fps="${3:-12}"
[[ -f "$clip" ]] || { echo "error: no existe $clip" >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo "error: falta ffmpeg (brew install ffmpeg)" >&2; exit 1; }

here="$(cd "$(dirname "$0")" && pwd)"
py="$here/../.venv/bin/python"; [[ -x "$py" ]] || py="python3"

trim=""; [[ -n "${END_FRAME:-}" ]] && trim="trim=end_frame=${END_FRAME},setpts=PTS-STARTPTS,"
vf_d="${trim}fps=${fps},scale='min(1366,iw)':-2:flags=lanczos"  # nativo, sin agrandar
vf_m="${trim}fps=${fps},crop=trunc(ih*9/16/2)*2:ih"
qd="${QD:-60}"; qm="${QM:-60}"

rm -rf "$out/d" "$out/m"
mkdir -p "$out/d" "$out/m"

if ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libwebp; then
  ffmpeg -loglevel error -y -i "$clip" -vf "$vf_d" \
    -c:v libwebp -quality "$qd" -compression_level 6 -preset photo "$out/d/%03d.webp"
  ffmpeg -loglevel error -y -i "$clip" -vf "$vf_m" \
    -c:v libwebp -quality "$qm" -compression_level 6 -preset photo "$out/m/%03d.webp"
else
  tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
  mkdir -p "$tmp/d" "$tmp/m"
  ffmpeg -loglevel error -y -i "$clip" -vf "$vf_d" "$tmp/d/%03d.png"
  ffmpeg -loglevel error -y -i "$clip" -vf "$vf_m" "$tmp/m/%03d.png"
  "$py" - "$tmp" "$out" "$qd" "$qm" <<'PY'
import sys
from pathlib import Path
from PIL import Image
tmp, out = Path(sys.argv[1]), Path(sys.argv[2])
for sub, q in (("d", int(sys.argv[3])), ("m", int(sys.argv[4]))):
    for p in sorted((tmp / sub).glob("*.png")):
        Image.open(p).convert("RGB").save(out / sub / (p.stem + ".webp"), "WEBP", quality=q, method=6)
PY
fi

nd=$(find "$out/d" -name '*.webp' | wc -l | tr -d ' ')
nm=$(find "$out/m" -name '*.webp' | wc -l | tr -d ' ')
bd=$(du -sk "$out/d" | cut -f1); bm=$(du -sk "$out/m" | cut -f1)
echo "$out: $nd frames escritorio ($((bd / 1024)) MB), $nm móvil ($((bm / 1024)) MB)"
