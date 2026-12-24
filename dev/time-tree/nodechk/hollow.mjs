// natural dry hollows near the east road: how much lower than the ground 12 and 20 m round it, away from water and roads
const [root, box] = process.argv.slice(2); const T = await import('file://' + root + '/games/time-tree/js/world/forest_terrain.js'); const [x0, x1, z0, z1] = box.split(',').map(Number), out = [];
for (let x = x0; x <= x1; x += 6) for (let z = z0; z <= z1; z += 6) {
  const h = T.height(x, z), rv = T.RIVER.near(x, z); if (rv && rv.d < 60) continue; if (h < 9.5) continue; if (T.ROADS.some(R => { const n = R.near(x, z); return n && n.d < 20; })) continue;
  let lo = 0, s12 = 0, s22 = 0, m = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, a12 = T.height(x + Math.cos(a) * 12, z + Math.sin(a) * 12) - h, a22 = T.height(x + Math.cos(a) * 22, z + Math.sin(a) * 22) - h; s12 += a12; s22 += a22; if (a22 > 1.5) lo++; m = Math.min(m, a22); }
  out.push({ x, z, h, a: s12 / 16, b: s22 / 16, lo, m });
}
out.sort((p, q) => (q.lo * 0.4 + q.b) - (p.lo * 0.4 + p.b)); const seen = []; for (const p of out) { if (seen.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 40)) continue; seen.push(p); if (seen.length > 24) break; console.log(p.x, p.z, 'y', p.h.toFixed(1), 'mean +12m', p.a.toFixed(1), '+22m', p.b.toFixed(1), 'sides up', p.lo + '/16', 'lowest way out', p.m.toFixed(1)); }
