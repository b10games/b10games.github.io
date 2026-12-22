// Two places that are not like the other resting places (world/rest_props.js):
//  - the clock let into the floor of the Keepers' hall, whose one long hand is a sword, and
//  - the pools of black water, one in every age, that show the stars in the middle of the day. At the bottom of each
//    lies a splinter of the night (game/rest_gifts.js: when it comes up, and what happens then).
// Local space, as for the others: y = 0 is the ground, +z is the side people come from.
import { THREE, U, GLSL_COMMON, worldMat, glowMat, tint, TAU, clamp, lerp, smooth } from '../core/engine.js';
import { Kit, pulse } from './rest_props.js';

const V = THREE.Vector3, PI = Math.PI;

// ---------- the night sky as something one can look into ----------
// d: the direction one looks in; the stars stay where they are when the eye moves, as real ones do
const NIGHT = /* glsl */`
float nh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 tt_night(vec3 d, float t){
  vec2 q = d.xz / (abs(d.y) + .55); vec3 c = vec3(0.);
  for (int i = 0; i < 3; i++) { float s = 7. + float(i) * 8.; vec2 g = q * s + float(i) * 7.3, id = floor(g), f = fract(g) - .5; float r = nh(id); vec2 o = vec2(nh(id + 3.1), nh(id + 7.7)) - .5;
    float e = length(f - o * .7), tw = .6 + .4 * sin(t * (1.2 + r * 3.) + r * 40.); c += mix(vec3(.72, .84, 1.), vec3(1., .8, .95), nh(id + 1.7)) * pow(max(0., 1. - e / (.045 + .07 * r * r)), 2.) * step(.52, r) * tw * (3.6 - float(i) * .8); }
  float b = q.x * .6 + q.y * .8 + .15, n = tt_noise(q * 5. + 3.) * .6 + tt_noise(q * 13.) * .4; c += (vec3(.20, .10, .42) + vec3(.02, .12, .22) * n) * exp(-b * b * 7.) * (.35 + n) * .4;
  return c;
}`;
const share = (m) => { for (const k in U) m.uniforms[k] = U[k]; return m; };

// ---------- the clock in the floor ----------
export function buildDial() {
  const K = new Kit(31), gold = '#eabf5a', enamel = '#fff6e2', ink = '#4a3a2c', blue = '#33488c';
  K.cyl(1.7, 1.76, 0.07, 64, enamel, 0, 0.035, 0); K.put(new THREE.TorusGeometry(1.7, 0.055, 8, 64), gold, 0, 0.055, 0, PI / 2, 0, 0, 1, 1, 0.8); K.put(new THREE.TorusGeometry(1.02, 0.016, 6, 56), gold, 0, 0.072, 0, PI / 2, 0, 0);
  // twelve strokes, the quarter hours broad, and a dot for every minute between them
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 15 === 0, r = i % 5 ? 1.57 : big ? 1.3 : 1.36, x = Math.sin(a) * r, z = -Math.cos(a) * r; if (i % 5) K.cyl(0.013, 0.013, 0.01, 6, ink, x, 0.074, z); else { K.put(new THREE.BoxGeometry(big ? 0.085 : 0.045, 0.012, big ? 0.42 : 0.3), gold, x, 0.075, z, 0, -a, 0); if (big) K.put(new THREE.BoxGeometry(0.03, 0.014, 0.34), blue, x, 0.077, z, 0, -a, 0); } }
  // a sun with rays, inlaid round the middle, and the boss the hand turns on
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = new THREE.Shape(); s.moveTo(-0.075, 0.3); s.lineTo(0, i % 2 ? 0.62 : 0.88); s.lineTo(0.075, 0.3); const g = new THREE.ShapeGeometry(s); g.rotateX(-PI / 2); g.rotateY(-a); K.put(g, i % 2 ? '#d9a94a' : blue, 0, 0.073, 0); }
  K.cyl(0.27, 0.31, 0.05, 32, gold, 0, 0.08, 0); K.cyl(0.07, 0.07, 0.012, 16, '#15110d', 0, 0.106, 0);
  // (lit once it runs: a thin ring round the rim)
  K.lit(new THREE.TorusGeometry(1.82, 0.014, 6, 64), '#8dffc8', 0, 0.03, 0, PI / 2, 0, 0);
  K.bump(0, 0, 0.3, 1.9, { noStand: true }); const R = K.done({ k: 1.5 });
  // the light that goes round with the hand, from stroke to stroke
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.36).translate(0, 0.082, -1.33), glowMat('#8dffc8', { k: 2.2 })), arm = new THREE.Group(); arm.add(mark); R.group.add(arm);
  return { ...R, arm, mark, hold: { p: [0, 0.13, 0], r: [-PI / 2, 0, 0] }, stand: [0, 1.95], top: 2.4, tick(dt, t, c) { const k = c.awake || 0; pulse(R, 0.02 + k * (0.75 + 0.2 * Math.sin(t * 2.2))); mark.visible = k > 0.98; } };
}

