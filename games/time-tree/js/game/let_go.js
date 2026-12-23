// The middle of Lantern Night (lantern_night.js). On Lantern Night you write one thing down, and then you let it go.
//   Hazel gives Sprig the first lantern, a spark comes down from the Tree to light it, and the light goes from hand to hand
//   through three ages; three, two, one; hundreds of lanterns over the valley, and the Tree golden behind them
//   and one of them who still holds on to his. He lets it go, and it goes higher than all the others
import { THREE, clamp, lerp, damp, smooth, lamp, rand } from '../core/engine.js';
import { words, speak } from './film_words.js';
import { roll, hero, camAt, clock, veil } from './homecoming.js';
import { KeeperStars, glowMatOf } from '../world/keeper_stars.js';
import { PAPER } from '../world/lanterns.js';
import { aside, clean, armsOf, setArms, setLan } from './party_film.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), PI = Math.PI, D2R = PI / 180, _p = new V(), _q = new V();
// everybody in rows, with their faces to the Tree: [z, [[who, x], …]]; me = Sprig
const ROWS = [[889.4, [['posy', 147.1], ['me', 148.45], ['orin', 149.8], ['vela', 151.2], ['skye', 152.5], ['vesper', 153.75], ['pixel', 155.05], ['pip', 156.25]]], [891.0, [['hazel', 147.7], ['rowan', 149.12], ['wren', 150.5], ['quill', 151.87], ['rook', 153.13], ['juno', 154.4], ['bramble', 155.65], ['lio', 156.9]]],
  [892.55, [['thistle', 146.5], ['fennick', 147.95], ['marigold', 149.75], ['cf3', 150.95], ['cf4', 151.9], ['juni', 152.95], ['oswin', 153.95], ['clover', 155.05], ['moss', 156.3]]], [894.0, [['tansy', 148.9], ['basil', 151.4], ['peony', 153.5]]]];
// what they have drawn on it (orin has written something)
const DREW = { me: '4', posy: '1', vela: 'n', skye: '5', vesper: 't', pixel: '9', pip: 'c', hazel: '1', rowan: 's', wren: 'f', quill: 'n', rook: '2', juno: '8', bramble: '7', lio: '5', thistle: 'w', fennick: '3', marigold: '2', cf3: '1', cf4: '1', juni: '6', oswin: 'm', clover: '4', moss: 'c', tansy: '2', basil: '4', peony: '1' };
const KEEP7 = [-5.5, 17.5];      // (where there is room for one more star: how far from north, how high)

