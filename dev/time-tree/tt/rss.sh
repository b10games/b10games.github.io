#!/bin/bash
# how much memory every test page uses, every 10 seconds (ends by itself when no test page is left for a minute, or after 2 hours)
out=$1; : > $out; idle=0
for i in $(seq 1 720); do
  l=$(ps -eo pid,rss,etimes,args | grep "type=renderer" | grep -v grep | awk '{printf "%s:%d ", $1, $2/1024}')
  [ -z "$l" ] && idle=$((idle+1)) || idle=0; [ $idle -gt 6 ] && break
  echo "$(date -u +%T) $l" >> $out; sleep 10
done
