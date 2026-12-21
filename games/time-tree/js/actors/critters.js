// The little animals of the Magic Forest: Puffhops (round, fluffy, long-eared things that hop about,
// nibble the grass, sit up to look around and bound away when Sprig comes too close) and Flutterwings
// (butterflies by day; at night they glow, as moths). They live wherever the land is healthy and never
// where the Gloom lies, so a place healed by a Root Shrine fills with them - the moment it is healed, a
// few pop up right around the shrine.
import { THREE, worldMat, glowMat, clamp, lerp, damp, dampAngle, TAU } from '../core/engine.js';

const V3 = THREE.Vector3;
const HOP_COLS = [['#fff3df', '#ffd6e0'], ['#ffd9b8', '#ffc0b0'], ['#e8d8ff', '#ffd0f0'], ['#d8f5e4', '#ffe0ea'], ['#f2e2c4', '#ffcfa8']];
const WING_COLS = ['#6fc8ff', '#ff8ac8', '#ffd84a', '#b98aff', '#ff9a4a', '#7cf0b0'];

function sph(r, w = 12, h = 9) { return new THREE.SphereGeometry(r, w, h); }
// a wing: a rounded fan, coloured from the body out (lighter at the edge)
function wingGeo(front) {
  const pos = [0, 0, 0], idx = [], cols = [0.5, 0.5, 0.5];
  const n = 9, L = front ? 0.15 : 0.11, a0 = front ? 0.15 : -1.25, a1 = front ? 1.35 : 0.05;
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), r = L * (0.75 + 0.25 * Math.sin(i / n * Math.PI)); pos.push(Math.cos(a) * r, 0, -Math.sin(a) * r * 0.9); cols.push(1, 1, 1); }
  for (let i = 1; i <= n; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

class Puffhop {
  constructor(C, x, z, pop) {
    this.C = C; this.pos = new V3(x, C.ground(x, z), z); this.yaw = Math.random() * TAU; this.t = Math.random() * 5;
    this.state = 'idle'; this.stT = 1 + Math.random() * 2; this.hop = 0; this.hopT = 0; this.from = new V3(); this.to = new V3(); this.sq = 1; this.look = 0;
    const [c1, c2] = HOP_COLS[Math.floor(Math.random() * HOP_COLS.length)], G = C.geo, M = C.mats(c1, c2);
    const root = this.root = new THREE.Group(); const body = this.body = new THREE.Group(); root.add(body);
    const b = new THREE.Mesh(G.body, M.fur); b.position.y = 0.27; b.scale.set(1, 0.9, 1.08); body.add(b);
    const belly = new THREE.Mesh(G.belly, M.belly); belly.position.set(0, 0.22, 0.16); body.add(belly);
    this.ears = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.1, 0.48, -0.02); const m = new THREE.Mesh(G.ear, M.fur); m.position.y = 0.17; m.scale.set(0.55, 1, 0.35); e.add(m);
      const inn = new THREE.Mesh(G.ear, M.inner); inn.position.set(0, 0.17, 0.03); inn.scale.set(0.32, 0.82, 0.2); e.add(inn); e.rotation.set(-0.25, 0, s * 0.28); body.add(e); this.ears.push(e);
    }
    for (const s of [-1, 1]) { const ey = new THREE.Mesh(G.eye, C.dark); ey.position.set(s * 0.11, 0.33, 0.26); ey.scale.set(1, 1.2, 0.6); body.add(ey); }
    const nose = new THREE.Mesh(G.nose, M.inner); nose.position.set(0, 0.27, 0.31); body.add(nose);
    const tail = new THREE.Mesh(G.tail, M.belly); tail.position.set(0, 0.2, -0.28); body.add(tail);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(G.foot, M.fur); f.position.set(s * 0.12, 0.04, 0.08); f.scale.set(1, 0.6, 1.5); body.add(f); }
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    root.scale.setScalar(0.9 + Math.random() * 0.35);
    C.scene.add(root);
    if (pop) { this.pop = 0; root.scale.multiplyScalar(0.001); this.sz = 0.9 + Math.random() * 0.35; C.app.fx.burst('gold', x, this.pos.y + 0.3, z, 10, 1.6, { up: 1 }); C.app.fx.burst('petal', x, this.pos.y + 0.3, z, 6, 2, { up: 1.2 }); }
  }
  update(dt, hero) {
    this.t += dt; const C = this.C, p = this.pos;
    if (this.pop !== undefined) { this.pop += dt * 2.2; const k = Math.min(1, this.pop), s = this.sz * (k < 1 ? 1.25 * Math.sin(k * Math.PI * 0.62) : 1); this.root.scale.setScalar(Math.max(0.001, s)); if (k >= 1) this.pop = undefined; }
    const dh = Math.hypot(hero.x - p.x, hero.z - p.z);
    // too close: bound away
    if (dh < 5.5 && this.state !== 'hop') { this.flee = 2.5; this.startHop(Math.atan2(p.x - hero.x, p.z - hero.z) + (Math.random() - 0.5) * 0.8, 1.6 + Math.random() * 0.6); }
    if (this.flee > 0) this.flee -= dt;
    if (this.state === 'hop') {
      this.hopT += dt / this.hopDur; const k = Math.min(1, this.hopT);
      p.lerpVectors(this.from, this.to, k); p.y = lerp(this.from.y, this.to.y, k) + 4 * this.hopH * k * (1 - k);
      this.sq = k < 0.15 ? 1.15 - k : k > 0.85 ? 0.9 : 1.08;
      if (k >= 1) { this.sq = 0.78; if (this.flee > 0 && Math.random() < 0.85) this.startHop(this.yaw + (Math.random() - 0.5) * 0.7, 1.5 + Math.random() * 0.7); else { this.state = Math.random() < 0.3 ? 'sit' : 'idle'; this.stT = 1 + Math.random() * 3; } }
    } else {
      this.stT -= dt; p.y = damp(p.y, C.ground(p.x, p.z), 10, dt);
      if (this.stT <= 0) {
        if (Math.random() < 0.6) { let a = this.yaw + (Math.random() - 0.5) * 2.2; if (this.home && Math.hypot(p.x - this.home.x, p.z - this.home.z) > 14) a = Math.atan2(this.home.x - p.x, this.home.z - p.z); this.startHop(a, 0.7 + Math.random() * 0.8); }
        else { this.state = Math.random() < 0.4 ? 'sit' : 'idle'; this.stT = 1.5 + Math.random() * 3; }
      }
    }
    this.sq = damp(this.sq, 1, 9, dt);
    // poses: nibbling (head down, bobbing), sitting up (tall, ears up, looking about)
    const nib = this.state === 'idle' ? Math.max(0, Math.sin(this.t * 5)) * 0.18 : 0, sit = this.state === 'sit' ? 1 : 0;
    this.look = damp(this.look, sit ? Math.sin(this.t * 0.9) * 0.8 : 0, 3, dt);
    this.root.position.copy(p); this.root.rotation.y = this.yaw;
    this.body.rotation.x = damp(this.body.rotation.x, nib * 1.4 - sit * 0.35 + (this.state === 'hop' ? -0.15 : 0), 10, dt); this.body.rotation.y = this.look;
    this.body.scale.set(1 / Math.sqrt(this.sq), this.sq + sit * 0.12, 1 / Math.sqrt(this.sq));
    for (let i = 0; i < 2; i++) { const e = this.ears[i], s = i ? 1 : -1; e.rotation.x = damp(e.rotation.x, this.state === 'hop' ? 0.55 : sit ? -0.45 : -0.2 + Math.sin(this.t * 2 + i) * 0.06, 12, dt); e.rotation.z = s * (0.28 + (Math.sin(this.t * 7.3 + i * 3) > 0.97 ? 0.3 : 0)); }
  }
  startHop(a, dist) {
    const C = this.C, p = this.pos, x = p.x + Math.sin(a) * dist, z = p.z + Math.cos(a) * dist;
    if (C.app.era.waterAt(x, z) > C.ground(x, z) - 0.1 || Math.abs(C.ground(x, z) - p.y) > 1.2) { this.yaw = a + Math.PI * 0.7; this.state = 'idle'; this.stT = 0.4; return; }
    this.state = 'hop'; this.hopT = 0; this.hopDur = 0.28 + dist * 0.08; this.hopH = 0.25 + dist * 0.12; this.from.copy(p); this.to.set(x, C.ground(x, z), z); this.yaw = a;
  }
  remove() { this.root.removeFromParent(); }
}

