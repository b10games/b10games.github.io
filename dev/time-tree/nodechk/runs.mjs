// are the rings of the dragon runs in the open air, and is the way between them clear?  node runs.mjs <folder>
const J = process.argv[2] + '/games/time-tree/js/', T = await import(J + 'world/sky_terrain.js'), { ROUTES } = await import(J + 'game/run_routes.js');
const solid = (x, y, z) => { const h = T.islandAt(x, z); return h ? y < T.topOf(h.I, x, z, h.u) && y > T.bottomOf(h.I, h.u) : false; };
// how far a point is from rock (searching outward, up to max)
const clear = (x, y, z, max = 30) => { if (solid(x, y, z)) return 0; for (let r = 2; r <= max; r += 2) for (let i = 0; i < 40; i++) { const f = i / 40, th = Math.acos(1 - 2 * f), ph = i * 2.399963; if (solid(x + Math.sin(th) * Math.cos(ph) * r, y + Math.cos(th) * r, z + Math.sin(th) * Math.sin(ph) * r)) return r; } return max + 1; };
const cr = (a, b, c, d, t) => a.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
let bad = 0;
for (const R of ROUTES) {
  const P = R.pts, n = P.length; let len = 0, low = 99, lowAt = null, turn = 0; const legs = [];
  for (let i = 0; i < n; i++) { const c = clear(...P[i]); if (c < (R.r || 8) + 3) { bad++; console.log('  RING', R.id, i, P[i].join(','), 'only', c, 'm from rock'); } }
  for (let i = 0; i + 1 < n; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)]; let q = b, l = 0; for (let k = 1; k <= 24; k++) { const w = cr(a, b, c, d, k / 24); l += Math.hypot(w[0] - q[0], w[1] - q[1], w[2] - q[2]); q = w; const f = clear(...w, 14); if (f < low) { low = f; lowAt = [i, k / 24, w.map(v => Math.round(v)).join(',')]; } } legs.push(Math.round(l)); len += l;
    if (i > 0) { const u = [b[0] - P[i - 1][0], b[1] - P[i - 1][1], b[2] - P[i - 1][2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], an = Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 57.3; turn = Math.max(turn, an); } }
  console.log(R.id.padEnd(7), 'rings', n, 'length', Math.round(len), 'm legs', legs.join(' '), '| nearest rock on the way', low, JSON.stringify(lowAt), '| sharpest turn', Math.round(turn) + '°', '| steepest', Math.max(...P.slice(1).map((p, i) => Math.round(Math.atan2(p[1] - P[i][1], Math.hypot(p[0] - P[i][0], p[2] - P[i][2])) * 57.3))) + '° up', Math.min(...P.slice(1).map((p, i) => Math.round(Math.atan2(p[1] - P[i][1], Math.hypot(p[0] - P[i][0], p[2] - P[i][2])) * 57.3))) + '°'); if (low < 6) bad++;
}
console.log('bad', bad);
