// Mossbrook from a few angles, by day and at night, and from the hero's own camera at the start.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.argv[2] || 'high') });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(60); } };
  const shot = async (name, cam, h = 10.5) => { await p.evaluate(([c, h]) => { __app.setTime(h); __app.lookG(...c); }, [cam, h]); await settle(5); await ticks(p, 1, true); await p.screenshot({ path: OUT + 'v_' + name + '.png' }); console.log('shot', name); };
  await p.evaluate(() => { __app.spawner.camps = []; });
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  const S = [
    ['air', [55, 985, 70, 150, 875, 0]],
    ['square', [154, 912, 4, 150, 878, 3]],
    ['west', [73, 845, 3.5, 150, 880, 3]],
    ['rowan', [147, 838, 3, 129, 813, 7]],
    ['east', [220, 862, 5, 150, 880, 2]],
    ['mill', [228, 950, 3, 256, 925, 3]],
    ['smithy', [111, 869, 3, 118.4, 853, 1.5]],
    ['farm', [150, 945, 5, 170, 995, 0]],
    ['night', [154, 912, 4, 150, 878, 3], 21.5]
  ];
  for (const [n, c, h] of S) if (!only || only.includes(n)) await shot(n, c, h);
  if (!only || only.includes('start')) {
    await p.evaluate(() => { __app.setTime(10.5); __app.play(); });
    await settle(6); await ticks(p, 1, true); await p.screenshot({ path: OUT + 'v_start.png' });
    console.log('start at', await p.evaluate(() => { const P = __app.player.pos; return [P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1)].join(' '); }));
  }
  console.log('village mesh tris', await p.evaluate(() => { const v = __app.era.village; let t = 0; for (const k of ['wall', 'roof', 'glass', 'cloth']) if (v[k]) t += v[k].geometry.attributes.position.count / 3; return Math.round(t); }), 'trees', await p.evaluate(() => __app.era.village.trees.length));
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 10).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
