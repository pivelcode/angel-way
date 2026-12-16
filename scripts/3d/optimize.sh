#!/usr/bin/env bash
# F4 · Comprime el GLB del showroom para la web (docs/06-showroom-3d.md).
# Meshopt para la geometría y WebP para la oclusión. No junta ni renombra mallas: el visor las reconoce
# por su nombre. Dos archivos: escritorio (oclusión a 4096 px) y móvil (2048 px; 4096 ocupan ~90 MB de
# memoria de video).
set -euo pipefail
cd "$(dirname "$0")"
IN=../../build/3d/showroom.glb
DIR=../../web/3d/models
LOG="${TMPDIR:-/tmp}/aw-optimize.log"
mkdir -p "$DIR"
for pair in "angel-way.glb 4096" "angel-way-m.glb 2048"; do
  set -- $pair
  npx gltf-transform optimize "$IN" "$DIR/$1" \
    --compress meshopt --texture-compress webp --texture-size "$2" \
    --join false --flatten false --instance false --palette false --simplify false --weld false \
    --prune-attributes false > "$LOG" || { cat "$LOG"; exit 1; }
  echo "$1: $(du -k "$DIR/$1" | cut -f1) KB"
done
