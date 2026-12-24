#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt; rm -f mt.out; [ -n "$2" ] && { echo "L.lf = '$2'" | ./lv.sh f - 20 > /dev/null 2>&1; ./lv.sh f live/lakeflags.js 30 > /dev/null 2>&1; }; echo "L.mt = $1" | ./lv.sh f - 20 > /dev/null; ./lv.sh f live/mtalk1.js 60 > mt1.out 2>&1; mv mt1.out mt.out
