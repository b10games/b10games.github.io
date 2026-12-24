// Mournwing, the storm that weeps, in the whole game: node t31_roc.js A|B|C|D
// A: Elder Wren hears her -> the quest -> the crown -> the waking film -> a real piece of the fight -> knocked out -> again
// B: beaten -> the film -> her words, the plume, her armour -> she flies home -> the nest, the kite, Lio, Wren, Skye -> saved
// C: an old save (all harps sing, the city already open): the quest starts by itself; travelling to the city and back while
//    she sleeps and while she is free; New Game
// D: the plume and the wing beat: sinking, stamina, rising air
const { open, ticks, close, OUT } = require('./lib.js'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const part = (process.argv[2] || 'A').toUpperCase(), ALL = { harpdawn: 1, harpsun: 1, harpglass: 1, harpstorm: 1, harpgold: 1 };
const D = (step) => ({ step, done: true, t: 1 });
const SAVE = {
  v: 1, created: Date.now(), playTime: 4000, era: 'sky', pos: null, yaw: 0, time: 14, hp: 200, maxHp: 200, level: 5, xp: 0, amber: 400, items: { dew: 6 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, tree: 1, hollow: 1, whisper: 1 }, cleared: { 'sky-dawn': 1 }, drops: {}, checkpoint: null, harps: { ...ALL }, relays: {},
  quests: { dawn: D(2), door: D(9), sprout: D(3), silent: D(4), light: D(4), songs: D(2), eye: part === 'A' ? { step: 2, done: false, t: 2 } : D(3) }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, glimbond: 1, gloamhorn: 1, bramble: 1, lioCrystal: 1, metOrin: 1, metVela: 1, orinPromise: 1 }, found: {}, talked: {}, opened: { 'aria-temple': 1, 'aria-storm': 1 }, seen: '', pin: null
};
if (part === 'B' || part === 'D') { SAVE.quests.roc = { step: 1, done: false, t: 2 }; SAVE.flags.rocMet = 1; SAVE.items.dew = 8; }
if (part === 'C') { SAVE.quests.future = D(2); SAVE.quests.neon = { step: 0, done: false, t: 3 }; SAVE.flags.cityOpen = 1; SAVE.flags.cityVisited = 1; }
if (part === 'D') { SAVE.quests.roc = D(3); Object.assign(SAVE.flags, { roc: 1, mournwing: 1, rocTalk: 1, plume: 1, lioKite: 2, wrenRoc: 1 }); SAVE.items.plume = 1; }
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t31')) { sessionStorage.setItem('t31', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log(part, 'loaded in', loadMs, 'ms'); const H = require('./help')(p, { pre: 'roc_' + part + '_' });
  const B = () => p.evaluate(() => { const b = __app.boss; return { id: b.id, name: b.name, state: b.state, where: b.where, hp: Math.round(b.hp || 0), phase: b.phase, awake: b.awake, alt: +(b.alt || 0).toFixed(1), pos: [Math.round(b.pos.x), Math.round(b.pos.z)], wall: b.nest ? +b.nest.wallK.toFixed(2) : null, app: __app.state, hero: Math.round(__app.player.hp), mode: __app.player.mode, foes: __app.combat.enemies.filter(e => e.alive).length, bar: !document.getElementById('hBoss').classList.contains('hidden'), calm: __app.restore.stormCalm !== undefined ? +__app.restore.stormCalm.toFixed(2) : null }; });
  const Q = () => p.evaluate(() => { const a = __app; return { on: Object.fromEntries(Object.entries(a.prog.quests).filter(([k, v]) => !v.done).map(([k, v]) => [k, a.quests.stepId(k)])), done: Object.keys(a.prog.quests).filter(k => a.prog.quests[k].done).join(','), items: JSON.stringify(a.prog.items), amber: a.prog.amber, flags: Object.keys(a.prog.flags).filter(k => /roc|mourn|plume|kite|wren/i.test(k)).map(k => k + ':' + a.prog.flags[k]).join(' ') }; });
  const N = await p.evaluate(() => { const n = __app.era.stormnest; return { c: [n.c.x, n.c.z], gy: n.gy, seat: [n.seat.x, n.seat.z], face: n.seat.face }; });
  const goTalk = async (id) => { await p.evaluate(id => { const v = __app.town.find(id), P = __app.player, a = v.yaw, x = v.pos.x + Math.sin(a) * 1.8, z = v.pos.z + Math.cos(a) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, id); await H.settle(2); console.log('  prompt', await H.prompt()); await H.key('KeyE'); await ticks(p, 30); };
  await p.evaluate(() => { __app.play(); __app.setTime(14, true); }); await H.hook(['questStart', 'questDone', 'questStep', 'bossWake', 'bossStart', 'bossBreak', 'bossDown', 'bossFreed', 'rocCry', 'rocWall', 'rocWeep', 'rocSong', 'rocTearDrop', 'rocPeck', 'rocSlap', 'rocGust', 'rocDive', 'rocStick', 'rocReturn', 'rocHurt', 'rocThorn', 'rocThornOut', 'plume', 'wingBeat', 'armorGet']);
  await H.run(1); await sleep(900); await H.run(0.5);
  console.log('nest', JSON.stringify(N), 'boss', JSON.stringify(await B()), JSON.stringify(await Q()));

  if (part === 'A') {
    console.log('== Elder Wren'); await goTalk('wren'); console.log('  said', await H.through([0, 0, 0, 0])); await H.run(1); await H.snap('wren_done', 400);
    await H.run(3.2); await sleep(500); console.log('  after', JSON.stringify(await Q()), '|', await H.track(), '|', await H.evs());
    await H.key('KeyM'); await H.settle(3); await sleep(900); await H.snap('map', 200); await H.key('Escape'); await H.settle(2);
    console.log('== the way up'); const a = N.face; const spot = async (d, o, look) => { const x = N.c[0] + Math.sin(a) * d + Math.cos(a) * o, z = N.c[1] + Math.cos(a) * d - Math.sin(a) * o; await H.place(x, z, Math.atan2(N.c[0] - x, N.c[1] - z)); };
    await spot(70, 20); await H.run(1.2); console.log('  at 70 m', JSON.stringify(await B()), await H.track()); await H.snap('outside');
    await spot(38, 4); await H.run(1); console.log('  at the gate', JSON.stringify(await B()), await H.track(), '|', await H.evs()); await H.snap('gate');
    console.log('== the waking film'); await spot(18, 1); await H.run(0.3); console.log('  ', JSON.stringify(await B()));
    for (const [t, n] of [[1.4, 'w1'], [4.4, 'w2'], [6.8, 'w3'], [9.2, 'w4'], [11.9, 'w5']]) { await H.filmTo(t); await H.snap(n); }
    await H.filmEnd(); await H.run(0.6); console.log('  fight on', JSON.stringify(await B()), '|', await H.track(), '|', await H.evs()); await H.snap('fight0', 300);
    console.log('== a piece of the fight (standing and swinging)'); const t0 = Date.now(); let ko = false, shots = 0;
    for (let i = 0; i < 60 && !ko; i++) {
      await p.evaluate(() => { const A = __app, P = A.player, b = A.boss; P.yaw = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z); A.input.mb[0] = true; A.input.mhit[0] = true; if (i => 0) A.cam.yaw = P.yaw + Math.PI; }); await H.run(1); await p.evaluate(() => { __app.input.mb[0] = false; });
      const b = await B(); if (i % 12 === 5 && shots < 4) { shots++; await H.snap('f' + shots); } if (b.mode === 'ko' || b.state === 'dormant') { ko = true; console.log('  knocked out after', i, 's', JSON.stringify(b)); }
    }
    if (!ko) { await p.evaluate(() => { const P = __app.player; P.shieldT = 0; P.inv = 0; P.hp = 1; P.hurt(50, __app.boss.pos.clone()); }); console.log('  (made to fall)'); }
    await H.run(6); await sleep(600); await H.run(1); console.log('  after the fall', JSON.stringify(await B()), JSON.stringify(await H.where()), '|', await H.evs()); await H.snap('after_ko', 300);
    console.log('== again: no film'); await p.evaluate(() => { const P = __app.player; P.hp = P.maxHp; }); await spot(18, 1); await H.run(1.2); await H.snap('again', 200); await H.run(1.5); console.log('  ', JSON.stringify(await B()), 'film', await p.evaluate(() => !!__app.director), '|', await H.evs());
    console.log('  the quest', JSON.stringify(await Q()));
  }

  if (part === 'B') {
    const a = N.face, x = N.c[0] + Math.sin(a) * 14, z = N.c[1] + Math.cos(a) * 14; await H.place(x, z, Math.atan2(N.c[0] - x, N.c[1] - z)); await H.run(3); console.log('fight', JSON.stringify(await B()));
    await p.evaluate(() => { __app.god = true; __app.player.god = true; });
    // hit her down through the phases (she is made to stand still for it)
    for (let i = 0; i < 90; i++) { const b = await B(); if (b.state === 'purify') break; await p.evaluate(() => { const b = __app.boss, V = __app.player.pos; __app.player.hp = __app.player.maxHp; if (b.awake && b.state !== 'cry' && b.alt < 2) b.hit(160, { x: 0, z: 1 }, { stagger: 4 }); }); await H.run(0.7); if (i % 14 === 9) await H.snap('p' + b.phase + '_' + i); }
    console.log('down', JSON.stringify(await B()), '|', await H.evs());
    for (const [t, n] of [[1.6, 'b1'], [5.2, 'b2'], [7.4, 'b3'], [10.6, 'b4'], [14.8, 'b5']]) { await H.filmTo(t); await H.snap(n); }
    await H.filmEnd(); await H.run(1); await sleep(700); await H.run(0.6); console.log('freed', JSON.stringify(await B()), 'dialogue', await p.evaluate(() => __app.dialogue.on && __app.dialogue.id), '|', await H.evs()); await H.snap('talk0', 300);
    const words = []; console.log('  said', await H.through([1, 0, 0, 0, 0], words)); console.log('  "' + words.join('" "').slice(0, 1500) + '"'); await H.run(0.6); await H.snap('plume', 500); console.log('  ', JSON.stringify(await Q()), '|', await H.banner());
    await H.run(1.4); await H.snap('flies_home'); await H.run(4.5); console.log('  home?', JSON.stringify(await B()), '|', await H.evs(), '|', await H.banner(), '|', await H.track());
    console.log('== the gift', await p.evaluate(() => JSON.stringify(__app.prog.armor.map(p => p.set + ' ' + p.slot + ' ' + p.rarity)))); await H.key('KeyG'); await H.settle(3); await sleep(1200); await H.snap('armor', 300); await H.key('Escape'); await H.settle(2);
    console.log('== up at the nest'); const sx = N.seat[0] + Math.sin(a) * 10, sz = N.seat[1] + Math.cos(a) * 10; await H.place(sx, sz, a + Math.PI); await H.run(1); console.log('  prompt', await H.prompt(), JSON.stringify(await B())); await H.snap('nest', 200);
    await H.key('KeyE'); await ticks(p, 20); await H.run(0.5); await H.snap('nest_talk', 200); console.log('  said', await H.through([1])); console.log('  kite', await p.evaluate(() => [__app.era.stormnest.kite.visible, __app.prog.items.stormkite, __app.prog.flags.lioKite].join(' ')));
    console.log('== Lio, Wren and Skye'); await goTalk('lio'); console.log('  lio', await H.through([])); await goTalk('wren'); console.log('  wren', await H.through([])); await goTalk('skye'); console.log('  skye', await H.through([0])); console.log('  ', JSON.stringify(await Q()));
    console.log('== saved and loaded again'); await H.reload(); await p.evaluate(() => { __app.play(); __app.setTime(14, true); }); await H.settle(4); await H.place(sx, sz, a + Math.PI); await H.run(1); console.log('  ', JSON.stringify(await B()), await H.prompt(), 'kite', await p.evaluate(() => __app.era.stormnest.kite.visible), JSON.stringify(await Q())); await H.snap('loaded', 300);
    await H.key('KeyM'); await H.settle(3); await sleep(900); await H.snap('map', 200); await H.key('Escape'); await H.settle(2);
    // she takes a ride when nobody is near
    await H.place(300, 100, 0); await p.evaluate(() => { __app.boss.loopT = 0.1; }); await H.run(12); console.log('  riding the winds', JSON.stringify(await B())); await H.snap('loop');
  }

  if (part === 'C') {
    console.log('old save: ', JSON.stringify(await Q()), await H.track()); await H.run(3); console.log('  then', JSON.stringify(await Q()), await H.track());
    const a = N.face; await H.place(N.c[0] + Math.sin(a) * 60, N.c[1] + Math.cos(a) * 60, a + Math.PI); await H.run(1); console.log('  ', JSON.stringify(await B()), await H.track()); await H.snap('old_weeping');
    console.log('== to the city and back'); await H.goEra('city'); await H.run(1); console.log('  city', JSON.stringify(await p.evaluate(() => ({ era: __app.era.id, boss: __app.boss.name, state: __app.boss.state }))), await H.track());
    await H.goEra('sky'); await H.run(1); console.log('  sky', JSON.stringify(await B()));
    await p.evaluate(() => { const f = __app.prog.flags; f.roc = f.mournwing = f.rocTalk = f.plume = 1; __app.boss.sync(); }); await H.run(1); console.log('  freed', JSON.stringify(await B()));
    await H.goEra('forest'); await H.run(1); console.log('  forest', JSON.stringify(await p.evaluate(() => ({ era: __app.era.id, boss: __app.boss.id, state: __app.boss.state })))); await H.goEra('sky'); await H.run(1); console.log('  sky again', JSON.stringify(await B()));
    console.log('== New Game'); await p.evaluate(() => { __app.showTitle && __app.showTitle(); }); await H.settle(3); for (let i = 0; i < 2; i++) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /new game|sure|erase|start over/i.test(b.textContent) && b.offsetParent); if (b) b.click(); }); await sleep(500); await H.settle(2); }
    await H.settle(10); console.log('  ', JSON.stringify(await p.evaluate(() => ({ era: __app.era.id, state: __app.state, flags: Object.keys(__app.prog.flags), sky: __app.eras.sky && __app.eras.sky.sys ? __app.eras.sky.sys.boss.state : null }))));
  }

  if (part === 'D') {
    // glide from a height with and without the plume, and with her four pieces on
    const glide = (o) => p.evaluate(async (o) => { const A = __app, P = A.player, f = A.prog.flags; f.plume = o.plume ? 1 : 0; A.prog.armor = []; A.prog.equip = { head: null, chest: null, legs: null, feet: null }; if (o.set) for (const s of ['head', 'chest', 'legs', 'feet']) { const q = { id: 'x' + s, set: 'halcyon', slot: s, rarity: 'epic', lines: [], seed: 1 }; A.prog.armor.push(q); A.prog.equip[s] = q.id; } A.gear.apply(true);
      const T = A.era.T || {}; P.place(0, 420, 0, 330); P.st = P.maxSt; P.vel.set(0, 0, 0); A.cam.snap(P.pos, Math.PI); A.key('Space', true); const st0 = P.st; let y0 = null, beat = [];
      for (let i = 0; i < 300; i++) { if (i === 30) { y0 = P.pos.y; } if (o.beat && (i === 120 || i === 260)) { A.key('ShiftLeft', true); beat.push(P.pos.y.toFixed(1)); } if (o.beat && (i === 124 || i === 264)) A.key('ShiftLeft', false); if (o.beat && i === 160) beat.push(P.pos.y.toFixed(1)); A.tick(1 / 60, false); }
      A.key('Space', false); return { mode: P.mode, fell: +(y0 - P.pos.y).toFixed(1), stamina: +(st0 - P.st).toFixed(0), max: P.maxSt, glideK: P.glideK, plume: P.plume, wingBeat: P.wingBeat, beat, far: Math.round(P.pos.z - 420) }; }, o);
    console.log('no plume', JSON.stringify(await glide({}))); console.log('plume', JSON.stringify(await glide({ plume: 1 }))); console.log('set of four', JSON.stringify(await glide({ plume: 1, set: 1, beat: 1 })), await H.evs());
    await p.evaluate(() => { const A = __app, P = A.player; P.place(60, 300, 0, 300); P.st = P.maxSt; A.cam.snap(P.pos, Math.PI); A.key('Space', true); }); await H.run(0.9); await p.evaluate(() => __app.key('ShiftLeft', true)); await ticks(p, 9); await H.snap('beat'); await p.evaluate(() => { __app.key('ShiftLeft', false); __app.key('Space', false); });
  }
  console.log('errors:', errs().length ? errs().slice(0, 6).join('\n') : 'none'); await close(); process.exit(errs().length ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
