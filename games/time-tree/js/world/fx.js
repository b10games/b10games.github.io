// Particles: the little things that make the world feel alive (pollen drifting in sunbeams, fireflies at
// dusk, leaves spinning down in the forest, spray at the foot of a waterfall, violet smoke rising from the
// Gloom) and the bursts that make magic and fighting feel strong (sparks, petals, dust, the green-gold light
// of a healing wave). Every particle is a small camera-facing card; glowing ones add light (and bloom),
// the others are soft see-through puffs and leaves.
import { THREE, U, GLSL_COMMON, TAU, clamp } from '../core/engine.js';

const VS = `
attribute vec3 iPos; attribute vec4 iCol; attribute vec3 iMisc;   // size, turn, shape
varying vec2 vUv; varying vec4 vCol; varying float vShape; varying vec3 vWP;
void main(){
  vUv = uv; vCol = iCol; vShape = iMisc.z; vWP = iPos;
  vec4 mv = viewMatrix * vec4(iPos, 1.);
  float c = cos(iMisc.y), s = sin(iMisc.y);
  vec2 q = position.xy;
  if (iMisc.z > 1.5 && iMisc.z < 2.5) q.y *= 0.5;             // leaves and petals are ovals
  if (iMisc.z > 2.5 && iMisc.z < 3.5) q.y *= 0.28;            // streaks
  q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  mv.xy += q * iMisc.x;
  gl_Position = projectionMatrix * mv;
}`;
const FS = (add) => `
varying vec2 vUv; varying vec4 vCol; varying float vShape; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  vec2 d = vUv - 0.5; float r = length(d) * 2.;
  float a;
  if (vShape < 0.5) a = pow(max(1. - r, 0.), 1.7);                                                    // a soft glow
  else if (vShape < 1.5) a = smoothstep(1., 0.15, r) * (0.55 + 0.45 * tt_noise(vUv * 4. + vWP.xz * 0.3 + vCol.a * 3.));   // a puff
  else if (vShape < 2.5) a = smoothstep(1., 0.8, r);                                                  // a leaf
  else if (vShape < 3.5) a = pow(max(1. - r, 0.), 2.);                                                // a streak
  else a = smoothstep(1., 0.9, r) * (0.16 + 0.84 * smoothstep(0.5, 0.92, r)) + smoothstep(0.17, 0.05, length(d - vec2(-0.17, 0.19))) * 0.9;   // a bubble: its rim, and a window of light in it
  vec3 c = vCol.rgb;
  ${add ? 'c = tt_fog(c, vWP) - tt_fog(vec3(0.), vWP);'
        : 'float lit = 0.3 + 0.7 * clamp(dot(uSunCol, vec3(0.3, 0.5, 0.2)) / 2.4, 0., 1.); if (vShape > 1.5 && vShape < 2.5) c *= lit; else c *= mix(1., lit, 0.6); c = tt_fog(c, vWP);'}
  gl_FragColor = vec4(c, a * clamp(vCol.a, 0., 1.));
  if (gl_FragColor.a < 0.004) discard;
}`;

