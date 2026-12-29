// LADY LANTERNWING, Duchess of the Hollow: a moth with wings like painted paper lanterns. She fights the way others dance.
// The trick: she cannot resist light. Four dead lanterns stand around the arena. Three hits and one burns: she drops everything, flies into it, bonk (move `lure`),
// and sits on the floor for four seconds, open. Then that lantern is broken for a while. What she does is decided by the host and sent; lanterns, beams and lamps are played on every machine.
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { RAD, TAU, angle, clamp, damp, easeOut, lerp, smooth } from '../../core/util.js';
import { boom, rumble } from '../../audio/sounds.js';
import { follow, hostOf, inStep, mark, r2, seeThrough, spot, surge, surges } from './doodledoom.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, A = new V3(), B = new V3(), Qa = new Q4(), Qb = new Q4();
const AMBER = '#ffb64d', PINK = '#ff6fa8', ORCHID = '#d95fd0', HOT = '#fff0b8', MOON = '#9fd6ff', LILAC = '#dcb0f6', SCALES = [AMBER, PINK, ORCHID, HOT, '#ff8f42'], WAVE = [PINK, HOT, AMBER];
const FILE = 'b_lanternwing', HOVER = 1.25, RIM = 15.5, NEED = 3, BROKEN = 25, HOOK = new V3(0, 4.22, .25), LAMP = new V3(0, 2.7, .25), GAP = [21, 19, 17];
const TIPS = [[new V3(5.81, 6.6, -.39), new V3(5.95, 5.45, -.41)], [new V3(-5.81, 6.6, -.39), new V3(-5.95, 5.45, -.41)]];
const thing = (a, name) => assets.obj('b_lanternwing_things', name, a.run.mat);

// ---------- points on her body ----------
let REST = null;
/** how the bones lie in the model when nothing moves */
function rest() { if (!REST) { REST = {}; const s = assets.get(FILE).scene; s.updateMatrixWorld(true); s.traverse(o => { const n = o.userData.name || o.name; if (o.isBone && !REST[n]) REST[n] = { inv: o.matrixWorld.clone().invert(), q: o.getWorldQuaternion(new Q4()) }; }); } return REST; }
/** where a point of the model is now, when it rides on bone n */
const ride = (b, n, p, o = new V3()) => o.copy(p).applyMatrix4(rest()[n].inv).applyMatrix4(b.bones[n].matrixWorld);
/** she turns her head by k to her left */
function look(b, k) { const K = b.bones.head; K.quaternion.premultiply(Qa.setFromAxisAngle(A.set(0, 1, 0).applyQuaternion(Qb.copy(rest().neck.q).invert()), k)); K.updateMatrixWorld(true); }
/** stars in her eyes, k = 0 .. 1 */
function starry(b, k, T) { for (const s of 'LR') { const e = b.bones['eye' + s], z = b.bones['daz' + s]; e.scale.y = Math.max(.01, e.scale.y * (1 - k)); z.scale.setScalar(Math.max(.01, k * (1.15 + .12 * Math.sin(T * 14)))); e.updateMatrixWorld(true); z.updateMatrixWorld(true); } }
function hint(a, id, text, sub) { const T = a.f.data.told; if (T[id]) return; T[id] = true; a.run.announce(text, { sub, color: HOT, color2: PINK, time: 2.4 }); }

// ---------- her four lanterns ----------
const show = (q, state) => { q.state = state; for (const n of ['off', 'on', 'bust']) q[n].visible = n === state; };
const lampAt = (q, o = new V3()) => q.on.parent.localToWorld(o.copy(LAMP).sub(HOOK));
/** the lamp swings: x, z = the way of the push in the world */
function push(q, x, z, v) { const s = Math.sin(q.g.rotation.y), c = Math.cos(q.g.rotation.y); q.lx = x * c - z * s; q.lz = x * s + z * c; q.sv += v; }
function setup(b, a) {
  const at0 = a.run.world.regions[a.run.region].bossSpot, d = Object.assign(b.data, { surges: [], told: {}, lamps: [], flies: [], wish: [], stars: [], home: spot(a, at0.x, at0.z), glance: 5.5, gather: 0, glowT: 0 });
  for (let i = 0; i < 4; i++) {
    const w = (45 + 90 * i) * RAD, s = Math.sin(w), c = Math.cos(w), at = spot(a, d.home.x + s * RIM, d.home.z + c * RIM), g = new THREE.Group(), h = new THREE.Group(), q = { i, at, g, h, s, c, hits: 0, sw: 0, sv: 0, lx: 0, lz: 1, flash: 0, back: 0, lt: 0, next: 0, last: 0 };
    g.position.copy(at); g.rotation.y = w + Math.PI; g.add(thing(a, 'post'), h); h.position.copy(HOOK); for (const n of ['off', 'on', 'bust']) { const o = q[n] = thing(a, 'lamp' + n); o.position.copy(HOOK).negate(); h.add(o); }
    show(q, 'off'); a.run.scene.add(g); q.block = a.run.world.block(at.x + s * .5, at.z + c * .5, .75); q.target = { id: 'lamp' + i, pos: at, r: 1.2, h: 3.6, dead: true /* nobody aims at it by himself, but it can be hit */, hit: e => { const T = a.run.clock, me = a.run.me; if (T < q.next) return; q.next = T + .18; a.send('tap', { i, n: (e.dmg || 0) > 26 ? 2 : 1, x: r2(at.x - me.pos.x), z: r2(at.z - me.pos.z) }); } };
    b.targets.push(q.target); d.lamps.push(q);
  }
  for (let i = 0; i < 6; i++) { const o = a.add(thing(a, 'firefly')); o.scale.setScalar(.01); d.flies.push({ i, o, k: 0, out: 0, at: new V3() }); }
  for (let i = 0; i < 3; i++) { const o = a.add(thing(a, 'tinymoth')); o.visible = false; d.stars.push(o); }
}
function burn(a, q) { const at = lampAt(q); show(q, 'on'); q.hits = 0; q.since = a.run.clock; a.sfx('ll_fire', { at: q.at }); a.fx.ring({ at: q.at, r: 4.4, color: AMBER, life: .5, kind: 'glow' }); a.fx.shards({ at, n: 12, colors: SCALES, speed: 6, up: 4, size: .14, life: .8 }); a.fx.light({ at, color: AMBER, r: 16, power: 2.4, life: .7 }); }
function douse(a, q) { show(q, 'off'); q.hits = 0; a.fx.puff({ at: lampAt(q), n: 6, color: '#8fa0c8', size: .3, up: 1.6, spread: .4, life: 1 }); }
function lampTick(b, dt, a) {
  const d = b.data, T = a.run.clock;
  for (const q of d.lamps) {
    q.sv += (-q.sw * 30 - q.sv * 1.5) * dt; q.sw = clamp(q.sw + q.sv * dt, -1.1, 1.1); q.h.rotation.x = -q.sw * q.lz; q.h.rotation.z = q.sw * q.lx;
    if (q.state === 'off') { if (q.flash > 0) { q.flash -= dt; const on = q.flash > 0 && Math.sin(T * 47 + Math.sin(T * 31) * 2) > -.35; q.on.visible = on; q.off.visible = !on; if (on && (q.lt -= dt) < 0) { q.lt = .22; a.fx.light({ at: lampAt(q, A), color: AMBER, r: 9, power: .9, life: .3 }); } } if (q.hits && T > q.last + 9) q.hits = 0; }
    else if (q.state === 'on') { q.on.scale.setScalar(1 + .02 * Math.sin(T * 11)); if ((q.lt -= dt) < 0) { q.lt = .3; lampAt(q, A); a.fx.light({ at: A, color: AMBER, r: 15, power: 1.3, life: .95 }); a.fx.puff({ at: A, n: 1, color: HOT, size: .1, up: 1.8, spread: .7, life: 1 }); } }
    else if (T > q.back) { show(q, 'off'); q.hits = 0; a.sfx('ll_back', { at: q.at }); a.fx.ring({ at: q.at, r: 2, color: MOON, life: .5, kind: 'glow' }); }
  }
}
/** her fireflies: from the second phase on they circle around her like a cloak */
function flyTick(b, dt, a) {
  const d = b.data, T = a.run.clock, on = b.phase > 0 && !b.dead && b.st !== 'spawn', g = d.gather;
  for (const f of d.flies) {
    f.k = clamp(f.k + (on && T > f.out ? dt / .8 : -dt * 5)); const w = T * (1.4 + 3 * g) + f.i * TAU / 6, r = lerp(2.6, 1.5, g), y = lerp(2.3 + 1.4 * Math.sin(T * 1.2 + f.i * 2.1), 2.6 + .5 * Math.sin(T * 3 + f.i), g);
    f.at.set(b.pos.x + Math.sin(w) * r, b.pos.y + y, b.pos.z + Math.cos(w) * r); f.o.position.copy(f.at); f.o.rotation.y = w + Math.PI / 2; f.o.scale.setScalar(.01 + 1.25 * f.k * (1 + .14 * Math.sin(T * 24 + f.i)));
  }
}

