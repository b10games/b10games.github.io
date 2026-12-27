// THE UNFINISHED KING, the last fight (SPEC 8). First the statue in the throne: only his hands, his clamps and his bowed head can be hit.
// Then the knight who breaks out of it. At last what was inside: a heart that never got done, and the plates that float around it.
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { origin } from '../moves.js';
import { angle, clamp, lerp, smooth, rng, RAD, TAU } from '../../core/util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, P = new V3(), Q = new V3(), R = new V3(), S = new V3(), D = new Q4(), E = new Q4(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const ROSE = '#ff4d8d', PINK = '#ffc4d8', GOLD = '#ffc24a', IVORY = '#f4ecdc', MARBLE = ['#f4ecdc', '#dccfb8', '#b9a892', '#fff8ea'], GLOW = [ROSE, PINK, GOLD];
const hostOf = a => a.run.foes.H, spot = (a, x, z) => new V3(x, a.ground(x, z), z), whole = a => !a.run_.cutShort;

// ---------- models made here: rocks, the shock ring, pits ----------
/** triangles [p, q, r, colour, kind of surface] to a geometry in the look of the game */
function build(tris) {
  const pos = [], col = [], c = new THREE.Color(); for (const [p, q, r, k, m = 1] of tris) { c.set(k); for (const v of [p, q, r]) { pos.push(...v); col.push(c.r, c.g, c.b, m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); return g;
}
const lumps = []; let ringGeo = null, lidMat = null;
/** a lump of raw marble with cut faces */
function rock(a, n, size) {
  if (!lumps[n]) { const r = rng(n * 7 + 3), p = new THREE.IcosahedronGeometry(1, 0).attributes.position, at = {}, t = []; const v = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)], id = k.map(x => x.toFixed(2)).join(); return at[id] = at[id] || (s => [k[0] * s * 1.2, k[1] * s * .9, k[2] * s])(.7 + .45 * r()); }; for (let i = 0; i < p.count; i += 3) t.push([v(i), v(i + 1), v(i + 2), r() < .12 ? ROSE : MARBLE[r() * 4 | 0], 1]); lumps[n] = build(t); }
  const m = new THREE.Mesh(lumps[n], a.run.mat); m.scale.setScalar(size); m.castShadow = true; return m;
}
function ringMesh(a) {
  if (!ringGeo) { const n = 64, r = rng(5), h = Array.from({ length: n }, (_, i) => (i % 2 ? 1 : .4) * (.75 + .4 * r())), p = (i, k, y) => [Math.sin(i / n * TAU) * k, y, Math.cos(i / n * TAU) * k], t = []; for (let i = 0; i < n; i++) { const j = i + 1, a0 = p(i, 1, 0), a1 = p(j, 1, 0), b0 = p(i, .972, h[i]), b1 = p(j, .972, h[j % n]), c0 = p(i, .93, 0), c1 = p(j, .93, 0); t.push([a0, a1, b1, ROSE, .3], [a0, b1, b0, i % 2 ? PINK : ROSE, .3], [c1, c0, b0, IVORY, .4], [c1, b0, b1, '#dccfb8', .4]); } ringGeo = build(t); }
  const m = new THREE.Mesh(ringGeo, a.run.mat); m.frustumCulled = false; return m;
}
const grooves = {};
let wallGeo = null;
/** the light in front of him while he parries */
function wallMesh(a) {
  if (!wallGeo) { const n = 26, u = rng(8), t = [], p = (i, k, y) => { const w = (i / n - .5) * 190 * RAD; return [Math.sin(w) * k, y, Math.cos(w) * k]; }; for (let i = 0; i < n; i++) { const h = (i % 2 ? 2.6 : 1.3) * (.8 + .4 * u()); t.push([p(i + .06, 4.6, .05), p(i + .94, 4.6, .05), p(i + .5, 4.9, h), i % 3 ? GOLD : '#fff0b8', .3], [p(i + .94, 4.6, .05), p(i + .06, 4.6, .05), p(i + .5, 4.9, h), GOLD, .4]); } wallGeo = build(t); }
  const m = new THREE.Mesh(wallGeo, a.run.mat); m.frustumCulled = false; return m;
}
/** the straight glowing cut that he carves; it is drawn as far as the point of the chisel has come */
function groove(a, len) {
  if (!grooves[len]) { const u = rng(len), n = Math.round(len / .9), t = [], L = Array.from({ length: n + 1 }, (_, i) => [i / n * len, (.5 + .75 * u()) * (i % 2 ? 1 : .6), (.5 + .75 * u()) * (i % 2 ? .6 : 1)]); for (let i = 0; i < n; i++) { const [z, l, r] = L[i], [y, m, s] = L[i + 1], q = (x, h, d) => [x, h, d]; t.push([q(l, .05, z), q(-r, .05, z), q(m, .05, y), ROSE, .3], [q(-r, .05, z), q(-s, .05, y), q(m, .05, y), ROSE, .3], [q(l * .35, .07, z), q(-r * .35, .07, z), q(m * .35, .07, y), PINK, .2], [q(-r * .35, .07, z), q(-s * .35, .07, y), q(m * .35, .07, y), PINK, .2]); } grooves[len] = build(t); }
  const m = new THREE.Mesh(grooves[len], a.run.mat); m.geometry.setDrawRange(0, 0); m.frustumCulled = false; return m;
}
/** a hole in the floor: the pit and the falling piece are drawn before the floor, a lid without colour keeps the floor from covering them */
function pitModel(a, r, seed) {
  const u = rng(seed + 9), n = 11, c = Array.from({ length: n }, (_, i) => { const w = (i + (u() - .5) * .5) / n * TAU, k = r * (.93 + .12 * u()); return [Math.sin(w) * k, Math.cos(w) * k]; }), p = (i, k, y) => [c[i % n][0] * k, y, c[i % n][1] * k], lid = [], hole = [], slab = [], L = [[1, 0], [.97, -1.4], [.86, -5], [.7, -11]], C = ['#cbbca4', '#4a4a86', '#241f52'];
  for (let i = 0; i < n; i++) {
    lid.push([[0, .08, 0], p(i, 1, .08), p(i + 1, 1, .08), '#000000']); slab.push([[0, .04, 0], p(i, .99, .04), p(i + 1, .99, .04), MARBLE[i % 3 ? 0 : 1]], [p(i, .99, .04), p(i, .95, -1.3), p(i + 1, .99, .04), '#b9a892'], [p(i + 1, .99, .04), p(i, .95, -1.3), p(i + 1, .95, -1.3), '#a3927f']);
    for (let k = 0; k < 3; k++) { const [f, y] = L[k], [g, z] = L[k + 1], q = i % 2 && k === 1; hole.push([p(i, f, y), p(i + 1, f, y), p(i, g, z), q ? ROSE : C[k], q ? .3 : 1], [p(i + 1, f, y), p(i + 1, g, z), p(i, g, z), C[k]]); } hole.push([[0, -11, 0], p(i, .7, -11), p(i + 1, .7, -11), ROSE, .3]);
  }
  lidMat = lidMat || new THREE.MeshBasicMaterial({ colorWrite: false });
  const g = new THREE.Group(), add = (t, m, o) => { const q = new THREE.Mesh(build(t), m); q.renderOrder = o; g.add(q); return q; }; add(lid, lidMat, -1); add(hole, a.run.mat, -1.5); return { g, slab: add(slab, a.run.mat, -1.5) };
}

// ---------- tools for all three phases ----------
/** a shock wave that has to be jumped over */
function shock(a, at, { r = 1, max = 40, v = 17, h = 1.45, dmg = 13 } = {}) { const m = a.add(ringMesh(a)); m.position.copy(at); m.scale.set(r, .01, r); a.f.data.rings.push({ m, at: at.clone(), r, max, v, h, dmg, once: new Set() }); }
/** a long crack, laid in short pieces so that the line stays fine */
function seam(a, at, yaw, len, v = 60) { const n = Math.max(1, Math.round(len / 10)), l = len / n; for (let i = 0; i < n; i++) a.fx.crack({ at: S.set(at.x + Math.sin(yaw) * i * l, at.y, at.z + Math.cos(yaw) * i * l).clone(), yaw, len: l * 1.04, w: .6, glow: ROSE, life: 2.3 - i * l / v, grow: l / v, delay: i * l / v, forks: 1 + i % 2 }); }
/** a crack that runs through the floor and throws up whoever stands on it */
function crack(a, at, yaw, { len = 38, w = 3.2, v = 42, dmg = 20, h = 2.4 } = {}) {
  seam(a, at, yaw, len, v); a.fx.spikes({ at, yaw, len, h, w: w * .32, n: Math.round(len / 2.1), kind: 'rock', color: IVORY, speed: v, life: .75 }); a.fx.spikes({ at, yaw, len, h: h * .5, w: w * .2, n: Math.round(len / 5), kind: 'ice', color: ROSE, glow: PINK, speed: v, life: .5 }); a.f.data.runs.push({ at: at.clone(), yaw, len, w, v, dmg, d: 0, once: new Set() });
}
function impact(a, at, r, { loud = 1, sound = 'king_slam' } = {}) {
  a.sfx(sound, { at, vol: loud }); a.run.shakeAt(at, .75 * loud, .5); a.fx.crack({ at, r: r * 1.8, glow: ROSE, life: 2.6 }); a.fx.decal({ at, r: r * .85, kind: 'crater', rock: IVORY, life: 5 }); a.fx.ring({ at, r: r * 1.9, color: '#efe2c8', kind: 'dust', life: .6 }); a.fx.ring({ at, r: r * 1.5, color: ROSE, kind: 'glow', life: .4 });
  a.fx.shards({ at, n: 12 + r * 3, colors: MARBLE, speed: 5 + r * 1.2, up: 6 + r * .5, size: .16 + r * .055, life: 1.3, r: r * .5 }); a.fx.puff({ at, n: 9, color: '#efe2c8', size: .5 + r * .1, up: 1.4, spread: r * .6, life: .9 });
}
/** a danger area that turns with him until shortly before the strike */
function mark(a, shape, s, { lock = .3, ...o } = {}) { const h = a.warn(shape, s, o); (a.marks = a.marks || []).push({ h, shape, till: a.t + s - lock }); return h; }
function follow(a, dt, turns = [], rate = 5) {
  const f = a.f, t = a.t; if (a.host && f.target && !f.target.dead) for (const [p, q] of turns) if (t >= p && t < q) hostOf(a).face(f, f.target, rate, dt);
  for (const m of a.marks || []) if (t < m.till) { const q = origin(m.shape, f, 1, {}); m.h.move(P.set(q.x, a.ground(q.x, q.z), q.z), q.yaw); }
}
const ends = {};
/** the point of his chisel in the space of its bone */
function tipOf(b) {
  const key = b.def.model; if (ends[key]) return ends[key]; const m = b.rig.meshes.find(q => q.isSkinnedMesh), i = m.skeleton.bones.findIndex(q => (q.userData.name || q.name) === 'chisel'), g = m.geometry.attributes, v = new V3(), best = new V3();
  for (let k = 0; k < g.position.count; k++) if (g.skinIndex.getX(k) === i && g.skinWeight.getX(k) > .5) { v.fromBufferAttribute(g.position, k).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[i]); if (v.lengthSq() > best.lengthSq()) best.copy(v); } return ends[key] = best.x || best.y || best.z ? best : best.set(0, -7, 0);
}
const tipAt = (b, k = 1, o = new V3()) => b.bones.chisel.localToWorld(o.copy(tipOf(b)).multiplyScalar(k));
/** light behind the blade while it cuts */
function ribbon(a, on = true) { a.tr?.stop(); a.tr = on ? a.fx.trail({ base: () => tipAt(a.f, .3), tip: () => tipAt(a.f), color: '#ff9dbd', core: '#fff6ea', life: .24 }) : null; }
function cut(a, from, to, { r = 10.4, up = 1.5, tilt = 0, vol = 1 } = {}) { a.fx.slash({ at: a.pt(1, 0, up), yaw: a.f.yaw, r, w: r * .42, from, to, tilt, color: '#ffb3cc', core: '#ffffff', kind: 'steel', life: .42, sweep: .11 }); a.sfx('swing_l', { pitch: .6, vol }); a.shake(.22, .2); }
let stage = null;
/** turns a film a little round him until no lamp stands in the picture */
function clear(cam, b = stage) {
  const turn = (v, w) => { const s = Math.sin(w), c = Math.cos(w); return [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s]; }, y = b.yaw, out = v => { const q = turn(v, y); return [b.pos.x + q[0], b.pos.z + q[2]]; }, L = b.run.world.ground.solids.filter(q => q.r < 1 && Math.hypot(q.x - b.pos.x, q.z - b.pos.z) < 22); let best = cam, least = 1e9;
  for (const w of [0, 14, -14, 28, -28, 42, -42].map(q => q * RAD)) { const T = cam.map(k => [k[0], { ...k[1], at: turn(k[1].at, w), look: turn(k[1].look, w) }, k[2]]); let n = 0; for (const k of T) { const [ax, az] = out(k[1].at), [bx, bz] = out(k[1].look), dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; for (const q of L) { const u = clamp(((q.x - ax) * dx + (q.z - az) * dz) / l); if (Math.hypot(q.x - ax - dx * u, q.z - az - dz * u) < .5 + 1.4 * u) n++; } } if (n < least) { least = n; best = T; } }
  return best;
}
/** a film in the middle of the fight */
function film(a, cam, dur) { const r = a.run, b = a.f; cam = clear(cam, b); r.film = dur; for (const q of r.beans.values()) { q.stopMove(true); q.inv = Math.max(q.inv, dur + .8); } r.shots.clear(); r.cam.play(cam, dur, b.pos, b.yaw); }
/** one of [name, weight, data], seldom the same one twice */
function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && H.ready(b, q[0])).map(q => [q[0], q[1] * (d.last === q[0] ? .12 : 1), q[2]]); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; const k = b.hp / b.max; d.wait = lerp(.3, .85, k) + H.rand() * .45; return H.attack(b, q[0], q[2]); } return false;
}
/** a stone falls from the sky on p */
function drop(a, p, n, r = 2.7) {
  a.fx.warn({ at: p, circle: r, time: 1.15 }); a.after(.3, () => { const from = p.clone(); from.y += 25; a.shoot({ from, dir: new V3(0, -1, 0), speed: 29.4, r: 1, life: 2, model: rock(a, n % 6, 1.35), spin: 5, onEnd: q => land(a, spot(a, q.x, q.z), r, 17) }); });
}
function land(a, p, r, dmg) { a.hurt({ circle: r }, dmg, { at: p, kb: 7, up: 5 }); a.sfx('quake_s', { at: p }); a.run.shakeAt(p, .35, .3); a.fx.shards({ at: p, n: 14, colors: MARBLE, speed: 7, up: 6, size: .3, life: 1.1, r: r * .4 }); a.fx.ring({ at: p, r: r * 1.6, color: '#efe2c8', kind: 'dust', life: .5 }); a.fx.crack({ at: p, r: r * 1.5, life: 2 }); }
const heart = (a, x, z) => { if (a.host) a.run.pickups.drop('heart', x, z); };

