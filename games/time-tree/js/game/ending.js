// The end of the story. No weapon can do this part. Sprig shows him the ribbon, and there is only somebody very small and
// very old under all that cloak (ribbonFilm). There is one more page in his book, and somebody has to turn it (the player
// does), and what is on it is not an end (pageFilm). Then he can say the word he never could, six times (goodbyeFilm), and
// the two of them sit on the shore by the Last Door and watch the sun go down for the first time (sunsetFilm). What
// happens after that is homecoming.js.
import { THREE, clamp, lerp, damp, smooth, TAU, rand, tubeGeo, glowMat, merge, lamp } from '../core/engine.js';
import { Cinema } from './cinema.js';
import * as T from '../world/end_terrain.js';
import { OldOrin, OLD } from '../actors/orin_old.js';
import { Fall, SEAT } from '../actors/king_fall.js';
import { LastPage } from '../actors/last_page.js';
import { PAGE } from '../actors/king_book.js';
import { PaperBird } from './keeping.js';
import { sixAt, glowMatOf, KeeperStars } from '../world/keeper_stars.js';
import { inkBurst, inkToGold, inkOf } from '../world/ink.js';
import { homecoming } from './homecoming.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), _a = new V(), _b = new V(), _c = new V(), two = (x, y, z) => [v3(-x, y, z), v3(x, y, z)];
const KNEES = 7.2, SMALL = 0.115;   // (SMALL: how big the Heart is in the arms of a bean)
// where they sit to watch it go: at the edge of the water by the Last Door, a little to the right of the Tree
export const SHORE = { x: 7.1, z: 283.9, gap: 0.95, yaw: 2.967 };
// the last light in the crown of the Tree
export const SEED0 = v3(-43.6, 133.6, -145.4);

// ---------- who says what ----------
// words([[at, until, who, text, which of his lines], …]): the words at the bottom, and a voice for them. Sprig talks in the
// little sounds of every bean; Orin has a thin, warm, old voice of his own (finale_audio.js)
const WHO = { me: 'Sprig: ', old: 'Orin: ', wyn: 'Wyn: ', '': '' };
export const mark = (t) => t.replace(/\*(.+?)\*/g, '<b>$1</b>');
export function words(app, talk, list) {
  const captions = [], events = [];
  for (const [at, until, who, text] of list) {
    captions.push({ at, until, cls: 'story', text: WHO[who] + '"' + mark(text) + '"' }); const n = text.replace(/[*.]/g, '').length;
    events.push({ at, fn: () => { talk.who = who; talk.t = Math.min(until - at - 0.2, 0.35 + n / 15); app.bus.emit('filmSays', { who, text, dur: until - at }); } });
  }
  return { captions, events };
}
// (called every frame of a film)
export function speak(app, talk, dt, O) { const on = talk.t > 0; if (on) talk.t -= dt; if (O) O.talk = damp(O.talk, on && talk.who === 'old' ? 1 : 0, 9, dt); }

// ---------- the seed ----------
// a small golden thing with a light round it that can be seen from very far away
export class LastSeed {
  constructor(scene) {
    const g = this.root = new THREE.Group(), prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * PI; prof.push(new THREE.Vector2(Math.sin(a) * 0.26 * (1 - t * 0.35) * (0.75 + 0.25 * Math.sin(a)), -Math.cos(a) * 0.32 + 0.02)); }
    const core = new THREE.LatheGeometry(prof, 18), stem = tubeGeo([[0, 0.26, 0, 0.025], [0.02, 0.36, 0, 0.02], [0.08, 0.44, 0, 0.01]], 5); g.add(new THREE.Mesh(merge([core.toNonIndexed(), stem.index ? stem.toNonIndexed() : stem].map(q => { for (const k in q.attributes) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; })), glowMat('#ffd77a', { k: 2.6 })));
    this.halo = new THREE.Sprite(glowMatOf()); g.add(this.halo); this.near = 2.4; this.t = 0; this.scale = 1; g.visible = false; scene.add(g);
  }
  // (its light never gets smaller than a star, however far off it is)
  update(dt, cam) { this.t += dt; const g = this.root, d = cam ? cam.position.distanceTo(g.position) : 10, s = this.near * (1 + Math.sin(this.t * 3.1) * 0.08); const q = Math.max(this.scale, d * 0.006); this.halo.scale.setScalar(Math.max(s, d * (this.far || 0.034)) / q); g.scale.setScalar(q); g.rotation.y += dt * 1.1; g.rotation.z = Math.sin(this.t * 1.3) * 0.25; }
  at(p) { this.root.position.copy(p); this.root.visible = true; return this; }
  show(on) { this.root.visible = on; }
  dispose() { this.root.removeFromParent(); }
}

// a smooth way through points that are reached at set times: [[t, x, y, z], …]
export function flight(K) {
  const C = new THREE.CatmullRomCurve3(K.map(k => v3(k[1], k[2], k[3])), false, 'centripetal'), n = K.length - 1;
  return (t, out = new V()) => { let i = 0; while (i < n - 1 && t > K[i + 1][0]) i++; const u = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1); return C.getPoint((i + u) / n, out); };
}

export class Ending {
  constructor(K) { this.K = K; this.app = K.app; this.E = K.era; this.talk = { who: '', t: 0, n: 0 }; this.warm = 0; }
  // the three of them, made when he is on his knees (and not before: most of the evening nobody needs them)
  make() {
    if (this.O) return this; const K = this.K, sc = this.E.scene; this.O = new OldOrin().addTo(sc); this.O.show(false); this.F = new Fall(K.m); this.P = new LastPage(K.book); this.P.show(0, 0); this.seed = new LastSeed(sc);
    this.F.onBit = (b, p) => { if (!b.leaf) { this.app.fx.burst('dust', p.x, K.gy + 0.1, p.z, 3, 1, { scale: 0.5 }); this.app.bus.emit('twig', { p, i: b.i }); } };
    // where he sits when it has fallen, and where somebody stands who reads his book
    this.sitAt = v3(K.C.x, K.gy, K.C.z + KNEES + SEAT * K.m.root.scale.x); return this;
  }
  // ---------- how it stands (at once, after a reload) ----------
  reset() { if (!this.O) return; this.F.reset(); this.O.show(false); this.P.show(0, 0); this.seed.show(false); this.turned = false; }
  settle() {
    const K = this.K, O = this.make().O; K.w && Object.assign(K.w, KNEEL); K.ease(99, 1); K.place(0.016); if (!this.F.on) this.F.begin(); this.F.still(); K.heartAt = 'free'; K.heartK = K.heartS = SMALL; O.show(true); O.do('hold', { lid: 0.34, brow: -0.4, smile: 0, fresh: 0, up: 1 }).at(this.sitAt.x, this.sitAt.y, this.sitAt.z, 0).snap(); K.heart.root.position.copy(O.heart); this.P.show(0, 0); this.turned = false;
  }
  // the reader's place at the foot of his book, and points measured from the book (x along its lines, z towards the reader)
  bk(x, y, z) { return this.K.book.root.localToWorld(v3(x, y, z)); }
  get bookYaw() { return (this.K.fallen ? this.K.fallen.a : 0.5) + PI; }
  // ---------- while Sprig walks about ----------
  idle(dt) {
    const K = this.K, app = this.app, P = app.player, O = this.O; if (!O) return; const b = this.bk(0, 0, 0.9), db = Math.hypot(P.pos.x - b.x, P.pos.z - b.z), d = Math.hypot(P.pos.x - O.pos.x, P.pos.z - O.pos.z); this.db = db; this.dO = d; const talking = app.state === 'talk';
    // (he looks at whoever comes, but not at the book)
    O.shut = !talking && db < 2.7; O.watch(!O.shut && d < 12 ? _a.set(P.pos.x, P.pos.y + 0.8, P.pos.z) : null); O.w.lid = talking ? 0.2 : 0.34; O.talk = damp(O.talk, talking && app.dialogue && app.dialogue.typing && app.dialogue.who === this.who ? 1 : 0, 9, dt); O.update(dt); K.heart.root.position.copy(O.heart); K.heartK = SMALL;
  }
  // what can be done here: turn the page, or talk to him
  get target() {
    const K = this.K; if (!this.O || this.app.state !== 'play') return null;
    if (this.db < 2.3) { const w = this.wp || (this.wp = { id: 'lastpage', name: 'the last page', verb: 'Turn', pos: new V(), use: () => this.pageFilm() }); w.pos.copy(this.bk(0.4, 0.3, 0)); return w; }
    if (this.dO < 3) { const w = this.who || (this.who = { id: 'endorin', name: 'Orin', pos: new V(), cam: () => [v3(this.O.pos.x + 1.0, this.O.pos.y + 1.05, this.O.pos.z + 2.5), v3(this.O.pos.x - 0.15, this.O.pos.y + 0.7, this.O.pos.z)] }); w.pos.copy(this.O.pos); return w; }
    return null;
  }

