// Neon City's machines and relays: the camps and where they stand, each kind of robot fighting Sprig (its
// warning, its attack, whether it lands), the Kade Labs relay's guards and Gloom crystals, plugging in a
// Viridian Cell (the film), the district healing, the Heartlines' power, finding a cell, the map's relay
// markers, travelling to a lit relay and resting there, and the health rule shared by the three ages.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 900, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 140, maxHp: 140, level: 2, xp: 0, amber: 200, items: { dew: 3, cell: 1 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, vesperCell: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t20')) { sessionStorage.setItem('t20', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'csys_' + name + '.png' }); console.log('shot', name); };
  const look = async (name, cx, cy, cz, tx, ty, tz) => {
    await p.evaluate(([cx, cy, cz, tx, ty, tz]) => { __app.look(cx, cy, cz, tx, ty, tz); }, [cx, cy, cz, tx, ty, tz]);
    for (let i = 0; i < 8; i++) { await ticks(p, 4, true); await sleep(60); }
    await snap(name);
  };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const place = (x, z, tx, tz) => p.evaluate(([x, z, tx, tz]) => { const P = __app.player; P.place(x, z, Math.atan2(tx - x, tz - z)); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, tx, tz]);
  await p.evaluate(() => { __app.play(); __app.setTime(13, true); });
  await settle(6); await sleep(1200); await settle(4);
  const sys = await p.evaluate(() => {
    const a = __app, E = a.era, R = a.restore;
    return {
      era: E.id, maxHp: a.player.maxHp, hp: a.player.hp,
      relays: Object.values(E.relays).map(r => `${r.id}@${r.x.toFixed(0)},${r.z.toFixed(0)} gy${r.gy.toFixed(1)} sealed${R.sealed(r.id) ? 1 : 0}`),
      camps: a.spawner.camps.map(c => `${c.id}@${c.x.toFixed(0)},${c.z.toFixed(0)}`),
      cells: R.cells.map(c => { const p = c.pos, fl = E.camFloor(p.x, p.y + 0.5, p.z); return `${c.id}@${p.x.toFixed(0)},${p.y.toFixed(1)},${p.z.toFixed(0)} floor${fl.toFixed(1)} solid${E.solidAt(p.x, p.y + 1.2, p.z) ? 1 : 0}`; }),
      shrines: Object.keys(E.shrines), stat: E.healStat()
    };
  });
  console.log('systems', JSON.stringify(sys, null, 1));
  const R0 = await p.evaluate(() => { const r = __app.era.relays.relaylabs; return { x: r.x, z: r.z, gy: r.gy, face: r.face }; });
  // ---------- the relays as they stand, dead ----------
  if (has('look')) {
    for (const id of ['relaylabs', 'relaybay', 'relaylow', 'relayheights']) {
      const r = await p.evaluate(id => { const r = __app.era.relays[id]; return { x: r.x, z: r.z, gy: r.gy, face: r.face }; }, id);
      const fx = Math.sin(r.face), fz = Math.cos(r.face);
      await place(r.x + fx * 40, r.z + fz * 40, r.x, r.z); await settle(3);
      await look('01_' + id, r.x + fx * 13 + fz * 5, r.gy + 4.5, r.z + fz * 13 - fx * 5, r.x, r.gy + 5, r.z);
    }
  }
  // ---------- the robots: each kind fights Sprig a while ----------
  if (has('fight')) {
    const CAMPS = { drone: 'city-labs-a', hound: 'city-park-a', holo: 'city-bay-a', sentinel: 'city-arena-a' };
    for (const kind in CAMPS) {
      const c = await p.evaluate(id => { const c = __app.spawner.camps.find(c => c.id === id); return { x: c.x, z: c.z }; }, CAMPS[kind]);
      await place(c.x + 14, c.z + 6, c.x, c.z);
      await p.evaluate(() => { const P = __app.player; P.maxHp = 99999; P.hp = 99999; });
      await settle(2);
      const seen = {}; let hurt = 0, shot = false, last = 99999;
      for (let i = 0; i < 70; i++) {
        await ticks(p, 6);
        const s = await p.evaluate(k => { const a = __app, P = a.player; const L = a.combat.enemies.filter(e => e.kind === k && e.alive); return { st: L.map(e => e.state), hp: P.hp, at: L.length ? [L[0].pos.x, L[0].pos.y, L[0].pos.z] : null, n: a.combat.enemies.length }; }, kind);
        for (const x of s.st) seen[x] = (seen[x] || 0) + 1;
        if (s.hp < last) { hurt += last - s.hp; } last = s.hp;
        await p.evaluate(() => { const P = __app.player; P.hp = 99999; });
        last = 99999;
        if (!shot && s.st.includes('windup') && s.at) {
          shot = true; const P = await p.evaluate(() => { const P = __app.player.pos; return [P.x, P.y, P.z]; });
          const mx = (P[0] + s.at[0]) / 2, mz = (P[2] + s.at[2]) / 2, dx = s.at[0] - P[0], dz = s.at[2] - P[2], L = Math.hypot(dx, dz) || 1;
          await p.evaluate(([cx, cy, cz, tx, ty, tz]) => __app.look(cx, cy, cz, tx, ty, tz), [mx - dz / L * 9, P[1] + 3.5, mz + dx / L * 9, mx, P[1] + 1, mz]);
          await ticks(p, 2, true); await snap('02_' + kind + '_windup');
          await p.evaluate(() => { __app.state = 'play'; __app.cam.snap(__app.player.pos, __app.player.yaw + Math.PI); });
        }
      }
      console.log(kind, 'states', JSON.stringify(seen), 'damage to Sprig', hurt.toFixed(0));
      await p.evaluate(() => { for (const e of __app.combat.enemies) e.hit(9999, null, {}); });
      for (let i = 0; i < 8; i++) { await ticks(p, 30); await sleep(20); }
    }
    await p.evaluate(() => { const P = __app.player; P.maxHp = 140; P.hp = 140; });
  }
  // ---------- the Kade Labs relay: its guards, the crystals crack, plug in a cell ----------
  {
    const fx = Math.sin(R0.face), fz = Math.cos(R0.face);
    await place(R0.x + fx * 16, R0.z + fz * 16, R0.x, R0.z); await settle(4);
    const camp = await p.evaluate(() => { const a = __app, c = a.spawner.camps.find(c => c.id === 'city-labs-a'); return { on: c.on, alive: c.alive.filter(e => e.alive).length, cleared: c.cleared, sealed: a.restore.sealed('relaylabs'), prompt: a.restore.promptFor(a.restore.shrines.relaylabs).html }; });
    console.log('labs camp', JSON.stringify(camp));
    await look('03_labs_guarded', R0.x + fx * 12 + fz * 6, R0.gy + 5, R0.z + fz * 12 - fx * 6, R0.x, R0.gy + 3, R0.z);
    await p.evaluate(() => { __app.state = 'play'; for (const e of __app.combat.enemies) e.hit(9999, null, {}); });
    for (let i = 0; i < 10; i++) { await ticks(p, 30); await sleep(30); }
    await sleep(900); await settle(3);
    console.log('after camp', JSON.stringify(await p.evaluate(() => { const a = __app; return { cleared: a.prog.cleared, sealed: a.restore.sealed('relaylabs'), shards: !!a.restore.shrines.relaylabs.shards, prompt: a.restore.promptFor(a.restore.shrines.relaylabs).html }; })));
    await place(R0.x + fx * 3.2, R0.z + fz * 3.2, R0.x, R0.z); await settle(2);
    console.log('prompt at relay', await p.evaluate(() => document.getElementById('hPrompt').textContent));
    await key('KeyE');
    const shots = { 60: '04_cine_hold', 100: '05_cine_socket', 200: '06_cine_rings', 300: '07_cine_flare', 420: '08_cine_beam', 470: '09_cine_banner' };
    for (let t = 0; t < 560; t += 10) {
      await ticks(p, 10, !!shots[t + 10]);
      if (shots[t + 10]) await snap(shots[t + 10]);
      const s = await p.evaluate(() => __app.state); if (s === 'play' && t > 60) { console.log('cine ended at', t + 10, 'ticks'); break; }
    }
    for (let i = 0; i < 12; i++) { await ticks(p, 30); await sleep(30); }
    const after = await p.evaluate(() => { const a = __app, E = a.era; return { relays: a.prog.relays, healed: E.isHealed('labs'), corr: E.corrAt(E.relays.relaylabs.x, E.relays.relaylabs.z).toFixed(2), corrFar: E.corrAt(790, -650).toFixed(2), power: E.tree.heartline.power, maxHp: a.player.maxHp, hp: a.player.hp, cells: a.prog.items.cell || 0, cp: a.prog.checkpoint && a.prog.checkpoint.name, stat: E.healStat(), state: a.state }; });
    console.log('after plug', JSON.stringify(after));
    await look('10_labs_lit', R0.x + fx * 14 + fz * 6, R0.gy + 5, R0.z + fz * 14 - fx * 6, R0.x, R0.gy + 5, R0.z);
    await p.evaluate(() => __app.setTime(22, true)); await settle(3);
    await look('11_labs_lit_night', R0.x + fx * 60 + fz * 30, R0.gy + 30, R0.z + fz * 60 - fx * 30, R0.x, R0.gy + 40, R0.z);
    await look('12_city_night_beams', -40 + 300, 260, -60 + 420, R0.x, 60, R0.z);
    await p.evaluate(() => __app.setTime(13, true)); await settle(2);
    await p.evaluate(() => { __app.state = 'play'; });
  }
  // ---------- finding a cell ----------
  {
    const c = await p.evaluate(() => { const c = __app.restore.cells.find(c => c.id === 'cell-pier'); return c ? [c.pos.x, c.pos.y, c.pos.z] : null; });
    if (c) {
      await place(c[0] + 6, c[2] + 6, c[0], c[2]); await settle(3);
      await look('13_cell_pier', c[0] + 4, c[1] + 2.5, c[2] + 4, c[0], c[1] + 1.2, c[2]);
      await p.evaluate(() => { __app.state = 'play'; });
      await place(c[0] + 0.5, c[2] + 0.5, c[0], c[2]);
      for (let i = 0; i < 6; i++) { await ticks(p, 20); await sleep(20); }
      console.log('after pier cell', JSON.stringify(await p.evaluate(() => ({ cells: __app.prog.items.cell || 0, opened: Object.keys(__app.prog.opened), left: __app.restore.cells.map(c => c.id) }))));
    } else console.log('no pier cell');
  }
  // ---------- the map, travel, rest ----------
  {
    const marks = await p.evaluate(() => { __app.journal.open('map'); const m = __app.journal.markers().filter(m => /relay|camp/.test(m.kind)); return m.map(m => m.kind + ':' + m.name + (m.travel ? ' (travel)' : '')); });
    console.log('map marks', JSON.stringify(marks));
    await ticks(p, 4, true); await snap('14_map');
    await p.evaluate(() => __app.journal.close && __app.journal.close());
    await settle(2);
    await place(150, 880, 160, 880); await settle(3);
    const ok = await p.evaluate(() => __app.travel('relaylabs'));
    for (let i = 0; i < 12; i++) { await ticks(p, 20); await sleep(30); }
    console.log('travel', ok, JSON.stringify(await p.evaluate(() => { const P = __app.player.pos, r = __app.era.relays.relaylabs; return { d: Math.hypot(P.x - r.x, P.z - r.z).toFixed(1), y: P.y.toFixed(1), gy: r.gy.toFixed(1), state: __app.state }; })));
    await place(R0.x + Math.sin(R0.face) * 3.2, R0.z + Math.cos(R0.face) * 3.2, R0.x, R0.z); await settle(2);
    console.log('prompt at lit relay', await p.evaluate(() => document.getElementById('hPrompt').textContent));
    await key('KeyE'); await settle(2);
    console.log('after rest', JSON.stringify(await p.evaluate(() => ({ cp: __app.prog.checkpoint, hp: __app.player.hp, maxHp: __app.player.maxHp }))));
  }
  // ---------- a save, a reload: the relay stays lit ----------
  {
    await p.evaluate(() => __app.save());
    const S = await p.evaluate(() => JSON.parse(localStorage.getItem('tt_save_v1')));
    console.log('saved', JSON.stringify({ relays: S.relays, cells: S.items.cell, opened: S.opened, maxHp: S.maxHp }));
  }
  console.log('errors:', JSON.stringify(errs()));
  await close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