/** every machine, every frame, in every phase */
function common(b, dt, a) {
  const d = b.data; d.time = (d.time || 0) + dt; stage = b;
  if (!d.rings) { d.rings = []; d.runs = []; d.pits = []; a.run.world.king('gone'); if (!b.formN) for (const n of ['slam', 'sweep', 'flick', 'grab', 'hurt']) mirrored(b.bank, n + '_L', n + '_R'); d.throne = b.pos.clone(); }
  d.rings = d.rings.filter(q => { q.r += q.v * dt; const k = clamp((q.max - q.r) / 7); if (k <= 0) { a.remove(q.m); return false; } q.m.scale.set(q.r, q.h * Math.min(1, q.r / 4) * k, q.r); if (k > .25) a.hurt({ ring: q.r - 1, w: 1 }, q.dmg, { at: q.at, y1: 1.05, once: q.once, kb: 5, up: 4 }); return true; });
  d.runs = d.runs.filter(q => { q.d += q.v * dt; const l = Math.min(q.d, 5), s = q.d - l; a.hurt({ line: l, w: q.w }, q.dmg, { at: P.set(q.at.x + Math.sin(q.yaw) * s, q.at.y, q.at.z + Math.cos(q.yaw) * s).clone(), yaw: q.yaw, once: q.once, kb: 5, up: 7 }); return q.d < q.len; });
  d.pits = d.pits.filter(q => { q.t += dt; const e = q.life - q.t; q.slab.position.y = e > .9 ? -Math.min(14, 13 * q.t * q.t) : -14 * (1 - smooth(1 - e / .9)); q.slab.rotation.set(q.tx * Math.min(1, -q.slab.position.y / 9), 0, q.tz * Math.min(1, -q.slab.position.y / 9)); if (e > 0) return true; a.remove(q.g); a.sfx('hit_stone', { at: q.at, pitch: .5 }); a.fx.ring({ at: q.at, r: q.r * 1.3, color: PINK, kind: 'glow', life: .4 }); return false; });
  shellTick(b, dt, a);
}
function pit(a, x, z, r, seed, life = 9) {
  const at = spot(a, x, z), m = pitModel(a, r, seed), u = rng(seed + 1); m.g.position.copy(at); a.add(m.g); a.f.data.pits.push({ ...m, at, x, z, r, t: 0, life, tx: (u() - .5) * 1.6, tz: (u() - .5) * 1.6 }); a.zone({ at, r: r * .92, life: life - .35, hole: true });
  const q = a.run.me?.safeAt; if (q) { const dx = q.x - x || .01, dz = q.z - z, l = Math.hypot(dx, dz); if (l < r + 1.4) { q.x = x + dx / l * (r + 1.4); q.z = z + dz / l * (r + 1.4); a.run.world.push(q, .6); } }
  a.sfx('king_crack', { at, vol: .7 }); a.fx.shards({ at, n: 18, colors: MARBLE, speed: 5, up: 6, size: .26, life: 1, r: r * .8 }); a.fx.puff({ at, n: 8, color: '#efe2c8', size: .6, spread: r, up: 1.2, life: .8 }); a.run.shakeAt(at, .4, .4);
}

// ---------- the statue: hands, fingers, the light between the stones ----------
const swap = n => n.replace(/([LR])(\d?)$/, (m, s, i) => (s === 'L' ? 'R' : 'L') + i);
/** the file holds the moves of his left hand, the right one does the same mirrored */
function mirrored(bank, from, to) {
  const c = bank.clips[from]; if (!c || bank.clips[to]) return; const N = bank.n, o = bank.names.map((n, i) => bank.index[swap(n)] ?? i), data = new Float32Array(c.data.length), scale = c.scale && new Float32Array(c.scale.length), ch = bank.index.chisel;
  for (let f = 0; f <= c.frames; f++) for (let i = 0; i < N; i++) { const s = (f * N + o[i]) * 7, t = (f * N + i) * 7, m = i === ch ? 1 : -1, d = c.data; data[t] = d[s]; data[t + 1] = d[s + 1] * m; data[t + 2] = d[s + 2] * m; data[t + 3] = d[s + 3]; data[t + 4] = d[s + 4] * m; data[t + 5] = d[s + 5]; data[t + 6] = d[s + 6]; if (scale) for (let k = 0; k < 3; k++) scale[(f * N + i) * 3 + k] = c.scale[(f * N + o[i]) * 3 + k]; }
  bank.clips[to] = { ...c, name: to, data, scale };
}
const eul = (x, y, z) => new Q4().setFromAxisAngle(Y, z * RAD).multiply(E.setFromAxisAngle(Z, -y * RAD)).multiply(E.setFromAxisAngle(X, x * RAD));
let joints = null;
/** the file holds only the first joint of every finger; the others bend with it */
function makeJoints() {
  const rest = n => { const o = assets.find('b_king1', n); o.updateWorldMatrix(true, false); return o.getWorldQuaternion(new Q4()); }; joints = { list: [], sho: {} };
  for (const s of 'LR') { const x = s === 'L' ? 1 : -1; for (const f of ['idx', 'mid', 'rin', 'pin', 'thu']) { const r = [rest('hand' + s), rest(f + s + 1), rest(f + s + 2), rest(f + s + 3)], th = f === 'thu'; joints.list.push({ n: f + s, r, inv: r.map(q => q.clone().invert()), th, full: th ? 2 * Math.acos(eul(16, -38 * x, 46 * x).w) : 78 * RAD, bend: th ? [k => eul(10 * k, -26 * k * x, 42 * k * x), k => eul(0, -10 * k * x, 46 * k * x)] : [k => D.setFromAxisAngle(X, k * 98 * RAD).clone(), k => D.setFromAxisAngle(X, k * 62 * RAD).clone()] }); }
    const o = assets.find('b_king1', 'shoulder' + s); joints.sho[s] = o.worldToLocal(new V3(7 * x, 16.2, -5.6)); }
}
function put(bone, p, q, e) { S.subVectors(q, p); const l = S.length(), w = S.dot(e) > .1 ? Math.max(.45, 1.15 - .05 * l) : .01; bone.position.copy(p); bone.quaternion.setFromUnitVectors(Y, S.multiplyScalar(1 / (l || 1))); bone.scale.set(w, w > .1 ? l : .01, w); }
function limbs(B) {
  if (!joints) makeJoints();
  for (const j of joints.list) { D.copy(j.r[0]).multiply(B[j.n + 1].quaternion).multiply(j.inv[1]); const k = clamp(j.th ? 2 * Math.acos(Math.min(1, Math.abs(D.w))) / j.full * (D.x * D.w < 0 ? -1 : 1) : 2 * Math.atan2(D.x * Math.sign(D.w || 1), Math.abs(D.w)) / j.full, -.3, 1.2); for (const i of [0, 1]) B[j.n + (i + 2)].quaternion.copy(j.inv[i + 1]).multiply(j.bend[i](k)).multiply(j.r[i + 2]); }
  for (const s of 'LR') {
    const [a1, a2, a3] = [1, 2, 3].map(i => B['arm' + s + i]), L = i => B['link' + s + i], e1 = P.set(0, 1, 0).applyQuaternion(a1.quaternion).clone(), e2 = P.set(0, 1, 0).applyQuaternion(a3.quaternion).clone(), at = (b, e, k) => b.position.clone().addScaledVector(e, k), sho = B.root.worldToLocal(B['shoulder' + s].localToWorld(joints.sho[s].clone()));
    put(L(1), sho, a1.position, e1); put(L(2), at(a1, e1, 5.9), at(a2, e1, -1.2), e1); put(L(3), at(a2, e2, 1.2), a3.position, e2); put(L(4), at(a3, e2, 5.6), B['clamp' + s].position, e2);
  }
}
const CHAIN = [['hand', '', 1], ['clamp', '', 1], ['arm', 3, .8], ['arm', 2, .5], ['arm', 1, .15]];
/** moves a hand (and what belongs to it) over the floor */
function shift(b, s, dx, dz) { for (const [n, i, k] of CHAIN) { const p = b.bones[n + s + i].position; p.x += dx * k; p.z += dz * k; } }
const reach = (t, dur) => smooth((t - .15) / .8) * (1 - smooth((t - dur + .95) / .8));
/** the middle of his palm (world) */
function palm(b, s, o = new V3()) { const h = b.bones['hand' + s]; Q.set(0, 1, 0).transformDirection(h.matrixWorld); return o.setFromMatrixPosition(h.matrixWorld).addScaledVector(Q, 3.6); }
/** where the attack goes: from the data of the host, or the place the clip was made for */
const goal = (a, x, z) => a.to = a.to || spot(a, a.data.x ?? a.f.pos.x + x, a.data.z ?? a.f.pos.z + z);
const both = (name, f) => ({ [name + 'L']: f('L', 1), [name + 'R']: f('R', -1) });
const low = b => b.hp < b.max * .55;

