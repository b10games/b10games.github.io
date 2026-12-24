// The last part of the fight. The hands of the great clock begin to go round (Hands), and he writes his six old friends
// down once more so that they will stand between him and the end (Keepers). They are not enemies. They are asleep, made of
// paper and handwriting; three good blows wake each of them, and every one of them has something to say to him.
import { THREE, worldMat, clamp, lerp, damp, wrapAngle, smooth, TAU, rand } from '../core/engine.js';
import { inkMat } from './king_echo.js';
import { inkOf, inkBurst, inkToGold } from '../world/ink.js';
import { Villager } from './npc.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V();
const PAPER = '#e8cfa0', look = (o) => ({ body: PAPER, belly: PAPER, leaf: PAPER, scarf: PAPER, boots: PAPER, scale: 1.55, ...o });
export const SIX = [
  { id: 'maelis', name: 'Maelis', look: look({ hat: 'flowers', apron: PAPER }), say: '"It was a good evening, Orin. It was good <b>because it went</b>."' },
  { id: 'tobb', name: 'Tobb', look: look({ hat: 'cap', beard: PAPER, brows: true, scale: 1.7 }), say: '"You kept my cup. I only ever wanted <b>the tea</b>."' },
  { id: 'ferrow', name: 'Ferrow', look: look({ hat: 'straw', beard: PAPER, tool: 'staff', scale: 1.62 }), say: '"I planted trees I would never sit under. That was <b>the best part</b>."' },
  { id: 'sanna', name: 'Sanna', look: look({ hat: 'bonnet', scale: 1.45 }), say: '"Six of us went in to sleep. <b>You</b> stayed up to count."' },
  { id: 'ilk', name: 'Ilk', look: look({ hat: 'hood', beard: PAPER, brows: true }), say: '"Let the last page turn, <b>little brother</b>."' },
  { id: 'wyn', name: 'Wyn', look: look({ hat: 'leafhat', noScarf: true, scale: 1.4 }), say: '"We are not in the book. <b>We never were.</b>"' }
];
const NEED = 3;

