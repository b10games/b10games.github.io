// The shapes magic takes: rings and circles of light that lie on the ground as it is, bolts of lightning, slashes left
// hanging in the air, blocks and fields of ice, a wave of water, whirlwinds, a beam of morning, flowers, bars of sound,
// a clock face, a dome of silence and glowing copies of Sprig. The rules (who is hurt and how much) are elsewhere:
// game/elements.js and game/specials.js. Everything here lives a moment and cleans up after itself.
import { THREE, worldMat, glowMat, tubeGeo, tint, merge, clamp, lerp, smooth, rand, TAU } from '../core/engine.js';
import { crescentGeo } from '../actors/weapon_models.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), UP = new V(0, 1, 0);
const rgb = (c) => new THREE.Color(c);

// ---------- circles on the ground ----------
// a round sheet lying on the ground; the picture is drawn by a small shader that knows how far from the middle it is
const DISC_VS = 'varying vec2 vP; attribute vec2 pol; void main(){ vP = pol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const DISC_FS = {
  // a ring running outwards, with a softer glow behind it and thin rays
  ring: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; void main(){ float r = length(vP), an = atan(vP.x, vP.y); float e = r - u;
    float k = exp(-pow(e / w, 2.)) + smoothstep(-w * 7., 0., e) * step(e, 0.) * 0.28 * (0.6 + 0.4 * sin(an * 22. + r * 9.)); k *= smoothstep(1., 0.9, r); if (k * a < 0.01) discard; gl_FragColor = vec4(mix(col, vec3(1.), exp(-pow(e / w * 2.2, 2.)) * 0.6) * k * a, k * a); }`,
  // a soft pool of light with a bright rim (a garden, a place that is safe)
  pool: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; void main(){ float r = length(vP) / max(u, 0.001), an = atan(vP.x, vP.y); if (r > 1.) discard;
    float k = 0.16 + 0.10 * sin(r * 16. - t * 2.4) * (1. - r) + exp(-pow((r - 0.95) / 0.035, 2.)) * 0.9 + exp(-pow((r - 0.86) / 0.012, 2.)) * 0.4 * step(0., sin(an * 24. + t)); gl_FragColor = vec4(col * k * a, k * a); }`,
  // a clock face: ticks, a rim, a glowing hand that sweeps, and the part of the hour that has gone by (w: the hand, 0..1)
  clock: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; void main(){ vec2 p = vP / max(u, 0.001); float r = length(p); if (r > 1.) discard; float an = atan(p.x, p.y) / 6.2831853; an = an < 0. ? an + 1. : an;
    float k = exp(-pow((r - 0.96) / 0.018, 2.)) + exp(-pow((r - 0.7) / 0.008, 2.)) * 0.5; float q = abs(fract(an * 12. + 0.5) - 0.5) / 12.; k += smoothstep(0.006, 0.002, q) * step(0.76, r) * step(r, 0.92); float q2 = abs(fract(an * 60. + 0.5) - 0.5) / 60.; k += smoothstep(0.0022, 0.001, q2) * step(0.86, r) * step(r, 0.92) * 0.6;
    float da = (fract(an - w + 0.5) - 0.5) * 6.2831853, hx = sin(da) * r, hy = cos(da) * r, hw = mix(0.042, 0.010, clamp(hy / 0.84, 0., 1.)); k += smoothstep(hw + 0.012, hw - 0.004, abs(hx)) * step(-0.2, hy) * step(hy, 0.84) * 1.5; float rg = length(vec2(hx, hy - 0.6)); k += exp(-pow((rg - 0.075) / 0.014, 2.)) * 1.3; k += step(an, w) * 0.15 * step(r, 0.7) * (0.7 + 0.3 * r); k += exp(-pow(r / 0.06, 2.)) * 1.4; gl_FragColor = vec4(mix(col, vec3(1.), clamp(k - 1., 0., 0.7)) * k * a, k * a); }`,
  // a dark stain with a violet rim (silence)
  hush: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; void main(){ float r = length(vP) / max(u, 0.001), an = atan(vP.x, vP.y); if (r > 1.) discard;
    float k = exp(-pow((r - 0.97) / 0.02, 2.)) + 0.12 * (0.5 + 0.5 * sin(an * 9. + sin(r * 14. - t) * 2.)) * smoothstep(0.2, 1., r); gl_FragColor = vec4(col * k * a, k * a); }`,
  // a warning: something is about to happen here. It fills from the middle; when it is full, it happens (w: how full)
  warn: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; void main(){ float r = length(vP) / max(u, 0.001), an = atan(vP.x, vP.y); if (r > 1.) discard; float hot = smoothstep(.72, 1., w), fl = 1. + hot * .45 * sin(t * 44.);
    float rim = exp(-pow((r - .95) / .032, 2.)), dash = smoothstep(-.1, .25, sin(an * 14. + t * 2.6)), in2 = smoothstep(w + .015, w - .05, r); float k = rim * (.65 + .75 * dash) + in2 * (.2 + .42 * w * w) + exp(-pow((r - w) / .035, 2.)) * .75 * step(.03, w); k *= fl;
    gl_FragColor = vec4(col * k * a, a * (.3 * smoothstep(1., .93, r) * (.6 + .4 * in2) + rim * .25)); }`,
  // a ring that runs outwards at its own pace (w: how far it has come), with a softer wake behind it
  front: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; void main(){ float r = length(vP), an = atan(vP.x, vP.y), e = r - w; if (r > 1.) discard;
    float k = exp(-pow(e / .02, 2.)) * 1.3 + smoothstep(-.17, 0., e) * step(e, 0.) * .34 * (.55 + .45 * sin(an * 30. + r * 26.)); if (k * a < .01) discard; gl_FragColor = vec4(mix(col, vec3(1.), exp(-pow(e / .009, 2.)) * .5) * k * a, a * (exp(-pow((e + .02) / .03, 2.)) * .35)); }`,
  // the ground under a blade of shadow that goes round (w: where it is, in turns; s: which way; n: how many; g: risen)
  sweep: `uniform vec3 col; uniform float a, u, t, w, s, n, g; varying vec2 vP; void main(){ float r = length(vP); if (r > 1. || r < .04) discard; float an = atan(vP.x, vP.y) / 6.2831853, d = fract((an - w) * s * n) / n, b = 1. / n - d;
    float edge = exp(-pow(min(d, b) * 6.2831853 * r / .012, 2.)), ahead = smoothstep(.13, 0., d) * (.16 + .5 * smoothstep(.55, 1., sin(d * 190. - t * 11.))), behind = smoothstep(.21, 0., b) * g, m = smoothstep(.04, .13, r) * smoothstep(1., .965, r);
    gl_FragColor = vec4((col * (edge * 1.4 + ahead * .5) + vec3(.03, 0., .08) * behind) * m * a, max(behind * .74, edge * .8) * m * a); }`,
  // a crack in the ground glowing from inside (earth, a hammer's blow)
  crack: `uniform vec3 col; uniform float a, u, t, w; varying vec2 vP; float h(float n){ return fract(sin(n * 127.1) * 43758.5); } void main(){ float r = length(vP), an = atan(vP.x, vP.y) / 6.2831853 + 0.5; float n = 11., i = floor(an * n), f = fract(an * n) - 0.5;
    f += (h(i + floor(r * 9.) * 7.3 + w) - 0.5) * 0.35 * smoothstep(0., 0.3, r); float len = (0.55 + h(i * 3.1 + w) * 0.45) * u; float k = smoothstep(0.07 * (1. - r / max(len, 0.01)), 0.0, abs(f) * r) * step(r, len) + exp(-pow(r / 0.16, 2.)) * 0.8; if (k * a < 0.02) discard; gl_FragColor = vec4(col * k * a, k * a); }`
};
class Disc {
  constructor(app, kind, R, color, o = {}) {
    this.app = app; this.R = R; const NA = o.na || 36, NR = o.nr || 7; this.NA = NA; this.NR = NR;
    const n = NA * NR + 1, pol = new Float32Array(n * 2), idx = []; this.p = new Float32Array(n * 3);
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const k = 1 + i * NA + j, a = j / NA * TAU, r = (i + 1) / NR; pol[k * 2] = Math.sin(a) * r; pol[k * 2 + 1] = Math.cos(a) * r; const j2 = (j + 1) % NA; if (!i) idx.push(0, 1 + j, 1 + j2); else { const q = k - NA, q2 = 1 + (i - 1) * NA + j2, k2 = 1 + i * NA + j2; idx.push(q, k, q2, q2, k, k2); } }
    this.pol = pol; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('pol', new THREE.BufferAttribute(pol, 2)); g.setIndex(idx);
    this.uni = { col: { value: rgb(color).multiplyScalar(o.k ?? 1.8) }, a: { value: 1 }, u: { value: 0 }, t: { value: 0 }, w: { value: o.w ?? 0.05 }, s: { value: 1 }, n: { value: 1 }, g: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: DISC_VS, fragmentShader: DISC_FS[kind], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (kind === 'warn' || kind === 'front' || kind === 'sweep') { const m = this.mat; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation; }
    this.m = new THREE.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 4; this.x = 1e9;
  }
  // lie down on the ground here (y: the height to keep near; where the ground falls away it stays level)
  lay(x, z, y) {
    if (Math.abs(x - this.x) + Math.abs(z - this.z) < 0.04) return; this.x = x; this.z = z; const E = this.app.era, p = this.p, R = this.R;
    for (let k = 0; k < this.pol.length / 2; k++) { const lx = this.pol[k * 2] * R, lz = this.pol[k * 2 + 1] * R; let h = E.groundAt(x + lx, z + lz); const w = E.waterAt(x + lx, z + lz); if (w > h) h = w; if (Math.abs(h - y) > 0.35 * Math.hypot(lx, lz) + 1) h = y; p[k * 3] = lx; p[k * 3 + 1] = h - y + 0.13; p[k * 3 + 2] = lz; }
    this.m.position.set(x, y, z); this.m.geometry.attributes.position.needsUpdate = true;
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); this.mat.dispose(); }
}

