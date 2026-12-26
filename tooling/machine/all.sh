#!/bin/sh
# Everything after a change to the model: export, bake, reflections, then pack for the page. The three light maps go one
# after another, because they share a scratch file. The rest doesn't touch them, so it runs beside them.
# $1: samples (160 to look, 900 for the final).
set -e; cd "$(dirname "$0")"; S=${1:-160}
sh run.sh build
( for w in key sky lamp; do sh run.sh bake $w 4096 "$S" | grep baked; done ) & A=$!
( sh run.sh export; sh run.sh land 1024 "$S" | grep baked; sh run.sh probe day; sh run.sh probe night ) & B=$!
wait $A; wait $B
"$BPY" pack.py | tail -14
cd ../..; npx gltf-transform optimize tooling/machine/out/raw.glb public/world/machine.glb --compress meshopt --simplify false --instance false --join false --flatten false --palette false --prune false | tail -1
# the lettering's own shadows come out of the light again
node tooling/machine/dump.mjs; "$BPY" tooling/machine/clean.py
