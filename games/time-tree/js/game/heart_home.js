// The Heart comes home (a part of the way home, homecoming.js). Sprig carries it out of the Green Door in Year 1,024 and
// lets it go, and it floats up along the trunk of the Tree, back into the hollow it was taken from in the very first film
// of the story: the veins in the bark light up behind it, the violet leaves turn green again, and a wave of gold runs out
// over the land. It takes the Gloom with it, and the night: behind it, it is morning. In Mossbrook they have all come out to look (heartHome). And
// eleven thousand years later, in the same second, a city that has only ever measured it finds out what it is (cityHeart).
import { THREE, U, NCORR, clamp, lerp, smooth, lamp, rand } from '../core/engine.js';
import { TreeHeart, heartIn, lightWave } from '../world/heart.js';
import { words, speak } from './film_words.js';
import { titleCard } from './cinema.js';
import { ride, roll, camAt, clock, hero, folk, stand, gazeAt, veil, need, there, puppet, eyes, YEAR } from './homecoming.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), PI = Math.PI, UP = v3(0, 1, 0), _a = new V();
export const SMALL = 0.115;      // how big the Heart is in the arms of a bean
const GOLD = '#ffcf6a';

// the wave of gold and what it does: R = how far it has come from the Tree (metres). It drives the Gloom out of every zone
// it reaches, and runs over the ground as a bright ring
class GoldWave {
  constructor(E) { this.E = E; this.ball = lightWave('#ffb43a'); E.scene.add(this.ball); this.zones = U.uCorr.value.map(v => v.w); this.ring = U.uHeal.value[NCORR - 1]; }
  set(R, k = 1) {
    const T = this.E.tree, on = R > 1 && k > 0.01; this.ball.visible = on; this.ball.position.copy(T.heartPos); this.ball.scale.setScalar(Math.max(1, R)); this.ball.material.uniforms.k.value = 0.62 * k; this.ring.set(T.x, T.z, on ? R : 0, on ? k : 0);
    if (this.E.vortex) this.E.vortex.size(lerp(1, 0.3, smooth(0, 260, R - 990)));
    U.uCorr.value.forEach((v, i) => { v.w = this.zones[i] * (1 - smooth(-80, 40, R - Math.hypot(v.x - T.x, v.y - T.z) + v.z * 0.4)); });
  }
  dispose() { this.ring.set(0, 0, 0, 0); this.ball.removeFromParent(); this.ball.geometry.dispose(); this.ball.material.dispose(); this.E.setDim(0); }
}

export function heartHome(app, next, H) {
  const E = app.eras.forest; H.skip = false;
  ride(app, H, { from: YEAR.sky, to: YEAR.forest, min: 3.9, seed: false, light: '#fff3d2', ready: () => true, enter: () => ready(app, E), words: [[0.7, 5.0, '', 'And a thousand and twenty-four years later, somebody brought its Heart home.']] }, () => { if (H.skip) { heartIn(E, true); E.setDim(0); app.player.pose = null; H.skip = false; next(); } else film(app, E, H, next); });
}
// how the first picture is: the middle of the night at the Tree, and nobody there yet
function ready(app, E) {
  if (app.era !== E) app.switchEra(E); const D = E.portal, f = D.front, s = side(D); clock(app, NIGHT); hero(app, D.x + f.x * 0.6, D.z + f.z * 0.6, D.face); E.heart = E.heart || new TreeHeart(E.scene, E.tree); E.heart.set(false); E.setDim(1); E.portal.setOpen(true, true);
  camAt(app, near(E, 16.6, 3.8, 0.9), near(E, 2, 0, 3.2), 50);
}
const side = (D) => v3(Math.cos(D.face), 0, -Math.sin(D.face)), NIGHT = 4.1;
// a point a metres in front of the Door, b metres to its right and y above what is under it there
export function near(E, a, b, y) { const D = E.portal, f = D.front, s = side(D), x = D.x + f.x * a + s.x * b, z = D.z + f.z * a + s.z * b; return v3(x, Math.max(E.groundAt(x, z), Math.hypot(a, b) < 5.8 ? D.gy + 0.9 : Math.hypot(a, b) < 7.8 ? D.gy + 0.5 : -99) + y, z); }

