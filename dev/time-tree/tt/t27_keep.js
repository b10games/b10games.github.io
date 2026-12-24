// The Keepers' Door in the Ruins of Aldermoor.
//   A: the door closed (what it says, the quest, the stones, two of thirteen, all thirteen), the film, walking in
//   B: the hall: the walls hold, the camera stays inside, names, four paintings, the eye, the chest, the quest's end
//   C: the other ages: where the quest points, Rowan and young Orin afterwards, the ribbon in the bag, save and load
const { open, ticks } = require('./lib'), sleep = (ms) => new Promise(r => setTimeout(r, ms)); const PART = process.argv[2] || 'A';
const DONE = (n) => ({ step: n, done: true, t: 1 });
const HARPS = { harpdawn: 1, harpsun: 1, harpglass: 1, harpstorm: 1, harpgold: 1 }, RELAYS = Object.fromEntries(['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'].map(k => [k, 1]));
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'forest', pos: null, yaw: 0, time: 10.5,
  hp: 150, maxHp: 150, level: 5, xp: 0, amber: 400, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1, ruins: 1 }, harps: { harpsun: 1 }, relays: { relaylabs: 1 }, cleared: { 'ruins-a': 1, 'ruins-b': 1 }, drops: {}, checkpoint: null,
  quests: { dawn: DONE(2), door: DONE(9), sprout: DONE(3), silent: DONE(4), light: DONE(6), acorn: DONE(4) }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, glimbond: 1, gloamhorn: 1, lioCrystal: 1, metOrin: 1, metVela: 1, oakPlanted: 1, oakSeenForest: 1, oakSeenCity: 1, orinOakAsked: 1, orinOakTold: 1, orinPromise: 1 },
  found: {}, talked: {}, opened: { 'aria-temple': 1 }, seen: '', pin: null
};
if (PART !== 'A') { SAVE.harps = HARPS; SAVE.relays = RELAYS; SAVE.flags.vaultOpen = 1; SAVE.quests.vault = { step: 2, done: false, t: 4 }; SAVE.track = 'vault'; }
if (PART === 'C') { SAVE.harps = { harpsun: 1 }; SAVE.relays = { relaylabs: 1 }; SAVE.quests.vault = { step: 0, done: false, t: 4 }; delete SAVE.flags.vaultOpen; }
const EVS = ['stoneSing', 'stoneTap', 'veinPulse', 'gemLight', 'doorRumble', 'doorThud', 'doorOpen', 'threadTied', 'eyeOpen', 'eyeWhisper', 'eyeShut', 'chestOpen', 'questStart', 'questStep', 'questDone', 'acornGive'];
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t27')) { sessionStorage.setItem('t27', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const H = require('./help')(p, { pre: 'keep_' }), { settle, run, snap, key, hold, evs, prompt, toast, banner, track, caption, place, where, textOf, through, goEra, filmTo, filmEnd } = H;
  console.log('loaded in', loadMs, 'ms');
  await p.evaluate(() => { __app.play(); __app.setTime(10.5, true); }); await settle(4); await H.hook(EVS);
  const st = () => p.evaluate(() => { const a = __app, q = a.quests, s = q.state('vault'), F = a.prog.flags, V = a.threads.vault.site; return { era: a.era.id, state: a.state, vault: s, step: s !== -1 && s !== 'done' ? q.stepId('vault') : '-', open: V && V.open, lit: V && V.count, flags: ['vaultOpen', 'vaultEye', 'mural1', 'mural2', 'mural3', 'mural4', 'rowanVault', 'orinRibbon'].filter(f => F[f]).join(','), amber: a.prog.amber, track: a.prog.track }; });
  const S = await p.evaluate(() => { const s = __app.threads.vault.site; return s && { x: s.x, z: s.z, gy: s.gy, dx: s.dir.x, dz: s.dir.z, stones: s.stones.map(t => [t.id, t.x, t.z, t.y]), murals: s.murals.map(m => [m.id, m.at.x, m.at.z, m.pos.x, m.pos.z]), names: [s.names.at.x, s.names.at.z, s.names.pos.x, s.names.pos.z] }; });
  const out = (f, u = 0) => [S.x + S.dx * f - S.dz * u, S.z + S.dz * f + S.dx * u], face = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az), inward = Math.atan2(-S.dx, -S.dz);
  const rad = async () => { const w = await where(); return +Math.hypot(w[0] - S.x, w[2] - S.z).toFixed(2); };
  // the camera while Sprig is inside: on Sprig's side of the wall, or looking in through the open door
  const camWatch = () => p.evaluate(() => { const s = __app.threads.vault.site, W = s.shell; window.__cw = { n: 0, bad: 0, max: 0, min: 99 }; const o = __app.tick.bind(__app); if (!__app._t0) { __app._t0 = o; __app.tick = (a, b) => { o(a, b); const c = __app.camera.position, P = __app.player.pos, r = Math.hypot(c.x - s.x, c.z - s.z), rp = Math.hypot(P.x - s.x, P.z - s.z); if (rp < 7.4 && !__app.director && __app.state === 'play') { const w = window.__cw; w.n++; let a = Math.atan2(c.z - s.z, c.x - s.x) - W.door; a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2; w.max = Math.max(w.max, r); w.min = Math.min(w.min, Math.hypot(c.x - P.x, c.z - P.z)); if (r > W.r0 + 0.05 && Math.abs(a) * r > W.half + 0.1) w.bad++; } }; } });

  if (PART === 'A') {
    console.log('at the start', JSON.stringify(await st()));
    await place(...out(27, 6), face(...out(27, 6), S.x, S.z)); await settle(8); await snap('01_outside_closed', 700);
    await place(...out(10.6), inward); await settle(3); console.log('door:', await prompt());
    await key('KeyE'); await ticks(p, 30); await sleep(900); await key('KeyE'); await snap('02_door_words', 200);
    const w1 = []; console.log('  says:', await through([0, 0], w1)); w1.forEach(t => console.log('   ·', t)); console.log('  after', JSON.stringify(await st()), '|', await banner(), '|', await evs());
    console.log('  tracker:', await track());
    await key('KeyE'); await ticks(p, 20); const w2 = []; await through([1], w2); console.log('   ·', w2[w2.length - 1]); await evs();
    // two of the stones: one silent, one singing
    for (const [id, x, z] of [S.stones[0], S.stones[1]]) { const a = Math.atan2(z - S.z, x - S.x), px = x + Math.cos(a) * 1.7, pz = z + Math.sin(a) * 1.7; await place(px, pz, face(px, pz, x, z)); await settle(2); const pr = await prompt(); await key('KeyE'); await ticks(p, 20); console.log(' ', id, '|', pr, '|', await textOf(), '| ev:', await evs(), '| hum', await p.evaluate(() => +__app.threads.vault.hum.toFixed(2))); if (id === 'harpsun') { await key('KeyE'); await snap('03_stone_sings', 700); } await through(); }
    console.log('  map marks:', JSON.stringify(await p.evaluate(() => { __app.explore.mark(__app.player.pos.x, __app.player.pos.z, 80); return __app.threads.vault.mapMarks(); })));
    const ch = () => p.evaluate(() => { const K = __app.chests.byEra.forest.find(K => K.c.keep); return K ? { hidden: K.hidden, vis: K.g.visible, colOff: K.col.off, y: +K.s.y.toFixed(2) } : 'missing'; }); console.log('  chest (closed door):', JSON.stringify(await ch()));
    // the closed door holds
    await place(...out(13), inward); await settle(1); await hold('KeyW', true); await run(2); await hold('KeyW', false); console.log('  walking at the closed door ends', await rad(), 'm from the middle (wall 8.5)');
    // the other eleven wake while Sprig is far away; the quest moves on; then Sprig comes back
    await place(...out(60), inward); await settle(1);
    await p.evaluate(([h, r]) => { const a = __app; Object.assign(a.prog.harps, h); a.prog.relays = r; a.threads.syncAll(); }, [HARPS, RELAYS]); await run(1); console.log('all thirteen:', JSON.stringify(await st()), '| tracker:', await track()); await evs();
    await p.evaluate(() => __app.setTime(17.6, true)); await place(...out(24, 4), face(...out(24, 4), S.x, S.z)); await settle(3); await snap('04_all_lit', 500);
    await place(...out(19.5), inward); await settle(1); console.log('film on:', await p.evaluate(() => !!__app.director));
    for (const [t, n] of [[1.9, 'film_1_stones'], [5.0, 'film_2_veins'], [8.0, 'film_3_gems'], [11.0, 'film_4_slab'], [14.0, 'film_5_in'], [15.6, 'film_6_hall'], [17.3, 'film_7_round'], [18.9, 'film_8_back']]) { const at = await filmTo(t); await snap(n, 650); console.log('   t', at.toFixed(2), '|', await caption()); }
    await filmEnd(); await settle(3); console.log('after the film', JSON.stringify(await st()), '|', await banner(), '| ev:', await evs()); console.log('  tracker:', await track()); console.log('  chest:', JSON.stringify(await ch())); await snap('05_open', 900);
    // walk in through the doorway
    await camWatch(); await hold('KeyW', true); await run(2.6); await hold('KeyW', false); await settle(2); console.log('  walked in to', await rad(), 'm from the middle', JSON.stringify(await where()), '| prompt', await prompt()); await snap('06_inside', 300); console.log('  camera inside:', JSON.stringify(await p.evaluate(() => __cw)));
    const ms = await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 12; i++) __app.tick(1 / 60, true); return (performance.now() - t) / 12; }); console.log('  ms per drawn frame inside (software GPU):', ms.toFixed(1));
  }
  if (PART === 'B') {
    console.log('at the start', JSON.stringify(await st()));
    await camWatch();
    // the walls hold from both sides, all the way round but for the doorway
    const wallsIn = [], wallsOut = [], D0 = Math.atan2(S.dz, S.dx);
    for (let i = 1; i < 8; i++) { const a = D0 + i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); await place(S.x + c * 4.2, S.z + s * 4.2, Math.atan2(c, s), S.gy + 0.2); await hold('KeyW', true); await run(1.1); await key('Space'); await run(0.9); await hold('KeyW', false); wallsIn.push(await rad()); }
    for (let i = 1; i < 8; i++) { const a = D0 + i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); await place(S.x + c * 11.6, S.z + s * 11.6, Math.atan2(-c, -s)); await hold('KeyW', true); await run(1.1); await key('Space'); await run(0.8); await hold('KeyW', false); wallsOut.push(await rad()); }
    console.log('  from inside, ends at', wallsIn.join(' '), '(wall 7.6) | from outside', wallsOut.join(' '), '(wall 8.5)');
    // look round the hall from the middle: the camera has to stay inside
    await place(...out(4.2, 2.4), inward, S.gy + 0.2); for (let i = 0; i < 12; i++) { await p.evaluate(() => { __app.cam.yaw += Math.PI / 6; }); await run(0.25); } console.log('  camera inside:', JSON.stringify(await p.evaluate(() => __cw)));
    await run(1); await place(...out(6.4, -1.2), inward, S.gy + 0.2); await settle(4); await snap('10_hall', 300);
    // the names
    await place(S.names[0], S.names[1], face(S.names[0], S.names[1], S.names[2], S.names[3]), S.gy + 0.2); await settle(2); console.log('names:', await prompt()); await key('KeyE'); await ticks(p, 30); await key('KeyE'); await snap('11_names', 500); const wn = []; await through([], wn); wn.forEach(t => console.log('   ·', t));
    // the four paintings
    for (const [i, M] of S.murals.entries()) {
      await place(M[1], M[2], face(M[1], M[2], M[3], M[4]), S.gy + 0.2); await settle(2); const pr = await prompt(); await key('KeyE'); await ticks(p, 50); await key('KeyE'); await snap('12_mural' + (i + 1), 600);
      const w = [], ids = await through([0], w); console.log(M[0], '|', pr, '|', ids); w.forEach(t => console.log('   ·', t));
      if (i === 0) { console.log('  quest text:', await track()); }
      if (i === 3) {
        await ticks(p, 3); console.log('  eye film on:', await p.evaluate(() => !!__app.director), JSON.stringify(await st()));
        for (const [t, n] of [[1.5, 'eye_1'], [3.6, 'eye_2'], [5.6, 'eye_3'], [7.6, 'eye_4']]) { const at = await filmTo(t); await snap(n, 650); console.log('   t', at.toFixed(2), '|', await caption()); }
        await filmEnd(); await run(1); console.log('  after the eye', JSON.stringify(await st()), '|', await banner(), '| ev:', await evs());
      }
    }
    // the chest on the step
    const c = await p.evaluate(() => { const K = __app.chests.byEra.forest.find(K => K.c.keep); return { x: K.s.x, y: K.s.y, z: K.s.z, f: K.s.face, vis: K.g.visible }; }); await place(c.x + Math.sin(c.f) * 1.35, c.z + Math.cos(c.f) * 1.35, c.f + Math.PI, c.y); await settle(2); console.log('chest:', JSON.stringify(c), '|', await prompt());
    await key('KeyE'); await run(1.2); await snap('13_chest', 200); await run(2.4); console.log('  opened:', await p.evaluate(() => [!!__app.prog.opened['chest-f-vault'], JSON.stringify(__app.prog.armor.slice(-1).map(a => [a.set, a.slot, a.rarity]))].join(' ')), '| ev:', await evs());
    // out again, and the tower at night
    await place(...out(2.6, 2.6), Math.atan2(S.dx, S.dz), S.gy + 0.2); await p.evaluate(() => __app.setTime(22, true)); await place(...out(23, -7), face(...out(23, -7), S.x, S.z)); await settle(6); await snap('14_night', 300);
    await place(...out(4), Math.atan2(S.dx, S.dz), S.gy + 0.2); await hold('KeyW', true); await run(2.2); await hold('KeyW', false); console.log('  walked out to', await rad(), 'm');
    // the map
    await p.evaluate(() => { __app.explore.mark(__app.player.pos.x, __app.player.pos.z, 140); __app.journal.open('map'); }); await run(1.5); for (let i = 0; i < 60; i++) { const busy = await p.evaluate(() => !document.getElementById('jmBusy').classList.contains('hidden')); if (!busy) break; await ticks(p, 10); await sleep(200); }
    await p.evaluate(([x, z]) => { const J = __app.journal; J.view.cx = x; J.view.cz = z; J.view.zoom = J.minZoom() * 6; J.dirty = true; }, [S.x, S.z]); await ticks(p, 3); console.log('  map:', JSON.stringify(await p.evaluate(() => __app.journal.markers().filter(m => m.kind === 'keep').map(m => [m.name, m.sub])))); await snap('15_map', 300); await p.evaluate(() => __app.journal.close()); await ticks(p, 4);
  }
  if (PART === 'C') {
    const target = () => p.evaluate(() => { const t = __app.quests.target(); return t && t.map(v => Math.round(v)); });
    console.log('forest:', await track(), '| points to', JSON.stringify(await target()));
    for (const id of ['sky', 'city']) { await goEra(id); await settle(3); console.log(id + ':', await track(), '| points to', JSON.stringify(await target()), JSON.stringify(await st())); }
    // the city again, with every relay but one lit
    await p.evaluate((r) => { const x = Object.assign({}, r); delete x.relaypark; __app.prog.relays = x; }, RELAYS); await run(0.6); console.log('  one left:', await track(), '| points to', JSON.stringify(await target()), 'park relay', JSON.stringify(await p.evaluate(() => { const R = __app.era.relays.relaypark; return [Math.round(R.x), Math.round(R.z)]; })));
    // Rowan, after the last painting
    await goEra('forest'); await p.evaluate(() => { const F = __app.prog.flags; F.vaultOpen = 1; F.vaultEye = 1; F.mural1 = F.mural2 = F.mural3 = F.mural4 = 1; __app.threads.syncAll(); }); await settle(1);
    for (const who of ['rowan', 'orin']) {
      if (who === 'orin') await goEra('sky');
      const talk = async (pick) => { await p.evaluate(w => { const v = __app.town.find(w); __app.player.place((v.pos || v.at).x + 1.5, (v.pos || v.at).z, 0, (v.pos || v.at).y); __app.dialogue.open(v); }, who); await ticks(p, 5); const w = [], ids = await through(pick, w); return [ids, w]; };
      if (who === 'orin') { await p.evaluate(() => { __app.prog.harps = { harpsun: 1 }; }); }
      const [ids, w] = await talk([0, 0, 0]); console.log(who, ids); w.forEach(t => console.log('   ·', t)); const [again] = await talk([]); console.log('  again:', again, '|', await toast(), JSON.stringify(await st()), await evs());
    }
    console.log('  ribbon:', await p.evaluate(() => __app.prog.items.ribbon)); await p.evaluate(() => __app.journal.open('bag')); await run(0.5); await p.evaluate(() => { const e = [...document.querySelectorAll('.jPage *')].find(e => e.childElementCount < 3 && /Ribbon/.test(e.textContent + (e.title || ''))); if (e) e.click(); }); await ticks(p, 3); await snap('20_bag', 400); await p.evaluate(() => __app.journal.close()); await ticks(p, 3);
    await H.reload(); console.log('reloaded', JSON.stringify(await st()), 'ribbon', await p.evaluate(() => __app.prog.items.ribbon)); await p.evaluate(() => __app.play()); await goEra('forest'); console.log('  forest again', JSON.stringify(await st()));
  }
  console.log('errors:', JSON.stringify(errs()).slice(0, 1500)); await require('./lib').close(); process.exit(errs().length ? 1 : 0);
})().catch(async e => { console.log('FAILED', e.stack || e); await require('./lib').close().catch(() => {}); process.exit(1); });
