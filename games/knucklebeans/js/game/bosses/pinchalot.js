// SIR PINCHALOT, Knight of Three Houses. A hermit crab lives in what he finds: the stern of a galleon, a castle tower, a treasure chest. Every house fights in its own way.
// The trick: a house is a part with life. When it breaks he stands there in his bathing trunks and runs to the next house that falls from above - but who hits that house first
// makes it roll away (`roll`), and right through him if the aim is good (`strike`). data.mode: home (in a house) | nude (on the way to the next one) | bare (there is none left).
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { RAD, TAU, angle, clamp, damp, easeOut, lerp, smooth } from '../../core/util.js';
import { boom, chain, chord, rumble } from '../../audio/sounds.js';
import { build, dust, follow, hostOf, inStep, mark, r2, seeThrough, spot, surge, surges } from './doodledoom.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, A = new V3(), B = new V3(), C = new V3(), Qa = new Q4(), Qb = new Q4(), M4 = new THREE.Matrix4(), UP = new V3(0, 1, 0), ONE = new V3(1, 1, 1);
const RED = '#e2502f', TEAL = '#17a195', CREAM = '#ffeccb', GOLD = '#ffc83d', HOT = '#fff0a8', SEA = '#8fe8ff', FOAM = ['#3fb6d8', '#eafcff', '#7fdcf0'], WOOD = ['#c98848', '#ffd9a0', '#2b4bb0', '#ffeccb'], STONE = ['#a9a2dc', '#e6e0ff', '#17a195', '#6a61a8'], LOOT = ['#7a3fc4', '#ffc83d', '#a468ee', '#ffe27a'];
const FILE = 'b_pinchalot_houses', ORDER = ['ship', 'tower', 'chest'], WAY = 17, SOCK = new V3(0, 1.7, -.75);
/** back, up: where the middle of the house is when he wears it; low: its lowest point; hits: what it says when it breaks */
const HOUSE = { ship: { back: 2.2, up: 2.4, low: .42, colors: WOOD, snd: 'wood' }, tower: { back: 2.6, up: 2.9, low: .28, colors: STONE, snd: 'stone' }, chest: { back: 2.15, up: 2.1, low: .4, colors: LOOT, snd: 'gold' } };
const thing = (a, name, mat) => assets.obj(FILE, name, mat || a.run.mat);

// ---------- the houses ----------
function make(a, n) {
  const m = a.f.mat, g = new THREE.Group(), h = { n, g }; g.add(thing(a, n, m));
  if (n === 'ship') h.guns = [1, -1].flatMap(s => [.95, 1.95, 2.95].map(y => { const o = thing(a, 'cannon', m); o.rotation.y = s * Math.PI / 2; o.position.set(s * 1.3, .72, .75 - y); g.add(o); return { o, s, out: 0, go: 0 }; }));
  if (n === 'tower') { h.hinge = new THREE.Group(); h.hinge.position.set(0, 1.94, .14); g.add(h.hinge); h.planks = [0, 1, 2, 3].map(i => { const o = thing(a, 'bridge', m); o.scale.set(1 - .07 * i, 1, 1); o.position.z = -.02 * i; h.hinge.add(o); return o; }); h.far = 0; h.dip = 0; }
  if (n === 'chest') { h.lid = thing(a, 'lid', m); h.lid.position.set(0, 1.58, .33); g.add(h.lid); h.gape = .12; }
  return h;
}
/** other clips for standing and walking, another speed: at home, on the run, without a house for good */
function mode(b, n) {
  const d = b.data, K = d.all = d.all || b.bank, c = K.clips; d.mode = n; b.bank = Object.create(K, { clips: { value: n === 'home' ? c : n === 'nude' ? { ...c, move: c.nude_run, idle: c.nude_idle } : { ...c, move: c.bare_move, idle: c.bare_idle } } }); b.said = null;
  b.def = { ...b.def, speed: n === 'home' ? 2.7 : n === 'nude' ? 4.6 : 4.2, accel: n === 'home' ? 4 : 8 }; b.weakAll = d.soft = n === 'nude' ? 1.8 : n === 'bare' ? 1.15 : 1;
  for (const k of ORDER) b.parts[k].show = d.house?.n === k;
}
const wear = (b, h) => { b.data.house = h; b.bones.shell.add(h.g); };
/** he has house n on his back, at once (the first one, and in tests); without n he has none left */
export function dress(b, a, n) { b.data.house?.g.removeFromParent(); b.data.house = null; b.data.idx = n ? ORDER.indexOf(n) : 3; if (n) { b.mend(n); wear(b, make(a, n)); } mode(b, n ? 'home' : 'bare'); }
/** the house he wears bursts */
function burst(b, a) {
  const d = b.data, h = d.house; if (!h) return; const K = HOUSE[h.n], at = a.pt(-K.back, 0, K.up); d.house = null; d.idx = ORDER.indexOf(h.n) + 1; h.g.removeFromParent(); mode(b, 'nude'); d.nudeT = 0;
  a.sfx('pc_crash', { at }); a.shake(.9, .5); a.fx.boom({ at, r: 3.6, kind: 'light', color: K.colors[1], color2: K.colors[0], life: .45 }); for (const s of [.5, .32, .2]) a.fx.shards({ at, n: 18, colors: K.colors, speed: 8 + 10 * (.5 - s), up: 7, size: s, life: 1.5, grav: 13 }); a.fx.puff({ at, n: 16, color: '#fff3df', size: .9, spread: 2.4, up: 1.6, life: 1.1 }); if (a.host) d.then = ['shock'];
}
/** where the next one falls: not on a bean, a good run away (host) */
function place(b, H) {
  const h = b.data.home, w = b.run.world; for (let n = 0; n < 40; n++) { const y = H.rand() * TAU, r = 9 + 3 * H.rand(), x = b.pos.x + Math.sin(y) * r, z = b.pos.z + Math.cos(y) * r; if (Math.hypot(x - h.x, z - h.z) < WAY - 3 && w.free(x, z, 2.4) && w.ground.clear(b.pos.x, b.pos.z, x, z, 1.8) && !H.beans().some(q => Math.hypot(q.pos.x - x, q.pos.z - z) < 3.4)) return { x: r2(x), z: r2(z) }; }
  return { x: r2(h.x), z: r2(h.z) };
}
function falls(b, q, a) {
  const d = b.data, n = ORDER[d.idx]; if (!n) return; drop(b, a); const K = HOUSE[n], h = make(a, n), piv = a.add(new THREE.Group()), at = spot(a, q.x, q.z); piv.add(h.g); h.g.position.set(0, 1.7 - K.up, K.back - .75); piv.position.set(at.x, at.y + 60, at.z);
  d.lie = { n, h, piv, at, yaw: q.y, state: 'fall', t: 0, rolls: 0, q: new Q4(), lift: K.up - K.low - .1, sq: 0, sv: 0 }; a.warn({ circle: 3 }, 1.3, { at }); a.sfx('pc_fall', { at });
}
function drop(b, a) { const e = b.data.lie; if (!e) return; b.data.lie = null; free(b, e); a.remove(e.piv); }
function free(b, e) { e.block?.free(); e.block = null; const i = b.targets.indexOf(e.target); if (i >= 0) b.targets.splice(i, 1); }
/** it stands: solid, and it can be hit */
function stands(b, e, a) {
  e.state = 'lie'; e.t = 0; e.block = a.run.world.block(e.at.x, e.at.z, 1.55); if (e.rolls >= 3) return;
  e.target = { id: 'house', pos: e.at, r: 1.9, h: 3.4, dead: true /* nobody aims at it by himself, but it can be hit */, hit: () => { const T = a.run.clock, me = a.run.me; if (e.state !== 'lie' || T < (e.next || 0)) return; e.next = T + .5; a.send('roll', { f: [r2(e.at.x), r2(e.at.z)], ...aim(b, e, me, a) }); } }; b.targets.push(e.target);
}
/** the way it rolls: away from the bean, inside the arena; a little help if he stands nearly in the line */
function aim(b, e, me, a) {
  const h = b.data.home, w = a.run.world; let y = Math.atan2(e.at.x - me.pos.x, e.at.z - me.pos.z); const c = Math.atan2(b.pos.x - e.at.x, b.pos.z - e.at.z), g = Math.hypot(b.pos.x - e.at.x, b.pos.z - e.at.z); if (g < 11 && Math.abs(angle(c - y)) < .5) y = c;
  let best = null; for (const k of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) for (const l of [8.5, 6]) { if (best && l * (1 - Math.abs(k) * .2) <= best.v) continue; const x = e.at.x + Math.sin(y + k) * l, z = e.at.z + Math.cos(y + k) * l; if (Math.hypot(x - h.x, z - h.z) < WAY - 1.5 && w.free(x, z, 1.9)) best = { t: [r2(x), r2(z)], v: l * (1 - Math.abs(k) * .2) }; }
  return { t: best?.t || [r2(lerp(e.at.x, h.x, .7)), r2(lerp(e.at.z, h.z, .7))] };
}
/** where it comes to rest behind him when it has rolled over him */
function beyond(b, e, a) {
  const h = b.data.home, w = a.run.world; for (const l of [6.4, 5.4, 4.4]) for (const k of [0, .4, -.4, .8, -.8, 1.3, -1.3]) { const x = b.pos.x + Math.sin(e.dir + k) * l, z = b.pos.z + Math.cos(e.dir + k) * l; if (Math.hypot(x - h.x, z - h.z) < WAY - 1.5 && w.free(x, z, 1.9)) return [r2(x), r2(z)]; }
  return [r2(e.from.x), r2(e.from.z)];
}
function rolls(b, q, a) {
  const e = b.data.lie; if (!e || e.state !== 'lie') return; free(b, e); e.state = 'roll'; e.t = 0; e.over = 0; e.rolls++; e.from = spot(a, ...q.f); e.to = spot(a, ...q.t); e.y0 = e.yaw; e.dir = Math.atan2(e.to.x - e.from.x, e.to.z - e.from.z); e.ax = new V3(Math.cos(e.dir), 0, -Math.sin(e.dir)); e.dur = .45 + .085 * e.from.distanceTo(e.to); e.sv = 6;
  a.sfx('pc_roll', { at: e.at }); a.shake(.3, .25); a.fx.ring({ at: e.at, r: 3.6, color: HOT, life: .4, kind: 'dust' }); a.fx.shards({ at: C.copy(e.at).setY(e.at.y + 1), n: 8, colors: HOUSE[e.n].colors, speed: 6, up: 4, size: .18 });
  if (a.host && b.move?.def === MOVES.don) b.data.then = ['plump'];
}
function houseTick(b, dt, a) {
  const d = b.data, e = d.lie, T = b.run.clock; if (!e) return; e.t += dt; e.sv += (-e.sq * 190 - e.sv * 9) * dt; e.sq += e.sv * dt; let up = 0; e.q.setFromAxisAngle(UP, e.yaw);
  if (e.state === 'fall') { const u = clamp(e.t / 1.3); up = 34 * (1 - u * u); e.q.multiply(Qa.setFromAxisAngle(A.set(1, 0, .4).normalize(), (1 - u) * 1.1)); if (u >= 1) { stands(b, e, a); e.sv = -9; a.sfx('pc_thud', { at: e.at }); a.shake(.8, .4); a.hurt({ circle: 3 }, 12, { at: e.at, kb: 9, up: 5 }); a.fx.ring({ at: e.at, r: 6, color: '#f7ead0', life: .55, kind: 'dust' }); a.fx.puff({ at: e.at, n: 16, color: '#f7ead0', size: .7, spread: 3, life: .9 }); a.fx.crack({ at: e.at, len: 3.4, life: 1.4 }); hint(a, 'roll', 'HIT HIS NEW HOUSE!', 'It rolls away and he stays naked'); } }
  else if (e.state === 'roll') {
    const u = clamp(e.t / e.dur), k = 1 - (1 - u) * (1 - u) * (1 - .35 * u), w = TAU * k; e.at.lerpVectors(e.from, e.to, k); e.at.y = a.ground(e.at.x, e.at.z); e.q.setFromAxisAngle(e.ax, w).multiply(Qa.setFromAxisAngle(UP, e.yaw)); up = Math.abs(Math.sin(w * 2)) * .55 + Math.abs(Math.sin(u * Math.PI * 3)) * .7 * (1 - u) + (e.over || 0) * Math.sin(Math.PI * Math.min(1, u * 1.7)); if ((e.dT = (e.dT || 0) - dt) < 0) { e.dT = .07; a.fx.puff({ at: e.at, n: 2, color: '#f7ead0', size: .5, spread: 1.4, life: .6 }); }
    if (a.host && !b.dead && d.mode === 'nude' && u < .92 && b.move?.def !== MOVES.bowled && Math.hypot(e.at.x - b.pos.x, e.at.z - b.pos.z) < 3.3) a.send('strike', { x: r2(e.at.x), z: r2(e.at.z), t: beyond(b, e, a) });
    if (a.host) for (const f of a.run.foes.list) if (!f.boss && !f.dead && Math.hypot(f.pos.x - e.at.x, f.pos.z - e.at.z) < 2) a.run.foes.apply(f, { dmg: f.max * .7, kx: Math.sin(e.dir) * 9, kz: Math.cos(e.dir) * 9, up: 5 });
    if (u >= 1) { stands(b, e, a); e.sv = -5; a.sfx('pc_thud', { at: e.at, vol: .6, pitch: 1.3 }); a.fx.puff({ at: e.at, n: 7, color: '#f7ead0', size: .5, spread: 2, life: .6 }); }
  } else if (e.target && b.targets.includes(e.target)) { e.q.multiply(Qa.setFromAxisAngle(A.set(0, 0, 1), .02 * Math.sin(T * 2.2))); if ((e.gT = (e.gT ?? .3) - dt) < 0) { e.gT = .85; a.fx.ring({ at: e.at, r: 3.6, color: GOLD, life: .6, kind: 'glow' }); a.fx.puff({ at: C.copy(e.at).setY(e.at.y + 3.2), n: 3, color: HOT, size: .13, up: 1.6, spread: 1.4, life: .8 }); } }
  const s = clamp(e.sq * .12, -.22, .22); e.piv.position.set(e.at.x, e.at.y + e.lift * (1 + s) + up, e.at.z); e.piv.quaternion.copy(e.q); e.piv.scale.set(1 - s * .5, 1 + s, 1 - s * .5);
}
/** guns, bridge and lid go where they should be; the house stands on his back as `d.fit` says (he has just crept in) */
function wornTick(b, dt, a) {
  const d = b.data, h = d.house, m = b.move?.def; if (!h) return; const K = HOUSE[h.n], mid = K.back - .75; d.fit = Math.max(0, (d.fit || 0) - dt / .25); const k = d.fit * d.fit; h.g.position.set(0, 0, 0); h.g.quaternion.identity(); if (k > 0 && d.off) { h.g.position.copy(d.off).multiplyScalar(k); }
  if (d.twirl) { Qa.setFromAxisAngle(UP, d.twirl.w); Qb.setFromEuler(E.set(Math.sin(a.run.clock * 5) * d.twirl.tip, 0, Math.cos(a.run.clock * 5) * d.twirl.tip)); h.g.quaternion.copy(Qb).multiply(Qa); h.g.position.copy(A.set(0, 0, -mid)).sub(C.set(0, 0, -mid).applyQuaternion(h.g.quaternion)); h.g.position.z += d.twirl.k * K.back; }
  if (h.guns) for (const q of h.guns) { q.out = damp(q.out, q.go, 16, dt); q.o.position.x = q.s * (1.3 + 1.05 * q.out); }
  if (h.hinge) { const up = m === MOVES.bridge ? 0 : 1; if (up) { h.far = damp(h.far, 0, 8, dt); h.dip = damp(h.dip, 0, 8, dt); } h.hinge.rotation.x = h.dip; h.planks.forEach((o, i) => { o.position.y = 1.96 * Math.min(i, h.far * 3.02 * (i / 3)); o.visible = i === 0 || h.far > .02; }); }
  if (h.lid) { if (![MOVES.coins, MOVES.snap, MOVES.shine].includes(m)) h.gape = damp(h.gape, .12 + .05 * Math.sin(b.run.clock * 2), 6, dt); h.lid.rotation.x = h.gape; if ((d.glT = (d.glT || 0) - dt) < 0) { d.glT = .28; a.fx.puff({ at: h.g.localToWorld(C.set((Math.random() - .5) * 3, 1.8, -2.9)), n: 1, color: HOT, size: .12, up: 1.3, spread: .5, life: .8 }); } }
  // nobody walks through the wall of the house
  const me = a.run.me; if (me.dead || me.act === 'dodge' || b.st === 'spawn' || d.twirl) return; const c = a.pt(-K.back), x = me.pos.x - c.x, z = me.pos.z - c.z, l = Math.hypot(x, z) || 1; if (l < 2) { const v = Math.min(2 - l, 7 * dt); a.run.world.move(me.pos, x / l * v, z / l * v, me.r); }
}
const E = new THREE.Euler();