function film(app, E, H, next) {
  const P = app.player, D = E.portal, T = E.tree, TH = E.heart, gem = TH.gem, h = gem.root, f = D.front, fx = app.fx, bus = app.bus, S = TH.S, hp = T.heartPos, talk = { t: 0, who: '' };
  const at = (a, b, y) => near(E, a, b, y), A0 = at(0.6, 0, 0), A1 = at(11, 0, 0), out = T.out, SD = v3().crossVectors(out, UP);
  const hol = (a, b, y) => hp.clone().addScaledVector(out, a).addScaledVector(SD, b).add(v3(0, y, 0)), W = { x: 149.5, z: 887 }, gv = E.groundAt(W.x, W.z), vv = (x, y, z) => v3(x, gv + y, z);
  // when things happen
  const OUT = 0.6, STOP = 4.2, UPW = 5.0, FACE = 9.3, GO = 12.1, RISE = 13.2, IN = 20.6, FAR = 24.8, WAVE = 25.2, TOWN = 31.0, WIDE = 37.6, END = 44.6, SPEED = 158;
  const path = [[GO, at(10.5, 0, 1.05)], [RISE, at(10.4, 0, 2.2)], [15.2, at(8.4, -1.6, 10.6)], [17.6, hol(13, 1.5, -25)], [19.6, hol(9.5, 0.6, -3)], [IN, hp.clone()]], C = new THREE.CatmullRomCurve3(path.map(p => p[1]), false, 'centripetal');
  const heartAt = (t) => { let i = 0; while (i < path.length - 2 && t > path[i + 1][0]) i++; const u = clamp((t - path[i][0]) / (path[i + 1][0] - path[i][0]), 0, 1); return C.getPoint((i + (u * u * (3 - 2 * u) * 0.35 + u * 0.65)) / (path.length - 1), v3()); };
  let wave = null, turned = -1, cheer = false; const crowd = ['rowan', 'hazel', 'pip', 'posy', 'bramble', 'marigold', 'juni', 'tansy'], PLACE = [[149.0, 890.9], [152.0, 891.7], [150.8, 889.7], [147.4, 889.9], [146.7, 892.4], [154.4, 890.9], [144.8, 890.6], [149.9, 893.4]];
  const w = words(app, talk, [[5.7, 8.8, 'me', 'See? Right up there. That\'s *your* place.'], [10.3, 12.4, 'me', 'Go on. ...Go home.'], [32.5, 34.9, 'rowan', '...It\'s *beating*.'], [35.4, 37.6, 'pip', 'Everybody! It\'s *BEATING!*']]);
  const pose = { h0: v3(-0.17, 0.5, 0.5), h1: v3(0.17, 0.5, 0.5), lean: -0.04, twist: 0, bob: 0 }, look = P.gaze || (P.gaze = new THREE.Vector3());
  roll(app, { mood: 'starlight', skipAfter: 1, captions: w.captions,
    shots: [
      // out of the Green Door
      { dur: UPW, from: [at(16.6, 3.8, 0.9), at(2, 0, 3.2)], to: [at(14.8, 2.3, 0.95), at(9.4, 0, 1.25)], fov: 50 },
      // so far up
      { dur: FACE - UPW, from: [at(16.6, 1.25, 0.4), at(6.4, -0.5, 6.2)], to: [at(16.2, 1.15, 0.45), at(6.4, -0.6, 7.6)], fov: 80 },
      // it does not want to go, or Sprig doesn't
      { dur: RISE - FACE + 0.5, from: [at(8.4, 0.95, 0.98), at(10.95, -0.04, 0.72)], to: [at(8.6, 0.8, 0.92), at(10.9, 0, 0.98)], fov: 42 },
      // up along the bark
      { dur: IN - RISE - 0.5, cam: (k, t) => { const q = heartAt(RISE + 0.5 + t), u = smooth(0, 1, k); return [q.clone().addScaledVector(out, lerp(5.2, 21, u)).addScaledVector(SD, lerp(-4.2, -12, u)).add(v3(0, lerp(-2.4, -3.5, u), 0)), q.clone().add(v3(0, lerp(0.8, 1.6, u), 0)).lerp(hp, u * 0.35)]; }, fov: 56 },
      // home
      { dur: FAR - IN, from: [hol(27, -13, -5), hol(0, 0, -0.5)], to: [hol(33, -9, -3), hol(0, 0, 1.5)], fov: 50 },
      // and then the whole Tree, and the whole land
      { dur: TOWN - FAR, from: [v3(66, E.groundAt(66, 430) + 34, 430), v3(-40, T.gy + 104, -60)], to: [v3(78, E.groundAt(78, 470) + 46, 470), v3(-34, T.gy + 96, -60)], fov: 50 },
      // Mossbrook
      { dur: 4.2, from: [vv(151.0, 1.3, 884.7), vv(149.7, 0.95, 891)], to: [vv(150.4, 1.25, 885.5), vv(149.4, 0.98, 891)], fov: 42 },
      { dur: WIDE - TOWN - 4.2, from: [vv(147.4, 0.95, 885.9), vv(150.2, 0.8, 890)], to: [vv(147.7, 1.0, 885.6), vv(150.1, 0.9, 890)], fov: 46 },
      { dur: END - WIDE, from: [vv(150.6, 2.3, 902), vv(128, 24, 720)], to: [vv(163, 17, 934), vv(113, 40, 700)], fov: 50 }
    ],
    events: w.events.concat([
      { at: 0.05, fn: () => { titleCard('YEAR 1,024', 'HOME', 'Magic Forest', 3600, 'era forest'); bus.emit('timeTravel', { phase: 'arrive', to: 'forest' }); } },
      { at: GO - 0.1, fn: () => bus.emit('heartFree', {}) }, { at: RISE, fn: (q) => { q.mood = 'home'; app.audio.cue('home'); } },
      { at: IN, fn: () => { bus.emit('heartHome', {}); gem.t = PI / 2 / 2.6; const p = h.position; for (let i = 0; i < 46; i++) fx.one(i % 2 ? 'gold' : 'magic', p.x, p.y, p.z, rand(-1, 1) * 9 + out.x * 6, rand(-1, 1) * 9, rand(-1, 1) * 9 + out.z * 8, { life: rand(1.2, 2.6), range: 600, scale: rand(1, 2.4), grav: 0.2 }); } },
      { at: IN + 1.3, fn: () => bus.emit('veinRun', {}) }, { at: WAVE - 0.3, fn: () => bus.emit('goldWave', {}) },
      { at: TOWN, fn: () => { clock(app, 6.9); hero(app, 176, 912); folk(app); crowd.forEach((id, i) => stand(app, id, PLACE[i][0], PLACE[i][1], PI + 0.2)); } },
      { at: 35.5, fn: () => { cheer = true; for (const id of ['pip', 'posy']) { const v = app.town.find(id); if (v) v.jump = 1; } } }, { at: END - 0.8, fn: () => veil('#fff3d2', { inn: 0.75 }) }
    ]),
    update: (dt, t) => {
      speak(app, talk, dt);
      app.sky.hold = lerp(NIGHT, 6.15, Math.pow(smooth(WAVE - 0.6, TOWN, t), 0.8)) + 0.75 * clamp((t - TOWN + 1) / (END - TOWN), 0, 1);      // (the wave brings the morning with it)
      // ---------- Sprig: out of the Door, a few steps, round, and up
      if (t < TOWN) {
        const seen = t > OUT; P.rig.root.visible = P.rig.tailMesh.visible = seen; const go = t > OUT && t < STOP, sp = (A1.distanceTo(A0)) / (STOP - OUT); P.vel.x = go ? f.x * sp : 0; P.vel.z = go ? f.z * sp : 0;
        if (t >= STOP && t < STOP + 0.1) { P.pos.x = A1.x; P.pos.z = A1.z; } P.yaw = D.face + PI * smooth(STOP + 0.05, STOP + 0.85, t); P.forceMode = null;
        const lift = smooth(GO - 0.9, GO + 0.15, t), let_go = smooth(GO + 0.9, GO + 2.2, t), hug = smooth(9.6, 10.1, t) * (1 - smooth(11.0, 11.5, t));
        pose.h0.set(lerp(-0.17, -0.3, lift) - let_go * 0.12, lerp(0.5, 0.98, lift) - let_go * 0.42 + hug * 0.05, lerp(0.5, 0.42, lift) - hug * 0.09 - let_go * 0.28); pose.h1.set(-pose.h0.x, pose.h0.y, pose.h0.z); pose.lean = -0.04 + hug * 0.14 - lift * 0.16 - smooth(STOP + 0.6, STOP + 1.4, t) * (1 - smooth(9.0, 9.5, t)) * 0.2; P.pose = pose;
        const up = t > STOP + 0.5 && t < 9.4 || t > GO; look.set(0, lerp(look.y, up ? 0.95 : t > 9.4 ? -0.75 : 0, 1 - Math.exp(-dt * 7)), 0); P.gaze = look;
      }
      // ---------- the Heart
      if (t < IN + 0.05) {
        if (t < GO) { const y = 0.47 + smooth(GO - 0.9, GO, t) * 0.58, z = 0.5 - smooth(9.6, 10.1, t) * (1 - smooth(11.0, 11.5, t)) * 0.08; h.position.set(P.pos.x + Math.sin(P.yaw) * z, P.pos.y + y + Math.sin(t * 2.3) * 0.012, P.pos.z + Math.cos(P.yaw) * z); } else h.position.copy(heartAt(t));
        h.visible = t > OUT; h.scale.setScalar(lerp(SMALL, 1.6 * S, smooth(RISE + 0.6, IN - 0.6, t))); const y = (h.position.y - T.gy) / S; if (t > RISE) TH.light(-14, Math.min(y, TH.H), smooth(RISE, RISE + 1, t));
      } else { h.position.copy(hp); h.scale.setScalar(1.6 * S); }
      // ---------- the Tree: rim, veins, leaves
      TH.mouth(smooth(IN - 0.2, IN + 1.1, t)); TH.k = smooth(IN, IN + 1.4, t); TH.glow.visible = t > IN; if (t > IN) TH.light(-14, lerp(TH.H, 185, smooth(IN + 1.3, IN + 4.4, t)), 1 - smooth(IN + 4, IN + 5, t));
      const r = t < IN + 3.4 ? 0 : (t - IN - 3.4) * 78; if (r !== turned && t < IN + 9.5) { TH.leaves(r); turned = r; }
      // ---------- the wave
      if (t > WAVE && t < END) { if (!wave) wave = new GoldWave(E); const R = 34 + (t - WAVE) * SPEED; wave.set(R, 1 - smooth(1100, 1500, R)); }
      // (sparks that come down out of the crown, and up out of the grass)
      if (t > IN && Math.random() < dt * 26) { const c = app.camera.position, near = t > TOWN; fx.one(near ? 'gold' : 'firefly', near ? c.x + rand(-14, 14) : c.x + rand(-40, 40), near ? c.y + rand(-1, 5) : c.y + rand(-14, 20), near ? c.z + rand(-2, 22) : c.z - rand(10, 80), rand(-0.4, 0.4), rand(0.2, 0.9), rand(-0.4, 0.4), { life: rand(2, 4), range: 300, col: [1.6, 1.15, 0.4], k: 1, scale: near ? rand(0.6, 1.2) : rand(1.6, 3) }); }
      // ---------- light on whoever is there
      const beat = Math.exp(-gem.since * 2.4); if (t < TOWN) lamp(t < GO ? _a.set(h.position.x + Math.sin(P.yaw) * 0.55, h.position.y + 0.3, h.position.z + Math.cos(P.yaw) * 0.55) : h.position, t < RISE ? 9 : lerp(16, 60, smooth(RISE, IN, t)), t < IN ? '#cdf58a' : GOLD, t < RISE ? 1.5 + beat * 0.35 : 2.0 + beat * 0.7);
      else { const come = smooth(TOWN + 0.2, TOWN + 1.0, t); lamp(vv(148.6, 4.2, 883.4), 20, GOLD, (0.2 + come * (0.9 + beat * 0.9)) * (t < WIDE ? 1 : 1 - smooth(WIDE, WIDE + 1, t) * 0.7)); gazeAt(app, hp, 9); }
    },
    onEnd: () => {
      if (wave) wave.dispose(); app.sky.hold = null; clock(app, 6.9); for (const v of app.town.people) v.jump = 0; heartIn(E, true); E.setDim(0); gazeAt(app, null); P.pose = null; P.gaze = null; P.vel.set(0, 0, 0); next();
    } });
}