const STATUE = {
  ...both('slam', (s, x) => ({ clip: 'slam_' + s, dur: 4.4, cd: 1.5, fade: .2, at: [
    [0, a => { a.warn({ circle: 5.6 }, 1.2, { at: goal(a, 9 * x, 24) }); a.sfx('king_step', { at: a.to }); }], [.85, a => a.sfx('swing_l', { at: a.to, pitch: .5 })],
    [1.2, a => { a.hurt({ circle: 5.6 }, 30, { at: a.to, kb: 10, up: 7 }); impact(a, a.to, 5.6); if (low(a.f)) shock(a, a.to, { r: 5, max: 27 }); }]],
  pose(a, t) { const w = reach(t, 4.4), p = goal(a, 9 * x, 24); shift(a.f, s, (p.x - a.f.pos.x - 9 * x) * w, (p.z - a.f.pos.z - 24) * w); } })),
  ...both('sweep', (s, x) => ({ clip: 'sweep_' + s, dur: 5.1, cd: 6, fade: .2, at: [
    [0, a => { goal(a, 0, 25); a.r = clamp(Math.hypot(a.to.x - a.f.pos.x, a.to.z - a.f.pos.z), 15, 47); a.once = new Set(); a.warn({ arc: 146, r: a.r + 3.7, r0: a.r - 3.7 }, 1.2, { at: a.f.pos, yaw: 6 * x * RAD }); a.sfx('king_step'); }], [1.1, a => a.sfx('king_sweep', { at: a.to })], [2.6, a => { palm(a.f, s, P); a.run.shakeAt(P, .3, .3); a.sfx('king_step', { at: P }); }]],
  tick(a, t) { if (t < 1.2 || t > 2.24) return; const p = palm(a.f, s); p.y = a.ground(p.x, p.z); a.hurt({ circle: 4.3 }, 24, { at: p, once: a.once, kb: 13, up: 5 }); a.fx.puff({ at: p, n: 2, color: '#efe2c8', size: .8, up: 1.6, spread: 2.4, life: .7 }); a.fx.shards({ at: p, n: 2, colors: MARBLE, speed: 7, up: 5, size: .22, life: .8 }); },
  pose(a, t) { const w = reach(t, 5.1) * ((a.r || 25) / 25 - 1), h = a.f.bones['hand' + s].position; shift(a.f, s, h.x * w, h.z * w); } })),
  ...both('flick', (s, x) => { const T = [1.05, 1.55, 2.05], way = (a, i) => { if (!a.way) { const from = new V3(a.f.pos.x + 10.5 * x, a.f.pos.y + 3, a.f.pos.z + 16); a.way = (a.data.p || [[0, 44], [6, 40], [-6, 48]].map(p => [a.f.pos.x + p[0], a.f.pos.z + p[1]])).map(p => { const to = spot(a, p[0], p[1]), d = Math.hypot(to.x - from.x, to.z - from.z), time = Math.max(.6, d / 34); return { to, time, speed: d / time }; }); } return a.way[i % a.way.length]; };
    return { clip: 'flick_' + s, dur: 3, cd: 4, fade: .2, at: T.flatMap((t, i) => [[i * .3, a => { const w = way(a, i); a.warn({ circle: 2.9 }, t + w.time - i * .3, { at: w.to }); }], [t, a => {
      const w = way(a, i), from = a.bones['mid' + s + '3'].localToWorld(new V3(0, 1, 0)); a.sfx('punch', { at: from, pitch: .5 }); a.sfx('swing_l', { at: from, pitch: .8 }); a.fx.ring({ at: from, r: 3, color: PINK, kind: 'glow', life: .3, flat: true }); a.fx.shards({ at: from, n: 8, colors: MARBLE, speed: 8, up: 3, size: .22, life: .7 });
      a.shoot({ from, to: w.to, arc: .8, speed: Math.hypot(w.to.x - from.x, w.to.z - from.z) / w.time, r: 1.1, dmg: 15, kb: 7, model: rock(a, i, 1.4), spin: 9, onEnd: p => land(a, spot(a, p.x, p.z), 2.9, 16) }); }]]) }; }),
  ...both('grab', (s, x) => ({ clip: 'grab_' + s, dur: 3.9, cd: 9, fade: .2, at: [
    [0, a => { a.warn({ circle: 4.4 }, 1.5, { at: goal(a, 9 * x, 24), color: ROSE }); a.sfx('boss_warn', { at: a.to }); }], [1.45, a => { a.sfx('king_step', { at: a.to }); a.run.shakeAt(a.to, .4, .3); a.fx.ring({ at: a.to, r: 6, color: '#efe2c8', kind: 'dust', life: .5 }); }],
    [1.6, a => { if (a.hurt({ circle: 4.1 }, 12, { at: a.to, stun: 1.3, kb: 0 })) a.got = a.run.me; a.sfx('hit_stone', { at: a.to, pitch: .6 }); }], [2.15, a => { if (a.got) { a.got.hurt(10 * a.run.foeDmg, { sure: true, zone: true }); a.sfx('punch', { at: a.to, pitch: .7 }); } }], [2.75, a => letGo(a)]],
  pose(a, t) { const w = reach(t, 3.9), p = goal(a, 9 * x, 24); shift(a.f, s, (p.x - a.f.pos.x - 9 * x) * w, (p.z - a.f.pos.z - 24) * w); if (a.got) { a.f.obj.updateMatrixWorld(true); const h = palm(a.f, s); a.got.pos.set(h.x, h.y - 2.7, h.z); a.got.air = true; a.got.vy = 0; } }, end: a => letGo(a) })),
  clap: { clip: 'clap', dur: 4.3, cd: 9, fade: .2, at: [
    [0, a => { const p = goal(a, 0, 23); a.warn({ line: 60, w: 9 }, 1.33, { at: spot(a, p.x - 30, p.z), yaw: 90 * RAD }); a.warn({ line: 46, w: 7 }, 1.5, { at: spot(a, p.x, p.z + 4), yaw: 0 }); a.sfx('king_step', { at: p }); }], [1.1, a => a.sfx('king_sweep', { at: a.to, pitch: 1.3 })],
    [1.31, a => { a.hurt({ line: 60, w: 9 }, 28, { at: spot(a, a.to.x - 30, a.to.z), yaw: 90 * RAD, kb: 8, up: 8 }); impact(a, a.to, 5); a.sfx('thunder', { at: a.to }); const p = a.to.clone(); p.y += 3; a.fx.boom({ at: p, r: 4, kind: 'light', color: ROSE, color2: PINK, life: .5 }); a.fx.wave({ at: spot(a, a.to.x, a.to.z + 3), yaw: 0, len: 46, w: 7, h: 3, color: ROSE, core: '#fff1f6', kind: 'light', life: 1 }); a.f.data.runs.push({ at: spot(a, a.to.x, a.to.z + 3), yaw: 0, len: 46, w: 7, v: 46, dmg: 18, d: 0, once: new Set() }); }]],
  pose(a, t) { const w = reach(t, 4.3), p = goal(a, 0, 23); for (const s of 'LR') shift(a.f, s, (p.x - a.f.pos.x) * w, (p.z - a.f.pos.z - 23) * w); } },
  quake: { clip: 'quake', dur: 4.6, cd: 10, fade: .2, at: [
    [0, a => { a.fist = [-6, 6].map(x => spot(a, a.f.pos.x + x, a.f.pos.z + 15)); for (const p of a.fist) a.warn({ circle: 5.4 }, 1.53, { at: p }); a.sfx('king_roar', { vol: .7, pitch: 1.15 }); }],
    [1.533, a => { for (const p of a.fist) { a.hurt({ circle: 5.4 }, 30, { at: p, kb: 10, up: 8 }); impact(a, p, 5); } }], ...[1.55, 2.15, 2.75].map((t, i) => [t, a => { if (i > 1 && !low(a.f)) return; shock(a, spot(a, a.f.pos.x, a.f.pos.z + 15), { r: 5, max: 84, v: 18, h: 1.6, dmg: 14 }); if (i) { a.sfx('quake_l', { at: a.fist[0], vol: .6 }); a.run.shakeAt(a.fist[0], .3, .3); } }])] },
  carve: { clip: 'carve', dur: 4.9, cd: 9, fade: .25, at: [[0, a => { a.from = spot(a, goal(a, 0, 0).x, a.f.pos.z + 65); a.way = Math.PI; a.len = 58; line(a); }], ...LINE()], tick: lineTick, pose(a, t) { drag(a, t, goal(a, 0, 0).x - a.f.pos.x, 0); }, end: a => a.remove(a.cut) },
  carveSide: { clip: 'carve_side', dur: 4.9, cd: 9, fade: .25, at: [[0, a => { a.from = spot(a, a.f.pos.x - 32, goal(a, 0, 26).z); a.way = 90 * RAD; a.len = 65; line(a); }], ...LINE()], tick: lineTick, pose(a, t) { drag(a, t, 0, goal(a, 0, 26).z - a.f.pos.z - 26); }, end: a => a.remove(a.cut) },
  rain: { clip: 'roar', dur: 2.6, cd: 12, fade: .25, at: [[.8, a => { a.sfx('king_roar'); a.run.cam.shake(.5, 1); a.fx.ring({ at: spot(a, a.f.pos.x, a.f.pos.z + 6), r: 34, color: PINK, kind: 'glow', life: .9 }); }], ...Array.from({ length: 11 }, (_, i) => [.85 + i * .15, a => { const L = a.data.p || [[a.f.pos.x, a.f.pos.z + 32]], c = L[i % L.length], k = i < L.length ? 0 : 2.8 * Math.sqrt(i), w = i * 2.4; drop(a, spot(a, c[0] + Math.sin(w) * k, c[1] + Math.cos(w) * k), i); }])] },
  ...both('hurt', s => ({ clip: 'hurt_' + s, dur: 1.7, fade: .06 })),
  bow: { clip: 'bow', dur: 1.8, fade: .12, at: [[0, a => { a.sfx('king_roar', { pitch: 1.25 }); a.warn({ circle: 6 }, 1.13, { at: goal(a, 1, 21) }); }], [1.13, a => { a.hurt({ circle: 6 }, 14, { at: a.to, kb: 9, up: 5 }); impact(a, a.to, 6); a.fx.shards({ at: P.copy(a.to).setY(a.to.y + 2).clone(), n: 20, colors: [GOLD, '#fff0b8', ROSE], speed: 9, up: 7, size: .3, life: 1.2 }); }]], end: a => { if (a.host && whole(a)) hostOf(a).stun(a.f, 8); } },
  rise: { clip: 'rise', dur: 2.6, fade: .2, at: [[.2, a => a.sfx('king_wake')], [1.7, a => { a.sfx('king_roar'); a.run.cam.shake(.4, .6); for (const s of 'LR') { const p = palm(a.f, s); a.fx.boom({ at: p, r: 2.6, kind: 'light', color: GOLD, life: .5 }); } }]], end: a => { if (a.host) for (const s of 'LR') hostOf(a).mend(a.f, 'clamp' + s); } },
  phase: { clip: 'phase', dur: 5.1, fade: .55, at: [
    [0, a => { film(a, [[0, { at: [-9, 5, 34], look: [0, 15, 2], fov: 50 }], [1.5, { at: [-3, 15, 17], look: [0, 15.5, 2], fov: 46 }], [3.2, { at: [1.5, 15.5, 13], look: [0, 15.4, 1], fov: 40 }], [3.33, { at: [2, 9, 36], look: [0, 13, 2], fov: 60 }, 'cut'], [4.4, { at: [4, 4.5, 34], look: [0, 4, 15], fov: 56 }], [5.1, { at: [4.4, 3.4, 31], look: [0, 3, 19], fov: 46 }]], 5.3); a.sfx('king_roar', { pitch: .85 }); }],
    [1.55, a => { a.sfx('king_step'); a.run.cam.shake(.3, .3); }], ...[1.9, 2.3, 2.65, 2.95].map((t, i) => [t, a => { const p = a.pt(1.6, 0, 15); a.sfx('king_crack', { vol: .5 + i * .15 }); a.run.cam.shake(.25 + i * .1, .4); a.fx.shards({ at: p, n: 14 + i * 5, colors: [...MARBLE, ROSE], speed: 6, up: 3, size: .35, life: 1.4 }); a.fx.light({ at: a.pt(4, 0, 15), color: ROSE, power: 3 + i, r: 26, life: .5 }); }]),
    [3.33, a => { const p = a.pt(2, 0, 15); a.sfx('king_crack'); a.sfx('light'); a.sfx('king_slam', { pitch: .8 }); a.run.cam.shake(1, .9); a.fx.boom({ at: p, r: 9, kind: 'light', color: ROSE, color2: PINK, life: .9 }); a.fx.shards({ at: p, n: 70, colors: [...MARBLE, GOLD], speed: 19, up: 9, size: .7, life: 2.2, r: 3 }); a.fx.shards({ at: p, n: 30, colors: GLOW, speed: 14, up: 7, size: .3, life: 1.6, r: 2, glow: true }); a.fx.light({ at: a.pt(9, 0, 15), color: ROSE, power: 8, r: 60, life: .8 }); }],
    [3.5, a => { const p = a.pt(3, 0, 15), q = landing(a.f), t0 = a.f.data.time, f = () => { const u = clamp((a.f.data.time - t0) / 1.05); return R.lerpVectors(p, q, u).setY(lerp(p.y, q.y + 1.5, u) + 9 * u * (1 - u) * 1.6); }; a.fx.orb({ follow: f, r: 1.7, color: ROSE, life: 1.05 }); const tr = a.fx.trail({ base: () => f().clone().add(S.set(-1.1, 0, 0)), tip: () => f().clone().add(S.set(1.1, 0, 0)), color: ROSE, core: '#ffffff', life: .5 }); a.after(1.1, () => tr.stop()); a.sfx('magic_l'); }],
    [4.55, a => { const q = landing(a.f); impact(a, q, 7); a.sfx('quake_l', { at: q }); a.fx.pillar({ at: q, r: 2.6, h: 26, color: ROSE, life: 1 }); a.fx.puff({ at: q, n: 26, color: '#efe2c8', size: 1.6, spread: 4.5, up: 2.4, life: 1.5 }); a.run.cam.shake(.8, .6); }]],
  end(a) { const b = a.f, d = b.data; if (a.t < 3.3) return; d.out = true; leave(b, a); b.pos.copy(landing(b)); b.rig.root.visible = false; if (a.host && whole(a)) hostOf(a).nextForm(b); } },
};
function letGo(a) { const b = a.got; if (!b) return; a.got = null; b.air = true; b.vy = -3; }
const landing = b => new V3(b.data.throne.x, b.data.throne.y, b.data.throne.z + 19);
/** the hand with the chisel follows the line it draws */
function drag(a, t, dx, dz) { const w = smooth((t - .6) / .5) * (1 - smooth((t - 2.95) / .85)), p = a.bones.chisel.position; shift(a.f, 'R', dx * w, dz * w); if (t > .58 && t < 4) { p.x += dx * w; p.z += dz * w; } }
/** the cut of the giant chisel: it glows, then it breaks */
function line(a) { a.once = new Set(); a.cut = a.add(groove(a, a.len)); a.cut.position.copy(a.from); a.cut.rotation.y = a.way; a.warn({ line: a.len, w: 3.8 }, 1.55, { at: a.from, yaw: a.way, hold: 1.1 }); a.sfx('boss_warn', { at: a.from, pitch: .8 }); }
function LINE() {
  return [[1.5, a => { a.sfx('king_carve', { at: a.to }); a.run.cam.shake(.45, .4);}], [2.2, a => a.sfx('king_carve', { at: a.to, pitch: 1.15 })], [2.35, a => a.warn({ line: a.len, w: 7.6 }, 1.1, { at: a.from, yaw: a.way })],
    [3.45, a => { a.remove(a.cut); a.hurt({ line: a.len, w: 7.6 }, 26, { at: a.from, yaw: a.way, kb: 6, up: 9 }); a.sfx('king_crack', { at: a.to }); a.sfx('quake_l', { at: a.to }); a.run.cam.shake(.7, .6); for (const q of [-1.7, 1.7]) a.fx.spikes({ at: P.copy(a.from).add(S.set(Math.cos(a.way) * q, 0, -Math.sin(a.way) * q)).clone(), yaw: a.way, len: a.len, n: 20, h: 3.6, w: 1.5, kind: 'rock', color: IVORY, glow: q > 0 ? ROSE : undefined, speed: 220, life: .8 }); for (let i = 0; i < 6; i++) a.fx.shards({ at: P.copy(a.from).add(S.set(Math.sin(a.way), 0, Math.cos(a.way)).multiplyScalar((i + .5) * a.len / 6)).clone(), n: 9, colors: [...MARBLE, ROSE], speed: 6, up: 10, size: .3, life: 1.3 }); }]];
}
function lineTick(a, t) {
  if (t < 1.45 || t > 3.45) return; if (t > 2.75) { a.cut.geometry.setDrawRange(0, 1e6); return; } const p = tipAt(a.f), k = ((p.x - a.from.x) * Math.sin(a.way) + (p.z - a.from.z) * Math.cos(a.way)) / a.len, n = Math.round(clamp(k) * a.len / .9) * 12; p.y = a.ground(p.x, p.z); if (n > (a.far || 0)) { if (n - (a.last || 0) > 60) { a.last = n; a.fx.crack({ at: p.clone(), r: 3, w: .3, glow: ROSE, life: 1.5 }); } a.far = n; a.cut.geometry.setDrawRange(0, n); }
  a.hurt({ circle: 2.7 }, 24, { at: p, once: a.once, kb: 8, up: 6 }); a.fx.shards({ at: p, n: 3, colors: [GOLD, PINK, '#ffffff'], speed: 9, up: 8, size: .14, life: .5, glow: true }); a.fx.shards({ at: p, n: 1, colors: MARBLE, speed: 7, up: 6, size: .35, life: 1 }); a.fx.puff({ at: p, n: 1, color: '#efe2c8', size: .7, up: 1.5, spread: 1.2, life: .7 });
}

