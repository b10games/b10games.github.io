// the stepping stones: how far and how much higher is each jump? (a double jump goes 3.4 m up)
//   node --import loader nodechk/stones.mjs <root>
const js = 'file://' + process.argv[2] + '/games/time-tree/js/'; const T = await import(js + 'world/sky_terrain.js');
for (const [a, b] of T.HOPS) {
  const A = T.BYID[a], B = T.BYID[b], L = [A, ...T.ISLANDS.filter(I => I.small && I.id.startsWith('stone' + a)), B]; const o = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const I = L[i], J = L[i + 1], w = Math.atan2(J.z - I.z, J.x - I.x), v = w + Math.PI, E = (K, w, m) => { const r = T.rimAt(K, w) - m; return [K.x + Math.cos(w) * r, K.z + Math.sin(w) * r]; };
    // (the closest pair of points on the two edges)
    let g = 1e9, P = null; for (let s = -1.2; s <= 1.2; s += 0.05) for (let t = -1.2; t <= 1.2; t += 0.05) { const p = E(I, w + s, 0), q = E(J, v + t, 0), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < g) { g = d; P = [E(I, w + s, 0.8), E(J, v + t, 0.8)]; } }
    o.push(`gap ${g.toFixed(1)} up ${(T.height(...P[1]) - T.height(...P[0])).toFixed(1)}`);
  }
  console.log(`${a} -> ${b}:`.padEnd(26), o.join(' | '));
}
