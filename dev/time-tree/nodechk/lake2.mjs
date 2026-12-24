// the beach south of the lake: where is it dry, flat and close to the water
const root = process.argv[2] + '/games/time-tree/js/world/'; const T = await import(root + 'forest_terrain.js'); const h = T.height, L = T.LAKE_Y, TAU = Math.PI * 2, out = [];
const P = T.P.lake || {}; console.log('lake', JSON.stringify(P), 'LAKE_Y', L);
for (let x = 700; x <= 1300; x += 4) for (let z = 760; z <= 1000; z += 4) {
  const y = h(x, z); if (y < L + 0.35 || y > L + 2.2) continue; let bad = 0, bump = 0; for (const r of [1.6, 3.1]) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, d = Math.abs(h(x + Math.cos(a) * r, z + Math.sin(a) * r) - y); if (d > (r < 2 ? 0.3 : 0.55)) bad = 1; bump = Math.max(bump, d); } if (bad) continue;
  let R = 13.5, shore = 99; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; for (let r = 3.75; r <= 13.5; r += 0.75) { const q = h(x + Math.cos(a) * r, z + Math.sin(a) * r), w = L - q; if (w > 0.05) shore = Math.min(shore, r); if (q < y - 2.2 || q > y + 2.4 || w > 0.95) { R = Math.min(R, r - 0.9); break; } } } if (R < 8) continue;
  out.push([x, z, (y - L).toFixed(2), R.toFixed(1), shore, (bump * 6 + (13.5 - R) * 0.8 + Math.max(0, shore - 8) * 0.8).toFixed(1)]);
}
out.sort((a, b) => a[5] - b[5]); console.log(out.length); for (const o of out.slice(0, 24)) console.log(o.join('  '));