class Flutterwing {
  constructor(C, x, z, rise) {
    this.C = C; this.pos = new V3(x, C.ground(x, z) + (rise ? 0.2 : 0.8 + Math.random() * 1.4), z); this.vel = new V3(); this.t = Math.random() * 10;
    this.home = new V3(x, 0, z); this.target = new V3(); this.retarget = 0; this.alt = 0.8 + Math.random() * 1.6;
    this.night = C.app.sky.night > 0.5;
    const col = WING_COLS[Math.floor(Math.random() * WING_COLS.length)], G = C.geo;
    const wm = this.night ? glowMat(Math.random() < 0.5 ? '#9dffcf' : '#9fe0ff', { k: 1.6, double: true, vc: true }) : worldMat({ color: col, vc: true, double: true, wrap: 0.8, rim: 0.6 });
    this.mat = wm;
    const root = this.root = new THREE.Group();
    root.add(new THREE.Mesh(G.fbody, C.dark));
    this.wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.add(new THREE.Mesh(G.wingF, wm), new THREE.Mesh(G.wingB, wm)); w.scale.set(s, 1, 1); root.add(w); this.wings.push(w);
    }
    root.scale.setScalar(this.night ? 1.4 : 1.15 + Math.random() * 0.4);
    C.scene.add(root);
  }
  update(dt, hero) {
    this.t += dt; const C = this.C, p = this.pos;
    const dh = Math.hypot(hero.x - p.x, hero.z - p.z);
    this.retarget -= dt;
    if (this.retarget <= 0) { const a = Math.random() * TAU, r = 2 + Math.random() * 7; this.target.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r); this.retarget = 1.5 + Math.random() * 2.5; this.alt = 0.7 + Math.random() * 1.8; }
    const gy = C.ground(p.x, p.z), want = new V3(this.target.x - p.x, 0, this.target.z - p.z);
    if (dh < 3.5) { want.set(p.x - hero.x, 0, p.z - hero.z).setLength(4); this.alt = 3.5; }
    const sp = want.length() > 0.01 ? Math.min(2.2, want.length()) : 0; if (sp) want.setLength(sp);
    want.y = (gy + this.alt + Math.sin(this.t * 2.3) * 0.35 - p.y) * 1.5 + Math.sin(this.t * 9) * 0.6;
    this.vel.lerp(want, 1 - Math.exp(-2.5 * dt)); p.addScaledVector(this.vel, dt);
    this.root.position.copy(p); this.root.rotation.y = dampAngle(this.root.rotation.y, Math.atan2(this.vel.x, this.vel.z), 5, dt);
    const flap = Math.sin(this.t * 17) * 0.95 + 0.35;
    this.wings[0].rotation.z = flap; this.wings[1].rotation.z = -flap;
  }
  remove() { this.root.removeFromParent(); this.mat.dispose(); }
}

