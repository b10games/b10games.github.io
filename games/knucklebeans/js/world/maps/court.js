// Under water (THE DROWNED COURT): the light that waves draw on everything, shafts of light, the surface seen from below, weed that sways, shoals of fish, a ray that glides past, jellyfish and lanterns,
// bubbles that rise, and the great bubble in which the isle of the lobby floats. What a region has stands in SEA.
import * as THREE from 'three';
import { mat, plain } from '../mats.js';
import { assets } from '../../core/assets.js';
import { facetUniforms } from '../../core/facet.js';

const V = THREE.Vector3, C = v => new THREE.Color(v), time = facetUniforms.kbTime;
// web: [how bright the lines are, how dark it is between them, size of the net in metres, how fast it changes] · shafts: [how many, brightness, colour, width] · fish: [[colour, belly, fins], how many, size, height, brightness][]
const SEA = {
  coral: { web: [2.1, .30, 3.4, .55], shafts: [30, .20, '#d8fff4', 2.6], fish: [[['#ffb52e', '#fff3c4', '#ff6f4a'], 34, .62, 6, 1], [['#ff7f9a', '#ffe0dc', '#b06ad8'], 26, .46, 3.4, 1], [['#4f8fe0', '#d8f6ff', '#ffd25e'], 30, .8, 10, 1]], ray: [9, 34, '#ffffff'] },
  kelp: { web: [1.5, .26, 4.2, .42], shafts: [22, .17, '#d8ff9a', 2.2], fish: [[['#cfe06a', '#f6ffd0', '#5fa04a'], 40, .55, 7, 1], [['#8fd0b0', '#e8fff0', '#3f8a7a'], 24, .9, 12, 1]], ray: [11, 30, '#d8ffe0'] },
  wreck: { web: [.7, .10, 5.2, .28], shafts: [9, .10, '#9fc8ff', 3.0], fish: [[['#8fa8d8', '#dcefff', '#5f78b0'], 30, .5, 5, 1]] },
  abyss: { web: [0, 0, 5, .2], fish: [[['#5fe6ff', '#e6ffff', '#2f8ad8'], 26, .42, 6, 1.7], [['#ff8fe0', '#ffe6fa', '#8a4fd8'], 22, .42, 9, 1.7]] },
};

// ------------------------------------------------------------------ light and sway on everything that stands down here
const NET = `
varying vec2 cP; uniform vec4 cWeb;
vec2 cHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
/** 0 on the borders between moving cells: a net of straight lines */
float cNet(vec2 p, float t) { vec2 n = floor(p), f = p - n; float a = 9., b = 9.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)), r = g + .5 + .44 * sin(t + 6.2831 * cHash(n + g)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
float cLine(float d, float w, float e) { return mix(smoothstep(w + e, w - e, d), w * 1.4, smoothstep(.25, 1.1, e)); }
float cWaves() { vec2 p = cP / cWeb.z; float t = kbTime * cWeb.w, a = cNet(p, t), b = cNet(p * .62 + vec2(7.3, -t * .21), t * .8 + 4.), e = fwidth(a) * .8 + .012, m = .35 + 1.1 * smoothstep(-.4, .9, sin(p.x * .23 + t * .5) + sin(p.y * .19 - t * .37 + p.x * .11));
  return (cLine(a, .10, e) * .8 + cLine(a, .30, e) * .22 + cLine(b, .07, fwidth(b) * .8 + .012) * .55) * m; }
`;
const LIT = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;)/, 'directLight.color *= $1 directLight.color *= cLight;');
// long things bend like something that hangs in slow water: a wave runs up along them
const DRIFT = `
#ifdef USE_INSTANCING
{ vec3 wO = instanceMatrix[3].xyz; float wH = max(0., position.y) * length(instanceMatrix[1].xyz), wA = kbTime * SPEED - wH * WAVE - wO.x * .11 - wO.z * .07, wS = SWAY * wH; vec3 wF = vec3(sin(wA) + .35 * sin(wA * 1.7 + wO.z), 0., .7 * cos(wA * .8 + wO.x)) * wS; wF.x += .5 * wS; wF.y = -dot(wF.xz, wF.xz) / (2. * wH + .5);
  transformed += (transpose(mat3(instanceMatrix)) * wF) / dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz); }
#endif
`;

