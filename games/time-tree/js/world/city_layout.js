// Where everything in Neon City goes: the blocks between the streets cut into lots, a building on each (how
// tall, what kind, what colour, what neon), depending on the district: glass towers downtown, the tallest
// spires in Skyline Heights, small bright shops on Lumen Row, warehouses in Amber Yards, white labs, the old
// grimy blocks of the Lowlines. Also the street lamps along the sidewalks, the trees in the park and the spots
// kept clear for places. The same city every time (all from seeded random numbers).
import * as T from './city_terrain.js';
import { P as FP } from './forest_terrain.js';
// no grass inside the Firstday Oak's trunk (it grows where the forest's oak stood: world/oak.js)
const inOak = (x, z) => (x - FP.oak.x) * (x - FP.oak.x) + (z - FP.oak.z) * (z - FP.oak.z) < 64;
import { rng, hash2, smooth, makeNoise } from '../core/noise.js';

const NB = makeNoise(4201);
const ave = (k) => ((k % 3) + 3) % 3 === 0;
const half = (k) => (ave(k) ? T.AV : T.ST);

// the look of each district's buildings
const DIST = {
  downtown: { lots: [1, 3], h: [26, 110], tallP: 0.2, tallH: [110, 200], styles: ['glass', 'panel', 'neon', 'glass', 'panel'] },
  plaza:    { lots: [1, 2], h: [40, 120], tallP: 0.35, tallH: [130, 210], styles: ['glass', 'glass', 'panel', 'spire'] },
  heights:  { lots: [1, 2], h: [80, 180], tallP: 0.45, tallH: [190, 320], styles: ['spire', 'glass', 'spire', 'glass'] },
  market:   { lots: [3, 6], h: [8, 24], tallP: 0.07, tallH: [30, 56], styles: ['shop', 'shop', 'shop', 'neon'] },
  yards:    { lots: [1, 2], h: [8, 18], tallP: 0.05, tallH: [22, 34], styles: ['warehouse'] },
  labs:     { lots: [1, 2], h: [12, 34], tallP: 0.12, tallH: [40, 64], styles: ['lab'] },
  low:      { lots: [2, 4], h: [14, 44], tallP: 0.12, tallH: [48, 80], styles: ['old', 'old', 'neon'] },
  bay:      { lots: [2, 3], h: [12, 38], tallP: 0.15, tallH: [44, 96], styles: ['panel', 'glass', 'shop'] },
  station:  { lots: [1, 2], h: [20, 60], tallP: 0.15, tallH: [70, 120], styles: ['glass', 'panel'] },
  arena:    { lots: [1, 2], h: [12, 30], tallP: 0, tallH: [0, 0], styles: ['panel'] }
};
// floor height and window width for each kind
export const KIND = {
  glass: [3.8, 2.4], panel: [3.4, 3.2], neon: [3.2, 2.2], shop: [3.6, 2.8], warehouse: [6, 6], lab: [4, 3.6], old: [3.2, 2.4], spire: [4.2, 2.0]
};
const TINTS = {
  glass: ['#4a6c96', '#3c5a80', '#5a7aa8', '#5e5294', '#3e6e86'],
  panel: ['#e8d8ca', '#d2dcea', '#ecccd8', '#d6e8d0', '#f2e2b8', '#c8c4e4'],
  neon: ['#2c2c3e', '#362a42', '#2a3644', '#3c2c38', '#24303c'],
  shop: ['#ff9c8c', '#8ad2ff', '#ffd47c', '#bc9cff', '#8cffca', '#ff8cda', '#ffb86a'],
  warehouse: ['#7c8c90', '#a2765c', '#607c6c', '#8c7c5c', '#6c7096'],
  lab: ['#eef2f6', '#e2eaf0', '#f4f6fa'],
  old: ['#4c4248', '#404c4c', '#56423a', '#4a4a58'],
  spire: ['#20304e', '#2c2454', '#183444', '#2a3a5a']
};
export const NEONS = ['#ff3fb4', '#2ff0ff', '#9a5cff', '#ffa43a', '#a6ff4a', '#ffe14a', '#4a8cff', '#ff4a6a'];

