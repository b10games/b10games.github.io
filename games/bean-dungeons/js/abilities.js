// The 40 weapon abilities (E, R, T for each weapon) + the ultimate list. Every ability is a short script:
// it plays bean animations, spawns effects at set times and deals damage. The script runs on every machine
// so everybody sees it, but only the caster's own machine decides who got hit (the host checks it).
import { THREE, clamp, lerp, rng, TAU, DEG, rand, wrapAngle, G } from './engine.js';
import { WEAPONS } from './weapons.js';
import { ELEM_COLS, PF } from './fx.js';

const C = ELEM_COLS;
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; const t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
const Y = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const DISC = new THREE.CircleGeometry(1, 40); DISC.rotateX(-Math.PI / 2); DISC.userData.keep = true;
export const ELEM_NAME = { normal: 'Physical', fire: 'Fire', poison: 'Poison', ice: 'Ice', shock: 'Lightning', bleed: 'Bleed', blast: 'Explosive', void: 'Void', holy: 'Holy' };
export const NOMODS = { dmg: 1, cd: 1, aoe: 1, range: 1, dotK: 1, durK: 1 };

// ---------- the script context ----------
class Ctx {
  constructor(sys, caster, def, P) {
    this.sys = sys; this.w = sys.w; this.fx = sys.w.stage.fx; this.c = caster; this.b = caster.bean; this.def = def;
    this.x = P.x; this.z = P.z; this.yaw = P.yaw; this.own = !!P.own; this.R = rng((P.seed || 1) * 7919 + 17);
    this.ax = P.ax ?? P.x + Math.sin(P.yaw) * 6; this.az = P.az ?? P.z + Math.cos(P.yaw) * 6;
    this.m = P.mods || NOMODS; this.W = WEAPONS[caster.wid]; this.cols = def.cols || this.W.col; this.ghost = !!P.ghost; this.dmgK = P.ghost ? 0.5 : 1;
    this.tasks = []; this.T = 0; this.n = 0; this.id = P.cid; this.tgt = +P.tgt || 0;   // tgt: the pea you locked on to
  }
  // ----- time -----
  at(t, f) { this.tasks.push({ t, f, done: false }); }
  every(t0, step, n, f) { for (let i = 0; i < n; i++) this.at(t0 + i * step, () => f(i)); }
  tick(dur, f) { const th = { t: 0, update: dt => { th.t += dt; f(dt, clamp(th.t / dur, 0, 1), th.t); return th.t < dur; } }; this.add(th); return th; }
  add(th) { if (this.T < 0) { const f = th.update; th.update = dt => this.T < 0 ? true : f(dt); } th.ctx = this; this.n++; this.sys.things.push(th); }
  update(dt) { this.T += dt; for (const k of this.tasks) if (!k.done && k.t <= this.T) { k.done = true; try { k.f(); } catch (err) { console.error(err); } } }
  get busy() { return this.n > 0 || this.tasks.some(k => !k.done); }
  // ----- geometry -----
  A(r) { return r * (this.m.aoe || 1); }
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
    const m = this.m, base = this.W.dmg * mul * (m.dmg || 1) * (m.abil || 1) * this.dmgK, el = o.elem || this.def.elem || 'normal';
    const fx0 = o.from ? o.from[0] : this.cx, fz0 = o.from ? o.from[1] : this.cz;
    const cc = (this.W.crit || 0.08) + (o.crit || 0) + (m.crit || 0) + (this.c.critNext ? 1 : 0);
    const hits = list.map(e => {
      let dx = e.x - fx0, dz = e.z - fz0, d = Math.hypot(dx, dz); if (d < 0.05) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); d = 1; }
      const crit = this.R() < cc;
      return { e, dmg: base * (crit ? 1.8 : 1) * (o.k ? o.k(e) : 1), elem: el, crit, kb: o.kb ?? 4, kx: dx / d, kz: dz / d, stun: o.stun, slow: o.slow, freeze: o.freeze, up: o.up, dotK: m.dotK, durK: m.durK };
    });
    this.c.critNext = false;
    this.w.hit(this.c.id, hits, { cols: o.cols || this.cols, heavy: o.heavy, elem: el });
    if (!o.noExtra) this.sys.extras(this, list);
    return list;
  }
  heal(f) { if (this.own && this.c.heal) this.c.heal(f); }
  // ----- the caster's body -----
  anim(name, o = {}) { if (this.ghost) return 0; return this.b.play(name, o); }
  dash(tx, tz, dur, o) { if (this.own && !this.ghost && this.c.dash) this.c.dash(tx, tz, dur, o); }
  leap(tx, tz, dur, h) { if (this.own && !this.ghost && this.c.leap) this.c.leap(tx, tz, dur, h); }
  lock(dur, k = 0, noAtk = true) { if (this.own && !this.ghost && this.c.lock) this.c.lock(dur, k, noAtk); }
  iframes(d) { if (this.own && !this.ghost && this.c.iframes) this.c.iframes(d); }
  tp(x, z, yaw) { if (this.ghost) return; if (this.own && this.c.teleport) this.c.teleport(x, z, yaw); else if (this.b) this.b.root.rotation.y = yaw ?? this.b.root.rotation.y; }
  face(yaw) { if (!this.ghost && this.own && this.c.face) this.c.face(yaw); }
  // ----- looks and sound -----
  sfx(n, x, z, v = 1) { this.w.sfx(n, x ?? this.cx, z ?? this.cz, v * (this.ghost ? 0.5 : 1)); }
  shake(k) { this.w.shake(k * (this.ghost ? 0.5 : 1), this.cx, this.cz, this.own); }
  stop(t) { if (this.own && !this.ghost) this.w.hitstop(t); }
  flash(col, k) { this.w.flash(col, k * (this.own ? 1 : 0.5)); }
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
  // o: { x, z, y, yaw, speed, range, r, mul, elem, kb, up, stun, slow, freeze, pierce, vis ('crescent'|'weapon'|'orb'|'knife'), cols, span, r0, r1,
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
    } });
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
        else if (o.kind === 'ice') fx.spawn({ x, y: rand(0.2, 1.2), z, vy: rand(-0.3, 0.3), life: rand(0.6, 1), s0: rand(0.1, 0.2), s1: 0.03, col: '#dff8ff', f: PF.snow, vr: rand(-3, 3) });
        else { const tx = -Math.sin(a) * 3, tz = Math.cos(a) * 3; fx.spawn({ x, y: rand(0.2, 1.5), z, vx: tx - (x - o.x) * (o.pull ? 2 : 0), vz: tz - (z - o.z) * (o.pull ? 2 : 0), vy: rand(0, 1), life: rand(0.4, 0.8), s0: rand(0.1, 0.22), s1: 0.02, col: cols[i % 2], f: PF.dot, drag: 0.5 }); }
      }
      acc += dt;
      if (acc >= (o.every ?? 0.5)) { acc = 0; const L = this.circle(o.x, o.z, o.r); if (L.length) this.deal(L, o.mul, { elem: o.elem, kb: o.pull ? -o.pull : 0, from: [o.x, o.z], slow: o.slow, noExtra: true }); if (o.onTick) o.onTick(L); }
    });
  }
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
        c.sfx('wave'); c.shake(0.35); c.light(c.cx, c.cz, c.cols[1], 6, 10, 0.4);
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
        });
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
  event_horizon: { name: 'Event Horizon', mul: 15, r: 16, elem: 'void', icon: ['horizon', 'void'], desc: 'Charge the blade to its limit and release a giant crescent wave of plasma that wipes out the peas in front of you.' }
};

