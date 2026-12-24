// The last page of his book. On the left stands the last thing he ever wrote, and it stops in the middle of a sentence.
// The right side has always been empty, because he shut the book there. In the light of the Heart something comes out on
// it that nobody wrote: a seed that falls, a sprout, two leaves, a ring that ends where it began.
import { THREE, U, GLSL_COMMON, clamp, lerp, TAU } from '../core/engine.js';
import { PAGE, hump, SKYC, paperMat } from './king_book.js';

const PI = Math.PI, W = 896, H = 1190, FONT = 'px Georgia, "Times New Roman", serif';
const LEFT = [['The last evening', 1.16, 1], ['The sun goes down behind the sea.', 0.8], ['The leaves let go, all of them.', 0.8], ['The light in the hollow goes out.', 0.8], ['I have seen it. I will not look.', 0.8], ['And then', 1.1, 2]];

function canvas(fill) { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = fill; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; x.textBaseline = 'alphabetic'; return [c, x]; }
// a: how solid the ink is; o: when each bit of it comes (0..1). They go into the red and the blue of one picture, a soft halo into the green
function pack(A, O, glow) {
  const [g, x] = canvas('#000'); x.filter = `blur(${glow}px)`; x.drawImage(A[0], 0, 0); x.filter = 'none'; const a = A[1].getImageData(0, 0, W, H).data, o = O[1].getImageData(0, 0, W, H).data, h = x.getImageData(0, 0, W, H), d = h.data; for (let i = 0; i < d.length; i += 4) { d[i + 1] = d[i]; d[i] = a[i]; d[i + 2] = o[i + 2]; d[i + 3] = 255; } x.putImageData(h, 0, 0);
  const t = new THREE.CanvasTexture(g); t.anisotropy = 8; return t;
}
function leftPage() {
  const A = canvas('#000'), O = canvas('#000'), c = A[1]; let sd = 7, y = 190; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; c.fillStyle = '#fff';
  for (const [t, k, o] of LEFT) {
    // (his hand: never quite on the line)
    const f = 62 * k; c.font = `italic 600 ${f}${FONT}`; const w = c.measureText(t).width, s = Math.min(1, (W - 130) / w); let x = o === 1 ? (W - w * s) / 2 : 74; const x0 = x; if (o === 2) y += 36; for (const ch of t) { const cw = c.measureText(ch).width * s; c.save(); c.translate(x, y + (R() - 0.5) * 5); c.rotate((R() - 0.5) * 0.05); c.scale(s, 1); c.fillText(ch, 0, 0); c.restore(); x += cw; }
    if (o === 1) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 - 10, y + 24); c.quadraticCurveTo(W / 2, y + 34, x + 6, y + 20); c.stroke(); y += 44; }
    // (and here the pen stopped, and stood there for a long time)
    if (o === 2) { c.beginPath(); c.ellipse(x + 34, y - 6, 15, 12, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 58, y + 16, 4, 6, 0.3, 0, TAU); c.fill(); }
    y += 122 * Math.max(0.92, k);
  }
  return pack(A, O, 6);
}
function rightPage() {
  const A = canvas('#000'), O = canvas('#000'), a = A[1], o = O[1], X = W / 2, Y = 470, Rr = 330;
  // a line drawn from time t0 to t1; w: how thick (a number, or [from, to])
  const line = (f, t0, t1, w, n = 60) => { let px, py; for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = f(u), v = Array.isArray(w) ? lerp(w[0], w[1], u) : w; if (i) { a.strokeStyle = '#fff'; a.lineWidth = v; a.beginPath(); a.moveTo(px, py); a.lineTo(x, y); a.stroke(); o.strokeStyle = `rgb(0,0,${Math.round(clamp(lerp(t0, t1, u), 0, 1) * 235 + 10)})`; o.lineWidth = v + 34; o.beginPath(); o.moveTo(px, py); o.lineTo(x, y); o.stroke(); } px = x; py = y; } };
  const wob = (u, k) => Math.sin(u * 7 + k) * 3 + Math.sin(u * 17 + k * 2) * 1.4;
  // (last things first, so that what comes early lies on top in the picture of when) the ring, closing where it began
  line(u => { const q = -PI / 2 + u * (TAU + 0.05), r = Rr + wob(u, 1); return [X + Math.cos(q) * r, Y + Math.sin(q) * r]; }, 0.56, 0.8, [7, 13], 160);
  for (let k = 0; k < 12; k++) { const q = -PI / 2 + k / 12 * TAU; line(u => [X + Math.cos(q) * (Rr + 26 + u * (k % 3 ? 16 : 30)), Y + Math.sin(q) * (Rr + 26 + u * (k % 3 ? 16 : 30))], 0.57 + k * 0.02, 0.58 + k * 0.02, k % 3 ? 5 : 8, 4); }
  // the ground, the roots, the stem, two leaves with their veins
  const gy = Y + 92; line(u => [X - 214 + u * 428, gy + Math.sin(u * PI) * -16 + wob(u, 3)], 0.2, 0.3, 8);
  for (const [d, l, t] of [[-1, 120, 0.3], [1, 132, 0.32], [-0.35, 150, 0.34], [0.4, 144, 0.36]]) line(u => [X + d * l * Math.pow(u, 0.8) * (Math.abs(d) < 0.5 ? 0.9 : 1), gy - 6 + l * (Math.abs(d) < 0.5 ? 0.92 : 0.6) * Math.pow(u, 1.3) + wob(u, d * 5)], t, t + 0.08, [9, 3], 26);
  line(u => [X + Math.sin(u * 2.6) * 16, gy - 12 - u * 212], 0.4, 0.49, [15, 9]);
  const top = [X + Math.sin(2.6) * 16, gy - 224]; for (const s of [-1, 1]) { const L = 168, tip = [top[0] + s * L, top[1] - 74]; for (const b of [-1, 1]) line(u => { const m = Math.sin(u * PI); return [lerp(top[0], tip[0], u) + b * m * 26 * s * 0.5, lerp(top[1], tip[1], u) + b * m * 46]; }, 0.49 + (s > 0 ? 0.03 : 0), 0.55 + (s > 0 ? 0.03 : 0), 9, 30); line(u => [lerp(top[0], tip[0], u * 0.82), lerp(top[1], tip[1], u * 0.82)], 0.54, 0.58, [6, 3], 12); }
  // the seed: it comes down from outside the ring
  for (let k = 0; k < 9; k++) { const q = k / 9, y0 = 34 + q * 400, x0 = X + Math.sin(q * 5) * 36 * (1 - q); line(u => [x0, y0 + u * 14], 0.015 + q * 0.14, 0.02 + q * 0.14, 6, 2); }
  line(u => { const q = u * TAU; return [X + Math.sin(q) * 17, gy + 10 + Math.cos(q) * 25 * (1 + 0.18 * Math.cos(q))]; }, 0.155, 0.19, 9, 30); line(u => [X, gy + 0 + u * 22], 0.175, 0.19, 14, 4);
  // and what it is called
  const t = 'the first morning.', f = 92; a.font = o.font = `italic 600 ${f}${FONT}`; const w = a.measureText(t).width; let x = X - w / 2; const ty = H - 210; for (let i = 0; i < t.length; i++) { const cw = a.measureText(t[i]).width; a.fillStyle = '#fff'; a.fillText(t[i], x, ty + Math.sin(i * 2.1) * 3); o.fillStyle = `rgb(0,0,${Math.round((0.82 + i / t.length * 0.17) * 235 + 10)})`; o.fillRect(x - 4, ty - 96, cw + 8, 140); x += cw; }
  return pack(A, O, 12);
}

const VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const FS = `uniform sampler2D tP; uniform vec3 uSky; uniform float uK, uGold, uLight; varying vec2 vUv; varying vec3 vN; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  vec4 s = texture2D(tP, vUv); vec3 n = normalize(vN); float d = max(0., dot(n, uSunDir)), g = tt_noise(vUv * 6.) * .6 + tt_noise(vUv * 27.) * .4, e = min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y));
  vec3 c = mix(vec3(.6, .4, .24), vec3(.84, .64, .42), smoothstep(0., .16, e + g * .07) * (.76 + g * .24)); c *= uSky * .56 + uSunCol * d * .3;
  // the light of the Heart, held over the page
  c += c * vec3(.62, .66, .2) * uLight * (1. - smoothstep(.1, .8, length((vUv - vec2(.5, .56)) * vec2(.8, 1.))));
  float ink = smoothstep(.14, .46, s.r);
  if (uGold < .5) c = mix(c, vec3(.05, .022, .13), ink * .94);
  else {
    float on = step(.02, s.b) * smoothstep(s.b - .004, s.b + .012, uK), tip = step(.02, s.b) * exp(-pow((uK - s.b) / .018, 2.)), pul = 1. + .12 * sin(uTime * 2.6);
    c = mix(c, c * vec3(1., .62, .26), s.g * on * .75); c = mix(c, vec3(1.5, .62, .05) * pul, ink * on); c += vec3(2.6, 2., .9) * tip * (ink + s.g * .7);
  }
  gl_FragColor = vec4(tt_fog(c, vWP), 1.); }`;