/** the empty statue stays in the throne: the arms fall, the head sinks, the light goes out */
function leave(b, a) {
  const d = b.data; if (d.shell) return; const rig = assets.rigged('b_king1', a.run.mat), g = new THREE.Group(), B = rig.bones; for (const n in B) { B[n].position.copy(b.bones[n].position); B[n].quaternion.copy(b.bones[n].quaternion); B[n].scale.copy(b.bones[n].scale); } g.add(rig.root); g.position.copy(d.throne); a.add(g);
  const fall = []; for (const s of 'LR') { const x = s === 'L' ? 1 : -1; for (let i = 1; i < 5; i++) B['link' + s + i].scale.setScalar(.01); for (const [n, y] of [['hand' + s, 1.7], ['clamp' + s, 2], ['arm' + s + 3, 2.2], ['arm' + s + 2, 2.1], ['arm' + s + 1, 2.4]]) fall.push({ o: B[n], y, v: new V3(x * (.4 + fall.length % 3 * .5), 1.5, 1 + fall.length % 2), w: new V3(.5 + fall.length % 3 * .25, 0, -.5 * x), hits: 0 }); }
  for (const n of ['eyeL', 'eyeR', 'heart']) B[n].scale.setScalar(.01); d.shell = { g, B, fall, t: 0, head: B.head.quaternion.clone(), neck: B.neck.quaternion.clone() };
}
function shellTick(b, dt, a) {
  const s = b.data.shell; if (!s) return; s.t += dt;
  if (s.end !== undefined) { s.end += dt; s.g.position.y = b.data.throne.y - 2.2 * s.end * s.end * s.end; s.g.rotation.x = .02 * s.end * s.end; return; }
  if (s.t > 4.5) return; const u = smooth((s.t - .2) / 1.3), k = 34 * u + 5 * Math.sin(Math.min(Math.PI, Math.max(0, s.t - 1.5) * 5)); s.B.neck.quaternion.copy(s.neck).multiply(D.setFromAxisAngle(X, k * .8 * RAD)); s.B.head.quaternion.copy(s.head).multiply(D.setFromAxisAngle(X, k * RAD));
  for (const q of s.fall) { if (q.hits > 2) continue; const p = q.o.position; q.v.y -= 21 * dt; p.addScaledVector(q.v, dt); q.o.quaternion.premultiply(D.setFromAxisAngle(R.copy(q.w).normalize(), q.w.length() * dt)); if (p.y < q.y && q.v.y < 0) { p.y = q.y; if (!q.hits++) { const at = s.g.localToWorld(p.clone()); at.y = b.data.throne.y; a.fx.puff({ at, n: 7, color: '#efe2c8', size: 1.1, spread: 2.4, up: 1.6, life: 1 }); a.fx.shards({ at, n: 9, colors: MARBLE, speed: 6, up: 5, size: .3, life: 1 }); a.sfx('king_step', { at }); } q.v.set(q.v.x * .3, -q.v.y * .22, q.v.z * .3); q.w.multiplyScalar(.3); } }
}

