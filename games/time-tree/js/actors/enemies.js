// Creatures of the Gloom. They were ordinary animals and sprites of the forest until the darkness got into
// them; beaten, the darkness bursts out of them as smoke and they drift away as little lights.
//   Gloomling        a hopping blob of darkness that pounces
//   Thornback        a boar grown over with thorns: scrapes the ground, then charges in a straight line
//                    (and is stunned if it runs into a tree or a stone)
//   Murkwisp         a floating wisp that keeps its distance and throws slow orbs that follow you
//   Gloomling Brute  a big Gloomling with horns that slams the ground (a mini-boss)
// Every creature: wanders until it notices you, comes closer, warns before it attacks (a glow and a pose),
// can be staggered, flashes and squashes when hit, and is pushed back by strong hits.
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, tint, merge, clamp, lerp, damp, dampAngle, wrapAngle, TAU } from '../core/engine.js';

const V = THREE.Vector3;
const DARK = '#2a1240', DARK2 = '#170a26', GLOW = '#ff5ad9';

function eyePair(parent, y, z, sep, r, col = GLOW) {
  const m = glowMat(col, { k: 2.6 }), eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); e.scale.set(1, 0.6, 0.5); e.position.set(s * sep, y, z); e.rotation.z = s * -0.35; parent.add(e); eyes.push(e); }
  return eyes;
}
function thorns(n, r, h, y, seed, col = '#3a1a52') {
  const parts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + seed, c = new THREE.ConeGeometry(r * 0.16, h * (0.7 + ((i * 7) % 5) * 0.1), 5); c.rotateX(0.5); c.rotateY(-a + Math.PI / 2); c.translate(Math.cos(a) * r * 0.55, y, Math.sin(a) * r * 0.55); parts.push(tint(c, col)); }
  return merge(parts);
}

export const KINDS = {
  gloomling: { name: 'Gloomling', hp: 34, dmg: 9, speed: 4.6, r: 0.55, sight: 17, reach: 1.6, poise: 10, xp: 6, amber: [2, 5], drops: [['gloomdust', 0.35]] },
  thornback: { name: 'Thornback', hp: 80, dmg: 15, speed: 4.2, r: 1.0, sight: 22, reach: 2.2, poise: 30, xp: 14, amber: [5, 10], drops: [['thornhide', 0.45]] },
  murkwisp: { name: 'Murkwisp', hp: 42, dmg: 11, speed: 3.6, r: 0.5, sight: 26, reach: 14, poise: 14, xp: 10, amber: [4, 8], fly: 2.2, ranged: 6, drops: [['wispglass', 0.4]] },
  brute: { name: 'Gloomling Brute', hp: 300, dmg: 20, speed: 3.4, r: 1.4, sight: 22, reach: 3.2, poise: 80, xp: 60, amber: [25, 40], elite: true, drops: [['gloomheart', 1], ['dew', 0.5]] }
};

