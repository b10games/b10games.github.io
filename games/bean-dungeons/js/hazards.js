// The five later dungeons fight back. Each one has a trap that goes off during fights, and a trait its peas share:
//   Sunken Temple      tidal waves sweep the hall (find the gap or roll through)   · peas hide in bubble shields
//   Clockwork Foundry  floor vents blast steam                                      · machine peas explode when they break
//   Scorched Tomb      rows of spikes burst out of the floor                        · mummy peas burrow and pop up beside you
//   Storm Spire        lightning strikes around you (it hurts peas too)             · every fallen pea sends the others into a frenzy
//   Void Rift          rifts pull everything in, then burst                         · void peas split into two shades
// The leader's simulation decides everything (stepHazards and the trait hooks); every machine draws it (HazardFx).
import { THREE, clamp, lerp, rand, TAU, fxLayer, T, tint, merge } from './engine.js';
import { PF } from './fx.js';

export const HAZARD = { temple: 'wave', foundry: 'steam', tomb: 'spikes', spire: 'bolt', void: 'rift' };
export const TRAIT = { temple: 'bubble', foundry: 'volatile', tomb: 'burrow', spire: 'frenzy', void: 'split' };

// ======================= the leader's side =======================
const erad = (rm, dx, dz) => 1 / Math.sqrt((dx / rm.rx) ** 2 + (dz / rm.rz) ** 2);       // how far the room's edge is in a direction
// traps come faster in later rooms (and later Infinity waves); a boss fight keeps them a little calmer
const heat = S => S.phase === 'boss' || S.mode === 'final' ? 0.55 : S.mode === 'infinity' ? clamp(S.wave / 30, 0, 1) : S.mode === 'rush' ? clamp(0.25 + S.wave * 0.05, 0, 0.75) : clamp((S.room - 1) / 4, 0, 1);
const hdmg = (S, k) => Math.round(12 * S.S.dmg * (1 + 0.012 * Math.max(0, S.wave - 1)) * k);
function active(S) {
  if (S.phase === 'fight') return S.waveT === 0 && S.wave > 0;
  if (S.phase === 'boss') { const B = S.boss; return !!(B && B.e && !B.dead && B.st !== 'intro'); }
  return false;
}
// a round blast: players inside get hit (they can still roll through it), peas inside lose a share of their health
function blast(S, x, z, r, ph, pe, from) {
  for (const p of S.P.values()) if (p.alive && Math.hypot(p.x - x, p.z - z) < r) S.emit('phit', { pid: p.id, x, z, r: r + 0.6, ...ph });
  if (pe) for (const e of S.enemies) {
    if (e.st === 'dead' || e.boss) continue;
    const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz);
    if (d < r + e.r * 0.5) S.damage(e, { dmg: e.max * pe.k, elem: pe.elem, kb: pe.kb || 0, kx: dx / (d || 1), kz: dz / (d || 1), up: pe.up || 0, pid: from });
  }
}

