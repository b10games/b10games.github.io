// What the King's kept moments are made of (the three moments themselves are in end_scenes.js). A moment stands on its
// isle exactly as it was in the instant he stopped it: people in the middle of a step, a hat in the air, rain that has
// not landed. Let go, it plays on to its end, and then it turns to light and is gone the way moments are.
//   M.set('kept' | 'gone')   how the save has it         M.go()   let it go (M.t runs from 0 to M.T; the film follows it)
// The people are the same beanfolk as in the villages. While nothing moves they are baked into one mesh, so a street full
// of people costs next to nothing; the living ones step in when time does.
import { THREE, U, clamp, smooth, worldMat, tint, merge, TAU } from '../core/engine.js';
import { Villager } from '../actors/npc.js';
import * as T from './end_terrain.js';

const V3 = THREE.Vector3;
// a value that changes along a list of [time, value] (numbers, or lists of numbers), easing from one to the next
export function kf(t, K) {
  if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) { const a = K[i - 1], b = K[i]; if (t <= b[0]) { const k = smooth(a[0], b[0], t); return Array.isArray(a[1]) ? a[1].map((v, j) => v + (b[1][j] - v) * k) : a[1] + (b[1] - a[1]) * k; } }
  return K[K.length - 1][1];
}
export const facing = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
// some things people do with their hands
export const ACT = {
  laugh: (t, i = 0, k = 1) => { const b = Math.abs(Math.sin(t * 8.2 + i)); return { h0: [-0.2, 0.5 + b * 0.05, 0.42], h1: [0.2, 0.5 + b * 0.05, 0.42], lean: -0.2 + b * 0.24 * k, bob: b * 0.06 * k, face: 'laugh' }; },
  wave: (t, i = 0) => ({ h0: [-0.4 - Math.sin(t * 9 + i) * 0.09, 1.16, 0.12], h1: [0.42, 0.42, 0.08], bob: Math.abs(Math.sin(t * 4.5 + i)) * 0.03, lean: -0.04 }),
  cheer: () => ({ mode: 'cheer', face: 'laugh' })
};

// everything lit and still under these objects as one mesh, in the space of `space`
const _m = new THREE.Matrix4();
export function bake(roots, space) {
  const lit = [], flat = [], soft = [], out = new THREE.Group(); space.updateWorldMatrix(true, false); const inv = space.matrixWorld.clone().invert();
  for (const r of roots) {
    r.updateWorldMatrix(true, true); r.traverseVisible(o => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.noBake) return; const m = o.material; if (m.isShaderMaterial || m.blending === THREE.AdditiveBlending) return;
      const s = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, q = new THREE.BufferGeometry(), n = s.attributes.position.count, src = s.attributes.color, C = new Float32Array(n * 3), k = m.color, e = m.emissive, ei = e ? (m.emissiveIntensity ?? 1) * 0.6 : 0;
      q.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(s.attributes.position.array), 3)); if (s.attributes.normal) q.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(s.attributes.normal.array), 3)); else q.computeVertexNormals();
      q.applyMatrix4(_m.multiplyMatrices(inv, o.matrixWorld));
      for (let i = 0; i < n; i++) { C[i * 3] = (src && m.vertexColors ? src.getX(i) : 1) * k.r + (e ? e.r * ei : 0); C[i * 3 + 1] = (src && m.vertexColors ? src.getY(i) : 1) * k.g + (e ? e.g * ei : 0); C[i * 3 + 2] = (src && m.vertexColors ? src.getZ(i) : 1) * k.b + (e ? e.b * ei : 0); }
      q.setAttribute('color', new THREE.BufferAttribute(C, 3)); (m.transparent ? soft : m.isMeshBasicMaterial ? flat : lit).push(q);
    });
  }
  if (lit.length) { const b = new THREE.Mesh(merge(lit), worldMat({ vc: true, wrap: 0.55, rim: 1.1, double: true })); b.material.shadowSide = THREE.BackSide; b.castShadow = b.receiveShadow = true; out.add(b); }
  if (flat.length) out.add(new THREE.Mesh(merge(flat), new THREE.MeshBasicMaterial({ vertexColors: true })));
  if (soft.length) out.add(new THREE.Mesh(merge(soft), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })));
  return out;
}

