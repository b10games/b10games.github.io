// The shape and colour of the Magic Forest (Year 1,024): one function gives the height of the ground
// anywhere, another the region and the colour. Everything here is plain maths (no three.js), so the
// background workers, the page and node all get exactly the same world.
//
// The world is 3.2 km x 3.2 km (x east, z south; -z is north). A ring of high mountains closes it in.
//   Mossbrook (the village, south)    Sunpetal Meadows (flowers round it)   Wilted Glade (first dark grove)
//   Whisperwood (giant trees, SW)     Gloomfen (dark swamp, W)              Antler Ring (the stag's stone circle)
//   Heartroot Hill + the Time Tree (middle)                                 Silverthread River (north -> east)
//   Lake Glimmer + Silverfall (east)  Amber Fields (golden grass, NW)       Ruins of Aldermoor (NE)
//   Highcrag Peaks (snowy mountains, north)
import { makeNoise, fbm, ridged, clamp, lerp, smooth, Path, hash2, segDist } from '../core/noise.js';

export const HALF = 1600;            // the walkable world: -1600..1600 on x and z
export const LAKE_Y = 8;             // Lake Glimmer's water level (m)
export const FEN_Y = 14.2;           // the still water in Gloomfen

const N1 = makeNoise(11), N2 = makeNoise(23), N3 = makeNoise(37), N4 = makeNoise(51), N5 = makeNoise(77), N6 = makeNoise(91);

// ---------- places ----------
export const P = {
  village: { x: 150, z: 880, r: 118 },          // Mossbrook
  glade: { x: -215, z: 745, r: 120 },           // the Wilted Glade (first Root Shrine)
  hollow: { x: -470, z: 930, r: 36 },           // the Hollow Stump (first Timeseed)
  tree: { x: -40, z: -60, r: 120 },             // the Time Tree on Heartroot Hill
  lake: { x: 880, z: 620, rx: 330, rz: 260 },   // Lake Glimmer
  isle: { x: 935, z: 585, r: 46 },              // the little island in the lake
  mesa: { x: 1400, z: 600, r: 150 },            // the high shelf east of the lake (Silverfall drops from its cliff)
  whisper: { x: -660, z: 560, r: 520 },         // Whisperwood
  fen: { x: -1110, z: -20, r: 430 },            // Gloomfen
  arena: { x: -905, z: 255, r: 46 },            // the Antler Ring (boss 1)
  amber: { x: -760, z: -800, r: 560 },          // Amber Fields
  farms: { x: -620, z: -640, r: 90 },           // Thistledown Farms
  ruins: { x: 780, z: -640, r: 270 },           // Ruins of Aldermoor
  peaks: { z: -900 },                           // Highcrag Peaks start here and rise to the north
  caves: { x: 240, z: -1060, r: 30 },           // Echo Caverns' mouth
  oak: { x: -500, z: 360 },                     // the Firstday Oak, grown from Orin's acorn (world/oak.js)
  keep: { x: 800, z: -670 },                    // the Keepers' tower in the Ruins of Aldermoor (world/keepers.js)
  elder: { x: -985, z: -905 }                   // where the old dragon lies in the Amber Fields (game/ribbon.js)
};