export function stepHazards(S, dt) {
  const H = S.hz;
  for (let i = H.list.length - 1; i >= 0; i--) {
    const h = H.list[i]; h.t -= dt; h.age += dt;
    if (h.k === 'wave') waveTick(S, h); else if (h.k === 'rift') riftTick(S, h, dt);
    if (h.t <= 0) { H.list.splice(i, 1); fire(S, h); }
  }
  const rm = S.map.rooms[S.room];
  if (!S.hazard || !rm || !active(S)) { H.t = Math.max(H.t, 2.4); return; }
  if ((H.t -= dt) > 0) return;
  const ps = S.alivePlayers().filter(p => !p.hidden); if (!ps.length) { H.t = 1; return; }
  const R = S.R, lv = heat(S), P = ps[(R() * ps.length) | 0];
  const add = h => { h.age = 0; H.list.push(h); return h; };
  switch (S.hazard) {
    case 'wave': {        // a wall of water rolls across the whole hall; it has one gap
      H.t = 12.5 - 4 * lv + R() * 2;
      const a = R() * TAU, dx = Math.cos(a), dz = Math.sin(a), r = erad(rm, dx, dz), w = 2 * erad(rm, -dz, dx) + 3;
      const L = 2 * r + 1.5, x = rm.x - dx * (r + 0.75), z = rm.z - dz * (r + 0.75), spd = 8 + lv * 1.5, warn = 1.8, gw = 3.8 - lv * 0.6;
      const pl = (P.x - rm.x) * -dz + (P.z - rm.z) * dx, lim = Math.max(0, w / 2 - 3); let gap = 0;
      for (let i = 0; i < 10; i++) { gap = (R() * 2 - 1) * lim; if (Math.abs(gap - pl) > 4 && Math.abs(gap - pl) < 12) break; }
      add({ k: 'wave', t: warn + L / spd + 0.1, warn, x, z, dx, dz, w, L, spd, gap, gw, dmg: hdmg(S, 1.1), hit: new Set() });
      S.emit('hz', { k: 'wave', x, z, dx, dz, w, L, spd, warn, gap, gw });
      break;
    }
    case 'steam': {       // the grates nearest the party hiss, then blast
      H.t = 3.4 - 1.3 * lv + R() * 0.8;
      const V = (S.map.vents || []).filter(v => v.room === S.room); if (!V.length) break;
      const n = Math.min(V.length, 1 + Math.floor(lv * 2 + R() * 1.6)), used = new Set();
      for (let i = 0; i < n; i++) {
        const q = ps[(R() * ps.length) | 0]; let v = null;
        if (R() < 0.7) { let bd = 1e9; for (const c of V) { const d = Math.hypot(c.x - q.x, c.z - q.z); if (!used.has(c) && d < bd) { bd = d; v = c; } } }
        else v = V[(R() * V.length) | 0];
        if (!v || used.has(v)) continue; used.add(v);
        const dur = 1.05 + i * 0.25;
        add({ k: 'steam', t: dur, x: v.x, z: v.z, r: 1.75, dmg: hdmg(S, 1) });
        S.emit('tele', { shape: 'circle', x: v.x, z: v.z, r: 1.75, dur, col: '#ffa53a' });
        S.emit('hz', { k: 'hiss', x: v.x, z: v.z, dur });
      }
      break;
    }
    case 'spikes': {      // one row of spikes through someone (two crossing rows in later rooms)
      H.t = 6.5 - 2 * lv + R() * 1.5;
      const rows = lv > 0.45 && R() < 0.5 + lv * 0.4 ? 2 : 1, a0 = R() * Math.PI, L = 2 * Math.max(rm.rx, rm.rz) + 2;
      for (let i = 0; i < rows; i++) {
        const a = a0 + i * (Math.PI / 2 + (R() - 0.5) * 0.5), dx = Math.cos(a), dz = Math.sin(a), px = P.x + (R() - 0.5) * 3, pz = P.z + (R() - 0.5) * 3;
        const x = px - dx * L / 2, z = pz - dz * L / 2, dur = 1.25 + i * 0.3;
        add({ k: 'spikes', t: dur, x, z, dx, dz, L, w: 2, dmg: hdmg(S, 1.15) });
        S.emit('tele', { shape: 'rect', x, z, yaw: Math.atan2(dx, dz), w: 2, l: L, dur, col: '#ffcf6a' });
      }
      break;
    }
    case 'bolt': {        // lightning: one bolt close to someone, more around them in later rooms
      H.t = 2.6 - 1.0 * lv + R() * 0.7;
      const n = 1 + Math.floor(lv * 2.2 + R());
      for (let i = 0; i < n; i++) {
        const p = ps[(R() * ps.length) | 0], a = R() * TAU, d = i === 0 ? R() * 1.5 : 1.5 + R() * 3.5;
        let x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (S.map.sample(x, z) < 0.5) { x = p.x; z = p.z; }
        const dur = 1.0 + i * 0.18;
        add({ k: 'bolt', t: dur, x, z, r: 1.9, dmg: hdmg(S, 1.2) });
        S.emit('tele', { shape: 'circle', x, z, r: 1.9, dur, col: '#9ae8ff' });
      }
      break;
    }
    case 'rift': {        // a rift opens near someone, pulls players and peas in, then bursts
      H.t = 9 - 3 * lv + R() * 2;
      const a = R() * TAU, d = 3 + R() * 3; let x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
      if (S.map.sample(x, z) < 1) { x = lerp(P.x, rm.x, 0.5); z = lerp(P.z, rm.z, 0.5); }
      const dur = 3.2;
      add({ k: 'rift', t: dur, x, z, R: 7.5, r: 2.7, dmg: hdmg(S, 1.35) });
      S.emit('hz', { k: 'rift', x, z, dur, R: 7.5, r: 2.7 });
      S.emit('tele', { shape: 'circle', x, z, r: 2.7, dur, col: '#c78bff' });
      break;
    }
  }
}
function waveTick(S, h) {
  if (h.age < h.warn) return;
  const s = (h.age - h.warn) * h.spd, cx = h.x + h.dx * s, cz = h.z + h.dz * s;
  const inWall = (x, z, pad) => { const rx = x - cx, rz = z - cz, al = rx * h.dx + rz * h.dz, lat = -rx * h.dz + rz * h.dx; return Math.abs(al) < 0.9 + pad && Math.abs(lat) < h.w / 2 && Math.abs(lat - h.gap) > h.gw / 2; };
  for (const p of S.P.values()) {
    if (!p.alive || h.hit.has(p.id) || !inWall(p.x, p.z, 0)) continue;
    h.hit.add(p.id);
    S.emit('phit', { pid: p.id, dmg: h.dmg, x: p.x - h.dx * 1.2, z: p.z - h.dz * 1.2, r: 2, kind: 'wave', kb: 11, elem: 'water' });
  }
  for (const e of S.enemies) if (e.st !== 'dead' && !e.boss && inWall(e.x, e.z, 0.3)) { const k = e.K.heavy ? 4 : 9; e.kvx = h.dx * k; e.kvz = h.dz * k; }   // and carries peas along
}
function riftTick(S, h, dt) {
  for (const e of S.enemies) {
    if (e.st === 'dead' || e.boss) continue;
    const dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz);
    if (d < h.R && d > 0.3) { const k = (16 * (1 - d / h.R) + 3) * dt * (e.K.heavy ? 0.5 : 1); e.kvx += dx / d * k; e.kvz += dz / d * k; }
  }
}
function fire(S, h) {
  switch (h.k) {
    case 'steam': S.emit('hz', { k: 'steam', x: h.x, z: h.z }); blast(S, h.x, h.z, h.r, { dmg: h.dmg, kind: 'steam', kb: 6, elem: 'spark' }, { k: 0.2, elem: 'fire', kb: 4, up: 5 }); break;
    case 'bolt': S.emit('hz', { k: 'bolt', x: h.x, z: h.z }); blast(S, h.x, h.z, h.r, { dmg: h.dmg, kind: 'bolt', kb: 4, elem: 'shock' }, { k: 0.3, elem: 'shock', kb: 3 }); break;
    case 'rift': S.emit('hz', { k: 'riftboom', x: h.x, z: h.z, r: h.r }); blast(S, h.x, h.z, h.r, { dmg: h.dmg, kind: 'rift', kb: 9, elem: 'void' }, { k: 0.35, elem: 'void', kb: 8, up: 4 }); break;
    case 'boom': S.emit('hz', { k: 'boom', x: h.x, z: h.z, r: h.r }); blast(S, h.x, h.z, h.r, { dmg: h.dmg, kind: 'blast', kb: 8, elem: 'spark' }, { k: 0.35, elem: 'blast', kb: 6, up: 5 }, h.pid); break;
    case 'spikes': {
      S.emit('hz', { k: 'spikes', x: h.x, z: h.z, dx: h.dx, dz: h.dz, L: h.L, w: h.w });
      const inRow = (x, z, pad) => { const rx = x - h.x, rz = z - h.z, al = rx * h.dx + rz * h.dz, lat = -rx * h.dz + rz * h.dx; return al > -pad && al < h.L + pad && Math.abs(lat) < h.w / 2 + pad ? lat || 0.01 : 0; };
      for (const p of S.P.values()) { if (!p.alive) continue; const lat = inRow(p.x, p.z, 0.25); if (lat) { const s = Math.sign(lat); S.emit('phit', { pid: p.id, dmg: h.dmg, x: p.x + h.dz * s * 0.8, z: p.z - h.dx * s * 0.8, r: 1.6, kind: 'spike', kb: 6 }); } }
      for (const e of S.enemies) { if (e.st === 'dead' || e.boss) continue; const lat = inRow(e.x, e.z, e.r * 0.4); if (lat) { const s = Math.sign(lat); S.damage(e, { dmg: e.max * 0.25, elem: 'bleed', kb: 3, kx: -h.dz * s, kz: h.dx * s, up: 6 }); } }
      break;
    }
  }
}

