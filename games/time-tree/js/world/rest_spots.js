// Where the sleeping weapons' resting places stand (their scenes are in world/rest_props.js, what happens there in
// game/rests.js): the first flat, dry, open spot near the place each weapon's story names (game/arms.js). It is found
// before the trees and the grass are planted, so they keep away from it, and it is the same spot every time.
import { ARMS, ARM_IDS } from '../game/arms.js';
import { TAU } from '../core/engine.js';

export const RING = 13.5;   // how wide the ring of a trial is where there is room
export const restWishes = (era) => {
  const L = ARM_IDS.filter(id => ARMS[id].rest && ARMS[id].rest.era === era).map(id => Object.assign({ id }, ARMS[id].rest)), pool = ARMS.hush.rest.pools[era];
  if (pool) L.push(Object.assign({ id: 'hush', prop: 'pool' }, pool));   // (Hush lies in three pieces, one in each age)
  return L;
};

// E: an age being built (its ground, water and colliders are ready); avoid: [x, z, radius] of places to keep away from
export function placeRests(E, era, clearAt, clearGrass, avoid = []) {
  const out = {};
  for (const w of restWishes(era)) {
    let x0 = w.x, z0 = w.z;
    if (w.isle) { const I = E.T.ISLANDS.find(I => I.id === w.isle); if (!I) continue; x0 = I.x + Math.cos(w.a) * I.r * w.f; z0 = I.z + Math.sin(w.a) * I.r * w.f; }
    const s = findSpot(E, x0, z0, avoid, w.prop === 'shore'); if (!s) { console.warn('no room for', w.id); continue; }
    out[w.id] = s; avoid.push([s.x, s.z, 30]);
    if (clearAt) { clearAt(s.x, s.z, s.R + 1.5, false); clearAt(s.x, s.z, 6.5, true); } if (clearGrass) clearGrass(s.x, s.z, 3.1);
  }
  return out;
}

const near = [];
const free = (E, x, z, y, r) => { for (const c of E.cols.near(x, z, near)) if (c.y1 > y + 0.3 && c.y0 < y + 2.4 && E.cols.push(c, x, z, r, y + 0.3, y + 2)) return false; return true; };
// how good a spot is (null: no good): flat where the scene stands, and room for the ring round it
function look(E, x, z, wet) {
  const g = (a, b) => E.groundAt(a, b), y = g(x, z), low = E.killY;
  if (low !== undefined && y < low) return null; if (E.waterAt(x, z) > y - 0.35) return null; if (!free(E, x, z, y, 4)) return null;
  let bump = 0; for (const r of [1.6, 3.1]) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, h = g(x + Math.cos(a) * r, z + Math.sin(a) * r), d = Math.abs(h - y); if (d > (r < 2 ? 0.3 : 0.55) || (r < 2 && E.waterAt(x + Math.cos(a) * r, z + Math.sin(a) * r) > h - 0.1)) return null; bump = Math.max(bump, d); }
  let R = RING, shore = 99; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, c = Math.cos(a), s = Math.sin(a); for (let r = 3.75; r <= RING; r += 0.75) { const h = g(x + c * r, z + s * r), w = E.waterAt(x + c * r, z + s * r) - h; if (w > 0.05) shore = Math.min(shore, r); if (h < y - 2.2 || h > y + 2.4 || w > (wet ? 0.95 : 0.3)) { R = Math.min(R, r - 0.9); break; } } }
  if (R < 8) return null;
  let walls = 0; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, r = R * (k % 2 ? 0.85 : 0.6), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (!free(E, X, Z, g(X, Z), 0.8)) walls++; }
  return { x, z, y, R, cost: bump * 6 + (RING - R) * 0.8 + walls * 1.3 + (wet ? Math.max(0, shore - 8) * 0.8 : 0) };
}
function findSpot(E, x0, z0, avoid, wet) {
  let best = null, bc = 1e9;
  for (let ring = 0; ring < 26; ring++) { const far = ring * 2.4 * 0.16; if (far > bc) break;
    for (let k = 0, n = Math.max(1, ring * 6); k < n; k++) {
      const a = k / n * TAU + ring * 0.7, x = x0 + Math.cos(a) * ring * 2.4, z = z0 + Math.sin(a) * ring * 2.4; if (avoid.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) continue;
      const s = look(E, x, z, wet); if (s && s.cost + far < bc) { bc = s.cost + far; best = s; }
    } }
  if (!best) return null;
  // its front looks out over the most open ground, and towards the way people come from if it can
  const home = Math.atan2(E.spawn.x - best.x, E.spawn.z - best.z); let fa = home, fs = -1e9;
  for (let k = 0; k < 24; k++) { const a = home + k / 24 * TAU; let d = 3; for (; d < 26; d += 1.5) { const X = best.x + Math.sin(a) * d, Z = best.z + Math.cos(a) * d, h = E.groundAt(X, Z); if (Math.abs(h - best.y) > 1 + d * 0.16 || E.waterAt(X, Z) > h + 0.2 || !free(E, X, Z, h, 0.7)) break; } const v = Math.min(d, 24) + Math.cos(a - home) * 5; if (v > fs) { fs = v; fa = a; } }
  best.face = Math.atan2(Math.sin(fa), Math.cos(fa)); return best;
}
