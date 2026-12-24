// The Green Door quest from start to end: Rowan, the Timeseed among the Time Tree's roots, the Root Shrine,
// the Door waking (its film), stepping through, and "Year Zero" in the Sky Isles (the young Tree, Aerie).
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium' });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(50); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'dq_' + name + '.png' }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const st = () => p.evaluate(() => { const a = __app, q = a.quests; return { state: a.state, era: a.era.id, door: q.state('door'), doorStep: q.stepId('door'), dawn: q.state('dawn'), dawnStep: q.stepId('dawn'), track: document.getElementById('hTrackS').textContent, flags: JSON.stringify(a.prog.flags), seeds: a.prog.items.timeseed || 0, healed: JSON.stringify(a.prog.healed) }; });
  const goTalk = async (id) => {
    await p.evaluate(id => { const v = __app.town.find(id), P = __app.player; const a = v.yaw; const x = v.pos.x + Math.sin(a) * 1.8, z = v.pos.z + Math.cos(a) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z)); __app.cam.snap(P.pos, P.yaw + Math.PI); }, id);
    await settle(2);
    await key('KeyE'); await ticks(p, 30);
  };
  const through = async (picks = [], shotAt = -1, name = '') => {
    let k = 0, log = [];
    for (let i = 0; i < 40; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing, n: d.choices ? d.choices.length : 0 }; });
      if (!s.on) break;
      log.push(s.id);
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      if (i === shotAt) { await ticks(p, 20); await snap(name); }
      const s2 = await p.evaluate(() => { const d = __app.dialogue; return { n: d.choices ? d.choices.length : 0 }; });
      if (s2.n) { const c = k < picks.length ? picks[k] : s2.n; k++; await key('Digit' + c); } else await key('KeyE');
      await ticks(p, 4);
    }
    return log.join(' > ');
  };
  const until = async (fn, ms = 60000, draw = false) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await ticks(p, 10, draw); if (await p.evaluate(fn)) return true; await sleep(30); } return false; };
  // a game where Gloamhorn is free (the first three quests done)
  await p.evaluate(() => { localStorage.clear(); const a = __app, S = a.prog;
    S.quests = { sprout: { step: 3, done: true }, seeds: { step: 4, done: true }, guardian: { step: 5, done: true } };
    S.flags.intro = 1; S.flags.gloamhorn = 1; S.healed.glade = 1; S.healed.arena = 1; S.playTime = 100; S.track = null;
    a.setTime(10.5, false); a.restore.sync(false); a.boss.sync(); a.play(); });
  await settle(4); await sleep(3200); await settle(4);
  console.log('start', JSON.stringify(await st()));
  await goTalk('rowan');
  console.log('rowan:', await through([2], 4, 'rowan'));
  console.log('after rowan', JSON.stringify(await st()));
  // the seed among the roots (the marker points at it)
  const tgt = await p.evaluate(() => __app.quests.target());
  console.log('marker', JSON.stringify(tgt));
  // (walk the last few steps to it, from the open side away from the trunk)
  await p.evaluate(t => { const P = __app.player, a = Math.atan2(t[0] + 40, t[1] + 60), x = t[0] + Math.sin(a) * 7, z = t[1] + Math.cos(a) * 7; P.place(x, z, a + Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); }, tgt);
  await settle(1); await snap('seed');
  await p.evaluate(() => __app.key('KeyW', true)); await ticks(p, 70); await p.evaluate(() => __app.key('KeyW', false));
  await settle(3);
  console.log('after seed', JSON.stringify(await st()));
  // the creatures by the shrine are beaten; plant the seed
  await p.evaluate(() => { const a = __app; a.prog.cleared.tree = 1; a.restore.sync(false); });
  const sh = await p.evaluate(() => { const s = __app.era.shrines.tree; return [s.x, s.z]; });
  await p.evaluate(s => { const P = __app.player; P.place(s[0] + 2.6, s[1], -Math.PI / 2); __app.cam.snap(P.pos, P.yaw + Math.PI); }, sh);
  await settle(2);
  console.log('shrine prompt:', await p.evaluate(() => { const e = document.getElementById('hPrompt'); return e.className + ' | ' + e.textContent; }));
  await key('KeyE');
  await until(() => __app.state === 'play' && !__app.restore.cine && !__app.doorWakes && __app.director, 60000);
  console.log('door film?', JSON.stringify(await st()));
  await ticks(p, 120, true); await snap('wake');
  await until(() => __app.state === 'play' && !__app.director, 60000);
  console.log('after wake', JSON.stringify(await st()));
  // walk to the Door
  await p.evaluate(() => { const D = __app.era.portal, P = __app.player; P.place(D.x + D.front.x * 12, D.z + D.front.z * 12, D.face + Math.PI); __app.cam.snap(P.pos, D.face); });
  await settle(3);
  console.log('near door', JSON.stringify(await st()));
  await p.evaluate(() => { const D = __app.era.portal, P = __app.player; P.place(D.stand.x, D.stand.z, D.face + Math.PI); });
  await settle(1); await key('KeyE'); await settle(1);
  await p.click('#agesList .age:nth-child(1)');
  const ok = await until(() => __app.state === 'play' && __app.era.id === 'sky', 240000);
  console.log('in the sky:', ok, JSON.stringify(await st()));
  await sleep(3000); await settle(4);
  console.log('dawn', JSON.stringify(await st()));
  await snap('sky_arrive');
  // the young Tree, then Aerie
  await p.evaluate(() => { const t = __app.era.tree, P = __app.player; P.place(t.x + 26, t.z + 10, -Math.PI / 2); __app.cam.snap(P.pos, P.yaw + Math.PI); __app.cam.pitch = -0.1; });
  await settle(3); await snap('young_tree');
  console.log('after tree', JSON.stringify(await st()));
  await p.evaluate(() => { const v = __app.era.village, P = __app.player; P.place(v.x - 40, v.z + 10, Math.PI / 2); __app.cam.snap(P.pos, P.yaw + Math.PI); __app.cam.pitch = 0.05; });
  await settle(3); await snap('aerie');
  await sleep(500); await settle(2);
  console.log('after aerie', JSON.stringify(await st()));
  console.log('errors:', errs().length ? errs().slice(0, 8) : 'none');
  await close();
})().catch(async e => { console.error('FAILED', e); await close(); process.exit(1); });
