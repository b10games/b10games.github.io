// The planting scene's camera: from several approach directions, does it ever go into a standing stone?
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high' });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'c_' + name + '.png' }); };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.play(); });
  await settle(3);
  const G = await p.evaluate(() => { const s = __app.era.shrines.glade; return { x: s.x, z: s.z, gy: s.gy, top: s.top }; });
  for (const [k, ang] of [[0, 0.3], [1, 2.2], [2, 4.0], [3, 5.3]]) {
    // a fresh, unhealed glade each time
    await p.evaluate(() => { const a = __app; a.prog.healed = {}; a.prog.cleared = { 'glade-a': 1, 'glade-b': 1 }; a.prog.items.timeseed = 1; a.era.applyHeal && a.era.applyHeal(); a.restore.sync(false); });
    // stand 3 m out at this angle; the normal camera behind
    await p.evaluate(([G, ang]) => { const P = __app.player; P.place(G.x + Math.sin(ang) * 3, G.z + Math.cos(ang) * 3, ang + Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [G, ang]); await settle(3);
    for (let i = 0; i < 10; i++) { await ticks(p, 3); }
    await p.evaluate(() => { __app.key('KeyE', true); }); await ticks(p, 1); await p.evaluate(() => { __app.key('KeyE', false); });
    let minD = 99, at = 0, t = 0, shots = [0.4, 1.0, 1.6, 3.0, 5.0];
    for (let f = 0; f < 60 * 8.3; f++) {
      const r = await p.evaluate(G => { __app.tick(1 / 60, false); const c = __app.camera.position, st = __app.state; let m = 99; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, sx = G.x + Math.cos(a) * 4.6, sz = G.z + Math.sin(a) * 4.6; if (c.y < G.gy + 4) m = Math.min(m, Math.hypot(c.x - sx, c.z - sz)); } return { m, st, cr: Math.hypot(c.x - G.x, c.z - G.z), cy: c.y - G.gy }; }, G);
      t += 1 / 60; if (r.m < minD) { minD = r.m; at = t; }
      if (shots.length && t >= shots[0]) { shots.shift(); if (k < 2) await snap(k + '_' + t.toFixed(1)); }
      if (r.st !== 'cine') break;
      if (f % 60 === 0) await sleep(10);
    }
    console.log('approach', ang, 'closest to a stone', minD.toFixed(2), 'm at', at.toFixed(2), 's');
  }
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
