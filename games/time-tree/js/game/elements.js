// What the elements do to a creature after a hit. Every element has its own rule (the words the player reads are in
// arms.js): fire burns on, ice chills and freezes and shatters, lightning leaps, air throws and lets fall, water soaks,
// earth cracks the guard, light marks and bursts, sound has a beat, time strikes twice, dark drinks and grows, and
// nature grows flowers that heal. Bosses are never frozen or thrown: they turn brittle or take a little more instead.
import { THREE, clamp, rand, glowMat, TAU } from '../core/engine.js';
import { ELEMENTS } from './arms.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V();
export const BEAT = 0.6;                       // seconds between two beats of a weapon of sound
const isBoss = (e) => e.kind === 'boss';
const elite = (e) => !!(e.K && e.K.elite);

export class Elements {
  constructor(combat) { this.C = combat; this.g = combat.g; this.on = new Set(); this.echoes = []; this.n = 0; this.grow = 0; this.growT = 0; this.beatT = 0; this.zones = []; this.sunMat = glowMat('#ffd860', { k: 2.4 }); }
  get sfx() { return this.C.sfx; }
  st(e) { if (!e.el) e.el = { burn: 0, burnTick: 0, burnD: 0, chill: 0, chillT: 0, frozen: 0, wait: 0, soak: 0, crack: 0, crackT: 0, dawn: 0, dawnT: 0, brittle: 0, air: false, airY: 0, suns: [], block: null, vy: 0, drip: 0 }; this.on.add(e); return e.el; }
  top(e) { return this.C.topOf(e); }
  // ---------- how fast time runs for a creature ----------
  timeK(e) {
    if (e.state === 'dying') return 1; const s = e.el; let k = 1;
    if (s) { if (s.frozen > 0) return 0; if (s.chill > 0) k = 0.6; }
    for (const z of this.zones) if (Math.hypot(e.pos.x - z.x, e.pos.z - z.z) < z.r) k = Math.min(k, z.k);
    return k;
  }
  // ---------- how much harder this blow lands because of what was done before ----------
  before(e, A, arm) {
    let k = this.weak(e) * (1 + this.grow * 0.03 * (arm.element === 'dark' ? 1 : 0));
    if (e.el && e.el.frozen > 0) k *= 1.6;
    if (arm.element === 'sound' && A && A.beat) k *= 1 + 0.5 * arm.elementK;
    return k;
  }
  // (soaked, cracked or brittle: everything hurts more)
  weak(e) { const s = e.el; let k = 1; if (s) { if (s.soak > 0) k *= 1.25; if (s.crack > 0) k *= 1 + s.crack / 4 * 0.34; if (s.brittle > 0) k *= 1.2; } return k; }
  // a frozen creature stands where it is (in the air it comes down with its ice)
  stand(e, dt) { if (e.flash > 0) e.flash -= dt; if (!e.fly) { const gy = this.g.era.groundAt(e.pos.x, e.pos.z); if (e.pos.y > gy + 0.02) { e.el.vy += 28 * dt; e.pos.y = Math.max(gy, e.pos.y - e.el.vy * dt); } else e.el.vy = 0; } e.vel.set(0, 0, 0); e.root.position.copy(e.pos); }
  // is this moment on the beat?
  onBeat() { const p = this.beatT % BEAT; return Math.min(p, BEAT - p) < 0.125; }
  // ---------- a blow has landed ----------
  // o: { dmg, dir, p (where), half (a small hit: counts half), el (the element, the weapon's own if left out), quiet }
  hit(e, o) {
    const C = this.C, g = this.g, arm = C.arm, el = o.el || arm.element, k = arm.elementK, base = arm.dmg, w = o.half ? 0.5 : 1, s = this.st(e), boss = isBoss(e), fx = g.fx, p = o.p;
    if (s.frozen > 0 && !o.quiet) this.shatter(e, s);
    switch (el) {
      case 'fire': s.burn = 3; s.burnD = Math.max(s.burnD, base * 0.32 * k); if (s.burnTick <= 0) s.burnTick = 0.75; fx.burst('ember', p.x, p.y, p.z, 6, 3, { up: 0.6, scale: 1.4 }); break;
      case 'ice': {
        s.chillT = 3.5; if (s.wait > 0) break; s.chill += w * (k > 1.2 ? 1.34 : 1); fx.burst('mist', p.x, p.y, p.z, 1, 0.5, { scale: 0.16, col: [0.8, 0.95, 1] });
        if (s.chill >= 4) { s.chill = 0; if (boss) { s.brittle = 4; s.wait = 5; this.word(e, 'BRITTLE', '#bfeaff'); this.sfx.ring(e.pos.x, e.pos.y, e.pos.z, { r: 5, color: '#9fe8ff', life: 0.5 }); g.bus.emit('freeze', { at: e.pos }); } else this.freeze(e, 1.6); } break;
      }
      case 'storm': if (!o.quiet) { this.n += w; if (this.n >= 3) { this.n = 0; this.chain(e, 2 + (k > 1.2 ? 1 : 0), base * 0.5 * k); } } break;
      case 'air': if (!boss && !elite(e)) { s.air = true; s.airY = e.pos.y; } fx.burst('mist', p.x, p.y, p.z, 1, 1.5, { scale: 0.14, up: 0.8 }); break;
      case 'water': s.soak = 5 * k; fx.burst('splash', p.x, p.y, p.z, 8, 4, { up: 0.6, scale: 1.3 }); break;
      case 'earth': s.crack = Math.min(4, s.crack + w * (k > 1.2 ? 1.5 : 1)); s.crackT = 4; fx.burst('dust', p.x, p.y, p.z, 3, 2, { up: 0.4, scale: 0.6 }); break;
      case 'light': if (!o.quiet) this.mark(e, w); break;
      case 'time': if (!o.quiet) this.echoes.push({ e, dmg: o.dmg * 0.35 * k, at: C.time + 0.6, dir: o.dir ? o.dir.clone() : new V(0, 0, 1) }); break;
      case 'dark': C.heal(1 + o.dmg * 0.02 * k, 'quiet'); fx.one('gloommote', p.x, p.y, p.z, (g.player.pos.x - p.x) * 1.6, (g.player.pos.y + 0.8 - p.y) * 1.6, (g.player.pos.z - p.z) * 1.6, { life: 0.6, scale: 2, col: [1.9, 0.7, 3] }); break;
      case 'nature': if (!o.quiet) { this.n += w; if (this.n >= 4) { this.n = 0; this.bloom(e.pos.x, e.pos.z, 3 * k); } } break;
    }
  }
  // ---------- ice ----------
  freeze(e, t) {
    const s = this.st(e); if (e.state === 'dying' || isBoss(e)) return; s.frozen = t * (elite(e) ? 0.5 : 1); s.wait = s.frozen + 3; s.chill = 0; s.vy = 0;
    if (e.state === 'windup' || e.state === 'attack') { e.state = 'chase'; e.st = 0; e.cool = 1; } this.C.release(e);
    if (!s.block) s.block = this.sfx.block(e.r, this.top(e)); this.g.fx.burst('mist', e.pos.x, e.pos.y + 0.8, e.pos.z, 3, 1, { scale: 0.3, col: [0.8, 0.95, 1] }); this.g.bus.emit('freeze', { at: e.pos });
  }
  shatter(e, s = this.st(e)) { s.frozen = 0; if (s.block) { s.block.removeFromParent(); s.block = null; } this.sfx.shatter(e.pos.x, e.pos.y + this.top(e) * 0.5, e.pos.z); this.word(e, 'SHATTER!', '#d8f6ff'); this.g.bus.emit('shatter', { at: e.pos }); }
  // ---------- lightning ----------
  chain(from, n, dmg) {
    const C = this.C, seen = new Set([from]); let cur = from, far = from.el && from.el.soak > 0 ? 11 : 5.5;
    for (let i = 0; i < n; i++) {
      let best = null, bd = far; for (const e of C.targets()) { if (seen.has(e)) continue; const d = e.pos.distanceTo(cur.pos) - e.r; if (d < bd) { bd = d; best = e; } }
      _a.set(cur.pos.x, cur.pos.y + this.top(cur) * 0.55, cur.pos.z);
      if (!best) { if (!i) { this.sfx.bolt(_b.copy(_a).setY(_a.y + 3.4).add(_c.set(rand(-1, 1), 0, rand(-1, 1))), _a, { color: '#ffe98a', width: 0.05, life: 0.14 }); C.dot(from, dmg * 0.6, 'storm'); this.g.bus.emit('zap', { at: from.pos }); } return; }
      this.sfx.bolt(_a, _b.set(best.pos.x, best.pos.y + this.top(best) * 0.55, best.pos.z), { color: '#ffe98a', width: 0.06 }); C.dot(best, dmg, 'storm'); this.g.fx.burst('spark', _b.x, _b.y, _b.z, 7, 5, { col: [3, 2.7, 1.2] }); this.g.bus.emit('zap', { at: best.pos }); seen.add(best); far = best.el && best.el.soak > 0 ? 11 : 5.5; cur = best;
    }
  }
  // ---------- light ----------
  mark(e, w = 1) {
    const s = this.st(e), C = this.C; s.dawn += w; s.dawnT = 6; if (s.dawn < 3) return; s.dawn = 0; const p = e.pos, y = p.y + this.top(e) * 0.5, k = C.arm.elementK, dmg = C.arm.dmg * 1.1 * k;
    this.sfx.flash(p.x, y, p.z, '#ffe08a', 4); this.sfx.ring(p.x, p.y, p.z, { r: 3.6, color: '#ffd860', life: 0.4 }); this.g.fx.burst('gold', p.x, y, p.z, 22, 6, { up: 0.5 }); this.g.bus.emit('dawnBurst', { at: p });
    for (const o of C.near(p.x, p.z, 3.3)) C.dot(o, o === e ? dmg : dmg * 0.8, 'light', 'big');
  }
  // ---------- nature ----------
  bloom(x, z, heal) {
    const g = this.g, y = g.era.groundAt(x, z), F = this.sfx.flowers([[x, z, 0.42, 0]]); setTimeout(() => F.fade(), 1100); g.fx.burst('leaf', x, y + 0.5, z, 5, 2.4, { up: 1 });
    const P = g.player.pos; for (let i = 0; i < 7; i++) g.fx.one('heal', x + rand(-0.3, 0.3), y + 0.6, z + rand(-0.3, 0.3), (P.x - x) * rand(1.1, 1.6), 1.6, (P.z - z) * rand(1.1, 1.6), { life: 0.8 }); if (Math.hypot(P.x - x, P.z - z) < 9) this.C.heal(heal); g.bus.emit('bloom', { at: { x, y, z } });
  }
  // ---------- the big last blow of a combo strikes the ground, and a little of the element shows (only to look at) ----------
  finish(x, y, z, yaw, big) {
    const g = this.g, fx = g.fx, S = this.sfx, el = this.C.arm.element, k = big ? 1.3 : 1, low = (a, b) => { const h = g.era.groundAt(a, b); return Math.abs(h - y) < 2 ? h : y; };
    const fan = (n, wide, r0, r1) => Array.from({ length: n }, (_, i) => { const a = yaw + ((i + 0.5) / n - 0.5) * wide + rand(-0.12, 0.12), d = rand(r0, r1) * k; return [x + Math.sin(a) * d, z + Math.cos(a) * d]; });
    const later = (T, f) => S.add({ life: T, end: f });   // (the fan is wide: straight ahead it would be hidden behind Sprig)
    switch (el) {
      case 'nature': { const F = S.flowers(fan(7, 4.2, 0.8, 1.6).map(([a, b], i) => [a, b, rand(0.34, 0.52), i * 0.025])); later(0.75, () => F.fade()); break; }
      case 'fire': fan(8, 4.4, 0.8, 1.5).forEach(([a, b], i) => S.flame(a, low(a, b), b, { s: rand(0.8, 1.2), life: rand(0.5, 0.75), wait: Math.abs(i - 3.5) * 0.03 })); break;
      case 'ice': S.iceField(fan(9, 4.4, 0.85, 1.5).map(([a, b], i) => [a, b, rand(0.5, 0.8) - Math.abs(i - 4) * 0.05, Math.abs(i - 4) * 0.026]), 0.95, (c) => fx.burst('spark', c.x, c.y + 0.3, c.z, 2, 3, { col: [1.6, 2.6, 3.2], up: 0.8 })); break;
      case 'storm': for (const [a, b] of fan(5, TAU, 1.5, 2.3)) S.bolt(_a.set(x, y + 0.25, z), _b.set(a, low(a, b) + 0.06, b), { color: '#ffe98a', width: 0.034, life: 0.2, forks: 1, amp: 0.13 }); break;
      case 'air': fx.ring('mist', x, y + 0.25, z, 0.4, 9, 6 * k, { vy: 1.4, scale: 0.16 }); S.ring(x, y, z, { r: 3 * k, color: '#d6fff4', life: 0.42 }); break;
      case 'water': fx.ring('splash', x, y + 0.12, z, 0.4, 22, 3.4 * k, { vy: 5, scale: 1.4 }); S.ring(x, y, z, { r: 2.6 * k, color: '#6ac8ff', life: 0.45 }); break;
      case 'earth': if (!big) S.crack(x, y, z, { r: 2.2, color: colorOf(el) }); fx.burst('dust', x, y + 0.2, z, 7, 4, { up: 1.2, scale: 0.7 }); break;
      case 'light': S.flash(x, y + 0.35, z, '#ffe9a0', 2.8); S.ring(x, y, z, { r: 2.7 * k, color: '#ffd860', life: 0.42 }); fx.burst('gold', x, y + 0.3, z, 14, 5, { up: 1 }); break;
      case 'sound': S.bars(x, y, z, 1.35 * k, 12, { h: 1.15 * k, life: 0.5, shift: Math.floor(rand(0, 6)) }); break;
      case 'time': { const D = S.circle('clock', 1.7 * k, '#8dffc8', { k: 1.7, nr: 5 }); D.at(x, y, z); later(0.4, () => D.fade()); break; }
      case 'dark': S.ring(x, y, z, { r: 2.6 * k, color: '#8a3ae0', life: 0.5 }); fx.ring('gloommote', x, y + 0.3, z, 1.9 * k, 16, -3, { vy: 1.6, col: [2, 0.8, 3.2] }); break;
      default: if (!big) S.crack(x, y, z, { r: 1.9, color: '#ffd8a0', k: 1.5 });
    }
  }
  word(e, text, color) { this.C.num(_a.set(e.pos.x, e.pos.y + this.top(e) + 0.6, e.pos.z), text, 'parry', color); }
  // a creature was beaten: the dark grows with it
  onKill() { if (this.C.arm.element !== 'dark') return; this.grow = Math.min(10, this.grow + 1); this.growT = 20; const P = this.g.player.pos; this.g.fx.ring('gloommote', P.x, P.y + 0.5, P.z, 1.4, 16, -2, { vy: 1.4, col: [2, 0.8, 3.2], life: 0.7 }); this.C.heal(3, 'quiet'); this.g.bus.emit('darkGrow', { n: this.grow }); }
  // ---------- every frame ----------
  update(dt, wdt) {
    const g = this.g, C = this.C, fx = g.fx;
    // the beat of a weapon of sound: a small ring of light at Sprig's feet
    const was = Math.floor(this.beatT / BEAT); this.beatT += dt; const P = g.player;
    if (Math.floor(this.beatT / BEAT) !== was && C.arm.element === 'sound' && P.weaponIn === 'hand' && P.inCombat && g.state === 'play') { this.sfx.ring(P.pos.x, P.pos.y, P.pos.z, { r: 1.5, r0: 0.5, color: '#ff8ad8', life: 0.34, k: 1.1, width: 0.12 }); g.bus.emit('beat'); }
    if (this.growT > 0) { this.growT -= dt; if (this.growT <= 0) this.grow = 0; }
    // echoes in time
    for (const q of this.echoes) if (C.time >= q.at) { q.done = true; if (!q.e.alive || q.e.state === 'dying') continue; const y = q.e.pos.y + this.top(q.e) * 0.5; this.sfx.slash(q.e.pos.x, y, q.e.pos.z, { color: '#8dffc8', size: 0.9 + q.e.r * 0.5 }); C.dot(q.e, q.dmg, 'time', '', q.dir); fx.burst('magic', q.e.pos.x, y, q.e.pos.z, 5, 3, { col: [1.4, 3, 2.2] }); g.bus.emit('echo', { at: q.e.pos }); }
    if (this.echoes.length) this.echoes = this.echoes.filter(q => !q.done);
    this.zones = this.zones.filter(z => !z.gone);
    for (const e of this.on) {
      const s = e.el, p = e.pos, top = this.top(e);
      if (!e.alive || e.state === 'dying') { if (s.block) { this.sfx.shatter(p.x, p.y + top * 0.5, p.z); s.block.removeFromParent(); s.block = null; } for (const m of s.suns) m.removeFromParent(); s.suns.length = 0; if (!e.alive) { this.on.delete(e); e.el = null; } continue; }
      let busy = s.wait > 0; s.wait = Math.max(0, s.wait - wdt);
      if (s.burn > 0) { busy = true; s.burn -= wdt; s.burnTick -= wdt; if (Math.random() < wdt * 9) { const a = rand(0, TAU), r = e.r * rand(0.2, 0.75); this.sfx.flame(Math.cos(a) * r, top * rand(0.25, 0.62), Math.sin(a) * r, { e, s: (0.45 + top * 0.26) * rand(0.75, 1.15), life: rand(0.4, 0.65) }); } if (Math.random() < wdt * 7) fx.one('ember', p.x + rand(-e.r, e.r) * 0.7, p.y + rand(0.1, top), p.z + rand(-e.r, e.r) * 0.7, 0, rand(1, 2.4), 0, { scale: rand(1.6, 3), life: 0.5 }); if (s.burnTick <= 0) { s.burnTick = 0.75; C.dot(e, s.burnD, 'fire'); } if (s.burn <= 0) s.burnD = 0; }
      if (s.chillT > 0) { busy = true; s.chillT -= wdt; if (Math.random() < wdt * 5) fx.one('mist', p.x, p.y + 0.3, p.z, 0, 0.1, 0, { scale: 0.13, life: 0.8, col: [0.8, 0.95, 1] }); if (s.chillT <= 0) s.chill = 0; }
      if (s.frozen > 0) {
        busy = true; s.frozen -= wdt; if (s.block) { s.block.position.set(p.x, p.y + top * 0.48, p.z); s.block.rotation.y = e.yaw; }
        // a flyer frozen in the air falls, and breaks on the ground
        if (e.fly) { const gy = g.era.groundAt(p.x, p.z), low = g.era.killY !== undefined && gy < g.era.killY; s.vy += 22 * wdt; p.y -= s.vy * wdt; if (!low && p.y <= gy + 0.2) { p.y = gy + 0.2; this.shatter(e, s); C.dot(e, C.arm.dmg * 1.2, 'ice', 'big'); g.cam.shake(0.12); } else if (low && s.vy > 26) s.frozen = 0; }
        if (s.frozen <= 0 && s.block) { s.block.removeFromParent(); s.block = null; fx.burst('splash', p.x, p.y + top * 0.5, p.z, 8, 3, { up: 0.4 }); }
      }
      if (s.brittle > 0) { busy = true; s.brittle -= wdt; if (Math.random() < wdt * 10) fx.one('spark', p.x + rand(-e.r, e.r), p.y + rand(0.3, top), p.z + rand(-e.r, e.r), 0, 0.5, 0, { col: [1.4, 2.4, 3] }); }
      if (s.soak > 0) { busy = true; s.soak -= wdt; if (Math.random() < wdt * 9) fx.one('splash', p.x + rand(-e.r, e.r) * 0.7, p.y + rand(0.4, top), p.z + rand(-e.r, e.r) * 0.7, 0, 0, 0, { col: [0.5, 0.8, 1] }); }
      if (s.crackT > 0) { busy = true; s.crackT -= wdt; if (Math.random() < wdt * s.crack * 2) fx.one('spark', p.x + rand(-e.r, e.r) * 0.8, p.y + rand(0.2, top), p.z + rand(-e.r, e.r) * 0.8, 0, 0.8, 0, { col: [3, 1.6, 0.5] }); if (s.crackT <= 0) s.crack = 0; }
      // the marks of dawn: one or two small suns going round over its head
      if (s.dawnT > 0) { busy = true; s.dawnT -= wdt; if (s.dawnT <= 0) s.dawn = 0; } const want = Math.min(2, Math.ceil(s.dawn)); while (s.suns.length < want) { const m = new THREE.Mesh(this.sfx.G.sun, this.sunMat); g.scene.add(m); s.suns.push(m); } while (s.suns.length > want) s.suns.pop().removeFromParent();
      s.suns.forEach((m, i) => { const a = C.time * 3 + i / Math.max(1, want) * TAU; m.position.set(p.x + Math.cos(a) * (0.35 + e.r * 0.3), p.y + top + 0.45, p.z + Math.sin(a) * (0.35 + e.r * 0.3)); m.rotation.y = a * 2; });
      // thrown by the wind: the harm comes with the landing
      if (s.air) { busy = true; s.airY = Math.max(s.airY, p.y); const gy = g.era.groundAt(p.x, p.z); if (e.fly) { if (s.airY - p.y > 0.6 || e.st > 1) s.air = false; } else if (p.y <= gy + 0.06 && (e.vel.y <= 0.01)) { const h = s.airY - p.y; s.air = false; if (h > 0.7) { C.dot(e, C.arm.dmg * 0.4 * C.arm.elementK * clamp(h / 2, 0.6, 2.2), 'air'); fx.ring('dust', p.x, p.y + 0.1, p.z, 0.3, 8, 3, { vy: 0.4 }); g.bus.emit('thud'); } } }
      if (!busy && s.crack <= 0 && s.dawn <= 0) this.on.delete(e);
    }
  }
  clear() { for (const e of this.on) if (e.el) { if (e.el.block) e.el.block.removeFromParent(); for (const m of e.el.suns) m.removeFromParent(); e.el = null; } this.on.clear(); this.echoes.length = 0; this.zones.length = 0; this.grow = 0; }
}
export const colorOf = (el) => (ELEMENTS[el] || ELEMENTS.none).color;
