// BIG CROAK, the Puffcap Toad. He eats everything: beans, small enemies, and the puffballs that grow in his glade.
// The trick: stand behind a ripe puffball when he aims (or kick one there). His tongue takes the first thing in its way, the ball bursts in his belly
// and he lies on his back for four seconds (move `feast`). What he does is decided by the host and sent; every machine lays the tongue and rolls the balls by itself.
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { RAD, TAU, angle, clamp, damp, easeOut, lerp, smooth } from '../../core/util.js';
import { boom, rumble } from '../../audio/sounds.js';
import { build, follow, hostOf, inStep, mark, r2, seeThrough, spot, surge, surges } from './doodledoom.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, A = new V3(), B = new V3(), C = new V3(), Qa = new Q4(), Qb = new Q4(), E = new THREE.Euler();
const TEAL = '#2f9a84', CORAL = '#ff7f6a', VIO = '#a06bff', SPORE = '#b58cff', MINT = '#9dffcf', AMBER = '#ffcf5a', DUST = '#e6dcc0', WAVE = [TEAL, '#e8fff0', '#57c79a'];
const FILE = 'b_bigcroak', REACH = 14, RIPE = 2.2, ROOT = new V3(0, 1.446, .30), LIP = new V3(0, 2.30, 2.62), SLOPE = Math.atan2(.074, .255);
const CAPS = [['capA', 1.3, 4.7, -1.3], ['capB', .14, 4.2, -2.4], ['capC', 2.3, 3.5, -1.2], ['capD', -2.4, 3.4, -1.2]], CHIM = new V3(-.22, 5.5, -1.24), DOOR = new V3(-.76, 3.75, -.3);
const thing = (a, name) => assets.obj('b_bigcroak_things', name, a.run.mat);

// ---------- points on his body ----------
let REST = null;
/** how the bones lie in the model when nothing moves */
function rest() { if (!REST) { REST = {}; const s = assets.get(FILE).scene; s.updateMatrixWorld(true); s.traverse(o => { const n = o.userData.name || o.name; if (o.isBone && !REST[n]) REST[n] = { inv: o.matrixWorld.clone().invert(), q: o.getWorldQuaternion(new Q4()) }; }); } return REST; }
/** where a point of the model is now, when it rides on bone n */
const ride = (b, n, p, o = new V3()) => o.copy(p).applyMatrix4(rest()[n].inv).applyMatrix4(b.bones[n].matrixWorld);
/** turns a bone around the side axis of the model */
function tilt(b, n, up, k) { const K = b.bones[n]; K.quaternion.premultiply(Qa.setFromAxisAngle(A.set(1, 0, 0).applyQuaternion(Qb.copy(rest()[up].q).invert()), k)); K.updateMatrixWorld(true); }
/** lays the tongue out of his throat, over the lip, to `tip`; wave = metres that it swings */
function lay(b, tip, wave = 0) {
  const J = b.bones.jaw, r = ride(b, 'jaw', ROOT, A), l = ride(b, 'jaw', LIP, B), n = C.subVectors(tip, l), far = n.length(), sx = n.z / (far || 1), sz = -n.x / (far || 1), L = [], back = J.getWorldQuaternion(new Q4()).invert();
  for (let i = 0; i < 8; i++) { if (i < 3) { L.push(new V3().lerpVectors(r, l, i / 2)); continue; } const u = (i - 2) / 5, w = Math.sin(u * TAU * 1.2 + b.run.clock * 30) * wave * (1 - u); L.push(new V3(lerp(l.x, tip.x, u) + sx * w, lerp(l.y, tip.y, u) + Math.sin(u * Math.PI) * .12 * Math.sqrt(far), lerp(l.z, tip.z, u) + sz * w)); }
  for (let i = 0; i < 8; i++) {
    const o = b.bones['tg' + i], d = i < 7 ? A.subVectors(L[i + 1], L[i]) : A.subVectors(L[7], L[6]), m = d.length() || 1; E.set(SLOPE - Math.asin(clamp(d.y / m, -1, 1)), Math.atan2(d.x, d.z), 0, 'YXZ');
    o.quaternion.setFromEuler(E).multiply(rest()['tg' + i].q).premultiply(back); o.position.copy(J.worldToLocal(L[i])); o.scale.setScalar(i > 5 ? 1.7 : 1.15); o.updateMatrixWorld(true);
  }
  b.data.laid = true;
}

// ---------- puffballs ----------
const off = (b, q) => { const i = b.targets.indexOf(q.target); if (i >= 0) b.targets.splice(i, 1); };
function sprout(b, q, a) {
  const at = spot(a, q.x, q.z), g = a.add(new THREE.Group()), m = thing(a, 'puffball'), l = thing(a, 'groundleaf'); g.add(m); g.position.copy(at); l.position.copy(at); a.add(l); l.rotation.y = q.x * 3; g.scale.setScalar(.01); l.scale.setScalar(.01);
  const e = { i: q.i, g, m, l, at, v: new V3(), grow: 0, sq: 0, sv: 0, t: q.x, rx: 0 }; e.target = { id: 'puff' + q.i, pos: e.at, r: .95, h: 1.7, dead: true /* nobody aims at it by himself, but it can be hit */, hit: h => { if (e.state) return; const me = a.run.me, x = e.at.x - me.pos.x, z = e.at.z - me.pos.z, n = Math.hypot(x, z) || 1, v = 4.5 + Math.min(4.5, (h.dmg || 0) / 12); a.send('roll', { i: e.i, x: r2(e.at.x), z: r2(e.at.z), u: r2(x / n * v), w: r2(z / n * v) }); } };
  b.targets.push(e.target); b.data.balls.push(e); a.sfx('cr_grow', { at }); a.fx.puff({ at, n: 6, color: DUST, size: .3, spread: .8, life: .6 });
}
function burst(b, a, e, quiet) { if (e.state === 'gone') return; e.state = 'gone'; off(b, e); a.remove(e.g); e.fade = .5; if (quiet) return; const at = e.at.clone().setY(e.at.y + .8); a.sfx('cr_poof', { at }); a.fx.puff({ at, n: 14, color: '#fff3d6', size: .6, spread: 1.6, life: .9 }); a.fx.shards({ at, n: 8, color: '#fff3d6', color2: VIO, speed: 6, size: .22 }); }
/** he has it in his mouth */
function eat(b, a, e) { if (e.state === 'gone') return; burst(b, a, e, true); a.sfx('cr_gulp', { at: b.pos }); if (a.host) b.data.then = 'feast'; }
function balls(b, dt, a) {
  const d = b.data, home = d.home, T = b.run.clock; if (Math.hypot(b.pos.x - home.x, b.pos.z - home.z) > 10) home.lerp(b.pos, 1 - Math.exp(-.2 * dt));
  d.balls = d.balls.filter(e => {
    if (e.state === 'gone') { e.fade -= dt; e.l.scale.setScalar(Math.max(.01, e.fade * 2)); if (e.fade > 0) return true; a.remove(e.l); return false; }
    const was = e.grow; e.grow = Math.min(1, e.grow + dt / RIPE); if (was < 1 && e.grow === 1) { a.sfx('cr_ripe', { at: e.at }); a.fx.ring({ at: e.at, r: 1.9, color: MINT, life: .5, kind: 'glow' }); e.sv = 5; }
    const v = Math.hypot(e.v.x, e.v.z); if (v > .05 && !e.state) { e.at.x += e.v.x * dt; e.at.z += e.v.z * dt; const x = e.at.x - home.x, z = e.at.z - home.z, l = Math.hypot(x, z); if (l > 17) { e.at.x = home.x + x / l * 17; e.at.z = home.z + z / l * 17; e.v.multiplyScalar(-.4); } if (b.run.world.push(e.at, .8)) e.v.multiplyScalar(.6); e.v.multiplyScalar(Math.exp(-1.9 * dt)); e.at.y = a.ground(e.at.x, e.at.z); e.g.rotation.y = Math.atan2(e.v.x, e.v.z); e.rx += v * dt / .9; } else if (e.rx) e.rx = damp(e.rx, Math.round(e.rx / TAU) * TAU, 5, dt);
    e.sv += (-e.sq * 170 - e.sv * 7) * dt; e.sq += e.sv * dt; const hot = e.hot > T ? Math.sin(T * 60) * .07 : 0, s = (.12 + .88 * easeOut(e.grow)) * (1 + .025 * Math.sin(T * 3 + e.t)), k = clamp(e.sq * .16 + hot, -.35, .35);
    e.g.position.copy(e.at); if (e.state === 'tongue') e.g.position.y -= .75; e.m.position.y = e.rx ? .85 * (1 - Math.cos(e.rx)) * s : 0; e.m.rotation.x = e.rx; e.m.position.z = e.rx ? -.85 * Math.sin(e.rx) * s : 0; e.g.scale.set(s * (1 - k * .5), s * (1 + k), s * (1 - k * .5)); e.l.scale.setScalar(.2 + .8 * e.grow);
    if (e.grow === 1 && !e.state && Math.random() < dt * 2.2) a.fx.puff({ at: C.copy(e.at).setY(e.at.y + 1.75), n: 1, color: AMBER, size: .11, up: 1.6, spread: .3, life: .9 }); return true;
  });
  if (!a.host || b.dead || b.st === 'spawn' || (d.growT -= dt) > 0) return; d.growT = lerp(5, 7.5, b.hp / b.max); if (d.balls.filter(e => !e.state).length >= (b.phase ? 3 : 2) || d.balls.length > 5) return;
  const H = hostOf(a); for (let n = 0; n < 14; n++) { const w = H.rand() * TAU, r = 6 + 6 * H.rand(), x = home.x + Math.sin(w) * r, z = home.z + Math.cos(w) * r; if (Math.hypot(x - b.pos.x, z - b.pos.z) < 4.6 || d.balls.some(e => Math.hypot(x - e.at.x, z - e.at.z) < 5) || [...b.run.beans.values()].some(q => Math.hypot(x - q.pos.x, z - q.pos.z) < 2) || !b.run.world.free(x, z, 1)) continue; a.send('grow', { i: d.no = (d.no || 0) + 1, x: r2(x), z: r2(z) }); return; }
}