// ---------- parts of the moves ----------
/** how far she can fly straight ahead without leaving the arena */
function room(b, max) { const h = b.data.home, x = b.pos.x - h.x, z = b.pos.z - h.z, p = x * Math.sin(b.yaw) + z * Math.cos(b.yaw); return clamp(-p + Math.sqrt(Math.max(0, p * p - x * x - z * z + 289)), 5, max); }
const tired = (from, to, k = 1.4) => [[from, a => { a.f.weakAll = k; }], [to, a => { a.f.weakAll = 1; }]], rested = a => { a.f.weakAll = 1; };
function ribbons(a, on) { if (on) a.ribs = TIPS.map(([p, q], i) => { const n = 'wf' + 'LR'[i] + '2', b = a.f; return a.fx.trail({ base: () => ride(b, n, q), tip: () => ride(b, n, p), color: i ? PINK : AMBER, core: HOT, life: .45, width: 1 }); }); else { a.ribs?.forEach(q => q.stop()); a.ribs = null; } }
function blow(a) {
  const b = a.f, y = b.yaw, from = a.pt(1.4, 0, 1.6), dir = new V3(Math.sin(y), -.06, Math.cos(y)); a.sfx('ll_gust'); a.shake(.3, .25); a.hurt({ arc: 84, r: 11.5 }, 12, { kb: 8, up: 2, slow: 2.2 });
  for (const k of [-1, 0, 1]) a.fx.wave({ at: a.pt(.8, 0, -HOVER), yaw: y + k * 28 * RAD, len: 10.5, w: 4.8, h: 1.5, color: k ? PINK : AMBER, core: HOT, kind: 'light', life: .5 });
  for (let i = 0; i < 9; i++) { const w = y + (i / 8 - .5) * 78 * RAD; dir.set(Math.sin(w), -.05, Math.cos(w)); a.fx.puff({ at: A.copy(from).addScaledVector(dir, 1.2), n: 3, color: SCALES[i % 4], size: .5, spread: .8, dir, speed: 17, up: .3, life: .6 }); }
  a.fx.shards({ at: from, n: 26, colors: SCALES, dir: dir.set(Math.sin(y), .05, Math.cos(y)), speed: 14, up: 2, size: .13, life: .9, grav: 3 });
}
/** her fan of rays: k even = seven rays, k odd = eight, right where the gaps were */
const fanOf = (a, k) => { const n = k % 2 ? 8 : 7, g = GAP[a.f.phase] || 19; return Array.from({ length: n }, (_, i) => a.data.y + (i - (n - 1) / 2) * g * RAD); };
const rays = (a, k, s) => { for (const y of fanOf(a, k)) a.warn({ line: 15, w: .95, ahead: 1 }, s, { yaw: y }); };
function cast(a, k) {
  const b = a.f, y0 = a.ground(b.pos.x, b.pos.z) + .9; a.sfx('ll_ray', { pitch: 1 + .06 * k }); a.shake(.12, .12);
  for (const y of fanOf(a, k)) { const o = new THREE.Group(), m = thing(a, 'crescent'), dir = A.set(Math.sin(y), 0, Math.cos(y)); m.scale.setScalar(1.05); o.add(m); a.shoot({ from: new V3(b.pos.x + dir.x, y0, b.pos.z + dir.z), yaw: y, speed: 21, r: .5, dmg: 15, kb: 4, life: .71, pierce: true, model: o, color: PINK, onEnd: p => a.fx.puff({ at: p, n: 3, color: PINK, size: .22, spread: .4, life: .4 }) }); }
}
function burstLamps(a) { const once = new Set(); a.sfx('ll_pop'); a.shake(.35, .3); for (const q of a.bombs || []) { a.remove(q.o); a.fx.boom({ at: q.to, r: 1.7, kind: 'light', color: AMBER, color2: PINK, life: .4 }); a.fx.shards({ at: q.to, n: 4, colors: SCALES, speed: 7, up: 6, size: .14, life: .8 }); a.hurt({ circle: 2.5 }, 19, { at: q.to, kb: 7, up: 5, once }); } a.bombs = null; }
function fling(a, i) {
  const b = a.f, f = b.data.flies[i], y = b.yaw + (i % 2 ? -.5 : .5); if (f.k < .3) return; f.out = a.run.clock + 4; f.k = 0; const o = thing(a, 'firefly'), from = new V3(b.pos.x + Math.sin(y) * 1.5, a.ground(b.pos.x, b.pos.z) + 1.7, b.pos.z + Math.cos(y) * 1.5); let tail; o.scale.setScalar(1.5); a.sfx('ll_fly', { pitch: 1 + i * .05 });
  const s = a.shoot({ from, yaw: y, speed: 9.5, r: .45, dmg: 10, kb: 3, life: 1.9, homing: 2.6, homeT: 1.05, model: o, color: AMBER, onEnd: at => { tail?.stop(); a.fx.hit({ at, size: 1, color: AMBER, kind: 'light' }); } }); tail = a.fx.trail({ base: () => A.copy(s.pos).setY(s.pos.y - .17), tip: () => A.copy(s.pos).setY(s.pos.y + .17), color: AMBER, core: HOT, life: .3 });
}
/** moonlight falls into a circle */
function beam(a, at, once) { a.sfx('ll_beam', { at, vol: .8, pitch: .94 + Math.random() * .14 }); a.fx.pillar({ at, r: .55, h: 12, life: .32, color: MOON, core: '#ffffff' }); a.fx.ring({ at, r: 2.9, color: MOON, life: .35, kind: 'glow' }); a.fx.shards({ at, n: 8, colors: [MOON, HOT, LILAC], speed: 5, up: 6, size: .13, life: .8 }); a.hurt({ circle: 2.7 }, 16, { at, kb: 5, up: 5, y1: 6, once }); }
function bonk(a) {
  const b = a.f, q = b.data.lamps[a.data.i], at = lampAt(q); if (!q) return; show(q, 'bust'); q.back = a.run.clock + BROKEN; push(q, q.at.x - b.pos.x, q.at.z - b.pos.z, .001); q.sv = 5.5; const l = Math.hypot(q.lx, q.lz) || 1; q.lx /= l; q.lz /= l;
  a.sfx('ll_bonk'); a.shake(.6, .4); a.fx.hit({ at, size: 2.4, kind: 'light' }); a.fx.shards({ at, n: 22, colors: [...SCALES, '#51628f'], speed: 7, up: 5, size: .2, life: 1.3, grav: 8 }); a.fx.ring({ at: q.at, r: 5, color: HOT, life: .45, kind: 'glow' }); a.fx.num({ at: A.copy(at).setY(at.y + 1.6), text: 'BONK!', kind: 'info' });
}
/** n places: one for every bean, the others around them */
function around(b, H, n, r0, r1) { const L = H.beans(), out = L.slice(0, n - 1).map(q => [r2(q.pos.x), r2(q.pos.z)]); for (let k = 0; out.length < n && k < 50; k++) { const c = L[k % L.length]?.pos || b.pos, w = H.rand() * TAU, r = r0 + (r1 - r0) * H.rand(), x = c.x + Math.sin(w) * r, z = c.z + Math.cos(w) * r; if (Math.hypot(x - b.data.home.x, z - b.data.home.z) < 17 && !out.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.7)) out.push([r2(x), r2(z)]); } return out; }
const guests = (a, r) => { if (!a.host) return; for (const s of [1, -1]) { const p = a.pt(-.5, r * s); hostOf(a).spawn('leafwing', p.x, p.z, {}); } };

