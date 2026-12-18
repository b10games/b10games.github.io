// Dungeon maps. Every map is a chain of rooms joined by winding corridors: a safe start chamber, five arenas
// where the waves happen (the gates lock behind you) and a big boss arena at the end. Infinity Mode uses one
// huge arena. The walkable floor is a distance field on a grid, so walking, sliding along walls, projectiles
// and spawning all use the same data. Walls on the camera side (south) are kept low so they never hide you.
import { THREE, T, G, clamp, lerp, rng, fbm, rockGeo, place, tint, merge, fxLayer, TAU, toonGradient, canvasTex } from './engine.js';

export const MAPS = {
  crystal: { name: 'Crystal Cave', seed: 7, boss: 'titan', tier: 1, blurb: 'Glowing crystals, mushrooms and pink pools deep under the bean fields.',
    th: { bg: '#0b0918', fogN: 26, fogF: 66, hemi: ['#8088ff', '#2a1838', 1.05], sun: ['#c4ccff', 1.25],
      floor: ['#3a3358', '#4b4270', '#241e3a'], rock: ['#433b6c', '#2d2749', '#5a5190'], glow: ['#3ff0ff', '#b46bff', '#ff4fd8', '#6a8aff'],
      pool: ['#ff4fd8', '#7a2aff', '#ffd0f4'], mush: ['#3ff0ff', '#ff6fd8', '#b46bff'], stem: '#d8d0ec', mote: '#8ae8ff', walls: 'rock' } },
  forest: { name: 'Dark Forest', seed: 23, boss: 'rotroot', tier: 2, blurb: 'Twisted trees, swamp pools and fireflies. Something old lives in the roots.',
    th: { bg: '#060d0b', fogN: 24, fogF: 62, hemi: ['#7aa6a0', '#1a2414', 1.0], sun: ['#b8d4c8', 1.15],
      floor: ['#24301f', '#33422a', '#161f12'], rock: ['#3a3f46', '#262a30', '#4f5660'], glow: ['#9dff6a', '#3ff0c8', '#e8ff6a', '#b46bff'],
      pool: ['#7dff4a', '#1f6e2a', '#e0ffd0'], mush: ['#b46bff', '#7dff9a', '#3ff0ff'], stem: '#e6dcc4', mote: '#e8ff6a', walls: 'tree',
      trunk: '#3a2a22', leaf: ['#1f3a2a', '#2a4a30', '#163024'] } },
  frost: { name: 'Frost Mountain', seed: 51, boss: 'chill', tier: 3, blurb: 'Snowstorms, frozen lakes and icy peas whose bites chill you to the bone.',
    th: { bg: '#0a1322', fogN: 25, fogF: 64, hemi: ['#9ab6ee', '#141c2c', 0.95], sun: ['#dce8ff', 1.1],
      floor: ['#3f4d68', '#4d5d7c', '#8394b4'], rock: ['#3e4a5e', '#262f3e', '#b4c4dc'], glow: ['#5ac8ff', '#8ae8ff', '#4a8aff', '#a99aff'],
      pool: ['#4aa8e0', '#0f2f5a', '#cfefff'], mush: ['#5ac8ff', '#a99aff', '#bfeaff'], stem: '#c8d4ea', mote: '#eef6ff', walls: 'pine', snow: true,
      trunk: '#3a2c26', leaf: ['#1f3d3a', '#16302e', '#24463f'] } },
  grave: { name: 'Cursed Graveyard', seed: 67, boss: 'lich', tier: 4, blurb: 'Crooked gravestones, ghost lights and peas that refuse to stay dead.',
    th: { bg: '#0c0b14', fogN: 23, fogF: 60, hemi: ['#a99ce0', '#1e241a', 1.25], sun: ['#d0d8ff', 1.4],
      floor: ['#30352a', '#3e4633', '#1c1e19'], rock: ['#4a4a56', '#2d2d37', '#676776'], glow: ['#7dffb0', '#5affd8', '#b46bff', '#d8ff8a'],
      pool: ['#7dffb0', '#1f6e4a', '#e0fff0'], mush: ['#7dffb0', '#b46bff', '#5affd8'], stem: '#d8d4c8', mote: '#9dffc8', walls: 'grave', wisps: true,
      trunk: '#2c2622', stone: ['#6e6e7a', '#3e3e49', '#86869a'], hedge: ['#26301f', '#141a11', '#34402a'] } },
  lava: { name: 'Lava Caverns', seed: 37, boss: 'behemoth', tier: 5, blurb: 'Rivers of lava, burning rocks and heat everywhere. Watch your step.',
    th: { bg: '#140604', fogN: 26, fogF: 64, hemi: ['#ff9a7a', '#2a0e08', 0.9], sun: ['#ffc8a0', 1.2],
      floor: ['#2e1d1b', '#3d2622', '#1c100e'], rock: ['#45302c', '#2a1a18', '#5e403a'], glow: ['#ff7a1a', '#ffb43a', '#ff3a10', '#ffd23a'],
      pool: ['#ffb43a', '#ff3a10', '#fff0b0'], mush: ['#ff7a1a', '#ffd23a', '#ff4fd8'], stem: '#5a4a44', mote: '#ffb43a', walls: 'rock', lava: true } },
  // ----- the five harder dungeons: each has its own trap (hazard) and its own pea trick -----
  temple: { name: 'Sunken Temple', seed: 83, boss: 'tidecaller', tier: 6, blurb: 'A drowned temple of coral and kelp. Peas hide in bubble shields and giant tidal waves sweep the halls.',
    hazard: 'Tidal waves', trait: 'Bubble shields',
    th: { bg: '#04161e', fogN: 24, fogF: 62, hemi: ['#5ad0e0', '#0a2a34', 1.1], sun: ['#c8f6ff', 1.2],
      floor: ['#4a6460', '#5a7670', '#1e3234'], rock: ['#5a8478', '#2e4a46', '#9cc4b0'], glow: ['#ff6a8a', '#ffa04a', '#3ff0d8', '#c86bff'],
      pool: ['#3ff0d8', '#0a3a5a', '#d0fff6'], mush: ['#ff6a8a', '#3ff0d8', '#c86bff'], stem: '#d8ece4', mote: '#bff4ff', walls: 'temple', bubbles: true,
      stone: ['#9cbcae', '#4e6e66', '#c4dccc'], kelp: ['#3a9a5a', '#14402a', '#7ae08a'], seam: ['#2a4440', 0] } },
  foundry: { name: 'Clockwork Foundry', seed: 97, boss: 'gearjaw', tier: 7, blurb: 'A runaway bean factory of gears, pipes and steam. Machine peas explode when they break.',
    hazard: 'Steam vents', trait: 'Exploding peas',
    th: { bg: '#0e0a08', fogN: 24, fogF: 62, hemi: ['#ffb88a', '#1a120c', 1.0], sun: ['#ffe2c0', 1.2],
      floor: ['#45403c', '#524c47', '#1c1a19'], rock: ['#5a5450', '#2e2a28', '#8a827a'], glow: ['#ffa53a', '#ffd25a', '#ff6a1a', '#ff8a3a'],
      pool: ['#ffd25a', '#ff5a10', '#fff4c0'], mush: ['#ffa53a', '#5ad8ff', '#ffd25a'], stem: '#8a807a', mote: '#ffc06a', walls: 'factory', steam: true,
      metal: ['#77706a', '#3a3634', '#a49a90'], brass: ['#b8883a', '#5e4218', '#e0b860'], seam: ['#24211f', 0] } },
  tomb: { name: 'Scorched Tomb', seed: 113, boss: 'sandking', tier: 8, blurb: 'A buried desert tomb full of old traps. Mummy peas dig through the sand and burst out right beside you.',
    hazard: 'Spike traps', trait: 'Burrowing peas',
    th: { bg: '#1c1206', fogN: 25, fogF: 64, hemi: ['#ffd8a0', '#3a2410', 1.0], sun: ['#fff0d0', 1.25],
      floor: ['#8a6c42', '#a07e4e', '#4e3a20'], rock: ['#b08a54', '#6e522e', '#e0bc84'], glow: ['#ff8a2a', '#ffc04a', '#ff5a1a', '#3ff0d8'],
      pool: ['#e0b86a', '#7a5420', '#fff0b0'], mush: ['#ffc04a', '#3ff0d8', '#ff8a2a'], stem: '#e8d4a8', mote: '#ffe0a8', walls: 'tomb', sand: true,
      stone: ['#b08a5a', '#6a4c2a', '#d4b07a'], gold: ['#e8b840', '#8a5a12', '#ffe08a'], seam: ['#6a5030', 0] } },
  spire: { name: 'Storm Spire', seed: 131, boss: 'thunderhead', tier: 9, blurb: 'A black tower above the clouds where lightning never stops. Every pea that falls drives the others into a frenzy.',
    hazard: 'Lightning strikes', trait: 'Frenzy',
    th: { bg: '#070a14', fogN: 23, fogF: 60, hemi: ['#8a9cff', '#0e1222', 1.05], sun: ['#d4deff', 1.15],
      floor: ['#2e3240', '#3a3f4f', '#151821'], rock: ['#3c4150', '#1e2129', '#707890'], glow: ['#5ae8ff', '#9aaaff', '#e8fbff', '#7a6aff'],
      pool: ['#5ae8ff', '#14206a', '#f0fcff'], mush: ['#5ae8ff', '#9aaaff', '#c86bff'], stem: '#c8d0e4', mote: '#cfe8ff', walls: 'spire', rain: true,
      metal: ['#8a92a4', '#3a3e48', '#c0c8d8'], seam: ['#5ae8ff', 1] } },
  void: { name: 'Void Rift', seed: 149, boss: 'emperor', tier: 10, blurb: 'Broken islands floating in an endless starry void. Rifts pull you in, and void peas split in two.',
    hazard: 'Void rifts', trait: 'Splitting peas',
    th: { bg: '#06030e', fogN: 24, fogF: 64, hemi: ['#a07aff', '#0c0618', 1.05], sun: ['#e4d4ff', 1.15],
      floor: ['#2c2242', '#382c52', '#140e20'], rock: ['#30264a', '#150f22', '#6a58a0'], glow: ['#ff4fd8', '#5ae8ff', '#b46bff', '#ffd0ff'],
      pool: ['#b46bff', '#100620', '#ffd0ff'], mush: ['#ff4fd8', '#5ae8ff', '#b46bff'], stem: '#d8c8f0', mote: '#e0c8ff', walls: 'void', stars: true,
      seam: ['#ff4fd8', 1] } }
};
// easiest first
export const MAP_ORDER = ['crystal', 'forest', 'frost', 'grave', 'lava', 'temple', 'foundry', 'tomb', 'spire', 'void'];

const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; const t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
export function ellipseSdf(R, x, z) {
  const dx = x - R.x, dz = z - R.z, k = Math.hypot(dx / R.rx, dz / R.rz);
  if (k < 1e-4) return Math.min(R.rx, R.rz);
  const gx = dx / (R.rx * R.rx * k), gz = dz / (R.rz * R.rz * k);
  return (1 - k) / Math.hypot(gx, gz);
}

