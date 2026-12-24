// Rendering basics for Time Tree: the renderer, the graphics settings, small maths helpers, an event bus,
// and the "world material": every rock, tree, roof and blade of grass is drawn with it, so they all share
// the same soft wrapped sunlight, the same haze that thickens in valleys and turns warm towards the sun,
// gentle wind, and the Gloom (the violet darkness that drains colour from everything it touches until a
// Root Shrine heals it in a wave of light).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = arr => arr[(Math.random() * arr.length) | 0];
export const DEG = Math.PI / 180, TAU = Math.PI * 2;
export const ease = { out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };

// ---------- a tiny event bus ----------
const handlers = {};
export const bus = {
  on(ev, f) { (handlers[ev] = handlers[ev] || []).push(f); return () => bus.off(ev, f); },
  off(ev, f) { handlers[ev] = (handlers[ev] || []).filter(g => g !== f); },
  emit(ev, d) { const l = handlers[ev]; if (l) for (const f of l.slice()) { try { f(d); } catch (e) { console.error(e); } } }
};

// ---------- graphics settings ----------
// pr = pixels per CSS pixel (capped by the screen), msaa = smoothing samples, shadows = shadow map size,
// bloom = glow levels, grass = blades per square metre (x), grassR = how far grass reaches, trees = how many
// trees, far = how far trees are drawn, near = where trees switch to their simple far shape
export const TOUCH = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
export const QUALITY = {
  low:    { name: 'Low',    pr: 0.8,  msaa: 0, shadows: 0,    shadowR: 0,  bloom: 0, grass: 0.35, grassR: 32, trees: 0.6, far: 650,  near: 70,  clouds: 0.5, fx: 0.4, rays: 0 },
  medium: { name: 'Medium', pr: 1,    msaa: 0, shadows: 1024, shadowR: 50, bloom: 1, grass: 0.6,  grassR: 44, trees: 0.8, far: 950,  near: 100, clouds: 0.8, fx: 0.7, rays: 0, fxaa: 1 },
  high:   { name: 'High',   pr: 1.5,  msaa: 4, shadows: 2048, shadowR: 70, bloom: 2, grass: 1,    grassR: 58, trees: 1,   far: 1350, near: 140, clouds: 1,   fx: 1,   rays: 1 },
  ultra:  { name: 'Ultra',  pr: 2,    msaa: 4, shadows: 4096, shadowR: 95, bloom: 3, grass: 1.5,  grassR: 80, trees: 1.2, far: 1900, near: 210, clouds: 1.3, fx: 1.3, rays: 1 }
};
export function defaultQuality() {
  const cores = navigator.hardwareConcurrency || 4;
  if (TOUCH) return cores >= 8 ? 'medium' : 'low';
  return cores >= 6 ? 'high' : 'medium';
}

