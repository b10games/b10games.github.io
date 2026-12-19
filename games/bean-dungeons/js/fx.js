// Effects: glowing slash trails that follow the blade, big crescent slashes, shockwaves, energy domes,
// light pillars, lightning, ground telegraphs, spikes bursting from the ground, flashes of light and lots
// of particles (sparks, embers, smoke, goo, ice shards, petals, souls...). All particles are drawn in two
// draw calls (glowing and normal). Damage numbers are little HTML labels that follow the world.
import { THREE, rand, clamp, lerp, fxLayer, DEG, TAU, T, G } from './engine.js';

// ---------- textures ----------
function atlasTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');   // 4 x 8 frames of 64 px
  const fr = (i, f) => { g.save(); g.translate((i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 32); f(); g.restore(); };
  const rad = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  g.clearRect(0, 0, 256, 512);
  fr(0, () => { g.fillStyle = rad(30, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); });
  fr(1, () => { g.scale(1, 0.18); g.fillStyle = rad(30, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.arc(0, 0, 31, 0, 7); g.fill(); });
  fr(2, () => { g.fillStyle = rad(30, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); g.fillStyle = '#fff'; for (const r of [0, Math.PI / 2]) { g.save(); g.rotate(r); g.beginPath(); g.moveTo(-31, 0); g.quadraticCurveTo(0, 3, 31, 0); g.quadraticCurveTo(0, -3, -31, 0); g.fill(); g.restore(); } });
  fr(3, () => { for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 8 + (i % 3) * 3; g.fillStyle = rad(18, [[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]); g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.restore(); } });
  fr(4, () => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.shadowColor = '#fff'; g.shadowBlur = 6; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.stroke(); });
  fr(5, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(22, -14, 18, 16, 0, 26); g.bezierCurveTo(-18, 16, -22, -14, 0, -26); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, -27); g.lineTo(-6, -18); g.lineTo(6, -18); g.fill(); });
  fr(6, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -28); g.lineTo(11, 0); g.lineTo(0, 28); g.lineTo(-11, 0); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(0, -28); g.lineTo(11, 0); g.lineTo(0, 28); g.fill(); });
  fr(7, () => { g.fillStyle = rad(26, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(18, -6, 20, 18, 0, 26); g.bezierCurveTo(-20, 18, -18, -6, 0, -30); g.fill(); });
  fr(8, () => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-8, -9, 6, 4, -0.6, 0, 7); g.fill(); });
  fr(9, () => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 11, 26, 0.5, 0, 7); g.fill(); });
  fr(10, () => { g.fillStyle = rad(26, [[0, 'rgba(255,255,255,1)'], [0.6, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.arc(0, -6, 18, Math.PI, 0); g.lineTo(18, 14); for (let i = 0; i < 4; i++) g.lineTo(12 - i * 10, i % 2 ? 22 : 12); g.lineTo(-18, 14); g.fill(); g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.arc(-7, -6, 4, 0, 7); g.arc(7, -6, 4, 0, 7); g.fill(); });
  fr(11, () => { g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 26); g.moveTo(-7, -18); g.lineTo(0, -12); g.lineTo(7, -18); g.moveTo(-7, 18); g.lineTo(0, 12); g.lineTo(7, 18); g.stroke(); g.restore(); } });
  fr(12, () => { g.fillStyle = '#fff'; g.fillRect(-16, -16, 32, 32); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-16, 4, 32, 12); });
  fr(13, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 18 + Math.sin(i * 2.7) * 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-6, -6, 5, 0, 7); g.fill(); });
  fr(14, () => { g.strokeStyle = '#fff'; g.lineWidth = 4; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath(); g.moveTo(-26, -6); g.lineTo(-10, 6); g.lineTo(-2, -10); g.lineTo(10, 8); g.lineTo(26, -4); g.stroke(); });
  fr(15, () => { g.fillStyle = '#fff'; g.fillRect(-7, -22, 14, 44); g.fillRect(-22, -7, 44, 14); });
  // 16 music note, 17 feather, 18 paper crane, 19 hexagon, 20 shell
  fr(16, () => { g.fillStyle = g.strokeStyle = '#fff'; g.save(); g.translate(-6, 15); g.rotate(-0.45); g.beginPath(); g.ellipse(0, 0, 11, 7.5, 0, 0, TAU); g.fill(); g.restore(); g.lineWidth = 4.5; g.beginPath(); g.moveTo(4, 13); g.lineTo(4, -24); g.stroke(); g.beginPath(); g.moveTo(4, -25); g.quadraticCurveTo(10, -14, 20, -12); g.quadraticCurveTo(14, -6, 16, 3); g.quadraticCurveTo(10, -9, 4, -11); g.fill(); });
  fr(17, () => { g.fillStyle = g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, -27); g.bezierCurveTo(15, -15, 12, 12, 2, 26); g.lineTo(-1, 26); g.bezierCurveTo(-13, 10, -12, -16, 0, -27); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -23); g.lineTo(0, 25); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, -10 + i * 9); g.lineTo(10, -17 + i * 9); g.stroke(); } g.globalCompositeOperation = 'source-over'; });
  fr(18, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-28, -1); g.lineTo(-7, 3); g.lineTo(-3, -25); g.lineTo(6, 2); g.lineTo(27, -15); g.lineTo(15, 6); g.lineTo(5, 13); g.lineTo(-11, 11); g.closePath(); g.fill(); });
  fr(19, () => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.shadowColor = '#fff'; g.shadowBlur = 6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); } g.closePath(); g.stroke(); });
  fr(20, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-7, 22); g.lineTo(-7, -8); g.quadraticCurveTo(-7, -24, 0, -27); g.quadraticCurveTo(7, -24, 7, -8); g.lineTo(7, 22); g.closePath(); g.fill(); g.fillRect(-9, 16, 18, 6); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const PF = { dot: 0, spark: 1, star: 2, smoke: 3, ring: 4, petal: 5, shard: 6, flame: 7, bubble: 8, leaf: 9, soul: 10, snow: 11, chunk: 12, goo: 13, zap: 14, plus: 15, note: 16, feather: 17, crane: 18, hex: 19, shell: 20 };
let NOISE = null;
function noiseTex() {
  if (NOISE) return NOISE;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 220; i++) { const y = Math.random() * 64, x = Math.random() * 256, w = 30 + Math.random() * 120, h = 1 + Math.random() * 5; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.25 + Math.random() * 0.6})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillRect(x - 256, y, w, h); }
  NOISE = new THREE.CanvasTexture(c); NOISE.wrapS = NOISE.wrapT = THREE.RepeatWrapping;
  return NOISE;
}

