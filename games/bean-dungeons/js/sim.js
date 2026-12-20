// The authoritative dungeon simulation. It runs on the party leader's machine (or yours when you play solo):
// zombie AI, attacks and their warnings, waves, room locking, damage, status effects, coins and the boss.
// Everything that other players need to see is sent out as small events; clients never decide who dies.
import { clamp, lerp, damp, dampAngle, wrapAngle, rng, TAU } from './engine.js';
import { ellipseSdf } from './maps.js';
import { rollLoot, mapSet, TIER } from './armor.js';
import { HAZARD, TRAIT, stepHazards, traitSpawn, traitKill, bubbleAbsorb, maybeDig, digStep } from './hazards.js';
import { Flow } from './flow.js';
// the colours a painted pea is splashed with (Paint Brush): pink, blue, yellow or green, one per pea
export const PAINT_TINT = [[1, 0.3, 0.85], [0.35, 0.55, 1], [1, 0.85, 0.2], [0.4, 1, 0.5]];

// Easy / Medium / Hard: how many waves, how soon the nastier peas show up, coins, and a challenge factor (k)
export const DIFF = {
  easy:   { name: 'Easy',   k: 0.75, waves: 20, perRoom: 4, unlock: { runner: 5, spitter: 8, biter: 11, brute: 15, bomber: 6, twin: 7, medic: 9, guard: 12, flyer: 13 }, coin: 1 },
  medium: { name: 'Medium', k: 1.0,  waves: 30, perRoom: 6, unlock: { runner: 3, spitter: 6, biter: 8, brute: 11, bomber: 4, twin: 5, medic: 7, guard: 9, flyer: 10 }, coin: 1.5 },
  hard:   { name: 'Hard',   k: 1.15, waves: 40, perRoom: 8, unlock: { runner: 2, spitter: 3, biter: 4, brute: 6, bomber: 3, twin: 3, medic: 4, guard: 5, flyer: 6 }, coin: 2.2 }
};
// how dangerous each dungeon is, easiest first. Lava on Easy (2.95 x 0.75) is still harder than the Graveyard on Hard (1.85 x 1.15).
// The five later dungeons each step up about a fifth again, and their traps and pea traits make them harder still.
export const MAPK = { crystal: 1, forest: 1.2, frost: 1.45, grave: 1.85, lava: 2.95, temple: 3.6, foundry: 4.4, tomb: 5.3, spire: 6.4, void: 7.8 };
// The challenge (map x difficulty) and the party size, spread over many stats so no single number explodes:
// a party of N meets about N times the total fight (more peas, tougher peas, a bit more damage, faster spawns, more elites).
// how many waves a dungeon run has: the difficulty's standard, or what the leader picked in map selection (5-100)
export const WAVES = { min: 5, max: 100, step: 5 };
export function runWaves(diffId, n) { const d = (DIFF[diffId] || DIFF.medium).waves, v = +n; return v > 0 && isFinite(v) ? clamp(Math.round(v), WAVES.min, WAVES.max) : d; }
// the waves spread over the five arenas; when they don't divide evenly the later rooms get the extra ones
export function wavePlan(total, rooms = 5) { const b = Math.floor(total / rooms), x = total - b * rooms; return Array.from({ length: rooms }, (_, i) => b + (i >= rooms - x ? 1 : 0)); }
export function scaling(mapId, diffId, mode, np = 1) {
  const C = (MAPK[mapId] || 1) * (mode === 'infinity' ? 1 : (DIFF[diffId] || DIFF.medium).k), N = clamp(np, 1, 4);
  return {
    C, N,
    hp: Math.pow(C, 0.65) * Math.pow(N, 0.4),
    dmg: 0.85 * Math.pow(C, 0.55) * Math.pow(N, 0.3),
    count: Math.pow(C, 0.45) * Math.pow(N, 0.6),
    spd: clamp(0.9 + 0.08 * (C - 0.75), 0.9, 1.12),
    gap: 1 / (Math.pow(C, 0.2) * Math.pow(N, 0.3)),
    cd: 1 / Math.pow(C, 0.12),
    elite: Math.max(0, 0.03 * (C - 0.9)) + 0.03 * (N - 1),
    eliteW: C > 0.9 ? 0.0025 * Math.sqrt(C) : 0.0008,
    bossHp: Math.pow(C, 0.75) * Math.pow(N, 0.9),
    bossDmg: 0.85 * Math.pow(C, 0.5) * Math.pow(N, 0.25),
    bossGap: 1 / (Math.pow(C, 0.12) * Math.pow(N, 0.15)),
    coin: Math.sqrt(MAPK[mapId] || 1),
    reward: 1 + 0.25 * (N - 1)
  };
}
export const KINDS = {
  walker:  { models: [0, 1, 3, 4, 7, 9], hp: 60, dmg: 12, spd: 2.35, r: 0.55, reach: 1.55, wind: 0.58, rec: 0.6, cd: 1.45, cost: 1, coin: 2, w: 10 },
  runner:  { models: [5], hp: 34, dmg: 8, spd: 4.4, r: 0.42, reach: 1.35, wind: 0.38, rec: 0.45, cd: 1.1, cost: 1, coin: 2, w: 4 },
  biter:   { models: [2], hp: 90, dmg: 18, spd: 2.7, r: 0.58, reach: 5.2, lunge: 6, wind: 0.8, rec: 0.95, cd: 2.9, cost: 2, coin: 4, w: 3 },
  spitter: { models: [8], hp: 55, dmg: 13, spd: 2.1, r: 0.55, reach: 9.5, ranged: true, wind: 0.85, rec: 0.55, cd: 2.9, cost: 2, coin: 4, w: 3 },
  brute:   { models: [6], hp: 340, dmg: 30, spd: 1.95, r: 0.82, reach: 2.7, slam: 3.3, wind: 1.2, rec: 1.05, cd: 3.1, cost: 6, coin: 12, w: 1.5, heavy: true },
  // five newer kinds: the bomb pea blows itself up next to you, the medic heals the peas around it, the twin splits in
  // two little halves when it dies, the guard blocks hits from the front with its shield, the leaf-winged flyer swoops
  bomber:  { models: [14], hp: 60, dmg: 34, spd: 3.5, r: 0.5, reach: 2, wind: 0.9, rec: 0.6, cd: 0.6, cost: 2, coin: 5, w: 2, bomb: { r: 2.7, dr: 2.2, dk: 0.6 } },
  medic:   { models: [11], hp: 80, dmg: 9, spd: 2.2, r: 0.55, reach: 1.5, wind: 0.6, rec: 0.6, cd: 1.6, cost: 3, coin: 7, w: 1.2, heal: { r: 6, k: 0.14, cd: 2.6 } },
  twin:    { models: [13], hp: 105, dmg: 13, spd: 2.4, r: 0.6, reach: 1.55, wind: 0.58, rec: 0.6, cd: 1.5, cost: 2, coin: 4, w: 2, split: 2 },
  guard:   { models: [12], hp: 170, dmg: 17, spd: 1.95, r: 0.66, reach: 1.7, wind: 0.7, rec: 0.8, cd: 1.8, cost: 3, coin: 8, w: 1.5, guard: 0.2, size: 1.14, turn: 2.4 },
  flyer:   { models: [15], hp: 48, dmg: 10, spd: 3.3, r: 0.45, reach: 1.6, wind: 0.5, rec: 0.55, cd: 1.6, cost: 2, coin: 5, w: 2, fly: 1.35, size: 0.9 },
  // a twin's half (never part of a wave's mix)
  pip:     { models: [16], hp: 32, dmg: 8, spd: 4.2, r: 0.4, reach: 1.3, wind: 0.4, rec: 0.45, cd: 1.25, cost: 0, coin: 1, w: 0, size: 0.66 },
  // the golden pea never fights: it runs off with a bag of coins and digs away after a while (never part of a wave's mix)
  golden:  { models: [10], hp: 150, dmg: 0, spd: 5.3, r: 0.5, reach: 0, wind: 1, rec: 1, cd: 99, cost: 0, coin: 0, w: 0, gold: true }
};
// the golden pea: the chance it turns up in a wave, how long it stays, how many coins drip out of it as it is hit
// (over all of its HP) and how many it gives when it is caught (+ a few per wave)
export const GOLD = { p: 0.2, from: 2, t: 14, drip: 18, coins: 30, perW: 5 };
// every pea (not the bosses) is this much tougher than the numbers above say
export const PEA_HP = 1.6;
export const ELEM = ['normal', 'fire', 'poison', 'ice', 'shock', 'bleed', 'blast', 'void', 'holy'];
// ---------- boss waves ----------
// Every 10th wave is a boss wave. The bosses come in this order (the first dungeon's guardian first, the Void Emperor
// last); in a normal run the dungeon's own boss is saved for the end. Once every boss has been fought, they come back
// in new forms (other colours, extra armour, a new name), so no two boss waves look the same.
export const BOSS_ORDER = ['titan', 'rotroot', 'chill', 'lich', 'behemoth', 'tidecaller', 'gearjaw', 'sandking', 'thunderhead', 'emperor'];
export const FORM_ORDER = ['shadow', 'golden', 'infernal', 'spectral', 'prism'];
export function bossFor(n, mapBoss, inf) {
  const list = inf ? BOSS_ORDER : BOSS_ORDER.filter(k => k !== mapBoss), i = (n - 1) % list.length, cyc = Math.floor((n - 1) / list.length);
  return { kind: list[i], form: cyc ? FORM_ORDER[(cyc - 1) % FORM_ORDER.length] : '', cyc };
}
// how tough the peas of wave w are, in total (the boss of a boss wave is worth a few waves of them)
export function waveHp(sim, w) {
  const inf = sim.mode === 'infinity', S = sim.scale();
  const budget = (inf ? 5 + w * 1.5 : 4 + w * 1.15) * S.count, hpMul = inf ? 1 + 0.14 * (w - 1) + 0.004 * (w - 1) * (w - 1) : 1 + 0.028 * (w - 1);
  return 55 * budget * hpMul * S.hp;
}
export const waveDmg = (sim, w) => sim.mode === 'infinity' ? 1 + 0.035 * (w - 1) : 1 + 0.012 * (w - 1);
// ---------- Boss Rush ----------
// All ten bosses, one after the other, in one arena: the Crystal Cave's guardian first, the Void Emperor last.
// Boss n of 10 has this share of its full health as a dungeon's last boss, hits this hard, and counts as this wave
// (for its minions, the loot it drops, the traps and Mungo's prices).
export const RUSH_N = 10;
export const rushHp = n => 0.24 + 0.084 * (clamp(n, 1, RUSH_N) - 1);
export const rushDmg = n => 0.8 + 0.035 * (clamp(n, 1, RUSH_N) - 1);
export const rushWave = n => 3 * clamp(n, 1, RUSH_N);
export const ARENA_MODES = ['infinity', 'rush', 'final'];      // the modes played in one big arena instead of a chain of rooms
// the Final Battle (the story's end): Professor Pod gives the party a few gifts (upgrade picks), then the Void Pod comes
export const FINAL_GIFTS = 2, FINAL_LVL = 6;     // the Void Pod fights like a level 6 boss (quicker, more minions, an extra move)

