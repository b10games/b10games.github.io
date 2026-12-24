#!/bin/bash
# lv.sh <name> <file.js | -> [seconds to wait]: hands a little program to the open game and prints what it says
SP=/tmp/claude-0/s/796632787297/scratchpad; D=$SP/tt/live/$1; n=1; while [ -e $D/$n.js ]; do n=$((n+1)); done
if [ "$2" = "-" ]; then cat > $D/$n.part; else cp "$2" $D/$n.part; fi; mv $D/$n.part $D/$n.js
W=${3:-100}; for i in $(seq 1 $((W*5))); do [ -e $D/$n.out ] && { cat $D/$n.out; exit 0; }; sleep 0.2; done; echo "(still running: $D/$n.out)"
