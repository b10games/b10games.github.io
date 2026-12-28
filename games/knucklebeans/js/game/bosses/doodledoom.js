// DOODLEDOOM, the Dawn Breaker (SPEC 8): a vain giant rooster, the first boss. What he teaches: walk out of the red, jump over what runs along the ground, stand in the gaps - and be cheeky.
// Cheeky means: right under his beak nobody hears the crow, and there his glowing throat can be hit (he chokes); his eggs can be sent back to him; after the big peck and the dive his beak is stuck.
import * as THREE from 'three';
import { origin } from '../moves.js';
import { clamp, lerp, rng, smooth, RAD, TAU } from '../../core/util.js';

export const hostOf = a => a.run.foes.H, spot = (a, x, z) => new V3(x, a.ground(x, z), z), r2 = v => Math.round(v * 100) / 100;
const V3 = THREE.Vector3, P = new V3(), Q = new V3(), M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), CORAL = '#ff6656', PEACH = '#ffb38f', GOLD = '#ffc83d', SUN = '#ffe15a', TEAL = '#16a99c', MINT = '#7ff0d8', NAVY = '#2b3d9c', DUST = '#e9d8b0';
const PLUME = [TEAL, '#4fdcc0', NAVY, '#4c68d6', '#ffb52c', '#ff8a48'], SOIL = ['#8a6b4c', '#c9a877', '#6fbf62', '#a8845c'];

