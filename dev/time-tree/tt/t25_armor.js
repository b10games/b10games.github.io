// Armour in the game: rewards already won wait in the bag (the boss's and the jobs'), wearing pieces (health,
// armour, the look on the bean), what creatures leave behind (the beam, picking it up, the card), an old chest
// (the prompt, the film, the piece), the Armor page (G) and the Bag, fusion (the preview, the worn-armour warning,
// a locked piece, the whole ladder 5C>U, 4U>R, 3R>E, 2E>L), the set bonuses, a job paying armour, the map, the
// save loaded again, and the chests of Neon City and the Sky Isles.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DONE = (step) => ({ step, done: true, t: 1 });
const SAVE = {
  v: 1, created: Date.now(), playTime: 5400, era: 'forest', pos: null, yaw: 0, time: 11,
  hp: 140, maxHp: 140, level: 3, xp: 0, amber: 300, items: { dew: 4 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: {},
  quests: { sprout: DONE(3), seeds: DONE(3), guardian: DONE(3), hides: DONE(2), door: DONE(9), dawn: DONE(2), future: DONE(2) }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1 },
  found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
const EVS = ['armorGet', 'armorDrop', 'armorOn', 'armorOff', 'armorLock', 'fuseIn', 'fuseOut', 'fuseGo', 'armorFused', 'chestOpen', 'gearShield', 'gearShieldUp', 'gearStand', 'gearThorns', 'nope', 'questDone'];
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t25')) { sessionStorage.setItem('t25', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(10); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'arm_' + name + '.png', timeout: 150000 }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const hook = () => p.evaluate((names) => { window.__ev = []; for (const n of names) __app.bus.on(n, () => __ev.push(n)); }, EVS);
  const evs = async () => { const e = await p.evaluate(() => { const c = {}; for (const n of __ev) c[n] = (c[n] || 0) + 1; __ev.length = 0; return c; }); return JSON.stringify(e); };
  const G = () => p.evaluate(() => { const a = __app, S = a.prog, P = a.player, A = a.gear.T; return { n: S.armor.length, worn: Object.fromEntries(Object.entries(S.equip).map(([k, v]) => [k, v ? (S.armor.find(q => q.id === v) || {}).rarity + ' ' + (S.armor.find(q => q.id === v) || {}).set : null])),
    hp: Math.round(P.hp) + '/' + P.maxHp, st: P.maxSt, armor: A.armor, k: +P.armorK.toFixed(3), dmgK: +P.dmgK.toFixed(2), spdK: +P.spdK.toFixed(2), meshes: (P.rig.armorMeshes || []).length, bonus: A.bonus, sets: A.sets }; });
  const place = (x, z, yaw) => p.evaluate(([x, z, yaw]) => { const P = __app.player; P.place(x, z, yaw); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, yaw]);
  const give = (o, n = 1) => p.evaluate(async ([o, n]) => { const A = await import('/games/time-tree/js/game/armor.js'), S = __app.prog, out = []; for (let i = 0; i < n; i++) out.push(A.give(S, A.rollPiece(S, o)).id); return out; }, [o, n]);
  await p.evaluate(() => __app.play());
  await hook();
  await run(3);
  // ---------- 1. rewards won before armour came ----------
  console.log('waiting rewards', JSON.stringify(await p.evaluate(() => __app.prog.armor.map(q => q.rarity + ' ' + q.set + ' ' + q.slot))), JSON.stringify(await p.evaluate(() => ({ flags: Object.keys(__app.prog.flags).filter(k => /gift_|armorQ_/.test(k)), toast: document.getElementById('hToasts').textContent.slice(0, 120) }))));
  // ---------- 2. wearing ----------
  console.log('before', JSON.stringify(await G()));
  await p.evaluate(() => { for (const q of __app.prog.armor) __app.gear.equip(q.id); });
  console.log('wearing', JSON.stringify(await G()), await evs());
  // in the world, from the front
  await p.evaluate(() => { const a = __app, P = a.player, f = [Math.sin(P.yaw), Math.cos(P.yaw)]; a.look(P.pos.x + f[0] * 3.2, P.pos.y + 1.4, P.pos.z + f[1] * 3.2, P.pos.x, P.pos.y + 0.6, P.pos.z); });
  await run(0.3); await snap('10_worn_world');
  await p.evaluate(() => { __app.state = 'play'; });
  // a blow with armour on
  console.log('a 30 blow', JSON.stringify(await p.evaluate(() => { const P = __app.player; P.iframes = 0; const h0 = P.hp; P.hurt(30, null); return { lost: h0 - P.hp, k: P.armorK }; })));
  await run(1);
  // ---------- 3. what creatures leave behind ----------
  const drops = await p.evaluate(() => { const a = __app, P = a.player, n0 = a.gear.drops.length; let tries = 0;
    for (let i = 0; i < 40; i++) { tries++; a.gear.onKill({ K: { hp: 300, elite: true }, pos: { x: P.pos.x + 6 + (i % 5) * 1.5, y: P.pos.y, z: P.pos.z + Math.floor(i / 5) * 1.5 } }); }
    return { tries, drops: a.gear.drops.length - n0, rar: a.gear.drops.map(D => D.p.rarity) }; });
  console.log('40 brutes', JSON.stringify(drops), await evs());
  await p.evaluate(() => { const a = __app, P = a.player, D = a.gear.drops[0]; if (D) a.look(P.pos.x - 2, P.pos.y + 2.4, P.pos.z - 5, D.g.position.x, D.g.position.y + 1.5, D.g.position.z); });
  await run(0.6); await snap('20_drops');
  await p.evaluate(() => { __app.state = 'play'; });
  const n0 = (await G()).n;
  for (let i = 0; i < 45; i++) { const more = await p.evaluate(() => { const a = __app, D = a.gear.drops[0]; if (!D) return false; a.player.place(D.g.position.x, D.g.position.z, 0); return true; }); if (!more) break; await run(0.25); }
  console.log('picked up', (await G()).n - n0, 'left', await p.evaluate(() => __app.gear.drops.length), 'cards', await p.evaluate(() => document.querySelectorAll('#hLoot .lootCard').length), await evs());
  await p.evaluate(() => { const P = __app.player; __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await run(0.2);
  // three fresh cards (the ones from the walk may have gone already: they stay about four seconds)
  await p.evaluate(() => { const a = __app; for (const q of a.prog.armor.slice(-3)) a.gear.card(q); });
  await sleep(900);
  console.log('cards now', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#hLoot .lootCard')].map(e => { const r = e.getBoundingClientRect(); return [e.className, Math.round(r.x), Math.round(r.y), getComputedStyle(e).opacity]; }))));
  await snap('21_cards');
  await run(5);
  // ---------- 4. an old chest ----------
  const ch = await p.evaluate(() => { const a = __app, L = a.chests.byEra.forest || []; return { n: L.length, list: L.map(K => K.c.id + '@' + K.s.x.toFixed(0) + ',' + K.s.y.toFixed(1) + ',' + K.s.z.toFixed(0)) }; });
  console.log('forest chests', JSON.stringify(ch));
  const cid = await p.evaluate(() => { const a = __app, K = a.chests.byEra.forest[0], f = [Math.sin(K.s.face), Math.cos(K.s.face)]; a.player.place(K.s.x + f[0] * 1.7, K.s.z + f[1] * 1.7, K.s.face + Math.PI); a.cam.snap(a.player.pos, a.player.yaw + Math.PI); return K.c.id; });
  await run(0.5);
  const n1 = (await G()).n;
  console.log('at chest', cid, 'prompt:', await p.evaluate(() => document.querySelector('#hPrompt span').innerHTML), await p.evaluate(() => !document.getElementById('hPrompt').classList.contains('hidden')));
  await snap('30_chest_closed');
  await key('KeyE'); await run(1.1); await snap('31_chest_open');
  await run(2.2);
  console.log('opened', JSON.stringify(await p.evaluate((id) => ({ flag: __app.prog.opened['chest-' + id], open: __app.chests.byEra.forest[0].open, opening: !!__app.chests.opening }), cid)), 'got', (await G()).n - n1, await evs());
  await run(0.5);
  console.log('prompt after:', await p.evaluate(() => document.getElementById('hPrompt').classList.contains('hidden') ? '(none)' : document.querySelector('#hPrompt span').innerHTML));
  // ---------- 5. the Armor page ----------
  await run(4);
  await key('KeyG'); await run(0.5);
  console.log('G', JSON.stringify(await p.evaluate(() => ({ open: __app.journal.isOpen, tab: __app.journal.tab, items: document.querySelectorAll('#arGrid .arItem').length, worn: document.querySelectorAll('#arWorn .arSlot.on').length, stats: document.getElementById('arStats').textContent.slice(0, 160) }))));
  await snap('40_page');
  await p.click('#arGrid .arItem:nth-child(2)'); await run(0.3);
  console.log('info', JSON.stringify(await p.evaluate(() => document.getElementById('arInfo').textContent.replace(/\s+/g, ' ').slice(0, 300))));
  await snap('41_info');
  // ---------- 6. fusion in the page: 6 Common chests, one worn, one locked ----------
  const ids = await give({ set: 'wanderer', slot: 'chest', rarity: 'common' }, 6);
  await p.evaluate((ids) => { const a = __app; a.gear.equip(ids[0]); a.gear.lock(ids[5]); a.journal.armory.render(); }, ids);
  await p.evaluate((ids) => { const R = __app.journal.armory; R.startFuse(ids[1]); for (const id of [ids[2], ids[3], ids[4], ids[5], ids[0]]) R.toggle(id); }, ids);
  await run(0.3);
  console.log('fuse panel', JSON.stringify(await p.evaluate(() => { const I = document.getElementById('arInfo'); return { picks: __app.journal.armory.picks.length, warn: (I.querySelector('.fzWarn') || {}).textContent, go: (I.querySelector('#fzGo') || {}).textContent, msg: (I.querySelector('#fzMsg') || {}).textContent, out: (I.querySelector('.fzOut') || {}).textContent }; })), await evs());
  await snap('50_fuse_warn');
  await p.click('#fzGo'); await run(0.2);
  console.log('first click:', await p.evaluate(() => document.getElementById('fzGo').textContent));
  await snap('51_fuse_sure');
  const before = await p.evaluate(() => __app.prog.armor.length);
  await p.click('#fzGo'); await run(0.4); await snap('52_fusing'); await sleep(1100); await run(0.6);
  console.log('fused', JSON.stringify(await p.evaluate(([ids, before]) => { const S = __app.prog, gone = ids.slice(0, 5).filter(id => S.armor.some(q => q.id === id)).length, chest = S.armor.find(q => q.id === S.equip.chest); return { n: S.armor.length, change: S.armor.length - before, leftOfInputs: gone, lockedKept: S.armor.some(q => q.id === ids[5]), worn: chest && chest.rarity + ' ' + chest.set, lines: chest && chest.lines }; }, [ids, before])), await evs());
  await snap('53_fused');
  // the rest of the ladder through the rules: 4 Uncommon, 3 Rare, 2 Epic
  const ladder = await p.evaluate(async () => { const A = await import('/games/time-tree/js/game/armor.js'), S = __app.prog, out = [];
    let cur = 'uncommon', ids = [];
    while (A.FUSE[cur]) { ids = []; for (let i = 0; i < A.FUSE[cur]; i++) ids.push(A.give(S, A.rollPiece(S, { set: 'storm', slot: 'legs', rarity: cur })).id);
      const n = S.armor.length, plan = A.fusePlan(S, ids.slice(0, -1), 7), q = __app.gear.fuse(ids, 7); out.push(`${A.FUSE[cur]} ${cur} -> ${q && q.rarity} (short: ${plan.why}; ${n} -> ${S.armor.length})`); cur = q.rarity; }
    const leg = S.armor.filter(q => q.rarity === 'legendary').pop(); out.push('legendary again: ' + A.fusePlan(S, [leg.id], 1).why);
    return out; });
  console.log('ladder', JSON.stringify(ladder));
  await p.evaluate(() => __app.journal.armory.render()); await run(0.2); await snap('54_after_ladder');
  // ---------- 7. the Bag ----------
  await key('KeyI'); await run(0.3);
  console.log('bag', JSON.stringify(await p.evaluate(() => ({ tab: __app.journal.tab, slots: [...document.querySelectorAll('#jbSide .aSlot')].map(e => e.textContent.trim()), note: document.querySelector('#jbSide .aNote').textContent }))));
  await snap('60_bag');
  await p.click('#jbArmor'); await run(0.2); console.log('bag button opens', await p.evaluate(() => __app.journal.tab));
  await key('Escape'); await run(0.3);
  console.log('closed', await p.evaluate(() => ({ open: __app.journal.isOpen, state: __app.state })));
  // ---------- 8. the set bonuses ----------
  const wearSet = (set, rarity = 'legendary') => p.evaluate(async ([set, rarity]) => { const A = await import('/games/time-tree/js/game/armor.js'), S = __app.prog; for (const slot of A.SLOTS) __app.gear.equip(A.give(S, A.rollPiece(S, { set, slot, rarity })).id); return __app.gear.T.bonus; }, [set, rarity]);
  console.log('thorn', JSON.stringify(await wearSet('thorn')));
  console.log('thorns hit back', JSON.stringify(await p.evaluate(async () => { const { Enemy } = await import('/games/time-tree/js/actors/enemies.js'), a = __app, P = a.player, e = new Enemy(a, 'brute', P.pos.x + 2, P.pos.z, null); a.combat.enemies.push(e); const h0 = e.hp; P.iframes = 0; P.hurt(30, e.pos); const r = { lost: h0 - e.hp }; e.alive = false; return r; })), await evs());
  console.log('guardian', JSON.stringify(await wearSet('guardian')));
  await p.evaluate(() => { __app.gear.shieldT = 19.5; }); await run(0.8);
  console.log('shield', JSON.stringify(await p.evaluate(() => { const a = __app, P = a.player, up = a.gear.shieldUp; P.iframes = 0; const h0 = P.hp, r = P.hurt(40, null); return { up, hurt: r, lost: h0 - P.hp, after: a.gear.shieldUp, mesh: !!(a.gear.shieldMesh && a.gear.shieldMesh.visible) }; })), await evs());
  console.log('firstlight', JSON.stringify(await wearSet('firstlight')));
  console.log('last stand', JSON.stringify(await p.evaluate(() => { const a = __app, P = a.player; a.gear.standUsed = false; P.hp = 5; P.iframes = 0; P.hurt(90, null); const one = { hp: P.hp, mode: P.mode }; P.iframes = 0; P.hurt(90, null); return { one, two: { hp: P.hp, mode: P.mode } }; })), await evs());
  await run(3.5);
  console.log('after KO', JSON.stringify(await p.evaluate(() => ({ mode: __app.player.mode, hp: Math.round(__app.player.hp) + '/' + __app.player.maxHp }))));
  console.log('windwalker', JSON.stringify(await wearSet('windwalker')), JSON.stringify(await p.evaluate(() => ({ jumps: __app.player.extraJumps, glide: __app.player.glideK }))));
  await run(0.5);
  const jl = [];
  for (let i = 0; i < 4; i++) { await key('Space'); await run(0.22); jl.push(await p.evaluate(() => __app.player.mode + ':' + __app.player.jumps)); }
  console.log('three jumps, then the leaf', JSON.stringify(jl));
  await run(2);
  for (const set of ['runner', 'storm', 'wanderer', 'glimmer']) console.log(set, JSON.stringify(await wearSet(set)), JSON.stringify(await p.evaluate(() => { const P = __app.player; return { rideK: P.rideK, spinK: P.spinK, spdK: +P.spdK.toFixed(2), maxSt: P.maxSt }; })));
  // ---------- 9. a job that pays armour ----------
  console.log('lure', JSON.stringify(await p.evaluate(() => { const a = __app, n = a.prog.armor.length; a.quests.start('lure'); a.quests.complete('lure'); return { got: a.prog.armor.length - n, flag: a.prog.flags.armorQ_lure, banner: document.querySelector('#hQB span').textContent }; })), await evs());
  // ---------- 10. the map ----------
  const mk = await p.evaluate(() => __app.journal.markers().filter(m => m.kind === 'chest' || m.kind === 'armor').map(m => m.kind + ':' + m.name));
  console.log('map marks', JSON.stringify(mk));
  // ---------- 11. saved and loaded again ----------
  const keep = await p.evaluate(() => { __app.save(); const S = __app.prog; return { n: S.armor.length, equip: JSON.stringify(S.equip), opened: Object.keys(S.opened) }; });
  await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
  await p.evaluate(() => __app.play()); await hook(); await run(1);
  console.log('reloaded', JSON.stringify(await p.evaluate((keep) => { const a = __app, S = a.prog, K = (a.chests.byEra.forest || []).find(K => keep.opened.includes('chest-' + K.c.id)); return { same: S.armor.length === keep.n && JSON.stringify(S.equip) === keep.equip, meshes: a.player.rig.armorMeshes.length, chestOpen: K && K.open, hp: Math.round(a.player.hp) + '/' + a.player.maxHp }; }, keep)));
  // ---------- 12. Neon City and the Sky Isles ----------
  for (const era of ['city', 'sky']) {
    await p.evaluate(async (era) => { const a = __app; a.switchEra(await a.buildEra(era)); }, era);
    await run(1);
    const c = await p.evaluate(() => { const a = __app, L = a.chests.byEra[a.era.id] || []; return { era: a.era.id, n: L.length, list: L.map(K => K.c.id + '@' + K.s.x.toFixed(0) + ',' + K.s.y.toFixed(1) + ',' + K.s.z.toFixed(0)), k: +a.player.armorK.toFixed(3) }; });
    console.log(era, 'chests', JSON.stringify(c));
    await p.evaluate(() => { const a = __app, L = a.chests.byEra[a.era.id], K = L[L.length - 1], f = [Math.sin(K.s.face), Math.cos(K.s.face)]; a.player.place(K.s.x + f[0] * 1.8, K.s.z + f[1] * 1.8, K.s.face + Math.PI); a.player.pos.y = Math.max(a.player.pos.y, K.s.y); a.cam.snap(a.player.pos, a.player.yaw + Math.PI); });
    await run(1.2); await snap('70_' + era + '_chest');
  }
  console.log('errors:', JSON.stringify(errs().slice(0, 6)));
  await close();
})().catch(async e => { console.log('FAILED', e.stack || e.message); await close(); process.exit(1); });
