// The Time Tree at the end of time: enormous, bare, every twig of it drawn against the last sun. The leaves have all let
// go, but none of them has ever landed: they hang where they were when he stopped the evening. Only what Sprig touches
// remembers how to fall. (At the very end they all do, and after that the Tree is green again.)
import { THREE, U, GLSL_COMMON, worldMat, glowMat, tubeGeo, blobGeo, merge, tint, TAU, clamp, smooth, lerp } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { paint, barkTrunk } from './landmarks.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const BARK_A = '#7d5a58', BARK_B = '#43303f';

// ---------- the wood ----------
// a limb grows from p in direction d, bends, and splits into smaller ones; every tip is remembered (for the leaves)
function grow(R, parts, tips, p, d, len, r0, lv) {
  const N = [7, 6, 5, 3, 2][lv], pts = [[p.x, p.y, p.z, r0]], q = p.clone(), dir = d.clone(), bend = new V3(R() - 0.5, (R() - 0.35) * 0.9, R() - 0.5).multiplyScalar(0.5), at = [];
  for (let i = 1; i <= N; i++) {
    const t = i / N; dir.addScaledVector(bend, 1 / N).add(new V3((R() - 0.5) * 0.34, (R() - 0.5) * 0.3, (R() - 0.5) * 0.34)); if (lv < 2 && t > 0.6) dir.y -= 0.07; dir.normalize();
    q.addScaledVector(dir, len / N); const r = r0 * (1 - t * 0.78) + 0.05; pts.push([q.x, q.y, q.z, r]); at.push([q.clone(), dir.clone(), r, t]);
  }
  parts.push(paint(tubeGeo(pts, [10, 7, 5, 4, 3][lv]), BARK_A, BARK_B, 0.12, lv * 3 + len));
  if (lv === 4) { tips.push(q); return; }
  const n = [6, 5, 4, 3][lv];
  for (let i = 0; i < n; i++) {
    const [b, bd, br] = at[Math.min(at.length - 1, Math.max(lv ? 1 : 2, Math.round((0.4 + 0.6 * (i + 0.5) / n) * N) - 1))], side = new V3().crossVectors(bd, UP).normalize(), nm = new V3().crossVectors(side, bd).normalize();
    const a = (i / n + R() * 0.3) * TAU, open = 0.55 + R() * 0.45, nd = bd.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open) * Math.cos(a)).addScaledVector(nm, Math.sin(open) * Math.sin(a) * 0.8); nd.y += 0.12; nd.normalize();
    grow(R, parts, tips, b, nd, len * (lv ? 0.52 : 0.5) * (0.8 + R() * 0.4), Math.max(0.1, br * 0.72), lv + 1);
  }
}

// the leaves: they hang in the air with no wind to turn them. aS: [seed, delay before it falls (0..1), how low it may lie]
const LEAF_VS = `attribute vec3 aC; attribute vec4 aS; uniform float uFall; uniform float uGrow; varying vec3 vC; varying vec3 vN; varying vec3 vWP;
${GLSL_COMMON}
mat3 rot(vec3 a, float g){ float c = cos(g), s = sin(g), o = 1. - c; return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
void main(){
  vec3 o = instanceMatrix[3].xyz; mat3 M = mat3(instanceMatrix); vec3 q = M * position, n = M * normal;
  float t = max(0., uFall - aS.y * 9.), sp = 2.6 + aS.x * 2.2, dy = max(0., o.y - aS.z), T = dy / sp, u = min(t, T), k = smoothstep(0., 1.2, u);
  if (t > 0.) {
    float ph = aS.x * 40., land = smoothstep(T - 1.4, T, u); mat3 r = rot(normalize(vec3(sin(ph), 0.4, cos(ph))), (u * (1.4 + aS.x) + sin(u * 1.9 + ph) * 0.7) * k * (1. - land) + land * 0.);
    vec3 fq = r * q, flatQ = vec3(q.x, q.y * 0.08, q.z); q = mix(fq, flatQ, land); n = mix(r * n, vec3(0., 1., 0.), land);
    o.y = mix(o.y, aS.z, clamp(u / max(T, 0.01), 0., 1.)); o.xz += vec2(sin(u * 1.1 + ph), cos(u * 0.9 + ph * 1.7)) * (1.6 + aS.x * 2.) * k + vec2(0.5, 0.9) * u * aS.w * 0.4;
  }
  vec4 w = modelMatrix * vec4(o + q * uGrow, 1.); vWP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vC = aC; gl_Position = projectionMatrix * viewMatrix * w; }`;
