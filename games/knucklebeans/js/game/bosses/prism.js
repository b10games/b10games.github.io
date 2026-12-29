// MADAME PRISM of Glasspeak (SPEC 8): a crystal dancer on one point. Her light goes through the prisms on the ice: whoever hits a prism turns it round and sends the light back to her.
// Among her mirror copies only the real one has colour in her heart and throws a coloured light on the ice. At the end of every finale she wants applause: then she is open.
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { origin } from '../moves.js';
import { clamp, lerp, smooth, rng, RAD, TAU } from '../../core/util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, P = new V3(), S = new V3(), D = new Q4(), Y = new V3(0, 1, 0);
const PINK = '#ff74d8', CYAN = '#6ff2ff', VIOLET = '#a884ff', ICE = '#f1f7ff', LIGHT = [PINK, CYAN, VIOLET], GLASS = [ICE, '#c3ddf8', '#66bfff', '#8b78ff', '#ff9be2'], STONE = 'b_prismstone', AREA = 25;
const hostOf = a => a.run.foes.H, spot = (a, x, z) => new V3(x, a.ground(x, z), z), centre = b => b.run.world.regions[2].center, whole = a => !a.run_.cutShort, pick = L => L[Math.random() * L.length | 0];

// ---------- made here: a flying blade, the light under her feet ----------
function build(tris) {
  const pos = [], col = [], c = new THREE.Color(); for (const [p, q, r, k, m = 1] of tris) { c.set(k); for (const v of [p, q, r]) { pos.push(...v); col.push(c.r, c.g, c.b, m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); return g;
}
const geos = {};
/** one blade of her skirt, along +Y, lying flat */
function blade(a, k) {
  const C = [['#66bfff', ICE, CYAN], ['#8b78ff', '#66bfff', VIOLET], ['#474b9f', '#ff9be2', PINK]][k]; if (!geos[k]) { const o = [[0, -.75], [.2, -.2], [.34, .28], [.17, .62], [0, .95], [-.17, .62], [-.34, .28], [-.2, -.2]], t = []; for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const p = o[i], q = o[(i + 1) % 8], m = [0, .15, .11 * s], A = [p[0], p[1], 0], B = [q[0], q[1], 0]; t.push(s > 0 ? [A, B, m, i % 2 ? C[0] : C[1], .6] : [B, A, m, i % 2 ? C[1] : C[0], .6]); } t.push([[.04, -.5, .13], [0, .8, .1], [-.04, -.5, .13], C[2], .3], [[-.04, -.5, -.13], [0, .8, -.1], [.04, -.5, -.13], C[2], .3]); geos[k] = build(t); }
  const g = new THREE.Group(), m = new THREE.Mesh(geos[k], a.run.mat); m.rotation.y = Math.PI / 2; g.add(m); return g;
}
/** the coloured light that only the real dancer throws */
function glow(a) {
  if (!geos.glow) { const u = rng(4), t = [], n = 15; for (let i = 0; i < n; i++) { const p = (j, r) => { const w = j / n * TAU; return [Math.sin(w) * r, .05, Math.cos(w) * r]; }, r = 1.5 + 1.1 * u(), c = LIGHT[i % 3]; t.push([[0, .05, 0], p(i, 1), p(i + 1, 1), c, .4], [p(i, 1), p(i + .5, r), p(i + 1, 1), LIGHT[(i + 1) % 3], .4]); } geos.glow = build(t); }
  const m = new THREE.Mesh(geos.glow, a.run.mat); m.scale.setScalar(.01); return m;
}

// ---------- the skirts, the mask ----------
const LAYERS = [['a', 8, 0, 6, 1.5], ['b', 10, .5, -20, 1.85], ['c', 8, .5, -46, 2.05]]; let cut = null, rest = null;
/** all 26 blades: where they stand and around which axis they are lifted */
function makeBlades() {
  rest = n => { const o = assets.find('b_prism', n); o.updateWorldMatrix(true, false); return o.getWorldQuaternion(new Q4()); }; const h = rest('hips'), inv = h.clone().invert(); cut = { h, inv, sk: [1, 2, 3].map(i => rest('sk' + i).invert()), head: rest('head').invert(), mask: rest('mask'), list: [] };
  LAYERS.forEach(([k, n, o, el, len], l) => { for (let i = 0; i < n; i++) { const w = (i + o) / n * TAU; cut.list.push({ n: k + (i + 1), l, i, w, el, len, q: rest(k + (i + 1)), ax: new V3(-Math.cos(w), 0, Math.sin(w)) }); } });
}
function skirts(b, dt) {
  if (!cut) makeBlades(); const d = b.data, B = b.bones, s = d.skirt = d.skirt || { x: cut.list.map(() => 0), v: cut.list.map(() => 0), k: cut.list.map(() => 1), y: 0, vy: 0 }, hy = B.hips.getWorldPosition(P).y - b.y0, up = LAYERS.map((q, l) => { D.copy(cut.h).multiply(B['sk' + (l + 1)].quaternion).multiply(cut.sk[l]); return 2 * Math.atan2(D.x * Math.sign(D.w || 1), Math.abs(D.w)) / RAD; });
  dt = Math.min(dt, .05); s.vy = lerp(s.vy, dt ? (hy - s.y) / dt : 0, .5); s.y = hy; const lift = clamp(-s.vy * 5, -34, 40), T = d.time * 5;
  cut.list.forEach((q, i) => {
    const o = B[q.n], low = Math.asin(-clamp((hy - .12) / q.len, -1, 1)) / RAD - q.el + 3, to = Math.max(low, up[q.l] + lift * (.7 + .2 * q.l) + 2.6 * Math.sin(q.w * 2 + T - q.l)); s.v[i] += ((to - s.x[i]) * 150 - s.v[i] * (13 + q.i % 3 * 3)) * dt; s.x[i] = Math.max(low - 4, s.x[i] + s.v[i] * dt);
    o.quaternion.copy(cut.inv).multiply(D.setFromAxisAngle(q.ax, s.x[i] * RAD)).multiply(q.q); s.k[i] = d.bare?.[q.l] ? 0 : Math.min(1, s.k[i] + dt * 2.2); o.scale.setScalar(Math.max(.01, s.k[i]));
  });
  const m = d.mad || 0; d.turn = lerp(d.turn ?? 0, m, 1 - Math.exp(-14 * dt)); B.mask.quaternion.copy(cut.head).multiply(D.setFromAxisAngle(Y, d.turn * Math.PI)).multiply(cut.mask);
}

// ---------- tools ----------
function mark(a, shape, s, { lock = .25, ...o } = {}) { const h = a.warn(shape, s, o); (a.marks = a.marks || []).push({ h, shape, till: a.t + s - lock }); return h; }
function follow(a, dt, turns = [], rate = 6) {
  const f = a.f, t = a.t; if (a.host && f.target && !f.target.dead) for (const [p, q] of turns) if (t >= p && t < q) hostOf(a).face(f, f.target, rate, dt);
  for (const m of a.marks || []) if (t < m.till) { const q = origin(m.shape, f, 1, {}); m.h.move(P.set(q.x, a.ground(q.x, q.z), q.z), q.yaw); }
}
/** ribbons of light behind bones: list of [bone, base, tip, colour] in the space of the bone */
function ribbons(a, list) { for (const t of a.tr || []) t.stop(); a.tr = (list || []).map(([n, p, q, color]) => { const o = a.bones[n], u = new V3(), v = new V3(); return a.fx.trail({ base: () => o.localToWorld(u.set(0, p, 0)), tip: () => o.localToWorld(v.set(0, q, 0)), color, core: '#ffffff', life: .3 }); }); }
const HANDS = [['armL6', -.2, .8, PINK], ['armR6', -.2, .8, CYAN]], HEMS = [['b2', .5, 1.85, PINK], ['b5', .5, 1.85, CYAN], ['b9', .5, 1.85, VIOLET]];
const shatter = (a, at, n = 26, k = 1) => { a.sfx('mp_shatter', { at, vol: .8 }); a.fx.shards({ at, n, colors: GLASS, speed: 9 * k, up: 6 * k, size: .26 * k, life: 1.3, r: .8 }); a.fx.shards({ at, n: n >> 1, colors: LIGHT, speed: 6 * k, up: 7 * k, size: .13, life: 1.1, r: .6, glow: true }); };
const frost = (a, at, r) => { a.fx.ring({ at, r: r * 1.25, color: ICE, kind: 'dust', life: .5 }); a.fx.ring({ at, r, color: CYAN, kind: 'glow', life: .35 }); a.fx.crack({ at, r: r * 1.2, glow: CYAN, life: 2 }); };
function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && H.ready(b, q[0])).map(q => [q[0], q[1] * (d.last === q[0] ? .1 : 1), q[2]]); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = lerp(.35, .95, b.hp / b.max) + H.rand() * .4; return H.attack(b, q[0], typeof q[2] === 'function' ? q[2]() : q[2]); } return false;
}
const round = v => Math.round(v * 100) / 100;

