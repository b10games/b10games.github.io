// Fighting. Sprig's sword moves: a three-hit combo (left mouse), a charged spinning slash (hold right
// mouse), a plunge from high up and a spin in the air (left mouse while jumping), and the Bramble Line
// (Q: roots burst out of the ground in a line ahead). How hits feel: the world freezes for a blink, the
// camera shakes, sparks and leaves fly, numbers pop up, creatures flash and get knocked back. Dodging
// (Shift) at the very last moment is a Time Slip: time slows down for everything but Sprig, and the next
// hits are stronger. The creatures take turns (only a couple attack at once), wisps throw orbs (which a
// swing knocks back at them) and brutes send out shockwaves (jump over them).
import { THREE, clamp, lerp, damp, smooth, TAU, glowMat, worldMat, tubeGeo, tint, merge, rand } from '../core/engine.js';
import { bladeDir, bladeQuat, WEAPONS } from '../actors/weapons.js';

const V = THREE.Vector3, DR = Math.PI / 180;
const _a = new V(), _b = new V(), _t = new V(), _d = new V();
const SHOULDER = new V(-0.2, 0.74, 0.06), ARM = 0.46;

// keys: [u (0..1 through the move), blade turn, blade up/down (degrees), body twist, lean, bob, snap?]
// (snap: that part of the swing starts fast and slows down instead of easing in and out)
export const MOVES = {
  l1: { dur: 0.42, hit: [0.3, 0.56], reach: 2.7, arc: 170, dmg: 1, knock: 4.5, stagger: 12, lunge: [0.2, 0.5, 2.4], open: 0.5, stop: 0.05, shake: 0.07,
    keys: [[0, -45, 14, -0.2, 0.05, 0], [0.26, -135, 18, -0.7, 0.12, -0.02], [0.56, 92, 0, 0.65, 0.22, -0.04, 1], [1, 70, -12, 0.35, 0.08, 0]], next: 'l2' },
  l2: { dur: 0.42, hit: [0.28, 0.54], reach: 2.7, arc: 170, dmg: 1.05, knock: 4.5, stagger: 12, lunge: [0.2, 0.5, 2.4], open: 0.48, stop: 0.05, shake: 0.07,
    keys: [[0, 75, -8, 0.4, 0.1, 0], [0.22, 125, -30, 0.75, 0.14, -0.03], [0.54, -100, 34, -0.7, 0.2, 0, 1], [1, -80, 22, -0.4, 0.06, 0]], next: 'l3' },
  l3: { dur: 0.68, hit: [0.42, 0.56], reach: 3.1, arc: 130, dmg: 1.9, knock: 9, stagger: 34, launch: 4, lunge: [0.28, 0.52, 3.6], hop: [0.24, 5.2], stop: 0.085, shake: 0.32, impact: 0.52,
    keys: [[0, -30, 30, -0.25, 0, 0], [0.36, 0, 135, 0, -0.32, 0.08], [0.54, 0, -58, 0, 0.62, -0.12, 1], [1, 0, -42, 0, 0.32, -0.04]] }
};
const ENEMY_TOP = { gloomling: 1.35, thornback: 2.4, murkwisp: 1.0, brute: 3.4 };

