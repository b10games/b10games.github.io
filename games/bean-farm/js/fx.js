// Particles: one draw call for everything (dust, water drops, sparkles, leaves, hearts, coins, Zzz,
// music notes, smoke), plus soft night glows for lamps, windows and fireflies.
import { THREE, rand, fxLayer, clamp } from './engine.js';

const N = 1600;
export const F = { soft: 0, star: 1, drop: 2, leaf: 3, heart: 4, coin: 5, z: 6, note: 7 };
function atlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  // 8 frames of 64x64 in a 512x128 canvas: frame i at x=(i%8)*64
  const fr = (i, f) => { g.save(); g.translate(i * 64 + 32, 64); f(); g.restore(); };
  c.width = 512; c.height = 128;
  g.clearRect(0, 0, 512, 128);
  const ink = '#1b2233';
  fr(0, () => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); });
  fr(1, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 28; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  fr(2, () => { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -24); g.bezierCurveTo(16, -2, 16, 20, 0, 20); g.bezierCurveTo(-16, 20, -16, -2, 0, -24); g.fill(); g.stroke(); });
  fr(3, () => { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 12, 24, 0.6, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-10, 12); g.lineTo(10, -12); g.stroke(); });
  fr(4, () => { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-30, 0, -18, -26, 0, -10); g.bezierCurveTo(18, -26, 30, 0, 0, 22); g.fill(); g.stroke(); });
  fr(5, () => { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); });
  fr(6, () => { g.font = '900 52px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = ink; g.strokeText('Z', 0, 2); g.fillStyle = '#fff'; g.fillText('Z', 0, 2); });
  fr(7, () => { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.ellipse(-8, 14, 11, 8, -0.4, 0, 7); g.fill(); g.stroke(); g.fillRect(0, -24, 5, 38); g.strokeRect(0, -24, 5, 38); g.beginPath(); g.moveTo(3, -24); g.quadraticCurveTo(20, -16, 16, -2); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const VS = `attribute float size; attribute vec4 col; attribute float frame; attribute float rot;
varying vec4 vCol; varying float vFrame; varying float vRot; uniform float scale;
void main(){ vCol = col; vFrame = frame; vRot = rot; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const FS = `uniform sampler2D map; varying vec4 vCol; varying float vFrame; varying float vRot;
void main(){ vec2 p = gl_PointCoord - .5; float c = cos(vRot), s = sin(vRot); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + .5;
  if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) discard;
  vec4 t = texture2D(map, vec2((vFrame + p.x) / 8., 1. - (p.y * 0.5 + 0.25)));
  vec3 ink = vec3(0.106, 0.133, 0.2);
  float isInk = step(t.r, 0.35) * t.a;
  vec3 col = mix(vCol.rgb * t.rgb, ink, isInk);
  gl_FragColor = vec4(col, t.a * vCol.a); if (gl_FragColor.a < 0.02) discard; }`;

export class FX {
  constructor(scene, renderer) {
    this.p = []; this.free = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.size = new Float32Array(N); this.frame = new Float32Array(N); this.rot = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('frame', new THREE.BufferAttribute(this.frame, 1)); g.setAttribute('rot', new THREE.BufferAttribute(this.rot, 1));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, uniforms: { map: { value: atlas() }, scale: { value: 400 } } });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5; fxLayer(this.points); scene.add(this.points);
    for (let i = N - 1; i >= 0; i--) { this.free.push(i); this.col[i * 4 + 3] = 0; }
    this.geo = g; this.renderer = renderer;
    // night glows (additive)
    this.glowMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `uniform sampler2D map; varying vec4 vCol; void main(){ vec2 p = gl_PointCoord - .5; float d = length(p) * 2.; float a = smoothstep(1., 0., d); a *= a; gl_FragColor = vec4(vCol.rgb, a * vCol.a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: null }, scale: { value: 400 } } });
    this.glows = null; this.flies = null; this.density = 1;
  }
  // spawn one particle: o = {x,y,z, vx,vy,vz, g, drag, life, size, color, frame, spin, grow, fade}
  spawn(o) {
    const i = this.free.pop(); if (i === undefined) return;
    const c = new THREE.Color(o.color ?? '#ffffff');
    this.p.push({ i, x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g ?? 0, drag: o.drag ?? 0, life: o.life ?? 1, t: 0, size: o.size ?? 1, grow: o.grow ?? 0, r: c.r, gg: c.g, b: c.b, a: o.a ?? 1, frame: o.frame ?? 0, rot: o.rot ?? rand(0, 6.28), spin: o.spin ?? 0, wob: o.wob || 0 });
  }
  burst(kind, x, y, z, n = 8, o = {}) {
    // fewer particles in the faster graphics modes (feedback like coins and hearts always shows)
    if (this.density < 1) { const keep = ['coin', 'heart', 'z', 'note', 'water'].includes(kind) ? 1 : 0, f = n * this.density; n = Math.max(keep, Math.floor(f) + (Math.random() < f % 1 ? 1 : 0)); }
    for (let k = 0; k < n; k++) {
      const a = rand(0, Math.PI * 2), s = rand(0.5, 1);
      switch (kind) {
        case 'dust': this.spawn({ x: x + Math.cos(a) * 0.2, y: y + 0.1, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * 1.6 * s, vy: rand(0.4, 1.4), vz: Math.sin(a) * 1.6 * s, drag: 3, g: -0.5, life: rand(0.5, 0.9), size: rand(0.5, 0.9), grow: 0.8, color: o.color || '#d8bf94', frame: F.soft, a: 0.9 }); break;
        case 'soil': this.spawn({ x, y: y + 0.1, z, vx: Math.cos(a) * 2 * s, vy: rand(2, 4), vz: Math.sin(a) * 2 * s, g: 12, life: rand(0.4, 0.7), size: rand(0.2, 0.35), color: '#6a4428', frame: F.soft }); break;
        case 'water': this.spawn({ x: x + rand(-0.3, 0.3), y: y + rand(0, 0.3), z: z + rand(-0.3, 0.3), vx: rand(-0.8, 0.8), vy: rand(0.5, 2.5), vz: rand(-0.8, 0.8), g: 9, life: rand(0.35, 0.6), size: rand(0.22, 0.35), color: '#59c7ff', frame: F.drop, rot: 0 }); break;
        case 'splash': this.spawn({ x, y, z, vx: Math.cos(a) * 1.8 * s, vy: rand(1.5, 3), vz: Math.sin(a) * 1.8 * s, g: 10, life: 0.5, size: rand(0.18, 0.3), color: '#8ad8ff', frame: F.drop, rot: 0 }); break;
        case 'sparkle': this.spawn({ x: x + rand(-0.5, 0.5), y: y + rand(0, 0.8), z: z + rand(-0.5, 0.5), vy: rand(0.3, 1.2), life: rand(0.5, 1.0), size: rand(0.25, 0.5), color: o.color || '#ffe680', frame: F.star, spin: rand(-4, 4), grow: -0.3 }); break;
        case 'leaf': this.spawn({ x, y: y + 0.3, z, vx: Math.cos(a) * 1.5 * s, vy: rand(1.5, 3.2), vz: Math.sin(a) * 1.5 * s, g: 5, drag: 1.5, life: rand(0.7, 1.2), size: rand(0.25, 0.4), color: o.color || '#6cc947', frame: F.leaf, spin: rand(-6, 6), wob: 2 }); break;
        case 'heart': this.spawn({ x: x + rand(-0.3, 0.3), y: y + rand(0, 0.3), z: z + rand(-0.3, 0.3), vy: rand(0.8, 1.5), life: rand(0.9, 1.4), size: rand(0.3, 0.45), color: '#ff5a8a', frame: F.heart, rot: 0, wob: 1.5 }); break;
        case 'coin': this.spawn({ x, y: y + 0.5, z, vx: Math.cos(a) * 1.5 * s, vy: rand(3, 5.5), vz: Math.sin(a) * 1.5 * s, g: 14, life: rand(0.6, 0.9), size: rand(0.3, 0.42), color: '#ffcc33', frame: F.coin, rot: 0 }); break;
        case 'smoke': this.spawn({ x: x + rand(-0.15, 0.15), y, z: z + rand(-0.15, 0.15), vx: rand(0.1, 0.4), vy: rand(0.6, 1.0), vz: rand(-0.1, 0.1), life: rand(2.5, 3.5), size: rand(0.5, 0.8), grow: 0.6, color: '#f2f2f2', frame: F.soft, a: 0.55 }); break;
        case 'confetti': this.spawn({ x, y: y + 1, z, vx: Math.cos(a) * 3 * s, vy: rand(4, 7), vz: Math.sin(a) * 3 * s, g: 9, drag: 1.2, life: rand(1.0, 1.6), size: rand(0.18, 0.3), color: ['#ff4d6d', '#ffe14d', '#5ce07a', '#4dc3ff', '#b96bff'][k % 5], frame: F.leaf, spin: rand(-10, 10) }); break;
        case 'feather': this.spawn({ x, y: y + 0.5, z, vx: Math.cos(a) * 1.2, vy: rand(1, 2.5), vz: Math.sin(a) * 1.2, g: 1.2, drag: 1.5, life: rand(1.2, 1.8), size: rand(0.3, 0.45), color: o.color || '#2b2a36', frame: F.leaf, spin: rand(-3, 3), wob: 3 }); break;
        case 'z': this.spawn({ x: x + 0.2, y, z, vx: 0.25, vy: 0.45, life: 2, size: 0.32, grow: 0.25, color: '#cfe0ff', frame: F.z, rot: 0, wob: 1 }); break;
        case 'note': this.spawn({ x: x + rand(-0.3, 0.3), y, z, vx: rand(-0.3, 0.3), vy: rand(0.7, 1.1), life: 1.6, size: 0.35, color: ['#ff7ab6', '#7ad8ff', '#ffd23a'][k % 3], frame: F.note, rot: 0, wob: 2 }); break;
        case 'snowpuff': this.spawn({ x, y: y + 0.1, z, vx: Math.cos(a) * 1.4 * s, vy: rand(0.5, 1.5), vz: Math.sin(a) * 1.4 * s, drag: 3, life: 0.7, size: rand(0.4, 0.7), grow: 0.6, color: '#ffffff', frame: F.soft }); break;
        case 'poof': this.spawn({ x: x + Math.cos(a) * 0.25, y: y + rand(0.2, 1.4), z: z + Math.sin(a) * 0.25, vx: Math.cos(a) * 2.2 * s, vy: rand(0.2, 1.4), vz: Math.sin(a) * 2.2 * s, drag: 4, life: rand(0.55, 0.85), size: rand(0.9, 1.5), grow: 0.9, color: ['#9aa0a8', '#b8bec6', '#7f858e'][k % 3], frame: F.soft, a: 0.95 }); break;
        case 'boom': this.spawn({ x: x + rand(-0.5, 0.5), y: y + rand(0, 0.6), z: z + rand(-0.5, 0.5), vx: Math.cos(a) * 9 * s, vy: rand(3, 11), vz: Math.sin(a) * 9 * s, g: 6, drag: 1.6, life: rand(0.8, 1.6), size: rand(1.2, 2.6), grow: 1.2, color: ['#ffd23a', '#ff8a26', '#ff4a3a', '#5a5f68', '#8a8f98'][k % 5], frame: F.soft, a: 0.95 }); break;
        case 'dirt': this.spawn({ x: x + rand(-1, 1), y: y + 0.2, z: z + rand(-1, 1), vx: Math.cos(a) * 6 * s, vy: rand(5, 12), vz: Math.sin(a) * 6 * s, g: 16, life: rand(0.8, 1.4), size: rand(0.35, 0.7), color: ['#6a4428', '#8a5a36', '#4f3320'][k % 3], frame: F.soft }); break;
        case 'magic': this.spawn({ x: x + rand(-0.6, 0.6), y: y + rand(0, 1.2), z: z + rand(-0.6, 0.6), vy: rand(0.4, 1.2), life: rand(0.8, 1.4), size: rand(0.2, 0.4), color: o.color || ['#9fe8ff', '#ff9ae0', '#fff07a'][k % 3], frame: F.star, spin: rand(-3, 3) }); break;
      }
    }
  }
  setScale(h) { this.mat.uniforms.scale.value = h * 0.6; this.glowMat.uniforms.scale.value = h * 0.6; }

  // lamp glows (fixed), fireflies (wander near the player at night)
  setGlows(points, scene) {
    const g = new THREE.BufferGeometry(), n = points.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
    points.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); col.set([1, 0.82, 0.45, 0], i * 4); size[i] = p.size || 5; });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 4)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('frame', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('rot', new THREE.BufferAttribute(new Float32Array(n), 1));
    if (this.glows) this.glows.removeFromParent();
    this.glows = new THREE.Points(g, this.glowMat); this.glows.frustumCulled = false; fxLayer(this.glows); scene.add(this.glows);
    const F2 = 70, fg = new THREE.BufferGeometry();
    this.fly = []; const fp = new Float32Array(F2 * 3), fc = new Float32Array(F2 * 4), fs = new Float32Array(F2);
    for (let i = 0; i < F2; i++) { this.fly.push({ x: 0, y: 1, z: 0, ph: Math.random() * 10, sp: rand(0.5, 1.2), home: null }); fs[i] = rand(0.9, 1.5); fc.set([0.8, 1, 0.45, 0], i * 4); }
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('col', new THREE.BufferAttribute(fc, 4)); fg.setAttribute('size', new THREE.BufferAttribute(fs, 1));
    fg.setAttribute('frame', new THREE.BufferAttribute(new Float32Array(F2), 1)); fg.setAttribute('rot', new THREE.BufferAttribute(new Float32Array(F2), 1));
    if (this.flies) this.flies.removeFromParent();
    this.flies = new THREE.Points(fg, this.glowMat); this.flies.frustumCulled = false; fxLayer(this.flies); scene.add(this.flies);
  }

  update(dt, night, focus) {
    const P = this.p;
    for (let k = P.length - 1; k >= 0; k--) {
      const p = P[k]; p.t += dt;
      if (p.t >= p.life) { this.col[p.i * 4 + 3] = 0; this.size[p.i] = 0; this.free.push(p.i); P[k] = P[P.length - 1]; P.pop(); continue; }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt;
      p.x += p.vx * dt + (p.wob ? Math.sin(p.t * 6 + p.i) * p.wob * 0.3 * dt : 0); p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
      const u = p.t / p.life, i = p.i;
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.col[i * 4] = p.r; this.col[i * 4 + 1] = p.gg; this.col[i * 4 + 2] = p.b; this.col[i * 4 + 3] = p.a * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1) * Math.min(1, p.t * 12);
      this.size[i] = Math.max(0, p.size * (1 + p.grow * u)); this.frame[i] = p.frame; this.rot[i] = p.rot;
    }
    const a = this.geo.attributes;
    a.position.needsUpdate = a.col.needsUpdate = a.size.needsUpdate = a.frame.needsUpdate = a.rot.needsUpdate = true;
    if (this.glows) {
      const c = this.glows.geometry.attributes.col;
      for (let i = 0; i < c.count; i++) c.setW(i, night * 0.75);
      c.needsUpdate = true;
      const fp = this.flies.geometry.attributes.position, fc = this.flies.geometry.attributes.col, t = performance.now() / 1000;
      this.fly.forEach((f, i) => {
        if (!f.home || Math.hypot(f.home.x - focus.x, f.home.z - focus.z) > 28) f.home = { x: focus.x + rand(-24, 24), z: focus.z + rand(-18, 18) };
        f.x = f.home.x + Math.sin(t * 0.3 * f.sp + f.ph) * 2.5; f.z = f.home.z + Math.cos(t * 0.23 * f.sp + f.ph * 2) * 2.5; f.y = (focus.y || 0) + 0.8 + Math.sin(t * 0.8 + f.ph) * 0.6;
        fp.setXYZ(i, f.x, f.y, f.z); fc.setW(i, night * (0.55 + 0.45 * Math.sin(t * 3 + f.ph * 5)));
      });
      fp.needsUpdate = fc.needsUpdate = true;
      this.flies.geometry.setDrawRange(0, Math.round(this.fly.length * Math.max(0.3, this.density)));
      this.flies.visible = this.glows.visible = night > 0.02;
    }
  }
}
