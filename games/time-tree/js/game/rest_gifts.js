// Two sleeping weapons that keep their own rules (the other eleven are plain: game/rests.js):
//  - The Second Hand is the long hand of the clock in the floor of the Keepers' hall. It lies still until Sprig has seen
//    all there is to see in there; then it stands up and begins to tick, and whoever takes hold of it may have it.
//  - Hush was broken into three shards, one in every age, each at the bottom of a pool of black water. They come up
//    only when the sun is gone. The first two can simply be picked up; the third, wherever it is, wants to know who
//    is holding it (the Trial of Silence), and then the three find each other.
// A gift tells its resting place K: whether it is still there, what stands on the prompt, what E does, how it looks.
import { THREE, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { buildDial, buildPool, buildShard } from '../world/gift_props.js';
import { owns } from './arms.js';
import { shards } from './arms_story.js';
import { Cinema } from './cinema.js';

const V = THREE.Vector3, PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a);

// ---------- the clock in the floor ----------
class Dial {
  static scene() { return buildDial(); }
  constructor(R, K) {
    this.R = R; this.K = K; this.app = R.app; this.up = 0; this.ang = 0; this.to = 0; this.sec = 0; this.n = 0;
    this.who = { id: 'dial', name: 'the long hand', verb: 'Look at', pos: K.world(0, 0, -0.5), at: K.world(0, 0, 1.9), cam: () => [K.world(1.1, 2.7, 3.7), K.world(0, 0.35, -0.2)] };
  }
  get awake() { return !!this.R.S.flags.vaultEye; }
  get taken() { return owns(this.R.S, 'secondhand'); }
  sync() { this.up = this.awake ? 1 : 0; for (const c of this.K.solid) c.off = !this.awake || this.taken; this.lay(); }
  // (no hum and no thread of light before it wakes)
  get quiet() { return this.up < 1; }
  // flat on its face (0): up into the air, once round over the hours, and down on its point (1)
  lay() {
    const K = this.K, u = this.up, lift = smooth(0, 0.3, u), tilt = smooth(0.42, 0.84, u), drop = smooth(0.86, 0.97, u) ** 2, y = lerp(lerp(0.13, 1.25, lift), 2.12, tilt) - drop * 0.4;
    K.H.p[0] = 0; K.H.p[1] = y; K.H.p[2] = 0; K.hold.position.set(0, y, 0); K.m.rotation.set(-PI / 2 - tilt * PI / 2, 0, 0); K.hold.rotation.set(0, -smooth(0.1, 0.8, u) * TAU - this.ang, 0);
    K.R.arm.rotation.y = -this.n * TAU / 12; K.ctx.awake = smooth(0.86, 1, u) * (this.lit ?? (K.taken ? 0 : 1)); K.beam.visible = u >= 1 && !K.taken; K.beam.position.y = 2.2; K.mid.copy(K.world(0, y - tilt * 0.5, 0));
  }
  update(dt, d) {
    const app = this.app, K = this.K; if (app.state === 'cine' && app.director && this.R.busy) return;
    if (this.awake && this.up < 1 && app.state === 'play') {
      if (!this.up) { app.bus.emit('dialWake', { at: K.at }); app.fx.ring('gold', K.at.x, K.at.y + 0.2, K.at.z, 1.7, 22, 0.5, { vy: 1.1 }); }
      const was = this.up; this.up = Math.min(1, this.up + dt / 2.7);
      if (was < 0.97 && this.up >= 0.97) { app.bus.emit('dialStand', { at: K.at }); app.cam.shake(0.3); app.fx.burst('gold', K.at.x, K.at.y + 0.2, K.at.z, 26, 3.4, { up: 1 }); for (const c of K.solid) c.off = false; app.hud.toast('The clock in the floor has begun to <b>tick</b>.', K.col); }
    }
    // (without its hand the clock goes dark again)
    this.lit = clamp((this.lit ?? (K.taken ? 0 : 1)) + (K.taken ? -dt / 4 : dt), 0, 1);
    // a step every second, a little too far and back again
    if (this.up >= 1 && !K.taken) { this.sec += dt; if (this.sec >= 1) { this.sec -= 1; this.to += TAU / 60; this.n++; if (d < 24 && app.state === 'play') app.bus.emit('dialTick', { at: K.mid, i: this.n }); } const e = clamp(this.sec * 6, 0, 1); this.ang = this.to - TAU / 60 * (1 - e) + Math.sin(e * PI) * 0.03; }
    this.lay();
  }
  near() { return !this.K.taken && this.K.d < 2.35 && (this.up === 0 || this.up >= 1); }
  prompt() { return (this.up >= 1 ? 'Take hold of' : 'Look at') + ' <b>the long hand</b>'; }
  use() { if (this.up >= 1) this.R.film(this.K); else this.app.dialogue.open(this.who); return true; }
  get mark() { return this.up >= 1 ? 'It ticks, and waits' : 'A clock without a tick'; }
  // while Sprig pulls: the hours light up one after another, faster and faster, and it turns the whole way round
  pull(t, FT) { const q = smooth(0.5, FT, t), n = Math.floor(q * q * 24); if (n !== this.pn) { this.pn = n; this.n = n; this.app.bus.emit('dialTick', { at: this.K.mid, i: n, vol: 0.8 }); } this.K.R.arm.rotation.y = -n * TAU / 12; this.K.hold.rotation.y = -this.ang - q * q * TAU; this.K.hold.position.y = this.K.H.p[1] + q * 0.26; }
}

