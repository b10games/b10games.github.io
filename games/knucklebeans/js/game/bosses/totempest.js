// TOTEMPEST, the Stacked Storm (SPEC 8): a serpent of totem masks that swims through the sand. Every mask is a power: stone, wind, fire, thunder. The mask that works comes down to eye level,
// spins to the front and glows - hit THAT one: broken, its attack is gone for good, the pole falls over and the head lies in the sand. Other tricks: hide from the fire behind his own stone pillars,
// stand behind one when he bites (his teeth get stuck), hit the masks while he swims in circles around you.
// The body: every block is a bone of its own. Each frame a curve is drawn from the floor to the head, and the blocks are threaded on it (`shape` and `thread`), so he can stand, bite, fall and swim with any number of blocks.
import * as THREE from 'three';
import { clamp, lerp, damp, smooth, easeOut, rng, RAD, TAU } from '../../core/util.js';
import { hostOf, spot, r2, build, prop, mark, follow, surge, surges, dust } from './doodledoom.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, P = new V3(), P2 = new V3(), T3 = new V3(), q0 = new Q4(), q1 = new Q4(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const SAND = ['#f0a254', '#dd7a3d', '#f8c98a', '#b9512f'], DUST = '#f3cf9a', STONE = ['#a394c4', '#6f5f94', '#ffeccb'], CYAN = '#3df0e6';
const LOOK = { stone: { name: 'Stone', c: '#c58bff', d: ['#a394c4', '#6f5f94', '#ffeccb'] }, wind: { name: 'Wind', c: '#7ff4ff', d: ['#17b5aa', '#4fe0cc', '#ffeccb'] }, fire: { name: 'Fire', c: '#ff8f2a', d: ['#e8402a', '#ff8a2e', '#ffc52e'] }, thunder: { name: 'Thunder', c: '#ffe14a', d: ['#ffc62b', '#2c3f9e', '#fff07a'] } };
const MASKS = ['thunder', 'fire', 'wind', 'stone'], BODY = [...MASKS, 'v1', 'v2', 'v3', 'tail'], REST = { head: 6.02, thunder: 5.16, fire: 3.69, wind: 2.22, stone: .75, v1: -.62, v2: -1.82, v3: -2.9, tail: -3.8 };

// ---------- the body ----------
const alive = d => MASKS.filter(m => !d.out[m]), tall = d => [2.8, 3.2, 4.1, 5.0, 6.02][alive(d).length], reach = d => [4.4, 5, 5.6, 6.1, 6.6][alive(d).length], eye = (d, id) => 2.25 + (d.off[id] || 0);
/** how far below the head every block sits; broken masks leave no gap */
function offsets(d) { const o = {}; let s = 0, last = null; for (const n of BODY) { if (d.out[n]) continue; const m = MASKS.includes(n); s += !last ? (m ? .86 : .95) : m ? 1.47 : n === 'v1' ? 1.37 : n === 'v2' ? 1.2 : n === 'v3' ? 1.08 : .9; o[n] = s; last = n; } return o; }
const short = d => [.66, .74, .84, .92, 1][alive(d).length];
const N = 26, line = () => Array.from({ length: N }, () => new V3()), WANT = line();
/** the pole: L high, bent forward by B and to his left by S (radians at the head), swaying */
function pole(o, L, B, S, sway, w) {
  const y0 = Math.min(0, L - 1.6), len = L - y0, du = len / (N - 1); let x = 0, y = y0, z = 0;
  for (let i = 0; i < N; i++) { o[i].set(x, y, z); const k = i / (N - 1), u = k * len, e = Math.pow(k, 1.3), f = B * e + sway * .5 * k * Math.sin(u * .9 - w * 1.31), s = S * e + sway * k * Math.sin(u * .8 - w), c = Math.cos(s); x += Math.sin(s) * du; y += c * Math.cos(f) * du; z += c * Math.sin(f) * du; } return o;
}
function bezier(o, p) { for (let i = 0; i < N; i++) { const t = i / (N - 1), u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t; o[i].set(0, a * p[0] + b * p[2] + c * p[4] + e * p[6], a * p[1] + b * p[3] + c * p[5] + e * p[7]); } return o; }
/** [y, z] of four points: the bite that lands D metres ahead, and the fall on the nose */
const biting = (o, D, g) => bezier(o, [0, 0, 4.4 * g, -.5, 1.3 + 2.7 * g, D - 1.1 - 1.9 * g, 1.3, D - 1.1]), falling = (o, g) => bezier(o, [0, 0, 3.1 * g, .5, 1.0, 4.9 * g - 1.7, .42, 4.9 * g]);

/** threads the blocks on a line of points (in boss space, the head at the end) */
function thread(b, L, d, dt) {
  const head = b.bones.head, n = L.length - 1; let i = n, back = 0, seg = 0;
  const at = (s, p, t) => { while (i > 0) { seg = L[i].distanceTo(L[i - 1]); if (back + seg >= s) break; back += seg; i--; } if (i > 0) { t.copy(L[i]).sub(L[i - 1]).normalize(); p.copy(L[i]).addScaledVector(t, back - s); } else { t.copy(L[1]).sub(L[0]).normalize(); p.copy(L[0]).addScaledVector(t, back - s); } };
  const turn = (t, q) => d.flat ? q.setFromAxisAngle(Y, Math.atan2(t.x, t.z)).multiply(q1.setFromAxisAngle(X, Math.acos(clamp(t.y, -1, 1)))) : q.setFromAxisAngle(X, Math.atan2(t.z, t.y)).multiply(q1.setFromAxisAngle(Z, -Math.asin(clamp(t.x, -1, 1))));
  at(0, P, T3); head.position.copy(P); turn(T3, q0).multiply(q1.setFromAxisAngle(X, -Math.PI / 2 * d.hk)); if (d.look) q0.premultiply(q1.setFromAxisAngle(Y, d.look)); head.quaternion.premultiply(q0);
  const want = offsets(d); let k = 0; for (const m of BODY) {
    const o = b.bones['seg_' + m]; if (d.out[m]) continue; d.off[m] = damp(d.off[m] ?? want[m], want[m], 9, dt); at(d.off[m], P, T3); o.position.copy(P); d.low[m] = P.y; const spin = d.spinT - .07 * (7 - k), tw = Math.sin(d.time * 1.2 + k * 1.9) * .1 * (1 - .7 * d.hk) + (spin > 0 ? TAU * easeOut(spin / .6) : 0) + (d.castId === m ? TAU * easeOut(d.castT / .5) : 0); turn(T3, q0).multiply(q1.setFromAxisAngle(Y, tw)); o.quaternion.copy(q0); k++;
  }
}
/** a block that was knocked out: it flies, bounces twice and falls to dust */
function tumble(b, m, q, dt, a) {
  const o = b.bones['seg_' + m]; q.t += dt; const k = clamp((q.life - q.t) / .3); if (k <= 0) { o.scale.setScalar(.0001); return; }
  q.v.y -= 22 * dt; q.p.addScaledVector(q.v, dt); q.rot += q.w * dt; const y = a.ground(q.p.x, q.p.z) + .72; if (q.p.y < y && q.v.y < 0) { q.p.y = y; if (q.v.y < -3) { a.sfx('hit_wood', { at: q.p, pitch: .7, vol: .7 }); a.fx.puff({ at: q.p, n: 5, color: DUST, size: .4, spread: .7, life: .5 }); } q.v.y *= -.42; q.v.x *= .6; q.v.z *= .6; q.w *= .5; }
  if (k < 1 && !q.dust) { q.dust = true; a.fx.shards({ at: q.p, n: 12, colors: LOOK[m]?.d || ['#613070', '#17b5aa', '#ffeccb'], speed: 5, up: 4, size: .26, life: .9 }); a.sfx('shatter_s', { at: q.p, vol: .5 }); }
  o.position.copy(b.rig.root.worldToLocal(P.copy(q.p))); o.quaternion.setFromAxisAngle(Y, -b.yaw).multiply(q1.setFromAxisAngle(q.ax, q.rot)); o.scale.setScalar(k);
}
function knock(b, m, yaw, speed, a, life = 1.7) { const p = b.bones['seg_' + m].getWorldPosition(new V3()), s = Math.sin(yaw), c = Math.cos(yaw); b.data.out[m] = { t: 0, life, p, v: new V3(s * speed, 6.5, c * speed), ax: new V3(c, .2, -s).normalize(), rot: 0, w: 9 }; a.fx.puff({ at: p, n: 6, color: DUST, size: .5, spread: .8, life: .5 }); }
const faceAt = (b, id, o = new V3()) => b.bones['face_' + id].localToWorld(o.set(0, .75, 0)), headAt = (b, o = new V3()) => b.bones.head.localToWorld(o.set(0, .6, .9));

