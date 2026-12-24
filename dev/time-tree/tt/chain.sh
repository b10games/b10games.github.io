#!/bin/bash
# chain.sh <log> <test> <test> …: runs suites one after another and keeps only the lines that matter
cd /tmp/claude-0/s/796632787297/scratchpad/tt; L=$1; shift; : > $L
for t in "$@"; do
  echo "=== $t $(date -u +%T)" >> $L
  timeout 1500 node $t.js > ${L%.log}_$t.out 2>&1; e=$?
  grep -E "FAIL|Error|error|errors|EXIT|passed|✗" ${L%.log}_$t.out | head -12 >> $L
  echo "--- exit $e" >> $L
done
echo "=== DONE $(date -u +%T)" >> $L
