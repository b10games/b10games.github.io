// The hammer "Thumper" and its six children. Moves are time lines (SPEC 4); models: blender/weapon_hammer.py, swings: blender/anim_hammer.py.
//   base  side, side, slam (hold it)          a  slams push pillars out of the ground, swings bowl them away      b  fast, hits jump on as lightning
//   a1  every slam has two aftershocks        a2 slams open vents that spit lava        b1 a storm cloud strikes what you hit        b2 a magnet: pulls together or throws apart
import * as THREE from 'three';

const V3 = THREE.Vector3, PI = Math.PI, DUST = '#ead9b4', EARTH = ['#8a6a50', '#c9a877', '#5c4636'], ROCKS = ['#8a7f96', '#5a5068', '#f0d3a0'], MAGMA = ['#3a3048', '#ff7a22', '#ffc23d'], AMBER = '#ff9a1f', FULL = .9;
const lim = u => u < 0 ? 0 : u > 1 ? 1 : u, ease = u => 1 - (1 - lim(u)) ** 3, over = u => 1 + 2.7 * (lim(u) - 1) ** 3 + 1.7 * (lim(u) - 1) ** 2, tmp = new V3();
const mid = (f, k = .55) => new V3(f.pos.x, f.pos.y + f.h * k, f.pos.z);
/** the point m metres from p in the direction yaw */
const from = (p, yaw, m, side = 0) => new V3(p.x + Math.sin(yaw) * m + Math.cos(yaw) * side, p.y, p.z + Math.cos(yaw) * m - Math.sin(yaw) * side);
const onGround = (c, p, up = .03) => { const y = c.ground(p.x, p.z), h = c.me.y0 ?? c.me.pos.y; p.y = (Math.abs(y - h) > 1.6 ? h : y) + up; return p; };
const ZONE = { stop: 0, tag: 'zone' }, TICK = { stop: 0, tag: 'zone', soft: true, kb: 0 };

// ------------------------------------------------------------------ what all of them need
/** the smear of a wide swing: from, to in degrees, + = left */
function swing(c, a, b, o = {}) { const C = c.form.colors; c.fx.slash({ at: c.pt(.1, 0, o.up ?? .74), yaw: c.me.yaw, r: 2.6, w: 1.45, from: a, to: b, pitch: 15, tilt: a > b ? 7 : -7, color: C[0], core: C[2], life: .24, sweep: .06, kind: 'steel', ...o }); c.sfx(o.sound || 'swing_l', { pitch: .86 + c.rand() * .16, vol: .8 }); }
/** the smear of a blow from above */
const chop = (c, o = {}) => swing(c, 112, -24, { at: c.pt(.25, 0, 1.0), tilt: 90, pitch: 0, r: 2.45, w: 1.15, ...o });
/** what a heavy blow does to the ground */
function thud(c, at, r, o = {}) {
  onGround(c, at); const F = c.fx; F.crack({ at, yaw: c.me.yaw, r: r * .95, color: o.dark || '#5c4636', glow: o.glow, life: o.life || 1.7 }); F.ring({ at, r: r * 1.3, h: .55, color: o.dust || DUST, life: .38, kind: 'dust' });
  F.shards({ at, n: 5 + r * 3 | 0, colors: o.bits || EARTH, speed: 3.5 + r, up: 5.5, size: .17, life: .75, r: r * .4 }); if (o.glow) F.light({ at, color: o.glow, power: 1, r: 4 + r * 2, life: .25 }); c.sfx(r > 3 ? 'quake_l' : 'quake_s', { at, pitch: 1.1 - r * .06, vol: .85 }); return at;
}
const strong = c => Math.min(1, c.held / FULL);
/** the longer the button is held, the harder it comes down; when it is full it falls by itself */
const CHARGE = {
  tick(c, t) {
    const h = c.run_.def.hold; if (t < h.from || t > h.to || !c.down || c.held < .06) return; if (!c.glow) { c.glow = c.fx.swirl({ follow: () => c.grip().lerp(c.tip(), .78), r: .7, h: .9, color: c.form.colors[0], core: c.form.colors[2] }); c.sfx('magic_s', { pitch: .6, vol: .4 }); }
    if (c.held >= FULL) { c.run_.t = h.to + .001; c.fx.hit({ at: c.tip(), size: .95, kind: 'light', color: c.form.colors[0] }); c.sfx('glint', { pitch: .8 }); }
  },
  end(c) { c.glow?.stop(); },
};
/** the blow at time T waits until the feet are on the ground, however high the jump was */
const land = T => (c, t, dt) => { if (t >= T || t < T - .06) return; if (c.me.air && (c.fell = (c.fell || 0) + dt) < .8) c.run_.t = T - .06; else c.run_.t = Math.max(t, T - .001); };
const dive = v => c => { if (c.local) { c.me.leap(-v); c.me.slam = true; } };
/** attack in the air: a flip with the hammer on the outside */
const flip = (o, more) => ({ clip: 'hammer_air', dur: .86, cut: .60, walk: .55, air: true, armor: true, tick: land(.36), at: [[.02, c => c.jump(4)], [.18, c => { dive(17)(c); c.trail(true); c.sfx('swing_l', { pitch: .8 }); }], [.36, c => {
  const at = c.pt(1.7); c.hit({ circle: o.r, at }, { x: o.x, kb: 6, up: 6, stop: .09, kind: o.kind || 'blunt', big: true }); thud(c, at, o.r, o); c.shake(.35, .22); more?.(c, at); }], [.46, c => c.trail(false)]] });
/** Leap Slam: jumps to the target and crushes a big circle */
const leap = (o, more) => ({ clip: 'hammer_power', dur: 1.2, cut: .88, cd: o.cd || 5, walk: .1, turn: .6, armor: true, air: true, range: 9, lunge: [[.17, .56, 4.6]], tick: land(.64), at: [
  [.12, c => { c.jump(o.jump || 10.5); c.fx.ring({ at: c.pt(), r: 1.7, color: DUST, life: .35, kind: 'dust' }); c.sfx('jump', { pitch: .7 }); }], [.55, c => { dive(24)(c); c.trail(true, { life: .2 }); c.sfx('swing_l', { pitch: .7 }); }], [.60, c => chop(c, { r: 2.7, w: 1.3 })],
  [.64, c => { const at = c.pt(1.5); c.hit({ circle: o.r, at }, { x: o.x, kb: 9, up: 8, stop: .13, kind: o.kind || 'blunt', big: true, burn: o.burn }); thud(c, at, o.r, { life: 2.4, ...o }); c.shake(.6, .32); c.punch(-2.5); more?.(c, at); }], [.74, c => c.trail(false)]] });

