// The rest of the Sky Isles: the three sky creatures fighting (Stormlings' lightning, Gale Harriers' dives,
// Shardlings rolling), a creature knocked off an island, the crystals in the Crystal Hollows and on the Brute
// of the Old Rookery, four harps singing (the storm calms), the eye of the storm, the fifth harp and the Song
// of the Isles, the three jobs, and a save loaded again.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 900, era: 'sky', pos: null, yaw: 0, time: 10,
  hp: 150, maxHp: 150, level: 1, xp: 0, amber: 80, items: { dew: 3, aria: 1 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, tree: 1 }, cleared: { 'sky-dawn': 1 }, drops: {}, checkpoint: null, harps: { harpdawn: 1 },
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, sprout: { step: 3, done: true, t: 1 }, silent: { step: 4, done: true, t: 1 }, light: { step: 4, done: true, t: 1 }, songs: { step: 0, done: false, t: 2 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, glimbond: 1, lioCrystal: 1, metOrin: 1, metVela: 1 }, found: {}, talked: {}, opened: { 'aria-temple': 1 }, seen: '', pin: null
};
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t17')) { sessionStorage.setItem('t17', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(30); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'sky2_' + name + '.png' }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const st = () => p.evaluate(() => { const a = __app; return { state: a.state, q: Object.fromEntries(Object.entries(a.prog.quests).filter(([k, v]) => !v.done).map(([k, v]) => [k, a.quests.stepId(k)])), done: Object.keys(a.prog.quests).filter(k => a.prog.quests[k].done).join(','), amber: a.prog.amber, items: JSON.stringify(a.prog.items), harps: Object.keys(a.prog.harps || {}).join(','), calm: +a.restore.stormCalm.toFixed(2), track: document.getElementById('hTrackS').textContent, maxHp: a.player.maxHp }; });
  const goTalk = async (id) => {
    await p.evaluate(id => { const v = __app.town.find(id), P = __app.player; const a = v.yaw; const x = v.pos.x + Math.sin(a) * 1.8, z = v.pos.z + Math.cos(a) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, id);
    await settle(2); await key('KeyE'); await ticks(p, 30);
  };
  const through = async (picks = []) => {
    let k = 0, log = [];
    for (let i = 0; i < 50; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing }; });
      if (!s.on) break; log.push(s.id);
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      const n = await p.evaluate(() => __app.dialogue.choices ? __app.dialogue.choices.length : 0);
      if (n) { const c = k < picks.length ? picks[k] : n; k++; await key('Digit' + c); } else await key('KeyE');
      await ticks(p, 4);
    }
    return log.join(' > ');
  };
  const killAll = () => p.evaluate(() => { let n = 0; for (const e of __app.combat.enemies) if (e.alive && e.state !== 'dying') { e.hit(9999, null, {}); n++; } return n; });
  const place = (x, z, yaw = 0) => p.evaluate(([x, z, yaw]) => { const P = __app.player; P.place(x, z, yaw); __app.cam.snap(P.pos, yaw + Math.PI); }, [x, z, yaw]);
  await p.evaluate(() => { __app.play(); __app.setTime(11, false); window.__ev = []; for (const n of ['crackle', 'bolt', 'screech', 'crash', 'curl', 'roll', 'clang', 'enemyFell', 'gust', 'harpNote', 'ariaStart', 'ariaSet', 'harpSing', 'songOfIsles', 'shardsBreak', 'loot', 'campCleared', 'hurt']) __app.bus.on(n, () => __ev.push(n)); });
  await settle(6); await sleep(1200); await settle(3);
  console.log('start', JSON.stringify(await st()));
  const evs = async () => { const e = await p.evaluate(() => { const c = {}; for (const n of __ev) c[n] = (c[n] || 0) + 1; __ev.length = 0; return c; }); return JSON.stringify(e); };
  // ---------- Stormlings and a Gale Harrier at the Storm Harp ----------
  const H = await p.evaluate(() => { const h = __app.era.harps; return Object.fromEntries(Object.entries(h).map(([k, v]) => [k, [v.x, v.z, v.gy]])); });
  console.log('harps', JSON.stringify(H));
  await p.evaluate(() => { const P = __app.player; P.maxHp = 5000; P.hp = 5000; });
  await place(H.harpstorm[0] - 10, H.harpstorm[1] + 6, Math.atan2(10, -6));
  const fight = async (secs, shots = {}) => {
    const log = [];
    for (let i = 0; i < secs * 4; i++) {
      await ticks(p, 15);
      const s = await p.evaluate(() => __app.combat.enemies.filter(e => e.alive).map(e => e.kind[0] + e.kind[1] + ':' + e.state + (e.rolling ? 'R' : '') + (e.curled ? 'C' : '') + '@' + e.pos.y.toFixed(0)).join(' '));
      log.push(s);
      for (const k in shots) if (!shots[k].done && s.includes(k)) { shots[k].done = 1; await snap(shots[k].name); }
    }
    return log;
  };
  let log = await fight(10, { 'st:windup': { name: '01_stormling_windup' }, 'ha:attack': { name: '02_harrier_dive' } });
  console.log('storm harp fight (every 0.25 s):\n  ' + log.filter((x, i) => i % 4 === 0).join('\n  '));
  console.log('hero hp', await p.evaluate(() => Math.round(__app.player.hp)), 'events', await evs());
  console.log('killed', await killAll()); await settle(6); await sleep(1000); await settle(4);
  console.log('after storm harp camp', JSON.stringify(await st()), await evs());
  // ---------- Shardlings at the Glass Harp ----------
  await place(H.harpglass[0] - 9, H.harpglass[1] + 7, Math.atan2(9, -7));
  log = await fight(8, { 'sh:windup': { name: '03_shardling_curl' }, 'R@': { name: '04_shardling_roll' } });
  console.log('glass harp fight:\n  ' + log.filter((x, i) => i % 4 === 0).join('\n  '));
  // hit a curled one
  const clang = await p.evaluate(() => { const e = __app.combat.enemies.find(e => e.alive && e.kind === 'shardling'); if (!e) return 'none'; e.state = 'attack'; e.rolling = true; const hp = e.hp; const C = __app.combat, P = __app.player; P.place(e.pos.x - 1.5, e.pos.z, Math.PI / 2); C.strike(e, { dmg: 1, knock: 2 }, { x: 1, y: 0, z: 0 }); const r = [hp, e.hp].join(' '); e.rolling = false; e.state = 'chase'; return r; });
  console.log('hit while curled (hp before, after)', clang, await evs());
  console.log('killed', await killAll()); await settle(6); await sleep(800); await settle(3);
  // ---------- off the edge ----------
  await place(H.harpsun[0] - 9, H.harpsun[1] + 6, Math.atan2(9, -6));
  await settle(4);
  const edge = await p.evaluate(() => { const a = __app, e = a.combat.enemies.find(e => e.alive && e.kind === 'gloomling'); if (!e) return 'no gloomling'; const I = a.era.T.BYID.harpsun; let dx = e.pos.x - I.x, dz = e.pos.z - I.z, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    // walk out along that line to the last ground, then put it 2 m inside the edge and strike it outwards
    let r = 0; while (r < 200 && a.era.groundAt(I.x + dx * (r + 1), I.z + dz * (r + 1)) > a.era.killY) r++;
    e.pos.set(I.x + dx * (r - 2), a.era.groundAt(I.x + dx * (r - 2), I.z + dz * (r - 2)), I.z + dz * (r - 2)); e.lastSafe = { x: e.pos.x, y: e.pos.y, z: e.pos.z };
    e.hit(1, { x: dx, y: 0, z: dz }, { knock: 22, stagger: 999, launch: 5 }); return 'edge at ' + r + ' m; pushed from ' + (r - 2) + ' m'; });
  console.log(edge);
  for (let i = 0; i < 16; i++) { await ticks(p, 15); if (i === 3) await snap('05_off_edge'); }
  console.log('after push', await evs(), await p.evaluate(() => __app.combat.enemies.map(e => e.kind + ':' + e.alive + ':' + e.state + '@' + e.pos.y.toFixed(0)).join(' ')));
  console.log('killed', await killAll()); await settle(6); await sleep(800); await settle(3);
  // ---------- the crystal in the Crystal Hollows ----------
  const hol = await p.evaluate(() => { const c = __app.restore.crystals.find(c => c.def.id === 'aria-hollows'); return c ? [c.pos.x, c.pos.y, c.pos.z] : null; });
  console.log('hollows crystal', JSON.stringify(hol));
  await p.evaluate(([x, y, z]) => { const P = __app.player; P.place(x - 5, z + 3, Math.atan2(5, -3)); __app.cam.snap(P.pos, Math.atan2(5, -3) + Math.PI); }, hol);
  await settle(6); await snap('06_hollows');
  await p.evaluate(([x, y, z]) => { const P = __app.player; P.place(x, z, 0); }, hol);
  await settle(4); await sleep(600); await settle(2);
  console.log('after hollows', JSON.stringify(await st()));
  // ---------- the Brute of the Old Rookery ----------
  await place(-1060, 125, Math.PI);
  await settle(6);
  console.log('rookery', await p.evaluate(() => __app.combat.enemies.map(e => e.kind + '@' + e.pos.x.toFixed(0) + ',' + e.pos.z.toFixed(0)).join(' ')));
  await snap('07_rookery');
  console.log('killed', await killAll()); for (let i = 0; i < 10; i++) { await ticks(p, 20); await sleep(30); }
  await sleep(1000); await settle(6);
  const drop = await p.evaluate(() => { const c = __app.restore.crystals.find(c => c.def.id === 'aria-rookery'); return c ? [c.pos.x, c.pos.y, c.pos.z, c.falling] : null; });
  console.log('rookery drop', JSON.stringify(drop), JSON.stringify(await p.evaluate(() => __app.prog.drops)));
  await snap('08_rookery_drop');
  if (drop) { await p.evaluate(([x, y, z]) => { __app.player.place(x, z, 0); }, drop); await settle(4); await sleep(600); await settle(2); }
  console.log('after rookery', JSON.stringify(await st()));
  // ---------- three more harps ----------
  const sing = async (id, shot) => {
    // drive off the camp guarding it first
    await place(H[id][0] - 12, H[id][1] + 8, 0); await settle(5); await killAll(); await settle(6); await sleep(1200); await settle(3);
    await p.evaluate(id => { const S = __app.restore.shrines[id], s = S.s, a = S.h.group.rotation.y, P = __app.player; P.place(s.x + Math.sin(a) * 2.6, s.z + Math.cos(a) * 2.6, a + Math.PI); __app.cam.snap(P.pos, a); }, id);
    await settle(2);
    const pr = await p.evaluate(() => document.getElementById('hPrompt').className + '|' + document.getElementById('hPrompt').textContent);
    await key('KeyE');
    let n = 0; for (; n < 1200; n += 20) { await ticks(p, 20, n === 340 && !!shot); if (n === 340 && shot) await p.screenshot({ path: OUT + 'sky2_' + shot + '.png' }); if (await p.evaluate(() => __app.state === 'play' && !__app.restore.cine)) break; }
    await sleep(2800); await settle(3);
    return id + ' prompt ' + pr + ' film ' + n + ' -> ' + JSON.stringify(await st());
  };
  console.log(await sing('harpglass', '09_glass_harp'));
  console.log(await sing('harpsun'));
  console.log(await sing('harpgold'));
  console.log('events', await evs());
  // the storm calms
  for (let i = 0; i < 10; i++) { await ticks(p, 60); }
  console.log('storm calm', await p.evaluate(() => [__app.restore.stormCalm.toFixed(2), __app.era.storm.calm.toFixed(2)].join(' ')), JSON.stringify(await st()));
  await p.evaluate(() => { const a = __app; a.look(760, 420, -260, 940, 280, -480); });
  await ticks(p, 30, true); await p.screenshot({ path: OUT + 'sky2_10_storm_calm.png' });
  await p.evaluate(() => { __app.state = 'play'; });
  // ---------- the eye of the storm ----------
  const eye = await p.evaluate(() => { const c = __app.restore.crystals.find(c => c.def.id === 'aria-storm'); return c ? [c.pos.x, c.pos.y, c.pos.z] : null; });
  console.log('storm crystal', JSON.stringify(eye));
  await p.evaluate(([x, y, z]) => { const P = __app.player; P.place(x - 6, z + 4, 0); __app.cam.snap(P.pos, 0); }, eye);
  await settle(5); await snap('11_eye'); await killAll(); await settle(4);
  await p.evaluate(([x, y, z]) => { __app.player.place(x, z, 0); }, eye);
  await settle(4); await sleep(600); await settle(2);
  console.log('after eye', JSON.stringify(await st()));
  console.log(await sing('harpstorm', '12_storm_harp'));
  for (let i = 0; i < 8; i++) { await ticks(p, 30); await sleep(100); }
  console.log('events', await evs(), 'rookery healed', await p.evaluate(() => !!__app.era.healed.rookery), JSON.stringify(await st()));
  await p.evaluate(() => { const a = __app; a.look(120, 520, 260, 0, 200, -150); }); await ticks(p, 30, true); await p.screenshot({ path: OUT + 'sky2_13_isles_singing.png' }); await p.evaluate(() => { __app.state = 'play'; });
  // ---------- Elder Wren: the end of the sky's story (for now) ----------
  await goTalk('wren'); console.log('wren:', await through([1, 1]));
  await sleep(2800); await settle(3);
  console.log('after wren', JSON.stringify(await st()));
  await goTalk('orin'); console.log('orin:', await through([1]));
  // ---------- the three jobs ----------
  for (const [id, item, n] of [['corra', 'galefeather', 3], ['mabbin', 'stormwool', 4], ['vela', 'shardscale', 4]]) {
    await goTalk(id); const a = await through([1, 1]);
    await p.evaluate(([item, n]) => { __app.prog.items[item] = n; }, [item, n]); await settle(2);
    await goTalk(id); const b = await through([2, 2]);
    await sleep(2800); await settle(2);
    console.log(id, '|', a, '|', b, '|', JSON.stringify(await st()));
  }
  // ---------- save, load again ----------
  await p.evaluate(() => __app.save());
  await p.reload();
  await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 300000 });
  await p.evaluate(() => { __app.play(); }); await settle(6); await sleep(1000); await settle(3);
  console.log('after reload', JSON.stringify(await st()), await p.evaluate(() => { const R = __app.restore; return JSON.stringify({ bridges: Object.values(R.shrines).map(S => S.id + ':' + (S.bridge.grow ?? 0).toFixed(2)), crystals: R.crystals.map(c => c.def.id), drafts: __app.era.T.DRAFT_GLOOM }); }));
  console.log('errors:', errs().length ? errs().slice(0, 10).join('\n') : 'none');
  await close();
})().catch(async e => { console.error('FAILED', e); await close(); process.exit(1); });
