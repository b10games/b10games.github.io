// The bosses: like an enemy, but with an own animated model, parts, phases and forms (SPEC 4.4).
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { facet } from '../core/facet.js';
import { MOODS } from '../core/palette.js';
import { seeThrough } from '../world/mats.js';
import { ClipBank, Animator } from '../core/anim.js';
import { FoeCtx, MoveRun, call, inShape } from './moves.js';
import { again, clamp, damp, dampAngle, later } from '../core/util.js';

const V3 = THREE.Vector3, P = new V3(), banks = {};
export const BOSSES = {};                 // all boss files that are loaded
export async function loadBoss(id) {
  if (BOSSES[id]) return BOSSES[id]; try { const m = (await again(i => import('./bosses/' + id + '.js' + later(i)))).default, files = [m.model || 'b_' + id, ...(m.forms || []).map(f => f.model), ...(m.files || [])].filter(Boolean); await Promise.all([...new Set(files)].map(f => assets.load(f))); Object.assign(MOODS, m.moods); BOSSES[id] = m; return m; } catch (e) { console.warn('boss', id, String(e).slice(0, 200)); return null; }
}

export class Boss {
  constructor(run, id, at, o = {}) {
    const D = this.base = BOSSES[id]; this.run = run; this.type = id; this.id = 'boss'; this.boss = true; this.big = true; this.champ = null; this.pos = at.clone(); this.pos.y = run.ground(at.x, at.z); this.yaw = o.yaw ?? Math.PI; this.y0 = this.pos.y; this.obj = new THREE.Group(); run.scene.add(this.obj); this.formN = 0; this.phase = 0; this.dead = false; this.done = false;
    Object.assign(this, { vx: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, mass: 60, st: 'spawn', t: 0, d: {}, cds: {}, move: null, haste: 1, stunT: 0, slowT: 0, slowK: 1, burn: 0, burnT: 0, burnD: 0, cold: 0, iceT: 0, shock: 0, shockT: 0, weakT: 0, weakX: 1, weakAll: 1, guard: 0, guardT: 0, flash: 0, flashes: 0, glare: 1, stop: 0, status: 0, sqv: 0, spread: 0, targets: [], data: {}, tags: {}, solid: true, dash: null, hop: null, ghosted: false, lookYaw: 0 });
    this.#model(this.#form(0)); this.max = this.hp = Math.round(this.def.hp * run.bossHpK); this.actx = new FoeCtx(run, this, 5, {}); if (o.quick) { this.st = 'idle'; this.play('idle'); } else this.intro();
  }
  #form(n) { const D = this.base, F = D.forms?.[n]; this.def = F ? { ...D, ...F, forms: D.forms, on: { ...D.on, ...F.on } } : D; this.def.moves = this.def.moves || D.moves; return this.def; }
  #model(D) {
    const file = D.model || 'b_' + this.type; if (this.rig) this.rig.root.removeFromParent(); const hole = this.base.r > 4 ? 2.4 : 1 /* one who fills the arena gets larger holes in front of the bean */; this.mat = this.mat || facet({ key: 'boss' + hole, patch: s => seeThrough(s, 'true', hole) }); this.rig = assets.rigged(file, this.mat); const list = []; this.rig.root.traverse(o => { if (o.isBone) list.push(o); }); const seen = new Set(), names = list.map(b => b.userData.name || b.name), uniq = list.filter((b, i) => !seen.has(names[i]) && seen.add(names[i]));
    this.bank = banks[file] = banks[file] || new ClipBank(uniq).add(this.rig.clips); this.bones = this.rig.bones; const by = Object.fromEntries(uniq.map(b => [b.userData.name || b.name, b])); this.anim = new Animator(this.bank.names.map(n => by[n]), this.bank); this.obj.add(this.rig.root); this.scale = D.scale || 1; this.obj.scale.setScalar(this.scale); this.r = (D.r || 2) * this.scale; this.h = (D.h || 5) * this.scale;
    this.parts = {}; for (const p of D.parts || []) this.parts[p.id] = { ...p, max: p.hp ? Math.round(p.hp * this.run.bossHpK) : 0, hp: p.hp ? Math.round(p.hp * this.run.bossHpK) : 0, broken: false };
  }
  get phases() { return this.def.phases || []; }
  // ---------- clips ----------
  play(name, { loop = true, fade = .18, speed = 1, again = false } = {}) { const c = this.bank.clips[name]; if (!c) return null; return this.anim.low.play(c, { loop, fade, speed, again }); }
  clip(name, o = {}) { this.said = name; return this.play(name, o); }
  // ---------- films ----------
  intro() { const I = this.def.intro; this.halt(); this.st = 'spawn'; this.t = 0; this.wait = I?.dur || 2; if (I?.clip) this.play(I.clip, { loop: false, fade: 0, again: true }); this.film = new MoveRun({ at: I?.at || [], dur: this.wait, tick: I?.tick }, new FoeCtx(this.run, this, 3, {})); this.run.bossFilm(this, I); }
  die() {
    if (this.dead) return; this.dead = true; this.halt(); this.hp = 0; this.stunT = 0; this.st = 'dead'; this.t = 0; this.targets.length = 0; const E = this.def.outro; this.wait = E?.dur || 2.4; if (E?.clip) this.play(E.clip, { loop: false, fade: .15, again: true }); this.film = new MoveRun({ at: E?.at || [], dur: this.wait, tick: E?.tick }, new FoeCtx(this.run, this, 9, {})); this.run.bossFilm(this, E, true);
  }
  halt() { if (this.move) { const m = this.move; this.move = null; m.stop(true); } this.dash = null; if (this.hop) { this.hop = null; } }
  // ---------- being hit ----------
  /** world position of a part */
  partPos(p, o = new V3()) { const b = this.bones[p.bone]; if (!b) return o.set(this.pos.x, this.pos.y + this.h * .5, this.pos.z); if (p.at) o.fromArray(p.at); else o.set(0, 0, 0); return b.localToWorld(o); }
  open(p) { return !p.broken && (!p.on || !!call(p.on, this)); }
  /** the part (or true = the body) that a shape reaches, the most useful one first */
  touch(shape, O, k, y0, y1) {
    if (this.st === 'spawn' || this.dead || this.ghosted) return null; let best = null, bv = -1; const s = this.scale;
    for (const id in this.parts) { const p = this.parts[id]; if (!this.open(p)) continue; const q = this.partPos(p, P), r = (p.r || .8) * s, low = Math.max(y0, this.y0); if (q.y - r > Math.max(y1, this.y0 + 3.4 * k) || q.y + r < low) continue; if (!inShape(shape, O, q.x, q.z, r, k)) continue; const v = p.hp ? 3 : p.weak || .5; if (v > bv) { bv = v; best = p; } }
    if (best) return best; if (this.def.body === false) return null; return inShape(shape, O, this.pos.x, this.pos.z, this.r, k) && this.pos.y < y1 + 2 ? true : null;
  }
  /** changes the damage by where and when it hits */
  soak(d, p) { d *= this.weakAll || 1; if (p?.weak) d *= p.weak; if (this.stunT > 0) d *= 1.25; const c = this.max * .035; return d > c ? c * (1 + Math.log(d / c)) : d; }
  /** host: h.dmg arrives */
  takeBoss(h) {
    if (this.st === 'spawn' || this.dead) return; const T = this.run.clock; this.heat = Math.max(0, (this.heat || 0) - (T - (this.heatT ?? T)) * .03); this.heatT = T; h.dmg /= 1 + Math.max(0, this.heat - .12) * 12; this.heat += h.dmg / this.max; /* a very strong bean still gets a fight, not a flash */
    if (h.burn && this.burnT <= 0) { this.burn += h.burn * .3; if (this.burn >= 1) { this.burn = 0; this.burnT = 4; this.burnN = .3; this.burnD = Math.min(h.dmg * .6, this.max * .006) * (h.burnX || 1); this.burnBy = h.by; } } if (h.frost) { this.cold += h.frost * .12; if (this.cold >= 1) { this.cold = 0; this.run.foes.slow(this, .5, 3); } }
    this.lastBy = h.by ?? this.lastBy; const p = h.part && this.parts[h.part]; if (p?.max && !p.broken) { p.hp -= h.dmg; if (p.hp <= 0) { this.run.tell({ t: 'bp', p: p.id }); this.break(p.id); } h.dmg *= p.share ?? .5; }
    this.hp -= h.dmg; if (h.dot === 'fire') this.run.number(this, h.dmg, 'burn'); this.#phase(); if (this.hp > 0) return; const last = !this.def.forms || this.formN >= this.def.forms.length - 1; if (last) { this.run.tell({ t: 'bd' }); this.die(); } else { this.hp = 1; if (!this.empty) { this.empty = true; this.halt(); call(this.def.onEmpty || ((b, H) => H.nextForm(b)), this, this.run.foes.H); } }
  }
  #phase() { const L = this.phases, k = this.hp / this.max; if (this.phase < L.length && k <= L[this.phase] && this.hp > 0) { this.phase++; this.run.tell({ t: 'bph', n: this.phase }); this.enter(this.phase); } }
  enter(n) { this.phase = n; if (this.def.onPhase) call(this.def.onPhase, this, n, this.actx); this.run.bossPhase(this, n); }
  break(id) { const p = this.parts[id]; if (!p || p.broken) return; p.broken = true; p.hp = 0; this.run.cam.shake(.3, .3); if (this.def.onPartBreak) call(this.def.onPartBreak, this, id, this.actx); }
  mend(id) { const p = this.parts[id]; if (p) { p.broken = false; p.hp = p.max; } }
  stunFor(s) { if (this.dead) return; this.halt(); this.stunT = s; this.st = 'stun'; this.t = 0; this.play('stun', { fade: .12, again: true }); this.run.sfx('hit_crit', { at: this.pos, pitch: .7 }); }
  toForm(n) { this.halt(); this.heat = 0; this.formN = n; this.empty = false; this.stunT = 0; this.phase = 0; this.#model(this.#form(n)); this.max = this.hp = Math.round(this.def.hp * this.run.bossHpK); this.weakAll = 1; this.targets.length = 0; this.cds = {}; if (this.def.music) this.run.app.audio.music(this.def.music); this.intro(); }
  // ---------- every frame ----------
  tickBoss(k, frozen) {
    const run = this.run, host = run.host, dt = k; if (this.film) { if (!this.film.step(dt)) this.film = null; }
    if (this.st === 'spawn' || this.st === 'dead') { this.wait -= dt; if (this.wait <= 0) { if (this.st === 'spawn') { this.st = 'idle'; this.t = 0; run.bossReady(this); } else if (!this.done) { this.done = true; run.bossGone(this); } } }
    if (host || this.dash || this.hop) this.#go(dt); else this.#follow(dt);
    if (!this.move && this.st !== 'spawn' && this.st !== 'dead') { const v = Math.hypot(this.vx, this.vz); if (this.stunT > 0) this.play('stun', { fade: .12 }); else if (this.said) { if (v > .6 && this.bank.clips.move && this.said !== 'move') this.said = null; } else this.play(v > .35 && this.bank.clips.move ? 'move' : 'idle', { fade: .25, speed: v > .35 ? clamp(v / (this.def.speed || 4), .5, 1.8) : 1 }); }
    const e = this.move && this.anim.low.top; if (e && this.move.def.clip && e.clip.name === this.move.def.clip) { e.held = true; e.t = this.move.t * (this.move.def.rate || 1); }
    this.anim.update(dt); this.anim.apply(); this.obj.position.copy(this.pos); this.obj.rotation.y = this.yaw; this.mat.userData.u.kbFlash.value = this.flash * this.glare * .55; this.obj.updateMatrixWorld(true); if (this.move?.def.pose) call(this.move.def.pose, this.move.c, this.move.t, dt); if (this.def.tick) call(this.def.tick, this, dt, this.actx);
  }
  #go(k) {
    const w = this.run.world, still = this.move || this.stunT > 0 || this.st === 'spawn' || this.dead; const q = still ? 10 : this.def.accel || 5; this.vx = damp(this.vx, still ? 0 : this.wx, q, k); this.vz = damp(this.vz, still ? 0 : this.wz, q, k); let dx = this.vx * k, dz = this.vz * k; if (this.dash) { const t = Math.min(k, this.dash.t); dx += this.dash.vx * t; dz += this.dash.vz * t; if ((this.dash.t -= k) <= 0) this.dash = null; }
    if ((dx || dz) && !this.free) w.move(this.pos, dx, dz, Math.min(this.r, 2)); else { this.pos.x += dx; this.pos.z += dz; } if (this.free) return; const y = this.run.world.groundY(this.pos.x, this.pos.z); this.y0 = y; if (this.hop) { const j = this.hop; j.t += k; const u = clamp(j.t / j.s); this.pos.y = y + 4 * j.h * u * (1 - u); if (u >= 1) this.hop = null; } else this.pos.y = damp(this.pos.y, y + (this.lift || 0), 14, k);
  }
  #follow(dt) { const n = this.net; if (!n) return; n.x += n.vx * dt; n.z += n.vz * dt; const k = 1 - Math.exp(-10 * dt); if (Math.hypot(n.x - this.pos.x, n.z - this.pos.z) > 10) { this.pos.x = n.x; this.pos.z = n.z; } this.pos.x += (n.x - this.pos.x) * k; this.pos.z += (n.z - this.pos.z) * k; this.pos.y = damp(this.pos.y, n.y, 14, dt); this.y0 = this.run.world.groundY(this.pos.x, this.pos.z); this.yaw = dampAngle(this.yaw, n.yaw, 10, dt); this.vx = n.vx; this.vz = n.vz; }
  hud() { const D = this.def, parts = Object.values(this.parts).filter(p => p.max && p.show !== false).map(p => ({ id: p.id, name: p.name || p.id, hp: clamp(p.hp / p.max) })); return { name: D.name, title: D.title, hp: clamp(this.hp / this.max), phases: this.phases, parts, open: this.stunT > 0 || this.weakAll > 1 || Object.values(this.parts).some(p => p.weak > 1 && p.on && this.open(p)) }; }
  gone() { this.halt(); if (this.film) { this.film.over = true; this.film = null; } if (this.def.gone) call(this.def.gone, this, this.actx); this.obj.removeFromParent(); this.mat.dispose(); if (this.things) for (const o of this.things) o.removeFromParent(); this.things = null; }
}
