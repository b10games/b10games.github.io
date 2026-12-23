// The First Kind of Warmth: the last two dragon eggs, the seven Sunpearls that can hatch them, and what comes out.
// When Sprig and Nimbus have flown home, an egg knocks, and all over the sky seven small suns wake: what is left of
// the very first morning. Each lies in a place that only wings can reach (world/hidden_isles.js), and each place wants
// something else:
//   rest    fly through the old dragon's nine ribs, from one end to the other: they sing, and it opens its mouth
//   moon    a night that will not go home: blow it away
//   dock    under Aerie; there is a log book to read, and the lantern has never gone out
//   hall    ring the five bells on the cloud above the weather, before the first falls silent
//   crown   over the temple's spark: snatch it in flight
//   fall    through a waterfall, into a painted cave
//   glass   break the crystal that has swallowed it
// Laid round the eggs, five of them are enough for Cirra and Tuft (actors/hatchling.js); all seven give Nimbus the
// colours of the first morning. Saved: prog.pearls {id: 1 in the bag, 2 by the eggs}, and the flags pearls, ribs,
// moonOut, bells, glassOpen, hatched, morning. DragonRiding (actors/dragon.js) owns this and runs it every frame.
import { THREE, clamp, lerp, damp, smooth, wrapAngle, rand, TAU } from '../core/engine.js';
import { NEST, OUT, eggGeo } from '../world/roost_nest.js';
import { Pearl, RIBS } from '../world/hidden_isles.js';
import { STAND } from '../actors/dragon_model.js';
import { Hatchling } from '../actors/hatchling.js';
import { Cinema } from './cinema.js';
import { hatchFilm, morningFilm } from './hatching.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V();
export const NEED = 5, BELL_T = 60, SUN = '#ffc46a';
// riddle: what the map says about one that is not found yet
export const PLACES = {
  rest: { name: 'Dragonrest', got: 'From the mouth of the first dragon', riddle: 'Where the first dragon lay down. Its ribs still remember a tune, if something with wings plays it.' },
  moon: { name: 'The Moonwell', got: 'From the bottom of a night', riddle: 'Far out in the east lies an island where it is always night. Somebody should wake it.' },
  dock: { name: 'The Old Dock', got: 'From a lantern that never went out', riddle: 'Under everybody\'s feet in Aerie, in the shade, a light has been left on.' },
  hall: { name: 'The Hall of Winds', got: 'From under the eldest\'s blanket', riddle: 'Seven empty beds above the weather, and five bells to get up by.' },
  crown: { name: 'The Crown', got: 'From the very top of the temple', riddle: 'Over the highest thing that anybody ever built. Do not slow down.' },
  fall: { name: 'The Painted Grotto', got: 'From behind the falling water', riddle: 'Behind the water that falls the furthest, somebody has drawn a picture of it.' },
  glass: { name: 'The Glass Needle', got: 'From inside the tallest crystal', riddle: 'The tallest crystal in the Hollows has swallowed a star.' }
};
export const IDS = Object.keys(PLACES);
// where they lie in the nest, round the two eggs (from the middle of the nest)
const SLOTS = [[-5.35, 1.63], [2.85, -4.34], [-1.45, -1.59], [-3.75, 2.88], [3.75, -2.67], [-6.7, -0.6], [1.5, -6.1]];
const RIB_NOTES = [-10, -8, -5, -3, 0, 2, 4, 7, 9];

export class Sunpearls {
  constructor(app, era, R) {
    this.app = app; this.era = era; this.R = R; this.n = R.n; this.H = era.hidden; this.nest = era.roost; this.t = 0; this.wakeT = 0; this.senseT = 6; this.P = {}; this.air = []; this.kids = null; this.moonN = 0; this.run = { set: new Set(), T: 0, dir: 0 }; this.last = new V(); this.hasLast = false; this.said = {};
    for (const id of IDS) { const p = this.P[id] = new Pearl(era.scene); p.show(false); }
    const G = era.temple; this.crown = new V(G.x, G.floor + 28.2, G.z); this.mid = new V(NEST.x - 1.4, this.nest.gy, NEST.z - 1.5);
    this.slots = SLOTS.map(([x, z]) => new V(NEST.x + x, this.nest.gy + 0.72, NEST.z + z));
    // what Nimbus's breath can hit
    const H = this.H, target = (id, pos, r, hit, on) => ({ id, pos, r, hit, on });
    this.targets = [target('moon', H.moon.mid.clone().add(new V(0, 2.5, 0)), 13, d => this.moonHit(d), () => !this.F.moonOut), target('glass', H.glass.pearl.clone(), 1.9, () => this.glassHit(2), () => this.F.pearls && !this.F.glassOpen), ...H.hall.bells.map(b => target('bell', b.p, 2.1, () => this.bell(b), () => !this.F.bells))]; this.onT = new Set();
    // a blade does it too
    app.bus.on('swing', () => this.swing()); app.bus.on('special', () => this.swing());
  }
  get F() { return this.app.prog.flags; }
  get S() { const p = this.app.prog; return p.pearls || (p.pearls = {}); }
  count(k) { let n = 0; for (const id of IDS) { const s = this.S[id] || 0; if (k ? s === k : s > 0) n++; } return n; }
  get found() { return this.count(); }
  get bag() { return this.count(1); }
  get laid() { return this.count(2); }
  get busy() { return !!this.app.director; }
  // where each lies until it is found
  spot(id) { return id === 'crown' ? this.crown : this.H[id].pearl; }
  // is it lying there to be seen and taken?
  bare(id) { const f = this.F; return id === 'rest' ? !!f.ribs : id === 'moon' ? !!f.moonOut : id === 'hall' ? !!f.bells : id === 'glass' ? !!f.glassOpen : true; }
  nearest(from = this.app.player.pos) { let best = null, bd = 1e9; for (const id of IDS) if (!this.S[id]) { const p = this.spot(id), d = Math.hypot(p.x - from.x, p.z - from.z); if (d < bd) { bd = d; best = id; } } return best && { id: best, d: bd, p: this.spot(best) }; }
  say(html, c = SUN) { this.app.hud.toast(html, c); }
  flag(k) { this.F[k] = 1; this.tidy(); }
  tidy() { const g = this.app; if (g.quests && g.quests.update) { g.quests.t = 0; g.quests.update(0); } if (g.save) g.save(); }

