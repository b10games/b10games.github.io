// Which islands' rock is turned inside out? node --import <loader> wind.mjs <folder>
const R = process.argv[2] + '/games/time-tree/js/'; const T = await import(R + 'world/sky_terrain.js'), I = await import(R + 'world/islands.js');
let bad = 0, nan = 0; for (const L of T.ISLANDS) { const g = I.undersideGeo(L), p = g.attributes.position, n = g.attributes.normal; let s = 0, a = 0, z = 0; const cnt = Math.min(p.count, 1e9);
  for (let i = 0; i < cnt; i += 3) { const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i), bx = p.getX(i + 1) - ax, by = p.getY(i + 1) - ay, bz = p.getZ(i + 1) - az, cx = p.getX(i + 2) - ax, cy = p.getY(i + 2) - ay, cz = p.getZ(i + 2) - az, nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx, l = Math.hypot(nx, ny, nz), ox = ax - L.x, oz = az - L.z, ol = Math.hypot(ox, oz) || 1; s += (nx * ox + nz * oz) / ol; a += l; }
  for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > 0.5)) z++;
  if (s < 0) { bad++; } if (z) nan++; if (s < 0 || z) console.log(L.id, 'outwards', (s / a).toFixed(2), 'zero normals', z); }
console.log('islands', T.ISLANDS.length, 'inside out', bad, 'with zero normals', nan);
