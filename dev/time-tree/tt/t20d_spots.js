// Why each relay zone's nearest avenue crossings were turned down, and where a tighter search would put it.
const { open, ticks, close, OUT } = require('./lib.js');
(async () => {
  const SAVE = { v: 1, created: Date.now(), playTime: 900, era: 'city', pos: null, yaw: 0, time: 13, hp: 140, maxHp: 140, level: 2, xp: 0, amber: 200, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
    healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 } }, track: null,
    flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null };
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t20d')) { sessionStorage.setItem('t20d', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  await p.evaluate(() => __app.play());
  await ticks(p, 30);
  const out = await p.evaluate(async () => {
    const T = await import('/games/time-tree/js/world/city_terrain.js');
    const E = __app.era, Z = { low: [-1150, -60, 340], yards: [-760, -820, 280], labs: [790, -650, 230], bay: [935, 585, 190], station: [1400, 600, 170], heights: [120, -1180, 230], arena: [-905, 255, 120], park: [-700, 700, 210] };
    const why = (x, z, r, flat = 0.5) => {
      const gy = T.height(x, z);
      if (T.waterAt(x, z) > gy - 0.5) return 'water'; if (T.coastE(x, z) > 0.97) return 'coast';
      for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7]]) { const h = T.height(x + ox, z + oz); if (Math.abs(h - gy) > flat) return 'slope ' + (h - gy).toFixed(1); if (T.waterAt(x + ox, z + oz) > h - 0.3) return 'wet edge'; }
      const L = [];
      for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const c of E.cols.near(x + ox, z + oz, L)) if (c.y1 > gy + 0.4 && c.y0 < gy + 12 && E.cols.over(c, x, z, r)) return 'col ' + (c.t || c.type || '') + ' y' + c.y0.toFixed(1) + '-' + c.y1.toFixed(1) + ' ' + Object.keys(c).filter(k => c[k] === true).join(',') + (c.hx ? ' box ' + c.hx.toFixed(1) + 'x' + c.hz.toFixed(1) : ' r' + (c.r || 0).toFixed(1));
      if (E.flora) { const F = E.flora.collidersNear(x, z, []); for (let q = 0; q < F.length; q += 5) if (Math.hypot(F[q] - x, F[q + 1] - z) < r * 0.75 + F[q + 2]) return 'tree'; }
      return 'OK';
    };
    const res = {};
    for (const k in Z) {
      const [zx, zz, zr] = Z[k], c = [];
      for (let kx = -18; kx <= 18; kx++) for (let kz = -18; kz <= 18; kz++) { if (kx % 3 || kz % 3) continue; const x = T.GX0 + kx * T.GRID, z = T.GZ0 + kz * T.GRID, d = Math.hypot(x - zx, z - zz); if (d < zr * 1.1) c.push([Math.round(d), x, z, why(x, z, 9)]); }
      c.sort((a, b) => a[0] - b[0]);
      const R = E.relays[Object.keys(E.relays).find(id => E.relays[id].info.zone === k)];
      res[k] = { now: R ? [Math.round(R.x), Math.round(R.z), Math.round(Math.hypot(R.x - zx, R.z - zz))] : null, cands: c.slice(0, 6).map(a => a.join(' ')) };
    }
    return res;
  });
  for (const k in out) console.log(k, 'now', JSON.stringify(out[k].now), '\n   ' + out[k].cands.join('\n   '));
  console.log('errors:', JSON.stringify(errs()));
  await close();
})();
