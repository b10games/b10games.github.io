// The Mayor of Old Glimmer: a catfish as long as a barn door is wide, and very aware of it. He has been in office for
// nearly four hundred years, because nobody else stayed. Heavy brows of white weed, a moustache he can steer, a chain of
// office with five empty settings, and a soft wet hat in which the town clerk lives (Pinch, a crab: he does the minutes).
// The skin is one smooth surface that bends along the spine in the shader; the mouth is a real mouth that opens; the
// whiskers are threads that follow behind. The game steers the body through `a`. +Z is forward, the origin is his middle.
import { THREE, U, worldMat, glowMat, tubeGeo, blobGeo, merge, tint, place, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const V = THREE.Vector3, PI = Math.PI, Y = new V(0, 1, 0);
const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _x = new V(), _n = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), _e = new THREE.Euler();

// along him: [z, half as wide, top, the line of the mouth, bottom]
const S = [[2.34, 0.03, -0.03, -0.07, -0.12], [2.29, 0.42, 0.08, -0.07, -0.24], [2.14, 0.72, 0.19, -0.07, -0.37], [1.88, 0.96, 0.33, -0.07, -0.5], [1.5, 1.12, 0.5, -0.07, -0.64], [1.0, 1.2, 0.7, -0.08, -0.8], [0.4, 1.2, 0.88, -0.1, -0.99], [-0.35, 1.1, 0.96, -0.1, -1.1], [-1.2, 0.9, 0.9, -0.06, -1.0], [-2.1, 0.62, 0.72, 0.0, -0.7], [-3.0, 0.37, 0.53, 0.06, -0.42], [-3.8, 0.2, 0.41, 0.08, -0.25], [-4.45, 0.1, 0.33, 0.08, -0.17], [-4.7, 0.03, 0.2, 0.08, -0.04]];
const HINGE = [0.92, -0.08], Z0 = 0.0, LEN = 5.7;
function row(u, out) {
  const f = clamp(u, 0, 1) * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), t = f - i, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)];
  for (let k = 0; k < 5; k++) out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return out;
}
const _r = [0, 0, 0, 0, 0];
const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// a point of the skin: u along him, an = 0 his left side (+x), PI/2 the back, PI his right side, 3PI/2 the belly. fat: outwards
function skinAt(u, an, out, fat = 0) {
  const [z, w, top, mid, bot] = row(u, _r), c = pw(Math.cos(an), 0.82), s = pw(Math.sin(an), 0.86);
  return out.set((Math.max(0.01, w) + fat) * c, mid + (s >= 0 ? (top - mid + fat) : (mid - bot + fat)) * s, z);
}
// where on the row of shapes a given z lies
const uOfZ = (z) => { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (row(m, _r)[0] > z) a = m; else b = m; } return (a + b) / 2; };

