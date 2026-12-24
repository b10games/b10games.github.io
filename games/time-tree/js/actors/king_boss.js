// The Dark King, in the Court of the Clock at the end of time. He is not cruel. He has kept this one evening for nine
// thousand years so that nothing in it would ever be over, and somebody has come to take it from him.
//   1  HE READS       with his book open he reads the world shut: rings of writing that close, pens out of the floor, pages
//   2  HE REMEMBERS   he shuts the book, and those who once came for him stand up out of the ink: the stag, the bird, the machine
//   3  HE HOLDS ON    he lets the book fall and holds the Heart; the clock begins to move, and six old friends stand in the way
// Then he is on his knees, and no weapon is any use at all. This file is what he is and how he moves; what he does is in
// king_moves.js, the ink guardians and the friends in king_echo.js, the films in game/king_films.js.
import { THREE, worldMat, clamp, lerp, damp, dampAngle, wrapAngle, smooth, TAU, rand, lamp } from '../core/engine.js';
import { DarkKing, HeartGem, REST } from './darkking.js';
import { KingBook, KingQuill, Sheets, PAGE } from './king_book.js';
import { nibGeo, writeIn } from './inkling.js';
import { Enemy } from './enemies.js';
import { ringMat, stripMat } from './boss_marks.js';
import { inkOf, Script, inkBurst, inkToGold, writeDown } from '../world/ink.js';
import { STATES, PICKS, POSE } from './king_moves.js';
import { Echoes, Friends } from './king_echo.js';
import { Keepers, Hands } from './king_keepers.js';
import { meetFilm, bookFilm, friendsFilm, heartFilm, kneesFilm, say, sayTick } from '../game/king_films.js';
import { titleCard } from '../game/cinema.js';
import { Ending } from '../game/ending.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V(), _b = new V(), _c = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), _e = new THREE.Euler();
export const HP = 11000, POISE = 560, SCALE = 1.1, HERO_R = 29.6, BOSS_R = 23, WAKE_R = 26, KNEES = 7.2;
export const WARN = '#ffb04a', INK = '#c06bff';
// (somebody who has come this far wears armour that stops half of it)
const ATTACK = { stay: 26, nib: 32, page: 23, whirl: 35, swipe: 33, stag: 44, bird: 46, ring: 25, beam: 34, hand: 28, pull: 44, word: 28, wall: 10 };
// while he is like this a blow counts for more
const OPEN = { tired: 1.12, stagger: 1.35, write: 1.2, open: 1.25 };
// where his life stops until the next thing has happened: [phase 1, phase 2 before the friends, phase 2, phase 3 first wall, phase 3 second wall]
const FLOOR = [0.66, 0.44, 0.3, 0.15, 0];
export const START = { 1: 1, 2: 0.66, 3: 0.3 };
const NN = 130;