function buildGloomling(e, big) {
  const S = big ? 2.4 : 1, body = new THREE.Group(), seed = big ? 77 : 3 + Math.floor(Math.random() * 50);
  const bm = worldMat({ vc: true, wrap: 0.5, rim: 2.4, emissive: '#3a0a5a', ei: 0.5 });
  // a soft drop of darkness: wide at the bottom, a little tuft on top
  const g = blobGeo(0.55 * S, seed, 2, 0.2, 0.88, 1.2); g.translate(0, 0.5 * S, 0);
  tint(g, DARK); const p = g.attributes.position, c = g.attributes.color, A = new THREE.Color('#5a2a8a'), B = new THREE.Color('#12061f'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (1.0 * S), z = p.getZ(i) / (0.55 * S); t.copy(B).lerp(A, clamp(y * 0.9 + z * 0.15, 0, 1)); c.setXYZ(i, t.r, t.g, t.b); }
  const m = new THREE.Mesh(g, bm); m.castShadow = true; body.add(m);
  const th = new THREE.Mesh(thorns(big ? 9 : 5, 0.45 * S, 0.32 * S, 0.95 * S, seed * 0.37, '#4a1f6e'), worldMat({ vc: true, rim: 1.6, emissive: '#5a1a8a', ei: 0.3 })); body.add(th);
  // a curl of Gloom on top like a flame
  const tuft = tubeGeo([[0, 0.98 * S, 0.02, 0.09 * S], [0.06 * S, 1.16 * S, -0.04 * S, 0.07 * S], [-0.02 * S, 1.32 * S, -0.1 * S, 0.045 * S], [-0.1 * S, 1.42 * S, -0.06 * S, 0.012 * S]], 6);
  body.add(new THREE.Mesh(tuft, worldMat({ color: '#3a1458', rim: 2, emissive: '#7a2ab8', ei: 0.4 })));
  if (big) for (const s of [-1, 1]) { const h = tubeGeo([[s * 0.6, 1.5, 0.3, 0.22], [s * 1.0, 1.9, 0.45, 0.16], [s * 1.25, 2.4, 0.3, 0.09], [s * 1.2, 2.8, 0.05, 0.02]], 6); tint(h, '#d9c7e6'); const hm = new THREE.Mesh(h, worldMat({ vc: true, rim: 1 })); hm.castShadow = true; body.add(hm); }
  // two angry glowing eyes (white-hot in the middle) and a jagged grin
  e.eyes = eyePair(body, 0.64 * S, 0.47 * S, 0.19 * S, 0.095 * S, '#ff4fd8');
  const core = glowMat('#fff0ff', { k: 2.2 });
  for (const ey of e.eyes) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.045 * S, 8, 6), core); w.position.z = 0.03 * S; ey.add(w); }
  const grin = []; for (let k = 0; k <= 10; k++) { const u = k / 10 - 0.5; grin.push([u * 0.34 * S, (0.43 + u * u * 0.5) * S, (0.5 - u * u * 0.25) * S, 0.022 * S]); }
  body.add(new THREE.Mesh(tubeGeo(grin, 5), glowMat('#c03ab0', { k: 1.6 })));
  const teeth = []; for (let k = -2; k <= 2; k++) { const u = k * 0.065, tc = new THREE.ConeGeometry(0.03 * S, 0.07 * S, 4); tc.rotateX(Math.PI); tc.translate(u * S, (0.455 + u * u * 0.5) * S, (0.505 - u * u * 0.25) * S); teeth.push(tc); }
  body.add(new THREE.Mesh(merge(teeth), worldMat({ color: '#f4e8ff', emissive: '#a070c0', ei: 0.3 })));
  // stubby feet
  const fm = worldMat({ color: '#1a0a2a', rim: 1 });
  e.feet = [-1, 1].map(s => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.15 * S, 8, 6), fm); f.scale.set(1, 0.6, 1.3); f.position.set(s * 0.25 * S, 0.06 * S, 0.05); body.add(f); return f; });
  e.bodyMat = bm;
  return body;
}
function buildThornback(e) {
  const body = new THREE.Group(), hide = worldMat({ vc: true, wrap: 0.5, rim: 1.8, emissive: '#2a0840', ei: 0.4 });
  const parts = [];
  const torso = blobGeo(1, 41, 2, 0.18, 1, 1.2); torso.scale(0.85, 0.75, 1.35); torso.translate(0, 1.05, 0); parts.push(tint(torso, '#3b2236'));
  const head = blobGeo(0.55, 42, 1, 0.2, 1, 1.4); head.scale(0.9, 0.85, 1.1); head.translate(0, 1.0, 1.35); parts.push(tint(head, '#33192f'));
  const snout = new THREE.CylinderGeometry(0.22, 0.3, 0.4, 10); snout.rotateX(Math.PI / 2); snout.translate(0, 0.88, 1.85); parts.push(tint(snout, '#5a3048'));
  for (const s of [-1, 1]) { const tk = tubeGeo([[s * 0.2, 0.8, 1.75, 0.07], [s * 0.38, 0.85, 1.95, 0.055], [s * 0.42, 1.08, 2.05, 0.035], [s * 0.35, 1.25, 2.0, 0.01]], 6); parts.push(tint(tk, '#efe3cf')); }
  for (const s of [-1, 1]) { const ear = new THREE.ConeGeometry(0.14, 0.35, 5); ear.rotateZ(s * -0.7); ear.translate(s * 0.38, 1.45, 1.15); parts.push(tint(ear, '#2a1426')); }
  const m = new THREE.Mesh(merge(parts), hide); m.castShadow = true; body.add(m);
  // thorns down the back
  const tp = []; for (let i = 0; i < 14; i++) { const z = -0.9 + i * 0.16, s = i % 2 ? 1 : -1, c = new THREE.ConeGeometry(0.09, 0.5 + Math.sin(i * 0.7) * 0.15, 5); c.rotateX(-0.6); c.rotateZ(s * 0.35); c.translate(s * 0.18, 1.72 - Math.abs(z) * 0.12, z); tp.push(tint(c, '#7a3a9a')); }
  body.add(new THREE.Mesh(merge(tp), worldMat({ vc: true, emissive: '#5a1a8a', ei: 0.4, rim: 1 })));
  e.eyes = eyePair(body, 1.12, 1.78, 0.22, 0.07);
  const lm = worldMat({ color: '#2a1426', rim: 1 });
  e.legs = [[-0.45, 0.6], [0.45, 0.6], [-0.45, -0.6], [0.45, -0.6]].map(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.62, 7), lm); l.geometry.translate(0, -0.31, 0); l.position.set(x, 0.62, z); l.castShadow = true; body.add(l); return l; });
  e.bodyMat = hide;
  return body;
}
function buildWisp(e) {
  const body = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), glowMat('#c46bff', { k: 2.2 })); core.position.y = 0; body.add(core);
  const shellG = blobGeo(0.5, 91, 2, 0.3, 1.25, 1.6); shellG.translate(0, 0.1, 0);
  const shell = new THREE.Mesh(shellG, worldMat({ color: '#2b1048', transparent: true, opacity: 0.72, rim: 2.5, emissive: '#3c1070', ei: 0.6, depthWrite: false })); body.add(shell);
  // a pale mask with slit eyes
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, -0.9, 1.8, 0.7, 1.4), worldMat({ color: '#e6dcf0', double: true, rim: 1 })); mask.position.set(0, 0.12, 0.2); body.add(mask);
  e.eyes = eyePair(body, 0.16, 0.48, 0.1, 0.05, '#ffe6ff');
  e.motes = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), glowMat('#e08bff', { k: 2.5 })); body.add(m); e.motes.push(m); }
  e.core = core; e.bodyMat = shell.material;
  return body;
}

