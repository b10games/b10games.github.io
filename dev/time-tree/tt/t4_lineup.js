// The creatures side by side (in daylight, on green grass), then the Wilted Glade's colours.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs } = await open({ query: '?q=' + (process.argv[2] || 'high') });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(60); } };
  await p.evaluate(() => { __app.setTime(11); __app.play(); const P = __app.player; P.place(40, 760, 0); __app.cam.snap(P.pos, Math.PI); __app.god = true; __app.spawner.camps = []; });
  await settle(8);
  await p.evaluate(async () => {
    const m = await import('./js/actors/enemies.js'); const P = __app.player, C = __app.combat;
    const kinds = ['gloomling', 'thornback', 'murkwisp', 'brute'];
    kinds.forEach((k, i) => { const e = new m.Enemy(__app, k, P.pos.x - 6 + i * 4, P.pos.z + 9, null); e.yaw = Math.PI; e.update = function (dt) { this.t += dt; this.animate(dt); }; C.enemies.push(e); });
    __app.cam.yaw = Math.PI; __app.cam.pitch = 0.08; __app.cam.dist = 6;
  });
  await settle(3);
  await ticks(p, 1, true); await p.screenshot({ path: OUT + 'e_lineup.png' });
  // a close look at a Gloomling
  await p.evaluate(() => { const P = __app.player, e = __app.combat.enemies[0]; P.place(e.pos.x + 0.4, e.pos.z - 3.2, 0); __app.cam.snap(P.pos, Math.PI); __app.cam.pitch = 0.02; __app.cam.dist = 2.6; });
  await settle(2); await ticks(p, 1, true); await p.screenshot({ path: OUT + 'e_gloomling.png' });
  // the glade
  await p.evaluate(() => { const P = __app.player; for (const e of __app.combat.enemies) e.remove(); __app.combat.enemies = []; P.place(-120, 800, -2); __app.cam.snap(P.pos, P.yaw + Math.PI); __app.cam.dist = 4.4; __app.cam.pitch = 0.12; });
  await settle(6); await ticks(p, 1, true); await p.screenshot({ path: OUT + 'e_glade.png' });
  console.log(errs().join('\n') || 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
