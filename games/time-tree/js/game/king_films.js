// The films of the last fight: he looks up from his book, he shuts it, somebody hears a whistle after all, he lets the book
// fall, and he is on his knees. And the words he says while the two of them are fighting (say).
import { THREE, clamp, lerp, damp, smooth, ease, TAU, rand } from '../core/engine.js';
import { Cinema, titleCard } from './cinema.js';
import { inkOf, inkBurst, inkToGold } from '../world/ink.js';
import * as T from '../world/end_terrain.js';
import { KNEES } from '../actors/king_boss.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), $ = (id) => document.getElementById(id);

// ---------- words in the middle of a fight ----------
let sayT = 0;
export function say(app, html, sec = 3) { const el = $('caption'); if (!el || (app.director && app.director.film)) return; if (!html) { el.classList.remove('on'); sayT = 0; return; } el.innerHTML = html; el.className = 'on story'; sayT = sec; }
export function sayTick(app, dt) { if (sayT > 0 && (sayT -= dt) <= 0 && !(app.director && app.director.film)) { sayT = 0; const el = $('caption'); if (el) el.classList.remove('on'); } }
export const sayEnd = (app) => say(app, '');

// a place seen from the King: a metres in front of him, b to his left, y up from the floor
const near = (K) => (a, b, y) => { const s = Math.sin(K.yaw), c = Math.cos(K.yaw); return v3(K.pos.x + s * a + c * b, K.gy + y, K.pos.z + c * a - s * b); };
const look = (P, x, z) => Math.atan2(x - P.pos.x, z - P.pos.z);
function begin(K) { const app = K.app, P = app.player; say(app, ''); P.vel.set(0, 0, 0); P.lock = 0; P.slowT = 0; if (P.scrib && !P.scrib.L.dead) P.scrib.T = 0; P.pose = null; K.go('film'); app.hud.boss(null); K.barOn = false; return P; }
function over(K) { const P = K.app.player; K.filmPose = null; P.pose = null; P.forceMode = null; P.lock = 0; K.app.cam.snap(P.pos, K.app.cam.yaw); }
// which way the camera of the game looks afterwards: at him
const behind = (K) => { const P = K.app.player; P.yaw = look(P, K.pos.x, K.pos.z); K.app.cam.yaw = P.yaw + PI; K.app.cam.pitch = 0.2; };