export class Enemy {
  constructor(game, kind, x, z, camp) {
    const K = KINDS[kind];
    this.g = game; this.kind = kind; this.K = K; this.camp = camp;
    this.hp = K.hp; this.maxHp = K.hp; this.poise = K.poise; this.r = K.r;
    this.pos = new V(x, game.era.groundAt(x, z), z); this.vel = new V(); this.yaw = Math.random() * TAU; this.home = new V(x, 0, z);
    this.state = 'idle'; this.t = 0; this.st = 0; this.alive = true; this.flash = 0; this.sq = 1; this.sqV = 0; this.aggro = false; this.dead = 0; this.lastHit = 0;
    this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.root.add(this.pivot);
    this.model = K.build ? K.build(this) : kind === 'thornback' ? buildThornback(this) : kind === 'murkwisp' ? buildWisp(this) : buildGloomling(this, kind === 'brute');
    this.lastSafe = { x, y: this.pos.y, z }; this.lastG = this.pos.y;
    this.pivot.add(this.model);
    game.scene.add(this.root);
    this.wander = new V(x, 0, z); this.wanderT = 0; this.hitBy = new Set(); this.cool = 1 + Math.random();
    this.fly = K.fly || 0; this.bob = Math.random() * 10;
  }
  // whom it is after: Sprig, or its prey ({ pos, mode, hurt(dmg, from) }) until somebody hits it or gets in its way
  get foe() { const Y = this.prey; if (!Y || this.angry > 0) return this.g.player; const P = this.g.player; return P.mode !== 'ko' && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 3.4 && Math.abs(P.pos.y - this.pos.y) < 3 ? P : Y; }
  get dist() { const P = this.foe.pos; return Math.hypot(P.x - this.pos.x, P.z - this.pos.z); }
  remove() { this.root.removeFromParent(); this.alive = false; if (this.K.cleanup) this.K.cleanup(this); }
  // hit by the hero. dmg, dir (push direction, flat), o: { stagger, launch, kind }
  hit(dmg, dir, o = {}) {
    if (!this.alive || this.state === 'dying') return false;
    if (this.K.armor) dmg = Math.max(1, Math.round(this.K.armor(this, dmg)));
    this.lastDmg = dmg;
    this.hp -= dmg; this.flash = Math.max(this.flash, o.soft ? 0.05 : 0.13); this.sqV -= 3 + Math.min(4, dmg * 0.08); this.aggro = true; this.lastHit = this.t; if (this.prey) this.angry = 4;
    const push = (o.knock ?? 4) / (this.K.mass || (this.kind === 'brute' ? 4 : this.kind === 'thornback' ? 2 : 1));
    if (dir) { this.vel.x += dir.x * push; this.vel.z += dir.z * push; }
    if (o.launch && this.kind !== 'brute' && !(this.K.mass > 3)) this.vel.y = o.launch;
    this.poise -= o.stagger ?? dmg;
    if (this.poise <= 0 && this.state !== 'dying') { this.poise = this.K.poise; this.state = 'stagger'; this.st = 0; }
    if (this.hp <= 0) { this.state = 'dying'; this.st = 0; this.g.combat.onEnemyDown(this); }
    return true;
  }
  update(dt) {
    const g = this.g, K = this.K; if (this.angry > 0) this.angry -= dt; const P = this.foe;
    this.t += dt; this.st += dt; this.cool -= dt;
    const d = this.dist, toP = new V(P.pos.x - this.pos.x, 0, P.pos.z - this.pos.z), want = new V();
    if (toP.lengthSq() > 1e-6) toP.normalize();
    // noticing the hero
    if (this.state !== 'dying') {
      if (!this.aggro && d < K.sight && P.mode !== 'ko') { this.aggro = true; this.state = 'chase'; this.st = 0; this.g.bus && this.g.bus.emit('aggro', this); }
      if (this.aggro && (d > K.sight * 2.4 || P.mode === 'ko')) { this.aggro = false; this.state = 'idle'; }
    }
    let speed = 0, face = null;
    switch (this.state) {
      case 'idle': {
        this.wanderT -= dt;
        if (this.wanderT <= 0) { this.wanderT = 2 + Math.random() * 4; const a = Math.random() * TAU, r = Math.random() * 8; this.wander.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r); }
        const w = new V(this.wander.x - this.pos.x, 0, this.wander.z - this.pos.z);
        if (w.length() > 1) { want.copy(w.normalize()); speed = K.speed * 0.3; }
        if (this.aggro) { this.state = 'chase'; this.st = 0; }
        break;
      }
      case 'chase': {
        face = Math.atan2(toP.x, toP.z);
        const keep = K.keep ? K.keep(this, d) : this.kind === 'murkwisp' ? 9 : K.reach * 0.8 + (this.kind === 'thornback' ? 5 : 0);
        if (d > keep) { want.copy(toP); speed = K.speed; }
        else if (K.ranged && d < K.ranged) { want.copy(toP).multiplyScalar(-1); speed = K.speed; }
        // circle a little so packs don't stack up (birds of prey circle a lot)
        const cf = K.circle ?? 0.35;
        want.x += -toP.z * Math.sin(this.t * 0.7 + this.bob) * cf; want.z += toP.x * Math.sin(this.t * 0.7 + this.bob) * cf;
        if (K.circle && d <= keep) speed = Math.max(speed, K.speed * 0.6);
        const canAttack = this.cool <= 0 && (K.canAttack ? K.canAttack(this, d) : this.kind === 'thornback' ? d < 16 && d > 4 : this.kind === 'murkwisp' ? d < K.reach : d < K.reach + 1.4);
        if (canAttack && g.combat.canAttack(this)) { this.state = 'windup'; this.st = 0; g.combat.claim(this); this.aim = toP.clone(); if (K.startWindup) K.startWindup(this); }
        break;
      }
      case 'windup': {
        face = Math.atan2(toP.x, toP.z);
        const wt = K.windup ?? (this.kind === 'thornback' ? 0.85 : this.kind === 'brute' ? 0.9 : this.kind === 'murkwisp' ? 0.6 : 0.5);
        if (this.kind === 'thornback' && this.st < wt - 0.2) this.aim.copy(toP);
        if (K.onWindup && this.state === 'windup') K.onWindup(this, dt, toP, d);
        if (this.st >= wt) { this.state = 'attack'; this.st = 0; this.hitBy.clear(); this.did = false; this.startAttack(toP); }
        break;
      }
      case 'attack': this.doAttack(dt, toP, d); face = this.atkFace; break;
      case 'recover': if (this.st > (K.recover ?? (this.kind === 'thornback' ? 0.9 : this.kind === 'brute' ? 1.0 : 0.7))) { this.state = 'chase'; this.st = 0; this.cool = 1.2 + Math.random() * 1.6; g.combat.release(this); } break;
      case 'stunned': if (this.st > (this.dizzy ?? K.stunT ?? 2.2)) { this.state = 'chase'; this.st = 0; this.cool = 1; this.dizzy = undefined; g.combat.release(this); } break;
      case 'stagger': g.combat.release(this); if (this.st > 0.55) { this.state = 'chase'; this.st = 0; this.cool = Math.max(this.cool, 0.6); } break;
      case 'dying': {
        g.combat.release(this);
        if (!this.burst) { this.burst = true; this.die(); }
        if (this.st > 0.45) { this.remove(); return; }
        break;
      }
    }
    // move
    let ground = g.era.groundAt(this.pos.x, this.pos.z);
    // (over the open sky a flyer keeps to the height of the last ground it passed over)
    const killY = g.era.killY;
    if (this.fly && killY !== undefined) { if (ground < killY) ground = this.lastG; else this.lastG = ground; }
    if (this.state !== 'attack' || K.ranged) {
      const k = this.state === 'stagger' || this.state === 'stunned' ? 2 : 7;
      this.vel.x = damp(this.vel.x, want.x * speed, k, dt); this.vel.z = damp(this.vel.z, want.z * speed, k, dt);
    }
    if (this.fly) {
      if (!this.freeFly) {
        const hy = K.hover ? K.hover(this, ground) : ground + this.fly + Math.sin(this.t * 2 + this.bob) * 0.3;
        this.vel.y = damp(this.vel.y, (hy - this.pos.y) * 3, 4, dt);
      }
    } else this.vel.y -= 28 * dt;
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.addScaledVector(this.vel, dt);
    // on an island: walkers stop at the edge, unless a blow sends them over it
    if (!this.fly && killY !== undefined && this.state !== 'dying') {
      const gN = g.era.groundAt(this.pos.x, this.pos.z), knocked = this.state === 'stagger' || this.t - this.lastHit < 0.5;
      if (gN < this.pos.y - 3 && this.onGround && !knocked) {
        this.pos.x = ox; this.pos.z = oz; this.vel.x *= -0.3; this.vel.z *= -0.3; this.wanderT = 0;
        if (this.state === 'attack' && K.wall) K.wall(this);
      }
      if (this.onGround && gN > killY) { const L = this.lastSafe; L.x = ox; L.z = oz; L.y = this.pos.y; }
      if (this.pos.y < this.lastSafe.y - 14) { this.fell(); return; }
    }
    if (!this.fly) { const nx = this.pos.x, nz = this.pos.z, w = g.era.waterAt(nx, nz); if (w > g.era.groundAt(nx, nz) + 0.6) { this.pos.x = ox; this.pos.z = oz; this.vel.x *= -0.3; this.vel.z *= -0.3; this.wanderT = 0; } }
    if (!this.fly && this.pos.y <= ground) { if (this.vel.y < -6) this.sqV -= 2; this.pos.y = ground; this.vel.y = 0; this.onGround = true; } else this.onGround = this.fly ? true : this.pos.y <= ground + 0.05;
    // bump out of trees and stones (a charging boar gets stunned)
    const hitWall = this.pushOut();
    if (hitWall && K.wall && this.state === 'attack' && this.st > 0.15) K.wall(this);
    else if (hitWall && this.kind === 'thornback' && this.state === 'attack' && this.st > 0.15) { this.state = 'stunned'; this.st = 0; this.vel.multiplyScalar(-0.3); g.cam.shake(0.25); g.fx.burst('spark', this.pos.x, this.pos.y + 1, this.pos.z, 14, 5); g.bus && g.bus.emit('stun', this); }
    // keep a little apart from each other and from the hero
    for (const o of g.combat.enemies) { if (o === this || !o.alive) continue; const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, dd = Math.hypot(dx, dz), m = this.r + o.r; if (dd < m && dd > 1e-4) { this.pos.x += dx / dd * (m - dd) * 0.5; this.pos.z += dz / dd * (m - dd) * 0.5; } }
    if (d < this.r + 0.4 && d > 1e-4 && this.state !== 'dying') { this.pos.x -= toP.x * (this.r + 0.4 - d); this.pos.z -= toP.z * (this.r + 0.4 - d); }
    if (face !== null) this.yaw = dampAngle(this.yaw, face, this.state === 'attack' ? 3 : 8, dt);
    else if (Math.hypot(this.vel.x, this.vel.z) > 0.4) this.yaw = dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 6, dt);
    this.puff = (this.puff || Math.random()) - dt;
    if (this.K.puff) this.K.puff(this, dt); else if (this.puff <= 0 && this.state !== 'dying') { this.puff = this.kind === 'brute' ? 0.12 : 0.3; const s = this.kind === 'brute' ? 2.2 : this.kind === 'thornback' ? 1.6 : 1; g.fx.one('gloommote', this.pos.x + (Math.random() - 0.5) * s, this.pos.y + 0.4 * s + Math.random() * 0.6 * s, this.pos.z + (Math.random() - 0.5) * s, 0, 0.6, 0, { life: 1.4 }); }
    this.animate(dt);
  }
  // knocked off an island into the clouds: gone, and what it carried floats back up at the edge
  fell() {
    const g = this.g, L = this.lastSafe;
    this.pos.set(L.x, L.y, L.z); this.hp = 0; this.state = 'dying'; this.st = 0;
    g.combat.release(this); g.combat.onEnemyDown(this);
    g.fx.burst('gloom', L.x, L.y + 0.5, L.z, 8, 2, { up: 0.6 }); g.fx.burst('heal', L.x, L.y + 0.5, L.z, 10, 1.6, { up: 1.4 });
    g.bus && g.bus.emit('enemyFell', this);
    this.remove();
  }
  pushOut() {
    const era = this.g.era, p = this.pos; let hit = false;
    const L = era.cols.near(p.x, p.z, this._c || (this._c = []));
    for (const c of L) { const d = era.cols.push(c, p.x, p.z, this.r, p.y + 0.2, p.y + 1.2); if (d) { p.x += d[0]; p.z += d[1]; hit = true; } }
    const F = era.flora.collidersNear(p.x, p.z, this._f || (this._f = []));
    for (let q = 0; q < F.length; q += 5) { if (F[q + 3] < p.y + 0.3) continue; const dx = p.x - F[q], dz = p.z - F[q + 1], dd = Math.hypot(dx, dz), m = F[q + 2] + this.r; if (dd < m && dd > 1e-4) { p.x += dx / dd * (m - dd); p.z += dz / dd * (m - dd); hit = true; } }
    return hit;
  }
  startAttack(toP) {
    const g = this.g;
    this.atkFace = Math.atan2(this.aim.x, this.aim.z);
    if (this.K.start) { this.K.start(this, toP); return; }   // (a creature with an attack of its own)
    if (this.kind === 'gloomling') { this.vel.set(this.aim.x * 9, 7, this.aim.z * 9); g.bus && g.bus.emit('pounce', this); }
    else if (this.kind === 'thornback') { this.vel.set(this.aim.x * 17, 0, this.aim.z * 17); g.bus && g.bus.emit('charge', this); }
    else if (this.kind === 'brute') { this.vel.set(this.aim.x * 4, 9, this.aim.z * 4); }
    else if (this.kind === 'murkwisp') { g.combat.orb(this); }
  }
  doAttack(dt, toP, d) {
    const g = this.g, P = this.foe, K = this.K;
    if (K.attack) { K.attack(this, dt, toP, d); return; }
    if (this.kind === 'gloomling') {
      if (!this.did && d < this.r + 0.7 && Math.abs(P.pos.y - this.pos.y) < 1.4) { this.did = true; P.hurt(K.dmg, this.pos); }
      if (this.st > 0.2 && this.onGround) { this.state = 'recover'; this.st = 0; }
    } else if (this.kind === 'thornback') {
      this.vel.x = this.aim.x * 17; this.vel.z = this.aim.z * 17;
      if (this.st % 0.12 < dt) g.fx.burst('dust', this.pos.x, this.pos.y + 0.2, this.pos.z, 2, 1.5, { up: 0.3 });
      if (!this.did && d < this.r + 0.8 && Math.abs(P.pos.y - this.pos.y) < 1.6) { this.did = true; P.hurt(K.dmg, this.pos, 13); }
      if (this.st > 1.1) { this.state = 'recover'; this.st = 0; this.vel.multiplyScalar(0.2); }
    } else if (this.kind === 'brute') {
      if (this.st > 0.25 && this.onGround && !this.did) {
        this.did = true; g.cam.shake(0.5); g.fx.ring('dust', this.pos.x, this.pos.y + 0.2, this.pos.z, 1.5, 24, 9, { vy: 1 }); g.fx.ring('gloommote', this.pos.x, this.pos.y + 0.3, this.pos.z, 1.2, 16, 7, { vy: 1.5 });
        g.combat.shock(this.pos, 5.5, K.dmg, this); g.bus && g.bus.emit('slam', this);
      }
      if (this.did && this.st > 0.6) { this.state = 'recover'; this.st = 0; }
    } else if (this.kind === 'murkwisp') {
      if (this.st > 0.4) { this.state = 'recover'; this.st = 0; }
    }
  }
  die() {
    if (this.K.die) { this.K.die(this); this.g.bus && this.g.bus.emit('kill', this); return; }   // (creatures that are not of the Gloom end in a way of their own)
    const g = this.g, p = this.pos, big = this.kind === 'brute' ? 2.2 : this.kind === 'thornback' ? 1.5 : 1;
    g.fx.burst('gloom', p.x, p.y + 0.6 * big, p.z, Math.round(10 * big), 2.5 * big, { up: 0.6 });
    g.fx.burst('gloommote', p.x, p.y + 0.6 * big, p.z, Math.round(12 * big), 4 * big, { up: 0.4 });
    g.fx.burst('heal', p.x, p.y + 0.5 * big, p.z, Math.round(8 * big), 1.6, { up: 1.4 });
    g.bus && g.bus.emit('kill', this);
  }
  animate(dt) {
    const k = 160, dd = 12; this.sqV += (-(this.sq - 1) * k - this.sqV * dd) * dt; this.sq += this.sqV * dt;
    let sq = clamp(this.sq, 0.55, 1.6), tilt = 0, lift = 0;
    const st = this.state, sp = Math.hypot(this.vel.x, this.vel.z);
    if (this.K.anim) { const r = this.K.anim(this, dt); if (r) { sq *= r[0]; tilt = r[1]; lift = r[2]; } }
    if (this.kind === 'gloomling' || this.kind === 'brute') {
      // hops while moving, crouches and glows before a pounce
      if (st === 'windup') { sq *= 0.72 + Math.sin(this.st * 40) * 0.03; }
      else if (sp > 0.5 && this.onGround) { const h = Math.abs(Math.sin(this.t * (this.kind === 'brute' ? 5 : 9))); lift = h * (this.kind === 'brute' ? 0.25 : 0.32); sq *= 0.92 + h * 0.16; }
      if (!this.onGround) sq *= 1.12;
    } else if (this.kind === 'thornback') {
      const run = st === 'attack' ? 2.2 : clamp(sp / 4, 0, 1.3), ph = this.t * (6 + run * 6);
      this.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * run; });
      if (st === 'windup') { tilt = -0.12; this.legs[0].rotation.x = Math.sin(this.st * 22) * 0.7; }
      if (st === 'stunned') { tilt = Math.sin(this.st * 9) * 0.1; }
      lift = Math.abs(Math.sin(ph)) * 0.06 * run;
    } else if (this.kind === 'murkwisp') {
      this.motes.forEach((m, i) => { const a = this.t * 2.2 + i * TAU / 4; m.position.set(Math.cos(a) * 0.6, Math.sin(a * 1.3) * 0.2 + 0.1, Math.sin(a) * 0.6); });
      const glow = st === 'windup' ? 1.4 + this.st * 3 : 1;
      this.core.scale.setScalar(glow);
    }
    if (st === 'stagger') tilt += -0.35 * Math.max(0, 1 - this.st * 2);
    if (st === 'dying') { sq = 1 + this.st * 1.5; this.root.scale.setScalar(Math.max(0.01, 1 - this.st / 0.45)); }
    this.pivot.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.pivot.position.y = lift; this.pivot.rotation.x = tilt;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    // flashing white when hit, glowing eyes before an attack
    if (this.flash > 0) this.flash -= dt;
    const em = this.bodyMat.emissive; em.set(this.K.em || (this.kind === 'murkwisp' ? '#3c1070' : this.kind === 'thornback' ? '#2a0840' : '#3a0a5a')).multiplyScalar(this.kind === 'thornback' ? 0.4 : 0.5);
    if (this.flash > 0) { const k = Math.min(1, this.flash / 0.13); em.r += 1.5 * k; em.g += 1.3 * k; em.b += 1.7 * k; }
    const warn = st === 'windup' ? 1.6 + Math.sin(this.st * 30) * 0.4 : 1;
    for (const e of this.eyes) e.scale.set(warn, 0.6 * warn, 0.5);
  }
}

