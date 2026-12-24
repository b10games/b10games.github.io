#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt
for t in t13_audio t12b_map t12_journal t2_play t3_combat t7_restore t9_purify t10_ride t11_opening; do
  echo "=== $t" >> reg_tt3.log
  timeout 900 node $t.js 2>&1 | tail -40 | cut -c1-400 >> reg_tt3.log
done
echo "=== DONE" >> reg_tt3.log
