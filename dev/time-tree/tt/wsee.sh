#!/bin/bash
# the walking player's last steps in short lines: wsee.sh <log> [lines]
tail -n 400 $1 | grep '^ *[0-9]* {' | python3 -c "
import sys,json
for l in sys.stdin:
    d=json.loads(l[l.index('{'):]); print(round(d['t']),d['step'],'gd',round(d['gd']),'pos',d['pos'],d['kind'],d['mk'],'st',d['st'],'hp',d['hp'],'falls',d['falls'],'foes',d['foes'],d['pr'][:30])" | tail -n ${2:-6}
