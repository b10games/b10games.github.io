// flat, open places on the islands where weapons sleep, away from the camps
const root = process.argv[2] + '/games/time-tree/js/world/'; const T = await import(root + 'sky_terrain.js'), fs = await import('node:fs'); const TAU = Math.PI * 2;
const src = fs.readFileSync(process.argv[2] + '/games/time-tree/js/world/sky_camps.js', 'utf8'), camps = [...src.matchAll(/id: '([a-z-]+)', x: (-?\d+), z: (-?\d+), r: (\d+)/g)].map(m => [m[1], +m[2], +m[3], +m[4]]);
const h = (x, z) => T.height(x, z);
for (const id of (process.argv[3] || 'windstep,storm,roost,rookery,hollows').split(',')) {
  const I = T.ISLANDS.find(q => q.id === id), L = [];
  for (let x = I.x - I.r; x <= I.x + I.r; x += 4) for (let z = I.z - I.r; z <= I.z + I.r; z += 4) {
    const y = h(x, z); if (!(y > I.y - 40)) continue; let bump = 0, up = 0, dn = 0, ok = true;
    for (let k = 0; k < 20 && ok; k++) { const a = k / 20 * TAU, c = Math.cos(a), s = Math.sin(a); for (const r of [1.6, 3.1]) bump = Math.max(bump, Math.abs(h(x + c * r, z + s * r) - y)); for (const r of [7, 13]) { const q = h(x + c * r, z + s * r); if (!(q > I.y - 40)) { ok = false; break; } up = Math.max(up, q - y); dn = Math.max(dn, y - q); } }
    if (!ok || bump > 0.45) continue; const cd = Math.min(...camps.map(c => Math.hypot(x - c[1], z - c[2]) - c[3])); if (cd < 22) continue; if (T.PONDS.some(p => Math.hypot(x - p[0], z - p[1]) < p[2] + 6)) continue;
    L.push({ x, z, y: +y.toFixed(1), bump: +bump.toFixed(2), up: +up.toFixed(1), dn: +dn.toFixed(1), camp: Math.round(cd), a: +Math.atan2(z - I.z, x - I.x).toFixed(2), f: +(Math.hypot(x - I.x, z - I.z) / I.r).toFixed(2) });
  }
  L.sort((p, q) => (p.up + p.dn + p.bump * 2) - (q.up + q.dn + q.bump * 2)); console.log('==', id, I.x, I.z, 'r', I.r, 'places', L.length); const seen = [];
  for (const l of L) { if (seen.some(s => Math.hypot(s.x - l.x, s.z - l.z) < 24)) continue; seen.push(l); console.log('  ', JSON.stringify(l)); if (seen.length > 6) break; }
}
