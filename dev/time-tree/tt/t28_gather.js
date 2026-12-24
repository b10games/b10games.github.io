// Things to pick up, and creatures that carry something.
//   A: glowcaps (where they grow, day and night), Hazel's Lantern Lights and Fennick's Big Catch from beginning to end
//   B: golden branches in all three ages (once by a healed place, again and again under the Tree), the lure when the
//      lake is already healed, save and load, a new game
const { open, ticks } = require('./lib'), sleep = (ms) => new Promise(r => setTimeout(r, ms)); const PART = process.argv[2] || 'A';
const DONE = (n) => ({ step: n, done: true, t: 1 });
const HARPS = { harpdawn: 1, harpsun: 1, harpglass: 1, harpstorm: 1, harpgold: 1 }, RELAYS = Object.fromEntries(['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'].map(k => [k, 1]));
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'forest', pos: null, yaw: 0, time: 10.5, hp: 150, maxHp: 150, level: 5, xp: 0, amber: 100, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1 }, cleared: { 'glade-a': 1, 'glade-b': 1 }, drops: {}, checkpoint: null, quests: { sprout: DONE(3), seeds: DONE(4), guardian: { step: 0, done: false, t: 3 } }, track: null, flags: { intro: 1, juniThanks: 1 }, found: {}, talked: {}, opened: { 'seed-glade': 1 }, seen: '', pin: null
};
if (PART === 'B') { Object.assign(SAVE.healed, { tree: 1, lake: 1, arena: 1 }); SAVE.harps = HARPS; SAVE.relays = RELAYS; Object.assign(SAVE.flags, { doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, gloamhorn: 1, glimbond: 1 }); SAVE.quests.guardian = DONE(5); SAVE.quests.door = DONE(5); SAVE.quests.lure = { step: 0, done: false, t: 2 }; SAVE.track = 'lure'; }
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t28')) { sessionStorage.setItem('t28', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const H = require('./help')(p, { pre: 'gather_' }), { settle, run, snap, key, hold, evs, prompt, toast, banner, track, place, where, through, goEra } = H;
  console.log('loaded in', loadMs, 'ms'); await p.evaluate(() => { __app.play(); __app.setTime(10.5, true); }); await settle(4); await H.hook(['gather', 'loot', 'questStart', 'questStep', 'questDone']);
  const items = () => p.evaluate(() => { const i = __app.prog.items; return JSON.stringify({ glowcap: i.glowcap || 0, lure: i.lure || 0, heartwood: i.heartwood || 0, honeybread: i.honeybread || 0, starshell: i.starshell || 0, amber: __app.prog.amber }); });
  const q = (id) => p.evaluate((id) => { const Q = __app.quests; return JSON.stringify([Q.state(id), Q.stepId(id)]); }, id);
  const beside = async (x, z, d = 1.5, a = 0.7) => { const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; await place(px, pz, Math.atan2(x - px, z - pz)); };
  const talk = async (id, pick) => { const v = await p.evaluate((id) => { const v = __app.town.find(id); return v ? [v.pos.x, v.pos.z, v.yaw ?? 0] : null; }, id); await place(v[0] + Math.sin(v[2]) * 1.6, v[1] + Math.cos(v[2]) * 1.6, v[2] + Math.PI); await settle(2); const pr = await prompt(); await key('KeyE'); await ticks(p, 6); const said = []; const ids = await through(pick, said); console.log('  talk', id, '|', pr, '|', ids); said.slice(-2).forEach(t => console.log('     ·', t)); };
  if (PART === 'A') {
    // where they grow
    const L = await p.evaluate(() => { const a = __app, E = a.era, T = E.T, F = []; return a.gather.list().filter(K => K.kind === 'glowcap').map(K => { const y = T.height(K.x, K.z), r = T.regionAt(K.x, K.z); let road = 999, tree = 99; for (const R of T.ROADS) { const n = R.near(K.x, K.z); if (n) road = Math.min(road, n.d); } const fl = E.flora.collidersNear(K.x, K.z, F); for (let i = 0; i < fl.length; i += 5) tree = Math.min(tree, Math.hypot(K.x - fl[i], K.z - fl[i + 1]) - fl[i + 2]); return { id: K.id, x: Math.round(K.x), z: Math.round(K.z), y: +y.toFixed(1), dry: +(y - E.waterAt(K.x, K.z)).toFixed(1), road: Math.round(road), region: T.regionName(K.x, K.z), whisper: +r.whisper.toFixed(2), gloom: +E.corrAt(K.x, K.z).toFixed(2) }; }); });
    const by = {}; L.forEach(l => by[l.region] = (by[l.region] || 0) + 1); console.log('glowcap patches', L.length, JSON.stringify(by), 'driest', Math.min(...L.map(l => l.dry)), 'near the road (<20 m)', L.filter(l => l.road < 20).length); console.log(L.map(l => `${l.id}@${l.x},${l.z} ${l.region} road ${l.road} gloom ${l.gloom}`).join('\n'));
    // Hazel's job
    await talk('hazel', [0]); console.log('lanterns', await q('lanterns'), '|', await track()); await p.evaluate(() => { __app.prog.track = 'lanterns'; __app.quests.refresh(); }); await run(0.6);
    console.log('  marker', JSON.stringify(await p.evaluate(() => __app.quests.target())));
    let first = true;
    for (let k = 0; k < 9; k++) {
      const s = await p.evaluate(() => { const a = __app, t = a.quests.target(), K = a.gather.list().find(K => t && Math.abs(K.x - t[0]) < 0.1 && Math.abs(K.z - t[1]) < 0.1); return K ? { id: K.id, x: K.x, z: K.z } : null; }); if (!s) { console.log('  no patch at the marker', JSON.stringify(await p.evaluate(() => [__app.quests.target(), __app.prog.items]))); break; }
      await beside(s.x, s.z, first ? 5.5 : 1.6, 0.7 + k); await settle(first ? 14 : 4); if (first) { first = false; await snap('1_day', 400); await p.evaluate(() => __app.setTime(23, true)); await settle(3); await snap('2_night', 300); await beside(s.x, s.z, 22, 0.7); await settle(8); await snap('3_night_far', 300); await p.evaluate(() => __app.setTime(10.5, true)); await beside(s.x, s.z, 1.6, 0.7); await settle(4); }
      const pr = await prompt(); await key('KeyE'); await run(0.35); if (k < 2) await snap('4_pick' + k, 100); const pose = await p.evaluate(() => __app.player.forceMode); await run(1.3); console.log('  picked', s.id, '|', pr, '| pose', pose, '| now', await p.evaluate(() => [__app.player.forceMode, __app.gather.flying.length, (__app.gather.near(__app.player) || {}).id || null].join(',')), '|', await items(), '|', await evs());
      if (JSON.parse(await q('lanterns'))[1] === 'back') break;
    }
    console.log('lanterns', await q('lanterns'), '|', await track()); await talk('hazel', []); console.log('lanterns', await q('lanterns'), '|', await banner(), '|', await items());
    // it grows back
    const g = await p.evaluate(() => { const a = __app, id = Object.keys(a.prog.picked)[0], K = a.gather.list().find(K => K.id === id); return { id, x: K.x, z: K.z, there: a.gather.there(K), t: a.prog.picked[id], now: a.prog.playTime }; }); await beside(g.x, g.z, 3); await settle(3); const b0 = await p.evaluate(() => __app.gather.drawn.length); await p.evaluate(() => { __app.prog.playTime += 1250; }); await run(2.2); console.log('grown back', JSON.stringify(g), 'drawn', b0, '->', await p.evaluate(() => __app.gather.drawn.map(K => K.id + ':' + K.grow.toFixed(2)).join(' ')));
    // Fennick's lure
    await talk('fennick', [0]); console.log('lure', await q('lure'), '|', await track()); await p.evaluate(() => { __app.prog.track = 'lure'; __app.quests.refresh(); }); console.log('  marker', JSON.stringify(await p.evaluate(() => __app.quests.target())));
    await place(600, 462, Math.PI); await p.evaluate(() => { __app.player.iframes = 1e9; }); await settle(6); await run(1.2); const c = await p.evaluate(() => { const a = __app; return { enemies: a.combat.enemies.map(e => e.kind + (e.carry ? '+' + e.carry : '')).join(' '), where: a.carriers.where('lure'), target: a.quests.target(), hint: a.prog.flags.hint_lure }; }); console.log('at the lake', JSON.stringify(c), '|', await toast());
    if (c.where) { await p.evaluate(() => { const a = __app, e = a.carriers.by.lure, P = a.player; for (const o of a.combat.enemies) if (o !== e) o.remove(); a.combat.enemies = [e]; P.place(e.pos.x + 3.4, e.pos.z + 2.2, Math.atan2(-3.4, -2.2)); a.cam.snap(P.pos, P.yaw + Math.PI); }); await run(0.5); await snap('5_wisp', 300);
      await p.evaluate(() => { const a = __app, e = a.carriers.by.lure; e.hit(9999, null, {}); }); await run(1); console.log('beaten:', await items(), '|', await toast(), '|', await evs(), '| lure', await q('lure'), '|', await track()); }
    await talk('fennick', []); console.log('lure', await q('lure'), '|', await banner(), '|', await items());
  } else {
    // the lake is healed already: a wisp comes back alone
    await run(0.6); console.log('lure', await q('lure'), '|', await track(), '| marker', JSON.stringify(await p.evaluate(() => __app.quests.target()))); await place(600, 470, Math.PI); await p.evaluate(() => { __app.player.iframes = 1e9; }); await settle(4); await run(1); console.log('healed lake:', JSON.stringify(await p.evaluate(() => ({ enemies: __app.combat.enemies.map(e => e.kind + (e.carry ? '+' + e.carry : '')).join(' '), camp: __app.spawner.camps.find(c => c.id === 'lake').cleared, where: __app.carriers.where('lure') }))));
    await p.evaluate(() => { const e = __app.carriers.by.lure; e && e.hit(9999, null, {}); }); await run(1); console.log('  after', await items(), await q('lure')); await run(1.5); console.log('  no more wisps:', await p.evaluate(() => __app.combat.enemies.length));
    let n = 0;
    for (const era of ['forest', 'sky', 'city']) {
      if (era !== 'forest') { await goEra(era); await settle(6); }
      const L = await p.evaluate(() => __app.gather.list().filter(K => K.kind === 'heartwood').map(K => ({ id: K.id, x: +K.x.toFixed(1), y: +K.y.toFixed(1), z: +K.z.toFixed(1), once: !!K.once, there: __app.gather.there(K), g: +__app.era.groundAt(K.x, K.z).toFixed(1) }))); console.log(era, 'branches', L.length, 'there', L.filter(l => l.there).length, JSON.stringify(L.map(l => [l.id, l.x, l.y, l.z, l.there ? 1 : 0, l.once ? 'once' : 'again'].join(' '))));
      const once = L.find(l => l.once && l.there), again = L.find(l => !l.once && l.there);
      for (const [K, t] of [[once, 'healed'], [again, 'tree']]) {
        if (!K) { console.log('  none', t); continue; } const Y = K.y; await p.evaluate(([x, z, y]) => { const P = __app.player, a = 0.7, d = 3.4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; P.place(px, pz, Math.atan2(x - px, z - pz), y + 0.2); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [K.x, K.z, Y]); await settle(12); await snap(`${6 + n++}_${era}_${t}`, 300);
        await p.evaluate(([x, z, y]) => { const P = __app.player, a = 0.7, d = 1.5, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; P.place(px, pz, Math.atan2(x - px, z - pz), y + 0.2); }, [K.x, K.z, Y]); await run(0.5); const pr = await prompt(); await key('KeyE'); await run(1.6); const gone = await p.evaluate((id) => { const g = __app.gather, K = g.list().find(K => K.id === id), a = g.there(K); __app.prog.playTime += 1500; const b = g.there(K); return [a, b]; }, K.id); console.log('  ', t, K.id, '|', pr, '|', await items(), '| there right after, and later:', JSON.stringify(gone), '|', await evs()); }
    }
    // saved and loaded
    const before = await p.evaluate(() => JSON.stringify(__app.prog.picked)); await H.reload(); await p.evaluate(() => __app.play()); await settle(4); console.log('after a reload', await p.evaluate((b) => [__app.era.id, JSON.stringify(__app.prog.picked) === b, __app.gather.list().length, Object.keys(__app.prog.picked).length].join(' '), before), await items());
    // a new game (from the title's menu): nothing picked, no branches (nothing is healed)
    await p.evaluate(() => { __app.pauseMenu(); __app.noIntro = true; }); await ticks(p, 4); await p.evaluate(() => { const b = [...document.querySelectorAll('#titleMenu button')].find(b => /New Game/.test(b.textContent)); b.click(); b.click(); }); await settle(6); console.log('new game', await p.evaluate(() => { const g = __app.gather; return [__app.era.id, JSON.stringify(__app.prog.picked || null), 'branches there', g.list().filter(K => K.kind === 'heartwood' && g.there(K)).length, 'glowcaps there', g.list().filter(K => K.kind === 'glowcap' && g.there(K)).length, JSON.stringify(__app.prog.items)].join(' | '); }));
  }
  console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'no errors'); await require('./lib').close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
