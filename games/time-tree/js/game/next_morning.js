// The next morning. Orin sits in the chair he once put with its back to the evening, with a new book on his knees, and
// looks at everything. Whoever comes through the Last Door can talk to him, sit down beside him on nine thousand years of
// evenings, and watch a day go by. What is around him is world/end_morning.js, what he says is morning_talk.js, and the
// little things that go on in every age once the story is over (the mornings are counted, a paper bird comes with an
// invitation, six new stars stand beside the Tree) are after_story() at the end.
import { THREE, worldMat, lamp, clamp, lerp, smooth, damp, TAU } from '../core/engine.js';
import { OldOrin } from '../actors/orin_old.js';
import { MorningBook, helloLantern, hookGeo, HANG } from '../world/morning_things.js';
import { KeeperStars } from '../world/keeper_stars.js';
import { Cinema, freest, titleCard } from './cinema.js';
import { words, speak, WHO, mark } from './film_words.js';
import { PaperBird } from './keeping.js';
import { ENTRY, idleWords } from './morning_talk.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), two = (x, y, z) => [v3(-x, y, z), v3(x, y, z)], rand = (a, b) => a + Math.random() * (b - a), $ = (id) => document.getElementById(id);
const DAY = 24 * 60, FAST = 84;                     // seconds a day lasts, and while somebody sits and looks at it
const SEAT = [-0.95, 0.5, 0.15];                    // on the pile of his evening books, beside him (seen from the chair)
// how Sprig sits there
const SIT = () => ({ h0: v3(-0.27, 0.24, 0.3), h1: v3(0.27, 0.24, 0.3), f0: v3(-0.17, -0.16, 0.46), f1: v3(0.17, -0.16, 0.46), lean: -0.03, twist: 0, bob: -0.02 });
const _a = new V(), _b = new V(), UP = v3(0, 1, 0);