// groups of creatures that live at a place; they come back a while after being beaten (not once the land
// there is healed)
export class Spawner {
  constructor(game, camps) { this.g = game; this.camps = camps.map(c => Object.assign({ alive: [], cleared: false, timer: 0, on: false }, c)); }
  // everyone goes home (after the hero was knocked out, or a cutscene)
  reset() { for (const c of this.camps) { for (const e of c.alive) if (e.alive) e.remove(); c.alive = []; c.on = false; } this.g.combat.enemies = []; this.g.combat.tokens.clear(); }
  update(dt) {
    const g = this.g, P = g.player.pos;
    for (const c of this.camps) {
      const d = Math.hypot(P.x - c.x, P.z - c.z);
      const S = g.prog, kept = c.keeps && !(S.opened && S.opened[c.keeps]) && !(S.drops && S.drops[c.keeps]);   // (somebody here still carries something the story needs: healed land does not send them away)
      if (c.zone && !kept && g.era.isHealed(c.zone) && !c.alive.some(e => e.alive)) { c.cleared = true; continue; }
      if (c.cleared && !kept) { c.timer -= dt; if (c.timer <= 0 && d > 160) c.cleared = false; continue; }
      if (!c.on && d < (c.wake || 110)) {
        c.on = true; c.alive = [];
        for (const [kind, n] of c.list) for (let i = 0; i < n; i++) {
          let x = c.x, z = c.z;
          for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, r = Math.random() * c.r, tx = c.x + Math.cos(a) * r, tz = c.z + Math.sin(a) * r; if (g.era.waterAt(tx, tz) < g.era.groundAt(tx, tz) + 0.2 && (!g.era.isSafe || g.era.isSafe(tx, tz))) { x = tx; z = tz; break; } }
          const e = new Enemy(g, kind, x, z, c); c.alive.push(e); g.combat.enemies.push(e);
        }
      }
      if (c.on) {
        if (c.alive.every(e => !e.alive)) { c.on = false; c.cleared = true; c.timer = c.respawn || 150; g.bus && g.bus.emit('campCleared', c); }
        else if (d > 220) { for (const e of c.alive) if (e.alive) e.remove(); c.on = false; }
      }
    }
    g.combat.enemies = g.combat.enemies.filter(e => e.alive);
  }
}
