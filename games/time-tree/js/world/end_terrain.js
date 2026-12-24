// The Last Evening: the place at the end of time. A sea so shallow that you can walk on it, and so still that the
// whole sky lies in it; the bare Time Tree on a low rise, with a round court at its feet; the isle where the Door
// stands; and three small isles with a moment on each. Plain maths (no three.js), so pages, workers and node all get
// the same places. x is east, z is south. The sun hangs in the north, a little to the right of the Tree, and has not
// moved for a very long time.
import { makeNoise, smooth, lerp } from '../core/noise.js';

export const HALF = 470;            // the map: -470..470 on x and z
export const FAR = 432;             // walk further out than this and the evening brings you back
export const SEA_Y = 0;             // the mirror
export const FLOOR = -0.15;         // the sand under it (up to Sprig's ankles, if beans had ankles)
export const KILL_Y = -60;

export const TREE = { x: 0, z: -158, y: 2.6, r: 24 };
export const COURT = { x: 0, z: -66, r: 34, step: 0.42, steps: 3, y: 0.2 };   // three round steps up to the great clock
export const COURT_Y = COURT.y + COURT.step * COURT.steps;
export const DOOR = { x: 0, z: 306 };
export const RING = { x: 0, z: -110, r: [104, 113, 122] };                    // the walls of pages round the Tree and its court

const N1 = makeNoise(9001), N2 = makeNoise(9013), N3 = makeNoise(9029);

// the isles: x, z, r (to where the shore begins), y (height), shore (how far the slope runs into the water)
const L = (id, x, z, r, y, shore, o = {}) => Object.assign({ id, x, z, r, y, shore, bump: 0.12, wob: 0.1, n: id.length * 1.7 + x * 0.013 }, o);
export const ISLES = [
  L('door', DOOR.x, DOOR.z + 2, 25, 1.0, 12, { look: 'dry', bump: 0.16 }),
  L('moss', -152, 168, 27, 1.15, 11, { look: 'cobble', bump: 0.05, wob: 0.07 }),
  L('kite', 168, 92, 26, 2.7, 9, { look: 'sky', bump: 0.2, wob: 0.16 }),
  L('rain', -172, -14, 25, 0.8, 7, { look: 'street', bump: 0.02, wob: 0.05 }),
  L('court', COURT.x, COURT.z, COURT.r + 8, COURT.y, 9, { look: 'pale', bump: 0.02, wob: 0.03 }),
  L('tree', TREE.x, TREE.z, 46, TREE.y, 30, { look: 'root', bump: 0.5, wob: 0.12 })
];
export const ISLE = {}; for (const I of ISLES) ISLE[I.id] = I;

// how far out the shore of an isle is at an angle
export function rimAt(I, a) { const c = Math.cos(a), s = Math.sin(a); return I.r * (1 + I.wob * N1(c * 1.4 + I.n, s * 1.4 - I.n) + I.wob * 0.45 * N2(c * 3.3 - I.n, s * 3.3 + I.n)); }
// one isle's height at a point (FLOOR outside it)
export function isleH(I, x, z) {
  const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz); if (d > I.r * 1.3 + I.shore + 2) return FLOOR;
  const rim = d < 0.01 ? I.r : rimAt(I, Math.atan2(dz, dx)), k = 1 - smooth(rim - I.shore * 0.35, rim + I.shore * 0.65, d);
  if (k <= 0) return FLOOR;
  const b = I.bump * (N3(x * 0.09, z * 0.09) + 0.4 * N3(x * 0.31 + 5, z * 0.31)) * k;
  return lerp(FLOOR - 0.1, I.y, k) + b;
}
export function height(x, z) { let h = FLOOR; for (const I of ISLES) { const q = isleH(I, x, z); if (q > h) h = q; } return h; }
export function isleAt(x, z, m = 0) { let best = null, bh = 0.02 - m; for (const I of ISLES) { const h = isleH(I, x, z); if (h > bh) { bh = h; best = I; } } return best; }
export function waterAt() { return -1e9; }   // (nowhere deep enough to swim)
export const wet = (x, z, y) => y < 0.06 && height(x, z) < 0.02;

// ---------- the colours of the ground (linear, 0..1) ----------
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const LOOK = {
  dry: [[0.62, 0.44, 0.24], [0.42, 0.27, 0.17]], cobble: [[0.35, 0.46, 0.17], [0.24, 0.35, 0.13]], sky: [[0.27, 0.56, 0.19], [0.17, 0.42, 0.15]],
  street: [[0.2, 0.19, 0.26], [0.13, 0.12, 0.19]], pale: [[0.66, 0.56, 0.52], [0.5, 0.41, 0.42]], root: [[0.5, 0.33, 0.25], [0.3, 0.19, 0.19]]
};
const SAND = [0.72, 0.58, 0.5], WET = [0.28, 0.2, 0.24];
export function groundColor(x, z, h = height(x, z)) {
  const I = isleAt(x, z, 0.12); if (!I) return SAND.map(v => v * 0.8);
  const [a, b] = LOOK[I.look], n = N2(x * 0.06 + 3, z * 0.06) * 0.5 + 0.5, m = N3(x * 0.35, z * 0.35) * 0.5 + 0.5;
  let c = mix(a, b, n * 0.7 + m * 0.3);
  c = mix(SAND, c, smooth(0.12, 0.12 + Math.min(0.55, I.y * 0.45), h));       // a collar of sand round every isle
  c = mix(WET, c, smooth(-0.02, 0.1, h));                                     // dark where the sea has wetted it
  return c;
}

// ---------- names ----------
export const REGION_NAMES = {
  evening: ['The Last Evening', 'After the last year', true], door: ['The Last Door', 'Nobody has come this way before'], moss: ['A Market Morning', 'Kept from the year 1,024'],
  kite: ['A Good Wind', 'Kept from the year 0'], rain: ['A Street in the Rain', 'Kept from the year 12,000'], court: ['The Court of the Clock', 'One minute to the end'], tree: ['The Time Tree', 'Every leaf it ever had']
};
// (and what the same places are called since the sun came up)
export const MORNING_NAMES = {
  evening: ['The Next Morning', 'After the last year', true], door: ['The Last Door', 'Somebody comes this way now and then'], moss: ['A Market Morning', 'Where the flour came down'],
  kite: ['A Good Wind', 'And it is still blowing'], rain: ['A Street in the Rain', 'Where the umbrella went up'], court: ['The Court of the Clock', 'It tells the time'], tree: ['The Time Tree', 'It has begun again']
};
export function regionName(x, z) { const I = isleAt(x, z, 0.1); return I ? I.id : 'evening'; }
