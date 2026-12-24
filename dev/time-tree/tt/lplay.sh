#!/bin/bash
# ./lplay.sh <log> '<json L.pl>' <cols> <cell width> [secs]   plays a piece of the lake with real keys; sheet out/<log>.png
cd /tmp/claude-0/s/796632787297/scratchpad/tt; rm -f $1.done; echo "L.pl = $2" | ./lv.sh f - 20 > /dev/null; ./lv.sh f live/lakeplay.js ${5:-150} > $1.out 2>&1; N=$(grep '^lv_f' $1.out | tail -1); [ -n "$N" ] && cd out && python3 ../sheet.py $1.png $3 $4 $N > /dev/null && cd ..; touch $1.done