export class Keepers {
  constructor(K) { this.K = K; this.L = []; this.all = null; this.round = 0; this.a = 0; this.told = {}; this.line = []; this.lineT = 0; this.c = new V(); this.openT = 0; }
  build() {
    if (this.all) return; const sc = this.K.era.scene; this.all = SIX.map((d, i) => {
      const v = new Villager({ cols: { dyn: [] } }, { id: d.id, name: d.name, look: d.look, day: [] }, i + 31), rig = v.rig, mat = inkMat(), dark = new THREE.MeshBasicMaterial({ color: '#2a1838' }); mat.uniforms.uPaper.value = 1; mat.uniforms.uS.value = 4.2; const keep = new Set(rig.eyes.flatMap(e => [e.pupil, e.line])); keep.add(rig.mouth);
      const put = (o) => { if (!o.isMesh || keep.has(o)) { if (keep.has(o)) o.material = dark; return; } if (o.material.transparent) { o.visible = false; return; } o.material = mat; }; rig.root.traverse(put); put(rig.tailMesh); rig.addTo(sc); const q = { d, i, v, rig, mat, dark, tail: rig.tailMesh.visible, n: 0, t: 0, up: false, free: 0, shown: false, pos: new V(), yaw: 0, a: 0, flash: 0, next: 0, bump: 0 }; this.vis(q, false);
      q.proxy = { kind: 'boss', prop: true, alive: true, state: '', pos: new V(), r: 0.75, top: 1.9, K: { hp: 1, name: d.name }, t: 0, hit: () => this.struck(q) }; return q;
    });
  }
  vis(q, on) { q.shown = on; q.rig.root.visible = on; q.rig.tailMesh.visible = on && q.tail; }
  // is anybody standing in the way?
  get up() { return this.L.some(q => !q.free); }
  rise(round) {
    this.build(); this.clear(true); const K = this.K; this.L = this.all.slice(round * 3, round * 3 + 3); this.a = K.toP || 0; this.c.set(K.pos.x, 0, K.pos.z); this.L.forEach((q, i) => { q.n = 0; q.t = -i * 0.28; q.free = 0; q.flash = 0; q.k = 0; q.a = i / 3 * TAU; q.mat.uniforms.uGold.value = 0; q.mat.uniforms.uHot.value = 0; q.gold = 0; });
    K.app.bus.emit('kingKeepers', { s: 'rise', p: K.pos }); if (!K.app.prog.flags.kingKeptTip) { K.app.prog.flags.kingKeptTip = 1; K.app.hud.toast('Nothing reaches him while they stand there. <b>Wake them.</b>', '#ffe2a0'); }
  }
  clear(soft) { for (const q of this.L) this.vis(q, false); this.L = []; this.line = []; this.lineT = 0; this.openT = 0; if (!soft) { this.round = 0; this.told = {}; } }
  flare() { for (const q of this.L) if (!q.free) q.flash = 1; }
  struck(q) {
    const K = this.K, app = K.app; if (q.free || q.t < 0.5 || K.t < q.next || !K.awake) return false; q.next = K.t + 0.2; q.n++; K.keptN = 0; q.flash = 1; q.bump = 1; q.rig.kick(0.2); app.combat.hitstop = Math.max(app.combat.hitstop, 0.06); app.cam.shake(0.08); const p = q.pos; app.fx.burst('spark', p.x, p.y + 1, p.z, 12, 5, { col: [2.8, 1.9, 0.8] }); app.fx.burst('gold', p.x, p.y + 1, p.z, 6, 3); app.bus.emit('kingKeepers', { s: 'hit', n: q.n, p }); if (q.n >= NEED) this.wake(q); return false;
  }
  // (from a friend, or a gust of wind: nobody is woken by force)
  wake(q) {
    const K = this.K, app = K.app; q.free = 0.001; app.fx.burst('gold', q.pos.x, q.pos.y + 1, q.pos.z, 26, 4, { up: 1 }); app.combat.sfx.flash(q.pos.x, q.pos.y + 1.2, q.pos.z, '#ffd98a', 4); app.bus.emit('kingKeepers', { s: 'wake', i: q.i, p: q.pos }); if (!this.told[q.d.id]) { this.told[q.d.id] = 1; this.line.push(q.d); }
    if (!this.up) this.openT = 0.7;
  }
  targets(L) { for (const q of this.L) if (!q.free && q.t > 0.5) { q.proxy.pos.copy(q.pos); q.proxy.t = this.K.t; L.push(q.proxy); } return L; }
  update(dt) {
    const K = this.K; if (this.line.length || this.lineT > 0) { this.lineT -= dt; if (this.lineT <= 0 && this.line.length) { const d = this.line.shift(), i = SIX.indexOf(d), T = [5, 4.4, 6.2, 5, 3.8, 3.4][i]; this.lineT = T + 0.1; K.say(d.say, T); K.app.bus.emit('keeperSays', { i }); } }
    if (!this.L.length) return; this.a += dt * (K.state === 'whirl' ? 2 : 0.55); this.c.x = damp(this.c.x, K.pos.x, 5, dt); this.c.z = damp(this.c.z, K.pos.z, 5, dt);
    for (const q of this.L) {
      q.t += dt; if (q.t < 0) continue; if (!q.shown && !q.free) { this.vis(q, true); inkOf(K.app).add(this.c.x + Math.sin(this.a + q.a) * 3.7, this.c.z + Math.cos(this.a + q.a) * 3.7, 1.2, { life: 0.8, hot: 0.5 }); } if (!q.shown) continue;
      const a = this.a + q.a, R = 3.7 + q.bump * 0.5, u = q.mat.uniforms, s = smooth(0, 1.1, q.t); q.bump = Math.max(0, q.bump - dt * 5); q.flash = Math.max(0, q.flash - dt * 3.5); if (q.free) { q.free += dt; q.lift = (q.lift || 0) + dt * smooth(0.6, 2, q.free) * 2.4; } else { q.lift = 0; q.pos.set(this.c.x + Math.sin(a) * R, 0, this.c.z + Math.cos(a) * R); q.yaw = a; }
      q.gold = damp(q.gold, q.free ? 1 : q.n / NEED * 0.45, 5, dt); u.uGold.value = q.gold; u.uHot.value = q.flash; u.uK.value = q.free ? 1 - smooth(1.5, 3.1, q.free) : s; q.pos.y = K.gy + lerp(-1.9, 0.12, s) + Math.sin(K.t * 1.7 + q.i) * 0.05 * s + q.lift;
      // (asleep on their feet, hand in hand; awake, they look round at him)
      const rig = q.rig; if (!q.free) rig.blink = 1; else if (q.free < 0.1) { rig.blink = 0; rig.blinkT = 3; } if (q.free) { const y = Math.atan2(K.pos.x - q.pos.x, K.pos.z - q.pos.z); q.yaw += wrapAngle(y - q.yaw) * (1 - Math.exp(-4 * dt)); if (Math.random() < dt * 16) inkToGold(K.app.fx, q.pos.x, q.pos.y + 0.4, q.pos.z, 1, 0.6); } rig.root.position.copy(q.pos); rig.root.rotation.y = q.yaw;
      const P = q.pose || (q.pose = { h0: new V(-0.62, 0.62, 0.05), h1: new V(0.62, 0.62, 0.05), f0: new V(-0.17, 0.065, 0), f1: new V(0.17, 0.065, 0), lean: 0 }); const w = smooth(0.2, 0.9, q.free); P.h0.set(lerp(-0.62, -0.4, w), lerp(0.62, 0.42, w), 0.05 + w * 0.12); P.h1.set(lerp(0.62, 0.5, w), lerp(0.62, 1.0 + Math.sin(K.t * 9) * 0.08, w), 0.05 + w * 0.1); P.lean = q.free ? 0 : 0.07; rig.update(dt, { speed: 0, ground: true, vy: 0, mode: 'ground', pose: P });
      if (q.free > 3.2) this.vis(q, false);
    }
    if (this.openT > 0 && (this.openT -= dt) <= 0 && K.awake && K.state !== 'film') { K.clearAttack(); K.go('open'); }
  }
}

