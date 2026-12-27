// The parts that need a little work every frame: ribbons behind weapons, ghosts, lights, and the handles of things that stay.
import * as THREE from 'three';
import { GLSL, flat, rgb } from './pool.js';

const A = new THREE.Vector3(), LONG = 1e7;

/** something that stays until it is stopped: flame, swirl, orb, aura, beam. Set `pos`, or let it follow an object or a function */
export class Live {
  constructor(fx, pool, o, endAt, fade) { this.fx = fx; this.pool = pool; this.i = -1; this.pos = new THREE.Vector3(); this.follow = o.follow || null; this.off = o.off ? new THREE.Vector3().copy(o.off) : null; this.endAt = endAt; this.fade = fade; if (o.at) this.pos.copy(o.at); this.track(); this.last = this.pos.clone(); this.life = o.life > 0 ? o.life : LONG; fx.lives.push(this); }
  track() { const f = this.follow; if (!f) return; if (f.isObject3D) this.pos.setFromMatrixPosition(f.matrixWorld); else { const p = f(); if (p) this.pos.copy(p); } if (this.off) this.pos.add(this.off); }
  get alive() { return this.i >= 0 && this.pool.end[this.i] > this.fx.t; }
  stop() { if (this.i < 0) return; const e = this.fx.t + this.fade, P = this.pool; if (P.end[this.i] <= e) return; P.end[this.i] = e; P.d[this.i * P.s + this.endAt] = e; P.touch(this.i); this.stopped = true; P.last = 0; for (let k = 0; k < P.top; k++) if (P.end[k] > P.last) P.last = P.end[k]; }
  update() { this.track(); const p = this.pos, l = this.last; if (p.x !== l.x || p.y !== l.y || p.z !== l.z) { const P = this.pool, d = P.d, o = this.i * P.s; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; P.touch(this.i); l.copy(p); } }
}

