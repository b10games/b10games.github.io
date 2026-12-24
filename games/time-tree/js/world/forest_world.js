// The Magic Forest, Year 1,024: everything that makes up the world in this era, put together. The ground
// (streamed in tiles), Lake Glimmer, Gloomfen's still pools, Silverthread River, Silverfall, millions of
// plants, the grass, the Time Tree and the other big landmarks, the patches of Gloom (and their healing),
// and the little lights, leaves and petals drifting around the player.
//
// Every era offers the same things to the game: build(progress), update(dt, cam, focus), groundAt(x, z),
// waterAt(x, z), regionName(x, z), corrAt(x, z), cols (things to bump into), flora (trees to bump into),
// spawn (where a new game starts) and the sky's colours for each hour.
import { THREE, U, worldMat, NCORR, clamp, smooth } from '../core/engine.js';
import * as T from './forest_terrain.js';
import { rules, clearAt, clearGrass } from './forest_layout.js';
import { placeRests } from './rest_spots.js';
import { TerrainLOD } from './terrainlod.js';
import { Water } from './water.js';
import { Flora } from './flora.js';
import { FOREST_KINDS } from './plants.js';
import { Grass } from './grass.js';
import { Colliders } from './colliders.js';
import { buildTimeTree, buildSkyspire, buildShrine, buildAntlerRing, buildHollowStump, buildRuins, buildVortex } from './landmarks.js';
import { buildVillage, VILLAGE } from './village.js';
import { buildPortal } from './portal.js';
import { placeGlowcaps } from './gather_spots.js';

const { P, LAKE_Y, FEN_Y } = T;

// patches of Gloom: [x, z, radius, strength]; the first ones are healed by the Root Shrines of Phase 1
export const ZONES = {
  glade:   [-215, 745, 125, 1],
  hollow:  [-470, 930, 75, 1],
  fen:     [-1110, -20, 470, 1],
  arena:   [-905, 255, 115, 1],
  tree:    [-150, -60, 95, 0.65],
  lake:    [800, 430, 150, 0.8],
  ruins:   [780, -640, 170, 0.75],
  amber:   [-560, -880, 160, 0.8],
  whisper: [-780, 660, 130, 0.75]
};
const ZONE_IDS = Object.keys(ZONES);

// where the creatures of the Gloom gather. They come back a while after being beaten, until the land
// around them (zone) is healed. list: [kind, how many]
export const CAMPS = [
  { id: 'glade-a', x: -170, z: 770, r: 14, list: [['gloomling', 3]], zone: 'glade' },
  { id: 'glade-b', x: -255, z: 712, r: 16, list: [['gloomling', 2], ['murkwisp', 1]], zone: 'glade' },
  { id: 'hollow', x: -438, z: 902, r: 14, list: [['gloomling', 2], ['thornback', 1]], zone: 'hollow' },
  { id: 'whisper-a', x: -600, z: 528, r: 18, list: [['murkwisp', 2], ['gloomling', 2]], zone: 'whisper' },
  { id: 'whisper-b', x: -775, z: 640, r: 16, list: [['gloomling', 3], ['thornback', 1]], zone: 'whisper' },
  { id: 'ring-road', x: -772, z: 392, r: 16, list: [['thornback', 2]], zone: 'arena' },
  { id: 'fen-a', x: -990, z: 140, r: 22, list: [['gloomling', 4], ['murkwisp', 2]], zone: 'fen' },
  { id: 'fen-b', x: -1160, z: -160, r: 18, list: [['brute', 1], ['gloomling', 3]], zone: 'fen' },
  { id: 'fen-c', x: -1262, z: 108, r: 18, list: [['thornback', 2], ['murkwisp', 1]], zone: 'fen' },
  { id: 'tree', x: -182, z: -18, r: 18, list: [['gloomling', 3], ['murkwisp', 1]], zone: 'tree' },
  { id: 'amber', x: -640, z: -820, r: 30, list: [['thornback', 3]], zone: 'amber' },
  { id: 'ruins-a', x: 790, z: -610, r: 22, list: [['murkwisp', 3], ['gloomling', 3]], zone: 'ruins' },
  { id: 'ruins-b', x: 700, z: -700, r: 12, list: [['brute', 1]], zone: 'ruins' },
  { id: 'lake', x: 600, z: 430, r: 14, list: [['murkwisp', 2], ['gloomling', 1]], zone: 'lake' },
  // strays out on the open meadows, where no shrine reaches: there is always somebody left to meet (and a hide or a bit of
  // wispglass for an errand), however much of the forest is healed
  { id: 'stray-horn', x: 500, z: 1150, r: 26, list: [['thornback', 2], ['gloomling', 1]], respawn: 200 },
  { id: 'stray-wisp', x: 350, z: 440, r: 26, list: [['murkwisp', 2], ['gloomling', 2]], respawn: 200 },
  { id: 'stray-north', x: -350, z: -750, r: 30, list: [['thornback', 2]], respawn: 200 },
  { id: 'stray-brute', x: 850, z: 1150, r: 34, list: [['brute', 1], ['gloomling', 2]], respawn: 420 }
];