// ---------- 1. somebody has come into the court ----------
export function meetFilm(K) {
  const app = K.app, P = begin(K), C = K.C, s = C.seats[3], bus = app.bus, sit = { sit: 1, lx: 0.95, lz: 0.08, lh: 0.4, rx: 1.0, rz: 0.12, rh: 0.3, headP: 0.38, lean: 0.06 }; K.warm();
  // Sprig stops where they stand, and looks up at the high seat
  const px = clamp(P.pos.x, C.x - 7, C.x + 7), pz = clamp(P.pos.z, C.z + 4, C.z + 22); P.place(px, pz, look({ pos: { x: px, z: pz } }, s.x, s.z)); const p = P.pos.clone(), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), a = K.gy + K.alt, kz = clamp(p.z - 11.5, C.z - 9, C.z + 5); let up = 0, down = 0;
  K.filmPose = (Q, dt = 1 / 60) => {
    const t = film.t; Object.assign(K.w, sit); K.rate = 4; K.w.headP = lerp(0.38, 0.12, smooth(4.0, 5.2, t)); if (t > 2.4) { K.penOn = false; if (t < 9) K.quillAt = { p: v3(s.x + 1.9, a + 2.9 + Math.sin(t * 1.4) * 0.05, s.z + 1.5), d: v3(0.35, 1, 0.1).normalize(), k: 6 }; } if (t < 8.6) K.seat();
    else { // up out of the seat, and down to the middle of the court
      up = smooth(8.7, 11.2, t); down = smooth(12.2, 15.6, t); K.w.sit = 1 - up; Object.assign(K.w, { lx: lerp(0.95, 0.35, up), lz: lerp(0.08, 1.2, up), rx: lerp(1, 0.35, up), rz: lerp(0.12, 1.2, up), lh: lerp(0.4, -0.3, up), rh: lerp(0.3, -0.3, up), headP: -0.05, ruffle: up * 0.5, lean: 0 }); K.alt = lerp(s.y - 0.36 - K.gy, 3.2, up) * (1 - down); K.pos.set(s.x, 0, lerp(s.z + 0.25 + up * 2.2, kz, down)); if (down > 0) { K.w.lz = K.w.rz = lerp(1.2, 0.5, down); }
    }
  };
  const seat = v3(s.x, a, s.z), film = new Cinema(app, {
    mood: 'evening', skipAfter: 1.4,
    shots: [
      { dur: 3.8, from: [v3(p.x - fx * 3.4 + fz * 0.9, p.y + 1.5, p.z - fz * 3.4 - fx * 0.9), v3(s.x, a + 2.6, s.z)], to: [v3(p.x - fx * 2.6 + fz * 0.8, p.y + 1.75, p.z - fz * 2.6 - fx * 0.8), v3(s.x, a + 3.1, s.z)], fov: 34 },
      { dur: 4.9, from: [seat.clone().add(v3(2.8, 2.7, 9.4)), seat.clone().add(v3(-0.5, 4.0, 0.6))], to: [seat.clone().add(v3(1.5, 3.1, 7.6)), seat.clone().add(v3(-0.4, 4.45, 0.6))], fov: 42 },
      { dur: 3.7, from: [seat.clone().add(v3(-6.5, 1.0, 9.5)), seat.clone().add(v3(0, 3.6, 0.5))], to: [seat.clone().add(v3(-5.2, 1.2, 12.5)), seat.clone().add(v3(0, 6.2, 1.5))] },
      { dur: 4.8, from: [v3(p.x + 7.5, K.gy + 5.2, p.z + 5.5), v3(C.x, K.gy + 9.5, kz - 9)], to: [v3(p.x + 2.7, K.gy + 2.0, p.z + 4.6), v3(C.x - 0.4, K.gy + 6.4, kz)], fov: 50 }
    ],
    captions: [{ at: 4.3, until: 8.6, cls: 'story', text: '"You let them go. The baker\'s morning. The kite. <b>The rain.</b>"' }, { at: 9.0, until: 12.2, cls: 'story', text: '"There is only this evening left."' }, { at: 12.7, until: 16.6, cls: 'story', text: '"I will <b>not</b> let you have it."' }],
    events: [
      { at: 0.1, fn: () => bus.emit('kingScratch', { p: K.pos, on: true }) }, { at: 2.4, fn: () => bus.emit('kingScratch', { p: K.pos, on: false }) }, { at: 3.9, fn: () => bus.emit('kingLook', { p: K.pos }) }, { at: 4.3, fn: () => bus.emit('kingLine', { i: 0 }) }, { at: 9.0, fn: () => bus.emit('kingLine', { i: 1 }) }, { at: 12.7, fn: () => bus.emit('kingLine', { i: 2 }) },
      { at: 8.7, fn: () => { bus.emit('kingStand', { p: K.pos }); K.sheets.burst(s.x, a + 2.6, s.z + 1, 16, 5, { life: 3 }); } }, { at: 9.6, must: true, fn: () => { K.heartAt = 'chest'; bus.emit('kingHeart', { p: K.pos }); } },
      { at: 12.2, must: true, fn: () => { K.setWall(1); bus.emit('kingWall', { p: K.c }); K.bookAt = 'read'; film.mood = 'lastboss'; } },
      { at: 13.3, fn: () => titleCard('KEEPER OF THE LAST EVENING', 'THE DARK KING', 'who was afraid of the end', 3000) }
    ],
    onEnd: () => { app.prog.flags.kingMet = 1; K.penOn = true; K.pos.set(C.x, 0, kz); K.alt = 0; over(K); behind(K); K.begin(); app.save(); }
  });
  film.start();
}

