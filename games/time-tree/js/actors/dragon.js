// Riding Nimbus over the Sky Isles. H calls it: it comes out of the sky and lands beside Sprig; when Sprig is
// falling or gliding (or stands where no dragon can land) it swoops in and takes Sprig up in mid-air, and once
// they are friends it never lets Sprig fall into the clouds. E climbs on beside its wing (in front of its nose
// E strokes it instead), and E again gets off: in the air Sprig jumps, and Nimbus circles until Sprig is down.
// On the ground W/A/S/D walk (Shift runs) and Space leaps into the air. In the air it flies the way the camera
// looks: look down and it folds its wings and dives, faster and faster, look up and it climbs on that speed.
// Space beats upwards, C sinks and lands, Shift flies hard (its Breath, the blue bar), Q rolls round, and the
// left button blows a burst of cloud that throws Gloom creatures about. Without a key it hovers. With only the
// keyboard A and D turn it for good: the camera comes round behind it when the mouse lies still.
// It bumps off rock with a puff of cloud, skims ponds and the sea of clouds, and leaves when a guardian wakes.
import { THREE, clamp, lerp, damp, smooth, wrapAngle, rand, TAU } from '../core/engine.js';
import { Nimbus, NIMBUS, VOID } from './nimbus.js';
import { STAND } from './dragon_model.js';
import { NimbusTale } from '../game/nimbus_story.js';
import { Sunpearls } from '../game/sunpearls.js';
import { DragonRuns } from '../game/dragon_runs.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _d = new V(), _f = new V(), _q = new THREE.Quaternion(), UP = new V(0, 1, 0);
export const FLY = {
  cruise: 27, sprint: 45, slow: 12, dive: 74, turnSlow: 2.4, turnFast: 1.3, climb: 13, sink: 15, ceil: 900, lim: 170,
  breath: 100, sprintCost: 12, regen: 18, rollCost: 14, rollT: 0.75, puffCd: 0.95, puffR: 30, puffDmg: 34, seat: STAND + 0.75
};
const HELP_AIR = 'Look up and down to climb and dive · Space up · C down · Shift fast · Q roll · LMB cloud breath · E jump off';
const HELP_GROUND = 'Space take off · Shift run · E climb down';

// Thin white lines of wind that hang in the air and rush past the camera, more of them the faster it flies.
class Streaks {
  constructor(scene, n = 34) {
    const g = new THREE.CylinderGeometry(0.012, 0.012, 1, 3, 1, true); g.rotateX(Math.PI / 2); this.k = 0;
    this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), n); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 6; scene.add(this.m);
    this.n = n; this.L = []; for (let i = 0; i < n; i++) this.L.push({ p: new V(), t: 1, life: 1, len: 1, q: new THREE.Quaternion() }); this.o = new THREE.Object3D();
  }
  update(dt, cam, vel, k) {
    this.k = damp(this.k, k, 4, dt); const K = this.k, v = vel.length(); if (K < 0.02 || v < 5) { this.m.visible = false; return; } const d = _d.copy(vel).multiplyScalar(1 / v), o = this.o; this.m.visible = true; let c = 0;
    for (const s of this.L) { s.t += dt; if (s.t >= s.life) { if (Math.random() > K * 0.5) continue; const a = rand(0, TAU), r = rand(3, 15), f = rand(20, 62); s.t = 0; s.life = rand(0.5, 1); s.len = rand(1.5, 5) * (0.5 + K); _a.set(Math.sin(a) * r, Math.cos(a) * r, 0).applyQuaternion(cam.quaternion); s.p.copy(cam.position).addScaledVector(d, f).add(_a); s.q.setFromUnitVectors(_b.set(0, 0, 1), d); } o.position.copy(s.p); o.quaternion.copy(s.q); const e = Math.sin(s.t / s.life * Math.PI) * K; o.scale.set(e * 1.6, e * 1.6, s.len); o.updateMatrix(); this.m.setMatrixAt(c++, o.matrix); }
    this.m.count = c; this.m.instanceMatrix.needsUpdate = true;
  }
}

const NONE = { update() {}, enter() {}, mapMarks: () => [], mark: () => null, talker: () => null, laid: 0, bag: 0, found: 0 };   // (for a world without its hidden isles)

