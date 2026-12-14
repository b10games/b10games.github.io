// The weapon abilities (E, R, T for each of the 20 weapons) + the 20 ultimates. Every ability is a short script:
// it plays bean animations, spawns effects at set times and deals damage. The script runs on every machine
// so everybody sees it, but only the caster's own machine decides who got hit (the host checks it).
import { THREE, clamp, lerp, rng, TAU, DEG, rand, wrapAngle, G, T } from './engine.js';
import { WEAPONS } from './weapons.js';
import { ELEM_COLS, PF } from './fx.js';
import { Bean } from './bean.js';

const C = ELEM_COLS;
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; const t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
const Y = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const DISC = new THREE.CircleGeometry(1, 40); DISC.rotateX(-Math.PI / 2); DISC.userData.keep = true;
const SPH = new THREE.SphereGeometry(1, 14, 10), CONE = new THREE.ConeGeometry(1, 1, 6);
// a slithering venom serpent (Viper Strike): body spheres trailing behind a head that points along +Z
function serpentMesh(cols, s = 1) {
  const g = new THREE.Group(), body = [], skin = T('#2f6a2a'), belly = T(cols[1], { emissive: cols[2], ei: 0.35 });
  for (let i = 0; i < 9; i++) { const r = (0.22 - i * 0.016) * s, m = new THREE.Mesh(SPH, i % 2 ? skin : belly); m.scale.setScalar(r); m.position.set(0, r, -i * 0.27 * s); g.add(m); body.push(m); }
  const head = new THREE.Group(); head.position.set(0, 0.26 * s, 0.24 * s); g.add(head);
  const sk = new THREE.Mesh(SPH, skin); sk.scale.set(0.25 * s, 0.17 * s, 0.36 * s); head.add(sk);
  for (const k of [-1, 1]) {
    const e = new THREE.Mesh(SPH, G('#fff27a')); e.scale.setScalar(0.05 * s); e.position.set(k * 0.14 * s, 0.08 * s, 0.12 * s); head.add(e);
    const f = new THREE.Mesh(CONE, T('#ffffff')); f.scale.set(0.03 * s, 0.13 * s, 0.03 * s); f.rotation.x = Math.PI; f.position.set(k * 0.08 * s, -0.12 * s, 0.26 * s); head.add(f);
  }
  g.userData.body = body; g.userData.head = head;
  return g;
}
export const ELEM_NAME = { normal: 'Physical', fire: 'Fire', poison: 'Poison', ice: 'Ice', shock: 'Lightning', bleed: 'Bleed', blast: 'Explosive', void: 'Void', holy: 'Holy', wind: 'Wind', sonic: 'Sonic' };
export const NOMODS = { dmg: 1, cd: 1, aoe: 1, range: 1, dotK: 1, durK: 1 };
const DBL_COLS = ['#ffffff', '#ffe27a', '#ff9ad8'];     // the Double Cast spirit

// ---------- the script context ----------
class Ctx {
  constructor(sys, caster, def, P) {
    this.sys = sys; this.w = sys.w; this.fx = sys.w.stage.fx; this.c = caster; this.b = caster.bean; this.def = def;
    this.x = P.x; this.z = P.z; this.yaw = P.yaw; this.own = !!P.own; this.R = rng((P.seed || 1) * 7919 + 17);
    this.ax = P.ax ?? P.x + Math.sin(P.yaw) * 6; this.az = P.az ?? P.z + Math.cos(P.yaw) * 6;
    this.m = P.mods || NOMODS; this.W = WEAPONS[caster.wid]; this.cols = def.cols || this.W.col; this.ghost = !!P.ghost; this.dmgK = P.ghost ? 0.5 : 1;
    this.tasks = []; this.T = 0; this.n = 0; this.id = P.cid; this.tgt = +P.tgt || 0;   // tgt: the pea you locked on to
    this.ev = null; this.twin = false;   // ev: the evolution tier this cast runs at (E R T), twin: an azure twin's copy (R)
  }
  // ----- time -----
  at(t, f) { this.tasks.push({ t, f, done: false }); }
  every(t0, step, n, f) { for (let i = 0; i < n; i++) this.at(t0 + i * step, () => f(i)); }
  tick(dur, f) { const th = { t: 0, update: dt => { th.t += dt; f(dt, clamp(th.t / dur, 0, 1), th.t); return th.t < dur; } }; this.add(th); return th; }
  add(th) { if (this.T < 0) { const f = th.update; th.update = dt => this.T < 0 ? true : f(dt); } th.ctx = this; this.n++; this.sys.things.push(th); }
  update(dt) { this.T += dt; for (const k of this.tasks) if (!k.done && k.t <= this.T) { k.done = true; try { k.f(); } catch (err) { console.error(err); } } }
  get busy() { return this.n > 0 || this.tasks.some(k => !k.done); }
  // ----- geometry -----
  get evo() { return !!this.ev; }
  A(r) { return r * (this.m.aoe || 1) * (this.ev ? TIERS[this.ev].aoe : 1); }
  L(d) { return d * (this.m.range || 1); }
  fwd(d, yaw = this.yaw, x = this.x, z = this.z) { return [x + Math.sin(yaw) * d, z + Math.cos(yaw) * d]; }
  get cx() { return this.ghost ? this.x : this.c.x; }
  get cz() { return this.ghost ? this.z : this.c.z; }
  // where a dash/leap really ends (stops at walls)
  reach(tx, tz, x = this.x, z = this.z) { const map = this.w.map; if (!map) return [tx, tz]; const f = map.ray(x, z, tx, tz, 0.55); return [x + (tx - x) * f, z + (tz - z) * f]; }
  aim(maxD, minD = 0) { let dx = this.ax - this.x, dz = this.az - this.z, d = Math.hypot(dx, dz); if (d < 0.01) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); d = 1; } const k = clamp(d, minD, maxD) / d; return this.reach(this.x + dx * k, this.z + dz * k); }
  // ----- who is where -----
  foes() { return this.w.enemies.filter(e => e.st !== 'dead' && !(e.st === 'rise' && e.spawn < 0.5)); }
  circle(x, z, r) { return this.foes().filter(e => Math.hypot(e.x - x, e.z - z) < r + e.r * 0.7); }
  arc(x, z, yaw, span, r) { const h = span * DEG / 2; return this.foes().filter(e => { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > r + e.r * 0.7) return false; if (d < 1.2) return true; return Math.abs(wrapAngle(Math.atan2(dx, dz) - yaw)) < h + Math.asin(Math.min(1, e.r / d)); }); }
  line(x0, z0, x1, z1, w) { return this.foes().filter(e => segDist(e.x, e.z, x0, z0, x1, z1) < w / 2 + e.r * 0.7); }
  nearest(x, z, r, n = 1, skip = null) {
    const L = this.foes().filter(e => !skip || !skip.has(e.id)).map(e => [e, Math.hypot(e.x - x, e.z - z)]).filter(a => a[1] < r).sort((a, b) => a[1] - b[1]);
    if (this.tgt) { const i = L.findIndex(a => a[0].id === this.tgt); if (i > 0) L.unshift(L.splice(i, 1)[0]); }   // the locked target goes first
    return L.slice(0, n).map(a => a[0]);
  }
  // ----- damage (only the caster's own machine) -----
  // o: { elem, kb, up, stun, slow:[k,t], freeze, from:[x,z], crit, k(e), heavy, cols, noExtra }
  deal(list, mul, o = {}) {
    if (!this.own || !list.length) return list;
    const m = this.m, base = this.W.dmg * mul * (m.dmg || 1) * ((this.def.basic ? m.swing : m.abil) || 1) * this.dmgK * (this.ev ? TIERS[this.ev].dmg : 1), el = o.elem || this.def.elem || 'normal';
    const fx0 = o.from ? o.from[0] : this.cx, fz0 = o.from ? o.from[1] : this.cz;
    const cc = (this.W.crit || 0.08) + (o.crit || 0) + (m.crit || 0) + (this.c.critNext ? 1 : 0);
    const hits = list.map(e => {
      let dx = e.x - fx0, dz = e.z - fz0, d = Math.hypot(dx, dz); if (d < 0.05) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); d = 1; }
      const crit = this.R() < cc;
      return { e, dmg: base * (crit ? 1.8 : 1) * (o.k ? o.k(e) : 1), elem: el, crit, kb: o.kb ?? 4, kx: dx / d, kz: dz / d, stun: o.stun, slow: o.slow, freeze: o.freeze, up: o.up, float: o.float, drop: o.drop, dotK: m.dotK, durK: m.durK };
    });
    this.c.critNext = false;
    this.w.hit(this.c.id, hits, { cols: o.cols || this.cols, heavy: o.heavy, elem: el });
    if (!o.noExtra) { this.sys.extras(this, list); if (this.ev && !this.ghost && !this.twin) this.sys.evoHit(this, list); }
    return list;
  }
  heal(f) { if (this.own && this.c.heal) this.c.heal(f); }
  // ----- the caster's body -----
  anim(name, o = {}) { if (this.ghost) return 0; return this.b.play(name, o); }
  // (an azure twin moves on every machine: it is only a copy, the real caster is moved by its owner)
  get mover() { return this.twin || (this.own && !this.ghost); }
  dash(tx, tz, dur, o) { if (this.mover && this.c.dash) this.c.dash(tx, tz, dur, o); }
  leap(tx, tz, dur, h) { if (this.mover && this.c.leap) this.c.leap(tx, tz, dur, h); }
  lock(dur, k = 0, noAtk = true) { if (this.own && !this.ghost && this.c.lock) this.c.lock(dur, k, noAtk); }
  iframes(d) { if (this.own && !this.ghost && this.c.iframes) this.c.iframes(d); }
  tp(x, z, yaw) { if (this.ghost) return; if (this.mover && this.c.teleport) this.c.teleport(x, z, yaw); else if (this.b) this.b.root.rotation.y = yaw ?? this.b.root.rotation.y; }
  face(yaw) { if (this.mover && this.c.face) this.c.face(yaw); }
  guard(t, k) { if (this.own && !this.ghost && this.c.guard) this.c.guard(t, k); }   // take k less damage for t seconds (Bastion)
  get yawNow() { return this.ghost || this.c.yaw === undefined ? this.yaw : this.c.yaw; }   // where the caster faces right now (a beam follows it)
  // ----- looks and sound -----
  sfx(n, x, z, v = 1) { this.w.sfx(n, x ?? this.cx, z ?? this.cz, v * (this.ghost ? 0.5 : this.twin ? 0.3 : 1)); }
  shake(k) { this.w.shake(k * (this.ghost ? 0.5 : this.twin ? 0.35 : 1), this.cx, this.cz, this.own); }
  stop(t) { if (this.own && !this.ghost && !this.twin) this.w.hitstop(t); }
  flash(col, k) { if (!this.twin) this.w.flash(col, k * (this.own ? 1 : 0.5)); }
  light(x, z, col, i = 5, d = 9, dur = 0.35, y = 1.5) { this.fx.light({ x, y, z, col: col || this.cols[1], i, d, dur }); }
  burst(t, x, y, z, o = {}) { this.fx.burst(t, x, y, z, { cols: this.cols, ...o }); }
  // a big crescent slash centred on a direction. o: { x, z, y, yaw, span (deg), r0, r1, dur, dir, tilt, roll, cols, a, sym, sweep, grow, tail }
  slash(o = {}) {
    const span = (o.span ?? 160) * DEG, dir = o.dir ?? 1, yaw = o.yaw ?? this.yaw;
    const mesh = this.fx.arc({ x: o.x ?? this.cx, y: o.y ?? 0.95, z: o.z ?? this.cz, yaw: 0, span, r0: o.r0 ?? 0.8, r1: o.r1 ?? 3, dur: o.dur ?? 0.3, cols: o.cols || this.cols, dir, tail: o.tail, a: (o.a ?? 1.15) * (this.ghost ? 0.55 : 1), sweep: o.sweep, grow: o.grow, sym: o.sym });
    _q2.setFromAxisAngle(Y, dir > 0 ? -span / 2 : span / 2);
    _e.set(o.tilt || 0, yaw, o.roll || 0, 'YXZ'); _q.setFromEuler(_e); mesh.quaternion.copy(_q).multiply(_q2);
    return mesh;
  }
  ring(x, z, r, o = {}) { return this.fx.ring({ x, z, y: o.y, r0: o.r0 ?? 0.3, r1: r, dur: o.dur ?? 0.45, cols: o.cols || this.cols, a: o.a, flash: o.flash }); }
  streak(x0, z0, x1, z1, o = {}) { return this.fx.streak({ x: x0, y: o.y ?? 0.9, z: z0 }, { x: x1, y: o.y1 ?? o.y ?? 0.9, z: z1 }, { w: o.w ?? 1.2, cols: o.cols || this.cols, dur: o.dur ?? 0.35, a: o.a }); }
  // explosion: ring + flash + fire/energy burst + light + shake
  boom(x, z, r, o = {}) {
    const cols = o.cols || this.cols;
    this.ring(x, z, r, { cols, dur: o.dur ?? 0.5 });
    this.fx.burst(o.type || 'explosion', x, 0.2, z, { cols, scale: clamp(r / 3, 0.6, 2), k: o.k ?? 1 });
    if (o.dome !== false) this.fx.dome({ x, y: 0, z, r0: r * 0.2, r1: r * 0.85, dur: 0.42, col: cols[1], rim: cols[0], squash: 0.6, a: 0.9 });
    this.light(x, z, cols[1], 7, r * 2.6, 0.45, 1.2);
    if (o.shake !== false) this.shake(o.shake ?? clamp(r / 6, 0.25, 0.9));
  }
  // a crack of glowing spikes / rocks from the ground: pts [[x,z]...]
  spikes(pts, o = {}) { return this.fx.spikes({ pts, col: o.col || this.cols[1], glow: o.glow ?? this.cols[1], h: o.h ?? 1.6, r: o.r ?? 0.3, dur: o.dur ?? 1.1, stagger: o.stagger ?? 0.02 }); }
  // ---------- projectiles ----------
  // o: { x, z, y, yaw, speed, range, r, mul, elem, kb, up, stun, slow, freeze, pierce, vis ('crescent'|'weapon'|'orb'|'knife') or mesh (any 3D object, +Z forward), cols, span, r0, r1,
  //      spin (turns/s), ret (comes back), onHit(e, p), onEnd(p), noWall, scale, life, trail }
  proj(o) {
    const yaw = o.yaw ?? this.yaw, sp = o.speed ?? 18, range = o.range ?? 12, cols = o.cols || this.cols, fx = this.fx;
    const p = { x: o.x ?? this.cx, z: o.z ?? this.cz, y: o.y ?? 1, yaw, d: 0, set: new Set(), back: false, t: 0, done: false, hits: 0 };
    let mesh = null, inner = null, trail = null, spinA = 0;
    const life = o.life ?? (range / sp) * (o.ret ? 2.4 : 1) + 0.5;
    if (o.vis === 'crescent') {
      const span = (o.span ?? 150) * DEG, r0 = o.r0 ?? 1, r1 = o.r1 ?? 2.4;
      mesh = fx.arc({ x: p.x, y: p.y, z: p.z, yaw: 0, span, r0, r1, dur: life, cols, sym: true, sweep: 0.001, a: (o.a ?? 1.5) * (this.ghost ? 0.55 : 1) });
      _q2.setFromAxisAngle(Y, -span / 2); _e.set(o.tilt || 0, yaw, o.roll || 0, 'YXZ'); _q.setFromEuler(_e); mesh.quaternion.copy(_q).multiply(_q2);
      p.off = r1 * 0.85;
    } else if (o.vis === 'weapon' || o.vis === 'knife') {
      mesh = new THREE.Group(); inner = WEAPONS[o.wid || this.c.wid].build(o.left); inner.rotation.x = Math.PI / 2; inner.position.z = -(o.grip ?? 0.6);
      if (o.scale) inner.scale.multiplyScalar(o.scale);
      mesh.add(inner); mesh.position.set(p.x, p.y, p.z); mesh.rotation.y = yaw; this.w.stage.scene.add(mesh);
      if (o.trail !== false) { trail = fx.trail(cols, 0.16); }
    } else if (o.vis === 'orb') mesh = fx.orb({ x: p.x, y: p.y, z: p.z, r: o.orbR ?? 0.45, col: cols[1], rim: cols[0], dur: life });
    else if (o.mesh) { mesh = new THREE.Group(); inner = o.mesh; mesh.add(inner); mesh.position.set(p.x, p.y, p.z); mesh.rotation.y = yaw; this.w.stage.scene.add(mesh); }
    const tipA = new THREE.Vector3(), tipB = new THREE.Vector3();
    const end = () => { if (p.done) return; p.done = true; if (o.onEnd) o.onEnd(p); if (inner) mesh.removeFromParent(); else if (mesh && mesh.material && mesh.material.uniforms) mesh.material.uniforms.alpha.value = 0; if (trail) { trail.sink(-1); setTimeout(() => fx.removeTrail(trail), 400); } if (mesh && !inner) mesh.visible = false; };
    this.add({ update: dt => {
      if (p.done) return false;
      p.t += dt; const step = sp * dt;
      let dx = Math.sin(p.yaw), dz = Math.cos(p.yaw);
      if (p.back) { const tx = this.cx - p.x, tz = this.cz - p.z, d = Math.hypot(tx, tz); if (d < 0.9) { end(); return false; } dx = tx / d; dz = tz / d; p.yaw = Math.atan2(dx, dz); }
      p.x += dx * step; p.z += dz * step; p.d += step;
      if (!p.back && p.d >= range) { if (o.ret) { p.back = true; p.set.clear(); } else { end(); return false; } }
      if (!o.noWall && this.w.map && !p.back && (this.w.map.sample(p.x, p.z) < 0.15 || this.w.map.gateBlocks(p.x, p.z, 0.2))) { if (o.ret) { p.back = true; p.set.clear(); } else { end(); return false; } }
      for (const e of this.circle(p.x, p.z, o.r ?? 1)) {
        if (p.set.has(e.id)) continue; p.set.add(e.id); p.hits++;
        this.deal([e], o.mul ?? 1, { elem: o.elem, kb: o.kb ?? 4, up: o.up, stun: o.stun, slow: o.slow, freeze: o.freeze, from: [p.x - dx, p.z - dz], cols });
        fx.burst('hit', e.x, 1, e.z, { cols, scale: 0.8 });
        if (o.onHit) o.onHit(e, p);
        if (!o.pierce || (typeof o.pierce === 'number' && p.hits >= o.pierce)) { end(); return false; }
      }
      if (mesh) {
        if (inner) { spinA += dt * (o.spin ?? 0) * TAU; mesh.position.set(p.x, p.y, p.z); mesh.rotation.set(0, o.spin ? spinA : p.yaw, 0); if (o.spin) inner.rotation.set(Math.PI / 2, 0, 0); }
        else if (p.off !== undefined) mesh.position.set(p.x - dx * p.off, p.y, p.z - dz * p.off);
        else mesh.position.set(p.x, p.y, p.z);
        if (trail && inner) { inner.updateMatrixWorld(true); tipA.set(0, 0.2, 0).applyMatrix4(inner.matrixWorld); tipB.set(0, o.tipLen ?? 1.4, 0).applyMatrix4(inner.matrixWorld); trail.sink(0, tipA, tipB); }
      }
      if (o.sparks !== false && Math.random() < 0.6) fx.spawn({ x: p.x + rand(-0.3, 0.3), y: p.y + rand(-0.3, 0.3), z: p.z + rand(-0.3, 0.3), vx: -dx * 2, vz: -dz * 2, vy: rand(-0.5, 1), life: rand(0.2, 0.4), s0: rand(0.12, 0.22), s1: 0.02, col: Math.random() < 0.5 ? cols[0] : cols[1], f: PF.spark, st: 0.03 });
      if (o.each) o.each(p, dt);
      if (p.t > life) { end(); return false; }
      return true;
    }, kill: () => { p.done = true; if (inner) mesh.removeFromParent(); else if (mesh) mesh.visible = false; if (trail) fx.removeTrail(trail); } });
    return p;
  }
  // ---------- lingering areas ----------
  // o: { x, z, r, dur, every, mul, elem, slow, pull, kind ('poison'|'fire'|'ice'|'storm'|'void'), cols, follow }
  zone(o) {
    const cols = o.cols || this.cols, dur = o.dur * (this.m.durK || 1), fx = this.fx;
    const mat = G(cols[1], { add: true }).clone(); mat.opacity = 0;
    const disc = new THREE.Mesh(DISC, mat); disc.position.set(o.x, 0.06, o.z); disc.scale.setScalar(o.r); disc.renderOrder = 1;
    fx.addFx(disc, dur + 0.3, (e, k) => { mat.opacity = (e.t < 0.2 ? e.t / 0.2 : e.t > dur ? 1 - (e.t - dur) / 0.3 : 1) * (0.16 + 0.05 * Math.sin(e.t * 6)); });
    let acc = o.every ?? 0.5, pulse = 0;
    this.tick(dur, (dt, k, t) => {
      if (o.follow) { o.x = this.cx; o.z = this.cz; disc.position.set(o.x, 0.06, o.z); }
      pulse -= dt; if (pulse <= 0) { pulse = 0.55; this.ring(o.x, o.z, o.r, { r0: o.r * 0.92, dur: 0.5, a: 0.8, flash: false }); }
      const n = Math.random() < fx.q * 1.4 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), rr = Math.sqrt(Math.random()) * o.r, x = o.x + Math.cos(a) * rr, z = o.z + Math.sin(a) * rr;
        if (o.kind === 'poison') fx.spawn({ x, y: 0.2, z, vy: rand(0.4, 1.4), life: rand(0.6, 1.1), s0: rand(0.15, 0.3), s1: 0.05, col: i ? '#c8ff6a' : cols[1], f: PF.bubble, drag: 1 });
        else if (o.kind === 'fire') fx.spawn({ x, y: 0.1, z, vy: rand(1.5, 3.5), life: rand(0.35, 0.7), s0: rand(0.35, 0.6), s1: 0.08, col: i ? '#fff0a0' : cols[1], f: PF.flame, drag: 1 });
        else if (o.kind === 'holy') fx.spawn({ x, y: 0.1, z, vy: rand(1.2, 2.6), life: rand(0.6, 1.0), s0: rand(0.14, 0.26), s1: 0.03, col: i ? '#fff6c8' : cols[1], f: PF.star, vr: rand(-2, 2), drag: 0.6 });
        else if (o.kind === 'ice') fx.spawn({ x, y: rand(0.2, 1.2), z, vy: rand(-0.3, 0.3), life: rand(0.6, 1), s0: rand(0.1, 0.2), s1: 0.03, col: '#dff8ff', f: PF.snow, vr: rand(-3, 3) });
        else { const tx = -Math.sin(a) * 3, tz = Math.cos(a) * 3; fx.spawn({ x, y: rand(0.2, 1.5), z, vx: tx - (x - o.x) * (o.pull ? 2 : 0), vz: tz - (z - o.z) * (o.pull ? 2 : 0), vy: rand(0, 1), life: rand(0.4, 0.8), s0: rand(0.1, 0.22), s1: 0.02, col: cols[i % 2], f: PF.dot, drag: 0.5 }); }
      }
      acc += dt;
      if (acc >= (o.every ?? 0.5)) { acc = 0; const L = this.circle(o.x, o.z, o.r); if (L.length) this.deal(L, o.mul, { elem: o.elem, kb: o.pull ? -o.pull : 0, from: [o.x, o.z], slow: o.slow, noExtra: true }); if (o.onTick) o.onTick(L); }
    });
  }
}

// ---------- helpers for the newer weapons ----------
const BEAM_GEO = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); BEAM_GEO.rotateX(Math.PI / 2); BEAM_GEO.userData.keep = true;   // a unit beam along +Z
const BAR_GEO = new THREE.BoxGeometry(1, 1, 1); BAR_GEO.translate(0, 0.5, 0); BAR_GEO.userData.keep = true;
const HEX_GEO = new THREE.CircleGeometry(1, 6), HEXR_GEO = new THREE.RingGeometry(0.84, 1, 6), HALO_GEO = new THREE.TorusGeometry(0.55, 0.06, 6, 28);
for (const g of [HEX_GEO, HEXR_GEO, HALO_GEO]) g.userData.keep = true;
// a row of glowing equalizer bars popping out of the ground (Rock Guitar): pts [[x, z, delay], ...]
export function eqBars(c, pts, o = {}) {
  const grp = new THREE.Group(), cols = o.cols || c.cols, H = o.h ?? 1.5, w = o.w ?? 0.34, dur = o.dur ?? 0.7;
  const mats = [G(cols[0], { add: true, opacity: 0.9 }), G(cols[1], { add: true, opacity: 0.85 }), G(cols[2], { add: true, opacity: 0.8 })];
  let last = 0;
  const bars = pts.map(([x, z, d = 0], i) => { const m = new THREE.Mesh(BAR_GEO, mats[i % 3]); m.position.set(x, 0, z); m.rotation.y = o.yaw || 0; m.visible = false; m.userData.d = d; m.userData.h = H * (0.5 + 0.5 * Math.abs(Math.sin(i * 1.7 + 0.5))); last = Math.max(last, d); grp.add(m); return m; });
  c.fx.addFx(grp, dur + last, (e) => { for (const m of bars) { const t = e.t - m.userData.d, up = clamp(t / 0.08, 0, 1), down = clamp((t - dur * 0.45) / (dur * 0.55), 0, 1), s = up * (1 - down) * (1 + 0.22 * Math.sin(t * 34)); m.visible = t > 0 && s > 0.01; m.scale.set(w, Math.max(0.01, m.userData.h * s), w); } });
  return grp;
}
// music notes that float up and drift away (Rock Guitar)
export function notes(c, x, z, n, o = {}) {
  const cols = o.cols || c.cols;
  for (let i = 0; i < n; i++) { if (i && Math.random() > c.fx.q) continue; c.fx.spawn({ x: x + rand(-0.7, 0.7), y: (o.y ?? 1.2) + rand(-0.2, 0.5), z: z + rand(-0.7, 0.7), vx: rand(-1.4, 1.4), vy: rand(1.4, 2.8), vz: rand(-1.4, 1.4), life: rand(0.7, 1.0), s0: rand(0.32, 0.46), s1: 0.22, col: i % 2 ? cols[2] : cols[1], f: PF.note, rot: rand(-0.35, 0.35), vr: rand(-1.2, 1.2), drag: 1.2, fin: 0.25 }); }
}
// a giant amplifier (Amp Stack) with its speakers on +Z; the parts are shared so nothing leaks
let AMP = null;
export function ampMesh(cols) {
  if (!AMP) { AMP = { box: new THREE.BoxGeometry(1.6, 2.0, 1.0), ring: new THREE.TorusGeometry(0.36, 0.05, 6, 26), disc: new THREE.CircleGeometry(0.33, 22), cap: new THREE.BoxGeometry(0.2, 0.2, 0.2), bar: new THREE.BoxGeometry(1.5, 0.08, 0.06) }; for (const k in AMP) AMP[k].userData.keep = true; }
  const g = new THREE.Group(), cones = [];
  const box = new THREE.Mesh(AMP.box, T('#1c1626')); box.position.y = 1.0; box.castShadow = true; g.add(box);
  for (const y of [0.58, 1.42]) {
    const r = new THREE.Mesh(AMP.ring, G(cols[1])); r.position.set(0, y, 0.52); g.add(r);
    const cone = new THREE.Group(); cone.position.set(0, y, 0.505); g.add(cone); cones.push(cone);
    cone.add(new THREE.Mesh(AMP.disc, T('#2c2438')));
    const dome = new THREE.Mesh(SPH, T('#d8dce8')); dome.scale.set(0.1, 0.1, 0.07); dome.position.z = 0.02; cone.add(dome);
  }
  for (const [x, y] of [[-0.74, 0.06], [0.74, 0.06], [-0.74, 1.94], [0.74, 1.94]]) { const k = new THREE.Mesh(AMP.cap, T('#d8dce8')); k.position.set(x, y, 0.42); g.add(k); }
  const top = new THREE.Mesh(AMP.bar, G(cols[2])); top.position.set(0, 2.0, 0.5); g.add(top);
  const low = new THREE.Mesh(AMP.bar, G(cols[1])); low.position.set(0, 0.06, 0.52); g.add(low);
  g.userData.cones = cones;
  return g;
}
// one of the caster's weapons (i, or -1 for all) leaves the hand for a while; returns the catch
function holdOff(c, i) {
  const real = !c.ghost && c.b;
  if (real) { if (i < 0) c.b.showWeapon(false); else if (c.b.wpn[i]) c.b.wpn[i].visible = false; c.c.busyWeapon = (c.c.busyWeapon || 0) + 1; }
  let done = false;
  return () => { if (!real || done) return; done = true; c.c.busyWeapon = Math.max(0, (c.c.busyWeapon || 1) - 1); if (!c.c.busyWeapon) c.b.showWeapon(true); };
}