// ---------- 2. he shuts the book ----------
export function bookFilm(K) {
  const app = K.app, P = begin(K), C = K.C, bus = app.bus, G = K.era.guests; K.alt = 0; K.vel.set(0, 0, 0); K.pos.set(C.x, 0, C.z - 8); P.place(C.x + 0.8, C.z + 5, PI); K.yaw = 0; const at = near(K), o = {}; let n = 0;
  K.filmPose = () => { const t = film.t; Object.assign(K.w, { lx: 1.15, lz: 0.05, lh: 0.5, rx: 1.2, rz: 0.12, rh: 0.3, headP: 0.3 }); if (t < 3.4) K.quillAt = { p: at(0.2, -1.9, 2.7 + smooth(1.2, 1.7, t) * 0.7), d: v3(-0.2, 1, 0).normalize(), k: 12 }; if (t < 1.4) K.w.lean = Math.sin(t * 9) * 0.05 * (1 - t / 1.4) - 0.2 * (1 - smooth(0, 1.2, t)); if (t > 1.5) Object.assign(K.w, { lx: 0.35, lz: 0.55, rx: 0.35, rz: 0.3, headP: 0.02 }); if (t > 3.4) { const k = smooth(3.4, 5, t); Object.assign(K.w, { lx: lerp(0.35, 2.3, k), lz: 0.5, rx: lerp(0.35, 2.3, k), rz: 0.5, headP: -0.25 * k, ruffle: 0.5 * k }); } for (const g of Object.values(o)) { g.pos.y = K.gy - 9 * Math.pow(1 - smooth(g.at0, g.at0 + 1.6, t), 2); } };
  const film = new Cinema(app, {
    mood: 'stay', skipAfter: 1.2,
    shots: [
      { dur: 3.3, from: [at(7.8, 2.6, 2.3), at(0, 0, 3.8)], to: [at(6.6, 1.8, 2.7), at(0, 0, 4.0)], fov: 44 },
      { dur: 5.0, from: [v3(C.x + 3.6, K.gy + 1.5, C.z + 9.5), v3(C.x, K.gy + 4.5, C.z - 8)], to: [v3(C.x + 2.6, K.gy + 1.9, C.z + 13), v3(C.x, K.gy + 6, C.z - 9)] }
    ],
    captions: [{ at: 0.5, until: 3.1, cls: 'story', text: '"I do not need the page."' }, { at: 3.7, until: 7.9, cls: 'story', text: '"I know every one of them <b>by heart</b>."' }],
    events: [
      { at: 0.5, fn: () => bus.emit('kingLine', { i: 3 }) }, { at: 3.7, fn: () => bus.emit('kingLine', { i: 4 }) }, { at: 5.6, must: true, fn: () => { film.mood = 'lastboss'; } },
      { at: 1.35, must: true, fn: () => { K.book.want = 0; } }, { at: 1.6, fn: () => { bus.emit('kingShut', { p: K.pos }); const p = K.book.root.position; K.sheets.burst(p.x, p.y, p.z, 14, 5, { life: 2.4 }); film.shake = 0.5; } },
      { at: 3.4, fn: () => { bus.emit('kingCall', { p: K.pos }); for (const [k, x, z, d, ps] of [['stag', -8.5, -4, 0, 'rear', 0.75], ['bird', 9.5, -6, 0.5, 'loom', 0], ['machine', 1.5, -13, 1, 'guard', 0]]) { const g = K.echo.start(k); g.at(C.x + x, K.gy - 9, C.z - 8 + z, Math.atan2(P.pos.x - C.x - x, P.pos.z - C.z + 8 - z) + (k === 'stag' ? 0.8 : 0)); g.root.scale.setScalar(1); g.pose(ps, null, true); g.hot = 0.4; g.at0 = 3.5 + d; o[k] = g; K.echo.pool(g.pos.x, g.pos.z, 3.6, { life: 3.4 }); } } },
      ...[0, 1, 2].map(i => ({ at: 3.9 + i * 0.5, fn: () => { const k = ['stag', 'bird', 'machine'][i]; bus.emit('kingEcho', { k, s: 'up', p: G[k].pos }); } })),
      { at: 7.4, fn: () => { for (const g of Object.values(o)) g.kW = 0; bus.emit('kingSink', { p: K.pos }); } }
    ],
    onEnd: () => { K.echo.stop(); K.book.want = 0; K.book.open = 0; over(K); behind(K); K.begin(); K.cool = 1.2; K.shut = 5; app.save(); }
  });
  film.start();
}

