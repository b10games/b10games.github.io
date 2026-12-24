#!/bin/bash
# ./lkfilm.sh '<json for L.fq>' <cols> <cell width> [secs]
cd /tmp/claude-0/s/796632787297/scratchpad/tt; echo "L.fq = $1" | ./lv.sh f - 20 > /dev/null; ./lv.sh f live/lakefilm.js ${4:-120} > lkf.out 2>&1; N=$(grep '^lv_f' lkf.out | tail -1); cd out && python3 ../sheet.py lkf.png $2 $3 $N && echo sheet >> ../lkf.out
