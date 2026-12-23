// The places of the Sky Isles that only wings can reach, each with a Sunpearl in it (what happens there is in
// game/sunpearls.js):
//   Dragonrest      the first dragon lay down here and turned to stone; its ribs are as high as a church
//   The Moonwell    a pond that swallowed a piece of the night, far out in the east
//   The Old Dock    a harbour for balloon-boats, hanging on chains in the shade under Aerie
//   Hall of Winds   seven nests on a cloud above all the weather, and five crystal bells
//   The Crown       a ring of light high over the temple's golden dome
//   The grotto      behind the high waterfall of the Cascades
//   Glass Needle    the tallest crystal in the Hollows
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, merge, tint, TAU, clamp, lerp, damp, smooth, U, GLSL_COMMON } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { paint } from './landmarks.js';
import * as T from './sky_terrain.js';
import { clearAt, clearGrass } from './sky_layout.js';

const V = THREE.Vector3, _v = new V(), _c = new THREE.Color(), PI = Math.PI;
const cyl = (r0, r1, h, seg = 14, open = false) => new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };

// a place with its own middle and direction (+z is its front); parts are collected and become one mesh each
class Site {
  constructor(scene, cols, x, y, z, yaw) {
    Object.assign(this, { scene, cols, x, y, z, yaw, c: Math.cos(yaw), s: Math.sin(yaw), P: {} });
    this.g = new THREE.Group(); this.g.position.set(x, y, z); this.g.rotation.y = yaw; scene.add(this.g);
  }
  w(lx, ly, lz, out = new V()) { return out.set(this.x + lx * this.c + lz * this.s, this.y + ly, this.z - lx * this.s + lz * this.c); }
  put(k, g) { (this.P[k] || (this.P[k] = [])).push(g); return g; }
  cyl(lx, lz, r, y0, y1, o) { const p = this.w(lx, 0, lz, _v); return this.cols.cyl(p.x, p.z, r, this.y + y0, this.y + y1, o); }
  box(lx, lz, hx, hz, rot, y0, y1, o) { const p = this.w(lx, 0, lz, _v); return this.cols.box(p.x, p.z, hx, hz, -(this.yaw + rot), this.y + y0, this.y + y1, o); }
  mesh(k, mat, shadow = true, into = this.g) { const L = this.P[k]; if (!L || !L.length) return null; const m = new THREE.Mesh(merge(L), mat); m.castShadow = shadow; m.receiveShadow = shadow; into.add(m); delete this.P[k]; return m; }
}
// old stone: green near the ground, and cushions of moss where rain can lie on it
function mossy(g, y0, y1, hex = '#7fa858', up = 0.8) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, M = new THREE.Color(hex);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 1.3 + y * 0.5) * Math.cos(z * 0.55 - x * 0.35), k = Math.min(0.94, (1 - smooth(y0, y1, y)) * (0.35 + 0.75 * q) + up * smooth(0.45, 0.92, n.getY(i)) * smooth(0.42, 0.72, q)); if (k > 0) c.setXYZ(i, lerp(c.getX(i), M.r, k), lerp(c.getY(i), M.g, k), lerp(c.getZ(i), M.b, k)); }
  return g;
}
// one puff of cloud (flat below, with a darker foot), for the clouds' own shader
function cloudPuff() { const g = blobGeo(1, 37, 2, 0.32, 0.9, 1.5), p = g.attributes.position, sh = new Float32Array(p.count); for (let i = 0; i < p.count; i++) sh[i] = smooth(-0.7, 0.75, p.getY(i)); g.setAttribute('shade', new THREE.BufferAttribute(sh, 1)); return g; }
const smoothN = (g) => { g.computeVertexNormals(); return g; };

