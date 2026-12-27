// The flat, glowing shapes. Each function makes one pool: one shape, one shader, any number of copies.
import * as THREE from 'three';
import { Pool, flat, build, dice, hull } from './pool.js';

const V4 = (...n) => Object.fromEntries(n.map(k => ['i' + k, 4])), ATT = n => `attribute vec4 ${n.map(k => 'i' + k).join(', ')};\n`, L = s => [...s];
const PLAIN = 'flat varying vec4 vC; void main() { gl_FragColor = vC; }';

// ---------------------------------------------------------------------------------------------------------------- the arc of a swing
// A place, birth | B life, look, reach, width | C yaw, pitch, tilt, seed | D from, to, sweep time, flicker | E colour | F core | G deep colour, alpha
// H teeth: size, how many, lean, core width | I outer teeth: size, how many, lean, where the deep colour starts
export function slash(fx) {
  const n = 24, rows = [-.7, -.02, .34, .78, 1.5], r = dice(3), us = rows.map(() => Array.from({ length: n + 1 }, (_, i) => i && i < n ? (i + (r() - .5) * .5) / n : i / n));
  const geo = build({ position: 3 }, a => { for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const p = (x, y) => [us[j + y][i + x], rows[j + y]], q = (i + j) % 2 ? [[p(0, 0), p(1, 0), p(1, 1)], [p(0, 0), p(1, 1), p(0, 1)]] : [[p(0, 0), p(1, 0), p(0, 1)], [p(1, 0), p(1, 1), p(0, 1)]]; for (const t of q) { const f = r(); for (const v of t) a.position.push(...v, f); } } });
  return new Pool(fx, 64, V4(...L('ABCDEFGHI')), geo, flat(fx, ATT(L('ABCDEFGHI')) + `
varying vec3 vP; varying float vT; flat varying vec4 vA, vB, vE, vF, vG, vH, vI;
void main() {
  float t = uT - iA.w; if (t < 0. || t >= iB.x) { GONE; return; }
  float u = position.x, v = position.y, a = mix(iD.x, iD.y, u), r = iB.z - v * iB.w;
  vec3 p = vec3(sin(a) * r, (.16 - .42 * max(v, 0.) + (v > .3 && v < .4 ? .08 : 0.)) * iB.w, cos(a) * r);
  p.xy = rot(iC.z) * p.xy; p.zy = rot(iC.y) * p.zy; p.zx = rot(iC.x) * p.zx;
  float al = abs(iD.y - iD.x) * iB.z / iB.w; vP = vec3(u * al, v, u); vT = position.z; vA = vec4(t, iB.x, iC.w, al); vB = vec4(iD.z, iB.y, iD.w, 0.); vE = iE; vF = iF; vG = iG; vH = iH; vI = iI;
  gl_Position = pull(viewMatrix * vec4(p + iA.xyz, 1.), .3);
}`, `
varying vec3 vP; varying float vT; flat varying vec4 vA, vB, vE, vF, vG, vH, vI;
void main() {
  float t = vA.x, sd = vA.z, al = vA.w, u = vP.z, v = vP.y, s = vP.x, e = clamp((t - vB.x * .8) / (vA.y - vB.x * .8), 0., 1.), H = outq((t + .02) / vB.x), Q = .82 * pow(e, 1.4);
  float p = clamp((u - Q) / max(H - Q, .001), 0., 1.), hd = max(0., (H - u) * al), W = pow(p, .55) * min(1., hd / .8), el = clamp(e * 1.8 - p * .8, 0., 1.), tone = .86 + .28 * vT, d, k = vG.w; vec3 col;
  if (vB.y > 5.5 || (vB.y > .5 && vB.y < 1.5)) {                      // several ribbons: wind (1) and spirit (6)
    bool sp = vB.y > 5.; float g = -9., b = -9., f = -9., wide = sp ? .25 : .15, join = sp ? .95 : .15;
    for (int i = 0; i < 4; i++) { float n = float(i), q0 = Q + (H - Q) * (sp ? .3 : .45) * rnd(n, sd), q1 = H - .1 * n * (H - Q) * (1. - join), q = clamp((u - q0) / max(q1 - q0, .001), 0., 1.), th = wide * (1.25 - .55 * rnd(n, sd + 4.)) * pow(q, .8) * min(1., max(0., q1 - u) * al / 1.3) * (1. - e * e);
      float c = mix(.08 + .3 * n, .36 + .07 * n, join * q * q) + (sp ? .13 : .06) * sin(s * (sp ? 2.6 : 1.4) + n * 2.3 - t * 14.) * (1. - q), dd = th - abs(v - c); g = max(g, dd); b = max(b, th * .4 - abs(v - c + th * .35)); f = max(f, th * .55 - abs(v - c - th * .6)); }
    d = g; col = mix(mix(vE.rgb * tone, vG.rgb, on(f)), vF.rgb, on(b));
  } else if (vB.y > 3.5 && vB.y < 4.5) {                             // moon: one clean crescent and its echo
    float q = clamp((u - Q * .5) / max(H - Q, .001), 0., 1.), w = pow(max(0., sin(q * 3.1416)), .8) * (1. - e * e) * min(1., hd * 1.4), l = .04 * w - abs(v + .22), I = w * .95; d = max(min(I - v, v + .001), l);
    col = mix(mix(vE.rgb, vG.rgb, on(v - I * .62)), vF.rgb, on(I * .36 - v)) * tone;
  } else {
    float a = s + v * vH.z - t * vB.z, z1 = zig(a * vH.y, sd), z2 = zig(a * vH.y * 2.3 + 4., sd + 1.), tr = zig((s + v * vH.z * .5) * 1.4, sd + 3.);
    float I = W * (1. - .45 * e) * (1. + vH.x * (z1 + .35 * z2 - .6)) - el * mix(.05, 1.3, tr), O = vI.x * min(1., W * 1.6) * pow(zig(s * vI.y + v * vI.z, sd + 5.), 1.4) * (1. - el) - el * el * .1; d = min(I - v, v + O);
    float c = min(I * vH.w - .1 * W * zig(s * 2.6, sd + 9.) - v, v + O * .35), m = min(I * (vH.w + .2) - .15 * W * zig(s * 2.1, sd + 13.) - v, v + O * .7), g = v - I * vI.w + .22 * W * zig(s * 1.9, sd + 11.);
    col = mix(vE.rgb, vG.rgb, on(g)) * tone; col = mix(col, mix(vE.rgb, vF.rgb, .42) * tone, on(m)); col = mix(col, vF.rgb, on(c));
    if (vB.y > 1.5 && vB.y < 2.5) { col = mix(vG.rgb, vE.rgb, on(.11 - d + .07 * z2)); col = mix(col, vF.rgb, on(.05 - d) * step(v, .25)); }      // void: a hole with a burning edge
    if (vB.y > 2.5 && vB.y < 3.5) {                                 // ice: cut into pieces that come apart
      vec2 q = vec2(s * 1.9 + v * 1.1, v * 2.1 + .3), f = fract(q); float up = step(1., f.x + f.y), n = floor(q.x) * 7. + floor(q.y) * 131. + up * 17., g2 = mix(min(min(f.x, f.y), (1. - f.x - f.y) * .7), min(min(1. - f.x, 1. - f.y), (f.x + f.y - 1.) * .7), up), r = rnd(n, sd) + .35 - v * .45;
      col = r > .85 ? vF.rgb * .85 : r > .52 ? mix(vE.rgb, vF.rgb, .4) : r > .26 ? vE.rgb : vG.rgb; col = mix(col, vF.rgb, on(.06 - d)); d = min(d, (g2 - .5 * el * (.4 + rnd(n, sd + 2.))) * .5 + .02 * (1. - step(.001, el)));
    }
  }
  gl_FragColor = vec4(col, on(d) * k);
}`), 10);
}

