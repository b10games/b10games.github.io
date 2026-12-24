#!/bin/bash
# the three that failed in reg9 (a test that played too soon, two screenshots that timed out), then the boot timing
cd /tmp/claude-0/s/796632787297/scratchpad/tt
rm -f reg_tt9b.log
for t in t21_people "t18_neon lift,canal,map" t17_sky2; do
  echo "=== $t $(date +%H:%M:%S)" >> reg_tt9b.log
  A=""; [ "${t#* }" != "$t" ] && A="${t#* }"; timeout 1800 node ${t%% *}.js $A 2>&1 | grep -v "^shot" | tail -45 | cut -c1-500 >> reg_tt9b.log
done
echo "=== boot $(date +%H:%M:%S)" >> reg_tt9b.log
rm -rf /tmp/claude-0/s/796632787297/scratchpad/headroot && mkdir -p /tmp/claude-0/s/796632787297/scratchpad/headroot
(cd /home/user/b10games.github.io && git archive HEAD games/time-tree | tar -x -C /tmp/claude-0/s/796632787297/scratchpad/headroot)
for i in 1 2; do
  TT_ROOT=/tmp/claude-0/s/796632787297/scratchpad/headroot timeout 600 node ab_boot.js >> reg_tt9b.log 2>&1
  timeout 600 node ab_boot.js >> reg_tt9b.log 2>&1
done
echo "=== DONE $(date +%H:%M:%S)" >> reg_tt9b.log