const MOVES = {
  // she aims, leans back - and shoots through like an arrow. Step aside. Later twice, then three times
  swoop: { clip: 'swoop', dur: 2.7, cd: 5, fade: .12, at: [[.02, a => { a.L = room(a.f, 13.5); a.once = new Set(); a.sfx('ll_draw'); mark(a, { line: a.L + 1.6, w: 3.3 }, .9, { lock: .27 }); }], [.86, a => ribbons(a, true)], [.9, a => { a.sfx('ll_dive'); a.shake(.25, .2); a.dash(a.L, .62, a.f.yaw); a.fly = true; }], [1.54, a => { a.fly = false; a.sfx('ll_flap', { vol: 1.2 }); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 3.4, color: PINK, life: .4, kind: 'glow' }); }],
    [1.68, a => { ribbons(a, false); if (a.host && a.data.n > 1) a.f.data.then = ['swoop', { n: a.data.n - 1 }]; else a.f.weakAll = 1.4; }], [2.6, rested]],
    tick(a, t, dt) { follow(a, dt, [[0, .64]], 7); if (!a.fly) return; a.hurt({ circle: 2, ahead: .4 }, 19, { kb: 8, up: 4, once: a.once }); if ((a.dT = (a.dT || 0) - dt) < 0) { a.dT = .04; a.fx.puff({ at: a.pt(-.6, 0, .5), n: 2, color: SCALES[Math.random() * 4 | 0], size: .26, spread: 1.6, life: .6 }); } }, end(a) { ribbons(a, false); a.f.weakAll = 1; } },
  // two beats of the wings, a wall of golden dust: it pushes and makes you slow. Get out of the cone, or behind her
  gust: { clip: 'gust', dur: 3.1, cd: 7, at: [[.02, a => { a.sfx('ll_draw', { pitch: .8 }); mark(a, { arc: 84, r: 11.5 }, .82, { lock: .22 }); }], [.82, blow], [.9, a => { a.sfx('ll_draw', { pitch: .9 }); mark(a, { arc: 84, r: 11.5 }, .73, { lock: .22 }); }], [1.63, blow], ...tired(1.9, 2.9)], tick: (a, t, dt) => follow(a, dt, [[0, .6], [.96, 1.4]], 4.5), end: rested },
  // rays of light with gaps between them, three times; the gaps move by half a step each time
  fans: { clip: 'fans', dur: 4, cd: 9, at: [[.16, a => { a.sfx('ll_fan'); rays(a, 0, .76); }], [.92, a => { cast(a, 0); rays(a, 1, .72); }], [1.64, a => { cast(a, 1); rays(a, 0, .72); }], [2.36, a => cast(a, 0)], ...tired(2.6, 3.85), [2.8, a => a.sfx('ll_sigh')], [3.92, a => a.sfx('ll_fan', { pitch: 1.4, vol: .6 })]], tick(a, t, dt) { if (a.host && t < 2.4) a.f.yaw += angle(a.data.y - a.f.yaw) * (1 - Math.exp(-11 * dt)); }, end: rested },
  // a pirouette, and little lamps fly out of her hands; when she waves the fan, they burst
  lamps: { clip: 'lamps', dur: 3.1, cd: 9, at: [[.04, a => a.sfx('ll_giggle')], [.88, a => { a.bombs = a.data.p.map(([x, z], i) => { const to = spot(a, x, z), o = a.add(thing(a, 'bomb')); o.visible = false; a.warn({ circle: 2.5 }, 1.14, { at: to }); return { o, to, from: a.pt(0, i % 2 ? .9 : -.9, 4.6), wait: i * .03 }; }); a.sfx('ll_toss'); }], [1.76, a => a.sfx('ll_fan')], [2.02, burstLamps], ...tired(2.25, 3.0)],
    tick(a, t) { for (const q of a.bombs || []) { const u = clamp((t - .9 - q.wait) / .56), o = q.o, k = t - 1.46; o.visible = u > 0; o.position.lerpVectors(q.from, q.to, u); o.position.y += .82 + 3.4 * 4 * u * (1 - u) * .7 + (u === 1 ? .12 * Math.abs(Math.sin(k * 9)) * Math.exp(-k * 5) : 0); o.rotation.y = t * 5; o.scale.setScalar(u < 1 ? .5 + .5 * u : 1 + .1 * Math.sin(k * k * 90) + .3 * clamp((k - .3) / .26)); } }, end(a) { for (const q of a.bombs || []) a.remove(q.o); a.f.weakAll = 1; } },
  // the moon dance: high above everybody, and moonlight falls where you stand. Keep walking; jump over the wave when she comes down
  moon: { clip: 'moon', dur: 5.4, cd: 17, at: [[.04, a => a.sfx('ll_moon')], [.5, a => { a.sfx('ll_flap', { vol: 1.3 }); ribbons(a, true); hint(a, 'moon', 'MOON DANCE', 'Keep moving!'); }], ...[0, 1, 2, 3, 4, 5].map(k => [1.0 + .46 * k, a => { if (!a.host) return; const H = hostOf(a), n = Math.min(4, H.beans().length + 1 + (a.f.phase > 1 ? 1 : 0)); a.send('fall', { p: around(a.f, H, n, 4, 8) }); }]),
    [3.72, a => { if (!a.host) return; const q = a.f.target?.pos || a.f.data.home, h = a.f.data.home, x = q.x - h.x, z = q.z - h.z, k = Math.min(1, 13 / (Math.hypot(x, z) || 1)); a.send('land', { x: r2(h.x + x * k), z: r2(h.z + z * k) }); }],
    [4.72, a => { if (!a.to) return; const at = a.to; a.sfx('ll_land'); a.shake(.6, .4); a.hurt({ circle: 3.6 }, 20, { at, kb: 9, up: 5 }); a.fx.ring({ at, r: 4.5, color: MOON, life: .5, kind: 'glow' }); a.fx.shards({ at, n: 16, colors: [MOON, ...SCALES], speed: 9, up: 6, size: .16, life: .9 }); surge(a, at, { r: 3, max: 15, v: 11, h: 1.05, dmg: 15, cols: WAVE }); }], [4.8, a => { ribbons(a, false); a.f.weakAll = 1.4; if (a.host) a.f.data.wait = 1.3; }]],
    tick(a, t, dt) {
      const b = a.f, h = b.data.home; if (t < .5) return; if (!a.p0) { a.p0 = b.pos.clone(); a.w0 = Math.atan2(b.pos.x - h.x, b.pos.z - h.z); b.free = true; }
      if (!a.to || t < 3.9) { const u = smooth(clamp((t - .5) / .9)), w = a.w0 + (t - .5) * 1.5, x = h.x + Math.sin(w) * 7, z = h.z + Math.cos(w) * 7; b.pos.set(lerp(a.p0.x, x, u), 0, lerp(a.p0.z, z, u)); b.pos.y = lerp(a.p0.y, a.ground(b.pos.x, b.pos.z) + 5.2 + .3 * Math.sin(t * 4), u); a.last = b.pos.clone(); return; }
      const u = clamp((t - 3.9) / .82); b.pos.lerpVectors(a.last, a.to, smooth(u)); b.pos.y = lerp(a.last.y, a.to.y + .35, u * u * u) + Math.sin(u * Math.PI) * 1.2;
    }, end(a) { a.f.free = false; ribbons(a, false); a.f.weakAll = 1; } },
  // the cloak: she closes like a bud, the fireflies gather, and then she throws them, one by one
  cloak: { clip: 'cloak', dur: 4.2, cd: 10, at: [[.04, a => { a.sfx('ll_swarm'); a.warn({ circle: 2.6 }, 1, { color: '#ff8a3c' }); }], [1.02, a => { a.sfx('ll_flap', { vol: 1.3 }); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 4, color: AMBER, life: .4, kind: 'glow' }); a.hurt({ circle: 2.6 }, 8, { kb: 7, up: 2 }); }], ...[0, 1, 2, 3, 4, 5].map(i => [1.22 + .32 * i, a => fling(a, i)]), ...tired(3.15, 4.1)], tick(a, t, dt) { a.f.data.gather = t < 1 ? smooth(clamp(t / .7)) : damp(a.f.data.gather, 0, 3, dt); follow(a, dt, [[0, 3]], 4); }, end(a) { a.f.data.gather = 0; a.f.weakAll = 1; } },
  // too close! she whirls with open wings and is dizzy afterwards
  whirl: { clip: 'whirl', dur: 2.3, cd: 7, at: [[.03, a => { a.sfx('ll_gasp'); a.warn({ circle: 5.2 }, .8); }], [.74, a => ribbons(a, true)], [.8, a => { a.sfx('ll_whirl'); a.shake(.3, .4); a.once = new Set(); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 5.4, color: PINK, life: .45, kind: 'glow' }); a.fx.shards({ at: a.pt(0, 0, .2), n: 20, colors: SCALES, speed: 12, up: 2, size: .14, life: .7, grav: 4 }); }], [1.32, a => ribbons(a, false)], ...tired(1.4, 2.25)], tick(a, t, dt) { if (t < .8 || t > 1.22) return; a.hurt({ circle: 5.2 }, 19, { kb: 10, up: 4, once: a.once }); if ((a.dT = (a.dT || 0) - dt) < 0) { a.dT = .05; const w = t * 14; a.fx.puff({ at: a.pt(Math.cos(w) * 4, Math.sin(w) * 4, 1), n: 2, color: SCALES[Math.random() * 4 | 0], size: .3, spread: .8, life: .5 }); } }, end(a) { ribbons(a, false); a.f.weakAll = 1; } },

  // ---------- the trick ----------
  lure: { clip: 'lure', dur: 7.8, cd: 0, fade: .1, at: [[.12, a => { a.sfx('ll_ooh'); a.fx.num({ at: a.pt(0, 0, 6.2), text: 'oooh!', kind: 'info' }); }], [1.05, a => { a.sfx('ll_flap', { vol: 1.2 }); ribbons(a, true); }], [2.0, a => { ribbons(a, false); bonk(a); a.f.weakAll = 2; }], [2.62, a => { a.sfx('ll_thud'); a.shake(.35, .3); a.fx.ring({ at: a.pt(), r: 3, color: LILAC, life: .4, kind: 'dust' }); a.fx.shards({ at: a.pt(0, 0, .4), n: 10, colors: SCALES, speed: 4, up: 4, size: .12, life: 1 }); }], ...[2.9, 4.2, 5.5].map(t => [t, a => a.sfx('ll_dizzy')]), [6.72, a => { a.f.weakAll = 1; }], [6.86, a => a.sfx('ll_hmph')], [7.3, a => a.sfx('ll_flap', { vol: 1.2 })]],
    tick(a, t, dt) {
      const b = a.f, q = b.data.lamps[a.data.i]; if (!a.p0) { a.p0 = b.pos.clone(); b.free = true; let x = b.pos.x - q.at.x, z = b.pos.z - q.at.z; const l = Math.hypot(x, z); if (l < 1) { x = -q.s; z = -q.c; } else { x /= l; z /= l; } a.hit = spot(a, q.at.x + x * 2.2, q.at.z + z * 2.2); a.sit = spot(a, q.at.x + x * 3.9, q.at.z + z * 3.9); a.to = Math.atan2(-x, -z); }
      if (t < 2) { b.yaw += angle(a.to - b.yaw) * (1 - Math.exp(-7 * dt)); const u = clamp((t - .5) / 1.5) ** 2.1; b.pos.lerpVectors(a.p0, a.hit, u); b.pos.y = lerp(a.p0.y + .3 * smooth(clamp(t / .5)), a.hit.y - .1, u) + Math.sin(u * Math.PI) * .7; return; }
      if (t < 2.7) { const u = clamp((t - 2) / .6); b.pos.lerpVectors(a.hit, a.sit, easeOut(u)); b.yaw = a.to + Math.PI * smooth(u); return; } b.free = t < 7.05; if (t < 7.05) b.pos.y = a.sit.y;
    }, end(a) { a.f.free = false; a.f.weakAll = 1; ribbons(a, false); } },

  // ---------- new phases ----------
  rage: { clip: 'rage', dur: 2.8, cd: 99, at: [[.16, a => a.sfx('ll_gasp')], [.62, a => a.sfx('ll_fan')], [.86, a => a.sfx('ll_fan', { pitch: 1.4 })], [1.02, a => { a.sfx('ll_cry'); a.shake(.5, .5); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 6.5, color: PINK, life: .5, kind: 'glow' }); a.fx.num({ at: a.pt(0, 0, 6.2), text: 'HOW RUDE!', kind: 'info' }); }], [1.35, a => { a.sfx('ll_swarm'); guests(a, 4.5); }], [2.3, a => a.sfx('ll_hmph')]], tick: (a, t, dt) => follow(a, dt, [[0, 2]], 4) },
  // out with the lights! only her wings and burning lanterns glow
  dim: { clip: 'dim', dur: 3.6, cd: 99, at: [[.1, a => a.sfx('ll_draw', { pitch: .7 })], [1.16, a => { const b = a.f; a.sfx('ll_out'); a.run.world.mood('ll_dark', .6); a.fx.puff({ at: ride(b, 'head', A.set(0, 4, 1)), n: 8, color: '#dff2ff', size: .3, spread: .4, dir: B.set(Math.sin(b.yaw), .1, Math.cos(b.yaw)), speed: 9, life: .7 }); for (const q of b.data.lamps) if (q.state === 'on') douse(a, q); b.data.wish.length = 0; }], [2.36, a => { a.sfx('ll_glow'); a.shake(.5, .5); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 9, color: AMBER, life: .6, kind: 'glow' }); a.fx.light({ at: a.pt(0, 0, 2), color: AMBER, r: 24, power: 3, life: 1 }); }], [2.7, a => { hint(a, 'dark', 'LIGHTS OUT', 'She still loves a lantern!'); guests(a, 5); }]], tick: (a, t, dt) => follow(a, dt, [[0, 2]], 4) },
};
const SACRED = new Set([MOVES.lure, MOVES.rage, MOVES.dim]);