// what each kind of particle does. life [min, max] s, size [start, end] m, col: [r, g, b] (above 1 glows),
// a: opacity, grav: m/s² down, drag, shape: 0 glow, 1 puff, 2 leaf, 3 streak, add: adds light,
// sway: drifting side to side, blink: fireflies, spin: turning speed, fadeIn: s
const KIND = {
  mote:    { add: 1, life: [4, 8], size: [0.07, 0.07], col: [2.2, 2.0, 1.4], a: 0.9, grav: -0.02, drag: 0.4, shape: 0, sway: 0.25, fadeIn: 1.2 },
  firefly: { add: 1, life: [6, 11], size: [0.16, 0.16], col: [2.4, 3.4, 0.8], a: 1, grav: 0, drag: 0.6, shape: 0, sway: 0.7, blink: 1, fadeIn: 1 },
  leaf:    { add: 0, life: [7, 11], size: [0.3, 0.3], col: [0.35, 0.62, 0.18], a: 1, grav: 0.45, drag: 1.6, shape: 2, sway: 0.9, spin: 2.2, fadeIn: 0.6 },
  petal:   { add: 0, life: [6, 10], size: [0.16, 0.16], col: [1.0, 0.72, 0.84], a: 1, grav: 0.3, drag: 1.8, shape: 2, sway: 1.1, spin: 3, fadeIn: 0.6 },
  mist:    { add: 0, life: [2, 3.4], size: [2.5, 9], col: [0.95, 0.97, 1], a: 0.32, grav: -0.6, drag: 0.8, shape: 1, fadeIn: 0.25 },
  dust:    { add: 0, life: [0.6, 1.1], size: [0.4, 1.6], col: [0.72, 0.62, 0.48], a: 0.45, grav: -0.3, drag: 3, shape: 1, fadeIn: 0.05 },
  smoke:   { add: 0, life: [2, 4], size: [1, 4], col: [0.6, 0.6, 0.62], a: 0.35, grav: -0.8, drag: 0.6, shape: 1, fadeIn: 0.3 },
  spark:   { add: 1, life: [0.25, 0.6], size: [0.14, 0.02], col: [3, 2.2, 1], a: 1, grav: 9, drag: 1.5, shape: 3, fadeIn: 0 },
  magic:   { add: 1, life: [0.8, 1.6], size: [0.22, 0.05], col: [1.2, 3, 1.4], a: 1, grav: -1.2, drag: 1.2, shape: 0, sway: 0.4, fadeIn: 0.05 },
  heal:    { add: 1, life: [1.5, 3], size: [0.35, 0.1], col: [1.6, 3.2, 1.2], a: 1, grav: -1.4, drag: 0.5, shape: 0, sway: 0.5, fadeIn: 0.2 },
  gloom:   { add: 0, life: [2.5, 4.5], size: [0.8, 3.2], col: [0.16, 0.06, 0.24], a: 0.5, grav: -0.7, drag: 0.7, shape: 1, fadeIn: 0.5 },
  gloommote: { add: 1, life: [2, 4], size: [0.12, 0.04], col: [1.6, 0.4, 2.4], a: 1, grav: -0.5, drag: 0.6, shape: 0, sway: 0.5, fadeIn: 0.4 },
  splash:  { add: 0, life: [0.5, 0.9], size: [0.18, 0.06], col: [0.9, 0.96, 1], a: 0.85, grav: 12, drag: 0.6, shape: 0, fadeIn: 0 },
  bubble:  { add: 0, life: [2.2, 4.4], size: [0.07, 0.17], col: [0.86, 1, 1], a: 0.85, grav: -2.6, drag: 1.5, shape: 4, sway: 0.7, fadeIn: 0.08 },
  ember:   { add: 1, life: [1, 2], size: [0.08, 0.02], col: [3, 1.2, 0.3], a: 1, grav: -1.5, drag: 0.8, shape: 0, sway: 0.6, fadeIn: 0 },
  star:    { add: 1, life: [0.5, 1.1], size: [0.3, 0.02], col: [3, 2.8, 1.6], a: 1, grav: 0, drag: 2.4, shape: 0, fadeIn: 0 },
  gold:    { add: 1, life: [1.2, 2.4], size: [0.2, 0.04], col: [3.2, 2.3, 0.8], a: 1, grav: -1.1, drag: 0.9, shape: 0, sway: 0.5, fadeIn: 0.08 }
};
const LEAF_COLS = [[0.35, 0.62, 0.18], [0.5, 0.7, 0.2], [0.85, 0.55, 0.12], [0.9, 0.35, 0.1], [0.75, 0.68, 0.2]];
const PETAL_COLS = [[1.0, 0.72, 0.84], [1, 0.9, 0.95], [1, 0.82, 0.6]];