  // ---------- films ----------
  // (bare: nobody needs a sword for this any more)
  begin(bare = false) { const K = this.K, app = this.app, P = app.player; this.make(); this.arm(!bare); P.vel.set(0, 0, 0); P.lock = 0; P.pose = null; P.forceMode = null; P.gaze = null; K.go('film'); K.rate = 5; app.hud.prompt && app.hud.prompt(null); this.talk.t = 0; return P; }
  // the words, the pictures; frame(dt, t) places everybody
  play(o, frame) {
    const app = this.app, K = this.K, W = words(app, this.talk, o.words || []); K.filmPose = (Q, dt = 1 / 60) => { if (film.done) return; frame(dt, film.t, film); speak(app, this.talk, dt, this.O); };
    const film = this.film = new Cinema(app, Object.assign({}, o, { captions: W.captions.concat(o.captions || []), events: W.events.concat(o.events || []), onEnd: (skipped) => { K.filmPose = null; const P = app.player; P.pose = null; P.forceMode = null; P.gaze = null; P.lock = 0; this.arm(true); this.talk.t = 0; if (this.O) this.O.talk = 0; this.film = null; o.onEnd(skipped); } }));
    film.start(); return film;
  }
  arm(on) { const R = this.app.player.rig; for (const s of [R.backSlot, R.handSlot, R.handSlotL]) if (s) s.visible = on; }
  // Sprig walks from one place to another by himself in a film (k: how far)
  walk(a, b, k, dt, yaw) { const P = this.app.player, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k), sp = Math.hypot(x - P.pos.x, z - P.pos.z) / Math.max(dt, 1e-3), go = Math.atan2(b.x - a.x, b.z - a.z); P.yaw = yaw ?? go; P.vel.set(Math.sin(go) * Math.min(sp, 6), 0, Math.cos(go) * Math.min(sp, 6)); this.put(x, P.pos.y, z); }
  put(x, y, z) { const P = this.app.player; P.pos.set(x, y, z); P.rig.root.position.copy(P.pos); }

  // ---------- 1. the ribbon ----------
  ribbonFilm() {
    const K = this.K, app = this.app, C = K.C, bus = app.bus, fx = app.fx, P = this.begin(), O = this.O, F = this.F, gy = K.gy, kz = C.z + KNEES, FALL = 12.2, at = (a, b, y) => v3(C.x + b, gy + y, kz + a), n = new V(), h0 = new V(); K.toKnees(); K.go('film'); P.place(C.x + 0.7, kz + 4.4, PI); K.setWall(0); F.reset(); O.show(false); O.do('hold', { lid: 1, brow: -0.6, smile: 0, fresh: 0, up: 0 }).at(C.x, gy, kz, 0).snap(); O.ribbon.g.visible = true;
    K.m.root.updateMatrixWorld(true); let goldT = 0; const me = { h0: v3(-0.4, 0.42, 0.1), h1: v3(0.3, 0.5, 0.3), lean: 0, twist: 0 }, cloakC = K.m.mats.cloak.emissive, c0 = new THREE.Color('#7a45e0'), c1 = new THREE.Color('#3f8cff');
    const film = this.play({
      mood: 'solo', skipAfter: 1.4,
      shots: [
        { dur: 4.0, from: [at(1.5, 1.35, 1.55), at(4.4, 0.6, 0.92)], to: [at(2.2, 1.0, 1.25), at(4.4, 0.42, 0.95)], fov: 40 },
        { dur: 4.4, from: [at(5.6, -2.1, 1.25), at(0.7, 0.15, 2.75)], to: [at(4.7, -1.6, 1.5), at(0.8, 0.12, 3.15)], fov: 46 },
        { dur: FALL - 8.4, from: [at(3.0, -7.2, 1.7), at(2.1, 0, 1.85)], to: [at(2.8, -5.9, 1.6), at(2.0, 0, 1.9)], fov: 40 },
        { dur: 4.9, from: [at(7.4, -2.5, 3.5), at(0.9, 0, 2.7)], to: [at(4.7, -1.1, 1.5), at(1.2, 0, 0.72)], fov: 42, ease: k => smooth(0.05, 0.95, k) },
        { dur: 5.4, from: [at(3.35, -0.62, 1.0), at(1.2, 0, 0.74)], to: [at(3.0, -0.4, 0.94), at(1.2, 0.02, 0.74)], fov: 34 },
        { dur: 5.0, from: [at(2.35, -0.5, 1.02), at(4.4, 0.66, 0.78)], to: [at(2.55, -0.32, 0.98), at(4.4, 0.68, 0.78)], fov: 34 },
        { dur: 6.9, from: [at(2.9, 0.62, 0.86), at(1.22, 0.02, 0.76)], to: [at(2.62, 0.5, 0.84), at(1.22, 0.02, 0.76)], fov: 31 },
        { dur: 6.4, from: [at(4.6, 2.7, 1.3), at(1.3, 0.1, 0.6)], to: [at(3.5, 3.3, 1.6), at(0.2, 0.9, 0.5)], fov: 40 },
        { dur: 5.2, blendIn: 2.2, from: [this.bk(-1.5, 1.7, 3.2), this.bk(0.2, 0.2, 0.2)], to: [this.bk(-0.6, 1.75, 2.6), this.bk(0.4, 0.15, 0.1)], fov: 40 }
      ],
      words: [
        [1.3, 3.9, 'me', 'You told me to show you.'], [5.3, 8.2, '', '...I know that knot.', 0],
        [FALL + 6.0, FALL + 7.9, 'old', '...*Sprig?*', 1], [FALL + 8.1, FALL + 10.4, 'old', 'You came from *when*.', 2],
        [FALL + 10.7, FALL + 15.2, 'me', 'And you promised me something. *When it hurts, don\'t hold on all alone.*'],
        [FALL + 15.6, FALL + 22.0, 'old', 'I held on for such a long time. And then there was nobody left to hold on *with*.', 3],
        [FALL + 22.4, FALL + 28.4, 'old', 'The Heart showed me how it ends, you know. The sun goes down. The leaves let go. The light goes out.', 4],
        [FALL + 28.7, FALL + 33.6, 'old', 'I could not look. So I stopped it there. *I never turned the last page.*', 5]
      ],
      events: [
        { at: 0.5, fn: () => bus.emit('lastDoor', { s: 'pull', p: P.pos.clone() }) }, { at: 4.6, fn: () => bus.emit('kingOpen', { p: K.pos }) }, { at: 8.7, fn: () => bus.emit('knotKnows', { p: K.pos }) }, { at: FALL - 0.35, fn: () => bus.emit('kingUnwrites', { p: K.pos }) },
        { at: FALL, must: true, fn: () => { K.m.root.updateMatrixWorld(true); F.begin(); h0.copy(K.heart.root.position); K.heartAt = 'free'; K.heartK = 0.3; O.show(true); const p = K.chest(_a); inkToGold(fx, p.x, p.y, p.z, 40, 2.4); K.sheets.burst(p.x, p.y + 0.4, p.z, 22, 5, { life: 3.4, up: 1.4 }); film.shake = 0.3; } },
        { at: FALL + 0.5, fn: () => bus.emit('cloakFalls', { p: K.pos }) }, { at: FALL + 19.4, fn: () => O.tear(1) }, { at: FALL + 26.4, fn: () => O.tear(0) }
      ],
      onEnd: () => { K.S.small = 1; K.m.mats.cloak.emissive.copy(c0); this.settle(); K.go('small'); this.behind(); app.quests.refresh && app.quests.refresh(); app.save(); }
    }, (dt, t) => {
      // Sprig: the left hand up, and the ribbon goes to him by itself
      const u = smooth(0.4, 1.3, t), dn = smooth(FALL + 1.5, FALL + 3, t); me.h1.set(lerp(0.4, 0.22, u), lerp(0.42, 0.93, u) - dn * 0.38, lerp(0.08, 0.5, u) - dn * 0.16); P.pose = me; P.gaze = _b.set(0, t < FALL + 3 ? 0.9 : 0.1, 0);
      // him: his head comes up, a hand made of twigs goes to his brow
      Object.assign(K.w, KNEEL); if (t < FALL) { const e = smooth(4.3, 5.4, t), g = smooth(5.0, 6.6, t); K.w.headP = lerp(0.6, 0.2, e); K.w.lean = lerp(0.42, 0.3, e); K.w.rx = lerp(1.0, 2.32, g); K.w.rz = lerp(-0.42, -0.36, g); K.w.rh = lerp(0.9, 0.5, g); K.w.lid = lerp(0.4, 0.1, e); }
      // his handwriting turns the colour of the ribbon
      const bl = smooth(8.6, 11.4, t); if (!F.on) { cloakC.copy(c0).lerp(c1, bl); } else F.ink(1 + smooth(1.4, 4.6, F.t));
      if (t > 8.6 && t < FALL && Math.random() < dt * 26) { const p = K.chest(_a); inkToGold(fx, p.x + rand(-1, 1), p.y + rand(-1.6, 0.6), p.z + rand(-0.2, 0.7), 1, 0.7); }
      if (F.on) {
        // whoever was in there comes down with the neck of the cloak, and the Heart sinks into his arms
        K.m.root.localToWorld(n.copy(F.neck)); O.at(n.x, gy + Math.max(0, n.y - gy - 0.28 * (1 - F.drop)), n.z, 0); O.w.up = F.t > 0.9 ? 1 : 0; const e = smooth(1.2, 2.8, F.t); K.heart.root.position.lerpVectors(h0, O.heart, e); K.heartK = lerp(0.3, SMALL, e); if (F.t < 4 && (goldT -= dt) <= 0) { goldT = 0.05; fx.one('gold', n.x + rand(-1.6, 1.6), gy + rand(0.2, 2.6) * (1 - F.drop * 0.6), n.z + rand(-1.4, 1.2), 0, rand(0.5, 1.6), 0, { life: rand(1.2, 2.4) }); }
        // he opens his eyes: first at the light, then at Sprig
        const s = t - FALL; O.w.lid = s < 4.4 ? 1 : s < 5.4 ? 0.72 : s < 15.6 ? 0.12 : s < 21 ? 0.3 : 0.5; O.w.brow = s < 5.4 ? -0.5 : s < 10.6 ? 0.8 : s < 15.6 ? 0.2 : -0.9; O.watch(s < 5 ? null : s < 24 ? _a.set(P.pos.x, P.pos.y + 0.85, P.pos.z) : s < 28.7 ? null : _a.copy(K.book.root.position)); if (s > 24 && s < 28.7) O.look(0, -0.8);
      }
      O.update(dt);
    });
    return film;
  }
  behind() { const P = this.app.player, K = this.K, app = this.app; P.yaw = Math.atan2(K.pos.x - P.pos.x, K.pos.z - P.pos.z); app.cam.yaw = P.yaw + PI; app.cam.pitch = 0.2; app.cam.snap(P.pos, app.cam.yaw); }

  // ---------- 2. the last page ----------
  pageFilm() {
    const K = this.K, app = this.app, C = K.C, bus = app.bus, fx = app.fx, P = this.begin(true), O = this.O, L = this.P, gy = K.gy, kz = C.z + KNEES, at = (a, b, y) => v3(C.x + b, gy + y, kz + a), bk = (x, y, z) => this.bk(x, y, z), yaw = this.bookYaw, W = PAGE.w, H = PAGE.h; K.bookAt = 'floor'; K.book.want = 1; L.show(0, 0); L.set(0, 0); this.turned = false; O.do('hold', { lid: 0.34, brow: -0.7, smile: 0 }).at(this.sitAt.x, this.sitAt.y, this.sitAt.z, 0); O.watch(null); O.shut = true;
    const GO = 0.9, TURN = 2.5, me = { h0: v3(0, 0, 0), h1: v3(0, 0, 0), lean: 0, twist: 0 }, sit = { h0: v3(-0.3, 0.44, 0.34), h1: v3(0.26, 0.5, 0.36), lean: 0.24, twist: 0 }; let where = PAGE.w * 0.8; const tree = v3(T.TREE.x, 0, T.TREE.z); this.seed.at(SEED0); this.seed.scale = 4; let stars = 0;
    const film = this.play({
      mood: 'solo', skipAfter: 1.2,
      shots: [
        { dur: 4.7, from: [bk(1.9, 1.55, -2.7), bk(-0.35, 0.6, 0.9)], to: [bk(1.0, 1.4, -2.9), bk(-0.9, 0.6, 0.9)], fov: 46 },
        { dur: 3.9, from: [at(3.0, 0.75, 0.95), at(1.2, 0.02, 0.74)], to: [at(2.8, 0.62, 0.92), at(1.2, 0.02, 0.74)], fov: 34 },
        { dur: 9.4, from: [bk(0.1, 3.05, 1.95), bk(0.04, 0, 0.08)], to: [bk(0.52, 2.9, 1.62), bk(0.52, 0, 0)], fov: 36, ease: k => smooth(0.3, 0.95, k) },
        { dur: 3.6, from: [at(4.3, 1.5, 1.05), at(0.8, 0.72, 0.66)], to: [at(4.0, 1.25, 0.98), at(0.85, 0.7, 0.68)], fov: 36 },
        { dur: 9.2, from: [bk(0.75, 1.15, -2.7), bk(-0.1, 0.72, 1.3)], to: [bk(0.35, 1.0, -2.2), bk(-0.1, 0.74, 1.3)], fov: 38 },
        { dur: 4.4, from: [bk(0.5, 0.85, 4.4), bk(0, 1.0, 0)], to: [bk(0.4, 0.7, 4.1), SEED0.clone().add(v3(12, -9, 0))], fov: 42, ease: k => smooth(0.1, 0.72, k) },
        { dur: 11.6, from: [bk(0.62, 1.2, -1.35), bk(-0.06, 0.6, 1.42)], to: [bk(0.5, 1.08, -0.95), bk(0.0, 0.62, 1.42)], fov: 36 }
      ],
      words: [
        [3.0, 4.9, 'me', 'There\'s one more page.'], [5.3, 8.5, 'old', 'There can\'t be. That *is* the end.', 6],
        [18.5, 21.4, 'me', 'Orin. *Open your eyes.*'],
        [23.2, 30.6, 'old', 'A seed. ...The first Tree grew from a seed that fell out of the sky, on the first morning. *Nobody ever knew where it came from.*', 7],
        [31.6, 34.8, 'me', 'It came from *here*.'], [35.6, 38.6, 'old', 'And I would not let it fall.', 8],
        [39.0, 46.4, 'old', 'It was never the dark that ate the years, Sprig. *It was the beginning, coming undone.*', 9]
      ],
      events: [
        { at: GO, must: true, fn: () => { bus.emit('lastTurn', { p: K.book.root.position }); L.show(0, 1); } }, { at: GO + TURN, must: true, fn: () => { L.turn(null); L.show(1, 1); this.turned = true; } }, { at: GO + TURN, fn: () => { const p = bk(-0.7, 0.16, 0.8); fx.burst('dust', p.x, p.y, p.z, 7, 1, { scale: 0.4 }); } },
        { at: 9.6, fn: () => bus.emit('goldLine', { p: K.book.root.position }) }, { at: 15.6, fn: () => bus.emit('goldWord', { p: K.book.root.position }) }, { at: 31.4, fn: () => bus.emit('seedGlint', {}) }, { at: 42.6, fn: () => O.tear(0) }
      ],
      onEnd: () => { L.turn(null); L.show(1, 1); this.goodbyeFilm(); }
    }, (dt, t) => {
      // the page is as big as Sprig, and has to be carried over like a sail
      if (t < 4.7) {
        const k = clamp((t - GO) / TURN, 0, 1), c = k > 0 && k < 1 ? L.turn(k, 0.8) : null, x = c ? c.x : k < 1 ? W * 0.8 : -W * 0.8, q = bk(x + 0.08, 0, H / 2 + 0.44), was = where, on = smooth(0.1, 0.6, t) * (1 - smooth(GO + TURN, GO + TURN + 0.3, t)); where = x; P.yaw = yaw; const sp = (x - was) / Math.max(dt, 1e-3); P.vel.set(Math.cos(yaw - PI) * sp, 0, -Math.sin(yaw - PI) * sp); this.put(q.x, gy, q.z); P.rig.root.rotation.y = yaw; P.rig.root.updateMatrixWorld(true);
        P.rig.root.worldToLocal(me.h1.copy(bk(x - 0.1, c ? c.y : 0.14, H / 2 - 0.1))); P.rig.root.worldToLocal(me.h0.copy(bk(x + 0.14, c ? c.y - 0.03 : 0.12, H / 2 - 0.04))); me.h1.x = clamp(me.h1.x, -0.1, 0.6); me.h0.x = clamp(me.h0.x, -0.6, 0.1); me.h0.lerp(REST[0], 1 - on); me.h1.lerp(REST[1], 1 - on); me.lean = 0.32 * on * (1 - smooth(0.1, 0.8, c ? c.y : 0)); me.snap = !!c; P.pose = me; P.gaze = null;
      } else if (t < 17.7) { const q = bk(-2.9, 0, 1.7); P.vel.set(0, 0, 0); this.put(q.x, gy, q.z); P.pose = null; P.yaw = yaw; }
      else if (t < 21.6) { this.put(C.x + 1.62, gy, kz + 0.02); P.vel.set(0, 0, 0); P.yaw = Math.atan2(O.pos.x - P.pos.x, O.pos.z - P.pos.z); P.pose = null; P.gaze = _b.set(0, -0.1, 0); if (t > 20.4) { O.shut = false; O.w.lid = lerp(0.95, 0.3, smooth(20.4, 21.2, t)); O.w.brow = -0.2; } else if (t > 17.7) O.c.lid = O.w.lid = 0.95; }
      else { const q = bk(-0.72, 0, 1.4); P.vel.set(0, 0, 0); this.put(q.x, gy, q.z); P.yaw = yaw + (t < 31.4 ? 0.12 : 0); P.pose = t < 31.2 ? sit : null; P.gaze = _b.set(t > 26 && t < 31 ? 0.5 : 0, t > 31.4 ? 1 : -0.5, 0); }
      // the Heart lights the page, and somebody goes on drawing
      const li = smooth(8.9, 10.2, t), dr = smooth(0, 1, clamp((t - 9.6) / 7.2, 0, 1)); L.set(dr, li * (0.85 + 0.15 * Math.sin(t * 2.6))); if (t > 8.4 && t < 17 && (stars -= dt) <= 0) { stars = 0.045; const h = O.heart, q = bk(rand(0.1, 1.1), 0.24, rand(-0.7, 0.7)), T1 = rand(0.9, 1.5); fx.one('gold', h.x, h.y + 0.1, h.z, (q.x - h.x) / T1, (q.y - h.y) / T1 + 0.4, (q.z - h.z) / T1, { life: T1, grav: 0.8, scale: 0.8 }); }
      // Orin: eyes shut in his heap, then beside Sprig at the foot of the page
      if (t > 21.6 && this.come !== film) { this.come = film; O.shut = false; const q = bk(0.36, 0, 1.42); O.do('carry', { lid: 0.06, brow: 0.9, smile: 0 }).at(q.x, gy, q.z, yaw).snap(); }
      if (t > 21.6) { const p = bk(0.55, 0.2, 0); O.watch(t < 29 ? p : t < 31.4 ? _a.set(P.pos.x, P.pos.y + 0.8, P.pos.z) : t < 35 ? null : t < 39 ? p : _a.set(P.pos.x, P.pos.y + 0.8, P.pos.z)); if (t > 31.4 && t < 35) O.look(0, 1); O.w.lid = t < 35 ? 0.04 : 0.3; O.w.brow = t < 35 ? 0.9 : -0.8; O.nod = damp(O.nod, t > 31.4 && t < 35 ? -0.3 : 0.05, 4, dt); }
      O.update(dt); K.heart.root.position.copy(O.heart); K.heartK = SMALL; this.seed.update(dt, app.camera);
    });
    return film;
  }

  // ---------- 3. the word he never could say ----------
  goodbyeFilm() {
    const K = this.K, app = this.app, C = K.C, bus = app.bus, fx = app.fx, P = this.begin(true), O = this.O, gy = K.gy, S = K.S, H = K.heart, x0 = C.x - 0.3, z0 = C.z + 3.6, w = (x, y, z) => v3(x0 + x, gy + y, z0 + z), bird = !!S.bird; K.keepers.build(); const six = K.keepers.all, G0 = 13.4, STEP = 3.35, gone = i => G0 + i * STEP, stars = [], me = { h0: v3(-0.36, 0.42, 0.12), h1: v3(0.36, 0.42, 0.12), lean: 0, twist: 0 };
    this.P.set(1, 0.6); this.seed.show(true); P.place(x0 + 1.15, z0 + 0.3, PI); O.shut = false; O.do('carry', { lid: 0.3, brow: -0.5, smile: 0 }).at(x0, gy, z0, PI).snap(); O.nod = 0;
    const sp = [-68, -42, -16, 16, 42, 68].map(a => { const r = a * PI / 180; return { x: x0 + Math.sin(r) * 4.7, z: z0 - Math.cos(r) * 4.7 - 0.4, yaw: Math.atan2(-Math.sin(r), Math.cos(r)) }; }); six.forEach((q, i) => { q.up = false; q.mat.uniforms.uK.value = 0; q.mat.uniforms.uGold.value = 1; q.mat.uniforms.uHot.value = 0; K.keepers.vis(q, false); q.pose = { h0: v3(-0.42, 0.42, 0.14), h1: v3(0.42, 0.42, 0.14), f0: v3(-0.17, 0.065, 0), f1: v3(0.17, 0.065, 0), lean: 0 }; });
    const SAY = [['Goodbye, *Maelis*.', 10], ['Goodbye, *Tobb*. ...I kept your cup.', 11], ['Goodbye, *Ferrow*. They grew. All of them.', 12], ['Goodbye, *Sanna*. I lost count.', 13], ['Goodbye, *Ilk*. ...Big brother.', 14], ['Goodbye, *Wyn*.', 15]];
    // a shot over his shoulder at one of them, and one of his face from the front
    const over = (i, side = 1, h = 0) => { const q = sp[i], dx = q.x - x0, dz = q.z - z0, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return { from: [v3(x0 - ux * 1.5 - uz * 0.95 * side, gy + 1.35 + h, z0 - uz * 1.5 + ux * 0.95 * side), v3(q.x, gy + 1.0, q.z)], to: [v3(x0 - ux * 1.1 - uz * 0.85 * side, gy + 1.32 + h, z0 - uz * 1.1 + ux * 0.85 * side), v3(q.x, gy + 1.25, q.z)], fov: 36 }; };
    const face = (s) => ({ from: [w(s * 0.95, 0.92, -1.75), w(0, 0.74, 0)], to: [w(s * 0.78, 0.9, -1.55), w(0, 0.76, 0)], fov: 35 });
    const facing = (q, on) => { for (const e of q.rig.eyes) e.g.visible = on; q.rig.mouth.visible = on; }, letter = bird ? new PaperBird(this.E.scene, 0, -50, 0, 0) : null, hour = K.C.hands, t0 = TAU / 60, eye = w(4.2, 0.7, 7.0); let moved = false;
    const film = this.play({
      mood: 'goodbye', skipAfter: 1.2,
      shots: [
        { dur: 5.6, from: [w(0.75, 0.98, -2.1), w(0.05, 0.7, 0)], to: [w(0.6, 1.05, -2.0), w(0.05, 0.92, 0)], fov: 36 },
        { dur: 3.2, from: [v3(C.x + 2.4, gy + 20.5, C.z - 34), v3(C.x + 0.5, gy, C.z - 23.4)], to: [v3(C.x + 1.4, gy + 18.8, C.z - 33.4), v3(C.x + 0.2, gy, C.z - 23.6)], fov: 52 },
        { dur: G0 - 8.8, from: [w(2.6, 1.7, 4.4), w(-0.1, 1.25, -2.4)], to: [w(2.0, 1.55, 3.6), w(-0.1, 1.35, -2.4)], fov: 48 },
        { dur: STEP, ...over(0, 1) }, { dur: STEP, ...face(-1) }, { dur: STEP, ...over(2, -1) }, { dur: STEP, ...over(3, 1, 0.42) }, { dur: STEP, ...face(1) }, { dur: STEP + 0.6, ...over(5, -1) },
        { dur: 6.2, from: [w(3.8, 0.9, 6.2), w(0.0, 2.6, -2)], to: [w(4.2, 0.7, 7.0), w(-5.5, 11.6, -9)], fov: 56 }
      ],
      words: [
        [0.7, 5.3, 'old', 'Then I know what I have to do. ...*I never could say it.*', 16], ...(bird ? [[G0 - 3.0, G0 - 0.3, 'wyn', 'We got your *letter*, Orin.', 17]] : [[G0 - 3.0, G0 - 0.5, 'old', '...*You came.*', 18]]),
        ...SAY.map(([t, v], i) => [gone(i) + 0.15, gone(i) + (i === 5 ? 1.9 : STEP - 0.15), 'old', t, v]), [gone(5) + 2.1, gone(5) + STEP + 0.6, 'wyn', '*Good night, Orin.*', 19], [gone(6) + 1.6, gone(6) + 6.4, 'old', '...There. I said it. *And they are still here.*', 20]
      ],
      events: [
        { at: 3.5, fn: () => { O.do('offer', { brow: -0.2, lid: 0.22 }); bus.emit('heartFree', { p: O.pos }); } }, { at: 6.3, must: true, fn: () => { moved = true; bus.emit('kingHand', { s: 'stop', p: K.c }); fx.ring('gold', C.x, gy + 0.3, C.z, 1, 70, 16, { vy: 0.6 }); film.shake = 0.25; } }, ...Array.from({ length: 12 }, (_, i) => ({ at: 6.5 + i * 1.9, fn: () => { bus.emit('twelve', { i }); if (this.E.sea) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; this.E.sea.ring(C.x + Math.sin(a) * 43, C.z + Math.cos(a) * 43, 1.2); } } })),
        { at: 9.0, fn: () => bus.emit('kingKeepers', { s: 'rise', p: w(0, 0, -4) }) }, ...six.map((q, i) => ({ at: gone(i) + 1.55, fn: () => { bus.emit('starUp', { i, p: v3(sp[i].x, gy + 1, sp[i].z) }); const s = sp[i]; fx.burst('gold', s.x, gy + 1, s.z, 40, 2.2, { up: 1 }); stars.push({ i, t: 0, x: s.x, z: s.z, y: gy + 1 }); } })), { at: gone(4) + 1.2, fn: () => O.tear(0) }, { at: gone(1) + 1.6, fn: () => O.tear(1) },
        { at: gone(6) + 0.2, fn: () => { this.hold = 1; } }
      ],
      onEnd: () => { if (letter) letter.dispose(); for (const q of six) { K.keepers.vis(q, false); facing(q, true); q.mat.uniforms.uGold.value = q.mat.uniforms.uHot.value = 0; if (q.star) { q.star.dispose(); q.star = null; } } this.hold = 0; hour[0].rotation.y = 0; this.sunsetFilm(); }
    }, (dt, t) => {
      // the Heart goes up out of his hands. It does not go far
      const up = smooth(3.7, 6.2, t); H.root.position.copy(O.heart); H.root.position.y += up * (2.5 + Math.sin(t * 1.3) * 0.06); H.root.position.z -= up * 1.5; K.heartK = lerp(SMALL, 0.26, up);
      // one minute, at last
      if (moved) hour[0].rotation.y = damp(hour[0].rotation.y, 0, 9, dt); else hour[0].rotation.y = t0;
      six.forEach((q, i) => {
        const s = sp[i], a = t - 9.0 - i * 0.24, u = q.mat.uniforms, g = t - gone(i) - 1.55; if (a < 0 || g > 1.6) { if (q.shown) K.keepers.vis(q, false); return; } if (!q.shown) { K.keepers.vis(q, true); facing(q, false); fx.burst('gold', s.x, gy + 0.3, s.z, 22, 2, { up: 1.2 }); }
        const hi = smooth(-1.4, -0.7, g), on = smooth(0, 1.3, a), dim = 1 - smooth(-0.1, 1.5, g); u.uK.value = on * dim; u.uGold.value = 0.8 + 0.2 * smooth(-0.3, 0.6, g); u.uHot.value = smooth(-0.2, 0.7, g) * 1.3; if (g > 0.05) q.rig.blink = 1; else q.rig.blink = 0; facing(q, a > 0.85 && g < 0.4); q.pos.set(s.x, gy + 0.02 + Math.max(0, g) * 0.8, s.z); q.yaw = s.yaw; q.rig.root.position.copy(q.pos); q.rig.root.rotation.y = q.yaw; q.pose.h1.set(lerp(0.42, 0.5, hi), lerp(0.42, 1.06, hi) + (hi > 0.6 ? Math.sin(t * 8 + i) * 0.09 : 0), 0.14); if (i === 5) q.pose.h0.set(lerp(-0.42, -0.5, hi), lerp(0.42, 1.06, hi) + (hi > 0.6 ? Math.sin(t * 8.5) * 0.09 : 0), 0.14); if (i === 5 && letter && hi < 0.05) { q.pose.h0.set(-0.13, 0.5, 0.46); q.pose.h1.set(0.13, 0.5, 0.46); } q.rig.update(dt, { speed: 0, ground: true, vy: 0, mode: 'ground', pose: q.pose }); if (i === 5 && letter) { letter.g.visible = on > 0.4 && g < 0.6; if (hi < 0.05) { q.rig.pivot.localToWorld(letter.g.position.set(0, 0.62, 0.52)); letter.g.rotation.y = q.yaw; letter.pose(0.5 + Math.sin(t * 2) * 0.05); } else { letter.g.position.y += dt * 1.6; letter.g.position.x -= dt * 0.7; letter.pose(0.25 + Math.sin(t * 15) * 0.5); } } if (Math.random() < dt * 9) fx.one('gold', s.x + rand(-0.4, 0.4), gy + rand(0.1, 1.6), s.z + rand(-0.4, 0.4), 0, rand(0.3, 0.9), 0, { life: 1.4, scale: 0.7 });
      });
      // six small stars go up past the Tree
      for (const s of stars) { s.t += dt; const q = six[s.i]; if (!q.star) { q.star = new LastSeed(this.E.scene); q.star.near = 2.2; q.star.scale = 0.5; q.star.far = 0.062; } const k = clamp(s.t / 6.5, 0, 1), e = k * k * (3 - 2 * k), S6 = sixAt(s.i, _c).multiplyScalar(74).add(eye), sw = Math.sin(k * PI); q.star.at(_a.set(lerp(s.x, S6.x, e) + Math.sin(s.t * 1.4 + s.i) * 0.8 * sw, lerp(s.y, S6.y, e), lerp(s.z, S6.z, e))); q.star.update(dt, app.camera); if (s.t < 6 && Math.random() < dt * 26) fx.one('gold', _a.x, _a.y - 0.2, _a.z, 0, -0.4, 0, { life: 1.6, scale: 0.6 + s.t * 0.25, range: 500 }); }
      // who he is talking to
      const i = clamp(Math.floor((t - G0) / STEP), 0, 5), tg = t > gone(6) ? null : t > 9 ? _a.set(sp[t < G0 ? 2 : i].x, gy + 1.1, sp[t < G0 ? 2 : i].z) : null; O.watch(tg); O.yaw = PI + (tg && t > G0 ? clamp(Math.atan2(tg.x - x0, -(tg.z - z0)), -1.2, 1.2) * -0.55 : 0); if (t < 9) O.look(0, up * 0.9); if (t > gone(6)) { O.look(0, 1); O.nod = damp(O.nod, -0.25, 3, dt); O.w.smile = 0.7; O.w.brow = 0.35; O.w.lid = 0.16; } else if (t > G0) { O.w.brow = i === 5 ? -0.3 : -0.75; O.w.smile = [0.2, 0.7, 0.4, 0.5, 0.2, 0.6][i]; O.w.lid = 0.24; }
      P.vel.set(0, 0, 0); P.yaw = O.yaw; P.gaze = _b.set(0, t > gone(6) ? 1 : 0.2, 0); if (this.hold) { const k = smooth(gone(6) + 0.2, gone(6) + 1.2, t); me.h0.set(lerp(-0.36, -0.52, k), lerp(0.42, 0.46, k), 0.12); O.P = HAND; P.pose = me; } else P.pose = null; O.update(dt); this.seed.update(dt, app.camera);
    });
    return film;
  }

  // ---------- 4. the first sunset ----------
  sunsetFilm() {
    const K = this.K, app = this.app, E = this.E, bus = app.bus, fx = app.fx, P = this.begin(true), O = this.O, H = K.heart, D = T.DOOR, sky = app.sky, A = { x: SHORE.x, z: SHORE.z }, B = { x: SHORE.x + SHORE.gap, z: SHORE.z }, gA = T.height(A.x, A.z), gB = T.height(B.x, B.z), yaw = SHORE.yaw, st = E.portal.stand, chair = { x: -7.7, z: 289.7 }, seed = this.seed, W1 = 6.6, T0 = 12.8, SUN = 28, N = T0 + 32.4, SD = N + 7.6, GV = SD + 15.2, BY = GV + 13.6, END = BY + 9.6;
    const BYE = { x: -1.9, z: st.z - 6.4 }, gW = T.height(-1.9, st.z - 6.4), mid = v3((A.x + B.x) / 2, gA, A.z), fly = flight([[SD + 0.6, SEED0.x, SEED0.y, SEED0.z], [SD + 3.4, SEED0.x + 8, SEED0.y - 24, SEED0.z + 26], [SD + 6.2, -14, 76, 46], [SD + 8.8, 2.4, 15, 214], [SD + 10.6, 5.4, 4.9, 276], [SD + 12, 4.4, 4.7, 290], [SD + 13.6, D.x + 0.3, 4.6, D.z - 2], [SD + 14.1, D.x, 4.6, D.z + 1.5]]), sitM = { h0: v3(-0.26, 0.34, 0.4), h1: v3(0.3, 0.32, 0.36), f0: v3(-0.19, 0.06, 0.46), f1: v3(0.19, 0.06, 0.46), lean: -0.06, twist: 0 }, carry = { h0: v3(-0.17, 0.5, 0.5), h1: v3(0.17, 0.5, 0.5), lean: -0.04, twist: 0 }; let part = -1, dropT = 0, inDoor = false; const hands = new V(), six = new KeeperStars(E.scene);
    K.show(false); H.root.visible = true; seed.show(true); O.shut = false; O.nod = 0; K.keepers.clear(true);
    const film = this.play({
      mood: 'goodbye', skipAfter: 1.2,
      shots: [
        // over the water, back to the Door
        { dur: W1, from: [v3(-2.8, 0.85, 219), v3(0.4, 4.6, 190)], to: [v3(-1.9, 0.95, 217.6), v3(1.0, 3.6, 190)], fov: 46 },
        // his chair stands with its back to it
        { dur: 3.6, from: [v3(-4.4, 1.75, 287.0), v3(-8.2, 1.55, 290.9)], to: [v3(-4.8, 1.7, 287.4), v3(-8.2, 1.6, 290.9)], fov: 40 },
        { dur: T0 - W1 - 3.6, from: [v3(11.2, 1.3, 280.6), v3(6.6, 1.35, 285.4)], to: [v3(10.9, 1.25, 280.9), v3(6.8, 1.3, 285.2)], fov: 40 },
        // and there it goes
        { dur: 8.6, from: [v3(mid.x - 0.1, gA + 1.32, mid.z + 4.4), v3(mid.x + 4.0, gA + 3.5, mid.z - 16)], to: [v3(mid.x + 0.1, gA + 1.12, mid.z + 3.5), v3(mid.x + 4.2, gA + 3.6, mid.z - 16)], fov: 50 },
        { dur: 7.4, from: [v3(mid.x + 0.9, 0.9, mid.z - 3.0), v3(mid.x, gA + 0.72, mid.z)], to: [v3(mid.x + 0.45, 0.86, mid.z - 2.6), v3(mid.x - 0.06, gA + 0.74, mid.z)], fov: 38 },
        { dur: 6.2, from: [v3(15.2, 3.1, 299.5), v3(9.5, 14, 120)], to: [v3(13.6, 2.7, 297), v3(10.5, 15, 120)], fov: 46 },
        { dur: N - T0 - 22.2, from: [v3(mid.x - 0.7, gA + 1.12, mid.z + 3.9), v3(mid.x + 3.5, gA + 2.3, mid.z - 16)], to: [v3(mid.x - 0.5, gA + 1.05, mid.z + 3.3), v3(mid.x + 3.7, gA + 2.1, mid.z - 16)], fov: 42 },
        // night, for the first time in nine thousand years
        { dur: SD - N, from: [v3(mid.x + 0.3, gA + 1.0, mid.z + 3.4), v3(mid.x + 2.2, gA + 2.8, mid.z - 16)], to: [v3(mid.x + 0.5, gA + 0.55, mid.z + 3.7), v3(mid.x - 4.4, gA + 7.4, mid.z - 16)], fov: 54 },
        { dur: 4.6, cam: (k) => { const q = fly(SD + Math.max(0.6, k * 4.6), v3(0, 0, 0)); return [v3(mid.x + 0.4, gA + 1.5, mid.z + 3.8), q.lerp(SEED0, 1 - smooth(0.2, 1, k))]; }, fov: 24 },
        { dur: 4.0, cam: (k, lt) => { const q = fly(SD + 4.6 + lt, v3(0, 0, 0)); return [v3(lerp(24, 19, k), 2.6, lerp(232, 246, k)), v3(q.x, q.y * 0.62, q.z)]; }, fov: 46 },
        { dur: GV - SD - 8.6, cam: (k, lt) => { const q = fly(SD + 8.6 + lt, v3(0, 0, 0)); const e = smooth(0, 0.35, k); return [v3(mid.x + 2.7 + k * 0.5, 0.85 + k * 0.6, mid.z - 4.2 + k * 0.7), v3(lerp(mid.x, q.x, e), lerp(gA + 1.1, q.y - 0.5, e), lerp(mid.z, q.z, e))]; }, fov: 50 },
        // take it home
        { dur: 5.0, from: [v3(mid.x - 0.1, gA + 1.12, mid.z - 2.9), v3(mid.x - 0.02, gA + 0.6, mid.z)], to: [v3(mid.x - 0.05, gA + 1.08, mid.z - 2.4), v3(mid.x - 0.02, gA + 0.6, mid.z)], fov: 38 },
        { dur: 2.9, from: [v3(A.x - 0.45, gA + 1.0, mid.z - 1.5), v3(B.x, gA + 0.74, mid.z)], to: [v3(A.x - 0.35, gA + 0.98, mid.z - 1.4), v3(B.x, gA + 0.75, mid.z)], fov: 36 },
        { dur: BY - GV - 7.9, from: [v3(mid.x + 0.12, gA + 1.0, mid.z - 2.35), v3(mid.x - 0.16, gA + 0.66, mid.z)], to: [v3(mid.x - 0.08, gA + 0.96, mid.z - 1.95), v3(mid.x - 0.3, gA + 0.7, mid.z)], fov: 38 },
        // at the Door
        { dur: 4.6, from: [v3(BYE.x + 1.9, gW + 0.75, BYE.z + 3.9), v3(BYE.x + 0.55, gW + 1.2, BYE.z)], to: [v3(BYE.x + 2.2, gW + 0.8, BYE.z + 4.7), v3(BYE.x + 0.7, gW + 1.35, BYE.z)], fov: 44 },
        { dur: END - BY - 4.6, from: [v3(st.x - 1.5, 2.1, st.z - 6.2), v3(st.x, 2.7, D.z)], to: [v3(st.x - 0.8, 2.0, st.z - 5.0), v3(st.x, 2.75, D.z)], fov: 46 }
      ],
      words: [
        [1.6, 5.4, 'old', 'I think I would like to *sit down* for this.', 21], [W1 + 0.4, W1 + 3.6, 'old', 'I put it with its back to the sun. I did that *myself*.', 22], [W1 + 3.9, T0 - 0.1, 'me', 'Then sit *here*.'],
        [T0 + 3.0, T0 + 5.4, 'old', 'It\'s *moving*.', 23], [T0 + 5.8, T0 + 7.6, 'me', 'Yes.'], [T0 + 11.6, T0 + 14.4, 'old', '...*Oh.*', 24], [T0 + 16.6, T0 + 21.8, 'old', 'I stopped it one breath before *the best part*.', 25],
        [N + 1.6, N + 4.0, 'old', 'And then?', 26], [N + 4.7, N + 7.2, 'me', '*Wait.*'], [SD + 11.6, SD + 14.6, 'old', '*There it goes.*', 27],
        [GV + 0.4, GV + 4.8, 'old', 'Take it home, Sprig. *It was only ever borrowed.*', 28], [GV + 5.2, GV + 7.7, 'me', 'Aren\'t you coming?'], [GV + 8.2, BY - 0.2, 'old', 'I would like to see what happens next. *I never have.*', 29],
        [BY + 0.7, BY + 4.4, 'old', 'Sprig! ...*Goodbye.*', 30], [BY + 5.2, BY + 7.6, 'me', '*Goodbye, Orin.*']
      ],
      events: [
        { at: 0.3, must: true, fn: () => { E.tree.release(); bus.emit('windHome', {}); bus.emit('leavesGo', {}); } }, { at: T0 - 0.02, fn: () => { film.mood = 'sunset'; app.audio && app.audio.cue && app.audio.cue('sunset'); } }, { at: T0 + 12.4, fn: () => O.tear(1) }, { at: T0 + 14, fn: () => O.tear(0) }, { at: T0 + SUN, fn: () => bus.emit('sunGone', {}) }, { at: N + 0.4, fn: () => { film.mood = 'starlight'; } },
        { at: SD + 0.5, fn: () => bus.emit('seedFalls', {}) }, { at: SD + 10.4, fn: () => bus.emit('seedPast', {}) }, { at: SD + 13.7, fn: () => { bus.emit('lastDoor', { s: 'open' }); fx.burst('gold', D.x, 4.6, D.z - 1, 70, 7, { range: 300 }); } }, { at: GV + 2.2, fn: () => { this.given = true; bus.emit('heartGiven', {}); } }, { at: BY + 8.4, fn: () => { inDoor = true; if (app.post && app.post.fx) { app.post.fx.flashCol && app.post.fx.flashCol.set('#ffe9b8'); app.post.fx.flash = 1; } } }
      ],
      onEnd: () => { six.dispose(); this.given = false; K.S.done = 1; delete K.S.small; O.show(false); seed.show(false); sky.hold = null; E.wind = 0; K.sync(); E.sync(); app.quests.refresh && app.quests.refresh(); app.save(); homecoming(app); }
    }, (dt, t) => {
      // ----- the hour: held until they sit, then all the way down in time with the song, and on into the night
      const s = t - T0, song = s > 0 && s < SUN + 1 && app.audio && app.audio.since ? app.audio.since('sunset') : null, late = song === null ? 0 : song - s;
      if (late && Math.abs(late) < 2) film.t += clamp(late, -0.02, 0.02);      // (the last of the sun and the last note belong together, also on a slow computer)
      const h = s < 0 ? lerp(18, 18.06, clamp(t / T0, 0, 1)) : s < SUN ? 18.06 + 2.27 * Math.pow(s / SUN, 1.12) : t < N + 6 ? lerp(20.33, 22.6, smooth(T0 + SUN + 1.2, N + 6.4, t)) : 22.6; sky.hold = h; E.wind = 0.55 * smooth(0.3, 3, t);
      six.update(dt, app.camera, smooth(20.4, 21.8, h));
      const go = (i, f) => { if (part !== i) { part = i; f && f(); } }, sit = (o) => { O.do('hold', o); O.at(A.x, gA, A.z, yaw); };
      if (t < W1) { // side by side over the mirror
        go(0, () => { O.do('carry', { lid: 0.2, brow: 0.1, smile: 0.3 }).at(0.6, 0, 199, 0).snap(); }); const z = 199 + t * 1.45; O.speed = 1.45; O.at(0.55, 0, z, 0.02); P.pose = null; P.yaw = 0; P.vel.set(0, 0, 1.45); this.put(1.65, P.pos.y, z + 0.1); O.watch(null);
      } else if (t < T0) { // Sprig sits down in the grass, and there is room
        go(1, () => { O.do('carry', { lid: 0.24, brow: -0.2, smile: 0.1 }).at(chair.x, 1, chair.z, 0.6).snap(); }); const k = t - W1, u = smooth(3.2, 6.6, k); O.speed = k > 3.2 ? 1.5 : 0; const a = _a.set(lerp(chair.x + 1.6, A.x - 3.0, u), 0, lerp(chair.z - 0.4, A.z + 1.5, u)); O.at(a.x, T.height(a.x, a.z), a.z, k < 3.0 ? -2.6 : Math.atan2(A.x - chair.x, A.z - chair.z)); O.watch(k < 2.8 ? _b.set(-9, 1.6, 291) : null);
        const me = smooth(2.0, 2.6, k); this.put(B.x, gB, B.z); P.vel.set(0, 0, 0); P.yaw = yaw - 0.7 * smooth(3.4, 4, k); P.pose = me > 0.2 ? sitM : null; if (k > 3.9 && k < 5.4) sitM.h0.set(-0.5, 0.2 + Math.abs(Math.sin(k * 9)) * 0.14, 0.12); else sitM.h0.set(-0.26, 0.34, 0.4);
      } else if (t < BY) {
        go(2, () => { sit({ lid: 0.3, brow: -0.3, smile: 0 }); O.snap(); O.speed = 0; sitM.h0.set(-0.42, 0.2, 0.24); }); O.speed = 0; O.at(A.x, gA, A.z, yaw); this.put(B.x, gB, B.z); P.vel.set(0, 0, 0); P.pose = sitM;
        // what he feels: afraid; then not
        const w = O.w; if (s < 9) { w.lid = 0.34 - 0.2 * smooth(2.4, 4, s); w.brow = -0.45; w.smile = 0; } else if (s < 24) { w.lid = 0.02; w.brow = 1; w.smile = 0.75 * smooth(13, 16, s); } else { w.lid = 0.14; w.brow = 0.4; w.smile = 0.9; } w.fresh = 0.25 * smooth(SUN, N - T0 + 8, s);
        let gz = 0.1, tn = 0; if (t < N) { O.watch(null); O.look(0.2, 0.15); gz = 0.15; P.yaw = yaw; } else if (t < SD) { const b = smooth(N + 1.0, N + 1.6, t); O.watch(b > 0.5 ? _a.set(P.pos.x, P.pos.y + 0.8, P.pos.z) : null); tn = 0.5 * smooth(N + 4.2, N + 4.8, t); P.yaw = yaw - tn; gz = 0.2; }
        else if (t < GV) { fly(t, _a); O.watch(_a); const a = Math.atan2(_a.x - B.x, _a.z - B.z), d = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)); P.yaw = yaw + clamp(d, -1.4, 1.4) * smooth(SD + 9.6, SD + 11.4, t); O.yaw = yaw + clamp(d, -1.5, 1.5) * 0.75 * smooth(SD + 9.6, SD + 11.4, t); gz = 0.9; }
        else { O.watch(_a.set(P.pos.x, P.pos.y + 0.75, P.pos.z)); const see = smooth(GV + 7.4, GV + 8.4, t); O.yaw = yaw - 0.75 * (1 - see) - 0.1 * see; P.yaw = yaw + 0.8 - 0.3 * see; if (see > 0.5) { O.watch(null); O.look(0.1, 0.55 + Math.sin(t * 0.7) * 0.1); } w.smile = 0.7 + see * 0.25; w.brow = 0.1 + see * 0.5; w.lid = 0.18 - see * 0.1; O.P = t < GV + 2.4 && t > GV + 0.5 ? GIVE : t < GV + 2.4 ? OLD.hold : EMPTY; if (t > GV + 2.2) P.pose = Object.assign(carryS, { f0: sitM.f0, f1: sitM.f1 }); }
        P.gaze = _b.set(0, gz, 0);
      } else { // at the Door with the Heart, and somebody small by his chair
        go(3, () => { O.do('stand', { smile: 0.8, brow: 0.2, lid: 0.1 }).at(BYE.x, T.height(BYE.x, BYE.z), BYE.z, Math.atan2(st.x - BYE.x, st.z - BYE.z)).snap(); P.place(st.x, st.z - 0.4, Math.atan2(BYE.x - st.x, BYE.z - st.z)); }); const k = t - BY; O.watch(_a.set(P.pos.x, P.pos.y + 0.8, P.pos.z)); O.speed = 0; if (k > 1.0) O.P = OLD.wave; P.pose = carry; P.gaze = null; lamp(_c.set(D.x, 3.4, D.z - 1.3), 19, '#ffbf78', 1.6);      // (the open Door shines on him)
        if (k < 7.6) { P.vel.set(0, 0, 0); this.put(st.x, P.pos.y, st.z - 0.4); } else this.walk({ x: st.x, z: st.z - 0.4 }, { x: D.x, z: D.z - 0.2 }, smooth(7.6, 9.6, k), dt, 0); P.rig.root.visible = !(k > 9.0);
      }
      O.update(dt);
      // the Heart: with him, then with Sprig
      if (this.given || t >= BY) { const R = P.rig; R.root.updateMatrixWorld(true); R.hands[0].getWorldPosition(hands); R.hands[1].getWorldPosition(_a); hands.add(_a).multiplyScalar(0.5); hands.y += 0.12; hands.x += Math.sin(P.yaw) * 0.07; hands.z += Math.cos(P.yaw) * 0.07; if (t < GV + 3.4) { const e = smooth(GV + 2.2, GV + 3.3, t); H.root.position.lerpVectors(O.heart, hands, e); H.root.position.y += Math.sin(e * PI) * 0.16; H.root.position.z -= Math.sin(e * PI) * 0.12; } else H.root.position.copy(hands); } else H.root.position.copy(O.heart); if (t > GV && t < GV + 2.2) H.root.position.z -= 0.22 * smooth(GV, GV + 0.8, t); H.root.visible = P.rig.root.visible; K.heartK = SMALL;
      // the last seed
      if (t < SD + 14) { seed.scale = t < SD + 5 ? 4 : lerp(4, 0.9, smooth(SD + 5, SD + 9.4, t)); seed.at(t < SD + 0.6 ? SEED0 : fly(t, _a)); seed.near = lerp(3.4, 1.7, smooth(SD + 8, SD + 10, t)); seed.update(dt, app.camera); if (t > SD && (dropT -= dt) <= 0) { dropT = 0.03; const p = seed.root.position; fx.one('gold', p.x + rand(-0.15, 0.15), p.y, p.z + rand(-0.15, 0.15), 0, -0.3, 0, { life: rand(1, 2.2), scale: t < SD + 7 ? 3 : 0.9, range: 900 }); } } else seed.show(false);
      // leaves come down on the shore too, for the first time
      if (t > 1 && Math.random() < dt * (t < N ? 7 : 3)) { const c = app.camera.position; fx.one('leaf', c.x + rand(-9, 9), rand(3, 8), c.z + (rand(0, 1) < 0.5 ? -1 : 1) * rand(3.5, 14), rand(-0.3, 0.6), -0.7, rand(0, 0.8), { life: 6, scale: 0.8, col: FALLEN[(Math.random() * FALLEN.length) | 0] }); }
      if (t < N && t > T0 && E.sea && Math.random() < dt * 5) E.sea.ring(mid.x + rand(-34, 34), mid.z - rand(4, 60), rand(0.2, 0.45));
      // out over the water the wake of two people walking
      if (t < W1) { if ((this.wadeT = (this.wadeT || 0) - dt) <= 0) { this.wadeT = 0.42; E.sea && E.sea.ring(O.pos.x, O.pos.z, 0.34); bus.emit('wade', { x: O.pos.x, z: O.pos.z, k: 0.5 }); } }
    });
    return film;
  }
}
// on his knees with the Heart in both hands (as the film before it left him)
const REST = [v3(-0.42, 0.42, 0.12), v3(0.42, 0.42, 0.12)];
export const KNEEL = { lx: 1.0, lz: -0.42, lh: 0.9, rx: 1.0, rz: -0.42, rh: 0.9, lean: 0.42, headP: 0.6, sink: 1.5, flare: 0.4, lid: 0.4, ruffle: 0 };
const FALLEN = [[0.95, 0.42, 0.1], [0.9, 0.3, 0.12], [0.98, 0.66, 0.2], [0.8, 0.26, 0.16]];
const HAND = { h: [v3(-0.36, 0.42, 0.14), v3(0.5, 0.46, 0.12)], lean: -0.04 }, GIVE = { h: two(0.17, 0.5, 0.7), f: two(0.2, 0.06, 0.44), lean: 0.14, sit: 1 }, EMPTY = { h: [v3(-0.28, 0.34, 0.42), v3(0.28, 0.34, 0.42)], f: two(0.2, 0.06, 0.44), lean: 0.04, sit: 1 }, carryS = { h0: v3(-0.17, 0.44, 0.48), h1: v3(0.17, 0.44, 0.48), lean: 0.02, twist: 0 };