// ---------- eleven thousand years later ----------
export function cityHeart(app, next, H) {
  H.skip = false; need(app, H, 'city');
  ride(app, H, { from: YEAR.forest, to: YEAR.city, min: 3.4, mood: 'home', seed: false, veil: '#fff3d2', light: '#fff3d2', ready: there(app, H, 'city'), enter: () => { if (app.eras.city) cityReady(app, app.eras.city); }, words: [[0.6, 4.6, '', 'And eleven thousand years later, *in the same second*…']] }, () => { const E = app.eras.city; if (H.skip || !E) { H.skip = false; if (E) { heartIn(E, true); E.setDim(0); } next(); } else cityFilm(app, E, H, next); });
}
function cityReady(app, E) {
  if (app.era !== E) app.switchEra(E); clock(app, 22.4); E.heart = E.heart || new TreeHeart(E.scene, E.tree); E.heart.set(false); E.setDim(1); hero(app, 30, 60); const T = E.tree; camAt(app, v3(T.x + 62, 2.2, T.z + 150), v3(T.x + 8, 58, T.z), 56);
}
function cityFilm(app, E, H, next) {
  const T = E.tree, TH = E.heart, gem = TH.gem, h = gem.root, S = TH.S, hp = T.heartPos, bus = app.bus, fx = app.fx, talk = { t: 0, who: '' }; let wave = null, turned = -1, V = null; const VX = -87.25, VZ = 7.0, SKY = 4.4, LABS = 7.8, END = 13.6;      // (Vesper stands on the plaza, one of her own Heartlines behind her)
  const w = words(app, talk, [[LABS + 0.3, LABS + 2.0, 'byte', '*Bip-bip. Bip-bip.*'], [LABS + 2.3, LABS + 5.4, 'vesper', 'All my life I have measured it. It isn\'t a number. It\'s a *pulse*.']]);
  roll(app, { mood: 'home', skipAfter: 0.8, captions: w.captions,
    shots: [
      { dur: SKY, from: [v3(T.x + 62, 2.2, T.z + 150), v3(T.x + 8, 58, T.z)], to: [v3(T.x + 56, 3.4, T.z + 138), v3(T.x + 8, 70, T.z)], fov: 56 },
      { dur: LABS - SKY, from: [v3(330, 150, 470), v3(-60, 70, -90)], to: [v3(380, 190, 520), v3(-60, 60, -90)], fov: 50 },
      { dur: END - LABS, from: [v3(-83.3, 1.05, 5.8), v3(VX - 0.1, 1.24, VZ - 0.42)], to: [v3(-84.0, 0.98, 6.0), v3(VX - 0.1, 1.2, VZ - 0.4)], fov: 44 }
    ],
    events: w.events.concat([
      { at: 0.35, fn: () => { bus.emit('cityHeart', {}); } }, { at: 0.05, fn: () => titleCard('YEAR 12,000', 'NEON CITY', 'in the same second', 3300, 'era city') }, { at: 3.0, fn: () => { gem.t = PI / 2 / 2.6; } },
      { at: LABS, fn: () => { const q = app.town.find('vesper'); if (q) V = puppet(app, q.def.look, 33, VX, E.groundAt(VX, VZ), VZ, 2.09); } }, { at: END - 0.7, fn: () => veil('#fff3d2', { inn: 0.65 }) }
    ]),
    update: (dt, t) => {
      speak(app, talk, dt); h.visible = t > 0.5; h.scale.setScalar(1.6 * S * smooth(0.5, 1.6, t)); TH.mouth(smooth(0.4, 1.4, t)); TH.k = smooth(0.8, 2.6, t); TH.glow.visible = t > 0.8;
      const q = smooth(0.7, 3.4, t); TH.light(lerp(TH.H, -14, q), lerp(TH.H, 185, q), 1 - smooth(3.4, 4.4, t)); const r = t < 1.6 ? 0 : (t - 1.6) * 120; if (r !== turned && t < 7) { TH.leaves(r); turned = r; }
      if (t > 3.0) { if (!wave) wave = new GoldWave(E); const R = 40 + (t - 3.0) * 200; wave.set(R, 1 - smooth(900, 1300, R)); }
      const beat = Math.exp(-gem.since * 2.4); if (t < LABS) lamp(hp, 90, GOLD, (1.2 + beat) * smooth(0.5, 1.6, t)); else lamp(v3(VX + 3.0, 3.0, VZ - 1.9), 15, GOLD, 0.8 + beat * 1.5);
      const B = app.town.find('byte'), s = t - LABS; if (B) { const at = v3(VX - 0.5, 1.42 + beat * 0.14, VZ - 1.0); if (s > 0 && !B.film) B.pos.copy(at); B.film = s > 0 ? { at, yaw: 1.95, face: 'happy' } : null; }
      // (she looks up at it, then at the thing in her hand that has measured it for so long, and then at whoever is there)
      if (V) { const down = smooth(2.2, 2.6, s) * (1 - smooth(3.3, 3.7, s)), me = smooth(3.4, 3.9, s); V.rig.root.rotation.y = lerp(2.09, 1.86, me); eyes(V, hp, 1 - down - me); if (down > 0.01) V.rig.look.y = lerp(V.rig.look.y, -0.8, down); V.rig.update(dt, { speed: 0, ground: true, vy: 0, mode: 'ground', pose: { h0: v3(-0.2, 0.46 + down * 0.14, 0.4), h1: v3(lerp(0.4, 0.12, me), lerp(0.42, 0.52, me), lerp(0.12, 0.42, me)), lean: -0.1 * (1 - down) + down * 0.1, twist: 0, bob: 0 }, turn: 0 }); }
    },
    onEnd: () => { if (wave) wave.dispose(); const B = app.town.find('byte'); if (B) B.film = null; if (V) V.rig.remove(); heartIn(E, true); E.setDim(0); next(); } });
}
