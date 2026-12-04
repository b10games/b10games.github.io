// The ten ultimate cinematics. When anyone presses V the whole dungeon freezes, every machine plays the same
// short film from the same camera at the same moment (the leader picks the start time), and when it ends
// the damage lands and everything continues exactly where it stopped.
import { THREE, clamp, lerp, rand, TAU, damp } from './engine.js';
import { Bean } from './bean.js';
import { WEAPONS } from './weapons.js';
import { ULTS } from './abilities.js';
import { ELEM_COLS } from './fx.js';

const sm = k => k * k * (3 - 2 * k);

export class Cinematics {
  constructor(game) { this.g = game; this.active = false; this.pending = false; this.c = null; this.bean = null; this.fxDt = 0; this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40 }; }
  // m: { pid, wid, id, x, z, yaw, seed, tg: [[id, x, z]], dmg, at }
  start(m) {
    const g = this.g;
    if (this.c) this.end();
    this.m = m; this.active = true; this.pending = false; this.c = null; this.fxDt = 0;
    this.wait = m.at && g.net && g.net.active ? clamp(m.at - g.net.now(), 0, 0.6) : 0;
    g.input.reset();
  }
  begin() {
    const g = this.g, m = this.m, pl = m.pid === g.me ? g.local : g.remotes.get(m.pid);
    const c = this.c = new Ctx(this, m, pl);
    this.bean = c.bean;
    if (c.bean) { this.save = { x: c.bean.root.position.x, y: c.bean.root.position.y, z: c.bean.root.position.z, ry: c.bean.root.rotation.y, s: c.bean.root.scale.x }; c.bean.stopAct(); c.bean.showWeapon(true); }
    (SCRIPTS[m.id] || SCRIPTS.heros_judgment)(c);
    c.pickSide();
    const U = ULTS[m.id], who = pl ? (pl === g.local ? 'You' : pl.name) : '';
    g.ui.cine(true, { who, name: U ? U.name : 'Ultimate', cols: c.ec });
    g.sfx('ultriser', m.x, m.z, 1);
  }
  update(rdt) {
    if (!this.active) return;
    if (this.wait > 0) { this.wait -= rdt; this.fxDt = 0; return; }
    if (!this.c) this.begin();
    const c = this.c, dt = rdt * c.speed(c.t);
    c.t += dt; this.fxDt = dt;
    c.step(dt, rdt);
    if (c.t >= c.dur) this.end();
  }
  end() {
    const g = this.g, c = this.c, m = this.m;
    if (c) {
      c.cleanup();
      if (c.bean && this.save) { const r = c.bean.root; r.position.set(this.save.x, this.save.y, this.save.z); r.rotation.y = this.save.ry; r.scale.setScalar(this.save.s); r.visible = true; c.bean.stopAct(); c.bean.showWeapon(true); }
      if (c.pl && c.pl.syncBean) c.pl.syncBean();
    }
    g.stage.cineCam = null;
    const F = g.stage.post.fx; F.impact = 0; F.dark = 0; F.aberr = 0; F.flash = 0;
    g.ui.cine(false);
    this.c = null; this.bean = null; this.active = false; this.fxDt = 0;
    if (m && g.host) g.ultDamage(m);
  }
  dispose() { if (this.c) this.c.cleanup(); this.c = null; this.active = false; this.g.stage.cineCam = null; }
}

