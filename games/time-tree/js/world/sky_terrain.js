// The shape and colour of the Sky Isles (Year 0): islands of grass and rock floating over a sea of clouds.
// One function gives the height of an island's top anywhere (or VOID over open sky), others the colour,
// what grows there and which island a point is on. Plain maths (no three.js), so the background workers,
// the page and node all get exactly the same islands.
//
// About 3 by 3 km of sky (x east, z south). The cloud sea lies at y = 0; the islands float 90 to 380 m up.
//   Heartspring (the young Time Tree, the middle)   Aerie (the sky village, east)    Sunfield Isle (meadows, west)
//   The Cascades (waterfalls, south)                Crystal Hollows (north-west)     Temple of First Light (high, north)
//   Stormcrown (the storm, north-east)              The Orchard (east)               The Old Rookery (ruins, far west)
//   Nimbus's Roost (very high, far north-west)      and many little islets, stepping stones and windharp rocks
import { makeNoise, fbm, ridged, clamp, smooth, lerp, Path } from '../core/noise.js';

export const HALF = 1500;          // the playable sky: -1500..1500 on x and z
export const VOID = -400;          // "no ground here" (open sky)
export const SEA_Y = 0;            // the top of the sea of clouds
export const KILL_Y = -25;         // falling below this puts Sprig back on the last safe ground

const N1 = makeNoise(501), N2 = makeNoise(517), N3 = makeNoise(533), N4 = makeNoise(549), N5 = makeNoise(565);

// ---------- the islands ----------
// x, z: middle; r: size; y: height of the grass; amp: how hilly; peak: a hill in the middle [height, width (0..1)];
// look: which colours; depth: how far the rock reaches down (x r); name/region for the banner
const L = (id, x, z, r, y, o = {}) => Object.assign({ id, x, z, r, y, amp: 4, peak: null, look: 'meadow', depth: 0.8, seed: id.length * 37 + Math.round(x * 0.13 + z * 0.07) }, o);
export const ISLANDS = [
  L('heart', 0, 0, 210, 150, { amp: 6, peak: [26, 0.38, -10, -40], look: 'heart', region: 'heart', depth: 0.9 }),
  L('aerie', 500, 150, 160, 196, { amp: 4, look: 'village', region: 'aerie', terrace: 1 }),
  L('sunfield', -570, 270, 230, 132, { amp: 7, look: 'meadow', region: 'sunfield', depth: 0.62 }),
  L('cascade', -20, 330, 82, 168, { amp: 6, peak: [12, 0.5, 0, 0], look: 'cascade', region: 'cascade' }),
  L('cascade2', 150, 525, 56, 132, { amp: 4, look: 'cascade', region: 'cascade' }),
  L('cascade3', -215, 525, 60, 206, { amp: 5, look: 'cascade', region: 'cascade' }),
  L('temple', 225, -645, 92, 318, { amp: 3, peak: [34, 0.45, 0, 10], look: 'temple', region: 'temple', depth: 1.15 }),
  L('hollows', -640, -380, 140, 92, { amp: 9, look: 'crystal', region: 'hollows', depth: 0.75 }),
  L('storm', 940, -480, 150, 250, { amp: 14, look: 'storm', region: 'storm', depth: 0.95 }),
  L('orchard', 845, 430, 122, 160, { amp: 5, look: 'orchard', region: 'orchard' }),
  L('rookery', -1050, 130, 112, 232, { amp: 8, look: 'ruin', region: 'rookery', depth: 1 }),
  L('roost', -985, -905, 88, 372, { amp: 5, peak: [24, 0.8, 6, 10], look: 'roost', region: 'roost', depth: 1.3 }),
  // islets on the way between the big islands (rope bridges and gliding stops)
  L('waystone', 285, 70, 36, 174, { amp: 1.5, look: 'meadow', region: 'skyroad' }),
  L('hearthrock', -282, 128, 32, 141, { amp: 1.5, look: 'meadow', region: 'skyroad' }),
  L('windstep', 128, -405, 40, 262, { amp: 2, look: 'temple', region: 'skyroad' }),
  L('glimstone', -420, -170, 30, 124, { amp: 2, look: 'crystal', region: 'skyroad' }),
  L('pearl', 690, 300, 30, 172, { amp: 1.5, look: 'orchard', region: 'skyroad' }),
  L('rookgate', -860, 175, 34, 204, { amp: 2, look: 'ruin', region: 'skyroad' }),
  // little islands for the windharps
  L('harpdawn', 238, -175, 26, 196, { amp: 1, look: 'harp', region: 'harpdawn' }),
  L('harpsun', -360, 520, 26, 134, { amp: 1, look: 'harp', region: 'harpsun' }),
  L('harpglass', -780, -150, 26, 96, { amp: 1, look: 'harp', region: 'harpglass' }),
  L('harpstorm', 735, -310, 28, 228, { amp: 1, look: 'harp', region: 'harpstorm' }),
  L('harpgold', 760, 620, 26, 150, { amp: 1, look: 'harp', region: 'harpgold' }),
  // half way out to the storm: somebody has to keep an eye on it
  L('galewatch', 672, -138, 24, 214, { amp: 1, look: 'temple', region: 'galewatch', depth: 1.2 }),
  // the Wind Stair: islets from the Crystal Hollows up to the Highest Roost, each with a column of rising air
  L('stair1', -778, -566, 13, 150, { amp: 0.8, look: 'roost', region: 'windstair', depth: 1.5 }),
  L('stair2', -826, -684, 12, 214, { amp: 0.8, look: 'roost', region: 'windstair', depth: 1.5 }),
  L('stair3', -918, -752, 13, 282, { amp: 0.8, look: 'roost', region: 'windstair', depth: 1.5 }),
  // far isles that only wings can reach (world/hidden_isles.js)
  L('dragonrest', -330, -1180, 94, 236, { amp: 1.6, look: 'ruin', region: 'dragonrest', depth: 0.7 }),
  L('moonwell', 1290, 150, 46, 86, { amp: 1.4, look: 'night', region: 'moonwell', depth: 1.2 }),
  L('cloudhall', -330, -640, 80, 604, { amp: 0.8, look: 'cloud', region: 'cloudhall', depth: 0.3 })
];
// stepping stones between two islands: [from, to] (all the gaps alike, at heights between the two edges)
export const HOPS = [['cascade', 'cascade2'], ['sunfield', 'harpsun'], ['hollows', 'harpglass'], ['orchard', 'harpgold']];
// rope bridges between islands: [from, to] (each end stands a few metres in on the grass)
const BRIDGE_PAIRS = [['heart', 'waystone'], ['waystone', 'aerie'], ['heart', 'hearthrock'], ['hearthrock', 'sunfield'], ['heart', 'cascade'],
  ['aerie', 'pearl'], ['pearl', 'orchard'], ['rookgate', 'rookery']];