export class King {
  constructor(app, era) {
    this.app = app; this.era = era; const C = this.C = era.court, sc = era.scene; this.c = new V(C.x, C.y, C.z); this.gy = C.y; this.id = 'king'; this.kind = 'boss'; this.name = 'THE DARK KING'; this.title = 'Keeper of the Last Evening'; this.called = 'the Dark King'; this.color = '#9a5cff';
    this.maxHp = this.hp = HP; this.r = 1.05; this.top = 5.4; this.K = { dmg: ATTACK.page, name: 'the Dark King', elite: true }; this.pos = new V(); this.vel = new V(); this.yaw = 0; this.alt = 0; this.aimAt = new V(); this.brow = new V();
    this.alive = true; this.awake = false; this.keptN = 0; this.phase = 1; this.poise = POISE; this.state = 'sit'; this.st = 0; this.t = rand(0, 50); this.cool = 2; this.side = 1; this.sideT = 3; this.since = 0; this.last = ''; this.fights = 0; this.hurtK = 0; this.near = 0; this.n = 0; this.did = false; this.echoN = 0; this.shut = 0;
    const m = this.m = new DarkKing(); m.root.scale.setScalar(SCALE); m.written(0.9); sc.add(m.root); this.w = Object.assign({}, REST, { on: 1 }); this.rate = 7;
    this.book = new KingBook(); sc.add(this.book.root); this.bookAt = 'lap'; this.quill = new KingQuill(sc); this.sheets = new Sheets(sc); this.heart = new HeartGem(); sc.add(this.heart.root); this.heartAt = 'lamp'; this.heartP = new V(); this.heartK = 0.34;
    this.proxy = { kind: 'boss', alive: true, state: '', pos: new V(), r: this.r, top: this.top, K: this.K, hit: (d, dir, o) => this.hit(d, dir, o), t: 0 };
    // marks on the floor
    const plane = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), sg = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, -0.5), add = (g, mt) => { const o = new THREE.Mesh(g, mt); o.visible = false; o.frustumCulled = false; o.renderOrder = 3; sc.add(o); return o; }; this.plane = plane;
    this.mark = add(plane, ringMat(WARN)); this.strips = Array.from({ length: 8 }, () => add(sg, stripMat(WARN)));
    // the pens that come up out of the floor
    this.nibs = new THREE.InstancedMesh(nibGeo(), worldMat({ vc: true, wrap: 0.4, rim: 2, emissive: '#7a4ad8', ei: 0.5 }), NN); this.nibs.count = 0; this.nibs.frustumCulled = false; this.nibs.castShadow = true; sc.add(this.nibs);
    this.spikes = []; this.rings = []; this.darts = []; this.lines = []; this.zapT = 0; this.wallK = 0; this.wallW = 0; this.wall = []; this.pool = null;
    this.echo = new Echoes(this); this.friends_ = new Friends(this); this.keepers = new Keepers(this); this.hands = new Hands(this);
    // (what happens when nobody is fighting any more: game/ending.js)
    this.end = new Ending(this); this.onShown = () => this.end.ribbonFilm();
    this.sync();
  }
  // ---------- how far it has come ----------
  get S() { const p = this.app.prog; const E = p.end || (p.end = {}); if (!E.kept) E.kept = {}; return E; }
  get ready() { const S = this.S; return !!(S.moss && S.kite && S.rain) && !S.done; }
  get arena() { return this.wallK > 0.3 && this.awake ? (this._ar || (this._ar = { x: this.C.x, z: this.C.z, r: HERO_R + 0.8 })) : null; }
  get friends() { return !!this.S.friends; }
  sync() {
    this.end.reset(); this.filmPose = null; this.clearAttack(); this.setWall(0, true); if (this.app.combat && this.app.combat.boss === this) this.app.combat.boss = null; this.awake = false; this.alive = true; this.fights = 0; this.hands.still(); this.keepers.clear(); this.friends_.stop();
    const F = this.app.prog.flags; if (this.S.done) this.leave(); else if (this.S.small) this.toSmall(); else if (F.kingDown) this.toKnees(); else this.toSeat(); this.ease(99, 1); this.place(0.016); this.quill.snap();
  }
  leave() { this.go('gone'); this.show(false); }
  show(on) { for (const o of [this.m.root, this.book.root, this.quill.root, this.heart.root]) o.visible = on; }
  toSeat() { this.show(true); this.go('sit'); this.phase = 1; this.hp = this.maxHp; this.poise = POISE; this.bookAt = 'lap'; this.heartAt = 'lamp'; this.book.want = 1; this.seat(); }
  toKnees() { this.show(true); this.go('knees'); this.hp = 0; this.phase = 3; this.pos.set(this.C.x, 0, this.C.z + KNEES); this.yaw = 0; this.alt = 0; this.bookAt = 'floor'; this.heartAt = 'hands'; this.quill.root.visible = false; }
  // there was only somebody small in there; one page of his book is left
  toSmall() { this.toKnees(); this.end.settle(); this.go('small'); }
  seat() { const s = this.C.seats[3]; this.pos.set(s.x, 0, s.z + 0.25); this.alt = s.y - 0.36 - this.gy; this.yaw = 0; this.vel.set(0, 0, 0); }
  go(s) { this.state = s; this.st = 0; this.did = false; this.n = 0; this.hideMarks(); }
  rest(T) { this.go('tired'); this.T = T; }

  // ---------- it begins (again) ----------
  wake() {
    const app = this.app, F = app.prog.flags; this.fights++; this.awake = true; this.since = 0; app.combat.boss = this; app.player.vel.set(0, 0, 0); app.bus.emit('bossWake', { id: 'king' }); const ph = this.S.king || 1; this.phase = ph; this.hp = Math.round(this.maxHp * START[ph]); this.poise = POISE;
    if (!F.kingMet) { meetFilm(this); return; }
    // (he knows who it is)
    this.go('rise'); this.setWall(1); app.bus.emit('kingRise', { p: this.pos }); titleCard('KEEPER OF THE LAST EVENING', 'THE DARK KING', '', 2400);
  }
  begin() { this.setWall(1); this.go('hover'); this.cool = 1.4; this.spun = 2; this.dress(); this.app.bus.emit('bossStart', { id: 'king' }); if (this.phase === 3) { this.hands.start(); this.keepers.rise(0); } }
  // how he carries his things in each part of the fight
  dress() { const ph = this.phase; this.bookAt = ph === 1 ? 'read' : ph === 2 ? 'side' : 'floor'; this.book.want = ph === 2 ? 0 : 1; this.heartAt = ph === 3 ? 'hands' : 'chest'; this.quill.root.visible = true; }
  // Sprig fell: he sits down again and goes on writing, but what has been won is won
  reset() { if (this.state === 'gone' || this.state === 'knees' || this.state === 'small' || this.state === 'sit') return; this.awake = false; this.clearAttack(); this.setWall(0); this.hands.stop(); this.keepers.clear(); this.echo.hide(); this.friends_.stop(); if (this.bind) { for (const q of this.bind) q.s.dispose(); this.bind = null; } this.wants = false; this.app.player.lock = 0; if (this.app.combat.boss === this) this.app.combat.boss = null; this.app.hud.boss(null); this.toSeat(); this.ease(99, 1); }
  clearAttack() { this.hideMarks(); for (const r of this.rings) this.dropRing(r); for (const l of this.lines) l.s.dispose(); for (const d of this.darts) d.s.mode = 'fall'; this.rings = []; this.lines = []; this.darts = []; this.spikes = []; this.nibs.count = 0; if (this.pool) { inkOf(this.app).drop(this.pool, 0.4); this.pool = null; } if (this.echo) this.echo.stop(); this.pullK = 0; if (this.scribe) { this.scribe.dispose(); this.scribe = null; } }
  hideMarks() { this.mark.visible = false; for (const s of this.strips) s.visible = false; }

  // ---------- the wall of writing round the court ----------
  setWall(k, now) { this.wallW = k; if (now) this.wallK = k; if (k && !this.wall.length) this.wall = [[0.9, 1.5, 0, 0.05], [2.5, 1.4, 4, -0.035], [4.0, 1.3, 1, 0.04], [5.4, 1.15, 6, -0.03], [6.7, 1.0, 2, 0.028]].map(([y, h, row, v], i) => ({ y, v, a: i * 1.3, s: new Script(this.era.scene, { row, h: Script.fit(HERO_R + 1.5, h, row), n: 150, glow: '#a066ff', order: 4 }) })); }
  updateWall(dt) {
    this.wallK = damp(this.wallK, this.wallW, 1.6, dt); if (!this.wall.length) return; if (this.wallK < 0.01 && !this.wallW) { for (const q of this.wall) q.s.dispose(); this.wall = []; return; }
    const P = this.app.player, dc = Math.hypot(P.pos.x - this.C.x, P.pos.z - this.C.z), close = smooth(HERO_R - 5, HERO_R, dc); for (const q of this.wall) { q.a += q.v * dt * (1 + this.phase * 0.35); q.s.ring(this.C.x, this.gy + q.y * lerp(0.2, 1, this.wallK), this.C.z, HERO_R + 1.5, { turn: q.a, wave: 0.18, inward: true, k: clamp(this.wallK * 1.3, 0, 1) }); q.s.set({ a: clamp(this.wallK * 1.2, 0, 1) * (0.62 + close * 0.38), hot: 0.1 + close * 0.6 }); }
  }
  // nobody walks through it
  keepIn(P) {
    if (this.wallK < 0.3) return; const dx = P.pos.x - this.C.x, dz = P.pos.z - this.C.z, d = Math.hypot(dx, dz); if (d <= HERO_R) return; const ux = dx / d, uz = dz / d; if (d > HERO_R + 14) { this.reset(); return; } P.pos.x = this.C.x + ux * HERO_R; P.pos.z = this.C.z + uz * HERO_R;
    if (d > HERO_R + 0.2 && this.zapT < this.t && !P.lock) { this.zapT = this.t + 1; P.hurt(ATTACK.wall, _c.set(P.pos.x + ux, P.pos.y, P.pos.z + uz), 9); inkBurst(this.app.fx, P.pos.x + ux, P.pos.y + 1, P.pos.z + uz, 10, 4); this.app.bus.emit('ink', { s: 'shake', p: P.pos }); }
  }

  // ---------- being hit ----------
  get floorHp() { const r = this.keepers.round; return Math.round(this.maxHp * (this.phase === 1 ? FLOOR[0] : this.phase === 2 ? (this.friends ? FLOOR[2] : FLOOR[1]) : r < 1 ? FLOOR[3] : FLOOR[4])); }
  get hittable() { return this.awake && !!STATES[this.state] && !STATES[this.state].safe && this.alt > -1.2; }
  hit(dmg, dir, o = {}, via = 'body') {
    if (!this.hittable) return false; const app = this.app;
    // six old friends stand in the way
    if (this.keepers.up && via !== 'friend') { if (this.t > (this.keptT || 0)) { this.keptT = this.t + 0.35; app.combat.num(_a.set(this.pos.x, this.gy + 5.8, this.pos.z), 'KEPT', 'slip'); app.bus.emit('kingKept', { p: this.pos }); this.keepers.flare(); if (++this.keptN % 9 === 0) app.hud.toast('Nothing reaches him while the <b>Keepers</b> stand round him. Strike <b>them</b>, and they wake.', '#ffe2a0'); } return false; }
    if (this.keepers.up) dmg *= 0.25; const d = Math.round(dmg * (OPEN[this.state] || 1)), fl = this.floorHp; this.hp = Math.max(fl, this.hp - d); this.hurtK = 1; this.proxy.lastDmg = d; this.proxy.lastHit = this.t; this.poise -= o.stagger ?? dmg;
    if (Math.random() < 0.7) { const p = this.chest(_a); inkBurst(app.fx, p.x, p.y, p.z, 5, 3.4, { dull: true }); if (this.phase < 3 && Math.random() < 0.4) this.sheets.add(p, _b.set(rand(-3, 3), rand(1, 4), rand(-3, 3)), { life: 1.2 }); }
    if (this.hp <= fl) { this.turn(); return true; }
    if (this.poise <= 0 && !(this.state in OPEN)) this.broken('BROKEN!');
    return true;
  }
  broken(text, T = 2.5) {
    const app = this.app; this.poise = POISE + this.phase * 40; this.go('stagger'); this.T = T; app.cam.shake(0.35); app.combat.num(_a.set(this.pos.x, this.gy + 6.2, this.pos.z), text, 'parry'); app.bus.emit('bossBreak'); app.bus.emit('kingHurt', { p: this.pos }); const p = this.chest(_a); inkBurst(app.fx, p.x, p.y, p.z, 26, 7); this.sheets.burst(p.x, p.y, p.z, 12, 7, { life: 1.6 }); if (this.scribe) { this.scribe.dispose(); this.scribe = null; }
  }
  // his life has come down to where something else begins
  turn() {
    if (this.turning) return; const S = this.S, app = this.app, clear = () => { this.clearAttack(); app.combat.clear(); app.combat.boss = this; this.turning = false; }; this.turning = true;
    if (this.phase === 1) { clear(); this.phase = 2; S.king = 2; bookFilm(this); }
    else if (this.phase === 2 && !S.friends) { clear(); this.go('over'); }
    else if (this.phase === 2) { clear(); this.phase = 3; S.king = 3; heartFilm(this); }
    else if (this.keepers.round < 1) { this.turning = false; this.keepers.round = 1; this.go('gather'); }
    else { clear(); this.hands.stop(); this.keepers.clear(); app.prog.flags.kingDown = 1; kneesFilm(this); }
    app.save();
  }
  dmg(kind) { return Math.round(ATTACK[kind] * (this.phase >= 3 ? 1.1 : 1)); }
  hurtHero(kind, from, knock = 8, shake = 0.25) { const P = this.app.player; if (P.mode === 'ko') return false; const ok = P.hurt(this.dmg(kind), from, knock); if (ok) this.app.cam.shake(shake); return ok === true; }
  targets() {
    const p = this.proxy; p.t = this.t; p.state = this.state === 'film' || this.state === 'knees' || this.state === 'small' ? 'dying' : ''; p.pos.set(this.pos.x, this.gy + Math.max(0, this.alt), this.pos.z); p.alive = this.hittable; p.r = this.r; p.top = this.top;
    const L = [p]; for (const d of this.darts) if (d.state === 'fly') L.push(d.proxy); return this.keepers.targets(L);
  }

  // ---------- where things are ----------
  // how high Sprig is over the floor
  get low() { return this.app.player.pos.y - this.gy; }
  dc(p) { return Math.hypot(p.x - this.C.x, p.z - this.C.z); }
  chest(out) { return this.m.body.localToWorld(out.set(0, 3.05, 0.35)); }
  // a place on the floor d metres from p, on this side of it if there is room
  spot(p, d, a0 = Math.atan2(this.pos.x - p.x, this.pos.z - p.z)) { for (let i = 0; i < 26; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (Math.hypot(x - this.C.x, z - this.C.z) < BOSS_R) return new V(x, 0, z); } return new V(this.C.x, 0, this.C.z); }
  face(yaw, k, dt) { this.yaw = dampAngle(this.yaw, yaw, k, dt); }
  // he does not walk: he drifts
  glide(vx, vz, dt, k = 3) { this.vel.x = damp(this.vel.x, vx, k, dt); this.vel.z = damp(this.vel.z, vz, k, dt); }
  mk(x, z, R, k, o = {}) { const M = this.mark, u = M.material.uniforms, sc = R * 1.28; M.visible = true; M.position.set(x, this.gy + 0.05, z); M.rotation.y = o.yaw || 0; M.scale.setScalar(sc); u.R.value = R / sc; u.W.value = (o.w || 0.35) / sc; u.fill.value = o.fill ?? 1; u.arc.value = o.arc || 7; u.t.value = this.t; u.a.value = clamp(k * 2, 0, 1) * (0.75 + Math.sin(this.t * 20) * 0.25); }
  st1(i, x, z, yaw, L, W, k) { const S = this.strips[i], u = S.material.uniforms; S.visible = true; S.position.set(x, this.gy + 0.05 + i * 0.004, z); S.rotation.y = yaw + PI; S.scale.set(W, 1, L); u.len.value = L; u.t.value = this.t; u.a.value = clamp(k * 2, 0, 1) * (0.7 + Math.sin(this.t * 18) * 0.25); }

  // ---------- each frame ----------
  update(dt, rdt) {
    const app = this.app, P = app.player; sayTick(app, rdt || dt); if (this.state === 'gone') return; if (this.slowT > 0) { this.slowT -= dt; dt *= 0.62; } this.t += dt; this.st += dt; this.since += dt; const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z; this.d = Math.hypot(dx, dz) || 1e-3; this.toP = Math.atan2(dx, dz); Object.assign(this.w, REST, { on: 1 }); this.rate = 7; this.spinK = 0;
    const S = STATES[this.state]; if (S) S(this, dt, this.st); if (this.state === 'gone') return;
    if (this.awake && app.state === 'play') this.keepIn(P);
    // (whoever is knocked out in here wakes at the foot of the steps)
    if (P.mode === 'ko' && this.awake && !app.koSpot) app.koSpot = { x: this.C.x, z: this.C.z + this.C.r + 7, a: Math.PI, text: this.phase >= 3 ? 'The evening brings you back. The clock waits, and <b>so do your friends</b>.' : 'The evening brings you back. <b>He is still writing.</b>' };
    if (this.pullK) { const k = this.pullK * dt; if (P.mode !== 'ko' && this.d > 1.5) { P.pos.x -= dx / this.d * k; P.pos.z -= dz / this.d * k; } }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; if (this.awake && this.state !== 'film') { const d = this.dc(this.pos); if (d > BOSS_R) { this.pos.x = this.C.x + (this.pos.x - this.C.x) / d * BOSS_R; this.pos.z = this.C.z + (this.pos.z - this.C.z) / d * BOSS_R; } if (S && !S.safe && this.alt > -1) this.bump(P); }
    this.updateWall(rdt || dt); this.updateRings(dt); this.updateSpikes(dt); this.updateDarts(dt); this.updateLines(dt); this.echo.update(dt, rdt); this.keepers.update(dt); this.hands.update(dt); this.friends_.update(rdt || dt); this.ease(this.rate, dt); this.place(dt); this.sheets.update(dt, this.gy);
    const bar = this.awake && this.state !== 'film'; if (bar || this.barOn) app.hud.boss(bar ? this : null); this.barOn = bar;
  }
  // (he and Sprig cannot stand in the same place)
  bump(P) { const m = this.r * 0.75 + 0.36; if (this.d < m && P.pos.y - this.gy < 4 && P.mode !== 'ko') { const k = (m - this.d) / this.d; P.pos.x += (P.pos.x - this.pos.x) * k; P.pos.z += (P.pos.z - this.pos.z) * k; } }
  ease(rate, dt) { this.m.rate = rate; Object.assign(this.m.f, this.w); if (dt >= 1) Object.assign(this.m.fc, this.w); }
  place(dt) {
    const m = this.m, R = m.root, P = this.app.player, c = Math.cos(this.yaw), s = Math.sin(this.yaw), v = this.vel; R.position.set(this.pos.x, this.gy + this.alt, this.pos.z); R.rotation.y = this.yaw; if (this.spinK) R.rotation.y += this.spin; else this.spin = 0;
    // (his cloak trails after him, and he leans a little into the way he goes)
    const fx = v.x * s + v.z * c, sx = v.x * c - v.z * s; m.drag.set(clamp(-sx * 0.16, -1.3, 1.3), 0, clamp(-fx * 0.16, -1.3, 1.3)); m.f.lean += clamp(fx * 0.022, -0.2, 0.2); m.f.roll += clamp(-sx * 0.02, -0.16, 0.16);
    this.hurtK = Math.max(0, this.hurtK - dt * 8); m.mats.cloak.emissiveIntensity = 0.9 + this.hurtK * 2.2 + (this.phase >= 3 && this.awake ? 0.35 : 0);
    if (this.app.prog.flags.orinRibbon && P.band && this.d < 26) { P.band.g.getWorldPosition(this._w || (this._w = new V())); m.pull = this._pl || (this._pl = { p: this._w, k: 0 }); m.pull.k = lerp(0.15, 0.95, smooth(18, 3, this.d)) * (this.state === 'sit' ? 0.35 : 1); } else m.pull = null;
    m.update(dt); R.updateMatrixWorld(true); m.ribbon.world(this.brow); this.aimAt.set(this.pos.x, this.gy + this.alt + 3.1, this.pos.z); this.carry(dt);
  }
  // the book, the quill and the Heart: each where he has them just now
  carry(dt) {
    const m = this.m, B = this.book, b = B.root, hand = m.arms[0].hand, up = this._up || (this._up = new V()), t = this.t; const lap = this.bookAt === 'lap';
    if (this.bookAt === 'floor') { const F = this.fallen || (this.fallen = { x: this.C.x + 3.9, z: this.C.z + 4.4, a: 0.5 }); _a.set(F.x, this.gy + 0.09, F.z); _q.setFromEuler(_e.set(0, F.a, 0)); }
    else if (this.bookAt !== 'free') { const L = lap ? [0, 2.42, 1.15, 0.55, 0] : this.bookAt === 'read' ? [0, 2.62 + Math.sin(t * 1.4) * 0.06, 1.25, 0.72, 0] : [1.05, 2.5 + Math.sin(t * 1.4) * 0.08, 0.15, 0.2, 1.3]; m.body.localToWorld(_a.set(L[0], L[1], L[2])); _q.setFromEuler(_e.set(L[3], 0, L[4])).premultiply(m.root.quaternion); }
    if (this.bookAt !== 'free') { const e = this.bookSnap || dt <= 0 || lap ? 1 : 1 - Math.exp(-14 * dt); b.position.lerp(_a, e); b.quaternion.slerp(_q, e); b.scale.setScalar(SCALE * 0.98); this.bookSnap = false; } B.update(dt); b.updateMatrixWorld(true);
    // the quill writes by itself while he reads; otherwise it stands ready beside his hand
    const q = this.quill, Q = this.quillAt; if (Q) q.to(Q.p, Q.d, Q.k || 16); else if (this.heartAt === 'hands' || (this.state === 'film' && this.bookAt === 'side')) { m.body.localToWorld(_a.set(-1.75, 3.1 + Math.sin(t * 1.3) * 0.12, -0.9)); up.set(-Math.cos(this.yaw) * 0.18 - Math.sin(this.yaw) * 0.12, 1, Math.sin(this.yaw) * 0.18 - Math.cos(this.yaw) * 0.12).normalize(); q.to(_a, up, 9); } else if (lap || this.bookAt === 'read' && this.penOn !== false) { const w = Math.sin(t * 0.9); b.localToWorld(_a.set(PAGE.w * (0.5 + w * 0.32), 0.24, -0.35 + Math.sin(t * 0.21) * 0.4 + Math.sin(t * 13) * 0.02)); up.set(0.25 + Math.sin(t * 13) * 0.05, 1, 0.35).applyQuaternion(b.quaternion); q.to(_a, up, 14); } else { hand.getWorldPosition(_a); _a.y -= 0.1; up.set(Math.sin(this.yaw) * 0.25, 1, Math.cos(this.yaw) * 0.25); q.to(_a.addScaledVector(up, 0.1), up, 12); } q.update(dt); this.quillAt = null;
    // the Heart: a lamp over his book, a glow in his chest, or held in both hands
    const H = this.heart, h = this.heartP, o = this.heartAt; let sc = 0.34; if (o === 'lamp') { h.set(this.pos.x - 1.9, this.gy + this.alt + 5.6 + Math.sin(t * 0.8) * 0.12, this.pos.z + 0.9); } else if (o === 'chest') { m.body.localToWorld(h.set(0, 3.06, 0.5)); sc = 0.115; } else if (o === 'hands') { m.body.localToWorld(h.set(0, 2.75, 0.92)); sc = 0.3; } else sc = this.heartK;
    if (o !== 'free') { const e = this.heartSnap ? 1 : 1 - Math.exp(-(o === 'lamp' ? 4 : 20) * Math.max(dt, 1e-3)); H.root.position.lerp(h, e); this.heartSnap = false; } this.heartS = damp(this.heartS ?? sc, sc, 5, dt); H.root.scale.setScalar(this.heartS); H.update(dt); if (H.root.visible) lamp(H.root.position, 3.4 + this.heartS * 15, '#d2ff7e', 1.5);
  }

  // ---------- his words ----------
  say(html, sec, k) { say(this.app, html, sec); if (k !== undefined) this.app.bus.emit('kingSays', { k }); }
  // a ring of writing round (x, z) that closes: jump over it or dash through it
  closeRing(x, z, o = {}) {
    const R = o.R || 8.4, row = o.row ?? [7, 1, 4][this.rings.length % 3], h = Script.fit(R, 1.05, row), M = new THREE.Mesh(this.plane, ringMat(INK)); M.frustumCulled = false; M.renderOrder = 3; M.position.set(x, this.gy + 0.05, z); this.era.scene.add(M);
    this.rings.push({ x, z, R, r: R, t: 0, W: o.W || 0.8, T: o.T || 1.05, did: false, a: rand(0, TAU), m: M, s: new Script(this.era.scene, { row, h, n: 72, glow: '#ff6be0', hot: 0.5 }) }); this.app.bus.emit('kingRing', { p: { x, y: this.gy, z } });
  }
  dropRing(q) { q.s.dispose(); q.m.removeFromParent(); q.m.material.dispose(); }
  updateRings(dt) {
    const P = this.app.player; for (const q of this.rings) {
      q.t += dt; const w = clamp(q.t / q.W, 0, 1), c = clamp((q.t - q.W) / q.T, 0, 1), was = q.r; q.r = q.R * (1 - Math.pow(c, 1.5)); q.a += dt * (0.5 + c * 3.5); q.s.ring(q.x, this.gy + 0.56, q.z, Math.max(0.25, q.r), { turn: q.a, k: w, wave: 0.03, inward: true }); q.s.set({ a: 1 - smooth(0.94, 1, c), hot: 0.35 + c * 0.6 });
      const u = q.m.material.uniforms, sc = Math.max(0.4, q.r) * 1.15; q.m.scale.setScalar(sc); u.R.value = q.r / sc; u.W.value = 0.22 / sc; u.a.value = w * (1 - smooth(0.94, 1, c)) * 0.9; u.t.value = this.t;
      const d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z); if (c > 0 && !q.did && was > d && q.r <= d) { q.did = true; if (this.low < 0.8 && this.hurtHero('stay', { x: q.x + (P.pos.x - q.x) * 2, y: this.gy, z: q.z + (P.pos.z - q.z) * 2 }, 2, 0.2)) writeDown(this.app, 2.3, 0.5); }
      if (c >= 1) { q.dead = true; inkBurst(this.app.fx, q.x, this.gy + 0.4, q.z, 16, 5); inkOf(this.app).add(q.x, q.z, 1.2, { life: 1.4 }); this.app.bus.emit('ink', { s: 'splash', p: { x: q.x, y: this.gy, z: q.z }, k: 0.8 }); }
    }
    if (this.rings.some(q => q.dead)) this.rings = this.rings.filter(q => { if (q.dead) this.dropRing(q); return !q.dead; });
  }
  // a row of pens, one after another, out from (x, z)
  nibLine(x, z, yaw, vol, o = {}) { const step = o.step || 1.4, L = o.L || 18.5, sx = Math.sin(yaw), sz = Math.cos(yaw); let i = 0; for (let r = o.r0 || 2.2; r < L; r += step) { const X = x + sx * r, Z = z + sz * r; if (Math.hypot(X - this.C.x, Z - this.C.z) > HERO_R + 0.6 || this.spikes.length >= NN) break; this.spikes.push({ x: X, z: Z, t: -i * (o.gap || 0.034), yaw: yaw + rand(-0.4, 0.4), tilt: rand(0.05, 0.22), k: rand(0.85, 1.15), vol, up: false }); i++; } }
  updateSpikes(dt) {
    const L = this.spikes, N = this.nibs, P = this.app.player, app = this.app; if (!L.length) { N.count = 0; N.visible = false; return; } let n = 0;
    for (const s of L) {
      s.t += dt; if (s.t < 0) continue; if (!s.up) { s.up = true; if (n % 2 === 0) inkBurst(app.fx, s.x, this.gy + 0.2, s.z, 4, 4.5, { up: 1.4 }); if (Math.random() < 0.3) app.bus.emit('kingNib', { p: { x: s.x, y: this.gy, z: s.z } }); }
      if (s.t < 0.16 && !s.vol.did && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 0.95 && this.low < 1.9) { if (this.hurtHero('nib', { x: s.x, y: this.gy, z: s.z }, 5, 0.25)) { s.vol.did = true; P.vel.y = Math.max(P.vel.y, 7); } }
      const up = 1 - Math.pow(1 - clamp(s.t / 0.08, 0, 1), 2), dn = smooth(0.5, 0.78, s.t); if (dn >= 1) { s.dead = true; continue; } _q.setFromEuler(_e.set(-s.tilt, s.yaw, 0, 'YXZ')); N.setMatrixAt(n++, _m.compose(_a.set(s.x, this.gy + lerp(-2.6, 0.25, up) - dn * 2.8, s.z), _q, _s.setScalar(s.k)));
    }
    N.count = n; N.visible = n > 0; N.instanceMatrix.needsUpdate = true; if (L.some(s => s.dead)) this.spikes = L.filter(s => !s.dead);
  }
  // pages: they come out of the book, circle him, and one after another they fly
  tear(n) {
    const o = this.bookAt === 'floor' ? this.chest(_c) : this.book.root.getWorldPosition(_c); for (let i = 0; i < n; i++) {
      const s = this.sheets.add(o, null, { mode: 'held', hot: 0.9, life: 99, size: 0.95 }); if (!s) break; const d = { s, i, n, t: 0, state: 'orbit', go: 0.95 + i * (this.phase >= 3 ? 0.24 : 0.32), from: o.clone(), v: new V() };
      d.proxy = { kind: 'boss', prop: true, alive: true, state: '', pos: new V(), r: 0.8, top: 1.6, K: { hp: 1, name: 'page' }, t: 0, hit: () => this.struck(d) }; this.darts.push(d);
    }
  }
  struck(d) {
    if (d.state !== 'fly') return false; const app = this.app; d.state = 'back'; d.t = 0; d.proxy.lastDmg = 0; d.s.hot = 1.6; app.fx.burst('spark', d.s.p.x, d.s.p.y, d.s.p.z, 14, 6, { col: [2.8, 1.9, 0.8] }); app.combat.hitstop = Math.max(app.combat.hitstop, 0.06); app.bus.emit('kingReturn', { p: d.s.p.clone() });
    if (!app.prog.flags.kingPageTip) { app.prog.flags.kingPageTip = 1; app.hud.toast('Struck back! <b>His own pages</b> can break his reading.', '#e6c8ff'); } return false;
  }
  updateDarts(dt) {
    const app = this.app, P = app.player, T = this.sheets, sp = this.phase >= 3 ? 17.5 : 15; for (const d of this.darts) {
      d.t += dt; const s = d.s; if (s.dead) { d.dead = true; continue; }
      if (d.state === 'orbit') {
        const k = smooth(0, 0.6, d.t), a = d.i / d.n * TAU + this.t * 3.1; _a.set(this.pos.x + Math.sin(a) * 2.3, this.gy + this.alt + 3.7 + Math.sin(a * 2 + this.t) * 0.3, this.pos.z + Math.cos(a) * 2.3); s.p.lerpVectors(d.from, _a, k); T.aim(s, _b.set(Math.cos(a), 0.1, -Math.sin(a)), 0.5, 1 - Math.exp(-12 * dt)); s.bend = Math.sin(this.t * 9 + d.i) * 0.5;
        if (d.t > d.go) { d.state = 'fly'; d.t = 0; d.v.set(P.pos.x + P.vel.x * 0.25 - s.p.x, P.pos.y + 0.7 - s.p.y, P.pos.z + P.vel.z * 0.25 - s.p.z).setLength(sp); app.bus.emit('kingPage', { p: s.p.clone() }); }
      } else if (d.state === 'fly') {
        _a.set(P.pos.x - s.p.x, P.pos.y + 0.7 - s.p.y, P.pos.z - s.p.z); const near = _a.length(); if (d.t < 1.5 && near > 2) d.v.lerp(_a.setLength(sp), 1 - Math.exp(-1.6 * dt)).setLength(sp); s.p.addScaledVector(d.v, dt); if (s.p.y < this.gy + 0.45) s.p.y = this.gy + 0.45; T.aim(s, d.v, this.t * 9 + d.i); s.bend = 0.5; d.proxy.pos.set(s.p.x, s.p.y - 0.8, s.p.z); d.proxy.t = this.t;
        if (Math.random() < dt * 40) app.fx.one('gloommote', s.p.x, s.p.y, s.p.z, 0, 0.2, 0, { life: 0.5, scale: 0.6 });
        if (near < 0.85 && P.mode !== 'ko') { this.hurtHero('page', s.p, 5, 0.18); this.free(d); inkBurst(app.fx, s.p.x, s.p.y, s.p.z, 8, 4); } else if (d.t > 2.4 || this.dc(s.p) > HERO_R + 1.5) this.free(d);
      } else if (d.state === 'back') {
        _a.copy(this.aimAt).sub(s.p); const L = _a.length(); d.v.lerp(_a.setLength(32), 1 - Math.exp(-14 * dt)).setLength(32); s.p.addScaledVector(d.v, dt); T.aim(s, d.v, this.t * 16); app.fx.one('gold', s.p.x, s.p.y, s.p.z, 0, 0, 0, { life: 0.4 });
        if (L < 1.4 || d.t > 1.6) { d.dead = true; s.mode = 'fall'; s.hot = 0; s.life = s.t + 0.2; if (L < 2) { app.fx.burst('spark', s.p.x, s.p.y, s.p.z, 20, 7, { col: [2.8, 1.9, 0.8] }); if (this.hit(85 * (P.dmgK || 1), null, { stagger: 130 }, 'page')) app.combat.num(_a.copy(s.p), String(this.proxy.lastDmg), 'crit'); } }
      }
    }
    if (this.darts.some(d => d.dead)) this.darts = this.darts.filter(d => !d.dead);
  }
  free(d) { d.dead = true; d.s.mode = 'fall'; d.s.hot = 0; d.s.v.copy(d.v).multiplyScalar(0.35); d.s.life = d.s.t + rand(0.5, 1.4); }
  // a line written in the air by a sweep of the quill
  scrawl(yaw, side, r, y) { const s = new Script(this.era.scene, { row: [0, 1, 4][Math.floor(rand(0, 3))], h: 0.95, n: 26, glow: '#ff6be0', hot: 0.9 }); this.lines.push({ s, t: 0, yaw, side, r, y, x: this.pos.x, z: this.pos.z }); }
  updateLines(dt) { for (const l of this.lines) { l.t += dt; const k = clamp(l.t / 0.17, 0, 1), R = l.r + smooth(0.15, 0.6, l.t) * 1.6; l.s.lay((u, p, w) => { const a = l.yaw + l.side * (1.25 - u * 2.5); p.set(l.x + Math.sin(a) * R, l.y - Math.sin(u * PI) * 0.35 + (u - 0.5) * 0.5 * l.side, l.z + Math.cos(a) * R); w.set(Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35).normalize(); }, k); l.s.set({ a: 1 - smooth(0.3, 0.75, l.t), hot: 1 - l.t }); if (l.t > 0.75) { l.dead = true; l.s.dispose(); } } if (this.lines.some(l => l.dead)) this.lines = this.lines.filter(l => !l.dead); }
  // ink creatures come to help him
  summon(kind, n) { const app = this.app, P = app.player; for (let i = 0; i < n; i++) { const a = this.toP + PI + (i - (n - 1) / 2) * 1.3, x = clamp(P.pos.x + Math.sin(a) * 6, this.C.x - 22, this.C.x + 22), z = clamp(P.pos.z + Math.cos(a) * 6, this.C.z - 22, this.C.z + 22); writeIn(app, x, z, () => { if (!this.awake) return; const e = new Enemy(app, kind, x, z, null); e.K = Object.assign({}, e.K, { sight: 90 }); e.aggro = true; e.state = 'chase'; e.cool = 1.2; app.combat.enemies.push(e); }); } }

  // ---------- what next? ----------
  choose() {
    const L = PICKS[this.phase].map(([id, w]) => [id, w(this, this.d) * (id === this.last ? 0.2 : 1)]).filter(q => q[1] > 0); let x = Math.random() * L.reduce((a, q) => a + q[1], 0), pick = L[0][0]; for (const [id, w] of L) { x -= w; if (x <= 0) { pick = id; break; } }
    this.start(pick);
  }
  start(id) { this.last = id; this.since++; this.shut = (this.shut || 0) + 1; this.spun = id === 'whirl' ? 0 : (this.spun || 0) + 1; this.go(id); }
  // from the friends: a blow that nothing of his can stop
  friendHit(d, o = {}) { const ok = this.hit(d * (this.app.player.dmgK || 1), null, { stagger: 60, ...o }, 'friend'); if (ok) this.app.combat.num(this.aimAt, String(this.proxy.lastDmg), 'big'); return ok; }
  // (shaders for the ones who come later are made ready while he gets up)
  warm() {
    if (this.warmed) return; this.warmed = true; const r = this.app.renderer, cam = this.app.camera, sc = this.era.scene, post = this.app.post, rt = r.getRenderTarget(); if (!r.compileAsync) return; if (post && post.scene) r.setRenderTarget(post.scene); this.keepers.build(); const no = () => {};
    for (const g of this.echo.list) { g.wear('echo'); r.compileAsync(g.root, cam, sc).catch(no); g.wear('friend'); r.compileAsync(g.root, cam, sc).catch(no); } for (const q of this.keepers.all) r.compileAsync(q.rig.root, cam, sc).catch(no); r.compileAsync(this.nibs, cam, sc).catch(no); r.setRenderTarget(rt);
  }
  // ---------- on his knees ----------
  get talker() { return this.state === 'small' ? this.end.target : this.state === 'knees' && this.d < 5 ? (this.who || (this.who = { id: 'king', name: 'him the ribbon', verb: 'Show', pos: new V(), use: () => { this.shown = true; } })) : null; }
}
