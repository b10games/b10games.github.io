// SNAPTRIO of Thornwater (MAPS 6): three flower heads on one bulb, and only one lunch. BITE snaps, SPIT has hay fever, SING sings everybody closer.
// The trick: every head has its own life. A beaten head sleeps for 13 seconds; when all three sleep at the same time the bulb opens and its heart can be hit.
// At half life the bulb pulls itself out of the ground and walks. Necks and legs are laid on curves here every frame: a head only knows what it wants (`h.w`), springs do the rest.
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { clamp, damp, lerp, smooth, easeOut, RAD, TAU } from '../../core/util.js';
import { hostOf, spot, r2, build, prop, dust, surge, surges, inStep, seeThrough } from './doodledoom.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), [A, B, C, D, E, F, G, K, U, S, W0] = Array.from({ length: 11 }, () => new V3()), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(), m0 = new THREE.Matrix4();
const IDS = ['bi', 'sp', 'si'], SEG = .84, N = 6, THIGH = 1.45, SHIN = 2.45, STAND = 1.75, SLEEP = 13, REACH = 15, LEG = [15, 75, 130, 188, 240, 310], SCALE = [30, 90, 150, 210, 270, 330], LEAF = [52, 131, 222, 308];
const PINK = '#ff4fa0', SUN = '#ffd84a', BLUE = '#8a8aff', LIME = '#c8ff5a', SOIL = ['#6b4e44', '#83624c', '#d9c79c', '#7fb06a'], PETALS = [PINK, '#ffb3d6', SUN, '#fff3b0', '#5558de', '#d9d8ff'];
// near / tall / down: where the head likes to be when a bean is near, when nobody is near, and when it sleeps (left, up, front)
const WHO = {
  bi: { name: 'BITE', col: PINK, skin: [PINK, '#d92f7c', '#ffb3d6', '#6b3a7b'], base: new V3(0, 2.3, .3), back: .7, near: [.1, 2.7, 3.7], tall: [.3, 4.3, 2.7], down: [2.7, .75, 3.3], lie: 1.2 },
  sp: { name: 'SPIT', col: SUN, skin: [SUN, '#eeaa2a', '#fff3b0', '#38966f'], base: new V3(.3, 2.3, -.1), back: .95, near: [2.9, 3.5, 2.3], tall: [2.9, 5.0, 1.3], down: [3.1, .8, -3.0], lie: -1.3 },
  si: { name: 'SING', col: BLUE, skin: ['#5558de', BLUE, '#d9d8ff', '#1d655a'], base: new V3(-.3, 2.3, -.15), back: .1, near: [-2.7, 3.3, 2.0], tall: [-2.6, 5.4, .8], down: [-4.2, .7, -.3], lie: 1.35 },
};
const awake = (b, id) => !b.parts[id]?.broken, all = b => IDS.every(i => awake(b, i)), none = b => !IDS.some(i => awake(b, i));

// ---------- tools ----------
export const out = (b, x, y, z, o = new V3()) => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw); return o.set(b.pos.x + x * c + z * s, b.pos.y + y, b.pos.z - x * s + z * c); };
export const into = (b, p, o) => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = p.x - b.pos.x, z = p.z - b.pos.z; return o.set(x * c - z * s, p.y - b.pos.y, x * s + z * c); };
export const alive = r => [...r.beans.values()].filter(q => q.hp > 0 && q.act !== 'down' && q.act !== 'out');
/** where the bean is that this attack is meant for (never further than the necks reach) */
function aim(a, o = new V3(), ahead = 0) {
  const b = a.f, q = a.run.beans.get(a.data.id) || b.data.beans[0], p = q && q.hp > 0 ? q.pos : null; o.set(p ? p.x + (q.vel?.x || 0) * ahead : a.data.x ?? b.pos.x, 0, p ? p.z + (q.vel?.z || 0) * ahead : a.data.z ?? b.pos.z + 6);
  const dx = o.x - b.pos.x, dz = o.z - b.pos.z, l = Math.hypot(dx, dz); if (l > REACH) o.set(b.pos.x + dx / l * REACH, 0, b.pos.z + dz / l * REACH); o.y = a.ground(o.x, o.z); return o;
}
function say(a, id, text, o) { const h = a.f.data.h[id]; a.fx.num({ at: A.copy(h.p).setY(h.p.y + (id === 'si' ? 2.9 : 2.1)), text, kind: 'info', size: 1.7, life: 1.15, top: '#ffffff', color: WHO[id].col, ...o }); a.sfx('sn_talk_' + id, { at: h.p, vol: .7 }); }
export const hint = (a, key, text, sub, o) => { const d = a.f.data; if (d[key]) return; d[key] = true; a.run.announce(text, { sub, color: '#fff3b0', color2: PINK, time: 2.2, ...o }); };
const crumbs = (a, at, r, n = 12) => { a.fx.crack({ at, r: r * 1.1, color: '#5b4a3a', life: 1.6 }); a.fx.ring({ at, r: r * 1.35, color: '#e2d3a8', kind: 'dust', life: .4 }); a.fx.shards({ at, n, colors: SOIL, speed: 6, up: 6, size: .2, life: .9, r: r * .4 }); };
const fluff = (a, at, id, n = 12, k = 1) => a.fx.shards({ at, n, colors: WHO[id].skin, speed: 6 * k, up: 6 * k, size: .24, life: 1.3, grav: 7, r: .7 });
export function film(a, cam, dur) { const r = a.run, b = a.f; r.film = dur; for (const q of r.beans.values()) { q.stopMove(true); q.inv = Math.max(q.inv, dur + .8); } r.shots.clear(); r.cam.play(cam, dur, b.pos, b.yaw); }
let star = null;
function stars(a, h, on) {
  if (on && !h.stars) { if (!star) { const t = [], p = (i, r) => { const w = i / 8 * TAU; return [Math.sin(w) * r, Math.cos(w) * r, 0]; }; for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const u = p(i, i % 2 ? .11 : .3), v = p(i + 1, i % 2 ? .3 : .11), m = [0, 0, .08 * s]; t.push(s > 0 ? [m, v, u, i % 2 ? '#ffe45c' : '#fff3b0', .3] : [m, u, v, i % 2 ? '#ffe45c' : '#fff3b0', .3]); } star = build(t); }
    h.stars = a.add(new THREE.Group()); for (let i = 0; i < 3; i++) h.stars.add(new THREE.Mesh(star, a.run.mat)); }
  if (!on && h.stars) { a.remove(h.stars); h.stars = null; }
  if (h.stars) { const T = a.f.data.time; h.stars.position.copy(h.p); h.stars.position.y += h.id === 'si' ? 1.9 : 1.6; h.stars.children.forEach((o, i) => { const w = T * 4 + i * TAU / 3; o.position.set(Math.sin(w) * 1.1, Math.sin(w * 2) * .1, Math.cos(w) * 1.1); o.rotation.y = w * 1.5; }); }
}