export const BRIDGES = [];
// a bridge that broke long ago (it would have been as steep as a ladder): only its two ends still hang there
export const BROKEN = [];
// an island that is only scenery (far off, beyond where Sprig can go): the same shapes, not in the lookup grid
export function sceneryIsland(id, x, z, r, y, o = {}) { const I = L(id, x, z, r, y, o); seedIsland(I); I.rmax = I.r * 1.26; I.D = I.r * I.depth + 26; return I; }
// rising air: [x, z, radius, top height] (gliding in it lifts you)
export const UPDRAFTS = [
  [60, -178, 11, 350],      // Heartspring's north edge: up and over to Windstep and the Temple
  [150, -390, 9, 420],      // Windstep -> the Temple of First Light
  [-178, -110, 11, 260],    // Heartspring's west side -> Crystal Hollows
  [-120, 380, 9, 300],      // the Cascades -> the high cascade
  [-470, -300, 10, 220],    // Crystal Hollows back up
  [-760, 420, 10, 330],     // Sunfield's west edge -> the Old Rookery
  [400, 300, 10, 320],      // Aerie's south side
  [630, 40, 11, 380],       // Aerie's north edge (towards the storm; the storm winds stop you until it calms)
  [150, 470, 9, 230],       // the low cascade, back up
  // the Wind Stair (it only carries somebody the winds know: the one with Halcyon's Plume)
  [-722, -506, 10, 196], [-792, -598, 9, 262], [-846, -708, 9, 332], [-934, -783, 10, 446],
  [172, -551, 9, 440],      // the Temple's south edge -> high over the golden dome
  [-384, -150, 9, 262],     // Glimstone -> home to Heartspring
  [683, -169, 9, 330],      // Galewatch -> the Storm Harp
  [763, -333, 9, 330],      // the Storm Harp -> Stormcrown (choked while the storm still throws everybody back)
  [-809.5, 191.5, 9, 290]   // where the bridge to the Rook Gate broke: up to it, or straight on to the Old Rookery
];
export const STAIR = [9, 10, 11, 12], STORMY = [16];
// the golden dome of the temple: a place to land that is no island [x, z, radius, height of its top]
export const DOME = [225, -635, 11, 373];
// ponds on the islands: [x, z, radius, water height (worked out below from the ground around it)]
export const PONDS = [[-30, 40, 26, 0], [-20, 318, 14, 0], [-600, 300, 30, 0], [845, 450, 16, 0], [1290, 150, 15, 0]];
// little streams that run from a pond (or a spring) to an island's edge and pour off it into the sky
// (pts: the way they run; the last point lies past the edge; w: width)
const STREAM_DEFS = [
  { id: 'heartrun', island: 'heart', from: 0, pts: [[-28, 62], [-14, 104], [-30, 146], [-40, 186], [-46, 240]], w: 4.2 },
  { id: 'cascaderun', island: 'cascade', from: 1, pts: [[-14, 330], [8, 360], [30, 384], [52, 404]], w: 3.4 },
  { id: 'cascade3run', island: 'cascade3', pts: [[-226, 512], [-206, 536], [-186, 556], [-160, 590]], w: 3 },
  { id: 'sunrun', island: 'sunfield', from: 2, pts: [[-604, 328], [-616, 380], [-640, 430], [-660, 520]], w: 3.6 }
];
export const STREAMS = [];

