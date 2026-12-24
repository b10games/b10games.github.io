// The Last Cloud Dragon: how Sprig finds Nimbus and they become friends for life. It cannot be bought, caught or
// beaten; it wants to be asked nicely, in its own language:
//   climb   up the Wind Stair, four columns of warm air from the Crystal Hollows to the Roost. They blow only for
//           somebody the winds know (Halcyon's Plume, roc_story.js)
//   trust   come close: it looks away, pricks its ears, and then it LOOKS (stand still!)
//   song    its lonely song has a second voice that nobody ever sang: call and answer, note by note
//   play    catch the glowing tip of its tail, three times
//   eggs    the Gloom comes for the last two eggs in the sky, in three waves; Nimbus fights beside Sprig
//   bond    the spiral on its brow and the one on Sprig's leaf light up together, and they fly (a film that ends with
//           Sprig holding the reins, in the air)
//   fly     home to Aerie, where everybody looks up
// Everything it has done is a flag in the save (nimStair, nimMet, nimTrust, nimSong, nimPlay, nimEggs, nimbus), so it
// goes on where it was. `DragonRiding` (actors/dragon.js) owns the tale and runs it every frame.
import { THREE, clamp, lerp, damp, smooth, wrapAngle, rand, TAU, worldMat, glowMat, blobGeo, tubeGeo, merge } from '../core/engine.js';
import * as T from '../world/sky_terrain.js';
import { NEST, OUT } from '../world/roost_nest.js';
import { NIMBUS, VOID } from '../actors/nimbus.js';
import { Enemy } from '../actors/enemies.js';
import { Cinema, titleCard } from './cinema.js';
import { LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import './roc_story.js';                  // (its quest leads on to this one)

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _d = new V(), F = g => g.prog.flags, Q = g => g.quests, pick = L => L[Math.floor(Math.random() * L.length)];
const isl = id => T.ISLANDS.find(I => I.id === id), DRAFT = T.STAIR.map(i => T.UPDRAFTS[i]),
  // the edge of the Crystal Hollows under the Wind Stair: from here one sees it wake
  EDGE = (() => { const H = isl('hollows'), a = Math.atan2(DRAFT[0][1] - H.z, DRAFT[0][0] - H.x), r = T.rimAt(H, a) * 0.88; return [H.x + Math.cos(a) * r, H.z + Math.sin(a) * r]; })(), STEPS = ['stair1', 'stair2', 'stair3'].map(isl), AERIE = [500, 150];
// out of the nest's mouth and over the grass: d metres out, o to the left
const at = (d, o = 0) => [NEST.x + OUT[0] * d + OUT[1] * o, NEST.z + OUT[1] * d - OUT[0] * o], OUTYAW = Math.atan2(OUT[0], OUT[1]);
const tale = g => { const R = g.eras && g.eras.sky && g.eras.sky.sys ? g.eras.sky.sys.riding : g.riding; return R && R.tale; };
// its tune: four notes and their colours
const KEYS = [['KeyW', 'ArrowUp', 'W', 0, '#7fe9ff'], ['KeyA', 'ArrowLeft', 'A', 2, '#ffd35c'], ['KeyS', 'ArrowDown', 'S', 7, '#ff9ad5'], ['KeyD', 'ArrowRight', 'D', 9, '#b99bff']], ROUNDS = [3, 4, 5];
const RGB = KEYS.map(k => { const c = new THREE.Color(k[4]); return [c.r * 1.5, c.g * 1.5, c.b * 1.5]; });
const WAVES = [[['stormling', 3]], [['harrier', 2], ['stormling', 2]], [['shardling', 2], ['harrier', 2], ['stormling', 1]]], TAGS = [5.5, 6.8, 7.9];
const AWAY = ['preen', 'sniff', 'tilt', 'yawn', 'shake'];

// ---------- an eye above its head: does it see Sprig? ----------
class Eye {
  constructor(scene) {
    const c = this.c = document.createElement('canvas'); c.width = c.height = 128; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false, toneMapped: false })); this.m.scale.setScalar(0.085); this.m.renderOrder = 20; this.m.visible = false; this.key = ''; scene.add(this.m);
  }
  // open: 0 shut, 0.5 half, 1 wide; alarm 0..1 (the ring round it)
  set(open, alarm) {
    const key = Math.round(open * 6) + '/' + Math.round(alarm * 30); if (key === this.key) return; this.key = key; const g = this.c.getContext('2d'), col = open > 0.8 ? '#ff7a6b' : open > 0.3 ? '#ffd35c' : '#9ff4ff'; g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(12,14,34,.55)'; g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.fill(); g.lineWidth = 9; g.lineCap = 'round'; if (alarm > 0.02) { g.strokeStyle = '#ff6a5a'; g.beginPath(); g.arc(64, 64, 55, -TAU / 4, -TAU / 4 + alarm * TAU); g.stroke(); }
    g.strokeStyle = g.fillStyle = col; g.lineWidth = 7; const h = 22 * open;
    if (open < 0.2) { g.beginPath(); g.arc(64, 44, 32, TAU * 0.09, TAU * 0.41); g.stroke(); for (const q of [-0.5, 0, 0.5]) { const a = TAU * 0.25 + q; g.beginPath(); g.moveTo(64 + Math.cos(a) * 33, 44 + Math.sin(a) * 33); g.lineTo(64 + Math.cos(a) * 44, 44 + Math.sin(a) * 44); g.stroke(); } }
    else { g.beginPath(); g.moveTo(30, 64); g.quadraticCurveTo(64, 64 - h * 2, 98, 64); g.quadraticCurveTo(64, 64 + h * 2, 30, 64); g.stroke(); g.beginPath(); g.arc(64, 64, Math.max(5, 12 * open), 0, TAU); g.fill(); }
    this.tex.needsUpdate = true;
  }
}

export class NimbusTale {
  constructor(app, era, R) {
    this.app = app; this.era = era; this.R = R; this.n = R.n; this.t = 0; this.wildT = 4; this.stairOn = -1; this.eye = new Eye(era.scene);
    this.gy = T.height(NEST.x, NEST.z); this.nest = era.roost; const [x, z] = at(5, -1.5); this.bed = { x: NEST.x - 1.6, y: this.gy + 0.25, z: NEST.z + 5.2, yaw: OUTYAW }; this.stand = { x: at(18)[0], z: at(18)[1], yaw: OUTYAW }; this.stand.y = T.height(this.stand.x, this.stand.z);
    R.home = this.bed; this.way = 0;
  }
  get F() { return this.app.prog.flags; }
  get stage() { const f = this.F; return f.nimbus ? 'friend' : f.nimEggs ? 'bond' : f.nimPlay ? 'eggs' : f.nimSong ? 'play' : f.nimTrust ? 'song' : f.nimMet ? 'trust' : 'wild'; }
  // every time Sprig arrives in the Sky Isles
  enter() {
    this.stop(); this.stairOn = -1; this.way = 0; const n = this.n; if (this.stage === 'friend') return;
    n.friend = this.stage !== 'wild' && this.stage !== 'trust'; n.m.root.visible = true; n.path = null; n.air = false; n.g = null; n.place(this.bed.x, this.bed.y, this.bed.z, OUTYAW); this.rest(); n.finish(0.016);
  }
  // out of the nest to its place in front of it, then `then` (at once when it is there already)
  comeOut(then, r = 7) { const n = this.n, S = this.stand; if (n.path) return; if (!n.air && Math.hypot(n.pos.x - NEST.x, n.pos.z - NEST.z) > 14.5 && Math.hypot(n.pos.x - S.x, n.pos.z - S.z) < r) { then(); return; } n.brain = null; n.g = null; n.look = null; if (!n.air) n.leap(); const P = this.app.player.pos; let q = S; if (r > 5 && Math.hypot(P.x - S.x, P.z - S.z) < 9) { const o = (P.x - S.x) * OUT[1] - (P.z - S.z) * OUT[0] > 0 ? -11 : 11, [x, z] = at(20, o); q = { x, y: T.height(x, z), z }; } n.land(q, { yaw: OUTYAW, onEnd: then }); this.br = 'fly'; }
  // drop whatever is going on (Sprig went away, or was knocked out)
  stop() {
    const n = this.n; this.sn = null; this.tg = null; if (this.sg) this.songEnd(false); if (this.fg) this.fightOff(); this.eye.m.visible = false; if (this.stage !== 'friend') { n.brain = null; n.base.shine = 0.1; }
  }
  near(P, r) { return P.pos.y > this.gy - 34 && Math.hypot(P.pos.x - NEST.x, P.pos.z - NEST.z) < r; }
  say(html) { this.app.hud.toast(html, NIMBUS.color); }
  done(flag) { this.F[flag] = 1; if (this.app.quests && this.app.quests.update) { this.app.quests.t = 0; this.app.quests.update(0); } if (this.app.save) this.app.save(); }

  // ---------- every frame in the Sky Isles ----------
  update(dt) {
    const app = this.app, P = app.player, f = this.F, n = this.n; this.t += dt;
    const q = app.quests; if (q && q.state && q.state('roc') === 'done' && q.state('nimbus') === -1 && !f.nimbus && app.state === 'play' && (this.qT = (this.qT || 0) + dt) > 7) { this.qT = 0; q.start('nimbus'); }
    // the Wind Stair blows once somebody with the Plume has seen it (the film lights it, column by column)
    const on = f.nimStair || f.nimbus ? 1 : 0; if (on !== this.stairOn && !(app.director && this.lighting)) { this.stairOn = on; for (const i of T.STAIR) this.era.setDraftOn(i, on); }
    if (this.nest && this.nest.update && (this.near(P, 160) || app.director)) this.nest.update(dt, this.t);
    if (this.wig) this.wigTick(dt);
    if (this.fg) this.fightTick(dt); if (this.tg) this.tagTick(dt); if (this.sn) this.sneakTick(dt); this.eyeTick(dt);
    if (app.state !== 'play') return; const st = this.stage;      // (asked for here, not at the top: a fight that has just been won changes it)
    if (st === 'wild') {
      this.wild(dt); const c0 = DRAFT[0]; if (f.plume && !f.nimStair && P.ground && !P.ride && Math.hypot(P.pos.x - c0[0], P.pos.z - c0[1]) < 85 && P.pos.y > 40) this.stairFilm();
      // (somebody who comes gliding never lands to look: then it wakes right under the leaf)
      else if (f.plume && !f.nimStair && P.mode === 'glide' && Math.hypot(P.pos.x - c0[0], P.pos.z - c0[1]) < 48 && P.pos.y > 20 && P.pos.y < c0[3] - 20) this.stairWake();
      else if (P.ground && this.near(P, 66)) this.meet(); return;
    }
    // later: when Sprig is near, whatever comes next; when Sprig is gone, back to the nest
    const here = P.ground && this.near(P, 75), left = !this.near(P, 120);
    if (st === 'friend') { this.friendly(); return; }
    if (left && (this.sn || this.tg || this.fg)) { this.stop(); this.goHome(); }
    if (left || n.path) return;
    if (st === 'trust') { if (here && !this.sn) this.sneakStart(); }
    else if (st === 'song' || st === 'play') { if (this.tg || this.sg) return; if (here && this.br !== 'wait') this.comeOut(() => this.wait(), 34); else if (!here && this.br === 'wait' && !this.near(P, 95)) this.goHome(); }
    else if (st === 'eggs') { if (here && !this.fg && P.mode !== 'ko') { if (!f.nimAlarm) this.alarmFilm(); else this.fightStart(); } }
    else if (st === 'bond' && here && this.near(P, 60)) this.bondFilm();
  }

