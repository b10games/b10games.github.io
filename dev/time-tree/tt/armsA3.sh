#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt; export TT_ROOT=/tmp/claude-0/s/796632787297/scratchpad/arms
timeout 1400 node t29_arms.js A ${1:-sky,city} $2 > ${3:-t29Asc}.log 2>&1; echo "=== exit $?" >> ${3:-t29Asc}.log