export class Sim {
  // o: { map, mode: 'normal'|'infinity', diff, waves, seed, players: [{ id }] }, emit(type, data)
  constructor(o, emit) {
    this.map = o.map; this.mapId = o.mapId || 'crystal'; this.mode = o.mode; this.D = DIFF[o.diff] || DIFF.medium; this.diffId = o.diff; this.emit = emit;
    this.projElem = { forest: 'poison', frost: 'ice', grave: 'void', lava: 'fire', temple: 'water', foundry: 'spark', tomb: 'sand', spire: 'shock', void: 'void' }[this.mapId] || 'poison';
    this.meleeElem = this.mapId === 'frost' ? 'chill' : undefined;     // frozen peas: every bite chills you for a moment
    this.R = rng(o.seed || 1234); this.LR = rng(((o.seed || 1234) ^ 0x5bd1e995) >>> 0); this.t = 0; this.nextId = 1; this.eliteWave = false;
    this.enemies = []; this.proj = []; this.queue = []; this.byId = new Map();
    this.P = new Map(); for (const p of o.players) this.addPlayer(p.id);
    this.rush = this.mode === 'rush'; this.final = this.mode === 'final'; this.gifts = 0; const arena = ARENA_MODES.includes(this.mode);
    this.phase = arena ? 'fight' : 'explore'; this.room = arena ? 0 : 1;
    this.wave = 0; this.roomWave = 0; this.waveT = arena ? 2.5 : -1; this.coins = 0; this.kills = 0; this.boss = null; this.paused = false;
    this.totalWaves = this.mode === 'infinity' ? Infinity : this.rush ? RUSH_N : this.final ? 1 : runWaves(o.diff, o.waves);
    this.plan = arena ? null : wavePlan(this.totalWaves);
    // fewer waves mean fewer upgrade picks before the boss, so the boss gets a little weaker (and tougher after long runs)
    this.wavesK = arena ? 1 : clamp(Math.pow(this.totalWaves / this.D.waves, 0.3), 0.62, 1.5);
    this.grid = new Map(); this.S = this.scale();
    this.flow = this.map && this.map.grid ? new Flow(this.map) : null;      // how peas walk around pillars, pools and walls
    this.hazard = HAZARD[this.mapId] || null; this.trait = TRAIT[this.mapId] || null; this.hz = { t: 5, list: [] };     // the later dungeons' traps and pea traits
  }
  // the current scaling (the party can shrink when someone leaves)
  scale() { return scaling(this.mapId, this.diffId, this.mode, this.np); }
  get cap() { return 40 + 6 * this.np; }
  addPlayer(id) { if (!this.P.has(id)) this.P.set(id, { id, x: 0, z: 0, alive: true, hp: 260, max: 260, roll: false, ult: 0, dmg: 0, kills: 0 }); }
  removePlayer(id) { this.P.delete(id); }
  setPlayer(id, s) { const p = this.P.get(id); if (p) Object.assign(p, s); }
  get np() { let n = 0; for (const p of this.P.values()) n++; return Math.max(1, n); }
  alivePlayers() { const a = []; for (const p of this.P.values()) if (p.alive) a.push(p); return a; }

