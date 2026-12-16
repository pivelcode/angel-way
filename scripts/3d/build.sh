#!/usr/bin/env bash
# Showroom 3D completo: exportar → Blender → comprimir (docs/06-showroom-3d.md).
# Uso: scripts/3d/build.sh [tamaño del mapa, 4096] [muestras, 128]
set -euo pipefail
cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
[ -d scripts/3d/node_modules ] || (cd scripts/3d && npm install --silent)
NODE_PATH=scripts/3d/node_modules node scripts/3d/export_glb.mjs
"$BLENDER" -b --factory-startup --python scripts/3d/showroom.py -- --size "${1:-4096}" --samples "${2:-128}" 2>&1 | grep -E '^\[showroom|Error'
bash scripts/3d/optimize.sh