// ---------- the prisms on the ice ----------
const PLACE = [[-9.5, 7], [10, -7.5], [9, 9], [-10.5, -7.5]];
function addStone(b, a, i) {
  const c = centre(b), at = spot(a, c.x + PLACE[i][0], c.z + PLACE[i][1]), g = assets.obj(STONE, 'prism_stone', a.run.mat), s = { i, at, g, yaw: Math.atan2(c.x - at.x, c.z - at.z), see: 0, up: 0, turned: 0, hp: 520 * a.run.bossHpK, t: 0 }; g.position.copy(at); g.castShadow = true; a.add(g);
  s.see = s.yaw; s.target = { id: 'stone' + i, pos: at, r: 1.15, h: 3, hit: info => a.send('stone', { i, d: Math.round(info.dmg) }) }; b.targets.push(s.target); b.data.stones[i] = s; a.sfx('ice_burst', { at, vol: .7 }); a.fx.spikes({ at, r: 1.4, h: 1.4, kind: 'ice', color: '#c3ddf8', glow: CYAN, life: .7 }); a.fx.ring({ at, r: 3, color: PINK, kind: 'glow', life: .5 });
}
function dropStone(b, a, s) { a.remove(s.g); b.targets.splice(b.targets.indexOf(s.target), 1); s.dead = 22; }
function stones(b, dt, a) {
  const d = b.data, n = b.st === 'spawn' ? 0 : [2, 3, 4][b.phase] ?? 4; d.stones = d.stones || []; for (let i = 0; i < n; i++) { const s = d.stones[i]; if (!s || s.dead && (s.dead -= dt) <= 0) addStone(b, a, i); }
  for (const s of d.stones) { if (!s || s.dead) continue; s.t += dt; s.up = Math.min(1, s.up + dt * 1.6); s.turned = Math.max(0, s.turned - dt); const me = Math.atan2(b.pos.x - s.at.x, b.pos.z - s.at.z), to = s.turned > 0 ? me : s.yaw, w = Math.atan2(Math.sin(to - s.see), Math.cos(to - s.see)); s.see += w * (1 - Math.exp(-11 * dt)); s.g.rotation.y = s.see; s.g.position.y = s.at.y - 3.3 * (1 - smooth(s.up)); if (s.turned > 0 && Math.random() < dt * 9) a.fx.shards({ at: P.copy(s.at).setY(s.at.y + 1.8).clone(), n: 1, color: PINK, speed: 2, up: 2, size: .1, life: .7, glow: true }); }
}
/** the light goes back to where it came from */
function dazzle(b, a, s) {
  const at = b.partPos(b.parts.heart, new V3()), from = s.at.clone(); from.y += 1.78; a.fx.beam({ from, to: at, w: .7, color: PINK, core: '#ffffff', life: .5 }); a.sfx('mp_beam', { at, pitch: 1.4 }); a.fx.boom({ at, r: 3, kind: 'light', color: PINK, color2: CYAN, life: .5 }); a.run.shakeAt(b.pos, .6, .4); shatter(a, at, 20, .8);
  if (a.host) { b.takeBoss({ dmg: Math.round(b.max * .045) }); if (!b.dead && !b.data.next?.length) hostOf(a).stun(b, 3); }
}

