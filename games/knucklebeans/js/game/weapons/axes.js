// AXES, "Nip & Tuck": two hand axes. Fast, whirling, playful.
//   base Nip & Tuck         five quick cuts that get faster and faster; both axes fly a loop and come back
//   a  Cyclone Cutters      wind: hold to spin like a top, longer = wider and stronger
//      a1 Hurricane Crown   a ring of wind axes always circles you and grows while you fight
//      a2 Skyshredders      every cut flies you to the next enemy
//   b  Heartwood Hatchets   wood: thrown axes stay stuck, then all come back at once
//      b1 Timberlord        where a thrown axe lands a tree grows and falls
//      b2 Hundredfold       every hit splits an axe in two
// Models: assets/w_axes.glb (axes*_R, axes*_L, windaxe, fly, tree, tree2, bigtree, stump, log, totem). Clips: assets/anim_axes.glb.
import * as THREE from 'three';

const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, UP = new V3(0, 1, 0), FWD = new V3(0, 0, 1);
const lim = u => u < 0 ? 0 : u > 1 ? 1 : u, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = u => 1 - (1 - lim(u)) ** 3, over = u => 1 + 2.7 * (lim(u) - 1) ** 3 + 1.7 * (lim(u) - 1) ** 2, near0 = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const turned = a => ((a + PI) % TAU + TAU) % TAU - PI, yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), flat = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const mid = (f, k = .55) => new V3(f.pos.x, f.pos.y + Math.min(f.h * k, 2.4), f.pos.z);
const from = (p, yaw, m, side = 0) => new V3(p.x + Math.sin(yaw) * m + Math.cos(yaw) * side, p.y, p.z + Math.cos(yaw) * m - Math.sin(yaw) * side);
const onGround = (c, p, up = .03) => { const y = c.ground(p.x, p.z), h = c.me.y0 ?? c.me.pos.y; p.y = (Math.abs(y - h) > 1.6 ? h : y) + up; return p; };
const ZONE = { stop: 0, tag: 'zone' }, TICK = { stop: 0, tag: 'zone', soft: true, kb: 0 };
const EARTH = ['#8a6a4c', '#6b5140', '#b0905f'], DUST = '#e6d5b2', LEAF = ['#8fce4a', '#5fa83c', '#c6ea6a', '#a5713f'], CHIPS = ['#c98f55', '#8a5a36', '#e9c48a', '#8fce4a'];

// ---------- the cuts ----------
/** what everybody sees of a cut. h: which axe */
function swing(c, a, b, o = {}) {
  const F = c.form; c.fx.slash({ at: c.pt(o.ahead ?? .1, 0, o.up ?? .78), yaw: c.me.yaw, r: 2.5, w: 1.3, from: a, to: b, pitch: 15, tilt: a > b ? 7 : -7, color: F.tones[o.h === 'L' ? 1 : 0], core: F.colors[2], life: .22, sweep: .055, kind: F.cut || 'steel', ...o });
  if (o.sound !== null) c.sfx(o.sound || 'swing_s', { pitch: (o.pitch0 || 1) * (.94 + c.rand() * .14), vol: .7 });
}
const chop = (c, o = {}) => swing(c, 112, -24, { at: c.pt(.25, o.side || 0, 1.0), tilt: 90, pitch: 0, r: 2.35, w: 1.05, ...o });
/** the two axes draw a whole circle together. i: first or second half of the turn */
const round = (c, i, o = {}) => { for (const h of ['R', 'L']) swing(c, -95 + 180 * i + (h === 'L' ? 180 : 0), 95 + 180 * i + (h === 'L' ? 180 : 0), { h, tilt: 0, sweep: .11, life: .23, sound: h === 'L' ? null : 'swing_m', ...o }); };
const thump = (c, at, r, o = {}) => { onGround(c, at); c.fx.ring({ at, r, h: .5, color: DUST, life: .34, kind: 'dust' }); c.fx.shards({ at, n: o.n || 8, colors: o.colors || EARTH, speed: 4.5, up: 5.5, size: .17, life: .7, r: .7 }); if (o.crack) c.fx.crack({ at, yaw: c.me.yaw, r: o.crack, w: .5, color: '#5c4636', glow: o.glow, life: 1.2 }); return at; };
/** the blow at time T waits until the feet are on the ground, however high the jump was */
const land = T => (c, t, dt) => { if (t >= T || t < T - .06) return; if (c.me.air && (c.fell = (c.fell || 0) + dt) < .8) c.run_.t = T - .06; else c.run_.t = Math.max(t, T - .001); };
const dive = v => c => { if (c.local) { c.me.leap(-v); c.me.slam = true; } };
/** the legs follow the clip too, also while the bean walks or flies */
const whole = (c, dt) => { const m = c.me; m.model.anim.whole = m.air || Math.hypot(m.vel.x, m.vel.z) > 1.2 ? Math.exp(16 * dt) : 1; };
/** a button that is pressed while a held move loops gets its turn */
const giveWay = c => { if (!c.local) return; const I = c.run.input, M = c.run_, cd = c.me.cd; if (M.t < M.cut && (I.peek('jump') || I.peek('power', .3) && cd.power <= 0 || I.peek('sig', .3) && cd.sig <= 0)) M.t = M.cut; };
const safe = (c, s) => { if (c.local) c.me.inv = Math.max(c.me.inv, s); };

// ---------- things that fly ----------
/** a model that turns around a point m above its grip */
function wrap(c, name, m, k = 1) { const g = new THREE.Group(), o = c.prop(name); o.position.y = -m; g.add(o); g.rotation.order = 'YXZ'; g.scale.setScalar(c.k * k); return g; }
const ribbon = (c, g, a, b, o) => c.fx.trail({ base: () => g.localToWorld(new V3(0, a, 0)), tip: () => g.localToWorld(new V3(0, b, 0)), color: c.form.tones[0], core: c.form.colors[2], life: .15, ...o });
/** the hand is empty for s seconds, then a new axe is in it */
function empty(c, h, s) {
  const o = c.me.model.edge?.[h]?.obj; if (!o) return; const k = o.userData.k0 ??= o.scale.x; o.visible = false;
  c.after(s / c.run_.speed, () => { o.visible = true; c.ent({ life: .15, update(e, dt, t) { o.scale.setScalar(k * Math.max(.05, over(t / .15))); }, end() { o.scale.setScalar(k); } }); });
}
/** the first enemy in the direction of a throw */
function ahead(c, p, yaw, far, wide = .42) { let b = null, bd = 1e9; for (const f of c.foes(from(p, yaw, far / 2), far / 2 + 1)) { if (f.dead) continue; const d = flat(p, f.pos), a = Math.abs(turned(yawTo(p, f.pos) - yaw)); if (d - f.r > far || a > wide + Math.asin(Math.min(1, f.r / Math.max(d, .1))) && d > f.r + 1) continue; const s = d + a * 5; if (s < bd) { bd = s; b = f; } } return b; }

// ---------- base ----------
const FULL = 10;
/** every swing that finds somebody makes the next one faster */
function frenzy(c) {
  const D = c.data; if (!c.foes(c.pt(1.1), 2.8 * c.k).length) return; D.fz = Math.min(FULL, (D.fz || 0) + 1); D.fzT = 1.7; c.buff('frenzy', { dur: 1.7, atk: D.fz * .05, n: D.fz, icon: 'axes' });
  if (D.fz === FULL && !D.hot) { D.hot = true; c.fx.ring({ at: c.pt(0, 0, .05), r: 2.4, h: .7, color: '#ffc04a', life: .4, kind: 'glow' }); c.sfx('glint', { pitch: 1.2 }); }
}
const heat = c => { const n = c.data.fz || 0; return { r: 2.45 + n * .045, w: 1.25 + n * .035, pitch0: 1 + n * .025, ...(c.data.hot ? { color: '#ffb040', core: '#ffffff' } : null) }; };
const nip = (clip, h) => ({ clip, dur: .42, cut: .20, walk: .55, turn: .6, lunge: [[.02, .11, .6]], at: [[.05, c => c.trail(true, { hands: h, life: .12 })], [.07, c => { const s = h === 'R' ? 1 : -1; swing(c, -104 * s, 76 * s, { h, tilt: -27 * s, ...heat(c) }); }],
  [.11, c => { c.hit({ arc: 175, r: 2.5 }, { x: .8, kb: 2.2, stop: .035 }); frenzy(c); }], [.20, c => c.trail(false)]] });
/** both axes fly a loop: out on their own side, across, and back on the other side */
function loop(c, h) {
  const s = h === 'R' ? -1 : 1, g = wrap(c, c.form.model + '_' + h, .55, 1.55), T = .55 / c.run_.speed, yaw = c.me.yaw, o = c.pt(.5, 0, .95), p = o.clone(), sets = [new Set(), new Set()], tr = ribbon(c, g, .1, .85, { color: c.form.tones[s > 0 ? 1 : 0], life: .2 });
  c.ent({ obj: g, life: T, update(e, dt, t) {
    const u = lim(t / T), b = c.pt(.5, 0, .95); b.lerpVectors(o, b, ease(u * u)); g.scale.setScalar(c.k * (1 + .55 * Math.sin(PI * u))); p.copy(from(b, yaw, 7.8 * c.k * Math.sin(PI * u), s * (.35 + 2.5 * Math.sin(TAU * u)))); g.position.copy(p); g.rotation.set(.12, t * 30 * s, PI / 2 * s);
    c.hit({ circle: 2.1, at: p }, { x: 4.4, once: sets[u < .5 ? 0 : 1], kb: 3, up: 2.5, stop: .035, tag: 'power' });
  }, end() { tr.stop(); } });
}

