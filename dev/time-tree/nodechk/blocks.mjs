// which city blocks are whole, dry and built up near a point
const R = process.argv[2] + '/games/time-tree/js/'; const T = await import(R + 'world/city_terrain.js');
const Q = [['neonfangs', -140, 840, 330], ['frostline', -1140, -260, 230], ['bassline', 700, 380, 330]];
for (const [n, wx, wz, far] of Q) { const L = [];
  for (let kx = -16; kx < 17; kx++) for (let kz = -16; kz < 17; kz++) { const x = T.GX0 + (kx + 0.5) * T.GRID, z = T.GZ0 + (kz + 0.5) * T.GRID, d = Math.hypot(x - wx, z - wz); if (d > far) continue;
    let ok = true, lo = 9, hi = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, X = x + Math.cos(a) * 26, Z = z + Math.sin(a) * 26; if (!T.cityGround(X, Z) || T.parkK(X, Z) > 0.02 || T.bayE(X, Z) < 1.03 || T.waterAt(X, Z) > T.height(X, Z)) ok = false; const l = T.lowK(X, Z); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    const c = T.CANAL.near(x, z); if (c && c.d < 36) ok = false; if (hi - lo > 0.02) ok = false; if (ok) L.push([Math.round(d), x, z, T.regionName(x, z), 'low ' + lo.toFixed(2), 'bay ' + T.bayE(x, z).toFixed(2), 'h ' + T.height(x, z).toFixed(1)]); }
  L.sort((a, b) => a[0] - b[0]); console.log(n); for (const l of L.slice(0, 14)) console.log('  ', l.join('  ')); }