// ---------- a Sunpearl: the first sunrise, inside a pearl ----------
const PEARL_V = `varying vec3 vN; varying vec3 vW; varying vec3 vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PEARL_F = `uniform float uK; varying vec3 vN; varying vec3 vW; varying vec3 vP;
${GLSL_COMMON}
void main(){
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float d = max(dot(n, v), 0.), f = 1. - d;
  float h = vP.y + .16 * sin(vP.x * 4. + uTime * .7) + .1 * sin(vP.z * 5. - uTime * .9);
  vec3 c = mix(vec3(1., .3, .42), vec3(1., .72, .28), smoothstep(-.75, .15, h)); c = mix(c, vec3(.55, .82, 1.), smoothstep(.2, 1., h) * .75);
  c += vec3(1.3, 1., .55) * pow(d, 5.) * (.8 + .2 * sin(uTime * 1.6));
  c += (.5 + .5 * cos(vec3(0., 2.1, 4.2) + f * 7.)) * f * f * .8;
  gl_FragColor = vec4(c * uK, 1.);
}`;
let halo = null;
export function haloTex() {
  if (halo) return halo; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), G = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  G.addColorStop(0, 'rgba(255,240,200,1)'); G.addColorStop(0.18, 'rgba(255,205,120,.55)'); G.addColorStop(0.45, 'rgba(255,150,120,.16)'); G.addColorStop(1, 'rgba(255,140,120,0)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128);
  halo = new THREE.CanvasTexture(c); halo.colorSpace = THREE.SRGBColorSpace; return halo;
}
export class Pearl {
  constructor(scene, r = 0.46) {
    this.g = new THREE.Group(); this.r = r; this.k = 1; this.t = Math.random() * 9; this.p = new V(); scene.add(this.g);
    this.m = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), new THREE.ShaderMaterial({ vertexShader: PEARL_V, fragmentShader: PEARL_F, uniforms: Object.assign({ uK: { value: 1.5 } }, U), toneMapped: false })); this.m.scale.setScalar(r); this.g.add(this.m);
    this.h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false })); this.h.renderOrder = 8; this.g.add(this.h);
  }
  set(p) { this.p.copy(p); this.g.position.copy(p); return this; }
  show(on) { this.g.visible = !!on; }
  // cam: seen from far away its light is a little bigger, so it can be made out like a star
  update(dt, cam, bob = 0.14) { if (!this.g.visible) return; this.t += dt; this.g.position.set(this.p.x, this.p.y + Math.sin(this.t * 1.5) * bob, this.p.z); this.m.rotation.y = this.t * 0.4; const d = cam ? cam.position.distanceTo(this.g.position) : 0; this.h.scale.setScalar(this.r * (6 + 0.6 * Math.sin(this.t * 2.3)) + clamp((d - 40) * 0.022, 0, 9)); this.h.material.opacity = 0.75 * this.k; this.m.material.uniforms.uK.value = 1.1 + 0.4 * this.k; }
}

// ---------- 1. Dragonrest ----------
export const RIBS = 9;
function buildDragonrest(scene, cols) {
  const I = T.BYID.dragonrest, S = new Site(scene, cols, I.x, T.height(I.x, I.z), I.z, Math.atan2(0.86, 0.51)), R = rng(71), A = '#f0e7d3', B = '#b7a88f';
  const bone = (g, f = 0.45, seed = 1, k = 'bone') => S.put(k, mossy(paint(g, A, B, f, seed), 0.2, 7));
  // the ribs: nine arches, the middle ones the highest; each has a line of light in it that wakes when it sings
  const ribs = []; const top = [];
  for (let i = 0; i < RIBS; i++) {
    const sn = Math.sin(PI * (0.1 + 0.8 * i / (RIBS - 1))), h = 12.5 + 10 * sn, w = 8.5 + 6.5 * sn, z0 = 24 - i * 6, line = []; top.push([0, h + 0.7, z0]);
    for (const s of [1, -1]) {
      const pts = [], ln = [];
      for (let k = 0; k <= 20; k++) { const t = k / 20, f = t * PI * 0.55, x = s * w * Math.sin(f), y = (h + 2) * Math.cos(f) - 2, z = z0 - 3.4 * t * t + Math.sin(t * PI) * 1.1, r = (1.05 - 0.5 * t) * (0.85 + 0.15 * sn) * (1 + 0.16 * Math.sin(t * PI)); pts.push([x, y, z, r]); const ix = -x, iy = h * 0.35 - y, l = Math.hypot(ix, iy) || 1; if (t < 0.97) ln.push([x + ix / l * r, y + iy / l * r, z, 0.13]); }
      bone(tubeGeo(pts, 10, true), 0.45, i + s); line.push(tubeGeo(ln, 5, true)); S.cyl(s * w * 0.99, z0 - 3, 1.0, -2, 7);
    }
    bone(at(blobGeo(1.75 + sn * 0.4, 60 + i, 2, 0.3, 0.9, 1.4), 0, h + 0.6, z0), 0.5, i);
    const mat = glowMat('#8fe8ff', { k: 0.0 }), m = new THREE.Mesh(merge(line), mat); S.g.add(m); m.visible = false;
    ribs.push({ z: z0 - 1, h, w, mat, m, k: 0 });
  }
  // the back: a row of plates standing on it like sails
  for (let i = 0; i < RIBS * 2 - 1; i++) { const u = i / (RIBS * 2 - 2), j = u * (RIBS - 1), a = Math.floor(j), f = j - a, p = top[a], q = top[Math.min(RIBS - 1, a + 1)], h = 3.2 + 3.4 * Math.sin(PI * (0.12 + 0.76 * u)), g = new THREE.ConeGeometry(1.15, h, 4, 3); g.scale(0.34, 1, 1); bone(at(smoothN(g), 0, lerp(p[1], q[1], f) + h * 0.42, lerp(p[2], q[2], f) - 0.7, -0.32), 0.6, i); }
  bone(tubeGeo(top.map(p => [p[0], p[1], p[2], 1.05]), 9), 0.4, 3);
  // neck and tail, bone by bone
  const chain = (pts, r0, r1, n, seed) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new V(...p))); const L = []; for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t), r = lerp(r0, r1, t); L.push([p.x, p.y, p.z, r * 0.62]); if (r > 0.3) bone(at(blobGeo(r, seed + i, 1, 0.3, 0.92, 1.4), p.x, p.y, p.z), 0.6, i); if (r > 0.45 && i % 2 === 0) { const g = new THREE.ConeGeometry(r * 0.5, r * 2.3, 4); g.scale(0.4, 1, 1); bone(at(g, p.x, p.y + r * 1.5, p.z - 0.2, -0.3), 0.6, i); } } bone(tubeGeo(L, 7, true), 0.5, seed); };
  // (both bend away to the side, so there is a straight way through all the ribs with wings spread)
  chain([[0, 15.6, 24], [3.4, 16.4, 28.5], [10, 14.2, 33], [17, 9.2, 37.5], [21.6, 5.6, 42.5]], 1.7, 1.45, 11, 100);
  chain([[0, 15.6, -24], [-4, 15.2, -28.5], [-11, 11.6, -34], [-19, 6.2, -40], [-27, 2.2, -47], [-36, 1.0, -54], [-46, 0.6, -58], [-57, 0.3, -58]], 1.7, 0.24, 28, 140);
  // legs folded under it, and one great wing on each side, its fingers fanned out in the grass
  const leg = (pts, r) => { bone(tubeGeo(pts.map((p, i) => [...p, r * (i % 2 ? 0.85 : 1.15)]), 8, true), 0.5, pts[0][0]); for (const p of pts.slice(1, -1)) bone(at(blobGeo(r * 1.6, Math.round(p[0] * 3 + 50), 1, 0.25), ...p), 0.5, p[2]); };
  for (const s of [1, -1]) {
    leg([[s * 5, 9, 23], [s * 9, 8, 27], [s * 14, 5, 31], [s * 13, 2.6, 36], [s * 12, 0.7, 41]], 0.95); leg([[s * 5.5, 8.5, -24], [s * 10, 8, -20], [s * 16, 5.4, -15], [s * 17.5, 2.6, -22], [s * 17, 0.7, -29]], 1.05);
    for (const [px, pz, d] of [[12, 41, 1], [17, -29, -1]]) for (let k = -1; k <= 1; k++) { bone(tubeGeo([[s * px, 0.8, pz, 0.6], [s * px + k * 1.5, 0.7, pz + d * 2.6, 0.42], [s * px + k * 1.9, 0.15, pz + d * 4.6, 0.1]], 6), 0.6, k); }
    S.cyl(s * 14, 31, 1.6, -1, 6.4); S.cyl(s * 16, -15, 1.7, -1, 6.6); S.cyl(s * 12.5, 39, 1.4, -1, 1.7, { shelf: true }); S.cyl(s * 17, -27, 1.5, -1, 1.7, { shelf: true });
    const el = [s * 26, 7.2, 8], wr = [s * 38, 1.0, 24]; leg([[s * 6, 14, 20], [s * 15, 12.5, 14], el, [s * 33, 3.6, 17], wr], 0.85); S.cyl(el[0], el[2], 1.2, -1, 8); S.cyl(wr[0], wr[2], 1.4, -1, 2.2, { shelf: true });
    for (const [ex, ez, mx, mz] of [[54, 12, 48, 21], [56, -8, 50, 8], [49, -28, 45, -4], [35, -38, 37, -12]]) bone(tubeGeo([[...wr, 0.62], [s * mx, 1.3, mz, 0.42], [s * (mx + ex) / 2, 0.8, (mz + ez) / 2, 0.3], [s * ex, 0.1, ez, 0.06]], 6), 0.6, ex);
  }
  const SK = { x: 22.6, z: 45, a: 0.42 }, sk3 = (d, o = 0) => [SK.x + Math.sin(SK.a) * d + Math.cos(SK.a) * o, SK.z + Math.cos(SK.a) * d - Math.sin(SK.a) * o];      // (d metres in front of the skull's root, o to its left)
  // the skull: the upper half lifts its head a little when the ribs have sung
  const J = new THREE.Group(); J.position.set(SK.x, 2.3, SK.z); J.rotation.y = SK.a; S.g.add(J); const H = new THREE.Group(); J.add(H); const sk = (g, f = 0.5, seed = 1) => S.put('skull', mossy(paint(g, A, B, f, seed), -2, 0.8)), jw = (g, seed = 1) => S.put('jaw', mossy(paint(g, A, B, 0.5, seed), -3, -0.4));
  sk(at(blobGeo(3.5, 7, 3, 0.16, 0.86, 1.3), 0, 2.7, 1.8), 0.4, 1); { const g = tubeGeo([[0, 2.2, 2.2, 3.2], [0, 2.1, 5.4, 2.6], [0, 1.8, 8.6, 1.95], [0, 1.5, 11.2, 1.55], [0, 1.4, 12.2, 0.7]], 12); g.scale(1, 0.72, 1); g.translate(0, 0.5, 0); sk(g, 0.4, 2); }
  for (const s of [1, -1]) {
    sk(tubeGeo([[s * 1.2, 3.8, 7, 0.5], [s * 2.6, 4.7, 4.6, 0.7], [s * 3.2, 4.2, 2, 0.75], [s * 2.6, 3.9, -0.6, 0.5]], 7)); sk(tubeGeo([[s * 3.1, 1.0, 1.6, 0.75], [s * 2.9, 0.7, 5, 0.55], [s * 2.1, 0.8, 8.6, 0.35]], 7));
    sk(tubeGeo([[s * 1.7, 4.6, 0.2, 0.95], [s * 3.4, 7.2, -2.8, 0.78], [s * 5.0, 8.7, -7.2, 0.52], [s * 5.7, 8.3, -11.4, 0.28], [s * 5.4, 7.1, -14.6, 0.05]], 9), 1.1, 5); sk(tubeGeo([[s * 3.0, 3.6, -0.6, 0.6], [s * 4.6, 4.4, -3.6, 0.4], [s * 5.6, 4.2, -6.2, 0.05]], 7), 1.1, 6);
    S.put('dark', at(new THREE.SphereGeometry(1.12, 14, 10), s * 2.5, 3.3, 3.5)); S.put('dark', at(new THREE.SphereGeometry(1, 10, 8).scale(0.2, 0.2, 0.52), s * 0.66, 2.16, 11.0, 0.35, 0, 0));
    for (let i = 0; i < 9; i++) { const u = i / 8, g = new THREE.ConeGeometry(0.3 - u * 0.05, 1.5 - Math.abs(u - 0.75) * 0.9, 6); sk(at(g, s * lerp(2.5, 0.75, u * u), -0.25, lerp(4.4, 11.6, u), PI), 1, i); if (i < 8) { const q = new THREE.ConeGeometry(0.24, 1.0, 6); jw(at(q, s * lerp(2.1, 0.75, u * u), -0.75, lerp(4.9, 11.2, u)), i); } }
    jw(tubeGeo([[s * 2.6, 0.5, -0.6, 0.8], [s * 2.5, -1.2, 2.4, 0.85], [s * 2.1, -1.6, 6, 0.7], [s * 1.2, -1.6, 9.6, 0.6], [0, -1.5, 11.6, 0.55]], 8), 3);
  }
  { const g = blobGeo(1, 9, 2, 0.1); g.scale(2.1, 0.4, 5); jw(at(g, 0, -1.75, 6), 4); }
  const mat = worldMat({ vc: true, see: true, wrap: 0.5, rim: 0.7, emissive: '#6fb8d8', ei: 0.0 }), dark = glowMat('#14101a');
  S.mesh('bone', mat); S.mesh('skull', mat, true, H); S.mesh('dark', dark, false, H); S.mesh('jaw', mat, true, J);
  const eyeMat = glowMat('#9ff2ff', { k: 0 }), eyes = new THREE.Mesh(merge([1, -1].map(s => at(new THREE.SphereGeometry(0.42, 10, 8), s * 2.9, 3.35, 3.9))), eyeMat); eyes.visible = false; H.add(eyes);
  S.cyl(...sk3(1.5), 3.4, -1, 7.4); S.cyl(...sk3(6.4), 2.3, -1, 5.6); { const p = S.w(0, 0, 0, _v); clearAt(p.x, p.z, 50, false); for (const [lx, lz] of [[10, 33], [24, 52], [-26, -48], [-48, -58], [40, 6], [-40, 6], [0, 46], [0, -46]]) { const q = S.w(lx, 0, lz, new V()); clearAt(q.x, q.z, 16, false); } }
  { const [lx, lz] = sk3(8.6), q = S.w(lx, 0, lz); clearGrass(q.x, q.z, 3.4); }
  let open = 0;
  return {
    S, ribs, I, mid: S.w(0, 9, 0), pearl: S.w(sk3(8.4)[0], 1.75, sk3(8.4)[1]), land: S.w(sk3(17)[0], 0, sk3(17)[1]), open: false,
    // a point seen from the skull: d in front of it, o to its left, y up
    head: (d, o, y) => { const [lx, lz] = sk3(d, o); return S.w(lx, y, lz); },
    // a point in the old dragon's own space (z along its back: +24 the first rib .. -24 the last)
    local(p, out) { const dx = p.x - S.x, dz = p.z - S.z; return out.set(dx * S.c - dz * S.s, p.y - S.y, dx * S.s + dz * S.c); },
    set(o) { this.open = o; open = o ? 1 : 0; },
    update(t, dt) {
      open = damp(open, this.open ? 1 : 0, 1.1, dt); H.rotation.x = -0.34 * open + (open > 0.02 && open < 0.98 ? Math.sin(t * 31) * 0.006 : 0); const e = open * (0.8 + 0.2 * Math.sin(t * 1.3)); eyes.visible = e > 0.03; eyeMat.color.set('#9ff2ff').multiplyScalar(e * 1.6);
      for (const r of ribs) { r.k = Math.max(0, r.k - dt * (this.open ? 0.12 : 0.22)); const k = Math.max(r.k, open * (0.22 + 0.1 * Math.sin(t * 1.1 - r.z * 0.15))); r.m.visible = k > 0.02; if (r.m.visible) r.mat.color.set('#8fe8ff').multiplyScalar(k * 2.4); }
    }
  };
}

// ---------- 2. the Moonwell ----------
const NIGHT_F = `uniform float uK; varying vec3 vN; varying vec3 vW; varying vec3 vP;
${GLSL_COMMON}
void main(){
  vec3 v = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), v));
  vec2 q = vP.xz * .16 + vP.y * .1; float n = tt_noise(q * 2. + uTime * .12) * .6 + tt_noise(q * 5. - uTime * .09) * .4;
  vec3 c = mix(vec3(.035, .05, .2), vec3(.16, .13, .46), n * n * 1.5) + vec3(.2, .3, .8) * pow(f, 3.) * .5;
  vec2 g = vP.xz * 1.1 + vP.y * .7, i = floor(g), u = fract(g) - .5; float h = tt_hash(i), s = (1. - smoothstep(.0, .16, length(u - (vec2(tt_hash(i + 3.), tt_hash(i + 7.)) - .5) * .6))) * step(.72, h) * (.55 + .45 * sin(uTime * (1. + h * 3.) + h * 40.)); c += vec3(.9, .95, 1.) * s * 1.6;
  gl_FragColor = vec4(tt_fog(c, vW), smoothstep(1. - uK, 1.15 - uK, n + .16) * min(1., uK * 3.) * .96);
}`;
function buildMoonwell(scene, cols, fx) {
  const I = T.BYID.moonwell, P = T.PONDS[4], wy = P[3], S = new Site(scene, cols, P[0], wy, P[1], 0.4), R = rng(83), gyL = (lx, lz) => { const p = S.w(lx, 0, lz, _v); return T.height(p.x, p.z) - wy; };
  // seven tall stones, and on each the moon a little older
  const N = 7, moon = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU + 0.35, lx = Math.sin(a) * 20.5, lz = Math.cos(a) * 20.5, g0 = gyL(lx, lz) - 0.6, h = 6.4 + (i % 2) * 1.2, g = box(2.5, h, 0.95); { const p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setX(k, p.getX(k) * 0.72); } S.put('stone', paint(at(smoothN(g), lx, g0 + h / 2, lz, 0, a), '#5a6a98', '#33406e', 0.7, i)); S.put('stone', paint(at(blobGeo(1.7, 20 + i, 1, 0.3, 0.5), lx, g0 + 0.3, lz), '#4a5a80', '#33406e', 0.9, i)); S.cyl(lx, lz, 1.2, -3, g0 + h);
    // (the face of the stone looks at the water: a thin sickle that grows to a full moon in the fourth, and wanes again)
    const ph = (i - 3) / 3, sh = new THREE.Shape(), n = 22, rr = 0.72; for (let k = 0; k <= n; k++) { const t = -PI / 2 + PI * k / n; sh[k ? 'lineTo' : 'moveTo'](Math.cos(t) * rr, Math.sin(t) * rr); } for (let k = n; k >= 0; k--) { const t = -PI / 2 + PI * k / n; sh.lineTo(Math.cos(t) * rr * (1 - 2 * (1 - Math.abs(ph)) * 0.999) * 1, Math.sin(t) * rr); } const m = new THREE.ShapeGeometry(sh); if (ph > 0) m.rotateY(0); if (ph < 0) m.scale(-1, 1, 1); m.rotateY(a + PI); m.translate(lx - Math.sin(a) * 0.5, g0 + h - 1.7, lz - Math.cos(a) * 0.5); moon.push(m);
  }
  // leaves as big as tables to walk on, and a flat stone in the middle under a sickle of silver
  for (const [a, d, r] of [[0.0, 12.6, 1.7], [0.16, 9.0, 1.9], [-0.12, 5.4, 1.8], [2.3, 11, 1.5], [2.5, 7.2, 1.7], [4.3, 10, 1.6]]) { const lx = Math.sin(a) * d, lz = Math.cos(a) * d, g = new THREE.CylinderGeometry(r, r * 0.93, 0.16, 26, 1, false, a + 0.2, TAU - 0.45); S.put('leaf', paint(at(g, lx, 0.1, lz), '#3f9a86', '#2a6f78', 1.2, a)); S.cyl(lx, lz, r * 0.95, -0.6, 0.2, { shelf: true, noCam: true }); const b = new THREE.ConeGeometry(0.34, 0.6, 7, 1, true); b.rotateX(PI); S.put('bloom', at(b, lx + r * 0.6, 0.46, lz + 0.3)); }
  S.put('stone', paint(at(cyl(2.3, 2.7, 1.6, 20), 0, -0.45, 0), '#7f90c0', '#4a5a90', 0.8, 4)); S.cyl(0, 0, 2.4, -3, 0.36, { shelf: true });
  { const pts = []; for (let k = 0; k <= 20; k++) { const t = k / 20, a = -0.75 + t * 4.3; pts.push([Math.sin(a) * 2.5, 2.7 - Math.cos(a) * 2.5, -0.9, 0.05 + 0.3 * Math.sin(t * PI)]); } S.put('silver', tubeGeo(pts, 8)); }
  S.mesh('stone', worldMat({ vc: true, wrap: 0.4, rim: 0.9, emissive: '#22306a', ei: 0.35 })); S.mesh('leaf', worldMat({ vc: true, wrap: 0.6, rim: 0.6 })); const bloomMat = glowMat('#cfe2ff', { k: 0.4, double: true }); S.mesh('bloom', bloomMat, false);
  const silver = worldMat({ color: '#e6efff', wrap: 0.5, rim: 2.2, emissive: '#9fc0ff', ei: 0.35 }); S.mesh('silver', silver); const moonMat = glowMat('#dfeaff', { k: 0.5, double: true }), mm = new THREE.Mesh(merge(moon), moonMat); S.g.add(mm);
  // night flowers round the shore, shut until the night has gone out of the well
  const fl = [], O = new THREE.Object3D(); for (let i = 0; i < 90; i++) { const a = R() * TAU, d = 16.2 + R() * 8.5, lx = Math.sin(a) * d, lz = Math.cos(a) * d; fl.push([lx, gyL(lx, lz), lz, 0.7 + R() * 0.7, R() * TAU, R() * 0.4]); }
  const pet = []; for (let k = 0; k < 6; k++) { const g = new THREE.ConeGeometry(0.13, 0.42, 5); g.scale(1, 1, 0.35); g.translate(0, 0.2, 0); g.rotateX(0.95); g.rotateY(k / 6 * TAU); g.translate(0, 0.62, 0); pet.push(g); } const st = cyl(0.025, 0.035, 0.62, 5); st.translate(0, 0.31, 0);
  const flMat = glowMat('#a9c8ff', { k: 0.5 }), fm = new THREE.InstancedMesh(merge(pet), flMat, fl.length), sm = new THREE.InstancedMesh(st, worldMat({ color: '#3f8f78', wrap: 0.5 }), fl.length); S.g.add(fm, sm); fm.frustumCulled = sm.frustumCulled = false;
  let bl = -1; const bloom = (k) => { if (Math.abs(k - bl) < 0.004) return; bl = k; fl.forEach(([x, y, z, s, a, ti], i) => { O.position.set(x, y - 0.05, z); O.rotation.set(ti, a, 0); O.scale.setScalar(s); O.updateMatrix(); sm.setMatrixAt(i, O.matrix); const u = clamp(k * 1.6 - (i % 10) * 0.06, 0.12, 1); O.scale.set(s * u, s * (0.8 + 0.2 * u), s * u); O.updateMatrix(); fm.setMatrixAt(i, O.matrix); }); fm.instanceMatrix.needsUpdate = sm.instanceMatrix.needsUpdate = true; };
  // the piece of night over the water
  const dome = new THREE.Mesh(new THREE.SphereGeometry(17, 40, 18, 0, TAU, 0, PI / 2), new THREE.ShaderMaterial({ vertexShader: PEARL_V, fragmentShader: NIGHT_F, uniforms: Object.assign({ uK: { value: 1 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); dome.scale.set(1, 0.5, 1); dome.position.y = -0.4; dome.renderOrder = 5; S.g.add(dome);
  const shine = new THREE.Mesh(new THREE.CircleGeometry(14.4, 48).rotateX(-PI / 2), glowMat('#8fb8ff', { k: 1, add: true, opacity: 0 })); shine.position.y = 0.05; shine.renderOrder = 4; S.g.add(shine);
  const ghost = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40).rotateX(-PI / 2), glowMat('#f4f8ff', { k: 1.2, add: true, opacity: 0 })); ghost.position.set(6.4, 0.07, -5.6); ghost.renderOrder = 5; S.g.add(ghost);
  const em = fx.emitter({ kind: 'firefly', x: P[0], y: wy + 1.6, z: P[1], rate: 0, r: 15, speed: 0.4, up: 0.2, out: 0.3, dy: 3, range: 260, col: [0.9, 1.5, 3] });
  clearAt(P[0], P[1], 25, false); const w = { night: 1 };
  return {
    S, I, wy, mid: new V(P[0], wy, P[1]), pearl: S.w(0, 1.75, 0), night: 1, moonK: 0,
    set(k) { this.night = w.night = k; },
    update(t, dt) {
      w.night = damp(w.night, this.night, 1.6, dt); const k = w.night, o = 1 - smooth(0, 0.5, k); this.moonK = o; dome.visible = k > 0.01; dome.material.uniforms.uK.value = k; dome.rotation.y = t * 0.02;
      shine.material.opacity = o * (0.3 + 0.05 * Math.sin(t * 0.9)); ghost.material.opacity = o * 0.8; ghost.position.x = 6.4 + Math.sin(t * 0.5) * 0.15; silver.emissiveIntensity = 0.35 + o * 0.8; moonMat.color.set('#dfeaff').multiplyScalar(0.45 + o * 1.1); bloomMat.color.set('#cfe2ff').multiplyScalar(0.4 + o * 1.0); flMat.color.set('#a9c8ff').multiplyScalar(0.4 + o * 1.1); bloom(o); em.rate = o > 0.5 ? 9 : 0;
    }
  };
}

// ---------- 3. the Old Dock under Aerie ----------
export const DOCK = { x: 362, z: 185, y: 127, a: 2.9 };
function buildDock(scene, cols, fx) {
  const D = DOCK, S = new Site(scene, cols, D.x, D.y, D.z, Math.atan2(Math.cos(D.a), Math.sin(D.a))), R = rng(97), wood = (g, i = 1, a = '#9a7650', b = '#6d5238') => S.put('wood', paint(g, a, b, 0.9, i));
  // planks on beams, a pier out into the light
  for (let i = 0; i < 27; i++) { const w = 13 - (i === 4 || i === 17 ? 1.6 : 0); wood(at(box(0.78, 0.2, w), -10.6 + i * 0.815, -0.1 + (R() - 0.5) * 0.05, (13 - w) * 0.5 * (i % 2 ? 1 : -1), 0, (R() - 0.5) * 0.012), i, i % 3 ? '#a37e55' : '#8c6a48'); }
  for (let i = 0; i < 12; i++) wood(at(box(3.4, 0.2, 0.78), 5, -0.1 + (R() - 0.5) * 0.05, 6.9 + i * 0.82, 0, (R() - 0.5) * 0.02), i, i % 2 ? '#a37e55' : '#947049');
  for (const x of [-9.5, 0, 9.5]) wood(at(box(0.5, 0.55, 13.4), x, -0.48, 0), x); for (const z of [-5.6, 5.6]) wood(at(box(22, 0.5, 0.5), 0, -0.95, z), z); for (const s of [-1, 1]) wood(at(box(0.35, 0.4, 10.6), 5 + s * 1.4, -0.4, 11), s);
  S.box(0, 0, 11, 6.5, 0, -0.9, 0); S.box(5, 11.5, 1.7, 5.3, 0, -0.6, 0);
  // posts with rope along the edge
  for (const [x, z] of [[-10.6, 6.2], [-10.6, 0], [-10.6, -6.2], [-4, -6.2], [2.4, -6.2], [10.6, -6.2], [10.6, 0], [10.6, 6.2]]) { wood(at(cyl(0.2, 0.24, 1.9, 9), x, 0.5, z), x + z, '#7d5f42'); S.put('rope', at(new THREE.TorusGeometry(0.26, 0.07, 5, 12), x, 1.0, z, PI / 2)); }
  const rope = (a, b, sag, r = 0.055) => { const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * PI) * sag, lerp(a[2], b[2], t), r]); } S.put('rope', tubeGeo(P, 5)); };
  for (const [a, b] of [[[-10.6, 6.2], [-10.6, 0]], [[-10.6, 0], [-10.6, -6.2]], [[-10.6, -6.2], [-4, -6.2]], [[-4, -6.2], [2.4, -6.2]], [[2.4, -6.2], [10.6, -6.2]], [[10.6, -6.2], [10.6, 0]], [[10.6, 0], [10.6, 6.2]]]) rope([a[0], 1.1, a[1]], [b[0], 1.1, b[1]], 0.35);
  // chains up to the rock
  for (const [x, z] of [[-9.6, 5.4], [-9.6, -5.4], [9.6, 5.4], [9.6, -5.4]]) { const p = S.w(x * 1.15, 0, z * 1.2, new V()), h = T.islandAt(p.x, p.z), top = h ? T.bottomOf(h.I, h.u) - S.y + 3 : 46, n = Math.max(6, Math.round(top / 1.15)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, g = new THREE.TorusGeometry(0.42, 0.11, 5, 10); g.scale(0.7, 1.55, 1); S.put('iron', paint(at(g, x * (1 + 0.15 * t), t * top, z * (1 + 0.2 * t), 0, k % 2 ? PI / 2 : 0), '#7a7886', '#4e4c5c', 2, k)); } S.put('iron', paint(at(blobGeo(0.9, k9(x, z), 1, 0.2), x * 1.15, top - 1, z * 1.2), '#5e5c6c', '#45434f', 1, x)); }
  // the harbour master's hut
  { const hx = -7, hz = -2.4; wood(at(box(5, 3.1, 4.2), hx, 1.55, hz), 3, '#b08a5e', '#7d5f42'); for (let k = 0; k < 6; k++) wood(at(box(5.08, 0.07, 4.28), hx, 0.4 + k * 0.52, hz), k, '#6d5238', '#5a4430'); for (const s of [-1, 1]) S.put('roof', paint(at(box(3.3, 0.24, 5.2), hx + s * 1.35, 3.75, hz, 0, 0, -s * 0.52), '#4f8fb0', '#376a88', 1.2, s)); wood(at(box(1.3, 2.2, 0.16), hx + 0.9, 1.1, hz + 2.12), 7, '#6d5238', '#5a4430'); S.put('brass', at(new THREE.SphereGeometry(0.09, 8, 6), hx + 1.35, 1.1, hz + 2.24)); S.put('brass', at(new THREE.TorusGeometry(0.62, 0.1, 6, 20), hx - 1.2, 1.9, hz + 2.12)); S.put('lamp', at(new THREE.CircleGeometry(0.58, 18), hx - 1.2, 1.9, hz + 2.13)); S.box(hx, hz, 2.6, 2.2, 0, -0.5, 4.2, { bld: true }); }
  // a balloon-boat that never sailed again: the hull on its stocks, the patched balloon folded over it
  { const bx = 5.6, bz = -2.2, hull = new THREE.SphereGeometry(1, 22, 14, 0, TAU, PI / 2, PI / 2); { const p = hull.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setXYZ(i, p.getX(i) * 1.75 * (1 - Math.max(0, Math.abs(z) - 0.55) * 0.5), p.getY(i) * 1.45, z * 4.1); } } S.put('hull', paint(at(smoothN(hull), bx, 2.15, bz, 0, 0.12), '#c0563f', '#8a3b30', 0.8, 2)); S.put('hull', paint(at(new THREE.TorusGeometry(1, 0.075, 6, 40).rotateX(PI / 2).scale(1.78, 1, 4.12), bx, 2.16, bz, 0, 0.12), '#ffd98a', '#d9a84e', 1, 1)); for (const z of [-2, 0, 2]) wood(at(box(2.9, 0.75, 0.35), bx, 0.45, bz + z), z, '#6d5238', '#5a4430');
    const cl = blobGeo(1, 33, 3, 0.35, 0.5, 2.2); cl.scale(1.75, 0.95, 2.9); { tint(cl, '#fff'); const p = cl.attributes.position, c = cl.attributes.color, C = ['#e8c37a', '#7fb8c9', '#d98a7a', '#efe2c4'].map(h => new THREE.Color(h)); for (let i = 0; i < p.count; i++) { const q = C[(Math.floor(p.getX(i) * 0.9 + 9) + Math.floor(p.getZ(i) * 0.8 + 9)) % 4]; c.setXYZ(i, q.r, q.g, q.b); } } cl.rotateY(0.3); cl.translate(bx + 0.15, 2.5, bz - 0.2); S.put('cloth', cl); S.box(bx, bz, 1.9, 4.0, 0.12, -0.5, 3.0); }
  for (const [x, z, h, s] of [[-2.6, -4.6, 1.2, 1.2], [-1.2, -4.9, 1.0, 1.0], [-2.1, -4.7, 2.1, 0.9], [9.2, 4.4, 1.1, 1.1]]) { wood(at(box(s * 1.1, s, s * 1.1), x, h - s / 2, z, 0, R() * 0.8), x, '#b9925f', '#8a6a44'); S.box(x, z, s * 0.6, s * 0.6, 0.3, -0.5, h); } for (const [x, z] of [[-9.6, 3.2], [-9.2, 4.6], [1.0, -5.2]]) { const g = new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.55, 0.6], [0.42, 1.2], [0, 1.2]].map(([r, h]) => new THREE.Vector2(r, h)), 14); wood(at(g, x, 0, z), x, '#94683f', '#6d4a2c'); for (const y of [0.25, 0.95]) S.put('iron', tint(at(new THREE.TorusGeometry(0.5, 0.035, 5, 18), x, y, z, PI / 2), '#5a5866')); S.cyl(x, z, 0.6, -0.5, 1.25); }
  // the log, open on a crate by the hut
  { wood(at(box(1.0, 0.9, 0.8), -3.3, 0.45, 1.2, 0, 0.2), 9, '#b9925f', '#8a6a44'); S.box(-3.3, 1.2, 0.55, 0.45, 0.2, -0.5, 0.95); for (const s of [-1, 1]) S.put('page', at(box(0.42, 0.05, 0.56), -3.3 + s * 0.21, 0.95, 1.2, 0, 0, s * 0.12)); }
  // the harbour light at the end of the pier: a brass lantern as tall as Sprig
  const LX = 5, LZ = 16.4; wood(at(cyl(0.24, 0.3, 4.6, 10), LX - 1.9, 1.6, LZ), 4, '#7d5f42'); wood(at(box(2.6, 0.24, 0.24), LX - 0.8, 3.8, LZ), 5, '#7d5f42'); rope([LX, 3.7, LZ], [LX, 3.05, LZ], 0, 0.05); S.cyl(LX - 1.9, LZ, 0.32, -2, 4);
  S.put('brass', at(cyl(0.62, 0.72, 0.18, 12), LX, 1.1, LZ)); S.put('brass', at(new THREE.ConeGeometry(0.86, 0.62, 12), LX, 2.95, LZ)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; S.put('brass', at(cyl(0.045, 0.045, 1.55, 5), LX + Math.cos(a) * 0.6, 1.9, LZ + Math.sin(a) * 0.6)); } const glass = new THREE.Mesh(at(cyl(0.56, 0.56, 1.5, 18, true), LX, 1.9, LZ), glowMat('#ffd98a', { k: 0.6, add: true, opacity: 0.25, double: true })); S.g.add(glass);
  S.mesh('wood', worldMat({ vc: true, wrap: 0.4, rim: 0.3 })); S.mesh('roof', worldMat({ vc: true, wrap: 0.4 })); S.mesh('hull', worldMat({ vc: true, wrap: 0.45, rim: 0.6, double: true })); S.mesh('cloth', worldMat({ vc: true, wrap: 0.6 })); S.mesh('iron', worldMat({ vc: true, wrap: 0.3, rim: 0.8 })); S.mesh('rope', worldMat({ color: '#cbb287', wrap: 0.4 })); S.mesh('page', worldMat({ color: '#f6ecd2', wrap: 0.5 })); S.mesh('brass', worldMat({ color: '#e8b24e', wrap: 0.4, rim: 1.3, emissive: '#ff9a30', ei: 0.16 })); S.mesh('lamp', glowMat('#ffcf7a', { k: 1.2 }), false);
  fx.emitter({ kind: 'firefly', ...xyz(S.w(LX, 2, LZ)), rate: 2, r: 2.4, speed: 0.4, up: 0.1, out: 0.3, dy: 2, range: 160 });
  return { S, mid: S.w(0, 2, 0), pearl: S.w(LX, 1.75, LZ), log: S.w(-3.3, 0, 1.2), land: S.w(0.4, 0, 3.4), update(t) { glass.material.opacity = 0.22 + 0.06 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 7.3); } };
}
const k9 = (x, z) => Math.round(Math.abs(x * 3 + z)) + 1, xyz = (v) => ({ x: v.x, y: v.y, z: v.z });

// ---------- 4. the Hall of Winds ----------
export const NESTS = ['cirrus', 'squall', 'halo', 'nacre', 'mizzle', 'brume', 'nimbus'];
function buildHall(scene, cols, app) {
  const I = T.BYID.cloudhall, S = new Site(scene, cols, I.x, T.height(I.x, I.z), I.z, 0.7), R = rng(113), O = new THREE.Object3D();
  // heaps of cloud round the edge and, layer under layer, a whole thunderhead below it: the cloud the hall stands on
  const L = [], heap = (n, k0, k1, y0, y1, s0, s1) => { for (let i = 0; i < n; i++) { const a = (i + R() * 0.7) / n * TAU, rim = T.rimAt(I, PI / 2 - a - S.yaw), d = rim * (k0 + R() * (k1 - k0)), s = s0 + R() * (s1 - s0); L.push([Math.sin(a) * d, y0 + R() * (y1 - y0) - s * 0.5, Math.cos(a) * d, s, R() * TAU]); } };
  heap(46, 0.93, 1.03, 0.6, 2.6, 5, 9); heap(40, 0.8, 1.04, -6, -2, 9, 14); heap(30, 0.5, 0.86, -13, -8, 12, 18); heap(20, 0.22, 0.6, -24, -16, 13, 20); heap(9, 0, 0.3, -36, -27, 12, 17);
  const cim = new THREE.InstancedMesh(cloudPuff(), app.sky.cloudMat, L.length); L.forEach(([x, y, z, s, a], i) => { O.position.set(x, y, z); O.rotation.set(0, a, 0); O.scale.set(s, s * 0.78, s); O.updateMatrix(); cim.setMatrixAt(i, O.matrix); }); cim.frustumCulled = false; S.g.add(cim);
  const C = [new THREE.Color('#7f8fd4'), new THREE.Color('#e9e6f6'), new THREE.Color('#f6d3e2')], wool = (g, i) => { tint(g, '#fff'); const n = g.attributes.normal, c = g.attributes.color, pk = (i * 7 % 5) * 0.1; for (let k = 0; k < n.count; k++) { const u = smooth(-0.75, 0.7, n.getY(k)), q = _c.copy(C[0]).lerp(C[1], u).lerp(C[2], pk * u); c.setXYZ(k, q.r, q.g, q.b); } S.put('wool', g); };
  // a floor with the seven ways to the seven nests in it, all of gold
  for (const r of [9.6, 10.4]) S.put('gold', at(new THREE.TorusGeometry(r, 0.13, 5, 80), 0, 0.03, 0, PI / 2)); for (let k = 0; k < 3; k++) S.put('gold', tubeGeo(Array.from({ length: 25 }, (_, i) => { const t = i / 24, a = k / 3 * TAU + t * 4.2, r = 8.6 * (1 - t) + 0.4; return [Math.sin(a) * r, 0.05, Math.cos(a) * r, 0.1 + 0.08 * (1 - t)]; }), 5));
  // seven nests in a horseshoe: the eldest at the back, the youngest nearest the way in
  const nests = [], A0 = [PI, PI - 0.78, PI + 0.78, PI - 1.42, PI + 1.42, PI - 2.02, PI + 2.02], RR = [8.4, 5.8, 5.6, 5.4, 5.0, 5.6, 3.3], DD = [34, 34, 34, 34, 34, 34, 31];
  NESTS.forEach((id, i) => {
    const a = A0[i], r = RR[i], d = DD[i], cx = Math.sin(a) * d, cz = Math.cos(a) * d, up = i ? 0 : 1.6, n = Math.round(r * 3.4), face = a + PI;
    if (!i) { for (const [q, h] of [[r + 3.4, 0.8], [r + 2.2, 1.6]]) { wool(at(cyl(q, q + 0.7, h, 40), cx, h / 2, cz), q); S.cyl(cx, cz, q + 0.2, -1, h, { shelf: true }); } }
    for (let k = 0; k < n; k++) { const b = k / n * TAU, open = Math.abs(Math.atan2(Math.sin(b - face), Math.cos(b - face))) < 0.5 / (r / 5.4); if (open) continue; const s = r * (0.24 + R() * 0.07); wool(at(blobGeo(s, 200 + i * 40 + k, 2, 0.3, 0.85), cx + Math.sin(b) * r, up + s * 0.35, cz + Math.cos(b) * r), k); if (k % 2) wool(at(blobGeo(s * 0.7, 300 + i * 40 + k, 1, 0.3, 0.85), cx + Math.sin(b) * (r - 0.3), up + s * 1.05, cz + Math.cos(b) * (r - 0.3)), k); if (k % 2 === 0) S.cyl(cx + Math.sin(b) * r, cz + Math.cos(b) * r, s * 0.95, -1, up + s * 1.1, { shelf: true }); }
    { const g = blobGeo(r * 0.92, 90 + i, 2, 0.12, 0.1); wool(at(g, cx, up + 0.05, cz), i); } S.cyl(cx, cz, r * 0.72, -1, up + r * 0.075, { shelf: true });
    // its stone, with a name only dragons can read
    const sa = face + (i % 2 ? 0.56 : -0.56) * (5.4 / r), sd = i ? r + 2.6 : r + 4.7, sx = cx + Math.sin(sa) * sd, sz = cz + Math.cos(sa) * sd, sy = 0, g = box(1.3, 2.3, 0.42); { const p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setX(k, p.getX(k) * 0.55); } const fa = Math.atan2(-sx, -sz); S.put('stone', paint(at(smoothN(g), sx, sy + 1.0, sz, 0, fa), '#8fc4f2', '#5a86cc', 1.4, i)); S.cyl(sx, sz, 0.6, -1, sy + 2.1);
    const RN = rng(500 + i); for (let k = 0; k < 4; k++) { const y = sy + 1.75 - k * 0.32, w = 0.2 + RN() * 0.16, P = []; for (let q = 0; q <= 6; q++) { const t = q / 6 - 0.5, lx = t * 2 * w, ly = Math.sin(q * (1.2 + RN()) + k) * 0.07; P.push([sx + Math.cos(fa) * lx + Math.sin(fa) * 0.23, y + ly, sz - Math.sin(fa) * lx + Math.cos(fa) * 0.23, 0.026]); } S.put('rune', tubeGeo(P, 4)); }
    nests.push({ id, r, p: S.w(cx, up, cz), stone: S.w(sx, sy, sz), l: [cx, up, cz] });
  });
  // five gates of cloud between the nests, a crystal bell in each
  const bells = [], bellMat = () => worldMat({ color: '#bfe6ff', wrap: 0.6, rim: 2.4, emissive: '#6ab8ff', ei: 0.25 });
  [PI - 1.1, PI + 1.1, PI - 0.4, PI + 0.4, 0].forEach((a, i) => {
    const d = i < 2 ? 37 : i < 4 ? 40 : 43, cx = Math.sin(a) * d, cz = Math.cos(a) * d, h = i === 4 ? 13 : 9.5 + i, w = i === 4 ? 6.4 : 3.6, tx = Math.cos(a), tz = -Math.sin(a);
    // (two pillars and half a circle on them, puff by puff at even steps, thicker at the feet)
    { const big = i === 4 ? 1.35 : 1, hs = h - w, run = hs * 2 + PI * w, st = Math.round(run / (1.15 * big)); for (let k = 0; k <= st; k++) { const u = k / st * run, f = clamp((u - hs) / w, 0, PI), x0 = -Math.cos(f) * w, y0 = u < hs ? u : u > run - hs ? run - u : hs + Math.sin(f) * w, foot = 1 - smooth(0, hs * 0.8, y0), s = (0.95 + 0.42 * Math.sin(k * 2.4) ** 2 + foot * 0.55) * big; wool(at(blobGeo(s, 400 + i * 40 + k, 2, 0.3), cx + tx * x0 + (R() - 0.5) * 0.4, y0 + 0.25, cz + tz * x0 + (R() - 0.5) * 0.4), k); } }
    for (const s of [-1, 1]) S.cyl(cx + tx * s * w, cz + tz * s * w, i === 4 ? 1.5 : 1.1, -1, h * 0.8);
    const g = new THREE.Group(), y0 = h - 1.0, k = i === 4 ? 1.35 : 1 - i * 0.08; g.position.set(cx, y0, cz); g.rotation.y = a; g.scale.setScalar(k); S.g.add(g); const b = new THREE.LatheGeometry([[0.03, 0], [0.34, -0.06], [0.52, -0.5], [0.62, -1.1], [0.98, -1.62], [0.9, -1.66], [0.55, -1.12], [0.03, -0.2]].map(([r, h2]) => new THREE.Vector2(r, h2)), 22); b.translate(0, -1.2, 0); const M = bellMat(), bm = new THREE.Mesh(b, M), rp = new THREE.Mesh(cyl(0.05, 0.05, 1.3, 5).translate(0, -0.6, 0), worldMat({ color: '#e8c06a' })), cp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8).translate(0, -2.9, 0), M); bm.castShadow = true; g.add(bm, rp, cp);
    bells.push({ i, g, mat: M, p: S.w(cx, y0 - 2.1 * k, cz), sw: 0, sv: 0, lit: 0, note: [0, 4, 7, 12, -5][i] });
  });
  // the blanket over the eldest's pearl
  const e = nests[0].l, blanket = []; for (let k = 0; k < 9; k++) { const a = k / 8 * TAU, d = k < 8 ? 1.5 : 0, m = new THREE.Mesh(blobGeo(1.35, 700 + k, 2, 0.3, 0.8), worldMat({ color: '#e4e4f6', wrap: 0.7, rim: 0.6, emissive: '#8fa4e8', ei: 0.12 })); m.position.set(e[0] + Math.sin(a) * d, e[1] + (k < 8 ? 1.0 : 1.9), e[2] + Math.cos(a) * d); S.g.add(m); blanket.push({ m, a, y: m.position.y, x: m.position.x, z: m.position.z }); }
  S.mesh('wool', worldMat({ vc: true, wrap: 0.5, rim: 0.5, emissive: '#8fa4e8', ei: 0.1 })); S.mesh('gold', worldMat({ color: '#ffd36a', wrap: 0.4, rim: 1, emissive: '#ffb030', ei: 0.35 }), false); S.mesh('stone', worldMat({ vc: true, wrap: 0.5, rim: 1.6, emissive: '#4a86d8', ei: 0.25 })); S.mesh('rune', glowMat('#dff4ff', { k: 1.8 }), false);
  // (what lies under it is warm: the light comes through the wool)
  const warm = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false })), hot = new THREE.Color('#ff9a4a'), cold = new THREE.Color('#8fa4e8'); warm.position.set(e[0], e[1] + 2.9, e[2]); warm.renderOrder = 7; S.g.add(warm);
  let away = 0;
  return {
    S, I, nests, bells, glow: 0, always: [cim], mid: S.w(0, 3, 0), pearl: S.w(e[0], e[1] + 1.4, e[2]), open: false, land: S.w(0, 0, 3),
    set(o) { this.open = o; away = o ? 1 : 0; },
    ring(b, k = 1) { b.sv += 5.5 * k; b.lit = 1; },
    update(t, dt) {
      away = damp(away, this.open ? 1 : 0, 0.9, dt); for (const b of blanket) { const k = away; b.m.visible = k < 0.97; b.m.position.set(b.x + Math.sin(b.a) * k * 5, b.y + k * 6 + Math.sin(t * 0.8 + b.a) * 0.06, b.z + Math.cos(b.a) * k * 5); b.m.scale.setScalar(Math.max(0.01, 1 - k)); }
      const g = this.glow * (1 - away) * (0.8 + 0.2 * Math.sin(t * 1.3)); warm.visible = g > 0.01; warm.scale.setScalar(5 + g * 1.6); warm.material.opacity = Math.min(1, g * 0.5); for (const b of blanket) { b.m.material.emissive.copy(cold).lerp(hot, Math.min(1, g)); b.m.material.emissiveIntensity = 0.12 + 0.4 * g; }
      for (const b of bells) { b.sv += (-b.sw * 14 - b.sv * 0.9) * dt; b.sw += b.sv * dt; b.g.rotation.x = b.sw * 0.5 + Math.sin(t * 0.7 + b.i * 2) * 0.02; if (!this.open) b.lit = Math.max(0, b.lit - dt / 60); b.mat.emissiveIntensity = 0.25 + (b.lit > 0 ? 1.1 + 0.25 * Math.sin(t * 4) : 0); }
    }
  };
}

// ---------- 6. the grotto behind the high fall ----------
function buildGrotto(scene, cols, fx) {
  const F = T.STREAMS.find(s => s.id === 'cascade3run').fall, dx = Math.sin(F.a), dz = Math.cos(F.a), S = new Site(scene, cols, F.x - dx * 6.6, F.y - 37, F.z - dz * 6.6, F.a), R = rng(131), A = '#a08c74', B = '#6f6470', rock = (g, i, a = A, b = B) => S.put('rock', paint(g, a, b, 0.32, i));
  const lump = (r, s, x, y, z, sx, sy, sz, a, b) => { const g = blobGeo(r, s, 3, 0.42, 1, 1.5); g.scale(sx, sy, sz); rock(smoothN(at(g, x, y, z)), s, a, b); };
  // a crag that hangs down from the island, hollow, open towards the water
  { const g = cyl(10.4, 5.2, 7.5, 34); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = y < 0 ? 0.8 + 0.35 * Math.sin(x * 0.8 + z) : 1 + 0.06 * Math.sin(Math.atan2(z, x) * 7); p.setXYZ(i, x * k, y, z * k); } } rock(smoothN(at(g, 0, -3.75, 0)), 1); lump(5.6, 2, 0, -9, -1, 1, 1.3, 1); }
  S.cyl(0, 0, 10.2, -5, 0, { shelf: true }); { const g = cyl(3.4, 2.2, 2.4, 16); rock(at(g, 0.6, -1.25, 10.6), 5, '#8c8a8a', '#5f6674'); S.cyl(0.6, 10.6, 3.2, -2.5, -0.06, { shelf: true }); }
  lump(8.5, 3, 0, 9, -11.5, 1.7, 2.2, 0.75); lump(6, 4, -11, 8, -4, 0.62, 2.0, 1.25); lump(6, 5, 11, 8, -4.4, 0.62, 2.1, 1.2); lump(8, 6, 0, 17, -5.5, 1.75, 0.75, 1.25); lump(7, 7, 0, 27, -8, 1.5, 1.7, 1.1); lump(5, 8, -7, 23, -7, 1.2, 1.6, 1); lump(5, 9, 8, 22, -7, 1.1, 1.8, 1);
  S.box(0, -7.6, 11, 1.6, 0, -4, 14); S.box(-8.9, -3, 1.4, 5.6, 0.12, -4, 12); S.box(8.9, -3, 1.4, 5.6, -0.12, -4, 12);
  for (let i = 0; i < 16; i++) { const x = (R() - 0.5) * 14, z = -5.5 + R() * 8, h = 1 + R() * 2.6, g = new THREE.ConeGeometry(0.3 + R() * 0.35, h, 6); g.rotateX(PI); rock(at(g, x, 11.4 - h / 2 + R() * 0.8, z), i, '#9a8a80', '#6c6070'); }
  // worms of blue light on threads, and somebody's drawing on the back wall: a dragon curled up round a small sun
  for (let i = 0; i < 80; i++) { const x = (R() - 0.5) * 15, z = -5.8 + R() * 9, h = 0.3 + R() * 2.2, y = 11.6 + R() * 0.8; S.put('worm', at(new THREE.SphereGeometry(0.06 + R() * 0.05, 6, 5), x, y - h, z)); S.put('thread', at(cyl(0.008, 0.008, h, 3), x, y - h / 2, z)); }
  const wall = -5.55, draw = (k, pts, r = 0.075) => S.put(k, tubeGeo(pts.map(([x, y, q]) => [x, y, wall, r * (q ?? 1)]), 5)); { const g = blobGeo(1, 77, 4, 0.22, 1, 2.2); g.scale(6.6, 4.9, 1.2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.28) p.setZ(i, 0.28); rock(smoothN(at(g, 0, 4.3, wall - 0.33)), 12, '#b7a48c', '#96867a'); }
  { const P = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = 0.9 + t * 5.3, r = 2.75 - 0.5 * t + 0.1 * Math.sin(t * 40); P.push([Math.cos(a) * r, 4.3 + Math.sin(a) * r * 0.86, 0.6 + 1.6 * Math.sin(Math.min(1, (1 - t) * 1.35 + 0.05) * PI)]); } draw('ink', P, 0.12); const h = P[0]; draw('ink', [[h[0], h[1], 1.6], [h[0] + 0.35, h[1] + 0.75, 1.9], [h[0] - 0.35, h[1] + 1.05, 1.5], [h[0] - 1.2, h[1] + 0.8, 0.7]], 0.12); draw('ink', [[h[0] + 0.2, h[1] + 1.0, 0.8], [h[0] + 0.9, h[1] + 1.5, 0.5], [h[0] + 1.3, h[1] + 1.6, 0.1]]); for (let k = 0; k < 3; k++) draw('ink', [[1.7, 2.6 - k * 0.1, 0.8], [3.0 + k * 0.5, 3.4 - k * 0.8, 0.6], [4.0 + k * 0.3, 2.8 - k * 0.7, 0.15]]); }
  { const P = []; for (let k = 0; k <= 28; k++) { const a = k / 28 * TAU; P.push([Math.cos(a) * 0.72, 4.2 + Math.sin(a) * 0.72]); } draw('sun', P, 0.1); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; draw('sun', [[Math.cos(a) * 0.95, 4.2 + Math.sin(a) * 0.95, 1], [Math.cos(a) * 1.32, 4.2 + Math.sin(a) * 1.32, 0.3]], 0.08); } S.put('sun', at(new THREE.CircleGeometry(0.42, 20), 0, 4.2, wall + 0.02)); }
  { const f = (x, h) => { draw('ink', [[x, 0.7, 1], [x, 0.7 + h, 1.6], [x, 0.7 + h * 1.35, 0.8]]); draw('ink', [[x, 0.8 + h * 0.9, 0.7], [x + 0.35, 1.0 + h * 1.25, 0.5]]); }; f(-4.2, 0.9); f(-3.5, 0.62); for (const [x, y] of [[-3.0, 1.9], [-2.6, 2.3], [-3.1, 2.7]]) draw('sun', [[x, y, 1], [x + 0.02, y + 0.42, 0.7], [x + 0.2, y + 0.36, 0.5]], 0.055); }
  // the bowl of stone in front of it
  rock(at(new THREE.LatheGeometry([[0, 0], [0.95, 0], [0.5, 0.5], [0.45, 0.9], [1.0, 1.25], [0.85, 1.3], [0, 1.02]].map(([r, h]) => new THREE.Vector2(r, h)), 20), 0, 0, -3.0), 9, '#d9cdb8', '#a99a88'); S.cyl(0, -3.0, 0.9, -1, 1.2); for (let i = 0; i < 9; i++) { const a = R() * TAU, d = 4 + R() * 4, g = new THREE.OctahedronGeometry(0.3 + R() * 0.5); g.scale(0.6, 1.8, 0.6); g.rotateZ((R() - 0.5) * 0.8); const x = Math.sin(a) * d, z = Math.min(2, Math.cos(a) * d - 1); S.put('gem', tint(at(g, x, 0.3, z), i % 2 ? '#7ff3ff' : '#b58cff')); }
  S.mesh('rock', worldMat({ vc: true, wrap: 0.5, rim: 0.2, emissive: '#2a3a5a', ei: 0.25, double: true })); S.mesh('worm', glowMat('#6fe4ff', { k: 2.2 }), false); S.mesh('thread', glowMat('#8fd0e8', { k: 0.35 }), false); S.mesh('gem', worldMat({ vc: true, wrap: 0.6, rim: 1.6, emissive: '#5ac8ff', ei: 0.6 })); const ink = glowMat('#8fe6ff', { k: 0.9, double: true }), sun = glowMat('#ffc46a', { k: 1.3, double: true }); S.mesh('ink', ink, false); S.mesh('sun', sun, false);
  fx.emitter({ kind: 'mist', ...xyz(S.w(0, 0.5, 7.4)), rate: 7, r: 3, speed: 0.6, up: 0.5, out: 0.7, dy: 2, range: 170 });
  return { S, F, mid: S.w(0, 4, 0), pearl: S.w(0, 1.75, -3.0), land: S.w(0, 0, 3), k: 1, update(t) { const w = 0.75 + 0.25 * Math.sin(t * 1.1); ink.color.set('#8fe6ff').multiplyScalar(0.55 + 0.35 * w * this.k); sun.color.set('#ffc46a').multiplyScalar(0.9 + 0.6 * w * this.k); } };
}

// ---------- 7. the Glass Needle ----------
export const NEEDLE = { x: -560, z: -330, h: 56 };
function buildNeedle(scene, cols) {
  const gy = T.height(NEEDLE.x, NEEDLE.z) - 1.5, S = new Site(scene, cols, NEEDLE.x, gy, NEEDLE.z, 0.5), R = rng(151), glass = (g, c, h) => { tint(g, c); const p = g.attributes.position, q = g.attributes.color; for (let i = 0; i < p.count; i++) { const k = 0.42 + 0.95 * smooth(-0.05, 1.05, p.getY(i) / h) ** 1.3; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } return g; }, H = NEEDLE.h, C = ['#3fb4d8', '#7a5ad0', '#4f9ae0'], shard = (r, h, x, y, z, rx, rz, c) => { const g = merge([at(cyl(r * 0.8, r, h, 6), 0, h / 2, 0), at(new THREE.ConeGeometry(r * 0.8, r * 2.6, 6), 0, h + r * 1.3, 0)]); glass(g, c, h + r * 2); S.put('glass', at(g, x, y, z, rx, 0, rz)); };
  { const g = new THREE.CylinderGeometry(3.1, 4.0, H, 6, 10); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + 0.001); } S.put('glass', glass(at(g, 0, H / 2, 0), C[0], H)); S.put('core', at(cyl(1.0, 1.8, H - 4, 6), 0, H / 2 - 1, 0)); }
  S.cyl(0, 0, 3.5, -3, H, { shelf: false }); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + R() * 0.3, d = 3.6 + R() * 2.4, h = 5 + R() * 13, r = 0.7 + R() * 1.1; shard(r, h, Math.sin(a) * d, -0.5, Math.cos(a) * d, Math.cos(a) * (0.12 + R() * 0.3), -Math.sin(a) * (0.12 + R() * 0.3), C[i % 3]); S.cyl(Math.sin(a) * d, Math.cos(a) * d, r + 0.3, -2, h * 0.7); }
  for (let i = 0; i < 9; i++) { const a = R() * TAU, y = 12 + R() * (H - 20), h = 2 + R() * 4; shard(0.4 + R() * 0.4, h, Math.sin(a) * 2.9, y, Math.cos(a) * 2.9, Math.cos(a) * 0.9, -Math.sin(a) * 0.9, C[i % 3]); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; if (i === 0) continue; shard(0.26 + R() * 0.2, 0.7 + R() * 1.1, Math.sin(a) * 2.7, H - 0.1, Math.cos(a) * 2.7, Math.cos(a) * 0.35, -Math.sin(a) * 0.35, C[i % 3]); }
  S.mesh('glass', worldMat({ vc: true, wrap: 0.5, rim: 1.5, emissive: '#3f9ae0', ei: 0.28 })); S.mesh('core', glowMat('#8fe8ff', { k: 0.8, add: true, opacity: 0.22 }), false);
  // the crystal that grew round the pearl
  const shell = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0).scale(1, 1.6, 1), worldMat({ color: '#3f9fe6', wrap: 0.6, rim: 1.1, emissive: '#2f8ae0', ei: 0.35, flat: true, transparent: true, opacity: 0.46, double: true, depthWrite: false })), edge = new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry), new THREE.LineBasicMaterial({ color: '#e8fcff', fog: false })), wall = S.cyl(0, 0, 0.95, H - 0.5, H + 4); const G = new THREE.Group(); G.position.set(0, H + 1.9, 0); G.add(shell, edge); S.g.add(G); clearAt(NEEDLE.x, NEEDLE.z, 11, true); clearGrass(NEEDLE.x, NEEDLE.z, 6);
  return { S, mid: S.w(0, H, 0), top: gy + H, pearl: S.w(0, H + 1.9, 0), cracks: 0, shell: G, set(open) { G.visible = !open; if (wall) wall.off = open; }, hitT: 0, update(t, dt) { this.hitT = Math.max(0, this.hitT - dt * 4); G.rotation.y = t * 0.5; G.scale.setScalar(1 + this.hitT * 0.18); shell.material.opacity = 0.46 - this.cracks * 0.07 + this.hitT * 0.35; } };
}

export function buildHidden(scene, cols, fx, app) {
  const H = { rest: buildDragonrest(scene, cols), moon: buildMoonwell(scene, cols, fx), dock: buildDock(scene, cols, fx), hall: buildHall(scene, cols, app), fall: buildGrotto(scene, cols, fx), glass: buildNeedle(scene, cols) }, L = Object.values(H);
  // (far away they stand still, and what is too small to see from there is not drawn)
  H.update = (t, dt, cam) => { for (const s of L) { const d = Math.hypot(cam.position.x - s.S.x, cam.position.y - s.S.y, cam.position.z - s.S.z), keep = s.always, on = d < (keep || s === H.rest || s === H.glass ? 2600 : 900); s.S.g.visible = on; if (keep) { const near = d < 1000; if (s.near !== near) { s.near = near; for (const o of s.S.g.children) if (!keep.includes(o)) o.visible = near; } } if (d < 420 || s.busy) s.update(t, dt); } };
  return H;
}
