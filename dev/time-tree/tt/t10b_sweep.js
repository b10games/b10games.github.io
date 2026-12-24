// Glimmerhorn's Antler Sweep and trample against creatures right in front of him, the bloom trail, and climbing down.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=med' });
  const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(10); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'rs_' + name + '.png' }); };
  const key = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  const foes = () => p.evaluate(() => __app.combat.enemies.map(e => e.kind + ':' + e.state + ':' + Math.round(e.hp)).join(' '));
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.prog.flags.gloamhorn = 1; __app.boss.sync(); __app.play(); __app.god = true; });
  await run(0.5);
  // next to a camp in the open meadow: the creatures appear when Sprig comes close
  await p.evaluate(() => { const c = __app.spawner.camps.find(c => c.id === 'glade-a'); const P = __app.player; P.place(c.x + 30, c.z, -Math.PI / 2); });
  await run(2);
  console.log('foes', await foes());
  await p.evaluate(() => { const P = __app.player, b = __app.boss; b.pos.set(P.pos.x + 3, P.pos.y, P.pos.z); b.yaw = -Math.PI / 2; __app.riding.mountUp(); __app.bus.on('trample', () => window.__tr = (window.__tr || 0) + 1); });
  await run(1);
  // put a creature 4 m in front of him, another to the side
  await p.evaluate(() => { const b = __app.boss, E = __app.combat.enemies.filter(e => e.alive); const f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; if (E[0]) { E[0].pos.set(b.pos.x + f.x * 4.5, __app.era.groundAt(b.pos.x + f.x * 4.5, b.pos.z + f.z * 4.5), b.pos.z + f.z * 4.5); E[0].state = 'idle'; } if (E[1]) { E[1].pos.set(b.pos.x + f.x * 3 + f.z * 3, b.pos.y, b.pos.z + f.z * 3 - f.x * 3); } __app.cam.yaw = b.yaw + Math.PI; __app.cam.pitch = 0.25; });
  await ticks(p, 1);
  await p.evaluate(() => { __app.input.mb[0] = true; __app.input.mhit[0] = true; }); await ticks(p, 1); await p.evaluate(() => { __app.input.mb[0] = false; });
  await run(0.25); await snap('sweep');
  await run(0.6);
  console.log('after sweep', await foes());
  // gallop through the rest
  const before = await p.evaluate(() => __app.combat.enemies.filter(e => e.alive).length);
  await p.evaluate(() => { const b = __app.boss, E = __app.combat.enemies.filter(e => e.alive && e.state !== 'dying'); const f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; E.forEach((e, i) => { e.pos.set(b.pos.x + f.x * (18 + i * 3), __app.era.groundAt(b.pos.x + f.x * (18 + i * 3), b.pos.z + f.z * (18 + i * 3)), b.pos.z + f.z * (18 + i * 3)); e.state = 'idle'; }); });
  await key('KeyW', true); await key('ShiftLeft', true); await run(2.2);
  await snap('trail');
  await key('ShiftLeft', false); await key('KeyW', false); await run(0.4);
  console.log('after trample', await foes(), 'trample hits', await p.evaluate(() => window.__tr || 0));
  await p.evaluate(() => { __app.cam.yaw = __app.boss.yaw; __app.cam.pitch = 0.35; }); await ticks(p, 2); await snap('flowers');
  await key('KeyE', true); await ticks(p, 2); await key('KeyE', false); await run(1.5);
  console.log('down: distance', await p.evaluate(() => { const P = __app.player, b = __app.boss; return +Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z).toFixed(2) + ' ground ' + P.ground + ' y ' + (P.pos.y - __app.era.groundAt(P.pos.x, P.pos.z)).toFixed(2); }));
  await snap('down');
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})();
