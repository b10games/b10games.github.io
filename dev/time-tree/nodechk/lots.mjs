// the free ground round the city's sleeping weapons: the block's edges and the buildings close by
const R = process.argv[2] + '/games/time-tree/js/', T = await import(R + 'world/city_terrain.js'), L = await import(R + 'world/city_layout.js'), S = await import(R + 'world/rest_spots.js');
const P = T.P; L.keepClear(P.labs.x, P.labs.z, 64); L.keepClear(P.labs.x + 70, P.labs.z - 20, 16); L.keepClear(1410, P.station.z, 96); L.keepClear(P.arena.x, P.arena.z, 100); L.keepClear(P.subway.x, P.subway.z, 22); L.keepClear(P.spring.x, P.spring.z, 34);
const W = S.restWishes('city'); for (const w of W) L.keepClear(w.x, w.z, 17);
const plan = L.planCity(), lamps = L.planLamps();
const half = (k) => (((k % 3) + 3) % 3 === 0 ? T.AV : T.ST);
for (const w of W) {
  const kx = Math.floor((w.x - T.GX0) / T.GRID), kz = Math.floor((w.z - T.GZ0) / T.GRID), x0 = T.GX0 + kx * T.GRID + half(kx) + T.WALK, x1 = T.GX0 + (kx + 1) * T.GRID - half(kx + 1) - T.WALK, z0 = T.GZ0 + kz * T.GRID + half(kz) + T.WALK, z1 = T.GZ0 + (kz + 1) * T.GRID - half(kz + 1) - T.WALK;
  console.log('==', w.id, w.x, w.z, T.regionName(w.x, w.z), 'block local x', (x0 - w.x).toFixed(1), (x1 - w.x).toFixed(1), 'z', (z0 - w.z).toFixed(1), (z1 - w.z).toFixed(1), 'level', T.height(w.x, w.z));
  for (const b of plan) { const dx = Math.max(0, Math.abs(b.x - w.x) - b.hx), dz = Math.max(0, Math.abs(b.z - w.z) - b.hz); if (Math.hypot(dx, dz) < 42) console.log('   building local', (b.x - b.hx - w.x).toFixed(1), (b.x + b.hx - w.x).toFixed(1), '|', (b.z - b.hz - w.z).toFixed(1), (b.z + b.hz - w.z).toFixed(1), b.style, 'h', b.h.toFixed(0)); }
  console.log('   lamps', lamps.filter(l => Math.abs(l[0] - w.x) < 52 && Math.abs(l[1] - w.z) < 52).length);
}
