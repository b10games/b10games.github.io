// Fighting. Every weapon has its own combo (left mouse), its own charged move (hold the right mouse, let go) and its own
// special (Q); they all share a spin in the air, a plunge from high up and a cut straight out of a dodge. The moves are
// timelines in movesets.js, how strong they are is in arms.js, what the elements do in elements.js, and the specials in
// specials.js; this file plays them and works out who is hit. How hits feel: the world freezes for a blink, the camera
// shakes, sparks fly in the colour of the element, numbers pop up, creatures flash and get knocked back. Dodging (Shift)
// at the very last moment is a Time Slip: time slows down for everything but Sprig, and the next hits are stronger.
// The first hit after changing weapons is a Switch Strike. The creatures take turns (only a couple attack at once),
// wisps throw orbs (which a swing knocks back at them) and brutes send out shockwaves (jump over them).
import { THREE, clamp, lerp, damp, smooth, TAU, glowMat, worldMat, tubeGeo, tint, merge, rand, wrapAngle } from '../core/engine.js';
import { MOVES, sampleKeys, styleOf, trailWins, edgeAhead } from './movesets.js';
import { armStats, ELEMENTS } from './arms.js';
import { Elements } from './elements.js';
import { Specials } from './specials.js';
import { SpellFX } from '../world/spellfx.js';

const V = THREE.Vector3, DR = Math.PI / 180;
const _a = new V(), _b = new V(), _t = new V(), _d = new V();
const ENEMY_TOP = { gloomling: 1.35, thornback: 2.4, murkwisp: 1.0, brute: 3.4 };
// the sparks of a hit for every element: their colour, and what else flies off
export const EL_FX = {
  none: { col: [3, 2.6, 1.9], kind: 'dust', k: 0.6 }, nature: { col: [2.2, 3.2, 1.4], kind: 'leaf', k: 1 }, fire: { col: [3.4, 1.7, 0.5], kind: 'ember', k: 1.6 }, ice: { col: [1.4, 2.6, 3.3], kind: 'splash', k: 1.2 },
  storm: { col: [3.2, 2.8, 1], kind: 'spark', k: 1 }, air: { col: [2, 3, 2.8], kind: 'leaf', k: 0.8 }, water: { col: [0.8, 2, 3.4], kind: 'splash', k: 1.4 }, earth: { col: [3, 1.9, 0.8], kind: 'dust', k: 0.8 },
  light: { col: [3.2, 2.7, 1.4], kind: 'gold', k: 1 }, sound: { col: [3.2, 1.4, 2.6], kind: 'magic', k: 0.8 }, time: { col: [1.4, 3.2, 2.3], kind: 'magic', k: 0.9 }, dark: { col: [2, 0.9, 3.3], kind: 'gloommote', k: 1.4 }
};
// a pose as movesets.js samples it, written by hand: the weapon (or right blade) here, the left one mirrored
const still = (turn, up, twist = 0, lean = 0, bob = 0, reach = 1, out = []) => { out[1] = turn; out[2] = up; out[3] = reach; out[4] = 0; out[5] = 0; out[6] = 0.72; out[7] = 0.5; out[8] = -turn; out[9] = up; out[10] = reach; out[11] = twist; out[12] = lean; out[13] = bob; return out; };

