#!/bin/sh
# Everything after a change to the model: export, bake, reflections, then pack for the page. One after another, because
# they share the graphics card and write to the same folder. $1: samples (160 to look, 900 for the final).
set -e; cd "$(dirname "$0")"; S=${1:-160}
sh run.sh build; sh run.sh export
for w in key sky lamp; do sh run.sh bake $w 4096 "$S" | grep baked; done
sh run.sh land 1024 "$S" | grep baked
sh run.sh probe day; sh run.sh probe night
"$BPY" pack.py | tail -14
cd ../..; npx gltf-transform optimize tooling/machine/out/raw.glb public/world/machine.glb --compress meshopt --simplify false --instance false --join false --flatten false --palette false --prune false | tail -1
