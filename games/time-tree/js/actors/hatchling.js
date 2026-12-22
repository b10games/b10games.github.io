// Cirra and Tuft, the two little cloud dragons that hatch in the nest on the Roost (game/sunpearls.js). They move
// with Nimbus's own body and gestures (actors/nimbus.js), only smaller and with far too much energy: they chase each
// other through the nest and over the grass, go for the glowing tip of Nimbus's tail, run to Sprig as soon as Sprig
// lands, want to be tickled, flutter along a little way when Nimbus takes off, and sleep in a heap by the Sunpearls.
import { THREE, clamp, damp, smooth, wrapAngle, rand, TAU } from '../core/engine.js';
import { Nimbus, VOID } from './nimbus.js';
import { NEST, OUT } from '../world/roost_nest.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), pick = L => L[Math.floor(Math.random() * L.length)];
export const YOUNG = { cirra: { name: 'Cirra', coat: 'cirra', pitch: 2, bold: 1 }, tuft: { name: 'Tuft', coat: 'tuft', pitch: -1, bold: 0.5 },
  // (a thousand years later: Old Nimbus's two youngest grandchildren, actors/elder.js)
  drizzle: { name: 'Drizzle', coat: 'drizzle', pitch: 3, bold: 1 }, thunder: { name: 'Thunder', coat: 'thunder', pitch: 5, bold: 0.7 } };
// out of the nest's mouth: d metres out, o to the left
const out = (d, o = 0) => [NEST.x + OUT[0] * d + OUT[1] * o, NEST.z + OUT[1] * d - OUT[0] * o], inNest = p => Math.hypot(p.x - NEST.x, p.z - NEST.z) < 12.4;