// ---------- a: wind ----------
const gust = c => c.held > 1.5 ? 2 : c.held > .6 ? 1 : 0;
function spin(c, i) {
  const g = gust(c), r = 2.6 + .6 * g, C = c.form.colors; round(c, i, { r: r + .15, w: 1.1 + .2 * g, pitch: 11, pitch0: 1 + g * .14 }); c.hit({ circle: r }, { x: .8 + .1 * g, pull: 1.7, stop: .015 });
  if (g > (c.g || 0)) { c.g = g; c.sw?.stop(); c.sw = c.fx.swirl({ follow: () => c.me.pos, r: 1.7 + .55 * g, h: 1.7 + .5 * g, color: C[0], core: C[2] }); c.sfx('wind_l', { pitch: .9 + g * .2, vol: .7 }); c.fx.ring({ at: c.pt(0, 0, .05), r: r + .8, h: .6, color: C[0], core: C[2], life: .32, kind: 'glow' }); }
}
/** a whirlwind that hunts by itself */
function twister(c, at, yaw, o = {}) {
  const F = c.form, C = F.colors, S = o.size || 1, p = at.clone(), sw = c.fx.swirl({ follow: () => p, r: 1.45 * S, h: 3 * S, color: C[0], core: C[2] }), g = new THREE.Group(), L = [0, 1, 2].map(() => { const a = c.prop('windaxe'); a.rotation.order = 'YXZ'; a.scale.setScalar(1.25 * S * c.k); g.add(a); return a; }); let dir = yaw, next = .06; c.sfx('wind_l', { pitch: 1.05 });
  c.ent({ obj: g, life: o.life || 3, update(e, dt, t) {
    const f = t > .3 && c.nearest(p, 10), d = f ? flat(p, f.pos) : 9; if (f) dir += turned(yawTo(p, f.pos) - dir) * (1 - Math.exp(-7 * dt)); const v = (t < .3 ? 13 : 7.5) * (d < 1 ? .2 : 1) * dt; c.run.world.move(p, Math.sin(dir) * v, Math.cos(dir) * v, .5); onGround(c, p, .04); g.position.copy(p);
    L.forEach((a, i) => { const A = t * 12 + i * TAU / 3, r = (.75 + i * .33) * S * c.k; a.position.set(Math.sin(A) * r, (.5 + i * .72) * S * c.k, Math.cos(A) * r); a.rotation.set(0, A + PI / 2, 1.15); });
    if (t > next) { next += .2; c.hit({ circle: 2.4 * S, at: p }, { ...TICK, x: o.x ?? 1.5, pull: 2.6 }); }
  }, end() { sw.stop(); c.fx.ring({ at: onGround(c, p), r: 2.8 * S, h: .9, color: C[0], core: C[2], life: .36, kind: 'glow' }); c.hit({ circle: 3 * S, at: p }, { ...ZONE, x: (o.x ?? 1.5) * 2, kb: 6, up: 8 }); c.sfx('wind_s', { at: p }); } });
}
/** Updraft: everything goes up, cuts in the air, and down again with a blow. o.mid(c, i): the cuts */
const updraft = o => { const wait = land(1.23); return { clip: 'axes_a_sig', dur: 2.1, cut: 1.62, cd: o.cd || 11, walk: .4, turn: .1, armor: true, air: true, range: 4, tick(c, t, dt) { whole(c, dt); wait(c, t, dt); }, at: [
  [.04, c => { c.sfx('wind_s', { pitch: .7 }); c.fx.swirl({ at: c.pt(), r: o.r * .8, h: .9, color: c.form.colors[0], core: c.form.colors[2], life: .3 }); }],
  [.30, c => { const C = c.form.colors, at = c.pt(0, 0, .05); c.sw = c.fx.swirl({ at, r: o.r * .52, h: 5.4, color: C[0], core: C[2] }); c.fx.ring({ at, r: o.r, h: 1, color: C[0], core: C[2], life: .4, kind: 'glow' }); c.fx.shards({ at, n: 14, colors: [C[0], C[2], ...EARTH], speed: 3, up: 11, size: .17, life: .9, r: o.r * .5 }); c.hit({ circle: o.r }, { x: o.x[0], up: 11, kb: 0, stop: .06 }); c.jump(13.2); c.trail(true, { life: .2 }); c.sfx('wind_l', { pitch: .8 }); c.shake(.3, .2); c.punch(5); }],
  [.72, c => { if (c.local) c.me.float = .33; }], ...[.50, .68, .86].map((t, i) => [t, c => { o.mid(c, i); c.hit({ circle: o.r - .6, at: c.pt(0, 0, -1.6) }, { x: o.x[1], up: 5.5, pull: 1.4, stop: .025 }); }]),
  [1.05, c => { c.sw?.stop(); dive(20)(c); c.sfx('swing_l', { pitch: 1.1 }); }], [1.17, c => { chop(c, { side: .34, r: 3.1, h: 'L' }); chop(c, { side: -.34, r: 3.1, sound: null }); }],
  [1.23, c => { const C = c.form.colors, at = thump(c, c.pt(.6), o.r, { n: 12, crack: 2.6, glow: C[0] }); c.trail(false); c.hit({ circle: o.r }, { x: o.x[2], kb: 8, up: 6, stop: .13, big: true }); for (const i of [0, 1]) c.fx.ring({ at, r: o.r * (.7 + i * .45), h: 1.3 - i * .4, color: C[0], core: C[2], life: .34 + i * .12, kind: 'glow', delay: i * .07 }); c.fx.light({ at, color: C[0], power: 2, r: 12, life: .3 }); c.sfx('quake_l', { pitch: 1.2 }); c.shake(.6, .34); c.punch(-5); o.end?.(c, at); }]
], end(c) { c.sw?.stop(); } }; };
/** out of the air like a top */
const topDown = o => ({ clip: 'axes_a_air', dur: .82, cut: .58, walk: .6, air: true, armor: true, tick(c, t, dt) { whole(c, dt); land(.37)(c, t, dt); }, at: [[.02, c => { c.jump(4.5); c.trail(true); }], ...[.10, .19, .28].map((t, i) => [t, c => { round(c, i % 2, { r: 2.3, w: 1, life: .16 }); c.hit({ circle: 2.2 }, { x: o.x * .22, pull: 1, stop: .02 }); }]), [.24, dive(16)],
  [.37, c => { const C = c.form.colors, at = thump(c, c.pt(), o.r); c.trail(false); c.hit({ circle: o.r }, { x: o.x, kb: 6, up: 7, stop: .09, big: true }); c.fx.ring({ at, r: o.r + .5, h: 1, color: C[0], core: C[2], life: .34, kind: 'glow' }); c.sfx('quake_s', { pitch: 1.2 }); c.shake(.32, .2); o.end?.(c, at); }]] });

// ---------- a1: the crown ----------
/** axes of wind that always circle the bean: more and wider the longer the fight lasts */
function crown(c) {
  const F = c.form, g = new THREE.Group(), L = []; for (let i = 0; i < 8; i++) { const a = c.prop('windaxe'); a.rotation.order = 'YXZ'; a.s = .01; a.A = i / 8 * TAU; g.add(a); L.push(a); }
  const tr = [0, 2, 5].map(i => c.fx.trail({ base: () => L[i].localToWorld(new V3(0, .05, 0)), tip: () => L[i].localToWorld(new V3(0, .43, 0)), color: F.colors[0], core: F.colors[2], life: .2 }));
  return c.ent({ obj: g, pow: 0, R: 2, out: 0, turn: 0, next: .3, rise: 0, big: 0, wall: -1, update(e, dt, t) {
    const m = c.me, k = c.k; if (m.form !== F || m.dead || m.gone) return false; e.pow = lim(e.pow + dt * (c.foes(m.pos, 6).length ? .15 : -.09)); e.out = near0(e.out, 0, 5, dt); e.big = near0(e.big, e.giant ? 1 : 0, 7, dt); e.rise = near0(e.rise, e.up || 0, 9, dt); const wall = e.wall >= 0, w = e.wall; if (wall && (e.wall += dt) > .56) e.wall = -1;
    const n = e.giant || wall ? 8 : 3 + Math.floor(e.pow * 5.01), R = wall ? (w < .3 ? 2 + 6.6 * ease(w / .3) : 8.6 - 6.4 * lim((w - .3) / .22) ** 2) : 2.15 + 1.2 * e.pow + e.out; e.R = wall ? R : near0(e.R, R, 13, dt); e.turn += dt * (4.4 + 2.4 * e.pow + (wall ? 5 : 0) + e.big * 1.5); g.position.copy(m.pos);
    L.forEach((a, i) => { a.s = near0(a.s, i < n ? 1 : 0, 9, dt); a.visible = a.s > .03; a.A += turned(i / n * TAU - a.A) * (1 - Math.exp(-6 * dt)); const A = a.A + e.turn, B = e.big, r = (e.R * (1 - B) + (1.9 + i * .6) * B) * k, y = (.78 + .16 * Math.sin(t * 3 + i * 2)) * (1 - B) + (.7 + (i % 4) * 1.05) * B + e.rise; a.position.set(Math.sin(A) * r, y * k, Math.cos(A) * r); a.rotation.set(0, A + PI / 2, 1.2 - B * .3); a.scale.setScalar(a.s * k * (1.35 + 1.75 * B)); });
    if (t > e.next) { e.next = t + .3; if (!e.giant && !wall) c.hit({ circle: e.R + .6 }, { ...TICK, x: .4 }); }
  }, end() { for (const x of tr) x.stop(); } });
}
const crownOf = c => c.data.crown && !c.data.crown.dead ? c.data.crown : c.data.crown = crown(c);
const whirl = (clip, s, second) => ({ clip, dur: .62, cut: .42, walk: .45, turn: .4, armor: false, lunge: [[.05, .16, 1.1]], tick: (c, t, dt) => whole(c, dt), at: [[.08, c => c.trail(true, { life: .17 })], [.11, c => { swing(c, -120 * s, 70 * s, { r: 3, w: 1.6 }); swing(c, 60 * s, 250 * s, { r: 3, w: 1.6, h: 'L', sound: 'swing_m' }); }], [.16, c => c.hit({ circle: 3.1 }, { x: 1, kb: 2, stop: .04 })],
  [.25, c => { swing(c, -120 * s, 80 * s, { r: 3.3, w: 1.7, sound: 'swing_m' }); }], [.30, second], [.44, c => c.trail(false)]] });

// ---------- a2: through the air ----------
/** the next enemy: near, and not the one that was cut last */
function seek(c, far = 9.5) {
  const m = c.me, D = c.data; if (!c.local) return; const last = D.last || (D.last = []), w = m.wish ?? m.yaw; let b = null, bs = 1e9; for (const f of c.foes(m.pos, far * c.k)) { if (f.dead || f.st === 'spawn') continue; const s = flat(m.pos, f.pos) - f.r + Math.abs(turned(yawTo(m.pos, f.pos) - w)) * (m.wish !== null ? 2.2 : .7) + (f.boss ? -2 : last.includes(f) ? 5 : 0); if (s < bs) { bs = s; b = f; } }
  m.target = b; if (b) { m.aim = yawTo(m.pos, b.pos); last.unshift(b); last.length = Math.min(last.length, 2); }
}
/** flies to the target so that the cut lands at time T of the move; stays about `high` metres above the ground */
function flyTo(c, T, high) {
  c.fx.ghost(c.me.model.obj, { color: c.form.tones[c.rand() < .5 ? 0 : 1], life: .26 }); if (!c.local) return; const m = c.me, f = m.target, s = (T - .02) / c.run_.speed, h = m.pos.y - (m.y0 ?? m.pos.y); let yaw = m.aim ?? m.yaw, d = 2.6; if (f && !f.dead) { yaw = yawTo(m.pos, f.pos); d = clamp(flat(m.pos, f.pos) - f.r - .7, 0, 10); }
  m.yaw = yaw; c.push(Math.sin(yaw), Math.cos(yaw), d, s); c.jump(clamp((high - h) / s + 13.5 * s, 2.2, 10.5));
}
/** goes on behind the enemy, so that the next cut comes from the other side */
const pass = (c, m) => { if (c.local) c.push(Math.sin(c.me.yaw), Math.cos(c.me.yaw), m, .12 / c.run_.speed); };
const hop = (clip, dur, cut, T, o) => ({ clip, dur, cut, walk: .35, turn: 0, air: true, range: 9, tick: (c, t, dt) => whole(c, dt), at: [[0, c => seek(c)], [.02, c => { flyTo(c, T, o.high || 1.05); c.trail(true, { hands: o.hands || 'RL', life: .2 }); }], [T - .045, o.fx], ...(o.hits || [T]).map((t, i, l) => [t, c => { c.hit({ circle: o.r || 2.8, ahead: .7 }, { x: o.x / l.length, kb: 1.5, up: 3, stop: .045, ...o.hit }); if (i === l.length - 1) o.end ? o.end(c) : pass(c, 1.7); }]), [cut, c => c.trail(false)]] });