// ------------------------------------------------------------------ EARTH
/** a pillar of rock shoots up. It stays for a while, and whoever swings at it sends it flying */
function pillar(c, at, o = {}) {
  const D = c.data, P = D.pillars = (D.pillars || []).filter(p => !p.gone), s = (.92 + c.rand() * .28) * c.k * (o.size || 1), obj = c.prop(c.rand() < .5 ? 'pillar1' : 'pillar2'); onGround(c, at, 0); if (P.length > 7) P[0].t = 7; obj.scale.setScalar(s); obj.rotation.set((c.rand() - .5) * .34, c.rand() * 6.28, (c.rand() - .5) * .34); obj.position.copy(at).setY(at.y - 2);
  P.push(c.ent({ obj, at, s, update(e, dt, t) { const u = t > 7 ? 1 - (t - 7) / .4 : over(t / .2); obj.position.set(at.x, at.y - 1.6 * s * (1 - u), at.z); if (u <= 0) e.gone = true; return u > 0; } }));
  c.fx.ring({ at, r: 1.5, color: DUST, life: .35, kind: 'dust' }); c.fx.shards({ at, n: 5, colors: ROCKS, speed: 3, up: 6, size: .15, life: .6, r: .5 }); c.sfx('quake_s', { at, pitch: 1.15 + c.rand() * .3, vol: .55 });
  c.hit({ circle: 1.3, at }, { x: o.x ?? .9, up: 8.5, kb: 2, kind: 'blunt', once: o.once, ...ZONE });
}
/** a swing hits the pillars around you: they fly off, bowl everybody over and burst */
function bowl(c, reach = 4.7) {
  const P = (c.data.pillars || []).filter(p => !p.gone && p.t < 7 && Math.hypot(p.at.x - c.me.pos.x, p.at.z - c.me.pos.z) < reach * c.k), n = P.length; if (!n) return; c.sfx('hit_stone', { pitch: .7 }); c.shake(.3, .18);
  P.forEach((p, i) => {
    const goal = c.nearest(from(p.at, c.me.yaw + (i - (n - 1) / 2) * .3, 6 * c.k), 5 * c.k), yaw = goal ? Math.atan2(goal.pos.x - p.at.x, goal.pos.z - p.at.z) : c.me.yaw + (i - (n - 1) / 2) * .3, once = new Set(), a = p.at.clone(), O = p.obj, y0 = O.rotation.y; p.gone = true; p.t = 0; c.fx.hit({ at: from(a, 0, 0).setY(a.y + .8), size: 1.5, kind: 'blunt' });
    p.update = (e, dt, t) => {
      const q = from(a, yaw, 21 * t * c.k), g = onGround(c, q.clone()).y; q.y = g + (.85 + Math.sin(Math.min(1, t / .5) * PI) * .7) * c.k; O.rotation.set(t * 13, yaw, .5, 'YXZ'); O.position.copy(q).sub(tmp.set(0, .65 * p.s, 0).applyEuler(O.rotation)); c.hit({ circle: 1.4, at: q }, { x: 1.4, kb: 13, up: 5, kind: 'blunt', once, ...ZONE });
      if (t < .52) return true; const at = onGround(c, q); c.hit({ circle: 2.1, at }, { x: .8, kb: 7, up: 5, kind: 'blunt', ...ZONE }); c.fx.shards({ at: at.clone().setY(at.y + .6), n: 12, colors: ROCKS, speed: 7, up: 4, size: .24, life: .8 }); c.fx.ring({ at, r: 2.4, color: DUST, life: .35, kind: 'dust' }); c.sfx('shatter_m', { at, pitch: .8, vol: .7 }); return false;
    };
  });
}
/** the ground splits in a line: everybody on it is thrown up, one after the other */
function rift(c, yaw, len, x, o = {}) {
  const at = onGround(c, c.pt(1.6)), once = o.once || new Set(), v = 27; c.fx.crack({ at, yaw, len, w: 1.1, color: '#5c4636', glow: AMBER, life: 1.7 }); c.fx.wave({ at, yaw, len, w: 1.5, h: 1, color: ROCKS[0], core: ROCKS[2], life: len / v, kind: 'rock' });
  c.ent({ life: len / v + .05, update(e, dt, t) { c.hit({ circle: 1.25, at: from(at, yaw, Math.min(len, t * v) * c.k) }, { x, up: 6.5, kb: 3, kind: 'blunt', once, ...ZONE }); } });
}
/** Fault Line: a long crack opens, drags everybody in, and erupts */
const fault = (o = {}) => ({ clip: 'hammer_sig_a', dur: 1.6, cut: 1.2, cd: 11, walk: .12, turn: .6, armor: true, range: 15, at: [[.12, c => c.sfx('swing_l', { pitch: .8 })], [.30, c => { swing(c, 150, -170, { at: c.pt(0, 0, 1.75), r: 1.9, w: .8, life: .22 }); }], [.72, c => { c.trail(true, { life: .22 }); c.sfx('swing_l', { pitch: .65 }); }], [.76, c => chop(c, { r: 2.8, w: 1.4 })], [.90, c => c.trail(false)], [.78, c => {
  const at = onGround(c, c.pt(1.7)), arms = o.arms || [0], len = 17, first = new Set(), last = new Set(); thud(c, at.clone(), 2.8, { glow: o.glow || AMBER, bits: o.bits || ROCKS, life: 3 }); c.shake(.6, .4); c.punch(-2);
  for (const w of arms) {
    const yaw = c.me.yaw + w, L = w ? len * .7 : len; c.fx.crack({ at, yaw, len: L, w: 1.7, color: '#4a3848', glow: o.glow || AMBER, life: 3.4 }); c.fx.wave({ at, yaw, len: L, w: 2.4, h: 1.2, color: ROCKS[1], core: o.core || ROCKS[2], life: L / 34, kind: 'rock' }); c.hit({ line: L, w: 3.2, at, yaw }, { x: o.x0 || 4, once: first, up: 4, stun: .9, kb: 2, stop: .1, kind: 'blunt', big: true });
    let n = 0; c.ent({ life: 3.4, update(e, dt, t) {
      if (t < 1.3 && t > .18 * (n + 1)) { n++; const once = new Set(); for (let m = 2.5; m < L; m += 4.4) c.hit({ circle: 4.4, at: from(at, yaw, m * c.k) }, { ...TICK, x: .3, pull: 3.6, once }); if (n % 2) c.sfx('quake_s', { at, pitch: .7, vol: .4 }); }
      if (t >= 1.35 && !e.up) { e.up = true; c.fx.spikes({ at, yaw, len: L, n: Math.round(L * .75), h: 2.5, color: o.spike || ROCKS[0], glow: o.glow || AMBER, life: .75, speed: 70, w: .62, lean: .25, kind: 'rock' }); if (o.fire) for (let m = 2; m < L; m += 3.6) c.fx.boom({ at: from(at, yaw, m * c.k).setY(at.y + .6), r: 1.9, kind: 'fire', color: MAGMA[1], color2: MAGMA[2], life: .5, delay: m * .012 });
        c.hit({ line: L, w: 4.6, at, yaw }, { x: o.x1 || 9, once: last, up: 10, kb: 3, stop: .08, tag: 'sig', kind: o.fire ? 'fire' : 'blunt', big: true, burn: o.fire ? .8 : 0 }); c.fx.shards({ at: from(at, yaw, L * .5), n: 18, colors: o.bits || ROCKS, speed: 6, up: 9, size: .26, life: 1, r: 4 }); c.sfx('quake_l', { at, vol: 1 }); c.shake(.7, .35); if (o.stay) for (const m of [3.4, 8, 12.6]) if (m < L) pillar(c, from(at, yaw, m * c.k, (c.rand() - .5) * 1.6), { x: 0 }); }
      if (o.fire && t > 1.4 + .4 * (e.f || 0)) { e.f = (e.f || 0) + 1; c.hit({ line: L, w: 3, at, yaw }, { ...TICK, x: .5, burn: .35, kind: 'fire' }); for (let i = 0; i < 3; i++) c.fx.puff({ at: from(at, yaw, c.rand() * L * c.k), n: 2, color: MAGMA[1], size: .5, life: .5, up: 1.6, spread: .4 }); }
    } });
  } }]] });
/** the slam goes on in the ground: rings that come later and reach further */
function shocks(c, at, x, n = 2) {
  for (let i = 0; i < n; i++) c.after(.27 + i * .28, () => { const r = 2.5 + i * 2.7; c.fx.ring({ at, r: r + 2.4, w: 1.1, h: .8 - i * .12, color: ROCKS[1], core: '#ffc56a', life: .27, kind: 'rock' }); c.fx.shards({ at, n: 9, colors: ROCKS, speed: 1.5, up: 7, size: .2, life: .7, r: r + 1.2, spread: .3 }); c.hit({ ring: r, w: 2.7, at }, { x: x * (.6 - i * .12), up: 7.5, kb: 2, kind: 'blunt', ...ZONE }); c.shake(.26 - i * .05, .2); c.sfx('quake_l', { at, pitch: 1.15 - i * .15, vol: .6 }); });
}
const smash = (c, ahead, r, x, o = {}) => { const at = c.pt(ahead); c.hit({ circle: r, at }, { x, kb: 6, up: 7, stop: .11, kind: 'blunt', big: true, ...o }); thud(c, at, r, { glow: AMBER, bits: ROCKS, life: 2.2 }); return at; };

// ------------------------------------------------------------------ FIRE
/** a lump of lava flies to a place in a high arc, bursts there and leaves a pool */
function lob(c, a, to, o = {}) {
  const obj = c.prop('lavarock'), s = (o.size || .42) * c.k, d = Math.hypot(to.x - a.x, to.z - a.z), T = (o.T || .42) + d * .03, g = 24; a = a.clone(); onGround(c, to); obj.scale.setScalar(s); obj.position.copy(a); const vy = (to.y - a.y) / T + g * T / 2; let smoke = 0;
  c.ent({ obj, update(e, dt, t) {
    if (t < T) { const u = t / T; obj.position.set(a.x + (to.x - a.x) * u, a.y + vy * t - g * t * t / 2, a.z + (to.z - a.z) * u); obj.rotation.x += 9 * dt; obj.rotation.z += 6 * dt; if ((smoke -= dt) < 0) { smoke = .06; c.fx.puff({ at: obj.position, n: 1, color: MAGMA[1], size: .3 * (o.size || .42) / .42, life: .28, up: .4, spread: .1 }); } return true; }
    const r = o.r || 1.5; c.fx.boom({ at: from(to, 0, 0).setY(to.y + .3), r: r * (o.show || 1), kind: 'fire', color: MAGMA[1], color2: MAGMA[2], life: .38 }); c.fx.shards({ at: to, n: 4, colors: MAGMA, speed: 4, up: 4, size: .15, life: .6 }); c.hit({ circle: r, at: to }, { x: o.x ?? .5, burn: .35, up: 3.5, kb: 3, kind: 'fire', ...ZONE }); c.sfx('fire_burst', { at: to, pitch: 1.1 + c.rand() * .3, vol: .45 }); if (o.pool !== 0) pool(c, to, r * .85); return false;
  } });
}
/** burns everybody who stands in it */
function pool(c, at, r, life = 2.4) {
  const D = c.data, L = D.pools = (D.pools || []).filter(e => !e.out); if (L.length > 8) L[0].t = 99; c.fx.decal({ at, r, yaw: c.rand() * 6.28, kind: 'puddle', color: '#ff5a14', color2: '#ffd04a', life }); let n = 0;
  const e = c.ent({ life, update(e, dt, t) { if (t > .3 * (n + 1)) { n++; c.hit({ circle: r, at }, { ...TICK, x: .12, burn: .22, kind: 'fire' }); if (n % 2) c.fx.puff({ at, n: 1, color: MAGMA[2], size: .22, life: .5, up: 1.4, spread: r * .6 }); } }, end: e => { e.out = true; } }); L.push(e);
}
/** a hole that spits lava at the nearest enemies */
function vent(c, at, o = {}) {
  onGround(c, at, 0); const D = c.data, L = D.vents = (D.vents || []).filter(e => !e.out); if (L.length > 2) L[0].t = Math.max(L[0].t, 5.2); const obj = c.prop('vent'), s = c.k * (o.size || 1), top = at.clone().setY(at.y + .6 * s); obj.position.copy(at); obj.rotation.y = c.rand() * 6.28; let next = .3;
  L.push(c.ent({ obj, life: 5.7, update(e, dt, t) {
    const u = t > 5.2 ? 1 - (t - 5.2) / .5 : over(t / .22), hop = Math.max(0, next - .38) * 1.6; obj.scale.set(s * (.6 + .4 * u - hop * .3), s * Math.max(.01, u + hop), s * (.6 + .4 * u - hop * .3)); if (t > 5) return; if ((next -= dt) > 0) return; next = .5;
    const near = c.foes(at, 9 * c.k), f = near.length ? near[c.rand() * near.length | 0] : null, w = c.rand() * 6.28; lob(c, top, f ? f.pos.clone() : from(at, w, (2 + c.rand() * 3) * c.k), { x: .75, r: 1.6 }); c.fx.puff({ at: top, n: 3, color: MAGMA[2], size: .34, life: .35, up: 2.4, spread: .2 }); c.sfx('lava', { at, pitch: .9 + c.rand() * .3, vol: .4 });
  }, end: e => { e.out = true; } })); c.fx.boom({ at: top, r: 1.7, kind: 'fire', color: MAGMA[1], color2: MAGMA[2], life: .4 }); c.sfx('lava', { at, vol: .8 });
}
/** the crater looks back at the player and glows and smokes */
const crater = c => { const h = c.me.model.edge?.R; return h?.obj ? h.obj.localToWorld(new V3(0, 1.24, -.72)) : null; };
const embers = (c, n, m0, m1, wide, o) => { const y = c.me.yaw, up = c.pt(1.2, 0, 1.2); for (let i = 0; i < n; i++) lob(c, up, from(c.me.pos, y + (n > 1 ? i / (n - 1) - .5 : 0) * wide + (c.rand() - .5) * .16, (m0 + c.rand() * (m1 - m0)) * c.k), o); };

