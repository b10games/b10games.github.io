// Under water (THE DROWNED COURT): the light that waves draw on everything, shafts of light, the surface seen from below, weed that sways, shoals of fish, a ray that glides past, jellyfish and lanterns,
// bubbles that rise, and the great bubble in which the isle of the lobby floats. What a region has stands in SEA.
import * as THREE from 'three';
import { mat, plain } from '../mats.js';
import { facetUniforms } from '../../core/facet.js';
import { again, later } from '../../core/util.js';
import { MOODS } from '../../core/palette.js';

const V = THREE.Vector3, C = v => new THREE.Color(v), time = facetUniforms.kbTime;
const LAMP = ['#ffbe6a', '#d2ff7a', '#6fffb0', '#6ff0ff', '#ff8fe0', '#ffd890', '#dfe9ff'].map(C), GEMS = ['#ff4a6e', '#ffb52e', '#35e07a', '#35a8ff', '#9a62ff', '#ff7a35'].map(C);        // light of the lamps in the data of a region (candles, censers, ghosts, jellyfish blue and pink, pearls, moonlight) · panes of the rose window
// web: [how bright the lines are, how dark it is between them, size of the net in metres, how fast it changes] · shafts: [how many, brightness, colour, width] · fish: [[colour, belly, fins], how many, size, height, brightness][] · ray: [height, radius, radians per second] · glimmer: [how many, 3 colours, brightness]
const SEA = {
  coral: { web: [.68, .24, 3.8, .42], shafts: [30, .15, '#d8fff4', 2.6], fish: [[['#ffb52e', '#fff3c4', '#ff6f4a'], 34, .62, 6, 1], [['#ff7f9a', '#ffe0dc', '#b06ad8'], 26, .46, 3.4, 1], [['#4f8fe0', '#d8f6ff', '#ffd25e'], 30, .8, 10, 1]], ray: [10, 30, .085] },
  kelp: { web: [.60, .24, 4.6, .34], shafts: [26, .16, '#d8ff9a', 2.4], fish: [[['#cfe06a', '#f6ffd0', '#5fa04a'], 40, .55, 7, 1], [['#8fd0b0', '#e8fff0', '#3f8a7a'], 24, .9, 12, 1]], ray: [11, 33, -.075] },
  wreck: { web: [.30, .12, 5.6, .24], shafts: [12, .11, '#9fc8ff', 3.4], fish: [[['#8fa8d8', '#dcefff', '#5f78b0'], 30, .5, 5, 1]] },
  abyss: { web: [0, 0, 5, .2], shafts: [7, .07, '#b9a8ff', 4.6], fish: [[['#5fe6ff', '#e6ffff', '#2f8ad8'], 26, .42, 6, 1.7], [['#ff8fe0', '#ffe6fa', '#8a4fd8'], 22, .42, 9, 1.7]], glimmer: [150, ['#7ff6ff', '#ff8fe0', '#ffe2a0'], 1.8] },
};

// ------------------------------------------------------------------ light and sway on everything that stands down here
const NET = `
varying vec3 cW; uniform vec4 cWeb, cArena; uniform vec3 cSun;
vec2 cHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
/** 0 on the borders between moving cells: a net of straight lines */
float cNet(vec2 p, float t) { vec2 n = floor(p), f = p - n; float a = 9., b = 9.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)), r = g + .5 + .44 * sin(t + 6.2831 * cHash(n + g)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
float cLine(float d, float w, float e) { return mix(smoothstep(w + e, w - e, d), w * 1.4, smoothstep(.25, 1.1, e)); }
float cWaves() { vec2 p = (cW.xz - cW.y * cSun.xz / max(.2, cSun.y)) / cWeb.z; float t = kbTime * cWeb.w, a = cNet(p, t), b = cNet(p * .62 + vec2(7.3, -t * .21), t * .8 + 4.), e = fwidth(a) * .8 + .012, m = .35 + 1.1 * smoothstep(-.4, .9, sin(p.x * .23 + t * .5) + sin(p.y * .19 - t * .37 + p.x * .11));
  return (cLine(a, .10, e) * .8 + cLine(a, .30, e) * .22 + cLine(b, .07, fwidth(b) * .8 + .012) * .55) * m * mix(cArena.w, 1., smoothstep(cArena.z - 4., cArena.z + 4., distance(cW.xz, cArena.xy))); }
`;
const LIT = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;)/, 'directLight.color *= $1 directLight.color *= cLight;');
// long things bend like something that hangs in slow water: a wave runs up along them
const DRIFT = `
#ifdef USE_INSTANCING
{ vec3 wO = instanceMatrix[3].xyz; float wH = max(0., position.y) * length(instanceMatrix[1].xyz), wA = kbTime * SPEED - wH * WAVE - wO.x * .11 - wO.z * .07, wS = SWAY * wH; vec3 wF = vec3(sin(wA) + .35 * sin(wA * 1.7 + wO.z), 0., .7 * cos(wA * .8 + wO.x)) * wS; wF.x += .5 * wS; wF.y = -dot(wF.xz, wF.xz) / (2. * wH + .5);
  transformed += (transpose(mat3(instanceMatrix)) * wF) / dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz); }
#endif
`;

