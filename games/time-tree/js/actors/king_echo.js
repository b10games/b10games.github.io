// The three great ones who guarded the ages: the stag, the storm bird and the machine. Each of them was the Dark King's
// once, and he has written down every hair and every feather. In the second part of the fight they climb out of his ink
// (Echoes). But they are free now, and alive, and when somebody whistles for them they come themselves (Friends).
// The same three bodies serve for both: a Guest wears either its own colours or ink.
import { THREE, U, GLSL_COMMON, clamp, lerp, damp, wrapAngle, smooth, TAU, rand } from '../core/engine.js';
import { StagModel } from './stag.js';
import { RocModel } from './roc_model.js';
import { AegisModel } from './aegis_model.js';
import { Nimbus } from './nimbus.js';
import { scriptSheet, inkOf, inkBurst, inkToGold, runRing, Script } from '../world/ink.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V(), _b = new V(), _c = new V();

// ---------- a body made of ink ----------
const IV = `varying vec3 vL; varying vec3 vN; varying vec3 vM; varying vec3 vWP;
void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
  vL = p.xyz; vM = n; vec4 w = modelMatrix * p; vWP = w.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`;
// uK: how much of it is there (it is written, and it comes apart); uHot: about to do something; uGold: turning into light
const IF = `uniform sampler2D tS; uniform float uK, uHot, uGold, uPaper, uS; varying vec3 vL; varying vec3 vN; varying vec3 vM; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  float n = tt_noise(vL.xy * 1.3 + vL.z * .9) * .62 + tt_noise(vL.yz * 3.1 + vL.x * 2.) * .38, g = 1.06 - uK * 1.12; if (n < g) discard;
  vec3 e = cameraPosition - vWP; float D = length(e), th = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if ((1. - smoothstep(2.4, 6.5, D)) * uSee * .94 > th) discard;
  vec3 v = e / D, N = normalize(vN); if (dot(N, v) < 0.) N = -N; float f = 1. - dot(N, v);
  // his handwriting runs over it, row by row, one this way and the next that way
  vec3 a = abs(normalize(vM)); vec2 q = a.y > max(a.x, a.z) ? vL.xz : a.x > a.z ? vL.zy : vL.xy; q *= uS; float r = floor(q.y), d = mod(r, 2.) * 2. - 1.;
  vec4 s = texture2D(tS, vec2((q.x + d * uTime * .8 + r * 5.3) / 16., (7. - mod(r, 7.) + clamp(fract(q.y), .03, .97)) / 8.));
  float ink = smoothstep(.32, .6, s.r); vec3 c = vec3(.012, .007, .035) + uFogCol * .05 * f + uSunCol * .035 * max(0., dot(N, uSunDir));
  vec3 gl = mix(mix(vec3(.46, .18, 1.25), vec3(1.5, .35, 1.15), uHot), vec3(1.9, 1.2, .4), uGold);
  c += gl * (ink * (.5 + uHot * .7) + s.g * .09 + pow(f, 2.6) * (.75 + uHot * .6)); c += gl * 2.6 * (1. - smoothstep(0., .09, n - g)) * step(uK, .995);
  // (or it is not ink at all, but a page with somebody on it)
  float sh = max(0., dot(N, uSunDir) * .6 + .4); vec3 pc = vec3(.93, .76, .55) * (.4 + uSunCol * .32 * sh); pc = mix(pc, vec3(.98, .5, .1) * (.42 + .5 * sh + .2 * max(0., vN.y)), uGold * .92); pc = mix(pc, mix(vec3(.09, .04, .2), vec3(1.9, 1.25, .42), uGold), ink * .9) + gl * (s.g * .05 + pow(f, 2.2) * (.3 + uGold * .22)) + vec3(1.2, .8, .4) * uHot * .5;
  pc += vec3(2.6, 1.6, .5) * (1. - smoothstep(0., .09, n - g)) * step(uK, .995); c = mix(c, pc, uPaper);
  gl_FragColor = vec4(tt_fog(c, vWP), 1.); }`;
export const inkMat = () => new THREE.ShaderMaterial({ vertexShader: IV, fragmentShader: IF, uniforms: Object.assign({}, U, { tS: { value: scriptSheet() }, uK: { value: 1 }, uHot: { value: 0 }, uGold: { value: 0 }, uPaper: { value: 0 }, uS: { value: 1.35 } }), side: THREE.DoubleSide, toneMapped: false });

// (light and flames have no body: in ink they are not there)
const NONE = new THREE.MeshBasicMaterial({ visible: false });