// ---------------------------------------------------------------------------------------------------------------- the star of an impact
// A place, birth | B life, size, seed, roll | C colour, how many points | D core, core size | E short points, width, twist, when it opens | F direction, stretch
export function star(fx) {
  const geo = build({ position: 3 }, a => { for (let l = 0; l < 2; l++) for (let k = 0; k < 20; k++) for (const t of [[0, 1, 3, 0], [0, 3, 2, .3]]) for (let i = 0; i < 3; i++) a.position.push(k, t[i], l + t[3]); });
  return new Pool(fx, 128, V4(...L('ABCDEF')), geo, flat(fx, ATT(L('ABCDEF')) + `
flat varying vec4 vC;
void main() {
  float t = uT - iA.w, x = t / iB.x, k = position.x, c = position.y; if (t < 0. || x >= 1. || k >= iC.w) { GONE; return; }
  float l = floor(position.z), sd = iB.z, a = (k + (rnd(k, sd) - .5) * .5) / iC.w * TAU + iB.w, len = iB.y * (mod(k, 2.) > .5 ? iE.x * mix(.6, 1., rnd(k, sd + 1.)) : mix(.76, 1., rnd(k, sd + 2.)));
  vec2 vd = (viewMatrix * vec4(iF.xyz, 0.)).xy, dr = vec2(sin(a), cos(a)); float m = length(vd); if (m > .05) len *= 1. + iF.w * m * (1.5 * pow(abs(dot(dr, vd / m)), 5.) - .35);
  float ho = clamp((x - iE.w) / (1. - iE.w), 0., 1.), grow = .76 + .28 * outq(x / .3) + .12 * x; if (l > .5) { len *= iD.w; ho = min(1., ho * 1.5); }
  float tip = len * grow, base = tip * ho * .94, hw = len * iE.y * (1. - ho * .8) * (l > .5 ? 1.1 : 1.), r = c < .5 ? base : c < 2.5 ? mix(base, tip, .3) : tip; vec2 q = dr * r;
  if (c > .5 && c < 2.5) q += vec2(dr.y, -dr.x) * hw * (c < 1.5 ? -1. : 1.); if (c > 2.5) q = rot(iE.z) * q;
  vec4 mv = viewMatrix * vec4(iA.xyz, 1.); mv.xy += q; gl_Position = pull(mv, .7);
  vC = vec4(l > .5 ? iD.rgb : iC.rgb * (fract(position.z) > .1 ? .72 : 1.05), 1.);
}`, PLAIN), 14);
}

// ---------------------------------------------------------------------------------------------------------------- sparks: glowing slivers
// A place, birth | B velocity, life | C colour, width | D core, length | E gravity, drag, way (0 streak, 1 ember, 2 inwards, 3 glint, 4 drop), seed
export function spark(fx) {
  const geo = build({ position: 3 }, a => { for (let l = 0; l < 2; l++) for (const t of [[0, 1, 3, 0], [0, 3, 2, .3]]) for (let i = 0; i < 3; i++) a.position.push(t[i], 0, l + t[3]); });
  return new Pool(fx, 1600, V4(...L('ABCDE')), geo, flat(fx, ATT(L('ABCDE')) + `
flat varying vec4 vC;
void main() {
  float t = uT - iA.w, x = t / iB.w, w = iE.z; if (t < 0. || x >= 1.) { GONE; return; }
  float c = position.x, l = floor(position.z), f = exp(-iE.y * t), tw = iE.w; vec3 p = iA.xyz + iB.xyz * (1. - f) / iE.y, v = iB.xyz * f, dir; p.y -= .5 * iE.x * t * t; v.y -= iE.x * t; float len = iD.w, wd = iC.w;
  if (w < .5) { len *= (.25 + .75 * f) * (1. - x * x); wd *= 1. - x; }
  else if (w < 1.5) { p += vec3(sin(t * 5. + tw), 0., cos(t * 4.3 + tw)) * .12 * x; v = vec3(sin(t * 7. + tw) * .5, 1., cos(t * 6. + tw) * .5); float s = 1. - x * x; len *= s; wd *= s * (.45 + .55 * abs(sin(t * 9. + tw))); }
  else if (w < 2.5) { p = iA.xyz + iB.xyz * iB.w * (1. - x) * (1. - x); v = iB.xyz; len *= .3 + x * (1. - x) * 3.; wd *= 1. - x; }
  else if (w < 3.5) { p = iA.xyz + iB.xyz * t; float s = sin(3.1416 * pow(x, .6)); len *= s; wd *= s; }
  else { float s = 1. - x * x * x; len *= .5 * s + .09 * length(v) * s; wd *= s; }
  float g = gnd(p.xz) + .04; if (p.y < g) { p.y = g + (g - p.y) * .3; v.y = abs(v.y) * .3; }
  vec3 mv = (viewMatrix * vec4(p, 1.)).xyz, d = (viewMatrix * vec4(v, 0.)).xyz; if (w > 2.5 && w < 3.5) d = vec3(sin(tw), cos(tw), 0.);
  d = length(d) > 1e-4 ? normalize(d) : vec3(0., 1., 0.); vec3 s = normalize(cross(d, mv) + 1e-5); if (l > .5) { len *= .62; wd *= .55; }
  mv += d * (c < .5 ? -.62 : c < 2.5 ? .05 : .38) * len; if (c > .5 && c < 2.5) mv += s * wd * (c < 1.5 ? 1. : -1.);
  gl_Position = pull(vec4(mv, 1.), .35); vC = vec4(l > .5 ? iD.rgb : iC.rgb * (fract(position.z) > .1 ? .74 : 1.05), 1.);
}`, PLAIN), 13);
}