// ---------- pea traits ----------
export function traitSpawn(S, e, q) {
  const R = S.R, lv = heat(S), k = S.trait;
  if (q.shade) { e.shade = true; e.max = Math.max(8, Math.round(e.max * 0.35)); e.dmg *= 0.6; e.scale *= 0.72; e.r *= 0.8; e.spd *= 1.12; e.spawn = 0.45; e.quick = true; return; }
  if (e.boss || q.minion || q.cursed) return;
  if (k === 'bubble' && (e.elite || R() < 0.28 + 0.12 * lv)) e.bub = Math.round(e.max * (e.elite ? 0.5 : 0.4));
  else if (k === 'volatile' && (e.elite || R() < 0.4 + 0.15 * lv)) e.vol = true;
  else if (k === 'burrow' && (e.kind === 'walker' || e.kind === 'runner' || e.kind === 'biter') && R() < 0.35 + 0.12 * lv) { e.burrower = true; e.digCd = 1 + R() * 1.5; }
}
export function traitKill(S, e, h) {
  if (!S.trait || e.boss) return;
  const x = e.x + e.kvx * 0.2, z = e.z + e.kvz * 0.2;
  if (e.vol) {          // a machine pea: its core ticks for a moment, then blows (it hurts other peas too)
    const r = 2.1, t = 0.85;
    S.hz.list.push({ k: 'boom', t, age: 0, x, z, r, dmg: Math.round(hdmg(S, 0.9) * (e.elite ? 1.3 : 1)), pid: h.pid });
    S.emit('tele', { shape: 'circle', x, z, r, dur: t, col: '#ff8a2a' }); S.emit('hz', { k: 'fuse', x, z, dur: t });
  }
  if (S.trait === 'frenzy' && !e.minion) {
    let n = 0; for (const o of S.enemies) if (o !== e && o.st !== 'dead' && !o.boss && Math.hypot(o.x - e.x, o.z - e.z) < 7) { o.frenzyT = 4; n++; }
    if (n) S.emit('hz', { k: 'frenzy', x: e.x, z: e.z });
  }
  if (S.trait === 'split' && !e.shade && !e.minion && !e.cursed && (e.elite || S.R() < 0.38 + 0.15 * heat(S))) {
    const kind = e.kind === 'brute' ? 'walker' : e.kind, a = S.R() * TAU;
    for (const s of [1, -1]) S.queue.push({ kind, elite: false, x: x + Math.cos(a) * 0.7 * s, z: z + Math.sin(a) * 0.7 * s, t: 0.3, shade: true });
    S.emit('hz', { k: 'split', x, z });
  }
}
// a bubble soaks up hits until it pops
export function bubbleAbsorb(S, e, d) {
  const a = Math.min(e.bub, d); e.bub -= a;
  if (e.bub <= 0) { e.bub = 0; S.emit('hz', { k: 'pop', x: e.x, z: e.z }); }
  else if (S.t - (e.bubT || 0) > 0.25) { e.bubT = S.t; S.emit('hz', { k: 'bub', x: e.x, z: e.z }); }
  return d - a;
}
// a burrower far from its target digs down, races under the sand and bursts out right beside you
export function maybeDig(S, e, d, dt) {
  e.digCd -= dt;
  if (e.digCd > 0 || d < 6.5) return false;
  e.dig = 1; e.digT = 0; e.st = 'rise'; e.atk = 0; e.walk = 0; S.emit('hz', { k: 'dig', x: e.x, z: e.z });
  return true;
}
export function digStep(S, e, dt, map) {
  e.digT += dt;
  if (e.dig === 1) { e.spawn = Math.max(0, e.spawn - dt / 0.35); if (e.spawn <= 0) e.dig = 2; return; }
  let p = e.tgt !== null ? S.P.get(e.tgt) : null; if (!p || !p.alive) p = S.pickTarget(e);
  if (!p) return;
  const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
  if (d < 1.9 || e.digT > 6) {
    e.dig = 0; e.quick = true; e.digCd = 4.5 + S.R() * 2; e.cd = 0.25; e.rot = Math.atan2(dx, dz);
    S.emit('hz', { k: 'emerge', x: e.x, z: e.z }); return;
  }
  const v = e.spd * 1.9; e.x += dx / d * v * dt; e.z += dz / d * v * dt; e.rot = Math.atan2(dx, dz); map.collide(e, e.r * 0.85);
}