// ---------- parts of the moves ----------
function hint(a, id, text, sub) { const T = a.f.data.told; if (T[id]) return; T[id] = true; a.run.announce(text, { sub, color: '#fff4d6', color2: RED, time: 2.4 }); }
const tired = (from, to, k = 1.4) => [[from, a => { a.f.weakAll = Math.max(a.f.data.soft, 1) * k; }], [to, a => { a.f.weakAll = a.f.data.soft; }]], rested = a => { a.f.weakAll = a.f.data.soft; };
/** how far he can run straight ahead without leaving the arena */
function room(b, max) { const h = b.data.home, x = b.pos.x - h.x, z = b.pos.z - h.z, p = x * Math.sin(b.yaw) + z * Math.cos(b.yaw); return clamp(-p + Math.sqrt(Math.max(0, p * p - x * x - z * z + WAY * WAY)), 5, max); }
const clawTip = (b, o = new V3()) => b.bones.bthumb.getWorldPosition(o);
/** he turns until `off` (radians) from the line to his target; for the flank and the back */
function turn(a, dt, off, rate) { const b = a.f, t = b.target; if (a.host && t && !t.dead) b.yaw += angle(Math.atan2(t.pos.x - b.pos.x, t.pos.z - b.pos.z) + off - b.yaw) * (1 - Math.exp(-rate * dt)); }
function thump(a, at, r, dmg, o = {}) { a.hurt({ circle: r }, dmg, { at, kb: 7, up: 5.5, ...o }); a.fx.ring({ at, r: r * 1.5, color: '#f7ead0', life: .5, kind: 'dust' }); a.fx.puff({ at, n: 7, color: '#f7ead0', size: .36, spread: r * .8, life: .6 }); }
const jab = (a, big) => { a.sfx('pc_stab', { pitch: big ? .8 : 1.1 + a.rand() * .1 }); a.fx.slash?.({ at: a.pt(1.6, big ? -.7 : .6, 1.4), yaw: a.f.yaw, r: 3.4, arc: 46, color: CREAM, life: .16 }); };
/** a ball flies out of a gun into its circle */
function shot(a, gun, to) { const h = a.f.data.house; if (!h?.guns || !to) return; const g = h.guns[gun], from = g.o.localToWorld(new V3(0, 0, .8)), dir = A.set(g.s, .1, 0).applyAxisAngle(UP, a.f.yaw).clone(), m = thing(a, 'ball'); m.scale.setScalar(1.15); g.out = .25; a.sfx('pc_gun', { pitch: .95 + a.rand() * .12 }); a.shake(.35, .2); a.fx.puff({ at: from, n: 9, color: '#ffffff', size: .55, spread: .5, dir, speed: 6, life: .8 }); a.fx.light({ at: from, color: '#ffd27a', r: 7, life: .15 }); a.shoot({ from, to, arc: 1.5, speed: Math.max(3, Math.hypot(to.x - from.x, to.z - from.z) / .65), r: .1, dmg: 0, model: m, spin: 9, onEnd: () => { thump(a, to, 2.3, 17); a.sfx('pc_land', { at: to }); a.shake(.25, .2); a.fx.shards({ at: to, n: 6, colors: ['#f7ead0', '#34306a'], speed: 6, size: .2 }); } }); }
const guns = (a, on) => { const h = a.f.data.house; if (h?.guns) for (const g of h.guns) g.go = on && g.s === a.data.s ? 1 : 0; };