// ---------- rivers and roads ----------
// Silverthread River: from a spring high in the peaks, down past the Time Tree, through Mossbrook and into the lake
export const RIVER = new Path([
  [120, -1330], [150, -1120], [90, -930], [210, -700], [330, -470], [300, -260], [250, -60], [330, 160],
  [270, 380], [200, 560], [215, 760], [262, 905], [395, 1000], [560, 985], [655, 860], [700, 760]
], { reach: 135 });
// a little stream from the mesa that falls over the cliff into the lake (Silverfall)
export const STREAM = new Path([[1530, 450], [1450, 530], [1350, 580], [1270, 600], [1233, 604]], { reach: 40 });
export const FALL = { x: 1230, z: 604 };   // where Silverfall leaves the cliff
export const MESA_Y = 96;            // the top of the shelf
let VILLAGE_Y = 26;                  // Mossbrook's ground (a little above the river, worked out at the start)
export const ROADS = [
  new Path([[150, 880], [40, 830], [-90, 790], [-215, 745]], { reach: 20 }),                       // Mossbrook -> Wilted Glade
  new Path([[-215, 745], [-330, 800], [-470, 900]], { reach: 20 }),                                // -> Hollow Stump
  new Path([[-215, 745], [-420, 640], [-610, 520], [-760, 380], [-905, 255]], { reach: 20 }),     // -> Antler Ring through Whisperwood
  new Path([[150, 880], [140, 720], [100, 520], [40, 300], [-10, 120], [-40, 20]], { reach: 20 }), // -> the Time Tree
  new Path([[-40, -140], [-200, -330], [-420, -520], [-620, -640]], { reach: 20 }),               // -> Thistledown Farms
  new Path([[60, -120], [300, -330], [560, -520], [780, -640]], { reach: 20 }),                   // -> Aldermoor
  new Path([[150, 880], [330, 830], [520, 760], [600, 700]], { reach: 20 }),                       // -> the lake shore
  new Path([[150, 880], [158, 940], [160, 972]], { reach: 20 })                                    // Mossbrook's lane down to the farm
];
const ROAD_W = 2.6;

// ---------- the river's water line ----------
// The water must always run downhill and never float above the ground, so it is worked out from the
// ground the river would have without its bed: walking downstream it may only go down.
const RIV_N = Math.ceil(RIVER.total / 6) + 1, RIV_Y = new Float32Array(RIV_N), RIV_W = new Float32Array(RIV_N);
function initRiver() {
  // 1. the ground along the river (the lowest of three points across it)
  const g = new Float32Array(RIV_N);
  for (let i = 0; i < RIV_N; i++) {
    const s = Math.min(RIVER.total, i * 6), p = RIVER.at(s);
    let m = 1e9; for (const o of [0, -8, 8]) m = Math.min(m, natural(p.x - p.dz * o, p.z + p.dx * o)); g[i] = m;
  }
  // 2. smoothed over about 150 m each way
  const sm = new Float32Array(RIV_N);
  for (let i = 0; i < RIV_N; i++) { let a = 0, n = 0; for (let k = -25; k <= 25; k++) { const j = i + k; if (j >= 0 && j < RIV_N) { a += g[j]; n++; } } sm[i] = a / n; }
  // 3. the closest line that never goes up downstream ("pool adjacent violators"): the river cuts through
  //    the bumps and the valley is filled where the ground dips, so it never runs uphill or deep in a canyon
  const blocks = [];
  for (let i = 0; i < RIV_N; i++) {
    blocks.push([sm[i], 1]);
    while (blocks.length > 1) { const a = blocks[blocks.length - 2], b = blocks[blocks.length - 1]; if (a[0] >= b[0]) break; a[0] = (a[0] * a[1] + b[0] * b[1]) / (a[1] + b[1]); a[1] += b[1]; blocks.pop(); }
  }
  let i = 0; for (const [v, n] of blocks) for (let k = 0; k < n; k++) RIV_Y[i++] = v;
  for (let i = 0; i < RIV_N; i++) {
    const s = Math.min(RIVER.total, i * 6);
    let y = Math.max(LAKE_Y, RIV_Y[i] - 2.5);
    const toLake = RIVER.total - s; if (toLake < 160) y = lerp(LAKE_Y, y, smooth(0, 160, toLake));
    RIV_Y[i] = y;
    RIV_W[i] = lerp(5, 13, smooth(0, RIVER.total, s)) * (0.85 + 0.3 * (N6(s / 90, 3.1) * 0.5 + 0.5));
  }
}
export function riverAt(s) {
  const f = clamp(s / 6, 0, RIV_N - 1), i = Math.floor(f), t = f - i, j = Math.min(RIV_N - 1, i + 1);
  return { y: lerp(RIV_Y[i], RIV_Y[j], t), w: lerp(RIV_W[i], RIV_W[j], t) };
}