// ---------- one of the three ----------
const STAG = { speed: 0, gallop: 0, rear: 0, kneel: 0, neckPitch: 0, neckYaw: 0, neckRoll: 0, headPitch: 0, scrape: 0, flail: 0, lie: 0, tuck: 0 };
export const POSES = {
  stag: { stand: {}, scrape: { scrape: 1, neckPitch: 0.45, headPitch: 0.2 }, run: { speed: 21, gallop: 1, neckPitch: 0.32 }, leap: { speed: 14, gallop: 1, tuck: 1, neckPitch: -0.15 }, rear: { rear: 0.85, flail: 1, neckPitch: -0.3 }, bend: { neckPitch: 0.7, headPitch: 0.3 } },
  bird: { stand: { brow: -0.8, neckP: 0.15, headP: 0.2, crest: 0.8, mane: 0.7 }, fly: { spreadL: 1, spreadR: 1, air: 1, pitch: 0.12, flap: 0.75, rate: 4.2, fan: 0.6 }, glide: { spreadL: 1, spreadR: 1, liftL: 0.16, liftR: 0.16, air: 1, pitch: 0.1, flap: 0.08, rate: 3, fan: 0.7 }, dive: { spreadL: 0.55, spreadR: 0.55, sweepL: 0.9, sweepR: 0.9, air: 1, talon: 1, pitch: 0.95, flap: 0, jaw: 0.8, crest: 1 }, beat: { spreadL: 1, spreadR: 1, liftL: 0.3, liftR: 0.3, air: 1, talon: 0.6, pitch: -0.55, flap: 1.3, rate: 7.5, fan: 1, crest: 1, mane: 1, jaw: 0.7 }, loom: { spreadL: 1, spreadR: 1, liftL: 0.5, liftR: 0.5, pitch: -0.1, neckP: 0.35, headP: 0.4, brow: -1, crest: 1, mane: 1, flap: 0.12, rate: 2.5 } },
  machine: { stand: { shieldUp: 0, eye: 1 }, low: { shieldUp: 0, sweep: 1, lance: 0.6, lean: 0.12, eye: 2.4, glow: 1.6 }, guard: { shieldUp: 1, split: 0, lean: 0.05, eye: 1.4, glow: 1.3 }, fall: { shieldUp: 0, jet: 1, thrust: 1, lean: -0.1 }, lance: { shieldUp: 0, lance: 1, lean: 0.25, thrust: 1, eye: 2.5, glow: 2 } }
};
export class Guest {
  constructor(kind, m, scene) {
    this.kind = kind; this.m = m; this.root = m.root; this.root.rotation.order = 'YXZ'; scene.add(m.root); this.ink = inkMat(); this.eye = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d08cff').multiplyScalar(2.8), fog: false }); const M = m.mats, eyes = new Set([M.eye, M.iris, M.core, M.light].filter(Boolean));
    this.L = []; m.root.traverse(o => { if (o.isMesh && o.material) this.L.push([o, o.material, eyes.has(o.material)]); }); this.def = kind === 'stag' ? { ...STAG } : { ...m.a }; if (kind === 'bird') this.def.thorn = 0; this.w = { ...this.def }; this.use = null; this.as = ''; this.k = 1; this.kW = 1; this.hot = 0; this.pos = new V(); this.yaw = 0; this.rate = 7; this.root.visible = false; this.wear('friend');
  }
  // its own colours, or ink ('echo')
  wear(as) {
    this.k = this.kW = as === 'echo' ? 0 : 1; this.ink.uniforms.uGold.value = 0; if (this.as === as) return; this.as = as; for (const [o, mat, eye] of this.L) o.material = as === 'echo' ? (eye ? this.eye : mat.transparent && mat.blending === THREE.AdditiveBlending ? NONE : this.ink) : mat;
    const p = as === 'friend' ? 1 : 0; if (this.kind === 'machine') this.m.setCorrupt(1 - p); else this.m.setPure(p);
  }
  show(on) { this.root.visible = on; if (!on) this.use = null; return this; }
  at(x, y, z, yaw = this.yaw) { this.pos.set(x, y, z); this.yaw = yaw; this.root.position.copy(this.pos); this.root.rotation.y = yaw; return this; }
  pose(name, o, now) { Object.assign(this.w, this.def, POSES[this.kind][name], o); if (now) { Object.assign(this.m.a, this.w); if (this.m.cur) for (const k in STAG) this.m.cur[k] = this.w[k]; } return this; }
  // a likeness of it that stays as it is now (when it is needed twice: the ink, and the one who breaks it)
  statue() { const g = this.root.clone(true), m = inkMat(), swap = (o) => { if (o.material === this.ink) o.material = m; }; m.uniforms.uHot.value = 0.4; g.traverse(swap); this.root.parent.add(g); g.userData.ink = m; return g; }
  update(dt) { const a = this.m.a, w = this.w, r = this.rate; for (const k in w) if (typeof w[k] === 'number') a[k] = damp(a[k], w[k], r, dt); this.k = damp(this.k, this.kW, 5, dt); if (Math.abs(this.k - this.kW) < 0.01) this.k = this.kW; const u = this.ink.uniforms; u.uK.value = this.k; u.uHot.value = damp(u.uHot.value, this.hot, 6, dt); this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; this.m.update(dt); }
}
export async function buildGuests(scene, frame = async () => {}) { const G = {}; G.stag = new Guest('stag', new StagModel(3), scene); await frame(); G.bird = new Guest('bird', new RocModel(), scene); await frame(); G.machine = new Guest('machine', new AegisModel(), scene); await frame(); return G; }