// ---------- looking islands up quickly ----------
const GRID = 96, G0 = -2200, GN = Math.ceil(4400 / GRID);
const cells = new Array(GN * GN);
function seedIsland(I) { I.n1 = I.seed * 0.37; I.n2 = I.seed * 0.71; }
for (const I of ISLANDS) seedIsland(I);
const BY = {}; for (const I of ISLANDS) BY[I.id] = I;
let CARVE = false;      // (true once the ponds and streams below are known)
// the point on an island's edge facing another point, pulled in by 'inset' metres
function edgeToward(I, x, z, inset) { const a = Math.atan2(z - I.z, x - I.x), r = rimAtRaw(I, a) - inset; return [I.x + Math.cos(a) * r, I.z + Math.sin(a) * r, a]; }
for (const [a, b] of HOPS) {
  // stones about 12 m across, with jumps of 4 to 5 m between them (and to the islands' edges). They run 14 m beside
  // the straight line, where a bridge of wind may grow later (game/harps.js)
  const A = BY[a], B = BY[b], beside = (I, J, m) => { const w = Math.atan2(J.z - I.z, J.x - I.x) + m / rimAtRaw(I, Math.atan2(J.z - I.z, J.x - I.x)), r = rimAtRaw(I, w); return [I.x + Math.cos(w) * r, I.z + Math.sin(w) * r]; };
  const [ax, az] = beside(A, B, 14), [bx, bz] = beside(B, A, -14), G = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / G, uz = (bz - az) / G;
  const n = Math.max(1, Math.round((G - 6) / 17)), R = i => 5.5 + (i % 2), sum = Array.from({ length: n }, (_, i) => 2 * R(i + 1)).reduce((p, c) => p + c, 0), gap = (G - sum) / (n + 1);
  const at = (I, x, z) => topOf(I, x, z, uOf(I, x, z)), ya = at(A, ax - ux * 2, az - uz * 2), yb = at(B, bx + ux * 2, bz + uz * 2);
  for (let i = 1, d = 0; i <= n; i++) {
    d += gap + R(i); const t = d / G, w = i % 2 ? 1.2 : -1.2, x = ax + ux * d - uz * w, z = az + uz * d + ux * w, y = ya + (yb - ya) * t + (i % 2 ? 0.2 : 0) + 0.6; d += R(i);
    const S = L('stone' + a + i, x, z, R(i), y, { amp: 0.3, look: 'stone', region: 'skyroad', depth: 1.6, small: true }); seedIsland(S); ISLANDS.push(S);
  }
}
for (const [a, b] of BRIDGE_PAIRS) {
  const A = BY[a], B = BY[b], [ax, az] = edgeToward(A, B.x, B.z, 4), [bx, bz] = edgeToward(B, A.x, A.z, 4);
  BRIDGES.push([ax, az, bx, bz, a, b]);
}
{ const A = BY.sunfield, B = BY.rookgate, [ax, az] = edgeToward(A, B.x, B.z, 4), [bx, bz] = edgeToward(B, A.x, A.z, 4); BROKEN.push([ax, az, bx, bz, 'sunfield', 'rookgate']); }
for (const I of ISLANDS) {
  I.rmax = I.r * 1.26;
  I.D = I.r * I.depth + (I.small ? 4 : 26);
  const a = Math.floor((I.x - I.rmax - G0) / GRID), b = Math.floor((I.x + I.rmax - G0) / GRID), c = Math.floor((I.z - I.rmax - G0) / GRID), d = Math.floor((I.z + I.rmax - G0) / GRID);
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { if (i < 0 || j < 0 || i >= GN || j >= GN) continue; const k = j * GN + i; (cells[k] || (cells[k] = [])).push(I); }
}
export const BYID = {}; for (const I of ISLANDS) BYID[I.id] = I;
function islandOf(x, z) { const h = islandAt(x, z); return h ? h.I : null; }
function uOf(I, x, z) { const dx = x - I.x, dz = z - I.z; return Math.hypot(dx, dz) / rimAtRaw(I, Math.atan2(dz, dx)); }
// the edge of an island at an angle (a wobbly circle)
export function rimAt(I, a) { return rimAtRaw(I, a); }
function rimAtRaw(I, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return I.r * (1 + 0.15 * N1(c * 1.25 + I.n1, s * 1.25 + I.n2) + 0.065 * N2(c * 3.1 + I.n2, s * 3.1 - I.n1) + 0.025 * N3(c * 7 + I.n1, s * 7));
}
// the island under a point (and how far out from its middle: u = 0 middle, 1 edge)
const _hit = { I: null, u: 0, a: 0, rim: 0 };
export function islandAt(x, z) {
  const i = Math.floor((x - G0) / GRID), j = Math.floor((z - G0) / GRID);
  if (i < 0 || j < 0 || i >= GN || j >= GN) return null;
  const L = cells[j * GN + i]; if (!L) return null;
  for (let q = 0; q < L.length; q++) {
    const I = L[q], dx = x - I.x, dz = z - I.z, d2 = dx * dx + dz * dz;
    if (d2 > I.rmax * I.rmax) continue;
    const a = Math.atan2(dz, dx), rim = rimAt(I, a), d = Math.sqrt(d2);
    if (d <= rim) { _hit.I = I; _hit.u = d / rim; _hit.a = a; _hit.rim = rim; return _hit; }
  }
  return null;
}
// the height of an island's grass at a point (u from islandAt)
export function topOf(I, x, z, u) {
  let h = I.y + fbm(N4, x / 90 + I.n1, z / 90, 3) * I.amp + N5(x / 23, z / 23) * I.amp * 0.18;
  if (I.peak) {
    const [ph, pw, ox, oz] = I.peak, d = Math.hypot(x - I.x - (ox || 0), z - I.z - (oz || 0)) / (I.r * pw);
    h += ph * Math.pow(Math.max(0, 1 - d * d), 2) * (0.85 + 0.15 * ridged(N3, x / 40, z / 40, 2));
  }
  // (soft steps in the meadow, each one gentle enough to walk up)
  if (I.terrace) { const t = (h - I.y) / 4 + 0.5, k = Math.floor(t), f = t - k; h = h * 0.4 + (I.y + (k - 1 + smooth(-0.3, 0.3, f) + smooth(0.7, 1.3, f)) * 4) * 0.6; }
  // the edge rounds off
  const e = smooth(0.84, 1.0, u);
  h -= e * e * Math.min(6, 1.5 + I.r * 0.03);
  if (CARVE && I.flats) for (const F of I.flats) { const d = Math.hypot(x - F.x, z - F.z); if (d < F.r2) h = lerp(F.y, h, smooth(F.r, F.r2, d)); }
  if (CARVE && I.water) h = carve(I, x, z, h);
  if (I.stair) h = stairCut(x, z, h);
  return h;
}
// ponds and stream beds dug into an island's top
function carve(I, x, z, h) {
  for (const P of I.water) {
    if (P.pond) {
      const d = Math.hypot(x - P.x, z - P.z), r = P.r; if (d > r + 14) continue;
      const t = d < r ? P.y - 0.25 - 2.4 * (1 - (d / r) * (d / r)) : P.y - 0.25 + (d - r) * 0.45;
      h = Math.min(h, t);
    } else {
      const st = P.path.near(x, z); if (!st || st.d > P.w + 10) continue;
      const wy = streamY(P, st.s), hw = P.w * 0.5;
      const bed = wy - 1.1 + smooth(0, hw, st.d) * 0.55;
      h = Math.min(h, lerp(bed, Math.max(bed, Math.min(h, wy + 0.6 + (st.d - hw) * 0.5)), smooth(hw * 0.7, hw + 1.5, st.d)));
      h = Math.min(h, lerp(h, wy + 0.5 + Math.max(0, st.d - hw) * 0.35, 1 - smooth(hw + 2, hw + 10, st.d)));
    }
  }
  return h;
}
export function streamY(S, s) { const f = clamp(s / 3, 0, S.ys.length - 1), i = Math.floor(f), t = f - i, j = Math.min(S.ys.length - 1, i + 1); return S.ys[i] + (S.ys[j] - S.ys[i]) * t; }
export function height(x, z) {
  const hit = islandAt(x, z);
  return hit ? topOf(hit.I, x, z, hit.u) : VOID;
}
// the height of the underside's rock at a point (roughly), for bumping into islands from the side or below
export function bottomOf(I, u) { const t = 1 - Math.pow(Math.min(1, u), 4 / 3); return I.y - 2 - I.D * Math.pow(t, 1.1); }