// ---------- height ----------
function edgeDist(x, z) {
  // a rounded square: 0 in the middle, 1 at the world's edge
  const ax = Math.abs(x) / HALF, az = Math.abs(z) / HALF;
  return Math.pow(Math.pow(ax, 6) + Math.pow(az, 6), 1 / 6);
}
// region outlines are bent by slow noise so they are never plain circles
function warp(x, z) { return [x + fbm(N5, x / 520, z / 520, 2) * 150, z + fbm(N6, x / 520 + 9.7, z / 520 - 3.1, 2) * 150]; }
// a mountain range: broad shoulders, sharp crests and valleys between them (about 0..1.2)
function range(x, z, sc, oct, seed) {
  const r = ridged(N4, x / sc + seed, z / sc - seed * 0.7, oct);
  const b = fbm(N1, x / (sc * 2.2) + seed, z / (sc * 2.2), 2) * 0.5 + 0.5;
  return b * 0.4 + Math.pow(r, 1.5) * 0.8 * (0.45 + b);
}
// the ground before rivers, roads and flattened places
function natural(x, z) {
  const [wx, wz] = warp(x, z);
  let h = 24 + fbm(N1, x / 950, z / 950, 4) * 34 + fbm(N2, x / 270, z / 270, 3) * 9;
  // Heartroot Hill: a broad dome under the Time Tree
  const dt = Math.hypot(x - P.tree.x, z - P.tree.z);
  h += 62 * Math.exp(-Math.pow(dt / 300, 2)) + 22 * Math.exp(-Math.pow(dt / 120, 2));
  // Whisperwood: deeper hills and gullies
  const dw = Math.hypot(wx - P.whisper.x, wz - P.whisper.z), kw = 1 - smooth(P.whisper.r * 0.6, P.whisper.r, dw);
  h += kw * (fbm(N3, x / 160, z / 160, 3) * 14 + 6);
  // Gloomfen: low and wet
  const df = Math.hypot(wx - P.fen.x, wz - P.fen.z), kf = 1 - smooth(P.fen.r * 0.55, P.fen.r, df);
  h = lerp(h, FEN_Y + fbm(N5, x / 95, z / 95, 3) * 3.2 + 0.6, kf * 0.92);
  // Amber Fields: wide and gentle
  const da = Math.hypot(wx - P.amber.x, wz - P.amber.z), ka = 1 - smooth(P.amber.r * 0.55, P.amber.r, da);
  h = lerp(h, 30 + fbm(N1, x / 700, z / 700, 2) * 10, ka * 0.85);
  // Ruins of Aldermoor: a raised plateau with terraces
  const dr = Math.hypot(wx - P.ruins.x, wz - P.ruins.z), kr = 1 - smooth(P.ruins.r * 0.5, P.ruins.r, dr);
  h = lerp(h, 52 + Math.round((fbm(N2, x / 240, z / 240, 2) * 0.5 + 0.5) * 4) * 4.5, kr * 0.9);
  // Highcrag Peaks: rising to the north
  const km = smooth(P.peaks.z, P.peaks.z - 420, wz);
  if (km > 0) h += km * (60 + range(x, z, 520, 4, 0) * 430 + smooth(-1250, -1600, z) * 140);
  // the mountains all around the edge
  const e = edgeDist(x, z), ke = smooth(0.8, 0.98, e);
  if (ke > 0) h += ke * (120 + range(x, z, 470, 3, 40) * 360);
  return h;
}
// the big shapes: the ground, the lake's basin and the mesa (no rivers, roads or flattened places yet)
function shaped(x, z) {
  let h = natural(x, z);
  // Lake Glimmer: a basin with a soft beach and a deep middle
  const lx = (x - P.lake.x) / P.lake.rx, lz = (z - P.lake.z) / P.lake.rz;
  const ld = Math.sqrt(lx * lx + lz * lz) + fbm(N5, x / 170, z / 170, 3) * 0.2;
  if (ld < 1.35) {
    const bed = LAKE_Y - 1.2 - 15 * smooth(0.95, 0.35, ld);
    const shore = LAKE_Y + 1.2 + (ld - 1) * 22;
    const k = smooth(1.35, 1.0, ld);
    h = lerp(h, ld < 1 ? bed : Math.min(h, shore), k);
    // the island
    const di = Math.hypot(x - P.isle.x, z - P.isle.z);
    if (di < P.isle.r * 1.6) h = Math.max(h, LAKE_Y + 4.5 - Math.pow(di / P.isle.r, 2) * 6 + fbm(N2, x / 20, z / 20, 2) * 0.8);
  }
  // the shelf east of the lake: flat on top, a sheer cliff on its lake side (Silverfall drops from it)
  // (the edge is kept straight where the waterfall leaves it, so the water always falls clear)
  const nearFall = smooth(25, 70, Math.hypot(x - FALL.x, z - FALL.z));
  const dm = Math.hypot((x - P.mesa.x) * 0.85, z - P.mesa.z) + fbm(N5, x / 70, z / 70, 2) * 22 * nearFall;
  if (dm < P.mesa.r + 4) h = Math.max(h, lerp(h, MESA_Y + fbm(N3, x / 140, z / 140, 2) * 4 * nearFall, smooth(P.mesa.r + 4, P.mesa.r - 5, dm)));
  return h;
}
// Silverfall's stream: like the river, its water may only run downhill
const STR_N = Math.ceil(STREAM.total / 4) + 1, STR_Y = new Float32Array(STR_N);
function initStream() {
  let y = 1e9;
  for (let i = 0; i < STR_N; i++) {
    const s = Math.min(STREAM.total, i * 4), p = STREAM.at(s);
    let g = 1e9;
    for (const [ox, oz] of [[0, 0], [-p.dz * 3, p.dx * 3], [p.dz * 3, -p.dx * 3]]) g = Math.min(g, shaped(p.x + ox, p.z + oz));
    y = Math.min(y, g - 1.1); STR_Y[i] = y;
  }
}
export function streamAt(s) {
  const f = clamp(s / 4, 0, STR_N - 1), i = Math.floor(f), t = f - i, j = Math.min(STR_N - 1, i + 1);
  return { y: lerp(STR_Y[i], STR_Y[j], t), w: 7 };
}
export function height(x, z) {
  let h = baseHeight(x, z);
  // roads: a gentle flat strip
  for (const R of ROADS) {
    const n = R.near(x, z);
    if (n && n.d < 14) { const k = smooth(14, ROAD_W, n.d); h = lerp(h, roadY(R, n), k * 0.75); }
  }
  // small bumps everywhere (except on water)
  // (none under the Keepers' tower, whose floor lies level with the ground, none under the cobbles of Mossbrook's
  // square and none in the Antler Ring, where the guardian's warnings are drawn on the floor)
  const kx = x - P.keep.x, kz = z - P.keep.z, kd = kx * kx + kz * kz, qx = x - P.village.x, qz = z - P.village.z, qd = qx * qx + qz * qz, ax = x - P.arena.x, az = z - P.arena.z, ad = ax * ax + az * az;
  h += (N3(x / 23, z / 23) * 0.55 + N6(x / 7.3, z / 7.3) * 0.18) * (kd < 900 ? smooth(11, 28, Math.sqrt(kd)) : qd < 1024 ? smooth(15.5, 31, Math.sqrt(qd)) : ad < 5184 ? smooth(50, 72, Math.sqrt(ad)) : 1);
  return h;
}
// the ground before roads are laid and small bumps added
function baseHeight(x, z) {
  let h = shaped(x, z);
  // Silverfall's stream across the mesa: a bed under its water
  const st = STREAM.near(x, z);
  if (st && st.d < 16) { const wy = streamAt(st.s).y; h = Math.min(h, lerp(wy - 1.4 + smooth(0, 4, st.d) * 0.6, h, smooth(4, 16, st.d))); }
  // the pool at the foot of Silverfall, joined to the lake
  // (only low ground is dug out, so the cliff above stays sheer)
  const [pd] = segDist(x, z, FALL.x - 12, FALL.z, FALL.x - 130, FALL.z + 6);
  if (pd < 30) h = Math.min(h, lerp(h, LAKE_Y - 5, smooth(30, 12, pd + fbm(N2, x / 25, z / 25, 2) * 5) * smooth(70, 35, h)));
  // flat places: the village, the glade, the arena, the farms
  h = flatten(h, x, z, P.village.x, P.village.z, 105, 170, VILLAGE_Y);
  h = flatten(h, x, z, P.glade.x, P.glade.z, 38, 90, null);
  h = flatten(h, x, z, P.arena.x, P.arena.z, P.arena.r + 6, P.arena.r + 40, FEN_Y + 4.5);
  h = flatten(h, x, z, P.farms.x, P.farms.z, 70, 130, null);
  h = flatten(h, x, z, P.oak.x, P.oak.z, 30, 80, null);
  h = flatten(h, x, z, P.keep.x, P.keep.z, 19, 34, null);
  h = flatten(h, x, z, P.elder.x, P.elder.z, 26, 62, null);
  // Silverthread River: a wide gentle valley, banks a little above the water, and the channel itself
  const rv = RIVER.near(x, z);
  if (rv) {
    const r = riverAt(rv.s), w = r.w * 0.5, d = rv.d;
    const bank = r.y + 0.9 + Math.max(0, d - w) * 0.3;
    h = lerp(h, Math.min(h, bank), 1 - smooth(w + 12, w + 125, d));     // higher ground is cut down towards the banks
    const fillTo = r.y + 0.9 + Math.max(0, d - w) * 0.04;                // lower ground beside it is filled up to just above the water
    const fill = Math.max(0, fillTo - h);                                // (wider ramps for deeper fills)
    h = lerp(h, Math.max(h, fillTo), 1 - smooth(w + 4, w + 34 + fill * 3.5, d));
    if (d < w + 1.5) { const bed = r.y - lerp(1.3, 2.4, smooth(0, w, w - d)); h = Math.min(h, lerp(bed, r.y + 0.3, smooth(w * 0.8, w + 1.5, d))); }
  }
  return h;
}
// the road's level at a point along it: the ground around it, averaged (so it follows hills smoothly and
// never digs a trench through the flattened village or the river banks)
function roadSample(R, s) {
  const p = R.at(s);
  return (baseHeight(p.x, p.z) + baseHeight(p.x + 6, p.z) + baseHeight(p.x - 6, p.z) + baseHeight(p.x, p.z + 6) + baseHeight(p.x, p.z - 6)) / 5;
}
// a road's height: the ground's average along it (so it follows hills smoothly)
const roadCache = new Map();
function roadY(R, n) {
  const key = (R.id || (R.id = Math.random())) + ':' + Math.round(n.s / 12);
  let y = roadCache.get(key);
  if (y === undefined) { y = roadSample(R, Math.round(n.s / 12) * 12); if (roadCache.size > 20000) roadCache.clear(); roadCache.set(key, y); }
  // between two samples: blend
  const s0 = Math.floor(n.s / 12) * 12, s1 = s0 + 12, t = (n.s - s0) / 12;
  const k0 = (R.id) + ':' + s0 / 12, k1 = (R.id) + ':' + s1 / 12;
  const y0 = roadCache.get(k0) ?? y, y1 = roadCache.get(k1);
  if (y1 === undefined) { const v = roadSample(R, s1); roadCache.set(k1, v); return lerp(y0, v, t); }
  return lerp(y0, y1, t);
}
const flatCache = new Map();
function flatten(h, x, z, cx, cz, r0, r1, target) {
  const d = Math.hypot(x - cx, z - cz);
  if (d > r1) return h;
  const key = cx + ',' + cz;
  let y = target;
  if (y == null) { y = flatCache.get(key); if (y === undefined) { y = natural(cx, cz); flatCache.set(key, y); } }
  return lerp(y, h, smooth(r0, r1, d));
}