// ---------- the runner: active ability scripts + their projectiles/zones ----------
export class AbilitySystem {
  // w: the world (game or shop preview) with stage, map, enemies, hit(), sfx(), shake(), hitstop(), flash()
  constructor(w) { this.w = w; this.ctxs = []; this.things = []; }
  // P: { x, z, yaw, ax, az, seed, own, mods, ghost }
  cast(caster, id, P) {
    const def = ABIL[id]; if (!def) return null;
    const c = new Ctx(this, caster, def, P);
    this.ctxs.push(c);
    try { def.run(c); } catch (e) { console.error(e); }
    // upgrade: Echo repeats the ability a moment later as a ghost at half damage
    if (P.mods && P.mods.echo && !P.ghost && def.slot !== 'V') {
      const g = new Ctx(this, caster, def, { ...P, ghost: true, seed: (P.seed || 1) + 1 }); g.T = -0.65; this.ctxs.push(g);
      try { def.run(g); } catch (e) { console.error(e); }
    }
    return c;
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
  }
  update(dt) {
    for (const c of this.ctxs) c.update(dt);
    let w = 0;
    for (const t of this.things) { let alive = false; try { alive = t.update(dt); } catch (e) { console.error(e); } if (alive) this.things[w++] = t; else t.ctx.n--; }
    this.things.length = w;
    this.ctxs = this.ctxs.filter(c => c.busy || c.T < 3);
  }
  clear() { this.ctxs.length = 0; this.things.length = 0; }
}
export function abilityInfo(id, wid) {
  const d = ABIL[id] || ULTS[id], W = WEAPONS[wid];
  return { ...d, dmg: Math.round(W.dmg * d.mul), elemName: ELEM_NAME[d.elem] || 'Physical' };
}