// ---------- the body ----------
function setup(b, a) {
  const d = b.data; Object.assign(d, { h: {}, time: 0, lift: 0, bob: 0, open: 0, openV: 0, sq: 0, sqV: 0, tilt: new V3(), n: 0, wait: .8, seeds: [], surges: [], notes: [], up: false, shock: 0, beans: [] });
  for (const id of IDS) d.h[id] = { id, p: out(b, ...WHO[id].tall), v: new V3(), f: new V3(Math.sin(b.yaw), 0, Math.cos(b.yaw)), side: new V3(1, 0, 0), c1: null, c2: new V3(), dn: 0, gulp: 9, kick: 0, roll: 0, jaw: 0, lid: 0, brow: 0, flare: 0, puff: 0, tongue: 0, w: { p: new V3(), at: new V3() } };
  d.legs = LEG.map((w, i) => { const y = b.yaw + (w + 10 * (-1) ** i) * RAD, p = new V3(b.pos.x + Math.sin(y) * 4.3, b.y0 - .75, b.pos.z + Math.cos(y) * 4.3); return { i, w: w * RAD, at: p, from: p.clone(), to: p.clone(), t: 1 }; });
  d.soil = a.add(prop(a, 'soil')); d.soil.position.copy(b.pos); d.soil.rotation.y = 1; return d;
}
/** what a head does when nobody tells it anything */
function rest(b, d, h, i) {
  const w = h.w, W = WHO[h.id], T = d.time, t = d.beans[i % (d.beans.length || 1)], s = t ? smooth((15 - Math.hypot(t.pos.x - b.pos.x, t.pos.z - b.pos.z)) / 6) : 0, y = d.lift * .3, bi = h.id === 'bi', sp = h.id === 'sp', mad = b.phase > 1 ? 1.5 : 1, u = T * mad;
  const x1 = bi ? Math.sin(u * 1.7) * .55 : sp ? Math.sin(u * 2.3) * .28 + Math.sin(u * 19) * .025 : Math.sin(u * .95) * .7, y1 = bi ? Math.abs(Math.sin(u * 2.9)) * .3 : sp ? Math.sin(u * 3.7) * .16 : Math.sin(u * 1.9) * .2, z1 = bi ? Math.sin(u * 1.1) * .35 : sp ? Math.cos(u * 1.9) * .2 : Math.cos(u * .95) * .3;
  out(b, lerp(W.tall[0], W.near[0], s) + x1, lerp(W.tall[1], W.near[1], s) + y + y1, lerp(W.tall[2], W.near[2], s) + z1, w.p); if (t) w.at.copy(t.pos).setY(t.pos.y + 1); else out(b, W.tall[0], 1, 14, w.at);
  const k = (T + i * 1.3) % 3.4, c = (T + 1) % 3.1; w.w = 5.5; w.z = .5; w.r = 7; w.low = 0; w.roll = bi ? .08 * Math.sin(u * 1.7) : sp ? -.14 + .08 * Math.sin(u * 2.3) : .16 * Math.sin(u * .95 + 2); w.lid = k < .13 ? 1 : 0; w.brow = 0; w.flare = .1 * Math.sin(T * 2 + i); w.puff = sp ? .12 + .1 * Math.sin(T * 5) : 0; w.tongue = bi && c > 1.6 && c < 2.3 ? .7 : 0;
  w.jaw = bi ? (c < .5 ? Math.abs(Math.sin(c * TAU * 2)) * .5 : .16) : sp ? 0 : .22 * Math.max(0, Math.sin(T * 1.3));
}
const asleep = (b, d, h) => { const w = h.w, W = WHO[h.id], left = SLEEP - h.dn, tw = left < 2.4 && d.open < .3 ? (1 - left / 2.4) * .22 : 0; out(b, W.down[0], 0, W.down[2], w.p); w.p.y = b.run.world.groundY(w.p.x, w.p.z) + W.down[1] + Math.sin(d.time * 1.6 + W.lie) * .07 + Math.abs(Math.sin(d.time * 21)) * tw; out(b, W.down[0] * 2.4, -.6, W.down[2] * 2.4, w.at); Object.assign(w, { w: 7, z: .42, r: 5, low: .7, roll: W.lie + Math.sin(d.time * 30) * tw * .5, jaw: .32 + .14 * Math.sin(d.time * 1.6), lid: 1, brow: -.6, flare: -.7, puff: 0, tongue: 1 }); };
/** one bone of a neck or a leg from p to q; `side` is the axis around which it bends */
export function stick(o, p, q, len, side, thick = 1) {
  C.subVectors(q, p); const l = C.length() || .01; C.divideScalar(l); D.crossVectors(side, C).normalize(); E.crossVectors(C, D); o.position.copy(p); o.quaternion.setFromRotationMatrix(m0.makeBasis(E, C, D)); o.scale.set(thick, l / len, thick);
}
const PT = Array.from({ length: 19 }, () => new V3()), LEN = new Float32Array(19), KN = Array.from({ length: N + 1 }, () => new V3());
function neck(b, d, h, dt) {
  const J = b.bones, W = WHO[h.id], w = h.w, s = Math.sin(b.yaw), c = Math.cos(b.yaw), k = 1 - Math.exp(-w.r * dt), kf = 1 - Math.exp(-15 * dt);
  // the head flies to where it wants to be
  const n = Math.max(1, Math.ceil(dt * w.w / .3)), e = dt / n; for (let i = 0; i < n; i++) { h.v.addScaledVector(A.subVectors(w.p, h.p), w.w * w.w * e).multiplyScalar(1 / (1 + 2 * w.z * w.w * e)); h.p.addScaledVector(h.v, e); }
  A.subVectors(w.at, h.p); if (A.lengthSq() > .01) h.f.lerp(A.normalize(), k).normalize(); for (const q of ['jaw', 'lid', 'brow', 'flare', 'puff', 'tongue', 'roll']) h[q] += (w[q] - h[q]) * (q === 'jaw' ? 1 - Math.exp(-30 * dt) : kf); h.kick *= Math.exp(-9 * dt); h.gulp += dt * 2.6;
  const P = into(b, h.p, F); G.set(h.f.x * c - h.f.z * s, h.f.y, h.f.x * s + h.f.z * c); U.copy(UP).addScaledVector(G, -G.y); if (U.lengthSq() < .03) U.set(-G.x, 0, -G.z).addScaledVector(UP, .2); U.normalize().applyQuaternion(q0.setFromAxisAngle(G, h.roll)); S.crossVectors(U, G);
  const o = J[h.id + 'h']; o.position.copy(P); o.quaternion.setFromRotationMatrix(m0.makeBasis(S, U, G)); if (h.id === 'si') K.copy(U).negate(); else K.copy(G).negate();
  // the curve: out of the bulb, into the head; its middle comes a little later
  const p0 = A.copy(W.base).applyQuaternion(J.bulb.quaternion).add(J.bulb.position), p3 = P.addScaledVector(K, W.back), L = p0.distanceTo(p3), l1 = Math.min(L * .5, 3.4) * (1 - w.low * .8);
  B.set(p3.x - p0.x, 0, p3.z - p0.z); const flat = B.length(); if (flat > .3) { B.divideScalar(flat); S.set(B.z, 0, -B.x); h.side.lerp(S, h.side.dot(S) < -.2 ? 1 : 1 - Math.exp(-12 * dt)).normalize(); }
  B.multiplyScalar(w.low * Math.min(L * .3, 3)).add(p0); B.y += l1 * .95; B.x += W.base.x * l1 * .9; B.z += W.base.z * l1 * .9; C.copy(p3).addScaledVector(K, Math.min(L * .42, 3)); if (w.low) C.y = lerp(C.y, .55, w.low); if (!h.c1) { h.c1 = B.clone(); h.c2.copy(C); } h.c1.lerp(B, 1 - Math.exp(-11 * dt)); h.c2.lerp(C, 1 - Math.exp(-20 * dt));
  LEN[0] = 0; for (let i = 0; i < 19; i++) { const t = i / 18, u = 1 - t; PT[i].copy(p0).multiplyScalar(u * u * u).addScaledVector(h.c1, 3 * u * u * t).addScaledVector(h.c2, 3 * u * t * t).addScaledVector(p3, t * t * t); if (i) LEN[i] = LEN[i - 1] + PT[i].distanceTo(PT[i - 1]); }
  for (let i = 0, j = 0; i <= N; i++) { const x = LEN[18] * i / N; while (j < 17 && LEN[j + 1] < x) j++; KN[i].lerpVectors(PT[j], PT[j + 1], clamp((x - LEN[j]) / (LEN[j + 1] - LEN[j] || 1))); }
  const thin = clamp(1 / Math.sqrt(LEN[18] / (SEG * N)), .66, 1.15); for (let i = 0; i < N; i++) { const g = (i / 5 - h.gulp) * 3.4; stick(J[h.id + (i + 1)], KN[i], KN[i + 1], SEG * .98, h.side, thin * (1 + .75 * Math.exp(-g * g))); }
  // the face
  const T = d.time, j = clamp(h.jaw, 0, 1.2);
  if (h.id === 'bi') { J.bi_u.rotation.set(.08 - j * .56, 0, 0); J.bi_j.rotation.set(j * .86 - .13, 0, 0); J.bi_t.rotation.set(h.tongue * .5 + Math.sin(T * 9) * .06 * j, h.tongue * .5, 0); J.bi_t.position.z += h.tongue * .5; J.bi_bL.rotation.set(0, 0, .22 * h.brow - .1 * Math.max(0, h.lid)); J.bi_bR.rotation.set(0, 0, -.22 * h.brow + .1 * Math.max(0, h.lid)); J.bi_bL.position.y -= .1 * h.lid; J.bi_bR.position.y -= .1 * h.lid; J.bi_e.scale.set(1, clamp(1 - h.lid, .08, 1.45), 1); const f = h.flare; J.bi_m.scale.set(1 + .24 * f, 1 + .24 * f, 1 - .28 * f); }
  else if (h.id === 'sp') { J.sp_l.scale.set(1, clamp(1 + h.lid * 1.15, .25, 2.2), 1); J.sp_e.scale.set(1, clamp(1 - Math.max(0, h.lid) * .3 - h.lid * .1, .3, 1.2), 1); J.sp_c.scale.set(1 + h.puff * .9, 1 + h.puff * .9, 1 + h.puff * .9); J.sp_t.scale.set(1 + .28 * j + .2 * h.kick, 1 + .28 * j + .2 * h.kick, 1 - .4 * h.kick + .1 * j); const f = h.flare; J.sp_p.scale.set(1 + .16 * f, 1 + .16 * f, 1 - .5 * f); J.sp_p.rotation.set(0, 0, .06 * Math.sin(T * 2.3)); }
  else { const q = clamp(-h.lid); J.si_l.scale.set(1, Math.max(.02, 1 - q), 1); J.si_e.scale.set(1, Math.max(.02, q), 1); J.si_m.scale.set(lerp(.8, 1.7, j), lerp(.3, 2.3, j), 1); J.si_r.scale.set(1 + .2 * h.flare, 1 - .6 * h.flare, 1 + .2 * h.flare); J.si_r.rotation.set(0, .12 * Math.sin(T * 1.2), 0); J.si_q.rotation.set(clamp(-h.v.z * .02, -.3, .3), 0, .16 * Math.sin(T * 1.6) + clamp(h.v.x * .02, -.3, .3)); }
}
function legs(b, d, dt, a) {
  const J = b.bones, sp = Math.hypot(b.vx, b.vz), hang = b.hop || d.hang, y = d.lift + d.bob; if (d.up) for (const L of d.legs) {
    const w = L.w + b.yaw; K.set(b.pos.x + Math.sin(w) * (hang ? 1.6 : 2.7) + b.vx * .24, 0, b.pos.z + Math.cos(w) * (hang ? 1.6 : 2.7) + b.vz * .24); K.y = hang ? b.pos.y + y - 1.3 + .3 * Math.sin(d.time * 23 + L.i * 2) : a.ground(K.x, K.z);
    if (hang) { L.at.lerp(K, 1 - Math.exp(-16 * dt)); L.t = 1; L.air = true; continue; } const near = d.legs[(L.i + 1) % 6].t < 1 || d.legs[(L.i + 5) % 6].t < 1;
    if (L.t >= 1 && (L.air || L.at.distanceTo(K) > .85 && !near)) { L.from.copy(L.at); L.t = 0; L.air = false; } if (L.t < 1) { L.t = Math.min(1, L.t + dt / clamp(.26 - sp * .018, .13, .26)); const u = smooth(L.t); L.at.lerpVectors(L.from, K, u); L.at.y += Math.sin(u * Math.PI) * .6; if (L.t >= 1) { if (L.i % 2 === 0) a.sfx('sn_step', { at: L.at, vol: .35, pitch: .9 + L.i * .06 }); a.fx.puff({ at: L.at, n: 2, color: '#e2d3a8', size: .3, up: .6, spread: .3, life: .4 }); } }
  }
  for (const L of d.legs) {
    const f = into(b, L.at, F), r = Math.hypot(f.x, f.z) || 1, hip = G.set(f.x / r * .7, y + .24, f.z / r * .7), v = K.subVectors(f, hip), l = Math.max(.2, v.length()), k = Math.max(1, l / ((THIGH + SHIN) * .99)), l1 = THIGH * k, l2 = SHIN * k, x = clamp((l1 * l1 - l2 * l2 + l * l) / (2 * l), -l1, l1), up = Math.sqrt(Math.max(0, l1 * l1 - x * x)); v.divideScalar(l);
    U.set(f.x / r * .3, 1, f.z / r * .3).addScaledVector(v, -(v.x * f.x / r * .3 + v.y + v.z * f.z / r * .3)).normalize(); const knee = B.copy(hip).addScaledVector(v, x).addScaledVector(U, up); S.set(f.z / r, 0, -f.x / r); A.copy(f); stick(J[`l${L.i + 1}a`], hip, knee, THIGH, S); stick(J[`l${L.i + 1}b`], knee, A, SHIN, S);
  }
}
function body(b, d, dt) {
  const J = b.bones, T = d.time, e = Math.min(dt, .033), v = into(b, A.set(b.pos.x + b.vx, b.pos.y, b.pos.z + b.vz), B); d.sqV += (-d.sq * 210 - d.sqV * 10) * e; d.sq += d.sqV * e; const br = .018 * Math.sin(T * 2.6);
  const wide = none(b) || d.wide ? 1 : 0; d.openV += ((wide - d.open) * 130 - d.openV * 12) * e; d.open += d.openV * e; const o = d.open; d.lift = damp(d.lift, d.up ? (wide ? .35 : STAND) : d.raise || 0, d.up ? 7 : b.dead ? 5 : 30, dt); d.tilt.x = damp(d.tilt.x, (d.leanX || 0) + v.z * .035, 8, dt); d.tilt.z = damp(d.tilt.z, (d.leanZ || 0) - v.x * .035, 8, dt); const run = Math.hypot(v.x, v.z); d.bob = d.up && !b.hop ? Math.abs(Math.sin(T * 9)) * Math.min(.22, run * .05) : 0;
  J.bulb.position.set(0, d.lift + d.bob, 0); J.bulb.rotation.set(d.tilt.x + .02 * Math.sin(T * 1.3), 0, d.tilt.z + .03 * Math.sin(T * 1.7 + 1)); J.bulb.scale.set(1 - d.sq * .55 - br * .5, 1 + d.sq + br, 1 - d.sq * .55 - br * .5);
  SCALE.forEach((w, i) => { const s = J['sc' + (i + 1)], q = w * RAD, k = clamp(o * 1.15 - (i % 2 ? 0 : .12), -.05, 1.12); s.quaternion.setFromAxisAngle(A.set(Math.cos(q), 0, -Math.sin(q)), k * (i % 2 ? 1.9 : 1.62) + (1 - k) * (.03 * Math.sin(T * 2.6 - i) + d.sq * -.35)); });
  LEAF.forEach((w, i) => { const s = J['lf' + (i + 1)], q = w * RAD; s.quaternion.setFromAxisAngle(A.set(Math.cos(q), 0, -Math.sin(q)), .08 * Math.sin(T * 1.9 + i * 2) - .5 * o + d.sq * -.9 - clamp(d.sqV * .02, -.3, .3)); });
  J.heart.scale.setScalar(o > .1 ? .9 + .3 * Math.min(1, o) + .12 * Math.max(0, Math.sin(T * 11)) : .7); J.heart.position.y += .25 * clamp(o);
}
/** seeds in the air, notes that swirl into the song */
function things(b, d, dt, a) {
  d.seeds = d.seeds.filter(q => { q.t += dt / q.s; const u = Math.min(1, q.t); q.o.position.lerpVectors(q.from, q.to, u); q.o.position.y += 4 * q.h * u * (1 - u); q.o.lookAt(A.lerpVectors(q.from, q.to, u + .03).setY(lerp(q.from.y, q.to.y, u + .03) + 4 * q.h * (u + .03) * (.97 - u))); if (u < 1) return true; a.remove(q.o); if (b.dead) return false; a.sfx('splash', { at: q.to, vol: .4, pitch: 1.4 }); a.fx.boom({ at: A.copy(q.to).setY(q.to.y + .4), r: 1.6, kind: 'light', color: SUN, color2: '#fff3b0', life: .3 }); a.fx.shards({ at: q.to, n: 7, colors: ['#ffd84a', '#fff3b0', '#6b3a7b'], speed: 5, up: 6, size: .17, life: .7 }); a.fx.ring({ at: q.to, r: 2.2, color: SUN, kind: 'water', life: .4 }); a.hurt({ circle: 1.8 }, 15, { at: q.to, kb: 5, up: 4 }); a.zone({ at: q.to, r: 1.7, life: q.life, dps: 9, slow: .6, color: SUN }); return false; });
  d.notes = d.notes.filter(q => { q.t += dt; const u = q.t / q.s; if (u >= 1 || b.dead) { a.remove(q.o); return false; } const r = lerp(q.r, 2.4, u * u * .6 + u * .4), w = q.w + u * 2.6; q.o.position.set(b.pos.x + Math.sin(w) * r, b.pos.y + 1.6 + Math.sin(q.t * 5 + q.w) * .5 + u * 1.6, b.pos.z + Math.cos(w) * r); q.o.rotation.set(0, w + q.t, Math.sin(q.t * 6) * .3); q.o.scale.setScalar(1.25 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 5)); return true; });
}

