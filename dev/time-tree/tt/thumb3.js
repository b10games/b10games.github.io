const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high', w: 1600, h: 1000 });
  await p.evaluate(() => { localStorage.clear(); __app.play(); });
  await ticks(p, 30);
  // Sprig on the village green looking towards the Time Tree; the play camera behind
  const shots = [['n', 90, 420, 0], ['o', 30, 300, 0]];
  for (const [n, x, z, add] of shots) {
    await p.evaluate(([x, z, add]) => {
      __app.setTime(17.9, true);
      const yaw = Math.atan2(-40 - x, -60 - z) + add; __app.player.place(x, z, yaw);
      __app.cam.pitch = -0.3; __app.cam.dist = 7.5; __app.cam.snap(__app.player.pos, yaw + Math.PI);
      for (const id of ['hud', 'bars', 'banner']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    }, [x, z, add]);
    for (let i = 0; i < 40; i++) { await ticks(p, 3); await sleep(30); }
    await ticks(p, 1, true); await ticks(p, 1, true);
    await p.screenshot({ path: OUT + 'thumb_' + n + '.png' });
    console.log('shot', n, await p.evaluate(() => [__app.state, __app.cam.yaw.toFixed(2), __app.player.yaw.toFixed(2)].join(' ')));
  }
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
