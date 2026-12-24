// Neon City, Year 12,000: everything that makes up the world in the far future, put together. The streets and
// the canal (on ground streamed in tiles), Glimmer Bay, about 1,500 towers, shops and warehouses, thousands of
// lamps, signs and avenue trees, the ancient Time Tree in Heartline Plaza with the Green Door at its foot,
// Rootwood Park with the last of the giant trees, Antler Stadium, Silverfall Station and the maglev ring, Kade
// Labs and its Relay Spire, Arcade Pier, the flying cars and the grav-lifts, and the patches of Gloom where the
// Heartline has gone dark.
//
// It offers the game the same things as the other ages (see forest_world.js), plus solidAt and camFloor (so
// the camera stays out of the buildings and above the roofs) and carryAt (the grav-lifts).
import { THREE, U, NCORR, clamp, smooth } from '../core/engine.js';
import { makeNoise } from '../core/noise.js';
import * as T from './city_terrain.js';
import { cityRules, clearAt, keepClear } from './city_layout.js';
import { placeRests, restWishes } from './rest_spots.js';
import { buildRestLots } from './rest_lots.js';
import { OAK } from './oak.js';
import { TerrainLOD } from './terrainlod.js';
import { Water } from './water.js';
import { Flora } from './flora.js';
import { FOREST_KINDS } from './plants.js';
import { Grass } from './grass.js';
import { Colliders } from './colliders.js';
import { cityGroundMat } from './city_mats.js';
import { buildCity } from './city_build.js';
import { buildAncientTree, placeDoor, buildCanal, buildBay, buildStadium, buildStation, buildMaglev, buildLabs, buildSubway, buildMarketLights } from './city_places.js';
import { buildTraffic, buildLifts } from './city_life.js';
import { buildCoast } from './city_coast.js';
import { buildPlaza } from './city_plaza.js';
import { buildRelays, RELAY_IDS } from './city_relays.js';
import { buildLumenRow, buildLabYard } from './city_market.js';

const { P } = T;
// patches of Gloom where the Heartline has gone dark: [x, z, radius, strength]
export const ZONES = {
  plaza: [-40, -60, 165, 0.5],
  low: [-1150, -60, 340, 0.9],
  yards: [-760, -820, 280, 0.75],
  labs: [790, -650, 230, 0.7],
  bay: [935, 585, 265, 0.55],          // (wide enough to take in the shore where the pier's boardwalk lands)
  station: [1400, 600, 170, 0.7],
  heights: [120, -1180, 230, 0.75],
  arena: [-905, 255, 120, 0.8],
  park: [-700, 700, 210, 0.65]
};
const ZONE_IDS = Object.keys(ZONES);