  // ---------- every time Sprig arrives in the Sky Isles: as the save says ----------
  enter() {
    const f = this.F, H = this.H; this.air = []; this.moonN = 0; this.run.set.clear(); this.hasLast = false; H.rest.set(!!f.ribs); H.moon.set(f.moonOut ? 0 : 1); H.hall.set(!!f.bells); H.glass.set(!!f.glassOpen); H.glass.cracks = 0; for (const b of H.hall.bells) b.lit = f.bells ? 1 : 0;
    for (const T of this.targets) this.arm(T, false); this.onT.clear(); this.back(); this.filming = false; this.place(); this.eggs(); if (f.hatched) this.family(); else if (this.kids) this.noFamily();
  }
  arm(T, on) { const L = this.R.targets, i = L.indexOf(T); if (on && i < 0) L.push(T); else if (!on && i >= 0) L.splice(i, 1); }
  // every pearl where it belongs
  place() { let k = 0; for (const id of IDS) { const p = this.P[id], s = this.S[id] || 0; p.k = 1; if (s === 2) p.set(this.slots[k++]).show(true); else if (s === 1) p.show(false); else p.set(this.spot(id)).show(!!this.F.pearls); } }
  // the shells grow warmer with every one
  eggs() {
    const n = this.laid, w = clamp(n / NEED, 0, 1), hatched = !!this.F.hatched; this.nest.eggs.forEach((e, i) => {
      const open = hatched; if (open !== e.open) { e.open = open; e.m.geometry.dispose(); e.m.geometry = eggGeo(e.s, open); if (e.col) { if (i) e.col.off = open; else e.col.y1 = this.nest.gy + (open ? 2.2 : 4) * e.s; if (i && !this.shell) this.shell = this.era.cols.cyl(e.x + OUT[0] * 2.5, e.z + OUT[1] * 2.5, 1.45, this.nest.gy - 1, this.nest.gy + 2.4); if (i) this.shell.off = !open; } e.g.rotation.set(0, i * 2, 0); e.g.position.set(e.x, e.y + 0.05, e.z); }
      if (open && i === 1) { const th = Math.PI / 2 + 0.06; e.g.quaternion.setFromAxisAngle(_a.set(OUT[1], 0, -OUT[0]), th).multiply(_q.setFromAxisAngle(_b.set(0, 1, 0), 2)); e.g.position.set(e.x + OUT[0] * 2.7, e.y + 1.5 * e.s, e.z + OUT[1] * 2.7).sub(_a.set(0, 1.75 * e.s, 0).applyQuaternion(e.g.quaternion)); } e.warm = open ? 0.1 : 0.25 + w * 0.42; e.m.material.emissive.set('#5ac8ff').lerp(_col.set('#ff9a5a'), w); if (open) e.m.material.emissiveIntensity = 0.1; });
  }
  // ---------- Cirra and Tuft ----------
  family() {
    if (this.kids) { for (const k of this.kids) k.m.root.visible = true; return; } const E = this.era; this.kids = ['cirra', 'tuft'].map((id, i) => { const k = new Hatchling(this.app, E, id); const s = this.slots[i]; k.place(s.x + 1.4, this.nest.gy + 0.3, s.z + 1.2, rand(0, TAU)); k.finish(0.016); return k; });
    const [a, b] = this.kids, bed = [[NEST.x - 3.6, NEST.z - 1.9], [NEST.x - 2.6, NEST.z - 2.7]]; a.F = { other: b, bed }; b.F = { other: a, bed };
  }
  noFamily() { for (const k of this.kids) { k.m.root.removeFromParent(); k.puffs.m.removeFromParent(); for (const r of k.trails) r.m.removeFromParent(); } this.kids = null; }
  familyTick(dt) {
    const K = this.kids; if (!K) return; const app = this.app, P = app.player, n = this.n, d = Math.hypot(app.camera.position.x - NEST.x, app.camera.position.z - NEST.z), on = d < 210; for (const k of K) if (k.m.root.visible !== (on && !k.hid)) { k.m.root.visible = on && !k.hid; k.puffs.m.visible = false; } if (!on) return;
    const up = P.pos.y > this.nest.gy - 12, home = !n.air && !n.path && !this.R.on && Math.hypot(n.pos.x - NEST.x, n.pos.z - NEST.z) < 34, sprig = P.ground && !P.ride && up && P.mode !== 'ko' && Math.hypot(P.pos.x - NEST.x, P.pos.z - NEST.z) < 60, night = app.sky ? app.sky.night : 0;
    for (const k of K) { k.F.sprig = sprig; k.F.big = home ? n : null; k.F.night = night; if (!this.filming) this.along(k, dt); k.update(Math.min(dt, 0.1)); }
  }
  // Nimbus takes off with Sprig: they flutter after it as far as their wings go, and turn round
  along(k, dt) {
    const n = this.n, R = this.R, d = Math.hypot(n.pos.x - NEST.x, n.pos.z - NEST.z);
    if (k.mode === 'fly') { k.flyT -= dt; if (k.path) return; if (k.flyT <= 0 || d > 230 || !R.on) { const i = k.id === 'cirra' ? 0 : 1, [x, z] = out(20 + i * 3, i ? 4 : -4); k.voice('chirp', { pitch: -2 }); k.flutterTo(x, z, { h: 3, dur: clamp(Math.hypot(x - k.pos.x, z - k.pos.z) / 15, 1.6, 9), onEnd: () => k.set('play', 2) }); return; }
      const s = k.id === 'cirra' ? 1 : -1, c = Math.cos(n.yaw), q = Math.sin(n.yaw), f = 3.4 + 1.6 * Math.sin(this.t * 0.9 + s), t = _a.set(n.pos.x + c * s * 7.2 + q * f, n.pos.y + 2.6 + Math.sin(this.t * 2 + s) * 1.2, n.pos.z - q * s * 7.2 + c * f), v = _b.subVectors(t, k.pos), l = v.length(); v.multiplyScalar(Math.min(15, l * 1.5) / (l || 1)).add(n.vel); if (v.length() > 36) v.setLength(36); k.vel.lerp(v, 1 - Math.exp(-3 * dt)); return; }
    if (R.on && n.air && d < 62 && !k.air && k.mode !== 'sleep' && k.mode !== 'fly') { k.mode = 'fly'; k.flyT = rand(8, 12); k.leap(); k.vel.set(0, 5, 0); k.voice('joy', { pitch: 3 }); k.m_fly = (dt2) => { k.pos.addScaledVector(k.vel, dt2); const g = k.floor(k.pos.x, k.pos.z); if (g > -300 && k.pos.y < g + 1) k.pos.y = g + 1; const h = Math.hypot(k.vel.x, k.vel.z), w = wrapAngle(Math.atan2(k.vel.x, k.vel.z) - k.yaw); k.yawRate = damp(k.yawRate, clamp(w * 3, -2.4, 2.4), 6, dt2); k.yaw = wrapAngle(k.yaw + k.yawRate * dt2); k.flightPose(dt2, { spd: h * 1.6, pit: clamp(Math.atan2(k.vel.y, Math.max(3, h)), -0.8, 0.8), yawRate: k.yawRate, up: 1, joy: 1 }); k.k.rate = 13; k.look = n.pos; }; }
  }

