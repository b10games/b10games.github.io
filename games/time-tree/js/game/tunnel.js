// The green time tunnel. When Sprig steps into the Time Tree's portal, the world falls away and the camera
// rushes down a tunnel of light: swirling emerald walls, clock-dial rings that turn as they pass, streaks of
// light, tumbling leaves and seeds, while the years count towards the age Sprig is going to. The next age is
// built while the tunnel plays (so it is also the loading screen). It ends in a bright light at the tunnel's
// mouth. The tunnel is its own little scene with its own camera; main.js draws it instead of the world.
import { THREE, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const LEN = 640, R = 7.5;
const TUBE_VS = `varying vec2 vUv; varying float vDepth;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const TUBE_FS = `uniform float uTime; uniform float uFlow; uniform vec3 uAccent; uniform float uExit; uniform float uGold; varying vec2 vUv; varying float vDepth;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * n2(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
void main(){
  float s = vUv.y * ${LEN}. + uFlow;                 // along the tunnel (moving towards the camera)
  float a = vUv.x * 6.2832 + s * .018 + uTime * .25;   // around it, with a twist
  vec2 q = vec2(a * 2.2, s * .035);
  float f = fbm(q + vec2(0., uTime * .2));
  float streak = pow(smoothstep(.5, .95, fbm(vec2(a * 5., s * .012) + f * 1.3)), 2.2);
  vec3 deep = mix(mix(vec3(.01, .07, .04), vec3(.03, .2, .12), f), mix(vec3(.09, .02, .08), vec3(.3, .1, .13), f), uGold);
  vec3 col = deep + mix(vec3(.15, 1., .48), vec3(1.15, .5, .16), uGold) * streak * 1.6 + mix(vec3(.5, 1., .7), vec3(1., .74, .46), uGold) * pow(f, 6.) * .9;
  // golden sparks that twinkle
  vec2 g = vec2(a * 9., s * .25); vec2 gi = floor(g); float r = h21(gi);
  float spark = step(.93, r) * smoothstep(.22, 0., length(fract(g) - .5)) * (.5 + .5 * sin(uTime * 9. + r * 60.));
  col += mix(vec3(1., .85, .4), uAccent, .5) * spark * 2.2;
  // bands of the destination's colour, more of them towards the end
  col += uAccent * pow(smoothstep(.6, 1., n2(vec2(a * 1.5, s * .02 - uTime))), 3.) * (.25 + uExit * 1.2);
  // the far end glows (the mouth of the tunnel)
  col = mix(col, mix(vec3(.8, 1., .85), vec3(1.05, .82, .55), uGold) * 1.6, smoothstep(120., 520., vDepth) * .85);
  gl_FragColor = vec4(col, 1.);
}`;
const GLOW_VS = `attribute vec3 color; varying vec3 vC; varying float vDepth; uniform float uSize;
void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_PointSize = uSize * 300. / max(1., vDepth); gl_Position = projectionMatrix * mv; }`;
const GLOW_FS = `varying vec3 vC; varying float vDepth; uniform float uGold;
void main(){ vec2 d = gl_PointCoord - .5; float k = smoothstep(.5, 0., length(d)); k *= k; float f = smoothstep(2., 10., vDepth) * (1. - smoothstep(300., 600., vDepth)); gl_FragColor = vec4(mix(vC, vec3(vC.g, vC.g * .62, vC.g * .3), uGold) * k * f, 1.); }`;
const LINE_VS = `attribute vec3 color; varying vec3 vC; varying float vDepth; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const LINE_FS = `varying vec3 vC; varying float vDepth; uniform float uGold; void main(){ float f = smoothstep(1., 12., vDepth) * (1. - smoothstep(260., 560., vDepth)); gl_FragColor = vec4(mix(vC, vec3(vC.g, vC.g * .6, vC.g * .3), uGold) * f, 1.); }`;
const RING_FS = `uniform vec3 uCol; uniform float uK; varying float vDepth; void main(){ float f = smoothstep(2., 16., vDepth) * (1. - smoothstep(300., 600., vDepth)); gl_FragColor = vec4(uCol * uK * f, 1.); }`;
const RING_VS = `varying float vDepth; void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const add = (o) => Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }, o);

// a clock face as a thin ring with ticks (12 big, 48 small)
function dialGeo(r) {
  const parts = [new THREE.TorusGeometry(r, 0.05, 6, 120)];
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, a = i / 60 * TAU, L = big ? 0.9 : 0.35;
    const b = new THREE.BoxGeometry(big ? 0.12 : 0.05, L, 0.05); b.translate(0, r - L / 2 - 0.12, 0); b.rotateZ(a); parts.push(b);
  }
  const g = new THREE.BufferGeometry(); const pos = [];
  for (const p of parts) { const n = p.index ? p.toNonIndexed() : p; pos.push(...n.attributes.position.array); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

const _gold = new THREE.Color('#ffb45a'), _leaf = new THREE.Color('#ffa66a');
export class Tunnel {
  constructor(app) {
    this.app = app; this.on = false;
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color('#020a06');
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1500);
    addEventListener('resize', () => { this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); });
    this.u = { uTime: { value: 0 }, uFlow: { value: 0 }, uAccent: { value: new THREE.Color('#ffd36b') }, uExit: { value: 0 }, uSize: { value: 0.5 }, uGold: { value: 0 } };
    // the walls
    const tg = new THREE.CylinderGeometry(R, R, LEN, 72, 1, true); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -LEN / 2 + 4);
    this.tube = new THREE.Mesh(tg, new THREE.ShaderMaterial({ vertexShader: TUBE_VS, fragmentShader: TUBE_FS, uniforms: this.u, side: THREE.BackSide, toneMapped: false, depthWrite: false }));
    this.tube.frustumCulled = false; S.add(this.tube);
    // clock rings and plain rings, spaced along the tunnel; they pass the camera and come round again
    const rg = new THREE.TorusGeometry(R - 0.6, 0.05, 6, 96);
    this.rings = new THREE.InstancedMesh(rg, new THREE.ShaderMaterial(add({ vertexShader: RING_VS, fragmentShader: RING_FS, uniforms: { uCol: { value: new THREE.Color('#5dffa8') }, uK: { value: 1.3 } } })), 24);
    this.dials = new THREE.InstancedMesh(dialGeo(R - 1.1), new THREE.ShaderMaterial(add({ vertexShader: RING_VS, fragmentShader: RING_FS, uniforms: { uCol: this.u.uAccent, uK: { value: 1.6 } } })), 8);
    for (const m of [this.rings, this.dials]) { m.frustumCulled = false; S.add(m); }
    this.gap = 26; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
    // sparks (points) and streaks (short lines along the tunnel)
    const r = rng(9), N = 1400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    this.pz = new Float32Array(N); this.pp = [];
    for (let i = 0; i < N; i++) {
      const a = r() * TAU, d = 1.2 + Math.sqrt(r()) * (R - 1.6), z = -r() * 560;
      pos.set([Math.cos(a) * d, Math.sin(a) * d, z], i * 3); this.pz[i] = z;
      const gold = r() < 0.22, c = gold ? [1, 0.82, 0.4] : r() < 0.5 ? [0.45, 1, 0.65] : [0.9, 1, 0.92];
      col.set(c, i * 3);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.points = new THREE.Points(pg, new THREE.ShaderMaterial(add({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, uniforms: this.u }))); this.points.frustumCulled = false; S.add(this.points);
    const M = 420, lp = new Float32Array(M * 6), lc = new Float32Array(M * 6); this.lz = new Float32Array(M); this.lxy = new Float32Array(M * 2);
    for (let i = 0; i < M; i++) {
      const a = r() * TAU, d = 2.5 + r() * (R - 3); this.lxy[i * 2] = Math.cos(a) * d; this.lxy[i * 2 + 1] = Math.sin(a) * d; this.lz[i] = -r() * 560;
      const c = r() < 0.3 ? [1, 0.85, 0.45] : [0.5, 1, 0.7]; lc.set(c, i * 6); lc.set(c.map(v => v * 0.1), i * 6 + 3);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    this.lines = new THREE.LineSegments(lg, new THREE.ShaderMaterial(add({ vertexShader: LINE_VS, fragmentShader: LINE_FS, uniforms: this.u }))); this.lines.frustumCulled = false; S.add(this.lines);
    // leaves and seeds, tumbling past
    const leaf = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, -0.5), new THREE.Vector2(0.28, -0.1), new THREE.Vector2(0.22, 0.25), new THREE.Vector2(0, 0.55), new THREE.Vector2(-0.22, 0.25), new THREE.Vector2(-0.28, -0.1)]));
    this.leaves = new THREE.InstancedMesh(leaf, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.95 }), 70);
    this.leafL = []; const lcol = new THREE.Color();
    for (let i = 0; i < 70; i++) {
      const a = r() * TAU, d = 1.5 + r() * (R - 2.5);
      this.leafL.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, z: -r() * 300, rx: r() * TAU, ry: r() * TAU, sx: (r() - 0.5) * 6, sy: (r() - 0.5) * 6, k: 0.4 + r() * 0.5, s: 0.6 + r() * 0.8 });
      this.leaves.setColorAt(i, lcol.set(r() < 0.25 ? '#ffd86b' : r() < 0.5 ? '#9dff8a' : '#53e07a').multiplyScalar(1.6));
    }
    this.leaves.frustumCulled = false; S.add(this.leaves);
    // the light at the end
    const eg = new THREE.CircleGeometry(R * 1.4, 48);
    this.exit = new THREE.Mesh(eg, new THREE.ShaderMaterial(add({ vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 vU; uniform float uK; void main(){ float d = length(vU - .5) * 2.; float k = pow(max(0., 1. - d), 1.6); gl_FragColor = vec4(vec3(.85, 1., .9) * k * uK * 3., 1.); }`, uniforms: { uK: { value: 0 } } })));
    this.exit.position.z = -420; this.exit.frustumCulled = false; S.add(this.exit);
    this.yearEl = document.getElementById('tunnelYear');
  }
  // from, to: { year, name } of the two ages
  begin(from, to) {
    this.on = true; this.t = 0; this.speed = 0; this.flow = 0; this.phase = 'go'; this.exitK = 0; this.from = from; this.to = to;
    this.u.uAccent.value.set(to.last ? '#ff9a5a' : to.year < from.year ? '#ffd36b' : '#6ff6ff');   // gold into the past, cyan into the future
    this.gold(from.last ? 1 : 0);
    this.u.uExit.value = 0; this.exit.material.uniforms.uK.value = 0; this.exit.position.z = -420;
    this.camera.fov = 70; this.camera.updateProjectionMatrix(); this.camera.position.set(0, 0, 0); this.camera.rotation.set(0, 0, 0);
    this.yearT = 0; this.showYear(from.last ? null : from.year, '');
    if (this.yearEl) this.yearEl.classList.add('on');
  }
  // behind the last year there is no more green: the walls turn to the colour of a late sun
  gold(k) { if (this.goldK === k) return; this.goldK = k; this.u.uGold.value = k; this.rings.material.uniforms.uCol.value.set('#5dffa8').lerp(_gold, k); this.leaves.material.color.set('#ffffff').lerp(_leaf, k); }
  // start the way out (when the next age is ready)
  leave() { if (this.phase === 'go') { this.phase = 'out'; this.outT = 0; } }
  end() { this.on = false; if (this.yearEl) this.yearEl.classList.remove('on'); }
  showYear(y, sub) {
    if (!this.yearEl) return;
    const s = y === null ? 'AFTER THE LAST YEAR' : 'YEAR ' + Math.round(y).toLocaleString('en-US');
    if (s !== this.lastYear) { this.lastYear = s; this.yearEl.querySelector('b').textContent = s; }
    if (sub !== undefined && sub !== this.lastSub) { this.lastSub = sub; this.yearEl.querySelector('span').textContent = sub; }
  }
  // dt: seconds; ready: the next age is built. Returns true once the tunnel has ended.
  update(dt) {
    if (!this.on) return true;
    this.t += dt; const u = this.u; u.uTime.value += dt;
    // speed: a rush at the start, steady in the middle, faster still at the end
    const want = this.phase === 'out' ? 260 : 150;
    this.speed = lerp(this.speed, want, 1 - Math.exp(-(this.phase === 'out' ? 2.5 : 1.4) * dt));
    const step = this.speed * dt; this.flow += step; u.uFlow.value = this.flow;
    // the years go by (eased; the last part waits for the way out)
    const span = this.to.year - this.from.year;
    if (this.phase === 'go') this.yearT = Math.min(0.94, this.yearT + dt / 6.5); else this.yearT = Math.min(1, this.yearT + dt * 0.9);
    const k = this.yearT < 0.5 ? 2 * this.yearT * this.yearT : 1 - Math.pow(-2 * this.yearT + 2, 2) / 2;
    // (the counter only has five digits. Behind 99,999 it has nothing more to say)
    if (this.to.last) this.gold(smooth(0.25, 0.8, this.yearT)); else if (this.from.last) this.gold(1 - smooth(0.12, 0.6, this.yearT));
    this.showYear((this.to.last && this.yearT > 0.97) || (this.from.last && this.yearT < 0.05) ? null : this.from.year + span * k, this.to.name);
    // rings and dials
    const ph = this.flow % this.gap;
    for (let i = 0; i < 24; i++) {
      const z = -(i * this.gap) + ph - 4, dial = i % 3 === 1;
      if (dial) { const j = (i - 1) / 3; this.e.set(0, 0, u.uTime.value * (j % 2 ? -0.6 : 0.45) + j); this.q.setFromEuler(this.e); this.m4.compose(new THREE.Vector3(0, 0, z), this.q, new THREE.Vector3(1, 1, 1)); this.dials.setMatrixAt(j, this.m4); this.rings.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); }
      else { const s = 1 + 0.03 * Math.sin(u.uTime.value * 3 + i); this.m4.makeScale(s, s, 1).setPosition(0, 0, z); this.rings.setMatrixAt(i, this.m4); }
    }
    this.rings.instanceMatrix.needsUpdate = true; this.dials.instanceMatrix.needsUpdate = true;
    // sparks
    const P = this.points.geometry.attributes.position;
    for (let i = 0; i < this.pz.length; i++) { let z = this.pz[i] + step * 0.9; if (z > 2) z -= 560; this.pz[i] = z; P.array[i * 3 + 2] = z; }
    P.needsUpdate = true;
    // streaks: longer the faster we go
    const L = this.lines.geometry.attributes.position, sl = clamp(this.speed * 0.045, 0.2, 12);
    for (let i = 0; i < this.lz.length; i++) {
      let z = this.lz[i] + step * 1.1; if (z > 4) z -= 560; this.lz[i] = z;
      const x = this.lxy[i * 2], y = this.lxy[i * 2 + 1];
      L.array.set([x, y, z, x, y, z - sl], i * 6);
    }
    L.needsUpdate = true;
    // leaves
    for (let i = 0; i < this.leafL.length; i++) {
      const f = this.leafL[i]; f.z += step * f.k; if (f.z > 3) { f.z -= 300; }
      f.rx += f.sx * dt; f.ry += f.sy * dt;
      this.e.set(f.rx, f.ry, 0); this.q.setFromEuler(this.e);
      this.m4.compose(new THREE.Vector3(f.x, f.y, f.z), this.q, new THREE.Vector3(f.s, f.s, f.s)); this.leaves.setMatrixAt(i, this.m4);
    }
    this.leaves.instanceMatrix.needsUpdate = true;
    // the camera sways and rolls a little; it widens its view as it speeds up
    const C = this.camera, sw = this.t;
    C.position.set(Math.sin(sw * 0.7) * 0.6, Math.cos(sw * 0.53) * 0.45, 0);
    C.rotation.set(Math.sin(sw * 0.4) * 0.03, Math.cos(sw * 0.33) * 0.03, Math.sin(sw * 0.5) * 0.12 + sw * 0.05);
    const fov = 70 + clamp(this.speed / 260, 0, 1) * 26; if (Math.abs(C.fov - fov) > 0.05) { C.fov = fov; C.updateProjectionMatrix(); }
    // the way out: the light at the end rushes in
    if (this.phase === 'out') {
      this.outT += dt; u.uExit.value = Math.min(1, this.outT / 1.2);
      this.exit.position.z = lerp(-420, -6, smooth(0, 1.4, this.outT));
      this.exit.material.uniforms.uK.value = smooth(0, 1.2, this.outT) * 1.5;
      if (this.outT > 1.5) return true;
    } else this.exit.material.uniforms.uK.value = 0.25;
    return false;
  }
}
