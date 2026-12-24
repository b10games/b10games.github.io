#!/bin/bash
# blender/build.sh bean.py weapon_hammer.py ...   builds models (each file writes its own assets/*.glb)
cd "$(dirname "$0")"; export PYTHONDONTWRITEBYTECODE=1
for f in "$@"; do echo "== $f"; ../tools/slot.sh blender -b --factory-startup --python-exit-code 1 -P "$f" -- 2>&1 | grep -vE "^$|Blender [0-9]|Blender quit|INFO:|WARN \(bpy|Draco mesh|^ *prune: |SyntaxWarning|new_name|Read prefs|^\[|addon" ; [ ${PIPESTATUS[0]} -eq 0 ] || { echo "FAILED $f"; exit 1; }; done