// ---------- regions ----------
export const REGION_NAMES = {
  heart: ['Heartspring', 'The young Time Tree'],
  aerie: ['Aerie', 'The village above the clouds'],
  sunfield: ['Sunfield Isle', 'Meadows in the morning of the world'],
  cascade: ['The Cascades', 'Rivers that fall into the sky'],
  temple: ['Temple of First Light', 'Where the first Keepers learned'],
  hollows: ['Crystal Hollows', 'Caves of singing stone'],
  storm: ['Stormcrown', 'A storm that never ends'],
  orchard: ['The Orchard', 'Sky-apples and honeybees'],
  rookery: ['The Old Rookery', 'Ruins older than time'],
  roost: ['Nimbus\'s Roost', 'The cloud dragons\' nest'],
  windstair: ['The Wind Stair', 'Every wind here belongs to a young dragon'],
  galewatch: ['Galewatch', 'Somebody has to keep an eye on the storm'],
  skyroad: ['The Sky Road', 'Bridges, stones and open air'],
  dragonrest: ['Dragonrest', 'Where the first dragon lay down'],
  moonwell: ['The Moonwell', 'A piece of the night that fell into a pond'],
  cloudhall: ['The Hall of Winds', 'Seven nests above the weather'],
  harps: ['A Windharp', 'It sang before the storm came'],
  harpdawn: ['The Dawn Harp', 'The first harp to wake each morning'],
  harpsun: ['The Sun Harp', 'It played the noon over the meadows'],
  harpglass: ['The Glass Harp', 'Strings grown in the Crystal Hollows'],
  harpstorm: ['The Storm Harp', 'On the edge of the endless storm'],
  harpgold: ['The Golden Harp', 'It sang the orchards ripe'],
  sky: ['Open Sky', 'Nothing below but clouds']
};
export function regionName(x, z) { const h = islandAt(x, z); return h ? h.I.region : 'sky'; }
// weights the sound and the drifting particles use (high up = windy)
export function regionAt(x, z) {
  const h = islandAt(x, z), id = h ? h.I.region : 'sky';
  return { peaks: id === 'roost' || id === 'temple' ? 0.6 : id === 'sky' ? 0.8 : 0.1, island: id, storm: id === 'storm' ? 1 : 0, crystal: id === 'hollows' ? 1 : 0, village: id === 'aerie' ? 1 : 0 };
}

