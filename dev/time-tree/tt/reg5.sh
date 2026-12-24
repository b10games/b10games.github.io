#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt
for t in t16_sky t17_sky2 t14_travel t15_doorquest t13_audio t12b_map t12_journal t2_play t3_combat t7_restore t9_purify t10_ride t11_opening; do
  echo "=== $t" >> reg_tt5.log
  timeout 1500 node $t.js 2>&1 | grep -v "^shot" | tail -45 | cut -c1-500 >> reg_tt5.log
done
echo "=== DONE" >> reg_tt5.log
