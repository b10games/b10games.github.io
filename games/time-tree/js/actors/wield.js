// Holding any weapon: one hand, two hands on a shaft, a blade in each hand, a pair of gauntlets or a bell on a chain.
// It puts the models in the hands or on the back, works out where the hands go for a moment of a move (they stay
// outside the round body, and the second hand stays on the shaft), turns the blades, and leaves their trails in the
// air. The hero uses it in the world, and the Weapons page uses the same one on its little stage.
import { THREE, clamp, lerp, TAU } from '../core/engine.js';
import { bladeDir, bladeQuat, makeWeapon, Trail } from './weapons.js';
import { styleOf } from '../game/movesets.js';

const V = THREE.Vector3, SR = new V(-0.2, 0.74, 0.06), SL = new V(0.2, 0.74, 0.06), ARM = 0.46;
const _d = new V(), _e = new V(), _p = new V(), _t = new V(), _u = new V(), UP = new V(0, 1, 0), FWD = new V(0, 0, 1);
const _q = new THREE.Quaternion(), _zq = new THREE.Quaternion(), ZAX = new V(0, 0, 1);

// how wide the bean is at a height (with the scarf)
const BODY = [[0.05, 0], [0.1, 0.2], [0.18, 0.33], [0.32, 0.41], [0.5, 0.46], [0.68, 0.42], [0.84, 0.385], [0.97, 0.315], [1.06, 0.21], [1.13, 0]];
function bodyR(y) { if (y <= BODY[0][0] || y >= 1.13) return 0; let i = 0; while (y > BODY[i + 1][0]) i++; const a = BODY[i], b = BODY[i + 1]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
// how far a hand has to go (sideways) to be outside the body
function clear(h, out) { const r = bodyR(h.y); out.set(0, 0, 0); if (r <= 0) return out; const need = r + 0.08, d = Math.hypot(h.x, h.z); if (d >= need) return out; if (d < 1e-3) return out.set(0, 0, need); const k = need / d - 1; return out.set(h.x * k, 0, h.z * k); }

const moment = () => { const v = () => new V(), q = () => new THREE.Quaternion(); return { rp: v(), rq: q(), pp: v(), pq: q(), ps: new V(1, 1, 1), hp: [v(), v()], hq: [q(), q()], base: [v(), v()], tip: [v(), v()] }; };
export class Wield {
  // scene: where the trails live (none on a stage without them)
  constructor(rig, scene) {
    this.rig = rig; this.cache = new Map(); this.id = null; this.main = null; this.pair = null; this.where = null; this.t = 0; this.fl = 0; this.fight = 0;
    if (!rig.handSlotL) { rig.handSlotL = new THREE.Group(); rig.hands[1].add(rig.handSlotL); }
    this.qR = new THREE.Quaternion(); this.qL = new THREE.Quaternion();
    this.trails = scene ? [new Trail(scene, '#9dff7a', 72, 1), new Trail(scene, '#9dff7a', 72, 1)] : [];
    this.streak = scene ? new Trail(scene, '#9dff7a', 40, 1, 1) : null; this.dashing = false;   // (the band of light behind a charge)
    this.tip = new V(); this.base = new V(); this.tip2 = new V(); this.base2 = new V();
    this.now = moment(); this.old = moment(); this.at = [0, 1].map(i => (u, b, e) => { this.point(i, 'base', u, b); this.point(i, 'tip', u, e); });
  }
  // take this weapon (color: of its trail)
  set(id, color) {
    if (id !== this.id) {
      for (const m of [this.main, this.pair]) if (m) m.removeFromParent();
      if (!this.cache.has(id)) this.cache.set(id, makeWeapon(id));
      this.id = id; this.main = this.cache.get(id); this.pair = this.main.userData.pair || null; this.style = styleOf(id);
      this.two = this.style.hands === 'two'; this.dual = this.style.hands === 'pair' || this.style.hands === 'fists'; this.fists = this.style.hands === 'fists';
      const w = this.where; this.where = null; if (w) this.put(w);
      for (const T of this.trails) T.clear();
    }
    if (color) { this.trails.forEach((T, i) => T.mat.uniforms.col.value.set(this.style.trail ? this.style.trail[i] : color)); if (this.streak) this.streak.mat.uniforms.col.value.set(color); }
    return this.main;
  }
  put(where) {
    if (where === this.where) return; this.where = where; const R = this.rig, hand = where === 'hand';
    [[this.main, R.handSlot, this.qR], [this.pair, R.handSlotL, this.qL]].forEach(([m, slot, q]) => {
      if (!m) return; (hand ? slot : R.backSlot).add(m);
      const b = m.userData.back || {}; m.userData.stowed = !hand;
      if (hand) { m.position.set(0, 0, 0); m.scale.setScalar(1); q.identity(); m.quaternion.identity(); }
      else { m.position.set(...(b.pos || [0, 0, 0])); m.rotation.set(...(b.rot || [0, 0, 0])); m.scale.setScalar(b.k || 1); }
    });
  }
  // a quick twirl as it comes into the hand
  flourish(t = 0.34) { this.fl = this.flT = t; }
  // ---------- a moment of a move: k as movesets.js samples it, turn: how fast the hero itself is spinning (+ left) ----------
  pose(pose, k, k2, turn = 0) {
    const d = bladeDir(k[1], k[2], _d), h0 = pose.h0, h1 = pose.h1;
    h0.copy(SR).addScaledVector(d, ARM * k[3]);
    if (k[4] > 0.001) h0.lerp(_p.set(k[5], k[6], k[7]), k[4]);
    // which way the edge is moving (a spin of the whole body counts too)
    if (this.fists) pose.wq.copy(this.fistQuat(d, pose.wq));
    else {
      if (k2) { bladeDir(k2[1], k2[2], _e).sub(d); if (Math.abs(turn) > 0.5) _e.set(d.z, 0, -d.x).multiplyScalar(Math.sign(turn)); if (_e.lengthSq() > 1e-5) pose.tan.copy(_e).normalize(); }
      bladeQuat(d, pose.tan, pose.wq);
    }
    clear(h0, _u); h0.add(_u);
    if (this.two) {
      // the other hand further down the shaft; both move together if one of them would be inside the body
      h1.copy(h0).addScaledVector(d, this.style.grip ?? -0.34); clear(h1, _u); h0.add(_u); h1.add(_u); clear(h0, _u); h0.add(_u); h1.add(_u);
    } else if (this.dual) {
      const f = bladeDir(k[8], k[9], _e); h1.copy(SL).addScaledVector(f, ARM * k[10]);
      if (this.fists) this.fistQuat(f, pose.wq2);
      else { if (k2) { bladeDir(k2[8], k2[9], _t).sub(f); if (Math.abs(turn) > 0.5) _t.set(f.z, 0, -f.x).multiplyScalar(Math.sign(turn)); if (_t.lengthSq() > 1e-5) pose.tan2.copy(_t).normalize(); } bladeQuat(f, pose.tan2, pose.wq2); }
      clear(h1, _u); h1.add(_u);
    } else h1.set(0.42 - k[11] * 0.06, 0.5 + Math.max(0, -k[12]) * 0.2, 0.1 - k[11] * 0.12);
    pose.twist = k[11]; pose.lean = k[12]; pose.bob = k[13];
    return pose;
  }
  // (a gauntlet has no edge: it is kept upright)
  fistQuat(d, out) { return bladeQuat(d, Math.abs(d.y) > 0.98 ? _t.set(0, 0, d.y > 0 ? -1 : 1) : UP, out); }
  // ---------- every frame, before the rig is posed: turn what is in the hands ----------
  // s: { pose, speed, ground, fight }
  hold(dt, s) {
    this.t += dt; this.fight += ((s.fight ? 1 : 0) - this.fight) * (1 - Math.exp(-6 * dt));
    const m = this.main, l = this.pair, P = s.pose; if (!m) return;
    if (this.where === 'hand') {
      let qa, qb, k = 14;
      if (P && P.wq) { qa = P.wq; qb = P.wq2; k = P.snap ? 60 : 20; }
      else {
        const run = clamp((s.speed || 0) / 8, 0, 1), air = s.ground === false ? 1 : 0, [r0, r1] = this.style.rest, sw = Math.sin(this.t * 2.1) * 1.5 * (1 - run);
        const th = lerp(r0[0], r1[0], run), ph = lerp(r0[1], r1[1], run) + air * (this.two ? 10 : 30) + sw;
        if (this.fists) { qa = this.fistQuat(bladeDir(th, ph + run * -20, _d), _q); m.quaternion.copy(this.qR.slerp(qa, 1 - Math.exp(-k * dt))); if (l) l.quaternion.copy(this.qL.slerp(this.fistQuat(bladeDir(-th, ph + run * -20, _d), _q), 1 - Math.exp(-k * dt))); this.life(dt); return; }
        this.qR.slerp(bladeQuat(bladeDir(th, ph, _d), FWD, _q), 1 - Math.exp(-k * dt)); if (l) this.qL.slerp(bladeQuat(bladeDir(-th, ph, _d), FWD, _q), 1 - Math.exp(-k * dt));
      }
      if (qa) { this.qR.slerp(qa, 1 - Math.exp(-k * dt)); if (l && qb) this.qL.slerp(qb, 1 - Math.exp(-k * dt)); }
      m.quaternion.copy(this.qR); if (l) l.quaternion.copy(this.qL);
      if (this.fl > 0) {
        this.fl = Math.max(0, this.fl - dt); const u = 1 - this.fl / this.flT, e = 1 - Math.pow(1 - u, 3); _zq.setFromAxisAngle(ZAX, (1 - e) * TAU * (this.two ? -1 : -1.5));
        for (const w of [m, l]) if (w) { w.quaternion.multiply(_zq); w.scale.setScalar(lerp(0.25, 1, Math.min(1, e * 1.4))); }
      }
    }
    this.life(dt);
  }
  // what moves on the weapon by itself
  life(dt) { const u = this.main.userData; if (u.tick) u.tick(dt, this.t, this.fight > 0.4); }
  // ---------- every frame, after the rig is posed: where the blades are now, and their trails ----------
  after(dt, on, swinging) {
    const m = this.main; if (!m) return; const u = m.userData;
    if (u.sim) u.sim(dt, !!swinging);
    m.updateWorldMatrix(true, false); this.tip.copy(u.tip).applyMatrix4(m.matrixWorld); this.base.copy(u.base).applyMatrix4(m.matrixWorld);
    const l = this.pair; if (l) { l.updateWorldMatrix(true, false); this.tip2.copy(l.userData.tip).applyMatrix4(l.matrixWorld); this.base2.copy(l.userData.base).applyMatrix4(l.matrixWorld); }
    if (!this.trails.length) return;
    // on: 0 none, 1 the right one, 2 the left one, 3 both
    const R = this.rig, T0 = this.trails[0], T1 = this.trails[1], o = this.old; this.old = this.now; const w = this.now = o;
    w.rp.copy(R.root.position); w.rq.copy(R.root.quaternion); w.pp.copy(R.pivot.position); w.pq.copy(R.pivot.quaternion); w.ps.copy(R.pivot.scale);
    for (let i = 0; i < 2; i++) { const x = i ? l : m; if (!x) continue; w.hp[i].copy(R.hands[i].position); w.hq[i].copy(x.quaternion); w.base[i].copy(x.userData.base).multiplyScalar(x.scale.x); w.tip[i].copy(x.userData.tip).multiplyScalar(x.scale.x); }
    T0.on = !!(on & 1) || (!l && on > 0); T1.on = !!l && !!(on & 2);
    T0.push(this.base, this.tip, dt, 0.16, T0.on ? this.steps(0) : 1, this.at[0]); T1.push(l ? this.base2 : this.base, l ? this.tip2 : this.tip, dt, 0.16, T1.on ? this.steps(1) : 1, this.at[1]);
    this.streak.on = this.dashing; const p = R.root.position, b = this.streak; if (b.on || b.pts.length) { const cx = Math.cos(R.root.rotation.y) * 0.62, sz = Math.sin(R.root.rotation.y) * 0.62; b.push(_p.set(p.x + cx, p.y + 0.34, p.z - sz), _t.set(p.x - cx, p.y + 0.34, p.z + sz), dt, 0.42); }
  }
  // how many pieces the way since the last frame has to be cut into to look round
  steps(i) { const a = this.old, b = this.now; return clamp(Math.ceil(Math.max((a.hq[i].angleTo(b.hq[i]) + a.pq.angleTo(b.pq) + a.rq.angleTo(b.rq)) / 0.15, a.tip[i].distanceTo(b.tip[i]) / 0.2)), 1, 18); }
  // a point of a weapon ('base' or 'tip'), u of the way from the last frame to this one: the blade in the hand, the body and
  // the hero each turn along their own arc, so even a very quick swing leaves a round trail, however few frames there are
  point(i, name, u, out) {
    const a = this.old, b = this.now, h = this.rig.hands[i].scale;
    out.lerpVectors(a[name][i], b[name][i], u).applyQuaternion(_q.slerpQuaternions(a.hq[i], b.hq[i], u)).multiply(h).add(_u.lerpVectors(a.hp[i], b.hp[i], u));
    out.multiply(_u.lerpVectors(a.ps, b.ps, u)).applyQuaternion(_q.slerpQuaternions(a.pq, b.pq, u)).add(_u.lerpVectors(a.pp, b.pp, u));
    return out.multiplyScalar(this.rig.root.scale.x).applyQuaternion(_q.slerpQuaternions(a.rq, b.rq, u)).add(_u.lerpVectors(a.rp, b.rp, u));
  }
  glow(k) { if (this.main && this.main.userData.glow) this.main.userData.glow(k); }
}
