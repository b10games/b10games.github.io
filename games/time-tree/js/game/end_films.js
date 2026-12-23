// The films of the last evening: the Green Door finds out that there is a year behind the last one, Sprig sees the still
// sea for the first time, and the three moments go on from where he stopped them.
import { THREE, clamp, lerp, smooth, worldMat, TAU } from '../core/engine.js';
import { Cinema, titleCard } from './cinema.js';
import { endSun } from '../world/sky.js';
import * as T from '../world/end_terrain.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

// ---------- a strip of cloth that pulls towards something (Orin's half of the ribbon) ----------
export class Streamer {
  constructor(scene, o = {}) {
    const n = this.n = o.n || 22; this.len = o.len || 1.1; this.w = o.w || 0.1; this.t = 0; this.k = 0; this.P = new Float32Array((n + 1) * 6); const I = []; for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(this.P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
    this.m = new THREE.Mesh(g, worldMat({ color: o.color || '#4f9dff', double: true, wrap: 0.8, rim: 1.6, emissive: o.color || '#2f6fd8', ei: 0.35 })); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.s = v3(0, 1, 0); this.u = v3(0, 1, 0); this.p = v3(0, 0, 0);
  }
  // from: where it is tied; dir: which way it pulls (length 1); k: how hard (0 hangs down .. 1 stands straight out)
  update(dt, from, dir, k = 1) {
    this.t += dt; const t = this.t, n = this.n, P = this.P; let q = 0; this.s.crossVectors(dir, this.u); if (this.s.lengthSq() < 1e-4) this.s.set(1, 0, 0); this.s.normalize();
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = Math.sin(u * 7 - t * 11) * 0.09 * u * (1.2 - k * 0.5), b = Math.sin(u * 5 - t * 7.4 + 1) * 0.07 * u, L = this.len * u; this.p.copy(from).addScaledVector(dir, L * (0.25 + 0.75 * k)).addScaledVector(this.s, a); this.p.y += b - (1 - k) * L * 0.8; const tw = Math.sin(u * 4 - t * 5) * 0.6, w = this.w * 0.5 * (i === n ? 0.7 : 1);
      for (const s of [-1, 1]) { P[q++] = this.p.x + this.s.x * Math.sin(tw) * w * s; P[q++] = this.p.y + Math.cos(tw) * w * s + (i === n ? s * 0.03 : 0); P[q++] = this.p.z + this.s.z * Math.sin(tw) * w * s; }
    }
    this.g.attributes.position.needsUpdate = true;
  }
  dispose() { this.m.removeFromParent(); this.g.dispose(); }
}

