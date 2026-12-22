// The third thread of time: the strip of red. If the last two dragon eggs of Year 0 hatched (game/sunpearls.js), the
// sky of Year 1,024 is full of cloud dragons, and Old Nimbus lies in the Amber Fields, as big as a hill, with a faded
// strip of cloth round one horn that Sprig still has to tie there. In Year 12,000 the same dragon is stone, in the
// middle of a square, and the city ties new ribbons to its horns every spring. If the eggs never hatched, a lonely
// dragon of stone lies on that spot in both ages, and the sky is empty.
// This keeps the two places in step with the save, plays the films (the first sight of the dragons, Old Nimbus waking,
// the knot, the square in the city) and gives the things to look at and talk to. The places are in
// world/dragon_sites.js, the far dragons in world/dragon_flock.js, the bodies in actors/elder.js, the words and the
// quest in ribbon_story.js. Threads (threads.js) owns this.
import { THREE, clamp, damp, dampAngle, wrapAngle, lerp, smooth, rand, TAU, worldMat } from '../core/engine.js';
import { Elder, Grandchild } from '../actors/elder.js';
import { COATS } from '../actors/dragon_model.js';
import { Flock, roundPath } from '../world/dragon_flock.js';
import { forestSite, citySite, strips } from '../world/dragon_sites.js';
import { Cinema, titleCard, freest } from './cinema.js';
import { SPOT, wantsTie, hookRibbonTalk } from './ribbon_story.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V(), _b = new V(), _c = new V();
const WAY = { forest: 0.63, city: 0.78 };                 // which way the open side looks (towards where visitors come from)
const RED = '#e23c2c', OLD_RED = '#d9796c';
const TREE = { x: -40, z: -60 };                          // the Time Tree stands on the same spot in every age

export class Ribbon {
  constructor(threads) {
    this.T = threads; this.app = threads.app; this.S = {}; this.busy = false; this.startT = 14; this.seeT = 0; this.humT = 4; this.t = 0;
    this.app.bus.on('questDone', ({ id }) => { if (id === 'ribbon') this.coat(); });
  }
  get F() { return this.app.prog.flags; }
  get saved() { return !!this.F.hatched; }
  here() { return this.app.era ? this.S[this.app.era.id] || null : null; }

