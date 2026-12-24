// The walls of pages: three rings round the Tree and its court, made of everything he ever wrote down. Each ring belongs
// to one of the three moments he keeps outside. Let a moment go, and its pages come loose one after another, fold like
// wings and fly off into the sun as birds.
import { THREE, U, GLSL_COMMON, TAU, clamp } from '../core/engine.js';
import { rng } from '../core/noise.js';

const V3 = THREE.Vector3;
// sixteen written pages in one picture: red = the paper, green = the ink
let atlas = null;
export function pageAtlas() {
  if (atlas) return atlas;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S * 4; const c = cv.getContext('2d'), R = rng(77); c.fillStyle = '#000'; c.fillRect(0, 0, S * 4, S * 4);
  const word = (x, y, w, h) => { c.beginPath(); c.moveTo(x, y); const n = Math.max(2, Math.round(w / (h * 0.62))); for (let i = 0; i < n; i++) { const a = x + i / n * w, b = x + (i + 1) / n * w, tall = R() < 0.24 ? 1.9 : R() < 0.15 ? -1.1 : 0.9; c.quadraticCurveTo((a + b) / 2 - h * 0.2, y - h * tall * (0.7 + R() * 0.5), b, y + (R() - 0.5) * h * 0.25); } c.stroke(); };
  const SK = [      // little drawings (in a 0..1 box): a leaf, a heart, a kite, a house, a bean with two leaves, a bird, a tower, a cup
    q => { q(0.5, 0.95, 0.5, 0.1); q(0.5, 0.95, 0.05, 0.6, 0.5, 0.1); q(0.5, 0.95, 0.95, 0.6, 0.5, 0.1); q(0.5, 0.6, 0.35, 0.45); q(0.5, 0.45, 0.66, 0.3); },
    q => { q(0.5, 0.9, -0.1, 0.45, 0.25, 0.2); q(0.25, 0.2, 0.45, 0.1, 0.5, 0.36); q(0.5, 0.36, 0.55, 0.1, 0.75, 0.2); q(0.75, 0.2, 1.1, 0.45, 0.5, 0.9); },
    q => { q(0.6, 0.05, 0.95, 0.3); q(0.95, 0.3, 0.55, 0.65); q(0.55, 0.65, 0.3, 0.2); q(0.3, 0.2, 0.6, 0.05); q(0.6, 0.05, 0.55, 0.65); q(0.55, 0.65, 0.2, 0.7, 0.3, 0.85); q(0.3, 0.85, 0.4, 0.95, 0.1, 1); },
    q => { q(0.15, 0.95, 0.15, 0.5); q(0.15, 0.5, 0.5, 0.12); q(0.5, 0.12, 0.85, 0.5); q(0.85, 0.5, 0.85, 0.95); q(0.85, 0.95, 0.15, 0.95); q(0.42, 0.95, 0.5, 0.5, 0.58, 0.95); },
    q => { q(0.3, 0.95, 0.1, 0.35, 0.5, 0.3); q(0.5, 0.3, 0.9, 0.35, 0.7, 0.95); q(0.7, 0.95, 0.3, 0.95); q(0.5, 0.3, 0.3, 0.02, 0.25, 0.12); q(0.5, 0.3, 0.7, 0.02, 0.76, 0.12); q(0.41, 0.52, 0.42, 0.6); q(0.58, 0.52, 0.59, 0.6); },
    q => { q(0.05, 0.35, 0.3, 0.2, 0.5, 0.55); q(0.5, 0.55, 0.7, 0.2, 0.95, 0.35); },
    q => { q(0.35, 0.95, 0.4, 0.2); q(0.65, 0.95, 0.6, 0.2); q(0.4, 0.2, 0.5, 0.02); q(0.5, 0.02, 0.6, 0.2); q(0.4, 0.45, 0.6, 0.45); q(0.38, 0.7, 0.62, 0.7); },
    q => { q(0.2, 0.4, 0.25, 0.95, 0.5, 0.95); q(0.5, 0.95, 0.75, 0.95, 0.78, 0.4); q(0.2, 0.4, 0.78, 0.4); q(0.78, 0.5, 1.05, 0.55, 0.72, 0.75); q(0.4, 0.3, 0.3, 0.18, 0.42, 0.05); }
  ];
  for (let k = 0; k < 16; k++) {
    const X = (k % 4) * S, Y = Math.floor(k / 4) * S; c.save(); c.beginPath(); c.rect(X, Y, S, S); c.clip(); c.translate(X, Y);
    // the sheet, a little torn at the edges
    c.fillStyle = 'rgb(214,0,0)'; c.beginPath(); const e = []; for (let i = 0; i <= 14; i++) e.push([26 + (S - 52) * i / 14, 6 + R() * 5]); for (let i = 1; i <= 18; i++) e.push([S - 26 + R() * 4 - 2, 8 + (S - 16) * i / 18]); for (let i = 1; i <= 14; i++) e.push([S - 26 - (S - 52) * i / 14, S - 6 - R() * 6]); for (let i = 1; i < 18; i++) e.push([26 + R() * 4 - 2, S - 8 - (S - 16) * i / 18]);
    e.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); c.clip();
    for (let i = 0; i < 26; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,0,0,.12)' : 'rgba(110,0,0,.1)'; c.beginPath(); c.ellipse(R() * S, R() * S, 12 + R() * 46, 8 + R() * 30, R() * 3, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgb(0,235,0)'; c.lineCap = 'round'; c.lineJoin = 'round';
    const sk = k % 2 ? SK[(k >> 1) % SK.length] : null, h = 4.2 + R() * 2.2, lh = h * 2.7; let y = 34; const x0 = 42, x1 = S - 40, box = sk ? [58 + R() * 60, 60 + R() * 70, 84] : null;
    c.lineWidth = 1.5 + R() * 0.6;
    while (y < S - 24) { let x = x0 + (R() < 0.16 ? 18 : 0); const stop = R() < 0.12 ? x0 + (x1 - x0) * (0.3 + R() * 0.5) : x1; while (x < stop - 8) { const w = Math.min(stop - x, h * (1.6 + R() * 5)); if (!box || y < box[1] - 4 || y - h * 2 > box[1] + box[2] || x > box[0] + box[2] || x + w < box[0]) word(x, y, w, h); x += w + h * 1.1; } y += lh; }
    if (sk) { c.lineWidth = 2.6; const [bx, by, bs] = box; sk((ax, ay, b, d, ex, ey) => { c.beginPath(); c.moveTo(bx + ax * bs, by + ay * bs); if (ex === undefined) c.lineTo(bx + b * bs, by + d * bs); else c.quadraticCurveTo(bx + b * bs, by + d * bs, bx + ex * bs, by + ey * bs); c.stroke(); }); }
    if (k % 5 === 3) { c.lineWidth = 5; c.beginPath(); c.moveTo(60, S - 44); c.lineTo(S - 60, S - 50); c.moveTo(58, S - 36); c.lineTo(S - 66, S - 40); c.stroke(); }   // (something struck out, hard)
    c.restore();
  }
  atlas = new THREE.CanvasTexture(cv); atlas.anisotropy = 4; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; return atlas;
}