// ---------- the mirror copies ----------
function makeCopies(b, a, n) { const L = []; for (let i = 0; i < n; i++) { const rig = assets.rigged('b_prism', a.run.mat), g = new THREE.Group(); g.add(rig.root); g.visible = false; a.add(g); L.push({ i, g, B: rig.bones, pos: b.pos.clone(), yaw: b.yaw }); } return L; }
function dropCopy(b, a, c, loud = true) { if (!c || c.gone) return; c.gone = true; a.remove(c.g); if (c.target) { const k = b.targets.indexOf(c.target); if (k >= 0) b.targets.splice(k, 1); } if (loud) shatter(a, P.copy(c.pos).setY(c.pos.y + 3).clone(), 18); }
const alive = a => (a.copies || []).filter(c => !c.gone);

const LEAP = (dur, stick) => ({ clip: 'jete', dur, cd: stick ? 5 : 0, fade: .1, at: [
  [0, a => { const b = a.f, q = a.data.x === undefined ? { x: b.pos.x, z: b.pos.z + 9 } : a.data; a.to = spot(a, q.x, q.z); a.d = Math.hypot(q.x - b.pos.x, q.z - b.pos.z); a.w = a.d > .5 ? Math.atan2(q.x - b.pos.x, q.z - b.pos.z) : b.yaw; a.warn({ circle: 4.6 }, 1.17, { at: a.to }); a.sfx('boss_warn', { pitch: 1.3, vol: .7 }); }],
  [.62, a => { a.jump(a.d, 5, .55, a.w); ribbons(a, HANDS); a.sfx('mp_spin', { pitch: 1.3 }); frost(a, a.pt(), 1.8); }],
  [1.17, a => { a.hurt({ circle: 4.6 }, 24, { at: a.to, kb: 8, up: 7 }); ribbons(a); frost(a, a.to, 4.6); a.sfx('ice_burst', { at: a.to }); a.run.shakeAt(a.to, .55, .4); for (let i = 0; i < 6; i++) a.fx.spikes({ at: a.to, yaw: a.w + i / 6 * TAU, len: 4.8, h: 1.8, w: .42, n: 5, kind: 'ice', color: GLASS[i % 4], glow: LIGHT[i % 3], speed: 34, life: .9 }); a.fx.shards({ at: a.to, n: 18, colors: GLASS, speed: 8, up: 6, size: .24, life: 1.1 }); }]],
tick(a, t, dt) { if (a.host && t < .55) hostOf(a).face(a.f, a.to, 8, dt); }, end: a => ribbons(a) });