// ---------- the skin ----------
// kd: [what (0 skin, 1 fin, 2 lip, 3 inside the mouth), how high on the body (-1 … 1) or how far out on the fin, how much it belongs to the jaw, how much it flutters]
const BEND = /* glsl */`
uniform vec4 mB; uniform vec4 mC; attribute vec4 kd; varying vec4 vKd; varying vec3 vOb;
float mYaw(float q) { return q * mB.x + mB.y * (.16 + q) * sin(mB.z - q * 3.5); }
void mSpine(float z, out vec3 c, out vec3 r, out vec3 u, out vec3 f) {
  float d = max(0., ${Z0.toFixed(2)} - z), q = d / ${LEN.toFixed(2)}, h = d / 6.; c = vec3(0., 0., max(z, ${Z0.toFixed(2)}));
  for (int i = 0; i < 6; i++) { float s = (float(i) + .5) / 6. * q, th = mYaw(s) - mYaw(0.), ph = s * mB.w; c -= h * vec3(sin(th) * cos(ph), sin(ph), cos(th) * cos(ph)); }
  float th = mYaw(q) - mYaw(0.), ph = q * mB.w; r = vec3(cos(th), 0., -sin(th)); f = vec3(sin(th) * cos(ph), sin(ph), cos(th) * cos(ph)); u = cross(f, r);
}
vec3 mJaw(vec3 p, float k) { float a = mC.x * k, y = p.y - ${HINGE[1].toFixed(2)}, z = p.z - ${HINGE[0].toFixed(2)}; return vec3(p.x, ${HINGE[1].toFixed(2)} + y * cos(a) - z * sin(a), ${HINGE[0].toFixed(2)} + y * sin(a) + z * cos(a)); }
`;
function skinMat(bend) {
  const m = worldMat({ wrap: 0.45, rim: 1.0, double: true }), base = m.onBeforeCompile;
  const u = m.userData.u = { mB: { value: new THREE.Vector4(0, 0.1, 0, 0) }, mC: { value: new THREE.Vector4(0, 0, 0, 0) }, cB: { value: new THREE.Color('#46583f') }, cF: { value: new THREE.Color('#7f8f58') }, cC: { value: new THREE.Color('#f0e3bb') }, cD: { value: new THREE.Color('#2c3a30') }, cL: { value: new THREE.Color('#d9a184') }, cM: { value: new THREE.Color('#7a2436') }, cN: { value: new THREE.Color('#c9b06a') } };
  m.customProgramCacheKey = () => 'mayor|' + (bend ? 1 : 0);
  m.onBeforeCompile = (sh) => {
    base(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = BEND + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 mc, mr, mu, mf; ${bend ? 'mSpine(position.z, mc, mr, mu, mf); if (kd.z > 0.) { float ja = mC.x * kd.z; objectNormal = vec3(objectNormal.x, objectNormal.y * cos(ja) - objectNormal.z * sin(ja), objectNormal.y * sin(ja) + objectNormal.z * cos(ja)); } objectNormal = mr * objectNormal.x + mu * objectNormal.y + mf * objectNormal.z;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vKd = kd; vOb = position; transformed.x += kd.w * (sin(mC.y * 2.6 + position.z * 3.1 + position.y * 2.) * .075 + sin(mC.y * 4.3 - position.z * 5.) * .03);
      ${bend ? 'if (kd.x < 1.) { float bl = (1. - smoothstep(-.2, 1.4, abs(position.z + .3))) * (1. - smoothstep(-.5, 0., position.y)); transformed.xy *= 1. + bl * mC.z; } if (kd.z > 0.) transformed = mJaw(transformed, kd.z); if (position.z < 0.) transformed = mc + mr * transformed.x + mu * transformed.y;' : ''}`);
    sh.fragmentShader = 'uniform vec3 cB; uniform vec3 cF; uniform vec3 cC; uniform vec3 cD; uniform vec3 cL; uniform vec3 cM; uniform vec3 cN; varying vec4 vKd; varying vec3 vOb; float mWet = 1.;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if (vKd.x > 2.5) outgoingLight = cM * (.3 + .25 * tt_noise(vOb.xz * 5.)) * (.5 + .5 * smoothstep(.9, 2.2, vOb.z)) * (.55 + .45 * (1. - uNight));\n#include <opaque_fragment>').replace('#include <color_fragment>', `#include <color_fragment>
      { float v = vKd.y, n = tt_noise(vOb.zx * 1.7 + 3.), n2 = tt_noise(vOb.zy * 4.6 + 11.), n3 = tt_noise(vOb.xz * 13.); vec3 c;
        if (vKd.x < .5) {
          float e = v + (n - .5) * .55 + (n2 - .5) * .22; c = mix(cC, cF, smoothstep(-.42, -.02, e)); c = mix(c, cB, smoothstep(.1, .8, e));
          float bl = smoothstep(.56, .66, tt_noise(vOb.zx * 2.3 + vOb.y * 1.3 + 20.) * .7 + n2 * .3) * smoothstep(-.12, .3, e); c = mix(c, cD, bl * .55);
          float sp = smoothstep(.74, .8, n3) * smoothstep(-.3, .1, e); c = mix(c, cN, sp * .35);
          c = mix(c, cL, (1. - smoothstep(.0, .34, length((vOb - vec3(sign(vOb.x) * 1.0, .1, 1.45)) * vec3(.8, 1.1, .8)))) * .34);
          c *= .9 + .2 * n2;
        } else if (vKd.x < 1.5) { float ray = .5 + .5 * cos(vOb.z * 30. + vOb.y * 9.); c = mix(cB, cF, smoothstep(0., .7, vKd.y)); c = mix(c, cN, smoothstep(.72, 1., vKd.y) * .7); c *= .8 + .28 * ray; }
        else if (vKd.x < 2.5) { c = mix(cL, cC, .35 + .25 * n2); }
        else { c = cM * (.7 + .5 * n2); mWet = .5; }
        diffuseColor.rgb = c; }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 vd = normalize(vViewPosition), sd = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); float fr = 1. - abs(dot(normal, vd)); float sp = pow(max(0., dot(normal, normalize(sd + vd))), 46.);
        totalEmissiveRadiance += (vec3(.42, .72, .7) * pow(fr, 2.6) * .24 + uSunCol * sp * .4 * (1. - uNight * .6)) * mWet + diffuseColor.rgb * (.06 + uNight * .16); }`);
  };
  return m;
}
// gold that has been polished every morning for three hundred and eighty-four years
function goldMat() {
  const m = worldMat({ vc: true, wrap: 0.35, rim: 0.8 }), base = m.onBeforeCompile; m.customProgramCacheKey = () => 'mayor|gold';
  m.onBeforeCompile = (sh) => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 vd = normalize(vViewPosition), sd = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz), rf = reflect(-vd, normal); float sp = pow(max(0., dot(normal, normalize(sd + vd))), 24.), up = smoothstep(-.1, .9, rf.y), ba = smoothstep(.35, .5, rf.y) - smoothstep(.62, .8, rf.y);
        totalEmissiveRadiance += diffuseColor.rgb * (.1 + up * .38 + ba * .4) + vec3(1., .86, .55) * sp * .7; }`); };
  return m;
}
const dress = (g, kd) => { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 4), p = g.attributes.position; for (let i = 0; i < n; i++) a.set(typeof kd === 'function' ? kd(_a.fromBufferAttribute(p, i)) : kd, i * 4); const r = new THREE.BufferGeometry(); r.setAttribute('position', g.attributes.position); r.setAttribute('normal', g.attributes.normal); r.setAttribute('kd', new THREE.BufferAttribute(a, 4)); return r; };
const joinKd = (L) => { let n = 0; for (const g of L) n += g.attributes.position.count; const r = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['kd', 4]]) { const a = new Float32Array(n * s); let o = 0; for (const g of L) { a.set(g.attributes[k].array, o * s); o += g.attributes.position.count; } r.setAttribute(k, new THREE.BufferAttribute(a, s)); } return r; };

