// The two films of Lake Glimmer. halt: a hill comes riding into the square of a drowned village, treads on a shell, and
// somebody very big opens one eye. ringing: a clapper that has lain under a mill wheel since the Year 640 flies up into its
// bell, and three hundred and eighty-four years of dark are over. (What happens before and after them: lake.js.)
import { THREE, clamp, lerp, smooth, rand, lamp } from '../core/engine.js';
import { Cinema, titleCard } from './cinema.js';
import { words, speak } from './film_words.js';
import { camAt } from './homecoming.js';
import { LG, BELL, bedAt } from '../world/old_glimmer.js';
import { LAKE_Y } from '../world/forest_terrain.js';
import { bubble } from '../world/underwater.js';
import { MAYOR_REST } from '../actors/mayor.js';
import { NAP, SHORE, hatOff } from './lake.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V(), _b = new V(), CH = LG.CHAPEL;
const back = (k) => { const c = 1.4; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

// ---------- "Halt." ----------
// the hill comes riding in; it is curious about the bubble that somebody very big is snoring; and its horn is rather pointed
const POP = 4.85;
export function halt(app, lake) {
  const P = app.player, R = app.riding.beetle, M = lake.mayor, up = P.ride === R, S = Math.sin(NAP.yaw), C = Math.cos(NAP.yaw), bed = bedAt(NAP.x, NAP.z), talk = {}, RISE = up ? 3.4 : 1.9;
  const at = (f, s, h) => new V(NAP.x + S * f + C * s, bed + h, NAP.z + C * f - S * s);      // f: in front of him, s: to his left, h: over the ground
  // where Burdock (or Sprig, who swims) is: so many metres in front of the Mayor
  const stand = (f) => { const q = at(f, up ? 0.35 : 0.3, 0), yaw = NAP.yaw + PI; if (up) { R.b.place(q.x, q.z, yaw); R.seat(1 / 60); } else { P.pos.set(q.x, bed + 1.15, q.z); P.yaw = yaw; P.vel.set(0, 0, 0); } };
  const place = () => { stand(up ? 12.6 : 8.6); app.cam.yaw = NAP.yaw; M.put(NAP.x, bed + 1.5, NAP.z, NAP.yaw); };
  const big = (t) => t < 3.3 ? 0.55 + 0.45 * Math.sin(t * 1.9 - 1.2) : lerp(0.35, 1.7, smooth(3.2, 4.7, t)), front = (r) => 2.32 + 0.3 * r + 0.34 * (0.45 + 1.15 * r);
  let film = null, near = 0;
  M.brain = (dt) => {
    const t = film ? film.t : 0, a = M.m.a; Object.assign(a, MAYOR_REST); const one = smooth(5.55, 5.9, t), two = smooth(6.75, 7, t), rise = clamp((t - 7.55) / 1.25, 0, 1), arc = Math.sin(rise * PI); M.pos.set(NAP.x - S * rise * 0.8, bed + 1.5 + RISE * back(rise), NAP.z - C * rise * 0.8); M.yaw = NAP.yaw + Math.sin(t * 0.7) * 0.02;
    a.lid = 1 - one * 0.9; a.wink = one * (1 - two); a.eyeX = t > 6 && t < 6.75 ? Math.sin((t - 6) * 5) * 0.5 : 0; a.eyeY = smooth(6.1, 6.5, t) * 0.25 * (1 - rise) - rise * 0.35; a.brow = -0.2 + two * 1.1 * (1 - smooth(8.8, 9.2, t)) - smooth(8.8, 9.2, t) * 0.5; a.frown = 0.2 + smooth(8.7, 9.1, t) * 0.8; a.swim = 0.08 + arc * 0.7; a.pitch = 0.07 * (1 - rise) - arc * 0.3 + rise * 0.4; a.stand = rise * 0.9; a.fins = 0.12 + rise * 0.88; a.chest = rise + (t > 3.3 && t < POP ? 0.8 * smooth(3.3, 4.7, t) : 0);
    a.jaw = t > 8.95 && t < 9.75 ? 0.95 * Math.sin((t - 8.95) / 0.8 * PI) : 0; a.nod = t > 8.95 ? -0.1 * Math.sin(clamp((t - 8.95) / 0.8, 0, 1) * PI) : 0; a.twirl = t > 10.2 ? 0.5 : 0; M.m.write = t > 10.3 ? 1 : 0; if (t < POP) { M.zk = 1; M.blow(big(t), dt); } else M.snore(dt, false);
  };
  if (up) R.act = (a, b) => {
    const t = film ? film.t : 0, q = smooth(7.6, 8.3, t), n = t > 3.3 && t < 5.2 ? 1 : 0; a.munch = 0; a.lid = 0.1 - q * 0.1 + (t > POP && t < POP + 0.4 ? 0.8 : 0); a.brow = 0.8 * q + n * 0.4; a.feel = 0.35 + q * 0.6 + n * 0.4; a.smile = 0.4 - q * 0.3; a.head = n ? lerp(0.62, 0.8, smooth(3.3, 4.6, t)) - (t > POP ? 0.5 : 0) : -0.3 * q;
    if (n) { const f = front(big(Math.min(t, POP))) + 5.02 + 1.15 * (1 - smooth(3.3, POP, t)) + (t > POP ? 0.5 * smooth(POP, POP + 0.2, t) : 0), z = at(f, 0.35, 0); b.pos.x = z.x; b.pos.z = z.z; }
  };
  const poke = (t) => { const f = front(big(Math.min(t, POP))) + 0.62 + 0.85 * (1 - smooth(3.3, POP, t)); stand(f); P.pose = { h0: new V(-0.06, 0.78, 0.72), h1: new V(0.3, 0.42, 0.1), lean: 0.2 }; };
  const W = words(app, talk, [[8.9, 11.2, 'big', '*Halt!*']]);
  film = new Cinema(app, { mood: 'film', skipAfter: 1, see: false,
    shots: [
      { dur: 3.3, fov: 50, ease: 'out', from: [() => at(up ? 22.5 : 14, -4.4, up ? 6 : 4), () => at(4, 0.5, 2)], to: [() => at(up ? 19.8 : 12, -3.4, up ? 5 : 3.2), () => at(2.5, 0.2, 2)] },
      { dur: 1.9, fov: 44, from: [() => at(4.5, up ? 5.4 : 4.3, 2.3), () => at(up ? 3.9 : 3.5, 0, 2)], to: [() => at(4.4, up ? 4.9 : 3.8, 2.2), () => at(up ? 3.8 : 3.3, 0, 2)] },
      { dur: 2.4, fov: 38, enter: () => { near = 0; P.pose = null; stand(up ? 12.6 : 8.6); }, from: [() => at(5.3, 2.5, 2.1), () => M.m.at(0.28, 0.35, 2.3, new V())], to: [() => at(5, 1.9, 1.9), () => M.m.at(0.28, 0.35, 2.3, new V())] },
      { dur: 4, fov: 52, cam: (k) => { const e = 1 - Math.pow(1 - k, 2.4), q = M.m.at(0, 0.25, 1.2, new V()); return [at(lerp(8.8, 7.8, e), lerp(3.6, 2.5, e), lerp(2.2, RISE + 0.5, e)), q.setY(lerp(bed + 2, q.y + 0.35 + 1.35 * smooth(0.4, 0.6, k), smooth(0, 0.3, k)))]; } }
    ], captions: W.captions,
    events: [{ at: 0, fn: place, must: true }, ...W.events, { at: 3.3, fn: () => { near = 1; } }, { at: 9, fn: () => { film.shake = 0.5; app.bus.emit('lake', { s: 'halt', p: M.pos }); const n = M.m.nose(_a); app.fx.burst('bubble', n.x, n.y, n.z, 22, 3.4, { r: 0.6, up: 0.4 }); } }, { at: 9.6, fn: () => titleCard('HIS WORSHIP THE MAYOR', 'WHISKERBY', 'in office since the Year 640', 2300) }, { at: 0.001, must: true, fn: () => { app.prog.flags.mayorSeen = 1; } }],
    update: (dt, t) => { speak(app, talk, dt); if (near && !up) poke(t); lamp(_b.copy(at(7, 2, 5)), 13, '#bfe8d8', 0.55); },
    onEnd: () => { R.act = null; M.brain = null; P.pose = null; stand(up ? 12.6 : 8.6); M.zk = 0; M.zz.visible = false; M.pos.set(NAP.x - S * 0.8, bed + 1.5 + RISE, NAP.z - C * 0.8); M.was.copy(M.pos); M.vel.set(0, 0, 0); lake.at = 'home'; app.cam.yaw = NAP.yaw; app.cam.pitch = 0.1; lake.talk('may_0'); }
  }).start(); film.update(1e-4); return film;
}

// ---------- the bell ----------
const T1 = 1.55, HIT = 2.25, B1 = 4.3, BEAT = 2.31;      // the clapper is up; it catches; the first stroke; and every stroke after it
// a place on the shore, seen from Old Fennick: so far ahead of him (towards the lake), so far to his right, so high over his feet
const onShore = (f, r, h) => { const s = Math.sin(SHORE.yaw), c = Math.cos(SHORE.yaw); return new V(SHORE.x + s * f - c * r, LAKE_Y + 0.35 + h, SHORE.z + c * f + s * r); };
export function ringing(app, lake) {
  const P = app.player, R = app.riding.beetle, b = R.b, G = lake.G, M = lake.mayor, gy = CH.gy, bell = G.bellAt, u = BELL.uBell.value, talk = {}, at = (x, h, z) => new V(CH.x + x, gy + h, CH.z + z);
  let film = null, strokes = 0, hung = false; const hour = app.sky.time, up0 = new V(), bar = at(0, 8.25, 0), W0 = { x: CH.x - 7.8, z: CH.z + 15.6 }, W1 = { x: CH.x - 0.9, z: CH.z + 15.15 };
  lake.held = true; lake.hang.up = null;
  const place = () => {
    b.place(CH.x, CH.z + 4.35, PI, gy + 0.05); R.tossT = 0.21; R.tossed = true; b.m.a.head = -0.85; R.seat(1 / 60); app.cam.yaw = 0; b.m.hornTip(up0); app.scene.add(G.clapper); G.clapper.visible = true; G.clapper.position.copy(up0); G.here.visible = G.shaft.visible = false;
    // (it has waited until the evening)
    if (hour > 5.2 && hour < 18.35) { app.sky.time = 18.4; app.sky.apply(); } M.put(W0.x, bedAt(W0.x, W0.z) + 3.6, W0.z, 2.4);
  };
  R.act = (a, B, dt) => { const t = film ? film.t : 0; a.munch = 0; a.lid = t < 3 ? 0 : 0.12; a.head = t < 0.5 ? -0.85 : -0.42 + Math.sin(t * 1.4) * 0.03; a.headY = 0; a.brow = 0.7; a.feel = 0.9; a.smile = smooth(4.5, 5.4, t); a.h = t > B1 ? Math.max(0, Math.sin((t - B1) * 2.72)) * 0.07 : 0; };
  // the Mayor: hears it, shuts his eyes, and at the end he has his nose against the bubble
  M.brain = (dt) => {
    const t = film ? film.t : 0, a = M.m.a, k = smooth(15.5, 18.2, t), f = bedAt(W0.x, W0.z); Object.assign(a, MAYOR_REST); M.pos.set(lerp(W0.x, W1.x, k), lerp(f + 3.6 + Math.sin(t * 0.8) * 0.12, gy + 4.3, k), lerp(W0.z, W1.z, k)); M.yaw = lerp(2.46, 3.08, k) + (t < 11.6 ? 0.32 * (1 - smooth(9.7, 11.4, t)) : 0);
    a.fins = 0.45; a.stand = 0.5; a.chest = 0.4; a.lid = lerp(0.05, 0.96, smooth(11.4, 12.3, t)) * (1 - smooth(14, 14.4, t)); a.brow = 0.9 - 0.3 * smooth(12, 13, t); a.frown = -0.9; a.roll = Math.sin(t * 1.35) * 0.05 * smooth(11, 12, t); a.swim = 0.1 + Math.sin(k * PI) * 0.5; a.jaw = talk.who === 'mayor' && talk.t > 0 ? 0.15 + 0.35 * Math.abs(Math.sin(t * 7)) : 0; M.m.write = t > 20 ? 1 : 0;
  };
  const W = words(app, talk, [[12.5, 14.4, 'mayor', '...*There* it is.'], [20.4, 23.1, 'mayor', 'Write that down, Pinch.']]);
  film = new Cinema(app, { mood: 'film', skipAfter: 1.2, bars: true,
    shots: [
      { dur: 1.75, fov: 52, cam: (k) => { const e = 1 - Math.pow(1 - k, 2); return [at(3.1, 1.15 + e * 0.5, -5.6), at(lerp(0.2, 0, e), lerp(3.1, 6.6, e), lerp(1.8, 0.2, e))]; } },
      { dur: 1.75, fov: 46, from: [() => at(1.55, 5.35, 1.7), () => at(0, 7.35, 0)], to: [() => at(1.35, 5.55, 1.5), () => at(0, 7.45, 0)] },
      { dur: 2.7, fov: 52, ease: 'out', from: [() => at(-6.4, 4.1, 4.9), () => at(0, 6.9, 0)], to: [() => at(-7.4, 3.6, 5.6), () => at(0, 6.4, 0)] },
      { dur: 4, fov: 58, from: [() => new V(787, LAKE_Y - 4.6, 641), () => new V(812, gy + 1.5, 585)], to: [() => new V(784, LAKE_Y - 3.4, 647), () => new V(808, gy + 0.5, 600)] },
      { dur: 4.4, fov: 44, cam: (k) => { const q = M.m.at(0, 0.3, 1.6, new V()), d = lerp(6.6, 5.3, smooth(0, 1, k)); return [new V(q.x + Math.sin(M.yaw + 0.42) * d, q.y + 0.25, q.z + Math.cos(M.yaw + 0.42) * d), q.setY(q.y - 0.1)]; } },
      { dur: 4.5, fov: 44, enter: () => { lake.fen(true); camAt(app, onShore(-4.4, 1.5, 1.75), onShore(9, -0.4, 1.4)); }, from: [() => onShore(-4.4, 1.5, 1.75), () => onShore(9, -0.4, 1.25)], to: [() => onShore(-3.3, 1.75, 1.55), () => onShore(9, 0.3, 1.45)] },
      { dur: 4.3, fov: 55, from: [() => at(3.6, 2.3, -4.9), () => at(-0.1, 3.7, 7)], to: [() => at(3, 2.1, -5.8), () => at(-0.2, 3.9, 7)] }
    ], captions: W.captions,
    events: [{ at: 0, fn: place, must: true }, ...W.events, { at: 0.02, fn: () => app.bus.emit('lake', { s: 'whoosh', p: up0 }) }, { at: B1, must: true, fn: () => { app.prog.flags.lakeBell = 1; } }, { at: 1.75, fn: () => { app.sky.frozen = true; } }, { at: 21.2, fn: () => { P.cheerT = 1.4; } }],
    update: (dt, t) => {
      speak(app, talk, dt); const c = G.clapper, k = clamp(t / T1, 0, 1), e = 1 - Math.pow(1 - k, 2.2);
      if (!hung) { c.position.lerpVectors(up0, bar, e); c.position.y += Math.sin(k * PI) * 0.25; c.rotation.set((1 - e) * -PI * 2, 0, 0); if (Math.random() < 0.6) app.fx.one('gold', c.position.x + rand(-0.2, 0.2), c.position.y - 0.8, c.position.z + rand(-0.2, 0.2), 0, -0.4, 0, { life: 0.8, scale: 0.8 }); if (t > T1) c.position.y = bar.y - 0.35 * Math.sin(clamp((t - T1) / (HIT - T1), 0, 1) * PI) * 0.5; }
      if (t > HIT && !hung) { hung = true; c.visible = false; G.tongue.visible = true; G.swingV = 0.14; app.bus.emit('lake', { s: 'clank', p: bar, k: 1.4 }); app.fx.burst('gold', bar.x, bar.y - 0.3, bar.z, 26, 2.2, { up: 0.4 }); film.shake = 0.35; }
      if (t > B1 - 0.58 && strokes === 0 && !lake.go1) { lake.go1 = true; G.swing = 0; G.swingV = 1.62; }
      if (t > B1 + strokes * BEAT) { if (strokes > 0) G.swingV = 1.3 * Math.sign(G.swingV || 1); strokes++; app.bus.emit('lake', { s: 'bong', p: bell, k: strokes === 1 ? 1.2 : 1, film: true }); if (strokes === 1) { film.shake = 0.6; app.fx.burst('gold', bell.x, bell.y - 1.6, bell.z, 40, 5, { up: 0.2 }); } else BELL.uToll.value.set(0, 0.9); lake.wave0 = t; }
      // the ring of light runs out: through the wall of the bubble, over the roofs, to the edge of the village
      if (t > B1) { u.z = Math.min(95, (t - B1) * 15.5); u.w = 1.15 * (1 - smooth(70, 95, u.z)); if (strokes > 1) BELL.uToll.value.set((t - lake.wave0) * 24, 0.9 * (1 - clamp((t - lake.wave0) / 2.3, 0, 1))); lamp(_a.set(bell.x, bell.y - 2.6, bell.z), 15, '#ffd68a', 0.9 + 0.8 * Math.exp(-(t - lake.wave0) * 2)); }
      if (t > 10.2 && t < 14.6) lamp(M.m.at(1.6, 1.4, 4.4, _b), 9, '#ffcf8a', 0.95 * smooth(10.2, 11, t));
      const F = lake.fenOn; if (F && t > 14.6 && t < 19.1) { hatOff(F.v, t > 16.4); F.v.film.pose = t > 16.4 ? { h0: new V(-0.2, 0.5, 0.36), h1: new V(0.1, 0.52, 0.42), lean: 0.12 * smooth(16.4, 17.2, t) } : t > 15.8 ? { h0: new V(-0.2, 0.5, 0.36), h1: new V(0.12, lerp(0.5, 1.15, smooth(15.8, 16.3, t)), 0.3), lean: 0 } : { h0: new V(-0.2, 0.5, 0.36), h1: new V(0.2, 0.42, 0.3), lean: 0 }; F.v.film.look = [0, -0.1 - 0.25 * smooth(16.5, 17.4, t)]; }
    },
    onEnd: () => { lake.held = false; lake.go1 = false; R.act = null; M.brain = null; app.sky.frozen = false; BELL.uToll.value.set(0, 0); if (lake.fenOn) lake.fenOn.v.film.pose = null; lake.rung(); M.put(W0.x, bedAt(W0.x, W0.z) + 3.6, W0.z, 2.6); lake.at = 'chapel'; M.to = null; lake.show('chapel'); lake.barkT = 6; app.cam.yaw = 0; app.cam.pitch = 0.05; app.save(); }
  }).start(); film.update(1e-4); return film;
}
