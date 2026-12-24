// The opening film on a new game: pictures through it, everything put back afterwards (the Gloom, the
// Tree's colours, the time of day), the first quest starting; then a second new game skipped with Escape.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high' });
  const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(25); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'op_' + name + '.png' }); };
  const world = () => p.evaluate(() => { const T = __app.era.tree; const kinds = {}; for (const c of __app.scene.children) { const k = c.type + (c.name ? ':' + c.name : ''); kinds[k] = (kinds[k] || 0) + 1; }
    return JSON.stringify({ state: __app.state, corr: Array.from({ length: 9 }, (_, i) => +window.__U?.uCorr?.value?.[i]?.w?.toFixed?.(2)), vein: T.veinMat.color.getHexString(), rim: T.rim.material.color.getHexString(), hollow: T.hollow.material.color.getHexString(), sick: T.sick ? T.sick.material.uuid.slice(0, 6) : null, time: +__app.sky.time.toFixed(2), frozen: __app.sky.frozen, exposure: __app.post.fx.exposure, fade: __app.post.fx.fade, hud: __app.hud.root.className, n: __app.scene.children.length, kinds }); });
  await p.evaluate(async () => { const m = await import('/games/time-tree/js/core/engine.js'); window.__U = m.U; });
  await p.evaluate(() => { localStorage.clear(); });
  const before = await world();
  console.log('before', before);
  await p.evaluate(() => __app.play(true));
  let last = 0;
  for (const t of [2.5, 9, 14.5, 18.5, 21, 23.5, 25.5, 26.8, 28, 29.5, 31, 33.5, 37.5]) { await run(t - last); last = t; await snap(String(t)); console.log('t', t, await p.evaluate(() => (__app.director ? __app.director.t.toFixed(1) : 'none') + ' ' + document.getElementById('caption').textContent.slice(0, 50))); }
  await run(2.5);
  console.log('after film', await world());
  await run(1.6);
  console.log('quest', await p.evaluate(() => __app.quests.state('sprout')), 'hero', await p.evaluate(() => { const P = __app.player, s = __app.era.spawn; return Math.hypot(P.pos.x - s.x, P.pos.z - s.z).toFixed(2); }));
  await snap('play');
  // a second new game, skipped
  await p.evaluate(() => { localStorage.clear(); __app.prog.flags = {}; __app.prog.quests = {}; });
  await p.evaluate(() => __app.play(true));
  await run(3);
  await p.evaluate(() => { __app.key('Escape', true); }); await ticks(p, 2); await p.evaluate(() => { __app.key('Escape', false); }); await run(0.5);
  console.log('skipped', await world());
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})();
