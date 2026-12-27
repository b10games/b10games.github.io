// The solid pieces: shards, lumps of smoke and fire, pillars of rock, ice and wood. They use the world's own material, so sun, shade and mist fall on them.
import * as THREE from 'three';
import { Pool, solid, build, hull, mesh, dice } from './pool.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), HIDE = 'vec3 transformed = vec3(0., -9999., 0.);', COLOR = c => `\n#ifdef USE_COLOR_ALPHA\nvColor = ${c};\n#endif\n`;
const SPIN = `vec3 turn(vec3 p, vec3 a, float w) { float c = cos(w), s = sin(w); return p * c + cross(a, p) * s + a * dot(a, p) * (1. - c); }\n`;

// A place, birth | B velocity, life | C colour, material | D size, gravity, spin, seed
export function shard(fx) {
  const tris = hull([V(0, .62, .05), V(.42, .1, .2), V(.1, -.05, .46), V(-.4, .06, .14), V(-.12, .02, -.4), V(.3, -.12, -.24), V(.06, -.5, 0)]);
  const s = solid(fx, 'shard', 'attribute vec4 iA, iB, iC, iD;\n' + SPIN, HIDE + `
{ float t = uT - iA.w, x = t / iB.w; if (t >= 0. && x < 1.) {
  vec3 p = iA.xyz, v = iB.xyz; float g = iD.y, sd = iD.w, air = t, r = iD.x * .22, y = gnd(p.xz) + r; if (p.y < y) p.y = y;
  float T = (v.y + sqrt(max(0., v.y * v.y + 2. * g * (p.y - y)))) / g; y = gnd(p.xz + v.xz * T) + r; T = (v.y + sqrt(max(0., v.y * v.y + 2. * g * (p.y - y)))) / g;
  if (t < T) { p += v * t; p.y -= .5 * g * t * t; }
  else { float vy = (g * T - v.y) * .46, u = t - T; p.xz += v.xz * T; v.xz *= .55; air = T; for (int i = 0; i < 3; i++) { float D = 2. * vy / g; if (u < D || i == 2) { u = min(u, D); p.xz += v.xz * u; air += u * .7; y = vy * u - .5 * g * u * u; break; } p.xz += v.xz * D; air += D * .7; u -= D; vy *= .42; v.xz *= .5; y = 0.; } p.y = gnd(p.xz) + r + max(0., y); }
  vec3 ax = normalize(vec3(rnd(sd, 1.), rnd(sd, 2.), rnd(sd, 3.)) - .5 + 1e-3); float s = iD.x * (1. - smoothstep(.7, 1., x)) * min(1., .55 + t * 9.);
  transformed = p + turn(position * vec3(.75 + .5 * rnd(sd, 6.), .7 + .9 * rnd(sd, 4.), .6 + .5 * rnd(sd, 5.)) * s, ax, sd + iD.z * air);
} }` + COLOR('vec4(iC.rgb * color.rgb, iC.w)'));
  return new Pool(fx, 4096, { iA: 4, iB: 4, iC: 4, iD: 4 }, mesh(tris, t => { const k = .8 + .32 * t[4]; return [k, k, k, 1]; }), s.mat);
}

// A place, birth | B velocity, life | C first colour, material | D second colour, material | E size, rise, cooling, seed
export function lump(fx) {
  const r = dice(11), pts = Array.from({ length: 15 }, (_, i) => { const y = 1 - (i + .5) / 15 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996 + r() * .7; return V(Math.cos(a) * q, y * .9, Math.sin(a) * q).multiplyScalar(.82 + r() * .32); });
  const s = solid(fx, 'lump', 'attribute vec4 iA, iB, iC, iD, iE;\n' + SPIN, HIDE + ` float kbHot = 0.;
{ float t = uT - iA.w, x = t / iB.w; if (t >= 0. && x < 1.) {
  float sd = iE.w, k = 4.5; vec3 p = iA.xyz + iB.xyz * (1. - exp(-k * t)) / k; p.y += iE.y * t; float g = 1. - x, s = iE.x * back(min(1., .5 + x * 4.)) * (1. - x * x * x) * mix(1., .72, x); p.y = max(p.y, gnd(p.xz) + s * .42);
  vec3 ax = normalize(vec3(rnd(sd, 1.) - .5, rnd(sd, 2.) + .2, rnd(sd, 3.) - .5)); transformed = p + turn(position * vec3(1., .82 + .3 * rnd(sd, 4.), 1.) * s, ax, sd + t * (rnd(sd, 5.) - .5) * 3.);
  kbHot = step(x * iE.z, .08 + color.a);
} }` + COLOR('kbHot > .5 ? vec4(iC.rgb * color.rgb, iC.w) : vec4(iD.rgb * color.rgb, iD.w)'));
  return new Pool(fx, 640, { iA: 4, iB: 4, iC: 4, iD: 4, iE: 4 }, mesh(hull(pts), t => { const k = .88 + .18 * t[4]; return [k, k, k, (t[4] * 7.3) % 1 * .8]; }), s.mat);
}

