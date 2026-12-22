// The looks of Neon City, worked out on the graphics card: streets with their lanes, crosswalks that glow at
// night and puddles that catch the neon; towers whose thousand windows are drawn from where they are (glass
// that mirrors the sky by day, rooms that light up one by one at night, neon along the rooflines); and signs
// with letters of light that flicker now and then. In the Gloom the windows go dark and the neon turns violet
// and stutters.
import { THREE, U, worldMat, patchWorld, glowMat, GLSL_COMMON } from '../core/engine.js';
import * as T from './city_terrain.js';

const f = (v) => (Math.round(v * 1000) / 1000).toFixed(3);
const DEFS = `
#define GX0 ${f(T.GX0)}
#define GZ0 ${f(T.GZ0)}
#define GRID ${f(T.GRID)}
#define ST ${f(T.ST)}
#define AV ${f(T.AV)}
#define WALK ${f(T.WALK)}
#define PLAZA_C vec2(${f(T.P.plaza.x)}, ${f(T.P.plaza.z)})
#define PLAZA_R ${f(T.P.plaza.r)}
#define PLAZA_RING ${f(T.P.plaza.ring)}
`;
const addMain = (fs, code) => fs.replace('void main() {', code + '\nvoid main() {');

// ---------- the ground: streets, sidewalks, the plaza ----------
const GROUND_FNS = `
// how much of the neon is mirrored on wet ground here
vec3 ttNeonSheen(vec2 p){
  float n = tt_noise(p * 0.021 + vec2(uTime * 0.01, 0.)), m = tt_noise(p * 0.07 + 7.3);
  return mix(vec3(1.0, 0.25, 0.75), vec3(0.15, 0.9, 1.0), smoothstep(0.35, 0.65, n)) * (0.6 + 0.6 * m);
}`;
const GROUND_COL = `
if (vPave > 0.5) {
  vec2 p = vWP.xz;
  vec3 base = diffuseColor.rgb, col = base;
  float road = 0., paint = 0., paintY = 0., zebra = 0., curb = 0.;
  float pd = length(p - PLAZA_C);
  float nz = tt_noise(p * 0.6) * 0.5 + tt_noise(p * 2.3) * 0.5;
  if (pd < PLAZA_R + PLAZA_RING) {
    if (pd > PLAZA_R) {
      road = 1.;
      float a = atan(p.y - PLAZA_C.y, p.x - PLAZA_C.x);
      paint = (1. - smoothstep(0.09, 0.15, abs(pd - PLAZA_R - PLAZA_RING * 0.5))) * step(0.5, fract(a * 70. / 6.2832));
      curb = 1. - smoothstep(0.0, 0.3, min(pd - PLAZA_R, PLAZA_R + PLAZA_RING - pd));
    } else {
      // rings of pale stone round the Tree, with thin joints
      float r = pd / 7.5, ring = fract(r);
      col = base * (0.93 + 0.1 * step(0.5, fract(floor(r) * 0.5)));
      col *= 1. - 0.22 * (1. - smoothstep(0.0, 0.035, min(ring, 1. - ring)));
      float a = atan(p.y - PLAZA_C.y, p.x - PLAZA_C.x) * pd / 3.;
      col *= 1. - 0.15 * (1. - smoothstep(0.0, 0.04, abs(fract(a) - 0.5) - 0.46));
    }
  } else {
    vec2 g = p - vec2(GX0, GZ0);
    vec2 k = floor(g / GRID + 0.5);
    vec2 d = abs(g - k * GRID);
    vec2 w = vec2(mod(k.x, 3.) < 0.5 ? AV : ST, mod(k.y, 3.) < 0.5 ? AV : ST);
    bool onX = d.x < w.x, onZ = d.y < w.y;
    if (onX || onZ) {
      road = 1.;
      if (onX && !onZ) {
        float c = d.x;
        if (w.x > 10.) paintY = 1. - smoothstep(0.08, 0.13, abs(c - 0.22)); else paint = (1. - smoothstep(0.07, 0.12, c)) * step(0.45, fract(p.y / 6.));
        if (w.x > 10.) paint = max(paint, (1. - smoothstep(0.06, 0.11, abs(c - 6.4))) * step(0.5, fract(p.y / 9.)));
        float e = d.y - w.y - WALK;
        if (e > 0.6 && e < 4.6) zebra = step(0.5, fract(p.x / 1.25));
        curb = 1. - smoothstep(0.0, 0.25, w.x - d.x);
      } else if (onZ && !onX) {
        float c = d.y;
        if (w.y > 10.) paintY = 1. - smoothstep(0.08, 0.13, abs(c - 0.22)); else paint = (1. - smoothstep(0.07, 0.12, c)) * step(0.45, fract(p.x / 6.));
        if (w.y > 10.) paint = max(paint, (1. - smoothstep(0.06, 0.11, abs(c - 6.4))) * step(0.5, fract(p.x / 9.)));
        float e = d.x - w.x - WALK;
        if (e > 0.6 && e < 4.6) zebra = step(0.5, fract(p.y / 1.25));
        curb = 1. - smoothstep(0.0, 0.25, w.y - d.y);
      }
    } else {
      // sidewalks: square slabs and a bright curb; past them the blocks' own paving
      float e = min(d.x - w.x, d.y - w.y);
      if (e < WALK) {
        vec2 s = fract(p / 1.6); float j = min(min(s.x, 1. - s.x), min(s.y, 1. - s.y));
        col = base * (1.04 - 0.16 * (1. - smoothstep(0.0, 0.04, j)));
        curb = 1. - smoothstep(0.0, 0.3, e);
      } else col = base * 0.94;
    }
  }
  if (road > 0.5) {
    col = vec3(0.045, 0.048, 0.062) * (0.82 + 0.36 * nz) * (0.7 + 0.3 * base / max(0.001, dot(base, vec3(0.333))));
    col = mix(col, vec3(0.72, 0.7, 0.62), paint * 0.9);
    col = mix(col, vec3(0.85, 0.58, 0.08), paintY * 0.9);
    col = mix(col, vec3(0.78, 0.8, 0.82), zebra * 0.85);
  }
  col = mix(col, vec3(0.62, 0.62, 0.66), curb * 0.7);
  // puddles: darker, and at night they mirror the neon
  float wet = smoothstep(0.64, 0.72, tt_noise(p * 0.15 + 11.) * 0.6 + tt_noise(p * 0.45) * 0.4) * (0.4 + 0.6 * max(road, curb));
  col *= 1. - wet * 0.3;
  diffuseColor.rgb = col;
  float graze = 1. - abs(normalize(vWP - cameraPosition).y);
  totalEmissiveRadiance += ttNeonSheen(p) * wet * (0.015 + uNight * 0.1) * graze * graze;
  // the crosswalks glow faintly at night
  totalEmissiveRadiance += vec3(0.25, 0.85, 1.0) * zebra * uNight * 0.35;
}`;
export function cityGroundMat() {
  const o = { vc: true, corr: 'frag', wrap: 0.3 };
  const m = worldMat(o);
  m.onBeforeCompile = (sh) => {
    patchWorld(sh, o);
    sh.vertexShader = 'attribute float rock; varying float vPave;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave = rock;');
    let fs = 'varying float vPave;\n' + DEFS + sh.fragmentShader;
    fs = addMain(fs, GROUND_FNS);
    sh.fragmentShader = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + GROUND_COL);
  };
  m.customProgramCacheKey = () => 'tt|cityground';
  return m;
}