export class Critters {
  constructor(app) {
    this.app = app; this.scene = app.scene; this.hops = []; this.flies = []; this.t = 0;
    const k = app.cfg.fx || 1; this.maxHop = Math.round(9 * Math.min(1.3, k)); this.maxFly = Math.round(12 * Math.min(1.3, k));
    this.geo = { body: sph(0.3, 16, 12), belly: sph(0.17, 12, 9), ear: sph(0.18, 10, 8), eye: sph(0.035, 8, 6), nose: sph(0.03, 8, 6), tail: sph(0.08, 8, 6), foot: sph(0.07, 8, 6),
      fbody: (() => { const g = new THREE.CapsuleGeometry(0.018, 0.09, 3, 6); g.rotateX(Math.PI / 2); return g; })(), wingF: wingGeo(true), wingB: wingGeo(false) };
    this.dark = worldMat({ color: '#2a2230', wrap: 0.3 });
    this.matCache = {};
  }
  mats(c1, c2) {
    const k = c1 + c2; if (this.matCache[k]) return this.matCache[k];
    return this.matCache[k] = { fur: worldMat({ color: c1, wrap: 0.75, rim: 1.1 }), belly: worldMat({ color: '#fffaf0', wrap: 0.8, rim: 0.9 }), inner: worldMat({ color: c2, wrap: 0.8 }) };
  }
  ground(x, z) { return this.app.era.groundAt(x, z); }
  // is this a good place for little animals? (healthy land, dry, not too steep)
  ok(x, z, anyGloom) {
    const E = this.app.era, g = E.groundAt(x, z);
    if ((!anyGloom && E.corrAt(x, z) > 0.1) || E.waterAt(x, z) > g - 0.1) return false;
    const dx = E.groundAt(x + 1.5, z) - g, dz = E.groundAt(x, z + 1.5) - g; if (dx * dx + dz * dz > 0.8) return false;
    return true;
  }
  // a shrine has just been woken: animals come back to the place at once
  welcome(id, x, z) {
    const n = 6, list = [];
    // (the land there is still healing as they come, so don't ask about the Gloom)
    for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * 0.5, r = 7.5 + Math.random() * 7, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (this.ok(px, pz, true)) list.push([px, pz]); }
    // make room: the ones furthest from Sprig go
    const extra = this.hops.length + list.length - this.maxHop; if (extra > 0) { const hero = this.app.player.pos; this.hops.sort((a, b) => Math.hypot(b.pos.x - hero.x, b.pos.z - hero.z) - Math.hypot(a.pos.x - hero.x, a.pos.z - hero.z)); for (const h of this.hops.splice(0, extra)) h.remove(); }
    list.forEach(([px, pz], i) => setTimeout(() => { const h = new Puffhop(this, px, pz, true); h.home = new V3(px, 0, pz); this.hops.push(h); }, 1100 + i * 280));
    for (let i = 0; i < 8; i++) setTimeout(() => { const a = Math.random() * TAU, r = 4 + Math.random() * 8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (this.ok(px, pz, true)) this.flies.push(new Flutterwing(this, px, pz, true)); }, 800 + i * 180);
  }
  update(dt) {
    const app = this.app; if (!app.player) return;
    const hero = app.player.pos; this.t += dt;
    for (const h of this.hops) h.update(dt, hero);
    for (const f of this.flies) f.update(dt, hero);
    // keep a few around Sprig: new ones appear out of sight, far ones go
    this.spawnT = (this.spawnT || 0) - dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.4;
      const far = (o) => { const d = Math.hypot(o.pos.x - hero.x, o.pos.z - hero.z); if (d > 95) { o.remove(); return false; } return true; };
      this.hops = this.hops.filter(far); this.flies = this.flies.filter(far);
      const night = app.sky.night;
      if (this.hops.length < this.maxHop * (1 - night * 0.6)) this.trySpawn('hop');
      if (this.flies.length < this.maxFly) this.trySpawn('fly');
      // moths at night, butterflies by day: swap the odd one over when the day turns
      for (const f of this.flies) if (f.night !== night > 0.5 && Math.hypot(f.pos.x - hero.x, f.pos.z - hero.z) > 40) { f.remove(); f.dead = true; }
      this.flies = this.flies.filter(f => !f.dead);
    }
  }
  trySpawn(kind) {
    const app = this.app, hero = app.player.pos, cam = app.camera;
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * TAU, d = 28 + Math.random() * 45, x = hero.x + Math.cos(a) * d, z = hero.z + Math.sin(a) * d;
      if (!this.ok(x, z)) continue;
      // not in a village street or square (too busy) and not right in front of the camera
      const v = app.era.village; if (v && v.plan && Math.hypot(x - v.plan.CX, z - v.plan.CZ) < 60) continue;
      if (kind === 'hop') { const h = new Puffhop(this, x, z); h.home = new V3(x, 0, z); this.hops.push(h); }
      else { const R = app.era.T.regionAt(x, z); if (R.peaks > 0.5) continue; this.flies.push(new Flutterwing(this, x, z)); }
      return;
    }
  }
  clear() { for (const o of [...this.hops, ...this.flies]) o.remove(); this.hops = []; this.flies = []; }
}