// ---------- the energy shader (trails, crescents, rings) ----------
// tv.x = along (0 = newest / start of the arc), tv.y = across (0 = inner/base, 1 = outer/tip)
const E_VS = `attribute vec2 tv; varying vec2 vT; void main(){ vT = tv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const E_FS = `uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform float time; uniform float alpha; uniform float head; uniform float tail; uniform float mode; uniform sampler2D tNoise;
varying vec2 vT;
void main(){
  float age;
  if (mode < 0.5) age = vT.x;                              // trail: x is already the age
  else if (mode < 1.5) { age = (head - vT.x) / tail; if (age < 0. || age > 1.) discard; }   // crescent: a moving head with a tail behind it
  else age = abs(vT.x - 0.5) * 1.5;                        // flying crescent: brightest in the middle
  float s = vT.y;
  float n = texture2D(tNoise, vec2(vT.x * 1.4 - time * 0.9, s * 0.8 + age * 0.3)).r;
  float fade = pow(1. - age, 1.35);
  float across = smoothstep(0.0, 0.45, s);
  float hot = smoothstep(0.72, 1.0, s) * (1. - age);
  vec3 col = mix(c2, c1, smoothstep(0.05, 0.75, s + n * 0.35 - age * 0.35));
  col = mix(col, c0, clamp(hot * 1.6 + smoothstep(0.93, 1.0, s) * 0.8, 0., 1.));
  float a = fade * across * (0.5 + 0.75 * n) * alpha;
  a *= smoothstep(1.0, 0.94, s) * 0.6 + 0.4;
  gl_FragColor = vec4(col * 1.25, clamp(a, 0., 1.));
}`;
export function energyMat(cols, mode = 0) {
  return new THREE.ShaderMaterial({
    vertexShader: E_VS, fragmentShader: E_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c0: { value: new THREE.Color(cols[0]) }, c1: { value: new THREE.Color(cols[1]) }, c2: { value: new THREE.Color(cols[2]) }, time: { value: 0 }, alpha: { value: 1 }, head: { value: 0 }, tail: { value: 0.5 }, mode: { value: mode }, tNoise: { value: noiseTex() } }
  });
}
// soft additive glow with a fresnel rim (domes, orbs, pillars)
const F_VS = `varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const F_FS = `uniform vec3 col; uniform vec3 rim; uniform float alpha; uniform float time; uniform float vfade; uniform sampler2D tNoise; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){ float f = 1. - abs(dot(vN, vV)); float n = texture2D(tNoise, vec2(vUv.x * 2. + time * 0.3, vUv.y * 1.5 - time * 0.8)).r;
  float a = (pow(f, 1.6) * 0.9 + 0.12 + n * 0.25) * alpha; if (vfade > 0.) a *= smoothstep(1., 1. - vfade, vUv.y) * smoothstep(0., 0.08, vUv.y);
  vec3 c = mix(col, rim, pow(f, 2.)); gl_FragColor = vec4(c * 1.2, clamp(a, 0., 1.)); }`;
export function glowMat(col, rim, vfade = 0) {
  return new THREE.ShaderMaterial({ vertexShader: F_VS, fragmentShader: F_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { col: { value: new THREE.Color(col) }, rim: { value: new THREE.Color(rim || '#ffffff') }, alpha: { value: 1 }, time: { value: 0 }, vfade: { value: vfade }, tNoise: { value: noiseTex() } } });
}
// ground telegraph: a red warning area that fills up before the hit lands
const D_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const D_FS = `uniform vec3 col; uniform float fill; uniform float alpha; uniform float shape; uniform float time; uniform float hole; varying vec2 vUv;
void main(){
  float d, edge;
  if (shape < 0.5) { d = length(vUv - 0.5) * 2.; if (d > 1. || d < hole) discard; edge = smoothstep(0.86, 0.96, d) * (1. - smoothstep(0.98, 1., d)); if (hole > 0.) edge = max(edge, 1. - smoothstep(hole + 0.012, hole + 0.05, d)); }
  else { vec2 q = abs(vUv - 0.5) * 2.; d = vUv.y; edge = max(smoothstep(0.9, 0.97, q.x), smoothstep(0.94, 0.99, q.y)); }
  float inner = shape < 0.5 ? step(d, hole + fill * (1. - hole)) : step(vUv.y, fill);
  float stripes = 0.5 + 0.5 * sin((vUv.x + vUv.y) * 40. - time * 6.);
  float a = (edge * 0.9 + inner * (0.22 + stripes * 0.08) + 0.08) * alpha;
  gl_FragColor = vec4(col, a);
}`;

// ---------- particles ----------
const P_VS = `attribute vec3 iPos; attribute vec4 iCol; attribute vec3 iVel; attribute vec3 iMisc;
varying vec4 vCol; varying vec2 vUv;
void main(){
  vCol = iCol;
  float frame = iMisc.z; vec2 cell = vec2(mod(frame, 4.), floor(frame / 4.));
  vUv = vec2((cell.x + position.x + 0.5) / 4., (cell.y + position.y + 0.5) / 8.); vUv.y = 1. - vUv.y;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.);
  vec2 q = position.xy * iMisc.x;
  vec3 vv = (modelViewMatrix * vec4(iVel, 0.)).xyz;
  float sl = length(vv.xy);
  if (sl > 0.001) { vec2 d = vv.xy / sl; vec2 n = vec2(-d.y, d.x); q = d * position.x * (iMisc.x + sl * iMisc.y) + n * position.y * iMisc.x; }
  else { float c = cos(iMisc.y), s = sin(iMisc.y); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
  mv.xy += q;
  gl_Position = projectionMatrix * mv;
}`;
const P_FS = `uniform sampler2D map; varying vec4 vCol; varying vec2 vUv;
void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vCol.a; if (a < 0.01) discard; gl_FragColor = vec4(vCol.rgb * t.rgb, a); }`;