// ---------- the towers ----------
// per tower box: aB = (style, seed, floor height, window column width), aTint = (wall colour, ground height),
// aNeon = (colour of its neon; black = none)
export const STYLES = { glass: 0, panel: 1, neon: 2, shop: 3, warehouse: 4, lab: 5, old: 6, spire: 7 };
// (the per-building values are 'flat': passed on unchanged, never blended across a face, or the tiny
// differences that blending makes would pick a different random room in every pixel)
const BLD_VS = `attribute vec4 aB; attribute vec4 aTint; attribute vec3 aNeon;
varying vec3 vLP; flat varying vec3 vON; flat varying vec3 vSz; flat varying vec4 vB; flat varying vec4 vTint; flat varying vec3 vNeon;`;
const BLD_VERT = `
{ vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vSz = sz; vLP = position * sz; vON = normal; vB = aB; vTint = aTint; vNeon = aNeon; }`;
const BLD_FS = `varying vec3 vLP; flat varying vec3 vON; flat varying vec3 vSz; flat varying vec4 vB; flat varying vec4 vTint; flat varying vec3 vNeon;
// a soft-edged band from a to b (w: how blurred the edges are, about a pixel)
float ttBand(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }`;
const BLD_COL = `
{
  vec3 an = abs(vON);
  float style = vB.x, seed = vB.y, fh = vB.z, cw = vB.w;
  vec3 wall = vTint.rgb, emi = vec3(0.);
  float night = uNight, gl = vCorr;
  // the neon, turned violet and stuttering in the Gloom
  float stut = step(0.55, tt_noise(vec2(uTime * 7. + seed * 40., seed * 3.)));
  vec3 neon = mix(vNeon, vec3(0.62, 0.16, 1.0) * dot(vNeon, vec3(0.4)), gl) * (1. - gl * 0.85 * stut);
  float neonK = (0.75 + night * 1.6);
  if (an.y > 0.5) {
    // the roof: dark, with a pale parapet round its edge
    vec2 q = vLP.xz, hs = vSz.xz * 0.5;
    float rim = 1. - step(0.75, min(hs.x - abs(q.x), hs.y - abs(q.y)));
    vec3 rc = vec3(0.13, 0.13, 0.16) * (0.85 + 0.3 * tt_noise(vWP.xz * 0.3));
    diffuseColor.rgb = mix(rc, wall * 0.8 * mix(vec3(1.), vec3(0.3, 0.28, 0.46), night), rim);
  } else {
    float W = an.x > 0.5 ? vSz.z : vSz.x;
    float u = (an.x > 0.5 ? vLP.z : vLP.x) + W * 0.5;
    float cols = max(1., floor(W / cw + 0.5)), cwa = W / cols;
    float fy = vWP.y - vTint.w;
    float U1 = u / cwa, V1 = fy / fh;
    float ci = floor(U1), fu = fract(U1), fi = floor(V1), fv = fract(V1);
    float top = vSz.y - vLP.y;
    // how many pixels a window is: far away (a few pixels) the windows blend into their average, so the
    // towers don't shimmer
    vec2 fw = max(fwidth(vec2(U1, V1)), vec2(1e-4));
    float far = smoothstep(0.2, 0.55, max(fw.x, fw.y)), wx = fw.x * 0.7, wy = fw.y * 0.7;
    bool glassy = style < 0.5 || abs(style - 7.) < 0.5;
    // window shape for each kind of building
    float mx = 0.2, my0 = 0.25, my1 = 0.8;
    if (glassy) { mx = 0.035; my0 = 0.07; my1 = 0.9; }
    else if (abs(style - 2.) < 0.5) { mx = 0.24; my0 = 0.3; my1 = 0.74; }
    else if (abs(style - 3.) < 0.5) { mx = 0.12; my0 = 0.22; my1 = 0.82; }
    else if (abs(style - 5.) < 0.5) { mx = 0.0; my0 = 0.36; my1 = 0.76; }
    // the street floor: shop windows and lobbies, bigger and more often lit
    float ground = 1. - step(1., fi);
    if (ground > 0.5 && abs(style - 4.) > 0.5) { mx = 0.06; my0 = 0.08; my1 = 0.86; }
    float win = ttBand(fu, mx, 1. - mx, wx) * ttBand(fv, my0, my1, wy), cov = (1. - 2. * mx) * (my1 - my0);
    if (abs(style - 4.) < 0.5) {
      // a warehouse: ribbed metal, a band of high windows, big doors
      wall *= 0.86 + 0.14 * sin(u * 12.566) * (1. - far);
      win = ttBand(fv, 0.62, 0.86, wy) * step(0.5, mod(ci, 2.)) * step(1., fi); cov = 0.12;
      if (fi < 0.5 && abs(mod(ci, 3.) - 1.) < 0.5 && fv < 0.82) wall = vec3(0.07, 0.07, 0.08);
    }
    if (abs(style - 6.) < 0.5) wall *= 0.72 + 0.28 * tt_noise(vec2(u * 0.6, fy * 0.08 + seed * 9.));
    win = mix(win, cov, far);
    // which rooms have their lights on (fewer by day; about a third at night)
    float h1 = tt_hash(vec2(ci * 1.37 + seed * 91.7, fi * 2.11 + seed * 17.3));
    float h2 = tt_hash(vec2(ci * 3.1 + seed * 7.7, fi * 1.7 + seed * 3.9));
    float litP = mix(0.05, 0.3, night) * (abs(style - 6.) < 0.5 ? 0.5 : 1.) + ground * mix(0.35, 0.55, night);
    float gate = clamp(1. - gl * 1.15, 0., 1.);
    float lit = step(h1, litP) * step(gl * 1.2, h2 + 0.05);
    vec3 lc = h2 < 0.55 ? vec3(1.0, 0.78, 0.5) : h2 < 0.8 ? vec3(0.78, 0.9, 1.0) : h2 < 0.92 ? vec3(1.0, 0.5, 0.85) : vec3(0.5, 1.0, 1.0);
    if (ground > 0.5) lc = mix(lc, vNeon * 0.6 + vec3(0.5), 0.35);
    // a room: brighter under its ceiling, some with a curtain drawn half across, each its own brightness
    float wy01 = clamp((fv - my0) / max(0.01, my1 - my0), 0., 1.);
    vec3 room = lc * (0.55 + 0.6 * wy01) * (0.6 + 0.6 * fract(h1 * 7.31));
    if (fract(h2 * 13.7) < 0.3) room *= mix(1., 0.45, smoothstep(0.55 - wx, 0.55 + wx, fract(h1 * 3.3) < 0.5 ? fu : 1. - fu));
    room = mix(room, vec3(0.92, 0.78, 0.7) * 0.75, far);
    lit = mix(lit, litP * gate * 0.75, far);
    // glass mirrors the sky by day; at night it is dark but for the city's glow
    vec3 V = normalize(vWP - cameraPosition), R = reflect(V, vON);
    float fres = 0.3 + 0.7 * pow(1. - abs(dot(V, vON)), 3.);
    vec3 skyR = mix(uFogCol * 1.05, uFogCol * vec3(0.55, 0.7, 1.15), clamp(R.y * 1.6, 0., 1.)) + uSunCol * pow(max(dot(R, uSunDir), 0.), 80.) * 0.6;
    vec3 glass = skyR * fres * (1. - night * 0.85) + vec3(0.35, 0.12, 0.4) * night * fres * 0.12;
    // (at night the walls fall back into the dark, so the windows and the neon carry the city)
    vec3 wallC = wall * (glassy ? 0.55 : 1.) * mix(vec3(1.), vec3(0.3, 0.28, 0.46), night);
    // a little panel line every floor
    wallC *= 1. - 0.12 * (1. - smoothstep(0.0, 0.03 + wy, fv)) * (1. - far);
    diffuseColor.rgb = mix(wallC, vec3(0.03, 0.035, 0.05), win);
    emi += (glass * (glassy ? 1. : 0.75) + room * lit * (0.3 + night * 0.62)) * win;
    // neon: along the roofline, up the corners of the spires, in bands on the neon blocks, the lab's green strips
    float has = step(0.05, dot(vNeon, vec3(1.)));
    float ft = max(fwidth(top), 1e-3);
    float band = ttBand(top, 0.5, 1.05, ft * 0.7) * has;
    if (abs(style - 7.) < 0.5) band = max(band, (1. - step(0.22, min(u, W - u))) * has);
    if (abs(style - 2.) < 0.5) band = max(band, step(fv, 0.05) * step(mod(fi, 4.), 0.5) * step(1., fi) * has);
    if (abs(style - 5.) < 0.5) band = max(band, step(0.1, fv) * step(fv, 0.14) * step(1., fi));
    if (abs(style - 3.) < 0.5) band = max(band, ground * step(0.88, fv) * has * 0.6);
    vec3 nc = abs(style - 5.) < 0.5 && dot(vNeon, vec3(1.)) < 0.05 ? vec3(0.4, 1.0, 0.45) : neon;
    emi += nc * band * neonK * 1.75;
  }
  totalEmissiveRadiance += emi;
}`;
export function buildingMat() {
  const o = { corr: 'inst', wrap: 0.45 };
  const m = worldMat(o);
  m.onBeforeCompile = (sh) => {
    patchWorld(sh, o);
    sh.vertexShader = BLD_VS + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BLD_VERT);
    sh.fragmentShader = BLD_FS + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + BLD_COL);
  };
  m.customProgramCacheKey = () => 'tt|citybld';
  return m;
}

