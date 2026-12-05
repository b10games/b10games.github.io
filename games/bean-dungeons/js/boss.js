// The five bosses at the end of a normal run: giant zombie peas with their own armour, attacks, phases,
// a minion shield that the team has to break, an enrage and a big death. The brain (decisions, hits) runs in
// the leader's simulation; the view (armour, effects, intro and death camera, HP bar data) runs on every machine.
import { THREE, clamp, lerp, damp, dampAngle, wrapAngle, rand, TAU, T, G, rockGeo, merge, place, tint, fxLayer } from './engine.js';
import { ELEM_COLS } from './fx.js';
import { KINDS } from './sim.js';
import { ellipseSdf } from './maps.js';

export const BOSSES = {
  titan: { look: 'titan', name: 'Pea Pod Titan', title: 'Guardian of the Crystal Cave', model: 6, scale: 3.0, hp: 7000, dmg: 34, spd: 2.4, r: 1.55, coin: 120,
    tint: [0.78, 0.66, 1, 0.42], cols: ['#ffffff', '#c58bff', '#6a3aff'], elem: 'ice', spike: ['#b49aff', '#7a4aff'], moves: ['slam', 'line', 'rain', 'charge'], minions: ['walker', 'runner'],
    names: { slam: 'Crystal Slam', line: 'Crystal Rift', rain: 'Shard Rain', charge: 'Titan Charge' } },
  rotroot: { look: 'rotroot', name: 'Rotroot', title: 'The Rotten Heart of the Forest', model: 4, scale: 3.1, hp: 8000, dmg: 32, spd: 2.1, r: 1.6, coin: 150,
    tint: [0.45, 0.33, 0.16, 0.5], cols: ['#f4ffd0', '#9aff4a', '#2f7a1a'], elem: 'poison', moves: ['slam', 'line', 'rain', 'sweep'], minions: ['walker', 'spitter'],
    names: { slam: 'Root Slam', line: 'Root Burst', rain: 'Spore Bombs', sweep: 'Thorn Whirl' } },
  // a frozen giant with a huge icy jaw. Frost Nova hits everything around it except right next to it: run IN, not away
  chill: { look: 'chill', name: 'The Big Chill', title: 'Frozen Giant of Frost Mountain', model: 2, scale: 3.15, hp: 9000, dmg: 34, spd: 2.0, r: 1.6, coin: 165,
    tint: [0.4, 0.66, 1, 0.42], cols: ['#ffffff', '#8ae8ff', '#2a6bff'], elem: 'ice', spike: ['#bfeaff', '#3a8aff'], moves: ['slam', 'line', 'rain', 'nova', 'charge'], minions: ['walker', 'runner'],
    names: { slam: 'Glacier Slam', line: 'Ice Fissure', rain: 'Hailstorm', nova: 'Frost Nova', charge: 'Avalanche Charge' } },
  // a hooded lich pea with a crown of bone and orbiting souls. Grave Step: it sinks into the ground and climbs out next to you
  lich: { look: 'lich', name: 'Necropea', title: 'Lich of the Cursed Graveyard', model: 8, scale: 3.0, hp: 9000, dmg: 36, spd: 2.3, r: 1.5, coin: 180,
    tint: [0.5, 0.42, 0.62, 0.28], cols: ['#effff6', '#7dffb0', '#5a2a9a'], elem: 'void', spike: ['#e6dcc4', '#2a8a5a'], moves: ['blink', 'line', 'rain', 'skulls', 'sweep'], minions: ['walker', 'spitter'],
    names: { blink: 'Grave Step', line: 'Bone Rift', rain: 'Soul Rain', skulls: 'Soul Skulls', sweep: 'Death Whirl' } },
  behemoth: { look: 'behemoth', name: 'Magma Pea Behemoth', title: 'Lord of the Lava Caverns', model: 7, scale: 3.2, hp: 9500, dmg: 38, spd: 2.25, r: 1.65, coin: 190,
    tint: [0.34, 0.13, 0.08, 0.55], cols: ['#fff3c0', '#ff8a1a', '#c21a0a'], elem: 'fire', moves: ['slam', 'line', 'rain', 'charge', 'spit'], minions: ['walker', 'biter'],
    names: { slam: 'Magma Slam', line: 'Lava Fissure', rain: 'Meteor Storm', charge: 'Molten Charge', spit: 'Fireballs' } }
};
const INTRO = 3.0;
const _p = new THREE.Vector3(), _l = new THREE.Vector3();

export function makeBoss(game, kind, d) {
  const def = BOSSES[kind] || BOSSES.titan, view = new BossView(game, def, d);
  if (game.host && game.sim) { view.brain = new BossBrain(game, def, d.room); game.sim.boss = view.brain; }
  return view;
}