// ---------- things made here ----------
const geos = {}, mesh = (a, g) => { const m = new THREE.Mesh(g, a.run.mat); m.frustumCulled = false; return m; };
/** a stone pillar out of three carved blocks, 2.3 m high */
function pillar(a) {
  if (!geos.pillar) {
    const t = [], n = 6, r = rng(9), ring = (y, k, turn) => Array.from({ length: n }, (_, i) => { const w = (i / n + turn) * TAU; return [Math.sin(w) * k, y, Math.cos(w) * k]; }), wall = (A, B, c) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push([A[i], A[j], B[j], c], [A[i], B[j], B[i], c]); } }, cap = (A, y, c) => { for (let i = 0; i < n; i++) t.push([A[i], A[(i + 1) % n], [0, y, 0], c]); };
    [[-.6, .74, .95, .84], [.4, 1.24, .82, .74], [1.32, 1.95, .72, .58]].forEach(([y0, y1, k0, k1], i) => { const w = r() * .3, A = ring(y0, k0 * .86, w), B = ring(y0 + .12, k0, w), C = ring(y1 - .2, k1, w), D = ring(y1, k1 * .8, w); wall(A, B, STONE[1]); wall(B, C, i % 2 ? STONE[1] : STONE[0]); wall(C, D, STONE[2]); cap(D, y1 + (i === 2 ? .38 : .05), i === 2 ? STONE[2] : STONE[1]); }); geos.pillar = build(t);
  } return mesh(a, geos.pillar);
}
/** the jet of fire: a jagged tongue along +z, one metre long */
function jet(a, inner) {
  const key = 'jet' + inner; if (!geos[key]) {
    const t = [], n = 9, c = inner ? ['#fff3b0', '#ffd83a', '#ffb514'] : ['#ffa51f', '#ff7a12', '#f0480c'], m = inner ? .4 : .9, R = [[0, .12], [.3, .46], [.62, .8], [.86, .95]], at = (j, i) => { const [z, k] = R[j], w = (i + (j % 2) * .5) / n * TAU, q = k * (i % 2 ? 1.12 : .9); return [Math.sin(w) * q, Math.cos(w) * q, z]; };
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) t.push([at(j, i), at(j + 1, i), at(j, i + 1), c[Math.min(2, j)], m], [at(j, i + 1), at(j + 1, i), at(j + 1, i + 1), c[Math.min(2, j + (i % 2))], m]);
    for (let i = 0; i < n; i++) { const p = at(3, i), q = at(3, i + 1), w = (i + 1) / n * TAU; t.push([p, [Math.sin(w) * .8, Math.cos(w) * .8, i % 2 ? 1.18 : 1.02], q, c[2], m], [q, [0, 0, .98], p, c[1], m]); } geos[key] = build(t);
  } return mesh(a, geos[key]);
}
/** pillars stand for a while: a wall for everybody, a shelter from the fire and a trap for his teeth */
function raise(a, x, z) { const d = a.f.data, at = spot(a, x, z), o = a.add(pillar(a)); o.position.copy(at); o.rotation.y = x * 3.1 + z; o.scale.set(1, .02, 1); d.rocks.push({ o, at, t: 0, life: 6.5, wall: a.run.world.block?.(x, z, .8) }); while (d.rocks.length > 16) crumble(a, d.rocks[0]); }
function crumble(a, q, hard) { if (q.gone) return; q.gone = true; const L = a.f.data.rocks, i = L.indexOf(q); if (i >= 0) L.splice(i, 1); q.wall?.free?.(); a.remove(q.o); a.fx.shards({ at: P2.copy(q.at).setY(q.at.y + 1.2), n: hard ? 22 : 9, colors: STONE, speed: hard ? 8 : 3.5, up: 5, size: .3, life: 1, r: .5 }); dust(a, q.at, 1.4, 6); a.sfx(hard ? 'shatter_l' : 'shatter_s', { at: q.at, vol: hard ? 1 : .35 }); }
const sheltered = (b, me) => b.data.rocks.some(q => { const x = me.pos.x - b.pos.x, z = me.pos.z - b.pos.z, l = Math.hypot(x, z) || 1, u = ((q.at.x - b.pos.x) * x + (q.at.z - b.pos.z) * z) / l; return q.t > .15 && u > .5 && u < l + .3 && Math.abs((q.at.x - b.pos.x) * z - (q.at.z - b.pos.z) * x) / l < 1.05; });
function sandburst(a, at, r, n = 22) { a.fx.ring({ at, r: r * 1.6, color: DUST, kind: 'dust', life: .55 }); a.fx.shards({ at, n, colors: SAND, speed: 8, up: 10, size: .32, life: 1.3, r: r * .45 }); a.fx.crack({ at, r: r * 1.25, color: '#a4552f', life: 2 }); dust(a, at, r * 1.2, 10); }