export class DragonRiding {
  constructor(app, era) {
    this.app = app; this.era = era; const n = this.n = new Nimbus(app, era, { coat: app.prog.coat });
    this.on = false; this.icon = 'dragon'; this.name = 'Nimbus'; this.breath = FLY.breath; this.wait = 0; this.winded = 0; this.t = 0;
    this.pit = 0; this.spd = 0; this.vUp = 0; this.push = 0; this.sideV = 0; this.take = 0; this.hop = null; this.rollT = -1; this.rollS = 1; this.puffT = -1; this.puffCd = 0; this.still = 0; this.airT = 0; this.bonkT = -9; this.farT = 0; this.joyT = 0; this.joy = 0;
    this.wind = new Streaks(era.scene);
    this.targets = [];                           // (things in the story that its breath can hit: {pos, r, hit(dir)})
    n.over = (k, x, dt) => this.overlay(k, x, dt);
    n.m.root.visible = false;
    this.auto = null;                            // (a film flies it: called instead of the rider's keys, see nimbus_story.js)
    this.pearls = era.hidden ? new Sunpearls(app, era, this) : NONE;   // the Sunpearls it can smell, the last two eggs and what hatches
    this.runs = era.hidden ? new DragonRuns(app, era, this) : NONE;    // three runs through wreaths of cloud, and the coats it can win
    this.tale = new NimbusTale(app, era, this);  // how Sprig finds it, and everything they have done together
  }
  // ---------- who can be ridden ----------
  get has() { return !!this.app.prog.flags.nimbus; }
  get ready() { return this.has || !!this.app.prog.flags.glimbond; }
  get mount() { const n = this.n; n.name = 'Nimbus'; n.verb = this.toTie() ? 'Tie a strip of red to' : this.atHead() ? 'Stroke' : 'Ride'; n.noMap = true; return this.has ? n : null; }
  get bar() { return this.breath / FLY.breath; }
  get tired() { return this.winded > 0; }
  get help() { return this.n.air ? HELP_AIR : HELP_GROUND; }
  busy() { const B = this.app.combat.boss; return !!(B && B.awake && B.state !== 'free'); }
  // in front of its nose: stroke it; along its side: climb on
  // (just called, or just stroked: then E means "off we go")
  atHead() { return !(this.rideT > 0) && this.nearHead(); }
  nearHead() { if (this.n.mood === 'sleep' || this.n.mood === 'lie') return false; const P = this.app.player, h = this.n.m.headWorld(_a); return Math.hypot(P.pos.x - h.x, P.pos.z - h.z) < 2.5; }
  canMount() {
    const n = this.n, P = this.app.player; if (!this.has || this.on || this.busy() || n.air || n.path || P.mode === 'ko' || P.mode === 'swim' || this.app.combat.act || this.petT > 0) return false;
    const c = Math.cos(n.yaw), s = Math.sin(n.yaw), dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z, lx = c * dx - s * dz, lz = s * dx + c * dz;
    return Math.abs(P.pos.y - n.pos.y) < 2.4 && (this.nearHead() || (Math.abs(lx) < 3.6 && lz > -3.4 && lz < 4.2));
  }
  // ---------- E: up on its back, or a hand on its nose ----------
  toTie() { const t = this.app.threads; return !!(t && t.ribbon && t.ribbon.wants()); }      // (a thread of time: game/ribbon.js)
  mountUp() { if (this.toTie()) this.app.threads.ribbon.tie(this); else if (this.atHead()) this.pet(); else this.getOn(false); }
  pet() {
    const app = this.app, P = app.player, n = this.n, h = n.m.headWorld(_a); this.petT = 2.7; this.rideT = 25; n.idleT = 0; n.mood = 'stand'; n.look = 'hero'; P.yaw = Math.atan2(h.x - P.pos.x, h.z - P.pos.z); P.vel.set(0, 0, 0); P.forceMode = 'pet';
    n.gesture('nuzzle'); app.bus.emit('dragonPet'); this.pets = (this.pets || 0) + 1;
  }
  getOn(air) {
    const app = this.app, P = app.player, n = this.n; if (this.on || !this.has) return; if (this.petT > 0) this.petEnd(); this.rideT = 0;
    this.on = true; P.ride = this; P.mounted = false; P.forceMode = 'dragon'; P.mode = 'ground'; if (app.combat.act) app.combat.end();
    this.hop = { t: 0, dur: air ? 0.32 : 0.6, from: P.pos.clone() }; Object.assign(n, { brain: null, path: null, look: null, mood: 'stand', g: null, state: 'ridden', steer: true, idleT: 0 });
    this.take = 0; this.rollT = -1; this.puffT = -1; this.still = 0; this.airT = 0; this.push = 0; this.sideV = 0;
    if (air) { n.air = true; this.spd = Math.max(16, n.spd || 0); this.vUp = 4; this.pit = 0.1; } else { this.spd = 0; n.voice('coo'); P.rig.flip = 1; }
    app.bus.emit('dragonMount', { air }); app.fx.burst('mist', P.pos.x, P.pos.y + 1, P.pos.z, 8, 2, { scale: 0.4 });
    if (!app.prog.flags.flewOnce) { app.prog.flags.flewOnce = 1; app.hud.toast('<b>Space</b> take off · in the air Nimbus flies where you <b>look</b> · <b>C</b> down · <b>Shift</b> fast · <b>Q</b> roll · <b>E</b> off', NIMBUS.color); }
  }
  // ---------- E: off (on the ground down its left side; in the air a jump, and it circles until Sprig is down) ----------
  dismount(quiet) {
    const app = this.app, P = app.player, n = this.n; if (!this.on) return; const c = Math.cos(n.yaw), s = Math.sin(n.yaw), g = n.floor(n.pos.x, n.pos.z), high = n.air && n.pos.y - g > 2.5;
    this.on = false; P.ride = null; P.forceMode = null; P.rideAnim = null; this.hop = null; this.rollT = -1; n.steer = false; this.joy = 0;
    P.rig.root.rotation.set(0, n.yaw, 0); P.yaw = n.yaw; P.tiltX = P.tiltZ = 0; if (app.cam) app.cam.extraFov = 0;
    if (!quiet || !high) {
      const side = high ? 0 : n.floor(n.pos.x + c * 3, n.pos.z - s * 3) > n.pos.y - 3 ? 1 : -1;
      P.vel.set(c * side * 5 + n.vel.x * (high ? 0.45 : 0.2), high ? 7.5 : 6, -s * side * 5 + n.vel.z * (high ? 0.45 : 0.2)); P.ground = false; P.mode = 'air'; P.jumps = 1; P.airT = 0;
    }
    if (high) this.escort(); else { if (n.air) n.touch(0.2); n.state = 'idle'; n.idleT = 0; n.spd = 0; this.remember(); }
    if (!quiet) app.bus.emit('dragonOff', { high });
  }
  thrown() { if (this.on) { this.dismount(true); this.app.player.vel.set(0, 0, 0); } }
  remember() { const p = this.n.pos; this.app.prog.nimbus = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), yaw: +this.n.yaw.toFixed(3) }; }
  // ---------- H ----------
  call() {
    const app = this.app, P = app.player, n = this.n;
    if (!this.has) { app.hud.toast('Glimmerhorn can\'t hear you here. He is in the <b>Magic Forest</b>, a thousand years from now.', '#ffe6a0'); app.bus.emit('nope'); return; }
    if (this.on || this.c || app.state !== 'play') return;
    if (this.busy()) { app.hud.toast('<b>Nimbus</b> can\'t come here while a guardian is awake', NIMBUS.color); app.bus.emit('nope'); return; }
    if (P.ground) P.cheerT = 0.7; app.bus.emit('dragonCall'); n.m.root.visible = true; this.rideT = 30;
    if (!P.ground && P.mode !== 'swim') { this.swoop(); return; }
    if (n.path && n.path.land && n.path.P[3].distanceTo(P.pos) < 16) return;       // (on its way already)
    // close by and on its feet: it comes on foot
    const d = n.pos.distanceTo(P.pos); if (!n.air && !n.path && d < 15 && Math.abs(P.pos.y - n.pos.y) < 2) { n.idleT = 0; n.mood = 'stand'; n.gesture('chirp'); this.onFoot(); return; }
    const cam = app.cam, f = cam.forward2(_f), spot = n.spotNear(P.pos, Math.atan2(f.x, f.z)); if (!spot) { this.swoop(); return; }
    // over Sprig's head out of the sky behind the camera, round, and down in front (or straight over when it is near)
    n.brain = null; const near = d < 130 && !(this.era.rockOut && this.blocked(n.pos, spot)), side = Math.random() < 0.5 ? 1 : -1;
    if (near) { if (!n.air) n.leap(); n.land(spot, { onEnd: () => this.arrived() }); }
    else { const from = new V(P.pos.x - f.x * 58 + f.z * side * 24, P.pos.y + 40, P.pos.z - f.z * 58 - f.x * side * 24); n.pos.copy(from); n.yaw = Math.atan2(spot.x - from.x, spot.z - from.z); n.vel.set(0, 0, 0); n.land(spot, { from, speed: 27, onEnd: () => this.arrived() }); }
  }
  // the last steps, right up to Sprig
  onFoot(wait = 0) {
    const n = this.n, P = this.app.player; let T = -wait; const own = n.brain = (dt) => {
      T += dt; n.look = 'hero'; const dd = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z), end = T > 6 || n.stuck || dd > 24 || Math.abs(P.pos.y - n.pos.y) > 2.2;
      if (T < 0 || end || dd < 4.8 || n.walkTo(dt, P.pos.x, P.pos.z, NIMBUS.trot, 4.6)) { if (T >= 0 && n.brain === own && (end || n.spd < 0.4)) n.brain = null; n.move(dt, null, 0); } n.groundPose(dt);
    };
  }
  arrived() { const n = this.n; n.idleT = 0; n.look = 'hero'; n.mood = 'stand'; n.gT = 2.5; this.onFoot(0.7); setTimeout(() => { if (!this.on && !n.air) n.gesture(Math.random() < 0.5 ? 'chirp' : 'proud'); }, 350); this.remember(); this.app.bus.emit('dragonArrive', { at: n.pos }); }
  // rock between two points?
  blocked(a, b) { for (let i = 1; i < 12; i++) { _d.lerpVectors(a, b, i / 12); _d.y += STAND + Math.sin(i / 12 * Math.PI) * 9; if (this.era.solidAt(_d.x, _d.y, _d.z)) return true; } return false; }
  // ---------- taken up in mid-air: in from behind and below, under Sprig, and away ----------
  swoop() {
    const app = this.app, P = app.player, n = this.n, f = app.cam.forward2(new V()), low = !P.ground, s = Math.random() < 0.5 ? 1 : -1, off = new V(-f.x * 40 + f.z * 11 * s, low ? -15 : 17, -f.z * 40 - f.x * 11 * s);
    if (this.era.solidAt && this.era.solidAt(P.pos.x + off.x, P.pos.y + off.y + STAND, P.pos.z + off.z)) off.y = 22;
    const yaw = Math.atan2(f.x, f.z); this.c = { t: 0, dur: low ? 1.05 : 1.5, off, yaw }; Object.assign(n, { path: null, g: null, look: null, air: true, state: 'swoop', yaw }); n.pos.copy(P.pos).add(off); n.vel.set(f.x * 30, 0, f.z * 30); n.voice('huff');
    n.brain = (dt) => {
      const C = this.c; if (!C) { n.brain = null; return; } C.t += dt; const k = clamp(C.t / C.dur, 0, 1), e = 1 - Math.pow(1 - k, 2.2), y0 = n.pos.y, fx = Math.sin(C.yaw), fz = Math.cos(C.yaw), dn = P.ground ? -0.5 : FLY.seat;
      n.pos.set(P.pos.x - fx * 1.35 + C.off.x * (1 - e), P.pos.y - dn + C.off.y * (1 - e) - Math.sin(k * Math.PI) * 2.5, P.pos.z - fz * 1.35 + C.off.z * (1 - e)); n.yaw = C.yaw; n.vel.set(fx * 32 * (1 - e * 0.4), (n.pos.y - y0) / Math.max(dt, 1e-3), fz * 32 * (1 - e * 0.4)); n.spd = 28;
      n.flightPose(dt, { spd: 30, pit: clamp(n.vel.y / 34, -0.7, 0.7), up: k > 0.6 ? 1 : 0, sprint: true });
      if (P.mode === 'ko') { this.c = null; this.escort(); return; }
      if (k >= 1) { this.c = null; n.brain = null; n.spd = 22; this.getOn(true); app.cam.shake(0.12); app.bus.emit('dragonCatch'); }
    };
  }
  // fallen off an island: it is there, and they burst out of the clouds together
  rescue() {
    const app = this.app, P = app.player, n = this.n; if (!this.has || this.busy() || this.on) return false; const fade = document.getElementById('fade'); P.falling = true; if (fade) { fade.style.background = '#f4fbff'; fade.style.opacity = 1; } app.bus.emit('dragonRescue');
    setTimeout(() => {
      P.falling = false; if (P.mode === 'ko' || app.state !== 'play') { if (fade) fade.style.opacity = 0; if (P.mode !== 'ko') P.place(P.safe.x, P.safe.z, P.safe.yaw || 0, P.safe.y); return; }
      // (the way out with the most open sky, near where the camera looks)
      const E = this.era, c0 = app.cam.yaw + Math.PI; let best = c0, bs = -1e9; for (let i = 0; i < 16; i++) { const a = c0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 16 * TAU; let free = 0; for (let d = 8; d <= 150; d += 8) { const y = Math.min(d * 0.95, 160); if (E.solidAt && (E.solidAt(P.pos.x + Math.sin(a) * d, y + 3, P.pos.z + Math.cos(a) * d) || E.solidAt(P.pos.x + Math.sin(a) * d, y + 12, P.pos.z + Math.cos(a) * d))) break; free = d; } const s = free - Math.abs(wrapAngle(a - c0)) * 12; if (s > bs) { bs = s; best = a; } }
      n.m.root.visible = true; n.place(P.pos.x, (E.seaY ?? 0) - 7, P.pos.z, best); this.c = null; P.pos.y = n.pos.y + FLY.seat; P.vel.set(0, 0, 0); this.getOn(true); this.hop = null; this.pit = 0.85; this.spd = 38; this.vUp = 6; app.cam.snap(P.pos, best + Math.PI); app.cam.pitch = 0.05;
      if (fade) { fade.style.opacity = 0; setTimeout(() => { fade.style.background = ''; }, 700); } this.burst = 0.9; app.hud.toast('<b>Nimbus</b> caught you!', NIMBUS.color); n.gesture('chirp');
    }, 520);
    return true;
  }
  // ---------- without a rider in the air: round and round Sprig, and down when Sprig is ----------
  escort() {
    const n = this.n, P = this.app.player; n.state = 'escort'; n.path = null; n.g = null; let a = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z), down = 0;
    n.brain = (dt) => {
      if (this.busy()) { this.away(dt); return; } a += dt * 0.55; _a.set(P.pos.x + Math.sin(a) * 13, P.pos.y + 5 + Math.sin(this.t * 0.8) * 1.5, P.pos.z + Math.cos(a) * 13); this.steerTo(dt, _a, 27);
      down = P.ground && P.mode !== 'ko' && !this.c ? down + dt : 0; if (down > 0.8) { down = 0; const s = n.spotNear(P.pos, a); if (s) { n.brain = null; n.land(s, { onEnd: () => this.arrived() }); } }
    };
  }
  // a guardian is awake: up and out of its ring
  away(dt) { const n = this.n, A = this.app.combat.boss && this.app.combat.boss.arena, d = _b.set(n.pos.x - (A ? A.x : 0), 0, n.pos.z - (A ? A.z : 0)); if (d.lengthSq() < 1) d.set(0, 0, 1); d.normalize(); this.steerTo(dt, _a.set((A ? A.x : n.pos.x) + d.x * ((A ? A.r : 40) + 45), n.floor(n.pos.x, n.pos.z, 900) + 50, (A ? A.z : n.pos.z) + d.z * ((A ? A.r : 40) + 45)), 26); }
  steerTo(dt, to, vmax) {
    const n = this.n, v = _b.subVectors(to, n.pos), d = v.length(); v.multiplyScalar(Math.min(vmax, d * 1.1) / (d || 1)); n.vel.lerp(v, 1 - Math.exp(-1.7 * dt)); n.pos.addScaledVector(n.vel, dt); const hz = Math.hypot(n.vel.x, n.vel.z), P = this.app.player.pos;
    const want = hz > 3 ? Math.atan2(n.vel.x, n.vel.z) : Math.atan2(P.x - n.pos.x, P.z - n.pos.z), tr = clamp(wrapAngle(want - n.yaw) * 2.6, -2, 2); n.yawRate = damp(n.yawRate, tr, 5, dt); n.yaw = wrapAngle(n.yaw + n.yawRate * dt); n.spd = hz; this.rock(dt, false);
    const g = n.floor(n.pos.x, n.pos.z); if (g > VOID && n.pos.y < g + 2) n.pos.y = damp(n.pos.y, g + 2, 6, dt); n.flightPose(dt, { spd: hz, pit: clamp(Math.atan2(n.vel.y, Math.max(6, hz)), -0.8, 0.8), yawRate: n.yawRate, hover: smooth(8, 3, hz) });
  }
  // ---------- every frame, ridden or not ----------
  update(dt) {
    this.tale.update(dt); this.pearls.update(dt); this.runs.update(dt);
    const app = this.app, P = app.player, n = this.n; this.t += dt; this.wait = Math.max(0, this.wait - dt); this.winded = Math.max(0, this.winded - dt); this.puffCd = Math.max(0, this.puffCd - dt); if (this.wait <= 0) this.breath = Math.min(FLY.breath, this.breath + FLY.regen * dt);
    P.flyK = damp(P.flyK || 0, this.on ? 1 : 0, this.on ? 2.2 : 3.5, dt); if (!this.on && P.flyK < 0.001) P.flyK = 0;
    if (this.rideT > 0) this.rideT -= dt;
    if (this.petT > 0) { this.petT -= dt; const h = n.m.headWorld(_a); if (Math.random() < dt * 5) app.fx.one('heal', h.x + rand(-0.6, 0.6), h.y + 0.6, h.z + rand(-0.6, 0.6), 0, 1.1, 0, { life: 1.2, col: [3, 1.3, 1.9] }); if (this.petT <= 0 || P.speed > 1.5 || app.combat.act) this.petEnd(); }
    if (this.on) { if (P.mode === 'ko') this.dismount(true); else if (this.busy()) this.dismount(); }
    if (!this.on && this.wind.m.visible) this.wind.update(dt, app.camera, n.vel, 0);
    if (this.on || !n.m.root.visible) return;                  // (ridden: drive() moves it, from the hero's update)
    if (this.busy() && !n.brain && !n.path) { const A = app.combat.boss.arena; if (A && Math.hypot(n.pos.x - A.x, n.pos.z - A.z) < A.r + 14) { if (!n.air) n.leap(); this.escort(); } }
    // (far away and nobody looking: no need to move every hair)
    const d = Math.hypot(n.pos.x - app.camera.position.x, n.pos.z - app.camera.position.z); if (d > 320 && !n.path && !n.brain) { this.farT += dt; if (this.farT < 0.25) return; dt = this.farT; this.farT = 0; }
    n.update(Math.min(dt, 0.25));
  }
  petEnd() { this.petT = 0; const P = this.app.player; if (P.forceMode === 'pet') P.forceMode = null; }
  // ---------- ridden (from the hero's update) ----------
  drive(dt, ctl, wish, wl) {
    const n = this.n; if (this.auto) { if (this.hop && (this.hop.t += dt) >= this.hop.dur) this.hop = null; this.auto(dt); n.finish(dt); n.effects(dt); this.wind.update(dt, this.app.camera, n.vel, n.air ? smooth(24, 52, n.vel.length()) : 0); this.seat(dt); return; }
    if (this.hop && (this.hop.t += dt) >= this.hop.dur) this.hop = null; if (this.hop) { ctl = false; wl = 0; }
    if (n.air) this.fly(dt, ctl, wish, wl); else this.walk(dt, ctl, wish, wl);
    this.puff(dt, ctl); n.finish(dt); n.effects(dt);
    this.wind.update(dt, this.app.camera, n.vel, n.air ? smooth(24, 52, this.spd) : 0);
    if (this.burst > 0) { this.burst -= dt; const f = n.fwd; for (let i = 0; i < 2; i++) n.puffs.add(n.pos.x + rand(-3, 3), n.pos.y + rand(0, 3), n.pos.z + rand(-3, 3), { vx: -f.x * 6 + rand(-4, 4), vy: rand(-8, 1), vz: -f.z * 6 + rand(-4, 4), r1: rand(0.8, 1.9), life: rand(0.9, 1.7) }); }
    this.seat(dt);
  }
  walk(dt, ctl, wish, wl) {
    const n = this.n, I = this.app.input; let yaw = null, want = 0; n.mood = 'stand';
    if (ctl && wl > 0.1) { yaw = Math.atan2(wish.x, wish.z); want = (I.held('ShiftLeft') ? NIMBUS.run : I.held('AltLeft') ? NIMBUS.walk : NIMBUS.trot) * Math.min(1, wl); }
    if (ctl && I.pressed('Space') && this.take <= 0) { this.take = 0.2; n.voice('huff'); }
    const y0 = n.pos.y, g = n.move(dt, yaw, want); n.groundPose(dt); if (this.hop) { n.k.h -= 0.95; n.k.neckY += 0.7; n.k.headP += 0.1; }
    if (this.take > 0) { this.take -= dt; n.k.h -= 0.9; n.k.spreadL = n.k.spreadR = 0.8; n.k.liftL = n.k.liftR = 0.9; n.k.neckP += 0.35; if (this.take <= 0) this.lift(false); }
    else if (g < y0 - 2.4) { n.pos.y = y0; this.lift(true); }       // (over an edge: it opens its wings)
    // standing about with a friend on its back
    this.still = want > 0 || this.hop ? 0 : this.still + dt; if (this.still > 6 && !n.g) { this.still = rand(-3, 1); n.gesture(['preen', 'tilt', 'chirp', 'sniff', 'nod', 'flutter'][Math.floor(Math.random() * 6)]); }
  }
  lift(edge) { const n = this.n; n.leap(); this.take = 0; this.airT = 0; this.vUp = edge ? 3 : 13; this.pit = edge ? 0 : 0.12; this.spd = Math.max(n.spd, edge ? 9 : 6); this.still = 0; if (!edge) this.app.cam.shake(0.1); }
  fly(dt, ctl, wish, wl) {
    const app = this.app, n = this.n, E = this.era, I = app.input, D = FLY, cam = app.cam, p = n.pos; this.airT += dt; let wy = null, wp = 0, want = 0, up = 0, sprint = false, fwd = 0;
    if (ctl) {
      fwd = wish.dot(cam.forward2(_f)); sprint = I.held('ShiftLeft') && this.winded <= 0 && this.breath > 0 && wl > 0.1; up = (I.held('Space') ? 1 : 0) - (I.held('KeyC') ? 1 : 0);
      if (wl > 0.1) { wy = Math.atan2(wish.x, wish.z); const lk = 0.2 - cam.pitch, q = Math.sign(lk) * Math.max(0, Math.abs(lk) - 0.09); wp = clamp(q * 1.3, -1.3, 0.95) * clamp(fwd, -0.25, 1); want = (sprint ? D.sprint : I.held('AltLeft') ? D.slow : D.cruise) * Math.min(1, wl); }
      if (I.pressed('KeyQ') && this.rollT < 0 && this.breath > 6) { this.rollT = 0; const sd = wish.x * cam.right2(_c).x + wish.z * _c.z; this.rollS = Math.abs(sd) > 0.25 ? Math.sign(sd) : (this.rollS || 1) * -1; this.breath = Math.max(0, this.breath - D.rollCost); this.wait = 0.6; this.sideV = this.rollS * (Math.abs(sd) > 0.25 ? 20 : 5); this.spd = Math.max(this.spd, Math.min(this.spd + 7, 58)); app.player.iframes = Math.max(app.player.iframes, 0.7); app.bus.emit('dragonRoll'); }
    }
    // the edge of the world: it turns round by itself
    const R = E.T.HALF + D.lim; if (Math.abs(p.x) > R || Math.abs(p.z) > R) { wy = Math.atan2(-p.x, -p.z); want = Math.max(want, D.cruise); if (!this.edgeT || this.t - this.edgeT > 12) { this.edgeT = this.t; app.hud.toast('<b>Nimbus</b> turns round: out there is nothing but sky', NIMBUS.color); n.voice('coo'); } }
    if (sprint) { this.breath = Math.max(0, this.breath - D.sprintCost * (app.player.rideK || 1) * dt); this.wait = 0.8; if (this.breath <= 0) { this.winded = 1.8; app.bus.emit('dragonWinded'); } if (!this.sprinting) app.bus.emit('dragonSprint'); } this.sprinting = sprint;
    // turning: tight when slow, wide when fast, and it takes a moment to lean into it
    const turn = lerp(D.turnSlow, D.turnFast, clamp(this.spd / D.cruise, 0, 1)) * (this.spd > 50 ? 0.85 : 1), df = wy === null ? 0 : wrapAngle(wy - n.yaw); n.yawRate = damp(n.yawRate, clamp(df * 2.4, -turn, turn), 5.5, dt); n.yaw = wrapAngle(n.yaw + n.yawRate * dt);
    this.pit = damp(this.pit, wp, wp < this.pit ? 2.6 : 2.2, dt);
    // speed: a dive gives it, a climb takes it, and it keeps it for a good while
    const dive = Math.max(0, -Math.sin(this.pit)), rise = Math.max(0, Math.sin(this.pit)), g = n.floor(p.x, p.z), over = p.y - g, land = g > VOID && (up < 0 || (wl <= 0.1 && this.still > 1.1 && over < 9)) && over < 9;
    if (wl > 0.1 && Math.abs(df) > 1.9) want *= 0.45; if (land) want = Math.min(want, wl > 0.1 ? 11 : 0); let to = want > 0 ? Math.min(D.dive, want + dive * 38) - rise * 7 : 0; to = Math.max(to, want > 0 ? 9 : 0);
    this.spd = damp(this.spd, to, to > this.spd ? (dive > 0.2 ? 0.95 : sprint ? 1.15 : 1.0) : land ? 1.8 : wl > 0.1 ? 0.42 : 1.15, dt); this.still = wl > 0.1 || up > 0 ? 0 : this.still + dt;
    // up and down: Space beats, C sinks, warm air carries, and near the ground it keeps clear by itself
    const li = E.liftAt ? E.liftAt(p.x, p.y + 2, p.z) || 0 : 0; this.vUp = damp(this.vUp, up > 0 ? D.climb : up < 0 ? -(over < 7 && g > VOID ? Math.max(3.2, over * 1.7) : D.sink) : land ? -3.4 : 0, up || land ? 3 : 2.2, dt);
    const S = Math.sin(n.yaw), C = Math.cos(n.yaw), a1 = n.floor(p.x + S * this.spd * 0.45, p.z + C * this.spd * 0.45, p.y + 7), hi = Math.max(g, a1 < p.y + 9 ? a1 : -1e9), need = hi > VOID && up >= 0 && !land && this.pit > -0.42 && this.airT > 0.5 ? hi + 1.9 + this.spd * 0.03 - p.y : -1; this.push = damp(this.push, need > 0 ? Math.min(20, need * 4.5) : 0, 7, dt);
    this.sideV = damp(this.sideV, 0, 2.4, dt); const h = Math.cos(this.pit) * this.spd, r = cam.right2(_c); n.vel.set(S * h - C * this.sideV, Math.sin(this.pit) * this.spd + this.vUp + this.push + li * 0.8, C * h + S * this.sideV);
    if (this.hop) n.vel.y = Math.max(n.vel.y, 2); if (p.y > D.ceil - 60 && n.vel.y > 0) n.vel.y *= clamp((D.ceil - p.y) / 60, 0, 1);
    p.addScaledVector(n.vel, dt); n.spd = Math.hypot(n.vel.x, n.vel.z); this.rock(dt, true);
    // down on the ground, or brushing over it; never under the sea of clouds
    const g2 = n.floor(p.x, p.z), sea = (E.seaY ?? -1e9) - 1.3;
    if (g2 > VOID && p.y <= g2 + 0.04 && n.vel.y <= 0.5 && this.airT > 0.3) { if (this.spd > 19 && up >= 0 && !land) { p.y = g2 + 0.04; this.push = Math.max(this.push, 7); this.pit = Math.max(this.pit, 0.02); this.brush(g2); } else { const hard = clamp(-n.vel.y / 22, 0.15, 1); n.touch(hard); n.spd = Math.min(this.spd, NIMBUS.run); this.spd = 0; this.vUp = 0; this.push = 0; this.pit = 0; this.still = 0; app.cam.shake(0.08 + hard * 0.2); return; } }
    else if (g2 > VOID && p.y < g2) p.y = damp(p.y, g2, 14, dt);
    if (p.y < sea + 2.5 && n.vel.y < 0 && g2 <= VOID) { this.pit = damp(this.pit, 0, 5, dt); this.vUp = Math.max(this.vUp, -2); } if (p.y < sea) { p.y = sea; this.pit = Math.max(this.pit, 0); }
    // the camera comes round behind when the mouse lies still
    if (ctl && wl > 0.1 && fwd > -0.4 && (cam.idle || 0) > 1.0 && this.spd > 5) cam.yaw += clamp(wrapAngle(n.yaw + Math.PI - cam.yaw), -1.2, 1.2) * dt * 1.15;
    // arms up: a long fast flight with nothing in the way
    this.joyT = this.spd > 30 && up === 0 && !land ? this.joyT + dt : 0; const j = dive > 0.5 || (this.joyT > 5 && this.joyT % 14 < 4.5) ? 1 : 0; if (j && !this.joyWas) app.bus.emit('dragonJoy'); this.joyWas = j; this.joy = damp(this.joy, j && this.rollT < 0 ? 1 : 0, 4, dt);
    n.flightPose(dt, { spd: this.spd, pit: clamp(this.pit + (this.vUp + this.push) * 0.012, -1.3, 1), yawRate: n.yawRate, hover: smooth(9, 3.5, this.spd) * (land ? 0.4 : 1), flare: land ? smooth(7.5, 2.5, over) : 0, up: up > 0 || this.push > 5 ? 1 : up, sprint, joy: this.joy * 0.6 });
  }
  // brushing over grass at full speed
  brush(g) { const n = this.n; if (this.t - (this.brT || 0) < 0.12) return; this.brT = this.t; this.app.fx.burst('leaf', n.pos.x, g + 0.3, n.pos.z, 4, 5, { up: 0.6 }); this.app.fx.burst('dust', n.pos.x, g + 0.2, n.pos.z, 4, 4, { up: 0.4 }); if (this.t - (this.brS || 0) > 0.35) { this.brS = this.t; this.app.bus.emit('dragonSkim', { grass: true, at: n.pos }); } }
  // rock, trunks and walls: out by the shortest way, and on along it
  rock(dt, ridden) {
    const n = this.n, E = this.era, S = Math.sin(n.yaw), C = Math.cos(n.yaw);
    if (E.rockOut) for (const [off, h, r] of [[0, 2.4, 1.9], [3.3, 2.7, 1.1], [-2.6, 2.4, 0.9]]) { const o = E.rockOut(n.pos.x + S * off, n.pos.y + h, n.pos.z + C * off, r, _d); if (!o) continue; n.pos.add(o); const l = o.length() || 1; o.multiplyScalar(1 / l); if (ridden) this.deflect(o, dt); else { const vn = n.vel.dot(o); if (vn < 0) n.vel.addScaledVector(o, -vn); } }
    const x = n.pos.x, z = n.pos.z; if (n.bodyOut(1.5) > 0.001 && ridden) { _d.set(n.pos.x - x, 0, n.pos.z - z); if (_d.lengthSq() > 1e-6) this.deflect(_d.normalize(), dt); }
  }
  deflect(o, dt) {
    const n = this.n, v = n.vel, vn = v.dot(o); if (vn >= 0) return; v.addScaledVector(o, -vn); const hz = Math.hypot(v.x, v.z), loss = clamp(-vn / Math.max(8, this.spd), 0, 1);
    if (Math.abs(o.y) < 0.75 && hz > 1.5) n.yaw = wrapAngle(n.yaw + wrapAngle(Math.atan2(v.x, v.z) - n.yaw) * Math.min(1, dt * 8)); if (o.y < -0.5) { this.pit = Math.min(this.pit, 0); this.vUp = Math.min(this.vUp, 0); } if (o.y > 0.5) this.pit = Math.max(this.pit, 0);
    this.spd *= 1 - loss * (o.y > 0.5 ? 0.1 : 0.6); this.sideV *= 0.5;
    if (vn < -13 && this.t - this.bonkT > 0.6) { this.bonkT = this.t; const app = this.app, h = clamp(-vn / 45, 0, 1), P = app.player; for (let i = 0; i < 14; i++) n.puffs.add(n.pos.x - o.x * 2 + rand(-1, 1), n.pos.y + STAND + rand(-1, 1), n.pos.z - o.z * 2 + rand(-1, 1), { vx: o.x * rand(2, 10) + rand(-4, 4), vy: o.y * 6 + rand(-2, 5), vz: o.z * rand(2, 10) + rand(-4, 4), r1: rand(0.4, 1.0), life: rand(0.7, 1.3) }); app.cam.shake(0.2 + h * 0.35); app.bus.emit('dragonBonk', { hard: h, at: n.pos }); P.rig.kick(-0.3); n.gesture('start'); }
  }
  // ---------- a burst of cloud ----------
  puff(dt, ctl) {
    const app = this.app, n = this.n, cam = app.cam; if (ctl && app.input.mhit[0] && this.puffCd <= 0 && this.puffT < 0) { this.puffT = 0; this.puffCd = FLY.puffCd; this.puffed = false; this.mark = this.seek(); app.bus.emit('dragonBreath', { at: n.pos }); }
    if (this.puffT < 0) return; this.puffT += dt; const t = this.puffT, m = n.m.mouth(_a), d = this.aim(_b); if (t > 0.72) { this.puffT = -1; return; }
    if (t > 0.12 && t < 0.42) { this.puffN = (this.puffN || 0) + dt * 62; for (; this.puffN > 1; this.puffN--) { const w = 3.4, v = rand(46, 66); n.puffs.add(m.x + d.x * 0.6, m.y + d.y * 0.6, m.z + d.z * 0.6, { vx: d.x * v + rand(-w, w) + n.vel.x, vy: d.y * v + rand(-w, w) + n.vel.y * 0.7, vz: d.z * v + rand(-w, w) + n.vel.z, r0: 0.25, r1: rand(0.9, 2.1), life: rand(0.5, 0.95), drag: 2.0, up: 1.5 }); if (Math.random() < 0.6) app.fx.one('star', m.x, m.y, m.z, d.x * 40 + rand(-6, 6) + n.vel.x, d.y * 40 + rand(-6, 6), d.z * 40 + rand(-6, 6) + n.vel.z, { life: 0.7, col: [1.3, 2.4, 3.2] }); } }
    if (t > 0.2 && !this.puffed) {
      this.puffed = true; let hits = 0; const C = app.combat, reach = (q, r) => { const x = q.x - m.x, y = q.y - m.y, z = q.z - m.z, l = Math.hypot(x, y, z), f = x * d.x + y * d.y + z * d.z; if (f < -1 || l > FLY.puffR + r) return false; return Math.sqrt(Math.max(0, l * l - f * f)) < 2.2 + f * 0.2 + r; };
      for (const e of C.enemies) { if (!e.alive || e.state === 'dying' || !reach(_c.set(e.pos.x, e.pos.y + (e.top || 2) * 0.5, e.pos.z), e.r || 0.6)) continue; this.hitFoe(e, FLY.puffDmg, d.x, d.z); hits++; }
      for (const T of this.targets) if (reach(T.pos, T.r || 1)) { T.hit(d); hits++; } app.cam.shake(hits ? 0.16 : 0.05);
    }
  }
  // where the breath goes: where the camera looks, as far as its neck turns
  aim(out) {
    const n = this.n, q = this.mark, f = n.fwd; if (q && this.puffT >= 0) { n.m.mouth(_f); const e = q.e; if (q.T) out.copy(q.T.pos).sub(_f); else out.set(e.pos.x, e.pos.y + (e.top || 2) * 0.5, e.pos.z).sub(_f); if (Math.abs(wrapAngle(Math.atan2(out.x, out.z) - n.yaw)) < 1.7) return out.normalize(); }
    this.app.cam.dir(out); out.y += 0.06; const y = wrapAngle(Math.atan2(out.x, out.z) - n.yaw); if (Math.abs(y) > 1.5) out.set(f.x, -0.12, f.z); return out.normalize();
  }
  // the nearest thing to the middle of the picture that the breath can reach
  seek() {
    const n = this.n, m = n.m.mouth(_f), c = this.app.cam.dir(_c); let best = null, bs = 0.8; const look = (x, y, z, o) => { const l = Math.hypot(x - m.x, y - m.y, z - m.z); if (l > FLY.puffR - 2) return; const k = ((x - m.x) * c.x + (y - m.y) * c.y + (z - m.z) * c.z) / (l || 1) - l * 0.002; if (k > bs) { bs = k; best = o; } };
    for (const e of this.app.combat.enemies) if (e.alive && e.state !== 'dying') look(e.pos.x, e.pos.y + (e.top || 2) * 0.5, e.pos.z, { e }); for (const T of this.targets) look(T.pos.x, T.pos.y, T.pos.z, { T }); return best;
  }
  hitFoe(e, dmg, dx, dz) {
    const app = this.app, C = app.combat, l = Math.hypot(dx, dz) || 1, dir = _c.set(dx / l, 0, dz / l); dmg = Math.max(1, Math.round(dmg * (app.player.dmgK || 1) * rand(0.92, 1.08))); if (!e.hit(dmg, dir, { knock: 15, launch: 8, stagger: 1, element: 'air' })) return;
    const x = e.pos.x, y = e.pos.y + (e.top || 2) * 0.5, z = e.pos.z; app.fx.burst('mist', x, y, z, 6, 4, { scale: 0.5 }); app.fx.burst('star', x, y, z, 8, 6, { col: [1.6, 2.6, 3.2] }); if (C.num) C.num(_d.set(x, y + 0.5, z), String(dmg), 'big'); app.bus.emit('hit', { dmg, big: true, kind: e.kind, steed: true });
  }
  // quick movements on top of the pose: the roll, the breath
  overlay(k, x, dt) {
    if (this.rollT >= 0) { this.rollT += dt; const p = this.rollT / FLY.rollT; if (p >= 1) this.rollT = -1; else { const e = p * p * (3 - 2 * p); x.roll = this.rollS * e * TAU; k.spreadL = k.spreadR = 0.45; k.liftL = k.liftR = -0.1; k.flap = 0; } }
    if (this.puffT >= 0) { const t = this.puffT, e = t < 0.12 ? -t / 0.12 * 0.5 : Math.sin(clamp((t - 0.12) / 0.55, 0, 1) * Math.PI), y = clamp(wrapAngle(Math.atan2(this.aim(_b).x, _b.z) - this.n.yaw), -1.4, 1.4); k.jaw = Math.max(0, e) * 1.15; k.neckP += e * 0.3; k.puff = 1 + (t < 0.12 ? 0.16 : 0); k.shine = 1; k.neckY += y * 0.6; k.headY += y * 0.35; k.headP += clamp(-_b.y, -0.6, 0.9) * 0.6; }
  }
  // ---------- Sprig between the wings ----------
  seat(dt) {
    const app = this.app, P = app.player, n = this.n, a = n.m.a; n.m.seat(_a, _q); _a.addScaledVector(_b.copy(UP).applyQuaternion(_q), -0.24);
    if (this.hop) { const k = clamp(this.hop.t / this.hop.dur, 0, 1), e = k * k * (3 - 2 * k); P.pos.lerpVectors(this.hop.from, _a, e); P.pos.y += Math.sin(k * Math.PI) * 1.5; } else P.pos.copy(_a);
    P.yaw = n.yaw; P.vel.copy(n.vel); P.ground = true; P.sprinting = false; P.turnRate = n.yawRate; P.airT = 0; P.mode = 'ground'; P.tiltX = P.tiltZ = 0; const fast = clamp((this.spd - 22) / 46, 0, 1);
    P.rideAnim = { dragon: 1, lean: n.air ? clamp(fast * 0.9 + Math.max(0, -this.pit) * 0.5, 0, 1) : clamp(n.spd / 14, 0, 0.6), rear: n.air ? clamp(this.pit, 0, 1) : 0, bank: clamp(a.roll, -0.8, 0.8) * (this.rollT >= 0 ? 0 : 1), joy: this.joy, flap: Math.sin(n.m.ph) * a.flap, hop: this.hop ? 1 : 0, gait: n.air ? 0 : clamp(n.spd / 10, 0, 1) };
    app.cam.extraFov = damp(app.cam.extraFov || 0, n.air ? fast * 17 + (this.sprinting ? 3 : 0) : 0, 3, dt); P.flyFast = fast; P.finish(dt, 0); if (!this.hop) P.rig.root.quaternion.copy(_q);
  }
  // ---------- for the map ----------
  mapMarks() { const n = this.n; return this.has && !this.on ? [{ kind: 'dragon', x: n.pos.x, z: n.pos.z, r: 11, name: 'Nimbus', sub: 'Press H to call it' }, ...this.pearls.mapMarks(), ...this.runs.mapMarks()] : [...this.pearls.mapMarks(), ...this.runs.mapMarks()]; }
  // each time Sprig arrives in the Sky Isles (and at a new game)
  enter() {
    this.tale.enter(); this.pearls.enter(); this.runs.enter(); if (this.on) return; const S = this.app.prog, n = this.n; n.friend = this.has; n.m.coat(S.coat || 'dawn'); this.c = null; if (this.petT > 0) this.petEnd();
    if (this.has) { n.m.root.visible = true; n.brain = null; n.path = null; n.air = false; n.state = 'idle'; const s = S.nimbus; if (s) n.place(s.x, s.y, s.z, s.yaw || 0); else if (this.home) n.place(this.home.x, this.home.y, this.home.z, this.home.yaw || 0); n.idleT = 20; const g = n.floor(n.pos.x, n.pos.z, n.pos.y + 2); if (g > VOID) n.pos.y = g; n.finish(0.016); }
  }
}
