// The sky over each era: a deep blue dome with a soft bright horizon, the sun with its glow, stars and a big
// moon at night, and huge fluffy clouds (clusters of soft puffs, lit from the sun's side, warm at sunset).
// It also runs the clock: the sun moves across the sky, the colours of the light, the haze and the clouds
// follow the time of day, and the shadow-casting sunlight follows the player.
import { THREE, U, lerp, clamp, smooth, blobGeo, merge, GLSL_COMMON, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const L = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
// key moments of the day: hour, zenith, horizon (= haze), haze towards the sun, sun colour & strength,
// sky light, ground light, lit cloud, shaded cloud
export const KEYS_FOREST = [
  { h: 0,    zen: L('#0a1334'), hor: L('#2a3d7a'), sunHaze: L('#34447e'), sun: L('#bccdff'), sunK: 0.6, sky: L('#7d94e6'), gnd: L('#46588e'), hemiK: 1.0, cLit: L('#4a5c96'), cShade: L('#1c2448') },
  { h: 4.8,  zen: L('#101c48'), hor: L('#3a4484'), sunHaze: L('#6a5688'), sun: L('#bccaff'), sunK: 0.5, sky: L('#7c8cde'), gnd: L('#4a5688'), hemiK: 0.98, cLit: L('#4a4d84'), cShade: L('#1d2042') },
  { h: 6,    zen: L('#3a5aa8'), hor: L('#f4a77a'), sunHaze: L('#ffb27a'), sun: L('#ffad6b'), sunK: 1.2,  sky: L('#90a6d8'), gnd: L('#5a4a3a'), hemiK: 0.85, cLit: L('#ffcaa0'), cShade: L('#8b7fb0') },
  { h: 8,    zen: L('#2f7be2'), hor: L('#b9dcf6'), sunHaze: L('#ffe1b5'), sun: L('#fff0d8'), sunK: 2.45, sky: L('#a6cdf2'), gnd: L('#6b7a46'), hemiK: 1.25, cLit: L('#ffffff', 1.12), cShade: L('#aebedf') },
  { h: 12.5, zen: L('#1f6fe0'), hor: L('#c4e3fa'), sunHaze: L('#fff0d2'), sun: L('#fffaf0'), sunK: 2.75, sky: L('#a9d2f6'), gnd: L('#6e8048'), hemiK: 1.3,  cLit: L('#ffffff', 1.18), cShade: L('#b3c4e6') },
  { h: 16.5, zen: L('#2a72d8'), hor: L('#cde3f3'), sunHaze: L('#ffe0a8'), sun: L('#ffe9c4'), sunK: 2.5,  sky: L('#a6c8ee'), gnd: L('#72784a'), hemiK: 1.2,  cLit: L('#fff6e8', 1.1), cShade: L('#aab6d8') },
  { h: 18.6, zen: L('#36569e'), hor: L('#ff9a66'), sunHaze: L('#ff8f52'), sun: L('#ff8f4a'), sunK: 1.6,  sky: L('#8e94c8'), gnd: L('#5a4636'), hemiK: 0.95, cLit: L('#ffb489'), cShade: L('#7a6ea4') },
  { h: 19.8, zen: L('#1c2460'), hor: L('#8a4f86'), sunHaze: L('#c25a6a'), sun: L('#ff6a4a'), sunK: 0.5,  sky: L('#8684cc'), gnd: L('#5a4c74'), hemiK: 0.92,  cLit: L('#a06a96'), cShade: L('#3a3060') },
  { h: 21,   zen: L('#0a1334'), hor: L('#2a3d7a'), sunHaze: L('#34447e'), sun: L('#bccdff'), sunK: 0.6, sky: L('#7d94e6'), gnd: L('#46588e'), hemiK: 1.0, cLit: L('#4a5c96'), cShade: L('#1c2448') },
  { h: 24,   zen: L('#0a1334'), hor: L('#2a3d7a'), sunHaze: L('#34447e'), sun: L('#bccdff'), sunK: 0.6, sky: L('#7d94e6'), gnd: L('#46588e'), hemiK: 1.0, cLit: L('#4a5c96'), cShade: L('#1c2448') }
];
// the Sky Isles in the first days: deeper blue above, brighter haze, a white sea of clouds below that lights
// the islands from underneath, and warmer, pinker mornings and evenings
const N0 = { h: 0, zen: L('#0b163c'), hor: L('#30468c'), sunHaze: L('#3c4c8e'), sun: L('#c2d2ff'), sunK: 0.62, sky: L('#8299ea'), gnd: L('#5a6eae'), hemiK: 1.02, cLit: L('#5a6cac'), cShade: L('#263060') };
export const KEYS_SKY = [
  N0,
  { h: 4.8,  zen: L('#16225a'), hor: L('#48509a'), sunHaze: L('#7a5a94'), sun: L('#c2ceff'), sunK: 0.52,  sky: L('#8492e2'), gnd: L('#5c66a4'), hemiK: 1.0, cLit: L('#5c5c9c'), cShade: L('#262a58') },
  { h: 6,    zen: L('#4a6cc0'), hor: L('#ffb58a'), sunHaze: L('#ffc08a'), sun: L('#ffb878'), sunK: 1.35, sky: L('#a0b4e8'), gnd: L('#e8b8a8'), hemiK: 0.95, cLit: L('#ffd6b0'), cShade: L('#a092c8') },
  { h: 8,    zen: L('#2280f0'), hor: L('#a8daff'), sunHaze: L('#fff0c8'), sun: L('#fff4e0'), sunK: 2.55, sky: L('#b0d8fa'), gnd: L('#d4e2ee'), hemiK: 1.35, cLit: L('#ffffff', 0.98), cShade: L('#b8cbeb') },
  { h: 12.5, zen: L('#186ee8'), hor: L('#a6dcff'), sunHaze: L('#fff6dc'), sun: L('#fffcf2'), sunK: 2.8,  sky: L('#a8d6fc'), gnd: L('#dce8f2'), hemiK: 1.4,  cLit: L('#ffffff', 1.0), cShade: L('#bcd0f0') },
  { h: 16.5, zen: L('#2276e4'), hor: L('#b2def8'), sunHaze: L('#ffe8b8'), sun: L('#ffefd0'), sunK: 2.6,  sky: L('#b0d2f4'), gnd: L('#e0dcd6'), hemiK: 1.3,  cLit: L('#fff8ec', 0.98), cShade: L('#b4bee2') },
  { h: 18.6, zen: L('#3c60b0'), hor: L('#ffa676'), sunHaze: L('#ff9c5e'), sun: L('#ff9a52'), sunK: 1.7,  sky: L('#9aa0d4'), gnd: L('#f0b498'), hemiK: 1.0,  cLit: L('#ffc09a'), cShade: L('#8a7cb4') },
  { h: 19.8, zen: L('#222c70'), hor: L('#9a5a96'), sunHaze: L('#d0647a'), sun: L('#ff7250'), sunK: 0.55, sky: L('#8c8cd2'), gnd: L('#7c6296'), hemiK: 0.95, cLit: L('#b078a6'), cShade: L('#423870') },
  { h: 21,   zen: L('#0b163c'), hor: L('#30468c'), sunHaze: L('#3c4c8e'), sun: L('#c2d2ff'), sunK: 0.62, sky: L('#8299ea'), gnd: L('#5a6eae'), hemiK: 1.02, cLit: L('#5a6cac'), cShade: L('#263060') },
  Object.assign({}, N0, { h: 24 })
];

// Neon City in the far future: clear blue days over the towers, pink and magenta sunsets, and nights of deep
// violet with the city's own glow on the horizon (it lights the clouds from below)
const C0 = { h: 0, zen: L('#100c36'), hor: L('#48246e'), sunHaze: L('#56327a'), sun: L('#c6caff'), sunK: 0.5, sky: L('#8878d8'), gnd: L('#6a4c8e'), hemiK: 0.95, cLit: L('#7656a8'), cShade: L('#322058') };
export const KEYS_CITY = [
  C0,
  { h: 4.8,  zen: L('#181246'), hor: L('#583480'), sunHaze: L('#8c4c8c'), sun: L('#c4c8ff'), sunK: 0.44,  sky: L('#8676d2'), gnd: L('#684c8a'), hemiK: 0.92, cLit: L('#6c4e98'), cShade: L('#2c2050') },
  { h: 6,    zen: L('#4c56b2'), hor: L('#ff9cb2'), sunHaze: L('#ffb2a2'), sun: L('#ffb28c'), sunK: 1.3,  sky: L('#a2aae2'), gnd: L('#c2a2ba'), hemiK: 0.95, cLit: L('#ffcaca'), cShade: L('#9c8aca') },
  { h: 8,    zen: L('#2a7aee'), hor: L('#b6d6ff'), sunHaze: L('#ffe6d2'), sun: L('#fff4e6'), sunK: 2.45, sky: L('#aacef8'), gnd: L('#a0a6b8'), hemiK: 1.25, cLit: L('#ffffff', 1.12), cShade: L('#b2bee6') },
  { h: 12.5, zen: L('#1e6ee8'), hor: L('#bedeff'), sunHaze: L('#fff4e2'), sun: L('#fffaf4'), sunK: 2.7,  sky: L('#aad2fa'), gnd: L('#a4a8ba'), hemiK: 1.3,  cLit: L('#ffffff', 1.18), cShade: L('#b8c8ee') },
  { h: 16.5, zen: L('#2a6ce0'), hor: L('#cadaf8'), sunHaze: L('#ffdac2'), sun: L('#ffecce'), sunK: 2.5,  sky: L('#aac6f0'), gnd: L('#aca4b2'), hemiK: 1.2,  cLit: L('#fff4ee', 1.1), cShade: L('#b0b4de') },
  { h: 18.6, zen: L('#3c4caa'), hor: L('#ff8cb6'), sunHaze: L('#ff7c9c'), sun: L('#ff8c6c'), sunK: 1.6,  sky: L('#9c8cd2'), gnd: L('#b27c9a'), hemiK: 0.95, cLit: L('#ffaac2'), cShade: L('#8c6cb2') },
  { h: 19.8, zen: L('#201c66'), hor: L('#b24c9c'), sunHaze: L('#e2528c'), sun: L('#ff5c7c'), sunK: 0.5,  sky: L('#9070cc'), gnd: L('#7c4e92'), hemiK: 0.94, cLit: L('#b26cb0'), cShade: L('#4c2e7a') },
  { h: 21,   zen: L('#100c36'), hor: L('#48246e'), sunHaze: L('#56327a'), sun: L('#c6caff'), sunK: 0.5, sky: L('#8878d8'), gnd: L('#6a4c8e'), hemiK: 0.95, cLit: L('#7656a8'), cShade: L('#322058') },
  Object.assign({}, C0, { h: 24 })
];

// The Last Evening, at the end of time. Its hour is held (it is always just before sunset): gold low down, rose and
// violet above. If the sun ever did go down there would be stars, and after them the first morning.
const E0 = { h: 0, zen: L('#090b30'), hor: L('#3c2c6c'), sunHaze: L('#523274'), sun: L('#aab6ff'), sunK: 0.4, sky: L('#5e5cb8'), gnd: L('#43366e'), hemiK: 0.85, cLit: L('#6060a8'), cShade: L('#27255a') };
export const KEYS_END = [
  E0,
  { h: 4.2,  zen: L('#1c2468'), hor: L('#a8608e'), sunHaze: L('#c8707e'), sun: L('#ffb0a0'), sunK: 0.45, sky: L('#7470c4'), gnd: L('#7a5a80'), hemiK: 0.9,  cLit: L('#c088a8'), cShade: L('#4a4486') },
  { h: 5.6,  zen: L('#3e5cb8'), hor: L('#ffb08c'), sunHaze: L('#ffc096'), sun: L('#ffc090'), sunK: 1.3,  sky: L('#a0b0e4'), gnd: L('#d4a898'), hemiK: 1.05, cLit: L('#ffd4b4'), cShade: L('#9490c8') },
  { h: 7.4,  zen: L('#2f80ea'), hor: L('#d4e8fa'), sunHaze: L('#fff0c8'), sun: L('#fff0d2'), sunK: 2.45, sky: L('#b0d4fa'), gnd: L('#cfd6dc'), hemiK: 1.3,  cLit: L('#ffffff', 1.05), cShade: L('#b8c8ee') },
  { h: 13,   zen: L('#4a68c0'), hor: L('#ffd0a0'), sunHaze: L('#ffe0b0'), sun: L('#ffe0b0'), sunK: 2.3,  sky: L('#b4b4ea'), gnd: L('#e0b8a4'), hemiK: 1.2,  cLit: L('#fff0dc'), cShade: L('#a8a0d4') },
  { h: 18,   zen: L('#34358f'), hor: L('#f98d5c'), sunHaze: L('#ff9c58'), sun: L('#ffad5e'), sunK: 2.0,  sky: L('#ac97dc'), gnd: L('#e09a8c'), hemiK: 1.18, cLit: L('#ffb48c'), cShade: L('#8a5c9c') },
  { h: 19,   zen: L('#2e2c84'), hor: L('#ff7e58'), sunHaze: L('#ff8c56'), sun: L('#ff7c4c'), sunK: 1.4,  sky: L('#9474c8'), gnd: L('#c47078'), hemiK: 1.08, cLit: L('#ff9e80'), cShade: L('#6e4e9e') },
  { h: 20,   zen: L('#151758'), hor: L('#b44c80'), sunHaze: L('#d86074'), sun: L('#ff6c5c'), sunK: 0.45, sky: L('#6e60bc'), gnd: L('#5e3e70'), hemiK: 0.92, cLit: L('#b06496'), cShade: L('#40306e') },
  { h: 21.6, zen: L('#0a0c34'), hor: L('#46306e'), sunHaze: L('#603878'), sun: L('#aab6ff'), sunK: 0.36, sky: L('#5e5cb8'), gnd: L('#43366e'), hemiK: 0.85, cLit: L('#6060a8'), cShade: L('#27255a') },
  Object.assign({}, E0, { h: 24 })
];
// where that sun stands: in the north, a little right of the Tree, sinking (if it is let go) at its own slow pace; the
// first morning comes up behind whoever steps out of the Door
const deg = Math.PI / 180;
export const DAWN_AZ = 147.5;      // (it comes up exactly where he has put his chair to look at: in the middle of the Last Door)
export function endSun(h, out = new THREE.Vector3()) {
  h = ((h % 24) + 24) % 24; const eve = h >= 12.5, el = (eve ? clamp((19 - h) * 7.4, -40, 40) : clamp((h - 5.2) * 8, -40, 44)) * deg, az = (eve ? 20 : DAWN_AZ) * deg;
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}

// Afterwards that same sun goes all the way round, every day: it comes up behind the Door, climbs over the eastern sea,
// goes down beside the Tree, and finds its way back below the horizon. (Its first hours and its last are the ones of the
// first morning and the last evening.)
const herm = (a, ma, b, mb, k) => { const q = k * k, c = q * k; return (2 * c - 3 * q + 1) * a + (c - 2 * q + k) * ma + (3 * q - 2 * c) * b + (c - q) * mb; };
export function endDay(h, out = new THREE.Vector3()) {
  h = ((h % 24) + 24) % 24; let az, el;
  if (h >= 4.2 && h < 7.4) { el = (h - 5.2) * 8; az = DAWN_AZ; }
  else if (h >= 7.4 && h < 17.4) { const k = (h - 7.4) / 10; el = herm(17.6, 80, 11.84, -74, k); az = lerp(DAWN_AZ, 20, smooth(0, 1, k)); }
  else if (h >= 17.4 && h < 20.6) { el = (19 - h) * 7.4; az = 20; }
  else { const k = ((h < 5 ? h + 24 : h) - 20.6) / 7.6; el = herm(-11.84, -56.24, -8, 60.8, k); az = lerp(20, DAWN_AZ - 360, smooth(0, 1, k)); }
  el *= deg; az *= deg; return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}
// how big it is: huge when it sets, small and clear when it comes up
export function endBig(h) { const k = h < 5 || h >= 21 ? 1 - smooth(21, 27, h < 5 ? h + 24 : h) : smooth(8, 16.5, h); return [4.4 + 5 * k, 1.5 - 0.15 * k, 0.3 - 0.04 * k, 0.8 * k]; }

const SKY_VS = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`;
const SKY_FS = `uniform vec3 zen; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sunHaze; uniform vec3 sunC; uniform vec3 sunD; uniform vec3 moonD; uniform float night; uniform float time; uniform float sunVis; uniform vec4 big; uniform vec3 bigA; uniform vec3 bigB;
varying vec3 vDir;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(hor, zen, pow(clamp(h, 0., 1.), 0.5));
  if (h < 0.) c = mix(hor, gnd, smoothstep(0., 0.3, -h));
  float s = max(dot(d, sunD), 0.);
  c += sunHaze * pow(s, 5.) * 0.45 * (1. - smoothstep(0.0, 0.6, h));
  c += sunC * sunVis * (smoothstep(0.9993, 0.99965, s) * 30. + pow(s, 260.) * 2.2 + pow(s, 24.) * 0.22);
  if (big.x > 0.) {
    // the last sun: huge and mild, paler at the top, with a few thin bands of haze across its lower half
    float r = acos(clamp(dot(d, sunD), -1., 1.)) / big.x, v = (h - sunD.y) / big.x, w = fwidth(r) * 1.2 + 0.002;
    float disc = 1. - smoothstep(1. - w, 1. + w, r), low = 1. - smoothstep(-0.95, 0.35, v);
    float band = smoothstep(0.42, 0.66, 0.5 + 0.5 * sin(v * 21. + sin(v * 6.) * 1.4)) * low;
    c += bigB * exp(-max(r - 1., 0.) * 1.5) * big.z * (1. - disc);
    c = mix(c, mix(bigB, bigA, smoothstep(-0.9, 0.75, v)) * big.y, disc * (1. - band * big.w));
  }
  if (night > 0.01 && h > -0.02) {
    vec3 cell = floor(d * 300.); float st = h3(cell);
    float tw = 0.55 + 0.45 * sin(time * 1.7 + st * 60.);
    c += vec3(0.85, 0.9, 1.) * step(0.9972, st) * tw * night * smoothstep(-0.02, 0.2, h) * 2.2;
    float m = max(dot(d, moonD), 0.);
    c += vec3(0.92, 0.94, 1.) * night * (smoothstep(0.99935, 0.9996, m) * 3.2 + pow(m, 80.) * 0.25 + pow(m, 8.) * 0.05);
  }
  gl_FragColor = vec4(c, 1.);
}`;

// ---------- clouds ----------
const CLOUD_VS = `attribute float shade; varying vec3 vN; varying vec3 vWP; varying float vShade;
void main(){
  vec4 w = vec4(position, 1.);
  #ifdef USE_INSTANCING
    w = instanceMatrix * w;
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  #else
    vN = normalize(mat3(modelMatrix) * normal);
  #endif
  w = modelMatrix * w; vWP = w.xyz; vShade = shade;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const CLOUD_FS = `uniform vec3 cLit; uniform vec3 cShade; varying vec3 vN; varying vec3 vWP; varying float vShade;
${GLSL_COMMON}
float puff(vec3 p){ return abs(tt_noise(p.xz + p.y * 0.7) * 2. - 1.); }
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vWP);
  // heaps on heaps, so that a cloud close by is not a smooth ball: their slopes catch the sun, their creases are blue
  float dist = length(vWP - cameraPosition), k = (1. - smoothstep(200., 2600., dist)), k2 = (1. - smoothstep(60., 700., dist)), big = puff(vWP * 0.021);
  float b = big * 8. * k + puff(vWP.yzx * 0.058 + 3.) * 2.2 * k2;
  vec3 gx = dFdx(vWP), gy = dFdy(vWP), r1 = cross(gy, n), r2 = cross(n, gx); float det = dot(gx, r1);
  vec3 m = abs(det) * n - sign(det) * (dFdx(b) * r1 + dFdy(b) * r2); m = dot(m, m) > 1e-12 ? normalize(m) : n;
  float lit = smoothstep(-0.25, 1., dot(m, uSunDir)) * mix(0.3, 1., vShade) * (1. - (1. - smoothstep(0., 0.5, big)) * k * 0.34), L = max(cLit.r, max(cLit.g, cLit.b));
  vec3 c = mix(cShade * vec3(0.6, 0.73, 0.97), cLit * mix(1., 0.84, smoothstep(0.7, 0.98, L)), lit);
  float rim = pow(1. - max(dot(n, v), 0.), 2.5);
  c += uSunCol * rim * 0.35 * pow(max(dot(-v, uSunDir), 0.), 2.) ;     // silver lining with the sun behind
  c += cLit * rim * 0.08;
  // far clouds fade into the haze (lightly: they are high up, above most of it)
  c = mix(c, uFogCol, smoothstep(2500., 6500., dist) * 0.65);
  gl_FragColor = vec4(c, 1.);
}`;

export function cloudCluster(seed, puffs) {
  const R = rng(seed), list = [];
  for (let i = 0; i < puffs; i++) {
    const a = R() * TAU, d = Math.pow(R(), 0.7) * 1.0;
    const x = Math.cos(a) * d * 1.7, z = Math.sin(a) * d * 0.9;
    const r = 0.45 + R() * 0.55 * (1 - d * 0.5);
    const y = r * 0.45 + R() * 0.25 + (1 - d) * 0.25;
    const g = blobGeo(r, seed * 31 + i, 2, 0.25, 0.85, 1.3);
    g.translate(x, y, z);
    // the bottoms of the puffs are flatter and darker
    const p = g.attributes.position, sh = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) { sh[k] = clamp((p.getY(k) - 0.05) / 1.1, 0, 1); if (p.getY(k) < 0.08) p.setY(k, 0.08 + (p.getY(k) - 0.08) * 0.25); }
    g.setAttribute('shade', new THREE.BufferAttribute(sh, 1));
    g.computeVertexNormals();
    list.push(g);
  }
  const m = merge(list);
  return m;
}