// ---------- the attacks ----------
const cd = 7, open = (a, on) => { const p = a.f.parts[a.f.move?.def.mask]; if (p) { p.weak = on ? 1.5 : 1; p.share = on ? 1 : .7; } };
/** every attack of a mask: the mask comes to eye level, spins to the front, and stays open until the end */
const mask = (id, dur, body, at, tick) => ({ clip: 'cast', dur, cd, mask: id, rate: 3.4 / dur, at: [[0, a => { open(a, true); a.sfx('tt_mask'); a.fx.light({ at: faceAt(a.f, id), color: LOOK[id].c, power: 2, r: 9, life: .6 }); }], [.3, a => a.fx.ring({ at: faceAt(a.f, id), r: 1.6, color: LOOK[id].c, kind: 'glow', life: .35 })], ...at], body: (a, t, w) => { w.L = eye(a.f.data, id); w.rate = 9; body?.(a, t, w); }, tick, end: a => { const p = a.f.parts[id]; p.weak = 1; p.share = .7; a.fin?.(); } });
/** under the sand nobody can hit him; `end` brings him back whatever happens */
function under(b, on) { b.ghosted = on; b.solid = !on; b.data.sunk = on; if (on) b.free = true; else if (b.free) { b.free = false; b.run.world.push(b.pos, 1.3); b.pos.y = b.run.world.groundY(b.pos.x, b.pos.z); } }
function erupt(a, r, dmg) { const p = a.pt(); a.hurt({ circle: r }, dmg, { at: p, kb: 9, up: 11, y1: 3.5 }); a.sfx('tt_rise'); a.sfx('quake_l', { pitch: 1.1 }); a.shake(.75, .45); sandburst(a, p, r, 34); a.fx.spikes({ at: p, r: r * .8, n: 9, h: 1.5, color: '#dd7a3d', kind: 'rock', life: .7 }); a.f.data.jump = 0; }
const bitten = a => a.hit || (a.hit = a.pt(a.data.d || 5));