const MOVES = {
  // two cracks with the ribbon arms, then a turn with both
  ribbons: { clip: 'ribbons', dur: 3.3, cd: 2.5, at: [
    [0, a => { mark(a, { arc: 160, r: 6.4, ahead: .8 }, .82); a.sfx('boss_warn', { pitch: 1.4, vol: .5 }); }], [.66, a => { a.dash(2, .16); ribbons(a, HANDS); }], [.82, a => { lash(a, -80, 80, 14); mark(a, { arc: 160, r: 6.4, ahead: .8 }, .45, { lock: .15 }); }], [1.1, a => a.dash(2, .16)], [1.27, a => { lash(a, 80, -80, 14); mark(a, { circle: 7 }, .65, { lock: 0 }); }],
    [1.92, a => { a.once = new Set(); a.fx.slash({ at: a.pt(0, 0, 1.3), yaw: a.f.yaw, r: 7, w: 2, from: 180, to: -170, color: PINK, core: '#ffffff', kind: 'ice', life: .45, sweep: .25 }); a.sfx('swing_l', { pitch: 1.3 }); }], [2.2, a => ribbons(a)]], tick(a, t, dt) { follow(a, dt, [[0, .6], [.9, 1.1]], 8); if (t > 1.92 && t < 2.16) a.hurt({ circle: 7 }, 18, { once: a.once, kb: 8 }); }, end: a => ribbons(a) },
  // the spinning top: from point to point across the ice
  pirouette: { clip: 'pirouette', dur: 5.2, cd: 8, at: [
    [0, a => { const b = a.f; a.p = (a.data.p || [[b.pos.x, b.pos.z], [b.pos.x, b.pos.z + 13], [b.pos.x + 9, b.pos.z + 4], [b.pos.x - 6, b.pos.z + 6]]).map(q => spot(a, q[0], q[1])); a.n = a.p.length - 1; a.s = 2.7 / a.n; a.once = new Set(); path(a, 0, 1); a.sfx('mp_spin', { pitch: .8 }); }], [.86, a => a.sfx('mp_spin')], [1, a => { ribbons(a, HEMS); if (a.n > 1) path(a, 1, a.s); }]],
    tick(a, t, dt) {
      if (t < 1) { if (a.host) hostOf(a).face(a.f, a.p[1], 6, dt); return; } if (t > 3.72) { if (a.tr?.length) { ribbons(a); a.sfx('glint'); } return; } const i = Math.min(a.n - 1, Math.floor((t - 1) / a.s)); if (i !== a.i) { a.i = i; const p = a.p[i], q = a.p[i + 1]; a.once = new Set(); a.dash(Math.hypot(q.x - p.x, q.z - p.z), a.s * .86, Math.atan2(q.x - p.x, q.z - p.z)); a.sfx('mp_spin', { pitch: 1 + i * .1 }); frost(a, a.pt(), 2); if (i && i + 1 < a.n) path(a, i + 1, a.s); }
      a.hurt({ circle: 2.7 }, 20, { once: a.once, kb: 10, up: 4 }); a.fx.shards({ at: a.pt(), n: 2, colors: GLASS, speed: 6, up: 3, size: .16, life: .6, r: .3 }); if ((a.k = (a.k || 0) - dt) < 0) { a.k = .13; a.fx.ring({ at: a.pt(), r: 3.2, color: pick(LIGHT), kind: 'glow', life: .28 }); }
    }, end: a => ribbons(a) },
  // the blades of her skirts fly off in rings; find the gap, then hit her while she stands there bare
  rings: { clip: 'rings', dur: 4.3, cd: 9, at: [[0, a => { a.w0 = a.rand() * TAU; a.sfx('mp_spin', { pitch: .7 }); volley(a, 2, 0, .95); }], [.95, a => { fly(a, 2); volley(a, 1, 14 * RAD, .65); }], [1.6, a => { fly(a, 1); if (a.f.phase) volley(a, 0, 31 * RAD, .65); }], [2.25, a => { if (a.f.phase) fly(a, 0); }], [3.6, a => { a.f.data.bare = null; a.sfx('ice_on'); }]], end: a => { a.f.data.bare = null; } },
  jete: LEAP(2.9, true), hop: LEAP(1.42, false),
  // light through the prisms: they break it into three and throw it across the ice. A prism that somebody has turned sends it back
  beams: { clip: 'beams', dur: 5.4, cd: 13, at: [
    [0, a => {
      const b = a.f, c = centre(b), L = b.data.stones.filter(s => s && !s.dead); a.src = L.length ? L.map(s => ({ s, at: s.at })) : [{ at: a.pt(1.2), way: b.yaw }]; a.wide = L.length > 2 ? 1.35 : 1; hint(a, 'light', 'TURN HER PRISMS', 'Hit one, and her light goes back to her');
      for (const q of a.src) { q.way ??= Math.atan2(c.x - q.at.x, c.z - q.at.z) + (a.rand() - .5) * 26 * RAD; q.sign = a.rand() < .5 ? 1 : -1; q.to = Math.atan2(q.at.x - b.pos.x, q.at.z - b.pos.z); q.d = Math.hypot(q.at.x - b.pos.x, q.at.z - b.pos.z); if (q.s) { q.s.yaw = q.way; a.warn({ line: q.d, w: 1.2 }, 1.28, { at: a.pt(), yaw: q.to }); a.fx.ring({ at: q.at, r: 3, color: PINK, kind: 'glow', life: .6 }); } for (const f of FAN) a.warn({ line: REACH, w: 1.2 }, 1.28, { at: q.at, yaw: q.way + f * a.wide }); } a.sfx('boss_warn'); }], [.5, a => a.sfx('mp_beam', { pitch: .7, vol: .5 })],
    [1.28, a => { a.sfx('mp_beam'); a.shake(.4, .3); a.fx.boom({ at: a.f.partPos(a.f.parts.heart, new V3()), r: 1.6, kind: 'light', color: PINK, color2: CYAN, life: .4 }); for (const q of a.src) { q.L = LIGHT.map(color => a.fx.beam({ from: q.at, to: q.at, w: .3, color, core: '#ffffff', life: 2.75 })); if (q.s) q.M = a.fx.beam({ from: q.at, to: q.at, w: .42, color: CYAN, core: '#ffffff', life: 2.75 }); } }], [2.6, a => a.sfx('mp_beam', { vol: .5 })], [4.03, a => stopLight(a)]],
    tick(a, t, dt) {
      if (t < 1.28 || t > 4.03) return; if ((a.k = (a.k || 0) - dt) < 0) { a.k = .6; a.once = new Set(); } const h = a.f.partPos(a.f.parts.heart, new V3()), sw = 11 * RAD * Math.sin((t - 1.28) * 1.15);
      for (const q of a.src) {
        if (q.off) continue; if (q.s?.dead) { q.off = true; for (const l of [...q.L, q.M]) l.stop(); continue; } if (q.s?.turned > 0 && t > 1.45) { stopLight(a); a.src = []; dazzle(a.f, a, q.s); return; } const y = q.at.y + 1.78; if (q.M) { q.M.set(h, S.set(q.at.x, y, q.at.z)); a.hurt({ line: q.d, w: 1 }, 10, { at: a.pt(), yaw: q.to, once: a.once }); }
        q.L.forEach((l, i) => { const w = q.way + FAN[i] * a.wide + sw * q.sign; l.set(S.set(q.at.x, y, q.at.z), P.set(q.at.x + Math.sin(w) * REACH, y - .7, q.at.z + Math.cos(w) * REACH)); a.hurt({ line: REACH, w: .9 }, 12, { at: q.at, yaw: w, once: a.once, kb: 3 }); if (Math.random() < dt * 12) { const k = 3 + Math.random() * 24; a.fx.shards({ at: spot(a, q.at.x + Math.sin(w) * k, q.at.z + Math.cos(w) * k), n: 1, color: LIGHT[i], speed: 2, up: 4, size: .1, life: .5, glow: true }); } });
        if (q.s) q.s.yaw = q.way + sw * q.sign;
      }
    }, end: a => stopLight(a) },
  // a waltz with her own copies; the real one has colour
  mirror: { clip: 'mirror', dur: 8.6, cd: 20, fade: .15, at: [
    [0, a => { const b = a.f, c = centre(b), q = a.data, n = q.n || 3; a.n = n; a.k = q.k ?? 0; a.c = q.c ? spot(a, q.c[0], q.c[1]) : c.clone(); a.w0 = q.w ?? 0; a.from = b.pos.clone(); a.R = 6.5 + n * .5; a.hp0 = b.hp; b.free = true; a.copies = makeCopies(b, a, n - 1); a.copies.forEach((o, i) => { o.slot = i < a.k ? i : i + 1; }); a.sfx('mp_split', { pitch: .8 }); hint(a, 'waltz', 'WHICH ONE IS SHE?', 'Only the real one throws a coloured light'); }],
    [1, a => { a.sfx('mp_split'); a.fx.boom({ at: a.pt(0, 0, 3), r: 3.4, kind: 'light', color: CYAN, color2: PINK, life: .5 }); for (const o of a.copies) { o.g.visible = true; o.target = { id: 'copy' + o.i, pos: o.pos, r: 1, h: 6, hit: () => a.send('copy', { i: o.i }) }; a.f.targets.push(o.target); } a.f.data.act = a; }], ...[2.6, 4.2].flatMap(t => [[t, a => cast(a, .75, false)], [t + .75, a => cast(a, 0, true)]]),
    [6, a => { if (alive(a).length || a.n) for (const p of [a.f, ...alive(a)]) a.warn({ circle: 4.7 }, 1.2, { at: p.pos }); a.sfx('boss_warn'); }], [7.2, a => { for (const c of [a.f, ...alive(a)]) { a.hurt({ circle: 4.7 }, 22, { at: c.pos, kb: 9, up: 6 }); frost(a, c.pos, 4.7); a.fx.spikes({ at: c.pos, r: 4, h: 2, kind: 'ice', color: '#c3ddf8', glow: PINK, life: .8 }); } for (const c of alive(a)) dropCopy(a.f, a, c); a.shake(.6, .4); a.f.data.act = null; }]],
    tick(a, t) { if (a.host && t > 1.7 && t < 7.1 && a.f.hp < a.hp0 - a.f.max * .006) { a.hp0 = -1; a.send('found', {}); } if (t > 1.7 && t < 6.2) for (const c of [a.f, ...alive(a)]) a.hurt({ circle: 1.5 }, 9, { at: c.pos, once: a.once = a.once || new Set(), kb: 7 }); },
    pose(a, t) {
      if (!a.c) return; const b = a.f, u = smooth((t - 1) / .75), w = a.w0 + .62 * Math.max(0, Math.min(t, 6) - 1), set = (o, k) => { const v = w + k / a.n * TAU, x = a.c.x + Math.sin(v) * a.R, z = a.c.z + Math.cos(v) * a.R; o.pos.set(lerp(a.from.x, x, u), 0, lerp(a.from.z, z, u)); o.pos.y = a.ground(o.pos.x, o.pos.z); o.yaw = v + Math.PI; };
      set(b, a.k); b.y0 = b.pos.y; b.obj.position.copy(b.pos); b.obj.rotation.y = b.yaw; b.obj.updateMatrixWorld(true);
    }, end(a) { const b = a.f; b.free = false; b.data.act = null; for (const c of a.copies || []) dropCopy(b, a, c, b.dead); } },
  // the finale: a storm of blades in spirals, a last pose, and then she waits for the applause
  finale: { clip: 'finale', dur: 6.4, cd: 24, at: [
    [0, a => { const c = centre(a.f), x = c.x - a.f.pos.x, z = c.z - a.f.pos.z; a.dash(Math.hypot(x, z), .85, Math.atan2(x, z)); a.w0 = a.rand() * TAU; a.dir = a.rand() < .5 ? 1 : -1; a.n = 0; a.warn({ circle: 3.4 }, 1.1, { at: spot(a, c.x, c.z), hold: 3.4 }); a.sfx('mp_spin', { pitch: .7 }); a.sfx('boss_warn'); }], [1.1, a => { ribbons(a, HEMS); a.sfx('mp_spin'); a.shake(.4, .4); }], ...[1.9, 2.7, 3.5].map((t, i) => [t, a => a.sfx('mp_spin', { pitch: 1.1 + i * .1 })]),
    [4.5, a => ribbons(a)], [4.75, a => { a.sfx('bell'); a.sfx('light', { vol: .5 }); a.fx.shards({ at: a.pt(0, 0, 5), n: 40, colors: LIGHT, speed: 9, up: 8, size: .16, life: 2, glow: true }); a.fx.ring({ at: a.pt(), r: 9, color: PINK, kind: 'glow', life: .8 }); }]],
    tick(a, t) { if (t < 1.1 || t > 4.5) return; a.hurt({ circle: 2.9 }, 16, { once: a.once = Math.floor(t * 1.5) !== a.o ? (a.o = Math.floor(t * 1.5), new Set()) : a.once, kb: 9 }); while (1.15 + a.n * .15 < t && a.n < 23) { const w = a.w0 + a.dir * a.n * 11.5 * RAD; for (let i = 0; i < 3; i++) shot(a, w + i / 3 * TAU, 9.5, i, 10, 2.9, .9); if (a.n % 3 === 0) a.sfx('swing_s', { pitch: 1.4, vol: .35 }); a.n++; } }, end(a) { ribbons(a); if (a.host && whole(a)) hostOf(a).stun(a.f, 3.8); } },
  step: { clip: 'step', dur: .9, cd: 3, at: [[.2, a => { a.dash(8.5, .38, a.data.w ?? a.f.yaw + Math.PI); a.sfx('dodge', { pitch: 1.3 }); a.fx.ghost(a.f.obj, { color: CYAN, life: .45 }); frost(a, a.pt(), 1.6); }]] },
  phase: { clip: 'phase', dur: 3, fade: .1, at: [[0, a => a.sfx('ice_on')], [.6, a => a.sfx('shatter_s', { pitch: 1.4 })], [1.18, a => { a.f.data.mad = a.f.phase > 1 ? 3 : 1; const p = a.pt(.3, 0, 5.2); a.sfx('mp_shatter'); a.sfx('boss_phase', { pitch: 1.4 }); a.fx.shards({ at: p, n: 26, colors: [ICE, PINK, VIOLET], speed: 7, up: 5, size: .2, life: 1.3 }); a.fx.boom({ at: p, r: 2.2, kind: 'light', color: PINK, color2: VIOLET, life: .45 }); a.hurt({ circle: 9 }, 6, { kb: 12, up: 3 }); a.fx.ring({ at: a.pt(), r: 13, color: PINK, kind: 'glow', life: .7 }); a.shake(.8, .7); }]] },
};
const FAN = [-31 * RAD, 0, 31 * RAD], REACH = 29;
/** said once, the first time she does it */
function hint(a, id, text, sub) { const d = a.f.data, T = d.told = d.told || {}; if (T[id]) return; T[id] = true; a.run.announce(text, { sub, color: PINK, color2: CYAN, time: 2.4 }); }
function lash(a, from, to, dmg) { a.hurt({ arc: 160, r: 6.4, ahead: .8 }, dmg, { kb: 5 }); a.fx.slash({ at: a.pt(.8, 0, 1.3), yaw: a.f.yaw, r: 6.4, w: 2.2, from, to, color: from < 0 ? CYAN : PINK, core: '#ffffff', kind: 'ice', life: .36, sweep: .09 }); a.sfx('swing_l', { pitch: 1.4, vol: .8 }); a.shake(.15, .12); }
function path(a, i, s) { const p = a.p[i], q = a.p[i + 1]; if (q) a.warn({ line: Math.hypot(q.x - p.x, q.z - p.z) + 2.4, w: 5 }, s, { at: p, yaw: Math.atan2(q.x - p.x, q.z - p.z) }); }
function shot(a, w, speed, k, dmg, life, r = 1.6, at = a.f.pos) { a.shoot({ from: new V3(at.x + Math.sin(w) * r, at.y + .95, at.z + Math.cos(w) * r), yaw: w, dir: new V3(Math.sin(w), 0, Math.cos(w)), speed, r: .5, dmg, life, kb: 4, model: blade(a, k), color: LIGHT[k] }); }
const slots = (a, l, off) => Array.from({ length: LAYERS[l][1] }, (_, i) => a.w0 + off + i / LAYERS[l][1] * TAU);
function volley(a, l, off, s) { a.off = a.off || []; a.off[l] = off; for (const w of slots(a, l, off)) a.warn({ line: 25, w: 1.15 }, s, { at: a.pt(), yaw: w }); }
function fly(a, l) { const d = a.f.data; for (const w of slots(a, l, a.off[l])) shot(a, w, 17, l, 13, 1.6); d.bare = d.bare || []; d.bare[l] = true; a.sfx('mp_split', { pitch: 1.2 }); a.sfx('swing_l', { pitch: 1.5 }); a.shake(.3, .2); a.fx.ring({ at: a.pt(), r: 5, color: LIGHT[l], kind: 'glow', life: .35 }); }
function stopLight(a) { for (const q of a.src || []) for (const l of [...(q.L || []), q.M]) l?.stop(); }
/** every dancer throws one blade through the middle of the ring */
function cast(a, s, now) { for (const c of [a.f, ...alive(a)]) { if (s) { c.aim = Math.atan2(a.c.x - c.pos.x, a.c.z - c.pos.z); c.at = c.pos.clone(); a.warn({ line: 20, w: 1.2 }, s, { at: c.at, yaw: c.aim }); } else if (now && c.aim !== undefined) { shot(a, c.aim, 17, c === a.f ? 2 : 1, 12, 1.3, .8, c.at); a.sfx('swing_m', { at: c.at, pitch: 1.4 }); } } }

