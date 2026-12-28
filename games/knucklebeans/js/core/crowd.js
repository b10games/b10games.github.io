// Draws any number of enemies of one kind in one go: their clips are stored in a texture, the graphics card bends the models. When one is beaten it bursts into its own faces.
import * as THREE from 'three';
import { facet } from './facet.js';
import { seeThrough } from '../world/mats.js';
import { ClipBank, FPS } from './anim.js';

const HEAD = `
attribute vec4 iA, iB, iC, iD; attribute vec2 jo, jw; attribute vec4 cen; uniform highp sampler2D kbBones; uniform float kbFloor;
varying vec4 vI; varying float vHurt;
mat4 kbM(float j, int row) { int x = int(j + .5) * 3; vec4 a = texelFetch(kbBones, ivec2(x, row), 0), b = texelFetch(kbBones, ivec2(x + 1, row), 0), c = texelFetch(kbBones, ivec2(x + 2, row), 0); return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
mat4 kbS(int row) { mat4 m = kbM(jo.x, row); if (jw.y > .004) m = m * jw.x + kbM(jo.y, row) * jw.y; return m; }
mat4 kbF(float r) { float k = fract(r); int i = int(r); mat4 m = kbS(i); if (k > .02) m = m * (1. - k) + kbS(i + 1) * k; return m; }
vec3 kbTurn(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
vec3 kbSpin(vec3 v, vec3 ax, float a) { return v * cos(a) + cross(ax, v) * sin(a) + ax * dot(ax, v) * (1. - cos(a)); }
`, MAIN = `
mat4 kbK4 = kbF(iB.y); if (iB.w > .002) kbK4 = kbK4 * (1. - iB.w) + kbF(iB.z) * iB.w;
vec3 kbP = (kbK4 * vec4(position, 1.)).xyz * iB.x; kbP.y *= 1. + iD.w; kbP.xz *= 1. - iD.w * .45;
vec3 kbN = kbTurn(mat3(kbK4) * normal, iA.w);
kbP = kbTurn(kbP, iA.w);
if (iC.y > 0.) {
  float t = iC.y, r = cen.w; vec3 c = kbTurn((kbK4 * vec4(cen.xyz, 1.)).xyz * iB.x, iA.w), o = normalize(vec3(c.x, (c.y - iD.z * .45) * .8, c.z) + vec3(fract(r * 7.1) - .5, .2, fract(r * 3.7) - .5) * .6 * iD.z);
  vec3 ax = normalize(vec3(fract(r * 13.7) - .5, fract(r * 5.3) - .5, fract(r * 9.1) - .5) + .01); float sp = (.7 + 1.1 * fract(r * 17.3)) * (1.6 + iD.z * 1.1);
  vec3 v = o * sp + vec3(sin(iC.z), .0, cos(iC.z)) * iC.w * (.35 + .9 * fract(r * 23.1)); v.y += 2.2 + 2.6 * fract(r * 11.9);
  float air = 1.2 + fract(r * 29.) * .4, k = (1. - smoothstep(.55 * air, air, t)) * step(.25, fract(r * 41.3)); /* one face in four is left out: a calmer burst */ vec3 q = c + v * t * (1. - .25 * t); q.y = c.y + v.y * t - 11. * t * t; float land = step(q.y, .05); q.y = max(q.y, .05);
  kbP = q + kbSpin(kbP - c, ax, (6. + 14. * fract(r * 31.)) * t * (1. - land * .3)) * k * (1. + .35 * k);
}
`;
function patch(u, depth) {
  return s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD);
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', MAIN + 'vec3 objectNormal = kbN;').replace('#include <begin_vertex>', 'vec3 transformed = kbP + iA.xyz; vI = iD; vHurt = iC.x;');
    else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', MAIN + 'vec3 transformed = kbP + iA.xyz;');
    if (!depth) seeThrough(s, 'vI.z > 2.3');
    if (!depth) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vI; varying float vHurt;')
      .replace('#include <opaque_fragment>', `float st = vI.x; float fr = 1. - saturate(dot(normal, normalize(vViewPosition)));
if (vI.y > .5) { float l = dot(outgoingLight, vec3(.3, .55, .15)); outgoingLight = mix(outgoingLight, vec3(1.5, .92, .22) * (l * 1.25 + .06) + vec3(1., .7, .2) * fr * fr * .8, .8); }
if (st > .5) { if (st < 1.5) outgoingLight = mix(outgoingLight, vec3(2.2, .55, .08), .28 + .22 * sin(kbTime * 17. + vI.z * 9.) + fr * .3); else if (st < 2.5) outgoingLight = mix(outgoingLight, vec3(.55, 1.05, 1.5), .35 + fr * .4); else if (st < 3.5) outgoingLight = mix(outgoingLight * .5 + vec3(.32, .62, .95), vec3(1.4, 1.7, 2.), fr * .8); else outgoingLight = mix(outgoingLight, vec3(1.7, 1.5, .5), step(.72, sin(kbTime * 43. + vI.z * 9.)) * .6 + fr * .25); }
outgoingLight = mix(outgoingLight, vec3(2.4, 2.3, 2.1), vHurt);
#include <opaque_fragment>`);
  };
}

