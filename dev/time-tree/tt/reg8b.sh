#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt
rm -f reg_tt8b.log
for t in t2_play t3_combat t7_restore t9_purify t10_ride t11_opening; do
  echo "=== $t" >> reg_tt8b.log
  A=""; [ "${t#* }" != "$t" ] && A="${t#* }"; timeout 1500 node ${t%% *}.js $A 2>&1 | grep -v "^shot" | tail -45 | cut -c1-500 >> reg_tt8b.log
done
echo "=== DONE" >> reg_tt8b.log
