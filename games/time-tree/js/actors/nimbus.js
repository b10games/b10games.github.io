// Nimbus, the young cloud dragon, alive: this file moves the body from dragon_model.js. It stands, walks and
// sits down like an animal with a mind of its own (it looks at Sprig, yawns, shakes itself, sings, sleeps when
// it gets dark), sets its four feet on sloping ground, and flies by itself along curves: up from the ground, in
// from the sky, round and down to land. Riding it is in dragon.js, meeting it in game/nimbus_story.js; both use
// the same few words: pose targets (k), gestures, look, walkTo, fly and land.
import { THREE, clamp, lerp, damp, smooth, wrapAngle, rand, TAU, blobGeo, worldMat } from '../core/engine.js';
import { DragonModel, STAND } from './dragon_model.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _d = new V(), _o = new V();
export const NIMBUS = { name: 'Nimbus', title: 'The last cloud dragon', color: '#bfe8ff', walk: 3.4, trot: 7.5, run: 13, r: 1.7, body: STAND };
export const VOID = -300;                       // (ground lower than this is no ground at all)
const bump = (p) => Math.sin(clamp(p, 0, 1) * Math.PI), hold = (p, a = 0.2, b = 0.8) => smooth(0, a, p) * (1 - smooth(b, 1, p));
// how fast each part of the body follows what it should do (everything else: 5)
const RATE = { lie: 2.2, sit: 2.6, coil: 1.5, lid: 9, jaw: 11, ears: 7, h: 7, pitch: 4.2, roll: 4.6, flap: 5, rate: 4, air: 6, reach: 5, spreadL: 3.6, spreadR: 3.6, sweepL: 3, sweepR: 3, gx: 12, gy: 12, neckP: 3.6, neckY: 4.2, neckS: 3, headP: 5.5, headY: 5.5, tailC: 1.4, puff: 4, shine: 4, wind: 3, speed: 9, turn: 7, smile: 5, brow: 6 };

// ---------- small things it does now and then: [seconds, (targets, 0..1, dragon, quick extras) ] ----------
const GEST = {
  yawn: [2.6, (k, p) => { const e = hold(p, 0.4, 0.75); k.jaw = e * 1.15; k.lid = smooth(0.15, 0.45, p) * (1 - smooth(0.75, 0.95, p)); k.neckP -= e * 0.55; k.headP -= e * 0.4; k.ears = -e * 0.6; k.tailP += e * 0.8; }],
  shake: [1.6, (k, p, N, x) => { const e = hold(p, 0.15, 0.7), w = Math.sin(N.t * 27); k.puff = 1 + e * 0.22; k.lid = e; k.ears = -e; x.roll = w * 0.16 * e; x.headR = Math.sin(N.t * 27 + 0.9) * 0.5 * e; x.tailY = Math.sin(N.t * 27 - 1) * 1.5 * e; if (e > 0.5 && Math.random() < 0.5) N.puffAt(rand(-1.4, 1.4), 0.5); }],
  stretch: [3.0, (k, p) => { const e = hold(p, 0.3, 0.75); k.pitch += 0.4 * e; k.h -= 0.5 * e; k.spreadL = k.spreadR = 0.6 * e; k.liftL = k.liftR = 0.5 * e; k.tailP += 2.2 * e; k.neckP -= 0.8 * e; k.jaw = 0.35 * e; k.lid = 0.6 * e; }],
  sneeze: [2.0, (k, p, N) => { const a = hold(p, 0.35, 0.52), b = smooth(0.55, 0.6, p) * (1 - smooth(0.72, 0.95, p)); k.neckP += -0.75 * a + 0.8 * b; k.headP += -0.4 * a + 0.3 * b; k.jaw = 0.5 * a + 0.9 * b; k.lid = Math.max(a * 0.7, b); k.ears = -b; k.puff = 1 + a * 0.1; if (p > 0.56 && !N.g.did) { N.g.did = 1; N.sneeze(); } }],
  sing: [4.2, (k, p, N, x) => { const e = hold(p, 0.18, 0.8); k.neckP -= 0.6 * e; k.headP -= 0.42 * e; k.jaw = e * (0.35 + 0.25 * Math.sin(N.t * 5.2)); k.lid = 0.75 * e; k.smile = e; k.shine = Math.max(k.shine, e); k.ears = 0.5; x.headR = Math.sin(N.t * 1.7) * 0.12 * e; if (e > 0.6 && Math.random() < 0.18) N.note(); }],
  chirp: [0.9, (k, p) => { const e = bump(p); k.jaw = 0.5 * e; k.neckP -= 0.2 * e; k.ears = 1; k.shine = Math.max(k.shine, 0.6 * e); }],
  flutter: [1.5, (k, p) => { const e = hold(p, 0.2, 0.75); k.spreadL = k.spreadR = 0.85 * e; k.liftL = k.liftR = 0.55 * e; k.flap = 0.55 * e; k.rate = 13; k.neckP -= 0.3 * e; k.h += 0.12 * e; }],
  preen: [3.0, (k, p, N, x) => { const e = hold(p, 0.25, 0.8), s = N.side; k.neckY = 2.0 * s * e; k.headP += 0.5 * e; k.neckP += 0.35 * e; k.liftL += (s > 0 ? 0.3 : 0) * e; k.liftR += (s < 0 ? 0.3 : 0) * e; k.spreadL += (s > 0 ? 0.25 : 0) * e; k.spreadR += (s < 0 ? 0.25 : 0) * e; k.lid = 0.5 * e; x.jaw = Math.max(0, Math.sin(N.t * 16)) * 0.25 * e; }],
  tilt: [1.8, (k, p, N) => { const e = hold(p, 0.2, 0.75); k.headR = 0.5 * e * N.side; k.ears = 1; }],
  nod: [1.2, (k, p) => { k.headP += Math.sin(p * TAU * 2) * 0.35; k.ears = 0.8; k.smile = 1; }],
  sniff: [2.2, (k, p, N, x) => { const e = hold(p, 0.3, 0.8); k.neckS = 0.5; k.neckP += 0.95 * e; k.headP += 0.12 * e; k.ears = 0.6 * e; x.headP = Math.sin(N.t * 17) * 0.05 * e; }],
  nuzzle: [2.8, (k, p, N, x) => { const e = hold(p, 0.25, 0.8); k.neckS = 0.6; k.neckP += 1.0 * e; k.headP += 0.1 * e; k.lid = 0.85 * e; k.smile = 1; k.ears = 0.3; k.wag = 1.4; k.shine = Math.max(k.shine, e); x.headY = Math.sin(N.t * 4.4) * 0.14 * e; }],
  proud: [2.4, (k, p) => { const e = hold(p, 0.25, 0.75); k.spreadL = k.spreadR = e; k.liftL = k.liftR = 0.4 * e; k.neckP -= 0.45 * e; k.headP -= 0.1 * e; k.smile = e; k.ears = 0.8 * e; k.puff = 1 + 0.08 * e; }],
  hop: [0.8, (k, p, N, x) => { x.h = Math.sin(clamp((p - 0.2) / 0.6, 0, 1) * Math.PI) * 0.9; k.h -= p < 0.2 || p > 0.8 ? 0.4 : 0; k.spreadL = k.spreadR = 0.5; k.liftL = k.liftR = 0.5; k.ears = 1; }],
  start: [0.9, (k, p) => { const e = hold(p, 0.12, 0.6); k.h += 0.15 * e; k.neckP -= 0.7 * e; k.ears = 1; k.spreadL = k.spreadR = 0.35 * e; k.liftL = k.liftR = 0.5 * e; k.puff = 1 + 0.15 * e; }]
};
const VOICE = { yawn: 'yawn', sing: 'song', chirp: 'chirp', nuzzle: 'purr', sneeze: 'sniff', nod: 'coo', tilt: 'coo', start: 'huff', proud: 'coo' };
export const GESTURES = Object.keys(GEST);