class Pool {
  constructor(scene, max, additive, tex) {
    this.max = max; this.n = 0; this.list = [];
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.aPos.setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aCol.setUsage(THREE.DynamicDrawUsage);
    this.aVel = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.aVel.setUsage(THREE.DynamicDrawUsage);
    this.aMisc = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.aMisc.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iCol', this.aCol); g.setAttribute('iVel', this.aVel); g.setAttribute('iMisc', this.aMisc);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ vertexShader: P_VS, fragmentShader: P_FS, uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; fxLayer(this.mesh); this.mesh.renderOrder = additive ? 3 : 2;
    scene.add(this.mesh); this.g = g;
  }
  update(dt) {
    const L = this.list; let w = 0;
    const P = this.aPos.array, C = this.aCol.array, V = this.aVel.array, M = this.aMisc.array;
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; p.t += dt;
      if (p.t >= p.life) continue;
      if (p.hm && p.t > p.hm && HOME.on) {     // a coin flying home to you: it speeds up until it reaches you
        const dx = HOME.x - p.x, dy = HOME.y - p.y, dz = HOME.z - p.z, d = Math.hypot(dx, dy, dz) || 1, a = (50 + (p.t - p.hm) * 160) * dt / d;
        p.vx += dx * a; p.vy += dy * a + p.g * dt; p.vz += dz * a; const dd = Math.exp(-5 * dt); p.vx *= dd; p.vy *= dd; p.vz *= dd;
        p.life = p.t / 0.3 + 0.001;
        if (d < 0.6 || p.t > 3) { HOME.got++; continue; }
      }
      const k = p.t / p.life;
      p.vy -= p.g * dt; const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy *= dr; p.vz *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
      p.rot += p.vr * dt;
      L[w++] = p;
      if (w > this.max) continue;
      const j = w - 1;
      P[j * 3] = p.x; P[j * 3 + 1] = p.y; P[j * 3 + 2] = p.z;
      const fade = k < p.fin ? k / p.fin : 1 - Math.pow((k - p.fin) / (1 - p.fin), p.fpow);
      C[j * 4] = p.r; C[j * 4 + 1] = p.gg; C[j * 4 + 2] = p.b; C[j * 4 + 3] = p.a * clamp(fade, 0, 1);
      const sz = lerp(p.s0, p.s1, k);
      if (p.st) { V[j * 3] = p.vx * p.st; V[j * 3 + 1] = p.vy * p.st; V[j * 3 + 2] = p.vz * p.st; M[j * 3 + 1] = 1; }
      else { V[j * 3] = V[j * 3 + 1] = V[j * 3 + 2] = 0; M[j * 3 + 1] = p.rot; }
      M[j * 3] = sz; M[j * 3 + 2] = p.f;
    }
    L.length = w;
    this.g.instanceCount = Math.min(w, this.max);
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aVel.needsUpdate = this.aMisc.needsUpdate = true;
  }
}

// ---------- slash trail (follows a blade) ----------
class Trail {
  constructor(fx, cols, life = 0.2) {
    this.fx = fx; this.life = life; this.N = 96; this.s = []; this.strokes = [[]];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.N * 2 * 3 * 2); this.tv = new Float32Array(this.N * 2 * 2 * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tv', new THREE.BufferAttribute(this.tv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.N * 2 * 6), 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = energyMat(cols, 0);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; fxLayer(this.mesh); this.mesh.renderOrder = 4;
    fx.scene.add(this.mesh); this.g = g;
    this.extra = 1.12;
  }
  setCols(cols) { this.mat.uniforms.c0.value.set(cols[0]); this.mat.uniforms.c1.value.set(cols[1]); this.mat.uniforms.c2.value.set(cols[2]); }
  // the bean feeds samples: (i, base, tip) or (-1) to end the stroke
  sink(i, base, tip) {
    if (i < 0) { for (const st of this.strokes) st.ended = true; return; }
    let st = this.strokes[i];
    if (!st || st.ended) st = this.strokes[i] = [];
    const t = this.fx.time;
    const tipX = base.x + (tip.x - base.x) * this.extra, tipY = base.y + (tip.y - base.y) * this.extra, tipZ = base.z + (tip.z - base.z) * this.extra;
    st.push({ bx: base.x, by: base.y, bz: base.z, tx: tipX, ty: tipY, tz: tipZ, t });
    if (st.length > this.N / 2) st.shift();
    if (!this.s.includes(st)) this.s.push(st);
  }
  update() {
    const now = this.fx.time; let v = 0, ix = 0; const idx = this.g.index.array;
    this.s = this.s.filter(st => st.length && now - st[st.length - 1].t < this.life);
    for (const st of this.s) {
      while (st.length > 1 && now - st[0].t > this.life) st.shift();
      const v0 = v;
      for (const p of st) {
        if (v >= this.N * 2 - 2) break;
        const age = clamp((now - p.t) / this.life, 0, 1);
        this.pos.set([p.bx, p.by, p.bz, p.tx, p.ty, p.tz], v * 3);
        this.tv.set([age, 0, age, 1], v * 2);
        v += 2;
      }
      for (let k = v0; k + 3 < v; k += 2) { idx[ix++] = k; idx[ix++] = k + 1; idx[ix++] = k + 3; idx[ix++] = k; idx[ix++] = k + 3; idx[ix++] = k + 2; }
    }
    this.g.setDrawRange(0, ix);
    this.g.attributes.position.needsUpdate = true; this.g.attributes.tv.needsUpdate = true; this.g.index.needsUpdate = true;
    this.mat.uniforms.time.value = now;
  }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}

// crescent geometry: along 0..1 sweeps an angle, across 0..1 from inner to outer edge, pointed at both ends
function crescentGeo(segs = 48) {
  const pos = [], tv = [], idx = [];
  for (let i = 0; i <= segs; i++) { const u = i / segs; for (let j = 0; j <= 1; j++) { pos.push(0, 0, 0); tv.push(u, j); } }
  for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tv', new THREE.Float32BufferAttribute(tv, 2)); g.setIndex(idx);
  return g;
}
function shapeCrescent(g, r0, r1, span, taper = 0.65, segs = 48) {
  const p = g.attributes.position;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, a = u * span, w = Math.pow(Math.sin(Math.PI * clamp(u * 1.08, 0, 1)), taper);
    const ri = r1 - (r1 - r0) * w;
    p.setXYZ(i * 2, Math.sin(a) * ri, 0, Math.cos(a) * ri); p.setXYZ(i * 2 + 1, Math.sin(a) * r1, 0, Math.cos(a) * r1);
  }
  p.needsUpdate = true; g.computeBoundingSphere();
}
const RING_GEO = new THREE.RingGeometry(0.82, 1, 64, 1);
{ const tv = [], u = RING_GEO.attributes.uv; for (let i = 0; i < u.count; i++) { const x = RING_GEO.attributes.position.getX(i), y = RING_GEO.attributes.position.getY(i); tv.push(Math.atan2(y, x) / TAU + 0.5, (Math.hypot(x, y) - 0.82) / 0.18); } RING_GEO.setAttribute('tv', new THREE.Float32BufferAttribute(tv, 2)); }
const DISC_GEO = new THREE.CircleGeometry(1, 40);
const SPHERE_GEO = new THREE.SphereGeometry(1, 28, 18);
const CYL_GEO = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); CYL_GEO.translate(0, 0.5, 0);
const CONE_GEO = new THREE.ConeGeometry(1, 1, 5); CONE_GEO.translate(0, 0.5, 0);
const PLANE_GEO = new THREE.PlaneGeometry(1, 1); PLANE_GEO.rotateX(-Math.PI / 2);

