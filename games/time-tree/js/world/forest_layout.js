// Where things grow in the Magic Forest, and the clearings kept free for places (the village, the shrines,
// the stone circle, the Time Tree's roots).
import { growth, regionAt, P, LAKE_Y, FEN_Y } from './forest_terrain.js';
import { makeNoise, smooth } from '../core/noise.js';

const NP = makeNoise(303), NQ = makeNoise(404);
// [x, z, radius, also no small plants]
export const CLEAR = [
  [P.village.x, P.village.z, 116, true], [P.glade.x, P.glade.z, 24, true], [P.arena.x, P.arena.z, P.arena.r + 10, true],
  [P.tree.x, P.tree.z, 96, false], [P.hollow.x, P.hollow.z, 16, true], [P.farms.x, P.farms.z, 85, true], [P.isle.x, P.isle.z, 14, true],
  [P.caves.x, P.caves.z, 22, true], [P.ruins.x, P.ruins.z, 90, false]
];
const extra = [];
export function clearAt(x, z, r, small = true) { extra.push([x, z, r, small]); }
// grass grows almost everywhere (also in the village); only these spots are kept bare
// (kept in 32 m cells, so the village's many little bare spots cost nothing to look up)
const GC = new Map(), GCELL = 32;
export function clearGrass(x, z, r) {
  const c = [x, z, r];
  for (let i = Math.floor((x - r) / GCELL); i <= Math.floor((x + r) / GCELL); i++)
    for (let j = Math.floor((z - r) / GCELL); j <= Math.floor((z + r) / GCELL); j++) {
      const k = i * 65536 + j; let L = GC.get(k); if (!L) GC.set(k, L = []); L.push(c);
    }
}
for (const [x, z, r] of [[P.tree.x, P.tree.z, 34], [P.arena.x, P.arena.z, P.arena.r + 3], [P.hollow.x, P.hollow.z, 10], [P.glade.x, P.glade.z, 6]]) clearGrass(x, z, r);

export const rules = {
  blocked(x, z, small) {
    for (const c of CLEAR) if ((!small || c[3]) && (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true;
    for (const c of extra) if ((!small || c[3]) && (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true;
    return false;
  },
  trees(x, z, h, ny, r, r2) {
    if (ny < 0.74 || h < LAKE_Y + 0.9) return null;
    const g = growth(x, z, h, ny), R = regionAt(x, z);
    if (g.pine > 0.05 && r < g.pine * 0.5) return ['pine', 0.75 + r2 * 0.75];
    if (R.fen > 0.35) {
      if (h < FEN_Y + 0.3) return null;
      if (r < 0.07 * R.fen) return ['dead', 0.8 + r2 * 0.7];
      if (r < 0.1) return [r2 < 0.6 ? 'mushroom2' : 'mushroom', 0.8 + r2 * 0.9];
      if (r > 0.985) return ['rock', 0.8 + r2 * 1.6];
      return null;
    }
    const f = g.forest;
    if (R.whisper > 0.45 && r < f * 0.5) {
      if (r2 < 0.5) return ['giantwood', 0.75 + r2 * 0.9];
      if (r2 < 0.75) return ['oak', 1.0 + r2 * 0.5];
      if (r2 < 0.86) return ['mushroom', 0.8 + r2 * 0.9];
      if (r2 < 0.93) return ['mushroom2', 0.9 + r2];
      return ['oak2', 1.1];
    }
    if (r < f * 0.52) {
      const nearHill = Math.max(R.hill, R.village * 0.7);
      if (r2 < 0.12 + nearHill * 0.3) return ['blossom', 0.9 + r2 * 0.5];
      if (r2 < 0.5) return ['oak', 0.8 + r2 * 0.6];
      if (r2 < 0.7) return ['oak2', 0.9 + r2 * 0.4];
      if (r2 < 0.88) return ['birch', 0.85 + r2 * 0.4];
      return ['autumn', 0.9 + r2 * 0.4];
    }
    if (g.amber > 0.5 && r < 0.009) return [r2 < 0.7 ? 'oak' : 'autumn', 1.3 + r2 * 0.5];
    if (r > 0.987 - R.peaks * 0.05 - R.ruins * 0.02) return [r2 < 0.5 ? 'rock' : 'rock2', (0.8 + r2 * 2.2) * (1 + R.peaks)];
    return null;
  },
  small(x, z, h, ny, r, r2) {
    const R = regionAt(x, z);
    // reeds where land meets water
    if (R.lake > 0.2 && h > LAKE_Y - 0.5 && h < LAKE_Y + 1.2 && (x - 602.4) ** 2 + (z - 704) ** 2 < 74) return null;   // (the old road goes into the water here: a trodden place)
    if (R.lake > 0.2 && h > LAKE_Y - 0.5 && h < LAKE_Y + 1.2) return r < 0.3 ? ['reeds', 0.8 + r2 * 0.5] : null;
    if (R.fen > 0.3 && h > FEN_Y - 0.4 && h < FEN_Y + 0.8) return r < 0.35 ? ['reeds', 0.8 + r2 * 0.6] : null;
    if (ny < 0.78 || h < LAKE_Y + 0.6) return null;
    const g = growth(x, z, h, ny);
    if (g.river > 0.05 && g.river < 0.8) return r < 0.25 ? ['reeds', 0.7 + r2 * 0.5] : null;
    if (g.road > 0.3) return null;
    const patch = smooth(0.05, 0.55, NP(x / 38, z / 38)), patch2 = smooth(0.2, 0.7, NQ(x / 23 + 7, z / 23));
    if (r < g.flowers * (patch * 0.5 + 0.03)) return [patch2 > 0.5 ? 'flowers2' : 'flowers', 0.85 + r2 * 0.4];
    if (R.whisper > 0.4) {
      if (r > 0.9 - g.forest * 0.15) return ['fern', 0.8 + r2 * 0.6];
      if (r > 0.88 - g.forest * 0.15) return ['bush', 0.8 + r2 * 0.5];
      if (r < 0.004) return ['log', 0.8 + r2 * 0.4];
      if (r < 0.007) return ['stump', 0.8 + r2 * 0.4];
    }
    if (R.fen > 0.3 && r > 0.93) return ['fern', 0.7 + r2 * 0.5];
    if (r > 0.993 - g.forest * 0.02) return [r2 < 0.3 ? 'berrybush' : 'bush', 0.7 + r2 * 0.6];
    if (r > 0.986 && r < 0.99) return ['rock', 0.25 + r2 * 0.45];
    return null;
  },
  grass(x, z, g) { return g.grass * (1 - g.fen * 0.4); },
  grassBlocked(x, z) {
    const L = GC.get(Math.floor(x / GCELL) * 65536 + Math.floor(z / GCELL)); if (!L) return false;
    for (const c of L) if ((x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true;
    return false;
  }
};