// ---------- colour ----------
const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2)); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// each island's grass: [main, light, dark]
const LOOKS = {
  meadow: ['#83d356', '#c4e86a', '#4fb24e'], heart: ['#7ed866', '#d4f08a', '#4caf5c'], village: ['#8ccf5a', '#bfe27a', '#5aa84a'],
  cascade: ['#62cf7a', '#a6ea8a', '#3aa46a'], temple: ['#a9d96a', '#e8f0a0', '#78b85a'], crystal: ['#6fbf8a', '#9fe0c0', '#3f8f78'],
  storm: ['#7a8f7a', '#a8b090', '#4e6a5e'], orchard: ['#93d65a', '#d8ec7a', '#5fae48'], ruin: ['#9fbf68', '#cdd890', '#6e9a52'],
  roost: ['#93d08c', '#c2e8a2', '#62b28a'], harp: ['#8fdc74', '#d0f094', '#5cb85e'], stone: ['#9aa08e', '#c0c4b0', '#7a7f72'],
  night: ['#4aa58e', '#86dcc0', '#2f6f80'], cloud: ['#cdd3f0', '#ece6f6', '#a9b6e6']
};
for (const k in LOOKS) LOOKS[k] = LOOKS[k].map(lin);
const DIRT = lin('#a07a52'), DIRT2 = lin('#7e5c40'), ROCK = lin('#b8a58e'), ROCK2 = lin('#8f8278'), PATH = lin('#d8bf8a'), SAND = lin('#efe0b0');
export function groundColor(x, z, h, ny) {
  const hit = islandAt(x, z);
  if (!hit) return { c: lin('#cfe4f6'), rock: 0, road: 0 };
  const I = hit.I, u = hit.u, Lk = LOOKS[I.look] || LOOKS.meadow;
  const n1 = fbm(N2, x / 60, z / 60, 2) * 0.5 + 0.5, n2 = N5(x / 14, z / 14) * 0.5 + 0.5;
  if (I.look === 'cloud') return { c: mix3(mix3(Lk[2], Lk[0], smooth(0.25, 0.65, n2)), Lk[1], smooth(0.4, 0.8, n1) * 0.8), rock: 0, road: 0 };   // (cloud all the way through)
  let c = mix3(mix3(Lk[2], Lk[0], smooth(0.2, 0.6, n1)), Lk[1], smooth(0.55, 0.9, n1) * 0.7);
  c = mix3(c, mix3(Lk[0], Lk[1], n2), 0.25);
  // paths across the bigger islands (to the bridges and the middle)
  const road = pathAt(I, x, z);
  if (road > 0) c = mix3(c, mix3(PATH, DIRT, n2 * 0.4), road * 0.85);
  // ponds have sandy shores
  for (const [px, pz, pr] of PONDS) { const d = Math.hypot(x - px, z - pz); if (d < pr + 5) c = mix3(c, SAND, smooth(pr + 5, pr + 1, d) * 0.8); }
  if (I.water) for (const S of I.water) if (!S.pond) { const st = S.path.near(x, z); if (st) { const w = S.w * 0.5; c = mix3(c, mix3(SAND, DIRT, 0.4), smooth(w + 2.5, w, st.d) * 0.85); } }
  // the edge: a band of earth and rock
  c = mix3(c, mix3(DIRT, DIRT2, n2), smooth(0.9, 0.985, u + (n1 - 0.5) * 0.04));
  let rock = smooth(0.8, 0.6, ny);
  if (I.look === 'crystal' || I.look === 'storm' || I.look === 'stone') rock = Math.max(rock, smooth(0.6, 0.85, n1) * 0.6);
  if (rock > 0) c = mix3(c, mix3(ROCK, ROCK2, n2), rock * 0.5);
  return { c, rock: clamp(rock, 0, 1), road };
}
// paths: from the middle of each big island out to its bridges and landmarks
const PATHS = {};
export function addPath(id, pts) { (PATHS[id] || (PATHS[id] = [])).push(pts); }
function pathAt(I, x, z) {
  const L = PATHS[I.id]; if (!L) return 0;
  let best = 1e9;
  for (const pts of L) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best) best = d;
  }
  return smooth(3.4, 1.6, best + N5(x / 5, z / 5) * 0.6);
}
// the bridges' ends get a path to the island's middle
for (const [ax, az, bx, bz] of [...BRIDGES, ...BROKEN]) {
  for (const [x, z] of [[ax, az], [bx, bz]]) { const h = islandAt(x, z); if (h && !h.I.small && h.I.r > 45) addPath(h.I.id, [[x, z], [h.I.x * 0.7 + x * 0.3, h.I.z * 0.7 + z * 0.3], [h.I.x, h.I.z]]); }
}