// ---------- arrows ----------
const ARROWS = 44;
/** arrows of one field: they come down together and stick */
function arrows(a, yaws) {
  const d = a.f.data; if (!d.quiver) { const o = thing(a, 'arrow'); o.updateMatrixWorld(true); let g; o.traverse(q => { if (q.isMesh) { g = q.geometry.clone().applyMatrix4(q.matrixWorld); } }); d.quiver = a.add(new THREE.InstancedMesh(plain(g), a.run.mat, ARROWS)); d.quiver.frustumCulled = false; d.quiver.count = 0; d.rain = []; }
  for (const y of yaws) for (let i = 0; i < 13; i++) { const w = y + (a.rand() - .5) * 52 * RAD, r = 2.8 + 9.4 * Math.sqrt(a.rand()); d.rain.push({ at: spot(a, a.f.pos.x + Math.sin(w) * r, a.f.pos.z + Math.cos(w) * r), t: -a.rand() * .12, w: a.rand() * TAU, tip: (a.rand() - .5) * .5 }); }
  while (d.rain.length > ARROWS) d.rain.shift();
}
/** packed positions become plain numbers: the instanced mesh cannot use the offset of the file */
function plain(g) { const o = new THREE.BufferGeometry(); for (const n of ['position', 'color']) { const p = g.attributes[n], v = new Float32Array(p.count * p.itemSize); for (let i = 0; i < p.count; i++) for (let k = 0; k < p.itemSize; k++) v[i * p.itemSize + k] = p.getComponent(i, k); o.setAttribute(n, new THREE.BufferAttribute(v, p.itemSize)); } if (g.index) o.setIndex(g.index.clone()); return o; }
function arrowTick(b, dt) {
  const d = b.data, L = d.rain; if (!L) return; for (const q of L) q.t += dt; d.rain = L.filter(q => q.t < 1.25); d.rain.forEach((q, i) => { const u = clamp(q.t / .22), k = clamp((1.25 - q.t) / .25); C.copy(q.at); C.y += .75 + (1 - u) * 11; Qa.setFromEuler(E.set(Math.PI / 2 + q.tip * .5, q.w, 0, 'YXZ')); d.quiver.setMatrixAt(i, M4.compose(C, Qa, A.setScalar(q.t < 0 ? .001 : 1.15 * k))); }); d.quiver.count = d.rain.length; d.quiver.instanceMatrix.needsUpdate = true;
}

