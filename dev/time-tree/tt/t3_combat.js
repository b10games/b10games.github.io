// Fighting: walk up to the Gloomlings at the Wilted Glade, swing the combo, charge a spin, Bramble Line,
// plunge from the air. Pictures of each and the numbers (hits, kills, Amber, health).
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.argv[2] || 'high') });
  console.log('loaded in', loadMs, 'ms');
  const st = () => p.evaluate(() => { const P = __app.player, C = __app.combat; return { hp: Math.round(P.hp), st: Math.round(P.st), mode: P.mode, act: C.act && C.act.kind, en: C.enemies.map(e => e.kind[0] + ':' + Math.round(e.hp) + ':' + e.state + ':' + Math.round(Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z))).join(' '), amber: __app.prog.amber, items: JSON.stringify(__app.prog.items), nums: C.nums.length, cd: +C.cd.special.toFixed(1) }; });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(60); } };
  const shot = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'c_' + name + '.png' }); console.log(name, JSON.stringify(await st())); };
  const key = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  const click = async (b = 0) => { await p.evaluate(b => { const I = __app.input; I.mhit[b] = true; I.mb[b] = true; }, b); await ticks(p, 1); await p.evaluate(b => { __app.input.mb[b] = false; }, b); };
  const face = () => p.evaluate(() => { const P = __app.player, C = __app.combat; let best = null, bd = 1e9; for (const e of C.enemies) { const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < bd) { bd = d; best = e; } } if (!best) return; const dx = best.pos.x - P.pos.x, dz = best.pos.z - P.pos.z; __app.cam.yaw = Math.atan2(-dx, -dz); P.yaw = Math.atan2(dx, dz); });
  await p.evaluate(() => { __app.setTime(10.5); __app.play(); const P = __app.player; P.place(-140, 790, -2.2); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await p.evaluate(() => { window.__slip = []; const C = __app.combat, f = C.timeSlip.bind(C); C.timeSlip = (from) => { __slip.push(__app.player.mode + ' if=' + __app.player.iframes.toFixed(2) + ' ' + new Error().stack.split('\n').slice(1, 4).join(' | ')); f(from); };
    window.__hurt = []; const P = __app.player, h = P.hurt.bind(P); P.hurt = (d, f, k) => { const r = h(d, f, k); __hurt.push([d, r, P.mode, P.iframes.toFixed(2)].join(',')); return r; }; });
  await settle(10);
  await face(); await settle(2);
  await shot('approach');
  // walk up close to the nearest one
  await p.evaluate(() => { const P = __app.player, C = __app.combat; let best = null, bd = 1e9; for (const e of C.enemies) { const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < bd) { bd = d; best = e; } } const dx = P.pos.x - best.pos.x, dz = P.pos.z - best.pos.z, l = Math.hypot(dx, dz); P.place(best.pos.x + dx / l * 7, best.pos.z + dz / l * 7, P.yaw); __app.cam.snap(P.pos); });
  await face(); await settle(3); await shot('near');
  // stand still and let them attack for a few seconds
  for (let i = 0; i < 12; i++) { await face(); await ticks(p, 10); await sleep(20); if (i === 5) await shot('attacked'); }
  // let them come
  for (let i = 0; i < 8; i++) { await face(); await ticks(p, 10); await sleep(30); }
  await shot('close');
  // the three-hit combo
  await face(); await click(); await ticks(p, 9); await shot('l1');
  await click(); await ticks(p, 10); await shot('l2');
  await click(); await ticks(p, 20); await shot('l3');
  await ticks(p, 30);
  // charged spin
  await face(); await p.evaluate(() => { const I = __app.input; I.mhit[2] = true; I.mb[2] = true; }); await ticks(p, 30); await shot('charge');
  await ticks(p, 30); await p.evaluate(() => { __app.input.mb[2] = false; }); await ticks(p, 9); await shot('spin');
  await ticks(p, 40);
  // Bramble Line
  await face(); await key('KeyQ', true); await ticks(p, 1); await key('KeyQ', false); await ticks(p, 30); await shot('bramble');
  await ticks(p, 40);
  // jump, jump, plunge
  await face(); await key('Space', true); await ticks(p, 2); await key('Space', false); await ticks(p, 16); await key('Space', true); await ticks(p, 2); await key('Space', false); await ticks(p, 10);
  await click(); await ticks(p, 8); await shot('plunge');
  for (let i = 0; i < 30; i++) { await ticks(p, 2); const s = await p.evaluate(() => __app.combat.act && __app.combat.act.phase); if (s === 'land') break; }
  await shot('impact');
  // keep fighting until the camp is beaten (or 25 s)
  for (let i = 0; i < 50; i++) { const n = await p.evaluate(() => __app.combat.enemies.length); if (!n) break; await face(); await click(); await ticks(p, 30); }
  await ticks(p, 60); await settle(2);
  await shot('after');
  console.log('slips', JSON.stringify(await p.evaluate(() => __slip)), 'hurts', JSON.stringify(await p.evaluate(() => __hurt)));
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 10).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
