// The third-person camera: behind the hero and a little to the right, over the shoulder, turned freely
// with the mouse. In a fight it eases back a little (never far) so you can see who is around you, and
// eases in again afterwards. It slides forward instead of going through hills, trunks and walls, and
// shakes when something big happens.
import { THREE, clamp, lerp, damp, smooth } from '../core/engine.js';

const V = THREE.Vector3;
export class CamRig {
  constructor(camera, game) {
    this.cam = camera; this.game = game;
    this.yaw = Math.PI; this.pitch = 0.18;              // yaw 0 looks north (-z); pitch > 0 looks down
    this.dist = 4.4; this.curDist = 4.4; this.shoulder = 0.62; this.combat = 0; this.glide = 0; this.swim = 0; this.sprint = 0;
    this.trauma = 0; this.t = 0; this.pivot = new V(); this.pos = new V(); this.fov = 55; this.extraFov = 0;
    this.lockOn = null; this.cine = null;
  }
  shake(k) { this.trauma = Math.min(1, this.trauma + k); }
  // the direction the camera looks
  dir(out = new V()) { return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  forward2(out = new V()) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  right2(out = new V()) { return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
  // free the camera behind the hero at once (after loading, teleporting, a cutscene)
  snap(p, yaw) { if (yaw !== undefined) this.yaw = yaw; this.pivot.set(p.x, p.y + 1.45, p.z); this.curDist = this.dist; this.update(0, null, true); }
  update(dt, input, instant = false) {
    const g = this.game, P = g.player;
    if (this.over && this.over(dt, input)) return;      // (somebody else holds it for a while: sitting beside Orin)
    this.t += dt;
    if (input && input.enabled) {
      const [dx, dy] = input.look();
      this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -0.95, 1.25); this.idle = dx || dy ? 0 : (this.idle || 0) + dt;   // (how long the mouse has lain still)
    }
    // how far back: closer when exploring, a bit further in a fight, while gliding or swimming
    this.combat = damp(this.combat, P && P.inCombat ? 1 : 0, P && P.inCombat ? 3 : 1.2, dt);
    this.glide = damp(this.glide, P && P.mode === 'glide' ? 1 : 0, 3, dt);
    this.swim = damp(this.swim, P && P.mode === 'swim' ? 1 : 0, 3, dt);
    this.sprint = damp(this.sprint, P && (P.sprinting || P.mode === 'dash') ? 1 : 0, 4, dt);
    const B = g.combat && g.combat.boss; this.bossK = damp(this.bossK || 0, B && B.awake && B.state !== 'purify' ? 1 : 0, 1.5, dt);
    const want = this.dist * (1 + this.combat * 0.45 + this.glide * 0.35 + this.swim * 0.1 + (P && P.mounted ? 0.75 + (P.ride && P.ride.camK || 0) : 0) + this.bossK * 0.32 + (P && P.boardK ? P.boardK * 0.4 : 0) + (P && P.carK ? P.carK * 1.15 : 0) + (P && P.flyK ? P.flyK * (1.95 + (P.flyFast || 0) * 0.5) : 0));
    const shoulder = this.shoulder * (1 - this.combat * 0.45 - this.glide * 0.5);
    const height = 1.45 + this.combat * 0.35 + this.glide * 0.2 + this.bossK * 0.8 + (P && P.mounted ? 0.7 + (P.ride && P.ride.camH || 0) : 0) + (P && P.forceMode === 'board' ? 0.12 + (P.boardK || 0) * 0.25 : 0) + (P && P.forceMode === 'drive' ? (P.carK || 0) * 0.85 : 0) + (P && P.flyK ? P.flyK * 0.9 : 0);
    const d = this.dir(new V()), r = this.right2(new V());
    // a steed that stands on a slope or a wall (ride.tilt: which way is up for it, and how much it matters): the camera
    // keeps out in the open in front of that wall instead of ending inside it, or inside the steed
    const T = P && P.ride && P.ride.tilt; this.tiltK = instant ? (T ? T.k : 0) : damp(this.tiltK || 0, T ? T.k : 0, 5, dt); const N = this.tiltN || (this.tiltN = new V(0, 1, 0)); if (T) N.lerp(T.n, instant ? 1 : 1 - Math.exp(-9 * dt)).normalize();
    const lack = this.tiltK > 0.01 ? Math.max(0, 0.5 + d.dot(N)) * this.tiltK : 0, out = smooth(0, 0.7, lack); if (lack > 0) d.addScaledVector(N, -lack).normalize();
    // the point the camera turns around: the hero's head, followed softly (a little lag feels smooth)
    if (P) {
      const tx = P.pos.x + N.x * height * out, ty = P.pos.y + height * (1 - out + N.y * out), tz = P.pos.z + N.z * height * out;
      const k = instant ? 1 : 1 - Math.exp(-(P.mode === 'dash' ? 10 : 22) * dt), ky = instant ? 1 : 1 - Math.exp(-12 * dt);
      this.pivot.x += (tx - this.pivot.x) * k; this.pivot.z += (tz - this.pivot.z) * k; this.pivot.y += (ty - this.pivot.y) * ky;
    }
    const base = this.pivot.clone().addScaledVector(r, shoulder);
    // slide in before anything that is in the way (the ground, trunks, walls), out again slowly
    const hit = this.blocked(base, d, want);
    const target = Math.max(0.8, Math.min(want, hit - 0.35));
    this.curDist = instant ? target : (target < this.curDist ? damp(this.curDist, target, 25, dt) : damp(this.curDist, target, 3.5, dt));
    const pos = base.addScaledVector(d, -this.curDist);
    // never inside a great trunk (its bark stands out past what one bumps into): slide out to its side
    for (const c of g.era.cols.near(pos.x, pos.z, this._nearC || (this._nearC = []))) {
      if (!c.camR || pos.y < c.y0 || pos.y > c.y1) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z, l = Math.hypot(dx, dz); if (l >= c.camR || l < 1e-4) continue;
      pos.x = c.x + dx / l * c.camR; pos.z = c.z + dz / l * c.camR;
    }
    // never under the ground or water's surface
    // (over floating islands: only the island the camera is above; under one it may look up freely)
    const E = g.era, gy = (E.camFloor ? E.camFloor(pos.x, pos.y, pos.z) : E.groundAt(pos.x, pos.z)) + 0.35; if (pos.y < gy) pos.y = gy;
    // in a lake one can walk about in: well above the surface or well below it, never right in it
    const W = E.deeps && E.deeps.find(w => w.has(pos.x, pos.z)); if (!W) this.wet = null;
    else { const h = pos.y - W.y; if (this.wet == null || instant || Math.abs(h) > 0.6) this.wet = h < 0; else { if (this.wet ? h > 0.3 : h < -0.3) this.wet = !this.wet; pos.y = W.y + (this.wet ? Math.min(h, -0.55) : Math.max(h, 0.45)); } if (this.wet && !(P && (P.below || P.ride || P.pos.y < W.y - 2.2))) { this.wet = false; pos.y = Math.max(pos.y, W.y + 0.45); } }
    // shake
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const sh = this.trauma * this.trauma;
    if (sh > 0) { pos.x += (noise(this.t * 31) * 0.4) * sh; pos.y += (noise(this.t * 29 + 9) * 0.4) * sh; pos.z += (noise(this.t * 37 + 3) * 0.4) * sh; }
    this.cam.position.copy(pos);
    this.cam.lookAt(pos.x + d.x, pos.y + d.y, pos.z + d.z);
    if (sh > 0) this.cam.rotation.z += noise(this.t * 23 + 7) * 0.05 * sh;
    // a wider view when going fast
    const fov = this.fov + this.sprint * 6 + this.glide * 4 + this.combat * 3 + this.extraFov;
    if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = instant ? fov : damp(this.cam.fov, fov, 5, dt); this.cam.updateProjectionMatrix(); }
    this.cam.updateMatrixWorld();
  }
  // how far the camera can go back along -d from p before something is in the way
  blocked(p, d, want) {
    const g = this.game, era = g.era;
    let best = want;
    // the ground (sampled along the line)
    for (let i = 1; i <= 12; i++) {
      const s = want * i / 12, x = p.x - d.x * s, y = p.y - d.y * s, z = p.z - d.z * s;
      if (era.solidAt ? era.solidAt(x, y - 0.25, z) : y < era.groundAt(x, z) + 0.25) { best = Math.min(best, s - want / 12 * 0.5); break; }
    }
    // trunks, stones, walls
    const list = era.cols.near(p.x - d.x * want * 0.5, p.z - d.z * want * 0.5, this._near || (this._near = []));
    for (const c of list) {
      if (c.kind !== 'cyl' || c.noCam) continue;
      if (c.rim) {                                   // (a grooved trunk: step along the line until it meets the bark)
        if (Math.hypot(p.x - c.x, p.z - c.z) > c.r + want + 0.3 || Math.max(p.y, p.y - d.y * want) < c.y0 || Math.min(p.y, p.y - d.y * want) > c.y1) continue;
        for (let i = 1, n = Math.ceil(want / 0.2); i <= n; i++) { const s = want * i / n, y = p.y - d.y * s; if (s >= best) break; if (y >= c.y0 && y <= c.y1 && era.cols.over(c, p.x - d.x * s, p.z - d.z * s, 0.22)) { best = Math.max(0.25, s - 0.15); break; } }
        continue;
      }
      let s = c.camR ? rayCircle(p.x, p.z, -d.x, -d.z, c.x, c.z, c.camR) : null;
      if (s === null) s = rayCircle(p.x, p.z, -d.x, -d.z, c.x, c.z, c.r + 0.2);
      if (s !== null && s < best) { const y = p.y - d.y * s; if (y > c.y0 && y < c.y1) best = s; }
    }
    // a hollow tower: the camera stays on Sprig's side of its wall (an open doorway lets it look through)
    for (const S of era.shells || []) {
      if (Math.abs(p.x - S.x) > S.r1 + 12 || Math.abs(p.z - S.z) > S.r1 + 12) continue;
      const n = Math.ceil(want / 0.18);
      for (let i = 1; i <= n; i++) {
        const s = want * i / n, x = p.x - d.x * s - S.x, z = p.z - d.z * s - S.z, y = p.y - d.y * s, r = Math.hypot(x, z);
        if (r < S.r0 || r > S.r1 || y > S.y1) continue;
        if (S.open && y < S.doorY) { let a = Math.atan2(z, x) - S.door; a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(a) * r < S.half) continue; }
        best = Math.min(best, s); break;
      }
    }
    // a boss fight behind walls (of light): the camera stays inside them
    const B = g.combat && g.combat.boss, A = B && B.awake && B.arena;
    if (A) { const s = rayExit(p.x, p.z, -d.x, -d.z, A.x, A.z, A.r); if (s !== null) best = Math.min(best, Math.max(0.8, s - 0.4)); }
    const fl = era.flora ? era.flora.collidersNear(p.x, p.z, this._fl || (this._fl = [])) : [];
    for (let q = 0; q < fl.length; q += 5) {
      if (fl[q + 2] < 0.5) continue;
      const s = rayCircle(p.x, p.z, -d.x, -d.z, fl[q], fl[q + 1], fl[q + 2] * 0.8 + 0.15);
      if (s !== null && s < best && p.y - d.y * s < fl[q + 3]) best = s;
    }
    return best;
  }
}
// where a ray from inside a circle leaves it (same units as rayCircle), or null when it starts outside
function rayExit(x, z, dx, dz, cx, cz, r) {
  const l = Math.hypot(dx, dz); if (l < 1e-5) return null;
  const ux = dx / l, uz = dz / l, ox = x - cx, oz = z - cz;
  const b = ox * ux + oz * uz, c = ox * ox + oz * oz - r * r;
  if (c > 0) return null;
  return (-b + Math.sqrt(Math.max(0, b * b - c))) / l;
}
// where a ray (from x,z going dx,dz, not normalised in y) first meets a circle, or null
function rayCircle(x, z, dx, dz, cx, cz, r) {
  const l = Math.hypot(dx, dz); if (l < 1e-5) return null;
  const ux = dx / l, uz = dz / l, ox = x - cx, oz = z - cz;
  const b = ox * ux + oz * uz, c = ox * ox + oz * oz - r * r;
  if (c < 0) return null;                    // already inside: ignore (it would trap the camera)
  const h = b * b - c; if (h < 0) return null;
  const s = -b - Math.sqrt(h); if (s < 0) return null;
  return s / l;
}
function noise(t) { return Math.sin(t) * 0.6 + Math.sin(t * 2.3 + 1.7) * 0.3 + Math.sin(t * 5.1 + 0.3) * 0.1; }