function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && q[0] !== d.last && H.ready(b, q[0])); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = lerp(.2, .75, b.hp / b.max) + H.rand() * .4; return H.attack(b, q[0], typeof q[2] === 'function' ? q[2]() : q[2]); } return false;
}

export default {
  id: 'lanternwing', name: 'LADY LANTERNWING', title: 'Duchess of the Hollow', model: FILE, files: ['b_lanternwing_things'], hp: 8000, r: 1.5, h: 4.6, yaw: 0, speed: 4.6, accel: 4, colors: SCALES, music: 'tangle_boss2', camera: .38, sfx: { hurt: 'hit_mid' }, phases: [.66, .33], moves: MOVES,
  moods: { ll_dark: { sun: [.45, .62, -.55], sunCol: '#7f95ff', sunPow: .42, top: '#02040c', mid: '#06152b', low: '#0c2c45', ground: '#0a1c2e', fog: '#06182c', fogNear: 22, fogFar: 130, amb: .42, rim: '#8fc8ff', rimPow: .8, exposure: 1.05 } },
  on: {
    tap(b, m, a) { const q = b.data.lamps?.[m.i]; if (!q) return; const l = Math.hypot(m.x, m.z) || 1; push(q, m.x / l, m.z / l, 1.6 + m.n * .7); a.sfx('ll_tap', { at: q.at, pitch: 1 + .14 * q.hits }); a.fx.shards({ at: lampAt(q, A), n: 4 + 3 * q.hits, color: q.state === 'off' ? AMBER : '#8fa0c8', speed: 5, size: .1, life: .5 }); if (q.state !== 'off') return; q.flash = .3 + .2 * q.hits; q.last = a.run.clock; q.hits += m.n; if (a.host && q.hits >= NEED) a.send('lit', { i: q.i }); },
    lit(b, m, a) { const q = b.data.lamps[m.i]; if (q.state !== 'off') return; burn(a, q); b.data.known = true; if (a.host) b.data.wish.push(q.i); },
    flick(b, m, a) { const q = b.data.lamps[m.i]; if (q.state !== 'off') return; q.flash = 1; a.sfx('ll_spark', { at: q.at }); b.data.peek = { q, t: 0 }; hint(a, 'lamp', 'SHE LOVES LIGHT', 'Hit a lantern until it burns!'); },
    fall(b, m, a) { const once = new Set(); for (const [x, z] of m.p) { const at = spot(a, x, z); a.warn({ circle: 2.7 }, .95, { at }); a.run.after(.95, () => { if (a.run.boss === b && !b.dead) beam(a, at, once); }); } },
    land(b, m, a) { if (b.move?.def !== MOVES.moon) return; const at = b.move.c.to = spot(a, m.x, m.z); a.warn({ circle: 3.6 }, 1, { at }); a.sfx('ll_draw', { pitch: 1.2 }); },
  },

  think(b, dt, H) {
    const d = b.data, t = H.target(b); if (!t || !d.lamps) return; d.born = d.born ?? b.run.clock; if (d.next) { const n = d.next; d.next = null; H.attack(b, n[0], n[1]); return; }
    const g = H.dist(b), n = b.phase, m = H.beans().length;
    if ((d.glance -= dt) < 0 && d.lamps.every(q => q.state !== 'on')) { d.glance = d.known ? 21 : 10; const q = d.lamps.filter(q => q.state === 'off').sort((p, q) => Math.hypot(p.at.x - t.pos.x, p.at.z - t.pos.z) - Math.hypot(q.at.x - t.pos.x, q.at.z - t.pos.z))[0]; if (q) { d.wait = Math.max(d.wait ?? 0, .95); b.actx.send('flick', { i: q.i }); } }
    if ((d.wait = (d.wait ?? 1) - dt) > 0) { H.chase(b, { stop: 3.4, turn: 3.2 }); return; }
    if (!choose(b, H, [['whirl', g < 4.2 ? 2 : 0], ['gust', g < 9 ? 1.6 : .3], ['swoop', g > 2.6 ? 2 : .7, { n: 1 + n }], ['fans', 1.7, () => ({ y: r2(Math.atan2(t.pos.x - b.pos.x, t.pos.z - b.pos.z)) })], ['lamps', 1.6, () => ({ p: around(b, H, 5 + n * 2 + Math.min(2, m - 1), 3.4, 9) })], ['moon', b.run.clock - d.born > 7 ? 1.5 : 0], ['cloak', n ? 1.9 : 0]])) H.chase(b, { stop: 3.4, turn: 3.2 });
  },
  onPhase(b, n, a) { if (a.host) b.data.next = [n === 1 ? 'rage' : 'dim']; },
  tick(b, dt, a) {
    const d = b.data, T = a.run.clock, M = b.move?.def; if (!d.lamps) setup(b, a); lampTick(b, dt, a); flyTick(b, dt, a); surges(b, dt, a); seeThrough(b, !!b.film);
    const low = b.stunT > 0 || M === MOVES.lure && b.move.t > 1.9 && b.move.t < 7.05; b.lift = low ? 0 : HOVER; const dizzy = !b.dead && (b.stunT > 0 || M === MOVES.lure && b.move.t > 2.4 && b.move.t < 6.8);
    d.stars.forEach((o, i) => { o.visible = dizzy; if (!dizzy) return; const w = T * 3.4 + i * TAU / 3, p = ride(b, 'head', A.set(0, 5.1, 0), A); o.position.set(p.x + Math.sin(w) * 1.15, p.y + .5 + .15 * Math.sin(T * 6 + i * 2), p.z + Math.cos(w) * 1.15); o.rotation.y = w + Math.PI / 2; o.scale.set(.62 * (.35 + .65 * Math.abs(Math.sin(T * 13 + i))), .62, .62); });
    const P = d.peek; if (P) { P.t += dt; const k = smooth(clamp(P.t / .16)) * smooth(clamp((1.15 - P.t) / .16)); if (P.t > 1.15 || b.dead || M && P.t > .25) d.peek = null; else if (!(b.stunT > 0)) { look(b, clamp(angle(Math.atan2(P.q.at.x - b.pos.x, P.q.at.z - b.pos.z) - b.yaw), -1.3, 1.3) * k); starry(b, k, T); } if (P.t < dt * 1.5) a.sfx('ll_ooh', { vol: .55, pitch: 1.12 }); }
    if (a.host && !b.dead && b.st !== 'spawn' && !(b.stunT > 0)) { if (d.wish.length && !SACRED.has(M)) { const i = d.wish.shift(); d.then = null; if (d.lamps[i].state === 'on') hostOf(a).attack(b, 'lure', { i }); } else if (d.then) { const n = d.then; d.then = null; hostOf(a).attack(b, n[0], n[1]); } }
    if ((d.glowT -= dt) < 0 && (b.phase > 1 && !b.dead || b.st === 'spawn' && b.film?.t < 2)) { d.glowT = .34; a.fx.light({ at: B.set(b.pos.x, a.ground(b.pos.x, b.pos.z) + (b.film ? .8 : low ? 6 : 2.4), b.pos.z), color: '#ffa0b4', r: 18, power: 1.5, life: .95 }); }
  },
  gone(b, a) { seeThrough(b, false); for (const q of b.data.lamps || []) { q.block.free(); const i = b.targets.indexOf(q.target); if (i >= 0) b.targets.splice(i, 1); if (b.dead) a.run.after(45, () => q.g.removeFromParent()); else q.g.removeFromParent(); } },

  intro: { clip: 'intro', dur: 5.4, cam: [[0, { at: [3.4, .9, 9.4], look: [0, 6.6, 0], fov: 50 }], [1.5, { at: [1.4, 1.5, 9.8], look: [0, 4.6, 0], fov: 48 }], [2.05, { at: [.5, 2.0, 10.4], look: [0, 4.6, 0], fov: 50 }], [2.58, { at: [0, 2.3, 11.4], look: [0, 4.6, 0], fov: 52 }], [2.6, { at: [.6, 6.2, 4.9], look: [0, 5.7, 0], fov: 38 }, 'cut'], [3.66, { at: [.25, 6.15, 4.3], look: [0, 5.65, 0], fov: 38 }], [3.68, { at: [11.6, 2.6, 16.6], look: [8.1, 3.1, 7.2], fov: 46 }, 'cut'], [4.7, { at: [11.2, 2.7, 16.0], look: [7.7, 3.1, 6.6], fov: 44 }], [4.72, { at: [-.7, 6.0, 5.4], look: [0, 5.5, 0], fov: 38 }, 'cut'], [5.4, { at: [-.5, 6.0, 5.8], look: [0, 5.4, 0], fov: 40 }]],
    at: [[0, a => a.run.world.mood('ll_dark')], [.04, a => a.sfx('ll_waltz')], [2.06, a => { a.sfx('ll_glow'); a.run.world.mood(a.run.region, .7); a.shake(.4, .4); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 9, color: AMBER, life: .6, kind: 'glow' }); a.fx.shards({ at: a.pt(0, 0, 3), n: 22, colors: SCALES, speed: 9, up: 3, size: .13, life: 1.2, grav: 2 }); }], [3.14, a => a.sfx('ll_fan')], [3.42, a => a.sfx('ll_wink')], [3.72, a => { const q = a.f.data.lamps?.[0]; if (q) { q.flash = .9; a.sfx('ll_spark', { at: q.at }); } }], [3.9, a => a.sfx('ll_ooh')], [4.64, a => { const q = a.f.data.lamps?.[0]; if (q) { q.flash = 0; show(q, 'off'); a.sfx('ll_puff', { at: q.at }); a.fx.puff({ at: lampAt(q), n: 5, color: '#8fa0c8', size: .26, up: 1.4, spread: .3, life: .9 }); } }], [4.98, a => a.sfx('ll_ahem')]],
    tick(a, t, dt) { if ((a.dT = (a.dT || 0) - dt) < 0 && t < 2.1) { a.dT = .09; a.fx.puff({ at: a.pt((Math.random() - .5) * 2, (Math.random() - .5) * 2, 1 + Math.max(0, 1.6 - t) * 1.6), n: 1, color: SCALES[Math.random() * 4 | 0], size: .11, up: -.5, spread: 1.2, life: 1.3 }); } } },
  // a last curtsy; she wraps herself up in her wings, and out of the bud fly a hundred lights and one small moth
  outro: { clip: 'die', dur: 5, cam: [[0, { at: [3.0, 2.2, 10.5], look: [0, 4.0, 0], fov: 48 }], [1.4, { at: [1.2, 1.9, 10.4], look: [0, 3.7, 0], fov: 48 }], [2.6, { at: [.2, 1.8, 10.2], look: [0, 4.3, 0], fov: 48 }], [3.1, { at: [.1, 1.8, 10.2], look: [0, 4.5, 0], fov: 50 }], [3.9, { at: [.3, 1.9, 8.2], look: [.3, 4.0, 0], fov: 50 }], [5, { at: [.5, 2.6, 7.4], look: [.5, 4.6, 0], fov: 50 }]],
    at: [[0, a => { a.sfx('ll_gasp'); a.f.data.peek = null; for (const s of a.run.shots?.list || []) if (s.f === a.f) s.dead = true; }], [.5, a => a.sfx('ll_sigh')], ...[0, 1, 2, 3].map(i => [.9 + .24 * i, a => { const q = a.f.data.lamps[i]; if (q.state !== 'on') burn(a, q); }]), [1.3, a => a.sfx('ll_waltz', { vol: .7 })], [2.3, a => a.sfx('ll_draw', { pitch: .8 })],
      [3.08, a => {
        const c = a.pt(0, 0, 2.6), run = a.run, T0 = run.clock, L = []; a.sfx('ll_farewell'); a.shake(.4, .4); run.world.mood(run.region, 1.6); a.fx.light({ at: c, color: AMBER, r: 26, power: 3.4, life: 1.2 }); a.fx.ring({ at: a.pt(0, 0, -HOVER), r: 8, color: HOT, life: .7, kind: 'glow' }); a.fx.shards({ at: c, n: 34, colors: SCALES, speed: 9, up: 4, size: .14, life: 1.6, grav: 1.5 });
        for (let i = 0; i < 22; i++) { const o = thing(a, 'skylamp'), w = i * 2.4, r = i ? 1.5 + 4.2 * Math.sqrt(i / 22) : 0; run.scene.add(o); L.push({ o, x: Math.sin(w) * r, z: Math.cos(w) * r, v: i ? .75 + .75 * a.rand() : .42, p: a.rand() * TAU, s: i ? .8 + .7 * a.rand() : 1.35, y: i ? (a.rand() - .5) * 2.4 : -1.1 }); }
        a.near = L[0]; const f = a.pt(4.1, .75).sub(a.pt()); L[0].x = f.x; L[0].z = f.z;
        const step = () => { const u = run.clock - T0, k = 1 - Math.exp(-2.6 * u), out = clamp((15 - u) / 2); for (const q of L) { q.o.position.set(c.x + q.x * k + Math.sin(u * .9 + q.p) * .25, c.y + q.y * k + q.v * u * (1 + .05 * u), c.z + q.z * k + Math.cos(u * .7 + q.p) * .25); q.o.rotation.y = u * .4 + q.p; q.o.rotation.z = .1 * Math.sin(u * 1.3 + q.p); q.o.scale.setScalar(Math.max(.01, q.s * easeOut(clamp(u / .35)) * out)); } if (out > 0) run.after(.001, step); else for (const q of L) q.o.removeFromParent(); }; step();
        const m = a.moth = a.add(thing(a, 'tinymoth')); m.scale.setScalar(.01); a.c = c; }], [4.42, a => a.sfx('ll_wink')]],
    tick(a, t) {
      inStep(a, t); const m = a.moth; if (!m) return; const u = clamp((t - 3.12) / 1.3), w = 1.4 + u * 7.2, r = 1.9 * Math.sin(u * Math.PI * .92 + .2), n = a.near.o.position, y = n.y + .52 * a.near.s, sit = t > 4.42;
      A.set(n.x + Math.sin(w) * r, y + r * .45 + (1 - u) * .8, n.z + Math.cos(w) * r); m.position.lerpVectors(a.c, A, smooth(clamp(u * 1.6))); if (sit) m.position.set(n.x, y + .1, n.z); m.rotation.set(sit ? -.5 : 0, sit ? a.f.yaw : w + 1.6, 0); const flap = sit ? .75 + .25 * Math.sin(t * 5) : .3 + .7 * Math.abs(Math.sin(t * 22)); m.scale.set(1.05 * flap, 1.05, 1.05);
    } },

  sounds: {
    ll_flap: [.5, S => { S.whoosh(0, .3, 260, 900, 300, .9, .8); S.noise({ dur: .12, f: 420, to: 180, q: .8, vol: .5, a: .02 }); }],
    ll_draw: [.5, S => { S.whoosh(0, .7, 300, 700, 1900, .7, 1.2); S.tone({ dur: .7, f: 330, to: 660, wave: 'tri', vol: .28, a: .3, vib: .02, rate: 7 }); }],
    ll_dive: [.95, S => { S.whoosh(0, .55, 500, 3400, 500, 1, .9); S.tone({ dur: .4, f: 1300, to: 420, wave: 'tri', vol: .35, a: .01 }); for (let k = 0; k < 9; k++) S.noise({ t: .03 + k * .035, dur: .025, f: 1500 + k * 130, q: 1.2, vol: .4 }); }],
    ll_gust: [1, S => { S.noise({ dur: .75, f: 520, to: 1500, q: .6, vol: 1, a: .03, hold: .25 }); rumble(S, 0, .7, 240, .7); S.thump({ f: 150, to: 60, dur: .22, vol: .8 }); S.grains({ t: .08, dur: .6, n: 14, lo: 2400, hi: 6200, kind: 'glass', vol: .22 }); }, { heavy: true }],
    ll_fan: [.6, S => { for (let k = 0; k < 7; k++) { S.knock(k * .014, 900 + k * 90, .55); S.noise({ t: k * .014, dur: .014, f: 2600 + k * 160, q: 1.4, vol: .6 }); } S.noise({ t: .1, dur: .07, f: 1700, to: 900, q: .8, vol: .5 }); }],
    ll_ray: [.8, S => { S.tone({ dur: .34, f: 1960, to: 620, wave: 'tri', vol: .5, a: .004 }); S.whoosh(0, .3, 1500, 4600, 1800, .8, 1); for (const [t, f] of [[0, 1568], [.03, 2093], [.06, 2637]]) S.bell(t, f, .3, .35); }],
    ll_giggle: [.36, S => { for (const [t, f] of [[0, 620], [.11, 700], [.22, 660], [.33, 780]]) S.voice({ t, dur: .1, path: [[0, f], [.4, f * 1.12], [1, f * .85]], form: [[760, 6, 1], [1750, 8, .5]], rough: .05, rate: 20, breath: .25, vol: 1, a: .012, hold: .3 }); }],
    ll_toss: [.6, S => { for (let k = 0; k < 6; k++) S.pluck({ t: k * .035, f: [784, 988, 1175, 1318, 1568, 1976][k], dur: .4, vol: .5, bright: .7 }); S.whoosh(0, .4, 500, 1800, 700, .6, .9); }],
    ll_pop: [1, S => { boom(S, 0, 190, .4, .9); for (let k = 0; k < 6; k++) { S.noise({ t: k * .022, dur: .12, f: 1500 - k * 120, to: 500, q: .8, vol: .5 }); S.bell(.03 + k * .03, 1047 * (1 + k * .19), .22, .4); } }, { heavy: true }],
    ll_moon: [.6, S => { [659, 988, 988, 740, 1109, 1109, 784, 1175, 1175, 988, 1480, 1976].forEach((f, k) => { S.bell(k * .235, f, k % 3 ? .3 : .55, .7); if (k % 3 === 0) S.tone({ t: k * .235, dur: .6, f: f / 2, wave: 'tri', vol: .3, a: .02 }); }); }, { tonal: true }],
    ll_beam: [.7, S => { S.tone({ dur: .22, f: 2600, to: 780, wave: 'tri', vol: .4, a: .004 }); S.thump({ t: .03, f: 170, to: 70, dur: .16, vol: .8 }); S.grains({ dur: .3, n: 8, lo: 2200, hi: 5400, kind: 'glass', vol: .4 }); S.noise({ dur: .18, f: 2400, to: 700, q: .8, vol: .5 }); }],
    ll_land: [1, S => { boom(S, 0, 150, .5); S.bell(.02, 523, .5, 1); S.bell(.02, 784, .4, 1); S.noise({ t: .04, dur: .6, f: 900, to: 2600, q: .8, vol: .5, a: .05 }); }, { heavy: true }],
    ll_swarm: [.6, S => { for (let k = 0; k < 4; k++) S.tone({ t: k * .06, dur: .85, f: 340 + k * 70, to: 520 + k * 90, wave: 'saw', vib: .06, rate: 26 + k * 5, lp: 1700, vol: .3, a: .25, hold: .3 }); S.grains({ t: .2, dur: .7, n: 10, lo: 1800, hi: 4200, kind: 'glass', vol: .25 }); }],
    ll_fly: [.6, S => { S.tone({ dur: .26, f: 520, to: 1500, wave: 'saw', vib: .1, rate: 40, lp: 3200, vol: .45, a: .004 }); S.whoosh(0, .22, 900, 3000, 1400, .6, 1); S.bell(.01, 1760, .3, .25); }],
    ll_whirl: [.95, S => { for (let k = 0; k < 3; k++) S.whoosh(k * .15, .24, 380, 1900 - k * 200, 420, 1, .9); rumble(S, 0, .5, 220, .5); }, { heavy: true }],
    ll_ooh: [.75, S => { S.voice({ dur: .75, path: [[0, 430], [.25, 700], [.7, 640], [1, 520]], form: [[430, 7, 1], [860, 8, .5], [2300, 9, .1]], rough: .03, rate: 6, breath: .18, vol: 1, a: .06, hold: .5 }); S.bell(.05, 1319, .22, .8); S.bell(.16, 1976, .2, .8); }],
    ll_gasp: [.45, S => { S.noise({ dur: .2, f: 1300, to: 3000, q: 1.6, vol: .8, a: .07 }); S.voice({ t: .1, dur: .2, path: [[0, 620], [1, 860]], form: [[820, 6, 1], [1500, 8, .5]], rough: .05, rate: 20, breath: .5, vol: .9, a: .02, hold: .4 }); }],
    ll_hmph: [.45, S => { S.voice({ dur: .26, path: [[0, 430], [.25, 520], [1, 300]], form: [[340, 6, 1], [1100, 9, .3]], rough: .12, rate: 24, breath: .3, vol: 1, a: .015, hold: .3 }); S.noise({ t: .22, dur: .16, f: 1500, to: 700, q: 1.4, vol: .4, a: .03 }); }],
    ll_ahem: [.5, S => { for (const [t, d, f] of [[0, .1, 470], [.16, .16, 420]]) S.voice({ t, dur: d, path: [[0, f], [.4, f * 1.1], [1, f * .8]], form: [[640, 5, 1], [1250, 7, .4]], rough: .35, rate: 30, breath: .3, vol: 1, a: .008, hold: .3 }); }],
    ll_sigh: [.42, S => { S.voice({ dur: .95, path: [[0, 700], [.2, 760], [1, 380]], form: [[620, 6, 1], [1150, 8, .5]], rough: .03, rate: 6, breath: .45, vol: 1, a: .06, hold: .35 }); }],
    ll_cry: [.62, S => { S.voice({ dur: .8, path: [[0, 520], [.12, 940], [.6, 860], [1, 560]], form: [[850, 5, 1], [1600, 7, .7], [2900, 9, .3]], rough: .22, rate: 32, breath: .15, vol: 1, a: .012, hold: .5 }); S.noise({ dur: .5, f: 2400, to: 900, q: .9, vol: .35 }); }, { heavy: true }],
    ll_bonk: [1, S => { boom(S, 0, 230, .3, 1); S.knock(0, 300, 1); S.knock(.012, 520, 1); S.bell(.01, 392, .8, .8); S.tone({ t: .04, dur: .55, f: 420, to: 170, vib: .3, rate: 17, vol: .9 }); S.noise({ dur: .09, f: 2000, to: 700, q: .7, vol: .8 }); S.grains({ t: .05, dur: .6, n: 14, lo: 1500, hi: 5200, kind: 'glass', vol: .5 }); }, { heavy: true }],
    ll_thud: [.8, S => { S.thump({ f: 130, to: 50, dur: .25, vol: 1 }); S.noise({ dur: .22, f: 700, to: 260, q: .7, vol: .7 }); for (let k = 0; k < 4; k++) S.noise({ t: .08 + k * .05, dur: .03, f: 1400 - k * 150, q: 1.2, vol: .3 }); }],
    ll_dizzy: [.4, S => { for (let k = 0; k < 5; k++) S.tone({ t: k * .2, dur: .17, f: k % 2 ? 1245 : 1568, to: k % 2 ? 1480 : 1319, vib: .04, rate: 22, vol: .6, a: .02 }); }, { tonal: true }],
    ll_tap: [.9, S => { S.bell(0, 1175, 1, .3); S.ring(0, 1150, .9, .22); S.knock(0, 520, 1); S.thump({ f: 260, to: 140, dur: .07, vol: .8 }); S.noise({ t: .01, dur: .09, f: 4200, to: 2400, q: 1.6, vol: .5 }); }],
    ll_spark: [.5, S => { for (const t of [0, .09, .2, .26, .46, .52, .58, .8]) { S.click(t, .7, 3600); S.noise({ t, dur: .03, f: S.rand(3000, 5600), q: 1.6, vol: .5 }); } S.tone({ dur: .9, f: 392, to: 440, wave: 'tri', vol: .18, a: .1, vib: .02, rate: 9 }); }],
    ll_fire: [.9, S => { S.noise({ dur: .5, f: 420, to: 1500, q: .7, vol: .9, a: .04 }); S.thump({ f: 140, to: 70, dur: .2, vol: .6 }); for (const [t, f] of [[.05, 523], [.1, 659], [.15, 784], [.2, 1047]]) S.bell(t, f, .4, .9); }],
    ll_puff: [.5, S => { S.noise({ dur: .3, f: 1200, to: 320, q: .8, vol: 1, a: .01 }); S.tone({ dur: .2, f: 420, to: 180, vol: .3 }); }],
    ll_out: [.9, S => { S.noise({ dur: .8, f: 2200, to: 240, q: .7, vol: 1, a: .03, hold: .2 }); S.tone({ dur: 1, f: 392, to: 98, wave: 'tri', vol: .5, a: .02 }); S.thump({ t: .1, f: 90, to: 40, dur: .5, vol: .7 }); }, { heavy: true }],
    ll_glow: [.9, S => { for (const [t, f] of [[0, 392], [.05, 494], [.1, 587], [.15, 784], [.2, 988], [.25, 1175]]) S.bell(t, f, .4, 1.1); S.noise({ dur: .6, f: 700, to: 3000, q: .7, vol: .6, a: .05 }); S.thump({ f: 120, to: 55, dur: .3, vol: .7 }); }],
    ll_back: [.45, S => { S.bell(0, 1175, .6, .5); S.bell(.08, 1568, .5, .6); }, { tonal: true }],
    ll_wink: [.45, S => { S.bell(0, 2093, .6, .6); S.bell(.06, 2637, .45, .7); }, { tonal: true }],
    ll_waltz: [.6, S => { [523, 659, 659, 587, 698, 698, 659, 784, 988, 1047].forEach((f, k) => { S.pluck({ t: k * .2, f, dur: .5, vol: k % 3 ? .4 : .7, bright: .75 }); S.bell(k * .2, f * 2, .16, .5); }); }, { tonal: true }],
    ll_farewell: [.9, S => { [523, 659, 784, 988, 1175, 1319, 1568, 1976].forEach((f, k) => { S.bell(k * .09, f, .4, 1.4); S.pluck({ t: k * .09, f: f / 2, dur: .9, vol: .4, bright: .6 }); }); S.whoosh(0, 1, 400, 2600, 900, .5, .8); }, { tonal: true }],
  },
};