// a ribbon of light that hangs in the air behind a wing tip and fades
class Ribbon {
  constructor(scene, color, n = 46) {
    this.n = n; this.P = []; for (let i = 0; i < n; i++) this.P.push({ p: new V(), k: 0 });
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); this.col = new Float32Array(n * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.m.frustumCulled = false; this.m.renderOrder = 7; this.m.visible = false; scene.add(this.m);
    this.c = new THREE.Color(color); this.t = 0; this.live = 0;
  }
  // p: where the tip is now; k: how bright (0 = nothing new)
  push(dt, p, k, w = 0.12) {
    this.live = Math.max(this.live - dt, k > 0.02 ? 1.2 : 0); if (this.live <= 0) { this.m.visible = false; this.on = false; return; }
    const P = this.P; if (!this.on) { for (const q of P) { q.p.copy(p); q.k = 0; } this.on = true; }
    this.t += dt; if (this.t > 0.012) { this.t = 0; const L = P.pop(); L.p.copy(p); L.k = k; P.unshift(L); } else { P[0].p.copy(p); P[0].k = k; }
    for (let i = 0; i < this.n; i++) {
      const q = P[i], u = i / (this.n - 1), f = q.k * (1 - u) * (1 - u) * (i ? 1 : 0.4), h = w * (1 - u * 0.7) * 0.5, o = i * 6;
      this.pos[o] = q.p.x; this.pos[o + 1] = q.p.y + h; this.pos[o + 2] = q.p.z; this.pos[o + 3] = q.p.x; this.pos[o + 4] = q.p.y - h; this.pos[o + 5] = q.p.z;
      for (let j = 0; j < 2; j++) { this.col[o + j * 3] = this.c.r * f; this.col[o + j * 3 + 1] = this.c.g * f; this.col[o + j * 3 + 2] = this.c.b * f; }
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; this.m.visible = true;
  }
}

// Balls of cloud: blown from its mouth, thrown up when it lands, left hanging where it sneezed. Each one swells up,
// drifts, slows down and melts away.
export class Puffs {
  constructor(scene, n = 72) {
    this.m = new THREE.InstancedMesh(blobGeo(1, 5, 3, 0.3, 0.92), worldMat({ color: '#ffffff', rim: 0.5, emissive: '#b8d4ee', ei: 0.34, wrap: 0.8, wind: false }), n); this.m.frustumCulled = false; this.m.castShadow = false; this.m.count = 0; this.m.visible = false; scene.add(this.m);
    this.n = n; this.L = []; this.o = new THREE.Object3D();
  }
  // o: {r0 (size at first), r1 (at its biggest), life, drag, up, vx, vy, vz}
  add(x, y, z, o) { if (this.L.length >= this.n) this.L.shift(); this.L.push({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, r0: o.r0 ?? 0.1, r1: o.r1 ?? 0.6, life: o.life ?? 0.9, drag: o.drag ?? 2.2, up: o.up || 0, t: 0, a: rand(0, TAU), b: rand(0, TAU), w: rand(-1.5, 1.5) }); }
  // a ring of cloud thrown outwards along the ground
  ring(x, y, z, r, n, v, size = 0.8) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.2, 0.2), k = rand(0.7, 1.2); this.add(x + Math.sin(a) * r, y + rand(0, 0.3), z + Math.cos(a) * r, { vx: Math.sin(a) * v * k, vz: Math.cos(a) * v * k, vy: rand(0.4, 1.6), r0: 0.2, r1: size * k, life: rand(0.7, 1.2), drag: 3 }); } }
  update(dt) {
    const L = this.L; if (!L.length) { if (this.m.visible) { this.m.visible = false; this.m.count = 0; } return; } let k = 0; const o = this.o;
    for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) >= L[i].life) L.splice(i, 1);
    for (const q of L) { const d = Math.exp(-q.drag * dt), u = q.t / q.life, s = (q.r0 + (q.r1 - q.r0) * (1 - Math.pow(1 - Math.min(1, u * 1.6), 2.4))) * (u > 0.55 ? 1 - Math.pow((u - 0.55) / 0.45, 1.6) : 1); q.vx *= d; q.vy = q.vy * d + q.up * dt; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.w * dt; o.position.set(q.x, q.y, q.z); o.rotation.set(q.a, q.b, 0); o.scale.setScalar(Math.max(0.001, s)); o.updateMatrix(); this.m.setMatrixAt(k++, o.matrix); }
    this.m.count = k; this.m.visible = k > 0; this.m.instanceMatrix.needsUpdate = true;
  }
}

