// A look at the Magic Forest: load, then pictures from several places and times of day.
const { open, ticks, close, OUT } = require('./lib');
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.argv[2] || 'high') });
  console.log('loaded in', loadMs, 'ms');
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  const shots = [
    ['title', null, 9.5],
    ['village_to_tree', [150, 1000, 40, -40, -60, 120], 9.5],
    ['meadow_eye', [80, 600, 1.7, -40, -60, 140], 15.5],
    ['grove_eye', [-300, 300, 1.7, -500, 300, 5], 11],
    ['lake', [600, 760, 30, 1230, 604, 50], 11],
    ['fall_close', [1120, 640, 12, 1230, 604, 40], 12],
    ['whisper_eye', [-480, 640, 1.8, -700, 560, 20], 10],
    ['fen', [-860, 160, 40, -1100, -20, 0], 13],
    ['tree_base', [-40, 120, 2, -40, -60, 60], 10],
    ['peaks', [200, -700, 40, 200, -1300, 200], 12],
    ['sunset_tree', [300, 300, 40, -40, -60, 120], 18.7],
    ['night', [100, 700, 4, -40, -60, 140], 22.5]
  ].filter(s => !only || only.includes(s[0]));
  for (const [name, cam, h] of shots) {
    const t0 = Date.now();
    await p.evaluate(([cam, h]) => { __app.setTime(h); if (cam) __app.lookG(...cam); }, [cam, h]);
    await ticks(p, 120, false);
    await ticks(p, 1, true);
    await p.screenshot({ path: OUT + 'w_' + name + '.png' });
    const st = await p.evaluate(() => ({ tiles: __app.era.terrain.visible.size, pend: __app.era.terrain.pendingCount, fx: __app.fx.add.n + __app.fx.norm.n }));
    console.log(name, JSON.stringify(st), (Date.now() - t0) + 'ms');
  }
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 10).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