// ---------- the black pools ----------
const RW = 1.95, WY = 0.2;                        // how wide the water is, and how high it stands
const water = () => share(new THREE.ShaderMaterial({
  uniforms: { k: { value: 1 }, deep: { value: 1 }, wake: { value: 0 } },
  vertexShader: 'varying vec3 vWP; varying vec2 vQ; void main(){ vQ = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vWP; varying vec2 vQ; uniform float k, deep, wake;\n${GLSL_COMMON}\n${NIGHT}
  void main(){
    float t = uTime, r = length(vQ); vec2 u = vQ / max(r, .02); vec3 v = normalize(vWP - cameraPosition);
    // hardly a ripple; when something comes up through it, rings run out
    float w = cos(r * 19. - t * 1.7) * .010 + cos(r * 15. - t * 7.) * .085 * wake * (1. - r / ${RW.toFixed(2)} * .6);
    vec3 n = normalize(vec3(u.x * w + .008 * sin(vQ.y * 9. + t), 1., u.y * w + .008 * sin(vQ.x * 8. - t * .8))), f = reflect(v, n); f.y = abs(f.y);
    vec3 c = vec3(.004, .003, .010) + tt_night(f, t) * k;
    // far down: something violet that breathes
    vec2 q = vQ + v.xz / max(-v.y, .16) * 1.05; float g = dot(q, q); c += vec3(.34, .10, .80) * (exp(-g * 3.2) * .55 + exp(-g * 22.) * .9) * deep * (.5 + .5 * sin(t * .85));
    // seen flat, a little of the day's own sky lies on it
    float e = pow(1. - max(dot(-v, n), 0.), 4.); c = mix(c, uFogCol * .5, e * .4); c *= smoothstep(${RW.toFixed(2)}, ${(RW - 0.3).toFixed(2)}, r) * .85 + .15;
    gl_FragColor = vec4(tt_fog(c, vWP), 1.);
  }` }));

// one petal: narrow at the foot, pointed, a little hollow; its foot at the origin, growing up
function petalGeo() {
  const p = [], id = [], N = 6; for (let i = 0; i <= N; i++) { const t = i / N, w = Math.sin(PI * Math.min(1, 0.1 + t * 0.9)) * 0.052, c = 0.045 * Math.sin(t * PI); p.push(-w, t * 0.21, c + w * 0.25, 0, t * 0.21, c, w, t * 0.21, c + w * 0.25); }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; id.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
const RINGS = {
  // old stones, moss, black reeds: nobody remembers who laid them
  forest(K) {
    const dark = ['#454b57', '#383d49', '#515866', '#404752'];
    for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + 0.1, front = Math.sin(a) > 0.72, s = front ? K.r(0.26, 0.32) : K.r(0.34, 0.56), r = 2.3 + s * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r; K.rock(s, dark[i % 4], x, front ? 0.05 : s * 0.42, z, 1.05, front ? 0.72 : K.r(0.8, 1.25), 0.9, 0.16); if (!front && i % 3 === 0) K.rock(s * 0.72, '#4c6b45', x * 1.01, s * 0.95, z * 1.01, 1.1, 0.35, 1, 0.12); K.bump(x, z, s * 0.85, front ? 0.28 : s * 1.1, { noStand: !front }); }
    for (let i = 0; i < 26; i++) { const a = -PI / 2 + K.r(-1.9, 1.9), r = K.r(2.75, 3.3), h = K.r(0.7, 1.5); K.put(new THREE.ConeGeometry(0.028, h, 4), i % 3 ? '#26333a' : '#3a4b4a', Math.cos(a) * r, h * 0.46, Math.sin(a) * r, K.r(-0.12, 0.12), K.r(0, 3), K.r(-0.14, 0.14)); if (i % 4 === 0) K.cyl(0.05, 0.05, 0.2, 7, '#2c211c', Math.cos(a) * r, h * 0.94, Math.sin(a) * r); }
  },
  // a wreath of dark crystals, leaning away from the water
  sky(K) {
    const dark = ['#2c2547', '#3a3160', '#241f3a', '#4a3f7a'];
    for (let i = 0; i < 19; i++) { const a = i / 19 * TAU, front = Math.sin(a) > 0.72, h = front ? K.r(0.16, 0.26) : K.r(0.6, 1.5), w = front ? 0.24 : K.r(0.17, 0.3), r = 2.28 + K.r(0, 0.18), x = Math.cos(a) * r, z = Math.sin(a) * r, l = front ? 0.1 : K.r(0.15, 0.42);
      const g = new THREE.CylinderGeometry(w * 0.8, w, h * 0.72 + 0.4, 6, 1); g.translate(0, h * 0.36 - 0.2, 0); const t = new THREE.ConeGeometry(w * 0.8, h * 0.34, 6, 1); t.translate(0, h * 0.89, 0); for (const q of [g, t]) { q.rotateY(K.r(0, 1)); q.rotateX(Math.sin(a) * l); q.rotateZ(-Math.cos(a) * l); K.put(q.toNonIndexed(), dark[i % 4], x, 0, z); } K.bump(x, z, w * 0.95, h * 0.9, { noStand: true }); }
    K.put(new THREE.TorusGeometry(2.12, 0.17, 7, 44), '#352d55', 0, 0.12, 0, PI / 2, 0, 0, 1, 1, 0.8);
  },
  // the paving has sunk, and the kerb stands round the hole; the lamp beside it has given up
  city(K) {
    const con = ['#6a6f7e', '#5b606f', '#747a8a'];
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.12, front = Math.sin(a) > 0.7, x = Math.cos(a) * 2.42, z = Math.sin(a) * 2.42; K.box(K.r(0.72, 0.98), front ? 0.24 : K.r(0.3, 0.46), 0.52, con[i % 3], x, front ? 0.06 : 0.15, z, K.r(-0.1, 0.1) + (front ? 0 : 0.12), PI / 2 - a, K.r(-0.09, 0.09)); K.bump(x, z, 0.42, front ? 0.22 : 0.4, { noStand: false }); }
    for (let i = 0; i < 9; i++) { const a = K.r(0, TAU), r = K.r(3.0, 3.5); K.box(K.r(0.5, 0.9), 0.1, K.r(0.4, 0.7), con[i % 3], Math.cos(a) * r, 0.03, Math.sin(a) * r, K.r(-0.1, 0.1), K.r(0, 3), K.r(-0.1, 0.1)); }
    K.limb([[-2.5, -0.2, -2.0], [-2.5, 1.6, -2.0], [-2.42, 3.1, -1.94], [-2.0, 3.7, -1.6], [-1.35, 3.72, -1.1]], 0.085, 0.05, '#2f3440', 8, 16); K.box(0.62, 0.1, 0.24, '#2f3440', -1.12, 3.68, -0.92, 0, -0.69, 0.05); K.box(0.5, 0.03, 0.17, '#4a4658', -1.12, 3.62, -0.92, 0, -0.69, 0.05); K.bump(-2.5, -2.0, 0.16, 3.6, { noStand: true });
    K.limb([[-2.44, 0.7, -1.9], [-2.2, 0.35, -1.6], [-2.05, 0.1, -1.2]], 0.03, 0.02, '#15161c', 6, 10);
  }
};
export function buildPool(era) {
  const K = new Kit(era === 'sky' ? 43 : era === 'city' ? 47 : 41); (RINGS[era] || RINGS.forest)(K);
  K.put(new THREE.TorusGeometry(RW + 0.08, 0.15, 6, 44), era === 'city' ? '#3d404c' : '#2a2c36', 0, WY - 0.08, 0, PI / 2, 0, 0); K.put(new THREE.CylinderGeometry(RW + 0.1, RW + 0.1, 0.7, 36, 1, true), '#1c1d25', 0, WY - 0.37, 0);
  // moon-flowers, in threes and fours: they keep their heads shut until it is dark
  const F = []; for (const [a, n] of [[0.32, 3], [2.7, 4], [4.05, 4], [5.45, 3]]) for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.15 + K.r(-0.03, 0.03), r = 2.85 + K.r(-0.08, 0.5), h = K.r(0.32, 0.72), x = Math.cos(b) * r, z = Math.sin(b) * r, ox = K.r(-0.1, 0.1), oz = K.r(-0.1, 0.1); K.limb([[x, -0.05, z], [x + ox * 0.3, h * 0.55, z + oz * 0.3], [x + ox, h, z + oz]], 0.016, 0.011, '#4f7a5a', 5, 6); F.push([x + ox, h, z + oz, K.r(0.85, 1.25), K.r(0, TAU)]); for (const s of [-1, 1]) K.put(new THREE.ConeGeometry(0.035, 0.22, 4), '#44704f', x + s * 0.05, 0.12, z, 0, 0, s * -0.7, 1, 1, 0.35); }
  const NP = 7, petals = new THREE.InstancedMesh(petalGeo(), worldMat({ color: '#efe6ff', double: true, wrap: 0.85, rim: 0.8, emissive: '#b8a2ff', ei: 0 }), F.length * NP * 2); petals.frustumCulled = false;
  const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), glowMat('#fff0b8', { k: 1.6 }), F.length); hearts.frustumCulled = false; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new V(), s = new V(); let was = -1;
  const open = (k) => { if (Math.abs(k - was) < 0.004) return; was = k; let n = 0;
    F.forEach(([x, y, z, z1, a0], f) => { for (let l = 0; l < 2; l++) for (let i = 0; i < NP; i++) { e.set(lerp(0.1 + l * 0.05, l ? 0.72 : 1.28, k), a0 + (i + l * 0.5) / NP * TAU, 0); q.setFromEuler(e); p.set(x, y, z); s.setScalar(z1 * (l ? 0.8 : 1) * lerp(0.82, 1, k)); petals.setMatrixAt(n++, M.compose(p, q, s)); } q.identity(); p.set(x, y + 0.03, z); s.setScalar(z1 * k + 0.001); hearts.setMatrixAt(f, M.compose(p, q, s)); }); petals.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true; petals.material.emissiveIntensity = 0.75 * k; };
  const R = K.done(), sheet = new THREE.CircleGeometry(RW, 48); sheet.rotateX(-PI / 2); const wm = water(), W = new THREE.Mesh(sheet, wm); W.position.y = WY; R.group.add(W, petals, hearts); open(0);
  let stars = 1, mt = 0;
  return { ...R, water: W, hold: { p: [0, 1.42, 0], r: [0.12, 0, 0.1], float: 0.07, turn: 0.35 }, stand: [0, 3.02], top: 1.9,
    tick(dt, t, c) {
      const night = c.night || 0; open(smooth(0.2, 0.75, night)); stars += ((c.taken ? 0.05 : 1) - stars) * Math.min(1, dt * 0.9); wm.uniforms.k.value = stars; wm.uniforms.deep.value = c.taken ? 0 : 1 - (c.up || 0) * 0.85; wm.uniforms.wake.value = c.wake || 0;
      mt -= dt; if (c.near > 0 && mt <= 0) { mt = night > 0.5 ? 0.16 : 0.5; const a = Math.random() * TAU, r = Math.random() * 3.2, P = c.world(Math.cos(a) * r, 0.25 + Math.random() * 0.4, Math.sin(a) * r); if (!c.taken || night > 0.5) c.fx.one(night > 0.5 && Math.random() < 0.6 ? 'mote' : 'gloommote', P.x, P.y, P.z, 0, 0.25, 0, night > 0.5 ? { col: [1.5, 1.3, 2.6], life: 3 } : { life: 2.4 }); }
    } };
}

// a splinter of the night: a black shard with stars far inside it, and two crumbs of it going round
export function buildShard() {
  const g = new THREE.Group(), mat = share(new THREE.ShaderMaterial({ uniforms: { k: { value: 1 } },
    vertexShader: 'varying vec3 vN, vWP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vWP; uniform float k;\n${GLSL_COMMON}\n${NIGHT}
    void main(){ vec3 v = normalize(vWP - cameraPosition), n = normalize(vN); float e = pow(1. - abs(dot(v, n)), 2.6); vec3 d = refract(v, n, .72); if (dot(d, d) < .1) d = v;
      vec3 c = vec3(.012, .006, .03) + tt_night(d, uTime) * 1.25 + vec3(.52, .24, 1.25) * e * 1.7 * k + vec3(.8, .75, 1.2) * pow(max(dot(reflect(v, n), normalize(vec3(.4, .8, .3))), 0.), 26.) * .9; gl_FragColor = vec4(tt_fog(c, vWP), 1.); }` }));
  const splinter = (r, h, n, seed) => { const a = new THREE.ConeGeometry(r, h * 0.66, n, 1).translate(0, h * 0.33, 0), b = new THREE.ConeGeometry(r, h * 0.34, n, 1).rotateX(PI).translate(0, -h * 0.17, 0); const out = [a, b].map(x => x.toNonIndexed()); for (const x of out) { const P = x.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i)) < 0.001) { const an = Math.round(Math.atan2(P.getZ(i), P.getX(i)) * 10), f = 0.72 + 0.5 * Math.abs(Math.sin(an * 12.9 + seed)); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } x.computeVertexNormals(); } return out; };
  for (const x of splinter(0.17, 0.92, 5, 1)) { const m = new THREE.Mesh(x, mat); m.castShadow = true; g.add(m); }
  const small = [0, 1].map(i => { const o = new THREE.Group(); for (const x of splinter(0.05, 0.24, 4, 3 + i)) o.add(new THREE.Mesh(x, mat)); g.add(o); return o; }), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color('#7a4cff').multiplyScalar(0.8), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); halo.scale.setScalar(2.1); g.add(halo);
  g.userData.tick = (dt, t) => { small.forEach((o, i) => { const a = t * (1.1 + i * 0.4) + i * PI; o.position.set(Math.cos(a) * (0.34 + i * 0.06), Math.sin(t * 1.3 + i * 2) * 0.16, Math.sin(a) * (0.34 + i * 0.06)); o.rotation.set(t * 0.9 + i, t * 0.7, 0); }); mat.uniforms.k.value = 0.85 + 0.25 * Math.sin(t * 1.9); };
  g.userData.tick(0, 0); return g;
}
let halo = null; function haloTex() { if (halo) return halo; const n = 64, D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 31.5, y - 31.5) / 32, k = Math.pow(clamp(1 - r, 0, 1), 2.4) * 255, i = (y * n + x) * 4; D[i] = D[i + 1] = D[i + 2] = k; D[i + 3] = 255; } halo = new THREE.DataTexture(D, n, n); halo.magFilter = halo.minFilter = THREE.LinearFilter; halo.needsUpdate = true; return halo; }
