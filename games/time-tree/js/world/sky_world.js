// The Sky Isles, Year 0: everything that makes up the world in the first days, put together. Islands of
// grass and rock floating over a white sea of clouds, rope bridges and stepping stones between them, rising
// air to glide on, ponds and streams that pour off the islands' edges, the young Time Tree with its Heart still
// beating, Aerie, the temple, the windharps, the ruins and the dragons' roost, the storm over Stormcrown, more
// islands far away on every side, and the creatures of the open sky.
//
// It offers the game the same things as the Magic Forest (see forest_world.js), plus what islands need:
// floorAt (ground under a point, not above a height), pushSolid (keep out of the rock), camFloor and solidAt
// (for the camera), liftAt (rising air), killY (falling into the clouds) and safe ground to come back to.
import { THREE, U, NCORR, clamp, smooth, TAU, GLSL_COMMON, blobGeo, merge, tint, worldMat, glowMat } from '../core/engine.js';
import { rng, makeNoise } from '../core/noise.js';
import * as T from './sky_terrain.js';
import { skyRules, clearAt, clearGrass } from './sky_layout.js';
import { placeRests } from './rest_spots.js';
import { SKY_CAMPS } from './sky_camps.js';
import { Islands, topGeo, undersideGeo } from './islands.js';
import { Water } from './water.js';
import { Flora } from './flora.js';
import { SKY_KINDS } from './plants.js';
import { Grass } from './grass.js';
import { Colliders } from './colliders.js';
import { buildStormnest, CROWN } from './stormnest.js';
import { cloudCluster } from './sky.js';
import { buildRoost, NEST } from './roost_nest.js';
import { buildHidden, DOCK } from './hidden_isles.js';
import { buildPortal } from './portal.js';
import { buildYoungTree, buildTemple, buildStair, buildWindharp, buildBridges, buildAerie, buildRookery, buildHollows, buildStorm, buildOrchard, buildCloudRays } from './sky_places.js';
import { buildGalewatch, GALE } from './galewatch.js';

// patches of Gloom in the first days: the storm, the crystal caves, the ruins, and round each silent windharp
export const ZONES = {
  storm: [940, -480, 215, 1],
  hollows: [-640, -380, 150, 0.7],
  rookery: [-1050, 130, 125, 0.65],
  dawn: [238, -175, 60, 0.75],
  sun: [-360, 520, 70, 0.7],
  glass: [-780, -150, 60, 0.75],
  gale: [735, -310, 65, 0.8],
  gold: [760, 620, 65, 0.7]
};
const ZONE_IDS = Object.keys(ZONES);
// the young Time Tree on Heartspring's hill, the Green Door at its foot (facing out over the Sky Road)
const TREE = { x: -10, z: -40 }, DOOR = { x: T.FLATS.portal[0], z: T.FLATS.portal[1], face: Math.PI * 0.25 };
// each windharp: the islet it stands on (its crystal brings that region back)
export const HARPS = [['harpdawn', 'heart'], ['harpsun', 'sunfield'], ['harpglass', 'hollows'], ['harpstorm', 'storm'], ['harpgold', 'orchard']];

// ---------- the sea of clouds far below ----------
export const SEA_VS = `varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const SEA_FS = `uniform vec3 cLit; uniform vec3 cShade; varying vec3 vWP;
${GLSL_COMMON}
// heaps of cloud: round tops, creases between them (the small ones melt away far off), blue in the hollows
float heaps(vec2 p, float near){ float v = 0., a = .56; for (int i = 0; i < 4; i++){ v += a * abs(tt_noise(p) * 2. - 1.) * (i > 1 ? near : 1.); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .46; } return v; }
void main(){
  float dist = length(cameraPosition - vWP), near = (1. - smoothstep(500., 3200., dist));
  vec2 p = vWP.xz * 0.0046 + uTime * vec2(0.0021, 0.0007);
  float h = heaps(p, near), e = 0.02, S = 29.;
  vec3 N = normalize(vec3(-(heaps(p + vec2(e, 0.), near) - h) * S, 1., -(heaps(p + vec2(0., e), near) - h) * S));
  float lit = smoothstep(-0.1, 1., dot(N, uSunDir)), deep = (1. - smoothstep(0.04, 0.42, h)), wide = tt_noise(p * 0.21 + 9.), L = max(cLit.r, max(cLit.g, cLit.b));
  // (by day the tops stay well under white: such a big bright plain would haze over the whole picture)
  vec3 lo = cShade * mix(vec3(0.36, 0.52, 0.82), vec3(0.54, 0.69, 0.93), wide), hi = cLit * mix(0.82, 0.7, smoothstep(0.7, 0.98, L));
  vec3 c = mix(lo, hi, lit * (1. - deep * 0.65));
  c = tt_fog(c, vWP);
  gl_FragColor = vec4(c, 1.);
}`;
// rising air: a faint spiral of light going up
const DRAFT_VS = `varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const DRAFT_FS = `uniform float uH; uniform float uGloom; varying vec2 vUv; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  float s = fract(vUv.x * 3. + vUv.y * uH * 0.05 - uTime * 0.35 * (1. - uGloom * 1.6));
  float band = smoothstep(0.0, 0.08, s) * (1. - smoothstep(0.08, 0.22, s));
  float fade = smoothstep(0., 0.12, vUv.y) * (1. - smoothstep(0.6, 1., vUv.y));
  // (faint from afar, clearer close by: a hint of where the air rises)
  float near = 0.35 + 0.65 * (1. - smoothstep(120., 650., length(cameraPosition - vWP)));
  gl_FragColor = vec4(mix(vec3(0.85, 1., 0.95) * 1.3, vec3(0.62, 0.22, 1.0), uGloom), band * fade * (0.16 + uGloom * 0.14) * near);
}`;

