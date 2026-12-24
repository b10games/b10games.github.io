// Paper lanterns for Lantern Night. Lantern: one of them, in somebody's hands (dark or lit, sometimes with a word written
// on it, and one of them with a blue ribbon). LanternSky: all the others when they have been let go, hundreds of them:
// every one rises, drifts and sways on its own, all worked out on the graphics card.
import { THREE, U, GLSL_COMMON, TAU, clamp, rand } from '../core/engine.js';
import { RibbonEnds } from '../actors/ribbonwear.js';

const V = THREE.Vector3;
// what they are made of: the colours of the paper
export const PAPER = ['#ffa040', '#ff8a4a', '#ffc255', '#ff9a3a', '#ffb648', '#ff7a5a', '#ffd06a', '#ff86a8', '#9fe06a', '#74d8ff'];
const PROFILE = [[0.135, -0.24], [0.175, -0.17], [0.205, -0.07], [0.218, 0.05], [0.205, 0.15], [0.165, 0.225], [0.095, 0.27], [0, 0.285]];
export const MOUTH = -0.24, BELLY = 0.02;

// (part: 0 paper, 1 wood, 2 the wax, 3 the flame)
function build(seg) {
  const list = [], add = (g, part) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.setAttribute('part', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(part), 1)); list.push(q); };
  add(new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), seg), 0);
  if (seg > 12) { add(new THREE.TorusGeometry(0.137, 0.011, 6, 26).rotateX(Math.PI / 2).translate(0, MOUTH, 0), 1); for (const a of [0, Math.PI / 2]) add(new THREE.BoxGeometry(0.27, 0.007, 0.012).rotateY(a).translate(0, MOUTH, 0), 1); add(new THREE.CylinderGeometry(0.034, 0.038, 0.05, 12).translate(0, MOUTH + 0.028, 0), 2); }
  add(new THREE.SphereGeometry(1, seg > 12 ? 10 : 5, seg > 12 ? 8 : 4).scale(0.024, 0.055, 0.024).translate(0, MOUTH + 0.105, 0), 3);
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); let o = 0; const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), part: new Float32Array(n) };
  for (const g of list) { A.position.set(g.attributes.position.array, o * 3); A.normal.set(g.attributes.normal.array, o * 3); A.part.set(g.attributes.part.array, o); o += g.attributes.position.count; g.dispose(); }
  out.setAttribute('position', new THREE.BufferAttribute(A.position, 3)); out.setAttribute('normal', new THREE.BufferAttribute(A.normal, 3)); out.setAttribute('part', new THREE.BufferAttribute(A.part, 1)); return out;
}
let GEO = null; const heldGeo = () => GEO || (GEO = build(24));

