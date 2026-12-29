// What lives in the magic forest (TANGLEWILD): shafts of light, mist and smoke in the glade · lanterns that swing and light the ground, a black pond that mirrors them, fireflies · flowers that open and close,
// spray at the waterfalls · leaves the evening sun shines through, sap that glows in waves.
import * as THREE from 'three';
import { mat, plain } from '../mats.js';
import { water } from '../region.js';
import { facetOptions } from '../../core/facet.js';

const V4 = THREE.Vector4, C = v => new THREE.Color(v), X_ = {}, once = (k, f) => X_[k] ||= f(), glsl = s => (s.toFixed ? s.toFixed(3) : s);
const WHERE = '#include <project_vertex>\nvec4 tW = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ntW = instanceMatrix * tW;\n#endif\nvT = (modelMatrix * tW).xyz;';
const own = (s, { head = '', begin = '', color = '', end = '' }) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;' + (/uniform float kbTime/.test(s.vertexShader) ? '' : '\nuniform float kbTime;')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + begin).replace('#include <project_vertex>', WHERE);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;' + head).replace('float kbE = ', color + '\nfloat kbE = ').replace('#include <opaque_fragment>', end + '\n#include <opaque_fragment>');
};

// ------------------------------------------------------------------ the light of the lanterns on everything around them
const LAMPS = 18, lamps = { value: Array.from({ length: LAMPS }, () => new V4(0, -999, 0, 1)) }, lampOn = { value: 1 }, lampCol = { value: C('#ffb45e') };
const GLOW = `
{ vec3 tN = (vec4(normal, 0.) * viewMatrix).xyz; float tS = 0.; for (int i = 0; i < ${LAMPS}; i++) { vec3 d = tLamp[i].xyz - vT; float q = dot(d, d), r = tLamp[i].w; if (q < r * r) { float l = sqrt(q), f = 1. - l / r; tS += f * f * (.30 + .70 * max(0., dot(tN, d) / l)); } }
  outgoingLight += mix(diffuseColor.rgb, vec3(.42, .36, .30), .38) * tLampC * (1.7 * tS * tOn * (.94 + .06 * sin(kbTime * 2.3 + vT.x * .2))); }`;
const lit = (o, key) => mat({ ...o, key: 'lamp' + key, patch: s => { s.uniforms.tLamp = lamps; s.uniforms.tOn = lampOn; s.uniforms.tLampC = lampCol; own(s, { head: `uniform vec4 tLamp[${LAMPS}]; uniform float tOn; uniform vec3 tLampC;`, end: GLOW }); } });
const SWING = `
#ifdef USE_INSTANCING
{ vec3 o = instanceMatrix[3].xyz; float a = kbTime * 1.05 + o.x * .37 + o.z * .23; transformed.xz -= transformed.y * vec2(.11 * sin(a) + .05 * sin(a * 2.3 + o.y), .09 * cos(a * .83 + o.z)); vL = .84 + .16 * sin(kbTime * (1.5 + fract(o.x) * 2.) + o.z); }
#endif`;
const lantern = () => mat({ see: false, key: 'lantern', patch: s => { s.uniforms.tOn = lampOn; own(s, { begin: SWING, head: 'varying float vL; uniform float tOn;', color: 'diffuseColor.rgb *= kbK < .5 ? vL * (.12 + .88 * tOn) : 1.;' }); s.vertexShader = s.vertexShader.replace('varying vec3 vT;', 'varying vec3 vT; varying float vL;'); } });
// what is mirrored is only drawn where the pond is: the line from the eye to it has to go through the water
const POND = { value: new V4() }, PONDY = { value: 0 }, POOL = new THREE.Box3(), SEEN = new THREE.Frustum(), PV = new THREE.Matrix4();
/** puts the things on the far side of the pond (west of x) first: from the arena only those can be seen in it */
const westFirst = (o, x) => {
  const v = new THREE.Vector3(), order = (n, west) => { const l = [...Array(n).keys()], w = l.filter(west); o.userData.west = w.length; return [...w, ...l.filter(k => !west(k))]; }; o.updateMatrix();
  if (o.isInstancedMesh) { const a = o.instanceMatrix.array, l = order(o.count, k => a[k * 16 + 12] < x), sort = q => q && new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(k => [...q.array.subarray(k * q.itemSize, (k + 1) * q.itemSize)])), q.itemSize); o.instanceMatrix = sort(o.instanceMatrix); o.instanceColor = sort(o.instanceColor); return; }
  const g = o.geometry, I = g.index.array, P = g.attributes.position, l = order(I.length / 3, k => [0, 1, 2].some(c => v.fromBufferAttribute(P, I[k * 3 + c]).applyMatrix4(o.matrix).x < x)), G = o.geometry = new THREE.BufferGeometry(); G.attributes = g.attributes; G.setIndex(new THREE.BufferAttribute(new I.constructor(l.flatMap(k => [I[k * 3], I[k * 3 + 1], I[k * 3 + 2]])), 1)); G.boundingSphere = g.boundingSphere?.clone() || null; o.userData.west *= 3; o.userData.all = I.length;
};
const below = (swing) => mat({ see: false, key: 'pond' + swing, patch: s => { s.uniforms.tPond = POND; s.uniforms.tPondY = PONDY; s.uniforms.tOn = lampOn; own(s, { begin: swing ? SWING : '', head: 'uniform vec4 tPond; uniform float tPondY, tOn;' + (swing ? 'varying float vL;' : ''), color: '{ vec3 e = cameraPosition, q = mix(e, vT, (tPondY - e.y) / (vT.y - e.y)); if (length((q.xz - tPond.xy) / tPond.zw) > 1.) discard; }' + (swing ? 'diffuseColor.rgb *= kbK < .5 ? vL * (.12 + .88 * tOn) : 1.;' : '') }); if (swing) s.vertexShader = s.vertexShader.replace('varying vec3 vT;', 'varying vec3 vT; varying float vL;'); } });