const statue = {
  model: 'b_king1', hp: 4700, r: 5, h: 26, body: false, music: 'king1', moves: STATUE,
  parts: [{ id: 'clampR', name: 'Right clamp', bone: 'clampR', at: [0, .9, 0], r: 2.4, hp: 800 }, { id: 'clampL', name: 'Left clamp', bone: 'clampL', at: [0, .9, 0], r: 2.4, hp: 800 }, ...[...'LR'].map(s => ({ id: 'hand' + s, bone: 'hand' + s, at: [0, 3.2, 0], r: 2.7, weak: .6 })), { id: 'crown', bone: 'head', at: [0, 2.2, 2.4], r: 3.2, weak: 2, on: b => b.stunT > 0 || b.atk === 'bow' && b.move?.t > 1.1 }],
  intro: { clip: 'intro', dur: 6.6, cam: [[0, { at: [0, 9, 74], look: [0, 13, 0], fov: 44 }], [1.9, { at: [5, 16, 30], look: [0, 20, 3], fov: 40 }], [3.1, { at: [3, 19, 21], look: [0, 21, 3], fov: 40 }], [3.4, { at: [-15, 2.2, 40], look: [0, 12, 4], fov: 58 }, 'cut'], [4.5, { at: [-13, 2.6, 37], look: [0, 13, 4], fov: 60 }], [6.6, { at: [0, 9, 62], look: [0, 12, 0], fov: 56 }]],
    at: [[1.35, a => a.sfx('king_wake')], [2.6, a => { a.sfx('king_step'); a.fx.shards({ at: a.pt(5, 0, 19), n: 24, colors: MARBLE, speed: 5, up: 1, size: .4, life: 2 }); }], [4.33, a => { for (const x of [-13, 13]) impact(a, spot(a, a.f.pos.x + x, a.f.pos.z + 13), 5); a.run.cam.shake(1, .7); }], [4.5, a => a.sfx('king_roar')]] },
  onEmpty: (b, H) => H.attack(b, 'phase'),
  onPartBreak(b, id, a) { const s = id.slice(-1), p = b.partPos(b.parts[id], new V3()); a.sfx('shatter_l', { at: p }); a.sfx('king_roar', { pitch: 1.3, vol: .8 }); a.fx.shards({ at: p, n: 34, colors: [GOLD, '#fff0b8', '#d98e22', ROSE], speed: 11, up: 7, size: .32, life: 1.4, r: 1.4 }); a.fx.boom({ at: p, r: 3, kind: 'light', color: GOLD, life: .5 }); if (a.host && b.move?.def !== STATUE.phase) hostOf(a).attack(b, 'hurt' + s); },
  think(b, dt, H) {
    const d = b.data, L = b.parts.clampL.broken, C = b.parts.clampR.broken; if (d.out) return; if (L && C) { d.bowed = !d.bowed; d.wait = .5; H.attack(b, d.bowed ? 'bow' : 'rise'); return; }
    if (!d.half && low(b)) { d.half = true; heart(b.actx, b.pos.x + 5, b.pos.z + 34); d.wait = .3; H.attack(b, 'rain', { p: H.beans().map(q => [q.pos.x, q.pos.z]) }); return; }
    if ((d.wait = (d.wait ?? .4) - dt) > 0) return; const B = H.beans(); if (!B.length) return; const t = B[H.rand() * B.length | 0], x = t.pos.x - b.pos.x, z = t.pos.z - b.pos.z, near = z < 51 && Math.abs(x) < 36;
    let s = x > 3 ? 'L' : x < -3 ? 'R' : H.rand() < .5 ? 'L' : 'R'; if ((L || C) && Math.abs(x) < 18 && H.rand() < .75) s = L ? 'R' : 'L'; const to = { x: b.pos.x + clamp(x, -34, 34), z: b.pos.z + clamp(z, 9, 50) }, fan = [[0, 0], [5.5, 2], [-5.5, -2]].map(p => [t.pos.x + p[0], t.pos.z + p[1]]);
    choose(b, H, near ? [['slam' + s, 3.4, to], ['sweep' + s, 2, to], ['grab' + s, 1.5, to], ['clap', z > 13 && z < 42 && Math.abs(x) < 20 ? 1.5 : 0, to], ['quake', 1.5], ['carve', 1, { x: to.x }], ['carveSide', z > 14 && z < 46 ? 1.1 : 0, { z: to.z }], ['flick' + s, .8, { p: fan }], ['rain', low(b) ? 1 : 0, { p: B.map(q => [q.pos.x, q.pos.z]) }]] : [['flick' + s, 3, { p: fan }], ['carve', 2.2, { x: to.x }], ['quake', 1.6], ['rain', 1.2, { p: B.map(q => [q.pos.x, q.pos.z]) }]]);
  },
  tick(b, dt, a) {
    common(b, dt, a); const d = b.data, B = b.bones; if (d.out) return; b.free = true; b.pos.copy(d.throne); b.y0 = d.throne.y; b.yaw = 0;
    for (const s of 'LR') { const p = b.parts['clamp' + s]; d['k' + s] = p.broken ? 0 : Math.min(1, (d['k' + s] ?? 1) + dt * 2.5); B['clamp' + s].scale.setScalar(Math.max(.01, d['k' + s])); } b.obj.updateMatrixWorld(true); limbs(B); b.obj.updateMatrixWorld(true);
    const me = a.run.me; if (me && !me.dead && b.st !== 'spawn') for (const s of 'LR') { const p = palm(b, s, P); if (p.y > b.y0 + 4) continue; const x = me.pos.x - p.x, z = me.pos.z - p.z, l = Math.hypot(x, z); if (l < 2.6 && l > .01) { me.pos.x += x / l * (2.6 - l); me.pos.z += z / l * (2.6 - l); } }
    if ((d.dust = (d.dust || 0) - dt) < 0) { d.dust = .5; const p = a.pt(3 + Math.random() * 3, (Math.random() - .5) * 16, 14 + Math.random() * 9); a.fx.shards({ at: p, n: 2, colors: MARBLE, speed: 1, up: 0, size: .16, life: 1.6 }); }
  },
};

