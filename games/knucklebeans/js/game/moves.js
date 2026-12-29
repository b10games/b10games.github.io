// Moves are time lines (SPEC 4). MoveRun plays them; BeanCtx (`c`) and FoeCtx (`a`) are what their little functions can use.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { angle, RAD, rng } from '../core/util.js';

const V3 = THREE.Vector3, TMP = { x: 0, y: 0, z: 0, yaw: 0, sin: 0, cos: 1 };

// ---------- shapes ----------
/** where a shape lies: its middle and its direction. k = how much bigger than written */
export function origin(s, me, k = 1, out = TMP) {
  const yaw = s.yaw ?? me.yaw, at = s.at || me.pos, sin = Math.sin(yaw), cos = Math.cos(yaw), f = (s.ahead || 0) * k, q = (s.side || 0) * k;
  out.x = at.x + sin * f + cos * q; out.y = at.y; out.z = at.z + cos * f - sin * q; out.yaw = yaw; out.sin = sin; out.cos = cos; return out;
}
/** does the shape at `o` reach a round body with radius r at x, z? */
export function inShape(s, o, x, z, r, k = 1) {
  const dx = x - o.x, dz = z - o.z;
  if (s.line !== undefined) { const f = dx * o.sin + dz * o.cos, q = dx * o.cos - dz * o.sin; return f >= -r && f <= s.line * k + r && Math.abs(q) <= (s.w || 1) * k / 2 + r; }
  const d = Math.hypot(dx, dz);
  if (s.circle !== undefined) return d <= s.circle * k + r;
  if (s.ring !== undefined) return d >= s.ring * k - r && d <= (s.ring + (s.w || 1)) * k + r;
  if (s.arc !== undefined) { if (d > s.r * k + r || s.r0 && d < s.r0 * k - r) return false; if (s.arc >= 360 || d < r + .25) return true; return Math.abs(angle(Math.atan2(dx, dz) - o.yaw)) <= s.arc / 2 * RAD + Math.asin(Math.min(1, r / d)); }
  return false;
}
/** how far a shape reaches from its middle */
export const reachOf = s => s.line ?? s.circle ?? (s.ring !== undefined ? s.ring + (s.w || 1) : s.r) ?? 0;