  // ---------- before anybody knows it: circles over the Roost, then the nest, and a song nobody answers ----------
  wild(dt) {
    const n = this.n; if (n.path) return; if (!n.brain) this.rest(); this.wildT -= dt; if (this.wildT > 0) return;
    if (this.circling) { this.circling = false; this.wildT = rand(40, 70); this.goHome(); } else { this.circling = true; this.wildT = rand(26, 44); n.leap(); this.circle(); }
  }
  circle(r = 120, h = 52) {
    const n = this.n, R = this.R; let a = Math.atan2(n.pos.x - NEST.x, n.pos.z - NEST.z); n.air = true; n.state = 'circle'; n.look = null;
    n.brain = (dt) => { a += dt * 0.24; const rr = Math.min(r, 20 + this.t * 0 + Math.hypot(n.pos.x - NEST.x, n.pos.z - NEST.z) + 22); R.steerTo(dt, _a.set(NEST.x + Math.sin(a + 0.5) * rr, this.gy + h + Math.sin(this.t * 0.4) * 12, NEST.z + Math.cos(a + 0.5) * rr), 30); };
  }
  goHome(then) { const n = this.n; n.brain = null; n.look = null; if (!n.air) n.leap(); n.land(this.bed, { yaw: OUTYAW, speed: 24, onEnd: () => { this.rest(); if (then) then(); } }); }
  rest() {
    const n = this.n; let gT = rand(3, 8), sT = rand(6, 14); n.mood = 'sit'; n.state = 'idle'; this.br = 'rest';
    n.brain = (dt) => {
      n.mood = 'sit'; n.look = n.gaze(dt); n.move(dt, null, 0); n.groundPose(dt); gT -= dt; sT -= dt; if (n.g) return;
      if (sT <= 0 && this.F.nimbusCall) { sT = rand(26, 48); n.gesture('sing'); } else if (gT <= 0) { gT = rand(6, 13); n.gesture(pick(['preen', 'tilt', 'yawn', 'sniff'])); }
    };
  }
  // a friend, but not yet a steed: it stands and waits for Sprig
  wait(mood = 'sit') { const n = this.n, P = this.app.player; let gT = 3; this.br = 'wait'; n.brain = (dt) => { const d = n.pos.distanceTo(P.pos); n.mood = mood; n.look = 'hero'; if (d > 5 && Math.abs(wrapAngle(Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z) - n.yaw)) > 1.1) { n.mood = 'stand'; n.face(dt, Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), 0.3); } else n.move(dt, null, 0); n.groundPose(dt); if ((gT -= dt) <= 0 && !n.g) { gT = rand(5, 9); n.gesture(pick(d < 9 ? ['chirp', 'nod', 'tilt'] : ['chirp', 'flutter', 'tilt'])); } }; }
  // what E does close to it: { id, name, verb, pos, use } (sky_systems.js asks)
  talker(P) {
    const n = this.n, st = this.stage; if ((st !== 'song' && st !== 'play') || this.sg || this.tg || n.air || n.path || Math.abs(P.y - n.pos.y) > 3.5) return null; const h = n.m.headWorld(_a); if (Math.min(Math.hypot(P.x - h.x, P.z - h.z), Math.hypot(P.x - n.pos.x, P.z - n.pos.z)) > 5.2) return null;
    return { id: 'nimbus', name: 'Nimbus', verb: st === 'song' ? 'Sing with' : 'Play tag with', pos: h.clone(), use: () => st === 'song' ? this.songStart() : this.tagStart() };
  }

  // ---------- the way up ----------
  // the next column or step of the Wind Stair, for the marker
  next() {
    const H = this.app.player, P = H.pos, f = this.F; if (!f.nimStair) return [EDGE[0], EDGE[1], T.height(EDGE[0], EDGE[1]) + 3]; const W = []; DRAFT.forEach((c, i) => { W.push([c[0], c[1], c[3] - 34, 16, 1]); if (STEPS[i]) W.push([STEPS[i].x, STEPS[i].z, STEPS[i].y, 16, 0]); }); W.push([at(40)[0], at(40)[1], this.gy, 50, 0]);
    // (fallen back down: from the start again)
    if (this.way > 0 && P.y < W[this.way - 1][2] - (W[this.way - 1][4] ? 60 : 26)) { this.way = 0; for (let k = W.length - 1; k > 0; k--) if (!W[k][4] && P.y > W[k][2] - 3 && Math.hypot(P.x - W[k][0], P.z - W[k][1]) < 40) { this.way = k + 1; break; } }
    for (let k = this.way; k < W.length - 1; k++) { const w = W[k]; if (Math.hypot(P.x - w[0], P.z - w[1]) < w[3] && P.y > w[2] - 3 && (w[4] || H.ground || H.st > 50)) this.way = k + 1; }      // (a tired Sprig rests on the steps between)
    const w = W[Math.min(this.way, W.length - 1)]; return w[4] ? [w[0], w[1], clamp(P.y + 14, w[2] - 60, w[2] + 20), H.ground && H.st < 60 ? 'Catch your breath' : 'Rising air', 'air'] : [w[0], w[1], w[2] + 4, 'Land here', 'land'];
  }
  stairWake() {
    const app = this.app; this.done('nimStair'); this.stairOn = 1; for (const i of T.STAIR) this.era.setDraftOn(i, 1);
    DRAFT.forEach((c, i) => { for (let k = 0; k < 5; k++) app.fx.burst('mote', c[0], c[3] - 130 + k * 26, c[1], i ? 9 : 18, 9, { up: 1.4, range: 900 }); }); app.bus.emit('gust');
    this.say('Halcyon\'s Plume tugs at your leaf, and the winds <i>know</i> it: <b>the Wind Stair</b> wakes. Let go of the keys, and it carries you up.');
  }
  stairFilm() {
    const app = this.app, P = app.player, E = this.era, n = this.n, c0 = DRAFT[0], back = new V(P.pos.x - c0[0], 0, P.pos.z - c0[1]).normalize(), side = new V(0.835, 0, -0.55), pts = [];
    DRAFT.forEach((c, i) => { pts.push(new V(c[0], c[3] - 50, c[1])); if (STEPS[i]) pts.push(new V(STEPS[i].x, STEPS[i].y + 10, STEPS[i].z)); }); pts.push(new V(NEST.x, this.gy + 26, NEST.z)); const curve = new THREE.CatmullRomCurve3(pts);
    this.lighting = true; P.vel.set(0, 0, 0); P.yaw = Math.atan2(-back.x, -back.z);
    const light = i => { E.setDraftOn(T.STAIR[i], 1); const c = DRAFT[i]; for (let k = 0; k < 5; k++) app.fx.burst('mote', c[0], c[3] - 130 + k * 26, c[1], 14, 9, { up: 1.4, range: 900 }); app.bus.emit('gust'); };
    n.brain = null; n.path = null; n.place(NEST.x + 60, this.gy + 58, NEST.z + 40, 0); this.circling = true; this.wildT = 30; this.circle(96, 54);
    new Cinema(app, {
      mood: 'film', skipAfter: 1,
      shots: [
        { dur: 2.6, from: [() => P.pos.clone().addScaledVector(back, 6.5).add(new V(0, 2.6, 0)), () => new V(c0[0], P.pos.y + 16, c0[1])], to: [() => P.pos.clone().addScaledVector(back, 5.2).add(new V(0, 2.2, 0)), () => new V(c0[0], P.pos.y + 34, c0[1])] },
        { dur: 5.6, cam: (k) => { const e = k * k * (3 - 2 * k), l = curve.getPoint(Math.min(1, e * 0.9 + 0.08)), p = curve.getPoint(e * 0.8).addScaledVector(side, 86 - e * 14).add(new V(0, 6 + e * 22, 0)); return [p, l]; }, fov: 62 },
        { dur: 3.4, cam: (k) => { const [x, z] = at(118, 26 - k * 12); return [new V(x, this.gy + 12 + k * 5, z), new V(NEST.x, this.gy + 34, NEST.z).lerp(n.pos, 0.6)]; }, fov: 46 },
        { dur: 1.4, from: [() => P.pos.clone().addScaledVector(back, 9).add(new V(0, 4, 0)), () => new V(c0[0], P.pos.y + 10, c0[1])], to: [() => P.pos.clone().addScaledVector(back, 5.6).add(new V(0, 2.4, 0)), () => new V(c0[0], P.pos.y + 8, c0[1])] }
      ],
      events: [0, 1, 2, 3].map(i => ({ at: 1.1 + i * 1.65, fn: () => light(i), must: true })).concat([{ at: 8.3, fn: () => { n.voice('song'); } }]),
      captions: [{ at: 0.6, until: 3.4, text: 'Halcyon\'s Plume tugs at your leaf. The winds <i>know</i> it.' }, { at: 3.9, until: 7.6, text: 'One after another they wake: a <b>stair of wind</b>, all the way up.' }, { at: 8.5, until: 11.4, text: 'And at the top of it, somebody is singing.' }],
      onEnd: () => { this.lighting = false; this.stairOn = 1; for (const i of T.STAIR) E.setDraftOn(i, 1); app.cam.yaw = Math.atan2(-back.x, -back.z) + Math.PI; app.cam.snap(P.pos, app.cam.yaw); this.done('nimStair'); this.say('<b>The Wind Stair.</b> Glide into the first column and let go of the keys: it carries you up.'); }
    }).start();
  }

  // ---------- trust ----------
  meet() {
    const app = this.app, P = app.player, n = this.n, S = this.stand, toward = Math.atan2(S.x - P.pos.x, S.z - P.pos.z), d = new V(Math.sin(toward), 0, Math.cos(toward)), side = new V(OUT[1], 0, -OUT[0]), s = side.dot(_a.subVectors(P.pos, _b.set(S.x, 0, S.z))) > 0 ? -1 : 1, at0 = new V(S.x, S.y, S.z), o = new V(OUT[0], 0, OUT[1]);
    P.vel.set(0, 0, 0); P.yaw = toward; this.circling = false;
    // (too close to where it lands? a few steps back)
    if (Math.hypot(P.pos.x - S.x, P.pos.z - S.z) < 13) { const [x, z] = at(33); P.place(x, z, OUTYAW + Math.PI); }
    const from = new V(NEST.x - OUT[0] * 74, this.gy + 44, NEST.z - OUT[1] * 74), land = () => { n.brain = null; n.pos.copy(from); n.yaw = OUTYAW; n.air = true; n.land(S, { from, yaw: OUTYAW, dur: 3.1, onEnd: () => { n.state = 'idle'; n.look = 'hero'; this.hold(); } }); };
    new Cinema(app, {
      mood: 'film', skipAfter: 1,
      shots: [
        { dur: 3.3, cam: (k) => [P.pos.clone().addScaledVector(d, -4.6).add(new V(d.z * 1.6, 2.1 + k * 0.5, -d.x * 1.6)), n.pos.clone().add(new V(0, 2.5 - k * 1.2, 0)).lerp(at0, smooth(0.8, 1, k) * 0.3)], fov: 60 },
        { dur: 2.7, cam: (k) => [at0.clone().addScaledVector(o, 11.5 - k * 1.2).addScaledVector(side, 5.4 * s).add(new V(0, 1.1 + k * 0.2, 0)), at0.clone().add(new V(0, 3.0, 0))], fov: 52 },
        { dur: 3.2, cam: (k) => { const h = n.m.headWorld(new V()); return [at0.clone().addScaledVector(o, 9.4 - k * 0.8).addScaledVector(side, -2.6 * s).add(new V(0, 2.7, 0)), h.lerp(at0.clone().add(new V(0, 3.4, 0)), 0.35)]; }, fov: 38 },
        { dur: 1.3, cam: (k) => [P.pos.clone().addScaledVector(d, -5.6).add(new V(0, 2.4, 0)), P.pos.clone().addScaledVector(d, 6).add(new V(0, 1.4, 0))], blendIn: 1.2 }
      ],
      events: [{ at: 0.05, fn: land, must: true }, { at: 0.5, fn: () => app.bus.emit('dragonFlap', { k: 1, air: true, at: n.pos }) }, { at: 3.4, fn: () => { n.gesture('proud'); n.voice('growl'); app.fx.ring('mist', S.x, S.y + 0.4, S.z, 3, 26, 9, { vy: 0.8, scale: 0.6 }); } },
        { at: 3.7, fn: () => titleCard('THE LAST CLOUD DRAGON', 'NIMBUS', 'who has never had a visitor', 2100) }, { at: 6.2, fn: () => { n.gesture('start'); n.voice('huff'); } }],
      captions: [{ at: 7.0, until: 10.4, text: 'It is not angry. It is <i>frightened</i>.' }],
      onEnd: () => { if (n.path || n.air) { n.path = null; n.place(S.x, S.y, S.z, OUTYAW); n.air = false; } this.done('nimMet'); app.cam.yaw = P.yaw + Math.PI; app.cam.snap(P.pos, app.cam.yaw); this.sneakStart(); }
    }).start();
  }
  // it stands where it is (its brain between two things)
  hold(look = 'hero') { const n = this.n; n.mood = 'stand'; this.br = 'hold'; n.brain = (dt) => { n.look = look; n.move(dt, null, 0); n.groundPose(dt); }; }
  sneakStart() {
    const n = this.n, S = this.stand, P = this.app.player; if (this.sn) return; n.friend = false;
    if (Math.hypot(n.pos.x - S.x, n.pos.z - S.z) > 5 || n.air) { this.comeOut(() => this.hold(), 4); return; }
    this.sn = { mode: 'look', T: 1.8, alarm: 0, gaze: null, tries: this.F.nimSpooks || 0, tip: 0 }; if (!this.F.nimSneakTip) { this.F.nimSneakTip = 1; setTimeout(() => this.say('Hold <b>Alt</b> to walk softly while it looks <b>away</b>. When it looks at you: <b>stand still</b>.'), 700); }
    n.mood = 'stand'; n.brain = (dt) => {
      const s = this.sn; if (!s) { this.hold(); return; } n.mood = 'stand'; n.look = s.mode === 'look' ? 'hero' : s.mode === 'tell' ? null : s.gaze; n.move(dt, null, 0); if (!n.g) n.face(dt, OUTYAW, 0.05); n.groundPose(dt);
      if (s.mode === 'tell') { n.k.ears = 1; n.k.neckS = 0.2; n.k.lid = 0; } else if (s.mode === 'look') { n.k.ears = lerp(0.7, -0.6, s.alarm); n.k.puff = 1 + s.alarm * 0.14; n.k.neckP -= s.alarm * 0.25; n.k.spreadL = n.k.spreadR = Math.max(n.k.spreadL, s.alarm * 0.5); n.k.liftL = n.k.liftR = Math.max(n.k.liftL, s.alarm * 0.45); }
    };
  }
  sneakTick(dt) {
    const s = this.sn, n = this.n, app = this.app, P = app.player; if (app.state !== 'play' || n.path) return; const d = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z), sp = Math.hypot(P.vel.x, P.vel.z) + (P.ground ? 0 : 4); s.T -= dt;
    if (P.mode === 'ko' || !this.near(P, 100)) return; if (P.ride) P.ride.dismount(true);
    if (s.T <= 0) {
      if (s.mode === 'away') { s.mode = 'tell'; s.T = 0.62; n.voice('sniff', { vol: 0.9 }); }
      else if (s.mode === 'tell') { s.mode = 'look'; s.T = rand(1.5, 2.6); }
      else { s.mode = 'away'; s.T = rand(2.3, 3.7) + Math.min(1.2, s.tries * 0.3); const a = n.yaw + rand(1.5, 2.3) * (Math.random() < 0.5 ? 1 : -1); s.gaze = new V(n.pos.x + Math.sin(a) * 30, n.pos.y + rand(-4, 11), n.pos.z + Math.cos(a) * 30); if (Math.random() < 0.4) n.gesture(pick(AWAY.slice(0, 3))); }
    }
    // moving while it looks, or running at any time
    const was = s.alarm; if (s.grace > 0) { s.grace -= dt; s.alarm = Math.max(0, s.alarm - dt * 0.4); return; } if (s.mode === 'look' && sp > 0.7) s.alarm += dt * (0.45 + sp * 0.2); else if (s.mode !== 'look' && sp > 4.4) s.alarm += dt * 0.42; else s.alarm = Math.max(0, s.alarm - dt * (s.mode === 'look' ? 0.12 : 0.3));
    if (was < 0.5 && s.alarm >= 0.5) n.voice('growl', { vol: 0.6 }); if (s.alarm >= 1) { this.startle(); return; }
    if (d < 6.4 && Math.abs(P.pos.y - n.pos.y) < 3 && P.ground) { this.trustFilm(); }
  }
  // too fast! a gust of cloud pushes Sprig back over the grass (nobody is hurt)
  startle() {
    const s = this.sn, n = this.n, app = this.app, P = app.player, dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z, l = Math.hypot(dx, dz) || 1, m = n.m.mouth(_a); s.alarm = 0.6; s.mode = 'look'; s.T = 2.1; s.grace = 1.9; s.tries++; this.F.nimSpooks = s.tries;
    n.gesture('start'); n.voice('huff'); app.bus.emit('dragonBreath', { at: n.pos }); app.cam.shake(0.2); for (let i = 0; i < 26; i++) { const v = rand(16, 40), q = Math.max(6, l); n.puffs.add(m.x, m.y, m.z, { vx: dx / l * v + rand(-3, 3), vy: -(m.y - P.pos.y - 0.6) / q * v + rand(-2, 3), vz: dz / l * v + rand(-3, 3), r1: rand(0.4, 1), life: rand(0.5, 0.95), drag: 1.5 }); }
    P.vel.set(dx / l * (l < 13 ? 15 : 10), 5.4, dz / l * (l < 13 ? 15 : 10)); P.ground = false; P.mode = 'air'; P.jumps = 1; P.airT = 0;
    this.say(s.tries < 3 ? 'It was startled! <b>Stand still</b> while the eye above it is open.' : 'Slowly... hold <b>Alt</b>, and stop as soon as it pricks its <b>ears</b>.');
  }
  eyeTick() {
    const s = this.sn, e = this.eye, on = !!s && this.app.state === 'play'; e.m.visible = on; if (!on) return; const h = this.n.m.headWorld(_a); e.m.position.set(h.x, h.y + 2.1, h.z); e.set(s.mode === 'look' ? 1 : s.mode === 'tell' ? 0.5 : 0, clamp(s.alarm, 0, 1));
  }
  // two faces, a hand's breadth apart
  pair(P, n, dist, up, fov, k = 0, s = 1) { const h = n.m.headWorld(new V()), p = P.pos.clone().add(new V(0, 0.95, 0)), m = h.clone().lerp(p, 0.5), dx = n.pos.x - p.x, dz = n.pos.z - p.z, l = Math.hypot(dx, dz) || 1; return [m.clone().add(new V(-dz / l * dist * s, up, dx / l * dist * s)), m]; }
  trustFilm() {
    const app = this.app, P = app.player, n = this.n; this.sn = null; this.eye.m.visible = false; P.vel.set(0, 0, 0); P.yaw = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z); let t = 0, sniffed = false, nk = 0.3;
    n.mood = 'stand'; n.brain = (dt) => { t += dt; n.look = 'hero'; const near = n.walkTo(dt, P.pos.x, P.pos.z, 1.7, 5.9); if (near) n.move(dt, null, 0); n.groundPose(dt); nk = damp(nk, t > 3.1 && t < 5.4 ? -0.3 : 0.34, 5, dt); n.k.neckP += nk; if (t > 3.2 && !sniffed) { sniffed = true; n.gesture('sniff'); } };
    P.pose = { h0: new V(-0.34, 0.5, 0.12), h1: new V(0.34, 0.5, 0.12), lean: -0.06 };
    new Cinema(app, {
      mood: 'film', skipAfter: 1,
      shots: [{ dur: 3.3, cam: (k) => this.pair(P, n, 9.6 - k * 1.8, 1.0, 46), blendIn: 1, fov: 46 }, { dur: 2.2, cam: (k) => this.pair(P, n, 6.0 - k * 0.8, 0.25, 40), fov: 40 }, { dur: 3.8, cam: (k) => this.pair(P, n, 7.6 + k * 1.2, 1.3, 48, k, -1), fov: 48 }],
      events: [{ at: 1.2, fn: () => { P.pose = { h0: new V(-0.36, 0.55, 0.2), h1: new V(0.34, 0.86, 0.42), lean: 0.05 }; } }, { at: 5.5, fn: () => { n.gesture('tilt'); n.voice('coo'); } }, { at: 7.1, fn: () => { n.gesture('nod'); n.happy = 1; app.fx.burst('star', P.pos.x, P.pos.y + 1.6, P.pos.z, 12, 2.4, { up: 1 }); } }],
      captions: [{ at: 0.7, until: 3.2, text: 'It has never been this close to anybody.' }, { at: 3.5, until: 6.5, text: 'It sniffs your leaf. You smell of grass and jam, and of very far away.' }, { at: 6.8, until: 9.1, text: 'It decides that this is <b>good</b>.' }],
      onEnd: () => { P.pose = null; n.friend = true; this.done('nimTrust'); this.wait('sit'); app.cam.yaw = P.yaw + Math.PI + 0.3; app.cam.snap(P.pos, app.cam.yaw); this.say('<b>Nimbus</b> is humming its song. There is a gap in it, where a second voice should be.'); }
    }).start();
  }

  // ---------- the song ----------
  songStart() {
    const app = this.app, P = app.player, n = this.n; n.brain = null; const S = this.sg = { round: 0, seq: [], i: 0, mode: 'pause', T: 1.5, slips: 0, noteT: 0, note: 0, beanT: 0, swing: 0 };
    const dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, px = n.pos.x + ux * 6.4, pz = n.pos.z + uz * 6.4; P.vel.set(0, 0, 0); P.place(px, pz, Math.atan2(-ux, -uz)); n.mood = 'sit'; n.look = 'hero'; S.dir = P.yaw + Math.PI; n.g = null;
    // (seen from the side where the nest is behind them)
    const side = (-uz * (NEST.x - n.pos.x) + ux * (NEST.z - n.pos.z)) > 0 ? -1 : 1, mid = new V(n.pos.x + ux * 3.1, Math.min(n.pos.y, P.pos.y), n.pos.z + uz * 3.1);
    n.brain = (dt) => { n.mood = 'sit'; n.look = 'hero'; if (Math.abs(wrapAngle(S.dir - n.yaw)) > 0.25) { n.mood = 'stand'; n.face(dt, S.dir, 0.2); } else n.move(dt, null, 0); n.groundPose(dt); const e = S.noteT > 0 ? Math.sin(clamp(S.noteT / 0.5, 0, 1) * Math.PI * 0.9 + 0.15) : 0; n.k.jaw = Math.max(n.k.jaw || 0, e * 0.55); n.k.neckP -= e * 0.35; n.k.headP -= e * 0.2; n.k.shine = Math.max(n.k.shine, e, S.mode === 'duet' ? 0.8 : 0.2); n.k.headR = Math.sin(this.t * 2.6) * 0.12; };
    this.ui(true); S.film = new Cinema(app, { mood: 'quiet', noSkip: true, shots: [{ dur: 9999, cam: (k, t) => { const w = Math.sin(t * 0.13) * 0.9, d = 14.4 - 1.8 * smooth(0, 34, t); return [mid.clone().add(new V(-uz * d * side + ux * w, 2.0 + Math.sin(t * 0.09) * 0.25, ux * d * side + uz * w)), mid.clone().add(new V(0, 2.5, 0))]; }, fov: 44 }], update: (dt) => this.songTick(dt), onEnd: () => {} }).start();
    this.phrase();
  }
  phrase() { const S = this.sg, len = ROUNDS[S.round]; if (!S.keep) { S.seq = []; for (let i = 0; i < len; i++) { let k; do k = Math.floor(Math.random() * 4); while (i > 0 && k === S.seq[i - 1] && Math.random() < 0.7); S.seq.push(k); } } S.keep = false; S.i = 0; S.mode = 'listen'; S.T = 0.9; this.uiSay(S.round ? 'Listen again...' : 'Listen...'); }
  songTick(dt) {
    const S = this.sg, app = this.app, P = app.player, n = this.n, I = app.input; if (!S) return; S.T -= dt; S.noteT = Math.max(0, S.noteT - dt); S.beanT = Math.max(0, S.beanT - dt);
    const b = S.beanT > 0 ? Math.sin(S.beanT / 0.5 * Math.PI) : 0; P.pose = { h0: new V(-0.36, 0.5 + b * 0.26, 0.16), h1: new V(0.36, 0.5 + b * 0.26, 0.16), lean: -b * 0.12, bob: b * 0.04 };
    if (I.pressed('Escape') && S.mode !== 'duet') { this.songEnd(false); return; }
    if (S.mode === 'listen' && S.T <= 0) {
      if (S.i >= S.seq.length) { S.mode = 'answer'; S.i = 0; S.idle = 0; this.uiSay('Now you'); return; }
      const k = S.seq[S.i++]; S.noteT = 0.5; S.note = k; S.T = S.slips > 1 ? 0.95 : 0.66; this.sing(k, true); if (S.i >= S.seq.length) S.T += 0.35;
    } else if (S.mode === 'answer') {
      S.idle += dt; if (S.idle > 7) { S.idle = 0; S.keep = true; this.phrase(); this.uiSay('It sings it once more...'); return; }
      for (let k = 0; k < 4; k++) if (I.pressed(KEYS[k][0]) || I.pressed(KEYS[k][1])) {
        S.idle = 0; S.beanT = 0.5; if (k !== S.seq[S.i]) { this.sing(k, false, true); S.slips++; S.mode = 'wrong'; S.T = 1.4; S.keep = true; n.gesture('tilt'); this.uiSay(pick(['Almost!', 'Not quite. Once more.', 'It tilts its head.'])); return; }
        this.sing(k, false); S.i++; this.uiDots(); if (S.i >= S.seq.length) { S.mode = 'good'; S.T = 1.35; S.slips = 0; S.round++; this.uiDots(); this.uiSay(pick(['Yes!', 'It wags its tail!', 'That is how it goes!'])); n.gesture(pick(['flutter', 'nod', 'chirp'])); app.fx.burst('star', n.pos.x, n.pos.y + 3.4, n.pos.z, 18, 5, { col: RGB[k] }); } return;
      }
    } else if (S.mode === 'wrong' && S.T <= 0) this.phrase();
    else if (S.mode === 'good' && S.T <= 0) { if (S.round >= ROUNDS.length) this.duet(); else this.phrase(); }
    else if (S.mode === 'duet') {
      S.dT += dt; if ((S.pT = (S.pT || 0) - dt) <= 0 && S.dT < 6.2) { S.pT = 0.28; const k = Math.floor(rand(0, 4)), w = S.dT % 1.2 < 0.6; this.sparkle(k, w); if (w) S.noteT = 0.5; else S.beanT = 0.5; }
      if (S.dT > 6.9 && !S.sn) { S.sn = 1; n.gesture('sneeze'); this.uiSay(''); this.app.director.shake = 0; } if (S.dT > 8.05 && S.sn === 1) { S.sn = 2; this.wigOn(); } if (S.dT > 11.4) this.songEnd(true);
    }
  }
  sing(k, dragon, bad) { const app = this.app, n = this.n; app.bus.emit(dragon ? 'dragonNote' : 'beanNote', { n: KEYS[k][3], at: n.pos, bad }); this.uiKey(k, bad); this.sparkle(k, dragon); }
  sparkle(k, dragon) { const n = this.n, P = this.app.player, p = dragon ? n.m.mouth(_a) : _a.copy(P.pos).setY(P.pos.y + 1.5); for (let i = 0; i < 5; i++) this.app.fx.one('magic', p.x + rand(-0.2, 0.2), p.y + 0.1, p.z + rand(-0.2, 0.2), rand(-0.7, 0.7), rand(1, 2.2), rand(-0.7, 0.7), { col: RGB[k], life: rand(1.1, 1.9), scale: i ? 0.7 : 1.7 }); }
  duet() { const S = this.sg, n = this.n; S.mode = 'duet'; S.dT = 0; n.g = null; n.base.shine = 0.7; this.ui(false); n.voice('joy'); const c = document.getElementById('caption'); if (c) { S.cap = c; c.innerHTML = 'For the first time in all its life, somebody sings back.'; c.className = 'on'; } }
  songEnd(won) {
    const S = this.sg, app = this.app, P = app.player; this.sg = null; this.ui(false); if (!S) return; P.pose = null; if (S.cap) S.cap.className = ''; this.n.base.shine = won ? 0.3 : 0.1; this.n.brain = null; if (S.film && !S.film.done) S.film.finish(false); this.wait('sit'); app.cam.yaw = P.yaw + Math.PI + 0.35; app.cam.snap(P.pos, app.cam.yaw);
    if (won) { this.done('nimSong'); setTimeout(() => this.say('It cannot sit still any more. It wants to <b>play</b>!'), 1800); }
  }
  // ---------- the four keys on the screen ----------
  ui(on) {
    let el = document.getElementById('songUI'); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'songUI'; el.innerHTML = `<div class="sSay"></div><div class="sRow">${KEYS.map((k, i) => `<div class="sKey" data-k="${i}" style="--k:${k[4]}"><kbd>${k[2]}</kbd></div>`).join('')}</div><div class="sDots"></div><div class="sEsc">Esc to stop</div>`; document.body.appendChild(el); void el.offsetWidth; }
    el.classList.toggle('on', on); if (on) this.uiDots();
  }
  uiSay(t) { const el = document.querySelector('#songUI .sSay'); if (el) el.textContent = t; const r = document.querySelector('#songUI .sRow'); if (r) r.classList.toggle('mine', t === 'Now you'); }
  uiKey(k, bad) { const el = document.querySelector(`#songUI .sKey[data-k="${k}"]`); if (!el) return; el.classList.remove('on', 'bad'); void el.offsetWidth; el.classList.add(bad ? 'bad' : 'on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on', 'bad'), 380); }
  uiDots() { const S = this.sg, el = document.querySelector('#songUI .sDots'); if (!el || !S) return; const L = ROUNDS[Math.min(S.round, 2)], done = S.mode === 'answer' || S.mode === 'good' ? S.i : 0; el.innerHTML = ROUNDS.map((_, i) => `<b class="${i < S.round ? 'on' : ''}"></b>`).join('') + '<span></span>' + (S.round < 3 ? Array.from({ length: L }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('') : ''); }
  // ---------- a wig of cloud (dragons have a cold when they are happy) ----------
  wigOn() {
    const P = this.app.player; if (this.wig) this.wigOff(); const g = merge([[0, 0.16, 0, 0.3], [-0.24, 0.05, 0.05, 0.22], [0.25, 0.06, 0.04, 0.23], [0.06, 0.08, -0.25, 0.25], [-0.13, 0.3, -0.05, 0.19], [0.15, 0.31, 0.04, 0.17], [0, 0.02, 0.24, 0.2], [-0.05, 0.45, 0, 0.12]].map(([x, y, z, r], i) => blobGeo(r, 30 + i, 2, 0.22, 0.92, 1.6).translate(x, y, z)));
    const m = new THREE.Mesh(g, worldMat({ color: '#f7fbff', wrap: 0.9, rim: 0.8, emissive: '#cfe4ff', ei: 0.22 })); m.castShadow = true; m.position.y = 0.02; m.scale.setScalar(0.01); P.rig.headSlot.add(m); this.wig = { m, t: 0 }; if (P.rig.sprout) P.rig.sprout.visible = false;
    this.app.fx.burst('mist', P.pos.x, P.pos.y + 1.4, P.pos.z, 16, 3, { scale: 0.5 }); P.cheerT = 1.2;
  }
  wigTick(dt) { const w = this.wig; w.t += dt; const k = Math.min(1, w.t * 3.4), s = 1 + Math.sin(k * Math.PI) * 0.22; w.m.scale.setScalar(k * s); w.m.rotation.y = Math.sin(this.t * 1.4) * 0.08; w.m.rotation.z = Math.sin(this.t * 2.2) * 0.05; if (Math.random() < dt * 2) { const p = this.app.player.pos; this.app.fx.one('mist', p.x + rand(-0.3, 0.3), p.y + 1.5, p.z + rand(-0.3, 0.3), 0, 0.5, 0, { life: 1.2, scale: 0.2 }); } if (w.t > 26) this.wigOff(); }
  wigOff() { const w = this.wig, P = this.app.player; this.wig = null; if (!w) return; w.m.removeFromParent(); w.m.geometry.dispose(); if (P.rig.sprout) P.rig.sprout.visible = true; this.app.fx.burst('mist', P.pos.x, P.pos.y + 1.4, P.pos.z, 14, 2.4, { scale: 0.45 }); }

  // ---------- tag: the tip of its tail, three times ----------
  tagStart() {
    const n = this.n, app = this.app; if (this.tg) return; this.tg = { n: 0, T: 0, mode: 'go', hopT: 0, taunt: 0, dir: Math.random() < 0.5 ? 1 : -1 }; n.gesture('hop'); n.voice('chirp', { pitch: 3 }); this.say('Catch the <b>tip of its tail</b>, three times!'); this.tg.hopT = 1; this.hopOver();
  }
  // where it runs: round the grass in front of the nest, away from Sprig
  run() {
    const n = this.n, P = this.app.player; n.mood = 'stand'; n.look = null; let ty = n.yaw, tT = 0;
    n.brain = (dt) => {
      const G = this.tg; if (!G) { this.wait('sit'); return; } const [cx, cz] = at(29), dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, d = Math.hypot(dx, dz), v = TAGS[Math.min(G.n, 2)] * clamp(1.2 - (G.T - (G.at || 0)) * 0.016, 0.66, 1); tT -= dt;
      if (d > 15) { n.look = 'hero'; const a = Math.atan2(-dx, -dz); if (n.face(dt, a + 0.7 * G.dir, 0.5)) n.move(dt, null, 0); n.groundPose(dt); if ((G.taunt -= dt) <= 0 && !n.g) { G.taunt = rand(2, 3.4); n.gesture(pick(['chirp', 'hop', 'flutter', 'tilt'])); } n.k.wag = 1.6; return; }
      n.look = d < 8 ? null : 'hero';
      if (tT <= 0) { tT = 0.18; const a = Math.atan2(n.pos.x - cx, n.pos.z - cz), away = Math.atan2(dx, dz), r = Math.hypot(n.pos.x - cx, n.pos.z - cz); let best = ty, bs = -1e9; for (let i = -7; i <= 7; i++) { const y = n.yaw + i * 0.22, x = n.pos.x + Math.sin(y) * 8, z = n.pos.z + Math.cos(y) * 8, rr = Math.hypot(x - cx, z - cz), s = Math.hypot(x - P.pos.x, z - P.pos.z) * 1.1 - Math.max(0, rr - 15) * 2.6 - Math.abs(i) * 0.22 + (Math.hypot(x - NEST.x, z - NEST.z) < 16.5 ? -14 : 0); if (s > bs) { bs = s; best = y; } } ty = best; }
      n.move(dt, ty, v * (d < 5 ? 1.12 : 1)); n.groundPose(dt); n.k.wag = 1.2; n.k.tailP = 0.05;
      // (in a corner? one beat of its wings takes it over Sprig's head)
      if (n.spd < 1.6 && d < 6) { if ((G.stuck = (G.stuck || 0) + dt) > 1.1) { G.stuck = 0; this.hopOver(); } } else G.stuck = 0;
    };
  }
  hopOver() { const n = this.n, P = this.app.player, [cx, cz] = at(29), a = Math.atan2(cx - P.pos.x, cz - P.pos.z) + rand(-0.5, 0.5), x = cx + Math.sin(a) * 12, z = cz + Math.cos(a) * 12; n.brain = null; n.leap(); n.land({ x, y: n.floor(x, z, this.gy + 6), z }, { yaw: a + 0.5, dur: 1.5, ease: 1.3, onEnd: () => { if (this.tg) this.run(); else this.wait(); } }); }
  tagTick(dt) {
    const G = this.tg, n = this.n, app = this.app, P = app.player, q = n.m.tailWorld(_a); if (app.state !== 'play') return; G.T += dt; G.hopT -= dt;
    if (Math.random() < dt * 40) app.fx.one(Math.random() < 0.5 ? 'gold' : 'star', q.x + rand(-0.25, 0.25), q.y + rand(-0.25, 0.25), q.z + rand(-0.25, 0.25), 0, 0.5, 0, { life: 0.7, col: [2.6, 2.1, 0.9] });
    if (G.hopT > 0 || n.path) return; const d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z); if (d > 1.55 || Math.abs(P.pos.y + 0.8 - q.y) > 3) return;
    G.n++; G.at = G.T; G.hopT = 1.2; app.fx.burst('star', q.x, q.y, q.z, 22, 5, { col: [2.8, 2.2, 0.9] }); app.bus.emit('tagged', { n: G.n, at: n.pos }); n.voice('chirp', { pitch: 2 + G.n * 2 }); app.cam.shake(0.08); P.cheerT = 0.5;
    if (G.n >= 3) { this.tagWon(); return; } this.say(G.n === 1 ? '<b>Got it!</b> 1 of 3. Now it is faster.' : '<b>Got it!</b> 2 of 3. One more!'); this.hopOver();
  }
  tagWon() {
    const n = this.n, app = this.app, P = app.player; this.tg = null; this.say('<b>Three times!</b> Nimbus drops into the grass and laughs with its whole tail.'); let t = 0; n.gesture('hop');
    n.brain = (dt) => { t += dt; n.look = 'hero'; n.mood = t > 0.9 ? 'lie' : 'stand'; n.move(dt, null, 0); n.groundPose(dt); n.k.wag = 1.8; if (t > 1.6 && !n.g && Math.random() < dt * 0.6) n.gesture('chirp'); }; P.cheerT = 1.6; this.done('nimPlay'); this.calmT = this.t + 6;
  }

  // ---------- the Gloom comes for the eggs ----------
  alarmFilm() {
    if (this.t < (this.calmT || 0)) return; const app = this.app, P = app.player, n = this.n, N = this.nest, gy = this.gy, c = new V(NEST.x, gy, NEST.z), o = new V(OUT[0], 0, OUT[1]), side = new V(OUT[1], 0, -OUT[0]); P.vel.set(0, 0, 0); this.F.nimAlarm = 1;
    const dark = [[-11, -15.5], [2, -17.5], [12.5, -14.5]].map(([a, b]) => c.clone().addScaledVector(side, a).addScaledVector(o, b)), first = []; for (const q of dark) q.y = T.height(q.x, q.z);
    this.hold(); n.mood = 'stand';
    const rise = i => { const q = dark[i], e = new Enemy(app, 'stormling', q.x, q.z, null); e.K = Object.assign({}, e.K, { sight: 0, speed: 0 }); e.fly = gy - q.y + 6.2 - i * 0.6; e.grow = 0.05; e.root.scale.setScalar(0.05); e.trial = true; e.pos.y = q.y + 1; e.yaw = Math.atan2(NEST.x - q.x, NEST.z - q.z); app.combat.enemies.push(e); first.push(e); app.fx.ring('gloom', q.x, q.y + 0.6, q.z, 1.6, 18, 2, { vy: 3 }); app.fx.burst('gloom', q.x, q.y + 3, q.z, 26, 4.6, { up: 1.8 }); app.bus.emit('trialFoe', { at: e.pos }); };
    new Cinema(app, {
      mood: 'gloom', skipAfter: 0.8,
      shots: [{ dur: 2.2, cam: (k) => { const h = n.m.headWorld(new V()), f = n.fwd.clone(); return [h.clone().addScaledVector(f, 5.4 - k * 0.6).add(new V(-f.z * 2.6, -0.2, f.x * 2.6)), h.add(new V(0, 0.1, 0))]; }, fov: 40, enter: () => { n.gesture('start'); n.look = c; } },
        { dur: 3.8, cam: (k) => [c.clone().addScaledVector(o, 8.4 - k * 1.4).addScaledVector(side, 2.4 - k).add(new V(0, 4.7 - k * 0.5, 0)), c.clone().addScaledVector(o, -16).add(new V(0, 4.2 + k * 0.8, 0))], fov: 50 },
        { dur: 2.2, cam: (k) => { const e = N.eggs[0], f = N.eggs[1]; return [new V((e.x + f.x) / 2, gy + 3.4, (e.z + f.z) / 2).addScaledVector(o, 8.2 - k * 0.9).addScaledVector(side, 1.2), new V((e.x + f.x) / 2, gy + 2.0, (e.z + f.z) / 2)]; }, fov: 44 }],
      update: (dt) => { for (const e of first) if (e.grow < 1) { e.grow = Math.min(1, e.grow + dt * 1.1); e.root.scale.setScalar(e.grow * (1 + Math.sin(e.grow * Math.PI) * 0.2)); } },
      events: [{ at: 0.35, fn: () => n.voice('growl') }, { at: 2.3, fn: () => app.bus.emit('trialWave', { i: 1 }) }, { at: 2.5, fn: () => rise(1), must: true }, { at: 3.1, fn: () => rise(0), must: true }, { at: 3.6, fn: () => rise(2), must: true },
        { at: 6.2, fn: () => { for (const e of N.eggs) e.rock = 1; app.bus.emit('eggKnock', { at: { x: N.eggs[0].x, y: gy, z: N.eggs[0].z } }); } }, { at: 7.0, fn: () => { for (const e of N.eggs) e.rock = 1.2; app.bus.emit('eggKnock', { at: { x: N.eggs[1].x, y: gy, z: N.eggs[1].z }, pitch: 2 }); } }],
      captions: [{ at: 2.6, until: 5.8, text: 'The Gloom has followed the song.' }, { at: 6.1, until: 8.1, text: 'It wants the last two dragon eggs in the sky.' }],
      onEnd: () => { app.cam.snap(P.pos, app.cam.yaw); this.fightStart(first); }
    }).start();
  }
  // `first`: the ones that came in the film are the first wave
  fightStart(first) {
    const app = this.app, n = this.n; if (this.fg || this.F.nimEggs) return; const i = this.F.nimWave || 0; this.fg = { i: i - 1, next: 1.6, hp: 100, show: 100, foes: [], coming: [], cd: 2.5, br: null, t: 0, tT: 0 }; app.banner && app.banner('DEFEND THE NEST', 'The last cloud dragons', 2400); const [x, z] = at(31); app.koSpot = { x, z, a: OUTYAW + Math.PI, text: 'Nimbus dragged you out of it. <b>The nest still needs you!</b>' };
    if (first && first.length) { const G = this.fg; G.i = 0; G.next = 0; for (const e of first) { e.K = Object.assign({}, e.K, { sight: 90, speed: 3.4 }); e.fly = e.K.fly; e.aggro = true; e.state = 'chase'; e.st = 0; e.cool = 1.4 + Math.random() * 1.6; e.home.set(NEST.x, 0, NEST.z); this.hunt(e); G.foes.push(e); } }
    // it takes its stand at the mouth of the nest
    const S = this.stand, post = () => { this.post(); }; if (Math.hypot(n.pos.x - S.x, n.pos.z - S.z) > 4 || n.air) { n.brain = null; if (!n.path) { n.leap(); n.land(S, { yaw: OUTYAW, dur: 1.7, onEnd: post }); } } else post();
  }
  // Nimbus in the fight: turns to whoever comes nearest to the nest, and blows them away
  post() {
    const n = this.n; n.mood = 'stand'; n.brain = (dt) => {
      const G = this.fg; if (!G) { this.hold(); return; } let e = null, bd = 34; for (const q of G.foes) if (q.alive && q.state !== 'dying') { const d = Math.hypot(q.pos.x - n.pos.x, q.pos.z - n.pos.z) + (q.kind === 'harrier' ? (q.grounded > 0 ? 30 : -4) : Math.hypot(q.pos.x - NEST.x, q.pos.z - NEST.z) * 0.3); if (d < bd) { bd = d; e = q; } } G.cd -= dt;
      const w = e ? Math.atan2(e.pos.x - n.pos.x, e.pos.z - n.pos.z) : OUTYAW; n.look = e ? _d.copy(e.pos).setY(e.pos.y + 1).clone() : 'hero'; if (Math.abs(wrapAngle(w - n.yaw)) > 0.35) n.face(dt, w, 0.2); else n.move(dt, null, 0); n.groundPose(dt); n.k.ears = -0.5; n.k.puff = 1.08;
      if (G.br) this.blow(dt); else if (e && G.cd <= 0 && Math.abs(wrapAngle(w - n.yaw)) < 0.7) { G.cd = rand(2.8, 3.8); G.br = { t: 0, e, hit: false }; this.app.bus.emit('dragonBreath', { at: n.pos }); }
    };
  }
  blow(dt) {
    const G = this.fg, B = G.br, n = this.n, app = this.app, e = B.e, m = n.m.mouth(_a), d = _b.set(e.pos.x - m.x, e.pos.y + (e.top || 2) * 0.5 - m.y, e.pos.z - m.z); B.t += dt; const l = d.length() || 1; d.multiplyScalar(1 / l); const a = clamp(B.t / 0.22, 0, 1), b = smooth(0.2, 0.3, B.t) * (1 - smooth(0.5, 0.75, B.t)); n.k.neckP += -0.5 * a * (1 - b) + 0.5 * b; n.k.jaw = Math.max(a * 0.3, b); n.k.shine = Math.max(n.k.shine, a);
    if (B.t > 0.2 && B.t < 0.5) for (let i = 0; i < 3; i++) { const v = rand(34, 52), w = 3.2; n.puffs.add(m.x + d.x * 0.6, m.y + d.y * 0.6, m.z + d.z * 0.6, { vx: d.x * v + rand(-w, w), vy: d.y * v + rand(-w, w), vz: d.z * v + rand(-w, w), r0: 0.2, r1: rand(0.7, 1.5), life: rand(0.35, 0.6), drag: 1.4 }); }
    if (B.t > 0.3 && !B.hit) { B.hit = true; for (const q of G.foes) { if (!q.alive || q.state === 'dying') continue; const x = q.pos.x - m.x, z = q.pos.z - m.z, y = q.pos.y + (q.top || 2) * 0.5 - m.y, f = x * d.x + y * d.y + z * d.z; if (f < 0 || f > 27 || Math.sqrt(Math.max(0, x * x + y * y + z * z - f * f)) > 2 + f * 0.17 + (q.r || 0.6)) continue; this.R.hitFoe(q, 20, d.x, d.z); q.angry = 0; if (q.kind === 'harrier' && q.alive && q.state !== 'dying') { q.freeFly = false; q.vel.set(d.x * 3, -7, d.z * 3); q.state = 'stunned'; q.st = 0; q.grounded = 3.2; q.stunT = 3; } } }
    if (B.t > 0.8) G.br = null;
  }
  wave() {
    const G = this.fg, app = this.app, P = app.player; G.i++; const L = []; for (const [k, c] of WAVES[G.i]) for (let i = 0; i < c; i++) L.push(k); const a0 = rand(0, TAU); G.left = L.length;
    L.forEach((kind, i) => {
      let x = 0, z = 0, y = 0; for (let k = 0; k < 24; k++) { const a = a0 + i / L.length * TAU + rand(-0.4, 0.4), r = rand(27, 36); x = NEST.x + Math.sin(a) * r; z = NEST.z + Math.cos(a) * r; y = T.height(x, z); if (y > this.gy - 7 && Math.hypot(x - P.pos.x, z - P.pos.z) > 7 && Math.hypot(x - this.n.pos.x, z - this.n.pos.z) > 6) break; }
      G.coming.push({ kind, x, y, z, t: 0.6 + i * 0.35 }); app.combat.sfx.ring(x, y + 0.08, z, { r: 1.7, color: '#a24bff', life: 0.6 + i * 0.35, k: 1.4, width: 0.3 }); app.fx.ring('gloom', x, y + 0.2, z, 0.9, 10, 0.8, { vy: 1.8 });
    });
    app.bus.emit('trialWave', { i: G.i }); if (G.i) this.say(G.i === 1 ? 'They come from the air too. <b>Look up!</b>' : '<b>The last of them!</b>'); this.F.nimWave = G.i;
  }
  arrive(q) {
    const app = this.app, G = this.fg, e = new Enemy(app, q.kind, q.x, q.z, null); e.K = Object.assign({}, e.K, { sight: 90 }); e.aggro = true; e.state = 'chase'; e.st = 0; e.cool = 1 + Math.random(); e.grow = 0.05; e.root.scale.setScalar(0.05); e.trial = true; e.home.set(NEST.x, 0, NEST.z);
    this.hunt(e); app.combat.enemies.push(e); G.foes.push(e); app.fx.burst('gloom', q.x, q.y + 0.8, q.z, 16, 3.4, { up: 1.1 }); app.bus.emit('trialFoe', { at: e.pos });
  }
  // the birds dive at Sprig, everything else wants the nest: the nearest point just outside its rim
  hunt(e) { if (e.kind === 'harrier') return; e.prey = { pos: new V(NEST.x, this.gy + 1.2, NEST.z), mode: 'ground', hurt: (dmg) => this.bite(e, dmg) }; this.aimPrey(e); }
  aimPrey(e) { if (!e.prey) return; const a = Math.atan2(e.pos.x - NEST.x, e.pos.z - NEST.z), r = NEST.rim + 0.9; e.prey.pos.set(NEST.x + Math.sin(a) * r, this.gy + 1.2, NEST.z + Math.cos(a) * r); }
  bite(e, dmg) {
    const G = this.fg; if (!G || G.over) return; G.hp -= Math.max(3, dmg * 0.42); const app = this.app, p = e.prey.pos; app.bus.emit('nestBite', { at: p }); app.fx.burst('leaf', p.x, p.y + 0.6, p.z, 9, 4, { up: 1 }); app.fx.burst('dust', p.x, p.y, p.z, 5, 3); for (const g of this.nest.eggs) g.rock = Math.max(g.rock, 0.7); app.cam.shake(0.05);
    if (G.hp < 55 && !G.warn) { G.warn = 1; this.say('<b>The nest is breaking!</b> Get their attention: hit them.'); } if (G.hp <= 0) this.nestFell();
  }
  nestFell() {
    const G = this.fg, app = this.app; G.over = true; this.clearFoes(); app.cam.shake(0.5); this.n.voice('roar'); for (let i = 0; i < 40; i++) this.n.puffs.add(NEST.x + rand(-9, 9), this.gy + rand(1, 5), NEST.z + rand(-9, 9), { vx: rand(-12, 12), vy: rand(2, 9), vz: rand(-12, 12), r1: rand(1, 2.4), life: rand(1, 2) });
    this.say('Nimbus throws a wall of cloud round the nest. <b>The eggs are safe. Once more!</b>'); G.i = Math.max(-1, G.i - 1); G.next = 3.4; G.hp = 100; G.over = false; G.warn = 0;
  }
  clearFoes() { const G = this.fg; if (!G) return; for (const e of G.foes) if (e.alive) { this.app.fx.burst('gloom', e.pos.x, e.pos.y + 0.8, e.pos.z, 14, 3); e.remove(); } G.foes = []; G.coming = []; this.app.combat.enemies = this.app.combat.enemies.filter(e => e.alive); }
  fightTick(dt) {
    const G = this.fg, app = this.app, P = app.player; if (app.state !== 'play') return; G.t += dt; if (P.mode === 'ko') { if (!G.ko) { G.ko = true; this.clearFoes(); app.hud.boss(null); } return; } if (G.ko) { this.fightOff(true); return; }
    if (P.ride) P.ride.dismount(true); if (G.next > 0) { G.next -= dt; if (G.next <= 0) this.wave(); } for (const q of G.coming) { q.t -= dt; if (q.t <= 0) this.arrive(q); } G.coming = G.coming.filter(q => q.t > 0);
    G.tT -= dt; const re = G.tT <= 0; if (re) G.tT = 0.6; let left = G.coming.length; for (const e of G.foes) { if (!e.alive) continue; if (e.state !== 'dying') left++; if (re && (e.state === 'chase' || e.state === 'idle')) { this.aimPrey(e); if (e.state === 'idle') { e.state = 'chase'; e.aggro = true; } } if (e.grow < 1) { e.grow = Math.min(1, e.grow + dt * 3.2); const k = e.grow; e.root.scale.setScalar(k * (1 + Math.sin(k * Math.PI) * 0.25)); } }
    if (G.i >= 0 && G.next <= 0 && !left) { if (G.i >= WAVES.length - 1) { this.fightWon(); return; } G.next = 2.6; G.hp = Math.min(100, G.hp + 35); G.warn = 0; this.n.gesture('flutter'); this.n.voice('chirp'); }
    G.show = damp(G.show, G.hp, 6, dt); app.hud.boss({ name: 'THE LAST NEST', title: G.next > 0 ? 'They are coming' : 'Wave ' + (G.i + 1) + ' of ' + WAVES.length + '  ·  ' + left + ' left', hp: G.show, maxHp: 100, color: '#ffcf8a' });
  }
  fightOff(quiet) { const app = this.app; this.clearFoes(); this.fg = null; app.hud.boss(null); app.koSpot = null; this.n.brain = null; if (!quiet) this.hold(); }
  fightWon() { const app = this.app; app.hud.boss(null); app.koSpot = null; this.fg = null; app.combat.tokens && app.combat.tokens.clear(); this.F.nimWave = 0; this.n.brain = null; this.hold(); this.n.voice('roar'); this.app.player.cheerT = 1.8; app.bus.emit('trialWin', { at: this.n.pos }); this.done('nimEggs'); this.bondT = this.t + 2.6; }

  // ---------- friends for life ----------
  // the spiral on Nimbus's brow and the same one over Sprig's leaf
  mark() { if (!this.sp) { const P = []; for (let i = 0; i <= 34; i++) { const u = i / 34, a = u * TAU * 1.75, r = 0.02 + u * 0.13; P.push([Math.cos(a) * r, Math.sin(a) * r, 0, 0.011 + u * 0.007]); } this.sp = new THREE.Mesh(tubeGeo(P, 5), glowMat('#8fe8ff', { k: 2.2, add: true })); this.sp.visible = false; this.era.scene.add(this.sp); } return this.sp; }
  bondFilm() {
    if (this.t < (this.bondT || 0)) return; const app = this.app, P = app.player, n = this.n, R = this.R, N = this.nest, gy = this.gy, o = new V(OUT[0], 0, OUT[1]), side = new V(OUT[1], 0, -OUT[0]), v = (d, s, y) => { const [x, z] = at(d, s); return new V(x, (y ?? 0) + Math.max(T.height(x, z), gy - 30), z); }, spot = v(21, 0), mark = this.mark(), egg = N.eggs[0]; this.filming = true; if (this.wig) this.wigOff();
    const f0 = this.F.nimbus; P.vel.set(0, 0, 0); P.place(spot.x, spot.z, OUTYAW + Math.PI); if (app.combat.act) app.combat.end(); let t = 0, step = 0; const bed = this.bed, T1 = 3.8, T2 = 7.4, T3 = 11.4, T4 = 13.8, T5 = 16.2, T6 = 18.6, T7 = 21.2, eb = new V(bed.x - egg.x, 0, bed.z - egg.z).normalize(), by = [egg.x + eb.x * 6.3, egg.z + eb.z * 6.3];
    // the run goes over the flat grass to the nearest edge (south, with nothing but sky and far islands ahead)
    const RA = NEST.gap + 0.6, r = new V(Math.cos(RA), 0, Math.sin(RA)), rs = new V(r.z, 0, -r.x), RY = Math.atan2(r.x, r.z), rv = d => { const x = NEST.x + r.x * d, z = NEST.z + r.z * d; return new V(x, Math.max(T.height(x, z), gy - 30), z); };
    // what Nimbus does, moment by moment
    n.path = null; n.place(by[0], T.height(by[0], by[1]), by[1], Math.atan2(-eb.x, -eb.z)); n.air = false; n.friend = true; n.g = null;
    n.brain = (dt) => {
      if (t < T1) { n.mood = 'stand'; n.look = new V(egg.x, egg.y + 2.4, egg.z); n.move(dt, null, 0); n.groundPose(dt); n.k.neckP += 0.32; n.k.smile = 1; n.k.lid = 0.4; }
      else if (t < T2 - 0.6) { n.look = 'hero'; n.walkTo(dt, spot.x, spot.z, 3.7, 5.7); n.groundPose(dt); }
      else { n.look = 'hero'; n.face(dt, OUTYAW, 0.06); n.groundPose(dt); const e = smooth(T2 - 0.6, T2 + 0.5, t); n.k.neckP += 0.74 * e; n.k.headP += 0.1 * e; n.k.lid = 0.85 * e; n.k.smile = e; n.k.neckS = 0.55; n.k.shine = lerp(0.3, 1.2, smooth(T2 + 0.4, T2 + 2, t)); n.k.wag = 1; }
    };
    // ...and with Sprig on its back: run, leap, fall, and the wings open
    const run0 = 23, rim = 44, sp = 13.4; let fly = null;
    const auto = (dt) => {
      const u = t - T4; if (u < 0) { n.pos.copy(rv(run0)); n.yaw = RY; n.spd = 0; n.air = false; n.groundPose(dt); const e = 1 - smooth(-0.7, -0.1, u); n.k.spreadL = e; n.k.liftL = -0.62 * e; n.k.h -= 0.5 * e; n.k.roll += 0.14 * e; n.k.neckY += 0.8 * e; return; }
      if (t < T5) { const k = u / (T5 - T4), d = lerp(run0, rim, k * k * (1.6 - 0.6 * k)); n.pos.copy(rv(d)); n.pos.y = Math.max(n.pos.y, n.floor(n.pos.x, n.pos.z, gy + 6)); n.yaw = RY; n.spd = Math.min(sp, 4 + u * 7); n.vel.copy(r).multiplyScalar(n.spd); n.groundPose(dt); return; }
      if (!fly) { fly = { x: n.pos.x, y: n.pos.y, z: n.pos.z }; n.leap(); } const w = t - T5; let y, sy, h; if (w < 2.4) { y = fly.y + 8 * w - 13 * w * w; sy = 8 - 26 * w; h = 16 * w + 3.4 * w * w; } else { const q = Math.min(1, (w - 2.4) / 2.2), y0 = fly.y - 55.7, s0 = -54.4, e = q * q * (3 - 2 * q); y = y0 + s0 * 2.2 * (q - q * q + q * q * q / 3) * 0.72 + 10 * e * q; sy = s0 * (1 - q) * (1 - q) * 0.9 + 13 * e; h = 58 + (w - 2.4) * 31; }
      n.pos.set(fly.x + r.x * h, y, fly.z + r.z * h); n.yaw = RY; n.vel.set(r.x * 30, sy, r.z * 30); n.air = true; n.spd = 30; R.spd = 30; const pit = clamp(Math.atan2(sy, 28), -1.2, 0.6); R.pit = pit; const open = smooth(2.3, 2.7, w); n.flightPose(dt, { spd: 30, pit, up: w > 2.4 && w < 4.4 ? 1 : 0, sprint: w > 2.4 && w < 3.6, joy: open }); if (w > 2.2 && w < 2.9) n.k.spreadL = n.k.spreadR = 1; R.joy = open;
    };
    const beside = (d, s, y) => n.pos.clone().addScaledVector(r, d).addScaledVector(rs, s).add(new V(0, y, 0));
    const film = new Cinema(app, {
      mood: 'film', skipAfter: 1.5,
      shots: [
        { dur: T1, cam: (k) => [new V(egg.x + eb.x * 3.1 - eb.z * (6.7 - k * 0.7), gy + 3.0 + k * 0.4, egg.z + eb.z * 3.1 + eb.x * (6.7 - k * 0.7)), new V(egg.x + eb.x * 2.7, gy + 2.3, egg.z + eb.z * 2.7)], fov: 56 },
        { dur: T2 - T1, cam: (k) => { const gap = Math.hypot(n.pos.x - spot.x, n.pos.z - spot.z), m = spot.clone().lerp(n.pos, 0.5); return [m.clone().addScaledVector(side, 6.2 + gap * 0.62).addScaledVector(o, 1.5).add(new V(0, 1.9, 0)), m.add(new V(0, 1.9, 0))]; }, fov: 48 },
        { dur: T3 - T2, cam: (k) => this.pair(P, n, 5.6 - k * 1.7, 0.2, 40, k, -1), fov: 40 },
        { dur: T4 - T3, cam: (k) => [beside(5.4, 8.2 - k, 2.4), beside(0.4, 1.6, 2.1)], fov: 48 },
        { dur: T5 - T4, cam: (k) => [beside(8.6 - k * 4, 7.2, 1.3 + k * 0.4), beside(0.6, 0, 2.2)], fov: 58 },
        { dur: T6 - T5, cam: (k) => { const e = k * k * (3 - 2 * k); return [beside(-6 + e * 3, -4.5 + e * 3, 9.5 - e * 1.5), beside(4 + e * 5, 0, -1 - e * 9)]; }, fov: 66 },
        { dur: T7 - T6, cam: (k) => { const e = k * k * (3 - 2 * k); return [beside(lerp(17, 14, e), lerp(9, 6, e), lerp(-7, -1.5, e)), beside(0, 0, 2.6)]; }, fov: 60 },
        { dur: 3.0, cam: (k) => { const e = k * k * (3 - 2 * k), a = e * Math.PI / 2; return [beside(4 * (1 - e) - Math.sin(a) * 9.8, Math.cos(a) * 15, lerp(3.4, 5.6, e) + Math.sin(e * Math.PI) * 2.4), beside(lerp(0, 6, e), 0, lerp(2.6, 3.2, e))]; }, fov: 62 }
      ],
      update: (dt, ft) => {
        t = ft; const u = t - T2; if (t > T2 - 0.9 && t < T3) { P.forceMode = 'pet'; P.yaw = OUTYAW + Math.PI; }
        // the two spirals
        const k = smooth(0.9, 2.2, u) * (1 - smooth(T3 - T2 - 0.2, T3 - T2 + 0.3, u)); mark.visible = k > 0.01; if (mark.visible) { mark.position.set(P.pos.x, P.pos.y + 1.58 + Math.sin(t * 2) * 0.02, P.pos.z).addScaledVector(o, -0.12); mark.scale.setScalar(k * 1.5); mark.lookAt(app.camera.position); if (Math.random() < dt * 34) { const b = n.m.brow(_a), w = Math.random() < 0.5 ? b : mark.position; app.fx.one('magic', w.x + rand(-0.2, 0.2), w.y + rand(-0.2, 0.2), w.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.4, 1.2), rand(-0.3, 0.3), { col: [1.4, 2.8, 3.3], life: 1.4, scale: 0.7 }); } }
      },
      events: [
        { at: 0.8, fn: () => { for (const e of N.eggs) e.glow = 1.6; n.voice('purr'); } }, { at: T1, fn: () => { const q = v(9.5, 0); n.g = null; n.place(q.x, q.y, q.z, OUTYAW); n.finish(0.016); } }, { at: 1.6, fn: () => { egg.rock = 1; app.bus.emit('eggKnock', { at: new V(egg.x, egg.y + 1.5, egg.z) }); } }, { at: 2.4, fn: () => { egg.rock = 1; app.bus.emit('eggKnock', { at: new V(egg.x, egg.y + 1.5, egg.z), pitch: 3 }); n.gesture('tilt'); } },
        { at: T2 + 0.7, fn: () => app.bus.emit('dragonBond') }, { at: T2 + 1.6, fn: () => app.fx.ring('magic', P.pos.x, P.pos.y + 0.4, P.pos.z, 1.2, 40, 4, { vy: 1.4, col: [1.4, 2.8, 3.3] }) },
        { at: T3, fn: () => { mark.visible = false; P.forceMode = null; this.F.nimbus = 1; n.brain = null; n.path = null; n.g = null; { const q = rv(run0); n.place(q.x, q.y, q.z, RY); } R.auto = auto; this.F.flewOnce = 1; { const q = rv(run0).addScaledVector(rs, 4.2); P.place(q.x, q.z, RY - Math.PI / 2); } R.getOn(false); if (R.hop) R.hop.dur = 1.9; }, must: true },
        { at: T4, fn: (C) => { C.mood = 'flight'; n.voice('chirp', { pitch: 2 }); } }, { at: T5, fn: () => { app.bus.emit('dragonJoy'); } }, { at: T6 - 0.1, fn: () => { app.bus.emit('dragonSprint'); n.voice('joy', { vol: 0.9 }); n.puffs.ring(n.pos.x, n.pos.y, n.pos.z, 3, 26, 16, 1.4); } },
        { at: T6 + 0.9, fn: () => titleCard('FRIEND FOR LIFE', 'NIMBUS', 'the last cloud dragon', 3200, 'gold low') }
      ],
      captions: [{ at: 0.6, until: 3.6, text: 'Both eggs are safe. One of them just <i>knocked</i>.' }, { at: 4.2, until: 7.2, text: 'Nimbus has been the last one for a very long time.' }, { at: T2 + 0.9, until: T3 - 0.1, text: 'Dragons bond for life.' }],
      onEnd: () => {
        mark.visible = false; P.forceMode = R.on ? 'dragon' : null; R.auto = null; this.filming = false; const h = 150; { const q = rv(rim).addScaledVector(r, h); n.pos.set(q.x, n.air && n.pos.y > 285 ? n.pos.y : 320, q.z); } n.yaw = RY; n.air = true; n.vel.set(r.x * 30, 3, r.z * 30); if (!R.on) R.getOn(true);
        Object.assign(R, { spd: 30, pit: 0.08, vUp: 2, take: 0, hop: null, airT: 3, still: 0 }); R.seat(0.016); P.finish && P.finish(0, 0); app.cam.yaw = RY + Math.PI; app.cam.pitch = 0.16; app.cam.snap(P.pos, app.cam.yaw); this.done('nimbus'); n.friend = true;
        app.hud.questBanner('NEW STEED', 'Nimbus the Cloud Dragon', 'Look where you want to fly · Shift fast · Q roll · C down · H calls it, anywhere in the sky'); app.bus.emit('steedNew', { id: 'nimbus' });
      }
    });
    if (f0) return; film.start();
  }

  // ---------- afterwards ----------
  friendly() {
    const f = this.F, app = this.app, P = app.player; if (f.nimFly) return;
    if (P.ride === this.R && Math.hypot(P.pos.x - AERIE[0], P.pos.z - AERIE[1]) < 135 && P.pos.y < 330) this.cheer();
  }
  // Aerie looks up
  cheer() {
    const app = this.app, P = app.player, town = app.town, L = ['Is that a DRAGON?!', 'SPRIG IS ON A DRAGON!', 'It\'s beautiful...', 'Look! Up there!', 'The cloud dragons are back!', 'Hello, Nimbus! HELLO!', 'I told you it wasn\'t a cloud!', 'Wave, everybody!']; this.done('nimFly');
    const who = town && town.people ? town.people.filter(v => v.pos && Math.hypot(v.pos.x - AERIE[0], v.pos.z - AERIE[1]) < 120).sort(() => Math.random() - 0.5).slice(0, 7) : []; who.forEach((v, i) => setTimeout(() => { if (app.era === this.era && town.say) town.say(v, L[i % L.length], 3600); app.fx.burst('star', v.pos.x, v.pos.y + 2.4, v.pos.z, 14, 4, { up: 1.4, range: 400 }); }, 300 + i * 420));
    for (let i = 0; i < 5; i++) setTimeout(() => { if (app.era !== this.era) return; const a = i / 5 * TAU, x = AERIE[0] + Math.sin(a) * 34, z = AERIE[1] + Math.cos(a) * 34, y = T.height(x, z) + 26; app.fx.burst('petal', x, y, z, 26, 8, { range: 500 }); app.fx.burst('gold', x, y, z, 22, 9, { range: 500 }); }, 200 + i * 380); this.n.gesture('chirp'); app.bus.emit('dragonJoy');
  }
}

