// The book he writes everything down in, the quill he writes it with, and the pages that come loose from it: they flutter,
// they circle him, they fly like knives, and a good blow sends them back to where they came from.
import { THREE, U, GLSL_COMMON, worldMat, tint, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { pageAtlas } from '../world/end_pages.js';
import { quillGeo, nibGeo } from './inkling.js';

const V = THREE.Vector3, PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), _x = new V(), _y = new V(), _z = new V();
export const PAGE = { w: 1.22, h: 1.62 };

// ---------- paper ----------
// uv: 0..1 over one sheet; aI: which of the sixteen pages, how brightly its ink glows, how far it has burned away, how much it bends
const PV = (inst) => `${inst ? 'attribute vec4 aI;' : 'attribute float cell; uniform float uHot; uniform float uGone;'} varying vec2 vUv; varying vec2 vQ; varying vec3 vN; varying vec3 vWP; varying vec2 vK;
${GLSL_COMMON}
void main(){ vec3 p = position, n = normal; vQ = uv;
  ${inst ? 'float ce = aI.x; vK = aI.yz; float b = aI.w; p.z += (p.x * p.x * 0.9 - 0.12) * b + sin(p.y * 3.4 + uTime * 9. + aI.x) * 0.05 * abs(b); n = normalize(vec3(-p.x * 1.8 * b, 0., 1.)); p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;' : 'float ce = cell; vK = vec2(uHot, uGone);'}
  vec4 w = modelMatrix * vec4(p, 1.); vWP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vec2 u = vec2(0.1 + uv.x * 0.8, 0.03 + uv.y * 0.94); vUv = (u + vec2(mod(ce, 4.), floor(ce / 4.))) * 0.25; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PF = `uniform sampler2D tPage; uniform vec3 uInk; uniform vec3 uSky; varying vec2 vUv; varying vec2 vQ; varying vec3 vN; varying vec3 vWP; varying vec2 vK;