  // ---------- every frame in the Sky Isles ----------
  update(dt) {
    const app = this.app, P = app.player, f = this.F, cam = app.camera; this.t += dt; for (const id of IDS) this.P[id].update(dt, cam, this.S[id] === 2 ? 0.05 : 0.14); this.flights(dt); this.familyTick(dt); this.H.hall.glow = this.P.hall.g.visible ? this.P.hall.k * 0.75 : 0;
    if (app.state !== 'play' || this.filming) { this.hasLast = false; return; }
    for (const T of this.targets) { const want = this.R.has && !!T.on(), is = this.onT.has(T); if (want !== is) { this.arm(T, want); if (want) this.onT.add(T); else this.onT.delete(T); } }
    // calm air, some time after coming home: an egg knocks
    if (!f.pearls) { const calm = f.nimFly && !app.combat.enemies.some(e => e.alive && e.aggro) && !this.R.busy() && P.mode !== 'ko' && (P.ride === this.R || (P.ground && !P.ride)) && !app.combat.act; this.wakeT = calm ? this.wakeT + dt : 0; if (this.wakeT > 9) this.wakeFilm(); }
    else if (app.quests.state('warmth') === -1 && !f.hatched) app.quests.start('warmth');
    else if (f.hatched && !f.morning && !app.director && app.quests.state('warmth') === 'done' && app.quests.state('morning') === -1) app.quests.start('morning');
    if (this.hitAt && this.t >= this.hitAt) { this.hitAt = 0; this.glassHit(1); }
    this.ribs(dt); this.nights(dt); this.bells(dt); this.arrive(); if (f.pearls) { this.sense(dt); this.take(); }
    this.last.copy(this.body()); this.hasLast = this.R.on; this.mornT = Math.max(0, (this.mornT || 0) - dt); if (f.hatched && this.laid === 7 && !f.morning && !app.director && !this.mornT) morningFilm(this);
  }
  body(v = _c) { const n = this.n; return v.set(n.pos.x, n.pos.y + STAND, n.pos.z); }
  // while a film looks at something else, Nimbus waits with Sprig in a place where it is not in the way
  aside(p) { const R = this.R; if (R.on && this.n.air) R.auto = dt => R.steerTo(dt, p, 18); }
  back() { const R = this.R, n = this.n; if (!R.auto) return; R.auto = null; R.spd = Math.hypot(n.vel.x, n.vel.z); }
  // Nimbus smells the nearest one: it turns its head, and sings one note
  sense(dt) {
    const n = this.n, P = this.app.player; if (this.lookT > 0) { this.lookT -= dt; if (this.lookT <= 0) n.look = null; } this.senseT -= dt; if (this.senseT > 0 || (this.R.runs && this.R.runs.running) || (!this.R.on && n.pos.distanceTo(P.pos) > 30)) return; const q = this.nearest(n.pos); if (!q || q.d > 430 || q.d < 30) { this.senseT = 3; return; }
    this.senseT = rand(17, 26); this.lookT = 2.6; n.look = q.p.clone(); n.voice('chirp', { pitch: 2 }); const m = n.m.brow(_a); for (let i = 0; i < 6; i++) this.app.fx.one('magic', m.x + rand(-0.3, 0.3), m.y + rand(0, 0.4), m.z + rand(-0.3, 0.3), rand(-0.5, 0.5), rand(0.5, 1.4), rand(-0.5, 0.5), { col: [3, 2.1, 0.9], life: 1.2 });
    if (!this.said[q.id]) { this.said[q.id] = 1; this.say('<b>Nimbus turns its head.</b> ' + PLACES[q.id].riddle); }
  }
  // the first time at a place that is not on the map's list of lands
  arrive() {
    const app = this.app, P = app.player.pos, X = app.prog.found, near = (id, r, y) => { if (X['isle_' + id]) return; const p = id === 'crown' ? this.crown : this.H[id].mid; if (Math.hypot(P.x - p.x, P.z - p.z) < r && Math.abs(P.y - p.y) < y) { X['isle_' + id] = 1; app.banner && app.banner(PLACES[id].name.toUpperCase(), { dock: 'Where the balloon-boats used to come home', fall: 'Somebody was here before the numbers began', glass: 'The oldest crystal in the Hollows' }[id], 2800); app.bus.emit('found', { id }); } };
    near('dock', 24, 9); near('fall', 9, 9); near('glass', 22, 40);
    if (this.R.has && !this.said.hr && !this.F.ribs && P.distanceTo(this.H.rest.mid) < 62) { this.said.hr = 1; this.say('The old ribs hum in the wind. What would they do for <b>wings</b>? Fly through all nine, from one end to the other.'); }
    if (this.R.has && !this.said.hm && !this.F.moonOut && P.distanceTo(this.H.moon.mid) < 44) { this.said.hm = 1; this.say('A piece of the <b>night</b> has fallen in here, and it is fast asleep. <b>Blow!</b> (click)'); }
    if (this.R.has && !this.said.hh && !this.F.bells && P.distanceTo(this.H.hall.mid) < 62) { this.said.hh = 1; this.say('<b>Five bells</b> hang in the gates. Ring them all before the first falls silent: with Nimbus\'s breath, or its wings.'); }
    if (this.F.pearls && !this.said.hg && !this.F.glassOpen && P.distanceTo(this.H.glass.pearl) < 26) { this.said.hg = 1; this.say('The crystal has grown right round it. <b>Hit it</b>, or let Nimbus blow.'); }
  }

