// Your bean: moving, jumping, dodge rolls, combo attacks, abilities and the ultimate, taking hits.
// Also the remote beans of your party (they move by their own machine; here they are smoothed copies).
import { THREE, clamp, damp, dampAngle, wrapAngle, lerp, rand, TAU, DEG, fxLayer } from './engine.js';
import { WEAPONS } from './weapons.js';
import { ABIL, TIERS } from './abilities.js';
import { perkFx } from './perks.js';

export const SPEED = 6.4, ROLL_T = 0.34, ROLL_D = 5.4, ROLL_CD = 0.38, JUMP_V = 8.6, GRAV = 26;
// The ultimate (V) fills from the damage you deal, measured against your own weapon's power: what its plain swings
// do in a second, times your damage bonuses. So a strong or levelled weapon fills it no faster than the Basic Sword:
// about a minute of steady fighting. Higher weapon levels need a bit more (their evolved abilities hit wider), a kill
// adds a little, and it can never be full again sooner than ULT_MIN seconds after the last one. Ult charge bonuses
// (armor, the Ult Battery upgrade) make it quicker.
export const ULT_SECS = 150, ULT_MIN = 30, ULT_KILL = 0.004;
export function ultNeed(wid, M) {
  const W = WEAPONS[wid] || WEAPONS.basic, step = W.combo.reduce((s, c) => s + c[1], 0) / W.combo.length;
  return ULT_SECS * W.dmg / step * ((M && M.dmg) || 1) * (1 + 0.04 * ((M && M.wl) || 0)) / ((M && M.ultK) || 1);
}
export const BASE_HP = 260;
// what a weapon's normal swings do on top of damage
export const BASIC = { basic: { elem: 'normal', kb: 4 }, great: { elem: 'fire', kb: 7, heavy: true }, katana: { elem: 'bleed', kb: 3 }, daggers: { elem: 'poison', kb: 2 },
  axe: { elem: 'bleed', kb: 6, heavy: true }, spear: { elem: 'shock', kb: 4 }, hammer: { elem: 'normal', kb: 9, heavy: true, stun: 0.5 }, scythe: { elem: 'void', kb: 5 }, crystal: { elem: 'ice', kb: 4 }, energy: { elem: 'void', kb: 5 },
  whip: { elem: 'poison', kb: 3 }, claws: { elem: 'bleed', kb: 2 }, frostblade: { elem: 'ice', kb: 4, slow: [0.55, 1.6] }, maul: { elem: 'shock', kb: 9, heavy: true, stun: 0.4 }, reaper: { elem: 'void', kb: 5 },
  fans: { elem: 'wind', kb: 5 }, sunstaff: { elem: 'holy', kb: 4 }, aegis: { elem: 'normal', kb: 5, stun: 0.35 }, gunblade: { elem: 'blast', kb: 6 }, guitar: { elem: 'sonic', kb: 6, heavy: true },
  bubble: { elem: 'water', kb: 4 }, cards: { elem: 'normal', kb: 3 }, bow: { elem: 'bleed', kb: 3 }, chrono: { elem: 'time', kb: 4 }, magnet: { elem: 'shock', kb: 5 },
  yoyo: { elem: 'normal', kb: 4 }, pan: { elem: 'fire', kb: 6, stun: 0.3 }, hive: { elem: 'poison', kb: 3 }, pickaxe: { elem: 'blast', kb: 7, heavy: true }, brush: { elem: 'paint', kb: 4 } };
const HEAVY_ANIMS = { heavy: 1, slam: 1, jump: 1 };
const AROUND = { spin: 1, staffSpin: 1 };    // swings that hit all the way round
// mods: everything that changes how you fight (upgrade picks + armor). dmg: all damage, abil: E/R/T damage, swing: normal attacks,
// crit: extra crit chance, armorK: armor effects, def: damage taken is cut by this share, spd: move speed, hpK: max HP factor.
// Armor effects (see armor.js): block, regen, chillHit, leech, burnHit, splash, overclock, curseHit, staticHit, rendHit and the
// 4-piece bonuses prism, permafrost, undying, magma, undertow, overdrive, wraps, thunder, hunger
export const newMods = () => ({ dmg: 1, cd: 1, aoe: 1, range: 1, dotK: 1, durK: 1, atk: 1, ultK: 1, vamp: 0, hp: 0, shock: 0, chain: 0, echo: 0, burn: 0, toxic: 0, frost: 0,
  abil: 1, swing: 1, crit: 0, armorK: 1, def: 0, spd: 1, hpK: 1, block: 0, regen: 0, chillHit: 0, leech: 0, burnHit: 0, prism: false, permafrost: false, undying: false, magma: false,
  splash: 0, overclock: 0, curseHit: 0, staticHit: 0, rendHit: 0, undertow: false, overdrive: false, wraps: false, thunder: false, hunger: false, armorFx: false, evo: false, evoR: false, evoT: false, evoV: false, wl: 0, picks: [],
  // upgrade perks (see upgrades.js / perks.js)
  critX: 0, exec: 0, slayer: 0, bleed: 0, killCd: 0, killHeal: 0, ambush: 0, rollCut: 0, rollK: 1, thorns: 0, statT: 0, orbit: 0, meteorN: 0, dburst: 0, thunderN: 0, frenzy: 0,
  coinK: 0, shieldT: 0, frostArm: 0, waves: 0, stunCh: 0, ultD: 1, lives: 0, phoenix: 0, immortal: 0, dbl: 0, reset: 0, hole: 0, giant: 0, storm: 0, infAura: 0, exe: 0, avatar: 0, apoc: 0, nova: 0, chaos: 0, regenU: 0 });
