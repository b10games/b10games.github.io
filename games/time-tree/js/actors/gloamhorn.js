// Gloamhorn, the Blighted Guardian: the great stag of Whisperwood, taken by the Gloom. The first boss.
// He waits in the Antler Ring. Step inside and black thorns rise around the ring: there is no leaving
// until one of you falls. He has three moods:
//   1  The Guardian's fury: he charges across the ring (bait him into a standing stone and he is stunned),
//      sweeps his antlers at you up close, and rears up to stamp out a shockwave (jump over it).
//   2  (below two thirds) His antlers blaze with Gloom: Gloomlings climb out of the ground, black thorns
//      burst up in a line towards you, and he throws Gloom orbs (knock them back at him!). Charges come
//      two at a time.
//   3  (below a third) Desperate: faster, three charges in a row, fans of thorns, double shockwaves.
// Hard hits break his footing (he kneels for a moment and takes more damage). Beaten, the Gloom pours
// out of him and he is himself again: Glimmerhorn. He gives Sprig a Timeseed and lets Sprig ride him.
import { THREE, glowMat, worldMat, tubeGeo, tint, merge, clamp, lerp, damp, dampAngle, wrapAngle, smooth, TAU, rand } from '../core/engine.js';
import { StagModel } from './stag.js';
import { Enemy } from './enemies.js';
import { Cinema, titleCard } from '../game/cinema.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V();
const HP = 2100, WALL_R = 46, HERO_R = 44, BOSS_R = 37.5;
const ATTACK = { charge: 24, sweep: 19, stomp: 16, thorn: 15, orb: 12 };
const SNAP_YAW = { neckYaw: 30 }, SNAP_REAR = { rear: 22 };

