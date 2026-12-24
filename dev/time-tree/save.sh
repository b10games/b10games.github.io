#!/bin/bash
# saves the development copy on the side branch without touching the working tree: save.sh "message"
SP=/tmp/claude-0/s/796632787297/scratchpad; export GIT_INDEX_FILE=$SP/wip.index; cd /home/user/b10games.github.io; rm -f $GIT_INDEX_FILE
(cd $SP/arms/games/time-tree && node tools/stamp.mjs > /dev/null)
git read-tree HEAD && git --work-tree=$SP/arms add -A games/time-tree && T=$(git write-tree) && C=$(git commit-tree $T -p $(cat $SP/wip.last) -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01UyqxxgfAq53zAXgSwDvoFt") && echo $C > $SP/wip.last; unset GIT_INDEX_FILE
for i in 1 2 3 4; do git push origin $(cat $SP/wip.last):refs/heads/claude/time-tree-weapons 2>&1 | tail -1 && break; sleep $((2**i)); done; git status --short | head -3