// ---------- somebody ----------
// look: as in the villages' casts. act(t): { x, z, y (over the ground), yaw, rx, rz, mode, speed, vy, h0, h1, f0, f1, lean, twist,
// bob, snap, look: [x, y], face ('laugh' | 'shut' | 'wow'), white (0..1, covered in flour), out (0..1, turning to light) }
class Folk {
  constructor(M, look, act, o = {}) {
    const v = new Villager({ cols: { dyn: [] } }, { id: o.id || 'kept', name: '', look, day: [] }, o.seed ?? 7); this.M = M; this.act = act; this.v = v; const rig = this.rig = v.rig; this.tool = v.tool || null;
    this.root = new THREE.Group(); this.root.add(rig.root); M.live.add(this.root); M.scene.add(rig.tailMesh); rig.blinkT = 2 + Math.random() * 3; this.scarf = !rig.o.noScarf; this.faces(rig); this.gone = false;
  }
  // a happy face (two little arcs for eyes and a wide open mouth) and a round mouth
  faces(rig) {
    const dark = new THREE.MeshBasicMaterial({ color: '#2a1626' }), red = new THREE.MeshBasicMaterial({ color: '#7a1f34' }), pink = new THREE.MeshBasicMaterial({ color: '#ff8a96' }), arc = new THREE.TorusGeometry(0.07, 0.017, 6, 14, Math.PI);
    this.arcs = rig.eyes.map(e => { const m = new THREE.Mesh(arc, dark); m.position.set(0, -0.02, 0.085); m.visible = false; e.g.add(m); return m; });
    const L = this.ha = new THREE.Group(); L.position.set(0, 0.665, 0.418); L.rotation.x = -0.2; L.add(new THREE.Mesh(new THREE.CircleGeometry(0.092, 20, Math.PI, Math.PI), red)); const tg = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), pink); tg.position.set(0, -0.05, 0.004); tg.scale.y = 0.62; L.add(tg); L.visible = false; rig.face.add(L);
    const O = this.oh = new THREE.Mesh(new THREE.CircleGeometry(0.046, 16), red); O.position.set(0, 0.615, 0.422); O.rotation.x = -0.1; O.scale.y = 1.25; O.visible = false; rig.face.add(O);
    // (eyebrows that go up)
  }
  pose(t, dt) {
    const q = this.act(t), rig = this.rig, r = this.root, k = clamp(q.out || 0, 0, 1), show = k < 1; r.visible = show; rig.tailMesh.visible = show && k <= 0 && this.scarf && this.M.live.visible; if (!show) return;
    r.position.set(q.x, this.M.gy(q.x, q.z) + (q.y || 0) + k * k * 1.6, q.z); r.rotation.set(q.rx || 0, q.yaw || 0, q.rz || 0, 'YXZ'); const w = (1 - k) * (1 - k * 0.5); r.scale.set(w, 1 + k * 1.3, w); r.updateWorldMatrix(true, false);
    const L = q.look || [0, 0]; rig.look.set(L[0], L[1]); const P = q.h0 || q.h1 || q.f0 || q.f1 || q.lean || q.twist || q.bob ? { lean: q.lean || 0, twist: q.twist || 0, bob: q.bob || 0, snap: q.snap } : null;
    if (P) for (const n of ['h0', 'h1', 'f0', 'f1']) if (q[n]) P[n] = new V3(...q[n]);
    rig.update(dt, { speed: q.speed || 0, ground: q.mode !== 'air', vy: q.vy || 0, mode: q.mode || 'ground', pose: P, turn: 0 });
    const ha = q.face === 'laugh', shut = ha || q.face === 'shut', oh = q.face === 'wow'; for (const e of rig.eyes) { if (shut) e.lid.visible = true; e.line.visible = !ha; } for (const a of this.arcs) a.visible = ha; this.ha.visible = ha; if (ha) this.ha.scale.set(1, 0.8 + Math.abs(Math.sin(t * 8.2)) * 0.45, 1); this.oh.visible = oh; rig.mouth.visible = !ha && !oh && !(this.v.def.look.beard);
    if (oh) for (const e of rig.eyes) e.g.scale.setScalar(1.14); else for (const e of rig.eyes) e.g.scale.setScalar(1);
    const w1 = q.white || 0; if (w1 !== this.wh) { this.wh = w1; if (!this.mats) { this.mats = new Set(); rig.root.traverse(o => { if (o.isMesh && o.material.emissive && o.material !== rig.bodyMat) this.mats.add(o.material); }); } for (const m of this.mats) m.emissive.setRGB(0.42 * w1, 0.39 * w1, 0.34 * w1); } if (w1) rig.bodyMat.emissive.setRGB(0.5 * w1, 0.47 * w1, 0.42 * w1);
  }
  remove() { this.rig.tailMesh.visible = false; }
}

