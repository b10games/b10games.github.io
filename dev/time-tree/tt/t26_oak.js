// Threads of Time: Orin's acorn and the Firstday Oak. Before: the Cradle in Year 0, the Cradle Stones in the
// forest and the city (no oak, no trunk to bump into, the loft's chest not there), Orin's talk and the acorn, the
// bag, the planting film (runes one by one, the sapling, the day flying past, the title), the sapling and Orin
// asking; the forest: the oak, the reveal film, walking in between the roots, climbing the shelf fungus to the
// Acorn Loft (real jumps), the chest up there, the carved stone; Orin told; the city: the oak in Rootwood Park, its
// reveal, the rail and its gate, the plaque; the quest's end and reward, the journal (Threads of Time, the map),
// save and reload.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DONE = (step) => ({ step, done: true, t: 1 });
// The test runs in three parts, each from its own save, so they can run side by side:
//   A: the sky (the Cradle, Orin, the planting film)  B: the forest (the oak, the climb)  C: the city (and reload)
const ARG = process.argv[2] || 'A', PART = ARG[0], LATE = ARG[1] === '2';   // (B2: the forest again, from the loft on)
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'sky', pos: null, yaw: 0, time: 10.5,
  hp: 150, maxHp: 150, level: 5, xp: 0, amber: 400, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: DONE(2), door: DONE(9), sprout: DONE(3), silent: DONE(4), light: { step: 3, done: false, t: 2 } }, track: 'light',
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, glimbond: 1, gloamhorn: 1, lioCrystal: 1, metOrin: 1, metVela: 1 },
  found: {}, talked: {}, opened: { 'aria-temple': 1 }, seen: '', pin: null
};
const has = (k) => !(LATE && (k === 'climb' || k === 'film'));
if (PART === 'B') Object.assign(SAVE, { era: 'forest', items: { dew: 3, acorn: 1 }, quests: Object.assign(SAVE.quests, { acorn: { step: 1, done: false, t: 3 } }) });
if (PART === 'C') { Object.assign(SAVE, { era: 'city', items: { dew: 3, acorn: 1 }, quests: Object.assign(SAVE.quests, { acorn: { step: 3, done: false, t: 3 } }) }); Object.assign(SAVE.flags, { oakSeenForest: 1, orinOakAsked: 1, orinOakTold: 1 }); }
const EVS = ['acornGive', 'plantStart', 'seedPlant', 'cradleRune', 'oakGrow', 'timeLapse', 'threadTied', 'oakReveal', 'questDone', 'chestOpen'];
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t26')) { sessionStorage.setItem('t26', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(30); } };
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(5); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'oak_' + name + '.png', timeout: 150000 }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const hold = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  const hook = () => p.evaluate((names) => { window.__ev = []; for (const n of names) __app.bus.on(n, (e) => __ev.push(n + (e && e.i !== undefined ? e.i : ''))); }, EVS);
  const evs = async () => p.evaluate(() => { const o = __ev.join(' '); __ev.length = 0; return o; });
  const prompt = () => p.evaluate(() => { const e = document.getElementById('hPrompt'); return e.classList.contains('hidden') ? '(none)' : e.textContent; });
  const toast = () => p.evaluate(() => { const t = document.querySelector('#hToasts .toast:last-child'); return t ? t.textContent.slice(0, 110) : '(none)'; });
  const banner = () => p.evaluate(() => { const e = document.getElementById('hQB'); return [e.className, e.querySelector('small').textContent, e.querySelector('b').textContent, e.querySelector('span').textContent].join(' | '); });
  const st = () => p.evaluate(() => { const a = __app, q = a.quests, s = q.state('acorn'), F = a.prog.flags;
    return { era: a.era.id, state: a.state, acorn: s, step: s !== -1 && s !== 'done' ? q.stepId('acorn') : '-', item: a.prog.items.acorn || 0, flags: ['oakPlanted', 'oakSeenForest', 'oakSeenCity', 'orinOakAsked', 'orinOakTold'].filter(f => F[f]).join(','), amber: a.prog.amber }; });
  const site = (id) => p.evaluate((id) => { const s = __app.threads.sites[id]; if (!s) return null;
    const on = (L) => L.filter(c => !c.off).length + '/' + L.length;
    return { planted: s.planted, gy: +s.gy.toFixed(2), before: s.before.visible, after: s.after.visible, colsBefore: on(s.colsBefore), colsAfter: on(s.colsAfter), sapling: s.sapling ? s.sapling.visible : '-', loft: s.loft ? [+s.loft.x.toFixed(1), +s.loft.y.toFixed(2), +s.loft.z.toFixed(1)] : null, read: s.readables().map(t => t.id).join(',') }; }, id);
  const place = (x, z, yaw, y) => p.evaluate(([x, z, yaw, y]) => { const P = __app.player; P.place(x, z, yaw, y ?? undefined); __app.cam.yaw = yaw + Math.PI; __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, yaw, y]);
  const where = () => p.evaluate(() => { const P = __app.player.pos; return [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2), __app.player.ground]; });
  const through = async (pick = []) => {
    const log = [];
    for (let i = 0; i < 40; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing, ch: (d.choices || []).length }; });
      if (!s.on) break; log.push(s.id);
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      if (s.ch) { const k = pick.length ? pick.shift() : 0; await p.evaluate(k => __app.dialogue.pick(k), k); await ticks(p, 4); continue; }
      await key('KeyE'); await ticks(p, 4);
    }
    return log.join(' > ');
  };
  const textOf = () => p.evaluate(() => __app.dialogue.plain || '');
  const goEra = async (id) => { await p.evaluate(async (id) => { const A = __app; const E = await A.buildEra(id); A.switchEra(E); }, id); await settle(4); };
  const filmTo = async (t, max = 30) => { for (let i = 0; i < max * 6; i++) { const r = await p.evaluate(() => __app.director ? __app.director.t : -1); if (r < 0 || r >= t) return r; await ticks(p, 10); } return -2; };
  const filmEnd = async () => { for (let i = 0; i < 400; i++) { const on = await p.evaluate(() => !!__app.director); if (!on) return i; await ticks(p, 10); await sleep(2); } return -1; };
  const near = () => p.evaluate(() => { const t = __app.threads.near(__app.player); return t ? (t.kind + ':' + (t.who ? t.who.id : '')) : null; });
  await p.evaluate(() => { __app.play(); __app.setTime(10.5, true); }); await settle(4);
  await hook();

  if (PART === 'A') {
  // ---------- Year 0, before: the Cradle waits ----------
  const sky = await site('sky');
  console.log('sky site', JSON.stringify(sky), JSON.stringify(await st()));
  const C = await p.evaluate(() => { const s = __app.threads.sites.sky; return { x: s.centre.x, y: s.centre.y, z: s.centre.z, door: s.door }; });
  const outC = (d, da = 0) => [C.x + Math.cos(C.door + da) * d, C.z + Math.sin(C.door + da) * d];
  { const [x, z] = outC(2.2); await place(x, z, Math.atan2(C.x - x, C.z - z)); await settle(2); }
  console.log('at the Cradle (no acorn):', await near(), '|', await prompt());
  await key('KeyE'); await ticks(p, 20); console.log('look:', (await textOf()).slice(0, 90)); console.log('  lines:', await through());
  { const [x, z] = outC(13, 0.15); await place(x, z, Math.atan2(C.x - x, C.z - z)); await settle(3); await p.evaluate(() => __app.setTime(10.5, true)); await snap('sky_cradle_before'); }

  // ---------- Orin and the acorn ----------
  await p.evaluate(() => { const v = __app.town.find('orin'); if (v) { const P = __app.player; P.place(v.pos.x + 2, v.pos.z, -Math.PI / 2, v.pos.y); } });
  await settle(2);
  const tk = await p.evaluate(() => { const v = __app.town.find('orin'); if (!v) return 'no orin'; __app.dialogue.open(v); return __app.dialogue.id; });
  console.log('Orin opens with', tk);
  console.log('  lines:', await through([0]));
  console.log('  after:', JSON.stringify(await st()), '| banner:', await banner(), '| toast:', await toast(), '| ev:', await evs());
  console.log('  Orin again:', await p.evaluate(() => { const v = __app.town.find('orin'); __app.dialogue.open(v); return __app.dialogue.id; })); await through();
  // the bag
  await p.evaluate(() => { __app.journal.open('bag'); }); await ticks(p, 4);
  await p.evaluate(() => { const b = document.querySelector('#jbGrid .bItem[data-k="acorn"]') || document.querySelector('.bItem[data-k="acorn"]'); if (b) b.click(); }); await ticks(p, 3);
  console.log('  bag:', await p.evaluate(() => { const i = document.getElementById('jbInfo'); return i ? i.textContent.replace(/\s+/g, ' ').slice(0, 120) : '(no info)'; }));
  await snap('bag_acorn');
  await p.evaluate(() => { __app.journal.open('quests'); }); await ticks(p, 4);
  console.log('  quest log:', await p.evaluate(() => [...document.querySelectorAll('#jqList h4')].map(h => h.textContent).join(' / ') + ' | ' + [...document.querySelectorAll('#jqList .qItem.thread b')].map(b => b.textContent).join(',')));
  await p.evaluate(() => { const b = document.querySelector('#jqList .qItem.thread'); if (b) b.click(); }); await ticks(p, 3);
  console.log('  detail:', await p.evaluate(() => document.getElementById('jqDetail').textContent.replace(/\s+/g, ' ').slice(0, 260)));
  await snap('quests_thread');
  await p.evaluate(() => __app.journal.close()); await ticks(p, 4);

  // ---------- the planting ----------
  { const [x, z] = outC(2.4, -0.2); await place(x, z, Math.atan2(C.x - x, C.z - z)); await settle(2); }
  await p.evaluate(() => __app.setTime(9.5, true)); await ticks(p, 2);
  console.log('at the Cradle (with the acorn):', await near(), '|', await prompt());
  await key('KeyE'); await ticks(p, 6);
  console.log('film on:', await p.evaluate(() => !!__app.director), '| state', (await st()).state);
  await filmTo(1.9); await snap('plant_1_hands');
  await filmTo(3.9); await snap('plant_2_runes');
  await filmTo(6.0); await snap('plant_3_sapling');
  await filmTo(8.4); await snap('plant_4_day');
  await filmTo(9.9); await snap('plant_5_title');
  console.log('  title:', await p.evaluate(() => document.getElementById('titlecard').textContent.replace(/\s+/g, ' ')));
  await filmEnd(); await settle(3);
  console.log('after planting:', JSON.stringify(await st()), '| ev:', await evs(), '| toast:', await toast());
  console.log('  sky site', JSON.stringify(await site('sky')), '| prompt:', await prompt());
  { const [x, z] = outC(7, 0.25); await place(x, z, Math.atan2(C.x - x, C.z - z)); await settle(3); await snap('sky_sapling'); }
  console.log('  Orin:', await p.evaluate(() => { const v = __app.town.find('orin'); __app.dialogue.open(v); return __app.dialogue.id; }), await through());
  console.log('  flags', JSON.stringify(await st()));

  await p.evaluate(() => { __app.prog.flags.oakSeenForest = 1; });
  await p.evaluate(() => { const v = __app.town.find('orin'); const P = __app.player; P.place(v.pos.x + 2, v.pos.z, -Math.PI / 2, v.pos.y); });
  console.log('Orin (seen it):', await p.evaluate(() => { const v = __app.town.find('orin'); __app.dialogue.open(v); return __app.dialogue.id; }), await through([0, 0]), JSON.stringify(await st()));
  console.log('  Orin after:', await p.evaluate(() => { const v = __app.town.find('orin'); __app.dialogue.open(v); return __app.dialogue.id; })); await through();
  }
  if (PART === 'B') {
  {
    const f0 = await site('forest'); console.log('forest before', JSON.stringify(f0));
    const FO = await p.evaluate(() => { const s = __app.threads.sites.forest; return { x: s.x, z: s.z, door: s.door }; });
    // nothing to bump into in the middle (no trunk), and the stones to look at
    await place(FO.x + 1, FO.z + 1, 0); await settle(3);
    console.log('  standing where the trunk would be:', JSON.stringify(await where()), '|', await near(), '|', await prompt());
    const ch = await p.evaluate(() => { const K = __app.chests.byEra.forest.find(K => K.c.oak); return K ? { hidden: K.hidden, vis: K.g.visible, colOff: K.col.off, y: +K.s.y.toFixed(1) } : 'missing'; });
    console.log('  loft chest (not grown yet):', JSON.stringify(ch));
    await key('KeyE'); await ticks(p, 20); console.log('  stones:', (await textOf()).slice(0, 80)); await through();
    await place(FO.x + Math.cos(FO.door) * 16, FO.z + Math.sin(FO.door) * 16, Math.atan2(-Math.cos(FO.door), -Math.sin(FO.door))); await settle(4); await snap('forest_stones');
    console.log('  map marks:', JSON.stringify(await p.evaluate(() => { __app.explore.mark(__app.player.pos.x, __app.player.pos.z, 60); return __app.threads.mapMarks(); })));
  }
  // (the acorn goes in, in Year 0: what the planting film does when it ends)
  await p.evaluate(() => { __app.threads.planted0(); }); await settle(3);
  // ---------- the forest: the oak ----------
  const f1 = await site('forest'); console.log('forest after', JSON.stringify(f1));
  const FO = await p.evaluate(() => { const s = __app.threads.sites.forest, O = s.oakParts; return { x: s.x, z: s.z, gy: s.gy, door: s.door, tris: s.after.children.reduce((n, m) => n + (m.geometry ? (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 : 0), 0) | 0, shelves: O.cyls.filter(c => c[5]).map(c => ({ x: +(s.x + c[0]).toFixed(2), z: +(s.z + c[1]).toFixed(2), r: +c[2].toFixed(2), top: +(s.gy + c[4]).toFixed(2) })) }; });
  console.log('  oak triangles', FO.tris, '| shelves', FO.shelves.length, FO.shelves.slice(0, 3).map(s => s.top).join(','), '... loft', JSON.stringify(FO.shelves[FO.shelves.length - 1]));
  const gaps = []; for (let i = 1; i < FO.shelves.length; i++) { const a = FO.shelves[i - 1], b = FO.shelves[i]; gaps.push([+(b.top - a.top).toFixed(2), +(Math.hypot(b.x - a.x, b.z - a.z) - a.r - b.r).toFixed(2)]); }
  console.log('  steps (rise, gap):', JSON.stringify(gaps));
  const ch1 = await p.evaluate(() => { const K = __app.chests.byEra.forest.find(K => K.c.oak); return { hidden: K.hidden, vis: K.g.visible, colOff: K.col.off, x: +K.s.x.toFixed(1), y: +K.s.y.toFixed(2), z: +K.s.z.toFixed(1) }; });
  console.log('  loft chest:', JSON.stringify(ch1));
  // the reveal film: walk up to it
  const dx = Math.cos(FO.door), dz = Math.sin(FO.door);
  await place(FO.x + dx * 78, FO.z + dz * 78, Math.atan2(-dx, -dz)); await p.evaluate(() => __app.setTime(16.5, true)); await settle(3);
  console.log('  film on at 78 m:', await p.evaluate(() => !!__app.director));
  if (has('film')) { await filmTo(2.4); await snap('reveal_1_roots'); await filmTo(5.4); await snap('reveal_2_crown'); }
  await filmEnd(); await settle(3);
  console.log('  after the film', JSON.stringify(await st()), '| banner:', await banner(), '| ev:', await evs());
  await snap('reveal_3_back');
  // the way in between the roots: walk straight in along the door
  await place(FO.x + dx * 30, FO.z + dz * 30, Math.atan2(-dx, -dz)); await settle(2);
  await hold('KeyW', true); await run(3.5); await hold('KeyW', false); await settle(2);
  const w0 = await where(); console.log('  walked in:', JSON.stringify(w0), 'from the axis', +Math.hypot(w0[0] - FO.x, w0[2] - FO.z).toFixed(2));
  // climbing: from the ground in front of the first shelf, then shelf by shelf (real jumps, a double jump at the top)
  const jumpTo = async (T) => {
    await p.evaluate(([x, z]) => { const P = __app.player, yaw = Math.atan2(x - P.pos.x, z - P.pos.z); P.yaw = yaw; __app.cam.yaw = yaw + Math.PI; }, [T.x, T.z]);
    await hold('KeyW', true); await key('Space'); let second = false, wOff = false;
    for (let i = 0; i < 90; i++) {
      await ticks(p, 2);
      const s = await p.evaluate(([x, z]) => { const P = __app.player; const S = __app.threads.sites.forest, c = __app.cam.cam.position, A = S.oakParts.at(c.y - S.gy), dd = Math.hypot(c.x - S.x - A[0], c.z - S.z - A[1]) - A[2]; window.__camClear = Math.min(window.__camClear ?? 9, dd); return { vy: P.vel.y, g: P.ground, d: Math.hypot(P.pos.x - x, P.pos.z - z), y: P.pos.y }; }, [T.x, T.z]);
      if (!second && s.vy < 2.5 && !s.g) { second = true; await key('Space'); }
      if (!wOff && s.d < Math.max(0.5, T.r * 0.45)) { wOff = true; await hold('KeyW', false); }
      if (s.g && i > 6) break;
    }
    await hold('KeyW', false); await ticks(p, 20);
    const w = await where();
    return { ok: w[3] && Math.abs(w[1] - T.top) < 0.35, y: w[1], top: T.top, d: +Math.hypot(w[0] - T.x, w[2] - T.z).toFixed(2) };
  };
  if (has('climb')) {
    const S0 = FO.shelves[0], ax = S0.x - FO.x, az = S0.z - FO.z, al = Math.hypot(ax, az);
    await place(S0.x + ax / al * 3.2, S0.z + az / al * 3.2, 0); await settle(2);
    const res = [];
    for (let i = 0; i < FO.shelves.length; i++) {
      let r = await jumpTo(FO.shelves[i]);
      if (!r.ok) { r = await jumpTo(FO.shelves[i]); r.retry = 1; }
      res.push((r.ok ? 'ok' : 'MISS') + (r.retry ? '*' : '') + '@' + r.y.toFixed(1));
      if (!r.ok) { console.log('  climb stopped at', i, JSON.stringify(r), JSON.stringify(await where())); break; }
      if (i === 6) await snap('climb_mid');
    }
    console.log('  climb:', res.join(' '), '| closest the camera came to the bark:', await p.evaluate(() => +(window.__camClear ?? 0).toFixed(2)), 'm');
  } else { const L = FO.shelves[FO.shelves.length - 1]; await place(L.x, L.z, 0, L.top); await settle(2); }
  await settle(4);
  console.log('  on the loft', JSON.stringify(await st()), '| prompt:', await prompt());
  await snap('loft');
  await p.evaluate(() => { const S = __app.threads.sites.forest, L = S.loft, a = L.a; const P = __app.player; P.place(S.x + Math.cos(a) * 22, S.z + Math.sin(a) * 22, Math.atan2(-Math.cos(a), -Math.sin(a))); __app.cam.yaw = P.yaw + Math.PI; __app.cam.pitch = -0.55; __app.cam.snap(P.pos, P.yaw + Math.PI); }); await settle(2); await snap('loft_below'); await p.evaluate(() => { __app.cam.pitch = 0.2; });
  // the chest up there
  const ch2 = await p.evaluate(() => { const K = __app.chests.byEra.forest.find(K => K.c.oak), P = __app.player, f = K.s.face; P.place(K.s.x + Math.sin(f) * 1.6, K.s.z + Math.cos(f) * 1.6, f + Math.PI, K.s.y); __app.cam.yaw = f; __app.cam.snap(P.pos, P.yaw + Math.PI); return 'ok'; });
  await settle(2); console.log('  at the chest:', await prompt());
  await key('KeyE'); await run(3.2); await settle(2);
  console.log('  chest:', await p.evaluate(() => !!__app.prog.opened['chest-f-oak']), '| ev:', await evs(), '| toast:', await toast());
  await snap('loft_chest');
  // the carved stone at the oak's foot
  const SA = await p.evaluate(() => { const t = __app.threads.sites.forest.things.after[0]; return { x: t.at.x, y: t.at.y, z: t.at.z, px: t.pos.x, pz: t.pos.z }; });
  await place(SA.x, SA.z, Math.atan2(SA.px - SA.x, SA.pz - SA.z)); await settle(2);
  console.log('  the stone:', await near(), '|', await prompt());
  await key('KeyE'); await ticks(p, 20); const t0 = await textOf(); console.log('  says:', t0.slice(0, 120)); await through();

  await p.evaluate(() => { __app.prog.flags.orinOakTold = 1; });
  await place(SA.x, SA.z, Math.atan2(SA.px - SA.x, SA.pz - SA.z)); await settle(2);
  await key('KeyE'); await ticks(p, 20); console.log('  the stone now:', (await textOf()).slice(0, 120)); await through();
  // the map
  await p.evaluate(() => { __app.explore.mark(__app.player.pos.x, __app.player.pos.z, 120); __app.journal.open('map'); }); await run(1.5);
  for (let i = 0; i < 60; i++) { const busy = await p.evaluate(() => !document.getElementById('jmBusy').classList.contains('hidden')); if (!busy) break; await ticks(p, 10); await sleep(200); }
  console.log('  map marks:', JSON.stringify(await p.evaluate(() => __app.journal.markers().filter(m => m.kind === 'oak' || m.kind === 'cradle').map(m => [m.kind, m.name, m.sub]))), '| crowns:', await p.evaluate(() => __app.journal.info.crowns.length));
  await p.evaluate(([x, z]) => { const J = __app.journal; J.view.cx = x; J.view.cz = z; J.view.zoom = J.minZoom() * 5; J.dirty = true; }, [FO.x, FO.z]); await ticks(p, 3);
  await snap('map_oak');
  await p.evaluate(() => __app.journal.close()); await ticks(p, 4);

  }
  if (PART === 'C') {
  {
    const c0 = await site('city'); console.log('city before', JSON.stringify(c0));
    const CO = await p.evaluate(() => { const s = __app.threads.sites.city; return { x: s.x, z: s.z, door: s.door, gy: s.gy }; });
    await place(CO.x + Math.cos(CO.door) * 14, CO.z + Math.sin(CO.door) * 14, Math.atan2(-Math.cos(CO.door), -Math.sin(CO.door))); await settle(4);
    await p.evaluate(() => __app.setTime(20.5, true)); await snap('city_stones');
  }
  // (the acorn goes in, in Year 0: what the planting film does when it ends)
  await p.evaluate(() => { __app.threads.planted0(); }); await settle(3);
  const c1 = await site('city'); console.log('city after', JSON.stringify(c1));
  const CO = await p.evaluate(() => { const s = __app.threads.sites.city; return { x: s.x, z: s.z, door: s.door }; });
  const cx = Math.cos(CO.door), cz = Math.sin(CO.door);
  await p.evaluate(() => __app.setTime(20.8, true));
  await place(CO.x + cx * 80, CO.z + cz * 80, Math.atan2(-cx, -cz)); await settle(3);
  console.log('  film on:', await p.evaluate(() => !!__app.director));
  await filmTo(2.4); await snap('city_reveal_1');
  await filmTo(5.4); await snap('city_reveal_2');
  await filmEnd(); await settle(3);
  console.log('  after', JSON.stringify(await st()), '| banner:', await banner(), '| ev:', await evs());
  console.log('  reward armor:', await p.evaluate(() => JSON.stringify(__app.prog.armor.slice(-2).map(a => [a.set, a.slot, a.rarity]))));
  // the rail: blocked everywhere but the gate
  const rail = async (da) => { await place(CO.x + Math.cos(CO.door + da) * 44, CO.z + Math.sin(CO.door + da) * 44, Math.atan2(-Math.cos(CO.door + da), -Math.sin(CO.door + da))); await settle(1); await hold('KeyW', true); await run(1.8); await hold('KeyW', false); await settle(1); const w = await where(); return +Math.hypot(w[0] - CO.x, w[2] - CO.z).toFixed(1); };
  console.log('  rail: walking in at the gate ends', await rail(0), 'm from the trunk; at the side', await rail(1.4), 'm (rail at 38)');
  // the plaque
  const PL = await p.evaluate(() => { const t = __app.threads.sites.city.things.after[0]; return { x: t.at.x, z: t.at.z, px: t.pos.x, pz: t.pos.z }; });
  await place(PL.x, PL.z, Math.atan2(PL.px - PL.x, PL.pz - PL.z)); await settle(2);
  console.log('  plaque:', await near(), '|', await prompt());
  await key('KeyE'); await ticks(p, 20); console.log('  reads:', await through());
  await place(CO.x + cx * 46, CO.z + cz * 46 + 6, Math.atan2(-cx, -cz - 0.1)); await settle(4); await snap('city_oak_night');
  await p.evaluate(() => __app.setTime(13, true)); await settle(3); await snap('city_oak_day');
  // performance: drawing near the oak
  const ms = await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 12; i++) __app.tick(1 / 60, true); return (performance.now() - t) / 12; });
  console.log('  ms per drawn frame by the city oak (software GPU):', ms.toFixed(1));

  await p.evaluate(() => __app.save()); await ticks(p, 2);
  await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 }); await settle(4);
  console.log('reloaded', JSON.stringify(await st()));
  console.log('  site here', JSON.stringify(await site(await p.evaluate(() => __app.era.id))));
  }
  console.log('errors:', JSON.stringify(errs()));
  await close();
})().catch(async e => { console.log('FAILED', e); await close(); process.exit(1); });