// ---------- attacks ----------
/** a mouth comes down on q */
function chomp(a, id, q, r, dmg, more = {}) { const h = a.f.data.h[id]; h.kick = 1; a.hurt({ circle: r }, dmg, { at: q, kb: 7, up: 4, ...more }); crumbs(a, q, r, 8 + r * 4); a.fx.hit({ at: A.copy(q).setY(q.y + .5), size: r, kind: 'blunt' }); a.sfx('sn_bite', { at: q, pitch: id === 'bi' ? 1 : id === 'sp' ? 1.25 : 1.4 }); a.shake(.25 + r * .08, .25); }
/** a head rears up over the bulb, looks at q, and shoots down on it at `hit` */
function lunge(b, h, q, t, hit, up = 5.2) {
  const w = h.w; K.set(q.x - b.pos.x, 0, q.z - b.pos.z); const l = K.length() || 1; K.divideScalar(l); if (t < hit - .1) { const k = smooth(t / Math.max(.3, hit - .2)); w.p.copy(b.pos).addScaledVector(K, 1.2 - 2 * k); w.p.x += WHO[h.id].base.x * 4; w.p.y = b.pos.y + up - .5 + k * .9 + d2(b); w.at.copy(q); Object.assign(w, { w: 8, z: .7, r: 12, jaw: .3 + .8 * k, brow: 1, flare: .8 * k, roll: Math.sin(t * 34) * .06 * k, lid: 0, tongue: 0 }); }
  else { const n = Math.min(1.7, l * .4); w.p.copy(q).addScaledVector(K, -n); w.p.y = q.y + (h.id === 'si' ? .75 : 1.15); w.at.copy(q).addScaledVector(K, .6).setY(q.y - (h.id === 'si' ? 0 : .3)); Object.assign(w, { w: 46, z: .85, r: 40, jaw: t < hit - .015 ? 1.1 : 0, brow: 1, flare: -.6, roll: 0 }); }
}
const d2 = b => b.data.lift * .6;
const watch = (d, p, ids, o) => { for (const id of ids) { const w = d.h[id].w; w.at.copy(p); if (o) Object.assign(w, o); } };
const others = id => IDS.filter(q => q !== id), weak = (b, id, x) => { if (b.parts[id]) b.parts[id].weak = x; };
const SNAPS = [[0, .95], [1.3, .85], [2.45, .8]], BITES = [['bi', .95], ['sp', 1.5], ['si', 2.05], ['bi', 2.55], ['sp', 3.05], ['si', 3.55]], LAST = 5.1, NOTES = 9;