// ---------- layout + distance field ----------
export function buildMap(id, mode = 'normal', seed = 0) {
  const arena = mode === 'infinity' || mode === 'rush' || mode === 'final';     // Infinity, Boss Rush and the Final Battle: one big arena
  const M = MAPS[id], R = rng(M.seed * 31 + (arena ? 999 : 1));
  const rooms = [], cors = [], obst = [], gates = [];
  if (arena) rooms.push({ x: 0, z: 0, rx: 20, rz: 16.5, kind: 'arena' });
  else {
    rooms.push({ x: 0, z: 0, rx: 9, rz: 8, kind: 'start' });
    let x = 0, z = 0;
    for (let i = 1; i <= 5; i++) { z -= 33 + R() * 5; x = clamp(x + (R() - 0.5) * 26, -18, 18); rooms.push({ x, z, rx: 12.5 + R() * 2.5, rz: 10.5 + R() * 1.5, kind: 'arena' }); }
    z -= 42; rooms.push({ x: x * 0.3, z, rx: 17.5, rz: 15, kind: 'boss' });
    for (let i = 0; i < rooms.length - 1; i++) {
      const A = rooms[i], B = rooms[i + 1], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
      const off = (R() - 0.5) * 14, cx = (A.x + B.x) / 2 - dz / L * off, cz = (A.z + B.z) / 2 + dx / L * off, hw = 2.8 + R() * 0.5;
      const P = t => { const u = 1 - t; return [u * u * A.x + 2 * u * t * cx + t * t * B.x, u * u * A.z + 2 * u * t * cz + t * t * B.z]; };
      const pts = []; for (let k = 0; k <= 10; k++) pts.push(P(k / 10));
      cors.push({ a: i, b: i + 1, pts, hw });
      let tA = 0, tB = 1;
      for (let t = 0; t <= 1; t += 0.004) if (ellipseSdf(A, ...P(t)) < -0.6) { tA = t; break; }
      for (let t = 1; t >= 0; t -= 0.004) if (ellipseSdf(B, ...P(t)) < -0.6) { tB = t; break; }
      const mk = (t, room, side) => {
        const [gx, gz] = P(t), [hx, hz] = P(Math.min(1, t + 0.01)), d = Math.hypot(hx - gx, hz - gz) || 1, nx = (hx - gx) / d, nz = (hz - gz) / d;
        const half = hw + 0.9; gates.push({ x: gx, z: gz, nx, nz, ax: gx - nz * half, az: gz + nx * half, bx: gx + nz * half, bz: gz - nx * half, half, closed: false, k: 0, room, side });
        return gates.length - 1;
      };
      A.gOut = mk(tA, i, 'out'); B.gIn = mk(tB, i + 1, 'in');
    }
  }
  // a secret cave behind a cracked wall of one arena, with treasure chests (a different place every run; none in Boss Rush)
  const secret = mode === 'rush' || mode === 'final' ? null : placeSecret(rooms, cors, gates, arena, rng((Math.imul((seed | 0) || 7, 0x9E3779B1) ^ (M.seed * 53 + 11)) >>> 0));
  // pillars and pools inside the arenas
  const farFrom = (x, z, r) => obst.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r + 2.6) && gates.every(g => Math.hypot(g.x - x, g.z - z) > r + 5.5);
  rooms.forEach((rm, i) => {
    if (rm.kind === 'start') return;
    if (rm.kind === 'boss') { for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; obst.push({ x: rm.x + Math.cos(a) * rm.rx * 0.62, z: rm.z + Math.sin(a) * rm.rz * 0.62, r: 1.5, kind: 'pillar' }); } return; }
    const pools = arena ? 2 : (i % 2 === 0 ? 1 : 0), pillars = arena ? 5 : 2 + ((R() * 3) | 0);
    for (let k = 0, tries = 0; k < pools + pillars && tries < 200; tries++) {
      const pool = k < pools, a = R() * TAU, f = 0.3 + R() * 0.4, x = rm.x + Math.cos(a) * rm.rx * f, z = rm.z + Math.sin(a) * rm.rz * f, r = pool ? 2.1 + R() * 0.9 : 0.9 + R() * 0.6;
      if (Math.hypot(x - rm.x, z - rm.z) < 4.5 + r || !farFrom(x, z, r)) continue;
      obst.push({ x, z, r, kind: pool ? 'pool' : 'pillar', room: i }); k++;
    }
  });
  // the grid: positive = free floor (distance to the nearest wall), negative = inside rock
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of rooms) { x0 = Math.min(x0, r.x - r.rx); x1 = Math.max(x1, r.x + r.rx); z0 = Math.min(z0, r.z - r.rz); z1 = Math.max(z1, r.z + r.rz); }
  for (const c of cors) for (const [x, z] of c.pts) { x0 = Math.min(x0, x - c.hw); x1 = Math.max(x1, x + c.hw); z0 = Math.min(z0, z - c.hw); z1 = Math.max(z1, z + c.hw); }
  if (secret) { x0 = Math.min(x0, secret.x - secret.rx); x1 = Math.max(x1, secret.x + secret.rx); z0 = Math.min(z0, secret.z - secret.rz); z1 = Math.max(z1, secret.z + secret.rz); }
  const pad = 10, step = 0.33; x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
  const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, F = new Float32Array(nx * nz).fill(-9);
  const box = (bx0, bz0, bx1, bz1, fn) => {
    const i0 = clamp(Math.floor((bx0 - x0) / step), 0, nx - 1), i1 = clamp(Math.ceil((bx1 - x0) / step), 0, nx - 1), j0 = clamp(Math.floor((bz0 - z0) / step), 0, nz - 1), j1 = clamp(Math.ceil((bz1 - z0) / step), 0, nz - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * nx + i, x0 + i * step, z0 + j * step);
  };
  for (const r of rooms) box(r.x - r.rx - 9, r.z - r.rz - 9, r.x + r.rx + 9, r.z + r.rz + 9, (k, x, z) => { const v = ellipseSdf(r, x, z); if (v > F[k]) F[k] = v; });
  for (const c of cors) for (let s = 0; s < c.pts.length - 1; s++) {
    const [ax, az] = c.pts[s], [bx, bz] = c.pts[s + 1], m = c.hw + 9;
    box(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, (k, x, z) => { const v = c.hw - segDist(x, z, ax, az, bx, bz); if (v > F[k]) F[k] = v; });
  }
  let F0 = null;
  if (secret) {
    F0 = F.slice();
    box(secret.x - secret.rx - 9, secret.z - secret.rz - 9, secret.x + secret.rx + 9, secret.z + secret.rz + 9, (k, x, z) => { const v = secret.sdf(x, z); if (v > F[k]) F[k] = v; });
    const [[ax, az], [bx, bz]] = secret.cor.pts, m = secret.cor.hw + 9;
    box(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, (k, x, z) => { const v = secret.sdf(x, z); if (v > F[k]) F[k] = v; });
  }
  for (const o of obst) box(o.x - o.r - 6, o.z - o.r - 6, o.x + o.r + 6, o.z + o.r + 6, (k, x, z) => { const v = Math.hypot(x - o.x, z - o.z) - o.r; if (v < F[k]) F[k] = v; if (F0 && v < F0[k]) F0[k] = v; });

  const sampler = A => (x, z) => {
    const fx = (x - x0) / step, fz = (z - z0) / step;
    if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return -9;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + nx] * (1 - u) + A[k + nx + 1] * u) * v;
  };
  const sample = sampler(F), sample0 = F0 ? sampler(F0) : sample;
  const gradOf = S => (x, z, out = [0, 0]) => { const h = step, gx = S(x + h, z) - S(x - h, z), gz = S(x, z + h) - S(x, z - h), L = Math.hypot(gx, gz) || 1; out[0] = gx / L; out[1] = gz / L; return out; };
  const grad = gradOf(sample), grad0 = F0 ? gradOf(sample0) : grad;
  // things you bump into that are not walls: the treasure chests in the secret cave
  const solids = secret ? secret.chests.map(c => ({ x: c.x, z: c.z, r: c.r })) : [];
  const g2 = [0, 0];
  // push a circle (x, z, radius) out of walls, pillars and closed gates
  const collide = (p, r) => {
    for (let it = 0; it < 3; it++) { const f = sample(p.x, p.z); if (f >= r) break; grad(p.x, p.z, g2); p.x += g2[0] * (r - f); p.z += g2[1] * (r - f); }
    for (const g of gates) {
      if (g.k < 0.5) continue;
      const d = segDist(p.x, p.z, g.ax, g.az, g.bx, g.bz), m = r + 0.35;
      if (d < m) { const side = (p.x - g.x) * g.nx + (p.z - g.z) * g.nz >= 0 ? 1 : -1; p.x += g.nx * side * (m - d); p.z += g.nz * side * (m - d); }
    }
    for (const s of solids) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = r + s.r; if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = d > 1e-4 ? s.x + dx * k : s.x + m; p.z = d > 1e-4 ? s.z + dz * k : p.z; } }
    return p;
  };
  // is the straight line free (for projectiles and dashes)? returns the last free fraction 0..1
  const ray = (ax, az, bx, bz, r = 0.2) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.25));
    for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (sample(x, z) < r || gateBlocks(x, z, r)) return (i - 1) / n; }
    return 1;
  };
  const gateBlocks = (x, z, r) => gates.some(g => g.k >= 0.5 && segDist(x, z, g.ax, g.az, g.bx, g.bz) < r + 0.35);
  // spawn points for a wave in room i, away from the players
  const spawnPts = (i, n, avoid = [], rr = R) => {
    const rm = rooms[i], out = [];
    for (let tries = 0; out.length < n && tries < n * 40; tries++) {
      const a = rr() * TAU, f = 0.45 + rr() * 0.47, x = rm.x + Math.cos(a) * rm.rx * f, z = rm.z + Math.sin(a) * rm.rz * f;
      if (sample(x, z) < 1.1) continue;
      if (avoid.some(p => Math.hypot(p.x - x, p.z - z) < 6.5)) continue;
      if (out.some(p => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
      out.push({ x, z });
    }
    while (out.length < n) out.push({ x: rm.x + (rr() - 0.5) * rm.rx, z: rm.z + (rr() - 0.5) * rm.rz });
    return out;
  };
  const roomAt = (x, z, m = 0) => rooms.findIndex(r => ellipseSdf(r, x, z) > m);
  const start = arena ? { x: 0, z: 3 } : { x: 0, z: 2 };
  // the foundry's steam vents: grates in the floor of every arena (the same on every machine, from the seed)
  const vents = [];
  if (M.th.walls === 'factory') rooms.forEach((rm, i) => {
    if (rm.kind === 'start') return;
    const want = rm.kind === 'boss' ? 8 : arena ? 14 : 7;
    for (let tries = 0, n = 0; n < want && tries < 400; tries++) {
      const a = R() * TAU, f = 0.2 + R() * 0.68, x = rm.x + Math.cos(a) * rm.rx * f, z = rm.z + Math.sin(a) * rm.rz * f;
      if (sample(x, z) < 2.1 || vents.some(v => Math.hypot(v.x - x, v.z - z) < 4.6) || gates.some(g => Math.hypot(g.x - x, g.z - z) < 5.5)) continue;
      vents.push({ x, z, room: i }); n++;
    }
  });
  return { id, mode, name: M.name, th: M.th, seed: M.seed, boss: M.boss, rooms, cors, obst, gates, vents, secret, solids, grid: { x0, z0, step, nx, nz, F, F0: F0 || F }, sample, sample0, grad, grad0, collide, ray, gateBlocks, spawnPts, roomAt, start };
}

// ---------- the secret cave ----------
// what the hidden cave looks like once it is open: its floor and rock walls (and the dungeon's glowing bits),
// in a group that stays hidden until the cracked wall breaks. S: the map's floor without the cave.
function buildCave(map, SC, parent, wallMat, glow, S) {
  const th = map.th, R = rng(map.seed * 71 + 5), sd = SC.sdf, SN = !!th.snow, grp = new THREE.Group(); grp.visible = false; parent.add(grp);
  const all = (x, z) => Math.max(sd(x, z), S(x, z));
  const [px, pz] = SC.cor.pts[0], bx0 = Math.min(px, SC.x - SC.rx) - 5, bx1 = Math.max(px, SC.x + SC.rx) + 5, bz0 = Math.min(pz, SC.z - SC.rz) - 5, bz1 = Math.max(pz, SC.z + SC.rz) + 5;
  // the floor: where the cave is nearer than the arena, coloured like every other floor
  {
    const pos = [], col = [], idx = [], vid = new Map(), cA = new THREE.Color(th.floor[0]), cB = new THREE.Color(th.floor[1]), cD = new THREE.Color(th.floor[2]), cc = new THREE.Color();
    const vert = (x, z) => {
      const k = x + ',' + z; if (vid.has(k)) return vid.get(k);
      const f = all(x, z), n = fbm(x * 0.13, z * 0.13, 3);     // (where it meets the arena it matches the arena's floor)
      cc.copy(cA).lerp(cB, clamp((n - 0.35) * 2.2, 0, 1)); cc.lerp(cD, clamp(1 - f / 2.2, 0, 1) * 0.8);
      pos.push(x, (fbm(x * 0.4 + 9, z * 0.4, 2) - 0.5) * 0.12 - (f < -0.5 ? 0.15 : 0) + 0.01, z); col.push(cc.r, cc.g, cc.b);
      vid.set(k, pos.length / 3 - 1); return pos.length / 3 - 1;
    };
    for (let x = Math.floor(bx0); x < bx1; x++) for (let z = Math.floor(bz0); z < bz1; z++) {
      const P = [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]];
      if (Math.max(...P.map(p => sd(p[0], p[1]))) < -2.8 || P.every(p => sd(p[0], p[1]) <= S(p[0], p[1]))) continue;
      const [a, b, c, d] = P.map(p => vert(p[0], p[1])); idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
    m.receiveShadow = true; grp.add(m);
  }
  // rock walls along its edge (low on the camera side, like every wall), and a few big rocks behind them
  const L = [], used = new Set(), gr = [0, 0], h = 0.33;
  const gradAll = (x, z) => { const gx = all(x + h, z) - all(x - h, z), gz = all(x, z + h) - all(x, z - h), l = Math.hypot(gx, gz) || 1; gr[0] = gx / l; gr[1] = gz / l; };
  for (let x = bx0; x < bx1; x += 0.66) for (let z = bz0; z < bz1; z += 0.66) {
    const f = all(x, z), f0 = S(x, z), s = sd(x, z);
    const inner = f <= -0.15 && f >= -1.3, outer = f <= -2.6 && f >= -4.2 && s > f0 + 0.5;
    if (!inner && !outer) continue;
    if (inner && f0 >= -1.3 && f0 <= -0.15 && s <= -0.9) continue;      // the arena's own wall stands here
    const cell = outer ? 3.2 : 1.9, key = (outer ? 'o' : 'i') + Math.floor(x / cell) + ',' + Math.floor(z / cell);
    if (used.has(key)) continue; used.add(key);
    gradAll(x, z); const south = gr[1] < -0.42;
    if (outer && gr[1] < 0.3) continue;      // big rocks only behind the cave (north), never between it and the camera
    const r = outer ? 1.8 + R() * 1.2 : 1.2 + R() * 1.3, sq = south ? 0.32 + R() * 0.22 : outer ? 1.3 + R() * 0.8 : 1.05 + R() * 1.0;
    const g = rockGeo(r, (R() * 99999) | 0, 1, sq); place(g, x - gr[0] * r * 0.45, r * sq * 0.42, z - gr[1] * r * 0.45, 0, R() * TAU, 0);
    L.push(colorRock(g, outer ? th.rock[1] : th.rock[0], th.rock[1], th.rock[2], R, SN));
  }
  if (L.length) { const m = new THREE.Mesh(merge(L), wallMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
  if (glow.cr.length) { const m = new THREE.Mesh(merge(glow.cr), G('#ffffff', { vc: true })); m.castShadow = false; grp.add(m); }
  if (glow.wax.length) grp.add(new THREE.Mesh(merge(glow.wax), T('#ffffff', { vc: true })));
  return { grp, anchors: glow.anchors };
}
// a small round cave just outside one arena's east or west wall (a different arena and side every run), joined to
// it by a short straight tunnel. A cracked wall (a gate that starts closed) hides the tunnel until somebody breaks it.
export const SEC = { rx: 5.2, rz: 4.4, len: 4.2, hw: 1.9 };
function placeSecret(rooms, cors, gates, arena, R) {
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };   // the same on every browser
  for (const ri of arena ? [0] : shuffle([2, 3, 4])) {
    const A = rooms[ri]; if (!A) continue;
    for (const side of shuffle([1, -1])) for (const tilt of [0, -0.3, 0.3, -0.55]) {
      const dx = side * Math.cos(tilt), dz = Math.sin(tilt), te = 1 / Math.hypot(dx / A.rx, dz / A.rz);
      const ex = A.x + dx * te, ez = A.z + dz * te, gx = ex + dx * 0.6, gz = ez + dz * 0.6;
      const cx = ex + dx * (SEC.len + SEC.rx), cz = ez + dz * (SEC.len + SEC.rx), px = ex - dx * 1.4, pz = ez - dz * 1.4;
      const S = { x: cx, z: cz, rx: SEC.rx, rz: SEC.rz };
      const sdf = (x, z) => Math.max(ellipseSdf(S, x, z), SEC.hw - segDist(x, z, px, pz, cx, cz));
      // well away from the arena's own gates, every other room and corridor (and their walls), and out of the arena itself
      let ok = gates.every(g => Math.hypot(g.x - gx, g.z - gz) > 8);
      const bx0 = Math.min(px, cx - SEC.rx) - 3, bx1 = Math.max(px, cx + SEC.rx) + 3, bz0 = Math.min(pz, cz - SEC.rz) - 3, bz1 = Math.max(pz, cz + SEC.rz) + 3;
      for (let x = bx0; ok && x <= bx1; x += 0.6) for (let z = bz0; ok && z <= bz1; z += 0.6) {
        if (sdf(x, z) < -2.6 || ellipseSdf(A, x, z) > 0.5) continue;
        for (let k = 0; ok && k < rooms.length; k++) if (k !== ri && ellipseSdf(rooms[k], x, z) > -2.6) ok = false;
        if (ok && ellipseSdf(S, x, z) > -2 && ellipseSdf(A, x, z) > -1.6) ok = false;
        for (const c of cors) for (let q = 0; ok && q < c.pts.length - 1; q++) if (c.hw - segDist(x, z, c.pts[q][0], c.pts[q][1], c.pts[q + 1][0], c.pts[q + 1][1]) > -2.6) ok = false;
      }
      if (!ok) continue;
      const half = SEC.hw + 0.9, gi = gates.length;
      gates.push({ x: gx, z: gz, nx: dx, nz: dz, ax: gx - dz * half, az: gz + dx * half, bx: gx + dz * half, bz: gz - dx * half, half, closed: true, k: 1, room: ri, side: 'secret', secret: true });
      // the chests: a big locked one at the back, two small ones at the sides, all facing the tunnel
      const ux = -dz, uz = dx, yaw = Math.atan2(-dx, -dz);
      const chests = [
        { x: cx + dx * 2.3, z: cz + dz * 2.3, big: true, yaw, r: 0.85 },
        { x: cx + ux * 2.4 - dx * 0.5, z: cz + uz * 2.4 - dz * 0.5, big: false, yaw: Math.atan2(-ux * 0.7 - dx * 0.7, -uz * 0.7 - dz * 0.7), r: 0.6 },
        { x: cx - ux * 2.4 - dx * 0.5, z: cz - uz * 2.4 - dz * 0.5, big: false, yaw: Math.atan2(ux * 0.7 - dx * 0.7, uz * 0.7 - dz * 0.7), r: 0.6 }
      ];
      return { room: ri, gate: gi, x: cx, z: cz, rx: SEC.rx, rz: SEC.rz, dx, dz, gx, gz, ex, ez, cor: { pts: [[px, pz], [cx, cz]], hw: SEC.hw }, sdf, chests };
    }
  }
  return null;
}

// ---------- visuals ----------
const POOL_VS = `varying vec2 vP; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const POOL_FS = `uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform float time; varying vec2 vP; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float r = length(vUv - 0.5) * 2.;
  vec2 p = vP * 0.55;
  float a = n(p + vec2(time * 0.35, time * 0.2)) * 0.6 + n(p * 2.3 - vec2(time * 0.5, -time * 0.3)) * 0.4;
  float veins = smoothstep(0.42, 0.5, a) * smoothstep(0.6, 0.5, a);
  vec3 col = mix(c1, c0, smoothstep(0.25, 0.85, a));
  col += c2 * veins * 0.9;
  col = mix(col, c2, smoothstep(0.86, 0.97, r) * 0.8);
  gl_FragColor = vec4(col * 1.15, smoothstep(1., 0.94, r));
}`;
const GATE_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const GATE_FS = `uniform vec3 col; uniform float time; uniform float k; varying vec2 vUv;
void main(){ float s = fract(vUv.x * 6. - time * 0.8) ; float st = smoothstep(0.0, 0.1, s) * smoothstep(0.5, 0.35, s);
  float edge = smoothstep(0.75, 1., vUv.y) + smoothstep(0.25, 0., vUv.y) * 0.6;
  float a = (0.18 + st * 0.35 + edge * 0.5) * (1. - vUv.y * 0.65) * k;
  gl_FragColor = vec4(col * (1.2 + st), a); }`;

function crystalGeo(R, h, r, col, lean) {
  const c = new THREE.Color(col), base = c.clone().multiplyScalar(0.3), tip = c.clone().lerp(new THREE.Color('#ffffff'), 0.45);
  const g = merge([place(new THREE.CylinderGeometry(r * 0.85, r, h, 6, 1).toNonIndexed(), 0, h / 2, 0), place(new THREE.ConeGeometry(r * 0.85, r * 2.2, 6, 1).toNonIndexed(), 0, h + r * 1.1, 0)].map(x => { if (x.attributes.uv) x.deleteAttribute('uv'); return x; }));
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), top = h + r * 2.2, cc = new THREE.Color();
  for (let i = 0; i < n; i++) { cc.copy(base).lerp(tip, Math.pow(clamp(p.getY(i) / top, 0, 1), 0.8)); a.set([cc.r, cc.g, cc.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.rotateZ(lean[0]); g.rotateX(lean[1]);
  return g;
}
// flat-shaded colouring: dark at the bottom, light at the top. snow: faces that look up get the top colour (snow caps)
export function colorRock(g, c0, c1, c2, R, snow) {
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), C = new THREE.Color(c2), cc = new THREE.Color();
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  for (let i = 0; i < n; i += 3) {     // flat shaded: one colour per face
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, t = (y - y0) / (y1 - y0 || 1);
    cc.copy(B).lerp(A, clamp(t * 1.3, 0, 1));
    if (snow) {
      const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i), ux = p.getX(i + 1) - ax, uy = p.getY(i + 1) - ay, uz = p.getZ(i + 1) - az, vx = p.getX(i + 2) - ax, vy = p.getY(i + 2) - ay, vz = p.getZ(i + 2) - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, up = ny / (Math.hypot(nx, ny, nz) || 1);
      cc.lerp(C, clamp((up - 0.5) * 4, 0, 1) * clamp(t * 3 - 0.35, 0, 1));
    } else if (t > 0.72) cc.lerp(C, (t - 0.72) * 1.6);
    cc.multiplyScalar(0.9 + R() * 0.2);
    for (let k = 0; k < 3; k++) a.set([cc.r, cc.g, cc.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

// see-through walls: rock between the camera and your bean is cut away with a soft dithered edge
export const CUT = { p: { value: new THREE.Vector3() }, q: { value: new THREE.Vector3() }, c: { value: new THREE.Vector3() }, r: { value: 0 }, k: { value: 0 } };   // p, q: what must stay visible; k: the cut widens toward the camera (films)
function cutMat() {
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: toonGradient() });
  m.onBeforeCompile = sh => {
    sh.uniforms.uCutP = CUT.p; sh.uniforms.uCutQ = CUT.q; sh.uniforms.uCutC = CUT.c; sh.uniforms.uCutR = CUT.r; sh.uniforms.uCutK = CUT.k;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCutW; uniform vec3 uCutP; uniform vec3 uCutQ; uniform vec3 uCutC; uniform float uCutR; uniform float uCutK;
float cutLine(vec3 P) {
  vec3 d = P - uCutC; float L = length(d); vec3 n = d / max(L, 0.001); vec3 q = vCutW - uCutC; float t = dot(q, n);
  if (t <= 0.0 || t >= L - 0.9) return 0.0;
  float rr = uCutR + (L - t) * uCutK;
  return smoothstep(rr, rr * 0.5, length(q - n * t));
}`)
      .replace('void main() {', `void main() {
  if (uCutR > 0.0) {
    float k = max(cutLine(uCutP), cutLine(uCutQ)) * smoothstep(0.0, 0.35, vCutW.y);
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (k > ign * 0.92 + 0.04) discard;
  }`);
  };
  m.customProgramCacheKey = () => 'cutwall';
  return m;
}