// ---------- b: throwing ----------
const CHIP = (c, at, n = 5) => c.fx.shards({ at, n, colors: c.form.bits || CHIPS, speed: 3.4, up: 4, size: .13, life: .6 });
/** splinters jump from the wood into the five nearest enemies */
function splinter(c, at, f, x) {
  const done = new Set([f]); for (let i = 0; i < 5; i++) { const g = c.nearest(at, 4.4 * c.k, done); if (!g) break; done.add(g); const q = mid(g); c.fx.beam({ from: at, to: q, w: .075, color: c.form.colors[0], core: c.form.colors[2], life: .1 }); c.fx.shards({ at: q, n: 2, colors: CHIPS, speed: 2, up: 3, size: .11, life: .4 }); c.hit({ list: [g] }, { ...ZONE, x, kb: 1.5, kind: 'wood', soft: true }); }
}
/** a thrown hatchet. It flies, bites, stays stuck in the enemy or in the ground and waits until it is called back */
function hatchet(c, h, yaw, o = {}) {
  const D = c.data, F = c.form, L = D.axes || (D.axes = []), g = wrap(c, 'axes_b_' + h, .8, .95), p = (o.at || c.grip(h)).clone(), k = c.k, S = o.speed || 31, f0 = o.spot ? null : o.f || ahead(c, p, yaw, (o.far || 11.5) * k), goal = o.spot || onGround(c, from(p, yaw, 8.5 * k), .2), off = new V3(); if (f0) yaw = yawTo(p, f0.pos); let f = null, spin = 0, tr = o.grown ? null : ribbon(c, g, -.35, .75), fall = 0;
  const e = c.ent({ obj: g, life: 16, mode: o.grown ? 'stuck' : 'fly', s: 0, once: new Set(), update(e, dt) {
    e.s += dt; if (c.me.form !== F || c.me.gone) return false;
    if (e.mode === 'fly') {
      const q = f0 && !f0.dead ? mid(f0) : goal.clone(), d = q.distanceTo(p), st = S * dt, r = f0 && !f0.dead ? f0.r * .7 : .1; spin += 27 * dt; if (e.s > 1.2 || d <= st + r) bite(f0 && !f0.dead ? f0 : null); else p.addScaledVector(q.sub(p).divideScalar(d), st); g.position.copy(p); g.rotation.set(spin, yaw, 0);
    } else if (e.mode === 'stuck') {
      if (f && (f.dead || f.gone)) { f = null; fall = 1.5; } if (f) p.set(f.pos.x + off.x, f.pos.y + off.y, f.pos.z + off.z); else { const y = onGround(c, p.clone(), .3 * k).y; if (p.y > y) { fall += 22 * dt; p.y = Math.max(y, p.y - fall * dt); } }
      const a = f ? .35 : 2.45, w = Math.sin(e.s * 42) * .22 * Math.exp(-7 * e.s), z = e.quit ? 1 - lim((e.q = (e.q || 0) + dt) / .16) : o.grown ? over(e.s / .16) : 1; g.position.copy(p); g.rotation.set(a + w, yaw, 0); g.scale.setScalar(k * .95 * Math.max(.02, z)); if (z <= 0) return false;
    } else if (e.s > 0) { // on the way home
      if (!tr) { tr = ribbon(c, g, -.35, .75, { life: .18 }); if (f) CHIP(c, p, 4); } const q = c.pt(.2, 0, .9), d = q.distanceTo(p), st = (9 + 78 * e.s) * dt; spin -= 30 * dt; if (d <= st + .5) { c.fx.hit({ at: q, size: .5, kind: 'wood', color: F.colors[0] }); c.sfx('hit_wood', { vol: .25, pitch: 1.5 }); return false; } p.addScaledVector(q.sub(p).divideScalar(d), st); g.position.copy(p); g.scale.setScalar(k * 1.2); g.rotation.set(spin, yaw, 0);
      c.hit({ circle: 1.45, at: p }, { x: o.back || 3.9, kb: 1, up: 3, once: e.once, stop: .025, kind: 'wood', tag: 'power' });
    }
  }, end() { tr?.stop(); const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); } });
  function bite(x) {
    e.mode = 'stuck'; e.s = 0; f = x; tr?.stop(); tr = null; if (f) { const d = flat(p, f.pos) || 1, q = f.r * .72; off.set((p.x - f.pos.x) / d * q, Math.min(f.h * (.45 + .3 * c.rand()), 2.2), (p.z - f.pos.z) / d * q); c.hit({ list: [f] }, { x: o.x ?? 1, kb: 2.6, stop: .04, kind: 'wood', tag: o.tag || 'combo' }); } else p.copy(goal);
    const at = p.clone(); if (o.blast) { c.hit({ circle: 1.8, at }, { x: o.x ?? 1, kb: 3, up: 5, stop: .04, kind: 'wood', tag: o.tag || 'combo' }); thump(c, at.clone(), 1.7, { n: 4 }); } else splinter(c, at, f, (o.x ?? 1) * .8); CHIP(c, at); c.sfx('hit_wood', { at, pitch: .95 + c.rand() * .25, vol: .6 });
    L.push(e); const over8 = L.filter(q => q.mode === 'stuck' && !q.quit); if (over8.length > 8) over8[0].quit = true;
  }
  e.home = s => { if (e.mode === 'stuck' && !e.quit) { e.mode = 'home'; e.s = -s; } }; if (o.grown) { p.copy(goal); L.push(e); } return e;
}
/** the arm throws: a short arc in front of the hand, the hand is empty, a new axe grows */
function toss(c, h, o = {}) { const s = h === 'R' ? -1 : 1; c.fx.slash({ at: c.pt(.2, .35 * s, 1), yaw: c.me.yaw + (o.yaw || 0), r: 1.75, w: .8, from: 105, to: -10, tilt: 90 - 12 * s, pitch: 0, color: c.form.tones[s > 0 ? 1 : 0], core: c.form.colors[2], life: .15, sweep: .04, kind: 'steel' }); c.sfx('swing_m', { pitch: 1.12 + c.rand() * .16, vol: .65 }); empty(c, h, o.back ?? .2); }
/** a carved tree that throws axes by itself. o.fire(c, from, yaw, f) */
function totem(c, o) {
  const at = onGround(c, c.pt(2.3, 1.1), 0), obj = c.prop('totem'), k = c.k * (o.size || 1), F = c.form; let next = .45, bump = 0, yaw = c.me.yaw; obj.position.copy(at); obj.scale.setScalar(.01); thump(c, at.clone(), 2.7, { colors: [...EARTH, ...LEAF], n: 14, crack: 1.8 }); c.fx.spikes({ at, r: 1.5, n: 7, h: .8, life: .5, kind: 'wood', lean: .5 }); c.fx.puff({ at: at.clone().setY(at.y + 1.6 * k), n: 7, color: F.colors[0], size: .4, life: .6, up: 1, spread: 1 });
  c.hit({ circle: 2.5, at }, { x: 3, kb: 5, up: 7, stop: .08, kind: 'wood' }); c.sfx('hit_wood', { pitch: .6 }); c.sfx('quake_s', { pitch: 1.1 }); c.shake(.35, .22);
  c.ent({ obj, life: o.life || 8, update(e, dt, t) {
    if (c.me.form !== F) return false; const E = e.life - t; if (t > next && E > .4) { next += o.every; const f = c.nearest(at, 13 * c.k); if (f) { yaw = yawTo(at, f.pos); bump = 1; o.fire(c, from(at, yaw, .7 * k).setY(at.y + 2.1 * k), yaw, f); } }
    bump = near0(bump, 0, 9, dt); obj.rotation.y += turned(yaw - obj.rotation.y) * (1 - Math.exp(-12 * dt)); const y = over(t / .3) * (E < .22 ? Math.max(.02, E / .22) : 1), b = Math.sin(bump * PI) * .16; obj.scale.set(k * (1 + b) * Math.min(1, .5 + y * .5), k * y * (1 - b), k * (1 + b) * Math.min(1, .5 + y * .5));
  }, end() { c.fx.puff({ at: at.clone().setY(at.y + .8), n: 6, color: '#8fce4a', size: .4, up: 1 }); CHIP(c, at.clone().setY(at.y + 1), 10); } });
}
const plant = (cd, o) => ({ clip: 'axes_b_sig', dur: 1.1, cut: .80, cd, walk: 0, turn: .3, armor: true, range: 8, at: [[.12, c => c.sfx('swing_l', { pitch: .8 })], [.36, c => chop(c, { sound: null })], [.42, c => totem(c, o)]] });

// ---------- b1: trees ----------
/** a tree shoots up at `at` and falls along yaw */
function tree(c, at, yaw, o = {}) {
  const obj = c.prop(o.i % 2 ? 'tree2' : 'tree'), k = c.k * (o.size || 1), T0 = (o.wait || 0), T1 = T0 + .20, T2 = T1 + (o.fall || .38), once = o.once || new Set(); let up = false, down = false; onGround(c, at, 0); obj.rotation.order = 'YXZ'; obj.position.copy(at); obj.scale.setScalar(.01);
  c.ent({ obj, life: T2 + .75, update(e, dt, t) {
    if (t < T0) return; if (!up) { up = true; c.fx.ring({ at, r: 1.5, h: .4, color: DUST, life: .28, kind: 'dust' }); c.fx.shards({ at, n: 6, colors: EARTH, speed: 3, up: 6, size: .16, life: .6, r: .4 }); c.sfx('hit_wood', { at, pitch: .75, vol: .5 }); }
    const g = over((t - T0) / .22), u = lim((t - T1) / (T2 - T1)), left = e.life - t, z = left < .2 ? Math.max(.02, left / .2) : 1; obj.scale.set(k * (.35 + .65 * g) * z, k * g * z, k * (.35 + .65 * g) * z); obj.rotation.set(t < T2 ? u * u * u * 1.53 - Math.sin(u * PI) * .05 : 1.53 - Math.abs(Math.sin((t - T2) * 13)) * .09 * Math.exp(-7 * (t - T2)), yaw, 0);
    if (t >= T2 && !down) { down = true; c.hit({ line: 4.9 * (o.size || 1), w: 2.9, at, yaw }, { ...ZONE, x: o.x ?? 1.8, kb: 3, up: 5, kind: 'wood', once, big: true }); for (const d of [2.2, 3.9]) { const q = onGround(c, from(at, yaw, d * k), .3); c.fx.shards({ at: q, n: 7, colors: LEAF, speed: 4, up: 4.5, size: .17, life: .8, r: .9 }); c.fx.ring({ at: q, r: 1.7, h: .4, color: DUST, life: .3, kind: 'dust' }); } c.sfx('quake_s', { at, pitch: 1.15 + c.rand() * .2, vol: .7 }); c.sfx('hit_wood', { at, pitch: .7, vol: .6 }); c.shake(.16, .14); }
  } });
}
/** throws an axe; a tree grows where it lands and falls on to the next enemy */
function lumber(c, h, o = {}) {
  const F = c.form, g = wrap(c, 'axes_b1_' + h, 1.1, .85), p = (o.at || c.grip(h)).clone(), a = p.clone(), yaw = o.yaw ?? c.me.yaw, f = o.f || ahead(c, p, yaw, 11 * c.k), q = f ? f.pos.clone() : from(c.me.pos, yaw, 7 * c.k), T = clamp(flat(a, q) / 30, .09, .36), tr = ribbon(c, g, -.4, .9, { life: .18 }), n = c.data.n = (c.data.n || 0) + 1;
  c.ent({ obj: g, life: T, update(e, dt, t) { const u = lim(t / T); if (f && !f.dead) q.copy(f.pos); p.lerpVectors(a, q, u); p.y = a.y + (q.y + .5 - a.y) * u + Math.sin(u * PI) * .7; g.position.copy(p); g.rotation.set(t * 26, yaw, 0); }, end() {
    tr.stop(); if (c.me.form !== F) return; const at = onGround(c, q.clone()); c.hit({ circle: 2.3, at }, { x: o.x ?? 1.2, kb: 2, up: 2, stop: .05, kind: 'wood', tag: o.tag || 'combo' }); CHIP(c, at.clone().setY(at.y + .6), 7); c.sfx('hit_wood', { at, pitch: .85 });
    const w = yawTo(a, at), next = c.nearest(from(at, w, 2.6), 2.8, new Set([f])), back = from(at, w, -.9); tree(c, back, next ? yawTo(back, next.pos) : w, { i: n, x: o.fall ?? 1.8, size: o.size }); } });
}