const VS = `attribute vec4 aS; uniform float uGo; uniform vec3 uTo; uniform vec3 uFrom; varying vec2 vUv; varying vec3 vN; varying vec3 vWP; varying float vG; varying float vFar; varying float vK;
${GLSL_COMMON}
void main(){
  vK = 0.72 + aS.z * 0.42; vec3 o = instanceMatrix[3].xyz; mat3 M = mat3(instanceMatrix); vec3 q = position, n = normal; float ph = aS.x * 60.;
  float t = uGo - aS.y, near = 1. - smoothstep(2., 11., length(o - uPlayer)); vG = near;
  // where Sprig stands close, the sheets stir: they want to go
  q.z += sin(q.y * 5. + uTime * 7. + ph) * 0.05 * near;
  float life = 1.;
  if (t > 0.) {
    // it comes loose, folds down the middle and beats like a pair of wings
    float k = smoothstep(0., 0.9, t), beat = sin(t * (8.5 + aS.x * 4.) + ph), f = k * (0.35 + 0.85 * beat); q.z += abs(q.x) * f; n = normalize(n + vec3(-sign(q.x) * f, 0., 0.));
    vec3 to = normalize(uTo + vec3(sin(ph) * 0.4, 0.1 + aS.z * 0.3, cos(ph * 1.3) * 0.28)), rt = normalize(cross(vec3(0., 1., 0.), to)), up = cross(to, rt);
    mat3 B = mat3(rt, -to, up); float turn = smoothstep(0.2, 1.8, t); vec3 a = M * q, b = B * q * length(M[0]); q = mix(a, b, turn); n = mix(M * n, B * n, turn);
    float u = max(0., t - 0.3); o += to * (u * 2.2 + u * u * 2.1) + vec3(sin(t * 1.4 + ph), 0.6 * abs(beat) + sin(t * 1.1 + ph * 2.) * 0.8, cos(t * 1.2 + ph)) * k * 0.9 + vec3(0., 1., 0.) * (1. - exp(-u * 1.1)) * 5.;
    life = 1. - smoothstep(6.5, 9.5, t);
  } else { q = M * q; n = M * n; }
  vec4 w = modelMatrix * vec4(o + q * life, 1.); vWP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vUv = (uv + vec2(mod(aS.w, 4.), floor(aS.w / 4.))) * 0.25; vFar = smoothstep(0., 2.5, t);
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform sampler2D tPage; uniform vec3 uInk; uniform vec3 uSky; varying vec2 vUv; varying vec3 vN; varying vec3 vWP; varying float vG; varying float vFar; varying float vK;
${GLSL_COMMON}
void main(){
  vec4 s = texture2D(tPage, vUv); if (s.r < 0.32) discard;
  vec3 v = normalize(cameraPosition - vWP), n = normalize(vN); n = dot(n, v) < 0. ? -n : n; float d = dot(n, uSunDir), look = pow(max(dot(-v, uSunDir), 0.), 3.);
  vec3 paper = mix(vec3(0.6, 0.4, 0.22), vec3(0.82, 0.62, 0.4), s.r) * vK, c = paper * (uSky * 0.5 + uSunCol * (max(0., d) * 0.3 + max(0., -d) * 0.34 + look * 0.2));
  float ink = smoothstep(0.18, 0.7, s.g);
  c = mix(c, c * 0.12 + uInk * (0.2 + vG * 1.7 + vFar * 0.6), ink);
  c += uInk * vG * 0.05;
  c = tt_fog(c, vWP); gl_FragColor = vec4(c, 1.); }`;