// what hangs swings around its rope; an eel pulls its head in as soon as a bean comes near
const HANG = `
#ifdef USE_INSTANCING
{ vec3 o = instanceMatrix[3].xyz; float a = kbTime * .95 + o.x * .55 + o.z * .35; transformed.xz -= transformed.y * vec2(.13 * sin(a) + .05 * sin(a * 2.1 + o.z), .10 * cos(a * .83 + o.z)); }
#endif`, SHY = `
#ifdef USE_INSTANCING
{ vec3 o = (modelMatrix * instanceMatrix[3]).xyz; float h = max(0., position.y), a = kbTime * 1.3 + o.x + position.x * 3.; transformed.xz += h * h * vec2(.10 * sin(a), .08 * cos(a * .9)); transformed.y -= 2.2 * smoothstep(5.8, 3.6, distance(o.xz, cBean.xz) + position.x * .7); }
#endif`, FLAP = `
{ float w = abs(position.x); transformed.y += sin(kbTime * 1.5 - w * .8) * pow(w * .36, 1.7) * .95 + .10 * sin(kbTime * 1.5 + 2.); transformed.x += sin(kbTime * 1.1 + position.z * .8) * .12 * max(0., -1.2 - position.z); }`;

// pools of light around the lamps of a region, and the picture that the rose window throws on the floor
const lampGlsl = n => `
{ vec3 cN = (vec4(normal, 0.) * viewMatrix).xyz, cS = vec3(0.); for (int i = 0; i < ${n}; i++) { vec3 d = cLamp[i].xyz - cW; float q = dot(d, d), r = cLamp[i].w; if (q < r * r) { float l = sqrt(q), f = 1. - l / r; cS += cLampC[i] * (f * f * (.30 + .70 * max(0., dot(cN, d) / l))); } }
  outgoingLight += mix(diffuseColor.rgb, vec3(.40, .37, .36), .35) * cS * 1.9 * cOn; }
`, ROSE = `
uniform vec4 cRoseA, cRoseB; uniform vec2 cRoseR; uniform vec3 cPane[6];
vec4 cRose() { vec3 d = cW - cRoseA.xyz; float l = dot(d.xz, cRoseB.xy); vec2 q = vec2(dot(d.xz, cRoseR), d.y + l * cRoseB.z); if (l < 2. || max(abs(q.x), abs(q.y)) > 11.) return vec4(0.);
  float e = .05 + l * .004, r = length(q), a = mod(atan(q.x, q.y) / .5235988 + 12., 12.), i = floor(a + .5), j = floor(a), w = r < 3.7 ? mix(.052, .20, clamp((r - 2.) / 1.7, 0., 1.)) : .20 * clamp((4.55 - r) / .85, 0., 1.), o = (j + .5) * .5235988;
  vec3 c = cPane[int(mod(i, 6.))] * smoothstep(e, -e, (abs(a - i) * .5235988 - w) * r) * smoothstep(1.9, 2.1, r) + cPane[int(mod(j + 3., 6.))] * smoothstep(.72 + e, .72 - e, length(q - 5.6 * vec2(sin(o), cos(o)))) + cPane[1] * smoothstep(1.4 + e, 1.4 - e, r); return vec4(c, smoothstep(10.5, 7.5, max(abs(q.x), abs(q.y)))); }
`;