// ======================= the brain (leader only) =======================
class BossBrain {
  constructor(game, def, room) {
    this.g = game; this.sim = game.sim; this.def = def; this.D = this.sim.D; this.room = room;
    const map = game.map, rm = map.rooms[room], gi = map.gates[rm.gIn];
    const nx = gi ? gi.nx : 0, nz = gi ? gi.nz : -1;
    this.rm = rm; this.st = 'intro'; this.T = INTRO; this.cd = 1.4; this.last = null; this.stunT = 0; this.shield = false; this.shieldT = 0;
    this.enraged = false; this.summons = 0; this.dead = false; this.winT = -1; this.pending = []; this.walk = 0; this.chargeHit = new Set();
    // boss health and damage follow the map, the difficulty and the party size (a party of 4 fights a much tougher boss)
    const S = this.SC = this.sim.scale(), hp = Math.round(def.hp * S.bossHp * (this.sim.wavesK || 1));
    this.gapK = S.bossGap * ({ easy: 1.2, hard: 0.9 }[this.sim.diffId] || 1);
    const K = { ...KINDS.brute, hp, dmg: def.dmg, spd: def.spd, r: def.r, coin: def.coin, heavy: true };
    const x = rm.x + nx * rm.rx * 0.28, z = rm.z + nz * rm.rz * 0.28;
    const e = { id: this.sim.nextId++, kind: 'boss', K, v: def.model, x, y: 0, z, vy: 0, kvx: 0, kvz: 0, rot: Math.atan2(-nx, -nz),
      max: hp, hp, dmg: def.dmg * S.bossDmg, spd: def.spd * S.spd, r: def.r, elite: false, scale: def.scale, st: 'rise', t: 0, cd: 2, tgt: null, tgtT: 0, lx: 0, lz: 0,
      burn: 0, burnD: 0, poison: 0, poisonD: 0, bleed: 0, bleedD: 0, slowT: 0, slowK: 0, freezeT: 0, stunT: 0, shockT: 0, dotT: 0,
      phase: 0, walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: 0.37, spawn: 0, tint: [0, 0, 0, 0], hpf: 1, bar: false, boss: true };
    this.e = e; this.sim.enemies.push(e); this.sim.byId.set(e.id, e);
    this.emit({ a: 'rise', x, z, id: e.id });
  }
  emit(d) { this.sim.emit('boss', d); }
  get hpf() { return this.e.hp / this.e.max; }
  get phase() { const f = this.hpf; return f > 0.66 ? 1 : f > 0.33 ? 2 : 3; }
  // how much faster everything gets in later phases
  get k() { return (this.enraged ? 1.3 : 1) * (this.phase === 2 ? 1.1 : 1) * (this.sim.diffId === 'hard' ? 1.12 : this.sim.diffId === 'easy' ? 0.85 : 1); }
  dmg(m) { return this.e.dmg * m; }
  later(t, f) { this.pending.push({ t, f }); }
  players() { return [...this.sim.P.values()].filter(p => p.alive); }
  hitP(q, dmg, x, z, r, kind, kb = 8) { this.sim.emit('phit', { pid: q.id, dmg, x, z, r, kind, id: this.e.id, kb, elem: this.def.elem }); }
  // ----- called by the simulation -----
  ai(e, p, dt) {
    if (this.dead || this.st === 'intro') return;
    if (this.stunT > 0) { this.stunT -= dt; this.walk = 0; e.atk = damp(e.atk, -0.25, 6, dt); e.st = 'rec'; if (this.stunT <= 0) { this.st = 'chase'; e.st = 'move'; this.cd = 0.6; } return; }
    const k = this.k;
    if (this.st === 'chase') {
      e.st = 'move';
      if (this.want) { this.want = null; this.summon(e); return; }
      if (!p) { this.walk = 0; return; }
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
      e.rot = dampAngle(e.rot, Math.atan2(dx, dz), 3.5 * k, dt);
      const go = d > 3.4 ? 1 : 0, spd = e.spd * k * (e.slowT > 0 ? 0.8 : 1) * (e.poison > 0 ? 0.92 : 1);
      e.x += dx / d * spd * go * dt; e.z += dz / d * spd * go * dt; this.walk = go ? Math.min(1.25, spd / 2.2) : 0;
      this.cd -= dt;
      if (this.cd <= 0) this.choose(e, p, d);
    } else if (this.st === 'wind') {
      this.T -= dt; this.walk = 0; e.atk = damp(e.atk, this.mv === 'charge' ? -0.3 : -0.65, 6, dt);
      if (this.mv === 'blink') {     // sink into the grave, slide under the ground, climb out next to the target
        const S = this.S, u = clamp(1 - this.T / S.T0, 0, 1);
        if (u < 0.45) e.spawn = clamp(1 - u / 0.4, 0, 1);
        else { if (!S.moved) { S.moved = true; e.x = S.x; e.z = S.z; if (p) e.rot = Math.atan2(p.x - e.x, p.z - e.z); } e.spawn = clamp((u - 0.55) / 0.4, 0, 1); }
      }
      if (this.T <= 0) { if (this.mv === 'blink') { e.spawn = 1; if (!this.S.moved) { e.x = this.S.x; e.z = this.S.z; } } this.strike(e, p); }
    } else if (this.st === 'charge') {
      const C = this.ch; C.t += dt; const u = Math.min(1, C.t / C.dur);
      e.x = lerp(C.x0, C.x1, u); e.z = lerp(C.z0, C.z1, u); this.walk = 1.6; e.atk = 0.8;
      for (const q of this.players()) if (!this.chargeHit.has(q.id) && Math.hypot(q.x - e.x, q.z - e.z) < e.r + 1.1) { this.chargeHit.add(q.id); this.hitP(q, this.dmg(1), e.x, e.z, e.r + 1.5, 'charge', 13); }
      if (u >= 1) { this.st = 'rec'; this.T = 1.0 / k; e.st = 'rec'; this.emit({ a: 'chargeend', x: e.x, z: e.z, r: 3.2 }); for (const q of this.players()) if (!this.chargeHit.has(q.id) && Math.hypot(q.x - e.x, q.z - e.z) < 3.4) this.hitP(q, this.dmg(0.6), e.x, e.z, 3.6, 'slam', 9); }
    } else if (this.st === 'rec') {
      this.T -= dt; this.walk = 0; e.atk = damp(e.atk, 0, 4, dt);
      if (this.T <= 0) { this.st = 'chase'; e.st = 'move'; this.cd = this.gap(); }
    }
  }
  gap() { const base = [1.7, 1.35, 1.05][this.phase - 1]; return (base + Math.random() * 0.6) * this.gapK / (this.enraged ? 1.2 : 1); }
  choose(e, p, d) {
    const W = { slam: d < 6.5 ? 4 : 0.4, line: 2.2, rain: this.phase > 1 ? 2.4 : 1.4, charge: d > 7 ? 3 : 0.7, sweep: d < 7.5 ? 3 : 0.5, spit: d > 5 ? 2.6 : 1,
      nova: d < 4.5 ? 1 : 2.8, blink: d > 6 ? 3.4 : 1.1, skulls: d > 5 ? 2.6 : 1.2 };
    const opts = this.def.moves.filter(m => m !== this.last);
    let tot = 0; for (const m of opts) tot += W[m]; let r = Math.random() * tot, mv = opts[0];
    for (const m of opts) { r -= W[m]; if (r <= 0) { mv = m; break; } }
    this.last = mv; this.mv = mv; this.st = 'wind'; e.st = 'wind'; const k = this.k;
    const fx = Math.sin(e.rot), fz = Math.cos(e.rot);
    e.rot = Math.atan2(p.x - e.x, p.z - e.z);
    if (mv === 'slam') {
      this.T = 1.05 / k; const r = this.phase > 1 ? 5.4 : 4.6; this.S = { x: e.x + Math.sin(e.rot) * 2.4, z: e.z + Math.cos(e.rot) * 2.4, r };
      this.sim.emit('tele', { shape: 'circle', x: this.S.x, z: this.S.z, r, dur: this.T, col: '#ff3030' });
    } else if (mv === 'line') {
      this.T = 0.95 / k; const n = [1, 3, 5][this.phase - 1], L = 15, yaws = [];
      for (let i = 0; i < n; i++) yaws.push(e.rot + (i - (n - 1) / 2) * 0.42);
      this.S = { x: e.x, z: e.z, yaws, l: L, w: 2.4 };
      for (const y of yaws) this.sim.emit('tele', { shape: 'rect', x: e.x + Math.sin(y) * 1.2, z: e.z + Math.cos(y) * 1.2, yaw: y, w: 2.4, l: L, dur: this.T, col: '#ff3030' });
    } else if (mv === 'rain') {
      this.T = 1.45 / k; const pts = [], R = this.rm, extra = [3, 5, 7][this.phase - 1] + this.players().length;
      for (const q of this.players()) pts.push([q.x, q.z]);
      for (let i = 0; i < extra * 4 && pts.length < extra + this.players().length; i++) {
        const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.85, x = R.x + Math.cos(a) * R.rx * rr, z = R.z + Math.sin(a) * R.rz * rr;
        if (pts.every(o => Math.hypot(o[0] - x, o[1] - z) > 3.2) && Math.hypot(x - e.x, z - e.z) > 2.5) pts.push([x, z]);
      }
      this.S = { pts, r: 2.3 };
      for (const [x, z] of pts) this.sim.emit('tele', { shape: 'circle', x, z, r: 2.3, dur: this.T, col: '#ff3030' });
      this.emit({ a: 'rain', pts, r: 2.3, dur: this.T });
    } else if (mv === 'charge') {
      this.T = 0.85 / k; const yaw = e.rot, want = clamp(d + 4, 7, 17);
      const f = this.g.map.ray(e.x, e.z, e.x + Math.sin(yaw) * want, e.z + Math.cos(yaw) * want, e.r * 0.8), L = Math.max(2, want * f);
      this.S = { yaw, l: L };
      this.sim.emit('tele', { shape: 'rect', x: e.x, z: e.z, yaw, w: e.r * 2 + 0.6, l: L + 1, dur: this.T, col: '#ff3030' });
    } else if (mv === 'sweep') {
      this.T = 1.15 / k; this.S = { x: e.x, z: e.z, r: 6.3 };
      this.sim.emit('tele', { shape: 'circle', x: e.x, z: e.z, r: 6.3, dur: this.T, col: '#ff3030' });
    } else if (mv === 'spit') {
      this.T = 0.65 / k; this.S = { n: [5, 7, 9][this.phase - 1] };
    } else if (mv === 'nova') {     // a ring of frost: only the space right next to the giant is safe
      this.T = 1.3 / k; const r1 = this.phase > 1 ? 10 : 8.5; this.S = { x: e.x, z: e.z, r0: 3.1, r1 };
      this.sim.emit('tele', { shape: 'circle', x: e.x, z: e.z, r: r1, hole: 3.1, dur: this.T, col: '#4ab8ff' });
    } else if (mv === 'blink') {
      let tx = p.x, tz = p.z;
      for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, x = p.x + Math.sin(a) * 2.4, z = p.z + Math.cos(a) * 2.4; if (this.g.map.sample(x, z) > e.r + 0.2) { tx = x; tz = z; break; } }
      this.T = 1.25 / k; this.S = { x: tx, z: tz, r: 4.2, T0: this.T, moved: false };
      this.emit({ a: 'sink', x: e.x, z: e.z, tx, tz, dur: this.T });
      this.sim.emit('tele', { shape: 'circle', x: tx, z: tz, r: 4.2, dur: this.T, col: '#b46bff' });
    } else if (mv === 'skulls') {
      this.T = 0.75 / k; this.S = { n: [6, 8, 10][this.phase - 1] };
    }
    this.emit({ a: 'wind', mv, dur: this.T, name: this.def.names[mv] });
  }
  strike(e, p) {
    const S = this.S, mv = this.mv, k = this.k;
    this.st = 'rec'; this.T = 0.9 / k; e.st = 'rec'; e.atk = 1;
    if (mv === 'slam') {
      this.emit({ a: 'slam', x: S.x, z: S.z, r: S.r });
      for (const q of this.players()) if (Math.hypot(q.x - S.x, q.z - S.z) < S.r + 0.4) this.hitP(q, this.dmg(1), S.x, S.z, S.r + 0.6, 'slam', 11);
    } else if (mv === 'line') {
      this.emit({ a: 'line', x: S.x, z: S.z, yaws: S.yaws, l: S.l, w: S.w });
      for (const q of this.players()) for (const y of S.yaws) {
        const dx = q.x - S.x, dz = q.z - S.z, f = dx * Math.sin(y) + dz * Math.cos(y), s = Math.abs(dx * Math.cos(y) - dz * Math.sin(y));
        if (f > 0 && f < S.l + 1.2 && s < S.w / 2 + 0.45) { this.hitP(q, this.dmg(0.8), S.x + Math.sin(y) * f, S.z + Math.cos(y) * f, S.w / 2 + 0.6, 'line', 7); break; }
      }
    } else if (mv === 'rain') {
      this.emit({ a: 'rainhit', pts: S.pts, r: S.r });
      for (const q of this.players()) for (const [x, z] of S.pts) if (Math.hypot(q.x - x, q.z - z) < S.r + 0.35) { this.hitP(q, this.dmg(0.65), x, z, S.r + 0.6, 'rain', 6); break; }
    } else if (mv === 'charge') {
      this.st = 'charge'; e.st = 'lunge'; this.chargeHit.clear();
      this.ch = { x0: e.x, z0: e.z, x1: e.x + Math.sin(S.yaw) * S.l, z1: e.z + Math.cos(S.yaw) * S.l, t: 0, dur: S.l / (24 * k) };
      e.rot = S.yaw; this.emit({ a: 'charge', x: e.x, z: e.z, yaw: S.yaw, l: S.l, dur: this.ch.dur });
    } else if (mv === 'sweep') {
      this.emit({ a: 'sweep', x: S.x, z: S.z, r: S.r });
      for (const q of this.players()) if (Math.hypot(q.x - S.x, q.z - S.z) < S.r + 0.4) this.hitP(q, this.dmg(0.85), S.x, S.z, S.r + 0.6, 'sweep', 12);
    } else if (mv === 'spit') {
      const n = S.n, base = p ? Math.atan2(p.x - e.x, p.z - e.z) : e.rot;
      for (let i = 0; i < n; i++) {
        const y = base + (i - (n - 1) / 2) * 0.2, sp = 11;
        const pr = { id: this.sim.nextId++, x: e.x + Math.sin(y) * 2, z: e.z + Math.cos(y) * 2, vx: Math.sin(y) * sp, vz: Math.cos(y) * sp, t: 0, life: 1.9, dmg: this.dmg(0.45), r: 1.0, elem: 'fire' };
        this.sim.proj.push(pr); this.sim.emit('eproj', { id: pr.id, x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, life: pr.life, src: e.id, col: '#ff8a1a', rim: '#fff3c0', big: true });
      }
      this.emit({ a: 'spit', x: e.x, z: e.z });
      this.T = 0.7 / k;
    } else if (mv === 'nova') {
      this.emit({ a: 'nova', x: S.x, z: S.z, r0: S.r0, r1: S.r1 });
      for (const q of this.players()) { const d = Math.hypot(q.x - S.x, q.z - S.z); if (d > S.r0 - 0.25 && d < S.r1 + 0.4) this.hitP(q, this.dmg(0.9), S.x, S.z, S.r1 + 0.8, 'nova', 10); }
    } else if (mv === 'blink') {
      this.emit({ a: 'rise2', x: e.x, z: e.z, r: S.r });
      for (const q of this.players()) if (Math.hypot(q.x - e.x, q.z - e.z) < S.r + 0.4) this.hitP(q, this.dmg(0.95), e.x, e.z, S.r + 0.6, 'slam', 11);
    } else if (mv === 'skulls') {     // a wide fan of slow soul skulls
      const n = S.n, base = p ? Math.atan2(p.x - e.x, p.z - e.z) : e.rot;
      for (let i = 0; i < n; i++) {
        const y = base + (i - (n - 1) / 2) * 0.24, sp = 8.5;
        const pr = { id: this.sim.nextId++, x: e.x + Math.sin(y) * 2, z: e.z + Math.cos(y) * 2, vx: Math.sin(y) * sp, vz: Math.cos(y) * sp, t: 0, life: 2.3, dmg: this.dmg(0.42), r: 0.95, elem: 'void' };
        this.sim.proj.push(pr); this.sim.emit('eproj', { id: pr.id, x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, life: pr.life, src: e.id, elem: 'void', col: '#7dffb0', rim: '#effff6', big: true });
      }
      this.emit({ a: 'skulls', x: e.x, z: e.z });
      this.T = 0.75 / k;
    }
  }
  // the shield: minions crawl out and the boss only takes a little damage until the team kills them all
  summon(e) {
    const np = this.players().length || 1, n = Math.min(10, 3 + np * 2 + (this.phase === 3 ? 2 : 0)), pts = this.g.map.spawnPts(this.room, Math.min(5, n), this.players(), Math.random);
    for (let i = 0; i < n; i++) { const p = pts[i % pts.length]; this.sim.queue.push({ kind: this.def.minions[i % 2 === 0 ? 0 : 1], elite: this.phase === 3 && i === 0, x: p.x + rand(-1.2, 1.2), z: p.z + rand(-1.2, 1.2), t: 0.5 + i * 0.18, minion: true }); }
    this.shield = true; this.shieldT = 0; this.st = 'rec'; this.T = 1.6; e.st = 'rec'; this.summons++;
    this.emit({ a: 'shield', on: true, n });
  }
  minionsLeft() { let n = 0; for (const e of this.sim.enemies) if (e.minion && e.st !== 'dead') n++; for (const q of this.sim.queue) if (q.minion) n++; return n; }
  onDamage(e, d, h) {
    if (this.st === 'intro' || this.dead) return 0;
    if (e.spawn < 0.4) return 0;     // under the ground (Grave Step)
    if (this.shield) d *= 0.12;
    if (this.stunT > 0) d *= 1.5;
    const before = e.hp / e.max, after = (e.hp - d) / e.max;
    if (!this.shield && ((before > 0.66 && after <= 0.66) || (before > 0.33 && after <= 0.33))) { this.want = 'summon'; if (this.st === 'rec' || this.st === 'chase') { this.st = 'chase'; this.cd = 0; } }
    if (!this.enraged && after <= 0.3) { this.enraged = true; this.emit({ a: 'enrage' }); }
    return d;
  }
  onDeath(e) {
    if (this.dead) return; this.dead = true; this.shield = false; this.walk = 0;
    for (const m of this.sim.enemies) if (m !== e && m.st !== 'dead') this.sim.kill(m, { kb: 6, kx: m.x - e.x, kz: m.z - e.z, elem: 'normal' });
    this.sim.queue.length = 0; this.sim.proj.length = 0;
    this.sim.giveCoins(Math.round(this.def.coin * this.D.coin * this.SC.coin * this.SC.reward * 2));
    this.emit({ a: 'death', x: e.x, z: e.z });
    this.winT = 4.6;
  }
  update(dt) {
    const e = this.e;
    for (let i = this.pending.length - 1; i >= 0; i--) { const q = this.pending[i]; q.t -= dt; if (q.t <= 0) { this.pending.splice(i, 1); q.f(); } }
    if (this.st === 'intro') {
      this.T -= dt; e.spawn = clamp(1 - this.T / INTRO, 0, 1); e.st = 'rise';
      if (this.T <= 0) { this.st = 'rec'; this.T = 0.6; e.st = 'rec'; e.spawn = 1; this.emit({ a: 'roar', x: e.x, z: e.z }); }
    }
    e.walk = damp(e.walk, this.walk, 8, dt);
    if (this.shield && !this.dead) { this.shieldT += dt; if (this.shieldT > 1.5 && (this.minionsLeft() === 0 || this.shieldT > 28)) { this.shield = false; this.stunT = 3.5; this.st = 'stun'; this.emit({ a: 'shield', on: false, x: e.x, z: e.z }); } }
    if (this.winT > 0) { this.winT -= dt; if (this.winT <= 0) { this.winT = -1; this.sim.paused = true; this.g.emit('win', { wave: this.sim.wave, coins: this.sim.coins }); } }
  }
}