/** her heart can be hit: in the curtsy, while her skirts are gone, while she is dizzy */
const open = b => b.stunT > 0 || !!b.data.bare?.[1] || b.move?.def === MOVES.pirouette && b.move.t > 3.7;
/** plans the way of the spinning top: through the beans, never off the ice */
function plan(b, H, n) {
  const c = centre(b), L = [[b.pos.x, b.pos.z]], T = H.beans(); for (let i = 0; i < n; i++) { const [x, z] = L[i], t = i ? T[H.rand() * T.length | 0] : H.target(b) || T[0]; let w = Math.atan2(t.pos.x - x, t.pos.z - z) + (i ? (H.rand() - .5) * .9 : 0), d = clamp(Math.hypot(t.pos.x - x, t.pos.z - z) + (i === n - 1 ? 2.5 : 5), i === n - 1 ? 5 : 9, n > 3 ? 13 : 16), X1 = x + Math.sin(w) * d, Z1 = z + Math.cos(w) * d; const l = Math.hypot(X1 - c.x, Z1 - c.z); if (l > AREA) { X1 = c.x + (X1 - c.x) * AREA / l; Z1 = c.z + (Z1 - c.z) * AREA / l; } L.push([round(X1), round(Z1)]); } return { p: L };
}
const goal = (b, t, H, ahead = .55) => { const c = centre(b); let x = t.pos.x + (t.vel?.x || 0) * ahead, z = t.pos.z + (t.vel?.z || 0) * ahead; const l = Math.hypot(x - c.x, z - c.z); if (l > AREA + 2) { x = c.x + (x - c.x) * (AREA + 2) / l; z = c.z + (z - c.z) * (AREA + 2) / l; } return { x: round(x), z: round(z) }; };
const waltz = (b, H) => { const c = centre(b), t = H.target(b)?.pos || c, n = b.phase > 1 ? 5 : 3; let x = t.x - c.x, z = t.z - c.z; const l = Math.hypot(x, z), m = AREA - 9; if (l > m) { x *= m / l; z *= m / l; } return { n, k: H.rand() * n | 0, w: round(H.rand() * TAU), c: [round(c.x + x), round(c.z + z)] }; };