// spots where nothing is built (filled in by the places themselves)
const KEEP = [];
export function keepClear(x, z, r) { KEEP.push([x, z, r]); }
const kept = (x, z, m = 0) => KEEP.some(k => (x - k[0]) * (x - k[0]) + (z - k[1]) * (z - k[1]) < (k[2] + m) * (k[2] + m));

// can a building stand on this spot (and on what ground)?
function groundFor(x0, z0, x1, z1) {
  const pts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2], [(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]];
  let lowSum = 0;
  for (const [x, z] of pts) {
    if (Math.abs(x) > T.HALF - 30 || Math.abs(z) > T.HALF - 30) return null;
    if (!T.cityGround(x, z) || T.parkK(x, z) > 0.02 || T.bayE(x, z) < 1.09) return null;
    const c = T.CANAL.near(x, z); if (c && c.d < T.CANAL_W + 7) return null;
    if (Math.hypot(x - T.P.plaza.x, z - T.P.plaza.z) < T.P.plaza.r + T.P.plaza.ring + 8) return null;
    if (kept(x, z)) return null;
    const lk = T.lowK(x, z); if (lk > 0.02 && lk < 0.98) return null;
    lowSum += lk;
  }
  return lowSum > 4 ? T.LOW_Y : 0;
}

// ---------- the whole city ----------
export function planCity() {
  const out = [];
  const k0 = Math.floor((-T.HALF - T.GX0) / T.GRID), k1 = Math.ceil((T.HALF - T.GX0) / T.GRID);
  const j0 = Math.floor((-T.HALF - T.GZ0) / T.GRID), j1 = Math.ceil((T.HALF - T.GZ0) / T.GRID);
  for (let kx = k0; kx < k1; kx++) for (let kz = j0; kz < j1; kz++) {
    const x0 = T.GX0 + kx * T.GRID + half(kx) + T.WALK, x1 = T.GX0 + (kx + 1) * T.GRID - half(kx + 1) - T.WALK;
    const z0 = T.GZ0 + kz * T.GRID + half(kz) + T.WALK, z1 = T.GZ0 + (kz + 1) * T.GRID - half(kz + 1) - T.WALK;
    const R = rng(Math.floor(hash2(kx, kz, 77) * 1e9) + 1);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    let dn = T.regionName(cx, cz); if (!DIST[dn]) dn = 'downtown';
    const D = DIST[dn];
    // cut the block into lots: along its longer side, sometimes across too
    const n = D.lots[0] + Math.floor(R() * (D.lots[1] - D.lots[0] + 1));
    const lots = [];
    const wx = x1 - x0, wz = z1 - z0;
    if (n <= 1) lots.push([x0, z0, x1, z1]);
    else if (n === 2) { const t = 0.4 + R() * 0.2; if (wx >= wz) { const m = x0 + wx * t; lots.push([x0, z0, m - 1.5, z1], [m + 1.5, z0, x1, z1]); } else { const m = z0 + wz * t; lots.push([x0, z0, x1, m - 1.5], [x0, m + 1.5, x1, z1]); } }
    else {
      // a ring of lots round the block's edge, the middle left as a courtyard (shops face the street)
      const cols = Math.max(2, Math.ceil(n / 2)), dx = wx / cols;
      for (let i = 0; i < cols; i++) {
        const a = x0 + i * dx + 0.8, b = x0 + (i + 1) * dx - 0.8;
        const deep = Math.min(wz * 0.42, 12 + R() * 10);
        lots.push([a, z0, b, z0 + deep], [a, z1 - deep, b, z1]);
      }
    }
    for (const [a, b, c, d] of lots) {
      const m = 1 + R() * 2.5;
      const lx0 = a + m, lz0 = b + m, lx1 = c - m, lz1 = d - m;
      if (lx1 - lx0 < 8 || lz1 - lz0 < 8) continue;
      const gy = groundFor(lx0, lz0, lx1, lz1);
      if (gy === null) continue;
      if (R() < (dn === 'yards' ? 0.25 : 0.06)) continue;    // an empty lot here and there (a yard, a car park)
      out.push(makeBuilding(lx0, lz0, lx1, lz1, gy, dn, D, R));
    }
  }
  return out;
}

