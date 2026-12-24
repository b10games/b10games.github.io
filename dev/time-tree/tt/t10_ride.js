// Riding Glimmerhorn: calling him from far away (H), climbing on (E), trotting, galloping (Spirit),
// leaping, the Antler Sweep and trampling at a Gloom camp, wading and swimming, climbing off, and a reload.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high' });
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(12); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'r_' + name + '.png' }); console.log('shot', name); };
  const key = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  const tap = async (c) => { await key(c, true); await ticks(p, 2); await key(c, false); await ticks(p, 1); };
  const S = () => p.evaluate(() => { const R = __app.riding.stag || __app.riding, b = __app.boss, P = __app.player; return { on: R.on, calling: R.calling, sp: +R.speed.toFixed(1), spirit: Math.round(R.spirit), air: R.air, swim: !!R.swimming, d: +Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z).toFixed(1), hero: [Math.round(P.pos.x), +P.pos.y.toFixed(1), Math.round(P.pos.z)], steed: [Math.round(b.pos.x), +b.pos.y.toFixed(1), Math.round(b.pos.z)], mode: P.mode, prompt: document.getElementById('hPrompt').classList.contains('hidden') ? '' : document.getElementById('hPrompt').textContent }; });
  // Glimmerhorn is free (as after the fight); Sprig is far away on the open grass east of Mossbrook
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.prog.flags.gloamhorn = 1; __app.prog.flags.glimmerhorn = 1; __app.boss.sync(); __app.play(); });
  await run(0.6);
  console.log('H visible', await p.evaluate(() => !document.getElementById('hH').classList.contains('hidden')), 'banner', await p.evaluate(() => document.getElementById('hQB').textContent));
  const start = await p.evaluate(() => { const P = __app.player, sp = __app.era.spawn; return [sp.x, sp.z]; });
  await p.evaluate(() => { const P = __app.player; P.place(P.pos.x + 40, P.pos.z + 30, 1.2); __app.cam.snap(P.pos, 1.2 + Math.PI); });
  await run(1);
  console.log('start', JSON.stringify(await S()));
  await tap('KeyH');
  let t = 0; for (; t < 20; t += 0.5) { await run(0.5); const s = await S(); if (!s.calling) break; }
  console.log('arrived after', t, 's', JSON.stringify(await S()));
  await run(0.5);
  await p.evaluate(() => { const P = __app.player, b = __app.boss; __app.cam.yaw = P.yaw + Math.PI + 0.5; __app.cam.pitch = 0.15; });
  await run(0.3); await snap('arrived');
  // walk up to his side if needed and climb on
  await p.evaluate(() => { const P = __app.player, b = __app.boss; const lx = -Math.cos(b.yaw), lz = Math.sin(b.yaw); P.place(b.pos.x + lx * 2.6, b.pos.z + lz * 2.6, b.yaw); });
  await run(0.3);
  console.log('prompt', JSON.stringify((await S()).prompt));
  await tap('KeyE'); await run(0.8);
  console.log('mounted', JSON.stringify(await S()), 'panel', await p.evaluate(() => !document.getElementById('hRide').classList.contains('hidden')));
  await p.evaluate(() => { __app.cam.yaw = __app.boss.yaw + Math.PI; __app.cam.pitch = 0.2; }); await run(0.3); await snap('mounted');
  // trot
  await key('KeyW', true); await run(2.5);
  console.log('trot', JSON.stringify(await S()));
  await snap('trot');
  // gallop
  await key('ShiftLeft', true); await run(3);
  console.log('gallop', JSON.stringify(await S()));
  await snap('gallop');
  await p.evaluate(() => { __app.cam.yaw = __app.boss.yaw + Math.PI * 0.35; }); await run(0.4); await snap('gallop_side');
  // leap
  await tap('Space'); await run(0.35);
  console.log('leap', JSON.stringify(await S()));
  await snap('leap');
  let land = 0; for (let i = 0; i < 20; i++) { await run(0.1); if (!(await S()).air) { land = (i + 1) * 0.1; break; } }
  console.log('landed after', land.toFixed(1), JSON.stringify(await S()));
  await key('ShiftLeft', false); await key('KeyW', false); await run(1.5);
  console.log('stop', JSON.stringify(await S()));
  // run the Spirit down
  await p.evaluate(() => { (__app.riding.stag || __app.riding).spirit = 3; }); await key('KeyW', true); await key('ShiftLeft', true); await run(1.2);
  console.log('winded', JSON.stringify(await S()), 'winded', await p.evaluate(() => +(__app.riding.stag || __app.riding).winded.toFixed(2)));
  await key('ShiftLeft', false); await key('KeyW', false); await run(1);
  // a Gloom camp: ride into it, sweep, trample
  await p.evaluate(() => { const c = __app.spawner.camps.find(c => c.id === 'glade-b'); const b = __app.boss, P = __app.player, a = 0.6; b.pos.set(c.x + Math.sin(a) * 40, __app.era.groundAt(c.x + Math.sin(a) * 40, c.z + Math.cos(a) * 40), c.z + Math.cos(a) * 40); b.yaw = a + Math.PI; (__app.riding.stag || __app.riding).speed = 0; __app.cam.yaw = b.yaw + Math.PI; __app.god = true; });
  await run(2);
  console.log('camp', await p.evaluate(() => __app.combat.enemies.map(e => e.kind + ':' + e.state + ':' + Math.round(e.hp)).join(' ')));
  await key('KeyW', true); await key('ShiftLeft', true);
  for (let i = 0; i < 10; i++) { await run(0.3); const n = await p.evaluate(() => { const b = __app.boss; return Math.min(...__app.combat.enemies.filter(e => e.alive).map(e => Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z)).concat([999])); }); if (n < 7) break; }
  await key('ShiftLeft', false);
  await p.evaluate(() => { __app.input.mb[0] = true; __app.input.mhit[0] = true; }); await ticks(p, 1); await p.evaluate(() => { __app.input.mb[0] = false; });
  await run(0.3); await snap('sweep');
  await run(0.6);
  console.log('after sweep', await p.evaluate(() => __app.combat.enemies.map(e => e.kind + ':' + e.state + ':' + Math.round(e.hp)).join(' ')));
  await key('ShiftLeft', true); await run(2.5); await key('ShiftLeft', false); await key('KeyW', false);
  console.log('after trample', await p.evaluate(() => __app.combat.enemies.map(e => e.kind + ':' + e.state + ':' + Math.round(e.hp)).join(' ')));
  // deep water: find a spot and ride in
  const W = await p.evaluate(() => { const E = __app.era, P = __app.player; let best = null; for (let r = 30; r < 900 && !best; r += 15) for (let a = 0; a < 6.28 && !best; a += 0.12) { const x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (E.waterAt(x, z) - E.groundAt(x, z) > 4) { for (let k = 6; k < 40; k += 2) { const x2 = x - Math.sin(a) * k, z2 = z - Math.cos(a) * k; if (E.waterAt(x2, z2) - E.groundAt(x2, z2) < 0.2) { best = [x2, z2, a]; break; } } } } return best; });
  console.log('water spot', JSON.stringify(W));
  if (W) {
    await p.evaluate(W => { const b = __app.boss; b.pos.set(W[0], __app.era.groundAt(W[0], W[1]), W[1]); b.yaw = W[2]; (__app.riding.stag || __app.riding).speed = 0; __app.cam.yaw = W[2] + Math.PI; }, W);
    await run(1);
    await key('KeyW', true);
    let sw = false; for (let i = 0; i < 30; i++) { await run(0.3); const s = await S(); if (s.swim) { sw = true; break; } }
    await run(1.2);
    console.log('swimming', sw, JSON.stringify(await S()));
    await snap('swim');
    await key('KeyW', false);
  }
  // climb down
  await tap('KeyE'); await run(1.2);
  console.log('dismounted', JSON.stringify(await S()), 'panel', await p.evaluate(() => !document.getElementById('hRide').classList.contains('hidden')));
  await snap('down');
  // save while riding, reload: on foot near where Sprig was
  await p.evaluate(() => { (__app.riding.stag || __app.riding).mountUp(); }); await run(1);
  await p.evaluate(() => __app.save());
  const before = await S();
  let e1 = errs(); await p.reload();
  await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
  await p.evaluate(() => __app.play()); await run(1);
  const after = await p.evaluate(() => { const P = __app.player; return { ride: !!P.ride, mode: P.mode, pos: [Math.round(P.pos.x), +P.pos.y.toFixed(1), Math.round(P.pos.z)], ground: +__app.era.groundAt(P.pos.x, P.pos.z).toFixed(1), free: __app.boss.state }; });
  console.log('reload', JSON.stringify(before.hero), '->', JSON.stringify(after));
  const e = e1.concat(errs()); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})();
