// Where things grow on the Sky Isles, and the spots kept clear for places (the young Time Tree, the Green Door,
// Aerie's houses, the temple, the windharps, the bridges' ends).
import { islandAt, growth, BRIDGES, BROKEN, PONDS } from './sky_terrain.js';
import { makeNoise, smooth } from '../core/noise.js';

const NP = makeNoise(611), NQ = makeNoise(612), NO = makeNoise(613);
// [x, z, radius, also no small plants]
const CLEAR = [];
export function clearAt(x, z, r, small = true) { CLEAR.push([x, z, r, small]); }
const GC = new Map(), GCELL = 32;
export function clearGrass(x, z, r) {
  const c = [x, z, r];
  for (let i = Math.floor((x - r) / GCELL); i <= Math.floor((x + r) / GCELL); i++)
    for (let j = Math.floor((z - r) / GCELL); j <= Math.floor((z + r) / GCELL); j++) {
      const k = i * 65536 + j; let L = GC.get(k); if (!L) GC.set(k, L = []); L.push(c);
    }
}
// the bridges' ends and the ponds stay clear
for (const [ax, az, bx, bz] of [...BRIDGES, ...BROKEN]) { clearAt(ax, az, 9); clearAt(bx, bz, 9); clearGrass(ax, az, 3.5); clearGrass(bx, bz, 3.5); }
for (const [x, z, r] of PONDS) clearAt(x, z, r + 3);

export const skyRules = {
  blocked(x, z, small) {
    const h = islandAt(x, z); if (!h || h.u > (small ? 0.95 : 0.9)) return true;
    for (const c of CLEAR) if ((!small || c[3]) && (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true;
    return false;
  },
  trees(x, z, h, ny, r, r2) {
    if (ny < 0.78) return null;
    const g = growth(x, z, h, ny), look = g.look;
    if (g.road > 0.3 || g.village > 0.5 || look === 'cloud') return null;
    if (look === 'night') return r < 0.05 ? ['cloudpine', 0.6 + r2 * 0.6] : r > 0.985 ? ['crystal2', 0.6 + r2] : null;
    if (look === 'crystal') {
      if (r < 0.1) return [r2 < 0.65 ? 'crystal' : 'crystal2', 0.8 + r2 * 1.8];
      if (r < 0.16) return ['cloudpine', 0.8 + r2 * 0.5];
      if (r > 0.985) return ['rock2', 0.8 + r2 * 1.6];
      return null;
    }
    if (look === 'storm') {
      if (r < 0.06) return ['cloudpine', 0.7 + r2 * 0.6];
      if (r > 0.975) return [r2 < 0.5 ? 'rock' : 'rock2', 1 + r2 * 2];
      return null;
    }
    if (look === 'orchard') {
      // rows of sky-apple trees (east to west), with golden sunblooms here and there
      const row = Math.abs(((z + 6) % 14 + 14) % 14 - 7), col = Math.abs(((x + 3) % 11 + 11) % 11 - 5.5);
      if (row < 1.6 && col < 1.6 && g.edge < 0.3) return [r2 < 0.85 ? 'skyapple' : 'sunbloom', 0.9 + r2 * 0.35];
      return null;
    }
    if (look === 'roost') {
      if (r < 0.05) return ['cloudpine', 0.8 + r2 * 0.7];
      if (r > 0.97) return ['crystal2', 0.8 + r2];
      return null;
    }
    if (look === 'stone' || look === 'harp') return r > 0.985 ? ['rock2', 0.5 + r2] : null;
    const f = g.forest;
    if (r < f * 0.5) {
      if (look === 'ruin') return r2 < 0.5 ? ['skyoak', 0.9 + r2 * 0.5] : r2 < 0.8 ? ['birch', 0.9 + r2 * 0.4] : ['cloudpine', 0.8 + r2 * 0.5];
      if (look === 'temple') return r2 < 0.6 ? ['sunbloom', 0.9 + r2 * 0.4] : ['skyblossom', 0.9 + r2 * 0.4];
      if (r2 < 0.38) return ['skyoak', 0.85 + r2 * 0.6];
      if (r2 < 0.6) return ['skyblossom', 0.85 + r2 * 0.5];
      if (r2 < 0.78) return ['sunbloom', 0.85 + r2 * 0.5];
      if (r2 < 0.9) return ['birch', 0.9 + r2 * 0.4];
      return ['cloudpine', 0.8 + r2 * 0.5];
    }
    // lone trees in the meadows, stones near the edges
    if (r < 0.006 && look === 'meadow') return [r2 < 0.5 ? 'sunbloom' : 'skyoak', 1.2 + r2 * 0.6];
    if (r > 0.985 - g.edge * 0.03) return [r2 < 0.5 ? 'rock' : 'rock2', 0.7 + r2 * 1.8];
    return null;
  },
  small(x, z, h, ny, r, r2) {
    if (ny < 0.8) return null;
    const g = growth(x, z, h, ny);
    if (g.road > 0.3 || g.village > 0.7 || g.look === 'cloud') return null;
    const patch = smooth(0.05, 0.55, NP(x / 34, z / 34)), patch2 = smooth(0.2, 0.7, NQ(x / 21 + 7, z / 21));
    if (r < g.flowers * (patch * 0.55 + 0.04)) return [patch2 > 0.55 ? 'flowers2' : 'flowers', 0.85 + r2 * 0.45];
    if (g.look === 'crystal' && r > 0.96) return ['crystal2', 0.3 + r2 * 0.4];
    if (g.forest > 0.3 && r > 0.93) return ['fern', 0.8 + r2 * 0.5];
    if (r > 0.99 - g.forest * 0.03) return [r2 < 0.35 ? 'berrybush' : 'bush', 0.7 + r2 * 0.6];
    if (r > 0.984 && r < 0.988) return ['rock', 0.25 + r2 * 0.45];
    if (r < 0.002 && g.forest > 0.2) return ['stump', 0.8 + r2 * 0.4];
    return null;
  },
  grass(x, z, g) { return g.grass * (0.8 + 0.2 * smooth(-0.4, 0.4, NO(x / 50, z / 50))); },
  grassBlocked(x, z) {
    const h = islandAt(x, z); if (!h || h.u > 0.97) return true;
    const L = GC.get(Math.floor(x / GCELL) * 65536 + Math.floor(z / GCELL)); if (!L) return false;
    for (const c of L) if ((x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true;
    return false;
  }
};