const COLS = { fire: ['#fff3c4', '#ff9a2a', '#ff3a10'], poison: ['#f0ffd0', '#7dff4a', '#1f8e3a'], ice: ['#ffffff', '#8ae8ff', '#3a6bff'], shock: ['#ffffff', '#fff27a', '#3a8aff'], bleed: ['#ffe0e0', '#ff3a3a', '#7a0a1a'], blast: ['#fff6d8', '#ffb43a', '#ff4a1a'], void: ['#f6e8ff', '#b46bff', '#4a148c'], holy: ['#ffffff', '#ffe98a', '#ffb43a'], normal: ['#ffffff', '#cfe8ff', '#7aa6ff'], wind: ['#f4fff8', '#8affc8', '#1f9a7a'], sonic: ['#ffffff', '#ff5ab8', '#2ad8ff'] , water: ['#f4ffff', '#6ae4ff', '#1a7ad8'], time: ['#fffbe8', '#ffd86a', '#2ad8c8'], paint: ['#ffffff', '#ff4ad8', '#4a6aff'] };
export const ELEM_COLS = COLS;
// where coins fly to (the game moves it onto your bean every frame) and how many arrived since it last looked
const HOME = { on: false, x: 0, y: 1, z: 0, got: 0 };

export class FX {
  constructor(scene, camera, quality = 'high') {
    this.scene = scene; this.camera = camera; this.time = 0; this.q = 1;
    const tex = atlasTex();
    this.add = new Pool(scene, 4200, true, tex); this.alpha = new Pool(scene, 2600, false, tex);     // (room for Ultra High's extra particles)
    this.trails = []; this.effects = []; this.lights = []; this.nums = [];
    this.setQuality(quality);
    this.numLayer = document.getElementById('nums');
    this.lightReq = []; this.home = HOME;
  }
  setQuality(q) { this.q = { uhigh: 1.6, high: 1, fast: 0.6, ultra: 0.35 }[q] ?? 1; }
  n(k) { return Math.max(1, Math.round(k * this.q)); }

  // ---------- raw particle ----------
  // o: { x,y,z, vx,vy,vz, life, s0, s1, col, a, f (frame), g (gravity), drag, rot, vr, st (stretch), add, fin, fpow, floor }
  spawn(o) {
    const pool = o.add === false ? this.alpha : this.add;
    if (pool.list.length >= pool.max) return;
    const c = new THREE.Color(o.col || '#ffffff');
    pool.list.push({ x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, t: 0, life: o.life || 0.6, s0: o.s0 ?? o.s ?? 0.3, s1: o.s1 ?? o.s0 ?? o.s ?? 0.3,
      r: c.r, gg: c.g, b: c.b, a: o.a ?? 1, f: o.f ?? 0, g: o.g || 0, drag: o.drag || 0, rot: o.rot ?? rand(0, TAU), vr: o.vr || 0, st: o.st || 0, fin: o.fin ?? 0.08, fpow: o.fpow ?? 1.4, floor: o.floor, hm: o.hm || 0 });
  }