// ---------- things made once and shared ----------
let G = null;
function shapes() {
  if (G) return G; G = {};
  // a slash hanging in the air
  G.slash = crescentGeo(1, 0.2);
  // a crystal of ice: a tall six-sided point with smaller ones at its foot
  const ic = []; for (const [x, z, h, r, tx, tz] of [[0, 0, 1, 0.16, 0, 0], [0.16, 0.05, 0.62, 0.11, 0.1, -0.35], [-0.14, 0.09, 0.5, 0.1, 0.25, 0.32], [0.02, -0.16, 0.56, 0.1, -0.32, 0.05]]) { const c = new THREE.CylinderGeometry(r * 0.75, r, h * 0.72, 6, 1); c.translate(0, h * 0.36, 0); const t = new THREE.ConeGeometry(r * 0.75, h * 0.28, 6, 1); t.translate(0, h * 0.86, 0); for (const g of [c, t]) { g.rotateX(tx); g.rotateZ(tz); g.translate(x, 0, z); ic.push(tint(g.index ? g.toNonIndexed() : g, h > 0.9 ? '#e8fbff' : '#bfeaff')); } }
  G.ice = merge(ic); G.ice.computeVertexNormals();
  G.iceMat = worldMat({ vc: true, wrap: 0.8, rim: 2.4, emissive: '#5ac8f0', ei: 0.55, transparent: true, opacity: 0.84, flat: true });
  G.blockMat = worldMat({ color: '#c8f2ff', wrap: 0.9, rim: 2.8, emissive: '#4ab8e8', ei: 0.4, transparent: true, opacity: 0.5, flat: true });
  G.block = new THREE.IcosahedronGeometry(1, 1);
  // a great flower: a stalk, two leaves, eight petals and a glowing middle
  const fl = [], st = []; for (let k = 0; k <= 8; k++) { const t = k / 8; st.push([Math.sin(t * 2.4) * 0.12, t * 1.5, 0, 0.07 * (1 - t * 0.4)]); } fl.push(tint(tubeGeo(st, 6), '#4f9a3a'));
  const pet = (len, wid) => { const p = [], id = []; for (let i = 0; i <= 5; i++) { const t = i / 5, w = Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)), 0.7) * wid; for (const s of [-1, 0, 1]) p.push(s * w, 0.12 * Math.sin(t * 3) - Math.abs(s) * w * -0.35, t * len); } for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; id.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g; };
  for (const s of [-1, 1]) { const l = pet(0.6, 0.16); l.rotateY(s * 1.4); l.translate(0, 0.45, 0); fl.push(tint(l, '#6fbf4a')); }
  G.stalk = merge(fl); const pt = []; for (let k = 0; k < 8; k++) { const g = pet(0.62, 0.2); g.rotateX(-0.45); g.rotateY(k / 8 * TAU); g.translate(0.08, 1.52, 0); pt.push(g); } G.petals = merge(pt.map(g => tint(g, '#ffffff'))); G.heart = new THREE.SphereGeometry(0.17, 12, 8).translate(0.08, 1.58, 0);
  G.stalkMat = worldMat({ vc: true, wrap: 0.6, double: true }); G.petalMat = worldMat({ vc: true, wrap: 0.8, double: true, rim: 0.9, emissive: '#ff9ad0', ei: 0.18 }); G.heartMat = glowMat('#ffe07a', { k: 1.8 });
  // the wave: a sheet bent into a breaking crest
  { const NX = 26, prof = [[-2.6, 0], [-1.7, 0.45], [-0.9, 1.35], [-0.2, 2.35], [0.45, 2.95], [1.05, 3.05], [1.45, 2.75], [1.5, 2.35], [1.15, 2.2], [0.75, 1.9], [0.5, 1.2], [0.55, 0.5], [0.8, 0]], p = [], c = [], id = [], C = new THREE.Color();
    for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, e = Math.pow(1 - Math.pow(Math.abs(u), 3), 0.8); prof.forEach(([z, y], j) => { const n = Math.sin(u * 7 + j * 0.7) * 0.12; p.push(u * 4.2, y * e * (1 + n * 0.5), z * (0.5 + e * 0.5) + n - Math.abs(u) * 0.7); C.set(j >= 4 && j <= 8 ? '#f2fdff' : j < 4 ? '#2a86c8' : '#48b4e4'); c.push(C.r, C.g, C.b); }); }
    const m = prof.length; for (let i = 0; i < NX; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; id.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); G.wave = g; G.waveMat = worldMat({ vc: true, double: true, wrap: 0.8, rim: 1.8, emissive: '#1a6ab0', ei: 0.4, transparent: true, opacity: 0.88 }); }
  // the funnel of a whirlwind
  { const p = [], uv = [], id = [], N = 26, M = 14; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = j / M, r = 0.35 + Math.pow(v, 1.5) * 2.1, a = i / N * TAU; p.push(Math.cos(a) * r, v * 5.6, Math.sin(a) * r); uv.push(i / N, v); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; id.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); G.funnel = g; }
  // a bell of light, a simple bean for the copies of Sprig, a bar of sound, a pancake
  const bp = [[0, 0], [0.07, -0.005], [0.12, -0.035], [0.145, -0.1], [0.155, -0.2], [0.18, -0.29], [0.235, -0.36], [0.245, -0.39]].map(q => new THREE.Vector2(q[0], q[1])); G.bell = new THREE.LatheGeometry(bp, 30);
  const bn = [[0, 0.07], [0.2, 0.1], [0.33, 0.18], [0.405, 0.32], [0.43, 0.5], [0.42, 0.68], [0.385, 0.84], [0.315, 0.97], [0.21, 1.06], [0.1, 1.105], [0, 1.115]].map(q => new THREE.Vector2(q[0], q[1])), body = new THREE.LatheGeometry(bn, 20); body.deleteAttribute('uv');
  const lf = [-1, 1].map(s => { const g = new THREE.SphereGeometry(0.1, 8, 6); g.deleteAttribute('uv'); g.scale(1, 0.3, 0.45); g.rotateZ(s * 0.5); g.translate(s * 0.1, 1.24, 0); return g; }), ft = [-1, 1].map(s => { const g = new THREE.SphereGeometry(0.13, 8, 6); g.deleteAttribute('uv'); g.scale(1, 0.62, 1.38); g.translate(s * 0.15, 0.065, 0); return g; }); G.ghost = merge([body, ...lf, ...ft]);
  G.bar = new THREE.BoxGeometry(0.42, 1, 0.42).translate(0, 0.5, 0);
  const pk = []; for (let k = 0; k < 3; k++) pk.push(tint(new THREE.CylinderGeometry(0.4 - k * 0.02, 0.42 - k * 0.02, 0.09, 18).translate((k - 1) * 0.02, 0.06 + k * 0.1, 0), k % 2 ? '#e8b060' : '#d99a48')); pk.push(tint(new THREE.BoxGeometry(0.15, 0.06, 0.15).rotateY(0.5).translate(0, 0.34, 0), '#fff0a0')); G.pancake = merge(pk); G.pancakeMat = worldMat({ vc: true, wrap: 0.6, rim: 0.8 });
  // a small sun (the marks of dawn), an anvil
  G.sun = new THREE.OctahedronGeometry(0.13, 1);
  const an = []; an.push(new THREE.BoxGeometry(1.0, 0.26, 0.42).translate(0, 0.72, 0), new THREE.ConeGeometry(0.2, 0.6, 10).rotateZ(Math.PI / 2).translate(0.76, 0.74, 0), new THREE.BoxGeometry(0.42, 0.34, 0.3).translate(0, 0.44, 0), new THREE.BoxGeometry(0.8, 0.2, 0.46).translate(0, 0.18, 0)); G.anvil = merge(an.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
  return G;
}

