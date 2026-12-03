// The player's bean: camera-relative walking and running, jumping, bumping into things, and turning
// toward the camera when standing still so you always see its face.
import { THREE, clamp, damp, dampAngle, wrapAngle } from './engine.js';
import { Bean } from './bean.js';
import { FARM } from './world.js';

export class Player {
  constructor(scene, world, S) {
    this.world = world; this.S = S;
    this.bean = new Bean({ variety: S.look.variety, look: S.look, ring: true, scale: 1.2, solid: true });
    scene.add(this.bean.root);
    const sx = S.px ?? FARM.spawn.x, sz = S.pz ?? FARM.spawn.z;
    this.pos = new THREE.Vector3(sx, world.groundY(sx, sz), sz);
    this.vel = new THREE.Vector3(); this.vy = 0; this.grounded = true; this.landV = 0;
    this.aim = new THREE.Vector3(0, 0, 1); this.yaw = 0; this.idle = 0; this.lock = 0; this.runToggle = false; this.slow = 1;
    if (!world.walkable(sx, sz)) { this.pos.set(FARM.spawn.x, 0, FARM.spawn.z); }
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  teleport(x, z) { this.pos.set(x, this.world.groundY(x, z), z); this.vel.set(0, 0, 0); this.vy = 0; this.grounded = true; }
  faceTo(x, z) {
    const dx = x - this.pos.x, dz = z - this.pos.z; if (Math.hypot(dx, dz) < 0.05) return;
    this.yawT = Math.atan2(dx, dz); this.aim.set(dx, 0, dz).normalize(); this.idle = 0;
  }
  // click-to-walk: go to (x, z), stop within r metres, then call onArrive
  walkTo(x, z, r = 0.3, onArrive = null, fast = false) { this.goal = { x, z, r, onArrive, best: Infinity, stuck: 0, fast }; }
  cancelWalk() { this.goal = null; }
  jump() { if (this.grounded && this.lock <= 0) { this.vy = 7.4; this.grounded = false; return true; } return false; }

  update(dt, input, cam, blocked, st = {}) {
    const W = this.world;
    this.lock = Math.max(0, this.lock - dt);
    const m = blocked || this.lock > 0 || this.noInput ? { x: 0, y: 0 } : input.move();
    const f = cam.forward(), r = cam.right();
    let dx = f.x * m.y + r.x * m.x, dz = f.z * m.y + r.z * m.x, ml = Math.hypot(dx, dz);
    let auto = false;
    if (ml > 0.1) this.goal = null;            // keys / joystick always win
    else if (this.goal && !blocked && this.lock <= 0) {
      const g = this.goal, gx = g.x - this.pos.x, gz = g.z - this.pos.z, d = Math.hypot(gx, gz);
      if (d <= g.r) { this.goal = null; this.vel.multiplyScalar(0.3); if (g.onArrive) g.onArrive(); }
      else {
        dx = gx / d; dz = gz / d; ml = 1; auto = true;
        // give up when stuck behind something
        if (d < g.best - 0.05) { g.best = d; g.stuck = 0; } else if ((g.stuck += dt) > 1.2) { const cb = this.noInput ? g.onArrive : null; this.goal = null; ml = 0; dx = dz = 0; if (cb) cb(); }
      }
    }
    const running = !blocked && (input.down('ShiftLeft') || input.down('ShiftRight') || this.runToggle);
    const maxS = (auto ? (this.goal && this.goal.fast ? 10.5 : 7.4) : running ? 10 : 6.6) * this.slow;
    const tx = ml > 0.05 ? dx / Math.max(1, ml) * maxS : 0, tz = ml > 0.05 ? dz / Math.max(1, ml) * maxS : 0;
    const acc = ml > 0.05 ? 18 : 14, air = this.grounded ? 1 : 0.4;
    this.vel.x = damp(this.vel.x, tx, acc * air, dt); this.vel.z = damp(this.vel.z, tz, acc * air, dt);
    if (ml > 0.1) { this.aim.set(dx, 0, dz).normalize(); this.yawT = Math.atan2(dx, dz); this.idle = 0; }
    else this.idle += dt;
    // walk, sliding along anything in the way
    const p = this.pos, nx = p.x + this.vel.x * dt, nz = p.z + this.vel.z * dt;
    if (W.walkable(nx, nz)) { p.x = nx; p.z = nz; }
    else if (W.walkable(nx, p.z)) { p.x = nx; this.vel.z *= 0.5; }
    else if (W.walkable(p.x, nz)) { p.z = nz; this.vel.x *= 0.5; }
    else { this.vel.x *= 0.2; this.vel.z *= 0.2; }
    const ox = p.x, oz = p.z;
    W.collide(p, 0.42);
    if (!W.walkable(p.x, p.z)) { p.x = ox; p.z = oz; }
    // up and down
    const g = W.groundY(p.x, p.z);
    if (this.grounded) {
      if (p.y - g > 0.6) { this.grounded = false; this.vy = 0; }
      else p.y = damp(p.y, g, 25, dt);
    }
    if (!this.grounded) {
      this.vy -= 24 * dt; p.y += this.vy * dt;
      if (p.y <= g) { p.y = g; this.landV = this.vy; this.vy = 0; this.grounded = true; this.justLanded = true; }
    }
    // facing: the walking direction; when idle, slowly turn a bit toward the camera
    let want = this.yawT ?? 0;
    if (this.faceCam) { want = cam.yaw + 0.35; this.yawT = want; }   // the gear shop: show your bean's face
    if (this.idle > 1.4 && this.lock <= 0 && !this.bean.act && !this.noInput) {
      const camYaw = cam.yaw, d = wrapAngle(want - camYaw);
      want = camYaw + clamp(d, -0.55, 0.55);
    }
    this.yaw = dampAngle(this.yaw, want, this.idle > 1.4 ? 3 : 14, dt);
    this.bean.root.position.copy(p);
    this.bean.root.rotation.y = this.yaw;
    this.bean.update(dt, { speed: this.speed, grounded: this.grounded, vy: this.vy, landV: this.landV, night: st.night, cold: st.cold, sad: st.sad });
    this.landV = 0;
  }
}
