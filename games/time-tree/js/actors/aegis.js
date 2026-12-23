// AEGIS, the Guardian of Neon City: the city's guardian machine (aegis_model.js), with the Gloom inside it.
// It woke under the field of Antler Stadium when the last Heartline Relay was lit. Step onto the field and it
// rises; walls of hard light close round the field: there is no leaving until one of you falls.
//   1  Guardian Protocol: its shield turns every blow from in front (get round to its side or its back). It
//      thrusts its lance (and is open for a moment after), rushes behind its shield (bait the rush into the
//      lit relay in the middle of the field: the Tree's light shocks the Gloom in it and it is stunned), and
//      throws hexagons of hard light that burst where they land.
//   2  (below two thirds) Overload: the shield breaks into seven hexagons that circle low round it like a
//      turning fence: they throw Sprig back and turn blows from outside, so slip in through a gap. Its eye
//      drags a beam of light round the field (jump over it), its lance sweeps low all round (stay in close
//      to its skirt, or jump), and Glitch Drones come to help it.
//   3  (below a third) Gloom Core: its chest opens on the Gloom inside (strike the core from the front for
//      more damage). It flies up on its thrusters and slams down (jump the shockwaves); the beam sweeps twice.
// Beaten, the Gloom pours out of it and it wakes as itself, cyan again. Then it shows Sprig the last thing it
// saw before it was put to sleep: the Dark King, a hundred years ago (the dialogue calls memory()).
import { THREE, glowMat, clamp, lerp, damp, dampAngle, wrapAngle, smooth, TAU, rand } from '../core/engine.js';
import { AegisModel, HEX_R, FENCE_R, FENCE_S } from './aegis_model.js';
import { DarkKing } from './darkking.js';
import { Enemy } from './enemies.js';
import { Cinema, titleCard } from '../game/cinema.js';
import { ringMat, bandMat, stripMat, hexWallMat } from './boss_marks.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _d = new V();
const HP = 3200, WALL_R = 42, HERO_R = 40.4, BOSS_R = 35, RELAY_R = 2.6, BODY_R = 1.75, WAKE_R = 37;
const ATTACK = { thrust: 26, rush: 30, mine: 16, sweep: 22, beam: 20, slam: 24, zap: 6 };
const SWEEP = [3.5, 7.6];        // the low lance sweep reaches the ground between these distances
const SHIELD_ARC = 1.1;          // blows from within this angle of its face meet the shield (phase 1)
const FIGHT = new Set(['stalk', 'thrustWind', 'thrust', 'recover', 'rushWind', 'rush', 'skid', 'shocked', 'stagger', 'volleyWind', 'volley', 'beamWind', 'beam', 'sweepWind', 'sweep', 'lift', 'hang', 'fall', 'grounded']);
const OPEN = new Set(['recover', 'shocked', 'stagger', 'grounded', 'skid']);

// a hologram: see-through cyan light with lines running up it (AEGIS's memory of the Dark King)
function holoMat() {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: 0 } },
    vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t; uniform float a; varying vec3 vW; varying vec3 vN;
      void main(){ float lines = 0.55 + 0.45 * sin(vW.y * 38. - t * 6.);
        float fres = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.6);
        float flick = 0.85 + 0.15 * sin(t * 37.) * sin(t * 13.);
        float k = (0.18 + fres * 0.9) * lines * flick * a;
        gl_FragColor = vec4(vec3(0.35, 0.95, 1.0) * k * 1.6, k); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false
  });
}

