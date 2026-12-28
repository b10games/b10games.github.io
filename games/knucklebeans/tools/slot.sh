#!/bin/bash
# Runs a heavy command as soon as one of the slots is free, so that many people can share this machine. First come, first served (KB_FIRST=1 goes to the front).
# Browser tests draw with the processor and take every core, so only two of them run at once (more made the pages crash); Blender has three slots of its own.
D=${KB_SLOTS_DIR:-/tmp/kb-slots}; mkdir -p "$D"
case " $* " in *blender*) K=b; N=${KB_SLOTS:-3};; *) K=w; N=${KB_SLOTS:-2};; esac
Q="$D/queue_$K"; mkdir -p "$Q"; T="$Q/$([ -n "$KB_FIRST" ] && echo 0 || echo 1)_$(date +%s%N)_$$"; : > "$T"; trap 'rm -f "$T"' EXIT
# is nobody in front of me who is still alive?
first() { local t; for t in "$Q"/*; do [ "$t" = "$T" ] && return 0; kill -0 "${t##*_}" 2>/dev/null && return 1; rm -f "$t"; done; return 0; }
while true; do
  if first; then
    for i in $(seq 1 "$N"); do
      exec {fd}>"$D/$K$i"
      if flock -n "$fd"; then rm -f "$T"; ( exec {fd}>&-; exec "$@" ); r=$?; exec {fd}>&-; exit $r; fi
      exec {fd}>&-
    done
  fi
  sleep .25
done
