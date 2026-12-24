// Every island of the Sky Isles, stage by stage of the story: can Sprig (no armor, 100 stamina) get there, and home again?
//   node --import loader nodechk/skyflood.mjs <root> [stamina he may use = 88] [v]
const root = process.argv[2], USE = +(process.argv[3] || 88), VERB = process.argv.includes('v');
const T = await import('file://' + root + '/games/time-tree/js/world/sky_terrain.js');
const SPD = 9.5, COST = +(process.env.COST || 2.6), isl = T.ISLANDS, by = Object.fromEntries(isl.map(I => [I.id, I]));
const ringOf = (I, f) => { const L = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = T.rimAt(I, a) * f; const x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r; L.push([x, z, T.height(x, z)]); } return L; };
const R97 = {}, R85 = {}; for (const I of isl) { R97[I.id] = ringOf(I, 0.97); R85[I.id] = ringOf(I, 0.85); }
// the best landing on B from the air at (x, z, y): metres of height to spare where the ground of B begins
function land(x, z, y, B, st, fall) {
  let best = null; const SEC = st / COST;
  for (let k = -3; k <= 3; k++) {
    const a = Math.atan2(B.z - z, B.x - x), tx = B.x - Math.sin(a) * B.r * k * 0.2, tz = B.z + Math.cos(a) * B.r * k * 0.2, D = Math.hypot(tx - x, tz - z), ux = (tx - x) / D, uz = (tz - z) / D;
    let d0 = Math.max(0, D - B.rmax - 4);
    for (let d = d0; d < D + 2; d += 1.5) { const t = d / SPD; if (t > SEC) break; const X = x + ux * d, Z = z + uz * d, h = T.islandAt(X, Z); if (!h || h.I !== B || h.u > 0.985) continue; const m = y - fall * t - T.height(X, Z); if (!best || m > best.m) best = { m, d, st: t * COST, x: X, z: Z }; if (m < 0) break; }
  }
  return best;
}
export function edges(fall = 2.4) {
  const E = []; const add = (a, b, how, o) => E.push({ a, b, how, ...o });
  for (const b of T.BRIDGES) { add(b[4], b[5], 'bridge', { m: 99 }); add(b[5], b[4], 'bridge', { m: 99 }); }
  // rising air: from which island can it be entered, and where does it lead?
  T.UPDRAFTS.forEach((U, i) => {
    const [ux, uz, r, top] = U, from = [];
    for (const A of isl) { let best = null; for (const [x, z, y] of R97[A.id]) { const d = Math.max(0, Math.hypot(x - ux, z - uz) - r * 0.8), yy = y + 3 - d / SPD * fall; if (yy > T.height(ux, uz) + 2 && yy < top - 50 && (!best || d < best.d)) best = { d, st: d / SPD * COST, y: yy }; } if (Math.hypot(A.x - ux, A.z - uz) < A.r * 0.9 && T.islandAt(ux, uz)) best = { d: 0, st: 0, y: T.height(ux, uz) }; if (best && best.st < USE * 0.7) from.push([A.id, best]); }
    for (const [a, s] of from) { const rise = Math.max(0, top - 12 - s.y) / 11 * 0.6; for (const B of isl) { if (B.id === a) continue; const g = land(ux, uz, top - 12, B, USE - s.st - rise, fall); if (g && g.m > 1) add(a, B.id, 'air' + i, { m: g.m, d: g.d, st: s.st + rise + g.st, i }); } }
  });
  // plain glides, and jumps over a short gap
  for (const A of isl) for (const B of isl) { if (A === B || Math.hypot(A.x - B.x, A.z - B.z) - A.rmax - B.rmax > USE / COST * SPD) continue; let best = null; const D0 = Math.hypot(A.x - B.x, A.z - B.z); for (const L of [R97[A.id], R85[A.id]]) for (const [x, z, y] of L) { if (Math.hypot(x - B.x, z - B.z) > D0) continue; const g = land(x, z, y + 2.9, B, USE, fall); if (g && (!best || g.m > best.m)) best = g; } if (best && best.m > 0.4) add(A.id, B.id, 'glide', { m: best.m, d: best.d, st: best.st }); }
  return E;
}
export function flood(E, open, start = 'heart') { const S = new Map([[start, null]]), q = [start]; while (q.length) { const a = q.shift(); for (const e of E) if (e.a === a && open(e)) { if (!S.has(e.b)) { S.set(e.b, e); q.push(e.b); } } } return S; }
const E = edges(), H = { harpdawn: 'heart', harpsun: 'sunfield', harpglass: 'glimstone', harpstorm: 'aerie', harpgold: 'orchard' };
for (const a in H) { E.push({ a, b: H[a], how: 'wind', harp: a, m: 99 }); E.push({ a: H[a], b: a, how: 'wind', harp: a, m: 99 }); }
const CHOKE = T.CHOKED || { 1: 'harpdawn' }, STORMY = T.STORMY || [];
const STAGES = [['0 the first visit', [], ['aerie', 'harpdawn']], ['1 the Dawn Harp sings', ['harpdawn'], ['windstep', 'temple', 'aerie']], ['2 songs in the dark', ['harpdawn'], ['hollows', 'rookery', 'harpsun', 'harpglass', 'harpgold']], ['3 four harps sing', ['harpdawn', 'harpsun', 'harpglass', 'harpgold'], ['storm', 'harpstorm']], ['4 all five', Object.keys(H), ['storm', 'harpstorm']]];
let bad = 0;
for (const [name, harps, need] of STAGES) {
  const calm = harps.length >= 4, open = e => (e.how !== 'wind' || harps.includes(e.harp)) && !(e.i !== undefined && (T.STAIR.includes(e.i) || (CHOKE[e.i] && !harps.includes(CHOKE[e.i])) || (STORMY.includes(e.i) && !calm))) && !((e.b === 'storm') && !calm);
  const S = flood(E, open), way = id => { const L = []; let k = id; while (S.get(k)) { const e = S.get(k); L.unshift(`${e.how}${e.m < 99 ? ' (+' + e.m.toFixed(0) + ' m, ' + e.st.toFixed(0) + ' st)' : ''} > ${e.b}`); k = e.a; } return L.join(', '); };
  console.log('== ' + name + ': ' + S.size + ' islands'); for (const n of need) { const ok = S.has(n); if (!ok) bad++; console.log((ok ? '   ' : 'BAD') + ' ' + n.padEnd(10) + (ok ? way(n) : 'cannot be reached')); }
  const stuck = [...S.keys()].filter(id => !flood(E, open, id).has('heart')); if (stuck.length) console.log('    no way home from: ' + stuck.join(' '));
  if (VERB) console.log('    not reached: ' + isl.filter(I => !S.has(I.id)).map(I => I.id).join(' '));
}
// the dome of the temple
{ const X = by.temple.x, Z = by.temple.z + 10, floor = T.height(X, Z), dome = 352.5 + 11.6 + 8.6; for (const [i, U] of T.UPDRAFTS.entries()) { const d = Math.hypot(U[0] - 225, U[1] + 640); if (d < 330) console.log(`dome: from air ${i} (top ${U[3]}) ${d.toFixed(0)} m: arrives at ${(U[3] - 12 - (d - 6) / SPD * 2.4).toFixed(0)}, the dome is at ${dome.toFixed(0)}, stamina ${((d - 6) / SPD * COST).toFixed(0)}`); } console.log('temple ground', floor.toFixed(1)); }
console.log(bad ? bad + ' BAD' : 'all reached');