export class Hatchling extends Nimbus {
  constructor(app, era, id, scale = 0.3) {
    const Y = YOUNG[id]; super(app, era, { baby: true, coat: Y.coat }); this.id = id; this.Y = Y; this.name = Y.name; this.S = scale; this.m.root.scale.setScalar(scale); this.friend = true; this.base.shine = 0.4;
    this.mode = 'play'; this.T = rand(1, 3); this.goal = null; this.via = null; this.peepT = rand(1, 4); this.tick = 0; this.brain = dt => this.live(dt);
  }
  // ---------- a small body ----------
  floor(x, z, y = this.pos.y) { return this.app.player.groundHeight(x, z, y + 0.7); }
  feet(dt) {
    const fy = this.m.fy; for (let i = 0; i < 4; i++) fy[i] = 0; this.m.a.speed = this.air ? 0 : Math.min(13, this.spd / this.S); const f = this.fwd, q = 0.5, a = this.air ? 0 : this.floor(this.pos.x + f.x * q, this.pos.z + f.z * q), b = this.air ? 0 : this.floor(this.pos.x - Math.sin(this.yaw) * q, this.pos.z - Math.cos(this.yaw) * q);
    this.slope = damp(this.slope, Math.abs(a - b) > 1 ? 0 : clamp(Math.atan2(b - a, q * 2), -0.6, 0.6), 6, dt); this.lean = 0;
  }
  groundPose(dt) { const s = this.spd; this.spd = s / this.S * 0.7; super.groundPose(dt); this.spd = s; }
  // (its neck starts a third of the way up Nimbus's)
  lookTo(k, p, w = 1) {
    if (!p || w <= 0.01) return; const s = this.S, dx = p.x - this.pos.x - Math.sin(this.yaw) * 1.2 * s, dz = p.z - this.pos.z - Math.cos(this.yaw) * 1.2 * s, d = Math.hypot(dx, dz) || 0.1, y = clamp(wrapAngle(Math.atan2(dx, dz) - this.yaw), -2, 2), up = clamp(Math.atan2(p.y - this.pos.y - 3 * s, Math.max(0.8, d)), -0.9, 1);
    k.neckY += y * 0.6 * w; k.headY += y * 0.32 * w; k.headP += -up * 0.55 * w; k.neckP += -up * 0.35 * w; k.gx += clamp(y * 0.5, -0.8, 0.8) * w; k.gy += clamp(-up * 0.6, -0.7, 0.7) * w;
  }
  voice(id, o = {}) { if (id === 'breath' || id === 'huff') return; this.app.bus.emit('babyPeep', { at: this.pos, trill: id === 'song' || id === 'purr' || id === 'joy', pitch: this.Y.pitch + (o.pitch || 0), vol: o.vol }); }
  sounds() {}
  effects(dt) { this.puffs.update(dt); }
  puffAt(side, up) { this.app.fx.one('mist', this.pos.x + rand(-0.4, 0.4), this.pos.y + 0.5 + up * 0.3, this.pos.z + rand(-0.4, 0.4), rand(-1, 1), rand(0.4, 1.2), rand(-1, 1), { life: 0.8, scale: 0.18 }); }
  sneeze() { const p = this.m.mouth(_a), f = this.m.lookDir(_b); this.app.bus.emit('babySneeze', { at: this.pos, pitch: this.Y.pitch }); for (let i = 0; i < 7; i++) this.puffs.add(p.x, p.y, p.z, { vx: f.x * rand(1, 5) + rand(-0.6, 0.6), vy: rand(0, 1), vz: f.z * rand(1, 5) + rand(-0.6, 0.6), r0: 0.05, r1: rand(0.12, 0.34), life: rand(0.6, 1.3), drag: 2.6, up: 0.4 }); this.app.fx.burst('star', p.x, p.y, p.z, 5, 2, { col: [1.8, 2.4, 2.6] }); }
  leap() { this.air = true; this.puffs.ring(this.pos.x, this.pos.y + 0.1, this.pos.z, 0.5, 6, 3, 0.25); this.m.ph = Math.PI * 0.5; }
  touch() { this.air = false; this.landT = 1; this.dip = -0.7; const g = this.floor(this.pos.x, this.pos.z); if (g > VOID) this.pos.y = g; this.vel.y = 0; this.puffs.ring(this.pos.x, this.pos.y + 0.1, this.pos.z, 0.5, 7, 3.2, 0.3); this.app.bus.emit('babyLand', { at: this.pos }); }
  bodyOut(r = 0.5) {
    const E = this.era, y0 = this.pos.y + 0.35, y1 = this.pos.y + 1.2; for (const c of E.cols.near(this.pos.x, this.pos.z, this._c)) { if (c.y1 < y0) continue; const d = E.cols.push(c, this.pos.x, this.pos.z, r, y0, y1); if (d) { this.pos.x += d[0]; this.pos.z += d[1]; } } return 0;
  }
  move(dt, wantYaw, want) {
    let tr = 0; if (wantYaw !== null) { const df = wrapAngle(wantYaw - this.yaw); tr = clamp(df * 5, -5, 5); want *= clamp(1.25 - Math.abs(df) * 0.5, 0.15, 1); }
    this.yawRate = damp(this.yawRate, tr, 10, dt); this.yaw = wrapAngle(this.yaw + this.yawRate * dt); this.spd = damp(this.spd, want, want > this.spd ? 5 : 8, dt); if (this.spd < 0.04) this.spd = 0;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ox = this.pos.x, oz = this.pos.z, here = this.floor(ox, oz), nx = ox + fx * this.spd * dt, nz = oz + fz * this.spd * dt, ah = this.floor(nx + fx * 0.8, nz + fz * 0.8, this.pos.y + 0.6); this.stuck = this.spd > 0 && (ah < here - 1.6 || ah - here > 1.1);
    if (!this.stuck) { this.pos.x = nx; this.pos.z = nz; } else this.spd *= 0.5; this.bodyOut(); const g = this.floor(this.pos.x, this.pos.z); if (g > VOID) this.pos.y = damp(this.pos.y, g, 18, dt); this.vel.set(fx * this.spd, 0, fz * this.spd); return g;
  }
  // running there, round through the mouth of the nest when the wall is between; true once it is there
  runTo(dt, x, z, v = 3.4, near = 0.6) {
    const p = this.pos, a = inNest(p), b = Math.hypot(x - NEST.x, z - NEST.z) < 12.4; let gx = x, gz = z;
    if (a !== b) { const i = out(9), o = out(16.5), di = Math.hypot(p.x - i[0], p.z - i[1]), d0 = Math.hypot(p.x - o[0], p.z - o[1]), mid = Math.abs(wrapAngle(Math.atan2(p.x - NEST.x, p.z - NEST.z) - Math.atan2(OUT[0], OUT[1]))) < 0.3; [gx, gz] = a ? (di < 1.6 || mid ? o : i) : (d0 < 2.2 || mid ? i : o); }
    const d = Math.hypot(gx - p.x, gz - p.z), last = gx === x && gz === z; if (last && d < near) { this.move(dt, null, 0); return this.spd < 0.4; } this.move(dt, Math.atan2(gx - p.x, gz - p.z), last ? Math.min(v, 0.7 + d * 2.4) : v); return false;
  }
  // over anything in one flutter: to a point, with a hop in the air
  flutterTo(x, z, o = {}) { const y = o.y ?? this.floor(x, z, this.pos.y + 5), p = this.pos.clone(), h = o.h ?? 1.6, to = new V(x, y, z); if (!this.air) this.leap(); this.fly([p, p.clone().lerp(to, 0.3).setY(Math.max(p.y, y) + h * 1.4), p.clone().lerp(to, 0.75).setY(y + h * 1.2), to], { dur: o.dur ?? clamp(p.distanceTo(to) / 6.5, 0.6, 2.4), ease: 1.25, land: !o.air, calm: true, yaw: o.yaw, onEnd: o.onEnd }); }