// ======================= every machine: drawing it =======================
const WAVE_VS = `varying vec2 vUv; uniform float uT; uniform float uH;
void main(){ vUv = uv; vec3 p = position; float y = uv.y;
  p.y = y * uH * (1. + 0.1 * sin(uv.x * 37. + uT * 6.) * y); p.z += y * y * uH * 0.45;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const WAVE_FS = `varying vec2 vUv; uniform float uT; uniform float uA;
void main(){ float y = vUv.y; vec3 c = mix(vec3(0.03, 0.36, 0.5), vec3(0.2, 0.8, 0.88), smoothstep(0., 0.75, y));
  c = mix(c, vec3(0.93, 1., 1.), smoothstep(0.8, 0.95, y + 0.06 * sin(vUv.x * 61. + uT * 8.)));
  c += smoothstep(0.93, 1., sin(vUv.x * 93. + y * 9. - uT * 10.)) * 0.22;
  float edge = smoothstep(0., 0.03, vUv.x) * smoothstep(1., 0.97, vUv.x);
  gl_FragColor = vec4(c, (0.5 + 0.4 * y) * uA * edge); }`;
const RIFT_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const RIFT_FS = `varying vec2 vUv; uniform float uT; uniform float uA; uniform float uK; uniform vec3 uA1; uniform vec3 uA2; uniform vec3 uRim; uniform vec3 uCore;
void main(){ vec2 p = vUv * 2. - 1.; float r = length(p); if (r > 1.) discard;
  float a = atan(p.y, p.x), arms = sin(a * 3. + 7. / (r + 0.2) - uT * 6.) * 0.5 + 0.5;
  float body = arms * smoothstep(1., 0.25, r) * smoothstep(0.05, 0.3, r), core = smoothstep(0.3 * uK + 0.05, 0., r), rim = smoothstep(0.06, 0., abs(r - 0.33 * uK));
  vec3 c = mix(uA1, uA2, arms) + uRim * rim * 0.6;
  gl_FragColor = vec4(mix(c, uCore, core), clamp(body * 0.6 + core * 0.95 + rim * 0.7, 0., 1.) * uA); }`;
const HINT = {
  wave: 'A tidal wave is coming! Find the gap in it, or roll through.', steam: 'Steam vents! Step off the glowing grates.', spikes: 'Spike traps! Get out of the glowing rows.',
  bolt: 'Lightning! It hurts peas too, so lure them in.', rift: 'A void rift! Run before it bursts. It pulls peas in too.',
  bub: 'Bubble shields soak up hits. Pop them first!', fuse: 'Machine peas explode when they break. Step back!', emerge: 'Mummy peas burrow under the sand and pop up beside you!',
  frenzy: 'Every fallen pea sends the others nearby into a frenzy!', split: 'Void peas split into two shades when they break!'
};

export class HazardFx {
  constructor(g) { this.g = g; this.waves = []; this.rifts = []; this.solid = []; this.hinted = new Set(); this.t = 0; }
  hint(k) { if (this.hinted.has(k) || !HINT[k]) return; this.hinted.add(k); this.g.ui.toast(HINT[k]); }
  near(x, z, r) { const L = this.g.local; return Math.hypot(L.x - x, L.z - z) < r; }
  on(d) {
    const g = this.g, fx = g.fx;
    switch (d.k) {
      case 'wave': this.addWave(d); g.sfx('surge', d.x + d.dx * d.L / 2, d.z + d.dz * d.L / 2, 0.9); this.hint('wave'); break;
      case 'hiss': for (let i = 0; i < 3; i++) fx.spawn({ x: d.x + rand(-0.5, 0.5), y: 0.2, z: d.z + rand(-0.5, 0.5), vx: rand(-0.2, 0.2), vy: rand(0.8, 1.6), vz: rand(-0.2, 0.2), life: rand(0.8, 1.2), s0: 0.3, s1: 1, col: '#f0ece4', a: 0.35, f: PF.smoke, add: false, drag: 0.5 }); g.sfx('hiss', d.x, d.z, 0.35); this.hint('steam'); break;
      case 'steam':
        for (let i = 0; i < 26; i++) fx.spawn({ x: d.x + rand(-0.6, 0.6), y: rand(0.1, 0.6), z: d.z + rand(-0.6, 0.6), vx: rand(-0.7, 0.7), vy: rand(5, 9.5), vz: rand(-0.7, 0.7), life: rand(0.7, 1.2), s0: rand(0.4, 0.7), s1: rand(1.6, 2.4), col: i % 3 ? '#f4f0e8' : '#ffd8a8', a: 0.5, f: PF.smoke, add: false, drag: 1.6, vr: rand(-2, 2) });
        fx.burst('sparks', d.x, 0.3, d.z, { n: 8, cols: ['#fff0c0', '#ffa53a'] }); fx.ring({ x: d.x, z: d.z, r0: 0.4, r1: 2.1, dur: 0.3, cols: ['#ffffff', '#ffd8a8', '#a86a3a'] });
        g.sfx('hiss', d.x, d.z, 0.9); g.sfx('whoosh', d.x, d.z, 0.5); if (this.near(d.x, d.z, 6)) g.shake(0.25, d.x, d.z);
        break;
      case 'spikes': this.addSpikes(d); this.hint('spikes'); break;
      case 'bolt': {
        fx.bolt({ x: d.x + rand(-1.5, 1.5), y: 24, z: d.z + rand(-1.5, 1.5) }, { x: d.x, y: 0.1, z: d.z }, { w: 1.1, dur: 0.38, cols: ['#ffffff', '#cfe8ff', '#5ae8ff'] });
        fx.burst('shock', d.x, 0.4, d.z, { n: 14 }); fx.burst('sparks', d.x, 0.2, d.z, { n: 12, cols: ['#ffffff', '#9ae8ff'] });
        fx.ring({ x: d.x, z: d.z, r0: 0.3, r1: 2.5, dur: 0.35, cols: ['#ffffff', '#9ae8ff', '#2a5aff'] }); fx.decal({ x: d.x, z: d.z, r: 1.4, dur: 1.4, col: '#1a2a4a' });
        fx.light({ x: d.x, y: 2.5, z: d.z, col: '#bfe8ff', i: 7, d: 14, dur: 0.3 });
        g.sfx('thunder', d.x, d.z, 0.8); if (this.near(d.x, d.z, 7)) { g.shake(0.45, d.x, d.z); g.flash('#dff4ff', 0.12); }
        this.hint('bolt'); break;
      }
      case 'rift': this.addRift(d); g.sfx('vortex', d.x, d.z, 0.8); this.hint('rift'); break;
      case 'riftboom':
        fx.burst('explosion', d.x, 0.3, d.z, { cols: ['#ffffff', '#ff6fe0', '#6a1ab4'], scale: 1.1 }); fx.burst('souls', d.x, 0.4, d.z, { n: 5 });
        fx.ring({ x: d.x, z: d.z, r0: 0.5, r1: d.r + 1.2, dur: 0.4, cols: ['#ffffff', '#ff6fe0', '#4a0a8a'] }); fx.light({ x: d.x, y: 1.5, z: d.z, col: '#d07aff', i: 6, d: 12, dur: 0.35 });
        g.sfx('void', d.x, d.z, 1); g.sfx('explode', d.x, d.z, 0.5); if (this.near(d.x, d.z, 8)) g.shake(0.5, d.x, d.z);
        break;
      case 'fuse': fx.burst('sparks', d.x, 0.5, d.z, { n: 10, cols: ['#fff0c0', '#ff8a2a'] }); fx.light({ x: d.x, y: 1, z: d.z, col: '#ff8a2a', i: 3, d: 6, dur: d.dur }); g.sfx('charge', d.x, d.z, 0.35); this.hint('fuse'); break;
      case 'boom':
        fx.burst('explosion', d.x, 0.3, d.z, { cols: ['#fff6d0', '#ffa53a', '#ff4a10'], scale: 1.05 }); fx.burst('debris', d.x, 0.2, d.z, { n: 6, col: '#5a524a' });
        fx.ring({ x: d.x, z: d.z, r0: 0.4, r1: d.r + 0.8, dur: 0.32, cols: ['#ffffff', '#ffb43a', '#a83a0a'] }); fx.light({ x: d.x, y: 1.2, z: d.z, col: '#ffa040', i: 7, d: 10, dur: 0.3 });
        g.sfx('explode', d.x, d.z, 0.75); if (this.near(d.x, d.z, 7)) g.shake(0.4, d.x, d.z);
        break;
      case 'bub': fx.ring({ x: d.x, z: d.z, y: 0.9, r0: 0.7, r1: 1.25, dur: 0.22, cols: ['#ffffff', '#bff8ff', '#2ab4c8'] }); this.hint('bub'); break;
      case 'pop':
        for (let i = 0; i < 12; i++) { const a = rand(0, TAU), v = rand(1.5, 4); fx.spawn({ x: d.x, y: rand(0.4, 1.4), z: d.z, vx: Math.cos(a) * v, vy: rand(0.5, 2.5), vz: Math.sin(a) * v, life: rand(0.4, 0.8), s0: rand(0.1, 0.22), s1: 0.05, col: '#dffcff', f: PF.bubble, drag: 2.5 }); }
        fx.ring({ x: d.x, z: d.z, y: 0.9, r0: 0.9, r1: 1.8, dur: 0.25, cols: ['#ffffff', '#bff8ff', '#2ab4c8'] }); g.sfx('poof', d.x, d.z, 0.5); g.sfx('shatter', d.x, d.z, 0.25);
        break;
      case 'dig': fx.burst('dust', d.x, 0, d.z, { n: 6, col: '#c8a06a' }); fx.burst('debris', d.x, 0, d.z, { n: 3, col: '#8a6a40' }); g.sfx('land', d.x, d.z, 0.5); break;
      case 'emerge': fx.burst('dust', d.x, 0, d.z, { n: 10, col: '#d8b07a', scale: 1.2 }); fx.burst('debris', d.x, 0, d.z, { n: 7, col: '#8a6a40' }); fx.ring({ x: d.x, z: d.z, r0: 0.3, r1: 1.6, dur: 0.3, cols: ['#fff0c0', '#d8b07a', '#6a4a20'] }); g.sfx('thud', d.x, d.z, 0.8); this.hint('emerge'); break;
      case 'frenzy': fx.ring({ x: d.x, z: d.z, r0: 0.5, r1: 7, dur: 0.45, cols: ['#ffffff', '#9ae8ff', '#2a4aff'] }); fx.burst('shock', d.x, 0.6, d.z, { n: 6 }); g.sfx('zap', d.x, d.z, 0.45); this.hint('frenzy'); break;
      case 'split': fx.burst('magic', d.x, 0.5, d.z, { n: 14, cols: ['#ffffff', '#ff6fe0', '#6a1ab4'] }); fx.burst('souls', d.x, 0.4, d.z, { n: 2 }); g.sfx('void', d.x, d.z, 0.45); this.hint('split'); break;
    }
  }
  // ---- the tidal wave: a curling wall of water with one gap, rising at the edge of the hall, then rolling across ----
  addWave(d) {
    const grp = new THREE.Group(), U = { uT: { value: 0 }, uH: { value: 0.2 }, uA: { value: 1 } };
    const mat = new THREE.ShaderMaterial({ vertexShader: WAVE_VS, fragmentShader: WAVE_FS, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const segs = [[-d.w / 2, d.gap - d.gw / 2], [d.gap + d.gw / 2, d.w / 2]].filter(s => s[1] - s[0] > 0.3);
    for (const [a, b] of segs) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 1, Math.max(4, Math.round((b - a) * 2)), 4), mat); m.position.x = -(a + b) / 2; grp.add(m); }
    grp.rotation.y = Math.atan2(d.dx, d.dz); grp.position.set(d.x, 0, d.z); fxLayer(grp); this.g.stage.scene.add(grp);
    this.waves.push({ d, grp, mat, U, segs, t: 0 });
  }
  // ---- spikes: a row of sharp stakes bursting from the floor ----
  addSpikes(d) {
    const g = this.g, map = g.map, parts = [], px = -d.dz, pz = d.dx, n = Math.ceil(d.L / 0.5);
    for (let i = 0; i <= n; i++) for (const [o, sh] of [[-0.62, 0], [-0.21, 0.25], [0.21, 0], [0.62, 0.25]]) {
      const s = i * 0.5 + sh, x = d.x + d.dx * s + px * o, z = d.z + d.dz * s + pz * o;
      if (s > d.L || map.sample(x, z) < 0.25) continue;
      const h = 0.75 + Math.random() * 0.4, c = new THREE.ConeGeometry(0.13, h, 5, 1);
      c.translate(0, h / 2, 0); c.rotateX((Math.random() - 0.5) * 0.25); c.rotateZ((Math.random() - 0.5) * 0.25); c.translate(x, 0, z);
      parts.push(tint(c, Math.random() < 0.5 ? '#e0cca0' : '#c8a878'));
    }
    if (parts.length) {
      const mesh = new THREE.Mesh(merge(parts), T('#ffffff', { vc: true })); mesh.position.y = -1.1; mesh.castShadow = true; g.stage.scene.add(mesh);
      this.solid.push({ mesh, t: 0, dur: 1, upd: (k, t) => { mesh.position.y = t < 0.08 ? -1.1 + (t / 0.08) * 1.1 : t < 0.68 ? 0 : -1.1 * Math.min(1, (t - 0.68) / 0.3); } });
    }
    for (let s = 0; s < d.L; s += 1.6) { const x = d.x + d.dx * s, z = d.z + d.dz * s; if (map.sample(x, z) > 0.3) g.fx.burst('dust', x, 0, z, { n: 2, col: '#c8a06a' }); }
    const cx = d.x + d.dx * d.L / 2, cz = d.z + d.dz * d.L / 2; g.sfx('crack', cx, cz, 0.6); g.sfx('slam', cx, cz, 0.45);
    const L = g.local, rx = L.x - d.x, rz = L.z - d.z; if (Math.abs(-rx * d.dz + rz * d.dx) < 3) g.shake(0.3, L.x, L.z);
  }
  // ---- the void rift: a swirling hole in the floor ----
  addRift(d) {
    // a boss can open one too (a whirlpool, a black hole): its own colours, a smaller disc (vis) and a pull strength (k)
    const C = d.cols || {}, col = (c, r, g, b) => c ? new THREE.Color(c) : new THREE.Color().setRGB(r, g, b);
    const U = { uT: { value: 0 }, uA: { value: 0 }, uK: { value: 0 }, uA1: { value: col(C.a1, 0.25, 0.05, 0.5) }, uA2: { value: col(C.a2, 0.75, 0.25, 0.7) }, uRim: { value: col(C.rim, 0.8, 0.55, 0.9) }, uCore: { value: col(C.core, 0.01, 0, 0.03) } }, s = d.vis || d.R * 0.8;
    const mat = new THREE.ShaderMaterial({ vertexShader: RIFT_VS, fragmentShader: RIFT_FS, uniforms: U, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * s, 2 * s), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.set(d.x, 0.06, d.z); mesh.renderOrder = 2;
    fxLayer(mesh); this.g.stage.scene.add(mesh); const r = { d, mesh, U, t: 0 }; this.rifts.push(r); return r;
  }
  // how hard the open rifts pull a point (metres per second, toward their centres)
  pull(x, z) {
    let fx = 0, fz = 0;
    for (const r of this.rifts) { if (r.t > r.d.dur) continue; const dx = r.d.x - x, dz = r.d.z - z, d = Math.hypot(dx, dz); if (d < r.d.R && d > 0.25) { const k = (4 * (1 - d / r.d.R) + 0.9) * Math.min(1, r.t / 0.4) * (r.d.k || 1); fx += dx / d * k; fz += dz / d * k; } }
    return fx || fz ? [fx, fz] : null;
  }
  update(dt) {
    const g = this.g, fx = g.fx; this.t += dt;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const W = this.waves[i], d = W.d; W.t += dt; W.U.uT.value = this.t;
      const run = Math.max(0, W.t - d.warn), s = Math.min(d.L, run * d.spd), end = d.warn + d.L / d.spd;
      W.U.uH.value = 0.2 + 1.7 * clamp(W.t / d.warn, 0, 1) ** 0.7;
      W.U.uA.value = W.t < end ? 1 : Math.max(0, 1 - (W.t - end) / 0.35);
      W.grp.position.set(d.x + d.dx * s, 0, d.z + d.dz * s);
      if (W.t < end) for (const [a, b] of W.segs) for (let k = 0; k < 2; k++) {      // foam on the crest, spray at the foot
        const lat = rand(a, b), x = W.grp.position.x - d.dz * lat, z = W.grp.position.z + d.dx * lat, v = run > 0 ? d.spd : 0;
        if (g.map.sample(x, z) < -1) continue;
        fx.spawn({ x: x + d.dx * 0.6, y: W.U.uH.value * 0.95, z: z + d.dz * 0.6, vx: d.dx * v * 0.9 + rand(-0.5, 0.5), vy: rand(0.5, 2.5), vz: d.dz * v * 0.9 + rand(-0.5, 0.5), life: rand(0.35, 0.6), s0: rand(0.15, 0.3), s1: 0.05, col: '#effeff', f: k ? PF.bubble : PF.dot, add: false, drag: 1.5, g: 6 });
      }
      if (W.t > end + 0.4) { W.grp.removeFromParent(); W.grp.traverse(o => o.geometry && o.geometry.dispose()); W.mat.dispose(); this.waves.splice(i, 1); }
    }
    for (let i = this.rifts.length - 1; i >= 0; i--) {
      const r = this.rifts[i], d = r.d; r.t += dt; r.U.uT.value = this.t;
      const k = r.t < d.dur ? Math.min(1, r.t / 0.4) : Math.max(0, 1 - (r.t - d.dur) / 0.25);
      r.U.uA.value = k; r.U.uK.value = r.t < d.dur ? 0.6 + 0.4 * (r.t / d.dur) : 1; r.mesh.rotation.z = this.t * 0.6;
      if (r.t < d.dur && Math.random() < 0.9) {      // bits of floor and light pulled into the hole
        const a = rand(0, TAU), rr = rand(d.R * 0.45, d.R * 0.95), x = d.x + Math.cos(a) * rr, z = d.z + Math.sin(a) * rr, life = rand(0.6, 1);
        fx.spawn({ x, y: rand(0.1, 0.8), z, vx: (d.x - x) / life, vy: 0, vz: (d.z - z) / life, life, s0: rand(0.08, 0.16), s1: 0.02, col: d.cols ? d.cols.p[Math.random() < 0.5 ? 0 : 1] : Math.random() < 0.5 ? '#ff9ae8' : '#b46bff', f: PF.dot, fin: 0.05 });
      }
      if (r.t > d.dur + 0.3) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); r.mesh.material.dispose(); this.rifts.splice(i, 1); }
    }
    for (let i = this.solid.length - 1; i >= 0; i--) {
      const s = this.solid[i]; s.t += dt; s.upd(s.t / s.dur, s.t);
      if (s.t >= s.dur) { s.mesh.removeFromParent(); s.mesh.geometry.dispose(); this.solid.splice(i, 1); }
    }
    // sand churning above burrowing peas
    for (const e of g.enemies) if ((e.dig || (e.flags & 2048)) && Math.random() < 0.45) { fx.burst('dust', e.x, 0, e.z, { n: 1, col: '#c8a06a', scale: 0.8 }); if (Math.random() < 0.2) fx.burst('debris', e.x, 0, e.z, { n: 1, col: '#8a6a40', scale: 0.6 }); }
  }
  dispose() {
    for (const W of this.waves) { W.grp.removeFromParent(); W.mat.dispose(); }
    for (const r of this.rifts) { r.mesh.removeFromParent(); r.mesh.material.dispose(); }
    for (const s of this.solid) { s.mesh.removeFromParent(); s.mesh.geometry.dispose(); }
    this.waves.length = this.rifts.length = this.solid.length = 0;
  }
}