  // ---------- particle bursts ----------
  burst(type, x, y, z, o = {}) {
    const n = (k) => this.n(k * (o.k || 1)), s = o.scale || 1, col = o.col;
    switch (type) {
      case 'hit': {   // weapon hit: white-hot flash + sparks in the weapon's colours
        const C = o.cols || COLS.normal;
        this.spawn({ x, y, z, life: 0.16, s0: 1.6 * s, s1: 2.4 * s, col: C[0], f: PF.star, rot: rand(0, TAU), fin: 0.01 });
        this.spawn({ x, y, z, life: 0.22, s0: 1.2 * s, s1: 2.2 * s, col: C[1], a: 0.8, f: PF.dot, fin: 0.01 });
        for (let i = 0; i < n(12); i++) { const a = rand(0, TAU), e = rand(-0.4, 1.0), v = rand(6, 14) * s; this.spawn({ x, y, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 2, vz: Math.sin(a) * Math.cos(e) * v, life: rand(0.18, 0.38), s0: 0.09 * s, s1: 0.03, col: i % 3 ? C[1] : C[0], f: PF.spark, st: 0.035, g: 18, drag: 3 }); }
        break; }
      case 'sparks': { const C = o.cols || COLS.normal; for (let i = 0; i < n(o.n || 16); i++) { const a = rand(0, TAU), v = rand(4, 11) * s; this.spawn({ x, y, z, vx: Math.cos(a) * v, vy: rand(1, 7) * s, vz: Math.sin(a) * v, life: rand(0.25, 0.5), s0: 0.08 * s, s1: 0.02, col: i % 2 ? C[1] : C[0], f: PF.spark, st: 0.04, g: 16, drag: 2 }); } break; }
      case 'dust': for (let i = 0; i < n(o.n || 10); i++) { const a = rand(0, TAU), v = rand(1.5, 4) * s; this.spawn({ x: x + Math.cos(a) * 0.3 * s, y: y + 0.15, z: z + Math.sin(a) * 0.3 * s, vx: Math.cos(a) * v, vy: rand(0.4, 1.6), vz: Math.sin(a) * v, life: rand(0.5, 0.9), s0: 0.5 * s, s1: 1.3 * s, col: col || '#8a8296', a: 0.55, f: PF.smoke, add: false, drag: 3.5 }); } break;
      case 'debris': for (let i = 0; i < n(o.n || 10); i++) { const a = rand(0, TAU), v = rand(3, 8) * s; this.spawn({ x, y: y + 0.2, z, vx: Math.cos(a) * v, vy: rand(4, 10) * s, vz: Math.sin(a) * v, life: rand(0.6, 1.1), s0: rand(0.12, 0.26) * s, s1: 0.1, col: col || '#5a5266', f: PF.chunk, add: false, g: 26, vr: rand(-12, 12), floor: 0.05, fin: 0.01, fpow: 3 }); } break;
      case 'goo': for (let i = 0; i < n(o.n || 10); i++) { const a = rand(0, TAU), v = rand(2, 6) * s; this.spawn({ x, y, z, vx: Math.cos(a) * v, vy: rand(2, 7) * s, vz: Math.sin(a) * v, life: rand(0.4, 0.8), s0: rand(0.14, 0.3) * s, s1: 0.06, col: col || (i % 3 ? '#4f8a2a' : '#8fd04a'), f: PF.goo, add: false, g: 20, floor: 0.04, fin: 0.01, fpow: 2 }); } break;
      case 'fire': for (let i = 0; i < n(o.n || 12); i++) { const a = rand(0, TAU), r = rand(0, 0.5) * s; this.spawn({ x: x + Math.cos(a) * r, y: y + rand(0, 0.4), z: z + Math.sin(a) * r, vx: rand(-0.8, 0.8), vy: rand(1.5, 4) * s, vz: rand(-0.8, 0.8), life: rand(0.35, 0.7), s0: rand(0.4, 0.7) * s, s1: 0.1, col: i % 3 === 0 ? '#fff0a0' : i % 3 === 1 ? '#ff9a2a' : '#ff4a1a', f: PF.flame, drag: 1, fin: 0.1 }); }
        for (let i = 0; i < n(5); i++) this.spawn({ x, y: y + 0.3, z, vx: rand(-2, 2), vy: rand(2, 5), vz: rand(-2, 2), life: rand(0.6, 1.2), s0: 0.07, s1: 0.02, col: '#ffb43a', f: PF.dot, drag: 1, g: -1 });
        break;
      case 'embers': for (let i = 0; i < n(o.n || 6); i++) this.spawn({ x: x + rand(-0.4, 0.4) * s, y: y + rand(0, 0.5), z: z + rand(-0.4, 0.4) * s, vx: rand(-0.6, 0.6), vy: rand(1, 3), vz: rand(-0.6, 0.6), life: rand(0.6, 1.3), s0: 0.08, s1: 0.02, col: col || '#ffa53a', f: PF.dot, g: -0.5, drag: 0.6 }); break;
      case 'smoke': for (let i = 0; i < n(o.n || 6); i++) this.spawn({ x: x + rand(-0.4, 0.4) * s, y: y + rand(0, 0.4), z: z + rand(-0.4, 0.4) * s, vx: rand(-0.6, 0.6), vy: rand(0.8, 2), vz: rand(-0.6, 0.6), life: rand(0.8, 1.5), s0: 0.6 * s, s1: 1.6 * s, col: col || '#3a3444', a: 0.45, f: PF.smoke, add: false, drag: 1.2, vr: rand(-1, 1) }); break;
      case 'poison': for (let i = 0; i < n(o.n || 10); i++) { const a = rand(0, TAU), r = rand(0, 0.6) * s; this.spawn({ x: x + Math.cos(a) * r, y: y + rand(0, 0.6), z: z + Math.sin(a) * r, vx: rand(-0.6, 0.6), vy: rand(0.6, 2), vz: rand(-0.6, 0.6), life: rand(0.5, 1), s0: rand(0.12, 0.26) * s, s1: 0.05, col: i % 2 ? '#8aff4a' : '#c8ff6a', f: i % 3 ? PF.bubble : PF.dot, drag: 1 }); }
        for (let i = 0; i < n(3); i++) this.spawn({ x, y: y + 0.3, z, vx: rand(-1, 1), vy: rand(0.2, 0.8), vz: rand(-1, 1), life: rand(0.8, 1.3), s0: 0.7 * s, s1: 1.5 * s, col: '#3f9e2a', a: 0.35, f: PF.smoke, add: false, drag: 1.5 });
        break;
      case 'ice': for (let i = 0; i < n(o.n || 12); i++) { const a = rand(0, TAU), v = rand(2, 7) * s; this.spawn({ x, y, z, vx: Math.cos(a) * v, vy: rand(2, 6) * s, vz: Math.sin(a) * v, life: rand(0.4, 0.8), s0: rand(0.12, 0.28) * s, s1: 0.04, col: i % 2 ? '#dff8ff' : '#8ae8ff', f: i % 3 ? PF.shard : PF.snow, g: 14, vr: rand(-10, 10), drag: 1.5 }); }
        for (let i = 0; i < n(3); i++) this.spawn({ x, y: y + 0.2, z, vx: rand(-1, 1), vy: rand(0.3, 1), vz: rand(-1, 1), life: rand(0.6, 1.1), s0: 0.6 * s, s1: 1.4 * s, col: '#bfefff', a: 0.3, f: PF.smoke, add: false, drag: 1.5 });
        break;
      case 'shock': { for (let i = 0; i < n(o.n || 8); i++) { const a = rand(0, TAU), v = rand(2, 6) * s; this.spawn({ x, y, z, vx: Math.cos(a) * v, vy: rand(0, 4), vz: Math.sin(a) * v, life: rand(0.12, 0.3), s0: rand(0.35, 0.6) * s, s1: 0.2, col: i % 2 ? '#ffffff' : '#fff27a', f: PF.zap, rot: rand(0, TAU), drag: 4, fin: 0.01 }); }
        this.spawn({ x, y, z, life: 0.15, s0: 1.2 * s, s1: 1.8 * s, col: '#bfe0ff', f: PF.dot, fin: 0.01 }); break; }
      case 'bleed': for (let i = 0; i < n(o.n || 7); i++) { const a = rand(0, TAU), v = rand(1.5, 4.5) * s; this.spawn({ x, y, z, vx: Math.cos(a) * v, vy: rand(2, 5), vz: Math.sin(a) * v, life: rand(0.4, 0.7), s0: rand(0.08, 0.16), s1: 0.04, col: i % 2 ? '#c41c2a' : '#ff4a4a', f: PF.goo, add: false, g: 20, floor: 0.04, fin: 0.01 }); } break;
      case 'petals': for (let i = 0; i < n(o.n || 14); i++) { const a = rand(0, TAU), v = rand(1, 5) * s; this.spawn({ x, y: y + rand(0, 1), z, vx: Math.cos(a) * v, vy: rand(0.5, 3), vz: Math.sin(a) * v, life: rand(0.9, 1.6), s0: rand(0.14, 0.24), s1: 0.1, col: i % 3 ? '#ffb6d9' : '#ff7ab6', f: PF.petal, g: 2, drag: 1.6, vr: rand(-6, 6) }); } break;
      case 'snow': for (let i = 0; i < n(o.n || 14); i++) { const a = rand(0, TAU), v = rand(1, 5) * s; this.spawn({ x, y: y + rand(0, 0.4), z, vx: Math.cos(a) * v, vy: rand(1, 4) * s, vz: Math.sin(a) * v, life: rand(0.8, 1.6), s0: rand(0.1, 0.22) * s, s1: 0.04, col: i % 3 ? '#ffffff' : '#dff8ff', f: i % 4 ? PF.dot : PF.snow, g: 3, drag: 2.2, vr: rand(-4, 4), add: false }); } break;
      case 'souls': for (let i = 0; i < n(o.n || 6); i++) this.spawn({ x: x + rand(-0.3, 0.3), y: y + rand(0, 0.5), z: z + rand(-0.3, 0.3), vx: rand(-0.6, 0.6), vy: rand(1, 2.5), vz: rand(-0.6, 0.6), life: rand(0.7, 1.2), s0: 0.45, s1: 0.2, col: i % 2 ? '#c98aff' : '#7dff9a', f: PF.soul, rot: 0, drag: 1 }); break;
      case 'magic': { const C = o.cols || COLS.void; for (let i = 0; i < n(o.n || 12); i++) { const a = rand(0, TAU), v = rand(1, 5) * s; this.spawn({ x, y: y + rand(0, 0.6), z, vx: Math.cos(a) * v, vy: rand(0.5, 3), vz: Math.sin(a) * v, life: rand(0.5, 1), s0: rand(0.12, 0.3), s1: 0.02, col: C[i % 3], f: i % 2 ? PF.star : PF.dot, drag: 2, vr: rand(-4, 4) }); } break; }
      case 'heal': for (let i = 0; i < n(o.n || 8); i++) this.spawn({ x: x + rand(-0.5, 0.5), y: y + rand(0, 1), z: z + rand(-0.5, 0.5), vy: rand(1, 2.2), life: rand(0.6, 1), s0: 0.22, s1: 0.1, col: '#6aff8a', f: PF.plus, rot: 0, drag: 0.5 }); break;
      case 'coins': for (let i = 0; i < n(o.n || 8); i++) { const a = rand(0, TAU), v = rand(1, 3); this.spawn({ x, y: y + 0.4, z, vx: Math.cos(a) * v, vy: rand(3, 6), vz: Math.sin(a) * v, life: rand(0.5, 0.8), s0: 0.2, s1: 0.06, col: '#ffd23a', f: PF.star, g: 12, vr: rand(-6, 6), hm: o.home ? rand(0.25, 0.4) : 0 }); } break;
      case 'explosion': {
        const C = o.cols || COLS.blast;
        this.spawn({ x, y: y + 0.4, z, life: 0.2, s0: 3 * s, s1: 5 * s, col: C[0], f: PF.dot, fin: 0.01 });
        this.spawn({ x, y: y + 0.4, z, life: 0.32, s0: 2.5 * s, s1: 4.5 * s, col: C[1], a: 0.8, f: PF.star, fin: 0.01 });
        for (let i = 0; i < n(18); i++) { const a = rand(0, TAU), e = rand(0, 1.2), v = rand(4, 12) * s; this.spawn({ x, y: y + 0.3, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 2, vz: Math.sin(a) * Math.cos(e) * v, life: rand(0.3, 0.7), s0: rand(0.5, 1) * s, s1: 0.1, col: C[(i % 3)], f: PF.flame, drag: 3 }); }
        for (let i = 0; i < n(10); i++) { const a = rand(0, TAU), v = rand(5, 13) * s; this.spawn({ x, y: y + 0.3, z, vx: Math.cos(a) * v, vy: rand(3, 9), vz: Math.sin(a) * v, life: rand(0.3, 0.6), s0: 0.1, s1: 0.03, col: C[0], f: PF.spark, st: 0.04, g: 20, drag: 1.5 }); }
        this.burst('smoke', x, y + 0.5, z, { n: 6, scale: 1.4 * s });
        break; }
    }
  }

