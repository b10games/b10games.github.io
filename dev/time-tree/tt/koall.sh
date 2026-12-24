#!/bin/bash
# all knock-outs in the live game v, one after another
cd "$(dirname "$0")"
./lv.sh v live/vre.js 60 | tail -1
echo "await ev(() => { __app.play && __app.state !== 'play' && __app.play(); }); await ev(() => { const A = __app, B = A.boss, F = A.prog.flags; delete F.gloamhorn; F.gloamhorn = 0; B.toDormant ? B.toDormant() : B.sleep ? B.sleep() : B.sync(); A.setTime(11, true); }); L.kb = 'gloamhorn'; L.kp = [-905 + 60, 255 + 61]; log(await ev(() => __app.boss.state + ' ' + __app.boss.id));" | ./lv.sh v - 20
./lv.sh v live/ko.js 60 | cut -c1-1200
echo "L.secs = 6" | ./lv.sh v - 5 > /dev/null; ./lv.sh v live/bossnow.js 20
echo "L.kb = null; L.kp = [-460, 990];" | ./lv.sh v - 5 > /dev/null; ./lv.sh v live/ko.js 40 | cut -c1-900
echo "L.go = 'city'" | ./lv.sh v - 5 > /dev/null; ./lv.sh v live/goera.js 60
echo "L.kb = 'aegis'; L.kp = [-905 + 62, 255 - 8]; await ev(() => { __app.setTime(22, true); }); log(await ev(() => __app.boss.state + ' ' + __app.boss.id));" | ./lv.sh v - 20
./lv.sh v live/ko.js 60 | cut -c1-1200
./lv.sh v live/bossnow.js 20
echo "L.kb = null; L.kp = [160, 700];" | ./lv.sh v - 5 > /dev/null; ./lv.sh v live/ko.js 40 | cut -c1-900
echo "=== DONE"
