// which clouds of the cloud sea rise up through an island's grass? (the same dice as world/sky_world.js)
const R0 = process.argv[2] + '/games/time-tree/js/', T = await import(R0 + 'world/sky_terrain.js'), { rng } = await import(R0 + 'core/noise.js'), S = await import(R0 + 'world/sky.js');
const g = S.cloudCluster(301, 11), p = g.attributes.position; let mx = 0, top = 0, mz = 0; for (let i = 0; i < p.count; i++) { mx = Math.max(mx, Math.abs(p.getX(i))); mz = Math.max(mz, Math.abs(p.getZ(i))); top = Math.max(top, p.getY(i)); }
console.log('cluster half length', mx.toFixed(2), 'half depth', mz.toFixed(2), 'top', top.toFixed(2)); const R = rng(5), puffs = [], nearIsle = (x, z, m) => T.ISLANDS.some(I => Math.hypot(x - I.x, z - I.z) < I.rmax + m);
for (let i = 0; i < 160 && puffs.length < 90; i++) { const x = (R() - 0.5) * 5200, z = (R() - 0.5) * 5200; puffs.push([x, -8 + R() * 30, z, 90 + R() * 170]); }
for (let i = 0; i < 300 && puffs.length < 130; i++) { const x = (R() - 0.5) * 3400, z = (R() - 0.5) * 3400, y = 60 + R() * 220; if (!nearIsle(x, z, 70)) puffs.push([x, y, z, 26 + R() * 40]); }
const rot = puffs.map(() => R() * Math.PI * 2);
puffs.forEach(([x, y, z, s], i) => { const c = Math.cos(rot[i]), n = Math.sin(rot[i]);
  for (const I of T.ISLANDS) { if (Math.hypot(x - I.x, z - I.z) > I.rmax + s * mx) continue; let hit = 0, all = 0, worst = 0;
    for (let k = 0; k < p.count; k += 3) { const X = p.getX(k) * s, Y = p.getY(k) * s * 0.55 + y, Z = p.getZ(k) * s, wx = x + X * c + Z * n, wz = z - X * n + Z * c, d = Math.hypot(wx - I.x, wz - I.z); if (d > T.rimAt(I, Math.atan2(wz - I.z, wx - I.x))) continue; all++; const over = Y - T.height(wx, wz); if (over > 0) { hit++; worst = Math.max(worst, over); } }
    if (hit) console.log('puff', i, 'at', x.toFixed(0), z.toFixed(0), 'y', y.toFixed(0), 'size', s.toFixed(0), 'top', (y + top * 0.55 * s).toFixed(0), 'rises out of', I.id, '(y ' + I.y + ') by', worst.toFixed(1), 'm; points', hit, 'of', all); } });