function makeBuilding(x0, z0, x1, z1, gy, dn, D, R) {
  const style = D.styles[Math.floor(R() * D.styles.length)];
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  // the skyline rises in a ring round the Tree, but close to it the city stays low: by an old law nothing
  // may stand taller than the Tree's lowest branches, so it can be seen from every street
  const dT = Math.hypot(x - T.P.plaza.x, z - T.P.plaza.z);
  const near = smooth(1300, 600, dT);
  const bump = 0.8 + 0.4 * (NB(x / 380, z / 380) * 0.5 + 0.5);
  let h = (D.h[0] + R() * (D.h[1] - D.h[0])) * bump * (1 + near * 0.5);
  const tall = R() < D.tallP * (1 + near);
  if (tall) h = (D.tallH[0] + R() * (D.tallH[1] - D.tallH[0])) * (1 + near * 0.3);
  const KF = KIND[style];
  h = Math.min(h, dT < 240 ? 34 : 34 + (dT - 240) * 0.42);
  h = Math.max(KF[0] * 2 + 0.5, Math.round(h / KF[0]) * KF[0] + 0.6);
  const tints = TINTS[style], tint = tints[Math.floor(R() * tints.length)];
  const neonP = style === 'glass' ? 0.35 : style === 'panel' ? 0.25 : style === 'warehouse' ? 0.1 : style === 'lab' ? 0 : 0.85;
  const neon = R() < neonP ? NEONS[Math.floor(R() * NEONS.length)] : null;
  const parts = [];
  if (h > 55 && style !== 'warehouse') {
    // a podium, a tower set back on it, sometimes a crown
    const ph = KF[0] * (3 + Math.floor(R() * 3)) + 0.6;
    parts.push({ x, z, hx, hz, y0: gy, y1: gy + ph });
    const s = 0.62 + R() * 0.25, tx = x + (R() - 0.5) * hx * (1 - s) * 0.8, tz = z + (R() - 0.5) * hz * (1 - s) * 0.8;
    const crown = R() < 0.55 && h > 90;
    const top = crown ? gy + h * (0.82 + R() * 0.08) : gy + h;
    parts.push({ x: tx, z: tz, hx: hx * s, hz: hz * s, y0: gy + ph, y1: top });
    if (crown) { const s2 = 0.55 + R() * 0.25; parts.push({ x: tx, z: tz, hx: hx * s * s2, hz: hz * s * s2, y0: top, y1: gy + h }); }
  } else if (style === 'panel' && R() < 0.35 && hx > 10) {
    // two wings of different heights
    const m = x0 + (x1 - x0) * (0.45 + R() * 0.15), h2 = Math.max(KF[0] * 2 + 0.6, h * (0.5 + R() * 0.3));
    parts.push({ x: (x0 + m) / 2, z, hx: (m - x0) / 2, hz, y0: gy, y1: gy + h });
    parts.push({ x: (m + x1) / 2, z, hx: (x1 - m) / 2, hz, y0: gy, y1: gy + Math.round(h2 / KF[0]) * KF[0] + 0.6 });
  } else parts.push({ x, z, hx, hz, y0: gy, y1: gy + h });
  return { x, z, hx, hz, gy, h, style, dn, tint, neon, parts, seed: R(), tall };
}

