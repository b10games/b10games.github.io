// What the Dark King does: every state he can be in is one function here, called each frame with him, the time step and how
// long he has been in it. A state that is `safe` is one no blow can reach him in. PICKS says what he may choose in each part
// of the fight, and how gladly (d: how far away Sprig is).
import { THREE, clamp, lerp, damp, wrapAngle, smooth, TAU, rand } from '../core/engine.js';
import { inkOf, Script, inkBurst, runRing } from '../world/ink.js';
import { lob } from './inkling.js';
import { friendsFilm } from '../game/king_films.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V(), _b = new V(), _c = new V();
export const POSE = {
  sit: { sit: 1, lx: 0.95, lz: 0.08, lh: 0.4, rx: 1.0, rz: 0.12, rh: 0.3, headP: 0.38, lean: 0.06 },
  read: { lx: 1.15, lz: 0.05, lh: 0.5, rx: 1.2, rz: 0.12, rh: 0.3, headP: 0.24 }, side: { lx: 0.35, lz: 0.55, lh: 0.3, rx: 0.35, rz: 0.3, headP: 0.05 }, hold: { lx: 1.05, lz: -0.34, lh: 0.6, rx: 1.05, rz: -0.34, rh: 0.6, headP: 0.22, lean: 0.05 },
  tired: { lx: 0.25, lz: 0.1, rx: 0.3, rz: 0.12, headP: 0.5, lean: 0.2, lid: 0.5 }, hurt: { lx: 0.5, lz: 1.0, rx: 0.4, rz: 1.1, lh: -0.4, rh: -0.4, headP: -0.4, lean: -0.38, ruffle: 0.7 }, kneel: { sink: 1.45, flare: 0.42, lean: 0.35, lx: 0.95, lz: 0.05, rx: 1.05, rz: 0.1, rh: 0.25, headP: 0.35 },
  open: { sink: 1.35, flare: 0.4, lean: 0.42, lx: 1.0, lz: -0.42, lh: 0.9, rx: 1.0, rz: -0.42, rh: 0.9, headP: 0.55, lid: 0.45 }, spread: { lx: 0.35, lz: 1.5, rx: 0.35, rz: 1.5, lh: -0.4, rh: -0.4, headP: -0.2, ruffle: 0.5 }, call: { lx: 2.3, lz: 0.5, rx: 2.3, rz: 0.5, lh: -0.3, rh: -0.3, headP: -0.3, ruffle: 0.4 },
  raise: { rx: 2.75, rz: 0.2, rh: -0.3, headP: -0.12, lean: -0.08 }, slam: { rx: 0.75, rz: 0.1, rh: 0.1, lean: 0.3, headP: 0.2 }, wrap: { lx: 0.95, lz: -0.6, lh: 0.8, rx: 0.95, rz: -0.6, rh: 0.8, headP: 0.4, lean: 0.12 }
};
const fast = K => (K.phase >= 3 ? 0.86 : K.phase === 2 ? 0.93 : 1), stand = K => (K.phase === 1 ? POSE.read : K.phase === 2 ? POSE.side : POSE.hold), as = (K, ...P) => { for (const p of P) Object.assign(K.w, p); return K.w; };
const still = (K, dt) => K.glide(0, 0, dt, 4), back = (K, a, b) => { K.go('hover'); K.cool = rand(a, b) * fast(K); };