// ---------- what grows ----------
export function growth(x, z, h, ny) {
  const hit = islandAt(x, z);
  if (!hit) return { grass: 0, tall: 0, forest: 0, flowers: 0, village: 0, road: 0, edge: 1 };
  const I = hit.I, u = hit.u, road = pathAt(I, x, z), flat = smooth(0.7, 0.88, ny);
  if (I.look === 'cloud') return { grass: 0, tall: 0, forest: 0, flowers: 0, village: 0, road: 0, edge: smooth(0.86, 0.97, u), look: 'cloud', u };
  const edge = smooth(0.86, 0.97, u), pond = (PONDS.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 2) || streamNear(I, x, z, 2.5)) ? 1 : 0;
  const free = (1 - road) * (1 - edge * 0.85) * (1 - pond);
  const grove = smooth(0.1, 0.5, fbm(N3, x / 160 + I.n1, z / 160, 2) + 0.15);
  const look = I.look;
  return {
    grass: free * flat * (look === 'stone' ? 0.25 : look === 'storm' ? 0.55 : 1),
    tall: free * flat * (look === 'meadow' || look === 'orchard' ? smooth(0.2, 0.8, fbm(N4, x / 70, z / 70, 2) + 0.2) * 0.8 : 0),
    forest: free * flat * grove * (look === 'village' || look === 'temple' || look === 'harp' || look === 'stone' ? 0.15 : look === 'meadow' ? 0.45 : 0.85),
    flowers: free * flat * (look === 'storm' ? 0.1 : 1) * (0.4 + 0.6 * smooth(0.3, 0.7, N2(x / 50, z / 50) * 0.5 + 0.5)),
    village: look === 'village' ? 1 - smooth(I.r * 0.55, I.r * 0.8, Math.hypot(x - I.x, z - I.z)) : 0,
    road, edge, look, u
  };
}
// is a point in (or within m metres of) one of an island's streams?
function streamNear(I, x, z, m) {
  if (!I.water) return false;
  for (const S of I.water) if (!S.pond) { const st = S.path.near(x, z); if (st && st.d < S.w * 0.5 + m) return true; }
  return false;
}
// the water's surface at a point on the islands (or -Infinity)
export function waterAt(x, z) {
  const h = islandAt(x, z); if (!h || !h.I.water) return -Infinity;
  let w = -Infinity;
  for (const P of h.I.water) {
    if (P.pond) { if (Math.hypot(x - P.x, z - P.z) < P.r + 1) w = Math.max(w, P.y); }
    else { const st = P.path.near(x, z); if (st && st.d < P.w * 0.5 + 0.5) w = Math.max(w, streamY(P, st.s)); }
  }
  return w;
}
// rising air at a point: how strongly it lifts (m/s), 0 outside the columns
// (rising air the Gloom has choked sinks instead: 0 = clear, 1 = choked)
export const DRAFT_GLOOM = UPDRAFTS.map(() => 0);
export const DRAFT_ON = UPDRAFTS.map((u, i) => STAIR.includes(i) ? 0 : 1);      // (0: this column does not blow)
export function liftAt(x, y, z) {
  let k = 0, down = 0;
  for (let i = 0; i < UPDRAFTS.length; i++) {
    const [ux, uz, r, top] = UPDRAFTS[i];
    const d = Math.hypot(x - ux, z - uz); if (d > r * 1.6) continue;
    const f = (1 - smooth(r * 0.7, r * 1.6, d)) * (1 - smooth(top - 40, top, y)) * DRAFT_ON[i], g = DRAFT_GLOOM[i];
    k = Math.max(k, f * 14 * (1 - g)); down = Math.max(down, f * g);
  }
  return k - down * 9;
}
// the middle of the column of rising air at a point (or null): it holds a glider that lets go of the keys
export function draftAt(x, z) {
  let best = null, bd = 1e9;
  for (let i = 0; i < UPDRAFTS.length; i++) { const [ux, uz, r] = UPDRAFTS[i], d = Math.hypot(x - ux, z - uz); if (d < r * 1.6 && d < bd && DRAFT_GLOOM[i] < 0.5 && DRAFT_ON[i] > 0.5) { bd = d; best = [ux, uz]; } }
  return best;
}
// ---------- flat places for buildings: [x, z, flat out to, blended out to, how much higher or lower, or the one it is level with] (the level: the ground in the middle) ----------
export const FLATS = { portal: [40, 52, 10, 22], plaza: [500, 150, 20, 38], temple: [225, -635, 17, 28], roost: [-976, -890, 29, 44], rookery: [-1050, 130, 18, 30], orchard: [858, 400, 9, 18],
  pool: [-580, -408, 10, 29],     // a dell in the Crystal Hollows, where a pool of night lies (world/rest_spots.js)
  crown: [880, -530, 37, 56, -4.5],   // the floor inside the crown of Stormcrown (world/stormnest.js), a little sunk
  eyrie: [845, -559.1, 12, 21, 'crown'],   // and the nest at its edge, level with it
  cradle: [-500, 360, 9, 18],
  rest: [-330, -1180, 58, 80], hall: [-330, -640, 52, 68] };   // the Cradle on Sunfield (the same spot as the forest's Firstday Oak: world/oak.js); the old dragon's bed and the floor of the Hall of Winds