// ---------- the pools ----------
const WAVES = {
  forest: [[['gloomling', 4]], [['thornback', 1], ['murkwisp', 2], ['gloomling', 1]], [['brute', 1], ['gloomling', 3]]],
  sky: [[['stormling', 4]], [['harrier', 2], ['stormling', 2]], [['shardling', 2], ['harrier', 1], ['stormling', 1]]],
  city: [[['drone', 4]], [['hound', 2], ['drone', 2]], [['sentinel', 1], ['drone', 3]]]
};
const WHISPER = ['…one third of a silence…', '…two thirds. It has begun to listen…'];

class Pool {
  static scene(E) { return buildPool(E.id); }
  static token() { return buildShard(); }
  constructor(R, K) {
    this.R = R; this.K = K; this.app = R.app; this.up = 0; this.wake = 0;
    this.who = { id: 'pool', name: 'the black water', verb: 'Look into', pos: K.world(0, 0.2, 0), at: K.world(0, 0, 2.9), cam: () => [K.world(1.25, 2.75, 3.5), K.world(0, 0.1, -0.35)] };
  }
  get flag() { return 'shard_' + this.K.era; }
  get taken() { return !!this.R.S.flags[this.flag] || owns(this.R.S, 'hush'); }
  get quiet() { return this.up < 0.9; }
  sync() { this.up = !this.taken && this.app.sky.night > 0.55 ? 1 : 0; this.wake = 0; this.lay(); }
  lay() { const K = this.K, y = K.R.hold.p[1] - (1 - smooth(0, 1, this.up)) * 2.1; K.hold.visible = this.up > 0.01 && !K.taken; K.hold.position.y += y - K.R.hold.p[1]; K.beam.visible = this.up > 0.9 && !K.taken; Object.assign(K.ctx, { night: this.app.sky.night, up: this.up, wake: this.wake }); }
  update(dt, d) {
    const app = this.app, K = this.K; if (this.film) return; const on = !K.taken && (app.sky.night > 0.55 || (this.R.trial && this.R.trial.K === K)), was = this.up;
    this.up = clamp(this.up + (on ? dt / 2.4 : -dt / 1.6), 0, 1); const moving = this.up > 0 && this.up < 1 ? 1 : 0; this.wake += (moving - this.wake) * Math.min(1, dt * 3);
    if (!was && this.up && d < 60 && app.state === 'play') app.bus.emit('shardRise', { at: K.at });
    if (moving && Math.random() < dt * 24) { const a = Math.random() * TAU, r = rand(0.1, 0.5), p = K.world(Math.cos(a) * r, 0.25, Math.sin(a) * r); app.fx.one('gloommote', p.x, p.y, p.z, 0, 1.4, 0, { life: 1.2 }); }
    this.lay();
  }
  near() { const K = this.K; return !(this.up > 0 && this.up < 1) && K.d < 3.75 && !(K.taken && this.R.S.flags['seen_' + this.flag]); }
  prompt() { return this.up >= 1 ? 'Reach for <b>the shard of night</b>' : 'Look into <b>the black water</b>'; }
  use() {
    if (this.up < 1) { if (this.K.taken) this.R.S.flags['seen_' + this.flag] = 1; this.app.dialogue.open(this.who); return true; }
    if (shards(this.app) >= 2) return false;                          // (the last one: a trial)
    this.lift(shards(this.app)); return true;
  }
  get mark() { return 'Stars in the middle of the day'; }
  get trial() {
    return { title: 'Trial of Silence', waves: WAVES[this.K.era], own: { kind: 'sweep', look: 'night', rest: 2.6, warn: 1.25, speed: 1.35, turns: 1.25, dmg: 16 }, first: '…so you are the one who picks things up. <b>Hold still. Let me see you.</b>', tip: 'A blade of shadow goes round like the hand of a clock. <b>Jump over it!</b>' };
  }
  // the first and the second shard: it comes over the water by itself, and lies down in Sprig's hands
  lift(n) {
    const R = this.R, app = this.app, S = R.S, K = this.K, P = app.player, w = K.world, st = K.R.stand, p = w(st[0], 0, st[1]), yaw = Math.atan2(K.at.x - p.x, K.at.z - p.z), hands = { h0: new V(), h1: new V(), lean: 0, twist: 0, bob: 0 }, from = new V(), to = new V(); let got = false;
    R.busy = this.film = true; P.place(p.x, p.z, yaw); const y = P.pos.y - K.s.y; from.copy(K.hold.position); to.set(st[0], y + 0.98, st[1] - 0.56);
    const take = () => {
      if (got) return; got = true; S.flags[this.flag] = 1; S.items.nightshard = (S.items.nightshard || 0) + 1; K.taken = K.ctx.taken = true; K.beam.visible = false; this.up = 0; const q = w(to.x, to.y, to.z);
      app.combat.sfx.flash(q.x, q.y, q.z, '#9a5cff', 3.4, 0.35); app.fx.burst('gloommote', q.x, q.y, q.z, 30, 3.2, { up: 0.8 }); app.combat.sfx.ring(p.x, P.pos.y + 0.1, p.z, { r: 5, color: '#9a5cff', life: 0.9, k: 2, width: 0.7 }); app.bus.emit('shardTake', { n: n + 1 });
    };
    new Cinema(app, {
      skipAfter: 0.8, mood: 'dark',
      // (from across the water, both of them in the picture; then close, from the other side)
      shots: [{ dur: 3.4, cam: (k) => { const h = K.hold.position, e = smooth(0, 1, k); return [w(lerp(-3.0, -2.2, e), y + lerp(1.0, 1.15, e), lerp(-0.9, 1.0, e)), w(h.x * 0.5, lerp(h.y, y + 0.9, 0.5), lerp(h.z, st[1], 0.5))]; } }, { dur: 2.1, from: [w(1.25, y + 1.35, st[1] - 1.75), w(0, y + 0.86, st[1] - 0.1)], to: [w(1.05, y + 1.3, st[1] - 1.6), w(0, y + 0.88, st[1] - 0.1)] }],
      captions: [{ at: 0.7, until: 3.3, text: WHISPER[n] || WHISPER[0], cls: 'whisper' }],
      events: [{ at: 0.15, fn: () => app.bus.emit('shardWhisper') }, { at: 3.4, fn: take, must: true }],
      update: (dt, t) => {
        P.vel.set(0, 0, 0); P.yaw = yaw; P.combatT = 0; const k = smooth(0.3, 1.5, t), q = smooth(0.7, 3.35, t), a = q * 5, r = Math.sin(q * PI) * 0.55;
        hands.h0.set(-0.17, lerp(0.7, 0.82, k), lerp(0.2, 0.52, k)); hands.h1.set(0.17, lerp(0.7, 0.82, k), lerp(0.2, 0.52, k)); if (got) { const u = smooth(3.4, 3.8, t); hands.h0.lerp(new V(-0.22, 0.74, 0.5), u); hands.h1.lerp(new V(0.22, 0.74, 0.5), u); K.hold.position.set(st[0], y + 0.98 + Math.sin(t * 3) * 0.02, st[1] - 0.56); K.hold.rotation.y += dt * 0.9; K.hold.scale.setScalar(lerp(0.62, 0.5, u) * (1 - smooth(5.15, 5.45, t))); if (K.m.userData.tick) K.m.userData.tick(dt, R.t, true); } hands.lean = 0.14 * k * (got ? 0.5 : 1); P.pose = hands; P.rig.root.rotation.set(0, yaw, 0);
        if (!got) { K.hold.position.set(lerp(from.x, to.x, q) + Math.sin(a) * r, lerp(from.y, to.y, q) + Math.sin(q * PI) * 0.25, lerp(from.z, to.z, q) + (Math.cos(a) - 1) * r * 0.5); K.hold.rotation.y += dt * (1 + q * 3); K.hold.scale.setScalar(lerp(1, 0.62, q)); if (K.m.userData.tick) K.m.userData.tick(dt, R.t, true); if (Math.random() < dt * 24) { const c = K.hold.getWorldPosition(new V()); app.fx.one('gloommote', c.x + rand(-0.2, 0.2), c.y + rand(-0.3, 0.3), c.z + rand(-0.2, 0.2), 0, 0.3, 0, { life: 1.4 }); } }
      },
      onEnd: () => {
        P.pose = null; R.busy = this.film = false; K.hold.visible = false; K.hold.scale.setScalar(1); app.hud.item('nightshard', 1); const Q = app.quests; if (Q.state('hush') === -1) setTimeout(() => { if (Q.state('hush') === -1) Q.start('hush'); }, 700); Q.refresh(); if (app.save) app.save();
      }
    }).start();
  }
  // the three of them: two come out of Sprig's bag, and they go round each other faster and faster until they are one
  pull(t, FT) {
    const R = this.R, K = this.K, app = this.app; if (!this.two) { this.two = [buildShard(), buildShard()]; for (const m of this.two) K.g.add(m); }
    const q = smooth(0.35, FT, t), a = q * q * 21, r = lerp(1.25, 0.02, q * q * q), y = K.R.hold.p[1] + q * 0.25, s = lerp(0.75, 0.55, q), at = (i) => [Math.cos(a + i * TAU / 3) * r, y + Math.sin(a * 0.7 + i * 2) * 0.12 * (1 - q), Math.sin(a + i * TAU / 3) * r]; const st = K.R.stand;
    K.hold.position.set(...at(0)); K.hold.scale.setScalar(s); this.two.forEach((m, i) => { const p = at(i + 1), k = smooth(0, 0.8, t); m.position.set(lerp(st[0], p[0], k), lerp(1.0, p[1], k), lerp(st[1] - 0.3, p[2], k)); m.rotation.y = a + i; m.scale.setScalar(s * k); m.userData.tick(1 / 60, R.t); }); K.hold.rotation.y = a;
    if (Math.random() < 0.5) app.fx.one('gloommote', K.mid.x + rand(-r, r), K.mid.y + rand(-0.3, 0.3), K.mid.z + rand(-r, r), 0, 0.4, 0, { life: 0.8 });
  }
  pulled() { const S = this.R.S; for (const m of this.two || []) m.removeFromParent(); this.two = null; this.K.hold.scale.setScalar(1); S.flags[this.flag] = 1; S.items.nightshard = 0; this.up = 0; this.K.beam.visible = false; }
}
export const GIFTS = { secondhand: Dial, hush: Pool };