  // ---------- meshes with a life ----------
  addFx(mesh, dur, upd) { mesh.frustumCulled = false; fxLayer(mesh); this.scene.add(mesh); const e = { mesh, t: 0, dur, upd }; this.effects.push(e); return e; }
  // a big glowing crescent slash: { x, y, z, yaw (where the arc starts, radians), span (radians), r0, r1, dur, cols, tilt, roll, dir (1 = counter-clockwise from above), tail }
  arc(o) {
    const g = crescentGeo(48); shapeCrescent(g, o.r0 ?? 1, o.r1 ?? 3, o.span ?? Math.PI, o.taper ?? 0.65);
    const m = energyMat(o.cols || COLS.normal, o.sym ? 2 : 1); m.uniforms.tail.value = o.tail ?? 0.55;
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(o.x, o.y ?? 0.9, o.z);
    mesh.rotation.order = 'YXZ'; mesh.rotation.set(o.tilt || 0, o.yaw || 0, o.roll || 0);
    if (o.dir === -1) mesh.scale.x = -1;
    if (o.scale) mesh.scale.multiplyScalar(o.scale);
    const dur = o.dur ?? 0.32, sweep = o.sweep ?? 0.55, tail = m.uniforms.tail.value;
    this.addFx(mesh, dur, (e, k) => {
      m.uniforms.head.value = Math.min(1 + tail, (e.t / (dur * sweep)) * (1 + tail));
      m.uniforms.alpha.value = (o.a ?? 1.1) * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
      m.uniforms.time.value = this.time;
      if (o.grow) mesh.scale.setScalar((o.scale || 1) * (1 + k * o.grow));
    });
    return mesh;
  }
  // a straight glowing streak (dashes, thrusts, piercing cuts): from a to b, brightest at b
  streak(a, b, o = {}) {
    const g = new THREE.BufferGeometry(), n = 12, pos = [], tv = [], idx = [], w = (o.w ?? 1) / 2;
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, sx = -dz / L * w, sz = dx / L * w;
    for (let i = 0; i <= n; i++) { const u = i / n, x = a.x + dx * u, y = (a.y ?? 1) + ((b.y ?? 1) - (a.y ?? 1)) * u, z = a.z + dz * u, k = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.5; pos.push(x - sx * k, y, z - sz * k, x + sx * k, y, z + sz * k); tv.push(1 - u, 0, 1 - u, 1); }
    for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tv', new THREE.Float32BufferAttribute(tv, 2)); g.setIndex(idx);
    const m = energyMat(o.cols || COLS.normal, 0), mesh = new THREE.Mesh(g, m), dur = o.dur ?? 0.3;
    // symmetric glow across the streak
    for (let i = 0; i <= n; i++) { tv[i * 4 + 1] = 0.05; tv[i * 4 + 3] = 0.95; }
    g.attributes.tv.needsUpdate = true;
    this.addFx(mesh, dur, (e, k) => { m.uniforms.alpha.value = (o.a ?? 1.6) * (1 - k) * (1 - k); m.uniforms.time.value = this.time; });
    return mesh;
  }
  // a glowing orb that stays until its time runs out; move it yourself: { x, y, z, r, col, rim, dur }
  orb(o) {
    const m = glowMat(o.col || '#ff4fd8', o.rim || '#ffffff');
    const mesh = new THREE.Mesh(SPHERE_GEO, m); mesh.position.set(o.x, o.y ?? 1, o.z); mesh.scale.setScalar(o.r ?? 0.5);
    const dur = o.dur ?? 1;
    this.addFx(mesh, dur, (e, k) => { m.uniforms.alpha.value = (o.a ?? 1.2) * (k > 0.85 ? (1 - k) / 0.15 : 1) * (0.85 + 0.15 * Math.sin(this.time * 20)); m.uniforms.time.value = this.time; });
    return mesh;
  }
  // expanding ground ring: { x, z, y, r0, r1, dur, cols, w (thickness 0..1) }
  ring(o) {
    const m = energyMat(o.cols || COLS.normal, 0); m.uniforms.alpha.value = 1;
    const mesh = new THREE.Mesh(RING_GEO, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(o.x, o.y ?? 0.12, o.z);
    const dur = o.dur ?? 0.5, r0 = o.r0 ?? 0.5, r1 = o.r1 ?? 4;
    this.addFx(mesh, dur, (e, k) => {
      const ease = 1 - Math.pow(1 - k, 2.4), r = lerp(r0, r1, ease);
      mesh.scale.set(r, r, 1);
      m.uniforms.alpha.value = (o.a ?? 1.4) * (1 - k);
      m.uniforms.time.value = this.time;
    });
    if (o.flash !== false) this.disc({ x: o.x, z: o.z, r: r1 * 0.7, dur: dur * 0.5, col: (o.cols || COLS.normal)[1], a: 0.35 });
    return mesh;
  }
  // flat glowing disc on the ground (impact glow, scorch)
  disc(o) {
    const m = G(o.col || '#ffffff', { add: true }).clone(); m.opacity = o.a ?? 0.5; m.map = null;
    const mesh = new THREE.Mesh(DISC_GEO, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(o.x, o.y ?? 0.08, o.z);
    const dur = o.dur ?? 0.4, r = o.r ?? 2;
    this.addFx(mesh, dur, (e, k) => { mesh.scale.setScalar(r * (0.6 + 0.4 * k)); m.opacity = (o.a ?? 0.5) * (1 - k); });
    return mesh;
  }
  // energy dome / explosion sphere: { x, y, z, r0, r1, dur, col, rim, squash }
  dome(o) {
    const m = glowMat(o.col || '#ff4fd8', o.rim || '#ffffff');
    const mesh = new THREE.Mesh(SPHERE_GEO, m); mesh.position.set(o.x, o.y ?? 0, o.z);
    const dur = o.dur ?? 0.6, r0 = o.r0 ?? 0.5, r1 = o.r1 ?? 4;
    this.addFx(mesh, dur, (e, k) => { const r = lerp(r0, r1, 1 - Math.pow(1 - k, 3)); mesh.scale.set(r, r * (o.squash ?? 0.75), r); m.uniforms.alpha.value = (o.a ?? 1) * (1 - k * k); m.uniforms.time.value = this.time; });
    return mesh;
  }
  // vertical light pillar: { x, z, r, h, dur, col, rim }
  pillar(o) {
    const m = glowMat(o.col || '#fff27a', o.rim || '#ffffff', 0.5);
    const mesh = new THREE.Mesh(CYL_GEO, m); mesh.position.set(o.x, o.y ?? 0, o.z);
    const dur = o.dur ?? 0.5, r = o.r ?? 0.8, h = o.h ?? 12;
    this.addFx(mesh, dur, (e, k) => { const w = r * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) * 0.6); mesh.scale.set(Math.max(0.01, w), h, Math.max(0.01, w)); m.uniforms.alpha.value = (o.a ?? 1.2) * (1 - k); m.uniforms.time.value = this.time; });
    return mesh;
  }
  // jagged lightning between two points: (a, b as {x,y,z}), { col, w, dur, branches }
  bolt(a, b, o = {}) {
    const segs = 10, pts = [], mk = () => {
      pts.length = 0; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz);
      for (let i = 0; i <= segs; i++) { const t = i / segs, j = i === 0 || i === segs ? 0 : L * 0.09; pts.push(new THREE.Vector3(a.x + dx * t + rand(-j, j), a.y + dy * t + rand(-j, j), a.z + dz * t + rand(-j, j))); }
    };
    mk();
    const g = new THREE.BufferGeometry(), pos = new Float32Array((segs + 1) * 2 * 3), tv = new Float32Array((segs + 1) * 2 * 2), idx = [];
    for (let i = 0; i < segs; i++) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    for (let i = 0; i <= segs; i++) tv.set([0.15, 0, 0.15, 1], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tv', new THREE.BufferAttribute(tv, 2)); g.setIndex(idx);
    const m = energyMat(o.cols || COLS.shock, 0);
    const mesh = new THREE.Mesh(g, m); const w = o.w ?? 0.35, cam = this.camera, side = new THREE.Vector3(), dir = new THREE.Vector3(), view = new THREE.Vector3();
    let rt = 0;
    const lay = () => {
      for (let i = 0; i <= segs; i++) {
        const p = pts[i], q = pts[Math.min(segs, i + 1)], r = pts[Math.max(0, i - 1)];
        dir.subVectors(q, r).normalize(); view.subVectors(cam.position, p).normalize(); side.crossVectors(dir, view).normalize().multiplyScalar(w * (i === 0 || i === segs ? 0.4 : 1));
        pos.set([p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z], i * 6);
      }
      g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
    };
    lay();
    // symmetric glow: across 0 -> 1 -> 0 so the core is in the middle
    for (let i = 0; i <= segs; i++) tv.set([0.05, 0.9, 0.05, 0.9], i * 4);
    const dur = o.dur ?? 0.25;
    this.addFx(mesh, dur, (e, k, dt) => { rt += dt; if (rt > 0.05) { rt = 0; mk(); } lay(); m.uniforms.alpha.value = 2.2 * (1 - k); m.uniforms.time.value = this.time; });
    this.light({ x: b.x, y: b.y + 1, z: b.z, col: (o.cols || COLS.shock)[1], i: 5, d: 10, dur: dur });
    return mesh;
  }
  // ground telegraph (enemy and boss warnings): { x, z, r (circle) | w,l,yaw (rectangle from x,z forward), dur, col }
  decal(o) {
    const m = new THREE.ShaderMaterial({ vertexShader: D_VS, fragmentShader: D_FS, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      uniforms: { col: { value: new THREE.Color(o.col || '#ff3030') }, fill: { value: 0 }, alpha: { value: 0 }, shape: { value: o.r ? 0 : 1 }, time: { value: 0 }, hole: { value: o.r && o.hole ? o.hole / o.r : 0 } } });
    const mesh = new THREE.Mesh(PLANE_GEO, m); mesh.renderOrder = 1;
    if (o.r) { mesh.position.set(o.x, 0.07, o.z); mesh.scale.set(o.r * 2, 1, o.r * 2); }
    else { const yaw = o.yaw || 0, L = o.l || 6; mesh.position.set(o.x + Math.sin(yaw) * L / 2, 0.07, o.z + Math.cos(yaw) * L / 2); mesh.rotation.y = yaw; mesh.scale.set(o.w || 2, 1, L); }
    const dur = o.dur ?? 1;
    this.addFx(mesh, dur + 0.15, (e, k) => { const t = e.t; m.uniforms.fill.value = clamp(t / dur, 0, 1); m.uniforms.alpha.value = (o.a ?? 1) * (t < 0.1 ? t / 0.1 : t > dur ? 1 - (t - dur) / 0.15 : 1); m.uniforms.time.value = this.time; });
    return mesh;
  }
  // spikes bursting from the ground: { pts: [[x, z], ...], col, h, r, dur, stagger }
  spikes(o) {
    const mat = o.glow ? T(o.col || '#8ae8ff', { emissive: o.glow, ei: 0.6 }) : T(o.col || '#6a5a7a');
    const grp = new THREE.Group(); this.scene.add(grp);
    const list = o.pts.map(([x, z], i) => { const m = new THREE.Mesh(CONE_GEO, mat); m.castShadow = false; const h = (o.h || 1.6) * rand(0.7, 1.2), r = (o.r || 0.3) * rand(0.8, 1.2); m.position.set(x, 0, z); m.rotation.set(rand(-0.3, 0.3), rand(0, TAU), rand(-0.3, 0.3)); m.userData = { h, r, d: (o.stagger || 0) * i }; m.scale.set(0.01, 0.01, 0.01); grp.add(m); return m; });
    const dur = o.dur ?? 1.2;
    const e = { mesh: grp, t: 0, dur, upd: (e, k) => {
      for (const m of list) { const t = e.t - m.userData.d; const up = clamp(t / 0.09, 0, 1), down = clamp((t - dur * 0.7) / (dur * 0.3), 0, 1); const s = up * (1 - down); m.scale.set(m.userData.r * Math.max(0.01, s), m.userData.h * Math.max(0.01, s), m.userData.r * Math.max(0.01, s)); }
    } };
    this.effects.push(e);
    return grp;
  }
  // a short-lived point light (pooled by the world's light manager): { x, y, z, col, i (intensity), d (distance), dur }
  light(o) { this.lightReq.push({ x: o.x, y: o.y ?? 1.5, z: o.z, col: new THREE.Color(o.col || '#ffffff'), i: o.i ?? 4, d: o.d ?? 8, dur: o.dur ?? 0.3, t: 0 }); }
  // a slash trail for a bean: returns the Trail, wire it to bean.trailSink
  trail(cols, life) { const t = new Trail(this, cols, life); this.trails.push(t); return t; }
  removeTrail(t) { t.dispose(); this.trails = this.trails.filter(x => x !== t); }