// the Root Shrines of the other patches of Gloom (the glade's stands in its middle, the Antler Ring's
// just outside the ring): flat, dry ground near the middle of each, away from the creatures' camps
export const SHRINE_SPOTS = { hollow: [-462, 957], whisper: [-776, 700], fen: [-1154, -74], tree: [-207, -71], lake: [767, 390], ruins: [762, -652], amber: [-588, -861] };

// the Skyspires of Whisperwood: [x, z, height, shelves up to]
const SPIRES = [[-520, 520, 128, 92], [-735, 690, 150, 112], [-850, 470, 112, 80], [-615, 355, 98, 70]];

export class ForestEra {
  constructor(app) {
    this.app = app; this.scene = app.scene; this.cfg = app.cfg;
    this.id = 'forest'; this.name = 'MAGIC FOREST'; this.year = 'YEAR 1,024'; this.yearN = 1024; this.home = 'Mossbrook';
    this.sky = { lift: 0, fog: null };   // (the sky's settings: clouds at their usual height, the usual haze)
    this.T = T; this.cols = new Colliders(); this.t = 0;
    this.spawn = { x: 150, z: 905, a: Math.PI };   // the middle of Mossbrook, facing north
    this.healed = {};                               // zone -> { r, target, glow }
    this.shrines = {}; this.spires = [];
  }
  async build(progress = () => {}) {
    const scene = this.scene, cfg = this.cfg, cols = this.cols;
    // places that keep plants away (before anything is planted)
    for (const [x, z, , ] of SPIRES) clearAt(x, z, 22, true);
    clearAt(P.oak.x, P.oak.z, 66, false); clearAt(P.oak.x, P.oak.z, 34, true); clearGrass(P.oak.x, P.oak.z, 8);
    clearAt(P.elder.x, P.elder.z, 42, false); clearAt(P.elder.x, P.elder.z, 22, true); clearGrass(P.elder.x, P.elder.z, 11);    // the Firstday Oak: no trees under its crown, no bushes in its roots (world/oak.js)
    progress(0.02, 'Raising the hills');
    this.terrainMat = worldMat({ vc: true, terrain: true, corr: 'frag', wrap: 0.3 });
    this.terrain = new TerrainLOD(scene, this.terrainMat, T, 'forest', { leaf: 64, split: 1.9, workers: 3, maxNodes: 640 });
    await this.terrain.prebuild(p => progress(0.02 + p * 0.18, 'Raising the hills'));
    // the whole valley's heights in one picture (for the water's depth and the map)
    progress(0.2, 'Filling the lake');
    const N = 1024, X0 = -1700, SZ = 3400, s = SZ / (N - 1);
    this.H = await this.terrain.bake(X0, X0, s, N); this.Hbox = { x0: X0, s, N, size: SZ };
    // the ground's colours for the painted map: worked out in the background while the rest is built
    this.mapColors = null; this.mapColorsN = 512;
    this.terrain.bakeColors(X0, X0, SZ / (this.mapColorsN - 1), this.mapColorsN).then(C => { this.mapColors = C; });
    const half = new Uint16Array(N * N); for (let i = 0; i < N * N; i++) half[i] = THREE.DataUtils.toHalfFloat(this.H[i]);
    const tex = new THREE.DataTexture(half, N, N, THREE.RedFormat, THREE.HalfFloatType);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    this.heightTex = tex;
    // water
    const W = this.water = new Water(scene, 'forest', T);
    W.setHeights(tex, X0, X0, SZ);
    W.sheet(P.lake.x, P.lake.z, P.lake.rx * 2.9, P.lake.rz * 2.9, LAKE_Y, { shallow: '#43d6c6', deep: '#1b5fae' });
    W.sheet(P.fen.x, P.fen.z, P.fen.r * 2.3, P.fen.r * 2.3, FEN_Y, { shallow: '#4f7a63', deep: '#203a3a', murk: 0.15 });
    W.river(T.RIVER, T.riverAt, { shallow: '#4fd8cf', deep: '#2468b4' });
    W.river(T.STREAM, T.streamAt, { shallow: '#58dcd3', deep: '#2a76bb' });
    progress(0.3, 'Growing the Time Tree');
    await frame();
    // landmarks
    const gy = (x, z) => T.height(x, z);
    this.tree = buildTimeTree(scene, cols, P.tree.x, P.tree.z, gy(P.tree.x, P.tree.z) - 2);
    this.portal = this.placePortal(scene, cols);
    for (const [x, z, H, top] of SPIRES) this.spires.push(buildSkyspire(scene, cols, x, z, gy(x, z) - 1, H, Math.abs(x * 7 + z), top));
    await frame();
    this.shrines.glade = buildShrine(scene, cols, P.glade.x, P.glade.z, gy(P.glade.x, P.glade.z), 11);
    const asx = P.arena.x + 4, asz = P.arena.z - P.arena.r - 16;
    clearAt(asx, asz, 10, true);
    this.shrines.arena = buildShrine(scene, cols, asx, asz, gy(asx, asz), 23);
    for (const id in SHRINE_SPOTS) { const [x, z] = SHRINE_SPOTS[id]; clearAt(x, z, 11, true); clearGrass(x, z, 6.8); this.shrines[id] = buildShrine(scene, cols, x, z, gy(x, z), 31 + id.length * 7); }
    clearGrass(asx, asz, 6.8);
    this.ring = buildAntlerRing(scene, cols, P.arena.x, P.arena.z, T.FEN_Y + 4.5, P.arena.r);
    this.stump = buildHollowStump(scene, cols, P.hollow.x, P.hollow.z, gy(P.hollow.x, P.hollow.z), -Math.PI / 2);
    this.ruins = buildRuins(scene, cols, P.ruins.x, P.ruins.z, gy);
    // (the Keepers' tower: built with the threads of time, game/threads.js; only its ground is kept clear here)
    clearAt(P.keep.x, P.keep.z, 23, true); clearGrass(P.keep.x, P.keep.z, 9.4);
    this.vortex = buildVortex(scene, P.fen.x - 60, P.fen.z + 20, FEN_Y);
    // Mossbrook
    progress(0.33, 'Lighting the lanterns in Mossbrook');
    { const n = T.RIVER.near(VILLAGE.x, VILLAGE.z); this.village = buildVillage(scene, { cols, gy, waterY: n ? T.riverAt(n.s).y : 22 }, this.app.fx); }
    // a new game starts on Sprig's doorstep, looking out over the square
    { const h = this.village.spots.home; this.spawn = { x: h.door.x + Math.sin(h.ry) * 5.5, z: h.door.z + Math.cos(h.ry) * 5.5, a: h.ry }; }
    // Silverfall
    const top = T.streamAt(T.STREAM.total).y;
    this.fall = W.fall(T.FALL.x + 0.5, T.FALL.z, top + 0.3, LAKE_Y - 0.5, 15, -Math.PI / 2, this.app.fx);
    progress(0.36, 'Planting the forest');
    await frame();
    // where the sleeping weapons rest (before the plants, so they keep away)
    this.rests = placeRests(this, 'forest', clearAt, clearGrass, [...CAMPS.map(c => [c.x, c.z, c.r + 24]), ...Object.values(this.shrines).map(s => [s.x, s.z, 34]), [P.arena.x, P.arena.z, P.arena.r + 22], [P.keep.x, P.keep.z, 42], [P.oak.x, P.oak.z, 84], [P.elder.x, P.elder.z, 62]]);
    // where glowcaps grow (picked with E: game/gather.js)
    this.glowcaps = placeGlowcaps(this, SPIRES, clearAt, clearGrass, [...CAMPS.map(c => [c.x, c.z, c.r + 8]), ...Object.values(this.shrines).map(s => [s.x, s.z, 13]), [P.arena.x, P.arena.z, P.arena.r + 6], [P.oak.x, P.oak.z, 30], [P.elder.x, P.elder.z, 34], [P.fen.x - 60, P.fen.z + 20, 60], ...Object.values(this.rests).map(r => [r.x, r.z, r.R + 5])]);
    // plants and grass
    this.flora = new Flora(scene, T, rules, cfg, { kinds: FOREST_KINDS });
    const sp = new THREE.Vector3(this.spawn.x, 0, this.spawn.z);
    await this.flora.prebuild(sp, p => progress(0.36 + p * 0.5, 'Planting the forest'));
    this.grass = new Grass(scene, T, rules, cfg);
    // (everything has its place now: walls that follow the bark of the great trees)
    for (const t of [this.tree, ...this.spires]) t.walls(cols, gy);
    progress(0.9, 'Waking the fireflies');
    // the Gloom
    this.activate();
    progress(1, 'Ready');
  }
  // the Green Door: on the Mossbrook side of the Time Tree, on the flattest ground clear of its roots. It sleeps
  // (violet runes, no light) until the Root Shrine by the Tree is woken.
  placePortal(scene, cols) {
    const tr = P.tree, base = Math.atan2(VILLAGE.x - tr.x, VILLAGE.z - tr.z), L = [];
    let best = null;
    for (let ai = -7; ai <= 7; ai++) {
      for (let d = 50; d <= 92; d += 6) {
        const a = base + ai * 0.08, x = tr.x + Math.sin(a) * d, z = tr.z + Math.cos(a) * d;
        let hit = false;
        for (const q of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) { for (const c of cols.near(x + q[0], z + q[1], L)) if (cols.over(c, x, z, 10)) { hit = true; break; } if (hit) break; }
        if (hit) continue;
        let lo = 1e9, hi = -1e9;
        for (let k = 0; k < 16; k++) { const b = k / 16 * Math.PI * 2; for (const r of [0, 4, 8.4]) { const h = T.height(x + Math.cos(b) * r, z + Math.sin(b) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
        const score = hi - lo + Math.abs(ai) * 0.12 + Math.abs(d - 66) * 0.02;
        if (!best || score < best.score) best = { x, z, a, score, lo, hi };
      }
    }
    const { x, z, lo, hi } = best, gy = (lo + hi) / 2;
    clearAt(x, z, 13, true); clearGrass(x, z, 9);
    const face = Math.atan2(VILLAGE.x - x, VILLAGE.z - z);
    const portal = buildPortal(scene, cols, x, z, gy, face, { skirt: Math.max(2.5, hi - lo + 2.2) });
    portal.setOpen(false, true);
    return portal;
  }
  // this age becomes the one being played: its Gloom goes into the shaders
  activate() {
    ZONE_IDS.forEach((id, i) => { const z = ZONES[id]; U.uCorr.value[i].set(z[0], z[1], z[2], z[3]); });
    for (let i = ZONE_IDS.length; i < NCORR; i++) U.uCorr.value[i].set(0, 0, 0, 0);
    this.applyHeal();
  }
  // ---------- the Gloom and its healing ----------
  // how deep in the Gloom a point is (0..1), the same as the shaders work it out (without the wobble)
  corrAt(x, z) {
    let c = 0;
    for (let i = 0; i < ZONE_IDS.length; i++) {
      const id = ZONE_IDS[i], Z = ZONES[id];
      const d = Math.hypot(x - Z[0], z - Z[1]);
      let k = Z[3] * (1 - smooth(Z[2] * 0.6, Z[2], d));
      const h = this.healed[id];
      if (h && h.r > 0) k *= smooth(h.r - 9, h.r, Math.hypot(x - h.x, z - h.z));
      c = Math.max(c, k);
    }
    return c;
  }
  // start (or finish at once) the healing of a zone from a point
  heal(id, x, z, instant) {
    const Z = ZONES[id]; if (!Z) return;
    const reach = Math.hypot(Z[0] - x, Z[1] - z) + Z[2] + 30;
    this.healed[id] = { x, z, r: instant ? reach : 0.1, target: reach, glow: instant ? 0 : 1, speed: 26 };
    this.applyHeal();
  }
  isHealed(id) { const h = this.healed[id]; return !!h && h.r >= h.target - 1; }
  applyHeal() {
    ZONE_IDS.forEach((id, i) => { const h = this.healed[id], v = U.uHeal.value[i]; if (h) v.set(h.x, h.z, h.r, h.glow); else v.set(0, 0, 0, 0); });
  }
  // ---------- what the map needs to know ----------
  mapInfo() {
    const F = (id, name, x, z, icon, o = {}) => Object.assign({ id, name, x, z, icon }, o);
    return {
      box: this.Hbox, H: this.H, colors: this.mapColors, colorsN: this.mapColorsN, half: T.HALF,
      water: (x, z) => this.waterAt(x, z), gloom: (x, z) => this.corrAt(x, z),
      rivers: [[T.RIVER, T.riverAt], [T.STREAM, T.streamAt]], roads: T.ROADS,
      // what stands on the land: every tree and stone (worked out a few cells at a time), the houses, the
      // crowns of the Time Tree and the Skyspires
      plants: (cb, tick) => this.mapPlants(cb, tick), houses: this.village.houses,
      crowns: [{ big: true, list: this.tree.crown }, ...this.spires.map(s => ({ list: s.crown })), ...(this.oak && this.oak.planted ? [{ big: true, list: this.oak.crown }] : [])],
      // names written across the land (shown once the region has been found)
      regions: [['meadow', 520, 140], ['hill', -40, 160], ['whisper', -640, 600], ['fen', -1120, -60], ['amber', -800, -840], ['ruins', 780, -560],
        ['lake', 860, 760], ['mesa', 1400, 520], ['peaks', 120, -1420], ['glade', -215, 790]],
      // places with a little picture
      places: [
        F('village', 'Mossbrook', P.village.x, P.village.z, 'village', { always: true, sub: 'Home' }),
        F('tree', 'The Time Tree', P.tree.x, P.tree.z, 'tree', { always: true, sub: 'Where the Heart was taken' }),
        F('portal', 'The Green Door', this.portal.x, this.portal.z, 'portal', { sub: () => this.portal.want ? 'To other ages' : 'Asleep' }),
        F('stump', 'The Hollow Stump', P.hollow.x, P.hollow.z, 'stump'),
        F('ring', 'The Antler Ring', P.arena.x, P.arena.z, 'boss', { sub: 'The guardian\'s stone circle' }),
        F('ruins', 'Ruins of Aldermoor', P.ruins.x, P.ruins.z - 40, 'ruins'),
        F('fall', 'Silverfall', T.FALL.x, T.FALL.z, 'fall'),
        F('isle', 'Glimmer Isle', P.isle.x, P.isle.z, 'isle'),
        F('farms', 'Thistledown Farms', P.farms.x, P.farms.z, 'farm'),
        F('caves', 'Echo Caverns', P.caves.x, P.caves.z, 'cave', { sub: 'Sealed for now' }),
        F('vortex', 'The Gloom Vortex', P.fen.x - 60, P.fen.z + 20, 'vortex')
      ]
    };
  }
  async mapPlants(cb, tick) {
    const F = this.flora, CELL = 64, n0 = Math.floor(-T.HALF / CELL), n1 = Math.ceil(T.HALF / CELL);
    for (let i = n0; i < n1; i++) {
      for (let j = n0; j < n1; j++) {
        const c = F.makeCell(i, j, false);
        for (const kind in c.big) { const L = c.big[kind]; for (let q = 0; q < L.length; q += 6) cb(kind, L[q], L[q + 2], L[q + 4], L[q + 5]); }
      }
      await tick((i - n0 + 1) / (n1 - n0));
    }
  }
  // ---------- questions the game asks ----------
  groundAt(x, z) { const h = this.terrain.heightAt(x, z); return h ?? T.height(x, z); }
  // the water surface at a point (or -Infinity)
  waterAt(x, z) {
    let w = -Infinity;
    const lx = (x - P.lake.x) / P.lake.rx, lz = (z - P.lake.z) / P.lake.rz;
    if (lx * lx + lz * lz < 1.9 || Math.hypot(x - T.FALL.x + 60, z - T.FALL.z) < 80) w = LAKE_Y;
    if (Math.hypot(x - P.fen.x, z - P.fen.z) < P.fen.r * 1.15) w = Math.max(w, FEN_Y);
    const rv = T.RIVER.near(x, z); if (rv) { const r = T.riverAt(rv.s); if (rv.d < r.w * 0.5 + 2.5) w = Math.max(w, r.y); }
    const st = T.STREAM.near(x, z); if (st && st.d < 5) w = Math.max(w, T.streamAt(st.s).y);
    return w;
  }
  regionName(x, z) { return T.regionName(x, z); }
  regionTitle(id) { return T.REGION_NAMES[id] || ['', '']; }
  // what drifts in the air here (for the particles)
  ambience(x, z, night) {
    const R = T.regionAt(x, z), h = T.height(x, z), ny = 1, g = T.growth(x, z, h, ny), gloom = this.corrAt(x, z);
    const meadow = (1 - R.whisper) * (1 - R.fen) * (1 - R.peaks);
    return {
      motes: (1 - night) * (0.35 + meadow * 0.65) * (1 - gloom),
      fireflies: (night * (0.6 + R.whisper * 0.4) + R.whisper * 0.35 + R.fen * 0.2 * night) * (1 - R.peaks) * (1 - gloom * 0.8),
      leaves: Math.min(1, R.whisper * 0.9 + g.forest * 0.8 + R.ruins * 0.3) * (1 - gloom * 0.5),
      petals: (R.village * 0.8 + R.hill * 0.5 + meadow * g.flowers * 0.3) * (1 - gloom),
      gloom,
      autumn: R.ruins > 0.3 || R.amber > 0.3 || R.whisper > 0.6
    };
  }
  update(dt, cam, focus) {
    this.t += dt;
    this.terrain.update(cam, focus);
    this.flora.update(cam);
    this.grass.update(cam);
    this.water.update(this.app.sky);
    // healing waves roll outwards, then their glow fades
    let changed = false;
    for (const id in this.healed) {
      const h = this.healed[id];
      if (h.r < h.target) { h.speed = Math.min(h.speed + dt * 10, 60); h.r = Math.min(h.target, h.r + h.speed * dt); changed = true; }
      else if (h.glow > 0) { h.glow = Math.max(0, h.glow - dt * 0.6); changed = true; }
    }
    if (changed) this.applyHeal();
    // the floating stone over the ruins bobs gently
    if (this.ruins) this.ruins.isle.position.y = this.ruins.isleBase + Math.sin(this.t * 0.4) * 1.6;
    if (this.vortex) this.vortex.rotation.y += dt * 0.05;
    if (this.village && this.village.wheel) this.village.wheel.rotation.z -= dt * 0.7;
    if (this.portal) this.portal.update(dt, this.app.fx, Math.hypot(focus.x - this.portal.x, focus.z - this.portal.z) < 120);
  }
}
function frame() { return new Promise(r => setTimeout(r, 0)); }