// ---------- the quest ----------
const nim = h => g => { const t = tale(g); return t ? [t.n.pos.x, t.n.pos.z, t.n.pos.y + h] : [NEST.x, NEST.z]; };
Object.assign(QUESTS, {
  nimbus: { kind: 'main', era: 'sky', title: 'The Last Cloud Dragon', desc: 'From the highest nest in the sky a young dragon sings, and nobody has ever sung back. The winds round the Roost throw everybody down again. But Halcyon said they would carry you, if you wore her Plume.',
    steps: [
      { id: 'climb', text: g => F(g).nimStair ? 'Ride the *Wind Stair* up to the *Roost*' : 'Wear Halcyon\'s Plume to the north-west edge of the *Crystal Hollows*, under the *Roost*', where: g => { const t = tale(g); return t ? t.next() : [EDGE[0], EDGE[1], 100]; }, check: g => !!F(g).nimMet },
      { id: 'trust', text: 'Come close to *Nimbus*: walk softly (*Alt*) while it looks away, stand still when it looks at you', where: nim(6), check: g => !!F(g).nimTrust },
      { id: 'song', text: 'Sing with *Nimbus*', where: nim(5), check: g => !!F(g).nimSong },
      { id: 'play', text: g => { const t = tale(g); return t && t.tg ? 'Catch the tip of its tail (' + t.tg.n + ' of 3)' : 'Play with *Nimbus*'; }, where: g => { const t = tale(g); if (!t || !t.tg) return nim(5)(g); const q = t.n.m.tailWorld(_c); return [q.x, q.z, q.y + 0.8]; }, check: g => !!F(g).nimPlay },
      { id: 'eggs', text: 'Keep the Gloom away from the *nest*', where: () => [NEST.x, NEST.z, T.height(NEST.x, NEST.z) + 6], check: g => !!F(g).nimbus },
      { id: 'fly', text: 'Fly home to *Aerie* with *Nimbus*', where: () => [AERIE[0], AERIE[1], 230], check: g => !!F(g).nimFly }
    ], reward: { amber: 200, items: { dew: 2 } } }
});