// ---------- the knight ----------
/** hits, light and sound of one great cut */
const swing = (a, from, to, dmg = 24, o) => { cut(a, from, to, o); a.hurt({ arc: 190, r: 10 }, dmg, { kb: 7 }); };
const steps = [a => { const p = a.pt(-1.5, -2.2); a.fx.shards({ at: p, n: 1, colors: [GOLD, '#fff6da'], speed: 4, up: 3, size: .09, life: .4, glow: true }); }];
const lanes = [[0], [-24, 24], [-46, 0, 46]];
function strikes(T) {
  const at = [[.05, a => a.sfx('swing_l', { pitch: .8, vol: .5 })], [.7, a => { a.p = a.pt(5.8, -.84); a.y = a.f.yaw; a.sfx('hit_stone', { pitch: .6 }); a.fx.shards({ at: a.p, n: 12, colors: MARBLE, speed: 5, up: 5, size: .2, life: .8 }); a.shake(.25, .2); }]];
  T.forEach((t, i) => { at.push([i ? T[i - 1] + .02 : .5, a => { for (const w of lanes[i]) a.warn({ line: 40, w: 3.4 }, t - a.t, { at: a.p || a.pt(5.8, -.84), yaw: a.f.yaw + w * RAD }); }], [t, a => { a.sfx('hit_metal', { pitch: .5 }); a.sfx('king_crack', { vol: .9 }); a.shake(.6, .4); const p = a.p.clone(); p.y += 6.5; a.fx.boom({ at: p, r: 1.8, kind: 'light', color: GOLD, life: .35 }); for (const w of lanes[i]) crack(a, a.p, a.y + w * RAD); }]); }); return at;
}
const KNIGHT = {
  combo: { clip: 'combo', dur: 5, cd: 3, at: [
    [0, a => { mark(a, { arc: 190, r: 10, ahead: 2.4 }, 1); a.sfx('boss_warn', { vol: .5 }); }], [.9, a => { a.dash(2.6, .17); ribbon(a); }], [1, a => swing(a, -95, 95)], [1.2, a => { ribbon(a, false); mark(a, { arc: 190, r: 10, ahead: 2.4 }, .7); }],
    [1.8, a => { a.dash(2.6, .17); ribbon(a); }], [1.9, a => swing(a, 95, -95)], [2.1, a => { ribbon(a, false); mark(a, { line: 13.5, w: 4.4, ahead: 1.5 }, .93); }], [2.9, a => { a.dash(2.6, .13); ribbon(a); }],
    [3.03, a => { const p = a.pt(8.3); a.hurt({ line: 11.5, w: 4.4 }, 32, { kb: 9, up: 8 }); impact(a, p, 4.2); if (a.f.phase) shock(a, p, { r: 2, max: 21 }); ribbon(a, false); }]], tick(a, t, dt) { follow(a, dt, [[0, .72], [1.15, 1.6], [2.05, 2.72]], 5.5); }, end: a => ribbon(a, false) },
  leap: { clip: 'leap', dur: 3.6, cd: 4, at: [
    [0, a => { const p = goal(a, 0, 12), b = a.f; a.d = Math.hypot(p.x - b.pos.x, p.z - b.pos.z); a.w = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); a.warn({ circle: 6.4 }, 1.53, { at: p }); a.sfx('boss_warn'); }], [.8, a => { a.jump(clamp(a.d - 7, 0, 30), 7.5, .73, a.w); ribbon(a); a.sfx('wind_l'); a.fx.puff({ at: a.pt(), n: 10, color: '#efe2c8', size: .9, spread: 2.5, up: 1.2 }); }],
    [1.53, a => { a.hurt({ circle: 6.4 }, 34, { at: a.to, kb: 10, up: 9 }); impact(a, a.to, 6.4); shock(a, a.to, { r: 4, max: 30 }); ribbon(a, false); }]], tick(a, t, dt) { if (a.host && t < .78) hostOf(a).face(a.f, a.to, 6, dt); }, end: a => ribbon(a, false) },
  thrust: { clip: 'thrust', dur: 3, cd: 4, at: [
    [0, a => { mark(a, { line: 20.5, w: 3.8 }, 1, { lock: .22 }); a.sfx('boss_warn'); }], [.97, a => { a.p = a.pt(); a.dash(9, .18); ribbon(a); a.sfx('swing_l', { pitch: .75 }); a.fx.puff({ at: a.pt(-1.5), n: 9, color: '#efe2c8', size: .8, spread: 1.6, up: 1 }); }],
    [1.03, a => { a.hurt({ line: 20.5, w: 3.8 }, 30, { at: a.p, kb: 11, up: 4 }); a.shake(.5, .3); seam(a, a.p, a.f.yaw, 20, 150); a.fx.wave({ at: a.p, yaw: a.f.yaw, len: 20, w: 3.4, h: 1.7, color: ROSE, core: '#ffffff', kind: 'light', life: .22 }); }], [1.3, a => ribbon(a, false)]], tick(a, t, dt) { follow(a, dt, [[0, .78]], 6); }, end: a => ribbon(a, false) },
  spin: { clip: 'spin', dur: 4.2, cd: 7, at: [
    [0, a => { mark(a, { circle: 10.2 }, 1.02, { lock: 0 }); a.sfx('boss_warn'); }], [1, a => { ribbon(a); a.dash(9, 1.25); a.sfx('wind_l'); a.once = new Set(); }], ...[1.02, 1.33, 1.65, 1.97].map((t, i) => [t, a => { if (i === 2) a.once = new Set(); cut(a, -60 + i * 180, 130 + i * 180, { r: 9.8, vol: .8 }); a.fx.ring({ at: a.pt(), r: 11, color: '#efe2c8', kind: 'dust', life: .4 }); }]), [2.3, a => { ribbon(a, false); a.spun = true; }]],
    tick(a, t, dt) { follow(a, dt, [[0, .9]], 5); if (a.once && !a.spun) a.hurt({ circle: 9.8 }, 22, { once: a.once, kb: 9 }); }, end: a => ribbon(a, false) },
  crack: { clip: 'crack', dur: 3.4, cd: 4, at: strikes([1.47]), tick(a, t, dt) { follow(a, dt, [[0, .45]], 7); } },
  crack3: { clip: 'crack3', dur: 4.75, cd: 9, at: strikes([1.47, 2.13, 2.8]), tick(a, t, dt) { follow(a, dt, [[0, .45]], 7); } },
  guard: { clip: 'guard', dur: 2.8, cd: 8, at: [[.28, a => { a.guard(190, 2.05); a.sfx('e_shield'); a.wall = a.add(wallMesh(a)); a.fx.ring({ at: a.pt(1.5), r: 6, color: GOLD, kind: 'glow', life: .4 }); }], [2.33, a => a.remove(a.wall)]],
    tick(a, t, dt) { follow(a, dt, [[0, 2.3]], 1); if (a.wall) { const k = smooth((t - .28) / .16) * (1 - smooth((t - 2.15) / .18)); a.wall.position.copy(a.f.pos); a.wall.rotation.y = a.f.yaw; a.wall.scale.set(.7 + .3 * k, k * (1 + .12 * Math.sin(t * 21)), .7 + .3 * k); } }, end: a => { a.f.guardT = 0; if (a.wall) a.remove(a.wall); } },
  counter: { clip: 'counter', dur: 2.5, rate: .8, at: [[0, a => { mark(a, { arc: 200, r: 10.4 }, .63, { lock: .2 }); a.sfx('clang', { pitch: .6 }); a.fx.boom({ at: a.pt(2.4, 0, 4), r: 1.6, kind: 'light', color: GOLD, life: .35 }); }], [.5, a => ribbon(a)], [.63, a => swing(a, 95, -95, 28, { r: 10.8 })], [.85, a => ribbon(a, false)]], tick(a, t, dt) { follow(a, dt, [[0, .4]], 8); }, end: a => ribbon(a, false) },
  carve: { clip: 'carve', dur: 3.6, cd: 13, at: [
    [0, a => { a.p = (a.data.p || [[0, 9, 3.8], [-9, 3, 3.6], [9, 3, 3.6]].map(q => [a.f.pos.x + q[0], a.f.pos.z + q[1], q[2]])).map(q => ({ at: spot(a, q[0], q[1]), r: q[2] })); a.sfx('boss_warn'); }], [.73, a => { a.sfx('king_carve'); ribbon(a); for (const q of a.p) a.warn({ circle: q.r }, 2.15, { at: q.at, color: ROSE }); }], [1.95, a => ribbon(a, false)],
    [2.43, a => { impact(a, a.pt(1.4, -.3), 3.4); a.hurt({ circle: 4.5 }, 18, { kb: 9, up: 6 }); for (const q of a.p) a.fx.crack({ at: q.at, r: q.r, glow: ROSE, life: .5 }); }], [2.88, a => a.p.forEach((q, i) => pit(a, q.at.x, q.at.z, q.r, a.seed % 997 + i * 31))]], tick(a, t) { if (t > .73 && t < 1.92) { const p = tipAt(a.f); p.y = a.ground(p.x, p.z) + .1; a.fx.shards({ at: p, n: 3, colors: GLOW, speed: 6, up: 5, size: .12, life: .5, glow: true }); } }, end: a => ribbon(a, false) },
  back: { clip: 'back', dur: 1, cd: 5, at: [[.2, a => { a.jump(7, 1.5, .35, a.f.yaw + Math.PI); a.fx.puff({ at: a.pt(), n: 6, color: '#efe2c8', size: .7, spread: 2, up: 1 }); }], [.56, a => { a.sfx('king_step'); a.shake(.25, .2); }]] },
  roar: { clip: 'roar', dur: 2.6, at: [[.1, a => a.warn({ circle: 12 }, .7)], [.8, a => { a.sfx('king_roar'); a.hurt({ circle: 12 }, 8, { kb: 12, up: 4 }); a.shake(.7, .9); a.fx.ring({ at: a.pt(), r: 15, color: ROSE, kind: 'glow', life: .7 }); a.fx.ring({ at: a.pt(), r: 17, color: '#efe2c8', kind: 'dust', life: .9 }); }]] },
  phase: { clip: 'phase', dur: 4.4, fade: .2, at: [
    [0, a => { film(a, [[0, { at: [5.5, 2.4, 10.5], look: [0, 5.4, 0], fov: 50 }], [1.4, { at: [7, 1.8, 7], look: [0, 3.9, 0], fov: 48 }], [3.2, { at: [6.6, 2.6, 5], look: [0, 4.3, .6], fov: 46 }], [3.4, { at: [3, 3.2, 14], look: [0, 6, 0], fov: 54 }, 'cut'], [4.4, { at: [3.4, 3.4, 12.6], look: [0, 7.4, 0], fov: 50 }]], 4.6); a.sfx('king_crack'); }],
    [.16, a => { a.run.cam.shake(.5, .4); a.fx.shards({ at: a.pt(1.5, 0, 6.5), n: 26, colors: [...MARBLE, ROSE], speed: 9, up: 5, size: .3, life: 1.3 }); }], [1.15, a => { a.sfx('king_step'); a.run.cam.shake(.4, .3); a.fx.ring({ at: a.pt(), r: 7, color: '#efe2c8', kind: 'dust', life: .5 }); }], [1.9, a => a.sfx('king_crack', { vol: .6 })], [2.25, a => { a.sfx('king_slam', { vol: .7 }); a.run.cam.shake(.5, .4); a.fx.shards({ at: a.pt(1, 0, 5), n: 20, colors: [...MARBLE, ROSE], speed: 6, up: 5, size: .28, life: 1.2 }); }],
    ...[2.7, 2.95, 3.2].map((t, i) => [t, a => { a.sfx('bass', { pitch: 1 + i * .12 }); a.fx.light({ at: a.pt(2, 0, 6), color: ROSE, power: 3 + i * 1.5, r: 20, life: .3 }); a.run.cam.shake(.2 + i * .1, .25); }]),
    [3.4, a => { const p = a.pt(.6, 0, 6); a.sfx('king_crack'); a.sfx('light'); a.sfx('shatter_l'); a.run.cam.shake(1, .8); a.fx.boom({ at: p, r: 6, kind: 'light', color: ROSE, color2: PINK, life: .8 }); a.fx.shards({ at: p, n: 60, colors: [...MARBLE, GOLD], speed: 15, up: 8, size: .42, life: 2, r: 1.6 }); a.fx.shards({ at: p, n: 24, colors: GLOW, speed: 11, up: 7, size: .24, life: 1.5, glow: true }); a.fx.ring({ at: a.pt(), r: 26, color: ROSE, kind: 'glow', life: .9 }); a.fx.pillar({ at: a.pt(), r: 2.4, h: 30, color: ROSE, life: 1.1 }); }]],
  end(a) { if (a.t > 3 && a.host && whole(a)) { heart(a, a.f.pos.x + 7, a.f.pos.z + 5); hostOf(a).nextForm(a.f); } } },
};
/** keeps him from standing in the air above his own holes */
function dodgePits(b, H, dt) { for (const q of b.data.pits) { const x = b.pos.x - q.x, z = b.pos.z - q.z, l = Math.hypot(x, z) || 1, m = q.r + 2 - l; if (m > 0) { b.pos.x += x / l * Math.min(m, dt * 9); b.pos.z += z / l * Math.min(m, dt * 9); } } }
/** pieces of the floor that he will cut out: one under every bean, the rest around */
function pieces(b, H, n) {
  const c = b.actx.run.world.regions[3].center, L = [], ok = (x, z, r) => Math.hypot(x - c.x, z - c.z) < 42 && Math.hypot(x - b.pos.x, z - b.pos.z) > r + 3.4 && L.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r + 1.6); for (const q of H.beans()) if (L.length < 3 && ok(q.pos.x, q.pos.z, 3.8)) L.push([q.pos.x, q.pos.z, 3.8]);
  const t = H.target(b)?.pos || b.pos; for (let i = 0; i < 40 && L.length < n; i++) { const w = H.rand() * TAU, k = 6 + H.rand() * 12, r = 3 + H.rand() * 1.2, x = t.x + Math.sin(w) * k, z = t.z + Math.cos(w) * k; if (ok(x, z, r)) L.push([x, z, r]); } return L.map(q => q.map(v => Math.round(v * 100) / 100));
}
const knight = {
  model: 'b_king2', hp: 5200, r: 2, h: 10, speed: 3.04, accel: 4, music: 'king2', camera: .42, moves: KNIGHT, body: true, parts: [], phases: [.5], colors: [ROSE, GOLD, IVORY],
  intro: { clip: 'intro', dur: 5.6, cam: [[0, { at: [3.6, 1.5, 9], look: [0, 2.6, 0], fov: 42 }], [1.9, { at: [2.2, 2, 7], look: [0, 4.2, .4], fov: 40 }], [3, { at: [-3.4, 1.2, 9.5], look: [0, 5.8, 0], fov: 50 }], [4.3, { at: [-6, 1.6, 15], look: [0, 5.6, 0], fov: 54 }], [5.6, { at: [0, 5.5, 23], look: [0, 4.6, 0], fov: 56 }]],
    at: [[1.45, a => a.sfx('king_wake', { pitch: 1.2 })], [3, a => { a.sfx('king_step'); a.shake(.3, .3); }], [3.6, a => { a.sfx('hit_metal', { pitch: .6 }); a.fx.shards({ at: a.pt(2.5, -1), n: 16, colors: MARBLE, speed: 6, up: 6, size: .22, life: 1 }); }], [4.32, a => ribbon(a)], [4.4, a => { cut(a, -95, 95); a.fx.ring({ at: a.pt(), r: 16, color: '#efe2c8', kind: 'dust', life: .8 }); a.fx.wave({ at: a.pt(2), yaw: a.f.yaw, len: 14, w: 14, h: 1.6, color: ROSE, core: '#ffffff', kind: 'light', life: .4 }); }], [4.7, a => { ribbon(a, false); a.sfx('king_roar', { vol: .6, pitch: 1.2 }); }]] },
  onEmpty: (b, H) => H.attack(b, 'phase'),
  onPhase(b, n, a) { if (a.host) b.data.next = ['roar']; },
  onBlock(b, a) { if (b.guardT > 0) { b.guardT = 0; b.actx.run.foes.H.attack(b, 'counter'); } },
  think(b, dt, H) {
    const d = b.data, t = H.target(b), g = H.dist(b), k = b.hp / b.max; dodgePits(b, H, dt); if (!t) return; if (d.next) { const n = d.next; d.next = null; H.attack(b, ...n); return; }
    const to = { x: t.pos.x, z: t.pos.z }, off = Math.abs(H.angle(b)); if ((d.wait = (d.wait ?? .5) - dt) > 0 || off > .7 && g > 9) { H.chase(b, { stop: 4, speed: 1.35, turn: 3.6 }); return; }
    if (choose(b, H, [['combo', g < 12.5 && off < 1 ? 3 : 0], ['spin', g < 11 ? off > 1.4 ? 5 : 1.5 : 0], ['thrust', g > 6 && g < 20 ? 2 : 0], ['leap', g > 9 && g < 36 ? 2.4 : .5, to], ['crack', g > 7 ? 1.7 : .3], ['crack3', k < .75 && g > 6 ? 1.7 : 0], ['guard', g < 13 ? 1.7 : 0], ['carve', d.pits.length ? 0 : 1.7, { p: pieces(b, H, k < .5 ? 6 : 4) }], ['back', g < 6 ? 1.3 : 0]])) { if (d.last === 'back') d.next = [H.rand() < .5 ? 'thrust' : 'crack']; } else H.chase(b, { stop: 4, speed: 1.35, turn: 3.6 });
  },
  tick(b, dt, a) {
    b.free = false; common(b, dt, a); const e = b.anim.low.top, d = b.data; if (e?.clip.name === 'move') { const n = Math.floor(e.t / .85); if (n !== d.foot) { d.foot = n; a.sfx('king_step', { vol: .5 }); a.shake(.12, .15); a.fx.puff({ at: a.pt(1.4, n % 2 ? -.9 : .9), n: 3, color: '#efe2c8', size: .45, spread: .8, up: .7, life: .5 }); } const p = tipAt(b); a.fx.shards({ at: p, n: 1, colors: [GOLD, '#fff6da'], speed: 4, up: 3, size: .09, life: .4, glow: true }); }
  },
};