// ---------------------------------------------------------------------------------------------------------------- a jagged ridge: closed to a ring, or a wall that runs forward
// A place, birth | B life, wall?, reach, thickness (wall: width) | C yaw, height, seed, how many corners | D colour, flicker | E crest colour, flat? | F foot colour, first radius (wall: seconds to run)
export function ridge(fx) {
  const geo = build({ position: 3 }, a => { for (let i = 0; i < 64; i++) for (let j = 0; j < 4; j++) for (const t of (i + j) % 2 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) a.position.push(i + t[0], j + t[1], j); });
  return new Pool(fx, 40, V4(...L('ABCDEF')), geo, flat(fx, ATT(L('ABCDEF')) + `
flat varying vec4 vC; varying vec3 vW;
void main() {
  float t = uT - iA.w, x = t / iB.x, n = iC.w, i = min(position.x, n), row = position.y, sd = iC.z; if (t < 0. || x >= 1. || position.x > n + 1.) { GONE; return; }
  bool wall = iB.y > .5; float j = wall ? i : mod(i, n), odd = mod(i, 2.), alt = odd * 2. - 1., fl = iD.w * (rnd(j, floor(t * 13.) + sd) - .5), k = (odd > .5 ? .72 + .45 * rnd(j, sd) + fl : .3 + .22 * rnd(j, sd) + fl * .4) * iC.y, th, z, off; vec2 q;
  if (wall) { float s = i / n * 2. - 1., run = iF.w; th = .62 * iC.y; float up = back(min(1., .45 + t / .12)) * (1. - smoothstep(run, iB.x, t)); k *= up * (1. - .75 * pow(abs(s), 3.)); z = iB.z * min(1., t / run) - s * s * iB.w * .16; }
  else { float g = 1. - x; k *= pow(g, 1.3); th = iB.w * pow(g, .75); z = iF.w + (iB.z - iF.w) * (1. - g * g * g); }
  float y = row < .5 ? 0. : row < 1.5 ? k * (.33 + .13 * alt) : row < 2.5 ? k * (.66 + .1 * alt) : row < 3.5 ? k : 0.;
  off = th * (row < .5 ? .5 + .22 * alt : row < 1.5 ? .34 : row < 2.5 ? .2 : row < 3.5 ? (wall ? .3 + .3 * odd : .14) : -.5);
  if (wall) { q = rot(-iC.x) * vec2((i / n - .5) * iB.w + (rnd(j, sd + 5.) - .5) * iB.w / n, z + off); q = vec2(q.x, q.y); }
  else { float a = (i + (rnd(j, sd + 5.) - .5) * .5) / n * TAU; q = vec2(sin(a), cos(a)) * max(0., z + off); }
  q += iA.xz; float base = iE.w > .5 ? iA.y : gnd(q); vec3 w = vec3(q.x, base + .04 + y, q.y); vW = w; vec3 c = position.z < .5 ? iF.rgb : position.z < 1.5 ? iD.rgb : position.z < 2.5 ? iE.rgb : mix(iF.rgb, iD.rgb, .5) * .75;
  vC = vec4(c, 1.); gl_Position = pull(viewMatrix * vec4(w, 1.), .12);
}`, 'flat varying vec4 vC; varying vec3 vW; void main() { gl_FragColor = vec4(vC.rgb * mix(1., lit(vW), .85), vC.a); }', { depthWrite: true, transparent: false }), 3);
}