const MOVES = {
  bite: { clip: 'bite', dur: 3.5, cd: 1.5, body(a, t, w) { const d = a.f.data; if (t < .84) { w.L = tall(d) + .35; w.B = -.62 * smooth(t / .5); w.hk = .3; w.rate = 8; } else if (t < (a.data.n > 1 ? 1.5 : 2.5)) { w.curve = 'bite'; w.hk = 1; w.rate = t < 1.1 ? 34 : 14; w.D = Math.hypot(bitten(a).x - a.f.pos.x, a.hit.z - a.f.pos.z); w.tug = t > 1.3 ? Math.max(0, Math.sin((t - 1.3) * 9)) * .3 : 0; } else w.rate = 5; }, at: [
    [0, a => { mark(a, { circle: 2.3, ahead: a.data.d || 5 }, .95, { lock: .35 }); a.sfx('boss_warn', { vol: .5 }); a.sfx('tt_mask', { pitch: .8, vol: .5 }); }], [.6, a => { a.hit = a.pt(a.data.d || 5); }], [.82, a => { a.sfx('swing_l', { pitch: .8 }); a.sfx('tt_roar', { pitch: 1.6, vol: .3 }); }],
    [.95, a => { const p = bitten(a), d = a.f.data; a.hurt({ circle: 2.3 }, 18, { at: p, kb: 7, up: 5 }); a.sfx('quake_s'); a.shake(.5, .3); sandburst(a, p, 2.2, 16); a.fx.hit({ at: P2.copy(p).setY(p.y + .5), size: 2, kind: 'blunt' }); if (!(a.data.n > 1)) { d.stuck = true; a.f.weakAll = 1.2; } if (a.host) { const i = d.rocks.findIndex(q => Math.hypot(q.at.x - p.x, q.at.z - p.z) < 2.2); if (i >= 0) a.send('crunch', { x: r2(d.rocks[i].at.x), z: r2(d.rocks[i].at.z) }); } }],
    [1.35, a => { if (a.host && a.data.n > 1 && !a.f.dead) { const H = hostOf(a), t = H.target(a.f); if (t && H.dist(a.f) < 12) H.attack(a.f, 'bite', { d: r2(clamp(H.dist(a.f), 3, reach(a.f.data))), n: a.data.n - 1 }); } }], ...[1.75, 2.15].map(t => [t, a => { a.sfx('boing', { pitch: .6, vol: .35 }); a.fx.shards({ at: bitten(a), n: 6, colors: SAND, speed: 4, up: 5, size: .18, life: .7 }); }]), [2.5, a => { a.f.data.stuck = false; a.f.weakAll = 1; a.fx.shards({ at: bitten(a), n: 12, colors: SAND, speed: 5, up: 8, size: .22, life: .9 }); }]],
    tick(a, t, dt) { follow(a, dt, [[0, .58]], 6); }, end: a => { a.f.data.stuck = false; a.f.weakAll = 1; } },
  dig: { clip: 'cast', dur: 3.5, cd: 7, rate: .62, body(a, t, w) { const d = a.f.data; if (t < .55) { w.L = lerp(tall(d), -9, (t / .5) ** 2); w.rate = 60; } else if (t < 2.05) { w.L = -9; w.rate = 60; } else if (t < 2.4) { w.L = tall(d) + 1.3; w.rate = 24; w.B = -.15; } else w.rate = 6; }, at: [
    [0, a => { a.sfx('tt_dig'); a.fx.ring({ at: a.pt(), r: 3.4, color: DUST, kind: 'dust', life: .5 }); }], [.25, a => dust(a, a.pt(), 2, 8)], [.52, a => { under(a.f, true); }], [.64, a => { a.red = a.warn({ circle: 3 }, 1.41); a.sfx('boss_warn', { vol: .5 }); }], [1.2, a => a.sfx('tt_dig', { pitch: 1.2, vol: .6 })],
    [1.7, a => { a.lock = true; if (a.host) a.send('here', { x: r2(a.f.pos.x), z: r2(a.f.pos.z) }); a.sfx('quake_s', { vol: .6 }); }], [2.05, a => { under(a.f, false); erupt(a, 3, 20); }], [2.95, a => { if (a.host && a.data.n > 1 && !a.f.dead) hostOf(a).attack(a.f, 'dig', { n: a.data.n - 1 }); }]],
    tick(a, t, dt) {
      const b = a.f; if (t > .55 && t < 2.05) { if ((a.puff = (a.puff || 0) - dt) < 0) { a.puff = .07; a.fx.puff({ at: a.pt(), n: 2, color: DUST, size: .5, spread: 1.2, up: 1.1, life: .5 }); a.fx.shards({ at: a.pt(), n: 2, colors: SAND, speed: 3, up: 4, size: .2, life: .6, r: 1 }); } }
      if (t > .55 && !a.lock) { if (a.host && b.target && !b.target.dead) { const x = b.target.pos.x - b.pos.x, z = b.target.pos.z - b.pos.z, l = Math.hypot(x, z), s = Math.min(l, 13.5 * dt); if (l > .05) { b.pos.x += x / l * s; b.pos.z += z / l * s; if (l > 1) b.yaw = Math.atan2(x, z); b.run.world.push(b.pos, 1.3); b.pos.y = b.y0 = b.run.world.groundY(b.pos.x, b.pos.z); } } a.red?.move(a.pt(), 0); }
    }, end: a => { a.red?.stop?.(); under(a.f, false); } },
  // ---------- stone: pillars in rows. Step into a gap; they stay standing and can be used
  stone: mask('stone', 3.7, (a, t, w) => { if (t > .35 && t < .92) { w.L += 1.5; w.rate = 7; } else if (t >= .92 && t < 1.3) { w.L -= .55; w.rate = 30; } }, [
    [.2, a => { a.row = []; (a.data.w || [a.f.yaw]).forEach((w, k) => { for (let i = 0; i < 4; i++) { const r = 3.6 + i * 2.4, x = a.f.pos.x + Math.sin(w) * r, z = a.f.pos.z + Math.cos(w) * r; if (a.run.world.free(x, z, .6)) a.row.push({ x, z, t: 1.02 + i * .13 }); } }); for (const q of a.row) a.warn({ circle: 1.35 }, q.t - .2, { at: spot(a, q.x, q.z) }); a.sfx('boss_warn', { vol: .5, pitch: .8 }); }],
    [.96, a => { a.sfx('king_step'); a.shake(.6, .35); a.fx.ring({ at: a.pt(), r: 5, color: DUST, kind: 'dust', life: .4 }); dust(a, a.pt(), 2.4, 8); }]], (a, t, dt) => {
    follow(a, dt, [[0, .2]], 5); for (const q of a.row || []) if (!q.up && t >= q.t) { q.up = true; const at = spot(a, q.x, q.z); a.hurt({ circle: 1.35 }, 18, { at, kb: 5, up: 10 }); raise(a, q.x, q.z); a.sfx('e_nip', { at, pitch: .6, vol: .5 }); a.shake(.2, .15); a.fx.shards({ at, n: 8, colors: [...SAND, ...STONE], speed: 5, up: 7, size: .24, life: .8 }); a.fx.ring({ at, r: 2, color: DUST, kind: 'dust', life: .35 }); }
  }),
  // ---------- wind: he sucks everybody in and blows them away. Run from the start
  wind: mask('wind', 4.4, (a, t, w) => { if (t > .6 && t < 2.45) { w.B = .28; w.sw = .3; w.rate = 5; } else if (t >= 2.45 && t < 2.9) { w.B = -.3; w.rate = 20; } else if (t > 2.9) { w.B = .5; w.sw = .3; w.rate = 4; } }, [
    [.55, a => { a.red = a.warn({ circle: 5 }, 1.93); a.sfx('wind_l'); a.next = .6; }], [1.5, a => a.sfx('wind_l', { pitch: 1.25 })],
    [2.48, a => { const p = a.pt(); a.hurt({ circle: 5 }, 21, { at: p, kb: 17, up: 8, y1: 4 }); a.sfx('wind_s', { pitch: .7 }); a.sfx('e_boom', { pitch: 1.2 }); a.shake(.7, .4); for (const [r, s] of [[6.5, 0], [8.5, .07], [10.5, .14]]) a.fx.ring({ at: p, r, h: 1.4, color: s ? '#d8fff4' : LOOK.wind.c, kind: s ? 'dust' : 'glow', life: .5, delay: s }); a.fx.boom({ at: P2.copy(p).setY(p.y + 1.4), r: 3.6, kind: 'light', color: LOOK.wind.c, color2: '#ffffff', life: .4 }); a.fx.shards({ at: p, n: 22, colors: [...SAND, '#d8fff4'], speed: 13, up: 4, size: .24, life: .8, r: 1.5 }); }]], (a, t, dt) => {
    follow(a, dt, [[0, 2.3]], 1.6); if (t < .6 || t > 2.45) return; const b = a.f, me = a.run.me, x = b.pos.x - me.pos.x, z = b.pos.z - me.pos.z, l = Math.hypot(x, z); if (!me.dead && l < 14 && l > 1.8) { const v = 3.6 * smooth((t - .6) / .5) * clamp((15 - l) / 5); me.pull = { x: x / l * v, z: z / l * v }; }
    while (t > a.next) { a.next += .085; const w = a.rand() * TAU, r = 5 + a.rand() * 7, at = a.pt(); at.x += Math.sin(w) * r; at.z += Math.cos(w) * r; at.y += .3 + a.rand() * 1.4; a.fx.wave({ at, yaw: w + Math.PI, len: r - 1, w: .7, h: .5, color: '#c9fff2', core: '#ffffff', kind: 'light', life: .42 }); a.fx.puff({ at, n: 1, color: DUST, size: .4, dir: w + Math.PI, speed: 8, life: .5 }); }
  }),
  // ---------- fire: one long breath from side to side. Behind him, or behind a stone pillar, it is cool
  fire: mask('fire', 4.3, (a, t, w) => { w.B = t < .95 ? -.18 : t < 2.75 ? .22 : .1; }, [
    [0, a => { a.red = mark(a, { arc: 190, r: 10.5, r0: 1.4 }, 1.06, { lock: .55 }); a.sfx('boss_warn', { vol: .5 }); }], [.5, a => { a.y0 = a.f.yaw; a.fx.shards({ at: faceAt(a.f, 'fire'), n: 10, colors: LOOK.fire.d, speed: 3, up: 3, size: .16, life: .6, glow: true }); }], [.7, a => { a.sfx('fire_on'); }], [1, a => { a.red?.stop?.(); a.sfx('fire_burst'); a.hot = [a.add(jet(a, 0)), a.add(jet(a, 1))]; a.fin = () => { for (const o of a.hot || []) a.remove(o); a.hot = null; }; a.once = new Set(); a.shake(.35, 1.6); }], [1.7, a => a.sfx('fire_burst', { pitch: .9, vol: .7 })], [2.75, a => { a.fin?.(); a.fx.puff({ at: faceAt(a.f, 'fire'), n: 8, color: '#6d5a68', size: .4, up: 2, spread: .4, life: .9 }); }]], (a, t, dt) => {
    follow(a, dt, [[0, .48]], 6); const b = a.f; if (a.y0 === undefined || t < .5) return; const s = a.data.side || 1, k = t < 1 ? 0 : clamp((t - 1) / 1.7); if (t < 2.9) b.yaw = a.y0 + s * RAD * 80 * lerp(-1, 1, smooth(k)) * smooth((t - .5) / .4); if (!a.hot) return;
    const from = faceAt(b, 'fire'), to = a.pt(10.4, 0, .35), l = from.distanceTo(to), f = Math.min(1, (t - 1) / .16) * clamp((2.75 - t) / .15); a.hot.forEach((o, i) => { o.position.copy(from); o.lookAt(to); o.rotateZ(t * (i ? -9 : 7)); const z = (i ? 1.02 : 1.65) * (.88 + .16 * Math.sin(t * 47 + i * 2)); o.scale.set(z, z * .82, l * (i ? .82 : 1) * f); });
    a.hurt({ arc: 26, r: 10.5, r0: 1.4 }, 20, { once: { has: q => a.once.has(q) || sheltered(b, q), add: q => a.once.add(q) }, kb: 6, up: 3 }); if ((a.puff = (a.puff || 0) - dt) < 0) { a.puff = .06; const r = 3 + a.rand() * 7.5; a.fx.shards({ at: a.pt(r, (a.rand() - .5) * 2, .4), n: 2, colors: LOOK.fire.d, speed: 3, up: 5, size: .2, life: .5, glow: true }); a.fx.light({ at: a.pt(6, 0, 1), color: LOOK.fire.c, power: 1.6, r: 9, life: .15 }); }
  }),
  // ---------- thunder: it strikes where you were. Keep running
  thunder: mask('thunder', 4.5, (a, t, w) => { w.sw = .26; w.B = t > 3.1 ? .3 : -.1; }, [
    ...[.45, 1, 1.55, 2.1, 2.65].map((t, i) => [t, a => { const n = a.data.n || 4; if (i >= n || !a.host) return; const p = hostOf(a).beans().map(q => { const v = q.vel || {}, k = i % 2 ? .45 : .1; return [r2(q.pos.x + (v.x || 0) * k), r2(q.pos.z + (v.z || 0) * k)]; }); a.send('zap', { p, i }); }]), ...[.5, 1.05, 1.6, 2.15].map(t => [t, a => { const f = faceAt(a.f, 'thunder'), s = a.f.yaw + Math.PI / 2; for (const k of [1, -1]) a.fx.bolt({ from: f, to: P2.set(f.x + Math.sin(s) * k * 1.7, f.y + .9, f.z + Math.cos(s) * k * 1.7), color: LOOK.thunder.c, core: '#ffffff', w: .09, life: .25 }); a.fx.bolt({ from: f, to: new V3(f.x, f.y + 9, f.z), color: LOOK.thunder.c, w: .12, life: .2 }); a.sfx('bolt_l', { vol: .35, pitch: 1.2 }); }])], (a, t, dt) => follow(a, dt, [[0, 3]], 2)),
  // ---------- short of masks he throws himself down and sweeps the floor like the hand of a clock. Jump over him
  whip: { clip: 'stun', dur: 3.7, cd: 6, body(a, t, w) { if (t < .45) { w.L += .5; w.B = -.4; w.rate = 9; } else if (t < 2.75) { w.curve = 'fall'; w.hk = 1; w.rate = 12; } else w.rate = 5; }, at: [
    [0, a => { a.n = Math.min(6.6, 4.9 * short(a.f.data) + 1.9); a.warn({ circle: a.n }, 1.05); a.sfx('boss_warn', { vol: .5 }); a.sfx('tt_mask', { pitch: .75, vol: .5 }); }], [.72, a => { a.sfx('quake_s'); a.shake(.4, .25); dust(a, a.pt(3), 2, 8); }], [1.02, a => { a.y0 = a.f.yaw; a.once = new Set(); a.turn = 0; a.sfx('swing_l', { pitch: .7 }); }], [1.75, a => a.sfx('swing_l', { pitch: .8 })], [2.4, a => { a.sfx('hit_heavy', { pitch: .7, vol: .5 }); a.f.weakAll = 1.25; }], [3.2, a => { a.f.weakAll = 1; }]],
    tick(a, t, dt) {
      follow(a, dt, [[0, .4]], 5); if (a.y0 === undefined || t > 2.42) return; const b = a.f, k = clamp((t - 1.02) / 1.36), w = (a.data.side || 1) * TAU * 1.7 * (k * k * (3 - 2 * k) * .55 + k * .45); b.yaw = a.y0 + w; if (Math.abs(w) > (a.turn + 1) * TAU * .85) { a.turn++; a.once.clear(); }
      a.hurt({ line: a.n - .6, w: .9, ahead: .6 }, 17, { once: a.once, kb: 8, up: 7, y1: .95 }); if ((a.puff = (a.puff || 0) - dt) < 0) { a.puff = .045; for (const m of [a.n * .5, a.n - .6]) { const at = a.pt(m); a.fx.puff({ at, n: 1, color: DUST, size: .6, spread: .5, up: 1.3, life: .5 }); a.fx.shards({ at, n: 1, colors: SAND, speed: 4, up: 4, size: .22, life: .6 }); } }
    }, end: a => { a.f.weakAll = 1; } },
  // ---------- he swims in rings around everybody, the ring closes, and he comes up in the middle
  coil: { clip: 'move', dur: 7.1, cd: 16, body(a, t, w) { const d = a.f.data; if (t < .55) { w.L = lerp(tall(d), -9, (t / .5) ** 2); w.rate = 60; } else if (t < 5.95) { w.L = -9; w.rate = 60; if (t > .9 && t < 4.95) w.coil = a; } else if (t < 6.3) { w.L = tall(d) + 1.3; w.rate = 24; } else w.rate = 6; }, at: [
    [0, a => { a.sfx('tt_dig'); a.fx.ring({ at: a.pt(), r: 3.4, color: DUST, kind: 'dust', life: .5 }); dust(a, a.pt(), 2, 8); }], [.52, a => under(a.f, true)], [.7, a => { const b = a.f; b.pos.x = a.data.x ?? b.pos.x; b.pos.z = a.data.z ?? b.pos.z; b.pos.y = b.y0 = a.ground(b.pos.x, b.pos.z); if (b.net) { b.net.x = b.pos.x; b.net.z = b.pos.z; } a.mid = b.pos.clone(); a.warn({ ring: 6.7, w: 2.3 }, .95, { at: a.mid }); a.sfx('boss_warn'); }],
    [.95, a => { a.f.ghosted = false; a.once = new Set(); a.beat = .9; a.sfx('tt_roar', { vol: .6 }); }], [2.4, a => a.sfx('tt_dig', { vol: .7 })], [3.6, a => a.sfx('tt_dig', { vol: .7, pitch: 1.15 })], [4.7, a => { a.warn({ circle: 4.3 }, 1.25, { at: a.mid }); a.sfx('boss_warn', { pitch: .8 }); }], [4.9, a => { a.f.ghosted = true; a.sfx('quake_s'); }], [5.95, a => { under(a.f, false); erupt(a, 4.3, 22); surge(a, a.pt(), { r: 4, max: 15, v: 11, dmg: 12, cols: ['#dd7a3d', '#f8c98a', '#b9512f'] }); }]],
    tick(a, t, dt) {
      if (a.host && a.mid && t < 5.95) { a.f.pos.x = a.mid.x; a.f.pos.z = a.mid.z; } if (!a.once || t > 4.95) return; if ((a.beat -= dt) < 0) { a.beat = .9; a.once.clear(); a.shake(.15, .2); } const b = a.f, d = b.data; a.puff = (a.puff || 0) - dt; const go = a.puff < 0; if (go) a.puff = .1;
      for (const m of BODY) { if (d.out[m]) continue; const y = d.low[m]; if (y > -.55) a.hurt({ circle: .95 }, 17, { at: b.bones['seg_' + m].getWorldPosition(P).setY(a.ground(P.x, P.z)), y1: clamp(y + .55, .35, 2.4), once: a.once, kb: 6, up: 6 }); if (go && Math.abs(y) < .8) { const p = b.bones['seg_' + m].getWorldPosition(P2).setY(b.y0); a.fx.puff({ at: p, n: 2, color: DUST, size: .7, spread: .8, up: 1.8, life: .6 }); a.fx.shards({ at: p, n: 2, colors: SAND, speed: 4, up: 6, size: .28, life: .7 }); } }
    }, end: a => under(a.f, false) },
  roar: { clip: 'roar', dur: 2.4, body(a, t, w) { w.L = tall(a.f.data) + (t < .5 ? -.8 : .4); w.B = t < .5 ? .3 : -.12; w.rate = t < .5 ? 8 : 22; w.sw = .35; }, at: [[0, a => { a.f.data.spinT = 0; a.sfx('tt_mask', { pitch: .7 }); a.warn({ circle: 4.6 }, .66); }], [.6, a => { a.sfx('tt_roar'); a.hurt({ circle: 4.6 }, 17, { kb: 12, up: 6 }); a.shake(.9, .9); const p = a.pt(); a.fx.ring({ at: p, r: 12, color: CYAN, kind: 'glow', life: .6 }); a.fx.light({ at: headAt(a.f), color: CYAN, power: 2.6, r: 24, life: .8 }); sandburst(a, p, 3.4, 26); surge(a, p, { r: 3.4, max: 17, v: 12, dmg: 12, cols: ['#dd7a3d', '#f8c98a', '#b9512f'] }); }], [1.15, a => surge(a, a.pt(), { r: 3, max: 17, v: 12, dmg: 12, cols: ['#dd7a3d', '#f8c98a', '#b9512f'] })]] },
};
/** the path of the coil: a point `s` metres behind the head, in the space of the boss */
function ringPath(a, t, s, o) {
  const b = a.f, u = clamp(t - .9, 0, 4.05), R = lerp(7.8, 5.2, smooth(u / 3.6)), way = q => 1.12 * q + .12 * q * q, dir = a.data.dir || 1, w0 = a.data.w || 0, gone = way(u) - s / R, y = 2.05 * Math.sin(gone * 6 - .5) + .3, inn = smooth((gone * R + .5) / 2.5), out = smooth(((way(3.95) - gone) * R) / 2.5), w = w0 + dir * gone; o.set(a.mid.x + Math.sin(w) * R - b.pos.x, lerp(-3.2, y, inn * out), a.mid.z + Math.cos(w) * R - b.pos.z); return o.applyAxisAngle(Y, -b.yaw);
}