// the water itself: black, the flatter one looks the more of a mirror; rings run out from the feet of the bean
const FOOT = { value: new THREE.Vector3() }, SKY = { value: C('#2f8a86') };
const pond = () => mat({ see: false, tone: 0, key: 'black', transparent: true, patch: s => { s.uniforms.tFoot = FOOT; s.uniforms.tSky = SKY; s.uniforms.tPond = POND; own(s, { head: 'uniform vec3 tFoot, tSky; uniform vec4 tPond; float oct(vec2 p) { p = abs(p); return max(max(p.x, p.y), (p.x + p.y) * .7071); }', end: `
{ vec3 e = normalize(vT - cameraPosition); float g = abs(e.y), F = pow(1. - g, 2.5), a = oct(vT.xz - tFoot.xy), t = fract(kbTime * .7), w = tFoot.z * (step(abs(a - .5 - t * 2.4), .05) * (1. - t) + step(abs(a - .5 - fract(t + .5) * 2.4), .05) * (1. - fract(t + .5)));
  float l = vT.x * .8 + vT.z * .6, m = vT.x * -.6 + vT.z * .8, s = step(.93, sin(l * 1.1 + sin(m * .35 + kbTime * .2) * 1.3 + kbTime * .35)) * step(.55, sin(m * .62 - kbTime * .16 + floor(l * .35) * 2.1));
  outgoingLight = mix(vec3(.006, .022, .036), tSky * .30, F * .55) + tSky * (.32 * w + .20 * s); diffuseColor.a = clamp(mix(.80, .30, F) + .5 * w + .3 * s, 0., 1.); }` }); } });

