// Whiskerby, the Mayor of Old Glimmer: how a very old, very big catfish in a chain of office spends his day at the bottom
// of Lake Glimmer (his body: mayor_model.js, his words: game/lake_story.js). He sleeps over the square with a bubble at his
// nose that grows and shrinks; when somebody comes he opens one eye, then the other, draws himself up and says HALT; he
// talks with his whole face, shows the way through his town, waits where he has led somebody, and goes home again.
import { THREE, clamp, lerp, damp, smooth, wrapAngle, TAU } from '../core/engine.js';
import { airBubble, bubble } from '../world/underwater.js';
import { MayorModel } from './mayor_model.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V();
const REST = { swim: 0.12, turn: 0, stand: 0, jaw: 0, lid: 0.34, wink: 0, brow: 0, frown: 0.2, eyeX: 0, eyeY: 0, fins: 0.35, chest: 0, wave: 0, pitch: 0, roll: 0, nod: 0, twirl: 0 };
const SPEED = 5.4, TURN = 1.15, SIGHT = 26;

export class Mayor {
  // home: { x, z, yaw, low } where he hovers (low: how high over the ground); nap: { x, z, yaw } where he sleeps; bed(x, z): how deep down the ground is;
  // top: the height of the surface
  constructor(app, { scene, home, nap, bed, top }) {
    this.app = app; this.id = 'mayor'; this.name = 'the Mayor'; this.verb = 'Talk to'; this.home = home; this.nap = nap || home; this.bed = bed; this.top = top; this.scene = scene;
    this.m = new MayorModel(); this.root = this.m.root; scene.add(this.root); this.pos = new V(home.x, bed(home.x, home.z) + 1.5, home.z); this.yaw = home.yaw; this.vel = new V(); this.was = this.pos.clone(); this.rate = 0; this.up = 1.5;
    this.mode = 'doze'; this.t = 0; this.st = 0; this.seen = true; this.talking = false; this.to = null; this.look = null; this.say = 0; this.quiet = 0; this.brain = null;
    this.zz = airBubble(0.34); this.zz.visible = false; scene.add(this.zz); this.zk = 0; this.busy = 0;
    this.put(this.nap.x, bed(this.nap.x, this.nap.z) + 1.5, this.nap.z, this.nap.yaw);
  }
  put(x, y, z, yaw) { this.pos.set(x, y, z); this.was.copy(this.pos); this.vel.set(0, 0, 0); this.yaw = yaw; this.rate = 0; for (const w of this.m.whisk) w.on = false; this.frame(0); return this; }
  go(mode) { if (this.mode !== mode) { this.mode = mode; this.st = 0; } return this; }
  get awake() { return this.mode !== 'doze'; }
  // where his eyes are, and a point in the air (or the water) in front of his face
  face(out = new V()) { return this.m.at(0, 0.35, 1.7, out); }

  // ---------- swimming: first the head turns, then the rest of him comes along ----------
  // to: where; face: which way he looks when he is there (null: the way he swims)
  swim(dt, to, face = null, fast = 1) {
    const p = this.pos, dx = to.x - p.x, dy = to.y - p.y, dz = to.z - p.z, d = Math.hypot(dx, dz), far = smooth(1.4, 5, d);
    const aim = far > 0.35 || face === null ? (d > 0.6 ? Math.atan2(dx, dz) : this.yaw) : face, df = wrapAngle(aim - this.yaw), want = clamp(df * 1.7, -TURN, TURN) * (0.7 + 0.3 * fast);
    this.rate = damp(this.rate, want, 2.4, dt); this.yaw = wrapAngle(this.yaw + this.rate * dt);
    const v = Math.min(SPEED * fast, 0.8 + d * 0.62) * far * Math.max(0, Math.cos(df)), S = Math.sin(this.yaw), C = Math.cos(this.yaw), k = 1 - Math.exp(-1.7 * dt), near = 1 - far;
    this.vel.x += (S * v + clamp(dx * 0.7, -1.3, 1.3) * near - this.vel.x) * k; this.vel.z += (C * v + clamp(dz * 0.7, -1.3, 1.3) * near - this.vel.z) * k; this.vel.y += (clamp(dy * 0.9, -2.4, 2.4) - this.vel.y) * k;
    p.addScaledVector(this.vel, dt); const fl = this.bed(p.x, p.z) + 1.35, hi = this.top - 2.6; if (p.y < fl) p.y = fl; if (p.y > hi) p.y = hi;
    return d;
  }
  // a few metres to one side or backwards, without turning away from whoever he is talking to
  scull(dt, to, face) {
    const p = this.pos, dx = to.x - p.x, dy = to.y - p.y, dz = to.z - p.z, d = Math.hypot(dx, dy, dz) || 1, v = Math.min(3.6, d * 1.15), k = 1 - Math.exp(-2.6 * dt);
    this.rate = damp(this.rate, clamp(wrapAngle(face - this.yaw) * 2.6, -2.4, 2.4), 5, dt); this.yaw = wrapAngle(this.yaw + this.rate * dt); this.vel.x += (dx / d * v - this.vel.x) * k; this.vel.y += (dy / d * v - this.vel.y) * k; this.vel.z += (dz / d * v - this.vel.z) * k;
    p.addScaledVector(this.vel, dt); p.y = clamp(p.y, this.bed(p.x, p.z) + 1.35, this.top - 2.6); return d;
  }
  // he hovers over the bed; when somebody walks a hill in under him he goes up to make room
  hover(P, low = this.home.low || 2.3) { const p = this.pos, d = P ? Math.hypot(P.x - p.x, P.z - p.z) : 99; return this.bed(p.x, p.z) + lerp(low, 6.4, smooth(7.2, 4.6, d) * (P && this.big && P.y < p.y + 3 ? 1 : 0)); }

