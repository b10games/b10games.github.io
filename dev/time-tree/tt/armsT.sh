#!/bin/bash
# one slot, one part after another, on the frozen copy: tt/armsT.sh <log> "<args>" "<args>" …
cd /tmp/claude-0/s/796632787297/scratchpad/tt; L=$1; shift; : > $L
for a in "$@"; do echo "##### $a $(date -u +%T)" >> $L; TT_ROOT=/tmp/claude-0/s/796632787297/scratchpad/armsT timeout 1500 node t29_arms.js $a >> $L 2>&1; echo "=== $a exit $?" >> $L; done; echo "=== DONE $(date -u +%T)" >> $L
