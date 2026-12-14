#!/usr/bin/env bash
# C-09 · Reel 9:16 con ffmpeg, sin créditos de vidIQ.
# Une T1, T2 y T3 con el dron, recortados al centro a 1080x1920 y a 30 fps,
# con fundidos de 0,3 s, la música de A-08 y la leyenda legal abajo.
# Usa los mismos recortes que la web (A-09, docs/qa/fidelidad.md):
# T1 frames 0–73, T2 0–84, T3 completo y dron 0–155 (6,5 s).
set -euo pipefail

usage() {
  cat <<'EOF'
Uso: scripts/make_reel.sh [salida.mp4] [segundos]

Por defecto escribe media/reel/angel-way-reel.mp4 con el largo de los clips
recortados (unos 16,7 s), o menos si se pasan segundos (H.264, CRF 20,
AAC). Lee media/c1/t1..t3/clip-768.mp4, media/c3/dron-768.mp4 y
media/reel/musica.mp3. Sin música, sale en silencio. La leyenda se toma de
LEGEND (por defecto «Artist's rendering. For illustrative purposes only.»).
EOF
}
[[ "${1:-}" == "-h" || "${1:-}" == "--help" ]] && { usage; exit 0; }

root="$(cd "$(dirname "$0")/.." && pwd)"
out="${1:-$root/media/reel/angel-way-reel.mp4}"
max="${2:-}"
default_legend="Artist's rendering. For illustrative purposes only."
legend="${LEGEND:-$default_legend}"
fade=0.3
py="$root/.venv/bin/python"; [[ -x "$py" ]] || py="python3"

clips=("$root/media/c1/t1/clip-768.mp4" "$root/media/c1/t2/clip-768.mp4"
       "$root/media/c1/t3/clip-768.mp4" "$root/media/c3/dron-768.mp4")
for c in "${clips[@]}"; do [[ -f "$c" ]] || { echo "error: falta $c" >&2; exit 1; }; done
ends=(74 85 "" 156)   # frames a usar de cada clip (24 fps); vacío = completo
music="$root/media/reel/musica.mp3"

tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

# Leyenda como PNG transparente (no depende de que ffmpeg traiga drawtext)
"$py" - "$tmp/legend.png" "$legend" <<'PY'
import sys
from PIL import Image, ImageDraw, ImageFont
path, text = sys.argv[1], sys.argv[2]
img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
font = None
for f in ("/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
          "C:/Windows/Fonts/arial.ttf"):
    try:
        font = ImageFont.truetype(f, 30); break
    except OSError:
        pass
font = font or ImageFont.load_default()
w = d.textlength(text, font=font)
# franja suave para que se lea sobre cualquier fondo
for i in range(220):
    d.line([(0, 1920 - i), (1080, 1920 - i)], fill=(0, 0, 0, int(150 * (1 - i / 220))))
d.text(((1080 - w) / 2, 1840), text, font=font, fill=(255, 255, 255, 230))
img.save(path)
PY

# Filtro: cada clip a 1080x1920/30 fps y fundidos encadenados
filter=""; prev=""; offset=0
for i in "${!clips[@]}"; do
  cut=""; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "${clips[$i]}")
  if [[ -n "${ends[$i]}" ]]; then
    cut="trim=end_frame=${ends[$i]},setpts=PTS-STARTPTS,"
    r=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "${clips[$i]}")
    d=$(echo "${ends[$i]} / ($r)" | bc -l)
  fi
  filter+="[$i:v]${cut}crop=trunc(ih*9/16/2)*2:ih,scale=1080:1920:flags=lanczos,fps=30,format=yuv420p,setsar=1[v$i];"
  if [[ $i -eq 0 ]]; then prev="v0"; offset=$(echo "$d - $fade" | bc -l)
  else
    filter+="[$prev][v$i]xfade=transition=fade:duration=$fade:offset=$offset[x$i];"
    prev="x$i"; offset=$(echo "$offset + $d - $fade" | bc -l)
  fi
done
n=${#clips[@]}
total=$(echo "$offset + $fade" | bc -l)
if [[ -n "$max" ]] && (( $(echo "$max < $total" | bc -l) )); then total="$max"; fi
filter+="[$prev][$n:v]overlay=0:0,trim=0:$total,setpts=PTS-STARTPTS,fade=t=in:st=0:d=0.4,fade=t=out:st=$(echo "$total - 0.6" | bc -l):d=0.6[v]"

inputs=(); for c in "${clips[@]}"; do inputs+=(-i "$c"); done
inputs+=(-loop 1 -i "$tmp/legend.png")
audio=(-an)
if [[ -f "$music" ]]; then
  inputs+=(-i "$music")
  filter+=";[$((n + 1)):a]atrim=0:$total,afade=t=in:st=0:d=0.5,afade=t=out:st=$(echo "$total - 1.5" | bc -l):d=1.5[a]"
  audio=(-map "[a]" -c:a aac -b:a 160k)
fi

mkdir -p "$(dirname "$out")"
ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "$filter" -map "[v]" "${audio[@]}" \
  -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart -t "$total" "$out"

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out")
size=$(du -k "$out" | cut -f1)
printf '%s: %.1f s, %s MB\n' "$out" "$dur" "$(echo "scale=1; $size / 1024" | bc)"
