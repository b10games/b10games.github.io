// Sprig, moved by you: running (and sprinting), jumping and a second jump with a flip, gliding on a big
// leaf, a quick dash you can't be hit during, swimming, standing on rocks, roots and fungus shelves, and
// bumping softly off trunks and walls. Stamina pays for sprinting, dashing and gliding.
import { WristRibbon } from './ribbonwear.js';
import { THREE, clamp, lerp, damp, dampAngle, wrapAngle, TAU } from '../core/engine.js';
import { BeanRig } from './bean.js';
import { WEAPONS } from './weapons.js';
import { Wield } from './wield.js';
import { airBubble, bubble } from '../world/underwater.js';

const V = THREE.Vector3;
const RUN = 6.6, SPRINT = 10.2, WALK = 2.6, GRAV = 28, JUMP = 10.4, JUMP2 = 9.2, GLIDE_FALL = 2.4, GLIDE_SPEED = 9.5, SWIM = 3.6, SWIM_FAST = 5.6, DIVE = 4.6, DIVE_FAST = 7.6, DIVE_SLOW = 2.1;
const R = 0.36, HGT = 1.15;

export class Player {
  constructor(game) {
    this.g = game;
    this.pos = new V(); this.vel = new V(); this.yaw = 0; this.ground = true; this.groundY = 0; this.mode = 'ground';
    this.maxHp = 100; this.hp = 100; this.maxSt = 100; this.st = 100; this.stWait = 0; this.tired = 0;
    this.coyote = 0; this.jumpBuf = 0; this.jumps = 0; this.dashT = 0; this.dashCd = 0; this.iframes = 0; this.airDash = true;
    this.inCombat = false; this.combatT = 0; this.sprinting = false; this.mounted = false; this.lock = 0; this.airT = 0;
    this.rig = new BeanRig({ hero: true, fine: true }).addTo(game.scene); this.rig.root.rotation.order = 'YXZ';
    // the weapon in hand (or on the back), and how it is held
    this.wield = new Wield(this.rig, game.scene); this.weaponId = 'sproutblade'; this.wield.set(this.weaponId, WEAPONS[this.weaponId].color); this.wield.put('back'); this.weaponIn = 'back'; this.drawWant = 0;
    this.sinceDash = 9; this.armGuard = 1; this.armRun = 1;
    this._c = []; this._f = []; this.stepT = 0; this.lastGround = 0; this.splashT = 0;
    this.pose = null; this.action = null;          // set by the combat system
    this.band = new WristRibbon(this.rig);         // Orin's half of the ribbon (from the day he ties it there)
  }
  // (the age being played: it changes when Sprig travels through time)
  get era() { return this.g.era; }
  get weapon() { return this.wield.main; }
  // take another weapon in hand (quiet: when a game is loaded, without drawing it)
  setWeapon(id, quiet) {
    if (!WEAPONS[id]) id = 'sproutblade'; const g = this.g, p = this.pos; this.weaponId = id; this.wield.set(id, WEAPONS[id].color); if (g.combat) g.combat.refresh();
    if (quiet) return;
    this.wield.flourish(0.36); this.combatT = Math.max(this.combatT, 2.6); this.inCombat = true; this.rig.kick(0.12);
    const c = new THREE.Color(WEAPONS[id].color).multiplyScalar(2.4); g.fx && g.fx.burst('magic', p.x - Math.cos(this.yaw) * 0.45, p.y + 0.75, p.z + Math.sin(this.yaw) * 0.45, 16, 2.2, { col: [c.r, c.g, c.b], scale: 0.8 });
  }
  place(x, z, yaw = 0, y) {
    if (this.ride) this.ride.dismount(true);
    const gy = y ?? this.groundHeight(x, z, 999);
    this.pos.set(x, gy, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.ground = true; this.mode = 'ground'; this.below = this.diving = false;
    this.rig.root.position.copy(this.pos); this.rig.root.rotation.set(0, yaw, 0); this.tiltX = this.tiltZ = 0;
    if (gy > (this.era.killY ?? -1e8)) this.safe = { x, z, yaw, y: gy };
  }
  // the height of what one can stand on at (x, z), for somebody who was about y high (inside a temple: its floor, not its
  // roof), or null: there is only open sky
  footing(x, z, y = 900) { for (const top of [y + 1, 999]) { const h = this.groundHeight(x, z, top); if (h > (this.era.killY ?? -1e8)) return h; } return null; }
  // the highest thing to stand on under (x, z) that is not above 'top' (the ground, rock tops, shelves, roofs)
  groundHeight(x, z, top) {
    // (an age of floating islands only counts ground under the feet, not an island overhead)
    let h = this.era.floorAt ? this.era.floorAt(x, z, top) : this.era.groundAt(x, z);
    const L = this.era.cols.near(x, z, this._c);
    for (const c of L) { const y = c.sx === undefined ? c.y1 : this.era.cols.topAt(c, x, z); if (y > h && y <= top && this.era.cols.over(c, x, z, R * 0.4) && !c.noStand) h = y; }
    const F = this.era.flora.collidersNear(x, z, this._f);
    for (let q = 0; q < F.length; q += 5) if (F[q + 4] && F[q + 3] > h && F[q + 3] <= top && Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] * 0.85) h = F[q + 3];
    return h;
  }
  // bump out of trunks, stones and walls (only the parts at the hero's height); o: where he was before this step
  pushOut(o) {
    const p = this.pos, y0 = p.y + 0.25, y1 = p.y + HGT;
    for (let it = 0; it < 2; it++) {
      const L = this.era.cols.near(p.x, p.z, this._c);
      for (const c of L) { const d = this.era.cols.push(c, p.x, p.z, R, c.bridge ? p.y + 0.5 : y0, y1); if (d) { p.x += d[0]; p.z += d[1]; this.slide(d); } }
      const F = this.era.flora.collidersNear(p.x, p.z, this._f);
      for (let q = 0; q < F.length; q += 5) {
        if (F[q + 3] < y0) continue;
        const dx = p.x - F[q], dz = p.z - F[q + 1], d = Math.hypot(dx, dz), m = F[q + 2] * (F[q + 4] ? 0.85 : 1) + R;
        if (d < m && d > 1e-4) { const k = (m - d) / d; p.x += dx * k; p.z += dz * k; this.slide([dx * k, dz * k]); }
      }
    }
    // the rock of a floating island (from the side or from below)
    if (this.era.pushSolid) this.era.pushSolid(p, HGT, this.vel, o);
  }
  // lose the speed going into a wall (keep the speed along it)
  slide(d) {
    const l = Math.hypot(d[0], d[1]); if (l < 1e-6) return;
    const nx = d[0] / l, nz = d[1] / l, vn = this.vel.x * nx + this.vel.z * nz;
    if (vn < 0) { this.vel.x -= vn * nx; this.vel.z -= vn * nz; }
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  useSt(n) { if (this.tired > 0 || this.st <= 0) return false; this.st = Math.max(0, this.st - n); this.stWait = 0.9; if (this.st <= 0) this.tired = 1.4; return true; }
  hurt(dmg, from, knock = 6) {
    if (this.mode === 'dash' && this.iframes > 0 && this.g.combat) { this.g.combat.timeSlip(from); return false; }
    if (this.iframes > 0 || this.mode === 'ko' || this.g.god) return false;
    if (this.ride && this.ride.guard) dmg = Math.max(1, Math.round(dmg * this.ride.guard));      // (behind Burdock's shell)
    if (this.armorK || this.armGuard !== 1) dmg = Math.max(1, Math.round(dmg * (this.armorK || 1) * this.armGuard));
    // (Guardian armour: a shield of hard light takes the whole blow)
    const G = this.g.gear; if (G && G.beforeHurt(dmg) === 0) { this.iframes = 0.5; return false; }
    if (this.action && this.action.cancel && !this.action.superArmor) this.action.cancel();
    this.hp = Math.max(0, this.hp - dmg); this.iframes = 0.7; this.rig.flash = 0.3; this.rig.kick(-0.25);
    if (from && !this.ride) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1; this.vel.x = dx / l * knock; this.vel.z = dz / l * knock; this.vel.y = Math.max(this.vel.y, 4); this.ground = false; }
    this.inCombat = true; this.combatT = 6;
    this.g.cam.shake(0.35); this.g.bus && this.g.bus.emit('hurt', { dmg, from });
    if (G) G.afterHurt(dmg, from);
    if (this.hp <= 0 && G && G.lastStand()) this.hp = 1;
    if (this.hp <= 0) { if (this.ride) this.ride.thrown(); this.mode = 'ko'; this.forceMode = null; this.g.onKO && this.g.onKO(); }
    return true;
  }
  update(dt) {
    const g = this.g, I = g.input, cam = g.cam, p = this.pos, v = this.vel;
    const ctl = !this.lock && g.state === 'play' && this.mode !== 'ko';
    // what the keys ask for, turned to where the camera looks
    let ix = 0, iz = 0;
    if (ctl) { if (I.held('KeyW')) iz += 1; if (I.held('KeyS')) iz -= 1; if (I.held('KeyD')) ix += 1; if (I.held('KeyA')) ix -= 1; }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const f = cam.forward2(new V()), r = cam.right2(new V());
    const wish = new V().addScaledVector(f, iz).addScaledVector(r, ix);
    const wl = wish.length();
    // timers
    this.iframes = Math.max(0, this.iframes - dt); this.dashCd = Math.max(0, this.dashCd - dt); this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    this.tired = Math.max(0, this.tired - dt); this.stWait = Math.max(0, this.stWait - dt);
    if (this.stWait <= 0 && this.tired <= 0) this.st = Math.min(this.maxSt, this.st + dt * (this.ground ? 34 : 14));
    this.combatT = Math.max(0, this.combatT - dt); this.inCombat = this.combatT > 0; this.sinceDash = this.mode === 'dash' ? 0 : this.sinceDash + dt;
    if (ctl && I.pressed('Space')) this.jumpBuf = 0.13;
    let busy = this.action && this.action.lockMove;
    // on a steed's back: the steed moves, Sprig rides along
    if (this.ride) { this.below = this.diving = false; this.ride.drive(dt, ctl, wish, wl); return; }
    // ---------- water ----------
    const water = this.era.waterAt(p.x, p.z, p.y + 0.5), gyHere = this.era.groundAt(p.x, p.z);
    const deep = water - gyHere > 1.05 && p.y < water - 0.55 && p.y > gyHere - 1.5 && this.mode !== 'dash';
    if (deep && this.mode !== 'swim') { this.mode = 'swim'; this.vel.y *= 0.2; g.fx && g.fx.burst('splash', p.x, water, p.z, 18, 4, { up: 1.2 }); g.bus && g.bus.emit('splash', { big: true }); }
    if (this.mode === 'swim') {
      if (!deep && p.y > water - 0.9 && water - gyHere < 1.05) { this.mode = 'ground'; this.diving = this.below = false; }
      else if (this.diving || water - 0.72 - p.y > 0.9) { this.dive(dt, ctl, ix, iz, water); return; }
      else {
        this.below = false; if (ctl && I.pressed('KeyC') && this.canDive(water - gyHere)) { this.diving = true; this.diveT = 0; v.y = -4.5; g.fx && g.fx.burst('splash', p.x, water, p.z, 14, 3.4, { up: 1.3 }); g.bus && g.bus.emit('dive'); this.dive(dt, ctl, ix, iz, water); return; }
        const fast = ctl && I.held('ShiftLeft') && wl > 0 && this.tired <= 0 && this.useSt(dt * 9);
        const sp = fast ? SWIM_FAST : SWIM;
        v.x = damp(v.x, wish.x * sp, 4, dt); v.z = damp(v.z, wish.z * sp, 4, dt);
        v.y = damp(v.y, (water - 0.72 - p.y) * 6, 6, dt);
        if (ctl && this.jumpBuf > 0) { this.jumpBuf = 0; v.y = 7.5; this.mode = 'air'; this.ground = false; this.jumps = 1; g.fx && g.fx.burst('splash', p.x, water, p.z, 10, 3, { up: 1.2 }); }
        if (wl > 0.1) this.yaw = dampAngle(this.yaw, Math.atan2(wish.x, wish.z), 6, dt);
        this.splashT -= dt * (this.speed > 1 ? 1 : 0.2);
        if (this.splashT <= 0 && g.fx) { this.splashT = 0.12; g.fx.ring('splash', p.x, water + 0.05, p.z, 0.45, 4, 0.6, { vy: 1.2 }); }
        const o = (this._o || (this._o = new V())).copy(p); p.addScaledVector(v, dt);
        this.pushOut(o);
        const gy = this.groundHeight(p.x, p.z, p.y + 0.6);
        if (p.y < gy) p.y = gy;
        this.finish(dt, wl, 0);
        return;
      }
    }
    // ---------- dash ----------
    const shiftHit = ctl && I.pressed('ShiftLeft');
    // (a swing can be left early with a dodge, except in the moment it strikes)
    // Halcyon's set: a beat of the wings in mid-glide, up and forward
    if (this.beatCd > 0) this.beatCd -= dt; if (this.beatT > 0) this.beatT -= dt;
    if (shiftHit && this.wingBeat && this.mode === 'glide' && !(this.beatCd > 0) && this.useSt(14)) {
      this.beatCd = 2.2; this.beatT = 0.55; v.x += Math.sin(this.yaw) * 7; v.z += Math.cos(this.yaw) * 7; this.rig.kick(0.4);
      if (g.fx) for (let i = 0; i < 12; i++) g.fx.one('leaf', p.x + (i % 2 ? 0.7 : -0.7) * Math.cos(this.yaw), p.y + 1.2, p.z - (i % 2 ? 0.7 : -0.7) * Math.sin(this.yaw), (Math.random() - 0.5) * 4, -1 - Math.random() * 3, (Math.random() - 0.5) * 4, { col: i % 3 ? [0.25, 1.1, 1.5] : [1.5, 1.4, 1.2] });
      g.bus && g.bus.emit('wingBeat');
    }
    if (shiftHit && this.dashCd <= 0 && (!busy || this.action.canDodge) && this.mode !== 'glide' && (this.ground || this.airDash) && this.tired <= 0 && this.useSt(18)) {
      const dir = wl > 0.1 ? wish.clone().normalize() : new V(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      this.dashDir = dir; this.dashT = 0.2; this.dashCd = 0.42; this.iframes = Math.max(this.iframes, 0.28); this.mode = 'dash'; this.yaw = Math.atan2(dir.x, dir.z);
      if (!this.ground) this.airDash = false;
      this.rig.kick(0.25); g.fx && g.fx.burst('dust', p.x, p.y + 0.2, p.z, 8, 2.5, { up: 0.2 }); g.bus && g.bus.emit('dash');
      if (this.action && this.action.cancel) this.action.cancel(); busy = false;
    }
    if (this.mode === 'dash') {
      this.dashT -= dt;
      const k = this.dashT > 0.05 ? 1 : this.dashT / 0.05;
      v.x = this.dashDir.x * 21 * k + this.dashDir.x * RUN * (1 - k); v.z = this.dashDir.z * 21 * k + this.dashDir.z * RUN * (1 - k);
      v.y = this.ground ? 0 : Math.max(v.y - GRAV * dt * 0.3, -4);
      if (g.fx && Math.random() < 0.7) g.fx.one('magic', p.x + (Math.random() - 0.5) * 0.4, p.y + 0.4 + Math.random() * 0.6, p.z + (Math.random() - 0.5) * 0.4, -v.x * 0.05, 0.3, -v.z * 0.05, { col: [1.4, 3, 1.2], scale: 0.8 });
      if (this.dashT <= 0) this.mode = this.ground ? 'ground' : 'air';
    } else {
      // ---------- running ----------
      this.sprinting = ctl && I.held('ShiftLeft') && wl > 0.1 && this.ground && !busy && this.tired <= 0 && this.st > 0 && this.mode === 'ground';
      if (this.sprinting) this.useSt(dt * 13);
      let target = (this.sprinting ? SPRINT : (ctl && I.held('AltLeft') ? WALK : RUN)) * Math.min(1, wl) * (this.spdK || 1) * this.armRun;
      if (busy) target *= this.action.moveK ?? 0.15;
      if (this.slowT > 0) { this.slowT -= dt; target *= this.slowV; }   // (standing in ink, or written down: world/ink.js)
      if (this.mode === 'glide') {
        // rising air (an updraft) lifts the leaf, and gliding in it hardly tires
        const lift = Math.max(this.beatT > 0 ? 11 : 0, (this.era.liftAt ? this.era.liftAt(p.x, p.y, p.z) : 0) * (this.plume ? 1.3 : 1)); this.lift = lift;
        // in a column of rising air, with no key held, the air holds the leaf: Sprig circles up round its
        // middle (a key steers out of it again)
        const hold = lift > 2 && wl <= 0.1 && this.era.draftAt ? this.era.draftAt(p.x, p.z) : null;
        if (hold) {
          const dx = p.x - hold[0], dz = p.z - hold[1], d = Math.max(0.4, Math.hypot(dx, dz)), ox = dx / d, oz = dz / d;
          const wx = -oz * 4.5 + ox * (3.2 - d) * 1.4, wz = ox * 4.5 + oz * (3.2 - d) * 1.4;
          v.x = damp(v.x, wx, 2.6, dt); v.z = damp(v.z, wz, 2.6, dt);
          const before = this.yaw; this.yaw = dampAngle(this.yaw, Math.atan2(v.x, v.z), 3, dt); this.turnRate = wrapAngle(this.yaw - before) / Math.max(dt, 1e-4);
        } else {
          // gliding: always going forward, steering towards the keys (or the camera)
          const want = wl > 0.1 ? Math.atan2(wish.x, wish.z) : this.yaw;
          const before = this.yaw; this.yaw = dampAngle(this.yaw, want, 2.6, dt); this.turnRate = wrapAngle(this.yaw - before) / Math.max(dt, 1e-4);
          const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
          v.x = damp(v.x, fx * GLIDE_SPEED, 2.2, dt); v.z = damp(v.z, fz * GLIDE_SPEED, 2.2, dt);
        }
        v.y = damp(v.y, -GLIDE_FALL * (this.plume ? 0.7 : 1) + lift, lift > 0 ? 2.2 : 5, dt);
        if (!this.useSt(dt * (lift > 1 ? 0.6 : 2.6) * (this.glideK || 1)) || !(ctl && I.held('Space'))) { this.mode = 'air'; this.rig.kick(0.12); }
      } else {
        const accel = this.ground ? (target > this.speed ? 15 : 18) : 3.2;
        v.x = damp(v.x, wish.x * target, accel, dt); v.z = damp(v.z, wish.z * target, accel, dt);
        if (!this.ground) v.y -= GRAV * dt * (v.y < 0 ? 1.12 : 1) * (this.action && this.action.grav !== undefined ? this.action.grav : 1);
        if (this.action && this.action.fall !== undefined && !this.ground) v.y = this.action.fall;
        if (v.y < -42) v.y = -42;
        // an attack can push the hero along (a lunge) instead of the keys
        if (this.action && this.action.drive) { v.x = this.action.drive.x; v.z = this.action.drive.z; }
        // face where we go (an attack faces its target instead, a spin turns the hero itself)
        if (this.action && this.action.holdYaw) this.turnRate = 0;
        else if (this.action && this.action.face !== undefined) this.yaw = dampAngle(this.yaw, this.action.face, 18, dt);
        else if (wl > 0.1) { const before = this.yaw; this.yaw = dampAngle(this.yaw, Math.atan2(wish.x, wish.z), this.ground ? 13 : 6, dt); this.turnRate = wrapAngle(this.yaw - before) / Math.max(dt, 1e-4); }
        else this.turnRate = 0;
      }
      // ---------- jumping ----------
      if (this.ground) { this.coyote = 0.12; this.jumps = 0; this.airDash = true; } else this.coyote -= dt;
      if (ctl && this.jumpBuf > 0 && !busy) {
        if (this.coyote > 0 && this.jumps === 0) {
          this.jumpBuf = 0; v.y = JUMP; this.ground = false; this.coyote = 0; this.jumps = 1; this.mode = 'air';
          this.rig.kick(0.35); g.fx && g.fx.burst('dust', p.x, p.y + 0.1, p.z, 6, 1.6, { up: 0 }); g.bus && g.bus.emit('jump');
        } else if (!this.ground && this.jumps < 2 + (this.extraJumps || 0) && this.mode !== 'glide') {
          this.jumpBuf = 0; v.y = JUMP2; this.jumps = Math.max(2, this.jumps + 1); this.rig.flip = 1; this.rig.kick(0.3); this.mode = 'air';
          g.fx && g.fx.ring('magic', p.x, p.y + 0.2, p.z, 0.5, 12, 2.5, { vy: -0.5 }); g.bus && g.bus.emit('jump2');
        } else if (!this.ground && this.jumps >= 2 + (this.extraJumps || 0) && this.mode === 'air' && this.st > 5 && this.tired <= 0) {
          this.jumpBuf = 0; this.mode = 'glide'; v.y = Math.max(v.y, -3); this.rig.kick(0.2); g.bus && g.bus.emit('glide');
        }
      }
      // falling for a while with Space held opens the leaf too
      if (!this.ground && this.mode === 'air' && ctl && I.held('Space') && v.y < -4 && this.airT > 0.35 && this.st > 5 && this.tired <= 0) { this.mode = 'glide'; this.rig.kick(0.2); }
    }
    // ---------- a grav-lift's column of light: carried up, then floated out over the roof ----------
    const carry = this.era.carryAt && this.mode !== 'swim' ? this.era.carryAt(p.x, p.y, p.z) : null;
    if (carry) {
      if (!this.carried) { this.carried = true; this.rig.kick(0.2); g.bus && g.bus.emit('liftUp'); }
      if (this.mode === 'glide' || this.mode === 'ground' || this.mode === 'dash') this.mode = 'air';
      v.y = damp(v.y + GRAV * dt, carry.vy, 6, dt);
      const steer = wl > 0.1 ? 2.2 : 0;
      v.x = damp(v.x, carry.push[0] + wish.x * steer, 3, dt); v.z = damp(v.z, carry.push[1] + wish.z * steer, 3, dt);
      this.ground = false; this.jumps = 1; this.airT = 0; this.coyote = 0;
      if (g.fx && Math.random() < dt * 24) g.fx.one('magic', p.x + (Math.random() - 0.5) * 1.6, p.y - 0.5, p.z + (Math.random() - 0.5) * 1.6, 0, 6, 0, { col: [0.8, 3, 2.2], life: 0.8 });
    } else if (this.carried) { this.carried = false; g.bus && g.bus.emit('liftOut'); }
    // ---------- move ----------
    const o = (this._o || (this._o = new V())).copy(p), oldY = p.y;
    p.addScaledVector(v, dt);
    this.pushOut(o);
    // the edge of the world (the mountains should stop you long before)
    const LIM = this.era.T.HALF + 150; p.x = clamp(p.x, -LIM, LIM); p.z = clamp(p.z, -LIM, LIM);
    // fallen off an island, down into the sea of clouds: back on the last safe ground
    if (this.era.killY !== undefined && p.y < this.era.killY && !this.falling) this.fellOff();
    // ---------- ground ----------
    const stepUp = this.ground ? 0.55 : 0.25;
    const gy = this.groundHeight(p.x, p.z, Math.max(p.y, oldY) + stepUp);
    // steep ground: slide down it
    const e = 0.6, cl = this.era.floorAt ? (d) => clamp(d, -2.4, 2.4) : (d) => d;   // (at an island's rim one side is open sky)
    const hx = cl(this.era.groundAt(p.x + e, p.z) - this.era.groundAt(p.x - e, p.z)), hz = cl(this.era.groundAt(p.x, p.z + e) - this.era.groundAt(p.x, p.z - e));
    const ny = 1 / Math.hypot(hx / (2 * e), 1, hz / (2 * e)), steep = ny < 0.64 && Math.abs(gy - this.era.groundAt(p.x, p.z)) < 0.05;
    if (p.y <= gy + 0.02 && v.y <= 0.5) {
      if (!this.ground) {   // landing
        const hard = clamp(-v.y / 20, 0, 1);
        this.rig.kick(-0.15 - hard * 0.35);
        if (hard > 0.25 && g.fx) g.fx.ring('dust', p.x, gy + 0.1, p.z, 0.4, Math.round(6 + hard * 10), 2 + hard * 3, { vy: 0.5 });
        if (hard > 0.55) g.cam.shake(hard * 0.25);
        g.bus && g.bus.emit('land', { hard });
        if (this.mode === 'glide' || this.mode === 'air') this.mode = 'ground';
      }
      p.y = gy; v.y = 0; this.ground = true; this.airT = 0;
      // remember good ground to come back to (away from an island's edge)
      if (this.era.isSafe && !steep && (this.safeT = (this.safeT || 0) - dt) <= 0 && this.era.isSafe(p.x, p.z)) { this.safeT = 0.5; this.safe = { x: p.x, z: p.z, yaw: this.yaw, y: p.y }; }
      if (steep) { v.x += -hx / (2 * e) * 30 * dt; v.z += -hz / (2 * e) * 30 * dt; }
    } else {
      // walking off an edge keeps you on the ground for small steps down (no hopping down slopes)
      if (this.ground && p.y - gy < 0.45 && v.y <= 0 && this.mode !== 'dash') { p.y = gy; }
      else { this.ground = false; this.airT += dt; if (this.mode === 'ground') this.mode = 'air'; }
    }
    this.finish(dt, wl, steep);
  }
  // ---------- below the surface ----------
  // with a tuft of Breathmoss under the leaf Sprig can dive in the great waters
  canDive(depth) { const S = this.g.prog, D = this.era.deeps, p = this.pos; return !!(S && S.flags && S.flags.breathmoss && depth > 2.2 && D && D.some(d => d.has(p.x, p.z))); }
  // Without it there is only a bubble that carries one up again; with it one swims where one looks (Space up, C down)
  dive(dt, ctl, ix, iz, water) {
    const g = this.g, I = g.input, p = this.pos, v = this.vel, top = water - 0.72, moss = !!(g.prog && g.prog.flags && g.prog.flags.breathmoss); let wl = 0; this.below = true; this.ground = false; this.diveT = (this.diveT || 0) + dt; if (moss) this.diving = true;
    if (this.diving) {
      const d = g.cam.dir(new V()), r = g.cam.right2(new V()), w = new V().addScaledVector(d, iz).addScaledVector(r, ix); if (ctl && I.held('Space')) w.y += 1; if (ctl && I.held('KeyC')) w.y -= 1; if (w.length() > 1) w.normalize(); wl = w.length();
      const fast = ctl && I.held('ShiftLeft') && wl > 0.1, sp = fast ? DIVE_FAST : ctl && I.held('AltLeft') ? DIVE_SLOW : DIVE, k = 1 - Math.exp(-3 * dt); v.x += (w.x * sp - v.x) * k; v.z += (w.z * sp - v.z) * k; v.y += (w.y * sp - v.y) * (this.diveT < 0.5 && wl < 0.1 ? k * 0.3 : k); this.sprinting = fast;
      if (Math.hypot(w.x, w.z) > 0.15) { const b = this.yaw; this.yaw = dampAngle(this.yaw, Math.atan2(w.x, w.z), 7, dt); this.turnRate = wrapAngle(this.yaw - b) / Math.max(dt, 1e-4); } else this.turnRate = 0;
      this.divePitch = damp(this.divePitch || 0, wl > 0.1 ? Math.atan2(w.y, Math.hypot(w.x, w.z)) : 0.9, 6, dt);
    } else {
      const f = g.cam.forward2(new V()), r = g.cam.right2(new V()); v.x = damp(v.x, (f.x * iz + r.x * ix) * 2.6, 2.4, dt); v.z = damp(v.z, (f.z * iz + r.z * ix) * 2.6, 2.4, dt); v.y = damp(v.y, Math.min(4.6, 1.4 + (top - p.y) * 1.2), 2.6, dt); this.divePitch = 1.4; this.turnRate = 0;
    }
    const o = (this._o || (this._o = new V())).copy(p); p.addScaledVector(v, dt); this.pushOut(o); const gy = this.groundHeight(p.x, p.z, p.y + 0.6) + 0.28; if (p.y < gy) { p.y = gy; v.y = Math.max(0, v.y); }
    // back at the top (looking down one stays below)
    if (p.y >= top) { if (this.diving && this.diveT < 0.6 && v.y < 0) p.y = Math.min(p.y, top); else { p.y = top; v.y = Math.min(v.y, 1); this.diving = this.below = false; g.fx && g.fx.burst('splash', p.x, water, p.z, 16, 3.6, { up: 1.3 }); g.bus && g.bus.emit('splash', { big: false }); } }
    // the bubble (round all of Sprig on the way up, only round the head when diving), and little ones that trail behind
    const A = this.air || (this.air = this.makeAir()); this.airK = damp(this.airK || 0, this.below ? 1 : 0, 7, dt); this.bubT = (this.bubT || 0) - dt * (this.diving ? 0.7 + wl * (this.sprinting ? 2.4 : 1) : 1.6);
    if (this.bubT <= 0 && g.fx) { this.bubT = 0.22 + Math.random() * 0.25; const b = Math.random() * TAU; bubble(g.fx, p.x + Math.cos(b) * 0.3, p.y + 0.5 + Math.random() * 0.5, p.z + Math.sin(b) * 0.3, water, 0.5 + Math.random() * 0.9); }
    this.finish(dt, wl);
  }
  makeAir() { const b = airBubble(1); this.g.scene.add(b); return b; }
  airUpdate(dt) {
    const A = this.air; if (!A) return; if (!this.below) this.airK = damp(this.airK || 0, 0, 9, dt); const h = this.diving, r = h ? 0.62 : 0.98; this.airR = damp(this.airR || r, r, 8, dt); A.show(this.airK || 0, dt, clamp(this.vel.length() * 0.05, 0, 0.5)); if (!A.visible) return;
    A.scale.multiplyScalar(this.airR); if (h) this.rig.pivot.localToWorld(A.position.set(0, 0.82, 0.04)); else A.position.set(this.pos.x, this.pos.y + 0.62, this.pos.z);
  }
  // a fall into the clouds: a white fade, then Sprig is put back where the ground was safe, a little hurt
  fellOff() {
    if (this.g.riding && this.g.riding.rescue && this.g.riding.rescue()) return;       // (Nimbus catches Sprig)
    const g = this.g, fade = document.getElementById('fade'), sf = this.safe || g.era.spawn;
    this.falling = true; fade.style.background = '#f4fbff'; fade.style.opacity = 1;
    g.bus && g.bus.emit('fall');
    setTimeout(() => {
      this.falling = false;
      if (this.mode === 'ko') { fade.style.opacity = 0; return; }
      const y = this.footing(sf.x, sf.z, sf.y), C = g.prog && g.prog.checkpoint, to = y !== null ? sf : C && C.era === g.era.id ? C : g.era.spawn;
      this.place(to.x, to.z, to.yaw ?? to.a ?? 0, y ?? undefined); this.iframes = 1.5; this.st = Math.max(this.st, this.maxSt * 0.8); this.tired = 0;
      this.hp = Math.max(1, this.hp - Math.round(this.maxHp * 0.1));
      g.cam && g.cam.snap(this.pos, this.yaw + Math.PI);
      fade.style.opacity = 0; setTimeout(() => { fade.style.background = ''; }, 700);
      g.hud && g.hud.toast('Sprig fell into the clouds and found the way back', '#cfefff');
    }, 650);
  }
  // pose the body and keep the weapon in the hand or on the back
  finish(dt, wl) {
    const g = this.g, rig = this.rig, p = this.pos;
    rig.root.position.copy(p);
    rig.root.rotation.set(this.tiltX || 0, this.yaw, this.tiltZ || 0);
    // the weapon comes out for a fight and goes back after a while (and both hands are needed for gliding and swimming)
    const hands = this.mode !== 'glide' && this.mode !== 'swim' && !this.ride, W = this.wield;
    this.drawWant = (this.action || this.inCombat) && hands ? 1 : 0;
    const where = this.drawWant ? 'hand' : 'back';
    if (where !== this.weaponIn && (where === 'hand' || !this.action)) {
      this.weaponIn = where; W.put(where); if (where === 'hand' && !this.action && W.fl <= 0) W.flourish(0.3);
      g.fx && g.fx.burst('magic', p.x, p.y + 0.8, p.z, 6, 1.2, { scale: 0.7 }); g.bus && g.bus.emit(where === 'hand' ? 'draw' : 'sheathe', { id: this.weaponId });
    }
    W.hold(dt, { pose: this.pose, speed: this.speed, ground: this.ground, fight: this.inCombat });
    if (this.gaze) rig.look.set(this.gaze.x, this.gaze.y); else rig.look.set(0, 0);   // (in a film somebody may look at something)
    this.cheerT = Math.max(0, (this.cheerT || 0) - dt);
    const cheer = this.cheerT > 0 && this.ground && this.speed < 0.6 && !this.action && this.mode === 'ground';
    rig.update(dt, { speed: this.forceMode ? 0 : this.speed, ground: this.ground, vy: this.vel.y, mode: this.forceMode || (cheer ? 'cheer' : this.below && this.mode === 'swim' ? 'dive' : this.mode), pitch: this.divePitch || 0, turn: (this.turnRate || 0) * 0.15, pose: this.pose, ride: this.rideAnim }); this.airUpdate(dt);
    this.band.update(dt, !!(g.prog && g.prog.flags && g.prog.flags.orinRibbon), g.ribbonPull);
    // where the blade is now, and its trail
    W.after(dt, this.pose ? (this.pose.trail === true ? 3 : this.pose.trail || 0) : 0, this.action && this.action.swinging);
    this.tipW = W.tip; this.baseW = W.base;
    // footsteps
    if (this.ground && this.mode === 'ground' && this.speed > 1) {
      this.stepT -= dt * this.speed * 0.32;
      if (this.stepT <= 0) { this.stepT = 1; if (!this.ride) g.bus && g.bus.emit('step', { sprint: this.sprinting }); if (this.sprinting && g.fx && !this.ride) g.fx.burst('dust', p.x, p.y + 0.05, p.z, 2, 0.8, { up: 0.3, scale: 0.6 }); }
    }
  }
}
