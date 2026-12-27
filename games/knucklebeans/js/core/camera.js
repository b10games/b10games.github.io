// The camera behind the bean: follows softly, zooms, shakes, and plays little films when a boss arrives.
import * as THREE from 'three';
import { clamp, damp, dampAngle, smooth, Spring, lerp } from './util.js';
const V = () => new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
export class Cam {
  constructor(camera) { this.c = camera; this.yaw = 0; this.pitch = .36; this.zoom = 8.4; this.dist = 8.4; this.focus = V(); this.eye = V(); this.look = V(); this.trauma = 0; this.shakeOn = 1; this.fov = 60; this.punchS = new Spring(210, 17); this.extra = 0; this.extraTo = 0; this.t = 0; this.film = null; this.ground = null; this.first = true; this.tmp = V(); this.kick = V(); }
  /** strength 0..1 */
  shake(s, sec = .25) { this.trauma = Math.min(1, Math.max(this.trauma, s)); this.fall = Math.max(1.2, Math.min(6, 1 / Math.max(.1, sec))); }
  punch(p) { this.punchS.kick(p * 26); }
  bump(x, z, k) { this.kick.x += x * k; this.kick.z += z * k; }
  snap(p, yaw) { this.focus.copy(p); this.focus.y += 1.35; if (yaw !== undefined) this.yaw = yaw; this.first = true; }
  turn(dx, dy) { this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -.28, 1.25); }
  /** keys: [[seconds, { at: [x, y, z], look: [x, y, z], fov }], ...] seen from an object (x to its left, y up, z in front of it); ends by itself after `dur` */
  play(keys, dur, pos, yaw) { this.film = { keys: keys.map(k => [k[0], this.#world(k[1].at, pos, yaw), this.#world(k[1].look, pos, yaw), k[1].fov || 50, k[2]]), t: 0, dur, from: this.eye.clone(), fromL: this.look.clone() }; }
  #world(a, p, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); return new THREE.Vector3(p.x + a[0] * c + a[2] * s, p.y + a[1], p.z + a[2] * c - a[0] * s); }
  stopFilm() { this.film = null; }
  update(dt, target, vel, size = 1) {
    this.t += dt; const f = this.focus, k = this.first ? 1e3 : 1; this.first = false; const tx = target.x + (vel ? vel.x * .10 : 0), tz = target.z + (vel ? vel.z * .10 : 0), ty = target.y + 1.35 * size;
    f.x = damp(f.x, tx, 16 * k, dt); f.z = damp(f.z, tz, 16 * k, dt); f.y = damp(f.y, ty, (Math.abs(ty - f.y) > 1.4 ? 14 : 8) * k, dt);
    this.extra = damp(this.extra, this.extraTo, 1.6, dt); this.dist = damp(this.dist, this.zoom * (1 + this.extra) * (.7 + .3 * size), 7 * k, dt); this.kick.multiplyScalar(Math.exp(-9 * dt));
    const p = this.pitch, cp = Math.cos(p), e = this.eye, sx = Math.sin(this.yaw), sz = Math.cos(this.yaw); let d = this.dist * lerp(.62, 1, smooth((p + .28) / .5));
    for (let i = 0; i < 4; i++) { e.set(f.x - sx * cp * d, f.y + Math.sin(p) * d + .25, f.z - sz * cp * d); const g = this.ground ? this.ground(e.x, e.z) + .45 : -1e9; if (e.y >= g) break; if (i < 3) d *= .84; else e.y = g; }
    this.look.set(f.x + sx * 1.2, f.y + .15 + this.extra * 1.6, f.z + sz * 1.2); this.c.fov = this.fov + this.punchS.step(dt); let rollMore = 0;
    if (this.film) {
      const F = this.film; F.t += dt; const K = F.keys; let i = 0; while (i < K.length - 1 && F.t >= K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = b === a ? 1 : smooth((F.t - a[0]) / Math.max(.01, b[0] - a[0])), cut = b[4] === 'cut';
      const E = this.tmp.copy(a[1]).lerp(b[1], cut ? 0 : u), L = V().copy(a[2]).lerp(b[2], cut ? 0 : u), w = Math.min(smooth(F.t / .5), smooth((F.dur - F.t) / .7)); if (this.ground) E.y = Math.max(E.y, this.ground(E.x, E.z) + .4);
      e.lerp(E, w); this.look.lerp(L, w); this.c.fov = lerp(this.c.fov, a[3] + (b[3] - a[3]) * u, w); if (F.t >= F.dur) this.film = null;
    }
    this.trauma = Math.max(0, this.trauma - dt * (this.fall || 3)); const s = this.trauma * this.trauma * this.shakeOn, n = q => Math.sin(this.t * 47 + q * 13.7) * .6 + Math.sin(this.t * 83 + q * 5.1) * .4;
    this.c.position.set(e.x + n(1) * s * .5 + this.kick.x, e.y + n(2) * s * .5, e.z + n(3) * s * .5 + this.kick.z); this.c.up.copy(up); this.c.lookAt(this.look.x + n(4) * s * .3, this.look.y + n(5) * s * .3, this.look.z + n(6) * s * .3); this.c.rotateZ(n(7) * s * .035 + rollMore); this.c.updateProjectionMatrix(); this.c.updateMatrixWorld();
  }
}