const HEAD = `attribute float part; varying float vPart; varying vec3 vL; varying vec3 vN; varying vec3 vWP; varying vec3 vCol; varying float vLit; varying float vPh; varying float vFar;\n${GLSL_COMMON}`;
const FRAG = `varying float vPart; varying vec3 vL; varying vec3 vN; varying vec3 vWP; varying vec3 vCol; varying float vLit; varying float vPh; varying float vFar; uniform float uOld;
${GLSL_COMMON}
void main(){
  vec3 N = normalize(vN), v = normalize(cameraPosition - vWP); if (dot(N, v) < 0.) N = -N; float f = max(0., dot(N, v)), h = clamp((vL.y + .24) / .525, 0., 1.), t = uTime + vPh * 9.;
  float fl = 1. + sin(t * 8.3) * .05 + sin(t * 13.7 + 1.) * .04 + sin(t * 3.1) * .05, sun = max(0., dot(N, uSunDir) * .6 + .4);
  vec3 Lp = uLamp.xyz - vWP; float lr = length(Lp) + .001, la = uLamp.w > .01 ? max(0., 1. - lr / uLamp.w) : 0.; la = la * la / (1. + .22 * lr * lr);
  vec3 amb = uSunCol * .3 * sun + uFogCol * .42 + uLampCol * la * (.25 + .5 * max(0., dot(N, Lp / lr))), c;
  if (uOld > .5 && vPart > 2.5) discard;      // (its candle is long gone. If it glows, then it is the sun behind it)
  if (vPart > 2.5) c = mix(vec3(.12, .09, .07) * (amb + .1), vec3(4.6, 2.7, 1.) * fl, vLit);
  else if (vPart > 1.5) c = mix(vec3(.85, .76, .6) * amb, vec3(2.0, 1.2, .5) * fl, vLit);
  else if (vPart > .5) c = vec3(.33, .2, .1) * (amb + vLit * vec3(1.1, .6, .22));
  else {
    // thin paper on a few thin rings of bamboo: brightest beside the flame, darker towards the top, and where you look along it
    float ring = smoothstep(.36, .47, abs(fract(h * 5.2 + .15) - .5)), a = atan(vL.x, vL.z), fibre = tt_noise(vec2(a * 9., vL.y * 46.)) * .5 + tt_noise(vec2(a * 3., vL.y * 11.) + 4.) * .5;
    vec3 hot = mix(vCol, vec3(1., .66, .24), .66 * (1. - vFar * .7) * exp(-pow((h - .24) * 3.1, 2.)));
    vec3 lit = hot * (1.08 * exp(-pow((h - .24) * 1.75, 2.)) + .24 + vFar * .5) * (.66 + .34 * f) * fl * (.9 + fibre * .2) * (1. - ring * .22);
    vec3 pap = mix(vCol, vec3(1., .93, .8), .55); pap = mix(pap, vec3(.78, .69, .55) * (.72 + fibre * .5), uOld);
    // (one that has burnt out long ago: brown round its mouth, a little torn)
    pap *= 1. - uOld * .75 * smoothstep(.34, .0, h + (fibre - .5) * .3); vec3 off = pap * amb * (1. - ring * .3) * (.92 + fibre * .16);
    if (uOld > .5 && h < .09 && fibre > .56) discard;
    c = mix(off, lit, vLit);
  }
  gl_FragColor = vec4(tt_fog(c, vWP), 1.); }`;