// a colour for a particle: [r, g, b] in light, or a word like '#d8f4ff'
const WORDS = new Map(), rgb = (c) => { if (typeof c !== 'string') return c; let v = WORDS.get(c); if (!v) WORDS.set(c, v = new THREE.Color(c).toArray()); return v; };
class Pool {
  constructor(scene, add, cap) {
    this.cap = cap; this.n = 0;
    const f = (k) => new Float32Array(cap * k);
    this.p = f(3); this.v = f(3); this.age = f(1); this.life = f(1); this.s0 = f(1); this.s1 = f(1); this.c = f(4); this.rot = f(1); this.spin = f(1);
    this.grav = f(1); this.drag = f(1); this.sway = f(1); this.blink = f(1); this.fin = f(1); this.ph = f(1); this.amb = new Int8Array(cap); this.a0 = f(1); this.shp = f(1);
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.aPos = new THREE.InstancedBufferAttribute(f(3), 3); this.aCol = new THREE.InstancedBufferAttribute(f(4), 4); this.aMisc = new THREE.InstancedBufferAttribute(f(3), 3);
    for (const a of [this.aPos, this.aCol, this.aMisc]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iCol', this.aCol); g.setAttribute('iMisc', this.aMisc);
    g.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(add), uniforms: U, transparent: true, depthWrite: false,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 6 : 5;
    scene.add(this.mesh); this.g = g;
  }
  spawn(K, x, y, z, vx, vy, vz, o) {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.age[i] = 0; this.life[i] = o.life ?? (K.life[0] + Math.random() * (K.life[1] - K.life[0]));
    const sk = o.scale ?? 1; this.s0[i] = K.size[0] * sk; this.s1[i] = K.size[1] * sk;
    const col = o.col ? rgb(o.col) : K.col, ck = o.k ?? 1;
    this.c[i * 4] = col[0] * ck; this.c[i * 4 + 1] = col[1] * ck; this.c[i * 4 + 2] = col[2] * ck; this.a0[i] = (o.a ?? K.a);
    this.rot[i] = Math.random() * TAU; this.spin[i] = (K.spin || 0) * (Math.random() - 0.5) * 2;
    this.grav[i] = o.grav ?? K.grav; this.drag[i] = K.drag; this.sway[i] = K.sway || 0; this.blink[i] = K.blink || 0; this.fin[i] = K.fadeIn;
    this.ph[i] = Math.random() * 100; this.amb[i] = o.amb ?? -1; this.shp[i] = K.shape;
    return i;
  }
  kill(i) {
    const j = --this.n; if (i === j) return;
    const cp = (arr, k) => { for (let q = 0; q < k; q++) arr[i * k + q] = arr[j * k + q]; };
    cp(this.p, 3); cp(this.v, 3); cp(this.c, 4);
    for (const a of [this.age, this.life, this.s0, this.s1, this.rot, this.spin, this.grav, this.drag, this.sway, this.blink, this.fin, this.ph, this.a0, this.shp]) a[i] = a[j];
    this.amb[i] = this.amb[j];
  }
  update(dt, t, counts) {
    const P = this.p, V = this.v, AP = this.aPos.array, AC = this.aCol.array, AM = this.aMisc.array;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt;
      const L = this.life[i], age = this.age[i];
      if (age >= L) { this.kill(i); i--; continue; }
      const k = Math.exp(-this.drag[i] * dt), sw = this.sway[i];
      V[i * 3] *= k; V[i * 3 + 2] *= k; V[i * 3 + 1] = V[i * 3 + 1] * k - this.grav[i] * dt;
      let ox = 0, oz = 0;
      if (sw) { const ph = this.ph[i]; ox = Math.sin(t * 1.3 + ph) * sw; oz = Math.cos(t * 1.1 + ph * 1.7) * sw; }
      P[i * 3] += (V[i * 3] + ox) * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += (V[i * 3 + 2] + oz) * dt;
      this.rot[i] += this.spin[i] * dt;
      const u = age / L, fi = this.fin[i];
      let a = this.a0[i] * (fi > 0 ? Math.min(1, age / fi) : 1) * Math.min(1, (L - age) / Math.max(0.15, L * 0.3));
      if (this.blink[i]) a *= 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 2.2 + this.ph[i])), 2);
      if (this.amb[i] >= 0) counts[this.amb[i]]++;
      AP[i * 3] = P[i * 3]; AP[i * 3 + 1] = P[i * 3 + 1]; AP[i * 3 + 2] = P[i * 3 + 2];
      AC[i * 4] = this.c[i * 4]; AC[i * 4 + 1] = this.c[i * 4 + 1]; AC[i * 4 + 2] = this.c[i * 4 + 2]; AC[i * 4 + 3] = a;
      AM[i * 3] = this.s0[i] + (this.s1[i] - this.s0[i]) * u; AM[i * 3 + 1] = this.rot[i]; AM[i * 3 + 2] = this.shp[i];
    }
    this.g.instanceCount = this.n;
    for (const a of [this.aPos, this.aCol, this.aMisc]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}

// the ambient kinds kept around the player (index = slot in the counts)
const AMB = ['mote', 'firefly', 'leaf', 'petal', 'gloom', 'gloommote'];