export class Combat {
  constructor(game) {
    this.g = game; this.enemies = []; this.tokens = new Set(); this.orbs = []; this.roots = []; this.rootQ = []; this.loot = [];
    this.hitstop = 0; this.slow = 1; this.slowT = 0; this.slipCd = 0; this.buffT = 0; this.time = 0;
    this.act = null; this.buffer = 0; this.rbuf = 0; this.comboI = 0; this.comboT = 0; this.airUsed = false; this.switchT = 0; this.healQ = 0;
    // (every weapon's special has its own waiting time, and they all count down together)
    this.cds = {}; const self = this; this.cd = { get special() { return self.cds[self.arm.id] || 0; }, set special(v) { self.cds[self.arm.id] = v; } };
    this.layer = game.layer !== undefined ? game.layer : document.getElementById('nums'); this.nums = []; this.bars = new Map();
    this.boss = null;
    this.veil = document.createElement('div'); this.veil.className = 'cflash'; this.dim = document.createElement('div'); this.dim.className = 'chush'; if (this.layer) this.layer.before(this.dim, this.veil);
    this.buildMeshes();
    this.sfx = new SpellFX(game); this.arm = armStats(game.prog || {}, 'sproutblade'); this.style = styleOf('sproutblade');
    this.elem = new Elements(this); this.spec = new Specials(this);
    this.refresh();
  }
  get specialMax() { return this.arm.cd; }
  // the numbers of the weapon in hand (after changing it, upgrading it or loading a game)
  refresh() { const P = this.g.player, id = P ? P.weaponId : 'sproutblade'; this.arm = armStats(this.g.prog || {}, id); this.style = styleOf(id); if (P) { P.armGuard = 1 - this.arm.guard; P.armRun = 1 + this.arm.run; } }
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
  canAttack(e) { if (this.spec.hushed(e)) return false; if (this.tokens.has(e)) return true; let melee = 0, ranged = 0; for (const o of this.tokens) (o.K && o.K.ranged ? ranged++ : melee++); return e.K.ranged ? ranged < 2 : melee < (e.K.elite ? 3 : 2); }
  claim(e) { this.tokens.add(e); }
  release(e) { this.tokens.delete(e); }
  // everything that can be hit right now (with a boss)
  targets() { const L = this.enemies.filter(e => e.alive && e.state !== 'dying'); return this.boss && this.boss.alive ? L.concat(this.boss.targets().filter(t => t.alive !== false)) : L; }
  near(x, z, r) { return this.targets().filter(e => Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.r * 0.8); }
  topOf(e) { return ENEMY_TOP[e.kind] || e.top || (e.K && e.K.top) || 2; }
  camF() { return this.g.cam.forward2(new V()); }
  // stands there seeing stars (t seconds)
  daze(e, t) { if (e.kind === 'boss' || !e.alive || e.state === 'dying') return; if (e.K.elite) t *= 0.55; if (e.state === 'stunned' && (e.dizzy || 0) - e.st > t) return; e.state = 'stunned'; e.st = 0; e.dizzy = t; e.aggro = true; this.release(e); }
  dance(e, t) { this.daze(e, t); if (e.state === 'stunned') e.danceT = e.dizzy; }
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
    return { kind, t: 0, u: 0, pu: 0, hit: new Set(), lockMove: true, moveK: 0.1, done: {},
      pose: { h0: new V(), h1: new V(), twist: 0, lean: 0, bob: 0, snap: true, trail: 0, wq: new THREE.Quaternion(), wq2: new THREE.Quaternion(), tan: new V(0, 0, 1), tan2: new V(0, 0, 1) },
      cancel: () => this.end() };
  }
  // o: { power (of a charged move), ci (its place in the combo) }
  start(kind, o = {}) {
    if (this.act) this.end();
    const g = this.g, P = g.player, arm = this.arm, A = this.newAction(kind), M = MOVES[kind], buff = this.buffT > 0 ? 1.2 : 1;
    if (M) {
      const long = !!M.line || !!M.heavy, { yaw, target } = this.aim(long ? 9 : 6.5, M.line ? 50 : 70), pw = o.power ?? 1;
      A.M = M; A.face = yaw; A.target = target; A.dur = M.dur / (arm.speed * buff); A.power = pw; A.ci = o.ci ?? 0; A.last = !M.heavy && o.ci === this.style.combo.length - 1;
      A.wins = M.hits || [M.hit]; A.sets = A.wins.map(() => new Set()); A.reach = (M.reach + arm.reach) * arm.reachK * (M.heavy ? 0.85 + 0.15 * pw : 1); A.dmgK = M.heavy ? 0.45 + 0.55 * pw : 1;
      if (M.heavy) A.superArmor = pw > 0.5; if (M.grav !== undefined) A.grav = M.grav;
      // in time with the beat of a weapon of sound (measured when the button went down)
      A.beat = arm.element === 'sound' && !!this.clickBeat; if (A.beat) { this.sfx.ring(P.pos.x, P.pos.y, P.pos.z, { r: 2.4, color: '#ffd0f0', life: 0.3 }); g.bus.emit('onBeat'); }
      // close the gap to a creature a little further away (a run right through goes its whole length)
      if (M.lunge) { let dist = M.lunge[2] * (M.heavy ? 0.5 + 0.5 * pw : 1); if (target && !M.through) { const d = Math.hypot(target.pos.x - P.pos.x, target.pos.z - P.pos.z) - target.r; dist = clamp(d - A.reach * 0.6, 0, dist + 3); } A.lungeDist = dist; }
      g.bus.emit('swing', { kind, heavy: !!M.big, power: M.heavy ? pw : 0, family: arm.family, id: arm.id, ci: A.ci });
    } else if (kind === 'charge') { A.charge = 0; A.moveK = this.style.wind === 'whirl' ? 0.5 : 0.32; A.face = this.aim().yaw; A.fxT = 0; A.hv = MOVES[this.style.heavy] || null; A.wh = 0; A.whT = 0.3; A.k = []; A.canDodge = true; if (this.style.wind === 'whirl') A.superArmor = true; }
    else if (kind === 'spin') { A.power = o.power || 0; A.dur = (0.44 + A.power * 0.12) / Math.min(1.25, arm.speed * buff); A.spun = 0; A.total = TAU * (A.power > 0.95 ? 1.5 : 1); A.holdYaw = true; A.superArmor = A.power > 0.5; A.k = []; A.beat = false; g.bus.emit('swing', { kind, heavy: true, power: A.power, family: arm.family, id: arm.id }); }
    else if (kind === 'air') { A.dur = 0.38; A.spun = 0; A.total = TAU; A.holdYaw = true; A.grav = 0.15; P.vel.y = Math.max(P.vel.y, 3.2); this.airUsed = true; A.lockMove = false; A.k = []; g.bus.emit('swing', { kind, family: arm.family, id: arm.id }); }
    else if (kind === 'plunge') { A.phase = 'rise'; A.fromY = P.pos.y; A.superArmor = true; A.face = this.aim(10, 50).yaw; A.k = []; if (P.mode === 'glide') P.mode = 'air'; g.bus.emit('swing', { kind: 'plunge', family: arm.family, id: arm.id }); }
    else if (kind === 'special') { A.face = this.aim(13, 40).yaw; this.cd.special = arm.cd; this.act = A; g.bus.emit('special', { kind: arm.id === 'sproutblade' ? 'bramble' : arm.id, id: arm.id, evo: arm.evolved }); this.spec.begin(A); }
    this.act = A; P.combatT = Math.max(P.combatT, 5); P.inCombat = true;
    return A;
  }
  end() {
    const P = this.g.player, A = this.act;
    if (A && A.kind === 'charge') this.glow(0); if (A && A.sp) this.spec.stop(A);
    this.act = null; P.action = null; P.pose = null; P.wield.dashing = false;
  }
  glow(k) { this.g.player.wield.glow(k); }
  // ---------- the weapons on the keys 1-3 and the mouse wheel ----------
  toSlot(i) {
    const g = this.g, S = g.prog, id = S.slots && S.slots[i]; if (!id) return false; if (id === g.player.weaponId) { g.bus.emit('notReady', { kind: 'slot', i, same: true }); return false; }
    if (this.act && this.act.sp) return false; if (this.act) this.end();
    S.weapon = id; g.player.setWeapon(id); this.switchT = 2; this.comboT = 0; g.bus.emit('weaponSwitch', { id, i }); return true;
  }
  // (from the journal: no swing, just the change)
  equip(id) { if (this.act) this.end(); this.g.prog.weapon = id; this.g.player.setWeapon(id, true); this.switchT = 0; this.comboT = 0; }
  nextSlot(d) { const S = this.g.prog, L = S.slots || [], n = L.length, at = Math.max(0, L.indexOf(this.g.player.weaponId)); for (let k = 1; k < n; k++) { const i = (at + d * k + n * 2) % n; if (L[i]) return this.toSlot(i); } return false; }
  // the whole input side (called before the hero moves)
  heroInput(dt) {
    const g = this.g, P = g.player, I = g.input;
    const ctl = g.state === 'play' && P.mode !== 'ko' && !P.lock && P.mode !== 'swim' && !g.talking && !P.ride;
    for (const id in this.cds) this.cds[id] = Math.max(0, this.cds[id] - dt);
    this.comboT = Math.max(0, this.comboT - dt); this.switchT = Math.max(0, this.switchT - dt);
    if (ctl && I.mhit[0]) { this.buffer = 0.25; this.clickBeat = this.elem.onBeat(); } else this.buffer = Math.max(0, this.buffer - dt);
    if (ctl && I.mhit[2]) this.rbuf = 0.4; else this.rbuf = Math.max(0, this.rbuf - dt);
    if (P.ground) this.airUsed = false;
    if (P.mode === 'swim' || P.mode === 'ko' || P.ride) { if (this.act) this.end(); }
    if (ctl && !(this.g.riding && this.g.riding.picking)) { for (let i = 0; i < 3; i++) if (I.pressed('Digit' + (i + 1))) this.toSlot(i); if (I.wheel) this.nextSlot(I.wheel > 0 ? 1 : -1); }
    if (this.act) this.step(this.act, dt, ctl);
    if (!this.act && ctl && P.mode !== 'dash') {
      const above = P.pos.y - P.groundHeight(P.pos.x, P.pos.z, P.pos.y + 0.1);
      if (this.buffer > 0) {
        this.buffer = 0;
        if (!P.ground && above > 2.4) this.start('plunge');
        else if (!P.ground && !this.airUsed) this.start('air');
        else if (P.ground || above < 0.6) { if (P.sinceDash < 0.28 && this.comboT <= 0) this.start(this.style.dash, { ci: 0 }); else { const i = this.comboT > 0 ? this.comboI : 0; this.start(this.style.combo[i], { ci: i }); } }
      } else if (this.rbuf > 0 && I.mb[2] && P.ground && P.tired <= 0) { this.rbuf = 0; this.start('charge'); }
      else if (I.pressed('KeyQ') && this.locked) { g.bus.emit('notReady', { kind: 'special' }); g.hud.toast('Your Sproutblade is still asleep. Ask <b>Bramble</b> at the smithy to wake it.', '#9bd768'); }
      else if (I.pressed('KeyQ') && this.cd.special <= 0 && P.ground) this.start('special');
      else if (I.pressed('KeyQ') && this.cd.special > 0) g.bus.emit('notReady', { kind: 'special' });
    }
    P.action = this.act; P.pose = this.act ? this.act.pose : P.lock ? P.pose : null;      // (whoever holds Sprig still also says how Sprig sits)
  }
  // (only the Sproutblade has to be woken by Bramble first)
  get locked() { return this.arm.id === 'sproutblade' && !this.g.prog.flags.bramble; }
  // how far a timeline has turned Sprig round by now
  spinAt(M, u) {
    const [s0, s1] = M.spin; let s = clamp((u - s0) / (s1 - s0), 0, 1);
    if (M.ticks) { const q = s * M.ticks, i = Math.min(M.ticks - 1, Math.floor(q)), f = Math.min(1, (q - i) * 2); return (i + 1 - Math.pow(1 - f, 3)) / M.ticks; }
    return s * (1.4 - 0.4 * s);
  }
  step(A, dt, ctl) {
    const g = this.g, P = g.player, I = g.input, M = A.M, W = P.wield;
    A.t += dt;
    if (A.sp) { this.spec.step(A, dt); return; }
    if (M) {
      const u = A.u = A.t / A.dur, w0 = A.wins[0][0], w1 = A.wins[A.wins.length - 1][1];
      // keep turning towards a target that moves (while winding up)
      if (A.target && A.target.alive && u < w0) A.face = Math.atan2(A.target.pos.x - P.pos.x, A.target.pos.z - P.pos.z);
      // a turn on the spot
      let turn = 0;
      if (M.spin) {
        const [s0, s1, n] = M.spin;
        if (u >= s0 && !A.spinning && !A.spunOut) { A.spinning = true; A.holdYaw = true; A.spun = 0; A.total = Math.sign(n) * TAU * Math.max(1, Math.round(Math.abs(n))) + wrapAngle(A.face - P.yaw); }
        else if (u < s0 && Math.abs(Math.abs(n) - 1.25) < 0.01) { A.face0 = A.face; A.lead = Math.sign(n) * -TAU * 0.25; }
        if (A.spinning) { const a = this.spinAt(M, u) * A.total; turn = (a - A.spun) / Math.max(dt, 1e-3); P.yaw += a - A.spun; A.spun = a; if (u >= s1) { A.spinning = false; A.spunOut = true; A.holdYaw = false; } }
      }
      const k = sampleKeys(M.K, Math.min(1, u), A.k || (A.k = [])), k2 = edgeAhead(M, u, k, sampleKeys(M.K, Math.min(1, u + 0.03), A.k2 || (A.k2 = [])));
      W.pose(A.pose, k, k2, turn);
      A.pose.trail = trailWins(M).some(w => u >= w[0] && u < w[1]) ? M.hand || 3 : 0; A.swinging = u < Math.min(0.97, w1 + 0.12);
      W.dashing = !!M.streak && u > M.lunge[0] && u < M.lunge[1];
      // a step forward with the swing (and a hop with the big ones, coming down in time for the blow)
      const fwd = _t.set(Math.sin(M.spin ? A.face : P.yaw), 0, Math.cos(M.spin ? A.face : P.yaw));
      if (M.lunge) { const [l0, l1] = M.lunge; if (u >= l0 && u <= l1 && A.lungeDist > 0) A.drive = fwd.clone().multiplyScalar(A.lungeDist / (A.dur * (l1 - l0))); else A.drive = u > l1 && u < l1 + 0.12 ? fwd.clone().multiplyScalar(1.5) : null; }
      if (M.hop) { if (u >= M.hop[0] && !A.done.hop) { A.done.hop = true; P.vel.y = M.hop[1]; P.ground = false; } if (M.impact && u > lerp(M.hop[0], M.impact, 0.66)) A.grav = 3.2; }
      A.wins.forEach((w, i) => { if (u >= w[0] && !A.done['w' + i]) { A.done['w' + i] = true; g.bus.emit('whoosh', { kind: A.kind, big: !!M.big, family: this.arm.family, id: this.arm.id, i }); } });
      A.canDodge = u < w0 * 0.7 || u > w1 + 0.04;
      // the next swing of the combo (or a charge) can start early
      const open = M.open ?? 0.94;
      if (u >= open && ctl) {
        const next = M.heavy ? -1 : A.ci + 1;
        if (this.buffer > 0 && next > 0 && next < this.style.combo.length) { this.buffer = 0; this.start(this.style.combo[next], { ci: next }); return; }
        if (this.rbuf > 0 && I.mb[2] && P.ground && P.tired <= 0) { this.rbuf = 0; this.start('charge'); return; }
      }
      if (u >= 1) { const next = M.heavy ? 0 : A.ci + 1, more = !M.heavy && next < this.style.combo.length; this.end(); this.comboI = more ? next : 0; this.comboT = more ? 0.34 : 0; }
      return;
    }
    switch (A.kind) {
      case 'charge': {
        const arm = this.arm, whirl = this.style.wind === 'whirl', c = A.charge = Math.min(1, A.charge + dt / (0.85 / arm.charge)), wob = c >= 1 ? Math.sin(A.t * 40) * 2 : 0;
        if (whirl) {
          // the weapon goes round and round: a hammer takes Sprig with it, a staff or a bell whirls overhead
          const sp = (7 + c * 7) * arm.speed; A.wh += sp * dt; A.whT -= dt; A.swinging = true;
          if (arm.family === 'hammer') { A.holdYaw = true; P.yaw += sp * dt; W.pose(A.pose, still(-94, 2 + c * 6, 0, 0.12, -0.07, 1.05, A.k), null, sp); }
          else { const a = A.wh / DR; still(a, arm.family === 'bell' ? 24 : 9, 0, 0.05, 0.03, 1, A.k); if (arm.family === 'bell') { A.k[3] = 0.7; A.k[4] = 0.75; A.k[5] = -0.12; A.k[6] = 1.36; A.k[7] = 0.1; } else { A.k[4] = 1; A.k[5] = -0.02; A.k[6] = 1.42; A.k[7] = 0.05; } W.pose(A.pose, A.k, null, sp); A.face = this.aim().yaw; }
          A.pose.trail = 3;
          if (A.whT <= 0) { A.whT = TAU / sp * 0.5; A.hit = new Set(); this.sweep(A, (arm.family === 'bell' ? 3.8 : 3) * arm.reachK, 360, { A, dmg: 0.32, knock: 4, stagger: 12, stop: 0.025, shake: 0.05, half: true }); g.bus.emit('whoosh', { kind: 'whirl', family: arm.family, id: arm.id, c }); }
        } else {
          A.face = this.aim().yaw;
          if (A.hv) { sampleKeys(A.hv.K, 0, A.k); A.k[1] += wob; A.k[8] -= wob; A.k[13] -= c * 0.03; } else still(-150 + wob, -22, -0.78, 0.28, -0.08 - c * 0.04, 1, A.k);
          W.pose(A.pose, A.k, A.hv ? edgeAhead(A.hv, -1, A.k, A.k2 || (A.k2 = A.k.slice())) : null); A.pose.trail = 0;
        }
        this.glow(c);
        A.fxT -= dt;
        if (A.fxT <= 0) {
          A.fxT = 0.035; const E = EL_FX[arm.element];
          const a = Math.random() * TAU, r = 1.4 + Math.random() * 0.6, p = P.pos, t = W.tip;
          const sx = p.x + Math.cos(a) * r, sy = p.y + 0.3 + Math.random() * 1.4, sz = p.z + Math.sin(a) * r;
          g.fx.one('magic', sx, sy, sz, (t.x - sx) * 2.4, (t.y - sy) * 2.4, (t.z - sz) * 2.4, { life: 0.42, col: c >= 1 ? [3, 3, 1.6] : E.col, scale: 0.7 });
        }
        if (c >= 1 && !A.done.full) { A.done.full = true; g.fx.burst('magic', W.tip.x, W.tip.y, W.tip.z, 14, 2.5, { col: [3, 3, 1.4] }); g.bus.emit('charged'); }
        if (!I.mb[2] || !ctl) { const power = A.charge; P.useSt(12); if (this.style.heavy === 'spin') { this.start('spin', { power }); this.glow(power > 0.95 ? 0.6 : 0.2); } else { this.clickBeat = this.elem.onBeat(); this.start(this.style.heavy, { power }); this.glow(power > 0.95 ? 0.6 : 0.2); A.gl = 1; } }
        break;
      }
      case 'spin': case 'air': {
        const u = A.u = A.t / A.dur;
        const s = smooth(0.04, 0.78, u), turn = s * A.total - A.spun; A.spun += turn; P.yaw += turn;
        W.pose(A.pose, still(-96, A.kind === 'air' ? -5 : 4, 0, A.kind === 'air' ? 0.15 : 0.2, A.kind === 'spin' ? -0.06 : 0, this.style.hands === 'fists' ? 1.7 : 1, A.k), null, turn / Math.max(dt, 1e-3));
        A.pose.trail = u > 0.04 && u < 0.84 ? 3 : 0; A.swinging = u < 0.9;
        if (A.kind === 'spin' && u > 0.3 && A.power > 0.95 && !A.done.wave) {
          // a full charge sends a ring out from the blade
          A.done.wave = true; const p = P.pos, E = EL_FX[this.arm.element];
          g.fx.ring(E.kind === 'dust' ? 'leaf' : E.kind, p.x, p.y + 0.6, p.z, 0.8, 26, 11, { vy: 0.6 }); g.fx.ring('magic', p.x, p.y + 0.5, p.z, 0.6, 30, 12, { vy: 0.2, col: E.col });
          this.sfx.ring(p.x, p.y, p.z, { r: 6.5, color: ELEMENTS[this.arm.element].color, life: 0.45 }); g.cam.shake(0.25); this.spec.wave(p, { R: 6.5, T: 0.5, dmg: 0.9, knock: 7, stagger: 20 });
        }
        if (u >= 1) { const sp = A.kind === 'spin'; this.end(); if (sp) this.glow(0); }
        break;
      }
      case 'plunge': {
        // (a hammer or a bell comes down from over the head, everything else point first)
        const over = this.arm.family === 'hammer' || this.arm.family === 'bell', tw = this.style.hands === 'pair' || this.style.hands === 'fists' ? -12 : 0; A.swinging = A.phase !== 'land';
        if (A.phase === 'rise') {
          A.fall = 4; W.pose(A.pose, still(tw, 150, 0, -0.35, 0.1, 1, A.k), null);
          if (A.t > 0.14) { A.phase = 'fall'; A.t = 0; }
        } else if (A.phase === 'fall') {
          A.fall = -32; W.pose(A.pose, still(tw, over ? 158 : -86, 0, over ? -0.2 : 0.22, 0, 1, A.k), null); A.pose.trail = 3;
          if (P.ground) { A.phase = 'land'; A.t = 0; A.fall = undefined; this.impact(A); }
          else if (A.t > 3) this.end();
        } else if (A.phase === 'land') {
          W.pose(A.pose, still(tw, over ? -52 : -70, 0, 0.55, -0.16, 1, A.k), null); A.pose.trail = over && A.t < 0.08 ? 3 : 0;
          if (A.t > 0.34) this.end();
        }
        break;
      }
    }
  }
  // ---------- hits ----------
  // swing at everything around: within reach, inside the arc ahead (360 = all round; o.line: a thrust this wide)
  sweep(A, reach, arc, o, set = A.hit) {
    const g = this.g, P = g.player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), ca = Math.cos(arc / 2 * DR);
    const inside = (dx, dz, d, r) => o.line ? Math.abs(dx * fz - dz * fx) < o.line + r && dx * fx + dz * fz > -0.4 - r && dx * fx + dz * fz - r < reach || d < 0.7 + r * 0.6 : arc >= 360 || d <= 0.9 + r * 0.5 || (dx * fx + dz * fz) / d >= ca;
    for (const e of this.targets()) {
      if (set.has(e)) continue;
      const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d - e.r > reach) continue;
      const ey = e.pos.y + this.topOf(e) * 0.45;
      if (Math.abs(ey - (P.pos.y + 0.6)) > 1.9 + e.r * 0.8 + (o.tall || 0)) continue;
      if (!inside(dx, dz, d, e.r)) continue;
      set.add(e);
      this.strike(e, o, d > 1e-3 ? new V(dx / d, 0, dz / d) : new V(fx, 0, fz));
    }
    // knock orbs back at whoever threw them
    if (o.parry !== false) for (const b of this.orbs) {
      if (b.friendly) continue;
      const dx = b.p.x - P.pos.x, dz = b.p.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > reach + 0.6 || Math.abs(b.p.y - P.pos.y - 0.7) > 2) continue;
      if (!inside(dx, dz, d, 0.5)) continue;
      b.friendly = true; b.life = 3; b.m.material = this.orbFriend; b.halo.visible = false; b.power = this.arm.id === 'skillet' ? 2 : 1;
      const t = b.owner && b.owner.alive ? (b.owner.aimAt || b.owner.pos) : null;
      if (t) b.v.set(t.x - b.p.x, t.y + 0.3 - b.p.y, t.z - b.p.z).setLength(20); else b.v.set(fx * 20, 2, fz * 20);
      this.hitstop = Math.max(this.hitstop, 0.07); g.cam.shake(0.12);
      g.fx.burst('spark', b.p.x, b.p.y, b.p.z, 16, 6, { col: [2, 3, 1.2] });
      this.num(b.p, 'PARRY!', 'parry'); g.bus.emit('parry');
    }
  }
  // one blow. o: { dmg (x the weapon's), knock, stagger, launch, stop, shake, big, A (the move), half (counts half for the
  // element: many small hits) }
  strike(e, o, dir) {
    const g = this.g, P = g.player, arm = this.arm, E = EL_FX[arm.element], air = arm.element === 'air' ? arm.elementK : 0;
    const crit = this.spec.quiet || Math.random() < arm.crit + (this.buffT > 0 ? 0.25 : 0), sw = this.switchT > 0 && !o.half;
    let dmg = arm.dmg * o.dmg * rand(0.92, 1.08) * (P.dmgK || 1) * (this.buffT > 0 ? 1.5 : 1) * (crit ? 1.6 : 1) * (sw ? 1.3 : 1) * this.elem.before(e, o.A, arm);
    if (e.resist && e.resist[arm.element]) dmg *= e.resist[arm.element];
    dmg = Math.max(1, Math.round(dmg));
    let knock = o.knock || 0, launch = o.launch || 0; if (air) { if (knock > 0) knock *= 1 + 0.35 * air; launch += (e.kind === 'boss' ? 0 : 3) * air * (o.half ? 0.5 : 1); }
    const ok = e.hit(dmg, dir, { knock, stagger: (o.stagger || 0) * arm.stagger, launch: launch || undefined, element: arm.element });
    if (!ok) return false;
    const did = e.lastDmg ?? dmg, top = this.topOf(e);
    const hp = new V(e.pos.x - dir.x * e.r * 0.7, e.pos.y + top * 0.5, e.pos.z - dir.z * e.r * 0.7);
    this.hitstop = Math.max(this.hitstop, o.stop ?? 0.05);
    g.cam.shake(o.shake ?? 0.07);
    const n = o.half ? 0.5 : 1;
    g.fx.burst('spark', hp.x, hp.y, hp.z, Math.round((crit ? 18 : 10) * n), crit ? 7 : 5, { col: crit ? [3.2, 2.6, 1] : E.col });
    g.fx.burst(E.kind, hp.x, hp.y, hp.z, Math.round((crit ? 5 : 3) * n), 3, { up: 0.6, scale: E.k });
    if (e.kind !== 'boss') g.fx.burst('gloom', hp.x, hp.y, hp.z, Math.round(3 * n), 1.5, { up: 0.3 });
    this.num(_t.copy(hp).setY(hp.y + 0.4), String(did), crit ? 'crit' : o.big ? 'big' : o.half ? 'small' : '');
    g.bus.emit('hit', { crit, dmg: did, big: !!o.big, kind: e.kind, el: arm.element, family: arm.family, id: arm.id, half: !!o.half });
    if (sw) { this.switchT = 0; this.num(_t.copy(hp).setY(hp.y + 1.1), 'SWITCH STRIKE!', 'parry', ELEMENTS[arm.element].color); this.sfx.flash(hp.x, hp.y, hp.z, ELEMENTS[arm.element].color, 2.4); g.bus.emit('switchStrike'); }
    if (arm.leech && !o.half) this.heal(arm.leech, 'quiet');
    this.spec.record(e, did); this.elem.hit(e, { dmg: did, dir, p: hp, half: !!o.half });
    // awakened: the last blow of the combo lets the element burst out
    if (arm.awake && o.A && o.A.last && !o.A.done.burst) { o.A.done.burst = true; this.burst(hp, e); }
    return true;
  }
  burst(p, from) {
    const g = this.g, arm = this.arm, E = EL_FX[arm.element], c = ELEMENTS[arm.element].color, y = g.era.groundAt(p.x, p.z); this.sfx.flash(p.x, p.y, p.z, c, 4.2); this.sfx.ring(p.x, Math.abs(y - p.y) < 4 ? y : p.y - 1, p.z, { r: 3.7, color: c, life: 0.42 });
    g.fx.burst(E.kind, p.x, p.y, p.z, 16, 6, { up: 0.6, scale: E.k * 1.3 }); g.fx.burst('magic', p.x, p.y, p.z, 16, 6, { col: E.col }); g.cam.shake(0.18); g.bus.emit('awakened', { el: arm.element, at: p });
    for (const e of this.near(p.x, p.z, 3.3)) { if (Math.abs(e.pos.y - p.y) > 4) continue; this.dot(e, arm.dmg * 0.6, arm.element, 'big', null, { knock: 2, stagger: 14 }); if (e !== from) this.elem.hit(e, { dmg: arm.dmg * 0.6, dir: null, p: e.pos.clone().setY(e.pos.y + 0.7), quiet: arm.element === 'storm' || arm.element === 'time' }); }
  }
  // harm without a blow (burning, lightning leaping on, an echo): its number has the colour of the element
  dot(e, dmg, el, cls = '', dir = null, o = {}) {
    if (!e || !e.alive || e.state === 'dying') return false; const g = this.g, P = g.player;
    let d = dmg * (P.dmgK || 1) * (this.buffT > 0 ? 1.25 : 1) * this.elem.weak(e); if (e.resist && e.resist[el]) d *= e.resist[el]; d = Math.max(1, Math.round(d));
    if (!e.hit(d, dir, { knock: o.knock || 0, stagger: o.stagger || 0, launch: o.launch, element: el, soft: !cls && !o.knock })) return false; const did = e.lastDmg ?? d;
    this.num(_t.set(e.pos.x + rand(-0.3, 0.3), e.pos.y + this.topOf(e) * 0.75 + rand(0, 0.4), e.pos.z + rand(-0.3, 0.3)), String(did), 'dot ' + cls, ELEMENTS[el] ? ELEMENTS[el].color : undefined); this.spec.record(e, did); return true;
  }
  // health back ('quiet': no number, it adds up)
  heal(n, how) {
    const P = this.g.player; if (P.mode === 'ko' || !(n > 0)) return; this.healQ += n; const k = Math.floor(this.healQ); if (k < 1) return; this.healQ -= k; if (P.hp >= P.maxHp) return;
    P.hp = Math.min(P.maxHp, P.hp + k); if (how !== 'quiet') { this.num(_t.set(P.pos.x, P.pos.y + 1.7, P.pos.z), '+' + k, 'heal'); this.g.fx.burst('heal', P.pos.x, P.pos.y + 0.7, P.pos.z, 10, 1.6, { up: 1 }); this.g.bus.emit('healed', { n: k }); }
  }
  // the timeline moves: every window of a swing hits anew (a window is never skipped, however slow the computer)
  moveHits(A) {
    const M = A.M, P = this.g.player, u = A.u, pu = A.pu, arm = this.arm;
    A.wins.forEach((w, i) => {
      if (u < w[0] || pu > w[1]) return; const L = (i === A.wins.length - 1 && M.last) || {}, m = (L.dmg ?? M.dmg) * A.dmgK * (A.last ? 1 + arm.last : 1);
      this.sweep(A, A.reach, M.arc, { A, dmg: m, knock: L.knock ?? M.knock, stagger: M.stagger, launch: L.launch ?? M.launch, stop: M.stop, shake: M.shake, big: !!M.big || !!L.dmg, line: M.line, half: A.wins.length > 2 }, A.sets[i]);
    });
    if (M.impact && u >= M.impact && !A.done.impact) {
      A.done.impact = true; const g = this.g, p = P.pos, at = M.at || 1.6, x = p.x + Math.sin(P.yaw) * at, z = p.z + Math.cos(P.yaw) * at, gy = g.era.groundAt(x, z), y = Math.abs(gy - p.y) < 3 ? gy : p.y, E = EL_FX[arm.element], c = arm.element === 'none' ? '#ffd8a0' : ELEMENTS[arm.element].color;
      g.fx.ring('dust', x, y + 0.1, z, 0.3, M.ring ? 22 : 12, M.ring ? 7 : 4, { vy: 0.6 }); g.fx.burst(E.kind, x, y + 0.3, z, M.ring ? 10 : 6, 3.4, { up: 1, scale: E.k }); this.elem.finish(x, y, z, P.yaw, !!M.ring);
      if (M.ring) {
        const R = M.ring * (0.7 + 0.3 * A.power); this.sfx.crack(x, y, z, { r: R * 0.8, color: c }); this.sfx.ring(x, y, z, { r: R, color: c, life: 0.36 }); g.cam.shake(M.shake * 0.6);
        for (const e of this.near(x, z, R)) { if (Math.abs(e.pos.y - y) > 2.5 || A.sets.some(s => s.has(e))) continue; A.sets[0].add(e); this.strike(e, { A, dmg: M.dmg * 0.45 * A.dmgK, knock: 6, stagger: M.stagger * 0.5, launch: 4, stop: 0.03, shake: 0.05 }, new V(e.pos.x - x, 0, e.pos.z - z).normalize()); }
        g.bus.emit('slam', { hero: true, small: true, family: arm.family });
      } else g.bus.emit('thud');
    }
    A.pu = u;
  }
  impact(A) {
    const g = this.g, P = g.player, p = P.pos, h = Math.max(0, A.fromY - p.y), arm = this.arm, big = arm.family === 'hammer' || arm.family === 'great' || arm.family === 'bell', R = 3.9 * (big ? 1.2 : 1), E = EL_FX[arm.element], c = arm.element === 'none' ? '#ffd8a0' : ELEMENTS[arm.element].color;
    this.sweep(A, R, 360, { A, dmg: 2.1 + Math.min(1, h / 10), knock: 10, stagger: 45, launch: 7, stop: 0.1, shake: 0.45, big: true, parry: false });
    g.fx.ring('dust', p.x, p.y + 0.15, p.z, 0.8, 26, 9, { vy: 0.8 });
    g.fx.ring(E.kind === 'dust' ? 'leaf' : E.kind, p.x, p.y + 0.3, p.z, 0.6, 16, 7, { vy: 2, scale: E.k });
    g.fx.ring('magic', p.x, p.y + 0.2, p.z, 0.5, 22, 10, { vy: 0.4, col: E.col }); this.sfx.crack(p.x, p.y, p.z, { r: R * 0.8, color: c }); this.sfx.ring(p.x, p.y, p.z, { r: R * 1.1, color: c, life: 0.35 });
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
        const dmg = 32 * (b.power || 1); e.hit(dmg, _a.copy(b.v).setY(0).normalize(), { knock: 6, stagger: 30 }); this.num(b.p, String(dmg), 'crit'); g.bus.emit('hit', { crit: true, dmg }); pop = true; break;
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
      const q = this.rootQ[i]; if (!q || this.time < q.at) continue; // (a root that ends a fight clears them all)
      this.rootQ.splice(i, 1);
      const y = g.era.groundAt(q.x, q.z);
      if (g.era.waterAt(q.x, q.z) > y + 1.2 || (g.era.killY !== undefined && y < g.era.killY)) continue;
      const m = new THREE.Mesh(this.rootGeo, this.rootMat); m.position.set(q.x, y, q.z); m.rotation.y = q.yaw + q.i * 1.7; m.castShadow = true; m.scale.set(1, 0.01, 1); g.scene.add(m);
      this.roots.push({ m, t: 0, y, life: 1.4 });
      g.fx.burst('dust', q.x, y + 0.2, q.z, 6, 2.6, { up: 0.6 }); g.fx.burst('leaf', q.x, y + 0.5, q.z, 3, 2.5, { up: 1 });
      g.cam.shake(0.05); g.bus.emit('root', { i: q.i });
      // everything standing there is thrown up (each creature a few times at most)
      for (const e of this.targets()) {
        const boss = e.kind === 'boss', d = Math.hypot(e.pos.x - q.x, e.pos.z - q.z); if (d > (boss ? 2 + e.r : 1.9 + e.r * 0.6) || e.pos.y > y + 4) continue;
        const n = q.hits ? q.hits.get(e) || 0 : 0; if (q.hits && n >= q.max + (boss ? 2 : 0)) continue; if (q.hits) q.hits.set(e, n + 1);
        this.strike(e, boss ? { dmg: 1.4, knock: 0, stagger: 20, stop: 0.03, shake: 0.08 } : { dmg: 1.75, knock: 2, stagger: 45, launch: 8, stop: 0.04, shake: 0.1 }, new V(Math.sin(q.yaw), 0, Math.cos(q.yaw)));
      }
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
    const g = this.g, [a, b] = e.K.amber, n = Math.round(rand(a, b + 0.99) - 0.49), luck = 1 + this.arm.luck;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.amberGeo, this.amberMat); g.scene.add(m);
      const p = new V(e.pos.x, e.pos.y + 0.8, e.pos.z), ang = Math.random() * TAU, s = rand(1.5, 4);
      this.loot.push({ m, p, v: new V(Math.cos(ang) * s, rand(5, 8), Math.sin(ang) * s), t: 0, kind: 'amber', n: 1 });
    }
    if (e.K.drops) for (const [item, chance] of e.K.drops) if (Math.random() < chance * luck) g.bus.emit('loot', { item, n: 1, at: e.pos.clone() });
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
  num(p, text, cls = '', color) {
    if (!this.layer) return;
    const el = document.createElement('div'); el.className = 'dn ' + cls; el.textContent = text; if (color) el.style.color = color; this.layer.appendChild(el);
    this.nums.push({ el, p: p.clone(), t: 0, vx: rand(-0.7, 0.7), life: cls === 'slip' || cls === 'parry' ? 1.1 : 0.85 });
    if (this.nums.length > 48) { const n = this.nums.shift(); n.el.remove(); }
  }
  // the whole picture flashes in a colour for a moment, or dims at the edges for as long as something lasts
  screen(color, a = 0.5, t = 0.3) { const v = this.veil; v.style.transition = 'none'; v.style.background = color; v.style.opacity = a; void v.offsetWidth; v.style.transition = `opacity ${t}s ease-out`; v.style.opacity = 0; }
  vig(kind, k) { this.dim.className = 'c' + kind; this.dim.style.opacity = k; }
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
    if (!this.layer) return;
    // small health bars over creatures that were hit lately (and over strong ones in a fight)
    const P = this.g.player, seen = new Set();
    for (const e of this.enemies) {
      if (!e.alive || e.state === 'dying') continue;
      const show = (e.lastHit && e.t - e.lastHit < 6) || (e.K.elite && e.aggro);
      if (!show) continue;
      const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d > 40) continue;
      const q = this.toScreen(_a.set(e.pos.x, e.pos.y + this.topOf(e) + 0.35, e.pos.z), s); if (!q) continue;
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
    if (A && A.M) this.moveHits(A);
    if (A && (A.kind === 'spin' || A.kind === 'air') && A.u > 0.04 && A.u < 0.84) {
      const arm = this.arm, base = MOVES[this.style.combo[0]].reach + arm.reach, sp = A.kind === 'spin';
      this.sweep(A, (sp ? Math.max(3.2, base * 1.1) + A.power * 0.9 : Math.max(2.7, base * 0.9)) * arm.reachK, 360, sp ? { A, dmg: (1.3 + 1.7 * A.power) * (1 + (P.spinK || 0)), knock: 8 + 5 * A.power, stagger: 25 + 45 * A.power, launch: A.power > 0.95 ? 7 : 2, stop: 0.06 + A.power * 0.04, shake: 0.12 + A.power * 0.25, big: A.power > 0.5 } : { A, dmg: 1.1, knock: 5, stagger: 14, stop: 0.05, shake: 0.08 });
    }
    // the creatures, each in its own time (frozen, slowed, dancing, or flying through the air like a pancake)
    for (const e of this.enemies) if (e.alive) {
      const k = this.elem.timeK(e); if (k > 0) e.update(wdt * k); else this.elem.stand(e, wdt); if (!e.alive) continue;
      if (e.danceT > 0) { e.danceT -= wdt; const b = this.time * TAU / 1.2; e.pivot.position.y += Math.abs(Math.sin(b)) * 0.45; e.pivot.rotation.z = Math.sin(b) * 0.32; e.root.rotation.y += Math.sin(b * 0.5) * 0.5; if (e.danceT <= 0 || e.state === 'dying') { e.danceT = 0; e.pivot.rotation.z = 0; } }
      if (e.flipA) { const top = this.topOf(e); e.pivot.rotation.x += e.flipA; e.pivot.position.y += top * (1 - Math.cos(e.flipA)) * 0.5; }
      if (e.state === 'stunned' && Math.random() < wdt * 7) { const a = this.time * 5 + Math.random() * 0.8, r = 0.3 + e.r * 0.4; g.fx.one('star', e.pos.x + Math.cos(a) * r, e.pos.y + this.topOf(e) + 0.25, e.pos.z + Math.sin(a) * r, 0, 0.1, 0, { life: 0.4, scale: 0.9, col: [3, 2.6, 1.2] }); }
    }
    this.elem.update(dt, wdt); this.spec.update(dt, wdt); this.sfx.update(wdt);
    this.enemies = this.enemies.filter(e => e.alive);
    for (const e of this.tokens) if (!e.alive) this.tokens.delete(e);
    // in a fight while something hunts the hero nearby
    let near = false; for (const e of this.enemies) if (e.aggro && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 30) { near = true; break; }
    if (this.boss && this.boss.alive && this.boss.awake) near = true;
    if (near) P.combatT = Math.max(P.combatT, 2.5);
    this.updateOrbs(wdt); this.updateRoots(wdt); this.updateLoot(dt); this.updateUI(dt);
  }
  // a creature was beaten
  onEnemyDown(e) { this.drop(e); this.elem.onKill(e); this.spec.onKill(e); this.g.bus.emit('enemyDown', e); }
  clear() {
    this.spec.clear(); this.elem.clear(); this.sfx.clear();
    for (const e of this.enemies) e.remove(); this.enemies = []; this.tokens.clear();
    for (const b of this.orbs) b.m.removeFromParent(); this.orbs = [];
    for (const r of this.roots) r.m.removeFromParent(); this.roots = []; this.rootQ = [];
    for (const L of this.loot) L.m.removeFromParent(); this.loot = [];
    for (const n of this.nums) n.el.remove(); this.nums = []; for (const [, b] of this.bars) b.remove(); this.bars.clear();
    if (this.act) this.end();
  }
}
