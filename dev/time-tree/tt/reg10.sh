#!/bin/bash
# armour regression: the older suites, one after another
cd /tmp/claude-0/s/796632787297/scratchpad/tt
for t in t8_boss t7_restore t12_journal t17_sky2 t21_people t22_aegis t23_board; do
  echo "=== $t $(date -u +%T)"
  timeout 1500 node $t.js 2>&1 | grep -E "FAIL|Error|error|errors|EXIT|passed|✗" | head -12
  echo "--- exit ${PIPESTATUS[0]}"
done
echo "=== DONE $(date -u +%T)"
