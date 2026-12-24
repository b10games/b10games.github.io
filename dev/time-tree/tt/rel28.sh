#!/bin/bash
cd /tmp/claude-0/s/796632787297/scratchpad/tt; export TT_ROOT=/tmp/claude-0/s/796632787297/scratchpad/door
timeout 1500 node t28_gather.js B > t28B2.log 2>&1; echo "=== B exit $?" >> t28B2.log
timeout 1500 node t28_gather.js A > t28A2.log 2>&1; echo "=== A exit $?" >> t28A2.log
