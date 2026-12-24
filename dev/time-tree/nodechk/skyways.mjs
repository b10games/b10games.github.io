// Which islands can be reached in the Sky Isles without wings, and with how much to spare? (real heights, real glide)
//   node --import loader nodechk/skyways.mjs <root> [max stamina = 100] [plume = 0]
const root = process.argv[2], ST = +(process.argv[3] || 100), PLUME = +(process.argv[4] || 0);
const T = await import('file://' + root + '/games/time-tree/js/world/sky_terrain.js');
const SPD = 9.5, FALL = 2.4 * (PLUME ? 0.7 : 1), JUMP = 3.0, SEC = ST / 3.5;
const EFF = PLUME ? 9 : 12, isl = T.ISLANDS, by = Object.fromEntries(isl.map(I => [I.id, I]));
// glide in a straight line from (x, z, y) to somewhere: how high is Sprig over the ground when the island's edge is passed (best landing spot)
function glide(x, z, y, B, extra = 0) {
  let best = { m: -1e9 };
  for (let k = -4; k <= 4; k++) { // aim a little beside the middle too
    const a = Math.atan2(B.z - z, B.x - x), px = -Math.sin(a), pz = Math.cos(a), tx = B.x + px * B.r * k * 0.18, tz = B.z + pz * B.r * k * 0.18, D = Math.hypot(tx - x, tz - z), ux = (tx - x) / D, uz = (tz - z) / D;
    for (let d = 2; d < D + 4; d += 1.5) {
      const X = x + ux * d, Z = z + uz * d, t = d / SPD; if (t > SEC) break; const Y = y - FALL * t, h = T.islandAt(X, Z);
      if (h && h.I === B && h.u < 0.985) { const g = T.height(X, Z); const m = Y - g; if (m > best.m) best = { m, d, t, x: X, z: Z }; if (m < -1) break; }
    }
  }
  return best;
}
const nodes = new Map(), q = []; const add = (id, how, m) => { const o = nodes.get(id); if (o) { if (m > o.m) { o.m = m; o.how = how; } return; } nodes.set(id, { how, m }); q.push(id); };
add('heart', 'start', 99);
const pts = I => { const L = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = T.rimAt(I, a) * 0.96; L.push([I.x + Math.cos(a) * r, I.z + Math.sin(a) * r]); } return L; };
while (q.length) {
  const id = q.shift();
  if (id.startsWith('draft')) { const U = T.UPDRAFTS[+id.slice(5)]; for (const B of isl) { const g = glide(U[0], U[1], U[3] - EFF, B); if (g.m > 0.6) add(B.id, `glide from ${id} (${g.d.toFixed(0)} m, ${g.t.toFixed(0)} s)`, g.m); } continue; }
  const A = by[id]; if (!A) continue;
  for (const b of T.BRIDGES) { if (b[4] === id) add(b[5], 'bridge from ' + id, 99); if (b[5] === id) add(b[4], 'bridge from ' + id, 99); }
  const R = pts(A);
  for (let i = 0; i < T.UPDRAFTS.length; i++) { if (i >= 9 && !PLUME) continue; const U = T.UPDRAFTS[i]; let d = 1e9; for (const p of R) d = Math.min(d, Math.hypot(p[0] - U[0], p[1] - U[1])); if (Math.hypot(U[0] - A.x, U[1] - A.z) < A.r * 0.9) d = 0; const h = T.islandAt(U[0], U[1]); if (d < SEC * SPD * 0.7 && T.height(R[0][0], R[0][1]) - d / SPD * FALL > 10) add('draft' + i, `${d.toFixed(0)} m from ${id}`, 99); }
  for (const B of isl) { if (B === A || Math.hypot(B.x - A.x, B.z - A.z) - A.rmax - B.rmax > SEC * SPD) continue; let best = { m: -1e9 }; for (const p of R) { if (Math.hypot(p[0] - B.x, p[1] - B.z) > Math.hypot(A.x - B.x, A.z - B.z)) continue; const g = glide(p[0], p[1], T.height(p[0], p[1]) + JUMP, B); if (g.m > best.m) { best = g; best.p = p; } } if (best.m > 0.6) add(B.id, `glide from ${id} (${best.d.toFixed(0)} m)`, best.m); }
}
const L = [...nodes].filter(([k]) => !k.startsWith('stone')); for (const [k, v] of L) console.log(k.padEnd(12), v.m >= 99 ? '' : (v.m.toFixed(1) + ' m to spare').padEnd(18), v.how);
console.log('NOT reached:', isl.filter(I => !nodes.has(I.id)).map(I => I.id).join(' ') || 'none');
// can one get back to Heartspring from everywhere?
if (T.CRYSTALS) console.log(T.CRYSTALS);