// ---------- the heart ----------
const PLATES = ['pCL', 'pCR', 'pAB', 'pAR', 'pSL', 'pSR', 'pSQ', 'pUA', 'pFA', 'pTL', 'pGL', 'pTR', 'pGR', 'pBK', 'pBR', 'pCW', 'pEL', 'pFL'], SLOW = .85, z85 = t => t / SLOW;
// how far the plates are away from their places, for every clip [time, metres]
const FAR = {
  idle: [[0, .16]], move: [[0, .28]], stun: [[0, .55]], rise: [[0, .5], [1.1, .16]], hurl: [[0, .2], [.9, -.3], [1.1, .9], [1.6, .2]], flurry: [[0, .2], [z85(.5), .2], [z85(1.45), .3], [z85(1.55), 1], [z85(1.8), .3], [z85(2.9), .55]], dash: [[0, 0], [.35, -.4], [.6, -.6], [.7, 1], [.96, .8], [1.2, 0]], throw: [[0, .2], [.4, .5], [2.5, .5], [2.6, 3], [3.2, .1]],
  burst: [[0, .2], [.45, -.7], [.95, -.9], [1.1, 8], [1.5, 7.5], [1.95, 5], [2.5, .1]], beat: [.9, 1.5, 2.1].flatMap((h, i) => [[h - .3, i ? .3 : -.3], [h - .1, -.7], [h, 2.2 + i * .6], [h + .28, .4]]), intro: [[0, 10], [.45, 9], [.8, 7], [1.45, 0], [2.35, .1], [2.6, 1.6], [3, 1.4], [3.4, .1]], die: [[0, .3], [.16, 2.4], [.9, .6], [3.3, .3], [8.6, .12]],
};
function key(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; }
/** the plates hang on springs: they lag behind when he dashes and swing back; thrown ones stick in the floor until he calls them */
function plates(b, dt, a) {
  const d = b.data, B = b.bones, name = b.film ? b.dead ? 'die' : 'intro' : b.move ? b.atk : b.stunT > 0 ? 'stun' : Math.hypot(b.vx, b.vz) > 1 ? 'move' : 'idle', t = b.film ? b.film.t : b.move ? b.move.t : 0, far = key(FAR[name] || FAR.idle, t), halo = name === 'throw' ? smooth((t - .25) / .5) * (1 - smooth((t - 2.5) / .3)) : 0, sink = name === 'die' ? clamp((t - 8.6) / 1.6) : 0;
  if (!d.plates || d.rig !== b.rig) { d.rig = b.rig; d.plates = PLATES.map(n => ({ o: B[n], p: new V3(), v: new V3(), q: new Q4(), new: true })); } dt = Math.min(dt, .05);
  d.plates.forEach((s, i) => {
    const o = s.o, up = o.parent, w = TAU * (d.time * .42 + .37 * i); up.getWorldQuaternion(E); const out = P.set(0, 1, 0).applyQuaternion(o.quaternion);
    Q.copy(o.position).addScaledVector(out, far * (.55 + .22 * (i % 3)) + .06 * Math.sin(w)); up.localToWorld(Q); Q.y += .05 * Math.cos(w); D.copy(E).multiply(o.quaternion).multiply(new Q4().setFromAxisAngle(X, far * 9 * RAD * (i % 2 ? 1 : -1))).multiply(new Q4().setFromAxisAngle(Z, far * 13 * RAD * (i % 3 ? 1 : -1)));
    if (halo > 0) { const h = i / PLATES.length * TAU + d.time * .5; R.set(Math.sin(h) * 3.7, 6.3 + Math.cos(h) * 3.7, -.95); b.obj.localToWorld(R); Q.lerp(R, halo); D.slerp(new Q4().setFromAxisAngle(Y, b.yaw).multiply(new Q4().setFromAxisAngle(Z, -h)), halo); }
    if (sink > 0) { const k = smooth(clamp(sink * 1.9 - i * .05)); R.copy(Q); b.obj.worldToLocal(R); R.set(R.x * 1.9 + (i % 2 ? .5 : -.5), .25, R.z * 1.6 + .9); b.obj.localToWorld(R); R.y = b.pos.y + .25; Q.lerp(R, k); }
    if (s.new) { s.p.copy(Q); s.q.copy(D); s.v.set(0, 0, 0); s.new = false; }
    if (s.fly) { const f = s.fly; f.t += dt; const u = clamp(f.t / f.T); s.p.lerpVectors(f.from, f.to, u); s.q.copy(f.q); if (u < 1) s.q.multiply(D.setFromAxisAngle(X, f.t * 16)); else if (!f.hit) { f.hit = true; a.hurt({ circle: 2.1 }, 15, { at: f.to, kb: 5 }); a.sfx('hit_stone', { at: f.to, vol: .5 }); a.fx.crack({ at: f.to, r: 2.4, glow: ROSE, life: 1.3 }); a.fx.shards({ at: f.to, n: 7, colors: [...MARBLE, ROSE], speed: 5, up: 4, size: .16, life: .7 }); a.run.shakeAt(f.to, .16, .15); } s.v.set(0, 0, 0); }
    else { const n = dt > .02 ? 2 : 1, h = dt / n; for (let j = 0; j < n; j++) { s.v.addScaledVector(R.subVectors(Q, s.p), 170 * h).multiplyScalar(Math.exp(-17 * h)); s.p.addScaledVector(s.v, h); } s.q.slerp(D, 1 - Math.pow(.58, dt * 30)); }
    o.position.copy(up.worldToLocal(R.copy(s.p))); o.quaternion.copy(E.invert()).multiply(s.q); if (s.k !== undefined) o.scale.setScalar(Math.max(.01, s.k));
  });
}
const lub = x => Math.exp(-((x - .08) ** 2) * 500) + .7 * Math.exp(-((x - .26) ** 2) * 420);
const HEART = {
  flurry: { clip: 'flurry', dur: z85(2.9), rate: SLOW, cd: 2, fade: .1, at: [
    [0, a => { mark(a, { arc: 210, r: 9.6, ahead: 2 }, z85(.567), { hold: .9, lock: .15 }); a.sfx('boss_warn'); }], ...[[.567, -95, 95], [.867, 95, -95], [1.167, -95, 95]].flatMap(([t, p, q]) => [[z85(t) - .1, a => { a.dash(2.6, .16); ribbon(a); }], [z85(t), a => { cut(a, p, q, { r: 9.8 }); a.hurt({ arc: 210, r: 9.6 }, 17, { kb: 5 }); }]]),
    [z85(1.533), a => { cut(a, 170, -10, { r: 10 }); cut(a, -10, -190, { r: 10 }); a.hurt({ circle: 9.6 }, 20, { kb: 8 }); }], [z85(1.6), a => mark(a, { line: 11.5, w: 4.4 }, z85(2.1) - a.t, { lock: .2 })], [z85(2.1), a => { a.hurt({ line: 11.5, w: 4.4 }, 28, { kb: 9, up: 8 }); impact(a, a.pt(7.6), 4); shock(a, a.pt(7.6), { r: 2, max: 24 }); ribbon(a, false); }], [z85(2.55), a => a.sfx('king_step', { pitch: 1.2 })]],
    tick(a, t, dt) { follow(a, dt, [[0, .55], [.75, .95], [1.1, 1.3], [1.85, 2.2]], 7); }, end: a => { ribbon(a, false); if (a.host && whole(a)) { a.f.data.tired = true; hostOf(a).stun(a.f, 3.3); } } },
  rise: { clip: 'rise', dur: 1.1, at: [[.3, a => a.sfx('king_wake', { pitch: 1.5, vol: .5 })]] },
  dash: { clip: 'dash', dur: 1.875, rate: .8, cd: 0, fade: .08, at: [
    [0, a => { mark(a, { line: 17, w: 4 }, .62, { lock: .16 }); a.sfx('boss_warn', { pitch: 1.2 }); a.once = new Set(); }], [.62, a => { a.fast = true; ribbon(a); a.dash(14, .31); a.sfx('wind_l', { pitch: 1.2 }); a.fx.puff({ at: a.pt(-1), n: 7, color: '#efe2c8', size: .7, spread: 1.6, up: 1 }); if (a.f.anim.bones.length <= 64) a.fx.ghost(a.f.obj, { color: ROSE, life: .5 }); }], [.95, a => { a.fast = false; }], [.98, a => { cut(a, -40, 100, { r: 9 }); a.hurt({ arc: 200, r: 8.8 }, 18, { kb: 6 }); }], [1.2, a => ribbon(a, false)]],
    tick(a, t, dt) { follow(a, dt, [[0, .5]], 9); if (a.fast) a.hurt({ line: 5, w: 4 }, 22, { once: a.once, kb: 9, up: 4 }); }, end: a => ribbon(a, false) },
  throw: { clip: 'throw', dur: 3.5, cd: 8, at: [
    [0, a => { const L = a.data.p || [[a.f.pos.x, a.f.pos.z + 12]]; a.p = PLATES.map((n, i) => { const c = L[i % L.length], j = i / L.length | 0, k = 2.95 * Math.sqrt(j), w = j * 2.4 + 1; return spot(a, c[0] + Math.sin(w) * k, c[1] + Math.cos(w) * k); }); a.sfx('magic_l'); }], ...PLATES.map((n, i) => [.3 + i * .03, a => a.warn({ circle: 2.1 }, 1.15 + i * .065 + .3 - a.t, { at: a.p[i] })]), [1.13, a => { a.sfx('king_roar', { pitch: 1.5, vol: .6 }); }],
    ...PLATES.map((n, i) => [1.15 + i * .065, a => { const s = a.f.data.plates?.[i]; if (!s) return; s.fly = { from: s.p.clone(), to: a.p[i], t: 0, T: .3, q: s.q.clone() }; a.sfx('swing_m', { pitch: 1 + i * .02, vol: .4 }); }]), ...PLATES.map((n, i) => [2.6 + i * .012, a => { const s = a.f.data.plates?.[i]; if (s?.fly) { s.fly = null; s.v.set(0, 9, 0); } }]), [2.6, a => a.sfx('magic_s', { pitch: .8 })]], tick(a, t, dt) { follow(a, dt, [[0, 1]], 6); }, end: a => { for (const s of a.f.data.plates || []) s.fly = null; } },
  burst: { clip: 'burst', dur: 3.1, rate: .9, cd: 7, at: [[0, a => { mark(a, { circle: 10.4 }, 1.11, { lock: 0 }); a.sfx('boss_warn'); }], [.4, a => a.sfx('dark')], [1.11, a => { a.hurt({ circle: 10.4 }, 27, { kb: 13, up: 7 }); a.sfx('king_crack'); a.sfx('light', { vol: .7 }); a.shake(.8, .5); a.fx.boom({ at: a.pt(0, 0, 4), r: 6.5, kind: 'light', color: ROSE, color2: PINK, life: .7 }); a.fx.ring({ at: a.pt(), r: 13, color: ROSE, kind: 'glow', life: .5 }); a.fx.shards({ at: a.pt(0, 0, 4), n: 26, colors: [...MARBLE, ROSE], speed: 15, up: 5, size: .26, life: 1 }); shock(a, a.pt(), { r: 6, max: 30 }); }]] },
  hurl: { clip: 'hurl', dur: 3.3, cd: 7, at: [[0, a => { mark(a, { line: 29, w: 3.6 }, 1.07, { lock: .25 }); a.sfx('boss_warn'); }], [1.05, a => { a.p = a.pt(); a.y = a.f.yaw; a.once = new Set(); a.go = true; ribbon(a); a.sfx('swing_l', { pitch: .9 }); }], [1.3, a => { a.go = false; ribbon(a, false); impact(a, spot(a, a.p.x + Math.sin(a.y) * 26, a.p.z + Math.cos(a.y) * 26), 3); a.warn({ line: 27, w: 3.6 }, .78, { at: a.p, yaw: a.y, color: ROSE }); }], [2.05, a => { a.once = new Set(); a.go = true; ribbon(a); a.sfx('swing_l', { pitch: 1.1 }); }], [2.34, a => { a.go = false; ribbon(a, false); a.sfx('hit_metal', { pitch: .8 }); }]],
    tick(a, t, dt) { follow(a, dt, [[0, .8]], 6); if (!a.go) return; const p = tipAt(a.f), l = clamp((p.x - a.p.x) * Math.sin(a.y) + (p.z - a.p.z) * Math.cos(a.y), 0, 28); a.hurt({ circle: 2.3 }, 24, { at: spot(a, a.p.x + Math.sin(a.y) * l, a.p.z + Math.cos(a.y) * l), once: a.once, kb: 8 }); }, end: a => ribbon(a, false) },
  beat: { clip: 'beat', dur: 3.2, cd: 9, at: [[0, a => { a.warn({ circle: 5 }, .9); a.sfx('dark', { vol: .7 }); }], ...[.9, 1.5, 2.1].map((t, i) => [t, a => { a.sfx('bass', { pitch: 1 + i * .1 }); a.shake(.4, .3); if (!i) a.hurt({ circle: 5 }, 16, { kb: 9 }); shock(a, a.pt(), { r: 3, max: 44, v: 17, h: 1.55 }); a.fx.light({ at: a.pt(1, 0, 5), color: ROSE, power: 4, r: 24, life: .3 }); a.fx.boom({ at: a.pt(.6, 0, 5.5), r: 1.8, kind: 'light', color: ROSE, life: .35 }); }])] },
};
/** he turns into light, from the feet to the crown; the heart goes last */
function fade(b, u, a) {
  const d = b.data, y = b.pos.y + u * 5.4, name = o => o.userData.name || o.name; d.gone = d.gone || {}; if (u <= 0) return;
  for (const n in b.bones) if (!d.gone[n] && n !== 'crown' && n !== 'chisel' && (u > 1 || n !== 'heart' && P.setFromMatrixPosition(b.bones[n].matrixWorld).y < y)) d.gone[n] = 1;
  for (const n in d.gone) if (!b.bones[n].children.some(c => b.bones[name(c)] && !(d.gone[name(c)] < .01))) b.bones[n].scale.setScalar(d.gone[n] = Math.max(.001, d.gone[n] - .08));
  if (u < 1) a.fx.shards({ at: new V3(b.pos.x + (Math.random() - .5) * 4, y, b.pos.z + (Math.random() - .5) * 3), n: 3, colors: ['#fff8ea', ROSE, PINK, GOLD], speed: 1.4, up: 3.4, size: .16, life: 2.2, grav: -2.2, glow: true });
}
const FAREWELL = [[0, { at: [5, 2, 12.5], look: [0, 4.6, 0], fov: 46 }], [2.6, { at: [5.4, 1.6, 9.5], look: [0, 3.6, 0], fov: 44 }], [4.6, { at: [2.6, 1.5, 9.4], look: [0, 3.4, 0], fov: 42 }], [6.3, { at: [1.4, 2, 7], look: [0, 4.3, 0], fov: 38 }], [7.6, { at: [-3.6, 1.3, 7.4], look: [-1.2, 1.6, 1], fov: 42 }], [8.6, { at: [-4, 1.6, 9], look: [-.6, 2.4, 0], fov: 44 }], [10.4, { at: [0, 2.2, 11.5], look: [0, 3.4, 0], fov: 44 }], [12.7, { at: [0, 2, 12.5], look: [0, 3.8, 0], fov: 44 }], [14.6, { at: [0, 3, 18], look: [0, 10, 0], fov: 50 }]];
const soul = {
  model: 'b_king3', hp: 4000, r: 1.9, h: 9.5, speed: 7, accel: 7, music: 'king3', camera: .42, moves: HEART, body: true, colors: [ROSE, PINK, IVORY], parts: [{ id: 'heart', bone: 'heart', r: 1.7, weak: 2.2, on: b => b.stunT > 0 }],
  intro: { clip: 'intro', dur: 3.4, cam: [[0, { at: [3.4, 3.4, 12.6], look: [0, 7.4, 0], fov: 50 }], [.9, { at: [2.4, 2.4, 9], look: [0, 6, 0], fov: 46 }], [2.1, { at: [-2.2, 3, 8], look: [0, 6.2, 0], fov: 44 }], [3.4, { at: [0, 5, 19], look: [0, 4.6, 0], fov: 56 }]], at: [[0, a => { heart(a, a.f.pos.x - 7, a.f.pos.z + 5); }], [.8, a => { a.sfx('king_step'); a.shake(.4, .3); a.fx.ring({ at: a.pt(), r: 8, color: '#efe2c8', kind: 'dust', life: .5 }); }], [2.6, a => { a.sfx('king_roar', { pitch: 1.4 }); a.shake(.7, .7); a.fx.ring({ at: a.pt(), r: 20, color: ROSE, kind: 'glow', life: .7 }); }]] },
  outro: { clip: 'die', dur: 14.6, get cam() { return clear(FAREWELL); },
    at: [[0, a => { a.sfx('king_crack'); a.f.data.rings.forEach(q => { q.max = 0; }); }], [.9, a => { a.sfx('king_step'); a.shake(.3, .3); }], [1.95, a => { a.sfx('king_fall'); a.shake(.4, .4); a.fx.puff({ at: a.pt(1), n: 8, color: '#efe2c8', size: .7, spread: 2.5, up: .8, life: 1 }); }], [3.3, a => a.sfx('king_step', { vol: .6, pitch: .8 })], [7.05, a => { a.sfx('hit_metal', { pitch: .8, vol: .7 }); a.fx.shards({ at: a.pt(3.2, .85), n: 6, colors: [GOLD, '#fff0b8'], speed: 3, up: 2, size: .1, life: .7 }); }],
      [8.05, a => { a.sfx('clang', { pitch: .5 }); a.sfx('king_step', { vol: .6 }); a.fx.puff({ at: a.pt(2.4, -1.6), n: 5, color: '#efe2c8', size: .4, spread: 1.4, up: .5, life: .7 }); }], ...[8.8, 9.1, 9.5, 9.9].map(t => [t, a => a.sfx('hit_stone', { vol: .3, pitch: .8 })]), [10.5, a => { a.sfx('light'); a.fx.light({ at: a.pt(1, 0, 3), color: PINK, power: 4, r: 26, life: 2.4 }); if (a.f.data.shell) { a.f.data.shell.end = 0; a.sfx('king_fall', { vol: .8 }); } }],
      [12.6, a => { const p = a.pt(.6, 0, 3.5), t0 = a.f.data.time; a.fx.orb({ follow: () => p.clone().setY(p.y + 2.6 * (a.f.data.time - t0) ** 2), r: .75, color: ROSE, life: 1.9 }); a.fx.pillar({ at: a.pt(), r: .6, h: 40, color: PINK, core: '#ffffff', life: 1.8 }); a.fx.ring({ at: a.pt(), r: 14, color: PINK, kind: 'glow', life: 1.2 }); a.sfx('magic_l', { pitch: 1.2 }); }]] },
  think(b, dt, H) {
    const d = b.data, t = H.target(b), g = H.dist(b), k = b.hp / b.max; dodgePits(b, H, dt); if (!t) return; if (d.tired) { d.tired = false; d.wait = .2; H.attack(b, 'rise'); return; } if (d.chain?.length) { H.attack(b, d.chain.shift()); return; }
    if ((d.wait = (d.wait ?? .3) - dt) > 0) { H.chase(b, { stop: 5, strafe: Math.sin(d.time * .7) > 0 ? .7 : -.7, turn: 7 }); return; }
    const to = { p: H.beans().map(q => [q.pos.x, q.pos.z]) }; if (choose(b, H, g > 10 ? [['dash', 3.2], ['throw', 2, to], ['hurl', g < 27 ? 1.7 : .4], ['beat', 1.4]] : [['flurry', 3], ['burst', 1.8], ['beat', 1], ['dash', .8], ['throw', .8, to]])) { if (d.last === 'dash') d.chain = k < .5 ? ['dash', 'dash', 'flurry'] : ['dash', 'flurry']; } else H.chase(b, { stop: 4, turn: 7 });
  },
  tick(b, dt, a) {
    b.free = false; common(b, dt, a); const d = b.data, dying = b.dead ? b.film?.t ?? 14 : 0, hz = dying ? Math.max(0, .95 - dying * .075) : 1.15 + .9 * (1 - b.hp / b.max); d.beat = (d.beat || 0) + dt * hz; const h = b.move?.def === HEART.beat ? key([.9, 1.5, 2.1].flatMap(t => [[t - .12, 0], [t, 2.2], [t + .25, 0]]), b.move.t) : lub(d.beat % 1); b.bones.heart.scale.setScalar(1 + .15 * h * (dying > 10 ? 0 : 1));
    if (dying > 9) (d.plates || []).forEach((s, i) => { const k = 1 - smooth((dying - 10.3 - i * .1) / .5); if (k < .8 && !s.lit) { s.lit = true; a.fx.shards({ at: s.p.clone(), n: 5, colors: ['#fff8ea', PINK, GOLD], speed: 1, up: 2.6, size: .15, life: 1.8, grav: -2, glow: true }); } s.k = k; }); plates(b, dt, a); if (dying > 10.6) fade(b, (dying - 10.6) / 2.1, a);
    if ((d.spark = (d.spark || 0) - dt) < 0 && dying < 10) { d.spark = .16; a.fx.shards({ at: b.bones.heart.getWorldPosition(new V3()), n: 1, colors: GLOW, speed: 1.6, up: 2, size: .1, life: 1, grav: -1, glow: true }); }
  },
};

export default {
  id: 'king', name: 'THE UNFINISHED KING', title: 'He never got done with himself', place: 'throne', yaw: 0, model: 'b_king1', files: ['b_king2', 'b_king3'], camera: .55, colors: [ROSE, GOLD, IVORY, '#2a3a8c'], ...statue,
  forms: [{}, { ...knight, name: 'THE KNIGHT-KING', title: 'Cut out of his own chest' }, { ...soul, name: 'THE HEART', title: 'What he never dared to finish' }],
};
