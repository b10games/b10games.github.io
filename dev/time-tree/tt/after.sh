#!/bin/bash
# after.sh <log to wait for> <folder> <new log> "<test args>" … : starts when another slot has written === DONE
W=$1; shift; while ! grep -q "=== DONE" "$W" 2>/dev/null; do sleep 3; done; exec ./on.sh "$@"