export const STATES = {
  // ---------- before anybody came ----------
  sit(K, dt, s) {
    const app = K.app, P = app.player; K.seat(); as(K, POSE.sit); K.rate = 4; if ((K.pageT = (K.pageT ?? 3) - dt) < 0) { K.pageT = rand(5, 9); K.book.flip(1, 0, 0.9); app.bus.emit('kingTurn', { p: K.pos }); }
    if (K.ready && app.state === 'play' && !app.travelling && K.dc(P.pos) < 26 && P.mode !== 'ko' && P.ground && !P.ride && Math.abs(K.low) < 1.2) K.wake();
  },
  film(K, dt) { still(K, dt); if (K.filmPose) K.filmPose(K, dt); },
  gone() {},
  // up out of a pool of ink (when he knows Sprig already)
  rise(K, dt, s) {
    const T = 1.1, P = K.app.player; if (!K.did) { K.did = true; const to = K.spot({ x: K.C.x, z: K.C.z }, 0.1, 0); K.pos.set(to.x, 0, to.z - 2); K.pool = inkOf(K.app).add(K.pos.x, K.pos.z, 2.1, { grow: 0.4, life: Infinity }); K.dress(); }
    K.face(K.toP, 20, dt); K.alt = lerp(-7, 0, smooth(0.15, T, s)); as(K, POSE.spread); if (s > T + 0.35) { inkOf(K.app).drop(K.pool, 0.8); K.pool = null; K.begin(); }
  },
  // ---------- between two attacks: he drifts about Sprig and keeps his distance ----------
  hover(K, dt, s) {
    const d = K.d, P = K.app.player, ko = P.mode === 'ko'; as(K, stand(K)); K.face(K.toP, 5, dt); if ((K.sideT -= dt) < 0) { K.sideT = rand(1.6, 3.6); K.side = -K.side; }
    if (K.phase === 3) { const cx = K.C.x - K.pos.x, cz = K.C.z - 2 - K.pos.z, c = Math.hypot(cx, cz) || 1; K.glide(cx / c * Math.min(3.6, c * 0.6) + Math.cos(K.toP) * K.side * 1.1, cz / c * Math.min(3.6, c * 0.6) - Math.sin(K.toP) * K.side * 1.1, dt); }
    else { const D = 7, f = clamp((d - D) * 1.2, -4.2, 6.2), q = K.side * 2.6; K.glide(Math.sin(K.toP) * f + Math.cos(K.toP) * q, Math.cos(K.toP) * f - Math.sin(K.toP) * q, dt); }
    if (ko) return; K.cool -= dt; K.near = d < 3.3 ? K.near + dt : 0; if (K.near > 1.2 && K.spun >= 2) { K.near = 0; K.start('whirl'); return; } if (K.phase < 3 && d > 15.5) { K.start('slip'); return; } if (K.cool <= 0 && K.app.state === 'play') K.choose();
  },
  tired(K, dt, s) { still(K, dt); as(K, stand(K), POSE.tired); if (K.phase === 3) as(K, POSE.hold, { headP: 0.5 }); K.w.lean += Math.sin(s * 7) * 0.03; if (s > 0.4) K.face(K.toP, 1.4, dt); if (s > K.T) back(K, 0.35, 0.9); },
  stagger(K, dt, s) { still(K, dt); as(K, POSE.hurt); K.w.lean += Math.sin(s * 9) * 0.07 * (1 - s / K.T); K.w.roll = Math.sin(s * 5.5) * 0.1; if (s > K.T * 0.6) as(K, POSE.tired); if (s > K.T) back(K, 0.3, 0.7); },
  // down into the ink, and up again somewhere closer
  slip(K, dt, s) {
    const T = 0.5, W = 0.2, I = inkOf(K.app); if (!K.did) { K.did = true; K.pool = I.add(K.pos.x, K.pos.z, 2, { grow: 0.3, life: Infinity }); K.app.bus.emit('kingSink', { p: K.pos.clone() }); } still(K, dt); as(K, POSE.wrap);
    if (s < T) K.alt = -7.2 * Math.pow(s / T, 2); else if (K.n === 0) { K.alt = -9; if (s > T + W) { K.n = 1; I.drop(K.pool, 0.7); const P = K.app.player, a = K.app.cam.yaw + PI + rand(-1.05, 1.05), to = K.spot(P.pos, K.next ? 4.4 : 6.8, a); K.pos.set(to.x, 0, to.z); K.vel.set(0, 0, 0); K.pool = I.add(to.x, to.z, 2, { grow: 0.35, life: Infinity, hot: 0.8 }); K.app.bus.emit('kingRise', { p: K.pos.clone() }); K.t1 = s + 0.38; } }
    else { K.face(K.toP, 30, dt); K.alt = lerp(-7.2, 0, smooth(K.t1, K.t1 + 0.42, s)); if (s > K.t1 + 0.5) { K.alt = 0; I.drop(K.pool, 0.7); K.pool = null; const nx = K.next; K.next = null; if (nx) K.start(nx); else back(K, 0.2, 0.5); } }
  },

  // ---------- he reads the word "stay" ----------
  stay(K, dt, s) {
    const P = K.app.player, N = K.phase, G = 0.66 * fast(K); K.face(K.toP, 4, dt); still(K, dt); as(K, stand(K), POSE.raise); K.book.hot = damp(K.book.hot, 1, 6, dt);
    if (K.n < N && s >= K.n * G) { if (!K.n) { K.book.flip(2, 0.1, 0.4); K.app.bus.emit('kingStay', { p: K.pos }); if (!K.told) { K.told = 1; K.say('"<b>Stay.</b>"', 1.8); } } K.n++; K.closeRing(P.pos.x, P.pos.z, { W: 0.8 * fast(K), T: 1.05 * fast(K) }); }
    if (s > (N - 1) * G + 1.75 * fast(K)) { K.book.hot = 0; K.rest(0.75); }
  },
  // ---------- the quill comes down, and pens shoot up out of the floor in lines ----------
  nibs(K, dt, s) {
    const P = K.app.player, V2 = K.phase >= 2 ? 2 : 1, T0 = 0.72 * fast(K), G = 0.66 * fast(K), i = K.n, at = T0 + i * G; still(K, dt); const w0 = i ? at - G : 0, k = clamp((s - w0) / (at - w0), 0, 1), an = i ? [-0.62, -0.21, 0.21, 0.62] : [-0.42, 0, 0.42];
    if (i < V2) {
      as(K, stand(K), POSE.raise); if (k < 0.55) { K.aim = K.toP; K.face(K.toP, 12, dt); } an.forEach((a, j) => K.st1(j, K.pos.x + Math.sin(K.aim + a) * 1.2, K.pos.z + Math.cos(K.aim + a) * 1.2, K.aim + a, 17.5, 1.7, k)); up(K, 1 - k * 0.2);
      if (s >= at) { K.n++; K.hideMarks(); const vol = { did: false }; for (const a of an) K.nibLine(K.pos.x, K.pos.z, K.aim + a, vol); K.app.cam.shake(0.2); K.app.bus.emit('kingSlam', { p: K.pos }); K.slamT = K.t + 0.3; }
    } else { as(K, stand(K), POSE.slam); if (s > at - G + 0.75) K.rest(0.85); }
    if (K.t < (K.slamT || 0)) { as(K, POSE.slam); K.rate = 26; down(K); }
  },
  // ---------- pages, torn out and thrown ----------
  pages(K, dt, s) {
    const N = K.phase >= 3 ? 7 : 5; still(K, dt); K.face(K.toP, 5, dt); as(K, stand(K), { rx: 1.6 + Math.sin(s * 9) * 0.5, rz: 0.5, rh: -0.3 }); if (!K.did) { K.did = true; if (K.phase === 2) K.book.want = 1; K.book.flip(6, 0.07, 0.4); K.app.bus.emit('kingTear', { p: K.pos }); } if (K.n === 0 && s > 0.25) { K.n = 1; K.tear(N); }
    if (s > 0.25 + 0.95 + N * (K.phase >= 3 ? 0.24 : 0.32)) { if (K.phase === 2) K.book.want = 0; K.rest(0.9); }
  },
  // ---------- the quill like a scythe ----------
  swipe(K, dt, s) {
    const N = K.phase >= 2 ? 3 : 2, W = (K.n ? 0.5 : 0.72) * fast(K), D = 0.17, A = 0.2, L = W + D + A, side = K.n % 2 ? -1 : 1, P = K.app.player, u = s - (K.s0 || 0); if (s < dt * 1.5) K.s0 = 0; as(K, stand(K));
    if (K.n >= N) { K.s0 = 0; K.rest(1.1); return; }
    if (u < W) { const k = u / W; if (k < 0.72) { K.aim = K.toP; K.reach = clamp(K.d - 3.1, 0, 5.4); } K.face(K.aim - side * 0.5, 12, dt); still(K, dt); K.mk(K.pos.x + Math.sin(K.aim) * K.reach, K.pos.z + Math.cos(K.aim) * K.reach, 5.6, k, { yaw: K.aim, arc: 1.25 }); as(K, { rx: 1.35, rz: 1.35, rh: -0.3, lx: 0.6, lz: 0.3, lean: -0.1 }); scythe(K, K.aim + side * 1.5, 2.6); K.did = false; }
    else if (u < W + D) { if (!K.did) { K.did = true; K.hideMarks(); K.scrawl(K.aim, side, 3.3, K.gy + 1.5); K.app.bus.emit('kingSwipe', { p: K.pos, i: K.n }); K.hitS = false; } const k = (u - W) / D; { const v = K.reach / (D + 0.071); K.vel.set(Math.sin(K.aim) * v, 0, Math.cos(K.aim) * v); } K.face(K.aim + side * 0.6, 24, dt); K.rate = 24; as(K, { rx: 1.35, rz: 0.2, rh: 0, lx: -0.2, lz: 0.6, lean: 0.22 }); scythe(K, K.aim + side * lerp(1.5, -1.5, k), 3.1); if (!K.hitS && k > 0.25 && K.d < 5.7 && K.low < 2.7 && Math.abs(wrapAngle(K.toP - K.aim)) < 1.3) K.hitS = K.hurtHero('swipe', K.pos, 9, 0.3); }
    else { K.vel.multiplyScalar(Math.exp(-14 * dt)); as(K, { rx: 1.2, rz: 0, lx: -0.2, lz: 0.6, lean: 0.15 }); scythe(K, K.aim - side * 1.5, 2.9); if (u > L) { K.s0 = s; K.n++; } }
  },
  // ---------- too close: the cloak goes round ----------
  whirl(K, dt, s) {
    const W = 0.8 * fast(K), D = 0.85, P = K.app.player; still(K, dt);
    if (s < W) { as(K, POSE.wrap, { twist: -0.7 }); K.spinK = 1; K.spin = -0.8 * smooth(0, W, s); K.mk(K.pos.x, K.pos.z, 4.9, s / W); if (!K.did) { K.did = true; K.app.bus.emit('kingWhirl', { p: K.pos, s: 'wind' }); } }
    else if (s < W + D) { const k = (s - W) / D; if (K.n === 0) { K.n = 1; K.hideMarks(); K.app.bus.emit('kingWhirl', { p: K.pos, s: 'go' }); const c = K.chest(_a); K.sheets.burst(c.x, c.y, c.z, 8, 8, { life: 1.1 }); K.hitS = false; } K.rate = 18; as(K, { lx: 0, lz: 1.4, rx: 0, rz: 1.4, flare: 1, twist: 1.5, ruffle: 0.4, headP: 0.1 }); K.spinK = 1; K.spin = lerp(-0.8, TAU * 2, 1 - Math.pow(1 - k, 1.6)); if (!K.hitS && k < 0.7 && K.d < 4.8 && K.low < 3) K.hitS = K.hurtHero('whirl', K.pos, 13, 0.35); for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(2, 4.6); K.app.fx.one('splash', K.pos.x + Math.sin(a) * r, K.gy + rand(0.3, 1.6), K.pos.z + Math.cos(a) * r, Math.cos(a) * 6, 1.5, -Math.sin(a) * 6, { col: [0.04, 0.02, 0.14], life: 0.5, scale: 1.4 }); } }
    else { K.spin = 0; K.rest(1.15); }
  },
  // ---------- on his knees over the page: he writes himself whole again, if he is let ----------
  write(K, dt, s) {
    const T = 5.4, app = K.app; still(K, dt); as(K, POSE.kneel); if (!K.did) { K.did = true; K.shut = 0; K.cut = K.poise; K.r0 = K.hp; app.bus.emit('kingWrite', { p: K.pos }); K.scribe = new Script(K.era.scene, { row: 3, h: Script.fit(2.5, 0.62, 3), n: 60, glow: '#6fe08a', hot: 0 }); if (!app.prog.flags.kingWriteTip) { app.prog.flags.kingWriteTip = 1; app.hud.toast('He is writing himself <b>whole again</b>. Don\'t let him finish the page!', '#e6c8ff'); } }
    const k = clamp(s / T, 0, 1); if (K.scribe) { K.scribe.ring(K.pos.x, K.gy + 0.4 + k * 2.6, K.pos.z, 2.5, { turn: s * 1.6, k, wave: 0.06 }); K.scribe.set({ a: Math.min(1, s * 3), hot: k * 0.4 }); } if ((K.pageT = (K.pageT ?? 0) - dt) < 0) { K.pageT = 1.1; K.book.flip(1, 0, 0.7); }
    if (s > 0.9 && K.hp < K.maxHp * ({ 1: 1, 2: 0.66, 3: 0.3 })[K.phase]) { K.hp = Math.min(K.maxHp, K.hp + K.maxHp * 0.0095 * dt); if (Math.random() < dt * 14) { const a = rand(0, TAU); app.fx.one('heal', K.pos.x + Math.sin(a) * 1.5, K.gy + 0.3, K.pos.z + Math.cos(a) * 1.5, 0, rand(1, 2.4), 0, { life: 1.1 }); } }
    if (K.cut - K.poise > 190) { K.broken('CUT OFF!', 3.1); return; } if (s > T) { K.scribe.dispose(); K.scribe = null; app.bus.emit('kingWrote', { p: K.pos }); K.summon('inkling', 2); back(K, 0.8, 1.2); }
  },

  // ---------- the ones who came for him before ----------
  recall(K, dt, s) {
    K.face(K.toP, 4, dt); const f = K.d < 10 ? -3 : 0; K.glide(Math.sin(K.toP) * f, Math.cos(K.toP) * f, dt); as(K, POSE.side, POSE.call); if (!K.did) { K.did = true; K.shut = 0; K.book.want = 1; K.book.flip(5, 0.08, 0.4); K.echo.call(['stag', 'bird', 'machine'][K.echoN++ % 3]); K.app.bus.emit('kingCall', { p: K.pos }); }
    if (s > 0.8 && !K.echo.busy) { K.book.want = 0; K.rest(1.5); }
  },
  // everything he remembers at once, and his writing closes over Sprig
  over(K, dt, s) {
    const app = K.app, P = app.player, I = inkOf(app); K.face(K.toP, 5, dt); as(K, POSE.side, POSE.spread); K.alt = damp(K.alt, 0.9, 1.5, dt); still(K, dt);
    if (!K.did) { K.did = true; K.whistled = false; P.lock = 1; P.hp = Math.max(P.hp, Math.round(P.maxHp * 0.35)); K.say('"There. Now you can <b>stay</b>, too."', 4.2, 4); app.bus.emit('kingOver', { p: P.pos }); K.echo.loom(); K.pool = I.add(P.pos.x, P.pos.z, 3.4, { grow: 1.6, life: Infinity, hot: 0.3 }); K.bind = [0, 1, 2, 3, 4].map(i => { const r = 1.02 - Math.abs(i - 2) * 0.05, row = [0, 4, 6, 2, 1][i]; return { s: new Script(K.era.scene, { row, h: Script.fit(r, 0.26, row), n: 44, glow: '#ff6be0', order: 7 }), r, y: 0.16 + i * 0.27, v: (i % 2 ? -1 : 1) * (1.6 - i * 0.12) }; }); }
    for (const q of K.bind) { const c = 1 + Math.pow(1 - clamp((s - 0.2 - q.y) / 0.9, 0, 1), 2) * 5; q.s.ring(P.pos.x, P.pos.y + q.y, P.pos.z, q.r * c, { turn: s * q.v, wave: 0.02, tiltX: 0.08, k: clamp((s - q.y * 0.5) * 2.2, 0, 1) }); q.s.set({ a: 1, hot: 0.35 + 0.25 * Math.sin(s * 3 + q.y * 4) }); }
    P.vel.x = P.vel.z = 0; if (s > 4.4 && !K.wants) { K.wants = true; K.say('<b>H</b> &nbsp;Whistle', 9999); app.bus.emit('kingWants', {}); }
    if (K.wants && !K.whistled && (app.input.pressed('KeyH') || K.autoH)) { K.whistled = true; K.w0 = s; K.say('', 0); P.forceMode = 'plant'; app.bus.emit('steedCall', { far: true }); if (app.era.sea) app.era.sea.ring(P.pos.x, P.pos.z, 1.2); }
    if (K.whistled && s > K.w0 + 1.7) { P.forceMode = null; K.wants = false; friendsFilm(K); }
  },

  // ---------- he holds on ----------
  // pens in a star all round him
  star(K, dt, s) {
    const T0 = 0.8, G = 0.72, N = 2, i = K.n, at = T0 + i * G, w0 = i ? at - G : 0; still(K, dt); K.face(K.toP, 4, dt);
    if (i < N) { const k = clamp((s - w0) / (at - w0), 0, 1), a0 = K.aim ?? 0; if (!K.did) { K.did = true; K.aim = K.toP; } as(K, POSE.hold, { lift: 1 }, { lx: 1.9, rx: 1.9, lz: -0.2, rz: -0.2, headP: -0.2 }); for (let j = 0; j < 8; j++) { const a = K.aim + j / 8 * TAU + i * TAU / 16; K.st1(j, K.pos.x + Math.sin(a) * 1.4, K.pos.z + Math.cos(a) * 1.4, a, 20, 1.6, k); } if (s >= at) { K.n++; K.hideMarks(); const vol = { did: false }; for (let j = 0; j < 8; j++) K.nibLine(K.pos.x, K.pos.z, K.aim + j / 8 * TAU + i * TAU / 16, vol, { step: 1.95, L: 21 }); K.app.cam.shake(0.25); K.app.bus.emit('kingSlam', { p: K.pos }); } }
    else { as(K, POSE.hold); if (s > at - G + 0.7) K.rest(0.6); }
  },
  // it rains words
  rain(K, dt, s) {
    const N = 9, app = K.app, P = app.player; still(K, dt); K.face(K.toP, 3, dt); as(K, POSE.hold, { rx: 2.6, rz: 0.4, rh: -0.3, headP: -0.25 }); if (s > 0.45 + K.n * 0.2 && K.n < N) { const a = rand(0, TAU), r = K.n % 3 === 0 ? 0.4 : rand(2.4, 7.5), x = P.pos.x + P.vel.x * 0.6 + Math.sin(a) * r, z = P.pos.z + P.vel.z * 0.6 + Math.cos(a) * r, h = K.m.arms[0].hand.getWorldPosition(_a); if (Math.hypot(x - K.C.x, z - K.C.z) < 29) lob({ g: app, K: { dmg: K.dmg('word') / 0.8 }, pos: K.pos }, h.x, h.y, h.z, x, z, 1.05 + rand(0, 0.2), { stay: 2.6 }); K.n++; } if (s > 0.45 + N * 0.2 + 0.9) K.rest(0.5);
  },
  // the Heart draws everything to him
  pull(K, dt, s) {
    const W = 0.7, T = 3.0, app = K.app, P = app.player, H = K.heart.root.position; still(K, dt); K.face(K.toP, 3, dt); as(K, POSE.wrap, { ruffle: 0.6 }); K.heartK = 0.45; if (!K.did) { K.did = true; app.bus.emit('kingPull', { p: K.pos }); K.say('"<b>Mine.</b> Only this. Only this one."', 2.6); }
    K.pullK = s > W && s < T ? lerp(2.5, 6.4, smooth(W, T, s)) * (K.d > 4 ? 1 : 0.4) : 0; K.mk(K.pos.x, K.pos.z, 6.6, clamp(s / T, 0, 1), { w: 0.4 + 0.5 * smooth(2, 3, s) }); for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(5, 15); app.fx.one('gold', K.pos.x + Math.sin(a) * r, K.gy + rand(0.2, 3), K.pos.z + Math.cos(a) * r, -Math.sin(a) * r * 1.2, 0.3, -Math.cos(a) * r * 1.2, { life: 0.8 }); }
    if (s > T) { K.pullK = 0; K.hideMarks(); app.bus.emit('kingBurst', { p: K.pos }); app.combat.sfx.flash(H.x, H.y, H.z, '#e8ffb0', 9); app.combat.sfx.ring(K.pos.x, K.gy + 0.2, K.pos.z, { r: 7, color: '#d8ff8a', life: 0.5 }); app.cam.shake(0.45); if (K.d < 6.6) K.hurtHero('pull', K.pos, 15, 0.4); K.rest(1.0); }
  },
  // he writes his old friends down once more, and they stand round him
  gather(K, dt, s) { still(K, dt); K.face(K.toP, 3, dt); K.alt = damp(K.alt, 0, 4, dt); as(K, POSE.hold, POSE.call); if (!K.did) { K.did = true; K.keepers.rise(K.keepers.round); K.app.bus.emit('kingGather', { p: K.pos }); } if (s > 1.7) back(K, 0.5, 0.9); },
  // nobody stands in the way: he is only an old man with something in his arms
  open(K, dt, s) { still(K, dt); as(K, POSE.open); K.w.lean += Math.sin(s * 2.2) * 0.03; if (!K.did) { K.did = true; K.app.bus.emit('kingOpen', { p: K.pos }); } if (s > 9) back(K, 0.4, 0.8); },
  // ---------- it is over, but he does not know how to let go ----------
  knees(K, dt, s) { still(K, dt); as(K, POSE.open, { sink: 1.5, headP: 0.62 }); K.rate = 3; const P = K.app.player; if (K.talker) K.who.pos.set(K.pos.x, K.gy + 1.4, K.pos.z); if (K.shown) { K.shown = false; if (K.onShown) K.onShown(K); } },
  // a heap of cloak with somebody very old in it, and a book with one page left
  small(K, dt) { still(K, dt); K.end.idle(dt); }
};
for (const id of ['sit', 'film', 'gone', 'rise', 'over', 'gather', 'knees', 'small']) STATES[id].safe = true;

