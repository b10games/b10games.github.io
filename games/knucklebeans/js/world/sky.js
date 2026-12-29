// Everything around the regions of a map: the sea of clouds below, clouds, the figure far away that waits for the beans (the King on his mountain), moon, stars, northern lights, birds,
// and small things in the air. What there is, and in which colours, stands in `sky` of the map file; what is missing there is not made. `t` is how far the bean has come: 0..3 = in region 0..3, in between = on a bridge.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { facet, facetUniforms } from '../core/facet.js';
import { plain, seeThrough } from './mats.js';

const V = THREE.Vector3, C = v => new THREE.Color(v), rnd = (k, s = 0) => { const v = Math.sin(k * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const at = (list, t) => { const i = Math.min(list.length - 2, Math.max(0, Math.floor(t))), k = Math.min(1, Math.max(0, t - i)); return list[i] + (list[i + 1] - list[i]) * k; };
const soft = k => k * k * (3 - 2 * k), POSES = ['sleep', 'eyes', 'head', 'stand'];
// shapes of what floats in the air: leaf (turns over), spark and bubble (look at the camera), streak (rain: stands upright)
const ring = n => { const p = [], i = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283, c = Math.cos(a), s = Math.sin(a); p.push(c, s, 0, c * .80, s * .80, 0); const q = k * 2, w = (k + 1) % n * 2; i.push(q, w, q + 1, q + 1, w, w + 1); } const o = n * 2; p.push(-.52, .30, 0, -.30, .52, 0, -.24, .40, 0, -.40, .24, 0); i.push(o, o + 1, o + 2, o, o + 2, o + 3); return { p, i }; };
const SHAPES = { leaf: { p: [0, 1, 0, .62, .1, .18, 0, -1, 0, -.62, .1, .18], i: [0, 1, 2, 0, 2, 3], face: 0 }, spark: { p: [0, 1, 0, .6, 0, 0, 0, -1, 0, -.6, 0, 0], i: [0, 1, 2, 0, 2, 3], face: 1 }, bubble: { ...ring(9), face: 1 }, streak: { p: [-.035, 1, 0, .035, 1, 0, .035, -1, 0, -.035, -1, 0], i: [0, 1, 2, 0, 2, 3], face: 2 } };

export class Sky {
  constructor(land) { this.w = land; this.S = land.map.sky; this.g = new THREE.Group(); this.g.name = 'sky'; land.group.add(this.g); this.t = 0; this.eyes = 0; this.haze = { value: land.engine.scene.fog.color }; this.low = land.engine.skyU.low; }
  /** the look of far things: haze instead of fog, and they sink into the mist at the bottom. see: holes in front of the bean, that much larger than those in trees */
  far(o = {}) {
    const u = { wHaze: this.haze, wLow: this.low, wFar: { value: new THREE.Vector4(.4, -30, 50, 0) } }, m = facet({ ...o, key: 'far' + (o.key || ''), patch: s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <project_vertex>', '#include <project_vertex>\nvWy = (inverse(viewMatrix) * mvPosition).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWy; uniform vec3 wHaze, wLow; uniform vec4 wFar;').replace('#include <fog_fragment>', 'float wK = mix(wFar.x, 1., smoothstep(wFar.y + wFar.z, wFar.y, vWy)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(wHaze, wLow, wFar.w), wK);');
      if (o.see) seeThrough(s, 'true', o.see);
    } }); m.fog = false; m.userData.far = u.wFar.value; return m;
  }
  async load() {
    const S = this.S, W = this.w, F = n => { let m = null; (S.far && assets.find(S.far, n) || assets.find('world_far', n))?.traverse(o => { if (o.isMesh && !m) m = o; }); return m && plain(m); }; await Promise.all(['world_far', S.far].filter(Boolean).map(f => W.file(f))); if (S.figure && await W.file(S.figure.file).then(() => true, () => console.warn('no figure', S.figure.file))) this.#figure(S.figure, F); if (S.clouds) this.#clouds(F); if (S.sea) this.#sea(); if (S.stars) this.#stars(); if (S.aurora) this.#aurora(); if (S.air) this.#air(); if (S.birds) this.#birds();
    if (S.moon !== undefined) { this.moon = new THREE.Mesh(F('moon'), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true })); this.moon.frustumCulled = false; this.moon.renderOrder = -5; this.g.add(this.moon); }
  }
  /** the last boss as a giant far away: a rig with the clips sleep, eyes, head, stand, and a mesh called *eyes */
  #figure(D, F) {
    this.kingAt = new THREE.Group(); const mk = this.kMat = this.far({ key: 'k', see: D.solid ? 2.4 : 0 /* the bean can stand right behind it */ }), k = assets.rigged(D.file, mk); this.eyeMat = new THREE.MeshBasicMaterial({ color: D.eyes, fog: false }); this.kingAt.add(k.root); this.king = k; this.mix = new THREE.AnimationMixer(k.root); this.act = {}; this.eye = [];
    for (const m of k.meshes) { m.castShadow = m.receiveShadow = false; if ((m.userData.name || m.name || m.parent.name).includes('eyes') || (m.parent.userData.name || '').includes('eyes') || m.geometry.attributes.position.count < 400) { m.material = this.eyeMat; this.eye.push(m); } }
    for (const n of POSES) { if (!k.clips[n]) continue; const a = this.act[n] = this.mix.clipAction(k.clips[n]); a.play(); a.weight = n === 'sleep' ? 1 : 0; }
    this.mMat = this.far(); if (D.mount) { this.mount = new THREE.Mesh(F(D.mount), this.mMat); this.kingAt.add(this.mount); } this.g.add(this.kingAt);
  }
  #clouds(F) {
    this.cMat = this.far({ key: 'c' }); this.clouds = new THREE.Group(); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    ['cloud_a', 'cloud_b', 'cloud_c'].forEach((n, j) => { const c = 6, I = new THREE.InstancedMesh(F(n), this.cMat, c); for (let i = 0; i < c; i++) { const k = j * c + i, a = (i + j / 3 + rnd(k) * .25) / c * 6.283, d = 330 + rnd(k, 2) * 330, s = 2.6 + rnd(k, 3) * 3.4; I.setMatrixAt(i, m4.compose(new V(Math.sin(a) * d, (12 + rnd(k, 4) * 95) * (d / 480), Math.cos(a) * d), q.setFromEuler(e.set(0, a + (rnd(k, 5) - .5) * .7, 0)), new V(s, s * (.75 + rnd(k, 6) * .5), s))); } I.frustumCulled = false; this.clouds.add(I); }); this.g.add(this.clouds);
  }
  #sea() {
    const R = [1, 18, 34, 52, 74, 100, 134, 180, 240, 320, 430, 580, 800, 1150], n = 46, p = [], ix = [], c = []; R.forEach((r, j) => { for (let i = 0; i < n; i++) { const k = j * n + i, a = (i + (j % 2) * .5 + (rnd(k) - .5) * .5) / n * 6.283, d = r * (1 + (rnd(k, 1) - .5) * .16); p.push(Math.sin(a) * d, (rnd(k, 2) ** 1.6 * 11 - 3) * Math.min(1.6, .5 + r / 260) * (r > 700 ? .5 : 1) - Math.max(0, 60 - r) * .5, Math.cos(a) * d); const w = rnd(k, 3) * .05; c.push(1 - w, 1 - w, 1, 1); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, d = a + n, f = b + n; j % 2 ? ix.push(a, d, b, b, d, f) : ix.push(a, d, f, a, f, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix);
    const m = facet({ key: 'sea', patch: s => { Object.assign(s.uniforms, { wLow: this.low }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wR = length(position.xz); transformed.y += sin(kbTime * .22 + position.x * .05 + position.z * .037) * min(3.2, wR * .02);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wLow;').replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, wLow, smoothstep(260., 1000., vFogDepth));'); } });
    this.sea = new THREE.Mesh(g, m); this.sea.frustumCulled = false; this.sea.renderOrder = -2; this.g.add(this.sea);
  }
  /** many small flat things in one mesh. make: { p: corners x y z, i: triangles }; vert: a main() that uses `position` (the corner) and `seed` (four random numbers per thing), sets vK (brightness), vC (colour) and gl_Position; frag: a main() with vC, vK and the uniform uA */
  quads(n, make, frag, vert, uniforms, blending = THREE.NormalBlending) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(make.p, 3)); g.setIndex(make.i); const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) s[i * 4 + j] = rnd(i, j + 9); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending, uniforms: { kbTime: facetUniforms.kbTime, ...uniforms }, vertexShader: 'attribute vec4 seed; uniform float kbTime; varying float vK; varying vec3 vC;' + vert, fragmentShader: 'varying float vK; varying vec3 vC; uniform float uA;' + frag }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.g.add(o); return o;
  }
  #stars() {
    const p = [0, 1, 0, .22, .22, 0, 1, 0, 0, .22, -.22, 0, 0, -1, 0, -.22, -.22, 0, -1, 0, 0, -.22, .22, 0], i = [0, 1, 7, 1, 2, 3, 3, 4, 5, 5, 6, 7, 1, 3, 5, 1, 5, 7];
    this.stars = this.quads(300, { p, i }, 'void main() { gl_FragColor = vec4(vC * vK, uA); }', `uniform float uA; void main() { float a = seed.x * 6.2832, h = .02 + seed.y * seed.y * .95; vec3 d = normalize(vec3(sin(a) * sqrt(1. - h * h), h, cos(a) * sqrt(1. - h * h))); vec3 x = normalize(cross(vec3(0., 1., 0.), d)), y = cross(d, x);
      float s = (1.2 + 5.5 * pow(seed.z, 7.)) * (.8 + .35 * sin(kbTime * (1. + seed.w * 2.) + seed.x * 40.)); vec3 p = cameraPosition + d * 1100. + (x * position.x + y * position.y) * s; vK = 1.1 + seed.w; vC = mix(vec3(.75, .85, 1.), vec3(1., .9, .8), step(.75, seed.w)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, { uA: { value: 0 } }, THREE.AdditiveBlending); this.stars.renderOrder = -6;
  }
  #aurora() {
    const p = [], k = [], ix = []; let o = 0; for (let b = 0; b < 3; b++) { const n = 30; for (let i = 0; i <= n; i++) { const u = i / n, a = (-1.5 + b * .55 + u * 2.3 + (i % 2 ? .02 : -.02)), d = 700 + b * 90 + (i % 2 ? 26 : -26) + Math.sin(u * 9 + b) * 70, lo = 95 + b * 55 + Math.sin(u * 7 + b * 2) * 26 + (i % 2 ? 12 : -12), hi = 95 + 60 * Math.sin(u * Math.PI) + rnd(i, b) * 30; for (const [v, h] of [[0, 0], [.28, .28], [1, 1]]) { p.push(Math.sin(a) * d, lo + hi * h, -Math.cos(a) * d); k.push(u, v, b); } if (i < n) for (let j = 0; j < 2; j++) { const q = o + i * 3 + j; ix.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } } o += (n + 1) * 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix);
    this.aurora = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { kbTime: facetUniforms.kbTime, uA: { value: 0 } },
      vertexShader: 'attribute vec3 k; uniform float kbTime; varying vec3 vK; varying vec3 vP; void main() { vK = k; vec3 p = position; float w = k.x * 11. + k.z * 2.; p.y += sin(kbTime * .35 + w) * 13. + k.y * sin(kbTime * .5 + w * 2.3) * 16.; p.x += sin(kbTime * .22 + w * .8) * 22.; vP = p; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; }',
      fragmentShader: `varying vec3 vK, vP; uniform float uA, kbTime; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float f = .62 + .38 * abs(n.x + n.z * .4), y = vK.y; float a = smoothstep(0., .10, y) * pow(1. - y, 1.6) * smoothstep(0., .12, vK.x) * smoothstep(1., .88, vK.x) * f * (.75 + .25 * sin(kbTime * .6 + floor(vK.x * 30.) * 1.7));
        vec3 c = mix(mix(vec3(.10, .95, .72), vec3(.18, .55, 1.), clamp(y * 1.7 + vK.z * .12, 0., 1.)), vec3(.95, .25, .85), smoothstep(.35, .95, y + vK.z * .1)); gl_FragColor = vec4(c * 1.05, a * uA); }` })); this.aurora.frustumCulled = false; this.aurora.renderOrder = -4; this.g.add(this.aurora);
  }
  /** every shape that this map uses is a mesh of its own; update() shows the one of the region */
  #air() {
    this.air = {}; for (const A of this.S.air) { const n = A.shape || 'leaf', G = SHAPES[n]; if (this.air[n]) continue;
      const u = { uA: { value: 1 }, uC0: { value: C('#fff') }, uC1: { value: C('#fff') }, uV: { value: new V() }, uS: { value: .1 }, uW: { value: 1 }, uB: { value: 0 }, uF: { value: G.face }, uMid: { value: new V() }, uSun: { value: new THREE.Color(1, 1, 1) } };
      const o = this.air[n] = this.quads(260, G, 'void main() { gl_FragColor = vec4(vC * vK, uA); }', `uniform vec3 uC0, uC1, uV, uMid, uSun; uniform float uS, uW, uB, uF; void main() { vec3 B = vec3(46., 15., 46.), o = seed.xyz * B + uV * kbTime * (.7 + .6 * seed.w) + vec3(sin(kbTime * .9 + seed.w * 30.), sin(kbTime * 1.3 + seed.x * 40.) * .4, cos(kbTime * .8 + seed.y * 30.)) * uW * .7;
      vec3 p = mod(o - uMid + B * .5, B) - B * .5, e = abs(p) / (B * .5); float f = smoothstep(1., .75, max(e.x, max(e.y, e.z))); float a = kbTime * (1. + seed.w * 2.) + seed.x * 30., b = kbTime * (.6 + seed.y) + seed.z * 30.; vec3 q = position * uS * (.6 + .8 * seed.w) * f; vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      if (uF < .5) { q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.xz; } else q = R * q.x + (uF < 1.5 ? U : vec3(0., 1., 0.)) * q.y;
      vK = (.85 + .3 * sin(a * 2.)) * (uB > 0. ? smoothstep(-.2, .9, sin(kbTime * uB * (.6 + seed.w) + seed.x * 40.)) : 1.); if (uB > 0. && vK < .05) q *= 0.; vC = mix(uC0, uC1, step(.5, seed.y)) * uSun; gl_Position = projectionMatrix * viewMatrix * vec4(uMid + p + q, 1.); }`, u); o.visible = false; }
  }
  #birds() {
    this.birdU = { uA: { value: 1 }, uMid: { value: new V() }, uCol: { value: C('#fff') } };
    this.birds = this.quads(11, { p: [0, 0, 1.1, 0, .12, -.9, 1.05, 0, -.15, 2.3, 0, -.75, -1.05, 0, -.15, -2.3, 0, -.75], i: [0, 2, 1, 2, 3, 1, 0, 1, 4, 4, 1, 5] }, 'void main() { gl_FragColor = vec4(vC * vK, uA); }', `uniform vec3 uMid, uCol; void main() { float g = floor(seed.w * 2.99), r = 72. + g * 26., a = kbTime * (.05 + g * .012) + g * 2.1 + seed.x * .55; vec3 c = uMid + vec3(sin(a) * r, 21. + g * 7. + seed.y * 6. + sin(kbTime * .4 + seed.z * 9.) * 1.5, cos(a) * r), f = vec3(cos(a), 0., -sin(a)), s = vec3(f.z, 0., -f.x); float w = abs(position.x);
      float k = sin(kbTime * (5. + seed.y * 2.) + seed.z * 9.) * (.35 + .65 * smoothstep(-.2, .5, sin(kbTime * .5 + seed.x * 9.))); vec3 p = c + (f * position.z + s * position.x * (1. - .12 * abs(k)) + vec3(0., position.y + w * k * .42, 0.)) * .8; vK = .86 + .2 * step(0., position.x) ; vC = uCol; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, this.birdU);
  }
  /** pose of the far figure; blends over a few seconds */
  setKing(s) { this.state = s; }
  update(dt, camera, goal) {
    const W = this.w, S = this.S, R = W.regions, t = this.t += Math.abs(goal - this.t) > 1.2 ? goal - this.t : (goal - this.t) * Math.min(1, dt * 1.8), i = Math.min(2, Math.floor(t)), f = t - i, mid = this.mid ||= new V(), E = W.engine; mid.copy(R[i].center).lerp(R[i + 1].center, f);
    if (this.king) this.#show(S.figure, dt, t, mid);
    // clouds and light of the night
    if (this.sea) { const a = S.sea[i], b = S.sea[i + 1]; this.sea.position.set(mid.x, mid.y - 31, mid.z); this.sea.material.color.setRGB(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); }
    if (this.clouds) { this.clouds.position.copy(mid); this.clouds.rotation.y = facetUniforms.kbTime.value * .0016; this.cMat.userData.far.set(at(S.clouds, t), mid.y - 40, 40, .3); }
    if (this.stars) { const a = at(S.stars, t); this.stars.material.uniforms.uA.value = a; this.stars.visible = a > .02; } if (this.aurora) { const a = at(S.aurora, t); this.aurora.material.uniforms.uA.value = a; this.aurora.visible = a > .02; this.aurora.position.copy(mid); }
    if (this.moon) { this.moon.visible = t > S.moon + .05; if (this.moon.visible) { const q = soft(Math.min(1, t - S.moon)); this.moon.position.set(mid.x - 330, mid.y + 40 + 215 * q, mid.z - 1000); this.moon.scale.setScalar(150); this.moon.material.opacity = q; this.moon.material.color.setScalar(1.05); } }
    // small things in the air
    if (this.air) { const j = Math.round(Math.min(3, Math.max(0, t))), A = S.air[j], h = Math.abs(t - j); for (const n in this.air) { const o = this.air[n], u = o.material.uniforms; o.visible = this.q > 0 && n === (A.shape || 'leaf'); if (!o.visible) continue;
      u.uC0.value.set(A.c[0]); u.uC1.value.set(A.c[1]); u.uV.value.fromArray(A.v); u.uS.value = A.s; u.uW.value = A.w; u.uB.value = A.blink || 0; u.uA.value = Math.min(1, (.5 - h) * 5) * (A.a ?? .95); if (A.own) u.uSun.value.setScalar(A.k ?? 1); else u.uSun.value.copy(E.sun.color).multiplyScalar(A.k ?? 1); u.uMid.value.copy(camera.position).lerp(E.focus, .45); u.uMid.value.y += 2.5; o.geometry.instanceCount = Math.round([0, 80, 170, 260][this.q ?? 2] * (A.n ?? 1)); } }
    if (this.birds) { const B = S.birds; this.birds.visible = t < B.until && this.q > 0; this.birdU.uMid.value.copy(mid); this.birdU.uCol.value.set(B.colors[t < .5 ? 0 : 1]); this.birdU.uA.value = Math.min(1, Math.max(0, (B.until - t) * 3)); }
  }
  /** far away the figure is bigger than it really is, so that it looks at us from everywhere; from region 2 on it sits where it really sits */
  #show(D, dt, t, mid) {
    const k = soft(Math.min(1, Math.max(0, t - 1))), T = this.w.throne.pos, [x, y, z] = D.far; this.kingAt.position.set(x + (T.x - x) * k, (y + D.lift * Math.min(1, t)) * (1 - k) + T.y * k, z + (T.z - z) * k); this.kingAt.scale.setScalar(D.size + (1 - D.size) * k); this.kingAt.rotation.y = (1 - k) * D.turn;
    if (this.mount) { this.mount.visible = t < D.until; this.mMat.userData.far.set(.42 + .58 * soft(Math.min(1, Math.max(0, (t - D.until + .6) * 1.8))), mid.y - 34, 46, .25); } this.kMat.userData.far.set(t < 1 ? .30 : .30 - .3 * k, -500, 1, .25);
    const n = this.state || 'sleep', gone = n === 'gone'; this.king.root.visible = !gone; for (const p in this.act) { const a = this.act[p], g = p === (gone ? 'stand' : n) ? 1 : 0; a.weight += Math.sign(g - a.weight) * Math.min(Math.abs(g - a.weight), dt / 2.6); } this.mix.update(dt);
    const open = n === 'sleep' ? 0 : 1; this.eyes += Math.sign(open - this.eyes) * Math.min(Math.abs(open - this.eyes), dt / 1.4); for (const e of this.eye) e.visible = !gone && this.eyes > .02; this.eyeMat.color.set(D.eyes).multiplyScalar(.3 + this.eyes * (2.6 + .5 * Math.sin(facetUniforms.kbTime.value * 1.3)));
  }
}
