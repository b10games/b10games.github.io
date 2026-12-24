#!/bin/bash
# ./lktalk.sh <flags point> '<json for L.fq or -> ' '<json for L.tk>' <cols> <cell width>   (film first, then the talk that follows it)
cd /tmp/claude-0/s/796632787297/scratchpad/tt; rm -f lkt.out; [ "$1" != "-" ] && { echo "L.lf = '$1'" | ./lv.sh f - 20 > /dev/null 2>&1; ./lv.sh f live/lakeflags.js 30 > lkt0.out 2>&1; }
[ "$2" != "-" ] && { echo "L.fq = $2" | ./lv.sh f - 20 > /dev/null; ./lv.sh f live/lakefilm.js 120 > lkf.out 2>&1; }
echo "L.tk = $3" | ./lv.sh f - 20 > /dev/null; ./lv.sh f live/laketalk.js 150 > lkt1.out 2>&1; N=$(grep '^FILES' lkt1.out | tail -1 | sed 's/^FILES //'); cd out && [ -n "$N" ] && python3 ../sheet.py lkt.png $4 $5 $N; cat ../lkt1.out > ../lkt.out; echo sheet >> ../lkt.out