/** the look of the game under water. sway: metres that a point one metre above the ground moves; wave: radians per metre along it; floor: calm at flat angles */
function wet(L, r, { sway = 0, wave = .5, speed = 1.1, floor = 0, key = '', patch, ...o } = {}) {
  const u = { cWeb: r.web, cSun: { value: L.engine.sunDir } };
  return mat({ see: !floor, ...o, key: 'sea' + (sway ? sway + '_' + wave : '') + (floor ? 'f' : '') + key, patch: s => {
    Object.assign(s.uniforms, u); if (!s.vertexShader.includes('uniform float kbTime')) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 cSun; varying vec2 cP;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 cW = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ncW = instanceMatrix * cW;\n#endif\ncW = modelMatrix * cW; cP = cW.xz - cW.y * cSun.xz / max(.2, cSun.y);');
    if (sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + DRIFT.replace('SWAY', sway.toFixed(4)).replace('WAVE', wave.toFixed(3)).replace('SPEED', speed.toFixed(3)));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>').replace('void main() {', NET + 'void main() {\nfloat cLight = 1.; if (cWeb.x > 0.) cLight = 1. - cWeb.y + cWeb.x * cWaves();').replace('#include <lights_fragment_begin>', LIT); if (floor) s.fragmentShader = s.fragmentShader.replace('kbRim * kbRimPow', '.3 * kbRim * kbRimPow');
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
  const R = [0]; for (let x = 7, s = 7; x < 560; s *= 1.075, x += s) R.push(x); const n = 54, p = [], ix = [], rnd = k => { const v = Math.sin(k * 127.1 + 3.1) * 43758.5; return v - Math.floor(v) - .5; };
  R.forEach((d, j) => { for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5 + rnd(j * n + i) * .4) / n * 6.2832, e = d + rnd(j * n + i + .5) * Math.min(6, d * .08); p.push(Math.sin(a) * e, 0, Math.cos(a) * e); } });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; j % 2 ? ix.push(a, c, b, b, c, d) : ix.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const S = L.engine.skyU, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { kbTime: time, uTop: S.top, uMid: S.mid, uLow: S.low, uSun: { value: L.engine.sunDir }, uA: { value: 1 } },
    vertexShader: 'uniform float kbTime; varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vec2 q = vP.xz; vP.y += 1.1 * sin(q.x * .13 + kbTime * .8) + .9 * sin(q.y * .17 - kbTime * .7 + q.x * .05) + .8 * sin((q.x + q.y) * .23 + kbTime * 1.3) + .6 * sin((q.x - q.y) * .31 - kbTime * 1.1); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `varying vec3 vP; uniform vec3 uTop, uMid, uLow, uSun; uniform float uA, kbTime; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); if (n.y > 0.) n = -n; vec3 v = vP - cameraPosition; float d = length(v); v /= d; vec3 w = refract(v, n, 1.12); float open = step(.001, dot(w, w)), k = fract(sin(dot(floor(n * 40.), vec3(12.9, 78.2, 37.7))) * 437.5);
      vec3 c = mix(mix(uLow, uMid, .55 + .35 * k), mix(uTop, vec3(1.), .30 + .25 * k), open); c += vec3(1., 1., .92) * open * (pow(max(0., dot(w, uSun)), 40.) * 2.2 + pow(max(0., dot(w, uSun)), 6.) * .3); gl_FragColor = vec4(c, uA * (1. - smoothstep(150., 470., d))); }` });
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

/** the great bubble around the isle of the lobby */
function bubble(L, [x, y, z]) {
  const g = new THREE.IcosahedronGeometry(1, 5), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { kbTime: time, uSun: { value: L.engine.sunDir } },
    vertexShader: 'uniform float kbTime; varying vec3 vP, vO; void main() { vO = position; vec3 p = position * (1. + .010 * sin(kbTime * .9 + position.y * 4.) + .008 * sin(kbTime * 1.3 + position.x * 5. + position.z * 3.)); vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `varying vec3 vP, vO; uniform vec3 uSun; uniform float kbTime; void main() { ${NORMAL} vec3 v = normalize(vP - cameraPosition), o = normalize(vO); float f = pow(1. - abs(dot(n, v)), 2.6), b = sin(o.y * 5. + o.x * 3. + kbTime * .25 + n.x * 2.) * .5 + .5; vec3 c = mix(vec3(.62, 1., .96), mix(vec3(1., .78, .95), vec3(.80, .82, 1.), b), .55);
      vec2 q = vec2(atan(o.x, o.z), o.y); float g = step(abs(q.x + .95), .20 - .12 * abs(q.y - .52)) * step(abs(q.y - .52), .17) + step(abs(q.x + .60), .05) * step(abs(q.y - .47), .12); gl_FragColor = vec4(c * (1. + .5 * f), clamp(f * .62 + .035 + g * .34, 0., .8)); }` });
  const o = new THREE.Mesh(g, m); o.scale.setScalar(11.5); o.position.set(x, y + 1.6, z); o.renderOrder = 9; o.visible = false; L.group.add(o); return o;
}

export default {
  load(L) { L.haze = { uHaze: { value: L.engine.scene.fog.color }, uFar: { value: new THREE.Vector2(30, 200) } }; L.mats = new Map(); for (const r of L.regions) r.web = { value: new THREE.Vector4(...SEA[r.id].web) }; },
  material(name, X, r, L) {
    const k = /^(ground|floor)/.test(name) ? 'floor' : /^sway_kelp/.test(name) ? 'kelp' : /^(grass|soft|flower|reed)/.test(name) ? 'soft' : /^(tree|sway)/.test(name) ? 'tree' : 'solid', id = k + r.i; if (!L.mats.has(id)) L.mats.set(id, wet(L, r, { floor: { floor: 1 }, kelp: { sway: .085, wave: .34, speed: .75 }, soft: { sway: .20, wave: 1.3, speed: 1.5 }, tree: { sway: .012, wave: .3, speed: 1.0 }, solid: {} }[k])); return L.mats.get(id);
  },
  build(L, r) { const S = SEA[r.id]; r.sea = []; if (S.shafts) r.sea.push(shafts(L, r, S.shafts)); (S.fish || []).forEach((f, j) => r.sea.push(shoal(L, r, f, j))); if (!r.i) L.top = surface(L, r, 34); },
  ready(L) { L.bubble = bubble(L, L.map.lobby); },
  quality(L, q) { for (const r of L.regions) r.web.value.x = q ? SEA[r.id].web[0] : 0; },
  update(L, dt, camera, t) { const F = L.engine.scene.fog; L.haze.uFar.value.set(F.near, F.far); for (const r of L.regions) for (const o of r.sea) o.visible = r.group.visible && Math.abs(t - r.i) < .8; L.top.material.uniforms.uA.value = Math.max(0, 1 - t * .55); L.top.visible = t < 1.8; },
  lobby(L, on) { if (L.bubble) L.bubble.visible = on; },
};