  // ---------- what goes on in its head ----------
  // F = the family: { sprig (is Sprig up here on foot), other, big (Nimbus, when it is home), pearls: V3[], night }
  live(dt) {
    const F = this.F, P = this.app.player, p = this.pos; this.T -= dt; this.peepT -= dt; this.tick += dt; if (!F) { this.move(dt, null, 0); this.groundPose(dt); return; }
    const dP = Math.hypot(P.pos.x - p.x, P.pos.z - p.z), here = F.sprig && dP < 34 && Math.abs(P.pos.y - p.y) < 5;
    // (what now?)
    if (this.mode === 'fly' || this.air) { /* first down again */ }
    else if (this.mode !== 'tickled' && this.mode !== 'sleep' && F.night > 0.6 && !here) this.set('sleep', 9);
    else if (this.mode === 'sleep' && (F.night < 0.5 || (here && dP < 5)) && this.T < 6) { this.set(here ? 'greet' : 'play', 5); this.gesture('yawn'); }
    else if (here && this.mode !== 'greet' && this.mode !== 'tickled' && this.mode !== 'sleep' && (this.metT || 0) <= 0 && this.Y.bold > Math.random() - dt * 3) this.set('greet', rand(7, 12));
    this.metT = here ? Math.max(0, (this.metT || 0) - dt) : 0;
    const M = this['m_' + this.mode]; if (M) M.call(this, dt, F, P, dP); else this.set('play', 4);
    if (this.peepT <= 0 && this.mode !== 'sleep') { this.peepT = rand(2.5, 7) / (here ? 1.6 : 1); if (!this.g && Math.random() < 0.7) this.voice(Math.random() < 0.2 ? 'joy' : 'chirp'); }
  }
  set(m, T = 5) { this.mode = m; this.T = T; this.goal = null; this.st = 0; this.mood = 'stand'; }
  // about the nest: somewhere, nowhere, and why not over there
  m_play(dt, F) {
    if (this.T <= 0 && !this.g) { const r = Math.random(), o = F.other; if (o && r < 0.42 && o.mode === 'play') { this.set('chase', rand(4, 7)); o.set('flee', this.T); return; } if (F.big && r < 0.66) { this.set('tail', rand(5, 8)); return; } if (r < 0.8) { this.set('rest', rand(3, 6)); return; } this.T = rand(2, 5); this.goal = null; }
    if (!this.goal) { const a = rand(0, TAU), nest = Math.random() < 0.6, d = nest ? rand(1, 7.4) : 0, q = nest ? [NEST.x + Math.sin(a) * d, NEST.z + Math.cos(a) * d] : out(rand(17, 32), rand(-9, 9)); this.goal = q; this.v = rand(2, 4.4); }
    if (this.runTo(dt, this.goal[0], this.goal[1], this.v) || this.stuck) { if (!this.g) { if (Math.random() < 0.5) this.gesture(pick(['shake', 'tilt', 'hop', 'sniff', 'flutter', 'sneeze'])); this.goal = null; this.T -= 0.4; } } this.look = this.goal ? null : F.other ? F.other.pos : null; this.groundPose(dt); this.k.wag = 1.4;
  }
  m_chase(dt, F) { const o = F.other; if (!o || this.T <= 0) { this.set('rest', 3); return; } this.look = o.pos; const d = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); if (d < 0.95 && this.tick > 0.8) { this.tick = 0; this.gesture('hop'); o.gesture('start'); o.voice('chirp', { pitch: 3 }); o.set('chase', rand(3, 6)); this.set('flee', o.T); this.app.fx.burst('star', this.pos.x, this.pos.y + 0.9, this.pos.z, 6, 2.4); return; } this.runTo(dt, o.pos.x, o.pos.z, 5.0, 0.3); this.groundPose(dt); this.k.ears = 0.6; }
  m_flee(dt, F) {
    const o = F.other; if (!o || this.T <= 0) { this.set('play', 2); return; } if (!this.goal || this.goal.t < 0 || Math.hypot(this.goal[0] - this.pos.x, this.goal[1] - this.pos.z) < 1 || this.stuck) { let best = null, bs = -1; for (let i = 0; i < 8; i++) { const a = rand(0, TAU), nest = Math.random() < 0.6, d = rand(2, 7.6), q = nest ? [NEST.x + Math.sin(a) * d, NEST.z + Math.cos(a) * d] : out(rand(16, 30), rand(-9, 9)), s = Math.hypot(q[0] - o.pos.x, q[1] - o.pos.z) - Math.hypot(q[0] - this.pos.x, q[1] - this.pos.z) * 0.6; if (s > bs) { bs = s; best = q; } } this.goal = best || [NEST.x, NEST.z]; this.goal.t = 1.6; }
    this.goal.t -= dt; this.look = null; this.runTo(dt, this.goal[0], this.goal[1], 4.7); this.groundPose(dt); this.k.ears = -0.8; this.k.spreadL = this.k.spreadR = 0.4;
  }
  // the tip of that tail! (Nimbus pretends not to notice)
  m_tail(dt, F) { const B = F.big; if (!B || this.T <= 0) { this.set('play', 2); return; } const q = B.m.tailWorld(_a); this.look = _b.copy(q).clone(); const near = this.runTo(dt, q.x, q.z, 3, 0.75); this.groundPose(dt); if (near) { this.k.h -= 0.8; this.k.tailP += 1.6; this.k.wag = 3; if (!this.g && this.tick > 1.3) { this.tick = 0; this.gesture('hop'); this.voice('chirp', { pitch: 2 }); } } }
  m_rest(dt, F) { this.st += dt; this.mood = this.st > 0.4 ? (this.Y.bold > 0.7 ? 'sit' : 'lie') : 'stand'; this.look = F.other ? F.other.pos : null; this.move(dt, null, 0); this.groundPose(dt); if (!this.g && this.tick > 2.6) { this.tick = 0; this.gesture(pick(['preen', 'yawn', 'tilt', 'sneeze', 'sing'])); } if (this.T <= 0) this.set('play', 2); }
  // night: in a heap by the pearls
  m_sleep(dt, F) { const s = F.bed && F.bed[this.id === 'cirra' ? 0 : 1]; if (s && !this.st) { if (this.runTo(dt, s[0], s[1], 2.4, 0.5)) this.st = 0.01; this.look = null; this.groundPose(dt); return; } this.st += dt; this.mood = this.st > 1 ? 'sleep' : 'lie'; this.look = null; this.move(dt, null, 0); this.groundPose(dt); this.T = 3; }
  // Sprig! SPRIG! round and round, and then sit and look up
  m_greet(dt, F, P, dP) {
    this.look = 'hero'; if (this.T <= 0) { this.set('play', 3); this.metT = rand(9, 18); return; } this.st += dt;
    const cam = this.app.camera.position, s = this.id === 'cirra' ? 1 : -1, now = Math.atan2(this.pos.x - P.pos.x, this.pos.z - P.pos.z), there = Math.atan2(P.pos.x - cam.x, P.pos.z - cam.z) + s * 0.72, off = wrapAngle(there - now);
    if (dP > 3.1 || Math.abs(off) > 1.25) this.come = true;
    if (this.come) { const a = now + clamp(off, -0.75, 0.75) * smooth(9, 4, dP); if (this.runTo(dt, P.pos.x + Math.sin(a) * 2.1, P.pos.z + Math.cos(a) * 2.1, 5.2, 0.45) && Math.abs(off) < 0.3) this.come = false; if (this.stuck) this.come = false; this.groundPose(dt); return; }
    const want = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); if (Math.abs(wrapAngle(want - this.yaw)) > 0.4) { this.mood = 'stand'; this.move(dt, want, 0); } else { this.mood = 'sit'; this.move(dt, null, 0); } this.groundPose(dt); this.k.wag = 2.4; if (!this.g && this.tick > 1.5) { this.tick = 0; this.gesture(pick(['hop', 'chirp', 'tilt', 'flutter', 'sing'])); }
  }
  // on its back, all four paws in the air
  tickle() { if (this.air) return; this.set('tickled', 2.6); this.g = null; this.app.bus.emit('babyLaugh', { at: this.pos, pitch: this.Y.pitch }); this.metT = 8; }
  m_tickled(dt) { this.st += dt; const e = smooth(0, 0.25, this.st) * (1 - smooth(2.1, 2.5, this.st)); this.look = null; this.mood = 'stand'; this.move(dt, null, 0); this.groundPose(dt); const k = this.k; k.lie = e; k.roll = 2.5 * e + Math.sin(this.st * 14) * 0.2 * e; k.jaw = 0.55 * e; k.lid = 0.8 * e; k.wag = 3; k.smile = 1; k.h -= 0.1 * e; if (Math.random() < dt * 5) this.app.fx.one('heal', this.pos.x + rand(-0.4, 0.4), this.pos.y + 0.8, this.pos.z + rand(-0.4, 0.4), 0, 1, 0, { life: 1, scale: 0.7, col: [3, 1.4, 2] }); if (this.st > 1.2 && !this.st2) { this.st2 = 1; this.voice('chirp', { pitch: 4 }); } if (this.T <= 0) { this.st2 = 0; this.set('greet', 4); this.gesture('shake'); } }
}
