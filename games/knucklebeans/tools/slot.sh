#!/bin/bash
# Runs a heavy command as soon as one of the slots is free, so that many people can share this machine.
# Browser tests draw with the processor and take every core, so only two of them run at once (more made the pages crash); Blender has three slots of its own.
D=${KB_SLOTS_DIR:-/tmp/kb-slots}; mkdir -p "$D"
case " $* " in *blender*) K=b; N=${KB_SLOTS:-3};; *) K=w; N=${KB_SLOTS:-2};; esac
while true; do
  for i in $(seq 1 "$N"); do
    exec {fd}>"$D/$K$i"
    if flock -n "$fd"; then ( exec {fd}>&-; exec "$@" ); r=$?; exec {fd}>&-; exit $r; fi
    exec {fd}>&-
  done
  sleep .4
done