// ---------- uniforms every world material shares ----------
export const NCORR = 12;
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.35, 0.8, 0.45).normalize() },
  uSunCol: { value: new THREE.Color(1, 0.96, 0.88) },
  uFogCol: { value: new THREE.Color('#bcd9f2') },
  uFogSun: { value: new THREE.Color('#ffe3b8') },
  uFog: { value: new THREE.Vector4(0.00034, 0.0052, 0, 0.86) },   // density, height falloff, base height, most haze
  uCorr: { value: Array.from({ length: NCORR }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uHeal: { value: Array.from({ length: NCORR }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uPlayer: { value: new THREE.Vector3(0, -999, 0) },
  uFold: { value: new THREE.Vector4(0, -999, 0, 0) },      // where something big climbs a giant tree (its soft shelves fold flat there: world/landmarks.js)
  uSee: { value: 0 },          // 1 while somebody is playing (then leaves in front of the camera dissolve), 0 in films
  uWind: { value: 1 },
  uNight: { value: 0 },
  uLod: { value: new THREE.Vector4(140, 1350, 18, 0) },   // near, far, blend band, unused
  uLamp: { value: new THREE.Vector4(0, 0, 0, 0) },        // one small light that is carried about: where it is, how far it reaches (0: there is none)
  uLampCol: { value: new THREE.Color(0, 0, 0) },
  uUnder: { value: new THREE.Vector4(0, 0, 1, 0) },       // the camera is under water (1), the surface's height there, how much daylight comes down, shafts of light (world/underwater.js)
  uDeepCol: { value: new THREE.Color('#0f7a94') }, uDeepSun: { value: new THREE.Color('#8ff0e2') },   // the water's own colour, and the light that comes down through it
  uPocket: { value: new THREE.Vector4(0, 0, 0, 0) },      // a big bubble of air down there (x, y, z, radius; 0 = none near): what one sees through it is clear
  uDive: { value: new THREE.Vector4(0, 0, 0, 7) },        // a clear round in the surface through which one sees somebody who walks below it: x, z, how clear, how wide
  uDawn: { value: new THREE.Vector4(0, 0, 0, 0) }         // the first morning of all: green from here (x, z) out to this far; w 1 = beyond that nothing has ever grown (0: an ordinary day)
};
// The one small moving light of the world (the Heart in somebody's arms, say). Whoever carries it says so every frame; if
// there are two, the stronger one wins. lampOff() at the start of each frame.
let lampK = 0; const _lc = new THREE.Color();
export function lampOff() { lampK = 0; U.uLamp.value.w = 0; }
export function lamp(p, reach, color, k = 1) { if (k <= 0 || k < lampK) return; lampK = k; U.uLamp.value.set(p.x, p.y, p.z, reach); U.uLampCol.value.copy(_lc.set(color)).multiplyScalar(k); }

// GLSL shared by world shaders: noise, the Gloom, the healing waves and the haze
export const GLSL_COMMON = /* glsl */`
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec3 uFogSun; uniform vec4 uFog;
uniform vec4 uCorr[${NCORR}]; uniform vec4 uPocket; uniform vec4 uHeal[${NCORR}]; uniform vec3 uPlayer; uniform float uSee; uniform vec4 uFold; uniform float uWind; uniform float uNight; uniform vec4 uLod; uniform vec4 uLamp; uniform vec3 uLampCol; uniform vec4 uDawn; uniform vec4 uUnder; uniform vec3 uDeepCol; uniform vec3 uDeepSun; uniform vec4 uDive;
float tt_hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tt_noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(tt_hash(i), tt_hash(i + vec2(1., 0.)), u.x), mix(tt_hash(i + vec2(0., 1.)), tt_hash(i + vec2(1., 1.)), u.x), u.y); }
// how deep in the Gloom a point is (0..1): each zone fades out at its edge, a healing wave clears it
float tt_corr(vec2 p){
  float c = 0., wob = tt_noise(p * 0.031) - 0.5;
  for (int i = 0; i < ${NCORR}; i++) {
    vec4 z = uCorr[i]; if (z.w <= 0.) continue;
    float d = length(p - z.xy) + wob * z.z * 0.35;
    float k = z.w * (1. - smoothstep(z.z * 0.6, z.z, d));
    vec4 h = uHeal[i];
    if (h.z > 0.) { float dh = length(p - h.xy) + wob * 16.; k *= smoothstep(h.z - 9., h.z, dh); }
    c = max(c, k);
  }
  return c;
}
// how much has grown here (1; less only in the film of the first morning), and the bright edge of what grows
float tt_dawn(vec2 p){ if (uDawn.w <= 0.) return 1.; float d = length(p - uDawn.xy) + (tt_noise(p * 0.09) - 0.5) * min(18., uDawn.z * 0.5) + (tt_noise(p * 1.3) - 0.5) * min(1.6, uDawn.z * 0.35); return 1. - uDawn.w * smoothstep(uDawn.z * 0.88 - 0.3, uDawn.z, d); }
float tt_dawnrim(vec2 p){ if (uDawn.w <= 0. || uDawn.z <= 0.) return 0.; float k = tt_dawn(p), q = k * (1. - k) * 4.; q *= q * q; return uDawn.w * (q * 0.28 + q * q * q * q); }
// the bright front of a healing wave
float tt_rim(vec2 p){
  float g = 0., wob = tt_noise(p * 0.031) - 0.5;
  for (int i = 0; i < ${NCORR}; i++) { vec4 h = uHeal[i]; if (h.w <= 0.) continue;
    float dh = length(p - h.xy) + wob * 16.; g = max(g, h.w * smoothstep(3., 22., h.z) * (1. - smoothstep(0., 8., abs(dh - h.z + 4.)))); }
  return g;
}
// colours in the Gloom: drained of their own colour and pushed into deep violet and plum (dark and
// strange, but still colourful - never plain grey)
vec3 tt_corrupt(vec3 c, float k){
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 v = vec3(l) * vec3(0.8, 0.42, 1.08) + vec3(0.03, 0.0, 0.055);
  vec3 g = mix(v, vec3(0.1, 0.028, 0.17), 0.32);
  return mix(c, g, k);
}
// under water. The net of light that little waves throw down through it
float tt_net(vec2 p){
  p = mat2(0.8, -0.6, 0.6, 0.8) * p; vec2 w = vec2(tt_noise(p * 0.7 + uTime * 0.23), tt_noise(p * 0.7 + 9.7 - uTime * 0.19)) * 1.3;
  float a = abs(tt_noise(p * 0.95 + w + uTime * 0.16) - 0.5), b = abs(tt_noise(mat2(0.6, 0.8, -0.8, 0.6) * p * 1.25 - w.yx - uTime * 0.14 + 4.) - 0.5);
  // (bright where two threads meet, faint along each of them)
  float n = 1. - clamp(a * 3.6, 0., 1.), m = 1. - clamp(b * 3.6, 0., 1.); n *= n; m *= m; return clamp(n * m * 1.5 + max(n * n, m * m) * 0.42, 0., 1.3);
}
// the way the light comes down (steeper than in the air), and the water's own colour in a direction
vec3 tt_down(){ return normalize(vec3(uSunDir.x * 0.75, max(uSunDir.y, 0.3) + 0.25, uSunDir.z * 0.75)); }
vec3 tt_deepcol(vec3 d, float y){
  float up = clamp(d.y * 0.5 + 0.5, 0., 1.);
  vec3 c = mix(uDeepCol * 0.4, mix(uDeepCol, uDeepSun, 0.45), up * up) * (0.4 + 0.6 * exp(-max(uUnder.y - y, 0.) * 0.045));
  return c + uDeepSun * pow(max(dot(d, tt_down()), 0.), 5.) * 0.4;
}
// everything seen through it: the net of light on top of things, red swallowed first, blue-green mist with the distance, and
// (on the better settings) shafts of light that come down and wander
vec3 tt_deep(vec3 col, vec3 wp){
  vec3 d = wp - cameraPosition, s = tt_down(); float dist = length(d), below = max(uUnder.y - wp.y, 0.); d /= max(dist, 1e-3);
  if (uPocket.w > 0.) { vec3 o = cameraPosition - uPocket.xyz; float b = dot(o, d), h = b * b - dot(o, o) + uPocket.w * uPocket.w; if (h > 0.) { h = sqrt(h); dist -= max(min(h - b, dist) - max(-b - h, 0.), 0.); } if (distance(wp, uPocket.xyz) < uPocket.w) below *= 0.35; }
  col *= 1. + (tt_net(wp.xz + s.xz / s.y * below) * 2.1 - 0.28) * exp(-below * 0.07) * uUnder.z;
  col *= exp(-dist * vec3(0.06, 0.02, 0.017) - below * vec3(0.05, 0.012, 0.008));
  vec3 w = tt_deepcol(d, cameraPosition.y);
  if (uUnder.w > 0.) {
    float L = min(dist, 44.), sh = 0.;
    for (int i = 0; i < 6; i++) { float t = L * (float(i) + 0.5) / 6.; vec3 q = cameraPosition + d * t; float b = max(uUnder.y - q.y, 0.); sh += smoothstep(0.56, 0.92, tt_noise((q.xz + s.xz / s.y * b) * 0.3 + uTime * 0.07)) * exp(-b * 0.05 - t * 0.025); }
    w += uDeepSun * sh * uUnder.z * uUnder.w * (0.2 + 0.55 * pow(max(dot(d, s), 0.), 2.)) * (L / 44.);
  }
  return col + w * (1. - exp(-dist * 0.03));
}
// haze: thicker low down (it gathers in valleys), warmer when you look towards the sun
vec3 tt_fog(vec3 col, vec3 wp){
  if (uUnder.x > 0.5) return tt_deep(col, wp);
  vec3 d = wp - cameraPosition; float dist = length(d);
  float k = uFog.y, h0 = cameraPosition.y - uFog.z, dy = d.y, e0 = exp(-k * h0);
  float integ = uFog.x * dist * (abs(k * dy) > 1e-3 ? (e0 - exp(-k * (h0 + dy))) / (k * dy) : e0);
  float f = min(1. - exp(-integ), uFog.w);
  float s = pow(max(dot(d / max(dist, 1e-3), uSunDir), 0.), 6.);
  return mix(col, mix(uFogCol, uFogSun, s), f);
}
`;

// sunlight that wraps a little round the dark side (soft, painterly), and leaves that glow when the sun is behind them
const LAMBERT_PARS = THREE.ShaderChunk.lights_lambert_pars_fragment
  .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
    `float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + TT_WRAP ) / ( 1.0 + TT_WRAP ) );`)
  .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
    #ifdef TT_LEAF
      reflectedLight.directDiffuse += directLight.color * material.diffuseColor * pow( saturate( dot( geometryViewDir, -directLight.direction ) ), 3.0 ) * 0.55;
    #endif`);

// o: { vc (vertex colours), color, wind (sway in metres at the top), windH (height of the top), corr ('inst' | 'vert'),
//      shrink (size in the Gloom), leaf, wrap, emissive, ei, double, transparent, opacity, flat, terrain, glowCorr,
//      crown (crowns shrink to their anchor in the Gloom: needs the 'anchor' attribute), glow (per-vertex glow: 'glow'
//      attribute), fade ('near' | 'far': dithered hand-over between the detailed and the simple shape),
//      see (leaves dissolve right in front of the camera and where they would hide Sprig) }
export function worldMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: o.color ?? 0xffffff, vertexColors: !!o.vc, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, flatShading: !!o.flat,
    emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0), emissiveIntensity: o.ei ?? 1,
    depthWrite: o.depthWrite ?? true
  });
  if (o.map) m.map = o.map;
  const key = ['wind', 'windH', 'corr', 'shrink', 'leaf', 'wrap', 'terrain', 'grass', 'grassH', 'grassBend', 'glowCorr', 'water', 'crown', 'glow', 'fade', 'rim', 'bounce', 'see', 'dawn', 'eshade'].map(k => k + ':' + (o[k] ?? '')).join('|');
  m.customProgramCacheKey = () => 'tt|' + key;
  m.onBeforeCompile = (sh) => patchWorld(sh, o);
  m.userData.tt = o;
  return m;
}
export function patchWorld(sh, o) {
  for (const k in U) sh.uniforms[k] = U[k];
  const wrap = (o.wrap ?? 0.35).toFixed(3);
  let vs = sh.vertexShader, fs = sh.fragmentShader;
  const attrs = (o.terrain ? 'attribute float rock; varying float vRock;\n' : '') + (o.crown ? 'attribute vec4 anchor;\n' : '') + (o.glow ? 'attribute float glow; varying float vGlow;\n' : '') + (o.fade ? 'varying float vDist;\n' : '');
  vs = 'varying vec3 vWP; varying float vCorr;\n' + attrs + GLSL_COMMON + vs;
  let pre = `
    vec3 ttIP = vec3(0.);
    #ifdef USE_INSTANCING
      ttIP = instanceMatrix[3].xyz;
    #endif
    ttIP = (modelMatrix * vec4(ttIP, 1.)).xyz;
    vec4 ttW = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      ttW = instanceMatrix * ttW;
    #endif
    vWP = (modelMatrix * ttW).xyz;
    vCorr = 0.;`;
  if (o.corr === 'inst') pre += 'vCorr = tt_corr(ttIP.xz);';
  else if (o.corr === 'vert') pre += 'vCorr = tt_corr(vWP.xz);';
  if (o.wind) pre += `
    { float hk = clamp(position.y / ${(o.windH || 6).toFixed(2)}, 0., 1.); hk *= hk;
      float ph = ttIP.x * 0.043 + ttIP.z * 0.057;
      float sw = (sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.25 + sin(uTime * 5.3 + position.x * 0.8 + ph) * 0.12) * uWind;
      transformed.x += sw * hk * ${o.wind.toFixed(3)} * (1. - vCorr * 0.7);
      transformed.z += sw * hk * ${(o.wind * 0.6).toFixed(3)} * (1. - vCorr * 0.7); }`;
  if (o.shrink !== undefined) pre += `transformed = mix(transformed, transformed * vec3(${o.shrink.toFixed(3)}, ${o.shrink.toFixed(3)}, ${o.shrink.toFixed(3)}), vCorr);`;
  if (o.crown) pre += 'transformed = mix(transformed, anchor.xyz, vCorr * 0.62 * anchor.w);';
  if (o.corr === 'inst' && !o.grass) pre += 'if (uDawn.w > 0.) { float gr = tt_dawn(ttIP.xz); transformed *= vec3(gr * gr, gr, gr * gr); }';
  if (o.terrain) pre += 'vRock = rock;';
  if (o.glow) pre += 'vGlow = glow;';
  if (o.grass) {
    // grass bends in the wind (gusts roll across the field), leans away from the player and shrinks
    // away at the edge of the grass area; all worked out in world space
    vs = vs.replace('#include <project_vertex>', `
      vec4 gw4 = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        gw4 = instanceMatrix * gw4;
      #endif
      vec3 gw = (modelMatrix * gw4).xyz;
      float ghk = clamp(position.y / ${(o.grassH || 0.9).toFixed(2)}, 0., 1.); ghk *= ghk;
      float gust = tt_noise(gw.xz * 0.045 + vec2(uTime * 0.42, uTime * 0.17));
      float gsw = (sin(uTime * 2.3 + gw.x * 0.37 + gw.z * 0.23) * 0.22 + (gust - 0.3) * 1.1) * uWind;
      gw.xz += vec2(0.85, 0.4) * gsw * ghk * ${(o.grassBend || 0.32).toFixed(2)};
      vec2 gdp = gw.xz - uPlayer.xz; float gdd = length(gdp);
      float gpush = (1. - smoothstep(0.25, 1.5, gdd)) * step(abs(gw.y - uPlayer.y), 2.5);
      gw.xz += gdp / max(gdd, 0.001) * gpush * ghk * 0.6; gw.y -= gpush * ghk * 0.3;
      float gfd = length(ttIP.xz - cameraPosition.xz);
      float gfk = (1. - smoothstep(uLod.w * 0.7, uLod.w, gfd)) * tt_dawn(ttIP.xz);
      // (and close to the camera, when it is down in the grass: nobody plays with a face full of straw)
      gfk *= smoothstep(1.2, 3., length(ttIP + vec3(0., 0.6, 0.) - cameraPosition));
      gw = mix(ttIP, gw, gfk);
      vec4 mvPosition = viewMatrix * vec4(gw, 1.);
      gl_Position = projectionMatrix * mvPosition;`);
  }
  if (o.fade) pre += 'vDist = length(ttIP.xz - cameraPosition.xz);';
  vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + pre);
  fs = 'varying vec3 vWP; varying float vCorr;\n' + (o.terrain ? 'varying float vRock;\n' : '') + (o.glow ? 'varying float vGlow;\n' : '') + (o.fade ? 'varying float vDist;\n' : '') + '#define TT_WRAP ' + wrap + '\n' + (o.leaf ? '#define TT_LEAF\n' : '') + GLSL_COMMON + fs;
  if (o.fade) {
    // a dithered hand-over: the detailed shape dissolves away as the simple one appears, and the simple
    // one dissolves at the far edge, so nothing pops
    const test = o.fade === 'near' ? 'float k = clamp((vDist - uLod.x + uLod.z) / (2. * uLod.z), 0., 1.); if (tt_hash(gl_FragCoord.xy) < k) discard;'
      : 'float k = clamp((vDist - uLod.x + uLod.z) / (2. * uLod.z), 0., 1.) * (1. - clamp((vDist - uLod.y * 0.86) / (uLod.y * 0.14), 0., 1.)); if (tt_hash(gl_FragCoord.xy) >= k) discard;';
    fs = fs.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ ' + test + ' }');
  }
  if (o.see) {
    // (nobody plays with a face full of leaves: whatever is within a few steps of the camera, or on the line from the
    // camera to Sprig, dissolves in a fine, even pattern; its shadow stays)
    fs = fs.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    { vec3 sp = vWP - cameraPosition, sl = uPlayer + vec3(0., 0.75, 0.) - cameraPosition; float sL = length(sl), sd = dot(sp, sl / sL);
      // (and where something big climbs up through a crown, the leaves make room for it: U.uFold)
      float sw = uFold.w, sk = 1. - smoothstep(2.3 + 4. * sw, 4.4 + 5. * sw, length(sp));
      if (sL < 14. + 8. * sw && sd > 0.) sk = max(sk, (1. - smoothstep(0.9 + 3. * sw, 1.8 + 4.5 * sw, length(sp - sl / sL * sd))) * smoothstep(1.0 - 9. * sw, 1.9 - 6. * sw, sL - sd));
      if (sw > 0.) sk = max(sk, sw * (1. - smoothstep(5.5, 9.5, distance(vWP, uFold.xyz))));
      if (sk * uSee * 1.02 > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) + 0.01) discard; }`);
  }
  fs = fs.replace('#include <lights_lambert_pars_fragment>', LAMBERT_PARS);
  // (a blade's normals point straight up on purpose: they are not turned round when it is seen from behind,
  // or half of all the blades would be nearly black)
  if (o.grass) fs = fs.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  let col = '';
  if (o.terrain) col += `
    { vec2 p = vWP.xz;
      float n = tt_noise(p * 0.09) * 0.45 + tt_noise(p * 0.41) * 0.3 + tt_noise(p * 1.9) * 0.25;
      diffuseColor.rgb *= 0.8 + n * 0.42;
      vec3 rc = mix(vec3(0.30, 0.28, 0.29), vec3(0.45, 0.39, 0.34), tt_noise(vec2(p.x * 0.04 + p.y * 0.02, vWP.y * 0.55)));
      rc *= 0.75 + 0.5 * tt_noise(p * 0.8 + vWP.y * 0.25);
      float snowy = smoothstep(400., 470., vWP.y + n * 50.);
      rc = mix(rc, vec3(0.93, 0.95, 1.0), snowy * 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, rc, smoothstep(0.3, 0.7, vRock + (n - 0.5) * 0.4));
      diffuseColor.rgb = mix(rc * vec3(1.02, 0.94, 0.9) * (0.7 + 0.45 * n), diffuseColor.rgb, tt_dawn(p)); }`;
  else if (o.dawn) col += 'diffuseColor.rgb = mix(vec3(0.42, 0.37, 0.35), diffuseColor.rgb, tt_dawn(vWP.xz));';
  if (o.leaf) col += `
    { vec3 q = vWP * 1.35; float ln = tt_noise(q.xy + q.z * 0.7) * 0.55 + tt_noise(q.zy * 1.9 - q.x * 0.4) * 0.45;
      diffuseColor.rgb *= 0.78 + ln * 0.42 + smoothstep(0.72, 0.95, ln) * 0.18; }`;
  if (o.corr === 'frag') col += 'float ttC = tt_corr(vWP.xz); diffuseColor.rgb = tt_corrupt(diffuseColor.rgb, ttC);';
  else if (o.corr) col += 'float ttC = vCorr; diffuseColor.rgb = tt_corrupt(diffuseColor.rgb, ttC);';
  fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + col);
  let emi = '';
  // (what glows a little of itself keeps its colours and its shape in the dark: brighter on top, darker below)
  if (o.eshade) emi += 'totalEmissiveRadiance *= diffuseColor.rgb * 1.5 * (0.3 + 0.7 * smoothstep(-0.7, 1., (vec4(normal, 0.) * viewMatrix).y));';
  if (o.corr) emi += 'totalEmissiveRadiance += vec3(0.55, 1.0, 0.42) * tt_rim(vWP.xz) * 1.6;';
  if (o.terrain) emi += 'totalEmissiveRadiance += vec3(1.0, 0.66, 0.16) * tt_dawnrim(vWP.xz) * 1.1;';
  if (o.terrain && o.corr) emi += `
    { vec2 p = vWP.xz; float v1 = abs(tt_noise(p * 0.055) - 0.5), v2 = abs(tt_noise(p * 0.13 + 4.0) - 0.5);
      float vein = (smoothstep(0.018, 0.0, v1) + smoothstep(0.012, 0.0, v2) * 0.5) * smoothstep(0.45, 0.95, ttC);
      totalEmissiveRadiance += vec3(0.85, 0.2, 1.0) * vein * (0.7 + 0.35 * sin(uTime * 2.0 + p.x * 0.1)); }`;
  if (o.glowCorr) emi += 'totalEmissiveRadiance += vec3(0.7, 0.15, 0.95) * ttC * 0.6;';
  if (o.glow) emi += 'totalEmissiveRadiance += diffuseColor.rgb * vGlow * (1.6 + uNight * 2.2);';
  if (o.rim) emi += `{ float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); totalEmissiveRadiance += (uSunCol * 0.1 + vec3(0.25, 0.3, 0.4)) * fr * ${o.rim.toFixed(2)}; }`;
  // (the light somebody carries: soft, and gone at the end of its reach)
  emi += `if (uLamp.w > 0.) { vec3 lv = uLamp.xyz - vWP; float lr = length(lv); if (lr < uLamp.w) { float la = 1. - lr / uLamp.w;
    totalEmissiveRadiance += diffuseColor.rgb * uLampCol * la * la / (1. + lr * lr * 0.22) * saturate((dot(normal, normalize((viewMatrix * vec4(lv, 0.)).xyz)) + 0.45) / 1.45); } }`;
  fs = fs.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emi);
  // (light thrown back from the ground and trees round it: for big things that stand in their own shadow)
  if (o.bounce) fs = fs.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= ' + (1 + o.bounce).toFixed(2) + ';');
  fs = fs.replace('#include <opaque_fragment>', 'outgoingLight = tt_fog(outgoingLight, vWP);\n#include <opaque_fragment>');
  fs = fs.replace('#include <fog_fragment>', '');
  sh.vertexShader = vs; sh.fragmentShader = fs;
}

// an unlit glowing material (magic, crystals, lanterns): blooms, still fades into the haze
export function glowMat(color, o = {}) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: !!(o.add || o.opacity !== undefined), opacity: o.opacity ?? 1,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.add ? false : (o.depthWrite ?? true), side: o.double ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!o.vc, toneMapped: false });
  m.color.multiplyScalar(o.k ?? 1);
  m.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vWP = (modelMatrix * w).xyz; }`);
    sh.fragmentShader = 'varying vec3 vWP;\n' + GLSL_COMMON + sh.fragmentShader.replace('#include <opaque_fragment>', (o.nofog ? '' : 'outgoingLight = tt_fog(outgoingLight, vWP);\n') + '#include <opaque_fragment>').replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => 'ttglow' + (o.nofog ? 1 : 0);
  return m;
}