const MOVES = {
  // ---------- in every house ----------
  // jab, jab - and the big claw from above. Step aside, it sticks in the sand
  jabs: { clip: 'jabs', dur: 2.9, cd: 2, at: [[.02, a => { mark(a, { arc: 66, r: 5 }, .70, { lock: .22 }); a.sfx('pc_hm', { pitch: 1.1 }); }], [.74, a => { jab(a); a.hurt({ arc: 66, r: 5 }, 8, { kb: 2 }); }], [1.05, a => { jab(a); a.hurt({ arc: 66, r: 5.2 }, 8, { kb: 2 }); }], [.93, a => mark(a, { circle: 2.8, ahead: 4.8, side: -.5 }, .81, { lock: .28 })], [1.2, a => a.sfx('pc_ha')],
    [1.75, a => { const at = a.pt(4.8, -.5); at.y = a.ground(at.x, at.z); thump(a, at, 2.8, 20); a.sfx('pc_slam'); a.shake(.6, .35); a.fx.crack({ at, len: 3.2, life: 1.4 }); }], ...[2.0, 2.3].map(s => [s, a => a.sfx('pc_tug')]), [2.6, a => a.sfx('pc_pop', { vol: .6, pitch: .8 })], ...tired(1.8, 2.6)], tick: (a, t, dt) => follow(a, dt, [[0, .5], [1.1, 1.46]], 5), end: rested },
  // visor shut, and off he runs. In the galleon a wave runs on in front of him; without a house he does it three times
  lance: { clip: 'lance', dur: 3.2, cd: 6, at: [[.02, a => { a.L = room(a.f, 13); a.once = new Set(); mark(a, { line: a.L + 2.6, w: 3 }, .96, { lock: .28 }); a.sfx('pc_ha', { pitch: .9 }); }], [.30, a => a.sfx('pc_clack')], [.55, a => a.sfx('pc_paw')], [.76, a => a.sfx('pc_paw', { pitch: 1.1 })], [.98, a => { a.dash(a.L, .56, a.f.yaw); a.on = true; a.sfx('pc_charge'); a.shake(.3, .5); }],
    [1.56, a => { a.on = false; const at = a.pt(4.4, -.4); at.y = a.ground(at.x, at.z); a.sfx('pc_slam', { vol: .8 }); a.shake(.5, .3); dust(a, at, 3); a.fx.crack({ at, len: 2.6, life: 1.3 }); if (a.f.data.house?.n === 'ship') surge(a, a.pt(1), { yaw: a.f.yaw, deg: 150, r: 3, max: 15, v: 12, h: 1.1, dmg: 13, cols: FOAM }); if (a.data.n > 1) { if (a.host) a.f.data.then = ['lance', { n: a.data.n - 1 }]; } else a.f.weakAll = a.f.data.soft * 1.45; }], ...[1.95, 2.3].map(s => [s, a => a.sfx('pc_tug')]), [2.72, a => { a.sfx('pc_pop', { vol: .6, pitch: .8 }); rested(a); }]],
    tick(a, t, dt) { follow(a, dt, [[0, .68]], 7); if (!a.on) return; a.hurt({ circle: 1.9, ahead: 2.6 }, 19, { kb: 9, up: 5, once: a.once }); if ((a.dT = (a.dT || 0) - dt) < 0) { a.dT = .04; dust(a, a.pt(-.5), 1.6, 3); } }, end: rested },

  // ---------- the galleon ----------
  // he shows his flank: three guns, two rounds. The last shot throws him on his side
  broadside: { clip: 'broadside', dur: 5.4, cd: 9, at: [[.05, a => a.sfx('pc_ha')], [.5, a => { guns(a, true); a.sfx('pc_port'); hint(a, 'guns', 'BROADSIDE!', 'Leave the red circles'); }], [.95, a => a.sfx('pc_fuse')], ...[0, 1].flatMap(k => [[1.20 + .9 * k, a => { if (a.host) a.send('aim', { p: circles(a.f, hostOf(a)) }); }], ...[0, 1, 2].map(i => [1.55 + .9 * k + .15 * i, a => { const n = a.f.data.at?.length || 0; for (let j = i; j < n; j += 3) shot(a, i + (a.data.s > 0 ? 0 : 3), a.f.data.at[j]); }])]),
    [2.80, a => { a.sfx('pc_creak'); a.sfx('pc_oh'); }], [3.1, a => { a.sfx('pc_thud', { pitch: 1.2 }); a.shake(.6, .35); dust(a, a.pt(-1.5, -2.2 * a.data.s), 4, 14); }], ...[3.5, 4.0, 4.4].map(s => [s, a => a.sfx('pc_creak', { vol: .5, pitch: 1.3 })]), ...tired(3.0, 4.75, 1.6), [4.9, a => { guns(a, false); a.sfx('pc_thud', { vol: .6, pitch: 1.5 }); a.shake(.25, .2); }]],
    tick(a, t, dt) { if (t < 1.1) turn(a, dt, -a.data.s * Math.PI / 2, 6); a.f.data.tilt = a.data.s * RAD * (t < 2.8 ? 0 : t < 4.6 ? 58 * easeOut(clamp((t - 2.8) / .3)) + 6 * Math.exp(-(t - 3.1) * 5) * Math.sin(Math.max(0, t - 3.1) * 16) + 3 * Math.sin(t * 9) : 58 * (1 - smooth((t - 4.6) / .32))); }, end(a) { guns(a, false); a.f.data.tilt = 0; rested(a); } },

  // ---------- the tower ----------
  // three volleys; every second field is safe, and then it is the other way round
  arrows: { clip: 'arrows', dur: 4.9, cd: 10, at: [[.05, a => { a.sfx('pc_ha'); hint(a, 'arrows', 'ARROWS!', 'Stand in the gaps, then change'); }], ...[0, 1, 2].flatMap(k => [[.46 + .92 * k, a => { for (let i = k % 2; i < 6; i += 2) a.warn({ arc: 60, r: 12.6, r0: 2.2 }, .96, { yaw: a.data.y + i * 60 * RAD }); }], [.64 + .92 * k, a => { a.sfx('pc_twang'); a.fx.puff({ at: a.pt(-2.7, 0, 6), n: 8, color: CREAM, size: .3, up: 9, spread: 1.4, life: .5 }); }],
    [1.25 + .92 * k, a => arrows(a, [0, 2, 4].map(i => a.data.y + (i + k % 2) * 60 * RAD))], [1.42 + .92 * k, a => { a.sfx('pc_rain'); a.shake(.25, .2); for (let i = k % 2; i < 6; i += 2) a.hurt({ arc: 58, r: 12.6, r0: 2.2 }, 15, { yaw: a.data.y + i * 60 * RAD, kb: 2, up: 3 }); }]]), [3.45, a => a.sfx('pc_pant')], [4.05, a => a.sfx('pc_pant')], ...tired(3.3, 4.75)], end: rested },
  // he ducks, and his own drawbridge comes down over his head
  bridge: { clip: 'bridge', dur: 4.8, cd: 7, at: [[.02, a => { mark(a, { line: 8.6, w: 3.2, ahead: .6 }, 1.12, { lock: .34 }); a.sfx('pc_hm'); }], ...[.35, .5, .65, .8].map((s, i) => [s, a => a.sfx('pc_ratchet', { pitch: 1 + i * .08 })]), [1.13, a => { a.sfx('pc_bridge'); a.shake(.9, .45); a.hurt({ line: 8.6, w: 3.2, ahead: .6 }, 22, { kb: 8, up: 6 }); for (const s of [3, 5.5, 8]) dust(a, a.pt(s), 2.6, 8); a.fx.crack({ at: a.pt(6), len: 3.6, life: 1.6 }); }], [1.9, a => a.sfx('pc_hm', { pitch: 1.4, vol: .6 })], [2.7, a => a.sfx('pc_hm', { pitch: 1.5, vol: .6 })], ...tired(1.3, 3.75, 1.5), ...[3.5, 3.66, 3.82].map(s => [s, a => a.sfx('pc_ratchet')])],
    tick(a, t, dt) { follow(a, dt, [[0, .8]], 3.6); const h = a.f.data.house; if (!h?.hinge) return; h.far = clamp((t - .92) / .16) * (1 - smooth((t - 3.5) / .5)); h.dip = (t < .92 ? .12 * smooth(t / .8) * (1 + .3 * Math.sin(t * 60)) : lerp(.12, 99 * RAD, clamp((t - .94) / .19) ** 1.6)) * (1 - smooth((t - 3.55) / .6)); }, end: rested },
  // legs in, claws in, head in - and the tower turns like a top. Keep away until he is dizzy
  spin: { clip: 'spin', dur: 6.6, cd: 14, at: [[.0, a => { a.v = { x: 0, z: 0 }; a.once = new Set(); a.ho = a.warn({ circle: 3 }, .9, { hold: 3.5 }); a.sfx('pc_ha', { pitch: 1.1 }); }], ...[.3, .42, .56, .7].map((s, i) => [s, a => a.sfx('pc_pop', { vol: .5, pitch: .8 + .12 * i })]), [.86, a => { a.sfx('pc_spin'); a.go = true; a.f.weakAll = .3; hint(a, 'spin', 'KEEP AWAY!', 'Hit him when he is dizzy'); }], [4.25, a => { a.go = false; a.ho?.stop?.(); a.sfx('pc_pop', { pitch: .7 }); rested(a); }], ...tired(4.4, 6.3, 1.7), ...[4.7, 5.5].map(s => [s, a => a.sfx('pc_dizzy')])],
    tick(a, t, dt) {
      const b = a.f, d = b.data, w = smooth((t - .75) / .5) * (1 - smooth((t - 3.7) / .75)); a.w = (a.w || 0) + 15 * w * dt; if (t > 4.2 && !a.stop) { a.stop = true; a.rest = a.w % TAU; } const q = d.twirl = { w: t < 4.2 ? a.w : a.rest * (1 - smooth((t - 4.2) / .4)), k: smooth((t - .7) / .3) * (1 - smooth((t - 4.2) / .35)), tip: .10 * smooth((t - 3) / 1) * (1 - smooth((t - 4.2) / .3)) + .03 * w }; if (t > 4.65) d.twirl = null;
      a.ho?.move?.(spot(a, b.pos.x, b.pos.z)); if (!a.go) return; if (t > a.reset || !a.reset) { a.reset = t + .9; a.once.clear(); } a.hurt({ circle: 2.75 }, 14, { kb: 10, up: 5, once: a.once }); if ((a.dT = (a.dT || 0) - dt) < 0) { a.dT = .06; const y = a.w * 1.7; a.fx.puff({ at: a.pt(Math.cos(y) * 2, Math.sin(y) * 2), n: 2, color: '#f7ead0', size: .45, spread: .6, life: .5 }); }
      const g = b.target; if (!a.host || !g) return; const x = g.pos.x - b.pos.x, z = g.pos.z - b.pos.z, l = Math.hypot(x, z) || 1, sp = 6.4 * w; a.v.x += (x / l * sp - a.v.x) * 1.7 * dt; a.v.z += (z / l * sp - a.v.z) * 1.7 * dt; const h = d.home, px = b.pos.x - h.x, pz = b.pos.z - h.z, pl = Math.hypot(px, pz); if (pl > WAY - 2 && a.v.x * px + a.v.z * pz > 0) { const n = (a.v.x * px + a.v.z * pz) / pl; a.v.x -= 1.8 * n * px / pl; a.v.z -= 1.8 * n * pz / pl; } b.dash = { vx: a.v.x, vz: a.v.z, t: .05 };
    }, end(a) { a.f.data.twirl = null; a.ho?.stop?.(); rested(a); } },

  // ---------- the treasure chest ----------
  // big coins roll in all directions, then between them - and one comes back. He has to pick it up
  coins: { clip: 'coins', dur: 4.7, cd: 9, at: [[.04, a => { a.sfx('pc_jingle'); wheel(a, 0, .92); }], ...[0, 1].flatMap(k => [[.96 + .84 * k, a => { mint(a, k); if (!k) wheel(a, 1, .82); }]]), [2.1, a => { a.toy = a.add(thing(a, 'coin')); a.sfx('pc_coin'); }], [2.85, a => a.sfx('pc_coin', { pitch: 1.3 })], [3.35, a => { a.sfx('pc_love'); hint(a, 'greed', 'HE LOVES GOLD', 'Now is your chance'); }], [4.34, a => a.sfx('pc_coin', { pitch: .9 })], ...tired(2.1, 4.35, 1.5)],
    tick(a, t, dt) {
      const h = a.f.data.house; follow(a, dt, [], 0); if (h?.lid) h.gape = lerp(h.gape, t < .9 ? .15 + .12 * Math.abs(Math.sin(t * 26)) : t < 2.3 ? 1.5 : t < 4.2 ? .5 : t < 4.5 ? 1.0 : .12, 1 - Math.exp(-14 * dt)); const m = a.toy; if (!m) return; m.rotation.order = 'YXZ';
      if (t < 2.85) { const u = clamp((t - 2.1) / .5), p = a.pt(lerp(8.5, 4.1, u), lerp(-2.4, .35, u), .5); p.y = a.ground(p.x, p.z) + lerp(.52, .12, smooth((u - .8) / .2)); m.position.copy(p); m.rotation.set(u < .8 ? 0 : Math.PI / 2 * smooth((u - .8) / .2), a.f.yaw + Math.PI / 2, -t * 16 * (u < 1 ? 1 : 0)); }
      else if (t < 4.3) { a.f.bones.sthumb.getWorldPosition(m.position); m.position.y += .3; m.rotation.set(0, a.f.yaw + Math.sin(t * 5) * .7, 0); if ((a.gT = (a.gT || 0) - dt) < 0) { a.gT = .12; a.fx.puff({ at: m.position, n: 1, color: HOT, size: .14, up: 1, spread: .7, life: .6 }); } }
      else { const u = clamp((t - 4.3) / .3), p = a.pt(lerp(1.4, -2.2, u), lerp(1, 0, u), lerp(4, 3.6, u) + 3 * u * (1 - u) * 4); m.position.copy(p); m.rotation.x += dt * 20; if (u >= 1) { a.remove(m); a.toy = null; } }
    }, end(a) { if (a.toy) a.remove(a.toy); a.toy = null; rested(a); } },
  // the chest bites, and its mouth is behind him. Run to his face
  snap: { clip: 'snap', dur: 5, cd: 8, at: [[.04, a => { a.sfx('pc_creak'); hint(a, 'snap', 'THE CHEST BITES!', 'Run to his face'); }], ...[1.15, 2.1, 3.05].flatMap(s => [[s - .8, a => mark(a, { circle: 3, ahead: -5.4 }, .8, { lock: .24 })], [s - .53, a => { const t = a.f.target; a.dash(clamp((t ? Math.hypot(t.pos.x - a.f.pos.x, t.pos.z - a.f.pos.z) : 8) - 5, .3, 3), .3, a.f.yaw + Math.PI); }], [s, a => { const at = a.pt(-5.4); at.y = a.ground(at.x, at.z); a.sfx('pc_snap'); a.shake(.45, .25); thump(a, at, 3, 18, { up: 4 }); }]]), [3.4, a => a.sfx('pc_oh')], ...[3.5, 3.85, 4.15].map(s => [s, a => a.sfx('pc_tug')]), [4.45, a => a.sfx('pc_pop', { pitch: .8 })], ...tired(.7, 4.5, 1.35)],
    tick(a, t, dt) { const h = a.f.data.house; if (t < .9 || t > 1.3 && t < 1.85 || t > 2.25 && t < 2.8) turn(a, dt, Math.PI, t < .9 ? 7 : 4); follow(a, dt, [], 0); if (!h?.lid) return; const k = [1.15, 2.1, 3.05].reduce((n, s) => Math.max(n, t < s - .06 ? smooth((t - s + .8) / .45) : t < s ? (s - t) / .06 : 0), 0); h.gape = t < 3.05 ? .06 + 1.45 * k : t < 4.35 ? .04 + .05 * Math.abs(Math.sin(t * 20)) : lerp(h.gape, .9, 1 - Math.exp(-14 * dt)); }, end: rested },
  // golden light, also from behind. It turns: go round to his front
  shine: { clip: 'shine', dur: 4.8, cd: 13, at: [[.03, a => { mark(a, { arc: 96, r: 14 }, 1.1, { lock: .3, yaw: undefined, ahead: 0 }); a.sfx('pc_creak', { pitch: .8 }); }], [.88, a => a.sfx('pc_clack')], [1.12, a => { a.sfx('pc_shine'); a.on = true; a.sun = a.add(new THREE.Mesh(sun(), a.run.mat)); a.sun.frustumCulled = false; a.y0 = a.f.yaw; }], [2.95, a => { a.on = false; if (a.sun) a.remove(a.sun); a.sun = null; }], [3.4, a => a.sfx('pc_pant')], ...tired(3.0, 4.7, 1.45)],
    tick(a, t, dt) {
      const b = a.f, h = b.data.house; if (t < .8) turn(a, dt, Math.PI, 7); for (const m of a.marks || []) if (t < m.till) m.h.move(spot(a, b.pos.x, b.pos.z), b.yaw + Math.PI); if (h?.lid) h.gape = lerp(h.gape, t < .8 ? .25 : t < 2.95 ? 1.75 : .1, 1 - Math.exp(-12 * dt)); if (!a.on) return; if (a.host) b.yaw = a.y0 + a.data.s * 66 * RAD * smooth((t - 1.15) / 1.75);
      const p = a.pt(-2.6); a.sun.position.copy(p); a.sun.rotation.y = b.yaw + Math.PI; a.sun.scale.set(1, 1 + .06 * Math.sin(t * 40), clamp((t - 1.12) / .14) * clamp((2.95 - t) / .15 + .02)); if ((a.lT = (a.lT || 0) - dt) < 0) { a.lT = .3; a.fx.light({ at: a.pt(-4, 0, 3), color: GOLD, r: 14, power: 1.8, life: .4 }); for (let i = 0; i < 5; i++) a.fx.puff({ at: a.pt(-4 - 9 * Math.random(), (Math.random() - .5) * 9, 1), n: 1, color: HOT, size: .16, up: 2, spread: .6, life: .7 }); }
      if ((a.hT = (a.hT || 0) - dt) < 0) { a.hT = .42; a.hurt({ arc: 92, r: 14, r0: 2 }, 8, { yaw: b.yaw + Math.PI, kb: 1.5, slow: 1.2 }); }
    }, end(a) { if (a.sun) a.remove(a.sun); a.sun = null; rested(a); } },

  // ---------- without a house, for good ----------
  flurry: { clip: 'flurry', dur: 3.9, cd: 4, at: [[.02, a => { a.sfx('pc_steam'); mark(a, { arc: 62, r: 5.6 }, .68, { lock: -1.3, hold: 1.45 }); }], ...[0, 1, 2, 3, 4, 5].map(i => [.72 + .26 * i, a => { jab(a, i % 2); a.dash(.9, .16); a.hurt({ arc: 62, r: 5.6 }, 9, { kb: 3 }); }]), [2.5, a => a.sfx('pc_pant')], [3.1, a => a.sfx('pc_pant')], ...tired(2.3, 3.7, 1.5)], tick: (a, t, dt) => follow(a, dt, [[0, .55], [.8, 2.0]], t < .6 ? 6 : 1.5), end: rested },
  clap: { clip: 'clap', dur: 3.7, cd: 7, at: [[.02, a => { mark(a, { circle: 3.4, ahead: 2.6 }, .86, { lock: .2 }); a.sfx('pc_ha', { pitch: 1.1 }); }], [1.0, a => mark(a, { circle: 3.4, ahead: 2.6 }, .70, { lock: .2 })], ...[.88, 1.70].map(s => [s, a => { const at = a.pt(2.6); at.y = a.ground(at.x, at.z); a.sfx('pc_clap'); a.shake(.6, .3); a.hurt({ circle: 3.4 }, 16, { at, kb: 8, up: 4 }); a.fx.boom({ at: a.pt(3.6, 0, 1.6), r: 1.8, kind: 'light', color: CREAM, color2: RED, life: .3 }); surge(a, at, { r: 2, max: 16, v: 12, h: 1.05, dmg: 13, cols: ['#f7d9a8', '#fff8e6', '#ffb06a'] }); }]), [2.2, a => a.sfx('pc_oh')], ...tired(1.95, 3.5, 1.5)], tick: (a, t, dt) => follow(a, dt, [[0, .6], [1.05, 1.45]], 5), end: rested },

  // ---------- between two houses ----------
  shock: { clip: 'shock', dur: 1.8, cd: 0, at: [[.42, a => a.sfx('pc_hm', { pitch: 1.5 })], [.86, a => { a.sfx('pc_oh', { vol: 1.2 }); hint(a, 'nude', 'HIS HOUSE IS GONE!', 'Hit him while he is naked'); }], [1.0, a => { if (a.host && a.f.data.idx < ORDER.length) a.send('fall', { ...place(a.f, hostOf(a)), y: r2(hostOf(a).rand() * TAU) }); }], [1.16, a => dust(a, a.pt(), 2.5)], [1.4, a => a.sfx('pc_squeal')]] },
  panic: { clip: 'panic', dur: 2, cd: 6, at: [[.02, a => { a.warn({ circle: 5 }, .76); a.sfx('pc_squeal', { pitch: 1.15 }); a.once = new Set(); }], [.76, a => { a.sfx('pc_stab', { pitch: .6 }); a.on = true; }], [1.16, a => { a.on = false; }], [1.35, a => a.sfx('pc_dizzy', { vol: .6 })]], tick(a, t) { if (a.on) { a.hurt({ circle: 5 }, 12, { kb: 9, up: 3, once: a.once }); const y = -t * 15; a.fx.puff({ at: a.pt(Math.cos(y) * 4, Math.sin(y) * 4, 1), n: 1, color: CREAM, size: .4, spread: .3, life: .35 }); } } },
  don: { clip: 'don', dur: 1.7, cd: 0, at: [[.05, a => { a.sfx('pc_squeal', { pitch: .9, vol: .6 }); }], [.60, a => { const b = a.f, e = b.data.lie; if (!e || e.state !== 'lie') return; e.block?.free(); e.block = null; const x = e.at.x - b.pos.x, z = e.at.z - b.pos.z, l = Math.hypot(x, z); a.jump(Math.max(0, l - HOUSE[e.n].back), 1.7, .48, Math.atan2(x, z)); a.sfx('pc_hop'); }], [1.10, a => enter(a)], ...[1.24, 1.38].map(s => [s, a => { if (a.f.data.house) a.sfx('pc_creak', { pitch: 1.2 + s * .2, vol: .7 }); }]), [1.48, a => { if (!a.f.data.house) return; a.sfx('pc_pop'); a.sfx('pc_ha'); a.fx.ring({ at: a.pt(), r: 5, color: GOLD, life: .5, kind: 'glow' }); }]],
    tick(a, t, dt) { const b = a.f, e = b.data.lie; if (!e || t > 1.1) return; const y = Math.atan2(b.pos.x - e.at.x, b.pos.z - e.at.z); if (a.host && t < .58) b.yaw += angle(y - b.yaw) * (1 - Math.exp(-9 * dt)); if (t > .25) e.yaw += angle(b.yaw - e.yaw) * (1 - Math.exp(-10 * dt)); } },
  // he sat down, but his house was gone
  plump: { clip: 'plump', dur: 2.7, cd: 0, at: [[.0, a => a.sfx('pc_oh', { pitch: 1.2 })], [.22, a => { a.sfx('pc_plump'); a.shake(.5, .3); dust(a, a.pt(-1.2), 3, 12); }], [.8, a => a.sfx('pc_dizzy')], [2.1, a => a.sfx('pc_squeal')], ...tired(0, 2.1, 1.25)], end: rested },
  // strike!
  bowled: { clip: 'bowled', dur: 3.5, cd: 0, at: [[.0, a => a.sfx('pc_oh', { pitch: 1.3 })], [.40, a => { a.sfx('pc_plump', { pitch: .8 }); a.shake(.6, .35); dust(a, a.pt(), 3.4, 14); }], [.9, a => a.sfx('pc_dizzy')], [1.9, a => a.sfx('pc_dizzy', { pitch: 1.1 })], [3.16, a => { a.sfx('pc_thud', { vol: .5, pitch: 1.6 }); dust(a, a.pt(), 2.4); }], ...tired(0, 2.9, 1.3)], end: rested },
  // no house falls down any more. Now he is offended
  rage: { clip: 'rage', dur: 3.1, cd: 99, at: [[.35, a => a.sfx('pc_hm', { pitch: 1.3 })], [1.1, a => a.sfx('pc_hm', { pitch: .8 })], [1.65, a => { a.sfx('pc_steam'); a.shake(.15, .5); a.warn({ circle: 6 }, .74); }], [2.14, a => { a.sfx('pc_roar'); hint(a, 'bare', 'NO HOUSE LEFT', 'Now he is really angry'); }], [2.36, a => { mode(a.f, 'bare'); a.shake(.9, .5); a.sfx('pc_slam'); a.hurt({ circle: 6 }, 12, { kb: 10, up: 5 }); a.fx.ring({ at: a.pt(), r: 10, color: RED, life: .6, kind: 'dust' }); a.fx.crack({ at: a.pt(), len: 5, life: 1.6 }); surge(a, a.pt(), { r: 3, max: 16, v: 12, h: 1.05, dmg: 13, cols: ['#f7d9a8', '#fff8e6', '#ffb06a'] }); }]],
    tick(a, t, dt) { if (t > 1.65 && t < 2.8 && (a.pT = (a.pT || 0) - dt) < 0) { a.pT = .06; for (const s of [1, -1]) a.fx.puff({ at: a.pt(1.2, .7 * s, 3.6), n: 1, color: '#ffffff', size: .4, spread: .2, dir: a.pt(0, 2 * s, 1).sub(a.pt()).normalize().clone(), speed: 4, life: .5 }); } } },
};
/** the eight lanes of the coins, k = 1: between them */
const lanes = (a, k) => Array.from({ length: 8 }, (_, i) => a.data.y + (i + k / 2) * 45 * RAD), wheel = (a, k, s) => { for (const y of lanes(a, k)) a.warn({ line: 14, w: 1.5, ahead: 2 }, s, { yaw: y }); };
function mint(a, k) {
  const b = a.f, y0 = a.ground(b.pos.x, b.pos.z); a.sfx('pc_jackpot'); a.shake(.4, .25); a.fx.shards({ at: a.pt(-2.4, 0, 3.6), n: 22, colors: [GOLD, HOT, '#c9812a'], speed: 5, up: 11, size: .2, life: 1.2, grav: 16 });
  for (const y of lanes(a, k)) { const o = new THREE.Group(), m = thing(a, 'coin'); o.rotation.order = 'YXZ'; o.rotation.y = y; m.rotation.y = Math.PI / 2; m.scale.setScalar(1.75); o.add(m); a.shoot({ from: new V3(b.pos.x + Math.sin(y) * 2.2, y0 + .8, b.pos.z + Math.cos(y) * 2.2), yaw: y, speed: 17, r: .62, dmg: 14, kb: 5, life: .8, pierce: true, model: o, spin: 17, onEnd: p => { a.fx.shards({ at: p, n: 5, colors: [GOLD, HOT], speed: 4, up: 4, size: .16, life: .7 }); } }); }
}
let SUN = null;
/** rays of gold that lie on the ground like a fan, open to +z: nobody disappears behind them */
function sun() { if (!SUN) { const t = [], n = 9; for (let i = 0; i < n; i++) { const y = (i / (n - 1) - .5) * 84 * RAD, r = i % 2 ? 11.4 : 13.6, w = i % 2 ? .045 : .075, p = (q, l, h) => [Math.sin(y + q) * l, h, Math.cos(y + q) * l], k = i % 2 ? '#ffe27a' : GOLD, a0 = p(-w * .4, 1.6, .10), a1 = p(w * .4, 1.6, .10), b0 = p(-w, r * .84, .08), b1 = p(w, r * .84, .08), c = p(0, r, .07), u = p(0, r * .5, .22); t.push([a0, b0, u, k, .4], [a1, u, b1, k, .4], [b0, c, u, k, .4], [b1, u, c, k, .4]); } SUN = build(t); } return SUN; }
/** he is in: the house hangs on his back now */
function enter(a) {
  const b = a.f, d = b.data, e = d.lie; if (!e || e.state !== 'lie') return; d.lie = null; free(b, e); e.h.g.updateMatrixWorld(true); const p = e.h.g.getWorldPosition(new V3()); e.h.g.removeFromParent(); a.remove(e.piv); b.mend(e.n); wear(b, e.h); mode(b, 'home'); b.obj.updateMatrixWorld(true); d.off = b.bones.shell.worldToLocal(p).clampLength(0, 2.5); d.fit = 1; a.sfx('pc_thud', { vol: .7, pitch: 1.2 }); a.shake(.35, .25); dust(a, a.pt(-1.5), 3, 12);
}
/** three circles: on the bean and left and right of it, one more for every other bean (host) */
function circles(b, H) { const t = b.target, o = []; if (!t) return o; const x = t.pos.x + (t.vel?.x || 0) * .4, z = t.pos.z + (t.vel?.z || 0) * .4, y = Math.atan2(x - b.pos.x, z - b.pos.z) + (H.rand() - .5) * 1.2; for (const k of [0, 1, -1]) o.push([r2(x + Math.cos(y) * 4.1 * k + Math.sin(y) * (k ? 1.4 * (H.rand() - .5) : 0)), r2(z - Math.sin(y) * 4.1 * k)]); for (const q of H.beans()) if (q !== t && o.length < 6) o.push([r2(q.pos.x), r2(q.pos.z)]); return o; }