export function letGo(app, party, next, H) {
  const E = app.eras.forest, T = party.town, P = app.player, g = party.at(150, 889), fx = app.fx, bus = app.bus, sc = E.scene, S = party.sky, talk = { t: 0, who: '' }, q = (x, y, z) => v3(x, g + y, z);
  // when things happen
  const GIVE = 3.1, CU = 5.0, MOTE = 5.6, LIT = 8.5, ROW = 11.0, STEP = 0.72, ALL = 17.0, C3 = 22.2, C2 = 23.2, C1 = 24.2, REL = 25.7, BACK = 32.1, HOLD = 41.0, LOOK = 46.3, FACE = 50.4, LET = 53.4, HIGH = 58.6, STARS = 65.6, SEVEN = 70.7, END = 76.2;
  // ---------- everybody, with a lantern of their own ----------
  const C = {}, list = []; let n = 0;
  ROWS.forEach(([z, L], row) => { for (const [id, x] of L) {
    const me = id === 'me', v = me ? null : T.find(id); if (!me && !v) continue; const own = id === 'orin', l = party.lantern(0, own ? { color: '#ffd08a', word: 'hello', ribbon: true } : { color: PAPER[(n * 3 + row) % 10], word: DREW[id] || '' });
    const c = C[id] = { id, v, me, l, row, x, z: z + Math.sin(n * 2.7) * 0.14, i: n, up: 0, want: 0, lit: 0, lift: 0, eye: [0, 0], lk: [0, 0], turn: 0, tw: 0, rig: me ? P.rig : v.rig, pose: armsOf(0), low: 0, go: 99 }; n++; list.push(c);
    c.F = { x: c.x, z: c.z, yaw: PI, pose: c.pose, look: c.lk }; if (v) { v.film = c.F; if (v.tool) v.tool.visible = false; } c.rig.root.add(l.root); setLan(l, 0); l.root.visible = true;
  } });
  // (the light goes along the first row, and from there to those behind)
  const first = ROWS[0][1].map(r => r[0]).filter(id => C[id]); first.forEach((id, i) => { C[id].at = id === 'me' ? LIT : id === 'posy' ? ROW + 1.4 : ROW + (i - 1) * STEP; }); for (const c of list) if (c.row) c.at = ROW + 1.2 + (c.x - 146.5) * 0.42 + c.row * 0.75 + (c.i % 3) * 0.12;
  // the first ones in the air are the ones they hold
  S.fill0 = true; party.fill(); list.forEach((c, i) => { if (c.id !== 'orin') { c.go = c.row * 0.16 + (c.i % 5) * 0.13 + (c.me ? 0.15 : 0.05); } });
  const aloft = () => {      // (now they are let go: from where the hands are)
    list.forEach((c, i) => { const k = i * 4; if (c.id === 'orin') { S.S.set([0, -500, 0, 9e8], k); return; } c.l.root.getWorldPosition(_p); S.S.set([_p.x, _p.y, _p.z, c.go], k); S.W[k] = 1.55 + (c.i % 4) * 0.2; S.W[k + 2] = 0; S.C.set([0, 0, 0], i * 3); const m = c.l.mat.uniforms.uCol.value; S.C.set([m.r, m.g, m.b], i * 3); });
    for (let i = list.length; i < party.hands; i++) { const k = i * 4, a = Math.random(); S.S[k] = 150 + (a < 0.5 ? rand(-13, 13) : rand(-4, 4)); S.S[k + 2] = a < 0.5 ? rand(895, 897) : rand(897, 912); S.S[k + 1] = party.at(S.S[k], S.S[k + 2]) + 1.3; S.S[k + 3] = rand(0.2, 2.6); }
    S.go(0); for (const c of list) if (c.id !== 'orin') { sc.attach(c.l.root); c.free = true; }
  };
  const big = () => { list.forEach((c, i) => { if (c.id !== 'orin') { S.W[i * 4 + 2] = 1; c.l.root.visible = false; } }); S.g.attributes.aV.needsUpdate = true; };
  // ---------- Hazel, the first lantern, and a spark from the Tree ----------
  const hz = C.hazel, me = C.me, or = C.orin, mote = new THREE.Sprite(glowMatOf(2.6, 1.7, 0.7)); mote.scale.setScalar(0.7); mote.visible = false; sc.add(mote); const M0 = q(150.6, 6.5, 881.5), motePath = new THREE.CatmullRomCurve3([M0, q(147.2, 3.9, 886.2), q(149.3, 2.3, 888.0), q(147.7, 1.35, 888.2), q(148.5, 0.62, 888.45)]);
  const stars = party.stars || (party.stars = new KeeperStars(sc)), seven = new THREE.Sprite(glowMatOf(2.2, 1.45, 0.62)); seven.visible = false; seven.renderOrder = -1; sc.add(seven);
  const w = words(app, talk, [
    [0.7, 3.6, 'hazel', 'The first one is yours, dear. *Somebody* has to start.'], [6.3, 8.9, 'hazel', 'Oh! ...I think the *Tree* wants to help.'],
    [ROW + 0.3, ROW + 3.2, 'rowan', 'On Lantern Night you write one thing down.'], [ROW + 3.5, ROW + 5.7, 'rowan', '*And then you let it go.*'], [ALL + 0.5, ALL + 4.8, 'rowan', 'For everyone who kept it. *Until the end.*'],
    [C3 + 0.1, C2 - 0.05, 'pip', '*Three!*'], [C2 + 0.1, C1 - 0.05, 'skye', '*Two!*'], [C1 + 0.1, REL - 0.2, 'pixel', '*ONE!*'],
    [HOLD + 0.5, HOLD + 3.1, 'young', 'If I let it go, it\'s *gone*.'], [HOLD + 3.6, HOLD + 5.0, 'me', 'Look up.'], [LOOK + 0.7, LOOK + 1.8, 'young', '...*Oh.*'], [LOOK + 2.1, LOOK + 3.9, 'young', 'It isn\'t gone.'], [FACE + 0.35, FACE + 2.8, 'young', 'It\'s just *further up*.'],
    [SEVEN + 0.6, SEVEN + 4.4, '', 'And for a while there were *seven*.']]);
  const rigs = { me: P.rig, young: or && or.rig }; for (const id of ['hazel', 'rowan', 'pip', 'skye', 'pixel']) if (C[id]) rigs[id] = C[id].rig;
  // his lantern: where it is at every moment after he has let it go
  const eyeH = v3(152, g + 62, 903), lookH = v3(60, g + 78, 700), eyeS = v3(-118, Math.max(E.groundAt(-118, 668), 0) + 26, 668), dir7 = v3(Math.sin(KEEP7[0] * D2R) * Math.cos(KEEP7[1] * D2R), Math.sin(KEEP7[1] * D2R), -Math.cos(KEEP7[0] * D2R) * Math.cos(KEEP7[1] * D2R)), start = v3(0, 0, 0), side = v3(0, 0, 0), fw = v3(0, 0, 0);
  const his = (t, out) => {
    if (t < HIGH) { const u = t - LET; return out.set(start.x + Math.sin(u * 0.9) * 0.1, start.y + 1.05 * u + 0.12 * u * u - (1 - Math.exp(-u * 1.5)) * 0.4, start.z - u * u * 0.03); }
    if (t < STARS) { const u = (t - HIGH) / (STARS - HIGH), cam = app.camera; cam.getWorldDirection(fw); side.set(-fw.z, 0, fw.x).normalize(); return out.copy(cam.position).addScaledVector(fw, 2.7 + u * 0.8).addScaledVector(side, lerp(-1.35, -0.75, u) + Math.sin(t * 0.9) * 0.05).add(_q.set(0, lerp(-0.85, 0.72, u) + Math.sin(t * 0.7) * 0.04, 0)); }
    const u = clamp((t - STARS) / (SEVEN - STARS), 0, 1), far = u < 0.4 ? lerp(3.1, 6.5, u / 0.4) : 6.5 * Math.pow(2400 / 6.5, Math.pow((u - 0.4) / 0.6, 1.25)), a = lerp(-14, KEEP7[0], smooth(0, 0.85, u)) * D2R, e = lerp(-2.5, KEEP7[1], Math.pow(u, 0.85)) * D2R; _q.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); return out.copy(eyeS).addScaledVector(_q, far);
  };
  let was = -1, first7 = false; const lampAt = v3(0, 0, 0), lampK = { k: 0 };
  P.gaze = P.gaze || new THREE.Vector3(); P.pose = me.pose; app.sky.time = 20.9; app.sky.apply(); hero(app, me.x, me.z, PI, true); camAt(app, q(150.1, 1.06, 886.5), q(148.35, 0.74, 889.3), 44); veil('#1a1030', { out: 0.9 });
  T.gaze = null; party.byte.film = { at: q(157.6, 2.2, 888.4), yaw: PI, face: 'happy' };

  roll(app, { mood: 'starlight', skipAfter: 0.8, captions: w.captions,
    shots: clean(app, [
      { dur: CU, from: [q(148.75, 1.02, 886.0), q(149.12, 0.72, 889.3)], to: [q(149.0, 0.95, 886.45), q(149.1, 0.7, 889.3)], fov: 42, hide: ['orin', 'vela'] },
      // a spark comes down
      { dur: LIT - CU - 0.7, from: [q(150.0, 0.85, 886.0), q(148.2, 1.5, 889.2)], to: [q(149.5, 0.9, 886.5), q(148.4, 1.0, 889.3)], fov: 50 },
      { dur: ROW - LIT + 0.7, from: [q(148.95, 0.92, 887.35), q(148.42, 0.74, 889.4)], to: [q(148.8, 0.9, 887.6), q(148.45, 0.78, 889.4)], fov: 36 },
      // from hand to hand
      { dur: ALL - ROW, from: [q(149.0, 0.98, 886.75), q(149.25, 0.76, 889.5)], to: [q(154.9, 1.02, 886.7), q(155.2, 0.76, 889.5)], fov: 44, ease: (k) => k },
      { dur: C3 - ALL, from: [q(150.8, 4.6, 881.6), q(151.4, 0.2, 890.6)], to: [q(151.2, 3.9, 882.4), q(151.5, 0.5, 890.8)], fov: 52 },
      // three, two, one
      { dur: C2 - C3, from: [q(156.0, 0.7, 887.45), q(156.2, 0.74, 889.4)], to: [q(156.05, 0.68, 887.65), q(156.2, 0.76, 889.4)], fov: 40 },
      { dur: C1 - C2, from: [q(152.8, 0.7, 887.4), q(152.55, 0.74, 889.4)], to: [q(152.75, 0.68, 887.6), q(152.55, 0.76, 889.4)], fov: 40 },
      { dur: REL - C1, from: [q(154.8, 0.74, 887.35), q(155.0, 0.78, 889.4)], to: [q(154.85, 0.72, 887.55), q(155.0, 0.82, 889.4)], fov: 40 },
      // up
      { dur: BACK - REL, cam: (k, t) => { const e = k * k * (3 - 2 * k); return [q(lerp(151.6, 151.2, e), lerp(1.3, 0.75, e), lerp(882.9, 884.3, e)), q(151.5, lerp(1.0, 9.6, smooth(0.08, 0.95, k)), lerp(890.6, 893.5, e))]; }, fov: 58 },
      { dur: HOLD - BACK, from: [q(150.6, 2.1, 901.4), q(128, 22, 720)], to: [q(161, 14, 929), q(114, 37, 700)], fov: 52 },
      // one of them still has his
      { dur: LOOK - HOLD, from: [q(150.75, 0.92, 886.95), q(149.3, 0.76, 889.4)], to: [q(150.5, 0.9, 887.2), q(149.3, 0.74, 889.4)], fov: 40 },
      { dur: FACE - LOOK, from: [q(151.35, 0.95, 891.75), q(147.0, 2.4, 886)], to: [q(151.2, 0.85, 891.6), q(146.2, 5.2, 885)], fov: 62, hide: ['hazel', 'rowan', 'wren', 'quill', 'fennick', 'marigold', 'cf3', 'cf4', 'thistle', 'tansy', 'basil', 'vela'] },
      { dur: LET - FACE, from: [q(150.35, 0.86, 887.55), q(149.72, 0.78, 889.4)], to: [q(150.2, 0.8, 887.8), q(149.74, 0.82, 889.4)], fov: 34 },
      // and it goes up, with a word on it
      { dur: HIGH - LET, cam: (k, t) => { his(LET + t, _p); const u = smooth(0.4, 4.6, t); const a = 0.22 + 2.6 * smooth(0.7, 5.1, t), R = 2.05 + 0.35 * u; return [v3(_p.x + Math.sin(a) * R, _p.y - lerp(0.25, 0.62, u), _p.z - Math.cos(a) * R), v3(_p.x - Math.cos(a) * 0.35 * u, lerp(g + 0.92, _p.y + 0.1 + 0.25 * u, smooth(0, 0.8, t)), _p.z - Math.sin(a) * 0.35 * u)]; }, fov: 42 },
      { dur: STARS - HIGH, from: [eyeH, lookH], to: [eyeH.clone().add(v3(-3, 11, -6)), lookH.clone().add(v3(-20, 26, 0))], fov: 55, ease: (k) => k },
      { dur: END - STARS, cam: (k, t) => { const u = smooth(0.8, 5.6, t), a = lerp(-5, -19.5, u) * D2R, e = lerp(6.5, 18.5, u) * D2R; return [v3(eyeS.x, eyeS.y + t * 0.25, eyeS.z), v3(eyeS.x + Math.sin(a) * Math.cos(e) * 100, eyeS.y + t * 0.25 + Math.sin(e) * 100, eyeS.z - Math.cos(a) * Math.cos(e) * 100)]; }, fov: 54 }
    ]),
    events: w.events.concat([
      { at: 0.01, fn: () => { app.audio.cue && app.audio.cue('starlight'); } },
      { at: MOTE, fn: () => { mote.visible = true; bus.emit('seedGlint', {}); } }, { at: LIT, fn: () => { mote.visible = false; for (let i = 0; i < 14; i++) fx.one('gold', motePath.points[4].x, motePath.points[4].y, motePath.points[4].z, rand(-0.8, 0.8), rand(0.2, 1.4), rand(-0.8, 0.8), { life: 0.9, scale: 0.6 }); } },
      ...list.map(c => ({ at: c.at, fn: () => { c.l.light(1); c.lit = 1; if (c.row < 2 || c.i % 3 === 0) bus.emit('lanternLit', { p: v3(c.x, g + 0.7, c.z), i: c.i }); } })),
      { at: REL - 0.1, fn: () => { app.audio.cue && app.audio.cue('letgo'); } },
      { at: REL, must: true, fn: (f, skipped) => { for (const c of list) c.l.light(1, true); aloft(); if (!skipped) { bus.emit('lanternsAll', {}); f.mood = 'letgo'; list.slice(0, 7).forEach((c, i) => bus.emit('lanternUp', { p: v3(c.x, g + 1, c.z), i })); } } },
      { at: BACK, fn: () => { party.birdFilm = true; } }, { at: HOLD, fn: () => { party.birdFilm = false; } },
      { at: LET, must: true, fn: (f, skipped) => { if (!or) return; or.l.root.getWorldPosition(start); sc.attach(or.l.root); or.free = true; if (!skipped) bus.emit('lanternUp', { p: start, i: 2 }); } },
      { at: HIGH, fn: () => { big(); S.t += 9; hero(app, 176, 940); if (party.nim) { const n = party.nim; n.fly([v3(300, g + 60, 860), v3(210, g + 84, 800), v3(140, g + 70, 760), v3(-40, g + 118, 560)], { dur: 9, calm: true }); } party.birdFilm = true; } },
      { at: STARS, fn: () => { hero(app, -118, 700); camAt(app, eyeS, v3(eyeS.x + 5, eyeS.y + 9, eyeS.z - 99)); app.sky.time = 21.9; app.sky.apply(); } }, { at: SEVEN, fn: () => { bus.emit('starUp', { i: 5 }); } },
      { at: END - 1.3, fn: () => veil('#0c0a24', { inn: 1.2 }) }
    ]),
    update: (dt, t, film) => {
      speak(app, talk, dt, null, rigs); const now = t - REL, hide = film.shots[film.shotAt(t)[0]].hide;
      for (const c of list) {
        c.F.hide = !!(hide && hide.includes(c.id)); const { F, pose } = c, busyLight = t > c.at - 0.55 && t < c.at + 0.5 && t < ALL && c.row === 0 && !c.me, gives = first.includes(c.id) && t > c.at + 0.2 && t < c.at + 0.2 + STEP + 0.15 && t > ROW - 0.4 && t < ALL && c.id !== 'pip' && c.id !== 'posy';
        // (to the one who has the light already, and then to the next)
        c.turn = damp(c.turn, busyLight ? (c.id === 'posy' ? -1 : 1) : gives ? -1 : 0, 9, dt); let yaw = PI + c.turn * 0.62, up = 0, lx = 0, ly = 0;
        if (t > C3 - 0.95 + c.row * 0.16) up = 1; if (t < C3) { ly = c.lit ? -0.55 + smooth(c.at + 0.8, c.at + 1.6, t) * 0.75 : t > ALL - 6 && c.row ? -0.2 : 0; if (busyLight) ly = -0.5; lx = -c.turn * 0.5; }
        else if (now < 0) { up = 1; ly = 0.3; }
        else if (c.id !== 'orin') { const u = now - c.go; up = 1; ly = 0.35 + smooth(-0.3, 0.8, u) * 0.65; pose.lean = 0; }
        else { up = t < LET - 1.1 ? 1 - smooth(REL + 0.7, REL + 1.8, t) : smooth(LET - 1.1, LET - 0.1, t); }
        // the first lantern: from Hazel to Sprig
        if (c.id === 'hazel' && t < CU + 0.5) { const k = smooth(GIVE - 0.9, GIVE, t), b = smooth(3.9, CU + 0.4, t); F.x = lerp(150.05, 149.62, k * (1 - b * 0.7)); F.z = 889.32; yaw = PI * 1.5 - 0.42 + 0.12 * b; ly = 0; lx = 0.3; } else if (c.id === 'hazel') { F.x = c.x; F.z = c.z; }
        if (c.me) { yaw = t < CU ? lerp(PI, PI / 2 + 0.42, smooth(0.3, 0.9, t) * (1 - smooth(4.0, 4.9, t))) : yaw; if (t < CU) { lx = -0.3; ly = t > GIVE - 0.3 ? -0.5 : 0; } if (t < ROW && t > CU) { ly = t < LIT - 0.4 ? 0.85 - smooth(LIT - 2, LIT - 0.6, t) * 1.3 : -0.5 + smooth(LIT + 1, LIT + 1.7, t) * 0.7; } if (t > ROW && t < ROW + 1.4) { yaw = PI - 0.62 * smooth(ROW - 0.3, ROW + 0.1, t) * (1 - smooth(ROW + 0.9, ROW + 1.4, t)); ly = -0.35; } }
        // the two of them, afterwards
        if (t > HOLD && t < HIGH && (c.me || c.id === 'orin')) {
          if (c.me) { up = 0; const a = smooth(HOLD + 1.6, HOLD + 2.3, t) * (1 - smooth(HOLD + 3.4, HOLD + 3.9, t)); yaw = PI - 0.75 * Math.max(a, smooth(FACE, FACE + 0.6, t) * (1 - smooth(LET + 0.3, LET + 1, t))); ly = a ? 0 : t < FACE ? 0.9 : t < LET ? 0.1 : 0.9; lx = 0; }
          else { const down = 1 - smooth(LOOK - 0.5, LOOK + 0.5, t); yaw = PI + 0.5 * smooth(HOLD + 1.9, HOLD + 2.5, t) * (1 - smooth(HOLD + 4.4, HOLD + 4.9, t)); ly = t < HOLD + 4.5 ? (t > HOLD + 2 && t < HOLD + 4.2 ? -0.1 : -0.65) : lerp(0.95, -0.65, down); if (t > FACE) ly = lerp(0.9, 0.25, smooth(FACE + 0.1, FACE + 0.5, t) * (1 - smooth(LET - 0.5, LET, t))); }
        }
        // hands: up with the lantern, and a little later they come down again
        if (c.free) { const u = c.id === 'orin' ? t - LET : now - c.go; up = c.id === 'orin' || c.id === 'me' ? 1 - smooth(1.1, 2.2, u) * 1.15 : 1 - smooth(12.6 + (c.i % 4) * 0.2, 13.8, u) * 1.15 - (u > 2 ? 0.22 + 0.2 * Math.sin(t * (c.v && c.v.def.kid ? 9 : 5.5) + c.i) * (c.i % 3 ? 1 : 0.2) : 0); }
        c.up = damp(c.up, up, 11, dt); setArms(pose, c.up); if (c.free) { const u = c.id === 'orin' ? 0 : now - c.go, hi = c.up > 0.35 ? smooth(1.6, 2.6, u) : 0; if (c.up < 0.1) { pose.h0.x = -0.3; pose.h1.x = 0.3; pose.h0.z = pose.h1.z = 0.2; } else { const s = Math.sin(t * 5.5 + c.i), one = c.i % 3; pose.h0.set(-lerp(0.21, 0.42, hi), pose.h0.y + hi * (0.22 + (one !== 1 ? s * 0.1 : 0)), lerp(pose.h0.z, 0.06, hi)); pose.h1.set(lerp(0.21, 0.42, hi), pose.h1.y + hi * (0.22 - (one !== 2 ? s * 0.1 : 0)), lerp(pose.h1.z, 0.06, hi)); } } pose.lean -= clamp(ly, 0, 1) * 0.16; pose.bob = c.lit && t < REL && t > C3 ? Math.abs(Math.sin(t * 6.2 + c.i)) * 0.03 : 0; c.lk[0] = damp(c.lk[0], lx, 8, dt); c.lk[1] = damp(c.lk[1], ly, 7, dt); F.yaw = yaw;
        const L = c.l; if (!c.free) { const hers = c.me && t < GIVE + 0.35; if (hers && hz) { const k = smooth(GIVE - 0.2, GIVE + 0.35, t); hz.rig.root.updateWorldMatrix(true, false); P.rig.root.updateWorldMatrix(true, false); _p.set(0, 0.43, 0.53).applyMatrix4(hz.rig.root.matrixWorld); _q.set(0, 0.43, 0.53).applyMatrix4(P.rig.root.matrixWorld); _p.lerp(_q, k); P.rig.root.worldToLocal(_p); L.root.position.copy(_p); } else setLan(L, c.up); if (c.id === 'hazel') L.root.visible = t > CU + 0.4; }
        else if (c.id !== 'orin') { const k = Math.min(1, Math.max(0, now - c.go)); S.at(c.i, L.root.position); L.root.rotation.x = damp(L.root.rotation.x, Math.sin(t * 0.8 + c.i) * 0.1 * k, 3, dt); L.root.rotation.z = Math.sin(t * 0.9 + c.i * 2) * 0.09 * k; L.root.rotation.y += dt * 0.12 * Math.sin(c.i) * k; }
        L.update(dt); if (c.me) { P.yaw = yaw; P.gaze.set(c.lk[0], c.lk[1], 0); }
      }
      // the spark
      if (mote.visible) { const u = clamp((t - MOTE) / (LIT - MOTE), 0, 1); motePath.getPoint(1 - Math.pow(1 - u, 1.7), mote.position); mote.scale.setScalar(0.62 + Math.sin(t * 13) * 0.08); if (Math.random() < dt * 40) fx.one('gold', mote.position.x, mote.position.y, mote.position.z, rand(-0.25, 0.25), rand(-0.2, 0.25), rand(-0.25, 0.25), { life: 1.1, scale: 0.42 }); }
      // his lantern
      if (or && or.free && t >= LET) { const r = or.l.root; his(t, r.position); if (t < HIGH) r.rotation.set(Math.sin(t * 0.9) * 0.05, PI - 0.22 - 2.6 * smooth(0.9, 5.3, t - LET) + Math.sin((t - LET) * 0.9) * 0.1, Math.sin(t * 1.1) * 0.05); else if (t < STARS) { r.rotation.set(0.05, Math.atan2(app.camera.position.x - r.position.x, app.camera.position.z - r.position.z) + lerp(0.7, -0.55, (t - HIGH) / (STARS - HIGH)), Math.sin(t) * 0.05); } else { const d = r.position.distanceTo(eyeS); r.visible = d < 420; r.scale.setScalar(1 + d * 0.004); r.rotation.set(0.05, Math.atan2(eyeS.x - r.position.x, eyeS.z - r.position.z) + lerp(0.45, -0.3, smooth(0, 2.4, t - STARS)), Math.sin(t) * 0.05); seven.visible = d > 9; seven.position.copy(r.position); seven.scale.setScalar(d * 0.092 * (1 + Math.sin(t * 2.1) * 0.12) * smooth(9, 60, d)); if (t > SEVEN) seven.scale.multiplyScalar(1 + Math.exp(-(t - SEVEN) * 1.5) * 1.5); stars.big = 1.7 + 0.9 * (t > SEVEN ? smooth(SEVEN + 0.3, SEVEN + 0.8, t) * Math.exp(-(t - SEVEN - 0.3) * 1.1) : 0); } }
      stars.update(dt, app.camera, app.sky.night * smooth(REL, REL + 6, t));
      if (party.birdFilm && t < HOLD) { const u = (t - BACK) / (HOLD - BACK); party.bird.pose(u > 0.4 && u < 0.7 ? 'fly' : 'glide', { roll: 0.16 }).at(lerp(60, 230, u), g + lerp(40, 52, u), lerp(720, 800, u), Math.atan2(170, 80)); }
      else if (party.birdFilm && t > HIGH && t < STARS) { const u = (t - HIGH) / (STARS - HIGH); party.bird.pose(u > 0.3 && u < 0.62 ? 'fly' : 'glide', { roll: -0.2 }).at(lerp(176, 70, u), g + lerp(57, 92, u), lerp(906, 776, u), Math.atan2(-106, -130)); }
      // ---------- the light ----------
      // (first almost dark; then it goes from hand to hand; then it is everywhere, and then it goes up)
      let k = 0, r = 9; party.glow = 0;
      if (t < LIT) { const u = smooth(MOTE + 0.4, LIT - 0.6, t); lampAt.set(149.4, g + 2.2, 886.7); if (mote.visible) lampAt.lerp(_p.copy(mote.position).add(_q.set(0, 0.1, -0.5)), u); k = lerp(3.4, 1.7, u); r = lerp(15, 8, u); } else if (t < ROW) { lampAt.set(148.6, g + 0.95, 888.0); k = 1.7 + 0.9 * smooth(LIT, LIT + 0.7, t); r = 8; }
      else if (t < ALL) { const u = (t - ROW) / STEP; lampAt.set(148.6 + Math.min(u, 11) * 0.62, g + 1.35, 887.5); k = 2.4 + 0.16 * u; r = 8 + u * 0.7; }
      else if (t < REL) { const s = t < C3; lampAt.set(s ? 151 : t < C2 ? 156 : t < C1 ? 152.7 : 155, g + (s ? 3.4 : 1.15), s ? 886.6 : 887.7); k = s ? 6.2 : 2.3; r = s ? 22 : 8; }
      else if (t < HOLD) { const u = now; lampAt.set(150.5, g + 3.2 + u * 1.7, 888 - u * 0.4); k = (6.5 + u * 3.2) * (1 - smooth(6, 15, u) * 0.55); r = 24 + u * 3; }
      else if (t < HIGH) { if (or) { or.l.root.getWorldPosition(lampAt); lampAt.z -= 0.55; } k = t < LOOK ? 2.1 : t < FACE ? 1.7 : 1.9; r = 9; }
      if (k > 0) { const fl = 1 + Math.sin(t * 8.1) * 0.03 + Math.sin(t * 13) * 0.025; lamp(lampAt, r, '#ffb257', k * fl); }
      if (P.gaze && t > HIGH) P.gaze.set(0, 0, 0); was = t;
    },
    onEnd: (skipped) => {
      for (const c of list) { if (c.v) { c.v.film = null; c.v.aside = false; if (c.v.tool) c.v.tool.visible = true; c.v.rig.talk = 0; } c.l.dispose(); const i = party.lights.indexOf(c.l); if (i >= 0) party.lights.splice(i, 1); }
      list.forEach((c, i) => { if (c.id !== 'orin') S.W[i * 4 + 2] = 1; }); S.go(Math.max(S.t, 40)); P.rig.talk = 0; P.pose = null; P.gaze = null; mote.removeFromParent(); mote.material.dispose(); seven.removeFromParent(); seven.material.dispose(); party.byte.film = null; party.birdFilm = false; party.glow = 13;
      if (party.nim) party.nimHome(); aside(app); T.hour = -1; hero(app, 176, 912); app.sky.time = 21; app.sky.apply(); stars.update(0.016, app.camera, app.sky.night); next();
    } });
}