// ---------- the tongue ----------
/** the first ball on the line, or nothing (host) */
function lock(a) {
  const b = a.f, y = b.yaw, s = Math.sin(y), c = Math.cos(y); let l = REACH, i = -1; for (const e of b.data.balls) { if (e.state || e.grow < .55) continue; const x = e.at.x - b.pos.x, z = e.at.z - b.pos.z, f = x * s + z * c; if (f > 2.4 && f < l + .5 && Math.abs(x * c - z * s) < 1.75) { l = f; i = e.i; } }
  a.send('lock', { y: r2(y), l: r2(l), i });
}
const aim = s => [[s - .78, a => { a.sfx('cr_hum', { pitch: .9 + a.rand() * .2 }); a.f.data.tg = null; mark(a, { line: REACH, w: 1.5, ahead: 1.2 }, .78, { lock: .26 }); if (a.f.data.balls.some(e => !e.state)) hint(a, 'tongue', 'HE EATS EVERYTHING', 'Hide behind a puffball!'); }], [s - .25, a => { if (a.host) lock(a); }], [s, a => { const g = a.f.data.tg; if (!g) return; g.go = true; a.sfx('cr_lick'); a.shake(.18, .15); }]];
/** one shot: out, takes something or sticks to the ground until `stuck`, back */
function lash(a, t, s, stuck) {
  const b = a.f, d = b.data, g = d.tg; if (!g?.go || t < s) return; const u = t - s, lip = ride(b, 'jaw', LIP); g.tip = g.tip || lip.clone();
  g.wave = .5; if (u < .12) { g.tip.lerpVectors(lip, g.to, easeOut(u / .12)); return; }
  if (!g.hit) {
    g.hit = true; if (g.ball) { g.ball.state = 'tongue'; off(b, g.ball); a.sfx('cr_stick', { at: g.to }); a.fx.hit({ at: g.to, size: 1.4, kind: 'light' }); }
    else { if (a.hurt({ line: REACH - 1, w: 1.25, ahead: 1.4 }, 11, { yaw: g.yaw, kb: 1 })) a.send('bite', { id: a.run.me.id }); a.sfx('cr_stick', { at: g.to, pitch: .8 }); a.fx.puff({ at: g.to, n: 7, color: DUST, size: .35, spread: 1, life: .5 }); }
  }
  const has = g.ball || d.mouth, from = has ? .2 : stuck ? stuck - s : .22, len = has ? .34 : stuck ? .1 : .2, k = clamp((u - from) / len); if (k <= 0) { g.free = u > .16 && !has; if (stuck && !has) g.tip.copy(g.to).setY(g.to.y + .03 * Math.sin(t * 50)); g.wave = has ? .15 : 0; return; }
  g.free = false; g.tip.lerpVectors(g.to, lip, has ? k : k * k); g.tip.y += Math.sin(k * Math.PI) * (has ? 1.1 : .5); if (g.ball) g.ball.at.copy(g.tip); g.wave = .5 * (1 - k); if (k < 1) return;
  d.tg = null; if (g.ball) eat(b, a, g.ball); else if (d.mouth) { if (a.host) d.then = 'chew'; } else if (stuck) { a.sfx('cr_smack'); a.shake(.25, .2); a.fx.hit({ at: lip, size: 1.8, kind: 'blunt' }); } else a.sfx('cr_smack', { vol: .5, pitch: 1.3 });
}

// ---------- somebody is in his mouth ----------
function carry(b, dt, a) {
  const d = b.data, m = d.mouth; if (!m) return; const q = b.run.beans.get(m.id), inn = !d.tg; m.t += dt; if (!q) { d.mouth = null; return; } if (q.model?.obj) q.model.obj.visible = !inn;
  if (q === a.run.me) { const p = inn ? a.pt(3.7, 0, 1.2) : d.tg.tip || q.pos; q.safe = true; q.pos.set(p.x, Math.max(a.ground(p.x, p.z), p.y - .7), p.z); q.act = 'knock'; q.actT = .4; }
  if (b.dead || b.stunT > 0 || m.t > 5 || q.dead || inn && m.t > .9 && b.move?.def !== MOVES.chew && !d.then) letGo(b, a);
}
function letGo(b, a, spit) {
  const m = b.data.mouth; if (!m) return; b.data.mouth = null; const q = b.run.beans.get(m.id); if (!q) return; if (q.model?.obj) q.model.obj.visible = true; if (q !== a.run.me) return;
  q.safe = false; q.pos.copy(a.pt(3.4)); a.run.world.push(q.pos, .5); q.pos.y = a.ground(q.pos.x, q.pos.z) + .9; q.vel?.set(0, 0, 0); if (spit) q.hurt(12 * (a.run.foeDmg || 1), { sure: true, kb: 17, up: 7, x: b.pos.x, z: b.pos.z }); else { q.act = 'free'; q.inv = 1.2; }
}

