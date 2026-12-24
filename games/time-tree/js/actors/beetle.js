// Burdock, the hill that walks: a giant old beetle with a garden on his back (his body: beetle_model.js). He is slow and
// polite, never tires, and there is no place his six feet cannot hold on to: he walks straight up cliffs, up the trunks of
// the giant trees and over walls, and along the bottom of the lake in a great bubble of air. Falling does not frighten
// him: he opens his shell and floats down on two small wings. (The only thing that does is lying on his back.)
//   Burdock        the animal: where he stands, which way is up for him, how he walks, climbs and floats
//   BeetleRiding   riding him: W/A/S/D, Shift hurry, Space the wings, left button the Horn Toss, E climb down, H call him
import { THREE, U, clamp, lerp, damp, smooth, wrapAngle, rand, TAU } from '../core/engine.js';
import { airBubble, bubble } from '../world/underwater.js';
import { edgeOf } from '../world/bark.js';
import { BeetleModel } from './beetle_model.js';

const REACH = 2.45, V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _t = new V(), _x = new V(), _z = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
export const BURDOCK = {
  name: 'Burdock', title: 'The Hill That Walks', color: '#cdea7a',
  walk: 2.4, trot: 6.4, run: 10.6, climb: 5.2, climbRun: 8.4, turn: 2.4, step: 2.3, r: 1.45,
  wing: 3.2, rise: 3.8, sink: 4.3, drop: 13, drift: 8.8, jump: 6.5, seaK: 0.72, guard: 0.5, toss: 58, tossCd: 1.15
};