for (const id in FLATS) {
  const [x, z, r, r2, dy = 0] = FLATS[id], I = islandOf(x, z); if (!I) continue;
  (I.flats || (I.flats = [])).push({ id, x, z, r, r2, y: typeof dy === 'string' ? I.flats.find(f => f.id === dy).y : topOf(I, x, z, uOf(I, x, z)) + dy });
}
// ---------- the ponds and streams (worked out once, last, when everything above exists) ----------
// the ponds' water lies a little below the lowest ground around them
for (const P of PONDS) {
  const I = islandOf(P[0], P[1]); if (!I) continue;
  let lo = 1e9; for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2, x = P[0] + Math.cos(a) * (P[2] + 2), z = P[1] + Math.sin(a) * (P[2] + 2); lo = Math.min(lo, topOf(I, x, z, uOf(I, x, z))); }
  P[3] = lo - 0.35;
  (I.water || (I.water = [])).push({ pond: true, x: P[0], z: P[1], r: P[2], y: P[3] });
}
// the streams run downhill only; where one leaves its island's edge it becomes a waterfall
for (const D of STREAM_DEFS) {
  const I = BYID[D.island], path = new Path(D.pts, { reach: 24 }), ys = [];
  let y = D.from !== undefined ? PONDS[D.from][3] - 0.05 : 1e9, fall = null;
  for (let s = 0; s <= path.total + 0.01; s += 3) {
    const p = path.at(s), u = uOf(I, p.x, p.z);
    if (u >= 0.985 && !fall) fall = { x: p.x, z: p.z, s, a: Math.atan2(p.dx, p.dz) };
    let g = 1e9; for (const [ox, oz] of [[0, 0], [-p.dz * 2.5, p.dx * 2.5], [p.dz * 2.5, -p.dx * 2.5]]) { const uu = uOf(I, p.x + ox, p.z + oz); if (uu < 1) g = Math.min(g, topOf(I, p.x + ox, p.z + oz, uu)); }
    if (g < 1e8) y = Math.min(y, g - 0.9);
    ys.push(y);
  }
  const S = { id: D.id, island: D.island, path, ys, w: D.w, fall };
  if (fall) fall.y = streamY(S, fall.s);
  STREAMS.push(S); (I.water || (I.water = [])).push(S);
}
CARVE = true;

