#!/bin/bash
# wait for the forest pictures, then the two moved places, then the sky and the city
cd /tmp/claude-0/s/796632787297/scratchpad/tt; export TT_ROOT=/tmp/claude-0/s/796632787297/scratchpad/arms
while pgrep -f "t29_arms.js A forest" > /dev/null; do sleep 2; done
timeout 900 node t29_arms.js A forest mossmother,tidebreaker > t29Af2.log 2>&1
timeout 1400 node t29_arms.js A sky,city > t29Asc.log 2>&1; echo "=== exit $?" >> t29Asc.log