const MOVES = {
  // BITE snaps three times, then its teeth are stuck in the ground: step aside
  snap: {
    dur: 5.6, cd: 1, by: ['bi'],
    at: [...SNAPS.flatMap(([s, w], n) => [[s, a => { a.n = n; a.q = aim(a); a.m = a.warn({ circle: 2.2 }, w, { at: a.q }); a.sfx('sn_growl', { pitch: 1 + n * .12, vol: .7 }); }], [s + w - .1, a => a.sfx('swing_m', { at: a.q, pitch: .8 })], [s + w, a => chomp(a, 'bi', a.q, 2.2, 19)]]), [3.45, a => { weak(a.f, 'bi', 1.5); say(a, 'bi', 'MMPF?!'); }], [4.2, a => say(a, 'sp', 'HA HA!', { size: 1.3 })], [5.35, a => { a.sfx('sn_pop', { at: a.q, vol: .5, pitch: 1.3 }); crumbs(a, a.q, 1, 8); }]],
    tick(a, t) { const [s, w] = SNAPS[a.n]; if (t < s + w - .4) { aim(a, a.q); a.m.move(a.q); } },
    act(a, t, d, b) { const h = d.h.bi, w = h.w, [s, l] = SNAPS[a.n || 0]; if (!a.q) return; lunge(b, h, a.q, t - s, l); if (t > 3.35) { w.p.y += Math.max(0, Math.sin(t * 17)) * .22; w.p.x += Math.sin(t * 23) * .12; w.brow = -1; w.lid = -.5; w.roll = Math.sin(t * 14) * .25; w.w = 26; d.leanX = -.12 * Math.max(0, Math.sin(t * 17)); } watch(d, h.p, ['sp', 'si'], t > 3.5 ? { jaw: Math.abs(Math.sin(t * 13)) * .7, roll: Math.sin(t * 7) * .2 } : null); },
    end(a) { weak(a.f, 'bi', 1); a.f.data.leanX = 0; },
  },
  // hay fever: a great sneeze in front of him: get out of the cone
  sneeze: {
    dur: 4.0, cd: 5, by: ['sp'],
    at: [[0, a => { a.sfx('sn_ha', { pitch: 1 }); say(a, 'sp', 'HA...', { size: 1.4 }); }], [.5, a => { a.sfx('sn_ha', { pitch: 1.15 }); say(a, 'sp', 'HAA...', { size: 1.7 }); a.m = a.warn({ arc: 66, r: 13 }, 1.05, { at: a.f.pos, yaw: a.dir }); }], [1.0, a => a.sfx('sn_ha', { pitch: 1.35 })],
      [1.55, a => { const h = a.f.data.h.sp, from = h.p.clone(); h.kick = 1.6; a.hurt({ arc: 66, r: 13 }, 22, { at: a.f.pos, yaw: a.dir, kb: 10, up: 6 }); a.sfx('sn_sneeze'); say(a, 'sp', 'TCHOO!', { size: 1.5, kind: 'big', life: .9 }); a.shake(.5, .35); a.f.data.sqV -= 3;
        for (let i = -3; i <= 3; i++) { const yaw = a.dir + i * 10 * RAD; a.fx.slash({ at: from, yaw, r: 3 + (i & 1), w: 1, from: 40, to: -40, color: SUN, core: '#ffffff', kind: 'wind', life: .3, delay: Math.abs(i) * .02 }); a.fx.puff({ at: A.set(a.f.pos.x + Math.sin(yaw) * 5, a.f.pos.y + 1, a.f.pos.z + Math.cos(yaw) * 5), n: 3, color: '#fff3b0', size: .9, up: .7, spread: .8, dir: { x: Math.sin(yaw), y: .1, z: Math.cos(yaw) }, speed: 12, life: .6 }); a.fx.shards({ at: from, n: 5, colors: ['#ffd84a', '#fff3b0', '#d79fd0'], speed: 17, up: 3, size: .2, life: .8, dir: { x: Math.sin(yaw), y: .05, z: Math.cos(yaw) }, spread: .15 }); } }],
      [2.1, a => say(a, 'bi', 'EWW!', { size: 1.4 })]],
    tick(a, t, dt) { if (a.dir === undefined || t < 1.15) { aim(a, A); const y = Math.atan2(A.x - a.f.pos.x, A.z - a.f.pos.z); a.dir = y; if (a.m) a.m.move(a.f.pos, y); } if (a.host && t < 1.15) hostOf(a).face(a.f, A, 5, dt); },
    act(a, t, d, b) { const h = d.h.sp, w = h.w, s = Math.sin(a.dir), c = Math.cos(a.dir), n = Math.min(3, Math.floor(t / .5) + 1), k = Math.min(1, t / 1.5); if (t < 1.5) { w.p.set(b.pos.x - s * n * .7, b.pos.y + 4.1 + n * .45 + d2(b), b.pos.z - c * n * .7); w.at.set(b.pos.x + s * 9, b.pos.y + 2 + n * 2.6, b.pos.z + c * 9); Object.assign(w, { w: 14, z: .6, r: 12, puff: n * .4, lid: .6, jaw: .3 * n, flare: -.5, roll: Math.sin(t * 40) * .05 * n }); } else if (t < 1.9) { w.p.set(b.pos.x + s * 4.2, b.pos.y + 1.9, b.pos.z + c * 4.2); w.at.set(b.pos.x + s * 12, b.pos.y + .8, b.pos.z + c * 12); Object.assign(w, { w: 34, z: .8, r: 30, puff: -.3, jaw: 1.4, lid: 1, flare: 1 }); } else { w.p.y -= 1; w.roll = .5 * Math.sin(t * 5); w.lid = .7; w.w = 5; }
      if (t > 1.45 && t < 3.2) { for (const id of ['bi', 'si']) { const o = d.h[id].w; o.p.addScaledVector(K.set(-s, 0, -c), 1.6).setY(o.p.y + .4); o.lid = -1; o.brow = -1; o.w = 12; } } else watch(d, h.p, ['bi', 'si']); },
  },
  // seeds that become puddles: find the free places between them
  rain: {
    dur: 4.2, cd: 7, by: ['sp'],
    at: [[0, a => a.sfx('sn_ha', { pitch: .8 })], ...Array.from({ length: 14 }, (_, i) => [.85 + i * .11, a => { const p = a.data.at[i]; if (!p) return; const h = a.f.data.h.sp, d = a.f.data, to = spot(a, p[0], p[1]), from = h.p.clone(); from.y += 1; h.kick = 1; h.gulp = 0; const o = a.add(prop(a, 'seed', 1.5)); o.position.copy(from); d.seeds.push({ o, from, to, t: 0, s: 1.5, h: 7 + (i % 3), life: a.f.phase > 1 ? 7 : 5 }); a.fx.warn({ at: to, circle: 1.8, time: 1.5 }); a.sfx('sn_spit', { at: h.p, pitch: .9 + (i % 5) * .08, vol: .6 }); a.fx.puff({ at: from, n: 2, color: '#fff3b0', size: .4, up: 2, life: .3 }); }])],
    act(a, t, d, b) { const w = d.h.sp.w, k = smooth(t / .7), n = .85 + a.data.at.length * .11; out(b, 1.4, 5 + 1.2 * k + d2(b), .6, w.p); if (t < n) { out(b, 1.6 + Math.sin(t * 9) * 3, 30, 5 + Math.cos(t * 9) * 3, w.at); Object.assign(w, { w: 11, z: .55, r: 12, puff: t < .8 ? k * 1.3 : .8, jaw: t < .8 ? .1 : .8, lid: t < .8 ? .5 : -.4, flare: k }); } else Object.assign(w, { puff: -.2, lid: .6, w: 4 }); watch(d, A.copy(d.h.sp.p).setY(d.h.sp.p.y + 3), ['bi', 'si'], { jaw: .5 }); },
  },
  // a song that pulls everybody to the table: run away from it, or make her cough
  song: {
    dur: 6.0, cd: 13, by: ['si'],
    at: [[0, a => { a.sfx('sn_cough', { pitch: 1.3, vol: .6 }); say(a, 'si', 'AHEM!', { size: 1.4 }); a.hp = a.f.parts.si?.hp; }], [.95, a => { a.sfx('sn_song'); a.fx.light({ at: a.f.data.h.si.p, color: BLUE, power: 6, r: 14, life: 3.4 }); hint(a, 'songHint', 'RUN AWAY FROM THE SONG!', 'Or hit the singer until she coughs'); }], ...Array.from({ length: 16 }, (_, i) => [1 + i * .2, a => { const d = a.f.data; d.notes.push({ o: a.add(prop(a, 'note', 1.2)), t: 0, s: 1.6, r: 9 + (i * 5) % 7, w: i * 2.4 }); if (i % 3 === 0) a.fx.ring({ at: d.h.si.p, r: 5, color: i % 2 ? BLUE : '#d9d8ff', kind: 'glow', life: .6, flat: false }); }]),
      [2.75, a => { a.m = a.warn({ circle: 5.6 }, 1.9, { at: a.f.pos }); a.sfx('boss_warn', { vol: .6 }); }], [4.65, a => { const b = a.f; a.hurt({ circle: 5.6 }, 25, { at: b.pos, kb: 10, up: 6 }); for (const [id, w] of [['bi', 0], ['sp', 100], ['si', -110]]) if (awake(b, id)) { const y = b.yaw + w * RAD; chomp(a, id, spot(a, b.pos.x + Math.sin(y) * 3.6, b.pos.z + Math.cos(y) * 3.6), 1.6, 0); } a.fx.ring({ at: b.pos, r: 7, color: '#e2d3a8', kind: 'dust', life: .5 }); }]],
    tick(a, t) {
      const b = a.f, m = a.run.me; if (t > .95 && t < 4.6 && m && !m.dead && m.hp > 0) { const dx = b.pos.x - m.pos.x, dz = b.pos.z - m.pos.z, l = Math.hypot(dx, dz), k = 4.1 * Math.min(1, (t - .95) * 2) * clamp((l - 2.6) / 1.5) * (l < 32 ? 1 : 0) * (m.air ? .6 : 1); if (l > .1) m.pull = { x: dx / l * k, z: dz / l * k }; }
      if (a.host && t > .9 && t < 4.5 && a.hp && b.parts.si.hp < a.hp - b.parts.si.max * .4) { a.hp = 0; hostOf(a).attack(b, 'cough'); }
    },
    act(a, t, d, b) { const w = d.h.si.w, k = clamp((t - .8) / .4); if (t < 4.55) { out(b, Math.sin(t * 2.2) * .8 * k - .4, 3.2 + d2(b) * .8 + .25 * Math.sin(t * 4.4), 3.6, w.p); out(b, Math.sin(t * 2.2) * 5, 5.5, 12, w.at); Object.assign(w, { w: 7, z: .6, r: 9, jaw: t < .9 ? .1 : .75 + .35 * Math.sin(t * 15), flare: k, roll: .3 * Math.sin(t * 2.2), lid: 0 }); for (const [id, s] of [['bi', 1], ['sp', -1]]) { const o = d.h[id].w; if (t > 1.2) { out(b, s * (3.1 + .3 * Math.sin(t * 6)), 1.9 + d2(b) * .4, 2.4, o.p); out(b, s * 7, 1, 8, o.at); o.jaw = .8 + .3 * Math.sin(t * 9 + s); o.tongue = 1; o.flare = .7; o.puff = 0; o.lid = -.4; } } } else if (t < 5) for (const [id, s] of [['bi', 0], ['sp', 100], ['si', -110]]) { const o = d.h[id].w, y = s * RAD; out(b, Math.sin(y) * 2.6, 1.0, Math.cos(y) * 2.6, o.p); out(b, Math.sin(y) * 6, -.4, Math.cos(y) * 6, o.at); Object.assign(o, { w: 40, z: .8, r: 30, jaw: 0 }); } },
  },
  cough: {
    dur: 3.2, by: ['si'], at: [[0, a => { weak(a.f, 'si', 1.6); a.sfx('sn_cough'); a.sfx('hit_crit', { vol: .6 }); say(a, 'si', 'KOFF!', { size: 2 }); fluff(a, a.f.data.h.si.p, 'si', 14); a.f.data.h.si.kick = 1; }], [.8, a => { a.sfx('sn_cough', { pitch: 1.1 }); say(a, 'si', 'KOFF!', { size: 1.5 }); }], [1.6, a => say(a, 'bi', 'BOO!')]],
    act(a, t, d, b) { const w = d.h.si.w; out(b, -.8, 1.5 + d.lift * .3, 4, w.p); out(b, -1, -1, 9, w.at); Object.assign(w, { w: 9, z: .5, r: 9, jaw: Math.max(0, Math.sin(t * 16)) * (t < 1.7 ? 1 : .2), lid: -1, flare: -1, roll: .3 * Math.sin(t * 8) }); watch(d, d.h.si.p, ['bi', 'sp']); }, end(a) { weak(a.f, 'si', 1); },
  },
  // a neck sweeps over the ground: jump (from half life on it comes back)
  whip: {
    dur: 4.6, cd: 5, by: ['bi'],
    at: [[0, a => { a.y = a.f.yaw; a.s = a.data.s; a.warn({ arc: 250, r: 13 }, 1.15, { at: a.f.pos, yaw: a.y }); a.sfx('sn_growl', { pitch: .8 }); a.once = new Set(); hint(a, 'whipHint', 'JUMP!', 'Over the long neck'); }], [1.1, a => { a.sfx('sn_whip'); a.shake(.2, .6); }], [2.5, a => { if (a.f.phase < 1) return; a.once = new Set(); a.sfx('sn_whip', { pitch: 1.15 }); }], [2.75, a => { if (a.f.phase < 1) { weak(a.f, 'bi', 1.4); } }], [3.75, a => weak(a.f, 'bi', 1.4)]],
    tick(a, t, dt) { const b = a.f, h = b.data.h.bi, two = b.phase > 0; a.u = t < 1.15 ? 0 : t < 2.3 ? smooth((t - 1.15) / 1.15) : !two || t < 2.55 ? 1 : 1 - smooth((t - 2.55) / 1.05); const on = t > 1.17 && t < 2.28 || two && t > 2.57 && t < 3.58; if (!on) return; const yaw = Math.atan2(h.p.x - b.pos.x, h.p.z - b.pos.z), l = Math.hypot(h.p.x - b.pos.x, h.p.z - b.pos.z); a.hurt({ line: l + 1.6, w: 1.3 }, 20, { at: b.pos, yaw, y1: .95, once: a.once, kb: 7, up: 5 }); if ((a.puff = (a.puff || 0) - dt) <= 0) { a.puff = .05; dust(a, h.p.clone().setY(b.pos.y + .1), 1.5, 3); a.fx.shards({ at: h.p, n: 2, colors: SOIL, speed: 5, up: 4, size: .15, life: .5 }); } },
    act(a, t, d, b) { const h = d.h.bi, w = h.w, tired = t > (b.phase > 0 ? 3.7 : 2.4), yaw = a.y + a.s * (125 - 250 * (a.u || 0)) * RAD, l = 11.4; w.p.set(b.pos.x + Math.sin(yaw) * l, 0, b.pos.z + Math.cos(yaw) * l); w.p.y = a.ground(w.p.x, w.p.z) + (t < .7 ? lerp(3.5, .75, smooth(t / .7)) : .75); const m = t < 1.15 || tired ? 0 : t < 2.4 ? -a.s : a.s; w.at.set(h.p.x + Math.sin(yaw + m * 1.2) * 5, w.p.y, h.p.z + Math.cos(yaw + m * 1.2) * 5); Object.assign(w, { w: t < 1.15 ? 10 : 30, z: .85, r: 14, low: 1, jaw: tired ? .5 + .2 * Math.sin(t * 9) : 1, brow: tired ? -1 : 1, lid: tired ? .5 : 0, tongue: tired ? 1 : 0, roll: m * .4, flare: tired ? -.6 : .6 }); watch(d, h.p, ['sp', 'si']); for (const id of ['sp', 'si']) d.h[id].w.p.y += 1.1; },
    end(a) { weak(a.f, 'bi', 1); },
  },
  // roots burst out in lines: stand between them, then change places
  roots: {
    dur: 4.3, cd: 6,
    at: [[0, a => { a.sfx('sn_push'); a.y = a.data.y; }], ...[0, 1, 2].flatMap(n => [[.2 + n * 1.25, a => { if (n > 1 && a.f.phase < 1) return; const k = a.f.phase > 0 ? 6 : 5; a.lines = Array.from({ length: k }, (_, i) => a.y + (i + n * .5) * TAU / k); for (const yaw of a.lines) a.warn({ line: 18, w: 1.8 }, 1.05, { at: a.f.pos, yaw }); a.f.data.sqV -= 2.4; }], [1.25 + n * 1.25, a => { if (n > 1 && a.f.phase < 1) return; a.f.data.sqV += 5; a.sfx('sn_roots', { pitch: 1 + n * .07 }); a.shake(.4, .3); a.once = new Set(); for (const yaw of a.lines) { const at = A.set(a.f.pos.x + Math.sin(yaw) * 1.6, a.f.pos.y, a.f.pos.z + Math.cos(yaw) * 1.6).clone(); a.fx.spikes({ at, yaw, len: 16, n: 13, h: 2.1, w: .9, kind: 'wood', color: '#7d5a80', life: .75, speed: 60 }); a.fx.shards({ at: K.set(at.x + Math.sin(yaw) * 5, at.y, at.z + Math.cos(yaw) * 5), n: 6, colors: SOIL, speed: 5, up: 7, size: .2, life: .8, r: 3 }); a.hurt({ line: 18, w: 1.8 }, 19, { at: a.f.pos, yaw, once: a.once, kb: 4, up: 8 }); } }]])],
    act(a, t, d, b) { const u = (t - .2) % 1.25, s = t > .2 && t < (b.phase > 0 ? 3.75 : 2.5) ? u < 1.05 ? smooth(u) : -1 : 0; for (const id of IDS) { const w = d.h[id].w; w.p.y -= s * .8; w.lid = s > 0 ? 1 : s < 0 ? -1 : .3; w.brow = s > 0 ? 1 : -.5; w.roll += Math.sin(t * 47 + w.p.x) * .1 * Math.max(0, s); w.jaw = s < 0 ? .9 : 0; w.puff = Math.max(0, s); w.w = 9; } },
  },
  // two heads want the same bean and meet in the middle: run forward or back
  double: {
    dur: 5.4, cd: 7, by: ['bi', 'sp'],
    at: [[0, a => { a.q = aim(a); a.m = a.warn({ line: 13, w: 3.2 }, 1.35, { at: a.q }); say(a, 'bi', 'MINE!'); }], [.55, a => say(a, 'sp', 'MINE!')], [1.3, a => a.sfx('swing_l', { at: a.q })], [1.37, a => { a.hurt({ line: 13, w: 3.2 }, 21, { at: side(a), yaw: a.dir, kb: 7, up: 4 }); }], [1.42, a => { const p = A.copy(a.q).setY(a.q.y + 1.6).clone(); a.sfx('sn_bonk', { at: a.q }); a.shake(.55, .35); a.fx.boom({ at: p, r: 2, kind: 'light', color: '#fff3b0', color2: PINK, life: .3 }); fluff(a, p, 'bi', 12); fluff(a, p, 'sp', 12); crumbs(a, a.q, 2, 10); for (const id of ['bi', 'sp']) weak(a.f, id, 1.5); a.fx.num({ at: p.setY(p.y + 1.8), text: 'BONK!', kind: 'crit', size: 2, life: .9 }); }], [2.5, a => say(a, 'si', 'TSK, TSK.', { size: 1.4 })], [4.6, a => { for (const id of ['bi', 'sp']) weak(a.f, id, 1); }]],
    tick(a, t) { if (t < .95 && a.q) { aim(a, a.q); a.dir = Math.atan2(a.q.x - a.f.pos.x, a.q.z - a.f.pos.z) + Math.PI / 2; a.m.move(side(a), a.dir); } },
    act(a, t, d, b) { if (a.dir === undefined) return; const s = Math.sin(a.dir), c = Math.cos(a.dir); for (const [id, k] of [['bi', 1], ['sp', -1]]) { const h = d.h[id], w = h.w, x = t < 1.27 ? 6.6 + .5 * smooth(t) : t < 1.47 ? 1.5 : 2.2 + .25 * Math.sin(t * 5 + k), y = t < 1.47 ? 1.4 : t < 4.6 ? 1.05 : 2; if (t < 4.6) { w.p.set(a.q.x + s * k * x, a.q.y + y, a.q.z + c * k * x); w.at.set(a.q.x - s * k * 3, a.q.y + (t < 1.47 ? 1.2 : .3), a.q.z - c * k * 3); Object.assign(w, { w: t < 1.27 ? 9 : t < 1.47 ? 40 : 6, z: t < 1.47 ? .8 : .4, r: 14, low: .55, jaw: t < 1.36 ? 1 : t < 1.6 ? 0 : .3, brow: t < 1.4 ? 1 : -1, lid: t < 1.47 ? 0 : .75, roll: t < 1.47 ? .1 * Math.sin(t * 40) : .5 * Math.sin(t * 4 + k), tongue: t > 1.5 ? 1 : 0, flare: t < 1.4 ? .8 : -.5, puff: 0 }); h.dizzy = t > 1.45; } else h.dizzy = false; } watch(d, a.q, ['si'], t > 1.4 ? { roll: .25 * Math.sin(t * 3), lid: t < 2.2 ? -1 : 0 } : null); },
    end(a) { for (const id of ['bi', 'sp']) { weak(a.f, id, 1); a.f.data.h[id].dizzy = false; } },
  },
  // all three at once; then they are one big knot
  dinner: {
    dur: 9.6, cd: 15, by: IDS,
    at: [[0, a => { a.sfx('sn_bell'); a.fx.num({ at: out(a.f, 0, 8.4 + a.f.data.lift, 2), text: 'DINNER!', kind: 'big', size: 1.4, life: 1.2 }); a.b = {}; a.sfx('sn_roar', { vol: .8 }); }], ...BITES.flatMap(([id, t], i) => [[t - .85, a => { a.b[i] = aim(a, new V3(), .3); a.b['m' + i] = a.warn({ circle: 2.1 }, .85, { at: a.b[i] }); }], [t, a => chomp(a, id, a.b[i], 2.1, 18)]]), [LAST - 1.25, a => { a.q = aim(a); a.m = a.warn({ circle: 5 }, 1.25, { at: a.q }); a.sfx('boss_warn'); }], [LAST, a => { chomp(a, 'bi', a.q, 5, 27, { kb: 10, up: 7 }); a.sfx('sn_bonk', { at: a.q }); a.f.weakAll = 1.35; }], [LAST + .7, a => { a.sfx('sn_knot'); say(a, 'bi', 'WHO IS WHO?', { size: 1.5 }); hint(a, 'knotHint', 'A KNOT!', 'Now is your chance'); }], [LAST + 2, a => say(a, 'si', 'MY HAIR!', { size: 1.5 })], [9.2, a => { a.sfx('sn_pop'); a.f.weakAll = 1; for (const id of IDS) fluff(a, a.f.data.h[id].p, id, 6); }]],
    tick(a, t) { if (a.q && t < LAST - .45) { aim(a, a.q); a.m.move(a.q); } },
    act(a, t, d, b) {
      for (let k = 0; k < 3; k++) { const id = IDS[k], h = d.h[id], w = h.w; out(b, [0, 1.8, -1.8][k], 5.6 + d2(b) + .3 * Math.sin(t * 5 + k), 1.2, w.p); w.w = 8; w.jaw = .7; w.brow = 1; w.flare = .8; w.lid = id === 'si' ? -1 : -.3; w.tongue = id === 'bi' ? 1 : 0;
        for (let i = k; i < 6; i += 3) { const s = BITES[i][1]; if (a.b?.[i] && t > s - .85 && t < s + .22) lunge(b, h, a.b[i], t - s + .85, .85, 5.8); }
        if (a.q && t > LAST - 1.25 && t < LAST + .4) { lunge(b, h, A.set(a.q.x + Math.sin(k * 2.1) * 1.7, a.q.y, a.q.z + Math.cos(k * 2.1) * 1.7).clone(), t - LAST + 1.25, 1.25, 6.2); }
        if (t >= LAST + .4 && t < 9.2) { const y = t * .5 + k * 2.1; w.p.set(lerp(b.pos.x, a.q.x, .75) + Math.sin(y) * 1.05, a.q.y + 1.5 + .25 * Math.sin(t * 3 + k * 2), lerp(b.pos.z, a.q.z, .75) + Math.cos(y) * 1.05); w.at.copy(d.h[IDS[(k + 1) % 3]].p); Object.assign(w, { w: 7, z: .5, r: 8, low: .5, jaw: .25, brow: -1, lid: id === 'si' ? -1 : -.5, roll: [1.2, -1.4, .9][k] + .15 * Math.sin(t * 6 + k), flare: -.4, tongue: 0 }); h.dizzy = true; } else h.dizzy = false; }
    },
    end(a) { a.f.weakAll = 1; for (const id of IDS) a.f.data.h[id].dizzy = false; },
  },
  // on its feet it can jump: leave the circle, then jump over the wave
  hop: {
    dur: 3.1, cd: 5,
    at: [[0, a => { a.q = spot(a, a.data.x, a.data.z); a.warn({ circle: 3.8 }, 1.55, { at: a.q }); a.f.data.sqV -= 5; a.sfx('sn_push', { pitch: 1.2 }); }], [.85, a => { const b = a.f, dx = a.q.x - b.pos.x, dz = a.q.z - b.pos.z; a.jump(Math.hypot(dx, dz), 4.2, .7, Math.atan2(dx, dz)); b.data.sqV += 8; a.sfx('boing', { pitch: .6 }); dust(a, a.pt(), 3, 8); }], [1.55, a => { const b = a.f; b.data.sqV -= 11; a.hurt({ circle: 3.8 }, 24, { at: a.q, kb: 9, up: 6 }); crumbs(a, a.pt(), 3.6, 26); a.sfx('quake_s'); a.shake(.6, .4); surge(a, a.pt(), { r: 2, max: 14, v: 11, h: 1.1, dmg: 13, cols: ['#9a569f', '#d79fd0', LIME] }); }]],
    act(a, t, d) { const air = t > .85 && t < 1.55; for (const id of IDS) { const w = d.h[id].w; w.p.y += t < .85 ? -.9 * smooth(t / .5) : air ? 1.6 : -.7 * Math.max(0, 2.2 - t); w.lid = air ? -1 : 0; w.jaw = air ? 1 : .2; w.brow = air ? -1 : .5; w.flare = air ? .9 : 0; w.w = air ? 7 : 9; w.z = .4; } },
  },
  // they are busy with each other: a gift for the beans
  argue: {
    dur: 3.4, cd: 10,
    at: [[.1, a => { const [p, q] = pair(a); say(a, p, ['MINE!', 'YOU SNORE!', 'MOVE OVER!'][a.data.k]); }], [.8, a => { const [p, q] = pair(a); say(a, q, ['NO, MINE!', 'YOU DROOL!', 'YOU MOVE!'][a.data.k]); }], [1.5, a => { a.sfx('sn_bonk', { vol: .6 }); const [p] = pair(a); fluff(a, a.f.data.h[p].p, p, 6); }], [2.2, a => { const o = IDS.find(i => !pair(a).includes(i) && awake(a.f, i)); if (o) say(a, o, 'BOYS...'); }]],
    act(a, t, d, b) { const [p, q] = pair(a), m = A.addVectors(d.h[p].p, d.h[q].p).multiplyScalar(.5), z = m.clone(); for (const [id, o, k] of [[p, q, 1], [q, p, -1]]) { const w = d.h[id].w; w.at.copy(d.h[o].p).add(out(b, 0, 0, 1.5, B)).sub(b.pos); out(b, (p === 'bi' && q === 'sp' ? 1.5 : 0) + k * (t > 1.4 && t < 1.62 ? .9 : 1.75 + .2 * Math.sin(t * 9 + k)) * (p === 'bi' && q === 'sp' ? -1 : 1), 2.4 + d.lift * .4 + .2 * Math.sin(t * 11 + k), 3.3, w.p); Object.assign(w, { w: 10, r: 14, brow: 1, jaw: Math.max(0, Math.sin(t * 15 + k * 2)) * .8, roll: .12 * Math.sin(t * 12), lid: 0, flare: .7 }); } const o = IDS.find(i => i !== p && i !== q); if (awake(b, o)) { d.h[o].w.at.copy(z); d.h[o].w.roll = .3 * Math.sin(t * 2); } },
  },
  // half life: "together!" - the heads push like arms, the bulb pops out of the ground and stands on its roots
  uproot: {
    dur: 4.9,
    at: [[0, a => { film(a, [[0, { at: [7.5, 2.6, 9.5], look: [0, 2.2, 0], fov: 42 }], [1.5, { at: [6, 1.6, 8.6], look: [0, 1.4, 0], fov: 40 }], [2.55, { at: [5.2, 1.2, 8], look: [0, 1.6, 0], fov: 38 }], [2.62, { at: [1.5, 1.8, 13.5], look: [0, 3.6, 0], fov: 46 }, 'cut'], [4.9, { at: [-1.2, 1.5, 12], look: [0, 3.4, 0], fov: 44 }]], 4.9); if (a.host) for (const id of IDS) if (!awake(a.f, id)) hostOf(a).mend(a.f, id); }],
      [.15, a => say(a, 'si', 'TOGETHER?', { size: 1.4 })], [.7, a => say(a, 'bi', 'PUSH!', { size: 1.8 })], [1.0, a => { a.sfx('sn_push'); a.shake(.3, .5); dust(a, a.pt(), 3, 9); a.fx.crack({ at: a.pt(), r: 4, color: '#4b3a34', life: 3 }); }], [1.75, a => { a.sfx('sn_push', { pitch: 1.25 }); a.shake(.45, .8); dust(a, a.pt(), 3.4, 12); a.fx.shards({ at: a.pt(), n: 16, colors: SOIL, speed: 4, up: 6, size: .24, life: .9, r: 2 }); }],
      [2.6, a => { const d = a.f.data; a.sfx('sn_pop', { vol: 1 }); a.sfx('quake_l'); a.shake(.8, .5); d.up = true; d.raise = 0; d.sqV += 9; a.jump(0, 2.6, .75); a.fx.shards({ at: a.pt(), n: 46, colors: SOIL, speed: 9, up: 13, size: .34, life: 1.5, r: 2 }); a.fx.boom({ at: a.pt(0, 0, .5), r: 3.4, kind: 'light', color: '#e2d3a8', color2: '#6b4e44', life: .4 }); dust(a, a.pt(), 5, 16); a.fx.decal({ at: a.pt(), r: 3.6, kind: 'crater', life: 60 }); }],
      [3.35, a => { a.f.data.sqV -= 10; a.sfx('quake_s'); a.shake(.4, .3); dust(a, a.pt(), 4, 10); }], [3.6, a => say(a, 'sp', 'WE HAVE FEET!', { size: 1.7 })], [4.2, a => a.sfx('sn_roar')]],
    act(a, t, d, b) {
      const p1 = t > .85 && t < 1.55, p2 = t > 1.65 && t < 2.6; if (!d.up) { d.raise = p1 ? .38 * smooth((t - .85) / .35) * (t > 1.4 ? .2 : 1) : p2 ? .3 + .75 * smooth((t - 1.65) / .9) : 0; d.leanZ = (p1 || p2) ? .05 * Math.sin(t * 40) : 0; d.leanX = 0; }
      IDS.forEach((id, k) => { const h = d.h[id], w = h.w, y = [0, 105, -110][k] * RAD, look = d.h[IDS[(k + 1) % 3]].p; if (p1 || p2) { out(b, Math.sin(y) * 3.6, .85, Math.cos(y) * 3.6, w.p); out(b, Math.sin(y) * 9, .2, Math.cos(y) * 9, w.at); Object.assign(w, { w: 16, z: .8, r: 14, lid: 1, brow: 1, jaw: 0, puff: 1, roll: .1 * Math.sin(t * 43 + k), flare: -.5, tongue: 0 }); } else if (t < .85) { w.at.copy(look); w.p.y += .5; w.brow = -.4; w.lid = -.3; w.jaw = 0; } else if (t < 3.35) { w.p.y += 1.4; w.lid = -1; w.jaw = 1; w.brow = -1; w.flare = 1; w.z = .4; } else if (t < 4.1) { out(b, Math.sin(y) * 5, -1, Math.cos(y) * 5, w.at); w.p.y += .8; w.lid = -1; w.jaw = .5; w.brow = -.8; } else { out(b, 0, 2, 14, w.at); w.jaw = 1; w.brow = 1; w.flare = 1; w.p.y += .4 + Math.sin(t * 14 + k) * .25; } });
    },
    end(a) { const d = a.f.data; d.up = true; d.raise = d.leanZ = 0; },
  },
};
const side = a => A.set(a.q.x - Math.sin(a.dir) * 6.5, a.q.y, a.q.z - Math.cos(a.dir) * 6.5);
const pair = a => a.data.p || ['bi', 'sp'];

