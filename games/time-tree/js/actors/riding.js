// Riding: Sprig on the back of a great creature. The first is Glimmerhorn, the stag of Whisperwood, once
// the Gloom has been driven out of him. Call him with H (he gallops in from out of sight, or trots over if
// he is close), climb on with E. W/A/S/D steer him towards where the camera looks: he turns like a big
// animal (wide at speed, on the spot when slow). Hold Shift to gallop (it spends his Spirit, the gold bar),
// Space leaps (long and high, over streams, logs and fences), left click is an Antler Sweep that throws
// creatures aside, and a gallop tramples anything in the way. E climbs off. He wades through shallows and
// swims across deep water, slowly.
// Glimmerhorn's ways: he is proud and gentle. Where he gallops, flowers open for a moment, even in the
// Gloom. He snorts gold dust when he stands, grazes if you leave him, and bugles when he leaps.
// A steed is a table of numbers (STEEDS) and a body that can walk, trot, gallop, leap and turn its head,
// so more can follow (the beetle, the owl, the dragon).
import { THREE, clamp, lerp, damp, dampAngle, wrapAngle, rand, TAU, merge, tint } from '../core/engine.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), _e = new THREE.Euler();

export const STEEDS = {
  glimmerhorn: {
    name: 'Glimmerhorn', title: 'Spirit of Whisperwood', color: '#ffe6a0',
    walk: 3.4, trot: 10.5, gallop: 21, accel: 4.2, brake: 5.5, turnSlow: 3.0, turnFast: 1.35,
    jump: 12.6, grav: 27, r: 1.05, chest: 1.4, rump: 1.3, step: 1.3, saddle: [0, 3.86, 0.05],
    spirit: 100, gallopCost: 10, leapCost: 14, regen: 18, swimDepth: 2.7, swim: 4.6, wadeK: 0.6, trample: 11.5,
    sweepCd: 1.0
  }
};

// a little glowing flower that opens where Glimmerhorn gallops (one shape, many copies)
function flowerGeo() {
  // a flower head on a short stem, the head tipped back a little so it shows above the grass from any side
  const head = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = new THREE.CircleGeometry(0.13, 7); c.scale(1, 1.45, 1); c.translate(0, 0.16, 0); c.rotateZ(a); head.push(tint(c.toNonIndexed(), '#fff1c8')); }
  const mid = new THREE.CircleGeometry(0.08, 8); mid.translate(0, 0, 0.01); head.push(tint(mid.toNonIndexed(), '#ffb93a'));
  const h = merge(head); h.rotateX(-Math.PI / 2 + 0.55); h.translate(0, 0.42, 0);
  const stem = new THREE.CylinderGeometry(0.018, 0.03, 0.44, 4, 1, true); stem.translate(0, 0.21, 0);
  return merge([h, tint(stem.toNonIndexed(), '#5fbf4a')]);
}