// ---------- the abilities ----------
const ab = (o) => o;
export const ABIL = {
  // ===== Basic Sword: clean cyan energy =====
  dash_slash: ab({ name: 'Dash Slash', slot: 'E', elem: 'normal', cd: 5, mul: 1.6, aoe: '6 m line', type: 'Line', icon: ['dash'],
    desc: 'Dash forward through the peas and slice everything in your path with a bright cyan cut. You can\'t be hit while dashing.',
    run(c) {
      const [ex, ez] = c.reach(...c.fwd(c.L(6)));
      c.anim('dash', { dur: 0.36 }); c.dash(ex, ez, 0.2); c.iframes(0.3); c.lock(0.3, 0); c.sfx('dash');
      c.at(0.06, () => { c.streak(c.x, c.z, ex, ez, { w: 1.6, dur: 0.4 }); c.burst('dust', c.x, 0, c.z, { n: 6 }); });
      c.at(0.18, () => { c.deal(c.line(c.x, c.z, ex, ez, c.A(2)), 1.6, { kb: 6, from: [c.x, c.z] }); c.slash({ x: ex, z: ez, span: 220, r0: 0.6, r1: c.A(2.6), dur: 0.32, dir: -1 }); c.shake(0.3); c.sfx('slash'); });
    } }),
  whirlwind: ab({ name: 'Whirlwind', slot: 'R', elem: 'normal', cd: 10, mul: 1.25, aoe: '3.6 m circle', type: 'AOE', icon: ['spin'],
    desc: 'Spin twice with your sword out, cutting every pea around you two times. You can move slowly while spinning.',
    run(c) {
      c.lock(1.25, 0.55); c.sfx('whoosh');
      const spin = (i) => c.anim('spin', { dur: 0.6, onEnd: i === 0 ? () => spin(1) : null });
      spin(0);
      c.every(0.22, 0.6, 2, i => {
        const r = c.A(3.6); c.deal(c.circle(c.cx, c.cz, r), 1.25, { kb: i ? 8 : 3, up: i ? 3 : 0 });
        c.slash({ span: 360, r0: 1.0, r1: r, dur: 0.38, y: 0.85, dir: i ? -1 : 1, sweep: 0.5 }); c.ring(c.cx, c.cz, r, { dur: 0.35 });
        c.burst('sparks', c.cx, 0.8, c.cz, { n: 14 }); c.shake(0.25); c.sfx('slash');
      });
    } }),
  blade_wave: ab({ name: 'Blade Wave', slot: 'T', elem: 'normal', cd: 15, mul: 3.0, aoe: '14 m wave', type: 'Projectile', icon: ['wave'],
    desc: 'Swing so hard that a huge glowing crescent flies off your sword. It travels 14 m and cuts through every pea it touches.',
    run(c) {
      c.anim('slashV', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('charge');
      c.at(0.24, () => {
        c.sfx('surge'); c.shake(0.35); c.light(c.cx, c.cz, c.cols[1], 6, 10, 0.4);
        c.proj({ vis: 'crescent', speed: 19, range: c.L(14), r: c.A(1.9), mul: 3.0, kb: 9, up: 2, pierce: true, span: 150, r0: 1.1, r1: c.A(2.7), y: 0.9 });
      });
    } }),

  // ===== Greatsword: fire, weight, knockback =====
  ground_splitter: ab({ name: 'Ground Splitter', slot: 'E', elem: 'fire', cd: 5, mul: 1.8, aoe: '8 m line', type: 'Line', icon: ['crack', 'fire'],
    desc: 'Slam the greatsword down and split the ground open. A line of fire erupts 8 m forward and burns the peas.',
    run(c) {
      c.anim('heavy', { dur: 0.62 }); c.lock(0.62, 0); c.sfx('charge');
      c.at(0.36, () => { c.shake(0.5); c.stop(0.05); c.sfx('slam'); c.burst('debris', ...c.fwd(1.4).flatMap((v, i) => i ? [0, v] : [v]), { n: 8 }); });
      const hit = new Set();
      c.every(0.36, 0.035, 9, i => {
        const [x, z] = c.fwd(1.2 + i * c.L(0.85)); if (c.w.map && c.w.map.sample(x, z) < 0) return;
        c.burst('fire', x, 0, z, { n: 7, scale: 1.1 }); c.burst('debris', x, 0, z, { n: 2 }); c.spikes([[x + rand(-0.3, 0.3), z + rand(-0.3, 0.3)]], { col: '#4a2a24', glow: '#ff7a1a', h: 0.9, r: 0.35, dur: 0.9 });
        if (i % 3 === 0) c.light(x, z, '#ff7a1a', 4, 6, 0.4, 0.8);
        c.deal(c.circle(x, z, c.A(1.5)).filter(e => !hit.has(e.id) && hit.add(e.id)), 1.8, { kb: 4, up: 4, from: [x - Math.sin(c.yaw), z - Math.cos(c.yaw)] });
      });
    } }),
  titan_sweep: ab({ name: 'Titan Sweep', slot: 'R', elem: 'fire', cd: 10, mul: 2.4, aoe: '220° · 4.4 m', type: 'AOE', icon: ['sweep', 'fire'],
    desc: 'A gigantic burning sweep in front of you. Peas are thrown far away and set on fire.',
    run(c) {
      c.anim('slashH', { dur: 0.72 }); c.lock(0.72, 0.2); c.sfx('charge');
      c.at(0.33, () => {
        const r = c.A(4.4); c.deal(c.arc(c.cx, c.cz, c.yaw, 220, r), 2.4, { kb: 15, up: 5, heavy: true });
        c.slash({ span: 230, r0: 1.0, r1: r + 0.4, dur: 0.42, y: 0.9, a: 1.4 }); c.slash({ span: 200, r0: 2.0, r1: r + 0.9, dur: 0.5, y: 1.1, cols: C.fire, a: 0.8 });
        for (let k = 0; k < 6; k++) { const a = c.yaw - 1.6 + k * 0.64; c.burst('fire', c.cx + Math.sin(a) * r * 0.8, 0.3, c.cz + Math.cos(a) * r * 0.8, { n: 5 }); }
        c.shake(0.55); c.stop(0.06); c.sfx('heavyslash'); c.light(c.cx, c.cz, '#ff8a2a', 7, 12, 0.45);
      });
    } }),
  inferno_cleave: ab({ name: 'Inferno Cleave', slot: 'T', elem: 'fire', cd: 15, mul: 1.3, aoe: '3 hits + 4.5 m blast', type: 'AOE', icon: ['flame', 'fire'],
    desc: 'Three blazing swings. The last one smashes down in a huge explosion and leaves the ground burning for 3 seconds.',
    run(c) {
      c.lock(1.65, 0.25); c.sfx('charge');
      c.anim('slashH', { dur: 0.45, onEnd: () => c.anim('slashBack', { dur: 0.45, onEnd: () => c.anim('slam', { dur: 0.75 }) }) });
      const swing = (t, dir) => c.at(t, () => { c.deal(c.arc(c.cx, c.cz, c.yaw, 200, c.A(3.4)), 1.3, { kb: 5 }); c.slash({ span: 210, r0: 0.9, r1: c.A(3.4), dur: 0.36, dir, cols: C.fire, a: 1.3 }); c.burst('fire', ...c.fwd(1.8, c.yaw, c.cx, c.cz).flatMap((v, i) => i ? [0.5, v] : [v]), { n: 8 }); c.sfx('heavyslash'); c.shake(0.3); });
      swing(0.22, 1); swing(0.67, -1);
      c.at(1.38, () => {
        const [x, z] = c.fwd(1.6, c.yaw, c.cx, c.cz), r = c.A(4.5);
        c.deal(c.circle(x, z, r), 3.4, { kb: 12, up: 6, heavy: true, from: [x, z] });
        c.boom(x, z, r, { cols: C.fire, shake: 0.8 }); c.fx.pillar({ x, z, r: 1.3, h: 9, dur: 0.6, col: '#ff7a1a', rim: '#fff0a0' });
        c.stop(0.08); c.flash('#ffb060', 0.25); c.sfx('explode');
        c.zone({ x, z, r: r * 0.85, dur: 3, every: 0.5, mul: 0.3, elem: 'fire', kind: 'fire', cols: C.fire });
      });
    } }),

  // ===== Katana: speed, precision, bleeding, petals =====
  quickdraw: ab({ name: 'Quickdraw', slot: 'E', elem: 'bleed', cd: 5, mul: 1.9, aoe: '7 m line', type: 'Line', icon: ['draw', 'bleed'],
    desc: 'Draw and cut faster than the eye can see. A thin line of cuts appears 7 m ahead and bursts a moment later, making peas bleed.',
    run(c) {
      const [ex, ez] = c.reach(...c.fwd(c.L(3.5))), [lx, lz] = c.fwd(c.L(7));
      c.anim('iaido', { dur: 0.42 }); c.dash(ex, ez, 0.1); c.iframes(0.2); c.lock(0.4, 0); c.sfx('katana');
      let marked = [];
      c.at(0.14, () => { c.streak(c.x, c.z, lx, lz, { w: 0.7, dur: 0.6, a: 2 }); marked = c.line(c.x, c.z, lx, lz, c.A(1.7)); c.burst('petals', ex, 0.5, ez, { n: 8 }); });
      c.at(0.5, () => {
        for (const e of marked) { c.slash({ x: e.x, z: e.z, yaw: c.yaw + 1.2, span: 120, r0: 0.2, r1: 1.4, dur: 0.25, dir: 1, roll: 0.7, y: 1 }); c.slash({ x: e.x, z: e.z, yaw: c.yaw - 1.2, span: 120, r0: 0.2, r1: 1.4, dur: 0.25, dir: -1, roll: -0.7, y: 1 }); c.burst('petals', e.x, 0.8, e.z, { n: 5 }); }
        c.deal(marked.filter(e => e.st !== 'dead'), 1.9, { kb: 3, crit: 0.15 }); if (marked.length) { c.sfx('slash'); c.shake(0.25); }
      });
    } }),
  thousand_cuts: ab({ name: 'Thousand Cuts', slot: 'R', elem: 'bleed', cd: 10, mul: 0.5, aoe: 'Cone 4.5 m · 8 hits', type: 'AOE', icon: ['cuts', 'bleed'],
    desc: 'Eight blindingly fast cuts in a cone in front of you. Every cut makes the peas bleed more.',
    run(c) {
      c.lock(0.95, 0.15); c.sfx('katana');
      const flurry = (i) => { if (i < 4) c.anim('flurry', { dur: 0.22, mirror: i % 2 === 1, onEnd: () => flurry(i + 1) }); };
      flurry(0);
      c.every(0.06, 0.1, 8, i => {
        const a = c.yaw + (c.R() - 0.5) * 1.5, d = 1.5 + c.R() * 2.2, x = c.cx + Math.sin(a) * d, z = c.cz + Math.cos(a) * d;
        c.slash({ x, z, yaw: a + Math.PI / 2, span: 140, r0: 0.3, r1: 1.7, dur: 0.2, roll: (c.R() - 0.5) * 2.4, y: 1, dir: i % 2 ? 1 : -1, a: 1.5 });
        c.deal(c.arc(c.cx, c.cz, c.yaw, 110, c.A(4.5)), 0.5, { kb: 1.5, crit: 0.1 });
        if (i % 2 === 0) c.sfx('slash', null, null, 0.6);
        c.burst('petals', x, 0.6, z, { n: 2 });
      });
      c.at(0.86, () => { c.shake(0.3); c.burst('petals', c.cx, 1, c.cz, { n: 14 }); });
    } }),
  shadow_step: ab({ name: 'Shadow Step', slot: 'T', elem: 'bleed', cd: 15, mul: 2.4, aoe: '5 targets in 9 m', type: 'Multi target', icon: ['step', 'bleed'],
    desc: 'Teleport behind up to 5 peas, one after another, and cut each one with a guaranteed bleeding critical strike.',
    run(c) {
      const T = c.nearest(c.x, c.z, c.L(9), 5); c.iframes(0.25 * Math.max(1, T.length) + 0.3); c.lock(0.25 * Math.max(1, T.length) + 0.2, 0);
      if (!T.length) { const [ex, ez] = c.reach(...c.fwd(6)); c.anim('dash', { dur: 0.3 }); c.dash(ex, ez, 0.15); c.streak(c.x, c.z, ex, ez, { w: 1 }); return; }
      T.forEach((e, i) => c.at(i * 0.25, () => {
        const ox = c.cx, oz = c.cz, dx = e.x - ox, dz = e.z - oz, d = Math.hypot(dx, dz) || 1, bx = e.x + dx / d * 1.3, bz = e.z + dz / d * 1.3;
        const [tx, tz] = c.reach(bx, bz, e.x, e.z); const yaw = Math.atan2(e.x - tx, e.z - tz);
        c.burst('petals', ox, 0.6, oz, { n: 10 }); c.fx.burst('smoke', ox, 0.2, oz, { n: 4, col: '#2a0a1a' }); c.streak(ox, oz, tx, tz, { w: 0.5, dur: 0.25, a: 1.2 });
        c.tp(tx, tz, yaw); c.anim(i % 2 ? 'slashBack' : 'iaido', { dur: 0.24 });
        c.slash({ x: e.x, z: e.z, yaw: yaw + Math.PI / 2, span: 170, r0: 0.3, r1: 2, dur: 0.26, roll: i % 2 ? 0.6 : -0.6, y: 1.05, a: 1.6 });
        c.deal([e], 2.4, { kb: 5, crit: 1, from: [tx, tz] }); c.sfx('katana'); c.shake(0.3); c.stop(0.04); c.light(e.x, e.z, '#ff6fae', 5, 7, 0.3);
      }));
    } }),

  // ===== Dual Daggers: poison, speed, trickery =====
  venom_flurry: ab({ name: 'Venom Flurry', slot: 'E', elem: 'poison', cd: 5, mul: 0.75, aoe: 'Cone 2.8 m · 4 hits', type: 'Cone', icon: ['claw', 'poison'],
    desc: 'Four lightning-fast stabs that stack deadly poison on the peas in front of you.',
    run(c) {
      c.lock(0.55, 0.3); c.sfx('dagger');
      c.anim('flurry', { dur: 0.26, onEnd: () => c.anim('flurry', { dur: 0.26, mirror: true }) });
      c.every(0.06, 0.13, 4, i => {
        c.deal(c.arc(c.cx, c.cz, c.yaw, 120, c.A(2.8)), 0.75, { kb: 1.5 });
        c.slash({ span: 120, r0: 0.4, r1: c.A(2.4), dur: 0.18, dir: i % 2 ? -1 : 1, roll: (i % 2 ? 0.5 : -0.5), y: 0.95, a: 1.4 });
        c.burst('poison', ...c.fwd(1.6, c.yaw, c.cx, c.cz).flatMap((v, k) => k ? [0.7, v] : [v]), { n: 4 }); c.sfx('stab', null, null, 0.7);
      });
    } }),
  fan_of_knives: ab({ name: 'Fan of Knives', slot: 'R', elem: 'poison', cd: 10, mul: 1.1, aoe: '10 knives · 9 m', type: 'Projectile', icon: ['knives', 'poison'],
    desc: 'Spin and throw ten poisoned knives in every direction. Each knife poisons the first pea it hits.',
    run(c) {
      c.anim('cross', { dur: 0.42 }); c.lock(0.35, 0.4); c.sfx('whoosh');
      c.at(0.14, () => {
        for (let i = 0; i < 10; i++) { const a = c.yaw + i / 10 * TAU; c.proj({ vis: 'knife', wid: 'daggers', yaw: a, speed: 20, range: c.L(9), r: 0.8, mul: 1.1, kb: 2, y: 0.9, spin: 0, grip: 0.3, scale: 0.9, tipLen: 0.8, sparks: false }); }
        c.ring(c.cx, c.cz, 2.5, { dur: 0.3 }); c.burst('poison', c.cx, 0.5, c.cz, { n: 8 }); c.sfx('throw');
      });
    } }),
  toxic_vanish: ab({ name: 'Toxic Vanish', slot: 'T', elem: 'poison', cd: 15, mul: 0.45, aoe: '4 m cloud · 4 s', type: 'AOE', icon: ['cloud', 'poison'],
    desc: 'Drop a smoke bomb: a big poison cloud chokes the peas for 4 seconds while you vanish. Peas lose track of you and your next hit is a critical strike.',
    run(c) {
      const [bx, bz] = c.reach(...c.fwd(-3.2)); c.anim('dash', { dur: 0.3, mirror: true }); c.dash(bx, bz, 0.22); c.iframes(0.4); c.sfx('poof');
      c.at(0.02, () => {
        c.fx.burst('smoke', c.x, 0.2, c.z, { n: 16, scale: 2, col: '#2f5a24' }); c.burst('poison', c.x, 0.3, c.z, { n: 20, scale: 1.6 }); c.ring(c.x, c.z, c.A(4), { cols: C.poison });
        c.zone({ x: c.x, z: c.z, r: c.A(4), dur: 4, every: 0.5, mul: 0.45, elem: 'poison', kind: 'poison', cols: C.poison, slow: [0.3, 0.6] });
        if (c.own && c.c.vanish) c.c.vanish(3); else if (c.b) c.b.root.userData.vanish = 3;
        c.c.critNext = true;
      });
    } }),

  // ===== Battle Axe: bleeding, spinning, smashing =====
  hatchet_throw: ab({ name: 'Hatchet Throw', slot: 'E', elem: 'bleed', cd: 5, mul: 1.4, aoe: '10 m, comes back', type: 'Projectile', icon: ['axe', 'bleed'],
    desc: 'Throw your axe spinning through the peas. It flies 10 m, then comes back and cuts them again on the way home.',
    run(c) {
      c.anim('throw', { dur: 0.45 }); c.lock(0.45, 0.4); c.sfx('throw');
      c.at(0.22, () => {
        if (c.b) c.b.showWeapon(false);
        const busy = c.c.busyWeapon = (c.c.busyWeapon || 0) + 1;
        c.proj({ vis: 'weapon', speed: 17, range: c.L(10), r: c.A(1.4), mul: 1.4, kb: 4, pierce: true, ret: true, spin: 3.2, y: 1, grip: 0.7, tipLen: 1.5,
          onEnd: () => { c.c.busyWeapon = Math.max(0, (c.c.busyWeapon || 1) - 1); if (c.b && !c.c.busyWeapon) c.b.showWeapon(true); c.sfx('catch'); }, each: (p) => { if (Math.random() < 0.3) c.sfx('whirr', p.x, p.z, 0.25); } });
        void busy;
      });
    } }),
  berserker_spin: ab({ name: 'Berserker Spin', slot: 'R', elem: 'bleed', cd: 10, mul: 0.55, aoe: '3.2 m · 2.2 s', type: 'AOE', icon: ['tornado', 'bleed'],
    desc: 'Go berserk and spin with your axe for 2 seconds while you keep moving. Every turn cuts all peas around you.',
    run(c) {
      c.lock(2.25, 0.75); c.sfx('whoosh');
      const spin = (i) => { if (i < 4) c.anim('spin', { dur: 0.55, onEnd: () => spin(i + 1) }); };
      spin(0);
      c.every(0.15, 0.25, 8, i => {
        const r = c.A(3.2); c.deal(c.circle(c.cx, c.cz, r), 0.55, { kb: 3 });
        if (i % 2 === 0) { c.slash({ span: 360, r0: 1.1, r1: r, dur: 0.32, y: 0.85, sweep: 0.45 }); c.sfx('slash', null, null, 0.6); }
        c.burst('bleed', c.cx, 0.9, c.cz, { n: 3 }); c.fx.burst('dust', c.cx, 0, c.cz, { n: 3 });
      });
    } }),
  earthshatter_leap: ab({ name: 'Earthshatter Leap', slot: 'T', elem: 'bleed', cd: 15, mul: 4.0, aoe: '4.5 m landing', type: 'AOE', icon: ['leap', 'bleed'],
    desc: 'Leap high into the air and crash down where you aim. The ground shatters, peas around you are stunned and thrown away.',
    run(c) {
      const [tx, tz] = c.aim(c.L(9), 2); c.face(Math.atan2(tx - c.x, tz - c.z));
      c.anim('jump', { dur: 0.72 }); c.leap(tx, tz, 0.6, 4); c.iframes(0.7); c.lock(0.8, 0); c.sfx('jump');
      c.fx.decal({ x: tx, z: tz, r: c.A(4.5), dur: 0.55, col: '#ff3a3a' });
      c.at(0.6, () => {
        const r = c.A(4.5); c.deal(c.circle(tx, tz, r), 4.0, { kb: 11, up: 7, stun: 1.2, heavy: true, from: [tx, tz] });
        c.boom(tx, tz, r, { cols: C.bleed, shake: 0.9, dome: false }); c.burst('debris', tx, 0, tz, { n: 18, scale: 1.4 }); c.burst('dust', tx, 0, tz, { n: 14, scale: 1.6 });
        const pts = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, rr = r * (0.55 + c.R() * 0.4); pts.push([tx + Math.cos(a) * rr, tz + Math.sin(a) * rr]); }
        c.spikes(pts, { col: '#4a3a3a', glow: '#ff3a3a', h: 1.5, r: 0.45, dur: 1.2 });
        c.stop(0.09); c.sfx('slam'); c.flash('#ff8080', 0.2);
      });
    } }),

  // ===== Spear: reach, lightning =====
  piercing_thrust: ab({ name: 'Piercing Thrust', slot: 'E', elem: 'shock', cd: 5, mul: 1.7, aoe: '6.5 m line', type: 'Line', icon: ['thrust', 'shock'],
    desc: 'Lunge forward with a crackling thrust that pierces through a whole line of peas and shocks them.',
    run(c) {
      const [ex, ez] = c.reach(...c.fwd(c.L(2.2))), [lx, lz] = c.fwd(c.L(6.5));
      c.anim('thrust', { dur: 0.4 }); c.dash(ex, ez, 0.14); c.lock(0.4, 0); c.sfx('spear');
      c.at(0.17, () => {
        c.streak(c.x, c.z, lx, lz, { w: 1.1, dur: 0.35, a: 2 }); c.fx.bolt({ x: ex, y: 1, z: ez }, { x: lx, y: 1, z: lz }, { cols: C.shock, w: 0.25, dur: 0.22 });
        c.deal(c.line(c.x, c.z, lx, lz, c.A(1.6)), 1.7, { kb: 6, from: [c.x, c.z] }); c.burst('shock', lx, 1, lz, { n: 6 }); c.shake(0.25); c.sfx('zap');
      });
    } }),
  lightning_javelin: ab({ name: 'Lightning Javelin', slot: 'R', elem: 'shock', cd: 10, mul: 2.0, aoe: '14 m + chains to 5', type: 'Projectile', icon: ['bolt', 'shock'],
    desc: 'Hurl a lightning javelin. The first pea it hits explodes in lightning that jumps to 5 more peas nearby.',
    run(c) {
      c.anim('throw', { dur: 0.45 }); c.lock(0.45, 0.3); c.sfx('throw');
      c.at(0.22, () => {
        if (c.b) c.b.showWeapon(false);
        c.at(0.55, () => { if (c.b) c.b.showWeapon(true); });
        c.proj({ vis: 'weapon', speed: 28, range: c.L(14), r: 0.9, mul: 2.0, kb: 6, y: 1.1, grip: 1.4, tipLen: 2.4, stun: 0.5,
          onHit: (e, p) => {
            c.boom(e.x, e.z, 2, { cols: C.shock, dome: false, shake: 0.35 }); c.sfx('thunder');
            const hit = new Set([e.id]); let from = e;
            for (let k = 0; k < 5; k++) c.at(c.T + 0.08 * (k + 1), () => {
              const nx = c.nearest(from.x, from.z, c.A(6.5), 1, hit)[0]; if (!nx) return; hit.add(nx.id);
              c.fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: C.shock, w: 0.3, dur: 0.3 });
              c.deal([nx], 1.2, { kb: 2, stun: 0.5, from: [from.x, from.z] }); c.burst('shock', nx.x, 1, nx.z, { n: 5 }); c.sfx('zap', nx.x, nx.z, 0.7); from = nx;
            });
          } });
      });
    } }),
  storm_vault: ab({ name: 'Storm Vault', slot: 'T', elem: 'shock', cd: 15, mul: 1.6, aoe: '8 m · 6 bolts', type: 'AOE', icon: ['storm', 'shock'],
    desc: 'Vault into the sky on your spear and land where you aim. Six lightning bolts strike down around you as you land.',
    run(c) {
      const [tx, tz] = c.aim(c.L(8), 1.5); c.face(Math.atan2(tx - c.x, tz - c.z));
      c.anim('jump', { dur: 0.7 }); c.leap(tx, tz, 0.58, 4.5); c.iframes(0.65); c.lock(0.75, 0); c.sfx('jump');
      c.at(0.58, () => { c.deal(c.circle(tx, tz, c.A(2.6)), 1.6, { kb: 7, up: 4, from: [tx, tz] }); c.boom(tx, tz, c.A(2.6), { cols: C.shock, shake: 0.5 }); c.sfx('slam'); });
      c.every(0.66, 0.15, 6, i => {
        const a = c.R() * TAU, d = 1.5 + c.R() * c.A(3.4), x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d;
        c.fx.bolt({ x: x + rand(-1, 1), y: 12, z: z - 2 }, { x, y: 0, z }, { cols: C.shock, w: 0.55, dur: 0.3 }); c.ring(x, z, c.A(2.1), { cols: C.shock, dur: 0.35 });
        c.burst('shock', x, 0.3, z, { n: 8 }); c.deal(c.circle(x, z, c.A(2.1)), 1.6, { kb: 4, stun: 0.6, from: [x, z] }); c.sfx('thunder', x, z, 0.8); c.shake(0.25);
        if (i === 0) c.flash('#fff8c0', 0.25);
      });
    } }),

  // ===== War Hammer: shockwaves, stuns =====
  stomp_shock: ab({ name: 'Stomp Shock', slot: 'E', elem: 'normal', cd: 5, mul: 1.6, aoe: '4 m ring', type: 'AOE', icon: ['shock'],
    desc: 'Smash the hammer into the ground. A golden shockwave rolls out 4 m and stuns every pea it touches.',
    run(c) {
      c.anim('slam', { dur: 0.62 }); c.lock(0.62, 0); c.sfx('charge');
      c.at(0.38, () => {
        const [x, z] = c.fwd(1.2, c.yaw, c.cx, c.cz), r = c.A(4);
        c.deal(c.circle(x, z, r), 1.6, { kb: 7, up: 3, stun: 0.9, heavy: true, from: [x, z] }); c.ring(x, z, r, { dur: 0.45 }); c.ring(x, z, r * 0.6, { dur: 0.3 });
        c.burst('dust', x, 0, z, { n: 12, scale: 1.3 }); c.burst('debris', x, 0, z, { n: 8 }); c.burst('sparks', x, 0.3, z, { n: 12 });
        c.light(x, z, '#ffd23a', 6, 9, 0.4); c.shake(0.55); c.stop(0.06); c.sfx('slam');
      });
    } }),
  seismic_line: ab({ name: 'Seismic Line', slot: 'R', elem: 'normal', cd: 10, mul: 1.8, aoe: '3 slams · 8 m', type: 'Line', icon: ['quake'],
    desc: 'Pound the ground and send three exploding quakes forward in a line. Each quake bursts with rocks and stuns.',
    run(c) {
      c.anim('heavy', { dur: 0.72 }); c.lock(0.72, 0); c.sfx('charge');
      const hit = new Set();
      c.every(0.42, 0.17, 3, i => {
        const [x, z] = c.fwd(c.L(2.4 + i * 2.6)); if (c.w.map && c.w.map.sample(x, z) < 0) return;
        const r = c.A(2.3), pts = []; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + c.R(), rr = c.R() * r * 0.8; pts.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr]); }
        c.spikes(pts, { col: '#5a4a3a', glow: '#ffd23a', h: 1.3 + i * 0.3, r: 0.4, dur: 0.9 }); c.ring(x, z, r, { dur: 0.4 });
        c.burst('debris', x, 0, z, { n: 10 }); c.burst('dust', x, 0, z, { n: 8 }); c.light(x, z, '#ffd23a', 5, 7, 0.35);
        c.deal(c.circle(x, z, r).filter(e => !hit.has(e.id + ':' + i) && hit.add(e.id + ':' + i)), 1.8, { kb: 6, up: 5, stun: 0.6, from: [x, z] }); c.shake(0.4); c.sfx('slam', x, z, 0.8);
      });
    } }),
  gravity_well: ab({ name: 'Gravity Well', slot: 'T', elem: 'void', cd: 15, mul: 4.0, aoe: '6 m pull · 4.5 m blast', type: 'AOE', icon: ['vortex', 'void'],
    desc: 'Open a gravity vortex where you aim. It pulls the peas together for 1.5 seconds, then implodes in a crushing blast that stuns them.',
    run(c) {
      const [x, z] = c.aim(c.L(7), 0); c.anim('raise', { dur: 0.5, onEnd: () => c.anim('slam', { dur: 0.6 }) }); c.lock(1.1, 0.3); c.sfx('vortex');
      const cols = ['#ffffff', '#ffd23a', '#7a3aff'];
      c.fx.decal({ x, z, r: c.A(6), dur: 1.5, col: '#b46bff' });
      c.at(0.1, () => { c.fx.dome({ x, y: 0.5, z, r0: c.A(5), r1: 0.8, dur: 1.5, col: '#7a3aff', rim: '#ffd23a', squash: 0.8, a: 0.55 }); c.fx.orb({ x, y: 1, z, r: 0.6, col: '#2a0a4a', rim: '#ffd23a', dur: 1.5 }); });
      c.zone({ x, z, r: c.A(6), dur: 1.5, every: 0.25, mul: 0.22, elem: 'void', kind: 'void', pull: 5, cols });
      c.at(1.55, () => {
        const r = c.A(4.5); c.deal(c.circle(x, z, r), 4.0, { kb: 10, up: 6, stun: 1.5, heavy: true, from: [x, z], elem: 'void' });
        c.boom(x, z, r, { cols, shake: 0.9 }); c.burst('sparks', x, 1, z, { n: 20, cols }); c.stop(0.09); c.flash('#ffe8a0', 0.2); c.sfx('explode');
      });
    } }),

  // ===== Scythe: big reaping sweeps, souls, life steal =====
  reap: ab({ name: 'Reap', slot: 'E', elem: 'void', cd: 5, mul: 1.6, aoe: '270° · 3.8 m', type: 'AOE', icon: ['scythe', 'void'],
    desc: 'A huge 270° reaping sweep. You heal a little for every pea you cut.',
    run(c) {
      c.anim('reap', { dur: 0.52 }); c.lock(0.5, 0.2); c.sfx('scythe');
      c.at(0.24, () => {
        const L = c.deal(c.arc(c.cx, c.cz, c.yaw, 270, c.A(3.8)), 1.6, { kb: 6 });
        c.slash({ span: 280, r0: 1.2, r1: c.A(3.8), dur: 0.38, y: 0.9, a: 1.3 }); c.burst('souls', c.cx, 0.5, c.cz, { n: 3 });
        if (L.length) { c.heal(0.02 * Math.min(5, L.length)); c.fx.burst('heal', c.cx, 0.5, c.cz, { n: 4 }); }
        c.shake(0.25); c.sfx('slash');
      });
    } }),
  soul_harvest: ab({ name: 'Soul Harvest', slot: 'R', elem: 'void', cd: 10, mul: 1.8, aoe: '7 m circle · 8 targets', type: 'AOE', icon: ['souls', 'void'],
    desc: 'Mark up to 8 peas around you and rip their souls out. The souls fly back to you and heal you.',
    run(c) {
      c.anim('raise', { dur: 0.6 }); c.lock(0.7, 0.2); c.sfx('souls');
      const T = c.nearest(c.x, c.z, c.A(7), 8);
      c.ring(c.x, c.z, c.A(7), { dur: 0.6, cols: C.void });
      for (const e of T) { c.fx.decal({ x: e.x, z: e.z, r: 0.9, dur: 0.45, col: '#b46bff' }); c.fx.spawn({ x: e.x, y: 2.1 * (e.scale || 1), z: e.z, life: 0.5, s0: 0.7, s1: 0.4, col: '#c98aff', f: PF.soul, rot: 0 }); }
      c.at(0.48, () => {
        c.deal(T.filter(e => e.st !== 'dead'), 1.8, { kb: 2, up: 2 });
        for (const e of T) {
          c.burst('souls', e.x, 0.6, e.z, { n: 3 });
          for (let k = 0; k < 3; k++) { const dx = c.cx - e.x, dz = c.cz - e.z; c.fx.spawn({ x: e.x, y: 1.2, z: e.z, vx: dx * 1.6 + rand(-2, 2), vy: rand(1, 3), vz: dz * 1.6 + rand(-2, 2), life: 0.62, s0: 0.45, s1: 0.2, col: k ? '#c98aff' : '#7dff9a', f: PF.soul, rot: 0, drag: 0.3 }); }
        }
        if (T.length) { c.at(1.1, () => { c.heal(0.04 * T.length); c.fx.burst('heal', c.cx, 0.6, c.cz, { n: 10 }); c.sfx('heal'); }); }
        c.shake(0.3); c.sfx('void');
      });
    } }),
  death_spiral: ab({ name: 'Death Spiral', slot: 'T', elem: 'void', cd: 15, mul: 0.95, aoe: 'Spiral to 7 m', type: 'AOE', icon: ['spiral', 'void'],
    desc: 'Throw your scythe in a spinning spiral that grows around you, slicing every pea it passes, then catch it again.',
    run(c) {
      c.anim('throw', { dur: 0.45 }); c.lock(0.45, 0.6); c.sfx('throw');
      c.at(0.2, () => {
        if (c.b) c.b.showWeapon(false);
        const W = WEAPONS[c.c.wid], g = new THREE.Group(), w = W.build(); w.rotation.set(Math.PI / 2, 0, 0); w.position.z = -0.9; g.add(w); c.w.stage.scene.add(g);
        const tr = c.fx.trail(c.cols, 0.22), a0 = c.yaw, last = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3();
        c.tick(1.8, (dt, k, t) => {
          const ang = a0 + k * TAU * 2, rad = k < 0.8 ? 1.2 + k / 0.8 * c.A(5.8) : c.A(7) * (1 - (k - 0.8) / 0.2), x = c.cx + Math.sin(ang) * rad, z = c.cz + Math.cos(ang) * rad;
          g.position.set(x, 1, z); g.rotation.y = t * 20; g.updateMatrixWorld(true);
          A.set(0, 0.3, 0).applyMatrix4(w.matrixWorld); B.set(0, 1.9, 0).applyMatrix4(w.matrixWorld); tr.sink(0, A, B);
          for (const e of c.circle(x, z, 1.9)) { const lt = last.get(e.id) ?? -9; if (t - lt < 0.3) continue; last.set(e.id, t); c.deal([e], 0.95, { kb: 3, from: [c.cx, c.cz] }); c.fx.burst('hit', e.x, 1, e.z, { cols: c.cols, scale: 0.7 }); }
          if (Math.random() < 0.4) c.burst('souls', x, 0.5, z, { n: 1 });
          if (k >= 1) { g.removeFromParent(); tr.sink(-1); setTimeout(() => c.fx.removeTrail(tr), 400); if (c.b) c.b.showWeapon(true); c.sfx('catch'); }
        }).kill = () => { g.removeFromParent(); c.fx.removeTrail(tr); if (c.b) c.b.showWeapon(true); };
      });
    } }),

  // ===== Crystal Sword: ice, slows, freezes, shatters =====
  frost_slash: ab({ name: 'Frost Slash', slot: 'E', elem: 'ice', cd: 5, mul: 1.5, aoe: 'Cone 5 m', type: 'AOE', icon: ['frost', 'ice'],
    desc: 'Slash a freezing cone of ice crystals in front of you. Peas are chilled and slowed for 3 seconds.',
    run(c) {
      c.anim('slashH', { dur: 0.42 }); c.lock(0.4, 0.2); c.sfx('ice');
      c.at(0.2, () => {
        const r = c.A(5); c.deal(c.arc(c.cx, c.cz, c.yaw, 80, r), 1.5, { kb: 3, slow: [0.5, 3] });
        c.slash({ span: 150, r0: 0.8, r1: c.A(2.8), dur: 0.3 });
        for (let i = 0; i < 14 * c.fx.q + 4; i++) { const a = c.yaw + (c.R() - 0.5) * 1.3, v = rand(9, 16); c.fx.spawn({ x: c.cx, y: 0.9, z: c.cz, vx: Math.sin(a) * v, vy: rand(-1, 2), vz: Math.cos(a) * v, life: r / v, s0: rand(0.18, 0.32), s1: 0.05, col: c.R() < 0.5 ? '#dff8ff' : '#8ae8ff', f: PF.shard, drag: 0.5, vr: rand(-8, 8) }); }
        const pts = []; for (let k = 0; k < 6; k++) { const a = c.yaw + (k / 5 - 0.5) * 1.2, d = r * (0.55 + c.R() * 0.35); pts.push([c.cx + Math.sin(a) * d, c.cz + Math.cos(a) * d]); }
        c.spikes(pts, { col: '#bfefff', glow: '#8ae8ff', h: 0.9, r: 0.22, dur: 0.8, stagger: 0.03 }); c.shake(0.2); c.sfx('slash');
      });
    } }),
  crystal_spikes: ab({ name: 'Crystal Spikes', slot: 'R', elem: 'ice', cd: 10, mul: 2.0, aoe: '4.5 m circle', type: 'AOE', icon: ['spikes', 'ice'],
    desc: 'Plunge the sword into the ground. Three rings of giant crystal spikes burst out around you and freeze the peas solid.',
    run(c) {
      c.anim('plant', { dur: 0.6 }); c.lock(0.7, 0); c.sfx('charge');
      c.every(0.3, 0.1, 3, i => {
        const r = c.A(1.5 + i * 1.5), n = 8 + i * 5, pts = [];
        for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.3; pts.push([c.cx + Math.cos(a) * r, c.cz + Math.sin(a) * r]); }
        c.spikes(pts, { col: '#cff6ff', glow: '#6ad8ff', h: 1.4 + i * 0.4, r: 0.32, dur: 1.4 - i * 0.1, stagger: 0.008 });
        c.ring(c.cx, c.cz, r + 0.5, { dur: 0.35 }); c.burst('ice', c.cx, 0.3, c.cz, { n: 6, scale: 1 + i * 0.4 }); c.sfx('ice', null, null, 0.8);
        if (i === 2) { c.deal(c.circle(c.cx, c.cz, c.A(4.6)), 2.0, { kb: 2, freeze: 1.6, up: 2 }); c.shake(0.45); c.light(c.cx, c.cz, '#8ae8ff', 6, 10, 0.5); }
      });
    } }),
  shatter_prison: ab({ name: 'Shatter Prison', slot: 'T', elem: 'ice', cd: 15, mul: 1.2, aoe: '4 m circle', type: 'AOE', icon: ['prison', 'ice'],
    desc: 'Encase the peas where you aim in ice for 2 seconds. Then the ice shatters and deals huge damage to everything inside.',
    run(c) {
      const [x, z] = c.aim(c.L(8), 0); c.anim('raise', { dur: 0.5 }); c.lock(0.55, 0.3); c.sfx('ice');
      c.fx.decal({ x, z, r: c.A(4), dur: 0.35, col: '#8ae8ff' });
      let T = [];
      c.at(0.35, () => {
        T = c.circle(x, z, c.A(4)); c.deal(T, 1.2, { kb: 0, freeze: 2.2 });
        for (const e of T) { const pts = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; pts.push([e.x + Math.cos(a) * 0.7 * (e.scale || 1), e.z + Math.sin(a) * 0.7 * (e.scale || 1)]); } c.spikes(pts, { col: '#e0faff', glow: '#8ae8ff', h: 1.7 * (e.scale || 1), r: 0.3, dur: 1.5, stagger: 0.01 }); }
        c.ring(x, z, c.A(4), { dur: 0.5 }); c.burst('ice', x, 0.5, z, { n: 14, scale: 1.4 }); c.sfx('freeze');
      });
      c.at(1.65, () => {
        c.deal(T.filter(e => e.st !== 'dead'), 3.2, { kb: 7, up: 5, heavy: true, from: [x, z] });
        for (const e of T) c.burst('ice', e.x, 1, e.z, { n: 10, scale: 1.2 });
        c.boom(x, z, c.A(4), { cols: C.ice, type: 'ice', shake: 0.6 }); c.stop(0.07); c.sfx('shatter'); c.flash('#e0faff', 0.2);
      });
    } }),

  // ===== Energy Blade: pure plasma, speed, novas =====
  plasma_slash: ab({ name: 'Plasma Slash', slot: 'E', elem: 'void', cd: 5, mul: 1.0, aoe: '3.5 m arc + blast', type: 'AOE', icon: ['plasma', 'void'],
    desc: 'A plasma slash that leaves a glowing crescent hanging in the air. A second later the crescent explodes.',
    run(c) {
      c.anim('slashH', { dur: 0.4 }); c.lock(0.4, 0.3); c.sfx('energy');
      c.at(0.2, () => {
        const r = c.A(3.5), x = c.cx, z = c.cz, yaw = c.yaw;
        c.deal(c.arc(x, z, yaw, 170, r), 1.0, { kb: 3 });
        c.slash({ x, z, yaw, span: 170, r0: 1.2, r1: r, dur: 1.05, sym: true, sweep: 0.001, a: 1.25 });
        c.at(c.T + 0.95, () => {
          for (let k = -1; k <= 1; k++) { const a = yaw + k * 0.9, px = x + Math.sin(a) * r * 0.8, pz = z + Math.cos(a) * r * 0.8; c.burst('explosion', px, 0.6, pz, { cols: c.cols, scale: 0.8 }); c.ring(px, pz, c.A(2), { dur: 0.3 }); }
          c.deal(c.arc(x, z, yaw, 200, r + 1), 1.6, { kb: 8, up: 3, elem: 'blast', from: [x, z] }); c.shake(0.4); c.sfx('explode', x, z, 0.7); c.light(x, z, c.cols[1], 6, 10, 0.4);
        });
      });
    } }),
  photon_dash: ab({ name: 'Photon Dash', slot: 'R', elem: 'void', cd: 10, mul: 1.4, aoe: '3 dashes · 4.5 m', type: 'Line', icon: ['zigzag', 'void'],
    desc: 'Three zig-zag light-speed dashes. Every dash cuts through the peas in its path and leaves a glowing trail.',
    run(c) {
      c.iframes(0.6); c.lock(0.6, 0); c.sfx('dash');
      let px = c.x, pz = c.z;
      c.every(0, 0.17, 3, i => {
        const a = c.yaw + (i % 2 ? 0.62 : -0.62), [tx, tz] = c.reach(px + Math.sin(a) * c.L(4.5), pz + Math.cos(a) * c.L(4.5), px, pz);
        c.face(a); c.anim('dash', { dur: 0.17, mirror: i % 2 === 1 }); c.dash(tx, tz, 0.11);
        c.streak(px, pz, tx, tz, { w: 1.3, dur: 0.5, a: 2 }); c.deal(c.line(px, pz, tx, tz, c.A(2)), 1.4, { kb: 5, from: [px, pz] });
        c.burst('magic', tx, 0.6, tz, { n: 6 }); c.sfx('slash', tx, tz, 0.7); px = tx; pz = tz;
        if (i === 2) c.slash({ x: tx, z: tz, yaw: a, span: 200, r0: 0.6, r1: 2.6, dur: 0.3, dir: -1 });
      });
    } }),
  nova_burst: ab({ name: 'Nova Burst', slot: 'T', elem: 'blast', cd: 15, mul: 4.2, aoe: '7 m circle', type: 'AOE', icon: ['nova', 'void'],
    desc: 'Gather energy for half a second, then explode in a giant nova that blasts every pea within 7 m away.',
    run(c) {
      c.anim('raise', { dur: 0.6, hold: true }); c.lock(0.95, 0); c.iframes(0.95); c.sfx('charge');
      c.tick(0.5, (dt) => { for (let i = 0; i < 3; i++) { const a = rand(0, TAU), r = rand(3, 6); c.fx.spawn({ x: c.cx + Math.cos(a) * r, y: rand(0.3, 2), z: c.cz + Math.sin(a) * r, vx: -Math.cos(a) * r * 2, vz: -Math.sin(a) * r * 2, vy: 0, life: 0.45, s0: 0.25, s1: 0.05, col: c.cols[i % 3], f: PF.spark, st: 0.05 }); } });
      c.at(0.08, () => c.fx.orb({ x: c.cx, y: 1.1, z: c.cz, r: 0.7, col: c.cols[1], rim: '#ffffff', dur: 0.45 }));
      c.at(0.55, () => {
        if (c.b) c.b.stopAct();
        const r = c.A(7); c.deal(c.circle(c.cx, c.cz, r), 4.2, { kb: 13, up: 6, heavy: true });
        c.boom(c.cx, c.cz, r, { shake: 1 }); c.ring(c.cx, c.cz, r * 1.15, { dur: 0.7 }); c.fx.pillar({ x: c.cx, z: c.cz, r: 2, h: 10, dur: 0.5, col: c.cols[1], rim: '#ffffff' });
        c.stop(0.1); c.flash('#ffd0ff', 0.35); c.sfx('nova');
      });
    } }),

  // ===== Venom Whip: reach, pulls, poison =====
  venom_lash: ab({ name: 'Venom Lash', slot: 'E', elem: 'poison', cd: 5, mul: 1.7, aoe: '8 m line · pulls', type: 'Line', icon: ['whip', 'poison'],
    desc: 'Crack the whip 8 m forward. Every pea on the line is poisoned and yanked toward you.',
    run(c) {
      const [lx, lz] = c.reach(...c.fwd(c.L(8)));
      c.anim('slashV', { dur: 0.42 }); c.lock(0.42, 0); c.sfx('whoosh');
      c.at(0.23, () => {
        const x0 = c.cx, z0 = c.cz, dx = lx - x0, dz = lz - z0, L = Math.hypot(dx, dz) || 1, sx = -dz / L, sz = dx / L;
        // the lash: a wave of short streaks that ends in a crack
        let px = x0, pz = z0;
        for (let i = 1; i <= 8; i++) { const k = i / 8, w = Math.sin(k * Math.PI * 2.5) * 0.45 * (1 - k * 0.5), x = x0 + dx * k + sx * w, z = z0 + dz * k + sz * w; c.streak(px, pz, x, z, { w: 0.5, dur: 0.34, a: 2, y: 0.95 - (i - 1) / 8 * 0.5, y1: 0.95 - k * 0.5 }); px = x; pz = z; }
        c.burst('sparks', lx, 0.5, lz, { n: 12 }); c.burst('poison', lx, 0.4, lz, { n: 10 }); c.ring(lx, lz, c.A(1.4), { dur: 0.3 });
        c.deal(c.line(x0, z0, lx, lz, c.A(1.8)), 1.7, { kb: -6, from: [x0, z0] });
        c.sfx('crack', lx, lz); c.shake(0.25);
      });
    } }),
  serpent_coil: ab({ name: 'Serpent Coil', slot: 'R', elem: 'poison', cd: 10, mul: 0.9, aoe: '5 m circle · 3 hits', type: 'AOE', icon: ['coil', 'poison'],
    desc: 'Whirl the whip around you three times, lashing every pea within 5 m, then leave a pool of venom that poisons them for 3 seconds.',
    run(c) {
      c.lock(1.15, 0.5); c.sfx('whoosh');
      const spin = i => { if (i < 3) c.anim('spin', { dur: 0.36, onEnd: () => spin(i + 1) }); };
      spin(0);
      c.every(0.14, 0.36, 3, i => {
        const r = c.A(5); c.deal(c.circle(c.cx, c.cz, r), 0.9, { kb: i === 2 ? 6 : 2 });
        c.slash({ span: 360, r0: 1.6, r1: r, dur: 0.34, y: 0.6 + i * 0.18, sweep: 0.5, a: 1.2 }); c.burst('poison', c.cx, 0.6, c.cz, { n: 6 });
        c.sfx('crack', null, null, 0.6); c.shake(0.2);
      });
      c.at(1.1, () => { c.zone({ x: c.cx, z: c.cz, r: c.A(4.5), dur: 3, every: 0.5, mul: 0.3, elem: 'poison', kind: 'poison' }); c.burst('poison', c.cx, 0.3, c.cz, { n: 16, scale: 1.5 }); c.sfx('hiss'); });
    } }),
  viper_strike: ab({ name: 'Viper Strike', slot: 'T', elem: 'poison', cd: 15, mul: 4.0, aoe: '12 m · pierces', type: 'Projectile', icon: ['serpent', 'poison'],
    desc: 'Send a giant venom serpent slithering 12 m forward. It bites through every pea in its path and bursts into a pool of poison at the end.',
    run(c) {
      c.anim('slashV', { dur: 0.48 }); c.lock(0.48, 0.2); c.sfx('hiss');
      c.at(0.24, () => {
        const sn = serpentMesh(c.cols, 1.35), B = sn.userData.body, H = sn.userData.head; let t = 0;
        const [bx, bz] = c.fwd(1.2, c.yaw, c.cx, c.cz); c.burst('poison', bx, 0.3, bz, { n: 12 }); c.burst('dust', bx, 0, bz, { n: 5 });
        c.proj({ mesh: sn, speed: 13, range: c.L(12), r: c.A(1.4), mul: 4.0, kb: 4, up: 3, y: 0, pierce: true, sparks: false,
          each: (p, dt) => {
            t += dt; for (let i = 0; i < B.length; i++) B[i].position.x = Math.sin(t * 15 - i * 0.8) * 0.22 * (0.3 + i / B.length); H.position.x = Math.sin(t * 15 + 0.8) * 0.07;
            if (Math.random() < 0.6 * c.fx.q) c.fx.spawn({ x: p.x + rand(-0.3, 0.3), y: 0.15, z: p.z + rand(-0.3, 0.3), vy: rand(0.3, 1), life: 0.6, s0: 0.25, s1: 0.05, col: Math.random() < 0.5 ? c.cols[1] : '#c8ff6a', f: PF.bubble, drag: 1 });
          },
          onHit: (e) => { c.burst('poison', e.x, 0.8, e.z, { n: 6 }); c.sfx('bite', e.x, e.z, 0.7); },
          onEnd: (p) => { c.zone({ x: p.x, z: p.z, r: c.A(3), dur: 3, every: 0.5, mul: 0.35, elem: 'poison', kind: 'poison' }); c.boom(p.x, p.z, c.A(3), { cols: C.poison, dome: false, shake: 0.35 }); c.sfx('splat', p.x, p.z); } });
      });
    } }),

  // ===== Dragon Claws: speed, burning claw marks, pounces =====
  rending_dash: ab({ name: 'Rending Dash', slot: 'E', elem: 'fire', cd: 5, mul: 1.5, aoe: '2 dashes · 4 m', type: 'Line', icon: ['clawdash', 'fire'],
    desc: 'Two lightning-fast zig-zag dashes. Each one rakes the peas in your path with burning claw marks.',
    run(c) {
      c.iframes(0.42); c.lock(0.4, 0); c.sfx('dash');
      let px = c.x, pz = c.z;
      c.every(0, 0.18, 2, i => {
        const a = c.yaw + (i ? 0.45 : -0.45), [tx, tz] = c.reach(px + Math.sin(a) * c.L(4.2), pz + Math.cos(a) * c.L(4.2), px, pz), sx = Math.cos(a), sz = -Math.sin(a);
        c.face(a); c.anim('double', { dur: 0.18, mirror: i === 1 }); c.dash(tx, tz, 0.12);
        for (const k of [-1, 0, 1]) c.streak(px + sx * k * 0.35, pz + sz * k * 0.35, tx + sx * k * 0.35, tz + sz * k * 0.35, { w: 0.32, dur: 0.5, a: 2.2 });
        c.deal(c.line(px, pz, tx, tz, c.A(2)), 1.5, { kb: 4, from: [px, pz] });
        c.burst('fire', tx, 0.4, tz, { n: 6 }); c.sfx('slash', tx, tz, 0.8); px = tx; pz = tz;
      });
    } }),
  claw_frenzy: ab({ name: 'Claw Frenzy', slot: 'R', elem: 'bleed', cd: 10, mul: 0.8, aoe: 'Cone 3.6 m · 8 hits', type: 'Cone', icon: ['frenzy', 'bleed'],
    desc: 'Go into a frenzy: eight savage claw swipes in front of you, each one making the peas bleed more. The last swipe bursts into flame.',
    run(c) {
      c.lock(1.3, 0.3); c.sfx('claw');
      const fl = i => { if (i < 4) c.anim('flurry', { dur: 0.26, mirror: i % 2 === 1, onEnd: () => fl(i + 1) }); else c.anim('cross', { dur: 0.3 }); };
      fl(0);
      c.every(0.06, 0.13, 8, i => {
        const a = c.yaw + (c.R() - 0.5) * 1.6, d = 1.2 + c.R() * 1.8, x = c.cx + Math.sin(a) * d, z = c.cz + Math.cos(a) * d;
        for (const k of [-1, 0, 1]) c.slash({ x: x + Math.cos(a) * k * 0.28, z: z - Math.sin(a) * k * 0.28, yaw: a + Math.PI / 2, span: 90, r0: 0.25, r1: 1.4, dur: 0.22, roll: i % 2 ? 0.9 : -0.9, y: 1, dir: i % 2 ? 1 : -1, a: 1.4 });
        c.deal(c.arc(c.cx, c.cz, c.yaw, 140, c.A(3.6)), 0.8, { kb: 1.5, elem: i === 7 ? 'fire' : 'bleed' });
        c.burst('bleed', x, 0.9, z, { n: 3 }); if (i % 2 === 0) c.sfx('slash', null, null, 0.6);
      });
      c.at(1.06, () => { const [x, z] = c.fwd(1.8, c.yaw, c.cx, c.cz); c.burst('fire', x, 0.5, z, { n: 16, scale: 1.3 }); c.light(x, z, '#ff8a2a', 6, 8, 0.4); c.shake(0.35); c.sfx('explode', x, z, 0.5); });
    } }),
  dragon_pounce: ab({ name: 'Dragon Pounce', slot: 'T', elem: 'fire', cd: 15, mul: 9, aoe: '4 m landing', type: 'AOE', icon: ['pounce', 'fire'],
    desc: 'Pounce on your target like a dragon (or 8 m ahead) and land in a burst of fire that rakes every pea within 4 m with burning claw marks.',
    run(c) {
      const e = c.tgt ? c.foes().find(f => f.id === c.tgt) : null;
      const [tx, tz] = e && Math.hypot(e.x - c.x, e.z - c.z) < c.L(11) ? c.reach(e.x, e.z) : c.aim(c.L(8), 2);
      c.face(Math.atan2(tx - c.x, tz - c.z));
      c.anim('jump', { dur: 0.62 }); c.leap(tx, tz, 0.5, 3.2); c.iframes(0.6); c.lock(0.7, 0); c.sfx('jump'); c.sfx('dragon', null, null, 0.5);
      c.fx.decal({ x: tx, z: tz, r: c.A(4), dur: 0.5, col: '#ff6a1a' });
      c.tick(0.5, () => { if (Math.random() < 0.8) c.burst('fire', c.cx + rand(-0.3, 0.3), 1, c.cz + rand(-0.3, 0.3), { n: 2 }); });
      c.at(0.5, () => {
        const r = c.A(4), a = c.yaw + 0.6, sx = Math.cos(a), sz = -Math.sin(a);
        c.deal(c.circle(tx, tz, r), 9, { kb: 9, up: 5, heavy: true, from: [tx, tz] });
        c.boom(tx, tz, r, { cols: C.fire, shake: 0.7 });
        for (const k of [-1, 0, 1]) c.streak(tx - Math.sin(a) * r * 0.8 + sx * k * 0.5, tz - Math.cos(a) * r * 0.8 + sz * k * 0.5, tx + Math.sin(a) * r * 0.8 + sx * k * 0.5, tz + Math.cos(a) * r * 0.8 + sz * k * 0.5, { w: 0.45, dur: 0.7, a: 2.2, y: 0.2, cols: C.fire });
        c.burst('fire', tx, 0.3, tz, { n: 24, scale: 1.5 }); c.stop(0.08); c.sfx('explode'); c.flash('#ffb060', 0.2);
      });
    } }),

  // ===== Frostblade: chills, ice spikes, freezing =====
  glacial_lunge: ab({ name: 'Glacial Lunge', slot: 'E', elem: 'ice', cd: 5, mul: 1.5, aoe: '6 m line', type: 'Line', icon: ['icicle', 'ice'],
    desc: 'Lunge 6 m forward over a path of ice. Ice spikes burst up behind you and every pea you pass is chilled and slowed.',
    run(c) {
      const x0 = c.x, z0 = c.z, [ex, ez] = c.reach(...c.fwd(c.L(6))), sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw);
      c.anim('dash', { dur: 0.36 }); c.dash(ex, ez, 0.2); c.iframes(0.3); c.lock(0.32, 0); c.sfx('dash'); c.sfx('ice', null, null, 0.6);
      c.at(0.04, () => c.streak(x0, z0, ex, ez, { w: 1.5, dur: 0.45 }));
      c.every(0.05, 0.025, 7, i => { const k = (i + 1) / 8, x = lerp(x0, ex, k), z = lerp(z0, ez, k), s = i % 2 ? 1 : -1; c.spikes([[x + sx * s * 0.6, z + sz * s * 0.6], [x - sx * s * 0.35, z - sz * s * 0.35]], { col: '#d6f4ff', glow: '#6ad8ff', h: 0.9 + k * 0.5, r: 0.22, dur: 0.9 }); c.burst('ice', x, 0.2, z, { n: 2 }); });
      c.at(0.2, () => { c.deal(c.line(x0, z0, ex, ez, c.A(2.2)), 1.5, { kb: 3, slow: [0.5, 2.5], from: [x0, z0] }); c.slash({ x: ex, z: ez, span: 200, r0: 0.6, r1: c.A(2.4), dur: 0.3, dir: -1 }); c.shake(0.25); c.sfx('slash'); });
    } }),
  frost_nova: ab({ name: 'Frost Nova', slot: 'R', elem: 'ice', cd: 10, mul: 2.2, aoe: '5 m circle', type: 'AOE', icon: ['icenova', 'ice'],
    desc: 'Plant the blade and explode in a ring of frost. Every pea within 5 m is frozen solid for 1.5 seconds.',
    run(c) {
      c.anim('plant', { dur: 0.55 }); c.lock(0.62, 0); c.sfx('charge');
      c.at(0.3, () => {
        const r = c.A(5), x = c.cx, z = c.cz;
        c.deal(c.circle(x, z, r), 2.2, { kb: 3, up: 2, freeze: 1.5 });
        c.ring(x, z, r, { dur: 0.5 }); c.ring(x, z, r * 0.65, { dur: 0.35 });
        c.fx.dome({ x, y: 0, z, r0: 0.6, r1: r * 0.9, dur: 0.45, col: '#9fe8ff', rim: '#ffffff', squash: 0.35, a: 0.8 });
        const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + c.R() * 0.2, rr = r * (0.7 + c.R() * 0.25); pts.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr]); }
        c.spikes(pts, { col: '#d6f4ff', glow: '#6ad8ff', h: 1.5, r: 0.3, dur: 1.5, stagger: 0.006 });
        c.burst('ice', x, 0.4, z, { n: 18, scale: 1.5 }); c.light(x, z, '#9fe8ff', 7, 11, 0.5); c.shake(0.45); c.stop(0.05); c.sfx('freeze'); c.sfx('shatter', null, null, 0.6);
      });
    } }),
  avalanche: ab({ name: 'Avalanche', slot: 'T', elem: 'ice', cd: 15, mul: 2.0, aoe: 'Cone 10 m · 3 waves', type: 'Cone', icon: ['avalanche', 'ice'],
    desc: 'Leap up and slam the ground: three waves of giant ice spikes roll forward in a cone and throw the peas into the air. The last wave freezes them.',
    run(c) {
      const [tx, tz] = c.reach(...c.fwd(c.L(1.6))), yaw = c.yaw;
      c.anim('jump', { dur: 0.6 }); c.leap(tx, tz, 0.48, 2.4); c.iframes(0.55); c.lock(1.0, 0); c.sfx('jump');
      c.at(0.48, () => { c.ring(tx, tz, c.A(2.6), { dur: 0.35 }); c.burst('ice', tx, 0.2, tz, { n: 12 }); c.shake(0.5); c.stop(0.05); c.sfx('slam'); });
      const hit = new Set();
      c.every(0.52, 0.17, 3, i => {
        const d = c.A(2.6 + i * 3), n = 7 + i * 4, pts = [], fx = tx + Math.sin(yaw) * d, fz = tz + Math.cos(yaw) * d;
        for (let k = 0; k < n; k++) { const a = yaw + (k / (n - 1) - 0.5) * 1.25 + (c.R() - 0.5) * 0.08, dd = d + (c.R() - 0.5) * 0.8; pts.push([tx + Math.sin(a) * dd, tz + Math.cos(a) * dd]); }
        c.spikes(pts, { col: '#d6f4ff', glow: '#6ad8ff', h: 1.6 + i * 0.5, r: 0.36 + i * 0.06, dur: 1.2, stagger: 0.01 });
        const L = c.arc(tx, tz, yaw, 76, d + 1.6).filter(e => Math.hypot(e.x - tx, e.z - tz) > d - 2.2 && !hit.has(e.id + ':' + i) && hit.add(e.id + ':' + i));
        c.deal(L, 2.0, { kb: 4, up: 6, freeze: i === 2 ? 1.2 : 0, slow: [0.5, 2], from: [tx, tz] });
        c.burst('ice', fx, 0.3, fz, { n: 10, scale: 1.2 }); c.light(fx, fz, '#9fe8ff', 5, 9, 0.35);
        c.shake(0.35); c.sfx('ice', fx, fz); c.sfx('slam', fx, fz, 0.5);
      });
    } }),

  // ===== Thunder Maul: crushing stuns, lightning =====
  thunderclap: ab({ name: 'Thunderclap', slot: 'E', elem: 'shock', cd: 5, mul: 1.3, aoe: '4 m ring', type: 'AOE', icon: ['clap', 'shock'],
    desc: 'Smash the maul into the ground with a clap of thunder. Peas within 4 m are shocked and stunned.',
    run(c) {
      c.anim('slam', { dur: 0.62 }); c.lock(0.62, 0); c.sfx('charge');
      c.at(0.39, () => {
        const [x, z] = c.fwd(1.3, c.yaw, c.cx, c.cz), r = c.A(4);
        c.deal(c.circle(x, z, r), 1.3, { kb: 6, up: 2, stun: 0.8, heavy: true, from: [x, z] });
        c.ring(x, z, r, { dur: 0.42, cols: C.shock }); c.ring(x, z, r * 0.55, { dur: 0.3 });
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + c.R(); c.fx.bolt({ x, y: 0.3, z }, { x: x + Math.cos(a) * r, y: 0.15, z: z + Math.sin(a) * r }, { cols: C.shock, w: 0.22, dur: 0.22 }); }
        c.burst('shock', x, 0.4, z, { n: 12 }); c.burst('dust', x, 0, z, { n: 10, scale: 1.2 }); c.burst('debris', x, 0, z, { n: 6 });
        c.light(x, z, '#fff04a', 7, 10, 0.35); c.shake(0.55); c.stop(0.06); c.sfx('thunder'); c.sfx('slam', null, null, 0.7);
      });
    } }),
  chain_lightning: ab({ name: 'Chain Lightning', slot: 'R', elem: 'shock', cd: 10, mul: 1.1, aoe: 'Jumps between 7 peas', type: 'Multi target', icon: ['arcs', 'shock'],
    desc: 'Swing the maul upward and release a bolt that jumps between up to 7 peas, shocking and stunning each one.',
    run(c) {
      c.anim('uppercut', { dur: 0.46 }); c.lock(0.5, 0.2); c.sfx('charge');
      c.at(0.24, () => {
        const first = c.nearest(c.cx, c.cz, c.L(9), 1)[0];
        c.sfx('thunder', null, null, 0.7); c.flash('#fff8c0', 0.12);
        if (!first) { const [x, z] = c.fwd(6, c.yaw, c.cx, c.cz); c.fx.bolt({ x: c.cx, y: 2.2, z: c.cz }, { x, y: 0.2, z }, { cols: C.shock, w: 0.4, dur: 0.3 }); c.burst('shock', x, 0.3, z, { n: 8 }); return; }
        const hit = new Set(); let from = { x: c.cx, z: c.cz, y: 2.2 };
        for (let k = 0; k < 7; k++) c.at(c.T + k * 0.07, () => {
          const nx = k === 0 ? first : c.nearest(from.x, from.z, c.A(6.5), 1, hit)[0]; if (!nx) return; hit.add(nx.id);
          c.fx.bolt({ x: from.x, y: from.y, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: C.shock, w: 0.34, dur: 0.3 });
          c.deal([nx], 1.1, { kb: 2, stun: 0.6, from: [from.x, from.z] }); c.burst('shock', nx.x, 1, nx.z, { n: 6 }); c.sfx('zap', nx.x, nx.z, 0.8); from = { x: nx.x, z: nx.z, y: 1 };
        });
      });
    } }),
  storm_hammer: ab({ name: 'Storm Hammer', slot: 'T', elem: 'shock', cd: 15, mul: 3.0, aoe: '4.5 m blast + 4 bolts', type: 'AOE', icon: ['hammerthrow', 'shock'],
    desc: 'Hurl the maul high into the air. It crashes down where you aim with a giant lightning strike, then four more bolts hit the area.',
    run(c) {
      const [tx, tz] = c.aim(c.L(9), 2.5); c.face(Math.atan2(tx - c.x, tz - c.z));
      c.anim('throw', { dur: 0.5 }); c.lock(0.5, 0.2); c.sfx('throw');
      c.at(0.26, () => {
        const real = !c.ghost && c.b;
        if (real) { c.b.showWeapon(false); c.c.busyWeapon = (c.c.busyWeapon || 0) + 1; }
        const g = WEAPONS[c.c.wid].build(), sx = c.cx, sz = c.cz, yaw = Math.atan2(tx - sx, tz - sz); c.w.stage.scene.add(g);
        const tr = c.fx.trail(c.cols, 0.2), A = new THREE.Vector3(), B = new THREE.Vector3();
        c.tick(0.55, (dt, k, t) => {
          const x = lerp(sx, tx, k), z = lerp(sz, tz, k), y = 1.6 + Math.sin(k * Math.PI) * 4.5 - k * 1.2;
          g.position.set(x, y, z); g.rotation.set(t * 14, yaw, 0, 'YXZ'); g.updateMatrixWorld(true);
          A.set(0, 1.1, 0).applyMatrix4(g.matrixWorld); B.set(0, 1.75, 0).applyMatrix4(g.matrixWorld); tr.sink(0, A, B);
          if (Math.random() < 0.6) c.burst('shock', x, y + 1, z, { n: 1 });
          if (k < 1) return;
          g.removeFromParent(); tr.sink(-1); setTimeout(() => c.fx.removeTrail(tr), 400);
          const r = c.A(4.5);
          c.fx.bolt({ x: tx + rand(-1, 1), y: 16, z: tz - 2 }, { x: tx, y: 0, z: tz }, { cols: C.shock, w: 1.1, dur: 0.4 }); c.fx.pillar({ x: tx, z: tz, r: 1.2, h: 14, dur: 0.4, col: '#fff04a', rim: '#ffffff' });
          c.deal(c.circle(tx, tz, r), 3.0, { kb: 9, up: 5, stun: 1.0, heavy: true, from: [tx, tz] });
          c.boom(tx, tz, r, { cols: C.shock, shake: 0.8 }); c.burst('debris', tx, 0, tz, { n: 12 }); c.stop(0.08); c.flash('#fff8c0', 0.3); c.sfx('thunder'); c.sfx('slam');
          c.every(c.T + 0.14, 0.13, 4, () => {
            const a = c.R() * TAU, d = 1.8 + c.R() * c.A(2.6), x2 = tx + Math.cos(a) * d, z2 = tz + Math.sin(a) * d;
            c.fx.bolt({ x: x2 + rand(-1, 1), y: 12, z: z2 - 1.5 }, { x: x2, y: 0, z: z2 }, { cols: C.shock, w: 0.5, dur: 0.28 }); c.ring(x2, z2, c.A(2), { cols: C.shock, dur: 0.3 });
            c.burst('shock', x2, 0.3, z2, { n: 8 }); c.deal(c.circle(x2, z2, c.A(2)), 1.0, { kb: 4, stun: 0.5, from: [x2, z2] }); c.sfx('thunder', x2, z2, 0.6); c.shake(0.2);
          });
          c.at(c.T + 0.3, () => { if (real) { c.c.busyWeapon = Math.max(0, (c.c.busyWeapon || 1) - 1); if (!c.c.busyWeapon) c.b.showWeapon(true); } c.sfx('catch'); c.burst('shock', c.cx, 1.2, c.cz, { n: 6 }); });
        }).kill = () => { g.removeFromParent(); c.fx.removeTrail(tr); if (real) { c.c.busyWeapon = 0; c.b.showWeapon(true); } };
      });
    } }),

  // ===== Void Reaper: teleports, rifts, a black hole =====
  rift_step: ab({ name: 'Rift Step', slot: 'E', elem: 'void', cd: 5, mul: 1.9, aoe: 'Teleport · 3.2 m cleave', type: 'AOE', icon: ['blink', 'void'],
    desc: 'Tear open a rift and step through it, coming out next to your target (or 7 m ahead), and cleave every pea around you.',
    run(c) {
      const e = c.nearest(c.x, c.z, c.L(10), 1)[0];
      let tx, tz, yaw = c.yaw;
      if (e) { const dx = e.x - c.x, dz = e.z - c.z, d = Math.hypot(dx, dz) || 1; [tx, tz] = c.reach(e.x - dx / d * 1.5, e.z - dz / d * 1.5); yaw = Math.atan2(e.x - tx, e.z - tz); }
      else [tx, tz] = c.reach(...c.fwd(c.L(7)));
      c.iframes(0.4); c.lock(0.52, 0); c.sfx('rift');
      const rift = (x, z) => { c.fx.pillar({ x, z, r: 0.7, h: 3.2, dur: 0.4, col: '#a44aff', rim: '#f4e8ff' }); c.fx.disc({ x, z, r: 1.4, dur: 0.45, col: '#a44aff', a: 0.6 }); c.burst('magic', x, 0.8, z, { n: 10 }); c.fx.burst('smoke', x, 0.3, z, { n: 4, col: '#1a0630' }); };
      rift(c.x, c.z);
      c.at(0.09, () => { c.streak(c.x, c.z, tx, tz, { w: 0.5, dur: 0.3, a: 1.2 }); c.tp(tx, tz, yaw); rift(tx, tz); c.anim('reap', { dur: 0.42 }); });
      c.at(0.3, () => {
        c.deal(c.circle(tx, tz, c.A(3.2)), 1.9, { kb: 5, from: [tx, tz] });
        c.slash({ x: tx, z: tz, yaw, span: 300, r0: 1.0, r1: c.A(3.2), dur: 0.36, a: 1.3 }); c.burst('magic', tx, 0.8, tz, { n: 8 }); c.shake(0.3); c.sfx('slash'); c.sfx('scythe', null, null, 0.6);
      });
    } }),
  void_cleave: ab({ name: 'Void Cleave', slot: 'R', elem: 'void', cd: 10, mul: 1.6, aoe: '2 blinks · 200° cleave', type: 'Multi target', icon: ['rift', 'void'],
    desc: 'Blink behind the two nearest peas, one after the other, and cleave in a wide void arc each time.',
    run(c) {
      const T = c.nearest(c.x, c.z, c.L(9), 2); c.iframes(0.75); c.lock(0.72, 0); c.sfx('rift');
      const go = (i, x, z, yaw) => {
        c.fx.burst('smoke', c.cx, 0.3, c.cz, { n: 4, col: '#1a0630' }); c.burst('magic', c.cx, 0.8, c.cz, { n: 6 }); c.streak(c.cx, c.cz, x, z, { w: 0.5, dur: 0.25, a: 1.2 });
        c.tp(x, z, yaw); c.anim(i % 2 ? 'reapBack' : 'reap', { dur: 0.3 }); c.burst('magic', x, 0.8, z, { n: 6 });
        c.at(c.T + 0.12, () => { c.deal(c.arc(x, z, yaw, 200, c.A(3.3)), 1.6, { kb: 6, from: [x, z] }); c.slash({ x, z, yaw, span: 210, r0: 0.9, r1: c.A(3.3), dur: 0.3, dir: i % 2 ? -1 : 1, a: 1.4 }); c.shake(0.3); c.stop(0.04); c.sfx('slash'); c.light(x, z, '#a44aff', 5, 8, 0.3); });
      };
      if (!T.length) { const [x, z] = c.reach(...c.fwd(c.L(6))); c.at(0, () => go(0, x, z, c.yaw)); return; }
      T.forEach((e, i) => c.at(i * 0.32, () => {
        const ox = c.cx, oz = c.cz, dx = e.x - ox, dz = e.z - oz, d = Math.hypot(dx, dz) || 1, [x, z] = c.reach(e.x + dx / d * 1.3, e.z + dz / d * 1.3, e.x, e.z);
        go(i, x, z, Math.atan2(e.x - x, e.z - z));
      }));
    } }),
  singularity: ab({ name: 'Singularity', slot: 'T', elem: 'void', cd: 15, mul: 3.0, aoe: '6 m pull · 4.5 m collapse', type: 'AOE', icon: ['blackhole', 'void'],
    desc: 'Open a black hole where you aim. It drags every pea within 6 m into its core for 2 seconds, then collapses in a burst of void energy.',
    run(c) {
      const [x, z] = c.aim(c.L(8), 0), cols = ['#f4e8ff', '#a44aff', '#0a0014'];
      c.anim('raise', { dur: 0.45, onEnd: () => c.anim('slashV', { dur: 0.4 }) }); c.lock(0.85, 0.3); c.sfx('vortex');
      c.fx.decal({ x, z, r: c.A(6), dur: 2.2, col: '#a44aff' });
      c.at(0.15, () => {
        c.fx.orb({ x, y: 1.3, z, r: 0.75, col: '#05000a', rim: '#a44aff', dur: 2.1, a: 1.6 });
        c.fx.dome({ x, y: 1.3, z, r0: c.A(6), r1: 0.9, dur: 2.0, col: '#6a1aff', rim: '#f4e8ff', squash: 0.9, a: 0.4 });
        c.zone({ x, z, r: c.A(6), dur: 2, every: 0.25, mul: 0.22, elem: 'void', kind: 'void', pull: 6, cols });
      });
      // the accretion ring: sparks spiral into the hole
      c.tick(2.2, () => { for (let i = 0; i < 2; i++) { if (Math.random() > c.fx.q) continue; const a = rand(0, TAU), r = rand(1.2, c.A(5)); c.fx.spawn({ x: x + Math.cos(a) * r, y: 1.3 + rand(-0.4, 0.4), z: z + Math.sin(a) * r, vx: -Math.sin(a) * 6 - Math.cos(a) * r * 1.5, vz: Math.cos(a) * 6 - Math.sin(a) * r * 1.5, vy: 0, life: 0.4, s0: 0.2, s1: 0.03, col: i ? '#a44aff' : '#f4e8ff', f: PF.spark, st: 0.04 }); } });
      c.at(2.25, () => {
        const r = c.A(4.5); c.deal(c.circle(x, z, r), 3.0, { kb: 10, up: 6, heavy: true, from: [x, z] });
        c.boom(x, z, r, { cols, shake: 0.9 }); c.fx.pillar({ x, z, r: 1.5, h: 12, dur: 0.5, col: '#a44aff', rim: '#ffffff' }); c.burst('magic', x, 1, z, { n: 20, cols });
        c.stop(0.09); c.flash('#e0c0ff', 0.25); c.sfx('explode'); c.sfx('void');
      });
    } }),
  // ===== Gale Fans: wind that shoves, lifts and whirls =====
  twin_gust: ab({ name: 'Twin Gust', slot: 'B', basic: true, elem: 'wind', cd: 0, mul: 0.55, desc: 'The rising fan swing throws two gusts forward in a V.',
    run(c) {
      c.sfx('gust', null, null, 0.6);
      for (const s of [-1, 1]) c.proj({ vis: 'crescent', yaw: c.yaw + s * 0.3, speed: 17, range: c.L(6.5), r: 0.95, mul: 0.55, kb: 6, pierce: true, span: 110, r0: 0.4, r1: 1.1, y: 1.05, a: 1.2, roll: s * 0.35, sparks: false,
        each: p => { if (Math.random() < 0.5 * c.fx.q) c.fx.spawn({ x: p.x + rand(-0.4, 0.4), y: rand(0.5, 1.5), z: p.z + rand(-0.4, 0.4), vx: Math.sin(p.yaw) * 10, vz: Math.cos(p.yaw) * 10, life: 0.22, s0: 0.3, s1: 0.04, col: c.cols[1], f: PF.spark, st: 0.06 }); } });
    } }),
  gale_wall: ab({ name: 'Gale Wall', slot: 'E', elem: 'wind', cd: 5, mul: 1.4, aoe: '5 m wide wall · 9 m', type: 'Line', icon: ['galewall', 'wind'],
    desc: 'Sweep both fans and send a wall of wind rolling 9 m forward. It slams into every pea, carries it along and throws it away when the wall breaks.',
    run(c) {
      c.anim('fanSweep', { dur: 0.4 }); c.lock(0.42, 0.3); c.sfx('gust');
      c.at(0.13, () => {
        const yaw = c.yaw, dx = Math.sin(yaw), dz = Math.cos(yaw), sx = dz, sz = -dx, W = c.A(2.5), cols = c.cols;
        c.slash({ span: 170, r0: 0.6, r1: c.A(2.4), dur: 0.3, y: 1.0, sweep: 0.3 });
        c.proj({ vis: 'crescent', speed: 15, range: c.L(9), r: W, mul: 1.4, kb: 9, pierce: true, span: 74, r0: W * 1.08, r1: W * 1.28, y: 1.1, a: 1.25, sparks: false,
          each: (p) => {
            for (let i = 0; i < 3; i++) { if (Math.random() > c.fx.q) continue; const o = rand(-W, W); c.fx.spawn({ x: p.x + sx * o, y: rand(0.15, 2.4), z: p.z + sz * o, vx: dx * 15, vz: dz * 15, vy: rand(-0.3, 0.6), life: rand(0.18, 0.32), s0: rand(0.25, 0.45), s1: 0.05, col: cols[i % 2], f: PF.spark, st: 0.07 }); }
            if (Math.random() < 0.35 * c.fx.q) { const o = rand(-W, W); c.fx.spawn({ x: p.x + sx * o, y: rand(0.3, 1.8), z: p.z + sz * o, vx: dx * 13 + rand(-1, 1), vz: dz * 13 + rand(-1, 1), vy: rand(0, 2), life: 0.55, s0: 0.24, s1: 0.14, col: '#c8ffe4', f: PF.leaf, vr: rand(-8, 8), add: false }); }
          },
          onEnd: (p) => {
            const L = c.circle(p.x, p.z, W + 0.6); if (L.length) c.deal(L, 0.5, { kb: 13, up: 2, from: [p.x - dx * 2.5, p.z - dz * 2.5] });
            c.burst('sparks', p.x, 1, p.z, { n: 12 }); c.ring(p.x, p.z, W, { dur: 0.35, flash: false }); c.sfx('whoosh', p.x, p.z, 0.7);
          } });
      });
    } }),
  updraft: ab({ name: 'Updraft', slot: 'R', elem: 'wind', cd: 10, mul: 0.6, aoe: '4.5 m circle · 5 hits', type: 'AOE', icon: ['updraft', 'wind'],
    desc: 'Whip up a rising wind. Every pea within 4.5 m is lifted into the air and cut by gusts while it floats helplessly, then a downdraft slams it into the ground.',
    run(c) {
      c.anim('fanRise', { dur: 0.5 }); c.lock(0.6, 0.25); c.sfx('gust');
      const x = c.cx, z = c.cz, cols = c.cols;
      c.at(0.22, () => {
        const r = c.A(4.5), L = c.circle(x, z, r).slice(0, 12);
        c.deal(L, 0.6, { kb: 0, float: 1.75, from: [x, z] });
        c.ring(x, z, r, { dur: 0.5 }); c.fx.dome({ x, y: 0, z, r0: 0.8, r1: r, dur: 0.6, col: cols[1], rim: cols[0], squash: 0.45, a: 0.55 });
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.fx.pillar({ x: x + Math.cos(a) * r * 0.6, z: z + Math.sin(a) * r * 0.6, r: 0.4, h: 5, dur: 0.6, col: cols[1], rim: cols[0], a: 0.7 }); }
        c.burst('sparks', x, 0.5, z, { n: 16, scale: 1.3 }); c.sfx('whoosh'); c.light(x, z, cols[1], 5, 10, 0.5);
        // the rising wind keeps spiralling up
        c.tick(1.5, (dt, k, t) => { for (let i = 0; i < 2; i++) { if (Math.random() > c.fx.q) continue; const a = t * 6 + i * Math.PI + rand(-0.3, 0.3), rr = r * rand(0.25, 0.9); c.fx.spawn({ x: x + Math.cos(a) * rr, y: 0.2, z: z + Math.sin(a) * rr, vx: -Math.sin(a) * 3, vz: Math.cos(a) * 3, vy: rand(4, 7), life: rand(0.5, 0.8), s0: rand(0.2, 0.35), s1: 0.04, col: cols[i], f: PF.spark, st: 0.05 }); } });
        // gusts cut the floating peas
        c.every(0.42, 0.3, 3, i => {
          const A = L.filter(e => e.st !== 'dead'); if (!A.length) return;
          for (const e of A) { const a = c.R() * Math.PI, ddx = Math.sin(a) * 1.2, ddz = Math.cos(a) * 1.2, y = (e.y || 2.2) + 0.7; c.fx.streak({ x: e.x - ddx, y: y + 0.4, z: e.z - ddz }, { x: e.x + ddx, y: y - 0.4, z: e.z + ddz }, { w: 0.4, cols, dur: 0.2, a: 1.8 }); c.fx.burst('hit', e.x, y, e.z, { cols, scale: 0.6 }); }
          c.deal(A, 0.45, { kb: 0, noExtra: i > 0 }); c.sfx(i % 2 ? 'fan' : 'slash', x, z, 0.6);
        });
        // the downdraft slams them down
        c.at(1.67, () => {
          const A = L.filter(e => e.st !== 'dead');
          for (const e of A) { c.fx.streak({ x: e.x, y: 7, z: e.z }, { x: e.x, y: 0.2, z: e.z }, { w: 0.7, cols, dur: 0.22, a: 2 }); const ex = e.x, ez = e.z; c.at(c.T + 0.1, () => { c.burst('dust', ex, 0, ez, { n: 6 }); c.ring(ex, ez, 1.4, { dur: 0.3, flash: false }); }); }
          if (A.length) c.deal(A, 1.2, { kb: 2, drop: 1, stun: 0.7, heavy: true, from: [x, z] });
          c.ring(x, z, r, { dur: 0.4, r0: r * 0.9 }); c.shake(0.45); c.sfx('slam', x, z, 0.8); c.sfx('gust', x, z, 0.6);
        });
      });
    } }),
  eye_of_storm: ab({ name: 'Eye of the Storm', slot: 'T', elem: 'wind', cd: 15, mul: 0.5, aoe: '2 fans circle you · 3 s', type: 'AOE', icon: ['eyestorm', 'wind'],
    desc: 'Throw both fans into the wind. They whirl around you as razor gusts for 3 seconds, slicing every pea they pass and dragging it into the storm, then fly back to your hands with a blast.',
    run(c) {
      c.anim('fanRise', { dur: 0.46 }); c.lock(0.5, 0.3); c.sfx('gust');
      c.at(0.22, () => {
        const back = holdOff(c, -1), cols = c.cols, W = WEAPONS[c.c.wid] || WEAPONS.fans, fans = [W.build(), W.dual ? W.build(true) : W.build()];
        for (const f of fans) { f.scale.setScalar(1.7); f.traverse(o => { o.castShadow = false; }); c.w.stage.scene.add(f); }
        const last = new Map(), dur = 3 * (c.m.durK || 1);
        c.sfx('whirr');
        let ox = c.cx, oz = c.cz;
        const th = c.tick(dur, (dt, k, t) => {
          ox = c.cx; oz = c.cz; const R = c.A(1.6 + Math.min(1, t / 0.6) * 2.4);
          fans.forEach((f, i) => {
            const a = t * 6.5 + i * Math.PI, fx = ox + Math.cos(a) * R, fz = oz + Math.sin(a) * R;
            f.position.set(fx, 1.1 + Math.sin(t * 5 + i * 2) * 0.25, fz); f.rotation.set(-Math.PI / 2 + 0.3, t * 11 + i, 0, 'YXZ');
            for (const e of c.circle(fx, fz, c.A(1.25))) { const key = i + ':' + e.id; if (t - (last.get(key) ?? -9) < 0.4) continue; last.set(key, t); c.deal([e], 0.5, { kb: -2.5, from: [ox, oz] }); c.fx.burst('hit', e.x, 1, e.z, { cols, scale: 0.7 }); if (Math.random() < 0.3) c.sfx('fan', e.x, e.z, 0.4); }
            if (Math.random() < 0.8 * c.fx.q) c.fx.spawn({ x: fx, y: f.position.y, z: fz, vx: -Math.sin(a) * 3, vz: Math.cos(a) * 3, vy: rand(-0.3, 0.3), life: 0.3, s0: 0.35, s1: 0.05, col: cols[(Math.random() * 2) | 0], f: PF.spark, st: 0.05 });
          });
          // the storm wall: wind streaks and feathers circling at the fans' radius
          if (Math.random() < 0.8 * c.fx.q) { const a = rand(0, TAU); c.fx.spawn({ x: ox + Math.cos(a) * R, y: rand(0.2, 2.4), z: oz + Math.sin(a) * R, vx: -Math.sin(a) * 8, vz: Math.cos(a) * 8, vy: rand(0, 1), life: 0.35, s0: 0.3, s1: 0.05, col: cols[0], f: PF.spark, st: 0.06 }); }
          if (Math.random() < 0.3 * c.fx.q) { const a = rand(0, TAU), rr = R * rand(0.8, 1.1); c.fx.spawn({ x: ox + Math.cos(a) * rr, y: rand(0.5, 2.2), z: oz + Math.sin(a) * rr, vx: -Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: rand(-0.5, 1), life: 0.6, s0: 0.26, s1: 0.18, col: '#e8fff4', f: PF.feather, vr: rand(-6, 6), add: false }); }
          if (k < 1) return;
          // the fans fly home with one last blast
          for (const f of fans) f.removeFromParent();
          back();
          const r = c.A(4.6); c.deal(c.circle(ox, oz, r), 1.5, { kb: 11, up: 3, from: [ox, oz] });
          c.ring(ox, oz, r, { dur: 0.45 }); c.slash({ x: ox, z: oz, span: 360, r0: 1, r1: r, dur: 0.4, sweep: 0.4 }); c.burst('sparks', ox, 1, oz, { n: 16 });
          c.shake(0.4); c.sfx('gust'); c.sfx('catch', null, null, 0.7); c.anim('fanSweep', { dur: 0.4 });
        });
        th.kill = () => { for (const f of fans) f.removeFromParent(); back(); };
      });
    } }),

  // ===== Sun Staff: a beam, a blessing and a little sun =====
  sun_bolt: ab({ name: 'Sun Bolt', slot: 'B', basic: true, elem: 'holy', cd: 0, mul: 0.7, desc: 'The casting swing throws a bolt of sunlight that bursts on the first pea.',
    run(c) {
      c.sfx('chime', null, null, 0.6);
      const [x0, z0] = c.fwd(0.9, c.yaw, c.cx, c.cz);
      c.proj({ vis: 'orb', orbR: 0.3, x: x0, z: z0, y: 1.35, speed: 18, range: c.L(9), r: 0.8, mul: 0.7, kb: 3,
        onEnd: p => { const r = c.A(1.7); c.deal(c.circle(p.x, p.z, r), 0.4, { kb: 4, from: [p.x, p.z] }); c.ring(p.x, p.z, r, { dur: 0.3, flash: false }); c.burst('magic', p.x, 1, p.z, { n: 8 }); c.light(p.x, p.z, c.cols[1], 4, 6, 0.25); } });
    } }),
  sunbeam: ab({ name: 'Sunbeam', slot: 'E', elem: 'holy', cd: 5, mul: 0.42, aoe: '10 m beam · 6 hits', type: 'Line', icon: ['beam', 'holy'],
    desc: 'Point the staff and pour out a beam of sunlight for 1.2 seconds. It burns every pea in a 10 m line six times, and you can turn to sweep it across the crowd.',
    run(c) {
      c.anim('cast', { dur: 0.5 }); c.lock(1.4, 0.25); c.sfx('charge', null, null, 0.7);
      c.at(0.22, () => {
        const cols = c.cols, dur = 1.2, len = c.L(10), fx = c.fx;
        const beam = () => { const yaw = c.yawNow, x0 = c.cx + Math.sin(yaw) * 0.8, z0 = c.cz + Math.cos(yaw) * 0.8, [ex, ez] = c.reach(x0 + Math.sin(yaw) * len, z0 + Math.cos(yaw) * len, x0, z0); return [x0, z0, ex, ez, yaw]; };
        const core = new THREE.Mesh(BEAM_GEO, G('#ffffff', { add: true, opacity: 1 }).clone()), glow = new THREE.Mesh(BEAM_GEO, G(cols[1], { add: true, opacity: 0.5 }).clone()), g = new THREE.Group(); g.add(core); g.add(glow);
        fx.addFx(g, dur, (e, k) => {
          const [x0, z0, ex, ez, yaw] = beam(), L = Math.max(0.1, Math.hypot(ex - x0, ez - z0)), w = (k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1) * (1 + Math.sin(e.t * 40) * 0.08);
          g.position.set((x0 + ex) / 2, 1.35, (z0 + ez) / 2); g.rotation.set(0, yaw, 0); core.scale.set(0.11 * w + 0.001, 0.11 * w + 0.001, L); glow.scale.set(0.4 * w + 0.001, 0.4 * w + 0.001, L);
          if (k >= 1) { core.material.dispose(); glow.material.dispose(); }
        });
        c.sfx('beam'); c.flash(cols[1], 0.08);
        let acc = 0.2, hits = 0;
        c.tick(dur, (dt) => {
          const [x0, z0, ex, ez] = beam();
          if (Math.random() < 0.9 * fx.q) { const k = Math.random(); fx.spawn({ x: lerp(x0, ex, k), y: 1.35 + rand(-0.15, 0.15), z: lerp(z0, ez, k), vx: rand(-0.5, 0.5), vy: rand(0.4, 1.4), vz: rand(-0.5, 0.5), life: rand(0.3, 0.5), s0: rand(0.12, 0.22), s1: 0.02, col: Math.random() < 0.5 ? cols[0] : cols[1], f: PF.star, rot: rand(0, TAU) }); }
          if (Math.random() < 0.5) fx.burst('magic', ex, 0.5, ez, { cols, n: 1 });
          c.light(ex, ez, cols[1], 3, 6, 0.06, 1);
          acc += dt; if (acc < 0.2 || hits >= 6) return; acc = 0; hits++;
          c.deal(c.line(x0, z0, ex, ez, c.A(1.5)), 0.42, { kb: 1.5, from: [x0, z0], noExtra: hits % 2 === 0 });
          fx.disc({ x: ex, z: ez, r: c.A(1.2), dur: 0.25, col: cols[1], a: 0.5 });
        });
      });
    } }),
  sanctuary: ab({ name: 'Sanctuary', slot: 'R', elem: 'holy', cd: 10, mul: 0.35, aoe: '4.5 m circle · 4 s · heals', type: 'AOE', icon: ['sanctuary', 'holy'],
    desc: 'Plant the staff and bless the ground around you for 4 seconds. Holy light burns and slows every pea inside the circle, and you heal while you stand in it.',
    run(c) {
      c.anim('plant', { dur: 0.55 }); c.lock(0.6, 0); c.sfx('charge');
      c.at(0.3, () => {
        const x = c.cx, z = c.cz, r = c.A(4.5), cols = c.cols, dur = 4 * (c.m.durK || 1);
        rune(c.fx, x, z, r, cols[1], dur, { spin: 0.4, a: 0.9 }); rune(c.fx, x, z, r * 0.55, cols[0], dur, { spin: -0.7, a: 0.6, y: 0.1 });
        c.zone({ x, z, r, dur: 4, every: 0.5, mul: 0.35, elem: 'holy', slow: [0.5, 0.8], kind: 'holy', cols,
          onTick: () => { if (Math.hypot(c.cx - x, c.cz - z) < r) { c.heal(0.015); c.fx.burst('heal', c.cx, 0.6, c.cz, { n: 3 }); } } });
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.fx.pillar({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, r: 0.35, h: 6, dur: 0.8, col: cols[1], rim: cols[0] }); }
        c.fx.pillar({ x, z, r: 1.1, h: 12, dur: 0.6, col: cols[1], rim: cols[0] });
        c.ring(x, z, r, { dur: 0.5 }); c.burst('magic', x, 1, z, { n: 18, scale: 1.4 }); c.light(x, z, cols[1], 5, r * 2.5, dur, 2); c.sfx('heal'); c.sfx('chime');
      });
    } }),
  little_sun: ab({ name: 'Little Sun', slot: 'T', elem: 'holy', cd: 15, mul: 0.38, aoe: '3.5 s · rays 7 m · 4.5 m flare', type: 'AOE', icon: ['littlesun', 'holy'],
    desc: 'Raise the staff and light a little sun where you aim. It hovers for 3.5 seconds, shooting burning rays at every pea nearby, then collapses in a huge solar flare.',
    run(c) {
      const [x, z] = c.aim(c.L(7), 2); c.face(Math.atan2(x - c.x, z - c.z));
      c.anim('raise', { dur: 0.6 }); c.lock(0.62, 0.2); c.sfx('charge');
      c.at(0.3, () => {
        const cols = c.cols, dur = 3.5 * (c.m.durK || 1), y = 3.3, R = c.A(7), fx = c.fx, cam = c.w.stage.cam;
        const sun = new THREE.Group(); sun.position.set(x, y, z); c._sun = [x, z];
        const core = new THREE.Mesh(SPH, G('#fffbe0')); core.scale.setScalar(0.42); sun.add(core);
        const halo = new THREE.Mesh(SPH, G(cols[1], { add: true, opacity: 0.4 })); halo.scale.setScalar(0.78); sun.add(halo);
        const rays = new THREE.Group(); sun.add(rays);
        for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(CONE, G(i % 2 ? cols[1] : '#fff6c8', { add: true, opacity: 0.85 })), a = i / 10 * TAU; m.scale.set(0.13, i % 2 ? 0.5 : 0.8, 0.13); m.position.set(Math.cos(a) * (0.8 + m.scale.y * 0.5), Math.sin(a) * (0.8 + m.scale.y * 0.5), 0); m.rotation.z = a - Math.PI / 2; rays.add(m); }
        fx.addFx(sun, dur + 0.25, (e) => { const t = e.t, s = Math.min(1, t / 0.25) * (t > dur ? Math.max(0.01, 1 - (t - dur) / 0.25) : 1) * (1 + Math.sin(t * 9) * 0.06); sun.scale.setScalar(s); if (cam) sun.quaternion.copy(cam.quaternion); rays.rotation.z = t * 1.6; sun.position.y = y + Math.sin(t * 2.4) * 0.15; });
        fx.decal({ x, z, r: R, dur, col: cols[1], a: 0.3 });
        c.burst('magic', x, y, z, { n: 14, scale: 1.2 }); c.sfx('chime', x, z); c.light(x, z, cols[1], 6, R * 1.6, dur, y);
        let acc = 0, idx = 0;
        c.tick(dur, (dt, k, t) => {
          if (Math.random() < 0.6 * fx.q) { const a = rand(0, TAU); fx.spawn({ x: x + Math.cos(a) * 0.9, y: y + Math.sin(a) * 0.9, z, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, vz: rand(-0.5, 0.5), life: 0.5, s0: 0.25, s1: 0.03, col: cols[(Math.random() * 2) | 0], f: PF.star }); }
          acc += dt; if (acc < 0.24 || t < 0.2) return; acc = 0;
          const L = c.circle(x, z, R); if (!L.length) return;
          L.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
          const e = L[idx++ % Math.min(L.length, 4)];
          fx.streak({ x, y: y + Math.sin(t * 2.4) * 0.15, z }, { x: e.x, y: 0.9, z: e.z }, { w: 0.32, cols, dur: 0.16, a: 2.2 });
          fx.burst('magic', e.x, 0.9, e.z, { cols, n: 4 }); fx.disc({ x: e.x, z: e.z, r: 0.8, dur: 0.25, col: cols[1], a: 0.5 });
          c.deal([e], 0.38, { kb: 1.5, from: [x, z], noExtra: idx % 3 !== 1 });
          if (idx % 3 === 0) c.sfx('beam', e.x, e.z, 0.35);
        });
        // the solar flare
        c.at(c.T + dur, () => {
          const r = c.A(4.5);
          c.deal(c.circle(x, z, r), 2.2, { kb: 10, up: 5, heavy: true, from: [x, z] });
          c.boom(x, z, r, { shake: 0.7 }); fx.pillar({ x, z, r: 1.4, h: 14, dur: 0.6, col: cols[1], rim: cols[0] });
          fx.dome({ x, y, z, r0: 0.5, r1: r * 0.8, dur: 0.4, col: '#fff6c8', rim: '#ffffff', squash: 1, a: 1.2 });
          c.burst('magic', x, 2, z, { n: 20, scale: 1.5 }); c.flash('#fff2b0', 0.22); c.stop(0.06); c.sfx('explode', x, z); c.sfx('nova', x, z, 0.7);
        });
      });
    } }),

  // ===== Aegis: the shield rams, ricochets and protects =====
  shield_bash: ab({ name: 'Shield Bash', slot: 'B', basic: true, elem: 'normal', cd: 0, mul: 0.6, desc: 'The shield punch sends out a short stunning shockwave.',
    run(c) {
      const [x, z] = c.fwd(1.0, c.yaw, c.cx, c.cz), r = c.A(2.8);
      c.deal(c.arc(c.cx, c.cz, c.yaw, 100, r), 0.6, { kb: 7, stun: 0.5 });
      c.slash({ span: 110, r0: 0.5, r1: r, dur: 0.25, y: 0.9, a: 1.3, sym: true });
      c.ring(x, z, 1.4, { dur: 0.25, flash: false }); c.burst('sparks', x, 1, z, { n: 8 }); c.sfx('clang', null, null, 0.7); c.shake(0.15);
    } }),
  shield_rush: ab({ name: 'Shield Rush', slot: 'E', elem: 'normal', cd: 5, mul: 1.3, aoe: '7 m charge + slam', type: 'Line', icon: ['rush', 'normal'],
    desc: 'Raise the shield and charge 7 m. Peas in the way are rammed and shoved ahead of you, then a shield slam at the end stuns them all. You can\'t be hurt while charging.',
    run(c) {
      const x0 = c.x, z0 = c.z, [ex, ez] = c.reach(...c.fwd(c.L(7))), yaw = c.yaw, dx = Math.sin(yaw), dz = Math.cos(yaw);
      c.anim('rush', { dur: 0.6 }); c.dash(ex, ez, 0.42); c.iframes(0.45); c.lock(0.55, 0); c.sfx('dash'); c.sfx('aegis', null, null, 0.6);
      c.at(0.02, () => c.streak(x0, z0, ex, ez, { w: 1.8, dur: 0.5 }));
      const hit = new Set();
      c.tick(0.44, (dt, k) => {
        const e2 = 1 - Math.pow(1 - k, 2.2), px = lerp(x0, ex, e2), pz = lerp(z0, ez, e2), fx = px + dx * 0.9, fz = pz + dz * 0.9;
        const L = c.circle(fx, fz, c.A(1.5)).filter(e => !hit.has(e.id));
        if (L.length) { L.forEach(e => hit.add(e.id)); c.deal(L, 1.3, { kb: 10, stun: 0.4, from: [px - dx, pz - dz] }); c.burst('sparks', fx, 1, fz, { n: 8 }); c.sfx('clang', fx, fz, 0.6); c.stop(0.03); }
        if (Math.random() < 0.7) c.burst('dust', px, 0, pz, { n: 1 });
        if (Math.random() < 0.8 * c.fx.q) c.fx.spawn({ x: fx + rand(-0.4, 0.4), y: rand(0.5, 1.5), z: fz + rand(-0.4, 0.4), vx: dx * 6, vz: dz * 6, vy: rand(0, 1), life: 0.2, s0: 0.3, s1: 0.05, col: c.cols[(Math.random() * 2) | 0], f: PF.hex, rot: rand(0, TAU) });
        if (k < 1) return;
        const sx = ex + dx * 1.2, sz = ez + dz * 1.2, r = c.A(3.4);
        c.deal(c.arc(ex, ez, yaw, 140, r), 0.9, { kb: 12, stun: 0.9, heavy: true, from: [ex, ez] });
        c.ring(sx, sz, c.A(2.8), { dur: 0.35 }); c.slash({ x: ex, z: ez, yaw, span: 150, r0: 0.6, r1: r, dur: 0.3, sym: true, a: 1.4 });
        c.burst('dust', sx, 0, sz, { n: 10 }); c.burst('sparks', sx, 1, sz, { n: 12 }); c.shake(0.4); c.stop(0.05); c.sfx('clang'); c.sfx('thump');
      });
    } }),
  ricochet_shield: ab({ name: 'Ricochet Shield', slot: 'R', elem: 'normal', cd: 10, mul: 1.1, aoe: 'Bounces between 6 peas', type: 'Multi target', icon: ['ricochet', 'normal'],
    desc: 'Hurl your shield. It ricochets from pea to pea up to 6 times, smashing and stunning each one, then flies back to your arm.',
    run(c) {
      c.anim('throw', { dur: 0.5 }); c.lock(0.5, 0.3); c.sfx('throw');
      c.at(0.24, () => {
        const back = holdOff(c, 1), cols = c.cols, W = WEAPONS[c.c.wid] || WEAPONS.aegis;
        const inner = W.dual ? W.build(true) : W.build(); inner.rotation.z = -Math.PI / 2; inner.scale.setScalar(1.5); inner.traverse(o => { o.castShadow = false; });
        const g = new THREE.Group(); g.add(inner); c.w.stage.scene.add(g);
        const tr = c.fx.trail(cols, 0.18), A = new THREE.Vector3(), B = new THREE.Vector3(), hit = new Set();
        let px = c.cx + Math.sin(c.yaw) * 0.8, pz = c.cz + Math.cos(c.yaw) * 0.8, tgt = c.nearest(px, pz, c.L(9), 1)[0] || null, n = 0, home = false, t = 0, done = false;
        let [tx, tz] = c.reach(...c.fwd(c.L(8), c.yaw, c.cx, c.cz));
        const finish = () => { if (done) return; done = true; g.removeFromParent(); tr.sink(-1); setTimeout(() => c.fx.removeTrail(tr), 400); back(); c.sfx('catch', null, null, 0.8); c.burst('sparks', c.cx, 1.2, c.cz, { n: 6 }); };
        c.add({ update: dt => {
          if (done) return false;
          t += dt; const sp = 22 * dt;
          let gx, gz; if (home) { gx = c.cx; gz = c.cz; } else if (tgt) { gx = tgt.x; gz = tgt.z; } else { gx = tx; gz = tz; }
          const dx = gx - px, dz = gz - pz, d = Math.hypot(dx, dz);
          if (d <= sp + 0.35) {
            px = gx; pz = gz;
            if (home) { finish(); return false; }
            if (tgt) {
              hit.add(tgt.id); n++;
              c.deal([tgt], 1.1, { kb: 4, stun: 0.45, from: [px - dx, pz - dz] });
              c.burst('sparks', px, 1, pz, { n: 10 }); c.ring(px, pz, 1.2, { dur: 0.22, flash: false }); c.sfx('clang', px, pz, 0.7); c.shake(0.12);
              tgt = n < 6 ? c.nearest(px, pz, c.A(6.5), 1, hit)[0] || null : null; if (!tgt) home = true;
            } else home = true;
          } else { px += dx / d * sp; pz += dz / d * sp; }
          g.position.set(px, 1.1, pz); g.rotation.y = t * 22; g.updateMatrixWorld(true);
          A.set(0, 0.2, 0).applyMatrix4(inner.matrixWorld); B.set(0, 0.62, 0).applyMatrix4(inner.matrixWorld); tr.sink(0, A, B);
          if (t > 3.6) { finish(); return false; }
          return true;
        }, kill: () => { done = true; g.removeFromParent(); c.fx.removeTrail(tr); back(); } });
      });
    } }),
  bastion: ab({ name: 'Bastion', slot: 'T', elem: 'holy', cd: 15, mul: 0.4, cols: ['#ffffff', '#ffe98a', '#ffb43a'], aoe: '4 m dome · 3 s + 5.5 m blast', type: 'AOE', icon: ['bastion', 'holy'],
    desc: 'Slam the shield into the ground and raise a golden dome for 3 seconds. Inside it you take 70% less damage, peas that touch it are burned and thrown out, and at the end it bursts outward.',
    run(c) {
      c.anim('plant', { dur: 0.55 }); c.lock(0.6, 0); c.sfx('clang');
      c.at(0.3, () => {
        const x = c.cx, z = c.cz, r = c.A(4), cols = c.cols, dur = 3 * (c.m.durK || 1);
        c.fx.dome({ x, y: 0, z, r0: 0.6, r1: r, dur: 0.35, col: cols[1], rim: cols[0], squash: 0.85, a: 1.2 });
        c.fx.dome({ x, y: 0, z, r0: r, r1: r, dur, col: cols[1], rim: cols[0], squash: 0.85, a: 0.5 });
        rune(c.fx, x, z, r, cols[1], dur, { spin: 0.5, a: 0.8 });
        c.ring(x, z, r, { dur: 0.45 }); c.burst('magic', x, 1, z, { n: 18, scale: 1.4 }); c.shake(0.4); c.sfx('chime'); c.light(x, z, cols[1], 5, r * 2.5, dur, 2);
        let acc = 0;
        c.tick(dur, (dt) => {
          if (Math.hypot(c.cx - x, c.cz - z) < r) c.guard(0.15, 0.7);
          if (Math.random() < 0.7 * c.fx.q) { const a = rand(0, TAU), el = rand(0.1, 1.3), rr = r * Math.cos(el); c.fx.spawn({ x: x + Math.cos(a) * rr, y: Math.sin(el) * r * 0.85, z: z + Math.sin(a) * rr, vy: 0.4, life: 0.5, s0: 0.45, s1: 0.3, col: cols[(Math.random() * 2) | 0], f: PF.hex, rot: rand(0, TAU), fin: 0.3 }); }
          acc += dt; if (acc < 0.4) return; acc = 0;
          const L = c.circle(x, z, r + 0.4); if (L.length) { c.deal(L, 0.4, { kb: 7, from: [x, z], noExtra: true }); for (const e of L) c.fx.burst('magic', e.x, 1, e.z, { cols, n: 4 }); }
          c.ring(x, z, r, { dur: 0.35, r0: r * 0.92, flash: false, a: 0.8 });
        });
        c.at(c.T + dur, () => {
          const R = c.A(5.5);
          c.deal(c.circle(x, z, R), 2.6, { kb: 12, up: 4, stun: 1.0, heavy: true, from: [x, z] });
          c.boom(x, z, R, { shake: 0.75 }); c.fx.pillar({ x, z, r: 1.3, h: 12, dur: 0.5, col: cols[1], rim: cols[0] });
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.fx.streak({ x, y: 1, z }, { x: x + Math.cos(a) * R, y: 0.6, z: z + Math.sin(a) * R }, { w: 0.5, cols, dur: 0.3, a: 2 }); }
          c.flash(cols[1], 0.2); c.stop(0.06); c.sfx('explode', x, z); c.sfx('clang', x, z, 0.8);
        });
      });
    } }),

  // ===== Blast Gunblade: shells, recoil and a barrage =====
  // upgrade Sword Waves: every 3rd (level 2: 2nd) normal swing throws a crescent that flies through peas
  up_wave: ab({ name: 'Sword Wave', slot: 'B', basic: true, elem: 'normal', cd: 0, mul: 1.2, desc: 'A normal swing throws a crescent wave.',
    run(c) { c.sfx('whoosh', c.cx, c.cz, 0.5); c.proj({ vis: 'crescent', speed: 22, range: c.L(9), r: c.A(1.3), mul: 1.2, kb: 5, pierce: true, span: 130, r0: 0.7, r1: c.A(1.8), y: 0.9, a: 1.2 }); } }),
  up_wave2: ab({ name: 'Sword Wave', slot: 'B', basic: true, elem: 'normal', cd: 0, mul: 1.2, desc: 'A normal swing throws a big crescent wave.',
    run(c) { c.sfx('whoosh', c.cx, c.cz, 0.6); c.proj({ vis: 'crescent', speed: 24, range: c.L(11), r: c.A(1.7), mul: 1.2, kb: 6, pierce: true, span: 150, r0: 0.9, r1: c.A(2.3), y: 0.9, a: 1.4 }); } }),
  gun_shell: ab({ name: 'Gun Shell', slot: 'B', basic: true, elem: 'blast', cd: 0, mul: 0.5, desc: 'The firing swing shoots a shell that explodes on the first pea.',
    run(c) {
      const [mx, mz] = c.fwd(1.3, c.yaw, c.cx, c.cz);
      c.burst('sparks', mx, 1.2, mz, { n: 8 }); c.light(mx, mz, c.cols[1], 5, 6, 0.12, 1.2); c.sfx('gunshot');
      c.fx.spawn({ x: c.cx, y: 1.3, z: c.cz, vx: -Math.cos(c.yaw) * 2.5, vy: 3.5, vz: Math.sin(c.yaw) * 2.5, life: 0.6, s0: 0.2, s1: 0.2, col: '#ffd23a', f: PF.shell, g: 14, vr: 14, add: false });
      c.proj({ vis: 'orb', orbR: 0.2, x: mx, z: mz, y: 1.15, speed: 26, range: c.L(10), r: 0.7, mul: 0.5, kb: 2,
        onEnd: p => { const r = c.A(2.0); c.deal(c.circle(p.x, p.z, r), 0.5, { kb: 6, up: 2, from: [p.x, p.z] }); c.boom(p.x, p.z, r, { shake: 0.15 }); c.sfx('explode', p.x, p.z, 0.5); } });
    } }),
  recoil_blast: ab({ name: 'Recoil Blast', slot: 'E', elem: 'blast', cd: 5, mul: 1.7, aoe: 'Cone 5 m · recoil 4 m', type: 'Cone', icon: ['recoil', 'blast'],
    desc: 'Fire a point-blank blast that shreds every pea in a 5 m cone and throws it far away. The recoil launches you 4 m backwards, out of danger.',
    run(c) {
      const yaw = c.yaw, [bx, bz] = c.reach(c.x - Math.sin(yaw) * c.L(4), c.z - Math.cos(yaw) * c.L(4));
      c.anim('fire', { dur: 0.48 }); c.lock(0.5, 0); c.sfx('charge', null, null, 0.5);
      c.at(0.16, () => {
        const x = c.cx, z = c.cz, r = c.A(5.2);
        c.deal(c.arc(x, z, yaw, 75, r), 1.7, { kb: 12, up: 2, from: [x, z] });
        for (let i = 0; i < 9; i++) { const a = yaw + (i / 8 - 0.5) * 1.2 + (c.R() - 0.5) * 0.1, d = r * (0.75 + c.R() * 0.3); c.streak(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, x + Math.sin(a) * d, z + Math.cos(a) * d, { w: 0.35, dur: 0.18, a: 2, y: 1.1, y1: 0.9 }); }
        c.slash({ span: 80, r0: 0.6, r1: r, dur: 0.25, sym: true, y: 1.0, a: 1.2 });
        const [mx, mz] = c.fwd(1.4, yaw, x, z); c.burst('explosion', mx, 1.1, mz, { scale: 0.8 }); c.fx.burst('smoke', mx, 1.1, mz, { n: 6 }); c.light(mx, mz, c.cols[1], 7, 10, 0.2, 1.2);
        for (let i = 0; i < 3; i++) c.fx.spawn({ x, y: 1.3, z, vx: -Math.cos(yaw) * rand(2, 3.5), vy: rand(3, 5), vz: Math.sin(yaw) * rand(2, 3.5), life: 0.7, s0: 0.2, s1: 0.2, col: '#ffd23a', f: PF.shell, g: 14, vr: rand(10, 18), add: false });
        c.sfx('gunshot'); c.sfx('explode', null, null, 0.6); c.shake(0.45); c.stop(0.05);
        c.dash(bx, bz, 0.28); c.iframes(0.35); c.face(yaw);
      });
    } }),
  mortar_volley: ab({ name: 'Mortar Volley', slot: 'R', elem: 'blast', cd: 10, mul: 1.0, aoe: '6 shells · 2.6 m blasts', type: 'AOE', icon: ['mortar', 'blast'],
    desc: 'Fire six mortar shells high into the sky. They whistle down one after another around the spot you aim at and blow the peas up.',
    run(c) {
      const [tx, tz] = c.aim(c.L(9), 3); c.face(Math.atan2(tx - c.x, tz - c.z));
      c.anim('fire', { dur: 0.48 }); c.lock(0.9, 0.2);
      const cols = c.cols, pts = [];
      for (let i = 0; i < 6; i++) { const a = i * 2.4 + c.R() * 0.5, d = i === 0 ? 0 : c.A(1.2 + (i % 3) * 1.0); pts.push([tx + Math.cos(a) * d, tz + Math.sin(a) * d]); }
      pts.forEach(([px, pz], i) => c.at(0.15 + i * 0.1, () => {
        const sx = c.cx, sz = c.cz;
        c.sfx('gunshot', sx, sz, 0.5); c.fx.burst('smoke', sx, 1.7, sz, { n: 2 }); c.burst('sparks', sx, 1.7, sz, { n: 4 });
        c.fx.decal({ x: px, z: pz, r: c.A(2.4), dur: 0.7, col: cols[2], a: 0.8 });
        const orb = c.fx.orb({ x: sx, y: 1.6, z: sz, r: 0.22, col: cols[1], rim: cols[0], dur: 0.72 });
        if (i % 2 === 0) c.sfx('whistle', px, pz, 0.5);
        c.tick(0.7, (dt, k) => { orb.position.set(lerp(sx, px, k), 1.6 + Math.sin(k * Math.PI) * 9 - k * 1.4, lerp(sz, pz, k)); if (Math.random() < 0.5 * c.fx.q) c.fx.spawn({ x: orb.position.x, y: orb.position.y, z: orb.position.z, vy: 0.3, life: 0.5, s0: 0.25, s1: 0.5, col: '#8a8590', f: PF.smoke, add: false, a: 0.6 }); });
        c.at(c.T + 0.7, () => { const r = c.A(2.6); c.deal(c.circle(px, pz, r), 1.0, { kb: 7, up: 4, from: [px, pz] }); c.boom(px, pz, r, { shake: 0.3 }); c.fx.burst('debris', px, 0, pz, { n: 6 }); c.sfx('explode', px, pz, 0.7); });
      }));
    } }),
  overdrive: ab({ name: 'Overdrive', slot: 'T', elem: 'blast', cd: 15, mul: 0.45, aoe: '12 shells · 105° · vent 4.5 m', type: 'AOE', icon: ['overdrive', 'blast'],
    desc: 'Push the gunblade into overdrive: hammer out 12 exploding shells in a sweeping arc in front of you, then vent the heat in a blazing shockwave all around you.',
    run(c) {
      c.anim('sweepFire', { dur: 1.7 }); c.lock(1.95, 0.12); c.sfx('charge');
      const yaw = c.yaw, cols = c.cols;
      c.every(0.2, 0.12, 12, i => {
        const a = yaw + lerp(0.9, -0.9, i / 11), x = c.cx, z = c.cz, mx = x + Math.sin(a) * 1.4, mz = z + Math.cos(a) * 1.4;
        c.burst('sparks', mx, 1.15, mz, { n: 4 }); c.light(mx, mz, cols[1], 4, 6, 0.08, 1.2); c.sfx('gunshot', x, z, 0.45);
        if (i % 3 === 0) c.fx.burst('smoke', mx, 1.2, mz, { n: 2 });
        if (i % 2 === 0) c.fx.spawn({ x, y: 1.3, z, vx: -Math.cos(yaw) * rand(2, 3), vy: rand(3, 4.5), vz: Math.sin(yaw) * rand(2, 3), life: 0.6, s0: 0.18, s1: 0.18, col: '#ffd23a', f: PF.shell, g: 14, vr: 16, add: false });
        c.proj({ vis: 'orb', orbR: 0.17, x: mx, z: mz, y: 1.15, yaw: a, speed: 26, range: c.L(4 + (i % 3) * 1.8), r: 0.6, mul: 0.45, kb: 2,
          onEnd: p => { const r = c.A(1.9); c.deal(c.circle(p.x, p.z, r), 0.45, { kb: 5, up: 2, from: [p.x, p.z], noExtra: i % 2 === 1 }); c.boom(p.x, p.z, r, { shake: 0.12, dome: i % 2 === 0 }); } });
        c.shake(0.08);
      });
      c.at(1.75, () => {
        const x = c.cx, z = c.cz, r = c.A(4.5);
        c.deal(c.circle(x, z, r), 2.0, { kb: 11, up: 4, heavy: true, from: [x, z] });
        c.boom(x, z, r, { shake: 0.6 }); c.slash({ span: 360, r0: 0.8, r1: r, dur: 0.4, sweep: 0.4, cols: C.fire }); c.fx.burst('smoke', x, 0.6, z, { n: 14, scale: 1.4 }); c.fx.burst('fire', x, 0.4, z, { n: 14, scale: 1.4 });
        c.flash(cols[1], 0.15); c.stop(0.05); c.sfx('explode'); c.sfx('whoosh', null, null, 0.7);
      });
    } }),

  // ===== Rock Guitar: sound waves, an amp and strings =====
  riff_wave: ab({ name: 'Riff Wave', slot: 'B', basic: true, elem: 'sonic', cd: 0, mul: 0.5, desc: 'The strum sends a cone of sound forward that dazes the peas.',
    run(c) {
      const r = c.A(4.2); c.deal(c.arc(c.cx, c.cz, c.yaw, 120, r), 0.5, { kb: 5 });
      for (let i = 0; i < 3; i++) c.at(i * 0.06, () => c.slash({ span: 120, r0: 0.8 + i * 1.1, r1: 1.15 + i * 1.1, dur: 0.24, sym: true, y: 1.0, a: 1.4, sweep: 0.001 }));
      const [x, z] = c.fwd(1.4, c.yaw, c.cx, c.cz); notes(c, x, z, 3); c.sfx('chord', null, null, 0.5);
    } }),
  power_chord: ab({ name: 'Power Chord', slot: 'E', elem: 'sonic', cd: 5, mul: 1.5, aoe: '3 sound lines · 7 m', type: 'Line', icon: ['chord', 'sonic'],
    desc: 'Slam the guitar into the ground on a power chord. Three shockwaves of sound tear forward in a fan, popping up like an equalizer, blasting and dazing every pea they cross.',
    run(c) {
      c.anim('slam', { dur: 0.6 }); c.lock(0.62, 0); c.sfx('charge', null, null, 0.6);
      c.at(0.33, () => {
        const x0 = c.cx, z0 = c.cz, len = c.L(7), hit = new Set(), [ix, iz] = c.fwd(1.2, c.yaw, x0, z0);
        c.sfx('chord'); c.sfx('slam', null, null, 0.6); c.shake(0.45); c.stop(0.05);
        c.ring(ix, iz, c.A(2), { dur: 0.3 }); c.burst('dust', ix, 0, iz, { n: 8 }); notes(c, ix, iz, 5);
        for (const da of [-0.42, 0, 0.42]) {
          const a = c.yaw + da, [ex, ez] = c.reach(ix + Math.sin(a) * len, iz + Math.cos(a) * len, ix, iz), L = Math.hypot(ex - ix, ez - iz), n = Math.max(2, Math.round(L / 0.55)), pts = [];
          for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; pts.push([ix + (ex - ix) * k, iz + (ez - iz) * k, i * 0.03]); }
          eqBars(c, pts, { yaw: a, h: 1.5, w: 0.36 });
          const steps = Math.ceil(n / 2);
          c.every(c.T, 0.06, steps, i => { const k = Math.min(1, (i + 1) / steps), px = ix + (ex - ix) * k, pz = iz + (ez - iz) * k; c.deal(c.circle(px, pz, c.A(1.15)).filter(e => !hit.has(e.id) && hit.add(e.id)), 1.5, { kb: 7, up: 2, from: [ix, iz] }); if (i % 2 === 1) notes(c, px, pz, 1, { y: 1.6 }); });
        }
      });
    } }),
  amp_stack: ab({ name: 'Amp Stack', slot: 'R', elem: 'sonic', cd: 10, mul: 0.8, aoe: '4.2 m booms · 4 times', type: 'AOE', icon: ['amp', 'sonic'],
    desc: 'A giant amplifier crashes down where you aim and blasts four booming chords. Each boom knocks every pea within 4.2 m back and dazes it.',
    run(c) {
      const [x, z] = c.aim(c.L(7), 2); c.face(Math.atan2(x - c.x, z - c.z));
      c.anim('strum', { dur: 0.5 }); c.lock(0.5, 0.3); c.sfx('chord', null, null, 0.6);
      c.at(0.15, () => {
        const cols = c.cols, amp = ampMesh(cols), r = c.A(4.2);
        amp.rotation.y = Math.atan2(x - c.cx, z - c.cz) + Math.PI; amp.position.set(x, 9, z);
        let pulse = 0;
        c.fx.addFx(amp, 3.0, (e, k, dt) => { const t = e.t; amp.position.y = t < 0.25 ? 9 * (1 - (t / 0.25) ** 2) : 0; pulse = Math.max(0, pulse - dt * 4); for (const s of amp.userData.cones) s.scale.set(1 + pulse * 0.25, 1 + pulse * 0.25, 1 + pulse * 3); amp.scale.setScalar(t > 2.75 ? Math.max(0.01, 1 - (t - 2.75) / 0.25) : 1 + pulse * 0.05); });
        c.fx.decal({ x, z, r: c.A(1.6), dur: 0.25, col: cols[1] });
        c.at(c.T + 0.25, () => { c.deal(c.circle(x, z, c.A(1.6)), 0.8, { kb: 6, up: 2, from: [x, z] }); c.burst('dust', x, 0, z, { n: 12, scale: 1.2 }); c.fx.burst('debris', x, 0, z, { n: 6 }); c.ring(x, z, c.A(2.2), { dur: 0.3 }); c.shake(0.4); c.sfx('thump', x, z); });
        c.every(c.T + 0.6, 0.55, 4, i => {
          pulse = 1;
          c.deal(c.circle(x, z, r), 0.8, { kb: 7, from: [x, z], noExtra: i > 1 });
          c.ring(x, z, r, { dur: 0.45, r0: 0.8 }); c.ring(x, z, r * 0.6, { dur: 0.35, y: 1.2, r0: 0.6, flash: false });
          c.fx.dome({ x, y: 0.9, z, r0: 0.8, r1: r * 0.7, dur: 0.3, col: cols[1], rim: cols[0], squash: 0.35, a: 0.6 });
          const pts = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; pts.push([x + Math.cos(a) * r * 0.8, z + Math.sin(a) * r * 0.8, (k % 3) * 0.02]); } eqBars(c, pts, { h: 1.1, w: 0.3, dur: 0.45 });
          notes(c, x, z, 4, { y: 2.2 }); c.light(x, z, cols[i % 2 ? 2 : 1], 5, r * 2.2, 0.25, 1.6); c.shake(0.25); c.sfx('chord', x, z, 0.7); c.sfx('thump', x, z, 0.6);
        });
      });
    } }),
  string_snare: ab({ name: 'String Snare', slot: 'T', elem: 'sonic', cd: 15, mul: 0.9, aoe: 'Ties 6 peas in 9 m', type: 'Multi target', icon: ['strings', 'sonic'],
    desc: 'Shoot glowing guitar strings into up to 6 peas and tie them to you. Strum three times to send shockwaves down the strings, then rip them all together into one huge final chord.',
    run(c) {
      const T0 = c.nearest(c.x, c.z, c.L(9), 6), cols = c.cols;
      c.anim('strum', { dur: 0.5 }); c.sfx('chord', null, null, 0.7);
      if (!T0.length) { c.lock(0.5, 0.3); c.at(0.2, () => { const [x, z] = c.fwd(2, c.yaw, c.cx, c.cz); c.ring(x, z, c.A(2.4), { dur: 0.35 }); notes(c, x, z, 5); }); return; }
      c.lock(2.3, 0.15);
      c.at(0.12, () => {
        const strs = T0.map(e => ({ e, m: new THREE.Mesh(BEAM_GEO, G(cols[1], { add: true, opacity: 0.9 })) })), grp = new THREE.Group(); for (const s of strs) grp.add(s.m);
        let vib = 0;
        c.fx.addFx(grp, 2.1, (fe, k, dt) => {
          vib = Math.max(0, vib - dt * 3); const ox = c.cx, oz = c.cz;
          for (const s of strs) { const e = s.e, dx = e.x - ox, dz = e.z - oz, L = Math.hypot(dx, dz) || 0.01; s.m.position.set((ox + e.x) / 2, 1.0, (oz + e.z) / 2); s.m.rotation.set(0, Math.atan2(dx, dz), 0); const w = 0.035 * (1 + vib * 2.5 * (0.6 + 0.4 * Math.sin(fe.t * 60 + L))); s.m.scale.set(w, w, L); s.m.visible = e.st !== 'dead' && k < 1; }
        });
        for (const s of strs) { c.fx.streak({ x: c.cx, y: 1.1, z: c.cz }, { x: s.e.x, y: 1, z: s.e.z }, { w: 0.25, cols, dur: 0.2, a: 2 }); c.burst('sparks', s.e.x, 1, s.e.z, { n: 6 }); }
        c.deal(T0, 0.4, { kb: -3, slow: [0.35, 2.2], from: [c.cx, c.cz] }); c.sfx('crack');
        // three strums shake the strings
        c.every(c.T + 0.35, 0.45, 3, i => {
          c.anim('strum', { dur: 0.42 }); vib = 1;
          const A = T0.filter(e => e.st !== 'dead'); if (A.length) c.deal(A, 0.9, { kb: 1, stun: 0.3, from: [c.cx, c.cz], noExtra: i > 0 });
          for (const e of A) { c.burst('magic', e.x, 1, e.z, { n: 5 }); c.ring(e.x, e.z, 1.1, { dur: 0.25, flash: false }); notes(c, e.x, e.z, 1, { y: 1.6 }); }
          notes(c, c.cx, c.cz, 3, { y: 1.6 }); c.ring(c.cx, c.cz, 1.6, { dur: 0.3, flash: false }); c.sfx('chord', null, null, 0.8); c.shake(0.2);
        });
        // rip them all together into one chord
        c.at(c.T + 1.75, () => {
          const [px, pz] = c.fwd(2.6, c.yawNow, c.cx, c.cz), A = T0.filter(e => e.st !== 'dead'), r = c.A(3.4);
          c.anim('slam', { dur: 0.5 });
          if (A.length) c.deal(A, 0.6, { kb: -11, from: [px, pz], noExtra: true });
          for (const e of A) c.fx.streak({ x: e.x, y: 1, z: e.z }, { x: px, y: 1, z: pz }, { w: 0.4, cols, dur: 0.25, a: 2 });
          c.at(c.T + 0.22, () => {
            c.deal(c.circle(px, pz, r), 2.0, { kb: 10, up: 5, heavy: true, from: [px, pz] });
            c.boom(px, pz, r, { shake: 0.6 }); notes(c, px, pz, 8, { y: 1.5 });
            const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; pts.push([px + Math.cos(a) * r * 0.85, pz + Math.sin(a) * r * 0.85, k * 0.012]); } eqBars(c, pts, { h: 1.8, w: 0.34, dur: 0.6 });
            c.sfx('chord', px, pz); c.sfx('explode', px, pz, 0.7); c.flash(cols[1], 0.15); c.stop(0.06);
          });
        });
      });
    } })

};
for (const k in ABIL) ABIL[k].id = k;