// ---------- b2: seeds ----------
/** all the flying axes of one bean in one mesh. Every hit makes two out of one */
function swarm(c) {
  const F = c.form, N = 64; let geo, mat; c.prop('fly').traverse(m => { if (m.isMesh && !geo) { geo = m.geometry; mat = m.material; } }); const g = new THREE.Group(), M = new THREE.InstancedMesh(geo, mat, N), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([0, .17, 0, 0, -.17, 0, 0, 0, -1, .17, 0, 0, -.17, 0, 0, 0, 0, -1], 3));
  const tm = new THREE.MeshBasicMaterial({ color: F.colors[0], transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), H = new THREE.InstancedMesh(tg, tm, N); for (const m of [M, H]) { m.frustumCulled = false; m.count = 0; g.add(m); } M.castShadow = true;
  const X = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new V3(), v = new V3(), L = [], SP = 21; let clock = 0;
  const pick = s => c.nearest(s.p, 8.5, s.last ? new Set([s.last]) : null) || (s.last && !s.last.dead ? s.last : null);
  const strike = (s, f) => {
    const x = s.x * (s.gen ? (f === s.last ? .36 : 1) : 1); c.hit({ list: [f] }, { x, kb: 1.4, stop: s.gen ? 0 : .025, kind: 'wood', tag: s.gen ? 'zone' : s.tag, soft: s.gen > 1 }); if (s.gen < 2) c.sfx('hit_wood', { at: s.p, pitch: 1.1 + s.gen * .25 + c.rand() * .2, vol: s.gen ? .3 : .5 }); if (s.gen < 2) c.fx.shards({ at: s.p, n: 3, colors: F.bits, speed: 3, up: 3, size: .11, life: .45 });
    if (s.gen < s.max) for (const j of [-1, 1]) if (L.length < N - 6) { const a = j * (.9 + c.rand() * .6), d = new V3(s.v.x * Math.cos(a) + s.v.z * Math.sin(a), SP * (.18 + .3 * c.rand()), s.v.z * Math.cos(a) - s.v.x * Math.sin(a)).setLength(SP); L.push({ p: s.p.clone(), v: d, gen: s.gen + 1, max: s.max, x, last: f, t: 0, f: null, tag: s.tag, w: c.rand() * 6, k: s.k * .86 }); }
  };
  return c.ent({ obj: g, L, throw: (p, yaw, o = {}) => { if (L.length < N) L.push({ p: p.clone(), v: new V3(Math.sin(yaw), o.up ?? .06, Math.cos(yaw)).multiplyScalar(SP), gen: 0, max: 3, x: 1, last: null, t: 0, f: null, tag: 'combo', w: 0, k: 1, ...o }); }, drop: (at, x, k = 1.5) => { if (L.length < N) L.push({ p: at.clone().setY(at.y + 10 + 3 * c.rand()), v: new V3(0, -34, 0), y: at.y, x, t: 0, k, w: c.rand() * 6, fall: true }); }, update(e, dt) {
    if (c.me.form !== F || c.me.gone) return false; clock += dt; const n0 = L.length; for (let i = 0; i < n0; i++) {
      const s = L[i]; s.t += dt; if (s.stuck) { if (s.t > .42) s.out = true; continue; }
      if (s.fall) { s.p.addScaledVector(s.v, dt); if (s.p.y <= s.y + .5) { s.p.y = s.y + .5; s.stuck = true; s.t = 0; const at = s.p.clone().setY(s.y + .04); c.hit({ circle: 1.8, at }, { ...ZONE, x: s.x, kb: 2, kind: 'wood' }); c.fx.ring({ at, r: 1.5, h: .5, color: F.colors[0], core: F.colors[2], life: .24, kind: 'glow' }); if (i % 2) { c.fx.shards({ at, n: 4, colors: F.bits, speed: 3, up: 5, size: .15, life: .5 }); c.sfx('hit_wood', { at, pitch: .9 + c.rand() * .3, vol: .35 }); } } continue; }
      if (s.free) { s.p.addScaledVector(s.v, dt); if (s.t > .5) s.out = true; continue; }
      if (!s.f || s.f.dead) s.f = s.t > .05 || !s.gen ? pick(s) : null; if (s.f) { v.copy(mid(s.f)).sub(s.p); const d = v.length(), r = s.f.r * .8 + .35 + SP * dt; if (d < r && s.t > (s.f === s.last ? .16 : .03)) { strike(s, s.f); s.out = true; continue; } v.multiplyScalar(SP / (d || 1)); s.v.lerp(v, 1 - Math.exp(-(3 + 34 * s.t) * dt)); s.v.setLength(SP); }
      s.p.addScaledVector(s.v, dt); const y = c.ground(s.p.x, s.p.z) + .25; if (s.p.y < y) { s.p.y = y; s.v.y = Math.abs(s.v.y) * .4; } if (s.t > (s.f ? 1.4 : .5)) { s.out = true; if (!s.gen) c.fx.puff({ at: s.p, n: 2, color: F.colors[0], size: .18, life: .3 }); }
    }
    let n = 0; for (const s of L) if (!s.out) L[n++] = s; L.length = n; M.count = H.count = n; for (let i = 0; i < n; i++) {
      const s = L[i], yaw = Math.atan2(s.v.x, s.v.z), k = s.k * c.k * (s.stuck ? 1 - lim((s.t - .26) / .16) * .98 : 1); if (s.fall) E.set(PI + (s.stuck ? Math.sin(s.t * 40) * .2 * Math.exp(-8 * s.t) : 0), s.w, 0); else E.set(.25 * Math.sin(s.w), s.w + clock * 24, PI / 2 * .8); M.setMatrixAt(i, X.compose(s.p, Q.setFromEuler(E), S.setScalar(k)));
      v.copy(s.v).normalize(); H.setMatrixAt(i, X.compose(s.p, Q.setFromUnitVectors(FWD, Math.abs(v.z + 1) < .001 ? v.set(.01, 0, -1).normalize() : v), S.set(k, k, s.stuck ? .001 : k * Math.min(s.fall ? 3.4 : 1.9, s.t * 18)))); }
    M.instanceMatrix.needsUpdate = H.instanceMatrix.needsUpdate = true;
  }, end() { M.dispose(); H.dispose(); tg.dispose(); tm.dispose(); } });
}
const swarmOf = c => c.data.swarm && !c.data.swarm.dead ? c.data.swarm : c.data.swarm = swarm(c);