// ---------- things made here ----------
/** triangles [p, q, r, colour, kind of surface] to a geometry in the look of the game */
export function build(tris) {
  const pos = [], col = [], c = new THREE.Color(); for (const [p, q, r, k, m = 1] of tris) { c.set(k); for (const v of [p, q, r]) { pos.push(...v); col.push(c.r, c.g, c.b, m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); return g;
}
const geos = {};
/** a crest that runs over the ground, radius 1, height 1: a whole ring, or a piece of `deg` degrees whose ends run out */
function crest(a, deg, [c0, c1, c2]) {
  const key = deg + c0; if (!geos[key]) {
    const n = Math.max(8, Math.round(deg / 6)), all = deg >= 360, r = rng(deg + 5), h = Array.from({ length: n + 1 }, (_, i) => (i % 2 ? 1 : .5) * (.8 + .35 * r()) * (all ? 1 : Math.min(1, Math.min(i, n - i) / 2.5))); if (all) h[n] = h[0]; const t = [], p = (i, k, y) => { const w = (i / n - .5) * deg * RAD; return [Math.sin(w) * k, y, Math.cos(w) * k]; };
    for (let i = 0; i < n; i++) { const j = i + 1, a0 = p(i, 1, 0), a1 = p(j, 1, 0), b0 = p(i, .985, h[i]), b1 = p(j, .985, h[j]), m0 = p(i, 1.012, h[i] * .5), m1 = p(j, 1.012, h[j] * .5), e0 = p(i, .90, 0), e1 = p(j, .90, 0); t.push([a0, a1, m1, c0, .4], [a0, m1, m0, c0, .4], [m0, m1, b1, c1, .3], [m0, b1, b0, c1, .3], [e1, e0, b0, c2, .4], [e1, b0, b1, c2, .4]); } geos[key] = build(t);
  }
  const m = new THREE.Mesh(geos[key], a.run.mat); m.frustumCulled = false; return m;
}
/** one ring of the crow: a jagged band that looks to +z, seen from both sides */
function ripple(a, k) {
  const key = 'rip' + k; if (!geos[key]) { const n = 20, t = [], C = k ? ['#ffb52c', '#ff8a48'] : [SUN, '#fff6c8'], p = (i, r) => { const w = i / n * TAU; return [Math.sin(w) * r, Math.cos(w) * r, 0]; }; for (let i = 0; i < n; i++) { const o0 = p(i, i % 2 ? 1.1 : .97), o1 = p(i + 1, i % 2 ? .97 : 1.1), i0 = p(i, .91), i1 = p(i + 1, .91); t.push([i0, o0, o1, C[0], .4], [i0, o1, i1, C[1], .4], [o1, o0, i0, C[0], .4], [i1, o1, i0, C[1], .4]); } geos[key] = build(t); }
  const m = new THREE.Mesh(geos[key], a.run.mat); m.frustumCulled = false; return m;
}
/** egg, feather, star: they lie in the file a thousand times too small */
export function prop(a, name, size = 1) { const g = a.prop(name), c = g.children[0]; if (c) { c.position.multiplyScalar(1000); c.scale.multiplyScalar(1000); } g.scale.setScalar(size); return g; }

// ---------- tools ----------
/** a danger area that turns with him until shortly before the strike */
export function mark(a, shape, s, { lock = .25, ...o } = {}) { const h = a.warn(shape, s, o); (a.marks = a.marks || []).push({ h, shape, till: a.t + s - lock }); return h; }
export function follow(a, dt, turns = [], rate = 5) {
  const f = a.f, t = a.t; if (a.host && f.target && !f.target.dead) for (const [p, q] of turns) if (t >= p && t < q) hostOf(a).face(f, f.target, rate, dt);
  for (const m of a.marks || []) if (t < m.till) { const q = origin(m.shape, f, 1, {}); m.h.move(P.set(q.x, a.ground(q.x, q.z), q.z), q.yaw); }
}
const bone = (b, n, o = new V3()) => b.bones[n].getWorldPosition(o), throatOn = b => b.move?.def === MOVES.crow && b.move.t > .45 && b.move.t < 2.62;
/** a wave that has to be jumped over: all around (deg 360) or in front of him */
export function surge(a, at, { yaw = 0, deg = 360, r = 1.5, max = 17, v = 13, h = 1.2, dmg = 16, cols = [GOLD, '#fff3c0', PEACH] } = {}) { const m = a.add(crest(a, deg, cols)); m.position.copy(at); m.rotation.y = yaw; m.scale.set(r, .01, r); a.f.data.surges.push({ m, at: at.clone(), yaw, deg, r, max, v, h, dmg, once: new Set() }); }
export function surges(b, dt, a) {
  const d = b.data; d.surges = d.surges.filter(q => { q.r += q.v * dt; const k = clamp((q.max - q.r) / 4); if (k <= 0 || b.dead) { a.remove(q.m); return false; } q.m.scale.set(q.r, q.h * Math.min(1, q.r / 3) * k, q.r); if (k > .3) a.hurt(q.deg >= 360 ? { ring: q.r - 1, w: 1 } : { arc: q.deg - 6, r: q.r, r0: q.r - 1 }, q.dmg, { at: q.at, yaw: q.yaw, y1: 1, once: q.once, kb: 6, up: 4 }); return true; });
}
/** the camera of a farewell keeps step with the clip: alone, the last blow is shown in slow motion, but the camera knows only real time */
export function inStep(a, t) { const F = a.run.cam?.film; if (F) F.t = t; }
/** in his films the camera may fly right through a bean: that bean is not drawn meanwhile (`on` false: all are back) */
export function seeThrough(b, on) { const H = b.data.hid = b.data.hid || new Set(), e = b.run.cam?.eye; for (const q of b.run.beans.values()) { const o = q.model?.obj; if (!o) continue; const near = on && e && Math.hypot(q.pos.x - e.x, q.pos.y + .9 - e.y, q.pos.z - e.z) < 2.3; if (near && o.visible) { o.visible = false; H.add(q); } else if (!near && H.delete(q) && q.act !== 'out') o.visible = true; } }
export function dust(a, at, r, n = 9) { a.fx.puff({ at, n, color: DUST, size: .35 + r * .09, up: 1.3, spread: r * .6, life: .7 }); }
function stuck(a, on) { const b = a.f; b.data.stuck = on; b.weakAll = on ? 1.35 : 1; }
/** feathers fly off him, just for the look */
const fluff = (a, at, n, speed = 6) => a.fx.shards({ at, n, colors: PLUME, speed, up: speed * .8, size: .2, life: 1.3, grav: 7, r: .8 });
function jab(a, r, dmg, ahead) {
  const p = a.pt(ahead); a.hurt({ circle: r, ahead }, dmg, { kb: 7, up: 4 }); a.fx.crack({ at: p, r: r * 1.1, color: '#6b5137', life: 1.6 }); a.fx.ring({ at: p, r: r * 1.35, color: DUST, kind: 'dust', life: .4 }); a.fx.shards({ at: p, n: 6 + r * 4, colors: SOIL, speed: 5 + r, up: 6, size: .15 + r * .03, life: .9 }); a.fx.hit({ at: p.setY(p.y + .3), size: r, kind: 'blunt' }); a.shake(.18 + r * .13, .25);
}
/** the fan of straight lines: feathers fly along them and stay in the ground */
function lines(a, n, step, s) { a.fan = Array.from({ length: n }, (_, i) => a.y0 + (i - (n - 1) / 2) * step * RAD); for (const yaw of a.fan) a.warn({ line: 17, w: .95 }, s, { at: a.pt(1.5), yaw }); }
function volley(a) {
  const d = a.f.data; a.shake(.25, .2); fluff(a, a.pt(1, 0, 3), 10); for (const yaw of a.fan) { const from = a.pt(1.5, 0, .75); a.fx.slash({ at: from, yaw, r: 1.6, w: .5, from: 30, to: -30, color: MINT, core: '#ffffff', kind: 'wind', life: .22 }); a.shoot({ from, yaw, speed: 42, r: .4, dmg: 18, kb: 5, life: 17 / 42, pierce: true, model: prop(a, 'feather', 1.15), onEnd: p => { const o = a.add(prop(a, 'feather', 1.15)), at = spot(a, p.x, p.z); o.position.copy(at).setY(at.y + .55); o.rotation.set(.75, yaw, 0, 'YXZ'); d.quills.push({ o, at, t: 0, life: a.long ? 9 : 1.3, by: a }); a.fx.shards({ at, n: 4, colors: SOIL, speed: 3, up: 4, size: .11, life: .5 }); } }); }
}
/** an egg lies there, trembles, and hatches - unless somebody hits it back to him */
function layEgg(a, x, z, n) {
  const d = a.f.data, at = spot(a, x, z), o = a.add(prop(a, 'egg', 1.05)), q = { n, o, at, t: 0, fly: 0, from: null }; o.position.copy(at).setY(at.y + .68); a.sfx('dd_egg', { at, vol: .5, pitch: .8 }); a.fx.ring({ at, r: 1.6, color: DUST, kind: 'dust', life: .35 }); a.fx.shards({ at, n: 5, colors: SOIL, speed: 3, up: 4, size: .12, life: .6 });
  q.target = { id: 'egg' + n, pos: at, r: .7, h: 1.5, hit: i => { if (!q.fly && !q.gone) a.send('egg', { n, by: i.bean?.id }); } }; a.f.targets.push(q.target); d.eggs.push(q); a.hurt({ circle: 1.1 }, 9, { at, kb: 5, up: 3 });
}
const off = (b, q) => { q.gone = true; const i = b.targets.indexOf(q.target); if (i >= 0) b.targets.splice(i, 1); };
function eggs(b, dt, a) {
  const d = b.data; d.eggs = d.eggs.filter(q => {
    q.t += dt; const o = q.o; if (q.gone) { a.remove(o); return false; }
    if (q.fly) { q.fly += dt / .5; bone(b, 'chest', Q); o.position.lerpVectors(q.from, Q, Math.min(1, q.fly)); o.position.y += Math.sin(Math.min(1, q.fly) * Math.PI) * 2.2; o.rotation.x += dt * 16; o.rotation.z += dt * 9; if (q.fly < 1) return true; crackOn(b, q, a); a.remove(o); return false; }
    const left = 3.5 - q.t, k = clamp(1 - left / 3.5), w = Math.sin(q.t * (9 + 22 * k)) * (.05 + .22 * k * k) * (q.t % .8 < .5 || k > .7 ? 1 : 0); o.rotation.set(w * .5, q.n * 1.7, w); o.position.y = q.at.y + .68 + Math.abs(w) * .35; if (left < 1.1 && !q.warned) { q.warned = true; a.fx.warn({ at: q.at, circle: 2.2, time: 1.1 }); a.sfx('e_fuse', { at: q.at, vol: .4 }); } if (left > 0) return true;
    off(b, q); a.remove(o); a.sfx('dd_egg', { at: q.at }); a.fx.boom({ at: P.copy(q.at).setY(q.at.y + .7), r: 1.7, kind: 'light', color: SUN, color2: '#fff1c4', life: .4 }); a.fx.shards({ at: P, n: 12, colors: ['#ffefc6', NAVY, GOLD], speed: 6, up: 5, size: .2, life: .9 }); a.hurt({ circle: 2.2 }, 12, { at: q.at, kb: 7, up: 4 }); if (a.host && !b.dead) { const H = hostOf(a); if (H.near(b, 60).length < 7) H.spawn('chipper', q.at.x, q.at.z, {}); } return false;
  });
}
/** his own egg in his face */
function crackOn(b, q, a) {
  const at = q.o.position.clone(); a.sfx('dd_egg', { at, pitch: .9 }); a.sfx('hit_heavy', { at }); a.fx.boom({ at, r: 2, kind: 'light', color: SUN, color2: '#fff1c4', life: .45 }); a.fx.shards({ at, n: 16, colors: ['#ffefc6', NAVY, GOLD, SUN], speed: 7, up: 5, size: .22, life: 1 }); fluff(a, at, 8); a.fx.num({ at: P.copy(at).setY(at.y + 1.6), text: 'RETURNED!', kind: 'info' }); a.shake(.35, .25); if (!a.host || b.dead) return;
  a.run.foes.apply(b, { dmg: b.max * .022, by: q.by }); const d = b.data; if (!b.dead && !b.ghosted && b.move?.def !== MOVES.choke && !d.stuck && (d.eggStun || 0) < a.run.time) { d.eggStun = a.run.time + 5; hostOf(a).stun(b, 1.7); }
}

// ---------- the attacks ----------
const peckAt = { circle: 1.9, ahead: 3.5 }, fanAt = [[.05, a => { a.y0 = a.f.yaw; lines(a, 5, 34, .92); a.sfx('boss_warn', { vol: .4 }); a.sfx('dd_gust', { vol: .35, pitch: 1.3 }); }], [.88, a => a.sfx('dd_feather')], [.97, volley], [1.04, a => lines(a, 4, 34, .89)], [1.84, a => a.sfx('dd_feather', { pitch: 1.12 })], [1.93, volley]], fanTurn = (a, t, dt) => follow(a, dt, [[2.1, 2.7]], 4);
const MOVES = {
  peck: { clip: 'peck', dur: 4.4, cd: 2, at: [
    [0, a => { mark(a, peckAt, .75); a.sfx('boss_warn', { vol: .4 }); }], [.67, a => a.sfx('dd_peck')], [.75, a => { jab(a, 1.9, 19, 3.5); mark(a, peckAt, .6); }], [1.27, a => a.sfx('dd_peck', { pitch: 1.08 })], [1.35, a => jab(a, 1.9, 19, 3.5)],
    [1.46, a => { mark(a, { circle: 3, ahead: 3.9 }, .84, { lock: .3 }); a.sfx('boss_warn', { vol: .5, pitch: .85 }); }], [2.2, a => a.sfx('dd_peck', { pitch: .7, vol: 1 })], [2.3, a => { jab(a, 3, 26, 3.9); a.sfx('quake_s', { pitch: 1.2 }); stuck(a, true); a.fx.puff({ at: a.pt(3.9), n: 8, color: DUST, size: .6, spread: 1.6, up: 1.5, life: .8 }); }],
    ...[2.86, 3.22, 3.58].map((t, i) => [t, a => { a.sfx('boing', { pitch: .8 + i * .12, vol: .45 }); a.fx.shards({ at: a.pt(3.8), n: 5, colors: SOIL, speed: 3.5, up: 5, size: .15, life: .7 }); fluff(a, a.pt(0, 0, 3), 2, 3); }]), [3.8, a => { stuck(a, false); a.sfx('boing', { pitch: .6 }); a.fx.shards({ at: a.pt(3.8), n: 16, colors: SOIL, speed: 5, up: 9, size: .22, life: 1 }); }]],
    tick(a, t, dt) { follow(a, dt, [[0, .5], [.78, 1.1], [1.46, 2.0]], 5.5); }, end: a => stuck(a, false) },
  crow: { clip: 'crow', dur: 4, cd: 9, at: [
    [0, a => { a.f.mend('throat'); a.side = a.data.side || 0; a.red = mark(a, { arc: a.side ? 150 : 76, r: 19, r0: 4 }, 1.36, { lock: .36 }); a.sfx('boss_warn', { vol: .5, pitch: 1.2 }); }], [.5, a => { a.glow = a.fx.orb?.({ follow: () => bone(a.f, 'throat', Q), r: .5, color: SUN, life: 2.2 }); a.fx.light({ at: bone(a.f, 'throat', Q), color: SUN, power: 2, r: 9, life: .8 }); }], [.64, a => a.sfx('dd_crow')],
    [1.28, a => a.red?.stop?.()], [1.3, a => { a.once = new Set(); a.y0 = a.f.yaw; a.next = 0; a.shake(.7, 1.2); a.fx.ring({ at: a.pt(2), r: 9, color: DUST, kind: 'dust', life: .6 }); }]],
    tick(a, t, dt) {
      follow(a, dt, [[0, 1.0]], 4.5); if (t < 1.3 || t > 2.55) return; const b = a.f; if (a.side) b.yaw = a.y0 + a.side * RAD * 37 * Math.sin(smooth((t - 1.3) / 1.2) * TAU * .75); if (t < 2.45) a.hurt({ arc: 76, r: 19, r0: 4 }, 23, { once: a.once, kb: 13, up: 4 });
      while (a.next < (t - 1.3) / .17 && a.next < 7) { const m = a.add(ripple(a, a.next % 2)), p = bone(b, 'jaw', new V3()); b.data.ripples.push({ m, x: b.pos.x, y: p.y, z: b.pos.z, yaw: b.yaw, d: 3 }); a.next++; }
    }, end: a => a.glow?.stop?.() },
  choke: { clip: 'choke', dur: 3.5, at: [
    [0, a => { a.f.weakAll = 1.5; a.f.data.dizzy = true; }], ...[.42, .8, 1.3].map((t, i) => [t, a => { const p = bone(a.f, 'jaw', new V3()); a.sfx('dd_crow', { pitch: 2.1 + i * .2, vol: .12 }); a.sfx('hit_soft', { pitch: .7 }); a.fx.puff({ at: p, n: 5, color: '#fff0b0', size: .35, dir: a.f.yaw, speed: 4, life: .6 }); if (i === 2) { a.fx.shards({ at: p, n: 18, colors: [SUN, '#fff6c8', GOLD], speed: 8, up: 4, dir: a.f.yaw, spread: .6, size: .18, life: 1, glow: true }); a.sfx('boing'); } }]), [3.05, a => { a.f.weakAll = 1; a.f.data.dizzy = false; }]], end: a => { a.f.weakAll = 1; a.f.data.dizzy = false; } },
  fan: { clip: 'fan', dur: 2.95, cd: 5, at: fanAt, tick: fanTurn },
  fan2: { clip: 'fan', dur: 4.4, cd: 7, at: [[0, a => { a.long = true; }], ...fanAt,   // and then they fly home
    [2.5, a => { a.sfx('magic_s', { pitch: .8 }); a.back = a.f.data.quills.filter(q => q.by === a); a.home = a.pt(0); for (const q of a.back) { q.hot = true; const x = a.home.x - q.at.x, z = a.home.z - q.at.z; q.len = Math.hypot(x, z); q.yaw = Math.atan2(x, z); a.warn({ line: Math.max(1, q.len - 1.5), w: .95 }, .95, { at: q.at, yaw: q.yaw, color: '#ff8a3c' }); } }],
    [3.45, a => { a.sfx('dd_feather', { pitch: .8 }); a.sfx('wind_s'); for (const q of a.back) { q.t = 99; a.shoot({ from: new V3(q.at.x, q.at.y + .75, q.at.z), yaw: q.yaw, speed: 36, r: .4, dmg: 16, kb: 4, life: Math.max(.05, (q.len - 1.2) / 36), pierce: true, through: true, model: prop(a, 'feather', 1.15), onEnd: () => {} }); } }], [3.85, a => { fluff(a, a.pt(0, 0, 3), 8, 4); a.sfx('swing_s'); }]], tick: fanTurn },
  gust: { clip: 'gust', dur: 3.9, cd: 7, at: [
    [.16, a => { a.dash(3.4, .32, a.f.yaw + Math.PI); a.sfx('dd_gust', { pitch: 1.2, vol: .6 }); dust(a, a.pt(), 2); }], [.34, a => { a.red = mark(a, { arc: 130, r: 10, r0: 1.5 }, .74, { lock: .2, color: '#ff8a3c' }); a.sfx('boss_warn', { vol: .4, pitch: 1.1 }); }],
    [1, a => a.red?.stop?.()], ...[1.02, 1.57, 2.12].flatMap((t, i) => [[t - .1, a => a.sfx('dd_gust', { pitch: 1 + i * .06 })], [t, a => { const at = a.pt(1); surge(a, at, { yaw: a.f.yaw, deg: 130, r: 1.6, max: 18, v: 14, h: 1.25, dmg: 16, cols: [TEAL, '#eafff8', MINT] }); a.shake(.3, .2); a.fx.wave({ at: a.pt(2), yaw: a.f.yaw, len: 9, w: 6, h: .9, color: '#d8fff4', kind: 'light', life: .4 }); dust(a, a.pt(2), 2.4, 6); fluff(a, a.pt(1, 0, 2.5), 5); }]]), [2.5, a => { a.f.weakAll = 1.25; }], [3.5, a => { a.f.weakAll = 1; }]],
    tick(a, t, dt) { follow(a, dt, [[.4, .9], [1.15, 1.45], [1.7, 2.0]], 4); }, end: a => { a.f.weakAll = 1; } },
  lay: { clip: 'lay', dur: 3.1, cd: 11, at: [[.3, a => a.sfx('roar_s', { pitch: 1.7, vol: .35 })], ...[.95, 1.25, 1.55].map((t, i) => [t, a => { a.data.p?.forEach((q, n) => { if (n % 3 !== i) return; const from = a.pt(-1.6, 0, 2.6), to = spot(a, q[0], q[1]), id = a.seed % 1e4 * 10 + n, l = Math.max(.5, Math.hypot(to.x - from.x, to.z - from.z)), sp = l / .85; a.fx.warn({ at: to, circle: 1.1, time: .85 }); a.shoot({ from, to, speed: sp, arc: 1.5, model: prop(a, 'egg', .95), spin: 9, onEnd: () => layEgg(a, to.x, to.z, id) }); }); a.sfx('dd_egg', { pitch: 1.1 + i * .12 }); fluff(a, a.pt(-1.7, 0, 2.6), 5, 5); }])] },
  tail: { clip: 'tail', dur: 2.2, cd: 4, at: [[0, a => { a.warn({ arc: 200, r: 5.4 }, .8, { yaw: a.f.yaw + Math.PI }); a.sfx('boss_warn', { vol: .35, pitch: 1.3 }); }], [.72, a => a.sfx('swing_l', { pitch: .9 })], [.8, a => { a.hurt({ arc: 200, r: 5.4 }, 19, { yaw: a.f.yaw + Math.PI, kb: 10, up: 4 }); for (const u of [1, 1.9]) a.fx.slash({ at: a.pt(0, 0, u), yaw: a.f.yaw + Math.PI, r: 5.3, w: 2, from: 95, to: -95, color: '#4c68d6', core: '#ffffff', kind: 'steel', life: .3 }); a.fx.ring({ at: a.pt(-1), r: 5, color: DUST, kind: 'dust', life: .4 }); a.shake(.3, .2); fluff(a, a.pt(-3, 0, 2), 9); }]] },
  dive: { clip: 'dive', dur: 5, cd: 9, fade: .2, at: [
    [0, a => { const b = a.f; a.to = spot(a, a.data.x ?? b.pos.x, a.data.z ?? b.pos.z); a.l = Math.hypot(a.to.x - b.pos.x, a.to.z - b.pos.z); a.w = a.l > .5 ? Math.atan2(a.to.x - b.pos.x, a.to.z - b.pos.z) : b.yaw; a.warn({ circle: 4.6 }, 1.95, { at: a.to }); a.sfx('boss_warn'); }],
    [.62, a => { a.sfx('dd_gust', { pitch: .85 }); a.shake(.35, .25); a.fx.ring({ at: a.pt(), r: 6, color: DUST, kind: 'dust', life: .5 }); dust(a, a.pt(), 3, 12); fluff(a, a.pt(0, 0, 3), 12); }], [.76, a => { const b = a.f; b.ghosted = true; b.solid = false; b.free = true; a.dash(a.l, .9, a.w); }],
    [1.3, a => { a.f.yaw = a.w; a.sfx('wind_l', { at: a.to, pitch: 1.2 }); a.fx.pillar({ at: a.to, r: .9, h: 26, color: SUN, life: .5 }); }], [1.84, a => { const b = a.f; b.pos.x = a.to.x; b.pos.z = a.to.z; b.dash = null; }],
    [1.95, a => { const b = a.f, p = a.to; ground(b, a); a.hurt({ circle: 4.6 }, 28, { at: p, kb: 10, up: 8 }); a.sfx('quake_l'); a.sfx('dd_peck', { pitch: .6 }); a.run.shakeAt(p, .85, .5); a.fx.crack({ at: p, r: 6, color: '#6b5137', glow: SUN, life: 2.4 }); a.fx.decal({ at: p, r: 3, kind: 'crater', life: 5 }); a.fx.ring({ at: p, r: 8, color: DUST, kind: 'dust', life: .6 }); a.fx.boom({ at: P.copy(p).setY(p.y + .8), r: 3.4, kind: 'light', color: SUN, color2: '#fff1c4', life: .5 }); a.fx.shards({ at: p, n: 26, colors: [...SOIL, ...PLUME], speed: 10, up: 9, size: .32, life: 1.3, r: 1.5 }); surge(a, p, { r: 3.4, max: 16, v: 11.5, h: 1.2, dmg: 16 }); stuck(a, true); }],
    [2.7, a => { if (a.host && a.data.n > 1 && !a.f.dead) { const t = hostOf(a).target(a.f); if (t) hostOf(a).attack(a.f, 'dive', { x: r2(t.pos.x), z: r2(t.pos.z), n: a.data.n - 1 }); } }], ...[3.0, 3.5].map(t => [t, a => a.sfx('boing', { pitch: .7, vol: .4 })]), [4.1, a => { stuck(a, false); a.sfx('boing', { pitch: .55 }); a.fx.shards({ at: a.pt(), n: 18, colors: SOIL, speed: 5, up: 9, size: .24, life: 1 }); }], [4.48, a => { a.shake(.2, .2); dust(a, a.pt(), 2, 6); }]],
    end: a => { ground(a.f, a); stuck(a, false); } },
  rage: { clip: 'rage', dur: 2.8, at: [[0, a => { a.sfx('dd_gust', { pitch: 1.4 }); fluff(a, a.pt(0, 0, 3.5), 14); }], ...[.4, .7, 1, 1.3].map((t, i) => [t, a => { const p = a.pt(.2, i % 2 ? -.9 : .9); a.sfx('quake_s', { vol: .5, pitch: 1.3 }); a.shake(.3, .2); dust(a, p, 1.4, 5); a.fx.crack({ at: p, r: 1.6, color: '#6b5137', life: 1 }); a.fx.puff({ at: a.pt(.6, 0, 6), n: 3, color: '#ffffff', size: .4, up: 2.4, spread: .5, life: .6 }); }]),
    [1.1, a => a.warn({ circle: 4.6 }, .9)], [2, a => { a.hurt({ circle: 4.6 }, 20, { kb: 9, up: 7 }); a.sfx('quake_l'); a.shake(.7, .4); a.fx.crack({ at: a.pt(), r: 6, color: '#6b5137', life: 2 }); a.fx.ring({ at: a.pt(), r: 7, color: DUST, kind: 'dust', life: .5 }); a.fx.shards({ at: a.pt(), n: 20, colors: SOIL, speed: 8, up: 8, size: .28, life: 1.1, r: 1.6 }); surge(a, a.pt(), { r: 3.4, max: 18, v: 12 }); }]] },
  ignite: { clip: 'ignite', dur: 3.4, at: [[.5, a => a.sfx('fire_on', { pitch: 1.2 })], [.7, a => a.warn({ circle: 5 }, .86)], [.92, a => a.sfx('dd_crow', { pitch: .92 })], ...[.9, 1.1, 1.3].map(t => [t, a => a.fx.shards({ at: bone(a.f, 'comb', new V3()), n: 8, colors: [SUN, GOLD, '#ff8a48'], speed: 4, up: 4, size: .14, life: .7, glow: true })]),
    [1.56, a => { const p = bone(a.f, 'comb', new V3()); a.f.data.blaze = true; a.hurt({ circle: 5 }, 18, { kb: 12, up: 5 }); a.sfx('fire_burst'); a.shake(.8, .8); a.fx.boom({ at: p, r: 3, kind: 'fire', life: .6 }); a.fx.pillar({ at: a.pt(), r: 1.4, h: 28, color: SUN, life: .6 }); a.fx.ring({ at: a.pt(), r: 14, color: GOLD, kind: 'glow', life: .7 }); a.fx.light({ at: p, color: SUN, power: 3, r: 26, life: .8 }); surge(a, a.pt(), { r: 3, max: 18, v: 12, cols: ['#ff8a48', SUN, GOLD] }); }], [2.15, a => surge(a, a.pt(), { r: 3, max: 18, v: 12, cols: ['#ff8a48', SUN, GOLD] })]] },
};
/** back from the sky */
function ground(b) { b.ghosted = false; b.solid = true; if (b.free) { b.free = false; b.run.world.push(b.pos, 1.6); b.pos.y = b.run.world.groundY(b.pos.x, b.pos.z); } }

// ---------- what he thinks (only on the host) ----------
function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && q[0] !== d.last && H.ready(b, q[0])); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = lerp(.3, .9, b.hp / b.max) + H.rand() * .45; return H.attack(b, q[0], q[2]); } return false;
}
function eggSpots(b, H, n) {
  const L = [], W = b.run.world, beans = H.beans(); for (let i = 0; i < n * 9 && L.length < n && beans.length; i++) { const t = beans[i % beans.length], w = H.rand() * TAU, k = 2.4 + H.rand() * 4, x = r2(t.pos.x + Math.sin(w) * k), z = r2(t.pos.z + Math.cos(w) * k); if (W.free(x, z, .9) && Math.hypot(x - b.pos.x, z - b.pos.z) > 4 && L.every(q => Math.hypot(q[0] - x, q[1] - z) > 2.6)) L.push([x, z]); } return L;
}