// ======================= the view (every machine) =======================
const SHIELD_VS = `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const SHIELD_FS = `uniform vec3 col; uniform float alpha; uniform float time; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(1. - abs(dot(vN, vV)), 2.2); float hex = 0.5 + 0.5 * sin(vN.x * 40. + time * 3.) * sin(vN.y * 40. - time * 2.) * sin(vN.z * 40.);
  float a = (f * 1.1 + smoothstep(0.82, 0.95, hex) * 0.25 + 0.06) * alpha; gl_FragColor = vec4(col * (1. + f * 1.5), a); }`;

class BossView {
  constructor(game, def, d) {
    this.g = game; this.def = def; this.name = def.name; this.title = def.title; this.hpf = 1; this.shield = false; this.enraged = false; this.stunned = false;
    this.introT = INTRO; this.deathT = -1; this.timers = []; this.e = null; this.cols = def.cols; this.dead = false;
    this.grp = new THREE.Group(); this.mid = new THREE.Group(); this.body = new THREE.Group(); this.grp.add(this.mid); this.mid.add(this.body);
    this.parts = []; this.build(def); game.stage.scene.add(this.grp); this.grp.visible = false;
    // the shield bubble
    this.shMat = new THREE.ShaderMaterial({ vertexShader: SHIELD_VS, fragmentShader: SHIELD_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(def.cols[1]) }, alpha: { value: 0 }, time: { value: 0 } } });
    this.shMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.shMat); this.shMesh.position.y = 0.8; this.shMesh.scale.setScalar(1.25); fxLayer(this.shMesh); this.mid.add(this.shMesh); this.shK = 0;
    this.camFrom = new THREE.Vector3().copy(game.stage.cam.position); this.lookFrom = new THREE.Vector3(game.local.x, 0.7, game.local.z);
    this.cc = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 34 };
    // a light that hangs over the boss, so it is easy to see in the dark arena
    this.lightA = { x: 0, y: 6, z: 0, col: new THREE.Color('#ffffff').lerp(new THREE.Color(def.cols[1]), 0.5), i: 3.2, d: 17, pri: true }; game.stage.anchors.push(this.lightA);
    game.sfx('roar', game.local.x, game.local.z, 0.4); game.shake(0.3, 0, 0, true);
  }
  // giant armour pieces on top of the zombie model (model units: body centre (0, 0.74, 0), radius ~0.5)
  build(def) {
    const add = (geo, mat, glow) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !glow; if (glow) fxLayer(m); this.body.add(m); this.parts.push(m); return m; };
    const along = (m, dir, dist) => { const d = new THREE.Vector3(...dir).normalize(); m.position.set(d.x * dist, 0.74 + d.y * dist, d.z * dist); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); return m; };
    if (def.look === 'chill') {
      // The Big Chill: a crown of icicles, glacier chunks on the shoulders, an icy ridge down the back, icicles under the jaw
      const ice = T('#9edcff', { emissive: '#1f5ac8', ei: 0.4 }), deep = T('#5aa8e8', { emissive: '#123a8a', ei: 0.35 }), glow = G('#e8fbff');
      const ic = new THREE.ConeGeometry(0.05, 0.3, 6); ic.translate(0, 0.15, 0);
      const icB = new THREE.ConeGeometry(0.075, 0.46, 6); icB.translate(0, 0.23, 0);
      [[-0.3, 1, 0.05, 0.9], [-0.15, 1, 0.15, 1.1], [0, 1, 0.18, 1.35], [0.15, 1, 0.15, 1.1], [0.3, 1, 0.05, 0.9], [-0.1, 1, -0.2, 0.8], [0.1, 1, -0.2, 0.8]].forEach(([x, y, z, k], i) => { const m = along(add(i === 2 ? icB : ic, i === 2 ? glow : ice, i === 2), [x, y, z], 0.46); m.scale.setScalar(k); });
      for (const sx of [-1, 1]) { const g = rockGeo(0.2, sx > 0 ? 21 : 33, 0, 0.7); const m = add(g, sx > 0 ? ice : deep); m.position.set(sx * 0.42, 0.98, -0.08); m.scale.set(1.2, 0.9, 1.1); }
      for (let i = 0; i < 5; i++) { const m = along(add(icB, i % 2 ? deep : ice), [0, 0.8 - i * 0.3, -1], 0.47); m.scale.setScalar(0.9 - i * 0.08); }
      const hang = new THREE.ConeGeometry(0.035, 0.2, 5); hang.rotateX(Math.PI); hang.translate(0, -0.1, 0);
      for (let i = 0; i < 6; i++) { const a = (-38 + i * 15) * Math.PI / 180; const m = add(hang, i % 2 ? glow : ice, i % 2 === 1); m.position.set(Math.sin(a) * 0.4, 0.5, 0.1 + Math.cos(a) * 0.38); m.scale.setScalar(0.8 + (i % 3) * 0.3); }
    } else if (def.look === 'lich') {
      // Necropea: a ragged robe, a crown of bone, a high collar, a staff with a soul flame, and souls circling around it
      const cloth = T('#2a1a3c'), clothD = T('#1a1026'), bone = T('#e6dcc4'), soul = G('#7dffb0'), soulW = G('#effff6');
      const robe = new THREE.CylinderGeometry(0.47, 0.66, 0.62, 16, 1, true).toNonIndexed(), rp = robe.attributes.position;
      for (let i = 0; i < rp.count; i++) if (rp.getY(i) < -0.2) rp.setY(i, rp.getY(i) + Math.abs(Math.sin(Math.atan2(rp.getX(i), rp.getZ(i)) * 5)) * 0.12);
      robe.computeVertexNormals(); const rb = add(robe, new THREE.MeshToonMaterial({ color: '#2a1a3c', side: THREE.DoubleSide })); rb.position.y = 0.33;
      const collar = new THREE.CylinderGeometry(0.62, 0.42, 0.42, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8); const cl = add(collar, new THREE.MeshToonMaterial({ color: '#1a1026', side: THREE.DoubleSide })); cl.position.set(0, 1.02, -0.04); cl.rotation.y = Math.PI;
      const sp = new THREE.ConeGeometry(0.035, 0.26, 5); sp.translate(0, 0.13, 0);
      [[-0.24, 1, 0.1, 0.8], [-0.12, 1, 0.16, 1], [0, 1, 0.18, 1.3], [0.12, 1, 0.16, 1], [0.24, 1, 0.1, 0.8]].forEach(([x, y, z, k]) => { const m = along(add(sp, bone), [x, y, z], 0.47); m.scale.setScalar(k); });
      const gem = along(add(new THREE.OctahedronGeometry(0.05, 0), soul, true), [0, 0.75, 0.66], 0.5);
      const staff = add(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 6), T('#3a2a22')); staff.position.set(0.62, 0.72, 0.18);
      const skull = add(new THREE.SphereGeometry(0.075, 10, 8), bone); skull.position.set(0.62, 1.5, 0.18);
      const flame = add(new THREE.ConeGeometry(0.07, 0.24, 7), soul, true); flame.position.set(0.62, 1.66, 0.18);
      this.orbit = new THREE.Group(); this.orbit.position.y = 0.95; this.body.add(this.orbit);
      for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), i ? soul : soulW); fxLayer(o); const a = i * TAU / 3; o.position.set(Math.cos(a) * 0.85, Math.sin(i * 2.1) * 0.12, Math.sin(a) * 0.85); this.orbit.add(o); this.parts.push(o); }
      void gem; void clothD; void cloth;
    } else if (def.look === 'titan') {
      // Pea Pod Titan: crystal growths on the back and a crystal crown
      const cr = new THREE.OctahedronGeometry(1, 0); cr.scale(0.07, 0.24, 0.07); cr.translate(0, 0.16, 0);
      const crB = cr.clone(); crB.scale(1.4, 1.5, 1.4);
      const glow = G('#d9a8ff'), solid = T('#8a6aff', { emissive: '#5a2aff', ei: 0.55 });
      const back = [[-0.45, 0.55, -0.7, 1], [0.4, 0.5, -0.75, 1.15], [0, 0.75, -0.65, 1.3], [-0.2, 0.3, -0.95, 0.9], [0.25, 0.2, -0.95, 0.8], [0.6, 0.62, -0.4, 0.9], [-0.62, 0.66, -0.36, 0.95]];
      back.forEach(([x, y, z, s], i) => { const m = along(add(i % 3 === 0 ? crB : cr, i % 2 ? glow : solid, i % 2 === 1), [x, y, z], 0.44); m.scale.setScalar(s); });
      [[-0.18, 1, 0.12], [0, 1, 0.18], [0.18, 1, 0.12]].forEach(([x, y, z], i) => { const m = along(add(cr, i === 1 ? glow : solid, i === 1), [x, y, z], 0.47); m.scale.setScalar(i === 1 ? 1.15 : 0.8); });
    } else if (def.look === 'rotroot') {
      // Rotroot: twisted branches, leaves and glowing spore sacs
      const br = new THREE.CylinderGeometry(0.025, 0.06, 0.5, 6); br.translate(0, 0.25, 0);
      const tw = new THREE.CylinderGeometry(0.018, 0.035, 0.3, 5); tw.translate(0, 0.15, 0);
      const leaf = new THREE.SphereGeometry(0.11, 8, 6); leaf.scale(1, 0.35, 0.6);
      const sac = new THREE.SphereGeometry(0.075, 10, 8);
      const wood = T('#4a3220'), moss = T('#3f8a2a'), spore = G('#c8ff4a');
      const bs = [[-0.5, 0.8, -0.3], [0.45, 0.85, -0.35], [0, 0.9, -0.5], [-0.3, 0.7, 0.2], [0.35, 0.6, 0.25]];
      bs.forEach((dir, i) => {
        const b = along(add(br, wood), dir, 0.42); b.scale.setScalar(0.9 + (i % 3) * 0.25);
        const t = add(tw, wood); t.position.copy(b.position).add(new THREE.Vector3(...dir).normalize().multiplyScalar(0.4 * b.scale.x)); t.quaternion.copy(b.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.7, i, 0)));
        const l = add(leaf, moss); l.position.copy(t.position).add(new THREE.Vector3(0, 0.12, 0)); l.rotation.set(0.3, i * 1.3, 0.2);
      });
      [[-0.55, 0.2, -0.55], [0.5, 0.35, -0.55], [0.1, 0.1, -0.85], [-0.25, 0.55, -0.6], [0.6, -0.1, -0.3]].forEach((dir) => along(add(sac, spore, true), dir, 0.49));
      const collar = new THREE.TorusGeometry(0.46, 0.06, 6, 18); const c = add(collar, moss); c.rotation.x = Math.PI / 2; c.position.y = 0.5;
    } else {
      // Magma Pea Behemoth: cooled lava plates with glowing cracks and two horns
      const plate = rockGeo(0.2, 11, 0, 0.55), horn = new THREE.ConeGeometry(0.07, 0.38, 7); horn.translate(0, 0.19, 0);
      const rock = T('#2a1a16'), lava = G('#ff7a1a'), hot = G('#ffd23a');
      [[-0.5, 0.5, -0.6], [0.5, 0.5, -0.6], [0, 0.65, -0.75], [-0.35, 0.05, -0.9], [0.35, 0.05, -0.9], [-0.7, 0.4, 0], [0.7, 0.4, 0]].forEach((dir, i) => {
        const p = along(add(plate, rock), dir, 0.47); p.scale.set(1.2, 0.8 + (i % 2) * 0.3, 1.1);
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.32), i % 2 ? lava : hot); crack.position.copy(p.position).multiplyScalar(1.07).add(new THREE.Vector3(0, 0.02, 0)); crack.quaternion.copy(p.quaternion); crack.rotateY(i * 0.9); fxLayer(crack); this.body.add(crack); this.parts.push(crack);
      });
      [[-0.3, 0.9, 0.3], [0.3, 0.9, 0.3]].forEach((dir, i) => { const h = along(add(horn, T('#1a1210')), dir, 0.45); h.rotateZ(i ? -0.35 : 0.35); });
    }
  }
  find() { for (const e of this.g.enemies) if (e.boss) return e; return null; }
  later(t, f) { this.timers.push({ t, f }); }
  get introActive() { return this.introT > 0; }
  update(gdt, rdt) {
    const g = this.g, fx = g.fx;
    for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; q.t -= gdt; if (q.t <= 0) { this.timers.splice(i, 1); q.f(); } }
    if (!this.e || !g.enemies.includes(this.e)) this.e = this.find();
    const e = this.e;
    if (e) {
      this.hpf = this.dead ? 0 : e.hpf;
      const sc = e.scale, fall = clamp(e.dead / 0.45, 0, 1), squash = clamp((e.dead - 0.45) / 0.55, 0, 1);
      this.grp.visible = e.spawn > 0.05 && e.dead < 1.2;
      this.grp.position.set(e.x, e.y || 0, e.z); this.grp.rotation.y = e.rot; this.grp.scale.setScalar(sc);
      this.lightA.x = e.x; this.lightA.z = e.z + 3; this.lightA.i = this.grp.visible ? 3.2 : 0;
      const sway = Math.sin(e.phase) * 0.1 * e.walk + Math.sin(e.wob * 47) * 0.07 * (e.wob > 0.01 ? 1 : 0);
      this.body.rotation.set(-fall * 1.5 + 0.12 * e.walk + e.atk * 0.38 - e.hit * 0.5, 0, sway, 'XZY');
      this.mid.position.set(0, Math.abs(Math.sin(e.phase)) * 0.06 * e.walk - (1 - e.spawn) * 1.5, e.atk * 0.25 - e.hit * 0.14);
      this.mid.scale.set(1 + e.hit * 0.08 + squash * 0.35, 1 - e.hit * 0.14 - squash * 0.75, 1 + e.hit * 0.08 + squash * 0.35);
      // colour: the boss's own skin, a red pulse when enraged, white-hot when stunned
      const t = e.tint, pulse = 0.5 + 0.5 * Math.sin(g.time * 9), base = this.def.tint;
      if (this.stunned) t.splice(0, 4, 1, 1, 0.7, 0.35 + pulse * 0.3);
      else if (this.enraged) t.splice(0, 4, lerp(base[0], 1, 0.6), base[1] * 0.5, base[2] * 0.4, base[3] + 0.15 + pulse * 0.2);
      else if (t[3] < 0.2 || t[3] === base[3]) t.splice(0, 4, ...base);
      // the shield bubble
      this.shK = damp(this.shK, this.shield ? 1 : 0, 6, rdt); this.shMat.uniforms.alpha.value = this.shK * (0.8 + 0.2 * Math.sin(g.time * 6)); this.shMat.uniforms.time.value = g.time; this.shMesh.visible = this.shK > 0.01;
      if (this.orbit) { this.orbit.rotation.y += gdt * 1.7; if (Math.random() < gdt * 12) { const o = this.orbit.children[(Math.random() * 3) | 0], wp = _p; o.getWorldPosition(wp); fx.spawn({ x: wp.x, y: wp.y, z: wp.z, vy: rand(0.2, 0.6), life: 0.6, s0: 0.35, s1: 0.05, col: '#7dffb0', f: 7 }); } }
      if (this.enraged && Math.random() < gdt * 14) fx.burst(this.def.elem === 'fire' ? 'fire' : this.def.elem === 'poison' ? 'poison' : 'magic', e.x + rand(-1, 1), rand(0.5, 3), e.z + rand(-1, 1), { cols: this.cols, n: 2 });
      if (this.stunned && Math.random() < gdt * 10) fx.burst('shock', e.x + rand(-1, 1), 3.6 + rand(0, 0.6), e.z + rand(-1, 1), { n: 2 });
    }
    // intro: the camera swings to the boss while it climbs out of the ground
    if (this.introT > 0 && e) {
      this.introT -= rdt; const u = clamp(1 - this.introT / INTRO, 0, 1), C = this.cc;
      const yaw = e.rot + 0.5 + u * 0.35, D = 13 - u * 3, ex = e.x, ez = e.z;
      const px = ex + Math.sin(yaw) * D, pz = ez + Math.cos(yaw) * D, py = 4.2 - u * 1.4;
      const inK = clamp(u / 0.18, 0, 1), outK = clamp(this.introT / 0.45, 0, 1), k = Math.min(inK, outK), kk = k * k * (3 - 2 * k);
      const B = g.stage.baseCam(_p, _l);
      C.pos.set(lerp(B.pos.x, px, kk), lerp(B.pos.y, py, kk), lerp(B.pos.z, pz, kk));
      C.look.set(lerp(B.look.x, ex, kk), lerp(B.look.y, 2.6, kk), lerp(B.look.z, ez, kk)); C.fov = lerp(30, 40, kk);
      g.stage.cineCam = this.introT > 0 ? C : null;
      if (this.introT <= 0) { g.stage.cineCam = null; if (!g.cine.active) g.ui.cine(false); }
      if (Math.random() < rdt * 30) fx.burst('debris', e.x + rand(-2, 2), 0, e.z + rand(-2, 2), { n: 2 });
      if (Math.random() < rdt * 20) fx.burst('dust', e.x + rand(-2.5, 2.5), 0, e.z + rand(-2.5, 2.5), { n: 3, scale: 1.6 });
      g.stage.shake(0.25);
    }
    // death: slow motion, the camera circles the falling boss, then everything bursts
    if (this.deathT >= 0) {
      this.deathT += rdt; const C = this.cc, x = this.dx, z = this.dz, u = this.deathT;
      if (u < 3.4) {
        const yaw = this.dyaw + u * 0.45, D = 11 - u * 0.8, k = clamp(u / 0.4, 0, 1) * clamp((3.4 - u) / 0.5, 0, 1), kk = k * k * (3 - 2 * k);
        const B = g.stage.baseCam(_p, _l), n = B.pos;
        C.pos.set(lerp(n.x, x + Math.sin(yaw) * D, kk), lerp(n.y, 5.5, kk), lerp(n.z, z + Math.cos(yaw) * D, kk)); C.look.set(lerp(B.look.x, x, kk), lerp(B.look.y, 1.8, kk), lerp(B.look.z, z, kk)); C.fov = lerp(30, 42, kk);
        g.stage.cineCam = C;
      } else if (g.stage.cineCam === C) g.stage.cineCam = null;
    }
  }
  onEvent(d) {
    const g = this.g, fx = g.fx, C = this.cols, el = this.def.elem, e = this.e || this.find();
    const sfx = (n, x, z, v = 1) => g.sfx(n, x ?? (e ? e.x : 0), z ?? (e ? e.z : 0), v);
    switch (d.a) {
      case 'rise': fx.ring({ x: d.x, z: d.z, r0: 1, r1: 7, dur: 1.2, cols: C }); fx.burst('debris', d.x, 0, d.z, { n: 18, scale: 1.6 }); sfx('bslam', d.x, d.z, 0.8); break;
      case 'roar':
        sfx('roar', d.x, d.z, 1.2); g.shake(0.9, d.x, d.z, false); fx.ring({ x: d.x, z: d.z, r0: 1, r1: 12, dur: 0.8, cols: C, a: 0.8 }); fx.burst('dust', d.x, 0, d.z, { n: 24, scale: 2 });
        g.ui.toast(this.name + ' wakes up!'); break;
      case 'wind': if (d.name) g.ui.bossMove(d.name); if (e) { fx.burst('magic', e.x, 2.5, e.z, { cols: C, n: 6 }); } sfx('warn', undefined, undefined, 0.5); if (d.mv !== 'spit') sfx('growl', undefined, undefined, 0.9); break;
      case 'slam': {
        fx.ring({ x: d.x, z: d.z, r0: 0.6, r1: d.r * 1.1, dur: 0.55, cols: C }); fx.dome({ x: d.x, y: 0, z: d.z, r0: 0.5, r1: d.r * 0.8, dur: 0.4, col: C[1], rim: C[0], squash: 0.45 });
        fx.burst('debris', d.x, 0, d.z, { n: 16, scale: 1.5 }); fx.burst('dust', d.x, 0, d.z, { n: 18, scale: 1.8 }); this.themed(d.x, d.z, 1.2);
        const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push([d.x + Math.cos(a) * d.r * 0.75, d.z + Math.sin(a) * d.r * 0.75]); } this.spikes(pts, 1.4);
        fx.light({ x: d.x, y: 1.5, z: d.z, col: C[1], i: 8, d: 14, dur: 0.5 }); sfx('bslam', d.x, d.z, 1.1); g.shake(1.0, d.x, d.z, false); break; }
      case 'line': {
        for (const y of d.yaws) {
          const pts = []; for (let s = 1.6; s < d.l; s += 0.95) pts.push([d.x + Math.sin(y) * s + rand(-0.3, 0.3), d.z + Math.cos(y) * s + rand(-0.3, 0.3)]);
          this.spikes(pts, 1.9, 0.025); fx.streak({ x: d.x, y: 0.3, z: d.z }, { x: d.x + Math.sin(y) * d.l, y: 0.3, z: d.z + Math.cos(y) * d.l }, { w: 1.6, cols: C, dur: 0.5 });
          for (let s = 2; s < d.l; s += 3) this.later(s * 0.025, () => fx.burst('debris', d.x + Math.sin(y) * s, 0, d.z + Math.cos(y) * s, { n: 4 }));
        }
        sfx('shatter', d.x, d.z, 0.9); sfx('bslam', d.x, d.z, 0.7); g.shake(0.8, d.x, d.z, false); break; }
      case 'rain':
        for (const [x, z] of d.pts) this.later(Math.max(0, d.dur - 0.42), () => this.faller(x, z, 0.42));
        sfx('ultcharge', undefined, undefined, 0.4); break;
      case 'rainhit':
        for (const [x, z] of d.pts) { fx.ring({ x, z, r0: 0.3, r1: d.r * 1.2, dur: 0.4, cols: C, flash: false }); fx.burst('explosion', x, 0.2, z, { cols: C, scale: 0.75 }); this.themed(x, z, 0.7); fx.light({ x, y: 1, z, col: C[1], i: 4, d: 7, dur: 0.3 }); }
        sfx('explode', d.pts[0][0], d.pts[0][1], 1); g.shake(0.7, d.pts[0][0], d.pts[0][1], false); break;
      case 'charge': {
        sfx('roar', d.x, d.z, 0.8); sfx('dash', d.x, d.z, 1);
        const n = Math.ceil(d.l / 1.2); for (let i = 0; i < n; i++) this.later(d.dur * i / n, () => { const s = i * 1.2; const x = d.x + Math.sin(d.yaw) * s, z = d.z + Math.cos(d.yaw) * s; fx.burst('dust', x, 0, z, { n: 4, scale: 1.4 }); if (el === 'fire') fx.burst('fire', x, 0.2, z, { n: 3 }); });
        break; }
      case 'chargeend': fx.ring({ x: d.x, z: d.z, r0: 0.5, r1: d.r * 1.2, dur: 0.45, cols: C }); fx.burst('debris', d.x, 0, d.z, { n: 12, scale: 1.3 }); this.themed(d.x, d.z, 0.8); sfx('bslam', d.x, d.z, 1); g.shake(0.9, d.x, d.z, false); break;
      case 'sweep': {
        const m = fx.arc({ x: d.x, y: 0.8, z: d.z, yaw: 0, span: TAU * 0.98, r0: 1.4, r1: d.r, dur: 0.45, cols: C, a: 1.6 });
        m.rotation.y = e ? e.rot : 0; if (el === 'void') { fx.burst('souls', d.x, 1, d.z, { n: 6 }); fx.burst('magic', d.x, 1, d.z, { n: 20, cols: C }); } else fx.burst('petals', d.x, 1, d.z, { n: 24, cols: ['#9aff4a', '#3f8a2a', '#c8ff4a'] }); fx.burst('dust', d.x, 0, d.z, { n: 16, scale: 1.8 });
        sfx('whirr', d.x, d.z, 1); sfx('heavyslash', d.x, d.z, 1); g.shake(0.8, d.x, d.z, false); break; }
      case 'spit': if (e) { fx.burst('fire', e.x, 2.5, e.z, { n: 12 }); fx.burst('smoke', e.x, 3, e.z, { n: 6 }); } sfx('explode', d.x, d.z, 0.6); break;
      case 'skulls': if (e) { fx.burst('souls', e.x, 2.6, e.z, { n: 5 }); fx.burst('magic', e.x, 2.4, e.z, { n: 14, cols: C }); } sfx('void', d.x, d.z, 0.9); break;
      case 'nova': {     // frost bursts out in a ring, leaving the space next to the giant untouched
        fx.ring({ x: d.x, z: d.z, r0: d.r0, r1: d.r1 * 1.05, dur: 0.6, cols: C }); fx.ring({ x: d.x, z: d.z, r0: d.r0 * 1.4, r1: d.r1 * 0.9, dur: 0.75, cols: ['#ffffff', '#dff8ff', '#8ae8ff'], a: 0.7 });
        for (const rr of [d.r0 + 1.2, (d.r0 + d.r1) / 2 + 0.4, d.r1 - 0.8]) { const pts = [], n = Math.round(rr * 2.1); for (let i = 0; i < n; i++) { const a = i / n * TAU + rr; pts.push([d.x + Math.cos(a) * rr, d.z + Math.sin(a) * rr]); } this.spikes(pts, 1.5 + rr * 0.06, 0.006); }
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = rand(d.r0 + 1, d.r1); fx.burst('ice', d.x + Math.cos(a) * rr, 0.6, d.z + Math.sin(a) * rr, { n: 4, cols: C }); }
        fx.burst('snow', d.x, 1, d.z, { n: 30, scale: 2 }); fx.light({ x: d.x, y: 2, z: d.z, col: C[1], i: 9, d: 18, dur: 0.6 });
        sfx('shatter', d.x, d.z, 1.2); sfx('ice', d.x, d.z, 1); sfx('bslam', d.x, d.z, 0.8); g.shake(1, d.x, d.z, false); g.flash('#bdf1ff', 0.25); break; }
      case 'sink':     // Grave Step: the lich melts into a pool of souls; a dark puddle bubbles where it will come back up
        fx.decal({ x: d.x, z: d.z, r: 3, dur: 0.6, col: '#5a2a9a' }); fx.burst('souls', d.x, 1.5, d.z, { n: 5 }); fx.burst('smoke', d.x, 0.6, d.z, { n: 10, scale: 1.6 }); fx.burst('magic', d.x, 1, d.z, { n: 16, cols: C });
        for (let i = 0; i < 6; i++) this.later(i * d.dur / 6, () => { fx.burst('souls', d.tx + rand(-1.2, 1.2), 0.2, d.tz + rand(-1.2, 1.2), { n: 1 }); fx.burst('goo', d.tx + rand(-1, 1), 0.2, d.tz + rand(-1, 1), { n: 3, col: '#3a1a5a' }); });
        sfx('void', d.x, d.z, 1); sfx('growl', d.x, d.z, 0.7); break;
      case 'rise2':
        fx.ring({ x: d.x, z: d.z, r0: 0.6, r1: d.r * 1.15, dur: 0.5, cols: C }); fx.dome({ x: d.x, y: 0, z: d.z, r0: 0.5, r1: d.r * 0.75, dur: 0.4, col: C[1], rim: C[0], squash: 0.45 });
        { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pts.push([d.x + Math.cos(a) * d.r * 0.7, d.z + Math.sin(a) * d.r * 0.7]); } this.spikes(pts, 1.6); }
        this.themed(d.x, d.z, 1.4); fx.burst('debris', d.x, 0, d.z, { n: 14, scale: 1.4 }); fx.light({ x: d.x, y: 1.5, z: d.z, col: C[1], i: 8, d: 14, dur: 0.5 });
        sfx('bslam', d.x, d.z, 1.1); sfx('roar', d.x, d.z, 0.8); g.shake(1, d.x, d.z, false); break;
      case 'shield':
        this.shield = d.on; this.stunned = !d.on;
        if (d.on) { g.ui.announce('SHIELD UP!', `Kill all ${d.n} minions to break it`, 'boss'); sfx('roar', undefined, undefined, 1); g.shake(0.6, 0, 0, true); if (e) fx.ring({ x: e.x, z: e.z, r0: 1, r1: 9, dur: 0.7, cols: C }); }
        else { g.ui.announce('SHIELD BROKEN!', 'The boss is stunned. Hit it hard!', 'clear'); if (e) { fx.burst('ice', e.x, 2.4, e.z, { n: 30, scale: 2, cols: C }); fx.dome({ x: e.x, y: 1.2, z: e.z, r0: 3, r1: 6, dur: 0.5, col: C[1], rim: C[0] }); } sfx('shatter', undefined, undefined, 1.2); g.shake(0.8, 0, 0, true); this.later(3.5, () => { this.stunned = false; }); }
        break;
      case 'enrage': this.enraged = true; g.ui.announce('ENRAGED!', this.name + ' gets faster and angrier', 'boss'); sfx('roar', undefined, undefined, 1.3); g.flash('#ff2020', 0.35); g.shake(1, 0, 0, true); if (e) fx.ring({ x: e.x, z: e.z, r0: 1, r1: 14, dur: 0.9, cols: ['#ffffff', '#ff4040', '#8a0a0a'] }); break;
      case 'death': this.die(d); break;
    }
  }
  // element look for impacts
  themed(x, z, k) {
    const fx = this.g.fx, el = this.def.elem;
    if (el === 'ice') { fx.burst('ice', x, 0.6, z, { n: Math.round(10 * k), cols: this.cols }); if (this.def.look === 'chill') fx.burst('snow', x, 0.5, z, { n: Math.round(8 * k) }); }
    else if (el === 'void') { fx.burst('magic', x, 0.5, z, { n: Math.round(10 * k), cols: this.cols }); fx.burst('souls', x, 0.4, z, { n: Math.max(1, Math.round(2 * k)) }); }
    else if (el === 'poison') { fx.burst('poison', x, 0.4, z, { n: Math.round(10 * k) }); fx.burst('petals', x, 0.5, z, { n: Math.round(5 * k), cols: ['#9aff4a', '#3f8a2a', '#6a4a20'] }); }
    else { fx.burst('fire', x, 0.3, z, { n: Math.round(12 * k) }); fx.burst('embers', x, 0.3, z, { n: Math.round(8 * k) }); }
  }
  spikes(pts, h, stagger = 0.015) {
    const el = this.def.elem;
    if (this.def.spike) this.g.fx.spikes({ pts, col: this.def.spike[0], glow: this.def.spike[1], h: h * (el === 'void' ? 0.9 : 1), r: el === 'void' ? 0.22 : 0.34, dur: 1.3, stagger });
    else if (el === 'poison') this.g.fx.spikes({ pts, col: '#4a3220', h: h * 0.9, r: 0.26, dur: 1.2, stagger });
    else this.g.fx.spikes({ pts, col: '#2a1a16', glow: '#ff5a10', h: h * 0.85, r: 0.36, dur: 1.4, stagger });
  }
  // a crystal shard / spore bomb / meteor falling onto its warning circle
  faller(x, z, dur) {
    const fx = this.g.fx, C = this.cols, el = this.def.elem;
    const o = fx.orb({ x: x + 3, y: 14, z: z - 3, r: el === 'fire' ? 0.75 : 0.55, col: el === 'poison' ? '#9aff4a' : C[1], rim: C[0], dur: dur + 0.05 });
    fx.addFx(new THREE.Object3D(), dur, (q, k) => {
      const kk = k * k; o.position.set(x + 3 * (1 - kk), 14 * (1 - kk) + 0.3, z - 3 * (1 - kk));
      fx.spawn({ x: o.position.x, y: o.position.y, z: o.position.z, vx: rand(-0.5, 0.5), vy: rand(0, 1), vz: rand(-0.5, 0.5), life: 0.35, s0: el === 'fire' ? 0.6 : 0.35, s1: 0.05, col: el === 'fire' ? '#ff8a1a' : C[1], add: true });
    });
  }
  die(d) {
    const g = this.g, fx = g.fx, C = this.cols;
    this.dead = true; this.shield = false; this.stunned = false; this.deathT = 0; this.dx = d.x; this.dz = d.z;
    this.dyaw = Math.atan2(g.stage.cam.position.x - d.x, g.stage.cam.position.z - d.z);
    g.slowK = 0.3; g.slowT = 2.4; g.flash('#ffffff', 0.8); g.shake(1.4, d.x, d.z, false);
    g.sfx('ultboom', d.x, d.z, 1.2); g.sfx('roar', d.x, d.z, 1.2);
    g.ui.announce('VICTORY!', this.name + ' is defeated', 'win');
    for (let i = 0; i < 9; i++) this.later(0.15 + i * 0.22, () => {
      const x = d.x + rand(-2.4, 2.4), z = d.z + rand(-2.4, 2.4), y = rand(0.8, 3.5);
      fx.burst('explosion', x, y, z, { cols: C, scale: 1.2 }); fx.burst('goo', x, y, z, { n: 12, scale: 1.4 }); this.themed(x, z, 0.6);
      fx.light({ x, y, z, col: C[1], i: 8, d: 12, dur: 0.4 }); g.sfx('explode', x, z, 0.8); g.shake(0.6, x, z, false);
    });
    this.later(2.2, () => {
      fx.dome({ x: d.x, y: 0.5, z: d.z, r0: 1, r1: 9, dur: 0.8, col: C[1], rim: C[0], squash: 0.8 }); fx.ring({ x: d.x, z: d.z, r0: 1, r1: 16, dur: 1, cols: C });
      fx.burst('coins', d.x, 2, d.z, { n: 40, scale: 1.6 }); fx.burst('goo', d.x, 1.5, d.z, { n: 40, scale: 2 }); this.themed(d.x, d.z, 2.5);
      g.flash(C[0], 0.9); g.stage.post.fx.impact = 1; setTimeout(() => { g.stage.post.fx.impact = 0; }, 70);
      g.sfx('ultboom', d.x, d.z, 1.4); g.sfx('win', d.x, d.z, 0.8); g.shake(1.4, d.x, d.z, false);
      // the armour flies off
      for (const m of this.parts) { const wp = new THREE.Vector3(); m.getWorldPosition(wp); fx.burst('debris', wp.x, wp.y, wp.z, { n: 3, scale: 1.4 }); }
      this.body.visible = false;
    });
  }
  dispose() { const A = this.g.stage.anchors, i = A.indexOf(this.lightA); if (i >= 0) A.splice(i, 1); this.grp.removeFromParent(); this.shMesh.geometry.dispose(); this.shMat.dispose(); if (this.g.stage.cineCam === this.cc) this.g.stage.cineCam = null; }
}
