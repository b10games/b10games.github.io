#!/bin/bash
# publishes a frozen copy of the game to main without touching the working tree: release_from.sh <folder> <file with the message>
SP=/tmp/claude-0/s/796632787297/scratchpad; F=$1; M=$2; cd /home/user/b10games.github.io || exit 1
git fetch -q origin main && [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "main has moved: look first"; exit 1; }
bash $SP/release_check.sh $F | tail -1
export GIT_INDEX_FILE=$SP/rel.index; rm -f $GIT_INDEX_FILE; git read-tree HEAD && git --work-tree=$F add -A games/time-tree && T=$(git write-tree) || exit 1
git diff-tree --stat HEAD $T | tail -40
[ "$3" = "go" ] || { echo "(only looked; add 'go' to publish)"; exit 0; }
C=$(git commit-tree $T -p HEAD -F $M) || exit 1; unset GIT_INDEX_FILE
git update-ref refs/heads/main $C && git reset -q && for i in 1 2 3 4; do git push -u origin main 2>&1 | tail -1 && break; sleep $((2**i)); done; git log -1 --format='%h %s'; git status --short | wc -l