/** other colours for a model, triangle by triangle: skin = [[from, to], ...]. The shade that is baked into a face stays */
function dye(C, skin) {
  const L = skin.map(([a, b]) => [new THREE.Color(a), new THREE.Color(b)]), m = new THREE.Color();
  for (let i = 0; i < C.length; i += 12) {
    m.setRGB((C[i] + C[i + 4] + C[i + 8]) / 3, (C[i + 1] + C[i + 5] + C[i + 9]) / 3, (C[i + 2] + C[i + 6] + C[i + 10]) / 3); const n = Math.hypot(m.r, m.g, m.b) || 1; let best = null, bd = .3;
    for (const [a, b] of L) { const k = (m.r * a.r + m.g * a.g + m.b * a.b) / (a.r * a.r + a.g * a.g + a.b * a.b), d = Math.hypot(m.r - a.r * k, m.g - a.g * k, m.b - a.b * k) / n + .16 * Math.abs(Math.log(Math.max(.05, k))); if (d < bd) { bd = d; best = [a, b]; } }
    if (best) for (let j = i; j < i + 12; j += 4) { const [a, b] = best, k = (C[j] * a.r + C[j + 1] * a.g + C[j + 2] * a.b) / (a.r * a.r + a.g * a.g + a.b * a.b); C[j] = b.r * k; C[j + 1] = b.g * k; C[j + 2] = b.b * k; }
  }
}

