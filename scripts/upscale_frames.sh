#!/usr/bin/env bash
# Rehace en alta resolución los frames que avanzan con el scroll, sin gastar créditos.
# Uso: scripts/upscale_frames.sh [tramo...]    (sin argumentos: todos)
#   h/%03d.avif  pantallas grandes, 2304x1316 (la web los pide solo si la pantalla los aprovecha)
#   m/%03d.avif  teléfono, 720x1280
# d/ no se toca: es la versión para pantallas pequeñas o conexiones lentas (1920x1098, ampliada aparte con Real-ESRGAN en C-13).
# Requiere macOS 26 con su modelo de superresolución ya descargado, ffmpeg y Pillow con AVIF.
set -euo pipefail
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'; exit 0; fi
cd "$(dirname "$0")/.."
Q="${AVIF_QUALITY:-48}"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
cp scripts/upscale.swift "$work/main.swift"; swiftc -O "$work/main.swift" -o "$work/upscale"

# carpeta | clip | frames en la web
while IFS='|' read -r dir clip n; do
  [[ $# -eq 0 || " $* " == *" $dir "* ]] || continue
  rm -rf "$work/in" "$work/out"; mkdir -p "$work/in" "$work/out" "$dir/h" "$dir/m"
  # el clip completo a 24 fps ayuda a la ampliación; a la web va uno de cada dos
  ffmpeg -nostdin -v error -i "$clip" -an -fps_mode passthrough -frames:v $((n * 2)) "$work/in/%03d.png"
  "$work/upscale" "$work/in" "$work/out" 2304 </dev/null
  python3 - "$work/out" "$dir" "$n" "$Q" <<'PY'
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
src, dst, n, q = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
total = len(list(src.glob('*.png')))
def one(k):
    # (en el teléfono la secuencia c1 va más comprimida: tiene un tope de 6 MB)
    # el último es el último del clip: ahí empieza el tramo siguiente
    i = total if k == n and total == 2 * n and n == 96 else min(2 * k - 1, total)
    im = Image.open(src / f'{i:03d}.png').convert('RGB')
    im.save(dst / 'h' / f'{k:03d}.avif', quality=q, speed=4)
    w = round(im.height * 9 / 16); x = (im.width - w) // 2
    im.crop((x, 0, x + w, im.height)).resize((720, 1280), Image.LANCZOS).save(dst / 'm' / f'{k:03d}.avif', quality=q - (8 if 'c1' in dst.parts else 3), speed=4)
with ThreadPoolExecutor(6) as ex: list(ex.map(one, range(1, n + 1)))
mb = lambda d: sum(p.stat().st_size for p in (dst / d).glob('*.avif')) / 1e6
print(f'{dst}: {n} frames, h {mb("h"):.1f} MB, m {mb("m"):.1f} MB', flush=True)
PY
done <<'LIST'
media/c3/vuelo|media/c3/dron-768.mp4|96
media/vuelo/v1|media/vuelo/v1/clip-768.mp4|96
media/vuelo/v2|media/vuelo/v2/clip-768.mp4|96
media/vuelo/v3|media/vuelo/v3/clip-768.mp4|96
media/c1/t1|media/c1/t1/clip-768.mp4|37
media/c1/t2|media/c1/t2/clip-768.mp4|42
media/c1/t3|media/c1/t3/clip-768.mp4|54
LIST
