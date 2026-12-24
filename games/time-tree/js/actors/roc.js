// Mournwing, the Storm that Weeps: the boss of the Sky Isles (roc_model.js), in the crown of black spires on top of
// Stormcrown (world/stormnest.js). The storm was never weather, it was her. While the harps are silent her shadow
// circles in the storm clouds; when the fifth harp sings she sinks into her nest and weeps. Step into the crown and
// she wakes: a wall of wind closes round the floor.
//   1  she pecks (her beak sticks in the ground: strike), slaps with a wing, beats up gusts of wind (jump them),
//      dives with her talons (get out of the ring; if she misses, they are stuck for a while), and shakes loose a
//      rain of feathers as long as spears. A feather that stands in the ground can be struck back at her, and that
//      brings her down even out of the air.
//   2  (below two thirds) three pecks in a row, a low flight across the whole crown, tears that fall as lightning, and
//      lightning that leaps from feather to feather.
//   3  (below a third) the eye of the storm: she hangs over the middle of the crown, and only inside one drifting
//      circle is it calm. Then she falls to the ground, spent.
// Beaten, Sprig pulls the thorn out of her breast, and her own colours come back: Halcyon, the first kingfisher.
import { THREE, U, GLSL_COMMON, worldMat, glowMat, merge, tint, clamp, lerp, damp, dampAngle, wrapAngle, smooth, TAU, rand } from '../core/engine.js';
import { RocModel } from './roc_model.js';
import { Enemy } from './enemies.js';
import { Cinema, titleCard } from '../game/cinema.js';
import { ringMat, stripMat } from './boss_marks.js';

const V = THREE.Vector3, PI = Math.PI, _a = new V(), _b = new V(), _c = new V(), _d = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), _e = new THREE.Euler(), UP = new V(0, 1, 0);
const HP = 4400, POISE = 420, HERO_R = 32.4, BOSS_R = 25, BODY_R = 1.9, WAKE_R = 29, SKY = 13, CIRCLE = 24;
const ATTACK = { peck: 22, slap: 20, gust: 13, dive: 28, feather: 12, chain: 15, sweep: 24, tear: 17, eye: 8, wall: 6 };
const VIOLET = '#b98aff', WARN = '#ff9a4e';   // (warnings are warm: the floor is violet, and the calm circle is sea green)
// when a blow does more: she is stuck, spent, broken
const OPEN = { peckStuck: 1.15, tired: 1.12, stuck: 1.3, stagger: 1.35, spent: 1.4 };
const FIGHT = new Set(['stalk', 'peckWind', 'peck', 'peckStuck', 'slapWind', 'slap', 'tired', 'gustWind', 'gust', 'rise', 'circle', 'dive', 'stuck', 'sweepOut', 'sweep', 'landIn', 'featherWind', 'feathers', 'weepWind', 'weep', 'eyeUp', 'eye', 'fallDown', 'spent', 'stagger', 'cry']);
// how she stands when nothing else is asked of her
const STAND = { spreadL: 0, spreadR: 0, liftL: 0.12, liftR: 0.12, sweepL: 0, sweepR: 0, twistL: 0, twistR: 0, curlL: 0, curlR: 0, flap: 0, pitch: -0.3, roll: 0, yaw: 0, crouch: 0, lie: 0, air: 0, talon: 0, bob: 1, neckP: 0, neckY: 0, headP: 0, headY: 0, headR: 0, jaw: 0, crest: 0.25, fan: 0.15, tailP: 0, mane: 0.35, zap: 0, brow: -0.5, sleepy: 0, grip: 0 };

// a crescent of wind running over the floor: streaks, thick at the foot
const GUST_FS = `uniform float a; uniform float t; varying vec2 vU; ${GLSL_COMMON}
  void main(){ float n = tt_noise(vec2(vU.x * 26., vU.y * 2.5 - t * 9.)) * 0.6 + tt_noise(vec2(vU.x * 60. + 7., vU.y * 5. - t * 14.)) * 0.4;
    float k = (0.35 + smoothstep(0.35, 0.8, n)) * (1. - smoothstep(0.35, 1., vU.y + (n - 0.5) * 0.5)) * smoothstep(0., 0.1, vU.x) * (1. - smoothstep(0.9, 1., vU.x));
    gl_FragColor = vec4(mix(vec3(0.55, 0.5, 0.95), vec3(1.25, 1.2, 1.6), n), clamp(k * a, 0., 1.)); }`;
// the eye of the storm seen from above: everything turns, except inside one circle
const EYE_FS = `uniform float a; uniform float t; uniform vec2 at; uniform float r; varying vec2 vP; ${GLSL_COMMON}
  void main(){ vec2 q = vP - at; float d = length(q), D = length(vP), an = atan(vP.y, vP.x); vec2 w = vec2(cos(an + t * 1.7 - log(D + 2.) * 1.6), sin(an + t * 1.7 - log(D + 2.) * 1.6));
    float n = tt_noise(w * 9. + D * 0.05) * 0.6 + tt_noise(w * 23. + 4.) * 0.4, out1 = smoothstep(r - 0.25, r + 0.9, d) * (1. - smoothstep(31., 34., D));
    float rim = 1. - smoothstep(0., 0.28, abs(d - r)), pulse = 0.75 + 0.25 * sin(t * 6.);
    vec3 c = mix(vec3(0.12, 0.07, 0.26), vec3(0.62, 0.5, 1.05), smoothstep(0.35, 0.85, n)); float k = out1 * (0.34 + 0.5 * smoothstep(0.4, 0.85, n));
    gl_FragColor = vec4(mix(c, vec3(0.5, 1.7, 1.45) * pulse, rim), clamp(max(k, rim * 0.9), 0., 1.) * a); }`;
const FLAT = 'varying vec2 vP; varying vec2 vU; void main(){ vP = position.xz; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const SHADE_FS = 'uniform float a; varying vec2 vP; void main(){ float d = length(vP * vec2(1., 1.7)); gl_FragColor = vec4(0.03, 0.02, 0.07, a * (1. - smoothstep(0.15, 1., d))); }';
const flatMat = (fs, u, o = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: FLAT, fragmentShader: fs, uniforms: Object.assign({}, U, u), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }, o));

// a fallen feather: as tall as Sprig and half as much again, dark, with a shaft of light
function spearGeos() {
  const n = 9, L = 2.3, pos = [], col = [], idx = [], dark = new THREE.Color('#2a2052'), edge = new THREE.Color('#8d74e0'), c = new THREE.Color();
  for (let i = 0; i <= n; i++) { const t = i / n, w = 0.27 * Math.pow(Math.sin(Math.min(1, t * 1.02 + 0.05) * PI * 0.94), 0.65) * (t < 0.16 ? t / 0.16 : 1); for (const s of [-1, 0, 1]) { pos.push(s * w * (i % 2 ? 1 : 0.9), t * L, s ? 0.05 : 0); c.copy(dark).lerp(edge, Math.abs(s) * (0.25 + 0.75 * t)); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const a = i * 3 + s; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const vane = new THREE.BufferGeometry(); vane.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); vane.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); vane.setIndex(idx); vane.computeVertexNormals();
  return [vane, merge([tint(new THREE.CylinderGeometry(0.012, 0.045, L * 0.96, 5).translate(0, L * 0.48, 0.01), '#ffffff')])];
}
const NF = 26;