// a run's numbers that came from somewhere else (your saved run, or the party leader when you go back in): only the
// numbers a run knows, of the right kind, and the list of picks
export function cleanMods(M) {
  const mods = newMods(); if (!M || typeof M !== 'object') return mods;
  for (const k in mods) {
    const v = M[k], d = mods[k];
    if (Array.isArray(d)) { if (Array.isArray(v)) mods[k] = v.filter(x => typeof x === 'string' || typeof x === 'number').slice(0, 300); }
    else if (typeof v === typeof d && v !== null && typeof v !== 'object' && (typeof v !== 'number' || Number.isFinite(v))) mods[k] = v;
  }
  return mods;
}
// which upgrades show on your weapon (fire, goo, frost, sparks...): a small bitmask that is also sent to the party
export const auraBits = m => (m.burn ? 1 : 0) | (m.toxic ? 2 : 0) | (m.frost ? 4 : 0) | (m.chain ? 8 : 0) | (m.vamp ? 16 : 0) | (m.echo ? 32 : 0) | (m.shock ? 64 : 0) | (m.dmg * (m.swing || 1) > 1.5 ? 128 : 0) | (m.evo ? 256 : 0) | (m.evoR ? 512 : 0) | (m.evoT ? 1024 : 0) | (m.evoV ? 2048 : 0);
const _ab = new THREE.Vector3(), _at = new THREE.Vector3();
const AURA = [
  [1, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.3, 0.3), vy: rand(1.2, 2.4), vz: rand(-0.3, 0.3), life: rand(0.3, 0.5), s0: rand(0.18, 0.3), s1: 0.04, col: Math.random() < 0.5 ? '#ffd25a' : '#ff6a1a', f: 7, drag: 1 })],
  [2, (fx, x, y, z) => fx.spawn({ x, y, z, vx: 0, vy: rand(-1.5, -0.6), vz: 0, life: rand(0.35, 0.6), s0: rand(0.1, 0.16), s1: 0.04, col: '#8cff3a', f: 13, add: false, g: 6 })],
  [4, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.4, 0.4), vy: rand(-0.3, 0.4), vz: rand(-0.4, 0.4), life: rand(0.4, 0.7), s0: rand(0.1, 0.18), s1: 0.02, col: '#dff8ff', f: 11, vr: rand(-4, 4) })],
  [8, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-2, 2), vy: rand(-1, 2), vz: rand(-2, 2), life: rand(0.08, 0.16), s0: rand(0.2, 0.32), s1: 0.05, col: '#fff27a', f: 14, vr: rand(-9, 9) })],
  [16, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.3, 0.3), vy: rand(0.4, 1), vz: rand(-0.3, 0.3), life: rand(0.5, 0.8), s0: rand(0.12, 0.2), s1: 0.02, col: '#ff2a4a', f: 10 })],
  [32, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.2, 0.2), vy: rand(0.2, 0.6), vz: rand(-0.2, 0.2), life: rand(0.5, 0.9), s0: rand(0.14, 0.24), s1: 0.02, col: '#b98cff', f: 2 })],
  [64, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-1, 1), vy: rand(0, 1.2), vz: rand(-1, 1), life: rand(0.15, 0.3), s0: rand(0.1, 0.2), s1: 0.02, col: '#ffb46a', f: 1 })],
  [128, (fx, x, y, z) => fx.spawn({ x, y, z, vx: 0, vy: rand(0.1, 0.4), vz: 0, life: rand(0.25, 0.45), s0: rand(0.16, 0.26), s1: 0.02, col: '#ffffff', f: 2 })],
  // an evolved weapon glitters: gold from level 5, then azure (10), crimson (15) and prismatic (20) on top
  [256, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.25, 0.25), vy: rand(0.2, 0.7), vz: rand(-0.25, 0.25), life: rand(0.35, 0.6), s0: rand(0.13, 0.22), s1: 0.02, col: Math.random() < 0.5 ? '#ffd23f' : '#fff3b0', f: 2 })],
  [512, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.4, 0.4), vy: rand(0.3, 0.9), vz: rand(-0.4, 0.4), life: rand(0.3, 0.55), s0: rand(0.12, 0.2), s1: 0.02, col: Math.random() < 0.5 ? '#62dcff' : '#effbff', f: 1, vr: rand(-6, 6) })],
  [1024, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.3, 0.3), vy: rand(0.5, 1.2), vz: rand(-0.3, 0.3), life: rand(0.35, 0.6), s0: rand(0.14, 0.24), s1: 0.03, col: Math.random() < 0.5 ? '#ff4a9a' : '#b46bff', f: 2 })],
  [2048, (fx, x, y, z) => fx.spawn({ x, y, z, vx: rand(-0.5, 0.5), vy: rand(0.2, 1), vz: rand(-0.5, 0.5), life: rand(0.4, 0.7), s0: rand(0.16, 0.28), s1: 0.03, col: PRISM[(Math.random() * PRISM.length) | 0], f: 14, vr: rand(-5, 5) })]
];
const PRISM = ['#ffffff', '#ffb8f0', '#7ae8ff', '#fff27a', '#b8ffcf'];
// little particles from the blade for every upgrade that has a look (shown on your bean and your friends' beans)
export function weaponAura(fx, bean, bits, dt, st) {
  if (!bits || !bean.W || !bean.wpn.length || !bean.root.visible) return;
  st.t = (st.t || 0) - dt; if (st.t > 0) return; st.t = 0.045 / Math.max(0.35, fx.q);
  const on = AURA.filter(a => bits & a[0]); if (!on.length) return;
  st.i = ((st.i || 0) + 1) % on.length;
  const i = (Math.random() * bean.wpn.length) | 0; bean.bladeWorld(i, _ab, _at);
  const k = rand(0.35, 1); on[st.i][1](fx, lerp(_ab.x, _at.x, k), lerp(_ab.y, _at.y, k), lerp(_ab.z, _at.z, k));
}