// ---------- little things hanging in the air, that fly on when time does ----------
// list: { p: [x, y, z] (y over the isle), v: [x, y, z], g (gravity), d (drag), r (size), s: [sx, sy, sz], a (turn), w (spin), life, grow, floor }
export class Bits {
  constructor(M, geo, mat, list, o = {}) { const m = this.m = new THREE.InstancedMesh(geo, mat, list.length); this.list = list; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.x = new THREE.Matrix4(); m.castShadow = !!o.cast; m.receiveShadow = !!o.cast; m.frustumCulled = false; this.y0 = M.I.y; if (list[0] && list[0].c) list.forEach((q, i) => m.setColorAt(i, new THREE.Color(q.c))); (o.to || M.both).add(m); this.at(0); }
  at(t) {
    const p = new V3(), s = new V3(); this.list.forEach((q, i) => {
      const d = q.d ?? 1.2, g = q.g ?? 9, e = 1 - Math.exp(-d * t), v = q.v || [0, 0, 0]; p.set(q.p[0] + v[0] * e / d, q.p[1] + (v[1] + g / d) * e / d - g * t / d, q.p[2] + v[2] * e / d); const fl = q.floor ?? 0; let sp = q.w || 0, on = 1; if (p.y < fl) { p.y = fl; sp = 0; if (q.melt) on = 0; }
      const k = Math.max(0.0001, q.r * (1 + (q.grow || 0) * (1 - Math.exp(-2.2 * t))) * (q.life ? 1 - smooth(q.life * 0.55, q.life, t) : 1) * on), S = q.s || [1, 1, 1]; s.set(k * S[0], k * S[1], k * S[2]); const a = q.a || 0; this.e.set((q.ax || 0) + sp * t * 0.7, a + sp * t, (q.az || 0) + sp * t * 0.4); p.y += this.y0; this.m.setMatrixAt(i, this.x.compose(p, this.q.setFromEuler(this.e), s));
    }); this.m.instanceMatrix.needsUpdate = true;
  }
}

// ---------- columns of light: where somebody was ----------
export class Beams {
  constructor(parent, n = 18) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true); g.translate(0, 0.5, 0); this.k = new Float32Array(n).fill(2); g.setAttribute('aK', new THREE.InstancedBufferAttribute(this.k, 1)); this.g = g; this.i = 0; this.n = n; this.live = 0;
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: {}, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aK; varying float vY; varying float vK; varying vec3 vN; varying vec3 vV; varying float vA; void main(){ vY = position.y; vK = aK; vA = atan(position.x, position.z) + float(gl_InstanceID) * 1.7; float r = mix(1.1, 0.12, smoothstep(0., 1., aK)); vec3 p = position; p.xz *= r; p.y *= smoothstep(0., 0.35, aK); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0., position.z)); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying float vY; varying float vK; varying vec3 vN; varying vec3 vV; varying float vA; void main(){ if (vK >= 1.) discard; float e = abs(dot(normalize(vN), normalize(vec3(vV.x, 0., vV.z)))); float a = pow(1. - vY, 1.7) * smoothstep(0., 0.05, vY) * smoothstep(0., 0.6, e) * sin(3.1416 * clamp(vK * 0.86 + 0.14, 0., 1.)); a *= 0.55 + 0.45 * sin(vA * 7. + vK * 3.) * sin(vA * 3. - vK * 2.); gl_FragColor = vec4(mix(vec3(1.5, 0.92, 0.4), vec3(1.7, 1.4, 1.0), a) * a * 0.8, 1.); }' }), n);
    this.m.frustumCulled = false; this.m.visible = false; parent.add(this.m);
  }
  fire(x, y, z, r = 0.6, h = 7) { const i = this.i = (this.i + 1) % this.n; this.m.setMatrixAt(i, _m.compose(new V3(x, y, z), new THREE.Quaternion(), new V3(r, h, r))); this.m.instanceMatrix.needsUpdate = true; this.k[i] = 0; this.live = 1.4; this.m.visible = true; }
  update(dt) { if (!this.m.visible) return; this.live -= dt; for (let i = 0; i < this.n; i++) if (this.k[i] < 2) this.k[i] += dt / 1.25; this.g.attributes.aK.needsUpdate = true; if (this.live <= 0) this.m.visible = false; }
}