// ---- things that grow out of the ground. A x, height above ground, z, birth | B life, height, radius, seed | C yaw, lean, seconds to grow, seconds to sink | D colour, how it shines | E second colour, how it shines
const GROW = HIDE + `
{ float t = uT - iA.w; if (t >= 0. && t < iB.x) {
  float up = back(min(1., (t + .012) / iC.z)), k = clamp((iB.x - t) / iC.w, 0., 1.), dn = 1. - (1. - (1. - k)) * (1. - k), sd = iB.w; vec3 q = position * vec3(iB.z * (.85 + .3 * rnd(sd, 1.)), iB.y, iB.z * (.85 + .3 * rnd(sd, 2.)));
  q.y -= iB.y * (1. - up * dn) * 1.02; q.yz = rot(-iC.y * (.35 + .65 * min(up, 1.))) * q.yz; q.xz = rot(-iC.x) * q.xz; vec2 c = iA.xz; q.xz += c; q.y += gnd(c) + iA.y; transformed = q;
} }`, GROWN = 'attribute vec4 iA, iB, iC, iD, iE;\n', TWO = COLOR('color.a > .75 ? vec4(iD.rgb * color.rgb, iD.w) : vec4(iE.rgb * color.rgb, iE.w)');
function grown(fx, key, cap, geo) {
  const s = solid(fx, 'grow', GROWN, GROW + TWO), p = new Pool(fx, cap, { iA: 4, iB: 4, iC: 4, iD: 4, iE: 4 }, geo, s.mat); p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.customDepthMaterial = s.depth; return p;
}
const ringOf = (n, y, r, d, ox = 0, oz = 0, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i + (d() - .5) * .5) / n * 6.283, q = r * (.82 + d() * .36); return V(ox + Math.sin(a) * q, y + (d() - .5) * .07, oz + Math.cos(a) * q); });
// a broken pillar with two smaller chunks at its foot; faces that look up are the second colour
export function rock(fx) {
  const d = dice(5), a = hull([...ringOf(6, -.3, .9, d), ...ringOf(6, .34, .84, d, .03, 0, .4), ...ringOf(5, .78, .6, d, .1, .04), V(.3, 1, .12), V(-.16, .9, .2), V(.05, .84, -.3)]), b = hull([...ringOf(5, -.25, .5, d, -.85, .4), ...ringOf(4, .24, .38, d, -.95, .46), V(-1, .42, .5)]), c = hull([...ringOf(5, -.25, .42, d, .72, .72), ...ringOf(4, .14, .3, d, .84, .84), V(.86, .3, .84)]);
  return grown(fx, 'rock', 200, mesh([...a, ...b, ...c], t => { const y = (t[0].y + t[1].y + t[2].y) / 3, k = (.74 + .3 * t[4]) * (.72 + .34 * Math.min(1, Math.max(0, y * 1.5 + .3))); return [k, k, k, t[3].y > .45 ? .5 : 1]; }));
}
// one tall crystal with three small ones around it; the points are the second colour, cut off in a zigzag
export function ice(fx) {
  const d = dice(17), one = (h, r, ox, oz, tx, tz, n) => { const lo = ringOf(n, -.25, r * .7, d, ox, oz), mi = ringOf(n, h * .52, r, d, ox + tx * .5, oz + tz * .5, .3), top = V(ox + tx, h, oz + tz), z = mi.map((p, i) => p.clone().lerp(top, i % 2 ? .42 : .14)), out = [], add = (a, b, c, tip) => { const nn = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); out.push([a, b, c, nn, d(), tip]); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; add(lo[i], lo[j], mi[j]); add(lo[i], mi[j], mi[i]); add(mi[i], mi[j], z[j]); add(mi[i], z[j], z[i]); add(z[i], z[j], top, 1); } return out; };
  const tris = [...one(1, .5, 0, 0, .12, .06, 6), ...one(.56, .3, .5, .2, .3, .12, 5), ...one(.44, .26, -.42, .3, -.3, .2, 5), ...one(.36, .24, -.1, -.5, -.05, -.3, 5)];
  return grown(fx, 'ice', 260, mesh(tris, t => { const k = .72 + .5 * t[4]; return [k, k, k, t[5] ? .5 : 1]; }));
}
// a thorn: a bent root with cut rings
export function wood(fx) {
  const d = dice(29), rows = [[-.3, .5, -.1, 0], [0, .46, 0, 0], [.3, .4, .16, .02], [.55, .3, .2, .1], [.78, .18, .1, .12], [1, 0, -.12, .1]], n = 5, R = rows.map(([y, r, x, z], j) => ringOf(n, y, r, d, x, z, j * .35)), out = [];
  const add = (a, b, c, tip) => { const nn = b.clone().sub(a).cross(c.clone().sub(a)); if (nn.length() > 1e-6) out.push([a, b, c, nn.normalize(), d(), tip]); };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, tip = j > 2 || (j === 2 && i % 2); add(R[j][i], R[j][k], R[j + 1][k], tip); add(R[j][i], R[j + 1][k], R[j + 1][i], tip); }
  return grown(fx, 'wood', 120, mesh(out, t => { const k = .74 + .36 * t[4]; return [k, k, k, t[5] ? .5 : 1]; }));
}
