#!/bin/bash
# the rest of the checks on the door copy, one after another in this slot
cd /tmp/claude-0/s/796632787297/scratchpad/tt
export TT_ROOT=/tmp/claude-0/s/796632787297/scratchpad/door
timeout 1500 node t21_people.js > d21.log 2>&1; echo "=== t21 exit $?" >> d21.log
timeout 1500 node t27_keep.js B > d27B.log 2>&1; echo "=== t27B exit $?" >> d27B.log