// the ultimates (V): the cinematic lives in cinematic.js; this is the info + damage
export const ULTS = {
  heros_judgment: { name: "Hero's Judgment", mul: 14, r: 9, elem: 'holy', icon: ['sun', 'holy'], desc: 'Leap into the sky and come down with a cross of pure light that judges every pea within 9 m.' },
  colossus_strike: { name: 'Colossus Strike', mul: 9, r: 12, elem: 'fire', icon: ['meteor', 'fire'], desc: 'Summon a gigantic burning sword from the sky. It crashes down and the shockwave burns everything within 12 m.' },
  blossom_storm: { name: 'Blossom Storm', mul: 22, r: 11, elem: 'bleed', icon: ['blossom', 'bleed'], desc: 'Teleport between the peas in a storm of pink petals, cutting them all, then sheathe your katana and watch them burst.' },
  assassins_dance: { name: "Assassin's Dance", mul: 34, r: 10, elem: 'poison', icon: ['clones', 'poison'], desc: 'Split into four shadow clones that dash through every pea within 10 m and drench them in poison.' },
  blood_tornado: { name: 'Blood Tornado', mul: 12, r: 10, elem: 'bleed', icon: ['tornado', 'bleed'], desc: 'Become a crimson tornado that sucks the peas in, shreds them and throws them out.' },
  thunder_descent: { name: 'Thunder Descent', mul: 15, r: 11, elem: 'shock', icon: ['spear', 'shock'], desc: 'Fly up into the storm clouds and hurl down a giant lightning spear that electrifies the whole area.' },
  worldbreaker: { name: 'Worldbreaker', mul: 9, r: 12, elem: 'fire', icon: ['magma', 'fire'], desc: 'Smash the hammer so hard the ground cracks open with magma, then a dome of force erupts from the cracks.' },
  grim_eclipse: { name: 'Grim Eclipse', mul: 14, r: 11, elem: 'void', icon: ['moon', 'void'], desc: 'The sky goes dark. A giant spectral reaper rises behind you and reaps every pea in one swing.' },
  absolute_zero: { name: 'Absolute Zero', mul: 16, r: 12, elem: 'ice', icon: ['snowflake', 'ice'], desc: 'Freeze the whole area to absolute zero, every pea turns to ice, then you shatter them all at once.' },
  event_horizon: { name: 'Event Horizon', mul: 15, r: 16, elem: 'void', icon: ['horizon', 'void'], desc: 'Charge the blade to its limit and release a giant crescent wave of plasma that wipes out the peas in front of you.' },
  hydra_venom: { name: 'Hydra Venom', mul: 20, r: 11, elem: 'poison', icon: ['hydra', 'poison'], desc: 'Three giant venom serpents burst out of the ground and strike every pea around you, then spit a cloud of poison over the whole area.' },
  dragon_rage: { name: 'Dragon Rage', mul: 39, r: 11, elem: 'fire', icon: ['dragon', 'fire'], desc: 'A spectral dragon rises behind you and roars. You blaze from pea to pea in a storm of burning claws, then the dragon breathes fire over everything.' },
  eternal_winter: { name: 'Eternal Winter', mul: 18, r: 12, elem: 'ice', icon: ['blizzard', 'ice'], desc: 'Call an endless winter: a blizzard swallows the area, giant icicles crash down on every pea and one freezing cut shatters them all.' },
  raging_storm: { name: 'Raging Storm', mul: 7.5, r: 12, elem: 'shock', icon: ['thundercloud', 'shock'], desc: 'Raise the maul to the sky and summon a raging storm. Lightning strikes every pea again and again, then the maul comes down in a thunder slam.' },
  oblivion: { name: 'Oblivion', mul: 11.5, r: 12, elem: 'void', icon: ['oblivion', 'void'], desc: 'The world turns black and white. Void echoes of you cut through every pea at once, then a giant rift opens in the sky and collapses on them all.' },
  thousand_cranes: { name: 'Thousand Cranes', mul: 30, r: 11, elem: 'wind', icon: ['cranes', 'wind'], desc: 'Throw both fans into the sky. They burst into a flock of glowing paper cranes that dive through every pea again and again, then the fans fall back in a hurricane.' },
  dawnbreaker: { name: 'Dawnbreaker', mul: 17, r: 11, elem: 'holy', icon: ['dawn', 'holy'], desc: 'Night falls for a moment, then a second sun rises behind you. Beams of dawn lock onto every pea and the sun crashes down in a wave of light.' },
  aegis_phalanx: { name: 'Aegis Phalanx', mul: 16, r: 11, elem: 'holy', icon: ['phalanx', 'holy'], desc: 'A ring of giant golden shields slams down around the peas and closes in, crushing them together, then you leap up and smash the middle with your shield.' },
  doomsday_cannon: { name: 'Doomsday Cannon', mul: 13.5, r: 12, elem: 'blast', icon: ['cannon', 'blast'], desc: 'Plant the gunblade and turn it into a giant cannon. Mark every pea, load the shell, and fire one huge blast that splits into a carpet of explosions.' },
  grand_finale: { name: 'Grand Finale', mul: 14.5, r: 12, elem: 'sonic', icon: ['finale', 'sonic'], desc: 'A stage rises out of the ground with speakers and spotlights. Shred a solo that hits every pea in time with the beat, then end it with a power slide and a sound blast.' }
};
// ultimates take about a minute of fighting to charge, so they hit hard: 2.5x the numbers above
export const ULT_DMG_K = 2.5;
for (const u of Object.values(ULTS)) u.mul *= ULT_DMG_K;

