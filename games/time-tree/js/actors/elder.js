// Old Nimbus: the cloud dragon a thousand years on, in Year 1,024 (game/ribbon.js). The same body as young Nimbus
// (dragon_model.js), four times as big, silver with age, bearded with cloud, and grown over: moss, ferns and
// flowers on his back, and a blossom tree by his hips. He lies curled in a ring in the grass where his nest once
// was, mostly asleep; when Sprig comes he lifts his head as high as a tree. The same dragon in stone (`stone`) lies
// there if his kind died out, and in the city of Year 12,000, long after his time.
// Also here: his two youngest grandchildren, who sleep in the ring, climb him and slide off him.
import { THREE, clamp, damp, lerp, smooth, wrapAngle, rand, TAU, worldMat, blobGeo, merge, tint } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { Nimbus } from './nimbus.js';
import { Hatchling } from './hatchling.js';
import { STAND } from './dragon_model.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _d = new V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new V(), UP = new V(0, 1, 0), PI = Math.PI;
export const SIZE = 3.6;                        // times young Nimbus

export class Elder extends Nimbus {
  constructor(app, era, { stone = false, S = SIZE, side = 1 } = {}) {
    super(app, era, { coat: stone ? 'stone' : 'silver', old: true }); this.S = S; this.stone = stone; this.m.root.scale.setScalar(S); this.friend = true; this.base.shine = stone ? 0 : 0.35; this.base.bob = stone ? 0 : 2.4; this.side = side; this.awake = 0; this.wakeK = 0; this.bow = 0; this.bowK = 0; this.lidK = null; this.name = 'Old Nimbus';
    this.brain = dt => this.rest(dt); this.mood = 'sleep'; this.sayT = rand(8, 16); this.breathT = 2; this.near = 1e9;
    this.garden(stone);
  }
  // ---------- what grows on him ----------
  garden(stone) {
    const R = rng(77), G = this.gardenL = [], add = (kind, t, f, s, o = {}) => G.push({ kind, t, f, s, a: R() * TAU, sink: o.sink || 0, col: o.col });
    // (joints: 0 the tail's tip .. 10 hips, 11 middle, 12 chest, 13 the neck's root .. 19 the head)
    for (let i = 0; i < 74; i++) { const t = 3.4 + Math.pow(R(), 0.8) * 10.2, f = PI / 2 + (R() - 0.5) * 1.7; add('moss', t, f, (0.12 + R() * 0.17) * (t < 7 ? 0.6 : 1), { sink: 0.3, col: ['#6fae4e', '#86bd55', '#5a9a52', '#9ac45e'][i % 4] }); }
    for (let i = 0; i < 40; i++) { const t = 4 + Math.pow(R(), 0.8) * 9.4, f = PI / 2 + (R() - 0.5) * 1.5; add('flower', t, f, 0.075 + R() * 0.06, { col: ['#ffffff', '#ffd6ec', '#ffe58a', '#c9b8ff', '#ff9fc0'][i % 5] }); }
    for (let i = 0; i < 14; i++) add('fern', 5 + R() * 8, PI / 2 + (R() - 0.5) * 1.6, 0.16 + R() * 0.12, { col: ['#5fae58', '#7cc062'][i % 2] });
    const n = k => G.filter(q => q.kind === k).length, im = (g, m, c, sh) => { const o = new THREE.InstancedMesh(g, m, c); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; this.m.root.add(o); return o; };
    const moss = blobGeo(1, 9, 2, 0.3, 0.24, 1.9), petal = [];
    for (let i = 0; i < 5; i++) { const g = new THREE.SphereGeometry(0.5, 7, 5); g.scale(0.62, 0.2, 1); g.translate(0, 0, 0.55); g.rotateX(-0.3); g.rotateY(i / 5 * TAU); petal.push(tint(g, '#ffffff')); } petal.push(tint(new THREE.SphereGeometry(0.34, 8, 6).translate(0, 0.12, 0), '#ffb52e')); const stem = tint(new THREE.CylinderGeometry(0.07, 0.09, 1.3, 5).translate(0, -0.6, 0), '#5fae58');
    const leaf = []; for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(0.34, 1.5, 1, 4); g.translate(0, 0.75, 0); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setX(j, p.getX(j) * (1 - y * 0.6)); p.setZ(j, y * y * 0.5); } g.rotateX(0.35); g.rotateY(i / 7 * TAU); leaf.push(g); }
    this.gm = { moss: im(moss, worldMat({ color: '#ffffff', wrap: 0.75, rim: 0.7 }), n('moss'), true), flower: im(merge([...petal, stem].map(g => g.toNonIndexed ? g : g)), worldMat({ vc: true, wrap: 0.8, rim: 0.6 }), n('flower'), false), fern: im(merge(leaf), worldMat({ color: '#ffffff', double: true, wrap: 0.8, rim: 0.4 }), n('fern'), false) };
    for (const k in this.gm) { let i = 0; const c = new THREE.Color(); for (const q of G) if (q.kind === k) { q.i = i; this.gm[k].setColorAt(i++, c.set(stone && k === 'moss' ? '#64844f' : q.col)); } }
    if (stone) { const M = this.m.mats; for (const k of ['horn', 'claw', 'dark', 'eye', 'mark', 'spark']) if (M[k]) { M[k].color.set(k === 'horn' ? '#8f9184' : k === 'dark' ? '#474a43' : '#8a8c84'); if (M[k].emissive) M[k].emissive.set(0); } this.m.setWhiskers(false); }
    // (stone: only moss, no flowers but a few, and nothing by the hips)
    if (stone) { this.gm.fern.visible = true; this.gm.flower.count = Math.round(n('flower') * 0.3); }
    // a little blossom tree, rooted by his hips
    if (!stone) {
      const T = this.tree = new THREE.Group(), bark = worldMat({ color: '#8a6248', wrap: 0.6 }), bl = worldMat({ vc: true, wrap: 0.85, rim: 0.9 }), tr = new THREE.CylinderGeometry(0.05, 0.12, 1.1, 7); tr.translate(0, 0.45, 0); const br = new THREE.CylinderGeometry(0.03, 0.05, 0.5, 6); br.rotateZ(-0.8); br.translate(0.2, 0.85, 0);
      const crown = [[0, 1.35, 0, 0.5, '#ffc2dc'], [0.38, 1.12, 0.12, 0.34, '#ffd9ea'], [-0.34, 1.18, -0.1, 0.36, '#ffb0d2'], [0.06, 1.2, -0.36, 0.32, '#ffe2ef'], [-0.05, 1.18, 0.36, 0.33, '#ffcbe1']].map(([x, y, z, r, c], i) => tint(blobGeo(r, 31 + i, 2, 0.28, 0.85, 1.5).translate(x, y, z), c));
      const A = new THREE.Mesh(merge([tr, br].map(g => (g.deleteAttribute('uv'), g))), bark), B = new THREE.Mesh(merge(crown), bl); A.castShadow = B.castShadow = true; T.add(A, B); T.scale.setScalar(0.85); this.m.root.add(T);
    }
  }
  tend() {
    const m = this.m; for (const q of this.gardenL) { m.at(q.t, q.f, 0.98 - q.sink * 0.2, _a, _b); _q.setFromUnitVectors(UP, _b); _s.setScalar(q.s); if (q.kind === 'moss') _a.addScaledVector(_b, -q.s * 0.12); _m.compose(_a.addScaledVector(_b, q.kind === 'flower' ? q.s * 1.1 : 0), _q.multiply(_rq.setFromAxisAngle(UP, q.a)), _s); this.gm[q.kind].setMatrixAt(q.i, _m); }
    for (const k in this.gm) this.gm[k].instanceMatrix.needsUpdate = true;
    if (this.tree) { m.at(9.5, PI / 2 - 0.12, 0.92, this.tree.position, _b); this.tree.quaternion.setFromUnitVectors(UP, _b.lerp(UP, 0.6).normalize()); }
  }
  // ---------- a very big body ----------
  // (he never leaves his place: the ground under him is looked up once)
  floor() { return this.pos.y; }
  feet() { this.slope = 0; this.lean = 0; }
  sounds() {}
  effects(dt) { this.puffs.update(dt); }
  move() { this.spd = 0; this.yawRate = 0; return this.pos.y; }
  lookTo(k, p, w = 1) {
    if (!p || w <= 0.01) return; const S = this.S, C = Math.cos(this.yaw), N = Math.sin(this.yaw), hx = this.pos.x + N * 1.6 * S, hz = this.pos.z + C * 1.6 * S, dx = p.x - hx, dz = p.z - hz, d = Math.hypot(dx, dz) || 0.1, y = clamp(wrapAngle(Math.atan2(dx, dz) - this.yaw), -2.6, 2.6), hy = this.pos.y + lerp(2.3, 1.15, this.bowK) * S, up = clamp(Math.atan2(p.y - hy, Math.max(S * 1.6, d)), -1.1, 0.9);
    k.neckY += y * 0.72 * w; k.headY += y * 0.26 * w; k.headP += -up * 0.62 * w; k.neckP += -up * 0.3 * w; k.gx += clamp(y * 0.4, -0.8, 0.8) * w; k.gy += clamp(-up * 0.6, -0.7, 0.7) * w;
  }
  voice(id, o = {}) { this.app.bus.emit('dragonVoice', { id, at: this.pos, ...o, pitch: (o.pitch || 0) - 13, vol: (o.vol ?? 1) * 1.5, old: 1 }); }
  note() { const p = this.m.mouth(_a); for (let i = 0; i < 3; i++) this.app.fx.one('magic', p.x + rand(-1, 1), p.y + 0.5, p.z + rand(-1, 1), rand(-1, 1), rand(1, 2.4), rand(-1, 1), { col: [3, 2.4, 1.2], life: 2.2, scale: 2.4 }); }
  // lying in his ring: asleep (K 0) or with his head up (K 1)
  groundPose() {
    const k = this.k, K = this.wakeK, sd = this.side, B = this.bowK * K; Object.assign(k, this.base);
    k.lie = 1; k.side = sd; k.coil = lerp(0.8, 0.62, K); k.coilN = 1 - K; k.tailC = 0; k.tailY = lerp(-2.1, -3.0, K) * sd * -1; k.headY = lerp(-0.7, 0, K) * sd; k.headR = lerp(0.12, 0, K) * sd; k.neckS = lerp(0.12, 1.15, K); k.neckP = lerp(0.42, -0.95, K) + B * 0.95; k.headP = lerp(0.1, 0.35, K) - B * 0.55; k.neckY = lerp(0, -1.9, K) * sd; k.lid = this.lidK ?? lerp(1, 0.22, K); k.ears = lerp(-0.6, 0.2, K); k.wag = lerp(0.02, 0.2, K); k.shine = lerp(0.2, 0.5, K); k.smile = 0.5 * K; k.wind = 0.03;
  }
  rest(dt) {
    const P = this.app.player.pos, d = this.near = Math.hypot(P.x - this.pos.x, P.z - this.pos.z); if (this.stone) { this.wakeK = 0; this.groundPose(); return; }
    this.awake = Math.max(0, this.awake - dt); if (this.wakes && d < 34) this.awake = Math.max(this.awake, 3); this.wakeK = damp(this.wakeK, this.awake > 0 ? 1 : 0, this.awake > 0 ? 1.1 : 0.7, dt); this.bowK = damp(this.bowK, this.bow && this.wakeK > 0.7 ? 1 : 0, 1.5, dt); this.mood = this.wakeK > 0.5 ? 'lie' : 'sleep'; this.look = this.wakeK > 0.35 ? this.gazeAt || (d < 60 ? 'hero' : this.gaze(dt)) : null; this.lookK = smooth(0.35, 0.9, this.wakeK);
    this.gT -= dt; if (this.wakeK > 0.9 && !this.g && this.gT <= 0) { this.gT = rand(9, 18); this.gesture(['yawn', 'chirp', 'sing', 'tilt', 'nod'][Math.floor(Math.random() * 5)]); }
    // his breath comes out as small clouds that rise and drift off
    this.breathT -= dt; if (this.breathT <= 0 && d < 220) { this.breathT = this.wakeK > 0.5 ? 5.5 : 4.2; const p = this.m.mouth(_a), f = this.m.lookDir(_b); for (let i = 0; i < 5; i++) this.puffs.add(p.x + rand(-0.4, 0.4), p.y + rand(0, 0.4), p.z + rand(-0.4, 0.4), { vx: f.x * rand(1, 4) + rand(-0.4, 0.4), vy: rand(0.2, 1), vz: f.z * rand(1, 4) + rand(-0.4, 0.4), r0: 0.2, r1: rand(0.6, 1.5), life: rand(3, 5.5), drag: 1.2, up: rand(0.5, 1) }); if (d < 70) this.voice('breath', { vol: 0.8 }); }
    if (this.tree && d < 160 && Math.random() < dt * 1.6) { this.tree.getWorldPosition(_c); this.app.fx.one('petal', _c.x + rand(-1.5, 1.5), _c.y + 4, _c.z + rand(-1.5, 1.5), rand(-0.5, 0.5), -0.5, rand(-0.5, 0.5), { life: 5 }); }
    this.groundPose();
  }
  // still and far away: a frozen body costs nothing but its drawing
  update(dt) {
    if (this.stone) { if (!this.set) { this.set = true; for (let i = 0; i < 160; i++) { this.brain(0.1); this.finish(0.1); } this.tend(); } return; }
    this.farT = (this.farT || 0) + dt; if (this.near > 260 && this.farT < 0.2) { const P = this.app.player.pos; this.near = Math.hypot(P.x - this.pos.x, P.z - this.pos.z); return; }
    const t = Math.min(this.farT, 0.1); this.farT = 0; if (this.path) this.path = null; this.brain(t); this.finish(t * 0.62); this.effects(t); this.tend();
  }
  // straight to a pose (when a place is built, or before a film)
  settle(K = 0) { this.wakeK = K; this.awake = K ? 6 : 0; for (let i = 0; i < 90; i++) { this.rest(0.1); this.wakeK = K; this.bowK = this.bow; this.finish(0.12); } this.g = null; this.tend(); }
  // where his body is, for walking round him and climbing on him: [x, z, r, top] along the spine
  bulk() { const out = [], S = this.S, C = Math.cos(this.yaw), N = Math.sin(this.yaw), J = this.m.J, RX = [0.05, 0.075, 0.1, 0.13, 0.165, 0.205, 0.25, 0.31, 0.39, 0.5, 0.74, 0.72, 0.82, 0.62, 0.47]; for (let i = 1; i < 15; i++) { const p = J[i].p; out.push([this.pos.x + (C * p.x + N * p.z) * S, this.pos.z + (-N * p.x + C * p.z) * S, RX[i] * S * 0.92, this.pos.y + (p.y + RX[i] * 0.86) * S]); } return out; }
  neckBulk() { const out = [], S = this.S, C = Math.cos(this.yaw), N = Math.sin(this.yaw), J = this.m.J; for (const [i, r] of [[15, 0.42], [16, 0.38], [17, 0.36], [18, 0.38], [19, 0.46]]) { const p = J[i].p; out.push([this.pos.x + (C * p.x + N * p.z) * S, this.pos.z + (-N * p.x + C * p.z) * S, r * S, this.pos.y + (p.y + r * 0.8) * S]); } const h = this.m.headWorld(_a), d = this.m.lookDir(_b); out.push([h.x + d.x * 1.2, h.z + d.z * 1.2, 1.5, h.y + 1.1]); return out; }
  spineAt(t, out) { this.m.at(t, PI / 2, 1, out); return this.m.root.localToWorld(out); }
}
const _rq = new THREE.Quaternion();