// ---------- 3. a whistle, a long way over the water ----------
const DOOR = T.DOOR, RUN = 33;
export function friendsFilm(K) {
  const app = K.app, P = app.player, C = K.C, bus = app.bus, G = K.era.guests, sea = app.era.sea, F = K.friends_; begin(K); F.bring(); const D = F.has ? F.nim : null, p = P.pos.clone(), st = {}; P.lock = 1;
  // (where each of them stood over Sprig: what is left standing there is only ink, and they are the ones who break it)
  K.echo.statues = []; for (const k in G) { const g = G[k]; if (g.use !== 'echo') { g.wear('echo'); g.root.visible = true; } st[k] = { x: g.pos.x, z: g.pos.z, yaw: g.yaw }; g.k = g.kW = 1; g.ink.uniforms.uK.value = 1; g.pos.y = K.gy; g.root.position.y = K.gy; const m = st[k].m = g.statue(); st[k].u = m.userData.ink.uniforms; K.echo.statues.push(m); g.wear('friend'); g.use = 'friend'; g.show(false); g.use = 'friend'; }
  const RX = C.x + 4, T1 = 2.9, T2 = 6.6, T3 = 8.7, H1 = 9.45, H2 = 11.0, H3 = 12.5, END = 21.4, gone = {}, bind = K.bind || []; let fre = false;
  const crack = (k, col) => { if (gone[k]) return; gone[k] = film.t; const q = st[k]; inkBurst(app.fx, q.x, K.gy + 2.5, q.z, 40, 11); inkToGold(app.fx, q.x, K.gy + 1.5, q.z, 30, 2.4); app.combat.sfx.flash(q.x, K.gy + 3, q.z, col, 8); film.shake = 0.9; bus.emit('kingFriend', { k, s: 'break', p: v3(q.x, K.gy + 2, q.z) }); };
  const free = () => { if (fre) return; fre = true; for (const q of bind) q.s.dispose(); K.bind = null; inkToGold(app.fx, P.pos.x, P.pos.y + 0.6, P.pos.z, 60, 1.2); app.fx.burst('gold', P.pos.x, P.pos.y + 0.8, P.pos.z, 30, 6); if (K.pool) { inkOf(app).drop(K.pool, 1, true); K.pool = null; } P.lock = 0; P.cheerT = 1.4; bus.emit('kingFriend', { k: 'all', s: 'free', p: P.pos }); };
  // where they end up: beside Sprig, turned towards him
  const kx = C.x, kz = C.z - 9, to = Math.atan2(kx - p.x, kz - p.z), sd = (a, b) => [p.x + Math.sin(to) * a + Math.cos(to) * b, p.z + Math.cos(to) * a - Math.sin(to) * b], fin = { stag: sd(-1.5, -6), bird: sd(-3, 7.6), machine: sd(-8, 0.5), dragon: sd(-7, -13) };
  const S = G.stag, B = G.bird, M = G.machine, run = (g, k, x, z, x1, z1) => { g.at(lerp(x, x1, k), 0, lerp(z, z1, k), Math.atan2(x1 - x, z1 - z)); g.pos.y = app.era.groundAt(g.pos.x, g.pos.z); };
  let ripT = 0; K.filmPose = () => {
    const t = film.t, dt = 1 / 60; Object.assign(K.w, { lx: 0.35, lz: 1.3, rx: 0.35, rz: 1.3, lh: -0.4, rh: -0.4, headP: -0.1, ruffle: 0.4 }); if (t > T3) { const k = smooth(H1, H1 + 0.5, t); Object.assign(K.w, { lean: -0.25 * k, headP: -0.2 * k, lz: 1.0, rz: 1.0 }); K.alt = damp(K.alt, 0, 3, dt); if (t > H3 + 1.4) Object.assign(K.w, { lx: 0.8, lz: -0.25, rx: 0.8, rz: -0.25, lh: 0.6, rh: 0.6, lean: 0.1, headP: 0.1, ruffle: 0 }); }
    if (t > T3 - 0.1) { const e = smooth(H1, H1 + 2, t); K.pos.x = lerp(K.pos.x, kx, e * 0.1); K.pos.z = lerp(K.pos.z, kz, e * 0.1); K.yaw = Math.atan2(p.x - K.pos.x, p.z - K.pos.z); }
    if (!fre) for (const q of bind) { q.s.ring(p.x, p.y + q.y, p.z, q.r, { turn: t * q.v + 7, wave: 0.02, tiltX: 0.08 }); q.s.set({ a: 1, hot: 0.4 + 0.2 * Math.sin(t * 3 + q.y * 4) }); }
    for (const k in st) { const u = st[k].u; if (gone[k]) { u.uGold.value = 1; u.uK.value = 1 - smooth(0, 0.75, t - gone[k]); st[k].m.visible = u.uK.value > 0.02; } }
    // over the water, all of them at once
    if (t > T1 && t < T3) {
      const r = (t - T1) * RUN, z = DOOR.z - 6 - r - (t > T2 ? 40 : 0); if (!S.root.visible) { S.pose('run', null, true); S.root.visible = true; B.pose('fly', null, true); B.root.visible = true; M.pose('fall', { lean: 0.5 }, true); M.root.visible = true; for (const g of [S, B, M]) g.root.scale.setScalar(1); if (D) { D.m.root.visible = true; } }
      S.at(RX, Math.max(0, app.era.groundAt(RX, z)), z, PI); B.at(RX + 13, 7.6 + Math.sin(t * 2) * 1.0, z + 12, PI); M.at(RX - 13, 1.6 + Math.sin(t * 3) * 0.3, z + 8, PI); if (D) { if (!st.d) { st.d = 1; D.brain = q => { D.flightPose(q, { spd: RUN, pit: 0, yawRate: 0, sprint: true }); }; } D.pos.set(RX - 3, 14 + Math.sin(t * 1.6) * 1.2, z + 27); D.yaw = PI; }
      if ((ripT -= dt) <= 0) { ripT = 0.13; if (sea && app.era.waterAt(RX, z) === 0) { sea.ring(RX, z, 0.8); } bus.emit('kingFriend', { k: 'stag', s: 'hoof', p: S.pos }); } for (let i = 0; i < 2; i++) { app.fx.one('splash', RX + rand(-1, 1), 0.2, z + rand(0, 2), rand(-3, 3), rand(2, 6), rand(1, 5), { life: 0.6, scale: 1.1, range: 500 }); app.fx.one('gold', RX + rand(-1, 1), rand(0.5, 4), z + rand(0, 3), 0, 0.6, 2, { life: 1, range: 500 }); }
    }
    // through the wall
    if (t >= T3) {
      { const q = st.stag, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, u = (t - H1) / 0.75; if (u < 0) { const k = clamp(1 + u, 0, 1); S.root.visible = u > -1; run(S, k, q.x + ux * 30, q.z + uz * 30, q.x + ux * 1.5, q.z + uz * 1.5); S.pos.y += Math.sin(clamp((k - 0.35) / 0.65, 0, 1) * PI) * 3.6; S.pose(k > 0.35 ? 'leap' : 'run'); } else { const k = smooth(0, 1.9, t - H1); S.at(lerp(q.x + ux * 1.5, fin.stag[0], k), K.gy, lerp(q.z + uz * 1.5, fin.stag[1], k), 0); S.yaw = lerpA(Math.atan2(-ux, -uz), to, smooth(0.6, 1.9, t - H1)); S.pose(k < 0.92 ? 'run' : 'stand', k < 0.92 ? { speed: 7, gallop: 0.4, neckPitch: 0 } : t > H3 + 3 && t < H3 + 4.4 ? { rear: 0.7, flail: 1, neckPitch: -0.2 } : { neckPitch: -0.1 }); if (S.rate) S.rate = 6; } }
      { const q = st.bird, u = (t - H2) / 0.7; if (u < 0) { const k = clamp(1 + u, 0, 1); B.root.visible = u > -1; B.at(lerp(q.x + 9, q.x, k), lerp(K.gy + 32, K.gy + 2.2, k * k), lerp(q.z + 14, q.z, k), Math.atan2(-9, -14)); B.pose('dive', { talon: 1, pitch: 0.4 }); B.rate = 12; } else { const k = smooth(0, 2.2, t - H2); B.at(lerp(q.x, fin.bird[0], k), K.gy + 2.2 * (1 - smooth(0.5, 2.1, t - H2)) + Math.sin(clamp((t - H2) / 2, 0, 1) * PI) * 2, lerp(q.z, fin.bird[1], k), lerpA(Math.atan2(-9, -14), to, smooth(0.2, 1.8, t - H2))); B.rate = 6; B.pose(t < H2 + 1.9 ? 'beat' : 'stand', t < H2 + 1.9 ? {} : { brow: -0.2, crest: 0.9, spreadL: 0.12, spreadR: 0.12 }); } }
      { const q = st.machine, u = (t - H3) / 0.6; if (u < 0) { const k = clamp(1 + u, 0, 1); M.root.visible = u > -1; M.at(lerp(q.x - 6, q.x, k), lerp(K.gy + 50, K.gy, Math.pow(k, 1.5)), lerp(q.z + 6, q.z, k), Math.atan2(p.x - q.x, p.z - q.z)); M.pose('lance'); } else { const k = smooth(0.55, 2.0, t - H3), air = k > 0 && k < 1; M.at(lerp(q.x, fin.machine[0], k), K.gy + Math.sin(k * PI) * 9, lerp(q.z, fin.machine[1], k), lerpA(Math.atan2(p.x - q.x, p.z - q.z), to, smooth(0.6, 1, k))); M.pose(t < H3 + 0.55 ? 'lance' : air ? 'fall' : 'stand', t < H3 + 0.55 ? {} : air ? { lean: 0.15 } : { shieldUp: 1, eye: 1.4, glow: 1.4 }); M.rate = 6; } }
      if (D) { const u = clamp((t - H3 - 0.2) / 2.4, 0, 1); if (u < 1) { const k = 1 - Math.pow(1 - u, 2); D.m.root.visible = u > 0; D.pos.set(lerp(p.x + 30, fin.dragon[0], k), lerp(K.gy + 26, K.gy, k), lerp(p.z + 50, fin.dragon[1], k)); D.yaw = lerpA(PI, to, k); } else if (!st.land) { st.land = 1; D.brain = null; D.place(fin.dragon[0], K.gy, fin.dragon[1], to); D.air = false; D.state = 'idle'; D.look = K.aimAt; } }
    }
    for (const g of [S, B, M]) if (g.root.visible) g.update(dt); if (D && D.m.root.visible) D.update(dt);
    if (fre && t < END - 3) P.yaw = to;
  };
  const w = (x, y, z) => v3(x, y, z), mid = p.clone().add(v3(0, 1, 0)), sv = (a, b, y) => { const [x, z] = sd(a, b); return v3(x, K.gy + y, z); };
  const film = new Cinema(app, {
    mood: 'stay', skipAfter: 1.2,
    shots: [
      { dur: T1, from: [sv(2.9, 1.7, 1.15), mid], to: [sv(3.3, -0.4, 1.5), mid.clone().add(v3(0, 0.1, 0))], fov: 44 },
      { dur: T2 - T1, cam: (k) => { const z = DOOR.z - 6 - k * (T2 - T1) * RUN; return [w(RX + 3.4 - k * 1.2, 1.5 + k * 0.5, z - lerp(26, 12.5, k)), w(RX, 4.6, z)]; }, fov: 54 },
      { dur: T3 - T2, cam: (k) => { const z = DOOR.z - 46 - (T2 - T1) * RUN - k * (T3 - T2) * RUN; return [w(RX - 17 + k * 3, 1.3, z - 5 + k * 9), w(RX, 3.4 + k * 1.2, z + 1)]; }, fov: 50 },
      { dur: H1 + 0.75 - T3, cam: (k) => { const q = st.stag, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return [w(p.x - ux * 7 - uz * 4.6, K.gy + 1.1, p.z - uz * 7 + ux * 4.6), w(q.x + ux * 2, K.gy + 3.6, q.z + uz * 2)]; }, fov: 54 },
      { dur: H2 + 0.6 - H1 - 0.75, cam: (k) => { const q = st.bird, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return [w(p.x - ux * 8 + uz * 4, K.gy + 1.2, p.z - uz * 8 - ux * 4), w(q.x, K.gy + 6.0 - k * 1.5, q.z)]; }, fov: 58 },
      { dur: H3 + 0.8 - H2 - 0.6, cam: (k) => { const q = st.machine, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return [w(p.x - ux * 8.6, K.gy + 1.5, p.z - uz * 8.6), w(q.x, K.gy + 5.2 - k, q.z)]; }, fov: 58 },
      { dur: 1.9, from: [sv(3.4, 1.7, 1.0), mid], to: [sv(4.6, 2.2, 1.5), mid.clone().add(v3(0, 0.6, 0))], fov: 46 },
      { dur: 3.4, cam: (k) => { const e = k * k * (3 - 2 * k); return [sv(lerp(8.2, 7.4, e), lerp(5.2, -3.6, e), lerp(1.3, 1.9, e)), sv(-3, 0.6, 3.5)]; }, fov: 63 },
      { dur: END - H3 - 6.1, from: [sv(-6.2, 2.6, 1.5), sv(8.6, 0.4, 3.1)], to: [sv(-5.2, 1.9, 1.8), sv(8.6, 0.2, 3.3)], fov: 46 }
    ],
    captions: [{ at: 0.5, until: 2.9, cls: 'story', text: '"There is nobody left to hear you."' }, { at: H3 + 3.1, until: H3 + 6.0, cls: 'story', text: 'AEGIS: "The door was still open, small one. <b>You did not shut it behind you.</b>"' }, { at: H3 + 6.2, until: END - 0.2, cls: 'story', text: '"No. You are <b>over</b>. I wrote you down. I wrote you all <b>down</b>!"' }],
    events: [
      { at: 0.4, fn: () => bus.emit('kingLine', { i: 5 }) }, { at: T1 + 0.4, must: true, fn: () => { film.mood = 'lastfriends'; } }, { at: H3 + 6.2, fn: () => bus.emit('kingLine', { i: 6 }) },
      { at: 2.0, fn: () => bus.emit('kingFriend', { k: 'all', s: 'answer', p: v3(DOOR.x, 3, DOOR.z) }) }, { at: T1, fn: () => { app.era.portal && app.fx.burst('gold', DOOR.x, 4, DOOR.z - 2, 60, 9, { range: 600 }); } }, { at: T2 + 0.9, fn: () => bus.emit('kingFriend', { k: 'stag', s: 'cry', p: S.pos }) }, { at: T2 + 1.5, fn: () => bus.emit('kingFriend', { k: 'bird', s: 'cry', p: B.pos }) },
      { at: H1, fn: () => crack('stag', '#ffe28a') }, { at: H2, fn: () => crack('bird', '#8fe0ff') }, { at: H3, fn: () => crack('machine', '#5af0ff') }, { at: H3 + 1.15, must: true, fn: () => free() }, { at: H3 + 2.7, fn: () => bus.emit('kingFriend', { k: 'all', s: 'stand', p: P.pos }) }, { at: H3 + 6.2, fn: () => bus.emit('kingHurt', { p: K.pos }) }
    ],
    onEnd: () => {
      free(); K.S.friends = 1; K.echo.stop(); for (const k in G) G[k].show(false); if (D) D.m.root.visible = false; K.alt = 0; K.pos.set(kx, 0, kz); K.vel.set(0, 0, 0); P.hp = P.maxHp; over(K); behind(K); K.dress(); K.book.want = 0; K.broken('SHAKEN!', 3.4); K.app.combat.boss = K; F.cd = 0.5; app.save();
      app.hud.toast('<b>H</b> &nbsp;Call a friend. They can hear you now.', '#ffe2a0'); }
  });
  film.start();
}
const lerpA = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * k; };

