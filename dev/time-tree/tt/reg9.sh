#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt
rm -f reg_tt9.log
for t in t22_aegis t21_people t20_citysys t20c_cells "t18_neon lift,canal,map" t19_cityaudio t16_sky t17_sky2 t14_travel t15_doorquest t13_audio t12b_map t12_journal t2_play t3_combat t7_restore t9_purify t10_ride t11_opening; do
  echo "=== $t $(date +%H:%M:%S)" >> reg_tt9.log
  A=""; [ "${t#* }" != "$t" ] && A="${t#* }"; timeout 1800 node ${t%% *}.js $A 2>&1 | grep -v "^shot" | tail -45 | cut -c1-500 >> reg_tt9.log
done
echo "=== DONE $(date +%H:%M:%S)" >> reg_tt9.log