// ---------- evolutions ----------
// Weapon levels (inventory) evolve the abilities: E at level 5, R at 10, T at 15 and the ultimate (V) at 20. An
// evolution keeps the ability but makes it much stronger, gives it its own extra effect on the peas it hits (fx)
// and a signature twist per tier: E a golden echo, R two azure twins of you that cast it with you, T a mythic
// rune that explodes after it, and V an encore finale at the end of the film (see cinematic.js).
export const TIERS = {
  E: { key: 'E', lvl: 5, name: 'Evolved', dmg: 1.35, aoe: 1.2, cd: 0.85, echo: 0.5, cols: ['#fffbe0', '#ffd23f', '#ff9a1a'], perk: 'a golden echo repeats it' },
  R: { key: 'R', lvl: 10, name: 'Ascended', dmg: 1.45, aoe: 1.25, cd: 0.8, twin: 0.4, cols: ['#effbff', '#62dcff', '#2a6cff'], perk: 'two azure twins of you cast it with you' },
  T: { key: 'T', lvl: 15, name: 'Mythic', dmg: 1.55, aoe: 1.3, cd: 0.8, burst: 1.6, cols: ['#ffe8f6', '#ff4a9a', '#8a2aff'], perk: 'a mythic rune explodes after it' },
  V: { key: 'V', lvl: 20, name: 'Transcendent', dmg: 1.5, aoe: 1.2, cols: ['#ffffff', '#ffb8f0', '#7ae8ff'], perk: 'an encore finale strikes every pea again' }
};
export const EVO = TIERS.E, EVO_COLS = TIERS.E.cols;
const TIER_FLAG = { E: 'evo', R: 'evoR', T: 'evoT', V: 'evoV' };
const pct = k => Math.round((k - 1) * 100) + '%';
// what an evolution adds, in words (shop, inventory)
export const tierPerks = slot => { const T = TIERS[slot]; return slot === 'V' ? `+${pct(T.dmg)} damage, +${pct(T.aoe)} area and ${T.perk}` : `+${pct(T.dmg)} damage, +${pct(T.aoe)} area, ${Math.round((1 - T.cd) * 100)}% faster cooldown and ${T.perk}`; };
// fx: the extra effect on the peas it hits, el: its element, cols: its own colours, burst (T): where the mythic
// rune explodes ('self' = on you, otherwise where you aimed), style (V): the encore finale
export const EVOLVE = {
  // ----- E (weapon level 5) -----
  dash_slash:      { name: 'Phantom Dash Slash', fx: 'xcut',    desc: 'Every pea you cut is hit again by a golden X-cut.' },
  ground_splitter: { name: 'Volcanic Splitter',  fx: 'magma',   desc: 'Lava bursts out of the crack, throws the peas up and sets them on fire.' },
  quickdraw:       { name: 'Crimson Quickdraw',  fx: 'bleed',   desc: 'Your cuts open deep wounds that make the peas bleed hard.' },
  venom_flurry:    { name: 'Viper Flurry',       fx: 'cloud',   desc: 'Leaves a toxic cloud that keeps poisoning every pea inside.' },
  hatchet_throw:   { name: 'Splinter Hatchet',   fx: 'split',   desc: 'Every pea the hatchet hits bursts into splinters that cut the peas around it.' },
  piercing_thrust: { name: 'Lightning Thrust',   fx: 'chain',   desc: 'Lightning jumps from every pea you pierce to up to 3 more and stuns them.' },
  stomp_shock:     { name: 'Quake Stomp',        fx: 'quake',   desc: 'A second, bigger aftershock rolls out and stuns the peas again.' },
  reap:            { name: 'Soul Reap',          fx: 'souls',   desc: 'Souls fly out of every pea you reap and heal you even more.' },
  frost_slash:     { name: 'Glacier Slash',      fx: 'shatter', desc: 'Ice shards burst out of every pea you hit and freeze the peas next to it.' },
  plasma_slash:    { name: 'Supernova Slash',    fx: 'nova',    desc: 'Both hits blow up in a pink supernova that blasts the peas around them.' },
  venom_lash:      { name: 'Hydra Lash',         fx: 'hydra',   desc: 'Two more venom lashes fan out to the sides and yank those peas in too.' },
  rending_dash:    { name: 'Dragonfire Dash',    fx: 'flame',   desc: 'Each dash leaves a trail of dragonfire that burns peas standing in it.' },
  glacial_lunge:   { name: 'Absolute Zero',      fx: 'freeze',  desc: 'Every pea you pass freezes solid.' },
  thunderclap:     { name: 'Thundergod Clap',    fx: 'storm',   desc: 'Lightning bolts strike down on the peas you hit and shock the ones next to them.' },
  rift_step:       { name: 'Void Rift Step',     fx: 'void',    desc: 'A small black hole opens where you come out and pulls the peas in.' },
  gale_wall:       { name: 'Cyclone Wall',       fx: 'cyclone', desc: 'A little cyclone breaks off the wall and keeps rolling forward, sucking in and cutting every pea it passes.' },
  sunbeam:         { name: 'Solar Lance',        fx: 'flare',   desc: 'Every pea the beam burns gets a sun mark that flares up a moment later and burns the peas around it.' },
  shield_rush:     { name: 'Lion Crest Rush',    fx: 'crest',   desc: 'A golden phantom shield charges on ahead of you and bashes and stuns the peas in front once more.' },
  recoil_blast:    { name: 'Shrapnel Blast',     fx: 'shrapnel', desc: 'Every pea the blast hits bursts into hot shrapnel that cuts the peas behind it.' },
  power_chord:     { name: 'Encore Chord',       fx: 'notes',   desc: 'Every pea the chord hits gets a music note over its head. On the next beat all the notes blow up together.' },
  // ----- R (weapon level 10) -----
  whirlwind:         { name: 'Tempest of Blades',   fx: 'blades',    el: 'normal', cols: ['#ffffff', '#cfe8ff', '#6a8aff'], desc: 'Spectral swords rain down on every pea you cut.' },
  titan_sweep:       { name: 'Cataclysm Sweep',     fx: 'shockwave', el: 'fire',   desc: 'A wall of fire rolls out from the sweep and blasts every pea around you away.' },
  thousand_cuts:     { name: 'Ten Thousand Cuts',   fx: 'echoes',    el: 'bleed',  cols: ['#ffe8f0', '#ff5a8a', '#9a0a3a'], desc: 'Every cut leaves three afterimage slashes that cut the pea again.' },
  fan_of_knives:     { name: 'Storm of Knives',     fx: 'barrage',   el: 'poison', desc: 'Every pea a knife hits is struck by a barrage of homing venom knives.' },
  berserker_spin:    { name: 'Maelstrom Spin',      fx: 'vortex',    el: 'bleed',  desc: 'A blood maelstrom drags the peas into the middle and shreds them.' },
  lightning_javelin: { name: 'Thunderdome Javelin', fx: 'dome',      el: 'shock',  cols: ['#f0fbff', '#7ad8ff', '#2a7aff'], desc: 'A dome of lightning closes over the peas and zaps everything inside.' },
  seismic_line:      { name: 'Titan Fault',         fx: 'pillars',   el: 'blast',  desc: 'Pillars of magma burst up under the peas on the line and launch them.' },
  soul_harvest:      { name: 'Soul Crusher',        fx: 'gravity',   el: 'void',   desc: 'A field of souls pins the peas to the ground, then crushes them.' },
  crystal_spikes:    { name: 'Crystal Bloom',       fx: 'bloom',     el: 'ice',    desc: 'A flower of ice crystals blooms around every pea and freezes the peas next to it.' },
  photon_dash:       { name: 'Photon Minefield',    fx: 'mines',     el: 'blast',  cols: ['#fff0fb', '#ff6ad8', '#b42aff'], desc: 'You leave photon mines on the peas you pass and they blow up a moment later.' },
  serpent_coil:      { name: 'Basilisk Coil',       fx: 'geyser',    el: 'poison', cols: ['#fffbd0', '#d8ff3a', '#6a8a00'], desc: 'Acid geysers erupt under the coiled peas and throw them up.' },
  claw_frenzy:       { name: 'Dragon Fang Frenzy',  fx: 'echoes',    el: 'fire',   desc: 'Every claw hit leaves burning afterimage claws that rake the pea again.' },
  frost_nova:        { name: 'Permafrost Wave',     fx: 'shockwave', el: 'ice',    desc: 'A second wave of frost rolls out and freezes the peas solid.' },
  chain_lightning:   { name: 'Storm Web',           fx: 'web',       el: 'shock',  desc: 'The lightning keeps jumping between the peas nearby, many more times.' },
  void_cleave:       { name: 'Abyssal Blades',      fx: 'blades',    el: 'void',   desc: 'Blades of the void fall from black rifts onto every pea you cut.' },
  updraft:           { name: 'Sky Prison',          fx: 'skyprison', el: 'wind',   desc: 'As the peas fall, a sphere of wind catches them, lifts them up again and cuts them, then slams them down.' },
  sanctuary:         { name: 'Seraph Halo',         fx: 'halo',      el: 'holy',   desc: 'A halo of light closes around every pea in the circle and binds it in place.' },
  ricochet_shield:   { name: 'Mirror Shield',       fx: 'mirror',    el: 'normal', cols: ['#ffffff', '#cfe8ff', '#6a8aff'], desc: 'Every bounce splits off a mirror image of the shield that flies on to another pea.' },
  mortar_volley:     { name: 'Cluster Barrage',     fx: 'cluster',   el: 'blast',  desc: 'Every shell throws out three bomblets that bounce away and go off a moment later.' },
  amp_stack:         { name: 'Feedback Loop',       fx: 'resonance', el: 'sonic',  desc: 'The peas hit start to resonate: rings of equalizer bars burst out around them and knock the peas next to them.' },
  // ----- T (weapon level 15) -----
  blade_wave:        { name: 'Heaven Splitter',     fx: 'pillars',   el: 'holy',   desc: 'Pillars of holy light strike down on every pea the wave cuts.' },
  inferno_cleave:    { name: 'Meteor Cleave',       fx: 'meteor',    el: 'fire',   rock: true, desc: 'A burning meteor crashes down where the peas were cleaved.' },
  shadow_step:       { name: 'Blood Moon Step',     fx: 'moon',      el: 'bleed',  burst: 'self', desc: 'A blood moon rises and a crimson crescent cuts every pea around you and heals you.' },
  toxic_vanish:      { name: 'Venom Eruption',      fx: 'geyser',    el: 'poison', burst: 'self', desc: 'Toxic geysers erupt under every pea you poison.' },
  earthshatter_leap: { name: 'Comet Leap',          fx: 'comet',     el: 'blast',  desc: 'A blazing comet follows you down and craters the landing.' },
  storm_vault:       { name: 'Starfall Vault',      fx: 'starfall',  el: 'shock',  desc: 'Lightning stars fall all over the place you vaulted into.' },
  gravity_well:      { name: 'Collapsing Star',     fx: 'gravity',   el: 'blast',  cols: ['#fff8e0', '#ffc23a', '#ff5a1a'], desc: 'The well collapses into a dying star that crushes the peas and blows them away.' },
  death_spiral:      { name: 'Spiral of Ruin',      fx: 'starfall',  el: 'void',   cols: ['#e8fff4', '#6affc0', '#0a7a5a'], burst: 'self', desc: 'Ghostly stars fall around you and burst among the peas.' },
  shatter_prison:    { name: 'Diamond Tomb',        fx: 'crystalize', el: 'ice',   desc: 'The peas are sealed in diamond, then the diamond shatters for huge damage.' },
  nova_burst:        { name: 'Hypernova Barrage',   fx: 'barrage',   el: 'blast',  cols: ['#fff0fb', '#ff6ad8', '#8a2aff'], burst: 'self', desc: 'Plasma bolts fly out of you at every pea the nova hits.' },
  viper_strike:      { name: 'Venom Maelstrom',     fx: 'vortex',    el: 'poison', desc: 'A whirlpool of venom drags the peas together and melts them.' },
  dragon_pounce:     { name: 'Inferno Pounce',      fx: 'meteor',    el: 'fire',   cols: ['#fff0c0', '#ff3a1a', '#7a0a00'], desc: 'A dragon fireball crashes down right after your pounce.' },
  avalanche:         { name: 'Comet Avalanche',     fx: 'comet',     el: 'ice',    desc: 'An ice comet smashes down behind the avalanche and freezes the crater.' },
  storm_hammer:      { name: 'Thunder Dome',        fx: 'dome',      el: 'shock',  desc: 'A dome of storm lightning closes over the peas and zaps them again and again.' },
  singularity:       { name: 'Collapsing Cosmos',   fx: 'starfall',  el: 'void',   desc: 'Void stars rain down around the singularity and burst on the peas.' },
  eye_of_storm:      { name: 'Storm of Feathers',   fx: 'feathers',  el: 'wind',   burst: 'self', desc: 'The storm sheds a spiral of razor feathers that fly out all around you.' },
  little_sun:        { name: 'Solar Flare',         fx: 'solarflare', el: 'holy',  cols: ['#fff6d8', '#ffb43a', '#ff4a1a'], desc: 'The sun throws out three solar flares that arc down onto the peas and explode.' },
  bastion:           { name: 'Bastion of Lances',   fx: 'lances',    el: 'holy',   burst: 'self', desc: 'When the dome bursts, golden lances shoot out of the ground under the peas and pin them there.' },
  overdrive:         { name: 'Orbital Strike',      fx: 'airstrike', el: 'blast',  desc: 'Red targets lock onto the peas, then strikes from the sky come down on them.' },
  string_snare:      { name: 'Symphony of Strings', fx: 'symphony',  el: 'sonic',  desc: 'The tied peas are strung together into one giant string that is plucked three times.' },
  // ----- V, the ultimates (weapon level 20) -----
  heros_judgment:  { name: "Heaven's Verdict",   style: 'pillars', el: 'holy',   desc: 'Encore: pillars of holy light judge every pea one by one.' },
  colossus_strike: { name: "Titan's Wrath",      style: 'swords',  el: 'fire',   desc: 'Encore: giant burning greatswords rain down and impale every pea.' },
  blossom_storm:   { name: 'Sakura Requiem',     style: 'slashes', el: 'bleed',  cols: ['#fff0f6', '#ff8ac0', '#c2185b'], desc: 'Encore: a storm of petal blades cuts every pea at the same moment.' },
  assassins_dance: { name: 'Phantom Massacre',   style: 'slashes', el: 'poison', desc: 'Encore: shadow X-cuts slice through every pea at once.' },
  blood_tornado:   { name: 'Crimson Cataclysm',  style: 'geysers', el: 'bleed',  desc: 'Encore: geysers of blood burst up under every pea.' },
  thunder_descent: { name: 'Heavenfall Thunder', style: 'storm',   el: 'shock',  desc: 'Encore: lightning strikes every pea again and again.' },
  worldbreaker:    { name: 'Planet Cracker',     style: 'meteors', el: 'blast',  desc: 'Encore: molten meteors crash down on every pea.' },
  grim_eclipse:    { name: 'Total Eclipse',      style: 'rift',    el: 'void',   desc: 'Encore: void rifts open over every pea and collapse on them.' },
  absolute_zero:   { name: 'Frozen Eternity',    style: 'nova',    el: 'ice',    desc: 'Encore: a nova of absolute cold shatters every pea.' },
  event_horizon:   { name: 'Big Bang',           style: 'nova',    el: 'void',   cols: ['#fff0fb', '#ff6ad8', '#6a2aff'], desc: 'Encore: a new star is born and blows every pea away.' },
  hydra_venom:     { name: 'Nine-Headed Plague', style: 'geysers', el: 'poison', desc: 'Encore: venom geysers erupt under every pea.' },
  dragon_rage:     { name: 'Dragon Apocalypse',  style: 'meteors', el: 'fire',   desc: 'Encore: dragon fireballs rain down on every pea.' },
  eternal_winter:  { name: 'Ice Age',            style: 'meteors', el: 'ice',    desc: 'Encore: ice comets crash down on every pea.' },
  raging_storm:    { name: 'Storm of Ages',      style: 'swords',  el: 'shock',  desc: 'Encore: giant thunder mauls fall from the storm onto every pea.' },
  oblivion:        { name: 'Void Collapse',      style: 'rift',    el: 'void',   cols: ['#ffffff', '#d0d0e0', '#2a2a3a'], desc: 'Encore: black and white rifts swallow every pea.' },
  thousand_cranes: { name: 'Ten Thousand Cranes', style: 'cranes', el: 'wind',   desc: 'Encore: a glowing paper crane dives onto every pea.' },
  dawnbreaker:     { name: 'Eternal Dawn',       style: 'sunrays', el: 'holy',   desc: 'Encore: rays from the risen sun burn every pea one by one.' },
  aegis_phalanx:   { name: 'Golden Bulwark',     style: 'shields', el: 'holy',   desc: 'Encore: giant golden shields slam down on every pea.' },
  doomsday_cannon: { name: 'Armageddon Barrage', style: 'shells',  el: 'blast',  desc: 'Encore: shells whistle down from the sky onto every pea.' },
  grand_finale:    { name: 'Standing Ovation',   style: 'notes',   el: 'sonic',  desc: 'Encore: giant music notes crash down on every pea in time with the beat.' }
};
for (const k in EVOLVE) { const e = EVOLVE[k]; e.cols = e.cols || (e.el ? ELEM_COLS[e.el] : null); }
// the evolved version of a weapon's ability in a slot (E R T V), or null
export const evolved = (wid, slot) => { const W = WEAPONS[wid], i = 'ERTV'.indexOf(slot), id = W && i >= 0 ? W.abil[i] : null; return id && EVOLVE[id] ? { id, slot, tier: TIERS[slot], ...EVOLVE[id] } : null; };
export const evolvedE = wid => evolved(wid, 'E');
// the tier a cast runs at, from the caster's mods (evo, evoR, evoT come from the weapon level)
const tierOf = (slot, m, id) => m && TIER_FLAG[slot] && m[TIER_FLAG[slot]] && EVOLVE[id] ? slot : null;