export class OrinAtHome {
  constructor(app, E) {
    const sit = this.sit = E.kept.sit, S = E.scene, c = Math.cos(sit.a), s = Math.sin(sit.a); this.app = app; this.E = E; this.on = false; this.t = 0; this.night = false;
    // a point seen from the chair (x to his left, y above the sand, z to the front), and where somebody stands seen from there
    this.ch = (x, y, z, out = new V()) => out.set(sit.x + c * x + s * z, sit.y - 0.6 + y, sit.z - s * x + c * z); this.local = (p) => { const X = p.x - sit.x, Z = p.z - sit.z; return [c * X - s * Z, s * X + c * Z]; };
    this.O = new OldOrin().addTo(S); this.P = { h: [v3(-0.24, 0.34, 0.46), v3(0.24, 0.34, 0.46)], f: two(0.17, -0.2, 0.5), lean: 0.02, sit: 1 }; this.act = 'look'; this.actT = 5; this.waveT = 0; this.awake = 0; this.away = true; this.nibT = 0; this.talk = { t: 0, who: '' };
    this.L = helloLantern(); this.L.root.scale.setScalar(0.94); this.L.root.position.copy(this.ch(HANG.x, HANG.y, HANG.z)); S.add(this.L.root); this.swing = 0; this.hook = new THREE.Mesh(hookGeo(), worldMat({ vc: true, wrap: 0.5 })); this.hook.castShadow = true; this.hook.position.copy(this.ch(0, 0, 0)); this.hook.rotation.y = sit.a; S.add(this.hook);
    this.book = null; this.seat = null; this.film = null; this.want = null;
    this.who = { id: 'endorin', name: 'Orin', pos: this.ch(0, 0.1, 0), cam: (g) => { const at = this.ch(-0.12, 0.98, 0.1); const seat = this.seat ? 1 : 0; return freest(g, [[[this.ch(1.35, 1.5, 3.5), at]], [[this.ch(-1.5 - seat, 1.5, 3.3), at]], [[this.ch(2.6, 1.6, 2.4), at]]].filter(([[p]]) => this.clear(p, at)).concat([[[this.ch(1.35, 1.5, 3.5), at]]]))[0]; } };
    this.lan = { id: 'endlantern', name: 'the lantern', verb: 'Nudge', pos: this.L.root.position, use: () => this.nudge() }; this.pile = { id: 'endpile', name: 'nine thousand years of evenings', verb: 'Sit on', pos: this.ch(...SEAT), use: () => this.sitDown() };
    this.set(false);
  }
  // nobody stands between the camera and him
  clear(p, at) { const q = this.app.player.pos, dx = at.x - p.x, dz = at.z - p.z, l = Math.hypot(dx, dz), k = ((q.x - p.x) * dx + (q.z - p.z) * dz) / (l * l); return k < 0 || k > 0.92 || Math.abs((q.x - p.x) * dz - (q.z - p.z) * dx) / l > 0.75; }
  get F() { return this.app.prog.flags; }
  get S() { return this.app.prog.end || (this.app.prog.end = {}); }
  set(on) {
    this.on = on; const O = this.O; O.show(on); this.L.root.visible = this.hook.visible = on; if (this.book) this.book.root.visible = on; if (!on) { if (this.seat) this.standUp(true); return; }
    const s = this.sit; O.at(s.x, s.y, s.z, s.a).do('lap', { lid: 0.14, brow: 0.4, smile: 0.8, fresh: 1, up: 1.1 }); O.P = this.P; O.act = 'page'; O.snap(); this.L.light(0.66, true); this.away = true; if (!this.book) this.makeBook(); else this.page();
  }
  // the new book: on the left what he has kept, on the right the last thing he has written
  makeBook() {
    this.book = 1; let u = null; try { u = localStorage.getItem('tt_photo_v1'); } catch (e) { /* (then not) */ } const go = (pic) => { const B = this.book = new MorningBook(pic); this.E.scene.add(B.root); B.root.visible = this.on; B.root.position.copy(this.ch(0, 0.84, 0.62)); B.root.rotation.set(-0.12, this.sit.a, 0, 'YXZ'); B.root.updateMatrixWorld(); this.page(); };
    if (!u) return go(null); const i = new Image(); i.onload = () => go(i); i.onerror = () => go(null); i.src = u;
  }
  // (what stands on the page: the words in lines, the way he writes them)
  page() {
    const B = this.book, n = this.S.days || 1; if (!B || B === 1 || B.n === n) return; B.n = n; const c = B.pages[1].c, L = [[`Morning ${n}.`, 70, 150, 70, 0, 0.1]]; c.font = 'italic 600 52px Georgia, "Times New Roman", serif'; let y = 268, line = ''; const put = () => { if (line) { L.push([line, 70, y, 52, 0, 0.1]); y += 74; } line = ''; };
    for (const w of ENTRY(n).replace(/\*/g, '').split(' ')) { if (line && c.measureText(line + ' ' + w).width > 500) put(); line += (line ? ' ' : '') + w; } put(); B.lines = L; B.far = undefined; B.done();
  }
  // ---------- what can be done here ----------
  target(p) {
    if (!this.on || this.film || this.app.state !== 'play') return null; if (this.seat) return this.seat.t > 0.8 ? this.who : null;
    const [x, z] = this.local(p), d = Math.hypot(x, z); if (d > 3) return null; if (!this.F.nextMorning) return this.who;
    // (his table with the old evening book is on his left, the lantern hangs behind his right shoulder, the pile stands on his right)
    if (x > 0.7 && z < 1.25) return null; if (x < -0.2 && z < -0.35) return this.lan; if (x < -0.62 && d < 2.4) return this.pile; return this.who;
  }
  nudge() { this.swing = 1.2; this.app.bus.emit('lanternNudge', { p: this.L.root.position }); this.app.bus.emit('filmSays', { who: 'young', text: '*Hello!*', dur: 0.9, vol: 0.55 }); if (Math.random() < 0.5 || !this.F.nudged) { this.F.nudged = 1; this.say('...*Hello.*', 1.6, 1.2); } }
  // a few words, just like that (delay: how long he thinks about it first)
  say(text, dur = 0, delay = 0) { this.word = { text, t: -delay, dur: dur || 1.6 + text.length * 0.055, on: false }; }
  hush() { const w = this.word; this.word = null; if (w && w.on && !this.app.director) $('caption').classList.remove('on'); this.talk.t = 0; }
  // ---------- sitting there ----------
  sitDown() {
    const app = this.app, P = app.player, C = app.cam, q = this.ch(...SEAT); app.hud.prompt(null); this.seat = { t: 0, line: this.F.sitTip ? 5 : 9, yaw: this.sit.a - 0.42, pitch: 0.13, idle: 0, r: 5.0, from: app.camera.position.clone(), said: [] }; P.place(q.x, q.z, this.sit.a, q.y); P.lock = 1; P.pose = SIT(); app.bus.emit('sitDown', { p: q }); app.hud.root.classList.add('sit'); this.arm(false); this.E.portal.setOpen(false);
    C.over = (dt, I) => this.look(dt, I); if (!this.F.sitTip) { this.F.sitTip = 1; setTimeout(() => { if (this.seat) app.hud.toast('Look around with the <b>mouse</b> · <b>W A S D</b> to get up', '#ffd9a0'); }, 1800); }
  }
  standUp(quiet) {
    const app = this.app, P = app.player; if (!this.seat) return; this.seat = null; app.cam.over = null; P.lock = 0; P.pose = null; app.sky.dayLen = DAY; this.hush(); this.arm(true); app.hud.root.classList.remove('sit', 'calm'); this.E.portal.setOpen(true); if (quiet) return; const q = this.ch(-1.0, 0, 1.15); P.place(q.x, q.z, this.sit.a); app.cam.snap(P.pos, this.sit.a + PI);
  }
  arm(on) { const R = this.app.player.rig; for (const s of [R.backSlot, R.handSlot, R.handSlotL]) if (s) s.visible = on; }
  // the camera goes round the two of them, very slowly, unless the mouse has other ideas
  look(dt, I) {
    const s = this.seat, app = this.app; if (s && app.era !== this.E) this.standUp(true); if (!s || app.era !== this.E || app.state !== 'play') return false; const [dx, dy] = I && I.enabled ? I.look() : [0, 0]; s.yaw -= dx; s.pitch = clamp(s.pitch + dy, -0.12, 1.05); s.idle = dx || dy ? 0 : s.idle + dt; if (s.idle > 6) { s.yaw -= dt * 0.05 * smooth(6, 11, s.idle); s.pitch = damp(s.pitch, 0.12 + Math.sin(s.t * 0.05) * 0.06, 0.3, dt); }
    const at = this.ch(-0.42, 1.0, 0.1, _a), cp = Math.cos(s.pitch), p = _b.set(at.x + Math.sin(s.yaw) * cp * s.r, at.y + Math.sin(s.pitch) * s.r, at.z + Math.cos(s.yaw) * cp * s.r), E = this.E, gy = Math.max(E.groundAt(p.x, p.z), 0) + 0.3; if (p.y < gy) p.y = gy;
    const k = smooth(0, 1.8, s.t), C = app.camera; C.position.lerpVectors(s.from, p, k); C.lookAt(at.x, at.y + 0.28, at.z); if (Math.abs(C.fov - 50) > 0.05) { C.fov = damp(C.fov, 50, 3, dt); C.updateProjectionMatrix(); } C.updateMatrixWorld(); return true;
  }
  // ---------- every frame ----------
  update(dt, focus) {
    if (!this.on || this.film) return; const app = this.app, P = app.player, O = this.O, sit = this.sit, h = app.sky.time, T = this.t += dt, S = this.seat, d = Math.hypot(focus.x - sit.x, focus.z - sit.z), H = app.player.pos;
    if (d > 130) { this.away = true; return; } if (S && (app.era !== this.E || P.mode === 'ko' || app.travelling)) this.standUp(true); this.page();
    const talk = app.state === 'talk' && app.dialogue && app.dialogue.who === this.who, late = h >= 23 || h < 4.3; this.awake = talk || S ? 20 : Math.max(0, this.awake - dt); this.night = h > 20.6 || h < 4.6; const nap = this.nap = late && this.awake <= 0;
    // somebody comes through the Door: he waves
    if (d > 30) this.away = true; else if (this.away && d < 15 && !nap && app.state === 'play') { this.away = false; if (this.F.nextMorning) this.waveT = 2.8; } this.waveT = Math.max(0, this.waveT - dt);
    if ((this.actT -= dt) < 0) { this.actT = rand(6, 13); this.act = this.act === 'look' && !S && !this.night && Math.random() < 0.6 ? 'write' : 'look'; } const act = talk ? 'talk' : nap ? 'nap' : this.waveT > 0 ? 'wave' : this.act;
    // his hands
    const h0 = this.P.h[0], h1 = this.P.h[1], q = O.rig.hands, say = O.talk; let a = _a.set(-0.24, 0.34, 0.46), k = 5; _b.set(0.24, 0.34, 0.46);
    if (act === 'wave') { a.set(-0.5 + Math.sin(T * 8) * 0.1, 1.0, 0.2); k = 9; } else if (act === 'talk') { a.set(-0.27 - 0.1 * say, 0.4 + (0.1 + Math.sin(T * 2.3) * 0.07) * say, 0.47); _b.set(0.25, 0.35 + Math.max(0, Math.sin(T * 1.1)) * 0.09 * say, 0.46); } else if (act === 'nap') { a.set(-0.16, 0.3, 0.44); _b.set(0.16, 0.29, 0.45); }
    const B = this.book; if (B && B !== 1) {
      // he writes a line, line under line, over and over (it is a very small hand)
      if (act === 'write') { const t0 = this.nibT, t = this.nibT += dt, u = (t * 0.42) % 1; if (d < 24 && (!t0 || Math.floor(t0 * 0.42) !== Math.floor(t * 0.42))) app.bus.emit('penLine', { p: O.pos || sit }); const l = Math.floor(t * 0.42) % 5, up = u > 0.9 ? 0.03 : 0.003 + Math.abs(Math.sin(t * 15)) * 0.004; B.tip.set(-0.05 - Math.min(1, u / 0.9) * 0.22, 0.042 + up, -0.02 - l * 0.026 + Math.sin(t * 27) * 0.006); B.quill.position.copy(B.tip); B.quill.quaternion.setFromUnitVectors(UP, a.set(-0.5 + Math.sin(t * 9) * 0.04, 0.78, -0.3).normalize()); B.root.localToWorld(a.copy(B.tip)); O.rig.pivot.updateWorldMatrix(true, false); O.rig.pivot.worldToLocal(a); a.x -= 0.085; a.y += 0.045; a.z -= 0.075; k = 14; _b.set(0.33, 0.32, 0.42); this.quillUp = true; }
      else if (this.quillUp) { this.quillUp = false; B.quill.position.set(0.02, 0.03, -0.17); B.quill.rotation.set(1.45, 0, 0.12); }
    }
    h0.x = damp(h0.x, a.x, k, dt); h0.y = damp(h0.y, a.y, k, dt); h0.z = damp(h0.z, a.z, k, dt); h1.x = damp(h1.x, _b.x, 5, dt); h1.y = damp(h1.y, _b.y, 5, dt); h1.z = damp(h1.z, _b.z, 5, dt); this.P.lean = damp(this.P.lean, nap ? 0.09 + Math.sin(T * 1.1) * 0.018 : act === 'write' ? 0.09 : 0.01, 3, dt);
    // his face
    const near = d < 6.5 && !S, w = O.w; O.shut = false; w.lid = nap ? 1 : act === 'write' ? 0.42 : 0.12; w.smile = nap ? 0.4 : talk ? 0.75 : 0.85; w.brow = nap ? 0.1 : act === 'wave' ? 0.9 : 0.42; w.up = nap ? 0.94 : 1.12; O.nod = damp(O.nod, nap ? 0.12 : act === 'write' ? 0.05 : -0.04, 3, dt);
    if (nap) { O.watch(null); } else if (act === 'write') { O.watch(null); O.look(-0.15, -0.75); } else if (talk || near || act === 'wave' || (S && O.talk > 0.3)) O.watch(_a.set(H.x, H.y + 0.8, H.z)); else { O.watch(null); O.look(Math.sin(T * 0.23) * 0.5, 0.18 + Math.sin(T * 0.31) * 0.12); }
    // his voice: in a talk, or just like that
    const W = this.word; if (W) { W.t += dt; if (W.t >= 0 && !W.on && app.state === 'play' && !app.director) { W.on = true; const e = $('caption'); e.innerHTML = WHO.old + '"' + mark(W.text) + '"'; e.className = 'on story'; app.bus.emit('filmSays', { who: 'old', text: W.text, dur: W.dur }); this.talk.who = 'old'; this.talk.t = Math.min(W.dur - 0.2, 0.35 + W.text.length / 15); } if (W.t > W.dur || (W.on && app.state !== 'play')) this.hush(); }
    if (talk) O.talk = damp(O.talk, app.dialogue.typing ? 1 : 0, 9, dt); else speak(app, this.talk, dt, O); O.update(dt); this.lantern(dt, d);
    // whoever sits beside him: the day goes by
    if (S) {
      S.t += dt; const I = app.input, go = app.state === 'play' && !app.director; const on = go ? smooth(1.2, 5, S.t) : 0; this.rate = damp(this.rate || 0, on, go ? 1.2 : 6, dt); app.sky.dayLen = DAY / Math.pow(DAY / FAST, this.rate);
      P.lock = 1; P.yaw = sit.a; if (P.pose) { P.pose.twist = Math.sin(T * 0.2) * 0.06; P.gaze = null; }
      app.hud.root.classList.toggle('calm', S.t > 9 && S.idle > 2.5);
      if (go && S.t > 0.5 && (I.held('KeyW') || I.held('KeyA') || I.held('KeyS') || I.held('KeyD') || I.pressed('Space'))) { this.standUp(); return; }
      if (go && !this.word && (S.line -= dt) < 0) { S.line = rand(13, 22); const t = idleWords(app, S); if (t) this.say(t); }
    }
    if (this.want && app.state === 'play' && !app.director) { const w0 = this.want; this.want = null; if (w0 === 'sunrise') this.sunrise(); else if (w0 === 'sit') this.sitDown(); else app.dialogue.open(this.who, w0); }
  }
  // the lantern: a wind that comes and goes, and whoever gives it a push
  lantern(dt, d) {
    const L = this.L, t = this.t, n = this.app.sky.night; this.swing = damp(this.swing, 0, 0.55, dt); const a = Math.sin(t * 1.1) * 0.06 + Math.sin(t * 5.2) * this.swing * 0.5; L.root.rotation.set(Math.sin(t * 5.2 + 0.7) * this.swing * 0.2, this.sit.a + PI + Math.sin(t * 0.7) * 0.12, a, 'YXZ'); const k = clamp(0.5 + n * 0.6 + this.swing * 0.4, 0, 1.1); L.light(k, true); L.update(dt); if (n > 0.25 && d < 40) lamp(_a.copy(L.root.position).setY(L.root.position.y - 0.1), 9, '#ffb25a', 0.7 * smooth(0.25, 0.7, n));
  }
  // ---------- the first time: it does it again ----------
  sunrise() {
    const app = this.app, P = app.player, O = this.O, E = this.E, sky = app.sky, ch = (x, y, z) => this.ch(x, y, z), sit = this.sit, q = ch(...SEAT), h0 = sky.time, H1 = 4.5, LA = h0 > 3.2 && h0 < 4.95 ? 0 : 11, from = h0 > 4.7 ? h0 : h0 + 24;
    const hour = (t) => t < LA ? lerp(from, 24 + H1, (() => { const k = t / LA; return k * k * (3 - 2 * k) * 0.94 + k * 0.06; })()) : H1 + (LA ? 0 : Math.max(0, h0 - H1)) + (t - LA) * 0.036; this.hush(); P.vel.set(0, 0, 0); P.lock = 1; this.arm(false); P.place(q.x, q.z, sit.a, q.y); const me = P.pose = SIT(); this.act = 'look'; O.shut = false;
    const at = ch(-0.42, 1.0, 0.1), S = (t) => LA + t, W = words(app, this.talk, [
      [S(2.4), S(5.2), 'old', '...*There.*'], [S(7.2), S(10.4), 'old', 'Did you see? It did it *again!*'], [S(10.9), S(13.4), 'me', 'It does that every day.'], [S(13.9), S(15.9), 'old', '*Every* day?'], [S(17.2), S(20.6), 'old', 'And here I thought it was just being *kind*.'], [S(21.8), S(25), 'old', '...Then I shall need a *bigger book*.'],
      [S(27.6), S(33), 'old', 'I put this chair with its back to the evening, you know. So that I should never have to see it end.'], [S(34), S(37.4), 'old', 'Nine thousand years I sat here.'], [S(38), S(43), 'old', 'And I never once thought about *what I was facing*.']
    ]);
    // (the sun comes up in the ring of the Last Door: from behind the two of them it stands right in the middle)
    const shots = []; if (LA) shots.push({ dur: LA, from: [ch(-0.7, 3.1, -7.2), ch(-0.5, 3.4, 8)], to: [ch(-0.55, 2.5, -5.6), ch(-0.5, 3, 8)], fov: 52 });
    shots.push({ dur: 6.4, from: [ch(-0.55, 2.5, -5.6), ch(-0.5, 3, 8)], to: [ch(-0.5, 2.3, -4.9), ch(-0.5, 2.9, 8)], fov: 48 }, { dur: 7.2, from: [ch(0.95, 1.34, 2.35), ch(-0.32, 1.2, 0.1)], to: [ch(0.75, 1.3, 2.15), ch(-0.34, 1.2, 0.1)], fov: 40 }, { dur: 7.4, from: [ch(-2.3, 1.42, 1.9), ch(-0.32, 1.2, 0.12)], to: [ch(-2.1, 1.4, 2.1), ch(-0.3, 1.2, 0.12)], fov: 42 }, { dur: 5.4, from: [ch(0.7, 1.45, 1.75), ch(0, 1.25, 0.05)], to: [ch(0.6, 1.42, 1.62), ch(0, 1.25, 0.05)], fov: 38 }, { dur: 18.6, from: [ch(-0.5, 1.75, -3.1), ch(-0.5, 2.5, 8)], to: [ch(-0.5, 3.3, -8.6), ch(-0.5, 3.6, 8)], fov: 46 });
    const f = this.film = new Cinema(app, {
      mood: 'firstmorning', shots, captions: W.captions, events: [{ at: 0.05, must: true, fn: () => { app.audio && app.audio.cue && app.audio.cue('firstmorning'); titleCard(null); E.portal.setOpen(false); } }, ...W.events, { at: S(1.4), fn: () => app.bus.emit('sunBack', {}) }],
      update: (dt, t) => {
        const s = t - LA, h = hour(t); sky.time = h % 24; P.lock = 1; P.vel.set(0, 0, 0); P.yaw = sit.a; P.pose = me; speak(app, this.talk, dt, O, { me: P.rig });
        const to = s < 12.6 ? 0 : s < 21 ? 1 : 0, back = s > 9.6 && s < 21.2; me.twist = damp(me.twist, back ? 0.55 : 0, 4, dt); P.gaze = _b.set(back ? 0.8 : 0, back ? 0.3 : 0.25, 0); me.h0.y = 0.24 + (s > 10.9 && s < 13 ? Math.sin((s - 10.9) * 3) * 0.05 : 0);
        const w = O.w, p = this.P.h; w.lid = s < 0.6 ? 0.3 : 0.1; w.smile = s < 13.8 ? 1 : s < 16.6 ? 0.25 : s < 26 ? 0.95 : s < 38 ? 0.45 : 0.9; w.brow = s < 6 ? 0.6 : s < 13.8 ? 1 : s < 16.8 ? 1 : s < 26 ? 0.5 : s < 38 ? 0.1 : 0.7; w.up = 1.12; O.shut = false;
        if (to || (s > 7 && s < 10.6)) O.watch(_a.set(P.pos.x, P.pos.y + 0.8, P.pos.z)); else if (s > 21.4 && s < 25.4) { O.watch(null); O.look(-0.1, -0.7); } else { O.watch(null); O.look(0, 0.2); }
        const joy = smooth(6.8, 7.5, s) - smooth(9.6, 10.4, s), ink = smooth(21.6, 22.6, s) - smooth(25, 26, s); p[0].set(lerp(lerp(-0.24, -0.43, joy), -0.3, ink), lerp(lerp(0.34, 0.6 + Math.sin(s * 11) * 0.03, joy), 0.44, ink), lerp(lerp(0.46, 0.4, joy), 0.5, ink)); p[1].set(lerp(0.24, 0.43, joy), lerp(0.34, 0.6 + Math.sin(s * 11 + 0.6) * 0.03, joy), lerp(0.46, 0.4, joy)); O.nod = damp(O.nod, ink > 0.4 ? 0.08 : -0.05, 3, dt); O.update(dt); this.t += dt; this.lantern(dt, 5);
      },
      onEnd: () => { this.film = null; E.portal.setOpen(true); P.pose = null; P.gaze = null; P.lock = 0; P.rig.talk = 0; this.arm(true); this.talk.t = 0; O.talk = 0; O.nod = 0; if (f.t < f.total - 0.1) sky.time = 6; const g = ch(-1.0, 0, 1.2); P.place(g.x, g.z, Math.atan2(sit.x - g.x, sit.z - g.z)); app.cam.snap(P.pos, P.yaw + PI); this.F.nextMorning = 1; this.want = 'nm_gift'; app.save(); }
    }); f.start(); return f;
  }
}