  // ---------- damage numbers ----------
  num(x, y, z, val, type = 'normal', crit = false) {
    if (!this.numLayer) return;
    let el = this.nums.find(n => !n.on);
    if (!el) { if (this.nums.length > 70) return; const d = document.createElement('div'); d.className = 'num'; this.numLayer.appendChild(d); el = { d, on: false }; this.nums.push(el); }
    el.on = true; el.t = 0; el.x = x + rand(-0.3, 0.3); el.y = y; el.z = z + rand(-0.2, 0.2); el.vx = rand(-0.6, 0.6);
    el.d.className = 'num ' + type + (crit ? ' crit' : ''); el.crit = crit; el.d.style.color = '';
    el.d.textContent = typeof val === 'number' ? Math.round(val) + (crit ? '!' : '') : val;
    el.d.style.display = 'block';
  }
  updateNums(dt) {
    const cam = this.camera, v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (const n of this.nums) {
      if (!n.on) continue;
      n.t += dt; if (n.t > 0.95) { n.on = false; n.d.style.display = 'none'; continue; }
      v.set(n.x + n.vx * n.t, n.y + 1.6 * n.t - 1.4 * n.t * n.t, n.z).project(cam);
      if (v.z > 1) { n.d.style.display = 'none'; continue; }
      // pop in big, settle; crits pop bigger, flash white and wiggle
      const sc = (n.t < 0.09 ? 0.45 + n.t / 0.09 * 1.0 : n.t < 0.24 ? 1.45 - (n.t - 0.09) / 0.15 * 0.45 : 1) * (n.crit ? 1.15 : 1);
      const rot = n.crit && n.t < 0.32 ? Math.sin(n.t * 70) * 10 * (1 - n.t / 0.32) : 0;
      if (n.crit) n.d.style.color = n.t < 0.07 ? '#ffffff' : '';
      n.d.style.display = 'block';
      n.d.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -50%) scale(${sc})` + (rot ? ` rotate(${rot.toFixed(1)}deg)` : '');
      n.d.style.opacity = n.t > 0.65 ? 1 - (n.t - 0.65) / 0.3 : 1;
    }
  }
  clearNums() { for (const n of this.nums) { n.on = false; n.d.style.display = 'none'; } }

  update(dt) {
    this.time += dt;
    this.add.update(dt); this.alpha.update(dt);
    for (const t of this.trails) t.update();
    const E = this.effects; let w = 0;
    for (const e of E) {
      e.t += dt; const k = clamp(e.t / e.dur, 0, 1);
      if (e.upd) e.upd(e, k, dt);
      if (e.t >= e.dur) { e.mesh.removeFromParent(); if (e.mesh.geometry && !e.mesh.geometry.userData.keep && e.mesh.geometry !== RING_GEO && e.mesh.geometry !== DISC_GEO && e.mesh.geometry !== SPHERE_GEO && e.mesh.geometry !== CYL_GEO && e.mesh.geometry !== PLANE_GEO && e.mesh.geometry !== CONE_GEO) e.mesh.geometry.dispose(); if (e.mesh.material && e.mesh.material.dispose && !e.keepMat) e.mesh.material.dispose(); continue; }
      E[w++] = e;
    }
    E.length = w;
    for (const l of this.lightReq) l.t += dt;
    this.lightReq = this.lightReq.filter(l => l.t < l.dur);
    this.updateNums(dt);
  }
  clear() {
    for (const e of this.effects) e.mesh.removeFromParent();
    this.effects.length = 0; this.add.list.length = 0; this.alpha.list.length = 0; this.lightReq.length = 0;
    for (const t of this.trails) t.s.length = 0;
    this.clearNums();
  }
}
