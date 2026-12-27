// Everything around the regions: the sea of clouds below, clouds, the King on his mountain, moon, stars, northern lights, and small things in the air.
// `t` is how far the bean has come: 0..3 = in region 0..3, in between = on a bridge.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { facet, facetUniforms } from '../core/facet.js';
import { plain } from './mats.js';

const V = THREE.Vector3, C = v => new THREE.Color(v), rnd = (k, s = 0) => { const v = Math.sin(k * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const at = (list, t) => { const i = Math.min(list.length - 2, Math.max(0, Math.floor(t))), k = Math.min(1, Math.max(0, t - i)); return list[i] + (list[i + 1] - list[i]) * k; };
const soft = k => k * k * (3 - 2 * k), POSES = ['sleep', 'eyes', 'head', 'stand'];
// what floats in the air of every region: colours, size, wind (x, y, z), wobble
const AIR = [{ c: ['#ff9d92', '#ffd0c2'], s: .105, v: [1.5, -.75, .9], w: 1 }, { c: ['#ffd58a', '#f0a254'], s: .05, v: [3.4, .12, 1.2], w: .5 }, { c: ['#ffffff', '#cfe6ff'], s: .07, v: [-1.0, -1.15, .5], w: .7 }, { c: ['#ffcf5a', '#ff8fb5'], s: .055, v: [.35, .55, .2], w: 1.2 }];

export class Sky {
  constructor(world) { this.w = world; this.g = new THREE.Group(); this.g.name = 'sky'; world.group.add(this.g); this.t = 0; this.eyes = 0; this.haze = { value: world.engine.scene.fog.color }; this.low = world.engine.skyU.low; }
  /** the look of far things: haze instead of fog, and they sink into the mist at the bottom */
  #far(o = {}) {
    const u = { wHaze: this.haze, wLow: this.low, wFar: { value: new THREE.Vector4(.4, -30, 50, 0) } }, m = facet({ ...o, key: 'far' + (o.key || ''), patch: s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <project_vertex>', '#include <project_vertex>\nvWy = (inverse(viewMatrix) * mvPosition).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWy; uniform vec3 wHaze, wLow; uniform vec4 wFar;').replace('#include <fog_fragment>', 'float wK = mix(wFar.x, 1., smoothstep(wFar.y + wFar.z, wFar.y, vWy)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(wHaze, wLow, wFar.w), wK);');
    } }); m.fog = false; m.userData.far = u.wFar.value; return m;
  }
  async load() {
    await Promise.all([assets.load('world_king'), assets.load('world_far')]); const F = n => { let m = null; assets.find('world_far', n).traverse(o => { if (o.isMesh && !m) m = o; }); return plain(m); };
    // the King
    this.kingAt = new THREE.Group(); const mk = this.kMat = this.#far({ key: 'k' }), k = assets.rigged('world_king', mk); this.eyeMat = new THREE.MeshBasicMaterial({ color: '#ff4d8d', fog: false }); this.kingAt.add(k.root); this.king = k; this.mix = new THREE.AnimationMixer(k.root); this.act = {};
    for (const m of k.meshes) { m.castShadow = m.receiveShadow = false; if ((m.name || m.parent.name).includes('eyes') || m.geometry.attributes.position.count < 400) { m.material = this.eyeMat; this.eye = m; } }
    for (const n of POSES) { const a = this.act[n] = this.mix.clipAction(k.clips[n]); a.play(); a.weight = n === 'sleep' ? 1 : 0; }
    this.mMat = this.#far(); this.mount = new THREE.Mesh(F('mountain'), this.mMat); this.kingAt.add(this.mount); this.g.add(this.kingAt);
    // clouds
    this.cMat = this.#far({ key: 'c' }); this.clouds = new THREE.Group(); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    ['cloud_a', 'cloud_b', 'cloud_c'].forEach((n, j) => { const c = 6, I = new THREE.InstancedMesh(F(n), this.cMat, c); for (let i = 0; i < c; i++) { const k = j * c + i, a = (i + j / 3 + rnd(k) * .25) / c * 6.283, d = 330 + rnd(k, 2) * 330, s = 2.6 + rnd(k, 3) * 3.4; I.setMatrixAt(i, m4.compose(new V(Math.sin(a) * d, (12 + rnd(k, 4) * 95) * (d / 480), Math.cos(a) * d), q.setFromEuler(e.set(0, a + (rnd(k, 5) - .5) * .7, 0)), new V(s, s * (.75 + rnd(k, 6) * .5), s))); } I.frustumCulled = false; this.clouds.add(I); }); this.g.add(this.clouds);
    this.#sea(); this.#stars(); this.#aurora(); this.#air(); this.#birds();
    this.moon = new THREE.Mesh(F('moon'), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true })); this.moon.frustumCulled = false; this.moon.renderOrder = -5; this.g.add(this.moon);
  }
  #sea() {
    const R = [1, 18, 34, 52, 74, 100, 134, 180, 240, 320, 430, 580, 800, 1150], n = 46, p = [], ix = [], c = []; R.forEach((r, j) => { for (let i = 0; i < n; i++) { const k = j * n + i, a = (i + (j % 2) * .5 + (rnd(k) - .5) * .5) / n * 6.283, d = r * (1 + (rnd(k, 1) - .5) * .16); p.push(Math.sin(a) * d, (rnd(k, 2) ** 1.6 * 11 - 3) * Math.min(1.6, .5 + r / 260) * (r > 700 ? .5 : 1) - Math.max(0, 60 - r) * .5, Math.cos(a) * d); const w = rnd(k, 3) * .05; c.push(1 - w, 1 - w, 1, 1); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, d = a + n, f = b + n; j % 2 ? ix.push(a, d, b, b, d, f) : ix.push(a, d, f, a, f, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix);
    const m = facet({ key: 'sea', patch: s => { Object.assign(s.uniforms, { wLow: this.low }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wR = length(position.xz); transformed.y += sin(kbTime * .22 + position.x * .05 + position.z * .037) * min(3.2, wR * .02);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wLow;').replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, wLow, smoothstep(260., 1000., vFogDepth));'); } });
    this.sea = new THREE.Mesh(g, m); this.sea.frustumCulled = false; this.sea.renderOrder = -2; this.g.add(this.sea);
  }
  #quads(n, make, frag, vert, uniforms, blending = THREE.NormalBlending) {        // many small flat things in one mesh; vert gets `vec2 q` (corner) and `vec4 s` (four random numbers) and sets `vec3 p` (world)
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(make.p, 3)); g.setIndex(make.i); const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) s[i * 4 + j] = rnd(i, j + 9); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending, uniforms: { kbTime: facetUniforms.kbTime, ...uniforms }, vertexShader: 'attribute vec4 seed; uniform float kbTime; varying float vK; varying vec3 vC;' + vert, fragmentShader: 'varying float vK; varying vec3 vC; uniform float uA;' + frag }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.g.add(o); return o;
  }
  #stars() {
    const p = [0, 1, 0, .22, .22, 0, 1, 0, 0, .22, -.22, 0, 0, -1, 0, -.22, -.22, 0, -1, 0, 0, -.22, .22, 0], i = [0, 1, 7, 1, 2, 3, 3, 4, 5, 5, 6, 7, 1, 3, 5, 1, 5, 7];
    this.stars = this.#quads(300, { p, i }, 'void main() { gl_FragColor = vec4(vC * vK, uA); }', `uniform float uA; void main() { float a = seed.x * 6.2832, h = .02 + seed.y * seed.y * .95; vec3 d = normalize(vec3(sin(a) * sqrt(1. - h * h), h, cos(a) * sqrt(1. - h * h))); vec3 x = normalize(cross(vec3(0., 1., 0.), d)), y = cross(d, x);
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
  #air() {
    const u = this.airU = { uA: { value: 1 }, uC0: { value: C('#fff') }, uC1: { value: C('#fff') }, uV: { value: new V() }, uS: { value: .1 }, uW: { value: 1 }, uMid: { value: new V() }, uSun: { value: new THREE.Color(1, 1, 1) } };
    this.air = this.#quads(170, { p: [0, 1, 0, .62, .1, .18, 0, -1, 0, -.62, .1, .18], i: [0, 1, 2, 0, 2, 3] }, 'void main() { gl_FragColor = vec4(vC * vK, uA); }', `uniform vec3 uC0, uC1, uV, uMid, uSun; uniform float uS, uW; void main() { vec3 B = vec3(46., 15., 46.), o = seed.xyz * B + uV * kbTime * (.7 + .6 * seed.w) + vec3(sin(kbTime * .9 + seed.w * 30.), sin(kbTime * 1.3 + seed.x * 40.) * .4, cos(kbTime * .8 + seed.y * 30.)) * uW * .7;
      vec3 p = mod(o - uMid + B * .5, B) - B * .5, e = abs(p) / (B * .5); float f = smoothstep(1., .75, max(e.x, max(e.y, e.z))); float a = kbTime * (1. + seed.w * 2.) + seed.x * 30., b = kbTime * (.6 + seed.y) + seed.z * 30.; vec3 q = position * uS * (.6 + .8 * seed.w) * f; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.xz;
      vK = .85 + .3 * sin(a * 2.); vC = mix(uC0, uC1, step(.5, seed.y)) * uSun; gl_Position = projectionMatrix * viewMatrix * vec4(uMid + p + q, 1.); }`, u);
  }
  #birds() {
    this.birdU = { uA: { value: 1 }, uMid: { value: new V() }, uCol: { value: C('#fff') } };
    this.birds = this.#quads(11, { p: [0, 0, 1.1, 0, .12, -.9, 1.05, 0, -.15, 2.3, 0, -.75, -1.05, 0, -.15, -2.3, 0, -.75], i: [0, 2, 1, 2, 3, 1, 0, 1, 4, 4, 1, 5] }, 'void main() { gl_FragColor = vec4(vC * vK, uA); }', `uniform vec3 uMid, uCol; void main() { float g = floor(seed.w * 2.99), r = 72. + g * 26., a = kbTime * (.05 + g * .012) + g * 2.1 + seed.x * .55; vec3 c = uMid + vec3(sin(a) * r, 21. + g * 7. + seed.y * 6. + sin(kbTime * .4 + seed.z * 9.) * 1.5, cos(a) * r), f = vec3(cos(a), 0., -sin(a)), s = vec3(f.z, 0., -f.x); float w = abs(position.x);
      float k = sin(kbTime * (5. + seed.y * 2.) + seed.z * 9.) * (.35 + .65 * smoothstep(-.2, .5, sin(kbTime * .5 + seed.x * 9.))); vec3 p = c + (f * position.z + s * position.x * (1. - .12 * abs(k)) + vec3(0., position.y + w * k * .42, 0.)) * .8; vK = .86 + .2 * step(0., position.x) ; vC = uCol; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, this.birdU);
  }
  /** pose of the King; blends over a few seconds */
  setKing(s) { this.state = s; }
  update(dt, camera, goal) {
    const W = this.w, R = W.regions, t = this.t += Math.abs(goal - this.t) > 1.2 ? goal - this.t : (goal - this.t) * Math.min(1, dt * 1.8), i = Math.min(2, Math.floor(t)), f = t - i, mid = this.mid ||= new V(); mid.copy(R[i].center).lerp(R[i + 1].center, f); const E = W.engine;
    // the King: far away he is bigger than he really is, so that he looks at us from everywhere; from region 2 on he sits where he really sits
    const k = soft(Math.min(1, Math.max(0, t - 1))), T = W.throne.pos, S = 4 - 3 * k; this.kingAt.position.set(-128 + (T.x + 128) * k, (26 + 14 * Math.min(1, t)) * (1 - k) + T.y * k, -900 + (T.z + 900) * k); this.kingAt.scale.setScalar(S); this.kingAt.rotation.y = (1 - k) * .12;
    this.mount.visible = t < 1.75; this.mMat.userData.far.set(.42 + .58 * soft(Math.min(1, Math.max(0, (t - 1.15) * 1.8))), mid.y - 34, 46, .25); this.kMat.userData.far.set(t < 1 ? .30 : .30 - .3 * k, -500, 1, .25);
    const n = this.state || 'sleep', gone = n === 'gone'; this.king.root.visible = !gone; for (const p of POSES) { const a = this.act[p], g = p === (gone ? 'stand' : n) ? 1 : 0; a.weight += Math.sign(g - a.weight) * Math.min(Math.abs(g - a.weight), dt / 2.6); } this.mix.update(dt);
    const open = n === 'sleep' ? 0 : 1; this.eyes += Math.sign(open - this.eyes) * Math.min(Math.abs(open - this.eyes), dt / 1.4); this.eye.visible = !gone && this.eyes > .02; this.eyeMat.color.set('#ff4d8d').multiplyScalar(.3 + this.eyes * (2.6 + .5 * Math.sin(facetUniforms.kbTime.value * 1.3)));
    // clouds and light of the night
    this.sea.position.set(mid.x, mid.y - 31, mid.z); this.sea.material.color.setRGB(at([.70, .74, 1, 1], t), at([.70, .66, 1, 1], t), at([.80, .62, 1, 1], t)); this.clouds.position.copy(mid); this.clouds.rotation.y = facetUniforms.kbTime.value * .0016; this.cMat.userData.far.set(at([.30, .42, .42, .5], t), mid.y - 40, 40, .3);
    this.stars.material.uniforms.uA.value = at([0, 0, .55, 1], t); this.stars.visible = t > 1.05; this.aurora.material.uniforms.uA.value = at([0, 0, .62, .34], t); this.aurora.visible = t > 1.05; this.aurora.position.copy(mid);
    this.moon.visible = t > 2.05; if (this.moon.visible) { const q = soft(Math.min(1, t - 2)); this.moon.position.set(mid.x - 330, mid.y + 40 + 215 * q, mid.z - 1000); this.moon.scale.setScalar(150); this.moon.material.opacity = q; this.moon.material.color.setScalar(1.05); }
    // small things in the air
    const u = this.airU, j = Math.round(Math.min(3, Math.max(0, t))), A = AIR[j], h = Math.abs(t - j); u.uC0.value.set(A.c[0]); u.uC1.value.set(A.c[1]); u.uV.value.fromArray(A.v); u.uS.value = A.s; u.uW.value = A.w; u.uA.value = Math.min(1, (.5 - h) * 5) * .95; u.uSun.value.copy(E.sun.color).multiplyScalar(j === 3 ? 1.6 : j === 2 ? 1.15 : .95); u.uMid.value.copy(camera.position).lerp(E.focus, .45); u.uMid.value.y += 2.5; this.air.visible = this.q > 0; this.air.geometry.instanceCount = [0, 80, 170, 170][this.q ?? 2];
    this.birds.visible = t < 1.7 && this.q > 0; this.birdU.uMid.value.copy(mid); this.birdU.uCol.value.set(t < .5 ? '#f4efe6' : '#5a2f3a'); this.birdU.uA.value = Math.min(1, Math.max(0, (1.7 - t) * 3));
  }
}