// ---------- what a film script can use ----------
class Ctx {
  constructor(sys, m, pl) {
    const g = sys.g;
    this.sys = sys; this.g = g; this.fx = g.fx; this.m = m; this.U = ULTS[m.id] || { r: 10, elem: 'normal' }; this.W = WEAPONS[m.wid]; this.cols = this.W.col;
    this.ec = ELEM_COLS[this.U.elem] || this.cols; this.x = m.x; this.z = m.z; this.yaw = m.yaw; this.r = this.U.r;
    this.pl = pl; this.bean = pl ? pl.bean : null;
    this.B = { x: m.x, y: 0, z: m.z, yaw: m.yaw, s: 1, vis: true };
    this.t = 0; this.dur = 3; this.events = []; this.spans = []; this.keys = []; this.slows = []; this.clones = []; this.objs = [];
    this.P = { dark: 0.3, sat: 0.7, vign: 0.6, tintK: 0, tint: new THREE.Color('#ffffff'), aberr: 0 };
    this.flashK = 0; this.flashCol = new THREE.Color('#ffffff'); this.impQ = []; this.impT = 0; this.impMode = 0; this.mirror = 1; this.ax = null; this.az = null;
    // the zombies that will be hit, with exactly where they stood (they get put back there at the end)
    this.tg = [];
    for (const a of m.tg) { const e = g.findE(a[0]); if (e && e.st !== 'dead') this.tg.push({ e, x: e.x, y: e.y || 0, z: e.z, rot: e.rot, tint: e.tint ? e.tint.slice() : null, hit: e.hit || 0, d: Math.hypot(e.x - m.x, e.z - m.z), i: this.tg.length }); }
    this.tg.sort((a, b) => a.d - b.d); this.tg.forEach((T, i) => { T.i = i; });
  }
  at(t, f) { this.events.push({ t, f, done: false }); }
  span(t0, t1, f) { this.spans.push({ t0, t1, f, started: false }); }
  cam(keys) { this.keys = keys; }          // [t, angle (0 = in front of the bean), distance, height, look height, fov, look forward, cut]
  slow(t0, t1, k) { this.slows.push([t0, t1, k]); }
  speed(t) { let k = 1; for (const [a, b, s] of this.slows) if (t >= a && t < b) k = Math.min(k, lerp(1, s, clamp(Math.min(t - a, b - t) / 0.03, 0, 1))); return k; }
  fwd(d, yaw = this.yaw) { return [this.x + Math.sin(yaw) * d, this.z + Math.cos(yaw) * d]; }
  sfx(n, v = 1, x = this.x, z = this.z) { this.g.sfx(n, x, z, v); }
  shake(k) { this.g.stage.shake(k); }
  flash(col, k) { this.flashCol.set(col); this.flashK = Math.max(this.flashK, k); }
  impacts(n = 2) { this.impQ.push([1, 0.06]); if (n > 1) this.impQ.push([2, 0.05]); if (n > 2) this.impQ.push([1, 0.04]); }
  light(x, z, col, i = 8, d = 14, dur = 0.6, y = 1.5) { this.fx.light({ x, y, z, col, i, d, dur }); }
  anim(name, o = {}) { return this.bean ? this.bean.play(name, o) : 0; }
  ty(T) { return (T.e.y || 0) + 0.9 * (T.e.scale || 1); }
  hitT(T, k = 1) { T.e.hit = Math.max(T.e.hit || 0, k); }
  burstAt(T, type, o = {}) { this.fx.burst(type, T.e.x, this.ty(T), T.e.z, o); }
  elem(T, el = this.U.elem, n = 8) {
    const t = { fire: 'fire', poison: 'poison', ice: 'ice', shock: 'shock', bleed: 'bleed', void: 'magic', holy: 'magic' }[el] || 'hit';
    this.burstAt(T, t, { n, cols: ELEM_COLS[el] }); this.burstAt(T, 'hit', { cols: ELEM_COLS[el] || this.cols, scale: 1.2 });
  }
  // a dark copy of the caster for multi-hit films
  clone(color = '#1c2a18', opacity = 0.6) {
    const b = new Bean({ color }); b.setWeapon(this.m.wid); b.mat.transparent = true; b.mat.opacity = opacity; b.mat.needsUpdate = true;
    const tr = this.fx.trail(this.cols, 0.22); b.trailSink = (k, a, c) => tr.sink(k, a, c);
    b.root.position.set(this.x, 0, this.z); b.root.rotation.y = this.yaw; this.g.stage.scene.add(b.root);
    const o = { b, tr, x: this.x, y: 0, z: this.z, yaw: this.yaw, vis: true }; this.clones.push(o); return o;
  }
  // choose the camera side with more open space so the film is not hidden behind cave rocks
  pickSide() {
    const map = this.g.map; if (!map || !this.keys.length) return;
    const score = s => { let f = 0; for (const k of this.keys) { if (k[3] > 7) continue; const ax = this.ax ?? this.x, az = this.az ?? this.z, a = this.yaw + k[1] * s; f += map.ray(ax, az, ax + Math.sin(a) * k[2], az + Math.cos(a) * k[2], 0.5); } return f; };
    if (score(-1) > score(1) + 0.3) this.mirror = -1;
  }
  camera() {
    const K = this.keys, t = this.t, C = this.sys.cam; if (!K.length) return;
    let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], blend = b && !b[7], k = blend ? sm(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)) : 0;
    const L = j => blend ? lerp(a[j] ?? 0, b[j] ?? 0, k) : (a[j] ?? 0);
    const ax = this.ax ?? this.x, az = this.az ?? this.z, yaw = this.yaw + L(1) * this.mirror, dist = L(2), h = L(3);
    let px = ax + Math.sin(yaw) * dist, pz = az + Math.cos(yaw) * dist;
    const map = this.g.map;
    // a wall in the way: move the camera in, and keep the shot framed (look a bit closer, wider lens)
    let pull = 1;
    if (map && h < 7) { const f = map.ray(ax, az, px, pz, 1.3); if (f < 1) { pull = Math.max(0.3, f - 0.04); px = ax + (px - ax) * pull; pz = az + (pz - az) * pull; } }
    if (this.ki !== i && a[7]) this.pull = pull;   // hard cut: no glide
    this.ki = i; this.pull = damp(this.pull ?? pull, pull, 10, 1 / 60);
    const fw = L(6) * (0.45 + 0.55 * this.pull);
    C.pos.set(px, h, pz); C.look.set(ax + Math.sin(this.yaw) * fw, L(4), az + Math.cos(this.yaw) * fw); C.fov = (L(5) || 40) + (1 - this.pull) * 14;
    this.g.stage.cineCam = C;
  }
  step(dt, rdt) {
    const t = this.t;
    for (const e of this.events) if (!e.done && e.t <= t) { e.done = true; try { e.f(); } catch (err) { console.error(err); } }
    for (const s of this.spans) if (t >= s.t0 && (t <= s.t1 || !s.fin)) { const k = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1); if (t > s.t1) s.fin = true; try { s.f(k, dt); } catch (err) { console.error(err); } }
    for (const T of this.tg) T.e.hit = Math.max(0, (T.e.hit || 0) - dt * 3);
    // the caster
    const B = this.B, b = this.bean;
    if (b) { b.root.position.set(B.x, B.y, B.z); b.root.rotation.y = B.yaw; b.root.scale.setScalar(B.s); b.root.visible = B.vis; b.update(dt, { speed: 0, grounded: B.y < 0.05, vy: 0, roll: -1 }); }
    for (const o of this.clones) { o.b.root.position.set(o.x, o.y, o.z); o.b.root.rotation.y = o.yaw; o.b.root.visible = o.vis; o.b.update(dt, { speed: 0, grounded: o.y < 0.05, vy: 0, roll: -1 }); }
    this.camera();
    // screen: darker, less colour, impact frames
    const F = this.g.stage.post.fx, k = Math.min(clamp(t / 0.25, 0, 1), clamp((this.dur - t) / 0.35, 0, 1)), P = this.P;
    F.dark = P.dark * k; F.sat = lerp(1, P.sat, k); F.vign = lerp(0.32, P.vign, k); F.tint.copy(P.tint); F.tintK = P.tintK * k; F.aberr = P.aberr * k;
    this.flashK = Math.max(0, this.flashK - rdt * 3); F.flash = this.flashK; F.flashCol.copy(this.flashCol);
    if (this.impT > 0) this.impT -= rdt;
    if (this.impT <= 0 && this.impQ.length) { const [md, d] = this.impQ.shift(); this.impMode = md; this.impT = d; }
    F.impact = this.impT > 0 ? this.impMode : 0;
  }
  cleanup() {
    for (const T of this.tg) { const e = T.e; e.x = T.x; e.y = T.y; e.z = T.z; e.rot = T.rot; e.hit = Math.max(T.hit, 0.6); if (T.tint && e.tint) e.tint.splice(0, 4, ...T.tint); if (e.tx !== undefined) { e.tx = T.x; e.tz = T.z; } }
    for (const o of this.clones) { o.b.dispose(); this.fx.removeTrail(o.tr); }
    for (const o of this.objs) o.removeFromParent();
    this.clones.length = 0; this.objs.length = 0;
  }
}