export class Roc {
  constructor(app, era) {
    this.app = app; this.era = era; const N = this.nest = era.stormnest, sc = era.scene;
    this.c = N.c; this.gy = N.gy; this.id = 'mournwing'; this.name = 'MOURNWING'; this.title = 'The Storm that Weeps'; this.kind = 'boss';
    this.maxHp = this.hp = HP; this.r = BODY_R; this.top = 5; this.K = { dmg: ATTACK.feather, name: 'Mournwing', elite: true };
    this.pos = new V(N.seat.x, this.gy, N.seat.z); this.vel = new V(); this.alt = N.seat.y - this.gy; this.yaw = N.seat.face; this.aimAt = new V();
    this.state = 'storm'; this.st = 0; this.t = rand(0, 50); this.alive = true; this.awake = false; this.phase = 1; this.cool = 2; this.poise = POISE; this.last = ''; this.fights = 0; this.hurtK = 0; this.lastEye = -99; this.landed = 0;
    this.m = new RocModel(); sc.add(this.m.root); this.w = Object.assign({}, STAND);
    // what Sprig's weapon meets: her body, and her head while it is down
    const proxy = (r, top, via) => ({ kind: 'boss', alive: true, state: '', pos: new V(), r, top, K: this.K, hit: (d, dir, o) => this.hit(d, dir, o, via), t: 0 });
    this.proxy = proxy(2.15, 5, 'body'); this.headProxy = proxy(1.15, 2.2, 'head');
    // the marks on the floor
    const plane = (s) => new THREE.PlaneGeometry(s, s).rotateX(-PI / 2), add = (g, m) => { const o = new THREE.Mesh(g, m); o.visible = false; o.frustumCulled = false; sc.add(o); return o; };
    this.ringGeo = plane(2); this.mark = add(this.ringGeo, ringMat(WARN));
    const sg = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, -0.5); this.strip = add(sg, stripMat(WARN));
    this.shade = add(plane(2), flatMat(SHADE_FS, { a: { value: 0 } })); this.shade.renderOrder = 1;
    this.eyeDisc = add(plane(68), flatMat(EYE_FS, { a: { value: 0 }, t: { value: 0 }, at: { value: new THREE.Vector2() }, r: { value: 6 } })); this.eyeDisc.renderOrder = 2;
    this.gustGeo = new Map(); this.waves = []; this.tears = []; this.spears = []; this.links = []; this.zapT = 0;
    const [vane, shaft] = spearGeos(), im = (g, m) => { const o = new THREE.InstancedMesh(g, m, NF); o.frustumCulled = false; o.count = 0; sc.add(o); return o; };
    this.vanes = im(vane, worldMat({ vc: true, double: true, wrap: 0.6, rim: 0.9, emissive: '#4a2f9a', ei: 0.35 })); this.vanes.castShadow = true; this.shafts = im(shaft, this.shaftMat = glowMat(VIOLET, { k: 2.2 }));
    this.linkGeo = new THREE.BoxGeometry(0.12, 0.05, 1).translate(0, 0, 0.5);
    this.sync();
  }
  get freed() { return !!this.app.prog.flags.roc; }
  // the wall of wind, for the camera (it stays inside while it stands)
  get arena() { return this.nest.wallK > 0.3 ? (this._arena || (this._arena = { x: this.c.x, z: this.c.z, r: HERO_R + 1 })) : null; }
  // she has come down to her nest: the fifth harp sings, and she still weeps
  get stirring() { return !this.freed && !!(this.app.eras.sky && this.app.eras.sky.sys && this.app.eras.sky.sys.restore.healed('harpstorm')); }
  get flying() { return this.alt > 3.2; }

  // ---------- where she is when nobody fights her ----------
  sync() {
    this.clearAttack(); this.nest.setWall(false, true); if (this.app.combat && this.app.combat.boss === this) this.app.combat.boss = null; this.awake = false; this.alive = true; this.fights = 0;
    if (this.freed) this.setFree(); else if (this.stirring) this.sleep(); else this.toStorm();
    if (this.nest.kite) this.nest.kite.visible = !this.app.prog.flags.lioKite;   // (Lio's kite, until it goes home)
    this.ease(99, 1); this.place(0);
  }
  toStorm() { this.go('storm'); this.m.setPure(0); this.nest.setPure(0); this.nest.rainWant = 0; this.look(0); this.fa = 1; }
  look(pure) { this.name = pure ? 'HALCYON' : 'MOURNWING'; this.title = pure ? 'The First Kingfisher' : 'The Storm that Weeps'; this.m.a.thorn = pure ? 0 : 1; }
  seat() { const s = this.nest.seat; this.pos.set(s.x, this.gy, s.z); this.alt = s.y - this.gy; this.yaw = s.face; this.vel.set(0, 0, 0); }
  sleep() {
    this.look(0); this.go('dormant'); this.awake = false; this.alive = true; this.hp = this.maxHp; this.phase = 1; this.poise = POISE; this.seat(); this.m.root.visible = true; this.m.setPure(0); this.nest.setPure(0);
    this.nest.setWall(false); this.nest.rainWant = 1; this.clearAttack(); this.grief(false); if (this.app.combat.boss === this) this.app.combat.boss = null; this.app.hud.boss(null);
  }
  setFree() {
    this.look(1); this.go('free'); this.where = 'perch'; this.awake = false; this.alive = true; this.seat(); this.m.root.visible = true; this.m.setPure(1); this.nest.setPure(1); this.nest.setWall(false); this.nest.rainWant = 0; this.grief(false); this.loopT = rand(30, 60);
    if (this.app.combat.boss === this) this.app.combat.boss = null;
  }
  // while she fights, the storm comes back over the whole island (harps.js asks)
  grief(on) { const H = this.app.eras.sky && this.app.eras.sky.sys && this.app.eras.sky.sys.restore; if (H) H.grief = on ? 1 : 0; }
  go(s) { this.state = s; this.st = 0; this.did = false; this.n = 0; }

  // ---------- waking ----------
  wake() {
    const app = this.app, P = app.player, F = app.prog.flags; this.fights++; this.hp = this.maxHp; this.phase = 1; this.poise = POISE; this.seat(); this.awake = true; this.lastEye = this.t; this.landed = this.t; app.combat.boss = this; P.vel.set(0, 0, 0);
    app.bus.emit('bossWake', { id: this.id }); const Q = app.quests; if (Q && !this.freed) { if (Q.state('roc') === -1) Q.start('roc'); if (Q.on('roc', 'cry')) Q.advance('roc', 'cry'); }
    const to = this.spotNear(P.pos, 12);
    if (this.fights > 1 || F.rocMet) {
      // she knows Sprig: no film, she rises with a scream and comes down
      this.go('rear'); this.to = to; this.nest.setWall(true); this.grief(true); app.bus.emit('rocCry', { at: this.pos }); app.bus.emit('rocWall'); app.bus.emit('bossStart', { id: this.id }); titleCard('THE STORM THAT WEEPS', 'MOURNWING', '', 2600); return;
    }
    this.go('film'); const s = this.nest.seat, f = new V(Math.sin(s.face), 0, Math.cos(s.face)), side = new V(f.z, 0, -f.x), at = (d, o, y) => new V(s.x + f.x * d + side.x * o, this.gy + y, s.z + f.z * d + side.z * o), head = () => this.m.headWorld(new V()), eye = () => this.m.eyeWorld(1, new V());
    const toN = Math.atan2(s.x - P.pos.x, s.z - P.pos.z), q = new V(Math.cos(toN), 0, -Math.sin(toN)); this.film = 'weep';
    new Cinema(app, {
      mood: 'dark', skipAfter: 1.5,
      shots: [
        { dur: 3.0, blendIn: 0.8, cam: (k) => [new V(P.pos.x - Math.sin(toN) * (5.5 - k) + q.x * 1.7, P.pos.y + 2.1 + k * 0.5, P.pos.z - Math.cos(toN) * (5.5 - k) + q.z * 1.7), at(0, 0, 4.4)] },
        { dur: 2.7, fov: 44, cam: (k) => [at(12.5 - k * 1.6, 6.5 - k * 2.4, 4.7 - k * 0.7), head().add(new V(0, -0.8, 0))] },
        { dur: 1.9, fov: 34, cam: (k) => { const e = eye(); return [e.clone().addScaledVector(side, 4.4 - k * 0.8).addScaledVector(f, 2.1).add(new V(0, 0.3, 0)), e]; } },
        { dur: 3.2, fov: 58, cam: (k) => [at(19 + k * 2, -3.5 + k * 1.5, 1.7 + k * 0.5), at(0, 0, 6.2)] },
        { dur: 2.3, fov: 56, cam: (k) => { const b = this.pos, y = Math.atan2(b.x - P.pos.x, b.z - P.pos.z); return [new V(P.pos.x - Math.sin(toN) * 7.5 + q.x * 1.2, P.pos.y + 2.7, P.pos.z - Math.cos(toN) * 7.5 + q.z * 1.2), new V(lerp(s.x, b.x, 0.75), this.gy + this.alt * 0.7 + 3.2, lerp(s.z, b.z, 0.75))]; } }
      ],
      events: [
        { at: 0.3, fn: () => app.bus.emit('rocWeep', { at: this.pos }) },
        { at: 3.9, fn: () => { this.fallTear(); app.bus.emit('rocTearDrop', { at: this.pos }); } },
        { at: 6.1, fn: () => { this.film = 'open'; app.bus.emit('rocEye', { at: this.pos }); } },
        { at: 7.5, fn: (C) => { this.film = 'scream'; C.shake = 0.9; app.bus.emit('rocCry', { at: this.pos }); this.nest.flash(1.5); this.strike(at(-8, -6, 0)); } },
        { at: 8.0, must: true, fn: (C) => { C.shake = 0.7; this.grief(true); this.nest.setWall(true); app.bus.emit('rocWall'); C.mood = 'skyboss'; } },
        { at: 8.4, fn: () => { titleCard('THE STORM THAT WEEPS', 'MOURNWING', 'She was the sky\'s first voice', 3600); this.strike(at(-10, 8, 0)); } },
        { at: 10.7, must: true, fn: () => { this.film = null; this.leapTo(to, 1.35); app.bus.emit('bossStart', { id: this.id }); F.rocMet = 1; } }
      ],
      update: (dt) => { const T = Math.atan2(s.x - P.pos.x, s.z - P.pos.z); P.yaw = dampAngle(P.yaw, T, 4, dt); },
      onEnd: () => { this.film = null; F.rocMet = 1; this.nest.setWall(true); this.grief(true); if (this.state === 'film' || this.state === 'leap') { this.pos.set(to.x, this.gy, to.z); this.alt = 0; this.yaw = Math.atan2(P.pos.x - to.x, P.pos.z - to.z); this.land(false); this.go('stalk'); this.cool = 1.3; } app.save(); }
    }).start();
  }
  leapTo(to, T = 1.2, h = 5) { this.go('leap'); this.from = this.pos.clone(); this.alt0 = this.alt; this.to = to.clone(); this.T = T; this.h = h; this.app.bus.emit('rocFlap', { at: this.pos, big: true }); }
  // a place on the floor about d metres from p, on the nest's side of it if there is room
  spotNear(p, d, from = this.nest.seat) { let a = Math.atan2(from.x - p.x, from.z - p.z); for (let i = 0; i < 24; i++) { const an = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.27, x = p.x + Math.sin(an) * d, z = p.z + Math.cos(an) * d; if (Math.hypot(x - this.c.x, z - this.c.z) < BOSS_R - 1) return new V(x, this.gy, z); } return this.c.clone(); }
  // Sprig fell (or is gone): she goes back to her nest and weeps
  reset() { if (this.state === 'free' || this.state === 'purify' || this.state === 'storm' || this.state === 'settle') return; this.nest.setWall(false, true); if (this.stirring) this.sleep(); else this.toStorm(); this.ease(99, 1); }
  clearAttack() {
    this.mark.visible = this.strip.visible = this.eyeDisc.visible = this.shade.visible = false;
    for (const w of this.waves) this.drop(w); for (const q of this.tears) this.drop(q); for (const s of this.spears) this.drop(s); for (const l of this.links) this.drop(l); this.waves = []; this.tears = []; this.spears = []; this.links = []; this.vanes.count = this.shafts.count = 0;
  }
  drop(o) { if (o.m) { o.m.removeFromParent(); if (o.m.material) o.m.material.dispose(); o.m = null; } }

  // ---------- being hit ----------
  hit(dmg, dir, o = {}, via = 'body') {
    if (!this.awake || !FIGHT.has(this.state) || (this.flying && via !== 'spear')) return false;
    if (this.hitAt === this.t && this.hitVia !== via) return false; this.hitAt = this.t; this.hitVia = via;   // (one blow never counts for her head and her body both)
    const d = Math.round(dmg * (OPEN[this.state] || 1)); this.hp = Math.max(0, this.hp - d); this.hurtK = 1; for (const p of [this.proxy, this.headProxy]) { p.lastDmg = d; p.lastHit = this.t; }
    this.poise -= o.stagger ?? dmg; if (!o.soft && Math.random() < 0.6) { const p = this.m.breastWorld(_a); this.app.fx.one('leaf', p.x + rand(-1, 1), p.y + rand(-1.5, 0.5), p.z + rand(-1, 1), rand(-3, 3), rand(1, 4), rand(-3, 3), { col: [0.42, 0.34, 0.85], scale: 1.4 }); }
    if (this.hp <= 0) { this.beaten(); return true; }
    if (this.turned()) return true;
    if (this.poise <= 0 && !(this.state in OPEN) && !this.flying) {
      this.poise = POISE + this.phase * 60; this.clearMarks(); this.go('stagger'); this.app.cam.shake(0.35); this.app.fx.burst('leaf', this.pos.x, this.gy + 4, this.pos.z, 22, 6, { col: [0.42, 0.34, 0.85], up: 0.7 });
      this.app.combat.num(_a.set(this.pos.x, this.gy + 7.4, this.pos.z), 'BROKEN!', 'parry'); this.app.bus.emit('bossBreak'); this.app.bus.emit('rocHurt', { at: this.pos });
    }
    return true;
  }
  clearMarks() { this.mark.visible = this.strip.visible = false; }
  // below two thirds, and below one third (never out of the air)
  turned() { const want = this.hp < this.maxHp * 0.33 ? 3 : this.hp < this.maxHp * 0.66 ? 2 : 1; if (want <= this.phase || this.alt > 0.4 || this.state === 'cry') return false; this.phase = Math.min(want, this.phase + 1); this.clearMarks(); this.poise = POISE + this.phase * 60; this.go('cry'); return true; }
  dmg(kind) { return Math.round(ATTACK[kind] * (this.phase >= 3 ? 1.12 : 1)); }
  hurtHero(kind, from, knock = 10, shake = 0.3) { const P = this.app.player; if (P.mode === 'ko') return false; const ok = P.hurt(this.dmg(kind), from, knock); this.app.cam.shake(shake); return ok !== false; }
  targets() {
    const p = this.proxy, h = this.headProxy, st = this.state, down = st === 'peckStuck' || st === 'spent' || st === 'stagger' || st === 'stuck', dying = st === 'purify' ? 'dying' : ''; p.t = h.t = this.t; p.state = h.state = dying;
    p.pos.set(this.pos.x, this.gy + this.alt, this.pos.z); p.alive = this.alive && this.awake && FIGHT.has(st) && !this.flying;
    this.m.headWorld(h.pos); h.pos.y = Math.max(this.gy + this.alt * 0.5, h.pos.y - 1.2); h.alive = p.alive && down;
    const L = [p, h]; for (const s of this.spears) if (s.state === 'stuck') L.push(s.proxy); return L;
  }

  // ---------- each frame ----------
  update(dt, rdt) {
    const app = this.app, P = app.player, a = this.m.a, st = this.state; this.t += dt; this.st += dt;
    const far = Math.hypot(app.camera.position.x - this.pos.x, app.camera.position.z - this.pos.z);
    Object.assign(this.w, STAND); this.w.zap = this.awake ? 0.12 * this.phase : 0; a.speed = 0; a.turn = damp(a.turn, 0, 8, dt);
    let rate = 6;
    if (st === 'storm') rate = this.circleHigh(dt);
    else if (st === 'settle') rate = this.settle(dt);
    else if (st === 'dormant') rate = this.weepIdle(dt);
    else if (st === 'film') rate = this.filmPose(dt);
    else if (st === 'free') rate = this.freeIdle(dt);
    else if (st === 'purify') rate = this.purifyPose(dt);
    else if (this.awake) rate = this.fight(dt);
    this.ease(rate, dt); this.updateSpears(dt); this.updateWaves(dt); this.updateTears(dt); this.updateLinks(dt);
    this.hurtK = Math.max(0, this.hurtK - dt * 9); a.hurt = this.hurtK * 0.5;
    // her shadow on the floor when she is up in the air
    const up = this.awake && this.alt > 1.5; this.shade.visible = up; if (up) { const k = clamp(this.alt / SKY, 0, 1), s = lerp(5, 8.5, k), R = Math.hypot(this.pos.x - this.c.x, this.pos.z - this.c.z); this.shade.position.set(this.pos.x, this.gy + 0.09, this.pos.z); this.shade.rotation.y = this.yaw + PI / 2; this.shade.scale.setScalar(s); this.shade.material.uniforms.a.value = lerp(0.5, 0.34, k) * (1 - smooth(33, 38, R)); }
    // (far away she is drawn, but her feathers are only laid out anew now and then)
    this.skip = (this.skip || 0) + 1; this.place(far < 260 || this.skip % 3 === 0 ? (far < 260 ? dt : dt * 3) : 0, far < 900);
    // (her bar; when she has none, others may use it: the fight for the last nest does)
    const bar = this.awake && (FIGHT.has(this.state) || this.state === 'rear' || this.state === 'leap'); if (bar || this.barOn) app.hud.boss(bar ? this : null); this.barOn = bar;
  }
  ease(rate, dt) { const a = this.m.a, w = this.w; for (const k in STAND) a[k] = damp(a[k], w[k], rate, dt); }
  wings(o) { const w = this.w; for (const k in o) w[k + 'L'] = w[k + 'R'] = o[k]; return w; }
  place(dt, on = true) {
    const R = this.m.root; R.visible = on; R.position.set(this.pos.x, this.gy + this.alt, this.pos.z); R.rotation.y = this.yaw; this.aimAt.set(this.pos.x, this.gy + this.alt + 3.6, this.pos.z);
    if (dt > 0) { const b = this.m.beats; this.m.update(dt); if (this.m.beats !== b) this.app.bus.emit('rocFlap', { at: this.pos, big: this.awake }); }
  }
  face(yaw, k, dt) { const y0 = this.yaw; this.yaw = dampAngle(this.yaw, yaw, k, dt); if (dt > 0) this.m.a.turn = clamp(Math.abs(wrapAngle(this.yaw - y0)) / dt * 0.5, 0, 1.4); }
  // up in the storm, before the harps have sung: only a great shadow going round and round
  circleHigh(dt) {
    const T = this.era.storm, w = this.wings({ spread: 1, lift: 0.12, sweep: 0.1 }); this.fa += dt * 0.16; const R = 112; this.pos.x = T.x + Math.sin(this.fa) * R; this.pos.z = T.z + Math.cos(this.fa) * R; this.alt = 74 + Math.sin(this.t * 0.31) * 9; this.yaw = this.fa + PI / 2;
    const beat = Math.sin(this.t * 0.42) > 0.1; Object.assign(w, { air: 1, pitch: 0.12, roll: 0.24, flap: beat ? 0.75 : 0, fan: 0.4, neckP: 0.15, crest: 0, zap: this.era.storm.flash > 0 ? 1 : 0.1, mane: 0.1 }); this.m.a.rate = 4.2;
    if (this.stirring && this.app.state === 'play') { this.go('settle'); this.from = this.pos.clone(); this.alt0 = this.alt; this.nest.rainWant = 1; this.app.bus.emit('rocCry', { at: this.pos, far: true }); }
    return 3;
  }
  // the last harp has sung: she sinks out of the clouds into her nest
  settle(dt) {
    const s = this.nest.seat, T = 9, k = clamp(this.st / T, 0, 1), e = smooth(0, 1, k), a0 = Math.atan2(this.from.x - s.x, this.from.z - s.z), r0 = Math.hypot(this.from.x - s.x, this.from.z - s.z), an = a0 + e * TAU * 0.9, r = r0 * (1 - e), x = s.x + Math.sin(an) * r, z = s.z + Math.cos(an) * r; if (k < 0.93) this.yaw = dampAngle(this.yaw, Math.atan2(x - this.pos.x, z - this.pos.z), 3, dt); else this.yaw = dampAngle(this.yaw, s.face, 3, dt);
    this.pos.x = x; this.pos.z = z; this.alt = lerp(this.alt0, s.y - this.gy, 1 - Math.pow(1 - k, 1.6)); const w = this.wings({ spread: 1, lift: k > 0.8 ? 0.6 : 0.2 }); Object.assign(w, { air: 1 - smooth(0.94, 1, k), pitch: k > 0.8 ? -0.45 : 0.1, roll: 0.25 * (1 - e), flap: k > 0.55 ? 0.9 : 0.25, talon: smooth(0.75, 0.95, k), fan: 0.7 }); this.m.a.rate = 5.5; if (k >= 1) this.sleep(); return 3;
  }
  // in her nest, weeping
  weepIdle(dt) {
    const w = this.w, app = this.app, P = app.player, t = this.t, sob = Math.pow(Math.max(0, Math.sin(t * 0.9)), 6), d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z); this.wings({ spread: 0.05, lift: 0 }); Object.assign(w, { lie: 0.86, pitch: -0.08 - sob * 0.05, neckP: 0.42 + sob * 0.1, headP: 0.3 + sob * 0.12, headY: Math.sin(t * 0.21) * 0.25, brow: -1, sleepy: 0.75, crest: 0, mane: 0.16 + sob * 0.2, zap: 0.07 + sob * 0.25, jaw: sob * 0.18 }); this.seat();
    this.weepT = (this.weepT || 2) - dt; if (this.weepT <= 0 && d < 170) { this.weepT = rand(6, 10); app.bus.emit('rocWeep', { at: this.pos }); } this.dropT = (this.dropT || 0) - dt; if (this.dropT <= 0 && d < 90) { this.dropT = rand(1.4, 2.6); this.fallTear(); }
    const dc = Math.hypot(P.pos.x - this.c.x, P.pos.z - this.c.z); if (this.stirring && dc < WAKE_R && app.state === 'play' && P.mode !== 'ko' && P.ground && !P.ride && Math.abs(P.pos.y - this.gy) < 3) this.wake(); return 2.5;
  }
  fallTear() { const e = this.m.eyeWorld(Math.random() < 0.5 ? 1 : -1, _a); this.app.fx.one('splash', e.x, e.y - 0.5, e.z, 0, -0.5, 0, { col: [1.5, 1.1, 2.6], scale: 1.5, life: 1.1, grav: 7 }); }
  // the waking film: weeping, an eye opening, up on the rim of the nest with wings as wide as the crown
  filmPose(dt) {
    const w = this.w, f = this.film, s = this.st; if (f === 'weep') { this.wings({ spread: 0.05, lift: 0 }); Object.assign(w, { lie: 0.86, pitch: -0.08, neckP: 0.42, headP: 0.3, brow: -1, sleepy: 1, mane: 0.2, zap: 0.12, crest: 0 }); return 3; }
    if (f === 'open') { this.wings({ spread: 0.1, lift: 0 }); Object.assign(w, { lie: 0.7, pitch: -0.12, neckP: 0.2, headP: 0.05, brow: 0.6, sleepy: 0, mane: 0.6, zap: 0.4, crest: 0.6 }); return 4; }
    this.wings({ spread: 1, lift: 0.34 + Math.sin(this.t * 5) * 0.06, twist: 0.1 }); Object.assign(w, { pitch: -0.48, crest: 1, mane: 1, fan: 0.9, jaw: 0.95, zap: 0.9, brow: 0.7, neckP: -0.15, headP: -0.15 }); return 5;
  }

  // ---------- the fight ----------
  fight(dt) {
    const app = this.app, P = app.player, w = this.w, A = this.m.a, ph = this.phase, fast = ph >= 3 ? 0.82 : ph === 2 ? 0.92 : 1, ko = P.mode === 'ko', s = this.st;
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1e-3, toP = Math.atan2(dx, dz), dc = Math.hypot(P.pos.x - this.c.x, P.pos.z - this.c.z); let rate = 7, fly = false;
    // nobody walks through the wall of wind
    if (!ko && this.nest.wallK > 0.2) {
      if (dc > HERO_R) { const ux = (P.pos.x - this.c.x) / dc, uz = (P.pos.z - this.c.z) / dc; P.pos.x = this.c.x + ux * HERO_R; P.pos.z = this.c.z + uz * HERO_R; if (dc > HERO_R + 0.22 && this.zapT < this.t && !P.lock) { this.zapT = this.t + 1; P.hurt(ATTACK.wall, _c.set(P.pos.x + ux, P.pos.y, P.pos.z + uz), 9); app.fx.burst('mist', P.pos.x + ux, P.pos.y + 1, P.pos.z + uz, 8, 4); app.bus.emit('rocGust', { at: P.pos, soft: true }); } }
      if (dc > 60) { this.reset(); return 6; }
    }
    const mark = (p, R, k, o = {}) => { const M = this.mark, u = M.material.uniforms, sc = R * 1.28; M.visible = true; M.position.set(p.x, this.gy + 0.17, p.z); M.rotation.y = o.yaw || 0; M.scale.setScalar(sc); u.R.value = R / sc; u.W.value = (o.w || 0.45) / sc; u.fill.value = 1; u.arc.value = o.arc || 7; u.t.value = this.t; u.a.value = clamp(k * 1.8, 0, 1) * (0.75 + Math.sin(this.t * 20) * 0.25); };
    const strip = (x, z, yaw, L, W, k) => { const S = this.strip, u = S.material.uniforms; S.visible = true; S.position.set(x, this.gy + 0.16, z); S.rotation.y = yaw + PI; S.scale.set(W, 1, L); u.len.value = L; u.t.value = this.t; u.a.value = clamp(k * 1.8, 0, 1) * (0.75 + Math.sin(this.t * 18) * 0.25); };
    switch (this.state) {
      case 'rear': { this.film = 'scream'; rate = this.filmPose(dt); app.cam.shake(dt * 1.2); if (s > 1.3) { this.film = null; this.leapTo(this.to); } fly = true; break; }
      case 'leap': {
        const k = clamp(s / this.T, 0, 1); this.pos.x = lerp(this.from.x, this.to.x, smooth(0, 1, k)); this.pos.z = lerp(this.from.z, this.to.z, smooth(0, 1, k)); this.alt = lerp(this.alt0, 0, k * k) + Math.sin(k * PI) * this.h; this.face(k < 0.5 ? Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z) : toP, 5, dt); this.wings({ spread: 1, lift: 0.5 }); Object.assign(w, { flap: 0.7, air: 1, talon: smooth(0.4, 0.8, k), pitch: k > 0.6 ? -0.6 : 0, fan: 1, crest: 1, mane: 0.8, zap: 0.4 }); A.rate = 9; fly = true;
        if (k >= 1) { this.land(true); this.go('stalk'); this.cool = 0.9 * fast; } break;
      }
      // ---- on the ground: she walks up to Sprig, or hops round Sprig like a crow round a crumb ----
      case 'stalk': {
        if (this.turned()) break; w.crest = 0.4; w.mane = 0.45; w.headY = clamp(wrapAngle(toP - this.yaw), -0.6, 0.6); w.headR = Math.sin(this.t * 1.7) * 0.1; const H = this.hop;
        if (H) { H.t += dt; const k = clamp(H.t / H.T, 0, 1); this.pos.x += H.x / H.T * dt; this.pos.z += H.z / H.T * dt; this.alt = Math.sin(k * PI) * H.h; this.wings({ spread: 0.55, lift: 0.45 }); w.crouch = k > 0.8 ? 0.35 : 0; w.fan = 0.7; this.face(toP, 5, dt); if (k >= 1) { this.hop = null; this.alt = 0; this.hopT = rand(0.35, 0.9) * fast; app.fx.burst('dust', this.pos.x, this.gy + 0.2, this.pos.z, 5, 2.4, { up: 0.3 }); app.bus.emit('rocStep', { at: this.pos }); } }
        else {
          this.face(toP, 2.6, dt); this.hopT = (this.hopT || 0) - dt; this.cool -= dt; if (d > 12.5) { const v = ph >= 3 ? 7 : 5.6; this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt; A.speed = v; w.neckP = 0.18 * Math.sin(this.t * 7); }
          else if (this.hopT <= 0) { const sd = Math.random() < 0.5 ? 1 : -1, back = d < 6 ? 1 : d < 8 ? 0.35 : -0.25, L = rand(2.6, 4), hx = Math.cos(toP) * sd * 0.85 - Math.sin(toP) * back, hz = -Math.sin(toP) * sd * 0.85 - Math.cos(toP) * back, l = Math.hypot(hx, hz); this.hop = { t: 0, T: 0.44, h: 0.9, x: hx / l * L, z: hz / l * L }; }
          if (this.cool <= 0 && !ko && !this.hop) this.choose(d, Math.abs(wrapAngle(toP - this.yaw)));
        }
        break;
      }
      // ---- the peck: the head goes back, a strip shows how far, then the beak goes into the ground ----
      case 'peckWind': {
        const T = (this.pk ? 0.36 : 0.6) * fast; if (s < T * 0.62) { this.face(toP, 9, dt); this.lunge = clamp(d - 5.3, 0, 4.6); } Object.assign(w, { pitch: -0.62, neckP: -0.38, headP: 0.1, jaw: 0.35, crest: 1, crouch: 0.2, mane: 0.7, brow: 0.5 }); rate = 11; strip(this.pos.x + Math.sin(this.yaw) * 1.8, this.pos.z + Math.cos(this.yaw) * 1.8, this.yaw, 5.4 + this.lunge, 2.5, s / T);
        if (s >= T) { this.go('peck'); this.strip.visible = false; app.bus.emit('rocPeck', { at: this.pos }); } break;
      }
      case 'peck': {
        const T = 0.17, k = clamp(s / T, 0, 1); this.pos.x += Math.sin(this.yaw) * this.lunge / T * dt * (k < 1 ? 1 : 0); this.pos.z += Math.cos(this.yaw) * this.lunge / T * dt * (k < 1 ? 1 : 0); Object.assign(w, { pitch: 0.5, neckP: 0.62, headP: 0.36, crouch: 0.32, crest: 0.8, brow: 0.6, mane: 0.6 }); this.wings({ spread: 0.35, lift: 0.5 }); rate = 24;
        if (k > 0.45) this.peckHits(); if (k >= 1) { const b = this.m.beakWorld(_a, 1); this.go('peckStuck'); app.cam.shake(0.22); app.fx.burst('dust', b.x, this.gy + 0.2, b.z, 14, 4.5, { up: 0.8 }); app.fx.burst('spark', b.x, this.gy + 0.4, b.z, 8, 5, { col: [1.8, 1.2, 3] }); app.bus.emit('rocStab', { at: b.clone() }); } break;
      }
      case 'peckStuck': {
        const more = this.pk < (ph >= 2 ? 2 : 0), T = more ? 0.14 : 1.05 * fast, tug = more ? 0 : Math.max(0, Math.sin(s * 16)) * smooth(0.25, 0.8, s) * 0.16; Object.assign(w, { pitch: 0.5 - tug, neckP: 0.62 - tug * 1.5, headP: 0.36, crouch: 0.32 + tug, crest: 0.6, mane: 0.5 }); this.wings({ spread: 0.35, lift: 0.5 + tug * 2 }); rate = 18; if (s < 0.06) this.peckHits();
        if (s > T) { if (more) { this.pk++; this.go('peckWind'); } else { this.go('stalk'); this.cool = rand(0.7, 1.3) * fast; } } break;
      }
      // ---- the slap: one wing held back, then swept over the ground in front of her ----
      case 'slapWind': {
        const T = 0.66 * fast, q = this.sd, W = q > 0 ? 'L' : 'R', O = q > 0 ? 'R' : 'L'; if (s < T * 0.55) this.slapA = toP; this.face(this.slapA - q * 0.72, 7, dt); w['spread' + W] = 1; w['lift' + W] = 0.32; w['sweep' + W] = 0.75; w['spread' + O] = 0.2; Object.assign(w, { yaw: q * 0.5, crouch: 0.35, pitch: -0.12, crest: 0.8, mane: 0.7, headY: q * 0.5, zap: 0.35 }); rate = 9; mark(this.pos, 10.3, s / T, { yaw: this.slapA, arc: 1.25 });
        if (s >= T) { this.go('slap'); this.mark.visible = false; app.bus.emit('rocSlap', { at: this.pos }); } break;
      }
      case 'slap': {
        const T = 0.34, k = clamp(s / T, 0, 1), k0 = clamp((s - dt) / T, 0, 1), q = this.sd, W = q > 0 ? 'L' : 'R', ang = (u) => this.slapA + q * lerp(1.3, -1.3, u); const by = q * lerp(0.5, -0.7, k); this.yaw = dampAngle(this.yaw, ang(k) - q * 1.42 - by, 30, dt); w['spread' + W] = 1; w['lift' + W] = -0.16; w['sweep' + W] = lerp(0.7, -0.1, k); w['spread' + (q > 0 ? 'R' : 'L')] = 0.3; Object.assign(w, { yaw: by, crouch: 0.55, pitch: -0.05, jaw: 0.5, mane: 0.7, zap: 0.4 }); rate = 24;
        if (!this.did && d > 1.8 && d < 10.3 && P.pos.y - this.gy < 2.5 && passed(ang(k0), ang(k), toP, 0.12)) { this.did = this.hurtHero('slap', this.pos, 15, 0.35); }
        if (s < T) for (let i = 0; i < 2; i++) { const p = this.m.wingWorld(q > 0 ? 0 : 1, rand(0.5, 0.99), _a); app.fx.one('mist', p.x, this.gy + rand(0.3, 1.4), p.z, 0, 0.4, 0, { life: 0.4, scale: 0.4 }); }
        if (s > T + 0.1) { this.go('tired'); this.T = 0.8 * fast; } break;
      }
      case 'tired': { Object.assign(w, { crouch: 0.22, neckP: 0.22, headP: 0.12, crest: 0.05, jaw: 0.25 + Math.sin(this.t * 9) * 0.12, mane: 0.2 }); if (s > 0.4) this.face(toP, 1.6, dt); if (s > this.T) { this.go('stalk'); this.cool = rand(0.6, 1.1) * fast; } break; }
      // ---- the gusts: crescents of wind to jump over ----
      case 'gustWind': { this.face(toP, 4, dt); this.wings({ spread: 1, lift: 0.95 }); Object.assign(w, { pitch: -0.5, crest: 1, mane: 0.9, fan: 0.9, jaw: 0.4 }); if (s > 0.6 * fast) { this.go('gust'); this.n = 0; } break; }
      case 'gust': {
        const N = ph >= 3 ? 4 : 3, T = 0.72 * fast, i = Math.floor(s / T), k = s / T - i, down = k > 0.22 && k < 0.6; this.face(toP, 2.6, dt); this.wings({ spread: 1, lift: down ? -0.42 : 0.95, sweep: down ? -0.25 : 0, curl: down ? 0.35 : -0.1 }); Object.assign(w, { pitch: down ? -0.12 : -0.5, crest: 1, mane: 1, fan: 0.9, crouch: down ? 0.3 : 0 }); rate = 15;
        if (i < N && this.n <= i && k > 0.4) { this.n = i + 1; this.wind(this.yaw, ph >= 3 && i % 2 ? 1.25 : 0.72); } if (s > N * T + 0.05) { this.go('tired'); this.T = 1.05 * fast; } break;
      }
      // ---- into the air ----
      case 'rise': {
        fly = true; const T = 1.25, k = clamp((s - 0.3) / (T - 0.3), 0, 1); if (s < 0.3) { Object.assign(w, { crouch: 0.8, neckP: 0.2 }); this.wings({ spread: 0.7, lift: 0.7 }); rate = 14; } else { this.alt = lerp(0, SKY, smooth(0, 1, k)); this.wings({ spread: 1, lift: 0.25 }); Object.assign(w, { flap: 1, air: 1, pitch: -0.25, fan: 0.8 }); A.rate = 11; const R = lerp(this.r0, CIRCLE, k); this.fa += this.fd * dt * 0.75 * k; const x = this.c.x + Math.sin(this.fa) * R, z = this.c.z + Math.cos(this.fa) * R; this.steer(x, z, 4, dt); }
        if (!this.did && s > 0.3) { this.did = true; app.fx.ring('dust', this.pos.x, this.gy + 0.3, this.pos.z, 1.5, 22, 8, { vy: 1 }); app.bus.emit('rocRise', { at: this.pos }); } if (s > T) { this.go(this.plan === 'sweep' ? 'sweepOut' : 'circle'); this.runs = 0; this.T = rand(0.5, 1.2) + 1.45 * fast; } break;
      }
      case 'circle': {
        fly = true; this.fa += this.fd * dt * 0.86; this.alt = damp(this.alt, SKY, 2, dt); this.steer(this.c.x + Math.sin(this.fa) * CIRCLE, this.c.z + Math.cos(this.fa) * CIRCLE, 3, dt); this.wings({ spread: 1, lift: 0.16 }); Object.assign(w, { air: 1, roll: -this.fd * 0.34, pitch: 0.12, flap: s % 1.9 < 0.9 ? 0.6 : 0, fan: 0.5, headY: this.fd * -0.4 }); A.rate = 6;
        const left = this.T - s, follow = 0.44 * fast; if (left < 1.45 * fast) { if (!this.did) { this.did = true; this.to = P.pos.clone().setY(this.gy); app.bus.emit('rocHunt', { at: this.pos }); } if (left > follow) { this.to.x = damp(this.to.x, P.pos.x, 9, dt); this.to.z = damp(this.to.z, P.pos.z, 9, dt); } mark(this.to, 4.3, 1 - left / (1.45 * fast), { w: left < follow ? 0.9 : 0.45 }); }
        if (left <= 0) { this.go('dive'); this.from = this.pos.clone(); this.alt0 = this.alt; app.bus.emit('rocDive', { at: this.pos }); } break;
      }
      case 'dive': {
        fly = true; const T = 0.46, k = clamp(s / T, 0, 1), e = Math.pow(k, 1.35); mark(this.to, 4.3, 1, { w: 0.9 }); this.yaw = dampAngle(this.yaw, Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z), 14, dt); const yy = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z), back = 1.4 * (1 - 0); this.pos.x = lerp(this.from.x, this.to.x - Math.sin(yy) * back, e); this.pos.z = lerp(this.from.z, this.to.z - Math.cos(yy) * back, e); this.alt = lerp(this.alt0, 0, Math.pow(k, 1.7));
        if (k < 0.62) { this.wings({ spread: 0.95, sweep: 0.85, lift: 0.15 }); Object.assign(w, { air: 1, pitch: 0.95, crest: 0, mane: 0 }); } else { this.wings({ spread: 1, lift: 0.8 }); Object.assign(w, { air: 1, pitch: -0.7, talon: 1, fan: 1, jaw: 1, crest: 1 }); } w.zap = 0.8; rate = 13; app.fx.one('mist', this.pos.x, this.gy + this.alt + 3, this.pos.z, 0, 1, 0, { life: 0.5, scale: 1.1 });
        if (k >= 1) { this.mark.visible = false; this.alt = 0; this.landed = this.t; const got = Math.hypot(P.pos.x - this.to.x, P.pos.z - this.to.z) < 4.4 && P.pos.y - this.gy < 2.8 && this.hurtHero('dive', this.pos, 16, 0.4); this.land(true, 1); if (got) { this.go('tired'); this.T = 0.9 * fast; } else { this.go('stuck'); this.T = 2.4 * lerp(1, fast, 0.5); if (!app.prog.flags.rocStuckTip) { app.prog.flags.rocStuckTip = 1; app.hud.toast('Her talons are <b>stuck in the ground</b>. Strike now!', '#d9c6ff'); } } } break;
      }
      case 'stuck': { const tug = Math.max(0, Math.sin(s * 11)); Object.assign(w, { crouch: 0.62 - tug * 0.22, pitch: 0.02, neckP: 0.12, jaw: 0.4 * tug, flap: 0.35, crest: 0.8, fan: 0.6 }); this.wings({ spread: 0.62, lift: 0.35 }); A.rate = 13; rate = 9; if (s % 0.3 < dt) app.fx.burst('dust', this.pos.x, this.gy + 0.2, this.pos.z, 3, 2.5, { up: 0.5 }); if (s > this.T) { this.go('stalk'); this.cool = 0.7 * fast; } break; }
      // ---- low across the whole crown ----
      case 'sweepOut': {
        fly = true; if (!this.runs && s < dt * 1.5) { this.bear = Math.atan2(this.pos.x - this.c.x, this.pos.z - this.c.z); this.wait = 1.1; } const R = 47, x = this.c.x + Math.sin(this.bear) * R, z = this.c.z + Math.cos(this.bear) * R; this.steer(x, z, 3.4, dt); this.alt = damp(this.alt, 7.5, 3, dt); this.wings({ spread: 1, lift: 0.3 }); Object.assign(w, { air: 1, flap: 0.9, pitch: -0.1, jaw: 0.4, zap: 0.5 }); A.rate = 9;
        const warn = 1.12 * fast; if (s > this.wait) { if (!this.did) { this.did = true; this.line = Math.atan2(P.pos.x - x, P.pos.z - z); const o = wrapAngle(this.line - (this.bear + PI)); this.len = 2 * R * Math.cos(o); app.bus.emit('rocHunt', { at: this.pos }); } this.yaw = dampAngle(this.yaw, this.line, 8, dt); const r = R, b = r * Math.cos(wrapAngle(this.line - (this.bear + PI))), h2 = Math.max(0, 33.4 ** 2 - (r * r - b * b)), t0 = b - Math.sqrt(h2), t1 = b + Math.sqrt(h2); strip(x + Math.sin(this.line) * t0, z + Math.cos(this.line) * t0, this.line, t1 - t0, 7, (s - this.wait) / warn); if (s > this.wait + warn) { this.go('sweep'); this.from = new V(x, 0, z); this.strip.visible = false; app.bus.emit('rocDive', { at: this.pos }); } } break;
      }
      case 'sweep': {
        fly = true; const v = 44, u = Math.min(this.len, s * v), x = this.from.x + Math.sin(this.line) * u, z = this.from.z + Math.cos(this.line) * u, r = Math.hypot(x - this.c.x, z - this.c.z); this.pos.x = x; this.pos.z = z; this.yaw = this.line; this.alt = lerp(1.0, 8, smooth(30, 46, r)); this.wings({ spread: 1, lift: 0.62, sweep: 0.35, curl: 0.1 }); Object.assign(w, { air: 1, pitch: 0.5, neckP: -0.3, jaw: 0.6, zap: 0.9, mane: 0, crest: 0 }); rate = 12;
        const ax = P.pos.x - x, az = P.pos.z - z, lat = Math.abs(ax * Math.cos(this.line) - az * Math.sin(this.line)), al = ax * Math.sin(this.line) + az * Math.cos(this.line); if (!this.did && lat < 3.4 && al > -2.5 && al < 3.4 && P.pos.y - this.gy < 4.6) this.did = this.hurtHero('sweep', _b.set(P.pos.x - ax * 0.2 - Math.sin(this.line) * 2, 0, P.pos.z - az * 0.2 - Math.cos(this.line) * 2), 16, 0.45);
        if (r < 33) { for (let i = 0; i < 3; i++) app.fx.one(i ? 'mist' : 'dust', x + rand(-4, 4), this.gy + 0.4, z + rand(-4, 4), rand(-2, 2), rand(0.5, 2), rand(-2, 2), { life: 0.7 }); app.cam.shake(dt * 1.6); }
        if (u >= this.len) { this.runs++; const n = ph >= 3 ? 3 : 2; this.bear = Math.atan2(x - this.c.x, z - this.c.z); if (this.runs < n) { this.go('sweepOut'); this.wait = 0.28; } else this.comeDown(P); } break;
      }
      case 'landIn': { fly = true; const k = clamp(s / this.T, 0, 1), e = smooth(0, 1, k); this.pos.x = lerp(this.from.x, this.to.x, e); this.pos.z = lerp(this.from.z, this.to.z, e); this.alt = lerp(this.alt0, 0, k * k * (1.6 - 0.6 * k)); this.face(k < 0.6 ? Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z) : toP, 4, dt); this.wings({ spread: 1, lift: 0.5 }); Object.assign(w, { air: 1 - smooth(0.85, 1, k), talon: smooth(0.3, 0.8, k), pitch: k > 0.45 ? -0.6 : 0.1, flap: 0.8, fan: 1 }); A.rate = 9; if (k >= 1) { this.land(false); this.go('stalk'); this.cool = 0.7 * fast; } break; }
      // ---- the rain of feathers ----
      case 'featherWind': { this.face(toP, 3, dt); this.wings({ spread: 1, lift: 0.75 + Math.sin(this.t * 38) * 0.07, twist: 0.35 }); Object.assign(w, { pitch: -0.45, crest: 1, mane: 1, fan: 1, zap: 0.75, headP: -0.2, crouch: 0.15 }); rate = 10; if (!this.did) { this.did = true; app.bus.emit('rocShake', { at: this.pos }); } if (s > 0.8 * fast) this.go('feathers'); break; }
      case 'feathers': {
        const N = ph >= 3 ? 16 : ph === 2 ? 14 : 11, T = 1.05; this.wings({ spread: 1, lift: s < 0.25 ? -0.2 : 0.55 + Math.sin(this.t * 30) * 0.08, twist: -0.2 }); Object.assign(w, { pitch: -0.32, crest: 1, mane: 0.9, fan: 1, zap: 0.6, jaw: 0.6 }); rate = 16; while (this.n < N && s > 0.1 + this.n / N * T) { this.throwSpear(this.n, P); this.n++; } if (s > T + 0.45) { this.linkT = ph >= 2 ? this.t + 1.0 : 0; this.go('tired'); this.T = 0.75 * fast; } break;
      }
      // ---- her tears fall as lightning ----
      case 'weepWind': { this.face(toP, 2, dt); this.wings({ spread: 0.5, lift: 0.7 }); Object.assign(w, { pitch: -0.55, neckP: -0.35, headP: -0.45, jaw: 0.9, crest: 1, mane: 0.8, zap: 0.5, brow: -1 }); if (!this.did) { this.did = true; app.bus.emit('rocCry', { at: this.pos, soft: true }); } if (s > 0.7 * fast) this.go('weep'); break; }
      case 'weep': { const N = ph >= 3 ? 5 : 3, T = 0.62 * fast; this.wings({ spread: 0.5, lift: 0.6 }); Object.assign(w, { pitch: -0.5, neckP: -0.3, headP: -0.4 + Math.sin(this.t * 14) * 0.05, jaw: 0.8, crest: 0.9, mane: 0.8, zap: 0.6, brow: -1 }); if (this.n < N && s > this.n * T) { this.n++; this.tear(P); } if (s > N * T + 1.0) { this.go('stalk'); this.cool = 0.5; } break; }
      // ---- the eye of the storm ----
      case 'eyeUp': { fly = true; const k = clamp(s / 1.4, 0, 1); if (s < 0.28) { w.crouch = 0.8; this.wings({ spread: 0.7, lift: 0.7 }); rate = 14; } else { this.pos.x = damp(this.pos.x, this.c.x, 3.4, dt); this.pos.z = damp(this.pos.z, this.c.z, 3.4, dt); this.alt = lerp(0, 8.4, smooth(0.2, 1, k)); this.wings({ spread: 1, lift: 0.3 }); Object.assign(w, { air: 1, flap: 1, pitch: -0.35, crest: 1, mane: 1, zap: 0.7 }); A.rate = 11; } if (s > 1.4) { this.go('eye'); this.lastEye = this.t; const a0 = Math.atan2(P.pos.x - this.c.x, P.pos.z - this.c.z), r0 = Math.min(17, dc); this.calm = { x: Math.sin(a0) * r0, z: Math.cos(a0) * r0, a: a0, r: 7.6 }; app.bus.emit('rocEyeStorm', { at: this.pos }); app.cam.shake(0.6); if (!app.prog.flags.rocEyeTip) { app.prog.flags.rocEyeTip = 1; app.hud.toast('<b>The eye of the storm!</b> Stay inside the calm circle.', '#ffe9a8'); } } break; }
      case 'eye': { fly = true; rate = this.eyeOfStorm(dt, P); break; }
      case 'fallDown': { fly = true; this.alt = Math.max(0, this.alt - (3 + s * 26) * dt); this.wings({ spread: 0.8, lift: 0.9, curl: 0.3 }); Object.assign(w, { air: 1, pitch: 0.15, roll: Math.sin(this.t * 7) * 0.2, neckP: 0.3, jaw: 0.8, crest: 0 }); rate = 8; if (this.alt <= 0) { this.land(true, 0.6); this.landed = this.t; this.go('spent'); this.T = this.spentT || 4.6; } break; }
      case 'spent': { const up = smooth(this.T - 0.7, this.T, s); this.wings({ spread: 0.42 * (1 - up), lift: -0.25 }); Object.assign(w, { lie: 1 - up, pitch: -0.05 - 0.25 * up, neckP: 0.6 * (1 - up), headP: 0.2 * (1 - up), brow: -1, crest: 0, mane: 0.1, jaw: 0.25 + Math.sin(this.t * 6) * 0.1, sleepy: 0.5 }); rate = 9; if (s > this.T) { this.go('stalk'); this.cool = 0.7; } break; }
      case 'stagger': { this.wings({ spread: 0.55, lift: -0.15 }); Object.assign(w, { crouch: 0.85, neckP: 0.5, headP: 0.32, pitch: 0.05, roll: Math.sin(s * 9) * 0.06 * (1 - s / 2.7), jaw: 0.35, crest: 0, mane: 0.1, headR: 0.25 }); rate = 9; if (s > 2.7) { this.go('stalk'); this.cool = 0.5; } break; }
      // ---- the storm grows: a scream ----
      case 'cry': {
        this.film = 'scream'; rate = this.filmPose(dt); this.film = null; this.face(toP, 3, dt); if (s > 0.45 && !this.did) {
          this.did = true; app.cam.shake(0.8); app.combat.hitstop = Math.max(app.combat.hitstop, 0.05); app.bus.emit('rocCry', { at: this.pos }); this.nest.flash(1.6); this.strike(_a.set(this.pos.x + rand(-4, 4), this.gy, this.pos.z + rand(-4, 4))); app.fx.ring('mist', this.pos.x, this.gy + 1, this.pos.z, 2, 30, 13, { vy: 0.6 }); if (d < 7 && !ko) { P.vel.x += dx / d * 13; P.vel.z += dz / d * 13; }
          app.hud.toast(ph >= 3 ? 'The thorn burns in her breast. <b>The storm closes in!</b>' : 'Mournwing weeps harder. <b>Lightning answers her!</b>', '#d9c6ff'); this.summon(ph >= 3 ? [['stormling', 2]] : [['stormling', 2]]);
        }
        if (s > 2.3) { this.go('stalk'); this.cool = 0.8; } break;
      }
    }
    if (!fly) { if (this.state !== 'stalk' || !this.hop) this.alt = Math.max(0, this.alt - 14 * dt); const r = Math.hypot(this.pos.x - this.c.x, this.pos.z - this.c.z); if (r > BOSS_R) { this.pos.x = this.c.x + (this.pos.x - this.c.x) / r * BOSS_R; this.pos.z = this.c.z + (this.pos.z - this.c.z) / r * BOSS_R; } if (this.state !== 'stalk') this.hop = null; }
    this.bump(P); return rate;
  }
  // fly towards a point, turned the way she goes
  steer(x, z, k, dt) { const ox = this.pos.x, oz = this.pos.z; this.pos.x = damp(ox, x, k, dt); this.pos.z = damp(oz, z, k, dt); const vx = this.pos.x - ox, vz = this.pos.z - oz; if (vx * vx + vz * vz > (2 * dt) ** 2) this.yaw = dampAngle(this.yaw, Math.atan2(vx, vz), 5, dt); }
  comeDown(P) { this.go('landIn'); this.from = this.pos.clone(); this.alt0 = this.alt; this.to = this.spotNear(P.pos, 11, this.pos); this.T = 1.5; this.landed = this.t; }
  land(hard, k = 0.6) { const app = this.app; this.alt = 0; app.fx.ring('dust', this.pos.x, this.gy + 0.3, this.pos.z, 1.6, hard ? 34 : 16, hard ? 12 : 6, { vy: 1.1 }); if (hard) { app.cam.shake(0.35 + k * 0.5); app.fx.burst('spark', this.pos.x, this.gy + 0.6, this.pos.z, 18, 7, { col: [1.8, 1.2, 3] }); } app.bus.emit('rocLand', { at: this.pos, hard }); }

  // ---------- which attack ----------
  choose(d, off) {
    const ph = this.phase, L = [], down = this.t - this.landed, stuck = this.spears.filter(s => s.state === 'stuck').length;
    if (d < 11 && off < 1.2) L.push(['peck', 3]); if (d < 9) L.push(['slap', off > 0.9 ? 4 : 2]); if (d > 5.5) L.push(['gust', 1.7]); if (stuck < 5) L.push(['feathers', 1.8]);
    if (down > 7) L.push(['dive', 1.4 + Math.min(4, (down - 7) * 0.35)]); if (ph >= 2) { L.push(['weep', 1.7]); if (down > 8) L.push(['sweep', 2.2]); } if (ph >= 3 && this.t - this.lastEye > 30) L.push(['eye', 7]);
    let sum = 0; for (const o of L) { if (o[0] === this.last) o[1] *= 0.25; sum += o[1]; } let r = Math.random() * sum, pick = L[0][0]; for (const o of L) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } } this.start(pick);
  }
  start(pick) {
    const P = this.app.player.pos; this.last = pick; this.hop = null; if (this.alt < 1) this.alt = 0; const toP = Math.atan2(P.x - this.pos.x, P.z - this.pos.z);
    if (pick === 'peck') { this.pk = 0; this.lunge = 0; this.go('peckWind'); }
    else if (pick === 'slap') { this.sd = wrapAngle(toP - this.yaw) >= 0 ? 1 : -1; this.slapA = toP; this.go('slapWind'); }
    else if (pick === 'gust') this.go('gustWind'); else if (pick === 'feathers') this.go('featherWind'); else if (pick === 'weep') this.go('weepWind');
    else if (pick === 'eye') this.go('eyeUp');
    else { this.plan = pick; this.fa = Math.atan2(this.pos.x - this.c.x, this.pos.z - this.c.z); this.r0 = Math.hypot(this.pos.x - this.c.x, this.pos.z - this.c.z); this.fd = Math.random() < 0.5 ? 1 : -1; this.go('rise'); }
    this.app.bus.emit('rocWind', { kind: pick, at: this.pos });
  }
  // the beak where it really is: from her face to the tip
  peckHits() { const P = this.app.player; if (this.did || P.mode === 'ko') return; const a = this.m.beakWorld(_c, 0), b = this.m.beakWorld(_d, 1); if (segDist(P.pos.x, P.pos.y + 0.6, P.pos.z, a, b) < 1.25) this.did = this.hurtHero('peck', this.pos, 13, 0.35); }
  // Sprig can't stand inside her
  bump(P) {
    if (this.alt > 2.6 || !this.m.root.visible || P.mode === 'ko') return; const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, d = Math.hypot(dx, dz), m = (this.m.a.lie > 0.5 ? 2.5 : BODY_R) + 0.35;
    if (d < m && d > 1e-4 && P.pos.y - this.gy - this.alt < 4.5) { P.pos.x += dx / d * (m - d); P.pos.z += dz / d * (m - d); }
  }

  // ---------- wind ----------
  wind(yaw, arc) {
    let g = this.gustGeo.get(arc); if (!g) { g = new THREE.CylinderGeometry(1.03, 1, 1, 48, 1, true, -arc, arc * 2).translate(0, 0.5, 0); this.gustGeo.set(arc, g); }
    const m = new THREE.Mesh(g, flatMat(GUST_FS, { a: { value: 0 }, t: { value: 0 } })); m.frustumCulled = false; m.renderOrder = 3; m.position.set(this.pos.x, this.gy, this.pos.z); m.rotation.y = yaw; this.era.scene.add(m); this.waves.push({ m, x: this.pos.x, z: this.pos.z, yaw, arc, R: 3.2, t: 0 }); this.app.bus.emit('rocGust', { at: this.pos }); this.app.cam.shake(0.12);
  }
  updateWaves(dt) {
    const P = this.app.player; if (!this.waves.length) return;
    for (const w of this.waves) {
      const R0 = w.R; w.t += dt; w.R += dt * 15.5; w.m.scale.set(w.R, 1.5, w.R); const u = w.m.material.uniforms; u.t.value = w.t; u.a.value = smooth(0, 0.12, w.t) * (1 - smooth(25, 33, w.R)) * 0.95;
      if (Math.random() < dt * 40) { const a = w.yaw + rand(-w.arc, w.arc); this.app.fx.one('dust', w.x + Math.sin(a) * w.R, this.gy + 0.2, w.z + Math.cos(a) * w.R, Math.sin(a) * 6, 1, Math.cos(a) * 6, { life: 0.5 }); }
      if (!w.hit && P.mode !== 'ko') { const dx = P.pos.x - w.x, dz = P.pos.z - w.z, d = Math.hypot(dx, dz); if (d > R0 - 0.7 && d < w.R + 0.7 && Math.abs(wrapAngle(Math.atan2(dx, dz) - w.yaw)) < w.arc && P.pos.y - this.gy < 0.85) { w.hit = true; this.hurtHero('gust', _a.set(w.x, P.pos.y, w.z), 15, 0.2); } }
      if (w.R > 33) { w.dead = true; this.drop(w); }
    }
    this.waves = this.waves.filter(w => !w.dead);
  }

  // ---------- feathers ----------
  throwSpear(i, P, o = {}) {
    if (this.spears.length >= NF - 1) return; const from = this.m.wingWorld(i % 2, rand(0.45, 0.98), new V()), lead = 0.75, tx0 = P.pos.x + P.vel.x * lead, tz0 = P.pos.z + P.vel.z * lead; let tx = tx0, tz = tz0;
    if (i > 0 && !o.aim) { const a = rand(0, TAU), r = 2.6 + 9 * Math.sqrt(Math.random()); tx = tx0 + Math.sin(a) * r; tz = tz0 + Math.cos(a) * r; } const rc = Math.hypot(tx - this.c.x, tz - this.c.z); if (rc > HERO_R - 1) { tx = this.c.x + (tx - this.c.x) / rc * (HERO_R - 1); tz = this.c.z + (tz - this.c.z) / rc * (HERO_R - 1); }
    const m = new THREE.Mesh(this.ringGeo, ringMat(WARN)), u = m.material.uniforms; m.position.set(tx, this.gy + 0.18, tz); m.frustumCulled = false; m.scale.setScalar(1.75); u.R.value = 0.8; u.W.value = 0.1; u.fill.value = 1; u.a.value = 0; this.era.scene.add(m);
    const S = { m, state: 'fly', from, to: new V(tx, this.gy - 0.25, tz), p: from.clone(), t: 0, T: 1.02 + rand(0, 0.14), q: new THREE.Quaternion(), ry: rand(0, TAU), tilt: rand(-0.22, 0.22), life: 9.5 };
    S.proxy = { kind: 'boss', prop: true, alive: true, state: '', pos: new V(tx, this.gy, tz), r: 0.55, top: 2, K: { hp: 1, name: 'feather' }, t: 0, hit: () => this.struck(S) }; this.spears.push(S); this.app.bus.emit('rocFeather', { at: from });
  }
  // Sprig's blow sends a standing feather back to where it came from
  struck(S) {
    if (S.state !== 'stuck' || !this.awake || this.state === 'purify') return false; S.state = 'back'; S.t = 0; S.from = S.p.clone(); S.T = 0.28 + S.from.distanceTo(this.aimAt) / 46; const app = this.app; app.fx.burst('spark', S.p.x, S.p.y + 1, S.p.z, 14, 6, { col: [2.2, 1.6, 3.2] }); app.bus.emit('rocReturn', { at: S.p.clone() }); app.combat.hitstop = Math.max(app.combat.hitstop, 0.05); S.proxy.lastDmg = 0;
    this.links = this.links.filter(l => { if (l.a !== S && l.b !== S) return true; this.drop(l); return false; }); if (!app.prog.flags.rocSpearTip) { app.prog.flags.rocSpearTip = 1; app.hud.toast('Struck back! <b>Her own feathers can bring her down</b>, even out of the air.', '#d9c6ff'); } return false;
  }
  updateSpears(dt) {
    const L = this.spears; if (!L.length) { this.vanes.count = this.shafts.count = 0; return; } const app = this.app, P = app.player; let n = 0;
    for (const S of L) {
      if (this.spears !== L) return;   // (her own feather ended this part of the fight: they are all gone already)
      S.t += dt; let sc = 1;
      if (S.state === 'fly') {
        // up out of the wing, over, and point first into the ground
        const k = clamp(S.t / S.T, 0, 1), h = 7 * (1 - k * 0.2); _a.copy(S.p); S.p.lerpVectors(S.from, S.to, k); S.p.y += Math.sin(k * PI) * h; _b.subVectors(S.p, _a); if (_b.lengthSq() > 1e-6) S.q.slerp(_q.setFromUnitVectors(UP, _b.normalize().negate()), 1 - Math.exp(-16 * dt));
        const u = S.m.material.uniforms; u.t.value = this.t; u.a.value = (0.3 + k * 0.7) * (0.75 + Math.sin(this.t * 22) * 0.25);
        if (k >= 1) { S.state = 'stuck'; S.t = 0; this.drop(S); S.p.copy(S.to); S.q.setFromEuler(_e.set(S.tilt, S.ry, S.tilt * 0.6)); app.fx.burst('dust', S.to.x, this.gy + 0.2, S.to.z, 5, 3, { up: 0.6 }); app.fx.burst('spark', S.to.x, this.gy + 0.5, S.to.z, 6, 4, { col: [1.8, 1.2, 3] }); app.bus.emit('rocStick', { at: S.to.clone() }); if (P.mode !== 'ko' && Math.hypot(P.pos.x - S.to.x, P.pos.z - S.to.z) < 1.45 && P.pos.y - this.gy < 2.2) this.hurtHero('feather', _a.set(S.to.x, P.pos.y, S.to.z), 7, 0.15); }
      } else if (S.state === 'stuck') { const e = Math.max(0, 1 - S.t * 3); _q.setFromEuler(_e.set(S.tilt + Math.sin(S.t * 50) * e * 0.16, S.ry, S.tilt * 0.6)); S.q.copy(_q); S.proxy.t = this.t; if (S.t > S.life || !this.awake) { S.state = 'gone'; S.t = 0; } }
      else if (S.state === 'back') {
        const k = clamp(S.t / S.T, 0, 1); _a.copy(S.p); S.p.lerpVectors(S.from, this.aimAt, k * k * 0.6 + k * 0.4); S.p.y += Math.sin(k * PI) * 1.5; _b.subVectors(S.p, _a); if (_b.lengthSq() > 1e-6) S.q.copy(_q.setFromUnitVectors(UP, _b.normalize())); app.fx.one('magic', S.p.x, S.p.y, S.p.z, 0, 0, 0, { life: 0.4, col: [1.8, 1.2, 3] });
        if (k >= 1) { S.state = 'dead'; const up = this.alt > 2.5, d = 55 * (app.player.dmgK || 1); app.fx.burst('spark', S.p.x, S.p.y, S.p.z, 24, 8, { col: [2.2, 1.6, 3.2] }); app.fx.burst('leaf', S.p.x, S.p.y, S.p.z, 10, 5, { col: [0.42, 0.34, 0.85] }); app.bus.emit('rocHurt', { at: this.pos }); app.cam.shake(0.3); if (this.hit(d, null, { stagger: 75 }, 'spear')) { app.combat.num(_a.copy(S.p), String(this.proxy.lastDmg), 'crit'); if (up && this.awake && this.state !== 'purify' && this.state !== 'landIn' && this.state !== 'leap' && this.state !== 'rear') this.shotDown(); } }
      } else if (S.state === 'gone') { sc = 1 - clamp(S.t / 0.5, 0, 1); if (S.t >= 0.5) S.state = 'dead'; }
      if (S.state === 'dead') continue; _m.compose(S.p, S.q, _s.setScalar(Math.max(0.01, sc))); this.vanes.setMatrixAt(n, _m); this.shafts.setMatrixAt(n, _m); n++;
    }
    if (this.spears !== L) return;
    this.spears = L.filter(S => { if (S.state === 'dead') { this.drop(S); return false; } return true; }); this.vanes.count = this.shafts.count = n; this.vanes.instanceMatrix.needsUpdate = this.shafts.instanceMatrix.needsUpdate = true; this.shaftMat.color.set(VIOLET).multiplyScalar(1.7 + Math.sin(this.t * 9) * 0.5);
    if (this.linkT && this.t > this.linkT) { this.linkT = 0; if (this.awake) this.makeLinks(); }
  }
  // her own feather hits her in flight: down she comes
  shotDown() { this.clearMarks(); this.eyeDisc.visible = false; this.spentT = 3.6; this.go('fallDown'); this.app.combat.num(_a.set(this.pos.x, this.gy + this.alt + 6, this.pos.z), 'SHOT DOWN!', 'parry'); this.app.bus.emit('bossBreak'); }
  // lightning goes from feather to feather (each to the next nearest)
  makeLinks() {
    const L = this.spears.filter(S => S.state === 'stuck' && S.life - S.t > 2); if (L.length < 3) return; let cur = L.shift(); while (L.length) { let b = 0, bd = 1e9; L.forEach((S, i) => { const d = S.p.distanceTo(cur.p); if (d < bd) { bd = d; b = i; } }); const nx = L.splice(b, 1)[0]; if (bd < 11) { const m = new THREE.Mesh(this.linkGeo, glowMat(VIOLET, { k: 1.6, add: true, opacity: 0 })); m.frustumCulled = false; m.position.set(cur.p.x, this.gy + 0.35, cur.p.z); m.rotation.y = Math.atan2(nx.p.x - cur.p.x, nx.p.z - cur.p.z); m.scale.z = bd; this.era.scene.add(m); this.links.push({ m, a: cur, b: nx, t: 0 }); } cur = nx; } if (this.links.length) this.app.bus.emit('rocCharge', { at: this.links[0].a.p.clone() });
  }
  updateLinks(dt) {
    if (!this.links.length) return; const app = this.app, P = app.player, T = 0.95; let boom = false;
    for (const l of this.links) { l.t += dt; const k = l.t / T; if (l.m) { l.m.material.opacity = clamp(k * 1.5, 0, 1) * (0.55 + 0.45 * Math.sin(this.t * 30)); l.m.scale.x = l.m.scale.y = 1 + k * 1.6; } if (k >= 1) { l.dead = boom = true; this.drop(l); app.combat.sfx.bolt(_a.copy(l.a.p).setY(this.gy + 1.5), _b.copy(l.b.p).setY(this.gy + 1.5), { color: '#d9c6ff', width: 0.12, life: 0.28, amp: 0.05 }); if (P.mode !== 'ko' && P.pos.y - this.gy < 1.9 && segDist(P.pos.x, this.gy, P.pos.z, _c.copy(l.a.p).setY(this.gy), _d.copy(l.b.p).setY(this.gy)) < 0.85) this.hurtHero('chain', _c.lerpVectors(l.a.p, l.b.p, 0.5), 9, 0.25); } }
    if (boom) { app.bus.emit('rocZap', { at: this.links[0].a.p.clone() }); this.nest.flash(0.5); } this.links = this.links.filter(l => !l.dead);
  }

  // ---------- tears ----------
  tear(P) { const m = new THREE.Mesh(this.ringGeo, ringMat(WARN)), u = m.material.uniforms; m.frustumCulled = false; m.scale.setScalar(2.95); u.R.value = 0.8; u.W.value = 0.1; u.fill.value = 1; m.position.set(P.pos.x, this.gy + 0.2, P.pos.z); this.era.scene.add(m); this.tears.push({ m, x: P.pos.x, z: P.pos.z, t: 0 }); this.app.bus.emit('rocTear', { at: m.position.clone() }); }
  updateTears(dt) {
    if (!this.tears.length) return; const app = this.app, P = app.player, fast = this.phase >= 3 ? 0.85 : 1, F = 0.75 * fast, T = 1.25 * fast;
    for (const q of this.tears) { q.t += dt; if (q.t < F && P.mode !== 'ko') { q.x = damp(q.x, P.pos.x, 7, dt); q.z = damp(q.z, P.pos.z, 7, dt); const r = Math.hypot(q.x - this.c.x, q.z - this.c.z); if (r > HERO_R) { q.x = this.c.x + (q.x - this.c.x) / r * HERO_R; q.z = this.c.z + (q.z - this.c.z) / r * HERO_R; } } const k = q.t / T, u = q.m.material.uniforms; q.m.position.set(q.x, this.gy + 0.2, q.z); u.t.value = this.t; u.W.value = q.t > F ? 0.19 : 0.1; u.a.value = clamp(q.t * 5, 0, 1) * (0.7 + 0.3 * Math.sin(this.t * (q.t > F ? 40 : 18)));
      if (Math.random() < dt * 26) app.fx.one('splash', q.x + rand(-1.6, 1.6), this.gy + 6 + rand(0, 4), q.z + rand(-1.6, 1.6), 0, -9, 0, { col: [1.4, 1, 2.6], life: 0.6 });
      if (k >= 1) { q.dead = true; this.drop(q); this.strike(_a.set(q.x, this.gy, q.z)); if (P.mode !== 'ko' && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 2.45 && P.pos.y - this.gy < 6) this.hurtHero('tear', _b.set(q.x, P.pos.y, q.z), 10, 0.3); } }
    this.tears = this.tears.filter(q => !q.dead);
  }
  // lightning out of the clouds
  strike(p) { const app = this.app, x = p.x, y = p.y, z = p.z; app.combat.sfx.bolt(_c.set(x + rand(-5, 5), this.gy + 46, z + rand(-5, 5)), _d.set(x, y, z), { color: '#e6dcff', width: 0.34, life: 0.32, amp: 0.05, forks: 4, k: 4 }); app.combat.sfx.flash(x, y + 0.8, z, '#e6dcff', 3.4, 0.22); app.fx.burst('spark', x, y + 0.4, z, 20, 8, { col: [2.2, 1.7, 3.4] }); app.fx.ring('mist', x, y + 0.3, z, 0.6, 12, 5, { vy: 0.5 }); app.bus.emit('rocStrike', { at: new V(x, y, z) }); this.nest.flash(0.9); }

  // ---------- the eye of the storm: calm only inside one circle, and the circle drifts ----------
  eyeOfStorm(dt, P) {
    const app = this.app, w = this.w, s = this.st, T = 9.5, C = this.calm, u = this.eyeDisc.material.uniforms; this.wings({ spread: 1, lift: 0.3 }); Object.assign(w, { air: 1, flap: 0.95, pitch: -0.42, fan: 1, crest: 1, mane: 1, zap: 0.75, jaw: 0.45, headP: 0.25 }); this.m.a.rate = 9.5; this.pos.x = damp(this.pos.x, this.c.x, 2, dt); this.pos.z = damp(this.pos.z, this.c.z, 2, dt); this.alt = 8.4 + Math.sin(this.t * 1.6) * 0.5; this.face(Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), 1.5, dt);
    C.r = lerp(7.6, 5.4, smooth(0, T, s)); C.a += rand(-1, 1) * dt * 3.2; const v = 2.5 * smooth(0.6, 1.6, s), R = Math.hypot(C.x, C.z); if (R > 19) C.a = dampAngle(C.a, Math.atan2(-C.x, -C.z), 2.5, dt); C.x += Math.sin(C.a) * v * dt; C.z += Math.cos(C.a) * v * dt;
    this.eyeDisc.visible = true; this.eyeDisc.position.set(this.c.x, this.gy + 0.14, this.c.z); u.a.value = smooth(0, 0.9, s) * (1 - smooth(T - 0.4, T, s)); u.t.value = this.t; u.at.value.set(C.x, C.z); u.r.value = C.r;
    const cx = this.c.x + C.x, cz = this.c.z + C.z, dx = P.pos.x - cx, dz = P.pos.z - cz, d = Math.hypot(dx, dz); if (s > 1.35 && s < T - 0.2 && d > C.r + 0.5 && P.mode !== 'ko') { this.eyeT = (this.eyeT || 0) - dt; if (this.eyeT <= 0) { this.eyeT = 0.62; this.hurtHero('eye', _a.set(P.pos.x + dx / d, P.pos.y, P.pos.z + dz / d), 4, 0.12); app.fx.burst('spark', P.pos.x, P.pos.y + 0.8, P.pos.z, 8, 4, { col: [1.8, 1.2, 3] }); app.bus.emit('rocZap', { at: P.pos.clone(), soft: true }); } }
    for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(8, 31); if (Math.hypot(Math.sin(a) * r - C.x, Math.cos(a) * r - C.z) > C.r + 1) app.fx.one(Math.random() < 0.25 ? 'leaf' : 'mist', this.c.x + Math.sin(a) * r, this.gy + rand(0.3, 3), this.c.z + Math.cos(a) * r, Math.cos(a) * 13, rand(0, 1.5), -Math.sin(a) * 13, { life: 0.8, scale: 0.8 }); }
    if (Math.random() < dt * 1.1) { const a = rand(0, TAU), r = rand(10, 29), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - C.x, z - C.z) > C.r + 3) this.strike(_a.set(this.c.x + x, this.gy, this.c.z + z)); }
    // a feather now and then, straight at Sprig: strike it back and she falls
    if (this.n < 5 && s > 1.8 + this.n * 1.5) { this.throwSpear(this.n, P, { aim: true }); this.n++; } if (s > T) { this.eyeDisc.visible = false; this.spentT = 5; this.go('fallDown'); app.bus.emit('rocHurt', { at: this.pos }); } return 6;
  }
  summon(list) { const app = this.app; for (const [kind, n] of list) for (let i = 0; i < n; i++) { const a = rand(0, TAU), r = rand(12, 26), x = this.c.x + Math.sin(a) * r, z = this.c.z + Math.cos(a) * r, e = new Enemy(app, kind, x, z, null); e.aggro = true; e.state = 'chase'; e.cool = 1.5 + i * 0.4; e.sq = 0.2; e.sqV = 8; app.combat.enemies.push(e); app.fx.burst('mist', x, this.gy + 1, z, 12, 4); app.fx.ring('gloommote', x, this.gy + 0.2, z, 0.5, 10, 3, { vy: 2 }); } }

  // ---------- beaten: the thorn ----------
  beaten() {
    const app = this.app, P = app.player; this.clearAttack(); this.go('purify'); this.limp = 1; this.alt = 0; this.hop = null; this.pulled = false; this.pureK = this.nestK = 0; app.combat.hitstop = 0.3; app.combat.slowT = 1.4; app.cam.shake(0.9); for (const e of app.combat.enemies) if (e.alive && e.state !== 'dying') e.hit(e.hp + 1, null, {}); app.bus.emit('bossDown', { id: this.id }); app.bus.emit('rocHurt', { at: this.pos, last: true }); app.hud.boss(null);
    // (she falls no nearer to the wall than this, and Sprig comes to her from the front)
    const r = Math.hypot(this.pos.x - this.c.x, this.pos.z - this.c.z); if (r > 19) { this.pos.x = this.c.x + (this.pos.x - this.c.x) / r * 19; this.pos.z = this.c.z + (this.pos.z - this.c.z) / r * 19; } let toH = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); if (Math.hypot(this.pos.x + Math.sin(toH) * 13 - this.c.x, this.pos.z + Math.cos(toH) * 13 - this.c.z) > 29) toH = Math.atan2(this.c.x - this.pos.x, this.c.z - this.pos.z);
    this.down = toH; const f = new V(Math.sin(toH), 0, Math.cos(toH)), side = new V(f.z, 0, -f.x), at = (d, o, y) => new V(this.pos.x + f.x * d + side.x * o, this.gy + y, this.pos.z + f.z * d + side.z * o), pull = { h0: new V(-0.13, 0.7, 0.3), h1: new V(0.13, 0.7, 0.3), lean: 0, twist: 0, bob: 0 }, D0 = 10.5, D1 = 4.15, chest = () => this.m.breastWorld(new V());
    new Cinema(app, {
      mood: 'dark', skipAfter: 2.5, bound: { x: this.c.x, z: this.c.z, r: 32 },
      shots: [
        { dur: 2.7, blendIn: 0.5, cam: (k) => [at(9 - k, 11 - k * 2, 5.2 - k * 1.4), at(0.5, 0, 2.2)] },
        { dur: 3.3, fov: 46, cam: (k) => [at(12.4 - k * 2.6, -4.4 + k * 0.8, 2.3), at(lerp(5.5, 3.2, k), 0, 1.9)] },
        { dur: 2.7, fov: 40, cam: (k) => [at(5.7, 4.3 - k * 0.5, 1.9), at(3.1, 0, 1.75)] },
        { dur: 3.6, fov: 52, cam: (k) => [at(12.5 + k * 1.6, 6 - k * 3, 2.6 + k * 1.2), at(0.6, 0, 2.6 + k * 0.6)] },
        { dur: 4.6, fov: 60, cam: (k) => [at(17 + k * 2.5, 3 - k * 6, 1.9 + k * 1.2), at(0, 0, 5.3)] }
      ],
      events: [
        { at: 0.5, fn: () => app.bus.emit('rocLand', { at: this.pos, hard: true }) },
        { at: 1.4, fn: () => { this.grief(false); this.nest.setWall(false); } },
        { at: 2.6, must: true, fn: () => { P.vel.set(0, 0, 0); if (P.action && P.action.cancel) P.action.cancel(); const p = at(D0, 0, 0); P.place(p.x, p.z, toH + PI); } },
        { at: 6.0, fn: () => { const c = chest(); app.fx.burst('gloommote', c.x, c.y, c.z, 14, 2); app.bus.emit('rocThorn', { at: this.pos }); } },
        { at: 8.2, must: true, fn: (C) => { this.pulled = true; this.m.a.thorn = 0; C.shake = 0.5; const c = chest(); app.fx.burst('gloom', c.x + f.x, c.y - 0.3, c.z + f.z, 26, 5, { up: 0.6 }); app.fx.burst('gold', c.x, c.y, c.z, 34, 5, { up: 0.6 }); app.bus.emit('rocThornOut', { at: this.pos }); C.mood = 'film'; } },
        { at: 8.9, fn: () => app.bus.emit('purify') },
        { at: 11.6, must: true, fn: () => { this.limp = 0; app.bus.emit('rocFlap', { at: this.pos, big: true }); } },
        { at: 12.6, fn: () => { app.bus.emit('rocSong', { at: this.pos }); titleCard('THE FIRST KINGFISHER', 'HALCYON', 'She tells the winds when to sleep', 4000, 'gold'); } }
      ],
      update: (dt, t) => {
        this.yaw = dampAngle(this.yaw, toH, 5, dt);
        // Sprig walks up to her, takes hold of the thorn, and pulls
        if (t > 2.6 && t < 6) { const k = smooth(2.9, 5.7, t), p = at(lerp(D0, D1, k), 0, 0); P.pos.x = p.x; P.pos.z = p.z; P.yaw = toH + PI; P.vel.set(-f.x * (t > 3 && t < 5.6 ? 2.4 : 0), 0, -f.z * (t > 3 && t < 5.6 ? 2.4 : 0)); } else if (t >= 6 && t < 12) P.vel.set(0, 0, 0);
        if (t > 5.6 && t < 9.2) { const k = smooth(5.6, 6.2, t), q = smooth(6.4, 8.1, t) * (this.pulled ? 0 : 1), sh = q * Math.sin(t * 46) * 0.02, bk = this.pulled ? 1 - smooth(8.2, 9, t) : 0; pull.h0.set(-0.13 + sh, lerp(0.7, 1.02, k), lerp(0.2, 0.5, k)); pull.h1.set(0.13 + sh, lerp(0.7, 1.02, k), lerp(0.2, 0.5, k)); pull.lean = -0.34 * q - 0.2 * bk; P.pose = pull; } else P.pose = null;
        if (t > 5.8 && t < 8.2 && Math.random() < dt * 24) { const c = this.m.thornWorld(_a, rand(0.1, 0.9)); app.fx.one('gloommote', c.x, c.y, c.z, rand(-0.6, 0.6), rand(0.4, 1.4), rand(-0.6, 0.6)); }
        if (this.pulled) { this.pureK = Math.min(1, this.pureK + dt / 3.4); this.m.setPure(this.pureK); this.nestK = Math.min(1, this.nestK + dt / 5); this.nest.setPure(this.nestK); this.nest.rainWant = 0; if (Math.random() < dt * 30 && this.pureK < 1) app.fx.one('gold', this.pos.x + rand(-3, 3), this.gy + rand(0.6, 4.5), this.pos.z + rand(-3, 3), 0, 1, 0); }
      },
      onEnd: () => { P.pose = null; P.vel.set(0, 0, 0); const p = at(7.4, 1.2, 0); P.place(p.x, p.z, Math.atan2(this.pos.x - p.x, this.pos.z - p.z)); this.freedNow(); }
    }).start();
  }
  // lying where she fell; then up, wings wide, singing
  purifyPose(dt) {
    const w = this.w, s = this.st; if (this.limp) { const e = smooth(0, 0.6, s), sob = Math.max(0, Math.sin(this.t * 2.2)) * 0.05; this.wings({ spread: 0.46, lift: -0.25, sweep: 0.2 }); Object.assign(w, { lie: e, pitch: -0.05 + sob, neckP: this.pulled ? 0.3 : 0.62, headP: this.pulled ? 0 : 0.26, headR: this.pulled ? 0.1 : 0.32, brow: -1, sleepy: this.pulled ? 0.2 : 0.9, crest: 0, mane: 0.1, jaw: 0.12, zap: this.pulled ? 0 : 0.1 + Math.max(0, Math.sin(this.t * 17)) * 0.2, fan: 0.1 }); return this.pulled ? 1.8 : 6; }
    const u = this.up = (this.up || 0) + dt, sing = smooth(1.2, 2, u) * (1 - smooth(4.6, 5.2, u)); this.wings({ spread: u < 5 ? 1 : 0, lift: 0.42 + Math.sin(this.t * 1.6) * 0.05, twist: 0.1 }); Object.assign(w, { pitch: -0.42, crest: 0.9, mane: 0.5, fan: 0.8, neckP: -0.1 * sing, headP: -0.3 * sing, jaw: sing * (0.35 + 0.35 * Math.max(0, Math.sin(this.t * 9))), brow: 0, sleepy: 0.1 }); return 2.8;
  }
  freedNow() {
    const app = this.app, S = app.prog; this.up = 0; this.pulled = false; this.m.setPure(1); this.nest.setPure(1); this.nest.setWall(false); this.nest.rainWant = 0; this.grief(false); this.look(1); S.flags.roc = 1; S.flags.mournwing = 1; this.awake = false; this.go('free'); this.where = 'stand'; this.alt = 0; if (app.combat.boss === this) app.combat.boss = null;
    app.bus.emit('bossFreed', { id: this.id }); app.quests && app.quests.refresh && app.quests.refresh(); app.save(); setTimeout(() => { if (app.state === 'play' && this.state === 'free') app.dialogue.open(this.talker(), 'roc_0'); }, 400);
  }
  // off she goes, up to her nest (when she has said what she had to say)
  goHome() { if (this.state !== 'free' || this.where !== 'stand') return; this.where = 'home'; this.st = 0; this.alt0h = 0; this.from = this.pos.clone(); this.app.bus.emit('rocRise', { at: this.pos }); }
  // talking to her: on the floor where she was freed, or up at her nest
  get canTalk() { return this.where === 'stand' || this.where === 'perch'; }
  get talkR() { return this.where === 'stand' ? 9 : 14; }
  talker() {
    const h = this.m.headWorld(new V()), T = { id: 'halcyon', name: 'Halcyon', pos: this.pos.clone().setY(this.gy + this.alt), talking: false, verb: 'Talk to',
      cam: (app) => { const P = app.player.pos, a = Math.atan2(this.pos.x - P.x, this.pos.z - P.z), sx = Math.cos(a), sz = -Math.sin(a), H = this.m.headWorld(new V()); return [new V(P.x - Math.sin(a) * 4 + sx * 2.7, P.y + 1.5, P.z - Math.cos(a) * 4 + sz * 2.7), new V(lerp(P.x, H.x, 0.6), lerp(P.y + 1.2, H.y - 0.9, 0.62), lerp(P.z, H.z, 0.6))]; } }; this.talkTo = T; return T;
  }

  // ---------- free ----------
  freeIdle(dt) {
    const app = this.app, P = app.player, w = this.w, t = this.t, s = this.nest.seat, A = this.m.a, d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z), toP = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), talking = app.dialogue && app.dialogue.on && app.dialogue.who && app.dialogue.who.id === 'halcyon'; w.brow = 0; w.mane = 0.22; w.crest = 0.3;
    const look = () => { const o = wrapAngle(toP - this.yaw); if (d < 24 && Math.abs(o) < 1.5) { w.neckY = clamp(o * 0.5, -0.6, 0.6); w.headY = clamp(o * 0.5, -0.6, 0.6); w.headP = 0.22 * smooth(16, 6, d); w.headR = Math.sin(t * 0.7) * 0.14; } else { const g = Math.floor(t / 2.6); w.headY = Math.sin(g * 12.9) * 0.7; w.headR = Math.sin(g * 7.7) * 0.2; } }, sing = () => { this.songT = (this.songT ?? rand(6, 14)) - dt; if (this.songT <= 0) { this.songT = rand(16, 30); this.sings = 2.6; if (d < 120) app.bus.emit('rocSong', { at: this.pos }); } this.sings = Math.max(0, (this.sings || 0) - dt); if (this.sings > 0 && !talking) { w.headP = -0.3; w.jaw = 0.25 + 0.35 * Math.max(0, Math.sin(t * 9)); w.crest = 0.8; } };
    if (this.where === 'stand') { look(); if (talking) { w.jaw = 0.12 + 0.12 * Math.max(0, Math.sin(t * 8)); this.stood = 0; } this.face(toP, 1.2, dt); this.bump(P); this.stood = (this.stood || 0) + dt; if (!talking && app.state === 'play' && (this.stood > 14 || d > 22) && !(app.quests && app.quests.state('roc') === 2 && d < 30)) this.goHome(); return 4; }
    if (this.where === 'perch') {
      this.seat(); look(); sing(); w.pitch = -0.26; if (talking) w.jaw = 0.12 + 0.12 * Math.max(0, Math.sin(t * 8)); if (Math.sin(t * 0.23) > 0.96) { this.wings({ spread: 0.8, lift: 0.5 }); w.fan = 0.7; }   // (now and then she stretches)
      this.loopT -= dt; const Q = app.quests; if (this.loopT <= 0 && !talking && d > 60 && !(Q && Q.on && Q.on('roc'))) { this.where = 'loop'; this.st = 0; this.lp = { k: 0 }; this.from = this.pos.clone(); } return 3.4;
    }
    // against Nimbus, wing to wing (game/dragon_runs.js says where she is in the race)
    if (this.where === 'race' && this.race) {
      const Q = this.race, y0 = this.yaw, dx = Q.p.x - this.pos.x, dz = Q.p.z - this.pos.z, dy = Q.p.y - this.gy - this.alt, l = Math.hypot(dx, dy, dz) || 1, step = Math.min(l * (1 - Math.exp(-5 * dt)), 95 * dt) / l, dive = smooth(0.12, 0.55, Q.pit), up = smooth(-0.05, -0.35, Q.pit);
      this.pos.x += dx * step; this.pos.z += dz * step; this.alt += dy * step; this.yaw = dampAngle(this.yaw, Q.yaw, 4.5, dt); const turn = wrapAngle(this.yaw - y0) / Math.max(dt, 1e-3); A.rate = 5.4 + up * 2 + Q.fast; this.wings({ spread: 1 - dive * 0.42, lift: 0.14 - dive * 0.1, sweep: dive * 0.7 });
      Object.assign(w, { air: 1, fan: 0.35, pitch: clamp(Q.pit * 0.9, -0.7, 0.9), roll: clamp(-turn * 0.75, -0.95, 0.95), flap: dive > 0.4 ? 0 : 0.62 + up * 0.35 + Q.fast * 0.2, crest: 0.1 + 0.6 * Q.fast, mane: 0.12, zap: 0.12 + 0.3 * Q.fast }); return 4.5;
    }
    // a wide ride round the isles, and home again (at once, when Sprig comes to visit)
    A.rate = 4.6; Object.assign(w, { air: 1, fan: 0.45, pitch: 0.1, crest: 0, mane: 0.05 }); this.wings({ spread: 1, lift: 0.14 });
    if (this.where === 'home') { const T = this.homeT || 3.6, k = clamp(this.st / T, 0, 1), e = smooth(0, 1, k); if (!this.alt0h) this.alt0h = Math.max(0.01, this.alt); const ox = this.pos.x, oz = this.pos.z; this.pos.x = lerp(this.from.x, s.x, e); this.pos.z = lerp(this.from.z, s.z, e); this.alt = lerp(this.alt0h, s.y - this.gy, e) + Math.sin(k * PI) * 5; if (k > 0.8) this.yaw = dampAngle(this.yaw, s.face, 5, dt); else if (Math.hypot(this.pos.x - ox, this.pos.z - oz) > dt) this.yaw = dampAngle(this.yaw, Math.atan2(this.pos.x - ox, this.pos.z - oz), 4, dt); Object.assign(w, { flap: 0.8, pitch: k > 0.65 ? -0.5 : 0.05, talon: smooth(0.6, 0.9, k), air: 1 - smooth(0.93, 1, k) }); A.rate = 7; if (k >= 1) { this.where = 'perch'; this.alt0h = 0; this.homeT = 0; this.loopT = rand(60, 110); app.bus.emit('rocLand', { at: this.pos }); } return 4; }
    const L = this.lp, v = 30, cx = 0, cz = -260, dn = Math.hypot(P.pos.x - s.x, P.pos.z - s.z); L.k += dt * v / 4600 * TAU; const a = 1.75 + L.k, want = _a.set(cx + Math.sin(a) * 980, 0, cz + Math.cos(a) * 470), up = 92 + Math.sin(a * 3) * 22; const ox = this.pos.x, oz = this.pos.z, dx = want.x - ox, dz = want.z - oz, l = Math.hypot(dx, dz) || 1, step = Math.min(l, v * dt * (l > 40 ? 1.5 : 1)); this.pos.x += dx / l * step; this.pos.z += dz / l * step; this.alt = damp(this.alt, up, 0.35, dt); const y0 = this.yaw; this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 1.4, dt); w.roll = clamp(-wrapAngle(this.yaw - y0) / Math.max(dt, 1e-3) * 1.2, -0.5, 0.5); w.flap = Math.sin(t * 0.5) > -0.2 || this.st < 6 ? 0.7 : 0;
    if ((L.k > TAU * 0.97 || (dn < 130 && this.st > 4))) { this.where = 'home'; this.st = 0; this.from = this.pos.clone(); this.alt0h = this.alt; this.homeT = clamp(Math.hypot(this.pos.x - s.x, this.pos.z - s.z) / 45, 3.6, 16); } return 3;
  }
}
// how far a point is from a piece of a line
function segDist(px, py, pz, a, b) { const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, t = clamp(((px - a.x) * ex + (py - a.y) * ey + (pz - a.z) * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1); return Math.hypot(px - (a.x + ex * t), py - (a.y + ey * t), pz - (a.z + ez * t)); }
// did something turning from angle a0 to a1 go past the angle b (give or take w)?
function passed(a0, a1, b, w) { const d0 = wrapAngle(b - a0), d1 = wrapAngle(b - a1); if (Math.abs(d0) < w || Math.abs(d1) < w) return true; return Math.sign(d0) !== Math.sign(d1) && Math.abs(d0) < 1.5 && Math.abs(d1) < 1.5; }
