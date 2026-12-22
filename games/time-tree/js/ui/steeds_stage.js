// The Steeds page's stage: a small piece of the steed's own age, with the steed on it (and Sprig beside it, or on its
// back). It stands and looks about, or it shows what it can do: then the ground, the clouds or the lights rush by under
// it, though it never leaves the middle. A steed not found yet is only a dark shape. Drag to turn.
import { THREE, U, QUALITY, clamp, lerp, damp, dampAngle, wrapAngle, smooth, rand, TAU, worldMat, glowMat, blobGeo, merge, tint } from '../core/engine.js';
import { FX } from '../world/fx.js';
import { Colliders } from '../world/colliders.js';
import { Player } from '../actors/player.js';
import { StagModel } from '../actors/stag.js';
import { BoardModel, BOARD } from '../actors/board.js';
import { LarkModel } from '../actors/car.js';
import { Nimbus } from '../actors/nimbus.js';
import { newState } from '../game/state.js';
import { dressBean } from '../actors/armor_look.js';
import { worn } from '../game/armor.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _q = new THREE.Quaternion(), UP = new V(0, 1, 0), _o = new THREE.Object3D();
const GROUND = { forest: ['#5f9a4a', '#6fae52', '#4f8640'], sky: ['#74b85c', '#8acb6c', '#5fa34e'], city: ['#2c2f42', '#363a52', '#1e2030'] };
// how far away, how high the middle is, and how much further when it moves
const SEEN = { glimmerhorn: { d: 17, y: 3.5, go: 18 }, nimbus: { d: 15, y: 2.5, go: 21 }, sparrow: { d: 4.6, y: 0.95, go: 6.6 }, lark: { d: 9.2, y: 1.15, go: 11.5 } };
const N = 34;

function makeBus() { const L = {}; return { on(e, f) { (L[e] = L[e] || []).push(f); }, off() {}, emit(e, d) { for (const f of L[e] || []) f(d); } }; }