// ---------- regions ----------
// how much of each region a point is in (0..1), for colours, plants and the names on screen
export function regionAt(x, z) {
  const [wx, wz] = warp(x, z);
  const d = (p) => Math.hypot(wx - p.x, wz - p.z);
  const wob = fbm(N5, x / 210, z / 210, 2) * 40;
  return {
    village: 1 - smooth(P.village.r * 0.8, P.village.r * 1.25, Math.hypot(x - P.village.x, z - P.village.z)),
    whisper: 1 - smooth(P.whisper.r * 0.75, P.whisper.r, d(P.whisper) + wob),
    fen: 1 - smooth(P.fen.r * 0.7, P.fen.r, d(P.fen) + wob),
    amber: 1 - smooth(P.amber.r * 0.7, P.amber.r, d(P.amber) + wob),
    ruins: 1 - smooth(P.ruins.r * 0.75, P.ruins.r * 1.1, d(P.ruins) + wob),
    peaks: smooth(P.peaks.z + 40, P.peaks.z - 260, wz + wob),
    hill: 1 - smooth(300, 470, d(P.tree) + wob),
    lake: 1 - smooth(1.05, 1.35, Math.hypot((x - P.lake.x) / P.lake.rx, (z - P.lake.z) / P.lake.rz)),
    mesa: 1 - smooth(P.mesa.r * 0.8, P.mesa.r * 1.05, Math.hypot((x - P.mesa.x) * 0.85, z - P.mesa.z))
  };
}
export const REGION_NAMES = {
  village: ['Mossbrook', 'A village of beanfolk by the river'],
  meadow: ['Sunpetal Meadows', 'Flowers as far as you can see'],
  glade: ['The Wilted Glade', 'The Gloom has reached the village'],
  whisper: ['Whisperwood', 'Trees as tall as towers'],
  fen: ['Gloomfen', 'Where the darkness pools'],
  arena: ['The Antler Ring', 'The guardian\'s stone circle'],
  hill: ['Heartroot Hill', 'The Time Tree'],
  lake: ['Lake Glimmer', 'Still water and old secrets'],
  mesa: ['Silverfall Heights', 'Where the stream leaps'],
  amber: ['Amber Fields', 'Golden grass to the horizon'],
  ruins: ['Ruins of Aldermoor', 'Stones of the first Keepers'],
  peaks: ['Highcrag Peaks', 'Snow, wind and echoes']
};
// the one region a point is "in" (for the banner when you walk into it)
export function regionName(x, z) {
  if (Math.hypot(x - P.arena.x, z - P.arena.z) < P.arena.r + 20) return 'arena';
  if (Math.hypot(x - P.glade.x, z - P.glade.z) < P.glade.r) return 'glade';
  const r = regionAt(x, z);
  let best = 'meadow', bv = 0.5;
  for (const k of ['village', 'hill', 'lake', 'mesa', 'fen', 'whisper', 'amber', 'ruins', 'peaks']) if (r[k] > bv) { bv = r[k]; best = k; }
  return best;
}