function sample(keys, u, out) {
  let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  let t = clamp((u - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1);
  t = b[6] ? 1 - Math.pow(1 - t, 3) : t * t * (3 - 2 * t);
  for (let k = 1; k < 6; k++) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

export class Combat {
  constructor(game) {
    this.g = game; this.enemies = []; this.tokens = new Set(); this.orbs = []; this.roots = []; this.rootQ = []; this.loot = [];
    this.hitstop = 0; this.slow = 1; this.slowT = 0; this.slipCd = 0; this.buffT = 0; this.time = 0;
    this.act = null; this.buffer = 0; this.comboNext = null; this.comboT = 0; this.airUsed = false;
    this.cd = { special: 0 }; this.specialMax = 8;
    this.layer = document.getElementById('nums'); this.nums = []; this.bars = new Map();
    this.boss = null;
    this.buildMeshes();
  }
  buildMeshes() {
    // Bramble Line roots: three thorny roots twisting up, buds glowing at the tips
    const parts = [];
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + 0.4, pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.cos(a) * (0.36 - t * 0.26) + Math.sin(t * 3 + k) * 0.1, -0.5 + t * (2.0 + k * 0.35), Math.sin(a) * (0.36 - t * 0.26) + Math.cos(t * 2.5 + k) * 0.1, 0.2 * (1 - t * 0.85)]); }
      parts.push(tint(tubeGeo(pts, 7), '#6b4a2e'));
      for (let i = 2; i < 8; i += 2) { const p = pts[i], c = new THREE.ConeGeometry(0.05, 0.3, 5); c.rotateZ(Math.PI / 2); c.rotateY(-a + i); c.translate(p[0], p[1], p[2]); parts.push(tint(c, '#d8f07a')); }
      const tip = pts[8], s = new THREE.SphereGeometry(0.1, 8, 6); s.translate(tip[0], tip[1], tip[2]); parts.push(tint(s, '#c8ff8a'));
    }
    this.rootGeo = merge(parts);
    this.rootMat = worldMat({ vc: true, wrap: 0.5, rim: 1.4, emissive: '#3a8a22', ei: 0.4 });
    // orbs of Gloom (and the halo round them)
    this.orbGeo = new THREE.SphereGeometry(0.22, 14, 10);
    this.orbMat = glowMat('#e070ff', { k: 2.4 });
    this.orbHalo = glowMat('#8a2ad0', { add: true, opacity: 0.45, k: 1.4 });
    this.orbFriend = glowMat('#a6ff7a', { k: 2.6 });
    // amber shards dropped by creatures
    const ag = new THREE.OctahedronGeometry(0.11, 0); ag.scale(0.8, 1.3, 0.8);
    this.amberGeo = ag; this.amberMat = glowMat('#ffb43a', { k: 1.9 });
  }
  // ---------- the creatures taking turns ----------
  canAttack(e) { if (this.tokens.has(e)) return true; let melee = 0, ranged = 0; for (const o of this.tokens) (o.K && o.K.ranged ? ranged++ : melee++); return e.K.ranged ? ranged < 2 : melee < (e.K.elite ? 3 : 2); }
  claim(e) { this.tokens.add(e); }
  release(e) { this.tokens.delete(e); }
  // ---------- the hero's moves ----------
  wish() {
    const I = this.g.input, cam = this.g.cam; let ix = 0, iz = 0;
    if (I.held('KeyW')) iz += 1; if (I.held('KeyS')) iz -= 1; if (I.held('KeyD')) ix += 1; if (I.held('KeyA')) ix -= 1;
    const w = cam.forward2(new V()).multiplyScalar(iz).addScaledVector(cam.right2(_a), ix);
    return w.lengthSq() > 0.01 ? w.normalize() : null;
  }
  // which way to swing: at the nearest creature roughly where you aim (keys, or the camera), else there
  aim(maxD = 6.5, cone = 70) {
    const P = this.g.player, want = this.wish() || this.g.cam.forward2(new V());
    let best = null, bs = 1e9;
    for (const e of this.enemies) {
      if (!e.alive || e.state === 'dying') continue;
      const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > maxD + e.r || Math.abs(e.pos.y - P.pos.y) > 4) continue;
      const c = (dx * want.x + dz * want.z) / Math.max(d, 1e-3);
      if (d > 1.6 && c < Math.cos(cone * DR)) continue;
      const s = d + (1 - c) * 4; if (s < bs) { bs = s; best = e; }
    }
    if (this.boss && this.boss.alive && !best) { const b = this.boss, d = Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z); if (d < maxD + b.r) best = b; }
    const yaw = best ? Math.atan2(best.pos.x - P.pos.x, best.pos.z - P.pos.z) : Math.atan2(want.x, want.z);
    return { yaw, target: best };
  }
  newAction(kind) {
    return { kind, t: 0, u: 0, hit: new Set(), lockMove: true, moveK: 0.1, done: {}, tan: new V(0, 0, 1),
      pose: { h0: new V(), h1: new V(), twist: 0, lean: 0, bob: 0, snap: true, trail: false, wq: new THREE.Quaternion() },
      cancel: () => this.end() };
  }
  start(kind, o = {}) {
    const g = this.g, P = g.player, A = this.newAction(kind);
    const M = MOVES[kind];
    if (M) {
      const { yaw, target } = this.aim();
      A.M = M; A.face = yaw; A.target = target; A.dur = M.dur / (this.buffT > 0 ? 1.2 : 1);
      // close the gap to a creature a little further away
      let dist = M.lunge[2];
      if (target) { const d = Math.hypot(target.pos.x - P.pos.x, target.pos.z - P.pos.z) - target.r; dist = clamp(d - (M.reach - 1.1), 0, M.lunge[2] + 3); }
      A.lungeDist = dist;
      g.bus.emit('swing', { kind, heavy: kind === 'l3' });
    } else if (kind === 'charge') { A.charge = 0; A.moveK = 0.32; A.face = this.aim().yaw; A.fxT = 0; }
    else if (kind === 'spin') { A.power = o.power || 0; A.dur = 0.44 + A.power * 0.12; A.spun = 0; A.total = TAU * (A.power > 0.95 ? 1.5 : 1); A.holdYaw = true; A.superArmor = A.power > 0.5; g.bus.emit('swing', { kind, heavy: true, power: A.power }); }
    else if (kind === 'air') { A.dur = 0.38; A.spun = 0; A.total = TAU; A.holdYaw = true; A.grav = 0.15; P.vel.y = Math.max(P.vel.y, 3.2); this.airUsed = true; A.lockMove = false; g.bus.emit('swing', { kind }); }
    else if (kind === 'plunge') { A.phase = 'rise'; A.fromY = P.pos.y; A.superArmor = true; A.face = this.aim(10, 50).yaw; if (P.mode === 'glide') P.mode = 'air'; g.bus.emit('swing', { kind: 'plunge' }); }
    else if (kind === 'bramble') { A.dur = 0.82; A.face = this.aim(14, 35).yaw; A.superArmor = true; this.cd.special = this.specialMax; g.bus.emit('special', { kind: 'bramble' }); }
    this.act = A; P.combatT = Math.max(P.combatT, 5); P.inCombat = true;
    return A;
  }
  end() {
    const P = this.g.player;
    if (this.act && this.act.kind === 'charge') this.glow(0);
    this.act = null; P.action = null; P.pose = null;
  }
  glow(k) { const w = this.g.player.weapon; if (w.userData.bladeMat) { w.userData.bladeMat.emissiveIntensity = 1 + k * 2.4; w.userData.core.scale.set(1 + k * 1.4, 1, 1 + k * 1.4); } }
  // blade direction + body pose for a move at this moment
  posture(A, th, ph, twist, lean, bob, tan) {
    const pose = A.pose, d = bladeDir(th, ph, _d);
    pose.h0.copy(SHOULDER).addScaledVector(d, ARM);
    pose.h1.set(0.4 - twist * 0.06, 0.5 + Math.max(0, -lean) * 0.2, 0.1 - twist * 0.12);
    pose.twist = twist; pose.lean = lean; pose.bob = bob;
    if (tan && tan.lengthSq() > 1e-5) A.tan.copy(tan).normalize();
    bladeQuat(d, A.tan, pose.wq);
  }
  // the whole input side (called before the hero moves)
  heroInput(dt) {
    const g = this.g, P = g.player, I = g.input;
    const ctl = g.state === 'play' && P.mode !== 'ko' && !P.lock && P.mode !== 'swim' && !g.talking && !P.ride;
    this.cd.special = Math.max(0, this.cd.special - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (ctl && I.mhit[0]) this.buffer = 0.25; else this.buffer = Math.max(0, this.buffer - dt);
    if (P.ground) this.airUsed = false;
    if (P.mode === 'swim' || P.mode === 'ko' || P.ride) { if (this.act) this.end(); }
    if (this.act) this.step(this.act, dt, ctl);
    if (!this.act && ctl && P.mode !== 'dash') {
      const above = P.pos.y - P.groundHeight(P.pos.x, P.pos.z, P.pos.y + 0.1);
      if (this.buffer > 0) {
        this.buffer = 0;
        if (!P.ground && above > 2.4) this.start('plunge');
        else if (!P.ground && !this.airUsed) this.start('air');
        else if (P.ground || above < 0.6) this.start(this.comboT > 0 && this.comboNext ? this.comboNext : 'l1');
      } else if (I.mb[2] && P.ground && P.tired <= 0 && I.mhit[2]) this.start('charge');
      else if (I.pressed('KeyQ') && !g.prog.flags.bramble) { g.bus.emit('notReady', { kind: 'special' }); g.hud.toast('Your Sproutblade is still asleep. Ask <b>Bramble</b> at the smithy to wake it.', '#9bd768'); }
      else if (I.pressed('KeyQ') && this.cd.special <= 0 && P.ground) this.start('bramble');
      else if (I.pressed('KeyQ') && this.cd.special > 0) g.bus.emit('notReady', { kind: 'special' });
    }
    P.action = this.act; P.pose = this.act ? this.act.pose : null;
  }
  step(A, dt, ctl) {
    const g = this.g, P = g.player, I = g.input, M = A.M;
    A.t += dt;
    const fwd = _t.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    if (M) {
      const u = A.u = A.t / A.dur;
      // keep turning towards a target that moves (while winding up)
      if (A.target && A.target.alive && u < M.hit[0]) A.face = Math.atan2(A.target.pos.x - P.pos.x, A.target.pos.z - P.pos.z);
      const k = sample(M.keys, u, A.k || (A.k = [])), k2 = sample(M.keys, Math.min(1, u + 0.03), A.k2 || (A.k2 = []));
      const tan = bladeDir(k2[1], k2[2], _b).sub(bladeDir(k[1], k[2], _a));
      this.posture(A, k[1], k[2], k[3], k[4], k[5], tan);
      A.pose.trail = u > M.hit[0] - 0.1 && u < M.hit[1] + 0.06;
      // a step forward with the swing (and a hop with the big one)
      const [l0, l1] = M.lunge;
      if (u >= l0 && u <= l1 && A.lungeDist > 0) { const sp = A.lungeDist / (A.dur * (l1 - l0)); A.drive = fwd.clone().multiplyScalar(sp); }
      else A.drive = u > l1 && u < l1 + 0.12 ? fwd.clone().multiplyScalar(1.5) : null;
      if (M.hop && u >= M.hop[0] && !A.done.hop) { A.done.hop = true; P.vel.y = M.hop[1]; P.ground = false; }
      if (u >= M.hit[0] && !A.done.whoosh) { A.done.whoosh = true; g.bus.emit('whoosh', { kind: A.kind }); }
      // the next swing of the combo can start early
      if (M.next && u >= M.open && this.buffer > 0 && ctl) { this.buffer = 0; this.start(M.next); return; }
      if (u >= 1) { this.end(); this.comboNext = M.next || null; this.comboT = M.next ? 0.34 : 0; }
      return;
    }
    switch (A.kind) {
      case 'charge': {
        A.charge = Math.min(1, A.charge + dt / 0.85);
        if (A.target === undefined) A.target = null;
        A.face = this.aim().yaw;
        const c = A.charge, wob = c >= 1 ? Math.sin(A.t * 40) * 2 : 0;
        this.posture(A, -150 + wob, -22, -0.78, 0.28, -0.08 - c * 0.04, _a.set(0, 0, 1));
        A.pose.trail = false;
        this.glow(c);
        A.fxT -= dt;
        if (A.fxT <= 0) {
          A.fxT = 0.035;
          const a = Math.random() * TAU, r = 1.4 + Math.random() * 0.6, p = P.pos, tx = P.tipW ? P.tipW.x : p.x, ty = P.tipW ? P.tipW.y : p.y + 0.6, tz = P.tipW ? P.tipW.z : p.z;
          const sx = p.x + Math.cos(a) * r, sy = p.y + 0.3 + Math.random() * 1.4, sz = p.z + Math.sin(a) * r;
          g.fx.one('magic', sx, sy, sz, (tx - sx) * 2.4, (ty - sy) * 2.4, (tz - sz) * 2.4, { life: 0.42, col: c >= 1 ? [3, 3, 1.2] : [1.4, 3.2, 1.2], scale: 0.7 });
        }
        if (c >= 1 && !A.done.full) { A.done.full = true; g.fx.burst('magic', P.tipW.x, P.tipW.y, P.tipW.z, 14, 2.5, { col: [3, 3, 1.4] }); g.bus.emit('charged'); }
        if (!I.mb[2] || !ctl) { const power = A.charge; P.useSt(12); this.glow(power > 0.95 ? 0.6 : 0.2); this.start('spin', { power }); }
        break;
      }
      case 'spin': case 'air': {
        const u = A.u = A.t / A.dur;
        const s = smooth(0.04, 0.78, u), turn = s * A.total - A.spun; A.spun += turn; P.yaw += turn;
        this.posture(A, -96, A.kind === 'air' ? -5 : 4, 0, A.kind === 'air' ? 0.15 : 0.2, A.kind === 'spin' ? -0.06 : 0, _a.set(0, 0, 1));
        A.pose.trail = u > 0.04 && u < 0.84;
        if (A.kind === 'spin' && u > 0.3 && A.power > 0.95 && !A.done.wave) {
          A.done.wave = true; const p = P.pos;
          g.fx.ring('leaf', p.x, p.y + 0.6, p.z, 0.8, 26, 11, { vy: 0.6 }); g.fx.ring('magic', p.x, p.y + 0.5, p.z, 0.6, 30, 12, { vy: 0.2, col: [2.4, 3.2, 1.2] });
          g.cam.shake(0.25); this.waveT = 0.001;
        }
        if (u >= 1) { this.end(); if (A.kind === 'spin') this.glow(0); }
        break;
      }
      case 'plunge': {
        if (A.phase === 'rise') {
          A.fall = 4; this.posture(A, 0, 150, 0, -0.35, 0.1, _a.set(0, 1, 0));
          if (A.t > 0.14) { A.phase = 'fall'; A.t = 0; }
        } else if (A.phase === 'fall') {
          A.fall = -32; this.posture(A, 0, -86, 0, 0.22, 0, _a.set(0, -1, 0)); A.pose.trail = true;
          if (P.ground) { A.phase = 'land'; A.t = 0; A.fall = undefined; this.impact(A); }
          else if (A.t > 3) this.end();
        } else if (A.phase === 'land') {
          this.posture(A, 0, -70, 0, 0.55, -0.16, _a.set(0, -1, 0)); A.pose.trail = false;
          if (A.t > 0.34) this.end();
        }
        break;
      }
      case 'bramble': {
        const u = A.u = A.t / A.dur;
        if (u < 0.28) this.posture(A, 0, lerp(20, 115, smooth(0, 0.28, u)), 0, -0.25 * smooth(0, 0.28, u), 0.05, _a.set(0, 1, 0));
        else if (u < 0.4) { const s = 1 - Math.pow(1 - (u - 0.28) / 0.12, 3); this.posture(A, 0, lerp(115, -82, s), 0, lerp(-0.25, 0.6, s), lerp(0.05, -0.14, s), _a.set(0, -1, 0)); }
        else this.posture(A, 0, -82 + smooth(0.75, 1, u) * 40, 0, lerp(0.6, 0.15, smooth(0.75, 1, u)), -0.14 * (1 - smooth(0.75, 1, u)), _a.set(0, -1, 0));
        A.pose.trail = u > 0.28 && u < 0.42;
        if (u >= 0.36 && !A.done.roots) {
          A.done.roots = true;
          const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
          for (let i = 0; i < 9; i++) this.rootQ.push({ at: this.time + i * 0.045, x: P.pos.x + fx * (1.7 + i * 1.55), z: P.pos.z + fz * (1.7 + i * 1.55), i, yaw: P.yaw });
          g.cam.shake(0.18); g.fx.burst('leaf', P.pos.x + fx, P.pos.y + 0.3, P.pos.z + fz, 10, 3, { up: 0.8 });
        }
        if (u >= 1) this.end();
        break;
      }
    }
  }
  // ---------- hits ----------
  // swing at everything around: within reach, inside the arc ahead (360 = all round)
  sweep(A, reach, arc, o) {
    const g = this.g, P = g.player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), ca = Math.cos(arc / 2 * DR);
    const list = this.boss && this.boss.alive ? this.enemies.concat(this.boss.targets()) : this.enemies;
    for (const e of list) {
      if (!e.alive || A.hit.has(e) || e.state === 'dying') continue;
      const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d - e.r > reach) continue;
      const ey = e.pos.y + (ENEMY_TOP[e.kind] || e.top || 2) * 0.45;
      if (Math.abs(ey - (P.pos.y + 0.6)) > 1.9 + e.r * 0.8 + (o.tall || 0)) continue;
      if (arc < 360 && d > 0.9 + e.r * 0.5 && (dx * fx + dz * fz) / d < ca) continue;
      A.hit.add(e);
      this.strike(e, o, d > 1e-3 ? _a.set(dx / d, 0, dz / d) : _a.set(fx, 0, fz));
    }
    // knock orbs back at whoever threw them
    if (o.parry !== false) for (const b of this.orbs) {
      if (b.friendly) continue;
      const dx = b.p.x - P.pos.x, dz = b.p.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > reach + 0.6 || Math.abs(b.p.y - P.pos.y - 0.7) > 2) continue;
      if (arc < 360 && d > 0.8 && (dx * fx + dz * fz) / d < ca) continue;
      b.friendly = true; b.life = 3; b.m.material = this.orbFriend; b.halo.visible = false;
      const t = b.owner && b.owner.alive ? (b.owner.aimAt || b.owner.pos) : null;
      if (t) b.v.set(t.x - b.p.x, t.y + 0.3 - b.p.y, t.z - b.p.z).setLength(20); else b.v.set(fx * 20, 2, fz * 20);
      this.hitstop = Math.max(this.hitstop, 0.07); g.cam.shake(0.12);
      g.fx.burst('spark', b.p.x, b.p.y, b.p.z, 16, 6, { col: [2, 3, 1.2] });
      this.num(b.p, 'PARRY!', 'parry'); g.bus.emit('parry');
    }
  }
  strike(e, o, dir) {
    const g = this.g, P = g.player, W = WEAPONS[P.weaponId];
    const crit = Math.random() < 0.12 + (this.buffT > 0 ? 0.25 : 0);
    let dmg = W.dmg * o.dmg * rand(0.92, 1.08) * (P.dmgK || 1) * (this.buffT > 0 ? 1.5 : 1) * (crit ? 1.6 : 1);
    if (e.resist && W.element && e.resist[W.element]) dmg *= e.resist[W.element];
    dmg = Math.max(1, Math.round(dmg));
    const ok = e.hit(dmg, dir, { knock: o.knock, stagger: o.stagger, launch: o.launch, element: W.element });
    if (!ok) return;
    const top = ENEMY_TOP[e.kind] || e.top || 2;
    const hp = _b.set(e.pos.x - dir.x * e.r * 0.7, e.pos.y + top * 0.5, e.pos.z - dir.z * e.r * 0.7);
    this.hitstop = Math.max(this.hitstop, o.stop ?? 0.05);
    g.cam.shake(o.shake ?? 0.07);
    g.fx.burst('spark', hp.x, hp.y, hp.z, crit ? 18 : 10, crit ? 7 : 5, { col: crit ? [3.2, 2.6, 1] : [2.2, 3.2, 1.4] });
    g.fx.burst('leaf', hp.x, hp.y, hp.z, crit ? 5 : 3, 3, { up: 0.6 });
    if (e.kind !== 'boss') g.fx.burst('gloom', hp.x, hp.y, hp.z, 3, 1.5, { up: 0.3 });
    this.num(_t.copy(hp).setY(hp.y + 0.4), String(e.lastDmg ?? dmg), crit ? 'crit' : o.big ? 'big' : '');
    g.bus.emit('hit', { crit, dmg, big: !!o.big, kind: e.kind });
  }
  impact(A) {
    const g = this.g, P = g.player, p = P.pos, h = Math.max(0, A.fromY - p.y);
    this.sweep(A, 3.9, 360, { dmg: 2.1 + Math.min(1, h / 10), knock: 10, stagger: 45, launch: 7, stop: 0.1, shake: 0.45, big: true, parry: false });
    g.fx.ring('dust', p.x, p.y + 0.15, p.z, 0.8, 26, 9, { vy: 0.8 });
    g.fx.ring('leaf', p.x, p.y + 0.3, p.z, 0.6, 16, 7, { vy: 2 });
    g.fx.ring('magic', p.x, p.y + 0.2, p.z, 0.5, 22, 10, { vy: 0.4, col: [1.6, 3.2, 1.2] });
    g.cam.shake(0.45); g.bus.emit('slam', { hero: true });
  }
  // a creature's shockwave (jump to avoid it)
  shock(pos, r, dmg, src) {
    const P = this.g.player, d = Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z);
    if (d < r && P.pos.y - this.g.era.groundAt(P.pos.x, P.pos.z) < 0.7) P.hurt(dmg, pos, 11);
  }
  // dodged right before a hit
  timeSlip(from) {
    const g = this.g, P = g.player;
    if (this.slipCd > 0) return;
    this.slipCd = 3; this.slowT = 1.3; this.buffT = 3.5;
    g.fx.ring('magic', P.pos.x, P.pos.y + 0.6, P.pos.z, 0.6, 30, 9, { vy: 0, col: [1.4, 3.4, 1.6] });
    g.fx.burst('heal', P.pos.x, P.pos.y + 0.6, P.pos.z, 16, 2.4, { up: 0.6 });
    this.num(_t.set(P.pos.x, P.pos.y + 2.1, P.pos.z), 'TIME SLIP', 'slip');
    g.bus.emit('timeslip');
  }
  // ---------- orbs ----------
  orb(e) {
    const g = this.g, P = g.player, m = new THREE.Mesh(this.orbGeo, this.orbMat), halo = new THREE.Mesh(this.orbGeo, this.orbHalo);
    halo.scale.setScalar(2.1); m.add(halo); g.scene.add(m);
    const p = e.pos.clone(); p.y += 0.15;
    const v = new V(P.pos.x - p.x, P.pos.y + 0.7 - p.y, P.pos.z - p.z).setLength(7.5);
    this.orbs.push({ m, halo, p, v, life: 4.5, owner: e, friendly: false, t: 0 });
    g.bus.emit('orb');
  }
  updateOrbs(dt) {
    const g = this.g, P = g.player;
    for (const b of this.orbs) {
      b.t += dt; b.life -= dt;
      if (!b.friendly) {
        const want = _a.set(P.pos.x - b.p.x, P.pos.y + 0.7 - b.p.y, P.pos.z - b.p.z).setLength(7.5);
        b.v.lerp(want, 1 - Math.exp(-1.3 * dt)).setLength(7.5);
      } else {
        const t = b.owner && b.owner.alive ? (b.owner.aimAt || b.owner.pos) : null;
        if (t) b.v.lerp(_a.set(t.x - b.p.x, t.y + 0.3 - b.p.y, t.z - b.p.z).setLength(20), 1 - Math.exp(-6 * dt)).setLength(20);
      }
      b.p.addScaledVector(b.v, dt); b.m.position.copy(b.p); b.m.scale.setScalar(1 + Math.sin(b.t * 18) * 0.1);
      if (Math.random() < dt * 30) g.fx.one(b.friendly ? 'magic' : 'gloommote', b.p.x, b.p.y, b.p.z, 0, 0.2, 0, { life: 0.4, scale: 0.6 });
      let pop = b.life <= 0 || b.p.y < g.era.groundAt(b.p.x, b.p.z) + 0.1;
      if (!pop && !b.friendly && b.p.distanceTo(_b.set(P.pos.x, P.pos.y + 0.7, P.pos.z)) < 0.75) { P.hurt(b.owner ? b.owner.K.dmg : 10, b.p, 6); pop = true; }
      if (!pop && b.friendly) for (const e of this.enemies) if (e.alive && e.state !== 'dying' && b.p.distanceTo(_b.set(e.pos.x, e.pos.y + 0.4, e.pos.z)) < e.r + 0.5) {
        const dmg = 32; e.hit(dmg, _a.copy(b.v).setY(0).normalize(), { knock: 6, stagger: 30 }); this.num(b.p, String(dmg), 'crit'); g.bus.emit('hit', { crit: true, dmg }); pop = true; break;
      }
      if (!pop && b.friendly && b.owner && b.owner.orbHit && b.owner.orbHit(b)) pop = true;
      if (pop) { b.dead = true; b.m.removeFromParent(); g.fx.burst(b.friendly ? 'magic' : 'gloom', b.p.x, b.p.y, b.p.z, 10, 3, { up: 0.3 }); g.bus.emit('pop'); }
    }
    this.orbs = this.orbs.filter(b => !b.dead);
  }
  // ---------- Bramble Line roots ----------
  updateRoots(dt) {
    const g = this.g;
    for (let i = this.rootQ.length - 1; i >= 0; i--) {
      const q = this.rootQ[i]; if (this.time < q.at) continue;
      this.rootQ.splice(i, 1);
      const y = g.era.groundAt(q.x, q.z);
      if (g.era.waterAt(q.x, q.z) > y + 1.2) continue;
      const m = new THREE.Mesh(this.rootGeo, this.rootMat); m.position.set(q.x, y, q.z); m.rotation.y = q.yaw + q.i * 1.7; m.castShadow = true; m.scale.set(1, 0.01, 1); g.scene.add(m);
      this.roots.push({ m, t: 0, y, life: 1.4 });
      g.fx.burst('dust', q.x, y + 0.2, q.z, 6, 2.6, { up: 0.6 }); g.fx.burst('leaf', q.x, y + 0.5, q.z, 3, 2.5, { up: 1 });
      g.cam.shake(0.05); g.bus.emit('root', { i: q.i });
      // everything standing there is thrown up
      const A = { hit: new Set() }, P = g.player;
      for (const e of this.enemies) {
        if (!e.alive || e.state === 'dying') continue;
        const d = Math.hypot(e.pos.x - q.x, e.pos.z - q.z); if (d > 1.9 + e.r * 0.6 || e.pos.y > y + 4) continue;
        this.strike(e, { dmg: 1.75, knock: 2, stagger: 45, launch: 8, stop: 0.04, shake: 0.1 }, _a.set(Math.sin(q.yaw), 0, Math.cos(q.yaw)));
      }
      if (this.boss && this.boss.alive) for (const t of this.boss.targets()) { const d = Math.hypot(t.pos.x - q.x, t.pos.z - q.z); if (d < 2 + t.r && !A.hit.has(t)) { A.hit.add(t); this.strike(t, { dmg: 1.4, knock: 0, stagger: 20, stop: 0.03, shake: 0.08 }, _a.set(0, 0, 1)); } }
    }
    for (const r of this.roots) {
      r.t += dt;
      const grow = r.t < 0.14 ? 1.15 * (1 - Math.pow(1 - r.t / 0.14, 3)) : r.t < 0.3 ? lerp(1.15, 1, (r.t - 0.14) / 0.16) : 1;
      const sink = smooth(r.life - 0.35, r.life, r.t);
      r.m.scale.set(1 + sink * 0.2, Math.max(0.01, grow), 1 + sink * 0.2); r.m.position.y = r.y - sink * 2.4;
      if (r.t > r.life) { r.dead = true; r.m.removeFromParent(); }
    }
    this.roots = this.roots.filter(r => !r.dead);
  }
  // ---------- loot ----------
  drop(e) {
    const g = this.g, [a, b] = e.K.amber, n = Math.round(rand(a, b + 0.99) - 0.49);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.amberGeo, this.amberMat); g.scene.add(m);
      const p = new V(e.pos.x, e.pos.y + 0.8, e.pos.z), ang = Math.random() * TAU, s = rand(1.5, 4);
      this.loot.push({ m, p, v: new V(Math.cos(ang) * s, rand(5, 8), Math.sin(ang) * s), t: 0, kind: 'amber', n: 1 });
    }
    if (e.K.drops) for (const [item, chance] of e.K.drops) if (Math.random() < chance) g.bus.emit('loot', { item, n: 1, at: e.pos.clone() });
  }
  updateLoot(dt) {
    const g = this.g, P = g.player;
    for (const L of this.loot) {
      L.t += dt;
      const target = _a.set(P.pos.x, P.pos.y + 0.7, P.pos.z);
      if (L.t > 0.6) { const d = target.clone().sub(L.p), dl = d.length(); L.v.lerp(d.setLength(Math.min(26, 6 + L.t * 14)), 1 - Math.exp(-7 * dt)); if (dl < 0.6) { L.dead = true; L.m.removeFromParent(); g.bus.emit('amber', { n: L.n }); g.fx.burst('ember', L.p.x, L.p.y, L.p.z, 3, 1.2); continue; } }
      else { L.v.y -= 22 * dt; const gy = g.era.groundAt(L.p.x, L.p.z) + 0.15; if (L.p.y < gy && L.v.y < 0) { L.p.y = gy; L.v.y *= -0.45; L.v.x *= 0.6; L.v.z *= 0.6; } }
      L.p.addScaledVector(L.v, dt); L.m.position.copy(L.p); L.m.rotation.y += dt * 6;
    }
    this.loot = this.loot.filter(L => !L.dead);
  }
  // ---------- numbers and bars over heads ----------
  num(p, text, cls = '') {
    if (!this.layer) return;
    const el = document.createElement('div'); el.className = 'dn ' + cls; el.textContent = text; this.layer.appendChild(el);
    this.nums.push({ el, p: p.clone(), t: 0, vx: rand(-0.7, 0.7), life: cls === 'slip' || cls === 'parry' ? 1.1 : 0.85 });
    if (this.nums.length > 40) { const n = this.nums.shift(); n.el.remove(); }
  }
  toScreen(p, out) {
    const cam = this.g.camera; _d.copy(p).project(cam);
    if (_d.z > 1) return null;
    out.x = (_d.x * 0.5 + 0.5) * innerWidth; out.y = (-_d.y * 0.5 + 0.5) * innerHeight; return out;
  }
  updateUI(dt) {
    const s = { x: 0, y: 0 };
    for (const n of this.nums) {
      n.t += dt; n.p.y += (1.8 - n.t * 2.4) * dt; n.p.x += n.vx * dt;
      const q = this.toScreen(n.p, s);
      if (!q || n.t > n.life) { n.dead = true; n.el.remove(); continue; }
      const pop = n.t < 0.12 ? 0.6 + n.t / 0.12 * 0.7 : 1.3 - Math.min(0.3, (n.t - 0.12) * 2);
      n.el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -50%) scale(${pop.toFixed(3)})`;
      n.el.style.opacity = (1 - smooth(n.life * 0.65, n.life, n.t)).toFixed(3);
    }
    this.nums = this.nums.filter(n => !n.dead);
    // small health bars over creatures that were hit lately (and over strong ones in a fight)
    const P = this.g.player, seen = new Set();
    for (const e of this.enemies) {
      if (!e.alive || e.state === 'dying') continue;
      const show = (e.lastHit && e.t - e.lastHit < 6) || (e.K.elite && e.aggro);
      if (!show) continue;
      const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d > 40) continue;
      const q = this.toScreen(_a.set(e.pos.x, e.pos.y + (ENEMY_TOP[e.kind] || 2) + 0.35, e.pos.z), s); if (!q) continue;
      let b = this.bars.get(e);
      if (!b) { b = document.createElement('div'); b.className = 'ebar' + (e.K.elite ? ' elite' : ''); b.innerHTML = (e.K.elite ? `<span>${e.K.name}</span>` : '') + '<i></i><b></b>'; this.layer.appendChild(b); this.bars.set(e, b); b._lag = 1; }
      const f = clamp(e.hp / e.maxHp, 0, 1); b._lag = Math.max(f, damp(b._lag, f, 3, dt));
      b.children[e.K.elite ? 1 : 0].style.width = (b._lag * 100).toFixed(1) + '%'; b.children[e.K.elite ? 2 : 1].style.width = (f * 100).toFixed(1) + '%';
      b.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`; b.style.opacity = clamp(1.6 - d / 25, 0, 1).toFixed(2);
      seen.add(e);
    }
    for (const [e, b] of this.bars) if (!seen.has(e)) { b.remove(); this.bars.delete(e); }
  }
  // ---------- each frame (after the hero moved) ----------
  // dt: the hero's time, wdt: the world's (slower during a Time Slip)
  update(dt, wdt) {
    const g = this.g, P = g.player, A = this.act;
    this.time += wdt; this.slipCd = Math.max(0, this.slipCd - dt); this.buffT = Math.max(0, this.buffT - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.slow = this.slowT > 0 ? lerp(1, 0.3, smooth(0, 0.35, this.slowT)) : 1;
    // the hero's swing hits
    if (A && A.M) { const M = A.M; if (A.u >= M.hit[0] && A.u <= M.hit[1]) this.sweep(A, M.reach, M.arc, { dmg: M.dmg, knock: M.knock, stagger: M.stagger, launch: M.launch, stop: M.stop, shake: M.shake, big: A.kind === 'l3' }); if (M.impact && A.u >= M.impact && !A.done.impact) { A.done.impact = true; const p = P.pos, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); g.fx.ring('dust', p.x + fx * 1.6, p.y + 0.1, p.z + fz * 1.6, 0.3, 12, 4, { vy: 0.6 }); g.fx.burst('leaf', p.x + fx * 1.6, p.y + 0.3, p.z + fz * 1.6, 6, 3, { up: 1 }); g.bus.emit('thud'); } }
    if (A && (A.kind === 'spin' || A.kind === 'air')) { if (A.u > 0.04 && A.u < 0.84) this.sweep(A, A.kind === 'spin' ? 3.2 + A.power * 0.9 : 2.7, 360, A.kind === 'spin' ? { dmg: (1.3 + 1.7 * A.power) * (1 + (P.spinK || 0)), knock: 8 + 5 * A.power, stagger: 25 + 45 * A.power, launch: A.power > 0.95 ? 7 : 2, stop: 0.06 + A.power * 0.04, shake: 0.12 + A.power * 0.25, big: A.power > 0.5 } : { dmg: 1.1, knock: 5, stagger: 14, stop: 0.05, shake: 0.08 }); }
    if (this.waveT !== undefined) { this.waveT += dt; const R = this.waveT * 13; const W = this.waveA || (this.waveA = { hit: new Set() }); for (const e of this.enemies) { if (!e.alive || W.hit.has(e)) continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < R && d < 6.5) { W.hit.add(e); this.strike(e, { dmg: 0.9, knock: 7, stagger: 20, stop: 0.02, shake: 0.05 }, _a.set(e.pos.x - P.pos.x, 0, e.pos.z - P.pos.z).normalize()); } } if (R > 6.5) { this.waveT = undefined; this.waveA = null; } }
    // the creatures
    for (const e of this.enemies) if (e.alive) e.update(wdt);
    this.enemies = this.enemies.filter(e => e.alive);
    for (const e of this.tokens) if (!e.alive) this.tokens.delete(e);
    // in a fight while something hunts the hero nearby
    let near = false; for (const e of this.enemies) if (e.aggro && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 30) { near = true; break; }
    if (this.boss && this.boss.alive && this.boss.awake) near = true;
    if (near) P.combatT = Math.max(P.combatT, 2.5);
    this.updateOrbs(wdt); this.updateRoots(wdt); this.updateLoot(dt); this.updateUI(dt);
  }
  // a creature was beaten
  onEnemyDown(e) { this.drop(e); this.g.bus.emit('enemyDown', e); }
  clear() {
    for (const e of this.enemies) e.remove(); this.enemies = []; this.tokens.clear();
    for (const b of this.orbs) b.m.removeFromParent(); this.orbs = [];
    for (const r of this.roots) r.m.removeFromParent(); this.roots = []; this.rootQ = [];
    for (const L of this.loot) L.m.removeFromParent(); this.loot = [];
    for (const n of this.nums) n.el.remove(); this.nums = []; for (const [, b] of this.bars) b.remove(); this.bars.clear();
    if (this.act) this.end();
  }
}