const FUNNEL_FS = `uniform vec3 col; uniform float a, t; varying vec2 vU; void main(){ float s = sin((vU.x * 3. + vU.y * 1.7 - t * 2.1) * 6.2831853) * 0.5 + 0.5; float s2 = sin((vU.x * 5. + vU.y * 3.1 - t * 3.3) * 6.2831853) * 0.5 + 0.5;
  float k = pow(s, 3.) * 0.6 + pow(s2, 5.) * 0.5 + 0.06; k *= smoothstep(0., 0.06, vU.y) * smoothstep(1., 0.6, vU.y); gl_FragColor = vec4(col * k * a, k * a); }`;
const BEAM_FS = `uniform vec3 col; uniform float a, t; varying vec2 vU; varying vec3 vN, vE, vX; void main(){ vec3 ax = normalize(vX), ey = vE - ax * dot(vE, ax), nn = vN - ax * dot(vN, ax); float f = pow(abs(dot(normalize(nn), normalize(ey))), 1.4); float s = 0.65 + 0.35 * sin(vU.x * 25.1 + vU.y * 40. - t * 34.) * sin(vU.x * 12.6 - vU.y * 23. + t * 21.);
  float k = f * s * smoothstep(0., 0.03, vU.y) * smoothstep(1., 0.86, vU.y); gl_FragColor = vec4(mix(col, vec3(2.4), pow(f, 6.) * 0.7) * k * a, k * a); }`;