// ---------- signs and screens (unlit: they are light) ----------
// per sign: aNeon = colour, aS = (seed, kind: 0 letters / 1 screen, flicker, unused)
const SIGN_VS = `attribute vec3 aNeon; attribute vec4 aS; varying vec3 vLP; flat varying vec3 vON; flat varying vec3 vSz; flat varying vec3 vNeon; flat varying vec4 vS; varying vec3 vWP2;`;
const SIGN_VERT = `
{ vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vSz = sz; vLP = position * sz; vON = normal; vNeon = aNeon; vS = aS;
  vec4 w = instanceMatrix * vec4(transformed, 1.); vWP2 = (modelMatrix * w).xyz; }`;
const SIGN_FS = `varying vec3 vLP; flat varying vec3 vON; flat varying vec3 vSz; flat varying vec3 vNeon; flat varying vec4 vS; varying vec3 vWP2;`;
const SIGN_COL = `
{
  vec3 c = vec3(0.025, 0.025, 0.035);
  float seed = vS.x;
  float gl = tt_corr(vWP2.xz);
  float flick = 1. - step(0.93 - vS.z * 0.25 - gl * 0.4, tt_noise(vec2(uTime * 9. + seed * 77., seed * 5.))) * 0.85;
  vec3 neon = mix(vNeon, vec3(0.62, 0.16, 1.0) * dot(vNeon, vec3(0.4)), gl);
  float k = (1.1 + uNight * 1.9) * flick;
  if (abs(vON.z) > 0.5) {
    vec2 uv = vec2(vLP.x / vSz.x + 0.5, vLP.y / vSz.y + 0.5);
    vec2 sz = vSz.xy;
    float edge = min(min(uv.x, 1. - uv.x) * sz.x, min(uv.y, 1. - uv.y) * sz.y);
    float frame = 1. - step(0.12, edge);
    float lit = 0.;
    if (vS.y < 0.5) {
      // letters: a column of them on a tall sign, a row on a wide one
      float tall = step(sz.x, sz.y);
      vec2 n = tall > 0.5 ? vec2(1., max(1., floor(sz.y / (sz.x * 0.95)))) : vec2(max(1., floor(sz.x / (sz.y * 0.75))), 1.);
      vec2 cell = floor(uv * n), q = fract(uv * n);
      vec2 g = (q - vec2(0.2, 0.16)) / vec2(0.6, 0.68);
      if (g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1.) {
        vec2 dt = floor(g * vec2(3., 5.));
        lit = step(0.45, tt_hash(cell * 7.13 + dt * vec2(1.31, 2.77) + seed * 13.1));
      }
      c += neon * (lit * k * 1.6 + frame * k * 0.9);
    } else {
      // a screen: colours sliding past, a pulsing shape, scan lines
      float t = uTime * 0.25 + seed * 9.;
      vec3 a = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + uv.y * 0.6 + t));
      vec3 b = mix(neon, a, 0.55);
      float blob = 1. - smoothstep(0.18, 0.2 + 0.03 * sin(uTime * 3. + seed), length((uv - 0.5) * vec2(sz.x / sz.y, 1.)));
      vec3 sc = b * (0.55 + 0.45 * step(0.5, fract(uv.y * sz.y * 2.5))) + vec3(1.) * blob * 0.6;
      c += sc * k * 0.8 + neon * frame * k;
    }
  }
  diffuseColor.rgb = c;
}`;
export function signMat() {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader = SIGN_VS + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SIGN_VERT);
    let fs = GLSL_COMMON + SIGN_FS + '\n' + sh.fragmentShader;
    fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + SIGN_COL);
    sh.fragmentShader = fs.replace('#include <opaque_fragment>', 'outgoingLight = tt_fog(outgoingLight, vWP2);\n#include <opaque_fragment>').replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => 'tt|citysign';
  return m;
}

// ---------- soft pools of light on the ground under street lamps (only at night) ----------
export function lampPoolMat() {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader = 'varying vec2 vUv2;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUv2 = uv;');
    sh.fragmentShader = 'uniform float uNight; varying vec2 vUv2;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float d = length(vUv2 - 0.5) * 2.; float k = pow(max(0., 1. - d), 2.2) * uNight * 0.55;
        diffuseColor.rgb *= k; diffuseColor.a = 1.; }`);
  };
  m.customProgramCacheKey = () => 'tt|lamppool';
  return m;
}

// a glow that is only faint by day and bright at night (lamps, lit signs on the streets)
export function nightGlowMat(color, o = {}) {
  const m = glowMat(color, o), day = (o.day ?? 0.15).toFixed(3), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= mix(${day}, 1., uNight);`);
  };
  m.customProgramCacheKey = () => 'tt|nightglow|' + day;
  return m;
}
