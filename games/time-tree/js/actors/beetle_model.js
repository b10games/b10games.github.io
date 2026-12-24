// Burdock, the hill that walks: a beetle as big as a hay cart, and so old and so slow that a garden has grown on him.
// Moss covers his back, with mushrooms, clover and a young birch, a snail lives there, and somebody once put up a
// signpost, because they took him for a hill. Under the shell are two small wings that cannot lift him, but can let
// him down softly. The shell is one smooth skin in two halves that open sideways, the legs reach for the ground by
// themselves (two bones each), and the face is a gentleman's: big calm eyes, feelers with leafy ends, a moustache of moss.
// The game steers the body through `a` (listed in the constructor); the body works out the rest. +Z is forward.
import { THREE, worldMat, glowMat, tubeGeo, blobGeo, merge, tint, place, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const V = THREE.Vector3, PI = Math.PI;
const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _k = new V(), _x = new V(), _y = new V(), _z = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(1, 1, 1), _e = new THREE.Euler();

// ---------- the shell ----------
// along his back: [z, half as wide, how high the dome stands over its edge, how high the edge lies]
const BACK = [[1.05, 1.0, 0.95, 1.5], [0.72, 1.42, 1.24, 1.32], [0.1, 1.76, 1.5, 1.16], [-0.7, 1.9, 1.62, 1.08], [-1.5, 1.8, 1.5, 1.08], [-2.25, 1.42, 1.16, 1.16], [-2.82, 0.84, 0.7, 1.28], [-3.1, 0.05, 0.05, 1.4]];
const NECK = [[1.02, 1.5, 1.24, 1.2], [1.35, 1.6, 1.26, 1.14], [1.75, 1.5, 1.12, 1.14], [2.12, 1.22, 0.86, 1.18], [2.42, 0.86, 0.52, 1.26], [2.55, 0.5, 0.2, 1.36]];
function row(S, u, out) {
  const f = clamp(u, 0, 1) * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), t = f - i, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)];
  for (let k = 0; k < 4; k++) out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return out;
}
const _r = [0, 0, 0, 0], FULL = PI / 2 + 0.42;
// a point of the dome: u along it, v from the middle (0) to the edge (1) and a little way round underneath
function dome(S, u, v, side, out, fat = 0) {
  const [z, w, h, e] = row(S, u, _r), th = v * FULL, over = Math.max(0, th - PI / 2), s = Math.sin(Math.min(th, PI / 2)), c = Math.cos(Math.min(th, PI / 2));
  return out.set(side * (0.012 + (w + fat) * Math.pow(s, 0.86) - over * 0.42 * w * 0.5), e + (h + fat) * Math.pow(c, 0.82) - Math.sin(over) * 0.34, z);
}
function skin(S, sides, N, M) {
  const pos = [], shl = [], ix = [];
  for (const side of sides) {
    const o = pos.length / 3;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N, v = j / M; dome(S, u, v, side, _a); const rib = 0.5 - 0.5 * Math.cos(v * 9 * TAU), k = 0.022 * rib * smooth(0, 0.1, v) * (1 - smooth(0.8, 0.88, v)) * smooth(0, 0.08, u) * (1 - smooth(0.86, 1, u)); _a.x += side * k * Math.sin(v * FULL); _a.y += k * Math.cos(v * FULL) + (v < 0.03 ? -0.03 : 0); pos.push(_a.x, _a.y, _a.z); shl.push(u, v, side); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j, b = a + M + 1; if (side * (S[1][0] - S[0][0]) > 0) ix.push(a, b, a + 1, a + 1, b, b + 1); else ix.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shl', new THREE.Float32BufferAttribute(shl, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// the polish: deep green over teal, bronze along the edges, fine grooves with rows of dots, a sheen that changes with the
// light, and moss where rain and years have settled. k: how much moss
function shellMat(k = 1, inside = '#5a2c3c') {
  const m = worldMat({ wrap: 0.3, rim: 0.9, double: true }), base = m.onBeforeCompile;
  const u = { bA: { value: new THREE.Color('#12666b') }, bB: { value: new THREE.Color('#1f9468') }, bC: { value: new THREE.Color('#d08a3c') }, bM: { value: new THREE.Color('#5f9a3a') }, bN: { value: new THREE.Color('#a3c653') }, bI: { value: new THREE.Color(inside) }, bK: { value: k } };
  m.customProgramCacheKey = () => 'burdock|shell';
  m.onBeforeCompile = (sh) => {
    base(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute vec3 shl; varying vec3 vShl; varying vec3 vOb;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShl = shl; vOb = position;');
    sh.fragmentShader = 'uniform vec3 bA; uniform vec3 bB; uniform vec3 bC; uniform vec3 bM; uniform vec3 bN; uniform vec3 bI; uniform float bK; varying vec3 vShl; varying vec3 vOb; float bMoss = 0.;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float u = vShl.x, v = vShl.y, near = 1. - smoothstep(14., 40., length(vWP - cameraPosition)), ln = v * 9.;
        float rib = abs(fract(ln) - .5) * 2., groove = smoothstep(.72, 1., rib) * smoothstep(.03, .1, v) * (1. - smoothstep(.76, .8, v));
        vec2 dc = vec2(u * 38. + floor(ln + .5) * .5, ln); float dots = (1. - smoothstep(.1, .24, length((fract(dc) - vec2(.5, step(.5, fract(dc.y)))) * vec2(1., .62)))) * groove * near;
        vec3 c = mix(bA, bB, smoothstep(-.1, 1.05, u + (tt_noise(vOb.xz * .9) - .5) * .5));
        float edge = max(smoothstep(.79, .83, v), 1. - smoothstep(.012, .03, v)); c = mix(c, bC, edge * .92);
        c *= (1. - groove * .42 * near) * (1. - dots * .5);
        float n = tt_noise(vOb.xz * 1.15 + vShl.z * 5.) * .55 + tt_noise(vOb.xz * 3.7 + 2.) * .3 + tt_noise(vOb.xz * 11.) * .15;
        bMoss = smoothstep(.42, .5, n + (.52 - v) * .62 * bK - (1. - bK) * .3) * step(.5, float(gl_FrontFacing));
        vec3 mo = mix(bM, bN, smoothstep(.3, .75, tt_noise(vOb.xz * 7. + 9.))) * (.72 + .5 * tt_noise(vOb.xz * 19.));
        c = mix(c, mo, bMoss); if (!gl_FrontFacing) c = mix(bI, bC, smoothstep(.76, .8, v) * .7) * (.8 + .2 * rib);
        diffuseColor.rgb = c; }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 vd = normalize(vViewPosition), sd = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); float fr = 1. - abs(dot(normal, vd)), gl = (1. - bMoss) * step(.5, float(gl_FrontFacing));
        vec3 ir = .5 + .5 * cos(6.2831 * (fr * .95 + vShl.x * .35 + vec3(.05, .36, .66)));
        float sp = pow(max(0., dot(normal, normalize(sd + vd))), 70.);
        totalEmissiveRadiance += (ir * pow(fr, 1.5) * .26 + uSunCol * sp * .75 * (1. - uNight * .6)) * gl + diffuseColor.rgb * (.03 + uNight * .1); }`);
  };
  return m;
}
// a shape that has no place on the dome gets one from where it lies, so the polish fits it too
function shelled(g, pick) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, s = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { _a.fromBufferAttribute(p, i); s.set(pick(_a), i * 3); } const r = new THREE.BufferGeometry(); r.setAttribute('position', p); r.setAttribute('normal', g.attributes.normal); r.setAttribute('shl', new THREE.BufferAttribute(s, 3)); return r; }

// a limb that bends softly: a few points [x, y, z, radius], and a smooth line through them
function bend(P, n = 14, seg = 9) { const out = []; for (let i = 0; i <= n; i++) { const f = i / n * (P.length - 1), j = Math.min(P.length - 2, Math.floor(f)), t = f - j, a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(P.length - 1, j + 2)], q = []; for (let k = 0; k < 4; k++) q.push(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); q[3] = Math.max(0.002, q[3]); out.push(q); } return tubeGeo(out, seg, true); }

// ---------- the garden ----------
// one half of the shell with what grows on it. Everything stands where the dome really is (and leans the way it leans)
function garden(side, R) {
  const soft = [], glow = [], cap = [];
  const at = (u, v, sink = 0) => { dome(BACK, u, v, side, _b); dome(BACK, u + 0.02, v, side, _c); dome(BACK, u, v + 0.02, side, _d); _n.crossVectors(_c.sub(_b), _d.sub(_b)).normalize(); if (_n.y < 0) _n.negate(); _up.set(0, 1, 0).lerp(_n, 0.55).normalize(); _q.setFromUnitVectors(_yy, _up); return _b.clone().addScaledVector(_n, -sink); };
  const put = (g, u, v, k = 1, turn = 0, sink = 0.02) => { const p = at(u, v, sink), q = _q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(_yy, turn)); return g.applyMatrix4(new THREE.Matrix4().compose(p, q, new V(k, k, k))); };
  // cushions of moss, thickest along the top
  for (let i = 0; i < 34; i++) { const u = 0.1 + 0.78 * R(), v = Math.pow(R(), 1.5) * 0.62 + 0.03, r = 0.1 + R() * 0.17; soft.push(put(tint(blobGeo(r, 30 + i, 1, 0.3, 0.5, 2), ['#5f9a3a', '#7cb344', '#8fc04c', '#4f8a38'][i % 4]), u, v, 1, 0, r * 0.2)); }
  // grass, clover and little flowers
  for (let i = 0; i < 40; i++) { const u = 0.08 + 0.8 * R(), v = Math.pow(R(), 1.3) * 0.6 + 0.03, h = 0.16 + R() * 0.24; const b = new THREE.ConeGeometry(0.02, h, 3, 1, true); b.translate(0, h / 2, 0); b.rotateX((R() - 0.5) * 0.7); b.rotateZ((R() - 0.5) * 0.7); soft.push(put(tint(b, ['#86bf4a', '#a6d158', '#6aa83e'][i % 3]), u, v)); }
  for (let i = 0; i < 9; i++) {
    const u = 0.12 + 0.7 * R(), v = 0.08 + R() * 0.42, h = 0.2 + R() * 0.12, stem = new THREE.CylinderGeometry(0.008, 0.012, h, 4, 1, true); stem.translate(0, h / 2, 0); const L = [tint(stem, '#5fa040')], petal = side > 0 ? '#fff3d8' : '#ffb7d8';
    for (let k = 0; k < 5; k++) { const p = new THREE.SphereGeometry(0.034, 5, 4); p.scale(1, 0.5, 1); p.translate(Math.cos(k / 5 * TAU) * 0.042, h, Math.sin(k / 5 * TAU) * 0.042); L.push(tint(p, petal)); } const mid = new THREE.SphereGeometry(0.024, 5, 4); mid.translate(0, h + 0.012, 0); L.push(tint(mid, '#ffc23c'));
    soft.push(put(merge(L), u, v, 1, R() * TAU));
  }
  // mushrooms in a family (their caps glow a little at night)
  const shrooms = side > 0 ? [[0.62, 0.2, 1.15], [0.67, 0.3, 0.8], [0.57, 0.31, 0.62], [0.3, 0.52, 0.7]] : [[0.25, 0.4, 0.85], [0.3, 0.47, 0.6], [0.72, 0.42, 0.9]];
  for (const [u, v, k] of shrooms) {
    const t = R() * TAU, stem = tubeGeo([[0, -0.04, 0, 0.075], [0.01, 0.12, 0, 0.055], [0.03, 0.3, 0.01, 0.05]], 7); soft.push(put(tint(stem, '#f3e6cd'), u, v, k, t));
    const c = new THREE.SphereGeometry(0.22, 12, 7, 0, TAU, 0, PI * 0.56); c.scale(1, 0.78, 1); c.translate(0.03, 0.27, 0.01); cap.push(put(tint(c, '#e8573f'), u, v, k, t));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, e = i % 2 ? 0.55 : 0.95, d = new THREE.SphereGeometry(0.03, 5, 4); d.translate(0.03 + Math.cos(a) * Math.sin(e) * 0.215, 0.27 + Math.cos(e) * 0.172, 0.01 + Math.sin(a) * Math.sin(e) * 0.215); glow.push(put(tint(d, '#fff2c8'), u, v, k, t)); }
  }
  return { soft, glow, cap, at, put };
}
const _n = new V(), _up = new V(), _yy = new V(0, 1, 0);

// what the signpost says
function signTex() {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#b98a54'; x.fillRect(0, 0, 256, 80);
  for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(80,48,20,${0.08 + (i % 5) * 0.03})`; x.beginPath(); x.moveTo(0, i * 3.4 + 1); x.bezierCurveTo(80, i * 3.4 + (i % 3) * 3, 170, i * 3.4 - (i % 4) * 2, 256, i * 3.4 + 2); x.stroke(); }
  x.fillStyle = '#3d2412'; x.font = '700 40px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NICE VIEW', 122, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- the legs: [side, where it begins, where the foot likes to stand, its turn in the walk] ----------
const LEGS = [];
for (const s of [-1, 1]) { LEGS.push([s, [0.92 * s, 1.12, 1.95], [2.0 * s, 0, 3.05], s < 0 ? 0 : 0.5]); LEGS.push([s, [1.22 * s, 1.02, 0.5], [2.72 * s, 0, 0.55], s < 0 ? 0.5 : 0]); LEGS.push([s, [1.15 * s, 1.06, -0.95], [2.25 * s, 0, -2.45], s < 0 ? 0 : 0.5]); }
const THIGH = 1.36, SHIN = 1.56, SEAT = [0, 2.78, 0.92];

export class BeetleModel {
  constructor({ seed = 5 } = {}) {
    this.t = 0; this.ph = 0; this.blinkT = 3; this.blink = 0; this.seed = seed; const R = rng(seed * 991 + 7);
    const root = this.root = new THREE.Group(); this.hull = new THREE.Group(); root.add(this.hull);
    const M = this.mats = { shell: shellMat(1), plate: shellMat(0.45), bare: shellMat(0.02), skin: worldMat({ vc: true, wrap: 0.4, rim: 0.7 }), soft: worldMat({ vc: true, wrap: 0.75, rim: 0.7, double: true }), cap: worldMat({ vc: true, wrap: 0.5, rim: 0.9, emissive: '#ff5a30', ei: 0.12 }), leaf: worldMat({ vc: true, wrap: 0.7, rim: 1.0, wind: 0.05, windH: 1.6, double: true }), spot: glowMat('#fff0c4', { k: 1.0 }), eye: worldMat({ color: '#1b1210', wrap: 0.2, rim: 1.3 }), glint: glowMat('#ffffff', { k: 1.35 }), wing: worldMat({ color: '#ffe0b0', wrap: 0.8, rim: 1.4, double: true, transparent: true, opacity: 0.42, depthWrite: false, emissive: '#7a5a30', ei: 0.4 }) };
    this.shadows = [];
    this.buildShell(R); this.buildBody(); this.buildHead(); this.buildLegs(); this.buildSnail();
    for (const m of this.shadows) m.castShadow = true;
    // what the game steers. speed: metres a second; turn: -1..1; h: higher or lower; pitch/roll of the body on its legs; tuck: he is a
    // hill (0..1); open: the shell; buzz: the wings; head: nod (down +), headY: look aside; horn: nothing yet; lid: eyelids; brow; munch;
    // smile; kick: legs waving in the air (on his back); air: legs hanging; pull: gripping a steep wall; feel: feelers up (1) or down (-1)
    this.a = { speed: 0, turn: 0, h: 0, pitch: 0, roll: 0, tuck: 0, open: 0, buzz: 0, head: 0, headY: 0, lid: 0.12, brow: 0, munch: 0, smile: 0.4, kick: 0, air: 0, pull: 0, feel: 0.3, breathe: 1 };
    this.cur = Object.assign({}, this.a); this.feelV = [0, 0]; this.feelP = [0, 0]; this.lastTurn = 0;
    this.saddle = new THREE.Object3D(); this.saddle.position.set(...SEAT); this.hull.add(this.saddle);
  }
  mesh(g, m, to = this.hull, shadow = true) { const x = new THREE.Mesh(g, m); to.add(x); if (shadow) this.shadows.push(x); return x; }
  buildShell(R) {
    const M = this.mats; this.half = [];
    for (const side of [-1, 1]) {
      const P = new THREE.Group(), z0 = 0.95, y0 = 2.1, x0 = side * 0.42; P.position.set(x0, y0, z0); this.hull.add(P); const back = g => g.translate(-x0, -y0, -z0);
      this.mesh(back(skin(BACK, [side], 44, 30)), M.shell, P); const G = garden(side, R), leaf = [];
      if (side < 0) {
        // a young birch: white bark, a few leaves that never stop trembling
        const u = 0.4, v = 0.14, bark = tubeGeo([[0, -0.1, 0, 0.05], [0.03, 0.4, 0.02, 0.042], [-0.02, 0.85, 0.05, 0.034], [0.05, 1.3, 0.02, 0.022], [0.04, 1.62, 0.05, 0.01]], 7); G.soft.push(G.put(tint(bark, '#f1ece0'), u, v));
        for (let i = 0; i < 5; i++) { const y = 0.25 + i * 0.22, a = i * 2.2, b = new THREE.BoxGeometry(0.05, 0.022, 0.02); b.translate(0, y, 0.042); b.rotateY(a); G.soft.push(G.put(tint(b, '#4a403a'), u, v)); }
        for (let i = 0; i < 5; i++) { const y = 0.75 + i * 0.17, a = i * 2.4 + 0.5, L = 0.42 - i * 0.05, br = tubeGeo([[0, y, 0, 0.014], [Math.cos(a) * L * 0.6, y + 0.16, Math.sin(a) * L * 0.6, 0.009], [Math.cos(a) * L, y + 0.3, Math.sin(a) * L, 0.004]], 4); G.soft.push(G.put(tint(br, '#d9d2c4'), u, v)); for (let k = 0; k < 3; k++) { const c = blobGeo(0.15 - k * 0.02, 60 + i * 3 + k, 1, 0.45, 0.8, 2.2); c.translate(Math.cos(a) * L * (0.6 + k * 0.2) + (R() - 0.5) * 0.12, y + 0.2 + k * 0.07, Math.sin(a) * L * (0.6 + k * 0.2) + (R() - 0.5) * 0.12); leaf.push(G.put(tint(c, ['#b5d858', '#8fc647', '#d6e46a'][k]), u, v)); } }
        const top = blobGeo(0.2, 91, 1, 0.45, 1.1, 2.2); top.translate(0.04, 1.62, 0.05); leaf.push(G.put(tint(top, '#c4de60'), u, v));
      } else {
        // the signpost
        const u = 0.34, v = 0.16, post = tubeGeo([[0, -0.15, 0, 0.045], [0.02, 0.5, 0, 0.04], [0.0, 1.02, 0.02, 0.036]], 6); G.soft.push(G.put(tint(post, '#8a6238'), u, v));
        const sh = new THREE.Shape(); sh.moveTo(-0.36, -0.115); sh.lineTo(0.3, -0.12); sh.lineTo(0.44, 0); sh.lineTo(0.3, 0.12); sh.lineTo(-0.36, 0.115); sh.closePath();
        const slab = new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false }), uv = slab.attributes.uv, p = slab.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.36) / 0.8, (p.getY(i) + 0.12) / 0.24);
        slab.translate(0.02, 0.8, 0.03); slab.rotateZ(-0.05); this.sign = this.mesh(back(G.put(slab, u, v, 1.12, 0.5)), worldMat({ map: signTex(), wrap: 0.5, rim: 0.5 }), P); this.sign.name = 'sign';
      }
      this.mesh(back(merge(G.soft)), M.soft, P); this.mesh(back(merge(G.cap)), M.cap, P); this.mesh(back(merge(G.glow)), M.spot, P, false); if (leaf.length) this.mesh(back(merge(leaf)), M.leaf, P);
      this.half.push({ P, side });
      // the wing under it: folded small, a fan of thin skin when the shell is open
      const W = new THREE.Group(); W.position.set(side * 0.5, 2.15, 0.6); this.hull.add(W); const pos = [], ix = [], n = 14, L = 3.3;
      for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.pow(t, 0.75) * PI) * 0.95 + 0.06; for (let j = 0; j <= 4; j++) { const q = j / 4 - 0.32; pos.push(side * t * L, Math.sin(t * PI) * 0.12, -q * w * 1.5 - t * 0.7); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setIndex(ix); wg.computeVertexNormals(); const wm = this.mesh(wg, M.wing, W, false); const veins = []; for (const q of [-0.3, 0.05, 0.4]) veins.push(tint(tubeGeo([[0, 0.02, 0, 0.035], [side * L * 0.4, 0.13, -q * 1.1 - 0.28, 0.024], [side * L * 0.92, 0.05, -q * 0.5 - 0.62, 0.008]], 5), '#8a5a34'));
      this.mesh(merge(veins), M.skin, W, false); this.half[this.half.length - 1].W = W;
    }
  }
  buildBody() {
    const M = this.mats, skin_ = [];
    // the plate over his shoulders (Sprig sits in the dip between it and the shell, on a cushion of moss)
    this.mesh(skin(NECK, [-1, 1], 18, 24), M.plate);
    // belly: dark, in rings
    const bel = blobGeo(1, 21, 3, 0.04); bel.scale(1.5, 0.62, 2.5); bel.translate(0, 1.28, -0.5); skin_.push(tint(bel, '#3c2622'));
    for (let i = 0; i < 7; i++) { const z = 0.6 - i * 0.52, w = 1.42 * Math.sqrt(Math.max(0.05, 1 - Math.pow((z + 0.6) / 2.6, 2))), r = new THREE.TorusGeometry(w, 0.09, 6, 22); r.scale(1, 0.42, 1); r.translate(0, 1.22, z); skin_.push(tint(r, i % 2 ? '#5a3a30' : '#4a2e29')); }
    const breast = blobGeo(1, 23, 2, 0.05); breast.scale(1.18, 0.6, 1.0); breast.translate(0, 1.26, 1.6); skin_.push(tint(breast, '#46302a'));
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, k = i % 2, b = blobGeo(0.17 - k * 0.03, 27 + i, 1, 0.3, 0.7, 2); b.translate(Math.cos(a) * 0.5, 2.5 - Math.abs(Math.cos(a)) * 0.07 + k * 0.02, 0.98 + Math.sin(a) * 0.3); skin_.push(tint(b, ['#93c550', '#7cb344', '#a8d35c'][i % 3])); } const seat = blobGeo(1, 25, 2, 0.12, 1, 2); seat.scale(0.5, 0.13, 0.32); seat.translate(0, 2.5, 0.98); skin_.push(tint(seat, '#6aa03c'));
    this.mesh(merge(skin_), M.skin);
  }
  buildHead() {
    const M = this.mats, H = this.head = new THREE.Group(); H.position.set(0, 1.42, 2.3); this.hull.add(H); const S = [], D = [];
    // the face plate, and the horn: up, forward, and split in two at the end
    const f = blobGeo(1, 31, 3, 0.05); f.scale(0.78, 0.6, 0.78); f.translate(0, 0, 0.42); S.push(shelled(f, p => [0.35 + p.z * 0.2, 0.3 + Math.abs(p.x) * 0.3, 1]));
    const horn = bend([[0, 0.12, 0.42, 0.42], [0, 0.46, 0.9, 0.31], [0, 0.98, 1.34, 0.22], [0, 1.55, 1.56, 0.17], [0, 2.05, 1.52, 0.15], [0, 2.36, 1.4, 0.14]], 22, 16); S.push(shelled(horn, p => [0.1 + p.y * 0.1, 0.62 + p.y * 0.14, 1]));
    for (const s of [-1, 1]) S.push(shelled(bend([[0, 2.14, 1.48, 0.13], [0.15 * s, 2.42, 1.36, 0.1], [0.36 * s, 2.64, 1.34, 0.06], [0.48 * s, 2.92, 1.46, 0.006]], 12, 11), p => [0.3, 0.86, 1]));
    const mergeS = join(S); this.mesh(mergeS, M.bare, H);
    // cheeks, chin, and the moustache of moss
    const chin = blobGeo(0.5, 33, 2, 0.06); chin.scale(1.1, 0.55, 0.8); chin.translate(0, -0.28, 0.55); D.push(tint(chin, '#6b4636'));
    const nose = blobGeo(0.13, 44, 2, 0.1); nose.scale(1.5, 0.8, 0.8); nose.translate(0, 0.0, 1.2); D.push(tint(nose, '#9ccc52'));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const o = i / 5, x = 0.05 + o * 0.42, z = 1.2 - o * o * 0.24, L = 0.5 - Math.abs(o - 0.55) * 0.24; D.push(tint(bend([[s * x * 0.5, 0.02 - o * 0.02, z - 0.04, 0.05], [s * x * 0.95, -0.06, z + 0.04, 0.105], [s * (x * 1.15 + 0.04), -0.1 - L * 0.5, z + 0.02, 0.08], [s * (x * 1.3 + 0.1), -0.06 - L, z - 0.02, 0.012]], 9, 7), ['#86bb48', '#a8d35c', '#7cb344', '#97c850', '#74aa40', '#8fc04c'][i])); }
    this.stache = this.mesh(merge(D), M.soft, H);
    // jaws that munch
    this.jaw = []; for (const s of [-1, 1]) { const J = new THREE.Group(); J.position.set(0.17 * s, -0.33, 0.95); H.add(J); this.mesh(tint(tubeGeo([[0, 0, 0, 0.085], [0.05 * s, -0.05, 0.16, 0.065], [-0.05 * s, -0.08, 0.3, 0.02]], 7), '#9a6a40'), M.skin, J); this.jaw.push(J); }
    // eyes: big and calm, with lids that slide down over them
    this.eyes = []; for (const s of [-1, 1]) {
      const E = new THREE.Group(); E.position.set(0.6 * s, 0.16, 0.74); E.rotation.y = 0.62 * s; H.add(E); const ball = new THREE.SphereGeometry(0.265, 20, 14); this.mesh(ball, M.eye, E);
      const g1 = new THREE.SphereGeometry(0.066, 8, 6); g1.translate(-0.07 * s, 0.1, 0.225); const g2 = new THREE.SphereGeometry(0.032, 6, 5); g2.translate(0.08 * s, -0.07, 0.24); this.mesh(merge([g1, g2]), M.glint, E, false);
      const lid = new THREE.Group(); E.add(lid); const l = new THREE.SphereGeometry(0.292, 18, 10, 0, TAU, 0, PI / 2); this.mesh(shelled(l, () => [0.5, 0.5, 1]), M.bare, lid); const low = new THREE.Group(); E.add(low); const l2 = new THREE.SphereGeometry(0.285, 18, 8, 0, TAU, PI / 2, PI / 2); this.mesh(tint(l2, '#7a5040'), M.skin, low); this.eyes.push({ E, lid, low, s });
    }
    // feelers with a fan of three leaves at the end
    this.feel = []; for (const s of [-1, 1]) {
      const F = new THREE.Group(); F.position.set(0.34 * s, 0.22, 1.0); H.add(F); const G = new THREE.Group(); this.mesh(tint(tubeGeo([[0, 0, 0, 0.05], [0.2 * s, 0.2, 0.18, 0.036], [0.52 * s, 0.38, 0.34, 0.028]], 6), '#8a5a34'), M.skin, F); G.position.set(0.52 * s, 0.38, 0.34); F.add(G); this.mesh(tint(tubeGeo([[0, 0, 0, 0.028], [0.16 * s, 0.05, 0.2, 0.024], [0.26 * s, 0.02, 0.42, 0.02]], 6), '#8a5a34'), M.skin, G);
      const fan = []; for (let k = -1; k <= 1; k++) { const l = blobGeo(0.1, 70 + k, 2, 0.08); l.scale(0.55, 0.32, 1.7); l.translate(0, 0, 0.15); l.rotateY(k * 0.55 + 0.3 * s); l.translate(0.26 * s, 0.02, 0.42); fan.push(tint(l, k ? '#ffb23e' : '#ffcf63')); } this.mesh(merge(fan), M.skin, G); this.feel.push({ F, G, s });
    }
  }
  buildLegs() {
    const M = this.mats; const thigh = blobGeo(1, 51, 2, 0.04); thigh.scale(0.32, THIGH * 0.55, 0.35); thigh.translate(0, -THIGH / 2, 0); const knee = blobGeo(0.24, 53, 1, 0.06); knee.translate(0, -THIGH, 0);
    const shin = bend([[0, 0.02, 0, 0.17], [0, -SHIN * 0.3, 0.05, 0.205], [0, -SHIN * 0.7, 0.03, 0.15], [0, -SHIN, 0, 0.11]], 9, 11), sp = []; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const c = new THREE.ConeGeometry(0.05, 0.26, 5); c.rotateX(PI); c.rotateZ(s * 0.7); c.translate(s * 0.15, -0.45 - i * 0.3, 0.02); sp.push(c); }
    const pick = p => [0.5 + p.y * 0.12, 0.55 + Math.abs(p.x) * 0.6, 1];
    this.thigh = new THREE.InstancedMesh(join([shelled(thigh, pick), shelled(knee, () => [0.2, 0.85, 1])]), M.bare, 6); this.shin = new THREE.InstancedMesh(join([shelled(shin, () => [0.2, 0.86, 1]), ...sp.map(c => shelled(c, () => [0.2, 0.86, 1]))]), M.bare, 6);
    const foot = [tint(blobGeo(0.15, 55, 1, 0.1, 0.7), '#5a3a28')]; for (const s of [-1, 1]) foot.push(tint(tubeGeo([[0.05 * s, 0.02, 0.05, 0.05], [0.13 * s, 0.0, 0.24, 0.036], [0.11 * s, -0.08, 0.38, 0.01]], 6), '#d9a45a')); for (let i = 0; i < 5; i++) { const b = blobGeo(0.07, 57 + i, 1, 0.2); b.translate(Math.cos(i * 1.3) * 0.11, 0.06, Math.sin(i * 1.3) * 0.11 - 0.03); foot.push(tint(b, '#7a5236')); }
    this.foot = new THREE.InstancedMesh(merge(foot), M.skin, 6); for (const m of [this.thigh, this.shin, this.foot]) { m.frustumCulled = false; this.hull.parent.add(m); this.shadows.push(m); }
    this.legs = LEGS.map(([s, hip, rest, ph]) => ({ s, hip: new V(...hip), rest: new V(...rest), ph, foot: new V(...rest), py: 0, down: true, was: true }));
  }
  // the snail that lives on him: it has seen more of the forest than most, and believes it did so by itself
  buildSnail() {
    const M = this.mats, S = this.snail = new THREE.Group(), L = []; const b = tubeGeo([[0, 0.035, -0.2, 0.012], [0, 0.045, -0.08, 0.05], [0, 0.05, 0.06, 0.055], [0, 0.11, 0.17, 0.045], [0, 0.17, 0.2, 0.03]], 8); L.push(tint(b, '#e8c9a0'));
    for (const s of [-1, 1]) { L.push(tint(tubeGeo([[0.015 * s, 0.17, 0.2, 0.01], [0.045 * s, 0.26, 0.24, 0.007]], 5), '#e8c9a0')); const e = new THREE.SphereGeometry(0.016, 6, 5); e.translate(0.046 * s, 0.268, 0.243); L.push(tint(e, '#2a1c18')); }
    for (let i = 0; i < 16; i++) { const a = i * 0.52, r = 0.135 * Math.pow(0.86, i), c = new THREE.SphereGeometry(0.075 * Math.pow(0.9, i), 8, 6); c.translate((i % 2 ? 1 : -1) * 0.004 * i, 0.16 + Math.sin(a) * r * 0.9, -0.04 + Math.cos(a) * r); L.push(tint(c, i % 3 === 0 ? '#c96a4a' : '#e79a6a')); }
    this.mesh(merge(L), M.skin, S); this.snailT = 0.2; this.half[1].P.add(S);
  }
  // ---------- every frame ----------
  pose(dt) {
    const a = this.a, c = this.cur, t = (this.t += dt), k = n => 1 - Math.exp(-n * dt);
    for (const n in a) c[n] += (a[n] - c[n]) * k(n === 'speed' ? 9 : n === 'lid' || n === 'munch' ? 16 : n === 'open' || n === 'tuck' ? 5.5 : n === 'kick' ? 5 : 8);
    // blinking
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 2.4 + (Math.sin(t * 7.3) + 1) * 2.2; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 4.2);
    const lid = clamp(Math.max(c.lid, Math.sin(clamp(this.blink, 0, 1) * PI)), 0, 1);
    // breathing, and the weight that rolls from side to side as he walks
    const v = c.speed, stride = clamp(0.5 + Math.abs(v) * 0.17, 0.5, 2.1), go = smooth(0.05, 0.6, Math.abs(v)), beat = v / (stride * 2); this.ph = (this.ph + beat * dt) % 1; if (this.ph < 0) this.ph += 1;
    const w = this.ph * TAU, br = Math.sin(t * 1.5) * 0.02 * c.breathe, B = this.hull;
    B.position.set(Math.sin(w) * 0.05 * go, c.h + br + Math.abs(Math.sin(w)) * 0.05 * go - 0.14 - c.tuck * 0.9 - c.pull * 0.24 + c.air * 0.1, 0);
    B.rotation.set(c.pitch + Math.sin(w * 2) * 0.012 * go, 0, c.roll + Math.sin(w) * 0.028 * go);
    // the two halves of the shell, and the wings
    for (const H of this.half) { const o = c.open; H.P.rotation.set(o * 0.5, -H.side * o * 1.12, -H.side * o * 0.42 * -1); H.P.scale.setScalar(1); const b = c.buzz, f = Math.sin(t * 78 + H.side) * 0.55 * b; H.W.visible = o > 0.12; H.W.rotation.set(0, H.side * lerp(1.42, 0.12, smooth(0.15, 0.9, o)), H.side * (0.22 * o + f)); H.W.scale.set(lerp(0.4, 1, smooth(0.1, 0.8, o)), 1, 1); }
    // head: it goes in under the plate when he is a hill
    this.head.position.set(0, 1.42 - c.tuck * 0.12, 2.3 - c.tuck * 0.55); this.head.rotation.set(c.head + Math.sin(w * 2 + 1) * 0.03 * go + c.munch * Math.sin(t * 9) * 0.03, c.headY + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.5) * 0.015, 'YXZ');
    for (const E of this.eyes) { E.lid.rotation.x = lerp(-0.98, 0.42, lid) - c.smile * 0.02; E.lid.rotation.z = E.s * (-0.18 * c.brow - 0.05); E.low.rotation.x = lerp(0.72, 0.0, clamp(lid * 0.8 + c.smile * 0.34, 0, 1)); }
    const mu = c.munch * (0.5 + 0.5 * Math.sin(t * 13)); this.jaw[0].rotation.y = -0.1 - mu * 0.5; this.jaw[1].rotation.y = 0.1 + mu * 0.5; this.stache.rotation.x = mu * 0.05; this.stache.scale.set(1 + c.smile * 0.06, 1, 1);
    // feelers: springy, they lag behind when he turns, and droop when he is sad
    for (let i = 0; i < 2; i++) { const F = this.feel[i], want = c.feel * -0.5 + Math.sin(t * (1.3 + i * 0.21) + i * 2) * 0.09 - v * 0.012; this.feelV[i] += (want - this.feelP[i]) * 60 * dt; this.feelV[i] *= Math.exp(-7 * dt); this.feelP[i] += this.feelV[i] * dt; F.F.rotation.set(this.feelP[i], c.turn * 0.25 + Math.sin(t * 0.9 + i) * 0.08 + F.s * c.tuck * -0.5, F.s * (0.1 - c.feel * 0.12)); F.G.rotation.set(this.feelP[i] * 1.4 + 0.15, Math.sin(t * 1.7 + i * 1.4) * 0.12, 0); }
    this.poseLegs(c, t, stride, go, dt);
    // the snail is on its way (all the way round takes it a day)
    this.snailT = (this.snailT + dt * 0.0016) % 1; const sa = this.snailT * TAU, su = 0.5 + Math.cos(sa) * 0.3, sv = 0.42 + Math.sin(sa) * 0.2; dome(BACK, su, sv, 1, _a, 0.03); dome(BACK, 0.5 + Math.cos(sa + 0.05) * 0.3, 0.42 + Math.sin(sa + 0.05) * 0.2, 1, _b, 0.03); dome(BACK, su, sv + 0.02, 1, _c, 0.03); dome(BACK, su + 0.02, sv, 1, _d, 0.03);
    _y.crossVectors(_d.sub(_a), _c.sub(_a)).normalize(); if (_y.x < 0) _y.negate(); _z.copy(_b).sub(_a).normalize(); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); this.snail.quaternion.setFromRotationMatrix(_m); this.snail.position.copy(_a).sub(this.half[1].P.position); const cr = 1 + Math.sin(t * 2.2) * 0.06; this.snail.scale.set(1.1, 1.1, 1.1 * cr);
  }
  poseLegs(c, t, stride, go, dt) {
    const B = this.hull; B.updateMatrix();
    for (let i = 0; i < 6; i++) {
      const L = this.legs[i], f = (this.ph + L.ph) % 1, st = f < 0.58, u = st ? f / 0.58 : (f - 0.58) / 0.42, dir = Math.sign(c.speed) || 1;
      // on the ground: the foot stays where it stands while he walks over it; in the air: it swings forward
      let dz = (st ? 0.5 - u : -0.5 + smooth(0, 1, u)) * stride * go, dy = st ? 0 : Math.sin(u * PI) * (0.34 + Math.abs(c.speed) * 0.035) * go; dz *= dir * dir;
      _a.copy(L.rest); const k = 1 - c.pull * -0.06; _a.x *= k; _a.z = _a.z * k + dz; const ta = c.turn * (st ? 0.5 - u : -0.5 + u) * 0.5; const ca = Math.cos(ta), sa = Math.sin(ta), ax = _a.x; _a.x = ax * ca + _a.z * sa; _a.z = -ax * sa + _a.z * ca; _a.y = dy + 0.1;
      // a hill has no feet to be seen
      if (this.probe) { const y = clamp(this.probe(_a.x, _a.z), -1.0, 1.25); L.py += (y - L.py) * (1 - Math.exp(-24 * dt)); _a.y += L.py * (1 - c.air) * (1 - c.kick); }      // (his feet find the ground)
      if (c.tuck > 0.01) { _b.set(L.hip.x * 1.02, 0.05, L.hip.z * 0.8 - 0.1); _a.lerp(_b, smooth(0, 1, c.tuck)); }
      // on his back they wave about; in the air they hang
      if (c.kick > 0.01) { const w = t * (5.2 + i * 0.37) + i * 1.9; _b.set(L.rest.x * 0.94 + Math.sin(w) * 0.36, -0.55 + Math.cos(w * 1.1) * 0.42, L.rest.z * 0.95 + Math.cos(w) * 0.5); _a.lerp(_b, c.kick); }
      if (c.air > 0.01) { _b.set(L.rest.x * 0.78, -0.42 + Math.sin(t * 3 + i) * 0.1, L.rest.z * 0.86 - 0.25); _a.lerp(_b, c.air); }
      // hip and foot as the root sees them, then two bones with the knee up and out
      _d.copy(L.hip).applyMatrix4(B.matrix); _c.subVectors(_a, _d); let D = _c.length(); const max = (THIGH + SHIN) * 0.985; if (D > max) { _c.multiplyScalar(max / D); _a.copy(_d).add(_c); D = max; } D = Math.max(D, 0.45);
      _k.set(L.s * 0.85, 1.0 - c.tuck * 1.5, L.rest.z * 0.05).normalize(); _c.normalize(); _k.addScaledVector(_c, -_k.dot(_c)).normalize(); const q = clamp((THIGH * THIGH + D * D - SHIN * SHIN) / (2 * THIGH * D), -1, 1), al = Math.acos(q); _b.copy(_d).addScaledVector(_c, Math.cos(al) * THIGH).addScaledVector(_k, Math.sin(al) * THIGH);
      this.bone(this.thigh, i, _d, _b); this.bone(this.shin, i, _b, _a); _q.setFromEuler(_e.set(clamp(-dy * 0.9, -0.8, 0) + c.air * 0.6, Math.atan2(L.rest.x, L.rest.z) * 0.5, 0)); _m.compose(_a, _q, _s.set(1, 1, 1)); this.foot.setMatrixAt(i, _m); L.foot.copy(_a); L.down = st;
    }
    this.thigh.instanceMatrix.needsUpdate = this.shin.instanceMatrix.needsUpdate = this.foot.instanceMatrix.needsUpdate = true;
  }
  // one bone of a leg from here to there (its own length runs down its -Y)
  bone(mesh, i, from, to) { _y.subVectors(from, to).normalize(); _x.set(_y.z, 0, -_y.x); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z).setPosition(from); mesh.setMatrixAt(i, _m); }
  hornTip(out) { return this.head.localToWorld(out.set(0, 2.3, 1.5)); }
  mouthAt(out) { return this.head.localToWorld(out.set(0, -0.2, 1.3)); }
  dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
function join(list) {
  list = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of list) n += g.attributes.position.count; const r = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'shl']) { const sz = list[0].attributes[k].itemSize, a = new Float32Array(n * sz); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } r.setAttribute(k, new THREE.BufferAttribute(a, sz)); }
  return r;
}
