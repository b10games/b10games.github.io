// A bean in a run: the one you play (local) and the ones of your friends (they follow what their own machine tells).
import * as THREE from 'three';
import { BeanModel } from './beanmodel.js';
import { BeanCtx, MoveRun, call } from './moves.js';
import { baseStats, sumStats, UPGRADES } from './upgrades.js';
import { FISTS } from './fists.js';
import { angle, clamp, damp, turnTo, dampAngle, TAU } from '../core/util.js';

const V3 = THREE.Vector3, G = 27, RUN = 6.3, mv = { x: 0, y: 0 }, tmp = new V3();
export const DODGE = { dur: .42, dist: 5.2, safe: .32 };

export class Bean {
  constructor(run, info, local) {
    this.run = run; this.info = info; this.id = info.id; this.name = info.name; this.color = info.color || '#ffb02e'; this.local = local; this.isBean = true; this.model = new BeanModel(info.look); this.model.obj.traverse(o => { o.castShadow = true; }); run.scene.add(this.model.obj);
    this.pos = new V3(); this.vel = new V3(); this.yaw = 0; this.y0 = 0; this.vy = 0; this.air = false; this.airT = 0; this.r = .45; this.h = 1.5; this.scale = 1; this.jumps = 0;
    this.up = {}; this.buffs = new Map(); this.stats = baseStats(); this.hp = 100; this.shield = 0; this.act = 'free'; this.actT = 0; this.inv = 0; this.stunT = 0; this.slowT = 0; this.slowK = 1; this.stop = 0;
    this.move = null; this.combo = 0; this.comboT = 0; this.cd = { power: 0, sig: 0 }; this.cdMax = { power: 1, sig: 1 }; this.charge = 0; this.dodges = 2; this.dodgeDir = 0; this.sprint = 0; this.still = 0; this.lift = 0; this.leftT = 0; this.paused = false; this.safe = false; this.lives = 0;
    this.count = { kills: 0, dmg: 0, downs: 0, lifts: 0, best: 0, champions: 0, bosses: 0 }; this.umem = {}; this.queue = []; this.weapon = FISTS; this.setWeapon(FISTS, 'base');
  }
  get dead() { return this.act === 'down' || this.act === 'out'; }
  get maxHp() { return this.stats.hp; }
  // ---------- build ----------
  setWeapon(w, formId = 'base') {
    this.stopMove(true); if (this.fctx && this.form?.off) call(this.form.off, this.fctx); this.weapon = w; this.formId = formId; this.form = w.forms[formId]; this.wdata = {}; this.combo = 0; this.cd.power = this.cd.sig = 0; this.charge = 0; this.fctx = new BeanCtx(this, this.form, 77 + (this.run.seed || 0)); this.show(null); if (this.form.on?.get) call(this.form.on.get, this.fctx); this.recalc();
  }
  /** what the hands hold: a model name, 'none', or null = the form's own */
  show(name) {
    const n = name || this.form.model; this.trail(false); if (!n || n === 'none' || n === 'fists') { this.model.hold([]); return; } const file = 'w_' + this.weapon.id, two = this.form.hands === 'LR';
    this.model.hold(two ? [{ file, name: n + '_R', bone: 'gripR' }, { file, name: n + '_L', bone: 'gripL' }] : [{ file, name: n, bone: this.form.hands === 'L' ? 'gripL' : 'gripR' }]);
  }
  addUpgrade(id, step) { this.up[id] = step || (this.up[id] || 0) + 1; const max = this.maxHp; this.recalc(); if (this.maxHp > max && !this.dead) this.hp += this.maxHp - max; const U = UPGRADES[id]; if (U?.get) call(U.get, this, this.up[id], this.run); }
  recalc() { this.stats = sumStats(this); this.hp = Math.min(this.hp, this.stats.hp); this.scale = this.stats.scale; this.model.obj.scale.setScalar(this.scale); this.r = .45 * this.scale; this.h = 1.5 * this.scale; }
  buff(id, o) { if (!o) { if (this.buffs.delete(id)) this.recalc(); return; } this.buffs.set(id, { ...o, left: o.dur, id }); this.recalc(); }
  // ---------- every frame ----------
  update(dt) {
    if (this.stop > 0) { this.stop -= dt; this.#look(dt * .06); return; }
    if (this.actT > 0) this.actT -= dt; if (this.inv > 0) this.inv -= dt; if (this.stunT > 0) this.stunT -= dt; if (this.slowT > 0 && (this.slowT -= dt) <= 0) this.slowK = 1; let old = false; for (const [k, b] of this.buffs) if ((b.left -= dt) <= 0) { this.buffs.delete(k); old = true; } if (old) this.recalc();
    if (this.local) this.#control(dt); else this.#follow(dt);
    if (this.move && !this.move.step(dt)) this.#moveOver(); if (this.form.tick && !this.dead) call(this.form.tick, this.fctx, dt);
    for (const id in this.up) { const U = UPGRADES[id]; if (U?.tick) call(U.tick, this, dt, this.up[id], this.run); }
    if (this.act === 'dodge' && this.actT <= 0 || this.act === 'getup' && this.actT <= 0) this.act = 'free'; if (this.act === 'knock' && this.actT <= 0 && !this.air) { this.act = 'getup'; this.actT = .5; this.model.anim.low.play(this.model.clip('getup'), { fade: .08, loop: false, again: true }); this.model.anim.up.list = []; }
    this.#look(dt);
  }
  #control(dt) {
    const S = this.stats, I = this.run.input, run = this.run, cam = run.cam, on = run.canPlay && !this.paused && this.act !== 'down' && this.act !== 'out' && this.act !== 'film', K = this.stunT > 0 || this.act === 'knock' || this.act === 'getup';
    for (const k of ['power', 'sig']) if (this.cd[k] > 0) this.cd[k] -= dt; if (this.dodges < S.dodges) this.dodges = Math.min(S.dodges, this.dodges + dt / S.dodgeCd); if (this.comboT > 0 && !this.move && (this.comboT -= dt) <= 0) this.combo = 0; if (S.regen && !this.dead) this.hp = Math.min(S.hp, this.hp + S.regen * dt); if (this.shieldT > 0) this.shieldT -= dt;
    let moving = on && !K && I.move(mv), wx = 0, wz = 0; if (moving) { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); wx = s * mv.y - c * mv.x; wz = c * mv.y + s * mv.x; } this.wish = moving ? Math.atan2(wx, wz) : null;
    if (on && !K) this.#buttons(I);
    const M = this.move, D = M?.def; let sp = RUN * S.spd * (this.slowT > 0 ? this.slowK : 1); if (M) sp *= M.free ? .85 : D.walk ?? .25; else if (moving && this.act === 'free') { this.sprint += dt; if (this.sprint > 1.3) sp *= 1.2; } if (!moving || M) this.sprint = 0; if (this.act !== 'free') sp = 0; if (this.safe) sp = 0;
    if (M && !this.paused) { // turning and stepping forward inside a move
      if (this.aim !== undefined) { if (this.target && !this.target.dead) this.aim = Math.atan2(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z); else if (this.wish !== null) this.aim = this.wish; this.yaw = turnTo(this.yaw, this.aim, (M.t < .1 ? 26 : 13 * (D.turn ?? .25)) * dt); }
      if (D.lunge) for (const l of D.lunge) { const a = Math.max(l[0], M.t), b = Math.min(l[1], M.t + dt * M.speed); if (b > a) { const m = this.#step(l) * (b - a) / (l[1] - l[0]); run.world.move(this.pos, Math.sin(this.yaw) * m, Math.cos(this.yaw) * m, this.r); if (l[3] && !this.air && a === l[0]) this.leap(l[3]); } }
    } else if (moving && this.act === 'free') this.yaw = dampAngle(this.yaw, this.wish, 17, dt);
    const k = this.air ? 5 : sp ? 15 : 19; this.vel.x = damp(this.vel.x, wx * sp, k, dt); this.vel.z = damp(this.vel.z, wz * sp, k, dt); let dx = this.vel.x * dt, dz = this.vel.z * dt;
    if (this.act === 'dodge') { const u = 1 - this.actT / DODGE.dur, v = DODGE.dist * S.dodgeDist / DODGE.dur * (1.9 * (1 - u) + .1); dx = Math.sin(this.dodgeDir) * v * dt; dz = Math.cos(this.dodgeDir) * v * dt; this.vel.set(Math.sin(this.dodgeDir) * RUN * .8, 0, Math.cos(this.dodgeDir) * RUN * .8); }
    if (this.shoved) { const p = this.shoved, t = Math.min(dt, p.t); dx += p.vx * t; dz += p.vz * t; if ((p.t -= dt) <= 0) this.shoved = null; } if (this.pull) { dx += this.pull.x * dt; dz += this.pull.z * dt; this.pull = null; }
    if (!this.paused && !this.safe) { run.world.move(this.pos, dx, dz, this.r); if (this.act !== 'dodge') run.foes.block(this); } this.#gravity(dt);
  }
  #gravity(dt) {
    const y = this.run.ground(this.pos.x, this.pos.z); this.y0 = y; if (this.float > 0) { this.float -= dt; this.vy = Math.max(this.vy, -1.5); }
    if (this.air) { this.airT += dt; this.vy -= G * dt * (this.slam ? 2.4 : 1); this.pos.y += this.vy * dt; if (this.pos.y <= y && this.vy <= 0) { this.pos.y = y; this.air = false; this.slam = false; this.jumps = 0; const v = -this.vy; this.vy = 0; this.landed = v; if (v > 5) { this.model.sq.kick(-v * .28); this.run.fx.puff({ at: this.pos, n: 4, color: '#e9dcc0', size: .16, life: .4, up: .7, spread: .8 }); this.run.sfx('land', { at: this.pos, vol: .5 }); if (!this.move && this.act === 'free') this.model.anim.low.play(this.model.clip('land'), { fade: .05, loop: false, again: true }).once = .16; } } }
    else if (y < this.pos.y - .9) { this.air = true; this.vy = 0; this.airT = 0; } else this.pos.y = Math.abs(y - this.pos.y) > .5 ? y : damp(this.pos.y, y, 22, dt);
    if (!this.air && this.act === 'free') { this.safeAt = this.safeAt || new V3(); if (!this.run.holeAt?.(this.pos.x, this.pos.z)) this.safeAt.copy(this.pos); } if (this.pos.y < (this.safeAt?.y ?? 0) - 9) this.fell();
  }
  /** fell off the edge or into a hole: back to where the ground was good */
  fell() { this.pos.copy(this.safeAt); this.pos.y += .2; this.vy = 0; this.air = false; this.vel.set(0, 0, 0); this.hurt(this.maxHp * .12, { sure: true }); this.inv = 1.5; this.run.fx.ring?.({ at: this.pos, r: 1.6, color: this.color, life: .5, kind: 'glow' }); }
  /** how far this step of a move goes: closes the gap to the target, but never runs through it */
  #step(l) { if (l.m !== undefined && l.of === this.move) return l.m; let m = l[2]; const t = this.target; if (t && !t.dead && m >= 0) { const gap = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) - t.r - (this.form.near ?? 1.15); m = clamp(gap, 0, m + 2.1); } l.m = m; l.of = this.move; return m; }
  // ---------- buttons ----------
  #buttons(I) {
    const S = this.stats, M = this.move, free = !M || M.free, F = this.form; if (M) M.down = I.held(M.kind === 'combo' || M.kind === 'air' ? 'attack' : M.kind);
    if (I.peek('dodge') && this.dodges >= 1 && this.act === 'free' && !(M && M.def.lock)) { I.press('dodge'); this.dodge(this.wish ?? this.yaw + (F.backstep ? Math.PI : 0)); return; }
    if (this.act !== 'free') return;
    if (I.peek('jump') && free && (!this.air || this.airT < .09 && !this.jumps || this.jumps < S.jumps)) { I.press('jump'); if (this.air && this.jumps) { this.run.fx.ring({ at: this.pos, r: 1.1, color: '#ffffff', life: .3, kind: 'dust' }); } this.jumps = Math.max(1, this.jumps + 1); this.stopMove(true); this.leap(9.6 * S.jump); this.run.sfx('jump', { at: this.pos }); this.emote = null; this.model.sq.kick(3); this.model.anim.low.play(this.model.clip('jump'), { fade: .05, loop: false, again: true }).once = .3; this.run.tell({ t: 'jp' }); this.fire('jump'); return; }
    if (I.peek('ult', .3) && F.ult && this.charge >= 1 && (free || M.kind === 'combo')) { I.press('ult', .3); this.charge = 0; this.start('ult', 0); return; }
    if (I.peek('sig', .3) && F.sig && this.cd.sig <= 0 && (free || M.kind === 'combo' && M.t < .06)) { I.press('sig', .3); this.cd.sig = this.cdMax.sig = (F.sig.cd || 8) * S.cdr; this.start('sig', 0); return; }
    if (I.peek('power', .3) && F.power && this.cd.power <= 0 && free) { I.press('power', .3); this.cd.power = this.cdMax.power = (F.power.cd || 4) * S.cdr; this.start('power', 0); return; }
    if ((I.peek('attack') || I.held('attack')) && free) { I.press('attack'); if (this.air && F.air) { if (this.airMove) return; this.airMove = true; this.start('air', 0); } else { const n = F.combo.length, i = this.combo % n; this.start('combo', i); this.combo = (i + 1) % n; } return; }
    if (!this.air) this.airMove = false; if (I.press('emote') && !M) this.run.emote(this);
  }
  /** the direction of an attack: the best enemy near where you go or look */
  #aim(range) {
    const w = this.wish ?? this.run.cam.yaw, wide = this.wish === null ? 1.25 : 1.15; let best = null, bs = 1e9;
    for (const f of this.run.targets()) { if (f.dead || f.st === 'spawn' && f.t < .2) continue; const dx = f.pos.x - this.pos.x, dz = f.pos.z - this.pos.z, d = Math.max(0, Math.hypot(dx, dz) - f.r); if (d > range) continue; const a = Math.abs(angle(Math.atan2(dx, dz) - w)); if (a > wide && d > .9) continue; const s = d + a * 2.4 - (f === this.target ? .7 : 0); if (s < bs) { bs = s; best = f; } }
    this.target = best; return best ? Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z) : w;
  }
  start(kind, i) {
    const F = this.form, def = kind === 'combo' ? F.combo[i] : F[kind]; if (!def) return; const S = this.stats, speed = (F.spd || 1) * (kind === 'combo' || kind === 'air' ? S.atk : 1 + (S.atk - 1) * .4), seed = Math.random() * 1e6 | 0; this.aim = this.#aim(def.range ?? F.range ?? 5.2); this.emote = null;
    this.run.tell({ t: 'mv', k: kind, i, s: seed, y: Math.round(this.aim * 100) / 100, v: Math.round(speed * 100) / 100 }); this.begin(kind, i, seed, speed); this.fire('attack', kind, i);
  }
  /** plays a move, on every machine */
  begin(kind, i, seed, speed) {
    const F = this.form, def = kind === 'combo' ? F.combo[i] : F[kind]; if (!def) return; this.stopMove(true); const c = new BeanCtx(this, F, seed, { combo: i, kind }); this.move = new MoveRun(def, c, { speed, down: true, kind }); this.act = 'free';
    const clip = this.model.clip(def.clip) || this.model.clip('fist_' + (1 + i % 3)), e = this.model.anim.up.play(clip, { fade: kind === 'combo' ? .06 : .09, loop: false, again: true }); e.held = true; this.moveClip = e; this.moveK = this.model.clip(def.clip) ? 1 : clip.dur / def.dur; this.model.setMood(kind === 'combo' ? 'fight' : 'strain', def.dur + .4); this.still = 0;
  }
  stopMove(cut) { if (!this.move) return; const m = this.move; this.move = null; m.stop(cut); if (m.kind === 'combo') this.comboT = .75; }
  #moveOver() { const m = this.move; this.move = null; if (m?.kind === 'combo') this.comboT = .75; }
  dodge(yaw) {
    this.stopMove(true); this.dodges--; this.act = 'dodge'; this.actT = DODGE.dur; this.inv = Math.max(this.inv, DODGE.safe * this.stats.dodgeSafe); this.dodgeAt = this.run.time; this.dodgeDir = yaw; this.yaw = yaw; this.emote = null; this.run.tell({ t: 'dg', y: Math.round(yaw * 100) / 100 }); this.dodgeLook(); if (this.form.on?.dodge) call(this.form.on.dodge, this.fctx); this.fire('dodge');
  }
  dodgeLook() { const c = this.model.clip(this.air ? 'dodge_air' : 'dodge'); this.model.anim.up.play(c, { fade: .05, loop: false, again: true, speed: c.dur / DODGE.dur }); this.model.anim.low.play(c, { fade: .05, loop: false, again: true, speed: c.dur / DODGE.dur }); this.run.sfx('dodge', { at: this.pos }); this.run.fx.puff({ at: this.pos, n: 5, color: '#eadfc6', size: .2, life: .45, up: .6, spread: .7 }); }
  leap(v) { this.vy = v; this.air = true; this.airT = 0; this.slam = false; }
  shove(x, z, m, s) { const l = Math.hypot(x, z) || 1; this.shoved = { vx: x / l * m / s, vz: z / l * m / s, t: s }; }
  /** runs the hooks of the upgrades (only on the machine of this bean) */
  fire(what, ...a) { if (!this.local) return; for (const id in this.up) { const U = UPGRADES[id], f = U?.on?.[what]; if (f) call(f, this, this.up[id], this.run, ...a); } }
  // ---------- pain and joy ----------
  /** info: { x, z where from, kb, up, stun, slow, sure } ; true if it hurt */
  hurt(dmg, o = {}) {
    if (!this.local || this.dead || this.safe || this.paused || !this.run.live) return false;
    if (!o.sure && this.inv > 0) { if (this.act === 'dodge' && this.run.time - this.dodgeAt < .26 && this.perfectAt !== this.dodgeAt) { this.perfectAt = this.dodgeAt; this.fire('perfect', o); this.run.perfect(this); } return false; }
    const S = this.stats, run = this.run; dmg *= S.taken; this.fire('beforeHurt', o); if (this.blocked) { this.blocked = false; return false; } if (this.shield > 0) { const s = Math.min(this.shield, dmg); this.shield -= s; dmg -= s; run.sfx(this.shield > 0 ? 'clang' : 'shield_break', { at: this.pos }); }
    this.hp -= dmg; this.inv = Math.max(this.inv, o.zone ? .1 : .5); this.lastHurt = run.time; const big = (o.kb || 0) >= 7 || o.stun > 0, yaw = o.x !== undefined ? Math.atan2(o.x - this.pos.x, o.z - this.pos.z) : null, M = this.move; if (o.slow) { this.slowK = Math.min(this.slowK, o.slow); this.slowT = Math.max(this.slowT, 1.6); }
    if (dmg > .5) run.beanHurt(this, dmg, yaw, big);
    if (this.hp <= 0) { this.hp = 0; this.fire('dying'); if (this.hp <= 0) { this.goDown(); return true; } }
    if (!o.zone && !(M && M.def.armor) && !S.steady) { if (big) this.knock(yaw, o); else if (!M || M.t < .12) { if (M) this.stopMove(true); this.flinch(yaw); if (yaw !== null && o.kb) this.shove(-Math.sin(yaw), -Math.cos(yaw), o.kb * .2, .16); } }
    if (this.form.on?.hurt) call(this.form.on.hurt, this.fctx, o); this.fire('hurt', dmg, o); return true;
  }
  flinchLook() { this.model.anim.up.play(this.model.clip('hurt'), { fade: .04, loop: false, again: true, speed: 1.1 }).once = .3; this.model.setMood('hurt', .4); }
  flinch() { this.flinchLook(); this.run.tell({ t: 'ac', a: 'hurt' }); }
  knock(yaw, o) { this.stopMove(true); this.act = 'knock'; this.actT = Math.max(.62, o.stun || 0); this.inv = Math.max(this.inv, this.actT + .9); if (yaw !== null) { this.yaw = yaw; this.shove(-Math.sin(yaw), -Math.cos(yaw), (o.kb || 7) * .42, .45); } if (o.up || !this.air) this.leap(o.up || 4.5); this.knockLook(); this.run.tell({ t: 'ac', a: 'knock', y: this.yaw }); }
  knockLook() { const c = this.model.clip('knock'); this.model.anim.low.play(c, { fade: .05, loop: false, again: true }); this.model.anim.up.play(c, { fade: .05, loop: false, again: true }); this.model.setMood('dizzy', 1.2); }
  goDown() { this.stopMove(true); this.hp = 0; this.count.downs++; this.act = 'down'; this.leftT = 30; this.lift = 0; this.downLook(); this.run.tell({ t: 'ac', a: 'down' }); this.run.beanDown(this); }
  downLook() { const c = this.model.clip('down'); this.model.anim.low.play(c, { fade: .12, loop: true, again: true }); this.model.anim.up.play(c, { fade: .12, loop: true, again: true }); this.model.setMood('sad', 0); }
  /** nobody came in time: gone until the boss is beaten or the next region is reached */
  goOut() { this.act = 'out'; this.lift = 0; this.run.fx.shards({ at: tmp.copy(this.pos).setY(this.pos.y + .5), n: 14, color: this.model.look.body, speed: 3, up: 6, size: .12, life: 1, glow: .3, grav: 3 }); this.model.obj.visible = false; }
  /** appears out of a beam of light */
  arrive() { const F = this.run.fx; this.y0 = this.pos.y; this.safeAt = (this.safeAt || new V3()).copy(this.pos); this.queue.length = 0; F.pillar({ at: this.pos, r: .8, h: 8, color: this.color, life: .7 }); F.ring({ at: this.pos, r: 3, color: this.color, life: .5, kind: 'glow' }); this.run.sfx('region', { at: this.pos, vol: .5 }); }
  /** back on its feet with a part of its life */
  rise(k = .5) { this.model.obj.visible = true; this.act = 'getup'; this.actT = .7; this.hp = this.maxHp * k; this.inv = 2.2; this.lift = 0; this.model.setMood('happy', 1.5); const c = this.model.clip('revive'); this.model.anim.low.play(c, { fade: .1, loop: false, again: true }); this.model.anim.up.play(c, { fade: .1, loop: false, again: true }); }
  heal(n) { if (!this.local || this.dead || n <= 0) return; const a = this.hp; this.hp = Math.min(this.maxHp, this.hp + n * this.stats.heal); if (this.hp - a >= 1) this.run.fx.num({ at: tmp.copy(this.pos).setY(this.pos.y + 1.9), text: '+' + Math.round(this.hp - a), kind: 'heal' }); }
  addShield(n, max) { this.shield = Math.min(max, Math.max(this.shield, 0) + n); }
  // ---------- friends: what their machine told ----------
  hear(s) { const q = this.queue, t = s[0]; if (q.length && t <= q[q.length - 1].t) return; q.push({ t, x: s[1], y: s[2], z: s[3], yaw: s[4], hp: s[5], mx: s[6], sh: s[7], f: s[8] | 0 }); if (q.length > 14) q.splice(0, q.length - 14); this.using = !!(s[8] & 8); this.paused = !!(s[8] & 4); this.safe = !!(s[8] & 32); }
  #follow(dt) {
    const q = this.queue, t = this.run.net.now() - .13; while (q.length > 2 && q[1].t <= t) q.shift(); if (!q.length) return; const a = q[0], b = q[1]; const x = this.pos.x, z = this.pos.z;
    if (b) { const k = clamp((t - a.t) / Math.max(.001, b.t - a.t), 0, 1.4), far = Math.hypot(b.x - a.x, b.z - a.z) > 9; this.pos.set(far ? b.x : a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, far ? b.z : a.z + (b.z - a.z) * k); this.yaw = a.yaw + angle(b.yaw - a.yaw) * k; } else { this.pos.set(a.x, a.y, a.z); this.yaw = a.yaw; }
    this.y0 = this.run.world.groundY(this.pos.x, this.pos.z); if (dt > 0) { this.vel.x = damp(this.vel.x, (this.pos.x - x) / dt, 12, dt); this.vel.z = damp(this.vel.z, (this.pos.z - z) / dt, 12, dt); }
    const s = b || a, air = !!(s.f & 1); if (air !== this.air) { this.air = air; if (!air && this.act === 'free') this.model.sq.kick(-3); } this.hp = s.hp; this.netMax = s.mx; this.shield = s.sh; if (this.move && performance.now() / 1000 - (this.heardMove || 0) > .3) this.move.down = !!(s.f & 2);
  }
  // ---------- how it looks ----------
  trail(on, o = {}) {
    if (!on) { if (this.trails) for (const h of this.trails) h?.stop(); this.trails = null; return; } this.trail(false); const C = this.form.colors || ['#fff', '#fff', '#fff'], m = this.model, two = this.form.hands === 'LR' || !m.held.length, l = o.hands ? o.hands.split('') : two ? ['R', 'L'] : [this.form.hands === 'L' ? 'L' : 'R'];
    this.trails = l.map(h => this.run.fx.trail({ base: () => m.base(h), tip: () => m.tip(h), color: o.color || C[2] || C[0], core: o.core || '#ffffff', width: o.width, life: o.life || .16 }));
  }
  /** plays a clip with the whole body until something else happens */
  film(name, o = {}) { this.stopMove(true); this.act = 'film'; this.model.play(name, { loop: false, again: true, fade: .12, ...o }); }
  #look(dt) {
    const m = this.model, A = m.anim, v = Math.hypot(this.vel.x, this.vel.z), F = this.form; m.obj.position.copy(this.pos); m.obj.rotation.y = this.yaw; const dy = this.lastYaw === undefined ? 0 : angle(this.yaw - this.lastYaw) / Math.max(dt, .001); this.lastYaw = this.yaw; const dir = v > .4 ? angle(Math.atan2(this.vel.x, this.vel.z) - this.yaw) : 0, L = A.low.top;
    let legs = 0; if (this.act === 'free') {
      const C = n => m.clip(n), busy = L?.once > 0 && (L.once -= dt) > 0; let back = false;
      if (this.air && !this.move) { if (!busy) A.low.play(C('fall'), { fade: .16 }); } else if (!busy || v > 1.5 && L.clip.name === 'land') {
        if (v > .55) { const s = v / RUN; back = Math.abs(dir) > 1.9; legs = back ? angle(dir + Math.PI) : dir; const n = s > 1.13 && !this.move ? 'sprint' : s > .52 ? 'run' : 'walk', k = n === 'sprint' ? v / 7.8 : n === 'run' ? v / 6.1 : v / 2.4; A.low.play(C(n), { fade: .13, speed: clamp(k, .5, 1.9) / (.5 + .5 * this.scale) * (back ? -1 : 1) }); } else A.low.play(C('idle'), { fade: .18 });
      }
      if (this.move) { const e = this.moveClip; if (e) e.t = this.move.t * this.moveK; A.whole = damp(A.whole, v > 1.2 || this.air && !this.move.def.air ? 0 : 1, 16, dt); }
      else { const up = A.up.top; if (!(up?.once > 0 && (up.once -= dt) > 0)) { const near = this.fightT > 0, hold = F.hold && C(F.hold) ? F.hold : near ? 'fist_idle' : null, run = F.run && C(F.run) ? F.run : null, want = v > .55 || this.air ? run || (this.air ? L?.clip.name : null) || A.low.top?.clip.name : hold || 'idle', c = C(want); if (c) { const e = A.up.play(c, { fade: .16, speed: 1 }); if (v > .55 && A.low.top && !this.air) { const w = A.low.top; e.t = w.t / w.clip.dur * c.dur; e.held = true; } else e.held = false; } } A.whole = damp(A.whole, 0, 14, dt); }
    } else A.whole = 1;
    if (this.fightT > 0) this.fightT -= dt; if (this.emote) { this.emoteT -= dt; if (v > .8 || this.move || this.act !== 'free' || this.emoteT <= 0) this.emote = null; else { A.low.play(m.clip(this.emote), { fade: .15 }); A.up.play(m.clip(this.emote), { fade: .15 }); } }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); LK.legs = legs; LK.ahead = this.vel.x * s + this.vel.z * c; LK.side = this.vel.x * c - this.vel.z * s; LK.spin = clamp(dy, -9, 9); LK.rise = this.air ? this.vy : 0; m.update(dt, LK);
    if (this.act === 'free' && v > 2 && !this.air) { this.stepD = (this.stepD || 0) + v * dt; if (this.stepD > 1.9) { this.stepD = 0; this.run.sfx('step', { at: this.pos, vol: this.local ? .35 : .18 }); if (v > 7) this.run.fx.puff({ at: this.pos, n: 1, color: '#e6dabd', size: .16, life: .4, up: .5, spread: .3 }); } }
    const blink = this.inv > 0 && this.act !== 'dodge' && this.lastHurt !== undefined && this.run.time - this.lastHurt < 1.2; const U = m.mat.userData.u.kbFlash; U.value = blink ? (this.run.time - this.lastHurt < .09 ? .75 : Math.sin(this.run.time * 40) > .3 ? .16 : 0) : damp(U.value, 0, 14, dt);
  }
  dispose() { this.stopMove(true); this.trail(false); this.model.dispose(); }
}
const LK = { legs: 0, side: 0, ahead: 0, spin: 0, rise: 0 };
export { RUN, TAU };