// ---------- what he remembers ----------
export class Echoes {
  constructor(K) { this.K = K; this.G = K.era.guests; this.cur = null; this.looms = false; this.t = 0; }
  get busy() { return !!this.cur; }
  get list() { return Object.values(this.G); }
  start(kind) { const g = this.G[kind]; g.wear('echo'); g.use = 'echo'; g.root.visible = true; g.kW = 1; g.hot = 0; return g; }
  call(kind) { const K = this.K, order = [kind, 'stag', 'bird', 'machine'], k = order.find(q => this.G[q].use !== 'friend'); if (this.cur) this.end(); const g = this.start(k); this.cur = { kind: k, g, s: '', t: 0, n: 0, N: k === 'machine' ? 2 : K.hp < K.maxHp * 0.55 ? 3 : 2, side: Math.random() < 0.5 ? 1 : -1 }; this.to('rise'); this.K.app.bus.emit('kingEcho', { k, s: 'rise', p: g.pos }); }
  to(s) { const c = this.cur; c.s = s; c.t = 0; c.did = false; }
  end() { const c = this.cur; if (!c) return; this.cur = null; c.g.kW = 0; c.g.gone = 0.5; if (c.beam) { for (const b of c.beam) b.dispose(); c.beam = null; } if (c.pool) inkOf(this.K.app).drop(c.pool, 0.6); }
  stop() { this.end(); for (const g of this.list) if (g.use === 'echo') g.show(false); this.looms = false; if (this.statues) { for (const s of this.statues) s.removeFromParent(); this.statues = null; } }
  hide() { this.stop(); for (const g of this.list) g.show(false); }
  pool(x, z, r, o) { return inkOf(this.K.app).add(x, z, r, { grow: 0.4, life: Infinity, hot: 0.6, ...o }); }
  update(dt) {
    this.t += dt; const c = this.cur; if (c) { c.t += dt; this[c.kind](c, dt); }
    for (const g of this.list) { if (!g.root.visible) continue; if (g.gone > 0 && (g.gone -= dt) <= 0) { g.gone = 0; if (g.use === 'echo') g.show(false); continue; } if (g.use === 'echo') g.update(dt); }
  }
  // the stag: a line across the floor, and then it comes down it like a train
  stag(c, dt) {
    const K = this.K, g = c.g, P = K.app.player, C = K.C, gy = K.gy;
    if (c.s === 'rise') {
      if (!c.did) { c.did = true; let a = 0, x = 0, z = 0; for (let i = 0; i < 24; i++) { a = i ? a + (i % 2 ? 0.5 : -0.5) * i : (c.n ? g.yaw + PI + rand(-0.8, 0.8) : K.toP + PI + c.side * rand(0.5, 1.3)); x = P.pos.x + Math.sin(a) * 15; z = P.pos.z + Math.cos(a) * 15; if (Math.hypot(x - C.x, z - C.z) < 25) break; } g.at(x, gy - 6, z, Math.atan2(P.pos.x - x, P.pos.z - z)); g.pose('rear', { rear: 0.5 }, true); c.pool = this.pool(x, z, 3.2); K.app.bus.emit('kingEcho', { k: 'stag', s: 'up', p: g.pos }); }
      const T = c.n ? 0.55 : 0.8; g.pos.y = gy - 6 * Math.pow(1 - clamp(c.t / T, 0, 1), 2); if (c.t > T) this.to('aim');
    } else if (c.s === 'aim') {
      const T = c.n ? 0.8 : 1.05, k = c.t / T; g.pose('scrape'); g.hot = 1; if (k < 0.68) { const l = 0.25; g.yaw = Math.atan2(P.pos.x + P.vel.x * l - g.pos.x, P.pos.z + P.vel.z * l - g.pos.z); c.L = rimAt(C, g.pos, g.yaw, 28.5); } K.st1(7, g.pos.x, g.pos.z, g.yaw, c.L, 3.5, k); if (k >= 1) { this.to('run'); K.strips[7].visible = false; c.r = 0; c.hit = false; inkOf(K.app).drop(c.pool, 0.7); c.pool = null; K.app.bus.emit('kingEcho', { k: 'stag', s: 'run', p: g.pos }); }
    } else if (c.s === 'run') {
      g.pose('run'); g.rate = 14; const v = 31 * dt, sx = Math.sin(g.yaw), sz = Math.cos(g.yaw); g.pos.x += sx * v; g.pos.z += sz * v; const was = Math.floor(c.r / 3); c.r += v; if (Math.floor(c.r / 3) !== was) { inkOf(K.app).add(g.pos.x + rand(-1, 1), g.pos.z + rand(-1, 1), rand(0.5, 1), { life: 1.1, grow: 0.1 }); inkBurst(K.app.fx, g.pos.x, gy + 0.3, g.pos.z, 4, 5, { dull: true }); K.app.cam.shake(0.06); }
      const dx = P.pos.x - g.pos.x, dz = P.pos.z - g.pos.z, f = dx * sx + dz * sz, l = Math.abs(dx * sz - dz * sx); if (!c.hit && f > -2.4 && f < 3.4 && l < 1.75 && K.low < 3.2) c.hit = K.hurtHero('stag', { x: g.pos.x - sx * 2, y: gy, z: g.pos.z - sz * 2 }, 14, 0.4); if (c.r >= c.L - 1) { this.to('sink'); c.pool = this.pool(g.pos.x + sx * 2, g.pos.z + sz * 2, 3); }
    } else { g.pose('leap'); g.pos.x += Math.sin(g.yaw) * 14 * dt; g.pos.z += Math.cos(g.yaw) * 14 * dt; g.pos.y = gy - 26 * c.t * c.t; if (c.t > 0.5) { inkOf(K.app).drop(c.pool, 0.6); c.pool = null; inkBurst(K.app.fx, g.pos.x, gy + 0.4, g.pos.z, 20, 7); g.rate = 7; g.hot = 0; if (++c.n >= c.N) this.end(); else this.to('rise'); } }
  }
  // the bird: a ring that follows Sprig, stops, and is hit
  bird(c, dt) {
    const K = this.K, g = c.g, P = K.app.player, C = K.C, gy = K.gy, H = 21, bus = K.app.bus;
    if (c.s === 'rise') {
      const T = c.n ? 0.75 : 1.15, k = clamp(c.t / T, 0, 1); if (!c.did) { c.did = true; c.from = c.n ? new V(c.x, gy - 3, c.z) : K.chest(new V()); g.pose('fly', { rate: 8, flap: 1.2 }, true); bus.emit('kingEcho', { k: 'bird', s: 'up', p: c.from }); }
      const a = this.t * 1.5; _a.set(clamp(P.pos.x, C.x - 14, C.x + 14) + Math.sin(a) * 6, gy + H, clamp(P.pos.z, C.z - 14, C.z + 14) + Math.cos(a) * 6); g.pos.lerpVectors(c.from, _a, k * k * (3 - 2 * k)); g.root.scale.setScalar(lerp(c.n ? 0.8 : 0.15, 1, smooth(0, 0.7, k))); g.yaw = a + PI / 2; if (k >= 1) this.to('hunt');
    } else if (c.s === 'hunt') {
      const T = c.n ? 0.95 : 1.25, a = this.t * 1.5; g.root.scale.setScalar(1); g.pose('glide'); g.hot = 0.5; c.x = P.pos.x + P.vel.x * 0.15; c.z = P.pos.z + P.vel.z * 0.15; const q = Math.hypot(c.x - C.x, c.z - C.z); if (q > 28) { c.x = C.x + (c.x - C.x) / q * 28; c.z = C.z + (c.z - C.z) / q * 28; } _a.set(c.x + Math.sin(a) * 6, gy + H, c.z + Math.cos(a) * 6); g.pos.lerp(_a, 1 - Math.exp(-5 * dt)); g.yaw = a + PI / 2; K.mk(c.x, c.z, 4.4, c.t / T * 0.6, { fill: 0.35 }); if (c.t > T) { this.to('lock'); bus.emit('kingEcho', { k: 'bird', s: 'lock', p: g.pos }); }
    } else if (c.s === 'lock') { const T = 0.5; g.pose('dive'); g.hot = 1; g.rate = 12; _a.set(c.x - Math.sin(g.yaw) * 7, gy + H + 2, c.z - Math.cos(g.yaw) * 7); g.pos.lerp(_a, 1 - Math.exp(-7 * dt)); K.mk(c.x, c.z, 4.4, 0.6 + c.t / T * 0.4, { w: 0.6 }); if (c.t > T) { this.to('dive'); c.from.copy(g.pos); } }
    else if (c.s === 'dive') { const k = clamp(c.t / 0.3, 0, 1); _a.set(c.x, gy - 1, c.z); g.pos.lerpVectors(c.from, _a, k * k); g.yaw = Math.atan2(c.x - c.from.x, c.z - c.from.z) || g.yaw; K.mk(c.x, c.z, 4.4, 1, { w: 0.6 }); if (k >= 1) { this.to('land'); K.mark.visible = false; const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z); if (d < 4.4 && K.low < 2.6) K.hurtHero('bird', { x: c.x, y: gy, z: c.z }, 11, 0.45); K.app.cam.shake(0.35); inkBurst(K.app.fx, c.x, gy + 0.6, c.z, 34, 11); inkOf(K.app).add(c.x, c.z, 4.6, { grow: 0.12, life: 0.7, hot: 0.6, fade: 1 }); runRing(K.app, c.x, c.z, { R: 13, speed: 10.5, color: '#a066ff', h: 0.6, dmg: K.dmg('ring') }); bus.emit('kingEcho', { k: 'bird', s: 'land', p: new V(c.x, gy, c.z) }); } }
    else { g.pos.y -= dt * 20; g.hot = 0; g.rate = 7; if (c.t > (c.n + 1 >= c.N ? 0.4 : 0.8)) { if (++c.n >= c.N) this.end(); else this.to('rise'); } }
  }
  // the machine: a line of writing as long as the court, swung round knee-high
  machine(c, dt) {
    const K = this.K, g = c.g, P = K.app.player, C = K.C, gy = K.gy, bus = K.app.bus;
    if (c.s === 'rise') {
      if (!c.did) { c.did = true; const a = K.toP + (Math.random() < 0.5 ? 1 : -1) * rand(1.9, 2.7); c.x = C.x + Math.sin(a) * 25; c.z = C.z + Math.cos(a) * 25; if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 12) { c.x = 2 * C.x - c.x; c.z = 2 * C.z - c.z; } g.pose('stand', null, true); g.at(c.x, gy - 9, c.z, Math.atan2(P.pos.x - c.x, P.pos.z - c.z)); c.pool = this.pool(c.x, c.z, 4); bus.emit('kingEcho', { k: 'machine', s: 'up', p: g.pos }); }
      g.pos.y = gy - 9 * Math.pow(1 - clamp(c.t / 1, 0, 1), 2); g.yaw = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); if (c.t > 1.05) this.to('aim');
    } else if (c.s === 'aim') {
      const T = c.n ? 0.55 : 0.85; if (!c.did) { c.did = true; if (!c.n) { c.a0 = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); c.a = c.a0 - c.side * 1.12; } c.beam = c.beam || [0, 1].map(i => new Script(K.era.scene, { row: i ? 5 : 2, h: i ? 0.8 : 0.95, n: 6, glow: '#ff6be0', hot: 1, order: 6 })); bus.emit('kingEcho', { k: 'machine', s: 'aim', p: g.pos }); }
      g.pose('low'); g.hot = 1; g.yaw += wrapAngle(c.a - g.yaw) * (1 - Math.exp(-7 * dt)); this.beam(c, smooth(0, T, c.t) * 0.4, 0.35); if (c.t > T) { this.to('sweep'); bus.emit('kingEcho', { k: 'machine', s: 'beam', p: g.pos }); }
    } else if (c.s === 'sweep') {
      const T = c.n ? 1.75 : 2.35, k = clamp(c.t / T, 0, 1), dir = c.n % 2 ? -1 : 1, was = c.a; c.a = c.a0 + c.side * dir * lerp(-1.12, 1.12, k * k * (3 - 2 * k)); g.yaw = c.a; g.w.sweep = 1; this.beam(c, 1, 1); const pa = Math.atan2(P.pos.x - c.x, P.pos.z - c.z), d0 = wrapAngle(pa - was), d1 = wrapAngle(pa - c.a);
      if (d0 * d1 <= 0 && Math.abs(d0) < 0.6 && Math.abs(d1) < 0.6 && K.low < 1.0) { if (K.hurtHero('beam', { x: P.pos.x - Math.cos(c.a) * Math.sign(d0) * 2, y: gy, z: P.pos.z + Math.sin(c.a) * Math.sign(d0) * 2 }, 8, 0.3)) inkBurst(K.app.fx, P.pos.x, P.pos.y + 0.6, P.pos.z, 12, 5); }
      const r = rand(4, 40); _a.set(c.x + Math.sin(c.a) * r, gy + 0.4, c.z + Math.cos(c.a) * r); if (Math.hypot(_a.x - C.x, _a.z - C.z) < 30) K.app.fx.one('magic', _a.x, _a.y, _a.z, rand(-1, 1), rand(1, 3), rand(-1, 1), { col: [2.6, 0.6, 2], life: 0.5, scale: 0.8 });
      if (k >= 1) { if (++c.n >= c.N) { this.to('sink'); for (const b of c.beam) b.dispose(); c.beam = null; } else this.to('aim'); }
    } else { g.pose('stand'); g.hot = 0; g.pos.y = gy - 9 * Math.pow(c.t / 0.8, 2); if (c.t > 0.8) this.end(); }
  }
  beam(c, k, a) { const K = this.K, sx = Math.sin(c.a), sz = Math.cos(c.a), L = rimAt(K.C, _c.set(c.x, 0, c.z), c.a, 30) - 2.5; c.beam.forEach((b, i) => { b.lay((u, p, w) => { p.set(c.x + sx * (2.5 + u * L), K.gy + 0.62, c.z + sz * (2.5 + u * L)); if (i) w.set(-sz, 0, sx); }, k >= 1 ? 1 : Math.max(0.02, k * 2.5)); b.set({ a, off: this.t * -9 }); }); }
  // all three round Sprig at once, bending over him
  loom() {
    const K = this.K, P = K.app.player; this.end(); this.looms = true; this.lt = 0; const a = K.toP; for (const [k, da, d] of [['stag', 2.05, 6.4], ['bird', -2.15, 7.4], ['machine', PI * 0.98, 9.2]]) { const g = this.start(k), x = P.pos.x + Math.sin(a + da) * d, z = P.pos.z + Math.cos(a + da) * d; g.at(x, K.gy - 9, z, Math.atan2(P.pos.x - x, P.pos.z - z)); g.pose(k === 'stag' ? 'bend' : k === 'bird' ? 'loom' : 'guard', k === 'machine' ? { shieldUp: 0, lance: -0.6, lean: 0.2 } : null, true); g.root.scale.setScalar(1); g.hot = 0.5; this.pool(x, z, 3.4, { life: 6 }); }
  }
}
const rimAt = (C, p, yaw, R) => { const sx = Math.sin(yaw), sz = Math.cos(yaw), dx = p.x - C.x, dz = p.z - C.z, b = dx * sx + dz * sz, c = dx * dx + dz * dz - R * R; return Math.max(4, -b + Math.sqrt(Math.max(0, b * b - c))); };

