#!/bin/bash
# ./film.sh <sheet name> <go: true|false> "<file>" "<function>" "t,t,t" [cols] [cell width]
cd "$(dirname "$0")"
echo "L.go = $2; L.film = ['$3', '$4']; L.at = [$5];" | ./lv.sh f - 20 > /dev/null
OUT=$(./lv.sh f live/film.js 110); echo "$OUT" | cut -c1-600
F=$(echo "$OUT" | grep -o "FILES [^|]*" | sed 's/FILES //'); cd out && python3 ../sheet.py $1.png ${6:-2} ${7:-900} $F