export function createRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
export function pixelRatio(q) {
  const d = window.devicePixelRatio || 1, c = QUALITY[q];
  return Math.max(0.5, Math.min(d, c.pr));
}

// ---------- geometry helpers ----------
// paint a geometry one colour (vertex colours), so many parts can be merged into one mesh
// (an indexed geometry is turned into a plain one in place, so the same object can be used afterwards)
export function tint(geo, color, extra) {
  if (geo.index) { const ni = geo.toNonIndexed(); geo.setIndex(null); for (const k in ni.attributes) geo.setAttribute(k, ni.attributes[k]); }
  const g = geo;
  const c = color instanceof THREE.Color ? color : new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (extra) for (const k in extra) { const v = extra[k], sz = Array.isArray(v) ? v.length : 1, b = new Float32Array(n * sz); for (let i = 0; i < n; i++) for (let j = 0; j < sz; j++) b[i * sz + j] = Array.isArray(v) ? v[j] : v; g.setAttribute(k, new THREE.BufferAttribute(b, sz)); }
  return g;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function place(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  return geo.applyMatrix4(_m4);
}
// merge geometries that share the same attributes (position, normal, color + extras)
export function merge(list) {
  list = list.map(g => (g.index ? g.toNonIndexed() : g));
  // (a piece with no colours of its own is white, so it doesn't take the colours away from all the others)
  if (list.some(g => g.attributes.color)) for (const g of list) if (!g.attributes.color) { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); }
  const names = Object.keys(list[0].attributes).filter(k => k !== 'uv' && list.every(g => g.attributes[k]));
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const r = new THREE.BufferGeometry();
  for (const k of names) {
    const sz = list[0].attributes[k].itemSize, arr = new Float32Array(n * sz); let o = 0;
    for (const g of list) { arr.set(g.attributes[k].array, o * sz); o += g.attributes.position.count; }
    r.setAttribute(k, new THREE.BufferAttribute(arr, sz));
  }
  r.computeBoundingSphere(); r.computeBoundingBox();
  return r;
}
// a lumpy low-poly blob (rocks, bushes, tree crowns): an icosahedron pushed around by noise
function hn(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vn3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hn(xi, yi, zi), hn(xi + 1, yi, zi), u), L(hn(xi, yi + 1, zi), hn(xi + 1, yi + 1, zi), u), v),
    L(L(hn(xi, yi, zi + 1), hn(xi + 1, yi, zi + 1), u), L(hn(xi, yi + 1, zi + 1), hn(xi + 1, yi + 1, zi + 1), u), v), w);
}
// (flat: keep the faceted look, for rocks; otherwise the surface is smooth)
export function blobGeo(r = 1, seed = 1, detail = 1, amp = 0.35, squash = 1, freq = 1.6, flat = false) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  const o = seed * 13.37, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 1000) + ',' + Math.round(y * 1000) + ',' + Math.round(z * 1000);
    if (!seen.has(k)) seen.set(k, 1 - amp * 0.5 + amp * vn3(x * freq / r + o, y * freq / r + o * 0.7, z * freq / r - o));
    const n = seen.get(k); p.setXYZ(i, x * n, y * n * squash, z * n);
  }
  if (!flat) { g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-3); m.computeVertexNormals(); return m; }
  g.computeVertexNormals();
  return g;
}
// a tapered, slightly bent tube from a list of [x, y, z, radius] points (trunks, roots, antlers, branches)
// (roll: the ring of points is carried along the tube instead of set up anew at every point, so a steep bend never twists it)
export function tubeGeo(pts, seg = 8, roll = false) {
  const pos = [], idx = [], P = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  const up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < P.length; i++) {
    t.subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    if (roll && i) a.addScaledVector(t, -a.dot(t)).normalize(); else a.crossVectors(Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up, t).normalize(); b.crossVectors(t, a).normalize();
    const r = pts[i][3];
    for (let j = 0; j <= seg; j++) { const an = j / seg * TAU, c = Math.cos(an) * r, s = Math.sin(an) * r; pos.push(P[i].x + a.x * c + b.x * s, P[i].y + a.y * c + b.y * s, P[i].z + a.z * c + b.z * s); }
  }
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < seg; j++) { const p0 = i * (seg + 1) + j, p1 = p0 + seg + 1; idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); }   // wound so the outside faces out
  // cap the far end
  const c0 = pos.length / 3; const L = P[P.length - 1]; pos.push(L.x, L.y, L.z);
  for (let j = 0; j < seg; j++) { const s0 = (P.length - 1) * (seg + 1) + j; idx.push(s0, s0 + 1, c0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// linear colour from a hex string (for vertex colours)
export function col(hex, k = 1) { const c = new THREE.Color(hex); return c.multiplyScalar(k); }