export class Burdock {
  constructor(app, era, { scene = app.scene } = {}) {
    this.app = app; this.era = era; this.m = new BeetleModel(); this.root = this.m.root; scene.add(this.root);
    this.pos = new V(); this.up = new V(0, 1, 0); this.fwd = new V(0, 0, 1); this.n = new V(0, 0, 1); this.off = new V(); this.vel = new V(); this.yaw = 0; this.phi = 0;
    this.mode = 'ground'; this.speed = 0; this.turnRate = 0; this.vy = 0; this.airT = 0; this.power = 1; this.wait = 0; this.deep = -99; this.wallT = 0; this.swing = 0; this.t = 0; this.gone = 0; this.sleepy = 0; this.stepN = 0; this.brain = null; this.shown = true;
    this._c = []; this._f = []; this.hit = null; this.m.probe = (x, z) => this.probe(x, z);
  }
  // ---------- the ground he sees ----------
  ground(x, z, y = this.pos.y) { return this.app.player.groundHeight(x, z, y + BURDOCK.step); }
  place(x, z, yaw = 0, y) {
    const g = y ?? this.app.player.groundHeight(x, z, 999); this.pos.set(x, g, z); this.yaw = yaw; this.mode = 'ground'; this.speed = this.vy = this.turnRate = this.wallT = 0; this.off.set(0, 0, 0); this.up.set(0, 1, 0);
    this.fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); for (let i = 0; i < 12; i++) this.lean(0.2); this.frame(9);
  }
  // can his feet hold on to this one? (trunks, rocks and walls that are higher than one step; no houses, nobody's stall)
  holds(c) {
    if (c.off || c.npc || c.bld || c.shelf || c.bridge || c.deck || c.noClimb) return false; if (c.rim) return !!c.bark;
    return !c.noStand && c.y1 - c.y0 > 3 && (c.kind === 'cyl' ? c.r >= 1.6 : Math.min(c.hx, c.hz) >= 0.9);
  }
  // the nearest point of a shape's side: [x, z, normal x, normal z, how far away]
  side(c, x, z) {
    if (c.kind === 'cyl') { let dx = x - c.x, dz = z - c.z; const d = Math.hypot(dx, dz) || 1e-4, e = c.rim ? edgeOf(c.rim, dx, dz) : c.r; dx /= d; dz /= d; return [c.x + dx * e, c.z + dz * e, dx, dz, d - e, c]; }
    const [lx, lz] = this.era.cols.local(c, x, z), ex = Math.abs(lx) - c.hx, ez = Math.abs(lz) - c.hz; let px = clamp(lx, -c.hx, c.hx), pz = clamp(lz, -c.hz, c.hz), nx = 0, nz = 0;
    if (ex > ez) { nx = Math.sign(lx) || 1; px = nx * c.hx; } else { nz = Math.sign(lz) || 1; pz = nz * c.hz; }
    return [c.x + px * c.cs - pz * c.sn, c.z + px * c.sn + pz * c.cs, nx * c.cs - nz * c.sn, nx * c.sn + nz * c.cs, Math.max(ex, ez), c];
  }
  // the wall at a height, near (x, z)
  face(x, y, z, reach = 1.6) {
    let best = null, gap = reach;
    for (const c of this.era.cols.near(x, z, this._c)) { if (y < c.y0 || y > c.y1 || !this.holds(c)) continue; const s = this.side(c, x, z); if (s[4] < gap) { gap = s[4]; best = s; } }
    return best;
  }
  // how high the ground is under a foot, as his body sees it
  probe(lx, lz) {
    _a.set(lx, 0, lz).applyQuaternion(this.root.quaternion).add(this.root.position);
    if (this.mode === 'air') return 0; const u = this.up; let d = 9;
    if (u.y > 0.1) d = (_a.y - this.ground(_a.x, _a.z, _a.y)) * u.y;
    if (this.mode === 'wall') { const s = this.face(_a.x, _a.y, _a.z, 3), k = s ? u.x * s[2] + u.z * s[3] : 0; if (k > 0.2) d = Math.min(d, s[4] / k); }
    return d > 4 ? 0 : -d;
  }
  // ---------- moving. wish: a flat direction (or null), want: how fast ----------
  move(dt, wish, want, { jump = false, hold = false, fast = false } = {}) {
    this.t += dt; this.swing = 0; this.wait = Math.max(0, this.wait - dt); if (this.mode !== 'air' && this.wait <= 0) this.power = Math.min(1, this.power + dt / 2.2);
    const W = this.era.waterAt(this.pos.x, this.pos.z, this.pos.y + 2), d0 = this.deep; this.deep = W - this.pos.y; if (d0 < 1.2 && this.deep >= 1.2 && d0 > -90) this.app.bus.emit('beetleWade', { p: this.pos });
    if (this.mode === 'wall') this.climb(dt, wish, want, jump); else if (this.mode === 'air') this.float(dt, wish, want, hold, fast); else this.walk(dt, wish, want, jump);
    const L = (this.era.T.HALF || 1600) + 60; this.pos.x = clamp(this.pos.x, -L, L); this.pos.z = clamp(this.pos.z, -L, L);
  }
  walk(dt, wish, want, jump) {
    const D = BURDOCK, E = this.era, p = this.pos; let tr = 0;
    if (this.deep > 1.2) want *= lerp(1, D.seaK, smooth(1.2, 3, this.deep));
    if (wish && want > 0) { const [df, s] = this.steer(dt, this.onto(wish, _t), D.turn * (this.speed > 8 ? 0.75 : 1)); tr = s; want *= Math.abs(df) > 1.5 ? 0.2 : lerp(1, 0.55, Math.abs(df) / 1.5); }
    this.turnRate = damp(this.turnRate, tr, 8, dt); this.speed = damp(this.speed, want, want > this.speed ? 3.4 : 6, dt); if (this.speed < 0.02) this.speed = 0;
    // along the slope, not along the map: a cliff takes as long as it is high
    const f = this.fwd, v = this.speed * dt, land = p.y - E.groundAt(p.x, p.z) < 1.2, h = Math.hypot(f.x, f.z) || 1; p.x += f.x * v; p.z += f.z * v; this.bump(f.x / h, f.z / h);
    if (jump && this.deep < 2) { this.leap(); return; }
    // something high right in front of him: up he goes
    if (want > 0 && this.hit && this.hit.k > 0.45) { this.wallT += dt; if (this.wallT > 0.06 && this.grab(this.hit.c)) return; } else this.wallT = Math.min(0, this.wallT + dt);
    const g = this.ground(p.x, p.z); if (g < p.y - (land ? 2.8 : 1.5) - Math.abs(f.y) * v * 2) { this.fall(); return; }
    p.y = damp(p.y, g, 26, dt); if (p.y < g - 0.6) p.y = g - 0.6; this.vy = 0; this.lean(dt); this.vel.copy(f).multiplyScalar(this.speed);
  }
  // a flat wish laid onto the land under his feet: straight up a cliff, or along it
  onto(w, out) {
    const u = this.up, h = Math.hypot(u.x, u.z); if (h < 0.04) return out.set(w.x, 0, w.z).normalize();
    const gx = -u.x / h, gz = -u.z / h, a = w.x * gx + w.z * gz, b = w.x * gz - w.z * gx; return out.set(gx * u.y * a + gz * b, h * a, gz * u.y * a - gx * b).normalize();
  }
  // turn towards a direction on that land; gives back how far off he is, and how fast he turns
  steer(dt, to, rate) { _x.crossVectors(this.fwd, to); const a = Math.atan2(_x.dot(this.up), clamp(this.fwd.dot(to), -1, 1)), s = clamp(a, -rate * dt, rate * dt); this.fwd.applyAxisAngle(this.up, s).normalize(); this.face2(); return [a, s / Math.max(dt, 1e-4)]; }
  // the way he looks on the map (up a cliff: towards it)
  face2() { const f = this.fwd, h = Math.hypot(f.x, f.z); if (h > 0.25) this.yaw = Math.atan2(f.x, f.z); else if (f.y > 0.5) this.yaw = Math.atan2(-this.up.x, -this.up.z); }
  // which way is up for him: from the land under his feet
  lean(dt, k = 10) {
    const p = this.pos, E = this.era, f = this.fwd, high = p.y - E.groundAt(p.x, p.z) > BURDOCK.step + 0.3; let hx = f.x, hz = f.z, l = Math.hypot(hx, hz); if (l < 0.12) { hx = -this.up.x; hz = -this.up.z; l = Math.hypot(hx, hz) || 1; } hx /= l; hz /= l;
    const eF = Math.max(0.4, 1.7 * Math.hypot(f.x, f.z)), sy = _x.crossVectors(this.up, f).y, eS = Math.max(0.4, 1.5 * Math.sqrt(Math.max(0, 1 - sy * sy)));
    const h = (x, z) => { x += p.x; z += p.z; const g = this.ground(x, z); if (high) return clamp(g - p.y, -0.6, 1); const t = E.groundAt(x, z); return t - p.y + clamp(g - t, 0, BURDOCK.step) * 0.7; };
    _a.set(hx * 2 * eF, h(hx * eF, hz * eF) - h(-hx * eF, -hz * eF), hz * 2 * eF); _b.set(hz * 2 * eS, h(hz * eS, -hx * eS) - h(-hz * eS, hx * eS), -hx * 2 * eS); _a.cross(_b).normalize();
    this.up.lerp(_a, 1 - Math.exp(-k * dt)).normalize(); f.addScaledVector(this.up, -f.dot(this.up)).normalize(); this.face2();
  }
  // chest and rump out of trunks, stones and walls that are too high to step over. this.hit: the one he runs into
  bump(S, C) {
    const D = BURDOCK, E = this.era, p = this.pos; this.hit = null;
    for (let it = 0; it < 2; it++) for (const o of [1.35, -1.25]) {
      const px = p.x + this.fwd.x * o, pz = p.z + this.fwd.z * o, y = p.y + this.fwd.y * o, y0 = y + D.step - 0.2, y1 = y + 3.5;
      for (const c of E.cols.near(px, pz, this._c)) { if (c.shelf || c.petal) continue; const d = E.cols.push(c, px, pz, D.r, y0, y1); if (d) this.shove(d, S, C, c, o > 0); }
      const F = E.flora.collidersNear(px, pz, this._f);
      for (let q = 0; q < F.length; q += 5) { if (F[q + 3] < y0) continue; const dx = px - F[q], dz = pz - F[q + 1], d = Math.hypot(dx, dz), m = F[q + 2] + D.r * 0.8; if (d < m && d > 1e-4) this.shove([dx / d * (m - d), dz / d * (m - d)], S, C, null, o > 0); }
    }
  }
  shove(d, S, C, c, front) { const l = Math.hypot(d[0], d[1]); if (l < 1e-5) return; this.pos.x += d[0]; this.pos.z += d[1]; const k = -(d[0] * S + d[1] * C) / l; if (front && k > 0.5) { this.speed *= 1 - k * 0.25; if (c && this.holds(c) && (!this.hit || k > this.hit.k)) this.hit = { c, k }; } }
  // ---------- up a wall ----------
  // The ground in front of it, the wall and the top of it are one path for him. this.y: how far along he is (over the wall's
  // foot: a height; less than that: still that far out on the ground; more than its top: that far in on it)
  grab(c) {
    const p = this.pos, s = this.side(c, p.x, p.z); if (s[4] > 5.5) return false; const n = this.n.set(s[2], 0, s[3]), f = this.fwd; this.wx = s[0]; this.wz = s[1]; this.top = null; this.foot = this.floor(); const h = p.y - this.foot; _t.set(n.z, 0, -n.x);
    this.y = h > 3 ? p.y : this.foot + (h > 0.8 ? h : -Math.min(3.9, Math.max(0, s[4]))); this.phi = h > 3 ? 0 : Math.atan2(f.x * _t.x + f.z * _t.z, -(f.x * n.x + f.z * n.z)); if (Math.abs(this.phi) > 1.2) this.phi = 0; const old = _c.copy(p); this.mode = 'wall'; this.wallT = 0; this.speed = Math.min(this.speed, BURDOCK.climb); this.hang(1); this.off.add(old.sub(this.pos)); this.app.bus.emit('beetleGrab', { p }); return true;
  }
  floor() { return this.app.player.groundHeight(this.wx + this.n.x * 1.3, this.wz + this.n.z * 1.3, (this.mode === 'wall' ? this.y : this.pos.y) + 1.6); }
  trail(y, out) {
    const n = this.n, wx = this.wx, wz = this.wz;
    if (y < this.foot) { const f = this.face(wx, this.foot + 0.4, wz, 5), d = this.foot - y, x = (f ? f[0] : wx) + n.x * d, z = (f ? f[1] : wz) + n.z * d; return out.set(x, this.app.player.groundHeight(x, z, this.foot + 1.6), z); }
    if (this.top !== null && y > this.top) { const d = y - this.top, x = wx - n.x * d, z = wz - n.z * d; return out.set(x, Math.max(this.top - 0.5, this.app.player.groundHeight(x, z, this.top + 2.6)), z); }
    const f = this.face(wx, y, wz, 5); return f ? out.set(f[0], y, f[1]) : out.set(wx, y, wz);
  }
  climb(dt, wish, want, jump) {
    const D = BURDOCK, n = this.n; _t.set(n.z, 0, -n.x); let tr = 0;
    if (wish && want > 0) {
      const to = Math.atan2(wish.x * _t.x + wish.z * _t.z, -(wish.x * n.x + wish.z * n.z)), df = wrapAngle(to - this.phi), s = clamp(df, -D.turn * 1.2 * dt, D.turn * 1.2 * dt);
      this.phi = wrapAngle(this.phi + s); tr = -s / Math.max(dt, 1e-4); want = (want > D.trot ? D.climbRun : want < D.trot * 0.7 ? D.walk : D.climb) * (Math.abs(df) > 1.3 ? 0.25 : 1);
    }
    this.turnRate = damp(this.turnRate, tr, 8, dt); this.speed = damp(this.speed, want, want > this.speed ? 4 : 8, dt); if (this.speed < 0.02) this.speed = 0;
    if (jump && this.y > this.foot + 1) { this.leap(n); return; }
    const c = Math.cos(this.phi), s = Math.sin(this.phi), v = this.speed * dt, on = this.y > this.foot; let x = this.wx + _t.x * s * v, z = this.wz + _t.z * s * v, y = this.y + c * v;
    // the soft shelves fold flat as he passes; a broad platform he walks round
    if (on) for (const b of this.era.cols.near(x, z, this._c)) {
      if (!b.shelf || b.r < 4 || this.speed < 0.1) continue; const ds = (b.x - x) * _t.x + (b.z - z) * _t.z, dv = b.y1 - y, w = b.r + 2.4; if (Math.abs(ds) > w || dv < -2.6 || dv > 3.6 || (b.x - x) * n.x + (b.z - z) * n.z < -1) continue;
      const k = 1 - Math.abs(ds) / w, d = -(Math.sign(ds) || 1) * (1.5 + k * 6) * dt; x += _t.x * d; z += _t.z * d; if (c > 0 && dv > 0 || c < 0 && dv < 0) y = this.y + c * v * Math.max(0, 0.6 - k);
    }
    // round the trunk: the way the wall looks turns with him
    const f = this.face(x, Math.max(this.foot + 0.4, this.top === null ? y : Math.min(y, this.top - 0.1)), z, 3);
    if (f) { const a0 = Math.atan2(n.x, n.z), da = wrapAngle(Math.atan2(f[2], f[3]) - a0) * (1 - Math.exp(-11 * dt)), a = a0 + da, k = 1 - Math.exp(-16 * dt); this.swing = da; n.set(Math.sin(a), 0, Math.cos(a)); this.wx = x + (f[0] - x) * k; this.wz = z + (f[1] - z) * k; } else if (this.top === null && on && !this.face(this.wx, this.y, this.wz, 3)) { this.fall(); return; }
    // its end, up there: a top to stand on, or as far as it goes
    if (c > 0 && this.top === null && !this.face(this.wx, Math.max(this.foot + 0.5, y + 2.2), this.wz, 4)) {
      let lo = Math.max(this.foot + 0.3, this.y), hi = Math.max(lo + 0.5, y + 2.2); for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (this.face(this.wx, m, this.wz, 4)) lo = m; else hi = m; } const g = this.app.player.groundHeight(this.wx - n.x * 2, this.wz - n.z * 2, lo + 2.6);
      if (g > lo - 1.2) this.top = lo; else { y = Math.min(y, lo - 2.1); this.speed = Math.min(this.speed, 0.5); if (!this.told) { this.told = true; this.app.bus.emit('beetleTop', { p: this.pos }); } }
    } else if (this.top !== null && y < this.top - 5) this.top = null;
    this.y = y; this.foot = y - this.foot < 6 || this.t % 0.5 < dt ? damp(this.foot, this.floor(), 12, dt) : this.foot; this.hang(1 - Math.exp(-14 * dt)); this.vel.copy(this.fwd).multiplyScalar(this.speed);
    // back on the level: at the bottom, or over the edge at the top
    if (c < 0.2 && this.y < this.foot - REACH - 0.1 || this.top !== null && this.y > this.top + REACH && c > -0.2) { this.mode = 'ground'; this.wallT = c > 0 ? 0 : -0.5; this.vy = 0; const g = this.ground(this.pos.x, this.pos.z); this.off.y += this.pos.y - g; this.pos.y = g; }
    else if (this.y < this.foot - 4) this.y = this.foot - 4;
  }
  // his place and his tilt from the two points of that path under his chest and his rump
  hang(k) {
    const n = this.n; this.trail(this.y + REACH, _a); this.trail(this.y - REACH, _b); this.pos.addVectors(_a, _b).multiplyScalar(0.5); _a.sub(_b).normalize(); _t.set(n.z, 0, -n.x); _b.crossVectors(_t, _a).normalize(); this.up.lerp(_b, k).normalize();
    this.fwd.copy(_a).multiplyScalar(Math.cos(this.phi)).addScaledVector(_t, Math.sin(this.phi)); this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize(); this.yaw = Math.atan2(-n.x, -n.z);
  }
  // ---------- the wings ----------
  leap(n = null) { this.mode = 'air'; this.airT = 0; this.vy = n ? 2.5 : BURDOCK.jump; this.vel.set(n ? n.x * 6.5 : this.fwd.x * this.speed, 0, n ? n.z * 6.5 : this.fwd.z * this.speed); if (n) this.yaw = Math.atan2(n.x, n.z); this.flew = true; this.app.bus.emit('beetleLeap', { p: this.pos }); this.app.fx.ring('dust', this.pos.x, this.pos.y + 0.2, this.pos.z, 1.6, 16, 5, { vy: 0.5 }); }
  fall() { this.mode = 'air'; this.airT = 0; this.vy = 0; this.vel.set(this.fwd.x * this.speed, 0, this.fwd.z * this.speed); this.flew = false; }
  float(dt, wish, want, hold, fast) {
    const D = BURDOCK, p = this.pos, W = this.era.waterAt(p.x, p.z, p.y + 2), wet = W - p.y > 1.4; this.airT += dt;
    if (wish && want > 0) { const df = wrapAngle(Math.atan2(wish.x, wish.z) - this.yaw), s = clamp(df, -1.9 * dt, 1.9 * dt); this.yaw = wrapAngle(this.yaw + s); this.turnRate = damp(this.turnRate, s / dt, 6, dt); } else this.turnRate = damp(this.turnRate, 0, 5, dt);
    const go = wish && want > 0 ? (wet ? 3 : D.drift) : 0, k = 1 - Math.exp(-(go ? 1.7 : 0.9) * dt); this.vel.x += (Math.sin(this.yaw) * go - this.vel.x) * k; this.vel.z += (Math.cos(this.yaw) * go - this.vel.z) * k; this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.buzzing = false;
    if (wet) this.vy = damp(this.vy, -2.6, 3, dt);
    else if (hold && this.power > 0 && this.airT > 0.12) { this.power = Math.max(0, this.power - dt / D.wing); this.wait = 0.5; this.vy = damp(this.vy, D.rise, 3.2, dt); this.buzzing = true; }
    else { const lim = fast ? D.drop : D.sink, wings = this.airT > 0.3; if (!wings || this.vy > -lim) { this.vy -= 21 * dt; if (wings) this.vy = Math.max(this.vy, -lim); } else this.vy = damp(this.vy, -lim, 5, dt); }
    const y0 = p.y; p.x += this.vel.x * dt; p.z += this.vel.z * dt; p.y += this.vy * dt; this.fwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.bump(this.fwd.x, this.fwd.z);
    if (this.hit && this.hit.k > 0.35 && want > 0 && this.airT > 0.35 && this.grab(this.hit.c)) return;
    if (y0 > W && p.y <= W && W - this.ground(p.x, p.z) > 1.4) { this.app.bus.emit('beetleSplash', { p }); this.app.fx.burst('splash', p.x, W + 0.1, p.z, 34, 6, { up: 1.6 }); this.app.fx.ring('splash', p.x, W + 0.1, p.z, 2, 26, 6, { vy: 2 }); this.app.cam.shake(0.18); this.vy *= 0.35; }
    const g = this.ground(p.x, p.z);
    if (p.y <= g && this.vy <= 0) { const hard = clamp((-this.vy - 2) / 11, 0, 1); p.y = g; this.mode = 'ground'; this.speed = Math.min(this.speed, D.trot); if (this.airT > 0.3) { this.land = 0.35 + hard * 0.3; this.app.bus.emit('beetleLand', { p, hard, wet }); this.app.fx.ring('dust', p.x, g + 0.2, p.z, 2, 18 + Math.round(hard * 12), 4 + hard * 4, { vy: 0.7 }); this.app.cam.shake(0.1 + hard * 0.25); } this.vy = 0; }
    this.up.lerp(_a.set(0, 1, 0), 1 - Math.exp(-4 * dt)).normalize();
  }
  // ---------- how he stands ----------
  frame(k) {
    _x.crossVectors(this.up, this.fwd).normalize(); _z.crossVectors(_x, this.up).normalize(); _m.makeBasis(_x, this.up, _z); _q.setFromRotationMatrix(_m); this.root.quaternion.slerp(_q, clamp(k, 0, 1)); this.root.position.copy(this.pos).add(this.off); this.root.updateMatrixWorld();
  }
  pose(dt) {
    const a = this.m.a, air = this.mode === 'air', wall = this.mode === 'wall', steep = wall ? 1 : smooth(0.8, 0.45, this.up.y); this.off.multiplyScalar(Math.exp(-6.5 * dt)); this.land = Math.max(0, (this.land || 0) - dt);
    a.speed = air ? 0 : this.speed; a.turn = clamp(this.turnRate / 2, -1, 1); a.pull = steep; const wet = this.deep > 2.6, open = air && !wet && (this.airT > 0.16 || this.buzzing); a.open = open ? 1 : 0; a.buzz = open ? (this.buzzing ? 1 : 0.55) : 0; a.air = air ? 1 : 0;
    if (this.steers !== false) { a.h = -this.land * 0.9; a.pitch = air ? clamp(-this.vy * 0.02, -0.12, 0.14) : 0; a.roll = air ? clamp(-this.turnRate * 0.12, -0.2, 0.2) : clamp(-this.turnRate * this.speed * 0.01, -0.06, 0.06); }
    const F = U.uFold.value; this.fold = damp(this.fold || 0, wall && this.y > this.foot + 3 ? 1 : 0, 6, dt); if (this.fold > 0.01) F.set(this.pos.x, this.pos.y, this.pos.z, this.fold); else if (F.w > 0) F.w = 0;
    this.frame(1 - Math.exp(-13 * dt)); this.m.pose(dt); this.root.updateMatrixWorld(true); this.feet();
  }
  // his feet: dust, drops and a dull little thump each
  feet() {
    if (this.speed < 0.6 || this.mode === 'air') return; const fx = this.app.fx;
    for (let i = 0; i < 6; i++) { const L = this.m.legs[i]; if (L.down && !L.was) { this.root.localToWorld(_a.copy(L.foot)); this.stepN++; this.app.bus.emit('beetleStep', { p: _a, i, speed: this.speed, wall: this.mode === 'wall', wet: this.deep > 1 }); if (this.deep > 0.2 && this.deep < 2) fx.burst('splash', _a.x, this.pos.y + this.deep + 0.05, _a.z, 3, 2, { up: 1.2 }); else if (this.speed > 4.5) fx.burst('dust', _a.x, _a.y + 0.05, _a.z, this.mode === 'wall' ? 1 : 2, 1, { up: 0.3, scale: 0.8 }); } L.was = L.down; }
  }
}

