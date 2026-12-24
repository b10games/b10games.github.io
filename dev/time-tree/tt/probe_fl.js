const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=med' });
  const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(10); } };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.prog.flags.gloamhorn = 1; __app.boss.sync(); __app.play(); __app.god = true; });
  await run(0.5);
  await p.evaluate(() => { const P = __app.player, b = __app.boss; P.place(P.pos.x + 40, P.pos.z + 30, 1.2); b.pos.set(P.pos.x + 3, P.pos.y, P.pos.z); b.yaw = 1.2; __app.riding.mountUp(); __app.cam.yaw = 1.2 + Math.PI; __app.bus.on('trample', () => window.__tr = (window.__tr || 0) + 1); });
  await run(1);
  await p.evaluate(() => { __app.key('KeyW', true); __app.key('ShiftLeft', true); });
  await run(2.5);
  console.log(await p.evaluate(() => { const R = __app.riding, P = __app.player; const act = R.fl.filter(f => f.t < 3.2); const f = act[0]; return JSON.stringify({ speed: R.speed, n: act.length, f: f && { x: f.x, y: f.y, z: f.z, t: f.t, s: f.s }, terr: f && __app.era.groundAt(f.x, f.z), steed: [__app.boss.pos.x, __app.boss.pos.y, __app.boss.pos.z], visible: R.flowers.visible, inScene: !!R.flowers.parent, count: R.flowers.count }); }));
  await p.evaluate(() => { __app.key('ShiftLeft', false); __app.key('KeyW', false); __app.cam.yaw = __app.boss.yaw + 2.4; __app.cam.pitch = 0.6; });
  await run(0.3);
  await ticks(p, 1, true); await p.screenshot({ path: OUT + 'probe_fl.png' });
  await close();
})();
