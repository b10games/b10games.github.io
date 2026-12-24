const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high', w: 1600, h: 1000 });
  await p.evaluate(() => { localStorage.clear(); __app.play(); });
  await ticks(p, 30);
  const shots = [['e', 0.5, 3.2], ['f', 1.1, 3.2], ['g', -2.65, 3.6]];
  for (const [n, yaw, ch] of shots) {
    await p.evaluate(([yaw]) => { __app.setTime(17.9, true); __app.player.place(203.6, 955.9, yaw); }, [yaw]);
    await p.evaluate(([ch]) => __app.lookG(205, 962, ch, 150, 860, 16), [ch]);
    for (let i = 0; i < 40; i++) { await ticks(p, 3); await sleep(30); }
    await p.evaluate(([ch]) => { __app.lookG(205, 962, ch, 150, 860, 16); for (const id of ['hud', 'bars', 'banner']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, [ch]);
    await ticks(p, 1, true); await ticks(p, 1, true);
    await p.screenshot({ path: OUT + 'thumb_' + n + '.png' });
    console.log('shot', n, await p.evaluate(() => { const P = __app.player.pos; return [P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1), __app.player.root ? __app.player.root.visible : '?'].join(' '); }));
  }
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