export function buildMapScene(map, scene, gfx) {
  const th = map.th, R = rng(map.seed * 131 + 7), grp = new THREE.Group(); scene.add(grp);
  scene.background = new THREE.Color(th.bg); scene.fog = new THREE.Fog(th.bg, th.fogN, th.fogF);
  const { x0, z0, step, nx, nz } = map.grid, F = map.grid.F0 || map.grid.F, S = map.sample0 || map.sample, GR = map.grad0 || map.grad, anchors = [], decor = gfx.decor ?? 1;
  const SC = map.secret, secD = (x, z) => SC ? SC.sdf(x, z) : -99;     // the secret cave (the scene leaves room for it)
  const chunks = new Map(), chunk = (z, kind) => { const k = kind + ':' + Math.floor(z / 26); if (!chunks.has(k)) chunks.set(k, []); return chunks.get(k); };
  const gr = [0, 0];

  // floor: a grid mesh over everything near the walkable area, coloured with noise
  {
    const fs = 1.0, fx0 = x0, fz0 = z0, fnx = Math.ceil((nx * step) / fs), fnz = Math.ceil((nz * step) / fs);
    const pos = [], col = [], idx = [], vid = new Int32Array((fnx + 1) * (fnz + 1)).fill(-1);
    const cA = new THREE.Color(th.floor[0]), cB = new THREE.Color(th.floor[1]), cD = new THREE.Color(th.floor[2]), cc = new THREE.Color(), pc = new THREE.Color(th.pool[0]);
    const vert = (i, j) => {
      const k = j * (fnx + 1) + i; if (vid[k] >= 0) return vid[k];
      const x = fx0 + i * fs, z = fz0 + j * fs, f = S(x, z), n = fbm(x * 0.13, z * 0.13, 3);
      cc.copy(cA).lerp(cB, clamp((n - 0.35) * 2.2, 0, 1)); cc.lerp(cD, clamp(1 - f / 2.2, 0, 1) * 0.8);
      for (const o of map.obst) if (o.kind === 'pool') { const d = Math.hypot(x - o.x, z - o.z) - o.r; if (d < 2.5) cc.lerp(pc, clamp(1 - d / 2.5, 0, 1) * 0.28); }
      pos.push(x, (fbm(x * 0.4 + 9, z * 0.4, 2) - 0.5) * 0.12 - (f < -0.5 ? 0.15 : 0), z); col.push(cc.r, cc.g, cc.b);
      return (vid[k] = pos.length / 3 - 1);
    };
    for (let j = 0; j < fnz; j++) for (let i = 0; i < fnx; i++) {
      const x = fx0 + i * fs, z = fz0 + j * fs;
      if (Math.max(S(x, z), S(x + fs, z), S(x, z + fs), S(x + fs, z + fs)) < -2.8) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, T('#ffffff', { vc: true })); m.receiveShadow = true; grp.add(m);
  }

  // walls: rocks (or trees, snowy pines, gravestones) along the edge of the walkable area. South-facing (towards the camera) stays low.
  const used = new Set(), crystalSpots = [], SN = !!th.snow, _e = new THREE.Euler(), _p = new THREE.Vector3();
  const cr = [], wax = [];     // glowing bits (crystals, coral, flames, bulbs) and small lit props (candles, lamp posts, braziers)
  const rockCol = (g, top = th.rock[0]) => colorRock(g, top, th.rock[1], th.rock[2], R, SN);
  const stoneCol = g => colorRock(g, th.stone[0], th.stone[1], th.stone[2], R);
  const barkCol = g => colorRock(g, th.trunk, '#1e1410', '#4a382c', R);
  // a snowy pine: a trunk and three tiers of branches, each wearing a cap of snow
  const pine = (x, z, s, L) => {
    const h = (4.2 + R() * 2.8) * s, rot = R() * 6;
    L.push(barkCol(place(new THREE.CylinderGeometry(0.2 * s, 0.34 * s, h * 0.45, 6, 1).toNonIndexed(), x, h * 0.22, z)));
    for (let k = 0; k < 3; k++) {
      const r = (2.0 - k * 0.52) * s * (0.88 + R() * 0.24), ch = (2.1 - k * 0.32) * s, y = h * (0.22 + k * 0.21);
      L.push(colorRock(place(new THREE.ConeGeometry(r, ch, 8, 1).toNonIndexed(), x, y + ch / 2, z, 0, rot + k, 0), th.leaf[0], th.leaf[1], th.leaf[2], R));
      L.push(colorRock(place(new THREE.ConeGeometry(r * 0.68, ch * 0.6, 8, 1).toNonIndexed(), x, y + ch * 0.7 + 0.05, z, 0, rot + k, 0), '#dfe9f7', '#a9bad4', '#eef4fc', R));
    }
  };
  // a dead, leafless tree with crooked branches
  const deadTree = (x, z, s, L) => {
    const h = (3.4 + R() * 2.4) * s; _e.set((R() - 0.5) * 0.14, R() * 6, (R() - 0.5) * 0.14);
    L.push(barkCol(place(new THREE.CylinderGeometry(0.14 * s, 0.4 * s, h, 7, 3).toNonIndexed(), x, h / 2, z, _e.x, _e.y, _e.z)));
    for (let k = 0; k < 4; k++) {
      const y = h * (0.4 + k * 0.15), bl = (1.0 + R() * 1.1) * s * (1 - k * 0.14), g = new THREE.CylinderGeometry(0.03 * s, 0.1 * s, bl, 5, 1).toNonIndexed();
      g.translate(0, bl / 2, 0); _p.set(0, y - h / 2, 0).applyEuler(_e);
      L.push(barkCol(place(g, x + _p.x, h / 2 + _p.y, z + _p.z, 0, R() * TAU, 0.75 + R() * 0.6)));
    }
  };
  // a crooked gravestone facing the room (yaw), with a few carved lines and sometimes a dirt mound in front
  const gravestone = (x, z, yaw, s, L, mound) => {
    const w = (0.55 + R() * 0.25) * s, h = (0.7 + R() * 0.5) * s, d = 0.17 * s, kind = (R() * 3) | 0, parts = [], marks = [];
    if (kind === 2) {
      parts.push(place(new THREE.BoxGeometry(w * 1.3, 0.16 * s, d * 2.4).toNonIndexed(), 0, 0.08 * s, 0));
      parts.push(place(new THREE.BoxGeometry(w * 0.85, h, d).toNonIndexed(), 0, 0.16 * s + h / 2, 0));
    } else {
      parts.push(place(new THREE.BoxGeometry(w, h, d).toNonIndexed(), 0, h / 2, 0));
      if (kind === 0) parts.push(place(new THREE.CylinderGeometry(w / 2, w / 2, d * 0.97, 12, 1).toNonIndexed(), 0, h, 0, Math.PI / 2, 0, 0));
      else { const c = new THREE.ConeGeometry(w * 0.707, w * 0.42, 4, 1).toNonIndexed(); c.rotateY(Math.PI / 4); c.scale(1, 1, d / w); c.translate(0, h + w * 0.21, 0); parts.push(c); }
    }
    for (let k = 0; k < 2 + (kind !== 2 ? 1 : 0); k++) marks.push(place(new THREE.BoxGeometry(w * (k ? 0.42 : 0.55), 0.045 * s, 0.02).toNonIndexed(), 0, h * (0.78 - k * 0.14) + (kind === 2 ? 0.16 * s : 0), d / 2 + 0.008));
    const g = merge([colorRock(merge(parts), th.stone[0], th.stone[1], th.stone[2], R), colorRock(merge(marks), '#24242a', '#1c1c22', '#24242a', R)]);
    L.push(place(g, x, -0.05, z, (R() - 0.5) * 0.22, yaw + (R() - 0.5) * 0.35, (R() - 0.5) * 0.22));
    if (mound) L.push(colorRock(place(rockGeo(0.62, (R() * 99999) | 0, 0, 0.18), x + Math.sin(yaw) * 1.05, 0.0, z + Math.cos(yaw) * 1.05, 0, yaw, 0, 0.75, 1, 1.4), '#3d3328', '#2a231b', '#4a3f32', R));
  };
  // a ruined stone wall section facing the room (yaw): staggered blocks, some missing near the top
  const cryptWall = (x, z, yaw, w, h, L) => {
    const parts = [], rows = Math.max(1, Math.round(h / 0.42)), bh = h / rows, n = 3, bw = w / n;
    for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
      if (r > 0 && R() < 0.1 * r) continue;
      parts.push(place(new THREE.BoxGeometry(bw * 0.95, bh * 0.93, 0.62 + R() * 0.1).toNonIndexed(), -w / 2 + (k + 0.5) * bw + (r % 2 ? 0.25 : -0.25) * bw, r * bh + bh / 2, (R() - 0.5) * 0.06, 0, (R() - 0.5) * 0.07, 0));
    }
    L.push(place(colorRock(merge(parts), th.stone[0], th.stone[1], th.stone[2], R), x, 0, z, 0, yaw, 0));
  };
  // a little crypt with a pointed roof and a dark doorway
  const crypt = (x, z, yaw, s, L) => {
    const w = 2.6 * s, d = 2.2 * s, h = 2.2 * s, roof = new THREE.CylinderGeometry(0.01, w * 0.78, 1.1 * s, 4, 1).toNonIndexed();
    roof.rotateY(Math.PI / 4); roof.scale(1, 1, d / w); roof.translate(0, h + 0.55 * s, 0);
    const body = colorRock(merge([place(new THREE.BoxGeometry(w, h, d).toNonIndexed(), 0, h / 2, 0), roof, place(new THREE.BoxGeometry(w * 1.12, 0.3 * s, d * 1.12).toNonIndexed(), 0, 0.15 * s, 0)]), th.stone[0], th.stone[1], th.stone[2], R);
    const door = colorRock(place(new THREE.BoxGeometry(w * 0.34, h * 0.62, 0.06).toNonIndexed(), 0, h * 0.31 + 0.3 * s, d / 2 + 0.02), '#0e0c14', '#0a0910', '#0e0c14', R);
    L.push(place(merge([body, door]), x, 0, z, 0, yaw, 0));
  };
  // ----- the five harder dungeons: temple ruins, a factory, a desert tomb, a storm tower and the void -----
  const ni = g => g.index ? g.toNonIndexed() : g;
  const metalCol = g => colorRock(g, th.metal[0], th.metal[1], th.metal[2], R);
  const brassCol = g => colorRock(g, th.brass[0], th.brass[1], th.brass[2], R);
  const goldCol = g => colorRock(g, th.gold[0], th.gold[1], th.gold[2], R);
  const emitters = [];     // spots that puff smoke or flicker with flames (world.js spawns the particles near the action)
  const kelp = [];         // swaying kelp ribbons (their own material)
  // a column on a plinth: whole with a capital, or broken off with a jagged top; bands: gold rings (the tomb)
  const column = (x, z, r, h, broken, L, col = stoneCol, bands = 0) => {
    const parts = [place(ni(new THREE.BoxGeometry(r * 2.5, 0.3, r * 2.5)), 0, 0.15, 0)];
    const sh = ni(new THREE.CylinderGeometry(r * 0.9, r, h, 10, broken ? 3 : 1));
    if (broken) { const q = sh.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > h / 2 - 0.01) q.setY(i, q.getY(i) + (fbm(q.getX(i) * 3 + x, q.getZ(i) * 3 + z, 2) - 0.5) * r * 1.8); sh.computeVertexNormals(); }
    parts.push(place(sh, 0, 0.3 + h / 2, 0));
    if (!broken) { parts.push(place(ni(new THREE.CylinderGeometry(r * 1.22, r * 0.92, 0.26, 10, 1)), 0, 0.3 + h + 0.13, 0)); parts.push(place(ni(new THREE.BoxGeometry(r * 2.6, 0.3, r * 2.6)), 0, 0.3 + h + 0.41, 0)); }
    const out = [col(merge(parts))];
    for (let k = 0; k < bands; k++) { const y = 0.3 + h * (0.2 + k * 0.32); if (y < 0.3 + h - 0.3) out.push(goldCol(place(ni(new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.16, 10, 1)), 0, y, 0))); }
    L.push(place(merge(out), x, 0, z, 0, R() * TAU, 0));
  };
  // glowing branching coral (the temple's light instead of crystals)
  const _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  const coral = (x, y, z, s, col, out) => {
    const parts = [];
    const branch = (px, py, pz, dx, dy, dz, len, r, depth) => {
      _d.set(dx, dy, dz).normalize(); const g = new THREE.CylinderGeometry(r * 0.7, r, len, 5, 1, true); g.translate(0, len / 2, 0); _q.setFromUnitVectors(_up, _d); g.applyQuaternion(_q); g.translate(px, py, pz); parts.push(ni(g));
      const ex = px + _d.x * len, ey = py + _d.y * len, ez = pz + _d.z * len, bx = _d.x, bz = _d.z;
      if (depth <= 0) { parts.push(ni(new THREE.SphereGeometry(r * 1.15, 5, 3).translate(ex, ey, ez))); return; }
      const n = 2 + ((R() * 2) | 0);
      for (let k = 0; k < n; k++) { const a = R() * TAU; branch(ex, ey, ez, bx * 0.6 + Math.cos(a) * 0.75, 1, bz * 0.6 + Math.sin(a) * 0.75, len * (0.6 + R() * 0.25), r * 0.72, depth - 1); }
    };
    branch(x, y, z, (R() - 0.5) * 0.4, 1, (R() - 0.5) * 0.4, (0.35 + R() * 0.25) * s, 0.07 * s, R() < 0.35 ? 2 : 1);
    const g = merge(parts), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c = new THREE.Color(col), base = c.clone().multiplyScalar(0.4), tip = c.clone().lerp(new THREE.Color('#ffffff'), 0.4), cc = new THREE.Color();
    for (let i = 0; i < n; i++) { cc.copy(base).lerp(tip, clamp((p.getY(i) - y) / (1.2 * s), 0, 1)); a.set([cc.r, cc.g, cc.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
    out.push(g);
  };
  // a kelp ribbon, curling a little; it sways with the water (see the kelp material below)
  const kelpAt = (x, z, h) => {
    const w = 0.2 + R() * 0.16, g = new THREE.PlaneGeometry(w, h, 1, 6), p = g.attributes.position, ph = R() * TAU, amp = 0.2 + R() * 0.3;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setXYZ(i, p.getX(i) * (1 - t * 0.55) + Math.sin(ph + t * 3.2) * amp * t, t * h, Math.cos(ph + t * 2.1) * amp * 0.5 * t); }
    g.computeVertexNormals();
    kelp.push(colorRock(place(ni(g), x, 0, z, 0, R() * TAU, 0), th.kelp[0], th.kelp[1], th.kelp[2], R));
  };
  // a lump of brain coral (lit, not glowing)
  const coralLump = (x, z, r, L) => { const g = rockGeo(r, (R() * 99999) | 0, 1, 0.75 + R() * 0.4); place(g, x, r * 0.3, z, 0, R() * TAU, 0); L.push(colorRock(g, R() < 0.5 ? '#e86a7a' : '#e8964a', '#3a2430', '#ffd8c8', R)); };
  // an iron wall plate with two bands; sometimes a brass pipe runs along in front of it
  const ironWall = (x, z, yaw, w, h, L, pipe) => {
    const parts = [place(ni(new THREE.BoxGeometry(w, h, 0.55)), 0, h / 2, 0)];
    for (const y of [0.32, 0.78]) if (h * y < h - 0.12) parts.push(place(ni(new THREE.BoxGeometry(w * 1.03, 0.1, 0.64)), 0, h * y, 0));
    const out = [metalCol(merge(parts))];
    if (pipe) out.push(brassCol(place(ni(new THREE.CylinderGeometry(0.14, 0.14, w * 1.2, 8, 1)), 0, Math.min(h * 0.55, 1.5), 0.44, 0, 0, Math.PI / 2)));
    L.push(place(merge(out), x, 0, z, 0, yaw + (R() - 0.5) * 0.08, 0));
  };
  // a gear wheel lying flat (axis = y): the wheel, its teeth and a hub
  const gearGeo = (r, t, teeth) => {
    const parts = [ni(new THREE.CylinderGeometry(r, r, t, 18, 1)), ni(new THREE.CylinderGeometry(r * 0.32, r * 0.32, t * 1.7, 8, 1)), ni(new THREE.CylinderGeometry(r * 0.72, r * 0.72, t * 1.25, 18, 1))];
    for (let k = 0; k < teeth; k++) { const a = k / teeth * TAU; parts.push(place(ni(new THREE.BoxGeometry(r * 0.26, t, r * 0.24)), Math.cos(a) * r * 1.05, 0, Math.sin(a) * r * 1.05, 0, -a, 0)); }
    return merge(parts);
  };
  const chimney = (x, z, s, L) => {
    const h = (6 + R() * 4) * s, r = (0.55 + R() * 0.2) * s;
    L.push(metalCol(merge([place(ni(new THREE.CylinderGeometry(r * 0.85, r, h, 10, 1)), 0, h / 2, 0), place(ni(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.35 * s, 10, 1)), 0, h - 0.1, 0), place(ni(new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.22 * s, 10, 1)), 0, h * 0.45, 0)]).translate(x, 0, z)));
    emitters.push({ x, y: h + 0.2, z, kind: 'smoke', s });
  };
  const boiler = (x, z, yaw, s, L) => {
    const r = (0.9 + R() * 0.4) * s, len = (2.6 + R() * 1.2) * s, y = r + 0.25;
    const tank = metalCol(place(ni(new THREE.CylinderGeometry(r, r, len, 12, 1)), 0, y, 0, 0, 0, Math.PI / 2));
    const bands = brassCol(merge([-0.3, 0.05, 0.4].map(u => place(ni(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.16 * s, 12, 1)), u * len, y, 0, 0, 0, Math.PI / 2))));
    const legs = metalCol(merge([-0.32, 0.32].map(u => place(ni(new THREE.BoxGeometry(0.3 * s, y, r * 1.4)), u * len, y / 2, 0))));
    L.push(place(merge([tank, bands, legs]), x, 0, z, 0, yaw, 0));
  };
  const pipes = (x, z, s, L) => {
    for (let k = 0; k < 2 + ((R() * 2) | 0); k++) { const h = (3 + R() * 3.5) * s, r = (0.16 + R() * 0.14) * s, px = x + (R() - 0.5) * 1.6, pz = z + (R() - 0.5) * 1.6; L.push((k % 2 ? brassCol : metalCol)(merge([place(ni(new THREE.CylinderGeometry(r, r, h, 8, 1)), px, h / 2, pz), place(ni(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.16, 8, 1)), px, h * 0.6, pz)]))); }
  };
  // the factory's machines in the arenas: a riveted block, a tank, a gear on top, pipes and a glowing furnace window
  const machine = (o, L) => {
    const yaw = R() * TAU, b = o.r * 1.7, h = 1.1 + R() * 0.4;
    const base = metalCol(merge([place(ni(new THREE.BoxGeometry(b, h, b)), 0, h / 2, 0), place(ni(new THREE.BoxGeometry(b * 1.08, 0.12, b * 1.08)), 0, h * 0.75, 0)]));
    const tank = metalCol(place(ni(new THREE.CylinderGeometry(o.r * 0.55, o.r * 0.6, 1.5, 12, 1)), 0, h + 0.75, 0));
    const gear = brassCol(gearGeo(o.r * 0.72, 0.2, 10).translate(0, h + 1.6, 0));
    const pp = brassCol(merge([place(ni(new THREE.CylinderGeometry(0.09, 0.09, h + 1.2, 6, 1)), b * 0.45, (h + 1.2) / 2, b * 0.3), place(ni(new THREE.CylinderGeometry(0.09, 0.09, h + 0.9, 6, 1)), -b * 0.45, (h + 0.9) / 2, -b * 0.2)]));
    L.push(place(merge([base, tank, gear, pp]), o.x, 0, o.z, 0, yaw, 0));
    cr.push(tint(place(new THREE.BoxGeometry(b * 0.46, h * 0.3, 0.05), o.x + Math.sin(yaw) * (b / 2 + 0.03), h * 0.42, o.z + Math.cos(yaw) * (b / 2 + 0.03), 0, yaw, 0), th.glow[0]));
    anchors.push({ x: o.x + Math.sin(yaw) * b, y: 1.2, z: o.z + Math.cos(yaw) * b, col: new THREE.Color(th.glow[0]), i: 2.4, d: 8 });
  };
  const obelisk = (x, z, s, L) => {
    const h = (2.8 + R() * 1.8) * s, w = 0.5 * s;
    const body = stoneCol(merge([place(ni(new THREE.BoxGeometry(w * 2.3, 0.36 * s, w * 2.3)), 0, 0.18 * s, 0), place(ni(new THREE.CylinderGeometry(w * 0.52, w * 0.75, h, 4, 1)), 0, 0.36 * s + h / 2, 0, 0, Math.PI / 4, 0)]));
    const tip = goldCol(place(ni(new THREE.ConeGeometry(w * 0.52, w * 0.85, 4, 1)), 0, 0.36 * s + h + w * 0.42, 0, 0, Math.PI / 4, 0));
    L.push(place(merge([body, tip]), x, 0, z, 0, R() * TAU, 0));
  };
  const dune = (x, z, r, L) => { const g = rockGeo(r, (R() * 99999) | 0, 1, 0.3); place(g, x, r * 0.04, z, 0, R() * TAU, 0); L.push(colorRock(g, th.stone[2], th.floor[2], '#f4dcaa', R)); };
  const pyramid = (x, z, r, L) => { const h = r * (0.85 + R() * 0.2); L.push(colorRock(place(ni(new THREE.ConeGeometry(r, h, 4, 3)), x, h / 2 - 0.3, z, 0, Math.PI / 4 + (R() - 0.5) * 0.4, 0), th.stone[0], th.stone[1], th.stone[2], R)); };
  // a lightning rod with coils and a glowing tip (the storm tower)
  const rod = (x, z, h, L) => {
    L.push(metalCol(merge([place(ni(new THREE.CylinderGeometry(0.05, 0.12, h, 6, 1)), 0, h / 2, 0), ...[0, 1, 2].map(k => place(ni(new THREE.TorusGeometry(0.24 - k * 0.05, 0.035, 5, 12)), 0, h * (0.5 + k * 0.13), 0, Math.PI / 2, 0, 0))]).translate(x, 0, z)));
    cr.push(tint(place(new THREE.SphereGeometry(0.15, 8, 6), x, h + 0.08, z), '#c8f6ff'));
    anchors.push({ x, y: h, z, col: new THREE.Color('#8ae8ff'), i: 2.2, d: 7 });
  };
  // the storm tower's pylons in the arenas: a stone base, a metal mast with coils and a glowing orb
  const pylon = (o, L) => {
    const h = 3.2 + R() * 1.2;
    L.push(rockCol(place(ni(new THREE.CylinderGeometry(o.r * 0.9, o.r * 1.1, 0.7, 8, 1)), o.x, 0.35, o.z)));
    L.push(metalCol(merge([place(ni(new THREE.CylinderGeometry(0.16, 0.26, h, 8, 1)), 0, 0.7 + h / 2, 0), ...[0, 1, 2, 3].map(k => place(ni(new THREE.TorusGeometry(o.r * (0.62 - k * 0.1), 0.06, 6, 16)), 0, 0.7 + h * (0.35 + k * 0.17), 0, Math.PI / 2, 0, 0))]).translate(o.x, 0, o.z)));
    cr.push(tint(place(new THREE.SphereGeometry(0.34, 12, 8), o.x, 0.7 + h + 0.25, o.z), '#dff8ff'));
    anchors.push({ x: o.x, y: h + 1, z: o.z + 0.5, col: new THREE.Color('#8ae8ff'), i: 4.5, d: 10 });
  };
  // the void: islands of rock floating in the dark, obsidian shards, hovering monoliths
  const island = (x, z, y, r, L) => {
    const top = rockGeo(r, (R() * 99999) | 0, 1, 0.42); place(top, x, y, z, 0, R() * TAU, 0);
    const hh = r * (1.3 + R() * 0.8), bot = ni(new THREE.ConeGeometry(r * 0.8, hh, 7, 2)); bot.rotateX(Math.PI); place(bot, x, y - 0.1 - hh / 2, z, 0, R() * TAU, 0);
    L.push(rockCol(top)); L.push(colorRock(bot, th.rock[0], th.rock[1], th.rock[1], R));
  };
  const shards = (x, z, s, L) => {
    const n = 2 + ((R() * 3) | 0);
    for (let k = 0; k < n; k++) { const h = (1.1 + R() * 2.2) * s, r = (0.22 + R() * 0.2) * s, g = crystalGeo(R, h, r, th.rock[2], [(R() - 0.5) * 0.7, (R() - 0.5) * 0.7]); g.translate(x + (R() - 0.5) * 1.2 * s, 0, z + (R() - 0.5) * 1.2 * s); L.push(g); }
  };
  const monolith = (o, L) => {
    const h = 2.6 + R() * 1.2, w = o.r * 0.8, yaw = R() * TAU;
    L.push(colorRock(place(ni(new THREE.BoxGeometry(w, h, w * 0.62)), o.x, 0.55 + h / 2, o.z, 0, yaw, 0), th.rock[2], th.rock[1], '#b8a0ff', R));
    cr.push(tint(place(new THREE.TorusGeometry(o.r * 0.95, 0.05, 4, 32), o.x, 0.08, o.z, Math.PI / 2, 0, 0), th.glow[0]));
    cr.push(tint(place(new THREE.TorusGeometry(o.r * 0.68, 0.035, 4, 24), o.x, 0.08, o.z, Math.PI / 2, 0, 0), th.glow[1]));
    for (let k = 0; k < 3; k++) { const a = yaw + k * TAU / 3 + 0.5, g = crystalGeo(R, 0.35, 0.09, th.glow[k % 2], [(R() - 0.5) * 0.6, (R() - 0.5) * 0.6]); g.translate(o.x + Math.cos(a) * o.r * 1.15, 0.9 + R() * 1.6, o.z + Math.sin(a) * o.r * 1.15); cr.push(g); }
    anchors.push({ x: o.x, y: 1, z: o.z + 0.6, col: new THREE.Color(th.glow[0]), i: 3.5, d: 8 });
  };
  const battlement = (x, z, yaw, w, h, L, rune) => {
    const parts = [place(ni(new THREE.BoxGeometry(w, h, 0.6)), 0, h / 2, 0), place(ni(new THREE.BoxGeometry(w * 1.04, 0.16, 0.7)), 0, h - 0.08, 0)];
    if (h > 1) for (const o of [-0.34, 0.34]) parts.push(place(ni(new THREE.BoxGeometry(w * 0.26, 0.42, 0.62)), o * w, h + 0.21, 0));
    L.push(place(colorRock(merge(parts), th.rock[0], th.rock[1], th.rock[2], R), x, 0, z, 0, yaw + (R() - 0.5) * 0.06, 0));
    if (rune) cr.push(tint(place(new THREE.BoxGeometry(w * 0.66, 0.07, 0.04), x + Math.sin(yaw) * 0.32, h * 0.55, z + Math.cos(yaw) * 0.32, 0, yaw, 0), th.glow[0]));
  };
  const wallPiece = (x, z, nX, nZ, outer) => {
    const south = nZ < -0.42, Rk = R();     // the floor is north of this piece: it stands between the camera and the room
    if (th.walls === 'tree' && (outer || (!south && Rk < 0.55))) {
      if (south) return;
      const h = 3.2 + R() * 2.6, tr = 0.32 + R() * 0.2, L = chunk(z, 'w');
      L.push(colorRock(place(new THREE.CylinderGeometry(tr * 0.7, tr * 1.25, h, 7, 2).toNonIndexed(), x, h / 2, z, (R() - 0.5) * 0.15, R() * 6, (R() - 0.5) * 0.15), th.trunk, '#1e1410', '#4a382c', R));
      for (let k = 0; k < 3; k++) { const cr = 1.5 + R() * 1.1; L.push(colorRock(place(rockGeo(cr, (R() * 9999) | 0, 1, 0.75), x + (R() - 0.5) * 1.6, h + (R() - 0.2) * 1.2, z + (R() - 0.5) * 1.6 - 0.5), th.leaf[k % 3], th.leaf[2], th.leaf[1], R)); }
      return;
    }
    if (th.walls === 'pine' && !south && Rk < (outer ? 0.72 : 0.26)) {
      const k = outer ? 0 : 1.4, px = x - nX * k, pz = z - nZ * k;
      pine(px, pz, outer ? 1 + R() * 0.25 : 0.72 + R() * 0.2, chunk(pz, 'w')); return;
    }
    if (th.walls === 'grave') {
      const yaw = Math.atan2(nX, nZ);
      if (outer) {     // behind the walls: dead trees, crypts and dark hedges
        const L = chunk(z, 'w');
        if (Rk < 0.4) deadTree(x, z, 1 + R() * 0.3, L);
        else if (Rk < 0.56) crypt(x, z, yaw, 0.85 + R() * 0.3, L);
        else { const r = 1.7 + R() * 1.2, g = rockGeo(r, (R() * 99999) | 0, 1, 0.9 + R() * 0.5); place(g, x, r * 0.4, z, 0, R() * TAU, 0); L.push(colorRock(g, th.hedge[0], th.hedge[1], th.hedge[2], R)); }
        return;
      }
      // the edge of the yard: a ruined stone wall (low on the camera side), gravestones in front of it
      const wx = x - nX * 0.55, wz = z - nZ * 0.55, L = chunk(wz, 'w');
      cryptWall(wx, wz, yaw, 2.2, south ? 0.42 + R() * 0.3 : 1.15 + R() * 1.0, L);
      if (R() < (south ? 0.25 : 0.6)) gravestone(x + nX * 0.35, z + nZ * 0.35, yaw, south ? 0.8 : 1.15, L, !south && R() < 0.4);
      if (!south && R() < 0.1 * decor) crystalSpots.push([x + nX * 0.45, z + nZ * 0.45, 0.7]);
      return;
    }
    const W = th.walls, yaw = Math.atan2(nX, nZ);
    if (W === 'temple') {
      if (outer) {     // behind the walls: tall columns, coral heads and kelp
        const L = chunk(z, 'w');
        if (Rk < 0.36) column(x, z, 0.55 + R() * 0.2, 3.2 + R() * 2.6, R() < 0.45, L);
        else if (Rk < 0.62) coralLump(x, z, 1.2 + R() * 1.1, L);
        else { const r = 1.6 + R() * 1.2, g = rockGeo(r, (R() * 99999) | 0, 1, 1 + R() * 0.5); place(g, x, r * 0.4, z, 0, R() * TAU, 0); L.push(rockCol(g, th.rock[1])); }
        for (let k = 0; k < 3; k++) if (R() < 0.75 * decor) kelpAt(x + (R() - 0.5) * 2.4, z + (R() - 0.5) * 2.4, 3 + R() * 3.5);
        return;
      }
      // the edge of the halls: old stone walls (low on the camera side), a broken column now and then, kelp and coral
      const wx = x - nX * 0.55, wz = z - nZ * 0.55, L = chunk(wz, 'w');
      cryptWall(wx, wz, yaw, 2.2, south ? 0.42 + R() * 0.3 : 1.2 + R() * 1.4, L);
      if (!south && R() < 0.15) column(x - nX * 0.15, z - nZ * 0.15, 0.42, 1.6 + R() * 2.2, R() < 0.7, L);
      if (!south && R() < 0.45 * decor) kelpAt(x + nX * 0.4 + (R() - 0.5), z + nZ * 0.4 + (R() - 0.5), 1.4 + R() * 2.4);
      if (!south && R() < 0.24 * decor) crystalSpots.push([x + nX * 0.45, z + nZ * 0.45, 0.8 + R() * 0.4]);
      return;
    }
    if (W === 'factory') {
      if (outer) {     // behind the walls: giant gears, chimneys, boilers and pipes
        const L = chunk(z, 'w');
        if (Rk < 0.3) { const r = 1.3 + R() * 1.3, g = gearGeo(r, 0.35, 12 + ((R() * 6) | 0)); g.rotateX(Math.PI / 2); L.push(brassCol(place(g, x, r * 0.85, z, 0, yaw + (R() - 0.5) * 0.5, 0))); }
        else if (Rk < 0.48) chimney(x, z, 1, L);
        else if (Rk < 0.72) boiler(x, z, yaw + Math.PI / 2, 1, L);
        else pipes(x, z, 1, L);
        return;
      }
      const wx = x - nX * 0.5, wz = z - nZ * 0.5, L = chunk(wz, 'w');
      ironWall(wx, wz, yaw, 2.1, south ? 0.45 + R() * 0.25 : 1.4 + R() * 1.4, L, !south && R() < 0.4);
      if (!south && R() < 0.2 * decor) crystalSpots.push([x + nX * 0.45, z + nZ * 0.45, 0.85 + R() * 0.3]);
      return;
    }
    if (W === 'tomb') {
      if (outer) {     // behind the walls: obelisks, columns with gold bands and sand dunes
        const L = chunk(z, 'w');
        if (Rk < 0.28) obelisk(x, z, 1 + R() * 0.4, L);
        else if (Rk < 0.46) column(x, z, 0.55, 2.8 + R() * 2.4, R() < 0.5, L, stoneCol, 2);
        else dune(x, z, 2.2 + R() * 1.6, L);
        return;
      }
      const wx = x - nX * 0.55, wz = z - nZ * 0.55, L = chunk(wz, 'w');
      cryptWall(wx, wz, yaw, 2.2, south ? 0.42 + R() * 0.3 : 1.3 + R() * 1.3, L);
      if (!south && R() < 0.1) obelisk(x - nX * 0.1, z - nZ * 0.1, 0.6, L);
      if (!south && R() < 0.2 * decor) crystalSpots.push([x + nX * 0.5, z + nZ * 0.5, 0.9 + R() * 0.3]);
      return;
    }
    if (W === 'spire' && outer) {     // tall sharp spires of black rock, now and then a lightning rod
      const L = chunk(z, 'w'), r = 1.1 + R() * 1.1, g = rockGeo(r, (R() * 99999) | 0, gfx.decor < 0.6 ? 0 : 1, 2.2 + R() * 2.2);
      place(g, x, r * 0.9, z, (R() - 0.5) * 0.2, R() * TAU, (R() - 0.5) * 0.2); L.push(rockCol(g, th.rock[1]));
      if (R() < 0.16) rod(x + (R() - 0.5), z + (R() - 0.5), 5 + R() * 3, L);
      return;
    }
    if (W === 'spire' && !outer && Rk < 0.7) {    // the edge of a storm deck: dark battlements (low on the camera side)
      const wx = x - nX * 0.5, wz = z - nZ * 0.5, L = chunk(wz, 'w');
      battlement(wx, wz, yaw, 2.2, south ? 0.45 + R() * 0.25 : 1.3 + R() * 1.0, L, !south && R() < 0.4);
      if (!south && R() < 0.07) rod(x - nX * 0.1, z - nZ * 0.1, 3.4 + R() * 1.6, L);
      return;
    }
    if (W === 'void' && outer) {      // islands floating above the edge, obsidian shards
      const L = chunk(z, 'w');
      if (Rk < 0.4) island(x, z, 2.5 + R() * 4.5, 1.2 + R() * 1.4, L); else shards(x, z, 1.3, L);
      return;
    }
    const r = outer ? 2.0 + R() * 1.4 : 1.2 + R() * 1.3, sq = south ? 0.32 + R() * 0.22 : outer ? 1.7 + R() * 1.3 : 1.05 + R() * 1.0;
    const px = x - nX * r * 0.45, pz = z - nZ * r * 0.45, L = chunk(pz, 'w');
    const g = rockGeo(r, (R() * 99999) | 0, outer && gfx.decor < 0.6 ? 0 : 1, sq); place(g, px, r * sq * 0.42, pz, 0, R() * TAU, 0);
    L.push(rockCol(g, outer ? th.rock[1] : th.rock[0]));
    if (!south && !outer && R() < (th.walls === 'grave' ? 0.12 : SN ? 0.16 : 0.3) * decor) crystalSpots.push([x + nX * 0.35, z + nZ * 0.35, 0.9 + R() * 0.5]);
    if (W === 'spire' && !south && !outer && R() < 0.08) rod(x - nX * 0.2, z - nZ * 0.2, 3.2 + R() * 1.6, L);
    if (W === 'void' && !south && !outer && R() < 0.45) shards(x - nX * 0.25, z - nZ * 0.25, 0.75 + R() * 0.4, L);
  };
  const cell = 1.9;
  for (let j = 0; j < nz; j += 2) for (let i = 0; i < nx; i += 2) {
    const f = F[j * nx + i]; if (f > -0.15 || f < -1.3) continue;
    const x = x0 + i * step, z = z0 + j * step, key = Math.floor(x / cell) + ',' + Math.floor(z / cell);
    if (used.has(key) || secD(x, z) > -0.9) continue; used.add(key);     // a gap where the cracked wall goes
    GR(x, z, gr); wallPiece(x, z, gr[0], gr[1], false);
  }
  const used2 = new Set();
  for (let j = 0; j < nz; j += 3) for (let i = 0; i < nx; i += 3) {
    const f = F[j * nx + i]; if (f > -2.6 || f < -4.2) continue;
    const x = x0 + i * step, z = z0 + j * step, key = Math.floor(x / 3.2) + ',' + Math.floor(z / 3.2);
    if (used2.has(key) || R() > 0.55 + decor * 0.45 || secD(x, z) > -2.2) continue; used2.add(key);
    GR(x, z, gr); if (gr[1] < -0.42) continue;
    wallPiece(x, z, gr[0], gr[1], true);
  }
  // pillars and pools inside rooms
  const pools = [];
  for (const o of map.obst) {
    const L = chunk(o.z, 'w');
    if (o.kind === 'pillar') {
      if (th.walls === 'tree') {     // a dead twisted tree stump with glowing fungus
        const h = 2.6 + R() * 1.4;
        L.push(colorRock(place(new THREE.CylinderGeometry(o.r * 0.55, o.r * 0.95, h, 8, 3).toNonIndexed(), o.x, h / 2, o.z, 0, R() * 3, 0), th.trunk, '#1e1410', '#4a382c', R));
        for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + R(); L.push(colorRock(place(new THREE.CylinderGeometry(0.12, 0.3, o.r * 1.6, 5, 1).toNonIndexed(), o.x + Math.cos(a) * o.r * 0.9, 0.2, o.z + Math.sin(a) * o.r * 0.9, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2), th.trunk, '#1e1410', '#4a382c', R)); }
        crystalSpots.push([o.x, o.z + o.r * 0.6, 0.7, h * 0.6]);
      } else if (th.walls === 'temple') {   // a temple column (often broken) with coral and kelp at its foot
        column(o.x, o.z, o.r * 0.62, 2.4 + R() * 1.8, R() < 0.45, L);
        crystalSpots.push([o.x + (R() - 0.5) * o.r, o.z + o.r * 1.05, 0.75, 0]);
        for (let k = 0; k < 3; k++) if (R() < 0.8 * decor) { const a = R() * TAU; kelpAt(o.x + Math.cos(a) * o.r * 1.15, o.z + Math.sin(a) * o.r * 1.15, 1.4 + R() * 1.8); }
      } else if (th.walls === 'factory') machine(o, L);
      else if (th.walls === 'tomb') {        // a sandstone column with gold bands and a brazier beside it
        column(o.x, o.z, o.r * 0.6, 2.4 + R() * 1.6, R() < 0.3, L, stoneCol, 2);
        crystalSpots.push([o.x + (R() - 0.5) * o.r * 0.6, o.z + o.r * 1.1, 0.85, 0]);
      } else if (th.walls === 'spire') pylon(o, L);
      else if (th.walls === 'void') monolith(o, L);
      else if (th.walls === 'grave') {
        const yaw = R() * TAU;
        if (R() < 0.6) {     // an obelisk on two steps, candles on the top step
          const sh = 2.8 + R() * 1.4, w = o.r * 0.95;
          L.push(stoneCol(place(new THREE.BoxGeometry(o.r * 1.6, 0.36, o.r * 1.6).toNonIndexed(), o.x, 0.18, o.z, 0, yaw, 0)));
          L.push(stoneCol(place(new THREE.BoxGeometry(o.r * 1.22, 0.32, o.r * 1.22).toNonIndexed(), o.x, 0.52, o.z, 0, yaw, 0)));
          L.push(stoneCol(place(new THREE.CylinderGeometry(w * 0.36, w * 0.56, sh, 4, 3).toNonIndexed(), o.x, 0.68 + sh / 2, o.z, 0, yaw + Math.PI / 4, 0)));
          L.push(stoneCol(place(new THREE.ConeGeometry(w * 0.36, w * 0.5, 4, 1).toNonIndexed(), o.x, 0.68 + sh + w * 0.25, o.z, 0, yaw + Math.PI / 4, 0)));
          crystalSpots.push([o.x + Math.sin(yaw) * o.r * 0.5, o.z + Math.cos(yaw) * o.r * 0.5, 0.65, 0.68]);
        } else {             // a broken column with rubble around it
          const sh = 1.6 + R() * 1.6, col = new THREE.CylinderGeometry(o.r * 0.6, o.r * 0.68, sh, 10, 4).toNonIndexed(), q = col.attributes.position;
          for (let i = 0; i < q.count; i++) if (q.getY(i) > sh / 2 - 0.01) q.setY(i, q.getY(i) + (fbm(q.getX(i) * 2.6 + o.x, q.getZ(i) * 2.6 + o.z, 2) - 0.5) * 1.1);
          col.computeVertexNormals();
          L.push(stoneCol(place(new THREE.CylinderGeometry(o.r * 0.95, o.r * 1.05, 0.4, 10, 1).toNonIndexed(), o.x, 0.2, o.z, 0, yaw, 0)));
          L.push(stoneCol(place(col, o.x, 0.4 + sh / 2, o.z, (R() - 0.5) * 0.08, yaw, (R() - 0.5) * 0.08)));
          for (let k = 0; k < 3; k++) { const a = R() * TAU, rr = 0.25 + R() * 0.25, g2 = rockGeo(rr, (R() * 99999) | 0, 0, 0.7); place(g2, o.x + Math.cos(a) * o.r * 1.15, rr * 0.3, o.z + Math.sin(a) * o.r * 1.15, 0, R() * 6, 0); L.push(stoneCol(g2)); }
          crystalSpots.push([o.x + Math.sin(yaw) * o.r * 1.1, o.z + Math.cos(yaw) * o.r * 1.1, 0.6, 0]);
        }
      } else {
        const g = rockGeo(o.r * 1.05, (R() * 99999) | 0, 1, 0.95 + R() * 0.3); place(g, o.x, o.r * 0.42, o.z, 0, R() * TAU, 0);
        L.push(rockCol(g));
        for (let k = 0; k < 2; k++) { const a = R() * TAU, rr = o.r * (0.4 + R() * 0.2), g2 = rockGeo(rr, (R() * 99999) | 0, 0, 0.8); place(g2, o.x + Math.cos(a) * o.r * 0.95, rr * 0.3, o.z + Math.sin(a) * o.r * 0.95, 0, R() * 6, 0); L.push(rockCol(g2)); }
        crystalSpots.push([o.x + (R() - 0.5) * o.r * 0.6, o.z + (R() - 0.5) * o.r * 0.6, 0.9, o.r * 0.9]);
      }
    } else {
      // glowing pool / swamp / lava with a ring of small rocks
      const m = new THREE.ShaderMaterial({ vertexShader: POOL_VS, fragmentShader: POOL_FS, transparent: true, depthWrite: false, fog: false,
        uniforms: { c0: { value: new THREE.Color(th.pool[0]) }, c1: { value: new THREE.Color(th.pool[1]) }, c2: { value: new THREE.Color(th.pool[2]) }, time: { value: 0 } } });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(o.r + 0.5, 40), m); disc.rotation.x = -Math.PI / 2; disc.position.set(o.x, 0.04, o.z); disc.renderOrder = 1; grp.add(disc); pools.push(m);
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + R() * 0.3, rr = 0.35 + R() * 0.4, g = rockGeo(rr, (R() * 99999) | 0, 0, 0.6); place(g, o.x + Math.cos(a) * (o.r + 0.55), rr * 0.2, o.z + Math.sin(a) * (o.r + 0.55), 0, R() * 6, 0); L.push(rockCol(g)); }
      anchors.push({ x: o.x, y: 1.2, z: o.z, col: new THREE.Color(th.pool[0]), i: SN ? 4 : 7, d: o.r + 8, pool: o });
    }
  }
  // crystal clusters (glowing) along the walls and on pillars; they light the cave
  const glowAt = (x, z, s, y = 0) => {
    const c = th.glow[(R() * th.glow.length) | 0], n = 3 + ((R() * 4) | 0);
    if (th.walls === 'grave') {     // a cluster of candles with ghost-light flames
      for (let k = 0; k < n; k++) {
        const h = (0.16 + R() * 0.42) * s, r = (0.05 + R() * 0.035) * s, ox = (R() - 0.5) * 0.8 * s, oz = (R() - 0.5) * 0.8 * s;
        wax.push(tint(place(new THREE.CylinderGeometry(r, r * 1.08, h, 7, 1), x + ox, y + h / 2, z + oz), R() < 0.5 ? '#d9d1b8' : '#b9b096'));
        cr.push(tint(place(new THREE.ConeGeometry(r * 0.8, r * 3.4, 6, 1), x + ox, y + h + r * 1.9, z + oz), c));
        cr.push(tint(place(new THREE.SphereGeometry(r * 0.8, 6, 4), x + ox, y + h + r * 0.55, z + oz), c));
      }
      anchors.push({ x, y: y + 1.3, z: z + 0.6, col: new THREE.Color(c), i: 2.6 * s, d: 7 + 3 * s });
      return;
    }
    if (th.walls === 'temple') {     // glowing coral
      const m = 2 + ((R() * 2) | 0);
      for (let k = 0; k < m; k++) coral(x + (R() - 0.5) * 0.9 * s, y, z + (R() - 0.5) * 0.9 * s, s * (0.8 + R() * 0.5), k === 0 ? c : th.glow[(R() * th.glow.length) | 0], cr);
      anchors.push({ x, y: y + 1.2, z: z + 0.6, col: new THREE.Color(c), i: 4 * s, d: 8 + 3 * s });
      return;
    }
    if (th.walls === 'factory') {    // a lamp post with a hot bulb
      const h = (1.4 + R() * 0.8) * s;
      wax.push(metalCol(place(ni(new THREE.CylinderGeometry(0.05 * s, 0.08 * s, h, 6, 1)), x, y + h / 2, z)));
      wax.push(metalCol(place(ni(new THREE.ConeGeometry(0.24 * s, 0.18 * s, 8, 1, true)), x, y + h + 0.1 * s, z)));
      cr.push(tint(place(new THREE.SphereGeometry(0.14 * s, 8, 6), x, y + h - 0.02 * s, z), c));
      anchors.push({ x, y: y + h + 0.3, z: z + 0.6, col: new THREE.Color(c), i: 2.8 * s, d: 8 + 3 * s });
      return;
    }
    if (th.walls === 'tomb') {       // a brazier: a stone stand, a golden bowl and flames
      const h = 0.55 * s;
      wax.push(stoneCol(place(ni(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, h, 6, 1)), x, y + h / 2, z)));
      wax.push(goldCol(place(ni(new THREE.CylinderGeometry(0.36 * s, 0.2 * s, 0.24 * s, 10, 1)), x, y + h + 0.12 * s, z)));
      for (let k = 0; k < 3; k++) cr.push(tint(place(new THREE.ConeGeometry((0.17 - k * 0.04) * s, (0.5 + R() * 0.3 - k * 0.1) * s, 6, 1), x + (R() - 0.5) * 0.14 * s, y + h + (0.42 - k * 0.04) * s, z + (R() - 0.5) * 0.14 * s), k === 0 ? '#ff6a1a' : k === 1 ? '#ffb43a' : '#fff0a0'));
      emitters.push({ x, y: y + h + 0.5 * s, z, kind: 'fire', s });
      anchors.push({ x, y: y + 1.8, z: z + 0.6, col: new THREE.Color('#ffa04a'), i: 2.6 * s, d: 8 + 3 * s });
      return;
    }
    const lift = th.walls === 'void' ? 0.5 + R() * 0.8 : 0, tall = th.walls === 'spire' ? 1.35 : 1;     // the void's crystals float, the storm's are tall
    for (let k = 0; k < n; k++) {
      const h = (0.5 + R() * 1.3) * s * tall, r = (0.12 + R() * 0.12) * s, ox = (R() - 0.5) * 0.9 * s, oz = (R() - 0.5) * 0.9 * s;
      const g = crystalGeo(R, h, r, k === 0 ? c : (R() < 0.7 ? c : th.glow[(R() * th.glow.length) | 0]), [(R() - 0.5) * 0.9 + ox * 0.5, (R() - 0.5) * 0.9 + oz * 0.5]);
      g.translate(x + ox, y + lift * (0.7 + R() * 0.6), z + oz); cr.push(g);
    }
    if (lift) cr.push(tint(place(new THREE.TorusGeometry(0.55 * s, 0.025, 4, 20), x, y + 0.06, z, Math.PI / 2, 0, 0), c));
    anchors.push({ x, y: y + (SN && y > 0 ? 2.4 : 1.4) + lift, z: z + 0.6, col: new THREE.Color(c), i: (SN ? (y > 0 ? 1.7 : 2.6) : th.walls === 'spire' ? 3.2 : 5) * s, d: 8 + 3 * s });
  };
  for (const [x, z, s, y] of crystalSpots) glowAt(x, z, s, y || 0);
  // a few free-standing clusters inside rooms near the walls
  for (let j = 0; j < nz; j += 4) for (let i = 0; i < nx; i += 4) {
    const f = F[j * nx + i]; if (f < 0.4 || f > 1.2 || R() > 0.018 * decor) continue;
    glowAt(x0 + i * step, z0 + j * step, 0.55 + R() * 0.3);
  }
  const crN = cr.length, waxN = wax.length, anN = anchors.length;
  if (SC) {
    const ad = Math.atan2(SC.dz / SC.rz, SC.dx / SC.rx);
    for (const a of [ad + 0.72, ad - 0.72, ad + 1.7, ad - 1.7]) {
      const ox = Math.cos(a) * SC.rx * 0.8, oz = Math.sin(a) * SC.rz * 0.8;
      if (oz > 0.8) continue;      // not on the camera side
      glowAt(SC.x + ox, SC.z + oz, 0.9 + R() * 0.25);
    }
  }
  const secGlow = { cr: cr.splice(crN), wax: wax.splice(waxN), anchors: anchors.splice(anN) };
  if (cr.length) { const m = new THREE.Mesh(merge(cr), G('#ffffff', { vc: true })); m.castShadow = false; grp.add(m); }
  if (wax.length) grp.add(new THREE.Mesh(merge(wax), T('#ffffff', { vc: true })));

  // glowing mushrooms in little patches near the walls
  const stems = [], caps = [], fungi = !['factory', 'tomb', 'spire'].includes(th.walls);     // no mushrooms in the factory, the tomb or the storm tower
  for (let j = 0; j < nz; j += 3) for (let i = 0; i < nx; i += 3) {
    const f = F[j * nx + i]; if (!fungi || f < 0.25 || f > 1.6 || R() > 0.03 * decor) continue;
    const cx = x0 + i * step, cz = z0 + j * step, n = 2 + ((R() * 4) | 0), mc = th.mush[(R() * th.mush.length) | 0];
    for (let k = 0; k < n; k++) {
      const s = 0.25 + R() * 0.45, x = cx + (R() - 0.5) * 1.4, z = cz + (R() - 0.5) * 1.4, h = s * 1.4;
      stems.push(tint(place(new THREE.CylinderGeometry(s * 0.14, s * 0.2, h, 6, 1), x, h / 2, z, (R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3), th.stem));
      const cg = tint(place(new THREE.SphereGeometry(s * 0.55, 10, 6, 0, TAU, 0, Math.PI / 2), x, h * 0.95, z, 0, 0, 0, 1, 0.6, 1), mc);
      const p = cg.attributes.position, cl = cg.attributes.color, w = new THREE.Color('#ffffff'), cc = new THREE.Color(mc);
      for (let q = 0; q < p.count; q++) { const t = clamp((p.getY(q) - h * 0.95) / (s * 0.33), 0, 1); const c = cc.clone().multiplyScalar(0.55 + t * 0.6).lerp(w, t * t * 0.3); cl.setXYZ(q, c.r, c.g, c.b); }
      caps.push(cg);
    }
    if (R() < 0.35) anchors.push({ x: cx, y: 0.8, z: cz, col: new THREE.Color(mc), i: 2.5, d: 5 });
  }
  if (stems.length) { const m = new THREE.Mesh(merge(stems), T('#ffffff', { vc: true })); grp.add(m); const c = new THREE.Mesh(merge(caps), G('#ffffff', { vc: true })); grp.add(c); }

  // pebbles and floor shards
  const peb = [];
  for (let k = 0; k < 900 * decor; k++) {
    const x = x0 + R() * nx * step, z = z0 + R() * nz * step, f = S(x, z); if (f < 0.3) continue;
    const r = 0.08 + R() * 0.22; peb.push(colorRock(place(rockGeo(r, k, 0, 0.6), x, r * 0.15, z, 0, R() * 6, 0), th.rock[0], th.rock[1], SN ? th.rock[0] : th.rock[2], R));
  }
  if (peb.length) grp.add(new THREE.Mesh(merge(peb), T('#ffffff', { vc: true })));

  // ----- extras for the five harder dungeons -----
  const props = [], NEW = ['temple', 'factory', 'tomb', 'spire', 'void'].includes(th.walls);
  // far scenery behind the walls: pyramids and dunes, chimneys and boilers, cloud banks under the storm tower, islands drifting in the void, kelp forests
  if (NEW) {
    const used3 = new Set();
    for (let j = 0; j < nz; j += 4) for (let i = 0; i < nx; i += 4) {
      const f = F[j * nx + i]; if (f > -4.6 || f < -8.6) continue;
      const x = x0 + i * step, z = z0 + j * step, key = Math.floor(x / 7) + ',' + Math.floor(z / 7);
      if (used3.has(key) || R() > 0.22 + 0.25 * decor || secD(x, z) > -3.5) continue; used3.add(key);
      GR(x, z, gr); if (gr[1] < -0.3) continue;      // never between the camera and the rooms
      const L = chunk(z, 'w'), W = th.walls;
      if (W === 'tomb') { if (R() < 0.3) pyramid(x, z, 4 + R() * 4, L); else dune(x, z, 3 + R() * 2.5, L); }
      else if (W === 'factory') { if (R() < 0.45) chimney(x, z, 1.2 + R() * 0.5, L); else boiler(x, z, R() * TAU, 1.3, L); }
      else if (W === 'void') island(x, z, -1.5 - R() * 5, 1.6 + R() * 2.4, L);
      else if (W === 'spire') { const r = 3 + R() * 3, g = rockGeo(r, (R() * 99999) | 0, 1, 0.38); place(g, x, -4.2 - R() * 3, z, 0, R() * TAU, 0); L.push(colorRock(g, '#5a6480', '#262a3a', '#8a94b4', R)); }
      else { coralLump(x, z, 1.4 + R() * 1.4, L); for (let k = 0; k < 4; k++) if (R() < 0.8 * decor) kelpAt(x + (R() - 0.5) * 4, z + (R() - 0.5) * 4, 5 + R() * 5); }
    }
  }
  // floor patterns: stone tiles (temple, tomb), iron plates (factory), glowing storm runes (spire) and void cracks
  if (th.seam) {
    const glowy = !!th.seam[1], Wd = th.walls, B = { d: [[], []], g: [[], []] };
    let bk = glowy ? B.g : B.d, c = new THREE.Color(th.seam[0]).multiplyScalar(glowy ? 0.6 : 1);
    const fh = (i, j) => { const x = x0 + i, z = z0 + j; return (fbm(x * 0.4 + 9, z * 0.4, 2) - 0.5) * 0.12 - (S(x, z) < -0.5 ? 0.15 : 0); };
    const hAt = (x, z) => { const u0 = x - x0, v0 = z - z0, i = Math.floor(u0), j = Math.floor(v0), u = u0 - i, v = v0 - j; return u + v <= 1 ? fh(i, j) + u * (fh(i + 1, j) - fh(i, j)) + v * (fh(i, j + 1) - fh(i, j)) : fh(i + 1, j + 1) + (1 - u) * (fh(i, j + 1) - fh(i + 1, j + 1)) + (1 - v) * (fh(i + 1, j) - fh(i + 1, j + 1)); };
    const quad = (ax, az, bx, bz, w) => {
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, sx = -dz / L * w / 2, sz = dx / L * w / 2, ya = hAt(ax, az) + 0.014, yb = hAt(bx, bz) + 0.014;
      bk[0].push(ax - sx, ya, az - sz, bx + sx, yb, bz + sz, bx - sx, yb, bz - sz, ax - sx, ya, az - sz, ax + sx, ya, az + sz, bx + sx, yb, bz + sz);
      for (let k = 0; k < 6; k++) bk[1].push(c.r, c.g, c.b);
    };
    const line = (ax, az, bx, bz, w) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.9)); for (let i = 0; i < n; i++) { const px = ax + (bx - ax) * i / n, pz = az + (bz - az) * i / n, qx = ax + (bx - ax) * (i + 1) / n, qz = az + (bz - az) * (i + 1) / n; if (S(px, pz) > 0.3 && S(qx, qz) > 0.3) quad(px, pz, qx, qz, w); } };
    const X1 = x0 + nx * step, Z1 = z0 + nz * step;
    if (Wd === 'void') {      // thin glowing cracks in the floating floor
      for (let k = 0, tries = 0; k < 50 && tries < 2000; tries++) {
        let x = x0 + R() * nx * step, z = z0 + R() * nz * step; if (S(x, z) < 1) continue; k++;
        let a = R() * TAU; const n = 3 + ((R() * 6) | 0), w = 0.035 + R() * 0.035;
        for (let s = 0; s < n; s++) {
          a += (R() - 0.5) * 1.2; const px = x + Math.cos(a) * 0.55, pz = z + Math.sin(a) * 0.55; line(x, z, px, pz, w * (1 - s / n * 0.6)); x = px; z = pz;
          if (R() < 0.18) { const b = a + (R() < 0.5 ? 1 : -1) * (0.6 + R() * 0.6); line(x, z, x + Math.cos(b) * 0.6, z + Math.sin(b) * 0.6, w * 0.6); }
        }
      }
    } else {
      const sp = { temple: 3.2, factory: 2.6, tomb: 2.3, spire: 3.0 }[Wd] || 3, brick = Wd === 'temple' || Wd === 'tomb';
      if (Wd === 'spire') { bk = B.d; c = new THREE.Color('#12141c'); }     // the storm decks: dark iron plates...
      for (let gz = Math.floor(z0 / sp) * sp; gz < Z1; gz += sp) {
        const off = brick && Math.round(gz / sp) % 2 ? sp * 0.5 : 0;
        for (let gx = Math.floor(x0 / sp) * sp; gx < X1; gx += sp) { line(gx + off, gz, gx + off, gz + sp, 0.09); line(gx, gz, gx + sp, gz, 0.09); }
      }
      if (Wd === 'spire') {      // ...and glowing storm runes: a ring with a lightning bolt inside
        bk = B.g; c = new THREE.Color(th.seam[0]).multiplyScalar(0.7);
        for (let k = 0, tries = 0; k < 28 && tries < 2000; tries++) {
          const cx = x0 + R() * nx * step, cz = z0 + R() * nz * step, r = 0.55 + R() * 0.4; if (S(cx, cz) < 1.6) continue; k++;
          for (let i = 0; i < 14; i++) { const a0 = i / 14 * TAU, a1 = (i + 1) / 14 * TAU; line(cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, 0.05); }
          const P = [[-0.3, -0.6], [0.16, -0.06], [-0.16, 0.06], [0.3, 0.6]], ra = R() * TAU, ca = Math.cos(ra), sa = Math.sin(ra), pt = q => [cx + (q[0] * ca - q[1] * sa) * r, cz + (q[0] * sa + q[1] * ca) * r];
          for (let i = 0; i < 3; i++) { const [ax, az] = pt(P[i]), [bx, bz] = pt(P[i + 1]); line(ax, az, bx, bz, 0.06); }
        }
      }
    }
    for (const [k, b] of [['d', B.d], ['g', B.g]]) if (b[0].length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b[0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b[1], 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, k === 'g' ? G('#ffffff', { vc: true }) : T('#ffffff', { vc: true })); if (k === 'g') fxLayer(m); else m.receiveShadow = true; grp.add(m);
    }
  }
  // the foundry's steam vents: iron grates in the floor that hiss a little all the time (and blast when the trap fires)
  for (const v of map.vents || []) {
    const disc = colorRock(place(ni(new THREE.CylinderGeometry(1.0, 1.06, 0.1, 16, 1)), v.x, 0.05, v.z), '#2e2a27', '#1a1716', '#3e3834', R);
    const slots = colorRock(merge([-0.5, -0.25, 0, 0.25, 0.5].map(o => place(ni(new THREE.BoxGeometry(0.11, 0.03, 1.6 * Math.sqrt(1 - o * o * 1.6))), o, 0, 0))).translate(v.x, 0.11, v.z), '#0c0a09', '#0c0a09', '#0c0a09', R);
    const rim = brassCol(place(ni(new THREE.TorusGeometry(1.02, 0.07, 4, 20)), v.x, 0.08, v.z, Math.PI / 2, 0, 0));
    props.push(disc, slots, rim); emitters.push({ x: v.x, y: 0.15, z: v.z, kind: 'steam', s: 0.6 });
  }
  if (props.length) { const m = new THREE.Mesh(merge(props), T('#ffffff', { vc: true })); m.receiveShadow = true; grp.add(m); }
  // kelp sways with the water
  let kelpT = null;
  if (kelp.length) {
    const km = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide }); kelpT = { value: 0 };
    km.onBeforeCompile = sh => { sh.uniforms.uKT = kelpT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uKT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat kw = max(0., position.y) * 0.1; transformed.x += sin(uKT * 1.3 + position.z * 0.7 + position.y * 0.8) * kw; transformed.z += cos(uKT * 1.1 + position.x * 0.6 + position.y * 0.6) * kw * 0.6;'); };
    km.customProgramCacheKey = () => 'kelp';
    grp.add(new THREE.Mesh(merge(kelp), km));
  }
  // the temple: soft shafts of light from far above
  const shafts = [];
  if (th.bubbles) {
    const tex = canvasTex(32, 128, (g, w, h) => {
      const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(255,255,255,0.95)'); v.addColorStop(0.6, 'rgba(255,255,255,0.35)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in'; const u = g.createLinearGradient(0, 0, w, 0); u.addColorStop(0, 'rgba(0,0,0,0)'); u.addColorStop(0.5, 'rgba(0,0,0,1)'); u.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = u; g.fillRect(0, 0, w, h);
    });
    for (const rm of map.rooms) for (let k = 0; k < (rm.kind === 'start' ? 1 : 2); k++) {
      const a = R() * TAU, f = R() * 0.6, w = 1.6 + R() * 1.6;
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: th.mote, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
      const o = new THREE.Group(); o.position.set(rm.x + Math.cos(a) * rm.rx * f, 0, rm.z + Math.sin(a) * rm.rz * f); o.rotation.set(0, R() * TAU, (R() - 0.5) * 0.35);
      for (const ry of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 16), mat); m.position.y = 8; m.rotation.y = ry; o.add(m); }
      fxLayer(o); grp.add(o); shafts.push({ mat, ph: R() * TAU });
    }
  }
  // the void: stars and glowing nebulas far below the floating floor
  if (th.stars) {
    const dot = canvasTex(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
    const n = Math.round(1600 * (0.4 + decor * 0.6)), P = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new THREE.Color(), X = nx * step, Z = nz * step;
    for (let i = 0; i < n; i++) { P.set([x0 - 20 + R() * (X + 40), -10 - R() * 40, z0 - 20 + R() * (Z + 40)], i * 3); c.set(R() < 0.7 ? '#ffffff' : R() < 0.5 ? '#ff9ae8' : '#9ae8ff').multiplyScalar(0.55 + R() * 0.6); C.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.45, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    pts.frustumCulled = false; fxLayer(pts); grp.add(pts);
    const neb = canvasTex(64, 64, g2 => { const r = g2.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(255,255,255,0.3)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = r; g2.fillRect(0, 0, 64, 64); });
    for (let k = 0; k < 10; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: neb, color: th.glow[k % 3], transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      const s = 30 + R() * 40; m.scale.set(s, s, 1); m.rotation.x = -Math.PI / 2; m.position.set(x0 + R() * X, -45 - R() * 10, z0 + R() * Z); fxLayer(m); grp.add(m);
    }
  }

  // merge the wall chunks (separate meshes so the camera and shadow map can skip far ones)
  const wallMat = cutMat();
  for (const [k, L] of chunks) { if (!L.length) continue; const m = new THREE.Mesh(merge(L), wallMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
  const secret = SC ? buildCave(map, SC, grp, wallMat, secGlow, S) : null;

  // gates: glowing crystal bars + an energy curtain that rise out of the floor when the room locks
  const gateViews = map.gates.filter(g => !g.secret).map(g => {     // (the secret cave's cracked wall is drawn by secrets.js)
    const o = new THREE.Group(); o.position.set(g.x, 0, g.z); o.rotation.y = Math.atan2(g.nx, g.nz); grp.add(o);
    const bars = new THREE.Group(); o.add(bars);
    const n = Math.round(g.half * 2 / 0.9), c = th.glow[0];
    const bg = [];
    for (let k = 0; k <= n; k++) { const x = -g.half + k * (g.half * 2 / n), h = 2.2 + (k % 2) * 0.6 + R() * 0.4; const cg = crystalGeo(R, h, 0.16, c, [(R() - 0.5) * 0.15, (R() - 0.5) * 0.15]); cg.translate(x, 0, 0); bg.push(cg); }
    bars.add(new THREE.Mesh(merge(bg), G('#ffffff', { vc: true })));
    const cm = new THREE.ShaderMaterial({ vertexShader: GATE_VS, fragmentShader: GATE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(c) }, time: { value: 0 }, k: { value: 0 } } });
    const cur = new THREE.Mesh(new THREE.PlaneGeometry(g.half * 2, 2.6), cm); cur.position.y = 1.3; fxLayer(cur); o.add(cur);
    bars.position.y = -3.4; o.visible = false;
    return { g, o, bars, cm };
  });

  // light anchors near each other merge into one, so the light pool has fewer, stronger spots
  const merged = [];
  for (const a of anchors) { const m = merged.find(b => Math.hypot(b.x - a.x, b.z - a.z) < 3.5 && !b.pool && !a.pool); if (m) { m.i = Math.max(m.i, a.i) * 1.08; } else merged.push(a); }

  let t = 0;
  return {
    grp, anchors: merged, emitters, secret,
    update(dt) {
      t += dt;
      for (const m of pools) m.uniforms.time.value = t;
      if (kelpT) kelpT.value = t;
      for (const s of shafts) s.mat.opacity = 0.07 + 0.05 * Math.sin(t * 0.6 + s.ph);
      for (const v of gateViews) {
        const k = v.g.k = clamp(v.g.k + (v.g.closed ? dt * 2.2 : -dt * 1.6), 0, 1);
        v.o.visible = k > 0.001; v.bars.position.y = -3.4 * (1 - k * k * (3 - 2 * k)); v.cm.uniforms.k.value = k; v.cm.uniforms.time.value = t;
      }
    },
    dispose() { grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); grp.removeFromParent(); }
  };
}