// ---------------------------------------------------------------------------------------------------------------- jagged lines: lightning in the air and cracks in the ground
const JOINT = `
vec3 joint(float j, float s, vec3 a, vec3 b, float n, float jag, float flat_) {
  vec3 d = b - a; float l = length(d) + 1e-4, k = j / n; vec3 z = d / l, x = normalize(cross(z, abs(z.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(z, x); float e = min(1., 3.5 * min(k, 1. - k + flat_)), alt = mod(j, 2.) * 2. - 1.;
  return a + d * (k + (rnd(j, s + 5.) - .5) * .6 / n * e) + (x * alt * (.25 + .9 * rnd(j, s)) + y * (rnd(j, s + 3.) - .5) * 1.4 * (1. - flat_)) * jag * l / n * e;
}
vec3 way(float j, float s, float f, vec3 a, vec3 b, float n, float jag, float fl, float side) {      // f > 0: a branch that leaves the main line at corner f
  if (f < .5) return joint(j, s, a, b, n, jag, fl);
  vec3 o = joint(f, s, a, b, 14., jag, fl), d = b - a; float l = length(d); vec3 x = normalize(cross(d, abs(d.y) > .9 * l ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(d / l, x), e = normalize(d / l * (.55 + .4 * rnd(f, s + 21.)) + x * side * (.5 + .5 * rnd(f, s + 22.)) + y * (rnd(f, s + 23.) - .5) * (1. - fl) * 1.4);
  return joint(j, s + f * 31., o, o + e * l * (.16 + .2 * rnd(f, s + 24.)), n, jag * .8, fl);
}`;
// A from, birth | B to, life | C colour, width | D core, jag | E seed, corners, branch at, side
export function bolt(fx) {
  const geo = build({ position: 3 }, a => { for (let l = 0; l < 2; l++) for (let i = 0; i < 14; i++) for (const t of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) a.position.push(i + t[0] * .5, t[1], l); });
  return new Pool(fx, 160, V4(...L('ABCDE')), geo, flat(fx, ATT(L('ABCDE')) + JOINT + `
flat varying vec4 vC;
void main() {
  float t = uT - iA.w, x = t / iB.w, n = iE.y, i = floor(position.x), en = fract(position.x) * 2., l = position.z; if (t < 0. || x >= 1. || i >= n) { GONE; return; }
  float s = iE.x + floor(min(x, .7) * iB.w * 22.) * 17., j = i + en; vec3 a = iA.xyz, b = iB.xyz, p = way(j, s, iE.z, a, b, n, iD.w, 0., iE.w), o = way(i + 1. - en, s, iE.z, a, b, n, iD.w, 0., iE.w), q = way(en > .5 ? min(j + 1., n) : max(j - 1., 0.), s, iE.z, a, b, n, iD.w, 0., iE.w);
  vec3 vp = (viewMatrix * vec4(p, 1.)).xyz, vo = (viewMatrix * vec4(o, 1.)).xyz, vq = (viewMatrix * vec4(q, 1.)).xyz; vec2 d1 = normalize((en > .5 ? vp - vo : vo - vp).xy + 1e-5), d2 = (en > .5 ? vq - vp : vp - vq).xy; d2 = length(d2) > 1e-3 ? normalize(d2) : d1;
  vec2 m = normalize(d1 + d2 + 1e-4), nr = vec2(-m.y, m.x); float mi = min(2.2, 1. / max(.45, dot(nr, vec2(-d1.y, d1.x)))), k = j / n, w = iC.w * (iE.z > .5 ? .62 * (1. - k) : 1. - .35 * k) * (.75 + .5 * rnd(j, s + 9.)) * (x < .12 ? 1.35 : 1.) * (1. - smoothstep(.45, 1., x) * .92);
  vec3 c = vp; if (x > .7) c = mix(vp, (vp + vo) * .5, (x - .7) * 2.6 * rnd(i, s + 2.)); c.xy += nr * mi * position.y * w * (l > .5 ? .42 : 1.); gl_Position = pull(vec4(c, 1.), .4); vC = vec4(l > .5 ? iD.rgb : iC.rgb, 1.);
}`, PLAIN), 15);
}
// A from, birth | B to, life | C dark colour, width | D glow colour, jag | E seed, corners, branch at, side | F seconds to grow, glow?, delay of the branch, 0
export function crack(fx) {
  const geo = build({ position: 3 }, a => { for (const [z, l, r] of [[0, -1.7, -1], [1, -1, 0], [2, 0, 1], [3, 1, 1.7], [4, -.36, .36]]) for (let i = 0; i < 14; i++) for (const t of [[0, l], [1, l], [1, r], [0, l], [1, r], [0, r]]) a.position.push(i + t[0] * .5, t[1], z); });
  return new Pool(fx, 96, V4(...L('ABCDEF')), geo, flat(fx, ATT(L('ABCDEF')) + JOINT + `
flat varying vec4 vC;
void main() {
  float t = uT - iA.w - iF.z, x = t / iB.w, n = iE.y, i = floor(position.x), en = fract(position.x) * 2., z = position.z; if (t < 0. || x >= 1. || i >= n || (z > 3.5 && iF.y < .5)) { GONE; return; }
  float s = iE.x, g = outq((t + .02) / iF.x) * n, j = i + en; if (i > g) { GONE; return; } vec3 a = iA.xyz, b = iB.xyz, p = way(j, s, iE.z, a, b, n, iD.w, 1., iE.w), o = way(i + 1. - en, s, iE.z, a, b, n, iD.w, 1., iE.w), q = way(en > .5 ? min(j + 1., n) : max(j - 1., 0.), s, iE.z, a, b, n, iD.w, 1., iE.w);
  if (j > g) { p = mix(o, p, clamp(g - i, 0., 1.)); j = g; } vec2 d1 = normalize((en > .5 ? p - o : o - p).xz + 1e-5), d2 = (en > .5 ? q - p : p - q).xz; d2 = length(d2) > 1e-3 ? normalize(d2) : d1; vec2 m = normalize(d1 + d2 + 1e-4), nr = vec2(m.y, -m.x);
  float mi = min(1.8, 1. / max(.55, dot(nr, vec2(d1.y, -d1.x)))), k = j / n, sh = 1. - smoothstep(.72, 1., x), w = iC.w * (iE.z > .5 ? .6 : 1.) * pow(max(0., min(1., (g - j) / 3.) * (1. - k * .75)), .7) * (.6 + .8 * rnd(j, s + 9.)) * sh; if (iE.z < .5 && j < .5) w *= .5;
  if (z > 3.5) w *= 1. - smoothstep(.3, .8, x); p.xz += nr * mi * position.y * w; p.y = gnd(p.xz) + .05; gl_Position = pull(viewMatrix * vec4(p, 1.), .15);
  vC = z < .5 ? vec4(1., 1., 1., .28) : z < 1.5 ? vec4(iC.rgb, .97) : z < 2.5 ? vec4(iC.rgb * .45, .97) : z < 3.5 ? vec4(0., 0., .04, .22) : vec4(iD.rgb * (t < iF.x + .1 ? 1.5 : 1.), 1.);
}`, PLAIN), 1);
}

