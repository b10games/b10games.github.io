// Sprig in the world: stand, run, jump, double jump, glide, dash, swim. Pictures of each.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.argv[2] || 'high') });
  console.log('loaded in', loadMs, 'ms');
  const st = () => p.evaluate(() => { const P = __app.player; return { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), mode: P.mode, ground: P.ground, sp: +P.speed.toFixed(2), st: Math.round(P.st), vy: +P.vel.y.toFixed(2) }; });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(60); } };
  const shot = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'p_' + name + '.png' }); console.log(name, JSON.stringify(await st())); };
  const key = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  await p.evaluate(() => { __app.setTime(10); __app.play(); });
  await settle(8);
  await shot('spawn');
  // run forward 2 s
  await key('KeyW', true); for (let i = 0; i < 12; i++) { await ticks(p, 10); await sleep(30); } await shot('run');
  // turn the camera a bit and keep running while jumping
  await key('Space', true); await ticks(p, 2); await key('Space', false); await ticks(p, 14); await shot('jump');
  await key('Space', true); await ticks(p, 2); await key('Space', false); await ticks(p, 8); await shot('double');
  await ticks(p, 10); await key('Space', true); await ticks(p, 2); await ticks(p, 30); await shot('glide');
  await key('Space', false); await ticks(p, 120); await shot('landed');
  await key('KeyW', false);
  // dash
  await key('ShiftLeft', true); await ticks(p, 6); await shot('dash'); await key('ShiftLeft', false); await ticks(p, 30);
  // sprint
  await key('KeyW', true); await key('ShiftLeft', true); await ticks(p, 30); await key('ShiftLeft', false); await ticks(p, 2); await key('ShiftLeft', true); await ticks(p, 60); await shot('sprint'); await key('ShiftLeft', false); await key('KeyW', false);
  // the lake: stand on the shore facing the water and walk in
  await p.evaluate(() => { const P = __app.player; P.place(640, 610, Math.PI / 2); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(6); await shot('shore');
  await key('KeyW', true); for (let i = 0; i < 20; i++) { await ticks(p, 10); await sleep(20); } await shot('swim'); await key('KeyW', false);
  // up close: the camera looks at the hero's face
  await p.evaluate(() => { const P = __app.player; P.place(150, 905, 0); __app.cam.snap(P.pos, 0 + Math.PI); __app.cam.yaw = Math.PI * 0; __app.cam.pitch = 0.05; });
  await p.evaluate(() => { const P = __app.player; P.yaw = 0; __app.cam.yaw = Math.PI; __app.cam.pitch = 0.1; __app.cam.dist = 2.4; });
  await settle(4); await shot('face');
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 10).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
