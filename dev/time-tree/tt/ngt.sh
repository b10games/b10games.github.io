#!/bin/bash
# ./ngt.sh <live name> <age> <tag>: night pictures of an age
cd "$(dirname "$0")"; echo "L.go = '$2'" | ./lv.sh $1 - 10 > /dev/null; ./lv.sh $1 live/goera.js 90; echo "L.nt = '$3'; L.nh = 1; L.tune = null; L.np = null;" | ./lv.sh $1 - 10 > /dev/null; ./lv.sh $1 live/night.js 60; echo "=== DONE"