// a flat ring (or disc) of light on the ground: radius, width and colour can change every frame
function ringMat(col) {
  return new THREE.ShaderMaterial({
    uniforms: { R: { value: 5 }, W: { value: 1 }, col: { value: new THREE.Color(col) }, a: { value: 1 }, fill: { value: 0 }, arc: { value: 7 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float R; uniform float W; uniform vec3 col; uniform float a; uniform float fill; uniform float arc; uniform float t; varying vec2 vP;
      void main(){ float d = length(vP); float ang = abs(atan(vP.x, vP.y));
        float ring = 1. - smoothstep(0., W, abs(d - R));
        float disc = fill * (1. - smoothstep(R - W * 0.5, R, d)) * (0.35 + 0.25 * sin(d * 2.2 - t * 9.));
        float k = max(ring, disc) * (1. - smoothstep(arc - 0.12, arc, ang));
        if (k < 0.01) discard; gl_FragColor = vec4(col * k * a, k * a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide
  });
}
// the path of a charge, drawn on the ground: a glowing strip with arrows running along it
function stripMat(col) {
  return new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(col) }, a: { value: 1 }, len: { value: 30 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 col; uniform float a; uniform float len; uniform float t; varying vec2 vU;
      void main(){ float x = abs(vU.x - 0.5) * 2.; float edge = smoothstep(1., 0.75, x) * (0.25 + 0.75 * smoothstep(0.55, 0.95, x));
        float y = vU.y * len; float chev = smoothstep(0.35, 0., abs(fract(y * 0.35 - t * 1.6 - x * 0.45) - 0.5) - 0.12) * smoothstep(1., 0.3, x);
        float k = (edge * 0.8 + chev * 0.9) * smoothstep(0., 2., y) * (1. - smoothstep(len - 3., len, y));
        if (k < 0.01) discard; gl_FragColor = vec4(col * k * a, k * a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide
  });
}
// black thorns bursting out of the ground (the thorn attack), and the wall of thorns round the ring
function thornCluster(seed, s = 1) {
  const parts = [];
  let r = seed;
  const R = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + R(), lean = 0.25 + R() * 0.35, h = (1.6 + R() * 1.4) * s, bx = Math.cos(a) * 0.35 * s, bz = Math.sin(a) * 0.35 * s;
    const pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([bx + Math.cos(a) * lean * t * t * h * 0.5, t * h, bz + Math.sin(a) * lean * t * t * h * 0.5, (0.24 - t * 0.22) * s]); }
    parts.push(tint(tubeGeo(pts, 5).toNonIndexed(), '#1d0d2b'));
    const tip = pts[5]; const c = new THREE.ConeGeometry(0.05 * s, 0.35 * s, 4); c.translate(tip[0], tip[1] + 0.12 * s, tip[2]); parts.push(tint(c.toNonIndexed(), '#e060ff'));
  }
  return merge(parts);
}

export class Gloamhorn {
  constructor(app, ring) {
    this.app = app; this.ring = ring; this.c = new V(ring.x, ring.gy, ring.z);
    this.id = 'gloamhorn'; this.name = 'Gloamhorn'; this.title = 'The Blighted Guardian'; this.kind = 'boss';
    this.maxHp = HP; this.hp = HP; this.r = 2.2; this.top = 3.2; this.K = { dmg: ATTACK.orb, name: 'Gloamhorn', elite: true };
    this.pos = new V(ring.x, app.era.groundAt(ring.x, ring.z), ring.z); this.vel = new V(); this.yaw = Math.PI * 0.25;
    this.state = 'dormant'; this.st = 0; this.t = 0; this.alive = true; this.awake = false; this.phase = 1; this.cool = 2;
    this.poise = 240; this.flash = 0; this.dir = new V(0, 0, 1); this.last = ''; this.chain = 0; this.fights = 0;
    this.aimAt = new V();
    const S = this.stag = new StagModel(3); app.scene.add(S.root); S.root.rotation.order = 'YXZ'; this.pitch = 0; this.roll = 0;
    this.glowMat = S.mats.crystal;
    // the proxy Sprig's sword hits: wherever along his body is nearest
    this.proxy = { kind: 'boss', alive: true, state: '', pos: new V(), r: 1.25, top: 3.2, K: this.K, hit: (d, dir, o) => this.hit(d, dir, o), t: 0 };
    // ground marks
    const disc = new THREE.PlaneGeometry(2, 2); disc.rotateX(-Math.PI / 2);
    const big = new THREE.PlaneGeometry(1, 1); big.rotateX(-Math.PI / 2); big.translate(0, 0, 0);
    this.wave = new THREE.Mesh(new THREE.PlaneGeometry(48, 48).rotateX(-Math.PI / 2), ringMat('#c45aff')); this.wave.visible = false; this.wave.frustumCulled = false; app.scene.add(this.wave);
    this.wave2 = new THREE.Mesh(this.wave.geometry, ringMat('#c45aff')); this.wave2.visible = false; this.wave2.frustumCulled = false; app.scene.add(this.wave2);
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), ringMat('#ff4fd8')); this.mark.visible = false; app.scene.add(this.mark);
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); sg.translate(0, 0, -0.5);
    this.strip = new THREE.Mesh(sg, stripMat('#ff4fd8')); this.strip.visible = false; app.scene.add(this.strip);
    this.spikeGeo = thornCluster(17, 1); this.spikeMat = worldMat({ vc: true, rim: 1.2, emissive: '#3a0a5a', ei: 0.4 });
    this.crackMat = ringMat('#ff4fd8'); this.spikes = []; this.waves = [];
    // the wall of thorns round the ring (down in the ground until the fight starts)
    const wall = []; for (let i = 0; i < 84; i++) { const a = i / 84 * TAU + ((i * 13) % 7) * 0.006, g = thornCluster(100 + i, 0.6 + ((i * 7) % 5) * 0.08); g.rotateY(-a); g.translate(Math.cos(a) * WALL_R, 0, Math.sin(a) * WALL_R); wall.push(g); }
    this.wall = new THREE.Mesh(merge(wall), worldMat({ vc: true, rim: 1.2, emissive: '#4a0f70', ei: 0.5 })); this.wall.position.set(ring.x, ring.gy - 6, ring.z); this.wall.visible = false; app.scene.add(this.wall);
    // a veil of Gloom rising from the thorns: you can see through it
    const vg = new THREE.CylinderGeometry(WALL_R, WALL_R, 16, 96, 1, true); vg.translate(0, 8, 0);
    this.veil = new THREE.Mesh(vg, new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, a: { value: 0 } },
      vertexShader: 'varying vec2 vU; varying float vY; void main(){ vU = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t; uniform float a; varying vec2 vU; varying float vY;
        void main(){ float h = vY / 16.; float streak = 0.55 + 0.45 * sin(vU.x * 380. + sin(vU.x * 41. + t) * 3. + h * 4. - t * 1.5);
          float k = pow(1. - h, 2.2) * streak * a * 0.5 + (1. - smoothstep(0., 0.06, h)) * a * 0.4;
          gl_FragColor = vec4(vec3(0.62, 0.22, 1.0) * k, k); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false
    }));
    this.veil.position.set(ring.x, ring.gy, ring.z); this.veil.visible = false; this.veil.frustumCulled = false; app.scene.add(this.veil);
    this.wallK = 0; this.wallWant = 0;
    if (app.prog.flags.gloamhorn) this.setFree(); else this.sleep();
    this.place();
  }
  get freed() { return !!this.app.prog.flags.gloamhorn; }
  // after loading or starting over: freed, or asleep in the ring
  sync() { this.hideMarks(); this.wallK = 0; this.wall.visible = this.veil.visible = false; if (this.freed) this.setFree(); else this.sleep(); this.place(); }
  // ---------- states ----------
  sleep() {
    this.name = 'Gloamhorn'; this.title = 'The Blighted Guardian';
    this.state = 'dormant'; this.st = 0; this.awake = false; this.hp = this.maxHp; this.phase = 1; this.poise = 240;
    this.pos.set(this.ring.x, this.app.era.groundAt(this.ring.x, this.ring.z), this.ring.z); this.yaw = Math.PI * 0.25;
    const A = this.stag.a; Object.assign(A, { speed: 0, gallop: 0, rear: 0, kneel: 0, lie: 0.85, neckPitch: 0.55, headPitch: 0.3, neckYaw: 0, scrape: 0, flail: 0 });
    this.stag.setPure(0); this.wallWant = 0; this.hideMarks();
    if (this.app.combat.boss === this) this.app.combat.boss = null;
    this.app.hud.boss(null);
  }
  setFree() {
    this.pitch = 0; this.roll = 0; this.name = 'Glimmerhorn'; this.title = 'Spirit of Whisperwood';
    this.state = 'free'; this.awake = false; this.alive = true; this.stag.setPure(1); this.wallWant = 0;
    Object.assign(this.stag.a, { speed: 0, gallop: 0, rear: 0, kneel: 0, lie: 0, neckPitch: 0.1, headPitch: 0, neckYaw: 0 });
    if (this.app.combat.boss === this) this.app.combat.boss = null;
  }
  // Sprig walked into the ring: wake up (a little film the first time)
  wake() {
    const app = this.app; this.fights++;
    this.state = 'intro'; this.st = 0; this.hp = this.maxHp; this.phase = 1;
    app.combat.boss = this; this.awake = true;
    app.bus.emit('bossWake', { id: 'gloamhorn' });
    const P = app.player, c = this.c, toH = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
    this.yaw = toH; app.cam.yaw = toH; app.cam.pitch = 0.12;
    if (this.fights > 1) {
      // he remembers you: no film this time
      this.wallWant = 1; this.state = 'roar'; this.st = 0; this.roarFor = 0; app.bus.emit('bossStart', { id: 'gloamhorn' });
      titleCard('THE BLIGHTED GUARDIAN', 'GLOAMHORN', '', 2600);
      return;
    }
    const head = () => this.stag.headWorld(new V());
    const side = new V(Math.cos(toH), 0, -Math.sin(toH));
    new Cinema(app, {
      mood: 'boss', bound: { x: this.c.x, z: this.c.z, r: 39 },
      shots: [
        { dur: 2.6, from: [() => new V(P.pos.x - Math.sin(toH) * 4 + side.x * 1.6, P.pos.y + 1.9, P.pos.z - Math.cos(toH) * 4 + side.z * 1.6), () => this.pos.clone().setY(this.pos.y + 2.2)],
          to: [() => new V(P.pos.x - Math.sin(toH) * 2.5 + side.x * 1.2, P.pos.y + 1.5, P.pos.z - Math.cos(toH) * 2.5 + side.z * 1.2), () => this.pos.clone().setY(this.pos.y + 3.2)], blendIn: 0.6 },
        { dur: 2.6, fov: 50, cam: (k) => { const f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), s = new V(f.z, 0, -f.x); const p = this.pos.clone().addScaledVector(f, 9 - k * 1.2).addScaledVector(s, 3.5).setY(this.pos.y + 1.2 + k * 0.6); return [p, head().setY(head().y - 0.6)]; } },
        { dur: 1.3, cam: (k) => { const p = new V(P.pos.x - Math.sin(toH) * 7, P.pos.y + 3.6, P.pos.z - Math.cos(toH) * 7); return [p, this.pos.clone().setY(this.pos.y + 3)]; }, blendIn: 1.2 }
      ],
      events: [
        { at: 0.3, fn: () => { Object.assign(this.stag.a, { lie: 0, neckPitch: 0.25, headPitch: 0.1 }); app.bus.emit('bossStir'); } },
        { at: 1.6, fn: () => { this.eyeFlare = 1.2; app.fx.burst('gloom', this.pos.x, this.pos.y + 3, this.pos.z, 30, 4, { up: 0.6 }); } },
        { at: 2.9, fn: (C) => { this.state = 'roar'; this.st = 0; this.roarFor = 0; C.shake = 0.9; } },
        { at: 3.1, must: true, fn: () => { this.wallWant = 1; } },
        { at: 3.4, fn: () => titleCard('CORRUPTED GUARDIAN OF WHISPERWOOD', 'GLOAMHORN', 'The Blighted Guardian', 3600) },
        { at: 6.4, must: true, fn: () => { app.bus.emit('bossStart', { id: 'gloamhorn' }); } }
      ],
      update: () => { this.yaw = dampAngle(this.yaw, Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), 2, 1 / 60); },
      onEnd: () => { if (this.state === 'intro' || this.state === 'roar') { this.state = 'stalk'; this.st = 0; this.cool = 1.4; } this.wallWant = 1; this.stag.a.lie = 0; }
    }).start();
  }
  // knocked out in the fight, or left: start again from the beginning next time
  reset() {
    if (this.state === 'free' || this.state === 'purify') return;
    this.clearAttack(); this.sleep(); this.wallK = 0; this.wall.visible = this.veil.visible = false;
  }
  hideMarks() { this.wave.visible = this.wave2.visible = this.mark.visible = this.strip.visible = false; for (const s of this.spikes) s.m.removeFromParent(); this.spikes = []; this.waves = []; }
  clearAttack() { this.hideMarks(); }
  // ---------- being hit ----------
  hit(dmg, dir, o = {}) {
    const st = this.state;
    if (!this.awake || st === 'dormant' || st === 'intro' || st === 'roar' || st === 'purify' || st === 'free') return false;
    const k = st === 'stunned' ? 1.5 : st === 'stagger' ? 1.3 : 1;
    const d = Math.round(dmg * k);
    this.hp = Math.max(0, this.hp - d); this.flash = 0.12; this.proxy.lastHit = this.t;
    this.poise -= (o.stagger ?? dmg) * (st === 'charge' ? 0.4 : 1);
    if (this.hp <= 0) { this.beaten(); return true; }
    // a new mood?
    if (this.phase === 1 && this.hp < this.maxHp * 0.66) { this.phase = 2; this.clearAttack(); this.state = 'roar'; this.st = 0; this.roarFor = 2; return true; }
    if (this.phase === 2 && this.hp < this.maxHp * 0.33) { this.phase = 3; this.clearAttack(); this.state = 'roar'; this.st = 0; this.roarFor = 3; return true; }
    if (this.poise <= 0 && st !== 'stunned' && st !== 'stagger') {
      this.poise = 240 + this.phase * 40; this.clearAttack(); this.state = 'stagger'; this.st = 0;
      this.app.fx.burst('spark', this.pos.x, this.pos.y + 2.5, this.pos.z, 24, 7, { col: [3.2, 2.6, 1] }); this.app.cam.shake(0.35);
      this.app.combat.num(_a.set(this.pos.x, this.pos.y + 5.6, this.pos.z), 'BROKEN!', 'parry'); this.app.bus.emit('bossBreak');
    }
    return true;
  }
  // ---------- each frame ----------
  update(dt, rdt) {
    const app = this.app, P = app.player, S = this.stag, A = S.a;
    this.t += dt; this.st += dt; this.proxy.t = this.t;
    // the thorn wall
    this.wallK = damp(this.wallK, this.wallWant, this.wallWant ? 2.6 : 1.2, rdt);
    this.wall.visible = this.veil.visible = this.wallK > 0.01; this.wall.position.y = this.ring.gy - 3 * (1 - this.wallK) + Math.sin(this.t * 1.3) * 0.03;
    this.veil.material.uniforms.a.value = this.wallK; this.veil.material.uniforms.t.value = this.t;
    const dc = Math.hypot(P.pos.x - this.c.x, P.pos.z - this.c.z);
    if (this.state === 'dormant') {
      // breathing, Gloom smoke rising off him
      this.puffT = (this.puffT || 0) - dt; if (this.puffT <= 0) { this.puffT = 0.2; app.fx.one('gloommote', this.pos.x + rand(-2, 2), this.pos.y + rand(1.5, 4), this.pos.z + rand(-2, 2), 0, 0.6, 0); }
      if (dc < 33 && app.state === 'play' && P.mode !== 'ko' && !this.freed) this.wake();
    } else if (this.state === 'free') {
      if (!this.steer) this.freeIdle(dt);
      if (!this.rider) this.bump(P);
    } else if (this.awake) this.fight(dt, dc);
    // the body follows
    if (!this.posed) this.poseModel(dt);
    this.posed = false;
    this.aimAt.set(this.pos.x, this.pos.y + 2.8, this.pos.z);
    // flash white when hit; eyes flare before attacks
    if (this.flash > 0) this.flash -= dt;
    const em = S.mats.fur.emissive;
    if (this.state !== 'free' && this.state !== 'purify') { if (this.flash > 0) em.setRGB(1.3, 1.1, 1.5); else em.set('#4a0f70'); }
    this.eyeFlare = Math.max(0, (this.eyeFlare || 0) - dt);
    const warn = /Wind$/.test(this.state) ? 1.5 + Math.sin(this.st * 28) * 0.35 : 1 + this.eyeFlare * 0.8;
    for (const e of S.eyes) e.scale.set(warn, 0.55 * warn, 0.6);
    // the antlers burn with Gloom from the second mood on
    if (this.awake && this.phase >= 2 && this.state !== 'purify') {
      this.flameT = (this.flameT || 0) - dt;
      if (this.flameT <= 0) { this.flameT = this.phase >= 3 ? 0.03 : 0.06; const p = S.tipWorld((Math.random() * 12) | 0, _a); app.fx.one('gloommote', p.x, p.y, p.z, rand(-0.3, 0.3), 1.4, rand(-0.3, 0.3), { life: 0.9, scale: 1.4 }); }
      this.glowMat.color.set('#e070ff').multiplyScalar(2.2 + Math.sin(this.t * 7) * 0.5 + (this.phase >= 3 ? 0.6 : 0));
    }
    app.hud.boss(this.awake && this.state !== 'purify' && this.state !== 'intro' ? this : null);
  }
  // the fight's brain
  fight(dt, dc) {
    if (this.state === 'purify' || this.state === 'intro') { this.vel.set(0, 0, 0); return; }
    const app = this.app, P = app.player, A = this.stag.a, toP = _a.set(P.pos.x - this.pos.x, 0, P.pos.z - this.pos.z), d = toP.length();
    if (d > 1e-4) toP.multiplyScalar(1 / d);
    const fwd = _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), facing = fwd.dot(toP);
    const fast = this.phase >= 3 ? 0.78 : 1;
    // Sprig can't leave the ring while he stands
    if (P.mode !== 'ko' && this.state !== 'purify') {
      if (dc > HERO_R) {
        const ux = (P.pos.x - this.c.x) / dc, uz = (P.pos.z - this.c.z) / dc;
        P.pos.x = this.c.x + ux * HERO_R; P.pos.z = this.c.z + uz * HERO_R;
        if (dc > HERO_R + 0.3 && (this.thornHurt || 0) < this.t) { this.thornHurt = this.t + 1; P.hurt(6, _c.set(P.pos.x + ux, P.pos.y, P.pos.z + uz), 8); app.fx.burst('gloom', P.pos.x + ux, P.pos.y + 1, P.pos.z + uz, 8, 2); }
      }
      if (dc > 70) { this.reset(); return; }
    }
    let speed = 0, face = null, turn = 2.4;
    Object.assign(A, { gallop: 0, rear: 0, kneel: 0, lie: 0, scrape: 0, flail: 0, neckPitch: 0.12, headPitch: 0, neckYaw: 0, neckRoll: 0, snap: null });
    switch (this.state) {
      case 'roar': {
        // rearing up and roaring: a new mood (and friends from the ground)
        A.rear = this.st < 1.6 ? 0.7 : 0; A.flail = this.st < 1.4 ? 1 : 0; A.neckPitch = -0.45; A.headPitch = -0.35; face = Math.atan2(toP.x, toP.z); turn = 3;
        if (this.st > 0.5 && !this.roared) {
          this.roared = true; app.cam.shake(0.8); app.combat.hitstop = Math.max(app.combat.hitstop, 0.05);
          app.fx.ring('gloom', this.pos.x, this.pos.y + 1, this.pos.z, 2, 40, 14, { vy: 1 }); app.fx.ring('gloommote', this.pos.x, this.pos.y + 0.5, this.pos.z, 2, 30, 10, { vy: 2 });
          app.bus.emit('bossRoar', { phase: this.phase });
          if (this.roarFor === 2) { app.hud.toast('Gloamhorn\'s antlers blaze with <b>Gloom</b>!', '#e070ff'); this.summon([['gloomling', 3]]); }
          if (this.roarFor === 3) { app.hud.toast('The Gloom is <b>desperate</b>. Hold on!', '#e070ff'); this.summon([['gloomling', 2], ['murkwisp', 1]]); }
        }
        if (this.st > 2.3) { this.roared = false; this.state = 'stalk'; this.st = 0; this.cool = 0.8; }
        break;
      }
      case 'stalk': {
        // keep at a good distance, circling, then pick an attack
        face = Math.atan2(toP.x, toP.z);
        const want = d > 15 ? 1 : d < 8 ? -0.6 : 0;
        const side = Math.sin(this.t * 0.45) > 0 ? 1 : -1;
        const mv = _c.set(toP.x * want - toP.z * side * 0.6, 0, toP.z * want + toP.x * side * 0.6);
        speed = mv.length() > 0.05 ? 3.2 : 0; if (speed) { this.vel.x = damp(this.vel.x, mv.x / mv.length() * speed, 4, dt); this.vel.z = damp(this.vel.z, mv.z / mv.length() * speed, 4, dt); }
        this.cool -= dt;
        if (this.cool <= 0 && P.mode !== 'ko') this.choose(d, facing);
        break;
      }
      case 'chargeWind': {
        // pawing the ground, head down; the path lights up
        A.scrape = 1; A.neckPitch = 0.62; A.headPitch = 0.32; A.speed = 0;
        if (this.st < 0.8 * fast) { face = Math.atan2(toP.x, toP.z); turn = 5; this.dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
        else face = Math.atan2(this.dir.x, this.dir.z);
        if (this.st % 0.22 < dt) app.fx.burst('dust', this.pos.x + this.dir.x * 1.6, this.pos.y + 0.2, this.pos.z + this.dir.z * 1.6, 4, 2.2, { up: 0.5 });
        this.showStrip(this.st / (1.1 * fast));
        if (this.st >= 1.1 * fast) { this.state = 'charge'; this.st = 0; this.hitDone = false; this.strip.visible = false; app.bus.emit('bossCharge'); app.cam.shake(0.15); }
        break;
      }
      case 'charge': {
        A.gallop = 1; A.neckPitch = 0.62; A.headPitch = 0.3; face = Math.atan2(this.dir.x, this.dir.z); turn = 0.6;
        const v = Math.min(this.phase >= 3 ? 29 : 25, 8 + this.st * 60);
        this.vel.x = this.dir.x * v; this.vel.z = this.dir.z * v; speed = v;
        if (this.st % 0.08 < dt) app.fx.burst('dust', this.pos.x - this.dir.x * 1.5, this.pos.y + 0.2, this.pos.z - this.dir.z * 1.5, 3, 2, { up: 0.6 });
        // trampling Sprig
        if (!this.hitDone && P.mode !== 'ko' && this.touches(P.pos, 1.3, 3.6) && P.pos.y - this.pos.y < 3) { this.hitDone = true; P.hurt(this.dmg('charge'), this.pos, 16); app.cam.shake(0.4); }
        // the edge of the ring: into a stone (stunned) or skid round
        const hx = this.pos.x + this.dir.x * 3.3, hz = this.pos.z + this.dir.z * 3.3, hr = Math.hypot(hx - this.c.x, hz - this.c.z);
        if (hr > 40.2 || this.st > 2.6) {
          let stone = null, best = 4.4; for (const s of this.ring.stones) { const dd = Math.hypot(s.x - hx, s.z - hz); if (dd < best) { best = dd; stone = s; } }
          if (stone) this.crash(stone);
          else { this.state = 'skid'; this.st = 0; app.bus.emit('bossSkid'); }
        }
        break;
      }
      case 'skid': {
        A.gallop = 0; A.neckPitch = 0.3; A.speed = 0;
        this.vel.x = damp(this.vel.x, 0, 5, dt); this.vel.z = damp(this.vel.z, 0, 5, dt);
        if (this.st % 0.06 < dt) app.fx.burst('dust', this.pos.x, this.pos.y + 0.2, this.pos.z, 3, 2.5, { up: 0.4 });
        if (this.st > 0.6) {
          face = Math.atan2(toP.x, toP.z); turn = 4;
          if (this.chain > 0 && this.st > 0.85) { this.chain--; this.state = 'chargeWind'; this.st = 0.45 * fast; }
          else if (this.st > 1.2) { this.state = 'stalk'; this.st = 0; this.cool = rand(1.2, 2.2) * fast; }
        }
        break;
      }
      case 'stunned': {
        A.kneel = 0.55; A.neckPitch = 0.5; A.neckRoll = Math.sin(this.st * 11) * 0.18; A.headPitch = 0.2;
        this.vel.multiplyScalar(Math.exp(-6 * dt));
        if (this.st % 0.4 < dt) { const h = this.stag.headWorld(_c); for (let i = 0; i < 3; i++) app.fx.one('star', h.x + Math.cos(this.st * 4 + i * 2.1) * 1.2, h.y + 1.6, h.z + Math.sin(this.st * 4 + i * 2.1) * 1.2, 0, 0.3, 0, { life: 0.5 }); }
        if (this.st > (this.phase >= 3 ? 2.6 : 3.4)) { this.state = 'stalk'; this.st = 0; this.cool = 0.6; this.chain = 0; }
        break;
      }
      case 'stagger': {
        A.kneel = 1; A.neckPitch = 0.55; A.headPitch = 0.3;
        this.vel.multiplyScalar(Math.exp(-6 * dt));
        if (this.st > 2.3) { this.state = 'stalk'; this.st = 0; this.cool = 0.5; }
        break;
      }
      case 'sweepWind': {
        // head pulled back to one side; the area lights up
        A.neckYaw = -0.85 * this.sweepSide; A.neckPitch = 0.4; A.headPitch = 0.2; face = this.sweepFace; turn = 3;
        this.showMark(7.6, 1.75, 1, this.st / (0.75 * fast));
        if (this.st >= 0.75 * fast) { this.state = 'sweep'; this.st = 0; this.hitDone = false; app.bus.emit('bossSweep'); }
        break;
      }
      case 'sweep': {
        const k = clamp(this.st / 0.32, 0, 1);
        A.neckYaw = lerp(-0.85, 0.95, k) * this.sweepSide; A.neckPitch = 0.45; A.headPitch = 0.25; A.snap = SNAP_YAW; face = this.sweepFace;
        this.mark.visible = false;
        if (!this.hitDone && k > 0.25 && k < 0.95 && P.mode !== 'ko') {
          const f = _c.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), dx = P.pos.x - (this.pos.x + f.x * 1.5), dz = P.pos.z - (this.pos.z + f.z * 1.5), dd = Math.hypot(dx, dz);
          if (dd < 7.6 && (dx * f.x + dz * f.z) / Math.max(dd, 0.01) > -0.2 && P.pos.y - this.pos.y < 3.2) { this.hitDone = true; P.hurt(this.dmg('sweep'), this.pos, 13); }
        }
        if (this.st % 0.05 < dt && k < 1) { const p = this.stag.tipWorld((Math.random() * 12) | 0, _c); app.fx.one('gloommote', p.x, p.y, p.z, 0, 0.5, 0, { life: 0.5 }); }
        if (this.st > 1.05 * fast) { this.state = 'stalk'; this.st = 0; this.cool = rand(1, 1.8) * fast; }
        break;
      }
      case 'stompWind': {
        A.rear = 0.78; A.flail = 1; A.neckPitch = -0.35; A.headPitch = -0.3; face = Math.atan2(toP.x, toP.z); turn = 2;
        this.showMark(4.5, 0.6, 1, this.st / (0.95 * fast), true);
        if (this.st >= 0.95 * fast) { this.state = 'stomp'; this.st = 0; this.slam(0); }
        break;
      }
      case 'stomp': {
        A.rear = 0; A.snap = SNAP_REAR; A.neckPitch = 0.4; A.headPitch = 0.2;
        if (this.phase >= 3 && this.st > 0.45 && !this.second) { this.second = true; this.slam(1); }
        if (this.st > 1.1 * fast) { this.second = false; this.state = 'stalk'; this.st = 0; this.cool = rand(1, 1.8) * fast; }
        break;
      }
      case 'thornWind': {
        // the antlers go up... and down into the ground
        A.neckPitch = this.st < 0.55 * fast ? -0.4 : 1.0; A.headPitch = this.st < 0.55 * fast ? -0.3 : 0.5; face = Math.atan2(toP.x, toP.z); turn = 3;
        if (this.st >= 0.8 * fast) { this.state = 'thorns'; this.st = 0; this.thornLines(toP); app.cam.shake(0.3); app.bus.emit('bossThorns'); }
        break;
      }
      case 'thorns': {
        A.neckPitch = 1.0; A.headPitch = 0.5;
        if (this.st > 1.3) { this.state = 'stalk'; this.st = 0; this.cool = rand(1.2, 2) * fast; }
        break;
      }
      case 'orbWind': {
        A.neckPitch = -0.3; A.headPitch = -0.25; face = Math.atan2(toP.x, toP.z); turn = 3;
        this.glowMat.color.set('#ffffff').multiplyScalar(2 + this.st * 4);
        if (this.st >= 0.75 * fast) { this.state = 'orbs'; this.st = 0; this.shot = 0; }
        break;
      }
      case 'orbs': {
        A.neckPitch = -0.15; face = Math.atan2(toP.x, toP.z); turn = 3;
        const n = this.phase >= 3 ? 5 : 3;
        if (this.shot < n && this.st > this.shot * 0.22) { this.orb(this.shot, n); this.shot++; }
        if (this.st > n * 0.22 + 0.6) { this.state = 'stalk'; this.st = 0; this.cool = rand(1.4, 2.2) * fast; }
        break;
      }
    }
    if (this.state !== 'charge' && this.state !== 'skid' && this.state !== 'stalk') { this.vel.x = damp(this.vel.x, 0, 6, dt); this.vel.z = damp(this.vel.z, 0, 6, dt); }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    // stay inside the ring (a charge runs out to the stones)
    const r = Math.hypot(this.pos.x - this.c.x, this.pos.z - this.c.z), lim = this.state === 'charge' ? 39.5 : BOSS_R;
    if (r > lim) { this.pos.x = this.c.x + (this.pos.x - this.c.x) / r * lim; this.pos.z = this.c.z + (this.pos.z - this.c.z) / r * lim; }
    this.pos.y = damp(this.pos.y, app.era.groundAt(this.pos.x, this.pos.z), 10, dt);
    A.speed = this.state === 'charge' ? speed : Math.hypot(this.vel.x, this.vel.z);
    if (face !== null) this.yaw = dampAngle(this.yaw, face, turn, dt);
    this.updateSpikes(dt); this.updateWaves(dt);
    this.bump(P);
  }
  dmg(kind) { return Math.round(ATTACK[kind] * (this.phase >= 3 ? 1.15 : 1)); }
  choose(d, facing) {
    const ph = this.phase, opts = [];
    if (d < 7.5 && facing > 0.4) opts.push(['sweep', 3]);
    if (d < 11) opts.push(['stomp', d < 6 ? 3 : 1.5]);
    if (d > 7) opts.push(['charge', d > 13 ? 4 : 2]);
    if (ph >= 2 && d > 5) opts.push(['thorns', 2.4]);
    if (ph >= 2 && d > 8) opts.push(['orbs', 2]);
    if (!opts.length) opts.push(['charge', 1]);
    let sum = 0; for (const o of opts) { if (o[0] === this.last) o[1] *= 0.35; sum += o[1]; }
    let r = Math.random() * sum, pick = opts[0][0]; for (const o of opts) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } }
    this.last = pick; this.st = 0;
    if (pick === 'charge') { this.state = 'chargeWind'; this.chain = ph - 1; }
    else if (pick === 'sweep') { this.state = 'sweepWind'; this.sweepSide = Math.random() < 0.5 ? 1 : -1; this.sweepFace = this.yaw; }
    else if (pick === 'stomp') this.state = 'stompWind';
    else if (pick === 'thorns') this.state = 'thornWind';
    else this.state = 'orbWind';
    this.app.bus.emit('bossWind', { kind: pick });
  }
  // is a point near his body (from the rump to the antlers)?
  touches(p, r, front = 3.2) {
    const f = _c.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const ax = this.pos.x - f.x * 2.2, az = this.pos.z - f.z * 2.2, bx = this.pos.x + f.x * front, bz = this.pos.z + f.z * front;
    const ex = bx - ax, ez = bz - az, t = clamp(((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez), 0, 1);
    return Math.hypot(p.x - (ax + ex * t), p.z - (az + ez * t)) < r;
  }
  // Sprig bumps into his legs (and can run underneath him)
  bump(P) {
    if (this.state === 'purify') return;
    const f = _c.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), sx = f.z, sz = -f.x;
    for (const [lz, lx] of [[1.45, 0.52], [1.45, -0.52], [-1.45, 0.56], [-1.45, -0.56]]) {
      const x = this.pos.x + f.x * lz + sx * lx, z = this.pos.z + f.z * lz + sz * lx, dx = P.pos.x - x, dz = P.pos.z - z, dd = Math.hypot(dx, dz), m = 0.75;
      if (dd < m && dd > 1e-4 && P.pos.y - this.pos.y < 2) { P.pos.x += dx / dd * (m - dd); P.pos.z += dz / dd * (m - dd); }
    }
  }
  // the nearest point of his body, for Sprig's sword
  targets() {
    const P = this.app.player.pos, f = _c.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const ax = this.pos.x - f.x * 2.1, az = this.pos.z - f.z * 2.1, bx = this.pos.x + f.x * 2.6, bz = this.pos.z + f.z * 2.6;
    const ex = bx - ax, ez = bz - az, t = clamp(((P.x - ax) * ex + (P.z - az) * ez) / (ex * ex + ez * ez), 0, 1);
    this.proxy.pos.set(ax + ex * t, this.pos.y + (this.stag.cur.kneel * -0.8), az + ez * t);
    this.proxy.alive = this.alive && this.awake; this.proxy.state = this.state === 'purify' ? 'dying' : '';
    return [this.proxy];
  }
  // ---------- attacks ----------
  showStrip(k) {
    const app = this.app, S = this.strip, c = this.c;
    // from his chest to the ring's edge along his aim
    const ox = this.pos.x + this.dir.x * 2, oz = this.pos.z + this.dir.z * 2;
    const b = (ox - c.x) * this.dir.x + (oz - c.z) * this.dir.z, cc = (ox - c.x) ** 2 + (oz - c.z) ** 2 - 40.2 ** 2, L = Math.max(4, -b + Math.sqrt(Math.max(0, b * b - cc)));
    S.visible = true; S.position.set(ox, this.ring.gy + 0.17, oz); S.rotation.y = Math.atan2(-this.dir.x, -this.dir.z); S.scale.set(3.4, 1, L);
    S.material.uniforms.len.value = L; S.material.uniforms.t.value = this.t; S.material.uniforms.a.value = clamp(k * 1.5, 0, 1) * (0.7 + Math.sin(this.t * 18) * 0.3);
  }
  showMark(R, W, fill, k, around) {
    const M = this.mark, u = M.material.uniforms;
    M.visible = true; M.position.set(this.pos.x, this.ring.gy + 0.18, this.pos.z); M.rotation.y = around ? 0 : this.yaw;
    const sc = Math.max(1, (R + W) / 10); M.scale.setScalar(sc);
    u.R.value = R / sc; u.W.value = W / sc; u.fill.value = fill; u.arc.value = around ? 7 : 1.75; u.t.value = this.t; u.a.value = clamp(k * 1.6, 0, 1) * (0.6 + Math.sin(this.t * 20) * 0.25);
  }
  crash(stone) {
    const app = this.app; this.state = 'stunned'; this.st = 0; this.chain = 0;
    this.vel.set(-this.dir.x * 3, 0, -this.dir.z * 3);
    app.cam.shake(0.8); app.combat.hitstop = Math.max(app.combat.hitstop, 0.12);
    const hx = this.pos.x + this.dir.x * 3.4, hz = this.pos.z + this.dir.z * 3.4, gy = this.ring.gy;
    app.fx.burst('spark', hx, gy + 3, hz, 30, 9, { col: [3, 2.2, 1.2] }); app.fx.burst('dust', stone.x, gy + 1.5, stone.z, 26, 5, { up: 0.8 });
    app.fx.burst('gloom', hx, gy + 3, hz, 16, 4, { up: 0.5 });
    app.combat.num(_a.set(this.pos.x, gy + 6, this.pos.z), 'STUNNED!', 'slip');
    app.bus.emit('bossCrash');
  }
  slam(i) {
    const app = this.app, f = _c.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const x = this.pos.x + f.x * 2.6, z = this.pos.z + f.z * 2.6, gy = this.ring.gy;
    this.mark.visible = false;
    this.waves.push({ x, z, R: 2.5, hit: false, m: i ? this.wave2 : this.wave });
    app.cam.shake(0.6); app.fx.ring('dust', x, gy + 0.3, z, 2, 30, 12, { vy: 1.2 }); app.fx.ring('gloommote', x, gy + 0.4, z, 1.5, 22, 9, { vy: 1.6 });
    app.bus.emit('slam', { boss: true });
  }
  updateWaves(dt) {
    const P = this.app.player;
    for (const w of this.waves) {
      w.R += dt * 17; const m = w.m, u = m.material.uniforms;
      m.visible = true; m.position.set(w.x, this.ring.gy + 0.2, w.z); u.R.value = w.R; u.W.value = 0.9; u.fill.value = 0; u.arc.value = 7; u.a.value = 1 - smooth(16, 23, w.R);
      if (!w.hit && P.mode !== 'ko') {
        const d = Math.hypot(P.pos.x - w.x, P.pos.z - w.z), air = P.pos.y - this.app.era.groundAt(P.pos.x, P.pos.z);
        if (Math.abs(d - w.R) < 0.9 && air < 0.6) { w.hit = true; P.hurt(this.dmg('stomp'), _a.set(w.x, P.pos.y, w.z), 10); }
      }
      if (w.R > 23) { w.dead = true; m.visible = false; }
    }
    this.waves = this.waves.filter(w => !w.dead);
  }
  thornLines(toP) {
    const fans = this.phase >= 3 ? [-0.42, 0, 0.42] : [0];
    const base = Math.atan2(toP.x, toP.z), gy = this.ring.gy;
    for (const da of fans) {
      const a = base + da, fx = Math.sin(a), fz = Math.cos(a);
      for (let i = 0; i < 13; i++) {
        const x = this.pos.x + fx * (3.2 + i * 2), z = this.pos.z + fz * (3.2 + i * 2);
        if (Math.hypot(x - this.c.x, z - this.c.z) > 42) break;
        const crack = new THREE.Mesh(this.mark.geometry, this.crackMat.clone()); crack.position.set(x, gy + 0.19, z); crack.scale.setScalar(0.16); this.app.scene.add(crack);
        const u = crack.material.uniforms; u.R.value = 3.6; u.W.value = 4; u.fill.value = 1; u.arc.value = 7;
        this.spikes.push({ x, z, at: this.t + 0.45 + i * 0.09, m: crack, kind: 'crack', yaw: a });
      }
    }
  }
  updateSpikes(dt) {
    const app = this.app, P = app.player, gy = this.ring.gy;
    for (const s of this.spikes) {
      if (s.kind === 'crack') {
        s.m.material.uniforms.a.value = 0.5 + Math.sin(this.t * 25) * 0.3; s.m.material.uniforms.t.value = this.t;
        if (this.t >= s.at) {
          s.m.removeFromParent(); s.m.material.dispose();
          const m = new THREE.Mesh(this.spikeGeo, this.spikeMat); m.position.set(s.x, gy - 0.2, s.z); m.rotation.y = s.yaw + Math.random() * TAU; m.scale.set(1, 0.01, 1); m.castShadow = true; app.scene.add(m);
          s.kind = 'spike'; s.m = m; s.t0 = this.t;
          app.fx.burst('dust', s.x, gy + 0.3, s.z, 5, 3, { up: 0.6 }); app.fx.burst('gloom', s.x, gy + 0.5, s.z, 4, 2.5, { up: 1 });
          if (P.mode !== 'ko' && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 1.5 && P.pos.y - gy < 2.4) { P.hurt(this.dmg('thorn'), _a.set(s.x, P.pos.y, s.z), 7); P.vel && (P.vel.y = Math.max(P.vel.y, 7)); }
          app.bus.emit('thornBurst');
        }
      } else {
        const a = this.t - s.t0, grow = a < 0.12 ? 1.2 * (1 - Math.pow(1 - a / 0.12, 3)) : a < 0.25 ? lerp(1.2, 1, (a - 0.12) / 0.13) : 1, sink = smooth(1.1, 1.5, a);
        s.m.scale.set(1, Math.max(0.01, grow * (1 - sink)), 1);
        if (a > 1.5) { s.dead = true; s.m.removeFromParent(); }
      }
    }
    this.spikes = this.spikes.filter(s => !s.dead);
  }
  orb(i, n) {
    const app = this.app, C = app.combat, P = app.player, tip = this.stag.tipWorld(i * 5 + 2, new V());
    const m = new THREE.Mesh(C.orbGeo, C.orbMat), halo = new THREE.Mesh(C.orbGeo, C.orbHalo); halo.scale.setScalar(2.1); m.add(halo); app.scene.add(m); m.scale.setScalar(1.6);
    const spread = (i - (n - 1) / 2) * 0.5, side = new V(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const v = new V(P.pos.x - tip.x, P.pos.y + 0.7 - tip.y, P.pos.z - tip.z).setLength(7.5).addScaledVector(side, spread * 6).add(new V(0, 3, 0));
    C.orbs.push({ m, halo, p: tip.clone(), v, life: 5.5, owner: this, friendly: false, t: 0 });
    app.fx.burst('gloom', tip.x, tip.y, tip.z, 6, 2); app.bus.emit('orb');
  }
  // a knocked-back orb flies into him
  orbHit(b) {
    const d = b.p.distanceTo(this.aimAt);
    if (d > 2.8) return false;
    this.hit(70, _a.copy(b.v).setY(0).normalize(), { stagger: 110 });
    this.app.combat.num(b.p, '70', 'crit'); this.app.fx.burst('magic', b.p.x, b.p.y, b.p.z, 24, 6); this.app.cam.shake(0.4);
    return true;
  }
  summon(list) {
    const app = this.app;
    for (const [kind, n] of list) for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), r = rand(12, 26), x = this.c.x + Math.cos(a) * r, z = this.c.z + Math.sin(a) * r;
      const e = new Enemy(app, kind, x, z, null); e.aggro = true; e.state = 'chase'; e.cool = 1.5 + i * 0.4; app.combat.enemies.push(e);
      e.sq = 0.2; e.sqV = 8;
      app.fx.burst('gloom', x, this.ring.gy + 0.5, z, 16, 3, { up: 1.2 }); app.fx.ring('gloommote', x, this.ring.gy + 0.2, z, 0.5, 10, 3, { vy: 2 });
    }
  }
  // ---------- beaten: the Gloom pours out of him ----------
  beaten() {
    const app = this.app, P = app.player;
    this.clearAttack(); this.state = 'purify'; this.st = 0; this.awake = true;
    app.combat.hitstop = 0.3; app.combat.slowT = 1.4; app.cam.shake(0.9);
    // his creatures fall with him
    for (const e of app.combat.enemies) if (e.alive && e.state !== 'dying') e.hit(e.hp + 1, null, {});
    for (const b of app.combat.orbs) { b.life = 0; }
    app.bus.emit('bossDown', { id: 'gloamhorn' });
    app.hud.boss(null);
    // where Sprig will stand for the film (the final blow lands up close): 9 m from him, inside the ring,
    // clear of the standing stones; the camera shots are built around that spot
    const E = app.era, spotOk = (x, z) => { if (Math.hypot(x - this.c.x, z - this.c.z) > 35) return false; const gy = E.groundAt(x, z); for (const c of E.cols.near(x, z, [])) if (E.cols.push(c, x, z, 0.8, gy + 0.2, gy + 2)) return false; return true; };
    let toH = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), spot = null;
    for (let i = 0; i < 19 && !spot; i++) { const a = toH + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35, x = this.pos.x + Math.sin(a) * 9, z = this.pos.z + Math.cos(a) * 9; if (spotOk(x, z)) { spot = [x, z]; toH = a; } }
    if (!spot) { toH = Math.atan2(this.c.x - this.pos.x, this.c.z - this.pos.z); spot = [this.pos.x + Math.sin(toH) * 9, this.pos.z + Math.cos(toH) * 9]; }
    const side = new V(Math.cos(toH), 0, -Math.sin(toH));
    const head = () => this.stag.headWorld(new V());
    this.pureK = 0;
    new Cinema(app, {
      skipAfter: 2.5, bound: { x: this.c.x, z: this.c.z, r: 39 },
      shots: [
        { dur: 2.4, cam: (k) => { const p = this.pos.clone().addScaledVector(side, 13 - k * 2).add(new V(Math.sin(toH) * 3, 3.2 - k * 0.8, Math.cos(toH) * 3)); return [p, this.pos.clone().setY(this.pos.y + 2.2)]; }, blendIn: 0.5 },
        { dur: 2.4, fov: 46, cam: (k) => { const h = head(), f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const p = h.clone().addScaledVector(f, 4.2 - k * 0.6).addScaledVector(side, 1.6).setY(h.y - 0.6 + k * 0.4); return [p, h]; } },
        { dur: 3.2, cam: (k) => { const p = this.pos.clone().addScaledVector(side, -10 - k * 5).add(new V(Math.sin(toH) * 6, 2.2 + k * 4, Math.cos(toH) * 6)); return [p, this.pos.clone().setY(this.pos.y + 3 + k * 1.2)]; } },
        { dur: 3.0, cam: (k) => { const h = head(); const p = new V(P.pos.x + Math.sin(toH) * 3.4 + side.x * 1.6, P.pos.y + 1.9 + k * 0.3, P.pos.z + Math.cos(toH) * 3.4 + side.z * 1.6); return [p, h.setY(h.y - 1.2)]; } }
      ],
      events: [
        { at: 0.2, fn: () => { Object.assign(this.stag.a, { kneel: 1, neckPitch: 0.7, headPitch: 0.4, speed: 0 }); } },
        { at: 0.8, fn: () => { this.gush = true; } },
        { at: 2.6, fn: () => { const h = head(); app.fx.burst('spark', h.x, h.y + 1.5, h.z, 40, 8, { col: [3, 1.6, 3.4] }); this.stag.crystals.forEach(c => c.visible = false); app.bus.emit('crystalsBreak'); } },
        { at: 2.5, must: true, fn: () => {
          // the final blow lands up close: step Sprig back to a good distance (unseen, during the close-up)
          P.vel.set(0, 0, 0); if (P.action && P.action.cancel) P.action.cancel();
          P.place(spot[0], spot[1], Math.atan2(this.pos.x - spot[0], this.pos.z - spot[1]));
        } },
        { at: 3.2, fn: () => { this.stag.a.neckPitch = 0.2; this.stag.a.headPitch = 0; } },
        { at: 4.6, fn: (C) => { this.gush = false; this.shine = true; C.shake = 0.6; app.fx.ring('heal', this.pos.x, this.pos.y + 1, this.pos.z, 3, 26, 12, { vy: 2 }); app.fx.burst('gold', this.pos.x, this.pos.y + 3, this.pos.z, 30, 6, { up: 1.4 }); app.bus.emit('purify'); } },
        { at: 5.6, fn: () => { Object.assign(this.stag.a, { kneel: 0, neckPitch: -0.1, headPitch: -0.1 }); this.wallWant = 0; } },
        { at: 6.0, fn: () => titleCard('THE GUARDIAN IS FREE', 'GLIMMERHORN', 'Spirit of Whisperwood', 3800, 'gold') },
        { at: 8.6, fn: () => { Object.assign(this.stag.a, { neckPitch: 0.7, headPitch: 0.35 }); } },
        { at: 9.4, must: true, fn: () => this.giveSeed() }
      ],
      update: (dt, t) => {
        if (this.gush && Math.random() < dt * 30) { const p = this.pos; app.fx.one('gloom', p.x + rand(-1.5, 1.5), p.y + rand(1.5, 4), p.z + rand(-1.5, 1.5), rand(-1, 1), rand(2, 5), rand(-1, 1), { life: 1.2, scale: 2 }); }
        if (t > 5.6) { const want = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); this.yaw = dampAngle(this.yaw, want, 1.6, dt); }
        if (this.shine) { this.pureK = Math.min(1, this.pureK + dt / 1.6); this.stag.setPure(this.pureK); if (Math.random() < dt * 20) app.fx.one('gold', this.pos.x + rand(-2, 2), this.pos.y + rand(1, 5), this.pos.z + rand(-2, 2), 0, 1, 0); }
      },
      onEnd: () => this.freedNow()
    }).start();
  }
  giveSeed() {
    const app = this.app, P = app.player;
    if (app.prog.opened['seed-arena'] || (app.prog.drops && app.prog.drops['seed-arena'])) return;
    const x = lerp(this.pos.x, P.pos.x, 0.55), z = lerp(this.pos.z, P.pos.z, 0.55);
    app.restore.drop('seed-arena', x, z);
  }
  freedNow() {
    const app = this.app, S = app.prog;
    this.stag.setPure(1); this.wallWant = 0;
    S.flags.gloamhorn = 1; S.flags.glimmerhorn = 1;
    this.setFree(); this.giveSeed();
    app.bus.emit('bossFreed', { id: 'gloamhorn' }); app.quests && app.quests.refresh && app.quests.refresh();
    app.save();
    // he speaks
    setTimeout(() => { if (app.state === 'play') app.dialogue.open(this.talker(), 'glim_0'); }, 400);
  }
  // talking to him (and later, riding him)
  talker() {
    const h = this.stag.headWorld(new V());
    return { id: 'glimmer', name: 'Glimmerhorn', pos: this.pos.clone(), talking: false,
      cam: (app) => { const P = app.player.pos, toH = Math.atan2(this.pos.x - P.x, this.pos.z - P.z), side = new V(Math.cos(toH), 0, -Math.sin(toH));
        return [new V(P.x - Math.sin(toH) * 3.4 + side.x * 2.2, P.y + 1.4, P.z - Math.cos(toH) * 3.4 + side.z * 2.2), new V(lerp(P.x, h.x, 0.6), lerp(P.y + 1, h.y - 0.5, 0.6), lerp(P.z, h.z, 0.6))]; } };
  }
  freeIdle(dt) {
    // grazing, looking up, a soft gold shimmer
    const A = this.stag.a, k = Math.sin(this.t * 0.25);
    A.neckPitch = k > 0.3 ? 0.95 : 0.05; A.headPitch = k > 0.3 ? 0.45 : 0; A.speed = 0;
    if (Math.random() < dt * 3) this.app.fx.one('gold', this.pos.x + rand(-2, 2), this.pos.y + rand(2, 5), this.pos.z + rand(-2, 2), 0, 0.5, 0);
  }
  // put the body where he is and move it on (the rider does this earlier in the frame, to sit exactly on him)
  poseModel(dt) { const S = this.stag; S.root.position.copy(this.pos); S.root.rotation.set(this.pitch || 0, this.yaw, this.roll || 0); S.update(dt); S.root.updateMatrixWorld(true); }
  place() { this.stag.root.position.copy(this.pos); this.stag.root.rotation.y = this.yaw; this.stag.update(0.016); }
}