// ---------- more of his things ----------
function hint(a, id, text, sub) { const T = a.f.data.told; if (T[id]) return; T[id] = true; a.run.announce(text, { sub, color: '#ffe9c0', color2: CORAL, time: 2.4 }); }
let WALL = null;
/** the sound of his croak: two high walls that run away from him; the way between them is free */
function walls(a, yaw) {
  if (!WALL) { const n = 18, t = [], W = 116 * RAD, p = (i, r, y) => { const w = (i / n - .5) * W; return [Math.sin(w) * r, y, Math.cos(w) * r]; }, hi = i => Math.min(1, .25 + Math.min(i, n - i) / 2.6) * (i % 2 ? 1 : .8), band = (r0, y0, r1, y1, i, k, m) => { const j = i + 1, a0 = p(i, r0, y0 * hi(i)), a1 = p(j, r0, y0 * hi(j)), b0 = p(i, r1, y1 * hi(i)), b1 = p(j, r1, y1 * hi(j)); t.push([a0, a1, b1, k, m], [a0, b1, b0, k, m], [a1, a0, b1, k, m], [b1, a0, b0, k, m]); }; for (let i = 0; i < n; i++) { band(1, 0, 1.012, .42, i, i % 2 ? '#7a4fd0' : '#8d62e2', 1); band(1.012, .42, 1.0, .78, i, i % 2 ? '#c9a0ff' : '#b68af6', 1); band(1.0, .78, .97, 1, i, '#fff2ff', .3); } WALL = build(t); }
  const L = a.f.data.walls; for (const s of [1, -1]) { const m = a.add(new THREE.Mesh(WALL, a.run.mat)); m.frustumCulled = false; m.position.copy(a.f.pos); m.rotation.y = yaw + s * Math.PI / 2; m.scale.set(2, .01, 2); L.push({ m, at: a.f.pos.clone(), yaw: m.rotation.y, r: 2, once: new Set() }); }
}
function wallTick(b, dt, a) { const d = b.data; d.walls = d.walls.filter(w => { w.r += 14 * dt; if (w.r > 16.5 || b.dead) { a.remove(w.m); return false; } w.m.scale.set(w.r, 2.7 * Math.min(1, w.r / 4) * clamp((16.5 - w.r) / 3), w.r); a.hurt({ arc: 112, r: w.r + .2, r0: w.r - .8 }, 15, { at: w.at, yaw: w.yaw, y1: 9, once: w.once, kb: 8, up: 4.5 }); return true; }); }
/** a spore cloud that stays */
function cloud(a, at, life = 6.5) { a.zone({ at, r: 2.3, life, dps: 9, slow: .72, color: SPORE }); a.sfx('cr_poof', { at }); a.fx.puff({ at, n: 8, color: SPORE, size: .5, spread: 2, up: .5, life: 1.1 }); a.f.data.clouds.push({ at: at.clone(), t: life, n: 0 }); }
/** worn out: he takes more until `to` (seconds of the move) */
const tired = (from, to, k = 1.4) => [[from, a => { a.f.weakAll = k; }], [to, a => { a.f.weakAll = 1; }]], rested = a => { a.f.weakAll = 1; };
const smash = (a, at, r, dmg, o = {}) => { a.hurt({ circle: r }, dmg, { at, kb: 9, up: 5.5, ...o }); a.fx.ring({ at, r: r * 1.5, color: DUST, life: .5, kind: 'dust' }); a.fx.puff({ at, n: 12, color: DUST, size: .55, spread: r * .8, life: .8 }); for (const e of a.f.data.balls) if (!e.state && Math.hypot(e.at.x - at.x, e.at.z - at.z) < r + .6) burst(a.f, a, e); };
const mouth = (a, o) => ride(a.f, 'jaw', LIP, o);
function croak(a, k = 1, pitch = 1) { a.sfx('cr_croak', { vol: k, pitch }); const at = mouth(a); a.fx.puff({ at, n: 5, color: '#ffffff', size: .3, spread: .6, dir: a.pt(6, 0, 3).sub(at).normalize(), speed: 5, life: .5 }); }
const hopTo = s => [[s - .55, a => { if (a.host) { const t = a.f.target; if (t) a.send('hop', { x: r2(t.pos.x + (t.vel?.x || 0) * .25), z: r2(t.pos.z + (t.vel?.z || 0) * .25) }); } }], [s, a => { const h = a.f.data.hop; if (!h) return; a.jump(Math.max(0, h.distanceTo(a.f.pos) - .6), 2.6, .6, Math.atan2(h.x - a.f.pos.x, h.z - a.f.pos.z)); a.sfx('cr_jump', { pitch: 1.15 }); }], [s + .6, a => { smash(a, a.f.pos.clone(), 3, 15); a.sfx('cr_flop', { pitch: 1.2, vol: .8 }); a.shake(.4, .25); }]];