// ---------- the hands of the clock ----------
const SPIN = [-0.42, 0.29], LEN = [28.4, 19.4], WIDE = [0.75, 0.9];
export class Hands {
  constructor(K) { this.K = K; this.on = false; this.h = K.C.hands; this.k = 0; this.v = 0; this.tick = 0; this.mat0 = this.h[0].material; this.glow = worldMat({ color: '#ffc860', wrap: 0.5, rim: 1.8, emissive: '#ff9a30', ei: 0.2 }); this.hit = [0, 0]; }
  start() { if (this.on) return; this.on = true; this.v = 0; for (const h of this.h) h.material = this.glow; this.K.app.bus.emit('kingHand', { s: 'start', p: this.K.c }); }
  stop() { if (!this.on) { if (!this.k) return; } this.on = false; }
  // round to one minute to twelve, where they have always stood, and there they stop
  home() { this.on = false; this.k = Math.max(this.k, 0.02); this.back = true; }
  // (the same at once)
  still() { this.on = false; this.back = false; this.k = 0; this.v = 0; this.h.forEach((h, i) => { h.material = this.mat0; h.position.y = this.K.gy + i * 0.03; }); this.K.C.time(12 - 1 / 60); }
  update(dt) {
    const K = this.K, P = K.app.player, C = K.C; if (!this.on && this.k <= 0) return; this.k = clamp(this.k + (this.on ? dt / 1.6 : -dt / 1.2), 0, 1); this.v = damp(this.v, this.on ? 1 : 0, this.on ? 0.7 : 3, dt); const e = smooth(0, 1, this.k); this.glow.emissiveIntensity = e * (0.75 + 0.25 * Math.sin(K.t * 5));
    if (this.back) { this.k = Math.max(this.k, 0.02); let far = 0; const at = TAU / 60; this.h.forEach((h, i) => { const to = i ? at / 12 : at, d = wrapAngle(to - h.rotation.y); far = Math.max(far, Math.abs(d)); h.rotation.y += clamp(d * 3.4, -5, 5) * dt; h.position.y = K.gy + i * 0.03 + smooth(0, 1, this.k) * 0.28; }); if (far < 0.004) { K.app.bus.emit('kingHand', { s: 'stop', p: K.c }); this.still(); } return; }
    this.h.forEach((h, i) => {
      const was = h.rotation.y, w = SPIN[i] * this.v; h.rotation.y += w * dt; h.position.y = K.gy + i * 0.03 + e * 0.28; if (!this.on || this.k < 1 || P.mode === 'ko') return; const dx = P.pos.x - C.x, dz = P.pos.z - C.z, r = Math.hypot(dx, dz); if (r < 1.6 || r > LEN[i]) return;
      // (a hand lies along -z when it stands at 0)
      const pa = Math.atan2(-dx, -dz), d0 = wrapAngle(pa - was), d1 = wrapAngle(pa - h.rotation.y), m = WIDE[i] / r, s = Math.sign(w); if (Math.abs(d1) > 0.7) return; const over = d0 * s > m && d1 * s <= m || Math.abs(d1) < m; if (over && K.t > this.hit[i]) { if (K.low < 0.62) { this.hit[i] = K.t + 0.8; if (K.hurtHero('hand', { x: P.pos.x - dz / r * -s * 2, y: K.gy, z: P.pos.z + dx / r * -s * 2 }, 10, 0.3)) K.app.bus.emit('kingHand', { s: 'hit', p: P.pos }); } }
    });
    // it ticks: once for every hour the long hand goes over
    const q = Math.floor(-this.h[0].rotation.y / (TAU / 12)); if (q !== this.tick) { this.tick = q; if (this.v > 0.3) K.app.bus.emit('kingHand', { s: 'tock', n: q, p: K.c }); }
    const h = this.h[0], a = h.rotation.y + PI, r = rand(6, 28); if (this.v > 0.4 && Math.random() < dt * 30) K.app.fx.one('gold', C.x + Math.sin(a) * r, K.gy + 0.5, C.z + Math.cos(a) * r, 0, rand(0.4, 1.4), 0, { life: 0.8 }); if (!this.on && this.k <= 0) this.still();
  }
}
