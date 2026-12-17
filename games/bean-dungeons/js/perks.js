// The upgrade perks that act on their own: blades that circle you, meteors, lightning, a black hole, a spirit shield,
// an inferno aura, the golden Avatar form, coming back from the dead... (see upgrades.js for the cards).
// Your own machine runs them for your bean (Perks). Their damage goes through game.hit like every other hit, so the
// leader checks it. The party sees them too: the steady looks (blades, shield, aura, size, the Avatar glow) through a
// few bits in your network state (PerkLooks draws them on every bean), the one-off ones (a meteor, a bolt, a black hole)
// as a 'pfx' act that every machine plays with perkFx.
import { THREE, clamp, rand, TAU, fxLayer } from './engine.js';
import { ELEM_COLS } from './fx.js';

const C = ELEM_COLS, GOLD = ['#ffffff', '#ffd23f', '#ff9a1a'], SPIRIT = ['#ffffff', '#c9a8ff', '#6a3aff'], DARK = ['#f0dcff', '#9a4dff', '#1a0630'];
const ORB = [null, { n: 2, w: 3.2 }, { n: 3, w: 3.2 }, { n: 4, w: 4.3 }];   // orbiting blades per level: how many, how fast (rad/s)
const ORB_R = 2.0, AURA_R = 3.5;
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }

// ---------- your own perks ----------
export class Perks {
  constructor(g, p) {
    this.g = g; this.p = p; this.q = []; this.lim = {}; this.hitN = 0; this.kills = 0; this.swings = 0; this.used = 0;
    this.statC = 1.5; this.thunC = 1.5; this.holeC = 4; this.apocC = 3; this.auraC = 0.5; this.avatarT = 0; this.avatarC = 8;
    this.shieldOn = false; this.shieldC = 0; this.frenzyN = 0; this.frenzyT = 0; this.orbHit = new Map(); this.holes = [];
  }
  get m() { return this.p.mods; }
  get spdK() { return this.avatarT > 0 ? 1.3 : 1; }
  get atkK() { return this.frenzyT > 0 ? 1 + this.frenzyN * 0.05 : 1; }
  get size() { return this.m.giant ? 1.3 : 1; }
  // the looks the party sees: orbit level (2 bits), shield up, giant, inferno aura, Avatar
  bits() { const m = this.m; return (Math.min(3, m.orbit | 0)) | (this.shieldOn ? 4 : 0) | (m.giant ? 8 : 0) | (m.infAura ? 16 : 0) | (this.avatarT > 0 ? 32 : 0); }
  later(t, f) { this.q.push({ t, f }); }
  // play a one-off look here and on the party's machines
  send(k, d) { perkFx(this.g, k, d); this.g.netAct('pfx', { k, ...d }); }
  near(x, z, r, skip) { return this.g.armNear(x, z, r, skip); }
  // perk damage: k times a normal hit of your weapon
  deal(list, k, o = {}) {
    if (!list.length) return;
    const g = this.g, hits = g.armHits(list, g.armBase() * k, o.elem || 'normal', o.kb ?? 3, o.x ?? this.p.x, o.z ?? this.p.z);
    for (const h of hits) { if (o.stun) h.stun = o.stun; if (o.freeze) h.freeze = o.freeze; if (o.up) h.up = o.up; if (o.slow) h.slow = o.slow; }
    g.hit(g.me, hits, { cols: o.cols, elem: o.elem, heavy: o.heavy, perk: true });
  }
  // ----- every frame (not while frozen) -----
  update(dt) {
    const g = this.g, p = this.p, m = this.m;
    for (let i = this.q.length - 1; i >= 0; i--) { const a = this.q[i]; a.t -= dt; if (a.t <= 0) { this.q.splice(i, 1); try { a.f(); } catch (e) { console.error(e); } } }
    if (this.frenzyT > 0) { this.frenzyT -= dt; if (this.frenzyT <= 0) this.frenzyN = 0; }
    if (!p.alive) return;
    const fight = g.enemies.some(e => e.st !== 'dead');
    if (m.regenU && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * m.regenU * dt);
    // Spirit Shield comes back
    if (m.shieldT && !this.shieldOn) { this.shieldC -= dt; if (this.shieldC <= 0) { this.shieldOn = true; g.fx.burst('magic', p.x, 1, p.z, { n: 10, cols: GOLD }); g.sfx('chime', p.x, p.z, 0.35); } }
    // Avatar of War: 5 golden seconds every 20 (only while there are peas to fight)
    if (m.avatar) {
      if (this.avatarT > 0) { this.avatarT -= dt; p.inv = Math.max(p.inv, Math.min(0.15, this.avatarT)); }
      else if ((this.avatarC -= dt) <= 0 && fight) { this.avatarC = 20; this.avatarT = 5; this.send('avatar', { x: r2(p.x), z: r2(p.z) }); g.fx.num(p.x, 2.7, p.z, 'AVATAR!', 'undying'); }
    }
    if (m.orbit) this.orbit(dt);
    // Static Field: a spark at the nearest pea
    if (m.statT && (this.statC -= dt) <= 0) {
      const e = this.near(p.x, p.z, 7).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (e) { this.statC = m.statT; this.send('zap', { x0: r2(p.x), z0: r2(p.z), x: r2(e.x), z: r2(e.z) }); this.deal([e], 1.5, { elem: 'shock', kb: 2, x: e.x, z: e.z, cols: C.shock }); } else this.statC = 0.3;
    }
    // Thunder God: bolts from the sky on peas around you
    if (m.thunderN && (this.thunC -= dt) <= 0) {
      const L = this.near(p.x, p.z, 9);
      if (L.length) {
        this.thunC = 2.5;
        for (let i = 0; i < m.thunderN && L.length; i++) {
          const e = L.splice((Math.random() * L.length) | 0, 1)[0];
          this.later(i * 0.18, () => { if (e.st === 'dead') return; this.send('bolt', { x: r2(e.x), z: r2(e.z) }); this.deal(this.near(e.x, e.z, 1.6), 2, { elem: 'shock', kb: 3, stun: 0.8, x: e.x, z: e.z, cols: C.shock, heavy: true }); });
        }
      } else this.thunC = 0.3;
    }
    // Black Hole on the biggest crowd near you
    if (m.hole && (this.holeC -= dt) <= 0) {
      const L = this.near(p.x, p.z, 11); let best = null, bn = 0;
      for (const e of L) { const n = L.filter(o => Math.hypot(o.x - e.x, o.z - e.z) < 3.5).length; if (n > bn) { bn = n; best = e; } }
      if (best) { this.holeC = 8; const h = { x: best.x, z: best.z, t: 0, n: 0 }; this.holes.push(h); this.send('hole', { x: r2(h.x), z: r2(h.z) }); } else this.holeC = 0.5;
    }
    for (let i = this.holes.length - 1; i >= 0; i--) {
      const h = this.holes[i]; h.t += dt;
      if (h.t >= (h.n + 1) * 0.25 && h.t < 1.5) { h.n++; this.deal(this.near(h.x, h.z, 5.5), 0.25, { elem: 'void', kb: -7, x: h.x, z: h.z, cols: C.void }); }
      if (h.t >= 1.5) { this.holes.splice(i, 1); this.deal(this.near(h.x, h.z, 4), 4, { elem: 'void', kb: 9, up: 4, x: h.x, z: h.z, cols: DARK, heavy: true }); g.shake(0.5, h.x, h.z, true); }
    }
    // Inferno Aura
    if (m.infAura && (this.auraC -= dt) <= 0) { this.auraC = 0.5; const L = this.near(p.x, p.z, AURA_R * this.size); if (L.length) this.deal(L, 0.6, { elem: 'fire', kb: 1, cols: C.fire }); }
    // Apocalypse: four meteors on the peas around you
    if (m.apoc && (this.apocC -= dt) <= 0) {
      const L = this.near(p.x, p.z, 12);
      if (L.length) { this.apocC = 5; for (let i = 0; i < 4; i++) { const e = L[(Math.random() * L.length) | 0]; this.meteor(e.x + rand(-1.2, 1.2), e.z + rand(-1.2, 1.2), i * 0.16); } }
      else this.apocC = 0.5;
    }
  }
  // the blades: damage every pea a blade passes through (each pea once every 0.45 s)
  orbit(dt) {
    const o = ORB[Math.min(3, this.m.orbit)], p = this.p, t = this.g.time, R = ORB_R * this.size, now = t, hit = [];
    for (let i = 0; i < o.n; i++) {
      const a = t * o.w + i * TAU / o.n, bx = p.x + Math.cos(a) * R, bz = p.z + Math.sin(a) * R;
      for (const e of this.near(bx, bz, 0.75)) { if ((this.orbHit.get(e.id) || 0) > now || hit.includes(e)) continue; this.orbHit.set(e.id, now + 0.45); hit.push(e); }
    }
    if (hit.length) { this.deal(hit, this.m.orbit >= 3 ? 0.55 : 0.45, { elem: 'void', kb: 3, cols: SPIRIT }); this.g.sfx('slash', p.x, p.z, 0.25); }
    if (this.orbHit.size > 200) this.orbHit.clear();
  }
  meteor(x, z, delay = 0) {
    this.later(delay, () => this.send('met', { x: r2(x), z: r2(z) }));
    this.later(delay + 0.42, () => this.deal(this.near(x, z, 2.6), 3, { elem: 'fire', kb: 7, up: 4, x, z, cols: C.fire, heavy: true }));
  }
  // ----- your hits: bonus damage (before they are sent) -----
  mod(hits, o) {
    const m = this.m, cx = m.critX ? (1.8 + m.critX) / 1.8 : 1, k0 = (this.avatarT > 0 ? 2 : 1) * this.atkK;
    for (const h of hits) {
      if (h.rend || h.dot) continue;
      const e = h.e; let k = k0;
      if (h.crit) k *= cx;
      if (m.exec && (e.hpf ?? 1) < 0.3) k *= 1 + m.exec;
      if (m.slayer && (e.elite || e.boss)) k *= 1 + m.slayer;
      if (m.exe && !e.boss && (e.hpf ?? 1) < m.exe) h.exe = 1;
      if (m.stunCh && !o.perk && Math.random() < m.stunCh) { h.stun = Math.max(h.stun || 0, 1); this.g.fx.burst('sparks', e.x, 1.4, e.z, { n: 4, cols: GOLD }); }
      if (k !== 1) h.dmg *= k;
    }
  }
  // ----- your hits: effects they set off (not for perk or armor hits, so nothing loops) -----
  onHits(hits) {
    const m = this.m, g = this.g, now = g.time, L = hits.map(h => h.e).filter(e => e && e.st !== 'dead'); if (!L.length) return;
    if (m.meteorN && (this.hitN += hits.length) >= m.meteorN && now >= (this.lim.met || 0)) { this.hitN = 0; this.lim.met = now + 0.5; const e = L[0]; this.meteor(e.x, e.z); }
    if (m.storm && now >= (this.lim.storm || 0) && Math.random() < 0.25) {
      this.lim.storm = now + 0.2; const e = L[(Math.random() * L.length) | 0];
      this.send('bolt', { x: r2(e.x), z: r2(e.z) }); this.deal(this.near(e.x, e.z, 1.4), 2.5, { elem: 'shock', kb: 3, x: e.x, z: e.z, cols: C.shock, heavy: true });
    }
    if (m.chaos && now >= (this.lim.chaos || 0)) { this.lim.chaos = now + 0.15; this.chaos(L[0]); }
  }
  chaos(e) {
    const g = this.g, fx = g.fx, x = e.x, z = e.z, k = (Math.random() * 5) | 0;
    if (k === 0) { fx.burst('fire', x, 0.5, z, { n: 12, scale: 1.2 }); fx.ring({ x, z, r0: 0.3, r1: 2.2, dur: 0.35, cols: C.fire, flash: false }); this.deal(this.near(x, z, 2.2), 0.9, { elem: 'fire', kb: 4, x, z, cols: C.fire }); }
    else if (k === 1) { fx.burst('ice', x, 1, z, { n: 12 }); fx.spikes({ pts: [[x, z]], col: '#e8fbff', glow: '#8ae8ff', h: 1.3, r: 0.32, dur: 0.9, stagger: 0 }); this.deal([e], 0.6, { elem: 'ice', kb: 0, freeze: 1.4, x, z, cols: C.ice }); g.sfx('freeze', x, z, 0.4); }
    else if (k === 2) {
      const seen = new Set([e.id]), out = []; let from = e;
      for (let i = 0; i < 3; i++) { const nx = this.near(from.x, from.z, 6).find(o => !seen.has(o.id)); if (!nx) break; seen.add(nx.id); out.push(nx); fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: C.shock, w: 0.24, dur: 0.24 }); from = nx; }
      this.deal([e, ...out], 0.8, { elem: 'shock', kb: 1, x, z, cols: C.shock }); g.sfx('zap', x, z, 0.4);
    }
    else if (k === 3) { fx.burst('poison', x, 0.6, z, { n: 12, scale: 1.2 }); this.deal(this.near(x, z, 2), 0.7, { elem: 'poison', kb: 0, x, z, cols: C.poison }); }
    else { fx.burst('explosion', x, 0.3, z, { cols: C.blast, scale: 0.8 }); fx.ring({ x, z, r0: 0.3, r1: 2.6, dur: 0.35, cols: C.blast }); this.deal(this.near(x, z, 2.6), 1.1, { elem: 'blast', kb: 7, x, z, cols: C.blast }); g.sfx('explode', x, z, 0.35); }
  }
  // ----- a pea you hit died -----
  onKill(d) {
    const m = this.m, g = this.g, p = this.p, now = g.time;
    if (!p.alive) return;
    if (m.killCd) for (const s of ['E', 'R', 'T']) p.cd[s] = Math.max(0, p.cd[s] - m.killCd);
    if (m.killHeal) p.heal(m.killHeal);
    if (m.reset && Math.random() < m.reset && (p.cd.E > 0 || p.cd.R > 0 || p.cd.T > 0)) {
      p.cd.E = p.cd.R = p.cd.T = 0; g.fx.num(p.x, 2.6, p.z, 'RESET!', 'undying'); g.fx.ring({ x: p.x, z: p.z, r0: 0.4, r1: 2.4, dur: 0.4, cols: GOLD }); g.sfx('chime', p.x, p.z, 0.6);
    }
    if (m.frenzy) { this.frenzyN = Math.min(10, this.frenzyN + 1); this.frenzyT = 6; if (Math.random() < 0.5) g.fx.burst('bleed', p.x, 1.2, p.z, { n: 4 }); }
    if (m.dburst && now >= (this.lim.db || 0)) { this.lim.db = now + 0.12; this.send('boom', { x: r2(d.x), z: r2(d.z) }); this.deal(this.near(d.x, d.z, 2.6), m.dburst, { elem: 'blast', kb: 6, x: d.x, z: d.z, cols: C.poison }); }
    if (m.nova && ++this.kills % 10 === 0) {
      const x = p.x, z = p.z; this.send('nova', { x: r2(x), z: r2(z) }); g.fx.num(x, 2.8, z, 'SUPERNOVA!', 'undying');
      this.later(0.25, () => this.deal(this.near(x, z, 7), 8, { elem: 'blast', kb: 10, up: 5, x, z, cols: GOLD, heavy: true }));
    }
  }
  // ----- your dodge roll / your normal swing -----
  onRoll() {
    const m = this.m, p = this.p;
    if (m.ambush) p.critNext = true;
    if (m.rollCut) {
      const x0 = p.x, z0 = p.z;
      this.later(0.3, () => {
        const x1 = p.x, z1 = p.z; if (Math.hypot(x1 - x0, z1 - z0) < 0.5) return;
        this.send('cut', { x0: r2(x0), z0: r2(z0), x: r2(x1), z: r2(z1) });
        this.deal(this.g.enemies.filter(e => e.st !== 'dead' && segDist(e.x, e.z, x0, z0, x1, z1) < 1.1 + (e.r || 0.5) * 0.7), m.rollCut, { elem: 'bleed', kb: 4, x: x0, z: z0 });
      });
    }
  }
  onSwing(p) { const m = this.m; if (m.waves && ++this.swings % (m.waves >= 2 ? 2 : 3) === 0) p.basicSpecial(m.waves >= 2 ? 'up_wave2' : 'up_wave'); }
  // ----- a pea's attack reached you -----
  block() {
    if (!this.shieldOn) return false;
    const g = this.g, p = this.p; this.shieldOn = false; this.shieldC = this.m.shieldT; p.inv = Math.max(p.inv, 0.35);
    g.fx.num(p.x, 2.4, p.z, 'SHIELD', 'block'); g.fx.burst('magic', p.x, 1, p.z, { n: 16, cols: GOLD }); g.fx.ring({ x: p.x, z: p.z, r0: 0.5, r1: 2, dur: 0.3, cols: GOLD, flash: false }); g.sfx('clang', p.x, p.z, 0.8);
    return true;
  }
  hurtK() {
    const m = this.m, g = this.g, p = this.p, now = g.time;
    if (!m.frostArm) return 1;
    if (now >= (this.lim.frost || 0)) { this.lim.frost = now + 3; this.send('freeze', { x: r2(p.x), z: r2(p.z) }); this.deal(this.near(p.x, p.z, 4), 0.5, { elem: 'ice', kb: 5, freeze: 2, cols: C.ice }); }
    return 0.7;
  }
  hurt(d) {
    const m = this.m; if (!m.thorns || !d.id) return;
    const e = this.g.findE(d.id); if (!e || e.st === 'dead') return;
    this.g.fx.spikes({ pts: [[e.x, e.z]], col: '#2f6a2a', glow: '#8cff3a', h: 1.1, r: 0.26, dur: 0.6, stagger: 0 });
    this.deal([e], m.thorns, { elem: 'bleed', kb: 6, x: this.p.x, z: this.p.z });
  }
  // a knock-out blow: Phoenix Heart / Immortal bring you back
  cheatDeath() {
    const m = this.m, g = this.g, p = this.p; if ((m.lives | 0) <= this.used) return false;
    this.used++; p.hp = Math.round(p.maxHp * (m.immortal ? 1 : 0.6)); p.inv = Math.max(p.inv, 2);
    g.fx.num(p.x, 2.7, p.z, m.immortal ? 'IMMORTAL!' : m.phoenix ? 'PHOENIX!' : 'EXTRA LIFE!', 'undying'); g.flash(m.phoenix ? '#ff9a2a' : '#ffe98a', 0.35);
    this.send('rise', { x: r2(p.x), z: r2(p.z), f: m.phoenix ? 1 : 0 });
    if (m.phoenix) this.deal(this.near(p.x, p.z, 4.5), 5, { elem: 'fire', kb: 10, up: 5, cols: C.fire, heavy: true });
    return true;
  }
}
const r2 = v => Math.round(v * 100) / 100;
// run f after t seconds of game time (wall time if there are no looks)
const later = (g, t, f) => { if (g.looks) g.looks.q.push({ t, f }); else setTimeout(f, t * 1000); };