const MOVES = {
  // straight ahead, 14 metres: step aside, then hit the tongue while it sticks to the ground. A puffball in the way is taken first
  tongue: { clip: 'tongue', dur: 2.9, cd: 2.5, at: aim(.85), tick(a, t, dt) { follow(a, dt, [[0, .58]], 5.5); lash(a, t, .85, 2.15); }, end: a => { a.f.data.tg = null; } },
  tongue2: { clip: 'tongue2', dur: 3.7, cd: 5, at: [...aim(.8), ...aim(1.7)], tick(a, t, dt) { follow(a, dt, [[0, .53], [1.05, 1.43]], 6); if (t < 1.4) lash(a, t, .8, 0); else lash(a, t, 1.7, 2.93); }, end: a => { a.f.data.tg = null; } },
  chew: { clip: 'chew', dur: 2.6, cd: 1, at: [...[.12, .44, .76, 1.08].map(s => [s, a => { a.sfx('cr_chew', { pitch: .9 + a.rand() * .25 }); a.shake(.1, .1); }]), [1.36, a => a.sfx('cr_hum', { pitch: 1.4 })], [1.72, a => { a.sfx('cr_spit'); a.fx.puff({ at: mouth(a), n: 10, color: '#d8ffe9', size: .35, spread: .8, dir: a.pt(8, 0, 3).sub(mouth(a)).normalize(), speed: 8, life: .6 }); letGo(a.f, a, true); }]] },

  // jumps on somebody: out of the circle, then over the wave
  flop: { clip: 'flop', dur: 2.9, cd: 6, at: [
    [0, a => { const q = a.data; a.to = spot(a, q.x, q.z); a.warn({ circle: 3.5 }, 1.5, { at: a.to }); a.sfx('cr_hum', { pitch: .75 }); }],
    [.68, a => { const p = a.f.pos; a.jump(Math.max(0, a.to.distanceTo(p) - .4), 5, .82, Math.atan2(a.to.x - p.x, a.to.z - p.z)); a.sfx('cr_jump'); a.fx.puff({ at: p, n: 10, color: DUST, size: .5, spread: 2, life: .7 }); }],
    [1.5, a => { const p = a.f.pos.clone(); smash(a, p, 3.5, 24); surge(a, p, { r: 3, max: 14, v: 11, h: 1.05, dmg: 13, cols: WAVE }); a.sfx('cr_flop'); a.shake(.8, .45); a.fx.crack({ at: p, len: 4, life: 1.6 }); }], ...tired(1.55, 2.6)], end: rested,
    tick(a, t, dt) { if (a.host && t < .6) hostOf(a).face(a.f, a.to || a.f.target || a.f, 6, dt); } },
  hops: { clip: 'hops', dur: 4.5, cd: 11, at: [[0, a => { a.sfx('cr_shout', { vol: .7 }); a.f.data.hop = null; }], ...hopTo(.58), ...hopTo(1.48), ...hopTo(2.38), [2.99, a => { surge(a, a.f.pos.clone(), { r: 3, max: 14, v: 11, h: 1.05, dmg: 13, cols: WAVE }); a.sfx('cr_flop'); a.shake(.6, .4); }], [3.5, a => a.sfx('cr_pant')], ...tired(3.05, 4.25)], end: rested, tick(a, t, dt) { const h = a.f.data.hop; if (a.host && h && (t < .5 || t > 1.2 && t < 1.42 || t > 2.1 && t < 2.32)) hostOf(a).face(a.f, h, 7, dt); } },

  // three croaks: the free lanes turn, go with them
  croak: { clip: 'croak', dur: 4.3, cd: 12, at: [[.1, a => a.sfx('cr_swell')], ...[0, 1, 2].flatMap(i => [[i ? .28 + .8 * i : .2, a => { const y = a.data.y + i * a.data.s * 46 * RAD; for (const s of [1, -1]) a.warn({ arc: 116, r: 15.5, r0: 2.4 }, i ? .74 : .84, { yaw: y + s * Math.PI / 2 }); }], [1.04 + .8 * i, a => { walls(a, a.data.y + i * a.data.s * 46 * RAD); croak(a, 1, 1 - .06 * i); a.shake(.4, .3); a.fx.ring({ at: a.pt(), r: 4, color: '#c9a0ff', life: .35, kind: 'glow' }); }]]), [3.2, a => a.sfx('cr_pant')], ...tired(3.1, 4.15)], end: rested },
  // clouds that stay for a while
  cough: { clip: 'cough', dur: 2.9, cd: 11, at: [[.1, a => a.sfx('cr_wheeze')], [.25, a => { a.to = a.data.p.map(q => spot(a, q[0], q[1])); a.to.forEach((at, i) => a.warn({ circle: 2.3 }, 1.35 + .34 * (i % 3), { at })); }],
    ...[0, 1, 2].map(i => [.95 + .34 * i, a => { a.sfx('cr_cough', { pitch: 1 - .05 * i }); a.shake(.2, .15); const from = mouth(a); a.fx.puff({ at: from, n: 7, color: SPORE, size: .45, spread: .7, dir: a.pt(8, 0, 4).sub(from).normalize(), speed: 6, life: .6 }); a.to.forEach((at, j) => { if (j % 3 !== i) return; const m = thing(a, 'seed'); m.scale.setScalar(1.5); a.shoot({ from, to: at, arc: 1, speed: Math.max(4, Math.hypot(at.x - from.x, at.z - from.z) / .62), r: .1, dmg: 0, model: m, spin: 7, color: SPORE, onEnd: () => cloud(a, at, a.f.phase > 1 ? 8 : 6.5) }); }); }]), [2.1, a => a.sfx('cr_pant')], ...tired(1.95, 2.8)], end: rested },

  // sucks everything into his mouth: run out of the wind, or let a puffball roll in
  gulp: { clip: 'gulp', dur: 4.5, cd: 15, at: [[.1, a => { mark(a, { arc: 100, r: REACH + .5 }, .9, { lock: .3, color: '#ff8a3c' }); a.sfx('cr_wheeze', { pitch: .8 }); }], [.98, a => { a.sfx('cr_suck'); a.shake(.25, 2.2); }], [3.32, a => { a.sfx('cr_gulp', { vol: .8 }); if (a.host && a.f.data.ammo) a.f.data.then = 'spit'; }], [3.98, a => { a.sfx('cr_burp'); a.fx.puff({ at: mouth(a), n: 9, color: '#c8ffd9', size: .5, spread: .7, up: 1.5, life: 1 }); }]],
    tick(a, t, dt) {
      follow(a, dt, [[0, .75], [1, 3.2]], t < 1 ? 4 : .35); if (t < .98 || t > 3.22) return; const b = a.f, me = a.run.me, k = smooth((t - .98) / .3), at = mouth(a, new V3()), into = p => { const x = b.pos.x - p.x, z = b.pos.z - p.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l, l, on: l < REACH + 1 && Math.abs(angle(Math.atan2(-x, -z) - b.yaw)) < 54 * RAD }; };
      const w = into(me.pos); if (w.on && !me.dead && !me.safe && !b.data.mouth) { const v = k * lerp(5, 3, w.l / REACH); me.pull = { x: w.x * v, z: w.z * v }; if (w.l < 3.5 && me.inv <= 0 && !a.bit) { a.bit = true; a.send('bite', { id: me.id }); } }
      for (const e of b.data.balls) { if (e.state) continue; const q = into(e.at); if (!q.on || e.grow < .55) continue; e.v.x += (q.x * 9 - e.v.x) * dt * 3 * k; e.v.z += (q.z * 9 - e.v.z) * dt * 3 * k; if (q.l < 3.7 && a.host) a.send('eat', { i: e.i }); }
      if (a.host) for (const f of a.run.foes.list) { if (f.boss || f.dead || f.def.size !== 's') continue; const q = into(f.pos); if (!q.on) continue; f.pos.x += q.x * 6 * k * dt; f.pos.z += q.z * 6 * k * dt; if (q.l < 3.4) { a.run.foes.apply(f, { dmg: 1e9 }); b.data.ammo = Math.min(3, (b.data.ammo || 0) + 1); a.sfx('cr_gulp', { vol: .5, pitch: 1.4 }); } }
      a.gust = (a.gust || 0) + dt * 34; while (a.gust > 1) { a.gust--; const r = 5 + Math.random() * 9, y = b.yaw + (Math.random() - .5) * 1.7, p = new V3(b.pos.x + Math.sin(y) * r, b.pos.y + .3 + Math.random() * 2, b.pos.z + Math.cos(y) * r); a.fx.puff({ at: p, n: 1, color: Math.random() < .25 ? '#9fe08a' : '#f2fff4', size: .10 + Math.random() * .12, up: 0, spread: 0, dir: C.subVectors(at, p).normalize().clone(), speed: r * 1.7, life: .55 }); }
    } },
  spit: { clip: 'spit', dur: 2.2, cd: 1, at: [[.1, a => { for (const s of [-1, 0, 1]) mark(a, { line: 17, w: 1.1, ahead: 2 }, .45 + .3 * (s + 1), { lock: .3 + .3 * (s + 1), yaw: undefined }); a.sfx('cr_wheeze', { pitch: 1.3 }); }], ...[0, 1, 2].map(i => [.55 + .3 * i, a => { const from = mouth(a), m = thing(a, 'seed'); from.y = a.f.pos.y + 1.1; m.scale.setScalar(1.8); a.f.data.ammo = 0; a.sfx('cr_spit', { pitch: 1 + .1 * i }); a.shoot({ from, yaw: a.f.yaw, speed: 17, r: .55, dmg: 13, life: 1.1, model: m, spin: 12, color: VIO }); }])], tick(a, t, dt) { follow(a, dt, [[0, 1.05]], 4); } },

  // close to him: hands in front, feet behind
  slap: { clip: 'slap', dur: 2.4, cd: 3.5, at: [[.05, a => mark(a, { circle: 2.7, ahead: 3.3, side: 1.5 }, .72, { lock: .3 })], [.75, a => clap(a, 1.5)], [.80, a => mark(a, { circle: 2.7, ahead: 3.3, side: -1.5 }, .62, { lock: .3 })], [1.40, a => clap(a, -1.5)]], tick(a, t, dt) { follow(a, dt, [[0, .45], [.85, 1.1]], 4); } },
  kick: { clip: 'kick', dur: 1.9, cd: 4, at: [[0, a => { a.warn({ arc: 130, r: 6.4 }, .74, { yaw: a.f.yaw + Math.PI }); a.sfx('cr_hum', { pitch: 1.2 }); }], [.74, a => { a.hurt({ arc: 130, r: 6.4 }, 18, { yaw: a.f.yaw + Math.PI, kb: 12, up: 6 }); a.sfx('cr_jump', { pitch: .8 }); a.sfx('hit_heavy'); a.shake(.4, .25); a.fx.puff({ at: a.pt(-4), n: 14, color: DUST, size: .5, spread: 2.4, dir: a.pt(-1).sub(a.pt()).normalize(), speed: 7, life: .7 }); }]] },

  // the trick has worked: belly ache, BOOM, on his back
  feast: { clip: 'feast', dur: 7.4, cd: 0, at: [[.05, a => a.sfx('cr_gulp', { pitch: .8 })], [.55, a => a.sfx('cr_yum')], [1.12, a => { a.sfx('cr_belly'); a.shake(.12, .6); }],
    [1.70, a => { const at = a.pt(1.4, 0, 1.6); a.sfx('cr_burst'); a.shake(1, .5); a.fx.boom({ at, r: 4.2, kind: 'light', color: '#fff3d6', color2: MINT, life: .6 }); a.fx.puff({ at: mouth(a), n: 18, color: '#fff3d6', size: .9, spread: 2, up: 2.4, life: 1.4 }); a.fx.shards({ at, n: 16, color: '#fff3d6', color2: VIO, speed: 11, size: .3 }); }],
    [2.36, a => { a.sfx('cr_flop', { pitch: .85 }); a.shake(.7, .4); a.fx.ring({ at: a.pt(), r: 6, color: DUST, life: .6, kind: 'dust' }); a.f.weakAll = 2; hint(a, 'feast', 'BELLY ACHE!', 'Hit him now!'); a.stars = [0, 1, 2, 3, 4].map(() => a.add(new THREE.Mesh(star(), a.run.mat))); }],
    ...[2.9, 3.9, 4.9, 5.7].map(s => [s, a => a.sfx('cr_belly', { vol: .5, pitch: 1.2 })]), [6.1, a => { a.f.weakAll = 1; }], [6.4, a => a.sfx('cr_wheeze')], [6.98, a => { a.sfx('cr_flop', { vol: .7, pitch: 1.2 }); a.shake(.4, .3); a.fx.puff({ at: a.pt(), n: 12, color: DUST, size: .5, spread: 3, life: .7 }); }]],
    tick(a, t) { if (!a.stars) return; const k = smooth((t - 2.36) / .3) * smooth((6.3 - t) / .3); a.stars.forEach((m, i) => { const w = t * 3 + i * TAU / 5; m.position.copy(a.f.pos).add(C.set(Math.sin(w) * 2.7, 5.7 + .3 * Math.sin(t * 5 + i), Math.cos(w) * 2.7)); m.rotation.set(0, w + t * 2, 0); m.scale.setScalar(Math.max(.01, k * .8)); }); },
    end(a) { a.f.weakAll = 1; for (const m of a.stars || []) a.remove(m); } },

  // new phases
  rage: { clip: 'rage', dur: 2.8, cd: 99, at: [[.3, a => a.sfx('cr_wheeze', { pitch: .7 })], [.74, a => { a.sfx('cr_shout'); a.shake(.9, .9); a.hurt({ circle: 6 }, 0.6, { kb: 7, up: 4 }); a.fx.ring({ at: a.pt(), r: 11, color: '#e8fff0', life: .6, kind: 'dust' }); }], [1.92, a => { a.sfx('cr_flop'); a.shake(.6, .35); surge(a, a.f.pos.clone(), { r: 3, max: 15, v: 11, h: 1.05, dmg: 13, cols: WAVE }); }]] },
  smoke: { clip: 'smoke', dur: 3, cd: 16, at: [[.1, a => { a.sfx('cr_swell', { pitch: 1.2 }); a.to = a.data.p.map(q => spot(a, q[0], q[1])); a.to.forEach((at, i) => a.warn({ circle: 2.3 }, 1.5 + .47 * (i % 3), { at })); }], ...[0, 1, 2].map(i => [1.08 + .47 * i, a => { const n = CAPS[i], from = ride(a.f, n[0], C.set(n[1], n[2], n[3])); a.sfx('cr_puff', { pitch: 1 + .12 * i }); a.shake(.25, .2); a.fx.puff({ at: from, n: 14, color: SPORE, size: .7, spread: 1.2, up: 2.4, life: 1.1 });
    a.to.forEach((at, j) => { if (j % 3 !== i) return; const m = thing(a, 'seed'); m.scale.setScalar(1.5); a.shoot({ from, to: at, arc: 1.5, speed: Math.max(4, Math.hypot(at.x - from.x, at.z - from.z) / .52), r: .1, dmg: 0, model: m, spin: 7, color: SPORE, onEnd: () => cloud(a, at, 7) }); }); if (a.host && i <= a.run.beans.size) { const p = a.pt(2.8, 2.6 - 2.6 * i); hostOf(a).spawn('sporeling', p.x, p.z, {}); } }])] },
};
function clap(a, side) { const at = a.pt(3.3, side); at.y = a.ground(at.x, at.z); smash(a, at, 2.7, 16, { kb: 7, up: 5 }); a.sfx('cr_slap'); a.shake(.4, .25); }
let STAR = null;
function star() { if (!STAR) { const t = [], p = i => { const w = i * Math.PI / 5, r = i % 2 ? .42 : 1; return [Math.sin(w) * r, Math.cos(w) * r, 0]; }; for (let i = 0; i < 10; i++) for (const z of [.22, -.22]) t.push(z > 0 ? [[0, 0, z], p(i + 1), p(i), i % 2 ? '#ffd23f' : '#ffe98a', .3] : [[0, 0, z], p(i), p(i + 1), i % 2 ? '#ffd23f' : '#ffe98a', .3]); STAR = build(t); } return STAR; }