export class SkyEra {
  constructor(app) {
    this.app = app; this.cfg = app.cfg;
    this.scene = new THREE.Scene();
    this.id = 'sky'; this.name = 'SKY ISLES'; this.year = 'YEAR 0'; this.yearN = 0; this.home = 'the Green Door';
    this.T = T; this.cols = new Colliders(); this.t = 0;
    this.killY = T.KILL_Y; this.seaY = T.SEA_Y;
    this.healed = {}; this.shrines = {}; this.harps = {};
    this.sky = { lift: 520, fog: [0.00016, 0.0034, -40, 0.7] };
    this.built = false;
  }
  async build(progress = () => {}) {
    const scene = this.scene, cfg = this.cfg, cols = this.cols, app = this.app, R = rng(5);
    const fx = { emitter: (e) => app.fx.emitter(Object.assign(e, { era: 'sky' })) };
    // places that keep plants away
    clearAt(TREE.x, TREE.z, 16, true); clearGrass(TREE.x, TREE.z, 7);
    clearAt(DOOR.x, DOOR.z, 12, true); clearGrass(DOOR.x, DOOR.z, 8.5);
    { const [x, z] = T.FLATS.plaza; clearAt(x, z, 118, false); clearAt(x, z, 22, true); }
    { const [x, z] = T.FLATS.temple; clearAt(x, z, 24, true); clearGrass(x, z, 16.5); for (let s = -4; s <= T.KEEPERS.total; s += 2.5) { const p = T.stairAt(s), k = Math.min(0, s); clearAt(p[0] + p[3] * k, p[1] + p[4] * k, 5.5, true); clearGrass(p[0] + p[3] * k, p[1] + p[4] * k, 3.6); } }
    // (the broad top of the Roost stays open grass, for a dragon to play on; the nest itself is all cloud wool)
    { const [x, z] = T.FLATS.roost; clearAt(x, z, 42, true); clearGrass(NEST.x, NEST.z, 14.6); }
    { const [x, z] = T.FLATS.rookery; clearAt(x, z, 32, false); }
    { const [x, z] = T.FLATS.orchard; clearAt(x, z, 8, true); clearAt(x + 13, z - 6, 8, true); }
    for (const [id] of HARPS) { const I = T.BYID[id]; clearAt(I.x, I.z, 7, true); clearGrass(I.x, I.z, 4); }
    { const G = GALE; clearAt(G.x, G.z, 22, true); clearGrass(G.LOOK.x, G.LOOK.z, 3.9); clearGrass(G.HOUSE.x, G.HOUSE.z, 2.6); }      // Galewatch: nothing taller than grass, or it would blow away
    { const [x, z] = T.FLATS.cradle; clearAt(x, z, 12, true); clearGrass(x, z, 6.5); }   // the Cradle (world/oak.js)
    { const N = CROWN.nest; clearAt(CROWN.x, CROWN.z, 47, true); clearGrass(CROWN.x, CROWN.z, 30); clearAt(N.x, N.z, 15, true); clearGrass(N.x, N.z, 10); }   // the crown of Stormcrown
    progress(0.03, 'Raising the islands');
    this.islands = new Islands(scene, cfg);
    await this.islands.build(p => progress(0.03 + p * 0.3, 'Raising the islands'));
    // the sea of clouds below, and big soft puffs on it and between the islands
    progress(0.34, 'Spreading the sea of clouds');
    this.cloudU = { cLit: app.sky.cloudU.cLit, cShade: app.sky.cloudU.cShade };
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: SEA_VS, fragmentShader: SEA_FS, uniforms: Object.assign({}, U, this.cloudU), toneMapped: false }));
    this.sea.position.y = T.SEA_Y; this.sea.frustumCulled = false; this.sea.renderOrder = -5; scene.add(this.sea);
    this.cloudGeo = cloudCluster(301, 11);
    const puffs = [], nearIsle = (x, z, m) => T.ISLANDS.some(I => Math.hypot(x - I.x, z - I.z) < I.rmax + m);
    for (let i = 0; i < 160 && puffs.length < 90; i++) { const x = (R() - 0.5) * 5200, z = (R() - 0.5) * 5200; puffs.push([x, -8 + R() * 30, z, 90 + R() * 170]); }
    for (let i = 0; i < 300 && puffs.length < 130; i++) { const x = (R() - 0.5) * 3400, z = (R() - 0.5) * 3400, y = 60 + R() * 220; if (!nearIsle(x, z, 70)) puffs.push([x, y, z, 26 + R() * 40]); }
    const cim = new THREE.InstancedMesh(this.cloudGeo, app.sky.cloudMat, puffs.length); cim.frustumCulled = false;
    // (no cloud may swallow an island: one that would rise up through its grass shrinks until it stays below it)
    const cp = this.cloudGeo.attributes.position, fit = (x, y, z, s, a) => {
      const c = Math.cos(a), n = Math.sin(a), rises = () => T.ISLANDS.some(I => { if (Math.hypot(x - I.x, z - I.z) > I.rmax + 6 + s * 2) return false; for (let k = 0; k < cp.count; k += 5) { const X = cp.getX(k) * s, Z = cp.getZ(k) * s; if (cp.getY(k) * s * 0.55 + y > I.y - 12 && Math.hypot(x + X * c + Z * n - I.x, z - X * n + Z * c - I.z) < I.rmax + 6) return true; } return false; });
      for (let i = 0; i < 16 && rises(); i++) s *= 0.84; return s;
    };
    { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); puffs.forEach(([x, y, z, sc], i) => { const a = R() * TAU; sc = fit(x, y, z, sc, a); q.setFromAxisAngle(v.set(0, 1, 0), a); m.compose(v.set(x, y, z), q, s.set(sc, sc * 0.55, sc)); cim.setMatrixAt(i, m); }); }
    scene.add(cim); this.puffs = cim;
    await frame();
    // islands far away on every side (scenery: too far to reach)
    progress(0.38, 'Painting the far islands');
    this.buildScenery(R);
    await frame();
    // water: ponds, streams and the falls where they leave the islands
    progress(0.42, 'Filling the springs');
    this.waters = [];
    const waterTex = (x0, z0, size, N) => { const H = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = THREE.DataUtils.toHalfFloat(T.height(x0 + i / (N - 1) * size, z0 + j / (N - 1) * size)); const t = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    for (const [x, z, r, y] of T.PONDS) {
      const W = new Water(scene, 'sky', T), S = (r + 12) * 2; W.setHeights(waterTex(x - S / 2, z - S / 2, S, 96), x - S / 2, z - S / 2, S);
      W.sheet(x, z, S, S, y, { shallow: '#5fe3e0', deep: '#2a7ad0' }); this.waters.push(W);
    }
    for (const S of T.STREAMS) {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [px, pz] of S.path.pts) { x0 = Math.min(x0, px); z0 = Math.min(z0, pz); x1 = Math.max(x1, px); z1 = Math.max(z1, pz); }
      const size = Math.max(x1 - x0, z1 - z0) + 30, W = new Water(scene, 'sky', T);
      W.setHeights(waterTex(x0 - 15, z0 - 15, size, 128), x0 - 15, z0 - 15, size);
      const end = S.fall ? S.fall.s + 1.5 : S.path.total;
      W.river({ total: end, at: s => S.path.at(s) }, s => ({ y: T.streamY(S, s), w: S.w }), { shallow: '#62e6e2', deep: '#2c80d4' });
      if (S.fall) W.fall(S.fall.x + Math.sin(S.fall.a) * 0.8, S.fall.z + Math.cos(S.fall.a) * 0.8, S.fall.y + 0.1, S.fall.y - 150, S.w + 2.5, S.fall.a, fx, { fade: 0.55 });
      this.waters.push(W);
    }
    await frame();
    // the places
    progress(0.46, 'Growing the young Time Tree');
    this.tree = buildYoungTree(scene, cols, TREE.x, TREE.z);
    { const h = this.tree.top - this.tree.gy; this.titleView = { r: 230, y: h * 0.8 + 24, look: h * 0.55 }; }
    this.portal = buildPortal(scene, cols, DOOR.x, DOOR.z, T.height(DOOR.x, DOOR.z) - 0.25, DOOR.face, { stone: '#e2dccb', stone2: '#f2ecdc', bark: '#a88a6a', barkDark: '#7a5e44' });
    this.portal.setOpen(true, true);
    this.spawn = { x: this.portal.stand.x + Math.sin(DOOR.face) * 3, z: this.portal.stand.z + Math.cos(DOOR.face) * 3, a: DOOR.face };
    await frame();
    progress(0.5, 'Building Aerie');
    this.temple = buildTemple(scene, cols, T.FLATS.temple[0], T.FLATS.temple[1]); buildStair(scene, cols);
    this.village = buildAerie(scene, cols, fx);
    this.musicVillage = { x: this.village.x, z: this.village.z };
    await frame();
    for (const [id] of HARPS) { const I = T.BYID[id]; this.harps[id] = buildWindharp(scene, cols, I.x, I.z, Math.atan2(-I.x, -I.z)); }
    this.bridges = buildBridges(scene, cols);
    this.rookery = buildRookery(scene, cols);
    this.roost = buildRoost(scene, cols);
    this.hidden = buildHidden(scene, cols, fx, app);
    this.hollows = buildHollows(scene, cols);
    this.storm = buildStorm(scene, this.cloudGeo, app.sky.cloudMat);
    this.stormnest = buildStormnest(scene, cols, cfg);
    this.orchard = buildOrchard(scene, cols, fx);
    this.gale = buildGalewatch(scene, cols, fx);
    this.life = buildCloudRays(scene);
    this.buildDrafts(fx);
    await frame();
    // where the sleeping weapons rest (before the plants, so they keep away)
    this.rests = placeRests(this, 'sky', clearAt, clearGrass, [...HARPS.map(([id]) => [T.BYID[id].x, T.BYID[id].z, 30]), [CROWN.x, CROWN.z, 66], ...T.PONDS.map(([x, z, r]) => [x, z, r + 6]), ...SKY_CAMPS.map(c => [c.x, c.z, c.r + 20])]);
    // plants and grass
    progress(0.56, 'Planting the islands');
    this.flora = new Flora(scene, T, skyRules, cfg, { kinds: SKY_KINDS });
    await this.flora.prebuild(new THREE.Vector3(this.spawn.x, 0, this.spawn.z), p => progress(0.56 + p * 0.3, 'Planting the islands'));
    this.grass = new Grass(scene, T, skyRules, cfg);
    this.tree.walls(cols, T.height);      // (everything has its place now: walls that follow the bark)
    // the map's picture of the heights and colours (worked out a slice at a time)
    progress(0.88, 'Drawing the sky charts');
    await this.bakeMap();
    progress(1, 'Ready');
    this.built = true;
  }
  // ---------- scenery: islands beyond reach, on every side ----------
  buildScenery(R) {
    const tops = [], unders = [], tree = [], gc = (x, z, h, ny, I) => {
      const n = 0.5 + 0.5 * Math.sin(x * 0.03 + I.seed) * Math.sin(z * 0.027 - I.seed), u = Math.hypot(x - I.x, z - I.z) / I.r;
      const g = new THREE.Color(n > 0.5 ? '#8fd85e' : '#6cc456').lerp(new THREE.Color('#a07a52'), smooth(0.86, 0.99, u));
      return { c: [g.r, g.g, g.b], rock: 0 };
    };
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * TAU + R() * 0.12, d = 2000 + R() * 2600, r = 50 + R() * (d > 3200 ? 260 : 160), y = 60 + R() * (R() < 0.25 ? 900 : 380);
      const I = T.sceneryIsland('far' + i, Math.cos(a) * d, Math.sin(a) * d, r, y, { amp: 5 + R() * 8, peak: R() < 0.5 ? [r * 0.25, 0.4 + R() * 0.2, 0, 0] : null, depth: 0.6 + R() * 0.6 });
      tops.push(topGeo(I, clamp(r / 14, 5, 16), gc)); unders.push(undersideGeo(I));
      // round crowns of trees on top
      for (let k = 0; k < Math.round(r / 12); k++) { const aa = R() * TAU, uu = Math.sqrt(R()) * 0.8, x = I.x + Math.cos(aa) * I.r * uu, z = I.z + Math.sin(aa) * I.r * uu, h = T.topOf(I, x, z, uu), s = 4 + R() * 6; const g = blobGeo(s, k + i * 31, 0, 0.3, 0.8, 1.4); g.translate(x, h + s * 0.9, z); tint(g, R() < 0.25 ? '#ffe6a0' : R() < 0.4 ? '#ffd3ea' : '#5fb04c'); tree.push(g); }
    }
    const top = new THREE.Mesh(merge(tops), worldMat({ vc: true, terrain: false, wrap: 0.3 })), under = new THREE.Mesh(merge(unders), worldMat({ vc: true, wrap: 0.45 })), crowns = new THREE.Mesh(merge(tree), worldMat({ vc: true, wrap: 0.6, leaf: true }));
    for (const m of [top, under, crowns]) { m.frustumCulled = false; this.scene.add(m); }
  }
  // the columns of rising air: a faint spiral, and motes drifting up
  buildDrafts(fx) {
    this.drafts = [];
    for (const [x, z, r, top] of T.UPDRAFTS) {
      const bottom = Math.max(T.height(x, z), top - 260) - 6, h = top - bottom;
      const g = new THREE.CylinderGeometry(r * 0.8, r, h, 24, 1, true); g.translate(0, h / 2, 0);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: DRAFT_VS, fragmentShader: DRAFT_FS, uniforms: Object.assign({ uH: { value: h }, uGloom: { value: 0 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }));
      m.position.set(x, bottom, z); m.renderOrder = 5; this.scene.add(m);
      const em = fx.emitter({ kind: 'mote', x, y: bottom + 4, z, rate: 9, r: r * 0.7, speed: 3, up: 3.5, out: 0.15, dy: h * 0.6, range: 420 });
      const D = { x, z, r, top, bottom, m, em }; this.drafts.push(D); if (!T.DRAFT_ON[this.drafts.length - 1]) { m.visible = false; em.rate = 0; }
    }
  }
  // a column that wakes (or falls asleep): the Wind Stair up to the Roost
  setDraftOn(i, on) { T.DRAFT_ON[i] = on ? 1 : 0; const D = this.drafts && this.drafts[i]; if (!D) return; D.m.visible = !!on; D.em.rate = on ? 9 : 0; }
  // the Gloom choking (1) or freeing (0) a column of rising air
  setDraftGloom(i, k) {
    T.DRAFT_GLOOM[i] = k; const D = this.drafts && this.drafts[i]; if (!D) return;
    D.m.material.uniforms.uGloom.value = k;
    D.em.kind = k > 0.5 ? 'gloommote' : 'mote'; D.em.up = k > 0.5 ? -1.2 : 3.5; D.em.rate = k > 0.5 ? 5 : 9;
  }
  // ---------- what the map needs ----------
  async bakeMap() {
    const N = 512, X0 = -1600, SZ = 3200, s = SZ / (N - 1), H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const h = T.height(X0 + i * s, X0 + j * s); H[j * N + i] = h < -100 ? -60 : h; } if ((j & 63) === 63) await frame(); }
    this.H = H; this.Hbox = { x0: X0, s, N, size: SZ };
    const CN = 256, cs = SZ / (CN - 1), C = new Uint8Array(CN * CN * 3), NC = makeNoise(88);
    for (let j = 0; j < CN; j++) {
      for (let i = 0; i < CN; i++) {
        const x = X0 + i * cs, z = X0 + j * cs, h = T.height(x, z), o = (j * CN + i) * 3;
        let c;
        if (h < -100) { const n = 0.5 + 0.5 * NC(x / 260, z / 260); c = [0.62 + n * 0.16, 0.74 + n * 0.12, 0.92]; }     // the sea of clouds
        else c = T.groundColor(x, z, h, 1).c;
        C[o] = Math.round(clamp(c[0], 0, 1) * 255); C[o + 1] = Math.round(clamp(c[1], 0, 1) * 255); C[o + 2] = Math.round(clamp(c[2], 0, 1) * 255);
      }
      if ((j & 31) === 31) await frame();
    }
    this.mapColors = C; this.mapColorsN = CN;
  }
  mapInfo() {
    const F = (id, name, x, z, icon, o = {}) => Object.assign({ id, name, x, z, icon }, o), B = T.BYID;
    return {
      box: this.Hbox, H: this.H, colors: this.mapColors, colorsN: this.mapColorsN, half: T.HALF, sky: true,
      water: (x, z) => T.waterAt(x, z), gloom: (x, z) => this.corrAt(x, z),
      rivers: T.STREAMS.map(S => [S.path, () => ({ w: S.w })]), roads: [],
      bridges: this.bridges, drafts: T.UPDRAFTS,
      plants: (cb, tick) => this.mapPlants(cb, tick), houses: this.village.houses,
      crowns: [{ big: true, list: this.tree.crown }],
      regions: [['heart', 0, 120], ['aerie', 500, 260], ['sunfield', -570, 380], ['cascade', -40, 470], ['temple', 225, -560], ['hollows', -640, -270],
        ['storm', 940, -330], ['orchard', 845, 540], ['rookery', -1050, 230], ['roost', -985, -820], ['dragonrest', -330, -1085], ['moonwell', 1290, 205], ['cloudhall', -330, -555]],
      places: [
        F('tree', 'The young Time Tree', TREE.x, TREE.z, 'tree', { always: true, sub: 'Its Heart still beats here' }),
        F('portal', 'The Green Door', DOOR.x, DOOR.z, 'portal', { always: true, sub: 'Back to other ages' }),
        F('village', 'Aerie', B.aerie.x, B.aerie.z, 'village', { sub: 'The village above the clouds' }),
        F('temple', 'Temple of First Light', B.temple.x, B.temple.z, 'ruins'),
        F('rookery', 'The Old Rookery', B.rookery.x, B.rookery.z, 'ruins'),
        F('roost', 'Nimbus\'s Roost', B.roost.x, B.roost.z, 'nest', { sub: 'The cloud dragons\' nest' }),
        // (places for wings only: Dragonrest, the Moonwell, the Hall of Winds, and the forgotten dock under the village)
        F('dragonrest', 'Dragonrest', B.dragonrest.x, B.dragonrest.z, 'bones', { sub: 'Nine ribs, as high as houses' }),
        F('moonwell', 'The Moonwell', B.moonwell.x, B.moonwell.z, 'moon', { sub: () => this.app.prog.flags.moonOut ? 'Where a piece of the night used to sleep' : 'It is always night here' }),
        F('cloudhall', 'The Hall of Winds', B.cloudhall.x, B.cloudhall.z, 'bell', { sub: 'High above the clouds. Seven beds, all of them empty' }),
        F('dock', 'The Old Dock', DOCK.x, DOCK.z, 'lamp', { always: true, r: 11, when: () => !!this.app.prog.found.isle_dock, sub: 'Under Aerie, on the shady side' }),
        F('hollows', 'Crystal Hollows', B.hollows.x, B.hollows.z, 'cave', { sub: 'Where the glass grows' }),
        F('storm', 'Stormcrown', B.storm.x + 30, B.storm.z + 40, 'vortex', { sub: () => this.storm.calm > 0.9 ? 'The sky over it is clear at last' : 'A storm that never ends' }),
        F('nest', 'The Crown of Stormcrown', CROWN.x, CROWN.z, 'boss'),
        F('galewatch', 'Galewatch', B.galewatch.x, B.galewatch.z, 'lamp', { sub: () => this.storm.calm > 0.9 ? 'Somebody keeps an eye on the sky' : 'Somebody has to keep an eye on the storm' }),
        F('orchard', 'The Orchard', B.orchard.x, B.orchard.z, 'farm'),
        F('cascade', 'The Cascades', B.cascade.x, B.cascade.z, 'fall')
      ]
    };
  }
  async mapPlants(cb, tick) {
    const Fl = this.flora, CELL = 64, n0 = Math.floor(-T.HALF / CELL), n1 = Math.ceil(T.HALF / CELL);
    for (let i = n0; i < n1; i++) {
      for (let j = n0; j < n1; j++) {
        const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
        if (!T.ISLANDS.some(I => Math.abs(x - I.x) < I.rmax + CELL && Math.abs(z - I.z) < I.rmax + CELL)) continue;
        const c = Fl.makeCell(i, j, false);
        for (const kind in c.big) { const L = c.big[kind]; for (let q = 0; q < L.length; q += 6) cb(kind, L[q], L[q + 2], L[q + 4], L[q + 5]); }
      }
      await tick((i - n0 + 1) / (n1 - n0));
    }
  }
  // how much of this age is healed (for the map's side panel): the windharps that sing again
  healStat() { const n = Object.values(this.harps).filter(h => h.singing).length; return { label: 'Windharps singing', text: `${n} / ${HARPS.length}`, carry: 'Aria Crystals carried', n: this.app.prog.items.aria || 0 }; }
  // the nearest waterfall (for its sound)
  fallNear(x, z) { let best = null, bd = 1e9; for (const S of T.STREAMS) if (S.fall) { const d = Math.hypot(x - S.fall.x, z - S.fall.z); if (d < bd) { bd = d; best = S.fall; } } return best; }
  // ---------- switching to this age and away ----------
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
    this.healed[id] = { x, z, r: instant ? reach : 0.1, target: reach, glow: instant ? 0 : 1, speed: 26 };
    this.applyHeal();
  }
  isHealed(id) { const h = this.healed[id]; return !!h && h.r >= h.target - 1; }
  applyHeal() { ZONE_IDS.forEach((id, i) => { const h = this.healed[id], v = U.uHeal.value[i]; if (h) v.set(h.x, h.z, h.r, h.glow); else v.set(0, 0, 0, 0); }); }
  // ---------- questions the game asks ----------
  groundAt(x, z) { return T.height(x, z); }
  waterAt(x, z) { return T.waterAt(x, z); }
  regionName(x, z) { return T.regionName(x, z); }
  regionTitle(id) { return T.REGION_NAMES[id] || ['', '']; }
  // the ground to stand on under a point, not above 'top' (a ledge a little above the feet can be caught)
  floorAt(x, z, top) {
    const h = T.islandAt(x, z); if (!h) return T.VOID;
    const g = T.topOf(h.I, x, z, h.u);
    return g <= top + 1.1 ? g : T.VOID;
  }
  // inside an island's rock (below the top, above the bottom): out sideways, or down if just bumped from below
  // (o: where he was a step ago. Somebody who was on or over this isle has not come in from the side: he has run into a
  // slope too steep to climb, or landed hard. With few pictures a second a step is long, so that happens easily)
  pushSolid(p, hgt, v, o) {
    let h = T.islandAt(p.x, p.z); if (!h) return false;
    const I = h.I, top = T.topOf(I, p.x, p.z, h.u); if (p.y >= top - 1.1) return false;
    if (o) {
      const y = Math.max(p.y, o.y), high = (x, z) => { const q = T.islandAt(x, z); return !q || q.I !== I ? null : T.topOf(I, x, z, q.u) - 1.1; }, h0 = high(o.x, o.z);
      if (h0 !== null && o.y >= h0) {
        if (y >= top - 1.1) return false;
        // back along the step to where the slope begins, and on along the slope, not up it
        let a = 0, b = 1; for (let k = 0; k < 6; k++) { const m = (a + b) / 2, q = high(o.x + (p.x - o.x) * m, o.z + (p.z - o.z) * m); if (q === null || y >= q) a = m; else b = m; }
        p.x = o.x + (p.x - o.x) * a; p.z = o.z + (p.z - o.z) * a;
        if (v) { const e = 0.4, gx = T.height(p.x + e, p.z) - T.height(p.x - e, p.z), gz = T.height(p.x, p.z + e) - T.height(p.x, p.z - e), l = Math.hypot(gx, gz); if (l > 1e-4 && l < 50) { const vn = (v.x * gx + v.z * gz) / l; if (vn > 0) { v.x -= vn * gx / l; v.z -= vn * gz / l; } } }
        return true;
      }
      h = T.islandAt(p.x, p.z);
    }
    const bot = T.bottomOf(I, h.u); if (p.y + hgt <= bot) return false;
    if (v && v.y > 0 && p.y + hgt - bot < 1.2) { p.y = bot - hgt; v.y = Math.min(v.y, 0); return true; }
    // out towards the edge, to where the rock above is clear of the head
    let u = h.u, a = h.a;
    for (let k = 0; k < 24 && u < 1.05; k++) { u += 0.02; if (T.bottomOf(I, u) > p.y + hgt + 0.2) break; }
    const rim = T.rimAt(I, a), d = Math.max(u, 1.0) * rim + 0.5;
    p.x = I.x + Math.cos(a) * d; p.z = I.z + Math.sin(a) * d;
    if (v) { const vn = v.x * Math.cos(a) + v.z * Math.sin(a); if (vn < 0) { v.x -= vn * Math.cos(a); v.z -= vn * Math.sin(a); } }
    return true;
  }
  // the lowest the camera may go at a point (under an island it can look up freely)
  camFloor(x, y, z) { const h = T.islandAt(x, z); if (!h) return -1e9; return y > T.bottomOf(h.I, h.u) - 0.5 ? T.topOf(h.I, x, z, h.u) : -1e9; }
  solidAt(x, y, z) { const h = T.islandAt(x, z); if (!h) return false; return y < T.topOf(h.I, x, z, h.u) && y > T.bottomOf(h.I, h.u); }
  // a ball (part of a dragon) in an island's rock: the shortest way out of it, or null
  rockOut(x, y, z, r, out) {
    const h = T.islandAt(x, z); if (!h) return null; const I = h.I, u = h.u, a = h.a, rim = h.rim, top = T.topOf(I, x, z, u), bot = T.bottomOf(I, u); if (y - r >= top || y + r <= bot) return null;
    // sideways: to where the rock above is clear of it (the underside is a cone), at most out past the edge
    const q = clamp((I.y - 2 - y - r) / I.D, 0, 1), u2 = Math.max(u, Math.pow(1 - Math.pow(q, 1 / 1.1), 0.75)), up = top + r - y, dn = y + r - bot, sd = (u2 - u) * rim + (u2 > 0.97 ? r : 0.3);
    if (up <= dn && up <= sd) return out.set(0, up, 0); if (dn <= sd) return out.set(0, -dn, 0); return out.set(Math.cos(a) * sd, 0, Math.sin(a) * sd);
  }
  liftAt(x, y, z) { return T.liftAt(x, y, z); }
  draftAt(x, z) { return T.draftAt(x, z); }
  // ground Sprig can safely be put back on after a fall (not too near an edge)
  isSafe(x, z) { const h = T.islandAt(x, z); return !!h && h.u < 0.86; }
  // what drifts in the air here
  ambience(x, z, night) {
    const h = T.islandAt(x, z), id = h ? h.I.region : 'sky', gloom = this.corrAt(x, z);
    const g = h ? T.growth(x, z, T.topOf(h.I, x, z, h.u), 1) : null;
    return {
      motes: (1 - night) * (h ? 0.7 : 0.35) * (1 - gloom),
      fireflies: night * (h ? 0.6 : 0.1) * (1 - gloom * 0.8),
      leaves: g ? Math.min(1, g.forest * 0.7) * (1 - gloom * 0.5) : 0,
      petals: g ? (g.flowers * 0.4 + (id === 'aerie' ? 0.5 : 0) + (h.I.look === 'orchard' || h.I.look === 'heart' ? 0.4 : 0)) * (1 - gloom) : 0.15,
      gloom, autumn: false, windX: 2.4, windZ: 0.6
    };
  }
  update(dt, cam, focus) {
    this.t += dt;
    const t = this.t;
    this.islands.update(cam);
    this.flora.update(cam);
    this.grass.update(cam);
    for (const W of this.waters) W.update(this.app.sky);
    this.sea.position.x = cam.position.x; this.sea.position.z = cam.position.z;
    this.tree.update(t); this.temple.update(t); this.village.update(t); this.life.update(t); this.storm.update(t, dt, cam, this.app.fx); this.stormnest.update(t, dt, cam);
    for (const id in this.harps) this.harps[id].update(t);
    this.gale.update(t, dt, cam, this.storm.calm);
    this.portal.update(dt, this.app.fx, Math.hypot(focus.x - this.portal.x, focus.z - this.portal.z) < 120); this.hidden.update(t, dt, cam);
    // healing waves roll outwards, then their glow fades
    let changed = false;
    for (const id in this.healed) {
      const h = this.healed[id];
      if (h.r < h.target) { h.speed = Math.min(h.speed + dt * 10, 60); h.r = Math.min(h.target, h.r + h.speed * dt); changed = true; }
      else if (h.glow > 0) { h.glow = Math.max(0, h.glow - dt * 0.6); changed = true; }
    }
    if (changed) this.applyHeal();
  }
  // (so the loading code can wait for the plants near the camera the same way as for the forest's ground)
  get terrain() { const I = this.islands; return { warm: (cam) => I.warm(cam), pendingCount: 0, heightAt: (x, z) => T.height(x, z) }; }
}
function frame() { return new Promise(r => setTimeout(r, 0)); }
