// The Carvings: all enemies of a run (bosses too, their extra parts are in boss.js). The host thinks and moves them, the others follow.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { Crowd } from '../core/crowd.js';
import { FoeCtx, MoveRun, call } from './moves.js';
import { again, angle, clamp, damp, dampAngle, later, turnTo, TAU } from '../core/util.js';
import { propOf } from './helpers.js';

const V3 = THREE.Vector3, out = { x: 0, z: 0 }, CELL = 3;
export const FOES = {};                 // all enemy files that are loaded
export async function loadFoe(id) {
  if (FOES[id]) return FOES[id];
  try {
    let D = (await again(i => import('./foes/' + id + '.js' + later(i)))).default; if (D.like) { const B = await loadFoe(D.like); D = { ...B, file: B.file || 'f_' + D.like, ...D, attacks: { ...B.attacks, ...D.attacks }, sfx: { ...B.sfx, ...D.sfx } }; } // the same enemy in other colours (skin) and with its own numbers and moves
    await assets.load(D.file || 'f_' + id); return FOES[id] = D;
  } catch (e) { console.warn('enemy', id, String(e).slice(0, 160)); return null; }
}
export const TRICKS = ['split', 'shield', 'fire', 'haste', 'frost'], TRICK_NAME = { split: 'Splitting', shield: 'Shielded', fire: 'Burning', haste: 'Frantic', frost: 'Freezing' };