// ---------- what he thinks (host) ----------
function around(b, H, n, r0, r1) { const L = H.beans(), out = L.slice(0, n - 1).map(q => [r2(q.pos.x), r2(q.pos.z)]); for (let k = 0; out.length < n && k < 40; k++) { const c = L[k % L.length]?.pos || b.pos, w = H.rand() * TAU, r = r0 + (r1 - r0) * H.rand(), x = c.x + Math.sin(w) * r, z = c.z + Math.cos(w) * r; if (Math.hypot(x - b.data.home.x, z - b.data.home.z) < 16 && !out.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.2)) out.push([r2(x), r2(z)]); } return out; }
function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && q[0] !== d.last && H.ready(b, q[0])); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = lerp(.25, .8, b.hp / b.max) + H.rand() * .4; return H.attack(b, q[0], typeof q[2] === 'function' ? q[2]() : q[2]); } return false;
}
const HERE = q => ({ x: r2(q.pos.x + (q.vel?.x || 0) * .3), z: r2(q.pos.z + (q.vel?.z || 0) * .3) });

export default {
  id: 'bigcroak', name: 'BIG CROAK', title: 'The Puffcap Toad', model: FILE, files: ['b_bigcroak_things'], hp: 3400, r: 2.6, h: 4.2, speed: 2.6, accel: 4, colors: [CORAL, TEAL], music: 'tangle_boss1', camera: .36, sfx: { hurt: 'hit_mid' }, phases: [.66, .33], moves: MOVES,
  parts: [{ id: 'tip', bone: 'tg7', r: 1.5, weak: 1.6, show: false, on: b => !!b.data.tg?.free }, { id: 'tongue', bone: 'tg4', r: 1.3, weak: 1.6, show: false, on: b => !!b.data.tg?.free }, { id: 'nose', bone: 'jaw', at: [0, 1.6, 0], r: 1.5, weak: 1, show: false }],
  on: {
    grow: (b, q, a) => sprout(b, q, a),
    roll(b, q, a) { const e = b.data.balls.find(e => e.i === q.i); if (!e || e.state) return; e.at.x = q.x; e.at.z = q.z; e.v.set(q.u, 0, q.w); e.sv = 4; if (e.rx > TAU) e.rx %= TAU; a.sfx('cr_kick', { at: e.at }); },
    lock(b, q, a) { const d = b.data, e = q.i >= 0 && d.balls.find(e => e.i === q.i && !e.state), y = q.y; d.tg = { yaw: y, ball: e || null, to: e ? e.at.clone().setY(e.at.y + .8) : spot(a, b.pos.x + Math.sin(y) * REACH, b.pos.z + Math.cos(y) * REACH) }; if (!e) { d.tg.to.y += .14; return; } const m = b.move?.c; for (const w of m?.marks || []) w.h.stop(); m?.warn({ line: q.l - 1.2, w: 1.5, ahead: 1.2 }, .24, { yaw: y, color: MINT }); e.hot = b.run.clock + .6; e.v.set(0, 0, 0); a.sfx('cr_ripe', { at: e.at, pitch: 1.3 }); a.fx.ring({ at: e.at, r: 2.4, color: MINT, life: .4, kind: 'glow' }); },
    bite(b, q, a) { if (a.host && !b.data.mouth && !b.dead && b.move) a.send('caught', q); },
    caught(b, q, a) { const d = b.data; d.mouth = { id: q.id, t: 0 }; a.sfx('cr_stick'); if (!d.tg) { a.sfx('cr_gulp'); if (a.host) d.then = 'chew'; } if (q.id === a.run.me.id) { a.run.me.knock(null, { stun: .7, up: .1 }); a.run.me.safe = true; } },
    eat(b, q, a) { const e = b.data.balls.find(e => e.i === q.i); if (e) eat(b, a, e); },
    hop(b, q, a) { const h = b.data.hop = spot(a, q.x, q.z), m = b.move?.c; m?.warn({ circle: 3 }, 1.13, { at: h }); },
  },
  think(b, dt, H) {
    const d = b.data, t = H.target(b); if (!t) return; d.born = d.born ?? b.run.clock; if (d.next) { const n = d.next; d.next = null; H.attack(b, n[0], n[1]); return; }
    const g = H.dist(b), w = Math.abs(H.angle(b)), n = b.phase; if ((d.wait = (d.wait ?? 1) - dt) > 0) { H.chase(b, { stop: 3.8, turn: w > 2 ? 2 : 3 }); return; }
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), bait = d.balls.some(e => { if (e.state || e.grow < .6) return false; const x = e.at.x - b.pos.x, z = e.at.z - b.pos.z, tx = t.pos.x - b.pos.x, tz = t.pos.z - b.pos.z, l = Math.hypot(tx, tz) || 1, f = (x * tx + z * tz) / l; return f > 2.6 && f < l && Math.abs(x * tz - z * tx) / l < 1.6; });
    if (!choose(b, H, [['kick', w > 2 && g < 6.2 ? 9 : 0], ['slap', g < 5.6 && w < 1.1 ? 3 : 0], ['tongue', w > 2.2 ? 0 : bait ? 9 : n && g > 5 ? 1 : g > 4.5 ? 3.4 : .9], ['tongue2', n && w < 2 && g > 4.5 ? 3 : 0], ['flop', g > 5 ? 2.4 : 1.4, () => HERE(t)], ['hops', n ? 2 : 0], ['croak', 1.5, () => ({ y: r2(Math.atan2(t.pos.x - b.pos.x, t.pos.z - b.pos.z) + (H.rand() - .5) * .9), s: H.rand() < .5 ? 1 : -1 })],
      ['cough', n < 2 ? 1.4 : 0, () => ({ p: around(b, H, 3 + Math.min(2, H.beans().length - 1), 4.4, 7) })], ['smoke', n > 1 ? 1.6 : 0, () => ({ p: around(b, H, 3 + Math.min(2, H.beans().length - 1), 4.4, 8) })], ['gulp', b.run.clock - d.born > 7 && g > 3 ? 1.5 : 0]])) H.chase(b, { stop: 4, turn: 3 });
  },
  onPhase(b, n, a) { if (a.host) b.data.next = n === 1 ? ['rage'] : ['smoke', { p: around(b, hostOf(a), 5, 5, 9) }]; },
  tick(b, dt, a) {
    const d = b.data; if (!d.balls) Object.assign(d, { balls: [], surges: [], walls: [], clouds: [], told: {}, home: b.pos.clone(), growT: 0, smokeT: 0 });
    if (d.tg?.go && d.tg.tip) lay(b, d.tg.tip, d.tg.wave); else if (d.laid) { d.laid = false; for (let i = 0; i < 8; i++) b.bones['tg' + i].scale.setScalar(1); } balls(b, dt, a); surges(b, dt, a); wallTick(b, dt, a); carry(b, dt, a); seeThrough(b, !!b.film);
    if (a.host && d.then && !b.dead && !(b.stunT > 0)) { const n = d.then; d.then = null; hostOf(a).attack(b, n); }
    if (b.move && b.move.def !== MOVES.tongue && b.move.def !== MOVES.tongue2 && d.tg) d.tg = null;
    d.clouds = d.clouds.filter(q => { if ((q.t -= dt) <= 0) return false; if ((q.n -= dt) < 0) { q.n = .22; const w = Math.random() * TAU, r = Math.random() * 1.7; a.fx.puff({ at: C.set(q.at.x + Math.sin(w) * r, q.at.y + .35, q.at.z + Math.cos(w) * r), n: 1, color: Math.random() < .5 ? SPORE : '#d3b8ff', size: .5, up: .5, spread: .2, life: 1.2 }); } return true; });
    if (b.st === 'spawn' || b.dead) return; d.wake = damp(d.wake || 0, b.phase && b.move?.def !== MOVES.feast && !(b.stunT > 0) ? 1 : 0, 6, dt); if (d.wake > .01) { tilt(b, 'lidL', 'eyeL', -.55 * d.wake); tilt(b, 'lidR', 'eyeR', -.45 * d.wake); }
    if ((d.smokeT -= dt) < 0) { d.smokeT = b.phase > 1 ? .12 : .5; a.fx.puff({ at: ride(b, 'house', CHIM), n: 1, color: b.phase > 1 ? SPORE : '#f4f0e6', size: .2, up: 1.3, spread: .1, life: 1.3 }); if (b.phase > 1 && b.move?.def !== MOVES.feast) { const q = CAPS[Math.random() * 4 | 0]; a.fx.puff({ at: ride(b, q[0], C.set(q[1], q[2], q[3])), n: 1, color: Math.random() < .5 ? SPORE : '#e2ccff', size: .42, up: 1.7, spread: .5, life: 1.2 }); } }
  },
  gone(b, a) { letGo(b, a); seeThrough(b, false); for (const e of b.data.balls || []) off(b, e); if (a.run.me.safe && !a.run.paused && !a.run.late) a.run.me.safe = false; },

  intro: { clip: 'intro', dur: 5.4, cam: [[0, { at: [1.5, 4.3, 3.4], look: [-.8, 3.35, -1.0], fov: 34 }], [1.3, { at: [1.1, 4.0, 5.6], look: [-.6, 3.0, -.6], fov: 34 }], [1.35, { at: [-3.4, 2.4, 9.4], look: [-.55, 2.2, .5], fov: 34 }, 'cut'], [2.2, { at: [-3.0, 2.3, 8.4], look: [-.7, 2.2, .5], fov: 34 }], [2.25, { at: [4.6, 2.3, 9.4], look: [.3, 1.9, .8], fov: 38 }, 'cut'], [3.0, { at: [4.2, 1.7, 9.2], look: [.2, 2.0, .5], fov: 38 }], [3.8, { at: [1.6, .9, 9.6], look: [0, 2.7, 0], fov: 46 }], [4.7, { at: [1.0, .9, 9.2], look: [0, 2.8, 0], fov: 46 }], [5.4, { at: [0, 5.2, 14.5], look: [0, 2.2, 0], fov: 50 }]],
    at: [[.05, a => a.sfx('cr_snore')], [1.55, a => a.sfx('tick', { pitch: .8 })], [2.40, a => a.sfx('cr_lick')], [2.56, a => a.sfx('cr_gulp', { vol: .7, pitch: 1.3 })], [3.05, a => { a.sfx('cr_wheeze', { pitch: .8 }); a.shake(.25, .5); for (const s of [-1, 1]) a.fx.puff({ at: a.pt(-.5, 3 * s), n: 6, color: DUST, size: .35, spread: 1, life: .8 }); }], [3.86, a => { a.sfx('cr_shout'); a.shake(.8, .8); a.fx.ring({ at: a.pt(), r: 6.5, color: '#e8fff0', life: .45, kind: 'glow' }); }], [4.72, a => { a.sfx('cr_flop', { vol: .6 }); a.shake(.35, .25); }],
      [4.0, a => { if (a.host) for (const s of [1, -1]) { const p = a.pt(7.2, 4.6 * s); a.send('grow', { i: a.f.data.no = (a.f.data.no || 0) + 1, x: r2(p.x), z: r2(p.z) }); } }]],
    tick(a, t, dt) {
      const b = a.f, d = b.data; if ((a.zz = (a.zz ?? .1) - dt) < 0 && t < 1.5) { a.zz = .45; a.fx.num?.({ at: a.pt(1.6, -.6 - Math.random(), 3.6), text: 'z', kind: 'info' }); }
      if (!a.fly && t > 1.3 && t < 2.4) { a.fly = a.add(new THREE.Mesh(star(), a.run.mat)); a.fly.scale.setScalar(.13); a.fx.light?.({ at: a.pt(3, 0, 2), color: AMBER, r: 5, life: 1.2 }); }
      if (a.fly) { const u = clamp((t - 1.3) / 1.12), p = a.pt(lerp(4.6, 4.2, u), lerp(5.5, .4, easeOut(u)) * -1 + Math.sin(t * 9) * .2, 2.6 + Math.sin(t * 13) * .25); if (t < 2.44) a.fly.position.copy(p); a.fly.rotation.y = t * 8; a.fly.visible = t > 1.3; if (t > 2.56) { a.remove(a.fly); a.fly = null; a.fed = true; } }
      if (t > 2.38 && t < 2.62) { d.tg = d.tg || { go: true, wave: .2, to: (a.fly?.position || a.pt(4.2, 0, 2.6)).clone() }; d.tg.tip = ride(b, 'jaw', LIP).lerp(d.tg.to, clamp(t < 2.46 ? (t - 2.38) / .08 : 1 - (t - 2.46) / .14)); if (a.fly && t > 2.46) a.fly.position.copy(d.tg.tip); } else if (t >= 2.62 && t < 3) d.tg = null;
    } },
  outro: { clip: 'die', dur: 4.6, cam: [[0, { at: [3.4, 2.2, 10], look: [0, 2.4, 0], fov: 44 }], [1.2, { at: [3.0, 1.6, 10.5], look: [0, 3.0, 0], fov: 46 }], [2.5, { at: [2.6, 1.4, 11.5], look: [0, 4.4, 0], fov: 48 }], [2.9, { at: [1.8, 1.4, 12.5], look: [1, 8, -4], fov: 56 }], [3.25, { at: [1.2, 1.6, 12.5], look: [0, 13, -14], fov: 58 }], [3.45, { at: [.2, 1.5, 6.4], look: [-.6, 1.2, -1], fov: 44 }], [4.6, { at: [-.1, 1.3, 5.2], look: [-.7, 1.2, -1], fov: 42 }]],
    at: [[0, a => { for (const e of a.f.data.balls || []) burst(a.f, a, e); }], [.16, a => a.sfx('cr_hic')], [.70, a => a.sfx('cr_hic', { pitch: 1.15 })], [1.1, a => a.sfx('cr_swell', { pitch: .8 })], [1.9, a => a.sfx('cr_hum', { pitch: 1.5 })],
      [2.56, a => { a.sfx('cr_fly'); a.shake(.4, .3); a.fx.puff({ at: a.pt(1.5, 0, 3.4), n: 18, color: '#e2fff0', size: .8, spread: 1.4, dir: a.pt(3, 0, 1).sub(a.pt()).normalize(), speed: 9, life: 1 }); const h = a.house = thing(a, 'cottage'); a.run.scene.add(h); a.run.after(50, () => h.removeFromParent()); h.rotation.y = a.f.yaw; h.position.copy(a.pt(-1, -.8, 5)); }],
      [3.95, a => { a.sfx('cr_ting'); a.star = a.add(new THREE.Mesh(star(), a.run.mat)); a.star.position.copy(a.pt(-28, -4, 11)); }]],
    tick(a, t, dt) {
      inStep(a, t); const b = a.f; if (t > 2.56) { b.bones.house.scale.setScalar(.001); b.bones.house.updateMatrixWorld(true); if (t < 3.9) a.fx.puff({ at: ride(b, 'mass', C.set(0, 1.6, 2)), n: 2, color: '#e2fff0', size: .5, up: .2, spread: .4, life: .7 }); }
      if (a.star) { const k = Math.sin(clamp((t - 3.95) / .5) * Math.PI); a.star.scale.setScalar(.01 + 1.8 * k); a.star.rotation.z = t * 5; }
      const h = a.house, u = t - 2.56; if (!h) return; const y = a.ground(h.position.x, h.position.z), up = 5 + u - 8.5 * u * u;
      if (up > 0) { h.position.y = y + up; h.rotation.z = Math.sin(t * 9) * .16; return; }
      if (!a.down) { a.down = t; a.sfx('cr_plop', { at: h.position }); a.shake(.25, .2);  a.fx.ring({ at: h.position, r: 2.2, color: AMBER, life: .4, kind: 'glow' }); }
      const v = t - a.down; h.position.y = y + Math.max(0, .55 * Math.sin(Math.min(1, v / .3) * Math.PI)); h.rotation.z = .05 + .14 * Math.exp(-v * 6) * Math.cos(v * 24);
      if (v > .45 && (a.pf = (a.pf || 0) - dt) < 0) { a.pf = .16; a.fx.puff({ at: h.localToWorld(C.set(.66, 2.1, -.16)), n: 1, color: '#ffffff', size: .22, up: 1.4, spread: .1, life: 1.2 }); }
    } },

  sounds: {
    cr_croak: [1, S => { S.voice({ t: 0, dur: .62, path: [[0, 62], [.12, 104], [.55, 88], [1, 48]], form: [[260, 5, 1], [640, 7, .7], [1250, 9, .22]], rough: .55, rate: 31, breath: .1, vol: 1, a: .012, hold: .4 }); S.thump({ f: 120, to: 44, dur: .3, vol: .9, drive: 2 }); S.noise({ dur: .4, f: 420, to: 180, q: 1.2, vol: .35 }); }, { heavy: true }],
    cr_shout: [1, S => { for (const [t, f] of [[0, 1], [.34, .8]]) S.voice({ t, dur: t ? .95 : .4, path: [[0, 58 * f], [.15, 122 * f], [.6, 104 * f], [1, 44]], form: [[300, 5, 1], [760, 6, .8], [1500, 9, .3]], rough: .6, rate: 27, breath: .15, vol: 1, a: .015, hold: .5 }); rumble(S, 0, 1.2, 180, .5); }, { heavy: true }],
    cr_hum: [.55, S => { S.voice({ dur: .42, path: [[0, 82], [.5, 70], [1, 92]], form: [[230, 6, 1], [560, 8, .25]], rough: .35, rate: 24, vol: 1, a: .04, hold: .5 }); }],
    cr_lick: [.8, S => { S.whoosh(0, .2, 500, 3200, 1400, .9); S.tone({ dur: .16, f: 240, to: 900, bend: .7, vol: .4, a: .005 }); S.noise({ dur: .07, f: 1700, to: 600, q: 1, vol: .7 }); }],
    cr_stick: [.8, S => { S.noise({ dur: .06, f: 900, to: 300, q: .8, vol: 1 }); S.thump({ f: 190, to: 80, dur: .1, vol: .8 }); for (const t of [.03, .06, .1]) S.tone({ t, dur: .05, f: 700 + t * 3000, to: 400, vol: .3 }); }],
    cr_smack: [.85, S => { S.noise({ dur: .05, f: 1500, to: 500, q: .7, vol: 1 }); S.thump({ f: 260, to: 90, dur: .12, vol: .9 }); S.tone({ t: .05, dur: .25, f: 420, to: 160, vib: .25, rate: 22, vol: .4 }); }],
    cr_chew: [.6, S => { S.noise({ dur: .07, f: 700, to: 260, q: 1.5, vol: 1 }); S.tone({ dur: .09, f: 210, to: 120, vol: .7 }); S.noise({ t: .1, dur: .05, f: 1100, to: 500, q: 2, vol: .5 }); }],
    cr_spit: [.8, S => { S.noise({ dur: .12, f: 2600, to: 700, q: .9, vol: 1 }); S.tone({ dur: .2, f: 620, to: 130, vol: .6 }); S.thump({ f: 170, to: 70, dur: .12, vol: .7 }); }],
    cr_gulp: [.85, S => { S.tone({ dur: .16, f: 330, to: 95, vol: .9, a: .01 }); S.tone({ t: .13, dur: .12, f: 120, to: 260, vol: .7, a: .01 }); S.noise({ dur: .08, f: 500, to: 200, q: 2, vol: .5 }); }],
    cr_yum: [.5, S => { S.voice({ dur: .55, path: [[0, 96], [.35, 128], [1, 88]], form: [[330, 6, 1], [900, 8, .3]], rough: .2, rate: 20, vol: 1, a: .05, hold: .5 }); }],
    cr_belly: [.75, S => { for (let k = 0; k < 7; k++) S.tone({ t: k * .075 + S.rand(0, .02), dur: .1, f: S.rand(70, 120), to: S.rand(130, 210), vol: .8, a: .02 }); rumble(S, 0, .6, 140, .4); }],
    cr_burst: [1, S => { boom(S, 0, 170, .7); S.noise({ dur: .3, f: 1800, to: 300, q: .6, vol: .8 }); for (let k = 0; k < 8; k++) S.tone({ t: .06 + k * .05, dur: .07, f: S.rand(300, 700), to: S.rand(700, 1400), vol: .28 }); }, { heavy: true }],
    cr_burp: [.8, S => { S.voice({ dur: .75, path: [[0, 60], [.2, 84], [.7, 74], [1, 52]], form: [[420, 4, 1], [980, 6, .6], [2100, 8, .2]], rough: .7, rate: 23, breath: .2, vol: 1, a: .01, hold: .6 }); }],
    cr_hic: [.8, S => { S.tone({ dur: .09, f: 300, to: 760, bend: .6, vol: .9, a: .004 }); S.noise({ dur: .04, f: 1500, q: 1.5, vol: .4 }); S.voice({ t: .02, dur: .12, path: [[0, 180], [1, 330]], form: [[500, 5, 1], [1400, 7, .4]], rough: .2, vol: .7, a: .004 }); }],
    cr_swell: [.7, S => { S.tone({ dur: .85, f: 90, to: 260, bend: .8, vib: .05, rate: 9, vol: .6, a: .1, hold: .5 }); S.noise({ dur: .85, type: 'bp', f: 300, to: 1100, q: 1.4, vol: .5, a: .2, hold: .4 }); for (let k = 0; k < 5; k++) S.tone({ t: .1 + k * .15, dur: .06, f: 500 + k * 90, to: 640 + k * 90, vol: .16 }); }],
    cr_wheeze: [.6, S => { S.noise({ dur: .6, f: 380, to: 1500, q: 1.6, vol: 1, a: .25, curve: 1 }); S.voice({ dur: .55, path: [[0, 70], [1, 120]], form: [[400, 5, .7], [1100, 7, .4]], rough: .5, rate: 19, breath: .6, vol: .4, a: .2 }); }],
    cr_cough: [.85, S => { S.voice({ dur: .24, path: [[0, 130], [.3, 98], [1, 60]], form: [[520, 4, 1], [1250, 6, .5]], rough: .6, rate: 33, breath: .5, vol: 1, a: .006 }); S.noise({ dur: .16, f: 1400, to: 420, q: .8, vol: .8 }); S.thump({ f: 150, to: 60, dur: .14, vol: .6 }); }],
    cr_pant: [.4, S => { for (const t of [0, .3, .6]) { S.noise({ t, dur: .15, f: 700, to: 1300, q: 1.5, vol: .8, a: .06 }); S.noise({ t: t + .15, dur: .14, f: 1000, to: 450, q: 1.5, vol: .6, a: .04 }); } }],
    cr_suck: [.8, S => { S.noise({ dur: 2.3, f: 260, to: 900, q: 1.1, vol: 1, a: .3, hold: 1.5 }); S.noise({ dur: 2.3, f: 1500, to: 3200, q: 2.2, vol: .35, a: .4, hold: 1.4 }); S.tone({ dur: 2.3, f: 70, to: 105, vib: .06, rate: 7, vol: .5, a: .3, hold: 1.5 }); }],
    cr_jump: [.8, S => { S.tone({ dur: .3, f: 90, to: 330, bend: .8, vib: .1, rate: 16, vol: .9, a: .006 }); S.whoosh(.03, .5, 250, 1100, 500, .6); }],
    cr_flop: [1, S => { boom(S, 0, 135, .5); S.noise({ dur: .09, f: 1100, to: 350, q: .6, vol: 1 }); S.tone({ t: .05, dur: .35, f: 120, to: 70, vib: .3, rate: 14, vol: .5 }); }, { heavy: true }],
    cr_slap: [.9, S => { S.noise({ dur: .06, f: 1300, to: 420, q: .7, vol: 1 }); S.thump({ f: 160, to: 55, dur: .22, vol: 1, drive: 1.8 }); }, { heavy: true }],
    cr_grow: [.4, S => { S.tone({ dur: .22, f: 210, to: 520, bend: .7, vol: .8, a: .02 }); S.noise({ dur: .1, f: 900, q: 1.5, vol: .4 }); S.tone({ t: .2, dur: .07, f: 640, to: 760, vol: .5 }); }],
    cr_ripe: [.4, S => { S.bell(0, 1046, .6, .35); S.bell(.07, 1568, .5, .4); }, { tonal: true }],
    cr_kick: [.6, S => { S.tone({ dur: .16, f: 260, to: 130, vib: .12, rate: 24, vol: .9, a: .003 }); S.thump({ f: 180, to: 80, dur: .1, vol: .7 }); S.noise({ dur: .05, f: 800, q: 1, vol: .4 }); }],
    cr_poof: [.6, S => { S.noise({ dur: .3, f: 900, to: 260, q: .7, vol: 1, a: .008 }); S.tone({ dur: .12, f: 300, to: 110, vol: .5 }); }],
    cr_puff: [.7, S => { S.tone({ dur: .12, f: 160, to: 420, vol: .7, a: .004 }); S.noise({ t: .03, dur: .35, f: 1300, to: 500, q: .8, vol: .8, a: .01 }); }],
    cr_snore: [.55, S => { S.voice({ dur: .75, path: [[0, 48], [.6, 62], [1, 56]], form: [[260, 4, 1], [700, 7, .4]], rough: .75, rate: 17, breath: .3, vol: 1, a: .15, hold: .4 }); S.noise({ t: .82, dur: .5, f: 1700, to: 600, q: 2.5, vol: .35, a: .12 }); }],
    cr_fly: [.9, S => { S.noise({ dur: 1.5, f: 900, to: 2200, q: 1.2, vol: .8, a: .01, hold: .8 }); S.tone({ dur: 1.5, f: 240, to: 900, wave: 'saw', vib: .35, rate: 21, lp: 1800, vol: .4, a: .01, hold: .8 }); }],
    cr_plop: [.8, S => { S.thump({ f: 150, to: 60, dur: .2, vol: 1 }); S.knock(0, 260, .8); S.knock(.05, 190, .5); S.grains({ t: .05, dur: .3, n: 6, lo: 500, hi: 1500, kind: 'wood', vol: .3 }); }],
    cr_ting: [.5, S => { S.bell(0, 2093, .6, .9); S.bell(.05, 3136, .4, .8); }, { tonal: true }],
  },
};