export const INK = { moss: '#3fd06a', kite: '#58b4ff', rain: '#ff4fb8' };
export class PageRing {
  // i: which ring (0 inside .. 2 outside); id: the moment it belongs to
  constructor(scene, cols, T, i, id, sun) {
    const { x, z } = T.RING, r = T.RING.r[i], R = rng(500 + i * 31), list = [], W = 2.6, H = 3.5; this.id = id; this.r = r; this.x = x; this.z = z; this.t = 0; this.state = 'up';
    const n = Math.floor(TAU * r / (W * 1.16)); this.n = n;
    for (let k = 0; k < 9; k++) for (let j = 0; j < n; j++) {
      if (R() < (k < 5 ? 0.05 : 0.12 + (k - 5) * 0.2)) continue; const a = (j + (k % 2) * 0.5 + (R() - 0.5) * 0.3) / n * TAU, rr = r + (R() - 0.5) * 1.8, px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr; if (Math.hypot(px - T.TREE.x, pz - T.TREE.z) < 31) continue;
      list.push([px, 1.9 + k * 3.15 + (R() - 0.5) * 0.9, pz, a + (R() - 0.5) * 0.55, (R() - 0.5) * 0.34, (R() - 0.5) * 0.36, 0.86 + R() * 0.3, a, k]);
    }
    const g = new THREE.PlaneGeometry(W, H, 4, 2), p = g.attributes.position; for (let q = 0; q < p.count; q++) p.setZ(q, 0.16 * Math.pow(p.getY(q) / H * 2, 2) - 0.1 * Math.pow(p.getX(q) / W * 2, 2)); g.computeVertexNormals();
    this.u = { tPage: { value: pageAtlas() }, uGo: { value: -1 }, uTo: { value: new V3(sun.x, 0.42, sun.z) }, uFrom: { value: new V3() }, uInk: { value: new THREE.Color(INK[id]) }, uSky: { value: new THREE.Color(0.8, 0.7, 0.9) } };
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: Object.assign({}, U, this.u), side: THREE.DoubleSide, toneMapped: false }), list.length);
    const S = this.S = new Float32Array(list.length * 4), m = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), v = new V3(), s = new V3(); this.list = list;
    list.forEach((f, q) => { m.compose(v.set(f[0], f[1], f[2]), q4.setFromEuler(e.set(f[4], f[3], f[5], 'YXZ')), s.setScalar(f[6])); this.mesh.setMatrixAt(q, m); S.set([R(), 0, R(), Math.floor(R() * 16)], q * 4); });
    g.setAttribute('aS', this.at = new THREE.InstancedBufferAttribute(S, 4)); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.col = cols.cyl(x, z, r + 0.6, -5, 90, { noStand: true, noCam: true, wall: true });
  }
  // the pages come loose, first where (x, z) lies, then round both ways
  go(x, z) {
    if (this.state !== 'up') return; this.state = 'going'; this.t = 0; const a0 = Math.atan2(x - this.x, z - this.z);
    this.list.forEach((f, i) => { let d = Math.abs(f[7] - a0) % TAU; if (d > Math.PI) d = TAU - d; this.S[i * 4 + 1] = d * 1.15 + f[8] * 0.09 + this.S[i * 4] * 0.5; }); this.at.needsUpdate = true;
  }
  set(up) { this.state = up ? 'up' : 'gone'; this.col.off = !up; this.mesh.visible = up; this.u.uGo.value = -1; this.t = 0; }
  // how close somebody is to the wall (metres; only while it stands)
  gap(P) { return this.state === 'up' ? Math.hypot(P.x - this.x, P.z - this.z) - this.r - 0.6 : 1e9; }
  update(dt, sky) { if (sky) this.u.uSky.value.copy(sky.hemi.color).multiplyScalar(sky.hemi.intensity * 0.72); if (this.state !== 'going') return; this.t += dt; this.u.uGo.value = this.t; if (this.t > 2.4) this.col.off = true; if (this.t > 14.5) this.set(false); }
}