// ---------- one-off looks (on every machine) ----------
export function perkFx(g, k, d) {
  const fx = g.fx, x = +d.x || 0, z = +d.z || 0;
  switch (k) {
    case 'met': {     // a meteor falls from the sky
      const sx = x - 5, sz = z - 3, T = 0.42;
      const orb = fx.orb({ x: sx, y: 14, z: sz, r: 0.7, col: '#ff7a1a', rim: '#fff3c0', dur: T });
      let done = false;
      fx.addFx(new THREE.Group(), T, (e, t) => {
        orb.position.set(sx + (x - sx) * t, 14 * (1 - t) + 0.4, sz + (z - sz) * t);
        if (Math.random() < 0.9) fx.spawn({ x: orb.position.x, y: orb.position.y, z: orb.position.z, vx: rand(-1, 1), vy: rand(0, 2), vz: rand(-1, 1), life: rand(0.3, 0.5), s0: rand(0.4, 0.7), s1: 0.1, col: Math.random() < 0.5 ? '#ffd25a' : '#ff5a1a', f: 7 });
        if (t >= 1 && !done) { done = true; fx.burst('explosion', x, 0.3, z, { cols: C.fire, scale: 1.2 }); fx.ring({ x, z, r0: 0.4, r1: 2.8, dur: 0.45, cols: C.fire }); fx.burst('fire', x, 0.4, z, { n: 14, scale: 1.3 }); fx.burst('debris', x, 0, z, { n: 8 }); fx.light({ x, y: 1.5, z, col: '#ff8a2a', i: 7, d: 9, dur: 0.4 }); g.sfx('explode', x, z, 0.7); g.shake(0.3, x, z); }
      });
      g.sfx('whoosh', x, z, 0.5);
      break;
    }
    case 'bolt': fx.bolt({ x: x + rand(-1, 1), y: 13, z: z - 1.5 }, { x, y: 0.2, z }, { cols: C.shock, w: 0.55, dur: 0.3 }); fx.ring({ x, z, r0: 0.3, r1: 2, dur: 0.3, cols: C.shock }); fx.burst('shock', x, 0.8, z, { n: 10 }); fx.light({ x, y: 3, z, col: '#c8f0ff', i: 6, d: 8, dur: 0.25 }); g.sfx('thunder', x, z, 0.6); break;
    case 'zap': fx.bolt({ x: +d.x0 || 0, y: 1.1, z: +d.z0 || 0 }, { x, y: 1, z }, { cols: C.shock, w: 0.22, dur: 0.22 }); fx.burst('shock', x, 1, z, { n: 6 }); g.sfx('zap', x, z, 0.45); break;
    case 'cut': fx.streak({ x: +d.x0 || 0, y: 0.8, z: +d.z0 || 0 }, { x, y: 0.8, z }, { w: 1.4, cols: C.bleed, dur: 0.3, a: 2 }); g.sfx('slash', x, z, 0.6); break;
    case 'boom': fx.burst('explosion', x, 0.3, z, { cols: C.poison, scale: 0.8 }); fx.ring({ x, z, r0: 0.3, r1: 2.6, dur: 0.35, cols: C.poison, flash: false }); fx.burst('poison', x, 0.5, z, { n: 10 }); g.sfx('splat', x, z, 0.6); break;
    case 'freeze': fx.ring({ x, z, r0: 0.4, r1: 4, dur: 0.45, cols: C.ice }); fx.burst('ice', x, 0.8, z, { n: 18, scale: 1.3 }); { const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; pts.push([x + Math.cos(a) * 2.6, z + Math.sin(a) * 2.6]); } fx.spikes({ pts, col: '#e8fbff', glow: '#8ae8ff', h: 1.2, r: 0.3, dur: 1, stagger: 0.02 }); } g.sfx('freeze', x, z, 0.8); break;
    case 'nova': later(g, 0.25, () => { fx.ring({ x, z, r0: 0.5, r1: 7.5, dur: 0.6, cols: GOLD, a: 2 }); fx.ring({ x, z, r0: 0.5, r1: 5, dur: 0.5, cols: C.blast }); fx.dome({ x, y: 0, z, r0: 1, r1: 6.5, dur: 0.55, col: '#ffd23f', rim: '#ffffff', squash: 0.55 }); fx.burst('explosion', x, 0.4, z, { cols: GOLD, scale: 2 }); fx.light({ x, y: 2, z, col: '#ffd23f', i: 12, d: 18, dur: 0.6 }); g.sfx('nova', x, z, 1); g.shake(0.7, x, z); g.flash('#fff3c0', 0.3); }); fx.pillar({ x, z, r: 0.8, h: 9, dur: 0.4, col: '#ffd23f', rim: '#ffffff' }); g.sfx('charge', x, z, 0.6); break;
    case 'avatar': fx.pillar({ x, z, r: 1.1, h: 14, dur: 0.7, col: '#ffd23f', rim: '#ffffff' }); fx.ring({ x, z, r0: 0.4, r1: 3.5, dur: 0.5, cols: GOLD }); fx.burst('magic', x, 1, z, { n: 24, cols: GOLD, scale: 1.4 }); fx.light({ x, y: 2, z, col: '#ffd23f', i: 9, d: 12, dur: 0.6 }); g.sfx('evolve', x, z, 0.8); break;
    case 'rise': fx.pillar({ x, z, r: 1.2, h: 12, dur: 0.8, col: d.f ? '#ff8a2a' : '#ffe98a', rim: '#ffffff' }); fx.ring({ x, z, r0: 0.5, r1: 4.6, dur: 0.6, cols: d.f ? C.fire : GOLD }); fx.burst(d.f ? 'fire' : 'magic', x, 1, z, { n: 28, scale: 1.6, cols: d.f ? C.fire : GOLD }); fx.burst('explosion', x, 0.4, z, { cols: d.f ? C.fire : GOLD, scale: 1.6 }); fx.light({ x, y: 2, z, col: d.f ? '#ff8a2a' : '#ffe98a', i: 12, d: 14, dur: 0.8 }); g.sfx(d.f ? 'explode' : 'heal', x, z, 1); g.sfx('souls', x, z, 0.8); break;
    case 'hole': if (g.looks) g.looks.hole(x, z); g.sfx('vortex', x, z, 0.9); break;
  }
}