  // ---------- rooms, waves ----------
  roomWaves() { return this.plan ? this.plan[clamp(this.room - 1, 0, this.plan.length - 1)] : 0; }
  step(dt) {
    if (this.paused) return;
    this.t += dt;
    const map = this.map;
    if (this.phase === 'explore') {
      const rm = map.rooms[this.room];
      if (rm && this.alivePlayers().some(p => ellipseSdf(rm, p.x, p.z) > 2.6)) this.lockRoom();
    } else if (this.phase === 'fight') {
      if (this.waveT > 0) { this.waveT -= dt; if (this.waveT <= 0) this.startWave(); }
      else if (this.waveT === 0 && !this.queue.length && !this.boss && !this.enemies.some(e => e.st !== 'dead' && !e.K.gold)) this.waveDone();
    }
    // the spawn queue: zombies crawl out of the ground in groups
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i]; q.t -= dt;
      if (q.t <= 0 && this.enemies.length < this.cap) { this.queue.splice(i, 1); this.spawn(q); }
    }
    this.stepEnemies(dt);
    this.stepProj(dt);
    if (this.hazard || this.hz.list.length) stepHazards(this, dt);
    if (this.boss) this.boss.update(dt);
  }
  lockRoom() {
    const map = this.map, rm = map.rooms[this.room];
    for (const gi of [rm.gIn, rm.gOut]) if (gi !== undefined) map.gates[gi].closed = true;
    // anyone still in the corridor is pulled in, so nobody gets locked out
    const g = map.gates[rm.gIn];
    for (const p of this.P.values()) if (ellipseSdf(rm, p.x, p.z) < 1) { const x = g.x + g.nx * 3.2, z = g.z + g.nz * 3.2; this.emit('tp', { pid: p.id, x, z }); p.x = x; p.z = z; }
    this.emit('lock', { room: this.room, gates: [rm.gIn, rm.gOut] });
    if (rm.kind === 'boss') { this.phase = 'boss'; this.emit('bossroom', { room: this.room, kind: this.map.boss, lvl: Math.floor(this.totalWaves / 10) + 1 }); }
    else { this.phase = 'fight'; this.roomWave = 0; this.waveT = 1.4; }
  }
  startWave() {
    this.waveT = 0; this.wave++; this.roomWave++;
    const w = this.wave, D = this.D, inf = this.mode === 'infinity', S = this.S = this.scale();
    if (this.rush) return this.rushBoss(w);
    if (this.final) return this.finalStep();
    if (w % 10 === 0) return this.bossWave(w);
    // early waves are small and friendly; later ones grow, and harder maps and bigger parties bring more
    let budget = Math.round((inf ? 5 + w * 1.5 : 4 + w * 1.15) * S.count);
    const eliteW = inf && w % 10 === 5 && w > 10;     // Infinity: an elite wave halfway between two boss waves
    if (eliteW) budget = Math.round(budget * 1.25);
    const U = inf ? { runner: 2, spitter: 4, biter: 6, brute: 9, bomber: 3, twin: 4, medic: 5, guard: 7, flyer: 8 } : D.unlock, R = this.R;
    const pool = Object.keys(KINDS).filter(k => k === 'walker' || w >= U[k]);
    const eliteP = inf ? Math.min(0.32, 0.02 + w * 0.006 + S.elite) : Math.min(0.25, S.elite + w * S.eliteW);
    const list = []; let brutes = 0;
    const bruteW = S.C >= 1.15 ? 2 : 1, maxN = 70 + 10 * (S.N - 1);
    while (budget > 0 && list.length < maxN) {
      let tot = 0; for (const k of pool) tot += KINDS[k].w * (k === 'brute' ? bruteW : 1);
      let r = R() * tot, kind = 'walker';
      for (const k of pool) { r -= KINDS[k].w * (k === 'brute' ? bruteW : 1); if (r <= 0) { kind = k; break; } }
      if (kind === 'brute' && brutes >= Math.round((1 + Math.floor(w / 10)) * Math.sqrt(S.N))) kind = 'walker';
      if (kind === 'medic' && list.filter(s => s.kind === 'medic').length >= 1 + Math.floor(w / 12)) kind = 'walker';
      if (kind === 'brute') brutes++;
      const elite = R() < eliteP && kind !== 'brute' ? true : (kind === 'brute' && inf && w > 20 && R() < 0.3);
      list.push({ kind, elite }); budget -= KINDS[kind].cost * (elite ? 3 : 1);
    }
    // groups appear at different places, a little apart in time (closer together on hard maps and in big parties)
    const avoid = this.alivePlayers(), groups = Math.min(5, 1 + Math.ceil(list.length / 5)), pts = this.map.spawnPts(this.room, groups, avoid, R);
    list.forEach((s, i) => { const g = i % groups, p = pts[g]; this.queue.push({ ...s, x: p.x + (R() - 0.5) * 2.2, z: p.z + (R() - 0.5) * 2.2, t: (0.2 + Math.floor(i / groups) * 0.6 + g * 0.35) * S.gap }); });
    if (w >= GOLD.from && R() < GOLD.p) { const p = this.map.spawnPts(this.room, 1, avoid, R)[0]; if (p) this.queue.push({ kind: 'golden', x: p.x, z: p.z, t: (2.5 + R() * 3) * S.gap }); }
    this.eliteWave = eliteW;
    this.emit('wave', { wave: w, total: this.totalWaves, roomWave: this.roomWave, perRoom: inf ? 0 : this.roomWaves(), room: this.room, n: list.length, elite: this.eliteWave });
  }
  // a boss wave: the boss climbs out of the ground in this arena (boss.js makes it, on the leader's machine too)
  bossWave(w) {
    const n = w / 10, inf = this.mode === 'infinity', B = bossFor(n, this.map.boss, inf);
    this.eliteWave = false;
    this.emit('wave', { wave: w, total: this.totalWaves, roomWave: this.roomWave, perRoom: inf ? 0 : this.roomWaves(), room: this.room, n: 1, elite: false, boss: 1 });
    this.emit('bossroom', { room: this.room, kind: B.kind, form: B.form, cyc: B.cyc, lvl: n, wave: w });
  }
  // Boss Rush: boss n of 10 climbs out of the arena floor
  rushBoss(n) {
    this.eliteWave = false;
    this.emit('wave', { wave: n, total: RUSH_N, roomWave: n, perRoom: 0, room: this.room, n: 1, elite: false, boss: 1, rush: 1 });
    this.emit('bossroom', { room: this.room, kind: BOSS_ORDER[(n - 1) % BOSS_ORDER.length], form: '', cyc: 0, lvl: n, wave: n, rush: 1 });
  }
  // the Final Battle: first Professor Pod's gifts (one pick each), then the Void Pod climbs out of the Void
  finalStep() {
    this.eliteWave = false;
    if (this.gifts < FINAL_GIFTS) { this.gifts++; this.wave = 0; this.roomWave = 0; this.paused = true; this.after = 'next'; this.emit('upgrade', { wave: this.gifts, gift: this.gifts }); return; }
    this.wave = 1; this.roomWave = 1;
    this.emit('wave', { wave: 1, total: 1, roomWave: 1, perRoom: 0, room: this.room, n: 1, elite: false, boss: 1, final: 1 });
    this.emit('bossroom', { room: this.room, kind: 'voidpod', form: '', cyc: 0, lvl: FINAL_LVL, wave: 0, story: 1 });
  }
  waveDone() {
    const w = this.wave, inf = this.mode === 'infinity';
    if (this.rush) {      // Boss Rush: a boss is down. Coins, fallen friends get back up, everybody heals a bit (on their own screen) and picks an upgrade
      const bonus = Math.round((20 + w * 6) * this.D.coin * this.S.coin * this.S.reward); this.giveCoins(bonus);
      this.emit('wavedone', { wave: w, coins: bonus, rush: 1 });
      for (const p of this.P.values()) if (!p.alive) this.emit('revive', { pid: p.id, hp: 0.5 });
      this.paused = true; this.after = 'next'; this.emit('upgrade', { wave: w }); return;
    }
    const bonus = Math.round((4 + w * 0.6) * (inf ? 1.2 : this.D.coin) * this.S.coin * this.S.reward); this.giveCoins(bonus);
    this.emit('wavedone', { wave: w, coins: bonus });
    this.dropLoot({ elite: this.eliteWave });
    const roomDone = !inf && this.roomWave >= this.roomWaves();
    // an upgrade pick every 5 waves, in both modes
    if (w % 5 === 0) { this.paused = true; this.after = roomDone ? 'clear' : 'next'; this.emit('upgrade', { wave: w }); return; }
    roomDone ? this.clearRoom() : (this.waveT = 2.4);
  }
  // called when every player has picked an upgrade
  resume() { if (!this.paused) return; this.paused = false; if (this.after === 'clear') this.clearRoom(); else this.waveT = this.rush ? 3.2 : this.final ? (this.gifts < FINAL_GIFTS ? 0.5 : 2.4) : 1.6; this.after = null; }
  // CONTINUE RUN: a saved solo run goes on (see Game.runRecord). The waves already done, the room you are in and its
  // doors, and what comes next: the next wave in a moment, or the pick (or Mungo's shop) the run was waiting for
  restore(r) {
    const map = this.map, arena = !this.plan;
    this.wave = Math.max(0, r.done | 0); this.roomWave = Math.max(0, r.rw | 0); this.gifts = clamp(r.gifts | 0, 0, FINAL_GIFTS);
    this.paused = false; this.after = null; this.waveT = -1;
    if (arena) { this.phase = 'fight'; this.room = 0; }
    else {
      this.room = clamp(r.room | 0, 1, map.rooms.length - 1);
      this.phase = r.ph === 'fight' && map.rooms[this.room].kind !== 'boss' ? 'fight' : 'explore';     // the dungeon's boss room: you walk in again
      for (const G of map.gates) { G.closed = false; G.k = 0; }
      if (this.phase === 'fight') { const rm = map.rooms[this.room]; for (const gi of [rm.gIn, rm.gOut]) if (gi !== undefined) { map.gates[gi].closed = true; map.gates[gi].k = 1; } }
    }
    if (r.pick) { this.paused = true; this.after = r.after === 'clear' ? 'clear' : 'next'; }
    else if (this.phase === 'fight') this.waveT = 2.6;      // the next wave climbs out in a moment
  }
  clearRoom() {
    const map = this.map, rm = map.rooms[this.room];
    for (const gi of [rm.gIn, rm.gOut]) if (gi !== undefined) map.gates[gi].closed = false;
    const bonus = Math.round(25 * this.D.coin * this.S.coin * this.S.reward * (1 + this.room * 0.3)); this.giveCoins(bonus);
    this.emit('clear', { room: this.room, coins: bonus, gates: [rm.gIn, rm.gOut], next: this.room + 1 });
    this.phase = 'explore'; this.room++;
    for (const e of this.enemies) if (e.K.gold && e.st !== 'dead' && !e.esc) this.escape(e);
    // fallen players get back up for the next room
    for (const p of this.P.values()) if (!p.alive) this.emit('revive', { pid: p.id, hp: 0.5 });
  }
  giveCoins(n) { this.coins += n; this.emit('coins', { n, total: this.coins }); }
  // armor: after every wave each player rolls for a piece of this dungeon's set (better odds on harder maps and
  // difficulties, in later waves and in elite waves); a boss always drops Rare or better for everyone
  dropLoot(o = {}) {
    const set = mapSet(this.mapId), q = { tier: TIER[set] || 1, diff: this.mode === 'infinity' ? 'medium' : this.diffId, wave: this.rush ? rushWave(this.wave) : this.wave, ...o }, L = [];
    for (const p of this.P.values()) L.push([p.id, rollLoot(this.LR, q) || 0]);
    this.emit('loot', { w: this.wave, set, boss: o.boss ? 1 : 0, chest: o.chest | 0, L });
  }

  // ---------- zombies ----------
  spawn(q) {
    const K = KINDS[q.kind], R = this.R, w = this.rush ? rushWave(this.wave) : Math.max(1, this.wave), inf = this.mode === 'infinity', S = this.S;
    const hpMul = (inf ? 1 + 0.14 * (w - 1) + 0.004 * (w - 1) * (w - 1) : 1 + 0.028 * (w - 1)) * S.hp * PEA_HP * (q.elite ? 3 : 1);
    const dmgMul = (inf ? 1 + 0.035 * (w - 1) : 1 + 0.012 * (w - 1)) * S.dmg * (q.elite ? 1.4 : 1);
    const e = { id: this.nextId++, kind: q.kind, K, v: K.models[(R() * K.models.length) | 0], x: q.x, y: 0, z: q.z, vy: 0, kvx: 0, kvz: 0, rot: R() * TAU,
      max: Math.round(K.hp * hpMul), dmg: K.dmg * dmgMul, spd: K.spd * S.spd * (0.92 + R() * 0.16) * (q.elite ? 1.08 : 1), r: K.r * (q.elite ? 1.2 : 1),
      elite: !!q.elite, scale: (q.elite ? 1.25 : 1) * (0.94 + R() * 0.12) * (K.size || (q.kind === 'brute' ? 1.42 : q.kind === 'runner' ? 0.78 : 1)),
      st: 'rise', t: 0, cd: 0.9 + R() * 0.9, tgt: null, tgtT: 0, lx: 0, lz: 0,
      burn: 0, burnD: 0, poison: 0, poisonD: 0, bleed: 0, bleedD: 0, slowT: 0, slowK: 0, freezeT: 0, stunT: 0, shockT: 0, floatT: 0, dotT: 0,
      phase: R() * 10, walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: R(), spawn: 0, tint: [0, 0, 0, 0], hpf: 1, bar: true, boss: false };
    if (q.cursed) { e.cursed = true; e.max = Math.round(e.max * 0.6); }
    if (q.quick) { e.quick = true; e.spawn = 0.45; if (q.kvx) { e.kvx = q.kvx; e.kvz = q.kvz; } }
    if (K.heal) e.hcd = 1.5 + R();
    if ((this.trait || q.shade) && !K.gold) traitSpawn(this, e, q);
    if (K.gold) { e.gold = GOLD.t; e.tired = this.R() * 1.5; e.wa = this.R() * TAU; this.emit('golden', { id: e.id, x: e.x, z: e.z }); }
    e.hp = e.max;
    if (this.boss && q.minion) e.minion = true;
    this.enemies.push(e); this.byId.set(e.id, e);
    this.emit('spawn', { id: e.id, x: e.x, z: e.z, v: e.v, elite: e.elite, kind: e.kind, cursed: e.cursed ? 1 : 0 });
    return e;
  }
  // can this pea walk straight at its bean, or is a pillar, a pool or a wall in the way? (checked a few times a second)
  sees(e, p, d) {
    if (d < 2.2) return true;
    if (e.seeId !== p.id || this.t >= (e.seeT || 0)) { e.seeId = p.id; e.seeT = this.t + 0.2 + (e.id % 6) * 0.02; e.see = this.map.ray(e.x, e.z, p.x, p.z, 0.42) >= 1; }
    return e.see;
  }
  pickTarget(e) {     // the nearest player (a paused player in a party is left alone)
    let best = null, bd = 1e9;
    for (const p of this.P.values()) { if (!p.alive || p.pz) continue; const d = Math.hypot(p.x - e.x, p.z - e.z) - (p.id === e.tgt ? 2.5 : 0); if (d < bd) { bd = d; best = p; } }
    e.tgt = best ? best.id : null;
    return best;
  }
  stepEnemies(dt) {
    const map = this.map, G = this.grid; G.clear();
    if (this.flow) this.flow.tick();
    for (const e of this.enemies) if (e.st !== 'dead' && e.st !== 'rise' && !e.K.fly) { const k = ((e.x / 2) | 0) * 7919 + ((e.z / 2) | 0); (G.get(k) || G.set(k, []).get(k)).push(e); }
    let w = 0;
    for (const e of this.enemies) {
      this.stepEnemy(e, dt, map, G);
      if (e.st === 'dead' && e.dead >= 1.25) { this.byId.delete(e.id); continue; }
      this.enemies[w++] = e;
    }
    this.enemies.length = w;
  }
  stepEnemy(e, dt, map, G) {
    const K = e.K;
    e.hit = Math.max(0, e.hit - dt * 5);
    // falling (big hits throw zombies up)
    // lifted by wind (Updraft): it hangs in the air, bobbing and helpless, until the lift runs out or it is slammed down
    if (K.fly && e.st !== 'dead' && e.st !== 'rise' && !(e.floatT > 0)) { e.y = damp(e.y, (e.st === 'wind' || e.st === 'rec' && e.t > K.rec * 0.5 ? 0.45 : K.fly) + Math.sin(this.t * 2.6 + e.seed * 9) * 0.16, e.st === 'wind' ? 7 : 3.5, dt); e.vy = 0; }
    else if (e.floatT > 0 && e.st !== 'dead') { e.floatT -= dt; e.y = damp(e.y, (e.K.heavy ? 1.4 : 2.2) + Math.sin(this.t * 3.1 + e.seed * 9) * 0.18, 5, dt); e.vy = 0; }
    else if (e.y > 0 || e.vy > 0) { e.vy -= 30 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = 0; e.vy = 0; } }
    if (e.st === 'dead') {
      e.dead += dt / 0.8; e.atk = damp(e.atk, 0, 8, dt); e.walk = 0;
      e.x += e.kvx * dt; e.z += e.kvz * dt; e.kvx *= Math.exp(-4 * dt); e.kvz *= Math.exp(-4 * dt); map.collide(e, 0.3);
      this.tint(e); return;
    }
    if (e.dig) { digStep(this, e, dt, map); this.tint(e); return; }     // a burrower under the sand
    if (e.esc) { e.esc = Math.max(0, e.esc - dt); e.spawn = e.esc / 0.6; e.walk = 0; if (e.esc <= 0) { e.st = 'dead'; e.dead = 2; } this.tint(e); return; }   // a golden pea digging away
    if (e.st === 'rise') { e.spawn = Math.min(1, e.spawn + dt / (e.quick ? 0.4 : 0.9)); if (e.spawn >= 1) { e.st = 'move'; e.quick = false; } this.tint(e); return; }
    // status effects
    this.dots(e, dt); if (e.st === 'dead') return;
    if (e.frenzyT > 0) e.frenzyT -= dt;
    e.slowT = Math.max(0, e.slowT - dt); e.freezeT = Math.max(0, e.freezeT - dt); if (e.curseT > 0) e.curseT -= dt; if (e.paintT > 0) e.paintT -= dt; e.stunT = Math.max(0, e.stunT - dt); e.shockT = Math.max(0, e.shockT - dt);
    const held = e.freezeT > 0 || e.stunT > 0 || e.shockT > 0;
    e.wob = e.stunT > 0 || e.shockT > 0 ? e.wob + dt : 0;
    let mx = 0, mz = 0, face = null, spd = e.spd * (e.slowT > 0 ? 1 - e.slowK : 1) * (e.poison > 0 ? 0.85 : 1) * (e.frenzyT > 0 ? 1.45 : 1);
    if (held) { if (e.st === 'wind' || e.st === 'lunge') { e.st = 'move'; e.cd = 0.8; } e.atk = damp(e.atk, 0, 10, dt); }
    else {
      e.cd -= dt * (e.frenzyT > 0 ? 1.7 : 1); e.tgtT -= dt;
      let p = K.gold ? null : e.tgt !== null ? this.P.get(e.tgt) : null;
      if (!K.gold && (!p || !p.alive || p.pz || e.tgtT <= 0)) { p = this.pickTarget(e); e.tgtT = 0.5; }
      if (K.gold) { const f = this.goldRun(e, dt, map); mx = f.x; mz = f.z; spd *= f.k; if (f.k > 0.05) face = Math.atan2(mx, mz); }
      if (K.heal) this.medicStep(e, dt);       // the medic heals, and still moves like the others below
      if (e.boss && this.boss) { this.boss.ai(e, p, dt); }
      else if (p) {
        const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
        if (e.st === 'move' && e.burrower && maybeDig(this, e, d, dt)) { this.tint(e); return; }
        if (e.st === 'move') {
          // the way to its bean: straight when nothing is in the way, else around it (the floor's flow field)
          const see = this.sees(e, p, d); let ax = dx / d, az = dz / d;
          if (!see && this.flow) { const f = this.flow.dir(e.x, e.z, p, this.t); if (f) { const k = 1 - Math.exp(-12 * dt); e.wx = (e.wx ?? f[0]) + (f[0] - (e.wx ?? f[0])) * k; e.wz = (e.wz ?? f[1]) + (f[1] - (e.wz ?? f[1])) * k; const L = Math.hypot(e.wx, e.wz) || 1; ax = e.wx / L; az = e.wz / L; } }
          if (see) { e.wx = ax; e.wz = az; }      // (the way it walks, smoothed, so it turns round corners instead of zig-zagging)
          if (K.ranged) { const want = !see || d > 8.5 ? 1 : d < 5.5 ? -0.8 : 0.15 * Math.sin(this.t + e.seed * 9); mx = (want > 0 ? ax : dx / d) * want; mz = (want > 0 ? az : dz / d) * want; }   // no clear shot: walk until it has one
          else if (K.heal) {      // the medic hangs back 5-9 m from you, circles slowly and drifts toward the most hurt pea
            const want = d > 9 ? 0.7 : d < 5 ? -0.9 : 0, side = d < 10 ? (e.seed > 0.5 ? 1 : -1) * (0.32 + 0.18 * Math.sin(this.t * 0.7 + e.seed * 9)) : 0;
            mx = (want > 0 ? ax : dx / d) * want - dz / d * side; mz = (want > 0 ? az : dz / d) * want + dx / d * side;
            const f = e.friend !== undefined ? this.byId.get(e.friend) : null;
            if (f && f.st !== 'dead') { const fx = f.x - e.x, fz = f.z - e.z, fd = Math.hypot(fx, fz) || 1; if (fd > 3) { mx += fx / fd * 0.7; mz += fz / fd * 0.7; } }
          } else if (K.fly) { const w = Math.sin(this.t * 2.2 + e.seed * 9) * 0.65; mx = ax - az * w; mz = az + ax * w; }
          else { mx = ax; mz = az; }
          face = see ? Math.atan2(dx, dz) : Math.atan2(ax, az);
          const reach = K.lunge ? K.reach : K.reach + 0.45;
          if (e.cd <= 0 && d < reach && (!K.ranged || map.ray(e.x, e.z, p.x, p.z, 0.3) >= 1)) this.windUp(e, p, d);
        } else if (e.st === 'wind') {
          e.t -= dt; e.atk = damp(e.atk, K.slam ? -0.5 : -0.35, 8, dt);
          if (!K.lunge && !K.slam) face = Math.atan2(dx, dz);
          if (e.t <= 0) this.strike(e, p);
        } else if (e.st === 'lunge') {
          e.t -= dt; const v = K.lunge / 0.3; mx = Math.sin(e.rot); mz = Math.cos(e.rot); spd = v; e.atk = 1;
          for (const q of this.P.values()) if (q.alive && !e.hitP && Math.hypot(q.x - e.x, q.z - e.z) < e.r + 0.75) { e.hitP = true; this.emit('phit', { pid: q.id, dmg: e.dmg, x: e.x, z: e.z, r: e.r + 0.9, kind: 'bite', id: e.id, elem: this.meleeElem }); }
          if (e.t <= 0) { e.st = 'rec'; e.t = K.rec; }
        } else if (e.st === 'rec') { e.t -= dt; e.atk = damp(e.atk, 0, 6, dt); if (e.t <= 0) { e.st = 'move'; e.cd = K.cd * this.S.cd * (0.85 + this.R() * 0.3); } }
      }
    }
    // separation from other zombies
    let sx = 0, sz = 0;
    const cx = (e.x / 2) | 0, cz = (e.z / 2) | 0;
    if (!K.fly) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const L = G.get((cx + i) * 7919 + cz + j); if (!L) continue;
      for (const o of L) { if (o === e) continue; const dx = e.x - o.x, dz = e.z - o.z, d2 = dx * dx + dz * dz, rr = e.r + o.r; if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / d; sx += dx * k; sz += dz * k; } }
    }
    const moving = Math.hypot(mx, mz) > 0.05;
    e.x += (mx * spd + e.kvx) * dt + sx * Math.min(1, dt * 8); e.z += (mz * spd + e.kvz) * dt + sz * Math.min(1, dt * 8);
    const kd = Math.exp(-(e.y > 0 ? 1.5 : 7) * dt); e.kvx *= kd; e.kvz *= kd;
    map.collide(e, e.r * 0.85);
    if (face !== null) e.rot = dampAngle(e.rot, face, K.turn || (e.st === 'wind' ? 6 : 9), dt);
    e.walk = damp(e.walk, moving && !held ? Math.min(1.2, spd / 2.4) : 0, 8, dt);
    e.phase += dt * (3 + spd * 1.6) * (held ? 0 : 1);
    if (e.st === 'move') e.atk = damp(e.atk, 0, 6, dt);
    this.tint(e);
  }
  windUp(e, p, d) {
    const K = e.K; e.st = 'wind'; e.t = K.wind * (e.elite ? 0.85 : 1); e.rot = Math.atan2(p.x - e.x, p.z - e.z); e.hitP = false;
    if (K.bomb) { this.emit('tele', { shape: 'circle', x: e.x, z: e.z, r: K.bomb.r * (e.elite ? 1.2 : 1), dur: e.t, col: '#ff4a1a' }); this.emit('eatk', { id: e.id, kind: e.kind, phase: 'fuse', dur: e.t, x: e.x, z: e.z }); return; }
    if (K.lunge) this.emit('tele', { shape: 'rect', x: e.x, z: e.z, yaw: e.rot, w: 1.5, l: K.lunge + 1, dur: e.t, col: '#ff3030' });
    else if (K.slam) { e.lx = e.x + Math.sin(e.rot) * 1.3; e.lz = e.z + Math.cos(e.rot) * 1.3; this.emit('tele', { shape: 'circle', x: e.lx, z: e.lz, r: K.slam, dur: e.t, col: '#ff3030' }); }
    else if (K.ranged) this.emit('tele', { shape: 'rect', x: e.x, z: e.z, yaw: e.rot, w: 0.9, l: Math.min(d + 1, 11), dur: e.t, col: { poison: '#7dff4a', ice: '#9ee8ff', void: '#c78bff', fire: '#ff9a3a', water: '#6ae8ff', spark: '#ffc23a', sand: '#f0c070', shock: '#9ae8ff' }[this.projElem] });
    else this.emit('tele', { shape: 'rect', x: e.x, z: e.z, yaw: e.rot, w: 1.3, l: K.reach + 0.7, dur: e.t, col: '#ff5a3a', pid: p.id, soft: 1 });   // a small warning, only shown to the bean it bites
    this.emit('eatk', { id: e.id, kind: e.kind, phase: 'wind', dur: e.t });
  }
  strike(e, p) {
    const K = e.K;
    if (K.lunge) { e.st = 'lunge'; e.t = 0.3; this.emit('eatk', { id: e.id, kind: e.kind, phase: 'lunge' }); return; }
    if (K.bomb) { e.boomed = true; this.boom(e.x, e.z, K.bomb.r * (e.elite ? 1.2 : 1), e.dmg, 0.6); this.kill(e, { self: true }); return; }
    e.st = 'rec'; e.t = K.rec; e.atk = 1;
    if (K.slam) {
      this.emit('eatk', { id: e.id, kind: e.kind, phase: 'slam', x: e.lx, z: e.lz, r: K.slam });
      for (const q of this.P.values()) if (q.alive && Math.hypot(q.x - e.lx, q.z - e.lz) < K.slam + 0.4) this.emit('phit', { pid: q.id, dmg: e.dmg, x: e.lx, z: e.lz, r: K.slam + 0.5, kind: 'slam', id: e.id, kb: 9, elem: this.meleeElem });
    } else if (K.ranged) {
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1, sp = 12;
      const pr = { id: this.nextId++, x: e.x + dx / d * 0.7, z: e.z + dz / d * 0.7, vx: dx / d * sp, vz: dz / d * sp, t: 0, life: 1.4, dmg: e.dmg, elem: this.projElem };
      this.proj.push(pr); this.emit('eproj', { id: pr.id, x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, life: pr.life, src: e.id, elem: pr.elem });
    } else {
      this.emit('eatk', { id: e.id, kind: e.kind, phase: 'bite' });
      const fx = Math.sin(e.rot), fz = Math.cos(e.rot);
      for (const q of this.P.values()) {
        if (!q.alive) continue; const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz);
        if (d < K.reach + 0.5 && (dx * fx + dz * fz) / (d || 1) > -0.1) this.emit('phit', { pid: q.id, dmg: e.dmg, x: e.x + fx * 0.8, z: e.z + fz * 0.8, r: K.reach + 0.9, kind: 'bite', id: e.id, elem: this.meleeElem });
      }
    }
  }
  stepProj(dt) {
    let w = 0;
    for (const p of this.proj) {
      p.t += dt; p.x += p.vx * dt; p.z += p.vz * dt;
      let dead = p.t > p.life || this.map.sample(p.x, p.z) < 0.15 || this.map.gateBlocks(p.x, p.z, 0.2);
      if (!dead) for (const q of this.P.values()) if (q.alive && Math.hypot(q.x - p.x, q.z - p.z) < (p.r || 0.8)) { this.emit('phit', { pid: q.id, dmg: p.dmg, x: p.x, z: p.z, r: (p.r || 0.8) + 0.3, kind: 'goo', elem: p.elem || 'poison' }); dead = true; break; }
      if (dead) { this.emit('splat', { id: p.id, x: p.x, z: p.z }); continue; }
      this.proj[w++] = p;
    }
    this.proj.length = w;
  }
  dots(e, dt) {
    e.burn = Math.max(0, e.burn - dt); e.poison = Math.max(0, e.poison - dt); e.bleed = Math.max(0, e.bleed - dt);
    e.dotT -= dt;
    if (e.dotT <= 0) {
      e.dotT = 0.5;
      const parts = [];
      if (e.burn > 0) parts.push(['fire', e.burnD * 0.5]);
      if (e.poison > 0) parts.push(['poison', e.poisonD * 0.5]);
      if (e.bleed > 0) parts.push(['bleed', e.bleedD * 0.5 * (e.walk > 0.3 ? 1.5 : 1)]);
      for (const [el, d] of parts) { if (d <= 0) continue; this.damage(e, { dmg: d, elem: el, dot: true, pid: e.dotBy }); if (e.st === 'dead') return; }
    }
  }
  tint(e) {
    const t = e.tint, pulse = 0.5 + 0.5 * Math.sin(this.t * 10 + e.seed * 20);
    if (e.freezeT > 0) { t[0] = 0.75; t[1] = 0.93; t[2] = 1; t[3] = 0.7; }
    else if (e.shockT > 0) { t[0] = 1; t[1] = 1; t[2] = 0.55; t[3] = 0.35 + pulse * 0.4; }
    else if (e.burn > 0) { t[0] = 1; t[1] = 0.45; t[2] = 0.1; t[3] = 0.25 + pulse * 0.25; }
    else if (e.poison > 0) { t[0] = 0.45; t[1] = 1; t[2] = 0.25; t[3] = 0.3 + pulse * 0.15; }
    else if (e.bleed > 0) { t[0] = 1; t[1] = 0.12; t[2] = 0.2; t[3] = 0.25 + pulse * 0.15; }
    else if (e.curseT > 0) { t[0] = 1; t[1] = 0.78; t[2] = 0.22; t[3] = 0.3 + pulse * 0.22; }
    else if (e.paintT > 0) { const p = PAINT_TINT[(e.id | 0) % 4]; t[0] = p[0]; t[1] = p[1]; t[2] = p[2]; t[3] = 0.42 + pulse * 0.12; }
    else if (e.slowT > 0) { t[0] = 0.55; t[1] = 0.85; t[2] = 1; t[3] = 0.3; }
    else if (e.frenzyT > 0) { t[0] = 0.55; t[1] = 0.95; t[2] = 1; t[3] = 0.3 + pulse * 0.35; }
    else if (e.vol) { t[0] = 1; t[1] = 0.5; t[2] = 0.12; t[3] = 0.12 + pulse * 0.2; }
    else if (e.shade) { t[0] = 0.5; t[1] = 0.2; t[2] = 0.95; t[3] = 0.5; }
    else if (e.cursed) { t[0] = 0.45; t[1] = 1; t[2] = 0.72; t[3] = 0.2 + pulse * 0.14; }
    else if (e.elite) { t[0] = 0.72; t[1] = 0.3; t[2] = 1; t[3] = 0.22 + pulse * 0.12; }
    else if (e.K.gold) { t[0] = 1; t[1] = 0.97; t[2] = 0.78; t[3] = Math.pow(Math.max(0, Math.sin(this.t * 5 + e.seed * 20)), 6) * 0.45; }
    else t[3] = 0;
    e.hpf = Math.max(0, e.hp / e.max);
  }

  // ---------- damage ----------
  // h: { dmg, elem, crit, kb, kx, kz, stun, slow: [k, t], freeze, dot, pid, up (launch) }
  damage(e, h) {
    if (!e || e.st === 'dead' || e.st === 'rise' && e.spawn < 0.5) return 0;
    let d = h.dmg * (e.freezeT > 0 && !h.dot ? 1.25 : 1) * (e.curseT > 0 ? 1.15 : 1) * (e.paintT > 0 ? 1.2 : 1);
    if (h.rend) d = Math.min(d, e.max * (e.boss ? 0.01 : 0.04));     // armor: Void Rend tears away a share of the pea's HP
    if (h.exe && !e.boss && !h.dot && e.hp < e.max * 0.205) d = Math.max(d, e.hp);   // upgrade: Reaper's Mark (peas under 20% HP die at once)
    if (h.curse && !h.dot) e.curseT = Math.max(e.curseT || 0, 4);   // armor: Sand Curse (15% more damage from everyone)
    if (e.boss && this.boss) d = this.boss.onDamage(e, d, h);
    const blk = e.K.guard && !h.dot && !h.ult && this.guarded(e, this.P.get(h.pid)); if (blk) d *= e.K.guard;
    d = Math.max(0, d);
    const shielded = e.bub > 0 && !h.dot; if (shielded) d = bubbleAbsorb(this, e, d);
    e.hp -= d; if (!h.dot) e.hit = 1;
    const P = this.P.get(h.pid); if (P) { P.dmg += d; if (!h.ult) P.ultGain = (P.ultGain || 0) + d; }
    const el = h.elem || 'normal';
    if (el === 'fire') { e.burn = Math.max(e.burn, h.dot ? e.burn : 3); if (!h.dot) e.burnD = Math.max(e.burnD, d * 0.16 * (h.dotK || 1)); e.dotBy = h.pid; }
    else if (h.burn && !h.dot) { e.burn = Math.max(e.burn, 3); e.burnD = Math.max(e.burnD, 3, d * 0.16 * (h.dotK || 1)); e.dotBy = h.pid; }    // armor: Ember Touch
    if (el === 'poison' && !h.dot) { e.poison = Math.max(e.poison, 4 * (h.durK || 1)); e.poisonD = Math.min(e.poisonD + d * 0.12 * (h.dotK || 1), e.max * 0.08 + 12); e.dotBy = h.pid; }
    if (el === 'bleed' && !h.dot) { e.bleed = Math.max(e.bleed, 3); e.bleedD = Math.max(e.bleedD, d * 0.14 * (h.dotK || 1)); e.dotBy = h.pid; }
    if (el === 'ice' && !h.dot) { e.slowT = Math.max(e.slowT, 2.2); e.slowK = Math.max(e.slowK * (e.slowT > 0 ? 1 : 0), 0.45); }
    if (el === 'shock' && !h.dot && !e.boss) e.shockT = Math.max(e.shockT, 0.35);
    if (h.slow) { e.slowT = Math.max(e.slowT, h.slow[1]); e.slowK = Math.max(e.slowK, h.slow[0]); }
    if (h.freeze && !e.boss) e.freezeT = Math.max(e.freezeT, h.freeze);
    if (h.stun && !e.boss) e.stunT = Math.max(e.stunT, h.stun);
    if (h.float && !e.boss) { e.floatT = Math.max(e.floatT, h.float); e.stunT = Math.max(e.stunT, h.float + 0.2); }
    if (h.drop && e.floatT > 0) { e.floatT = 0; e.vy = -18; }
    // wind pushes harder, a sonic hit leaves the pea dazed (slower for a moment)
    if (el === 'sonic' && !h.dot && !e.boss) { e.slowT = Math.max(e.slowT, 1.2); e.slowK = Math.max(e.slowK, 0.3); }
    // water drags the pea (slower for a moment, and pushed further), time slows it down a lot
    if (el === 'water' && !h.dot && !e.boss) { e.slowT = Math.max(e.slowT, 1.5); e.slowK = Math.max(e.slowK, 0.3); }
    if (el === 'time' && !h.dot && !e.boss) { e.slowT = Math.max(e.slowT, 1.8); e.slowK = Math.max(e.slowK, 0.45); }
    // paint marks the pea for 4 s: it takes 20% more damage from everyone (bosses too)
    if (el === 'paint' && !h.dot) e.paintT = Math.max(e.paintT || 0, 4 * (h.durK || 1));
    if (!e.boss && h.kb) {
      const k = h.kb * (e.K.heavy ? 0.35 : 1) * (e.elite ? 0.6 : 1) * (el === 'wind' ? 1.35 : el === 'water' ? 1.2 : 1);
      e.kvx += (h.kx || 0) * k; e.kvz += (h.kz || 0) * k;
      if (h.up && e.y <= 0) e.vy = h.up * (e.K.heavy ? 0.4 : 1);
      if (e.st === 'wind' && k > 4 && !e.K.slam) { e.st = 'rec'; e.t = 0.3; }
    }
    if (e.K.gold && d > 0 && !h.dot) { e.drip = (e.drip || 0) + Math.min(d, e.hp + d) / e.max * GOLD.drip; const n = Math.floor(e.drip); if (n > 0) { e.drip -= n; this.coins += n; this.emit('gdrip', { x: e.x, z: e.z, n, total: this.coins, pid: h.pid }); } }
    if (!h.silent && !((e.boss || shielded) && d <= 0)) { const ev = { id: e.id, dmg: d, elem: el, crit: !!h.crit, pid: h.pid, dot: !!h.dot, u: h.ult ? 1 : 0, x: e.x, z: e.z }; if (h.rend) ev.r = 1; if (blk) ev.b = 1; this.emit('hit', ev); }
    if (e.hp <= 0) this.kill(e, h);
    return d;
  }
  kill(e, h) {
    e.hp = 0; e.st = 'dead'; e.dead = 0.001; e.hpf = 0;
    const k = 7 + (h.kb || 0) * 0.6; e.kvx = (h.kx || 0) * k; e.kvz = (h.kz || 0) * k; if (e.y <= 0) e.vy = Math.max(e.vy, 3 + (h.up || 0) * 0.5);
    if (!h.self) this.kills++; const P = this.P.get(h.pid); if (P) { P.kills++; P.ultGain = (P.ultGain || 0) + 30; }
    const coins = h.self ? 0 : Math.round((e.K.gold ? GOLD.coins + GOLD.perW * this.wave : e.K.coin) * (e.elite ? 3 : 1) * (e.cursed ? 0.5 : 1) * (e.shade ? 0.25 : 1) * (this.mode === 'infinity' ? 1.2 : this.D.coin) * this.S.coin);
    this.coins += coins;
    this.emit('die', { id: e.id, x: e.x, z: e.z, kx: e.kvx, kz: e.kvz, elem: h.elem || 'normal', coins, total: this.coins, pid: h.pid, elite: e.elite, kind: e.kind, boss: e.boss, gold: e.K.gold ? 1 : 0 });
    if (e.boss && this.boss) { if (!this.boss.dead) this.dropLoot({ boss: true }); this.boss.onDeath(e); }
    // the graveyard's dead do not rest: some peas crawl back up once, weaker and glowing green
    if (this.mapId === 'grave' && !e.cursed && !e.boss && !e.minion && (e.kind === 'walker' || e.kind === 'runner') && this.R() < 0.22) {
      const x = e.x + e.kvx * 0.25, z = e.z + e.kvz * 0.25;
      this.queue.push({ kind: e.kind, elite: false, x, z, t: 1.8, cursed: true }); this.emit('curse', { x, z });
    }
    if (this.trait && !e.K.gold) traitKill(this, e, h);
    if (e.K.bomb && !e.boomed) { e.boomed = true; const B = e.K.bomb, x = e.x, z = e.z, t = 0.45; this.hz.list.push({ k: 'boom', t, age: 0, x, z, r: B.dr, dmg: Math.round(e.dmg * B.dk), pid: h.pid }); this.emit('tele', { shape: 'circle', x, z, r: B.dr, dur: t, col: '#ff4a1a' }); }
    if (e.K.split && !e.minion) for (let i = 0; i < e.K.split; i++) { const a = e.rot + Math.PI / 2 + i * Math.PI; this.queue.push({ kind: 'pip', elite: false, x: e.x + Math.sin(a) * 0.45, z: e.z + Math.cos(a) * 0.45, t: 0.05, quick: 1, kvx: Math.sin(a) * 5, kvz: Math.cos(a) * 5 }); }
  }
  // the golden pea runs from the nearest players (sliding along walls); it stops to catch its breath now and then,
  // and after a while it digs into the ground and is gone. Returns the way to go and how fast (0..1)
  goldRun(e, dt, map) {
    e.gold -= dt; if (e.gold <= 0) { this.escape(e); return { x: 0, z: 0, k: 0 }; }
    e.tired += dt; if (e.tired > 3.4 + e.seed * 1.4) e.tired = -0.7;
    if (e.tired < 0) { e.wob = 0.02 + (0.7 + e.tired) * 0.2; return { x: 0, z: 0, k: 0 }; }    // out of breath for a moment: catch it now!
    let fx = 0, fz = 0, near = 99;
    for (const q of this.P.values()) { if (!q.alive) continue; const dx = e.x - q.x, dz = e.z - q.z, d = Math.hypot(dx, dz) || 0.01; if (d < near) near = d; if (d < 12) { const k = (12 - d) / 12; fx += dx / d * k; fz += dz / d * k; } }
    let a = near < 12 && Math.hypot(fx, fz) > 0.01 ? Math.atan2(fx, fz) : (e.wa += Math.sin(this.t * 0.7 + e.seed * 9) * dt * 1.2);
    a += Math.sin(this.t * 3.2 + e.seed * 17) * 0.45;    // a little zigzag
    // a wall ahead: turn to the side with more room
    const ahead = (b, L) => map.sample(e.x + Math.sin(b) * L, e.z + Math.cos(b) * L);
    if (ahead(a, 1.8) < 1.1) { const l = ahead(a + 1.1, 1.8), r = ahead(a - 1.1, 1.8); a += l > r ? 1.1 : -1.1; if (ahead(a, 1.4) < 0.8) a += l > r ? 0.9 : -0.9; }
    return { x: Math.sin(a), z: Math.cos(a), k: near < 12 ? 1 : 0.45 };
  }
  // the guard: is the attacker in front of its shield?
  guarded(e, a) { if (!a) return false; const dx = a.x - e.x, dz = a.z - e.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.sin(e.rot) + dz * Math.cos(e.rot)) / d > 0.42; }
  // the medic: every few seconds it heals every hurt pea around it (not itself); between heals it drifts toward the most hurt one
  medicStep(e, dt) {
    const H = e.K.heal; e.hcd -= dt;
    e.ft = (e.ft || 0) - dt; if (e.ft <= 0) { e.ft = 0.5; let best = null, bw = 0; for (const o of this.enemies) { if (o === e || o.st === 'dead' || o.boss || o.K.gold) continue; const d = Math.hypot(o.x - e.x, o.z - e.z), w = (1 - o.hp / o.max) * (d < 14 ? 1 : 0); if (w > bw) { bw = w; best = o; } } e.friend = best ? best.id : undefined; }
    if (e.hcd > 0) return;
    const ids = [], r = H.r * (e.elite ? 1.2 : 1);
    for (const o of this.enemies) { if (o === e || o.st === 'dead' || o.st === 'rise' || o.boss || o.K.gold || o.hp >= o.max) continue; if (Math.hypot(o.x - e.x, o.z - e.z) < r) { o.hp = Math.min(o.max, o.hp + o.max * H.k * (e.elite ? 1.4 : 1)); ids.push(o.id); } }
    if (!ids.length) { e.hcd = 0.3; return; }
    e.hcd = H.cd; this.emit('zheal', { id: e.id, x: e.x, z: e.z, r, ids });
  }
  // a bomb pea blows: it hurts the players near it and the peas too
  boom(x, z, r, dmg, pk) {
    this.emit('zboom', { x, z, r });
    for (const p of this.P.values()) if (p.alive && Math.hypot(p.x - x, p.z - z) < r) this.emit('phit', { pid: p.id, dmg, x, z, r: r + 0.6, kind: 'blast', kb: 9, elem: 'fire' });
    for (const o of this.enemies) { if (o.st === 'dead' || o.boss || o.K.gold) continue; const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d < r + o.r * 0.5 && d > 0.01) this.damage(o, { dmg: o.max * pk, elem: 'fire', kb: 6, kx: dx / d, kz: dz / d, up: 5 }); }
  }
  escape(e) { if (e.esc || e.st === 'dead') return; e.esc = 0.6; e.hpf = Math.max(0, e.hp / e.max); this.emit('gesc', { id: e.id, x: e.x, z: e.z }); }
  // a player's whole attack (a swing or an ability hit): list of { id, ...h }
  applyHits(pid, list) { let tot = 0; for (const h of list) { const e = this.byId.get(h.id); if (e) tot += this.damage(e, { ...h, pid }); } return tot; }
  takeUlt(pid) { const P = this.P.get(pid); if (!P) return 0; const g = P.ultGain || 0; P.ultGain = 0; return g; }

  // compact state for clients (12-15 times a second)
  snapshot() {
    const E = [];
    for (const e of this.enemies) E.push([e.id, e.v, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100, Math.round(e.rot * 100) / 100, Math.round(e.hpf * 1000) / 1000,
      { rise: 0, move: 1, wind: 2, lunge: 3, rec: 4, dead: 5 }[e.st] ?? 1, Math.round(e.atk * 100) / 100, Math.round(e.walk * 100) / 100, e.elite ? 1 : 0,
      (e.freezeT > 0 ? 1 : 0) | (e.burn > 0 ? 2 : 0) | (e.poison > 0 ? 4 : 0) | (e.bleed > 0 ? 8 : 0) | (e.shockT > 0 || e.stunT > 0 ? 16 : 0) | (e.slowT > 0 ? 32 : 0) | (e.cursed ? 64 : 0) | (e.bub > 0 ? 128 : 0) | (e.vol ? 256 : 0) | (e.frenzyT > 0 ? 512 : 0) | (e.shade ? 1024 : 0) | (e.dig ? 2048 : 0) | (e.curseT > 0 ? 4096 : 0) | (e.paintT > 0 ? 8192 : 0),
      Math.round(e.scale * 100) / 100, Math.round(e.y * 100) / 100, Math.round(e.dead * 100) / 100, Math.round(e.spawn * 100) / 100, e.boss ? 1 : 0]);
    return { t: this.t, E, phase: this.phase, room: this.room, wave: this.wave, coins: this.coins };
  }
}
