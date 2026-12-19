// The stage: scene, camera, lights, effects and the zombie horde for one view (the dungeon, or the small
// arena used by the shop's live ability preview). The camera is the Bean Farm one: high third person,
// looking down at the bean from the south, following smoothly, with screen shake and cinematic overrides.
import { THREE, GFX, Post, clamp, damp, lerp, rand, TAU, vnoise } from './engine.js';
import { FX } from './fx.js';
import { Horde, ZSKIN, SKIN_OF } from './zombies.js';
import { buildMapScene } from './maps.js';

export const CAM = { fov: 30, dist: 21, min: 16, max: 32, pitch: 0.84 };
// films are framed for a wide screen: on a narrow one (a phone held upright) the view opens up so more of the shot fits
const cineFov = (f, asp) => asp >= 1 ? f : 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.pow(asp, -0.6)) * 180 / Math.PI;

export class Stage {
  // o: { main (full screen view), lights (max point lights) }
  constructor(renderer, quality, o = {}) {
    this.r = renderer; this.main = o.main !== false;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(CAM.fov, innerWidth / innerHeight, 1, 150);
    this.post = new Post(renderer, quality, this.main);
    this.fx = new FX(this.scene, this.cam, quality);
    this.horde = new Horde(this.scene);
    this.hemi = new THREE.HemisphereLight('#8088ff', '#2a1838', 1.0); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#c4ccff', 1.25); this.scene.add(this.sun, this.sun.target);
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.lights = []; this.time = 0;
    // a soft light that follows the action so the fight is always readable in the dark cave
    this.keyLight = new THREE.PointLight('#d8d0ff', 0, 16, 1.6); this.scene.add(this.keyLight);
    this.focus = new THREE.Vector3(); this.camT = new THREE.Vector3(); this.camP = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.dist = CAM.dist; this.pitch = CAM.pitch; this.shakeK = 0; this.kx = 0; this.kz = 0; this.fovK = 0; this.cineCam = null; this.anchors = []; this.anchorT = 0; this.near = [];
    this.moteT = 0; this.rainT = 0; this.boltT = 3; this.boltK = 0; this.emT = 0; this.mapView = null; this.th = null;
    this.setQuality(quality);
  }
  setQuality(q) {
    this.q = q; this.cfg = GFX[q]; this.post.setQuality(q); this.fx.setQuality(q);
    const S = this.sun.shadow, sz = this.cfg.shadowSize;
    this.sun.castShadow = this.cfg.shadows;
    if (S.mapSize.x !== sz) { S.mapSize.set(sz, sz); if (S.map) { S.map.dispose(); S.map = null; } }
    const e = this.cfg.shadowExt || 17; Object.assign(S.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 60 }); S.camera.updateProjectionMatrix();   // (Ultra High: a bigger, sharper map)
    this.r.shadowMap.enabled = this.cfg.shadows; this.r.shadowMap.type = this.cfg.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    // a fixed number of point lights per mode (changing the count would recompile every shader)
    const want = this.cfg.lights;
    while (this.lights.length > want) this.lights.pop().removeFromParent();
    while (this.lights.length < want) { const l = new THREE.PointLight('#ffffff', 0, 9, 2); this.scene.add(l); this.lights.push(l); }
    this.scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) m.needsUpdate = true; } });
  }
  setMap(map) {
    if (this.mapView) this.mapView.dispose();
    this.map = map; this.th = map.th;
    this.mapView = buildMapScene(map, this.scene, this.cfg);
    this.anchors = this.mapView.anchors;
    this.hemi.color.set(map.th.hemi[0]); this.hemi.groundColor.set(map.th.hemi[1]); this.hemi.intensity = map.th.hemi[2];
    this.sun.color.set(map.th.sun[0]); this.sun.intensity = map.th.sun[1];
  }
  clearMap() { if (this.mapView) { this.mapView.dispose(); this.mapView = null; } this.map = null; this.anchors = []; }
  shake(k) { if (this.shakeOff) return; this.shakeK = Math.min(1.4, Math.max(this.shakeK, k)); }
  // a hit nudges the camera towards it for a moment; big moments zoom in a touch (k = degrees)
  kick(dx, dz, k) { if (this.shakeOff) return; const L = Math.hypot(dx, dz) || 1; this.kx += dx / L * k; this.kz += dz / L * k; const m = Math.hypot(this.kx, this.kz); if (m > 0.45) { this.kx *= 0.45 / m; this.kz *= 0.45 / m; } }
  punch(k) { if (this.shakeOff) return; this.fovK = Math.min(6, Math.max(this.fovK, k)); }
  snapCamera(x, z) { this.camT.set(x, 0, z); this.focus.set(x, 0, z); this.placeCam(0, true); }
  // dt: real seconds (camera keeps moving smoothly in slow motion)
  update(dt, gdt, fx, fz, ax = 0, az = 0) {
    this.time += dt;
    this.focus.set(fx, 0, fz);
    this.camT.x = damp(this.camT.x, fx + ax, 6, dt); this.camT.z = damp(this.camT.z, fz + az, 6, dt);
    this.placeCam(dt);
    if (this.mapView) this.mapView.update(gdt);
    this.keyLight.position.set(fx, 5.5, fz + 1.5); this.keyLight.intensity = this.th ? (this.th.snow ? 15 : 26) : 0;
    this.updateLights(dt, gdt);
    this.ambient(gdt);
    this.fx.update(gdt);
  }
  placeCam(dt, snap) {
    const c = this.cam;
    if (this.cineCam) {
      const C = this.cineCam, nr = C.near || 1, fv = cineFov(C.fov, c.aspect); c.position.copy(C.pos); c.lookAt(C.look); if (c.fov !== fv || c.near !== nr) { c.fov = fv; c.near = nr; c.updateProjectionMatrix(); }
    } else {
      this.baseCam(c.position, this.look);
      c.lookAt(this.look);
      if (c.fov !== CAM.fov || c.near !== 1) { c.fov = CAM.fov; c.near = 1; c.updateProjectionMatrix(); }
    }
    // trauma shake: strong hits kick the camera, then it settles
    if (this.shakeK > 0.001) {
      const k = this.shakeK * this.shakeK, t = this.time * 38;
      c.position.x += (vnoise(t, 1.3) - 0.5) * 1.1 * k; c.position.y += (vnoise(4.1, t) - 0.5) * 0.9 * k; c.position.z += (vnoise(t, 7.7) - 0.5) * 0.6 * k;
      c.rotation.z += (vnoise(t * 0.7, 3.3) - 0.5) * 0.05 * k;
      this.shakeK = Math.max(0, this.shakeK - (dt || 0.016) * 1.9);
    }
    if (this.kx || this.kz) { c.position.x += this.kx; c.position.z += this.kz; const d = Math.exp(-(dt || 0.016) * 16); this.kx *= d; this.kz *= d; if (Math.abs(this.kx) + Math.abs(this.kz) < 0.002) this.kx = this.kz = 0; }
    if (this.fovK > 0.02 && !this.cineCam) { c.fov = CAM.fov - this.fovK; c.updateProjectionMatrix(); this.fovK *= Math.exp(-(dt || 0.016) * 8); } else if (this.fovK) { this.fovK = 0; if (!this.cineCam) { c.fov = CAM.fov; c.updateProjectionMatrix(); } }
    // the shadow box follows what you look at
    const f = this.cineCam ? this.cineCam.look : this.focus;
    this.sun.position.set(f.x - 9, 22, f.z + 11); this.sun.target.position.set(f.x, 0, f.z); this.sun.target.updateMatrixWorld();
  }
  // where the normal follow camera is (cinematics blend from and back to it)
  baseCam(pos, look) { const D = this.dist + (this.extraDist || 0), p = this.pitch; pos.set(this.camT.x, D * Math.sin(p), this.camT.z + D * Math.cos(p)); look.set(this.camT.x, 0.7, this.camT.z); return { pos, look }; }
  // a small pool of point lights: effect flashes first, then the glowing crystals/pools nearest the action
  updateLights(dt, gdt) {
    const L = this.lights, N = L.length; if (!N) return;
    const f = this.cineCam ? this.cineCam.look : this.focus;
    this.anchorT -= dt;
    if (this.anchorT <= 0) { this.anchorT = 0.25; this.near = this.anchors.map(a => ({ a, d: a.pri ? -1 : Math.hypot(a.x - f.x, a.z - (f.z - 2)) })).filter(o => o.d < 26).sort((p, q) => p.d - q.d).map(o => o.a); }
    const dyn = this.fx.lightReq.slice().sort((a, b) => b.i * (1 - b.t / b.dur) - a.i * (1 - a.t / a.dur));
    const nd = Math.min(dyn.length, Math.max(1, Math.ceil(N / 2)));
    let k = 0;
    for (let i = 0; i < N - nd && k < N; i++, k++) {
      const a = this.near[i], l = L[k];
      if (!a) { l.intensity = 0; continue; }
      const d = Math.hypot(a.x - f.x, a.z - f.z), fade = clamp((26 - d) / 8, 0, 1), flick = a.pool && this.th && this.th.lava ? 0.85 + 0.15 * Math.sin(this.time * 7 + a.x) : 1;
      l.position.set(a.x, a.y, a.z); l.color.copy(a.col); l.distance = a.d; l.intensity = a.i * 4.2 * fade * flick;
    }
    for (let i = 0; i < nd; i++, k++) { const q = dyn[i], l = L[k], e = 1 - q.t / q.dur; l.position.set(q.x, q.y, q.z); l.color.copy(q.col); l.distance = q.d; l.intensity = q.i * 5 * e * e; }
    for (; k < N; k++) L[k].intensity = 0;
  }
  // floating motes, fireflies and lava embers around the action; snowfall on the mountain, mist and ghosts in the graveyard
  ambient(dt) {
    if (!this.th) return;
    const fx = this.fx, f = this.focus, th = this.th;
    this.moteT -= dt * fx.q;
    while (this.moteT < 0) {
      this.moteT += th.snow ? 0.024 : 0.07;
      const x = f.x + rand(-15, 15), z = f.z + rand(-13, 9);
      if (th.snow) {
        const y = rand(1.5, 10), vy = -rand(1.1, 1.8), big = Math.random() < 0.14;
        fx.spawn({ x: x - 2.5, y, z, vx: rand(0.7, 1.3), vy, vz: rand(-0.2, 0.2), life: y / -vy + 0.2, s0: big ? rand(0.18, 0.26) : rand(0.09, 0.16), col: '#f4f9ff', a: 0.92, f: big ? 11 : 0, vr: rand(-2.5, 2.5), fin: 0.08, fpow: 6, add: false });
        if (Math.random() < 0.07 && this.map && this.map.sample(x, z) > 0) fx.spawn({ x: x - 3, y: rand(0.1, 0.5), z, vx: rand(2, 3.2), vy: rand(0, 0.2), vz: rand(-0.3, 0.3), life: rand(1.6, 2.4), s0: rand(0.9, 1.4), s1: rand(2, 2.8), col: '#e8f2ff', a: 0.16, f: 3, fin: 0.25, fpow: 1.2, add: false, vr: rand(-0.4, 0.4) });   // spindrift along the floor
        continue;
      }
      if (this.map && this.map.sample(x, z) < -3) continue;
      fx.spawn({ x, y: rand(0.3, 3), z, vx: rand(-0.3, 0.3), vy: rand(0.1, 0.5), vz: rand(-0.3, 0.3), life: rand(2.5, 4.5), s0: rand(0.05, 0.12), s1: 0.02, col: th.mote, a: 0.85, f: 0, fin: 0.3, fpow: 1, drag: 0.2 });
      if (th.wisps) {
        if (Math.random() < 0.55) fx.spawn({ x: x - 1.5, y: rand(0.05, 0.35), z, vx: rand(0.15, 0.45), vy: rand(0, 0.04), vz: rand(-0.12, 0.12), life: rand(5, 8), s0: rand(2.6, 3.8), s1: rand(4, 5.5), col: '#8890a2', a: 0.15, f: 3, fin: 0.35, fpow: 1.5, add: false, vr: rand(-0.15, 0.15) });   // low ground mist
        if (Math.random() < 0.035 && this.map.sample(x, z) > 0.5) fx.spawn({ x, y: rand(0.4, 1.2), z, vx: rand(-0.25, 0.25), vy: rand(0.25, 0.5), vz: rand(-0.1, 0.1), life: rand(3, 4.5), s0: 0.45, s1: 0.8, col: '#9dffc8', a: 0.32, f: 10, fin: 0.25, fpow: 1.3, rot: 0 });   // a little ghost drifting up
      }
      if (th.lava && Math.random() < 0.5) for (const o of this.map.obst) if (o.kind === 'pool' && Math.hypot(o.x - f.x, o.z - f.z) < 22) { const a = rand(0, TAU), r = rand(0, o.r); fx.burst('embers', o.x + Math.cos(a) * r, 0.1, o.z + Math.sin(a) * r, { n: 2 }); }
      // bubbles rising through the drowned temple
      if (th.bubbles && Math.random() < 0.6) fx.spawn({ x: x + rand(-1, 1), y: rand(0, 0.6), z, vx: rand(-0.12, 0.12), vy: rand(0.7, 1.5), vz: rand(-0.12, 0.12), life: rand(2.2, 3.6), s0: rand(0.05, 0.15), s1: 0.12, col: '#d8fff8', a: 0.75, f: 8, drag: 0.2, fin: 0.25, fpow: 1, vr: rand(-1, 1) });
      // sand blowing across the tomb floor
      if (th.sand) {
        if (Math.random() < 0.5) fx.spawn({ x: x - 3, y: rand(0.08, 0.5), z, vx: rand(2.2, 3.6), vy: rand(0, 0.15), vz: rand(-0.3, 0.3), life: rand(1.6, 2.6), s0: rand(0.9, 1.5), s1: rand(2, 3), col: '#e0c08a', a: 0.14, f: 3, fin: 0.25, fpow: 1.2, add: false, vr: rand(-0.4, 0.4) });
        for (let k = 0; k < 2; k++) fx.spawn({ x: x - 2 + rand(-1, 1), y: rand(0.1, 1.6), z: z + rand(-1, 1), vx: rand(3, 5), vy: rand(-0.2, 0.3), vz: rand(-0.4, 0.4), life: rand(1, 1.8), s0: rand(0.03, 0.06), s1: 0.02, col: '#f0d8a0', a: 0.8, f: 0, add: false, fin: 0.2 });
      }
      // a low haze of steam in the foundry
      if (th.steam && Math.random() < 0.25) fx.spawn({ x, y: rand(0.05, 0.3), z, vx: rand(0.1, 0.3), vy: rand(0, 0.05), vz: rand(-0.1, 0.1), life: rand(4, 6), s0: rand(2, 3), s1: rand(3.5, 4.5), col: '#8a7e74', a: 0.12, f: 3, fin: 0.35, fpow: 1.5, add: false, vr: rand(-0.15, 0.15) });
      // little sparkles drifting up out of the void
      if (th.stars && Math.random() < 0.4) fx.spawn({ x, y: rand(-1, 2), z, vx: rand(-0.2, 0.2), vy: rand(0.2, 0.6), vz: rand(-0.2, 0.2), life: rand(2, 3.5), s0: rand(0.08, 0.16), s1: 0.02, col: Math.random() < 0.5 ? '#ff9ae8' : '#9ae8ff', a: 0.9, f: 2, fin: 0.3, fpow: 1, vr: rand(-1, 1) });
    }
    // the storm tower: rain and lightning in the distance that lights everything up for a moment
    if (th.rain) {
      this.rainT -= dt * fx.q;
      while (this.rainT < 0) { this.rainT += 0.007; const y = rand(6, 11); fx.spawn({ x: f.x + rand(-16, 14), y, z: f.z + rand(-14, 10), vx: 2.2, vy: -16, vz: 0.4, life: y / 16, s0: 0.07, s1: 0.07, col: '#b4c8ff', a: 0.6, f: 1, st: 0.035, fin: 0.05, add: false }); }
      this.boltT -= dt;
      if (this.boltT < 0) {
        this.boltT = rand(3.5, 9); this.boltK = 1;
        const a = rand(0, Math.PI), x = f.x + Math.cos(a) * rand(14, 22), z = f.z - Math.sin(a) * rand(12, 20);
        fx.bolt({ x, y: 24, z }, { x: x + rand(-3, 3), y: -5, z: z + rand(-3, 3) }, { w: 0.9, dur: 0.35, cols: ['#ffffff', '#cfe8ff', '#5ae8ff'] });
        if (this.onThunder) this.onThunder(x, z);
      }
    }
    if (this.boltK > 0) { this.boltK = Math.max(0, this.boltK - dt * 2.6); this.hemi.intensity = th.hemi[2] * (1 + this.boltK * this.boltK * 1.8); }
    // chimney smoke, brazier flames and hissing steam vents near the action
    const E = this.mapView && this.mapView.emitters;
    if (E && E.length && (this.emT -= dt) < 0) {
      this.emT = 0.1;
      for (const e of E) {
        if (Math.abs(e.x - f.x) > 24 || e.z - f.z > 14 || f.z - e.z > 26) continue;
        if (e.kind === 'smoke') { if (Math.random() < 0.6) fx.spawn({ x: e.x + rand(-0.2, 0.2), y: e.y, z: e.z + rand(-0.2, 0.2), vx: rand(0.2, 0.6), vy: rand(1.2, 2), vz: rand(-0.2, 0.2), life: rand(2.5, 3.5), s0: 0.6 * e.s, s1: 2.2 * e.s, col: '#4a423c', a: 0.4, f: 3, add: false, drag: 0.3, vr: rand(-0.5, 0.5), fin: 0.2 }); }
        else if (e.kind === 'fire') { for (let k = 0; k < 2; k++) fx.spawn({ x: e.x + rand(-0.12, 0.12) * e.s, y: e.y, z: e.z + rand(-0.12, 0.12) * e.s, vx: rand(-0.2, 0.2), vy: rand(0.8, 1.6), vz: rand(-0.2, 0.2), life: rand(0.35, 0.6), s0: 0.45 * e.s, s1: 0.08, col: Math.random() < 0.5 ? '#ffb43a' : '#ff6a1a', f: 7, fin: 0.1 }); if (Math.random() < 0.3) fx.burst('embers', e.x, e.y, e.z, { n: 1 }); }
        else if (e.kind === 'steam' && Math.random() < 0.35) fx.spawn({ x: e.x + rand(-0.4, 0.4), y: e.y, z: e.z + rand(-0.4, 0.4), vx: rand(-0.1, 0.1), vy: rand(0.6, 1.1), vz: rand(-0.1, 0.1), life: rand(1.2, 1.8), s0: 0.3, s1: 1.1, col: '#e8e4dc', a: 0.22, f: 3, add: false, drag: 0.4, vr: rand(-0.6, 0.6), fin: 0.2 });
      }
    }
  }
  drawEnemies(list, cut, film) { this.horde.draw(list, this.cam, cut, film); }
  render(rect) { ZSKIN.value = this.map ? SKIN_OF[this.map.id] || 0 : 0; this.post.render(this.scene, this.cam, rect); }
  // world position -> screen pixels
  toScreen(x, y, z, out = { x: 0, y: 0, vis: true }) {
    const v = _v.set(x, y, z).project(this.cam);
    out.x = (v.x * 0.5 + 0.5) * innerWidth; out.y = (-v.y * 0.5 + 0.5) * innerHeight; out.vis = v.z < 1;
    return out;
  }
  // mouse pixels -> point on the floor (y = 0)
  groundAt(px, py, out = { x: 0, z: 0 }) {
    _v.set((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1, 0.5).unproject(this.cam).sub(this.cam.position).normalize();
    const t = -this.cam.position.y / (_v.y || -1e-4);
    out.x = this.cam.position.x + _v.x * t; out.z = this.cam.position.z + _v.z * t;
    return out;
  }
}
const _v = new THREE.Vector3();