const LEAF_FS = `uniform vec3 uSky; uniform float uLit; varying vec3 vC; varying vec3 vN; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  vec3 v = normalize(cameraPosition - vWP), n = normalize(vN); n = dot(n, v) < 0. ? -n : n;
  float d = dot(n, uSunDir), back = max(0., -d), look = pow(max(dot(-v, uSunDir), 0.), 4.);
  vec3 c = vC * (uSky * 0.62 + uSunCol * (max(0., d) * 0.42 + back * 0.34 + look * 0.3) * uLit);
  c = tt_fog(c, vWP); gl_FragColor = vec4(c, 1.); }`;
export function leafGeo() {
  // a folded leaf: two halves along a bent rib, a little cupped
  const P = [[0, 0, -0.62], [0, 0.05, -0.2], [0, 0.03, 0.25], [0, -0.06, 0.62], [0.3, 0.12, -0.12], [0.24, 0.1, 0.24], [-0.3, 0.12, -0.12], [-0.24, 0.1, 0.24]], I = [0, 1, 4, 1, 2, 5, 1, 5, 4, 2, 3, 5, 0, 6, 1, 1, 7, 2, 1, 6, 7, 2, 7, 3], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const LEAF_COLORS = ['#ffcf5a', '#ffb23e', '#ff8a3c', '#f2643e', '#e24a58', '#ffd98a', '#ff9e6a', '#d8506e'];
export function leafMat() { return new THREE.ShaderMaterial({ vertexShader: LEAF_VS, fragmentShader: LEAF_FS, uniforms: Object.assign({}, U, { uFall: { value: 0 }, uGrow: { value: 1 }, uSky: { value: new THREE.Color(0.8, 0.7, 0.9) }, uLit: { value: 1 } }), side: THREE.DoubleSide, toneMapped: false }); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
// list: [{ x, y, z, s (size), rx, ry, rz, c (colour index), seed, delay, floor, wind }]
export function leafMesh(list, geo, mat) {
  const g = geo.clone(), n = list.length, C = new Float32Array(n * 3), S = new Float32Array(n * 4), col = new THREE.Color(), im = new THREE.InstancedMesh(g, mat, n);
  list.forEach((f, i) => { _m.compose(_p.set(f.x, f.y, f.z), _q.setFromEuler(_e.set(f.rx, f.ry, f.rz)), _s.setScalar(f.s)); im.setMatrixAt(i, _m); col.set(LEAF_COLORS[f.c % LEAF_COLORS.length]); C.set([col.r, col.g, col.b], i * 3); S.set([f.seed, f.delay, f.floor, f.wind || 0], i * 4); });
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); im.frustumCulled = false; return im;
}

// ---------- everything together ----------
// T: the ground's heights; x, z, gy: where it stands; court: { x, z, r, y } (so that nothing grows through it)
export function buildBareTree(scene, cols, T, cfg) {
  const { x, z, y: gy } = T.TREE, R = rng(12001), parts = [], tips = [], t0 = performance.now();
  const G = new THREE.Group(); G.position.set(x, gy, z); scene.add(G);
  // the trunk: 190 m to the crown, twisting, wide as a village at the foot
  const tp = []; for (let i = 0; i <= 13; i++) { const t = i / 13; tp.push([Math.sin(t * 2.6) * 7, -8 + t * 176, Math.cos(t * 1.9) * 5 - 5, 25 * (1 - t * 0.62) * (1 + 0.5 * Math.pow(1 - t, 7))]); }
  parts.push(paint(barkTrunk(tp, 44, 18, 0.17, 0.32), BARK_A, BARK_B, 0.09, 3)); cols.cyl(x, z - 4, 25, gy - 10, gy + 190);
  const at = (t) => { const f = clamp(t, 0, 1) * 13, i = Math.min(12, Math.floor(f)), k = f - i; return [0, 1, 2, 3].map(q => lerp(tp[i][q], tp[i + 1][q], k)); };
  // roots: they reach out on both sides and behind; the front is left open for the court
  for (let i = 0; i < 9; i++) {
    const a = Math.PI / 2 + 0.72 + (TAU - 1.44) * (i + 0.5) / 9 + (R() - 0.5) * 0.16, L = 46 + R() * 34, pts = [], turn = (R() - 0.5) * 0.5;
    for (let k = 0; k <= 8; k++) { const t = k / 8, d = 16 + t * L; pts.push([Math.cos(a + t * turn) * d, 20 * Math.pow(1 - t, 1.7) - 7 * t + 3, Math.sin(a + t * turn) * d - 3, 8.5 * (1 - t) + 1.3]); }
    parts.push(paint(barkTrunk(pts, 14, 6, 0.18, 0.5), BARK_A, BARK_B, 0.11, i)); for (let k = 1; k < 8; k++) { const p = pts[k]; if (gy + p[1] + p[3] > 0.3) cols.cyl(x + p[0], z + p[2], p[3] * 0.92, gy - 8, gy + p[1] + p[3] * 0.8); }
  }
  // the crown: great boughs from the upper half of the trunk, each splitting four times more, down to twigs
  for (let i = 0; i < 11; i++) {
    const t = 0.44 + 0.54 * (i + 0.5) / 11, c = at(t), a = i * 2.399963 + 0.5, up = 0.3 + 0.62 * (i / 10), d = new V3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)), s = c[3] * 0.62;
    grow(R, parts, tips, new V3(c[0] + d.x * s, c[1], c[2] + d.z * s), d, 92 - i * 2.4 + R() * 16, c[3] * 0.5, 0);
  }
  grow(R, parts, tips, new V3(...at(0.985).slice(0, 3)), new V3(0.1, 1, 0.1).normalize(), 74, at(1)[3] * 0.92, 0);
  // the hollow where the Heart was, high enough to be seen from the court
  const HY = 25, axis = at((HY + 8) / 176), F = new V3(0, 0, 1), P0 = new V3(axis[0], HY, axis[2] + axis[3] * 1.12 + 2.2), SIDE = new V3().crossVectors(F, UP), bm = new THREE.Matrix4().makeBasis(SIDE, F, UP.clone().multiplyScalar(1.35)).setPosition(P0);
  { const prof = [[11.5, -13], [9.4, -6], [7.4, -1], [6.3, 1.1], [5.4, 2.0], [4.6, 2.1], [4.0, 1.5], [3.6, 0.4], [3.2, -0.8], [2.5, -1.8], [1.5, -2.4], [0.01, -2.6]], g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 40); paint(g, BARK_A, BARK_B, 0.35, 7);
    const p = g.attributes.position, c = g.attributes.color, D = new THREE.Color('#1c0f22'), LIP = new THREE.Color('#b08478'), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), h = p.getY(i); k.setRGB(c.getX(i), c.getY(i), c.getZ(i)); if (r < 4.1) k.lerp(D, Math.pow(clamp((1.8 - h) / 4, 0, 1), 0.55)); else k.lerp(LIP, clamp(1 - Math.abs(h - 2) / 1.2, 0, 1) * 0.5); c.setXYZ(i, k.r, k.g, k.b); }
    g.applyMatrix4(bm); parts.push(g); }
  const wood = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.55, bounce: 0.35 })); wood.castShadow = true; wood.receiveShadow = true; G.add(wood);
  const rg = new THREE.TorusGeometry(4.1, 0.26, 8, 48); rg.rotateX(-Math.PI / 2); rg.translate(0, 1.75, 0); rg.applyMatrix4(bm); const rim = new THREE.Mesh(rg, glowMat('#7a4cff', { k: 1.1 })); G.add(rim);
  // ---------- the leaves that hang ----------
  const geo = leafGeo(), mat = leafMat(), k = 0.6 + 0.4 * Math.min(1.4, cfg.trees || 1), list = [], low = [], cu = T.COURT, cy = T.COURT_Y, sit = (px, pz) => Math.max(T.height(px, pz), 0, Math.hypot(px - cu.x, pz - cu.z) < cu.r ? cy : -9) + 0.05;
  const leaf = (px, py, pz, s, o) => Object.assign({ x: px, y: py, z: pz, s, rx: (R() - 0.5) * 2.6, ry: R() * TAU, rz: (R() - 0.5) * 2.6, c: Math.floor(R() * R() * 8), seed: R(), delay: R(), floor: sit(px, pz), wind: R() }, o);
  const tot = Math.round(3000 * k), tw = tips.length;
  for (let i = 0; i < tot; i++) { const p = tips[Math.floor(R() * tw)], f = Math.pow(R(), 2.2); list.push(leaf(x + p.x * (1 + (R() - 0.5) * 0.12) + (R() - 0.5) * 9, gy + p.y * (1 - f * 0.55) - 1 - R() * 4, z + p.z * (1 + (R() - 0.5) * 0.12) + (R() - 0.5) * 9, 1.0 + R() * 1.3)); }
  // a slow whirl of them, stopped on its way down round the court
  for (let i = 0; i < Math.round(1100 * k); i++) { const t = R(), a = t * 11 + R() * 1.5 + (i % 3) * TAU / 3, d = lerp(26, 96, Math.pow(t, 0.8)) + (R() - 0.5) * 16, px = cu.x + Math.cos(a) * d, pz = cu.z + Math.sin(a) * d * 0.95; list.push(leaf(px, Math.max(sit(px, pz) + 4.5, 5 + (1 - t) * 78 + (R() - 0.5) * 14), pz, 0.5 + R() * 0.8)); }
  const hang = leafMesh(list, geo, mat); scene.add(hang);
  // the ones low enough to walk into
  for (let i = 0; i < 520; i++) { const near = i < 300, a = R() * TAU, d = near ? 6 + Math.sqrt(R()) * 92 : 100 + Math.sqrt(R()) * 270, px = (near ? cu.x : 0) + Math.cos(a) * d, pz = (near ? cu.z : 60) + Math.sin(a) * d; if (Math.hypot(px - x, pz - z) < 30) continue; const f = sit(px, pz); low.push(leaf(px, f + 0.5 + R() * R() * 5.5, pz, 0.3 + R() * 0.34, { floor: f })); }
  const lowM = leafMesh(low, geo, mat.clone()); lowM.material.uniforms = Object.assign({}, mat.uniforms, { uFall: { value: 0 } }); scene.add(lowM);
  // (and some that did land, long ago, before it stopped: they lie on the water)
  const lying = []; for (let i = 0; i < 380; i++) { const a = R() * TAU, d = 40 + Math.pow(R(), 0.7) * 190, px = cu.x + Math.cos(a) * d, pz = cu.z + Math.sin(a) * d; if (T.height(px, pz) > 0.02 || Math.hypot(px - x, pz - z) < 34) continue; lying.push(leaf(px, 0.035, pz, 0.35 + R() * 0.4, { rx: (R() - 0.5) * 0.2, rz: (R() - 0.5) * 0.2 })); }
  const lyM = leafMesh(lying, geo, mat); scene.add(lyM);

  const moving = [], S = {
    x, z, gy, group: G, wood, rim, hang, low, lowM, lying: lyM, mat, tips, ms: 0, uFall: mat.uniforms.uFall, let: false,
    mouth: new V3(x + P0.x, gy + P0.y, z + P0.z + 2), heartPos: new V3(x + P0.x, gy + P0.y, z + P0.z - 0.2), top: gy + 262,
    crown: tips.filter((_, i) => i % 40 === 0).map(p => [x + p.x, z + p.z, 9, 1]),
    // all of it lets go (the ending)
    release() { this.let = true; this.lowFrom = 0; }, reset() { this.let = false; mat.uniforms.uFall.value = 0; lowM.material.uniforms.uFall.value = 0; },
    // the light of the sky on them
    light(sky) { const h = sky.hemi; mat.uniforms.uSky.value.copy(h.color).multiplyScalar(h.intensity * 0.72); },
    update(dt, P) {
      if (this.let) { mat.uniforms.uFall.value += dt; lowM.material.uniforms.uFall.value += dt; return; }
      if (!P) return;
      // whatever Sprig brushes against wakes up and falls
      for (let i = 0; i < low.length; i++) { const f = low[i]; if (f.on) continue; const dx = f.x - P.x, dz = f.z - P.z; if (dx * dx + dz * dz < 1.7 && f.y > P.y - 0.3 && f.y < P.y + 2.2) { f.on = 1; f.t = 0; f.y0 = f.y; f.vx = dx * 0.5; f.vz = dz * 0.5; moving.push(i); } }
      for (let j = moving.length - 1; j >= 0; j--) {
        const i = moving[j], f = low[i]; f.t += dt; const T0 = Math.max(0.6, (f.y0 - f.floor) / 1.15), u = Math.min(1, f.t / T0), sw = Math.sin(f.t * 3.1 + f.seed * 9) * (1 - u) * 0.5;
        f.y = lerp(f.y0, f.floor, u); f.x += (f.vx * (1 - u) + sw * 0.7) * dt; f.z += (f.vz * (1 - u) + Math.cos(f.t * 2.3 + f.seed * 5) * (1 - u) * 0.3) * dt;
        _m.compose(_p.set(f.x, f.y, f.z), _q.setFromEuler(_e.set(f.rx * (1 - u) + sw, f.ry + f.t * (1 - u), f.rz * (1 - u) + sw * 0.6)), _s.setScalar(f.s)); lowM.setMatrixAt(i, _m); lowM.instanceMatrix.needsUpdate = true; if (u >= 1) moving.splice(j, 1);
      }
    }
  };
  S.ms = Math.round(performance.now() - t0); return S;
}
