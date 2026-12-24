// The people of Neon City: who is where at midday and at night, nobody stuck, the main road with Vesper
// (her cell, the drones, the plug, Byte joining), Byte following and giving hints, the five jobs (Rook, Pixel's
// drone on a roof, Sable's vision, Dex's patrol, Marrow's stones), Juno's noodle bar, all eight relays and
// AEGIS waking, and the save loaded again.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 900, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 140, maxHp: 140, level: 2, xp: 0, amber: 200, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, metOrin: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t21')) { sessionStorage.setItem('t21', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'cpeo_' + name + '.png' }); console.log('shot', name); };
  const look = async (name, cx, cy, cz, tx, ty, tz) => {
    await p.evaluate(([cx, cy, cz, tx, ty, tz]) => { __app.look(cx, cy, cz, tx, ty, tz); }, [cx, cy, cz, tx, ty, tz]);
    for (let i = 0; i < 8; i++) { await ticks(p, 4, true); await sleep(60); }
    await snap(name);
    await p.evaluate(() => { __app.state = 'play'; });
  };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const place = (x, z, tx, tz, y) => p.evaluate(([x, z, tx, tz, y]) => { const P = __app.player; P.place(x, z, Math.atan2(tx - x, tz - z), y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, tx, tz, y]);
  const st = () => p.evaluate(() => { const a = __app; return { q: Object.fromEntries(Object.entries(a.prog.quests).filter(([k, v]) => !v.done).map(([k, v]) => [k, a.quests.stepId(k)])), done: Object.keys(a.prog.quests).filter(k => a.prog.quests[k].done).join(','), amber: a.prog.amber, items: a.prog.items, track: a.quests.tracked() }; });
  const hour = async (h) => { await p.evaluate(h => __app.setTime(h, true), h); await settle(2); };
  // make sure someone is where their day says (not still walking there)
  const ready = (id) => p.evaluate(id => {
    const v = __app.town.find(id); if (!v) return 'none';
    if (v.inside || (v.path && v.path.length)) { const g = v.goal; v.inside = false; v.goInside = false; v.path = null; if (g) v.place(g.x, g.z, g.ry ?? v.yaw); v.arrive(); }
    return `${v.pos.x.toFixed(1)},${v.pos.y.toFixed(1)},${v.pos.z.toFixed(1)} ${v.act}`;
  }, id);
  const goTalk = async (id) => {
    const r = await ready(id);
    // stand in front of them (a little further back if a counter or a table is in the way) until E would talk to them
    let prompt = '';
    for (const dist of [1.8, 2.4, 3.0]) {
      await p.evaluate(([id, dist]) => { const v = __app.town.find(id), P = __app.player; const a = v.faceYaw ?? v.yaw; const x = v.pos.x + Math.sin(a) * dist, z = v.pos.z + Math.cos(a) * dist; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [id, dist]);
      await settle(2);
      const ok = await p.evaluate((id) => { const P = __app.player, t = __app.town.talkTarget(P.pos, P.yaw); return !!t && t.id === id; }, id);
      prompt = await p.evaluate(() => document.getElementById('hPrompt').textContent);
      if (ok) break;
    }
    await key('KeyE'); await ticks(p, 30);
    return r + ' | ' + prompt;
  };
  const through = async (picks = [], shotAt = {}) => {
    let k = 0; const log = [];
    for (let i = 0; i < 60; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing }; });
      if (!s.on) break; log.push(s.id);
      if (shotAt[s.id]) { for (let j = 0; j < 30; j++) await ticks(p, 4, j > 26); await snap(shotAt[s.id]); delete shotAt[s.id]; }
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      const n = await p.evaluate(() => __app.dialogue.choices ? __app.dialogue.choices.length : 0);
      if (n) { const c = k < picks.length ? picks[k] : n; k++; await key('Digit' + c); } else await key('KeyE');
      await ticks(p, 4);
    }
    return log.join(' > ');
  };
  const lineText = () => p.evaluate(() => { const b = document.querySelector('#dlgText, .dlg-text, #dialogue .text'); return b ? b.textContent : ''; });
  await p.evaluate(() => { __app.play(); __app.setTime(13, true); window.__ev = []; for (const n of ['byteChirp', 'byteScan', 'memory', 'pickup', 'buy', 'questStart', 'questDone']) __app.bus.on(n, () => __ev.push(n)); });
  await settle(6); await sleep(1200); await settle(4);
  const evs = async () => { const e = await p.evaluate(() => { const c = {}; for (const n of __ev) c[n] = (c[n] || 0) + 1; __ev.length = 0; return c; }); return JSON.stringify(e); };
  console.log('start', JSON.stringify(await st()));
  // ---------- who is there ----------
  const who = await p.evaluate(() => {
    const a = __app, T = a.town;
    return { towns: T.towns.map(t => t.people.length), people: T.people.length, byte: !!T.byte, things: T.things.things.map(t => `${t.id}@${t.at.x.toFixed(0)},${t.at.y.toFixed(1)},${t.at.z.toFixed(0)}`),
      row: [a.era.row.x, a.era.row.z, a.era.row.stalls.length], yard: [a.era.labYard.door.x.toFixed(0), a.era.labYard.door.z.toFixed(0)],
      nav: T.towns.slice(0, 3).map(t => t.nav.N.length) };
  });
  console.log('people', JSON.stringify(who));
  // walk them all for 40 s at midday, then see who got where
  const where = () => p.evaluate(() => __app.town.towns.slice(0, 3).flatMap(t => t.people.map(v => { const g = v.goal, d = g ? Math.hypot(v.pos.x - g.x, v.pos.z - g.z) : -1; return `${v.id}:${v.inside ? 'IN' : v.act}${v.path && v.path.length ? '~' + v.path.length : ''} d${d.toFixed(1)}`; })).join('  '));
  for (let i = 0; i < 16; i++) { await ticks(p, 150); await sleep(20); }
  console.log('midday (after 40 s):', await where());
  if (has('look')) {
    const R = await p.evaluate(() => { const r = __app.era.row; return [r.x, r.z]; });
    await place(R[0] - 30, R[1] + 2, R[0], R[1]); await settle(3);
    await look('01_row_day', R[0] - 34, 14, R[1] + 3, R[0] + 4, 1.5, R[1]);
    await ready('juno');
    const J = await p.evaluate(() => { const v = __app.town.find('juno'); return [v.pos.x, v.pos.y, v.pos.z, v.faceYaw ?? v.yaw]; });
    await look('02_juno_close', J[0] + Math.sin(J[3]) * 4.5 + 1.5, J[1] + 2.2, J[2] + Math.cos(J[3]) * 4.5, J[0], J[1] + 1.4, J[2]);
    const Y = await p.evaluate(() => { const y = __app.era.labYard; return [y.door.x, y.gy, y.door.z]; });
    await place(Y[0] + 16, Y[2] + 24, Y[0], Y[2]); await settle(3);
    await look('03_labyard', Y[0] + 14, Y[1] + 7, Y[2] + 22, Y[0], Y[1] + 1.5, Y[2] + 4);
    const PL = await p.evaluate(() => { const f = __app.town.find('quill'); return [f.pos.x, f.pos.y, f.pos.z]; });
    await place(PL[0] + 12, PL[2] + 12, PL[0], PL[2]); await settle(3);
    await look('04_plaza_quill', PL[0] + 9, PL[1] + 5, PL[2] + 9, PL[0], PL[1] + 1.2, PL[2]);
    await hour(21);
    for (let i = 0; i < 10; i++) { await ticks(p, 150); await sleep(20); }
    console.log('night (after 25 s):', await where());
    await place(R[0] - 30, R[1] - 2, R[0], R[1]); await settle(3);
    await look('05_row_night', R[0] - 34, 12, R[1] - 3, R[0] + 6, 1.5, R[1]);
    await look('06_row_night_low', R[0] - 14, 2.6, R[1] + 1.5, R[0] + 10, 2.0, R[1]);
    await hour(13);
  }
  // ---------- the main road: Vesper ----------
  if (has('vesper')) {
    console.log('vesper:', await goTalk('vesper'));
    console.log('  lines', await through([1], { ves_5: '07_dialogue_vesper' }));
    console.log('  after', JSON.stringify(await st()), 'cell', await p.evaluate(() => __app.prog.items.cell), 'flag', await p.evaluate(() => __app.prog.flags.vesperCell));
    // the drones at the relay
    const R0 = await p.evaluate(() => { const r = __app.era.relays.relaylabs; return { x: r.x, z: r.z, gy: r.gy, face: r.face }; });
    const fx = Math.sin(R0.face), fz = Math.cos(R0.face);
    await place(R0.x + fx * 16, R0.z + fz * 16, R0.x, R0.z); await settle(4);
    await p.evaluate(() => { for (const e of __app.combat.enemies) e.hit(9999, null, {}); });
    for (let i = 0; i < 10; i++) { await ticks(p, 30); await sleep(30); }
    await sleep(900); await settle(3);
    console.log('  drones gone', JSON.stringify(await st()));
    await place(R0.x + fx * 3.2, R0.z + fz * 3.2, R0.x, R0.z); await settle(2);
    console.log('  prompt at relay:', await p.evaluate(() => document.getElementById('hPrompt').textContent));
    await key('KeyE');
    for (let t = 0; t < 600; t += 10) { await ticks(p, 10); const s = await p.evaluate(() => __app.state); if (s === 'play' && t > 60) { console.log('  film ended at', t + 10, 'ticks'); break; } }
    for (let i = 0; i < 12; i++) { await ticks(p, 30); await sleep(30); }
    console.log('  plugged', JSON.stringify(await st()), 'screen power', await p.evaluate(() => __app.era.labYard.screen.power));
    console.log('vesper again:', await goTalk('vesper'));
    console.log('  lines', await through());
    await sleep(3200); await settle(3);
    console.log('  after', JSON.stringify(await st()), 'byteJoined', await p.evaluate(() => __app.prog.flags.byteJoined), await evs());
    // Byte follows: walk 40 m off down the street and back
    const B0 = await p.evaluate(() => { const b = __app.town.byte, P = __app.player.pos; return `${b.mode} d${Math.hypot(b.pos.x - P.x, b.pos.z - P.z).toFixed(1)}`; });
    const path = await p.evaluate(() => { const P = __app.player.pos; return [P.x, P.z]; });
    for (let k = 1; k <= 8; k++) { await place(path[0] + k * 5, path[1] + k * 1.5, path[0] + k * 5 + 5, path[1] + k * 1.5); await ticks(p, 30); }
    await ticks(p, 120);
    const B1 = await p.evaluate(() => { const b = __app.town.byte, P = __app.player.pos; return `${b.mode} d${Math.hypot(b.pos.x - P.x, b.pos.z - P.z).toFixed(1)} y${(b.pos.y - P.y).toFixed(1)}`; });
    console.log('  byte before/after walking 40 m:', B0, '/', B1);
    const BP = await p.evaluate(() => { const P = __app.player; return [P.pos.x, P.pos.y, P.pos.z, P.yaw]; });
    await look('08_byte_follow', BP[0] - Math.sin(BP[3]) * 5 + 2, BP[1] + 2.4, BP[2] - Math.cos(BP[3]) * 5, BP[0], BP[1] + 1.2, BP[2]);
    // a hint from Byte
    await ticks(p, 2); console.log('  prompt next to Byte:', JSON.stringify(await p.evaluate(() => document.getElementById('hPrompt').textContent)), 'B button', await p.evaluate(() => document.getElementById('hB').className));
    await key('KeyB'); await ticks(p, 40);
    console.log('  byte says:', await p.evaluate(() => { const d = __app.dialogue; return d.on ? d.id + ' ' + (document.querySelector('#dlg .dtext') || {}).textContent : 'no dialogue'; }));
    await through();
    console.log('  events', await evs());
  }
  // ---------- the jobs ----------
  if (has('jobs')) {
    // Rook
    console.log('rook:', await goTalk('rook')); console.log('  lines', await through([1, 1]));
    await p.evaluate(() => { __app.prog.items.scrap = 5; }); await settle(2);
    console.log('  with 5 plates', JSON.stringify((await st()).q));
    console.log('rook again:', await goTalk('rook')); console.log('  lines', await through());
    console.log('  after', JSON.stringify(await st()), 'board', await p.evaluate(() => __app.prog.flags.rookBoard));
    // Sable
    await hour(14);
    console.log('sable:', await goTalk('sable')); console.log('  lines', await through([1]));
    await p.evaluate(() => { __app.prog.items.holoshard = 3; }); await settle(2);
    console.log('sable again:', await goTalk('sable')); console.log('  lines', await through([1], { sable_v3: '09_sable_vision' }));
    console.log('  after', JSON.stringify(await st()), 'vision', await p.evaluate(() => __app.prog.flags.sableVision));
    // Pixel and Zippy
    await hour(12);
    console.log('pixel:', await goTalk('pixel')); console.log('  lines', await through([1]));
    const Z = await p.evaluate(() => { const t = __app.town.find('zippy'); return t ? [t.at.x, t.at.y, t.at.z, t.mesh.visible] : null; });
    console.log('  zippy at', JSON.stringify(Z), 'quest marker', JSON.stringify(await p.evaluate(() => __app.quests.target())));
    if (Z) {
      await place(Z[0] - 1.5, Z[2] - 0.5, Z[0], Z[2], Z[1]); await settle(3);
      console.log('  standing at', await p.evaluate(() => { const P = __app.player.pos; return P.y.toFixed(1) + ' (roof ' + __app.town.find('zippy').at.y.toFixed(1) + ')'; }), 'prompt:', await p.evaluate(() => document.getElementById('hPrompt').textContent));
      await look('10_zippy', Z[0] + 3, Z[1] + 2.2, Z[2] + 3, Z[0], Z[1] + 0.2, Z[2]);
      await place(Z[0] - 1.5, Z[2] - 0.5, Z[0], Z[2], Z[1]); await settle(2);
      await key('KeyE'); await ticks(p, 30); console.log('  lines', await through());
      console.log('  after', JSON.stringify((await st()).q), 'zippy shown', await p.evaluate(() => __app.town.find('zippy').mesh.visible));
      console.log('pixel again:', await goTalk('pixel')); console.log('  lines', await through());
    }
    // Dex
    console.log('dex:', await goTalk('dex')); console.log('  lines', await through([1]));
    const gangs = await p.evaluate(() => ['city-rail', 'city-scrap', 'city-glitch'].map(id => { const c = __app.spawner.camps.find(c => c.id === id); return `${id}@${c.x.toFixed(0)},${c.z.toFixed(0)}`; }));
    console.log('  gangs', gangs.join(' '), 'marker', JSON.stringify(await p.evaluate(() => __app.quests.target())));
    for (const id of ['city-rail', 'city-scrap', 'city-glitch']) {
      const c = await p.evaluate(id => { const c = __app.spawner.camps.find(c => c.id === id); return [c.x, c.z]; }, id);
      await place(c[0] + 14, c[1] + 6, c[0], c[1]); await settle(4);
      const n = await p.evaluate(() => { let n = 0; for (const e of __app.combat.enemies) if (e.alive) { e.hit(9999, null, {}); n++; } return n; });
      for (let i = 0; i < 8; i++) { await ticks(p, 30); await sleep(20); }
      console.log('  ', id, 'beat', n, JSON.stringify((await st()).q.patrol));
    }
    console.log('dex again:', await goTalk('dex')); console.log('  lines', await through());
    // Marrow and the stones
    console.log('marrow:', await goTalk('marrow')); console.log('  lines', await through([2, 1]));
    for (const id of ['stone-well', 'stone-mill', 'stone-bridge']) {
      const s = await p.evaluate(id => { const t = __app.town.find(id); return [t.at.x, t.at.y, t.at.z]; }, id);
      await place(s[0] + 1.6, s[2] + 0.4, s[0], s[2]); await settle(3);
      const pr = await p.evaluate(() => document.getElementById('hPrompt').textContent);
      if (id === 'stone-mill') await look('11_stone', s[0] + 3.2, s[1] + 1.8, s[2] + 2.4, s[0], s[1] + 0.7, s[2]);
      await place(s[0] + 1.6, s[2] + 0.4, s[0], s[2]); await settle(2);
      await key('KeyE'); await ticks(p, 30);
      console.log('  ', id, `@${s.map(v => v.toFixed(0))}`, 'prompt:', pr, '| lines', await through());
    }
    console.log('  stones', JSON.stringify((await st()).q), await evs());
    console.log('marrow again:', await goTalk('marrow')); console.log('  lines', await through());
    console.log('  after', JSON.stringify(await st()), 'page', await p.evaluate(() => __app.prog.flags.marrowPage));
    // Juno's noodle bar: buy a bowl, sell parts
    await p.evaluate(() => { __app.prog.items.circuit = 3; __app.prog.items.scrap = 2; });
    const a0 = await p.evaluate(() => __app.prog.amber);
    console.log('juno:', await goTalk('juno')); console.log('  lines', await through([1, 3, 4]));
    console.log('  amber', a0, '->', await p.evaluate(() => __app.prog.amber), 'items', JSON.stringify(await p.evaluate(() => __app.prog.items)), await evs());
  }
  // ---------- all eight relays, then AEGIS wakes ----------
  if (has('light')) {
    const q0 = await p.evaluate(() => __app.quests.state('heartlines'));
    if (q0 === -1) await p.evaluate(() => { const q = __app.quests; for (const id of ['cells']) if (q.state(id) !== 'done') { q.start(id); __app.prog.quests[id].step = 3; q.complete(id); } });
    await sleep(3000); await settle(2);
    await p.evaluate(() => { __app.prog.relays = __app.prog.relays || {}; for (const id of ['relaylabs', 'relaybay', 'relaypark', 'relaystation']) __app.prog.relays[id] = 1; __app.restore.sync(false); });
    await settle(3); console.log('four lit', JSON.stringify((await st()).q), 'marker', JSON.stringify(await p.evaluate(() => __app.quests.target())));
    await p.evaluate(() => { for (const id of ['relayheights', 'relayyards', 'relaylow', 'relayarena']) __app.prog.relays[id] = 1; __app.restore.sync(false); });
    await settle(3); console.log('all lit', JSON.stringify((await st()).q));
    console.log('vesper:', await goTalk('vesper')); console.log('  lines', await through());
    console.log('  after', JSON.stringify(await st()), 'aegis', await p.evaluate(() => __app.prog.flags.aegisAwake));
    console.log('citizen:', await goTalk('cf1')); console.log('  says', await p.evaluate(() => (document.querySelector('#dlg .dtext') || {}).textContent)); await through();
  }
  // ---------- saved and loaded ----------
  if (has('reload')) {
    await p.evaluate(() => __app.save()); await sleep(300);
    await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
    await p.evaluate(() => { __app.play(); __app.setTime(13, true); }); await settle(6); await sleep(1000); await settle(4);
    console.log('reloaded', JSON.stringify(await st()), 'flags', JSON.stringify(await p.evaluate(() => __app.prog.flags)), 'byte', await p.evaluate(() => { const b = __app.town.byte, P = __app.player.pos; return `${b.mode} d${Math.hypot(b.pos.x - P.x, b.pos.z - P.z).toFixed(1)}`; }));
  }
  console.log('errors', JSON.stringify(errs()));
  await close();
  process.exit(errs().length ? 1 : 0);
})().catch(async e => { console.error('FAILED', e); try { await close(); } catch (_) {} process.exit(2); });