export class CityEra {
  constructor(app) {
    this.app = app; this.cfg = app.cfg;
    this.scene = new THREE.Scene();
    this.id = 'city'; this.name = 'NEON CITY'; this.year = 'YEAR 12,000'; this.yearN = 12000; this.home = 'Heartline Plaza';
    this.T = T; this.cols = new Colliders(); this.t = 0;
    this.healed = {}; this.shrines = {};
    // clouds lifted above the towers, and a haze that reaches higher (so far towers fade into it)
    this.sky = { lift: 160, fog: [0.00028, 0.0024, 0, 0.8] };
    this.musicVillage = { x: P.market.x, z: P.market.z };
    this.built = false;
  }
  async build(progress = () => {}) {
    const scene = this.scene, cfg = this.cfg, cols = this.cols, app = this.app;
    // places that keep buildings and plants away
    keepClear(P.labs.x, P.labs.z, 64); keepClear(P.labs.x + 70, P.labs.z - 20, 16);
    keepClear(1410, P.station.z, 96); keepClear(P.arena.x, P.arena.z, 100);
    keepClear(P.subway.x, P.subway.z, 22); keepClear(P.spring.x, P.spring.z, 34);
    clearAt(P.arena.x, P.arena.z, 92, false);
    for (const w of restWishes('city')) keepClear(w.x, w.z, 17);   // (an empty lot for each of the sleeping weapons)
    keepClear(P.elder.x, P.elder.z, 42); clearAt(P.elder.x, P.elder.z, 40, false); clearAt(P.elder.x, P.elder.z, 33, true);   // the stone dragon in the Amber Yards (game/ribbon.js)
    keepClear(OAK.x, OAK.z, 50); clearAt(OAK.x, OAK.z, 66, false); clearAt(OAK.x, OAK.z, 34, true);   // the Firstday Oak in Rootwood Park (world/oak.js)
    progress(0.02, 'Laying the streets');
    this.terrainMat = cityGroundMat();
    this.terrain = new TerrainLOD(scene, this.terrainMat, T, 'city', { leaf: 64, split: 1.9, workers: 3, maxNodes: 640 });
    await this.terrain.prebuild(p => progress(0.02 + p * 0.16, 'Laying the streets'));
    // the whole city's heights in one picture (for the water's depth and the map)
    progress(0.18, 'Filling the canal');
    const N = 1024, X0 = -1700, SZ = 3400, s = SZ / (N - 1);
    this.H = await this.terrain.bake(X0, X0, s, N); this.Hbox = { x0: X0, s, N, size: SZ };
    const half = new Uint16Array(N * N); for (let i = 0; i < N * N; i++) half[i] = THREE.DataUtils.toHalfFloat(this.H[i]);
    const tex = new THREE.DataTexture(half, N, N, THREE.RedFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const W = this.water = new Water(scene, 'city', T); W.setHeights(tex, X0, X0, SZ);
    W.sheet(P.bay.x, P.bay.z, P.bay.rx * 2.1, P.bay.rz * 2.1, T.WATER_Y, { shallow: '#36c8d8', deep: '#173f96' });
    W.river(T.CANAL, () => ({ y: T.WATER_Y, w: (T.CANAL_W + 2) * 2 - 6 }), { shallow: '#3ccfd6', deep: '#1c4fa0' });
    W.sheet(P.spring.x, P.spring.z, P.spring.r * 2 + 6, P.spring.r * 2 + 6, T.WATER_Y, { shallow: '#5ee0e0', deep: '#2a6ac0' });
    W.sheet(P.pond.x, P.pond.z, P.pond.r * 2.3, P.pond.r * 2.3, 0.9, { shallow: '#4fd8c8', deep: '#1f62aa' });
    await frame();
    // the Time Tree and the Green Door
    progress(0.24, 'Waking the ancient Time Tree');
    this.tree = buildAncientTree(scene, cols);
    this.titleView = { r: 600, y: 400, look: 150 };
    this.portal = placeDoor(scene, cols, this.tree);
    clearAt(this.portal.x, this.portal.z, 12, true);
    this.plaza = buildPlaza(scene, cols, this.tree, this.portal);
    this.spawn = { x: this.portal.stand.x + Math.sin(this.portal.face) * 3, z: this.portal.stand.z + Math.cos(this.portal.face) * 3, a: this.portal.face };
    await frame();
    // the buildings, lamps, signs and avenue trees
    progress(0.3, 'Raising the towers');
    this.city = buildCity(scene, cols);
    await frame();
    progress(0.42, 'Lighting the neon');
    this.canal = buildCanal(scene, cols);
    this.bay = buildBay(scene, cols, scene);
    this.stadium = buildStadium(scene, cols);
    this.station = buildStation(scene, cols);
    await frame();
    progress(0.48, 'Starting the trains');
    this.maglev = buildMaglev(scene, cols);
    this.labs = buildLabs(scene, cols);
    this.subway = buildSubway(scene, cols);
    this.market = buildMarketLights(scene);
    this.row = buildLumenRow(scene, cols);
    this.labYard = buildLabYard(scene, cols);
    this.traffic = buildTraffic(scene);
    this.coast = buildCoast(scene, cols, W);
    this.lifts = buildLifts(scene, this.city.plan, [this.station.lift]);
    // a Heartline Relay in every district (before the park is planted, so its trees keep away)
    this.relays = buildRelays(this, ZONES);
    this.rests = placeRests(this, 'city', clearAt, null, Object.values(this.relays).map(R => [R.x, R.z, 40]));
    this.lots = buildRestLots(this, scene, this.cols, this.rests);
    await frame();
    // Rootwood Park
    progress(0.52, 'Planting Rootwood Park');
    this.flora = new Flora(scene, T, cityRules, cfg, { kinds: FOREST_KINDS });
    await this.flora.prebuild(new THREE.Vector3(this.spawn.x, 0, this.spawn.z), p => progress(0.52 + p * 0.3, 'Planting Rootwood Park'));
    this.grass = new Grass(scene, T, cityRules, cfg);
    this.tree.walls(cols, T.height, this.tree.S);      // (everything has its place now: walls that follow the bark)
    progress(0.84, 'Drawing the city map');
    await this.bakeMap();
    this.activate();
    progress(1, 'Ready');
    this.built = true;
  }
  // ---------- the map: the ground's colours with every street drawn in ----------
  async bakeMap() {
    const CN = 512, X0 = this.Hbox.x0, SZ = this.Hbox.size, cs = SZ / (CN - 1), C = new Uint8Array(CN * CN * 3);
    const ROAD = [0.05, 0.052, 0.07], WALK = [0.34, 0.35, 0.42], NC = makeNoise(77);
    for (let j = 0; j < CN; j++) {
      for (let i = 0; i < CN; i++) {
        const x = X0 + i * cs, z = X0 + j * cs, h = T.height(x, z), g = T.groundColor(x, z, h, 1), o = (j * CN + i) * 3;
        let c = g.c;
        if (g.rock > 0.5 && Math.abs(x) < T.HALF + 60 && Math.abs(z) < T.HALF + 60) {
          const pd = Math.hypot(x - P.plaza.x, z - P.plaza.z);
          if (pd > P.plaza.r && pd < P.plaza.r + P.plaza.ring) c = ROAD;
          else if (pd >= P.plaza.r + P.plaza.ring) {
            const G = T.grid(x, z), e = Math.min(G.dx - G.wx, G.dz - G.wz);
            if (G.dx < G.wx || G.dz < G.wz) c = ROAD; else if (e < T.WALK) c = WALK;
          }
        }
        C[o] = Math.round(clamp(c[0], 0, 1) * 255); C[o + 1] = Math.round(clamp(c[1], 0, 1) * 255); C[o + 2] = Math.round(clamp(c[2], 0, 1) * 255);
      }
      if ((j & 31) === 31) await frame();
    }
    this.mapColors = C; this.mapColorsN = CN;
  }
  mapInfo() {
    const F = (id, name, x, z, icon, o = {}) => Object.assign({ id, name, x, z, icon }, o);
    return {
      box: this.Hbox, H: this.H, colors: this.mapColors, colorsN: this.mapColorsN, half: T.HALF, city: true,
      water: (x, z) => T.waterAt(x, z), gloom: (x, z) => this.corrAt(x, z),
      rivers: [[T.CANAL, () => ({ w: (T.CANAL_W + 2) * 2 })]], roads: [],
      plants: (cb, tick) => this.mapPlants(cb, tick), houses: this.city.houses,
      crowns: [{ big: true, list: this.tree.crown }, ...(this.oak && this.oak.planted ? [{ big: true, list: this.oak.crown }] : [])],
      regions: [['plaza', P.plaza.x, P.plaza.z + 200], ['downtown', 260, -300], ['market', P.market.x, P.market.z + 60], ['bay', P.bay.x, P.bay.z + 160], ['park', P.park.x, P.park.z + 40],
        ['low', P.low.x, P.low.z], ['yards', P.yards.x, P.yards.z], ['labs', P.labs.x, P.labs.z + 120], ['station', P.station.x, P.station.z + 140], ['heights', 300, -1320], ['arena', P.arena.x, P.arena.z - 90]].map(([id, x, z]) => ['n-' + id, x, z]),
      places: [
        F('tree', 'The ancient Time Tree', P.plaza.x, P.plaza.z, 'tree', { always: true, sub: 'Eleven thousand years old' }),
        F('portal', 'The Green Door', this.portal.x, this.portal.z, 'portal', { always: true, sub: 'Back to other ages' }),
        F('market', 'Lumen Row', P.market.x, P.market.z, 'village', { sub: 'The night market' }),
        F('stadium', 'Antler Stadium', P.arena.x, P.arena.z, 'boss', { sub: 'Home of the hover races' }),
        F('labs', 'Kade Labs', P.labs.x, P.labs.z, 'lab', { sub: 'Where the Viridian Cells are made' }),
        F('station', 'Silverfall Station', this.station.x, this.station.z, 'train', { sub: 'The maglev ring' }),
        F('pier', 'Arcade Pier', P.pier.x, P.pier.z, 'wheel', { sub: 'The Ferris wheel of light' }),
        F('subway', 'The way to the Undercity', P.subway.x, P.subway.z, 'cave', { sub: 'Sealed for now' }),
        F('spring', 'Silverthread Spring', P.spring.x, P.spring.z, 'fall'),
        ...this.lifts.lifts.filter(L => L !== this.station.lift).map((L, i) => F('lift' + i, 'Grav-lift', L.x, L.z, 'lift', { sub: 'Up to the roof' }))
      ]
    };
  }
  async mapPlants(cb, tick) {
    const Fl = this.flora, CELL = 64, n0 = Math.floor(-T.HALF / CELL), n1 = Math.ceil(T.HALF / CELL);
    for (let i = n0; i < n1; i++) {
      for (let j = n0; j < n1; j++) {
        const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
        if (Math.hypot(x - P.park.x, z - P.park.z) > P.park.r + CELL) continue;
        const c = Fl.makeCell(i, j, false);
        for (const kind in c.big) { const L = c.big[kind]; for (let q = 0; q < L.length; q += 6) cb(kind, L[q], L[q + 2], L[q + 4], L[q + 5]); }
      }
      await tick((i - n0 + 1) / (n1 - n0));
    }
  }
  // how much of this age is healed (for the map's side panel)
  healStat() { const R = this.app.prog.relays || {}, n = RELAY_IDS.filter(id => R[id]).length; return { label: 'Heartline Relays lit', text: `${n} / ${RELAY_IDS.length}`, carry: 'Viridian Cells carried', n: this.app.prog.items.cell || 0 }; }
  fallNear() { return null; }
  // ---------- switching to this age ----------
  activate() {
    ZONE_IDS.forEach((id, i) => { const z = ZONES[id]; U.uCorr.value[i].set(z[0], z[1], z[2], z[3]); });
    for (let i = ZONE_IDS.length; i < NCORR; i++) U.uCorr.value[i].set(0, 0, 0, 0);
    this.applyHeal();
  }
  // ---------- the Gloom ----------
  corrAt(x, z) {
    let c = 0;
    for (const id of ZONE_IDS) {
      const Z = ZONES[id], d = Math.hypot(x - Z[0], z - Z[1]);
      let k = Z[3] * (1 - smooth(Z[2] * 0.6, Z[2], d));
      const h = this.healed[id]; if (h && h.r > 0) k *= smooth(h.r - 9, h.r, Math.hypot(x - h.x, z - h.z));
      c = Math.max(c, k);
    }
    return c;
  }
  heal(id, x, z, instant) {
    const Z = ZONES[id]; if (!Z) return;
    const reach = Math.hypot(Z[0] - x, Z[1] - z) + Z[2] + 30;
    this.healed[id] = { x, z, r: instant ? reach : 0.1, target: reach, glow: instant ? 0 : 1, speed: 30 };
    this.applyHeal();
  }
  isHealed(id) { const h = this.healed[id]; return !!h && h.r >= h.target - 1; }
  applyHeal() { ZONE_IDS.forEach((id, i) => { const h = this.healed[id], v = U.uHeal.value[i]; if (h) v.set(h.x, h.z, h.r, h.glow); else v.set(0, 0, 0, 0); }); }
  // ---------- questions the game asks ----------
  groundAt(x, z) { return T.height(x, z); }
  waterAt(x, z) { return T.waterAt(x, z); }
  // (the city's region ids start with n- so they never mix with the forest's in the save)
  regionName(x, z) { return 'n-' + T.regionName(x, z); }
  regionTitle(id) { return T.REGION_NAMES[String(id).replace(/^n-/, '')] || ['', '']; }
  // can a machine (or anyone) stand here: on the ground, not in a wall, a kiosk or a lamp post
  isSafe(x, z) {
    const gy = T.height(x, z);
    if (T.waterAt(x, z) > gy - 0.3 || T.coastE(x, z) > 0.98) return false;
    const L = this.cols.near(x, z, this._q || (this._q = []));
    for (const c of L) if (!c.bridge && !c.shelf && c.y1 > gy + 0.3 && c.y0 < gy + 2 && this.cols.over(c, x, z, 0.8)) return false;
    return true;
  }
  // inside a building? (for the camera: it slides in front of walls)
  solidAt(x, y, z) {
    if (y < T.height(x, z)) return true;
    const L = this.cols.near(x, z, this._s || (this._s = []));
    for (const c of L) if (c.bld && y > c.y0 && y < c.y1 && this.cols.over(c, x, z)) return true;
    return false;
  }
  // the lowest the camera may go: the ground, or the roof under it
  camFloor(x, y, z) {
    let h = T.height(x, z);
    const L = this.cols.near(x, z, this._f || (this._f = []));
    for (const c of L) if (c.bld && c.y1 > h && c.y1 <= y + 0.6 && this.cols.over(c, x, z)) h = c.y1;
    return h;
  }
  // a grav-lift's column at a point (carries Sprig up; see player.js)
  carryAt(x, y, z) { return this.lifts ? this.lifts.carryAt(x, y, z) : null; }
  // what drifts in the air here
  ambience(x, z, night) {
    const R = T.regionAt(x, z), gloom = this.corrAt(x, z), park = R.park;
    return {
      motes: (1 - night) * (0.2 + park * 0.5) * (1 - gloom),
      fireflies: night * (park * 0.7 + R.market * 0.25) * (1 - gloom * 0.8),
      leaves: park * 0.6 * (1 - gloom * 0.5),
      petals: (R.market * 0.35 + R.plaza * 0.5 + park * 0.25) * (1 - gloom),
      gloom, autumn: false, windX: 1.2, windZ: 0.4
    };
  }
  update(dt, cam, focus) {
    this.t += dt;
    const t = this.t;
    this.terrain.update(cam, focus);
    this.flora.update(cam);
    this.grass.update(cam);
    this.water.update(this.app.sky);
    this.city.update(dt, cam);
    this.tree.update(t);
    this.bay.update(t, dt);
    this.maglev.update(dt);
    this.traffic.update(dt);
    this.labs.update(t);
    if (Math.hypot(cam.position.x - this.row.x, cam.position.z - this.row.z) < 400) this.row.update(t, dt);
    if (Math.hypot(cam.position.x - P.plaza.x, cam.position.z - P.plaza.z) < 700) this.plaza.update(dt, t);
    if (this.lots) this.lots.update(this.app.rests ? this.app.rests.t : t, dt, cam);
    this.portal.update(dt, this.app.fx, Math.hypot(focus.x - this.portal.x, focus.z - this.portal.z) < 120);
    // healing waves roll outwards, then their glow fades
    let changed = false;
    for (const id in this.healed) {
      const h = this.healed[id];
      if (h.r < h.target) { h.speed = Math.min(h.speed + dt * 10, 70); h.r = Math.min(h.target, h.r + h.speed * dt); changed = true; }
      else if (h.glow > 0) { h.glow = Math.max(0, h.glow - dt * 0.6); changed = true; }
    }
    if (changed) this.applyHeal();
  }
}
function frame() { return new Promise(r => setTimeout(r, 0)); }