export default {
  id: 'doodledoom', name: 'DOODLEDOOM', title: 'The Dawn Breaker', model: 'b_doodledoom', hp: 3800, r: 2, h: 5.4, speed: 3.2, accel: 5, colors: [CORAL, GOLD, TEAL, NAVY], music: 'boss1', camera: .34, sfx: { hurt: 'hit_wood' }, phases: [.66, .33], moves: MOVES,
  parts: [{ id: 'throat', bone: 'throat', at: [0, 0, .35], r: 1.15, hp: 90, weak: 1.6, share: 1, show: false, on: throatOn }, { id: 'head', bone: 'head', r: 1.15, weak: 1.35, on: b => !!b.data.stuck }],
  intro: { clip: 'intro', dur: 4.8, cam: [[0, { at: [2.3, .5, 5.3], look: [0, 1.2, 0], fov: 46 }], [1.32, { at: [1.7, .5, 4.7], look: [0, .85, 0], fov: 40 }], [1.36, { at: [.7, .7, 5], look: [0, .8, .5], fov: 44 }, 'cut'], [2.05, { at: [.4, .65, 4.6], look: [0, .7, .5], fov: 41 }], [2.12, { at: [-3.6, 1.1, 13], look: [0, 3.8, 0], fov: 56 }, 'cut'], [2.75, { at: [-3.2, 1.1, 11.4], look: [0, 3.3, 0], fov: 54 }], [3.45, { at: [-1.9, 1.1, 8.6], look: [0, 5.1, .3], fov: 54 }], [4.8, { at: [0, 4, 15.5], look: [0, 3.2, 0], fov: 56 }]],
    at: [[.1, a => { a.sfx('light', { vol: .5, pitch: .8 }); a.fx.ring({ at: a.pt(), r: 7, color: '#ffe9a0', kind: 'glow', life: 1 }); }], ...[.3, .6, .9, 1.2].map(t => [t, a => { a.fx.light({ at: a.pt(0, 0, 1.2), color: SUN, power: 2, r: 14, life: .6 }); a.fx.shards({ at: a.pt(0, 0, .3), n: 5, colors: [SUN, '#fff6c8', PEACH], speed: 2, up: 3, size: .1, life: 1.2, grav: 1, r: 1.6, glow: true }); }]), [1.4, a => { a.sfx('boing', { pitch: 1.6, vol: .4 }); dust(a, a.pt(.6), 1, 4); }], [1.6, a => a.sfx('tick', { vol: .6 })], [1.8, a => a.sfx('tick', { vol: .6, pitch: .8 })],
      [2.1, a => { a.sfx('quake_l'); a.sfx('dd_gust'); a.shake(.8, .5); a.fx.crack({ at: a.pt(), r: 6, color: '#6b5137', life: 3 }); a.fx.ring({ at: a.pt(), r: 9, color: DUST, kind: 'dust', life: .6 }); a.fx.spikes({ at: a.pt(), r: 2.6, n: 9, h: 1.6, color: '#c9a877', kind: 'rock', life: 1.6 }); a.fx.shards({ at: a.pt(0, 0, .5), n: 40, colors: SOIL, speed: 10, up: 11, size: .34, life: 1.6, r: 1.6 }); fluff(a, a.pt(0, 0, 4), 24, 9); dust(a, a.pt(), 4, 14); }], [2.62, a => { a.sfx('quake_s'); a.shake(.5, .3); a.fx.ring({ at: a.pt(), r: 6, color: DUST, kind: 'dust', life: .5 }); dust(a, a.pt(), 3, 8); }], [2.76, a => a.sfx('dd_crow')],
      [3.42, a => { a.shake(.9, 1); a.fx.ring({ at: a.pt(), r: 16, color: GOLD, kind: 'glow', life: .8 }); a.fx.light({ at: a.pt(1, 0, 5), color: SUN, power: 2.5, r: 22, life: .8 }); fluff(a, a.pt(0, 0, 4), 14, 7); }], ...[3.42, 3.6, 3.78, 3.96].map((t, i) => [t, a => { const m = a.add(ripple(a, i % 2)); a.f.data.ripples.push({ m, x: a.f.pos.x, y: a.f.pos.y + 6, z: a.f.pos.z, yaw: a.f.yaw, d: 2.4, rise: 9 }); }])] },
  outro: { clip: 'die', dur: 5, tick(a, t) { inStep(a, t); a.f.data.film = t; }, cam: [[0, { at: [-3.4, 2.4, 13], look: [0, 3.4, 0], fov: 50 }], [.5, { at: [-1.2, 3.2, 11], look: [0, 4.4, 0], fov: 46 }], [.95, { at: [.6, 3.8, 9.6], look: [0, 5, 0], fov: 42 }], [1.75, { at: [1, 3.6, 9.8], look: [0, 4.8, 0], fov: 42 }], [2.15, { at: [1.8, 2.4, 13], look: [1.2, 2, 0], fov: 50 }], [2.9, { at: [2, 2.2, 12.4], look: [1.5, 1.4, .4], fov: 48 }], [2.94, { at: [2.2, .75, 5.6], look: [1.6, .55, .3], fov: 33 }, 'cut'], [3.55, { at: [2.3, .8, 5.4], look: [1.8, .55, .3], fov: 33 }], [4.15, { at: [3.4, 1.4, 8.4], look: [5, .5, .6], fov: 44 }], [5, { at: [3.4, 1.6, 9], look: [5, .5, .6], fov: 46 }]],
    at: [[.02, a => { a.sfx('hit_heavy'); fluff(a, a.pt(0, 0, 3.5), 26, 9); a.fx.boom({ at: a.pt(1.4, 0, 3.6), r: 1.5, kind: 'light', color: SUN, life: .3 }); }], [1.02, a => { a.sfx('dd_crow', { pitch: 2.3, vol: .35 }); a.fx.puff({ at: a.pt(2, 0, 4.9), n: 4, color: '#fff6d8', size: .22, dir: a.f.yaw, speed: 2, life: .7 }); }], [1.44, a => a.sfx('tick', { pitch: .7 })], [1.64, a => a.sfx('tick', { pitch: .9 })], [1.84, a => a.sfx('hit_wood', { pitch: .5, vol: .6 })],
      [2.16, a => { const p = a.pt(0, 3); a.sfx('quake_l', { pitch: 1.2 }); a.run.cam.shake(.6, .4); a.fx.ring({ at: p, r: 5, color: DUST, kind: 'dust', life: .45 }); dust(a, p, 3, 9); a.fx.crack({ at: p, r: 4, color: '#6b5137', life: 2 }); fluff(a, p, 10); }],
      [2.52, a => { const p = a.pt(0, 2.6, 1.4); a.sfx('shatter_l'); a.sfx('light', { pitch: 1.2 }); a.run.cam.shake(.7, .5); a.fx.boom({ at: p, r: 2.8, kind: 'light', color: SUN, color2: '#fff1c4', life: .45 }); for (const q of [1, 3, 5]) a.fx.shards({ at: a.pt(0, q, 1.4), n: 20, colors: [...PLUME, CORAL, GOLD], speed: 9, up: 8, size: .36, life: 1.7, r: 1 }); a.fx.ring({ at: p, r: 8, color: SUN, kind: 'glow', life: .5 }); }], [2.76, a => a.sfx('boing', { pitch: 1.7, vol: .6 })], [3.28, a => a.sfx('dd_crow', { pitch: 3, vol: .3 })], ...[3.55, 3.7, 3.85, 4].map(t => [t, a => { const p = bone(a.f, 'chick', new V3()); a.sfx('step', { at: p, pitch: 1.8 }); a.fx.puff({ at: p, n: 2, color: DUST, size: .2, life: .4, up: .8, spread: .2 }); }]), [4.12, a => { const p = bone(a.f, 'chick', new V3()); a.sfx('boing', { at: p, pitch: 2, vol: .4 }); a.fx.puff({ at: p, n: 9, color: DUST, size: .5, life: .6, up: 1.2, spread: .6 }); fluff(a, p, 6, 3); a.f.data.away = true; }]] },
  on: { egg(b, { n, by }, a) { const q = b.data.eggs?.find(e => e.n === n); if (!q || q.fly || q.gone) return; off(b, q); q.gone = false; q.by = by; q.fly = .001; q.from = q.o.position.clone(); a.sfx('hit_mid', { at: q.at }); a.sfx('boing', { at: q.at, pitch: 1.3 }); a.fx.hit({ at: q.from, size: 1.4, kind: 'blunt' }); a.fx.ring({ at: q.at, r: 2, color: SUN, kind: 'glow', life: .3 }); } },
  onPhase(b, n, a) { b.data.phase = n; if (a.host) b.data.next = n === 1 ? 'rage' : 'ignite'; },
  onPartBreak(b, id, a) { if (id !== 'throat') return; const p = bone(b, 'throat', new V3()); a.sfx('shatter_m', { at: p }); a.sfx('hit_crit', { at: p }); a.fx.boom({ at: p, r: 2.4, kind: 'light', color: SUN, color2: '#fff1c4', life: .5 }); a.fx.shards({ at: p, n: 26, colors: [SUN, '#fff6c8', GOLD], speed: 9, up: 5, size: .2, life: 1, glow: true }); a.fx.num({ at: P.copy(p).setY(p.y + 2.4), text: 'CHOKED!', kind: 'info' }); if (a.host && !b.dead) hostOf(a).attack(b, 'choke'); },
  think(b, dt, H) {
    const d = b.data, t = H.target(b); if (!t) return; if (d.next) { const n = d.next; d.next = null; H.attack(b, n); return; }
    const g = H.dist(b), off = Math.abs(H.angle(b)), n = H.beans().length, w = { stop: 1.5, turn: 4 }; if ((d.wait = (d.wait ?? .6) - dt) > 0 && !(off > 2 && g < 5)) { H.chase(b, w); return; }
    const ph = b.phase, side = H.rand() < .5 ? 1 : -1, eggs = (d.eggs || []).length, to = { x: r2(t.pos.x), z: r2(t.pos.z), n: ph > 1 ? 2 + (H.rand() < .5) : 1 };
    if (!choose(b, H, [['tail', off > 1.9 && g < 5.6 ? 9 : 0], ['peck', g < 6.4 && off < .9 ? 4 : 0], [ph ? 'fan2' : 'fan', off < .8 && g > 2.6 ? 2 : 0], ['crow', off < .9 && g < 17 ? 2.4 : 0, { side: ph > 1 ? side : 0 }], ['gust', off < 1 && g < 13 ? 1.7 : 0], ['lay', ph && eggs < 2 ? 2 : 0, ph && eggs < 2 ? { p: eggSpots(b, H, Math.min(8, 2 + n + (ph > 1))) } : null], ['dive', ph ? g > 8 ? 4 : 1.8 : g > 13 ? 1.5 : 0, to]])) H.chase(b, w);
  },
  tick(b, dt, a) {
    const d = b.data; if (!d.surges) { d.surges = []; d.ripples = []; d.quills = []; d.eggs = []; d.stars = []; b.rig.root.traverse(o => { if (['egg', 'feather', 'star'].includes(o.userData.name || o.name)) o.visible = false; }); }
    d.time = (d.time || 0) + dt; seeThrough(b, !!b.film); eggs(b, dt, a); if (b.dead && d.eggs.length) for (const q of d.eggs) { if (!q.gone) { off(b, q); a.fx.puff({ at: q.at, n: 6, color: '#ffefc6', size: .3, life: .5 }); } }
    surges(b, dt, a);
    d.ripples = d.ripples.filter(q => { q.d += dt * (q.rise ? 13 : 22); const k = clamp((q.rise ? 13 - q.d : 17 - q.d) / 6); if (k <= 0) { a.remove(q.m); return false; } const s = Math.sin(q.yaw), c = Math.cos(q.yaw), o = q.m; o.position.set(q.x + s * q.d, q.rise ? q.y + (q.d - 2.4) * .55 : lerp(q.y, a.ground(q.x, q.z) + 1.15, clamp(q.d / 9)), q.z + c * q.d); o.rotation.set(q.rise ? -.5 : 0, q.yaw, 0, 'YXZ'); const w = q.d * (q.rise ? .62 : .74) * (.35 + .65 * k); o.scale.set(w, q.rise ? w : Math.min(w, 1.5) * (.3 + .7 * k), 1); return true; });
    d.quills = d.quills.filter(q => { q.t += dt; if (q.t > 20 || b.dead) { a.remove(q.o); return false; } if (q.hot) q.o.rotation.z = Math.sin(d.time * 60) * .12; if (q.t > q.life) { a.fx.shards({ at: q.o.position, n: 4, colors: PLUME, speed: 2, up: 2, size: .12, life: .5 }); a.remove(q.o); return false; } return true; });
    const dizzy = !b.dead && (b.stunT > 0 || d.stuck || d.dizzy); d.dz = clamp((d.dz || 0) + (dizzy ? dt * 5 : -dt * 6)); if (d.dz > 0 && !d.stars.length) for (let i = 0; i < 3; i++) d.stars.push(a.add(prop(a, 'star', 1)));
    if (d.stars.length) { const p = bone(b, 'head', Q), up = b.def.r && b.move?.def === MOVES.dive ? 1.6 : 2.1; d.stars.forEach((o, i) => { const w = d.time * 3.6 + i * TAU / 3; o.visible = d.dz > .02; o.position.set(p.x + Math.sin(w) * 1.5, p.y + up + Math.sin(w * 2) * .18, p.z + Math.cos(w) * 1.5); o.rotation.y = d.time * 5 + i; o.scale.setScalar(1.25 * d.dz); }); }
    if (b.dead) { const r = b.bones.root, c = b.bones.chick; M0.compose(r.position, r.quaternion, r.scale).invert(); M1.compose(c.position, c.quaternion, c.scale).premultiply(M0).decompose(c.position, c.quaternion, c.scale); if (d.away) c.scale.setScalar(.001); b.obj.updateMatrixWorld(true); }   // the big one tips over with the root bone; the chick inside must not
    if (d.blaze) { if (!d.flame && !b.dead) d.flame = a.fx.flame({ follow: () => bone(b, 'comb', new V3()), r: .8, h: 1.7, color: '#ff8a2e', core: SUN, life: 1e6 }); if (b.dead && d.flame) { d.flame.stop(); d.flame = null; d.blaze = false; } if (b.move?.def !== MOVES.ignite) b.bones.blaze.scale.setScalar(1 + .07 * Math.sin(d.time * 9)); }
    const e = b.anim.low.top; if (e?.clip.name === 'move') { const n = Math.floor((e.t / .84) * 2 + .1); if (n !== d.foot) { d.foot = n; a.sfx('step', { pitch: .45, vol: .8 }); a.shake(.1, .12); a.fx.puff({ at: a.pt(.6, n % 2 ? .9 : -.9), n: 2, color: DUST, size: .3, spread: .4, up: .6, life: .4 }); } }
  },
  gone(b) { seeThrough(b, false); b.data.flame?.stop(); b.data.flame = null; },
};
