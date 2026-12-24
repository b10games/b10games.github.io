// The Last Evening, at the end of time: everything that makes up the world after the last year, put together. A sea like a
// mirror under a sun that never sets, the bare Time Tree with every leaf it ever had hanging in the air, the three rings
// of pages round it, the Court of the Clock at its feet, the isle where the Door stands, the three moments he keeps
// (end_moments.js) and one of everything else (end_kept.js). It offers the game the same things as the other ages (see
// forest_world.js). There is no wind here, no weather and no night: the hour is held, until it is let go.
import { buildGuests } from '../actors/king_echo.js';
import { THREE, U, NCORR, clamp, smooth, worldMat, merge, tint, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';
import * as T from './end_terrain.js';
import { Colliders } from './colliders.js';
import { endSun, endDay, endBig } from './sky.js';
import { MirrorSea } from './mirror_sea.js';
import { buildBareTree } from './end_tree.js';
import { PageRing } from './end_pages.js';
import { buildCourt } from './end_court.js';
import { buildPortal } from './portal.js';
import { buildMoments } from './end_scenes.js';
import { Kept } from './end_kept.js';
import { NextMorning } from './end_morning.js';

const V3 = THREE.Vector3;
export const MOMENTS = ['moss', 'kite', 'rain'];
export const EVENING = 18, MORNING = 7;       // the hour he stopped, and the hour that came after all
// the sky: as he held it, and as it is since the story is over
const SKY = { lift: 60, fog: [0.00034, 0.006, 0, 0.88], clouds: [2.3, 0.2, 0.8, 0.35] }, HELD = { ...SKY, hold: EVENING, sunAt: endSun, still: true, big: h => (h > 12.5 ? [9.4, 1.35, 0.26, 0.8] : [4.4, 1.5, 0.3, 0]) }, FREE = { ...SKY, sunAt: endDay, big: endBig };
const RES = { low: 0.3, medium: 0.45, high: 0.6, ultra: 1 };

export class EndEra {
  constructor(app) {
    this.app = app; this.cfg = app.cfg; this.scene = new THREE.Scene();
    this.id = 'end'; this.year = 'AFTER THE LAST YEAR'; this.yearN = 99999; this.home = 'the Last Door'; this.doorName = 'Last Door';
    this.T = T; this.cols = new Colliders(); this.t = 0; this.healed = {}; this.shrines = {}; this.wind = 0;
    this.musicVillage = { x: 0, z: -9999 }; this.flora = { collidersNear: (x, z, out = []) => { out.length = 0; return out; } };
    this.terrain = { pendingCount: 0, warm() {}, update() {} }; this.built = false; this.walk = 0; this.feet = new Map(); this.wall = 0;
  }
  // it is all over: the sun goes round again, and there is a wind
  get free() { const S = this.app.prog; return !!(S && S.end && S.end.done && S.flags.homecoming); }
  get name() { return this.free ? 'THE NEXT MORNING' : 'THE LAST EVENING'; }
  get sky() { return this.free ? FREE : HELD; }
  async build(progress = () => {}) {
    const scene = this.scene, cols = this.cols, cfg = this.cfg; progress(0.05, 'Following the last year');
    this.sea = new MirrorSea(scene, { res: RES[Object.keys(RES).find(k => this.app.settings && this.app.settings.quality === k)] || (cfg.msaa ? 0.6 : 0.45) });
    this.isles = buildIsles(scene); await frame();
    progress(0.2, 'Counting the leaves'); this.tree = buildBareTree(scene, cols, T, cfg); this.titleView = { r: 420, y: 120, look: 90 }; await frame();
    progress(0.45, 'Reading his handwriting'); const sun = endSun(EVENING); this.pages = {}; ['rain', 'kite', 'moss'].forEach((id, i) => { this.pages[id] = new PageRing(scene, cols, T, i, id, sun); }); await frame();
    progress(0.6, 'Stopping the clock'); this.court = buildCourt(scene, cols, T); await frame();
    const D = T.DOOR, gy = T.height(D.x, D.z); this.portal = buildPortal(scene, cols, D.x, D.z, gy, Math.PI, { stone: '#c9aca6', stone2: '#dcc0b4', bark: '#6d4c54', barkDark: '#452f3e', leafA: '#c88a4a', leafB: '#ffcf6a', gold: 1, sleep: '#c98a4a', seed: 12 }); this.portal.setOpen(true, true);
    this.spawn = { x: this.portal.stand.x, z: this.portal.stand.z - 3, a: Math.PI };
    progress(0.7, 'Stopping the rain'); this.moments = buildMoments(scene, cols, this.app); await frame(); progress(0.85, 'Dusting off one of everything'); this.kept = new Kept(scene, cols, this.app, this); await frame();
    progress(0.9, 'Remembering who came'); this.guests = await buildGuests(scene, frame);
    progress(0.95, 'Drawing the last map'); this.bakeMap(); this.built = true; progress(1, 'Ready');
  }
  // ---------- the map ----------
  bakeMap() {
    const day = this.mapDay = this.free;
    const N = 320, s = T.HALF * 2 / (N - 1), X0 = -T.HALF, H = this.H = new Float32Array(N * N), C = this.mapColors = new Uint8Array(N * N * 3); this.Hbox = { x0: X0, s, N, size: T.HALF * 2 }; this.mapColorsN = N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = X0 + i * s, z = X0 + j * s, h = T.height(x, z), k = j * N + i, land = smooth(-0.05, 0.08, h), g = T.groundColor(x, z, h), dc = Math.hypot(x - T.COURT.x, z - T.COURT.z), e = 1 - clamp(Math.hypot(x, z) / 560, 0, 1);
      const sea = day ? [0.3 + e * 0.16, 0.6 + e * 0.12, 0.74 + e * 0.06] : [0.62 + e * 0.2, 0.36 + e * 0.12, 0.4 - e * 0.02], c = [0, 1, 2].map(q => sea[q] + (g[q] - sea[q]) * land); if (dc < T.COURT.r + 5) { const v = Math.abs(dc - 31) < 1.2 || Math.abs(dc - 14) < 0.9 ? [0.72, 0.5, 0.16] : [0.62, 0.48, 0.46]; c[0] = v[0]; c[1] = v[1]; c[2] = v[2]; }
      H[k] = h; for (let q = 0; q < 3; q++) C[k * 3 + q] = Math.round(clamp(c[q], 0, 1) * 255);
    }
  }
  get seeBox() { return [-T.HALF, T.HALF * 2]; }     // (its own map of what has been seen: this age is small)
  get seeR() { return 120; }
  mapInfo() {
    const F = (id, name, x, z, icon, o = {}) => Object.assign({ id, name, x, z, icon }, o), I = T.ISLE;
    return { box: this.Hbox, H: this.H, colors: this.mapColors, colorsN: this.mapColorsN, half: T.HALF, water: T.waterAt, gloom: () => 0, rivers: [], roads: [], plants: null, houses: [], crowns: [{ big: true, list: this.tree.crown }],
      regions: [['door', T.DOOR.x, T.DOOR.z + 40], ['moss', I.moss.x, I.moss.z + 44], ['kite', I.kite.x, I.kite.z + 44], ['rain', I.rain.x, I.rain.z + 42], ['court', T.COURT.x, T.COURT.z + 54]].map(([id, x, z]) => ['e-' + id, x, z]),
      places: [F('tree', 'The Time Tree', T.TREE.x, T.TREE.z, 'tree', { always: true, sub: this.free ? 'It has begun again' : 'After the last year' }), F('portal', 'The Last Door', T.DOOR.x, T.DOOR.z, 'portal', { always: true, sub: 'Back to other ages' }), F('court', 'The Court of the Clock', T.COURT.x, T.COURT.z, this.free ? 'ruins' : 'boss', { sub: this.free ? 'It tells the time' : 'One minute to the end' }), ...(this.free ? [F('orin', 'A Chair in the Sun', -9.2, 291.6, 'inn', { always: true, sub: 'Orin is at home' })] : [])] };
  }
  async mapPlants() {}
  healStat() { if (this.free && this.morning) return this.morning.stat(); const E = this.app.prog.end || {}, n = MOMENTS.filter(id => E[id]).length; return { label: 'Moments let go', text: `${n} / 3`, carry: 'Pages still held', n: ['MCCXLIV', 'DCCC', 'CCCC', '0'][n] }; }
  fallNear() { return null; }
  // ---------- switching to this age ----------
  activate() {
    for (let i = 0; i < NCORR; i++) { U.uCorr.value[i].set(0, 0, 0, 0); U.uHeal.value[i].set(0, 0, 0, 0); } this.sync(); const on = this.free; this.wind = on ? 0.8 : 0;
    if (on !== !!this.mapDay) { this.bakeMap(); const J = this.app.journal; if (J && J.forget) J.forget('end'); } if (on && !this.morning) this.morning = new NextMorning(this.app, this); if (this.morning) this.morning.set(on); if (on && !this.app.prog.flags.nextMorning && this.app.travelling) this.app.sky.time = 4.05;
  }
  // everything as the save says
  sync() { const E = this.app.prog.end || {}; for (const id in this.pages) if (this.pages[id].state !== 'going') this.pages[id].set(!E[id] && !E.done); for (const id in this.moments) if (this.moments[id].state !== 'playing') this.moments[id].set(E[id] ? 'gone' : 'kept'); this.kept.sync(E); }
  corrAt() { return 0; } heal() {} applyHeal() {}
  // (a moment that has been let go is guarded no longer; once it is all over nothing here is)
  isHealed(id) { const E = this.app.prog.end || {}; return !!(E.done || E[id]); }
  // ---------- questions the game asks ----------
  // (the court's three steps and its floor count as ground, and the sea is one hand deep: everything that lies down
  // on the ground, from a ring of light to a drop of ink, lies on top of them)
  groundAt(x, z) { const C = T.COURT, d = Math.hypot(x - C.x, z - C.z), h = T.height(x, z); return d < C.r + (C.steps - 1) * 2.6 ? Math.max(h, C.y + C.step * (C.steps - Math.max(0, Math.ceil((d - C.r) / 2.6)))) : h; }
  waterAt(x, z) { return T.height(x, z) < 0 ? 0 : -1e9; }
  regionName(x, z) { return 'e-' + T.regionName(x, z); }
  regionTitle(id) { const k = String(id).replace(/^e-/, ''); return (this.free && T.MORNING_NAMES[k]) || T.REGION_NAMES[k] || ['', '']; }
  isSafe(x, z) { if (Math.hypot(x, z) > T.FAR) return false; const gy = T.height(x, z), L = this.cols.near(x, z, this._q || (this._q = [])); for (const c of L) if (!c.shelf && c.y1 > gy + 0.3 && c.y0 < gy + 2 && this.cols.over(c, x, z, 0.8)) return false; return true; }
  floorTop(x, z) { return Math.hypot(x - T.COURT.x, z - T.COURT.z) < T.COURT.r ? T.COURT_Y : Math.max(0, T.height(x, z)); }
  solidAt(x, y, z) { if (y < this.floorTop(x, z)) return true; const L = this.cols.near(x, z, this._s || (this._s = [])); for (const c of L) if (!c.noCam && !c.shelf && y > c.y0 && y < c.y1 && this.cols.over(c, x, z)) return true; return false; }
  camFloor(x, y, z) { return this.floorTop(x, z); }
  carryAt() { return null; }
  // nothing drifts here. A few motes of light stand in the air
  ambience(x, z, night) { return this.free ? this.morning.ambience(night) : { motes: 0.5, fireflies: 0, leaves: 0, petals: 0, gloom: 0, autumn: false, windX: 0, windZ: 0 }; }
  // the mirror is drawn just before the world is
  preRender(renderer, camera) { this.sea.render(renderer, this.scene, camera); }
  // every foot in the water leaves a ring
  step(key, x, y, z, k = 1) {
    let f = this.feet.get(key); if (!f) this.feet.set(key, f = { x, z, d: 0, up: false }); const wet = T.height(x, z) < 0.03, low = y < 0.08, dd = Math.hypot(x - f.x, z - f.z); f.x = x; f.z = z; if (!wet) { f.up = !low; return; }
    if (!low) { f.up = true; f.h = Math.max(f.h || 0, y); return; }
    if (f.up) { f.up = false; const a = clamp(0.4 + (f.h || 0) * 0.35, 0.4, 1.5) * k; f.h = 0; this.sea.ring(x, z, a); this.splash(x, z, 5 + a * 9, 1 + a * 1.6); this.app.bus.emit('wade', { x, z, k: a * 1.6 }); return; }
    if (dd > 3) return; f.d += dd; if (f.d > 0.78) { f.d = 0; this.sea.ring(x, z, 0.32 * k); this.splash(x, z, 2, 1); this.app.bus.emit('wade', { x, z, k: 0.6 * k }); }
  }
  splash(x, z, n, v) { const fx = this.app.fx; if (!fx) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.3 + Math.random() * 0.7); fx.one('splash', x + Math.cos(a) * 0.2, 0.05, z + Math.sin(a) * 0.2, Math.cos(a) * s * 0.7, 0.8 + Math.random() * v, Math.sin(a) * s * 0.7, { life: 0.45 + Math.random() * 0.3, scale: 0.7 }); } }
  update(dt, cam, focus) {
    this.t += dt; const app = this.app, P = app.player, sky = app.sky; U.uWind.value = this.wind;
    const M = this.free && this.morning; this.tree.update(dt, !M && (app.state === 'play' || app.state === 'cine') ? P.pos : null); if (M) M.update(dt, cam, focus); this.tree.light(sky); this.portal.update(dt, app.fx, Math.hypot(focus.x - this.portal.x, focus.z - this.portal.z) < 70);
    let gap = 1e9; for (const id in this.pages) { this.pages[id].update(dt, sky); gap = Math.min(gap, this.pages[id].gap(P.pos)); } this.gap = gap;
    this.step('me', P.pos.x, P.pos.y, P.pos.z, P.sprinting ? 1.25 : 1); if (app.combat) for (const e of app.combat.enemies) if (e.hp > 0 && !(e.K && e.K.floats)) this.step(e, e.pos.x, e.pos.y, e.pos.z, e.K && e.K.heavy ? 1.8 : 0.9); if (this.feet.size > 40) this.feet.clear();
    for (const id in this.moments) { const M = this.moments[id]; if (M.state === 'playing' || Math.hypot(focus.x - M.x, focus.z - M.z) < 130) M.update(dt, cam); } this.kept.update(dt, cam, focus);
  }
}
// which way the grass lies on the isle where the wind stopped (as W in end_scenes.js)
const GUST = (() => { const I = T.ISLE.kite, a = Math.atan2(T.DOOR.x - I.x, T.DOOR.z - I.z), c = Math.cos(a), s = Math.sin(a), W = [0.92, -0.39]; return Math.atan2(W[0] * c + W[1] * s, W[0] * s - W[1] * c); })();
// the ground of the isles: a round net for each, finer towards the shore, in the colours of end_terrain.js, with tufts of
// dry or fresh grass that no wind moves
function buildIsles(scene) {
  const list = [], out = {}; for (const I of T.ISLES) {
    const RN = I.id === 'tree' ? 34 : 42, AN = 96, P = [], C = [], Q = [], ro = I.r * 1.22 + I.shore + 3; P.push(I.x, T.height(I.x, I.z), I.z); C.push(...T.groundColor(I.x, I.z));
    for (let j = 1; j <= RN; j++) for (let i = 0; i < AN; i++) { const d = ro * Math.pow(j / RN, 0.8), a = i / AN * TAU, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, h = T.isleH(I, x, z); P.push(x, h, z); C.push(...T.groundColor(x, z, h)); }
    for (let i = 0; i < AN; i++) Q.push(0, 1 + (i + 1) % AN, 1 + i); for (let j = 0; j < RN - 1; j++) for (let i = 0; i < AN; i++) { const a = 1 + j * AN + i, b = 1 + j * AN + (i + 1) % AN; Q.push(a, b, a + AN, b, b + AN, a + AN); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('rock', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setIndex(Q); g.computeVertexNormals(); list.push(g.toNonIndexed());
  }
  const m = new THREE.Mesh(merge(list), worldMat({ vc: true, wrap: 0.6, terrain: true, bounce: 0.25 })); m.receiveShadow = true; m.castShadow = false; scene.add(m); out.ground = m;
  const R = rng(313), bl = [], GR = { dry: [['#c9964c', '#8a5a34'], 760], cobble: [['#9cc85a', '#4a7a36'], 1500], sky: [['#a4e05a', '#46963c'], 2600], root: [['#b8804a', '#6e4638'], 420] }, up = new V3(0, 1, 0);
  for (const I of T.ISLES) { const g = GR[I.look]; if (!g) continue; for (let k = 0; k < g[1]; k++) { const a = R() * TAU, d = Math.sqrt(R()) * I.r * 1.05, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, h = T.height(x, z); if (h < 0.3 || keepOff(I, x, z)) continue; const s = 0.7 + R() * 0.8, blown = I.id === 'kite'; for (let b = 0; b < 4; b++) { const q = (0.24 + R() * 0.26) * s; bl.push([x + (R() - 0.5) * 0.34, h - 0.03, z + (R() - 0.5) * 0.34, blown ? GUST + (R() - 0.5) * 0.7 : R() * TAU, blown ? q * 0.8 : q, 0.035 * s, blown ? q * (0.75 + R() * 0.4) : (R() - 0.5) * 0.24 * s, g[0]]); } } }
  const n = bl.length, P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9), A = new THREE.Color(), B = new THREE.Color();
  bl.forEach(([x, y, z, a, h, w, l, c], i) => { const cx = Math.cos(a), sz = Math.sin(a); P.set([x - cx * w, y, z - sz * w, x + cx * w, y, z + sz * w, x + sz * l, y + h, z - cx * l], i * 9); for (let q = 0; q < 3; q++) N.set([0, 1, 0], i * 9 + q * 3); A.set(c[0]); B.set(c[1]); C.set([B.r, B.g, B.b, B.r, B.g, B.b, A.r, A.g, A.b], i * 9); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const t = new THREE.Mesh(g, worldMat({ vc: true, wrap: 0.7, double: true, leaf: true })); t.receiveShadow = true; scene.add(t); out.tufts = t;
  return out;
}
// where no grass grows: under the Door, on the paths and squares of the moments
function keepOff(I, x, z) { const d = Math.hypot(x - I.x, z - I.z); return I.id === 'door' ? Math.hypot(x - T.DOOR.x, z - T.DOOR.z) < 9 : I.id === 'moss' ? d < 12.5 : I.id === 'kite' ? d < 3 : I.id === 'tree' ? Math.hypot(x - T.COURT.x, z - T.COURT.z) < T.COURT.r + 7 : false; }
function frame() { return new Promise(r => setTimeout(r, 0)); }