// ---------- and who comes when you whistle ----------
export const FRIENDS = {
  stag: { name: 'Glimmerhorn', icon: 'stag', color: '#ffe28a' }, bird: { name: 'Halcyon', icon: 'bird', color: '#8fe0ff' }, machine: { name: 'AEGIS', icon: 'shield', color: '#5af0ff' }, dragon: { name: 'Nimbus', icon: 'dragon', color: '#ffc4e8' }
};
const WAIT = 13;
export class Friends {
  constructor(K) { this.K = K; this.G = K.era.guests; this.cur = null; this.i = 0; this.cd = 0; this.t = 0; }
  // Nimbus only comes if he is a friend already
  bring() { const K = this.K, F = K.app.prog.flags; if (F.nimbus && !this.nim) { this.nim = new Nimbus(K.app, K.era, { coat: K.app.prog.coat }); this.nim.friend = true; this.nim.m.root.visible = false; } this.has = !!F.nimbus; }
  get order() { return this.has && this.nim ? ['stag', 'dragon', 'bird', 'machine'] : ['stag', 'bird', 'machine']; }
  get next() { const L = this.order; for (let i = 0; i < L.length; i++) { const k = L[(this.i + i) % L.length]; if (k === 'dragon' || this.G[k].use !== 'echo') return k; } return null; }
  get ready() { const K = this.K, s = K.state; return K.awake && !!K.S.friends && !this.cur && this.cd <= 0 && K.app.state === 'play' && s !== 'film' && s !== 'over' && s !== 'rise' && s !== 'gather'; }
  call() {
    if (!this.ready) return false; const k = this.next; if (!k) return false; this.i = (this.order.indexOf(k) + 1) % this.order.length; this.cd = WAIT; const K = this.K, f = FRIENDS[k], P = K.app.player; this.cur = { k, t: 0, n: 0, hit: false, s: '' }; K.app.bus.emit('steedCall', {}); K.app.bus.emit('kingFriend', { k, s: 'call' });
    K.app.hud.toast(`<b>${f.name}!</b>`, f.color); if (k !== 'dragon') { const g = this.G[k]; g.wear('friend'); g.use = 'friend'; g.root.scale.setScalar(1); g.rate = 9; } return true;
  }
  stop() { this.cur = null; this.cd = Math.min(this.cd, 4); for (const k in this.G) if (this.G[k].use === 'friend') this.G[k].show(false); if (this.nim) this.nim.m.root.visible = false; if (this.domeL) { this.domeL.dead = true; this.domeL = null; } }
  done(g) { this.cur = null; if (g) g.show(false); }
  update(dt) {
    this.t += dt; if (this.cd > 0 && this.K.awake) this.cd -= dt; const c = this.cur; if (!c) return; c.t += dt; this[c.k](c, dt); if (this.cur && c.k !== 'dragon') this.G[c.k].update(dt);
  }
  // straight through the wall of writing, straight through him, and out the other side
  stag(c, dt) {
    const K = this.K, g = this.G.stag, app = K.app, V0 = 30; if (!c.s) { c.s = 'run'; c.yaw = K.toP + (Math.random() < 0.5 ? 1 : -1) * rand(1.35, 1.75); c.x0 = K.pos.x - Math.sin(c.yaw) * 36; c.z0 = K.pos.z - Math.cos(c.yaw) * 36; g.pose('run', null, true); g.show(true); g.use = 'friend'; }
    const r = c.t * V0, x = c.x0 + Math.sin(c.yaw) * r, z = c.z0 + Math.cos(c.yaw) * r, d = Math.hypot(x - K.C.x, z - K.C.z), hop = Math.exp(-Math.pow((d - 31) / 5, 2)) * 3.4; g.at(x, K.era.groundAt(x, z) + hop, z, c.yaw); g.pose(hop > 1 ? 'leap' : 'run'); g.root.rotation.x = 0;
    if (r < 36 && !c.hit) { c.yaw += wrapAngle(Math.atan2(K.pos.x - x, K.pos.z - z) - c.yaw) * (1 - Math.exp(-3 * dt)); c.x0 = x - Math.sin(c.yaw) * r; c.z0 = z - Math.cos(c.yaw) * r; }
    for (let i = 0; i < 2; i++) app.fx.one('gold', x + rand(-1, 1), g.pos.y + rand(0.2, 3), z + rand(-1, 1), 0, rand(0.4, 1.4), 0, { life: rand(0.6, 1.3) }); if ((c.n += dt) > 0.12) { c.n = 0; app.fx.burst('petal', x, g.pos.y + 1, z, 3, 3, { col: [1.4, 1.1, 0.5] }); if (d < 33) app.cam.shake(0.05); app.bus.emit('kingFriend', { k: 'stag', s: 'hoof', p: g.pos }); }
    if (!c.hit && Math.hypot(x - K.pos.x, z - K.pos.z) < 3) { c.hit = true; app.combat.sfx.flash(K.pos.x, K.gy + 3, K.pos.z, '#ffe28a', 7); app.fx.burst('gold', K.pos.x, K.gy + 2.5, K.pos.z, 30, 9); app.cam.shake(0.5); app.combat.hitstop = Math.max(app.combat.hitstop, 0.12); app.bus.emit('kingFriend', { k: 'stag', s: 'hit', p: K.pos }); K.friendHit(360, { stagger: 9999 }); }
    if (r > 92) { app.fx.burst('gold', x, g.pos.y + 2, z, 24, 5); this.done(g); }
  }
  // two beats of her wings, and there is not a word left on the floor
  bird(c, dt) {
    const K = this.K, g = this.G.bird, app = K.app, C = K.C; if (!c.s) { c.s = 'in'; const P = app.player.pos, cy = app.cam.yaw + PI, fx = Math.sin(cy), fz = Math.cos(cy), sd = Math.random() < 0.5 ? 1 : -1, at = (f, s, y) => new V(P.x + fx * f + fz * s * sd, K.gy + y, P.z + fz * f - fx * s * sd); g.show(true); g.use = 'friend'; g.pose('glide', null, true); c.p0 = at(-24, 62, 36); c.p1 = at(9.5, 9, 4.4); }
    const T = 1.2, D = 1.7; if (c.t < T) { const k = 1 - Math.pow(1 - c.t / T, 2); g.pos.lerpVectors(c.p0, c.p1, k); g.yaw = Math.atan2(K.pos.x - g.pos.x, K.pos.z - g.pos.z); g.pose(c.t > T - 0.45 ? 'beat' : 'glide'); }
    else if (c.t < T + D) { g.pose('beat'); g.pos.y = c.p1.y + Math.sin((c.t - T) * 5) * 0.8; g.yaw = Math.atan2(K.pos.x - g.pos.x, K.pos.z - g.pos.z); const w = c.t - T; if (Math.floor(w / 0.75) + 1 > c.n && c.n < 2) { c.n++; this.gust(g, c.n); } }
    else { g.pose('fly', { rate: 6, flap: 1 }); const k = c.t - T - D; g.pos.y += dt * (6 + k * 26); g.pos.x += Math.sin(g.yaw) * dt * k * 40; g.pos.z += Math.cos(g.yaw) * dt * k * 40; if (k > 1.7) this.done(g); }
  }
  gust(g, n) {
    const K = this.K, app = K.app, sx = Math.sin(g.yaw), sz = Math.cos(g.yaw); K.clearAttack(); app.bus.emit('kingFriend', { k: 'bird', s: 'gust', p: g.pos }); app.cam.shake(0.25); for (let i = 0; i < 70; i++) { const a = rand(-0.9, 0.9), r = rand(2, 26), x = g.pos.x + Math.sin(g.yaw + a) * r, z = g.pos.z + Math.cos(g.yaw + a) * r; app.fx.one(i % 5 ? 'mist' : 'gold', x, K.gy + rand(0.3, 3), z, Math.sin(g.yaw + a) * 26, rand(0, 3), Math.cos(g.yaw + a) * 26, { life: rand(0.4, 0.9), scale: i % 5 ? 0.5 : 1, a: 0.5 }); } for (const b of inkOf(app).L) inkOf(app).drop(b, 0.4, true); K.sheets.L.forEach(s => { if (s.mode === 'fall') s.v.set(sx * 16, rand(2, 6), sz * 16); });
    for (const e of app.combat.enemies.slice()) if (e.alive) { e.hit(120, new V(sx, 0, sz), { knock: 9, launch: 5, stagger: 200 }); } K.friendHit(110, { stagger: 110 }); if (K.hittable) { K.vel.x += sx * 12; K.vel.z += sz * 12; }
  }
  // down like a stone, and nothing gets past its shield
  machine(c, dt) {
    const K = this.K, g = this.G.machine, app = K.app, P = app.player, T = 0.75, D = 6; if (!c.s) { c.s = 'fall'; const a = app.cam.yaw + PI + (Math.random() < 0.5 ? 1 : -1) * 0.8; c.x = P.pos.x; c.z = P.pos.z; let x = c.x + Math.sin(a) * 6.6, z = c.z + Math.cos(a) * 6.6; const d = Math.hypot(x - K.C.x, z - K.C.z); if (d > 28) { x = c.x * 2 - x; z = c.z * 2 - z; } g.show(true); g.use = 'friend'; g.pose('fall', null, true); g.at(x, K.gy + 45, z, K.toP + PI); }
    if (c.t < T) { g.pos.y = K.gy + 45 * Math.pow(1 - c.t / T, 1.4); g.yaw = Math.atan2(K.pos.x - g.pos.x, K.pos.z - g.pos.z); }
    else if (c.t < T + D) {
      if (c.s === 'fall') { c.s = 'guard'; g.pos.y = K.gy; g.pose('guard'); app.cam.shake(0.45); app.combat.sfx.ring(g.pos.x, K.gy + 0.1, g.pos.z, { r: 8, color: '#5af0ff', life: 0.5 }); app.fx.ring('dust', g.pos.x, K.gy + 0.2, g.pos.z, 2, 24, 9, { vy: 0.8 }); const L = this.domeL = app.combat.sfx.dome(5.4, '#46d8ff'); L.m.position.set(c.x, K.gy - 0.2, c.z); L.m.scale.setScalar(0.1); app.bus.emit('kingFriend', { k: 'machine', s: 'land', p: g.pos }); for (const e of app.combat.near(c.x, c.z, 6)) if (e.kind !== 'boss') e.hit(90, null, { knock: 6, stagger: 100 }); }
      const u = c.t - T, k = Math.min(1, u * 3.5) * (1 - smooth(D - 0.4, D, u)); if (this.domeL) { this.domeL.m.scale.setScalar(Math.max(0.05, k)); this.domeL.mat.uniforms.t && (this.domeL.mat.uniforms.t.value += dt); } g.yaw = Math.atan2(K.pos.x - g.pos.x, K.pos.z - g.pos.z); if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 5.6) { P.iframes = Math.max(P.iframes, 0.15); P.slowT = 0; app.combat.heal(13 * dt, 'quiet'); if (Math.random() < dt * 9) app.fx.one('heal', P.pos.x + rand(-0.6, 0.6), P.pos.y + 0.2, P.pos.z + rand(-0.6, 0.6), 0, 1.4, 0, { life: 0.9 }); }
      for (const d of K.darts) if (d.state === 'fly' && Math.hypot(d.s.p.x - c.x, d.s.p.z - c.z) < 5.4) { d.state = 'back'; d.t = 0; app.bus.emit('kingReturn', { p: d.s.p.clone() }); }
    } else { if (this.domeL) { this.domeL.dead = true; this.domeL = null; } g.pose('fall'); const u = c.t - T - D; g.pos.y = K.gy + u * u * 38; if (u > 1.3) this.done(g); }
  }
  // a long breath of cloud, and he can hardly find his place on the page
  dragon(c, dt) {
    const K = this.K, n = this.nim, app = K.app, a = c.a ?? (c.a = app.cam.yaw + PI + (Math.random() < 0.5 ? 1 : -1) * 0.85), C = K.pos; if (!c.s) { c.s = 'in'; n.m.root.visible = true; const p = (r, h, d = 0) => new V(C.x + Math.sin(a + d) * r, K.gy + h, C.z + Math.cos(a + d) * r); const P0 = p(80, 40), P1 = p(38, 16), P2 = p(16, 6), P3 = p(11, 6.5); n.place(P0.x, P0.y, P0.z, a + PI); n.fly([P0, P1, P2, P3], { dur: 1.7, ease: 1.6, yaw: a + PI, state: 'help' }); n.voice('call'); }
    if (c.s === 'in' && !n.path) { c.s = 'blow'; c.b = 0; n.voice('roar'); app.bus.emit('kingFriend', { k: 'dragon', s: 'blow', p: n.pos }); n.brain = q => { n.yaw = Math.atan2(K.pos.x - n.pos.x, K.pos.z - n.pos.z); n.flightPose ? n.flightPose(q, { spd: 3, pit: 0, yawRate: 0, hover: 1, flare: 0, up: 0 }) : 0; n.k.jaw = 1; }; }
    if (c.s === 'blow') { c.b += dt; const m = n.m.mouth(_a), to = K.aimAt; for (let i = 0; i < 4; i++) { _b.subVectors(to, m).normalize().multiplyScalar(rand(20, 28)); app.fx.one(i % 3 ? 'mist' : 'gold', m.x, m.y, m.z, _b.x + rand(-3, 3), _b.y + rand(-2.4, 2.4), _b.z + rand(-3, 3), { life: rand(0.45, 0.8), scale: rand(0.3, 0.6), a: 0.6 }); } if (c.b > 0.25 + c.n * 0.3 && c.n < 5) { c.n++; K.friendHit(65, { stagger: 40 }); K.slowT = 4; } if (c.b > 1.9) { c.s = 'out'; n.brain = null; const P0 = n.pos.clone(), f = n.fwd, r = 1; n.fly([P0, new V(P0.x - f.z * 14 * r, P0.y + 6, P0.z + f.x * 14 * r), new V(P0.x - f.x * 20 - f.z * 40, P0.y + 22, P0.z - f.z * 20 + f.x * 40), new V(P0.x - f.x * 80, P0.y + 44, P0.z - f.z * 80)], { dur: 2.4, ease: 1 }); } }
    n.update(dt); if (c.s === 'out' && !n.path) { n.m.root.visible = false; this.cur = null; }
  }
}