// ---------- riding him ----------
export class BeetleRiding {
  constructor(app, era) { this.app = app; this.era = era; this._b = null; this.on = false; this.hop = null; this.tossT = -1; this.cd = 0; this.coming = 0; this.riseT = -1; this.still = 0; this.camK = 0.55; this.camH = 0.45; }
  // (his body is made the first time somebody needs it: whoever has not met him yet does not pay for him)
  get b() { if (!this._b) { this._b = new Burdock(this.app, this.era); this._b.root.visible = false; } return this._b; }
  get has() { return !!this.app.prog.flags.burdock; }
  get ready() { return this.has; }
  get icon() { return 'beetle'; } get name() { return 'Burdock'; }
  get help() { return this.b.mode === 'wall' ? 'W/S up and down · A/D round · Shift hurry · Space let go · E jump off' : this.b.mode === 'air' ? 'Hold Space flutter · Shift drop faster · E jump off' : 'Shift hurry · Space flutter · LMB Horn Toss · E climb down'; }
  get bar() { return this.b.power; } get tired() { return this.b.power < 0.04; }
  get guard() { return BURDOCK.guard; }
  // which way is up for him (the camera keeps clear of the slope he stands on: actors/camera.js)
  get tilt() { const b = this.b, T = this._t || (this._t = { n: new V(0, 1, 0), k: 0 }); T.n.copy(b.mode === 'wall' ? b.n : b.up); T.k = b.mode === 'air' ? 0 : smooth(0.93, 0.62, T.n.y); return T; }
  get mount() { return this; }
  busy() { const B = this.app.combat.boss; return !!(B && B.awake && B.state !== 'free'); }
  canMount() { if (!this.has || !this._b) return false; const b = this.b, P = this.app.player; if (this.on || this.hop || this.riseT >= 0 || b.mode === 'air' || b.brain || this.busy() || !b.root.visible) return false; if (P.mode === 'ko' || P.mode === 'swim' || this.app.combat.act) return false; return Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z) < 4.7 && Math.abs(P.pos.y - b.pos.y) < 3; }
  // ---------- calling him: a hill comes up out of the ground beside Sprig, and opens its eyes ----------
  call() {
    if (!this.has) return; const app = this.app, b = this.b, P = app.player; if (this.on || P.mode === 'ko' || this.riseT >= 0) return;
    if (this.busy()) { app.hud.toast("Burdock can't come here while a guardian is awake", '#c7a8ff'); return; }
    app.bus.emit('steedCall', { id: 'burdock' }); P.cheerT = 0.6; const d = Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z);
    if (b.root.visible && b.mode === 'ground' && d < 30 && Math.abs(P.pos.y - b.pos.y) < 9) { this.coming = 9; return; }
    const at = this.spot(); if (!at) { app.hud.toast('There is no room for a hill here', BURDOCK.color); return; }
    b.brain = null; b.place(at.x, at.z, Math.atan2(P.pos.x - at.x, P.pos.z - at.z) + 0.5, at.y); b.root.visible = true; this.riseT = 0; this.coming = 0; const a = b.m.a; for (const k of ['tuck', 'lid']) b.m.cur[k] = a[k] = 1; app.bus.emit('beetleRise', { p: b.pos }); this.rise(1e-4);
  }
  // a dry place 7-14 m away, best in front of the camera, with room for him
  spot() {
    const P = this.app.player, E = this.era, cy = this.app.cam.yaw + Math.PI, b = this.b;
    for (const r of [7.5, 10, 13.5, 18]) for (const o of [0.6, -0.6, 1.2, -1.2, 0.1, 1.9, -1.9, 2.6, -2.6, 3.1]) {
      const a = cy + o, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, g = E.groundAt(x, z); if (E.waterAt(x, z) - g > 0.7 || Math.abs(g - P.pos.y) > 7) continue;
      let ok = true; for (const [i, j] of [[2.6, 0], [-2.6, 0], [0, 2.4], [0, -2.4]]) if (Math.abs(E.groundAt(x + i, z + j) - g) > 1.7) ok = false; if (!ok) continue;
      for (const c of E.cols.near(x, z, b._c)) if (E.cols.push(c, x, z, 3.0, g + 0.4, g + 4)) { ok = false; break; } if (!ok) continue;
      const F = E.flora.collidersNear(x, z, b._f); for (let q = 0; q < F.length; q += 5) if (F[q + 3] > g + 0.9 && Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 2.6) { ok = false; break; } if (ok) return new V(x, g, z);
    }
    return null;
  }
  // ---------- on and off ----------
  mountUp() {
    const app = this.app, P = app.player, b = this.b; if (this.on) return; this.on = true; this.coming = 0; b.brain = null; P.ride = this; P.mounted = true; P.forceMode = 'ride'; P.vel.set(0, 0, 0); P.mode = 'ground'; if (app.combat.act) app.combat.end();
    this.hop = { t: 0, dur: 0.5, from: P.pos.clone() }; this.still = 0; P.rig.flip = 1; P.rig.kick(0.3); Object.assign(b.m.a, { tuck: 0, lid: 0.12, headY: 0, head: 0, feel: 0.5 }); app.bus.emit('mount', { id: 'burdock' });
    if (!app.prog.flags.rodeBurdock) { app.prog.flags.rodeBurdock = 1; app.hud.toast('Walk him straight at a <b>cliff</b> or a <b>giant tree</b>: he goes up · hold <b>Space</b> for his wings', BURDOCK.color); }
  }
  dismount(quiet) {
    if (!this.on) return; const app = this.app, P = app.player, b = this.b, E = this.era; this.on = false; this.hop = null; this.tossT = -1; P.ride = null; P.mounted = false; P.forceMode = null; P.rig.root.rotation.set(0, P.yaw, 0); P.tiltX = P.tiltZ = 0; P.ground = false; P.mode = 'air'; P.jumps = 1; P.airT = 0;
    if (b.mode === 'ground' && b.deep < 3.4) {
      const S = Math.sin(b.yaw), C = Math.cos(b.yaw); let dir = [-C, S]; for (const d of [[-C, S], [C, -S], [S, C]]) { const x = P.pos.x + d[0] * 3.6, z = P.pos.z + d[1] * 3.6, g = E.groundAt(x, z); if (E.waterAt(x, z) - g < 1 && Math.abs(g - b.pos.y) < 2.5 && !E.cols.near(x, z, b._c).some(c => E.cols.push(c, x, z, 0.5, g + 0.4, g + 1.4))) { dir = d; break; } }
      P.vel.set(dir[0] * 9.5, 5.4, dir[1] * 9.5);
    } else if (b.deep >= 3.4) { P.vel.set(0, 3.4, 0); P.pos.y += 0.4; } else { const n = b.mode === 'wall' ? b.n : _a.set(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)); P.vel.set(n.x * 7, 6.5, n.z * 7); P.jumps = 0; P.yaw = Math.atan2(n.x, n.z); }
    Object.assign(b.m.a, { head: 0, brow: 0 }); b.tuckT = 0; if (!quiet) app.bus.emit('dismount');
  }
  thrown() { if (this.on) { this.dismount(true); const P = this.app.player; P.vel.set(0, 0, 0); P.pos.y = this.app.player.groundHeight(P.pos.x, P.pos.z, P.pos.y + 0.5) + 0.1; } }
  // ---------- every frame ----------
  update(dt) {
    if (!this._b) return; const app = this.app, b = this.b, P = app.player; this.cd = Math.max(0, this.cd - dt); if (!this.on && this.air) this.breathe(dt); if (this.on) { if (this.busy()) this.dismount(); return; }
    if (!b.root.visible) return; const far = Math.hypot(app.camera.position.x - b.pos.x, app.camera.position.z - b.pos.z); if (far > 420 && !b.brain) return;
    if (b.brain) { b.brain(dt); return; }
    const a = b.m.a, d = Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z);
    if (this.riseT >= 0) return this.rise(dt);
    // walking over to Sprig
    if (this.coming > 0) {
      this.coming -= dt; a.tuck = 0; a.lid = 0.1; if (d < 5 || this.coming <= 0) { this.coming = 0; b.move(dt, null, 0); if (d < 6) { app.bus.emit('steedArrive', { id: 'burdock' }); this.nod = 0.9; } } else b.move(dt, _c.set(P.pos.x - b.pos.x, 0, P.pos.z - b.pos.z).normalize(), d > 12 ? BURDOCK.run : BURDOCK.trot);
    } else this.idle(dt, d);
    b.pose(dt);
  }
  rise(dt) {
    const b = this.b, a = b.m.a, app = this.app, t = (this.riseT += dt), k = clamp(t / 1.15, 0, 1), e = 1 - Math.pow(1 - k, 2.4); b.off.set(0, 0, 0); a.tuck = 1; a.lid = t > 1.25 ? 0.05 : 1; a.speed = 0; a.feel = t > 1.4 ? 0.9 : -0.8; b.steers = false; a.h = 0; b.pose(dt); b.root.position.y = b.pos.y - (1 - e) * 3.3 + Math.sin(t * 50) * 0.03 * (1 - k); b.root.updateMatrixWorld(true);
    if (k < 1) { app.cam.shake(0.035); for (let i = 0; i < 2; i++) { const q = Math.random() * TAU, r = rand(1.8, 3.2); app.fx.one('dust', b.pos.x + Math.cos(q) * r, b.pos.y + 0.2, b.pos.z + Math.sin(q) * r, Math.cos(q) * 1.6, rand(0.6, 2), Math.sin(q) * 1.6); if (Math.random() < 0.4) app.fx.one('leaf', b.pos.x + Math.cos(q) * r, b.pos.y + 0.6, b.pos.z + Math.sin(q) * r, Math.cos(q) * 2, rand(2, 4), Math.sin(q) * 2); } }
    if (t > 1.7) { this.riseT = -1; b.steers = true; a.tuck = 0; this.nod = 0.9; app.bus.emit('steedArrive', { id: 'burdock' }); }
  }
  // alone: he looks at Sprig, chews, dozes, and after a while he is a hill again
  idle(dt, d) {
    const b = this.b, a = b.m.a, P = this.app.player; this.t = (this.t || 0) + dt; b.move(dt, null, 0); if (b.mode === 'wall') { b.phi = damp(b.phi, 0, 2, dt); }
    const near = d < 13; b.tuckT = near ? 0 : (b.tuckT || 0) + dt; const hill = b.tuckT > 9; a.tuck = hill ? 1 : 0; a.lid = hill ? 1 : near ? 0.1 : clamp(0.1 + b.tuckT * 0.07, 0, 0.8); a.feel = hill ? -0.7 : near ? 0.5 : 0; a.smile = near ? 0.8 : 0.4;
    const to = wrapAngle(Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z) - b.yaw); a.headY = near && Math.abs(to) < 1.5 ? clamp(to * 0.6, -0.55, 0.55) : 0; this.nod = Math.max(0, (this.nod || 0) - dt); a.head = this.nod > 0 ? Math.sin(this.nod * 7) * 0.28 : a.munch > 0 ? 0.42 : 0; a.munch = !hill && (this.t % 14) > 10.5 ? 1 : 0;
  }
  drive(dt, ctl, wish, wl) {
    const app = this.app, I = app.input, b = this.b, a = b.m.a; if (this.hop && (this.hop.t += dt) >= this.hop.dur) this.hop = null; if (this.hop) ctl = false;
    const go = ctl && wl > 0.1, fast = ctl && I.held('ShiftLeft'), want = go ? (fast ? BURDOCK.run : I.held('AltLeft') ? BURDOCK.walk : BURDOCK.trot) * Math.min(1, wl) : 0; if (go) _c.copy(wish).normalize();
    b.move(dt, go ? _c : null, want, { jump: ctl && I.pressed('Space'), hold: ctl && I.held('Space'), fast }); if (b.swing) app.cam.yaw += b.swing;
    if (ctl && I.mhit[0] && this.cd <= 0 && b.mode === 'ground') { this.tossT = 0; this.tossed = false; this.cd = BURDOCK.tossCd; app.bus.emit('beetleTossWind', { p: b.pos }); }
    this.still = go || b.mode === 'air' ? 0 : this.still + dt; const st = this.still % 16; a.munch = this.still > 7 && st > 7 && st < 10.5 && b.mode === 'ground' && b.deep < 0.3 ? 1 : 0; a.head = a.munch ? 0.42 : b.mode === 'wall' ? -0.15 : 0; a.headY = clamp(b.turnRate * 0.16, -0.4, 0.4); a.lid = this.still > 24 ? 0.6 : 0.1; a.feel = b.mode === 'air' ? 1 : 0.35; a.smile = b.mode === 'air' ? 1 : 0.5; a.tuck = 0; a.brow = 0;
    if (this.tossT >= 0) this.toss(dt); if (this.act) this.act(a, b, dt); this.seat(dt); this.breathe(dt);
  }
  // ---------- under water: a big bubble of air round Sprig, and little ones out of the hill ----------
  breathe(dt) {
    const app = this.app, b = this.b, P = app.player, on = this.on && b.deep > 2.3; if (!on && !(this.airK > 0.02)) { if (this.air) this.air.visible = false; return; }
    const was = this.airK || 0, A = this.air || (this.air = airBubble(1.36)); if (!A.parent) app.scene.add(A); this.airK = damp(was, on ? 1 : 0, on ? 3.2 : 9, dt); if (on && was < 0.05) app.bus.emit('airIn', { p: P.pos }); if (!on && was > 0.6 && this.airK <= 0.6) { app.bus.emit('airOut', { p: P.pos }); app.fx.burst('bubble', P.pos.x, P.pos.y + 0.7, P.pos.z, 14, 2.4, { r: 1.1, up: 0.5 }); }
    A.show(this.airK, dt, clamp(b.speed * 0.04 + this.land0() * 0.6, 0, 0.6)); if (this.on) A.position.copy(P.pos).addScaledVector(b.up, 0.66);
    this.bubT = (this.bubT || 0) - dt * (0.6 + b.speed * 0.12); if (on && this.bubT <= 0) { this.bubT = 0.3 + Math.random() * 0.4; const W = this.era.waterAt(b.pos.x, b.pos.z), q = Math.random() * TAU, r = 1.2 + Math.random() * 1.2, n = 1 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) bubble(app.fx, b.pos.x + Math.cos(q) * r, b.pos.y + 1.4 + i * 0.16, b.pos.z + Math.sin(q) * r, W, 0.6 + Math.random() * 1.1); }
  }
  land0() { return this.b.land || 0; }
  // ---------- the Horn Toss: head down, and up ----------
  toss(dt) {
    const app = this.app, b = this.b, a = b.m.a, t = (this.tossT += dt), S = Math.sin(b.yaw), C = Math.cos(b.yaw); b.steers = false; a.brow = 0.7; a.pitch = t < 0.17 ? 0.17 : t < 0.42 ? -0.2 : 0; a.head = t < 0.17 ? 0.62 : t < 0.42 ? -0.85 : 0; a.h = t < 0.17 ? -0.25 : 0.12; if (t < 0.17) b.speed = Math.max(b.speed, 7);
    if (t > 0.22 && !this.tossed) {
      this.tossed = true; let n = 0; for (const e of app.combat.enemies) { if (!e.alive || e.state === 'dying') continue; const dx = e.pos.x - b.pos.x, dz = e.pos.z - b.pos.z, d = Math.hypot(dx, dz); if (d > 6.4 + (e.r || 0.6) || Math.abs(e.pos.y - b.pos.y) > 4 || (dx * S + dz * C) / (d || 1) < 0.15) continue; this.hitFoe(e, BURDOCK.toss, S * 0.8 + dx / (d || 1) * 0.4, C * 0.8 + dz / (d || 1) * 0.4); n++; }
      const h = b.m.hornTip(_b); app.fx.ring('magic', h.x, h.y - 0.4, h.z, 1.2, 18, 7, { vy: 2.5, col: [1.6, 2.4, 0.8] }); app.fx.burst('leaf', h.x, h.y, h.z, 12, 5, { up: 1.2 }); app.fx.burst('dust', b.pos.x + S * 4, b.pos.y + 0.3, b.pos.z + C * 4, 12, 4, { up: 1.2 }); app.cam.shake(n ? 0.34 : 0.14); app.bus.emit('beetleToss', { p: h, hits: n });
    }
    if (t > 0.62) { this.tossT = -1; b.steers = true; a.head = a.pitch = a.h = a.brow = 0; }
  }
  hitFoe(e, dmg, dx, dz) {
    const app = this.app, C = app.combat; dmg = Math.round(dmg * rand(0.92, 1.08)); if (!e.hit(dmg, _a.set(dx, 0, dz).normalize(), { knock: 9, launch: 15, stagger: 1 })) return; const hx = e.pos.x, hy = e.pos.y + (e.top || 2) * 0.5, hz = e.pos.z;
    C.hitstop = Math.max(C.hitstop, 0.08); app.fx.burst('spark', hx, hy, hz, 14, 7, { col: [2.2, 3, 0.9] }); if (C.num) C.num(_b.set(hx, hy + 0.5, hz), String(dmg), 'big'); app.bus.emit('hit', { dmg, big: true, kind: e.kind, steed: true });
  }
  // Sprig on the cushion of moss behind his neck
  seat(dt) {
    const app = this.app, P = app.player, b = this.b; b.pose(dt); b.m.saddle.getWorldPosition(_a); b.m.saddle.getWorldQuaternion(_q2); _a.addScaledVector(_b.set(0, 1, 0).applyQuaternion(_q2), -0.12);
    if (this.hop) { const k = clamp(this.hop.t / this.hop.dur, 0, 1), e = k * k * (3 - 2 * k); P.pos.lerpVectors(this.hop.from, _a, e); P.pos.y += Math.sin(k * Math.PI) * 1.5; } else P.pos.copy(_a);
    P.yaw = b.yaw; P.vel.copy(b.vel); if (b.mode === 'air') P.vel.y = b.vy; P.ground = true; P.sprinting = false; P.turnRate = b.turnRate; P.airT = 0; P.mode = 'ground'; P.tiltX = P.tiltZ = 0;
    P.rideAnim = { gallop: clamp(b.speed / 14, 0, 0.7) * (b.mode === 'air' ? 0 : 1), air: b.mode === 'air' ? 1 : 0, sweep: this.tossT >= 0 ? 1 : 0, swim: 0 }; P.finish(dt, 0); if (!this.hop) P.rig.root.quaternion.copy(_q2);
  }
  mapMarks() { const b = this._b; return b && this.has && !this.on && b.root.visible ? [{ kind: 'beetle', x: b.pos.x, z: b.pos.z, r: 11, name: 'Burdock', sub: 'Press H to call him' }] : []; }
}
