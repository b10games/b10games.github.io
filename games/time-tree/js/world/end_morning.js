// The world after the last evening: the next morning, and every morning after that one. The sun goes round, the old
// leaves lie where they fell, and each day a few more new ones sit on the twigs of the Time Tree. The whale comes down
// again, the mill turns, the ship sails round the edge of the world once a day, and the clock in the court tells the
// time. In a chair that faces the sunrise sits somebody who has never been so busy in his life (game/next_morning.js),
// and what is left of his ink sits in front of him and draws (actors/blots.js).
import { THREE, GLSL_COMMON, worldMat, merge, tint, clamp, lerp, smooth, damp, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { leafGeo, leafMat, leafMesh } from './end_tree.js';
import { Steam } from './morning_things.js';
import { OrinAtHome } from '../game/next_morning.js';
import { Blots } from '../actors/blots.js';

const V = THREE.Vector3, PI = Math.PI, D2R = PI / 180, rand = (a, b) => a + Math.random() * (b - a);
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), quat = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

// ---------- the new leaves ----------
// (aS: [seed, how early it comes: 0 among the first .. 1 among the last]. They unfold when their day has come, and turn in the wind)
const NEW_VS = `attribute vec3 aC; attribute vec4 aS; uniform float uGrow; varying vec3 vC; varying vec3 vN; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  vec3 o = instanceMatrix[3].xyz; mat3 M = mat3(instanceMatrix); float k = smoothstep(aS.y, aS.y + 0.07, uGrow * 1.07) * (0.72 + 0.75 * uGrow), t = uTime * (1.2 + aS.x) + aS.x * 40. + o.x * 0.04, a = sin(t) * 0.36 * uWind, c = cos(a), s = sin(a);
  vec3 q = vec3(position.x * c - position.y * s, position.x * s + position.y * c, position.z), n = vec3(normal.x * c - normal.y * s, normal.x * s + normal.y * c, normal.z);
  o += vec3(sin(t * 0.7), 0.5 * sin(t * 0.9 + 2.), cos(t * 0.6)) * 0.4 * uWind; vec4 w = modelMatrix * vec4(o + M * q * k, 1.); vWP = w.xyz; vN = normalize(mat3(modelMatrix) * M * n); vC = aC; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GREENS = ['#a6e84c', '#84d63e', '#c8f46e', '#6ecb48', '#e2f796', '#96e67c', '#ffe08a'];
function newLeaves(scene, tree, cfg) {
  const R = rng(51), L = [], k = 0.7 + 0.5 * Math.min(1.4, cfg.trees || 1); tree.tips.forEach((p, i) => {
    // (one bough is always a little ahead of the others)
    const early = 0.5 + 0.5 * Math.sin(p.x * 0.031 + 1.1) * Math.cos(p.z * 0.027 - 0.4), n = R() < k - 0.5 ? 2 : 1;
    for (let j = 0; j < n; j++) L.push({ x: tree.x + p.x + (R() - 0.5) * 3.2, y: tree.gy + p.y + (R() - 0.4) * 2.4, z: tree.z + p.z + (R() - 0.5) * 3.2, s: 1.7 + R() * R() * 2.2, rx: (R() - 0.5) * 2.2, ry: R() * TAU, rz: (R() - 0.5) * 2.2, c: 0, seed: R(), delay: clamp(R() * 0.72 + (1 - early) * 0.28, 0, 1), floor: 0 });
  });
  const m = leafMat(); m.vertexShader = NEW_VS; m.uniforms.uSky = tree.mat.uniforms.uSky; const g = leafMesh(L, twigGeo(), m), C = g.geometry.attributes.aC, c = new THREE.Color(); for (let i = 0; i < L.length; i++) { c.set(GREENS[Math.floor(R() * (GREENS.length - (R() < 0.7 ? 1 : 0)))]); C.setXYZ(i, c.r, c.g, c.b); }
  g.visible = false; scene.add(g); return g;
}
// three leaves on one twig
function twigGeo() { const L = [[0, 0, 0, 0.1, 0, 0, 1], [0.34, -0.18, 0.12, 0.3, 0.9, -0.95, 0.82], [-0.32, -0.22, -0.1, -0.35, -0.8, 1.05, 0.76]].map(([x, y, z, rx, ry, rz, s]) => { const g = leafGeo(); g.scale(s, s, s); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); return g.index ? g.toNonIndexed() : g; }), n = L.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const g of L) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return G; }
// how much of the Tree is green on the n-th morning (0..1)
export const greenOn = (n) => { const q = n * n; return 1 - Math.exp(-q / (52 + 5 * n)); };

// how the far ones were turned when he stopped them (end_kept.js)
const WHALE = quat(-0.72, -0.9, 0.12), SHIP = quat(0.05, 0.9, 0.07).invert(), WINV = WHALE.clone().invert(), LEAP = 7.4;

// he has planted a spoon
function spoon(scene, E, p, a) {
  const L = [], add = (g, c, x, y, z, rz = 0) => { g.rotateZ(rz); g.translate(x, y, z); L.push(tint(g, c)); }, m = new THREE.SphereGeometry(0.17, 9, 4, 0, TAU, 0, PI / 2); m.scale(1, 0.42, 1); add(m, '#b98a5e', 0, -0.01, 0);
  add(new THREE.CylinderGeometry(0.011, 0.016, 0.36, 6), '#dfe5ee', 0, 0.2, 0); const b = new THREE.SphereGeometry(0.066, 10, 7); b.scale(0.82, 1.2, 0.3); add(b, '#eef2f8', 0, 0.44, 0.004); const g = new THREE.Mesh(merge(L), worldMat({ vc: true, wrap: 0.5, rim: 0.4 })); g.position.set(p.x, E.groundAt(p.x, p.z), p.z); g.rotation.set(0.07, a, 0.09, 'YXZ'); g.castShadow = true; scene.add(g); return g;
}

export class NextMorning {
  constructor(app, E) {
    this.app = app; this.E = E; this.on = false; this.t = 0; this.rim = E.tree.rim.material.color; this.rim0 = this.rim.clone(); this.rim1 = new THREE.Color('#ffd27a').multiplyScalar(0.85);
    this.leaves = newLeaves(E.scene, E.tree, app.cfg || {}); this.grow = this.leaves.material.uniforms.uGrow; this.steam = new Steam(E.kept.steam); const F = this.F = E.kept.far;
    this.at0 = ['whale', 'splash', 'ship', 'sails'].map(k => [F[k], F[k].position.clone()]); this.wh = { t: 99, next: 6 };
    this.orin = new OrinAtHome(app, E, this); this.blots = new Blots(app, E, this.orin);
    this.spoons = [[2.15, 1.7, 8], [2.6, 1.35, 20]].map(([x, z, n], i) => { const m = spoon(E.scene, E, this.orin.ch(x, 0, z), E.kept.sit.a + 0.4 - i * 0.9); m.userData.day = n; return m; }); this.tufts = E.isles.tufts && E.isles.tufts.material.color;
  }
  get S() { const p = this.app.prog; return p.end || (p.end = {}); }
  get days() { return this.S.days || 1; }
  // how it stands (every time somebody comes in here)
  set(on) {
    const tr = this.E.tree, fall = on ? 400 : 0; this.on = on; tr.let = false; tr.uFall.value = fall; tr.lowM.material.uniforms.uFall.value = fall;
    this.leaves.visible = on; this.grow.value = greenOn(this.days); this.rim.copy(on ? this.rim1 : this.rim0);
    if (!on) { const F = this.F; for (const [m, p] of this.at0) { m.position.copy(p); m.quaternion.identity(); m.scale.setScalar(1); m.visible = true; } F.comet.visible = true; F.comet.material.uniforms.uK.value = 1; F.lit.material.color.setScalar(1); this.E.court.time(11 + 59 / 60); }
    this.orin.set(on); this.blots.set(on); this.green();
  }
  // what has changed since yesterday
  green() { const k = this.on ? this.grow.value : 0; if (this.tufts) this.tufts.setRGB(lerp(1, 0.66, k), lerp(1, 1.42, k), lerp(1, 0.9, k)); for (const m of this.spoons) m.visible = this.on && this.days >= m.userData.day; }
  stat() { const K = this.S.kept || {}, n = Object.keys(K).filter(k => K[k]).length; return { label: 'Mornings since the last evening', text: String(this.days), carry: 'Kept things let go', n: n + ' / 12' }; }
  ambience(night) { return { motes: 0.55 - 0.3 * night, fireflies: 0, leaves: 0.1, petals: 0, gloom: 0, autumn: false, windX: 0.5, windZ: 0.7 }; }
  update(dt, cam, focus) {
    if (!this.on) return; const sky = this.app.sky, h = sky.hold ?? sky.time, S = this.app.prog.end; this.t += dt;
    const g0 = greenOn(this.days); if (Math.abs(g0 - this.grow.value) > 1e-4) { this.grow.value = damp(this.grow.value, g0, 0.9, dt); this.green(); } this.E.court.time(h); if (Math.hypot(focus.x - this.orin.sit.x, focus.z - this.orin.sit.z) < 60) this.steam.update(dt);
    this.far(dt, h, sky.night); this.orin.update(dt, focus); this.blots.update(dt, focus, S);
  }
  // the great ones, far out
  far(dt, h, night) {
    const F = this.F, t = this.t; F.sails.rotation.z = -t * 0.5; F.comet.visible = night > 0.2; F.comet.material.uniforms.uK.value = smooth(0.2, 0.8, night); F.lit.material.color.setScalar(0.24 + 0.86 * smooth(0.12, 0.6, night));
    // the ship: once round the edge of the world, every day
    const az = (203 - (h - 18) * 15) * D2R; F.ship.position.set(Math.sin(az) * 640, Math.sin(t * 0.7) * 0.5, -Math.cos(az) * 640); F.ship.quaternion.setFromEuler(_e.set(0.035 * Math.sin(t * 0.6), Math.atan2(-Math.cos(az), -Math.sin(az)), 0.05 * Math.sin(t * 0.83), 'YXZ')).multiply(SHIP);
    // the whale: up, over, and down again; and then somewhere else
    const W = this.wh, M = F.whale, B = F.splash; W.t += dt;
    if (W.t > W.next) { W.t = 0; W.next = rand(30, 75); const a = (104 + rand(-40, 26)) * D2R, d = rand(730, 860); W.x = Math.sin(a) * d; W.z = -Math.cos(a) * d; W.a = Math.atan2(Math.cos(a), Math.sin(a)) + (Math.random() < 0.5 ? PI : 0) + rand(-0.4, 0.4); W.up = rand(27, 38); this.app.bus.emit('whale', { x: W.x, z: W.z }); }
    const k = W.t / LEAP, s = k * 2 - 1; M.visible = k < 1 && W.x !== undefined; if (M.visible) { const go = s * 54; M.scale.setScalar(1.4); M.position.set(W.x + Math.sin(W.a) * go, lerp(-44, W.up, 1 - s * s), W.z + Math.cos(W.a) * go); M.quaternion.copy(quatOf(s * 1.05, W.a, s * 0.35)).multiply(WINV); }
    // (the water comes up twice: a little when he comes out, and a great deal when he goes in)
    const i = k > 0.72 ? 1 : 0, q = (k - (i ? 0.76 : 0.1)) * LEAP / (i ? 3.4 : 2.2); B.visible = q > 0 && q < 1 && W.x !== undefined; if (B.visible) { const go = (i ? 43 : -37); B.position.set(W.x + Math.sin(W.a) * go, -1, W.z + Math.cos(W.a) * go); const up = Math.sin(PI * Math.pow(q, 0.55)); B.scale.set((i ? 1 : 0.6) + q * 0.9, Math.max(0.01, up * (i ? 2.1 : 1.1)), (i ? 1 : 0.6) + q * 0.9); }
  }
}
const quatOf = (x, y, z) => _q.setFromEuler(_e.set(x, y, z, 'YXZ'));