/** one kind of enemy: new Crowd(assets, file, max, skin) after assets.load(file). Then every frame: begin(); add(...) for each; end(). */
export class Crowd {
  constructor(assets, file, max = 128, skin) {
    const rig = assets.rigged(file); let mesh = rig.meshes[0]; this.max = max; rig.root.updateMatrixWorld(true);
    const bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses, bank = new ClipBank(bones).add(rig.clips), N = bones.length; let rows = 0; this.clips = {};
    for (const n in bank.clips) { const c = bank.clips[n]; this.clips[n] = { row: rows, frames: c.frames, dur: c.dur }; rows += c.frames + 2; }
    const tex = new Float32Array(N * 3 * rows * 4), M = new THREE.Matrix4(), S = new THREE.Vector3(), T = new THREE.Vector3(), R = new THREE.Quaternion(), pre = new THREE.Matrix4(), bind = mesh.bindMatrix, post = mesh.bindMatrixInverse;
    // the quantised model carries a scale of its own: everything ends in the space of the whole file
    const toFile = new THREE.Matrix4().copy(rig.root.matrixWorld).invert().multiply(mesh.matrixWorld);
    for (const n in bank.clips) {
      const c = bank.clips[n], o = this.clips[n].row;
      for (let f = 0; f <= c.frames + 1; f++) {
        const g = Math.min(f, c.frames); bones.forEach((b, i) => { const p = (g * N + i) * 7, d = c.data; b.quaternion.set(d[p], d[p + 1], d[p + 2], d[p + 3]); b.position.set(d[p + 4], d[p + 5], d[p + 6]); if (c.scale) b.scale.fromArray(c.scale, (g * N + i) * 3); else b.scale.set(1, 1, 1); });
        rig.root.updateMatrixWorld(true);
        for (let i = 0; i < N; i++) { M.copy(toFile).multiply(post).multiply(bones[i].matrixWorld).multiply(inv[i]).multiply(bind); pre.copy(rig.root.matrixWorld).invert(); const e = M.elements, k = ((o + f) * N * 3 + i * 3) * 4; tex.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], k); }
      }
    }
    const bt = new THREE.DataTexture(tex, N * 3, rows, THREE.RGBAFormat, THREE.FloatType); bt.needsUpdate = true;
    // every triangle for itself: three points, its centre, and a number of its own
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, pos = src.attributes.position, col = src.attributes.color, ji = src.attributes.skinIndex, wt = src.attributes.skinWeight, n = pos.count, g = new THREE.InstancedBufferGeometry();
    const P3 = new Float32Array(n * 3), CF = new Float32Array(n * 4), C4 = new Uint16Array(n * 4), J2 = new Uint8Array(n * 2), W2 = new Uint8Array(n * 2), CE = new Float32Array(n * 4), NO = new Float32Array(n * 3), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), cc = new THREE.Vector3(); const box = new THREE.Box3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i); v.toArray(P3, i * 3); CF.set([col.getX(i), col.getY(i), col.getZ(i), col.itemSize > 3 ? col.getW(i) : 1], i * 4);
      const w = [wt.getX(i), wt.getY(i), wt.getZ(i), wt.getW(i)], j = [ji.getX(i), ji.getY(i), ji.getZ(i), ji.getW(i)], o = [0, 1, 2, 3].sort((x, y) => w[y] - w[x]), t = w[o[0]] + w[o[1]] || 1; J2.set([j[o[0]], j[o[1]]], i * 2); const q = Math.round(w[o[0]] / t * 255); W2.set([q, 255 - q], i * 2);
    }
    if (skin) dye(CF, skin); for (let i = 0; i < n * 4; i++) C4[i] = Math.round(Math.min(1, Math.max(0, CF[i])) * 65535);
    for (let i = 0; i < n; i += 3) { a.fromArray(P3, i * 3); b.fromArray(P3, i * 3 + 3); cc.fromArray(P3, i * 3 + 6); v.copy(a).add(b).add(cc).divideScalar(3); const r = (Math.sin(i * 12.9898) * 43758.5453) % 1, nn = b.clone().sub(a).cross(cc.clone().sub(a)).normalize(); for (let k = 0; k < 3; k++) { CE.set([v.x, v.y, v.z, Math.abs(r) + .01], (i + k) * 4); nn.toArray(NO, (i + k) * 3); } }
    g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.BufferAttribute(NO, 3)); g.setAttribute('color', new THREE.BufferAttribute(C4, 4, true)); g.setAttribute('jo', new THREE.BufferAttribute(J2, 2)); g.setAttribute('jw', new THREE.BufferAttribute(W2, 2, true)); g.setAttribute('cen', new THREE.BufferAttribute(CE, 4));
    this.buf = {}; for (const k of ['iA', 'iB', 'iC', 'iD']) { const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); this.buf[k] = at; }
    g.instanceCount = 0; const u = { kbBones: { value: bt }, kbFloor: { value: 0 } };
    const mat = facet({ double: true, key: 'crowd', patch: patch(u) }), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dm.onBeforeCompile = patch(u, true); dm.customProgramCacheKey = () => 'kbcrowd';
    this.mesh = new THREE.Mesh(g, mat); this.mesh.customDepthMaterial = dm; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.geo = g; this.n = 0; this.tris = n / 3;
    this.idle = this.clips.idle || Object.values(this.clips)[0];
  }
  clip(name) { return this.clips[name] || null; }
  begin() { this.n = 0; }
  /** f: x y z yaw scale | clip, t, loop | clip0, t0, mix (the clip it comes from) | flash 0..1 | burst (seconds since it broke), burstYaw, force | status 0 none 1 fire 2 cold 3 frozen 4 shock | gold | h | squash */
  add(f) {
    const i = this.n; if (i >= this.max) return; this.n++; const b = this.buf, o = i * 4, A = b.iA.array, B = b.iB.array, C = b.iC.array, D = b.iD.array;
    A[o] = f.x; A[o + 1] = f.y; A[o + 2] = f.z; A[o + 3] = f.yaw; B[o] = f.scale; B[o + 1] = this.row(f.clip, f.t, f.loop); B[o + 3] = f.mix > 0 && f.clip0 ? f.mix : 0; B[o + 2] = B[o + 3] ? this.row(f.clip0, f.t0, f.loop0) : 0;
    C[o] = f.flash; C[o + 1] = f.burst; C[o + 2] = f.burstYaw; C[o + 3] = f.force; D[o] = f.status; D[o + 1] = f.gold; D[o + 2] = f.h; D[o + 3] = f.squash;
  }
  row(c, t, loop) { c = c || this.idle; let k = t * FPS; if (loop) { k %= c.frames; if (k < 0) k += c.frames; } else k = k < 0 ? 0 : Math.min(k, c.frames - .001); return c.row + k; }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const k in this.buf) { const a = this.buf[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
  dispose() { this.geo.dispose(); }
}
