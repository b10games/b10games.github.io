// candidate pictures for the site's card (800x500): rendered at 1600x1000 and scaled down later
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high', w: 1600, h: 1000 });
  await p.evaluate(() => { localStorage.clear(); __app.play(); });
  await ticks(p, 30);
  const shots = [
    // [name, hour, cam x,z,height above ground, target x,z,height, sprig x,z, sprig yaw]
    ['a', 17.6, 40, 330, 14, -40, -60, 120, 46, 318, 2.6],
    ['b', 9.8, 300, 520, 22, -40, -60, 110, 292, 506, 2.4],
    ['c', 17.9, 205, 960, 9, 150, 860, 14, 196, 948, 2.9],
    ['d', 18.3, -150, 640, 12, -40, -60, 140, -146, 628, 3.1]
  ];
  for (const [n, h, cx, cz, ch, tx, tz, th, sx, sz, sy] of shots) {
    await p.evaluate(([h, sx, sz, sy]) => { __app.setTime(h, true); __app.player.place(sx, sz, sy); __app.player.vel && __app.player.vel.set(0, 0, 0); }, [h, sx, sz, sy]);
    await p.evaluate(([cx, cz, ch, tx, tz, th]) => __app.lookG(cx, cz, ch, tx, tz, th), [cx, cz, ch, tx, tz, th]);
    for (let i = 0; i < 40; i++) { await ticks(p, 3); await sleep(30); }
    await p.evaluate(([cx, cz, ch, tx, tz, th]) => __app.lookG(cx, cz, ch, tx, tz, th), [cx, cz, ch, tx, tz, th]);
    await ticks(p, 1, true); await ticks(p, 1, true);
    await p.screenshot({ path: OUT + 'thumb_' + n + '.png' });
    console.log('shot', n);
  }
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