// ---------- in every age, when the story is over ----------
const portalNear = (E, p) => { const D = E.portal; return D ? Math.hypot(D.x - p.x, D.z - p.z) : 1e9; };
// a paper bird with a few words on it. It looks for Sprig, comes down in front of him, and waits
export class Invite {
  constructor(app) {
    this.app = app; this.E = app.era; const P = app.player, a0 = app.cam.yaw + PI; let best = null; for (const a of [-0.55, 0.55, -0.9, 0.9, 0.25, -0.25, 1.4, -1.4, 2, -2]) { const x = P.pos.x + Math.sin(a0 + a) * 3, z = P.pos.z + Math.cos(a0 + a) * 3, y = P.groundHeight(x, z, P.pos.y + 0.8); if (Math.abs(y - P.pos.y) > 0.7 || (this.E.waterAt && this.E.waterAt(x, z) > y) || this.E.cols.near(x, z, []).some(c => !c.off && !c.npc && Math.hypot(c.x - x, c.z - z) < (c.r || Math.max(c.hx || 0, c.hz || 0)) + 0.4 && c.y1 > y + 0.05)) continue; best = { x, y, z, a: a0 + a }; break; }
    this.at = best; if (!best) return; this.B = new PaperBird(this.E.scene, best.x, best.y, best.z, 0); this.B.g.scale.setScalar(1.7); this.t = 0; this.land = best.a + PI; this.who = { id: 'teabird', name: 'the paper bird', verb: 'Pick up', pos: v3(best.x, best.y - 0.4, best.z) }; app.bus.emit('teaBird', { p: this.who.pos, s: 'come' });
  }
  near(p) { return this.B && !this.B.fly && this.t > 5.6 && Math.hypot(this.at.x - p.x, this.at.z - p.z) < 2.6 ? this.who : null; }
  update(dt) {
    const B = this.B, q = this.at, g = B.g; this.t += dt; if (B.fly || this.t > 5.6) { B.update(dt, this.app.fx); return; }
    // down in one wide bow, with the wings going all the time, and then a little hop
    const k = this.t / 5.4, r = (1 - smooth(0, 1, k)) * 15, a = this.land + (1 - k) * 4.4, y = q.y + 0.02 + Math.pow(Math.max(0, 1 - k), 1.5) * 11, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (k < 0.97) g.rotation.y = Math.atan2(x - g.position.x || 1e-3, z - g.position.z); else g.rotation.y = this.land; g.position.set(x, Math.max(y, this.E.groundAt(x, z) + 0.05), z); g.rotation.z = -0.4 * (1 - k); B.pose(0.25 + Math.sin(this.t * lerp(16, 9, k)) * 0.75);
  }
  done() { if (this.B) this.B.dispose(); this.B = null; }
}