// ---------- what he thinks (only on the host) ----------
function choose(b, H, list) {
  const d = b.data; if (d.plan.length) { const i = d.plan.findIndex(n => list.some(q => q[0] === n && q[1] > 0) && H.ready(b, n)); if (i === 0) { const n = d.plan.shift(); d.last = n; d.wait = 1; return H.attack(b, n, list.find(q => q[0] === n)[2]); } if (MOVES[d.plan[0]].mask && d.out[d.plan[0]]) d.plan.shift(); }
  const L = list.filter(q => q[1] > 0 && q[0] !== d.last && H.ready(b, q[0])); let s = L.reduce((n, q) => n + q[1], 0) * H.rand(); for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = lerp(.25, .85, b.hp / b.max) + H.rand() * .4; return H.attack(b, q[0], q[2]); } return false;
}
/** one row of pillars towards everybody, and more rows in between when he is angry */
function rows(b, H, n) { const L = H.beans().map(q => Math.atan2(q.pos.x - b.pos.x, q.pos.z - b.pos.z)), w = L[0] ?? b.yaw; for (const k of [.62, -.62, 1.24, -1.24]) if (L.length < n) L.push(w + k); return L.slice(0, 5).map(r2); }

const setup = d => { if (d.out) return d; Object.assign(d, { out: {}, off: {}, low: {}, pts: null, hk: 0, look: 0, time: 0, spinT: 9, castT: 0, castId: null, jump: 9, surges: [], rocks: [], zaps: [], plan: ['bite', 'stone', 'fire', 'dig', 'thunder', 'wind'] }); return d; };
export default {
  id: 'totempest', name: 'TOTEMPEST', title: 'The Stacked Storm', model: 'b_totempest', hp: 5200, r: 1.25, h: 6, speed: 3, accel: 5, body: false, colors: ['#17b5aa', '#e8402a', '#ffc62b', '#7a4488'], music: 'boss2', camera: .38, sfx: { hurt: 'hit_wood' }, phases: [.66, .33], moves: MOVES,
  parts: [...['stone', 'wind', 'fire', 'thunder'].map(id => ({ id, name: LOOK[id].name, bone: 'seg_' + id, r: 1.2, hp: 470, share: .7, on: b => { const m = b.move?.def.mask; return !(m && m !== id && !b.data.out?.[m]); } })), { id: 'head', bone: 'head', at: [0, .7, .5], r: 1.4, weak: 1.4, show: false, on: b => b.stunT > 0 || !!b.data.stuck || !!b.data.out && alive(b.data).length < 3 }, { id: 'post', bone: 'root', at: [0, 1, 0], r: 1.35, weak: 1, show: false, on: b => !b.data.sunk }],
  intro: { clip: 'intro', dur: 5, tick(a, t) { a.f.data.film = t; }, cam: [[0, { at: [2.6, .7, 6.4], look: [-1, .5, -10], fov: 40 }], [1.1, { at: [2.4, .7, 6.2], look: [1, .5, -5], fov: 42 }], [1.95, { at: [2, .75, 6], look: [0, .4, 0], fov: 44 }], [2.36, { at: [2, .75, 6], look: [0, .4, 0], fov: 42 }], [2.4, { at: [-3.8, .9, 10.5], look: [0, 3.4, 0], fov: 60 }, 'cut'], [3.05, { at: [-3, 1.1, 9.4], look: [0, 4.7, 0], fov: 58 }], [3.4, { at: [-1.8, 1.4, 8.6], look: [0, 5.6, .5], fov: 54 }], [4.3, { at: [-1.2, 1.6, 9], look: [0, 5.2, .5], fov: 54 }], [5, { at: [0, 4.4, 16.5], look: [0, 3.4, 0], fov: 56 }]],
    at: [[.02, a => a.sfx('tt_dig')], [.9, a => a.sfx('tt_dig', { pitch: 1.15 })], ...Array.from({ length: 24 }, (_, i) => [.05 + i * .08, a => { const p = a.f.bones.head.getWorldPosition(new V3()); p.y = a.ground(p.x, p.z); a.fx.puff({ at: p, n: 2, color: DUST, size: .55, spread: .8, up: 1.4, life: .7 }); a.fx.shards({ at: p, n: 2, colors: SAND, speed: 3, up: 4, size: .2, life: .6, r: .8 }); }]), [1.95, a => { a.sfx('boing', { pitch: .6, vol: .3 }); dust(a, a.pt(), 1.5, 5); }],
      [2.4, a => { const p = a.pt(); a.sfx('tt_rise'); a.sfx('quake_l'); a.shake(.9, .6); sandburst(a, p, 4.2, 44); a.fx.spikes({ at: p, r: 2.4, n: 9, h: 1.7, color: '#dd7a3d', kind: 'rock', life: 1.4 }); a.f.data.jump = 0; a.f.data.spinT = -.15; }], [3.14, a => { a.sfx('tt_roar'); a.shake(.9, 1); a.fx.ring({ at: a.pt(), r: 15, color: CYAN, kind: 'glow', life: .7 }); a.fx.light({ at: headAt(a.f), color: CYAN, power: 2.4, r: 22, life: .9 }); }], ...['stone', 'wind', 'fire', 'thunder'].map((id, i) => [2.72 + i * .1, a => { const p = faceAt(a.f, id); a.sfx('tt_mask', { pitch: .8 + i * .12, vol: .6 }); a.fx.light({ at: p, color: LOOK[id].c, power: 1.6, r: 6, life: .5 }); }])] },
  outro: { clip: 'die', dur: 4.4, tick(a, t) { a.f.data.film = t; }, cam: [[0, { at: [-4.4, 2.6, 13.5], look: [0, 3.2, 0], fov: 52 }], [1.1, { at: [-3.4, 2.3, 12], look: [0, 2.8, 0], fov: 50 }], [1.9, { at: [-1.5, 1.5, 7.4], look: [0, 1.1, .4], fov: 42 }], [3.1, { at: [.5, 1.2, 6], look: [0, .9, .4], fov: 40 }], [4.4, { at: [1, 1.4, 6.6], look: [0, .6, .2], fov: 42 }]],
    at: [[.02, a => { a.sfx('tt_break'); a.sfx('hit_heavy'); a.shake(.6, .5); }], ...BODY.slice(0, 7).reverse().map((m, i) => [.5 + i * .16, a => { if (a.f.data.out[m]) return; knock(a.f, m, a.f.yaw + (i % 2 ? 1 : -1) * (1.62 + i * .1), 4.2 + i * .35, a, 2.3); a.sfx('tt_break', { pitch: .85 + i * .07, vol: .8 }); a.shake(.35, .2); }]), [1.92, a => { a.sfx('quake_s'); a.sfx('boing', { pitch: .7, vol: .5 }); a.shake(.5, .3); a.fx.ring({ at: a.pt(), r: 4.5, color: DUST, kind: 'dust', life: .5 }); dust(a, a.pt(), 2.4, 10); }], [2.35, a => a.sfx('tick', { pitch: .8 })], [2.7, a => a.sfx('tick', { pitch: 1 })], [3.2, a => { a.sfx('tt_dig', { pitch: 1.3 }); dust(a, a.pt(), 1.6, 8); }], [3.75, a => dust(a, a.pt(), 1.4, 6)], [4.15, a => { a.sfx('boing', { pitch: 1.6, vol: .5 }); a.fx.shards({ at: a.pt(), n: 14, colors: [...SAND, '#17b5aa', '#ffc62b'], speed: 4, up: 7, size: .2, life: 1 }); }]] },
  on: {
    here(b, { x, z }) { b.pos.x = x; b.pos.z = z; b.pos.y = b.y0 = b.run.world.groundY(x, z); if (b.net) { b.net.x = x; b.net.z = z; } b.move?.c.red?.move(b.pos, 0); },
    zap(b, { p, i }, a) { for (const [x, z] of p) { const at = spot(a, x, z); a.fx.warn({ at, circle: 2.1, time: .85 }); setup(b.data).zaps.push({ at, t: .85 }); } a.sfx('light', { vol: .3, pitch: 1.2 + i * .1 }); },
    crunch(b, { x, z }, a) { const q = b.data.rocks.find(e => Math.hypot(e.at.x - x, e.at.z - z) < .3); if (q) crumble(a, q, true); const at = spot(a, x, z); a.sfx('hit_crit', { at }); a.sfx('clang', { at }); a.fx.num({ at: P2.copy(at).setY(at.y + 3), text: 'OUCH, MY TEETH!', kind: 'info' }); a.shake(.5, .3); if (a.host && !b.dead) hostOf(a).stun(b, 2.9); },
  },
  onPhase(b, n, a) { if (a.host) setup(b.data).next = 'roar'; },
  onPartBreak(b, id, a) {
    const d = setup(b.data), at = b.bones['seg_' + id]?.getWorldPosition(new V3()); if (!at || d.out[id]) return; const coil = b.move?.def === MOVES.coil; knock(b, id, b.yaw + (MASKS.indexOf(id) % 2 ? 1 : -1) * 1.25, 8, a); a.sfx('tt_break'); a.sfx('shatter_l', { at }); a.fx.boom({ at, r: 3, kind: 'light', color: LOOK[id].c, color2: '#ffffff', life: .5 }); a.fx.shards({ at, n: 24, colors: LOOK[id].d, speed: 9, up: 6, size: .28, life: 1.2 }); a.fx.num({ at: P2.copy(at).setY(at.y + 1.8), text: LOOK[id].name.toUpperCase() + ' BROKEN!', kind: 'info' }); if (a.host && !b.dead && !coil) hostOf(a).stun(b, 2.6);
  },
  think(b, dt, H) {
    const d = setup(b.data), t = H.target(b); if (!t) return; if (d.next) { const n = d.next; d.next = null; H.attack(b, n); return; } const g = H.dist(b), off = Math.abs(H.angle(b)); H.face(b, t, 3, dt); if ((d.wait = (d.wait ?? .7) - dt) > 0) return;
    const ph = b.phase, on = id => !d.out[id], n = alive(d).length, far = reach(d) + .8, to = r2(clamp(g, 3, reach(d))), side = H.rand() < .5 ? 1 : -1;
    choose(b, H, [['bite', g < far && off < .6 ? 3 : 0, { d: to, n: ph ? 1 + (H.rand() * (ph + 1) | 0) : 1 }], ['stone', on('stone') && g < 15 && off < 1 ? 3 : 0, { w: rows(b, H, ph ? 5 : 3) }], ['fire', on('fire') && g < 11 && off < 1 ? 3.2 : 0, { side }], ['wind', on('wind') && g < 13 ? 2.8 : 0], ['thunder', on('thunder') ? 3 : 0, { n: 4 + (ph > 1) }], ['whip', n < 3 && g < 7 ? 2.6 : 0, { side }], ['dig', g > far ? 2.6 : .9, { n: ph && H.rand() < .5 ? 2 : 1 }], ['coil', ph && n < 4 || ph > 1 ? 2.2 : 0, { x: r2(t.pos.x), z: r2(t.pos.z), w: r2(H.rand() * TAU), dir: side }]]);
  },
  tick(b, dt, a) {
    const d = setup(b.data), mv = b.move, t = mv?.t || 0; if (!d.ready) { d.ready = true; b.rig.root.traverse(o => { if ((o.userData.name || o.name) === 'mound') o.visible = false; }); d.mound = a.add(prop(a, 'mound', 1)); } d.time += dt; d.spinT += dt; d.jump += dt;
    // where he wants to be
    const w = { L: tall(d), B: .1, S: 0, hk: 0, sw: .16, rate: 5, curve: 'pole', D: 5, tug: 0, coil: null }, cast = mv?.def.mask || null; d.castT = cast ? (d.castId === cast ? d.castT + dt : 0) : 0; d.castId = cast; d.look = 0; d.flat = false; let mx = 0, mz = 0, big = 1;
    if (b.st === 'spawn') {
      const f = d.film || 0; if (f < 2) { const k = f / 1.95, u = Math.min(1, k), q = v => [6.5 * Math.sin(v * TAU) * (1 - v), -15 * (1 - v)], [x, z] = q(u), [x1, z1] = q(Math.min(1, u + .02)), [x0, z0] = q(Math.max(0, u - .02)); mx = x; mz = z; big = .75; w.L = lerp(-1.35, -4.5, smooth((k - .9) / .1)); w.rate = 60; d.look = Math.atan2(x1 - x0, z1 - z0); w.sw = 0; w.B = 0; } else if (f < 2.4) { w.L = -5; w.rate = 60; w.sw = 0; big = .01; } else if (f < 2.85) { w.L = tall(d) + 1.6; w.rate = 24; } else if (f < 3.1) { w.L = tall(d) - .5; w.B = .35; w.rate = 9; } else { w.L = tall(d) + .2; w.B = f < 4.3 ? -.14 : .1; w.rate = 14; w.sw = .3; }
    } else if (b.dead) {
      const f = d.film || 0, y = 1.6; w.rate = 60; w.B = 0; if (f < 1.62) { w.L = Math.max(2, tall(d) - .4 * f); w.sw = .25 + f * .42; w.rate = 12; } else if (f < 3.1) { const k = f - 1.62; w.L = Math.max(.3, 2.4 - 24 * k * k) + (k > .34 && k < .7 ? 3 * (k - .34) * (.7 - k) * 4 : 0); w.sw = 0; } else { w.L = lerp(.3, -3.9, smooth((f - 3.1) / 1.15)); w.sw = 0; } big = 1 - .9 * smooth((f - 3.9) / .4); void y;
    } else if (b.stunT > 0) { w.curve = 'fall'; w.hk = 1; w.rate = d.fall < .3 ? 11 : 9; d.fall = (d.fall || 0) + dt; if (d.fall > .3 && !d.thud) { d.thud = true; const p = headAt(b); p.y = b.y0; a.sfx('quake_s'); a.shake(.5, .3); sandburst(a, p, 2, 12); } } else if (mv?.def.body) mv.def.body(mv.c, t, w);
    if (!(b.stunT > 0)) { d.fall = 0; d.thud = false; }
    // the line of the body; everything moves there softly, only strikes are quick
    const g = short(d); if (w.curve === 'bite') biting(WANT, w.D, g); else if (w.curve === 'fall') falling(WANT, g); else pole(WANT, w.L, w.B, w.S, w.sw, d.time * 1.9); if (w.tug) for (let i = 0; i < N; i++) WANT[i].y += w.tug * i / N; if (mx || mz) for (const p of WANT) { p.x += mx; p.z += mz; }
    if (!d.pts) { d.pts = line(); d.pts.forEach((p, i) => p.copy(WANT[i])); } const k = w.rate >= 60 ? 1 : 1 - Math.exp(-w.rate * dt); d.pts.forEach((p, i) => p.lerp(WANT[i], k)); d.hk = damp(d.hk, w.coil ? 1 : w.hk, w.coil ? 60 : Math.max(6, w.rate), dt);
    if (w.coil && w.coil.mid) { d.flat = true; d.path = d.path || Array.from({ length: 40 }, () => new V3()); d.path.forEach((p, i) => ringPath(w.coil, t, (39 - i) * .34, p)); thread(b, d.path, d, dt); big = .01; } else thread(b, d.pts, d, dt);
    for (const m of BODY) if (d.out[m]) tumble(b, m, d.out[m], dt, a);
    // the mask that works: it comes forward, and its eyes burn
    for (const m of MASKS) { if (d.out[m]) continue; const z = m === cast ? Math.min(1, d.castT / .35) * clamp((mv.def.dur - t) / .3) : 0, f = b.bones['face_' + m], l = b.bones['lit_' + m]; f.position.z = .4 + .26 * z; f.scale.setScalar(1 + .17 * z); l.scale.setScalar(1 + .16 * z * (1 + .5 * Math.sin(d.time * 23))); }
    // the sand around him
    const o = d.mound, sunk = mv && (mv.def === MOVES.dig && t > .45 && t < 2.05 || mv.def === MOVES.coil && t > .45 && t < 5.95); if (mv?.def === MOVES.coil && t > .45 && t < 5.95) big = t > 4.7 ? smooth((t - 4.7) / 1) * 1.1 : .01; const sq = 1 + .5 * Math.max(0, 1 - d.jump * 3); d.big = damp(d.big ?? 0, big, 9, dt); P.set(mx, 0, mz).applyAxisAngle(Y, b.yaw).add(b.pos); o.position.set(P.x, a.ground(P.x, P.z) + (sunk ? Math.sin(d.time * 38) * .06 : 0), P.z); o.rotation.y = sunk ? d.time * 2.4 : o.rotation.y; o.scale.set(d.big * sq, d.big * (sunk ? 1.25 : 1) / sq, d.big * sq);
    surges(b, dt, a);
    d.zaps = d.zaps.filter(q => { if ((q.t -= dt) > 0) return true; if (b.dead) return false; a.fx.strike({ at: q.at, color: LOOK.thunder.c, core: '#ffffff', r: 2, h: 13 }); a.sfx('thunder', { at: q.at, vol: .7 }); a.fx.crack({ at: q.at, r: 2, color: '#6b3d2c', glow: LOOK.thunder.c, life: 1 }); a.fx.shards({ at: q.at, n: 7, colors: [...SAND, LOOK.thunder.c], speed: 6, up: 6, size: .2, life: .7 }); a.hurt({ circle: 2.1 }, 17, { at: q.at, kb: 5, up: 5 }); a.run.shakeAt?.(q.at, .3, .2); return false; });
    for (const q of [...d.rocks]) { q.t += dt; q.o.scale.y = Math.min(1, .02 + q.t / .11) + .18 * Math.max(0, Math.sin(Math.min(1, q.t / .3) * Math.PI)); if (q.t > q.life - .8) q.o.position.x = q.at.x + Math.sin(q.t * 60) * .04; if (q.t > q.life || b.dead) crumble(a, q); }
    b.obj.updateMatrixWorld(true);
  },
  gone(b) { for (const q of b.data.rocks || []) q.wall?.free?.(); if (b.data.rocks) b.data.rocks.length = 0; },
};