// ------------------------------------------------------------------ flowers, leaves, sap
const BLOOM = `
#ifdef USE_INSTANCING
{ vec3 o = instanceMatrix[3].xyz, h = transformed - vec3(0., 3.6, 0.); float r = length(h.xz), w = smoothstep(.26, .62, r) * smoothstep(-.9, -.2, h.y), k = sin(kbTime * .42 + o.x * .31 + o.z * .17), A = w * mix(1.02, -.12, smoothstep(-.55, .55, k)), c = cos(A), s = sin(A);
  if (w > 0.) { vec2 d = h.xz / max(r, .001); float r2 = r * c - h.y * s, y2 = r * s + h.y * c; h = vec3(d.x * max(.12, r2), y2, d.y * max(.12, r2)); transformed = h + vec3(0., 3.6, 0.); } }
#endif`;
const bloom = () => mat({ sway: .016, double: true, key: 'bloom', patch: s => own(s, { begin: BLOOM }) });
const LEAF = { value: new THREE.Vector3(0, 1, 0) }, LEAFC = { value: C('#ff9a4a') };
const leaves = () => mat({ key: 'leaves', patch: s => { s.uniforms.tSun = LEAF; s.uniforms.tSunC = LEAFC; own(s, { head: 'uniform vec3 tSun, tSunC;', end: '{ vec3 n = (vec4(normal, 0.) * viewMatrix).xyz; float b = max(0., -dot(n, tSun)), v = max(0., dot(normalize(vT - cameraPosition), tSun)); outgoingLight += diffuseColor.rgb * tSunC * (.30 * b + .55 * pow(v, 3.) * (.35 + .65 * b)); }' }); } });
const SAP = 'if (kbK < .35) diffuseColor.rgb *= .62 + .38 * sin(kbTime * 1.3 - length(vT.xz - tHeart) * .33);';
const heart = { value: new THREE.Vector2() }, sap = (o, key) => mat({ ...o, key: 'sap' + key, patch: s => { s.uniforms.tHeart = heart; own(s, { head: 'uniform vec2 tHeart;', color: SAP }); } });

// ------------------------------------------------------------------ light, mist, smoke, spray, fireflies: flat pieces that fade
const FACE = { p: [-1, 0, 0, 1, 0, 0, 1, .22, 0, -1, .22, 0, 1, .7, 0, -1, .7, 0, 1, 1, 0, -1, 1, 0], i: [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6, 5, 6, 7] }, FAN = n => { const p = [0, 0, 0], i = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, r = k % 2 ? .86 : 1; p.push(Math.sin(a) * r, 1, Math.cos(a) * r); i.push(0, k + 1, (k + 1) % n + 1); } return { p, i }; };
const cards = (L, r, n, shape, vert, u = {}, blending) => { const o = L.sky.quads(n, shape, 'void main() { gl_FragColor = vec4(vC, vK * uA); }', 'uniform vec3 uC; uniform float uA;' + vert, { uC: { value: C('#fff') }, uA: { value: 1 }, ...u }, blending); r.group.add(o); o.renderOrder = 4; (L.cards ||= []).push(o); return o; };
const EYE = 'vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);', OUT = 'gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }';
/** beams that fall through the leaves: from a ring around the middle up towards the sun */
const shafts = (L, r, n, color, pow, sun, [r0, r1] = [10, 48], w = 2.2, len = 44) => cards(L, r, n, FACE, `uniform vec3 uS; void main() { float a = (seed.x + seed.y * .013) * 6.2832, d = mix(${glsl(r0)}, ${glsl(r1)}, sqrt(seed.y)); vec3 b = vec3(sin(a) * d, -1., cos(a) * d), e = (modelMatrix * vec4(b, 1.)).xyz - cameraPosition, X = normalize(cross(uS, e)); float y = position.y, g = ${glsl(w)} * (.35 + 1.1 * seed.z);
  vec3 p = b + uS * y * ${glsl(len)} + X * position.x * g * (1. + .5 * y); float t = .55 + .45 * sin(kbTime * (.16 + .2 * seed.w) + seed.x * 40.); vC = uC; vK = t * (y < .01 ? 0. : y < .5 ? 1. : y < .9 ? .62 : 0.) * smoothstep(4., 14., length(e)); ${OUT}`, { uC: { value: C(color) }, uA: { value: pow }, uS: { value: new THREE.Vector3(...sun).normalize() } }, THREE.AdditiveBlending);
/** flat sheets of mist that creep over the floor */
const mist = (L, r, n, color, pow, [r0, r1], y = .5, size = 9) => cards(L, r, n, FAN(9), `void main() { float a = seed.x * 6.2832 + kbTime * .006 * (seed.y - .5), d = mix(${glsl(r0)}, ${glsl(r1)}, seed.z), g = ${glsl(size)} * (.6 + .8 * seed.w), s = sin(seed.y * 40.), c = cos(seed.y * 40.); vec3 p = vec3(sin(a) * d, ${glsl(y)} + seed.w * .9, cos(a) * d) + vec3(position.x * c - position.z * s, 0., (position.x * s + position.z * c) * .7) * g * vec3(position.y); p.xz += vec2(sin(kbTime * .11 + seed.w * 9.), cos(kbTime * .09 + seed.x * 9.)) * 2.;
  vC = uC; vK = (1. - position.y) * (.7 + .3 * sin(kbTime * .3 + seed.x * 30.)); ${OUT}`, { uC: { value: C(color) }, uA: { value: pow } });