// ---------- what people say about it ----------
Object.assign(LINES, {
  skye_n0: { t: 'You rode a DRAGON! I saw you! I waved! Did Nimbus see me? Can I have a ride? Can I have *two* rides?', c: [{ t: 'When you\'re a bit bigger.', n: 'skye_n1' }, { t: 'Nimbus waved back.', n: 'skye_n1' }] },
  skye_n1: { t: 'I KNEW it. Wick said it was a cloud. It is NOT a cloud. It has a *face*. ...Does it like jam? I have jam.', do: g => { F(g).skyeNim = 1; } },
  lio_n0: { t: 'A dragon. A real dragon. And you just... *sang* to it? I\'ve been trying to ride a goose for a *year*.', c: [{ t: 'Have you tried singing to the goose?', n: 'lio_n1' }, { t: 'It takes patience.', n: 'lio_n2' }] },
  lio_n1: { t: '...', n: 'lio_n2' },
  lio_n2: { t: 'If you fly past again, tell Nimbus the kite on the green roof is mine. In case it wants to race. It will lose, probably. Tell it that too.', do: g => { F(g).lioNim = 1; } },
  wren_n0: { t: 'So. You went up to the Roost, where nobody has been in my lifetime, and I am told you did not say one single clever thing.', c: [{ t: 'I sang.', n: 'wren_n1' }, { t: 'I stood very still.', n: 'wren_n1b' }] },
  wren_n1: { t: 'You *sang*. My mother used to say that the cloud dragons stopped answering because people only ever asked them for favours. Perhaps nobody thought of simply singing back.', n: 'wren_n2' },
  wren_n1b: { t: 'Ha! Then you have more sense than every hero who ever went up there with a rope.', n: 'wren_n2' },
  wren_n2: { t: 'And there are eggs, I hear. *Two* of them. ...I am an old woman, Sprig. I thought I would be the last person in Aerie who had ever seen a dragon, and now I may be the first who sees them *hatch*.', do: g => { F(g).wrenNim = 1; } },
  roc_n: { s: 'halcyon', t: 'I saw the young dragon go by this morning, with somebody on its back. It has never carried anybody. It flew *twice* as carefully as it needs to, and looked round to see if anyone noticed.', c: [{ t: 'Did you know it had eggs?', n: 'roc_n2' }, { t: 'It snores, too.', n: 'roc_n3' }] },
  roc_n2: { s: 'halcyon', t: 'They have been in that nest since before I began to weep. They want warmth, small one. Not a fire. The *first* kind of warmth, the kind the sun had on its first morning. A dragon would know where to look for that.', do: g => { F(g).rocNim = 1; } },
  roc_n3: { s: 'halcyon', t: 'So do I. We are great singers, asleep.', n: 'roc_n2' }
});
let hooked = false;
export function hookNimbusTalk() {
  if (hooked) return; hooked = true; const { wren, lio, skye, halcyon } = TALK, once = (old, flag, line) => g => F(g).nimFly && !F(g)[flag] ? line : old(g);
  TALK.skye = once(skye, 'skyeNim', 'skye_n0'); TALK.lio = once(lio, 'lioNim', 'lio_n0'); TALK.wren = once(wren, 'wrenNim', 'wren_n0'); TALK.halcyon = once(halcyon, 'rocNim', 'roc_n');
}
