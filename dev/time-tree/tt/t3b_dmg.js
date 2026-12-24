const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs } = await open({ query: '?q=low' });
  await p.evaluate(() => { __app.setTime(10.5); __app.play(); const P = __app.player; P.place(-140, 790, -2.2); __app.cam.snap(P.pos, P.yaw + Math.PI); __app.god = true;
    window.__log = []; const C = __app.combat, s0 = C.strike.bind(C); C.strike = (e, o, dir) => { const h = e.hp; s0(e, o, dir); __log.push([e.kind, Math.round(h), Math.round(e.hp), o.dmg, C.act && C.act.kind, +C.buffT.toFixed(2)].join(',')); }; });
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(50); }
  // put one gloomling right in front
  await p.evaluate(() => { const P = __app.player, C = __app.combat; for (const e of C.enemies) e.remove(); C.enemies = []; __app.spawner.camps.forEach(c => { c.on = true; c.alive = []; });
    const { Enemy } = window.__mods || {}; });
  const r = await p.evaluate(async () => {
    const m = await import('./js/actors/enemies.js'); const P = __app.player, C = __app.combat;
    const e = new m.Enemy(__app, 'gloomling', P.pos.x + Math.sin(P.yaw) * 2, P.pos.z + Math.cos(P.yaw) * 2, null); C.enemies.push(e); e.aggro = true; e.state = 'chase';
    return C.enemies.length;
  });
  console.log('enemies', r);
  const click = async () => { await p.evaluate(() => { const I = __app.input; I.mhit[0] = true; I.mb[0] = true; }); await ticks(p, 1); await p.evaluate(() => { __app.input.mb[0] = false; }); };
  for (let k = 0; k < 4; k++) { await click(); await ticks(p, 30); }
  console.log((await p.evaluate(() => __log)).join('\n'));
  console.log(errs().join('\n') || 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