export class Foes {
  constructor(run) { this.run = run; this.list = []; this.ids = new Map(); this.crowds = {}; this.grid = new Map(); this.next = 1; this.H = new Host(run, this); this.max = 110; }
  get(id) { return this.ids.get(id); }
  get alive() { let n = 0; for (const f of this.list) if (!f.dead && !f.boss) n++; return n; }
  crowd(type) { let c = this.crowds[type]; if (!c) { const a = this.run.app; c = (a.crowds = a.crowds || {})[type]; if (!c) c = a.crowds[type] = new Crowd(assets, FOES[type].file || 'f_' + type, 128, FOES[type].skin); this.crowds[type] = c; this.run.scene.add(c.mesh); } return c; }
  // ---------- appear ----------
  /** host: a new enemy. o: { champ: 'fire', scale, quick } */
  spawn(type, x, z, o = {}) { if (!FOES[type] || !o.champ && this.alive >= this.max) return null; const id = this.next++, f = this.make(type, id, x, z, o); this.run.tell({ t: 'sp', i: id, k: type, x: round(x), z: round(z), o: strip(o), h: f.max }); return f; }
  summon(by, type, n, r, o) { for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), p = new V3(by.pos.x + Math.sin(a) * r, 0, by.pos.z + Math.cos(a) * r); this.run.world.push(p, .7); this.spawn(type, p.x, p.z, o); } }
  make(type, id, x, z, o = {}) {
    const D = FOES[type], s = (o.scale || D.scale || 1) * (o.champ ? 1.6 : 1), max = o.hp || Math.round(D.hp * this.run.hpK * (o.champ ? 11 : 1) * (o.scale && o.scale < 1 ? o.scale : 1)), y = this.run.ground(x, z);
    const f = { id, type, def: D, pos: new V3(x, y, z), yaw: Math.random() * TAU, y0: y, vx: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, vy: 0, air: false, hp: max, max, r: D.r * s, h: D.h * s, scale: s, mass: D.mass * (o.champ ? 4 : 1) * s, champ: o.champ || null, small: !!(o.scale && o.scale < 1), big: D.size === 'l' || !!o.champ, boss: false, dead: false, st: 'spawn', t: 0, d: {}, cds: {}, move: null, haste: o.champ === 'haste' ? 1.45 : 1, stunT: 0, slowT: 0, slowK: 1, burn: 0, burnT: 0, burnD: 0, cold: 0, iceT: 0, shock: 0, weakT: 0, weakX: 1, guard: 0, guardT: 0, flash: 0, flashes: 0, glare: 1, stop: 0, burst: 0, burstYaw: 0, force: 0, status: 0, clip: null, ct: 0, loop: true, cs: 1, clip0: null, t0: 0, loop0: true, mix: 0, fade: .1, squash: 0, sqv: 0, clipName: '', shieldHp: o.champ === 'shield' ? max * .5 : 0, spread: Math.random() };
    this.list.push(f); this.ids.set(id, f); this.crowd(type); const C = this.crowds[type], own = C.clip('spawn'); f.own = !!own; f.born = own ? own.dur : .62; this.clip(f, own ? 'spawn' : 'idle', { loop: !own }); this.run.fx.ring({ at: f.pos, r: f.r * 2.2, color: o.champ ? '#ffd23f' : D.colors[0], life: .45, kind: 'dust' }); this.run.fx.puff({ at: f.pos, n: 5, color: '#cdb893', size: .22, life: .5, up: 1.6, spread: f.r }); this.run.sfx('e_spawn', { at: f.pos, vol: .35 });
    if (o.champ) { const k = propOf('crown'); if (k) { f.crown = k; k.scale.setScalar(.8 + f.r * .5); this.run.scene.add(k); } } return f;
  }
  clip(f, name, { loop = true, fade = .12, speed = 1, again = false } = {}) {
    if (f.boss) { f.play(name, { loop, fade, speed, again }); return; } const c = this.crowds[f.type].clip(name) || this.crowds[f.type].clip('idle'); if (f.clipName === name && !again) { f.cs = speed; return; }
    f.clip0 = f.clip; f.t0 = f.ct; f.loop0 = f.loop; f.mix = f.clip0 && fade > 0 ? 1 : 0; f.fade = fade; f.clip = c; f.clipName = name; f.ct = loop ? f.spread * (c?.dur || 1) : 0; f.loop = loop; f.cs = speed;
  }
  // ---------- find ----------
  index() { const g = this.grid; for (const l of g.values()) l.length = 0; for (const f of this.list) { if (f.dead || f.boss) continue; const k = (Math.floor(f.pos.x / CELL) + 512) * 1024 + Math.floor(f.pos.z / CELL) + 512; let l = g.get(k); if (!l) g.set(k, l = []); l.push(f); } }
  /** calls fn for every living enemy whose cell is within r (bosses always) */
  each(x, z, r, fn) { const a = Math.floor((x - r - 1.5) / CELL), b = Math.floor((x + r + 1.5) / CELL), c = Math.floor((z - r - 1.5) / CELL), d = Math.floor((z + r + 1.5) / CELL); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = this.grid.get((i + 512) * 1024 + j + 512); if (l) for (const f of l) if (!f.dead) fn(f); } for (const f of this.bosses()) if (!f.dead) fn(f); }
  bosses() { return this.run.boss ? [this.run.boss] : NONE; }
  // ---------- every frame ----------
  update(dt) {
    const run = this.run, H = this.H, host = run.host; this.index(); H.begin(dt);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i]; if (f.dead && !f.boss) { f.burst += dt; f.flash = Math.max(0, f.flash - dt * 7); if (f.burst > 1.7) { this.list.splice(i, 1); this.ids.delete(f.id); } continue; }
      f.flash = Math.max(0, f.flash - dt * 7.5); f.flashes += (f.flash - f.flashes) * Math.min(1, dt * 1.8); f.glare = 1 - .82 * clamp((f.flashes - .16) / .34); if (f.stop > 0) { f.stop -= dt; continue; } this.#one(f, dt, host, H);
    }
    if (host) this.#apart(dt);
  }
  #one(f, dt, host, H) {
    const run = this.run, frozen = f.iceT > 0; f.t += dt; let k = dt * f.haste; if (f.slowT > 0) { f.slowT -= dt; k *= f.slowK; if (f.slowT <= 0) f.slowK = 1; }
    if (f.burnT > 0) { f.burnT -= dt; if (host && (f.burnN = (f.burnN ?? .5) - dt) <= 0) { f.burnN = .5; this.apply(f, { dmg: f.burnD * .5, by: f.burnBy, dot: 'fire' }); if (f.dead) return; } } if (f.cold > 0 && f.iceT <= 0) f.cold = Math.max(0, f.cold - dt * .12); if (f.burn > 0 && f.burnT <= 0) f.burn = Math.max(0, f.burn - dt * .15); if (f.shock > 0) f.shock = Math.max(0, f.shock - dt * .2); if (f.shockT > 0) f.shockT -= dt; if (f.weakT > 0) f.weakT -= dt; if (f.guardT > 0) f.guardT -= dt; if (f.iceT > 0 && (f.iceT -= dt) <= 0) f.cold = 0;
    if (host || !run.net.active) f.status = f.iceT > 0 ? 3 : f.shockT > 0 ? 4 : f.burnT > 0 ? 1 : f.cold > .15 || f.slowT > 0 ? 2 : 0;
    if (f.champ) this.#champ(f, dt, host);
    if (f.st === 'spawn') { if (f.t > f.born) { f.st = 'idle'; f.t = 0; } }
    else if (f.dead) f.move = null; // a boss in its last film
    else if (f.stunT > 0) { f.stunT -= dt; if (f.stunT <= 0) { f.st = 'idle'; f.t = 0; } }
    else if (!frozen) {
      if (f.move) { const M = f.move; if (host && M.def.turn && f.target && !f.target.dead) H.face(f, f.target, 9 * M.def.turn, k); if (!M.step(k)) { f.move = null; if (!f.dead) { f.st = 'idle'; f.t = 0; f.wx = f.wz = 0; } } }
      else if (host && run.live) { f.wx = f.wz = 0; H.dt = k; H.f = f; if (f.def.think) call(f.def.think, f, k, H); else H.chase(f, {}); }
    }
    if (f.boss) { f.tickBoss(k, frozen); return; }
    if (!host && f.net) f.yaw = dampAngle(f.yaw, f.net.yaw, 12, dt); if (host || f.dash || f.hop) this.#go(f, dt, k, frozen); else if (f.mine > 0) { f.mine -= dt; this.#go(f, dt, k, frozen); } else this.#follow(f, dt);
    const m = f.squash; f.sqv += (-m * 260 - f.sqv * 15) * Math.min(dt, .03); f.squash = clamp(m + f.sqv * Math.min(dt, .03), -.4, .5);
    if (!f.move) { const v = Math.hypot(f.vx, f.vz); if (f.stunT > 0) this.clip(f, f.stunT > .3 && this.crowds[f.type].clip('stun') ? 'stun' : 'hit', { loop: f.stunT > .3, fade: .05 }); else if (f.st !== 'spawn') this.clip(f, v > .35 ? 'move' : 'idle', { fade: .16, speed: v > .35 ? clamp(v / (f.def.speed || 4) / Math.sqrt(f.scale), .5, 2) : 1 }); }
    if (!frozen) f.ct += k * f.cs; if (f.mix > 0) { f.t0 += k; f.mix = Math.max(0, f.mix - dt / Math.max(.02, f.fade)); if (!f.mix) f.clip0 = null; }
  }
  #go(f, dt, k, frozen) {
    const w = this.run.world, a = f.air || frozen || f.stunT > 0 || f.move && !f.dash ? 0 : 1, ac = (f.def.accel || 9) * dt; if (frozen || f.stunT > 0 || f.move) { f.vx = damp(f.vx, 0, 12, dt); f.vz = damp(f.vz, 0, 12, dt); } else if (a) { f.vx += (f.wx - f.vx) * Math.min(1, ac); f.vz += (f.wz - f.vz) * Math.min(1, ac); }
    let dx = f.vx * k, dz = f.vz * k; if (f.dash && !frozen) { const t = Math.min(k, f.dash.t); dx += f.dash.vx * t; dz += f.dash.vz * t; if ((f.dash.t -= k) <= 0) f.dash = null; } const kv = Math.hypot(f.kx, f.kz); if (kv > .05) { dx += f.kx * dt; dz += f.kz * dt; const q = Math.exp(-(f.air ? 1.6 : 7) * dt); f.kx *= q; f.kz *= q; if (f.bowl) this.#bowl(f, kv); } else f.bowl = null;
    if (dx || dz) { const wall = w.move(f.pos, dx, dz, Math.min(f.r, 1.2)); if (wall && kv > 7 && !f.big && this.run.host) { this.apply(f, { dmg: f.max * .08, by: f.lastBy, stun: .5 }); f.kx *= -.3; f.kz *= -.3; } }
    const y = this.run.ground(f.pos.x, f.pos.z, f); f.y0 = y; if (f.hop) { const j = f.hop; j.t += k; const u = clamp(j.t / j.s); f.pos.y = y + 4 * j.h * u * (1 - u); if (u >= 1) f.hop = null; } else if (f.air) { f.vy -= 24 * dt; f.pos.y += f.vy * dt; if (f.pos.y <= y) { f.pos.y = y; f.air = false; f.sqv -= 2.4; if (f.vy < -9 && this.run.host) this.apply(f, { dmg: Math.min(f.max * .12, 40), by: f.lastBy, dot: 'fall' }); } } else f.pos.y = f.def.fly ? damp(f.pos.y, y + (f.fly ?? f.def.fly), 5, dt) : damp(f.pos.y, y, 20, dt);
  }
  #follow(f, dt) { const n = f.net; if (!n) return; const x = f.pos.x, z = f.pos.z, k = 1 - Math.exp(-11 * dt); n.x += n.vx * dt; n.z += n.vz * dt; if (Math.hypot(n.x - x, n.z - z) > 7) { f.pos.x = n.x; f.pos.z = n.z; } else { f.pos.x += (n.x - x) * k; f.pos.z += (n.z - z) * k; } f.pos.y = damp(f.pos.y, this.run.ground(f.pos.x, f.pos.z) + n.y, 16, dt); f.vx = damp(f.vx, n.vx, 12, dt); f.vz = damp(f.vz, n.vz, 12, dt); }
  /** an enemy that flies into others (upgrade Domino) */
  #bowl(f, v) { if (v < 4) { f.bowl = null; return; } const B = f.bowl; this.each(f.pos.x, f.pos.z, f.r + 1, g => { if (g === f || g.boss || B.once.has(g) || Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) > f.r + g.r + .3) return; B.once.add(g); this.run.fx.hit({ at: g.pos.clone().setY(g.pos.y + g.h * .5), size: 1, kind: 'blunt' }); this.apply(g, { dmg: B.dmg, by: B.by, kx: f.kx * .8, kz: f.kz * .8, stun: .3, num: true }); }); }
  /** they do not stand inside each other */
  #apart(dt) {
    const L = this.list, k = Math.min(1, 9 * dt); for (const f of L) { if (f.dead || f.boss || f.hop || f.dash) continue; this.each(f.pos.x, f.pos.z, f.r + 1, g => { if (g === f || g.boss || g.dead) return; const dx = f.pos.x - g.pos.x, dz = f.pos.z - g.pos.z, d = Math.hypot(dx, dz), m = (f.r + g.r) * .92; if (d >= m) return; const q = (m - d) * k * g.mass / (f.mass + g.mass), i = d > .01 ? 1 / d : 0; f.pos.x += (i ? dx * i : f.spread - .5) * q; f.pos.z += (i ? dz * i : g.spread - .5) * q; }); if (this.run.boss && !this.run.boss.dead) { const b = this.run.boss, dx = f.pos.x - b.pos.x, dz = f.pos.z - b.pos.z, d = Math.hypot(dx, dz), m = f.r + b.r * .8; if (d < m && d > .01) { f.pos.x += dx / d * (m - d) * k; f.pos.z += dz / d * (m - d) * k; } } }
  }
  /** big ones stand in the way of a bean, small ones are pushed aside */
  block(b) { this.each(b.pos.x, b.pos.z, 2.5, f => { if (f.st === 'spawn' || f.def.ghost || f.solid === false || b.pos.y > f.pos.y + f.h * .8) return; const dx = b.pos.x - f.pos.x, dz = b.pos.z - f.pos.z, d = Math.hypot(dx, dz), m = b.r * .8 + f.r * (f.boss ? .85 : .8); if (d >= m || d < .01) return; const heavy = f.boss ? 1 : f.big ? .85 : .3; b.pos.x += dx / d * (m - d) * heavy; b.pos.z += dz / d * (m - d) * heavy; if (this.run.host && !f.boss) { f.pos.x -= dx / d * (m - d) * (1 - heavy); f.pos.z -= dz / d * (m - d) * (1 - heavy); } if (f.boss) this.run.world.push(b.pos, b.r); }); }
  // ---------- attacks ----------
  attack(f, name, data) { const def = (f.def.attacks || f.def.moves)?.[name]; if (!def) return false; const s = Math.random() * 1e6 | 0; this.run.tell({ t: 'fa', i: f.id, n: name, s, d: data, y: round(f.yaw), x: round(f.pos.x), z: round(f.pos.z) }); this.begin(f, name, s, data); return true; }
  begin(f, name, seed, data) {
    const def = (f.def.attacks || f.def.moves)?.[name]; if (!def) return; this.halt(f, true); const a = new FoeCtx(this.run, f, seed, data); f.move = new MoveRun(def, a, { speed: 1 }); f.st = 'attack'; f.t = 0; f.atk = name; f.vx *= .3; f.vz *= .3; if (def.clip) this.clip(f, def.clip, { loop: !!def.loop, fade: def.fade ?? .1, again: true, speed: 1 });
  }
  halt(f, quiet) { if (f.move) { const m = f.move; f.move = null; m.stop(true); if (!quiet && this.run.host && !f.boss && !f.dead) this.run.tell({ t: 'hf', i: f.id }); } f.dash = null; if (f.hop) { f.hop = null; if (!f.boss) { f.air = true; f.vy = 0; } } }
  // ---------- damage (host) ----------
  /** h: { dmg, by, crit, kx, kz, up, stun, burn, frost, shock, weak, dot, num } */
  apply(f, h) {
    if (f.dead || f.ghosted) return; if (f.weakT > 0 && !h.dot) h.dmg *= f.weakX; if (f.boss) { f.takeBoss(h); return; } if (f.shieldHp > 0) { f.shieldHp -= h.dmg; if (f.shieldHp <= 0) this.run.show('shieldOff', f.id); h.dmg *= .25; h.stun = 0; }
    f.hp -= h.dmg; f.lastBy = h.by ?? f.lastBy; if (h.num) this.run.number(f, h.dmg, 'hit'); if (h.dot) { f.flash = Math.max(f.flash, .25); if (h.dot === 'fire') this.run.number(f, h.dmg, 'burn'); }
    if (h.weak) { f.weakT = 1; f.weakX = h.weak; } if (h.burn && f.burnT <= 0) { f.burn += h.burn / Math.sqrt(f.big ? 3 : 1); if (f.burn >= 1) { f.burn = 0; f.burnT = 3.2; f.burnN = .3; f.burnD = clamp(h.dmg * .55, f.max * .03, f.max * .3) * (h.burnX || 1); f.burnBy = h.by; } } if (h.frost && f.iceT <= 0) { f.cold += h.frost / (f.big ? 2.6 : 1); if (f.cold >= 1) { f.cold = 0; f.iceT = f.champ ? .9 : 1.9; f.slowT = 0; this.halt(f); f.st = 'idle'; this.run.show('ice', f.id); } else this.slow(f, 1 - f.cold * .5, .8); } if (h.shock) { f.shock += h.shock / (f.big ? 2 : 1); if (f.shock >= 1) { f.shock = 0; f.shockT = .7; h.stun = Math.max(h.stun || 0, f.big ? .25 : .7); } }
    const kb = Math.hypot(h.kx || 0, h.kz || 0) / f.mass; if (kb) { f.kx += h.kx / f.mass; f.kz += h.kz / f.mass; const v = Math.hypot(f.kx, f.kz), m = 24; if (v > m) { f.kx *= m / v; f.kz *= m / v; } if (h.bowl && kb > 5) f.bowl = { dmg: h.bowl, by: h.by, once: new Set([f]) }; }
    if (h.up && f.mass < 5 && !f.def.fly) { const u = h.up / Math.sqrt(Math.max(.6, f.mass)); if (u > 2) { f.air = true; f.vy = Math.max(f.vy, Math.min(11, u)); if (!f.move || !armored(f)) this.halt(f); } }
    const flinch = f.def.size === 's' && !f.champ ? .26 : f.def.size === 'm' && !f.champ && kb > 1.6 ? .24 : 0, st = Math.max(h.stun ? h.stun / (f.champ ? 3 : f.big ? 1.6 : 1) : 0, h.dot ? 0 : flinch); if (st > 0 && !(f.move && armored(f) && !h.stun) && f.st !== 'spawn') { this.halt(f); f.stunT = Math.max(f.stunT, st); f.st = 'stun'; f.t = 0; if (!f.boss) this.clip(f, 'hit', { loop: false, fade: .03, again: true }); }
    if (f.hp <= 0) this.kill(f, h);
  }
  /** on the machine of a guest: shows at once what the host will say a moment later */
  guess(f, h) {
    f.hitAt = performance.now() / 1000; if (f.boss || f.dead || f.shieldHp > 0) return; const kb = Math.hypot(h.kx || 0, h.kz || 0) / f.mass, safe = f.move && armored(f) && !h.stun; if (kb) { f.kx = clamp(f.kx + h.kx / f.mass, -24, 24); f.kz = clamp(f.kz + h.kz / f.mass, -24, 24); }
    if (h.up && f.mass < 5 && !f.def.fly) { const u = h.up / Math.sqrt(Math.max(.6, f.mass)); if (u > 2) { f.air = true; f.vy = Math.max(f.vy, Math.min(11, u)); if (!safe) this.halt(f, true); } }
    const flinch = f.def.size === 's' && !f.champ ? .26 : f.def.size === 'm' && !f.champ && kb > 1.6 ? .24 : 0, st = Math.max(h.stun ? h.stun / (f.champ ? 3 : f.big ? 1.6 : 1) : 0, flinch); if (st > 0 && !safe && f.st !== 'spawn') { this.halt(f, true); f.stunT = Math.max(f.stunT, st); f.st = 'stun'; f.t = 0; this.clip(f, 'hit', { loop: false, fade: .03, again: true }); }
    if (kb > .3 || f.air) f.mine = Math.max(f.mine || 0, .16 + Math.min(.25, (this.run.net.ping || 60) / 1000));
  }
  slow(f, k, s) { if (f.boss) k = 1 - (1 - k) * .4; if (k < f.slowK || f.slowT < .1) f.slowK = k; f.slowT = Math.max(f.slowT, s); }
  kill(f, h) { if (f.dead) return; const y = h.kx || h.kz ? Math.atan2(h.kx, h.kz) : f.yaw + Math.PI, q = clamp(Math.hypot(h.kx || 0, h.kz || 0) * .9 + 2.5, 3, 13); this.run.tell({ t: 'kl', i: f.id, b: h.by ?? null, y: round(y), q: round(q) }); this.fall(f, h.by, y, q); if (f.def.onDeath) call(f.def.onDeath, f, this.H); this.run.onKill(f, h.by); }
  /** every machine: it bursts into its own faces */
  fall(f, by, yaw, force) {
    f.dead = true; f.hp = 0; this.halt(f); f.burst = .001; f.burstYaw = yaw; f.force = force; f.flash = .7; f.kx = f.kz = 0; const at = f.pos.clone(); at.y += f.h * .5; if (f.crown) { f.crown.removeFromParent(); f.crown = null; } f.aura?.stop?.(); if (f.def.onFall) call(f.def.onFall, f, this.run); const n = this.run.killsNow = (this.run.killsNow || 0) + 1;
    if (n < 7) { this.run.fx.shards({ at, n: f.big ? 12 : 3.75, colors: f.def.colors, speed: 5 + force * .3, up: 4, size: f.big ? .22 : .13, life: .8, dir: yaw, spread: .75 }); this.run.fx.puff({ at, n: f.big ? 6.75 : 2.25, color: '#efe3c8', size: .3 * f.scale, life: .5, up: 1, spread: f.r }); this.run.sfx(f.def.sfx?.die || 'shatter_s', { at: f.pos, vol: n > 3 ? .4 : .8 }); }
    const b = this.run.beans.get(by); if (b?.local) { b.count.kills++; if (f.champ) b.count.champions++; if (b.form.on?.kill) call(b.form.on.kill, b.fctx, f); b.fire('kill', f); } else if (b) b.count.kills++;
  }
  // ---------- champions ----------
  #champ(f, dt, host) {
    if (f.crown) { f.crown.position.set(f.pos.x, f.pos.y + f.h + .25 + Math.sin(f.t * 3) * .06, f.pos.z); f.crown.rotation.y += dt * 1.2; } if (f.st === 'spawn') return; f.trickT = (f.trickT ?? 2.5) - dt; if (f.shieldHp > 0 && !f.aura) f.aura = this.run.fx.aura({ follow: () => f.pos, r: f.r * 1.5, h: f.h * 1.15, color: '#ffe27a', life: 1e6 }); if (f.shieldHp <= 0 && f.aura) { f.aura.stop(); f.aura = null; }
    if (f.trickT > 0 || !host) return; if (f.champ === 'fire') { f.trickT = .8; this.run.show('fire', f.id, [round(f.pos.x), round(f.pos.z)]); } else if (f.champ === 'frost') { f.trickT = 5; this.run.show('frost', f.id); } else if (f.champ === 'shield') { f.trickT = 11; if (f.shieldHp <= 0) { f.shieldHp = f.max * .22; this.run.show('shieldOn', f.id); } } else f.trickT = 99;
  }
  // ---------- draw ----------
  draw(cam) {
    for (const k in this.crowds) this.crowds[k].begin(); const c = cam.position;
    for (const f of this.list) { if (f.boss || Math.abs(f.pos.x - c.x) + Math.abs(f.pos.z - c.z) > 150) continue; const rise = f.st === 'spawn' && !f.own, s = rise ? grow(f.t / .5) : 1, d = VIEW; d.x = f.pos.x; d.y = f.pos.y + (rise ? -(1 - Math.min(1, f.t / .35)) * f.h * .5 : 0); d.z = f.pos.z; d.yaw = f.yaw; d.scale = f.scale * s; d.clip = f.clip; d.t = f.ct; d.loop = f.loop; d.clip0 = f.clip0; d.t0 = f.t0; d.loop0 = f.loop0; d.mix = f.mix; d.flash = f.dead ? f.flash : f.flash * f.glare; d.burst = f.burst; d.burstYaw = f.burstYaw; d.force = f.force; d.status = f.status; d.gold = f.champ ? 1 : 0; d.h = f.h; d.squash = f.squash; this.crowds[f.type].add(d); }
    for (const k in this.crowds) this.crowds[k].end();
  }
  clear() { for (const f of this.list) { this.halt(f); f.crown?.removeFromParent(); f.aura?.stop?.(); f.gone?.(); } this.list.length = 0; this.ids.clear(); this.grid.clear(); }
  dispose() { this.clear(); for (const k in this.crowds) this.crowds[k].mesh.removeFromParent(); this.crowds = {}; }
}
const NONE = [], VIEW = {}, round = v => Math.round(v * 100) / 100, armored = f => f.move?.def.armor || f.champ, grow = t => t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, strip = o => { const r = {}; for (const k of ['champ', 'scale', 'hp']) if (o[k]) r[k] = o[k]; return r; };