// ------------------------------------------------------------------ STORM
/** the spark jumps on from what was hit to the next ones */
function chain(c, list, n = 2, x = .45, r = 5.5) {
  let f = list[0] || (c.local ? null : c.nearest(c.pt(1.5), 2.2)); if (!f) return; const C = c.form.colors, skip = new Set(list), out = []; skip.add(f);
  for (let i = 0; i < n; i++) { const g = c.nearest(f.pos, r * c.k, skip); if (!g) break; c.fx.bolt({ from: mid(f), to: mid(g), color: C[0], core: '#ffffff', w: .12, life: .17 + i * .05, forks: 2 }); skip.add(g); out.push(g); f = g; } if (!out.length) return; c.sfx('bolt_s', { at: f.pos, pitch: 1 + c.rand() * .3, vol: .5 }); c.hit({ list: out }, { x, shock: .34, kb: 1.5, kind: 'bolt', ...ZONE });
}
/** lightning out of the sky */
function zeus(c, at, r, x, o = {}) { const C = c.form.colors; onGround(c, at); c.fx.strike({ at, color: C[0], core: '#ffffff', r: r * 1.05, h: o.h || 11 }); c.hit({ circle: r, at }, { x, shock: o.shock ?? .5, kb: 3, up: 4, kind: 'bolt', ...ZONE, ...o.hit }); c.sfx(o.big ? 'thunder' : 'bolt_l', { at, pitch: .95 + c.rand() * .25, vol: o.vol ?? .5 }); }
/** the hammer flies along a path and comes back: path(u) = metres ahead, metres to the left, u = 0..1 */
function fling(c, t0, t1, path, o) {
  const obj = c.prop(c.form.model), C = c.form.colors, yaw = c.me.yaw, a = c.pt(.7, 0, 1.05), hits = [new Set(), new Set()], met = c.met = new Set(), at = a.clone(); obj.rotation.order = 'YXZ'; c.setLook('none'); let zap = 0;
  const tr = c.fx.trail({ base: () => obj.localToWorld(new V3(0, .55, 0)), tip: () => obj.localToWorld(new V3(0, 1.45, 0)), color: C[0], core: '#ffffff', life: .16 }), stop = c.fx.orb({ follow: () => at, r: .75, color: C[0], core: C[2] });
  c.ent({ obj, update(e, dt) {
    const u = lim((c.run_.t - t0) / (t1 - t0)); if (c.run_.over || u >= 1) return false; const [m, s] = path(u); at.copy(a).lerp(c.pt(.1, -.5, 1.5), ease(u * u)); at.copy(from(at, yaw, m * c.k, s * c.k)); const g = onGround(c, tmp.copy(at)).y; at.y = Math.max(at.y, g + .9);
    obj.rotation.set(PI / 2 - .15, e.t * 27, 0); obj.scale.setScalar(c.k * 1.12); obj.position.copy(at).sub(new V3(0, .85 * c.k, 0).applyEuler(obj.rotation)); for (const f of c.hit({ circle: o.r || 1.5, at }, { x: o.x, kb: 4, up: 3.5, shock: .5, kind: 'bolt', stop: .02, tag: 'power', once: hits[u < .5 ? 0 : 1] })) met.add(f);
    if (o.zap && (zap -= dt) < 0) { zap = .075; const f = c.nearest(at, 4.5 * c.k); if (f) { c.fx.bolt({ from: at, to: mid(f), color: C[0], w: .1, life: .12 }); c.hit({ list: [f] }, { x: o.zap, shock: .3, kind: 'bolt', kb: 1, ...ZONE }); } }
  }, end() { tr?.stop(); stop?.stop(); } });
}
/** throws the hammer; it comes back with a thunderbolt */
const hurl = (o, path) => ({ clip: 'hammer_b_throw', dur: 1.06, cut: .84, cd: o.cd, walk: .4, turn: .5, range: 13, at: [[.12, c => c.sfx('swing_m', { pitch: .8 })], [.225, c => { fling(c, .225, .72, path, o); c.sfx('swing_l', { pitch: 1.2 }); c.shake(.14, .1); }], [.72, c => {
  c.me.show(null); c.look_ = false; const at = c.pt(0); zeus(c, at, o.end, o.x2, { big: true, h: 14, shock: 1, vol: .8, hit: { big: true, up: 7, kb: 7, stop: .1, tag: 'power' } }); c.fx.ring({ at, r: o.end + .6, color: c.form.colors[0], life: .35, kind: 'glow' }); c.shake(.4, .22); c.punch(-1.5); let i = 0; const L = [...c.met || []].filter(f => !f.dead).slice(0, 7), top = c.pt(-.2, -.4, 2.6); for (const f of L) c.fx.bolt({ from: top, to: mid(f), color: c.form.colors[0], w: .13, life: .22, delay: .02 * i++ }); if (L.length) c.hit({ list: L }, { x: o.x3, shock: .6, kind: 'bolt', up: 4, ...ZONE }); }]] });
const spark = (clip, dur, cut, t, hand, x, step, n) => ({ clip, dur, cut, walk: .5, turn: .5, lunge: [[.02, t, step]], at: [[t, c => { const C = c.form.colors, last = n > 1, l = c.hit({ arc: last ? 160 : 100, r: 2.1 }, { x, kb: last ? 5 : 2.4, up: last ? 6 : 0, stop: last ? .07 : .035, shock: .25, kind: 'bolt', big: last }); c.fx.slash({ at: c.pt(.9, hand * .18, .85), yaw: c.me.yaw, r: 1.2, w: .6, from: 70 * hand, to: -60 * hand, tilt: last ? 90 : 0, color: C[0], core: '#ffffff', life: .14, kind: 'light' }); chain(c, l, n, .4); c.sfx('swing_s', { pitch: 1.1 + c.rand() * .2, vol: .6 }); }]] });
/** the lightning rod: the hammer stands in the ground and calls the storm, you go on with your bare fists. RMB calls it back early */
function rod(c) {
  const me = c.me, F = c.form, at = onGround(c, c.pt(.95), 0), obj = c.prop(F.model), yaw = me.yaw, C = F.colors, top = at.clone().setY(at.y + 1.85 * c.k), R = 6.2; obj.rotation.order = 'YXZ'; obj.position.copy(at).setY(at.y + 1.24 * c.k); obj.rotation.set(3.04, yaw, 0); obj.scale.setScalar(c.k * 1.05); c.data.rod?.leave?.();
  const FORM = { ...F, model: null, hands: 'LR', hold: 'fist_idle', run: 'run', near: .95, range: 5, sig: null, air: null, combo: [spark('fist_1', .30, .20, .10, 1, .6, .6, 1), spark('fist_2', .32, .22, .11, -1, .6, .7, 1), spark('fist_3', .36, .26, .14, 1, .8, .8, 1), spark('fist_4', .56, .44, .17, -1, 1.5, .9, 3)], power: { clip: 'fist_4', dur: .4, cut: .2, cd: 1, walk: .6, at: [[.08, c => c.data.rod?.call()]] } };
  const e = c.data.rod = c.ent({ obj, next: .15, back: 0, update(e, dt, t) {
    if (e.back) { e.back += dt * 4.2; const to = c.me.model.grip('R'), u = e.back - 1; obj.position.lerpVectors(e.p0, to, lim(u * u)).add(tmp.set(0, Math.sin(lim(u) * PI) * 1.6, 0)); obj.rotation.x += dt * 22; if (u >= 1) { e.home(); return false; } return true; }
    obj.position.y = at.y + 1.24 * c.k + Math.max(0, .12 - t) * 2; if (t > 6.4) { e.call(); return true; } if ((e.next -= dt) > 0) return true; const L = c.foes(at, R * c.k), f = L.length ? L[c.rand() * L.length | 0] : null; e.next = f ? .3 : .6;
    c.fx.bolt({ from: top.clone().setY(top.y + 7), to: top, color: C[0], w: .16, life: .16 }); if (f) { c.fx.bolt({ from: top, to: mid(f), color: C[0], w: .13, life: .18 }); zeus(c, f.pos.clone(), 1.5, 1.05, { h: 9, vol: .42 }); } else { c.fx.ring({ at, r: 1.6, color: C[0], life: .3, kind: 'glow' }); c.sfx('bolt_s', { at, vol: .3 }); } return true;
  }, call() { if (e.back) return; e.back = 1; e.p0 = obj.position.clone(); zeus(c, at.clone(), 3.4, 4, { big: true, vol: .7, hit: { up: 7, big: true } }); }, home() { if (me.form === FORM) { me.form = F; me.show(null); } c.fx.hit({ at: me.model.grip('R'), size: 1.4, kind: 'bolt' }); c.sfx('hit_metal', { pitch: 1.2 }); c.data.rod = null; }, leave() { e.dead = true; c.data.rod = null; } });
  me.form = FORM; me.show(null); c.look_ = false; c.fx.decal({ at, r: R, yaw, kind: 'glyph', color: C[0], life: 6.6 }); thud(c, at.clone(), 1.9, { glow: C[0], bits: [C[0], '#dfe9fb', C[1]] }); zeus(c, at.clone(), 2.6, 3, { big: true, hit: { up: 6 } }); c.shake(.35, .2);
}
/** the little storm cloud that goes with the Stormsinger */
function cloud(c) {
  c.data.cloud?.leave(); const me = c.me, obj = c.prop('cloud'), C = c.form.colors, p = new V3().copy(me.pos).setY(me.pos.y + 3); let big = 0;
  const e = c.data.cloud = c.ent({ obj, p, at: null, left: 0, next: 0, update(e, dt, t) {
    const y = me.yaw, k = Math.min(1, dt * (e.at ? 5 : 4)), G = e.at ? tmp.copy(e.at).setY(e.at.y + 4.3) : tmp.set(me.pos.x - Math.cos(y) * 1.5 - Math.sin(y) * .3, me.pos.y + 2.75 + Math.sin(t * 1.9) * .1, me.pos.z + Math.sin(y) * 1.5 - Math.cos(y) * .3); p.lerp(G, k); big += ((e.at ? 1 : 0) - big) * Math.min(1, dt * 5); const s = (.62 + big * 1.9) * me.scale; e.kick = Math.max(0, (e.kick || 0) - dt * 5); obj.position.copy(p); obj.scale.set(s * (1 + e.kick * .12), s * (1 - e.kick * .16), s * (1 + e.kick * .12)); obj.rotation.y += dt * (.3 + big * 1.4); obj.visible = !me.dead || !!e.at;
    if (e.at) { if ((e.left -= dt) < 0) e.at = null; else if ((e.next -= dt) < 0) { const L = c.foes(e.at, 6.4 * c.k), f = L.length ? L[c.rand() * L.length | 0] : null; e.next = f ? .16 : .3; e.kick = 1; const to = f ? f.pos.clone() : from(e.at, c.rand() * 6.28, c.rand() * 5.5 * c.k); if (f) { const goal = tmp.copy(f.pos); e.at.lerp(goal, .06); } bolt(c, to, f ? 1.4 : 0, 1.5); } }
  }, leave() { e.dead = true; c.data.cloud = null; } });
}
/** a bolt from the cloud to a place */
function bolt(c, to, x, r) { const e = c.data.cloud, C = c.form.colors; if (!e) return; onGround(c, to); e.kick = 1; c.fx.bolt({ from: new V3(e.p.x + (c.rand() - .5) * .8, e.p.y - .2, e.p.z), to, color: C[0], core: '#ffffff', w: .15, life: .18, forks: 3 }); c.fx.ring({ at: to, r: r * 1.1, color: C[0], life: .24, kind: 'glow' }); c.sfx('bolt_l', { at: to, pitch: 1 + c.rand() * .3, vol: .4 }); if (x) c.hit({ circle: r, at: to }, { x, shock: .35, kb: 2, up: 3, kind: 'bolt', ...ZONE }); }