function buildSkin() {
  const L = [], N = 56, M = 20, uH = uOfZ(HINGE[0]);
  // the upper half and the lower half; where they meet in front is the mouth
  for (const lower of [0, 1]) {
    const pos = [], nor = [], kd = [], ix = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const u = Math.pow(i / N, 0.9), an = (lower ? PI : 0) + j / M * PI; skinAt(u, an, _a); pos.push(_a.x, _a.y, _a.z);
      const e = 0.004; skinAt(Math.min(1, u + e), an, _b); skinAt(Math.max(0, u - e), an, _c); _b.sub(_c); skinAt(u, an + 0.02, _c); skinAt(u, an - 0.02, _d); _c.sub(_d); _n.crossVectors(_c, _b).normalize(); if (_n.x * _a.x + _n.y * (_a.y - (_r[3] || 0)) < 0 && i > 2) _n.negate(); if (i <= 1) _n.set(0, lower ? -0.35 : 0.35, 1).normalize(); nor.push(_n.x, _n.y, _n.z);
      const w = lower ? smooth(HINGE[0] - 0.55, HINGE[0] + 0.25, _a.z) : 0, hv = Math.sin(an);
      kd.push(0, hv, w, 0); if (i < N && j < M) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('kd', new THREE.Float32BufferAttribute(kd, 4)); g.setIndex(ix); L.push(g.toNonIndexed());
    // inside: the roof of the mouth, and its floor
    const ip = [], ii = [], ik = [], A = 14, B = 12; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = lerp(0.006, uH, i / A), t = j / B * 2 - 1; row(u, _r); const [z, w, , mid] = _r; ip.push(t * Math.max(0.01, w - 0.05), mid + (lower ? -1 : 1) * (0.012 + (1 - t * t) * 0.1 * smooth(0, 0.3, i / A)), z - 0.03); ik.push(3, 0, lower ? smooth(HINGE[0] - 0.55, HINGE[0] + 0.25, z) : 0, 0); if (i < A && j < B) { const a = i * (B + 1) + j, b = a + B + 1; ii.push(a, a + 1, b, b, a + 1, b + 1); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ip, 3)); q.setIndex(ii); q.computeVertexNormals(); q.setAttribute('kd', new THREE.Float32BufferAttribute(ik, 4)); L.push(q.toNonIndexed());
    // the lips
    const lip = []; for (let i = 0; i <= 34; i++) { const t = i / 34 * 2 - 1, k = Math.abs(t), u = lerp(0.0, uH * 1.02, Math.pow(k, 1.25)); row(u, _r); const x = Math.sign(t) * Math.max(0, _r[1]) * (k < 0.02 ? 0 : 1); lip.push([x * 1.0, _r[3] + (lower ? -0.05 : 0.035) + k * k * k * (lower ? 0.03 : -0.02), _r[0] + 0.012, (lower ? 0.078 : 0.066) * (1 - Math.pow(k, 6) * 0.75)]); }
    L.push(dress(tubeGeo(lip, 9, true), p => [2, 0, lower ? smooth(HINGE[0] - 0.55, HINGE[0] + 0.25, p.z) : 0, 0]));
  }
  // fins that belong to the body: [the line of its root, the line of its edge] as functions of 0..1
  const fin = (n, m, f, flut = 1) => { const pos = [], kd = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = f(i / n, j / m); pos.push(p[0] || 0, p[1], p[2]); kd.push(1, j / m, 0, flut * Math.pow(j / m, 1.4)); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('kd', new THREE.Float32BufferAttribute(kd, 4)); return g.toNonIndexed(); };
  const top = (z) => { row(uOfZ(z), _r); return _r[2]; }, bot = (z) => { row(uOfZ(z), _r); return _r[4]; };
  // on the back: a short proud one, like a sail
  L.push(fin(10, 6, (a, b) => { const z = lerp(-0.25, -1.25, a), h = Math.sin(Math.pow(a, 0.55) * PI) * 0.86 + 0.02; return [0, top(z) - 0.05 + h * b, z - b * 0.55 - a * b * 0.2]; }));
  // a small soft one further back, the long one under the tail, and the tail itself
  L.push(fin(6, 4, (a, b) => { const z = lerp(-2.7, -3.35, a), h = Math.sin(Math.pow(a, 0.6) * PI) * 0.3 + 0.01; return [0, top(z) - 0.03 + h * b, z - b * 0.28]; }, 0.7));
  L.push(fin(26, 5, (a, b) => { const z = lerp(-1.35, -4.3, a), h = Math.sin(Math.pow(a, 0.7) * PI) * 0.62 + 0.05 + Math.sin(a * 40) * 0.02; return [0, bot(z) + 0.05 - h * b, z - b * 0.34]; }, 1.2));
  L.push(fin(18, 8, (a, b) => { const an = lerp(-1.25, 1.25, a), R = 1.42 * (0.86 + 0.14 * Math.cos(an * 2.2)) + Math.sin(a * 52) * 0.025, r = b * R; return [0, 0.08 + Math.sin(an) * (0.16 + r), -4.4 - Math.cos(an) * r]; }, 1.3));
  return joinKd(L);
}