export function arcQuery(list, x, z, yaw, span, r) {
  const h = span * DEG / 2, out = [];
  for (const e of list) {
    if (e.st === 'dead' || (e.st === 'rise' && e.spawn < 0.5)) continue;
    const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > r + e.r * 0.7) continue;
    if (d < 1.2 || span >= 360 || Math.abs(wrapAngle(Math.atan2(dx, dz) - yaw)) < h + Math.asin(Math.min(1, e.r / d))) out.push(e);
  }
  return out;
}

export class Player {
  // o: { id, name, color, wid, bean, mods }
  constructor(game, o) {
    this.g = game; this.id = o.id; this.name = o.name; this.color = o.color; this.bean = o.bean; this.setWeapon(o.wid);
    this.x = 0; this.z = 0; this.y = 0; this.vy = 0; this.vx = 0; this.vz = 0; this.yaw = Math.PI; this.r = 0.42;
    this.mods = o.mods || newMods(); this.maxHp = Math.round((BASE_HP + this.mods.hp) * (this.mods.hpK || 1)); this.hp = this.maxHp; this.alive = true;
    this.pz = false;      // paused in a party run: safe and standing still while the others play on
    this.prismT = 0; this.undyT = 0;      // armor set bonuses that recharge: the crystal shield and the grave's last stand
    this.rollT = 0; this.rollCd = 0; this.rdx = 0; this.rdz = 1; this.inv = 0; this.lockT = 0; this.lockK = 1; this.noAtk = false; this.mv = null;
    this.atkT = 0; this.ci = 0; this.lastAtk = -9; this.buffer = 0; this.aimYaw = Math.PI; this.faceT = 0;
    this.cd = { E: 0, R: 0, T: 0 }; this.ult = 0; this.ultT = 0; this.vanishT = 0; this.chillT = 0; this.critNext = false; this.waveT = 0; this.busyWeapon = 0; this.hurtT = 0; this.stats = { dmg: 0, kills: 0 };
  }
  // fill the ultimate meter by x (never past what ULT_MIN seconds since the last ultimate allow)
  addUlt(x) { this.ult = Math.max(this.ult, Math.min(1, this.ultT / ULT_MIN, this.ult + x)); }
  setWeapon(wid) { this.wid = wid; this.W = WEAPONS[wid]; this.B = BASIC[wid]; this.bean.setWeapon(wid); }
  abilityId(slot) { return this.W.abil['ERTV'.indexOf(slot)]; }
  // evolved abilities recharge faster (E from weapon level 5, R from 10, T from 15)
  cdMax(slot) { const m = this.mods, ev = (slot === 'E' && m.evo) || (slot === 'R' && m.evoR) || (slot === 'T' && m.evoT); return ABIL[this.abilityId(slot)].cd * m.cd * (ev ? TIERS[slot].cd : 1); }
  get grounded() { return this.y <= 0.001 && !this.mv; }
  // ----- used by abilities -----
  dash(tx, tz, dur, o = {}) { this.mv = { x0: this.x, z0: this.z, x1: tx, z1: tz, t: 0, dur, h: 0, ease: 1 }; this.vx = this.vz = 0; }
  leap(tx, tz, dur, h) { this.mv = { x0: this.x, z0: this.z, x1: tx, z1: tz, t: 0, dur, h, ease: 0 }; this.vy = 0; }
  lock(dur, k = 0, noAtk = true) { this.lockT = Math.max(this.lockT, dur); this.lockK = k; this.noAtk = noAtk; this.atkT = 0; }
  iframes(d) { this.inv = Math.max(this.inv, d); }
  guard(t, k) { this.guardT = Math.max(this.guardT || 0, t); this.guardK = k; }   // a barrier (Bastion) takes a share of every hit
  heal(f) { if (!this.alive) return; const a = Math.min(this.maxHp - this.hp, this.maxHp * f); this.hp += a; if (a > 0.5) this.g.fx.num(this.x, 2.2, this.z, '+' + Math.round(a), 'heal'); }
  teleport(x, z, yaw) { this.x = x; this.z = z; this.mv = null; if (yaw !== undefined) this.yaw = this.aimYaw = yaw; this.syncBean(); }
  busy() { return this.rollT > 0 || !!this.mv || this.lockT > 0 || !!this.busyWeapon; }
  face(yaw) { this.yaw = this.aimYaw = yaw; this.faceT = 0.3; }
  get aura() { return auraBits(this.mods); }
  get pk() { return this.g.perks ? this.g.perks.bits() : 0; }
  vanish(t) { this.vanishT = t; }
  // ----- input -----
  update(dt, inp, aim, frozen) {
    const g = this.g;
    this.cd.E = Math.max(0, this.cd.E - dt); this.cd.R = Math.max(0, this.cd.R - dt); this.cd.T = Math.max(0, this.cd.T - dt);
    this.rollCd -= dt; this.inv -= dt; this.lockT -= dt; this.waveT -= dt; this.atkT -= dt; this.buffer -= dt; this.faceT -= dt; this.hurtT -= dt; if (this.guardT > 0) this.guardT -= dt;
    const M = this.mods; this.prismT = Math.max(0, this.prismT - dt); this.undyT = Math.max(0, this.undyT - dt);
    if (M.prism) {
      if (this.prismT <= 0 && !this.prismOn) { this.prismOn = true; if (this.alive && g.time > 1) { g.fx.burst('magic', this.x, 1, this.z, { n: 8, cols: ['#ffffff', '#c9b8ff', '#6a4fc4'] }); g.sfx('ice', this.x, this.z, 0.5); } }
      this.prismShards(dt);
    }
    if (M.regen && this.alive && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * M.regen * (M.armorK || 1) * dt);
    // everybody mends 1% of their max HP every 5 seconds (not while a film, a pause or the upgrade pick holds the run)
    if (this.alive && !frozen) { this.mendT = (this.mendT || 0) + dt; if (this.mendT >= 5) { this.mendT -= 5; if (this.hp < this.maxHp) this.heal(0.01); } }
    if (this.chillT > 0) { this.chillT -= dt; if (Math.random() < 0.35) g.fx.spawn({ x: this.x + rand(-0.4, 0.4), y: rand(0.3, 1.4), z: this.z + rand(-0.4, 0.4), vy: rand(-0.2, 0.3), life: 0.6, s0: 0.14, s1: 0.03, col: this.chillCol || '#dff8ff', f: this.chillCol ? 0 : 11, vr: rand(-3, 3) }); } else this.chillCol = null;
    if (this.vanishT > 0) { this.vanishT -= dt; this.setGhost(this.vanishT > 0); }
    if (!this.alive || frozen) { this.syncBean(dt, frozen); return; }
    const ay = Math.atan2(aim.x - this.x, aim.z - this.z);
    this.aimX = aim.x; this.aimZ = aim.z; this.aimLock = aim.lock ? g.target : 0;
    if (inp) {
      if (inp.pressed('dodge')) this.tryRoll(inp);
      if (inp.pressed('jump')) this.tryJump();
      for (const s of ['E', 'R', 'T']) if (inp.pressed(s)) this.tryAbility(s, aim, ay);
      // an ability pressed while busy (mid-dash, mid-ability) fires as soon as you are free
      if (this.abBuf) { this.abBuf.t -= dt; if (this.abBuf.t <= 0) this.abBuf = null; else if (!this.busy()) { const s = this.abBuf.s; this.abBuf = null; s === 'V' ? this.tryUlt(aim, ay) : this.tryAbility(s, aim, ay); } }
      if (inp.pressed('V')) this.tryUlt(aim, ay);
      if (inp.pressed('attack')) this.tryAttack(ay);
      else if ((inp.attacking || this.buffer > 0) && this.atkT <= 0.06) this.tryAttack(ay, true);
    }
    // ----- movement -----
    let mx = inp ? inp.move.x : 0, mz = inp ? inp.move.z : 0;
    let k = (this.mods.spd || 1) * (g.perks ? g.perks.spdK : 1); if (this.atkT > 0) k *= 0.32; if (this.lockT > 0) k = Math.min(k, this.lockK); if (this.chillT > 0) k *= 0.65;
    if (this.mv) {
      const M = this.mv; M.t += dt; const u = Math.min(1, M.t / M.dur), e = M.ease ? 1 - Math.pow(1 - u, 2.2) : u;
      this.x = lerp(M.x0, M.x1, e); this.z = lerp(M.z0, M.z1, e); this.y = M.h * 4 * u * (1 - u);
      if (u >= 1) { this.mv = null; this.y = 0; if (M.h > 1) this.bean.bounce(-1.2); }
      this.vx = this.vz = 0;
    } else if (this.rollT > 0) {
      this.rollT -= dt; const p = 1 - this.rollT / ROLL_T, v = ROLL_D / ROLL_T * (1.45 - 0.9 * p);
      this.vx = this.rdx * v; this.vz = this.rdz * v;
      if (Math.random() < 0.5) g.fx.burst('dust', this.x, 0, this.z, { n: 1, scale: 0.6 });
    } else {
      this.vx = damp(this.vx, mx * SPEED * k, 14, dt); this.vz = damp(this.vz, mz * SPEED * k, 14, dt);
    }
    if (!this.mv) { this.x += this.vx * dt; this.z += this.vz * dt; }
    if (this.y > 0 || this.vy > 0) if (!this.mv) { this.vy -= GRAV * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; this.land(); } }
    if (g.hzfx && !this.mv && this.alive) { const f = g.hzfx.pull(this.x, this.z); if (f) { this.x += f[0] * dt; this.z += f[1] * dt; } }     // a void rift pulls you in
    if (g.map && !this.mv) g.map.collide(this, this.r);
    // ----- facing: toward the aim while fighting, toward where you walk otherwise -----
    let tgt = null;
    if (this.atkT > 0 || this.faceT > 0 || this.lockT > 0) tgt = this.aimYaw;
    else if (this.rollT > 0) tgt = Math.atan2(this.rdx, this.rdz);
    else if (aim.lock && Math.hypot(aim.x - this.x, aim.z - this.z) < 14) tgt = Math.atan2(aim.x - this.x, aim.z - this.z);   // locked on: keep facing it while you move
    else if (Math.hypot(this.vx, this.vz) > 0.6) tgt = Math.atan2(this.vx, this.vz);
    if (tgt !== null) this.yaw = dampAngle(this.yaw, tgt, this.atkT > 0 ? 30 : 15, dt);
    this.syncBean(dt);
    if (this.bean.root.visible) weaponAura(g.fx, this.bean, auraBits(this.mods), dt, this.auraSt || (this.auraSt = {}));
  }
  syncBean(dt = 0, frozen) {
    const b = this.bean; b.root.position.set(this.x, this.y, this.z); b.root.rotation.y = this.yaw;
    if (dt > 0 || frozen) b.update(frozen ? 0 : dt, { speed: Math.hypot(this.vx, this.vz), grounded: this.y <= 0.001 && !(this.mv && this.mv.h > 0), vy: this.vy, roll: this.rollT > 0 ? 1 - this.rollT / ROLL_T : -1, dead: !this.alive, downed: false });
  }
  // the crystal set's shield, while it is up: three glowing shards circle your bean
  prismShards(dt) {
    let P = this._prism;
    if (!P) {
      P = this._prism = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: '#c9b8ff', toneMapped: false }), geo = new THREE.OctahedronGeometry(0.09, 0).scale(0.7, 1.6, 0.7);
      for (let i = 0; i < 3; i++) P.add(new THREE.Mesh(geo, mat));
      fxLayer(P); this.bean.root.add(P);
    }
    P.visible = this.prismOn && this.alive && this.vanishT <= 0;
    if (!P.visible) return;
    const t = this.g.time;
    P.children.forEach((m, i) => { const a = t * 2.2 + i * TAU / 3; m.position.set(Math.cos(a) * 0.72, 0.85 + Math.sin(t * 3 + i * 2) * 0.12, Math.sin(a) * 0.72); m.rotation.y = a * 2; });
  }
  setGhost(on) { const m = this.bean.mat; if (on === this._ghost) return; this._ghost = on; m.transparent = on; m.opacity = on ? 0.35 : 1; m.needsUpdate = true; }
  land() { this.g.fx.burst('dust', this.x, 0, this.z, { n: 5, scale: 0.8 }); this.g.sfx('land', this.x, this.z, 0.5); }
  tryRoll(inp) {
    if (this.rollCd > 0 || this.mv || (this.lockT > 0 && this.lockK === 0)) return;
    let dx = inp.move.x, dz = inp.move.z, d = Math.hypot(dx, dz);
    if (d < 0.2) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); d = 1; }
    this.rdx = dx / d; this.rdz = dz / d; this.rollT = ROLL_T; this.rollCd = Math.max(ROLL_T + 0.04, (ROLL_T + ROLL_CD) * (this.mods.rollK || 1)); this.inv = ROLL_T + 0.05; this.atkT = 0; this.lockT = 0;
    this.bean.stopAct(); this.y = 0; this.vy = 0;
    if (this.mods.undertow) this.waveT = 2;    // armor: Undertow (your next hit sends a tidal wave)
    if (this.g.perks) this.g.perks.onRoll();
    this.g.sfx('roll', this.x, this.z); this.g.netAct('roll', { dx: this.rdx, dz: this.rdz });
  }
  tryJump() { if (this.y > 0.01 || this.mv || this.rollT > 0 || this.lockT > 0) return; this.vy = JUMP_V; this.y = 0.01; this.g.sfx('jump', this.x, this.z, 0.6); this.g.netAct('jump', {}); }
  tryAttack(ay, held) {
    if (this.rollT > 0 || this.mv || (this.lockT > 0 && this.noAtk) || this.busyWeapon) { if (!held) this.buffer = 0.3; return; }
    if (this.atkT > 0.06) { if (!held) this.buffer = 0.3; return; }
    this.buffer = 0;
    const W = this.W, g = this.g, now = g.time;
    if (now - this.lastAtk > 0.55) this.ci = 0;
    let [anim, dur, mirror, sp] = W.combo[this.ci % W.combo.length]; const fin = this.ci % W.combo.length === W.combo.length - 1; this.ci++;
    if (this.y > 0.5 && !W.ranged) { anim = 'jump'; dur = 0.62; this.vy = Math.min(this.vy, 2); sp = null; }
    dur /= this.mods.atk * (g.perks ? g.perks.atkK : 1);
    this.aimYaw = ay; this.yaw = dampAngle(this.yaw, ay, 1, 0.9);
    this.atkT = dur * 0.9; this.lastAtk = now + dur;
    this.bean.play(anim, { dur, mirror: !!mirror, onHit: i => { if (sp && i === 0) this.basicSpecial(sp); if (i === 0 && g.perks && anim !== 'jump') g.perks.onSwing(this); this.swingHit(anim, i, fin); } });
    if (anim !== 'jump' && !W.ranged) { this.vx += Math.sin(ay) * 3.2; this.vz += Math.cos(ay) * 3.2; }
    g.sfx('swing', this.x, this.z, 1, W.sound); g.netAct('atk', { a: anim, d: dur, m: mirror ? 1 : 0, y: ay });
  }
  swingHit(anim, i, fin) {
    const W = this.W, B = this.B, g = this.g, spin = !!AROUND[anim];
    if (i === 0 && g.secrets) g.secrets.swing(this);      // the secret cave's cracked wall
    if (W.ranged) return;      // a bow's attacks are its arrows (the basic special on every shot)
    const range = W.range * Math.sqrt(this.mods.aoe) * (anim === 'jump' ? 1.15 : 1), arc = spin ? 360 : W.arc;
    let list = arcQuery(g.enemies, this.x, this.z, this.yaw, arc, range);
    const heavyHit = HEAVY_ANIMS[anim] && B.heavy;
    if (heavyHit || anim === 'jump') {
      const fx = this.x + Math.sin(this.yaw) * 1.5, fz = this.z + Math.cos(this.yaw) * 1.5, r = anim === 'jump' ? 2.6 : 2.2;
      for (const e of arcQuery(g.enemies, fx, fz, 0, 360, r)) if (!list.includes(e)) list.push(e);
      g.fx.ring({ x: fx, z: fz, r0: 0.4, r1: r, dur: 0.35, cols: W.col, flash: false }); g.fx.burst('dust', fx, 0, fz, { n: 6 }); g.fx.burst('debris', fx, 0, fz, { n: 4 });
      g.shake(0.3, this.x, this.z, true); g.sfx('thud', fx, fz, 0.8);
    }
    if (!list.length) return;
    const mul = (fin ? 1.35 : 1) * (anim === 'jump' ? 1.5 : 1) * (spin ? 0.8 : 1) * this.mods.dmg * (this.mods.swing || 1), crit0 = (W.crit || 0.08) + (this.mods.crit || 0) + (this.critNext ? 1 : 0);
    this.critNext = false;
    const hits = list.map(e => {
      let dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz) || 1; const crit = Math.random() < crit0;
      return { e, dmg: W.dmg * mul * (crit ? 1.8 : 1), elem: B.elem, crit, kb: B.kb * (fin ? 1.5 : 1), kx: dx / d, kz: dz / d, stun: fin && B.stun ? B.stun : 0, slow: B.slow, up: fin && B.heavy ? 3 : 0, dotK: this.mods.dotK, durK: this.mods.durK };
    });
    g.hit(this.id, hits, { cols: W.col, heavy: B.heavy || fin, elem: B.elem, swing: true });
    if (W.lifesteal) this.heal(W.lifesteal * hits.reduce((s, h) => s + h.dmg, 0) / this.maxHp);
    g.hitstop(fin || B.heavy ? 0.065 : 0.035);
    const M = this.mods; if (M.shock || M.chain || M.burn || M.toxic || M.frost || M.bleed) g.abil.extras({ m: this.mods, own: true, c: this, cx: this.x, cz: this.z, x: this.x, z: this.z, yaw: this.yaw, fx: g.fx, W, ...EXTRA_SHIM(g, this) }, list.filter(() => Math.random() < 0.34));
  }
  // some weapons do something extra on one swing of their combo (a sun bolt, a cannon shell, a gust...): a small
  // script like an ability (slot 'B' in abilities.js), seen by the whole party; its damage counts as a normal attack
  basicSpecial(id) {
    const g = this.g, P = { x: this.x, z: this.z, yaw: this.yaw, ax: this.aimX, az: this.aimZ, tgt: this.aimLock || 0, seed: (Math.random() * 1e9) | 0, own: true, mods: this.mods };
    if (!ABIL[id]) return;
    g.castAbility(this, id, P, null);
  }
  tryAbility(slot, aim, ay) {
    const g = this.g;
    if (this.cd[slot] > 0) { g.ui.denied(slot); return; }
    if (this.busy()) { this.abBuf = { s: slot, t: 0.55 }; return; }
    const id = this.abilityId(slot), def = ABIL[id];
    this.aimYaw = ay; this.yaw = ay; this.atkT = 0; this.vx *= 0.3; this.vz *= 0.3;
    this.cd[slot] = this.cdMax(slot); void def;
    const P = { x: this.x, z: this.z, yaw: ay, ax: aim.x, az: aim.z, tgt: aim.lock ? g.target : 0, seed: (Math.random() * 1e9) | 0, own: true, mods: this.mods };
    g.castAbility(this, id, P, slot);
  }
  tryUlt(aim, ay) {
    const g = this.g;
    if (this.ult < 1) { g.ui.denied('V'); return; }
    if (this.rollT > 0 || this.mv || this.lockT > 0) { this.abBuf = { s: 'V', t: 0.6 }; return; }
    this.aimYaw = ay; this.yaw = ay;
    g.requestUlt(this, ay);
  }
  // an enemy attack reached us (the host says so; we check our own dodge/position)
  onHit(d) {
    if (!this.alive) return false;
    if (this.pz) return false;      // paused in a party: nothing can hurt you
    if (d.safe && d.safe.some(s => Math.hypot(this.x - s[0], this.z - s[1]) < (d.sr || 2) + 0.35)) return false;     // you made it into the light (Collapse)
    const M = this.mods, g = this.g, P = g.perks;
    if (this.inv > 0 || this.rollT > 0 || (this.mv && this.mv.h > 0.5)) { if (Math.hypot(this.x - d.x, this.z - d.z) < d.r + 0.5) this.g.fx.num(this.x, 2.3, this.z, P && P.avatarT > 0 ? 'IMMUNE' : 'DODGE', 'dodge'); return false; }
    if (Math.hypot(this.x - d.x, this.z - d.z) > d.r + 0.4) return false;
    // upgrade: Spirit Shield takes a whole hit
    if (P && P.block(d)) return false;
    // armor: the crystal set's shield takes a whole hit, shard block can stop one, defense makes the rest smaller
    if (M.prism && this.prismOn) {
      this.prismOn = false; this.prismT = 10; this.inv = Math.max(this.inv, 0.35);
      g.fx.num(this.x, 2.4, this.z, 'PRISM BLOCK', 'block'); g.fx.burst('magic', this.x, 1, this.z, { n: 16, cols: ['#ffffff', '#c9b8ff', '#8ae8ff'] }); g.fx.burst('ice', this.x, 1, this.z, { n: 8 });
      g.fx.ring({ x: this.x, z: this.z, r0: 0.4, r1: 1.8, dur: 0.3, cols: ['#ffffff', '#c9b8ff', '#6a4fc4'], flash: false }); g.sfx('shatter', this.x, this.z, 0.8); this.bean.bounce(0.6);
      return false;
    }
    if (M.block && Math.random() < M.block * (M.armorK || 1)) {
      g.fx.num(this.x, 2.3, this.z, 'BLOCK', 'block'); g.fx.burst('magic', this.x, 1, this.z, { n: 8, cols: ['#ffffff', '#c9b8ff', '#6a4fc4'] }); g.sfx('ice', this.x, this.z, 0.7);
      return false;
    }
    let dmg = Math.max(1, Math.round(d.dmg * (1 - clamp(M.def || 0, 0, 0.6)) * (1 - (this.W.def || 0)) * (this.guardT > 0 ? 1 - this.guardK : 1) * (P ? P.hurtK(d) : 1)));    // a shield (Aegis) and a barrier take a share too
    if (this.guardT > 0) { g.fx.burst('magic', this.x, 1.2, this.z, { n: 6, cols: ['#ffffff', '#ffe98a', '#ffb43a'] }); g.sfx('clang', this.x, this.z, 0.4); }
    // the tomb set's wraps: under half HP, hits do a quarter less
    if (M.wraps && this.hp < this.maxHp * 0.5) { dmg = Math.max(1, Math.round(dmg * 0.75)); g.fx.burst('dust', this.x, 0.9, this.z, { n: 4, col: '#e8dcc0' }); }
    // the grave set's last stand: once a minute a knock-out blow leaves you standing
    if (this.hp - dmg <= 0 && M.undying && this.undyT <= 0) {
      this.undyT = 60; dmg = 0; this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.3)); this.inv = Math.max(this.inv, 1.5);
      g.fx.num(this.x, 2.6, this.z, 'UNDYING!', 'undying'); g.fx.burst('souls', this.x, 0.8, this.z, { n: 6 }); g.fx.burst('magic', this.x, 1, this.z, { n: 14, cols: ['#e0fff0', '#7dffb0', '#1f6e4a'] });
      g.fx.ring({ x: this.x, z: this.z, r0: 0.5, r1: 3, dur: 0.5, cols: ['#e0fff0', '#7dffb0', '#1f6e4a'] }); g.sfx('souls', this.x, this.z, 1); g.flash('#7dffb0', 0.25);
      return true;
    }
    // upgrades: Phoenix Heart / Immortal bring you back
    if (this.hp - dmg <= 0 && P && P.cheatDeath()) return true;
    this.hp -= dmg; this.hurtT = 0.4; this.bean.hit(1);
    const dx = this.x - d.x, dz = this.z - d.z, L = Math.hypot(dx, dz) || 1, kb = d.kb || 3;
    this.vx += dx / L * kb; this.vz += dz / L * kb;
    this.g.fx.num(this.x, 2.2, this.z, dmg, 'hurt'); this.g.fx.burst('hit', this.x, 1, this.z, { cols: ['#ffffff', '#ff5050', '#8a0a1a'], scale: 0.8 });
    if (d.elem === 'poison') this.g.fx.burst('goo', this.x, 1, this.z, { n: 6 });
    if (d.elem === 'ice' && !M.permafrost) { this.chillT = 1.4; this.chillCol = null; this.g.fx.burst('ice', this.x, 1, this.z, { n: 6 }); }   // frost spit chills you for a moment
    if (d.elem === 'water') { this.chillT = Math.max(this.chillT, 0.8); this.chillCol = '#9af0ff'; this.vx += dx / L * 3; this.vz += dz / L * 3; this.g.fx.burst('magic', this.x, 1, this.z, { n: 8, cols: ['#e8ffff', '#8af0ff', '#2ad0f0'] }); }   // a splash soaks you and pushes you back
    if (d.elem === 'sand') { this.chillT = Math.max(this.chillT, 0.9); this.chillCol = '#f0d08a'; this.g.fx.burst('dust', this.x, 0.8, this.z, { n: 6, col: '#d8a85a' }); }   // sand in your eyes slows you down
    if (d.elem === 'spark') this.g.fx.burst('fire', this.x, 0.8, this.z, { n: 6, scale: 0.6 });
    if (d.elem === 'shock') { this.chillT = Math.max(this.chillT, 0.5); this.chillCol = '#c8f8ff'; this.g.fx.burst('shock', this.x, 1, this.z, { n: 6 }); }   // a jolt of lightning makes you stumble
    if (d.elem === 'chill' && !M.permafrost) { this.chillT = Math.max(this.chillT, 0.9); this.g.fx.burst('ice', this.x, 1, this.z, { n: 4 }); }   // so does the bite of a frozen pea (not with Permafrost)
    this.g.shake(0.3 + Math.min(0.5, dmg / 60), this.x, this.z, true); this.g.sfx('hurt', this.x, this.z); this.g.ui.hurt(dmg / this.maxHp);
    if (P) P.hurt(d);    // upgrade: Thorns
    if (this.hp <= 0) this.die();
    return true;
  }
  die() { this.hp = 0; this.alive = false; this.bean.stopAct(); this.mv = null; this.rollT = 0; this.g.sfx('death', this.x, this.z); this.g.onLocalDeath(); }
  revive(f) { this.alive = true; this.hp = Math.max(1, Math.round(this.maxHp * f)); this.inv = 2; this.g.fx.burst('heal', this.x, 0.5, this.z, { n: 14 }); this.g.fx.ring({ x: this.x, z: this.z, r0: 0.3, r1: 3, dur: 0.5, cols: ['#ffffff', '#6aff8a', '#1f8e3a'] }); }
}
// lets swingHit reuse the ability upgrade extras (shockwave / chain / fire / poison / frost) on normal swings
function EXTRA_SHIM(g, p) {
  const ctx = { R: Math.random, dmgK: 0.6, def: { elem: 'normal' }, cols: p.W.col, sys: g.abil, w: g, ghost: false };
  ctx.A = r => r * p.mods.aoe; ctx.L = d => d;
  ctx.foes = () => g.enemies.filter(e => e.st !== 'dead');
  ctx.circle = (x, z, r) => arcQuery(g.enemies, x, z, 0, 360, r);
  ctx.nearest = (x, z, r, n = 1, skip) => g.enemies.filter(e => e.st !== 'dead' && (!skip || !skip.has(e.id))).map(e => [e, Math.hypot(e.x - x, e.z - z)]).filter(a => a[1] < r).sort((a, b) => a[1] - b[1]).slice(0, n).map(a => a[0]);
  ctx.ring = (x, z, r, o = {}) => g.fx.ring({ x, z, r0: 0.3, r1: r, dur: o.dur ?? 0.4, cols: o.cols || p.W.col });
  ctx.deal = (list, mul, o = {}) => { if (!list.length) return list; g.hit(p.id, list.map(e => { const dx = e.x - (o.from ? o.from[0] : p.x), dz = e.z - (o.from ? o.from[1] : p.z), d = Math.hypot(dx, dz) || 1; return { e, dmg: p.W.dmg * mul * 0.6 * p.mods.dmg, elem: o.elem || 'normal', crit: false, kb: o.kb ?? 2, kx: dx / d, kz: dz / d, slow: o.slow }; }), { cols: p.W.col, elem: o.elem }); return list; };
  return ctx;
}

