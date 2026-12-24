#!/bin/bash
# Runs a heavy command (Blender, a browser test) as soon as one of the slots is free, so that many people can share this machine.
D=${KB_SLOTS_DIR:-/tmp/kb-slots}; N=${KB_SLOTS:-4}; mkdir -p "$D"
while true; do
  for i in $(seq 1 "$N"); do
    exec {fd}>"$D/$i"
    if flock -n "$fd"; then ( exec {fd}>&-; exec "$@" ); r=$?; exec {fd}>&-; exit $r; fi
    exec {fd}>&-
  done
  sleep .4
done