// jellyfish pump and let their arms hang; the courtiers bob on their seats and never take their eyes off the bean
const JELLY = `
#ifdef USE_INSTANCING
{ vec3 o = instanceMatrix[3].xyz; float a = kbTime * 1.5 + o.x * .7, w = sin(a), d = max(0., -position.y); transformed.xz *= 1. + .09 * w * smoothstep(1.3, -.1, position.y) * step(-.35, position.y); transformed.xz += d * vec2(.10 * sin(a * .6 - d * .9 + position.x), .10 * cos(a * .5 - d * .8 + position.z)); transformed.y += .30 * sin(a - 1.) + .10 * d * w; }
#endif`, LORD = `
#ifdef USE_INSTANCING
{ vec3 o = instanceMatrix[3].xyz, b = cBean - (modelMatrix * instanceMatrix[3]).xyz; float a = atan(b.x, b.z) + .16 * sin(kbTime * .7 + o.x * 3.), c = cos(a), s = sin(a), t = kbTime * 2.1 + o.x * 5. + o.z; transformed.xz = mat2(c, -s, s, c) * transformed.xz; transformed.y += .07 * abs(sin(t)); transformed.xz += position.y * .035 * vec2(sin(t), cos(t * .7)); }
#endif`;
// mother-of-pearl: the colour depends on where one looks from
const NACRE = `
{ vec3 nV = normalize(cW - cameraPosition), nN = (vec4(normal, 0.) * viewMatrix).xyz; float nF = pow(1. - abs(dot(nV, nN)), 3.), nH = sin(dot(cW.xz, vec2(.13, .09)) + nV.x * 4. + nV.z * 3. + kbTime * .15) * .5 + .5;
  outgoingLight += diffuseColor.rgb * mix(vec3(.25, .95, 1.), vec3(1., .45, .85), nH) * (.10 + .55 * nF); }
`;
// the arm out of the deep: it plays, slowly
const ARM = `
{ float h = max(0., position.y + 6.); transformed.xz += h * h * vec2(.0019 * sin(kbTime * .42 + h * .09), .0015 * cos(kbTime * .33 + h * .11)); }`;

/** the look of the game under water. sway: metres that a point one metre above the ground moves; wave: radians per metre along it; floor: calm at flat angles */
function wet(L, r, { sway = 0, wave = .5, speed = 1.1, floor = 0, move = '', key = '', patch, ...o } = {}) {
  const u = { cWeb: r.web, cArena: r.calm, cSun: { value: L.engine.sunDir }, cBean: { value: L.engine.focus } };
  const n = r.lit.cLamp.value.length, nacre = floor && r.id === 'abyss', rose = r.rose && (floor || sway); if (n) Object.assign(u, r.lit); if (rose) Object.assign(u, r.rose);
  return mat({ see: !floor, ...o, key: 'sea' + n + (rose ? 'r' : '') + (sway ? sway + '_' + wave : '') + (floor ? 'f' : '') + (nacre ? 'n' : '') + key, patch: s => {
    Object.assign(s.uniforms, u); if (!s.vertexShader.includes('uniform float kbTime')) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 cBean; varying vec3 cW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 cQ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ncQ = instanceMatrix * cQ;\n#endif\ncW = (modelMatrix * cQ).xyz;');
    if (move) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + move);
    if (sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + DRIFT.replace('SWAY', sway.toFixed(4)).replace('WAVE', wave.toFixed(3)).replace('SPEED', speed.toFixed(3)));
    s.fragmentShader = s.fragmentShader.replace('void main() {', NET + (n ? `uniform vec4 cLamp[${n}]; uniform vec3 cLampC[${n}]; uniform float cOn;` : '') + (rose ? ROSE : '') + 'void main() {\nfloat cLight = 1.; if (cWeb.x > 0.) cLight = 1. - cWeb.y + cWeb.x * cWaves();' + (rose ? ' vec4 cR = cRose(); cLight *= 1. - .55 * cR.w;' : '')).replace('#include <lights_fragment_begin>', LIT)
      .replace('kbE * kbGlow', n ? 'kbE * kbGlow * cOn' : 'kbE * kbGlow').replace('#include <opaque_fragment>', (rose ? 'outgoingLight += diffuseColor.rgb * cR.rgb * cRoseB.w;\n' : '') + (nacre ? NACRE : '') + (n ? lampGlsl(n) : '') + '#include <opaque_fragment>'); if (floor) s.fragmentShader = s.fragmentShader.replace('kbRim * kbRimPow', '.3 * kbRim * kbRimPow');
    patch?.(s);
  } });
}

// ------------------------------------------------------------------ things that are drawn without light of their own: haze like the fog
const HAZE = 'uniform vec3 uHaze; uniform vec2 uFar; varying vec3 vP;', FOGGED = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, smoothstep(uFar.x, uFar.y, length(vP - cameraPosition)));', NORMAL = 'vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(n, vP - cameraPosition) > 0.) n = -n;';