// ---------- the Door finds out ----------
export function lastDoorFilm(app) {
  if (app.director) return; const P = app.player, D = app.era.portal, c = D.centre.clone(), f = D.front, side = v3(Math.cos(D.face), 0, -Math.sin(D.face)), st = v3(D.x + f.x * 8.6, 0, D.z + f.z * 8.6), F = app.prog.flags, E = P.band.ends;
  P.place(st.x, st.z, D.face + Math.PI); app.combat.clear(); const p = P.pos.clone(), y0 = p.y, at = (a, b, y) => p.clone().addScaledVector(f, a).addScaledVector(side, b).add(v3(0, y, 0)), arm = { h0: v3(-0.44, 0.5, -0.16), h1: v3(0.3, 0.6, 0.3), f0: v3(-0.17, 0.065, -0.16), f1: v3(0.17, 0.065, 0.2), lean: 0 }, lift = c.y - p.y; let gold = F.lastOpen ? 1 : 0, wind = 0, tug = 0, n = 0;
  const done = () => { F.lastOpen = 1; D.gold(1); }, TUGS = [0.95, 1.75, 2.45];
  new Cinema(app, {
    mood: 'tunnel', skipAfter: 1.4,
    shots: [
      { dur: 3.5, from: [at(-2.5, 1.25, 1.2), at(-0.35, 0.25, 0.85)], to: [at(-3.0, 0.8, 0.95), at(-0.6, 0.18, 0.88)] },
      { dur: 4.7, from: [at(3.9, 1.5, 1.75), c.clone().add(v3(0, 1.85 - lift, 0))], to: [at(6.0, 2.2, 2.3), c.clone().add(v3(0, 2.5 - lift, 0))] },
      { dur: 4.2, from: [c.clone().addScaledVector(f, 9).addScaledVector(side, -3).add(v3(0, -0.6, 0)), c], to: [c.clone().addScaledVector(f, 6.4).add(v3(0, 0.1, 0)), c] }
    ],
    captions: [{ at: 0.5, until: 3.4, text: 'There is no wind. But the ribbon <b>pulls</b>.' }, { at: 4.0, until: 7.6, text: 'Somewhere behind the last year of all, somebody is wearing its other half.' }],
    events: [
      { at: 0.1, fn: () => { app.bus.emit('lastDoor', { s: 'pull', p: p.clone() }); } },
      ...TUGS.map((t, i) => ({ at: t, fn: () => { tug = 1; n++; P.rig.kick(0.16); app.bus.emit('lastDoor', { s: 'tug', p: P.pos.clone(), i }); app.fx.burst('dust', P.pos.x, P.pos.y + 0.05, P.pos.z, 4, 0.9, { up: 0.2, scale: 0.6 }); } })),
      { at: 3.7, fn: () => { gold = 1; app.bus.emit('lastDoor', { s: 'turn', p: c.clone() }); app.cam.shake(0.3); } },
      { at: 5.5, fn: () => { app.fx.burst('gold', c.x + f.x, c.y, c.z + f.z, 50, 5, { up: 0.8 }); } },
      { at: 8.1, must: true, fn: (film, skipped) => { done(); if (!skipped) { titleCard('THE DOOR REMEMBERS', 'BEHIND THE LAST YEAR', 'a door without a number', 3900, 'gold low'); app.bus.emit('lastDoor', { s: 'open', p: c.clone() }); } } }
    ],
    update: (dt, t) => {
      // the ends of the ribbon reach for the Door, and Sprig's arm goes with them, one tug at a time
      const k = smooth(0.15, 0.9, t), h = tug * tug; tug = Math.max(0, tug - dt * 2.6); wind = damp1(wind, gold, 0.9, dt); D.gold(wind); app.ribbonPull = { p: c, k }; E.k = 1 + smooth(0.4, 3.4, t) * 0.95;
      P.pose = arm; arm.h1.set(lerp(0.42, 0.37, k), lerp(0.42, 0.9, k) + h * 0.08, lerp(0.05, 0.4, k) + h * 0.14); arm.lean = lerp(0, -0.22, k) + h * 0.5; const x = 0.17 * (n - tug); P.pos.set(p.x - f.x * x, y0 + h * 0.03, p.z - f.z * x);
      if (Math.random() < dt * 26 * (0.15 + wind)) { const a = Math.random() * TAU, r = 1 + Math.random() * 2.4; app.fx.one(Math.random() < 0.5 ? 'leaf' : 'gold', c.x + side.x * Math.cos(a) * r, c.y + Math.sin(a) * r, c.z + side.z * Math.cos(a) * r, f.x * (1 + Math.random() * 3) * wind, Math.random(), f.z * (1 + Math.random() * 3) * wind, { col: [2.2, 1.3, 0.45], life: 2.4, scale: 1.1, range: 300 }); }
    },
    onEnd: () => { P.pose = null; E.k = 1; P.place(P.pos.x, P.pos.z, P.yaw); done(); app.goldDoor(); app.quests.refresh(); app.save(); }
  }).start();
}
const damp1 = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

