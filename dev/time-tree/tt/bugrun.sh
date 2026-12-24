#!/bin/bash
# bugrun.sh <json for L.b> <cols> <cell width>: rides Burdock in the live game f and makes one sheet of the pictures
cd /tmp/claude-0/s/796632787297/scratchpad/tt; echo "L.b = $1" | ./lv.sh f - 10 > /dev/null; ./lv.sh f live/bug.js ${4:-100} > bug.out 2>&1; grep -v "^lv_f" bug.out | cut -c1-160; N=$(grep "^lv_f" bug.out | tail -1); [ -n "$N" ] && (cd out && python3 ../sheet.py bug.png ${2:-5} ${3:-300} $N | tail -1)