  // ---------- the two places ----------
  build(id, E) {
    if (id !== 'forest' && id !== 'city') return; hookRibbonTalk();
    if (!this.S[id]) { const site = (id === 'city' ? citySite : forestSite)(E, SPOT.x, SPOT.z, WAY[id]); this.S[id] = { id, E, site, x: SPOT.x, z: SPOT.z, gy: site.gy, way: WAY[id], saved: null, elder: null, kids: [], flock: null, d: 1e9 }; }
    this.sync(id);
  }
  // which of the two pasts is it? (called whenever an age is entered)
  sync(id) {
    const s = this.S[id]; if (!s || s.saved === this.saved) return; const app = this.app, E = s.E, city = id === 'city', saved = s.saved = this.saved; this.empty(s); s.site.show(saved);
    // his middle is the middle of the ring he lies in; his head is on the open side
    const yaw = 0.6 - s.way, C = Math.cos(yaw), N = Math.sin(yaw), o = s.elder = new Elder(app, E, { stone: city || !saved }); s.gy2 = s.gy + (city && saved ? 0.2 : 0);
    o.place(s.x - (C * 3.6 - N * 0.6), s.gy2, s.z - (-N * 3.6 - C * 0.6), yaw); if (o.stone) o.update(0); else { o.m.ribbon(OLD_RED); o.settle(0); }
    if (!s.cols) { s.cols = o.bulk().map(([x, z, r, top]) => E.cols.cyl(x, z, r, s.gy - 1, top)); s.neck = o.neckBulk().map(([x, z, r, top]) => E.cols.cyl(x, z, r, s.gy - 1, top)); } for (const c of s.neck) c.off = false;
    const w = (r, a, y = 0) => new V(s.x + Math.cos(s.way + a) * r, s.gy + y, s.z + Math.sin(s.way + a) * r), h = o.m.headWorld(new V()), f = o.m.lookDir(new V()); s.nose = h.clone().addScaledVector(f, 3.2); s.nose.y = s.gy2 + 1.4; s.stand = w(21.5, 0.1);
    s.who = {}; const who = (k, name, verb, pos, r, o2 = {}) => { s.who[k] = Object.assign({ id: k, name, verb, pos, at: pos.clone().setY(s.gy), r }, o2); };
    if (!saved && !city) who('sleepstone', 'the stone dragon', 'Look at', s.nose, 4.2, { cam: () => this.wideCam(s, 13, 5) });
    if (!saved && city) { who('obstacle', 'the sign', 'Read', s.site.sign, 2.6); }
    if (saved && city) { who('dragonplaque', 'the plaque', 'Read', s.site.plaque, 2.6); who('stonedragon', 'the stone dragon', 'Touch', s.nose, 4.0, { cam: () => this.wideCam(s, 13, 5) }); const p = this.paw(o); who('chalk', 'the chalk', 'Read', p, 2.6); this.hang(s); }
    if (saved && !city) {
      who('oldshell', 'the eggshell', 'Look at', s.site.shell, 2.7); who('oldnimbus', 'Old Nimbus', 'Talk to', w(17, 0, 5), 13.5, { cam: () => this.talkCam(s) });
      const H = { elder: o, centre: new V(s.x, s.gy, s.z), r: 10.4, bed: [w(2.2, 0.7), w(1.6, 2.6)] }; for (const p of H.bed) p.y = E.T.height(p.x, p.z);
      s.kids = ['drizzle', 'thunder'].map((id2, i) => { const k = new Grandchild(app, E, id2, H), b = H.bed[i]; k.place(b.x, b.y, b.z, s.way + i * 2.4); k.who = { id: id2, name: k.name, verb: 'Tickle', pos: k.pos, at: k.pos, r: 2.3, use: () => this.tickle(k) }; return k; }); s.kids[0].other = s.kids[1]; s.kids[1].other = s.kids[0];
    }
    if (saved) { if (!s.flock) this.dragons(s); s.flock.on = true; } else if (s.flock) s.flock.on = false;
  }
  // everything that belongs to the other past goes away
  empty(s) { for (const n of [s.elder, ...s.kids]) if (n) { n.m.root.removeFromParent(); n.puffs.m.removeFromParent(); } s.elder = null; s.kids = []; if (s.hung) { s.hung.removeFromParent(); s.hung = null; } }
  clear() { for (const id in this.S) { const s = this.S[id]; this.empty(s); s.site.a.visible = s.site.b.visible = false; if (s.flock) s.flock.on = false; } }     // (only for trying things out)
  // the rounds the dragons fly: about the Time Tree, over the west of the land, and right above the place itself; one
  // wing in the forest goes wherever Sprig is
  dragons(s) {
    const h = s.E.T.height, R = (...a) => roundPath(h, ...a); s.flock = new Flock(this.app, s.E.scene, s.id === 'forest' ? [
      { pts: R(TREE.x, TREE.z, 350, 215, 60, { seed: 3, wave: 34 }), n: 8, speed: 21, size: 1.25 }, { pts: R(s.x, s.z, 118, s.gy + 82, 52, { seed: 5, wave: 16, dir: -1 }), n: 6, speed: 17, at: 0.3 }, { pts: R(-300, 500, 420, 170, 60, { seed: 9 }), n: 7, speed: 20, at: 0.5 }
    ] : [
      { pts: R(TREE.x, TREE.z, 300, 262, 60, { seed: 4, wave: 14 }), n: 6, speed: 20, size: 1.2 }, { pts: R(-880, -130, 330, 142, 60, { seed: 6, wave: 20, squash: 2.3, n: 18 }), n: 9, speed: 21, at: 0.2 }, { pts: R(s.x, s.z, 96, 92, 50, { seed: 7, wave: 9, dir: -1, n: 10 }), n: 5, speed: 16, at: 0.6 }
    ]);
  }
  // Sprig wanders far, so the third wing comes along: once it is out of sight it takes a new round nearby
  visit(s, dt) {
    if (s.id !== 'forest' || (this.visitT = (this.visitT || 0) - dt) > 0) return; this.visitT = 5; const P = this.app.player.pos; if (s.flock.gap(2, P) < 900) return; const a = rand(0, TAU), r = rand(170, 260); let x = P.x + Math.cos(a) * r * 0.8, z = P.z + Math.sin(a) * r * 0.8; const d = Math.hypot(x - TREE.x, z - TREE.z); if (d < r + 210) { const k = (r + 210) / Math.max(d, 1); x = TREE.x + (x - TREE.x) * k; z = TREE.z + (z - TREE.z) * k; }
    s.flock.route(2, roundPath(s.E.T.height, x, z, r + 60, 120, 58, { seed: Math.floor(this.t * 7) + 1, dir: Math.random() < 0.5 ? 1 : -1 }), rand(0, 1));
  }
  // a wing passes the point p after t seconds (for the films)
  aim(fl, i, p, t, upTo = 1) { const W = fl.W[i]; let b = 0, bd = 1e9; for (let k = 0; k < 400; k++) { const u = k / 400 * upTo, d = W.C.getPointAt(u, _c).distanceTo(p); if (d < bd) { bd = d; b = u; } } W.s = b * W.len - W.speed * t; fl.update(0.001); }
  paw(o) { const L = o.m.legs && o.m.legs[1], p = new V(); if (L && L.foot) p.copy(L.foot); else p.set(0.8, 0.1, 1.9); return o.m.world(p.clone()).setY(o.pos.y + 0.9); }
  // hundreds of ribbons on the stone horns
  hang(s) {
    const m = s.elder.m, L = [], P = [[0.19, 0.38, 0.14], [0.25, 0.58, 0], [0.35, 0.78, -0.34], [0.42, 0.84, -0.78], [0.37, 0.98, -1.16]]; m.root.updateMatrixWorld(true);
    for (const sd of [1, -1]) { const C = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new V(x * sd, y, z))); for (let i = 0; i < 46; i++) { const u = 0.1 + (i / 46) * 0.84, q = m.headIn.localToWorld(C.getPointAt(u, new V())), a = i * 2.4, r = 0.3 * (1 - u * 0.7); L.push({ x: q.x + Math.cos(a) * r, y: q.y + 0.12, z: q.z + Math.sin(a) * r, len: 0.7 + ((i * 37) % 11) / 11 * 1.1, ry: a, w: 0.9 + ((i * 13) % 7) / 7 * 0.6 }); } }
    s.hung = strips(L); s.E.scene.add(s.hung);
  }
  // ---------- cameras for looking and talking ----------
  wideCam(s, back, up) { const P = this.app.player.pos, a = Math.atan2(P.z - s.z, P.x - s.x); return [new V(P.x + Math.cos(a + 0.5) * back * 0.55, P.y + up * 0.62, P.z + Math.sin(a + 0.5) * back * 0.55), new V(lerp(P.x, s.nose.x, 0.7), s.gy + 2.0, lerp(P.z, s.nose.z, 0.7))]; }
  talkCam(s) { const P = this.app.player.pos, h = s.elder.m.headWorld(_c), dx = P.x - h.x, dz = P.z - h.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; return [new V(P.x + ux * 5.6 - uz * 3.3, P.y + 2.7, P.z + uz * 5.6 + ux * 3.3), new V(lerp(P.x, h.x, 0.7), lerp(P.y + 0.9, h.y, 0.56), lerp(P.z, h.z, 0.7))]; }

  // ---------- every frame ----------
  calm() { const app = this.app, P = app.player; return app.state === 'play' && !app.director && !this.busy && !P.inCombat && P.mode !== 'ko' && P.mode !== 'swim' && !P.ride && P.ground && !(app.boss && app.boss.awake) && !(app.dialogue && app.dialogue.on); }
  update(dt) {
    this.t += dt; const app = this.app, F = this.F, P = app.player, id = app.era && app.era.id; this.begin(dt);
    if (id === 'sky') { if (F.redTied) { const n = app.riding && app.riding.n; if (n && n.m && !n.m.rib) n.m.ribbon(RED); } return; }
    const s = this.here(); if (!s || !s.elder) return; const o = s.elder, d = s.d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z), cam = app.camera;
    // (nothing of this is drawn when it is far away or behind the camera)
    let show = d < 70; if (!show && d < 1000) { cam.getWorldDirection(_a); _b.set(s.x - cam.position.x, 0, s.z - cam.position.z); const l = _b.length() || 1; show = (_a.x * _b.x + _a.z * _b.z) / l > 0.1 * Math.hypot(_a.x, _a.z) || l < 80; } if (this.filming) show = true;
    o.m.root.visible = show; (s.saved ? s.site.a : s.site.b).visible = show; if (s.hung) s.hung.visible = show; for (const k of s.kids) k.m.root.visible = show && d < 170;
    s.site.update(dt, app.fx, d < 130);
    if (s.saved) { s.flock.update(dt); this.visit(s, dt); }
    if (!o.stone) {
      if (!this.filming) { o.wakes = !!F.oldFilm && d < 38; const h = o.m.headWorld(_a), q = Math.hypot(P.pos.x - h.x, P.pos.z - h.z); o.bow = o.wakes && (q < 13 || (app.state === 'talk' && d < 40)) ? 1 : 0; if (app.state === 'talk' && d < 40) o.awake = Math.max(o.awake, 4); }
      o.update(dt); for (const c of s.neck) c.off = o.wakeK > 0.22; if (d < 260) for (const k of s.kids) k.update(dt);
    } else if (d < 26 && app.sky && app.sky.night > 0.45 && !s.saved && (this.humT -= dt) <= 0) { this.humT = rand(7, 12); app.bus.emit('dragonVoice', { id: 'purr', at: s.nose, pitch: -15, vol: 0.5 }); }
    if (!s.saved || !this.calm()) { this.seeT = 0; return; }
    // the films, each of them once
    if (s.id === 'forest' && !F.dragonSky) { if ((this.seeT += dt) > 2.2) this.skyFilm(s); return; }
    if (s.id === 'forest' && !F.oldFilm && d < 44) { this.wakeFilm(s); return; }
    if (s.id === 'city' && !F.stoneSeen && d < 56) this.squareFilm(s);
  }
  // some time after the eggs have hatched: something has changed, far away
  begin(dt) {
    const app = this.app, q = app.quests; if (!this.saved || !q || q.state('ribbon') !== -1 || app.state !== 'play' || app.director || app.player.mode === 'ko' || (this.startT -= dt) > 0) return;
    app.hud.toast('Something has changed, far down the river of time…', '#ffe9a0'); q.start('ribbon'); if (app.save) app.save();
  }

  // ---------- something close by ----------
  near(P) {
    const s = this.here(); if (!s || this.busy || s.d > 34) return null; let best = null, bd = 99; const p = P.pos, o = s.elder;
    const look = (w, r = w.r) => { const d = Math.hypot(w.at.x - p.x, w.at.z - p.z); if (d < r && d / r < bd && Math.abs(w.at.y - p.y) < 3) { bd = d / r; best = w; } };
    for (const k in s.who) if (k !== 'oldnimbus') look(s.who[k]); for (const k of s.kids) if (!k.air && k.mode !== 'nap') look(k.who);
    if (!best && s.who.oldnimbus && this.F.oldFilm && o.wakeK > 0.55) { const h = o.m.headWorld(_a), w = s.who.oldnimbus; w.at.set(h.x, p.y, h.z); w.pos.set(h.x, h.y + 1, h.z); look(w); }
    return best ? { kind: 'ribbon', who: best } : null;
  }
  use(th) { if (th.who.use) th.who.use(); else this.app.dialogue.open(th.who); }
  tickle(k) {
    const app = this.app, P = app.player; P.yaw = Math.atan2(k.pos.x - P.pos.x, k.pos.z - P.pos.z); P.cheerT = 0.8; k.gesture(Math.random() < 0.5 ? 'hop' : 'sneeze'); k.voice('joy'); app.fx.burst('star', k.pos.x, k.pos.y + 0.8, k.pos.z, 12, 3, { col: [2.4, 2.0, 2.8] }); app.bus.emit('babyTickle', { at: k.pos }); k.look = 'hero';
    if (Math.random() < 0.4) app.hud.toast(k.id === 'drizzle' ? '<b>Drizzle</b> has your sleeve now. It is hers.' : '<b>Thunder</b> sneezed a very small cloud. It is raining on your left foot.', '#ffd0e4');
  }
  mapMarks() {
    const s = this.here(), X = this.app.explore; if (!s || !((X && X.seen(s.x, s.z)) || (s.saved && this.app.quests.on('ribbon', s.id === 'city' ? 'city' : 'old')))) return [];
    const [name, sub] = s.id === 'city' ? (s.saved ? ['Dragon Square', 'A dragon of stone, and a great many red ribbons'] : ['Obstacle 114', 'Natural stone. Please do not park on it']) : (s.saved ? ['Old Nimbus', 'The cloud dragon, 1,024 years old'] : ['The Sleeping Stone', 'A hill shaped like a dragon']);
    return [{ kind: 'dragon', x: s.x, z: s.z, r: 13, name, sub }];
  }
  // the thread is tied: the colours of a very old dragon
  coat() {
    const app = this.app, S = app.prog, C = COATS.silver; (S.coats || (S.coats = {})).silver = 1; app.bus.emit('coat', { id: 'silver', isNew: true });
    setTimeout(() => app.hud.questBanner('A NEW COAT FOR NIMBUS', C.name, C.sub + ' · change it under Steeds in the journal'), 4200); if (app.save) app.save();
  }

  // ---------- the first sight of them ----------
  skyFilm(s) {
    const app = this.app, P = app.player, F = this.F, h = s.E.T.height, p = P.pos.clone(), r = Math.atan2(p.z - TREE.z, p.x - TREE.x), D = new V(-Math.sin(r), 0, Math.cos(r)), O = new V(Math.cos(r), 0, Math.sin(r)), fl = s.flock; this.busy = this.filming = true;
    // the third wing comes over the hill behind Sprig, straight over the leaf on Sprig's head, and away
    const pt = (f, o, y, over = 24) => { const x = p.x + D.x * f + O.x * o, z = p.z + D.z * f + O.z * o; return [x, Math.max(p.y + y, h(x, z) + over), z]; }, path = [pt(-420, 30, 150, 60), pt(-240, 6, 84, 40), pt(-120, 0, 46), pt(-50, 0, 27, 15), pt(20, 0, 23, 14), pt(90, 4, 36), pt(230, 30, 88, 40), pt(420, 170, 140, 60), pt(420, 430, 160, 60), pt(120, 620, 170, 60), pt(-260, 560, 170, 60), pt(-480, 280, 160, 60)]; fl.route(2, path);
    const W = fl.W[2], sp = W.speed; W.speed = 25; this.aim(fl, 2, p, 4.0, 0.5); const L = fl.lead(2), at = (f, o, y) => p.clone().addScaledVector(D, f).addScaledVector(O, o).setY(p.y + y); P.vel.set(0, 0, 0); P.yaw = Math.atan2(D.x, D.z); let sung = 0;
    new Cinema(app, { skipAfter: 1, mood: 'film', shots: [
      // Sprig, who has not noticed anything yet; behind Sprig, far up, something is coming
      { dur: 3.5, fov: 46, cam: k => [at(3.9 + k * 0.5, 1.1, 0.8), at(-6, 0.1, 2.5 + k * 1.1)] },
      // they go right over
      { dur: 4.4, fov: 66, ease: 'out', cam: k => [at(-8.2, 1.5, 0.85), at(24, 0, 20 - k * 14.5)] },
      // and alongside the first of them, over the trees
      { dur: 4.2, fov: 48, cam: k => { const q = L.pos, d2 = L.dir, x = d2.z, z = -d2.x; return [new V(q.x + x * (31 - k * 5) + d2.x * (13 - k * 9), q.y - 3 + k * 3, q.z + z * (31 - k * 5) + d2.z * (13 - k * 9)), new V(q.x - d2.x * 5, q.y + 0.4, q.z - d2.z * 5)]; } }
    ], captions: [{ at: 8.2, until: 12, text: 'Two eggs hatched in Year 0. Nobody has been able to count them since.', cls: 'story' }],
    events: [{ at: 0.2, fn: () => app.bus.emit('dragonSky', { at: p }) }, { at: 4.4, fn: () => { titleCard('A THREAD OF TIME', 'THE SKY REMEMBERS', 'Magic Forest · Year 1,024', 3300, 'thread low'); app.bus.emit('threadTied'); } }],
    update: (dt, t) => { P.yaw = Math.atan2(D.x, D.z); P.pose = t > 2.4 ? { lean: -0.34 * smooth(2.4, 3.2, t) } : null; if (t > 3.6 && t < 5.4 && Math.random() < dt * 40) app.fx.one(Math.random() < 0.6 ? 'leaf' : 'petal', p.x + rand(-7, 7), p.y + rand(0.3, 4), p.z + rand(-7, 7), D.x * rand(4, 9), rand(0, 2), D.z * rand(4, 9), { life: 1.4 }); if (t > 1.2 + sung * 1.5 && sung < 6) { sung++; app.bus.emit('dragonVoice', { id: sung % 3 === 1 ? 'song' : sung % 3 === 2 ? 'joy' : 'chirp', at: L.pos, pitch: [0, 4, 7, -5, 2, 0][sung - 1], vol: 0.9 }); } },
    onEnd: () => { P.pose = null; W.speed = sp; titleCard(null); F.dragonSky = 1; this.busy = this.filming = false; if (app.journal && app.journal.forget) app.journal.forget('forest'); if (app.save) app.save(); } }).start();
  }

  // ---------- the hill opens an eye ----------
  wakeFilm(s) {
    const app = this.app, P = app.player, F = this.F, o = s.elder, st = s.stand, gy = s.gy, h0 = o.m.headWorld(new V()), f0 = o.m.lookDir(new V()), c = Math.cos(s.way), n = Math.sin(s.way), w = (r, a, y) => new V(s.x + Math.cos(s.way + a) * r, gy + y, s.z + Math.sin(s.way + a) * r); this.busy = this.filming = true; o.wakes = false; o.awake = 0; o.bow = 0; o.breathT = 1e9;
    const eye = o.m.headIn.localToWorld(new V(-0.42, 0.3, 0.62)), eye2 = o.m.headIn.localToWorld(new V(0.42, 0.3, 0.62)), up = eye.y > eye2.y ? eye : eye2; let said = 0; P.vel.set(0, 0, 0); P.place(st.x, st.z, Math.atan2(s.x - st.x, s.z - st.z)); const kid = s.kids[0]; if (kid) { kid.mode = 'climb'; kid.st = 1; kid.up = true; kid.T = 14; }
    new Cinema(app, { skipAfter: 1, mood: 'film', shots: [
      { dur: 3.8, fov: 50, ease: 'inOut', from: [w(33, 0.24, 3.4), w(6, 0, 1.9)], to: [w(29.5, 0.19, 2.6), w(6, -0.05, 1.8)] },
      { dur: 3.4, fov: 34, ease: 'inOut', from: [up.clone().add(new V(c * 8.4, 1.1, n * 8.4)), up.clone().add(new V(0, -0.55, 0))], to: [up.clone().add(new V(c * 6.2, 0.6, n * 6.2)), up.clone().add(new V(0, -0.45, 0))] },
      { dur: 4.6, fov: 58, cam: k => { const q = o.m.headWorld(_a), e = w(30 - k * 1.5, -0.22, 1.5 + k * 0.6); return [e, new V(lerp(s.x + c * 9, q.x, 0.8), Math.max(gy + 3, q.y * 0.72 + gy * 0.28), lerp(s.z + n * 9, q.z, 0.8))]; } },
      { dur: 2.2, fov: 52, ease: 'inOut', cam: () => this.talkCam(s) }
    ], captions: [{ at: 0.5, until: 3.6, text: 'A hill. With flowers on it. <b>Breathing.</b>', cls: 'story' }],
    events: [{ at: 4.5, fn: () => { app.bus.emit('dragonVoice', { id: 'purr', at: o.pos, pitch: -13, vol: 1.2 }); } }, { at: 7.3, fn: () => { o.awake = 30; o.wakes = true; app.cam.shake(0.05); o.voice('coo'); for (let i = 0; i < 30; i++) app.fx.one('petal', s.x + rand(-9, 9), gy + rand(3, 7), s.z + rand(-9, 9), rand(-2, 2), rand(1, 3), rand(-2, 2), { life: 3 }); } }, { at: 8.6, fn: () => { titleCard('A THREAD OF TIME', 'OLD NIMBUS', 'One thousand and twenty-four years old', 3400, 'thread low'); app.bus.emit('threadTied'); } }, { at: 11.9, fn: () => { o.bow = 1; } }],
    update: (dt, t) => { P.yaw = Math.atan2(s.x - st.x, s.z - st.z); o.lidK = t < 4.7 ? 1 : t < 7.4 ? lerp(1, 0.12, smooth(4.7, 5.9, t)) + (t > 6.3 && t < 6.6 ? 0.7 : 0) : lerp(0.12, 0.22, smooth(7.4, 9, t)); P.pose = t > 7.6 ? { lean: -0.3 * smooth(7.6, 9.2, t) * (1 - smooth(12, 13.6, t) * 0.6) } : null; if (t > 7.4 && t < 9.4) { said += dt; if (said > 0.35) { said = 0; app.fx.burst('dust', s.x + rand(-9, 9), gy + 0.4, s.z + rand(-9, 9), 5, 2); } } },
    onEnd: () => { o.lidK = null; o.breathT = 3; P.pose = null; titleCard(null); o.awake = 8; o.wakes = true; o.bow = 1; if (o.wakeK < 0.9) o.settle(1); F.oldFilm = 1; this.busy = this.filming = false; if (app.save) app.save(); const w2 = s.who.oldnimbus, h = o.m.headWorld(_a); w2.at.set(h.x, P.pos.y, h.z); w2.pos.set(h.x, h.y + 1, h.z); app.dialogue.open(w2); } }).start();
  }

  // ---------- Year 0: the knot ----------
  wants() { return !this.busy && wantsTie(this.app); }
  tie(R) {
    const app = this.app, P = app.player, F = this.F, n = R.n, pick = s => n.m.headIn.localToWorld(new V(0.3, 0.5, 0.06)); if (this.busy) return; this.busy = true; P.vel.set(0, 0, 0); n.path = null; n.mood = 'stand'; n.g = null; n.look = null;
    // Nimbus puts its head down to Sprig; Sprig stands by the left horn
    let bow = 0, tilt = 0, eyes = 0, T0 = 0, on = false, torn = false; const was = n.brain, y0 = n.yaw, f = new V(Math.sin(y0), 0, Math.cos(y0)), sd = new V(Math.cos(y0), 0, -Math.sin(y0)); n.brain = dt => { n.move(dt, null, 0); n.groundPose(dt); const k = n.k; k.neckP += bow * 0.86; k.headP -= bow * 0.62; k.headR += tilt; k.gx += eyes * 0.7; k.gy -= eyes * 0.8; k.lid = Math.max(k.lid, bow * 0.25 * (1 - eyes)); k.ears = lerp(k.ears, 0.7, bow); k.smile = Math.max(k.smile, eyes * 0.8); };
    const from = P.pos.clone(), gy = n.pos.y, strip = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.62, 1, 6), worldMat({ color: RED, double: true, wrap: 0.8, rim: 0.4 })); strip.visible = false; strip.castShadow = true; P.rig.hands[0].add(strip); strip.position.set(0, -0.26, 0.05);
    const stand = n.pos.clone().addScaledVector(f, 4.15).addScaledVector(sd, 1.25), at = (a, b, y) => stand.clone().addScaledVector(f, a).addScaledVector(sd, b).setY(gy + y), face = () => { const q = pick(); return Math.atan2(q.x - P.pos.x, q.z - P.pos.z); }; stand.y = app.era.groundAt(stand.x, stand.z); let yaw = P.yaw;
    const knot = () => { if (on) return; on = true; n.m.ribbon(RED); strip.visible = false; const q = pick(); app.fx.burst('gold', q.x, q.y, q.z, 26, 3, { up: 0.6 }); app.fx.ring('star', q.x, q.y, q.z, 0.3, 16, 4, { col: [3, 1.2, 0.8] }); app.bus.emit('ribbonTied'); };
    // (Nimbus comes wherever you call it, so each picture looks for a side with no pillar in front: r metres away, that many degrees off Nimbus's nose, to the left)
    const D = Math.PI / 180, side = (degs, r0, y0, l0, r1, y1, l1, turn = 0) => { const v = freest(app, degs.flatMap(a => [1, 0.72].map(q => [[at(Math.cos(a * D) * r0 * q, Math.sin(a * D) * r0 * q, y0), l0], [at(Math.cos((a + turn) * D) * r1 * q, Math.sin((a + turn) * D) * r1 * q, y1), l1]]))); return { from: v[0], to: v[1] }; };
    const s1 = side([128, 112, 95, 142, 60, 33, 5], 3.2, 1.2, at(0, 0, 0.95), 2.6, 1.1, at(0, 0, 0.9), -9), s2 = side([74, 58, 90, 40, 104, 20, 0], 5.8, 1.7, at(-0.6, -0.4, 1.5), 4.6, 1.6, at(-0.8, -0.5, 1.3)), s5 = side([60, 42, 76, 24, 8, 90, -10], 7.4, 1.7, at(-1.2, -0.4, 2.2), 10.1, 2.9, at(-1.4, -0.4, 2.6));
    const nose = (() => { const h = n.m.headWorld(new V()), p = q => new V(h.x + f.x * 5.2 + sd.x * q, h.y + 0.4, h.z + f.z * 5.2 + sd.z * q), c = [2.6, 0.6, 4.2, -1.4, 5.6, -3].map(q => [[p(q), h], [p(q - 1), h]]), v = freest(app, c); return [2.6, 0.6, 4.2, -1.4, 5.6, -3][c.indexOf(v)]; })();
    new Cinema(app, { skipAfter: 1.4, mood: 'film', see: true, shots: [
      // a strip off the end of the scarf
      { dur: 3.0, fov: 44, ease: 'inOut', from: s1.from, to: s1.to },
      // the great head comes down
      { dur: 3.2, fov: 46, ease: 'inOut', from: s2.from, to: s2.to },
      // the knot, close by
      { dur: 2.2, fov: 34, cam: k => { const q = pick(); return [q.clone().addScaledVector(sd, 3.3 - k * 0.4).addScaledVector(f, 1.2).add(new V(0, 0.9, 0)), q.clone().add(new V(0, -0.12, 0))]; } },
      // Nimbus tries to see it
      { dur: 3.0, fov: 40, cam: k => { const h = n.m.headWorld(_a); return [new V(h.x + f.x * 5.2 + sd.x * (nose - k), h.y + 0.4, h.z + f.z * 5.2 + sd.z * (nose - k)), h.clone().add(new V(0, 0.25, 0))]; } },
      { dur: 3.8, fov: 48, ease: 'inOut', from: s5.from, to: s5.to }
    ], captions: [{ at: 6.3, until: 8.6, text: '"So I can find you."', cls: 'story' }],
    events: [{ at: 1.5, must: true, fn: () => { torn = true; strip.visible = true; app.bus.emit('clothRip'); const q = P.pos; for (let i = 0; i < 9; i++) app.fx.one('petal', q.x + rand(-0.2, 0.2), q.y + 0.8, q.z + rand(-0.2, 0.2), rand(-1, 1), rand(0, 1.4), rand(-1, 1), { col: [1.6, 0.25, 0.18], life: 1 }); } }, { at: 3.2, fn: () => n.voice('coo') }, { at: 7.3, must: true, fn: knot }, { at: 9.0, fn: () => n.voice('chirp', { pitch: 3 }) }, { at: 10.6, fn: () => { n.gesture('proud'); n.voice('joy'); P.cheerT = 1.4; } }, { at: 11.7, fn: () => { titleCard('A THREAD OF TIME', 'A STRIP OF RED', 'Tied in Year 0 · it has a long way to go', 3200, 'thread low'); app.bus.emit('threadTied'); } }],
    update: (dt, t) => {
      const wk = smooth(0, 0.9, t); P.pos.lerpVectors(from, stand, wk); P.pos.y = app.era.groundAt(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); { const c = s1.from[0], out = Math.atan2(c.x - P.pos.x, c.z - P.pos.z), d = wrapAngle(out - face()); yaw = t < 2.3 ? face() + clamp(d, -2.3, 2.3) * 0.8 : face(); } P.yaw = dampAngle(P.yaw, yaw, 7, dt); bow = damp(bow, t > 3.0 && t < 8.3 ? 1 : 0, 2.4, dt); tilt = damp(tilt, t > 8.7 && t < 10.5 ? Math.sin(t * 3.2) * 0.32 : 0, 6, dt); eyes = damp(eyes, t > 8.5 && t < 10.6 ? 1 : 0, 5, dt); n.look = t > 10.6 ? 'hero' : null;
      if (strip.visible) { strip.rotation.z = Math.sin(t * 5) * 0.16; strip.rotation.x = Math.sin(t * 3.3) * 0.14; }
      const u = clamp((t - 6.2) / 0.5, 0, 1) * (1 - clamp((t - 7.7) / 0.5, 0, 1)), tug = Math.sin(t * 15) * 0.05 * (t < 7.3 ? 1 : 0), pull = t < 1.5 ? smooth(0.6, 1.3, t) : 0; P.pose = t < 2.0 ? { h0: new V(-0.12 - pull * 0.1, 0.84 - pull * 0.05, 0.36 + pull * 0.1), h1: new V(0.13, 0.86, 0.33), lean: 0.12 } : u > 0 ? { h0: new V(-0.13, lerp(0.8, 1.32, u) + tug, lerp(0.35, 0.42, u)), h1: new V(0.13, lerp(0.8, 1.32, u) - tug, lerp(0.35, 0.42, u)), lean: -0.16 * u } : t < 6.2 ? { h0: new V(-0.2, 0.82, 0.38), h1: new V(0.22, 0.7, 0.25), lean: -0.05 } : null;
    },
    onEnd: () => { knot(); strip.removeFromParent(); strip.geometry.dispose(); P.pose = null; titleCard(null); n.brain = was; n.look = 'hero'; n.idleT = 0; F.redTied = 1; this.busy = false; if (app.quests.update) { app.quests.t = 0; app.quests.update(0); } if (app.save) app.save(); } }).start();
  }

  // ---------- Year 12,000: Dragon Square ----------
  squareFilm(s) {
    const app = this.app, P = app.player, F = this.F, w = (r, a, y) => new V(s.x + Math.cos(s.way + a) * r, s.gy + y, s.z + Math.sin(s.way + a) * r), h = s.elder.m.headWorld(new V()), aP = Math.atan2(P.pos.z - s.z, P.pos.x - s.x); this.busy = this.filming = true; const fl = s.flock, sp = fl.W[2].speed; this.aim(fl, 2, w(96, PI, 92), 12.4);
    new Cinema(app, { skipAfter: 1, mood: 'film', shots: [
      // along the rail, through the ribbons
      { dur: 3.9, fov: 46, cam: k => [w(18.6, 1.5 - k * 0.7, 1.35), w(12.5, 0.75 - k * 0.75, 1.9 + k * 0.5)] },
      // the horns
      { dur: 3.9, fov: 38, ease: 'inOut', from: [h.clone().add(new V(Math.cos(s.way) * 9 + 3, 2.2, Math.sin(s.way) * 9)), h.clone().add(new V(0, 1.4, 0))], to: [h.clone().add(new V(Math.cos(s.way) * 7.4, 3.6, Math.sin(s.way) * 7.4 + 3)), h.clone().add(new V(0, 2.0, 0))] },
      // and up, over the whole square
      { dur: 4.4, fov: 54, ease: 'inOut', from: [w(37, 0.25, 15), w(0, 0, 3)], to: [w(50, 0.4, 12), w(-30, 0, 52)] },
      { dur: 1.7, ease: 'inOut', from: [w(40, 0.5, 26), w(0, 0, 3)], to: [P.pos.clone().add(new V(Math.cos(aP) * 6.5, 3, Math.sin(aP) * 6.5)), new V(s.x, s.gy + 3, s.z)] }
    ], captions: [{ at: 0.6, until: 3.7, text: 'Every spring the city ties new ribbons to the stone dragon\'s horns.', cls: 'story' }, { at: 8.2, until: 10.4, text: 'Nobody remembers who began it.', cls: 'story' }, ...(F.redTied ? [{ at: 10.9, until: 13.2, text: '<b>You do.</b>', cls: 'story' }] : [])],
    events: [{ at: 0.1, fn: () => app.bus.emit('oakReveal', { age: 'city' }) }, { at: 4.3, fn: () => { titleCard('A THREAD OF TIME', 'DRAGON SQUARE', 'Twelve thousand years, and still wearing red', 3500, 'thread low'); app.bus.emit('threadTied'); } }, { at: 8.0, fn: () => app.bus.emit('dragonVoice', { id: 'song', at: fl.lead(2).pos, vol: 1 }) }],
    onEnd: () => { titleCard(null); fl.W[2].speed = sp; F.stoneSeen = 1; this.busy = this.filming = false; if (app.quests.update) { app.quests.t = 0; app.quests.update(0); } if (app.save) app.save(); } }).start();
  }
}
