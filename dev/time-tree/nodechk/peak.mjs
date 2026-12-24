// where in the forest is there a high, broad, flat place with a wide view? (for the old dragon)
const T = await import('file://' + process.argv[2] + '/games/time-tree/js/world/forest_terrain.js'), { height, regionName, P } = T;
const out = [];
for (let x = -1500; x <= 1500; x += 20) for (let z = -1500; z <= 1500; z += 20) {
  const h = height(x, z); if (h < 60) continue; let lo = 1e9, hi = -1e9; for (let i = 0; i < 12; i++) for (const r of [8, 16, 22]) { const a = i / 12 * 6.283, q = height(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, q); hi = Math.max(hi, q); }
  const flat = Math.max(hi - h, h - lo); let drop = 0; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; let m = 1e9; for (const r of [50, 80, 110, 150]) m = Math.min(m, height(x + Math.cos(a) * r, z + Math.sin(a) * r)); if (h - m > 22) drop++; }
  if (flat < 7) out.push([+(h).toFixed(0), +flat.toFixed(1), drop, x, z, regionName(x, z)]);
}
out.sort((a, b) => (b[2] * 6 + b[0] * 0.5 - b[1] * 6) - (a[2] * 6 + a[0] * 0.5 - a[1] * 6)); for (const o of out.slice(0, 40)) console.log(o.join('  '));
console.log(JSON.stringify(P));