// ---------- the still sea, seen for the first time ----------
export function arrivalFilm(app, E, onEnd) {
  const P = app.player, s = E.spawn, R = T.RING, tree = v3(T.TREE.x, 0, T.TREE.z), I = T.ISLE.kite, a = Math.atan2(I.x - R.x, I.z - R.z), at = (r, y, da = 0) => v3(R.x + Math.sin(a + da) * r, y, R.z + Math.cos(a + da) * r), K = E.moments.kite, M = E.moments.moss;
  new Cinema(app, {
    mood: 'evening', skipAfter: 1.2,
    shots: [
      { dur: 5.2, ease: x => x * x * (3 - 2 * x), from: [v3(s.x + 1.5, P.pos.y + 1.0, s.z + 3.5), v3(s.x - 0.4, P.pos.y + 1.6, s.z - 30)], to: [v3(s.x - 3.6, 11, s.z + 4.4), tree.clone().add(v3(0, 30, 0))] },
      { dur: 4.4, from: [M.w(1.6, 2.2, 13.5), M.w(-0.4, 1.7, 2)], to: [M.w(0.2, 1.8, 10.4), M.w(-0.6, 1.7, 3.6)] },
      { dur: 3.8, from: [K.w(-3.2, 1.7, 9.4), K.w(2.4, 3.2, 1)], to: [K.w(-1.4, 1.9, 7.6), K.w(3.0, 3.6, 1)] },
      { dur: 7.0, from: [at(168, 6, 0.28), at(122, 9, 0.02)], to: [at(150, 15, -0.12), at(100, 22, -0.5)] }
    ],
    captions: [
      { at: 0.9, until: 5.0, text: 'Behind the last year there is an evening that <b>never ends</b>.' },
      { at: 5.6, until: 9.4, text: 'Somebody has stopped it. Everything in it. One breath before it could be over.' },
      { at: 13.8, until: 20.1, cls: 'whisper', text: '"Go home, little one. Nothing here is ever finished. <b>That is why it is safe.</b>"' }
    ],
    events: [{ at: 13.45, fn: () => app.bus.emit('kingSays', { k: 0 }) }],
    onEnd: () => { app.cam.snap(P.pos, P.yaw + Math.PI); if (onEnd) onEnd(); }
  }).start();
}