let TL = null, TR = null;
export class LastPage {
  // book: the KingBook it belongs to; the two sheets lie on its last opening, a hair above the others
  constructor(book) {
    TL = TL || leftPage(); TR = TR || rightPage(); this.book = book; this.t = 0; this.k = 0; this.want = 0; this.light = 0; this.m = [-1, 1].map((s, i) => {
      const n = 16, w = PAGE.w, h = PAGE.h, P = [], N = [], T = [], I = []; for (let k = 0; k <= n; k++) for (const z of [-1, 1]) { const u = lerp(0.012, 0.992, k / n), y = 0.038 + hump(u), dy = (hump(Math.min(1, u + 0.04)) - hump(Math.max(0, u - 0.04))) / (0.08 * w), l = Math.hypot(dy, 1); P.push(s * u * w, y, z * h * 0.496); N.push(-s * dy / l, 1 / l, 0); T.push(s < 0 ? 1 - u : u, z < 0 ? 1 : 0); }
      for (let k = 0; k < n; k++) { const a = k * 2; if (s > 0) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
      const mt = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: Object.assign({}, U, { tP: { value: i ? TR : TL }, uSky: SKYC, uK: { value: 0 }, uGold: { value: i } , uLight: { value: 0 } }), side: THREE.DoubleSide, toneMapped: false }), m = new THREE.Mesh(g, mt); m.visible = false; book.lid[i].add(m); return m;
    });
  }
  // which of them can be seen (the right one only once the page before it has been turned)
  show(left, right) { this.m[0].visible = !!left; this.m[1].visible = !!right; }
  // k: how much of the picture has come out; light: how near the Heart is
  set(k, light) { this.k = k; this.light = light; for (const m of this.m) { m.material.uniforms.uK.value = k * 1.06; m.material.uniforms.uLight.value = light; } }
  // the sheet that somebody carries over: on the one side an evening like any other, on the other side the last one.
  // k: 0 it lies on the right .. 1 it lies on the left (null: there is none). Gives back where a point u (0 the spine .. 1 its edge) of it is
  turn(k, u = 0.8) {
    if (k === null) { if (this.sheet) this.sheet.visible = false; return null; } if (!this.sheet) this.fold();
    const n = this.sn, W = PAGE.w, H = PAGE.h, e = k * k * (3 - 2 * k), th = e * Math.PI, bend = Math.sin(th) * 0.95, [A, B] = this.sg, P = A.attributes.position.array, N = A.attributes.normal.array, M = B.attributes.normal.array, out = this._at || (this._at = new THREE.Vector3()); let x = 0, y = 0.085, q = 0, px = 0, py = y;
    for (let i = 0; i <= n; i++) { const a = th + bend * (i / n - 0.45); if (i) { x += Math.cos(a) * W / n; y += Math.max(-0.03, Math.sin(a)) * W / n; } const yy = Math.max(0.048 + hump(clamp(Math.abs(x) / W, 0, 1)), y); if (i / n <= u) { px = x; py = yy; } for (const z of [-1, 1]) { P[q] = x; P[q + 1] = yy; P[q + 2] = z * H * 0.496; N[q] = -Math.sin(a); N[q + 1] = Math.cos(a); N[q + 2] = 0; M[q] = Math.sin(a); M[q + 1] = -Math.cos(a); M[q + 2] = 0; q += 3; } }
    A.attributes.position.needsUpdate = A.attributes.normal.needsUpdate = B.attributes.normal.needsUpdate = true; this.sheet.visible = true; return out.set(px, py, 0);
  }
  fold() {
    const n = this.sn = 14, c = (n + 1) * 2, pos = new THREE.BufferAttribute(new Float32Array(c * 3), 3).setUsage(THREE.DynamicDrawUsage), I = [], ua = [], ub = [], cell = []; for (let i = 0; i <= n; i++) for (const z of [0, 1]) { ua.push(i / n, 1 - z); ub.push(1 - i / n, 1 - z); cell.push(7); } for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.sg = [ua, ub].map(uv => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(c * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 1)); g.setIndex(I); return g; });
    const front = paperMat(false), back = this.m[0].material.clone(); front.side = THREE.FrontSide; back.side = THREE.BackSide; back.uniforms = this.m[0].material.uniforms; const G = this.sheet = new THREE.Group(); [front, back].forEach((mt, i) => { const m = new THREE.Mesh(this.sg[i], mt); m.frustumCulled = false; G.add(m); }); this.book.root.add(G);
  }
  dispose() { if (this.sheet) this.sheet.removeFromParent(); for (const m of this.m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
}