const smoke = (L, r, at, color) => cards(L, r, 9 * at.length, FAN(7), `uniform vec3 uP[${at.length}]; void main() { float n = floor(seed.x * ${glsl(at.length)}), t = fract(seed.y + seed.w + kbTime * .055), g = (.35 + 2.1 * t) * (.8 + .4 * seed.z), b = seed.z * 6.28 + kbTime * .2; ${EYE} vec3 o = uP[int(n)], p = o + vec3(t * 3.2 + sin(kbTime * .5 + seed.w * 9.) * .5 * t, t * 9., t * 1.4); vec2 q = mat2(cos(b), sin(b), -sin(b), cos(b)) * position.xz; p += (R * q.x + U * q.y) * g;
  vC = uC; vK = smoothstep(0., .12, t) * smoothstep(1., .35, t) * (1. - .55 * position.y); ${OUT}`, { uC: { value: C(color) }, uA: { value: .55 }, uP: { value: at.map(v => new THREE.Vector3(...v)) } });
const spray = (L, r, at, color) => cards(L, r, 16 * at.length, FAN(7), `uniform vec3 uP[${at.length}]; void main() { float n = floor(seed.x * ${glsl(at.length)}), t = fract(seed.y + seed.w + kbTime * (.28 + .2 * seed.z)), g = (.35 + 1.0 * t) * (.7 + .6 * seed.z), b = seed.z * 6.28; ${EYE} vec3 o = uP[int(n)], p = o + vec3((seed.w - .5) * 4.6, .1 + t * (1.2 + seed.y * 1.8), (seed.z - .5) * 3.2) * vec3(1. + t * .4, 1., 1. + t * .4); vec2 q = mat2(cos(b), sin(b), -sin(b), cos(b)) * position.xz; p += (R * q.x + U * q.y) * g;
  vC = uC; vK = smoothstep(0., .15, t) * smoothstep(1., .3, t) * (1. - .7 * position.y); ${OUT}`, { uC: { value: C(color) }, uA: { value: .5 }, uP: { value: at.map(v => new THREE.Vector3(...v)) } });
const flies = (L, r, n, color, [x, z, w, d]) => cards(L, r, n, { p: [0, 1, 0, .8, 0, 0, 0, -1, 0, -.8, 0, 0], i: [0, 1, 2, 0, 2, 3] }, `void main() { ${EYE} float t = kbTime * (.25 + .3 * seed.w), k = smoothstep(.1, .9, sin(kbTime * (1. + seed.y) + seed.x * 40.)); vec3 p = vec3(${glsl(x)} + (seed.x - .5) * ${glsl(w)} + sin(t + seed.z * 20.) * 2.4, .5 + seed.y * 3.4 + sin(t * 1.7 + seed.x * 9.) * .5, ${glsl(z)} + (seed.z - .5) * ${glsl(d)} + cos(t * .9 + seed.y * 20.) * 2.4); p += (R * position.x + U * position.y) * (.045 + .04 * seed.w) * (.4 + .6 * k); vC = uC * (.35 + 2.6 * k); vK = .25 + .75 * k; ${OUT}`, { uC: { value: C(color) } });