// ---------- a moment goes on ----------
// (positions in the scene's own space: x to the right, z towards the shore where Sprig stands; t = seconds into the moment)
const SHOTS = {
  moss: [[3.1, [0.95, 1.6, 7.5], [-0.6, 1.8, 4.3], [0.55, 1.45, 6.7], [-0.7, 1.35, 4.3]], [3.9, [1.7, 1.9, 11.2], [-0.4, 1.35, 3], [0.9, 2.2, 12.6], [-0.3, 1.45, 2.4]], [6.2, [-3.6, 2.6, 15], [0, 1.8, 1], [1.4, 6.6, 25], [0, 4.6, 0]]],
  kite: [[2.5, [-4, 1.8, 7], [3.4, 5.6, 1], [-3.2, 1.7, 6.6], [4.6, 2.6, 1.4]], [2.1, [4.0, 1.5, 5.6], [5.8, 1.1, 1.6], [4.4, 1.35, 4.9], [5.9, 0.95, 1.6]], [1.7, [2.1, 1.3, 6.6], [3.6, 0.85, 3.4], [2.3, 1.2, 6.0], [3.7, 0.8, 3.4]], [7.3, [1.0, 2.0, 11.4], [1.5, 1.7, 1.5], [-1.4, 6.4, 24], [0.6, 4.6, 0]]],
  rain: [[2.0, [1.3, 2.0, 11.6], [0.2, 1.8, 0], [1.3, 1.8, 9.8], [0.6, 1.6, 1]], [3.6, [1.3, 1.5, 6.4], [1.2, 1.15, 2.6], [1.3, 1.42, 5.7], [1.2, 1.12, 2.6]], [1.8, [-1.6, 1.7, 3.0], [-5.6, 1.4, -2.2], [-1.9, 1.65, 2.4], [-5.6, 1.4, -2.2]], [6.0, [2.6, 2.2, 11.6], [-0.2, 2.0, 0], [0.6, 6.6, 24], [0, 4.8, 0]]]
};
const SAY = {
  moss: [{ at: 4.7, until: 8.6, text: 'He stopped it <b>before the good part</b>.' }],
  kite: [{ at: 3.2, until: 6.0, text: 'It was <b>the hat</b>. All this time, it was only the hat.' }],
  rain: [{ at: 3.5, until: 6.4, text: 'It was <b>yes</b>.' }]
};
const WHISPER = ['"...What was that sound? Was that... <b>laughing?</b>"', '"Please don\'t. That one was <b>mine</b>."', '"No. No, no, no. It was safe here. <b>It was all safe.</b>"'];
const LEAD = 2.3, FLY = [4.6, 5.6], PAGES = FLY[0] + FLY[1];
// n: how many had been let go before this one
export function momentFilm(app, E, id, n, onEnd) {
  const M = E.moments[id], G = E.pages[id], d = M.desk, P = app.player, sh = SHOTS[id], w = (q) => M.w(q[0], q[1], q[2]), dy = M.gy(d.x, d.z), D = (x, y, z) => M.w(d.x + x, dy - M.y + y, d.z + z), sun = v3(0, 0, 0); endSun(18, sun);
  // where the wall is watched from: outside it, on this moment's side, the sun ahead
  const R = T.RING, a = Math.atan2(M.x - R.x, M.z - R.z), r = R.r[['rain', 'kite', 'moss'].indexOf(id)], at = (q, y, da = 0) => v3(R.x + Math.sin(a + da) * q, y, R.z + Math.cos(a + da) * q); let gone = false;
  // (metres towards the sun, metres to this moment's side of the way there, height)
  const sx = sun.x / Math.hypot(sun.x, sun.z), sz = sun.z / Math.hypot(sun.x, sun.z), sd = Math.sign(-sz * (M.x - R.x) + sx * (M.z - R.z)) || 1, away = (q, b, y) => v3(R.x + sx * q - sz * b * sd, y, R.z + sz * q + sx * b * sd);
  P.vel.set(0, 0, 0); P.yaw = Math.atan2(M.x - P.pos.x, M.z - P.pos.z);
  const pg = LEAD + M.T + 0.2;
  new Cinema(app, {
    mood: 'evening', skipAfter: 1.6,
    shots: [
      { dur: LEAD, from: [D(1.9, 2.5, 2.6), D(-0.1, 1.2, 0)], to: [D(1.3, 2.05, 1.7), D(-0.1, 1.25, 0)] },
      ...sh.map(([dur, p0, l0, p1, l1]) => ({ dur, from: [w(p0), w(l0)], to: [w(p1), w(l1)] })),
      { dur: FLY[0], from: [at(r + 58, 5, 0.1), at(r, 11, -0.02)], to: [at(r + 42, 11, -0.04), at(r - 20, 26, -0.1)] },
      // (and after them, under the Tree, as far as the sun)
      { dur: FLY[1], from: [away(-30, 62, 5), away(120, 6, 24)], to: [away(4, 66, 15), away(150, -6, 44)] }
    ],
    captions: [...SAY[id].map(q => ({ ...q, at: q.at + LEAD, until: q.until + LEAD })), { at: pg + 1.6, until: pg + PAGES - 0.4, cls: 'whisper', text: WHISPER[Math.min(2, n)] }],
    events: [
      { at: 0.35, fn: () => { app.bus.emit('letGo', { id, p: D(0, 1.2, 0) }); const p = D(0, 1.25, 0); app.fx.burst('gold', p.x, p.y, p.z, 26, 1.6, { up: 1.6 }); } },
      { at: LEAD - 0.1, fn: () => M.go() },
      { at: LEAD + M.T + 0.1, must: true, fn: (f, skipped) => { if (skipped) { if (M.state !== 'gone') M.set('gone'); G.set(false); } else { if (M.state !== 'gone') M.set('gone'); G.go(M.x, M.z); app.bus.emit('pagesFly', { id, p: at(r, 10) }); } gone = true; } },
      { at: pg + 1.4, fn: () => app.bus.emit('kingSays', { k: n + 1 }) }
    ],
    // (where the kite flies there has to be a wind)
    update: (dt, t) => { E.wind = damp1(E.wind, id === 'kite' && t > LEAD - 0.1 && !gone ? 1 : 0, id === 'kite' && !gone ? 6 : 1.4, dt); },
    onEnd: (skipped) => { E.wind = 0; app.cam.snap(P.pos, P.yaw + Math.PI); if (onEnd) onEnd(skipped); }
  }).start();
}