  // ---------- his face ----------
  // looks at a point: with the eyes first, and with the head when it is far to one side
  watch(q, dt) {
    const a = this.m.a; if (!q) { a.eyeX = Math.sin(this.t * 0.31) * 0.35; a.eyeY = 0; return 0; }
    this.face(_a); const dx = q.x - _a.x, dz = q.z - _a.z, h = Math.hypot(dx, dz), t = wrapAngle(Math.atan2(dx, dz) - this.yaw); a.eyeX = clamp(t / 0.95, -1, 1); a.eyeY = clamp(Math.atan2(q.y - _a.y, h) / 0.8, -1, 1); return t;
  }
  // his mouth, while words are coming out of it (k: how much he means it)
  speak(on, k = 1) { const t = this.t, a = this.m.a; a.jaw = on ? (0.16 + 0.5 * Math.pow(Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 0.6)), 0.6)) * k : 0; if (on) { a.nod = Math.sin(t * 3.4) * 0.035; a.twirl = 0.15 + 0.15 * Math.sin(t * 1.3); } else a.nod = 0; }

  // ---------- the bubble he snores ----------
  snore(dt, on) {
    const Z = this.zz; if (!on && this.zk <= 0) { Z.visible = false; return; }
    if (!on) { this.zk = 0; Z.visible = false; this.pop(); return; }
    this.zk = Math.min(1, this.zk + dt * 0.5); const c = (this.t % 5.2) / 5.2, r = c < 0.56 ? smooth(0, 0.56, c) : 1 - smooth(0.6, 0.98, c) * 0.82; this.blow(r, dt);
    if (this.c0 !== undefined && this.c0 < 0.56 && c >= 0.56) for (let i = 0; i < 3; i++) bubble(this.app.fx, Z.position.x, Z.position.y + 0.3 + i * 0.2, Z.position.z, this.top, 0.5 + Math.random() * 0.6); if (this.c0 !== undefined && c < this.c0) this.app.bus.emit('mayor', { s: 'snore', p: this.pos }); this.c0 = c;
  }
  // (r: how big it is, 0..1; a film may blow it up further)
  blow(r, dt) { const Z = this.zz; this.zk = Math.max(this.zk, 0.02); this.m.nose(_a); Z.show(this.zk, dt, 0.25); Z.scale.multiplyScalar(0.45 + r * 1.15); Z.position.set(_a.x, _a.y + 0.06 + r * 0.2, _a.z).addScaledVector(_b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 0.12 + r * 0.3); }
  pop() { const z = this.zz.position; this.app.fx.burst('bubble', z.x, z.y, z.z, 12, 2.2, { r: 0.35, up: 0.6 }); this.app.bus.emit('mayor', { s: 'pop', p: z }); }

  // ---------- every frame ----------
  // P: where Sprig is (null: nobody is there); talk: { on: words are coming, k } while he is in a conversation
  update(dt, P, talk) {
    this.t += dt; this.st += dt; const a = this.m.a, app = this.app; if (this.brain) { this.brain(dt); this.frame(dt); return; }
    const d = P ? Math.hypot(P.x - this.pos.x, P.z - this.pos.z) : 1e9; Object.assign(a, REST); this.m.write = 0;
    const f = MODES[this.mode]; if (f) f(this, dt, P, d, a, talk); this.snore(dt, this.mode === 'doze' && this.st > 1); this.frame(dt);
  }
  frame(dt) {
    const m = this.m, p = this.pos, r = this.root; r.position.copy(p); r.rotation.y = this.yaw; const dx = p.x - this.was.x, dy = p.y - this.was.y, dz = p.z - this.was.z, S = Math.sin(this.yaw), C = Math.cos(this.yaw); this.was.copy(p);
    if (dt > 0) { const sp = Math.hypot(this.vel.x, this.vel.z), a = m.a; if (!this.brain || this.auto) { a.swim = Math.max(a.swim, clamp(sp / SPEED, 0, 1) * 0.85); a.turn = clamp(this.rate * 0.95, -1, 1); a.pitch += clamp(-this.vel.y * 0.15, -0.34, 0.34); if (sp > 2) { a.fins = Math.min(a.fins, 0.2); a.stand *= 0.2; } } }
    m.pose(dt, dx * C - dz * S, dy, dx * S + dz * C); r.updateMatrixWorld();
  }
  show(on) { if (on === this.seen) return; this.seen = on; this.root.visible = on; if (!on) this.zz.visible = false; }
}