// ---------- what he thinks (host) ----------
function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && q[0] !== d.last && H.ready(b, q[0])); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = (d.mode === 'bare' ? .15 : lerp(.3, .75, b.hp / b.max)) + H.rand() * .35; return H.attack(b, q[0], typeof q[2] === 'function' ? q[2]() : q[2]); } return false;
}
/** naked: to the new house, tiptoe, with small detours */
function run(b, dt, H) {
  const d = b.data, e = d.lie, t = b.target; d.nudeT = (d.nudeT || 0) + dt; if (!e || e.state === 'fall') { if (t) H.face(b, t, 4, dt); return; }
  const x = e.at.x - b.pos.x, z = e.at.z - b.pos.z, l = Math.hypot(x, z) || 1; if (e.state === 'lie' && (l < 4.7 || d.nudeT > 15)) { H.attack(b, 'don'); return; }
  if (t && H.dist(b) < 3.6 && d.nudeT > 3 && H.ready(b, 'panic') && Math.abs(H.angle(b)) < 1.2) { H.attack(b, 'panic'); return; }
  const w = Math.sin(b.run.clock * 3.1) * .55 * clamp((l - 4) / 3); H.move(b, x + z * w, z - x * w, e.rolls >= 3 ? 1.35 : 1); H.face(b, { x: b.pos.x + b.wx, z: b.pos.z + b.wz }, 9, dt);
}