// ---------- a moment ----------
export class Moment {
  constructor(id, scene, cols, app) {
    const I = this.I = T.ISLE[id]; this.id = id; this.app = app; this.scene = scene; this.colliders = cols; this.x = I.x; this.z = I.z; this.y = I.y; this.yaw = Math.atan2(T.DOOR.x - I.x, T.DOOR.z - I.z); this.T = 13; this.t = 0; this.state = 'kept'; this.time = 0;
    const G = this.g = new THREE.Group(); G.position.set(I.x, 0, I.z); G.rotation.y = this.yaw; scene.add(G); G.updateMatrixWorld(true); this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw);
    for (const k of ['stay', 'both', 'live', 'after']) { this[k] = new THREE.Group(); G.add(this[k]); } this.kept = null; this.people = []; this.things = []; this.events = []; this.stills = []; this.cs = []; this.beams = new Beams(G);
  }
  toW(x, z) { return [this.x + x * this.c + z * this.s, this.z - x * this.s + z * this.c]; }
  toL(X, Z) { const dx = X - this.x, dz = Z - this.z; return [dx * this.c - dz * this.s, dx * this.s + dz * this.c]; }
  gy(x, z) { const [X, Z] = this.toW(x, z); return Math.max(0, T.height(X, Z)); }
  // a point of the scene in the world; y is over the isle
  w(x, y, z) { const [X, Z] = this.toW(x, z); return new V3(X, this.y + y, Z); }
  dir(x, y, z) { return new V3(x * this.c + z * this.s, y, -x * this.s + z * this.c); }
  // what Sprig bumps into while the moment is kept (stay: always)
  bump(x, z, r, h, o = {}, stay = false) { const [X, Z] = this.toW(x, z), y = this.gy(x, z), c = this.colliders.cyl(X, Z, r, y - 1, y + h, o); if (!stay) this.cs.push(c); return c; }
  wall(x, z, hw, hd, rot, h, o = {}, stay = false) { const [X, Z] = this.toW(x, z), y = this.gy(x, z), c = this.colliders.box(X, Z, hw, hd, -(this.yaw + rot), y - 1, y + h, o); if (!stay) this.cs.push(c); return c; }
  folk(look, act, o = {}) { const f = new Folk(this, look, act, o); this.people.push(f); const q = act(0); if (!q.y && !o.free) this.bump(q.x, q.z, 0.4, 1.2, { noCam: true, noStand: true }); return f; }
  // a thing that moves (baked like the people while it doesn't): at(t, dt, object)
  thing(obj, at) { this.live.add(obj); if (at) { this.things.push((t, dt) => at(t, dt, obj)); at(0, 0, obj); } return obj; }
  // a thing that stands still, and turns to light at the end: out = when
  still(obj, x, z, ry, out, r = 1.5, h = 6) { const g = new THREE.Group(); g.position.set(x, this.gy(x, z), z); g.rotation.y = ry; g.add(obj); this.both.add(g); this.stills.push({ g, x, z, out, r, h, y: g.position.y, done: false }); return g; }
  on(at, fn) { this.events.push({ at, fn, done: false }); }
  // ready: everybody takes up their place, and holds it
  finish() {
    this.g.updateMatrixWorld(true); this.live.visible = true; for (let i = 0; i < 50; i++) for (const f of this.people) { f.rig.blinkT = 9; f.rig.blink = 0; f.rig.t = f.v.i * 0.7; f.pose(0, 1 / 50); }
    const roots = [this.live, ...this.people.map(f => f.rig.tailMesh)]; for (const f of this.people) f.rig.tailMesh.visible = f.scarf; this.kept = bake(roots, this.g); this.g.add(this.kept); this.set('kept'); return this;
  }
  set(s) {
    this.state = s; this.t = s === 'gone' ? this.T : 0; this.live.visible = s === 'playing'; this.kept.visible = s === 'kept'; this.both.visible = s !== 'gone'; this.after.visible = s === 'gone'; for (const c of this.cs) c.off = s !== 'kept';
    if (s !== 'playing') for (const f of this.people) f.remove(); if (s === 'kept') { for (const e of this.events) e.done = false; for (const q of this.stills) { q.done = false; q.g.scale.setScalar(1); q.g.visible = true; q.g.position.y = q.y; } for (const f of this.things) f(0, 0); for (const f of this.people) f.gone = false; }
    if (this.desk) this.desk.empty(s !== 'kept'); if (this.reset) this.reset(s);
  }
  go() { if (this.state !== 'kept') return; const P = this.app.player; if (P) { const q = this.toL(P.pos.x, P.pos.z); if (Math.hypot(...q) < 60) this.guest = q; } this.set('playing'); for (const f of this.people) f.pose(0, 1 / 60); this.app.bus && this.app.bus.emit('momentGo', this); }
  // somebody (or something) becomes light, at a place on the isle
  light(x, z, r, h) {
    const y = this.gy(x, z), p = this.w(x, 0, z), fx = this.app.fx; this.beams.fire(x, y, z, r, h); if (fx) for (let i = 0; i < 10 + r * 8; i++) { const a = Math.random() * TAU, q = Math.random() * r * 1.2; fx.one('gold', p.x + Math.cos(a) * q, y + Math.random() * h * 0.3, p.z + Math.sin(a) * q, (Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 2.4, (Math.random() - 0.5) * 0.6, { life: 1.6 + Math.random() * 1.4, up: 0.3, range: 300 }); }
    this.app.bus && this.app.bus.emit('toLight', { x: p.x, y, z: p.z, big: r > 1 });
  }
  update(dt, camera) {
    this.time += dt; this.beams.update(dt); if (this.tick) this.tick(dt, this.state === 'playing' ? this.t : 0, camera); if (this.state !== 'playing') return;
    const t = this.t += dt; for (const e of this.events) if (!e.done && t >= e.at) { e.done = true; e.fn(); }
    for (const f of this.people) { f.pose(t, dt); if (!f.gone) { const q = f.act(t); if (q.out > 0) { f.gone = true; this.light(q.x, q.z, 0.55, 6); } } } for (const f of this.things) f(t, dt);
    for (const q of this.stills) { if (t < q.out) continue; if (!q.done) { q.done = true; this.light(q.x, q.z, q.r, q.h); } const k = clamp((t - q.out) / 1.1, 0, 1), w = (1 - k) * (1 - k * 0.4); q.g.visible = k < 1; q.g.scale.set(w, 1 + k * 0.5, w); }
    if (t >= this.T) { this.set('gone'); this.app.bus && this.app.bus.emit('momentGone', this); }
  }
}
// a picture laid on the ground of the isle (cobbles, asphalt): R = half its width
export function decal(M, R, tex, o = {}) {
  const AN = 72, RN = 18, P = [0, M.gy(0, 0) + 0.035, 0], V = [0.5, 0.5], Q = []; for (let j = 1; j <= RN; j++) for (let i = 0; i < AN; i++) { const d = R * j / RN, a = i / AN * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; P.push(x, M.gy(x, z) + 0.035, z); V.push(0.5 + x / R / 2, 0.5 - z / R / 2); }
  for (let i = 0; i < AN; i++) Q.push(0, 1 + (i + 1) % AN, 1 + i); for (let j = 0; j < RN - 1; j++) for (let i = 0; i < AN; i++) { const a = 1 + j * AN + i, b = 1 + j * AN + (i + 1) % AN; Q.push(a, b, a + AN, b, b + AN, a + AN); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(Q); g.computeVertexNormals();
  const mt = worldMat({ map: tex, transparent: true, wrap: 0.55, depthWrite: false, bounce: 0.25, ...o }); if (o.cut) { mt.transparent = false; mt.depthWrite = true; mt.alphaTest = 0.5; } mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -2; const m = new THREE.Mesh(g, mt); m.receiveShadow = true; m.renderOrder = -1; M.stay.add(m); return m;
}
export function canvasTex(S, draw) { const cv = document.createElement('canvas'); cv.width = cv.height = S; draw(cv.getContext('2d'), S); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export { V3 as Vec };