// ---------- H: what an enemy's head can do (only on the host) ----------
class Host {
  constructor(run, foes) { this.run = run; this.foes = foes; this.dt = 0; this.busy = new Map(); }
  begin() { const b = this.busy; b.clear(); for (const f of this.foes.list) if (!f.dead && f.st === 'attack' && !f.boss && f.target) b.set(f.target, (b.get(f.target) || 0) + 1); }
  rand() { return Math.random(); }
  beans() { return this.run.prey; }
  target(f) {
    const T = f.target; if (T && !T.dead && !T.safe && (f.lockT = (f.lockT || 0) - this.dt) > 0) return T; f.lockT = 1 + Math.random(); let best = null, bs = 1e9; for (const b of this.run.baits) if (!b.dead) { const d = Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z); if (d < 11 && d < bs) { bs = d; best = b; } } if (best) { f.lockT = .5; return f.target = best; }
    for (const b of this.run.prey) { const d = Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z) * (b === T ? .8 : 1); if (d < bs) { bs = d; best = b; } } return f.target = best;
  }
  dist(f) { const t = this.target(f); return t ? Math.hypot(t.pos.x - f.pos.x, t.pos.z - f.pos.z) : 1e9; }
  angle(f) { const t = this.target(f); return t ? angle(Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z) - f.yaw) : 0; }
  face(f, to, rate = 7, dt = this.dt) { const p = to.pos || to, y = Math.atan2(p.x - f.pos.x, p.z - f.pos.z); f.yaw = turnTo(f.yaw, y, Math.max(.4, Math.abs(angle(y - f.yaw))) * rate * dt); }
  move(f, dx, dz, speed = 1) { const l = Math.hypot(dx, dz); if (l < 1e-4) return; const v = f.def.speed * speed / l; f.wx = dx * v; f.wz = dz * v; }
  chase(f, { stop = 1.4, speed = 1, strafe = 0, keep = 0, turn = 8 } = {}) {
    const t = this.target(f); if (!t) return this.wander(f); const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, gap = d - (t.r || .45) - f.r; let x = dx / d, z = dz / d;
    if (keep && gap < keep) { this.move(f, -x + z * strafe, -z - x * strafe, speed * .8); this.face(f, t, turn); return; }
    if (gap > stop) { if (!t.isBait && d > 3) { const m = this.run.world.flow.dir(f.pos.x, f.pos.z, out, Math.min(1.4, f.r)); if (m < 1e8 && (out.x || out.z)) { x = out.x; z = out.z; } } const s = d < 9 ? strafe : 0; this.move(f, x + z * s, z - x * s, speed); if (d > 5) f.yaw = turnTo(f.yaw, Math.atan2(f.wx, f.wz), turn * this.dt); else this.face(f, t, turn); return; }
    if (strafe) this.move(f, z * strafe + x * .1, -x * strafe + z * .1, speed * Math.min(1, Math.abs(strafe)) * .7); this.face(f, t, turn);
  }
  flee(f, speed = 1) { const t = this.target(f); if (!t) return; const dx = f.pos.x - t.pos.x, dz = f.pos.z - t.pos.z; this.move(f, dx, dz, speed); f.yaw = turnTo(f.yaw, Math.atan2(dx, dz), 8 * this.dt); }
  wander(f, speed = .45) { const d = f.d; d.wT = (d.wT || 0) - this.dt; if (d.wT <= 0) { d.wT = 1 + Math.random() * 2.5; const c = this.run.world.regions[this.run.region].center; d.wA = Math.atan2(c.x - f.pos.x, c.z - f.pos.z) + (Math.random() - .5) * 3; } this.move(f, Math.sin(d.wA), Math.cos(d.wA), speed); f.yaw = turnTo(f.yaw, d.wA, 4 * this.dt); }
  /** starts an attack if the bean is near enough, in front, and not too many others attack it already */
  tryAttack(f, name, { range, cd } = {}) {
    const D = (f.def.attacks || f.def.moves)?.[name], t = this.target(f); if (!D || !t || this.run.time < (f.cds[name] || 0)) return false; const d = Math.hypot(t.pos.x - f.pos.x, t.pos.z - f.pos.z) - (t.r || .45); if (d > (range ?? D.range ?? 2) * f.scale || D.min && d < D.min) return false; if (Math.abs(this.angle(f)) > (D.aim ?? .6)) { this.face(f, t, 11); return false; }
    if (!f.boss && !f.big) { const n = this.busy.get(t) || 0; if (n >= this.run.tokens) return false; this.busy.set(t, n + 1); } f.cds[name] = this.run.time + D.dur + (cd ?? D.cd ?? 1.5) * (.8 + .5 * Math.random()); return this.foes.attack(f, name);
  }
  attack(f, name, data) { const D = (f.def.attacks || f.def.moves)?.[name]; if (D) f.cds[name] = this.run.time + D.dur + (D.cd || 0); return this.foes.attack(f, name, data); }
  ready(f, name) { return this.run.time >= (f.cds[name] || 0); }
  near(f, r) { const l = []; this.foes.each(f.pos.x, f.pos.z, r, g => { if (g !== f && !g.boss && Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) < r) l.push(g); }); return l; }
  spawn(type, x, z, o) { return this.foes.spawn(type, x, z, o); }
  // bosses
  nextForm(b) { this.run.tell({ t: 'bf', n: b.formN + 1 }); b.toForm(b.formN + 1); }
  mend(b, id) { this.run.tell({ t: 'bm', p: id }); b.mend(id); }
  stun(b, s) { this.run.tell({ t: 'bs', s }); b.stunFor(s); }
}
