#!/bin/bash
for i in ${1:-0 1 2 3}; do echo "L.spire = $i" | ./lv.sh v - 5 > /dev/null; timeout 45 ./lv.sh v live/climb.js 40; done; echo "=== DONE"