// ---------- the steady looks, on every bean that has them ----------
const BLADE_GEO = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.62); s.lineTo(0.1, -0.1); s.lineTo(0.05, 0.42); s.lineTo(0, 0.5); s.lineTo(-0.05, 0.42); s.lineTo(-0.1, -0.1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.translate(0, 0, -0.015); g.scale(1.45, 1.45, 1.45); return g; })();
const SPH_GEO = new THREE.SphereGeometry(1, 20, 14), TOR_GEO = new THREE.TorusGeometry(1, 0.025, 6, 40);
export class PerkLooks {
  constructor(g) { this.g = g; this.st = new Map(); this.holes = []; this.q = []; }
  state(who) { let s = this.st.get(who.id); if (!s) { s = { who, orbit: null, n: 0, shield: null, gold: 0, aura: 0 }; this.st.set(who.id, s); } return s; }
  // bits: see Perks.bits(); dt: game time step (0 while frozen)
  draw(who, bits, dt) {
    const g = this.g, b = who.bean; if (!b) return;
    const s = this.state(who), vis = b.root.visible && who.alive !== false && !(who.vanishT > 0), fx = g.fx, t = g.time;
    // orbiting blades
    const n = ORB[bits & 3] ? ORB[bits & 3].n : 0;
    if (n !== s.n) { if (s.orbit) { s.orbit.removeFromParent(); s.orbit = null; } s.n = n; if (n) { s.orbit = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: '#c9a8ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); for (let i = 0; i < n; i++) s.orbit.add(new THREE.Mesh(BLADE_GEO, mat)); fxLayer(s.orbit); g.stage.scene.add(s.orbit); } }
    if (s.orbit) {
      s.orbit.visible = vis; const o = ORB[bits & 3], R = ORB_R * (bits & 8 ? 1.3 : 1);
      s.orbit.children.forEach((m, i) => { const a = t * o.w + i * TAU / n, x = who.x + Math.cos(a) * R, z = who.z + Math.sin(a) * R; m.position.set(x, 0.95 + (who.y || 0), z); m.rotation.set(Math.PI / 2, 0, a); if (vis && dt > 0 && Math.random() < 0.5) fx.spawn({ x, y: 0.95, z, vx: 0, vy: rand(0.1, 0.5), vz: 0, life: 0.3, s0: 0.16, s1: 0.02, col: i % 2 ? '#c9a8ff' : '#ffffff', f: 2 }); });
    }
    // spirit shield bubble
    const sh = !!(bits & 4);
    if (sh && !s.shield) { const G0 = new THREE.Group(); G0.add(new THREE.Mesh(SPH_GEO, new THREE.MeshBasicMaterial({ color: '#ffd86a', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))); const r = new THREE.Mesh(TOR_GEO, new THREE.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); G0.add(r); G0.position.y = 0.85; G0.scale.setScalar(1.05); fxLayer(G0); b.root.add(G0); s.shield = G0; }
    if (!sh && s.shield) { s.shield.removeFromParent(); s.shield = null; }
    if (s.shield) { s.shield.visible = vis; const r = s.shield.children[1]; r.rotation.set(Math.PI / 2 + Math.sin(t * 1.3) * 0.6, t * 1.7, 0); s.shield.children[0].material.opacity = 0.11 + 0.04 * Math.sin(t * 4); }
    // Colossus: a bigger bean
    if (bits & 8) { if (!(g.cine && g.cine.bean === b)) b.root.scale.setScalar(1.3); s.big = true; } else if (s.big) { b.root.scale.setScalar(1); s.big = false; }
    if (!vis || dt <= 0) return;
    // Inferno Aura: embers in a ring around you
    if (bits & 16) {
      for (let i = 0; i < 2; i++) { if (Math.random() > fx.q) continue; const a = rand(0, TAU), r = rand(0.6, AURA_R) * (bits & 8 ? 1.3 : 1); fx.spawn({ x: who.x + Math.cos(a) * r, y: 0.15, z: who.z + Math.sin(a) * r, vx: 0, vy: rand(1, 2.6), vz: 0, life: rand(0.35, 0.6), s0: rand(0.16, 0.3), s1: 0.03, col: Math.random() < 0.5 ? '#ffd25a' : '#ff5a1a', f: 7 }); }
      if ((s.aura -= dt) <= 0) { s.aura = 0.9; fx.ring({ x: who.x, z: who.z, r0: AURA_R * 0.4, r1: AURA_R * (bits & 8 ? 1.3 : 1), dur: 0.8, cols: C.fire, a: 0.5, flash: false }); }
    }
    // Avatar of War: a golden glow
    if (bits & 32) {
      b.mat.emissive.setRGB(Math.max(b.flash, 0.62), Math.max(b.flash, 0.46), Math.max(b.flash, 0.1));
      if (Math.random() < 0.8) fx.spawn({ x: who.x + rand(-0.5, 0.5), y: rand(0.2, 1.6), z: who.z + rand(-0.5, 0.5), vx: 0, vy: rand(1, 2.2), vz: 0, life: rand(0.4, 0.7), s0: rand(0.14, 0.24), s1: 0.02, col: Math.random() < 0.5 ? '#ffd23f' : '#ffffff', f: 2 });
      if ((s.gold -= dt) <= 0) { s.gold = 0.12; fx.light({ x: who.x, y: 1.5, z: who.z, col: '#ffd23f', i: 3.5, d: 6, dur: 0.15 }); }
    }
  }
  // a black hole: grows, swallows light and peas for 1.5 s, then collapses
  hole(x, z) {
    const g = this.g, fx = g.fx, core = new THREE.Mesh(SPH_GEO, new THREE.MeshBasicMaterial({ color: '#05010c' }));
    core.position.set(x, 1.2, z); g.stage.scene.add(core); const H = { core, x, z, t: 0 }; this.holes.push(H);
    fx.ring({ x, z, r0: 6, r1: 0.5, dur: 1.5, cols: DARK, a: 1.2, flash: false });
  }
  update(dt) {
    const g = this.g, fx = g.fx;
    for (let i = this.q.length - 1; i >= 0; i--) { const a = this.q[i]; a.t -= dt; if (a.t <= 0) { this.q.splice(i, 1); try { a.f(); } catch (e) { console.error(e); } } }
    for (let i = this.holes.length - 1; i >= 0; i--) {
      const H = this.holes[i]; H.t += dt; const k = H.t / 1.5;
      H.core.scale.setScalar(0.2 + 0.9 * Math.min(1, H.t * 3) * (k < 1 ? 1 : 0));
      if (k < 1 && dt > 0) for (let j = 0; j < 3; j++) { const a = rand(0, TAU), r = rand(2.5, 5.5); fx.spawn({ x: H.x + Math.cos(a) * r, y: rand(0.3, 2.2), z: H.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.6, vy: 0, vz: -Math.sin(a) * r * 1.6, life: 0.55, s0: 0.2, s1: 0.04, col: Math.random() < 0.5 ? '#b46bff' : '#f0dcff', f: 2 }); }
      if (k >= 1) {
        this.holes.splice(i, 1); H.core.removeFromParent(); H.core.material.dispose();
        fx.dome({ x: H.x, y: 0, z: H.z, r0: 0.5, r1: 4.2, dur: 0.45, col: '#9a4dff', rim: '#ffffff', squash: 0.6 }); fx.ring({ x: H.x, z: H.z, r0: 0.5, r1: 4.5, dur: 0.45, cols: DARK, a: 2 });
        fx.burst('magic', H.x, 1, H.z, { n: 26, cols: DARK, scale: 1.6 }); fx.light({ x: H.x, y: 1.5, z: H.z, col: '#b46bff', i: 9, d: 12, dur: 0.45 }); g.sfx('nova', H.x, H.z, 0.8);
      }
    }
  }
  forget(id) { const s = this.st.get(id); if (!s) return; if (s.orbit) s.orbit.removeFromParent(); if (s.shield) s.shield.removeFromParent(); this.st.delete(id); }
  dispose() { for (const id of [...this.st.keys()]) this.forget(id); for (const H of this.holes) { H.core.removeFromParent(); H.core.material.dispose(); } this.holes.length = 0; }
}
