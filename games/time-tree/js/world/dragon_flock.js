// Cloud dragons far up in the sky of the later ages: whole wings of them, drawn in one go. One small body (a tail, a
// neck with a mane of cloud, two sheets of wing) is drawn many times with its own shader, which beats the wings,
// lets the bodies run in long waves and gives each dragon its own coat. They follow big closed rounds over the land in
// a loose arrowhead, beating a while and gliding a while. Close by, the real dragons take over (actors/nimbus.js).
// If the last nest was never saved in Year 0, there are none (game/ribbon.js switches them on).
import { THREE, U, GLSL_COMMON, blobGeo, clamp, damp, rand, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { COATS } from '../actors/dragon_model.js';

const V = THREE.Vector3, PI = Math.PI;
const VS = `attribute vec4 aK; attribute vec4 iF; attribute vec3 iA; attribute vec3 iB; attribute vec3 iC; attribute vec3 iD;
varying vec3 vN; varying vec3 vWP; varying vec4 vK; varying vec3 vA; varying vec3 vB; varying vec3 vC; varying vec3 vD;
uniform float uTime;
void main(){
  vec3 p = position, n = normal; float w = abs(aK.y), sd = sign(aK.y), L = aK.z, ph = iF.x;
  if (w > 0.) {   // the wings: the tips come after the arms
    float beat = sin(ph - w * 1.35) * iF.y, a = (beat * 0.72 + iF.z) * (0.5 + w * 0.8), r = abs(p.x) - 0.55, c = cos(a), s = sin(a);
    p.x = sd * (0.55 + r * c); p.y += r * s; p.z -= (1. - c) * 1.2 + w * w * abs(beat) * 0.5; n = normalize(vec3(-sd * s, c, 0.12));
  }
  float bob = -sin(ph - 0.35) * iF.y * 0.42;
  p.y += bob * (1. - L) + sin(uTime * 1.5 + iF.w - L * 4.6) * 1.1 * L; p.x += sin(uTime * 0.9 + iF.w * 1.7 - L * 3.8) * 1.5 * L * L;
  vec4 q = modelMatrix * instanceMatrix * vec4(p, 1.); vWP = q.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n);
  vK = aK; vA = iA; vB = iB; vC = iC; vD = iD; gl_Position = projectionMatrix * viewMatrix * q;
}`;
const FS = `uniform vec3 cLit; uniform vec3 cShade; varying vec3 vN; varying vec3 vWP; varying vec4 vK; varying vec3 vA; varying vec3 vB; varying vec3 vC; varying vec3 vD;
${GLSL_COMMON.replace('uniform float uTime;', '')}
uniform float uTime;
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vWP); if (!gl_FrontFacing) n = -n; float w = abs(vK.y), z = vK.x;
  vec3 c = z > 2.5 ? vec3(1., 0.72, 0.3) : z > 1.5 ? vec3(0.98) : mix(mix(vB, vec3(0.93, 0.95, 1.), smoothstep(0.15, 0.45, z)), vA, smoothstep(0.62, 0.86, z)); if (w > 0.) c = mix(vC, vD, smoothstep(0.1, 0.95, w));
  float s = dot(n, uSunDir), lit = smoothstep(-0.35, 0.9, s); vec3 day = mix(cShade * vec3(0.62, 0.74, 0.96), cLit, lit);
  if (w > 0.) day += cLit * 0.35 * pow(max(dot(-v, uSunDir), 0.), 2.) + cLit * 0.12;                       // the sun comes through the thin skin
  vec3 o = c * day; o += cLit * pow(1. - abs(dot(n, v)), 3.) * 0.16;
  o += c * uNight * (w > 0. ? 0.34 : 0.14);                                                               // at night they shine a little
  gl_FragColor = vec4(tt_fog(o, vWP), 1.);
}`;
let GEO = null;
function geo() {
  if (GEO) return GEO; const P = [], N = [], K = [], I = [], push = (g, k) => { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, ix = g.index; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(...k(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i))); } if (ix) for (let i = 0; i < ix.count; i++) I.push(b + ix.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); };
  // along the back: z, height, half width, half height
  const S = [[-8.6, 0.2, 0.05, 0.05], [-7, 0.1, 0.14, 0.15], [-5.2, 0, 0.26, 0.28], [-3.4, 0, 0.42, 0.46], [-1.8, 0.05, 0.68, 0.76], [-0.2, 0.1, 0.78, 0.86], [1.2, 0.15, 0.72, 0.86], [2.3, 0.42, 0.44, 0.5], [3.3, 0.8, 0.34, 0.38], [4.3, 1.12, 0.32, 0.35], [5.0, 1.26, 0.46, 0.46], [5.7, 1.2, 0.36, 0.32], [6.5, 1.05, 0.2, 0.17], [6.7, 1.02, 0.04, 0.04]], M = 8;
  { const g = new THREE.BufferGeometry(), p = [], ix = []; for (const [z, y, rx, ry] of S) for (let j = 0; j <= M; j++) { const a = j / M * TAU; p.push(Math.cos(a) * rx, y + Math.sin(a) * ry, z); } for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); push(g, (x, y, z, nx, ny) => [clamp(ny * 0.5 + 0.5, 0, 1), 0, clamp((1 - z) / 9.6, 0, 1), 0]); }
  const puff = (x, y, z, r, s) => push(blobGeo(r, s, 1, 0.25, 0.9, 1.5).translate(x, y, z), () => [2, 0, clamp((1 - z) / 9.6, 0, 1), 0]), R = rng(8);
  for (let i = 0; i < 7; i++) { const u = i / 6; puff((R() - 0.5) * 0.3, 1.62 - u * 0.75, 4.7 - u * 3.2, 0.36 + Math.sin(u * PI) * 0.26, i); } for (const s of [1, -1]) puff(s * 0.5, -0.05, 1.7, 0.5, 20 + s); puff(0, -0.5, 1.6, 0.5, 22); for (let i = 0; i < 5; i++) puff((R() - 0.5) * 0.3, 0.2 + (R() - 0.5) * 0.3, -6.6 - i * 0.6, 0.42 - i * 0.04, 30 + i);
  for (const s of [1, -1]) { const g = new THREE.ConeGeometry(0.09, 1.7, 5); g.rotateX(-1.25); g.translate(s * 0.3, 1.86, 4.15); push(g, () => [3, 0, 0, 0]); }
  // a wing: front edge out to the wrist and back to the tip; the hem hangs in four soft bows between the fingers
  for (const s of [1, -1]) {
    const NU_ = 16, NV_ = 3, p = [], u_ = [], ix = [];
    for (let i = 0; i <= NU_; i++) { const u = i / NU_, x = 0.55 + u * 9.4, front = u < 0.4 ? 1.3 + Math.sin(u / 0.4 * PI / 2) * 1.0 : 2.3 - Math.pow((u - 0.4) / 0.6, 1.5) * 3.6, hem = u < 0.98 ? -2.3 + u * 0.9 + Math.abs(Math.sin(u * PI * 4)) * -0.0 + (1 - Math.abs(((u * 4) % 1) * 2 - 1)) * 0.75 : -1.3; for (let j = 0; j <= NV_; j++) { const v = j / NV_; p.push(s * x, 0.62 + Math.sin(v * PI) * 0.12, front + (Math.min(hem, front - 0.05) - front) * v); u_.push(s * Math.max(u, 0.02)); } }
    for (let i = 0; i < NU_; i++) for (let j = 0; j < NV_; j++) { const a = i * (NV_ + 1) + j, b = a + NV_ + 1; if (s > 0) ix.push(a, b, a + 1, a + 1, b, b + 1); else ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); let q = 0; push(g, () => [0.5, u_[q++], 0, 0]);
  }
  const g = GEO = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g;
}
const COATS_ = ['cirra', 'tuft', 'dawn', 'drizzle', 'aurora', 'thunder', 'dusk', 'silver', 'sunrise'];