// ---------- the time line ----------
export class MoveRun {
  constructor(def, c, { speed = 1, down = false, kind = '' } = {}) { this.def = def; this.c = c; this.speed = speed; this.t = 0; this.i = 0; this.kind = kind; this.down = down; this.over = false; this.line = def.at ? def.at.slice().sort((a, b) => a[0] - b[0]) : []; c.t = 0; c.held = 0; c.down = down; c.run_ = this; }
  get cut() { return this.def.cut ?? this.def.dur * .7; }
  /** may the next thing start? */
  get free() { return this.over || this.t >= this.cut; }
  #fire(to) { while (this.i < this.line.length && this.line[this.i][0] < to && !this.over) { const e = this.line[this.i++]; this.c.t = e[0]; call(e[1], this.c); } }
  /** false when it has ended */
  step(dt) {
    if (this.over) return false; const d = this.def, h = d.hold, c = this.c; let left = dt * this.speed; c.down = this.down;
    for (let n = 0; n < 12 && left > 1e-7; n++) {
      const end = this.t + left;
      if (h && this.down && this.t <= h.to && end >= h.to) { this.#fire(h.to); if (this.over) return false; c.held += (h.to - Math.max(this.t, h.from)); if (h.to - h.from < .02) { this.t = h.to - 1e-5; c.held += Math.max(0, end - h.to); break; } left = end - h.to; this.t = h.from; this.i = this.line.findIndex(e => e[0] >= h.from); if (this.i < 0) this.i = this.line.length; continue; }
      if (h && this.down && end > h.from) c.held += end - Math.max(this.t, h.from);
      this.#fire(end); this.t = end; break;
    }
    if (this.over) return false; c.t = this.t; if (d.tick) call(d.tick, c, this.t, dt);
    if (this.t >= d.dur && !this.over) { this.#fire(1e9); this.stop(); } return !this.over;
  }
  stop(cut = false) { if (this.over) return; this.over = true; this.cutShort = cut; if (this.def.end) call(this.def.end, this.c); const c = this.c, end = Object.getPrototypeOf(c)?.done || c.done; if (typeof end === 'function') call(() => end.call(c, cut)); /* from the class: a move may have used the name for something else */ }
}
/** content of others must never stop the game */
export function call(fn, ...a) { try { return fn(...a); } catch (e) { const k = String(e && e.stack || e).split('\n').slice(0, 2).join('|'); if (!call.seen.has(k)) { call.seen.add(k); console.error('[move]', e); } } }
call.seen = new Set();

// ---------- what both kinds share ----------
class Ctx {
  pt(ahead = 0, side = 0, up = 0) { const m = this.me, s = Math.sin(m.yaw), c = Math.cos(m.yaw), k = this.k; return new V3(m.pos.x + s * ahead * k + c * side * k, m.pos.y + up * k, m.pos.z + c * ahead * k - s * side * k); }
  after(s, fn) { this.run.after(s, fn); }
  sfx(name, o) { this.run.sfx(name, o && o.at ? o : { ...o, at: this.me.pos }); }
  ground(x, z) { return this.run.world.groundY(x, z); }
}

/** effects of a bean with bigger reach are bigger too */
const GROW = ['r', 'w', 'len', 'h', 'size'], grown = new WeakMap();
function bigFx(fx, k) {
  let m = grown.get(fx); if (!m) grown.set(fx, m = new Map()); const key = Math.round(k * 50); if (m.has(key)) return m.get(key); k = key / 50;
  const p = new Proxy(fx, { get(t, n) { const f = t[n]; if (typeof f !== 'function' || n === 'num' || n === 'shards' || n === 'hit') return typeof f === 'function' ? f.bind(t) : f; return o => { if (!o || typeof o !== 'object') return f.call(t, o); const q = { ...o }; for (const g of GROW) if (typeof q[g] === 'number') q[g] *= k; return f.call(t, q); }; } });
  m.set(key, p); return p;
}

// ---------- c: what a weapon can do ----------
export class BeanCtx extends Ctx {
  constructor(bean, form, seed, more) { super(); this.me = bean; this.run = bean.run; this.form = form; this.local = bean.local; this.rand = rng(seed); this.seed = seed; this.combo = 0; this.t = this.held = 0; this.down = false; this.trails = null; Object.assign(this, more); }
  get data() { return this.me.wdata; }
  get k() { return this.me.stats.area; }
  get fx() { const k = this.k; return Math.abs(k - 1) < .03 ? this.run.fx : bigFx(this.run.fx, k); }
  grip(h = 'R') { return this.me.model.grip(h); }
  tip(h = 'R') { return this.me.model.tip(h); }
  hit(shape, o) { return this.local ? this.run.strike(this.me, shape, o || {}, this) : []; }
  foes(p, r) { return this.run.near(p, r); }
  nearest(p, r = 12, skip = null) { return this.run.nearest(p, r, skip); }
  ent(e) { return this.run.ent(e); }
  prop(name) { return assets.obj('w_' + this.me.weapon.id, name) || new THREE.Group(); }
  setLook(name, o) { this.me.show(name); if (!o?.hold) this.look_ = true; }
  trail(on, o) { this.me.trail(on, o); }
  push(dx, dz, m, s = .15) { if (this.local) this.me.shove(dx, dz, m, s); }
  jump(v) { if (this.local) this.me.leap(v); }
  heal(n) { if (this.local) this.me.heal(n); }
  buff(id, o) { this.me.buff(id, o); }
  shake(s, sec) { if (this.local) this.run.cam.shake(s, sec); else this.run.shakeAt(this.me.pos, s * .6, sec); }
  punch(f) { if (this.local) this.run.cam.punch(f); }
  done() { this.me.trail(false); if (this.look_) this.me.show(null); }
}

// ---------- a: what an enemy or a boss can do ----------
export class FoeCtx extends Ctx {
  constructor(run, f, seed, data) { super(); this.run = run; this.f = this.me = f; this.data = data || {}; this.rand = rng(seed); this.seed = seed; this.t = this.held = 0; this.warns = []; this.k = 1; }
  get fx() { return this.run.fx; }
  get host() { return this.run.host; }
  get bones() { return this.f.bones; }
  /** red danger area that is full after `s` seconds */
  warn(shape, s = .6, o = {}) {
    const q = origin({ ...shape, ...o }, this.f, 1, {}), at = new V3(q.x, 0, q.z); at.y = o.y ?? this.ground(q.x, q.z);
    const p = { at, yaw: q.yaw, time: s / (this.speed || 1), color: o.color, hold: o.hold }; for (const k of ['arc', 'circle', 'line', 'ring', 'r', 'r0', 'w']) if (shape[k] !== undefined) p[k] = shape[k];
    const h = this.run.fx.warn(p); if (h) this.warns.push(h); return h || { stop() {}, move() {} };
  }
  /** hurts the beans in the shape (every machine looks after its own bean); true if this machine's bean was hit */
  hurt(shape, dmg, o = {}) { return this.run.hurtBeans(this.f, shape, dmg, o); }
  shoot(o) { return this.run.shots.add(this.f, o, this); }
  dash(m, s = .15, dir) { const y = dir ?? this.f.yaw; this.f.dash = { vx: Math.sin(y) * m / s, vz: Math.cos(y) * m / s, t: s }; }
  jump(m, h, s = .5, dir) { const y = dir ?? this.f.yaw; this.f.dash = { vx: Math.sin(y) * m / s, vz: Math.cos(y) * m / s, t: s }; this.f.hop = { h, t: 0, s }; }
  zone(o) { return this.run.zone(this.f, o); }
  /** another clip in the middle of an attack */
  clip(name, o) { if (this.f.boss) this.f.clip(name, o); else this.run.foes.clip(this.f, name, { again: true, ...o }); }
  summon(type, n = 1, r = 3, o) { if (this.host) this.run.foes.summon(this.f, type, n, r, o); }
  guard(deg, s) { this.f.guard = deg; this.f.guardT = s; }
  shake(s, sec) { this.run.shakeAt(this.f.pos, s, sec); }
  prop(name) { return assets.obj(this.f.def.model || 'f_' + this.f.type, name) || new THREE.Group(); }
  add(o) { this.run.scene.add(o); (this.f.things = this.f.things || new Set()).add(o); return o; }
  remove(o) { o.removeFromParent(); this.f.things?.delete(o); }
  send(name, data) { this.run.bossSend(this.f, name, data); }
  /** put away the danger areas when the attack is broken off */
  done(cut) { if (cut) for (const w of this.warns) w.stop?.(); this.warns.length = 0; }
}
