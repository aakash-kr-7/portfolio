#!/bin/sh
# Runs build.py with Blender's Python module, hiding its chatter. BPY is a Python 3.11 that has bpy installed.
"${BPY:?set BPY to a Python 3.11 with bpy installed}" "$(dirname "$0")/build.py" "$@" 2>&1 | grep -vE "^(Fra:|Saved|Time|$)|INFO" | tail -25