export class SteedStage {
  constructor(app) { this.app = app; this.yaw = 0.75; this.spin = 0; this.what = null; this.k = 0; this.t = 0; this.grounds = {}; this.own = true; }
  attach(canvas) {
    if (this.canvas === canvas && this.r) return; this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x000000, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const scene = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 260);
    scene.add(new THREE.HemisphereLight('#d6e8ff', '#6a6a5a', 1.45)); const key = new THREE.DirectionalLight('#fff0d0', 2.3); key.position.set(-5, 8, 6); scene.add(key); const rim = new THREE.DirectionalLight('#9fd8ff', 1.2); rim.position.set(6, 4, -6); scene.add(rim);
    this.lawn = new THREE.Mesh(new THREE.CircleGeometry(22, 64), new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false })); this.lawn.rotation.x = -Math.PI / 2; this.lawn.position.y = -0.01; scene.add(this.lawn);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: blobTex(), color: '#0a1020', opacity: 0.42 })); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.01; scene.add(this.blob);
    const none = (x, z, out = []) => { out.length = 0; return out; };
    const A = this.A = { scene, bus: makeBus(), state: 'play', t: 0, settings: {}, layer: null, camera: this.cam, god: true, hud: { toast() {}, item() {} }, sky: { night: 0 }, prog: newState(),
      input: { held: () => false, pressed: () => false, released: () => false, mb: [], mhit: [], mup: [], look: () => [0, 0] },
      era: { id: 'forest', scene, cols: new Colliders(), flora: { collidersNear: none }, groundAt: () => (this.high0 ? -9000 : 0), waterAt: () => -1e9, seaY: -1e9, isSafe: () => true, isHealed: () => true, spawn: { x: 0, z: 0, a: 0 }, T: { HALF: 1e4, height: () => 0 } },
      cam: { cam: this.cam, forward2: v => v.set(0, 0, 1), right2: v => v.set(-1, 0, 0), shake() {}, snap() {}, update() {} } };
    A.fx = new FX(scene, QUALITY.medium); A.fx.eraNow = 'forest'; A.player = new Player(A);
    // what goes by: tufts and flowers, balls of cloud, lamps
    this.by = {}; const im = (g, m) => { const o = new THREE.InstancedMesh(g, m, N); o.frustumCulled = false; o.visible = false; scene.add(o); return o; };
    { const g = []; for (let i = 0; i < 5; i++) { const c = new THREE.ConeGeometry(0.09, 0.75, 4); c.translate(0, 0.36, 0); c.rotateZ((i - 2) * 0.22); c.rotateY(i * 1.3); g.push(tint(c.toNonIndexed(), i % 2 ? '#7ec25a' : '#5fa648')); } const f = blobGeo(0.16, 3, 1, 0.1); f.translate(0.12, 0.8, 0); g.push(tint(f, '#ffd6f0')); this.by.forest = im(merge(g), worldMat({ vc: true, wrap: 0.6 })); }
    { const g = []; for (let i = 0; i < 6; i++) { const r = [0.8, 0.62, 0.55, 0.5, 0.4, 0.36][i], b = blobGeo(r, 11 + i, 3, 0.16, 0.9); b.translate([0, 0.85, -0.85, 0.25, 1.4, -1.4][i], [0.1, -0.05, 0, 0.42, -0.1, -0.12][i], [0, 0.2, -0.15, -0.25, -0.1, 0.1][i]); g.push(tint(b, '#ffffff')); } this.by.sky = im(merge(g), worldMat({ vc: true, wrap: 0.9, rim: 0.35, emissive: '#a9c4ee', ei: 0.3 })); }
    { const g = [tint(new THREE.BoxGeometry(0.16, 0.05, 3.4).toNonIndexed(), '#ffffff')]; this.by.city = im(merge(g), glowMat('#7ff4ff', { k: 1.3 })); }
    this.go = []; for (let i = 0; i < N; i++) this.go.push({ x: 0, y: 0, z: lerp(-60, 60, i / N), s: 1, a: rand(0, TAU) });
    let down = null; canvas.onpointerdown = e => { down = { x: e.clientX, yaw: this.yaw }; canvas.setPointerCapture(e.pointerId); this.spin = 0; this.turnTo = null; }; canvas.onpointermove = e => { if (down) this.yaw = down.yaw + (e.clientX - down.x) * 0.01; }; canvas.onpointerup = canvas.onpointercancel = () => { down = null; this.spin = 3; };
    this.M = {};
  }
  dress(S) { if (this.A) dressBean(this.A.player.rig, worn(S)); }
  ground(era) {
    let t = this.grounds[era];
    if (!t) {
      const [a, b, c] = GROUND[era], cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 512, 512);
      if (era === 'city') { x.strokeStyle = 'rgba(120, 230, 255, .32)'; x.lineWidth = 1.5; for (let i = 0; i <= 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } }
      else for (let i = 0; i < 3400; i++) { x.fillStyle = i % 2 ? b : c; x.globalAlpha = 0.8; x.fillRect((i * 97.3) % 512, (i * 57.7 + i * i * 0.13) % 512, 2, 5); }
      t = this.grounds[era] = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
      if (!this.fade) { const m = document.createElement('canvas'); m.width = m.height = 256; const y = m.getContext('2d'), g = y.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#fff'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(0, 0, 256, 256); this.fade = new THREE.CanvasTexture(m); }
    }
    this.lawn.material.map = t; this.lawn.material.alphaMap = this.fade; this.lawn.material.needsUpdate = true; this.map = t;
  }
  // ---------- which steed ----------
  model(id) {
    if (this.M[id]) return this.M[id]; const A = this.A; let m;
    if (id === 'glimmerhorn') { const s = new StagModel(3); s.setPure(1); m = { root: s.root, s }; }
    else if (id === 'sparrow') { const s = new BoardModel(); m = { root: s.root, s }; if (s.pool) this.scene.add(s.pool); }
    else if (id === 'lark') { const s = new LarkModel(); m = { root: s.root, s }; }
    else { const n = new Nimbus(A, A.era, { coat: 'dawn' }); n.friend = true; n.place(0, 0, 0, 0); m = { root: n.m.root, n }; }
    if (!m.root.parent) this.scene.add(m.root); return this.M[id] = m;
  }
  show(id, era, own, coat) {
    if (!this.A) return; this.id = id; this.own = own; this.era = era; this.ground(era); for (const k in this.M) this.M[k].root.visible = false;
    const m = this.model(id); m.root.visible = true; if (coat && m.n) this.coat(coat); if (m.n && this.app.prog.flags.redTied && !m.n.m.rib) m.n.m.ribbon('#e23c2c'); this.A.player.rig.root.visible = this.A.player.rig.tailMesh.visible = own; for (const k in this.by) this.by[k].visible = false; const pool = this.M.sparrow && this.M.sparrow.s.pool; if (pool) pool.visible = id === 'sparrow' && own; this.what = null; this.k = 0; this.t = 0; this.far = SEEN[id].d; this.reset();
  }
  coat(id) { const m = this.M.nimbus; if (m && m.coatId !== id) { m.coatId = id; m.n.m.coat(id); } }
  play(what) { this.what = what; this.t = 0; this.turnTo = what === 'rest' ? 0.7 : 1.05; this.reset(); }   // (seen from the front and the side)
  rest() { this.what = null; }
  reset() {
    const A = this.A, P = A.player; if (!P) return; A.fx.flush(); this.did = -1; this.high0 = this.id === 'nimbus' && !!this.what && this.what !== 'rest';   // (high up there is no ground to stir up dust from)
    P.forceMode = null; P.rideAnim = null; P.tiltX = P.tiltZ = 0; P.boardK = 0; P.vel.set(0, 0, 0); P.ground = true; P.mode = 'ground'; P.rig.root.rotation.set(0, 0, 0); this.roll = 0; const n = this.M.nimbus && this.M.nimbus.n;
    if (n) { n.g = null; n.gT = 3; n.idleT = 0; n.brain = null; n.air = this.id === 'nimbus' && !!this.what && this.what !== 'rest'; n.mood = this.what === 'rest' ? 'lie' : 'stand'; n.place(0, 0, 0, 0); n.look = null; for (const t of n.trails) { t.m.visible = false; t.on = false; t.live = 0; } n.puffs.L.length = 0; }
    this.scatter(true);
  }
  // ---------- what goes by ----------
  scatter(all) { for (const q of this.go || []) { this.put(q); if (all) q.z = rand(-60, 60); } }
  put(q) {
    const e = this.era, fly = this.id === 'nimbus' || this.id === 'lark', side = Math.random() < 0.5 ? -1 : 1; q.z = 60; q.a = rand(0, TAU);
    if (e === 'forest') { q.x = side * rand(2.2, 17); q.y = 0; q.s = rand(0.7, 1.5); } else if (e === 'sky') { q.x = side * rand(7, 26); q.y = rand(-13, 11); q.s = rand(1, 3.4); } else { q.x = side * (fly ? rand(6, 20) : [2.4, 6.4, 10.4][Math.floor(rand(0, 3))]); q.y = fly ? rand(-9, 6) : 0.03; q.s = fly ? rand(0.8, 2.2) : 1; }
  }
  stream(dt, v) {
    const o = this.by[this.era], on = v > 0.5; o.visible = on && this.own; if (!on) return; this.go.forEach((q, i) => { q.z -= v * dt; if (q.z < -60) this.put(q); _o.position.set(q.x, q.y, q.z); const k = smooth(60, 40, Math.abs(q.z)) * (this.era === 'forest' ? 1 : smooth(5, 13, this.cam.position.distanceTo(_o.position))); _o.rotation.set(0, this.era === 'city' ? 0 : q.a, 0); _o.scale.setScalar(q.s * Math.max(0.001, k)); _o.updateMatrix(); o.setMatrixAt(i, _o.matrix); }); o.instanceMatrix.needsUpdate = true;
  }
  // ---------- every frame ----------
  sim(dt) {
    const A = this.A, P = A.player, m = this.M[this.id]; if (!m) return; A.t += dt; this.t += dt; const t = this.t, w = this.own ? this.what : null; let v = 0, high = 0;
    if (!this.own) { P.rig.root.visible = false; if (m.n) { m.n.mood = 'stand'; m.n.groundPose(dt); m.n.finish(dt); } else { if (m.s.a.speed !== undefined) m.s.a.speed = 0; if (m.s.a.gallop !== undefined) m.s.a.gallop = 0; m.root.position.set(0, this.id === 'lark' ? 1 : this.id === 'sparrow' ? 0.5 : 0, 0); m.s.update(dt); } return; }
    if (this.id === 'glimmerhorn') [v, high] = this.stag(dt, t, w, m.s, P); else if (this.id === 'sparrow') [v, high] = this.board(dt, t, w, m.s, P); else if (this.id === 'lark') [v, high] = this.car(dt, t, w, m.s, P); else [v, high] = this.dragon(dt, t, w, m.n, P);
    this.high = this.id === 'sparrow' && w ? high - 0.4 : 0; this.v = damp(this.v || 0, v, 4, dt); this.stream(dt, this.v); this.map.offset.y = (this.map.offset.y - this.v * dt * 3 / 44) % 1; this.air = damp(this.air || 0, (this.id === 'nimbus' || this.id === 'lark') && w && w !== 'rest' ? 1 : 0, 5, dt);
    this.lawn.material.opacity = 1 - this.air; this.lawn.visible = this.air < 0.98; const s = { glimmerhorn: 2.2, nimbus: 4.4, sparrow: 0.8, lark: 2.4 }[this.id]; this.blob.visible = this.lawn.visible; this.blob.scale.set(s * (this.id === 'sparrow' || this.id === 'nimbus' ? 0.6 : 0.55), s, 1); this.blob.material.opacity = 0.42 * (1 - this.air) * (1 - clamp(high / 6, 0, 0.85));
    A.fx.update(dt, this.cam);
  }
  // Sprig on foot beside it, looking up at it
  // Sprig next to the steed. When you turn the picture he turns round after a moment, so that you see his face.
  beside(P, x, z, dt) {
    const want = this.yaw - 0.45, off = wrapAngle(want - (this.face ?? (this.face = want))); if (Math.abs(off) > 0.75) this.turns = true; else if (Math.abs(off) < 0.06) this.turns = false;
    const f0 = this.face; if (this.turns) this.face = dampAngle(this.face, want, 5, dt); P.forceMode = null; P.rideAnim = null; P.pos.set(x, 0, z); P.yaw = this.face; P.vel.set(0, 0, 0); P.ground = true; P.mode = 'ground'; P.tiltX = P.tiltZ = 0; P.turnRate = dt > 0 ? wrapAngle(this.face - f0) / dt : 0; P.finish(dt, 0);
  }
  stag(dt, t, w, S, P) {
    const a = S.a; let v = 0, y = 0, u = 0; Object.assign(a, { speed: 0, gallop: 0, neckPitch: 0, neckYaw: 0, neckRoll: 0, headPitch: 0, scrape: 0, tuck: 0, rear: 0 });
    if (!w) { const c = t % 13; if (c > 3 && c < 6.2) { a.neckPitch = 1.15; a.headPitch = 0.35 + 0.12 * Math.sin(t * 7); } else { a.neckYaw = Math.sin(t * 0.6) * 0.45; a.neckPitch = -0.08; } if (c > 10 && c < 11.6) a.scrape = 1; S.lift.position.x = 0; S.root.position.set(0, 0, 0); S.root.rotation.set(0, 0, 0); S.update(dt); this.beside(P, 2.1, 1.7, dt); return [0, 0]; }
    v = 21; const c = t % (w === 'leap' ? 2.6 : w === 'sweep' ? 2.4 : 9); a.speed = v; a.gallop = 1; a.neckPitch = 0.16; let air = 0, sweep = 0;
    if (w === 'leap') { u = clamp((c - 0.9) / 1.05, 0, 1); if (u > 0 && u < 1) { air = 1; y = Math.sin(u * Math.PI) * 3.4; a.tuck = 1; a.speed = 5; a.neckPitch = -0.15; S.root.rotation.x = lerp(-0.34, 0.36, u); } else S.root.rotation.x = damp(S.root.rotation.x, 0, 9, dt); } else S.root.rotation.x = damp(S.root.rotation.x, 0, 9, dt);
    if (w === 'sweep') { u = clamp((c - 0.8) / 0.75, 0, 1); if (u > 0 && u < 1) { sweep = 1; a.neckPitch = 0.75; a.neckYaw = lerp(-1.0, 1.0, smooth(0.15, 0.75, u)); a.neckRoll = a.neckYaw * 0.5; v = 13; a.speed = 13; if (u > 0.3 && u < 0.7) this.A.fx.one('gold', Math.sin(a.neckYaw) * 3 + rand(-0.6, 0.6), 1.6, 3.4, a.neckYaw * 3, 1.5, 2, { life: 0.7 }); } }
    S.root.position.set(0, y, 0); S.update(dt); if (!air && Math.random() < dt * 26) this.A.fx.one(Math.random() < 0.6 ? 'gold' : 'dust', rand(-0.7, 0.7), 0.15, rand(-2, 1.4), 0, rand(0.6, 1.6), -v * 0.5, { life: 0.8 });
    this.scene.updateMatrixWorld(); S.body.localToWorld(P.pos.set(0, 3.86, 0.05)); P.forceMode = 'ride'; P.yaw = 0; P.vel.set(0, 0, v); P.ground = !air; P.sprinting = true; P.turnRate = 0; P.airT = 0; P.tiltX = S.root.rotation.x * 0.8; P.tiltZ = 0; P.rideAnim = { gallop: 1, air, sweep, swim: 0 }; P.finish(dt, 0); return [v, y];
  }
  board(dt, t, w, B, P) {
    const a = B.a; let v = 0, y = BOARD.hover + 0.05 * Math.sin(t * 2.2), spin = 0, air = 0, ch = 0, fl = 0, roll = 0;
    if (!w) { a.boost = damp(a.boost, 0, 4, dt); a.wing = 0.5 + 0.5 * Math.sin(t * 1.4); B.root.position.set(0, y + 0.1, 0); B.root.rotation.set(0, 0.35, Math.sin(t * 0.9) * 0.05); a.beamH = y; a.beamK = 1; B.update(dt); this.pool(B, y); this.beside(P, 0.95, 0.35, dt); return [0, 0]; }
    v = 31; const c = t % (w === 'leap' ? 4.2 : w === 'spin' ? 2 : 8); a.boost = damp(a.boost, 1, 4, dt); a.wing = 0; roll = Math.sin(t * 1.3) * 0.34; const x = -Math.sin(t * 1.3 + 0.5) * 0.7;
    if (w === 'leap') { v = 22; roll *= 0.4; if (c < 1) ch = clamp((c - 0.2) / 0.7, 0, 1); else if (c < 3.5) { const u = (c - 1) / 2.5; air = 1; y += Math.sin(u * Math.PI) * 1.7; fl = u > 0.45 ? 1 : 0; a.beamK = 0.2; } }
    if (w === 'spin' && c > 0.7 && c < 1.35) spin = smooth(0.7, 1.35, c) * TAU;
    if (spin && Math.random() < dt * 60) this.A.fx.one('spark', x + Math.sin(spin * 1) * 1.1, y + 0.3, Math.cos(spin) * 1.1, Math.sin(spin) * 3, 0.6, Math.cos(spin) * 3, { life: 0.4, col: [0.7, 2.2, 2.6] });
    B.root.position.set(x, y - ch * 0.12, 0); B.root.rotation.set(air ? -0.12 : -0.03, spin, -roll); a.beamH = Math.min(0.6, y); a.beamK = air ? 0.25 : 1; B.update(dt); this.pool(B, y);
    P.forceMode = 'board'; P.pos.set(x, y - ch * 0.12, 0); P.yaw = spin; P.vel.set(0, 0, v); P.ground = !air; P.sprinting = true; P.turnRate = 0; P.airT = 0; P.tiltX = 0; P.tiltZ = -roll * 0.55; P.boardK = 0.8; P.rideAnim = { board: 1, crouch: ch, boost: 1, air, carve: clamp(-roll * 1.4, -0.6, 0.6), spin: spin ? 1 : 0, float: fl, twist: 0.5 }; P.finish(dt, 0); return [v, y];
  }
  pool(B, y) { if (!B.pool) return; B.pool.position.set(B.root.position.x, 0.03, B.root.position.z); B.pool.scale.setScalar(Math.max(0.3, 0.86 - y * 0.2)); B.pool.visible = this.own && this.lawn.visible; }
  car(dt, t, w, C, P) {
    const a = C.a; let v = 0, y = 1.05 + 0.06 * Math.sin(t * 1.7), pit = 0, roll = 0, x = 0; a.power = 1; a.spin = 1;
    if (!w) { a.boost = damp(a.boost, 0, 3, dt); a.canopy = damp(a.canopy, 0.0, 4, dt); a.steer = 0; C.root.position.set(0, y, 0); C.root.rotation.set(0, 0, Math.sin(t * 0.8) * 0.03); C.update(dt); this.beside(P, 2.0, 1.2, dt); return [0, 0]; }
    v = 58; a.boost = damp(a.boost, 1, 3, dt); a.canopy = damp(a.canopy, 0, 6, dt); const c = t % (w === 'roll' ? 3.4 : 7);
    if (w === 'go') { roll = Math.sin(t * 0.9) * 0.5; x = Math.sin(t * 0.9 - 0.7) * 1.4; } else if (w === 'climb') { pit = Math.sin(t * 0.9) * 0.5; y += Math.sin(t * 0.9 - 0.9) * 1.8; } else if (c > 0.9 && c < 2.1) roll = smooth(0.9, 2.1, c) * TAU;
    a.steer = clamp(-roll, -1, 1) * (w === 'roll' ? 0 : 1); a.pitch = pit; a.roll = roll; C.root.position.set(x, y, 0); C.root.rotation.set(-pit, 0, -roll); C.update(dt); C.root.updateMatrixWorld(true); P.forceMode = 'drive'; P.pos.set(0, 0.2, -0.25).applyMatrix4(C.root.matrixWorld); P.yaw = 0; P.vel.set(0, 0, v); P.ground = true; P.sprinting = false; P.turnRate = 0; P.airT = 0; P.tiltX = -pit; P.tiltZ = -roll; P.carK = 1; P.rideAnim = { drive: 1, steer: a.steer, boost: 1, honk: 0, hop: 0 }; P.finish(dt, 0); if (w === 'roll') P.rig.root.quaternion.copy(C.root.quaternion); return [v, y];
  }
  dragon(dt, t, w, n, P) {
    if (!w || w === 'rest') {
      n.air = false; n.mood = w ? (t > 3.2 ? 'sleep' : 'lie') : 'stand'; n.gT -= dt; if (!w && n.gT <= 0 && !n.g) { n.gT = rand(4.5, 7); n.gesture(['yawn', 'shake', 'stretch', 'preen', 'tilt', 'sniff', 'chirp', 'flutter', 'proud'][Math.floor(Math.random() * 9)]); }
      n.look = !w && Math.sin(t * 0.5) > -0.2 ? 'hero' : null; n.spd = 0; n.groundPose(dt); n.finish(dt); n.puffs.update(dt); this.beside(P, 2.7, 3.3, dt); return [0, 0];
    }
    n.air = true; n.look = null; let spd = 27, pit = 0, yr = 0, sprint = false, up = 0, joy = 0.3, roll = 0, y = 2.2 + Math.sin(t * 0.8) * 0.5; const c = t % (w === 'dive' ? 6 : w === 'roll' ? 3.6 : w === 'breath' ? 3 : 14);
    if (w === 'go') { yr = Math.sin(t * 0.55) * 0.75; pit = Math.sin(t * 0.37) * 0.22; sprint = c > 9; spd = sprint ? 42 : 27; } else if (w === 'dive') { if (c > 1.2 && c < 3.8) { pit = -0.95; spd = 64; joy = 1; } else if (c >= 3.8 && c < 5) { pit = 0.55; spd = 50; } } else if (w === 'roll') { spd = 40; if (c > 1.2 && c < 1.95) { roll = smooth(1.2, 1.95, c) * TAU; joy = 1; } }
    n.flightPose(dt, { spd, pit, yawRate: yr, sprint, up, joy }); if (roll) n.k.flap = 0; n.over = roll || this.wasRoll ? (k, x) => { x.roll = (x.roll || 0) - roll; } : null; this.wasRoll = roll;
    n.pos.set(0, y, 0); n.yaw = 0; n.finish(dt); n.puffs.update(dt);
    if (w === 'breath' && c > 1 && this.did !== Math.floor(t / 3)) { this.did = Math.floor(t / 3); n.x.jaw = 0.6; for (let i = 0; i < 12; i++) { const h = n.m.mouth ? n.m.mouth(_a) : _a.set(0, y, 3); n.puffs.add(h.x, h.y, h.z, { vx: rand(-2, 2), vy: rand(-1.5, 1.5), vz: rand(14, 24), r0: 0.2, r1: rand(0.8, 1.7), life: rand(0.8, 1.4), drag: 1.6 }); } }
    n.m.seat(_a, _q); _a.addScaledVector(_b.copy(UP).applyQuaternion(_q), -0.24); P.forceMode = 'dragon'; P.pos.copy(_a); P.yaw = 0; P.vel.set(0, 0, spd); P.ground = true; P.sprinting = false; P.turnRate = 0; P.airT = 0; P.tiltX = P.tiltZ = 0; const fast = clamp((spd - 22) / 46, 0, 1);
    P.rideAnim = { dragon: 1, lean: clamp(fast * 0.9 + Math.max(0, -pit) * 0.5, 0, 1), rear: clamp(pit, 0, 1), bank: clamp(n.m.a.roll, -0.8, 0.8) * (roll ? 0 : 1), joy: joy > 0.5 ? 1 : 0, flap: Math.sin(n.m.ph) * n.m.a.flap, hop: 0, gait: 0 }; P.finish(dt, 0); P.rig.root.quaternion.copy(_q); return [spd, 0];
  }
  draw(dt) {
    if (!this.r || !this.id) return; const cv = this.canvas, w = cv.clientWidth | 0, h = cv.clientHeight | 0; if (w < 2 || h < 2) return; const pr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) { this.r.setPixelRatio(pr); this.r.setSize(w, h, false); }
    if (this.turnTo != null) { this.yaw = dampAngle(this.yaw, this.turnTo, 4, dt); if (Math.abs(wrapAngle(this.yaw - this.turnTo)) < 0.05) this.turnTo = null; } else if (this.spin > 0) this.spin -= dt; else this.yaw += dt * (this.what ? 0.12 : 0.22); const S = SEEN[this.id], go = this.what && this.what !== 'rest'; this.far = lerp(this.far ?? S.d, (go ? S.go : S.d) * Math.max(1, 1.5 / (w / h)), 1 - Math.exp(-3 * dt)); this.mid = damp(this.mid ?? S.y, this.id === 'nimbus' && go ? 3.2 : S.y + (this.high || 0) * 0.55, 5, dt);
    const d = this.far, cam = this.cam; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(Math.sin(this.yaw) * d, this.mid + d * 0.2, Math.cos(this.yaw) * d); cam.lookAt(0, this.mid, 0); cam.updateMatrixWorld();
    // (the world outside keeps its own light and its Gloom: they are put back afterwards)
    const NT = U.uNight.value, fog = U.uFog.value.x, cz = U.uCorr.value.map(v => v.clone()), sun = U.uSunCol.value.clone(); U.uSunCol.value.setRGB(1.5, 1.42, 1.25); U.uNight.value = 0; U.uFog.value.x = 0; for (const v of U.uCorr.value) v.set(0, 0, 0, 0);
    this.lawn.visible = this.blob.visible = this.own; if (!this.own) for (const k in this.by) this.by[k].visible = false;
    try { this.sim(Math.min(dt, 1 / 30)); if (!this.own) { this.lawn.visible = this.blob.visible = false; } this.r.render(this.scene, cam); } finally { U.uSunCol.value.copy(sun); U.uNight.value = NT; U.uFog.value.x = fog; U.uCorr.value.forEach((v, i) => v.copy(cz[i])); }
  }
}
let BT = null; function blobTex() { if (BT) return BT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return BT = new THREE.CanvasTexture(c); }