// ---------- colour ----------
const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2)); };
const C = {
  meadow: lin('#79c94a'), meadow2: lin('#b2dd5a'), meadow3: lin('#52b046'), forest: lin('#3d8a39'), forest2: lin('#5b7d2f'), moss: lin('#2f7a45'),
  amber: lin('#e2bd52'), amber2: lin('#c99a3c'), fen: lin('#4f6e4c'), mud: lin('#5c4c3a'),
  rock: lin('#8b8a8f'), rock2: lin('#6e655f'), cliff: lin('#7f7168'), snow: lin('#f4f7fc'), sand: lin('#e8d7a3'),
  road: lin('#c9a46a'), road2: lin('#b48c58'), riverbed: lin('#7b8d6a'), ruins: lin('#8fa168'), hill: lin('#6dbb4c'), mesa: lin('#93b55a')
};
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// colour of the ground (linear RGB) + how rocky (0..1); ny = how flat (the normal's y)
export function groundColor(x, z, h, ny) {
  const r = regionAt(x, z);
  const n1 = fbm(N2, x / 70, z / 70, 2) * 0.5 + 0.5, n2 = N6(x / 17, z / 17) * 0.5 + 0.5;
  const n0 = fbm(N1, x / 420 + 3.3, z / 420, 2) * 0.5 + 0.5;
  let c = mix3(mix3(C.meadow3, C.meadow, smooth(0.25, 0.6, n0)), C.meadow2, n1 * 0.8 * smooth(0.35, 0.75, n0));
  c = mix3(c, C.hill, r.hill * 0.6);
  c = mix3(c, mix3(C.forest, C.forest2, n2), r.whisper * 0.95);
  c = mix3(c, mix3(C.amber, C.amber2, n1), r.amber * 0.92);
  c = mix3(c, mix3(C.fen, C.mud, n2 * 0.7), r.fen * 0.95);
  c = mix3(c, C.ruins, r.ruins * 0.5);
  c = mix3(c, C.mesa, r.mesa * 0.6);
  // shores and the lake bed
  if (h < LAKE_Y + 2.2 && r.lake > 0) c = mix3(c, C.sand, smooth(LAKE_Y + 2.2, LAKE_Y + 0.6, h) * r.lake);
  // mountains: grass gives way to rock, then snow
  if (r.peaks > 0 || h > 120) {
    const k = Math.max(r.peaks, smooth(120, 200, h));
    c = mix3(c, mix3(C.rock, C.rock2, n2), smooth(70, 170, h) * k);
    c = mix3(c, C.snow, smooth(400, 480, h + n1 * 50) * k);
  }
  // river bed
  const rv = RIVER.near(x, z);
  if (rv) { const w = riverAt(rv.s).w * 0.5; c = mix3(c, C.riverbed, smooth(w + 3, w - 1, rv.d)); c = mix3(c, C.sand, smooth(w + 4, w + 1, rv.d) * smooth(w - 2, w + 1, rv.d) * 0.6); }
  // roads
  let road = 0;
  for (const R of ROADS) { const n = R.near(x, z); if (n) road = Math.max(road, smooth(ROAD_W + 1.6, ROAD_W - 0.4, n.d + N6(x / 4, z / 4) * 0.6)); }
  if (road > 0) c = mix3(c, mix3(C.road, C.road2, n2), road * 0.92);
  // steep ground is rock
  let rock = smooth(0.82, 0.62, ny);
  if (r.peaks > 0.2) rock = Math.max(rock, smooth(0.9, 0.75, ny) * r.peaks);
  return { c, rock: clamp(rock, 0, 1), road };
}
// woods and groves: trees grow together in patches, with open fields between
function grove(x, z) { return smooth(0.06, 0.3, fbm(N3, x / 300, z / 300, 3) + fbm(N2, x / 90, z / 90, 2) * 0.15); }
// how many plants grow here (0..1) for each kind, used by the flora and the grass
export function growth(x, z, h, ny) {
  const r = regionAt(x, z);
  const wet = h < LAKE_Y + 1.6 ? 0 : 1;
  let road = 0; for (const R of ROADS) { const n = R.near(x, z); if (n) road = Math.max(road, smooth(ROAD_W + 2.5, ROAD_W, n.d)); }
  const rv = RIVER.near(x, z); let river = 0; if (rv) { const w = riverAt(rv.s).w * 0.5; river = smooth(w + 3, w, rv.d); }
  const flat = smooth(0.7, 0.88, ny), snow = smooth(390, 440, h), free = (1 - road) * (1 - river) * wet * (1 - snow);
  const vil = r.village;
  return {
    grass: free * flat * (1 - r.peaks * smooth(140, 210, h)) * (1 - vil * 0.15),
    tall: free * flat * r.amber,
    forest: free * flat * Math.max(r.whisper * 0.95, (1 - r.amber) * (1 - vil) * (1 - r.lake) * (1 - r.hill * 0.45) * (0.03 + 0.92 * grove(x, z))) * (1 - r.fen * 0.6),
    pine: free * smooth(60, 120, h) * (1 - smooth(300, 360, h)) * Math.max(r.peaks, r.mesa * 0.6),
    flowers: free * flat * (1 - r.whisper * 0.7) * (1 - r.fen) * (1 - r.amber * 0.6) * (1 - r.peaks),
    fen: free * r.fen, amber: free * r.amber, ruins: free * r.ruins, village: vil, road, river
  };
}

initRiver();
initStream();
{ const n = RIVER.near(P.village.x, P.village.z); VILLAGE_Y = n ? riverAt(n.s).y + 5.3 : 27.5; }
export { natural };