export class FX {
  constructor(scene, cfg) {
    this.cfg = cfg; this.t = 0;
    const k = cfg.fx || 1;
    this.add = new Pool(scene, true, Math.round(2600 * k));
    this.norm = new Pool(scene, false, Math.round(2200 * k));
    this.emitters = []; this.counts = new Int32Array(AMB.length);
  }
  // one particle
  one(kind, x, y, z, vx = 0, vy = 0, vz = 0, o = {}) {
    const K = KIND[kind], pool = K.add ? this.add : this.norm;
    return pool.spawn(K, x, y, z, vx, vy, vz, o);
  }
  // a burst: n particles thrown out from a point (speed, spread up/out), o: { col, k, scale, up, r }
  burst(kind, x, y, z, n, speed = 3, o = {}) {
    n = Math.max(1, Math.round(n * (this.cfg.fx || 1)));
    const up = o.up ?? 0.5, r = o.r ?? 0;
    for (let q = 0; q < n; q++) {
      const a = Math.random() * TAU, e = (Math.random() * 2 - 1 + up) * 0.5 * Math.PI * 0.9, s = speed * (0.4 + Math.random() * 0.8);
      const cx = Math.cos(a) * Math.cos(e), cy = Math.sin(e), cz = Math.sin(a) * Math.cos(e);
      const col = o.cols ? o.cols[(Math.random() * o.cols.length) | 0] : o.col;
      this.one(kind, x + cx * r, y + cy * r * 0.5, z + cz * r, cx * s, cy * s, cz * s, Object.assign({}, o, { col }));
    }
  }
  // a ring of particles along the ground (landing, shockwaves, the healing wave's edge)
  ring(kind, x, y, z, radius, n, speed = 2, o = {}) {
    n = Math.max(1, Math.round(n * (this.cfg.fx || 1)));
    for (let q = 0; q < n; q++) { const a = q / n * TAU + Math.random() * 0.2; this.one(kind, x + Math.cos(a) * radius, y, z + Math.sin(a) * radius, Math.cos(a) * speed, (o.vy ?? 0.5) * (0.6 + Math.random() * 0.8), Math.sin(a) * speed, o); }
  }
  // a fountain that keeps going: { x, y, z, kind, rate (per second), r, speed, up, range }
  // (an emitter belongs to the age it was made in, and only runs while that age is shown)
  emitter(e) { e.acc = 0; e.on = e.on ?? true; if (e.era === undefined) e.era = this.eraNow || null; this.emitters.push(e); return e; }
  // forget the particles in the air (not the emitters): when the world around them changes
  flush() { this.add.n = 0; this.norm.n = 0; }
  removeEmitter(e) { this.emitters = this.emitters.filter(q => q !== e); }
  // env: { ground(x, z) -> y, water(x, z) -> y or -Infinity, motes, fireflies, leaves, petals, gloom (0..1 each) }
  ambient(dt, focus, env) {
    const c = this.counts, k = this.cfg.fx || 1;
    const want = [env.motes * 90, env.fireflies * 70, env.leaves * 45, env.petals * 40, env.gloom * 30, env.gloom * 40].map(v => Math.round(v * k));
    for (let a = 0; a < AMB.length; a++) {
      let need = want[a] - c[a];
      for (let q = 0; q < Math.min(need, 4); q++) {
        const kind = AMB[a], ang = Math.random() * TAU, d = 3 + Math.sqrt(Math.random()) * (kind === 'leaf' ? 26 : 30);
        const x = focus.x + Math.cos(ang) * d, z = focus.z + Math.sin(ang) * d;
        const g = Math.max(env.ground(x, z), env.water ? env.water(x, z) : -1e9);
        let y = g + 0.4 + Math.random() * 3.2;
        if (kind === 'leaf') y = g + 6 + Math.random() * 10;
        if (kind === 'gloom') y = g + 0.2;
        const o = { amb: a };
        if (kind === 'leaf') o.col = LEAF_COLS[(Math.random() * (env.autumn ? 5 : 2)) | 0];
        if (kind === 'petal') { o.col = PETAL_COLS[(Math.random() * 3) | 0]; y = g + 1 + Math.random() * 5; }
        this.one(kind, x, y, z, (Math.random() - 0.5) * 0.4 + (env.windX || 0.6), 0, (Math.random() - 0.5) * 0.4 + (env.windZ || 0.15), o);
      }
    }
  }
  update(dt, cam) {
    this.t += dt;
    const cp = cam.position;
    for (const e of this.emitters) {
      if (!e.on || (e.era && this.eraNow && e.era !== this.eraNow)) continue;
      const d = Math.hypot(e.x - cp.x, e.z - cp.z);
      if (d > (e.range || 260)) continue;
      e.acc += dt * e.rate * (this.cfg.fx || 1) * (d > 120 ? 0.5 : 1);
      while (e.acc >= 1) {
        e.acc -= 1;
        const a = Math.random() * TAU, r = Math.random() * (e.r || 0), s = e.speed ?? 1.5;
        this.one(e.kind, e.x + Math.cos(a) * r, e.y + (e.dy ? Math.random() * e.dy : 0), e.z + Math.sin(a) * r, Math.cos(a) * s * (e.out ?? 1) + (e.vx || 0), (e.up ?? 1) * s * (0.5 + Math.random()), Math.sin(a) * s * (e.out ?? 1) + (e.vz || 0), e.o || {});
      }
    }
    this.counts.fill(0);
    this.add.update(dt, this.t, this.counts); this.norm.update(dt, this.t, this.counts);
  }
  clear() { this.add.n = 0; this.norm.n = 0; this.emitters = []; }
}