let last = null, stars = null, calm = 0;
export function afterStory(app, dt) {
  const S = app.prog.end, F = app.prog.flags, E = app.era, over = !!(S && S.done && F.homecoming);
  // the mornings are counted (the hands of the clock may be turned back by a film: that is not a day)
  const h = app.sky.time; if (over) { if (!S.days) S.days = 1; if (last !== null) { const d = (h - last + 24) % 24, to = (5 - last + 24) % 24; if (d > 0 && d < 23.2 && to > 0 && to <= d) { S.days++; app.bus.emit('newMorning', { n: S.days }); } } last = h; } else last = null;
  // six golden stars beside the Tree, in every age that comes after his
  const want = over && E.id !== 'sky' && !(app.party && app.party.stars), k = want ? smooth(0.45, 0.95, app.sky.night) * (E.id === 'city' ? 0.8 : 1) : 0; if (k > 0 && !stars) stars = new KeeperStars(null); if (stars) { if (stars.g.parent !== E.scene) E.scene.add(stars.g); stars.update(dt, app.camera, k); }
  // and one morning a paper bird comes down
  const I = app.invite; if (I) { if (I.E !== E || !over) { I.done(); app.invite = null; calm = 0; } else { I.update(dt); if (I.B && I.B.fly && I.B.fly.t > 11) { I.done(); app.invite = null; } else if (I.B && !I.B.fly && Math.hypot(I.at.x - app.player.pos.x, I.at.z - app.player.pos.z) > 45) { I.done(); app.invite = null; calm = -20; } } return; }
  if (!over || E.id === 'end' || F.nextMorning || app.quests.state('tea') !== -1 || app.homing || app.party || F.lanternNight || app.wantNight) { calm = 0; return; } const P = app.player, B = app.combat.boss; if (app.state !== 'play' || app.director || !P.ground || P.ride || P.inCombat || P.lock || P.mode !== 'ground' || h < 5.6 || h > 20.5 || (B && B.awake) || portalNear(E, P.pos) < 6) { calm = Math.min(calm, 3); return; }
  if ((calm += dt) > 7) { calm = 0; const n = new Invite(app); if (n.at) app.invite = n; }
}