export class Aegis {
  constructor(app, era) {
    this.app = app; this.era = era;
    const S = era.stadium; this.c = new V(S.x, era.groundAt(S.x, S.z), S.z); this.gy = this.c.y;
    // where it sleeps under the field (and rises), between the relay in the middle and the stands
    this.home = new V(S.x + Math.cos(0.9) * 20, this.gy, S.z + Math.sin(0.9) * 20);
    this.id = 'aegis'; this.name = 'AEGIS'; this.title = 'Guardian of Neon City'; this.kind = 'boss';
    this.maxHp = HP; this.hp = HP; this.r = BODY_R; this.top = 5; this.K = { dmg: ATTACK.mine, name: 'AEGIS', elite: true };
    this.pos = this.home.clone(); this.vel = new V(); this.alt = 0; this.yaw = Math.atan2(this.c.x - this.home.x, this.c.z - this.home.z);
    this.state = 'dormant'; this.st = 0; this.t = 0; this.alive = true; this.awake = false; this.phase = 1; this.cool = 2;
    this.poise = 260; this.flash = 0; this.dir = new V(0, 0, 1); this.last = ''; this.fights = 0; this.aimAt = new V();
    const M = this.m = new AegisModel(); era.scene.add(M.root);
    // what Sprig's sword hits
    this.proxy = { kind: 'boss', alive: true, state: '', pos: new V(), r: BODY_R + 0.15, top: 5, K: this.K, hit: (d, dir, o) => this.hit(d, dir, o), t: 0 };
    // marks on the ground
    const sc = era.scene, plane = (s) => new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2);
    this.mark = new THREE.Mesh(plane(20), ringMat('#ff4fd8')); this.mark.visible = false; this.mark.frustumCulled = false; sc.add(this.mark);
    this.band = new THREE.Mesh(plane(16), bandMat('#ff4fd8')); this.band.visible = false; this.band.frustumCulled = false; sc.add(this.band);
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); sg.translate(0, 0, -0.5);
    this.strip = new THREE.Mesh(sg, stripMat('#ff4fd8')); this.strip.visible = false; this.strip.frustumCulled = false; sc.add(this.strip);
    this.ringGeo = plane(2); this.waves = []; this.mines = []; this.zapT = 0;
    // a hexagon of hard light (thrown in a volley)
    this.mineGeo = new THREE.CircleGeometry(0.5, 6); this.mineRim = new THREE.RingGeometry(0.4, 0.52, 6);
    // the beam: a ray from the eye down to the ground, and a bar of light lying along the ground to the wall
    this.beamMat = glowMat('#ff6ae0', { add: true, opacity: 0.95, depthWrite: false });
    const ray = new THREE.CylinderGeometry(0.16, 0.24, 1, 10, 1, true); ray.translate(0, 0.5, 0); ray.rotateX(Math.PI / 2);
    this.ray = new THREE.Mesh(ray, this.beamMat); this.ray.visible = false; this.ray.frustumCulled = false; sc.add(this.ray);
    const bar = new THREE.BoxGeometry(0.42, 0.42, 1); bar.translate(0, 0, 0.5);
    this.bar = new THREE.Mesh(bar, this.beamMat); this.bar.visible = false; this.bar.frustumCulled = false; sc.add(this.bar);
    const barGlow = new THREE.BoxGeometry(1.4, 1.1, 1); barGlow.translate(0, 0, 0.5);
    this.barGlow = new THREE.Mesh(barGlow, glowMat('#ff6ae0', { add: true, opacity: 0.25, depthWrite: false })); this.bar.add(this.barGlow);
    // the walls of hard light round the field (down in the ground until the fight starts)
    const wg = new THREE.CylinderGeometry(WALL_R, WALL_R, 14, 120, 1, true); wg.translate(0, 7, 0);
    this.wall = new THREE.Mesh(wg, hexWallMat('#c45aff', WALL_R * TAU)); this.wall.position.copy(this.c); this.wall.visible = false; this.wall.frustumCulled = false; this.wall.renderOrder = 3; sc.add(this.wall);
    this.wallK = 0; this.wallWant = 0;
    // the hatch in the field it rises from: a ring of hexagons that light up
    this.hatch = new THREE.Mesh(plane(1), ringMat('#c45aff')); this.hatch.position.set(this.home.x, this.gy + 0.12, this.home.z); this.hatch.visible = false; sc.add(this.hatch);
    // the hologram of the Dark King (its memory)
    this.holo = null;
    if (app.prog.flags.aegis) this.setFree(); else this.sleep();
    this.place();
  }
  get freed() { return !!this.app.prog.flags.aegis; }
  // the fight's walls, for the camera (it stays inside them while they stand)
  get arena() { return this.wallK > 0.3 ? (this._arena || (this._arena = { x: this.c.x, z: this.c.z, r: WALL_R - 0.8 })) : null; }
  // it only wakes once the city is lit (Vesper says so)
  get stirring() { return !!this.app.prog.flags.aegisAwake && !this.freed; }
  sync() { this.clearAttack(); this.wallK = 0; this.wall.visible = false; if (this.freed) this.setFree(); else this.sleep(); this.place(); }

  // ---------- states ----------
  sleep() {
    this.name = 'AEGIS'; this.title = 'The Gloom in the Machine';
    this.state = 'dormant'; this.st = 0; this.awake = false; this.hp = this.maxHp; this.phase = 1; this.poise = 260; this.alt = 0;
    this.pos.copy(this.home); this.yaw = Math.atan2(this.c.x - this.home.x, this.c.z - this.home.z);
    this.m.setCorrupt(1); Object.assign(this.m.a, { sink: 0, lean: 0, split: 0, chest: 0, lance: 0, sweep: 0, bash: 0, shieldUp: 1, thrust: 0, gone: 0 });
    this.m.root.visible = false; this.wallWant = 0; this.clearAttack();
    if (this.app.combat.boss === this) this.app.combat.boss = null;
    this.app.hud.boss(null);
  }
  // (smooth: just freed, its shield still forming again; otherwise straight into its standing pose)
  setFree(smooth = false) {
    this.name = 'AEGIS'; this.title = 'Guardian of Neon City';
    this.state = 'free'; this.awake = false; this.alive = true; this.alt = 0; this.m.root.visible = true; this.wallWant = 0;
    this.pos.copy(this.home); this.yaw = Math.atan2(this.c.x - this.home.x, this.c.z - this.home.z);
    this.m.setCorrupt(0); Object.assign(this.m.a, { sink: 0, lean: 0, chest: 0, lance: 0, sweep: 0, bash: 0, thrust: 0, eye: 1, glow: 1 });
    if (!smooth) Object.assign(this.m.a, { split: 0, gone: 0, shieldUp: 0.35 });
    if (this.app.combat.boss === this) this.app.combat.boss = null;
  }
  // Sprig stepped onto the field: it rises (a film the first time)
  wake() {
    const app = this.app, P = app.player; this.fights++;
    this.state = 'rise'; this.st = 0; this.hp = this.maxHp; this.phase = 1; this.poise = 260; this.alt = -9;
    this.pos.copy(this.home); this.m.root.visible = true; this.m.setCorrupt(1);
    Object.assign(this.m.a, { sink: 0, lean: 0.1, split: 0, chest: 0, lance: 0, sweep: 0, bash: 0, shieldUp: 0, thrust: 0, gone: 0, eye: 0.2 });
    app.combat.boss = this; this.awake = true;
    app.bus.emit('bossWake', { id: 'aegis' });
    const toH = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); this.yaw = toH;
    if (this.fights > 1) {
      // it remembers you: no film this time, it rises straight out of the field
      this.alt = -8; this.wallWant = 1; this.state = 'reRise'; this.st = 0; this.cool = 1.5; this.m.a.eye = 1; this.m.a.shieldUp = 1;
      app.bus.emit('aegisRise'); app.bus.emit('aegisWall'); app.bus.emit('bossStart', { id: 'aegis' }); titleCard('THE GLOOM IN THE MACHINE', 'AEGIS', '', 2600);
      return;
    }
    const eye = () => this.m.eyeWorld(new V());
    const side = new V(Math.cos(toH), 0, -Math.sin(toH));
    this.hatch.visible = true;
    new Cinema(app, {
      mood: 'cityboss', bound: { x: this.c.x, z: this.c.z, r: 40 },
      shots: [
        // the field trembles, a ring of hexagons lights up in the grass
        { dur: 2.6, cam: (k) => { const p = new V(P.pos.x - Math.sin(toH) * 5 + side.x * 2, P.pos.y + 2.4 + k * 0.6, P.pos.z - Math.cos(toH) * 5 + side.z * 2); return [p, this.home.clone().setY(this.gy + 1 + k * 2)]; }, blendIn: 0.6 },
        // it rises out of the ground
        { dur: 3.2, fov: 52, cam: (k) => { const f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), s = new V(f.z, 0, -f.x); const p = this.home.clone().addScaledVector(f, 14 - k * 3).addScaledVector(s, 5).setY(this.gy + 1.2 + k * 2.5); return [p, this.home.clone().setY(this.gy + 2.5 + this.alt * 0.4 + k * 3)]; } },
        // its eye opens, violet
        { dur: 2.0, fov: 40, cam: (k) => { const e = eye(), f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); return [e.clone().addScaledVector(f, 5.5 - k * 1.2).setY(e.y - 0.4), e]; } },
        // the walls of light rise round the field
        { dur: 2.4, cam: (k) => { const p = new V(P.pos.x - Math.sin(toH) * 9, P.pos.y + 5 + k * 1.5, P.pos.z - Math.cos(toH) * 9); return [p, this.pos.clone().setY(this.gy + 4)]; }, blendIn: 1.0 }
      ],
      events: [
        { at: 0.2, fn: (C) => { C.shake = 0.35; app.bus.emit('aegisRumble'); } },
        { at: 2.4, fn: (C) => { this.state = 'rising'; C.shake = 0.6; app.bus.emit('aegisRise'); } },
        { at: 5.8, fn: () => { this.m.a.eye = 2.2; app.bus.emit('aegisEye'); app.fx.burst('spark', eye().x, eye().y, eye().z, 24, 6, { col: [2.6, 1.0, 3.2] }); } },
        { at: 6.6, must: true, fn: () => { this.alt = 0; this.wallWant = 1; app.bus.emit('aegisWall'); } },
        { at: 7.0, fn: () => titleCard('THE GLOOM IN THE MACHINE', 'AEGIS', 'Guardian of Neon City', 3600) },
        { at: 9.6, must: true, fn: () => { app.bus.emit('bossStart', { id: 'aegis' }); } }
      ],
      update: (dt) => {
        if (this.state === 'rising') { this.alt = Math.min(0, this.alt + dt * 3.4); if (Math.random() < dt * 30) app.fx.one('dust', this.home.x + rand(-3, 3), this.gy + 0.3, this.home.z + rand(-3, 3), rand(-2, 2), rand(1, 3), rand(-2, 2)); }
        this.m.a.eye = Math.max(this.m.a.eye, 0.2); this.yaw = dampAngle(this.yaw, Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), 2, 1 / 60);
      },
      onEnd: () => { this.alt = 0; this.hatch.visible = false; this.wallWant = 1; this.m.a.eye = 1; this.m.a.shieldUp = 1; if (this.state === 'rise' || this.state === 'rising') { this.state = 'stalk'; this.st = 0; this.cool = 1.2; } }
    }).start();
  }
  // knocked out in the fight (or gone): it sinks back under the field, to rise again next time
  reset() {
    if (this.state === 'free' || this.state === 'purify') return;
    this.clearAttack(); this.sleep(); this.wallK = 0; this.wall.visible = false;
  }
  clearAttack() {
    this.mark.visible = this.band.visible = this.strip.visible = this.ray.visible = this.bar.visible = false;
    for (const w of this.waves) w.m.removeFromParent(); this.waves = [];
    for (const n of this.mines) { n.m.removeFromParent(); if (n.ring) n.ring.removeFromParent(); } this.mines = [];
    this.m.a.thrust = 0; this.m.a.bash = 0; this.m.a.sweep = 0; this.m.a.lance = 0;
  }

  // ---------- being hit ----------
  hit(dmg, dir, o = {}) {
    const st = this.state;
    if (!this.awake || !FIGHT.has(st)) return false;
    const P = this.app.player.pos, toP = Math.atan2(P.x - this.pos.x, P.z - this.pos.z), off = Math.abs(wrapAngle(toP - this.yaw));
    if (!OPEN.has(st)) {
      // phase 1: the shield turns blows from in front; phase 2: the circling hexagons do
      if (this.phase === 1 && off < SHIELD_ARC && this.m.a.shieldUp > 0.5) { this.block(dmg, o, null); return false; }
      if (this.phase === 2 && this.m.a.split > 0.8 && Math.hypot(P.x - this.pos.x, P.z - this.pos.z) > FENCE_R - 0.6) {
        const w = Math.atan((HEX_R * FENCE_S) / FENCE_R) + 0.05;
        for (let i = 0; i < 7; i++) { const an = this.yaw + this.m.a.spin + i / 7 * TAU; if (Math.abs(wrapAngle(toP - an)) < w) { this.block(dmg, o, i); return false; } }
      }
    }
    let k = st === 'shocked' ? 1.6 : st === 'stagger' ? 1.35 : st === 'grounded' ? 1.3 : 1;
    const core = this.phase === 3 && off < 0.85;
    if (core) k *= 1.4;
    const d = Math.round(dmg * k);
    this.hp = Math.max(0, this.hp - d); this.flash = 0.12; this.proxy.lastDmg = d; this.proxy.lastHit = this.t;
    if (core) { const c = this.m.coreWorld(_a); this.app.fx.burst('gloommote', c.x, c.y, c.z, 6, 3); }
    this.poise -= (o.stagger ?? dmg) * (st === 'rush' ? 0.3 : 1);
    if (this.hp <= 0) { this.beaten(); return true; }
    if (this.phase === 1 && this.hp < this.maxHp * 0.66) { this.phase = 2; this.clearAttack(); this.state = 'overload'; this.st = 0; return true; }
    if (this.phase === 2 && this.hp < this.maxHp * 0.33) { this.phase = 3; this.clearAttack(); this.state = 'breach'; this.st = 0; return true; }
    if (this.poise <= 0 && !OPEN.has(st)) {
      this.poise = 260 + this.phase * 40; this.clearAttack(); this.state = 'stagger'; this.st = 0;
      this.app.fx.burst('spark', this.pos.x, this.gy + 4, this.pos.z, 24, 7, { col: [1.4, 2.8, 3.2] }); this.app.cam.shake(0.35);
      this.app.combat.num(_a.set(this.pos.x, this.gy + 7.2, this.pos.z), 'BROKEN!', 'parry'); this.app.bus.emit('bossBreak');
    }
    return true;
  }
  // a blow turned by the shield (or a hexagon): a clang, sparks, and Sprig bounces back a little
  block(dmg, o, i) {
    const app = this.app, P = app.player;
    if (this.phase === 1) this.poise -= (o.stagger ?? dmg) * 0.25;
    // (the sparks fly where the blade meets it: the hexagon nearest Sprig's sword)
    let at = i === null ? null : this.m.panelWorld(i, _a);
    if (!at) { let bd = 1e9; const sx = P.pos.x + Math.sin(P.yaw) * 1.2, sz = P.pos.z + Math.cos(P.yaw) * 1.2, sy = P.pos.y + 1; for (let k = 0; k < 7; k++) { const h = this.m.panelWorld(k, _d), dd = (h.x - sx) ** 2 + (h.y - sy) ** 2 + (h.z - sz) ** 2; if (dd < bd) { bd = dd; _a.copy(h); } } at = _a; }
    app.fx.burst('spark', at.x, at.y, at.z, 14, 6, { col: this.phase === 1 ? [1.4, 2.6, 3.2] : [2.6, 1.2, 3.2] });
    if ((this.blockT || 0) < this.t) { this.blockT = this.t + 0.25; app.combat.num(_b.set(at.x, at.y + 1, at.z), 'BLOCKED', 'slip'); app.bus.emit('aegisBlock', { at: at.clone() }); }
    app.combat.hitstop = Math.max(app.combat.hitstop, 0.04); app.cam.shake(0.08);
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dd = Math.hypot(dx, dz) || 1;
    if (P.vel) { P.vel.x += dx / dd * 5; P.vel.z += dz / dd * 5; }
  }

  // ---------- each frame ----------
  update(dt, rdt) {
    const app = this.app, P = app.player, a = this.m.a;
    this.t += dt; this.st += dt; this.proxy.t = this.t;
    // the walls of light
    this.wallK = damp(this.wallK, this.wallWant, this.wallWant ? 2.6 : 1.4, rdt);
    this.wall.visible = this.wallK > 0.01; this.wall.position.y = this.gy - 14 * (1 - this.wallK);
    const wu = this.wall.material.uniforms; wu.a.value = this.wallK; wu.t.value = this.t;
    wu.col.value.set(this.phase >= 3 ? '#ff5ad0' : '#c45aff');
    if (this.hatch.visible) { const u = this.hatch.material.uniforms; this.hatch.scale.setScalar(9); u.R.value = 0.42; u.W.value = 0.05; u.fill.value = 1; u.arc.value = 7; u.t.value = this.t; u.a.value = 0.6 + Math.sin(this.t * 14) * 0.3; }
    const dc = Math.hypot(P.pos.x - this.c.x, P.pos.z - this.c.z);
    if (this.state === 'dormant') {
      // asleep under the field: a violet glow pulses in the grass where it lies, once the city is lit
      this.hatch.visible = this.stirring && dc < 140;
      if (this.stirring && dc < WAKE_R && app.state === 'play' && P.mode !== 'ko' && Math.abs(P.pos.y - this.gy) < 4) { this.hatch.visible = true; this.wake(); }
    } else if (this.state === 'free') this.freeIdle(dt);
    else if (this.awake) this.fight(dt, dc);
    this.place(dt);
    // flash when hit
    if (this.flash > 0) this.flash -= dt;
    this.m.mats.armor.emissive.setRGB(this.flash > 0 ? 0.9 : 0, this.flash > 0 ? 0.8 : 0, this.flash > 0 ? 1.0 : 0);
    this.aimAt.set(this.pos.x, this.gy + this.alt + 3.9, this.pos.z);
    if (this.holo) this.updateHolo(dt);
    app.hud.boss(this.awake && (FIGHT.has(this.state) || this.state === 'reRise' || this.state === 'overload' || this.state === 'breach') ? this : null);
  }
  place(dt = 0) {
    const R = this.m.root;
    R.position.set(this.pos.x, this.gy + this.alt, this.pos.z); R.rotation.y = this.yaw;
    this.m.update(dt);
  }

  // the fight's brain
  fight(dt, dc) {
    const app = this.app, P = app.player, a = this.m.a;
    if (this.state === 'purify' || this.state === 'rise' || this.state === 'rising') { this.vel.set(0, 0, 0); return; }
    if (this.state === 'reRise') {
      this.alt = Math.min(0, this.alt + dt * 5.5); this.yaw = dampAngle(this.yaw, Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), 2, dt);
      if (Math.random() < dt * 30) app.fx.one('dust', this.pos.x + rand(-3, 3), this.gy + 0.3, this.pos.z + rand(-3, 3), rand(-2, 2), rand(1, 3), rand(-2, 2));
      if (this.alt >= 0) { this.state = 'stalk'; this.st = 0; this.cool = 1.2; app.bus.emit('aegisEye'); }
      return;
    }
    const toP = _a.set(P.pos.x - this.pos.x, 0, P.pos.z - this.pos.z), d = toP.length();
    if (d > 1e-4) toP.multiplyScalar(1 / d);
    const fwd = _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), facing = fwd.dot(toP);
    const fast = this.phase >= 3 ? 0.8 : 1;
    // Sprig can't leave the field: the wall of light throws Sprig back
    if (P.mode !== 'ko') {
      if (dc > HERO_R) {
        const ux = (P.pos.x - this.c.x) / dc, uz = (P.pos.z - this.c.z) / dc;
        P.pos.x = this.c.x + ux * HERO_R; P.pos.z = this.c.z + uz * HERO_R;
        if (dc > HERO_R + 0.3 && this.zapT < this.t) { this.zapT = this.t + 1; P.hurt(ATTACK.zap, _c.set(P.pos.x + ux, P.pos.y, P.pos.z + uz), 8); app.fx.burst('spark', P.pos.x + ux, P.pos.y + 1, P.pos.z + uz, 12, 5, { col: [2.6, 1.2, 3.2] }); app.bus.emit('aegisZap'); }
      }
      if (dc > 75) { this.reset(); return; }
    }
    let face = null, turn = this.phase === 1 ? 1.5 : this.phase === 2 ? 2.1 : 2.6, move = 0;
    // the pose it falls back to
    a.lean = damp(a.lean, 0, 4, dt); a.sink = damp(a.sink, 0, 4, dt); a.bash = damp(a.bash, 0, 6, dt); a.sweep = damp(a.sweep, 0, 6, dt); a.thrust = damp(a.thrust, 0, 3, dt);
    a.eye = damp(a.eye, 1, 3, dt); a.glow = damp(a.glow, 1, 3, dt); a.twist = damp(a.twist, 0, 4, dt);
    a.shieldUp = damp(a.shieldUp, this.phase === 1 && !OPEN.has(this.state) ? 1 : 0, 5, dt);
    // (against a small foe close in front, or charging, the shield comes down low to meet Sprig's blade)
    const braced = this.phase === 1 && !OPEN.has(this.state) && ((d < 9.5 && facing > -0.1) || this.state === 'rushWind' || this.state === 'rush');
    a.brace = damp(a.brace, braced ? 1 : 0, 4, dt);
    a.split = damp(a.split, this.phase >= 2 ? 1 : 0, 2.2, dt); a.gone = damp(a.gone, this.phase >= 3 ? 1 : 0, 1.8, dt);
    a.chest = damp(a.chest, this.phase >= 3 || this.state === 'shocked' ? 1 : 0, 3, dt);
    a.spin += dt * (this.phase >= 2 ? 0.6 : 0.4);   // (slow enough to slip through a gap in the fence)
    if (this.state !== 'thrustWind' && this.state !== 'thrust') a.lance = damp(a.lance, 0, 5, dt);
    switch (this.state) {
      case 'stalk': {
        face = Math.atan2(toP.x, toP.z);
        const want = d > 15 ? 1 : d < 8 ? -0.7 : 0, side = Math.sin(this.t * 0.4) > 0 ? 1 : -1;
        const mv = _c.set(toP.x * want - toP.z * side * 0.55, 0, toP.z * want + toP.x * side * 0.55);
        move = mv.length() > 0.05 ? (this.phase >= 3 ? 5 : 4) : 0;
        if (move) { this.vel.x = damp(this.vel.x, mv.x / mv.length() * move, 3, dt); this.vel.z = damp(this.vel.z, mv.z / mv.length() * move, 3, dt); }
        this.cool -= dt;
        if (this.cool <= 0 && P.mode !== 'ko') this.choose(d, facing);
        break;
      }
      // ---- the lance thrust: drawn back while a strip shows its reach, then a lunge ----
      case 'thrustWind': {
        a.lance = damp(a.lance, -1, 7, dt); a.eye = 1.6;
        if (this.st < 0.5 * fast) { face = Math.atan2(toP.x, toP.z); turn = 5; }
        this.dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.showStrip(11.5, 2.6, this.st / (0.75 * fast));
        if (this.st >= 0.75 * fast) { this.state = 'thrust'; this.st = 0; this.hitDone = false; this.strip.visible = false; app.bus.emit('aegisThrust'); }
        break;
      }
      case 'thrust': {
        const k = clamp(this.st / 0.22, 0, 1); a.lance = lerp(-1, 1, Math.min(1, k * 1.4)); a.lean = 0.18;
        if (this.st < 0.22) { this.vel.x = this.dir.x * 20; this.vel.z = this.dir.z * 20; }
        if (!this.hitDone && k > 0.3 && P.mode !== 'ko') {
          // (the blade itself has to reach Sprig: a thrust that passes over Sprig's head misses)
          const tip = this.m.lanceAt(1, _c), hand = this.m.lanceAt(0.2, _d);
          if (segDist3(P.pos.x, P.pos.y + 0.65, P.pos.z, hand, tip) < 1.15) { this.hitDone = true; P.hurt(this.dmg('thrust'), this.pos, 14); app.cam.shake(0.35); }
        }
        if (this.st % 0.04 < dt && this.st < 0.3) { const p = this.m.lanceAt(rand(0.4, 1), _c); app.fx.one('spark', p.x, p.y, p.z, 0, 0.5, 0, { col: [2.6, 1.2, 3.2] }); }
        if (this.st > 0.35) { this.state = 'recover'; this.st = 0; this.recoverFor = 0.95 * fast; }
        break;
      }
      case 'recover': {
        // open for a moment: the shield is down
        if (this.st > (this.recoverFor || 0.9)) { this.state = 'stalk'; this.st = 0; this.cool = rand(0.8, 1.5) * fast; }
        break;
      }
      // ---- the shield rush: a strip shows its path, then it charges; into the relay, it is shocked ----
      case 'rushWind': {
        a.bash = 0.6; a.lean = 0.25; a.eye = 1.5;
        if (this.st < 0.7 * fast) { face = Math.atan2(toP.x, toP.z); turn = 4; }
        this.dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.showRush(this.st / (1.0 * fast));
        if (this.st % 0.12 < dt) app.fx.burst('dust', this.pos.x - this.dir.x * 1.5, this.gy + 0.3, this.pos.z - this.dir.z * 1.5, 3, 2.4, { up: 0.5 });
        if (this.st >= 1.0 * fast) { this.state = 'rush'; this.st = 0; this.hitDone = false; this.strip.visible = false; app.bus.emit('aegisRush'); app.cam.shake(0.15); }
        break;
      }
      case 'rush': {
        a.bash = 1; a.lean = 0.32; a.thrust = 0.6; face = Math.atan2(this.dir.x, this.dir.z); turn = 0.5;
        const v = Math.min(this.phase >= 3 ? 25 : 22, 6 + this.st * 60);
        this.vel.x = this.dir.x * v; this.vel.z = this.dir.z * v;
        if (this.st % 0.06 < dt) app.fx.burst('dust', this.pos.x - this.dir.x * 1.6, this.gy + 0.3, this.pos.z - this.dir.z * 1.6, 3, 2, { up: 0.6 });
        if (!this.hitDone && P.mode !== 'ko' && Math.hypot(P.pos.x - (this.pos.x + this.dir.x * 1.2), P.pos.z - (this.pos.z + this.dir.z * 1.2)) < 2.6 && P.pos.y - this.gy < 3.5) { this.hitDone = true; P.hurt(this.dmg('rush'), this.pos, 18); app.cam.shake(0.45); }
        // into the relay: the Tree's light shocks the Gloom in it
        const fx = this.pos.x + this.dir.x * 1.6, fz = this.pos.z + this.dir.z * 1.6;
        if (Math.hypot(fx - this.c.x, fz - this.c.z) < RELAY_R + 0.8) { this.shock(); break; }
        if (Math.hypot(fx - this.c.x, fz - this.c.z) > BOSS_R + 2.5 || this.st > 2.4) { this.state = 'skid'; this.st = 0; app.bus.emit('aegisSkid'); }
        break;
      }
      case 'skid': {
        this.vel.x = damp(this.vel.x, 0, 5, dt); this.vel.z = damp(this.vel.z, 0, 5, dt); a.lean = -0.15;
        if (this.st % 0.06 < dt) app.fx.burst('dust', this.pos.x, this.gy + 0.2, this.pos.z, 3, 2.5, { up: 0.4 });
        if (this.st > 0.7) { face = Math.atan2(toP.x, toP.z); turn = 3; }
        if (this.st > 1.2) { this.state = 'stalk'; this.st = 0; this.cool = rand(1, 1.8) * fast; }
        break;
      }
      case 'shocked': {
        // the relay's light crackles over it; it sags, the chest opens, the shield drops
        a.sink = 0.55; a.lean = 0.3; a.eye = 0.4 + Math.random() * 0.8; a.headPitch = 0.3;
        this.vel.multiplyScalar(Math.exp(-6 * dt));
        if (Math.random() < dt * 14) { const p = _c.set(this.pos.x + rand(-1.6, 1.6), this.gy + rand(1.5, 6), this.pos.z + rand(-1.6, 1.6)); app.fx.burst('spark', p.x, p.y, p.z, 5, 4, { col: [1.4, 3.2, 1.6] }); }
        if (this.st > (this.phase >= 3 ? 3.0 : 3.6)) { this.state = 'stalk'; this.st = 0; this.cool = 0.6; a.headPitch = 0; }
        break;
      }
      case 'stagger': {
        a.sink = 0.4; a.lean = 0.22; a.headPitch = 0.2;
        this.vel.multiplyScalar(Math.exp(-6 * dt));
        if (this.st > 2.2) { this.state = 'stalk'; this.st = 0; this.cool = 0.5; a.headPitch = 0; }
        break;
      }
      // ---- the volley: hexagons of hard light thrown up, bursting where they land ----
      case 'volleyWind': {
        face = Math.atan2(toP.x, toP.z); turn = 3; a.glow = 1.8; a.eye = 1.4;
        if (this.st >= 0.6 * fast) { this.state = 'volley'; this.st = 0; this.shot = 0; this.shots = this.phase >= 3 ? 10 : this.phase >= 2 ? 8 : 5; }
        break;
      }
      case 'volley': {
        face = Math.atan2(toP.x, toP.z); turn = 3; a.glow = 1.6;
        if (this.shot < this.shots && this.st > this.shot * 0.12) { this.throwMine(this.shot); this.shot++; }
        if (this.st > this.shots * 0.12 + 0.5) { this.state = 'stalk'; this.st = 0; this.cool = rand(1.2, 2) * fast; }
        break;
      }
      // ---- the beam: the eye drags a bar of light round the field ----
      case 'beamWind': {
        a.eye = 1.4 + this.st * 1.6; a.headPitch = 0.25; face = this.beamFrom; turn = 3;
        // (a wedge over the ground it will sweep: from where the beam starts round to where it stops)
        const u = this.mark.material.uniforms; this.mark.visible = true; this.mark.position.set(this.pos.x, this.gy + 0.18, this.pos.z); this.mark.rotation.y = this.beamFrom + this.beamDir * 1.65;
        const sc = 4.2; this.mark.scale.setScalar(sc); u.R.value = 38 / sc; u.W.value = 0.35; u.fill.value = 0.6; u.arc.value = 1.7; u.t.value = this.t; u.a.value = clamp(this.st * 1.4, 0, 1) * (0.5 + Math.sin(this.t * 18) * 0.25);
        if (this.st >= 1.2 * fast) { this.state = 'beam'; this.st = 0; this.mark.visible = false; this.beamA = this.beamFrom; this.beamPass = 0; app.bus.emit('aegisBeam'); }
        break;
      }
      case 'beam': {
        const passes = this.phase >= 3 ? 2 : 1, span = 3.3, speed = this.phase >= 3 ? 1.75 : 1.45;
        const prev = this.beamA; this.beamA += this.beamDir * speed * dt;
        if (Math.abs(this.beamA - this.beamFrom) >= span) {
          this.beamPass++;
          if (this.beamPass >= passes) { this.state = 'stalk'; this.st = 0; this.cool = rand(1, 1.8) * fast; this.ray.visible = this.bar.visible = false; a.headPitch = 0; break; }
          this.beamDir = -this.beamDir; this.beamFrom = this.beamA; app.bus.emit('aegisBeam');
        }
        face = this.beamA; turn = 30; a.headPitch = 0.3; a.eye = 2.4;
        this.drawBeam(); this.beamHits(prev, this.beamA);
        break;
      }
      // ---- the low sweep: the lance swung all round at the ground ----
      case 'sweepWind': {
        a.sweep = Math.min(1, this.st / (0.5 * fast)); a.sink = 0.85 * a.sweep; face = Math.atan2(toP.x, toP.z); turn = 2;
        this.band.visible = true; this.band.position.set(this.pos.x, this.gy + 0.17, this.pos.z);
        const u = this.band.material.uniforms; u.R0.value = SWEEP[0]; u.R1.value = SWEEP[1]; u.t.value = this.t; u.a.value = clamp(this.st * 2, 0, 1) * (0.55 + Math.sin(this.t * 20) * 0.25);
        if (this.st >= 0.75 * fast) { this.state = 'sweep'; this.st = 0; this.sweepA = this.yaw; this.band.visible = false; app.bus.emit('aegisSweep'); }
        break;
      }
      case 'sweep': {
        a.sweep = 1; a.sink = 0.85;
        const prev = this.sweepA; const k = clamp(this.st / 0.6, 0, 1); this.sweepA = prev + (k < 1 ? TAU / 0.6 * dt : 0);
        this.yaw = this.sweepA;
        if (k < 1) this.sweepHits(prev, this.sweepA);
        if (this.st % 0.03 < dt && k < 1) { const p = this.m.lanceAt(rand(0.6, 1), _c); app.fx.one('spark', p.x, p.y, p.z, 0, 0.4, 0, { col: [2.6, 1.2, 3.2] }); }
        if (this.st > 0.6) { this.state = 'recover'; this.st = 0; this.recoverFor = 0.8 * fast; }
        break;
      }
      // ---- the slam (phase 3): up on its thrusters, then down on Sprig ----
      case 'lift': {
        a.thrust = 1; a.lean = -0.1; this.alt = lerp(0, 9, smooth(0, 1, this.st / (0.9 * fast)));
        this.vel.x = damp(this.vel.x, toP.x * 6, 3, dt); this.vel.z = damp(this.vel.z, toP.z * 6, 3, dt); face = Math.atan2(toP.x, toP.z);
        if (this.st % 0.05 < dt) { const t = this.m.thrusterWorld(this.st % 0.1 < 0.05 ? 1 : -1, _c); app.fx.one('spark', t.x, t.y, t.z, 0, -4, 0, { col: [2.6, 1.2, 3.2] }); }
        this.slamAt.set(P.pos.x, this.gy, P.pos.z);
        if (this.st >= 0.9 * fast) { this.state = 'hang'; this.st = 0; }
        break;
      }
      case 'hang': {
        a.thrust = 0.7; this.alt = 9 + Math.sin(this.st * 6) * 0.2; face = Math.atan2(toP.x, toP.z);
        if (this.st < 0.45 * fast) this.slamAt.set(P.pos.x, this.gy, P.pos.z);
        this.vel.x = damp(this.vel.x, (this.slamAt.x - this.pos.x) * 3, 6, dt); this.vel.z = damp(this.vel.z, (this.slamAt.z - this.pos.z) * 3, 6, dt);
        this.showMarkAt(this.slamAt, 4.5, 0.6, 1, this.st / (0.75 * fast));
        if (this.st >= 0.75 * fast) { this.state = 'fall'; this.st = 0; }
        break;
      }
      case 'fall': {
        a.thrust = 0; a.lean = 0.2; this.alt = Math.max(0, 9 - this.st * this.st * 120);
        this.vel.x = damp(this.vel.x, (this.slamAt.x - this.pos.x) * 4, 8, dt); this.vel.z = damp(this.vel.z, (this.slamAt.z - this.pos.z) * 4, 8, dt);
        if (this.alt <= 0) { this.landSlam(); this.state = 'grounded'; this.st = 0; }
        break;
      }
      case 'grounded': {
        a.sink = 0.5; a.lean = 0.25; this.vel.multiplyScalar(Math.exp(-8 * dt));
        if (this.phase >= 3 && this.st > 0.5 && !this.second) { this.second = true; this.shockwave(this.pos.x, this.pos.z, 1); }
        if (this.st > 1.5 * fast) { this.second = false; this.state = 'stalk'; this.st = 0; this.cool = rand(0.8, 1.4) * fast; }
        break;
      }
      // ---- new phases ----
      case 'overload': {
        a.eye = 2 + Math.sin(this.st * 30) * 0.5; a.lean = -0.15; a.glow = 2; this.vel.multiplyScalar(Math.exp(-6 * dt)); face = Math.atan2(toP.x, toP.z); turn = 2;
        if (this.st > 0.4 && !this.said) {
          this.said = true; app.cam.shake(0.7); app.combat.hitstop = Math.max(app.combat.hitstop, 0.05);
          app.fx.burst('spark', this.pos.x, this.gy + 4, this.pos.z, 40, 9, { col: [2.6, 1.2, 3.2] });
          app.bus.emit('aegisOverload'); app.hud.toast('AEGIS overloads! Its shield breaks into <b>seven hexagons</b>. Strike between them.', '#e070ff');
          this.summon([['drone', 2]]);
        }
        if (this.st > 2.6) { this.said = false; this.state = 'stalk'; this.st = 0; this.cool = 1; }
        break;
      }
      case 'breach': {
        a.eye = 2.4; a.lean = -0.25; a.glow = 2.2; this.vel.multiplyScalar(Math.exp(-6 * dt)); face = Math.atan2(toP.x, toP.z); turn = 2;
        if (this.st > 0.5 && !this.said) {
          this.said = true; app.cam.shake(0.9); app.combat.hitstop = Math.max(app.combat.hitstop, 0.06);
          const c = this.m.coreWorld(_c); app.fx.burst('gloom', c.x, c.y, c.z, 20, 4, { up: 0.6 }); app.fx.ring('gloommote', this.pos.x, this.gy + 1, this.pos.z, 2, 30, 10, { vy: 2 });
          app.bus.emit('aegisBreach'); app.hud.toast('Its chest opens on the <b>Gloom</b> inside. Strike the core from the front!', '#e070ff');
          this.summon([['hound', 1], ['holo', 1]]);
        }
        if (this.st > 2.8) { this.said = false; this.state = 'stalk'; this.st = 0; this.cool = 0.8; }
        break;
      }
    }
    if (this.state !== 'rush' && this.state !== 'stalk' && this.state !== 'thrust' && this.state !== 'lift' && this.state !== 'hang' && this.state !== 'fall') { this.vel.x = damp(this.vel.x, 0, 6, dt); this.vel.z = damp(this.vel.z, 0, 6, dt); }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    // inside the field, and never inside the relay
    const r = Math.hypot(this.pos.x - this.c.x, this.pos.z - this.c.z), lim = this.state === 'rush' ? BOSS_R + 3 : BOSS_R;
    if (r > lim) { this.pos.x = this.c.x + (this.pos.x - this.c.x) / r * lim; this.pos.z = this.c.z + (this.pos.z - this.c.z) / r * lim; }
    const rr = RELAY_R + BODY_R - 0.2;
    if (r < rr && r > 1e-3 && this.alt < 3) { this.pos.x = this.c.x + (this.pos.x - this.c.x) / r * rr; this.pos.z = this.c.z + (this.pos.z - this.c.z) / r * rr; }
    if (face !== null) this.yaw = dampAngle(this.yaw, face, turn, dt);
    this.updateMines(dt); this.updateWaves(dt);
    if (this.phase === 2 && a.split > 0.8 && a.gone < 0.2) this.fence(P);
    this.bump(P);
  }
  dmg(kind) { return Math.round(ATTACK[kind] * (this.phase >= 3 ? 1.15 : 1)); }
  choose(d, facing) {
    const ph = this.phase, opts = [];
    if (d < 13) opts.push(['thrust', ph === 1 ? 3 : 2]);
    if (d > 8) opts.push(['rush', ph === 1 ? 2.6 : 1.4]);
    opts.push(['volley', ph === 1 ? 1.8 : 1.6]);
    if (ph >= 2 && d > 5) opts.push(['beam', 2.4]);
    if (ph >= 2 && d < 7.5) opts.push(['sweep', 3]);
    if (ph >= 3) opts.push(['slam', 3]);
    let sum = 0; for (const o of opts) { if (o[0] === this.last) o[1] *= 0.3; sum += o[1]; }
    let r = Math.random() * sum, pick = opts[0][0]; for (const o of opts) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } }
    this.start(pick);
  }
  start(pick) {
    this.last = pick; this.st = 0;
    if (pick === 'thrust') this.state = 'thrustWind';
    else if (pick === 'rush') this.state = 'rushWind';
    else if (pick === 'volley') this.state = 'volleyWind';
    else if (pick === 'beam') { this.state = 'beamWind'; const P = this.app.player.pos, toP = Math.atan2(P.x - this.pos.x, P.z - this.pos.z); this.beamDir = Math.random() < 0.5 ? 1 : -1; this.beamFrom = toP - this.beamDir * 1.4; }
    else if (pick === 'sweep') this.state = 'sweepWind';
    else { this.state = 'lift'; this.slamAt = this.slamAt || new V(); this.app.bus.emit('aegisLift'); }
    this.app.bus.emit('aegisWind', { kind: pick });
  }
  // the turning fence of hexagons (phase 2): one that runs into Sprig throws Sprig back out
  fence(P) {
    if (P.mode === 'ko' || (this.fenceT || 0) > this.t || P.pos.y - this.gy > 2.4) return;
    const hw = HEX_R * FENCE_S + 0.45;
    for (let i = 0; i < 7; i++) {
      const h = this.m.panelWorld(i, _c);
      if (Math.hypot(P.pos.x - h.x, P.pos.z - h.z) > hw) continue;
      this.fenceT = this.t + 0.9;
      const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dd = Math.hypot(dx, dz) || 1, out = dd < FENCE_R ? -1 : 1;
      P.hurt(ATTACK.zap, _d.set(P.pos.x - dx / dd * out, P.pos.y, P.pos.z - dz / dd * out), 9);
      this.app.fx.burst('spark', h.x, h.y, h.z, 14, 6, { col: [2.6, 1.2, 3.2] }); this.app.bus.emit('aegisBlock', { at: h.clone() });
      return;
    }
  }
  // Sprig bumps into its hover skirt
  bump(P) {
    if (this.state === 'purify' || this.alt > 2.5 || !this.m.root.visible) return;
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dd = Math.hypot(dx, dz), m = BODY_R + 0.4;
    if (dd < m && dd > 1e-4 && P.pos.y - this.gy < 3) { P.pos.x += dx / dd * (m - dd); P.pos.z += dz / dd * (m - dd); }
  }
  targets() {
    this.proxy.pos.set(this.pos.x, this.gy + this.alt + (this.m.a.sink * -1), this.pos.z);
    this.proxy.alive = this.alive && this.awake && this.alt < 3; this.proxy.state = this.state === 'purify' ? 'dying' : '';
    return [this.proxy];
  }

  // ---------- attacks ----------
  // a strip from its front along its aim (the thrust), or to the wall or the relay (the rush)
  showStrip(L, W, k) {
    const S = this.strip, ox = this.pos.x + this.dir.x * 1.6, oz = this.pos.z + this.dir.z * 1.6;
    S.visible = true; S.position.set(ox, this.gy + 0.17, oz); S.rotation.y = Math.atan2(-this.dir.x, -this.dir.z); S.scale.set(W, 1, L);
    const u = S.material.uniforms; u.len.value = L; u.t.value = this.t; u.a.value = clamp(k * 1.5, 0, 1) * (0.7 + Math.sin(this.t * 18) * 0.3);
  }
  showRush(k) {
    const c = this.c, ox = this.pos.x + this.dir.x * 1.6, oz = this.pos.z + this.dir.z * 1.6;
    const b = (ox - c.x) * this.dir.x + (oz - c.z) * this.dir.z, cc = (ox - c.x) ** 2 + (oz - c.z) ** 2 - (BOSS_R + 2.5) ** 2;
    let L = Math.max(4, -b + Math.sqrt(Math.max(0, b * b - cc)));
    // (it stops at the relay if the relay is in its path)
    const tc = -b, closest = Math.hypot(ox + this.dir.x * tc - c.x, oz + this.dir.z * tc - c.z);
    if (tc > 0 && closest < RELAY_R + 0.8) L = Math.min(L, tc - Math.sqrt(Math.max(0, (RELAY_R + 0.8) ** 2 - closest * closest)) + 1);
    this.showStrip(L, 3.6, k);
  }
  showMarkAt(p, R, W, fill, k) {
    const M = this.mark, u = M.material.uniforms;
    M.visible = true; M.position.set(p.x, this.gy + 0.18, p.z); M.rotation.y = 0;
    const sc = Math.max(1, (R + W) / 10); M.scale.setScalar(sc);
    u.R.value = R / sc; u.W.value = W / sc; u.fill.value = fill; u.arc.value = 7; u.t.value = this.t; u.a.value = clamp(k * 1.6, 0, 1) * (0.6 + Math.sin(this.t * 20) * 0.25);
  }
  // the relay's light runs through it: stunned
  shock() {
    const app = this.app; this.state = 'shocked'; this.st = 0;
    this.vel.set(-this.dir.x * 4, 0, -this.dir.z * 4); this.poise = 260 + this.phase * 40;
    app.cam.shake(0.9); app.combat.hitstop = Math.max(app.combat.hitstop, 0.14);
    app.fx.burst('spark', this.c.x, this.gy + 4, this.c.z, 50, 12, { col: [1.4, 3.2, 1.6] }); app.fx.burst('magic', this.c.x, this.gy + 6, this.c.z, 24, 6);
    app.fx.burst('spark', this.pos.x, this.gy + 3, this.pos.z, 30, 9, { col: [3, 2.2, 1.2] });
    app.combat.num(_a.set(this.pos.x, this.gy + 7.2, this.pos.z), 'SHOCKED!', 'slip');
    app.bus.emit('aegisShock', { at: this.c.clone().setY(this.gy + 4) });
    if (!app.prog.flags.aegisShockTip) { app.prog.flags.aegisShockTip = 1; app.hud.toast('The relay\'s light <b>shocks the Gloom</b> out of it! Strike now!', '#9dffc0'); }
  }
  throwMine(i) {
    const app = this.app, P = app.player, from = this.phase >= 3 ? this.m.coreWorld(new V()) : this.m.panelWorld(i % 7, new V());
    // the first lands on Sprig (where Sprig is going), the rest round about
    const lead = P.vel ? 0.9 : 0, tx0 = P.pos.x + (P.vel ? P.vel.x * lead : 0), tz0 = P.pos.z + (P.vel ? P.vel.z * lead : 0);
    let tx = tx0, tz = tz0;
    if (i > 0) { const a = rand(0, TAU), r = rand(2.5, 8.5); tx = tx0 + Math.cos(a) * r; tz = tz0 + Math.sin(a) * r; }
    const rc = Math.hypot(tx - this.c.x, tz - this.c.z); if (rc > HERO_R - 1) { tx = this.c.x + (tx - this.c.x) / rc * (HERO_R - 1); tz = this.c.z + (tz - this.c.z) / rc * (HERO_R - 1); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(this.mineGeo, this.m.mats.face), new THREE.Mesh(this.mineRim, this.m.mats.rim)); g.position.copy(from); this.era.scene.add(g);
    const ring = new THREE.Mesh(this.ringGeo, ringMat('#ff4fd8')); ring.position.set(tx, this.gy + 0.19, tz); ring.frustumCulled = false; this.era.scene.add(ring);
    const u = ring.material.uniforms; ring.scale.setScalar(2.4); u.R.value = 0.92; u.W.value = 0.09; u.fill.value = 1; u.arc.value = 7;
    this.mines.push({ m: g, ring, from: from.clone(), to: new V(tx, this.gy + 0.3, tz), t: 0, T: 1.05 + i * 0.03, spin: rand(4, 8) });
    app.bus.emit('aegisHex', { at: from });
  }
  updateMines(dt) {
    const app = this.app, P = app.player;
    for (const n of this.mines) {
      n.t += dt; const k = clamp(n.t / n.T, 0, 1);
      n.m.position.lerpVectors(n.from, n.to, k); n.m.position.y += Math.sin(k * Math.PI) * 6;
      n.m.rotation.set(n.t * n.spin, n.t * n.spin * 0.7, 0);
      const u = n.ring.material.uniforms; u.t.value = this.t; u.a.value = (0.35 + k * 0.65) * (0.7 + Math.sin(this.t * 22) * 0.3);
      if (k >= 1) {
        n.dead = true; n.m.removeFromParent(); n.ring.removeFromParent(); n.ring.material.dispose();
        app.fx.burst('spark', n.to.x, n.to.y + 0.3, n.to.z, 18, 7, { col: [2.6, 1.2, 3.2] }); app.fx.ring('gloommote', n.to.x, n.to.y, n.to.z, 0.5, 12, 6, { vy: 1 });
        app.bus.emit('aegisBurst', { at: n.to.clone() });
        if (P.mode !== 'ko' && Math.hypot(P.pos.x - n.to.x, P.pos.z - n.to.z) < 2.3 && P.pos.y - this.gy < 1.8) P.hurt(this.dmg('mine'), _a.set(n.to.x, P.pos.y, n.to.z), 9);
      }
    }
    this.mines = this.mines.filter(n => !n.dead);
  }
  // the beam: from the eye down to the ground near it, then along the ground to the wall
  drawBeam() {
    const e = this.m.eyeWorld(_a), f = _b.set(Math.sin(this.beamA), 0, Math.cos(this.beamA));
    const g0 = _c.set(this.pos.x + f.x * 3, this.gy + 0.45, this.pos.z + f.z * 3);
    this.ray.visible = true; this.ray.position.copy(e); this.ray.lookAt(g0); this.ray.scale.set(1, 1, e.distanceTo(g0));
    const L = this.beamLen(f);
    this.bar.visible = true; this.bar.position.copy(g0); this.bar.rotation.set(0, this.beamA, 0); this.bar.scale.set(1, 1 + Math.sin(this.t * 40) * 0.1, L);
    if (Math.random() < 0.6) { const s = rand(0, L); this.app.fx.one('spark', g0.x + f.x * s, this.gy + 0.5, g0.z + f.z * s, rand(-1, 1), rand(1, 3), rand(-1, 1), { col: [3, 1.3, 2.8] }); }
  }
  beamLen(f) {
    const ox = this.pos.x + f.x * 3 - this.c.x, oz = this.pos.z + f.z * 3 - this.c.z, b = ox * f.x + oz * f.z, cc = ox * ox + oz * oz - WALL_R * WALL_R;
    return Math.max(1, -b + Math.sqrt(Math.max(0, b * b - cc)));
  }
  // did the bar pass over Sprig this frame (with Sprig's feet on the ground)?
  beamHits(a0, a1) {
    const P = this.app.player; if (P.mode === 'ko' || (this.beamHitT || 0) > this.t) return;
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 2.5 || d > this.beamLen(_b.set(dx / d, 0, dz / d)) + 3) return;
    if (!crossed(a0, a1, Math.atan2(dx, dz), 0.45 / d)) return;
    if (P.pos.y - this.era.groundAt(P.pos.x, P.pos.z) > 0.85) return;
    this.beamHitT = this.t + 0.6; P.hurt(this.dmg('beam'), _a.set(this.pos.x, P.pos.y, this.pos.z), 11); this.app.cam.shake(0.3);
  }
  sweepHits(a0, a1) {
    const P = this.app.player; if (P.mode === 'ko' || (this.sweepHitT || 0) > this.t) return;
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    // (the blade where it really is: from the hand out to the tip, low over the grass)
    const R = this.m.root, h = this.m.lanceAt(0, _c), tip = this.m.lanceAt(1, _d);
    const rh = Math.hypot(h.x - R.position.x, h.z - R.position.z), rt = Math.hypot(tip.x - R.position.x, tip.z - R.position.z);
    if (d < rh - 0.3 || d > rt + 0.5) return;
    const by = lerp(h.y, tip.y, clamp((d - rh) / (rt - rh || 1), 0, 1));
    // (where it points, measured from its own facing: out to one side, a little ahead)
    const off = wrapAngle(Math.atan2(tip.x - R.position.x, tip.z - R.position.z) - R.rotation.y);
    if (!crossed(a0 + off, a1 + off, Math.atan2(dx, dz), 0.6 / d)) return;
    // (jumped clear over the blade, or it passed over Sprig's head)
    if (P.pos.y > by + 0.05 || P.pos.y + 1.05 < by - 0.15) return;
    this.sweepHitT = this.t + 0.6; P.hurt(this.dmg('sweep'), this.pos, 12); this.app.cam.shake(0.3);
  }
  landSlam() {
    const app = this.app, P = app.player; this.alt = 0; this.mark.visible = false;
    app.cam.shake(0.9); app.combat.hitstop = Math.max(app.combat.hitstop, 0.08);
    app.fx.ring('dust', this.pos.x, this.gy + 0.3, this.pos.z, 2, 34, 13, { vy: 1.3 }); app.fx.burst('spark', this.pos.x, this.gy + 1, this.pos.z, 30, 10, { col: [2.6, 1.2, 3.2] });
    if (P.mode !== 'ko' && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 4.6 && P.pos.y - this.gy < 2.5) P.hurt(this.dmg('slam'), this.pos, 16);
    this.shockwave(this.pos.x, this.pos.z, 0);
    app.bus.emit('slam', { boss: true });
  }
  shockwave(x, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ringMat('#ff5ad0')); m.frustumCulled = false; this.era.scene.add(m);
    this.waves.push({ x, z, R: 2.5, hit: false, m });
  }
  updateWaves(dt) {
    const P = this.app.player;
    for (const w of this.waves) {
      w.R += dt * 16; const m = w.m, u = m.material.uniforms, sc = w.R + 2;
      m.position.set(w.x, this.gy + 0.2, w.z); m.scale.setScalar(sc * 2); u.R.value = w.R / (sc * 2); u.W.value = 0.9 / (sc * 2); u.fill.value = 0; u.arc.value = 7; u.a.value = 1 - smooth(18, 26, w.R);
      if (!w.hit && P.mode !== 'ko') {
        const d = Math.hypot(P.pos.x - w.x, P.pos.z - w.z), air = P.pos.y - this.era.groundAt(P.pos.x, P.pos.z);
        if (Math.abs(d - w.R) < 0.9 && air < 0.6) { w.hit = true; P.hurt(this.dmg('slam'), _a.set(w.x, P.pos.y, w.z), 10); }
      }
      if (w.R > 26) { w.dead = true; m.removeFromParent(); m.material.dispose(); }
    }
    this.waves = this.waves.filter(w => !w.dead);
  }
  summon(list) {
    const app = this.app;
    for (const [kind, n] of list) for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), r = rand(14, 30), x = this.c.x + Math.cos(a) * r, z = this.c.z + Math.sin(a) * r;
      const e = new Enemy(app, kind, x, z, null); e.aggro = true; e.state = 'chase'; e.cool = 1.5 + i * 0.4; app.combat.enemies.push(e);
      e.sq = 0.2; e.sqV = 8;
      app.fx.burst('spark', x, this.gy + 1, z, 16, 5, { col: [2.6, 1.2, 3.2] }); app.fx.ring('gloommote', x, this.gy + 0.2, z, 0.5, 10, 3, { vy: 2 });
    }
  }

  // ---------- beaten: the Gloom pours out of it ----------
  beaten() {
    const app = this.app, P = app.player, a = this.m.a;
    this.clearAttack(); this.state = 'purify'; this.st = 0; this.awake = true; this.alt = 0;
    app.combat.hitstop = 0.3; app.combat.slowT = 1.4; app.cam.shake(0.9);
    for (const e of app.combat.enemies) if (e.alive && e.state !== 'dying') e.hit(e.hp + 1, null, {});
    app.bus.emit('bossDown', { id: 'aegis' });
    app.hud.boss(null);
    // where Sprig stands for the film: 11 m in front of it, inside the walls, clear of the relay
    let toH = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), spot = null;
    const ok = (x, z) => Math.hypot(x - this.c.x, z - this.c.z) < 36 && Math.hypot(x - this.c.x, z - this.c.z) > RELAY_R + 2;
    for (let i = 0; i < 19 && !spot; i++) { const an = toH + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35, x = this.pos.x + Math.sin(an) * 11, z = this.pos.z + Math.cos(an) * 11; if (ok(x, z)) { spot = [x, z]; toH = an; } }
    if (!spot) { toH = Math.atan2(this.c.x - this.pos.x, this.c.z - this.pos.z) + 0.6; spot = [this.pos.x + Math.sin(toH) * 11, this.pos.z + Math.cos(toH) * 11]; }
    const side = new V(Math.cos(toH), 0, -Math.sin(toH)), eye = () => this.m.eyeWorld(new V());
    this.pureK = 0; this.gush = false;
    new Cinema(app, {
      skipAfter: 2.5, bound: { x: this.c.x, z: this.c.z, r: 40 },
      shots: [
        { dur: 2.6, cam: (k) => { const p = this.pos.clone().addScaledVector(side, 15 - k * 2).add(new V(Math.sin(toH) * 4, 4.2 - k, Math.cos(toH) * 4)); return [p, this.pos.clone().setY(this.gy + 3)]; }, blendIn: 0.5 },
        { dur: 2.6, fov: 44, cam: (k) => { const c = this.m.coreWorld(new V()), f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); return [c.clone().addScaledVector(f, 5.5 - k * 0.8).addScaledVector(side, 1.4).setY(c.y + 0.4), c]; } },
        { dur: 3.0, fov: 40, cam: (k) => { const e = eye(), f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); return [e.clone().addScaledVector(f, 4.6 - k * 0.6).setY(e.y - 0.3), e]; } },
        { dur: 3.2, cam: (k) => { const p = new V(P.pos.x + Math.sin(toH) * 4 + side.x * 2, P.pos.y + 2.2 + k * 0.6, P.pos.z + Math.cos(toH) * 4 + side.z * 2); return [p, eye().setY(this.gy + 4.5)]; } }
      ],
      events: [
        { at: 0.1, fn: () => { Object.assign(a, { sink: 1, lean: 0.35, headPitch: 0.4, chest: 1, split: 1, gone: 1, lance: 0, sweep: 0, bash: 0, thrust: 0, jet: 0.3 }); app.bus.emit('aegisFall'); } },
        { at: 0.8, fn: () => { this.gush = true; } },
        { at: 2.5, must: true, fn: () => { P.vel.set(0, 0, 0); if (P.action && P.action.cancel) P.action.cancel(); P.place(spot[0], spot[1], Math.atan2(this.pos.x - spot[0], this.pos.z - spot[1])); } },
        { at: 4.4, fn: (C) => { this.gush = false; this.shine = true; C.shake = 0.5; const c = this.m.coreWorld(new V()); app.fx.burst('heal', c.x, c.y, c.z, 30, 5, { up: 1 }); app.bus.emit('purify'); } },
        { at: 6.2, fn: () => { a.eye = 2.4; app.bus.emit('aegisEye'); } },
        { at: 7.4, fn: () => { Object.assign(a, { sink: 0, lean: 0, headPitch: -0.1, chest: 0, jet: 1 }); this.wallWant = 0; this.reform = true; app.bus.emit('aegisRise'); } },
        { at: 8.2, fn: () => titleCard('THE GUARDIAN WAKES', 'AEGIS', 'Guardian of Neon City', 3800, 'gold') },
        { at: 10.8, must: true, fn: () => { this.wallWant = 0; } }
      ],
      update: (dt, t) => {
        if (this.gush && Math.random() < dt * 34) { const c = this.m.coreWorld(_c); app.fx.one('gloom', c.x + rand(-0.5, 0.5), c.y + rand(-0.4, 0.6), c.z + rand(-0.5, 0.5), rand(-1, 1), rand(2, 5), rand(-1, 1), { life: 1.2, scale: 2 }); }
        if (this.shine) { this.pureK = Math.min(1, this.pureK + dt / 2.2); this.m.setCorrupt(1 - this.pureK); if (Math.random() < dt * 16) app.fx.one('magic', this.pos.x + rand(-2, 2), this.gy + rand(1, 7), this.pos.z + rand(-2, 2), 0, 1, 0); }
        if (t > 7.4) this.yaw = dampAngle(this.yaw, Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), 1.6, dt);
        if (this.reform) { a.gone = damp(a.gone, 0, 1.4, dt); if (a.gone < 0.3) a.split = damp(a.split, 0, 1.6, dt); a.shieldUp = damp(a.shieldUp, 0.35, 2, dt); }
        this.m.a.spin += dt * 0.4;
      },
      onEnd: () => this.freedNow()
    }).start();
  }
  freedNow() {
    const app = this.app, S = app.prog;
    this.shine = false; this.m.setCorrupt(0); this.wallWant = 0;
    S.flags.aegis = 1;
    const keep = this.pos.clone(), yaw = this.yaw;
    this.reform = false; this.setFree(true); this.pos.copy(keep); this.yaw = yaw;
    app.bus.emit('bossFreed', { id: 'aegis' }); app.quests && app.quests.refresh && app.quests.refresh();
    app.save();
    setTimeout(() => { if (app.state === 'play') app.dialogue.open(this.talker(), 'aegis_0'); }, 400);
  }
  // talking to it
  talker() {
    const h = this.m.headWorld(new V());
    return { id: 'aegis', name: 'AEGIS', pos: this.pos.clone().setY(this.gy), talking: false,
      cam: (app) => { const P = app.player.pos, toH = Math.atan2(this.pos.x - P.x, this.pos.z - P.z), side = new V(Math.cos(toH), 0, -Math.sin(toH));
        return [new V(P.x - Math.sin(toH) * 4.2 + side.x * 2.6, P.y + 1.6, P.z - Math.cos(toH) * 4.2 + side.z * 2.6), new V(lerp(P.x, h.x, 0.55), lerp(P.y + 1.2, h.y - 1.2, 0.55), lerp(P.z, h.z, 0.55))]; } };
  }
  freeIdle(dt) {
    // standing guard: the lance upright, looking round now and then, the hexagons of its shield turning slowly
    const a = this.m.a, P = this.app.player.pos, k = Math.sin(this.t * 0.2);
    a.headYaw = damp(a.headYaw, k > 0.6 ? 0.5 : k < -0.6 ? -0.5 : 0, 1.5, dt); a.eye = damp(a.eye, 1, 2, dt);
    a.gone = damp(a.gone, 0, 1.4, dt); if (a.gone < 0.3) a.split = damp(a.split, 0, 1.6, dt); a.shieldUp = damp(a.shieldUp, 0.35, 2, dt);
    a.spin += dt * 0.3;
    const d = Math.hypot(P.x - this.pos.x, P.z - this.pos.z);
    if (d < 12) this.yaw = dampAngle(this.yaw, Math.atan2(P.x - this.pos.x, P.z - this.pos.z), 1.2, dt);
    this.bump(this.app.player);
  }
  // its memory: a hologram of the Dark King, cast from its eye
  memory(on) {
    const app = this.app;
    if (on && !this.holo) {
      const K = new DarkKing(), mat = holoMat(); K.root.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
      K.root.scale.setScalar(0.72); this.era.scene.add(K.root);
      const P = app.player.pos, mx = lerp(this.pos.x, P.x, 0.45), mz = lerp(this.pos.z, P.z, 0.45);
      K.root.position.set(mx, this.gy + 0.2, mz); K.root.rotation.y = Math.atan2(P.x - mx, P.z - mz) + 0.5;
      this.holo = { K, mat, a: 0, want: 1, t: 0 };
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 1.4, 1, 16, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), glowMat('#5ef0ff', { add: true, opacity: 0.18, double: true, depthWrite: false }));
      ray.frustumCulled = false; this.era.scene.add(ray); this.holo.ray = ray;
      app.bus.emit('aegisHolo');
    } else if (!on && this.holo) this.holo.want = 0;
  }
  updateHolo(dt) {
    const H = this.holo; H.t += dt; H.a = damp(H.a, H.want, 3, dt);
    H.mat.uniforms.a.value = H.a; H.mat.uniforms.t.value = H.t;
    H.K.a.look = Math.sin(H.t * 0.5) * 0.3; H.K.a.hold = 0.6; H.K.update(dt);
    const e = this.m.eyeWorld(_a), tgt = _b.copy(H.K.root.position).setY(H.K.root.position.y + 1.6);
    H.ray.position.copy(e); H.ray.lookAt(tgt); H.ray.scale.set(1, 1, e.distanceTo(tgt)); H.ray.material.opacity = 0.18 * H.a;
    if (H.want === 0 && H.a < 0.02) { H.K.root.removeFromParent(); H.ray.removeFromParent(); this.holo = null; }
  }
}

// how far a point is from a line segment (in the air)
function segDist3(px, py, pz, a, b) {
  const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, t = clamp(((px - a.x) * ex + (py - a.y) * ey + (pz - a.z) * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1);
  return Math.hypot(px - (a.x + ex * t), py - (a.y + ey * t), pz - (a.z + ez * t));
}
// did an angle sweeping from a0 to a1 pass over the angle b (give or take w)?
function crossed(a0, a1, b, w) {
  const d0 = wrapAngle(b - a0), d1 = wrapAngle(b - a1);
  if (Math.abs(d0) < w || Math.abs(d1) < w) return true;
  return Math.sign(d0) !== Math.sign(d1) && Math.abs(d0) < 1.5 && Math.abs(d1) < 1.5;
}