// ---------- the Keepers' Stair: from the meadow in the south, round the west side of the temple's rock, up to the temple ----------
// Its middle line: [x, z, y, metres from its foot]. (The ground is cut to it here, a little lower than the steps; the steps
// and walls themselves are built in sky_places.js.) Two landings are round: [x, z, y, radius]: at the turn, and at the top.
export const KEEPERS = { x: FLATS.temple[0], z: FLATS.temple[1], pts: [], discs: [], W: 2, turn: 0, top: 0, total: 0, end: 3.927 };
{
  const K = KEEPERS, I = islandOf(K.x, K.z), A = 1.745, pol = (a, r) => [K.x + Math.cos(a) * r, K.z + Math.sin(a) * r], ground = p => topOf(I, p[0], p[1], uOf(I, p[0], p[1]));
  const foot = pol(A, 41), y0 = ground(foot) + 0.05, y1 = ground(pol(A, 29.3)), y2 = I.flats.find(f => f.id === 'temple').y, P = K.pts;
  P.push([...foot, y0]); P.push([...pol(A, 30.3), y1]); P.push([...pol(A, 27.8), y1]);
  const a0 = A + 0.09, a1 = K.end - 0.17, n = 32; for (let i = 0; i <= n; i++) { const t = i / n; P.push([...pol(a0 + (a1 - a0) * t, 20.9 + 6.9 * Math.pow(1 - t, 1.35)), 0]); }
  P.push([...pol(K.end, 20.9), y2]);
  P.forEach((p, i) => { p.push(i ? P[i - 1][3] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0); });
  K.turn = P[2][3]; K.total = P[P.length - 1][3]; const s0 = K.turn + 2.4, s1 = K.total - 4.3; for (let i = 3; i < P.length - 1; i++) P[i][2] = y1 + (y2 - y1) * clamp((P[i][3] - s0) / (s1 - s0), 0, 1);
  K.from = s0; K.to = s1; K.slope = (y2 - y1) / (s1 - s0); K.top = y2; K.discs.push([P[2][0], P[2][1], y1, 2.75], [P[P.length - 1][0], P[P.length - 1][1], y2, 3.5]);
  I.stair = true;
}
// a point of it, s metres from its foot: [x, z, y, and which way it runs there]
export function stairAt(s) {
  const P = KEEPERS.pts; let i = 0; while (i < P.length - 2 && P[i + 1][3] < s) i++;
  const a = P[i], b = P[i + 1], L = b[3] - a[3], t = clamp((s - a[3]) / L, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L];
}
// the nearest place on it: d metres away, s metres from its foot (null: nowhere near)
const _near = { d: 0, s: 0, y: 0, inner: false };
export function stairNear(x, z) {
  const K = KEEPERS, P = K.pts, r = Math.hypot(x - K.x, z - K.z); if (r > 47 || r < 13) return null; let best = 1e9;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz), 0, 1), px = a[0] + ux * t, pz = a[1] + uz * t, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; _near.d = d; _near.s = a[3] + (b[3] - a[3]) * t; _near.y = a[2] + (b[2] - a[2]) * t; _near.inner = i > 1 && r < Math.hypot(px - K.x, pz - K.z); }
  }
  return _near;
}
function stairCut(x, z, h) {
  const N = stairNear(x, z); if (!N) return h;
  let e = Math.max(0, N.d - (N.inner ? 3.35 : 2.45)), y = N.y - 0.6;
  for (const [X, Z, Y, R] of KEEPERS.discs) { const q = Math.max(0, Math.hypot(x - X, z - Z) - R - 0.3); if (q < e || (q === 0 && e === 0)) { e = q; y = Y - 0.35; } }
  return clamp(h, y - e * 4, y + e * 4.5);
}
