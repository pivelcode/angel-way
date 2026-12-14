#!/usr/bin/env bash
# C-09 · Reel 9:16 para redes: T1 + T2 + T3 + dron, fundidos de 0,3 s, música y leyenda.
# Uso: scripts/make_reel.sh [salida=media/reel/angel-way-reel.mp4]
# Usa los mismos recortes de A-09 que la web (T1 3,04 s, T2 3,5 s, dron 6,5 s).
# Cambia LEYENDA o FUENTE por variable de entorno si hace falta.
set -euo pipefail
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then sed -n '2,5p' "$0" | sed 's/^# \{0,1\}//'; exit 0; fi
cd "$(dirname "$0")/.."

out="${1:-media/reel/angel-way-reel.mp4}"
LEYENDA_DEF="Artist's rendering. For illustrative purposes only."
LEYENDA="${LEYENDA:-$LEYENDA_DEF}"
FUENTE="${FUENTE:-/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf}"
MUSICA=media/reel/musica.mp3
X=0.3   # fundido entre clips

# clip:duración (s)
clips=(media/c1/t1/clip-768.mp4:3.04 media/c1/t2/clip-768.mp4:3.5 media/c1/t3/clip-768.mp4:4.45 media/c3/dron-768.mp4:6.5)

inputs=(); filters=""; i=0
for c in "${clips[@]}"; do
  inputs+=(-t "${c#*:}" -i "${c%%:*}")
  filters+="[$i:v]fps=30,crop=ih*9/16:ih,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p[v$i];"
  i=$((i + 1))
done

# offsets de xfade: cada uno empieza X segundos antes de que termine lo acumulado
durs=()
for c in "${clips[@]}"; do durs+=("${c#*:}"); done
read -r o1 o2 o3 total <<<"$(awk -v x="$X" -v a="${durs[0]}" -v b="${durs[1]}" -v c="${durs[2]}" -v d="${durs[3]}" \
  'BEGIN { o1 = a - x; o2 = o1 + b - x; o3 = o2 + c - x; printf "%.3f %.3f %.3f %.3f", o1, o2, o3, o3 + d }')"

txt=$(mktemp)
trap 'rm -f "$txt"' EXIT
printf '%s' "$LEYENDA" > "$txt"
filters+="[v0][v1]xfade=transition=fade:duration=$X:offset=$o1[a1];"
filters+="[a1][v2]xfade=transition=fade:duration=$X:offset=$o2[a2];"
filters+="[a2][v3]xfade=transition=fade:duration=$X:offset=$o3[a3];"
filters+="[a3]drawtext=fontfile=$FUENTE:textfile=$txt:fontsize=30:fontcolor=white@0.85:shadowcolor=black@0.6:shadowx=1:shadowy=1:x=(w-text_w)/2:y=h-90[vout];"
fade_out=$(awk -v t="$total" 'BEGIN { printf "%.3f", t - 1.5 }')
filters+="[4:a]atrim=0:$total,afade=t=in:d=0.3,afade=t=out:st=$fade_out:d=1.5[aout]"

mkdir -p "$(dirname "$out")"
ffmpeg -v error -y "${inputs[@]}" -i "$MUSICA" -filter_complex "$filters" \
  -map "[vout]" -map "[aout]" -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart -t "$total" "$out"

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out")
echo "reel: $out · ${dur%.*} s · $(du -k "$out" | cut -f1) KB"