// ---------- the films ----------
const FLY = [[0, [7, 3.4, 7]], [.6, [3, 4.2, 5.4]], [1.1, [-1.6, 3.4, 5.6]], [1.55, [.25, 3.25, 4.75]], [2.3, [.25, 3.25, 4.75]], [2.55, [1.2, 5.6, 5]], [3.3, [6, 7.5, 9]], [9, [6, 7.5, 9]]];
function flyAt(b, t, o) { let i = 1; while (FLY[i][0] < t) i++; const [t0, p] = FLY[i - 1], [t1, q] = FLY[i], u = smooth((t - t0) / (t1 - t0)); return out(b, lerp(p[0], q[0], u) + .15 * Math.sin(t * 9), lerp(p[1], q[1], u) + .2 * Math.sin(t * 13), lerp(p[2], q[2], u), o); }
/** asleep - a firefly - all three want it - bonk - a quarrel - and then they see the beans */
function introAct(b, d, t) {
  flyAt(b, t, W0); IDS.forEach((id, k) => {
    const h = d.h[id], w = h.w; if (t < 1.75 + k * .18) { out(b, [.2, 1.75, -1.6][k], [2.35, 2.85, 2.9][k] + .1 * Math.sin(t * 2.2 + k), [2.5, 1.5, 1.4][k], w.p); out(b, [.6, .6, -.4][k], [1.6, 1.6, 2.6][k], [9, 8, 8][k], w.at); Object.assign(w, { w: 7, z: .6, r: 9, lid: id === 'bi' && t > 1.6 ? -.6 : id === 'si' ? 0 : 1, jaw: id === 'bi' ? .18 + .16 * Math.sin(t * 2.2) : 0, roll: [.06, .5, -.45][k], brow: -.3, flare: -.4, puff: .3 + .3 * Math.sin(t * 2.2), tongue: 0 }); }
    else if (t < 2.32) { out(b, [.1, 2.7, -2.3][k], [3.1, 4.2, 3.4][k], [1.4, 2, 2.2][k], w.p); w.at.copy(W0); Object.assign(w, { w: 7, z: .7, r: 12, lid: -.9, jaw: .3 + .7 * smooth((t - 1.9) / .4), brow: 0, flare: .5, roll: 0 }); }
    else if (t < 2.5) { out(b, .25 + [0, .85, -.85][k], [2.9, 3.4, 2.9][k], [3.4, 3.6, 3.5][k], w.p); out(b, .25, 3.2, 5.5, w.at); Object.assign(w, { w: 38, z: .8, r: 30, jaw: t < 2.42 ? 1 : 0, flare: -.5, brow: 1 }); }
    else if (t < 3.7) { out(b, [.3, 2.7, -2.5][k], [2.9, 3.6, 3.4][k] + .2 * Math.sin(t * 12 + k), [2.6, 2.6, 2.7][k], w.p); w.at.copy(d.h[IDS[t < 3.05 ? [1, 0, 0][k] : [2, 0, 1][k]]].p).add(out(b, 0, 0, 2.6, A)).sub(b.pos); Object.assign(w, { w: 9, z: .45, r: 12, jaw: Math.max(0, Math.sin(t * 16 + k * 2)) * .9, brow: 1, lid: id === 'si' ? -1 : 0, flare: .7 }); h.dizzy = t < 2.95; }
    else { const s = smooth((t - 3.7) / .5); out(b, [.1, 2.4, -2.3][k], [3.2, 4.4, 4.5][k] - .5 * s, [2.8, 2.2, 2.2][k] + .5 * s, w.p); out(b, 0, 1.2, 15, w.at); Object.assign(w, { w: 6, z: .6, r: 6, lid: id === 'si' ? 0 : -.2, brow: 1, jaw: t > 4.35 ? .8 + .25 * Math.sin(t * 24 + k) : id === 'bi' ? .35 : 0, tongue: id === 'bi' && t < 4.35 ? 1 : 0, flare: t > 4.35 ? 1 : 0, roll: 0, puff: 0 }); }
  });
}
/** at last they are nice to each other; what is left is a very small plant that sneezes */
function outroAct(b, d, t) {
  const k1 = smooth((t - 1.1) / .7), gone = smooth((t - 3.0) / .75); IDS.forEach((id, k) => { const h = d.h[id], w = h.w, s = [0, 1, -1][k]; h.dizzy = t < 1.1;
    if (t < 1.1) { out(b, s * 2.6 + .7 * Math.sin(t * 7 + k * 2), (3.4 + .4 * Math.sin(t * 9 + k) - t * .8), 2.4 + .6 * Math.cos(t * 7 + k * 2), w.p); w.at.copy(d.h[IDS[(k + 1) % 3]].p); Object.assign(w, { w: 9, z: .4, r: 8, lid: -1, brow: -1, jaw: .6, roll: .6 * Math.sin(t * 8 + k), flare: -.6, puff: 0, tongue: 0 }); }
    else { out(b, s * 1.6, 1.75 + (k ? .45 : 0), 2.2, w.p); out(b, s * .4, 1.5, 11, w.at); Object.assign(w, { w: 5, z: .7, r: 6, lid: id === 'si' ? 0 : t < 1.9 ? .4 : 1, brow: -.5, jaw: id === 'si' && t < 2.6 ? .4 + .2 * Math.sin(t * 9) : 0, roll: s * -.55 * k1 + .05 * Math.sin(t * 3), flare: .1, puff: .15, tongue: 0 }); } });
  if (t > .8) d.up = false; b.rig.root.scale.setScalar(Math.max(.02, 1 - gone));
}