const GHOST_FS = `uniform vec3 col; uniform float a, t; varying vec3 vN, vE; varying float vY; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vE))); float s = 0.75 + 0.25 * sin(vY * 60. - t * 14.); float k = (0.14 + pow(f, 1.6) * 1.3) * s; gl_FragColor = vec4(col * k * a, k * a); }`;
const NVS = 'varying vec3 vN, vE, vX; varying float vY; varying vec2 vU; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vX = normalMatrix * vec3(0., 0., 1.); vN = normalMatrix * normal; vE = -mv.xyz; vY = position.y; vU = uv; gl_Position = projectionMatrix * mv; }';
const lightMat = (fs, color, k = 1.6, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ uniforms: { col: { value: rgb(color).multiplyScalar(k) }, a: { value: 1 }, t: { value: 0 } }, vertexShader: NVS, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side, toneMapped: false });

// ---------- fire ----------
// Tongues of flame: upright cards that turn to the camera round their own axis, all drawn at once. Each has a place (or
// a creature it burns on), a size and a while to live; the shape is made by a little moving noise.
const FLAME_VS = `attribute vec4 fp; attribute vec3 fo; uniform float t; varying vec2 vU; varying vec2 vS; void main(){ vU = position.xy; vS = fo.xy; vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 p = fp.xyz + right * position.x * fp.w * 0.62 * fo.z + vec3(0., position.y * fp.w * 1.5 * (0.55 + 0.45 * fo.z), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const FLAME_FS = `uniform float t; varying vec2 vU; varying vec2 vS; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
  void main(){ vec2 p = vU; float s = vS.x * 31., tt = t * (1. + vS.x * 0.35); p.x += (n(vec2(p.x * 1.3 + s, p.y * 2.1 - tt * 2.7)) - 0.5) * p.y * 1.5; float w = mix(0.72, 0.03, pow(p.y, 0.8)) * (0.62 + 0.38 * smoothstep(0., 0.16, p.y)); float d = abs(p.x) / w, q = n(vec2(p.x * 3.1 + s * 2., p.y * 3.6 - tt * 4.6));
  float b = (1. - smoothstep(0.5, 1.05, d + q * 0.75 * (0.25 + p.y))) * smoothstep(1., 0.5, p.y + q * 0.4) * smoothstep(0., 0.05, p.y); float a = b * vS.y; if (a < 0.015) discard;
  float core = 1. - smoothstep(0.05, 0.8, d + p.y * 1.15 + q * 0.3); vec3 c = mix(vec3(1.7, 0.2, 0.03), vec3(2.3, 0.95, 0.12), smoothstep(0.1, 0.75, b * (1.15 - p.y * 0.8))); c = mix(c, vec3(2.8, 2.3, 1.2), core); gl_FragColor = vec4(c * a, a * 0.72); }`;
const NFLAME = 220;
class Flames {
  constructor() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(NFLAME * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(NFLAME * 3), 3); g.setAttribute('fp', this.a); g.setAttribute('fo', this.b); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: FLAME_VS, fragmentShader: FLAME_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
    this.m = new THREE.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.visible = false; this.L = [];
  }
  update(dt) {
    this.mat.uniforms.t.value = (this.mat.uniforms.t.value + dt) % 1000; if (!this.L.length) { this.m.visible = false; return; }
    let n = 0; for (const f of this.L) { f.t += dt; if (f.t < 0) continue; const u = f.t / f.life; if (u >= 1 || (f.e && !f.e.alive)) { f.gone = true; continue; } if (n >= NFLAME) break; const k = Math.min(1, f.t / 0.16) * Math.min(1, (1 - u) * 3.2), P = f.e ? f.e.pos : null; this.a.setXYZW(n, (P ? P.x : 0) + f.x, (P ? P.y : 0) + f.y, (P ? P.z : 0) + f.z, f.s); this.b.setXYZ(n, f.seed, Math.min(1, k * 1.4), 0.35 + 0.65 * k); n++; }
    this.L = this.L.filter(f => !f.gone); this.m.geometry.instanceCount = n; this.m.visible = n > 0; this.a.needsUpdate = true; this.b.needsUpdate = true;
  }
}

export class SpellFX {
  constructor(app) { this.app = app; this.live = []; this.G = shapes(); this.F = new Flames(); }
  // a flame (s: how tall, life; e: the creature it burns on, x y z are then from its feet; wait: comes up a little later)
  flame(x, y, z, o = {}) { if (this.F.m.parent !== this.scene) this.scene.add(this.F.m); if (this.F.L.length < NFLAME) this.F.L.push({ x, y, z, s: o.s || 1, life: o.life || 1, e: o.e || null, t: -(o.wait || 0), seed: Math.random() }); }
  get scene() { return this.app.scene; }
  // o: { m, life, tick(u, dt, o), end() }: something that lives for a while (life: Infinity until o.dead)
  add(o) { o.t = 0; if (o.m) this.scene.add(o.m); this.live.push(o); return o; }
  // (one that ends itself in its own tick is cleared away as well, in the same step)
  update(dt) {
    this.F.update(dt); let gone = false;
    for (const o of this.live) { if (!o.dead) { o.t += dt; const u = o.t / o.life; if (u >= 1) o.dead = true; else if (o.tick) o.tick(u, dt, o); } if (o.dead) { gone = true; if (o.end) o.end(); if (o.m) o.m.removeFromParent(); if (o.free) o.free(); } }
    if (gone) this.live = this.live.filter(o => !o.dead);
  }
  clear() { for (const o of this.live) { if (o.m) o.m.removeFromParent(); if (o.free) o.free(); } this.live.length = 0; this.F.L.length = 0; this.F.m.visible = false; }
  // ---------- light on the ground ----------
  ring(x, y, z, o = {}) {
    const R = o.r || 6, D = new Disc(this.app, 'ring', R, o.color || '#ffffff', { k: o.k ?? 1.7, w: (o.width || 0.5) / R, nr: Math.max(5, Math.min(10, Math.round(R * 1.2))) }); D.lay(x, z, y);
    return this.add({ m: D.m, life: o.life || 0.5, free: () => D.dispose(), tick: (u) => { const e = 1 - Math.pow(1 - u, 2.2); D.uni.u.value = lerp((o.r0 || 0.3) / R, 0.94, e); D.uni.a.value = Math.pow(1 - u, 1.1) * (o.a ?? 1); D.uni.t.value += 0.016; } });
  }
  crack(x, y, z, o = {}) { const R = o.r || 4, D = new Disc(this.app, 'crack', R, o.color || '#ffb060', { k: o.k ?? 2, w: Math.random() * 90, nr: 7, na: 44 }); D.lay(x, z, y); return this.add({ m: D.m, life: o.life || 1.1, free: () => D.dispose(), tick: (u) => { D.uni.u.value = Math.min(1, u * 7); D.uni.a.value = 1 - smooth(0.25, 1, u); } }); }
  // (a circle that stays; move it with .at(x, y, z), let it go with .fade())
  circle(kind, R, color, o = {}) {
    const D = new Disc(this.app, kind, R, color, { k: o.k ?? 1.6, w: o.w ?? 0, nr: o.nr || 7 }); let out = 0, a = 0;
    const L = this.add({ m: D.m, life: Infinity, D, free: () => D.dispose(), at: (x, y, z) => D.lay(x, z, y), fade: () => { out = 0.0001; }, tick: (u, dt) => { a = Math.min(1, a + dt * 4); if (out) { out += dt * 3; if (out >= 1) L.dead = true; } D.uni.u.value = 0.98 * (1 - Math.pow(1 - a, 3)); D.uni.a.value = a * (1 - out) * (o.a ?? 1); D.uni.t.value += dt; } }); return L;
  }
  // a ring that runs out along the ground, with a low crest of light standing on it (so it is plain how high to jump).
  // set(r): how far it has come; fade()
  wavefront(x, y, z, R, color, h = 0.6) {
    const L = this.circle('front', R, color, { k: 1.9, nr: 9 }), D = L.D, N = 72, p = new Float32Array((N + 1) * 6), v = new Float32Array((N + 1) * 2), id = [], g = new THREE.BufferGeometry(); L.at(x, y, z);
    for (let i = 0; i <= N; i++) { v[i * 2] = 0; v[i * 2 + 1] = 1; if (i < N) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('v', new THREE.BufferAttribute(v, 1)); g.setIndex(id);
    const mat = new THREE.ShaderMaterial({ uniforms: { col: { value: rgb(color).multiplyScalar(1.7) }, a: D.uni.a }, vertexShader: 'attribute float v; varying float vV; void main(){ vV = v; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 col; uniform float a; varying float vV; void main(){ float k = pow(1. - vV, 1.7) * .75 + exp(-pow((vV - .93) / .05, 2.)) * .35; gl_FragColor = vec4(col * k * a, k * a); }', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; D.m.add(m); const free = L.free; L.free = () => { g.dispose(); mat.dispose(); free(); };
    // (the ground's height at any place on the sheet, from the sheet's own points)
    const at = (a, r) => { const q = r / R * D.NR, i = Math.min(D.NR - 1, Math.max(0, Math.floor(q - 1e-6))), f = q - i, u = ((a / TAU) % 1 + 1) % 1 * D.NA, j = Math.floor(u) % D.NA, j2 = (j + 1) % D.NA, w = u - Math.floor(u), P = D.p, h = (ii, jj) => P[(ii < 0 ? 0 : 1 + ii * D.NA + jj) * 3 + 1]; return lerp(lerp(h(i - 1, j), h(i - 1, j2), w), lerp(h(i, j), h(i, j2), w), f); };
    L.set = (r) => { D.uni.w.value = r / R; const hh = h * Math.min(1, r / 1.5); for (let i = 0; i <= N; i++) { const a = i / N * TAU, X = Math.sin(a) * r, Z = Math.cos(a) * r, y0 = at(a, Math.min(r, R * 0.999)), k = i * 6; p[k] = p[k + 3] = X; p[k + 2] = p[k + 5] = Z; p[k + 1] = y0 - 0.1; p[k + 4] = y0 + hh * (0.86 + 0.14 * Math.sin(i * 1.7 + r * 3)); } g.attributes.position.needsUpdate = true; }; L.set(0.1); return L;
  }
  // a blade of shadow standing on the ground from the middle out to the rim (n: how many, evenly apart), low enough to jump.
  // set(angle, risen 0..1, dir); fade()
  sweep(x, y, z, R, color, n = 1, h = 0.62) {
    const L = this.circle('sweep', R, color, { k: 1.9, nr: 9 }), D = L.D, N = 22, S = [[-0.24, 0], [0, 1], [0.24, 0]], p = new Float32Array(n * (N + 1) * 9), v = [], q = [], id = [], g = new THREE.BufferGeometry(); L.at(x, y, z); D.uni.n.value = n;
    for (let b = 0; b < n; b++) for (let i = 0; i <= N; i++) { const k = (b * (N + 1) + i) * 3; v.push(0, 1, 0); q.push(i / N, i / N, i / N); if (i < N) id.push(k, k + 1, k + 3, k + 3, k + 1, k + 4, k + 1, k + 2, k + 4, k + 4, k + 2, k + 5); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('v', new THREE.Float32BufferAttribute(v, 1)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(id);
    const mat = new THREE.ShaderMaterial({ uniforms: { col: { value: rgb(color).multiplyScalar(1.8) }, a: D.uni.a, t: D.uni.t }, vertexShader: 'attribute float v, q; varying float vV, vQ; void main(){ vV = v; vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec3 col; uniform float a, t; varying float vV, vQ; void main(){ float f = .5 + .5 * sin(vQ * 58. - t * 8. + sin(vV * 7. + t * 3.) * 1.5), e = smoothstep(0., .05, vQ) * smoothstep(1., .97, vQ); float k = smoothstep(.62, 1., vV) * 1.15 + pow(f, 4.) * .3 * vV + (1. - vV) * .1; gl_FragColor = vec4((col * k + vec3(.02, 0., .05)) * a * e, (.86 - .3 * vV * f) * a * e); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, toneMapped: false });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; D.m.add(m); const free = L.free; L.free = () => { g.dispose(); mat.dispose(); free(); };
    const E = this.app.era, y0 = y; L.set = (ang, k, dir = 1) => {
      D.uni.w.value = ang / TAU; D.uni.s.value = dir; D.uni.g.value = k;
      for (let b = 0; b < n; b++) { const a = ang + b * TAU / n, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i <= N; i++) { const r = lerp(0.6, R * 0.99, i / N), X = s * r, Z = c * r, o = (b * (N + 1) + i) * 9; let G = E.groundAt(x + X, z + Z); const w = E.waterAt(x + X, z + Z); if (w > G) G = w; if (Math.abs(G - y0) > 0.35 * r + 1) G = y0; G -= y0;
        S.forEach(([sd, up], j) => { p[o + j * 3] = X + c * sd; p[o + j * 3 + 2] = Z - s * sd; p[o + j * 3 + 1] = G - 0.08 + up * h * k * (0.9 + 0.1 * Math.sin(i * 1.9 + D.uni.t.value * 7)); }); } } g.attributes.position.needsUpdate = true; }; L.set(0, 0); return L;
  }
  // ---------- lightning from a to b ----------
  bolt(a, b, o = {}) {
    const N = 11, F = o.forks ?? 2, seg = N + F * 4, p = new Float32Array(seg * 12 * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const mat = glowMat(o.color || '#cfe4ff', { k: o.k ?? 3, add: true, opacity: 1, double: true, nofog: true });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 8; const A = a.clone(), B = b.clone(), w = o.width || 0.07; let next = 0;
    const strip = (P, wd, k) => { for (let i = 0; i < P.length - 1; i++) { const s = P[i], e = P[i + 1]; _a.subVectors(e, s).normalize(); _b.crossVectors(_a, UP); if (_b.lengthSq() < 1e-4) _b.set(1, 0, 0); _b.normalize(); _c.crossVectors(_a, _b); const w0 = wd * (1 - i / P.length * 0.5), w1 = wd * (1 - (i + 1) / P.length * 0.5); for (const n of [_b, _c]) { const q = [[s, -w0], [s, w0], [e, -w1], [s, w0], [e, w1], [e, -w1]]; for (const [v, ww] of q) { p[k++] = v.x + n.x * ww; p[k++] = v.y + n.y * ww; p[k++] = v.z + n.z * ww; } } } return k; };
    const jag = () => { const L = A.distanceTo(B), amp = (o.amp ?? 0.09) * L, P = []; for (let i = 0; i <= N; i++) { const t = i / N, s = Math.sin(t * Math.PI) * amp; P.push(new V(lerp(A.x, B.x, t) + rand(-s, s), lerp(A.y, B.y, t) + rand(-s, s), lerp(A.z, B.z, t) + rand(-s, s))); } let k = strip(P, w, 0); for (let f = 0; f < F; f++) { const s = P[2 + Math.floor(Math.random() * (N - 4))], Q = [s.clone()]; const dx = rand(-1, 1), dy = rand(-1, 0.4), dz = rand(-1, 1); for (let i = 1; i <= 4; i++) Q.push(new V(s.x + dx * i * L * 0.05 + rand(-0.1, 0.1), s.y + dy * i * L * 0.05 + rand(-0.1, 0.1), s.z + dz * i * L * 0.05 + rand(-0.1, 0.1))); k = strip(Q, w * 0.55, k); } p.fill(0, k); g.attributes.position.needsUpdate = true; };
    jag(); return this.add({ m, life: o.life || 0.2, free: () => { g.dispose(); mat.dispose(); }, tick: (u, dt) => { next -= dt; if (next <= 0) { next = 0.045; jag(); } mat.opacity = 1 - u * u; } });
  }
  // ---------- a slash hanging in the air (an echo in time, a copy's cut) ----------
  slash(x, y, z, o = {}) {
    const mat = glowMat(o.color || '#8dffc8', { k: o.k ?? 2, add: true, opacity: 0.9, double: true }), m = new THREE.Mesh(this.G.slash, mat); m.position.set(x, y, z); m.rotation.set(rand(-0.7, 0.7) + (o.tilt || 0), o.yaw ?? rand(0, TAU), rand(-0.6, 0.6)); const S = o.size || 1.3, dir = Math.random() < 0.5 ? 1 : -1;
    return this.add({ m, life: o.life || 0.26, free: () => mat.dispose(), tick: (u) => { m.scale.setScalar(S * (0.7 + u * 0.5)); m.rotateY(dir * 0.12); mat.opacity = 0.9 * (1 - u) * (1 - u); } });
  }
  // a ball of light that swells and is gone
  flash(x, y, z, color, size = 3, life = 0.18) { const c = rgb(color); this.app.fx.one('star', x, y, z, 0, 0, 0, { life, scale: size * 3.3, col: [c.r * 2.6, c.g * 2.6, c.b * 2.6] }); }
  // ---------- ice ----------
  // a block round a creature (r: how wide, h: how tall)
  block(r, h) { const m = new THREE.Mesh(this.G.block, this.G.blockMat); m.scale.set(r * 1.25, h * 0.62, r * 1.25); m.renderOrder = 3; this.scene.add(m); return m; }
  shatter(x, y, z, k = 1) { const fx = this.app.fx; fx.burst('spark', x, y, z, 16 * k, 7, { col: [1.6, 2.6, 3.2], up: 0.6 }); fx.burst('splash', x, y, z, 12 * k, 5, { col: [0.85, 0.96, 1], up: 0.7, scale: 1.5 }); fx.burst('mist', x, y, z, 2, 1, { scale: 0.35, col: [0.85, 0.95, 1] }); }
  // a field of crystals that shoots up, spreading out from (x, z): list of [x, z, height, delay]
  iceField(list, life, onUp) {
    const N = list.length, m = new THREE.InstancedMesh(this.G.ice, this.G.iceMat, N); m.castShadow = true; m.frustumCulled = false; const E = this.app.era, D = list.map(([x, z, h, d], i) => ({ x, z, y: E.groundAt(x, z), h, d, r: Math.random() * TAU, up: false })); let gone = 0;
    const set = () => { D.forEach((c, i) => { const u = clamp((L.t - c.d) / 0.16, 0, 1), k = u <= 0 ? 0 : (1 + Math.sin(u * Math.PI) * 0.25) * (1 - Math.pow(1 - u, 3)), s = c.h * (1 - gone); _q.setFromAxisAngle(UP, c.r); m.setMatrixAt(i, _m.compose(_a.set(c.x, c.y - 0.1, c.z), _q, _s.set(s * (0.7 + 0.3 * k), Math.max(0.001, s * k), s * (0.7 + 0.3 * k)))); if (u > 0 && !c.up) { c.up = true; if (onUp) onUp(c, i); } }); m.instanceMatrix.needsUpdate = true; };
    const L = this.add({ m, life, D, tick: (u) => { if (u > 0.86) gone = (u - 0.86) / 0.14; set(); }, free: () => m.dispose() }); set(); return L;
  }
  // ---------- water: the wave (moved by whoever made it) ----------
  wave() { const m = new THREE.Mesh(this.G.wave, this.G.waveMat); m.castShadow = true; m.scale.set(1, 0.01, 1); m.frustumCulled = false; return this.add({ m, life: Infinity }); }
  // ---------- wind ----------
  funnel(color = '#d6fff4') { const mat = lightMat(FUNNEL_FS, color, 0.95), m = new THREE.Mesh(this.G.funnel, mat); m.frustumCulled = false; m.renderOrder = 6; return this.add({ m, life: Infinity, mat, free: () => mat.dispose(), tick: (u, dt) => { mat.uniforms.t.value += dt; m.rotation.y -= dt * 5; } }); }
  // ---------- morning: a beam along +z of its group ----------
  beam(len, r, color = '#ffd870') { const g = new THREE.CylinderGeometry(r, r * 0.55, len, 22, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2); const mat = lightMat(BEAM_FS, color, 2.3), m = new THREE.Mesh(g, mat), mat2 = lightMat(BEAM_FS, '#fff0c0', 1.7), core = new THREE.Mesh(g, mat2); core.scale.set(0.42, 0.42, 1); m.add(core); m.frustumCulled = core.frustumCulled = false; m.renderOrder = 7; return this.add({ m, life: Infinity, mat, set: (a) => { mat.uniforms.a.value = mat2.uniforms.a.value = a; }, free: () => { g.dispose(); mat.dispose(); mat2.dispose(); }, tick: (u, dt) => { mat.uniforms.t.value += dt; mat2.uniforms.t.value += dt * 1.3; } }); }
  // ---------- a ring of flowers ----------
  flowers(list) {
    const N = list.length, g = new THREE.Group(), E = this.app.era, S = this.G, a = new THREE.InstancedMesh(S.stalk, S.stalkMat, N), b = new THREE.InstancedMesh(S.petals, S.petalMat, N), c = new THREE.InstancedMesh(S.heart, S.heartMat, N), cols = ['#ff9ad0', '#ffd66b', '#a8d8ff', '#ffb08a', '#d6a0ff', '#fff2b0']; for (const m of [a, b, c]) { m.frustumCulled = false; m.castShadow = m !== c; g.add(m); }
    const D = list.map(([x, z, s, d], i) => { b.setColorAt(i, rgb(cols[i % cols.length])); return { x, z, y: E.groundAt(x, z), s, d, r: Math.random() * TAU }; }); let out = 0;
    const L = this.add({ m: g, life: Infinity, D, fade: () => { out = out || 0.0001; }, free: () => { a.dispose(); b.dispose(); c.dispose(); }, tick: (u, dt) => { const cam = this.app.cam && this.app.cam.cam ? this.app.cam.cam.position : this.app.camera ? this.app.camera.position : null; if (out) { out += dt * 1.6; if (out >= 1) L.dead = true; } D.forEach((f, i) => { const k = clamp((L.t - f.d) / 0.5, 0, 1), e = k <= 0 ? 0.001 : (1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2)) * (1 - out) * (0.3 + 0.7 * smooth(2.2, 5.2, cam ? Math.hypot(cam.x - f.x, cam.z - f.z) : 9)), sw = Math.sin(L.t * 1.9 + i) * 0.07; _q.setFromEuler(new THREE.Euler(sw, f.r, sw * 0.7)); _m.compose(_a.set(f.x, f.y, f.z), _q, _s.setScalar(Math.max(0.001, f.s * e))); a.setMatrixAt(i, _m); b.setMatrixAt(i, _m); c.setMatrixAt(i, _m); }); for (const m of [a, b, c]) m.instanceMatrix.needsUpdate = true; } }); return L;
  }
  // ---------- bars of sound rising in a ring ----------
  bars(x, y, z, R, n, o = {}) {
    const mat = glowMat('#ffffff', { k: 1.7, opacity: 0.92, add: true }), m = new THREE.InstancedMesh(this.G.bar, mat, n); m.frustumCulled = false; const cols = ['#ff5ac8', '#ff9a3a', '#ffe14a', '#7dffb0', '#4af0ff', '#a45cff'], E = this.app.era, D = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; let h = E.groundAt(px, pz); if (Math.abs(h - y) > R * 0.5 + 1) h = y; D.push({ x: px, y: h, z: pz, a, h: (o.h || 2) * (0.55 + Math.random() * 0.6) }); m.setColorAt(i, rgb(cols[(i + (o.shift || 0)) % cols.length])); }
    return this.add({ m, life: o.life || 0.62, free: () => { m.dispose(); mat.dispose(); }, tick: (u) => { const k = Math.sin(Math.min(1, u * 1.25) * Math.PI); D.forEach((b, i) => { _q.setFromAxisAngle(UP, b.a); m.setMatrixAt(i, _m.compose(_a.set(b.x, b.y - 0.1, b.z), _q, _s.set(1, Math.max(0.001, b.h * k * (0.8 + 0.2 * Math.sin(u * 40 + i * 2))), 1))); }); m.instanceMatrix.needsUpdate = true; mat.opacity = 0.92 * (1 - smooth(0.6, 1, u)); } });
  }
  // ---------- a dome that swallows the light ----------
  dome(R, color = '#8a3ae0') { const mat = lightMat(GHOST_FS, color, 0.8, THREE.DoubleSide), g = new THREE.SphereGeometry(R, 36, 18, 0, TAU, 0, Math.PI * 0.56), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; return this.add({ m, life: Infinity, mat, free: () => { g.dispose(); mat.dispose(); }, tick: (u, dt) => { mat.uniforms.t.value += dt * 0.2; } }); }
  // ---------- a copy of Sprig made of light (with blades if there are any) ----------
  ghost(color, weapon) {
    const mat = lightMat(GHOST_FS, color, 1.5), g = new THREE.Group(), b = new THREE.Mesh(this.G.ghost, mat); g.add(b); const hm = glowMat(color, { k: 2, add: true, opacity: 0.8 }), hg = new THREE.SphereGeometry(0.1, 8, 6), hands = [-1, 1].map(s => { const h = new THREE.Mesh(hg, hm); h.position.set(s * 0.46, 0.5, 0.14); g.add(h); if (weapon) { const w = new THREE.Mesh(this.G.slash, hm); w.scale.set(0.4, 0.4, 0.4); w.rotation.set(0, s * 0.5, 1.4); w.position.set(0, 0.1, 0.3); h.add(w); } return h; });
    return { g, hands, mat, set: (a) => { mat.uniforms.a.value = a; hm.opacity = 0.8 * a; }, tick: (dt) => { mat.uniforms.t.value += dt; }, free: () => { g.removeFromParent(); mat.dispose(); hm.dispose(); hg.dispose(); } };
  }
  // where Sprig just was (a dash leaves these behind)
  shadow(x, y, z, yaw, color, life = 0.35) { const G2 = this.ghost(color); G2.g.position.set(x, y, z); G2.g.rotation.y = yaw; return this.add({ m: G2.g, life, tick: (u, dt) => { G2.tick(dt); G2.set(Math.pow(1 - u, 1.4)); }, free: G2.free }); }
}