// ---------- street lamps: along the sidewalks, every 34 m, alternating sides ----------
export function planLamps() {
  const out = [];
  const step = 34;
  for (let kx = -18; kx <= 18; kx++) {
    const x = T.GX0 + kx * T.GRID; if (Math.abs(x) > T.HALF) continue;
    const off = half(kx) + 0.9;
    for (let z = -T.HALF + 20, i = 0; z < T.HALF - 20; z += step, i++) {
      const side = i % 2 ? 1 : -1, lx = x + side * off;
      if (okLamp(lx, z)) out.push([lx, z, side > 0 ? -Math.PI / 2 : Math.PI / 2]);
    }
  }
  for (let kz = -18; kz <= 18; kz++) {
    const z = T.GZ0 + kz * T.GRID; if (Math.abs(z) > T.HALF) continue;
    const off = half(kz) + 0.9;
    for (let x = -T.HALF + 37, i = 0; x < T.HALF - 20; x += step, i++) {
      const side = i % 2 ? 1 : -1, lz = z + side * off;
      if (okLamp(x, lz)) out.push([x, lz, side > 0 ? Math.PI : 0]);
    }
  }
  return out;
}
function okLamp(x, z) {
  if (!T.cityGround(x, z) || T.parkK(x, z) > 0.05 || T.bayE(x, z) < 1.03) return false;
  const g = T.grid(x, z);
  // not in a crossing (the corners stay clear)
  if (g.dx < g.wx + 6 && g.dz < g.wz + 6) return false;
  const c = T.CANAL.near(x, z); if (c && c.d < T.CANAL_W + 2.5) return false;
  if (Math.hypot(x - T.P.plaza.x, z - T.P.plaza.z) < T.P.plaza.r + T.P.plaza.ring + 2) return false;
  const lk = T.lowK(x, z); if (lk > 0.02 && lk < 0.98) return false;
  return true;
}

// ---------- what grows: only in Rootwood Park (and the trees along the avenues, see city_build.js) ----------
const CLEAR = [];
export function clearAt(x, z, r, small = true) { CLEAR.push([x, z, r, small]); }
export const cityRules = {
  blocked(x, z, small) {
    if (T.parkK(x, z) < 0.6) return true;
    if (T.waterAt(x, z) > -1e3) return true;
    for (const c of CLEAR) if ((!small || c[3]) && (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true;
    return false;
  },
  trees(x, z, h, ny, r, r2) {
    const g = T.growth(x, z, h, ny);
    if (g.road > 0.3) return null;
    if (r < g.forest * 0.42) {
      if (r2 < 0.05) return ['giantwood', 0.9 + r2 * 4];
      if (r2 < 0.4) return ['oak', 0.9 + r2 * 0.6];
      if (r2 < 0.6) return ['blossom', 0.9 + r2 * 0.4];
      if (r2 < 0.8) return ['birch', 0.9 + r2 * 0.4];
      return ['oak2', 0.9 + r2 * 0.5];
    }
    if (r < 0.012) return [r2 < 0.5 ? 'blossom' : 'oak', 1.1 + r2 * 0.5];
    if (r > 0.992) return [r2 < 0.5 ? 'rock' : 'rock2', 0.6 + r2 * 1.2];
    return null;
  },
  small(x, z, h, ny, r, r2) {
    const g = T.growth(x, z, h, ny);
    if (g.road > 0.3 || g.park < 0.7) return null;
    if (r < g.flowers * 0.08) return [r2 < 0.5 ? 'flowers' : 'flowers2', 0.85 + r2 * 0.45];
    if (g.forest > 0.4 && r > 0.95) return ['fern', 0.8 + r2 * 0.5];
    if (r > 0.99) return [r2 < 0.4 ? 'berrybush' : 'bush', 0.7 + r2 * 0.6];
    return null;
  },
  grass(x, z, g) { return g.grass; },
  grassBlocked(x, z) { return T.parkK(x, z) < 0.7 || T.parkPath(x, z) > 0.4 || T.waterAt(x, z) > -1e3 || inOak(x, z); }
};