// a closed round about a point: r wide, about y high, never lower than `over` metres above the ground
export function roundPath(height, cx, cz, r, y, over = 50, { n = 14, seed = 1, squash = 1, turn = 0, wave = 14, dir = 1 } = {}) {
  const R = rng(seed), out = []; for (let i = 0; i < n; i++) { const a = dir * i / n * TAU, k = r * (0.93 + R() * 0.14), u = Math.cos(a) * k, v = Math.sin(a) * k * squash, x = cx + u * Math.cos(turn) - v * Math.sin(turn), z = cz + u * Math.sin(turn) + v * Math.cos(turn); let g = -1e9; for (const [q, w] of [[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]]) g = Math.max(g, height(x + q, z + w)); out.push([x, Math.max(y + (R() - 0.5) * 2 * wave, g + over), z]); } return out;
}

export class Flock {
  // wings: [{pts: [[x, y, z], …] (a closed round), n, speed (m/s), at (0..1, where it starts), size}]
  constructor(app, scene, wings) {
    this.app = app; this.W = []; let n = 0; const R = rng(515);
    for (const w of wings) { const C = new THREE.CatmullRomCurve3(w.pts.map(p => new V(...p)), true, 'centripetal'); C.arcLengthDivisions = 400; const len = C.getLength(), W = { C, len, s: (w.at || 0) * len, speed: w.speed || 19, first: n, n: w.n }; this.W.push(W); n += w.n; }
    this.n = n; const g = geo().clone(), attr = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); g.setAttribute(k, a); return a; }; this.F = attr('iF', 4); this.F.setUsage(THREE.DynamicDrawUsage); const cols = ['iA', 'iB', 'iC', 'iD'].map(k => attr(k, 3)), c = new THREE.Color();
    this.D = []; for (const [k, W] of this.W.entries()) for (let i = 0; i < W.n; i++) {
      const j = W.first + i, row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, Q = COATS[COATS_[(j * 4 + k) % COATS_.length]]; [Q.back, Q.belly, Q.w0, Q.w1].forEach((h, q) => { c.set(h); cols[q].setXYZ(j, c.r, c.g, c.b); });
      this.D.push({ W, back: row * 17 + R() * 7, side: sd * (row * 13 + R() * 5) * (i ? 1 : 0), up: -row * 2.5 + R() * 6, ph: R() * TAU, k: 0.6, T: R() * 5, glide: false, size: (wings[k].size || 1) * (i ? 0.72 + R() * 0.4 : 1.15), w: R() * TAU, pos: new V(), dir: new V(0, 0, 1), roll: 0 });
    }
    const mat = this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: Object.assign({}, U, app.sky.cloudU), side: THREE.DoubleSide, toneMapped: false });
    this.m = new THREE.InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.visible = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.m); this.t = 0; this.callT = 6; this.a = new V(); this.b = new V(); this.r = new V(); this.o = new THREE.Object3D(); this.up = new V(0, 1, 0);
  }
  // a new round for wing k (at: where on it the first dragon is)
  route(k, pts, at = 0) { const W = this.W[k]; W.C = new THREE.CatmullRomCurve3(pts.map(p => new V(...p)), true, 'centripetal'); W.C.arcLengthDivisions = 400; W.len = W.C.getLength(); W.s = at * W.len; }
  // how far the nearest dragon of wing k is from p
  gap(k, p) { const W = this.W[k]; let b = 1e9; for (let i = W.first; i < W.first + W.n; i++) b = Math.min(b, this.D[i].pos.distanceTo(p)); return b; }
  lead(k) { return this.D[this.W[k].first]; }
  set on(v) { this.m.visible = !!v; } get on() { return this.m.visible; }
  // where wing k is on its round (0..1): films start them where they are wanted
  put(k, at) { const W = this.W[k]; W.s = at * W.len; }
  update(dt) {
    if (!this.m.visible) return; this.t += dt; const { a, b, r, o, up } = this, F = this.F.array; let i = 0;
    for (const W of this.W) W.s = (W.s + W.speed * dt) % W.len;
    for (const d of this.D) {
      const L = d.W.len, s = (d.W.s - d.back + L * 2) % L; d.W.C.getPointAt(s / L, a); d.W.C.getPointAt(((s + 6) % L) / L, b); b.sub(a).normalize(); r.crossVectors(up, b).normalize();
      const wob = Math.sin(this.t * 0.31 + d.w) * 3.4; a.addScaledVector(r, d.side + wob); a.y += d.up + Math.sin(this.t * 0.43 + d.w * 2) * 2.6;
      d.W.C.getPointAt(((s + 34) % L) / L, o.position); const turn = clamp(r.dot(o.position.sub(a).normalize()) * 1.5, -0.8, 0.8); d.roll = damp(d.roll, -turn, 1.5, dt);
      d.T -= dt; if (d.T <= 0) { d.glide = !d.glide; d.T = d.glide ? rand(3, 7) : rand(3, 6); } d.k = damp(d.k, d.glide && b.y < 0.12 ? 0.05 : 1, 2, dt); d.ph += dt * (2.3 + d.k * 2.2) / Math.sqrt(d.size);
      d.pos.copy(a); d.dir.copy(b); o.position.copy(a); o.up.copy(up); o.lookAt(a.x + b.x, a.y + b.y * 0.8, a.z + b.z); o.rotateZ(d.roll); o.scale.setScalar(d.hide ? 0.0001 : d.size); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); F[i * 4] = d.ph % TAU; F[i * 4 + 1] = d.k; F[i * 4 + 2] = 0.16; F[i * 4 + 3] = d.w; i++;
    }
    this.m.instanceMatrix.needsUpdate = true; this.F.needsUpdate = true;
    // now and then one of them calls, far away
    this.callT -= dt; if (this.callT <= 0) { this.callT = rand(9, 22); const d = this.D[Math.floor(Math.random() * this.D.length)], q = this.app.player.pos.distanceTo(d.pos); if (q < 620) this.app.bus.emit('dragonVoice', { id: Math.random() < 0.3 ? 'song' : 'joy', at: d.pos, vol: clamp(1.1 - q / 620, 0.12, 0.7), pitch: rand(-5, 5) }); }
  }
}