// ------------------------------------------------------------------ the bridges: boards on roots with mushrooms as lamps, then paper lanterns, slabs of the temple, thick planks of the world tree
/** geometry in world coordinates for Bridge.skin(): every piece has its own number in uv.x */
function deck(b, i, LOOK) {
  const pos = [], col = [], uv = [], c = new THREE.Color(), rnd = (k, s = 0) => { const v = Math.sin(k * 91.7 + s * 47.3 + i * 13.1) * 9631.7; return v - Math.floor(v); }, M = b.len / 24, w = b.half + .7; let id = 0;
  /** a point on the way: t along (0..24), u metres beside the middle, y metres above it */
  const P = (t, u, y = 0) => { const k = Math.max(0, Math.min(23, Math.floor(t))), f = t - k, p = b.pts[k], q = b.pts[k + 1], m = b.side(k), n = b.side(k + 1); return [p.x + (q.x - p.x) * f + (m.x + (n.x - m.x) * f) * u, p.y + (q.y - p.y) * f + y, p.z + (q.z - p.z) * f + (m.z + (n.z - m.z) * f) * u]; };
  const tri = (hex, kind, dark, ...v) => { c.set(hex).multiplyScalar(dark); for (const q of v) { pos.push(...q); col.push(c.r, c.g, c.b, kind); uv.push((id + .5) / 256, .5); } };
  const kind = (t, k) => i + (rnd(k, 5) < Math.max(0, Math.min(1, (t / 24 - .30) / .40)) ? 1 : 0), ring = (t, u, y, r, n = 6, a0 = 0, star = 1) => Array.from({ length: n }, (_, j) => { const a = j / n * 6.2832 + a0, q = r * (j % 2 ? star : 1); return P(t + Math.sin(a) * q / M, u + Math.cos(a) * q, y); });
  /** rings from below to above, closed at the top; cols: [colour, material] of every band */
  const body = (R, cols, d = 1) => { const n = R[0].length; for (let j = 0; j < R.length - 1; j++) for (let a = 0; a < n; a++) { const e = (a + 1) % n, [h, m] = cols[Math.min(j, cols.length - 1)], g = d * (.93 + .1 * ((a * 7 + j * 3) % 5) / 4); tri(h, m, g, R[j][a], R[j][e], R[j + 1][e]); tri(h, m, g, R[j][a], R[j + 1][e], R[j + 1][a]); } const T = R[R.length - 1], [h, m] = cols[cols.length - 1]; for (let a = 1; a < n - 1; a++) tri(h, m, d, T[0], T[a], T[a + 1]); };
  /** a board or slab: its corners seen from above, a bevel, `h` thick; mark: a second colour inside of its border */
  const slab = (pts, L, top, h, k, mark) => {
    const n = pts.length, mt = pts.reduce((s, p) => s + p[0], 0) / n, mu = pts.reduce((s, p) => s + p[1], 0) / n, to = (p, f) => [p[0] + (mt - p[0]) * f, p[1] + (mu - p[1]) * f], e = .94 + .12 * rnd(k, 7), y = (rnd(k, 8) - .5) * .05, A = pts.map(p => P(...to(p, .035), y)), B = pts.map(p => P(...p, y - .07)), D = pts.map((p, j) => P(...to(p, .06), y - h * (.85 + .3 * rnd(k * 9 + j, 2)))), C_ = pts.map(p => P(...to(p, .20), y + .004)), T = P(mt, mu, y);
    for (let a = 0; a < n; a++) { const q = (a + 1) % n; if (mark) { tri(top, 1, e, A[a], A[q], C_[q]); tri(top, 1, e, A[a], C_[q], C_[a]); tri(mark, 1, e, C_[a], C_[q], T); } else tri(top, 1, e, A[a], A[q], T); tri(top, 1, e * .86, B[a], B[q], A[q]); tri(top, 1, e * .86, B[a], A[q], A[a]); tri(L.side, 1, e * .92, D[a], D[q], B[q]); tri(L.side, 1, e * .92, D[a], B[q], B[a]); tri(L.low, 1, e * .8, D[q], D[a], P(mt, mu, y - h)); } id++;
  };
  for (let r = 0; r < 24; r++) {
    const j = kind(r + .5, r * 5), L = LOOK[j], pick = k => L.top[Math.floor(rnd(k, 4) * 2.45)];
    if (j === 2) { const S = r % 2 ? [-w, -w * .30 + rnd(r, 1) * .5, w * .36 + rnd(r, 2) * .5, w] : [-w, -.4 + rnd(r, 3) * .9, w]; for (let s = 0; s < S.length - 1; s++) { const a = S[s] + .03, e = S[s + 1] - .03, k = r * 5 + s, o = s ? 0 : -rnd(k, 8) * .3, o2 = s < S.length - 2 ? 0 : rnd(k, 9) * .3; slab([[r + .012, a + o], [r + .012, e + o2], [r + .988, e + o2 * .4], [r + .988, a + o * .4]], L, pick(k), .55, k, rnd(k, 12) < .22 && L.top[1]); } continue; }
    const n = j === 3 ? 2 : 3; for (let s = 0; s < n; s++) { const k = r * 5 + s, a = r + s / n + .014, e = r + (s + 1) / n - .014, q = (rnd(k, 10) - .5) * .10, o = -w - rnd(k, 8) * .55, o2 = w + rnd(k, 9) * .55; slab([[a - q * (s > 0), o], [a + q * (s > 0), o2], [e + q * .5 * (s < n - 1), o2 - .12], [e - q * .5 * (s < n - 1), o + .12]], L, pick(k), j === 3 ? .42 : .24, k, j === 3 && L.top[1]); }
  }
  for (const s of [-1, 1]) for (let r = 0; r < 24; r += 2) {              // what runs along both sides: roots, or blocks of stone
    const k = 300 + r * 2 + s, j = kind(r + 1, k), L = LOOK[j]; if (j === 2) { for (const d of [.5, 1.5]) if (rnd(k, d) < .8) body([ring(r + d, s * (w + .02), -.15, .36, 4, .785), ring(r + d, s * (w + .02), .34 + .2 * rnd(k, d + 2), .31, 4, .785), ring(r + d, s * (w + .02), .42 + .2 * rnd(k, d + 2), .22, 4, .785)], [[L.side, 1], [L.rail[1], 1]]); id++; continue; }
    const at = t => s * (w + .10 + .16 * Math.sin(t * 1.9 + s)), y = t => .10 + .13 * Math.sin(t * 1.3 + s * 2), R = [0, .5, 1, 1.5, 2.04].map(d => { const t = Math.min(24, r + d), q = .26 + .07 * Math.sin(t * 2.7 + s), n = 6; return Array.from({ length: n }, (_, a) => { const g = a / n * 6.2832 * -1; return P(t, at(t) + Math.cos(g) * q, y(t) + Math.sin(g) * q); }); });
    for (let m = 0; m < 4; m++) for (let a = 0; a < 6; a++) { const e = (a + 1) % 6, up = a === 4 || a === 5 || a === 3 && m % 2, h = up ? (j === 3 ? L.rail[1] : L.top[2]) : L.side, g = .92 + .05 * ((a + m) % 3); tri(h, 1, g, R[m][a], R[m + 1][e], R[m][e]); tri(h, 1, g, R[m][a], R[m + 1][a], R[m + 1][e]); } id++;
  }
  for (let r = 1; r < 24; r += 3.2) for (const s of [-1, 1]) {            // lamps
    const k = 400 + Math.round(r * 4) + s, t = r + (s > 0 ? 1.4 : 0) + rnd(k) * .3, j = kind(t, k), L = LOOK[j], u = s * (w + .18), h = 1.1 + .5 * rnd(k, 1), [a, e] = L.rail; if (t > 23.6) continue;
    if (j === 0) { body([ring(t, u, -.2, .20, 5), ring(t, u, .25, .13, 5), ring(t, u, h, .10, 5)], [[e, 1]]); body([ring(t, u, h - .04, .16, 8), ring(t, u, h - .10, .50, 8), ring(t, u, h + .05, .54, 8), ring(t, u, h + .30, .36, 8, .1), ring(t, u, h + .44, .10, 8)], [[L.glow, .4], [L.glow, .4], [a, 1], [a, .9]]); }
    if (j === 1) { const v = u - s * .55; body([ring(t, u, -.2, .17, 5), ring(t, u + s * .10, 1.0, .11, 5), ring(t, u, 2.0, .09, 5), ring(t, v, 2.45, .05, 5)], [[e, 1]]); body([ring(t, v, 1.42, .10, 6), ring(t, v, 1.56, .24, 6), ring(t, v, 1.92, .25, 6), ring(t, v, 2.12, .13, 6), ring(t, v, 2.2, .10, 6)], [[a, .4], [L.glow, .3], [a, .4], [e, 1]]); }
    if (j === 2) { body([ring(t, u, -.2, .42, 4, .785), ring(t, u, .3, .38, 4, .785), ring(t, u, .32, .26, 4, .785), ring(t, u, h, .22, 4, .785), ring(t, u, h + .03, .34, 4, .785), ring(t, u, h + .2, .34, 4, .785)], [[L.side, 1], [L.side, 1], [e, 1], [L.side, 1], [e, 1]]); body([ring(t, u, h + .2, .12, 10), ring(t, u, h + .52, .46, 10, 0, .55), ring(t, u, h + .40, .16, 10), ring(t, u, h + .66, .10, 10)], [[a, 1], [a, .9], [L.glow, .3]]); }
    if (j === 3) { body([ring(t, u, -.2, .20, 5), ring(t, u + s * .12, .7, .13, 5), ring(t, u, h + .3, .07, 5)], [[L.side, 1]]); body([ring(t, u, h, .22, 7), ring(t, u, h + .16, .52, 7, 0, .85), ring(t, u, h + .52, .42, 7, .3), ring(t, u, h + .86, .10, 7)], [[a, 1], [a, 1], [e, 1]]); const v = u - s * .42; body([ring(t, v, h - .30, .02, 5), ring(t, v, h - .14, .13, 5), ring(t, v, h + .14, .03, 5)], [[L.glow, .3]]); } id++;
  }
  for (let k = 0; k < 16; k++) {                                        // and some things that hang in the air beside it
    const t = 2 + rnd(k, 31) * 20, u = (k % 2 ? 1 : -1) * (6 + rnd(k, 32) * 7), y = -3.4 + rnd(k, 33) * 4.6, z = .5 + rnd(k, 34) * .9, j = kind(t, k + 700), L = LOOK[j], [a, e] = L.rail;
    if (j === 0) { body([ring(t, u, y - z * 1.3, z * .05, 6), ring(t, u, y - z * .5, z * .45, 6, .3), ring(t, u, y - z * .06, z * .62, 6), ring(t, u, y, z * .56, 6)], [[L.low, 1], [L.side, 1], [L.top[2], 1]]); body([ring(t, u, y, z * .13, 5), ring(t, u, y + z * .7, z * .10, 5)], [[e, 1]]); body([ring(t, u, y + z * .66, z * .12, 7), ring(t, u, y + z * .62, z * .46, 7), ring(t, u, y + z * .74, z * .48, 7), ring(t, u, y + z * 1.02, z * .22, 7), ring(t, u, y + z * 1.1, z * .04, 7)], [[L.glow, .4], [e, 1], [a, 1]]); }
    else if (j === 1) body([ring(t, u, y - z * .8, z * .12, 6), ring(t, u, y - z * .55, z * .42, 6), ring(t, u, y + z * .1, z * .46, 6), ring(t, u, y + z * .4, z * .2, 6), ring(t, u, y + z * .5, z * .16, 6)], [[a, .4], [L.glow, .3], [a, .4], [e, 1]]);
    else if (j === 2) body([ring(t, u, y - z * 1.6, z * .06, 6), ring(t, u, y - z * .5, z * .55, 6, .4), ring(t, u, y - .04, z * .72, 6), ring(t, u, y, z * .64, 6)], [[L.low, 1], [L.side, 1], [L.top[k % 3], 1]]);
    else body([ring(t, u, y - z * .3, z * .3, 7), ring(t, u, y, z * .75, 7, 0, .84), ring(t, u, y + z * .4, z * .55, 7, .3), ring(t, u, y + z * .75, z * .1, 7)], [[a, 1], [a, 1], [e, 1]]); id++;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return G;
}

let night = 1;
export default {
  deck,
  material(name, X, r) {
    if (r.id === 'lantern') {
      if (/^lantern/.test(name)) return once('lantern', lantern);
      if (name === 'floor_ice') return once('pond', pond);
      if (name === 'ground') return once('l0', () => lit({ see: false }, 0));
      if (/^(scenery|cliffs|low|skirt|toro|mossy)/.test(name)) return once('l1', () => lit({}, 1));
      if (/^(soft|grass)/.test(name)) return once('l2', () => lit({ sway: .13, double: true }, 2));
    }
    if (r.id === 'thornwater') { if (/^tree_bloom/.test(name)) return once('bloom', bloom); if (/^water/.test(name)) return once('water3', () => water([.86, 1, .97], 't3')); }
    if (r.id === 'puffcap' && /^water/.test(name)) return once('water1', () => water([.80, 1, .92], 't1'));
    if (r.id === 'heartwood') { if (name === 'leaves') return once('leaves', leaves); if (name === 'ground') return once('sap0', () => sap({ see: false }, 0)); if (/^(sap|scenery)/.test(name)) return once('sap1', () => sap({}, 1)); }
    if (/^soft_/.test(name)) return once('soft', () => mat({ sway: .13, double: true, key: 'd' })); if (/^(tree_fern|bush_broad|tree_curl)/.test(name)) return once('fern', () => mat({ sway: .03, double: true, key: 'd' }));
  },
  build(L, r, data) {
    const M = L.map.moods[r.mood], c = r.center;
    if (r.id === 'puffcap') { shafts(L, r, 30, '#ffe6ae', .15, M.sun, [6, 52], 2.4, 46); mist(L, r, 20, '#dff5ea', .30, [20, 50], .3, 11); smoke(L, r, data.smoke, '#fff4e4'); }
    if (r.id === 'lantern') {
      data.lamps.forEach((l, i) => { if (i < LAMPS) lamps.value[i].set(c.x + l[0], c.y + l[1], c.z + l[2], l[3]); }); const [x, z, w, d] = data.pond; POND.value.set(c.x + x, c.z + z, w, d); PONDY.value = c.y + data.mirror;
      shafts(L, r, 16, '#8fd0ff', .11, M.sun, [4, 34], 2.6, 50); mist(L, r, 16, '#5fb8c8', .20, [22, 50], .2, 10); flies(L, r, 70, '#e6ff9a', [x, z, w * 2.3, d * 2.2]);
      for (const m of [...r.many, ...r.group.children]) if (/^(lantern|fungi|cliffs|low|ropes|soft)/.test(m.name)) m.castShadow = false;
      POOL.min.set(c.x + x - w, PONDY.value - .5, c.z + z - d); POOL.max.set(c.x + x + w, PONDY.value + .5, c.z + z + d);
      for (const o of r.mirror.children) { const l = /^lantern/.test(o.name) ? 1 : 0; o.material = once('p' + l, () => below(l)); westFirst(o, x + w + .5); }
    }
    if (r.id === 'thornwater') { spray(L, r, data.falls.map(([x, z]) => [x, 0, z]), '#f4fffb'); shafts(L, r, 12, '#fff3c0', .07, M.sun, [26, 50], 2.6, 40); }
    if (r.id === 'heartwood') { LEAF.value.set(...M.sun).normalize(); heart.value.set(c.x + data.boss[0], c.z + data.boss[1]); shafts(L, r, 14, '#ffc48a', .10, M.sun, [16, 50], 2.6, 46); }
  },
  quality(L, q) { for (const o of L.cards || []) o.visible = q > 0; },
  update(L, dt, camera) {
    const M = L.regions[1].mirror; if (M?.visible) {                    // nothing is mirrored while the pond is out of sight
      camera.updateMatrixWorld(); const see = SEEN.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(POOL), n = camera.position.x < POOL.max.x ? 'all' : 'west';
      for (const o of M.children) { o.visible = see; if (o.isInstancedMesh) o.count = o.userData[n]; else o.geometry.setDrawRange(0, o.userData[n]); }
    }
    const f = L.engine.focus, far = 60 + L.engine.Q.reach; for (const r of L.regions) { const near = Math.hypot(f.x - r.center.x, f.z - r.center.z) < far; if (near !== r.cast) { r.cast = near; for (const o of r.casters ||= r.group.children.filter(o => o.castShadow)) o.castShadow = near; } }      // no shadows from regions too far away to be seen in the shadow map
    const on = L.world.region === 1 && L.regions[1].group.visible && f.y < PONDY.value + .3 && Math.hypot((f.x - POND.value.x) / POND.value.z, (f.z - POND.value.y) / POND.value.w) < 1; FOOT.value.set(f.x, f.z, Math.min(1, Math.max(0, FOOT.value.z + (on ? 3 : -3) * dt)));
    const boss = L.map.moods[L.world.now] === undefined; night += ((boss ? .12 : 1) - night) * Math.min(1, dt * 2.5); lampOn.value = night;
  },
};