// ---------- the seven forms ----------
export default {
  id: 'axes', name: 'Nip & Tuck', text: 'Two quick axes. The longer you hit, the faster they get.', kind: 'Fast', stats: { power: 2, speed: 5, reach: 2 },
  forms: {
    base: {
      name: 'Nip & Tuck', model: 'axes', hands: 'LR', dmg: 9.5, near: 1.05, range: 4.6, colors: ['#ff8a6b', '#2fb5ae', '#fff6e6'], tones: ['#ff7d58', '#22b8ae'], hold: 'axes_idle', run: 'axes_run', text: 'Two quick axes. The longer you hit, the faster they get.', stats: { spd: 1.05 },
      lines: [['LMB', 'Five quick cuts. Every one that finds an enemy makes you faster'], ['RMB', 'Both axes fly a loop, cross far away and come back'], ['LMB in the air', 'A somersault with both axes first'], ['Tip', 'Stop hitting and the speed is gone']],
      tick(c, dt) { const D = c.data; if (D.fzT > 0 && (D.fzT -= dt) <= 0) { D.fz = 0; D.hot = false; } },
      combo: [nip('axes_1', 'R'), nip('axes_2', 'L'),
        { clip: 'axes_3', dur: .46, cut: .26, walk: .5, turn: .5, lunge: [[.02, .11, .6]], at: [[.05, c => c.trail(true, { life: .13 })], [.075, c => { swing(c, 45, -118, { tilt: 12, ...heat(c) }); swing(c, -45, 118, { h: 'L', tilt: -12, ...heat(c), sound: null }); }], [.115, c => { c.hit({ arc: 250, r: 2.6 }, { x: 1.1, kb: 3, stop: .045 }); frenzy(c); }], [.22, c => c.trail(false)]] },
        { clip: 'axes_4', dur: .54, cut: .34, walk: .6, turn: .2, lunge: [[.05, .25, 1]], tick: (c, t, dt) => whole(c, dt), at: [[.05, c => c.trail(true, { life: .15 })], [.07, c => round(c, 0, heat(c))], [.12, c => { c.hit({ circle: 2.5 }, { x: .65, kb: 1, stop: .025 }); frenzy(c); }], [.17, c => round(c, 1, heat(c))], [.23, c => { c.hit({ circle: 2.6 }, { x: .65, kb: 2, stop: .025 }); frenzy(c); }], [.34, c => c.trail(false)]] },
        { clip: 'axes_5', dur: .72, cut: .46, walk: .25, turn: .4, lunge: [[.06, .23, 1.3]], tick: (c, t, dt) => whole(c, dt), at: [[.17, c => c.trail(true, { life: .16 })], [.20, c => { chop(c, { side: -.36, ...heat(c), r: 2.5 }); chop(c, { side: .36, h: 'L', ...heat(c), r: 2.5, sound: 'swing_m' }); }], [.24, c => { const at = thump(c, c.pt(1.5), 2.2); c.hit({ arc: 130, r: 3 }, { x: 1.9, kb: 7, up: 5, stop: .09, big: true }); frenzy(c); c.shake(.26, .17); }], [.36, c => c.trail(false)]] }],
      air: { clip: 'axes_air', dur: .76, cut: .52, walk: .55, air: true, armor: true, tick: land(.32), at: [[.02, c => { c.jump(4.5); c.trail(true); }], [.10, c => { chop(c, { side: -.35 }); chop(c, { side: .35, h: 'L', sound: null }); c.hit({ circle: 2 }, { x: .7, up: 2, stop: .03 }); }], [.20, dive(17)], [.27, c => { chop(c, { side: -.35 }); chop(c, { side: .35, h: 'L', sound: null }); }],
        [.32, c => { const at = thump(c, c.pt(1.1), 2.5, { crack: 1.4 }); c.trail(false); c.hit({ circle: 2.6, at }, { x: 3, kb: 5, up: 6, stop: .09 }); frenzy(c); c.sfx('quake_s', { pitch: 1.3 }); c.shake(.3, .2); }]] },
      power: { clip: 'axes_power', dur: 1.0, cut: .80, cd: 4.5, walk: .5, turn: .15, range: 9, at: [[.12, c => c.trail(true)], [.18, c => { swing(c, 60, -60, { r: 2.1, w: 1 }); swing(c, -60, 60, { h: 'L', r: 2.1, w: 1, sound: 'swing_l' }); }], [.21, c => { c.trail(false); c.setLook('none'); loop(c, 'R'); loop(c, 'L'); }],
        [.77, c => { c.setLook(null); for (const h of ['R', 'L']) c.fx.hit({ at: c.grip(h), size: .6, kind: 'metal', color: c.form.tones[h === 'L' ? 1 : 0] }); c.sfx('clang', { vol: .35, pitch: 1.3 }); }]] },
    },

    a: {
      name: 'Cyclone Cutters', path: 'WIND', model: 'axes_a', hands: 'LR', dmg: 13, near: 1.15, range: 5, colors: ['#6fe6c4', '#1f6f78', '#eafff6'], tones: ['#6fe6c4', '#2fbfae'], cut: 'wind', hold: 'axes_a_idle', run: 'axes_a_run', text: 'Hold to spin like a top. The longer you spin, the bigger the storm.', stats: { spd: 1.05 },
      lines: [['Hold LMB', 'Spin and walk at the same time. It gets wider and pulls enemies in'], ['Let go', 'One last blow. The longer the spin, the harder it hits'], ['RMB', 'The spin runs off as a whirlwind and hunts'], ['Q', 'Updraft: everybody goes up, you dive']],
      combo: [{ clip: 'axes_a_spin', dur: .98, cut: .74, walk: .92, turn: .3, hold: { from: .12, to: .46 }, tick(c, t, dt) { whole(c, dt); giveWay(c); }, at: [[.05, c => c.trail(true, { life: .14 })], [.13, c => spin(c, 0)], [.30, c => spin(c, 1)],
        [.55, c => { const r = 3 + .5 * gust(c); swing(c, -150, 70, { r, w: 1.8, sound: 'swing_l' }); swing(c, 30, 250, { h: 'L', r, w: 1.8, sound: null }); }], [.60, c => { const g = gust(c), x = 1.6 + Math.min(2.8, c.held * 1.3), C = c.form.colors; c.sw?.stop(); c.hit({ circle: 3 + .5 * g }, { x, kb: 9, up: 4 + g, stop: .07 + .02 * g }); c.fx.ring({ at: c.pt(0, 0, .05), r: 3.5 + g, h: .8 + g * .2, color: C[0], core: C[2], life: .34, kind: 'glow' }); c.sfx('wind_s', { pitch: 1.1 - g * .15 }); c.shake(.16 + g * .12, .18); }], [.74, c => c.trail(false)]], end(c) { c.sw?.stop(); } }],
      air: topDown({ x: 2.8, r: 3.3 }),
      power: { clip: 'axes_a_power', dur: .82, cut: .55, cd: 5, walk: .4, turn: .4, range: 10, tick: (c, t, dt) => whole(c, dt), at: [[.10, c => { c.trail(true); round(c, 0); }], [.30, c => swing(c, 90, -90, { r: 2.8, w: 1.7, sound: 'swing_l' })], [.35, c => { c.hit({ arc: 180, r: 3 }, { x: 2, kb: 4, stop: .05 }); twister(c, c.pt(1.6), c.me.yaw); c.trail(false); c.shake(.2, .15); }]] },
      sig: updraft({ r: 5.4, x: [4, 2.6, 19], mid: (c, i) => round(c, i % 2, { r: 3.4, w: 1.9, up: .5 }) }),
    },

    a1: {
      name: 'Hurricane Crown', model: 'axes_a1', hands: 'LR', dmg: 17, near: 1.35, range: 5.6, colors: ['#4fe0e6', '#1d4f7a', '#ffe9a8'], tones: ['#4fe0e6', '#2f8fd0'], cut: 'wind', hold: 'axes_a1_idle', run: 'axes_a1_run', text: 'You are the eye of the storm. A ring of axes circles you and grows while you fight.', stats: { spd: 1.05 },
      lines: [['Always', 'Wind axes circle you. The longer the fight, the more there are'], ['LMB', 'Pushes the ring out, pulls enemies in, then a slam'], ['RMB', 'Eye Wall: the ring flies far out and drags everybody back'], ['Q', 'Updraft: bigger, and the ring comes along'], ['R', 'Landfall: a giant hurricane, and you come down in the middle']],
      tick(c) { crownOf(c); }, off(c) { if (c.data.crown) c.data.crown.dead = true; },
      combo: [whirl('axes_a1_1', 1, c => { crownOf(c).out = 2.8; c.hit({ circle: 3.9 }, { x: 1.1, kb: 3, stop: .05 }); c.fx.ring({ at: c.pt(0, 0, .4), r: 4.6, h: .7, color: c.form.colors[0], core: c.form.colors[2], life: .3, kind: 'glow', flat: true }); c.sfx('wind_s', { pitch: 1.2 }); }),
        whirl('axes_a1_2', -1, c => { crownOf(c).out = -.9; c.hit({ circle: 4.8 }, { x: 1.1, pull: 5, stop: .05 }); c.fx.swirl({ at: c.pt(0, 0, .05), r: 3.6, h: .8, color: c.form.colors[0], core: c.form.colors[2], life: .22 }); c.sfx('wind_s', { pitch: .8 }); }),
        { clip: 'axes_a1_3', dur: .96, cut: .70, walk: .2, turn: .4, armor: true, lunge: [[.12, .40, 1.6]], tick: (c, t, dt) => whole(c, dt), at: [[.30, c => c.trail(true, { life: .18 })], [.38, c => { chop(c, { side: -.4, r: 3.4, w: 1.6 }); chop(c, { side: .4, h: 'L', r: 3.4, w: 1.6, sound: 'swing_l' }); }],
          [.43, c => { const C = c.form.colors, at = thump(c, c.pt(1.2), 3.4, { n: 11, crack: 2.2, glow: C[0] }); crownOf(c).out = 3.4; c.hit({ circle: 4, ahead: .8 }, { x: 4, kb: 5, up: 6, stop: .11, big: true }); for (const i of [0, 1]) c.fx.ring({ at, r: 4 + i * 2.4, h: 1.1 - i * .3, color: C[0], core: C[2], life: .34 + i * .12, kind: 'glow', delay: i * .08 }); c.sfx('quake_s', { pitch: 1 }); c.sfx('wind_l', { pitch: 1.2, vol: .6 }); c.shake(.42, .26); }],
          [.56, c => c.hit({ ring: 4, w: 2.6, ahead: .8 }, { ...ZONE, x: 1.3, kb: 5 })], [.62, c => c.trail(false)]] }],
      air: topDown({ x: 3.4, r: 3.8, end: c => { crownOf(c).out = 3; } }),
      power: { clip: 'axes_a1_power', dur: .96, cut: .66, cd: 6, walk: .25, turn: .2, armor: true, range: 8, tick(c, t) { if (t > .21 && t < .51) c.hit({ circle: 2 + 6.6 * ease((t - .21) / .28) }, { x: 8, kb: 0, stop: .015, once: c.done1 ||= new Set() }); }, at: [[.10, c => c.sfx('wind_s', { pitch: .8 })],
        [.20, c => { const C = c.form.colors; crownOf(c).wall = 0; swing(c, -170, 170, { r: 3.2, w: 1.7, sound: 'swing_l' }); c.fx.ring({ at: c.pt(0, 0, .05), r: 8.6, h: 1.5, color: C[0], core: C[2], life: .42, kind: 'glow' }); c.sfx('wind_l', { pitch: 1 }); c.punch(5); }],
        [.52, c => { const C = c.form.colors; c.hit({ circle: 8.8 }, { x: 11, pull: 12, up: 5, stop: .07, big: true }); c.sw = c.fx.swirl({ at: c.pt(0, 0, .05), r: 5.4, h: 1.3, color: C[0], core: C[2], life: .3 }); c.sfx('wind_l', { pitch: .75 }); c.sfx('hit_heavy', { vol: .5 }); c.shake(.4, .26); c.punch(-5); }], [.76, c => { swing(c, 170, -170, { r: 2.6, w: 1.3 }); }]] },
      sig: updraft({ r: 6.4, cd: 11, x: [5, 3, 21], mid: (c, i) => { const e = crownOf(c); e.up = 2.2; e.out = 3; c.after(.5, () => { e.up = 0; }); round(c, i % 2, { r: 3.6, w: 2, up: .5 }); }, end: c => { crownOf(c).out = 4; } }),
      ult: { clip: 'axes_a1_ult', dur: 3.9, cut: 3.5, charge: 45, walk: 0, turn: 0, lock: true, armor: true, air: true, range: 6, tick(c, t) { if (t > .5 && t < 3.0 && t > (c.nx || 0)) { c.nx = t + .2; c.hit({ circle: 9.2 }, { ...TICK, x: 2.2, pull: 3.4, up: 1.5 }); } }, at: [[.03, c => { c.sfx('wind_l', { pitch: .6 }); c.fx.decal({ at: c.pt(0, 0, .03), r: 9.2, kind: 'glyph', color: c.form.colors[0], life: 3.1 }); }],
        [.36, c => { const C = c.form.colors, at = c.eye = c.pt(0, 0, .05); crownOf(c).giant = true; c.halo = [c.fx.swirl({ at, r: 2.6, h: 7.5, color: C[0], core: C[2] }), c.fx.swirl({ at, r: 7.4, h: 2.4, color: C[1], core: C[0] })]; c.fx.shards({ at, n: 18, colors: [C[0], C[2], ...EARTH], speed: 6, up: 10, size: .22, life: 1.1, r: 3 }); c.sfx('thunder', { pitch: .8, vol: .6 }); c.sfx('wind_l', { pitch: .8 }); c.shake(.5, .4); c.punch(8); safe(c, 3.2); }],
        ...[.9, 1.4, 1.9, 2.4, 2.8].map((t, i) => [t, c => { c.fx.ring({ at: c.eye, r: 9, h: 1.1, color: c.form.colors[0], core: c.form.colors[2], life: .45, kind: 'glow' }); c.sfx('wind_s', { pitch: .7 + i * .12 }); c.shake(.22 + i * .05, .3); }]), [2.92, c => c.trail(true, { life: .3 })], [3.03, c => { chop(c, { side: -.5, r: 4.6, w: 2.1, sound: 'swing_l' }); chop(c, { side: .5, h: 'L', r: 4.6, w: 2.1, sound: null }); }],
        [3.10, c => { const C = c.form.colors, at = thump(c, c.pt(.8), 7, { n: 20, crack: 6, glow: C[0] }), e = crownOf(c); e.giant = false; e.out = 6; for (const h of c.halo) h.stop(); c.hit({ circle: 9.4 }, { x: 62, kb: 10, up: 10, stop: .18, big: true }); c.fx.boom({ at: at.clone().setY(at.y + .6), r: 3, color: C[0], color2: '#c9f7ff', core: C[2], life: .42, kind: 'water' }); for (const i of [0, 1, 2]) c.fx.ring({ at, r: 4 + i * 2.9, h: 1.9 - i * .4, color: C[0], core: C[2], life: .4 + i * .12, kind: 'glow', delay: i * .09 }); c.fx.light({ at, color: C[0], power: 3, r: 18, life: .5 }); c.sfx('quake_l', { pitch: .8 }); c.sfx('e_boom', { pitch: 1.1 }); c.shake(.95, .6); c.punch(-9); }], [3.24, c => c.trail(false)]],
        end(c) { for (const h of c.halo || []) h.stop(); const e = crownOf(c); e.giant = false; } },
    },

    a2: {
      name: 'Skyshredders', model: 'axes_a2', hands: 'LR', dmg: 30, near: .9, range: 9, colors: ['#57b8ff', '#2b2f78', '#fff6a8'], tones: ['#57b8ff', '#8f7dff'], cut: 'wind', hold: 'axes_a2_idle', run: 'axes_a2_run', text: 'Every cut flies you to the next enemy. Your feet hardly touch the ground.', stats: { spd: 1.08 },
      lines: [['LMB', 'Every cut carries you to the next enemy, up to nine steps away'], ['4th hit', 'A cross from above'], ['RMB', 'Slipstream: rush through everybody and back. The cuts open a moment later'], ['Q', 'Updraft: everybody goes up and gets cut in the air'], ['R', 'Twenty Cuts: twenty jumps in three seconds']],
      combo: [hop('axes_a2_1', .42, .26, .16, { x: 1, hands: 'R', fx: c => swing(c, -115, 85, { tilt: -34, r: 2.7, w: 1.5 }) }), hop('axes_a2_2', .42, .26, .16, { x: 1, hands: 'L', fx: c => swing(c, 115, -85, { h: 'L', tilt: 34, r: 2.7, w: 1.5 }) }),
        hop('axes_a2_3', .52, .34, .16, { x: 1.5, hits: [.16, .26], high: 1.4, fx: c => { chop(c, { r: 2.6, side: -.3, from: 130, to: -160, sweep: .12 }); chop(c, { r: 2.6, side: .3, h: 'L', from: 130, to: -160, sweep: .12, sound: 'swing_m' }); } }),
        hop('axes_a2_4', .72, .44, .245, { x: 2.3, r: 3.4, high: 1.9, hit: { kb: 6, up: 5, stop: .1, big: true }, fx: c => { dive(9)(c); for (const s of [1, -1]) swing(c, 112, -40, { at: c.pt(.3, 0, .95), tilt: 90 + 42 * s, pitch: 0, r: 3.1, w: 1.5, h: s > 0 ? 'L' : 'R', sound: s > 0 ? 'swing_l' : null }); }, end: c => { const C = c.form.colors, at = thump(c, c.pt(1.1), 2.6); c.fx.ring({ at, r: 3.2, h: .9, color: C[0], core: C[2], life: .32, kind: 'glow' }); c.shake(.32, .2); } })],
      power: { clip: 'axes_a2_power', dur: .98, cut: .72, cd: 4.5, walk: 0, turn: 0, armor: true, range: 11, lunge: [[.17, .27, 9.5]], at: [[.05, c => { if (c.local && c.me.wish === null && c.me.target) c.me.yaw = c.me.aim; if (c.local) c.me.target = null; c.sfx('glint', { pitch: 1.3, vol: .5 }); }],
        [.16, c => { c.o = c.me.pos.clone(); c.way = c.me.yaw; safe(c, .45); c.trail(true, { life: .3, width: 1.3 }); c.sfx('swing_l', { pitch: 1.3 }); c.sfx('wind_s', { pitch: 1.3 }); c.fx.ring({ at: c.pt(0, 0, .1), r: 1.8, h: .7, color: c.form.colors[0], life: .28, kind: 'glow' }); c.punch(7); }], ...[.18, .215, .25, .31, .36].map((t, i) => [t, c => c.fx.ghost(c.me.model.obj, { color: c.form.tones[i % 2], life: .32 })]),
        [.28, c => { // everybody on the way out is marked, then the bean flies back to where it came from
          const a = c.o, b = c.me.pos, d = c.local ? flat(a, b) : 9 * c.k, yaw = d > .5 && c.local ? yawTo(a, b) : c.way, s = Math.sin(yaw), k = Math.cos(yaw), w = 1.9 * c.k; c.marks = c.foes(from(a, yaw, d / 2), d / 2 + 2.4).filter(f => { const x = f.pos.x - a.x, z = f.pos.z - a.z, q = x * s + z * k; return !f.dead && q > -1 - f.r && q < d + 1.4 + f.r && Math.abs(x * k - z * s) < w + f.r; });
          c.hit({ list: c.marks }, { x: 5, kb: 0, stun: .5, stop: .02 }); const A = from(a, yaw, -.5).setY(a.y + .8), B = from(a, yaw, d + .8).setY(a.y + .8); for (const i of [-.5, .5]) c.fx.beam({ from: from(A, yaw, 0, i), to: from(B, yaw, 0, -i), w: .13, color: c.form.tones[i > 0 ? 1 : 0], core: c.form.colors[2], life: .3 }); c.sfx('swing_l', { pitch: 1.6 }); if (c.local) c.push(a.x - b.x, a.z - b.z, d, .10 / c.run_.speed); }], [.42, c => c.trail(false)],
        [.62, c => { const L = c.marks.filter(f => !f.dead); c.hit({ list: L }, { x: 12, kb: 5, up: 7, stop: .1, big: true }); L.slice(0, 8).forEach((f, i) => { const at = mid(f); for (const s of [1, -1]) c.fx.slash({ at, yaw: c.way, r: 1.5 + f.r, w: .7, from: 95, to: -95, tilt: 90 + 45 * s, pitch: 0, color: c.form.tones[s > 0 ? 0 : 1], core: c.form.colors[2], life: .2, sweep: .04, kind: 'wind', delay: i * .02 }); }); if (L.length) { c.shake(.42, .24); c.sfx('hit_crit', { vol: .7 }); } c.sfx('glint', { pitch: .9 }); }]] },
      sig: updraft({ r: 5.8, cd: 11, x: [5, 2.6, 19], mid: (c, i) => { const L = c.foes(c.me.pos, 5.8 * c.k).filter(f => !f.dead); for (let j = 0; j < 2; j++) { const f = L[(i * 2 + j) % (L.length || 1)], at = f ? mid(f) : c.pt(2, j * 2 - 1, -.8); c.fx.slash({ at, yaw: c.rand() * 6, r: 2.2, w: 1, from: 100, to: -100, tilt: 40 + c.rand() * 100, pitch: 15, color: c.form.tones[j], core: c.form.colors[2], life: .2, sweep: .05, kind: 'wind' }); c.hit({ circle: 1.7, at }, { ...ZONE, x: 1.2, up: 4 }); } round(c, i % 2, { r: 2.9, w: 1.5, up: .4 }); } }),
      ult: { clip: 'axes_a2_ult', dur: 4.1, cut: 3.7, charge: 45, walk: 0, turn: 0, lock: true, armor: true, air: true, range: 10, tick: (c, t, dt) => whole(c, dt), at: [[.03, c => { c.o = c.me.pos.clone(); c.sfx('time_slow', { pitch: 1.3, vol: .7 }); c.fx.decal({ at: c.pt(0, 0, .03), r: 9.5, kind: 'glyph', color: c.form.colors[0], life: 3.2 }); safe(c, 3.6); }], [.34, c => { c.trail(true, { life: .26 }); c.sfx('wind_l', { pitch: 1.3 }); c.punch(8); }],
        ...Array.from({ length: 20 }, (_, i) => [.40 + i * .13, c => {
          const m = c.me, L = c.foes(c.o, 10 * c.k).filter(f => !f.dead); let f = L[c.rand() * L.length | 0]; if (f === c.was && L.length > 1) f = L[(L.indexOf(f) + 1) % L.length]; c.was = f; const a = c.rand() * TAU, r = f ? f.r + .8 : 0, q = f ? new V3(f.pos.x + Math.sin(a) * r, 0, f.pos.z + Math.cos(a) * r) : from(c.o, a, 1 + c.rand() * 5), at = f ? mid(f) : q.clone().setY(c.o.y + .9);
          c.fx.ghost(m.model.obj, { color: c.form.tones[i % 2], life: .3 }); if (c.local) { const d = flat(m.pos, q), y = yawTo(m.pos, q); m.yaw = m.aim = d > .4 ? y : m.yaw; m.target = null; c.push(Math.sin(y), Math.cos(y), d, .08 / c.run_.speed); c.jump(4.5); }
          c.fx.slash({ at, yaw: c.rand() * 6, r: 2.5 + (f ? f.r * .6 : 0), w: 1.15, from: 105, to: -105, tilt: c.rand() * 180, pitch: 15, color: c.form.tones[i % 2], core: c.form.colors[2], life: .21, sweep: .04, kind: 'wind' }); c.hit({ circle: 2.3, at: f ? f.pos : q }, { x: 1.9, kb: 1, up: 2, stop: .012 }); c.sfx('swing_s', { pitch: .9 + i * .035 }); if (i % 4 === 3) c.shake(.2, .15); }]),
        [3.02, c => { if (!c.local) return; const m = c.me, f = c.nearest(c.o, 10), q = f ? f.pos : c.o; c.push(q.x - m.pos.x, q.z - m.pos.z, Math.max(0, flat(m.pos, q) - (f ? f.r + 1 : 0)), .1); if (f) m.yaw = m.aim = yawTo(m.pos, f.pos); }], [3.10, c => c.sfx('swing_l', { pitch: .8 })], [3.27, c => { for (const s of [1, -1]) swing(c, 118, -40, { at: c.pt(1.2, 0, 1.3), tilt: 90 + 40 * s, pitch: 0, r: 6, w: 2.4, life: .34, h: s > 0 ? 'L' : 'R', sound: null }); }],
        [3.325, c => { const C = c.form.colors, at = thump(c, c.pt(1.6), 5.5, { n: 18, crack: 5, glow: C[0] }); c.trail(false); c.hit({ circle: 7.6, at }, { x: 33, kb: 9, up: 9, stop: .17, big: true }); c.fx.boom({ at: at.clone().setY(at.y + .7), r: 3, color: C[0], color2: '#d9ecff', core: C[2], life: .42, kind: 'light' }); for (const i of [0, 1]) c.fx.ring({ at, r: 5 + i * 3, h: 1.6 - i * .5, color: C[0], core: C[2], life: .4 + i * .14, kind: 'glow', delay: i * .08 }); c.sfx('quake_l'); c.sfx('hit_crit'); c.shake(.9, .5); c.punch(-8); }]] },
    },

    b: {
      name: 'Heartwood Hatchets', path: 'WOOD', model: 'axes_b', hands: 'LR', dmg: 17, near: 3, range: 11.5, colors: ['#a6dc52', '#7a4a2c', '#f2ffb0'], tones: ['#b4e85a', '#63b84a'], bits: CHIPS, hold: 'axes_b_idle', run: 'axes_b_run', text: 'Throw axe after axe: new ones grow in your hands. Then call them all back.', stats: { spd: 1.03 },
      lines: [['LMB', 'Throw axes. They stay stuck in what they hit, up to eight'], ['RMB', 'Call all of them back. They tear through everybody on the way'], ['Q', 'Totem Tree: plant a tree that throws axes for you'], ['LMB in the air', 'Three axes down into the ground']],
      off(c) { for (const e of c.data.axes || []) e.quit = true; },
      combo: [...['R', 'L'].map((h, i) => ({ clip: 'axes_b_' + (i + 1), dur: .42, cut: .24, walk: .6, turn: .8, range: 11.5, at: [[.05, c => c.trail(true, { hands: h, life: .1 })], [.11, c => { c.trail(false); toss(c, h); hatchet(c, h, c.me.yaw); }]] })),
        { clip: 'axes_b_3', dur: .66, cut: .44, walk: .4, turn: .6, range: 11.5, at: [[.10, c => c.trail(true, { life: .12 })], [.18, c => { c.trail(false); toss(c, 'R'); toss(c, 'L'); hatchet(c, 'R', c.me.yaw - .05, { x: 1.15 }); hatchet(c, 'L', c.me.yaw + .05, { x: 1.15 }); c.sfx('swing_l', { pitch: 1.2, vol: .6 }); }]] }],
      air: { clip: 'axes_b_air', dur: .66, cut: .42, walk: .6, air: true, range: 9, at: [[.02, c => c.jump(6.5)], [.17, c => { toss(c, 'R'); toss(c, 'L'); const f = ahead(c, c.me.pos, c.me.yaw, 7), d = f ? clamp(flat(c.me.pos, f.pos), 1.6, 7) : 3.2; for (const i of [-1, 0, 1]) hatchet(c, i < 0 ? 'R' : 'L', c.me.yaw + i * .3, { x: 1.4, spot: onGround(c, from(c.me.pos, c.me.yaw + i * .42 / (1 + d * .15), d), .2), blast: true, tag: 'air' }); }]] },
      power: { clip: 'axes_b_power', dur: .96, cut: .62, cd: 4, walk: .3, turn: .3, range: 9, at: [[.02, c => { const L = c.data.axes || (c.data.axes = []), n = L.filter(e => e.mode === 'stuck' && !e.quit).length; for (let i = n; i < 4; i++) { const q = onGround(c, from(c.me.pos, c.me.yaw + (i - 1.5) * .34, 6.5 + (i % 2) * 1.2), .3); hatchet(c, i % 2 ? 'L' : 'R', c.me.yaw + PI, { spot: q, grown: true }); c.fx.puff({ at: q, n: 3, color: '#8fce4a', size: .25, life: .4 }); } }],
        [.17, c => { const at = c.pt(0, 0, .9); (c.data.axes || []).forEach((e, i) => e.home(i * .018)); c.fx.ring({ at, r: 2.6, h: .4, color: c.form.colors[0], core: c.form.colors[2], life: .3, kind: 'glow', flat: true }); c.sfx('wind_s', { pitch: 1.4 }); c.sfx('chain', { pitch: 1.5, vol: .4 }); }], [.48, c => { c.shake(.22, .16); c.sfx('clang', { vol: .3, pitch: .9 }); }]] },
      sig: plant(13, { every: .45, fire: (c, p, yaw, f) => { hatchet(c, c.rand() < .5 ? 'R' : 'L', yaw, { at: p, f, x: 2.3, tag: 'zone' }); c.sfx('swing_m', { at: p, pitch: 1.2, vol: .5 }); } }),
    },

    b1: {
      name: 'Timberlord', model: 'axes_b1', hands: 'LR', dmg: 22, near: 3, range: 11, colors: ['#ffb84a', '#2f6b42', '#fff0b8'], tones: ['#ffc65a', '#7fc850'], bits: CHIPS, hold: 'axes_b1_idle', run: 'axes_b1_run', text: 'Where your axes land, trees grow. And then they fall.', stats: { spd: 1 },
      lines: [['LMB', 'Throw an axe. A tree grows where it lands and falls on the next enemy'], ['3rd hit', 'Chop the ground: three trees fall in front of you'], ['RMB', 'Log Roll: a giant log rolls over everybody'], ['Q', 'Totem Tree: its axes grow into trees too'], ['R', 'TIMBER! One gigantic tree. Watch out below']],
      combo: [...['R', 'L'].map((h, i) => ({ clip: 'axes_b1_' + (i + 1), dur: .76, cut: .48, walk: .4, turn: .7, range: 11, at: [[.15, c => c.trail(true, { hands: h, life: .15 })], [.20, c => c.sfx('swing_l', { pitch: 1.05, vol: .6 })], [.24, c => { c.trail(false); toss(c, h, { back: .3 }); lumber(c, h); }]] })),
        { clip: 'axes_b1_3', dur: 1.12, cut: .80, walk: .1, turn: .4, armor: true, range: 6, at: [[.34, c => c.trail(true, { life: .18 })], [.40, c => { chop(c, { side: -.4, r: 3.1, w: 1.6, sound: 'swing_l' }); chop(c, { side: .4, h: 'L', r: 3.1, w: 1.6, sound: null }); }],
          [.45, c => { const at = thump(c, c.pt(1.7), 2.8, { n: 12, crack: 2, colors: [...EARTH, ...LEAF] }), once = new Set(); c.hit({ arc: 130, r: 3.4 }, { x: 2.5, kb: 4, up: 4, stop: .11, kind: 'wood', big: true }); [0, -1, 1].forEach((j, i) => tree(c, from(at, c.me.yaw + j * .9, .7), c.me.yaw + j * .52, { i, once, x: 2.3, wait: .04 + i * .05, fall: .34 })); c.sfx('quake_s', { pitch: .9 }); c.shake(.4, .25); }], [.58, c => c.trail(false)]] }],
      air: { clip: 'axes_b1_air', dur: .92, cut: .66, walk: .5, air: true, armor: true, tick: land(.38), at: [[.02, c => c.jump(4.5)], [.20, c => { dive(18)(c); c.trail(true); c.sfx('swing_l', { pitch: .8 }); }], [.33, c => { chop(c, { side: -.4, r: 3, w: 1.5, sound: null }); chop(c, { side: .4, h: 'L', r: 3, w: 1.5, sound: null }); }], [.38, c => { const at = thump(c, c.pt(1.2), 3.2, { crack: 2 }); c.trail(false); c.hit({ circle: 3.2, at }, { x: 3.4, kb: 5, up: 7, stop: .11, kind: 'wood' }); c.fx.spikes({ at, r: 2.4, n: 9, h: 1.5, life: .6, kind: 'wood', lean: .5 }); c.sfx('quake_s'); c.sfx('hit_wood', { pitch: .6 }); c.shake(.42, .25); }]] },
      power: { clip: 'axes_b1_power', dur: .98, cut: .64, cd: 5, walk: .15, turn: .3, armor: true, range: 12, at: [[.08, c => { // the log rises out of the ground, then it is pushed
          const obj = c.prop('log'), p = onGround(c, c.pt(1.75), 0), k = c.k, once = new Set(), y0 = .64 * k; let yaw = c.me.yaw, s = 0, roll = 0, dust = 0; obj.rotation.order = 'YXZ'; c.fx.puff({ at: p, n: 6, color: '#b08a5c', size: .35, life: .45 }); c.fx.shards({ at: p, n: 8, colors: [...EARTH, ...LEAF], speed: 3, up: 5, size: .16, life: .6, r: 1 }); c.sfx('hit_wood', { pitch: .6 });
          c.log = c.ent({ obj, life: 2.6, go: false, update(e, dt, t) {
            const g = over(t / .2); if (!e.go) { p.copy(onGround(c, c.pt(1.75), 0)); yaw = c.me.yaw; if (t > .7) return false; } else { const v = 14.5 * Math.min(1, .55 + s * .3), a = p.clone(); s += v * dt; roll += v * dt / .66; c.run.world.move(p, Math.sin(yaw) * v * dt, Math.cos(yaw) * v * dt, .8); const got = flat(a, p); if (s > 15 * k || got < v * dt * .35) return false; onGround(c, p, 0); c.hit({ line: 1.5, w: 4.4, at: from(p, yaw, -.7), yaw }, { x: 17, kb: 9, up: 7, once, stop: .06, kind: 'wood', tag: 'power' }); if (s > dust) { dust += 1.5; c.fx.puff({ at: from(p, yaw, -.5), n: 3, color: DUST, size: .3, life: .4 }); c.sfx('quake_s', { at: p, vol: .3, pitch: 1.4 }); } }
            obj.position.set(p.x, p.y + y0 * g + (e.go ? Math.abs(Math.sin(s * 1.1)) * .16 : 0), p.z); obj.rotation.set(roll, yaw, 0); obj.scale.setScalar(k * Math.max(.05, g));
          }, end() { const at = p.clone().setY(p.y + .6); c.fx.shards({ at, n: 16, colors: [...CHIPS, ...LEAF], speed: 6, up: 6, size: .24, life: .9, r: 1.2 }); c.fx.puff({ at, n: 6, color: '#c9a26c', size: .45 }); if (s > 0) { c.hit({ circle: 2.6, at: p }, { ...ZONE, x: 6, kb: 6, up: 5, kind: 'wood', big: true }); c.sfx('shatter_l', { at: p, pitch: .8 }); c.shake(.3, .2); } } });
        }], [.34, c => { if (c.log && !c.log.dead) c.log.go = true; c.fx.ring({ at: c.pt(1, 0, .05), r: 2, h: .5, color: DUST, life: .3, kind: 'dust' }); c.sfx('swing_l', { pitch: .7 }); c.sfx('quake_s', { pitch: .8 }); c.shake(.35, .22); }]] },
      sig: plant(13, { every: .8, size: 1.2, fire: (c, p, yaw, f) => { lumber(c, c.rand() < .5 ? 'R' : 'L', { at: p, yaw, f, x: 1.6, fall: 2.6, tag: 'zone' }); c.sfx('swing_l', { at: p, pitch: 1.2, vol: .5 }); } }),
      ult: { clip: 'axes_b1_ult', dur: 4.2, cut: 3.7, charge: 45, walk: 0, turn: 0, lock: true, armor: true, range: 12, at: [[.02, c => { // the direction in which the most enemies stand
          if (c.local) { let b = -1, y = c.me.aim ?? c.me.yaw; for (let i = 0; i < 16; i++) { const a = (c.me.aim ?? c.me.yaw) + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU / 16, s = Math.sin(a), k = Math.cos(a); let n = -i * .02; for (const f of c.foes(from(c.me.pos, a, 8), 9)) { const x = f.pos.x - c.me.pos.x, z = f.pos.z - c.me.pos.z, q = x * s + z * k; if (!f.dead && q > 1 && q < 16 && Math.abs(x * k - z * s) < 3.2 + f.r) n += f.boss ? 9 : f.big ? 2 : 1; } if (n > b) { b = n; y = a; } } c.me.target = null; c.me.aim = c.me.yaw = y; } safe(c, 3.9); c.sfx('magic_l', { pitch: .7 }); }],
        [.36, c => chop(c, { sound: 'swing_l' })], [.43, c => { const yaw = c.way = c.me.yaw, at = c.goal = onGround(c, c.pt(2.75), 0), obj = c.prop('bigtree'), k = c.k, T0 = 2.42 / c.run_.speed - .43 / c.run_.speed, T1 = 2.87 / c.run_.speed; let w = 0; obj.rotation.order = 'YXZ'; obj.position.copy(at); thump(c, at.clone(), 4.2, { n: 18, crack: 3.6, colors: [...EARTH, ...LEAF] }); c.hit({ circle: 3.6, at }, { x: 6, kb: 6, up: 9, stop: .1, kind: 'wood', big: true }); c.sfx('quake_l', { pitch: 1 }); c.shake(.6, .5); c.punch(9);
            c.big = c.ent({ obj, life: T1 + .85, bump: 0, update(e, dt, t) { const g = over(t / .42), u = lim((t - T0) / (T1 - T0)), left = e.life - t, z = left < .28 ? Math.max(.02, left / .28) : 1; e.bump = near0(e.bump, 0, 7, dt); w += dt; obj.scale.set(k * (.3 + .7 * g) * z, k * Math.max(.02, g) * z, k * (.3 + .7 * g) * z); obj.rotation.set(t < T1 ? u ** 2.6 * 1.55 + e.bump * .05 * Math.sin(w * 34) : 1.55 - Math.abs(Math.sin((t - T1) * 9)) * .05 * Math.exp(-5 * (t - T1)), yaw, e.bump * .03 * Math.sin(w * 41)); if (u > 0 && u < .6 && !e.creak) { e.creak = true; c.sfx('roar_l', { at, pitch: .55, vol: .35 }); c.sfx('hit_wood', { at, pitch: .4 }); } }, end() { c.fx.puff({ at: from(at, yaw, 6).setY(at.y + 1.5), n: 12, color: '#8fce4a', size: .8, life: .7, up: 1.5, spread: 4 }); } }); }],
        ...[[1.30, 'R', -1], [1.72, 'L', 1]].flatMap(([t, h, s]) => [[t - .06, c => { c.trail(true, { hands: h, life: .2 }); swing(c, -110 * -s, 40 * -s, { h, r: 3.2, w: 1.5, sound: 'swing_l' }); }], [t, c => { const at = c.goal.clone().setY(c.goal.y + 1); if (c.big) c.big.bump = 1; c.hit({ arc: 200, r: 3.6 }, { x: 3, kb: 4, stop: .09, kind: 'wood' }); c.fx.hit({ at: from(at, c.way + PI, .9), size: 1.6, kind: 'wood', color: c.form.colors[0] }); c.fx.shards({ at: from(at, c.way + PI, .9), n: 10, colors: CHIPS, speed: 5, up: 5, size: .2, life: .7 }); c.fx.shards({ at: at.clone().setY(at.y + 8), n: 9, colors: LEAF, speed: 3, up: 1, size: .2, life: 1.3, r: 3.4, grav: 6 }); c.sfx('hit_wood', { pitch: .55 }); c.sfx('hit_heavy', { vol: .5 }); c.shake(.42, .22); }], [t + .12, c => c.trail(false)]]),
        [2.26, c => { c.trail(true, { life: .24 }); round(c, 0, { r: 3.6, w: 1.9 }); }], [2.34, c => { const at = c.goal.clone().setY(c.goal.y + 1); if (c.big) c.big.bump = 1.6; const st = c.prop('stump'), k = c.k; st.position.copy(c.goal); st.rotation.y = c.way; c.ent({ obj: st, life: 5, update(e, dt, t) { st.scale.setScalar(k * (t > 4.75 ? Math.max(.02, (5 - t) / .25) : 1)); } }); c.hit({ circle: 3.8 }, { x: 5, kb: 5, stop: .12, kind: 'wood', big: true }); c.fx.shards({ at, n: 18, colors: CHIPS, speed: 7, up: 6, size: .24, life: .9, r: .8 }); c.sfx('hit_wood', { pitch: .4 }); c.sfx('hit_heavy'); c.shake(.6, .3); }], [2.52, c => c.trail(false)],
        [3.30, c => { const yaw = c.way, a = c.goal, once = new Set(), top = onGround(c, from(a, yaw, 10.4 * c.k)); c.hit({ line: 14.5, w: 6.6, at: a, yaw }, { x: 84, kb: 8, up: 10, stop: .2, kind: 'wood', big: true, once }); c.hit({ circle: 6, at: top }, { x: 84, kb: 8, up: 10, stop: .2, kind: 'wood', big: true, once }); for (let i = 0; i < 5; i++) { const q = onGround(c, from(a, yaw, (2.6 + i * 2.7) * c.k), .2); c.fx.ring({ at: q, r: 3 + (i > 2 ? 1.6 : 0), h: .8, color: DUST, life: .3, kind: 'dust', delay: i * .02 }); c.fx.shards({ at: q, n: 10, colors: i > 1 ? LEAF : EARTH, speed: 7, up: 8, size: .27, life: 1.1, r: 2 }); } c.fx.crack({ at: a, yaw, len: 14, w: 1.2, color: '#5c4636', life: 1.8 }); c.fx.light({ at: top, color: c.form.colors[0], power: 2, r: 18, life: .4 }); c.sfx('quake_l', { pitch: .65 }); c.sfx('e_boom', { pitch: .7 }); c.sfx('hit_wood', { pitch: .4 }); c.shake(1, .7); c.punch(-9); }]] },
    },

    b2: {
      name: 'Hundredfold', model: 'axes_b2', hands: 'LR', dmg: 10, near: 3, range: 11.5, colors: ['#ff8a3c', '#8c2743', '#ffe9a0'], tones: ['#ff8a3c', '#ff5a5f'], bits: ['#ff8a3c', '#8c2743', '#ffe9a0', '#c98f55'], hold: 'axes_b2_idle', run: 'axes_b2_run', text: 'Every hit makes two out of one. A few throws and the air is full of axes.', stats: { spd: 1.05 },
      lines: [['LMB', 'Throw winged axes. Each one splits in two when it hits, again and again'], ['RMB', 'Handful: seven at once'], ['Q', 'Totem Tree: its axes split too'], ['R', 'Axe Rain: throw them up. They come back as forty']],
      tick(c) { swarmOf(c); }, off(c) { if (c.data.swarm) c.data.swarm.dead = true; },
      combo: [...['R', 'L'].map((h, i) => ({ clip: 'axes_b2_' + (i + 1), dur: .40, cut: .22, walk: .7, turn: .8, range: 11.5, at: [[.04, c => c.trail(true, { hands: h, life: .1 })], [.10, c => { c.trail(false); toss(c, h, { back: .14 }); swarmOf(c).throw(c.grip(h), c.me.yaw + (h === 'R' ? -.22 : .22)); }]] })),
        { clip: 'axes_b2_3', dur: .64, cut: .42, walk: .6, turn: .5, range: 11.5, tick: (c, t, dt) => whole(c, dt), at: [[.08, c => c.trail(true, { life: .13 })], [.18, c => { toss(c, 'R', { back: .14 }); swarmOf(c).throw(c.grip('R'), c.me.yaw - .4); }], [.27, c => { c.trail(false); toss(c, 'L', { back: .14 }); swarmOf(c).throw(c.grip('L'), c.me.yaw + .4); }]] }],
      air: { clip: 'axes_b_air', dur: .66, cut: .42, walk: .6, air: true, range: 9, at: [[.02, c => c.jump(6.5)], [.17, c => { toss(c, 'R'); toss(c, 'L'); for (const i of [-1, 0, 1]) swarmOf(c).throw(c.pt(.5, i * .4, .9), c.me.yaw + i * .5, { up: -.5, x: 1.1, tag: 'air' }); }]] },
      power: { clip: 'axes_b2_power', dur: .86, cut: .50, cd: 5, walk: .3, turn: .4, range: 11, at: [[.10, c => c.trail(true, { life: .15 })], [.18, c => { swing(c, 80, -80, { r: 2.4, w: 1.2, kind: 'light' }); swing(c, -80, 80, { h: 'L', r: 2.4, w: 1.2, kind: 'light', sound: 'swing_l' }); }], [.22, c => { c.trail(false); empty(c, 'R', .22); empty(c, 'L', .22); for (let i = -3; i <= 3; i++) swarmOf(c).throw(c.pt(.8, i * .16, .95), c.me.yaw + i * .26, { x: 2.7, max: 2, tag: 'power', k: 1.12 }); c.fx.ring({ at: c.pt(.6, 0, .9), r: 1.6, h: .4, color: c.form.colors[0], core: c.form.colors[2], life: .24, kind: 'glow', flat: true }); c.sfx('magic_s', { pitch: 1.3, vol: .5 }); c.shake(.24, .16); }]] },
      sig: plant(13, { every: .4, fire: (c, p, yaw, f) => { swarmOf(c).throw(p, yaw, { x: 1.9, max: 2, tag: 'zone' }); c.sfx('swing_s', { at: p, pitch: 1.2, vol: .5 }); } }),
      ult: { clip: 'axes_b2_ult', dur: 3.9, cut: 3.45, charge: 45, walk: .15, turn: 0, lock: true, armor: true, range: 10, tick(c, t) {
          if (t < 1.0 || t > 2.75 || t < (c.nx || 0)) return; c.nx = Math.max(c.nx || 0, t - .05) + .045; const L = c.foes(c.goal, 9.5 * c.k), f = c.rand() < .7 && L[c.rand() * L.length | 0], a = c.rand() * TAU, q = f ? from(f.pos, a, c.rand() * .5) : from(c.goal, a, Math.sqrt(c.rand()) * 9.5 * c.k); swarmOf(c).drop(onGround(c, q, 0), 4); }, at: [[.03, c => { c.goal = onGround(c, c.nearest(c.pt(5), 6)?.pos.clone() || c.pt(4.5)); c.sfx('magic_l', { pitch: 1 }); safe(c, 3.4); }],
        [.36, c => { chop(c, { from: -40, to: 130, sound: 'swing_l' }); }], [.40, c => { empty(c, 'R', .5); empty(c, 'L', .5); for (const h of ['R', 'L']) for (let i = 0; i < 4; i++) { const s = swarmOf(c), p = c.grip(h); s.throw(p, c.rand() * TAU, { up: 9, x: 0, k: 1.2, free: true }); } c.fx.pillar({ at: c.pt(0, 0, .1), r: .8, h: 9, color: c.form.colors[0], core: c.form.colors[2], life: .5 }); c.fx.decal({ at: c.goal, r: 10, kind: 'glyph', color: '#b8443f', color2: '#ff8a3c', life: 2.7 }); c.sfx('wind_l', { pitch: 1.4 }); c.shake(.3, .2); c.punch(8); }], [1.04, c => { c.sfx('thunder', { pitch: 1.4, vol: .4 }); }], ...[1.4, 1.9, 2.4].map(t => [t, c => { c.shake(.25, .3); c.sfx('quake_s', { at: c.goal, pitch: 1.2, vol: .6 }); }]),
        [2.62, c => { const F = c.form; for (const [i, h] of [[-1, 'R'], [1, 'L']]) { const g = wrap(c, 'axes_b2_' + h, 1.1, 3), at = onGround(c, from(c.goal, c.me.yaw + PI / 2 * i, 2.3 * c.k), 0), T = .44 / c.run_.speed, tr = ribbon(c, g, -.2, .6, { life: .22, color: F.tones[i > 0 ? 1 : 0] }); let hit = false; c.ent({ obj: g, life: T + 1.15, update(e, dt, t) { const u = lim(t / T); g.position.copy(at).setY(at.y + .9 * c.k + 16 * (1 - u * u)); g.rotation.set(PI - .35 + (hit ? Math.sin((t - T) * 38) * .08 * Math.exp(-6 * (t - T)) : 0), c.me.yaw + i * .5, i * .16); g.scale.setScalar(3 * c.k * lim((e.life - t) / .2)); if (u >= 1 && !hit) { hit = true; tr.stop(); } }, end() { tr.stop(); } }); } }],
        [3.06, c => { const C = c.form.colors, at = c.goal; c.hit({ circle: 6.6, at }, { x: 100, kb: 9, up: 9, stop: .17, kind: 'wood', big: true }); thump(c, at.clone(), 6.4, { n: 20, crack: 5, glow: C[0], colors: [...c.form.bits, ...EARTH] }); c.fx.boom({ at: at.clone().setY(at.y + .7), r: 3, color: C[0], color2: '#ffc079', core: C[2], life: .42 }); for (const i of [0, 1]) c.fx.ring({ at, r: 5 + i * 3, h: 1.5 - i * .5, color: C[0], core: C[2], life: .4 + i * .14, kind: 'glow', delay: i * .08 }); c.sfx('quake_l', { at }); c.sfx('e_boom', { at, pitch: 1.1 }); c.shake(.9, .5); c.punch(-8); }]] },
    },
  },
};
