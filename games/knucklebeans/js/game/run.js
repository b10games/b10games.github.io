// One run: from bare fists at the beginning of a map to its last boss - or until every bean is on the ground.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { facet } from '../core/facet.js';
import { Cam } from '../core/camera.js';
import { Bean } from './bean.js';
import { Foes, FOES } from './foes.js';
import { Boss, BOSSES } from './boss.js';
import { Shots, strike, hurtBeans } from './combat.js';
import { Pickups } from './pickups.js';
import { Director, MODES } from './director.js';
import { UPGRADES, draw } from './upgrades.js';
import { BeanCtx, call } from './moves.js';
import { angle, clamp, damp, pick, shuffle } from '../core/util.js';

const V3 = THREE.Vector3, tmp = new V3(), LOOK = { x: 0, y: 0 }, SOLO = { active: false, now: () => performance.now() / 1000, send() {}, host: true };
export const FORM_AT = [10, 20];
/** experience from level l to l + 1 */
export const xpNeed = l => Math.round(6 + 4.6 * l + .62 * l * l);

export class Run {
  /** o: { mode, seed, players: [{ id, name, color, look, you }], net, host } */
  constructor(app, o) {
    this.app = app; this.engine = app.engine; this.scene = app.engine.scene; this.world = app.world; this.map = app.world.map; this.fx = app.fx; this.input = app.input; this.ui = app.ui; this.net = o.net || SOLO; this.host = o.host !== false; this.seed = o.seed || Math.random() * 1e6 | 0; this.mode = MODES[o.mode] || MODES.normal; this.group = null;
    this.cam = new Cam(app.engine.camera); this.cam.shakeOn = app.settings?.shake ?? 1; this.cam.ground = (x, z) => this.world.groundY(x, z);
    Object.assign(this, { time: 0, clock: 0, played: 0, live: false, over: false, level: 1, xp: 0, region: 0, kills: 0, rage: 0, flow: 1, slow: 1, slowT: 0, frozen: false, film: 0, combo: 0, comboT: 0, comboMax: 1, bestCombo: 0, hpK: 1, bossHpK: 1, foeDmg: 1, tokens: 2, rerolls: 2, killsNow: 0, champions: 0, bossesDown: 0, boss: null, gate: null, forms: ['base'] });
    this.beans = new Map(); this.prey = []; this.baits = new Set(); this.timers = []; this.ents = []; this.zones = []; this.holes = []; this.queue = []; this.choice = null; this.weapons = app.weaponIds || []; this.out = { hits: [], hit: (f, h) => this.out.hits.push([f.boss ? 'boss' : f.id, h]) };
    this.mat = facet(); this.foes = new Foes(this); this.shots = new Shots(this, this.mat); this.pickups = new Pickups(this, this.mat); this.director = this.host ? new Director(this) : null; this.world.reset(); this.fx.clear?.();
    for (const p of o.players) this.join(p); this.me = [...this.beans.values()].find(b => b.local); this.place();
  }
  get showNumbers() { return this.app.settings?.numbers !== false; }
  get canPlay() { return this.live && !this.frozen && this.film <= 0 && !this.choice; }
  get left() { return this.mode.total - this.time; }
  // ---------- beans ----------
  join(p) { const b = new Bean(this, p, !!p.you); b.gone = false; b.lives = 0; this.beans.set(p.id, b); return b; }
  /** a friend steps out of the run for good, or for a while */
  leave(id) { const b = this.beans.get(id); if (!b || b.local) return; b.gone = true; b.dispose(); this.beans.delete(id); if (this.choice) this.#chosen(); this.checkEnd(); }
  /** everybody at the start of the region */
  place() { const e = this.world.regions[this.region].entry, c = this.world.regions[this.region].center, yaw = Math.atan2(c.x - e.x, c.z - e.z), L = [...this.beans.values()]; L.forEach((b, i) => { const s = (i - (L.length - 1) / 2) * 1.7; b.pos.set(e.x + Math.cos(yaw) * s, 0, e.z - Math.sin(yaw) * s); this.world.push(b.pos, .5); b.pos.y = this.ground(b.pos.x, b.pos.z); b.yaw = yaw; b.vel.set(0, 0, 0); b.safeAt = b.pos.clone(); }); this.cam.snap(this.me.pos, yaw); }
  begin() {
    const R = this.world.regions[0], e = this.me.pos, yaw = this.me.yaw; this.engine.focus.copy(e); this.ui?.hud?.reset?.(); this.world.setRegion(0); this.world.mood(0); this.app.audio?.music?.(this.map.music[0]);
    const T = this.quickStart ? .2 : 4.2; this.film = T; if (T > 1) { this.cam.play([[0, { at: [-9, 13, -17], look: [0, 6, 60], fov: 62 }], [2.4, { at: [-3.2, 2.6, 4.4], look: [0, 1, 0], fov: 46 }], [4.2, { at: [0, 3.4, -7.5], look: [0, 1.6, 3], fov: 58 }]], T, e, yaw); for (const b of this.beans.values()) b.film('laugh'); }
    this.after(T > 1 ? .5 : 0, () => this.ui?.hud?.region?.(R.name, this.map.name)); this.after(T, () => { for (const b of this.beans.values()) if (b.act === 'film') b.act = 'free'; this.live = true; this.announce('FIGHT!', { sub: 'With your bare fists', color: '#ffd23f', time: 1.6 }); });
  }
  // ---------- small services ----------
  tell(m) { if (this.net.active) this.net.send(m); }
  sfx(name, o) { const a = this.app.audio; if (!a?.sfx) return; if (o?.at && tmp.copy(o.at).distanceToSquared(this.cam.focus) > 3600) return; a.sfx(name, o); }
  after(s, fn) { this.timers.push({ t: this.clock + s, fn }); }
  ent(e) { e.t = 0; if (e.obj && !e.obj.parent) this.scene.add(e.obj); this.ents.push(e); return e; }
  ground(x, z, f) { if (this.holes.length && !f?.def?.fly && this.holeAt(x, z)) return this.world.groundY(x, z) - 40; return this.world.groundY(x, z); }
  holeAt(x, z) { for (const h of this.holes) if (Math.hypot(x - h.x, z - h.z) < h.r) return h; return null; }
  near(p, r) { const l = []; this.foes.each(p.x, p.z, r, f => { if (f.st === 'spawn' && f.boss) return; if (Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < r + f.r) l.push(f); }); return l; }
  nearest(p, r, skip) { let b = null, bd = 1e9; this.foes.each(p.x, p.z, r, f => { if (f.dead || skip?.has?.(f)) return; const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) - f.r; if (d < r && d < bd) { bd = d; b = f; } }); return b; }
  nearestBean(p) { let b = null, bd = 1e9; for (const q of this.beans.values()) { if (q.dead) continue; const d = (q.pos.x - p.x) ** 2 + (q.pos.z - p.z) ** 2; if (d < bd) { bd = d; b = q; } } return b; }
  /** what a bean can aim at: enemies, open spots of the boss and what he put into the world */
  targets() {
    if (this.aimAt && this.aimT === this.clock) return this.aimAt; this.aimT = this.clock; const l = this.foes.list.filter(f => !f.dead && !(f.boss && f.def.body === false)), B = this.boss; if (B && !B.dead && B.st !== 'spawn') { for (const t of B.targets) l.push(t); for (const id in B.parts) { const p = B.parts[id]; if (!B.open(p)) continue; const at = B.partPos(p, tmp); if (at.y - (p.r || .8) > this.world.groundY(at.x, at.z) + 3) continue; const q = p.aim_ = p.aim_ || { pos: new V3(), get dead() { return B.dead || !B.open(p) || B.parts[id] !== p; } }; q.r = (p.r || .8) * B.scale * .8; q.pos.copy(at); l.push(q); } } return this.aimAt = l;
  }
  strike(b, shape, o, c) { return strike(this, b, shape, o, c); }
  hurtBeans(f, shape, dmg, o) { return hurtBeans(this, f, shape, dmg, o || {}); }
  shakeAt(p, s, sec) { const d = Math.hypot(p.x - this.cam.focus.x, p.z - this.cam.focus.z); this.cam.shake(s * clamp(1.25 - d / 34), sec); }
  number(f, dmg, kind) { if (this.showNumbers) this.num(tmp.copy(f.pos).setY(f.pos.y + Math.min(f.h, 5) + .3), dmg, kind); }
  /** a damage number: smaller and fewer when very much happens at once, short when it is long */
  num(at, dmg, kind) {
    const t = this.clock, n = Math.max(1, Math.round(dmg)); this.numN = Math.max(0, (this.numN || 0) - (t - (this.numT ?? t)) * 45); this.numT = t; if (this.numN > 14 && kind !== 'crit' && kind !== 'big' || this.numN > 24) return; this.numN++;
    this.fx.num({ at, text: n < 1e4 ? n : n < 1e5 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n / 1e3) + 'k', kind, size: 1 - Math.min(.42, this.numN * .03) });
  }
  announce(text, o) { this.ui?.hud?.big?.(text, o); }
  emote(b, id) { if (b.local) { const mine = b.info?.look?.emote; id = mine && Math.random() < .6 ? mine : pick(['dance1', 'dance2', 'cheer', 'flip', 'laugh', 'wave']); this.tell({ t: 'em', e: id }); } const c = b.model.clip(id) || b.model.clip('dance1'); if (!c) return; b.emote = c.name; b.emoteT = Math.max(2.2, c.dur); b.model.setMood('happy', 2.5); if (b.local) this.cam.punch(1); }
  // ---------- areas that stay ----------
  /** o: { at, r, life, dps, slow, color, hole, look: false } hurts the beans that stand in it (each machine its own bean) */
  zone(f, o) {
    const at = new V3(o.at.x, 0, o.at.z); at.y = this.world.groundY(at.x, at.z); const z = { f, at, r: o.r || 2, t: 0, tick: .15, life: o.life ?? 3, dps: o.dps || 0, slow: o.slow, off: false, mul: f?.champ ? 1.3 : 1, stop: () => { z.off = true; } }; if (o.hole) { z.hole = { x: at.x, z: at.z, r: z.r }; this.holes.push(z.hole); }
    if (o.look !== false && !o.hole) { this.fx.decal({ at, r: z.r, kind: o.slow && !o.dps ? 'frost' : 'puddle', color: o.color, life: z.life }); z.color = o.color || '#ff8a4a'; } this.zones.push(z); return z;
  }
  #zones(dt) {
    const b = this.me; let n = 0; for (const z of this.zones) { z.t += dt; if (z.off || z.t > z.life) { if (z.hole) this.holes.splice(this.holes.indexOf(z.hole), 1); continue; } this.zones[n++] = z; if ((z.tick -= dt) > 0) continue; z.tick = .4; if (z.color && Math.random() < .6) this.fx.puff({ at: z.at, n: 1, color: z.color, size: .16, life: .6, up: 1.3, spread: z.r * .8 }); if (b.dead || b.pos.y > z.at.y + 1.1 || Math.hypot(b.pos.x - z.at.x, b.pos.z - z.at.z) > z.r + b.r * .4) continue; if (z.slow) { b.slowK = Math.min(b.slowK, z.slow); b.slowT = Math.max(b.slowT, .5); } if (z.dps) b.hurt(z.dps * .4 * this.foeDmg * z.mul, { zone: true }); } this.zones.length = n;
  }
  /** host: something happens to an enemy that everybody should see */
  show(kind, id, d) { this.tell({ t: 'sh', k: kind, i: id, d }); this.shown(kind, id, d); }
  shown(kind, id, d) {
    const f = this.foes.get(id); if (!f) return; const at = tmp.copy(f.pos).setY(f.pos.y + f.h * .5); if (kind === 'ice') { this.fx.shards({ at, n: 9, colors: ['#bfeaff', '#ffffff', '#7fc7ff'], speed: 3, up: 3, size: .13, life: .6 }); this.sfx('ice_on', { at: f.pos, vol: .7 }); if (!this.host) f.iceT = 1.9; } else if (kind === 'shieldOff') { f.shieldHp = 0; this.fx.shards({ at, n: 18, colors: ['#ffe27a', '#fff6d0'], speed: 6, up: 4, size: .16, life: .7, glow: true }); this.sfx('shield_break', { at: f.pos }); } else if (kind === 'shieldOn') { if (!this.host) f.shieldHp = 1; this.fx.ring({ at: f.pos, r: f.r * 2.4, color: '#ffe27a', life: .5, kind: 'glow' }); this.sfx('e_shield', { at: f.pos }); }
    else if (kind === 'fire') { this.zone(f, { at: new V3(d[0], 0, d[1]), r: 1.35, life: 4, dps: 9, color: '#ff7a2a' }); this.fx.flame?.({ at: new V3(d[0], this.world.groundY(d[0], d[1]), d[1]), r: .7, h: .9, life: 3.6 }); } else if (kind === 'frost') { this.fx.warn({ at: f.pos, circle: 5, r: 5, time: .9, color: '#8fd8ff' }); this.after(.9, () => { if (f.dead) return; this.fx.ring({ at: f.pos, r: 5, color: '#bfeaff', life: .5, kind: 'ice' }); this.sfx('ice_burst', { at: f.pos }); this.hurtBeans(f, { circle: 5 }, 8, { kb: 1, slow: .45 }); }); }
  }
  /** an upgrade of bean b does its thing, for everybody to see */
  proc(b, id, d) { if (b.local) this.tell({ t: 'up', i: id, d }); const U = UPGRADES[id]; if (!U?.play) return; const c = new BeanCtx(b, b.form, (this.seed + (b.procs = (b.procs || 0) + 1) * 7919) % 1e6, { kind: 'up' }); call(U.play, c, d, b.up[id] || 1); }
  bossSend(b, name, d) { this.tell({ t: 'bx', n: name, d }); this.bossGot(name, d); }
  bossGot(name, d) { const b = this.boss; if (b) call(b.def.on?.[name], b, d, b.actx); }
  // ---------- feedback for the own bean ----------
  hitCount(n, ult) { this.combo += n; this.comboT = this.comboMax = 2.6; this.bestCombo = Math.max(this.bestCombo, this.combo); if (!ult) this.#charge(n * .1); }
  /** never by the ultimate itself: not while it runs, and not by what it hits afterwards (combat.js marks those: ultAt) */
  #charge(k) { const b = this.me, U = b.form.ult; if (!U || b.dead || b.move?.kind === 'ult') return; const a = b.charge; b.charge = Math.min(1, b.charge + k * b.stats.charge / (U.charge || 40)); if (a < 1 && b.charge >= 1) { this.sfx('ui_ready'); this.fx.ring({ at: b.pos, r: 2.4, color: b.form.colors?.[2] || '#ffd23f', life: .5, kind: 'glow' }); } }
  perfect(b) { this.fx.ring({ at: b.pos, r: 2.2, color: '#d9ccff', life: .4, kind: 'glow' }); this.fx.ghost(b.model.obj, { color: '#b9a4ff', life: .4 }); this.fx.num({ at: tmp.copy(b.pos).setY(b.pos.y + 2), text: 'PERFECT', kind: 'info' }); this.sfx('time_slow', { at: b.pos, vol: .5 }); this.cam.punch(-1.4); if (!this.net.active) this.slowmo(.35, .28); }
  slowmo(k, s) { this.slow = k; this.slowT = s; }
  beanHurt(b, dmg, yaw, big) { const k = clamp(dmg / b.maxHp * 2.6, .18, 1); this.ui?.hud?.hurt?.(k, yaw === null ? null : angle(this.cam.yaw - yaw)); this.cam.shake(.16 + k * .4, .25); this.sfx(big ? 'hit_heavy' : 'hurt', { at: b.pos }); this.sfx('hurt', { at: b.pos }); this.fx.shards({ at: tmp.copy(b.pos).setY(b.pos.y + .9), n: 6, color: b.model.look.body, speed: 4, up: 3, size: .09, life: .5 }); if (b.hp > 0 && b.hp / b.maxHp < .3) this.sfx('lowhp'); }
  // ---------- down and up again ----------
  beanDown(b) {
    this.sfx('down', { at: b.pos }); this.fx.ring({ at: b.pos, r: 2.5, color: '#ff5a5a', life: .6, kind: 'dust' }); if (!b.local) { this.announce(`${b.name} is down!`, { sub: 'Lift them up with E', color: '#ff8a8a', time: 1.8 }); return; }
    if (!this.net.active && !b.lives) { b.lives = 1; this.slowmo(.3, 1.2); this.after(1.1, () => { if (this.over) return; this.announce('GET UP!', { sub: 'Your one second chance', color: '#ffd23f', color2: '#ff8a3c' }); this.revive(b, .6); }); return; } this.checkEnd();
  }
  revive(b, k) { b.leftT = 0; b.model.obj.visible = true; if (b.local) b.rise(k); else { b.act = 'getup'; b.actT = .7; const c = b.model.clip('revive'); b.model.anim.low.play(c, { fade: .1, loop: false, again: true }); b.model.anim.up.play(c, { fade: .1, loop: false, again: true }); b.model.setMood('happy', 1.5); } b.lift = 0; this.fx.pillar({ at: b.pos, r: .9, h: 7, color: '#ffe9a8', life: .8 }); this.fx.ring({ at: b.pos, r: 5, color: '#ffe08a', life: .6, kind: 'glow' }); this.sfx('revive', { at: b.pos }); if (this.host) for (const f of this.near(b.pos, 5)) if (!f.boss) this.foes.apply(f, { dmg: 1, kx: Math.sin(Math.atan2(f.pos.x - b.pos.x, f.pos.z - b.pos.z)) * 9, kz: Math.cos(Math.atan2(f.pos.x - b.pos.x, f.pos.z - b.pos.z)) * 9, stun: .8 }); }
  #lifting(dt) { // host: who holds E next to a fallen friend lifts them up
    for (const b of this.beans.values()) { if (b.act !== 'down') continue; let n = 0; for (const h of this.beans.values()) if (h !== b && !h.dead && h.using && Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z) < 2.2) { n++; h.lifting = b; } if (n) { b.lift += dt * n / 2.4; if (b.lift >= 1) { for (const h of this.beans.values()) if (h.lifting === b) { h.count.lifts++; h.lifting = null; } this.tell({ t: 'rv', b: b.id, k: .5 }); this.revive(b, .5); } } else { b.lift = Math.max(0, b.lift - dt * .5); b.leftT -= dt; if (b.leftT <= 0) { b.goOut(); this.tell({ t: 'ot', b: b.id }); this.checkEnd(); } } }
  }
  checkEnd() { if (!this.host || this.over || !this.live) return; for (const b of this.beans.values()) if (!b.dead || !this.net.active && !b.lives) return; this.finish(false); }
  // ---------- enemies fall, levels rise ----------
  /** every machine: shards fly, the ultimate charges */
  fell(f, by) { this.kills++; this.pickups.burst(f.pos, f.def.xp * (f.champ ? 16 : 1) * (f.small ? .5 : 1), !!f.champ || f.big); if (!(this.clock - f.ultAt < 1.5)) this.#charge(by === this.me.id ? (f.champ ? 6 : f.big ? 2 : 1) : .35); }
  onKill(f, by) { this.fell(f, by); if (f.champ) { this.champions++; if (!this.net.active) this.slowmo(.4, .35); } this.director.loot(f); if (this.kills >= this.mode.first && !this.asked && this.live) { this.asked = true; this.choose({ kind: 'weapon' }); } }
  gain(x) { if (this.over) return; const k = clamp(1 + (this.director.expected - this.level) * .17, .22, 2.2) * [...this.beans.values()].reduce((s, b) => s + b.stats.xp, 0) / this.beans.size; this.xp += x * k; while (this.xp >= xpNeed(this.level) && this.level < 40) { this.xp -= xpNeed(this.level); this.level++; this.tell({ t: 'lv', l: this.level }); this.levelUp(); this.choose(FORM_AT.includes(this.level) ? { kind: 'evolve', level: this.level } : { kind: 'upgrade' }); } }
  levelUp() { for (const b of this.beans.values()) { b.recalc(); if (b.dead) continue; if (b.local) b.heal(b.maxHp * .06); this.fx.pillar({ at: b.pos, r: .8, h: 6, color: '#7ff0cf', life: .6 }); this.fx.ring({ at: b.pos, r: 3.2, color: '#7ff0cf', life: .5, kind: 'glow' }); b.model.sq.kick(4); } this.sfx('levelup'); }
  // ---------- choices: the world waits, everybody picks a card ----------
  choose(c) { this.queue.push(c); }
  #nextChoice() { if (this.choice || this.late || !this.queue.length || this.over || this.host && (!this.live || this.film > 0 || this.slowT > 0)) return; const c = this.queue.shift(); if (c.kind === 'weapon' && !this.weapons.length) return; if (this.host) this.tell({ t: 'ch', c: { kind: c.kind, level: c.level, by: c.by } }); this.offer(c); }
  /** the cards appear (every machine) */
  async offer(c) {
    const b = this.me, ui = this.ui, solo = !this.net.active, time = solo ? undefined : 20; this.choice = c; c.done = new Set(); this.app.mouse?.(false); this.sfx('card_show'); const party = () => solo ? undefined : [...this.beans.values()].map(q => ({ id: q.id, name: q.name, color: q.color, done: c.done.has(q.id) })); c.party = party; let msg = null;
    if (c.kind === 'evolve' && b.weapon.id !== 'fists') {
      const form = await ui.evolve.show({ level: c.level, weapon: b.weapon.id, form: b.formId, time, party: party() }); if (this.over) return; b.setWeapon(b.weapon, form); this.forms.push(form); msg = { t: 'pk', f: form }; this.app.played?.(b.weapon.id, form); if (b.local) b.film('evolve');
    } else if (c.kind === 'weapon') {
      const cards = shuffle(this.weapons).slice(0, 3), r = await ui.cards.show({ kind: 'weapon', cards, time, party: party(), title: 'Choose your weapon', sub: 'Your fists have earned it' }); if (this.over) return; const w = this.app.weapons[r.id]; b.setWeapon(w, 'base'); msg = { t: 'pk', w: r.id }; this.app.played?.(r.id, 'base'); b.film('get');
    } else {
      const chest = c.kind === 'chest', luck = b.stats.luck + (chest ? 1.2 : 0), cards = () => draw(b, 3, { luck, min: chest ? 'rare' : null }), deal = c.deal = () => { let l = cards(); if (l.length < 3 && chest) l = draw(b, 3, { luck }); return l; }, first = deal(); if (!first.length) msg = { t: 'pk' }; else { const r = await ui.cards.show({ kind: chest ? 'chest' : 'upgrade', cards: first, rerolls: this.rerolls, time, party: party(), title: chest ? 'Champion\'s chest' : 'Level ' + this.level }); if (this.over) return; const card = (c.now || first)[r.i] || first[0]; b.addUpgrade(card.id, card.step); msg = { t: 'pk', u: card.id, s: card.step }; this.fx.ring({ at: b.pos, r: 2.6, color: '#ffe08a', life: .5, kind: 'glow' }); }
    }
    c.mine = true; this.tell(msg); this.picked(b.id); if (c.go) this.goOn();
  }
  reroll() { const c = this.choice; if (!c?.deal || this.rerolls <= 0) return; this.rerolls--; c.now = c.deal(); this.sfx('reroll'); this.ui.cards.set({ cards: c.now, rerolls: this.rerolls }); }
  /** somebody has chosen; the host lets the world go on when all have */
  picked(id) { const c = this.choice; if (!c) return; c.done.add(id); const p = c.party?.(); if (p) { this.ui.cards.set({ party: p }); this.ui.evolve.set?.({ party: p }); } this.#chosen(); }
  #chosen() { const c = this.choice; if (!c || !this.host) return; for (const b of this.beans.values()) if (!c.done.has(b.id)) return; this.tell({ t: 'go' }); this.goOn(); }
  async goOn() {
    const c = this.choice; if (!c) { const i = this.queue.findIndex(q => q); if (!this.host && i >= 0) this.queue[i].go = true; return; } if (c.ends) return; if (!c.mine) { c.go = true; this.ui.cards.set?.({ time: .01 }); this.ui.evolve.set?.({ time: .01 }); return; } c.ends = true; const b = this.me; if (c.kind === 'evolve' && b.weapon.id !== 'fists') { await this.ui.evolve.hide?.(); if (this.over) return; for (const q of this.beans.values()) if (!q.dead) this.burstForm(q); } else { this.ui.cards.hide?.(); if (c.kind === 'weapon') for (const q of this.beans.values()) if (!q.dead) this.burstForm(q, true); }
    if (this.choice === c) this.choice = null; for (const q of this.beans.values()) { q.inv = Math.max(q.inv, 1.1); if (q.act === 'film') q.act = 'free'; } if (!this.paused) this.app.mouse?.(true);
  }
  /** a new weapon in the hands: light, a ring, everything near flies away */
  burstForm(b, first) { const C = b.form.colors || ['#fff', '#fff', '#fff'], r = first ? 6 : 11; this.fx.pillar({ at: b.pos, r: 1.3, h: 14, color: C[2] || C[0], life: 1 }); this.fx.ring({ at: b.pos, r, color: C[2] || C[0], life: .7, kind: 'glow' }); this.fx.shards({ at: tmp.copy(b.pos).setY(b.pos.y + 1), n: 26, colors: C, speed: 9, up: 6, size: .16, life: 1, glow: true }); if (b.local) { this.cam.shake(.5, .5); this.cam.punch(-3); this.sfx(first ? 'weapon_get' : 'evolve_done', { at: b.pos }); } if (this.host) for (const f of this.near(b.pos, r)) if (!f.boss) { const y = Math.atan2(f.pos.x - b.pos.x, f.pos.z - b.pos.z); this.foes.apply(f, { dmg: first ? 1 : f.max * .6, by: b.id, kx: Math.sin(y) * 12, kz: Math.cos(y) * 12, up: 5, stun: 1 }); } if (!this.net.active && !first) this.slowmo(.35, .5); }
  /** Wild Card: n random upgrades at once */
  wild(b, n) { for (const c of draw(b, n, { skip: ['wild', 'titan'] })) { b.addUpgrade(c.id, c.step); this.tell({ t: 'pk', u: c.id, s: c.step, more: 1 }); this.fx.num({ at: tmp.copy(b.pos).setY(b.pos.y + 1.8 + Math.random()), text: UPGRADES[c.id].name, kind: 'info' }); } }
  // ---------- bosses ----------
  startBoss(id, at) { this.bossDmg = [.66, .84, .96, 1][this.region] ?? 1; if (BOSSES[id].place === 'throne') at = this.world.throne.pos; const p = at.clone ? at.clone() : new V3(at.x, 0, at.z), e = this.me.pos; p.y = this.world.groundY(p.x, p.z); this.film = 99; const b = this.boss = new Boss(this, id, p, { yaw: BOSSES[id].yaw ?? Math.atan2(e.x - p.x, e.z - p.z) }); this.foes.list.push(b); this.foes.ids.set('boss', b); for (const q of this.beans.values()) { q.inv = 99; if (q.local) q.heal(q.maxHp); } this.app.audio?.music?.(b.def.music || 'boss1'); this.sfx('boss_in'); this.cam.extraTo = b.def.camera ?? .28; if (this.film > 90) this.film = b.wait + .1; return b; }
  bossFilm(b, F, out) { this.film = Math.max(.1, b.wait); for (const q of this.beans.values()) { q.stopMove(true); q.inv = Math.max(q.inv, b.wait + 1.2); } if (F?.cam) this.cam.play(F.cam, b.wait, b.pos, b.yaw); if (!out) { this.after(Math.min(1.1, b.wait * .3), () => this.announce(b.def.name, { sub: b.def.title, color: '#ffffff', color2: b.def.colors?.[0] || '#ffd23f', time: 2.6 })); } else { this.sfx('boss_down'); if (!this.net.active) this.slowmo(.3, .7); this.cam.shake(.7, .8); if (this.host) for (const f of this.foes.list) if (!f.dead && !f.boss) this.foes.apply(f, { dmg: 1e9, kx: 6, kz: 0 }); this.shots.clear(); for (const z of this.zones) z.off = true; } }
  bossReady() { this.film = 0; for (const q of this.beans.values()) q.inv = Math.min(q.inv, .6); }
  bossPhase(b, n) { this.cam.shake(.5, .5); this.sfx('boss_phase', { at: b.pos }); this.fx.ring({ at: b.pos, r: 12, color: b.def.colors?.[0] || '#fff', life: .7, kind: 'dust' }); if (this.host) for (let i = 0; i < this.beans.size; i++) { const a = n * 2 + i * Math.PI * 2 / this.beans.size; this.pickups.drop('heart', b.pos.x + Math.sin(a) * 5, b.pos.z + Math.cos(a) * 5); } }
  bossGone(b) {
    const at = b.pos.clone(), last = b.type === this.map.bosses[3]; b.gone(); this.foes.list.splice(this.foes.list.indexOf(b), 1); this.foes.ids.delete('boss'); this.boss = null; this.film = 0; this.cam.extraTo = 0; this.bossesDown++; for (const q of this.beans.values()) { q.inv = 1; q.count.bosses++; if (q.act === 'out') this.revive(q, .5); else if (q.act === 'down') this.revive(q, .5); else if (q.local) q.heal(q.maxHp * .45); }
    if (this.world.now !== this.world.regions[this.region].mood) this.world.mood(this.region, 2.5); if (!this.host) return; if (last) { this.director.beaten(); return; } this.pickups.burst(at.setY(at.y + 1.5), 30 + this.region * 40, true); this.pickups.drop('chest', at.x, at.z); this.director.beaten();
  }
  setRage(n) { this.rage = n; this.tell({ t: 'ra', n }); this.raged(n); }
  raged(n) { this.rage = n; if (n === 1) { const [t, s] = this.map.words.rage; this.announce('OVERTIME', { sub: t, color: '#ff5a5a', color2: '#ffb62e' }); this.sfx(s); } if (this.boss) this.boss.haste = 1 + Math.min(.6, .05 * n); }
  // ---------- up the mountain ----------
  openGate(i) { const s = this.world.openGate(i), B = this.world.bridges?.[i]; this.gate = { i, t: 0 }; this.sfx('gate_open'); this.world.king(['eyes', 'head', 'stand'][i]); this.announce('THE WAY IS OPEN', { sub: 'To ' + this.world.regions[i + 1].name, color: '#ffe08a', time: 2.6 }); if (this.host) for (const f of this.foes.list) if (!f.dead && !f.boss) this.foes.apply(f, { dmg: 1e9 }); return s; }
  /** the first bean has arrived: everybody goes on */
  enter(n) {
    if (n === this.region) return; this.region = n; this.gate = null; const R = this.world.regions[n]; this.world.setRegion(n); this.world.mood(n, 3.5); this.app.audio?.music?.(this.map.music[n]); this.sfx('region'); this.ui?.hud?.region?.(R.name, 'Region ' + (n + 1)); this.director?.entered(); this.shots.clear(); for (const z of this.zones) z.off = true;
    const b = this.me, far = () => Math.hypot(b.pos.x - R.center.x, b.pos.z - R.center.z) > R.radius + 3; for (const q of this.beans.values()) if (q.act === 'out') { if (q.local) { q.pos.copy(R.entry); q.pos.y = this.ground(q.pos.x, q.pos.z); q.safeAt?.copy(q.pos); this.cam.snap(q.pos); } this.revive(q, .5); } this.after(this.net.active ? 7 : 2.5, () => { if (this.region === n && far() && !this.over) { this.fx.pillar({ at: b.pos, r: .8, h: 8, color: b.color, life: .6 }); b.pos.copy(R.entry); this.world.push(b.pos, .5); b.pos.y = this.ground(b.pos.x, b.pos.z); b.safeAt.copy(b.pos); b.air = false; this.cam.snap(b.pos); this.fx.pillar({ at: b.pos, r: .8, h: 8, color: b.color, life: .6 }); } });
    this.pickups.things.filter(q => q.pos.distanceTo(R.center) > R.radius + 12).forEach(q => { q.obj.removeFromParent(); this.pickups.things.splice(this.pickups.things.indexOf(q), 1); });
  }
  // ---------- friends: pause, come late, come back ----------
  /** the menu is open while the others play on: nothing can hurt this bean and it stands still. The host stops the world when everybody pauses */
  rest(on) { const b = this.me; b.paused = on; b.safe = on || !!this.late; if (on) { b.stopMove(true); b.vel.set(0, 0, 0); } else b.inv = Math.max(b.inv, 1.4); this.sync?.state(); }
  /** gives a bean what it had */
  dress(b, k) { const W = this.app.weapons[k.w]; if (W) b.setWeapon(W, W.forms[k.f] ? k.f : 'base'); for (const id in k.up || {}) if (UPGRADES[id]) { b.up[id] = k.up[id]; const U = UPGRADES[id]; if (U.get && id !== 'wild' && id !== 'pebble') call(U.get, b, k.up[id], this); } b.recalc(); b.hp = b.maxHp; if (k.count) Object.assign(b.count, k.count); }
  /** host: everything somebody needs who comes in now */
  full() {
    const r = v => Math.round(v * 100) / 100; return { mode: this.mode.id, map: this.map.id, seed: this.seed, time: r(this.time), region: this.region, level: this.level, kills: this.kills, rage: this.rage, asked: !!this.asked, down: this.bossesDown, champions: this.champions, hpK: this.bossHpK, foes: this.foes.list.filter(f => !f.dead && !f.boss).map(f => [f.id, f.type, r(f.pos.x), r(f.pos.z), Math.ceil(f.hp), Math.round(f.max), f.champ || 0, f.small ? r(f.scale) : 0]), things: this.pickups.things.filter(q => !q.open).map(q => [q.id, q.kind, r(q.pos.x), r(q.pos.z)]),
      beans: [...this.beans.values()].map(b => ({ id: b.id, name: b.name, color: b.color, look: b.info.raw, w: b.weapon.id, f: b.formId, up: b.up, act: b.dead ? b.act : 0, x: r(b.pos.x), z: r(b.pos.z), count: b.count })) };
  }
  /** somebody comes in while the others are in the middle of it */
  resume(q) {
    Object.assign(this, { time: q.time, level: q.level, kills: q.kills, rage: q.rage, bossesDown: q.down, champions: q.champions, bossHpK: q.hpK, asked: q.asked }); this.film = 0; for (let i = 0; i < q.region; i++) this.world.openGate(i, true); if (q.region) this.world.king(['eyes', 'head', 'stand'][q.region - 1]); this.region = q.region; this.world.setRegion(q.region); this.world.mood(q.region); this.app.audio?.music?.(this.map.music[q.region]); this.ui?.hud?.reset?.();
    for (const [id, type, x, z, hp, max, champ, s] of q.foes) { const f = this.foes.make(type, id, x, z, { hp: max, ...(champ ? { champ } : {}), ...(s ? { scale: s } : {}) }); f.hp = hp; f.st = 'idle'; } for (const [id, kind, x, z] of q.things) this.pickups.put(id, kind, x, z);
    for (const k of q.beans) { const b = this.beans.get(k.id); if (!b || b.local) continue; this.dress(b, k); b.pos.set(k.x, this.ground(k.x, k.z), k.z); if (k.act === 'down') { b.act = 'down'; b.downLook(); } else if (k.act === 'out') { b.act = 'out'; b.model.obj.visible = false; } }
    const b = this.me; if (q.you) this.dress(b, q.you); b.pos.set(q.x, this.ground(q.x, q.z), q.z); this.world.push(b.pos, .5); b.recalc(); b.hp = b.maxHp; b.inv = 2.5; b.arrive(); this.engine.focus.copy(b.pos); this.cam.snap(b.pos, b.yaw); this.live = true; this.announce(this.world.regions[q.region].name, { sub: q.you ? 'Welcome back' : 'You are in', color: '#ffe08a', time: 1.8 }); if (!q.you && q.asked) this.catchUp();
  }
  /** a guest who comes late gets a weapon, its forms and some upgrades, while the others fight on */
  async catchUp() {
    const b = this.me, ui = this.ui, tell = m => this.tell({ t: 'pk', ...m, more: 1 }); if (!this.weapons.length) return; this.late = true; b.safe = true; this.app.mouse?.(false); const r = await ui.cards.show({ kind: 'weapon', cards: shuffle(this.weapons).slice(0, 3), title: 'Choose your weapon', sub: 'Your friends are already fighting' }); if (this.over) return; b.setWeapon(this.app.weapons[r.id], 'base'); tell({ w: r.id }); this.app.played?.(r.id, 'base'); ui.cards.hide?.(); let n = this.level - 1;
    for (const l of FORM_AT) if (this.level >= l) { const f = await ui.evolve.show({ level: l, weapon: b.weapon.id, form: b.formId }); if (this.over) return; b.setWeapon(b.weapon, f); this.forms.push(f); tell({ f }); this.app.played?.(b.weapon.id, f); await ui.evolve.hide?.(); n--; }
    if (this.over) return; this.wild(b, Math.round(n * .8)); b.hp = b.maxHp; b.inv = 2.5; b.safe = false; this.late = false; if (!this.paused && !this.choice) this.app.mouse?.(true); this.burstForm(b, true);
  }
  // ---------- the end ----------
  finish(win) { if (this.over) return; this.tell({ t: 'fi', w: win ? 1 : 0, s: this.summary(), d: this.bossesDown, m: this.champions }); this.end(win); }
  summary() { return [...this.beans.values()].map(b => [b.id, b.weapon.id, b.formId, b.count.kills, Math.round(b.count.dmg), b.count.lifts, b.count.downs]); }
  end(win) {
    this.over = true; this.live = false; this.won = win; this.ui.cards.hide?.(); this.choice = null; const b = this.me; this.app.audio?.music?.(win ? 'win' : 'lose'); this.announce(win ? 'VICTORY!' : this.map.words.lost[0], { sub: win ? this.map.words.won : this.map.words.lost[1], color: win ? '#ffd23f' : '#c7cbe8', color2: win ? '#ff8a3c' : '#6f78b8', time: 3 });
    if (win) { for (const q of this.beans.values()) { if (q.dead) this.revive(q, .5); q.film(pick(['win', 'dance1', 'dance2', 'cheer']), { loop: true }); q.model.setMood('happy', 0); q.model.hold([]); } this.cam.play([[0, { at: [2.4, 1.5, 4.6], look: [0, 1.1, 0], fov: 44 }], [6, { at: [-2.6, 1.7, 4.4], look: [0, 1.1, 0], fov: 40 }]], 60, b.pos, b.yaw); for (let i = 0; i < 9; i++) this.after(i * .45, () => { const p = tmp.copy(b.pos); p.x += (Math.random() - .5) * 8; p.z += (Math.random() - .5) * 8; p.y += 4 + Math.random() * 3; this.fx.shards({ at: p, n: 18, colors: ['#ffd23f', '#ff6b57', '#5fe3ff', '#7ff0a8', '#c58bff'], speed: 6, up: 4, size: .14, life: 2.2, glow: true, grav: 6 }); this.sfx('cheer', { vol: .4 }); }); }
    this.app.runOver?.(this, win);
  }
  // ---------- every frame ----------
  update(real) {
    real = Math.min(real, .05); const I = this.input, me = this.me; I.on = !this.ui?.open && !this.app.blurred; I.update(real); I.look(LOOK, real); if (this.film <= 0 || !this.cam.film) this.cam.turn(LOOK.x, LOOK.y); const w = I.zoom(); if (w) this.cam.zoom = clamp(this.cam.zoom + w * .7, 5.2, 14);
    if (this.slowT > 0) { this.slowT -= real; if (this.slowT <= 0) this.slow = 1; } const stop = this.frozen || this.choice ? 0 : this.slow; this.flow = stop === 0 ? Math.max(0, this.flow - real * (this.frozen ? 99 : 7)) : damp(this.flow, stop, 16, real); if (Math.abs(this.flow - stop) < .02) this.flow = stop; const dt = real * this.flow; this.killsNow = 0;
    this.#nextChoice(); this.clock += dt; this.played += dt; if (this.film > 0) this.film -= dt; else if (this.live) this.time += dt; if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    for (let i = 0; i < this.timers.length; i++) { const q = this.timers[i]; if (q.t <= this.clock) { this.timers.splice(i--, 1); call(q.fn); } }
    this.prey.length = 0; for (const b of this.beans.values()) if (!b.dead && !b.safe) this.prey.push(b); me.using = I.held('use') && this.canPlay && !me.dead;
    for (const b of this.beans.values()) b.update(dt); this.foes.update(dt); this.shots.update(dt); this.#zones(dt); this.#ents(dt); this.pickups.update(dt);
    if (this.host && this.live && dt > 0) { if (this.beans.size > 1) this.#lifting(dt); if (this.film <= 0) this.director.update(dt); } this.sync?.update(real);
    const T = me.act === 'out' ? this.prey[0] || me : me; this.engine.focus.copy(T.pos); this.world.flow.update([...this.beans.values()]); this.world.filming = !!this.cam.film; this.world.update(dt || real * .15, this.engine.camera); this.cam.update(real, T.pos, T.vel, T.scale); this.foes.draw(this.engine.camera); this.fx.update(dt); this.app.audio?.listener?.(this.cam.focus, this.cam.yaw); this.#music(real); this.#hud(real);
  }
  /** the music follows the fight: how many are near, champions, bosses */
  #music(dt) {
    if ((this.beatT = (this.beatT || 0) - dt) > 0) return; this.beatT = .4; const a = this.app.audio, c = this.cam.focus; if (!a?.intensity) return; let n = 0, champ = false; for (const f of this.foes.list) if (!f.dead && !f.boss && Math.abs(f.pos.x - c.x) + Math.abs(f.pos.z - c.z) < 22) { n++; champ ||= !!f.champ; }
    const B = this.boss && !this.boss.dead ? (this.film > 0 ? .8 : 1) : 0, want = this.over || this.choice ? .2 : Math.max(B, champ ? .85 : 0, clamp(.18 + n / 26, .18, .95)); this.beat = damp(this.beat ?? .2, want, want > (this.beat ?? 0) ? 1.6 : .5, .4); a.intensity(this.beat);
  }
  #ents(dt) { if (!dt) return; const L = this.ents; let n = 0; const m = L.length; for (let i = 0; i < m; i++) { const e = L[i]; e.t += dt; let on = e.t < (e.life ?? 1e9); if (on && e.update) on = call(e.update, e, dt, e.t) !== false; if (on && !e.dead) L[n++] = e; else { if (e.end) call(e.end, e); e.obj?.removeFromParent(); } } for (let i = m; i < L.length; i++) L[n++] = L[i]; L.length = n; }
  // ---------- what the screen tells ----------
  #spot(p, up = 0) { const c = this.engine.camera; tmp.copy(p); tmp.y += up; const d = tmp.clone().applyMatrix4(c.matrixWorldInverse).z; tmp.project(c); return { x: (tmp.x * .5 + .5) * this.engine.w, y: (.5 - tmp.y * .5) * this.engine.h, behind: d > 0 }; }
  #hud(dt) {
    const H = this.ui?.hud, b = this.me; if (!H?.set) return; const S = b.stats, B = this.boss || this.foes.list.find(f => f.champ && !f.dead) || null, fall = [...this.beans.values()].find(q => q.act === 'down' && q !== b && !b.dead && Math.hypot(q.pos.x - b.pos.x, q.pos.z - b.pos.z) < 2.2);
    H.set({ hp: b.hp, hpMax: b.maxHp, shield: b.shield, xp: clamp(this.xp / xpNeed(this.level)), level: this.level, time: this.left, region: this.world.regions[this.region].name, kills: this.kills, combo: this.combo, comboLeft: clamp(this.comboT / this.comboMax), ping: this.net.active ? this.net.ping || 0 : undefined, dodge: b.dodges, dodgeMax: S.dodges, weapon: b.weapon.id === 'fists' ? null : b.weapon.id, form: b.formId, rmb: Math.max(0, b.cd.power), rmbMax: b.cdMax.power, q: Math.max(0, b.cd.sig), qMax: b.cdMax.sig, r: b.charge, up: Object.entries(b.up).map(([id, step]) => ({ id, step })), buffs: [...b.buffs.values()].filter(u => u.icon).map(u => ({ id: u.id, icon: u.icon, left: u.left / u.dur, n: u.n })),
      mates: [...this.beans.values()].filter(q => q !== b).map(q => ({ id: q.id, name: q.name, hp: clamp(q.hp / (q.netMax || q.maxHp)), dead: q.dead, lift: q.lift, color: q.color, ping: q.ping })), boss: !B || B.st === 'spawn' || B.dead ? null : B.boss ? B.hud() : { name: B.def.name, title: 'Champion', hp: clamp(B.hp / B.max), phases: [], parts: [], shield: B.shieldHp > 0 ? clamp(B.shieldHp / (B.max * .5)) : 0 },
      prompt: fall ? { key: 'E', text: 'Lift up ' + fall.name, k: fall.lift } : null, down: b.act === 'down' && this.net.active ? { left: b.leftT, by: b.liftBy } : null });
    const A = [], go = (id, kind, p, up, name) => { const q = this.#spot(p, up); A.push({ id, kind, ...q, name, dist: Math.hypot(p.x - b.pos.x, p.z - b.pos.z) }); }; if (this.gate) go('gate', 'gate', this.world.lead(this.gate.i, b.pos.x, b.pos.z), 2, this.world.regions[this.gate.i + 1].name); for (const c of this.pickups.chests()) go('c' + c.id, 'chest', c.pos, 1.8); if (this.boss && this.boss.st !== 'spawn' && !this.boss.dead) go('boss', 'boss', this.boss.pos, 2.5, this.boss.def.name); else if (B && !B.boss && !B.dead) go('champ', 'champion', B.pos, B.h + .8); for (const q of this.beans.values()) if (q !== b) go('f' + q.id, 'friend', q.pos, 1.9, q.name); H.arrows?.(A);
    if (this.beans.size > 1) H.tags?.(this.app.settings?.names === false ? [] : [...this.beans.values()].filter(q => q !== b).map(q => { const s = this.#spot(q.pos, 2 * q.scale); return { id: q.id, x: s.x, y: s.y, behind: s.behind, name: q.name, hp: clamp(q.hp / (q.netMax || q.maxHp)), dead: q.dead, color: q.color }; }).filter(q => !q.behind));
  }
  build() { const b = this.me, S = b.stats, pc = (v, o = 1) => (v >= o ? '+' : '') + Math.round((v / o - 1) * 100) + ' %'; return { weapon: b.weapon.id === 'fists' ? null : b.weapon.id, form: b.formId, up: Object.entries(b.up).map(([id, step]) => ({ id, step })), stats: [['Life', Math.round(b.hp) + ' / ' + b.maxHp], ['Damage', pc(S.dmg)], ['Attack speed', pc(S.atk)], ['Reach', pc(S.area)], ['Critical hits', Math.round(S.crit * 100) + ' %'], ['Running speed', pc(S.spd)], ['Damage taken', pc(S.taken)]] }; }
  dispose() { this.over = true; this.live = false; for (const e of this.ents) { if (e.end) call(e.end, e); e.obj?.removeFromParent(); } this.ents.length = 0; for (const b of this.beans.values()) { b.gone = true; b.dispose(); } if (this.boss) { this.boss.gone(); this.foes.list = this.foes.list.filter(f => f !== this.boss); this.boss = null; } this.foes.dispose(); this.shots.dispose(); this.pickups.dispose(); this.fx.clear?.(); this.mat.dispose(); this.zones.length = this.holes.length = 0; this.baits.clear(); this.world.reset(); this.input.on = false; }
}
export { FOES, assets };