// ---------- the grandchildren ----------
// They sleep by his nose, race round him, climb up his tail and sit on his back looking important, and run to meet
// anybody who comes. H: {elder, centre (V3, the middle of the ring), other}
export class Grandchild extends Hatchling {
  constructor(app, era, id, H) { super(app, era, id, 0.42); this.H = H; this.mode = 'nap'; this.T = rand(3, 7); this.friend = true; this.brain = dt => this.day(dt); this.F = null; }
  floor(x, z, y = this.pos.y) { return this.app.player.groundHeight(x, z, y + 0.9); }
  ringAt(a, r) { const c = this.H.centre; return [c.x + Math.sin(a) * r, c.z + Math.cos(a) * r]; }
  // running to a place, round the big one and never through him
  roundTo(dt, x, z, v, near = 0.7) {
    const c = this.H.centre, p = this.pos, a = Math.atan2(p.x - c.x, p.z - c.z), b = Math.atan2(x - c.x, z - c.z), rp = Math.hypot(p.x - c.x, p.z - c.z), d = wrapAngle(b - a), R = this.H.r + 3.4; let gx = x, gz = z; if (Math.abs(d) > 0.5) { const n = a + Math.sign(d) * 0.45; [gx, gz] = this.ringAt(n, Math.max(R, Math.min(rp, R + 5))); }
    const last = gx === x && gz === z, D = Math.hypot(gx - p.x, gz - p.z); if (last && D < near) { this.move(dt, null, 0); return this.spd < 0.5; } this.move(dt, Math.atan2(gx - p.x, gz - p.z), last ? Math.min(v, 0.8 + D * 2.2) : v); return false;
  }
  day(dt) {
    const P = this.app.player, H = this.H, p = this.pos, dP = Math.hypot(P.pos.x - p.x, P.pos.z - p.z), dc = Math.hypot(P.pos.x - H.centre.x, P.pos.z - H.centre.z), night = this.app.sky ? this.app.sky.night : 0; this.T -= dt; this.peepT -= dt; this.st = (this.st || 0) + dt; this.look = dP < 16 ? 'hero' : null; this.mood = 'stand';
    if (this.peepT <= 0 && dP < 60 && this.mode !== 'nap') { this.peepT = rand(3, 8); this.voice('chirp', { vol: 0.8 }); }
    if (this.air) { this.groundPose(dt); return; }
    const go = m => { this.mode = m; this.st = 0; this.goal = null; };
    // somebody is coming!
    if (dc < 40 && dc > 6 && P.ground && !this.greeted && this.mode !== 'greet' && !P.ride) { this.greeted = 40; go('greet'); this.voice('chirp'); }
    if (this.greeted) this.greeted = Math.max(0, this.greeted - (dc > 60 ? dt * 2 : dt * 0.4));
    switch (this.mode) {
      case 'nap': {
        this.move(dt, null, 0); this.mood = 'sleep'; if (this.T <= 0 && night < 0.6 && Math.hypot(P.pos.x - H.centre.x, P.pos.z - H.centre.z) < 120) { this.T = rand(8, 16); go('run'); this.gesture('stretch'); } break;
      }
      case 'run': {   // round the big one, one after the other
        if (!this.goal) this.goal = this.ringAt(Math.atan2(p.x - H.centre.x, p.z - H.centre.z) + (this.id === 'thunder' ? 1.1 : 1.4), H.r + rand(4, 8)); if (this.roundTo(dt, this.goal[0], this.goal[1], 6.4, 1.4) || this.st > 6) { this.goal = null; this.st = 0; if (Math.random() < 0.3) this.gesture('shake'); if (this.T <= 0) { this.T = rand(9, 18); go(night > 0.6 ? 'home' : Math.random() < 0.55 ? 'climb' : 'sit'); } } break;
      }
      case 'climb': {   // up on his back in two flutters, a look round, and down again
        const t = this.id === 'thunder' ? 11.6 : 8.2; H.elder.spineAt(t, _d); if (this.st < 0.1) { this.up = false; } if (!this.up) { const d = Math.hypot(_d.x - p.x, _d.z - p.z); if (d > 13) this.roundTo(dt, _d.x, _d.z, 6, 2); else { this.up = true; this.st = 0.1; this.flutterTo(_d.x, _d.z, { y: _d.y, h: 2.2, dur: 1.5 }); } if (this.st > 9) go('run'); } else { this.move(dt, null, 0); p.y = _d.y; p.x = _d.x; p.z = _d.z; this.mood = 'sit'; if (this.st > 2 && !this.g && Math.random() < dt * 0.3) this.gesture(Math.random() < 0.5 ? 'proud' : 'sing'); if (this.T <= 0 && this.st > 5) { const a = Math.atan2(_d.x - H.centre.x, _d.z - H.centre.z), g = this.ringAt(a + rand(-0.4, 0.4), H.r + 8); this.flutterTo(g[0], g[1], { h: 1, dur: 1.6 }); this.T = rand(8, 14); go('run'); } } break;
      }
      case 'sit': { this.move(dt, null, 0); this.mood = this.st > 1 ? 'sit' : 'stand'; if (this.st > 1.5 && !this.g && Math.random() < dt * 0.4) this.gesture(['yawn', 'preen', 'sneeze', 'tilt'][Math.floor(Math.random() * 4)]); if (this.T <= 0 || this.st > 12) { this.T = rand(8, 14); go('run'); } break; }
      case 'greet': { const a = Math.atan2(p.x - P.pos.x, p.z - P.pos.z) + (this.id === 'thunder' ? 0.7 : -0.7), gx = P.pos.x + Math.sin(a) * 2.6, gz = P.pos.z + Math.cos(a) * 2.6; if (this.roundTo(dt, gx, gz, 8, 0.9)) { this.mood = this.st > 4 ? 'sit' : 'stand'; const w = wrapAngle(Math.atan2(P.pos.x - p.x, P.pos.z - p.z) - this.yaw); this.yaw += w * (1 - Math.exp(-5 * dt)); if (!this.g && Math.random() < dt * 0.8) this.gesture(['chirp', 'tilt', 'nuzzle', 'nod'][Math.floor(Math.random() * 4)]); } if (this.st > 14 || dP > 50) { this.T = rand(6, 12); go('run'); } break; }
      case 'home': { const c = this.H.bed[this.id === 'thunder' ? 1 : 0]; if (this.st < 0.1 || !this.via) this.via = 1; if (Math.hypot(c.x - p.x, c.z - p.z) < 1.2) { this.T = 6; go('nap'); } else if (Math.hypot(c.x - p.x, c.z - p.z) < 16 || this.st > 6) { this.flutterTo(c.x, c.z, { y: c.y, h: 5, dur: 2 }); this.st = 0; } else this.roundTo(dt, c.x, c.z, 5, 1); break; }
    }
    this.groundPose(dt);
  }
}
