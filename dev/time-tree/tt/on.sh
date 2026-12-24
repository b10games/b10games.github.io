#!/bin/bash
# on.sh <folder> <log> "<test and its args>" …: one slot, one test after another, on a frozen copy of the game
SP=/tmp/claude-0/s/796632787297/scratchpad; cd $SP/tt; R=$1; L=$2; shift 2; : > $L
for a in "$@"; do n=$(echo "$a" | tr ' ,' '__'); echo "##### $a $(date -u +%T)" >> $L; TT_ROOT=$SP/$R timeout 1500 node ${a%% *}.js $( [[ "$a" == *" "* ]] && echo "${a#* }" ) > ${L%.log}_$n.out 2>&1; e=$?; grep -E "FAIL|Error|error|errors|passed|NOT |✗" ${L%.log}_$n.out | head -12 >> $L; echo "=== $a exit $e" >> $L; done; echo "=== DONE $(date -u +%T)" >> $L
