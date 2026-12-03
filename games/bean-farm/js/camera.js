// The camera: high up and tilted down at the bean from the front, like a diorama (a narrow lens so it
// looks almost flat, as in the reference). It follows smoothly with a little lead in the walking
// direction, zooms with the wheel (closer = a bit lower, to see faces), can turn a little (right mouse
// drag), and frames the bean and the one you talk to during conversations.
import { THREE, clamp, lerp, damp, dampAngle } from './engine.js';

export class FarmCam {
  constructor(cam) {
    this.cam = cam; cam.fov = 30; cam.near = 1; cam.far = 260; cam.updateProjectionMatrix();
    this.yaw = 0; this.yawT = 0; this.dist = 23; this.distT = 23; this.lead = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.frameT = null; this.frameDist = 14; this.shakeK = 0; this.t = 0; this.has = false; this.punch = 0;
  }
  zoom(d) { this.distT = clamp(this.distT * Math.exp(d * 0.0012), 13, 46); }
  rotate(dx) { this.yawT = clamp(this.yawT - dx * 0.005, -0.75, 0.75); }
  reset() { this.yawT = 0; }
  frame(x, z, dist = 13) { this.frameT = new THREE.Vector3(x, 0, z); this.frameDist = dist; }
  unframe() { this.frameT = null; }
  shake(k) { this.shakeK = Math.max(this.shakeK, k); }
  // cutscenes: a movie shot { pos, look, fov } instead of the follow camera (pos/look may be moved every frame)
  shoot(s) { this.shot = s; }
  endShot() { this.shot = null; this.has = false; this.cam.fov = 30; this.cam.near = 1; this.cam.updateProjectionMatrix(); }
  pulse(k = 1) { this.punch = Math.max(this.punch, k); }
  // the ground direction the camera looks (for camera-relative walking)
  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  right() { return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }

  update(dt, pos, vel, instant = false) {
    this.t += dt;
    if (this.shot) {
      // keep the same sideways view on tall phone screens (so the bean is never cut off)
      const s = this.shot, asp = this.cam.aspect || 1.6, f0 = s.fov || 40;
      const fov = asp >= 1.6 ? f0 : Math.min(85, 2 * Math.atan(Math.tan(f0 * Math.PI / 360) * 1.6 / asp) * 180 / Math.PI);
      if (this.cam.fov !== fov || this.cam.near !== 0.12) { this.cam.fov = fov; this.cam.near = 0.12; this.cam.updateProjectionMatrix(); }
      this.cam.position.copy(s.pos); this.look.copy(s.look);
      this.addShake(dt); this.cam.lookAt(this.look); return;
    }
    instant = instant || !this.has; this.has = true;
    // lead: look a little ahead of where the bean walks
    const want = new THREE.Vector3(vel.x * 0.32, 0, vel.z * 0.26);
    if (instant) this.lead.copy(want); else this.lead.lerp(want, 1 - Math.exp(-dt * 2.2));
    const tgt = new THREE.Vector3(pos.x, pos.y + 0.7, pos.z).add(this.lead);
    const asp = this.cam.aspect || 1.6, am = asp < 1.25 ? Math.pow(Math.min(2.2, 1.25 / asp), 0.75) : 1;
    let dist = this.distT;
    if (this.frameT) { tgt.x = lerp(pos.x, this.frameT.x, 0.5); tgt.z = lerp(pos.z, this.frameT.z, 0.5); dist = Math.min(dist, this.frameDist); }
    dist *= am;
    this.punch = Math.max(0, this.punch - dt * 3);
    dist *= 1 - Math.sin(this.punch * Math.PI) * 0.04;
    if (instant) { this.look.copy(tgt); this.dist = dist; this.yaw = this.yawT; }
    else {
      const k = this.frameT ? 3 : 4.5;
      if (!this.hold) { this.look.x = damp(this.look.x, tgt.x, k, dt); this.look.z = damp(this.look.z, tgt.z, k, dt); this.look.y = damp(this.look.y, tgt.y, 3, dt); }   // hold: keep still while you drag a line of crops
      this.dist = damp(this.dist, dist, 3, dt); this.yaw = dampAngle(this.yaw, this.yawT, 5, dt);
    }
    // closer = a little lower so faces read better
    const pitch = lerp(0.72, 0.92, clamp((this.dist - 13) / 33, 0, 1));
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.cam.position.set(this.look.x + Math.sin(this.yaw) * cp * this.dist, this.look.y + sp * this.dist, this.look.z + Math.cos(this.yaw) * cp * this.dist);
    this.addShake(dt);
    this.cam.lookAt(this.look);
  }
  addShake(dt) { if (this.shakeK > 0) { this.shakeK = Math.max(0, this.shakeK - dt * 2.5); const a = this.shakeK * this.shakeK * (this.shot ? 0.12 : 0.35); this.cam.position.x += Math.sin(this.t * 41) * a; this.cam.position.y += Math.sin(this.t * 37 + 1) * a; } }
}
