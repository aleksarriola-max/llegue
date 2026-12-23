#!/bin/sh
# Rebuilds src/town/assets from the models. PY is a Python with bpy, numpy and embreex; packing needs
# @gltf-transform/core, /extensions, /functions and meshoptimizer (npm i --no-save); signs need fonttools and brotli.
set -e
cd "$(dirname "$0")"
[ -f /tmp/gab.ttf ] || python3 -c "from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont as i; f=TTFont('../node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2'); f.flavor=None; i(f,{'wght':800}).save('/tmp/gab.ttf')"
${PY:-python3} export.py /tmp/town.glb
(cd "${PACK:-..}" && node "${PACKER:-scripts/pack-town.mjs}" /tmp/town.glb /tmp/town.min.glb >/dev/null)
cp /tmp/town.min.glb ../src/town/assets/town.glb; cp /tmp/town.json ../src/town/assets/plants.json
