#!/bin/bash
# then.sh <pid> <folder> <log> "<test args>" … : waits for a program to end, then runs the tests one after another
P=$1; shift; while kill -0 $P 2>/dev/null; do sleep 2; done; exec /tmp/claude-0/s/796632787297/scratchpad/tt/on.sh "$@"