// how a child writes (a letter: how wide it is, and its strokes; the line is at 0 and up is minus)
const HAND = { g: [0.46, 'M.42 -.5C.2 -.68 .0 -.45 .04 -.2C.1 .05 .38 .02 .43 -.25', 'M.43 -.56C.46 -.1 .5 .3 .28 .38C.12 .42 .04 .32 .05 .24'], d: [0.5, 'M.42 -.46C.24 -.66 .0 -.5 .03 -.2C.08 .06 .34 .04 .43 -.22', 'M.46 -1.02C.43 -.6 .44 -.2 .52 .0'], b: [0.48, 'M.05 -1.0C.02 -.6 .03 -.3 .05 -.02', 'M.05 -.3C.12 -.62 .46 -.62 .47 -.3C.46 .04 .16 .06 .05 -.16'], y: [0.46, 'M.04 -.58C.06 -.3 .14 -.18 .26 -.2C.36 -.22 .42 -.4 .43 -.58', 'M.43 -.58C.42 -.1 .42 .2 .3 .34C.2 .44 .06 .36 .05 .26'], h: [0.5, 'M.02 -1C-.02 -.6 .03 -.3 .02 0', 'M.03 -.36C.16 -.66 .44 -.66 .46 -.36C.47 -.2 .46 -.1 .5 0'], e: [0.46, 'M.03 -.31C.2 -.29 .34 -.32 .45 -.37C.43 -.62 .2 -.64 .08 -.46C-.06 -.22 .06 .02 .24 .01C.34 .01 .42 -.05 .47 -.12'], l: [0.2, 'M.08 -1.02C.03 -.7 .02 -.4 .05 -.14C.06 -.02 .13 .01 .22 -.04'], o: [0.5, 'M.27 -.6C.04 -.62 -.05 -.36 .03 -.16C.1 .05 .38 .05 .46 -.18C.54 -.42 .42 -.62 .2 -.58'], k: [0.46, 'M.03 -1C.0 -.6 .03 -.3 .02 0', 'M.42 -.6C.3 -.46 .16 -.36 .05 -.3C.2 -.24 .34 -.12 .46 0'],
  // (and what those draw who would rather not write: a heart, a star, a fish, a leaf, a kite, an acorn, a hammer, a bowl, a face, a tune, a feather, a mill, the Tree, a cat, an ear of wheat, and seven names)
  '1': [0.9, 'M.45 -.05C.1 -.35 -.05 -.55 .05 -.78C.15 -.98 .38 -.95 .45 -.7C.52 -.95 .75 -.98 .85 -.78C.95 -.55 .8 -.35 .45 -.05'], '2': [0.9, 'M.45 -1L.68 -.02L.0 -.62L.9 -.6L.2 -.04L.45 -1'], '3': [1.05, 'M.0 -.45C.2 -.85 .6 -.8 .78 -.45C.6 -.1 .2 -.08 .0 -.45', 'M.76 -.45L1.05 -.74L1.0 -.16L.76 -.45', 'M.24 -.52L.25 -.5'], '4': [0.85, 'M.1 -.08C.02 -.55 .3 -.92 .8 -.96C.84 -.5 .58 -.12 .1 -.08', 'M.0 .04L.56 -.68'],
  '5': [0.8, 'M.4 -1L.76 -.64L.4 -.2L.04 -.64L.4 -1L.4 -.2', 'M.04 -.64L.76 -.64', 'M.4 -.2C.55 -.12 .28 -.04 .44 .08'], '6': [0.8, 'M.08 -.6C.12 -.95 .68 -.95 .72 -.6C.5 -.52 .3 -.52 .08 -.6', 'M.14 -.55C.14 -.25 .3 -.08 .4 .0C.5 -.08 .66 -.25 .66 -.55', 'M.4 -.86L.43 -1.02'], '7': [0.8, 'M.08 -.94L.72 -.94L.72 -.66L.08 -.66L.08 -.94', 'M.4 -.64L.41 .02'], '8': [0.9, 'M.04 -.5L.86 -.5C.83 -.14 .66 .0 .45 .0C.24 .0 .07 -.14 .04 -.5', 'M.3 -.62C.2 -.74 .4 -.84 .3 -.98', 'M.6 -.62C.5 -.74 .7 -.84 .6 -.98'],
  '9': [0.9, 'M.45 -.96C.15 -.96 .0 -.75 .0 -.5C.0 -.2 .2 -.02 .45 -.02C.72 -.02 .9 -.2 .9 -.5C.9 -.75 .74 -.96 .45 -.96', 'M.3 -.66L.3 -.54', 'M.6 -.66L.6 -.54', 'M.22 -.36C.34 -.18 .56 -.18 .68 -.36'], n: [0.8, 'M.24 -.16C.06 -.26 -.04 -.02 .1 .02C.24 .04 .27 -.08 .24 -.2L.3 -.94L.74 -1L.7 -.24', 'M.7 -.24C.52 -.34 .42 -.1 .56 -.06C.7 -.04 .73 -.14 .7 -.28'], f: [0.85, 'M.0 .04C.2 -.36 .5 -.74 .82 -1C.92 -.68 .62 -.26 .18 -.18', 'M.36 -.44L.66 -.5', 'M.25 -.3L.5 -.32'], m: [0.9, 'M.45 -.5L.18 -.96L.42 -1.0L.45 -.5L.92 -.76L.94 -.52L.45 -.5L.72 -.04L.48 -.0L.45 -.5L-.02 -.24L-.04 -.48L.45 -.5'],
  t: [0.9, 'M.36 .02C.42 -.16 .4 -.3 .4 -.46', 'M.56 .02C.5 -.16 .52 -.3 .52 -.46', 'M.14 -.46C-.1 -.6 .06 -.92 .28 -.84C.36 -1.06 .68 -1.02 .7 -.82C.96 -.84 .96 -.5 .74 -.46C.56 -.38 .32 -.38 .14 -.46'], c: [0.85, 'M.06 -.96L.24 -.76L.6 -.76L.78 -.96L.8 -.4C.76 -.1 .1 -.1 .05 -.4L.06 -.96', 'M.28 -.54L.29 -.48', 'M.56 -.54L.57 -.48', 'M.36 -.32L.43 -.27L.5 -.32'], w: [0.6, 'M.3 .02C.28 -.4 .32 -.7 .3 -1', 'M.3 -.34C.1 -.38 .04 -.5 .06 -.62', 'M.3 -.34C.5 -.38 .56 -.5 .54 -.62', 'M.3 -.62C.1 -.66 .06 -.76 .08 -.88', 'M.3 -.62C.5 -.66 .54 -.76 .52 -.88'],
  s: [0.95, 'M.02 -1L.9 -1.01', 'M.0 -.84L.76 -.85', 'M.03 -.67L.93 -.68', 'M.0 -.5L.7 -.51', 'M.02 -.33L.88 -.34', 'M.01 -.16L.8 -.17', 'M.02 .01L.62 .0'] };

