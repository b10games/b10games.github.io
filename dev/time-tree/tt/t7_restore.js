// Restoration: the glade's thorns, the dropped Timeseed, planting it (the little scene), the wave of colour,
// the animals coming back, a hidden seed's beam from far away, and the save after a reload.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const q = process.argv[2] || 'high';
  let { p, errs, loadMs } = await open({ query: '?q=' + q });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'r_' + name + '.png' }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const st = () => p.evaluate(() => { const a = __app, R = a.restore; return { state: a.state, healed: JSON.stringify(a.prog.healed), cleared: JSON.stringify(a.prog.cleared), seeds: a.prog.items.timeseed || 0, found: R.found(), maxHp: a.player.maxHp, hp: Math.round(a.player.hp), q: JSON.stringify(a.prog.quests.seeds || null), track: document.getElementById('hTrackS').textContent, hops: a.critters.hops.length, flies: a.critters.flies.length }; });
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.play(); __app.quests.start('seeds'); });
  await settle(3);
  console.log('shrines', await p.evaluate(() => Object.keys(__app.restore.shrines).map(id => id + (__app.restore.sealed(id) ? ':sealed' : ':open') + (__app.restore.shrines[id].thorns ? '+thorns' : '')).join(' ')));
  console.log('seeds in world', await p.evaluate(() => __app.restore.seeds.map(s => s.id + '@' + s.pos.x.toFixed(0) + ',' + s.pos.y.toFixed(1) + ',' + s.pos.z.toFixed(0)).join(' ')));
  // the glade before: from above
  const G = await p.evaluate(() => { const s = __app.era.shrines.glade; return { x: s.x, z: s.z, gy: s.gy, top: s.top }; });
  await p.evaluate(G => { __app.player.place(G.x + 20, G.z + 26, 0); }, G); await settle(6);
  await p.evaluate(G => __app.look(G.x + 34, G.gy + 22, G.z + 40, G.x, G.gy + 1, G.z), G); await settle(4); await snap('glade_before');
  await p.evaluate(G => __app.look(G.x + 6, G.gy + 3.2, G.z + 7, G.x, G.gy + 1.4, G.z), G); await settle(1); await snap('thorns');
  await p.evaluate(() => __app.play()); await settle(1);
  // the hero walks up to the sealed shrine: what does the prompt say?
  await p.evaluate(G => { const P = __app.player; P.place(G.x, G.z + 3, Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); }, G); await settle(2);
  console.log('prompt sealed:', await p.evaluate(() => document.getElementById('hPrompt').className + ' | ' + document.getElementById('hPrompt').textContent));
  // the glade's creatures are beaten (both camps)
  await p.evaluate(() => { const S = __app.spawner; for (const c of S.camps.filter(c => c.zone === 'glade')) { for (const e of c.alive) if (e.alive) e.remove(); c.alive = []; c.on = false; c.cleared = true; c.timer = 9999; __app.bus.emit('campCleared', c); } });
  for (let i = 0; i < 6; i++) { await ticks(p, 20); await sleep(30); }
  await p.evaluate(G => __app.look(G.x + 6, G.gy + 3.2, G.z + 7, G.x, G.gy + 1.4, G.z), G); await ticks(p, 30); await snap('thorns_wither');
  await p.evaluate(() => __app.play()); await settle(4);
  console.log('after clear', JSON.stringify(await st()));
  const drop = await p.evaluate(() => { const s = __app.restore.seeds.find(s => s.id === 'seed-glade'); return s && { x: s.pos.x, y: s.pos.y, z: s.pos.z }; });
  console.log('glade seed', JSON.stringify(drop));
  // look at the dropped seed, then pick it up
  await p.evaluate(d => { const P = __app.player; P.place(d.x + 4, d.z + 4, Math.atan2(-4, -4)); __app.cam.snap(P.pos, P.yaw + Math.PI); }, drop); await settle(3); await snap('seed_drop');
  await p.evaluate(d => { const P = __app.player; P.place(d.x + 0.5, d.z + 0.3, 0); }, drop); await ticks(p, 40); await snap('seed_pick');
  console.log('after pick', JSON.stringify(await st()));
  // to the shrine; the prompt; E
  await p.evaluate(G => { const P = __app.player; P.place(G.x + 0.4, G.z + 3.0, Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); }, G); await settle(2);
  console.log('prompt ready:', await p.evaluate(() => document.getElementById('hPrompt').className + ' | ' + document.getElementById('hPrompt').textContent));
  await key('KeyE'); console.log('state after E', await p.evaluate(() => __app.state));
  const times = [0.5, 1.4, 2.0, 2.6, 3.4, 4.4, 5.4, 6.8, 7.8];
  let tt = 0;
  for (const t of times) { const n = Math.round((t - tt) * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(20); } tt = t; await snap('cine_' + t.toFixed(1)); }
  for (let i = 0; i < 10; i++) { await ticks(p, 10); await sleep(20); }
  console.log('after plant', JSON.stringify(await st()));
  // the glade after, from the same place as before
  for (let i = 0; i < 8; i++) { await ticks(p, 30); await sleep(30); }
  await p.evaluate(G => __app.look(G.x + 34, G.gy + 22, G.z + 40, G.x, G.gy + 1, G.z), G); await settle(3); await snap('glade_after');
  await p.evaluate(G => __app.look(G.x + 7, G.gy + 3.5, G.z + 8, G.x, G.gy + 1.6, G.z), G); await settle(1); await snap('shrine_awake');
  await p.evaluate(() => __app.play()); await settle(1);
  // the animals that came back
  console.log('critters near', await p.evaluate(G => __app.critters.hops.map(h => Math.hypot(h.pos.x - G.x, h.pos.z - G.z).toFixed(0)).join(',') + ' / flies ' + __app.critters.flies.length, G));
  await p.evaluate(G => { const h = __app.critters.hops[0]; if (h) __app.look(h.pos.x + 2.2, h.pos.y + 1.2, h.pos.z + 2.2, h.pos.x, h.pos.y + 0.3, h.pos.z); }, G); await ticks(p, 5); await snap('puffhop');
  await p.evaluate(G => { const f = __app.critters.flies[0]; if (f) __app.look(f.pos.x + 1.4, f.pos.y + 0.6, f.pos.z + 1.4, f.pos.x, f.pos.y, f.pos.z); }, G); await ticks(p, 2); await snap('flutter');
  await p.evaluate(() => __app.play()); await settle(1);
  // resting at the awake shrine
  await p.evaluate(G => { const P = __app.player; P.place(G.x + 0.4, G.z + 3.0, Math.PI); P.hp = 23; __app.prog.checkpoint = null; __app.cam.snap(P.pos, P.yaw + Math.PI); }, G); await settle(2);
  console.log('prompt awake:', await p.evaluate(() => document.getElementById('hPrompt').className + ' | ' + document.getElementById('hPrompt').textContent));
  await key('KeyE'); await settle(1);
  console.log('after rest', await p.evaluate(() => JSON.stringify({ hp: __app.player.hp, max: __app.player.maxHp, cp: __app.prog.checkpoint })));
  // the quest moved on?
  console.log('quests', await p.evaluate(() => JSON.stringify(__app.prog.quests)));
  // a hidden seed's beam from far away (the hollow stump)
  await p.evaluate(() => { const s = __app.restore.seeds.find(s => s.id === 'seed-hollow'); const P = __app.player; P.place(s.pos.x + 120, s.pos.z + 90, Math.atan2(-120, -90)); __app.cam.snap(P.pos, P.yaw + Math.PI); }); await settle(8); await sleep(800); await settle(4); await snap('beam_far');
  await p.evaluate(() => { const s = __app.restore.seeds.find(s => s.id === 'seed-hollow'); const P = __app.player; P.place(s.pos.x, s.pos.z - 14, 0); __app.cam.snap(P.pos, P.yaw + Math.PI); }); await settle(6); await snap('seed_hollow');
  // save, reload: is the glade still healed?
  await p.evaluate(() => __app.save());
  let e1 = errs(); await p.reload();
  await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
  await p.evaluate(() => { __app.play(); }); await settle(3);
  console.log('after reload', JSON.stringify(await st()), 'glade shrine sapling', await p.evaluate(() => !!__app.restore.shrines.glade.sapling), 'thorns', await p.evaluate(() => !!__app.restore.shrines.glade.thorns), 'healed r', await p.evaluate(() => JSON.stringify(__app.era.healed.glade)));
  const e = e1.concat(errs()); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