${GLSL_COMMON}
void main(){
  float n0 = tt_noise(vQ * 5.) * 0.6 + tt_noise(vQ * 14.) * 0.4, g = vK.y * 1.25 - 0.1; if (n0 < g) discard; vec4 s = texture2D(tPage, vUv);
  vec3 v = normalize(cameraPosition - vWP), n = normalize(vN); n = dot(n, v) < 0. ? -n : n; float d = dot(n, uSunDir);
  vec3 paper = mix(vec3(0.66, 0.46, 0.28), vec3(0.88, 0.7, 0.48), smoothstep(0.3, 1., s.r)), c = paper * (uSky * 0.62 + uSunCol * (max(0., d) * 0.36 + max(0., -d) * 0.3)); float ink = smoothstep(0.18, 0.7, s.g);
  c = mix(c, c * 0.1 + vec3(0.03, 0.015, 0.09) + uInk * vK.x * 1.6, ink); c += uInk * vK.x * 0.1;
  c += vec3(2.4, 1.1, 0.35) * (1. - smoothstep(0., 0.09, n0 - g)) * step(0.001, vK.y);
  gl_FragColor = vec4(tt_fog(c, vWP), 1.); }`;
export const SKYC = { value: new THREE.Color(0.8, 0.6, 0.6) };
export const paperMat = (inst, ink = '#a45bff') => new THREE.ShaderMaterial({ vertexShader: PV(inst), fragmentShader: PF, uniforms: Object.assign({}, U, { tPage: { value: pageAtlas() }, uInk: { value: new THREE.Color(ink) }, uSky: SKYC, uHot: { value: 0 }, uGone: { value: 0 } }), side: THREE.DoubleSide, toneMapped: false });

// ---------- the book ----------
// lying open: x across it (the spine at 0), y up out of the pages, z towards the reader's side (the foot of the page)
const W = PAGE.w, H = PAGE.h; export const hump = (u) => 0.05 + 0.2 * Math.pow(1 - u, 0.55) * smooth(0, 0.16, u);
function coverTex() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const c = cv.getContext('2d'); let sd = 9; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  c.fillStyle = '#2c1746'; c.fillRect(0, 0, 1024, 640); for (let i = 0; i < 2600; i++) { c.fillStyle = R() < 0.5 ? 'rgba(120,70,170,.10)' : 'rgba(8,2,20,.14)'; c.beginPath(); c.ellipse(R() * 1024, R() * 640, 2 + R() * 9, 1 + R() * 5, R() * 3, 0, TAU); c.fill(); }
  c.fillStyle = '#1c0d30'; c.fillRect(474, 0, 76, 640); const G = '#d9a850'; c.strokeStyle = G; c.fillStyle = G; for (const y of [60, 150, 490, 580]) c.fillRect(474, y, 76, 7);
  for (const x0 of [0, 550]) { c.save(); c.translate(x0, 0); c.lineWidth = 7; c.strokeRect(30, 30, 414, 580); c.lineWidth = 2.5; c.strokeRect(46, 46, 382, 548); for (const [x, y, a] of [[30, 30, 0], [444, 30, PI / 2], [444, 610, PI], [30, 610, -PI / 2]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 0); c.quadraticCurveTo(40, 40, 0, 96); c.closePath(); c.fill(); c.restore(); } c.restore(); }
  // (his mark on the front: a tree with one leaf left; on the back, how many volumes there are)
  c.save(); c.translate(787, 380); c.lineCap = 'round'; const br = (x, y, a, l, w) => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (l > 17) for (const d of [-0.58, 0.04, 0.6]) br(X, Y, a + d, l * 0.68, w * 0.66); }; br(0, 90, 0, 84, 15); c.fillStyle = '#4f8dff'; c.beginPath(); c.ellipse(86, -70, 11, 19, 0.7, 0, TAU); c.fill(); c.restore();
  c.fillStyle = G; c.textAlign = 'center'; c.font = 'italic 600 38px Georgia, "Times New Roman", serif'; c.fillText('so that nothing', 787, 540); c.fillText('is ever lost', 787, 578); c.fillText('volume', 237, 300); c.font = 'italic 600 74px Georgia, "Times New Roman", serif'; c.fillText('9 003', 237, 372);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class KingBook {
  constructor() {
    const G = this.root = new THREE.Group(); this.lid = [-1, 1].map(s => { const g = new THREE.Group(); G.add(g); return g; }); this.t = 0; this.open = 1; this.want = 1; this.flips = []; this.hot = 0;
    // (the back of it, that holds the two halves together, and the valley between the pages)
    this.spine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, H + 0.16), worldMat({ color: '#241039', wrap: 0.5, rim: 0.6 })); this.spine.position.y = -0.004; this.gut = new THREE.Mesh(new THREE.PlaneGeometry(0.15, H).rotateX(-PI / 2), worldMat({ color: '#8a6440', wrap: 0.6 })); this.gut.position.y = 0.058; G.add(this.spine, this.gut);
    const map = coverTex(), cm = worldMat({ map, wrap: 0.5, rim: 0.8, bounce: 0.3 }), side = worldMat({ color: '#d8b98c', wrap: 0.6 }), paper = this.paper = paperMat(false); this.halves = [];
    [-1, 1].forEach((s, i) => {
      const g = this.lid[i], b = new THREE.BoxGeometry(W + 0.12, 0.055, H + 0.16, 1, 1, 1), uv = b.attributes.uv, p = b.attributes.position;
      // (seen from below, the front board lies on the reader's left)
      for (let k = 0; k < uv.count; k++) { const u = p.getX(k) / (W + 0.12) + 0.5, v = p.getZ(k) / (H + 0.16) + 0.5; uv.setXY(k, s < 0 ? 0.537 + (1 - u) * 0.463 : (1 - u) * 0.463, 1 - v); }
      b.translate(s * (W + 0.12) / 2, 0.0, 0); const m = new THREE.Mesh(b, cm); m.castShadow = true; g.add(m);
      // the block of pages: its top is written on, its sides are only paper
      const n = 12, P = [], UV = [], C = [], I = [], N = []; for (let k = 0; k <= n; k++) for (const z of [-1, 1]) { const u = k / n, y = 0.03 + hump(u), dy = (hump(Math.min(1, u + 0.04)) - hump(Math.max(0, u - 0.04))) / (0.08 * W); P.push(s * u * W, y, z * H / 2); const l = Math.hypot(dy, 1); N.push(-s * dy / l, 1 / l, 0); UV.push(s < 0 ? 1 - u : u, z < 0 ? 1 : 0); C.push(s < 0 ? 5 : 10); }
      for (let k = 0; k < n; k++) { const a = k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); tg.setAttribute('cell', new THREE.Float32BufferAttribute(C, 1)); tg.setIndex(I); const tm = new THREE.Mesh(tg, paper); g.add(tm); this.halves.push(tg);
      const S = []; for (const z of [-1, 1]) for (let k = 0; k < n; k++) { const u0 = k / n * W * s, u1 = (k + 1) / n * W * s, y0 = 0.03 + hump(k / n), y1 = 0.03 + hump((k + 1) / n), q = z * H / 2; S.push(u0, 0.02, q, u1, 0.02, q, u1, y1, q, u0, 0.02, q, u1, y1, q, u0, y0, q); } const e = s * W, ye = 0.03 + hump(1); S.push(e, 0.02, -H / 2, e, 0.02, H / 2, e, ye, H / 2, e, 0.02, -H / 2, e, ye, H / 2, e, ye, -H / 2);
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); sg.computeVertexNormals(); side.side = THREE.DoubleSide; const sm = new THREE.Mesh(sg, side); sm.castShadow = true; g.add(sm);
    });
    // the pages that are being turned (four at most), bent on the way over
    const NP = this.NP = 4, n = this.nx = 9, P = this.fp = new Float32Array(NP * (n + 1) * 2 * 3), N = this.fn = new Float32Array(P.length), UV = [], C = [], I = []; for (let q = 0; q < NP; q++) for (let k = 0; k <= n; k++) for (const z of [0, 1]) { UV.push(k / n, 1 - z); C.push((q * 5 + 3) % 16); } for (let q = 0; q < NP; q++) for (let k = 0; k < n; k++) { const a = (q * (n + 1) + k) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const fg = this.fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); fg.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); fg.setAttribute('cell', new THREE.Float32BufferAttribute(C, 1)); fg.setIndex(I); this.turning = new THREE.Mesh(fg, paper); this.turning.frustumCulled = false; G.add(this.turning);
  }
  // turn n pages, one after another
  flip(n = 1, gap = 0.12, dur = 0.5) { for (let i = 0; i < n; i++) this.flips.push({ t: -i * gap, dur }); }
  get busy() { return this.flips.length; }
  update(dt) {
    this.t += dt; this.open = damp(this.open, this.want, 5, dt); const o = this.open; this.lid[0].rotation.z = -(1 - o) * PI / 2; this.lid[1].rotation.z = (1 - o) * PI / 2; this.lid[0].position.x = -0.03 * o - 0.2 * (1 - o); this.lid[1].position.x = 0.03 * o + 0.2 * (1 - o); this.spine.scale.x = lerp(0.46, 0.14, o); this.gut.visible = o > 0.9;
    this.paper.uniforms.uHot.value = this.hot; for (const f of this.flips) f.t += dt; this.flips = this.flips.filter(f => f.t < f.dur);
    const L = this.flips.filter(f => f.t >= 0).slice(0, this.NP), n = this.nx, P = this.fp, N = this.fn; let q = 0; this.turning.visible = L.length > 0 && o > 0.8; if (!this.turning.visible) return; P.fill(0);
    for (const f of L) { const k = f.t / f.dur, e = k * k * (3 - 2 * k), th = e * PI, bend = -Math.sin(th) * 1.5; let x = 0, y = 0.2; for (let i = 0; i <= n; i++) { const a = th + bend * (i / n - 0.35); if (i) { x += Math.cos(a) * W / n; y += Math.max(-0.02, Math.sin(a)) * W / n; } for (const z of [-1, 1]) { P[q] = x; P[q + 1] = Math.max(0.05, y); P[q + 2] = z * H / 2; N[q] = -Math.sin(a); N[q + 1] = Math.cos(a); N[q + 2] = 0; q += 3; } } }
    this.fg.setDrawRange(0, L.length * n * 6); this.fg.attributes.position.needsUpdate = this.fg.attributes.normal.needsUpdate = true;
  }
}

// ---------- the quill ----------
// as long as he is tall; it goes by itself to wherever it is told to write
export class KingQuill {
  constructor(scene, L = 2.5) {
    const g = this.root = new THREE.Group(); scene.add(g); const q = new THREE.Mesh(quillGeo(L, L * 0.17, { bend: 0.34, a: '#3a2a68', b: '#8a5ac8', c: '#ff8ad8' }), worldMat({ vc: true, double: true, wrap: 0.75, rim: 1.4, emissive: '#5a2a9a', ei: 0.35 })); q.castShadow = true; g.add(q);
    const n = new THREE.Mesh(nibGeo(), worldMat({ vc: true, wrap: 0.4, rim: 2, emissive: '#7a4ad8', ei: 0.45 })); n.rotation.x = PI; n.scale.setScalar(0.17); n.position.y = 0.16; g.add(n); this.p = new V(); this.d = new V(0.3, 1, -0.3).normalize(); this.wp = new V(); this.wd = new V(0.3, 1, -0.3).normalize(); this.k = 9; this.t = 0;
  }
  // tip: where the point is; dir: which way the feather leans from there
  to(tip, dir, k = 9) { this.wp.copy(tip); if (dir) this.wd.copy(dir).normalize(); this.k = k; }
  update(dt) { this.t += dt; const e = 1 - Math.exp(-this.k * dt); this.p.lerp(this.wp, e); this.d.lerp(this.wd, e).normalize(); this.root.position.copy(this.p); this.root.quaternion.setFromUnitVectors(_y.set(0, 1, 0), this.d); }
  snap() { this.p.copy(this.wp); this.d.copy(this.wd); }
}

// ---------- loose pages ----------
const NS = 56;
export class Sheets {
  constructor(scene) {
    const g = new THREE.PlaneGeometry(0.86, 1.2, 6, 2); this.A = new Float32Array(NS * 4); g.setAttribute('aI', this.at = new THREE.InstancedBufferAttribute(this.A, 4).setUsage(THREE.DynamicDrawUsage)); this.L = [];
    this.m = new THREE.InstancedMesh(g, paperMat(true), NS); this.m.count = 0; this.m.frustumCulled = false; scene.add(this.m);
  }
  // one more: at p, moving with v. o: { life, spin, hot, mode: 'fall' (it flutters down by itself) or 'held' (somebody else moves it) }
  add(p, v, o = {}) {
    if (this.L.length >= NS) { const i = this.L.findIndex(s => s.mode === 'fall'); if (i < 0) return null; this.L[i].dead = true; this.L.splice(i, 1); }
    const s = { p: p.clone(), v: v ? v.clone() : new V(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6))), w: new V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(o.spin ?? 5), cell: Math.floor(Math.random() * 16), hot: o.hot || 0, gone: 0, bend: rand(-0.7, 0.7), size: o.size || 1, t: 0, life: o.life ?? rand(1.6, 3.2), mode: o.mode || 'fall', ph: rand(0, 9), dead: false };
    this.L.push(s); return s;
  }
  // a gust of them out of one point
  burst(x, y, z, n, sp = 6, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = rand(0.1, 1); this.add(_x.set(x + Math.cos(a) * 0.4, y + rand(-0.4, 0.5), z + Math.sin(a) * 0.4), _z.set(Math.cos(a) * sp * u, sp * rand(0.2, 1) * (o.up ?? 0.8), Math.sin(a) * sp * u), o); } }
  // lay one flat into the wind: its middle fold along `d`, its writing up
  aim(s, d, roll = 0, k = 1) { _z.copy(d).normalize(); _x.crossVectors(_y.set(0, 1, 0), _z); if (_x.lengthSq() < 1e-4) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); _m.makeBasis(_x, _z.clone(), _y.clone().negate()); _q.setFromRotationMatrix(_m); if (roll) _q.multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), roll)); if (k >= 1) s.q.copy(_q); else s.q.slerp(_q, k); }
  clear() { for (const s of this.L) s.dead = true; this.L.length = 0; this.m.count = 0; }
  update(dt, floor = -1e9) {
    let n = 0; for (const s of this.L) {
      s.t += dt; if (s.mode === 'fall') {
        const dr = Math.exp(-1.7 * dt); s.v.multiplyScalar(dr); s.v.y -= dt * 2.2; s.v.x += Math.sin(s.t * 3.1 + s.ph) * dt * 3; s.v.z += Math.cos(s.t * 2.7 + s.ph) * dt * 3; s.p.addScaledVector(s.v, dt); const w = s.w.length() * dt; if (w > 0) s.q.premultiply(_q.setFromAxisAngle(_x.copy(s.w).normalize(), w)); s.w.multiplyScalar(Math.exp(-0.5 * dt));
        if (s.p.y < floor + 0.06) { s.p.y = floor + 0.06 + (s.ph % 1) * 0.03; s.v.set(0, 0, 0); s.w.set(0, 0, 0); s.bend = damp(s.bend, 0.12, 6, dt); _q.setFromEuler(new THREE.Euler(-PI / 2, 0, s.ph)); s.q.slerp(_q, 1 - Math.exp(-9 * dt)); }
        s.gone = clamp((s.t - s.life) / 0.9, 0, 1); if (s.gone >= 1) s.dead = true;
      }
    }
    if (this.L.some(s => s.dead)) this.L = this.L.filter(s => !s.dead);
    for (const s of this.L) { _s.setScalar(s.size); this.m.setMatrixAt(n, _m.compose(s.p, s.q, _s)); this.A.set([s.cell, s.hot, s.gone, s.bend], n * 4); n++; }
    this.m.count = n; this.m.visible = n > 0; if (n) { this.m.instanceMatrix.needsUpdate = true; this.at.needsUpdate = true; }
  }
}