/** beams from the surface to the floor: soft sheets that always turn their side to us */
function shafts(L, r, [n, k, col, w]) {
  const u = { ...L.haze, uA: { value: k }, uC: { value: C(col) }, uSun: { value: L.engine.sunDir }, uMid: { value: r.center }, uW: { value: w } };
  const o = L.sky.quads(n, { p: [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], i: [0, 1, 2, 2, 1, 3] }, `${HAZE} varying vec2 vQ; void main() { float d = length(vP - cameraPosition), x = 1. - vQ.x * vQ.x; gl_FragColor = vec4(vC * vK * x * x * smoothstep(0., .22, vQ.y) * smoothstep(1., .55, vQ.y) * smoothstep(3., 16., d) * (1. - .75 * smoothstep(uFar.x, uFar.y, d)) * uA, 1.); }`,
    `uniform vec3 uSun, uMid, uC; uniform float uW; varying vec3 vP; varying vec2 vQ; void main() { float a = seed.x * 6.2832, d = sqrt(seed.y) * 62.; vec3 b = uMid + vec3(sin(a) * d + sin(kbTime * .11 + seed.z * 9.) * 2.5, -1., cos(a) * d + cos(kbTime * .09 + seed.w * 9.) * 2.5), x = normalize(uSun + vec3(sin(kbTime * .13 + seed.w * 20.), 0., cos(kbTime * .10 + seed.z * 20.)) * .035);
      float w = uW * (.45 + 1.3 * seed.z * seed.z) * (1.25 - .55 * position.y); vec3 c = b + x * position.y * 46., s = normalize(cross(x, c - cameraPosition)); vP = c + s * position.x * w; vQ = position.xy; vC = uC; vK = .35 + .65 * smoothstep(-.6, 1., sin(kbTime * (.16 + .2 * seed.w) + seed.x * 40.)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, u, THREE.AdditiveBlending);
  r.group.parent.add(o); o.renderOrder = 6; return o;
}

/** the surface far above, seen from below: every facet is either a window to the sky or a mirror */
function surface(L, r, h) {
  const R = [0]; for (let x = 5, s = 5; x < 560; s *= 1.068, x += s) R.push(x); const n = 72, p = [], ix = [], rnd = k => { const v = Math.sin(k * 127.1 + 3.1) * 43758.5; return v - Math.floor(v) - .5; };
  R.forEach((d, j) => { for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5 + rnd(j * n + i) * .4) / n * 6.2832, e = d + rnd(j * n + i + .5) * Math.min(6, d * .08); p.push(Math.sin(a) * e, 0, Math.cos(a) * e); } });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; j % 2 ? ix.push(a, c, b, b, c, d) : ix.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const S = L.engine.skyU, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { kbTime: time, uTop: S.top, uMid: S.mid, uLow: S.low, uSun: { value: L.engine.sunDir }, uA: { value: 1 } },
    vertexShader: 'uniform float kbTime; varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vec2 q = vP.xz; vP.y += 1.1 * sin(q.x * .13 + kbTime * .8) + .9 * sin(q.y * .17 - kbTime * .7 + q.x * .05) + .8 * sin((q.x + q.y) * .23 + kbTime * 1.3) + .6 * sin((q.x - q.y) * .31 - kbTime * 1.1); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `varying vec3 vP; uniform vec3 uTop, uMid, uLow, uSun; uniform float uA, kbTime; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); if (n.y > 0.) n = -n; vec3 v = vP - cameraPosition; float d = length(v); v /= d; vec3 w = refract(v, n, 1.12); float open = step(.001, dot(w, w)), k = fract(sin(dot(floor(n * 40.), vec3(12.9, 78.2, 37.7))) * 437.5);
      vec3 c = mix(mix(uLow, uMid, .55 + .35 * k), mix(uMid, uTop, .62 + .5 * k), open); c += vec3(1., 1., .92) * open * (pow(max(0., dot(w, uSun)), 40.) * 2.2 + pow(max(0., dot(w, uSun)), 6.) * .3); gl_FragColor = vec4(c, uA * (1. - smoothstep(150., 470., d))); }` });
  const o = new THREE.Mesh(g, m); o.position.y = h; o.frustumCulled = false; o.renderOrder = -900; r.group.add(o); return o;
}

// a fish of ten facets that looks to +z; the fourth number of a corner says what it belongs to: 0 body, 1 belly, 2 fins
const FISH = (() => { const N = [0, .02, 1], T = [0, .44, .12], B = [0, -.40, .16], S = [.17, .02, .22], R = [-.17, .02, .22], E = [0, .02, -.62], U = [0, .40, -1.12], D = [0, -.36, -1.06], M = [0, .02, -.84], F = [0, .78, -.42], f = [[N, S, T, 0], [N, B, S, 1], [T, S, E, 0], [B, E, S, 1], [N, T, R, 0], [N, R, B, 1], [T, E, R, 0], [B, R, E, 1], [E, U, M, 2], [E, M, D, 2], [T, E, F, 2]], p = [], t = []; for (const [a, b, c, k] of f) { p.push(...a, ...b, ...c); t.push(k, k, k); } return { p, t, i: p.map((_, i) => i).slice(0, p.length / 3) }; })();
/** a shoal on its way around the region */
function shoal(L, r, [cols, n, size, h, k], j) {
  const u = { ...L.haze, uA: { value: 1 }, uMid: { value: new V(r.center.x, r.center.y + h, r.center.z) }, uC: { value: cols.map(C) }, uP: { value: new THREE.Vector4(size, 27 + j * 7, .034 + .008 * j, j * 2.3 + r.i) }, uSun: { value: L.engine.sunDir }, uK: { value: k } };
  const o = L.sky.quads(n, FISH, `${HAZE} uniform vec3 uSun; uniform float uK; void main() { ${NORMAL} gl_FragColor = vec4(vC * uK * (.62 + .55 * max(0., dot(n, uSun)) + .15 * n.y) * vK, uA); ${FOGGED} }`,
    `attribute float tone; uniform vec3 uMid, uC[3]; uniform vec4 uP; varying vec3 vP; vec3 way(float a) { return vec3(sin(a) * uP.y * (1. + .25 * sin(a * 2.)), 1.8 * sin(a * 3. + uP.w), cos(a) * uP.y * 1.15); }
    void main() { float a = kbTime * uP.z * (j2) + uP.w - (seed.x - .5) * .34; vec3 c = way(a), f = normalize(way(a + .02) - c), s = normalize(vec3(f.z, 0., -f.x)), q = position * uP.x * (.75 + .5 * seed.w); float w = kbTime * (6. + 3. * seed.y) + seed.z * 40.; q.x += sin(w - position.z * 2.2) * .16 * uP.x * smoothstep(.6, -1.1, position.z);
      c += s * ((seed.y - .5) * 5. + sin(kbTime * .5 + seed.w * 9.) * .5) + vec3(0., (seed.z - .5) * 3.4 + sin(kbTime * .7 + seed.x * 30.) * .3, 0.); vP = uMid + c + s * q.x + cross(f, s) * q.y + f * q.z; vC = tone < .5 ? uC[0] : tone < 1.5 ? uC[1] : uC[2]; vK = .92 + .16 * seed.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`.replace('j2', j % 2 ? '-1.' : '1.'), u);
  o.geometry.setAttribute('tone', new THREE.Float32BufferAttribute(FISH.t, 1)); o.material.transparent = false; o.material.depthWrite = true; r.group.parent.add(o); return o;
}

/** bubbles that rise from places: at = [x, y, z, how many][] */
const RING = (() => { const p = [], i = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, c = Math.cos(a), s = Math.sin(a), q = k * 2, w = (k + 1) % 8 * 2; p.push(c, s, 0, c * .78, s * .78, 0); i.push(q, w, q + 1, q + 1, w, w + 1); } p.push(-.50, .22, 0, -.22, .50, 0, -.14, .30, 0, -.32, .12, 0); i.push(16, 17, 18, 16, 18, 19); return { p, i }; })();
function bubbles(L, r, at, color = '#e8fffb') {
  const o = L.sky.quads(at.reduce((n, a) => n + a[3], 0), RING, 'void main() { gl_FragColor = vec4(vC, vK); }', `uniform vec4 uAt[${at.length}]; uniform vec3 uMid, uC; void main() { float k = seed.x * ${at.reduce((n, a) => n + a[3], 0)}.; vec3 b = uAt[0].xyz; ${at.map((a, i) => i ? `if (k > ${at.slice(0, i).reduce((n, q) => n + q[3], 0)}.) b = uAt[${i}].xyz;` : '').join(' ')}
    float t = fract(seed.y + kbTime * (.10 + .07 * seed.z)), h = 11. * t * (.7 + .6 * seed.w), g = (.06 + .13 * seed.w * seed.w + .05 * t) * smoothstep(0., .05, t) * smoothstep(1., .92, t); vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 p = uMid + b + vec3((seed.z - .5) * .5 + sin(h * 1.3 + seed.w * 20.) * .22 * t, h, (seed.w - .5) * .5 + cos(h * 1.1 + seed.z * 20.) * .22 * t); vC = uC; vK = .9; gl_Position = projectionMatrix * viewMatrix * vec4(p + (R * position.x * (1. + .12 * sin(h * 5.)) + U * position.y) * g, 1.); }`, { uAt: { value: at.map(a => new THREE.Vector4(...a)) }, uMid: { value: r.center }, uC: { value: C(color) }, uA: { value: 1 } });
  r.group.parent.add(o); o.renderOrder = 5; return o;
}
const mesh = (L, name) => { let m = null; L.find(name).traverse(o => { if (o.isMesh && !m) m = o; }); return plain(m); }, actor = (L, r, name, o) => { const m = new THREE.Mesh(mesh(L, name), wet(L, r, o)); m.name = name; m.castShadow = m.receiveShadow = true; return m; };
/** giant clams that open slowly and snap shut */
function clams(L, r, at) {
  for (const [x, y, z, turn, s] of at) { const g = new THREE.Group(), low = actor(L, r, 'x_clam'), top = actor(L, r, 'x_clamtop'); g.position.set(x, y, z); g.rotation.set(-.10, turn, 0, 'YXZ'); g.scale.setScalar(s); g.add(low, top); r.group.add(g); let t = x * 3; r.moving.push(dt => { t += dt; const k = t * .16 % 1; top.rotation.x = -.10 - .62 * (k < .8 ? Math.sin(Math.min(1, k * 2.2) * 1.5708) : 1 - Math.min(1, (k - .8) * 14)); }); }
}
/** a ray that glides around the region, its shadow runs over the ground */
function glider(L, r, [h, d, v]) {
  const m = actor(L, r, 'x_ray', { move: FLAP, key: 'ray' }), way = a => [Math.sin(a) * d * (1 + .22 * Math.sin(a * 2)), h + 1.8 * Math.sin(a * 3), Math.cos(a) * d]; let a = r.i * 2 + 2.2; m.scale.setScalar(1.35); r.group.add(m);
  r.moving.push(dt => { a += v * dt; const p = way(a), q = way(a + Math.sign(v) * .04); m.position.set(...p); m.rotation.set(-Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])), Math.atan2(q[0] - p[0], q[2] - p[2]), -Math.sign(v) * (.16 + .10 * Math.sin(a * 2)), 'YXZ'); });
}

/** the light behind the rose window: one beam for every pane. See `rose` in the data: middle, radius, direction into the hall, direction to the right, how steep */
function panes(L, r, [x, y, z, , ux, uz, rx, rz, k]) {
  const a = [], b = [], q = [], c = [], ix = [], add = (g, d, w, col) => { const h = y + Math.cos(g) * d, s = Math.sin(g) * d, l = h / k; for (const [i, j] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { a.push(x + rx * s, h, z + rz * s); b.push(ux * l, -h, uz * l); q.push(i * w, j); c.push(col.r, col.g, col.b); } const n = ix.length / 6 * 4; ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); };
  for (let i = 0; i < 12; i++) { add(i * .5235988, 3.5, .95, GEMS[i % 6]); add((i + .5) * .5235988, 5.6, .75, GEMS[(i + 3) % 6]); } add(0, 0, 1.2, GEMS[1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(b, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('tint', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...L.haze, kbTime: time },
    vertexShader: 'attribute vec3 way, tint; attribute vec2 at; uniform float kbTime; varying vec3 vP, vC; varying vec2 vQ; void main() { vec3 p = (modelMatrix * vec4(position + way * at.y, 1.)).xyz; vP = p + normalize(cross(way, p - cameraPosition)) * at.x * (1. + .35 * at.y); vQ = vec2(sign(at.x), at.y); vC = tint * (.8 + .2 * sin(kbTime * .5 + position.x * 1.7 + position.y * 2.3)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: 'uniform vec2 uFar; varying vec3 vP, vC; varying vec2 vQ; void main() { float x = 1. - vQ.x * vQ.x, d = length(vP - cameraPosition); gl_FragColor = vec4(vC * .15 * x * x * smoothstep(0., .06, vQ.y) * pow(1. - vQ.y, .8) * smoothstep(2., 14., d) * (1. - .7 * smoothstep(uFar.x, uFar.y, d)), 1.); }' }));
  o.frustumCulled = false; o.renderOrder = 6; r.group.add(o); return o;
}
/** the living lights of the deep, all around a region: they drift, breathe and go out */
function glimmer(L, r, [n, cols, k]) {
  const o = L.sky.quads(n, { p: [0, 1, 0, -.62, 0, 0, .62, 0, 0, 0, -1, 0], i: [0, 1, 2, 2, 1, 3] }, 'void main() { gl_FragColor = vec4(vC * vK, 1.); }', `uniform vec3 uMid, uC[3]; uniform float uB; void main() { float a = seed.x * 6.2832 + kbTime * .006, d = 54. + 92. * seed.y, t = fract(seed.w * 7. + kbTime * (.05 + .05 * seed.z)); vec3 p = uMid + vec3(sin(a) * d, -34. + 58. * seed.z * seed.z + 3. * sin(kbTime * .2 + seed.w * 30.), cos(a) * d);
    vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float g = smoothstep(0., .25, t) * smoothstep(1., .6, t) * (.10 + .26 * seed.w); vC = seed.w < .45 ? uC[0] : seed.w < .8 ? uC[1] : uC[2]; vK = uB; gl_Position = projectionMatrix * viewMatrix * vec4(p + (R * position.x + U * position.y) * g, 1.); }`, { uMid: { value: r.center }, uC: { value: cols.map(C) }, uB: { value: k }, uA: { value: 1 } });
  r.group.parent.add(o); o.renderOrder = 4; return o;
}
/** eyes that look at the bean out of dark places and blink: [x, y, z, yaw, size][] */
function eyes(L, r, at, color = '#fff2a8') {
  const p = [], q = [], ix = []; at.forEach(([x, y, z, a, s], j) => { for (const e of [-1, 1]) { const cx = x + Math.cos(a) * e * s * 1.15, cz = z - Math.sin(a) * e * s * 1.15, n = p.length / 3; for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.push(cx + Math.cos(a) * i * s, y + k * s, cz - Math.sin(a) * i * s); q.push(i, k, j, a); } ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...L.haze, kbTime: time, uC: { value: C(color) }, uBean: { value: L.engine.focus } },
    vertexShader: 'attribute vec4 at; uniform vec3 uBean; uniform float kbTime; varying vec3 vP; varying vec4 vQ; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vec3 d = uBean - vP; float t = kbTime * (.24 + .05 * sin(at.z * 7.)) + at.z * .37; vQ = vec4(at.xy, clamp(dot(d.xz, vec2(cos(at.w), -sin(at.w))) * .09, -.34, .34), min(1., .06 + 9. * abs(fract(t) - .5) * (.6 + .4 * step(.06, abs(fract(t * 2.) - .5))))); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: 'uniform vec3 uC; varying vec3 vP; varying vec4 vQ; float oct(vec2 p) { p = abs(p); return max(max(p.x, p.y), (p.x + p.y) * .72); } void main() { vec2 p = vec2(vQ.x, vQ.y / vQ.w); if (oct(p) > .96) discard; float k = oct((vQ.xy - vec2(vQ.z, -.06)) * vec2(1.5, 1.2)); gl_FragColor = vec4(k < .55 ? vec3(.03, .02, .08) : uC * (1.15 - .25 * oct(p)), 1.); if (oct(vQ.xy - vec2(vQ.z - .20, .20)) < .16) gl_FragColor.rgb = vec3(1.); }' }));
  r.group.add(o); return o;
}

/** the great bubble around the isle of the lobby */
function bubble(L, [x, y, z]) {
  const g = new THREE.IcosahedronGeometry(1, 5), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { kbTime: time, uSun: { value: L.engine.sunDir } },
    vertexShader: 'uniform float kbTime; varying vec3 vP, vO; void main() { vO = position; vec3 p = position * (1. + .010 * sin(kbTime * .9 + position.y * 4.) + .008 * sin(kbTime * 1.3 + position.x * 5. + position.z * 3.)); vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `varying vec3 vP, vO; uniform vec3 uSun; uniform float kbTime; void main() { ${NORMAL} vec3 v = normalize(vP - cameraPosition), o = normalize(vO); float f = pow(1. - abs(dot(n, v)), 2.6), b = sin(o.y * 5. + o.x * 3. + kbTime * .25 + n.x * 2.) * .5 + .5; vec3 c = mix(vec3(.62, 1., .96), mix(vec3(1., .78, .95), vec3(.80, .82, 1.), b), .55);
      vec2 q = vec2(atan(o.x, o.z), o.y); float g = step(abs(q.x + .95), .20 - .12 * abs(q.y - .52)) * step(abs(q.y - .52), .17) + step(abs(q.x + .60), .05) * step(abs(q.y - .47), .12); gl_FragColor = vec4(c * (1. + .5 * f), clamp(f * .62 + .035 + g * .34, 0., .8)); }` });
  const o = new THREE.Mesh(g, m); o.scale.setScalar(11.5); o.position.set(x, y + 1.6, z); o.renderOrder = 9; o.visible = false; L.group.add(o); return o;
}

export default {
  async load(L) {
    L.haze = { uHaze: { value: L.engine.scene.fog.color }, uFar: { value: new THREE.Vector2(30, 200) } }; L.mats = new Map(); L.on = 1; await Promise.all(L.regions.map(r => again(i => import(`../${r.id}.js${later(i)}`)).then(m => { r.data = m.default; })));
    for (const r of L.regions) { const { x, y, z } = r.center, { lamps = [], rose: q } = r.data; r.lit = { cLamp: { value: lamps.map(a => new THREE.Vector4(a[0] + x, a[1] + y, a[2] + z, a[3])) }, cLampC: { value: lamps.map(a => LAMP[a[4]]) }, cOn: { value: 1 } };
      if (q) r.rose = { cRoseA: { value: new THREE.Vector4(q[0] + x, q[1] + y, q[2] + z, q[3]) }, cRoseB: { value: new THREE.Vector4(q[4], q[5], q[8], 1.3) }, cRoseR: { value: new THREE.Vector2(q[6], q[7]) }, cPane: { value: GEMS } }; r.web = { value: new THREE.Vector4(...SEA[r.id].web) }; r.calm = { value: new THREE.Vector4(r.bossSpot.x, r.bossSpot.z, 22, .5) }; }
  },
  material(name, X, r, L) {
    const k = /^(ground|floor)/.test(name) ? 'floor' : /^soft_hang/.test(name) ? 'hang' : /^soft_jelly/.test(name) ? 'jelly' : /^soft_lord/.test(name) ? 'lord' : /^soft_(eel|choir)/.test(name) ? 'shy' : name === 'arm' ? 'arm' : /^sway_kelp/.test(name) ? 'kelp' : /^(grass|soft|flower|reed)/.test(name) ? 'soft' : /^(tree|sway)/.test(name) ? 'tree' : 'solid', id = k + r.i; if (!L.mats.has(id)) L.mats.set(id, wet(L, r, { floor: { floor: 1 }, kelp: { sway: .085, wave: .34, speed: .75 }, soft: { sway: .20, wave: 1.3, speed: 1.5 }, tree: { sway: .012, wave: .3, speed: 1.0 }, hang: { move: HANG, key: 'hang' }, shy: { move: SHY, key: 'shy' }, arm: { move: ARM, key: 'arm' }, jelly: { move: JELLY, key: 'jelly' }, lord: { move: LORD, key: 'lord' }, solid: {} }[k])); return L.mats.get(id);
  },
  build(L, r, data) {
    const S = SEA[r.id]; r.sea = []; if (S.shafts) r.sea.push(shafts(L, r, S.shafts)); (S.fish || []).forEach((f, j) => r.sea.push(shoal(L, r, f, j))); if (data.bubbles) r.sea.push(bubbles(L, r, data.bubbles)); if (data.clams) clams(L, r, data.clams); if (data.rose) r.sea.push(panes(L, r, data.rose)); if (data.eyes) r.sea.push(eyes(L, r, data.eyes)); if (S.ray) glider(L, r, S.ray); if (S.glimmer) r.sea.push(glimmer(L, r, S.glimmer)); if (!r.i) L.top = surface(L, r, 34);
  },
  ready(L) { L.bubble = bubble(L, L.map.lobby); },
  quality(L, q) { for (const r of L.regions) r.web.value.x = q ? SEA[r.id].web[0] : 0; },
  update(L, dt, camera, t) {
    const F = L.engine.scene.fog, f = L.engine.focus, far = 60 + L.engine.Q.reach; for (const r of L.regions) { const near = Math.hypot(f.x - r.center.x, f.z - r.center.z) < far; if (near !== r.cast) { r.cast = near; for (const o of r.casters ||= r.group.children.filter(o => o.castShadow)) o.castShadow = near; } }       // what is far from the bean throws no shadow
    const m = MOODS[L.world.now], T = time.value; L.on += ((!m || L.map.moods[L.world.now] ? 1 : m.amb < .5 ? .05 : .7) - L.on) * Math.min(1, dt * 3);       // a boss can turn off the light
    for (const r of L.regions) if (r.group.visible) { r.lit.cOn.value = L.on; r.data.lamps?.forEach(([x, , z, , , l], i) => { if (!l) return; const a = T * .95 + x * .55 + z * .35, v = r.lit.cLamp.value[i]; v.x = r.center.x + x + l * (.13 * Math.sin(a) + .05 * Math.sin(a * 2.1 + z)); v.z = r.center.z + z + l * .10 * Math.cos(a * .83 + z); }); }
    L.haze.uFar.value.set(F.near, F.far); for (const r of L.regions) for (const o of r.sea) o.visible = r.group.visible && Math.abs(t - r.i) < .8; L.top.material.uniforms.uA.value = Math.max(0, 1 - t * .72); L.top.visible = t < 1.35 && camera.position.y < L.regions[0].center.y + 30;
  },
  lobby(L, on) { if (L.bubble) L.bubble.visible = on; },
};