const MODES = {
  // over the square, low, with both eyes shut; the clerk naps as well
  doze(o, dt, P, d, a) {
    const H = o.nap; o.swim(dt, _c.set(H.x, o.bed(H.x, H.z) + 1.5, H.z), H.yaw, 0.6); a.lid = 1; a.fins = 0.12; a.swim = 0.05; a.pitch = 0.07; a.frown = 0; a.brow = -0.2;
  },
  // he is at home, and awake: looks at whoever is there, twirls his whiskers, has something written down
  idle(o, dt, P, d, a) {
    const H = o.home, here = d < SIGHT, look = here ? Math.atan2(P.x - o.pos.x, P.z - o.pos.z) : H.yaw, off = wrapAngle(look - H.yaw), y = o.hover(P); o.swim(dt, _c.set(H.x, y, H.z), here ? H.yaw + clamp(off, -2.2, 2.2) : H.yaw, 0.7);
    if (here) { o.watch(P, dt); a.lid = 0.2; a.fins = 0.5; a.stand = d < 15 ? 0.55 : 0.2; a.chest = 0.4; a.brow = 0.15; } else { o.watch(null, dt); a.lid = 0.45 + 0.2 * Math.sin(o.t * 0.4); }
    const c = o.t % 17; if (c > 11 && c < 14) a.twirl = Math.sin((c - 11) / 3 * Math.PI) * 0.8; o.m.write = c > 4 && c < 6.4 ? 1 : 0; if (here && c > 7 && c < 8.6 && d > 9) a.wave = 1;
    if (!here && o.st > 45) { o.quiet += dt; if (o.quiet > 30) { o.quiet = 0; o.go('doze'); } } else o.quiet = 0;
  },
  // in a talk: at a polite distance, nose to nose
  talk(o, dt, P, d, a, talk) {
    if (P) { o.scull(dt, o.stand0 || o.pos, Math.atan2(P.x - o.pos.x, P.z - o.pos.z)); o.watch(P, dt); } a.stand = 0.75; a.fins = 0.75; a.chest = 0.6; a.lid = 0.16; const F = FEEL[talk && talk.feel] || null; if (F) Object.assign(a, F); o.speak(!!(talk && talk.on), F && F.k || 1); o.m.write = talk && talk.write ? 1 : 0;
  },
  // he shows the way: a little ahead, over the roofs, and he waits when nobody follows
  lead(o, dt, P, d, a) {
    const L = o.to; if (!L) { o.go('idle'); return; } const at = Math.hypot(L.x - o.pos.x, L.z - o.pos.z), slow = P && d > 22 && at > 8; o.wait = damp(o.wait || 0, slow ? 1 : 0, 1.6, dt); const y = at > 9 ? o.bed(o.pos.x, o.pos.z) + 6.6 : (L.y !== undefined ? o.bed(L.x, L.z) + L.y + (o.big ? 3 * smooth(8, 5, d) : 0) : o.hover(P));
    if (o.wait > 0.6 && P) { const w = _b.copy(o.pos); w.y = y; o.swim(dt, w, Math.atan2(P.x - o.pos.x, P.z - o.pos.z), 0.5); o.watch(P, dt); a.wave = Math.sin(o.t * 0.9) > 0.2 ? 1 : 0; a.brow = 0.5; a.lid = 0.12; return; }
    o.swim(dt, _c.set(L.x, y, L.z), at < 5 ? (P ? Math.atan2(P.x - o.pos.x, P.z - o.pos.z) : L.yaw ?? null) : null, 1); if (at < 6) { o.watch(P, dt); a.fins = 0.6; a.stand = 0.5; a.lid = 0.15; a.brow = 0.35; o.there = true; } else { a.lid = 0.25; if (P && d > 6) a.eyeX = clamp(wrapAngle(Math.atan2(P.x - o.pos.x, P.z - o.pos.z) - o.yaw), -1, 1); }
  }
};
// the faces he makes, by name (a line of the story can ask for one)
const FEEL = {
  stern: { frown: 1, brow: -0.55, lid: 0.42, chest: 0.9, k: 0.8 }, proud: { chest: 1, brow: 0.35, fins: 1, stand: 1, frown: 0.1 }, moved: { frown: -0.9, brow: 0.85, lid: 0.12, chest: 0.2, fins: 0.4, k: 0.55 }, far: { frown: -0.4, brow: 0.3, lid: 0.55, eyeX: 0.7, eyeY: 0.5, chest: 0.2, k: 0.5 },
  oh: { brow: 1, lid: 0, frown: -0.5, fins: 0.9, k: 1 }, sly: { brow: 0.2, frown: 0.5, lid: 0.5, wink: 0.35 }, glad: { brow: 0.7, frown: -0.6, lid: 0.3, fins: 1, chest: 0.9, stand: 1 }, sleepy: { lid: 0.7, brow: -0.2, chest: 0, fins: 0.2, k: 0.6 }
};
export const MAYOR_REST = REST;
