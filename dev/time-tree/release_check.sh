#!/bin/bash
# before every commit of the published game: the version list is fresh, every script can be read, everything imported exists
R=${1:-/home/user/b10games.github.io}; cd $R/games/time-tree && node tools/stamp.mjs && node tools/stamp.mjs --check && node --experimental-vm-modules --no-warnings /tmp/claude-0/s/796632787297/scratchpad/nodechk/syntax.mjs $R