const WHITE = new THREE.Color(1, 1, 1);
export class Sky {
  constructor(scene, cfg, keys = KEYS_FOREST) {
    this.scene = scene; this.keys = keys; this.cfg = cfg;
    this.time = 9.5; this.dayLen = 24 * 60;        // real seconds for a whole day
    this.frozen = false;
    this.u = {
      zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sunHaze: { value: new THREE.Color() },
      sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, moonD: { value: new THREE.Vector3() }, night: { value: 0 }, time: { value: 0 }, sunVis: { value: 1 },
      big: { value: new THREE.Vector4(0, 1, 0, 0) }, bigA: { value: new THREE.Color() }, bigB: { value: new THREE.Color() }
    };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: this.u, side: THREE.BackSide, depthWrite: false, toneMapped: false }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    // lights
    this.sun = new THREE.DirectionalLight(0xffffff, 2.6);
    this.sun.castShadow = cfg.shadows > 0;
    if (cfg.shadows) {
      this.sun.shadow.mapSize.set(cfg.shadows, cfg.shadows);
      const s = this.sun.shadow.camera, R = cfg.shadowR; s.left = -R; s.right = R; s.top = R; s.bottom = -R; s.near = 1; s.far = 900;
      this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6; this.sun.shadow.radius = 2;
    }
    scene.add(this.sun); scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xa9d2f6, 0x6e8048, 1.3); scene.add(this.hemi);
    // clouds
    this.cloudU = { cLit: { value: new THREE.Color(1, 1, 1) }, cShade: { value: new THREE.Color(0.7, 0.75, 0.9) } };
    const cmat = this.cloudMat = new THREE.ShaderMaterial({ vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS, uniforms: Object.assign({}, U, this.cloudU), toneMapped: false });
    this.clouds = [];
    const R = rng(4242), shapes = [0, 1, 2, 3].map(i => cloudCluster(100 + i, 9 + i * 3));
    const n = Math.round(46 * cfg.clouds), perShape = Math.ceil(n / shapes.length);
    shapes.forEach((g, si) => {
      const im = new THREE.InstancedMesh(g, cmat, perShape); im.frustumCulled = false;
      const list = [];
      for (let i = 0; i < perShape; i++) {
        const a = R() * TAU, d = 900 + Math.pow(R(), 0.6) * 4200;
        const y = 330 + R() * 420 + (d > 3000 ? 160 : 0);
        list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y, y0: y, s: (110 + R() * 190) * (d > 3000 ? 1.7 : 1), r: R() * TAU, sp: 0.6 + R() * 0.8 });
      }
      im.userData.list = list; this.clouds.push(im); scene.add(im);
    });
    this.windDir = new THREE.Vector2(1, 0.25).normalize();
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.sv = new THREE.Vector3();
    this.apply();
  }
  // another age: its colours for each hour, how high its drifting clouds float, and its haze
  // o: { lift (metres the clouds move up), fog: [density, height falloff, base height, most], hold (an hour that never
  //      passes), sunAt (its own way for the sun), big (hour => [radius in degrees, brightness, glow round it, bands]), still (no clouds drift) }
  setEra(keys, o = {}) {
    this.keys = keys;
    for (const im of this.clouds) for (const c of im.userData.list) c.y = c.y0 + (o.lift || 0);
    const f = o.fog || [0.00034, 0.0052, 0, 0.86]; U.uFog.value.set(f[0], f[1], f[2], f[3]);
    this.hold = o.hold ?? null; this.sunAt = o.sunAt || null; this.big = o.big || null; this.still = !!o.still; this.shape = o.clouds || null;
    this.apply();
  }
  // the colours at an hour (blended between the key moments)
  sample(h) {
    const K = this.keys; let i = 0;
    while (i < K.length - 2 && K[i + 1].h <= h) i++;
    const a = K[i], b = K[i + 1], t = smooth(0, 1, (h - a.h) / Math.max(1e-3, b.h - a.h));
    const o = {};
    for (const k in a) { if (k === 'h') continue; o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k], t) : a[k].clone().lerp(b[k], t); }
    return o;
  }
  sunDir(h, out = new THREE.Vector3()) {
    if (this.sunAt) return this.sunAt(h, out);
    const t = (h - 6) / 12 * Math.PI;
    return out.set(Math.cos(t), Math.sin(t) * 0.86, 0.42 * Math.sin(t) + 0.28).normalize();
  }
  get night() { return this.u.night.value; }
  apply() {
    const h = (((this.hold ?? this.time) % 24) + 24) % 24, S = this.sample(h);
    const sd = this.sunDir(h), day = smooth(-0.08, 0.12, sd.y);
    const md = this.sunDir(h + 12).multiplyScalar(1); md.y = Math.abs(md.y) * 0.9 + 0.25; md.normalize();
    this.u.zen.value.copy(S.zen); this.u.hor.value.copy(S.hor); this.u.gnd.value.copy(S.gnd).lerp(S.hor, 0.4); this.u.sunHaze.value.copy(S.sunHaze);
    this.u.sunC.value.copy(S.sun); this.u.sunD.value.copy(sd); this.u.moonD.value.copy(md);
    this.u.night.value = 1 - smooth(-0.15, 0.08, sd.y); this.u.sunVis.value = day;
    const B = this.big && this.big(h); if (B) { this.u.big.value.set(B[0] * Math.PI / 180, B[1], B[2], B[3]); this.u.bigA.value.copy(S.sun).lerp(WHITE, 0.42); this.u.bigB.value.copy(S.sun).lerp(S.hor, 0.55); this.u.sunVis.value = 0; } else this.u.big.value.x = 0;
    // the light comes from the moon at night
    // (when the sun has gone down its light fades out, and only then the moon's fades in: never a jump from the one to the other)
    const sy = sd.y + (B ? Math.sin(B[0] * Math.PI / 180) * 0.75 : 0), up = sy > -0.063, ld = up ? sd : md, sunK = S.sunK * (up ? smooth(-0.063, 0.045, sy) : smooth(-0.063, -0.17, sy));
    this.lightDir = ld.clone(); if (up) { this.lightDir.y = Math.max(0.05, ld.y); this.lightDir.normalize(); }
    U.uSunDir.value.copy(this.lightDir);
    U.uSunCol.value.copy(S.sun).multiplyScalar(sunK);
    U.uFogCol.value.copy(S.hor).lerp(S.zen, 0.22); U.uFogSun.value.copy(S.sunHaze);
    U.uNight.value = this.u.night.value;
    this.sun.color.copy(S.sun); this.sun.intensity = sunK;
    this.hemi.color.copy(S.sky); this.hemi.groundColor.copy(S.gnd); this.hemi.intensity = S.hemiK + 0.3 * (S.sunK - sunK);
    this.cloudU.cLit.value.copy(S.cLit); this.cloudU.cShade.value.copy(S.cShade);
    this.S = S;
  }
  update(dt, cam, focus) {
    if (!this.frozen) this.time = (this.time + dt * 24 / this.dayLen) % 24;
    this.u.time.value += dt;
    this.apply();
    this.dome.position.copy(cam.position);
    // the sunlight's shadow box follows the player, snapped to its pixels so shadows don't shimmer
    const f = focus || cam.position;
    if (this.cfg.shadows) {
      const R = this.cfg.shadowR, texel = (2 * R) / this.cfg.shadows;
      const ld = this.lightDir;
      // snap in light space
      const right = new THREE.Vector3().crossVectors(ld, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, ld).normalize();
      const px = Math.round(f.dot(right) / texel) * texel - f.dot(right), py = Math.round(f.dot(up) / texel) * texel - f.dot(up);
      const c = f.clone().addScaledVector(right, px).addScaledVector(up, py);
      this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(ld, 420);
      this.sun.shadow.camera.far = 900;
    } else { this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(this.lightDir, 200); }
    this.sun.target.updateMatrixWorld();
    // clouds drift and wrap around the world
    const wx = this.still ? 0 : this.windDir.x * dt * 4, wz = this.still ? 0 : this.windDir.y * dt * 4;
    const sh = this.shape;      // (some skies have clouds of another shape: [length, height, depth, which way they lie])
    for (const im of this.clouds) {
      const list = im.userData.list;
      for (let i = 0; i < list.length; i++) {
        const c = list[i]; c.x += wx * c.sp; c.z += wz * c.sp;
        if (c.x > 5200) c.x -= 10400; if (c.x < -5200) c.x += 10400; if (c.z > 5200) c.z -= 10400; if (c.z < -5200) c.z += 10400;
        this.q.setFromAxisAngle(this.v.set(0, 1, 0), sh ? sh[3] + (c.r - Math.PI) * 0.06 : c.r);
        this.m4.compose(this.v.set(c.x, c.y, c.z), this.q, (sh ? this.sv.set(c.s * sh[0], c.s * sh[1], c.s * sh[2]) : this.sv.set(c.s, c.s * 0.62, c.s)));
        im.setMatrixAt(i, this.m4);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }
}
