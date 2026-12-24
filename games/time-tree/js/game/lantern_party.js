// Who is in Mossbrook on Lantern Night. The Green Door stands open, and they have all come: from the islands of the first
// days, and from the city eleven thousand years later. Everybody has a place in the square, something to do and
// something to say; the great ones are there too (AEGIS with a lantern on every finger, Glimmerhorn among the children,
// Halcyon and Nimbus over the roofs). It lasts until the morning. Then the guests go home the way they came.
import { THREE, clamp, lerp, damp, smooth, rand, lamp, TAU } from '../core/engine.js';
import { Villager } from '../actors/npc.js';
import { Byte } from '../actors/byte.js';
import { Nimbus } from '../actors/nimbus.js';
import { Guest } from '../actors/king_echo.js';
import { StagModel } from '../actors/stag.js';
import { RocModel } from '../actors/roc_model.js';
import { AegisModel } from '../actors/aegis_model.js';
import { Lantern, LanternSky, PAPER } from '../world/lanterns.js';
import { SKY_CAST } from './sky_people.js';
import { CITY_CAST } from './city_people.js';
import { hookPartyTalk } from './lantern_talk.js';
import { LanternTable } from './lantern_table.js';
import { photoAgain } from './free_evening.js';

const V = THREE.Vector3, PI = Math.PI, frame = () => new Promise(r => setTimeout(r, 0));
export const GUESTS = ['vela', 'orin', 'wren', 'lio', 'skye', 'vesper', 'juno', 'rook', 'pixel', 'quill', 'cf3', 'cf4'];
const FROM_CITY = new Set(['vesper', 'juno', 'rook', 'pixel', 'quill', 'cf3', 'cf4']);
// where everybody is: [x, z, what they look at (x, z), what they do]. The well with the Heartling is at (150, 880)
export const SPOT = {
  // the musicians, and those who dance to it
  vela: [142.9, 872.6, 146.5, 877, 'lyre'], quill: [145.1, 870.7, 147.4, 876, 'lyre'], cf3: [146.0, 876.6, 144.9, 877.8, 'dance'], cf4: [144.9, 877.8, 146.0, 876.6, 'dance'], tansy: [149.2, 873.4, 150.8, 872.6, 'dance'], basil: [150.9, 872.6, 149.2, 873.4, 'dance'], posy: null, pip: null, skye: null, pixel: null,
  // two who keep things, on either side of a thousand years
  rowan: [154.4, 887.6, 156.2, 886.4, 'staff'], wren: [156.4, 886.2, 154.4, 887.6, 'staff'],
  hazel: [160.2, 880.4, 161.8, 879.4, 'chat'], vesper: [161.9, 879.2, 160.2, 880.4, 'idle'],
  juno: [164.5, 890.9, 162, 888.8, 'sell'], fennick: [161.7, 888.5, 164.5, 890.9, 'chat'], marigold: [160.6, 890.6, 164.2, 890.6, 'idle'],
  bramble: [139.4, 885.6, 138.2, 883.9, 'chat'], rook: [138.1, 883.7, 139.5, 885.7, 'chat'],
  juni: [153.6, 867.6, 148, 780, 'look'], lio: [151.9, 867.1, 146, 780, 'look'],
  clover: [145.6, 890.6, 147.1, 891.4, 'chat'], moss: [147.2, 891.5, 145.6, 890.6, 'chat'], thistle: [141.2, 880.4, 140.4, 878.7, 'chat'], oswin: [140.3, 878.5, 141.2, 880.4, 'chat'], peony: [157.6, 873.4, 160.4, 870.6, 'look'],
  orin: [150.6, 886.3, 140, 800, 'look']
};
const AEGIS = { x: 132.6, z: 872.2, yaw: 1.18 }, STAG = { x: 146.4, z: 859.4, yaw: 0.2 }, DRAGON = { x: 176.5, z: 871.6, yaw: -1.35 };
// lanterns that stand about: [x, z, height above the ground, size]
const STAND = [[148.35, 881.6, 1.31, 1], [151.9, 881.2, 1.31, 1], [150.4, 877.9, 1.31, 1], [157.4, 884.9, 0.84, 0.9], [145.2, 887.5, 0.84, 0.9], [142.5, 876.2, 0.84, 0.9], [163.2, 889.9, 1.14, 0.8], [159.2, 881.9, 0.27, 1], [159.9, 882.5, 0.27, 0.9], [141.3, 873.6, 0.27, 1], [144.0, 868.9, 0.27, 1.05], [137.5, 881.9, 0.27, 1], [152.6, 865.9, 0.27, 1]];