function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && H.ready(b, q[0])).map(q => [q[0], q[1] * (d.last === q[0] ? .1 : 1), q[2]]); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.n = q[0] === 'argue' ? 0 : d.n + 1; d.wait = lerp(.3, .8, b.hp / b.max) + H.rand() * .4; return H.attack(b, q[0], q[2]()); } return false;
}
/** where the seeds come down: some on the beans, the others around, with room in between */
function seeds(b, H, t) { const n = [9, 11, 14][b.phase], L = [[t.pos.x, t.pos.z]]; for (const q of H.beans()) if (q !== t && L.length < 5) L.push([q.pos.x, q.pos.z]); for (let i = 0; i < 90 && L.length < n; i++) { const w = H.rand() * TAU, far = i % 3 ? 2 + H.rand() * 4 : 4 + H.rand() * 9, o = i % 3 ? t.pos : b.pos, x = o.x + Math.sin(w) * far, z = o.z + Math.cos(w) * far; if (Math.hypot(x - b.pos.x, z - b.pos.z) < 17 && L.every(q => Math.hypot(q[0] - x, q[1] - z) > 3.7)) L.push([x, z]); } return { at: L.map(q => [r2(q[0]), r2(q[1])]) }; }

export default {
  id: 'snaptrio', name: 'SNAPTRIO', title: 'Three heads, one lunch', model: 'b_snaptrio', music: 'tangle_boss3', hp: 5000, r: 1.9, h: 4, speed: 3.7, accel: 5, camera: .42, phases: [.5, .22], colors: ['#ff4fa0', '#ffd84a'],
  parts: [
    { id: 'bi', name: 'BITE', bone: 'bih', at: [0, .15, .9], r: 1.3, hp: 430, share: .75, weak: 1 }, { id: 'sp', name: 'SPIT', bone: 'sph', at: [0, .2, .4], r: 1.25, hp: 400, share: .75, weak: 1 }, { id: 'si', name: 'SING', bone: 'sih', at: [0, .9, .1], r: 1.2, hp: 400, share: .75, weak: 1 },
    { id: 'heart', bone: 'heart', at: [0, .5, 0], r: 1.3, weak: 1.8, on: b => b.data.open > .5 },
  ],
  moves: MOVES,
  think(b, dt, H) {
    const d = b.data, t = H.target(b); if (!d.h) return; if (none(b)) { if (!d.free) { d.free = true; H.stun(b, 6); return; } } if (d.free) { d.free = false; for (const id of IDS) H.mend(b, id); d.wait = 1; return; }
    for (const id of IDS) if (!awake(b, id) && d.h[id].dn > SLEEP) H.mend(b, id); if (b.phase > 0 && !d.up) return H.attack(b, 'uproot'); if (!t) return;
    const l = H.dist(b); if (d.up) H.chase(b, { stop: 3.6, speed: b.phase > 1 ? 1.2 : 1, turn: 3 }); else H.face(b, t, 1.6, dt); if ((d.wait -= dt) > 0) return;
    const me = () => ({ id: t.id, x: r2(t.pos.x), z: r2(t.pos.z) }), bi = awake(b, 'bi'), sp = awake(b, 'sp'), si = awake(b, 'si'), n = bi + sp + si, p = b.phase;
    choose(b, H, [['snap', bi ? 3 : 0, me], ['whip', bi ? (l < 11 ? 2.3 : .6) : 0, () => ({ s: H.rand() < .5 ? 1 : -1 })], ['sneeze', sp && l < 14 ? 2.1 : 0, me], ['rain', sp ? 2 : 0, () => seeds(b, H, t)], ['song', si ? 2.6 : 0, me], ['roots', 1.9, () => ({ y: r2(Math.atan2(t.pos.x - b.pos.x, t.pos.z - b.pos.z)) })], ['double', bi && sp ? 2.2 : 0, me],
      ['dinner', n === 3 && p > 0 ? 3.4 : 0, me], ['hop', p > 0 ? (l > 7 ? 3.2 : 1.3) : 0, () => { const k = Math.min(1, 14 / Math.max(1, l)); return { x: r2(lerp(b.pos.x, t.pos.x, k)), z: r2(lerp(b.pos.z, t.pos.z, k)) }; }], ['argue', n > 1 && d.n > 3 ? 3 : 0, () => ({ k: H.rand() * 3 | 0, p: IDS.filter(i => awake(b, i)).slice(0, 2) })]]);
  },
  tick(b, dt, a) {
    const d = b.data; if (!d.h) setup(b, a); d.time += dt; d.beans = alive(b.run); const spawn = b.st === 'spawn', m = b.move;
    IDS.forEach((id, i) => { const h = d.h[id], down = !awake(b, id) && !b.dead; rest(b, d, h, i); if (down) h.dn += dt; else if (h.dn) { h.dn = 0; h.kick = 1; if (!b.dead) { a.sfx('sn_wake', { at: h.p, pitch: 1 + i * .15 }); say(a, id, ['HUH?!', 'ACHOO?', 'ENCORE!'][i], { size: 1.4 }); } } });
    if (spawn) introAct(b, d, b.def.intro.dur - b.wait); else if (b.dead) outroAct(b, d, b.def.outro.dur - Math.max(0, b.wait)); else { if (m?.def.act) m.def.act(m.c, m.t, d, b); if (b.stunT > 0 && !none(b)) for (const id of IDS) { const w = d.h[id].w; w.p.y -= 1.3; w.lid = .8; w.roll = .5 * Math.sin(d.time * 5 + w.p.x); w.jaw = .3; w.brow = -1; } for (const id of IDS) if (!awake(b, id)) asleep(b, d, d.h[id]); }
    if (none(b) !== !!d.wasOpen && !b.dead) { d.wasOpen = none(b); a.sfx(d.wasOpen ? 'sn_open' : 'sn_shut'); a.fx.ring({ at: b.pos, r: 6, color: d.wasOpen ? '#ffe45c' : '#d79fd0', kind: 'glow', life: .6 }); if (d.wasOpen) { a.fx.light({ at: A.copy(b.pos).setY(b.pos.y + 2), color: '#ffe45c', power: 3, r: 9, life: 6 }); a.fx.shards({ at: A, n: 24, colors: ['#ffe45c', '#fff2a0', '#d79fd0'], speed: 7, up: 9, size: .2, life: 1.4, glow: true }); hint(a, 'heartHint', 'THE HEART IS FREE!', 'Hit it before they wake up', { color2: '#ffc83d' }); } }
    body(b, d, dt);
    for (const id of IDS) { neck(b, d, d.h[id], dt); stars(a, d.h[id], d.h[id].dizzy && !b.dead || !awake(b, id) && !b.dead); } legs(b, d, dt, a); surges(b, dt, a); things(b, d, dt, a); b.obj.updateMatrixWorld(true);
  },
  onPartBreak(b, id, a) {
    const d = b.data; if (!d.h || !WHO[id]) return; const h = d.h[id], n = IDS.filter(q => awake(b, q)).length; h.dn = .001; h.kick = 1.5; a.sfx('sn_down', { at: h.p, pitch: id === 'bi' ? .8 : id === 'sp' ? 1.25 : 1.05 }); fluff(a, h.p, id, 22, 1.3); a.fx.ring({ at: h.p, r: 3, color: WHO[id].col, kind: 'glow', life: .5 });
    if (n) hint(a, 'trick' + n, n === 2 ? WHO[id].name + ' SLEEPS!' : 'ONE HEAD LEFT!', n === 2 ? 'Beat all three heads and the bulb opens' : 'Quick, before the others wake up', { color2: WHO[id].col }); if (b.move?.def.by?.includes(id)) b.halt();
  },
  onPhase(b, n, a) { const d = b.data; if (!d.h) return; d.sqV += 5; a.sfx('sn_roar'); for (const id of IDS) if (awake(b, id)) fluff(a, d.h[id].p, id, 10); if (n === 2) { d.wait = .4; for (const id of IDS) if (awake(b, id)) say(a, id, 'HUNGRY!', { size: 1.6 }); } },
  gone(b, a) { seeThrough(b, false); for (const id of IDS) if (b.data.h) stars(a, b.data.h[id], false); },
  intro: {
    clip: 'idle', dur: 5.4, cam: [[0, { at: [6.2, 2.7, 11], look: [.2, 2.7, 2], fov: 33 }], [2.2, { at: [4.2, 2.9, 10.4], look: [.3, 2.9, 2.6], fov: 30 }], [3.6, { at: [3.4, 2.9, 10.6], look: [.2, 3.1, 2.4], fov: 33 }], [3.68, { at: [.4, 2.3, 13.5], look: [0, 3.2, 2], fov: 36 }, 'cut'], [5.4, { at: [0, 1.5, 10.4], look: [0, 3.5, 2], fov: 42 }]],
    at: [[0, a => { const b = a.f; a.orb = a.fx.orb({ follow: () => flyAt(b, a.t, W0), r: .26, color: LIME, core: '#ffffff', life: 3.4 }); a.sfx('sn_snore'); a.sfx('boss_in', { vol: .5 }); }], [1.2, a => a.sfx('sn_snore', { pitch: 1.1 })], [1.78, a => a.sfx('sn_wake', { vol: .6 })], [2.32, a => a.sfx('swing_m')], [2.42, a => { const p = out(a.f, .25, 3.4, 4.6); a.sfx('sn_bite'); a.sfx('sn_bonk'); a.shake(.35, .3); a.fx.num({ at: p.setY(p.y + 1.6), text: 'BONK!', kind: 'crit', size: 1.6, life: .8 }); for (const id of IDS) fluff(a, p, id, 7); }], [2.72, a => say(a, 'bi', 'MINE!')], [3.0, a => say(a, 'sp', 'MINE!')], [3.26, a => say(a, 'si', 'MIIINE!')], [4.0, a => a.sfx('sn_growl', { pitch: .8 })], [4.35, a => { a.sfx('sn_roar'); a.shake(.5, .7); a.f.data.sqV += 6; a.fx.num({ at: out(a.f, 0, 6.0, 3), text: 'LUNCH!', kind: 'big', size: 1.25, life: 1 }); }]],
    tick(a, t) { seeThrough(a.f, t < 5.3); if (t > 5) a.orb?.stop(); },
  },
  outro: {
    clip: 'idle', dur: 6, cam: [[0, { at: [6, 3.6, 13], look: [0, 2.8, 1], fov: 40 }], [1.4, { at: [3, 2.9, 13.4], look: [0, 2.4, 1.5], fov: 34 }], [2.9, { at: [2, 2.5, 12.4], look: [0, 2.2, 1.4], fov: 32 }], [3.9, { at: [1.1, 1.3, 6.2], look: [0, .8, 0], fov: 32 }], [6, { at: [.7, 1.1, 5.2], look: [0, .8, 0], fov: 32 }]],
    at: [[0, a => { a.sfx('sn_down'); a.f.data.lost = true; }], [.9, a => a.sfx('sn_cough', { vol: .5 })], [1.35, a => say(a, 'sp', 'TCHOO.', { size: 1.2 })], [1.9, a => say(a, 'bi', 'BLESS YOU.', { size: 1.3 })], [2.4, a => { a.sfx('sn_la', { vol: .7 }); say(a, 'si', 'GOOD NIGHT!', { size: 1.3 }); }],
      [3.0, a => { a.sfx('sn_shrink'); a.fx.shards({ at: a.pt(1, 0, 2), n: 60, colors: PETALS, speed: 6, up: 8, size: .24, life: 2.4, grav: 3, r: 1.6 }); a.fx.swirl({ at: a.pt(), r: 2.6, h: 4, color: '#ffb3d6', life: 1 }); }],
      [3.75, a => { const b = a.f, d = b.data; b.rig.root.visible = false; d.plant = a.add(prop(a, 'sprout', .01)); d.plant.position.copy(b.pos); d.plant.rotation.y = b.yaw; a.sfx('sn_pop', { pitch: 1.7 }); a.fx.ring({ at: b.pos, r: 1.6, color: LIME, kind: 'glow', life: .5 }); dust(a, b.pos.clone(), 1, 5); }], [5.0, a => { const p = a.pt(.3, .3, 1.2); a.sfx('sn_sneeze', { pitch: 2.3, vol: .5 }); a.f.data.hic = 1; a.fx.puff({ at: p, n: 4, color: '#fff3b0', size: .2, up: .3, life: .4 }); a.fx.num({ at: p.setY(p.y + .5), text: 'TCHOO', kind: 'info', size: .7, color: SUN, life: .8 }); }]],
    tick(a, t) { inStep(a, t); seeThrough(a.f, true); const d = a.f.data, o = d.plant; if (o) { const u = t - 3.75, k = 1.25 * (1 - Math.exp(-6 * u) * Math.cos(u * 15)); d.hic = (d.hic || 0) * .92; o.scale.set(k * (1 + d.hic * .25), k * (1 - d.hic * .35), k * (1 + d.hic * .25)); o.rotation.z = .07 * Math.sin(t * 3); } },
  },
  sounds: {
    sn_growl: [.55, S => { S.voice({ dur: .75, path: [[0, 88], [.35, 120], [1, 76]], form: [[300, 5, 1], [760, 6, .7], [1900, 6, .2]], rough: .8, rate: 31, breath: .2 }); }, { heavy: true }],
    sn_bite: [.8, S => { S.knock(0, 210, 1); S.knock(.03, 330, .6); S.noise({ dur: .05, f: 2600, type: 'hp', vol: .5 }); S.thump({ f: 120, to: 48, dur: .22, vol: .9 }); }],
    sn_ha: [.55, S => { S.voice({ dur: .36, path: [[0, 330], [1, 520]], form: [[700, 5, 1], [1350, 6, .8], [2700, 7, .3]], breath: .7, rough: .15, rate: 22 }); }],
    sn_sneeze: [.9, S => { S.noise({ dur: .07, f: 4200, type: 'hp', vol: .7 }); S.noise({ t: .05, dur: .45, f: 2600, to: 500, q: .8, vol: 1, a: .01 }); S.voice({ t: .04, dur: .34, path: [[0, 620], [.3, 760], [1, 260]], form: [[420, 5, 1], [900, 5, .8], [2300, 6, .3]], breath: .5, rough: .3, rate: 40 }); S.thump({ t: .05, f: 160, to: 50, dur: .3, vol: .6 }); }],
    sn_spit: [.5, S => { S.noise({ dur: .05, f: 1500, q: 2, vol: .6 }); S.tone({ t: .01, dur: .14, f: 520, to: 190, wave: 'sine', vol: .8, a: .002 }); S.click(0, .4, 1200); }],
    sn_song: [.6, S => { [[0, .55, 523], [.55, .4, 659], [.95, .7, 784], [1.65, .4, 1047], [2.05, .35, 880], [2.4, 1.25, 1047]].forEach(([t, l, f]) => S.voice({ t, dur: l + .08, path: [[0, f * .97], [.12, f], [1, f]], form: [[650, 5, 1], [1080, 6, .9], [2900, 7, .5]], vib: .028, breath: .08, vol: .8 })); S.echo(.21, .35, 3); }, { tonal: true }],
    sn_la: [.5, S => { [[0, .3, 784], [.32, .7, 659]].forEach(([t, l, f]) => S.voice({ t, dur: l, path: [[0, f * .95], [.2, f], [1, f]], form: [[720, 5, 1], [1150, 6, .9], [2900, 7, .4]], vib: .03, vol: .8 })); S.echo(.18, .3, 2); }, { tonal: true }],
    sn_cough: [.6, S => { for (const t of [0, .2]) { S.noise({ t, dur: .12, f: 1700, to: 700, q: 1, vol: .7 }); S.voice({ t, dur: .15, path: [[0, 420], [1, 250]], form: [[600, 5, 1], [1300, 5, .6]], breath: .6, rough: .6, rate: 45, vol: .8 }); } }],
    sn_bonk: [.8, S => { S.knock(0, 290, 1); S.knock(.012, 430, .8); S.tone({ dur: .4, f: 300, to: 210, wave: 'sine', vol: .5, vib: .05, rate: 24 }); [0, .09, .18, .27].forEach((t, i) => S.bell(.12 + t, [1568, 1319, 1760, 1175][i], .2, .35)); }],
    sn_down: [.7, S => { S.tone({ dur: .95, f: 760, to: 150, wave: 'tri', vol: .8, vib: .05, rate: 11 }); S.thump({ t: .9, f: 110, to: 45, dur: .25, vol: .9 }); S.noise({ t: .9, dur: .2, f: 600, vol: .3 }); }],
    sn_wake: [.5, S => { S.tone({ dur: .3, f: 260, to: 900, wave: 'tri', vol: .8, vib: .03, rate: 16 }); S.pluck({ t: .26, f: 1047, dur: .3, vol: .5 }); }],
    sn_open: [.8, S => { S.whoosh(0, .7, 200, 900, 400, .5, 1); [523, 659, 784, 1047, 1319].forEach((f, i) => S.pluck({ t: .08 + i * .07, f, dur: .9, vol: .5, bright: .6 })); S.partials?.({ t: .4, f: 1047, dur: 1.4, vol: .3 }); S.echo(.16, .3, 3); }, { tonal: true }],
    sn_shut: [.6, S => { S.whoosh(0, .35, 700, 300, 120, .6, 1); S.knock(.3, 150, 1); S.thump({ t: .3, f: 120, to: 45, dur: .3, vol: .8 }); }],
    sn_roots: [.8, S => { S.thump({ f: 95, to: 38, dur: .4, vol: 1, drive: 2 }); S.grains({ dur: .5, n: 22, lo: 160, hi: 700, kind: 'wood', vol: .7 }); S.noise({ dur: .4, f: 900, to: 250, vol: .5 }); }, { heavy: true }],
    sn_push: [.65, S => { S.voice({ dur: .9, path: [[0, 140], [.8, 210], [1, 150]], form: [[330, 6, 1], [700, 6, .7], [1700, 6, .3]], rough: .4, rate: 30, breath: .3 }); S.voice({ dur: .9, path: [[0, 290], [.8, 400], [1, 300]], form: [[420, 6, 1], [1200, 6, .6]], rough: .3, rate: 26, breath: .4, vol: .5 }); S.grains({ dur: .9, n: 14, lo: 120, hi: 420, kind: 'wood', vol: .4 }); }],
    sn_pop: [.9, S => { S.tone({ dur: .13, f: 170, to: 720, wave: 'sine', vol: 1, a: .002 }); S.noise({ t: .1, dur: .1, f: 1400, vol: .6 }); S.thump({ t: .1, f: 150, to: 50, dur: .3, vol: .8 }); }],
    sn_whip: [.75, S => { S.whoosh(0, 1.15, 160, 720, 200, 1, .9); S.noise({ dur: 1.1, f: 420, q: .8, vol: .35, a: .2 }); S.grains({ dur: 1.1, n: 20, lo: 200, hi: 900, kind: 'wood', vol: .3 }); }],
    sn_knot: [.6, S => { [0, .12, .24, .4].forEach((t, i) => S.tone({ t, dur: .12, f: [330, 500, 380, 620][i], to: [500, 330, 620, 260][i], wave: 'tri', vol: .6 })); S.grains({ dur: .6, n: 9, lo: 300, hi: 900, kind: 'wood', vol: .4 }); }],
    sn_bell: [.6, S => { for (const t of [0, .13, .26, .39]) S.bell(t, 1760, .5, .6); S.echo(.1, .3, 2); }],
    sn_roar: [.9, S => { S.voice({ dur: 1.15, path: [[0, 95], [.25, 150], [1, 80]], form: [[350, 5, 1], [800, 5, .8], [2100, 6, .3]], rough: .9, rate: 28, breath: .3 }); S.voice({ t: .03, dur: 1.05, path: [[0, 420], [.3, 610], [1, 330]], form: [[600, 5, 1], [1500, 5, .7]], rough: .6, rate: 37, breath: .4, vol: .5 }); S.voice({ t: .06, dur: 1.0, path: [[0, 784], [.2, 1047], [1, 880]], form: [[700, 5, 1], [1150, 5, .8]], vib: .05, vol: .35 }); S.echo(.13, .3, 2); }, { heavy: true }],
    sn_snore: [.4, S => { S.voice({ dur: .65, path: [[0, 70], [1, 92]], form: [[240, 5, 1], [520, 5, .5]], rough: 1, rate: 24, breath: .7 }); S.tone({ t: .75, dur: .4, f: 900, to: 640, wave: 'sine', vol: .18 }); }],
    sn_step: [.35, S => { S.knock(0, 190 + S.rand(-30, 30), .8); S.thump({ f: 90, to: 50, dur: .1, vol: .5 }); }],
    sn_shrink: [.7, S => { S.tone({ dur: .8, f: 420, to: 1500, wave: 'tri', vol: .5, vib: .04, rate: 14 }); S.grains({ dur: .8, n: 14, lo: 900, hi: 2600, kind: 'glass', vol: .3 }); }],
    sn_talk_bi: [.5, S => { [0, .13, .25].forEach((t, i) => S.voice({ t, dur: .13, path: [[0, [120, 150, 105][i]], [1, [140, 120, 90][i]]], form: [[[500, 380, 620][i], 5, 1], [[1000, 1500, 900][i], 6, .7]], rough: .6, rate: 34, breath: .2 })); }],
    sn_talk_sp: [.45, S => { [0, .09, .18].forEach((t, i) => S.voice({ t, dur: .1, path: [[0, [420, 520, 460][i]], [1, [500, 430, 560][i]]], form: [[[500, 700, 420][i], 6, 1], [[1700, 1300, 1900][i], 6, .8]], breath: .35, rough: .2, rate: 30 })); }],
    sn_talk_si: [.45, S => { [[0, 587], [.15, 698], [.3, 523]].forEach(([t, f]) => S.voice({ t, dur: .2, path: [[0, f * .95], [.3, f], [1, f * .98]], form: [[650, 6, 1], [1150, 6, .8]], vib: .03, vol: .8 })); }, { tonal: true }],
  },
};