// ---------- one that somebody holds ----------
const HV = `${HEAD}\nuniform vec3 uCol; uniform float uLit, uPh; void main(){ vPart = part; vL = position; vCol = uCol; vLit = uLit; vPh = uPh; vFar = 0.; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
export class Lantern {
  constructor({ color = PAPER[0], word = '', ink = '#20306e', ribbon = false, old = 0, size = 1 } = {}) {
    this.root = new THREE.Group(); this.root.scale.setScalar(size); this.k = 0; this.want = 0;
    const m = this.mat = new THREE.ShaderMaterial({ vertexShader: HV, fragmentShader: FRAG, uniforms: Object.assign({}, U, { uCol: { value: new THREE.Color(color) }, uLit: { value: 0 }, uPh: { value: Math.random() }, uOld: { value: old } }), side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(heldGeo(), m); this.mesh.castShadow = true; this.root.add(this.mesh); if (word) this.write(word, ink); if (ribbon) this.ribbon = new RibbonEnds(this.root, [{ p: [0.03, MOUTH, 0.137], out: [0.5, -0.4, 1], len: 0.46, w: 0.05 }, { p: [-0.02, MOUTH, 0.139], out: [-0.45, -0.5, 1], len: 0.34, w: 0.05 }]);
  }
  // a word on the paper, in somebody's own hand
  write(word, ink) {
    const W = 512, H = 200, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = ink;
    const L = [...word].map(q => HAND[q]).filter(Boolean), wide = L.reduce((a, q) => a + q[0] + 0.2, -0.2), S = Math.min(118, 380 / wide), all = wide * S; c.translate((W - all) / 2, H / 2 + S * 0.48); c.rotate(-0.05); let x = 0;
    L.forEach((q, i) => { c.save(); c.translate(x, Math.sin(i * 2.3 + 1) * 7); c.rotate(Math.sin(i * 1.7) * 0.06); c.scale(S, S); c.lineWidth = 0.118 + Math.sin(i * 3.1) * 0.012; for (const d of q.slice(1)) c.stroke(new Path2D(d)); c.restore(); x += (q[0] + 0.2) * S; });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const A = 1.86, y0 = -0.085, y1 = 0.125, n = 20, R = (y) => { let i = 0; while (i < PROFILE.length - 2 && PROFILE[i + 1][1] < y) i++; const [a, b] = [PROFILE[i], PROFILE[i + 1]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + 0.0035; }, P = [], T = [], I = [];
    for (let j = 0; j <= 5; j++) for (let i = 0; i <= n; i++) { const u = i / n, y = y0 + (y1 - y0) * j / 5, a = (u - 0.5) * A, r = R(y); P.push(Math.sin(a) * r, y, Math.cos(a) * r); T.push(u, j / 5); if (i < n && j < 5) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); this.word = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 })); this.word.renderOrder = 2; this.root.add(this.word); return this;
  }
  // (at once, or as a flame that catches)
  light(on = 1, now = false) { this.want = on; if (now) this.k = on; return this; }
  update(dt) { this.k += (this.want - this.k) * (1 - Math.exp(-4.5 * dt)); this.mat.uniforms.uLit.value = this.k; if (this.ribbon) this.ribbon.update(dt); }
  dispose() { this.root.removeFromParent(); this.mat.dispose(); if (this.word) { this.word.material.map.dispose(); this.word.material.dispose(); this.word.geometry.dispose(); } if (this.ribbon) this.ribbon.dispose(); }
}

// ---------- and all the others, up in the air ----------
// aS: where it starts and when; aV: how fast it climbs, its own number, how big, how much the wind takes it
const SV = `${HEAD}\nattribute vec4 aS; attribute vec4 aV; attribute vec3 aC; uniform float uT, uLife, uMin, uK; uniform vec2 uDrift;
void main(){
  float tc = uT - aS.w, n = floor(tc / uLife), t = tc - n * uLife, life = uLife; if (n > .5) { t -= tt_hash(vec2(aV.y * 91.7, n * 3.3)) * uLife * .4; life = uLife * .6; }
  float k = smoothstep(0., .35, t) * (1. - smoothstep(life - 16., life, t)) * step(0., tc) * uK;
  float up = aV.x * (t - (1. - exp(-t * .8)) / .8), go = t * t / (t + 16.), ph = aV.y * 40.; vec2 sw = vec2(sin(t * .43 + ph), cos(t * .37 + ph * 1.7)) * min(1., t / 9.) * 1.5;
  vec3 p = aS.xyz + vec3(uDrift.x * go * aV.w + sw.x, up, uDrift.y * go * aV.w + sw.y); float d = length(cameraPosition - p), s = k * max(aV.z, d * uMin);
  // (it rocks a little on its way)
  float a = sin(t * .9 + ph) * .13, b = cos(t * .7 + ph * 1.3) * .13; vec3 q = position, m = normal; q.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xy; q.zy = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.zy; m.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * m.xy;
  vPart = part; vL = position; vN = m; vPh = aV.y; vFar = smoothstep(40., 260., d); vCol = aC * (1. + vFar * .75); vLit = k > 0. ? min(1., k * 1.4) : 0.; vWP = p + q * s; gl_Position = projectionMatrix * viewMatrix * vec4(vWP, 1.); if (k <= 0.) gl_Position = vec4(2., 2., 2., 1.);
}`;
const _c = new THREE.Color();
export class LanternSky {
  // n: how many; drift: where the wind takes them (metres a second)
  constructor(scene, n, { drift = [-0.55, -1.7], life = 170 } = {}) {
    this.n = n; this.t = -1e9; this.on = false; const g = this.g = new THREE.InstancedBufferGeometry(), b = build(10); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]);
    this.S = new Float32Array(n * 4); this.W = new Float32Array(n * 4); this.C = new Float32Array(n * 3); for (const [k, a, s] of [['aS', this.S, 4], ['aV', this.W, 4], ['aC', this.C, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: SV, fragmentShader: FRAG, uniforms: Object.assign({}, U, { uT: { value: -1 }, uLife: { value: life }, uMin: { value: 0.0076 }, uK: { value: 1 }, uDrift: { value: new THREE.Vector2(...drift) }, uOld: { value: 0 } }), side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh); this.count = 0;
  }
  // one more of them: it is let go at (x, y, z), t0 seconds after the first
  add(x, y, z, t0 = 0, o = {}) {
    if (this.count >= this.n) return -1; const i = this.count++; this.S.set([x, y, z, t0], i * 4); this.W.set([o.speed ?? rand(1.7, 2.9), Math.random(), o.size ?? rand(0.85, 1.15), o.wind ?? rand(0.6, 1.25)], i * 4); _c.set(o.color || PAPER[Math.floor(Math.pow(Math.random(), 1.5) * PAPER.length)]); this.C.set([_c.r, _c.g, _c.b], i * 3); return i;
  }
  // now
  go(t = 0) { this.t = t; this.on = true; this.mesh.visible = true; this.g.instanceCount = this.count; for (const k of ['aS', 'aV', 'aC']) this.g.attributes[k].needsUpdate = true; }
  // (k: 1 all of them, 0 gone)
  update(dt, k = 1) { if (!this.on) return; this.t += dt; this.mat.uniforms.uT.value = this.t; this.mat.uniforms.uK.value = k; this.mesh.visible = k > 0.01; }
  // where number i is now (the same sum as above, for the first flight)
  at(i, out = new V(), t = this.t) { const S = this.S, W = this.W, j = i * 4; t = Math.max(0, t - S[j + 3]); const go = t * t / (t + 16), ph = W[j + 1] * 40, d = this.mat.uniforms.uDrift.value, m = Math.min(1, t / 9) * 1.5; return out.set(S[j] + d.x * go * W[j + 3] + Math.sin(t * 0.43 + ph) * m, S[j + 1] + W[j] * (t - (1 - Math.exp(-t * 0.8)) / 0.8), S[j + 2] + d.y * go * W[j + 3] + Math.cos(t * 0.37 + ph * 1.7) * m); }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}