// ------------------------------------------------------------------ the magnet
const VIOLET = ['#b95bff', '#2a1c52', '#f0c8ff'], ORANGE = ['#ff7a2e', '#5c1c38', '#ffd9b0'], hue = c => c.data.push ? ORANGE : VIOLET;
/** everything near a point is dragged there, field lines show it */
function drag(c, at, r, m, x = .2, lines = 4) { const C = hue(c), L = c.foes(at, r * c.k); let n = 0; for (const f of L) if (n < lines && Math.hypot(f.pos.x - at.x, f.pos.z - at.z) > 1.6) { n++; c.fx.bolt({ from: mid(f), to: at, color: C[0], core: C[2], w: .07, life: .16, forks: 0, jag: .35 }); } c.hit({ circle: r, at }, { ...TICK, x, pull: m, kind: 'void' }); return L; }
const pull1 = (yawA, yawB, tilt) => c => { const C = hue(c), P = c.data.push; swing(c, yawA, yawB, { color: C[0], core: C[2], kind: P ? 'steel' : 'void', tilt }); c.hit({ arc: 210, r: 3.1 }, P ? { x: 1, kb: 15, up: 4, stop: .07, kind: 'blunt' } : { x: 1, kb: 0, stop: .07, kind: 'void' }); if (!P) drag(c, c.pt(1.9, 0, .7), 6.2, 4.6); else c.fx.wave({ at: c.pt(1.6), yaw: c.me.yaw, len: 4.5, w: 3, h: .8, color: C[0], core: C[2], life: .2, kind: 'light' }); };
const poleSlam = c => {
  const P = c.data.push, C = hue(c), at = onGround(c, c.pt(2)); chop(c, { color: C[0], core: C[2], kind: P ? 'steel' : 'void' }); c.shake(.4, .25);
  if (P) { c.hit({ circle: 2.8, at }, { x: 2.3, kb: 14, up: 7, stop: .11, kind: 'blunt', big: true }); c.hit({ arc: 80, r: 9 }, { x: .9, kb: 19, up: 5, kind: 'blunt', ...ZONE }); c.fx.wave({ at, yaw: c.me.yaw, len: 8, w: 6, h: 1.5, color: C[0], core: C[2], life: .3, kind: 'light' }); thud(c, at, 2.8, { glow: C[0], bits: [C[0], '#8a93b0', C[1]] }); }
  else { c.hit({ circle: 3.1, at }, { x: 2.7, kb: 1, up: 6, stop: .12, kind: 'void', big: true }); c.fx.boom({ at: at.clone().setY(at.y + .7), r: 2.9, kind: 'void', color: C[0], color2: C[2], life: .42 }); thud(c, at, 2.8, { glow: C[0], bits: [C[0], '#8a93b0', C[1]] }); }
};
/** pieces of iron circle around the bean, grind everybody down and fly apart at the end */
function orbit(c) {
  const me = c.me, T = 5.6, n = 8, L = [], C = hue(c); let next = .2, last = 0; const g = new THREE.Group(); for (let i = 0; i < n; i++) { const o = c.prop('iron'); o.scale.setScalar(.01); g.add(o); L.push({ o, a: i / n * 6.283, h: .5 + (i % 3) * .42, s: (.8 + c.rand() * .5) * c.k }); }
  const au = c.fx.aura({ follow: () => me.pos, r: 3.6, h: 1.6, color: C[0], core: C[2] });
  c.ent({ obj: g, life: T + .5, update(e, dt, t) {
    const out = Math.max(0, t - T), r = (3 * over(t / .5) + out * 20) * c.k; g.position.copy(me.pos); for (const p of L) { const a = p.a + t * 5.2; p.o.position.set(Math.sin(a) * r, p.h * c.k + Math.sin(t * 5 + p.a * 3) * .12, Math.cos(a) * r); p.o.rotation.set(t * 4 + p.a, a, t * 3); p.o.scale.setScalar(p.s * Math.min(1, t * 4) * (1 - out * 1.6)); }
    if (t < T && (next -= dt) < 0) { next = .22; const hit = c.hit({ ring: 1.4, w: 2.9, at: me.pos }, { x: .6, kb: 1, stop: 0, tag: 'zone', soft: last++ % 2 > 0, kind: 'metal' }); c.hit({ ring: 4.2, w: 4, at: me.pos }, { ...TICK, x: .15, pull: 3.4, kind: 'void' }); if (hit.length) c.sfx('hit_metal', { pitch: 1 + c.rand() * .4, vol: .3 }); }
    if (t >= T && !e.out) { e.out = true; au?.stop(); const at = me.pos.clone(); c.hit({ circle: 6.5, at }, { x: 9, kb: 15, up: 7, stop: .06, tag: 'sig', big: true, kind: 'metal' }); c.fx.boom({ at: at.clone().setY(at.y + .8), r: 5, kind: 'void', color: C[0], color2: C[2], life: .4 }); c.fx.ring({ at, r: 7, color: C[0], life: .4, kind: 'glow' }); c.sfx('shatter_l', { pitch: .8 }); c.shake(.5, .3); }
  }, end: () => au?.stop() });
}

