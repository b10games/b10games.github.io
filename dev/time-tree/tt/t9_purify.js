// The end of the Gloamhorn fight, quickly: wake him, skip the film, beat him at once, then watch where
// Sprig and the seed are during the purify film (Sprig should be stepped back to ~9 m).
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=med' });
  const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(10); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'pu_' + name + '.png' }); };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(11, false); __app.play(); __app.god = true; });
  await run(0.5);
  const R = await p.evaluate(() => { const r = __app.era.ring; return { x: r.x, z: r.z }; });
  await p.evaluate(R => { const P = __app.player; P.place(R.x + 21, R.z + 21, Math.atan2(-1, -1)); }, R);
  await run(0.3);
  await p.evaluate(() => { if (__app.director) __app.director.finish(true); });
  await run(0.5);
  // stand right against him, like after a sword combo
  await p.evaluate(() => { const b = __app.boss, P = __app.player; b.clearAttack(); b.state = 'stalk'; const r = __app.era.ring, ox = b.pos.x - r.x, oz = b.pos.z - r.z, l = Math.hypot(ox, oz) || 1; b.pos.set(r.x + ox / l * 33, b.pos.y, r.z + oz / l * 33); P.place(r.x + ox / l * 36, r.z + oz / l * 36, 0); });
  await run(0.1);
  const D = () => p.evaluate(() => { const b = __app.boss, P = __app.player; return { st: __app.state, b: b.state, d: +Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z).toFixed(2), t: __app.director ? +__app.director.t.toFixed(2) : null }; });
  console.log('before', JSON.stringify(await D()));
  await p.evaluate(() => { const b = __app.boss; b.hit(b.hp + 10, null, {}); });
  for (const t of [1, 2, 2.4, 2.6, 3, 4, 5.5, 7, 8.5, 9.8, 10.6]) { await run(t - (globalThis.__last || 0)); globalThis.__last = t; console.log('t', t, JSON.stringify(await D())); if ([5.5, 8.5, 9.8, 10.6].includes(t)) await snap(String(t)); }
  await run(1.5);
  console.log('after', JSON.stringify(await D()), 'seed', await p.evaluate(() => { const s = __app.restore.seeds.find(s => s.id === 'seed-arena'); return s ? [Math.round(s.pos.x), Math.round(s.pos.z)] : null; }), 'items', await p.evaluate(() => JSON.stringify(__app.prog.items)));
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})();
