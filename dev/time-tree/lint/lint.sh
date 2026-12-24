#!/bin/bash
# names that do not exist, double keys and the like: lint.sh <folder under SP: arms|pub>   (remembers files that have not changed)
SP=/tmp/claude-0/s/796632787297/scratchpad; cd $SP/lint; n=${1:-arms}; mkdir -p src_$n; (cd $SP/$n/games/time-tree && find js -name '*.js') > /tmp/claude-0/s/796632787297/scratchpad/lint/list_$n.txt
while read f; do cmp -s $SP/$n/games/time-tree/$f src_$n/$f || { mkdir -p src_$n/$(dirname $f); cp $SP/$n/games/time-tree/$f src_$n/$f; }; done < /tmp/claude-0/s/796632787297/scratchpad/lint/list_$n.txt
(cd src_$n && find js -name '*.js') | while read f; do [ -f $SP/$n/games/time-tree/$f ] || rm -f src_$n/$f; done
npx eslint --cache --cache-strategy content --cache-location .cache_$n src_$n && echo "lint $n: no faults"