export class MayorModel {
  constructor({ seed = 3 } = {}) {
    this.t = 0; this.blinkT = 3; this.blink = 0; this.ph = 0; const R = rng(seed * 577 + 5);
    const root = this.root = new THREE.Group(), B = this.hull = new THREE.Group(); root.add(B);
    const M = this.mats = { skin: skinMat(true), fin: skinMat(false), gold: goldMat(), soft: worldMat({ vc: true, wrap: 0.7, rim: 0.8, double: true }), eye: worldMat({ vc: true, wrap: 0.6, rim: 0.4, emissive: '#ffffff', ei: 0.04 }), glint: glowMat('#ffffff', { k: 1.0 }), pearl: worldMat({ vc: true, wrap: 0.6, rim: 1.4, emissive: '#bfe6ff', ei: 0.35 }) };
    M.fin.userData.u.mC.value = M.skin.userData.u.mC.value;
    this.shadows = []; const mesh = (g, m, to = B, sh = true) => { const x = new THREE.Mesh(g, m); to.add(x); x.castShadow = sh; return x; };
    this.skin = mesh(buildSkin(), M.skin); this.skin.frustumCulled = false;
    // the two fins he would shake your hand with, if they were hands
    this.pect = [1, -1].map(s => { const P = new THREE.Group(); P.position.set(s * 1.04, -0.46, 0.62); B.add(P); const pos = [], kd = [], ix = [], n = 12, m = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const an = lerp(-0.55, 0.95, i / n), r = j / m * (1.15 + Math.cos((i / n - 0.35) * 2.6) * 0.42 + Math.sin(i * 2.1) * 0.02); pos.push(s * Math.cos(an) * r, Math.sin(j / m * PI) * 0.07, -Math.sin(an) * r); kd.push(1, j / m, 0, 0); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; if (s > 0) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('kd', new THREE.Float32BufferAttribute(kd, 4)); mesh(g.toNonIndexed(), M.fin, P); const st = dress(tubeGeo([[0, 0, 0.12, 0.13], [s * 0.6, 0.04, 0.38, 0.085], [s * 1.18, 0.02, 0.66, 0.03]], 8), [1, 0.1, 0, 0]); mesh(st, M.fin, P); return { P, s, v: 0, x: 0 }; });
    this.buildFace(mesh, M, B, R); this.buildChain(mesh, M, B, R); this.buildHat(mesh, M, B, R); this.buildWhiskers(M);
    // what the game steers. swim: how strongly he paddles; turn: -1..1 how he curves; stand: he draws himself up to speak (0..1);
    // jaw 0..1; lid: how heavy his eyelids are; brow: up (1) or down (-1); frown: stern (1) or touched (-1); eyeX, eyeY: where he
    // looks; fins: 0 folded back, 1 spread out; chest: proud; wave: one fin greets; wink: his left eye alone
    this.a = { swim: 0.12, turn: 0, stand: 0, jaw: 0, lid: 0.34, brow: 0, frown: 0.2, eyeX: 0, eyeY: 0, fins: 0.35, chest: 0, wave: 0, wink: 0, pitch: 0, roll: 0, nod: 0, twirl: 0 };
    this.cur = Object.assign({}, this.a); this.speed = 1;
  }
  buildFace(mesh, M, B, R) {
    // eyes: gold round a dark middle, in the shade of heavy lids
    this.eyes = [1, -1].map(s => {
      const E = new THREE.Group(); skinAt(uOfZ(1.42), 0.86, _a); E.position.set(s * (_a.x - 0.06), _a.y - 0.03, 1.46); E.rotation.set(-0.12, s * 0.46, 0); B.add(E);
      const g = new THREE.SphereGeometry(0.31, 30, 28).rotateX(PI / 2).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), C = ['#17130f', '#7a4a12', '#e7ad35', '#fbf4e2'].map(x => new THREE.Color(x));
      for (let i = 0; i < p.count; i += 3) { const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / 0.31, an = Math.floor(Math.acos(clamp(z, -1, 1)) / (PI / 28)), k = C[an < 4 ? 0 : an < 5 ? 1 : an < 8 ? 2 : an < 9 ? 1 : 3]; for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
      const ball = new THREE.Group(); E.add(ball); mesh(g, M.eye, ball); const gl = merge([new THREE.SphereGeometry(0.062, 8, 6).translate(-0.09 * s, 0.13, 0.268), new THREE.SphereGeometry(0.028, 6, 5).translate(0.09 * s, -0.08, 0.288)].map(q => tint(q, '#ffffff'))); mesh(gl, M.glint, ball, false);
      // the lids: skin again, so they are drawn like the rest of him
      const lid = new THREE.Group(), low = new THREE.Group(); E.add(lid, low); mesh(dress(new THREE.SphereGeometry(0.345, 22, 11, 0, TAU, 0, PI / 2), p => [0, 0.55, 0, 0]), M.fin, lid); mesh(dress(new THREE.SphereGeometry(0.338, 22, 9, 0, TAU, PI / 2, PI / 2), p => [0, 0.1, 0, 0]), M.fin, low);
      const so = blobGeo(0.36, 5, 2, 0.05); so.scale(1.12, 1.0, 0.62); so.translate(0, -0.02, -0.13); mesh(dress(so, [0, 0.3, 0, 0]), M.fin, E);
      return { E, ball, lid, low, s, x: 0, y: 0 };
    });
    // brows of white weed
    this.brows = [1, -1].map(s => { const W = new THREE.Group(); W.position.set(s * 0.72, 0.86, 1.42); B.add(W); const L = []; for (let i = 0; i < 17; i++) { const o = i / 16, x = lerp(-0.36, 0.5, o), len = 0.3 + Math.sin(o * PI) * 0.24 + R() * 0.1, dn = -0.08 - o * 0.26 - R() * 0.06; const a = [s * x, 0.05 - Math.pow(o - 0.4, 2) * 0.22, 0.02 - o * 0.16]; L.push(tint(tubeGeo([[a[0], a[1] - 0.05, a[2] - 0.1, 0.07], [a[0] + s * 0.05, a[1] + 0.07, a[2] + 0.07, 0.092], [a[0] + s * (0.14 + o * 0.12), a[1] + 0.02 + dn * 0.3, a[2] + 0.2 + len * 0.14, 0.066], [a[0] + s * (0.24 + o * 0.26), a[1] + dn, a[2] + 0.16 + len * 0.1, 0.008]], 7), ['#f4f1e2', '#dfe4cf', '#e9ecd9', '#cfdcc2'][i % 4])); } mesh(merge(L), M.soft, W); return { W, s, y: 0.86 }; });
    // two nostrils, and what a long life leaves on a back: barnacles, and a little weed
    const D = []; for (const s of [1, -1]) { const u = uOfZ(2.12); skinAt(u, PI / 2 - s * 0.42, _a, 0.0); D.push(tint(new THREE.SphereGeometry(0.052, 8, 6).scale(1.2, 0.5, 0.9).translate(_a.x, _a.y + 0.012, _a.z), '#25302a')); }
    const M2 = []; for (let i = 0; i < 13; i++) { const z = lerp(-0.1, -2.4, R()), an = PI / 2 + (R() - 0.5) * 1.9; const u = uOfZ(z); skinAt(u, an, _a, -0.02); const h = 0.07 + R() * 0.07, c = new THREE.CylinderGeometry(h * 0.42, h, h * 1.15, 7, 1, true); _x.set(_a.x, (_a.y - 0) * 0.9, 0).normalize(); _q.setFromUnitVectors(Y, _x); c.applyQuaternion(_q); c.translate(_a.x, _a.y, _a.z); M2.push([c, z]); }
    if (D.length) mesh(merge(D), M.soft, B, false);
    // (they sit on the part that bends: so they are skin too)
    const bar = joinKd(M2.map(([c]) => dress(c, [2, 0, 0, 0]))); const b = mesh(bar, M.skin, B, false); b.frustumCulled = false;
  }
  // the chain of office: links and plates round his neck, five settings that are empty, and the town's seal
  buildChain(mesh, M, B, R) {
    const L = [], at = (k, out) => { const an = k * TAU - PI / 2, s = Math.sin(an), z = lerp(0.98, 0.2, (s + 1) / 2); skinAt(uOfZ(z), an < 0 ? an + TAU : an, out, 0.05); return out; }, n = 44, G = '#e9b23c', G2 = '#c98a26';
    const frame = (k) => { at(k, _a); at(k + 0.004, _b); at(k - 0.004, _c); _b.sub(_c).normalize(); _n.set(_a.x, _a.y + 0.1, 0).normalize(); _x.crossVectors(_b, _n).normalize(); _n.crossVectors(_x, _b).normalize(); return _m.makeBasis(_b, _n, _x).setPosition(_a); };
    this.sockets = [];
    for (let i = 0; i < n; i++) { const k = i / n, d = Math.min(k, 1 - k) * n; if (d < 0.5) continue; const F = frame(k).clone(), slot = [2.6, 5.4, 8.2].findIndex(q => Math.abs(d - q) < 0.51);
      const g = new THREE.TorusGeometry(0.088, 0.03, 6, 12); g.scale(1.3, 0.8, 1); g.rotateX(i % 2 ? 0.25 : PI / 2 - 0.15); L.push(tint(g.applyMatrix4(F), i % 2 ? G : G2)); }
    // five settings: two on either side of the seal, and one under it
    for (const [k, r] of [[0.06, 0.15], [-0.06, 0.15], [0.125, 0.135], [-0.125, 0.135]]) { const F = frame((k + 1) % 1).clone(); const c = new THREE.CylinderGeometry(r, r * 1.12, 0.07, 18, 1); L.push(tint(c.clone().applyMatrix4(F), G)); const rim = new THREE.TorusGeometry(r * 0.94, 0.032, 7, 20).rotateX(PI / 2).translate(0, 0.045, 0); L.push(tint(rim.applyMatrix4(F), '#ffd873')); const hole = new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.012, 16).translate(0, 0.043, 0); L.push(tint(hole.applyMatrix4(F), '#4a2c14')); this.sockets.push(new V(0, 0.09, 0).applyMatrix4(F)); }
    // the seal: a wave, a bell and a crown of points; it hangs from the lowest link
    this.sealAt = at(0, new V()).clone(); const W = this.seal = new THREE.Group(); W.position.copy(this.sealAt); B.add(W); const K = []; const disc = new THREE.CylinderGeometry(0.33, 0.35, 0.08, 28).rotateX(PI / 2); K.push(tint(disc.translate(0, -0.38, 0.06), G)); K.push(tint(new THREE.TorusGeometry(0.315, 0.036, 8, 30).translate(0, -0.38, 0.1), '#ffd873'));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; K.push(tint(new THREE.SphereGeometry(0.03, 6, 5).translate(Math.cos(a) * 0.255, -0.38 + Math.sin(a) * 0.255, 0.105), G2)); }
    K.push(tint(new THREE.LatheGeometry([[0.135, 0], [0.12, 0.025], [0.085, 0.07], [0.075, 0.13], [0.045, 0.17], [0, 0.18]].map(p => new THREE.Vector2(...p)), 14).scale(1, 1, 0.4).translate(0, -0.42, 0.1), '#ffe08a')); K.push(tint(new THREE.SphereGeometry(0.028, 8, 6).translate(0, -0.43, 0.13), G2));
    for (let j = 0; j < 2; j++) { const w = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; w.push([t * (0.21 - j * 0.045), -0.5 - j * 0.055 + Math.sin(i * 1.35) * 0.018, 0.108, 0.013]); } K.push(tint(tubeGeo(w, 5), '#ffe08a')); }
    K.push(tint(new THREE.TorusGeometry(0.075, 0.026, 6, 14).translate(0, -0.03, 0.04), G2)); K.push(tint(new THREE.CylinderGeometry(0.125, 0.14, 0.07, 18).rotateX(PI / 2).translate(0, -0.83, 0.06), G), tint(new THREE.TorusGeometry(0.118, 0.03, 7, 18).translate(0, -0.83, 0.1), '#ffd873'), tint(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 14).rotateX(PI / 2).translate(0, -0.83, 0.098), '#4a2c14')); this.sockets.push('seal');
    mesh(merge(K), M.gold, W); mesh(merge(L), M.gold, B);
    // the pearls (seen when somebody has found them)
    this.pearls = this.sockets.map((p, i) => { const g = tint(new THREE.SphereGeometry(i > 1 && i < 4 ? 0.105 : 0.118, 16, 12), ['#fff2f7', '#eaf6ff', '#fff6e2', '#eefff4', '#ffe9f4'][i]); const m = mesh(g, M.pearl, p === 'seal' ? W : B, false); if (p === 'seal') m.position.set(0, -0.83, 0.15); else m.position.copy(p); m.visible = false; return m; });
  }
  // a hat that was once stiff, and the town clerk who lives in it
  buildHat(mesh, M, B, R) {
    const H = this.hat = new THREE.Group(); H.position.set(0.02, 0.66, 0.86); H.rotation.set(-0.16, 0, -0.1); B.add(H); const L = [], C = '#5b3a6e', C2 = '#6d4a80';
    const brim = new THREE.LatheGeometry([[0.36, 0.0], [0.6, -0.02], [0.72, 0.03], [0.78, 0.085], [0.76, 0.11], [0.7, 0.065], [0.58, 0.02], [0.36, 0.05]].map(p => new THREE.Vector2(...p)), 30); { const p = brim.attributes.position; for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) + (r - 0.36) * (Math.sin(an * 2 + 0.6) * 0.17 + Math.sin(an * 5) * 0.05) - (r > 0.5 ? 0.02 : 0)); } brim.computeVertexNormals(); } L.push(tint(brim, C));
    // (the top has sunk in on one side)
    const lean = (y) => [0.1 * Math.pow(y / 0.85, 2), -0.07 * Math.pow(y / 0.85, 2)], cr = new THREE.LatheGeometry([[0.4, 0.0], [0.385, 0.12], [0.375, 0.3], [0.395, 0.46], [0.43, 0.6], [0.46, 0.72], [0.44, 0.765], [0.3, 0.75], [0.12, 0.7], [0.0, 0.69]].map(p => new THREE.Vector2(...p)), 30); { const p = cr.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), an = Math.atan2(p.getZ(i), p.getX(i)), [lx, lz] = lean(y), k = 1 + Math.sin(an * 3 + y * 7) * 0.035 * y - Math.max(0, Math.cos(an - 0.7)) * 0.16 * Math.sin(clamp(y / 0.72, 0, 1) * PI); p.setXYZ(i, p.getX(i) * k + lx, y - Math.max(0, Math.cos(an - 2.4)) * 0.11 * y, p.getZ(i) * k + lz); } cr.computeVertexNormals(); } L.push(tint(cr, C2));
    const band = new THREE.LatheGeometry([[0.412, 0.03], [0.402, 0.1], [0.393, 0.2]].map(p => new THREE.Vector2(...p)), 30); L.push(tint(band, '#e8c15a')); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; L.push(tint(new THREE.SphereGeometry(0.05, 7, 5).scale(1, 0.5, 1).translate(0.4 * Math.cos(1.1) + Math.cos(a) * 0.055, 0.12 + Math.sin(a) * 0.055, 0.4 * Math.sin(1.1) + 0.02), '#ff8fb0')); } L.push(tint(new THREE.SphereGeometry(0.035, 7, 5).translate(0.4 * Math.cos(1.1), 0.12, 0.4 * Math.sin(1.1) + 0.045), '#ffe48a'));
    mesh(merge(L), M.soft, H);
    // Pinch
    const P = this.pinch = new THREE.Group(); P.position.set(-0.52, 0.14, 0.42); P.rotation.y = -0.5; H.add(P); const K = [], RED = '#ff7a4a', RD = '#d8502e'; const sh = blobGeo(0.2, 9, 2, 0.05); sh.scale(1.25, 0.72, 0.92); K.push(tint(sh.translate(0, 0.12, 0), RED)); const bel = blobGeo(0.16, 11, 1, 0.05); bel.scale(1.2, 0.5, 0.9); K.push(tint(bel.translate(0, 0.05, 0.03), '#ffd2a8')); for (const [x, z] of [[-0.09, 0.03], [0.07, -0.05], [0.02, 0.08]]) K.push(tint(new THREE.SphereGeometry(0.026, 6, 5).translate(x, 0.25, z), '#ffc08a'));
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const z = -0.1 + i * 0.09; K.push(tint(tubeGeo([[s * 0.17, 0.08, z, 0.03], [s * 0.32, 0.17, z * 1.4, 0.024], [s * 0.42, -0.02, z * 1.8, 0.01]], 5), RD)); } mesh(merge(K), M.soft, P, false);
    this.pEyes = [1, -1].map(s => { const E = new THREE.Group(); E.position.set(s * 0.075, 0.22, 0.13); P.add(E); mesh(merge([tint(tubeGeo([[0, 0, 0, 0.018], [0, 0.11, 0.015, 0.015]], 5), RD), tint(new THREE.SphereGeometry(0.055, 10, 8).translate(0, 0.14, 0.02), '#fffaf0'), tint(new THREE.SphereGeometry(0.03, 8, 6).translate(0, 0.145, 0.055), '#1c1410')]), M.soft, E, false); return E; });
    const claw = (s) => { const G = new THREE.Group(); G.position.set(s * 0.2, 0.12, 0.13); P.add(G); mesh(merge([tint(tubeGeo([[0, 0, 0, 0.032], [s * 0.1, 0.05, 0.1, 0.034], [s * 0.1, 0.09, 0.18, 0.04]], 6), RD), tint(blobGeo(0.085, 13, 1, 0.05).scale(0.8, 0.9, 1.25).translate(s * 0.1, 0.12, 0.26), RED), tint(tubeGeo([[s * 0.12, 0.1, 0.32, 0.034], [s * 0.14, 0.1, 0.42, 0.024], [s * 0.1, 0.12, 0.49, 0.006]], 6), RED)]), M.soft, G, false); const T = new THREE.Group(); T.position.set(s * 0.08, 0.17, 0.3); G.add(T); mesh(tint(tubeGeo([[0, 0, 0, 0.034], [0, 0.05, 0.1, 0.026], [s * 0.01, 0.03, 0.19, 0.006]], 6), RD), M.soft, T, false); return { G, T, s }; }; this.claws = [claw(1), claw(-1)];
    // his pen, and the minutes: a flat shell with marks on it
    const pen = []; for (let i = 0; i < 7; i++) { const t = i / 6; for (const s of [1, -1]) pen.push(tint(tubeGeo([[0, 0.12 + t * 0.3, 0, 0.014], [s * (0.05 + Math.sin(t * PI) * 0.045), 0.17 + t * 0.32, 0, 0.004]], 4), '#fff6e4')); } pen.push(tint(tubeGeo([[0, -0.06, 0, 0.004], [0, 0.1, 0, 0.012], [0.015, 0.5, 0, 0.005]], 5), '#f0d9a8')); const Q = new THREE.Group(); Q.position.set(-0.1, 0.13, 0.4); Q.rotation.set(0.5, 0, 0.35); mesh(merge(pen), M.soft, Q, false); this.claws[1].G.add(Q); this.pen = Q;
    const bk = new THREE.Group(); bk.position.set(0.1, 0.1, 0.42); bk.rotation.set(-0.75, 0.1, 0); const sl = []; const plate = new THREE.CylinderGeometry(0.15, 0.13, 0.022, 16).scale(1, 1, 0.8); sl.push(tint(plate, '#f7dfe6')); for (let i = 0; i < 5; i++) sl.push(tint(new THREE.BoxGeometry(0.16 - (i % 3) * 0.03, 0.006, 0.01).translate(-0.01 * (i % 2), 0.014, -0.07 + i * 0.034), '#7a5a78')); mesh(merge(sl), M.soft, bk, false); this.claws[0].G.add(bk);
  }
  // whiskers: [side, how long, how thick, where they begin, the way they like to lie]
  buildWhiskers(M) {
    const mk = (s, len, r, at, dir, sway) => { const n = 11, sg = 6, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * sg * 3), nor = new Float32Array((n + 1) * sg * 3), kd = new Float32Array((n + 1) * sg * 4), ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < sg; j++) { kd.set([2, 0, 0, 0], (i * sg + j) * 4); if (i < n) { const a = i * sg + j, b = i * sg + (j + 1) % sg; ix.push(a, b, a + sg, b, b + sg, a + sg); } } g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('kd', new THREE.BufferAttribute(kd, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, M.fin); m.frustumCulled = false; this.root.add(m); const P = []; for (let i = 0; i <= n; i++) P.push(new V()); return { m, g, pos, nor, n, sg, P, s, len, r, at: new V(...at), dir: new V(...dir).normalize(), sway, on: false }; };
    this.whisk = []; for (const s of [1, -1]) { this.whisk.push(mk(s, 3.3, 0.07, [s * 0.66, 0.02, 2.14], [s * 1, 0.25, 0.42], 1)); this.whisk.push(mk(s, 1.05, 0.042, [s * 0.5, -0.36, 2.02], [s * 0.45, -1, 0.35], 0.6)); this.whisk.push(mk(s, 0.8, 0.036, [s * 0.18, -0.33, 2.16], [s * 0.18, -1, 0.42], 0.55)); }
  }

  // ---------- every frame ----------
  // gx, gz: how he has moved in his own space since the last frame (the whiskers trail behind)
  pose(dt, gx = 0, gy = 0, gz = 0) {
    const a = this.a, c = this.cur, t = (this.t += dt), M = this.mats; for (const n in a) c[n] += (a[n] - c[n]) * (1 - Math.exp(-(n === 'jaw' ? 20 : n === 'lid' || n === 'wink' ? 12 : n === 'eyeX' || n === 'eyeY' ? 9 : n === 'stand' ? 2.6 : n === 'turn' ? 3.5 : 6) * dt));
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 2.8 + (Math.sin(t * 5.1) + 1) * 2.4; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 3.6); const lid = clamp(Math.max(c.lid, Math.sin(clamp(this.blink, 0, 1) * PI)), 0, 1);
    this.ph += dt * (1.5 + c.swim * 8) * this.speed; const u = M.skin.userData.u, br = Math.sin(t * 1.15); u.mB.value.set(-c.turn * 1.25, 0.16 + c.swim * 0.95, this.ph, c.stand * 1.3 + Math.sin(t * 0.7) * 0.05); u.mC.value.set(c.jaw * 0.4, t, c.chest * 0.1 + br * 0.018, 0);
    const B = this.hull; B.position.set(0, Math.sin(t * 0.85) * 0.09 + c.stand * 1.0, 0); B.rotation.set(c.pitch - c.stand * 0.26 + Math.sin(t * 0.85 + 1) * 0.02 + c.nod, -Math.sin(this.ph) * 0.03 * (0.4 + c.swim * 2.4), c.roll + Math.sin(t * 0.6) * 0.025 - c.turn * 0.16);
    for (const E of this.eyes) { const lk = E.s > 0 ? Math.max(lid, c.wink) : lid; E.ball.rotation.set(-c.eyeY * 0.5 + c.stand * 0.2, clamp(c.eyeX * 0.62 - E.s * 0.16, -0.7, 0.7), 0); E.lid.rotation.set(lerp(-0.86, 0.5, lk), 0, E.s * (0.1 + c.frown * 0.24)); E.low.rotation.x = lerp(0.62, 0.05, clamp(lk * 0.75, 0, 1)); }
    for (const W of this.brows) { W.W.position.y = W.y + c.brow * 0.13 + Math.sin(t * 1.3 + W.s) * 0.006 - lid * 0.03; W.W.rotation.set(0.06 - c.brow * 0.16, 0, W.s * (c.frown * 0.3 - 0.04)); }
    for (const F of this.pect) { const sp = c.fins, w = F.s > 0 ? c.wave : 0, pad = Math.sin(t * 1.7 + F.s * 0.5) * (0.16 + c.swim * 0.3); F.P.rotation.set(0.15 + pad * 0.5 - c.stand * 0.2, F.s * lerp(-1.0, 0.18, sp) + F.s * w * 0.3, F.s * (lerp(-0.5, -0.05, sp) + pad * 0.6 + w * (0.75 + Math.sin(t * 7) * 0.3))); }
    // hat, clerk, seal
    this.hat.rotation.set(-0.16 + Math.sin(t * 0.85 + 0.5) * 0.025 - c.brow * 0.03, 0, -0.1 + Math.sin(t * 0.63) * 0.02); this.hat.position.y = 0.66 + c.brow * 0.02;
    const wr = this.write || 0, sn = this.snip || 0; this.pinch.position.y = 0.14 + Math.abs(Math.sin(t * 2.2)) * 0.012; this.pinch.rotation.z = Math.sin(t * 1.1) * 0.05; this.claws[1].G.rotation.set(wr * (Math.sin(t * 17) * 0.08), wr * (0.25 + Math.sin(t * 8.3) * 0.16), 0); for (const C of this.claws) C.T.rotation.x = -0.12 - Math.max(0, Math.sin(t * 1.9 + C.s)) * 0.1 - sn * (0.35 + Math.sin(t * 34) * 0.3); this.snip = Math.max(0, sn - dt * 1.4); this.pEyes[0].rotation.set(Math.sin(t * 0.9) * 0.2 + wr * 0.35, Math.sin(t * 0.53) * 0.5, 0.18); this.pEyes[1].rotation.set(Math.sin(t * 0.8 + 1) * 0.2 + wr * 0.35, Math.sin(t * 0.47 + 0.6) * 0.5, -0.18);
    this.seal.rotation.set(0.12 + c.stand * 0.5 + Math.sin(t * 1.2) * 0.05, 0, Math.sin(t * 0.9) * 0.07);
    B.updateMatrix(); for (const w of this.whisk) this.whisker(w, dt, gx, gy, gz, c);
  }
  // a thread that trails behind its root: every point follows the one before it
  whisker(w, dt, gx, gy, gz, c) {
    const P = w.P, t = this.t, long = w.sway === 1; _a.copy(w.at); if (!long) { const k = c.jaw * 0.4, y = _a.y - HINGE[1], z = _a.z - HINGE[0]; _a.y = HINGE[1] + y * Math.cos(k) - z * Math.sin(k); _a.z = HINGE[0] + y * Math.sin(k) + z * Math.cos(k); } P[0].copy(_a).applyMatrix4(this.hull.matrix); _d.copy(w.dir).transformDirection(this.hull.matrix); const sg = w.len / w.n, tw = c.twirl * (long ? 1 : 0);
    for (let i = 1; i <= w.n; i++) {
      const u = i / w.n; _b.copy(_d);
      // the long ones: out to the side, then a sweep back and up, with a curl at the end
      if (long) { const an = u * u * (1.9 + tw * 3.4); _b.set(w.s * Math.cos(an) * 1.0, 0.16 + Math.sin(an) * (0.55 + tw * 0.4) - u * 0.25, 0.42 - u * 1.5).normalize(); _b.transformDirection(this.hull.matrix); }
      _b.y += Math.sin(t * 1.5 - u * 4.6 + w.s) * 0.2 * w.sway * u; _b.x += Math.cos(t * 1.1 - u * 3.8 + w.len) * 0.14 * w.sway * u; _b.normalize().multiplyScalar(sg).add(P[i - 1]);
      if (!w.on || !dt) P[i].copy(_b); else { P[i].x -= gx; P[i].y -= gy; P[i].z -= gz; P[i].lerp(_b, 1 - Math.exp(-(7.5 - u * 4.6) * dt)); _c.subVectors(P[i], P[i - 1]).setLength(sg); P[i].copy(P[i - 1]).add(_c); }
    } w.on = true;
    for (let i = 0; i <= w.n; i++) { _d.subVectors(P[Math.min(w.n, i + 1)], P[Math.max(0, i - 1)]).normalize(); _x.crossVectors(_d, Math.abs(_d.y) > 0.9 ? _s.set(1, 0, 0) : Y).normalize(); _n.crossVectors(_x, _d); const r = w.r * (1 - Math.pow(i / w.n, 1.6) * 0.86); for (let j = 0; j < w.sg; j++) { const an = j / w.sg * TAU, cc = Math.cos(an), ss = Math.sin(an), o = (i * w.sg + j) * 3; for (let q = 0; q < 3; q++) { const nn = _x.getComponent(q) * cc + _n.getComponent(q) * ss; w.nor[o + q] = nn; w.pos[o + q] = P[i].getComponent(q) + nn * r; } } }
    w.g.attributes.position.needsUpdate = true; w.g.attributes.normal.needsUpdate = true;
  }
  // places on him, in the world
  at(x, y, z, out) { this.root.updateMatrixWorld(); return out.set(x, y, z).applyMatrix4(this.hull.matrixWorld); }
  nose(out) { return this.at(0.3, 0.14, 2.2, out); }
  brow(out) { return this.at(0, 0.6, 1.5, out); }
}