// ---------------------------------------------------------------------------------------------------------------- columns of light and beams
// A foot, birth | B axis, end | C colour, radius | D core, beam? | E seed, seconds to grow, seconds to go, alpha of the shell
export function column(fx) {
  const geo = build({ position: 3, aI: 1 }, a => {
    for (let s = 0; s < 6; s++) for (let r = 0; r < 4; r++) for (const t of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { a.position.push(s + t[0], r + t[1], 0); a.aI.push(s); }
    for (let s = 0; s < 9; s++) for (let r = 0; r < 4; r++) for (const t of (s + r) % 2 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { a.position.push(s + t[0], r + t[1], 1); a.aI.push(s); }
    for (let s = 0; s < 14; s++) for (const c of [0, 1, 3, 0, 3, 2]) { a.position.push(s, c, 2); a.aI.push(s); }
  });
  return new Pool(fx, 40, V4(...L('ABCDE')), geo, flat(fx, ATT(L('ABCDE')) + `
attribute float aI; flat varying vec4 vC;
void main() {
  float t = uT - iA.w, rest = iB.w - uT, sd = iE.x, part = position.z, s = position.x, id = aI, row = position.y; if (t < 0. || rest <= 0.) { GONE; return; }
  float l = length(iB.xyz) + 1e-4, up = outq((t + .02) / iE.y), go = 1. - clamp(rest / iE.z, 0., 1.), beam = iD.w, wide = back(min(1., (t + .03) / (iE.y * 1.6))) * iC.w; vec3 z = iB.xyz / l, x = normalize(cross(z, abs(z.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(z, x), p; vec3 c;
  float fl = floor(t * 18.);
  if (part < .5) { float a = s / 6. * TAU + sd, k = row / 4.; float r = wide * .46 * (1. - go) * (1. + .22 * (rnd(mod(s, 6.) + row * 7., fl) - .5)) * (beam > .5 ? min(1., min(k, 1. - k) * 9. + .35) : 1.); p = z * k * l * up + (x * sin(a) + y * cos(a)) * r; c = iD.rgb * (mod(id, 2.) > .5 ? .86 : 1.); vC = vec4(c, 1.); }
  else if (part < 1.5) { float g = .12 + go * .8, sa = id + .5 + (s - id - .5) * (1. - g), a = sa / 9. * TAU + sd + t * (beam > .5 ? 5. : 1.6), k = row / 4., top = rnd(id, sd) * .3 + (mod(s, 2.) > .5 ? .12 : 0.); float r = wide * (.86 + .3 * rnd(mod(s, 9.) + row * 13., sd) + go * .35);
    k = beam > .5 ? k : k * (1. - top * (.4 + go)) + go * .25 * rnd(id, sd + 3.); p = z * min(k, 1.) * l * up + (x * sin(a) + y * cos(a)) * r; vC = vec4(iC.rgb * (.7 + .5 * rnd(id + row * 0., sd + 5.)), iE.w * (1. - go * .5)); }
  else { float f = rnd(s, sd + 7.), cy = fract(f + t * (beam > .5 ? 2.4 : 1.3)), a = (s + rnd(s, sd)) / 14. * TAU, r = iC.w * (1.15 + .5 * rnd(s, sd + 2.)), h = (.12 + .16 * f) * (beam > .5 ? min(l, 6.) * .3 : l), w = iC.w * .085 * sin(3.1416 * cy) * (1. - go); vec3 o = (x * sin(a) + y * cos(a)) * r, q = x * cos(a) - y * sin(a);
    p = o + z * (cy * l * .92 * up + (row < .5 ? -h * .6 : row > 2.5 ? h * .4 : 0.)) + q * (row > .5 && row < 2.5 ? (row < 1.5 ? -w : w) : 0.); vC = vec4(mix(iC.rgb, iD.rgb, f), 1.); }
  gl_Position = pull(viewMatrix * vec4(p + iA.xyz, 1.), .2);
}`, PLAIN), 9);
}

// ---------------------------------------------------------------------------------------------------------------- things that stay: fire, whirlwind, orb, aura. All with the same numbers:
// A place, birth | B radius, height, end, seed | C colour, speed | D core, extra
const LIVE = ATT(L('ABCD')) + `flat varying vec4 vC; varying vec3 vW;
`, LIVE_IN = `float t = uT - iA.w, rest = iB.z - uT, sd = iB.w; if (t < 0. || rest <= 0.) { GONE; return; } float in_ = back(min(1., (t + .03) / .22)), go = clamp(rest / .28, 0., 1.), R = iB.x, H = iB.y; vec3 p;
`, SHADE = 'flat varying vec4 vC; varying vec3 vW; void main() { gl_FragColor = vec4(vC.rgb * mix(1., lit(vW), .6), vC.a); }';
const live = (fx, cap, geo, body, order, o) => new Pool(fx, cap, V4(...L('ABCD')), geo, flat(fx, LIVE + 'attribute vec2 aZ;\nvoid main() {' + LIVE_IN + body + ' vW = p + iA.xyz; gl_Position = pull(viewMatrix * vec4(vW, 1.), .15); }', SHADE, o), order);

export function flame(fx) {
  // nine tongues with five sides; x corner, y row, z tongue; aZ zone and tone
  const r = dice(8), geo = build({ position: 3, aZ: 2 }, a => { for (let k = 0; k < 9; k++) for (let y = 0; y < 3; y++) for (let s = 0; s < 5; s++) for (const t of y === 2 ? [[[0, 0], [1, 0], [0, 1]]] : [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) { const f = r(); for (const v of t) { a.position.push(s + v[0], y + v[1], k); a.aZ.push(y, f); } } });
  return live(fx, 64, geo, `
  float k = position.z, n1 = rnd(k, sd), n2 = rnd(k, sd + 3.), fr = k > 5.5 ? 1. : 0., row = position.y, a = position.x / 5. * TAU + n1 * 6.3, odd = mod(mod(position.x, 5.), 2.) * 2. - 1.;
  float tm = t * (2.2 + n1 * 1.4) * iC.w + n2 * 9., cy = fract(tm * .45), h = H * (k < .5 ? 1. : .45 + .4 * n2) * (.8 + .3 * sin(tm * 3.1) * sin(tm * 1.7 + 2.)), w = R * (k < .5 ? .62 : .3 + .16 * n1), da = (k + n2 * .5) / 5. * TAU;
  float yy = row < .5 ? 0. : row < 1.5 ? .26 + .07 * odd : row < 2.5 ? .56 + .08 * odd : 1., rr = row < .5 ? .62 : row < 1.5 ? 1. : row < 2.5 ? .58 : 0.; vec2 c = k < .5 ? vec2(0.) : vec2(sin(da), cos(da)) * R * .58;
  if (fr > .5) { float s = sin(3.1416 * cy); h = H * .3 * s; w = R * .2 * s; p = vec3(c.x * .8, H * (.45 + .85 * cy), c.y * .8); } else p = vec3(c.x, 0., c.y);
  h *= in_ * go; w *= mix(.5, 1., go) * min(in_, 1.); p.x += sin(a) * w * rr + sin(tm * 2.3 + yy * 2.) * R * .28 * yy * yy; p.z += cos(a) * w * rr + cos(tm * 1.9 + yy * 2.) * R * .22 * yy * yy; p.y += yy * h;
  vec3 deep = iC.rgb * vec3(.85, .34, .4); vC = vec4((aZ.x < .5 ? iD.rgb : aZ.x < 1.5 ? iC.rgb * 1.15 : fr > .5 ? iC.rgb : deep) * (.92 + .16 * aZ.y), 1.);`, 5, { transparent: false, depthWrite: true });
}

export function swirl(fx) {
  // six ribbons that climb and turn, and a dozen chips that fly round; x along, y across, z ribbon
  const geo = build({ position: 3, aZ: 2 }, a => {
    for (let k = 0; k < 7; k++) for (let i = 0; i < 16; i++) for (const [z, l, r] of [[0, -1, .15], [1, .15, 1]]) for (const t of [[0, l], [1, l], [1, r], [0, l], [1, r], [0, r]]) { a.position.push(i + t[0], t[1], k); a.aZ.push(z, (i * 7 + k * 3) % 5 / 5); }
    for (let k = 0; k < 12; k++) for (const c of [0, 1, 2]) { a.position.push(c, 0, 20 + k); a.aZ.push(2, k / 12); }
  });
  return live(fx, 24, geo, `
  float k = position.z, alpha = iD.w * min(1., t * 9.) * go;
  if (k < 19.) { float cy = fract(k / 7. + t * .32 * iC.w), y = cy * H, u = position.x / 16., r = R * (.3 + .7 * pow(cy, .75)) * (1. + .12 * sin(t * 5. + k)), a = u * (3.6 + 1.2 * rnd(k, sd)) + t * iC.w * (8.5 - 3. * cy) + rnd(k, sd) * 6.3, th = H * .075 * pow(u, .6) * min(1., (1. - u) * 6.) * sin(3.1416 * min(1., cy * 1.08)) * 2.;
    p = vec3(sin(a) * r, y + u * H * .1, cos(a) * r); p.y += position.y * th; p.xz *= 1. + position.y * .05; p.xz += vec2(sin(t * 3. + y), cos(t * 2.6 + y)) * R * .1 * cy; vC = vec4(aZ.x > .5 ? iD.rgb : iC.rgb * (.8 + .3 * aZ.y), alpha); }
  else { k -= 20.; float cy = fract(rnd(k, sd) + t * .5 * iC.w), r = R * (.5 + .7 * cy), a = rnd(k, sd + 2.) * 6.3 + t * iC.w * 7., s = R * .11 * (.6 + rnd(k, sd + 3.)) * sin(3.1416 * cy), c = position.x * 2.1 + t * 11. + k; p = vec3(sin(a) * r, cy * H, cos(a) * r) + vec3(sin(c), cos(c * 1.3), cos(c)) * s; vC = vec4(iD.rgb * .85, alpha); }`, 8);
}

export function orb(fx) {
  const r = dice(21), pts = Array.from({ length: 11 }, (_, i) => { const y = 1 - (i + .5) / 11 * 2, q = Math.sqrt(1 - y * y), a = i * 2.4 + r() * .5; return new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(.9 + r() * .2); }), H = hull(pts);
  const geo = build({ position: 3, aZ: 2 }, a => { for (const t of H) for (let k = 0; k < 3; k++) { a.position.push(...t[k].toArray()); a.aZ.push(0, t[4]); } H.forEach((t, i) => { const m = t[0].clone().add(t[1]).add(t[2]).divideScalar(3); for (let k = 0; k < 3; k++) { a.position.push(...t[k].clone().lerp(m, .16).toArray()); a.aZ.push(1 + i % 3, t[4]); } }); for (let i = 0; i < 5; i++) for (const c of [0, 1, 3, 0, 3, 2]) { a.position.push(c, i, 0); a.aZ.push(5, i / 5); } });
  return live(fx, 64, geo, `
  float z = aZ.x, s = R * in_ * go; vec3 q = position;
  if (z < .5) { q.xy = rot(-t * 2.1 * iC.w) * q.xy; q.xz = rot(t * 3. * iC.w) * q.xz; p = q * s * .66 * (1. + .07 * sin(t * 19.)); vC = vec4(iD.rgb * (.86 + .28 * aZ.y), 1.); }
  else if (z < 4.) { float o = 1. + .1 * sin(t * 6. + z * 2.) + (1. - go) * .8; q *= o; q.xz = rot(t * 1.7 * iC.w + z) * q.xz; q.yz = rot(t * 1.1) * q.yz; p = q * s; vC = vec4(iC.rgb * (.62 + .6 * aZ.y), z < 1.5 ? 0. : .92); if (z < 1.5) { GONE; return; } }
  else { float i = position.y, a = t * (4. + i) * iC.w + i * 1.3, b = i * 1.9 + t, c = position.x; vec3 o = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)) * 1.62, d = normalize(vec3(-sin(a), cos(a) * sin(b), cos(a) * cos(b))), n = normalize(cross(o, d)); p = (o + d * (c < .5 ? -.42 : c > 2.5 ? .24 : 0.) + n * (c > .5 && c < 2.5 ? (c < 1.5 ? .1 : -.1) : 0.)) * s; vC = vec4(mix(iC.rgb, iD.rgb, .5), 1.); }`, 6, { depthWrite: true });
}

export function aura(fx) {
  // a turning toothed ring on the ground and slivers that rise; x corner, y row, z what
  const geo = build({ position: 3, aZ: 2 }, a => {
    for (let i = 0; i < 28; i++) for (const t of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { a.position.push(i + t[0], t[1], 0); a.aZ.push(0, 0); }
    for (let i = 0; i < 28; i++) for (const t of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { a.position.push(i + t[0], t[1], 1); a.aZ.push(1, 0); }
    for (let i = 0; i < 16; i++) for (const c of [0, 1, 3, 0, 3, 2]) { a.position.push(c, i, 2); a.aZ.push(2, c === 1 ? 1 : 0); }
  });
  return live(fx, 24, geo, `
  float z = position.z, s = R * min(in_, 1.15) * mix(1.25, 1., go);
  if (z < 1.5) { float i = mod(position.x, 28.), odd = mod(i, 2.), a = position.x / 28. * TAU + t * iC.w * (z < .5 ? .9 : -1.4), r = s * (z < .5 ? (position.y < .5 ? .84 : .98 + .16 * odd) : (position.y < .5 ? .68 - .06 * odd : .74)); r = mix(s * .95, r, go); p = vec3(sin(a) * r, 0., cos(a) * r); p.y = gnd(iA.xz + p.xz) - iA.y + .06; vC = vec4(z < .5 ? iC.rgb : iD.rgb, z < .5 ? .9 : .95); }
  else { float i = position.y, c = position.x, f = rnd(i, sd), cy = fract(f + t * (.7 + .5 * rnd(i, sd + 1.)) * iC.w), a = i / 16. * TAU + rnd(i, sd + 2.) + t * iC.w * .6, r = s * (.8 + .3 * rnd(i, sd + 4.)) * (1. - .25 * cy), h = H * (.22 + .22 * f) * sin(3.1416 * cy), w = R * .07 * sin(3.1416 * cy) * go;
    vec3 o = vec3(sin(a) * r, 0., cos(a) * r), q = vec3(cos(a), 0., -sin(a)); p = o; p.y = gnd(iA.xz + o.xz) - iA.y + .05 + cy * H * .85 + (c < .5 ? 0. : c > 2.5 ? h : h * .3); if (c > .5 && c < 2.5) p += q * (c < 1.5 ? -w : w); vC = vec4(mix(iC.rgb, iD.rgb, step(.6, f)) * (aZ.y > .5 ? .8 : 1.), 1.); }`, 4);
}

// ---------------------------------------------------------------------------------------------------------------- pictures on the ground
const POLAR = (n, q) => build({ position: 3 }, a => { for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) for (const t of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) a.position.push((i + t[0]) / n, (j + t[1]) / q, 0); });
// A place, birth | B radius, yaw, life, kind (0 scorch, 1 frost, 2 crater, 3 puddle, 4 glyph) | C colour, seed | D second colour, flat?
export function decal(fx) {
  return new Pool(fx, 48, V4(...L('ABCD')), POLAR(24, 4), flat(fx, ATT(L('ABCD')) + `
varying vec2 vL; flat varying vec4 vA, vC, vD;
void main() { float t = uT - iA.w; if (t < 0. || t >= iB.z) { GONE; return; } float a = position.x * TAU, r = position.y * 1.08; vL = vec2(sin(a), cos(a)) * r; vec2 q = rot(-iB.y) * vL * iB.x + iA.xz;
  vA = vec4(t, iB.z, iB.w, iB.x); vC = iC; vD = iD; gl_Position = pull(viewMatrix * vec4(q.x, (iD.w > .5 ? iA.y : gnd(q)) + .035, q.y, 1.), .1); }`, `
varying vec2 vL; flat varying vec4 vA, vC, vD;
float spk(float th, float n, float s) { float x = (th / TAU + .5) * n, i = floor(x), f = x - i, p = .3 + .4 * rnd(mod(i, n), s + 9.); return (f < p ? f / p : (1. - f) / (1. - p)) * (.3 + .7 * rnd(mod(i, n), s)); }
float gon(vec2 q, float n, float r) { float a = atan(q.x, q.y), s = TAU / n; return r - cos(floor(.5 + a / s) * s - a) * length(q); }
vec3 cut(vec2 q, float s) { vec2 f = fract(q); float up = step(1., f.x + f.y), n = floor(q.x) * 7. + floor(q.y) * 131. + up * 17.; return vec3(rnd(n, s), mix(min(min(f.x, f.y), (1. - f.x - f.y) * .7), min(min(1. - f.x, 1. - f.y), (f.x + f.y - 1.) * .7), up), n); }
void main() {
  float t = vA.x, x = t / vA.y, k = vA.z, s = vC.w, r = length(vL), a = atan(vL.x, vL.y), in_ = outq((t + .03) / .13), out_ = 1. - smoothstep(.8, 1., x), g = in_ * mix(.2, 1., out_), al = 0.; vec3 c = vC.rgb;
  if (k < .5) { float e = (.52 + .48 * spk(a, 11., s)) * g - r, i = (.3 + .3 * spk(a, 9., s + 3.)) * g - r, hot = 1. - smoothstep(.05, .3, x); c = mix(vD.rgb, vC.rgb, on(i)); al = on(e) * .86; c = mix(c, vec3(2.6, .75, .12) * (.5 + hot), on(.06 * hot - abs(e - .05)) * step(.02, hot)); }
  else if (k < 1.5) { float e = (.42 + .58 * spk(a, 13., s)) * g - r; vec3 q = cut(rot(.5) * vL * 3.1 + 40., s); c = mix(vC.rgb, vD.rgb, step(.55, q.x)); c = mix(c, vec3(1.25), on(.035 - e)); c = mix(c, vec3(1.2), on(.028 - q.y) * .8); al = on(e) * .9; }
  else if (k < 2.5) { float n = 9., w = (a / TAU + .5) * n, i = mod(floor(w + .5 * (rnd(floor(w), s) - .5)), n), f = abs(fract(w) - .5), hole = (.36 + .16 * spk(a, 9., s)) * g - r, e = (.62 + .38 * rnd(i, s + 2.)) * g - r, gap = (.5 - f) * r * 1.4 - .045; c = mix(vec3(1.) * .95, vec3(.04, .03, .07), step(.5, rnd(i, s + 5.))); al = on(min(e, gap)) * mix(.16, .34, rnd(i, s + 6.)); float l = on(e) * on(-gap); c = mix(c, vD.rgb, l); al = max(al, l * .85); c = mix(c, mix(vC.rgb, vD.rgb, on(hole - .13)), on(hole)); al = max(al, on(hole) * .92); }
  else if (k < 3.5) { float e = (.66 + .16 * spk(a, 7., s) + .18 * spk(a + 1., 5., s + 2.)) * g - r; vec3 q = cut(vL * 2.2 + 40. + vec2(sin(t * .8), cos(t * .6)) * .25, s); c = vC.rgb * (.82 + .36 * step(.5, fract(q.x + t * .35))); c = mix(c, vD.rgb, on(.075 - e)); c = mix(c, vD.rgb * 1.2, step(.93, fract(q.x * 3. + t * .22))); al = on(e) * .93; }
  else { float w = .014 + .02 / max(vA.w, 1.), o = on(w * 1.4 - abs(gon(rot(t * .4) * vL, 12., .96 * g))) + on(w - abs(gon(rot(t * .4) * vL, 12., .84 * g))); vec2 q = rot(-t * .7) * vL; o += on(w - abs(gon(q, 3., .42 * g))) + on(w - abs(gon(-q, 3., .42 * g))) + on(w - abs(gon(q, 6., .34 * g)));
    float n = 12., b = (atan((rot(t * .4) * vL).x, (rot(t * .4) * vL).y) / TAU + .5) * n, f = abs(fract(b) - .5) * 2.; o += on(min(.05 - abs(r - .87 * g), .45 - f - (r - .8 * g) * 3.) ); al = clamp(o, 0., 1.) * out_; c = mix(vC.rgb, vD.rgb, step(.55, r)); }
  gl_FragColor = vec4(c, al);
}`), 0);
}

// A place, birth | B shape (0 circle, 1 arc, 2 line, 3 ring), reach, half angle or width, seconds until it hurts | C yaw, hold, end, seed | D colour, flat?
export function warn(fx) {
  const vert = ATT(L('ABCD')) + `
varying vec2 vL; flat varying vec4 vA, vB, vC;
void main() {
  float t = uT - iA.w; if (t < 0. || uT >= iC.z) { GONE; return; } float k = iB.x, m = .2, s = position.x, q = position.y, r = iB.y, w = iB.z; vec2 l;
  if (k > 1.5 && k < 2.5) l = vec2((q - .5) * (w + 2. * m), s * (r + 2. * m) - m);
  else { float a = (s - .5) * (k > .5 && k < 1.5 ? min(TAU, 2. * w + .5) : TAU), d = k > 2.5 ? mix(max(0., r - m), r + w + m, q) : iC.w > 0. ? mix(max(0., iC.w - m), r + m, q) : q * (r + m); l = vec2(sin(a), cos(a)) * d; }
  vL = l; vA = vec4(t, iB.w, iC.y, iC.z - uT); vB = vec4(iB.xyz, iC.w); vC = iD; vec2 p = rot(-iC.x) * l + iA.xz; gl_Position = pull(viewMatrix * vec4(p.x, (iD.w > .5 ? iA.y : gnd(p)) + .06, p.y, 1.), .3);
}`, frag = x => `
varying vec2 vL; flat varying vec4 vA, vB, vC;
void main() {
  float t = vA.x, k = vB.x, r = vB.y, w = vB.z, d = length(vL), a = atan(vL.x, vL.y), f = clamp(t / vA.y, 0., 1.), e, g, b;
  if (k < .5) { e = r - d; g = d / r; b = (a / TAU + .5) * floor(TAU * r / .5 + .5); }
  else if (k < 1.5) { float s = d * sin(clamp(w - abs(a), -1.57, 1.57)), o0 = min(r - d, vB.w > 0. ? d - vB.w : 1e3); e = min(o0, s); g = (d - vB.w) / (r - vB.w); b = o0 < s ? a * r * 2. : d * 2.; }
  else if (k < 2.5) { float s = w * .5 - abs(vL.x), z = min(vL.y, r - vL.y); e = min(s, z); g = vL.y / r; b = s < z ? vL.y * 2. : vL.x * 2.; }
  else { e = min(d - r, r + w - d); g = (d - r) / w; b = (a / TAU + .5) * floor(TAU * (r + w) / .5 + .5); }
  float px = fwidth(e), lw = max(clamp(.05 + .012 * r, .07, .15), 1.6 * px), th = lw * 1.5 * (1. - abs(fract(b) - .5) * 2.), pop = 1. + 1.2 * (1. - outq(t / .16)), line = on(lw * pop + th - e) * on(e), ink = on(e + max(.05, 1.4 * px)) * (1. - on(e)), full = on(e);
  float fr = (f - g) * (k > 2.5 ? w : r - vB.w) + .12 * (1. - abs(fract(b * .5) - .5) * 4.) * step(f, .999), fill = on(fr) * full, edge = on(max(.06, 1.5 * px) - abs(fr)) * full * step(f, .995);
  vec3 c = vC.rgb; float al = full * .2; vec3 o = c * .8; o = mix(o, c * .95, fill); al = max(al, fill * .56); o = mix(o, vec3(1.6, 1.15, .55), edge); al = max(al, edge); o = mix(o, c * 1.5, line); al = max(al, line); o = mix(o, vec3(.05, .01, .04), ink); al = max(al, ink * .75);
  float bl = t - vA.y; if (bl >= 0.) { float h = vA.z > 0. ? 1. : 0., n = 1. - clamp(bl / .13, 0., 1.); vec3 hot = mix(c * 1.6, vec3(3., 2.7, 2.1), n); o = mix(o, hot, mix(1., n, h)); al = mix(full * n, max(al * (.8 + .2 * sin(t * 14.)), full * n), h); al *= clamp(vA.w / .1, 0., 1.); }
  ${x ? 'al = max(line, ink) * .34 * (bl < 0. ? 1. : 0.) * clamp(vA.w / .1, 0., 1.);' : ''}
  gl_FragColor = vec4(o, al);
}`;
  const p = new Pool(fx, 72, V4(...L('ABCD')), POLAR(48, 7), flat(fx, vert, frag(false)), 6), m = new THREE.Mesh(p.geo, flat(fx, vert, frag(true), { depthFunc: THREE.GreaterDepth }));      // what stands in front lets the outline shine through
  m.frustumCulled = m.matrixAutoUpdate = false; m.renderOrder = 7; m.raycast = () => {}; p.mesh.add(m); return p;
}