// ---------- the ten films ----------
const SCRIPTS = {
  // Basic Sword: a pillar of holy light, a leap and a giant judgment strike
  heros_judgment(c) {
    const H = ELEM_COLS.holy; c.dur = 3.0; c.P.dark = 0.42; c.P.sat = 0.55;
    c.cam([[0, 0.55, 4.8, 1.0, 1.3, 40], [0.95, 0.3, 3.9, 0.45, 2.4, 47], [1.0, 0.85, 14, 10.5, 0, 40, 0, 1], [1.7, 0.7, 13, 9, 0, 42], [3.0, 0.6, 15, 10.5, 0, 40]]);
    c.slow(1.4, 1.55, 0.18);
    c.anim('raise', { dur: 1.0 }); c.sfx('ultcharge', 1);
    c.at(0.2, () => { c.fx.pillar({ x: c.x, z: c.z, r: 0.95, h: 18, dur: 1.0, col: H[1], rim: H[0] }); c.sfx('heal', 0.9); c.light(c.x, c.z, H[1], 9, 12, 1.0, 3); });
    c.span(0.2, 0.95, () => { if (Math.random() < 0.7) c.fx.burst('magic', c.x + rand(-1.2, 1.2), rand(0.2, 2.6), c.z + rand(-1.2, 1.2), { cols: H, n: 2 }); });
    c.at(0.95, () => { c.anim('jump', { dur: 0.5 }); c.sfx('whoosh', 1); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 3, dur: 0.4, cols: H }); });
    c.span(0.95, 1.22, k => { c.B.y = 5.5 * (1 - (1 - k) * (1 - k)); });
    c.span(1.22, 1.4, k => { c.B.y = 5.5 * (1 - k * k); });
    c.at(1.2, () => { c.anim('slam', { dur: 0.36 }); c.fx.pillar({ x: c.x, z: c.z, r: 2.4, h: 22, dur: 0.45, col: H[1], rim: '#ffffff', a: 1.6 }); });
    c.at(1.4, () => {
      c.B.y = 0; c.impacts(3); c.flash(H[1], 0.75); c.shake(1.3); c.sfx('ultboom', 1.3); c.sfx('impact', 1);
      c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.15, dur: 0.9, cols: H, a: 1.8 });
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.8, dur: 0.7, col: H[1], rim: '#ffffff', squash: 0.5 });
      c.fx.burst('explosion', c.x, 0.3, c.z, { cols: H, scale: 2.2 }); c.fx.burst('dust', c.x, 0, c.z, { n: 20, scale: 2 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.fx.streak({ x: c.x, y: 0.35, z: c.z }, { x: c.x + Math.sin(a) * c.r, y: 0.35, z: c.z + Math.cos(a) * c.r }, { w: 0.8, cols: H, dur: 0.6 }); }
      c.light(c.x, c.z, H[1], 14, 26, 1.0);
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'holy', 10); }
    });
    c.at(1.62, () => { for (const T of c.tg) c.fx.pillar({ x: T.e.x, z: T.e.z, r: 0.55, h: 9, dur: 0.7, col: H[1], rim: '#ffffff' }); c.sfx('nova', 0.8); for (const T of c.tg) c.hitT(T); });
    c.at(2.1, () => c.anim('cheer', { dur: 0.8 }));
  },
  // Greatsword: the bean grows into a burning giant and smashes the whole room
  colossus_strike(c) {
    const F = ELEM_COLS.fire; c.dur = 3.1; c.P.dark = 0.38; c.P.sat = 0.65; c.P.tint.set('#ffb070'); c.P.tintK = 0.2;
    const [ix, iz] = c.fwd(3.2);
    c.cam([[0, 1.25, 7, 1.1, 1.8, 40], [0.95, 1.4, 10.5, 2.0, 3.4, 45], [1.0, 2.45, 12, 3.8, 2.2, 40, 3, 1], [1.5, 2.6, 13, 4.5, 1.8, 42, 4], [1.6, 0.9, 16, 11, 0, 42, 3, 1], [3.1, 0.75, 18, 12.5, 0, 40, 3]]);
    c.slow(1.45, 1.6, 0.18);
    c.anim('charge', { dur: 0.95 }); c.sfx('ultcharge', 1); c.sfx('charge', 0.8);
    c.span(0, 0.95, k => { c.B.s = 1 + 1.3 * sm(k); if (Math.random() < 0.8) c.fx.burst('fire', c.x + rand(-1, 1) * c.B.s * 0.6, rand(0, 1.4) * c.B.s, c.z + rand(-1, 1) * c.B.s * 0.6, { n: 2 }); });
    c.at(0.3, () => { c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: 4, dur: 0.5, cols: F }); c.shake(0.4); c.sfx('slam', 0.5); });
    c.at(0.7, () => { c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: 5, dur: 0.5, cols: F }); c.shake(0.5); c.sfx('slam', 0.6); });
    c.at(0.95, () => { c.anim('heavy', { dur: 0.75 }); c.sfx('heavyslash', 1.2); });
    c.at(1.42, () => {
      c.impacts(3); c.flash('#ffb050', 0.8); c.shake(1.5); c.sfx('ultboom', 1.4); c.sfx('explode', 1.2, ix, iz);
      c.fx.ring({ x: ix, z: iz, r0: 0.8, r1: c.r * 1.1, dur: 1.0, cols: F, a: 1.8 }); c.fx.dome({ x: ix, y: 0, z: iz, r0: 1, r1: c.r * 0.75, dur: 0.8, col: F[1], rim: F[0], squash: 0.55 });
      c.fx.burst('explosion', ix, 0.4, iz, { cols: F, scale: 2.6 }); c.fx.burst('fire', ix, 0.4, iz, { n: 40, scale: 1.8 }); c.fx.burst('debris', ix, 0, iz, { n: 24, scale: 1.8 });
      for (let i = 0; i < 9; i++) { const a = c.yaw + (i - 4) * 0.34, pts = []; for (let s = 1.5; s < c.r; s += 1.1) pts.push([ix + Math.sin(a) * s, iz + Math.cos(a) * s]); c.fx.spikes({ pts, col: '#3a1a10', glow: '#ff6a1a', h: 1.5, r: 0.32, dur: 1.4, stagger: 0.02 }); }
      c.light(ix, iz, F[1], 16, 28, 1.2);
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'fire', 12); }
    });
    c.span(1.7, 2.6, k => { c.B.s = 2.3 - 1.3 * sm(k); });
    c.span(1.45, 2.6, () => { if (Math.random() < 0.5) { const T = c.tg[(Math.random() * c.tg.length) | 0]; if (T) c.burstAt(T, 'fire', { n: 3 }); } });
  },
  // Katana: sheathe, vanish, the room fills with pink cuts, then one click and everything bursts
  blossom_storm(c) {
    const P = ['#ffffff', '#ff6fae', '#c2185b']; c.dur = 3.0; c.P.dark = 0.3; c.P.sat = 0.7;
    c.cam([[0, 0.65, 3.6, 1.1, 1.0, 38], [0.58, 0.45, 3.0, 0.9, 1.0, 33], [0.6, 0.35, 16, 11, 0, 42, 0, 1], [1.72, 0.6, 14.5, 9.5, 0, 42], [1.74, 2.65, 4.2, 1.4, 1.2, 40, 0, 1], [2.3, 2.5, 4.8, 1.6, 1.2, 42], [2.32, 0.7, 15, 10, 0, 42, 0, 1], [3.0, 0.75, 16, 10.5, 0, 40]]);
    c.slow(2.02, 2.16, 0.18);
    c.anim('iaido', { dur: 0.6, hold: true }); c.sfx('katana', 1);
    c.span(0, 0.6, () => { if (Math.random() < 0.8) c.fx.burst('petals', c.x + rand(-1.5, 1.5), rand(0.3, 2), c.z + rand(-1.5, 1.5), { n: 2 }); });
    c.at(0.6, () => { c.B.vis = false; c.flash('#ffffff', 0.4); c.sfx('dash', 1); c.fx.burst('petals', c.x, 1, c.z, { n: 30, scale: 1.4 }); c.P.sat = 0.06; c.P.dark = 0.45; });
    const n = Math.max(10, c.tg.length * 2), cuts = [];
    for (let i = 0; i < n; i++) { const T = c.tg[i % Math.max(1, c.tg.length)]; const cx = T ? T.e.x : c.x + rand(-c.r, c.r) * 0.6, cz = T ? T.e.z : c.z + rand(-c.r, c.r) * 0.6; cuts.push([cx, cz, rand(0, TAU), T]); }
    cuts.forEach(([x, z, a, T], i) => c.at(0.66 + i * (1.0 / n), () => {
      const L = 2.6 + Math.random() * 1.6;
      c.fx.streak({ x: x - Math.sin(a) * L, y: 0.9, z: z - Math.cos(a) * L }, { x: x + Math.sin(a) * L, y: 1.1, z: z + Math.cos(a) * L }, { w: 0.7, cols: P, dur: 0.45, a: 1.6 });
      if (T) { c.hitT(T, 0.8); c.burstAt(T, 'bleed', { n: 3 }); } if (i % 2 === 0) c.sfx('slash', 0.7, x, z);
    }));
    c.at(1.74, () => { c.B.vis = true; c.anim('cross', { dur: 0.5, hold: true }); c.sfx('katana', 1.2); c.P.sat = 0.45; c.P.dark = 0.35; });
    c.at(2.02, () => {
      c.impacts(3); c.flash(P[1], 0.7); c.shake(1.2); c.sfx('ultboom', 1.2); c.sfx('heavyslash', 1);
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'bleed', 10); c.burstAt(T, 'petals', { n: 10 }); const a = rand(0, TAU); for (const s of [0, Math.PI / 2]) c.fx.streak({ x: T.e.x - Math.sin(a + s) * 2, y: 1, z: T.e.z - Math.cos(a + s) * 2 }, { x: T.e.x + Math.sin(a + s) * 2, y: 1, z: T.e.z + Math.cos(a + s) * 2 }, { w: 1, cols: P, dur: 0.5, a: 2 }); }
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r, dur: 0.8, cols: P }); c.light(c.x, c.z, P[1], 12, 24, 0.8);
    });
    c.span(2.05, 3.0, () => { if (Math.random() < 0.6) c.fx.burst('petals', c.x + rand(-c.r, c.r) * 0.7, rand(1, 4), c.z + rand(-c.r, c.r) * 0.7, { n: 2 }); });
  },
  // Dual Daggers: shadow clones dance through every pea, then a poison explosion
  assassins_dance(c) {
    const Pn = ELEM_COLS.poison; c.dur = 3.0; c.P.dark = 0.4; c.P.sat = 0.55; c.P.tint.set('#b0ffa0'); c.P.tintK = 0.15;
    c.cam([[0, 0.8, 6.5, 2.6, 1.0, 42], [1.0, 1.6, 8, 3.5, 0.9, 44], [2.0, 2.5, 9, 4.5, 0.8, 44], [3.0, 2.9, 11, 6, 0.6, 42]]);
    c.slow(2.06, 2.2, 0.2);
    c.anim('cross', { dur: 0.45 }); c.sfx('poof', 1); c.fx.burst('smoke', c.x, 0.6, c.z, { n: 16, scale: 1.4 }); c.fx.burst('poison', c.x, 0.6, c.z, { n: 14 });
    const dancers = [];
    c.at(0.25, () => { for (let i = 0; i < 4; i++) { const o = c.clone('#16240f', 0.55), a = c.yaw + i / 4 * TAU + 0.6; o.x = c.x + Math.sin(a) * 1.6; o.z = c.z + Math.cos(a) * 1.6; o.yaw = a; dancers.push(o); c.fx.burst('smoke', o.x, 0.5, o.z, { n: 6 }); } c.sfx('poof', 0.8); });
    // every target gets visited by a dancer: a dash, a flurry of cuts, next one
    const order = c.tg.length ? c.tg : [];
    c.at(0.35, () => {
      const all = [{ me: true }, ...dancers];
      order.forEach((T, i) => {
        const d = all[i % all.length], t0 = 0.35 + Math.floor(i / all.length) * 0.3 + (i % all.length) * 0.04;
        c.at(t0, () => {
          const o = d.me ? null : d, sx = d.me ? c.B.x : o.x, sz = d.me ? c.B.z : o.z, a = Math.atan2(T.e.x - sx, T.e.z - sz), tx = T.e.x - Math.sin(a) * 0.9, tz = T.e.z - Math.cos(a) * 0.9;
          c.fx.streak({ x: sx, y: 0.8, z: sz }, { x: tx, y: 0.8, z: tz }, { w: 0.6, cols: Pn, dur: 0.3 });
          if (d.me) { c.B.x = tx; c.B.z = tz; c.B.yaw = a; c.anim('flurry', { dur: 0.26 }); } else { o.x = tx; o.z = tz; o.yaw = a; o.b.play('flurry', { dur: 0.26 }); }
          c.hitT(T); c.burstAt(T, 'poison', { n: 5 }); c.burstAt(T, 'hit', { cols: Pn }); c.sfx('dagger', 0.6, T.e.x, T.e.z);
        });
      });
    });
    c.at(1.85, () => { c.B.x = c.x; c.B.z = c.z; c.B.yaw = c.yaw; for (const [i, o] of dancers.entries()) { const a = c.yaw + i / 4 * TAU + 0.6; o.x = c.x + Math.sin(a) * 1.4; o.z = c.z + Math.cos(a) * 1.4; o.yaw = a + Math.PI; o.b.play('cross', { dur: 0.3 }); } c.anim('cross', { dur: 0.3 }); c.sfx('dash', 1); });
    c.at(2.05, () => {
      c.impacts(2); c.flash(Pn[1], 0.6); c.shake(1.2); c.sfx('ultboom', 1.2); c.sfx('explode', 1);
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.9, dur: 0.9, col: Pn[1], rim: Pn[0], squash: 0.6 }); c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: Pn });
      c.fx.burst('poison', c.x, 0.5, c.z, { n: 40, scale: 2 }); c.fx.burst('smoke', c.x, 0.5, c.z, { n: 20, scale: 2 });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'poison', 10); }
      for (const o of dancers) { c.fx.burst('smoke', o.x, 0.6, o.z, { n: 8 }); o.vis = false; }
      c.light(c.x, c.z, Pn[1], 12, 24, 0.9);
    });
  },
  // Battle Axe: a blood-red tornado lifts every pea into the air, then slams them all down
  blood_tornado(c) {
    const Bl = ELEM_COLS.bleed; c.dur = 3.1; c.P.dark = 0.35; c.P.sat = 0.6; c.P.tint.set('#ffb0b0'); c.P.tintK = 0.15;
    c.cam([[0, 0.3, 9, 2.6, 1.6, 44], [1.0, 1.6, 10, 3.6, 2.2, 46], [2.0, 3.0, 10.5, 4.8, 2.0, 46], [2.05, 0.8, 15, 10, 0, 42, 0, 1], [3.1, 0.7, 16, 11, 0, 40]]);
    c.slow(2.22, 2.36, 0.2);
    for (let i = 0; i < 6; i++) c.at(i * 0.33, () => { c.anim('spin', { dur: 0.33 }); c.sfx('whirr', 0.8); });
    c.span(0.1, 2.05, (k, dt) => {
      c.B.yaw += dt * 14;
      if (Math.random() < 0.9) { const h = rand(0.3, 6), a = rand(0, TAU), r = 1 + h * 0.5; c.fx.spawn({ x: c.x + Math.cos(a) * r, y: h, z: c.z + Math.sin(a) * r, vx: -Math.sin(a) * 6, vy: 2, vz: Math.cos(a) * 6, life: 0.5, s0: 0.35, s1: 0.05, col: Math.random() < 0.5 ? Bl[1] : Bl[2], add: true }); }
    });
    for (let i = 0; i < 16; i++) c.at(0.12 + i * 0.12, () => { const h = 0.5 + (i % 5) * 1.1; const m = c.fx.arc({ x: c.x, y: h, z: c.z, yaw: c.yaw + i * 1.3, span: Math.PI * 1.3, r0: 0.6 + h * 0.35, r1: 1.4 + h * 0.5, dur: 0.35, cols: Bl, a: 1.4 }); m.rotation.x = 0; });
    // peas get pulled into an orbit around the bean
    c.span(0.3, 2.0, (k) => {
      const t = c.t;
      for (const T of c.tg) { const ang = T.i * 2.4 + t * (5 + (T.i % 3)), r = 2.4 + (T.i % 3) * 0.8, kk = sm(clamp(k * 3, 0, 1)); T.e.x = lerp(T.x, c.x + Math.cos(ang) * r, kk); T.e.z = lerp(T.z, c.z + Math.sin(ang) * r, kk); T.e.y = lerp(T.y, 1.5 + (T.i % 4) * 0.7, kk); T.e.rot += 0.3; if (Math.random() < 0.06) { c.hitT(T, 0.7); c.burstAt(T, 'bleed', { n: 2 }); } }
    });
    c.at(2.05, () => { c.anim('slam', { dur: 0.4 }); c.sfx('whoosh', 1); });
    c.span(2.05, 2.22, (k) => { c.B.y = 2.5 * Math.sin(k * Math.PI); for (const T of c.tg) { T.e.y = lerp(T.e.y, T.y, k); T.e.x = lerp(T.e.x, T.x, k); T.e.z = lerp(T.e.z, T.z, k); } });
    c.at(2.22, () => {
      c.B.y = 0; c.impacts(3); c.flash(Bl[1], 0.7); c.shake(1.4); c.sfx('ultboom', 1.3); c.sfx('bslam', 1);
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.9, cols: Bl, a: 1.8 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.7, dur: 0.7, col: Bl[1], rim: Bl[0], squash: 0.5 });
      c.fx.burst('debris', c.x, 0, c.z, { n: 20, scale: 1.6 }); c.fx.burst('dust', c.x, 0, c.z, { n: 20, scale: 2 });
      for (const T of c.tg) { T.e.x = T.x; T.e.z = T.z; T.e.y = T.y; c.hitT(T); c.elem(T, 'bleed', 12); c.fx.burst('dust', T.x, 0, T.z, { n: 5 }); }
      c.light(c.x, c.z, Bl[1], 12, 24, 0.9);
    });
  },
  // Spear: a leap into the storm and a descent like a lightning bolt, chaining to every pea
  thunder_descent(c) {
    const S = ELEM_COLS.shock; c.dur = 3.0; c.P.dark = 0.5; c.P.sat = 0.5; c.P.tint.set('#a8c8ff'); c.P.tintK = 0.25;
    c.cam([[0, 0.7, 7, 1.2, 1.6, 44], [0.62, 0.7, 7, 0.8, 4.5, 48], [1.12, 0.8, 9, 1.0, 9.5, 50], [1.14, 0.45, 13, 12.5, 0, 46, 0, 1], [3.0, 0.55, 14, 12, 0, 44]]);
    c.slow(1.4, 1.55, 0.18);
    c.anim('raise', { dur: 0.6 }); c.sfx('thunder', 0.8);
    c.span(0, 1.35, () => { if (Math.random() < 0.12) { const x = c.x + rand(-c.r, c.r), z = c.z + rand(-c.r, c.r); c.fx.bolt({ x: x + rand(-2, 2), y: 18, z: z + rand(-2, 2) }, { x, y: 0, z }, { cols: S, w: 0.5, dur: 0.18 }); c.flash('#ffffff', 0.25); c.sfx('zap', 0.5, x, z); c.light(x, z, S[1], 8, 14, 0.2); } if (Math.random() < 0.6) c.fx.burst('shock', c.B.x + rand(-0.7, 0.7), c.B.y + rand(0.5, 2), c.B.z + rand(-0.7, 0.7), { n: 1 }); });
    c.at(0.62, () => { c.anim('jump', { dur: 0.6 }); c.sfx('whoosh', 1); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 3, dur: 0.4, cols: S }); });
    c.span(0.62, 1.12, k => { c.B.y = 10 * (1 - (1 - k) * (1 - k)); });
    c.at(1.25, () => { c.anim('thrust', { dur: 0.3 }); c.fx.bolt({ x: c.x, y: 26, z: c.z }, { x: c.x, y: 0, z: c.z }, { cols: S, w: 1.4, dur: 0.4 }); c.fx.pillar({ x: c.x, z: c.z, r: 1.4, h: 24, dur: 0.5, col: S[1], rim: '#ffffff', a: 1.5 }); c.sfx('thunder', 1.2); });
    c.span(1.25, 1.4, k => { c.B.y = 10 * (1 - k); });
    c.at(1.4, () => {
      c.B.y = 0; c.impacts(3); c.flash('#e8f4ff', 0.85); c.shake(1.4); c.sfx('ultboom', 1.3); c.sfx('zap', 1);
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.7, dur: 0.6, col: S[1], rim: '#ffffff', squash: 0.6 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.1, dur: 0.8, cols: S, a: 1.8 });
      c.fx.burst('shock', c.x, 0.5, c.z, { n: 30, scale: 2 }); c.fx.burst('debris', c.x, 0, c.z, { n: 16 });
      for (const T of c.tg) { c.fx.bolt({ x: c.x, y: 1, z: c.z }, { x: T.e.x, y: c.ty(T), z: T.e.z }, { cols: S, w: 0.4, dur: 0.35 }); c.hitT(T); c.elem(T, 'shock', 8); }
      c.light(c.x, c.z, S[1], 16, 28, 1.0);
    });
    c.span(1.6, 2.8, () => { if (Math.random() < 0.25 && c.tg.length > 1) { const a = c.tg[(Math.random() * c.tg.length) | 0], b = c.tg[(Math.random() * c.tg.length) | 0]; if (a !== b) { c.fx.bolt({ x: a.e.x, y: 1, z: a.e.z }, { x: b.e.x, y: 1, z: b.e.z }, { cols: S, w: 0.25, dur: 0.15 }); c.hitT(a, 0.5); c.hitT(b, 0.5); } } });
  },
  // War Hammer: a spinning leap and a slam that breaks the floor in three shockwaves and throws peas into the air
  worldbreaker(c) {
    const E = ['#ffffff', '#ffd23a', '#ff7a1a']; c.dur = 3.1; c.P.dark = 0.35; c.P.sat = 0.6;
    c.cam([[0, 1.0, 8, 0.8, 1.5, 44], [0.55, 1.05, 8.5, 0.9, 2.2, 46], [1.05, 1.15, 9.5, 1.0, 5.0, 48], [1.08, 0.5, 14, 13, 0, 44, 0, 1], [3.1, 0.65, 16, 13.5, 0, 42]]);
    c.slow(1.3, 1.45, 0.2);
    c.anim('twirl', { dur: 0.55 }); c.sfx('whirr', 1);
    c.span(0, 0.55, () => { if (Math.random() < 0.7) c.fx.burst('dust', c.x + rand(-1.5, 1.5), 0, c.z + rand(-1.5, 1.5), { n: 2 }); });
    c.at(0.55, () => { c.anim('jump', { dur: 0.75 }); c.sfx('whoosh', 1); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 3.5, dur: 0.4, cols: E }); });
    c.span(0.55, 1.05, (k, dt) => { c.B.y = 6 * (1 - (1 - k) * (1 - k)); c.B.yaw += dt * 16; });
    c.at(1.1, () => { c.anim('slam', { dur: 0.3 }); c.B.yaw = c.yaw; });
    c.span(1.1, 1.3, k => { c.B.y = 6 * (1 - k * k); });
    const wave = (i, r) => c.at(1.3 + i * 0.16, () => {
      if (i === 0) { c.impacts(3); c.flash('#fff0c0', 0.8); c.sfx('ultboom', 1.4); }
      c.shake(1.3 - i * 0.2); c.sfx('bslam', 1.1 - i * 0.2);
      c.fx.ring({ x: c.x, z: c.z, r0: r * 0.3, r1: r, dur: 0.6, cols: E, a: 1.8 }); c.fx.burst('debris', c.x, 0, c.z, { n: 14, scale: 1.6 }); c.fx.burst('dust', c.x, 0, c.z, { n: 16, scale: 2 });
      const pts = []; for (let j = 0; j < 10 + i * 6; j++) { const a = j / (10 + i * 6) * TAU + i; pts.push([c.x + Math.cos(a) * r * 0.85, c.z + Math.sin(a) * r * 0.85]); }
      c.fx.spikes({ pts, col: '#6a5a4a', glow: i === 2 ? '#ff7a1a' : undefined, h: 1.4 + i * 0.3, r: 0.4, dur: 1.4, stagger: 0.01 });
      c.light(c.x, c.z, E[1], 12 - i * 2, 20 + i * 4, 0.6);
      for (const T of c.tg) if (T.d < r && T.d >= (i ? [0, 4, 8][i] : 0)) { c.hitT(T); c.elem(T, 'fire', 6); T.vy = 9 + Math.random() * 3; }
    });
    wave(0, 4.5); wave(1, 8.5); wave(2, c.r * 1.05);
    // launched peas fly up and fall back to where they stood
    c.span(1.3, 2.7, (k, dt) => { for (const T of c.tg) if (T.vy !== undefined) { T.vy -= 22 * dt; T.e.y = Math.max(T.y, (T.e.y || 0) + T.vy * dt); T.e.rot += dt * 4; if (T.e.y <= T.y && T.vy < 0) { T.vy = undefined; c.fx.burst('dust', T.e.x, 0, T.e.z, { n: 4 }); } } });
  },
  // Scythe: an eclipse rises, souls are torn out of the peas and one huge reap cuts the whole room
  grim_eclipse(c) {
    const V = ELEM_COLS.void; c.dur = 3.0; c.P.dark = 0.6; c.P.sat = 0.4; c.P.tint.set('#c8a0ff'); c.P.tintK = 0.3;
    const [ex, ez] = c.fwd(-6); let moon = null;
    c.cam([[0, 2.7, 6, 0.6, 3.0, 46], [1.25, 2.85, 7, 0.5, 4.6, 50], [1.3, 0.6, 15, 10, 0, 42, 0, 1], [3.0, 0.75, 16, 10.5, 0, 40]]);
    c.slow(1.55, 1.7, 0.18);
    c.anim('raise', { dur: 0.8 }); c.sfx('void', 1); c.sfx('ultcharge', 0.8);
    c.at(0.05, () => { moon = c.fx.orb({ x: ex, y: 2, z: ez, r: 2.6, col: '#0a0012', rim: V[1], dur: 1.7, a: 1.4 }); });
    c.span(0.05, 1.5, k => { if (moon) moon.position.set(ex, 2 + 6 * sm(Math.min(1, k * 1.4)), ez); if (Math.random() < 0.5) c.fx.burst('magic', ex + rand(-3, 3), 8 + rand(-2, 2), ez + rand(-3, 3), { cols: V, n: 2 }); });
    for (const T of c.tg) c.at(0.4 + T.i * (0.8 / Math.max(1, c.tg.length)), () => { c.burstAt(T, 'souls', { n: 6 }); c.hitT(T, 0.8); c.fx.streak({ x: T.e.x, y: c.ty(T), z: T.e.z }, { x: ex, y: 8, z: ez }, { w: 0.5, cols: V, dur: 0.5 }); c.sfx('souls', 0.5, T.e.x, T.e.z); });
    c.at(1.4, () => { c.anim('reap', { dur: 0.5 }); c.sfx('scythe', 1.2); c.sfx('heavyslash', 1); });
    c.at(1.52, () => {
      const m = c.fx.arc({ x: c.x, y: 0.9, z: c.z, yaw: c.yaw, span: TAU * 0.98, r0: 1, r1: c.r * 1.05, dur: 0.6, cols: V, a: 1.8 }); m.rotation.x = 0;
    });
    c.at(1.56, () => {
      c.impacts(3); c.flash(V[1], 0.6); c.shake(1.2); c.sfx('ultboom', 1.3);
      c.fx.dome({ x: ex, y: 8, z: ez, r0: 2.6, r1: 7, dur: 0.6, col: V[1], rim: '#ffffff' }); c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: V });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'void', 10); c.burstAt(T, 'souls', { n: 6 }); }
      c.light(c.x, c.z, V[1], 14, 26, 1.0);
    });
  },
  // Crystal Sword: the cave freezes solid, every pea is locked in ice, one cut shatters it all
  absolute_zero(c) {
    const I = ELEM_COLS.ice; c.dur = 3.1; c.P.dark = 0.25; c.P.sat = 0.55; c.P.tint.set('#b8e8ff'); c.P.tintK = 0.3;
    c.cam([[0, 0.45, 9, 3.4, 1.0, 42], [1.6, 1.35, 11, 5, 0.8, 42], [1.62, 0.5, 3.9, 1.2, 1.3, 40, 0, 1], [2.1, 0.4, 3.6, 1.1, 1.4, 38], [2.12, 0.9, 14, 9.5, 0, 42, 0, 1], [3.1, 0.8, 15, 10, 0, 40]]);
    c.slow(2.14, 2.28, 0.2);
    c.anim('plant', { dur: 0.6 }); c.sfx('freeze', 1);
    c.at(0.1, () => { c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.1, dur: 1.0, cols: I, a: 1.2 }); c.fx.disc({ x: c.x, z: c.z, r: c.r, dur: 1.6, col: I[1], a: 0.35 }); });
    for (const T of c.tg) c.at(0.15 + (T.d / c.r) * 0.9, () => {
      c.hitT(T, 0.6); if (T.e.tint) T.e.tint.splice(0, 4, 0.78, 0.95, 1, 0.85);
      const pts = []; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + T.i; pts.push([T.e.x + Math.cos(a) * 0.55 * (T.e.scale || 1), T.e.z + Math.sin(a) * 0.55 * (T.e.scale || 1)]); }
      c.fx.spikes({ pts, col: '#cfefff', glow: '#7ad8ff', h: 1.6 * (T.e.scale || 1), r: 0.3, dur: 2.6 - T.d / c.r, stagger: 0.02 }); c.burstAt(T, 'ice', { n: 6 }); c.sfx('ice', 0.5, T.e.x, T.e.z);
    });
    c.span(0, 1.6, () => { if (Math.random() < 0.6) c.fx.burst('ice', c.x + rand(-c.r, c.r) * 0.8, rand(0.2, 3), c.z + rand(-c.r, c.r) * 0.8, { n: 1 }); });
    c.at(1.62, () => { c.anim('raise', { dur: 0.45, hold: true }); c.sfx('charge', 0.8); c.fx.burst('ice', c.x, 2.2, c.z, { n: 12 }); });
    c.at(2.05, () => { c.anim('slashV', { dur: 0.3 }); c.sfx('heavyslash', 1); });
    c.at(2.14, () => {
      c.impacts(3); c.flash('#ffffff', 0.85); c.shake(1.3); c.sfx('shatter', 1.4); c.sfx('ultboom', 1.2);
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: I, a: 1.6 });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'ice', 16); if (T.e.tint) T.e.tint.splice(0, 4, 0.78, 0.95, 1, 0.5); }
      c.light(c.x, c.z, I[1], 14, 26, 1.0);
    });
  },
  // Energy Blade: a black hole drags the peas into a line, and one slash splits the cave in two
  event_horizon(c) {
    const E = c.cols, C2 = ['#ffffff', '#3ff0ff', '#2a5bff']; c.dur = 3.0; c.P.dark = 0.5; c.P.sat = 0.5;
    const [hx, hz] = c.fwd(10); let hole = null, core = null;
    c.cam([[0, 3.0, 5, 2, 1.2, 44, 6], [1.25, 2.9, 4.6, 1.7, 1.2, 46, 8], [1.3, 1.57, 14, 4, 1, 46, 7, 1], [3.0, 1.5, 15.5, 4.6, 1, 44, 7]]);
    c.slow(1.55, 1.7, 0.18);
    c.anim('charge', { dur: 1.2 }); c.sfx('energy', 1); c.sfx('ultcharge', 0.8);
    c.at(0.05, () => { core = c.fx.orb({ x: c.x, y: 1.2, z: c.z, r: 0.2, col: E[1], rim: C2[1], dur: 1.45, a: 1.5 }); });
    c.span(0.05, 1.45, k => { if (core) { const [px, pz] = c.fwd(0.9); core.position.set(px, 1.3, pz); core.scale.setScalar(0.2 + k * 1.0); } if (Math.random() < 0.7) { const a = rand(0, TAU), r = rand(1.5, 3); c.fx.spawn({ x: c.x + Math.cos(a) * r, y: rand(0.5, 2.2), z: c.z + Math.sin(a) * r, vx: -Math.cos(a) * 5, vy: 0, vz: -Math.sin(a) * 5, life: 0.4, s0: 0.2, s1: 0.04, col: Math.random() < 0.5 ? E[1] : C2[1], add: true }); } });
    c.at(0.55, () => { hole = c.fx.orb({ x: hx, y: 1.6, z: hz, r: 0.2, col: '#05000a', rim: E[1], dur: 1.2, a: 1.6 }); c.sfx('vortex', 1, hx, hz); });
    c.span(0.55, 1.5, k => {
      if (hole) hole.scale.setScalar(0.2 + 1.7 * sm(k));
      if (Math.random() < 0.3) c.fx.ring({ x: hx, z: hz, y: 1.6, r0: 4, r1: 0.5, dur: 0.4, cols: [E[0], E[1], '#20002a'], flash: false });
      for (const T of c.tg) { const dx = T.x - c.x, dz = T.z - c.z, f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), s = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), kk = sm(k) * 0.75; const s2 = s * (1 - kk); T.e.x = c.x + Math.sin(c.yaw) * f + Math.cos(c.yaw) * s2; T.e.z = c.z + Math.cos(c.yaw) * f - Math.sin(c.yaw) * s2; if (Math.random() < 0.05) c.hitT(T, 0.5); }
    });
    c.at(1.42, () => { c.anim('slashH', { dur: 0.3 }); c.sfx('heavyslash', 1.2); });
    c.at(1.55, () => {
      c.impacts(3); c.flash('#ffffff', 0.9); c.shake(1.4); c.sfx('ultboom', 1.4); c.sfx('energy', 1); c.P.aberr = 0.012;
      const [ax, az] = c.fwd(0.5), [bx, bz] = c.fwd(c.r + 2);
      c.fx.streak({ x: ax, y: 1, z: az }, { x: bx, y: 1, z: bz }, { w: 3.4, cols: E, dur: 0.7, a: 2 }); c.fx.streak({ x: ax, y: 1.05, z: az }, { x: bx, y: 1.05, z: bz }, { w: 1.4, cols: C2, dur: 0.6, a: 2 });
      c.fx.dome({ x: hx, y: 1.6, z: hz, r0: 1, r1: 7, dur: 0.7, col: E[1], rim: '#ffffff' }); c.fx.ring({ x: hx, z: hz, r0: 1, r1: 10, dur: 0.8, cols: E });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'void', 10); }
      c.light(hx, hz, E[1], 16, 28, 1.0);
    });
    c.span(1.58, 2.1, k => { c.P.aberr = 0.012 * (1 - k); for (const T of c.tg) { T.e.x = lerp(T.e.x, T.x, k); T.e.z = lerp(T.e.z, T.z, k); } });
  }
};