const APPLAUSE = [[0, { at: [3, 2.2, 11.5], look: [0, 3.4, 0], fov: 46 }], [2.7, { at: [-3, 2.4, 9.6], look: [0, 3.6, 0], fov: 44 }], [4.5, { at: [-3.6, 1.8, 8.4], look: [0, 3.8, 0], fov: 44 }], [5.95, { at: [-1.6, 1.6, 9.4], look: [0, 3.9, 0], fov: 46 }], [6.9, { at: [.1, 1.9, 5.6], look: [.5, .6, 1.2], fov: 42 }], [7.6, { at: [.7, 1.7, 3.6], look: [.68, .12, 1.5], fov: 38 }], [9.4, { at: [.85, 1.45, 2.9], look: [.68, .1, 1.5], fov: 32 }]];
export default {
  id: 'prism', name: 'MADAME PRISM', title: 'She dances for nobody but herself', model: 'b_prism', files: [STONE], hp: 5000, r: 1.05, h: 6.4, speed: 5, accel: 6, music: 'boss3', camera: .3, colors: [PINK, CYAN, VIOLET, ICE], phases: [.66, .33], moves: MOVES,
  parts: [{ id: 'heart', bone: 'heart', r: 1, weak: 2, on: open }],
  intro: { clip: 'intro', dur: 6.2, cam: [[0, { at: [2.4, 1.1, 7.6], look: [0, 2.6, 0], fov: 42 }], [1.9, { at: [-1.6, 1.6, 8.2], look: [0, 3.2, 0], fov: 44 }], [3.3, { at: [-3.4, 2.6, 10.4], look: [0, 3.6, 0], fov: 50 }], [4.4, { at: [-1, 4.6, 6.4], look: [0, 4.9, 0], fov: 42 }], [6.2, { at: [0, 5, 15], look: [0, 3, 0], fov: 54 }]],
    at: [[.2, a => a.sfx('mp_spin', { pitch: .7 })], [1.2, a => a.sfx('mp_spin', { pitch: .85 })], ...[[2.3, .8, 2.2], [2.75, 1, 3], [3.15, 1.25, 4]].map(([t, pitch, r]) => [t, a => { a.sfx('mp_split', { pitch }); a.fx.shards({ at: a.pt(0, 0, 3), n: 16, colors: [...GLASS, ...LIGHT], speed: 5, up: 3, size: .15, life: 1.2, r: 1.2 }); a.fx.ring({ at: a.pt(), r: r * 1.6, color: LIGHT[(r * 2 | 0) % 3], kind: 'glow', life: .5 }); }]), [3.6, a => { ribbons(a, HANDS); a.sfx('bell'); }], [4.6, a => { ribbons(a); a.sfx('glint'); }]] },
  outro: { clip: 'die', dur: 9.4, cam: APPLAUSE, at: [[0, a => { a.sfx('shatter_m'); a.f.data.bare = null; }], [.15, a => { for (const s of a.f.data.stones || []) if (s && !s.dead) { shatter(a, P.copy(s.at).setY(s.at.y + 1.6).clone()); dropStone(a.f, a, s); } }], [.9, a => { const d = a.f.data; if (d.mad % 2) d.mad++; }], ...[[.7, 1], [1.6, .85], [2.5, .7], [3.3, .55]].map(([t, pitch]) => [t, a => a.sfx('mp_spin', { pitch, vol: .8 })]), [4.5, a => a.sfx('glint', { pitch: .7 })], ...[4.7, 5.0, 5.3, 5.6].map((t, i) => [t, a => { a.sfx('shatter_s', { pitch: 1.2 - i * .1 }); if (!i) a.fx.crack({ at: a.pt(), r: 2.6, glow: PINK, life: 1.6 }); a.fx.shards({ at: a.pt(0, 0, i * .9), n: 10, colors: GLASS, speed: 3, up: 3, size: .16, life: 1 }); }]),
    [5.95, a => { const b = a.f, p = a.pt(0, 0, 4); shatter(a, p, 60, 1.2); a.sfx('light', { vol: .6 }); a.fx.boom({ at: p, r: 4, kind: 'light', color: PINK, color2: CYAN, life: .7 }); a.fx.shards({ at: p, n: 60, colors: [...LIGHT, ICE], speed: 5, up: 3, size: .16, life: 3.4, r: 1.6, grav: .8, glow: true }); const g = assets.obj(STONE, 'mask_calm', a.run.mat); b.bones.mask.getWorldPosition(g.position); g.rotation.order = 'YXZ'; g.rotation.y = b.yaw; g.castShadow = true; a.add(g); b.data.face = { g, v: new V3(Math.sin(b.yaw) * 1.5 + Math.cos(b.yaw) * .5, 2.4, Math.cos(b.yaw) * 1.5 - Math.sin(b.yaw) * .5), n: 0, y: b.y0 }; }]] },
  on: {
    stone(b, { i, d }, a) { const s = b.data.stones?.[i]; if (!s || s.dead || b.dead) return; s.hp -= d; s.turned = 6; const at = spot(a, s.at.x, s.at.z); at.y += 1.4; a.sfx('glint', { at }); a.sfx('hit_stone', { at, pitch: 1.5 }); a.fx.ring({ at: s.at, r: 2.6, color: PINK, kind: 'glow', life: .35 }); a.fx.shards({ at, n: 6, colors: GLASS, speed: 5, up: 4, size: .14, life: .7 }); if (s.hp <= 0) { shatter(a, at, 30); dropStone(b, a, s); } },
    copy(b, { i }, a) { const m = b.data.act, c = m?.copies[i]; if (!c || c.gone) return; const at = c.pos.clone(); dropCopy(b, m, c); a.warn({ circle: 3.4 }, .45, { at }); a.after(.45, () => { a.hurt({ circle: 3.4 }, 14, { at, kb: 7, up: 5 }); frost(a, at, 3.4); a.fx.spikes({ at, r: 3, h: 1.6, kind: 'ice', color: '#c3ddf8', glow: VIOLET, life: .7 }); a.sfx('ice_burst', { at }); }); },
    found(b, q, a) { const m = b.data.act; if (!m) return; for (const c of alive(m)) dropCopy(b, m, c); const at = a.pt(0, 0, 3.8); a.sfx('hit_crit', { at }); a.fx.boom({ at, r: 3, kind: 'light', color: PINK, color2: CYAN, life: .5 }); a.shake(.6, .4); if (a.host) hostOf(a).stun(b, 3.2); },
  },
  onPhase(b, n, a) { if (a.host) b.data.next = n === 1 ? ['phase', 'mirror'] : ['phase', 'finale']; },
  think(b, dt, H) {
    const d = b.data, t = H.target(b), g = H.dist(b), n = b.phase; if (!t) return; if (d.next?.length) { const q = d.next.shift(); H.attack(b, q, q === 'mirror' ? waltz(b, H) : q === 'hop' || q === 'jete' ? goal(b, t, H) : undefined); return; }
    if ((d.wait = (d.wait ?? .6) - dt) > 0) { H.chase(b, { stop: 5.5, speed: 1, strafe: Math.sin(d.time * .55) > 0 ? .8 : -.8, turn: 5 }); return; }
    const S3 = (d.stones || []).filter(s => s && !s.dead).length, ok = choose(b, H, [['ribbons', g < 8.5 ? 3 : 0], ['pirouette', 2.2, () => plan(b, H, n ? 4 : 3)], ['jete', g > 5 && !n ? 2 : 0, () => goal(b, t, H)], ['hop', n && H.ready(b, 'jete') ? 2.2 : 0, () => goal(b, t, H)], ['rings', g < 16 ? 2 : .6], ['beams', S3 ? 2.2 : 0], ['mirror', n ? 2 : 0, () => waltz(b, H)], ['finale', n > 1 ? 2.4 : 0], ['step', g < 4.5 ? 1.2 : 0, () => { const c = centre(b), out = Math.atan2(b.pos.x - t.pos.x, b.pos.z - t.pos.z), far = Math.hypot(b.pos.x - c.x, b.pos.z - c.z) > 17; return { w: round(far ? Math.atan2(c.x - b.pos.x, c.z - b.pos.z) : out + (H.rand() - .5) * 1.8) }; }]]);
    if (ok) { if (d.last === 'hop') d.next = n > 1 ? ['hop', 'jete'] : ['jete']; if (d.last === 'step') d.wait = .1; } else H.chase(b, { stop: 4.5, speed: 1.1, turn: 6 });
  },
  tick(b, dt, a) {
    const d = b.data; d.time = (d.time || 0) + dt; if (!d.light) { d.light = a.add(glow(a)); }
    if (!b.dead) { stones(b, dt, a); if (b.st !== 'spawn') b.obj.updateMatrixWorld(true); } skirts(b, dt);
    const dying = b.dead ? b.film?.t ?? 9 : 0, w = d.time * 2.4, beat = 1 + .16 * Math.max(0, Math.sin(w * (open(b) ? 2 : 1))) ** 3 + (open(b) ? .5 : 0); b.bones.heart.scale.setScalar(beat); if (dying > 4.6) melt(b, (dying - 4.6) / 1.35, a); b.obj.updateMatrixWorld(true);
    for (const c of alive(d.act || {})) { for (const n in c.B) { const s = b.bones[n], o = c.B[n]; o.position.copy(s.position); o.quaternion.copy(s.quaternion); o.scale.copy(s.scale); } c.B.heart.scale.setScalar(.01); const m = d.act, t = m.t, u = smooth((t - 1) / .75), v = m.w0 + .62 * Math.max(0, Math.min(t, 6) - 1) + c.slot / m.n * TAU; c.pos.set(lerp(m.from.x, m.c.x + Math.sin(v) * m.R, u), 0, lerp(m.from.z, m.c.z + Math.cos(v) * m.R, u)); c.pos.y = a.ground(c.pos.x, c.pos.z); c.yaw = v + Math.PI; c.g.position.copy(c.pos); c.g.rotation.y = c.yaw; }
    const L = d.light, k = b.dead ? Math.max(0, 1 - dying) : b.st === 'spawn' ? 0 : 1; L.position.copy(b.pos).setY(b.y0 + .02); L.rotation.y = d.time * .5; L.scale.setScalar(Math.max(.01, k * (1 + .07 * Math.sin(w))));
    if (!b.dead && (d.spark = (d.spark || 0) - dt) < 0) { d.spark = .22; a.fx.shards({ at: a.pt((Math.random() - .5) * 2, (Math.random() - .5) * 2, 1 + Math.random() * 4), n: 1, colors: LIGHT, speed: .6, up: .6, size: .08, life: 1.1, grav: .6, glow: true }); }
    const F = d.face; if (F) { const g = F.g; if (F.n < 4) { F.v.y -= 15 * dt; g.position.addScaledVector(F.v, dt); g.rotation.x = Math.max(-1.35, g.rotation.x - dt * 1.4); if (g.position.y < F.y + .05) { g.position.y = F.y + .05; F.n++; a.sfx('glint', { at: g.position, pitch: 1.3 - F.n * .12, vol: .8 / F.n }); F.v.set(F.v.x * .5, -F.v.y * .34, F.v.z * .5); a.fx.shards({ at: g.position.clone(), n: 4, colors: GLASS, speed: 2, up: 2, size: .08, life: .6 }); } } else g.rotation.x += (-1.35 - g.rotation.x) * Math.min(1, dt * 7); }
  },
};
/** she goes to pieces from the needle up; the pieces hang in the air for a while */
function melt(b, u, a) {
  const d = b.data, y = b.y0 + u * 3.6, B = b.bones, name = o => o.userData.name || o.name; d.off = d.off || {};
  for (const n in B) if (!d.off[n] && (u > 1 || P.setFromMatrixPosition(B[n].matrixWorld).y < y)) { d.off[n] = 1; if (u < 1.1) a.fx.shards({ at: P.clone(), n: 5, colors: [...GLASS, ...LIGHT], speed: 1.6, up: .8, size: .2, life: 2.6, r: .3, grav: .5 }); }
  for (const n in d.off) if (u > 1 || !B[n].children.some(c => B[name(c)] && !(d.off[name(c)] < .01))) B[n].scale.setScalar(d.off[n] = Math.max(.001, d.off[n] - .12));
}