// ------------------------------------------------------------------ the seven forms
export default {
  id: 'hammer', name: 'Thumper', text: 'Slow and enormous. The ground remembers every hit.', kind: 'Heavy', stats: { power: 5, speed: 2, reach: 3 },
  forms: {
    base: {
      name: 'Thumper', model: 'hammer', hands: 'R', dmg: 24, near: 1.2, range: 6, colors: ['#ffbe73', '#7a4a34', '#fff6e2'], hold: 'hammer_idle', run: 'hammer_run', text: 'A tree trunk with an iron boot. It is still growing.',
      lines: [['LMB', 'Swing, swing back, smash the ground'], ['Hold LMB', 'Keep the smash up in the air to make it stronger'], ['RMB', 'Leap Slam: jump on them'], ['LMB in the air', 'Flip Slam']],
      combo: [
        { clip: 'hammer_1', dur: .86, cut: .56, walk: .25, turn: .35, lunge: [[.24, .34, 1]], at: [[.26, c => c.trail(true)], [.31, c => swing(c, -85, 88)], [.335, c => c.hit({ arc: 200, r: 2.9 }, { x: 1, kb: 7.5, up: 2.4, stop: .08, kind: 'blunt' })], [.46, c => c.trail(false)]] },
        { clip: 'hammer_2', dur: .84, cut: .54, walk: .25, turn: .35, lunge: [[.22, .32, 1]], at: [[.24, c => c.trail(true)], [.29, c => swing(c, 88, -85)], [.315, c => c.hit({ arc: 200, r: 2.9 }, { x: 1, kb: 7.5, up: 2.4, stop: .08, kind: 'blunt' })], [.44, c => c.trail(false)]] },
        { clip: 'hammer_3', dur: 1.28, cut: .96, walk: .2, turn: .6, armor: true, hold: { from: .30, to: .48 }, lunge: [[.49, .56, .9]], ...CHARGE, at: [[.06, c => c.sfx('swing_m', { pitch: .6, vol: .5 })], [.50, c => { c.trail(true); c.glow?.stop(); }], [.53, c => chop(c)], [.56, c => { const q = strong(c), at = c.pt(2), r = 2.3 + q * 1.4; c.hit({ circle: r, at }, { x: 2.3 + q * 2.6, kb: 6 + q * 4, up: 7 + q * 2.5, stop: .1 + q * .05, kind: 'blunt', big: true }); thud(c, at, r, { glow: q > .5 ? AMBER : undefined }); if (q > .5) c.fx.ring({ at, r: r + 1.2, h: .9, color: '#8c7d78', life: .32, kind: 'rock' }); c.shake(.32 + q * .35, .24); c.punch(-1 - q * 2); }], [.66, c => c.trail(false)]] },
      ],
      air: flip({ r: 2.6, x: 2.4 }), power: leap({ r: 3.6, x: 7.5, cd: 5 }),
    },
    // ---------------------------------------------------------------- EARTH
    a: {
      name: 'Quakemaul', path: 'EARTH', model: 'hammer_a', hands: 'R', dmg: 37, near: 1.25, range: 7, colors: ['#ffae3d', '#6a5f7c', '#fff0c8'], hold: 'hammer_idle', run: 'hammer_run', text: 'Smashes push pillars out of the ground. Swing at them and they fly!',
      lines: [['LMB', 'Swing, smash, jump smash: cracks and stone pillars'], ['LMB at a pillar', 'The first swing bowls all pillars near you away'], ['RMB', 'Leap Slam: land in a ring of pillars'], ['Q', 'Fault Line: the ground opens, drags them in and erupts']],
      combo: [
        { clip: 'hammer_a_1', dur: .82, cut: .52, walk: .25, turn: .45, range: 8, lunge: [[.18, .29, 1]], at: [[.22, c => c.trail(true)], [.26, c => swing(c, -88, 74, { tilt: -16, pitch: 10 })], [.29, c => { const l = c.hit({ arc: 200, r: 3 }, { x: 1, kb: 8, up: 4, stop: .08, kind: 'blunt' }), at = onGround(c, c.pt(1.5)); bowl(c); c.fx.wave({ at, yaw: c.me.yaw, len: 4.2, w: 2.8, h: 1, color: ROCKS[0], core: ROCKS[2], life: .17, kind: 'rock' }); c.hit({ line: 4.8, w: 3, at }, { x: .5, kb: 8, up: 4, kind: 'blunt', once: new Set(l), ...ZONE }); c.shake(.2, .14); }], [.40, c => c.trail(false)]] },
        { clip: 'hammer_a_2', dur: .98, cut: .72, walk: .15, turn: .4, lunge: [[.28, .37, .9]], at: [[.10, c => c.sfx('swing_m', { pitch: .7, vol: .5 })], [.32, c => { c.trail(true); }], [.35, c => chop(c)], [.38, c => { const once = new Set(), at = c.pt(2); c.hit({ circle: 2.2, at }, { x: 1.5, kb: 5, up: 7, stop: .09, kind: 'blunt', big: true, once }); thud(c, at, 2.2, { glow: AMBER, bits: ROCKS }); rift(c, c.me.yaw, 7.5, .8, { once }); pillar(c, c.pt(3.5), { x: .7 }); c.shake(.32, .22); }], [.48, c => c.trail(false)]] },
        { clip: 'hammer_a_3', dur: 1.4, cut: 1.02, walk: .15, turn: .6, armor: true, hold: { from: .32, to: .54 }, lunge: [[.55, .62, .8]], ...CHARGE, at: [[.12, c => c.sfx('swing_m', { pitch: .55, vol: .5 })], [.55, c => { c.trail(true, { life: .2 }); c.glow?.stop(); }], [.59, c => chop(c, { r: 2.6, w: 1.2 })], [.625, c => { const q = strong(c), once = new Set(), at = c.pt(2), r = 2.7 + q; c.hit({ circle: r, at }, { x: 2.2 + q * 2.6, kb: 6, up: 8, stop: .12 + q * .04, kind: 'blunt', big: true, once }); thud(c, at, r, { glow: AMBER, bits: ROCKS, life: 2.4 }); for (const w of [-.55, 0, .55]) { rift(c, c.me.yaw + w, 6.5 + q * 4, .9 + q * .6, { once }); pillar(c, from(c.me.pos, c.me.yaw + w, 3.7 * c.k), { x: .8 }); if (q > .6) pillar(c, from(c.me.pos, c.me.yaw + w * .8, 6.6 * c.k), { x: .8, size: 1.15 }); } c.shake(.5 + q * .3, .3); c.punch(-2); }], [.73, c => c.trail(false)]] },
      ],
      air: flip({ r: 2.8, x: 2.4, glow: AMBER, bits: ROCKS }, (c, at) => pillar(c, from(at, c.me.yaw, 1.5 * c.k), { x: .8 })),
      power: leap({ r: 3.9, x: 9, cd: 5, glow: AMBER, bits: ROCKS }, (c, at) => { for (let i = 0; i < 5; i++) pillar(c, from(c.me.pos, c.me.yaw + (i - 2) * 1.0, 3.3 * c.k), { x: 1.4 }); }),
      sig: fault({ x0: 5, x1: 13, stay: true }),
    },
    a1: {
      name: 'Worldbreaker', model: 'hammer_a1', hands: 'R', dmg: 58, near: 1.3, range: 7, spd: 1, colors: ['#ff9a2e', '#43386a', '#ffe2a0'], hold: 'hammer_a1_idle', run: 'hammer_a1_run', text: 'Every smash shakes the world two more times.', stats: { spd: .95, kb: 1.15 },
      lines: [['LMB', 'Smash, turn and smash, flip and smash'], ['Each smash', 'Two aftershocks follow, each one goes further out'], ['RMB', 'Meteor Leap: three aftershocks'], ['Q', 'Fault Line: three cracks at once'], ['R', 'Continental: tear out a piece of the land and bat it away']],
      combo: [
        { clip: 'hammer_a1_1', dur: 1.1, cut: .80, walk: .12, turn: .5, armor: true, lunge: [[.38, .48, 1.1]], at: [[.14, c => c.sfx('swing_m', { pitch: .5, vol: .6 })], [.42, c => c.trail(true)], [.455, c => chop(c, { r: 2.7, w: 1.4 })], [.485, c => { shocks(c, smash(c, 2.2, 2.6, 1.3), 1.3); c.shake(.42, .24); }], [.60, c => c.trail(false)]] },
        { clip: 'hammer_a1_2', dur: 1.2, cut: .92, walk: .12, turn: .5, armor: true, lunge: [[.52, .64, 1.2]], at: [[.19, c => c.trail(true)], [.24, c => { swing(c, 60, -300, { life: .24, sweep: .14, up: .9 }); }], [.30, c => c.hit({ circle: 3 }, { x: .5, kb: 6, up: 2, stop: .04, kind: 'blunt' })], [.60, c => chop(c, { r: 2.7, w: 1.4 })], [.645, c => { shocks(c, smash(c, 2.2, 2.7, 1.4), 1.4); c.shake(.45, .24); }], [.76, c => c.trail(false)]] },
        { clip: 'hammer_a1_3', dur: 1.6, cut: 1.16, walk: .2, turn: .5, armor: true, lunge: [[.40, .64, 1.6]], at: [[.18, c => { c.fx.ring({ at: c.pt(), r: 1.8, color: DUST, life: .35, kind: 'dust' }); c.sfx('jump', { pitch: .6 }); }], [.44, c => { c.trail(true, { life: .22 }); c.sfx('swing_l', { pitch: .7 }); }], [.62, c => chop(c, { r: 3, w: 1.7 })], [.665, c => { shocks(c, smash(c, 2.2, 3.4, 2.5, { up: 9, stop: .15 }), 2.2, 3); c.shake(.75, .34); c.punch(-3); }], [.80, c => c.trail(false)]] },
      ],
      air: flip({ r: 3, x: 2.2, glow: AMBER, bits: ROCKS }, (c, at) => shocks(c, at, 1.6)), power: leap({ r: 4.2, x: 7, cd: 6, jump: 12.5, glow: AMBER, bits: ROCKS }, (c, at) => shocks(c, at, 3, 3)), sig: { ...fault({ x0: 4, x1: 10, arms: [-.62, 0, .62] }), cd: 12 },
      ult: { clip: 'hammer_a1_ult', dur: 3.4, cut: 3.0, charge: 45, walk: 0, turn: .3, armor: true, lock: true, range: 16, at: [
        [.40, c => { c.trail(true, { life: .2 }); chop(c, { r: 3, w: 1.6 }); }], [.42, c => { const at = c.land = onGround(c, c.pt(3.3)); smash(c, 1.9, 3, 5, { stun: 1.2 }); c.fx.crack({ at, yaw: c.me.yaw, r: 4.4, color: '#4a3848', glow: AMBER, life: 3, forks: 6 }); c.shake(.7, .35); }], [.55, c => c.trail(false)], [.78, c => { c.sfx('quake_l', { pitch: .7 }); c.shake(.3, 1.1); c.fx.shards({ at: c.land, n: 14, colors: ROCKS, speed: 2, up: 5, size: .18, life: .8, r: 2.6 }); }],
        [1.10, c => { const obj = c.prop('continent'), L = c.land.clone(), s = c.k; obj.rotation.y = c.me.yaw; obj.position.copy(L).setY(L.y - 1.4 * s); obj.scale.setScalar(s); let drip = 0; c.hit({ circle: 3.2, at: L }, { x: 4, up: 9, kb: 2, tag: 'ult', stop: 0, kind: 'blunt' }); c.sfx('shatter_l', { pitch: .6 }); c.fx.ring({ at: L, r: 4, h: .9, color: DUST, life: .5, kind: 'dust' });
          c.rock = c.ent({ obj, life: 9, update(e, dt, t) {
            if (!e.go) { const u = ease(t / .7); obj.position.set(L.x, L.y + (-1.4 + 3.3 * u) * s + Math.sin(t * 9) * .05, L.z); obj.rotation.z = Math.sin(t * 7) * .05; if ((drip -= dt) < 0) { drip = .09; c.fx.shards({ at: obj.position, n: 2, colors: ROCKS, speed: .6, up: 0, size: .17, life: .6, r: 1.8 }); } return t < 2.2; }
            const T = .5, u = (e.f = (e.f || 0) + dt) / T, p = e.p; if (u < 1) { obj.position.set(p.x + (e.go.x - p.x) * u, p.y + (e.go.y + .4 - p.y) * u * u + Math.sin(u * PI) * 1.4, p.z + (e.go.z - p.z) * u); obj.rotation.x += dt * 11; for (const f of c.hit({ circle: 3, at: onGround(c, obj.position.clone()) }, { x: 8, kb: 12, up: 8, once: e.once, tag: 'ult', stop: .02, big: true, kind: 'blunt' })) c.fx.hit({ at: mid(f), size: 1.6, kind: 'blunt' }); return true; }
            const at = onGround(c, e.go); c.hit({ circle: 8.6, at }, { x: 44, kb: 12, up: 11, stop: .18, tag: 'ult', big: true, kind: 'blunt' }); c.fx.crack({ at, yaw: 0, r: 8, color: '#4a3848', glow: AMBER, life: 3.4, forks: 8 }); c.fx.ring({ at, r: 10.5, w: 2.2, h: 2.1, color: ROCKS[1], core: '#ffc56a', life: .5, kind: 'rock' }); c.fx.boom({ at: at.clone().setY(at.y + 1), r: 5.4, kind: 'fire', color: AMBER, color2: '#ffe2a0', life: .5 }); c.fx.spikes({ at, r: 3.6, n: 10, h: 2.7, color: ROCKS[1], glow: AMBER, life: 1.5, w: .8, lean: .6, kind: 'rock' });
            c.fx.shards({ at: at.clone().setY(at.y + 1), n: 34, colors: ROCKS, speed: 11, up: 9, size: .4, life: 1.3, r: 1.6 }); shocks(c, at, 6, 3); c.sfx('quake_l', { at, pitch: .6 }); c.sfx('shatter_l', { at, pitch: .7 }); c.shake(1, .7); c.punch(-6); return false;
          } }); }],
        [2.00, c => c.trail(true, { life: .24 })], [2.03, c => swing(c, -88, 88, { r: 3, w: 1.6, life: .26 })], [2.06, c => { const e = c.rock; if (!e) return; const to = c.nearest(c.pt(12), 7), yaw = to ? Math.atan2(to.pos.x - c.me.pos.x, to.pos.z - c.me.pos.z) : c.me.yaw, d = to ? Math.max(7, Math.hypot(to.pos.x - c.me.pos.x, to.pos.z - c.me.pos.z)) : 13 * c.k; e.once = new Set(); e.p = e.obj.position.clone(); e.go = from(c.me.pos, yaw, d); c.hit({ arc: 200, r: 3.4 }, { x: 5, kb: 12, up: 6, stop: .16, tag: 'ult', big: true, kind: 'blunt' }); c.fx.hit({ at: c.pt(1.7, 0, 1.3), size: 3, kind: 'blunt' }); c.sfx('hit_heavy', { pitch: .6 }); c.shake(.7, .3); c.punch(4); }], [2.24, c => c.trail(false)]], end: c => { const e = c.rock; if (e && !e.go) { e.once = new Set(); e.p = e.obj.position.clone(); e.go = c.land.clone(); } } },
    },
    a2: {
      name: 'Vulcan', model: 'hammer_a2', hands: 'R', dmg: 22, near: 1.25, range: 7, colors: ['#ff5a1a', '#4a2436', '#ffd04a'], hold: 'hammer_a2_idle', run: 'hammer_a2_run', text: 'A volcano on a stick. Smashes open holes that spit lava for you.',
      lines: [['LMB', 'Shovel lava at them, wheel of fire, smash open a vent'], ['Vents', 'Spit burning rocks at your enemies. Up to three at once'], ['RMB', 'Leap Slam with a splash of lava'], ['Q', 'Magma Line: the ground opens and burns'], ['R', 'Eruption: a whole volcano grows out of the ground']],
      combo: [
        { clip: 'hammer_a2_1', dur: .74, cut: .46, walk: .3, turn: .5, range: 8, lunge: [[.17, .27, .9]], at: [[.19, c => c.trail(true)], [.25, c => swing(c, -70, 100, { tilt: 82, r: 2.4, at: c.pt(.4, 0, .9), kind: 'fire' })], [.28, c => { c.hit({ arc: 170, r: 3 }, { x: 1, kb: 4, up: 6.5, stop: .06, burn: .3, kind: 'fire' }); embers(c, 4, 4, 8, 1.1, { x: .55 }); }], [.36, c => c.trail(false)]] },
        { clip: 'hammer_a2_2', dur: .86, cut: .56, walk: .4, turn: .2, lunge: [[.15, .36, 1.1]], at: [[.15, c => c.trail(true, { life: .22 })], [.19, c => swing(c, -90, 270, { kind: 'fire', life: .32, sweep: .19, r: 2.7, w: 1.2 })], [.23, c => c.hit({ circle: 3 }, { x: .6, kb: 2, stop: .04, burn: .3, kind: 'fire' })], [.37, c => { c.hit({ circle: 3.2 }, { x: .7, kb: 7, up: 3, stop: .06, burn: .3, kind: 'fire' }); c.fx.ring({ at: c.pt(), r: 3.6, color: MAGMA[1], core: MAGMA[2], life: .3, kind: 'glow' }); }], [.48, c => c.trail(false)]] },
        { clip: 'hammer_a2_3', dur: 1.1, cut: .82, walk: .15, turn: .5, armor: true, lunge: [[.36, .44, 1]], at: [[.10, c => c.sfx('swing_m', { pitch: .6, vol: .5 })], [.38, c => c.trail(true, { life: .2 })], [.41, c => chop(c, { kind: 'fire', r: 2.6, w: 1.3 })], [.44, c => { const at = c.pt(2.1); c.hit({ circle: 2.8, at }, { x: 2.1, kb: 6, up: 8, stop: .11, burn: .6, big: true, kind: 'fire' }); thud(c, at, 2.7, { glow: MAGMA[1], bits: MAGMA, life: 2.6 }); vent(c, from(c.me.pos, c.me.yaw, 3.6 * c.k)); embers(c, 3, 3, 6, 4, { x: .4 }); c.shake(.45, .26); c.punch(-1.6); }], [.54, c => c.trail(false)]] },
      ],
      on: { get(c) { c.data.fire = c.fx.flame({ follow: () => crater(c), r: .24, h: .62, color: MAGMA[1], core: MAGMA[2] }); } }, off(c) { c.data.fire?.stop(); },
      air: flip({ r: 2.9, x: 2.4, glow: MAGMA[1], bits: MAGMA, kind: 'fire' }, (c, at) => { for (let i = 0; i < 3; i++) lob(c, at.clone().setY(at.y + 1), from(at, c.me.yaw + i * 2.1, 3.2 * c.k), { x: .5 }); }),
      power: leap({ r: 4, x: 15, cd: 5.5, burn: .8, glow: MAGMA[1], bits: MAGMA, kind: 'fire' }, (c, at) => { c.fx.boom({ at: at.clone().setY(at.y + .8), r: 3.4, kind: 'fire', color: MAGMA[1], color2: MAGMA[2], life: .45 }); for (let i = 0; i < 7; i++) lob(c, at.clone().setY(at.y + 1.2), from(at, i * .9 + c.rand() * .4, (3.6 + c.rand() * 2.4) * c.k), { x: 1.2, r: 1.7, T: .5 }); }),
      sig: { ...fault({ x0: 7, x1: 20, fire: true, glow: '#ff5a14', bits: MAGMA, spike: '#4a3a52', core: MAGMA[1] }), cd: 11 },
      ult: { clip: 'hammer_a2_ult', dur: 3.4, cut: 3.05, charge: 45, walk: 0, turn: .3, armor: true, lock: true, air: true, range: 10, tick: land(.90), at: [
        [.18, c => { c.jump(15); c.fx.ring({ at: c.pt(), r: 2, color: DUST, life: .4, kind: 'dust' }); c.sfx('jump', { pitch: .6 }); }], [.78, c => { dive(28)(c); c.trail(true, { life: .24 }); c.sfx('swing_l', { pitch: .6 }); }], [.87, c => chop(c, { kind: 'fire', r: 3.1, w: 1.7 })],
        [.90, c => { smash(c, 1.8, 3.4, 6, { burn: 1, kind: 'fire' }); c.trail(false); c.shake(.8, .4); c.punch(-3);
          const obj = c.prop('volcano'), at = c.hill = onGround(c, c.pt(6), 0), s = .92 * c.k, top = at.clone().setY(at.y + 2.7 * s); obj.position.copy(at).setY(at.y - 3.4); obj.rotation.y = c.me.yaw; let next = .4, rumble = 0; c.fx.crack({ at, yaw: 0, r: 6, color: '#3a3048', glow: MAGMA[1], life: 3.8, forks: 7 }); c.hit({ circle: 4.4, at }, { x: 9, up: 10, kb: 6, burn: 1, tag: 'ult', stop: 0, big: true, kind: 'fire' }); c.fx.ring({ at, r: 6, h: 1.1, color: DUST, life: .5, kind: 'dust' }); c.sfx('quake_l', { at, pitch: .7 }); c.sfx('lava', { at });
          c.mount = c.ent({ obj, life: 4.2, update(e, dt, t) {
            const u = t > 3.4 ? 1 - (t - 3.4) / .7 : over(t / .38), w = e.blown ? 0 : Math.max(0, .12 - next) * .5; obj.position.set(at.x + Math.sin(t * 61) * w * .3, at.y - 3.2 * s * (1 - u), at.z); obj.scale.set(s * (1 - w), s * (1 + w), s * (1 - w)); if (t > 1.75 || (next -= dt) > 0) return; next = .085; const L = c.foes(at, 13 * c.k), f = L.length && c.rand() < .75 ? L[c.rand() * L.length | 0] : null;
            lob(c, top, f ? f.pos.clone() : from(at, c.rand() * 6.28, (4 + c.rand() * 7) * c.k), { x: 5, r: 2.1, show: .72, size: .75, T: .62 }); c.fx.puff({ at: top, n: 2, color: MAGMA[2], size: .7, life: .4, up: 4, spread: .6 }); if (++rumble % 4 === 0) { c.shake(.25, .3); c.sfx('fire_burst', { at, pitch: .7 + c.rand() * .3, vol: .6 }); }
          } }); }],
        [2.72, c => { const at = c.hill; if (!at) return; if (c.mount) c.mount.blown = true; const top = at.clone().setY(at.y + 2.4); c.hit({ circle: 9.5, at }, { x: 30, kb: 15, up: 11, burn: 1, stop: .18, tag: 'ult', big: true, kind: 'fire' }); c.fx.pillar({ at: top, r: 1.5, h: 13, color: MAGMA[1], core: MAGMA[2], life: .8 }); c.fx.boom({ at: top, r: 4.6, kind: 'fire', color: MAGMA[1], color2: MAGMA[2], life: .5 }); c.fx.ring({ at, r: 11, w: 2, h: 1.6, color: MAGMA[1], core: MAGMA[2], life: .55, kind: 'glow' }); c.fx.shards({ at: top, n: 30, colors: MAGMA, speed: 12, up: 11, size: .36, life: 1.4 }); for (let i = 0; i < 9; i++) lob(c, top, from(at, i * .7 + c.rand() * .3, (5.5 + c.rand() * 4) * c.k), { x: 3, r: 1.9, size: .8, T: .75 }); c.sfx('e_boom', { at, pitch: .6 }); c.sfx('fire_burst', { at, pitch: .6 }); c.shake(1, .7); c.punch(-6); }]] },
    },
    // ---------------------------------------------------------------- STORM
    b: {
      name: 'Thunderhead', path: 'STORM', model: 'hammer_b', hands: 'R', dmg: 25, near: 1.1, range: 6.5, colors: ['#ffd21f', '#2f4aa8', '#fff6c0'], hold: 'hammer_b_idle', run: 'hammer_b_run', text: 'Light and quick. Every hit jumps on to the next one as lightning.', stats: { spd: 1.05 },
      lines: [['LMB', 'Four quick hits. Sparks jump to enemies nearby'], ['RMB', 'Throw it. It comes back with a thunderbolt'], ['Q', 'Rod: plant it. Lightning strikes around it while you use your fists'], ['RMB while it stands', 'Call it back']],
      combo: [
        { clip: 'hammer_b_1', dur: .44, cut: .25, walk: .5, turn: .5, lunge: [[.04, .13, .9]], at: [[.07, c => c.trail(true)], [.105, c => swing(c, -80, 85, { r: 2.3, w: .8, life: .16, kind: 'light', sound: 'swing_m' })], [.13, c => chain(c, c.hit({ arc: 170, r: 2.8 }, { x: .8, kb: 3.5, stop: .045, shock: .2, kind: 'bolt' }))], [.22, c => c.trail(false)]] },
        { clip: 'hammer_b_2', dur: .44, cut: .25, walk: .5, turn: .5, lunge: [[.04, .13, .9]], at: [[.07, c => c.trail(true)], [.105, c => swing(c, 85, -80, { r: 2.3, w: .8, life: .16, kind: 'light', sound: 'swing_m' })], [.13, c => chain(c, c.hit({ arc: 170, r: 2.8 }, { x: .8, kb: 3.5, stop: .045, shock: .2, kind: 'bolt' }))], [.22, c => c.trail(false)]] },
        { clip: 'hammer_b_3', dur: .54, cut: .36, walk: .6, turn: .4, lunge: [[.06, .22, 1.2]], at: [[.09, c => c.trail(true)], [.12, c => swing(c, 90, -270, { r: 2.4, w: .8, life: .22, sweep: .14, kind: 'light', sound: 'swing_m' })], [.17, c => chain(c, c.hit({ circle: 2.8 }, { x: 1.1, kb: 5, stop: .05, shock: .25, kind: 'bolt' }), 3)], [.30, c => c.trail(false)]] },
        { clip: 'hammer_b_4', dur: .74, cut: .48, walk: .25, turn: .5, lunge: [[.10, .23, 1.3]], at: [[.18, c => c.trail(true)], [.21, c => chop(c, { r: 2.4, w: .9, kind: 'light', sound: 'swing_m' })], [.24, c => { const at = onGround(c, c.pt(1.9)), l = c.hit({ circle: 2, at }, { x: 1.9, kb: 5, up: 6.5, stop: .09, shock: .5, big: true, kind: 'bolt' }); zeus(c, at.clone(), 1.8, 0, { hit: { x: 0 }, h: 10 }); c.fx.crack({ at, yaw: c.me.yaw, r: 1.7, color: '#3a3f66', glow: '#ffe45c', life: 1.2 }); chain(c, l, 4, .6); c.shake(.25, .16); }], [.34, c => c.trail(false)]] },
      ],
      air: { clip: 'hammer_b_air', dur: .7, cut: .46, walk: .5, air: true, armor: true, tick: land(.28), at: [[.02, c => c.jump(3)], [.17, c => { dive(24)(c); c.trail(true); }], [.28, c => { const at = c.pt(1.5); chain(c, c.hit({ circle: 2.6, at }, { x: 2.2, kb: 5, up: 6, stop: .08, shock: .5, big: true, kind: 'bolt' }), 4, .6); zeus(c, at, 2.2, 0, { hit: { x: 0 } }); c.fx.crack({ at, yaw: c.me.yaw, r: 2, color: '#3a3f66', glow: '#ffe45c', life: 1.3 }); c.shake(.3, .2); }], [.36, c => c.trail(false)]] },
      power: hurl({ x: 3, x2: 5, x3: 2, end: 4.2, cd: 4.5 }, u => [11.5 * Math.sin(PI * u) ** .8, 0]),
      sig: { clip: 'hammer_b_sig', dur: .86, cut: .66, cd: 13, walk: .1, turn: .4, armor: true, at: [[.24, c => c.sfx('swing_m', { pitch: .8 })], [.32, c => { c.fx.hit({ at: c.pt(.95, 0, .2), size: 1.8, kind: 'bolt' }); rod(c); }]] }, off(c) { c.data.rod?.leave(); },
    },
    b1: {
      name: 'Stormsinger', model: 'hammer_b1', hands: 'R', dmg: 22, near: 1.2, range: 7, colors: ['#4fdcff', '#1f2f68', '#e6fdff'], hold: 'hammer_b1_idle', run: 'hammer_b1_run', text: 'A hammer with strings. A small storm cloud sings along.', stats: { spd: 1.05 },
      lines: [['LMB', 'Swing, rise, whirl, and one big note'], ['Your cloud', 'Follows you and strikes everything you hit'], ['RMB', 'Thunder Loop: the hammer flies a wide circle'], ['Q', 'Storm Front: the cloud grows and rains lightning'], ['R', 'Judgement: the whole sky comes down']],
      on: { get: c => cloud(c), hit(c, f, h) { if (h.tag !== 'combo' && h.tag !== 'air') return; const D = c.data, t = c.run.time; if (t < (D.zap || 0)) return; D.zap = t + .11; bolt(c, f.pos.clone(), .55, 1.3); } }, off: c => c.data.cloud?.leave(),
      combo: [
        { clip: 'hammer_b1_1', dur: .52, cut: .30, walk: .45, turn: .45, lunge: [[.04, .15, 1]], at: [[.09, c => c.trail(true)], [.125, c => swing(c, -85, 85, { kind: 'water', life: .18, sound: 'swing_m' })], [.15, c => c.hit({ arc: 190, r: 3 }, { x: .9, kb: 4, stop: .05, shock: .2, kind: 'bolt' })], [.27, c => c.trail(false)]] },
        { clip: 'hammer_b1_2', dur: .52, cut: .30, walk: .45, turn: .45, lunge: [[.04, .15, .9]], at: [[.09, c => c.trail(true)], [.125, c => swing(c, 85, -85, { kind: 'water', life: .18, tilt: -24, sound: 'swing_m' })], [.15, c => c.hit({ arc: 190, r: 3 }, { x: .9, kb: 3, up: 5, stop: .05, shock: .2, kind: 'bolt' })], [.27, c => c.trail(false)]] },
        { clip: 'hammer_b1_3', dur: .7, cut: .48, walk: .8, turn: .4, lunge: [[.10, .40, 1.6]], at: [[.12, c => c.trail(true, { life: .24 })], [.15, c => swing(c, 90, -270, { kind: 'water', life: .24, sweep: .13, r: 2.7, sound: 'swing_m' })], [.29, c => swing(c, 90, -270, { kind: 'water', life: .24, sweep: .13, r: 2.9, up: 1, sound: 'swing_m' })], ...[.19, .28, .37].map((t, i) => [t, c => c.hit({ circle: 3.1 }, { x: .55, kb: i > 1 ? 6 : 0, up: 2.5, stop: .03, shock: .2, kind: 'bolt' })]), [.46, c => c.trail(false)]] },
        { clip: 'hammer_b1_4', dur: .98, cut: .62, walk: .2, turn: .4, armor: true, at: [[.10, c => c.sfx('magic_s', { pitch: 1.2, vol: .5 })], [.32, c => { const at = onGround(c, c.pt(.5)); c.hit({ circle: 4.3, at }, { x: 2.5, kb: 8, up: 7, stop: .1, shock: .6, big: true, kind: 'bolt' }); c.fx.ring({ at, r: 5, h: 1.2, color: '#4fdcff', core: '#e6fdff', life: .4, kind: 'water' }); c.fx.ring({ at, r: 3.2, color: '#e6fdff', life: .3, kind: 'glow', delay: .06 }); c.fx.crack({ at, yaw: c.me.yaw, r: 2.4, color: '#2f3a66', glow: '#4fdcff', life: 1.4 }); const L = c.foes(at, 6 * c.k); for (let i = 0; i < 4; i++) c.after(.07 + i * .07, () => { const f = L[i % Math.max(1, L.length)]; bolt(c, f ? f.pos.clone() : from(at, i * 1.57 + c.me.yaw, 3 * c.k), .7, 1.5); }); c.sfx('bell', { pitch: .8 }); c.sfx('thunder', { vol: .5 }); c.shake(.35, .24); }]] },
      ],
      air: { clip: 'hammer_b_air', dur: .7, cut: .46, walk: .5, air: true, armor: true, tick: land(.28), at: [[.02, c => c.jump(3)], [.17, c => { dive(24)(c); c.trail(true); }], [.28, c => { const at = c.pt(1.5); c.hit({ circle: 2.9, at }, { x: 2.4, kb: 5, up: 6, stop: .08, shock: .5, big: true, kind: 'bolt' }); for (let i = 0; i < 4; i++) c.after(i * .05, () => bolt(c, from(at, i * 1.57, 2.1 * c.k), .7, 1.4)); c.fx.ring({ at, r: 3.6, h: .9, color: '#4fdcff', life: .35, kind: 'water' }); c.shake(.32, .2); }], [.36, c => c.trail(false)]] },
      power: hurl({ x: 6, x2: 10, x3: 4, end: 4.8, cd: 4.5, zap: .9, r: 1.8 }, u => [6.2 * (1 - Math.cos(2 * PI * u)), 5.6 * Math.sin(2 * PI * u)]),
      sig: { clip: 'hammer_b1_4', dur: .98, cut: .62, cd: 12, walk: .2, turn: .4, armor: true, range: 14, at: [[.05, c => c.sfx('magic_l', { pitch: .8 })], [.32, c => { const f = c.nearest(c.pt(6), 7), at = onGround(c, f ? f.pos.clone() : c.pt(6)), e = c.data.cloud; if (e) { e.at = at; e.left = 6.2; e.next = .35; } c.fx.decal({ at, r: 6.4, kind: 'glyph', color: '#4fdcff', life: 6.2 }); c.fx.ring({ at: c.pt(), r: 3, h: .8, color: '#4fdcff', life: .4, kind: 'water' }); c.sfx('thunder', { vol: .7 }); c.shake(.3, .2); }]] },
      ult: { clip: 'hammer_b1_ult', dur: 3.6, cut: 3.1, charge: 45, walk: 0, turn: .3, armor: true, lock: true, range: 12, at: [
        [.20, c => { c.sfx('wind_l', { pitch: .8 }); c.fx.ring({ at: c.pt(), r: 3, color: '#4fdcff', life: .4, kind: 'glow' }); }], [.42, c => {
          const mid0 = c.eye = onGround(c, c.pt(6.5)), g = new THREE.Group(), L = []; for (let i = 0; i < 9; i++) { const o = c.prop('cloud'), a = i / 9 * 6.283; o.position.set(Math.sin(a) * 6.4, (i % 2) * .7, Math.cos(a) * 6.4); o.rotation.y = a + (i % 3); g.add(o); L.push(o); } g.position.copy(mid0).setY(mid0.y + 6.4 * c.k); let next = .15; c.sfx('thunder', { pitch: .7 }); c.halo = c.fx.swirl({ follow: () => c.me.pos, r: 1.6, h: 3, color: '#4fdcff', core: '#ffffff' });
          c.sky = c.ent({ obj: g, life: 3.1, update(e, dt, t) { const u = t > 2.7 ? 1 - (t - 2.7) / .4 : ease(t / .4); g.rotation.y += dt * 1.1; for (const o of L) o.scale.setScalar(Math.max(.01, u) * 2.3 * c.k); if (t > 2.05 || (next -= dt) > 0) return; next = .062; const F = c.foes(mid0, 12 * c.k), f = F.length && c.rand() < .8 ? F[c.rand() * F.length | 0] : null, at = f ? f.pos.clone() : from(mid0, c.rand() * 6.28, (1.5 + c.rand() * 8.5) * c.k); zeus(c, at, 1.8, 4, { h: 6.4, shock: .4, vol: .32 }); if (c.rand() < .3) c.shake(.2, .15); } }); }],
        [2.52, c => { c.halo?.stop(); c.trail(true, { life: .26 }); c.sfx('swing_l', { pitch: .6 }); }], [2.61, c => chop(c, { r: 3, w: 1.6, kind: 'water' })], [2.64, c => { const at = onGround(c, c.pt(4.6)); c.trail(false); for (let i = 0; i < 3; i++) c.fx.strike({ at, color: '#4fdcff', core: '#ffffff', r: 4.4 - i, h: 15, delay: i * .05 }); c.hit({ circle: 9, at }, { x: 30, kb: 13, up: 10, shock: 1, stun: 1, stop: .18, tag: 'ult', big: true, kind: 'bolt' }); c.fx.boom({ at: at.clone().setY(at.y + 1), r: 4.4, kind: 'light', color: '#4fdcff', color2: '#e6fdff', life: .42 }); c.fx.ring({ at, r: 10.5, w: 2, h: 1.6, color: '#4fdcff', core: '#ffffff', life: .5, kind: 'water' }); c.fx.crack({ at, yaw: c.me.yaw, r: 7, color: '#2f3a66', glow: '#4fdcff', life: 3, forks: 8 });
          const L = c.foes(at, 13 * c.k).slice(0, 10); for (const f of L) c.fx.bolt({ from: at.clone().setY(at.y + 1), to: mid(f), color: '#4fdcff', w: .2, life: .35, forks: 3 }); c.sfx('thunder', { pitch: .6 }); c.sfx('bell', { pitch: .5 }); c.shake(1, .7); c.punch(-6); }]], end: c => c.halo?.stop() },
    },
    b2: {
      name: 'Magnetar', model: 'hammer_b2', hands: 'R', dmg: 35, near: 1.3, range: 7.5, colors: VIOLET, hold: 'hammer_b2_idle', run: 'hammer_b2_run', text: 'A magnet with two moods. Pull them into one heap, then blow the heap away.',
      lines: [['LMB', 'Violet: every hit drags them together. Orange: every hit throws them away'], ['RMB', 'Switch: one great pull, or one great push'], ['Heaps', 'The closer they stand together, the more it hurts'], ['Q', 'Iron Orbit: scrap metal circles around you'], ['R', 'Collapse: hold a small black star, then let it fall']],
      mul: (c, f) => 1 + Math.min(4, c.foes(f.pos, 1.5).length - 1) * .09, on: { get(c) { c.data.push = false; } },
      combo: [
        { clip: 'hammer_b2_1', dur: .66, cut: .42, walk: .35, turn: .4, lunge: [[.12, .26, .8]], at: [[.20, c => c.trail(true, { color: hue(c)[0] })], [.265, pull1(-85, 85, 0)], [.40, c => c.trail(false)]] },
        { clip: 'hammer_b2_2', dur: .66, cut: .42, walk: .35, turn: .4, lunge: [[.12, .26, .8]], at: [[.20, c => c.trail(true, { color: hue(c)[0] })], [.265, pull1(85, -85, 0)], [.40, c => c.trail(false)]] },
        { clip: 'hammer_b2_3', dur: 1.02, cut: .74, walk: .15, turn: .5, armor: true, lunge: [[.36, .44, .8]], at: [...[.14, .22, .30, .38].map(t => [t, c => { if (!c.data.push) drag(c, c.pt(2, 0, .8), 7.5, 4.4, .12, 5); }]), [.12, c => { const C = hue(c); c.glow = c.fx.swirl({ at: c.pt(2, 0, .1), r: 2.2, h: 1.8, color: C[0], core: C[2] }); c.sfx('dark', { pitch: 1.3, vol: .5 }); }], [.41, c => { c.trail(true, { color: hue(c)[0] }); c.glow?.stop(); }], [.46, poleSlam], [.56, c => c.trail(false)]], end: c => c.glow?.stop() },
      ],
      air: flip({ r: 2.9, x: 2.3, glow: '#c85bff', bits: ['#8a93b0', '#4a3a8a', '#c85bff'], kind: 'void' }, (c, at) => { if (c.data.push) { c.hit({ circle: 5.5, at }, { x: .6, kb: 16, up: 6, kind: 'blunt', ...ZONE }); c.fx.ring({ at, r: 6, color: ORANGE[0], life: .35, kind: 'glow' }); } else drag(c, at.clone().setY(at.y + .7), 7, 5.5, .3, 6); }),
      power: { clip: 'hammer_b2_switch', dur: .72, cut: .48, cd: 3.2, walk: .3, turn: .7, armor: true, range: 11, at: [[.06, c => c.sfx('dark', { pitch: 1.4, vol: .5 })], [.21, c => {
        c.data.push = !c.data.push; const P = c.data.push, C = hue(c), at = c.pt(1.9, 0, .8); c.setLook(P ? 'hammer_b2x' : 'hammer_b2', { hold: true }); c.fx.hit({ at: c.pt(1.7, 0, 1.4), size: 2, kind: P ? 'metal' : 'void', color: C[0] }); c.shake(.35, .22); c.sfx(P ? 'bass' : 'magic_l', { pitch: P ? 1 : .7 });
        if (P) { c.hit({ arc: 150, r: 9 }, { x: 8, kb: 21, up: 6, stop: .09, kind: 'metal', big: true }); c.fx.wave({ at: c.pt(1), yaw: c.me.yaw, len: 9, w: 8, h: 1.9, color: C[0], core: C[2], life: .32, kind: 'light' }); c.fx.boom({ at, r: 2.3, kind: 'fire', color: C[0], color2: C[2], life: .3 }); c.punch(3); }
        else { const L = drag(c, at, 11.5, 12, .2, 10); c.hit({ circle: 11.5, at }, { x: 7, kb: 0, stun: .7, stop: .08, kind: 'void', tag: 'power' }); c.fx.boom({ at, r: 2.3, kind: 'void', color: C[0], color2: C[2], life: .4 }); c.fx.ring({ at, r: 9, color: C[0], life: .3, kind: 'glow' }); for (let i = 1; i < 4; i++) c.after(i * .08, () => drag(c, at, 11.5, 7, .1, 4)); if (L.length > 3) c.sfx('chain'); c.punch(-3); } }]] },
      sig: { clip: 'hammer_b2_3', dur: 1.02, cut: .70, cd: 12, walk: .2, turn: .4, armor: true, at: [[.12, c => { c.sfx('chain', { pitch: .7 }); c.fx.swirl({ at: c.pt(), r: 3.2, h: 2.2, color: hue(c)[0], core: hue(c)[2], life: .6 }); }], [.46, c => { const at = c.pt(1.9); c.hit({ circle: 3, at }, { x: 3, kb: 3, up: 6, stop: .1, kind: 'metal', big: true }); thud(c, at, 2.6, { glow: hue(c)[0], bits: ['#8a93b0', '#4d5878', hue(c)[0]] }); orbit(c); c.shake(.4, .22); }]] },
      ult: { clip: 'hammer_b2_ult', dur: 3.6, cut: 3.1, charge: 45, walk: .1, turn: .2, armor: true, lock: true, range: 12, at: [[.24, c => c.sfx('dark', { pitch: .7 })], [.40, c => {
        const g = c.eye = onGround(c, c.pt(6)), p = g.clone().setY(g.y + 2.5 * c.k), obj = c.prop('star'), C = VIOLET; let next = .1, n = 0; obj.position.copy(p); c.fx.decal({ at: g, r: 9, kind: 'glyph', color: C[0], life: 2.4 }); c.halo = c.fx.swirl({ at: g, r: 5.4, h: 3.4, color: C[0], core: C[2] });
        c.star = c.ent({ obj, life: 2.6, update(e, dt, t) { const fall = c.run_.over ? 1 : lim((c.run_.t - 2.62) / .13), s = (.15 + 1.25 * ease(t / 2)) * (1 + Math.sin(t * 30) * .03) * c.k * (1 - fall); obj.scale.setScalar(Math.max(.01, s)); obj.rotation.y += dt * (3 + t * 4); obj.rotation.x = Math.sin(t * 2) * .3; obj.position.copy(p).setY(p.y - fall * 2.2); if (c.run_.over) return false; if (t > 2.15 || (next -= dt) > 0) return; next = .14; drag(c, p, 13, 3.3 + t, 1, 6); if (n++ % 3 === 0) { c.shake(.12 + t * .1, .4); c.sfx('dark', { at: p, pitch: .8 + t * .3, vol: .5 }); } } }); }],
        [2.62, c => { c.trail(true, { color: VIOLET[0], life: .24 }); c.sfx('swing_l', { pitch: .6 }); }], [2.72, c => chop(c, { r: 3, w: 1.6, kind: 'void' })], [2.77, c => { const at = c.eye, up = at.clone().setY(at.y + 1.2); c.trail(false); c.halo?.stop(); c.hit({ circle: 10, at }, { x: 40, kb: 18, up: 11, stop: .2, tag: 'ult', big: true, kind: 'void' }); c.fx.boom({ at: up, r: 5, kind: 'void', color: VIOLET[0], color2: VIOLET[2], life: .5 }); c.fx.ring({ at, r: 12, w: 2, h: 1.8, color: VIOLET[0], core: '#ffffff', life: .5, kind: 'glow' }); c.fx.crack({ at, yaw: 0, r: 8, color: '#2a1c52', glow: VIOLET[0], life: 3, forks: 8 }); c.fx.shards({ at: up, n: 26, colors: ['#8a93b0', '#4a3a8a', '#c85bff'], speed: 13, up: 8, size: .32, life: 1.2 }); thud(c, c.pt(1.9), 2.6, { glow: VIOLET[0] }); c.sfx('e_boom', { at, pitch: .5 }); c.sfx('bass', { pitch: .6 }); c.shake(1, .75); c.punch(-7); }]], end: c => c.halo?.stop() },
    },
  },
};