// ---------- 4. he lets the book fall ----------
export function heartFilm(K) {
  const app = K.app, P = begin(K), C = K.C, bus = app.bus; K.alt = 0; K.vel.set(0, 0, 0); K.pos.set(C.x + 1.4, 0, C.z + 3.6); K.yaw = 0; P.place(C.x + 2.2, C.z + 14, PI); K.friends_.stop(); const at = near(K), b0 = v3(0, 0, 0), q0 = new THREE.Quaternion(), F = K.fallen = { x: C.x + 3.9, z: C.z + 4.4, a: 0.5 }, q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, F.a, 0)); let fell = false, land = false;
  K.filmPose = () => {
    const t = film.t; Object.assign(K.w, { lx: 0.35, lz: 0.4, rx: 0.3, rz: 0.2, headP: 0.35, lean: 0.12 }); if (t > 4.2) { const k = smooth(4.3, 5.8, t); Object.assign(K.w, { lx: lerp(0.35, 1.05, k), lz: lerp(0.4, -0.34, k), lh: 0.6 * k, rx: lerp(0.3, 1.05, k), rz: lerp(0.2, -0.34, k), rh: 0.6 * k, headP: 0.3, lean: 0.05 }); }
    // the book: out of his hand, turning over once, and open on the floor
    if (t > 1.0 && t < 4 && !land) { const b = K.book.root; if (!fell) { fell = true; b0.copy(b.position); q0.copy(b.quaternion); K.bookAt = 'free'; K.book.want = 1; } const k = clamp((t - 1.0) / 0.8, 0, 1); b.position.set(lerp(b0.x, F.x, k), lerp(b0.y, K.gy + 0.09, k * k), lerp(b0.z, F.z, k)); b.quaternion.slerpQuaternions(q0, q1, smooth(0, 1, k)); if (k >= 1) { land = true; K.bookAt = 'floor'; bus.emit('kingDrop', { p: b.position }); K.sheets.burst(F.x, K.gy + 0.4, F.z, 16, 4, { life: 4 }); film.shake = 0.4; } }
  };
  const film = new Cinema(app, {
    mood: 'alone', skipAfter: 1.2,
    shots: [
      { dur: 4.2, from: [v3(F.x + 3.4, K.gy + 0.8, F.z + 6.2), at(0, 0.5, 3.7)], to: [v3(F.x + 2.6, K.gy + 1.0, F.z + 5.4), at(0, 0.4, 3.9)], fov: 50 },
      { dur: 3.4, from: [at(7.6, -2.4, 2.7), at(0, 0, 3.7)], to: [at(6.2, -1.6, 3.0), at(0, 0, 3.8)], fov: 42 },
      { dur: 4.2, from: [v3(C.x - 9, K.gy + 13, C.z + 21), v3(C.x, K.gy - 1.5, C.z + 2)], to: [v3(C.x - 4, K.gy + 9, C.z + 25), v3(C.x, K.gy - 0.5, C.z + 3)] }
    ],
    captions: [{ at: 0.3, until: 2.1, cls: 'story', text: '"I called too, once."' }, { at: 2.3, until: 4.1, cls: 'story', text: '"<b>Nobody came.</b>"' }, { at: 4.7, until: 7.5, cls: 'story', text: '"This is all I have left."' }],
    events: [
      { at: 0.3, fn: () => bus.emit('kingLine', { i: 7 }) }, { at: 2.3, fn: () => bus.emit('kingLine', { i: 8 }) }, { at: 4.8, fn: () => bus.emit('kingLine', { i: 9 }) },
      { at: 4.4, must: true, fn: () => { K.heartAt = 'hands'; bus.emit('kingHeart', { p: K.pos }); } }, { at: 7.7, must: true, fn: () => { K.hands.start(); film.mood = 'lasthold'; } }, { at: 8.3, fn: () => { titleCard('THE CLOCK IS MOVING', 'ONE MINUTE TO TWELVE', '', 2600, 'gold low'); } }, { at: 9.2, must: true, fn: () => K.keepers.rise(0) }
    ],
    onEnd: () => { K.bookAt = 'floor'; K.book.want = 1; over(K); behind(K); K.go('hover'); K.cool = 1.4; K.heartAt = 'hands'; K.hands.start(); if (!K.keepers.L.length) K.keepers.rise(0); bus.emit('bossStart', { id: 'king' }); app.save(); }
  });
  film.start();
}