// where the quill is held: high before it comes down; in the floor; out to the side like a scythe
const Q = { p: new V(), d: new V(), k: 16 };
function hand(K, out) { return K.m.arms[0].hand.getWorldPosition(out); }
function up(K, k) { hand(K, _a); Q.d.set(Math.sin(K.yaw) * -0.5, 1, Math.cos(K.yaw) * -0.5).normalize(); Q.p.copy(_a).addScaledVector(Q.d, -0.6 + k * 0.5); Q.k = 16; K.quillAt = Q; }
function down(K) { hand(K, _a); Q.p.set(K.pos.x + Math.sin(K.yaw) * 2.1, K.gy + 0.05, K.pos.z + Math.cos(K.yaw) * 2.1); Q.d.copy(_a).sub(Q.p).normalize(); Q.k = 40; K.quillAt = Q; }
function scythe(K, a, r) { hand(K, _a); Q.p.set(K.pos.x + Math.sin(a) * r, K.gy + 1.15, K.pos.z + Math.cos(a) * r); Q.d.copy(_a).sub(Q.p).normalize(); Q.k = 34; K.quillAt = Q; }

export const PICKS = {
  1: [['stay', (K, d) => (d > 3.4 ? 1.2 : 0.5)], ['nibs', (K, d) => (d > 4 ? 1.3 : 0.6)], ['pages', (K, d) => (d > 5.5 ? 1.3 : 0.6)], ['swipe', (K, d) => (d < 8.8 ? 1.5 : 0.4)], ['whirl', (K, d) => (d < 4.2 && K.spun >= 2 ? 1.3 : 0)], ['write', K => (K.shut >= 4 ? 7 : 0)]],
  2: [['recall', K => (K.friends ? (K.shut >= 3 ? 2 : 0.2) : K.shut >= 2 ? 9 : 0.2)], ['stay', () => 0.9], ['nibs', () => 1], ['pages', () => 0.8], ['swipe', (K, d) => (d < 8.8 ? 1.4 : 0.5)], ['whirl', (K, d) => (d < 4.2 && K.spun >= 2 ? 1.3 : 0)], ['slip', (K, d) => { K.next = Math.random() < 0.7 ? 'whirl' : 'swipe'; return d > 9 ? 1.4 : 0.5; }]],
  3: [['stay', () => 1], ['star', () => 1.2], ['pages', () => 0.9], ['rain', () => 1.2], ['pull', K => (K.last === 'pull' ? 0 : 1)], ['whirl', (K, d) => (d < 4.4 && K.spun >= 2 ? 1.2 : 0)]]
};
