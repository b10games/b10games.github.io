// Neon City: can Sprig really reach each Viridian Cell by walking (or swimming) the last few metres, do the
// three relays with hand-picked places stand inside their districts, does the Sentinel come for Sprig, and a
// close look at the new Scrap Hound.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 900, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 140, maxHp: 140, level: 2, xp: 0, amber: 200, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null
};
(async () => {
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t20c')) { sessionStorage.setItem('t20c', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'cc_' + name + '.png' }); console.log('shot', name); };
  const look = async (name, cx, cy, cz, tx, ty, tz) => {
    await p.evaluate(([cx, cy, cz, tx, ty, tz]) => { __app.look(cx, cy, cz, tx, ty, tz); }, [cx, cy, cz, tx, ty, tz]);
    for (let i = 0; i < 8; i++) { await ticks(p, 4, true); await sleep(60); }
    await snap(name);
  };
  await p.evaluate(() => { __app.play(); __app.setTime(13, true); });
  await settle(6); await sleep(1200); await settle(4);
  // ---------- where the relays stand, against their districts ----------
  const rel = await p.evaluate(() => {
    const E = __app.era, Z = { low: [-1150, -60, 340], yards: [-760, -820, 280], labs: [790, -650, 230], bay: [935, 585, 265], station: [1400, 600, 170], heights: [120, -1180, 230], arena: [-905, 255, 120], park: [-700, 700, 210] };
    return Object.values(E.relays).map(R => { const z = Z[R.info.zone], d = Math.hypot(R.x - z[0], R.z - z[1]); return `${R.id}@${R.x.toFixed(0)},${R.z.toFixed(0)} gy${R.gy.toFixed(1)} ${d.toFixed(0)}/${z[2]} ${d < z[2] ? 'IN' : 'OUT'}`; });
  });
  console.log('relays\n  ' + rel.join('\n  '));
  for (const id of ['relaybay', 'relaystation', 'relayarena']) {
    const R = await p.evaluate(id => { const R = __app.era.relays[id]; return { x: R.x, z: R.z, gy: R.gy, f: R.face }; }, id);
    const fx = Math.sin(R.f), fz = Math.cos(R.f);
    await p.evaluate(([x, z]) => __app.player.place(x, z, 0), [R.x + fx * 30, R.z + fz * 30]); await settle(3);
    await look('01_' + id, R.x + fx * 16 + fz * 8, R.gy + 6, R.z + fz * 16 - fx * 8, R.x, R.gy + 4, R.z);
    await p.evaluate(() => { __app.state = 'play'; for (const e of __app.combat.enemies) e.remove(); __app.combat.enemies = []; });
  }
  // ---------- the cells: walk (or swim) the last stretch to each ----------
  const cells = await p.evaluate(() => {
    const E = __app.era, out = [];
    for (const c of __app.restore.cells) {
      const id = c.def.id, cx = c.pos.x, cy = c.pos.y, cz = c.pos.z;
      let s = null;
      if (id === 'cell-roof' || id === 'cell-station') {
        const L = id === 'cell-station' ? E.station.lift : E.lifts.lifts.filter(l => l !== E.station.lift).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
        s = [L.x + L.push[0] * 3.2, L.z + L.push[1] * 3.2, L.roof];
      } else if (id === 'cell-pier') {
        const p0 = E.bay.pier, a = Math.atan2(cz - p0.z, cx - p0.x) + 0.2, r = Math.hypot(cx - p0.x, cz - p0.z);
        s = [p0.x + Math.cos(a) * r, p0.z + Math.sin(a) * r, p0.y];
      } else if (id === 'cell-pond') { s = [cx + 9, cz, null]; }
      else {
        for (let k = 0; k < 16 && !s; k++) { const a = k / 16 * Math.PI * 2, x = cx + Math.cos(a) * 7, z = cz + Math.sin(a) * 7; if (Math.abs(E.groundAt(x, z) - cy) < 0.7 && E.isSafe(x, z)) s = [x, z, null]; }
      }
      out.push({ id, c: [cx, cy, cz], s });
    }
    return out;
  });
  for (const C of cells) {
    if (!C.s) { console.log(C.id, 'NO START SPOT'); continue; }
    await p.evaluate(([x, z, y, tx, tz]) => { const P = __app.player; P.place(x, z, Math.atan2(tx - x, tz - z), y === null ? undefined : y); P.vel.set(0, 0, 0); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [C.s[0], C.s[1], C.s[2], C.c[0], C.c[2]]);
    await settle(2);
    const before = await p.evaluate(() => __app.prog.items.cell || 0);
    let got = false, t = 0, trail = [];
    await p.evaluate(() => __app.key('KeyW', true));
    for (; t < 60 && !got; t++) {
      // keep steering at the cell (the camera turns with Sprig)
      await p.evaluate(([tx, tz]) => { const P = __app.player; const a = Math.atan2(tx - P.pos.x, tz - P.pos.z); __app.cam.snap(P.pos, a + Math.PI); }, [C.c[0], C.c[2]]);
      await ticks(p, 6);
      const s = await p.evaluate(() => { const P = __app.player.pos; return { n: __app.prog.items.cell || 0, x: P.x, y: P.y, z: P.z, m: __app.player.mode }; });
      if (t % 10 === 0) trail.push(`${s.x.toFixed(1)},${s.y.toFixed(1)},${s.z.toFixed(1)} ${s.m}`);
      if (s.n > before) got = true;
    }
    await p.evaluate(() => __app.key('KeyW', false));
    console.log(C.id, got ? 'COLLECTED after ' + (t * 0.1).toFixed(1) + 's' : 'NOT REACHED', 'cell', C.c.map(v => v.toFixed(1)).join(','), 'start', C.s.map(v => v === null ? '-' : v.toFixed(1)).join(','), got ? '' : '\n    trail ' + trail.join(' | '));
    await settle(2);
  }
  // ---------- the Sentinel at the stadium ----------
  {
    // (the relay shots above sent the guards away, which counts as clearing the camp: wake it again)
    const c = await p.evaluate(() => { const c = __app.spawner.camps.find(c => c.id === 'city-arena-a'); c.cleared = false; c.on = false; c.alive = []; delete __app.prog.cleared[c.id]; return { x: c.x, z: c.z }; });
    await p.evaluate(([x, z]) => { const P = __app.player; P.place(x + 12, z + 4, Math.atan2(-12, -4)); P.maxHp = 99999; P.hp = 99999; __app.cam.snap(P.pos, P.yaw + Math.PI); }, [c.x, c.z]);
    const seen = {}; let shot = false;
    for (let i = 0; i < 50; i++) {
      await ticks(p, 6);
      const s = await p.evaluate(() => { const L = __app.combat.enemies.filter(e => e.kind === 'sentinel' && e.alive); __app.player.hp = 99999; return L.map(e => ({ st: e.state, d: e.dist.toFixed(1), ag: e.aggro, y: e.pos.y.toFixed(1), camp: e.camp && e.camp.id })); });
      for (const e of s) seen[e.st] = (seen[e.st] || 0) + 1;
      if (i === 5 || i === 49) console.log('sentinels', JSON.stringify(s));
      if (!shot && s.some(e => e.st === 'windup')) {
        shot = true;
        const q = await p.evaluate(() => { const e = __app.combat.enemies.find(e => e.kind === 'sentinel' && e.alive), P = __app.player.pos; return [P.x, P.y, P.z, e.pos.x, e.pos.z]; });
        const mx = (q[0] + q[3]) / 2, mz = (q[2] + q[4]) / 2, dx = q[3] - q[0], dz = q[4] - q[2], L = Math.hypot(dx, dz) || 1;
        await p.evaluate(([cx, cy, cz, tx, ty, tz]) => __app.look(cx, cy, cz, tx, ty, tz), [mx - dz / L * 10, q[1] + 4, mz + dx / L * 10, mx, q[1] + 1.5, mz]);
        await ticks(p, 2, true); await snap('02_sentinel_windup');
        await p.evaluate(() => { __app.state = 'play'; });
      }
    }
    console.log('sentinel states', JSON.stringify(seen));
    await p.evaluate(() => { for (const e of __app.combat.enemies) e.hit(9999, null, {}); const P = __app.player; P.maxHp = 140; P.hp = 140; });
    for (let i = 0; i < 8; i++) { await ticks(p, 30); await sleep(20); }
  }
  // ---------- the new Scrap Hound, close up ----------
  {
    const c = await p.evaluate(() => { const c = __app.spawner.camps.find(c => c.id === 'city-park-a'); return { x: c.x, z: c.z }; });
    await p.evaluate(([x, z]) => { const P = __app.player; P.place(x + 40, z, 0); }, [c.x, c.z]);
    await settle(3);
    await p.evaluate(([x, z]) => { const P = __app.player; P.place(x + 9, z + 2, Math.atan2(-9, -2)); P.maxHp = 99999; P.hp = 99999; }, [c.x, c.z]);
    for (let i = 0; i < 30; i++) {
      await ticks(p, 4);
      const h = await p.evaluate(() => { const e = __app.combat.enemies.find(e => e.kind === 'hound' && e.alive); return e ? { st: e.state, x: e.pos.x, y: e.pos.y, z: e.pos.z, yaw: e.yaw } : null; });
      if (h && (h.st === 'windup' || i === 29)) {
        const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
        await p.evaluate(([cx, cy, cz, tx, ty, tz]) => __app.look(cx, cy, cz, tx, ty, tz), [h.x + fx * 2.6 + fz * 1.8, h.y + 1.6, h.z + fz * 2.6 - fx * 1.8, h.x, h.y + 0.9, h.z]);
        await ticks(p, 1, true); await snap('03_hound_close');
        break;
      }
    }
    await p.evaluate(() => { __app.state = 'play'; for (const e of __app.combat.enemies) e.hit(9999, null, {}); const P = __app.player; P.maxHp = 140; P.hp = 140; });
  }
  console.log('errors:', JSON.stringify(errs()));
  await close();
})();