export class Riding {
  constructor(app) {
    this.app = app; this.steed = null; this.D = null; this.on = false;
    this.speed = 0; this.vy = 0; this.air = false; this.airT = 0; this.turnRate = 0; this.roll = 0; this.pitch = 0;
    this.spirit = 100; this.spiritWait = 0; this.winded = 0; this.sweepCd = 0; this.sweepT = -1; this.idleT = 0; this.grazeT = 0;
    this.calling = false; this.callT = 0; this.stuckT = 0; this.lastD = 0; this.hop = null; this.bloomT = 0; this.stepPh = 0; this.snortT = 3;
    this._c = []; this._f = [];
    // the flowers of the bloom trail
    const N = 56; this.flowers = new THREE.InstancedMesh(flowerGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.1, 1.9, 1.5), side: THREE.DoubleSide, transparent: true, depthWrite: false }), N);
    this.flowers.frustumCulled = false; this.flowers.count = N; this.fl = []; for (let i = 0; i < N; i++) { this.fl.push({ t: 99, x: 0, y: -999, z: 0, r: 0, s: 1 }); _m.makeScale(0, 0, 0); this.flowers.setMatrixAt(i, _m); }
    this.flI = 0; app.scene.add(this.flowers);
  }
  // ---------- who can be ridden ----------
  // the steed Sprig has (for now Glimmerhorn, once freed)
  get mount() { const b = this.app.boss; return b && b.freed && b.state === 'free' ? b : null; }
  get ready() { return !!this.mount; }
  busy() { const B = this.app.combat.boss; return !!(B && B.awake && B.state !== 'free'); }
  // close enough to climb on (beside him, not under his hooves)
  canMount() {
    const s = this.mount, P = this.app.player; if (!s || this.on || this.hop || this.busy()) return false;
    if (P.mode === 'ko' || P.mode === 'swim' || this.app.combat.act) return false;
    const dx = P.pos.x - s.pos.x, dz = P.pos.z - s.pos.z; return dx * dx + dz * dz < 4.2 * 4.2 && Math.abs(P.pos.y - s.pos.y) < 2.2 && !this.calling;
  }
  // ---------- calling him (H) ----------
  call() {
    const app = this.app, s = this.mount, P = app.player;
    if (!s || this.on) return;
    if (this.busy()) { app.hud.toast(`${s.name} can't come here while a guardian is awake`, '#c7a8ff'); return; }
    if (P.mode === 'ko') return;
    app.bus.emit('steedCall', { id: 'glimmerhorn' });
    P.cheerT = 0.6;
    const d = Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z);
    if (d > 90) {
      // too far to come on foot: he arrives from out of sight, galloping
      const at = this.arrivalSpot();
      if (at) { s.pos.copy(at); s.yaw = Math.atan2(P.pos.x - at.x, P.pos.z - at.z); this.speed = this.D ? this.D.gallop * 0.8 : 16; }
      else this.appear();
    }
    this.calling = true; this.callT = 0; this.stuckT = 0; this.lastD = 1e9; s.steer = true;
    this.setSteed(s);
  }
  setSteed(s) { this.steed = s; this.D = STEEDS.glimmerhorn; }
  // a spot ~60 m away, behind the camera, on dry ground, clear of trees and walls
  arrivalSpot() {
    const app = this.app, P = app.player, E = app.era, cam = app.cam, back = cam.yaw;   // camera yaw 0 looks -z: behind is +z
    for (let i = 0; i < 16; i++) {
      const a = back + (i % 2 ? 1 : -1) * Math.floor((i + 1) / 2) * 0.22, r = 62 - (i >> 2) * 8;
      const x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, gy = E.groundAt(x, z);
      if (E.waterAt(x, z) - gy > 0.4) continue;
      if (Math.abs(gy - P.pos.y) > 22) continue;
      if (this.blockedAt(x, z, gy)) continue;
      return new V(x, gy, z);
    }
    return null;
  }
  blockedAt(x, z, gy) {
    const E = this.app.era;
    for (const c of E.cols.near(x, z, this._c)) if (E.cols.push(c, x, z, 1.6, gy + 0.4, gy + 3.5)) return true;
    const F = E.flora.collidersNear(x, z, this._f);
    for (let q = 0; q < F.length; q += 5) if (F[q + 3] > gy + 0.4 && Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 1.6) return true;
    return false;
  }
  // nowhere to come from (or stuck): he steps out of a swirl of gold beside Sprig
  appear() {
    const app = this.app, P = app.player, s = this.steed || this.mount, E = app.era;
    let best = null;
    for (let i = 0; i < 12; i++) {
      const a = P.yaw + Math.PI * 0.5 + i / 12 * TAU, r = 9, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, gy = E.groundAt(x, z);
      if (E.waterAt(x, z) - gy > 0.4 || this.blockedAt(x, z, gy)) continue;
      best = new V(x, gy, z); break;
    }
    if (!best) best = new V(P.pos.x + 6, E.groundAt(P.pos.x + 6, P.pos.z), P.pos.z);
    s.pos.copy(best); s.yaw = Math.atan2(P.pos.x - best.x, P.pos.z - best.z); this.speed = 0;
    app.fx.burst('gold', best.x, best.y + 2.4, best.z, 40, 4, { up: 1 }); app.fx.ring('magic', best.x, best.y + 0.3, best.z, 1, 22, 5, { vy: 0.6, col: [3, 2.6, 1.2] });
    app.bus.emit('steedAppear');
  }
  // ---------- climbing on and off ----------
  mountUp() {
    const app = this.app, P = app.player, s = this.mount; if (!s) return;
    this.setSteed(s); this.calling = false; s.steer = true; s.rider = P;
    this.on = true; P.ride = this; P.mounted = true; P.forceMode = 'ride'; P.vel.set(0, 0, 0); P.mode = 'ground';
    if (app.combat.act) app.combat.end();
    this.speed = 0; this.vy = 0; this.air = false; this.idleT = 0; this.grazeT = 0; this.sweepT = -1;
    this.hop = { t: 0, dur: 0.42, from: P.pos.clone() };
    P.rig.flip = 1; P.rig.kick(0.3);
    app.bus.emit('mount', { id: 'glimmerhorn' });
    app.fx.burst('gold', P.pos.x, P.pos.y + 1, P.pos.z, 14, 2.5, { up: 1 });
    if (!app.prog.flags.rodeOnce) { app.prog.flags.rodeOnce = 1; app.hud.toast(`<b>Shift</b> gallop · <b>Space</b> leap · <b>LMB</b> Antler Sweep · <b>E</b> climb down`, STEEDS.glimmerhorn.color); }
  }
  // climb down on his left side (or the right, or behind) and land on the ground
  dismount(quiet) {
    const app = this.app, P = app.player, s = this.steed; if (!this.on) return;
    this.on = false; P.ride = null; P.mounted = false; P.forceMode = null; this.hop = null;
    if (s) { s.rider = null; s.steer = false; s.pitch = 0; s.roll = 0; Object.assign(s.stag.a, { speed: 0, gallop: 0, tuck: 0, neckYaw: 0, rear: 0 }); }
    const E = app.era, yaw = s ? s.yaw : P.yaw;
    const sides = [[-Math.cos(yaw), Math.sin(yaw)], [Math.cos(yaw), -Math.sin(yaw)], [-Math.sin(yaw), -Math.cos(yaw)]];
    let dir = sides[0];
    for (const d of sides) { const x = P.pos.x + d[0] * 2.6, z = P.pos.z + d[1] * 2.6, gy = E.groundAt(x, z); if (E.waterAt(x, z) - gy < 1 && !this.blockedAt(x, z, gy)) { dir = d; break; } }
    P.vel.set(dir[0] * 10 + (s ? Math.sin(yaw) * this.speed * 0.5 : 0), 6.2, dir[1] * 10 + (s ? Math.cos(yaw) * this.speed * 0.5 : 0));
    P.ground = false; P.mode = 'air'; P.jumps = 1; P.airT = 0;
    P.rig.root.rotation.x = 0; P.rig.root.rotation.z = 0; P.tiltX = 0; P.tiltZ = 0;
    this.speed = 0; this.vy = 0; this.air = false;
    if (!quiet) app.bus.emit('dismount');
  }
  // knocked off (Sprig was knocked out on his back)
  thrown() { if (this.on) { this.dismount(true); const P = this.app.player; P.vel.set(0, 0, 0); P.pos.y = this.app.era.groundAt(P.pos.x, P.pos.z) + 0.2; } }
  // ---------- every frame (from the main loop): coming when called, the flowers, his Spirit ----------
  update(dt) {
    const app = this.app, s = this.mount;
    this.sweepCd = Math.max(0, this.sweepCd - dt); this.winded = Math.max(0, this.winded - dt); this.spiritWait = Math.max(0, this.spiritWait - dt);
    if (this.spiritWait <= 0 && this.D) this.spirit = Math.min(this.D.spirit, this.spirit + this.D.regen * dt);
    if (!s) { if (this.on) this.dismount(true); this.calling = false; }
    else {
      // the first time: tell Sprig how to call him
      if (!app.prog.flags.steedTold && app.state === 'play') { app.prog.flags.steedTold = 1; app.prog.flags.glimbond = 1; app.hud.questBanner('NEW STEED', 'Glimmerhorn', 'Press H to call him · E to climb on his back'); }
      if (this.on && this.busy()) this.dismount();
      if (this.calling && !this.on) this.come(dt);
    }
    this.updateFlowers(dt);
  }
  // galloping in to Sprig's side
  come(dt) {
    const app = this.app, s = this.steed, P = app.player, D = this.D;
    this.callT += dt;
    // stop beside Sprig, facing the way Sprig faces
    const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const tx = P.pos.x + rx * 3.2, tz = P.pos.z + rz * 3.2;
    const dx = tx - s.pos.x, dz = tz - s.pos.z, d = Math.hypot(dx, dz);
    const near = Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z);
    let want = d > 26 ? D.gallop : d > 9 ? D.trot : d > 1.2 ? D.walk * 1.4 : 0;
    let yaw = d > 1.2 ? Math.atan2(dx, dz) : P.yaw;
    if (d < 1.2 || (near < 4 && d < 3)) { want = 0; yaw = P.yaw; }
    this.move(dt, yaw, want, false);
    // arrived
    if (want === 0 && this.speed < 0.6) {
      if (this.calling) { this.calling = false; s.steer = false; app.bus.emit('steedArrive', { id: 'glimmerhorn' }); s.stag.a.neckPitch = -0.35; s.stag.a.headPitch = -0.2; setTimeout(() => { if (!this.on) { s.stag.a.neckPitch = 0.1; s.stag.a.headPitch = 0; } }, 700); this.snort(); }
    }
    // stuck behind something: he finds another way (out of a swirl of gold)
    if (d < this.lastD - 0.8) { this.lastD = d; this.stuckT = 0; } else this.stuckT += dt;
    if ((this.stuckT > 2.2 && d > 6) || this.callT > 16) { this.appear(); this.lastD = 1e9; this.stuckT = 0; this.callT = 0; }
  }
  // ---------- riding (from the hero's update while on his back) ----------
  drive(dt, ctl, wish, wl) {
    const app = this.app, P = app.player, I = app.input, s = this.steed, D = this.D;
    if (!s) { this.dismount(true); return; }
    // climbing on: a little flip up onto his back
    let want = 0, yaw = null, jump = false;
    if (this.hop) {
      this.hop.t += dt;
      if (this.hop.t >= this.hop.dur) this.hop = null;
    } else if (ctl) {
      if (wl > 0.1) {
        yaw = Math.atan2(wish.x, wish.z);
        const gallop = I.held('ShiftLeft') && this.winded <= 0 && this.spirit > 0 && !this.swimming;
        want = (gallop ? D.gallop : I.held('AltLeft') ? D.walk : D.trot) * Math.min(1, wl);
        if (gallop) { this.spirit = Math.max(0, this.spirit - D.gallopCost * (app.player.rideK || 1) * dt); this.spiritWait = 0.8; if (this.spirit <= 0) { this.winded = 1.6; app.bus.emit('steedWinded'); } }
        this.galloping = gallop;
      } else this.galloping = false;
      if (I.pressed('Space')) jump = true;
      if (I.mhit[0] && this.sweepCd <= 0 && !this.air && !this.swimming) this.sweep();
    }
    this.move(dt, yaw, want, jump);
    // the antler sweep and trampling
    if (this.sweepT >= 0) this.updateSweep(dt);
    if (this.speed > D.trample && !this.air) this.trample();
    // idle: snorting gold dust, grazing if he stands for a while
    if (this.speed < 0.3 && !this.air) { this.idleT += dt; this.snortT -= dt; if (this.snortT <= 0) { this.snortT = 4 + Math.random() * 4; this.snort(); } } else { this.idleT = 0; this.grazeT = 0; }
    // the rider sits on his back
    this.seat(dt);
  }
  // ---------- moving a steed (the rider's keys, or his own way to Sprig) ----------
  move(dt, wantYaw, want, jump) {
    const app = this.app, s = this.steed, D = this.D, E = app.era;
    const A = s.stag.a;
    // turning: quick when slow, wide at a gallop; a hard turn slows him down
    const sp = this.speed, turn = lerp(D.turnSlow, D.turnFast, clamp(sp / D.gallop, 0, 1)) * (this.air ? 0.35 : 1);
    let tr = 0;
    if (wantYaw !== null) {
      const diff = wrapAngle(wantYaw - s.yaw), stepA = clamp(diff, -turn * dt, turn * dt);
      s.yaw = wrapAngle(s.yaw + stepA); tr = stepA / Math.max(dt, 1e-4);
      const ad = Math.abs(diff); want *= ad > 1.9 ? 0.25 : lerp(1, 0.55, ad / 1.9);
    }
    this.turnRate = damp(this.turnRate, tr, 8, dt);
    // water: wading slows him, deep water and he swims
    const gyc = E.groundAt(s.pos.x, s.pos.z), water = E.waterAt(s.pos.x, s.pos.z), depth = water - gyc;
    this.swimming = depth > D.swimDepth; const wading = depth > 0.6 && !this.swimming;
    if (this.swimming) want = Math.min(want, D.swim); else if (wading) want *= D.wadeK;
    // speed
    if (!this.air) this.speed = damp(this.speed, want, want > this.speed ? D.accel : D.brake, dt);
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    // a leap
    if (jump && !this.air && !this.swimming) {
      const big = this.spirit >= D.leapCost; if (big) { this.spirit -= D.leapCost; this.spiritWait = 0.8; }
      this.vy = big ? D.jump + clamp(this.speed / D.gallop, 0, 1) * 1.6 : 7; this.air = true; this.airT = 0; this.speed = Math.max(this.speed, big ? 6 : 3);
      app.fx.ring('gold', s.pos.x, s.pos.y + 0.2, s.pos.z, 1.2, 18, 6, { vy: 0.4 }); app.fx.burst('dust', s.pos.x, s.pos.y + 0.2, s.pos.z, 10, 3, { up: 0.3 });
      app.bus.emit('steedLeap', { big }); app.cam.shake(0.08);
    }
    // forward, sliding along trunks and walls instead of through them
    const ox = s.pos.x, oz = s.pos.z;
    let nx = ox + fx * this.speed * dt, nz = oz + fz * this.speed * dt;
    // too steep to climb ahead: he won't go up a cliff
    if (!this.air) {
      const ah = E.groundAt(nx + fx * 1.6, nz + fz * 1.6), here = E.groundAt(ox, oz);
      if (ah - here > 1.8 && this.speed > 0) { nx = ox; nz = oz; this.speed = Math.min(this.speed, 2.5); }
    }
    s.pos.x = nx; s.pos.z = nz;
    this.pushOut(s, fx, fz);
    const LIM = E.T.HALF + 120; s.pos.x = clamp(s.pos.x, -LIM, LIM); s.pos.z = clamp(s.pos.z, -LIM, LIM);
    // up and down
    const gy = this.groundAt(s.pos.x, s.pos.z, s.pos.y);
    if (this.air) {
      this.vy -= D.grav * dt * (this.vy < 0 ? 1.15 : 1); s.pos.y += this.vy * dt; this.airT += dt;
      const wl = E.waterAt(s.pos.x, s.pos.z) - 2.3;
      if (s.pos.y <= Math.max(gy, wl) && this.vy < 0) {
        const hard = clamp(-this.vy / 18, 0, 1);
        s.pos.y = Math.max(gy, wl); this.air = false; this.vy = 0;
        if (this.airT > 0.35) {
          app.fx.ring(E.waterAt(s.pos.x, s.pos.z) - gy > 0.4 ? 'splash' : 'dust', s.pos.x, Math.max(gy, E.waterAt(s.pos.x, s.pos.z)) + 0.15, s.pos.z, 1.4, 16 + Math.round(hard * 10), 4 + hard * 4, { vy: 0.8 });
          app.cam.shake(0.12 + hard * 0.25); app.bus.emit('steedLand', { hard });
          if (this.on) app.player.rig.kick(-0.3 - hard * 0.3);
        }
      }
    } else if (this.swimming) {
      s.pos.y = damp(s.pos.y, water - 2.3, 4, dt);
      this.splashT = (this.splashT || 0) - dt;
      if (this.splashT <= 0) { this.splashT = 0.16; app.fx.ring('splash', s.pos.x + fx * 1.4, water + 0.05, s.pos.z + fz * 1.4, 1.2, 6, 1.2, { vy: 1.2 }); }
    } else {
      // walking off a ledge: a little fall
      if (gy < s.pos.y - 1.2) { this.air = true; this.vy = 0; this.airT = 0; }
      else s.pos.y = gy > s.pos.y ? damp(s.pos.y, gy, 18, dt) : damp(s.pos.y, gy, 14, dt);
      if (wading) { this.splashT = (this.splashT || 0) - dt * clamp(this.speed / 4, 0.2, 2); if (this.splashT <= 0) { this.splashT = 0.12; const w = E.waterAt(s.pos.x, s.pos.z); app.fx.burst('splash', s.pos.x + fx * 1.4 + rand(-0.6, 0.6), w + 0.05, s.pos.z + fz * 1.4 + rand(-0.6, 0.6), 3, 2.5, { up: 1.4 }); } }
    }
    // lean into turns, tilt with the slope
    const hf = E.groundAt(s.pos.x + fx * 1.8, s.pos.z + fz * 1.8), hb = E.groundAt(s.pos.x - fx * 1.8, s.pos.z - fz * 1.8);
    const wantPitch = this.air ? clamp(-this.vy * 0.025, -0.3, 0.3) : this.swimming ? -0.08 : clamp(-Math.atan2(hf - hb, 3.6) * 0.8, -0.4, 0.4);
    this.pitch = damp(this.pitch, wantPitch, 6, dt);
    this.roll = damp(this.roll, clamp(-this.turnRate * this.speed * 0.012, -0.2, 0.2), 5, dt);
    s.pitch = this.pitch; s.roll = this.roll;
    // his legs and neck
    const gal = this.speed > (D.trot + D.gallop) / 2 ? 1 : 0;
    A.speed = this.air ? 0 : this.swimming ? this.speed * 0.6 : this.speed; A.gallop = gal; A.tuck = this.air ? 1 : 0;
    A.rear = this.air ? clamp(this.vy * 0.025, -0.15, 0.28) : 0;
    A.neckYaw = clamp(this.turnRate * 0.22, -0.45, 0.45);
    if (this.sweepT < 0) {
      const graze = this.on && this.idleT > 7 && ((this.idleT - 7) % 9) < 3.5;
      A.neckPitch = graze ? 0.95 : this.air ? -0.15 : lerp(0.05, 0.32, clamp(this.speed / D.gallop, 0, 1)) - (this.swimming ? 0.25 : 0);
      A.headPitch = graze ? 0.45 : this.speed > 14 ? 0.12 : 0;
    }
    // the bloom trail and hoof beats
    if (!this.air && !this.swimming && this.speed > 1.5) {
      this.stepPh += dt * this.speed / (gal ? 6.2 : 3.4) * 2;
      if (this.stepPh > 1) { this.stepPh -= 1; app.bus.emit('steedStep', { gallop: gal, speed: this.speed }); if (gal && this.speed > 15) { app.fx.burst('dust', s.pos.x - fx * 1.6, s.pos.y + 0.15, s.pos.z - fz * 1.6, 3, 1.4, { up: 0.3 }); } }
      if (this.speed > 13) {
        this.bloomT -= dt;
        if (this.bloomT <= 0) {
          this.bloomT = 0.045;
          const side = (Math.random() < 0.5 ? -1 : 1) * rand(0.4, 1.3), back = rand(1.2, 2.6);
          const x = s.pos.x - fx * back + Math.cos(s.yaw) * side, z = s.pos.z - fz * back - Math.sin(s.yaw) * side;
          this.bloom(x, z);
          if (Math.random() < 0.4) app.fx.one('petal', x, E.groundAt(x, z) + 0.4, z, rand(-0.5, 0.5), 1.2, rand(-0.5, 0.5));
        }
      }
    }
  }
  // the ground under him: the land, rocks and steps a big animal can climb, bridges
  groundAt(x, z, y) { return this.app.player.groundHeight(x, z, y + this.D.step); }
  // push his chest and his rump out of trunks, stones and walls
  pushOut(s, fx, fz) {
    const E = this.app.era, D = this.D, y0 = s.pos.y + 0.6, y1 = s.pos.y + 3.6;
    for (let it = 0; it < 2; it++) for (const off of [D.chest, -D.rump]) {
      const px = s.pos.x + fx * off, pz = s.pos.z + fz * off;
      for (const c of E.cols.near(px, pz, this._c)) { const d = E.cols.push(c, px, pz, D.r, y0, y1); if (d) { s.pos.x += d[0]; s.pos.z += d[1]; this.bumped(d, fx, fz); } }
      const F = E.flora.collidersNear(px, pz, this._f);
      for (let q = 0; q < F.length; q += 5) {
        if (F[q + 3] < y0) continue;
        const dx = px - F[q], dz = pz - F[q + 1], d = Math.hypot(dx, dz), m = F[q + 2] + D.r;
        if (d < m && d > 1e-4) { const k = (m - d) / d; s.pos.x += dx * k; s.pos.z += dz * k; this.bumped([dx * k, dz * k], fx, fz); }
      }
    }
  }
  // running into something head on takes the speed away
  bumped(d, fx, fz) { const l = Math.hypot(d[0], d[1]); if (l < 1e-5) return; const head = -(d[0] * fx + d[1] * fz) / l; if (head > 0.5) this.speed *= 1 - clamp(head, 0, 1) * 0.6; }
  // ---------- the rider ----------
  seat(dt) {
    const app = this.app, P = app.player, s = this.steed, S = s.stag;
    // pose him now (so Sprig sits exactly on his back this frame)
    s.poseModel(dt); s.posed = true;
    const D = this.D, seat = S.body.localToWorld(_a.set(D.saddle[0], D.saddle[1], D.saddle[2]));
    if (this.hop) {
      const k = clamp(this.hop.t / this.hop.dur, 0, 1), e = k * k * (3 - 2 * k);
      P.pos.lerpVectors(this.hop.from, seat, e); P.pos.y += Math.sin(k * Math.PI) * 1.6;
    } else P.pos.copy(seat);
    P.yaw = s.yaw; P.vel.set(Math.sin(s.yaw) * this.speed, this.air ? this.vy : 0, Math.cos(s.yaw) * this.speed);
    P.ground = !this.air; P.sprinting = this.speed > 14; P.turnRate = this.turnRate; P.airT = 0;
    P.tiltX = this.pitch * 0.8 + (this.hop ? 0 : 0); P.tiltZ = this.roll * 0.7;
    // how Sprig sits: leaning in at a gallop, bouncing with his stride
    const gal = clamp(this.speed / D.gallop, 0, 1);
    P.rideAnim = { gallop: gal, air: this.air ? 1 : 0, sweep: this.sweepT >= 0 ? 1 : 0, swim: this.swimming ? 1 : 0 };
    P.finish(dt, 0);
  }
  // ---------- his moves ----------
  sweep() {
    const app = this.app; this.sweepT = 0; this.swept = false; this.sweepCd = this.D.sweepCd;
    app.bus.emit('antlerSweepWind');
  }
  updateSweep(dt) {
    const app = this.app, s = this.steed, A = s.stag.a;
    this.sweepT += dt; const t = this.sweepT;
    // head down, antlers swing from one side to the other
    A.snap = { neckYaw: 22, neckPitch: 16, headPitch: 16 };
    A.neckPitch = 0.55; A.headPitch = 0.35; A.neckYaw = t < 0.16 ? -0.75 : t < 0.42 ? lerp(-0.75, 0.85, (t - 0.16) / 0.26) : 0.85;
    if (t > 0.24 && !this.swept) {
      this.swept = true;
      const h = s.stag.headWorld(_b), fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
      let n = 0;
      for (const e of app.combat.enemies) {
        if (!e.alive || e.state === 'dying') continue;
        const dx = e.pos.x - s.pos.x, dz = e.pos.z - s.pos.z, d = Math.hypot(dx, dz);
        if (d > 6.2 + (e.r || 0.6) || Math.abs(e.pos.y - s.pos.y) > 3.5) continue;
        if ((dx * fx + dz * fz) / (d || 1) < -0.2) continue;
        this.hitFoe(e, 52, dx / (d || 1), dz / (d || 1), { knock: 15, launch: 7, stagger: 1, big: true }); n++;
      }
      app.fx.ring('gold', h.x, h.y - 0.6, h.z, 1.5, 20, 9, { vy: 0.3 }); app.fx.burst('leaf', h.x, h.y, h.z, 10, 6, { up: 0.5 });
      app.cam.shake(n ? 0.3 : 0.12); app.bus.emit('antlerSweep', { hits: n });
    }
    if (t > 0.62) { this.sweepT = -1; A.snap = null; A.neckYaw = 0; }
  }
  // a gallop runs creatures over
  trample() {
    const app = this.app, s = this.steed, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), cx = s.pos.x + fx * 1.8, cz = s.pos.z + fz * 1.8;
    for (const e of app.combat.enemies) {
      if (!e.alive || e.state === 'dying' || (e._trampled && app.t - e._trampled < 0.8)) continue;
      const dx = e.pos.x - cx, dz = e.pos.z - cz, d = Math.hypot(dx, dz);
      if (d > 1.7 + (e.r || 0.6) || Math.abs(e.pos.y - s.pos.y) > 3) continue;
      e._trampled = app.t;
      const side = Math.sign(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) || 1, kx = fx * 0.7 + Math.cos(s.yaw) * side * 0.7, kz = fz * 0.7 - Math.sin(s.yaw) * side * 0.7;
      this.hitFoe(e, Math.round(16 + this.speed * 1.5), kx, kz, { knock: 13, launch: 8, stagger: 1 });
      app.bus.emit('trample');
    }
  }
  hitFoe(e, dmg, dx, dz, o) {
    const app = this.app, C = app.combat, dir = _c.set(dx, 0, dz).normalize();
    dmg = Math.max(1, Math.round(dmg * rand(0.92, 1.08)));
    if (!e.hit(dmg, dir, { knock: o.knock, launch: o.launch, stagger: o.stagger })) return;
    const top = e.top || 2, hx = e.pos.x, hy = e.pos.y + top * 0.5, hz = e.pos.z;
    C.hitstop = Math.max(C.hitstop, 0.06); app.cam.shake(0.12);
    app.fx.burst('spark', hx, hy, hz, 12, 6, { col: [3.2, 2.6, 1.2] }); app.fx.burst('gold', hx, hy, hz, 6, 3, { up: 0.6 });
    if (C.num) C.num(_b.set(hx, hy + 0.5, hz), String(dmg), o.big ? 'big' : '');
    app.bus.emit('hit', { dmg, big: !!o.big, kind: e.kind, steed: true });
  }
  snort() {
    const s = this.steed || this.mount; if (!s) return;
    const h = s.stag.headWorld(_b), fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    for (let i = 0; i < 6; i++) this.app.fx.one('gold', h.x + fx * 0.5, h.y - 0.2, h.z + fz * 0.5, fx * rand(0.6, 1.4) + rand(-0.3, 0.3), rand(-0.1, 0.4), fz * rand(0.6, 1.4) + rand(-0.3, 0.3), { life: 1.1, scale: 0.7 });
    this.app.bus.emit('steedSnort');
  }
  // ---------- the bloom trail ----------
  bloom(x, z) {
    const f = this.fl[this.flI]; this.flI = (this.flI + 1) % this.fl.length;
    f.t = 0; f.x = x; f.z = z; f.y = this.app.era.groundAt(x, z); f.r = Math.random() * TAU; f.s = rand(1.5, 2.4);
    if (this.app.era.waterAt(x, z) > f.y + 0.05) f.t = 99;
  }
  updateFlowers(dt) {
    let any = false;
    for (let i = 0; i < this.fl.length; i++) {
      const f = this.fl[i]; if (f.t > 3.2) { if (f.t < 90) { f.t = 99; _m.makeScale(0, 0, 0); this.flowers.setMatrixAt(i, _m); any = true; } continue; }
      f.t += dt; const t = f.t, k = t < 0.25 ? t / 0.25 : t > 2.6 ? Math.max(0, 1 - (t - 2.6) / 0.6) : 1, sc = f.s * (0.2 + 0.8 * k) * (1 + Math.sin(t * 6) * 0.04 * k);
      _q.setFromEuler(_e.set(0, f.r + t * 0.3, 0)); _m.compose(_a.set(f.x, f.y + 0.02, f.z), _q, _s.set(sc, sc, sc)); this.flowers.setMatrixAt(i, _m); any = true;
    }
    if (any) this.flowers.instanceMatrix.needsUpdate = true;
  }
}
