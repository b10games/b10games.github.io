#!/bin/bash
# waits for a slot, then lets the walking player play: walk.sh <log to wait for> <folder> <name> <args…>
SP=/tmp/claude-0/s/796632787297/scratchpad; cd $SP/tt; W=$1; R=$2; N=$3; shift 3; while ! grep -q "=== DONE" "$W" 2>/dev/null; do sleep 2; done; TT_ROOT=$SP/$R timeout 1500 node t41_walk.js "$@" > $N.log 2>&1; echo "exit $?" >> $N.log