export default {
  id: 'pinchalot', name: 'SIR PINCHALOT', title: 'Knight of Three Houses', files: [FILE], hp: 3700, r: 2, h: 4.4, speed: 2.7, accel: 4, colors: [RED, TEAL], music: 'court_boss1', camera: .4, sfx: { hurt: 'hit_stone' }, phases: [.66, .33], moves: MOVES,
  parts: [['ship', 'Galleon', 620], ['tower', 'Tower', 600], ['chest', 'Treasure Chest', 480]].map(([id, name, hp]) => ({ id, name, hp, share: .5, bone: 'shell', at: [0, .7, -1.45], r: 2.2, on: b => b.data.house?.n === id })),
  on: {
    fall: falls, roll: rolls,
    aim(b, q, a) { const m = b.move?.c, d = b.data; d.at = q.p.map(p => spot(a, p[0], p[1])); d.at.forEach((at, i) => m?.warn({ circle: 2.3 }, 1.0 + .15 * (i % 3), { at })); },
    strike(b, q, a) { const e = b.data.lie; if (!e || e.state !== 'roll') return; e.from.set(q.x, 0, q.z); e.to = spot(a, ...q.t); e.t = 0; e.over = 2.2; e.dur = .4 + .075 * e.from.distanceTo(e.to); e.y0 = e.yaw; e.dir = Math.atan2(e.to.x - q.x, e.to.z - q.z); e.ax.set(Math.cos(e.dir), 0, -Math.sin(e.dir)); a.sfx('pc_strike', { at: b.pos }); a.shake(.9, .5); a.fx.hit({ at: a.pt(0, 0, 2), size: 3, kind: 'light' }); a.fx.shards({ at: a.pt(0, 0, 2), n: 16, colors: [RED, CREAM, GOLD], speed: 9, up: 7, size: .2 }); a.fx.num({ at: a.pt(0, 0, 5.2), text: 'STRIKE!', kind: 'info' }); if (a.host) b.data.then = ['bowled']; },
  },
  think(b, dt, H) {
    const d = b.data, t = H.target(b); if (!t) return; if (d.next) { const n = d.next; d.next = null; H.attack(b, n[0], n[1]); return; }
    if (d.mode === 'nude') { if (d.idx >= ORDER.length) H.attack(b, 'rage'); else run(b, dt, H); return; }
    const g = H.dist(b), w = Math.abs(H.angle(b)), n = d.house?.n, side = () => ({ s: H.rand() < .5 ? 1 : -1 }), way = () => ({ y: r2(Math.atan2(t.pos.x - b.pos.x, t.pos.z - b.pos.z) + (H.rand() < .5 ? 0 : 30 * RAD)) });
    if ((d.wait = (d.wait ?? .8) - dt) > 0) { H.chase(b, { stop: 3.6, turn: 3.5 }); return; } const front = w < 1.1;
    if (!choose(b, H, n ? [['jabs', g < 6.4 && front ? 2.6 : 0], ['lance', n !== 'tower' && front && g > 4.5 ? (n === 'ship' ? 2.6 : 1.4) : 0, { n: 1 }], ['broadside', n === 'ship' ? 2.8 : 0, side], ['arrows', n === 'tower' ? 2 : 0, way], ['bridge', n === 'tower' && front && g < 10 ? 2.4 : 0], ['spin', n === 'tower' ? 1.8 : 0], ['coins', n === 'chest' ? 2 : 0, way], ['snap', n === 'chest' ? 2.2 : 0], ['shine', n === 'chest' ? 1.7 : 0, side]]
      : [['flurry', g < 7 && front ? 3 : 0], ['clap', g < 10 ? 2 : .8], ['lance', front ? (g > 5 ? 3 : 1) : 0, { n: 3 }]])) H.chase(b, { stop: 3.6, turn: 3.5 });
  },
  /** nobody misses a house: at the end of a phase the old one bursts by itself */
  onPhase(b, n, a) { const h = b.data.house; if (a.host && h && ORDER.indexOf(h.n) < n) { a.run.tell({ t: 'bp', p: h.n }); b.break(h.n); } },
  onPartBreak(b, id, a) { if (b.data.house?.n === id) burst(b, a); },
  tick(b, dt, a) {
    const d = b.data, T = b.run.clock; if (!d.told) { Object.assign(d, { told: {}, surges: [], home: b.pos.clone(), tilt: 0, soft: 1 }); dress(b, a, 'ship'); }
    houseTick(b, dt, a); wornTick(b, dt, a); surges(b, dt, a); arrowTick(b, dt); seeThrough(b, !!b.film);
    if (a.host && d.then && !b.dead && !(b.stunT > 0)) { const n = d.then; d.then = null; hostOf(a).attack(b, n[0], n[1]); }
    d.lean = b.move?.def === MOVES.broadside ? d.tilt : damp(d.lean || 0, 0, 9, dt); b.obj.rotation.z = d.lean; if (d.lean) b.obj.position.y += Math.abs(Math.sin(d.lean)) * .35;
    const red = d.mode === 'home' ? 0 : d.mode === 'nude' ? 1 + .12 * Math.sin(T * 7) : .8; b.bones.blushL && ['blushL', 'blushR'].forEach(n => b.bones[n].scale.setScalar(Math.max(.001, red)));
    if (b.st === 'spawn' || b.dead) return; const v = Math.hypot(b.vx, b.vz);
    if (!b.move && v > .8 && (d.stepT = (d.stepT || 0) - dt * clamp(v / b.def.speed, .5, 1.6)) < 0) { d.stepT = d.mode === 'home' ? .42 : d.mode === 'nude' ? .17 : .25; a.sfx(d.mode === 'home' ? 'pc_step' : 'pc_tap', { vol: .9, pitch: .92 + Math.random() * .16 }); if (d.mode === 'home') a.fx.puff({ at: a.pt(1.6, (d.leg = -(d.leg || 1)) * 2.6), n: 2, color: '#f7ead0', size: .3, spread: .4, life: .5 }); }
    if (d.mode === 'nude' && (d.sweat = (d.sweat || 0) - dt) < 0) { d.sweat = .16; const s = Math.random() < .5 ? 1 : -1; a.fx.puff({ at: a.pt(1.3, .9 * s, 3.8), n: 1, color: SEA, size: .17, spread: .1, dir: a.pt(0, s, 1).sub(a.pt()).normalize().clone(), speed: 3.4, life: .55 }); if (!b.move && Math.random() < .10) a.sfx('pc_squeal', { vol: .5, pitch: .95 + Math.random() * .25 }); }
    if (d.mode === 'bare' && (d.sweat = (d.sweat || 0) - dt) < 0) { d.sweat = .5; const s = Math.random() < .5 ? 1 : -1; a.fx.puff({ at: a.pt(1.2, .7 * s, 3.9), n: 2, color: '#ffffff', size: .28, spread: .1, up: 1.8, life: .6 }); }
  },
  gone(b, a) { seeThrough(b, false); drop(b, a); },

  intro: { clip: 'intro', dur: 5.4, cam: [[0, { at: [5.2, 2.6, 8.4], look: [0, 1.9, -2], fov: 40 }], [1.05, { at: [3.6, 1.9, 7.4], look: [0, 1.8, -1.2], fov: 38 }], [1.1, { at: [.9, 1.9, 6.4], look: [0, 1.75, 0], fov: 36 }, 'cut'], [2.3, { at: [.5, 1.9, 5.9], look: [.1, 1.8, 0], fov: 36 }], [3.05, { at: [.2, 2.0, 5.7], look: [0, 1.9, 0], fov: 38 }], [3.2, { at: [-1.6, .8, 9.6], look: [0, 2.4, 0], fov: 46 }, 'cut'], [4.3, { at: [-2.6, 1.0, 10.4], look: [0, 3.4, 0], fov: 50 }], [5.4, { at: [0, 5.6, 16], look: [0, 2.6, 0], fov: 50 }]],
    at: [[.62, a => { a.sfx('pc_creak'); a.shake(.15, .3); dust(a, a.pt(1), 3, 8); }], [1.16, a => a.sfx('pc_pop', { vol: .7, pitch: 1.2 })], [1.58, a => a.sfx('pc_blink')], [2.12, a => a.sfx('pc_blink', { pitch: 1.1 })], [2.40, a => a.sfx('pc_pop', { vol: .6 })], [2.84, a => a.sfx('pc_clonk')], [3.12, a => { a.sfx('pc_pop', { pitch: .8 }); a.sfx('pc_creak', { pitch: .8 }); }], [3.6, a => { a.sfx('pc_fanfare'); a.shake(.5, .5); a.fx.ring({ at: a.pt(), r: 7, color: '#f7ead0', life: .6, kind: 'dust' }); a.fx.puff({ at: a.pt(), n: 16, color: '#f7ead0', size: .42, spread: 4, up: .6, life: .8 }); }], [3.8, a => a.sfx('pc_ha', { vol: 1.2 })], [4.12, a => a.sfx('pc_clack', { vol: 1.2 })], [4.4, a => a.sfx('pc_hm', { pitch: 1.4 })], [4.84, a => a.sfx('pc_clack', { pitch: 1.3 })]] },
  // beaten and naked. Then something falls down that fits
  outro: { clip: 'die', dur: 5.6, cam: [[0, { at: [3.4, 2.2, 9.4], look: [0, 1.9, 0], fov: 42 }], [1.1, { at: [3.0, 1.6, 7.6], look: [.6, 1.3, 0], fov: 42 }], [2.3, { at: [3.2, 1.8, 7.8], look: [.8, 1.7, 0], fov: 42 }], [3.1, { at: [1.8, 1.7, 8.2], look: [0, 1.9, 0], fov: 42 }], [4.5, { at: [1.0, 1.7, 7.8], look: [0, 2.4, 0], fov: 42 }], [5.6, { at: [.6, 2.4, 8.4], look: [0, 1.8, -3], fov: 42 }]],
    at: [[0, a => { const b = a.f; b.data.then = null; if (b.data.house) burst(b, a); drop(b, a); b.obj.rotation.z = 0; }], [.1, a => a.sfx('pc_oh')], [.55, a => { a.sfx('pc_plump'); a.shake(.6, .35); dust(a, a.pt(), 3.4, 14); }], [.95, a => a.sfx('pc_fall', { pitch: 1.5, vol: .7 })],
      [1.45, a => { a.sfx('pc_clink'); a.shake(.25, .2); dust(a, a.pt(-.6, 3), 1.8); }], [2.0, a => a.sfx('pc_hm', { pitch: 1.3 })], [2.6, a => a.sfx('pc_hop')], [3.0, a => { a.sfx('pc_pop', { vol: 1.2 }); a.sfx('pc_clink', { pitch: 1.2, vol: .7 }); a.fx.ring({ at: a.pt(), r: 4, color: GOLD, life: .5, kind: 'glow' }); }], [3.62, a => a.sfx('pc_clink', { pitch: 1.5 })], [3.95, a => { a.sfx('pc_ha', { pitch: 1.15, vol: 1.2 }); a.sfx('pc_fanfare', { vol: .7, pitch: 1.2 }); }], [4.6, a => a.sfx('pc_squeal', { pitch: .8, vol: .6 })], ...[4.65, 4.9, 5.15, 5.4].map(s => [s, a => a.sfx('pc_tap')])],
    tick(a, t, dt) {
      inStep(a, t); const b = a.f, d = b.data; if (t < .02) return; if (!a.pot) { a.pot = a.add(thing(a, 'teapot')); a.cap = a.add(thing(a, 'potlid')); a.home = a.pt(-.6, 3); } const p = a.pot, c = a.cap, y = a.ground(a.home.x, a.home.z);
      if (t < 2.7) { const u = clamp((t - .95) / .5), v = Math.max(0, t - 1.45); p.visible = c.visible = t > .9; p.position.copy(a.home).setY(y + 16 * (1 - u * u)); p.rotation.set(0, b.yaw, .22 * Math.exp(-v * 5) * Math.sin(v * 22) * (u >= 1 ? 1 : 0)); c.position.copy(p.position); c.position.y += 2.16 + (u >= 1 ? .35 * Math.abs(Math.sin(v * 14)) * Math.exp(-v * 5) : 0); c.quaternion.copy(p.quaternion); return; }
      const S = b.bones.shell, k = smooth((t - 2.7) / .3); S.localToWorld(A.set(0, -.52, -1.72)); Qa.setFromEuler(E.set(66 * RAD, 0, 0)).premultiply(S.getWorldQuaternion(Qb)); if (!a.p0) { a.p0 = p.position.clone(); a.q0 = p.quaternion.clone(); a.c0 = c.position.clone(); } p.position.lerpVectors(a.p0, A, k); p.quaternion.slerpQuaternions(a.q0, Qa, k);
      const H = b.bones.helm, w = clamp((t - 2.8) / .8); H.localToWorld(B.set(0, .98, .05)); c.position.lerpVectors(a.c0, B, smooth(w)); c.position.y += 4.5 * 4 * w * (1 - w) * .5; c.quaternion.slerp(H.getWorldQuaternion(Qb), smooth((w - .5) * 2)); c.rotation.x += (1 - w) * .0; c.scale.setScalar(lerp(1, .82, w)); if (t > 3.6) { b.bones.plume.scale.setScalar(.35); b.bones.plume.updateMatrixWorld(true); }
      if (t > 3.1 && (a.sT = (a.sT || 0) - dt) < 0) { a.sT = .09; a.fx.puff({ at: p.localToWorld(C.set(-2.5, 2.3, 0)), n: 1, color: '#ffffff', size: .3, up: 1.6, spread: .1, life: .9 }); }
      if (t > 4.62) { b.free = true; const v = 4.2 * dt; b.pos.x -= Math.sin(b.yaw) * v; b.pos.z -= Math.cos(b.yaw) * v; b.pos.y = a.ground(b.pos.x, b.pos.z) - .5 * Math.max(0, t - 5.2); if ((a.dT = (a.dT || 0) - dt) < 0) { a.dT = .08; dust(a, a.pt(), 2, 3); } }
    } },

  sounds: {
    // his voice: through the nose, very pleased with himself
    pc_ha: [.9, S => { S.voice({ t: 0, dur: .16, path: [[0, 170], [.4, 235], [1, 190]], form: [[620, 6, 1], [1180, 8, .7], [2500, 9, .3]], rough: .2, rate: 28, breath: .1, vol: .8, a: .008 }); S.voice({ t: .21, dur: .46, path: [[0, 215], [.25, 330], [.8, 296], [1, 210]], form: [[700, 6, 1], [1240, 8, .75], [2600, 9, .3]], rough: .22, rate: 27, breath: .1, vol: 1, a: .012, hold: .6 }); }],
    pc_hm: [.55, S => S.voice({ dur: .24, path: [[0, 210], [.4, 180], [1, 232]], form: [[340, 6, 1], [1050, 9, .45]], rough: .2, rate: 24, breath: .25, vol: 1, a: .02, hold: .4 })],
    pc_oh: [.85, S => { S.voice({ dur: .5, path: [[0, 260], [.18, 560], [.5, 470], [1, 300]], form: [[480, 5, 1], [860, 7, .8], [2400, 9, .2]], rough: .12, breath: .2, vol: 1, a: .012, hold: .5 }); }],
    pc_squeal: [.5, S => { for (const [t, f] of [[0, 1], [.13, 1.12], [.26, .96]]) S.voice({ t, dur: .11, path: [[0, 520 * f], [.5, 760 * f], [1, 600 * f]], form: [[900, 5, 1], [2100, 7, .6]], rough: .1, vol: .8, a: .008 }); }],
    pc_roar: [1, S => { S.voice({ dur: .9, path: [[0, 130], [.15, 330], [.6, 290], [1, 120]], form: [[640, 4, 1], [1250, 6, .8], [2700, 8, .35]], rough: .6, rate: 34, breath: .2, vol: 1, a: .02, hold: .6 }); rumble(S, 0, .8, 200, .4); }, { heavy: true }],
    pc_pant: [.4, S => { for (const t of [0, .28]) { S.noise({ t, dur: .14, f: 900, to: 1700, q: 1.5, vol: .8, a: .05 }); S.noise({ t: t + .14, dur: .13, f: 1300, to: 600, q: 1.5, vol: .6, a: .04 }); } }],
    pc_love: [.5, S => { S.voice({ dur: .6, path: [[0, 220], [.4, 340], [1, 260]], form: [[520, 6, 1], [1000, 8, .5]], rough: .05, breath: .3, vol: .9, a: .06, hold: .5 }); }],
    pc_steam: [.6, S => { S.noise({ dur: .6, f: 3200, to: 5200, q: 1.2, vol: 1, a: .06, hold: .35 }); S.tone({ dur: .5, f: 900, to: 1700, vib: .04, rate: 24, vol: .25, a: .1 }); }],
    // armour, wood and stone
    pc_clack: [.6, S => { S.ping(0, 1900, .8, .12); S.ping(.012, 2700, .5, .09); S.knock(0, 520, .8); S.click(0, .6, 3200); }],
    pc_clonk: [.6, S => { S.ping(0, 1350, .9, .22); S.ping(.01, 2130, .5, .16); S.knock(0, 330, .7); S.ping(.16, 1500, .3, .12); }],
    pc_blink: [.4, S => { S.tone({ dur: .05, f: 760, to: 1150, vol: .8, a: .003 }); S.tone({ t: .08, dur: .05, f: 900, to: 1300, vol: .6, a: .003 }); }],
    pc_step: [.35, S => { S.thump({ f: 130, to: 62, dur: .12, vol: .9 }); S.knock(.02, 230, .5); S.ping(.03, 2300, .18, .05); S.noise({ t: .02, dur: .09, f: 500, to: 260, q: 1.5, vol: .3 }); }],
    pc_tap: [.3, S => { S.click(0, .8, 1900); S.knock(0, 640, .5); S.click(.05, .5, 2300); }],
    pc_paw: [.5, S => { S.noise({ dur: .2, f: 700, to: 320, q: .9, vol: 1, a: .03 }); S.thump({ f: 120, to: 60, dur: .1, vol: .5 }); }],
    pc_creak: [.6, S => { S.voice({ dur: .5, path: [[0, 58], [.5, 84], [1, 66]], form: [[420, 9, 1], [980, 11, .7], [1900, 12, .3]], rough: .75, rate: 13, vol: 1, a: .05, hold: .5 }); S.knock(.42, 300, .4); }],
    pc_charge: [.8, S => { for (let k = 0; k < 9; k++) { S.thump({ t: k * .062, f: 150, to: 70, dur: .07, vol: .8 }); S.click(k * .062, .3, 1500); } S.whoosh(.02, .6, 300, 1500, 600, .8); }],
    pc_stab: [.7, S => { S.whoosh(0, .16, 700, 3000, 1600, .9); S.ping(.03, 2600, .35, .1); }],
    pc_slam: [1, S => { boom(S, 0, 130, .5); S.noise({ dur: .12, f: 1200, to: 300, q: .6, vol: .9 }); S.ping(.01, 900, .3, .16); S.grains({ t: .06, dur: .4, n: 10, lo: 300, hi: 1200, kind: 'stone', vol: .4 }); }, { heavy: true }],
    pc_tug: [.4, S => { S.noise({ dur: .14, f: 420, to: 760, q: 2, vol: .8, a: .03 }); S.voice({ dur: .15, path: [[0, 180], [1, 250]], form: [[420, 6, 1], [1200, 8, .4]], rough: .4, vol: .6, a: .02 }); }],
    pc_pop: [.8, S => { S.tone({ dur: .09, f: 240, to: 820, bend: .5, vol: 1, a: .003 }); S.noise({ dur: .03, f: 1600, q: 1, vol: .5 }); S.thump({ f: 200, to: 90, dur: .08, vol: .5 }); }],
    pc_hop: [.6, S => { S.tone({ dur: .24, f: 180, to: 620, bend: .7, vib: .06, rate: 18, vol: .9, a: .006 }); }],
    pc_plump: [.9, S => { S.thump({ f: 150, to: 52, dur: .24, vol: 1, drive: 1.6 }); S.tone({ t: .02, dur: .16, f: 330, to: 120, vib: .2, rate: 20, vol: .5 }); S.noise({ dur: .08, f: 700, to: 300, q: .8, vol: .7 }); }, { heavy: true }],
    pc_dizzy: [.4, S => { for (let k = 0; k < 6; k++) S.tone({ t: k * .11, dur: .07, f: 1500 + 500 * (k % 3), to: 1900 + 450 * (k % 3), vol: .5, a: .01 }); }, { tonal: true }],
    // houses that fall, roll and burst
    pc_crash: [1, S => { boom(S, 0, 150, .6); S.noise({ dur: .3, f: 1500, to: 320, q: .5, vol: .9 }); S.grains({ t: 0, dur: .7, n: 22, lo: 260, hi: 1600, kind: 'wood', vol: .7 }); S.grains({ t: .1, dur: .6, n: 10, lo: 500, hi: 2200, kind: 'stone', vol: .4 }); }, { heavy: true }],
    pc_fall: [.6, S => { S.tone({ dur: 1.15, f: 1500, to: 320, bend: 1.3, vib: .02, rate: 9, vol: .8, a: .08, hold: .8 }); }],
    pc_thud: [1, S => { boom(S, 0, 120, .6); S.knock(.01, 190, .9); S.knock(.07, 240, .5); S.grains({ t: .05, dur: .4, n: 9, lo: 220, hi: 1000, kind: 'wood', vol: .5 }); }, { heavy: true }],
    pc_roll: [.9, S => { rumble(S, 0, 1, 190, .8); for (let k = 0; k < 7; k++) { const t = .02 + k * .1 + k * k * .008; S.thump({ t, f: 170 - k * 8, to: 70, dur: .11, vol: .95 - k * .1 }); S.knock(t, 260 + 40 * (k % 3), .6 - k * .06); } }],
    pc_strike: [1, S => { boom(S, 0, 160, .5); for (let k = 0; k < 9; k++) S.knock(.01 + k * .028 + S.rand(0, .012), S.rand(420, 900), .9 - k * .07); S.bell(.06, 1318, .4, .6); S.bell(.16, 1976, .4, .7); }, { heavy: true }],
    // the galleon
    pc_port: [.6, S => { for (const t of [0, .13, .26]) { S.knock(t, 300, 1); S.noise({ t: t + .03, dur: .09, f: 380, to: 620, q: 2, vol: .5 }); S.knock(t + .10, 210, .7); } }],
    pc_fuse: [.4, S => { S.noise({ dur: .6, f: 5200, to: 6400, q: 1.4, vol: 1, a: .02, hold: .5 }); S.grains({ t: 0, dur: .6, n: 14, lo: 2500, hi: 6000, kind: 'click', vol: .4 }); }],
    pc_gun: [1, S => { boom(S, 0, 190, .45); S.noise({ dur: .16, f: 2200, to: 380, q: .5, vol: 1 }); S.whoosh(.05, .4, 900, 500, 260, .4); }, { heavy: true }],
    pc_land: [.8, S => { boom(S, 0, 140, .35); S.noise({ dur: .14, f: 900, to: 260, q: .7, vol: .8 }); S.grains({ t: .03, dur: .3, n: 6, lo: 260, hi: 900, kind: 'stone', vol: .4 }); }, { heavy: true }],
    // the tower
    pc_twang: [.6, S => { for (let k = 0; k < 6; k++) { const t = k * .035; S.pluck({ t: t, f: 190 + 23 * k, dur: .22, vol: .7 }); S.whoosh(t + .02, .26, 900, 3400, 2200, .28); } }],
    pc_rain: [.8, S => { for (let k = 0; k < 12; k++) { const t = S.rand(0, .16); S.knock(t, S.rand(260, 620), .55); S.noise({ t, dur: .04, f: S.rand(900, 2200), q: 1, vol: .4 }); } S.thump({ f: 150, to: 70, dur: .14, vol: .7 }); }],
    pc_ratchet: [.5, S => { for (const t of [0, .05]) { S.knock(t, 420, .8); S.ping(t, 1700, .4, .05); } chain(S, .02, 3, .04, .4); }],
    pc_bridge: [1, S => { boom(S, 0, 110, .7); S.noise({ dur: .14, f: 1000, to: 260, q: .5, vol: 1 }); for (const [t, f] of [[0, 170], [.05, 230], [.13, 150]]) S.knock(t, f, 1); chain(S, .1, 8, .05, .4); }, { heavy: true }],
    pc_spin: [.8, S => { S.noise({ dur: 3.3, f: 300, to: 700, q: 1.4, vol: .8, a: .4, hold: 2.3 }); S.tone({ dur: 3.3, f: 60, to: 120, wave: 'saw', vib: .3, rate: 7.5, lp: 420, vol: .6, a: .4, hold: 2.3 }); for (let k = 0; k < 24; k++) S.click(.3 + k * .12, .22, 900 + 80 * (k % 3)); }],
    // the chest
    pc_coin: [.5, S => { S.ping(0, 2637, .8, .3); S.ping(.05, 3520, .7, .4); }, { tonal: true }],
    pc_jingle: [.5, S => { for (let k = 0; k < 12; k++) S.ping(k * .07 + S.rand(0, .03), S.rand(2100, 4200), .5, .12); }],
    pc_jackpot: [.9, S => { S.thump({ f: 190, to: 70, dur: .14, vol: .9 }); for (let k = 0; k < 14; k++) S.ping(.01 + k * .03, S.rand(1900, 4400), .5, .18); S.whoosh(0, .35, 500, 1800, 900, .6); }],
    pc_snap: [1, S => { S.knock(0, 210, 1); S.knock(.012, 330, .9); S.ping(.01, 1500, .5, .2); S.thump({ f: 170, to: 60, dur: .2, vol: 1, drive: 1.7 }); S.noise({ dur: .05, f: 1600, to: 500, q: .7, vol: .8 }); }, { heavy: true }],
    pc_shine: [.7, S => { chord(S, [72, 76, 79, 84], 0, 1.8, .7); for (let k = 0; k < 12; k++) S.bell(k * .13, S.rand(2000, 3600), .12, .4); }, { tonal: true }],
    pc_clap: [1, S => { S.noise({ dur: .06, f: 1900, to: 600, q: .6, vol: 1 }); S.thump({ f: 220, to: 60, dur: .26, vol: 1, drive: 2 }); S.knock(0, 420, .8); S.whoosh(.04, .5, 1100, 500, 240, .5); }, { heavy: true }],
    pc_clink: [.7, S => { S.bell(0, 1760, .4, .8); S.ping(0, 2900, .5, .2); S.ping(.05, 3700, .3, .14); }, { tonal: true }],
    pc_fanfare: [.7, S => { for (const [t, f, d] of [[0, 392, .13], [.15, 523, .13], [.30, 659, .13], [.45, 784, .6]]) for (const k of [1, 1.004, 2]) S.tone({ t, dur: d, f: f * k, wave: 'saw', lp: 2600, vol: k === 2 ? .12 : .28, a: .02, hold: d * .6 }); }, { tonal: true }],
  },
};