  // ---------- touching one ----------
  take() {
    const app = this.app, P = app.player; if (P.mode === 'ko') return;
    for (const id of IDS) {
      if (this.S[id] || !this.bare(id)) continue; const p = this.spot(id); if (P.ride) { if (P.ride !== this.R || id !== 'crown') { if (P.ride === this.R && !this.said.off && this.body().distanceTo(p) < 6) { this.said.off = 1; this.say('Nimbus\'s nose is too big for it. <b>E</b> to climb down.'); } continue; } if (this.hasLast ? segDist(this.last, this.body(), p) > 5.6 : this.body().distanceTo(p) > 5.6) continue; }
      else if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) > 1.9 || Math.abs(P.pos.y + 0.8 - p.y) > 2.5) continue; this.got(id); return;
    }
  }
  got(id) {
    const app = this.app, P = app.player, p = this.P[id], n0 = this.found; this.S[id] = 1; const n = n0 + 1, I = app.prog.items; I.sunpearl = (I.sunpearl || 0) + 1; app.bus.emit('sunpearl', { id, n }); app.bus.emit('amber', { n: 40 });
    const q = p.p; app.fx.burst('gold', q.x, q.y, q.z, 30, 6); app.fx.burst('star', q.x, q.y, q.z, 22, 5, { col: [3, 2, 1] }); app.fx.ring('magic', q.x, q.y, q.z, 0.6, 34, 5, { col: [3, 1.9, 0.9] }); if (P.ride) { this.n.gesture('chirp'); app.bus.emit('dragonJoy'); } else { P.cheerT = 1.3; P.vel.set(0, P.vel.y, 0); }
    // it circles Sprig once and slips into the bag
    const from = q.clone(); this.air.push({ p, t: 0, dur: 1.5, at: (k, o) => { const a = k * TAU * 1.5, r = 1.5 * (1 - k) + 0.1; o.set(P.pos.x + Math.sin(a) * r, P.pos.y + lerp(1.2, 0.9, k) + Math.sin(k * Math.PI) * 1.3, P.pos.z + Math.cos(a) * r); if (k < 0.25) o.lerpVectors(from, o, smooth(0, 0.25, k)); return 1 - smooth(0.72, 1, k); }, end: () => p.show(false) });
    app.hud.questBanner('SUNPEARL', n + ' of 7', PLACES[id].got + (n === 1 ? ' · It is as warm as new bread' : '')); if (n === 1) setTimeout(() => this.say('<b>Lay it by the eggs</b>, up in the nest on the Roost.'), 2600); this.tidy();
  }
  // pearls on their way through the air
  flights(dt) { for (const A of this.air) { A.t += dt; if (A.t < 0) continue; const k = clamp(A.t / A.dur, 0, 1), s = A.at(k, _a); A.p.show(true); A.p.p.copy(_a); A.p.g.position.copy(_a); A.p.g.scale.setScalar(Math.max(0.01, s)); if (Math.random() < dt * 40) this.app.fx.one('gold', _a.x, _a.y, _a.z, rand(-0.4, 0.4), rand(-0.2, 0.6), rand(-0.4, 0.4), { life: 0.8 }); if (k >= 1) { A.done = true; A.p.g.scale.setScalar(1); A.end(); } } this.air = this.air.filter(A => !A.done); }

  // ---------- 1. the old dragon's ribs ----------
  ribs(dt) {
    const H = this.H.rest, U = this.run; if (this.F.ribs || !this.R.on || !this.n.air) { U.set.clear(); return; } if (U.set.size) { U.T -= dt; if (U.T <= 0) { if (U.set.size > 2) this.say('The tune breaks off: <b>' + U.set.size + ' of 9</b>. All of them, in one flight.'); U.set.clear(); } } if (!this.hasLast) return;
    const a = H.local(this.last, _a).clone(), b = H.local(this.body(), _b); if (Math.abs(b.z) > 40 && Math.abs(a.z) > 40) return;
    H.ribs.forEach((r, i) => {
      if ((a.z - r.z) * (b.z - r.z) > 0 || a.z === b.z) return; const k = (r.z - a.z) / (b.z - a.z), x = lerp(a.x, b.x, k), y = lerp(a.y, b.y, k); if (Math.abs(x) > r.w - 0.6 || y > r.h - 0.4 || y < -1 || U.set.has(i)) return; const dir = Math.sign(b.z - a.z); if (U.set.size && dir !== U.dir) { U.set.clear(); } U.dir = dir; U.set.add(i); U.T = 3.2; r.k = 1;
      this.app.bus.emit('ribSing', { n: RIB_NOTES[U.set.size - 1], at: this.n.pos }); this.app.fx.ring('mote', this.n.pos.x, this.n.pos.y + STAND, this.n.pos.z, r.w * 0.5, 16, 3); if (U.set.size >= RIBS) this.ribFilm();
    });
  }
  ribFilm() {
    const app = this.app, H = this.H.rest, n = this.n, R = this.R; this.run.set.clear(); this.filming = true; H.busy = true; const v0 = n.vel.clone().setY(0); if (v0.length() < 12) v0.set(Math.sin(n.yaw) * 16, 0, Math.cos(n.yaw) * 16); v0.setLength(Math.min(26, v0.length()));
    // (it flies on by itself, in a wide turn round its forefather)
    let a = Math.atan2(n.pos.x - H.mid.x, n.pos.z - H.mid.z); const turn = Math.sign(wrapAngle(n.yaw - a)) || 1; R.auto = dt => { a += turn * dt * 0.42; R.steerTo(dt, _a.set(H.mid.x + Math.sin(a + turn * 0.5) * 52, H.S.y + 24, H.mid.z + Math.cos(a + turn * 0.5) * 52), 24); };
    new Cinema(app, {
      mood: 'film', skipAfter: 0.8,
      shots: [{ dur: 3.1, cam: k => [H.head(24 - k * 3, 10 - k * 2.4, 5.4), H.head(1 + k * 3, 0, 5.6 + k * 0.6)], fov: 50 }, { dur: 3.4, cam: k => [H.head(17.5 - k * 3.4, -3.4 + k * 1.4, 2.2 + k * 0.2), H.head(6.6, 0, 3.0)], fov: 42 }],
      events: [{ at: 0.15, fn: () => { for (const r of H.ribs) r.k = 1; app.bus.emit('ribChord', { at: H.mid }); } }, { at: 0.9, fn: () => { H.open = true; app.bus.emit('jawOpen', { at: H.pearl }); app.fx.burst('dust', H.pearl.x, H.pearl.y + 2, H.pearl.z, 26, 4, { up: 1.2 }); }, must: true }, { at: 3.3, fn: () => app.fx.burst('gold', H.pearl.x, H.pearl.y, H.pearl.z, 30, 4, { up: 1 }) }],
      captions: [{ at: 0.3, until: 3.0, text: 'It sang that tune to the very first morning.' }, { at: 3.3, until: 6.3, text: 'The very first morning is <b>still in its mouth</b>.' }],
      onEnd: () => { H.set(true); H.busy = false; this.filming = false; R.auto = null; R.spd = Math.hypot(n.vel.x, n.vel.z); this.flag('ribs'); app.cam.yaw = n.yaw + Math.PI; app.cam.snap(app.player.pos, app.cam.yaw); }
    }).start();
  }

  // ---------- 2. the night that fell into a pond ----------
  moonHit(d) {
    if (this.F.moonOut) return; const H = this.H.moon; if (this.t - (this.moonT ?? -9) < 0.5) return; this.moonT = this.t; this.moonN++; H.set(Math.max(0, 1 - this.moonN / 3)); this.app.bus.emit('nightBlow', { n: this.moonN, at: H.mid });
    for (let i = 0; i < 40; i++) { const a = rand(0, TAU), r = rand(2, 15); this.app.fx.one('gloommote', H.mid.x + Math.sin(a) * r, H.mid.y + rand(1, 7), H.mid.z + Math.cos(a) * r, d.x * rand(6, 20), rand(2, 9), d.z * rand(6, 20), { life: rand(1, 2.2) }); }
    if (this.moonN >= 3) this.moonFilm(); else this.say(this.moonN === 1 ? 'The night <b>stirs</b>. Again, before it dozes off!' : 'It is letting go! <b>Once more!</b>', '#a9b8ff');
  }
  nights(dt) { if (this.F.moonOut || !this.moonN || this.t - this.moonT < 7) return; this.moonT = this.t - 3.5; this.moonN--; this.H.moon.set(1 - this.moonN / 3); if (!this.moonN) this.say('The night has gone back to sleep.', '#a9b8ff'); }
  moonFilm() {
    const app = this.app, H = this.H.moon, S = H.S, w = (x, y, z) => S.w(x, y, z); this.filming = true; H.busy = true; const p = H.pearl; this.aside(w(23, 7, 21));
    new Cinema(app, {
      mood: 'quiet', skipAfter: 0.8,
      shots: [{ dur: 3.3, cam: k => [w(15 - k * 2, 2.2 + k * 0.5, 14.5 - k * 1.5), w(0, 4.4 + k * 3.2, -2)], fov: 54 }, { dur: 4.0, cam: k => { const e = k * k * (3 - 2 * k); return [w(lerp(-9.5, -6.5, e), lerp(1.0, 1.9, e), lerp(9.5, 7.2, e)), w(0, 1.4, 0)]; }, fov: 44 }],
      update: dt => { if (Math.random() < dt * 60) { const a = rand(0, TAU), r = rand(1, 15); app.fx.one('gloommote', H.mid.x + Math.sin(a) * r, H.mid.y + rand(0, 6), H.mid.z + Math.cos(a) * r, rand(-1, 1), rand(8, 16), rand(-1, 1), { life: 2 }); } },
      events: [{ at: 0.1, fn: () => { app.bus.emit('nightGone', { at: H.mid }); app.fx.ring('gloommote', H.mid.x, H.mid.y + 3, H.mid.z, 12, 60, 4, { vy: 12 }); }, must: true }, { at: 3.6, fn: () => { app.fx.burst('gold', p.x, p.y, p.z, 24, 3, { up: 1 }); app.fx.ring('magic', p.x, H.wy + 0.3, p.z, 1, 40, 4, { col: [1.6, 2, 3] }); } }],
      captions: [{ at: 0.4, until: 3.2, text: 'The piece of night shakes itself, and goes up to find the others.' }, { at: 3.6, until: 7.1, text: 'It had been lying on something <b>warm</b>.' }],
      onEnd: () => { H.set(0); H.busy = false; this.filming = false; this.back(); this.flag('moonOut'); app.cam.snap(app.player.pos, app.cam.yaw); }
    }).start();
  }

  // ---------- 4. five bells ----------
  bell(b) {
    const H = this.H.hall; if (this.F.bells || this.t - (b.t ?? -9) < 0.9) return; b.t = this.t; const was = b.lit > 0; H.ring(b); this.app.bus.emit('skyBell', { n: b.note, at: b.p }); this.app.fx.ring('star', b.p.x, b.p.y, b.p.z, 1.2, 26, 6, { col: [1.4, 2.4, 3.2] }); const n = H.bells.filter(q => q.lit > 0).length; if (n >= 5) this.hallFilm(); else if (!was) this.say(`<b>${n} of 5</b> bells are ringing`, '#bfe6ff');
  }
  bells(dt) {
    const H = this.H.hall; if (this.F.bells) return; const R = this.R, live = H.bells.filter(b => b.lit > 0).length; if (this.bellN > live && live >= 0 && this.bellN > 0) this.say(live ? 'One bell has fallen silent. <b>' + live + ' of 5</b>' : 'The bells have fallen silent.', '#bfe6ff'); this.bellN = live;
    // straight through a gate: the wings do it
    if (R.on && this.hasLast && this.body().distanceTo(H.mid) < 80) for (const b of H.bells) if (segDist(this.last, this.body(), b.p) < 4.4) this.bell(b);
  }
  hallFilm() {
    const app = this.app, H = this.H.hall, w = (x, y, z) => H.S.w(x, y, z), e = H.nests[0].l; this.filming = true; H.busy = true; this.aside(w(9, 13, 6));
    new Cinema(app, {
      mood: 'film', skipAfter: 0.8,
      shots: [{ dur: 3.4, cam: k => [w(-26 + k * 8, 21 - k * 2, 40 - k * 4), w(0, 4, 0)], fov: 56 }, { dur: 4.6, cam: k => { const s = k * k * (3 - 2 * k); return [w(e[0] + lerp(6.5, 4.6, s), e[1] + lerp(5.4, 3.8, s), e[2] + lerp(7.6, 5.4, s)), w(e[0], e[1] + 1.2, e[2])]; }, fov: 46 }],
      events: [...H.bells.map((b, i) => ({ at: 0.25 + i * 0.42, fn: () => { H.ring(b, 1.4); app.bus.emit('skyBell', { n: [0, 4, 7, 12, 16][i], at: app.camera.position }); } })), { at: 3.5, fn: () => { H.open = true; app.bus.emit('nightGone', { at: H.pearl, soft: 1 }); }, must: true }, { at: 5.4, fn: () => app.fx.burst('gold', H.pearl.x, H.pearl.y, H.pearl.z, 26, 3, { up: 1 }) }],
      captions: [{ at: 0.4, until: 3.3, text: 'Seven brothers and sisters slept up here. When the bells rang, it was time to get up.' }, { at: 3.7, until: 7.8, text: 'The eldest always hid something under the blanket.' }],
      onEnd: () => { H.set(true); for (const b of H.bells) b.lit = 1; H.busy = false; this.filming = false; this.back(); this.flag('bells'); app.cam.snap(app.player.pos, app.cam.yaw); }
    }).start();
  }

  // ---------- 7. the crystal that swallowed a star ----------
  swing() { const P = this.app.player; if (this.app.era !== this.era || !this.F.pearls || this.F.glassOpen || P.ride) return; const q = this.H.glass.pearl; if (Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 4.4 && Math.abs(P.pos.y + 0.8 - q.y) < 3.6) this.hitAt = this.t + 0.17; }
  glassHit(k) {
    const H = this.H.glass, app = this.app, q = H.pearl; if (this.F.glassOpen || this.t - (this.gT ?? -9) < 0.2) return; this.gT = this.t; H.cracks = Math.min(4, H.cracks + k); H.hitT = 1; app.cam.shake(0.08); app.fx.burst('spark', q.x, q.y, q.z, 14, 6, { col: [1.4, 2.6, 3.2] });
    if (H.cracks < 4) { app.bus.emit('glassHit', { n: H.cracks, at: q }); return; } H.set(true); app.bus.emit('glassBreak', { at: q }); app.cam.shake(0.2); for (let i = 0; i < 3; i++) app.fx.burst('spark', q.x, q.y, q.z, 26, 6 + i * 4, { col: [1.4, 2.8, 3.4] }); app.fx.burst('gold', q.x, q.y, q.z, 24, 4, { up: 1 }); this.flag('glassOpen'); this.say('The crystal lets go of its star.', '#9fe8ff');
  }

  // ---------- an egg knocks, and seven small suns wake ----------
  wakeFilm() {
    const app = this.app, P = app.player, N = this.nest, n = this.n, H = this.H, gy = N.gy, o = new V(OUT[0], 0, OUT[1]), m = this.mid, eg = i => N.eggs[i]; this.filming = true; this.wakeT = 0; P.vel.multiplyScalar(0); for (const id of ['rest', 'hall', 'crown']) if (H[id]) H[id].busy = true; H.rest.set(false);
    const knock = (i, pitch) => { eg(i).rock = 1.1; eg(i).glow = 1.5; app.bus.emit('eggKnock', { at: app.camera.position, pitch }); }, wake = id => { const p = this.P[id]; p.set(this.spot(id)).show(true); p.k = 3.2; app.bus.emit('pearlWake', { n: this.wk = (this.wk || 0) + 1 }); app.fx.burst('gold', p.p.x, p.p.y, p.p.z, 40, 7, { range: 4000 }); }, tr = this.era.temple;
    const at0 = 3.6, D = 1.75;
    new Cinema(app, {
      mood: 'quiet', skipAfter: 1,
      shots: [
        { dur: at0, cam: k => [m.clone().addScaledVector(o, 9.6 - k * 1.8).add(new V(0, 3.6 - k * 0.6, 0)), m.clone().add(new V(0, 1.7, 0))], fov: 46 },
        { dur: D, cam: k => [this.crown.clone().add(new V(-15 + k * 3, -3.5, 21 - k * 2)), this.crown.clone().add(new V(0, -1.4, 0))], fov: 50 },
        { dur: D, cam: k => [H.rest.head(20 - k * 2, 5.5, 3.6), H.rest.head(4, 0, 3.4)], fov: 48 },
        { dur: D, cam: k => { const e = H.hall.nests[0].l; return [H.hall.S.w(e[0] + 13 - k * 2, e[1] + 9, e[2] + 17 - k * 2), H.hall.S.w(e[0], e[1] + 0.8, e[2])]; }, fov: 50 },
        { dur: 3.4, cam: k => { const h = n.m.headWorld(new V()), f = n.fwd.clone(); return [h.clone().addScaledVector(f, 6.4 - k * 0.8).add(new V(-f.z * 3.2, 0.4, f.x * 3.2)), h.add(new V(0, -0.2, 0))]; }, fov: 46 }
      ],
      update: dt => { for (const id of IDS) this.P[id].k = damp(this.P[id].k, 1, 1.4, dt); },
      events: [{ at: 0.7, fn: () => knock(0, 0) }, { at: 1.1, fn: () => knock(0, 2) }, { at: 2.1, fn: () => { knock(1, 4); eg(0).rock = 1; } }, { at: 2.7, fn: () => { for (const e of N.eggs) e.glow = 2.2; app.fx.ring('gold', m.x, gy + 1, m.z, 4, 50, 18, { vy: 1.4 }); app.bus.emit('nightGone', { at: app.camera.position, soft: 1 }); } },
        { at: at0 + 0.25, fn: () => wake('crown') }, { at: at0 + D + 0.25, fn: () => wake('rest') }, { at: at0 + D * 2 + 0.25, fn: () => wake('hall') }, { at: at0 + D * 3 + 0.3, fn: () => { n.look = this.nearest(n.pos).p.clone(); n.gesture('sniff'); } }, { at: at0 + D * 3 + 1.9, fn: () => { n.voice('chirp', { pitch: 4 }); } }],
      captions: [{ at: 0.5, until: 3.4, text: 'Up in the nest on the Roost, an egg <i>knocks</i>.' }, { at: at0 + 0.2, until: at0 + D * 3 - 0.2, text: 'And all over the sky, <b>seven small suns</b> open their eyes.' }, { at: at0 + D * 3 + 0.3, until: at0 + D * 3 + 3.2, text: 'The first kind of warmth. Nimbus can <i>smell</i> it.' }],
      onEnd: () => { for (const id of ['rest', 'hall']) H[id].busy = false; H.rest.set(!!this.F.ribs); this.filming = false; n.look = null; this.F.pearls = 1; this.place(); app.cam.snap(P.pos, app.cam.yaw); if (app.quests.state('warmth') === -1) app.quests.start('warmth'); this.tidy(); this.senseT = 5; }
    }).start();
  }

  // ---------- for the map: a small sun and a riddle for every one that is not found yet ----------
  mapMarks() { return this.F.pearls ? IDS.filter(id => !this.S[id]).map(id => { const p = this.spot(id); return { kind: 'pearl', x: p.x, z: p.z, r: 11, name: 'A small sun', sub: PLACES[id].riddle }; }) : []; }

  // ---------- in the nest ----------
  // what E does up here: lay the pearls, listen to an egg, tickle somebody, or read what is written (sky_systems.js asks)
  talker(P) {
    const f = this.F, H = this.H, near = (p, r, y = 3) => Math.hypot(P.x - p.x, P.z - p.z) < r && Math.abs(P.y - p.y) < y, v = (x, y, z) => new V(x, y, z); if (this.filming) return null;
    if (f.pearls && this.bag && near(v(NEST.x, this.nest.gy + 1, NEST.z), 11.8, 4)) { const n = this.bag; return { id: 'nest', name: n > 1 ? 'the ' + n + ' Sunpearls' : 'the Sunpearl', verb: 'Lay down', pos: v(this.mid.x, this.nest.gy + 1.2, this.mid.z), use: () => this.lay() }; }
    if (this.kids && !this.air.length) for (const k of this.kids) if (!k.air && k.mode !== 'tickled' && k.m.root.visible && near(k.pos, 1.9)) return { id: k.id, name: k.name, verb: k.mode === 'sleep' ? 'Stroke' : 'Tickle', pos: v(k.pos.x, k.pos.y + 1.6, k.pos.z), use: () => { this.app.player.yaw = Math.atan2(k.pos.x - P.x, k.pos.z - P.z); if (k.mode === 'sleep') { k.voice('purr'); for (let i = 0; i < 4; i++) this.app.fx.one('heal', k.pos.x + rand(-0.4, 0.4), k.pos.y + 0.7, k.pos.z + rand(-0.4, 0.4), 0, 1, 0, { life: 1.2, col: [3, 1.4, 2] }); } else { k.tickle(); this.app.player.cheerT = 0.8; } } };
    if (f.nimbus && !f.hatched) for (const e of this.nest.eggs) if (near(e, 3.0 * e.s, 4)) return { id: 'egg', name: 'the egg', verb: 'Listen to', pos: v(e.x, e.y + 2, e.z), use: () => this.listen(e) };
    // things to read
    const L = H.dock.log; if (near(L, 2.1)) return { id: 'docklog', name: 'the harbour log', verb: 'Read', pos: v(L.x, L.y + 1, L.z) }; if (near(H.fall.pearl, 4.4)) return { id: 'cavepic', name: 'the painting', verb: 'Look at', pos: H.fall.S.w(0, 4.2, -5.4), cam: () => [H.fall.S.w(1.4, 3.0, 3.8), H.fall.S.w(0, 3.7, -5.5)] };
    if (P.y > 560) for (const s of H.hall.nests) if (near(s.stone, 2.3)) return { id: 'wind_' + s.id, name: 'the name stone', verb: 'Read', pos: v(s.stone.x, s.stone.y + 1.4, s.stone.z) };
    const q = H.rest.head(9.4, 0, 0); if (near(q, 5.6, 5)) return { id: 'olddragon', name: 'the old dragon', verb: 'Look at', pos: H.rest.head(4, 0, 4), cam: () => [H.rest.head(19, 5.4, 3.4), H.rest.head(4, 0, 4)] }; return null;
  }
  listen(e) { const n = this.laid; this.app.player.yaw = Math.atan2(e.x - this.app.player.pos.x, e.z - this.app.player.pos.z); if (this.t - (this.liT || -9) < 1.4) return; this.liT = this.t; e.rock = 0.5 + n * 0.12; e.glow = 0.8; this.app.bus.emit('eggKnock', { at: { x: e.x, y: e.y + 1, z: e.z }, pitch: n }); this.say(['<i>Tock.</i> ...Somebody is in there, and somebody is cold.', '<i>Tock. Tock.</i> That was a tail.', '<i>Tock tock.</i> It has turned round to face you.', '<i>Tock tock tock!</i> It knocks back when you knock.', 'It hums. It is trying to hum <b>the song</b>.'][Math.min(4, n)]); }
  // the pearls fly out of the bag, one after another, to their places round the eggs
  lay() {
    const app = this.app, P = app.player, N = this.nest, m = this.mid, o = new V(OUT[0], 0, OUT[1]), sd = new V(OUT[1], 0, -OUT[0]), L = IDS.filter(id => this.S[id] === 1), n0 = this.laid, total = n0 + L.length, hatch = !this.F.hatched && total >= NEED, d = 1.7 + L.length * 0.55 + 1.6; if (!L.length) return; this.filming = true; const st = m.clone().addScaledVector(o, 5.6).addScaledVector(sd, -3.9); P.vel.set(0, 0, 0); P.place(st.x, st.z, Math.atan2(m.x - st.x, m.z - st.z)); P.pose = { h0: new V(-0.3, 0.62, 0.42), h1: new V(0.3, 0.62, 0.42), lean: 0.08 };
    L.forEach((id, i) => { const p = this.P[id], to = this.slots[n0 + i]; this.air.push({ p, t: -0.7 - i * 0.55, dur: 1.15, at: (k, out) => { const e = k * k * (3 - 2 * k), h = new V(P.pos.x + Math.sin(P.yaw) * 0.6, P.pos.y + 0.9, P.pos.z + Math.cos(P.yaw) * 0.6); out.lerpVectors(h, to, e); out.y += Math.sin(k * Math.PI) * 2.6; return smooth(0, 0.2, k); }, end: () => { p.set(to).show(true); p.k = 2.6; this.S[id] = 2; app.prog.items.sunpearl = Math.max(0, (app.prog.items.sunpearl || 0) - 1); this.eggs(); for (const e of N.eggs) if (!e.open) { e.glow = 1.4; e.rock = 0.7 + this.laid * 0.1; } app.bus.emit('pearlLay', { n: this.laid }); app.fx.ring('gold', to.x, to.y - 0.3, to.z, 0.5, 18, 2.4, { vy: 0.8 }); } }); });
    const say = { 1: 'The shell turns from cold blue to something like <b>rose</b>.', 2: 'Inside, somebody turns over.', 3: '<i>Tock. Tock tock.</i>', 4: 'A shadow with very big feet moves across the shell.', 5: 'Five small suns in one nest.', 6: 'The little ones roll it about. It does not mind.', 7: 'All seven. It is almost too bright to look at.' }[total];
    const film = new Cinema(app, {
      mood: 'quiet', noSkip: hatch, skipAfter: 0.6, shots: [{ dur: d, cam: k => { const e = k * k * (3 - 2 * k); return [m.clone().addScaledVector(o, 9.4 - e * 1.4).addScaledVector(sd, 3.4 - e * 1.6).add(new V(0, 4.0 - e * 0.5, 0)), m.clone().add(new V(0, 1.3, 0))]; }, fov: 48, blendIn: 0.7 }], update: dt => { for (const id of IDS) this.P[id].k = damp(this.P[id].k, 1, 2, dt); },
      captions: [{ at: 1.7 + L.length * 0.4, until: d - 0.1, text: say }],
      onEnd: () => { for (const A of this.air) { A.done = true; A.p.g.scale.setScalar(1); A.end(); } this.air = []; P.pose = null; this.filming = false; for (const id of IDS) this.P[id].k = 1; if (hatch) { hatchFilm(this); return; } app.cam.yaw = P.yaw + Math.PI; app.cam.snap(P.pos, app.cam.yaw); this.tidy(); if (!this.F.hatched) { const left = NEED - this.laid; this.say(left > 0 ? `<b>${this.laid} of ${NEED}</b> by the eggs. ${left === 1 ? 'One more would do it!' : left + ' more should be enough.'}` : ''); } }
    }).start(); return film;
  }
}
const _col = new THREE.Color(), _q = new THREE.Quaternion();
const out = (d, o = 0) => [NEST.x + OUT[0] * d + OUT[1] * o, NEST.z + OUT[1] * d - OUT[0] * o];
// how close the way from a to b comes to p
function segDist(a, b, p) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = x * x + y * y + z * z, k = l > 1e-6 ? clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / l, 0, 1) : 0; return Math.hypot(a.x + x * k - p.x, a.y + y * k - p.y, a.z + z * k - p.z); }