export const night = (h) => h > 18 || h < 4.9;

export class Party {
  constructor(app) { this.app = app; this.E = app.eras.forest; this.town = this.E.sys.town; this.ready = false; this.on = false; this.list = []; this.lights = []; this.t = 0; this.said = {}; this.left = 0; this.glow = 13; app.party = this; }
  // everybody is made ready, a little at a time (while something else is on the screen)
  async build() {
    const app = this.app, E = this.E, sc = E.scene, looks = { ...SKY_CAST(), ...CITY_CAST() }, F = app.prog.flags; hookPartyTalk();
    for (let i = 0; i < GUESTS.length; i++) { const id = GUESTS[i], d = looks[id], v = new Villager(this.town, { ...d, id, home: 'gateN', day: [[0, 'gateN', 'idle']], where: null }, 60 + i); v.col.off = true; v.rig.addTo(sc); v.rig.root.visible = v.rig.tailMesh.visible = false; v.guest = FROM_CITY.has(id) ? 12000 : 0; this.list.push(v); this[id] = v; await frame(); }
    this.byte = new Byte(app, E); this.byte.root.visible = false; this.byte.setHome(160.8, E.groundAt(161, 877.6) + 1.9, 877.6); await frame();
    this.aegis = new Guest('machine', new AegisModel(), sc); await frame(); this.bird = new Guest('bird', new RocModel(), sc); await frame();
    if (F.nimbus) { this.nim = new Nimbus(app, E, { coat: app.prog.coat }); const n = this.nim; n.friend = true; n.m.root.visible = false; n.brain = (dt) => { const P = app.player, d = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z); n.mood = 'lie'; n.happy = damp(n.happy || 0, 0.5, 2, dt); n.move(dt, null, 0); n.look = d < 9 && P.rig.root.visible ? 'hero' : n.gaze(dt); n.gT -= dt; if (n.gT <= 0 && !n.g && n.landT <= 0) { n.gT = rand(6, 12); n.gesture(['yawn', 'tilt', 'preen'][Math.floor(rand(0, 3))]); } n.groundPose(dt); }; await frame(); }
    if (!(app.eras.forest.sys.boss && app.eras.forest.sys.boss.freed)) this.stag = new Guest('stag', new StagModel(3), sc); await frame();
    // lanterns: on the edge of the well, on the benches, on the ground. And on somebody who holds very still
    STAND.forEach(([x, z, y, s], i) => { const l = new Lantern({ color: PAPER[(i * 7) % 10], size: s }); l.root.position.set(x, this.town.ground(x, z) + (y > 1.2 ? 0 : y), z); l.root.position.y = this.at(x, z) + y; l.root.rotation.y = i * 1.3; l.light(1, true).update(0); l.root.visible = false; sc.add(l.root); this.lights.push(l); });
    // (AEGIS has left her lance and her shield at home: both hands are full)
    const M = this.aegis.m; M.lance.visible = false; this.aegis.pose('stand', { gone: 1, shieldUp: 0 }, true).at(0, 0, 0, 0).update(0.016); const hang = [M.armL.wr, M.armR.wr].map(w => { const q = M.body.worldToLocal(w.getWorldPosition(new V())); return [q.x, q.y - 0.7, q.z, 1.5]; });
    [...hang, [1.86, 5.74, 0.05, 1.05], [-1.86, 5.74, 0.05, 1.05], [1.3, 2.42, 1.28, 0.95], [-1.3, 2.42, 1.28, 0.95], [0, 2.38, 1.78, 0.95], [1.0, 2.56, -1.02, 0.85, 1], [-1.0, 2.56, -1.02, 0.85, 1], [1.46, 2.38, -0.3, 0.85, 1], [-1.46, 2.38, -0.3, 0.85, 1]].forEach(([x, y, z, s, top], i) => { const l = new Lantern({ color: PAPER[(i * 3 + 1) % 10], size: s }); l.root.position.set(x, y, z); l.light(1, true).update(0); (top ? M.head : M.body).add(l.root); if (top) (this.horn || (this.horn = [])).push(l); this.lights.push(l); });
    this.sky = new LanternSky(sc, Math.round(clamp(app.cfg.fx, 0.5, 1.3) * 640)); this.fill(); this.table = new LanternTable(app, this); this.ready = true; return this;
  }
  // one more lantern, for somebody's hands (lit, or still dark)
  lantern(lit = 1, o = {}) { const l = new Lantern({ color: PAPER[(this.lights.length * 7 + 2) % 10], ...o }); l.light(lit, true).update(0); this.lights.push(l); return l; }
  // the height of the cobbles or the grass (without what stands on them)
  at(x, z) { return this.E.groundAt(x, z) + (Math.hypot(x - 150, z - 880) < 14 ? 0.07 : 0); }
  // hundreds of lanterns: from the hands in the square (the first ones), from every house, and from every valley
  fill() {
    const S = this.sky, E = this.E, H = E.village.houses, g = (x, z) => Math.max(E.groundAt(x, z), E.waterY || 0); S.count = 0; this.hands = Math.round(S.n * 0.14);
    for (let i = 0; i < this.hands; i++) { const a = rand(0, TAU), r = 5 + Math.sqrt(Math.random()) * 9, x = 150 + Math.cos(a) * r, z = 882 + Math.sin(a) * r; S.add(x, g(x, z) + 1.25, z, 0.15 + i / this.hands * 2.4 + rand(0, 0.5), { size: rand(0.92, 1.15) }); }
    while (S.count < S.n * 0.56) { const h = H[S.count % H.length], x = h.x + rand(-5, 5), z = h.z + rand(-5, 5); S.add(x, g(x, z) + 1.6, z, 0.6 + Math.pow(Math.random(), 1.3) * 12); }
    // (the farm, the mill, the glade, the lake, Oakwatch, the farms in the north, the foot of the Tree)
    const FAR = [[160, 985, 30], [254, 928, 16], [-215, 745, 60], [640, 700, 110], [880, 560, 70], [-500, 360, 60], [-620, -640, 120], [-40, 60, 130], [330, 500, 160], [-260, 380, 160], [500, 180, 200], [60, 560, 160]];
    while (S.count < S.n) { const q = FAR[Math.floor(Math.random() * FAR.length)], a = rand(0, TAU), r = Math.sqrt(Math.random()) * q[2], x = q[0] + Math.cos(a) * r, z = q[1] + Math.sin(a) * r; S.add(x, g(x, z) + 2, z, 2 + Math.random() * 38, { speed: rand(1.9, 3.3) }); }
  }
  // ---------- it is Lantern Night ----------
  begin() {
    if (this.on) return; this.on = true; const T = this.town, S = T.spots; for (const id in SPOT) { const q = SPOT[id]; if (q) S['ln_' + id] = { x: q[0], z: q[1], ry: Math.atan2(q[2] - q[0], q[3] - q[1]) }; } if (S.stall && S.stall.via) S.ln_juno.via = S.stall.via.slice();      // (in and out behind the counter)
    for (const v of this.list) if (!T.people.includes(v)) T.people.push(v); T.feast = v => SPOT[v.id] === null ? ['square', 'play'] : SPOT[v.id] ? ['ln_' + v.id, SPOT[v.id][4]] : null; T.hour = -1;
    this.byte.root.visible = true; for (const l of this.lights) l.root.visible = true; const A = this.aegis; A.show(true).at(AEGIS.x, this.at(AEGIS.x, AEGIS.z), AEGIS.z, AEGIS.yaw).pose('stand', { headPitch: 0.16, eye: 1.2, gone: 1, shieldUp: 0 }, true); this.bird.show(true).pose('glide', null, true);
    if (!this.col) { this.col = T.cols.cyl(AEGIS.x, AEGIS.z, 1.75, A.pos.y - 1, A.pos.y + 9, { noStand: true }) || null; this.seen = { id: 'aegis', name: 'AEGIS', verb: 'Talk to', pos: A.pos, at: A.pos, r: 4.4, talkable: true, cam: () => [new V(AEGIS.x + 6.6, A.pos.y + 1.5, AEGIS.z + 5.4), new V(AEGIS.x + 0.6, A.pos.y + 3.9, AEGIS.z + 0.3)] }; this.toy = { id: 'byte', name: 'Byte', pos: this.byte.pos, at: this.byte.pos, r: 2.4, talkable: true }; }
    if (this.col) this.col.off = false; if (T.things.indexOf(this.seen) < 0) T.things.push(this.seen, this.toy); if (this.nim && !this.nose) { const at = this.nim.m.headWorld(new V()); this.nose = { id: 'lnNim', name: 'Nimbus', verb: 'Pet', pos: at, at, r: 2.1, talkable: true, use: () => this.petNim() }; T.things.push(this.nose); } this.herd(true); if (this.nim) { this.nim.m.root.visible = true; this.nimHome(); }
    // (and it is a long night)
    this.table.show(true); const sky = this.app.sky; this.len0 = sky.dayLen; sky.dayLen = this.len0 * 1.6;
  }
  short() { if (this.len0) { this.app.sky.dayLen = this.len0; this.len0 = 0; } }
  // Byte comes down and floats in front of Sprig while they talk
  chat(P) {
    const b = this.byte, on = !!(this.toy && this.toy.talking); if (on === !!this.talkB) return; this.talkB = on; if (!on) { if (!this.app.homing) b.film = null; return; }
    const dx = b.pos.x - P.pos.x, dz = b.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; b.film = { at: new V(P.pos.x + dx / d * 1.75, P.pos.y + 1.12, P.pos.z + dz / d * 1.75), yaw: Math.atan2(-dx, -dz), face: 'happy' };
  }
  // a hand on Nimbus's nose
  petNim() {
    if (this.petT > 0) return; const app = this.app, P = app.player, n = this.nim, h = n.m.headWorld(new V()); P.yaw = Math.atan2(h.x - P.pos.x, h.z - P.pos.z); P.vel.x = P.vel.z = 0; P.forceMode = 'pet'; P.lock = 1; this.petT = 2.4; n.happy = 1; n.look = 'hero'; n.voice('purr'); app.bus.emit('dragonPet');
  }
  // Nimbus, where there is room for a dragon to lie
  nimHome() { const n = this.nim; n.path = null; n.air = false; n.state = 'idle'; n.vel.set(0, 0, 0); n.place(DRAGON.x, this.at(DRAGON.x, DRAGON.z), DRAGON.z, DRAGON.yaw); n.mood = 'lie'; }
  // the great ones are where they belong (a film had them somewhere else)
  greats() { this.aegis.at(AEGIS.x, this.at(AEGIS.x, AEGIS.z), AEGIS.z, AEGIS.yaw).pose('stand', { headPitch: 0.16, eye: 1.2, gone: 1, shieldUp: 0 }); this.herd(true); if (this.nim) this.nimHome(); }
  // Glimmerhorn, where the children can reach him (the real one, if he is free)
  herd(on) {
    const B = this.E.sys.boss, y = this.at(STAG.x, STAG.z); if (this.stag) { this.stag.show(on).at(STAG.x, y, STAG.z, STAG.yaw).pose('bend', { neckPitch: 0.5 }, true); return; } if (!B || !B.freed || !on) return; const R = this.app.riding && (this.app.riding.stag || this.app.riding); if (R && (R.on || R.calling)) return; B.pos.set(STAG.x, y, STAG.z); B.yaw = STAG.yaw;
  }
  update(dt) {
    if (!this.ready || !this.on) { this.aura(dt); return; } const app = this.app, P = app.player, here = app.era === this.E; if (!here) { if (!app.homing) this.end(true); return; } this.t += dt;      // (a film may look in on another age)
   
    if (this.petT > 0 && (this.petT -= dt) <= 0) { P.lock = 0; if (P.forceMode === 'pet') P.forceMode = null; this.nim.look = null; }
    if (this.nim && this.nose) { this.nose.at = this.nose.pos = this.nim.m.headWorld(this.nose.at); this.nose.r = this.petT > 0 ? 0.01 : 2.1; }
    this.aura(dt); this.table.update(dt); if (this.glow > 0) lamp(this.mid || (this.mid = new V(150, this.at(150, 880) + 8, 880)), 48, '#ffab50', this.glow * (0.96 + Math.sin(this.t * 5.3) * 0.03)); this.chat(P); this.byte.update(dt, P.pos, P.yaw); this.aegis.update(dt); { const q = this.aegis.m.head.rotation; for (const l of this.horn) l.root.rotation.set(-q.x, 0, Math.sin(this.t * 1.1 + l.root.position.x * 2) * 0.09); } if (this.stag) this.stag.update(dt); if (this.nim) this.nim.update(dt); if (this.leaving) { this.go(dt); return; }
    // Halcyon goes round and round over the roofs, just above the lanterns
    if (!this.birdFilm) { const a = this.t * 0.16, r = 62 + Math.sin(this.t * 0.11) * 12, x = 150 + Math.cos(a) * r, z = 872 + Math.sin(a) * r; this.bird.pose(Math.sin(this.t * 0.45) > 0.55 ? 'fly' : 'glide', { roll: -0.24 }); this.bird.at(x, this.E.groundAt(150, 880) + 40 + Math.sin(this.t * 0.23) * 7, z, -a); } this.bird.update(dt);
    if (app.homing) return; if (app.state === 'play') { if (this.tips) { this.tipT += dt; while (this.tips.length && this.tipT > this.tips[0][0]) this.tips.shift()[1](); if (!this.tips.length) this.tips = null; } if (this.wantPhoto) { this.wantPhoto = false; photoAgain(app); return; } }
    if (!night(app.sky.time % 24)) this.dawn();
  }
  aura(dt) { if (this.sky) this.sky.update(dt, this.fade ?? 1); }
  // ---------- the morning ----------
  dawn() {
    if (this.leaving) return; this.leaving = true; this.left = 0; this.short(); const T = this.town; T.feast = null; delete this.app.prog.flags.lanternNight; for (const v of T.people) { v.planKey = null; if (v.act === 'play' || v.act === 'dance') v.act = 'idle'; } T.hour = this.app.sky.time % 24; for (const v of T.people) v.plan(T.hour, false); for (const o of [this.seen, this.toy, this.nose]) { const i = T.things.indexOf(o); if (i >= 0) T.things.splice(i, 1); }
    this.app.hud.toast('<b>Lantern Night is over.</b> The guests go home through the Green Door', '#ffd98a'); this.byte.follow(false); this.app.save();
  }
  // up the north road, and one by one they are only a few golden sparks
  go(dt) {
    this.left += dt; const fx = this.app.fx, P = this.app.player.pos; this.fade = 1 - smooth(4, 26, this.left); const gate = this.town.spots.gateN;
    for (const v of this.list.slice()) { const d = Math.hypot(v.pos.x - gate.x, v.pos.z - gate.z), far = Math.hypot(v.pos.x - P.x, v.pos.z - P.z) > 70; if (d < 6 || far || this.left > 75) { if (v.shown) fx.burst('gold', v.pos.x, v.pos.y + 0.7, v.pos.z, 26, 2.2, { up: 1.4 }); this.drop(v); } }
    const A = this.aegis, k = Math.max(0, this.left - 3); if (k > 0) { A.pose('fall', { jet: 1, thrust: 1 }); A.pos.y += dt * Math.min(16, k * 3.2); } this.bird.pose('fly'); this.bird.pos.y += dt * 9; this.bird.pos.x -= dt * 9; this.bird.pos.z -= dt * 24; this.bird.yaw = PI + 0.36; this.bird.update(dt);
    if (this.nim && this.left > 2) { this.nim.brain = null; if (this.left > 4 && !this.nimGone) { this.nimGone = true; const p = this.nim.pos.clone(); this.nim.fly([p, new V(p.x - 10, p.y + 22, p.z - 40), new V(p.x - 60, p.y + 70, p.z - 160), new V(p.x - 120, p.y + 150, p.z - 420)], { dur: 13 }); } }
    if (this.left > 24) { const b = this.byte; if (b.root.visible) { fx.burst('spark', b.pos.x, b.pos.y, b.pos.z, 14, 2); b.root.visible = false; } } if (this.left > 30 && !this.list.length) this.end();
  }
  drop(v) { const T = this.town, i = T.people.indexOf(v), j = this.list.indexOf(v), k = T.cols.dyn.indexOf(v.col); if (i >= 0) T.people.splice(i, 1); if (j >= 0) this.list.splice(j, 1); if (k >= 0) T.cols.dyn.splice(k, 1); v.show(false); if (v.bubble) { v.bubble.remove(); v.bubble = null; } v.rig.remove(); }
  // it is over (now: Sprig has left this age in the middle of the night)
  end(now) {
    this.on = false; this.short(); const T = this.town, app = this.app; T.feast = null; if (!now) { const w = this.w || (this.w = new V()); for (const l of this.lights) if (l.root.parent === this.E.scene) { l.root.getWorldPosition(w); app.fx.burst('gold', w.x, w.y, w.z, 8, 1.2, { up: 1 }); } app.fx.burst('gold', this.table.root.position.x, this.table.root.position.y + 0.8, this.table.root.position.z, 26, 1.8, { up: 1.2 }); } this.table.dispose(); delete app.prog.flags.lanternNight; for (const v of this.list.slice()) this.drop(v); for (const o of [this.seen, this.toy, this.nose]) { const i = T.things.indexOf(o); if (i >= 0) T.things.splice(i, 1); }
    for (const l of this.lights) l.dispose(); this.lights.length = 0; if (this.sky) { this.sky.dispose(); this.sky = null; } if (this.stars) { this.stars.dispose(); this.stars = null; } if (this.col) { this.col.off = true; } for (const g of [this.aegis, this.bird, this.stag]) if (g) g.root.removeFromParent(); this.byte.root.removeFromParent(); if (this.nim) { this.nim.m.root.removeFromParent(); this.nim.trails.forEach(q => q.dispose && q.dispose()); } T.hour = -1; if (app.party === this) app.party = null;
  }
}

// a game that was closed in the middle of the night: they are all still there
export function partyAgain(app) {
  const F = app.prog.flags; if (!F.lanternNight || app.party || app.homing || app.state !== 'play' || app.era.id !== 'forest') return; if (!night(app.sky.time % 24)) { delete F.lanternNight; return; }
  const p = new Party(app); p.build().then(() => { if (app.party !== p) return; p.begin(); p.sky.go(60); app.quests.refresh(); });
}