// ---------- 5. on his knees ----------
export function kneesFilm(K) {
  const app = K.app, P = begin(K), C = K.C, bus = app.bus, k0 = K.pos.clone(), kz = C.z + KNEES; K.friends_.stop(); K.keepers.clear(true); K.hands.home(); K.alt = 0; K.vel.set(0, 0, 0); K.setWall(0); K.heartAt = 'hands'; K.end.make(); bus.emit('kingFall', { p: K.pos }); P.place(C.x + 0.7, kz + 4.4, PI); K.yaw = 0; let drop = 0;
  K.filmPose = () => {
    const t = film.t, k = smooth(0.2, 1.7, t); K.pos.set(lerp(k0.x, C.x, k), 0, lerp(k0.z, kz, k)); Object.assign(K.w, { lx: 1.0, lz: -0.42, lh: 0.9, rx: 1.0, rz: -0.42, rh: 0.9, lean: lerp(-0.3, 0.42, k), headP: lerp(-0.3, 0.6, k), sink: 1.5 * smooth(0.6, 1.7, t), flare: 0.4 * k, lid: 0.4 * k, ruffle: 0.6 * (1 - k) }); K.rate = 5;
    // the wall of writing comes down like rain, and it is light before it lands
    if (t < 4.4 && (drop += 1) % 2 === 0) for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r = rand(6, 31); app.fx.one(i ? 'gold' : 'magic', C.x + Math.sin(a) * r, K.gy + rand(2, 8), C.z + Math.cos(a) * r, 0, rand(-2, -0.4), 0, { life: rand(1, 2), range: 200 }); }
  };
  const at = (a, b, y) => v3(C.x + b, K.gy + y, kz + a), film = new Cinema(app, {
    mood: 'solo', skipAfter: 1.4,
    shots: [
      { dur: 3.6, from: [at(11, 6.5, 4.2), at(0, 0, 3)], to: [at(9, 5, 2.4), at(0, 0, 2.2)] },
      { dur: 4.6, from: [at(8.2, -2.8, 1.5), at(0.6, 0, 2.5)], to: [at(6.8, -2.0, 1.7), at(0.7, 0, 2.5)], fov: 40 },
      { dur: 3.6, from: [at(2.9, 7.2, 1.7), at(2.5, 0.3, 1.9)], to: [at(2.7, 5.8, 1.55), at(2.4, 0.3, 1.9)], fov: 44 }
    ],
    captions: [{ at: 3.8, until: 8.0, cls: 'story', text: '"Take it, then. You will have to <b>take</b> it. I do not know how to let go."' }],
    events: [{ at: 3.7, fn: () => bus.emit('kingLine', { i: 10 }) }, { at: 1.5, fn: () => { bus.emit('kingKnees', { p: K.pos }); film.shake = 0.5; app.fx.ring('dust', K.pos.x, K.gy + 0.2, K.pos.z, 1, 20, 5, { vy: 0.4 }); } }, { at: 8.3, fn: () => bus.emit('lastDoor', { s: 'pull', p: P.pos.clone() }) }],
    onEnd: () => { K.awake = false; if (app.combat.boss === K) app.combat.boss = null; app.hud.boss(null); K.toKnees(); K.hp = 0; over(K); behind(K); app.quests.refresh && app.quests.refresh(); app.save(); app.hud.toast('No weapon can do this part.', '#e6c8ff'); }
  });
  film.start();
}