export class Nimbus {
  constructor(app, era, o = {}) {
    this.app = app; this.era = era; this.m = new DragonModel({ coat: o.coat || 'dawn', baby: !!o.baby, old: !!o.old }); era.scene.add(this.m.root);
    this.pos = new V(); this.yaw = 0; this.vel = new V(); this.spd = 0; this.yawRate = 0; this.air = false; this.t = rand(0, 9);
    this.base = { ...this.m.a, shine: 0.1 }; this.k = { ...this.base }; this.s = { ...this.base }; this.x = {};
    this.g = null; this.gT = 4; this.idleT = 0; this.side = 1; this.look = null; this.lookK = 1; this.friend = false;
    this.state = 'idle'; this.path = null; this.walk = null; this.cyc = 1.5; this.gliding = false; this.mood = 'stand'; this.brain = null; this.steer = false;
    this._c = []; this._f = []; this.trails = [new Ribbon(era.scene, '#7fb4e0'), new Ribbon(era.scene, '#b48fc8')]; this.puffs = new Puffs(era.scene); this.skimT = 0; this.stepsWas = 0; this.beatsWas = 0; this.landT = 0; this.slope = 0; this.lean = 0;
  }
  // put it somewhere at once
  place(x, y, z, yaw = this.yaw) { this.pos.set(x, y, z); this.yaw = yaw; this.vel.set(0, 0, 0); this.spd = 0; this.path = null; this.walk = null; this.yawRate = 0; this.sync(); }
  sync() { const R = this.m.root; R.position.copy(this.pos); R.rotation.y = this.yaw; }
  get fwd() { return _o.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  // ground to stand on (tops of rocks, roofs and nests too); below VOID there is only sky
  floor(x, z, y = this.pos.y) { return this.app.player.groundHeight(x, z, y + 1.3); }
  // ---------- gestures, puffs of cloud, notes ----------
  gesture(id) { const G = GEST[id]; if (!G) return; this.g = { id, t: 0, dur: G[0], f: G[1] }; if (Math.random() < 0.5) this.side = -this.side; if (VOICE[id]) this.voice(VOICE[id]); }
  voice(id, o = {}) { this.app.bus.emit('dragonVoice', { id, at: this.pos, ...o }); }
  puffAt(side, up) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), z = rand(-1.6, 2.4); this.app.fx.one('mist', this.pos.x + c * side + s * z, this.pos.y + STAND + up, this.pos.z - s * side + c * z, c * side * 2, rand(0.4, 1.8), -s * side * 2, { life: 1.1, scale: 0.4 }); }
  sneeze() {
    const p = this.m.mouth(_a), f = this.m.lookDir(_b), fx = this.app.fx; this.voice('sneeze');
    for (let i = 0; i < 16; i++) this.puffs.add(p.x, p.y, p.z, { vx: f.x * rand(3, 15) + rand(-1.6, 1.6), vy: f.y * 8 + rand(-1, 1.6), vz: f.z * rand(3, 15) + rand(-1.6, 1.6), r0: 0.12, r1: rand(0.3, 0.85), life: rand(0.9, 1.9), drag: 2.6, up: 0.5 });
    for (let i = 0; i < 10; i++) fx.one('mist', p.x + f.x * i * 0.1, p.y, p.z + f.z * i * 0.1, f.x * rand(4, 15) + rand(-2, 2), f.y * 8 + rand(-1, 2), f.z * rand(4, 15) + rand(-2, 2), { life: rand(0.9, 1.8), scale: rand(0.35, 0.8) });
    fx.burst('star', p.x, p.y, p.z, 10, 4, { col: [1.4, 2.4, 3] });
  }
  note() { const p = this.m.mouth(_a); this.app.fx.one('magic', p.x, p.y + 0.2, p.z, rand(-0.8, 0.8), rand(1, 2), rand(-0.8, 0.8), { col: [1.4, 2.6, 3.2], life: 1.6, scale: 1.2 }); }
  // ---------- looking at something: the neck turns half the way, the head and eyes the rest ----------
  lookTo(k, p, w = 1) {
    if (!p || w <= 0.01) return; const h = _c.set(this.pos.x + Math.sin(this.yaw) * 3, this.pos.y + STAND + 1.6 - k.lie * 1.6, this.pos.z + Math.cos(this.yaw) * 3), dx = p.x - this.pos.x - Math.sin(this.yaw) * 1.4, dz = p.z - this.pos.z - Math.cos(this.yaw) * 1.4, d = Math.hypot(dx, dz) || 0.1;
    const y = clamp(wrapAngle(Math.atan2(dx, dz) - this.yaw), -2.1, 2.1), up = clamp(Math.atan2(p.y - h.y, Math.max(2.4, d)), -1.0, 0.9);
    k.neckY += y * 0.62 * w; k.headY += y * 0.3 * w; k.headP += -up * 0.55 * w; k.neckP += -up * (up < 0 ? 0.42 : 0.3) * w; k.gx += clamp(y * 0.5, -0.8, 0.8) * w; k.gy += clamp(-up * 0.6, -0.7, 0.7) * w;
  }
  // ---------- what the body does on the ground, by mood ----------
  groundPose(dt) {
    const k = this.k, S = this.base; Object.assign(k, S); const sp = this.spd, run = clamp((sp - 5) / 6, 0, 1);
    k.speed = sp; k.turn = clamp(this.yawRate, -1.6, 1.6); k.neckS = lerp(1, 0.55, run); k.neckP = run * 0.25; k.ears = lerp(0.25, -0.5, run); k.wind = clamp(sp / 26, 0, 0.6) + 0.06; k.tailP = run * 0.9; k.tailY = -this.yawRate * 0.5; k.roll = clamp(-this.yawRate * sp * 0.012, -0.22, 0.22); k.shine = this.friend ? 0.32 : 0.1; k.wag = 0.3 + (this.happy || 0);
    if (sp < 0.4) {
      if (this.mood === 'sit') { k.sit = 1; k.tailC = 0.9; k.neckS = 0.9; }
      else if (this.mood === 'lie') { k.lie = 1; k.tailC = 0.7; k.neckS = 0.7; k.neckP = -0.25; }
      else if (this.mood === 'sleep') { Object.assign(k, { lie: 1, coil: 1, neckS: 0.1, lid: 1, headP: 0.1, ears: -0.6, neckP: 0.35, shine: this.friend ? 0.15 : 0.04, bob: 1.6 }); }
    }
    k.pitch += this.slope; k.roll += this.lean; k.h += this.dip || 0;
  }
  // ---------- what the body does in the air ----------
  // spd: metres a second; pit: + climbing, - diving; yawRate: + to the left; hover, flare (about to land), up, sprint
  flightPose(dt, { spd = 20, pit = 0, yawRate = 0, hover = 0, flare = 0, up = 0, sprint = false, joy = 0 } = {}) {
    const k = this.k; Object.assign(k, this.base); const sp = clamp(spd / 30, 0, 1.4), dive = clamp(-pit * 1.5 - 0.3, 0, 1) * clamp(spd / 26, 0, 1), climb = clamp(pit * 1.6, 0, 1); let flap;
    if (dive > 0.2) { flap = 0; this.cyc = 0.4; this.gliding = true; }
    else if (hover > 0.4 || climb > 0.18 || up > 0 || sprint || flare > 0.1) { flap = 1; this.cyc = 0.9; this.gliding = false; }
    else { this.cyc -= dt; if (this.cyc <= 0) { this.gliding = !this.gliding; this.cyc = this.gliding ? rand(2.4, 4.6) : rand(1.7, 2.6); } flap = this.gliding ? 0.03 : 0.8; }
    if (up < 0 && flare < 0.1 && hover < 0.5) flap = Math.min(flap, 0.1);
    k.flap = flap; k.rate = flare > 0.1 ? 8.2 : hover > 0.4 ? 6.2 : sprint ? 8.6 : climb > 0.18 || up > 0 ? 7.4 : 5.6;
    k.air = 1; k.reach = flare; k.spreadL = k.spreadR = 1 - dive * 0.42; k.sweepL = k.sweepR = dive * 1.05 + (sprint ? 0.16 : 0);
    const li = 0.1 + (1 - flap) * 0.08 + flare * 0.16; k.liftL = li - clamp(yawRate * 0.1, -0.16, 0.16); k.liftR = li + clamp(yawRate * 0.1, -0.16, 0.16); k.curlL = k.curlR = 0.22 * (1 - dive); k.twistL = k.twistR = flare * 0.35;
    k.pitch = -pit * 0.86 - hover * 0.3 - flare * 0.42; k.roll = clamp(-yawRate * (0.22 + sp * 0.5), -1.05, 1.05); k.turn = clamp(yawRate, -1.3, 1.3); k.wind = clamp(spd / 26, 0.14, 1.3); k.bob = 0.5;
    k.neckS = lerp(0.75, 0.14, clamp(sp, 0, 1)); k.neckP = hover * 0.12; k.ears = -0.25 - sp * 0.5; k.tailY = -yawRate * 0.7; k.tailP = -hover * 1.1 - flare * 1.4; k.headR = -k.roll * 0.32; k.smile = Math.max(joy, dive * 0.9); k.jaw = Math.max(dive > 0.55 ? 0.4 : 0, joy * 0.3); k.shine = this.friend ? 0.4 + sp * 0.3 : 0.15;
  }
  // ---------- every frame: from what it should do to how it is ----------
  finish(dt) {
    this.t += dt; const k = this.k, s = this.s, a = this.m.a, x = this.x; for (const f in x) delete x[f];
    if (this.lookK > 0 && this.look && !(this.mood === 'sleep' && this.spd < 0.4 && !this.air)) { const p = this.look === 'hero' ? _d.copy(this.app.player.pos).setY(this.app.player.pos.y + 1.1) : this.look; this.lookTo(k, p, this.lookK * (this.air ? 0.35 : 1)); }
    const G = this.g; if (G) { G.t += dt; const p = G.t / G.dur; if (p >= 1) this.g = null; else G.f(k, p, this, x); }
    if (this.over) this.over(k, x, dt);
    for (const f in k) { if (f === 'side') { a.side = k.side; continue; } s[f] = damp(s[f], k[f], RATE[f] || 5, dt); a[f] = s[f] + (x[f] || 0); }
    a.speed = this.air ? 0 : this.spd; this.sync(); this.feet(dt); this.m.update(dt); this.sounds();
  }
  // its feet stand on the ground under each of them, and the body tips a little with a slope
  feet(dt) {
    const fy = this.m.fy; if (this.air) { for (let i = 0; i < 4; i++) fy[i] = damp(fy[i], 0, 6, dt); this.slope = damp(this.slope, 0, 5, dt); this.lean = damp(this.lean, 0, 5, dt); return; }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), F = [[0.58, 1.05], [-0.58, 1.05], [0.62, -0.95], [-0.62, -0.95]], h = [];
    for (let i = 0; i < 4; i++) { const [lx, lz] = F[i], g = this.floor(this.pos.x + c * lx + s * lz, this.pos.z - s * lx + c * lz); h.push(g < this.pos.y - 1.6 ? 0 : clamp(g - this.pos.y, -1, 1)); fy[i] = damp(fy[i], h[i], 14, dt); }
    this.slope = damp(this.slope, clamp(Math.atan2((h[2] + h[3] - h[0] - h[1]) / 2, 2.0), -0.5, 0.5) * 0.8, 5, dt); this.lean = damp(this.lean, clamp(Math.atan2((h[0] + h[2] - h[1] - h[3]) / 2, 1.2), -0.35, 0.35) * 0.5, 5, dt);
  }
  sounds() {
    const m = this.m, bus = this.app.bus, d = this.app.player.pos.distanceTo(this.pos); if (d > 90) { this.beatsWas = m.beats; this.stepsWas = m.steps; return; }
    if (m.beats !== this.beatsWas) { this.beatsWas = m.beats; bus.emit('dragonFlap', { k: this.s.flap, at: this.pos, air: this.air }); if (this.onBeat) this.onBeat(); const g = this.floor(this.pos.x, this.pos.z), h = this.pos.y - g; if (h < 6 && g > VOID) this.app.fx.ring('dust', this.pos.x, g + 0.15, this.pos.z, 2.2, 14, 6, { vy: 0.5 }); }
    if (m.steps !== this.stepsWas) { this.stepsWas = m.steps; if (!this.air && this.spd > 0.8) { bus.emit('dragonStep', { run: this.spd > 6.5, at: this.pos }); if (this.spd > 7 && m.lastFoot) { const f = m.footWorld(m.lastFoot, _a); this.app.fx.burst('dust', f.x, f.y + 0.1, f.z, 3, 1.6, { up: 0.4, scale: 0.7 }); } } }
  }
  // ribbons from the wing tips when it is fast or banks hard; clouds where it skims water or the sea of clouds
  effects(dt, k = null) {
    const v = this.vel.length(), q = k ?? (this.air ? clamp((v - 27) / 26, 0, 1) * 0.5 + clamp(Math.abs(this.yawRate) - 0.6, 0, 0.7) * 0.55 * clamp(v / 24, 0, 1) : 0);
    this.puffs.update(dt); for (let i = 0; i < 2; i++) this.trails[i].push(dt, this.m.tipWorld(i, _a), q);
    if (!this.air) return; this.skimT -= dt; if (this.skimT > 0 || v < 9) return; this.skimT = 0.045;
    const g = this.floor(this.pos.x, this.pos.z), w = Math.max(this.era.waterAt ? this.era.waterAt(this.pos.x, this.pos.z) : -1e9, g > VOID ? -1e9 : this.era.seaY ?? -1e9), over = Math.max(w, g), h = this.pos.y - over; if (h > 4.5 || over < VOID) return;
    const fx = this.app.fx, wet = w >= g && w > VOID, sea = g <= VOID, S = Math.sin(this.yaw), C = Math.cos(this.yaw), kind = sea ? 'mist' : wet ? 'splash' : 'dust';
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, r = rand(0.4, sea ? 6 : 2.4) * s; fx.one(kind, this.pos.x + C * r - S * 1.5, over + 0.15, this.pos.z - S * r - C * 1.5, C * s * 3 + this.vel.x * 0.25, wet || sea ? rand(1.5, 4.5) : 0.8, -S * s * 3 + this.vel.z * 0.25, sea ? { life: 1.6, scale: 0.7 } : {}); }
    if (h < 2.6 && (this.skimS = (this.skimS || 0) - 0.045) <= 0) { this.skimS = 0.3; this.app.bus.emit('dragonSkim', { wet, sea, at: this.pos }); }
  }
  // ---------- going somewhere on foot: true once it is there ----------
  walkTo(dt, x, z, speed = NIMBUS.walk, near = 0.8) {
    const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d < near) { this.move(dt, null, 0); return this.spd < 0.5; }
    this.move(dt, Math.atan2(dx, dz), Math.min(speed, 0.8 + d * 1.6)); return false;
  }
  // turning on the spot: true once it faces that way
  face(dt, yaw, tol = 0.08) { const d = wrapAngle(yaw - this.yaw); if (Math.abs(d) < tol) { this.move(dt, null, 0); return true; } this.move(dt, yaw, 0); return false; }
  // one step on the ground
  move(dt, wantYaw, want) {
    const sp = this.spd, turn = lerp(2.4, 1.7, clamp(sp / 12, 0, 1)); let tr = 0;
    if (wantYaw !== null) { const df = wrapAngle(wantYaw - this.yaw); tr = clamp(df * 3.2, -turn, turn); want *= lerp(1, 0.25, clamp((Math.abs(df) - 0.5) / 1.5, 0, 1)); }
    this.yawRate = damp(this.yawRate, tr, 7, dt); this.yaw = wrapAngle(this.yaw + this.yawRate * dt); this.spd = damp(sp, want, want > sp ? 2.6 : 4.5, dt); if (this.spd < 0.05) this.spd = 0;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ox = this.pos.x, oz = this.pos.z; let nx = ox + fx * this.spd * dt, nz = oz + fz * this.spd * dt;
    // (it does not walk up walls, nor off an edge unless it is ridden: then it flies)
    const here = this.floor(ox, oz), ah = this.floor(nx + fx * 1.9, nz + fz * 1.9, this.pos.y + 3); this.edge = ah < here - 3;
    if (this.spd > 0 && (ah - here > 2.2 || (this.edge && !this.steer))) { nx = ox; nz = oz; this.spd = Math.min(this.spd, 0.6); this.stuck = true; } else this.stuck = false;
    this.pos.x = nx; this.pos.z = nz; this.bodyOut(1.25); const g = this.floor(this.pos.x, this.pos.z), w = this.era.waterAt ? this.era.waterAt(this.pos.x, this.pos.z) : -1e9;
    if (g > VOID) this.pos.y = damp(this.pos.y, Math.max(g, w - 1.5), 16, dt); this.vel.set(fx * this.spd, 0, fz * this.spd); return g;
  }
  // out of trunks, rocks and walls (its chest and its hips)
  bodyOut(r = 1.25) {
    const E = this.era, y0 = this.pos.y + 0.9, y1 = this.pos.y + 3.4, S = Math.sin(this.yaw), C = Math.cos(this.yaw); let hit = 0;
    for (const off of [1.1, -0.9]) {
      const x = this.pos.x + S * off, z = this.pos.z + C * off;
      for (const c of E.cols.near(x, z, this._c)) { if (c.y1 < y0 + 0.3) continue; const d = E.cols.push(c, x, z, r, y0, y1); if (d) { this.pos.x += d[0]; this.pos.z += d[1]; hit += Math.hypot(d[0], d[1]); } }
      const F = E.flora.collidersNear(x, z, this._f); for (let q = 0; q < F.length; q += 5) { if (F[q + 3] < y0) continue; const dx = x - F[q], dz = z - F[q + 1], d = Math.hypot(dx, dz), m = F[q + 2] + r; if (d < m && d > 1e-4) { const t = (m - d) / d; this.pos.x += dx * t; this.pos.z += dz * t; hit += m - d; } }
    }
    return hit;
  }
  // ---------- a flat, empty place to stand on? and the best one near a point ----------
  flat(x, z, y) {
    const E = this.era; if (E.waterAt && E.waterAt(x, z) - y > 0.35) return false;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, g = this.floor(x + Math.cos(a) * 2.3, z + Math.sin(a) * 2.3, y + 0.6); if (Math.abs(g - y) > 1.25) return false; }
    for (const c of E.cols.near(x, z, this._c)) if (c.y1 > y + 0.7 && E.cols.push(c, x, z, 2.1, y + 0.7, y + 4)) return false;
    const F = E.flora.collidersNear(x, z, this._f); for (let q = 0; q < F.length; q += 5) if (F[q + 3] > y + 0.7 && Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 2.1) return false;
    return true;
  }
  spotNear(p, yaw = 0, rs = [6.5, 8.5, 11, 14, 5.2, 18]) {
    let best = null, bs = 1e9;
    for (const r of rs) for (let i = 0; i < 14; i++) {
      const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 14 * TAU, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = this.floor(x, z, p.y + 5); if (y < p.y - 7 || y > p.y + 6) continue;
      const s = Math.abs(y - p.y) * 1.3 + r * 0.55 + Math.abs(wrapAngle(a - yaw)) * 1.1; if (s >= bs || !this.flat(x, z, y)) continue; bs = s; best = { x, y, z };
    }
    return best;
  }
  // ---------- flying by itself along a curve through four points ----------
  // o: { yaw (which way it looks at the end), land, dur, onEnd, ease (1 = even speed, 2 = slows down at the end) }
  fly(P, o = {}) {
    let L = 0; const q = new V(), w = P[0].clone(); for (let i = 1; i <= 16; i++) { bez(P, i / 16, q); L += q.distanceTo(w); w.copy(q); }
    this.path = { P: P.map(p => p.clone()), t: 0, L, dur: o.dur || Math.max(1.4, L / (o.speed || 25) * (o.ease ?? 1.7) * 0.86), ease: o.ease ?? 1.7, ...o }; this.air = true; this.state = o.state || 'path'; this.walk = null; this.mood = 'stand'; this.g = null;
  }
  // from where it is (or out of the sky, when it is far away or `far` is set) down to a spot
  land(spot, o = {}) {
    const to = new V(spot.x, spot.y, spot.z), yaw = o.yaw ?? Math.atan2(to.x - (o.from || this.pos).x, to.z - (o.from || this.pos).z), from = o.from ? o.from.clone() : this.pos.clone(), f = new V(Math.sin(yaw), 0, Math.cos(yaw)), d = from.distanceTo(to), up = clamp(d * 0.2, 3, 14);
    const A = o.from ? from.clone().lerp(to, 0.42).setY(Math.max(from.y - 10, to.y + 14)) : from.clone().addScaledVector(this.fwd.clone(), clamp(d * 0.25, 2, 12)).setY(from.y + up + (this.air ? 0 : 4));
    this.fly([from, A, to.clone().addScaledVector(f, -clamp(d * 0.35, 5, 17)).setY(to.y + clamp(d * 0.14, 4, 10)), to], { ...o, yaw, land: true });
  }
  followPath(dt) {
    const H = this.path; H.t += dt; const k = clamp(H.t / H.dur, 0, 1), e = 1 - Math.pow(1 - k, H.ease), p0 = _a.copy(this.pos); bez(H.P, e, this.pos);
    const v = this.vel.subVectors(this.pos, p0).multiplyScalar(1 / Math.max(dt, 1e-3)), sp = v.length(), hz = Math.hypot(v.x, v.z), left = (1 - e) * H.L; this.spd = damp(this.spd, sp, 8, dt);
    const tan = bezD(H.P, Math.min(0.995, e), _b); let yaw = Math.hypot(tan.x, tan.z) > 0.2 ? Math.atan2(tan.x, tan.z) : this.yaw; if (H.yaw !== undefined && k > 0.72) yaw = yaw + wrapAngle(H.yaw - yaw) * smooth(0.72, 1, k);
    const dy = wrapAngle(yaw - this.yaw), was = this.yaw; this.yaw = wrapAngle(this.yaw + dy * (1 - Math.exp(-5 * dt))); this.yawRate = damp(this.yawRate, clamp(wrapAngle(this.yaw - was) / Math.max(dt, 1e-3), -1.6, 1.6), 6, dt);
    const flare = H.land ? smooth(15, 5, left) : 0, pit = clamp(Math.atan2(v.y, Math.max(4, hz)), -1, 1) * (1 - flare);
    this.flightPose(dt, { spd: sp, pit, yawRate: this.yawRate, hover: H.land ? 0 : smooth(9, 4, sp) * (k > 0.6 ? 1 : 0), flare, up: v.y > 3 ? 1 : 0, sprint: k < 0.25 && !H.calm });
    if (k >= 1) { this.path = null; if (H.land) this.touch(0.35); if (this.state === (H.state || 'path')) this.state = 'idle'; if (H.onEnd) H.onEnd(); return true; }
    return false;
  }
  // feet on the ground: it sinks at the knees, dust and little clouds puff out
  touch(hard = 0.3) {
    this.air = false; this.landT = 1; this.dip = -0.35 - hard * 0.55; const g = this.floor(this.pos.x, this.pos.z), fx = this.app.fx; if (g > VOID) this.pos.y = g; this.vel.y = 0;
    fx.ring('dust', this.pos.x, this.pos.y + 0.15, this.pos.z, 1.6, 20, 6 + hard * 5, { vy: 0.6 }); this.puffs.ring(this.pos.x, this.pos.y + 0.2, this.pos.z, 1.8, 11 + Math.round(hard * 9), 7 + hard * 7, 0.55 + hard * 0.5); this.app.bus.emit('dragonLand', { hard, at: this.pos });
  }
  // off the ground with a push of the legs and one great beat
  leap() { this.air = true; this.app.fx.ring('dust', this.pos.x, this.pos.y + 0.15, this.pos.z, 1.6, 22, 9, { vy: 0.8 }); this.puffs.ring(this.pos.x, this.pos.y + 0.2, this.pos.z, 1.6, 12, 8, 0.6); this.m.ph = Math.PI * 0.5; this.app.bus.emit('dragonLeap', { at: this.pos }); }
  // ---------- by itself: nothing to do ----------
  idle(dt) {
    const app = this.app, P = app.player, d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z), night = app.sky ? app.sky.night : 0; this.idleT += dt; this.happy = damp(this.happy || 0, d < 9 && this.friend ? 0.5 : 0, 2, dt);
    this.move(dt, null, 0);
    const near = d < 7.5 && Math.abs(P.pos.y - this.pos.y) < 4, was = this.mood; let mood = this.idleT > (night > 0.6 ? 16 : 75) ? 'sleep' : this.idleT > 32 ? 'lie' : this.idleT > 11 ? 'sit' : 'stand'; if (mood === 'sleep' && near && this.friend) mood = this.woke > 0 ? 'lie' : 'sleep';
    // (asleep, and its friend comes close: one eye opens, and it is happy)
    if (mood === 'sleep' && near && this.friend && !this.woke) { this.woke = 14; mood = 'lie'; this.gesture('chirp'); } if (this.woke) this.woke = near ? Math.max(this.woke - dt, 0.01) : 0; this.mood = mood;
    if (was === 'sleep' && mood !== 'sleep') this.gT = 1.5; this.look = mood === 'sleep' ? null : d < 26 ? 'hero' : this.gaze(dt); this.gT -= dt;
    if (this.gT <= 0 && !this.g && mood !== 'sleep' && this.landT <= 0) { this.gT = rand(5, 11); const L = mood === 'stand' ? ['shake', 'stretch', 'preen', 'tilt', 'flutter', 'sniff', 'chirp', 'sing'] : mood === 'sit' ? ['yawn', 'preen', 'tilt', 'sing', 'chirp', 'nod', 'sneeze'] : ['yawn', 'tilt', 'preen']; this.gesture(L[Math.floor(Math.random() * L.length)]); }
    if (mood === 'sleep' && (this.zT = (this.zT || 0) - dt) <= 0) { this.zT = 3.6; const h = this.m.headWorld(_a); app.fx.one('mist', h.x, h.y + 0.6, h.z, 0.2, 0.7, 0.1, { life: 2.2, scale: 0.16 }); this.voice('breath'); }
    this.groundPose(dt);
  }
  // something far away to look at when nobody is near
  gaze(dt) { this.gzT = (this.gzT || 0) - dt; if (this.gzT <= 0 || !this.gz) { this.gzT = rand(3, 7); const a = this.yaw + rand(-1.3, 1.3); this.gz = (this.gz || new V()).set(this.pos.x + Math.sin(a) * 30, this.pos.y + rand(2, 14), this.pos.z + Math.cos(a) * 30); } return this.gz; }
  update(dt) {
    this.dip = damp(this.dip || 0, 0, this.landT > 0.7 ? 1.5 : 5, dt); this.landT = Math.max(0, this.landT - dt * 1.6);
    if (this.path) this.followPath(dt); else if (this.brain) this.brain(dt); else this.idle(dt);
    this.finish(dt); this.effects(dt);
  }
}
export function bez(P, t, out) { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(P[0], u * u * u).addScaledVector(P[1], 3 * u * u * t).addScaledVector(P[2], 3 * u * t * t).addScaledVector(P[3], t * t * t); }
function bezD(P, t, out) { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(P[0], -3 * u * u).addScaledVector(P[1], 3 * u * u - 6 * u * t).addScaledVector(P[2], 6 * u * t - 3 * t * t).addScaledVector(P[3], 3 * t * t); }