// a glowing magic circle (the mythic rune, the V encore) drawn once on a canvas
let runeTx = null;
function runeTex() {
  if (runeTx) return runeTx;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), R = rng(77); g.translate(S / 2, S / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const circ = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  circ(123, 5); circ(108, 2.5); circ(72, 3); circ(38, 2.5);
  g.lineWidth = 3;
  for (const o of [0, Math.PI / 3]) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = o + i / 3 * TAU - Math.PI / 2; g.lineTo(Math.cos(a) * 107, Math.sin(a) * 107); } g.stroke(); }
  g.lineWidth = 2.4;
  for (let i = 0; i < 20; i++) { g.save(); g.rotate(i / 20 * TAU); g.translate(0, -115.5); g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo((R() - 0.5) * 9, (R() - 0.5) * 8); g.lineTo((R() - 0.5) * 9, (R() - 0.5) * 8); } g.stroke(); g.restore(); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - Math.PI / 2; g.beginPath(); g.arc(Math.cos(a) * 72, Math.sin(a) * 72, 6, 0, TAU); g.fill(); }
  g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
  runeTx = new THREE.CanvasTexture(cv); runeTx.colorSpace = THREE.SRGBColorSpace;
  return runeTx;
}
const RUNE_GEO = new THREE.PlaneGeometry(2, 2); RUNE_GEO.rotateX(-Math.PI / 2); RUNE_GEO.userData.keep = true;
// fx: a magic circle on the ground that grows in, spins and brightens for dur seconds. o: { spin, a, y, grow }
export function rune(fx, x, z, r, col, dur, o = {}) {
  const m = new THREE.MeshBasicMaterial({ map: runeTex(), color: new THREE.Color(col), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const mesh = new THREE.Mesh(RUNE_GEO, m); mesh.position.set(x, o.y ?? 0.09, z); mesh.renderOrder = 2;
  const spin = o.spin ?? 1.8, a = o.a ?? 1, grow = o.grow ?? 0.25;
  fx.addFx(mesh, dur, (e, k) => { const s = r * (k < grow ? 0.55 + 0.45 * Math.sin(k / grow * Math.PI / 2) : 1); mesh.scale.set(s, 1, s); mesh.rotation.y = e.t * spin; m.opacity = a * Math.min(1, e.t / 0.12) * (0.65 + 0.35 * k) * (k > 0.92 ? (1 - k) / 0.08 : 1); });
  return mesh;
}
const GEM = new THREE.OctahedronGeometry(1, 0); GEM.userData.keep = true;

// ---------- R evolution: an azure twin of the caster ----------
// It appears beside you, really casts the ability (dashes, leaps and teleports too) at 40% damage, and fades.
class Twin {
  constructor(sys, src, x, z, yaw) {
    this.sys = sys; this.src = src; this.id = src.id; this.name = src.name; this.wid = src.wid;
    this.x = x; this.z = z; this.y = 0; this.yaw = yaw; this.mv = null; this.critNext = false; this.busyWeapon = 0; this.alive = true;
    this.t = 0; this.out = -1; this.vanishT = 0; this.c = null;
    this.P = sys.twinBean(src.wid); this.bean = this.P ? this.P.bean : null;
    if (this.bean) { this.bean.stopAct(); this.sync(); sys.twinFx(x, z, true); }
  }
  dash(tx, tz, dur) { this.mv = { x0: this.x, z0: this.z, x1: tx, z1: tz, t: 0, dur, h: 0, ease: 1 }; }
  leap(tx, tz, dur, h) { this.mv = { x0: this.x, z0: this.z, x1: tx, z1: tz, t: 0, dur, h, ease: 0 }; }
  lock() {} iframes() {}
  heal(f) { if (this.src.heal) this.src.heal(f * 0.5); }
  teleport(x, z, yaw) { this.x = x; this.z = z; this.mv = null; if (yaw !== undefined) this.yaw = yaw; }
  face(yaw) { this.yaw = yaw; }
  vanish(t) { this.vanishT = t; }
  sync() { const r = this.bean.root; r.position.set(this.x, this.y, this.z); r.rotation.y = this.yaw; }
  // false once it has faded out
  update(dt) {
    if (!this.P) return false;
    this.t += dt;
    if (this.mv) { const M = this.mv; M.t += dt; const u = Math.min(1, M.t / M.dur), e = M.ease ? 1 - Math.pow(1 - u, 2.2) : u; this.x = lerp(M.x0, M.x1, e); this.z = lerp(M.z0, M.z1, e); this.y = M.h * 4 * u * (1 - u); if (u >= 1) { this.mv = null; this.y = 0; } }
    if (this.vanishT > 0) this.vanishT -= dt;
    if (this.out < 0 && this.t > 0.9 && (!this.c || !this.c.busy || this.t > 3.5)) { this.out = 0; this.sys.twinFx(this.x, this.z, false); }
    if (this.out >= 0) this.out += dt;
    const k = Math.min(1, this.t / 0.15) * (this.out >= 0 ? Math.max(0, 1 - this.out / 0.35) : 1) * (this.vanishT > 0 ? 0.3 : 1), b = this.bean;
    b.mat.opacity = 0.62 * k; b.flash = 0.45; this.sync(); b.root.visible = k > 0.02;
    b.update(dt, { speed: 0, grounded: this.y < 0.05, vy: 0, roll: -1 });
    const fx = this.sys.w.stage.fx;
    if (k > 0.3 && Math.random() < 0.55 * fx.q) fx.spawn({ x: this.x + rand(-0.35, 0.35), y: this.y + rand(0.2, 1.3), z: this.z + rand(-0.35, 0.35), vx: 0, vy: rand(0.4, 1.1), vz: 0, life: rand(0.35, 0.6), s0: rand(0.1, 0.18), s1: 0.02, col: Math.random() < 0.5 ? TIERS.R.cols[0] : TIERS.R.cols[1], f: PF.dot });
    if (this.out >= 0.35) { this.free(); return false; }
    return true;
  }
  free() { const P = this.P; if (!P) return; this.P = null; this.bean.stopAct(); this.bean.root.visible = false; this.bean.root.removeFromParent(); P.tr.sink(-1); P.busy = false; }
}

// ---------- the runner: active ability scripts + their projectiles/zones ----------
export class AbilitySystem {
  // w: the world (game or shop preview) with stage, map, enemies, hit(), sfx(), shake(), hitstop(), flash()
  constructor(w) { this.w = w; this.ctxs = []; this.things = []; this.twins = []; this.pool = []; }
  // P: { x, z, yaw, ax, az, seed, own, mods, ghost }
  cast(caster, id, P) {
    const def = ABIL[id]; if (!def) return null;
    const ev = tierOf(def.slot, P.mods, id);
    const c = new Ctx(this, caster, def, P); c.aid = id; c.ev = ev;
    this.ctxs.push(c);
    if (ev && !P.ghost) this.evoFlare(c);
    try { def.run(c); } catch (e) { console.error(e); }
    if (P.ghost || def.slot === 'V' || def.basic) return c;
    // upgrade: Echo repeats the ability a moment later as a ghost at half damage
    if (P.mods && P.mods.echo) this.ghostCast(caster, def, P, ev, -0.65, 1);
    // upgrades Double Cast (40%) / Twin Souls (always): a spirit casts it again at full damage (the seed decides, so every machine agrees)
    if (P.mods && P.mods.dbl && rng((P.seed || 1) * 31 + 7)() < P.mods.dbl) this.ghostCast(caster, def, P, ev, -0.32, 9, DBL_COLS, 1);
    // evolved E: a golden echo of the ability 0.4 s later at half damage
    if (ev === 'E') this.ghostCast(caster, def, P, ev, -0.4, 2, TIERS.E.cols, TIERS.E.echo);
    // ascended R: two azure twins appear beside you and cast it with you
    if (ev === 'R') for (const s of [-1, 1]) this.twinCast(caster, def, P, s);
    // mythic T: a rune appears where you aimed (or under you), charges and explodes
    if (ev === 'T') this.mythic(c);
    return c;
  }
  ghostCast(caster, def, P, ev, T, seed, cols, dmgK) {
    const g = new Ctx(this, caster, def, { ...P, ghost: true, seed: (P.seed || 1) + seed }); g.aid = def.id; g.ev = ev; g.T = T;
    if (cols) g.cols = cols; if (dmgK) g.dmgK = dmgK;
    this.ctxs.push(g); try { def.run(g); } catch (e) { console.error(e); }
  }
  twinCast(caster, def, P, s) {
    const T = TIERS.R, rx = Math.cos(P.yaw) * 1.7 * s, rz = -Math.sin(P.yaw) * 1.7 * s, map = this.w.map;
    const f = map ? map.ray(P.x, P.z, P.x + rx, P.z + rz, 0.55) : 1, x = P.x + rx * f, z = P.z + rz * f;
    const tw = new Twin(this, caster, x, z, P.yaw); if (!tw.bean) return;
    const ax = (P.ax ?? P.x + Math.sin(P.yaw) * 6) + rx, az = (P.az ?? P.z + Math.cos(P.yaw) * 6) + rz;
    const g = new Ctx(this, tw, def, { ...P, x, z, ax, az, seed: (P.seed || 1) + 5 + s }); g.aid = def.id; g.ev = 'R'; g.twin = true; g.cols = T.cols; g.dmgK = T.twin; g.T = -0.12;
    tw.c = g; this.twins.push(tw); this.ctxs.push(g);
    try { def.run(g); } catch (e) { console.error(e); }
  }
  // the spectral bean a twin wears (a few are kept and reused)
  twinBean(wid) {
    let P = this.pool.find(p => !p.busy);
    if (!P) {
      if (this.pool.length >= 6) return null;
      const b = new Bean({ color: TIERS.R.cols[1] }); b.mat.transparent = true; b.mat.opacity = 0.62; b.mat.needsUpdate = true; b.blob.visible = false;
      const tr = this.w.stage.fx.trail(TIERS.R.cols, 0.2); b.trailSink = (k, a, c) => tr.sink(k, a, c);
      P = { bean: b, tr, busy: false }; this.pool.push(P);
    }
    const b = P.bean; b.setWeapon(wid); b.root.traverse(o => { o.castShadow = false; }); b.showWeapon(true); b.root.visible = true; this.w.stage.scene.add(b.root); P.busy = true;
    return P;
  }
  twinFx(x, z, appear) {
    const fx = this.w.stage.fx, cols = TIERS.R.cols;
    fx.burst('magic', x, appear ? 1 : 0.9, z, { cols, n: appear ? 14 : 8, scale: appear ? 1.1 : 0.8 });
    if (appear) { fx.ring({ x, z, r0: 0.3, r1: 1.7, dur: 0.35, cols, flash: false }); fx.light({ x, y: 1.4, z, col: cols[1], i: 3.5, d: 6, dur: 0.3 }); }
  }
  // the start of an evolved cast: a flash in the tier's colours around the caster (everybody sees it)
  evoFlare(c) {
    const cols = TIERS[c.ev].cols, big = c.ev !== 'E';
    c.ring(c.x, c.z, big ? 2.3 : 1.7, { cols, dur: 0.4, r0: 0.4 });
    c.fx.burst('magic', c.x, 1, c.z, { cols, n: big ? 18 : 12, scale: 1.1 });
    c.fx.burst('sparks', c.x, 0.4, c.z, { cols, n: big ? 12 : 8 });
    c.light(c.x, c.z, cols[1], big ? 6 : 4.5, 8, 0.35);
    if (c.ev === 'T') c.fx.pillar({ x: c.x, z: c.z, r: 0.7, h: 5, dur: 0.45, col: cols[1], rim: cols[0], a: 0.8 });
  }
  // mythic T: the rune shows up after the ability, charges for half a second and explodes (1.6x weapon damage)
  mythic(c) {
    const T = TIERS.T, cols = T.cols, E = EVOLVE[c.aid];
    c.at(0.45, () => {
      let x, z; if (E.burst === 'self') { x = c.cx; z = c.cz; } else [x, z] = c.aim(c.L(7.5), 2.5);
      const r = c.A(3.1);
      rune(c.fx, x, z, r, cols[1], 0.55);
      rune(c.fx, x, z, r * 0.62, cols[0], 0.55, { spin: -2.6, a: 0.7, y: 0.1 });
      c.fx.burst('magic', x, 0.3, z, { cols, n: 12, scale: 1.2 }); c.sfx('charge', x, z, 0.7);
      c.tick(0.55, () => { if (Math.random() < 0.7) { const a = rand(0, TAU), rr = Math.sqrt(Math.random()) * r; c.fx.spawn({ x: x + Math.cos(a) * rr, y: 0.15, z: z + Math.sin(a) * rr, vx: 0, vy: rand(2, 4.5), vz: 0, life: rand(0.3, 0.5), s0: rand(0.14, 0.26), s1: 0.03, col: cols[(Math.random() * 2) | 0], f: PF.dot }); } });
      c.at(1.0, () => {
        c.fx.pillar({ x, z, r: r * 0.55, h: 11, dur: 0.6, col: cols[1], rim: cols[0], a: 1.5 });
        c.fx.dome({ x, y: 0, z, r0: r * 0.2, r1: r, dur: 0.5, col: cols[1], rim: cols[0], squash: 0.7 });
        c.ring(x, z, r * 1.25, { cols, dur: 0.55 }); c.ring(x, z, r * 0.8, { cols, dur: 0.4, y: 1.2, flash: false });
        c.fx.burst('explosion', x, 0.2, z, { cols, scale: 1.3 }); c.fx.burst('magic', x, 0.6, z, { cols, n: 22, scale: 1.6 }); c.fx.burst('sparks', x, 0.5, z, { cols, n: 18, scale: 1.4 });
        c.light(x, z, cols[1], 9, r * 3, 0.5, 1.5); c.shake(0.55); c.flash(cols[1], 0.18); c.sfx('nova', x, z, 0.9); c.sfx('explode', x, z, 0.6);
        c.deal(c.circle(x, z, r), T.burst, { elem: c.def.elem, kb: 7, up: 6, from: [x, z], heavy: true, noExtra: true, cols });
      });
    });
  }
  // the evolved ability's own extra effect on the peas it hits (only on the caster's machine, like all damage)
  evoHit(c, list) {
    const E = EVOLVE[c.aid]; if (!E || !c.own || !list.length) return;
    const n = c._evoN = (c._evoN || 0) + 1; if (n > 12) return;            // a cast can't trigger it endlessly
    const first = n === 1, live = list.filter(e => e.st !== 'dead'), N = o => ({ noExtra: true, ...o });
    const el = E.el || c.def.elem || 'normal', cols = E.cols || c.cols;
    let x = 0, z = 0; for (const e of list) { x += e.x; z += e.z; } x /= list.length; z /= list.length;
    const near = (e, r, skip) => c.circle(e.x, e.z, r).filter(o => o !== e && (!skip || !skip.has(o.id)));
    switch (E.fx) {
      case 'xcut': {      // a golden X-cut on every pea a moment later
        const yaw = c.yaw;
        c.at(c.T + 0.22, () => {
          for (const e of list.slice(0, 8)) {
            for (const s of [yaw + Math.PI / 4, yaw - Math.PI / 4]) { const dx = Math.sin(s) * 1.05, dz = Math.cos(s) * 1.05; c.streak(e.x - dx, e.z - dz, e.x + dx, e.z + dz, { w: 0.5, dur: 0.3, cols: EVO_COLS, a: 1.8, y: 1 }); }
            c.fx.burst('hit', e.x, 1, e.z, { cols: EVO_COLS, scale: 0.9 });
          }
          c.deal(list.filter(e => e.st !== 'dead').slice(0, 8), 0.7, N({ kb: 2 })); c.sfx('slash', x, z, 0.8); c.shake(0.15);
        });
        break;
      }
      case 'magma': {     // lava bursts out under the peas
        c.spikes(list.slice(0, 6).map(e => [e.x, e.z]), { col: '#5a2416', glow: '#ff8a2a', h: 1.4, r: 0.36, dur: 1 });
        for (const e of list.slice(0, 6)) c.fx.burst('fire', e.x, 0.3, e.z, { n: 7, scale: 1.2 });
        c.deal(live, 0.45, N({ elem: 'fire', up: 5, kb: 1 })); c.light(x, z, '#ff7a1a', 5, 8, 0.4, 0.8);
        if (first) c.sfx('explode', x, z, 0.55);
        break;
      }
      case 'bleed': {     // deep wounds
        c.deal(live, 0.6, N({ elem: 'bleed', kb: 0 }));
        for (const e of list.slice(0, 8)) { c.fx.burst('bleed', e.x, 1, e.z, { n: 9 }); c.slash({ x: e.x, z: e.z, yaw: c.yaw, span: 90, r0: 0.1, r1: 1.2, dur: 0.22, cols: C.bleed, y: 1, roll: 1.2 }); }
        break;
      }
      case 'cloud': {     // a toxic cloud in front of you (once)
        if (!first) break;
        const [cx, cz] = c.fwd(c.A(1.8), c.yaw, c.cx, c.cz);
        c.zone({ x: cx, z: cz, r: c.A(2.6), dur: 3.5, every: 0.45, mul: 0.32, elem: 'poison', kind: 'poison', cols: C.poison });
        c.fx.burst('poison', cx, 0.5, cz, { n: 14, scale: 1.3 }); c.sfx('hiss', cx, cz, 0.7);
        break;
      }
      case 'split': {     // splinters burst from every pea the hatchet hits
        const done = c._split || (c._split = new Set());
        for (const e of list) {
          if (done.has(e.id)) continue; done.add(e.id);
          const L = near(e, c.A(2.2)); if (L.length) c.deal(L, 0.55, N({ elem: 'bleed', kb: 3, from: [e.x, e.z] }));
          c.fx.burst('debris', e.x, 0.9, e.z, { n: 7 }); c.fx.burst('bleed', e.x, 1, e.z, { n: 5 }); c.ring(e.x, e.z, c.A(2.2), { dur: 0.28, cols: EVO_COLS, a: 0.7 });
        }
        break;
      }
      case 'chain': {     // lightning jumps on
        const hit = new Set(list.map(e => e.id));
        for (const s of list.slice(0, 4)) {
          let from = s;
          for (let k = 0; k < 3; k++) { const nx = c.nearest(from.x, from.z, 6.5, 1, hit)[0]; if (!nx) break; hit.add(nx.id); c.fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: C.shock, w: 0.26, dur: 0.26 }); c.deal([nx], 0.65, N({ elem: 'shock', kb: 1, stun: 0.6, from: [from.x, from.z] })); c.fx.burst('shock', nx.x, 1, nx.z, { n: 5 }); from = nx; }
        }
        c.sfx('zap', x, z, 0.8);
        break;
      }
      case 'quake': {     // a bigger aftershock (once)
        if (!first) break;
        c.at(c.T + 0.35, () => {
          const r = c.A(5.2), qx = c.cx, qz = c.cz;
          c.deal(c.circle(qx, qz, r), 0.7, N({ kb: 6, up: 3, stun: 1.2, heavy: true, from: [qx, qz] }));
          c.ring(qx, qz, r, { dur: 0.5, cols: EVO_COLS }); c.ring(qx, qz, r * 0.7, { dur: 0.4, cols: EVO_COLS });
          c.fx.burst('dust', qx, 0, qz, { n: 14, scale: 1.5 }); c.fx.burst('debris', qx, 0, qz, { n: 10 }); c.light(qx, qz, '#ffd23f', 6, 10, 0.4);
          c.shake(0.5); c.sfx('slam', qx, qz, 0.9);
        });
        break;
      }
      case 'souls': {     // souls fly back to you and heal
        const k = Math.min(6, live.length || list.length); if (k) c.heal(0.015 * k);
        for (const e of list.slice(0, 6)) { const dx = c.cx - e.x, dz = c.cz - e.z; for (let i = 0; i < 3; i++) c.fx.spawn({ x: e.x, y: 1, z: e.z, vx: dx * 1.6 + rand(-1, 1), vy: rand(1, 2.5), vz: dz * 1.6 + rand(-1, 1), life: 0.55, s0: 0.28, s1: 0.06, col: i ? '#c7a6ff' : '#f4e8ff', f: PF.dot, add: true, drag: 0.4 }); }
        c.fx.burst('heal', c.cx, 0.6, c.cz, { n: 6 }); c.sfx('souls', c.cx, c.cz, 0.7);
        break;
      }
      case 'shatter': {   // ice shards burst out of every pea
        const done = new Set(list.map(e => e.id));
        for (const e of list.slice(0, 6)) {
          const L = near(e, c.A(1.9), done); L.forEach(o => done.add(o.id));
          c.deal([e, ...L].filter(o => o.st !== 'dead'), 0.5, N({ elem: 'ice', kb: 2, freeze: 1.1, from: [e.x, e.z] }));
          c.spikes([[e.x, e.z]], { col: '#e8fbff', glow: '#8ae8ff', h: 1.2, r: 0.3, dur: 0.8 }); c.fx.burst('ice', e.x, 1, e.z, { n: 8 });
        }
        c.sfx('shatter', x, z, 0.8);
        break;
      }
      case 'nova': {      // a pink supernova on the peas hit (twice per cast at most)
        if (n > 2) break;
        const r = c.A(2.7);
        c.boom(x, z, r, { cols: c.cols, shake: 0.35 });
        c.deal(c.circle(x, z, r), 0.8, N({ elem: 'blast', kb: 7, up: 3, from: [x, z] })); c.sfx('nova', x, z, 0.7);
        break;
      }
      case 'hydra': {     // two more lashes fan out to the sides (once)
        if (!first) break;
        const x0 = c.cx, z0 = c.cz;
        for (const da of [-0.5, 0.5]) {
          const a = c.yaw + da, [lx, lz] = c.reach(x0 + Math.sin(a) * c.L(7), z0 + Math.cos(a) * c.L(7), x0, z0), dx = lx - x0, dz = lz - z0, Ln = Math.hypot(dx, dz) || 1, sx = -dz / Ln, sz = dx / Ln;
          let px = x0, pz = z0;
          for (let i = 1; i <= 6; i++) { const k = i / 6, w = Math.sin(k * Math.PI * 2) * 0.4 * (1 - k * 0.5), qx = x0 + dx * k + sx * w, qz = z0 + dz * k + sz * w; c.streak(px, pz, qx, qz, { w: 0.45, dur: 0.34, a: 2, cols: C.poison, y: 0.95 - (i - 1) / 6 * 0.5, y1: 0.95 - k * 0.5 }); px = qx; pz = qz; }
          c.fx.burst('poison', lx, 0.4, lz, { n: 8 });
          c.deal(c.line(x0, z0, lx, lz, c.A(1.6)).filter(e => !list.includes(e)), 1.0, N({ elem: 'poison', kb: -6, from: [x0, z0] }));
        }
        c.sfx('crack', x0, z0, 0.8);
        break;
      }
      case 'flame': {     // dragonfire where you dashed through the peas (no two fires on the same spot)
        if (c._flame && Math.hypot(x - c._flame[0], z - c._flame[1]) < 2.6) break;
        c._flame = [x, z];
        c.zone({ x, z, r: c.A(1.9), dur: 2.6, every: 0.45, mul: 0.3, elem: 'fire', kind: 'fire', cols: C.fire });
        c.fx.burst('fire', x, 0.3, z, { n: 10, scale: 1.3 }); c.sfx('dragon', x, z, 0.5);
        break;
      }
      case 'freeze': {    // everything you pass freezes solid
        c.deal(live, 0.35, N({ elem: 'ice', kb: 0, freeze: 1.7 }));
        for (const e of list.slice(0, 8)) { c.fx.burst('ice', e.x, 1, e.z, { n: 8 }); c.spikes([[e.x, e.z]], { col: '#e8fbff', glow: '#8ae8ff', h: 1.1, r: 0.34, dur: 1.2 }); }
        c.sfx('freeze', x, z, 0.8);
        break;
      }
      case 'storm': {     // bolts from the sky on the peas hit (each pea is struck once per cast)
        const struck = c._struck || (c._struck = new Set());
        for (const e of list.slice(0, 5)) {
          c.fx.bolt({ x: e.x + rand(-0.4, 0.4), y: 9, z: e.z + rand(-0.4, 0.4) }, { x: e.x, y: 0.4, z: e.z }, { cols: C.shock, w: 0.4, dur: 0.3 });
          const L = c.circle(e.x, e.z, c.A(1.7)).filter(o => !struck.has(o.id)); L.forEach(o => struck.add(o.id));
          if (L.length) c.deal(L, 0.7, N({ elem: 'shock', kb: 2, stun: 0.6, from: [e.x, e.z] })); c.fx.burst('shock', e.x, 0.5, e.z, { n: 8 });
        }
        c.light(x, z, '#fff27a', 7, 11, 0.3, 3); c.sfx('thunder', x, z, 0.8);
        break;
      }
      case 'void': {      // a small black hole where you came out (once)
        if (!first) break;
        const vx = c.cx, vz = c.cz;
        c.zone({ x: vx, z: vz, r: c.A(3.6), dur: 2.2, every: 0.35, mul: 0.3, elem: 'void', pull: 5, kind: 'void', cols: C.void });
        c.fx.orb({ x: vx, y: 1.1, z: vz, r: 0.5, col: '#1a0630', rim: '#b46bff', dur: 2.2 }); c.sfx('vortex', vx, vz, 0.7);
        break;
      }
      // ----- R and T (weapon levels 10 and 15) -----
      case 'blades': {     // spectral swords fall from the sky onto the peas (each pea once per cast)
        const done = c._bl || (c._bl = new Set()), L = list.filter(e => !done.has(e.id)).slice(0, 6); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        L.forEach((e, i) => c.at(c.T + 0.1 + i * 0.07, () => {
          const bx = e.x, bz = e.z, r = c.A(1.15);
          c.fx.streak({ x: bx + 0.5, y: 8, z: bz - 0.4 }, { x: bx, y: 0.2, z: bz }, { w: 0.5, cols, dur: 0.22, a: 2 });
          c.spikes([[bx, bz]], { col: cols[0], glow: cols[1], h: 2.1, r: 0.15, dur: 0.75 });
          c.fx.burst('sparks', bx, 0.4, bz, { cols, n: 10 }); c.ring(bx, bz, r, { cols, dur: 0.28, a: 0.9, flash: false });
          c.deal(c.circle(bx, bz, r), 0.6, N({ elem: el, kb: 1, stun: 0.35, from: [bx, bz], cols }));
          if (i === 0) { c.sfx('slash', bx, bz, 0.8); c.light(bx, bz, cols[1], 5, 8, 0.3); }
        }));
        break;
      }
      case 'pillars': {    // a pillar of light (or magma) bursts up under every pea and throws it up (each pea once)
        const done = c._pl || (c._pl = new Set()), L = list.filter(e => !done.has(e.id)).slice(0, 7); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        L.forEach((e, i) => c.at(c.T + 0.08 + i * 0.06, () => {
          const px = e.x, pz = e.z, holy = el === 'holy';
          c.fx.pillar({ x: px, z: pz, r: c.A(0.75), h: holy ? 10 : 6, dur: 0.55, col: cols[1], rim: cols[0], a: 1.4 });
          c.fx.burst(holy ? 'magic' : 'fire', px, 0.3, pz, { cols, n: 10, scale: 1.1 }); if (!holy) c.fx.burst('debris', px, 0, pz, { n: 6 });
          c.ring(px, pz, c.A(1.5), { cols, dur: 0.3, flash: false });
          c.deal(c.circle(px, pz, c.A(1.0)), 0.65, N({ elem: el, kb: 1, up: 7, from: [px, pz], cols }));
          if (i === 0) { c.sfx(holy ? 'heal' : 'explode', px, pz, 0.7); c.shake(0.2); c.light(px, pz, cols[1], 6, 9, 0.5, 2); }
        }));
        break;
      }
      case 'shockwave': {  // a wall of fire (or frost) rolls out from you and blasts the peas away (once per cast)
        if (!first) break;
        const ox = c.cx, oz = c.cz, r = c.A(6), ice = el === 'ice', hit = new Set();
        c.ring(ox, oz, r, { cols, dur: 0.5, r0: 0.6 }); c.ring(ox, oz, r * 0.75, { cols, dur: 0.42, y: 0.6, r0: 0.4, flash: false });
        c.fx.dome({ x: ox, y: 0, z: oz, r0: 1, r1: r * 0.85, dur: 0.45, col: cols[1], rim: cols[0], squash: 0.3, a: 0.7 });
        c.fx.burst(ice ? 'snow' : 'fire', ox, 0.2, oz, { n: 16, scale: 1.6 });
        c.tick(0.45, (dt, k) => {
          const rr = r * (1 - Math.pow(1 - k, 2.4)), L = c.circle(ox, oz, rr).filter(e => !hit.has(e.id)); if (!L.length) return;
          L.forEach(e => hit.add(e.id));
          c.deal(L, 0.75, N({ elem: el, kb: 9, up: 3, from: [ox, oz], freeze: ice ? 1.4 : 0, cols }));
          for (const e of L) c.fx.burst(ice ? 'ice' : 'fire', e.x, 0.8, e.z, { n: 6 });
        });
        c.shake(0.4); c.light(ox, oz, cols[1], 7, r * 2, 0.45); c.sfx(ice ? 'freeze' : 'explode', ox, oz, 0.8);
        break;
      }
      case 'meteor': {     // a meteor (or a dragon fireball) crashes down on the peas a moment later (once per cast)
        if (!first) break;
        const mx = x, mz = z, r = c.A(3.4), sx = mx - 5, sz = mz - 3;
        const orb = c.fx.orb({ x: sx, y: 14, z: sz, r: E.rock ? 0.75 : 0.6, col: cols[1], rim: cols[0], dur: 0.5 });
        if (E.rock) { const core = new THREE.Mesh(SPH, T('#4a2a1a', { emissive: '#ff5a1a', ei: 0.45 })); core.scale.setScalar(0.8); orb.add(core); }
        c.tick(0.5, (dt, k) => { orb.position.set(lerp(sx, mx, k), lerp(14, 0.5, k * k), lerp(sz, mz, k)); c.fx.burst('fire', orb.position.x, orb.position.y, orb.position.z, { n: 2, scale: 0.9 }); });
        c.at(c.T + 0.5, () => {
          c.boom(mx, mz, r, { cols, shake: 0.6 });
          c.fx.burst('debris', mx, 0, mz, { n: E.rock ? 16 : 6 }); c.fx.burst('fire', mx, 0.3, mz, { n: 16, scale: 1.6 });
          c.zone({ x: mx, z: mz, r: r * 0.7, dur: 2.2, every: 0.5, mul: 0.25, elem: 'fire', kind: 'fire', cols: C.fire });
          c.deal(c.circle(mx, mz, r), 1.1, N({ elem: 'fire', kb: 8, up: 5, from: [mx, mz], heavy: true, cols }));
          c.sfx('explode', mx, mz, 1); c.sfx('impact', mx, mz, 0.6); c.flash(cols[1], 0.12);
        });
        c.sfx('whoosh', mx, mz, 0.7);
        break;
      }
      case 'echoes': {     // three afterimage cuts rake every pea again (each pea up to twice per cast)
        const cnt = c._ec || (c._ec = new Map()), L = list.filter(e => (cnt.get(e.id) || 0) < 2).slice(0, 6); if (!L.length) break;
        L.forEach(e => cnt.set(e.id, (cnt.get(e.id) || 0) + 1));
        for (let j = 0; j < 3; j++) c.at(c.T + 0.08 + j * 0.07, () => {
          for (const e of L) { const a = c.R() * Math.PI, dx = Math.sin(a) * 1.25, dz = Math.cos(a) * 1.25; c.streak(e.x - dx, e.z - dz, e.x + dx, e.z + dz, { w: 0.42, dur: 0.22, cols, a: 1.8, y: 0.7 + j * 0.25, y1: 1.3 - j * 0.2 }); }
          const A = L.filter(e => e.st !== 'dead'); if (A.length) c.deal(A, 0.3, N({ elem: el, kb: 0.5, cols }));
          c.sfx(j ? 'hit' : 'slash', L[0].x, L[0].z, 0.5);
        });
        break;
      }
      case 'moon': {       // a blood moon rises, a crescent wave cuts every pea around you and heals you (once)
        if (!first) break;
        c.at(c.T + 0.15, () => {
          const ox = c.cx, oz = c.cz, r = c.A(6.5);
          c.fx.orb({ x: ox, y: 5.5, z: oz, r: 1.1, col: cols[1], rim: cols[0], dur: 0.9 });
          c.slash({ x: ox, z: oz, span: 360, r0: r * 0.55, r1: r, dur: 0.45, y: 0.9, cols, sweep: 0.4, a: 1.6 });
          c.slash({ x: ox, z: oz, span: 360, r0: r * 0.3, r1: r * 0.7, dur: 0.4, y: 1.3, cols, dir: -1, sweep: 0.4 });
          c.ring(ox, oz, r, { cols, dur: 0.5 }); c.fx.burst('petals', ox, 1, oz, { n: 20, scale: 1.4 }); c.fx.burst('bleed', ox, 1, oz, { n: 12, scale: 1.3 });
          const L = c.circle(ox, oz, r); if (L.length) { c.deal(L, 0.9, N({ elem: 'bleed', kb: 6, crit: 0.25, from: [ox, oz], cols })); c.heal(0.01 * Math.min(8, L.length)); }
          c.light(ox, oz, cols[1], 8, 14, 0.6, 4); c.shake(0.4); c.sfx('katana', ox, oz, 0.9); c.flash(cols[1], 0.12);
        });
        break;
      }
      case 'barrage': {    // homing knives / plasma bolts fly from you at every pea hit (each pea once per cast)
        const done = c._ba || (c._ba = new Set()), L = list.filter(e => !done.has(e.id)).slice(0, 6); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        L.forEach((e, i) => { for (let j = 0; j < 3; j++) c.at(c.T + 0.06 + j * 0.06 + i * 0.03, () => {
          if (e.st === 'dead') return;
          const sx = c.cx + (c.R() - 0.5) * 1.6, sz = c.cz + (c.R() - 0.5) * 1.6;
          c.fx.streak({ x: sx, y: 1.5 + c.R(), z: sz }, { x: e.x, y: 0.9, z: e.z }, { w: 0.22, cols, dur: 0.2, a: 2 });
          c.fx.burst('hit', e.x, 0.9, e.z, { cols, scale: 0.6 });
          c.deal([e], 0.22, N({ elem: el, kb: 1, from: [sx, sz], cols }));
          if (j === 0 && i === 0) c.sfx(el === 'poison' ? 'dagger' : 'energy', e.x, e.z, 0.6);
        }); });
        break;
      }
      case 'geyser': {     // geysers erupt under the peas and throw them up (each pea once per cast)
        const done = c._gy || (c._gy = new Set()), L = list.filter(e => !done.has(e.id)).slice(0, 6); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        L.forEach((e, i) => {
          const gx = e.x, gz = e.z, r = c.A(1.15);
          c.fx.decal({ x: gx, z: gz, r, dur: 0.25, col: cols[1], a: 0.8 });
          c.at(c.T + 0.25 + i * 0.05, () => {
            c.fx.pillar({ x: gx, z: gz, r: r * 0.5, h: 4.5, dur: 0.6, col: cols[1], rim: cols[0], a: 1.2 });
            c.fx.burst(el === 'bleed' ? 'bleed' : 'poison', gx, 0.3, gz, { n: 12, scale: 1.3 }); c.fx.burst('goo', gx, 0.4, gz, { n: 8 });
            for (let k = 0; k < 6; k++) c.fx.spawn({ x: gx, y: 0.3, z: gz, vx: rand(-1.5, 1.5), vy: rand(6, 10), vz: rand(-1.5, 1.5), life: rand(0.6, 0.9), s0: rand(0.2, 0.35), s1: 0.05, col: k % 2 ? cols[0] : cols[1], f: PF.bubble, g: 14 });
            c.deal(c.circle(gx, gz, r), 0.6, N({ elem: el, kb: 0.5, up: 8, from: [gx, gz], cols }));
            if (i === 0) c.sfx('hiss', gx, gz, 0.8);
          });
        });
        break;
      }
      case 'vortex': {     // a whirling vortex pulls the peas together and shreds them (once per cast)
        if (!first) break;
        const vx = x, vz = z, r = c.A(3.4), dur = 1.8;
        c.zone({ x: vx, z: vz, r, dur, every: 0.3, mul: 0.35, elem: el, pull: 6, kind: el === 'poison' ? 'poison' : 'storm', cols });
        let a0 = 0;
        c.tick(dur * (c.m.durK || 1), dt => {
          a0 += dt * 9; if (c.R() > 0.6) return;
          const a = a0 + c.R() * TAU, rr = r * (0.3 + c.R() * 0.7);
          c.streak(vx + Math.cos(a) * rr, vz + Math.sin(a) * rr, vx + Math.cos(a + 0.9) * rr * 0.8, vz + Math.sin(a + 0.9) * rr * 0.8, { w: 0.3, dur: 0.18, cols, a: 1.5, y: 0.4 + c.R() * 1.2 });
        });
        c.fx.burst(el === 'poison' ? 'poison' : 'bleed', vx, 0.6, vz, { n: 14, scale: 1.4 }); c.sfx('vortex', vx, vz, 0.8);
        break;
      }
      case 'comet': {      // a comet streaks down from the sky and craters the spot (once per cast)
        if (!first) break;
        const mx = x, mz = z, r = c.A(3.6), sx = mx + 8, sz = mz - 6, ice = el === 'ice';
        const orb = c.fx.orb({ x: sx, y: 16, z: sz, r: 0.75, col: cols[1], rim: cols[0], dur: 0.45 });
        c.tick(0.42, (dt, k) => { const px = lerp(sx, mx, k), py = lerp(16, 0.5, k), pz = lerp(sz, mz, k); orb.position.set(px, py, pz); c.fx.spawn({ x: px, y: py, z: pz, vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.4, s0: 0.9, s1: 0.1, col: Math.random() < 0.5 ? cols[0] : cols[1], f: PF.dot }); });
        c.at(c.T + 0.42, () => {
          c.boom(mx, mz, r, { cols, shake: 0.7 }); c.fx.burst('debris', mx, 0, mz, { n: 14 }); c.fx.burst(ice ? 'ice' : 'sparks', mx, 0.4, mz, { cols, n: 16, scale: 1.5 });
          const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pts.push([mx + Math.cos(a) * r * 0.75, mz + Math.sin(a) * r * 0.75]); }
          c.spikes(pts, { col: ice ? '#e8fbff' : '#5a3a2a', glow: cols[1], h: 1.3, r: 0.35, dur: 1.4 });
          c.deal(c.circle(mx, mz, r), 1.2, N({ elem: el, kb: 9, up: 6, from: [mx, mz], heavy: true, freeze: ice ? 1.6 : 0, cols }));
          c.sfx('explode', mx, mz, 1); c.sfx(ice ? 'shatter' : 'impact', mx, mz, 0.7); c.flash(cols[1], 0.15);
        });
        c.sfx('whoosh', mx, mz, 0.8);
        break;
      }
      case 'dome': {       // a dome of lightning closes over the peas and zaps everything inside (once per cast)
        if (!first) break;
        const dx0 = x, dz0 = z, r = c.A(3.8);
        c.fx.dome({ x: dx0, y: 0, z: dz0, r0: r * 1.15, r1: r, dur: 1.6, col: cols[1], rim: cols[0], squash: 0.85, a: 0.55 });
        c.ring(dx0, dz0, r, { cols, dur: 0.4, r0: r * 1.3 });
        for (let i = 0; i < 5; i++) c.at(c.T + 0.15 + i * 0.28, () => {
          const L = c.circle(dx0, dz0, r).slice(0, 8);
          for (const e of L.slice(0, 4)) c.fx.bolt({ x: dx0 + (c.R() - 0.5) * r, y: r * 0.8, z: dz0 + (c.R() - 0.5) * r }, { x: e.x, y: 0.9, z: e.z }, { cols, w: 0.22, dur: 0.18 });
          if (L.length) c.deal(L, 0.32, N({ elem: 'shock', kb: 0.5, stun: 0.35, from: [dx0, dz0], cols }));
          c.light(dx0, dz0, cols[1], 6, r * 2.5, 0.2, 2); if (i % 2 === 0) c.sfx('zap', dx0, dz0, 0.6);
        });
        c.sfx('thunder', dx0, dz0, 0.8);
        break;
      }
      case 'starfall': {   // stars fall all over the area around the peas and burst (once per cast)
        if (!first) break;
        const sx = x, sz = z, R0 = c.A(4.5);
        for (let i = 0; i < 9; i++) {
          const a = c.R() * TAU, rr = Math.sqrt(c.R()) * R0, px = sx + Math.cos(a) * rr, pz = sz + Math.sin(a) * rr;
          c.at(c.T + 0.1 + i * 0.09, () => {
            c.fx.streak({ x: px - 1.5, y: 9, z: pz - 1 }, { x: px, y: 0.3, z: pz }, { w: 0.4, cols, dur: 0.2, a: 2 });
            c.at(c.T + 0.12, () => {
              c.ring(px, pz, c.A(1.6), { cols, dur: 0.3, flash: false }); c.fx.burst('sparks', px, 0.4, pz, { cols, n: 10 }); c.fx.burst('magic', px, 0.4, pz, { cols, n: 6 });
              c.fx.spawn({ x: px, y: 0.6, z: pz, life: 0.25, s0: 1.8, s1: 2.6, col: cols[0], f: PF.star, rot: rand(0, TAU), fin: 0.01 });
              c.deal(c.circle(px, pz, c.A(1.6)), 0.45, N({ elem: el, kb: 3, up: 2, from: [px, pz], stun: el === 'shock' ? 0.3 : 0, cols }));
              if (i % 3 === 0) c.sfx(el === 'shock' ? 'zap' : 'nova', px, pz, 0.5);
            });
          });
        }
        c.light(sx, sz, cols[1], 7, 12, 1.0, 3);
        break;
      }
      case 'gravity': {    // a crushing field pins the peas down, then slams them (once per cast)
        if (!first) break;
        const gx = x, gz = z, r = c.A(3.6);
        c.fx.decal({ x: gx, z: gz, r, dur: 0.6, col: cols[1], a: 0.9 });
        c.fx.orb({ x: gx, y: 3.2, z: gz, r: 0.55, col: cols[2], rim: cols[1], dur: 0.7 });
        const L0 = c.circle(gx, gz, r); if (L0.length) c.deal(L0, 0.3, N({ elem: el, kb: -4, slow: [0.2, 1.2], from: [gx, gz], cols }));
        c.tick(0.6, () => { for (let i = 0; i < 2; i++) { const a = rand(0, TAU), rr = r * rand(0.6, 1); c.fx.spawn({ x: gx + Math.cos(a) * rr, y: 3.2 + rand(-0.4, 0.4), z: gz + Math.sin(a) * rr, vx: -Math.cos(a) * rr * 1.5, vy: -2, vz: -Math.sin(a) * rr * 1.5, life: 0.5, s0: 0.25, s1: 0.04, col: cols[i], f: PF.dot }); } });
        c.at(c.T + 0.6, () => {
          c.fx.dome({ x: gx, y: 0, z: gz, r0: 0.4, r1: r * 1.1, dur: 0.45, col: cols[1], rim: cols[0], squash: 0.45 });
          c.ring(gx, gz, r * 1.2, { cols, dur: 0.5 }); c.fx.burst('dust', gx, 0, gz, { n: 16, scale: 1.6 }); c.fx.burst('debris', gx, 0, gz, { n: 10 });
          c.deal(c.circle(gx, gz, r), 1.0, N({ elem: el, kb: 7, up: 5, stun: 0.8, heavy: true, from: [gx, gz], cols }));
          c.shake(0.6); c.light(gx, gz, cols[1], 8, r * 3, 0.45); c.sfx('slam', gx, gz, 0.9); c.sfx('void', gx, gz, 0.6);
        });
        c.sfx('rift', gx, gz, 0.7);
        break;
      }
      case 'bloom': {      // a flower of ice crystals blooms around every pea and freezes the peas next to it (each pea once)
        const done = c._bm || (c._bm = new Set()), L = list.filter(e => !done.has(e.id)).slice(0, 5); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        for (const e of L) {
          const pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + c.R(); pts.push([e.x + Math.cos(a) * 0.95, e.z + Math.sin(a) * 0.95]); }
          c.spikes(pts, { col: '#e8fbff', glow: cols[1], h: 1.3, r: 0.22, dur: 1.2, stagger: 0.03 });
          c.fx.burst('ice', e.x, 1, e.z, { n: 8 }); c.fx.burst('snow', e.x, 0.5, e.z, { n: 8 });
          c.ring(e.x, e.z, c.A(2), { cols, dur: 0.35, flash: false });
          c.deal(c.circle(e.x, e.z, c.A(2)), 0.5, N({ elem: 'ice', kb: 1, freeze: 1.4, from: [e.x, e.z], cols }));
        }
        c.sfx('freeze', x, z, 0.8);
        break;
      }
      case 'crystalize': { // the peas are sealed in diamond, then the diamond shatters for big damage (once per cast)
        if (!first) break;
        const L = live.slice(0, 8); if (!L.length) break;
        c.deal(L, 0.2, N({ elem: 'ice', kb: 0, freeze: 1.2, cols }));
        for (const e of L) {
          const m = new THREE.Mesh(GEM, G(cols[1], { add: true, opacity: 0.5 })); m.position.set(e.x, 0.95, e.z);
          const q = c.fx.addFx(m, 0.7, (q, k) => { const s = Math.min(1, q.t / 0.12); m.scale.set(0.8 * s, 1.15 * s, 0.8 * s); m.rotation.y = q.t * 1.5; }); q.keepMat = true;
        }
        c.at(c.T + 0.7, () => {
          for (const e of L) { c.fx.burst('ice', e.x, 1, e.z, { n: 14, scale: 1.3 }); c.fx.burst('sparks', e.x, 1, e.z, { cols, n: 10 }); c.ring(e.x, e.z, c.A(1.6), { cols, dur: 0.3, flash: false }); }
          c.deal(L.filter(e => e.st !== 'dead'), 1.4, N({ elem: 'ice', kb: 5, up: 3, crit: 0.3, heavy: true, cols }));
          c.sfx('shatter', x, z, 1); c.shake(0.45); c.light(x, z, cols[1], 7, 10, 0.4);
        });
        c.sfx('freeze', x, z, 0.7);
        break;
      }
      case 'mines': {      // photon mines are left where the peas were hit and blow up a moment later (6 per cast)
        const nm = c._mn || 0; if (nm >= 6) break;
        const L = list.slice(0, 6 - nm); c._mn = nm + L.length;
        for (const e of L) {
          const mx = e.x, mz = e.z, r = c.A(1.8);
          c.fx.orb({ x: mx, y: 0.3, z: mz, r: 0.28, col: cols[1], rim: cols[0], dur: 0.6 });
          c.fx.decal({ x: mx, z: mz, r, dur: 0.55, col: cols[1], a: 0.7 });
          c.at(c.T + 0.6, () => { c.boom(mx, mz, r, { cols, shake: 0.25 }); c.deal(c.circle(mx, mz, r), 0.55, N({ elem: el, kb: 6, up: 3, from: [mx, mz], cols })); });
        }
        c.at(c.T + 0.6, () => c.sfx('explode', x, z, 0.7)); c.sfx('energy', x, z, 0.5);
        break;
      }
      case 'web': {        // the lightning keeps jumping between the peas nearby, eight more times (twice per cast)
        if (n > 2) break;
        const cnt = new Map(list.map(e => [e.id, 1])); let from = list[0];
        for (let k = 0; k < 8; k++) c.at(c.T + 0.05 + k * 0.06, () => {
          if (!from) return;
          const d = e => Math.hypot(e.x - from.x, e.z - from.z), cand = c.foes().filter(e => e !== from && d(e) < 7.5);
          if (!cand.length) { from = null; return; }
          cand.sort((a, b) => (cnt.get(a.id) || 0) - (cnt.get(b.id) || 0) || d(a) - d(b)); const nx = cand[0]; cnt.set(nx.id, (cnt.get(nx.id) || 0) + 1);
          c.fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols, w: 0.3, dur: 0.22 }); c.fx.burst('shock', nx.x, 1, nx.z, { n: 6 });
          c.deal([nx], 0.35, N({ elem: 'shock', kb: 1, stun: 0.3, from: [from.x, from.z], cols }));
          if (k % 3 === 0) c.sfx('zap', nx.x, nx.z, 0.6);
          from = nx;
        });
        break;
      }
      // ----- the newer weapons -----
      case 'cyclone': {    // a little cyclone breaks off the wind wall and keeps rolling on, sucking peas in (once per cast)
        if (!first) break;
        const yaw = c.yaw, sp = 4.2; let px = x, pz = z, acc = 0;
        c.sfx('gust', x, z, 0.8); c.ring(px, pz, c.A(1.9), { cols, dur: 0.35 });
        c.tick(1.8, dt => {
          const [nx, nz] = c.reach(px + Math.sin(yaw) * sp * dt, pz + Math.cos(yaw) * sp * dt, px, pz); px = nx; pz = nz;
          for (let i = 0; i < 3; i++) { if (Math.random() > c.fx.q) continue; const a = rand(0, TAU), h = rand(0, 2.8), rr = 0.3 + h * 0.42; c.fx.spawn({ x: px + Math.cos(a) * rr, y: h, z: pz + Math.sin(a) * rr, vx: -Math.sin(a) * 7, vy: rand(1.5, 3), vz: Math.cos(a) * 7, life: 0.3, s0: 0.34, s1: 0.06, col: cols[i % 2], f: i === 2 ? PF.spark : PF.feather, rot: a, vr: 8 }); }
          acc += dt; if (acc < 0.25) return; acc = 0;
          const r = c.A(1.9), L = c.circle(px, pz, r);
          if (L.length) c.deal(L, 0.3, N({ elem: 'wind', kb: -4, from: [px, pz], cols }));
          c.ring(px, pz, r, { cols, dur: 0.25, a: 0.6, flash: false });
        });
        break;
      }
      case 'flare': {      // a sun mark on every pea the beam burns; it flares up a moment later (each pea once per cast)
        const done = c._fl || (c._fl = new Set()), L = list.filter(e => !done.has(e.id)).slice(0, 6); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        const marks = L.map(e => c.fx.orb({ x: e.x, y: 2.1, z: e.z, r: 0.16, col: cols[1], rim: cols[0], dur: 0.52 }));
        c.tick(0.5, (dt, k) => L.forEach((e, i) => { marks[i].position.set(e.x, 2.1, e.z); marks[i].scale.setScalar(1 + k * 1.8); }));
        c.at(c.T + 0.5, () => {
          const r = c.A(1.5);
          for (const e of L) {
            c.fx.spawn({ x: e.x, y: 1.6, z: e.z, life: 0.3, s0: 1.4, s1: 2.8, col: cols[0], f: PF.star, rot: rand(0, TAU), fin: 0.01 });
            c.fx.burst('magic', e.x, 1.4, e.z, { cols, n: 10 }); c.fx.streak({ x: e.x, y: 2.4, z: e.z }, { x: e.x, y: 0.2, z: e.z }, { w: 0.5, cols, dur: 0.25, a: 2 });
            c.deal(c.circle(e.x, e.z, r), 0.5, N({ elem: 'holy', kb: 2, from: [e.x, e.z], cols }));
          }
          c.sfx('chime', x, z, 0.7);
        });
        break;
      }
      case 'crest': {      // a golden phantom shield charges on ahead and bashes the peas in front once more (once per cast)
        if (!first) break;
        const yaw = c.yaw, sx = c.cx, sz = c.cz, [ex, ez] = c.reach(sx + Math.sin(yaw) * c.L(7), sz + Math.cos(yaw) * c.L(7), sx, sz), hit = new Set(), gc = EVO_COLS;
        const g = new THREE.Group(); g.add(new THREE.Mesh(HEX_GEO, G(gc[1], { add: true, opacity: 0.45, double: true })), new THREE.Mesh(HEXR_GEO, G(gc[0], { add: true, opacity: 0.95, double: true })));
        g.rotation.y = yaw; g.position.set(sx, 1, sz); g.scale.setScalar(0.3); c.fx.addFx(g, 0.62, () => {});
        c.sfx('clang', sx, sz, 0.6);
        c.tick(0.55, (dt, k) => {
          const px = lerp(sx, ex, k), pz = lerp(sz, ez, k); g.position.set(px, 1, pz); g.scale.setScalar(k > 0.85 ? 1.3 * (1 - (k - 0.85) / 0.15) + 0.01 : Math.min(1.3, 0.3 + k * 8));
          if (Math.random() < 0.8 * c.fx.q) c.fx.spawn({ x: px + rand(-0.7, 0.7), y: rand(0.3, 1.8), z: pz + rand(-0.7, 0.7), vx: -Math.sin(yaw) * 3, vz: -Math.cos(yaw) * 3, vy: rand(0, 1), life: 0.35, s0: 0.3, s1: 0.05, col: gc[Math.random() < 0.5 ? 0 : 1], f: PF.hex, rot: rand(0, TAU) });
          const L = c.circle(px, pz, c.A(1.5)).filter(e => !hit.has(e.id)); if (!L.length) return;
          L.forEach(e => hit.add(e.id));
          c.deal(L, 0.8, N({ elem: el, kb: 9, stun: 0.6, from: [px - Math.sin(yaw), pz - Math.cos(yaw)], cols: gc }));
          for (const e of L) c.fx.burst('hit', e.x, 1, e.z, { cols: gc, scale: 0.9 });
          c.sfx('clang', px, pz, 0.5);
        });
        break;
      }
      case 'shrapnel': {   // every pea the blast hits bursts into hot shrapnel that cuts the peas behind it (each pea once per cast)
        const src = c._sh || (c._sh = new Set()), L = list.filter(e => !src.has(e.id)).slice(0, 5); if (!L.length) break;
        L.forEach(e => src.add(e.id));
        const ox = c.cx, oz = c.cz, hot = ['#ffffff', '#ffd23a', '#ff6a1a'];
        for (const e of L) {
          const base = Math.atan2(e.x - ox, e.z - oz), got = new Set([e.id]);
          for (let j = 0; j < 5; j++) {
            const a = base + (j - 2) * 0.38 + (c.R() - 0.5) * 0.2, [fx, fz] = c.reach(e.x + Math.sin(a) * c.L(3.2), e.z + Math.cos(a) * c.L(3.2), e.x, e.z);
            c.streak(e.x, e.z, fx, fz, { w: 0.14, dur: 0.18, cols: hot, a: 2, y: 0.9, y1: 0.6 });
            for (let i = 0; i < 2; i++) c.fx.spawn({ x: e.x, y: 0.9, z: e.z, vx: Math.sin(a) * rand(10, 16), vy: rand(0.5, 3), vz: Math.cos(a) * rand(10, 16), life: 0.25, s0: 0.14, s1: 0.04, col: hot[i], f: PF.spark, drag: 2 });
            const H = c.line(e.x, e.z, fx, fz, 0.8).filter(o => !got.has(o.id)); H.forEach(o => got.add(o.id));
            if (H.length) c.deal(H, 0.45, N({ elem: 'blast', kb: 4, from: [e.x, e.z], cols: hot }));
          }
          c.fx.burst('sparks', e.x, 0.9, e.z, { n: 8, cols: hot });
        }
        c.sfx('shatter', x, z, 0.45); c.sfx('gunshot', x, z, 0.35);
        break;
      }
      case 'notes': {      // a music note over every pea hit; on the next beat all of them blow up together (each pea once per cast)
        const tag = c._nt || (c._nt = { set: new Set(), list: [], armed: false });
        const L = list.filter(e => !tag.set.has(e.id)).slice(0, Math.max(0, 10 - tag.list.length)); if (!L.length) break;
        for (const e of L) { tag.set.add(e.id); tag.list.push(e); }
        if (tag.armed) break; tag.armed = true;
        let acc = 0;
        c.tick(0.6, (dt, k, t) => { acc += dt; if (acc < 0.07) return; acc = 0; tag.list.forEach((e, i) => { if (e.st !== 'dead') c.fx.spawn({ x: e.x, y: 2.3 + Math.sin(t * 12 + i) * 0.1, z: e.z, life: 0.09, s0: 0.7, s1: 0.7, col: cols[1 + (i % 2)], f: PF.note }); }); });
        c.at(c.T + 0.6, () => {
          const A = tag.list.filter(e => e.st !== 'dead'); if (!A.length) return;
          for (const e of A) { notes(c, e.x, e.z, 3, { y: 1.8, cols }); c.ring(e.x, e.z, c.A(1.3), { cols, dur: 0.3, flash: false }); c.fx.burst('magic', e.x, 1.2, e.z, { cols, n: 6 }); }
          c.deal(A, 0.7, N({ elem: 'sonic', kb: 3, cols }));
          c.sfx('chord', x, z, 0.7); c.shake(0.2);
        });
        break;
      }
      case 'skyprison': {  // as the peas fall a sphere of wind catches them, lifts them again and cuts them, then slams them down (once)
        if (!first) break;
        const px = x, pz = z;
        c.at(c.T + 1.55, () => {
          const r = c.A(3.6), L = c.circle(px, pz, r).slice(0, 12);
          c.fx.dome({ x: px, y: 0, z: pz, r0: r * 0.3, r1: r, dur: 0.5, col: cols[1], rim: cols[0], squash: 0.95, a: 0.6 });
          c.fx.dome({ x: px, y: 0, z: pz, r0: r, r1: r, dur: 1.5, col: cols[1], rim: cols[0], squash: 0.95, a: 0.35 });
          c.ring(px, pz, r, { cols, dur: 0.5 }); c.sfx('gust', px, pz, 0.9);
          if (L.length) c.deal(L, 0.3, N({ elem: 'wind', kb: -3, float: 1.5, from: [px, pz], cols }));
          for (let i = 0; i < 4; i++) c.at(c.T + 0.25 + i * 0.28, () => {
            const A = c.circle(px, pz, r).slice(0, 12), a = c.R() * TAU;
            c.streak(px + Math.cos(a) * r, pz + Math.sin(a) * r, px - Math.cos(a) * r, pz - Math.sin(a) * r, { w: 0.5, cols, dur: 0.25, a: 2, y: 2.4, y1: 1.8 });
            if (A.length) c.deal(A, 0.3, N({ elem: 'wind', kb: 0, float: 0.6, cols }));
            if (i % 2 === 0) c.sfx('whoosh', px, pz, 0.6);
          });
          c.at(c.T + 1.45, () => {
            const A = c.circle(px, pz, r).slice(0, 12);
            if (A.length) c.deal(A, 0.6, N({ elem: 'wind', kb: 2, drop: 1, stun: 0.6, from: [px, pz], cols }));
            c.ring(px, pz, r * 1.1, { cols, dur: 0.4 }); c.fx.burst('dust', px, 0, pz, { n: 14, scale: 1.4 }); c.shake(0.35); c.sfx('slam', px, pz, 0.7);
          });
        });
        break;
      }
      case 'halo': {       // a halo of light closes around every pea in the circle and binds it (each pea once per cast)
        const done = c._ha || (c._ha = new Set()), L = live.filter(e => !done.has(e.id)).slice(0, 6); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        for (const e of L) {
          const g = new THREE.Group(), a = new THREE.Mesh(HALO_GEO, G(cols[0], { add: true, opacity: 0.95 })), b = new THREE.Mesh(HALO_GEO, G(cols[1], { add: true, opacity: 0.55 }));
          b.scale.setScalar(1.18); g.add(a, b); g.rotation.x = Math.PI / 2;
          c.fx.addFx(g, 0.5, (q, k) => { g.position.set(e.x, lerp(2.6, 0.95, k * k), e.z); g.scale.setScalar(lerp(1.5, 0.75, k)); });
        }
        c.at(c.T + 0.48, () => {
          const A = L.filter(e => e.st !== 'dead'); if (!A.length) return;
          for (const e of A) { c.fx.burst('magic', e.x, 1, e.z, { cols, n: 8 }); c.ring(e.x, e.z, 1.0, { cols, dur: 0.25, flash: false, y: 1 }); }
          c.deal(A, 0.55, N({ elem: 'holy', kb: 0, stun: 0.9, cols }));
          c.sfx('chime', x, z, 0.5);
        });
        break;
      }
      case 'mirror': {     // every bounce splits off a mirror image of the shield that flies on to another pea (6 per cast)
        const st = c._mi || (c._mi = { n: 0, hit: new Set() });
        for (const e of list) {
          if (st.n >= 6) break; st.hit.add(e.id);
          const skip = new Set([...st.hit, ...list.map(o => o.id)]), nx = c.nearest(e.x, e.z, c.L(6.5), 1, skip)[0]; if (!nx) continue;
          st.n++; st.hit.add(nx.id);
          const sx = e.x, sz = e.z, g = new THREE.Group();
          g.add(new THREE.Mesh(HEX_GEO, G('#eef6ff', { add: true, opacity: 0.5, double: true })), new THREE.Mesh(HEXR_GEO, G(cols[1], { add: true, opacity: 0.95, double: true })));
          g.scale.setScalar(0.55); g.rotation.x = -Math.PI / 2;
          c.fx.addFx(g, 0.32, (q, k) => { g.position.set(lerp(sx, nx.x, k), 1.0 + Math.sin(k * Math.PI) * 0.6, lerp(sz, nx.z, k)); g.rotation.z = q.t * 25; });
          c.at(c.T + 0.3, () => {
            if (nx.st === 'dead') return;
            c.deal([nx], 0.6, N({ elem: el, kb: 5, stun: 0.4, from: [sx, sz], cols }));
            c.fx.burst('hit', nx.x, 1, nx.z, { cols, scale: 0.9 }); c.fx.burst('sparks', nx.x, 1, nx.z, { cols, n: 6 }); c.sfx('clang', nx.x, nx.z, 0.45);
          });
        }
        break;
      }
      case 'cluster': {    // every shell throws out three bomblets that bounce away and go off a moment later (6 shells per cast)
        const nb = c._cl || 0; if (nb >= 6) break; c._cl = nb + 1;
        for (let j = 0; j < 3; j++) {
          const a = c.R() * TAU, d = c.A(1.6 + c.R() * 1.2), [bx, bz] = c.reach(x + Math.cos(a) * d, z + Math.sin(a) * d, x, z);
          const o = c.fx.orb({ x, y: 0.4, z, r: 0.16, col: cols[1], rim: cols[0], dur: 0.5 });
          c.tick(0.46, (dt, k) => o.position.set(lerp(x, bx, k), 0.25 + Math.abs(Math.sin(k * Math.PI * 2)) * 1.1 * (1 - k * 0.5), lerp(z, bz, k)));
          c.at(c.T + 0.5, () => { const r = c.A(1.3); c.boom(bx, bz, r, { cols, shake: 0.12, dome: false }); c.deal(c.circle(bx, bz, r), 0.35, N({ elem: 'blast', kb: 4, up: 2, from: [bx, bz], cols })); });
        }
        c.at(c.T + 0.5, () => c.sfx('explode', x, z, 0.5));
        break;
      }
      case 'resonance': {  // the peas hit resonate: equalizer rings burst out around them and knock the peas next to them (twice per cast)
        const nr = c._rs || 0; if (nr >= 2) break; c._rs = nr + 1;
        live.slice(0, 5).forEach((e, i) => c.at(c.T + 0.25 + i * 0.05, () => {
          const ex = e.x, ez = e.z, r = c.A(1.8), pts = [];
          for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; pts.push([ex + Math.cos(a) * r * 0.75, ez + Math.sin(a) * r * 0.75, j * 0.012]); }
          eqBars(c, pts, { cols, h: 1.0, w: 0.22, dur: 0.45 });
          c.ring(ex, ez, r, { cols, dur: 0.3, flash: false });
          c.deal(c.circle(ex, ez, r), 0.4, N({ elem: 'sonic', kb: 5, from: [ex, ez], cols }));
          if (i === 0) c.sfx('chord', ex, ez, 0.5);
        }));
        break;
      }
      case 'feathers': {   // the storm sheds a spiral of razor feathers that fly out all around you (once per cast)
        if (!first) break;
        const got = new Map();
        for (let i = 0; i < 14; i++) c.at(c.T + 0.1 + i * 0.07, () => {
          const ox = c.cx, oz = c.cz, a = i * 0.9, [ex, ez] = c.reach(ox + Math.sin(a) * c.L(6.5), oz + Math.cos(a) * c.L(6.5), ox, oz);
          c.streak(ox, oz, ex, ez, { w: 0.22, cols, dur: 0.24, a: 2, y: 1.1, y1: 0.7 });
          for (let j = 0; j < 3; j++) c.fx.spawn({ x: ox, y: 1.1, z: oz, vx: Math.sin(a) * rand(12, 18), vy: rand(-0.5, 1), vz: Math.cos(a) * rand(12, 18), life: 0.35, s0: 0.42, s1: 0.2, col: cols[j % 2], f: PF.feather, rot: a, vr: 6, drag: 1 });
          const H = c.line(ox, oz, ex, ez, 1.0).filter(e => (got.get(e.id) || 0) < 2); H.forEach(e => got.set(e.id, (got.get(e.id) || 0) + 1));
          if (H.length) c.deal(H, 0.4, N({ elem: 'wind', kb: 5, from: [ox, oz], cols }));
          if (i % 3 === 0) c.sfx('whoosh', ox, oz, 0.5);
        });
        break;
      }
      case 'solarflare': { // the sun throws out three solar flares that arc down onto the peas and explode (once per cast)
        if (!first) break;
        const [sx, sz] = c._sun || [x, z], sy = 3.3;
        for (let i = 0; i < 3; i++) c.at(c.T + 0.15 + i * 0.35, () => {
          const near3 = c.nearest(sx, sz, c.L(8), 3), tg = near3[i] || near3[0], a = c.R() * TAU, tx = tg ? tg.x : sx + Math.cos(a) * 3, tz = tg ? tg.z : sz + Math.sin(a) * 3;
          const o = c.fx.orb({ x: sx, y: sy, z: sz, r: 0.3, col: cols[1], rim: cols[0], dur: 0.52 });
          c.tick(0.5, (dt, k) => { const px = lerp(sx, tx, k), pz = lerp(sz, tz, k), py = lerp(sy, 0.4, k) + Math.sin(k * Math.PI) * 3.2; o.position.set(px, py, pz); if (Math.random() < c.fx.q) c.fx.spawn({ x: px, y: py, z: pz, vx: rand(-0.6, 0.6), vy: rand(-0.6, 0.6), vz: rand(-0.6, 0.6), life: 0.4, s0: 0.45, s1: 0.05, col: k > 0.5 ? cols[2] : cols[1], f: PF.flame }); });
          c.at(c.T + 0.5, () => { const r = c.A(2.0); c.boom(tx, tz, r, { cols, shake: 0.3 }); c.fx.burst('fire', tx, 0.3, tz, { n: 10 }); c.deal(c.circle(tx, tz, r), 0.8, N({ elem: el, kb: 6, up: 3, from: [tx, tz], cols })); c.sfx('explode', tx, tz, 0.55); });
          c.sfx('whoosh', sx, sz, 0.5);
        });
        break;
      }
      case 'lances': {     // golden lances of light shoot out of the ground under the peas and pin them there (each pea once per cast)
        const done = c._ln || (c._ln = new Set()), L = live.filter(e => !done.has(e.id)).slice(0, 8); if (!L.length) break;
        L.forEach(e => done.add(e.id));
        L.forEach((e, i) => c.at(c.T + 0.12 + i * 0.05, () => {
          const lx = e.x, lz = e.z, pts = [[lx, lz]];
          for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + c.R(); pts.push([lx + Math.cos(a) * 0.55, lz + Math.sin(a) * 0.55]); }
          c.spikes(pts, { col: '#fff6d0', glow: cols[1], h: 2.4, r: 0.13, dur: 1.3, stagger: 0.03 });
          c.fx.burst('magic', lx, 0.4, lz, { cols, n: 8 });
          for (let j = 0; j < 4; j++) c.fx.spawn({ x: lx, y: 0.3, z: lz, vx: rand(-2, 2), vy: rand(3, 5), vz: rand(-2, 2), life: 0.5, s0: 0.3, s1: 0.05, col: cols[0], f: PF.hex, rot: rand(0, TAU) });
          if (e.st !== 'dead') c.deal([e], 0.7, N({ elem: 'holy', kb: 0, stun: 1.2, cols }));
          if (i === 0) { c.sfx('clang', lx, lz, 0.7); c.shake(0.25); }
        }));
        break;
      }
      case 'airstrike': {  // red targets lock onto the peas, then strikes from the sky come down on them (once per cast)
        if (!first) break;
        const pts = [], red = ['#ffffff', '#ff5a3a', '#ff1a0a'];
        for (const e of [...list, ...c.circle(c.cx, c.cz, c.L(10))]) { if (pts.length >= 3) break; if (pts.every(([px, pz]) => Math.hypot(px - e.x, pz - e.z) > 2.5)) pts.push([e.x, e.z]); }
        pts.forEach(([px, pz], i) => {
          const r = c.A(2.4);
          c.fx.decal({ x: px, z: pz, r, dur: 0.9 + i * 0.12, col: red[2], a: 0.9 });
          c.ring(px, pz, r, { cols: red, dur: 0.9, r0: r * 1.6, flash: false });
          c.at(c.T + 0.9 + i * 0.12, () => {
            c.fx.pillar({ x: px, z: pz, r: 0.35, h: 22, dur: 0.35, col: '#ffd23a', rim: '#ffffff', a: 1.8 });
            c.fx.streak({ x: px, y: 22, z: pz }, { x: px, y: 0, z: pz }, { w: 0.8, cols: ['#ffffff', '#ffd23a', '#ff6a1a'], dur: 0.2, a: 2 });
            c.boom(px, pz, r, { cols, shake: 0.5 }); c.fx.burst('debris', px, 0, pz, { n: 10 });
            c.deal(c.circle(px, pz, r), 1.1, N({ elem: 'blast', kb: 9, up: 6, heavy: true, from: [px, pz], cols }));
            c.sfx('explode', px, pz, 0.9); c.flash('#ffd890', 0.12);
          });
        });
        c.sfx('whistle', x, z, 0.8);
        break;
      }
      case 'symphony': {   // the tied peas are strung together into one giant string that is plucked three times (once per cast)
        if (!first) break;
        const L = live.slice(0, 8); if (!L.length) break;
        const path = [L[0]], left = L.slice(1);
        while (left.length) { const p = path[path.length - 1]; left.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); path.push(left.shift()); }
        for (let j = 0; j < 3; j++) c.at(c.T + 0.2 + j * 0.32, () => {
          const A = path.filter(e => e.st !== 'dead');
          for (let i = 0; i < A.length - 1; i++) { const a = A[i], b = A[i + 1]; c.fx.streak({ x: a.x, y: 1.0, z: a.z }, { x: b.x, y: 1.0, z: b.z }, { w: 0.16, cols, dur: 0.28, a: 2.2 }); }
          for (const e of A) { notes(c, e.x, e.z, 1, { y: 1.6, cols }); c.fx.burst('magic', e.x, 1, e.z, { cols, n: 3 }); }
          if (A.length) c.deal(A, 0.4, N({ elem: 'sonic', kb: 0, cols }));
          c.sfx(j === 2 ? 'chord' : 'chime', x, z, 0.6);
        });
        break;
      }
    }
  }
  // upgrade extras that change what every hit does
  extras(c, list) {
    const m = c.m; if (!m || !list.length || !c.own) return;
    let x = 0, z = 0; for (const e of list) { x += e.x; z += e.z; } x /= list.length; z /= list.length;
    // shockwave and chain lightning at most 5 times a second per ability, so multi-hit abilities stay fair
    const now = performance.now(), big = !c._exT || now - c._exT > 200; if (big) c._exT = now;
    if (m.shock && big) { c.ring(x, z, c.A(3), { cols: C.blast, dur: 0.35 }); c.fx.burst('explosion', x, 0.3, z, { cols: C.blast, scale: 0.7, k: 0.6 }); c.deal(c.circle(x, z, c.A(3)), 0.5 * m.shock, { elem: 'blast', kb: 6, from: [x, z], noExtra: true }); }
    if (m.chain && big) { const hit = new Set(list.map(e => e.id)); let from = list[0]; for (let k = 0; k < 2 * m.chain; k++) { const nx = c.nearest(from.x, from.z, 6, 1, hit)[0]; if (!nx) break; hit.add(nx.id); c.fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: C.shock, w: 0.22, dur: 0.22 }); c.deal([nx], 0.4, { elem: 'shock', kb: 1, noExtra: true, from: [from.x, from.z] }); from = nx; } }
    if (m.burn) { c.deal(list, 0.12 * m.burn, { elem: 'fire', kb: 0, noExtra: true }); for (const e of list) c.fx.burst('fire', e.x, 0.4, e.z, { n: 3 }); }
    if (m.toxic) { c.deal(list, 0.1 * m.toxic, { elem: 'poison', kb: 0, noExtra: true }); }
    if (m.frost) { c.deal(list, 0.08, { elem: 'ice', kb: 0, slow: [0.4, 2], noExtra: true }); for (const e of list) c.fx.burst('ice', e.x, 0.8, e.z, { n: 3 }); }
    if (m.bleed) { c.deal(list, 0.1 * m.bleed, { elem: 'bleed', kb: 0, noExtra: true }); for (const e of list) c.fx.burst('bleed', e.x, 0.9, e.z, { n: 3 }); }
  }
  update(dt) {
    for (const c of this.ctxs) c.update(dt);
    if (this.twins.length) this.twins = this.twins.filter(t => t.update(dt));
    let w = 0;
    for (const t of this.things) { let alive = false; try { alive = t.update(dt); } catch (e) { console.error(e); } if (alive) this.things[w++] = t; else t.ctx.n--; }
    this.things.length = w;
    this.ctxs = this.ctxs.filter(c => c.busy || c.T < 3);
  }
  // keepPool: the twins' beans stay ready for the next cast (the inventory's looping video)
  clear(keepPool = false) {
    for (const t of this.things) if (t.kill) { try { t.kill(); } catch (e) { console.error(e); } }
    this.ctxs.length = 0; this.things.length = 0;
    for (const t of this.twins) t.free(); this.twins.length = 0;
    if (keepPool) return;
    for (const P of this.pool) { P.bean.dispose(); this.w.stage.fx.removeTrail(P.tr); } this.pool.length = 0;
  }
}
export function abilityInfo(id, wid) {
  const d = ABIL[id] || ULTS[id], W = WEAPONS[wid];
  return { ...d, dmg: Math.round(W.dmg * d.mul), elemName: ELEM_NAME[d.elem] || 'Physical' };
}