// ---------- party members on other machines ----------
export class RemotePlayer {
  constructor(game, o) {
    this.g = game; this.id = o.id; this.name = o.name; this.color = o.color; this.bean = o.bean; this.wid = o.wid; this.W = WEAPONS[o.wid]; this.bean.setWeapon(o.wid);
    this.x = o.x || 0; this.z = o.z || 0; this.y = 0; this.yaw = 0; this.alive = true; this.hp = BASE_HP; this.maxHp = BASE_HP; this.r = 0.42;
    this.buf = []; this.speed = 0; this.rollT = 0; this.ult = 0; this.vanishT = 0; this.busyWeapon = 0; this.critNext = false; this.aura = 0; this.pk = 0; this.auraSt = {}; this.pz = false;
  }
  // a network state: { t, x, z, y, yaw, hp, mhp, al, ult }
  push(s) { if (!this.got) { this.got = 1; this.x = s.x; this.z = s.z; this.y = s.y || 0; this.yaw = s.yaw || 0; } this.buf.push(s); if (this.buf.length > 20) this.buf.shift(); this.hp = s.hp; this.maxHp = s.mhp || this.maxHp; this.ult = s.ult || 0; if (s.al !== undefined) { if (this.alive && !s.al) this.bean.stopAct(); this.alive = !!s.al; } if (s.w && s.w !== this.wid && WEAPONS[s.w]) { this.wid = s.w; this.W = WEAPONS[s.w]; this.bean.setWeapon(s.w); } this.aura = (s.au | 0) & 4095; this.pk = (s.pk | 0) & 63; this.pz = !!s.pz; }
  update(dt, now, frozen) {
    if (frozen) { this.bean.update(0, { frozen: true }); return; }
    // show other players ~110 ms in the past, smoothly between the two states around that time
    const t = now - 0.11, B = this.buf; let a = null, b = null;
    for (let i = B.length - 1; i >= 0; i--) if (B[i].t <= t) { a = B[i]; b = B[i + 1] || null; break; }
    const px = this.x, pz = this.z;
    if (a && b) { const k = clamp((t - a.t) / (b.t - a.t || 1), 0, 1); this.x = lerp(a.x, b.x, k); this.z = lerp(a.z, b.z, k); this.y = lerp(a.y || 0, b.y || 0, k); this.yaw = a.yaw + wrapAngle(b.yaw - a.yaw) * k; }
    else if (B.length) { const s = B[B.length - 1]; this.x = damp(this.x, s.x, 12, dt); this.z = damp(this.z, s.z, 12, dt); this.y = s.y || 0; this.yaw = dampAngle(this.yaw, s.yaw, 12, dt); }
    this.speed = damp(this.speed, Math.hypot(this.x - px, this.z - pz) / Math.max(dt, 1e-3), 10, dt);
    if (this.rollT > 0) this.rollT -= dt;
    if (this.vanishT > 0) this.vanishT -= dt;
    const m = this.bean.mat, ghost = this.vanishT > 0; if (m.transparent !== ghost) { m.transparent = ghost; m.opacity = ghost ? 0.35 : 1; m.needsUpdate = true; }
    const b2 = this.bean; b2.root.position.set(this.x, this.y, this.z); b2.root.rotation.y = this.yaw;
    b2.update(dt, { speed: this.speed > 0.4 ? this.speed : 0, grounded: this.y < 0.05, vy: 0, roll: this.rollT > 0 ? 1 - this.rollT / ROLL_T : -1, dead: !this.alive });
    if (this.alive && b2.root.visible) weaponAura(this.g.fx, this.bean, this.aura, dt, this.auraSt);
  }
  act(a, d) {
    if (a === 'atk') { this.yaw = d.y; this.bean.play(d.a, { dur: d.d, mirror: !!d.m }); }
    else if (a === 'roll') { this.rollT = ROLL_T; this.bean.stopAct(); }
    else if (a === 'jump') this.bean.bounce(1);
    else if (a === 'pfx' && typeof d.k === 'string') perkFx(this.g, d.k, d);    // a party member's upgrade went off (a meteor, a bolt...)
  }
  dash() {} leap() {} lock() {} iframes() {} heal() {} teleport() {} face(y) { this.yaw = y; } vanish(t) { this.vanishT = t; }
}