/** a pool of four lights that are always there, so that no shader has to be built again */
export class Lights {
  constructor(fx) { this.fx = fx; this.all = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#fff', 0, 12, 2); l.castShadow = false; l.matrixAutoUpdate = false; fx.root.add(l); return { l, t: 9, life: 0, pow: 0 }; }); }
  add(o) {
    let b = this.all[0], s = 1e9; for (const e of this.all) { const v = e.t >= e.life ? -1 : e.pow * (1 - e.t / e.life); if (v < s) { s = v; b = e; } }
    b.t = 0; b.life = o.life || .25; b.pow = (o.power ?? 1) * 26; b.l.distance = o.r || 9; const c = rgb(o.color || '#fff2d0'); b.l.color.setRGB(c[0], c[1], c[2]); b.l.matrix.setPosition(o.at.x, o.at.y, o.at.z); b.l.matrixWorld.copy(b.l.matrix);
  }
  update(dt) { for (const e of this.all) { e.t += dt; const x = e.life ? e.t / e.life : 1; e.l.intensity = x < 1 ? e.pow * (1 - x) * (1 - x) : 0; } }
  clear() { for (const e of this.all) { e.life = 0; e.l.intensity = 0; } }
}

// ---------------------------------------------------------------------------------------------------------------- ribbons
const MAXT = 20, SEG = 44, ROW = 4;
/** all ribbons in one mesh; points in between are added so that a slow computer still draws a round curve */
export class Trails {
  constructor(fx) {
    this.fx = fx; this.list = []; const nv = MAXT * SEG * ROW, ix = []; this.p = new Float32Array(nv * 3); this.q = new Float32Array(nv * 4);
    for (let t = 0; t < MAXT; t++) for (let i = 0; i < SEG - 1; i++) for (let r = 0; r < ROW - 1; r++) { const a = (t * SEG + i) * ROW + r, b = a + ROW; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', this.ap = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aQ', this.aq = new THREE.BufferAttribute(this.q, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); g.setDrawRange(0, 0);
    this.cols = Array.from({ length: MAXT * 2 }, () => new THREE.Vector4());
    const mat = flat(fx, `attribute vec4 aQ; varying vec4 vQ; flat varying vec4 vC, vK; uniform vec4 uC[${MAXT * 2}]; void main() { int i = int(aQ.w); vQ = aQ; vC = uC[i * 2]; vK = uC[i * 2 + 1]; gl_Position = pull(viewMatrix * vec4(position, 1.), .1); }`, `
varying vec4 vQ; flat varying vec4 vC, vK;
void main() { float x = vQ.x, v = vQ.y, s = vQ.z, W = pow(1. - x, .8) * vC.w, z = zig(s * 1.9, 3.), I = W - x * .55 * z - .05 * z, O = x * x * .3 * zig(s * 1.5, 8.), d = min(I - v, v - O + .001);
  vec3 c = mix(vC.rgb, vC.rgb * .6, on(v - I * .68 + .12 * zig(s * 2.4, 5.))); c = mix(c, mix(vC.rgb, vK.rgb, .45), on(I * .46 - .12 * zig(s * 2.7, 6.) - v)); c = mix(c, vK.rgb, on(I * .24 - .07 * zig(s * 3.1, 7.) - v)); gl_FragColor = vec4(c, on(d) * vK.w); }`);
    mat.uniforms = { ...fx.u, uC: { value: this.cols } }; const m = this.mesh = new THREE.Mesh(g, mat); m.frustumCulled = m.matrixAutoUpdate = m.visible = false; m.renderOrder = 11; m.raycast = () => {}; fx.root.add(m);
  }
  add(o) {
    if (this.list.length >= MAXT) this.list.shift(); const C = rgb(o.color || '#9fb6ff'), K = rgb(o.core || '#ffffff');
    const e = { base: o.base, tip: o.tip, life: o.life || .18, width: o.width ?? 1, c: [C[0] * 1.15, C[1] * 1.15, C[2] * 1.15, K[0] * 2.2, K[1] * 2.2, K[2] * 2.2, o.alpha ?? 1], n: 0, at: [], on: true, len: 0 };
    for (let i = 0; i < SEG; i++) e.at.push({ t: -99, s: 0, b: new THREE.Vector3(), p: new THREE.Vector3() }); this.list.push(e); this.#sample(e); return { stop() { e.on = false; }, get alive() { return e.on || e.n > 0; } };
  }
  #push(e, t) { const k = e.at.pop(); e.at.unshift(k); k.t = t; if (e.n < SEG) e.n++; return k; }
  #sample(e) {
    const now = this.fx.t, b = e.base(), hb = A.copy(b), bx = hb.x, by = hb.y, bz = hb.z, p = e.tip(), px = p.x, py = p.y, pz = p.z;
    if (e.n) {
      const l = e.at[0], m = e.n > 1 ? e.at[1] : l, dx = px - l.p.x, dy = py - l.p.y, dz = pz - l.p.z, dist = Math.hypot(dx, dy, dz); if (dist < .004 && e.n > 1) { l.t = now; return; }
      const parts = Math.min(8, Math.max(1, Math.ceil(dist / .22))), f = (l.t - m.t) > 1e-4 && e.n > 1 ? Math.min(2.5, (now - l.t) / (l.t - m.t)) : 0, t0 = l.t, s0 = l.s;
      const lp = [l.p.x, l.p.y, l.p.z], lb = [l.b.x, l.b.y, l.b.z], tp = f ? [(l.p.x - m.p.x) * f, (l.p.y - m.p.y) * f, (l.p.z - m.p.z) * f] : [dx, dy, dz], tb = f ? [(l.b.x - m.b.x) * f, (l.b.y - m.b.y) * f, (l.b.z - m.b.z) * f] : [bx - l.b.x, by - l.b.y, bz - l.b.z];
      const H = (u, a, b2, m0, m1) => { const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + b2 * (3 * u2 - 2 * u3) + m0 * (u3 - 2 * u2 + u) + m1 * (u3 - u2); };
      for (let i = 1; i <= parts; i++) { const u = i / parts, k = this.#push(e, t0 + (now - t0) * u); k.s = s0 + dist * u; k.p.set(H(u, lp[0], px, tp[0], 2 * dx - tp[0]), H(u, lp[1], py, tp[1], 2 * dy - tp[1]), H(u, lp[2], pz, tp[2], 2 * dz - tp[2])); const ex = bx - lb[0], ey = by - lb[1], ez = bz - lb[2]; k.b.set(H(u, lb[0], bx, tb[0], 2 * ex - tb[0]), H(u, lb[1], by, tb[1], 2 * ey - tb[1]), H(u, lb[2], bz, tb[2], 2 * ez - tb[2])); }
    } else { const k = this.#push(e, now); k.s = 0; k.p.set(px, py, pz); k.b.set(bx, by, bz); }
  }
  update() {
    const now = this.fx.t, L = this.list; for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (e.on) this.#sample(e); while (e.n && now - e.at[e.n - 1].t > e.life) e.n--; if (!e.on && !e.n) L.splice(i, 1); }
    this.mesh.visible = L.length > 0; if (!L.length) return; const p = this.p, q = this.q;
    for (let t = 0; t < L.length; t++) {
      const e = L[t], c = e.c, w = Math.max(.05, e.at[0].p.distanceTo(e.at[0].b)); this.cols[t * 2].set(c[0], c[1], c[2], e.width); this.cols[t * 2 + 1].set(c[3], c[4], c[5], c[6]);
      for (let i = 0; i < SEG; i++) { const k = e.at[Math.min(i, Math.max(0, e.n - 1))], x = e.n > 1 ? Math.min(1, (now - k.t) / e.life) : 1; let o = (t * SEG + i) * ROW; for (let r = 0; r < ROW; r++, o++) { const v = r / (ROW - 1), a = o * 3, b = o * 4; p[a] = k.p.x + (k.b.x - k.p.x) * v; p[a + 1] = k.p.y + (k.b.y - k.p.y) * v; p[a + 2] = k.p.z + (k.b.z - k.p.z) * v; q[b] = x; q[b + 1] = v; q[b + 2] = k.s / w; q[b + 3] = t; } }
    }
    this.ap.needsUpdate = this.aq.needsUpdate = true; this.g.setDrawRange(0, L.length * (SEG - 1) * (ROW - 1) * 6);
  }
  clear() { this.list.length = 0; this.mesh.visible = false; }
}

// ---------------------------------------------------------------------------------------------------------------- ghosts
const MAXG = 10, FROZEN = { update() {} };
/** a coloured copy of a model as it stands now; its faces drop out one by one */
export class Ghosts {
  constructor(fx) {
    this.fx = fx; this.k = 0; this.all = [];
    for (let i = 0; i < MAXG; i++) {
      const u = { uCol: { value: new THREE.Color() }, uX: { value: 0 } }, bones = new Float32Array(64 * 16), tex = new THREE.DataTexture(bones, 16, 16, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vW; void main() {
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `${GLSL}
uniform vec3 uCol; uniform float uX; varying vec3 vW;
void main() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), k = floor(n * 9. + .5); if (rnd(k.x * 41. + k.y * 7., k.z) < uX * 1.35 - .3) discard; float r = 1. - abs(dot(n, normalize(cameraPosition - vW))); gl_FragColor = vec4(uCol * (.55 + 1.5 * r * r), .62 + .38 * r); }` });
      const sk = { ...FROZEN, boneTexture: tex, boneMatrices: bones, bones: [] }, e = { mat, u, tex, bones, sk, parts: [], t: 9, life: 0, g: new THREE.Group() }; e.g.matrixAutoUpdate = false; e.g.visible = false; fx.root.add(e.g); this.all.push(e);
    }
  }
  #part(e, i, skinned) { let p = e.parts[i]; if (p && !!p.isSkinnedMesh === skinned) { p.visible = true; return p; } if (p) e.g.remove(p); p = skinned ? new THREE.SkinnedMesh(undefined, e.mat) : new THREE.Mesh(undefined, e.mat); if (skinned) { p.skeleton = e.sk; p.bindMode = 'detached'; p.boundingSphere = new THREE.Sphere(); } p.frustumCulled = p.matrixAutoUpdate = false; p.renderOrder = 8; p.raycast = () => {}; e.g.add(p); return e.parts[i] = p; }
  add(obj, o = {}) {
    const e = this.all[this.k = (this.k + 1) % MAXG], c = rgb(o.color || '#8fd8ff'); let n = 0; e.t = 0; e.life = o.life || .35; e.u.uCol.value.setRGB(c[0] * 1.35, c[1] * 1.35, c[2] * 1.35); obj.updateWorldMatrix(true, true);
    for (const p of e.parts) p.visible = false;
    obj.traverseVisible(m => {
      if (!m.isMesh || !m.geometry || m.isInstancedMesh || n > 11 || m.material?.isShaderMaterial) return; const s = !!m.isSkinnedMesh && m.skeleton && m.skeleton.bones.length <= 64, p = this.#part(e, n++, s); p.geometry = m.geometry; p.matrixWorld.copy(m.matrixWorld);
      if (s) { m.skeleton.update(); e.bones.set(m.skeleton.boneMatrices); e.tex.needsUpdate = true; p.bindMatrix.copy(m.bindMatrix); p.bindMatrixInverse.copy(m.bindMatrixInverse); }
    });
    e.u.uX.value = 0; e.g.visible = n > 0;
  }
  update(dt) { for (const e of this.all) if (e.g.visible) { e.t += dt; e.u.uX.value = Math.min(1, e.t / e.life); if (e.t >= e.life) e.g.visible = false; } }
  clear() { for (const e of this.all) e.g.visible = false; }
}
