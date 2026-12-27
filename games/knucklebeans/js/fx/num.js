// Damage numbers and words. The letters are our own: cut from thick straight strokes, two colours with a zigzag border, a dark edge.
import * as THREE from 'three';
import { Pool, flat, build, rgb } from './pool.js';

const F = {                                              // strokes on a field 4 wide and 6 high, "x,y x,y ..|next stroke"
  0: '2,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0 2,0', 1: '0,1.6 1.7,0 1.7,6.6', 2: '0,1.7 0,1 1,0 3,0 4,1 4,2.3 .3,6 4.6,6', 3: '-.5,0 4,0 2,2.5 3,2.5 4,3.5 4,5 3,6 1,6 0,5 0,4.5', 4: '2.9,6.6 2.9,0 0,4.1 4.7,4.1', 5: '4.4,0 .3,0 .1,2.6 3,2.6 4,3.6 4,5 3,6 1,6 0,5 0,4.6',
  6: '3.8,0 1.5,0 0,2 0,5 1,6 3,6 4,5 4,3.6 3,2.6 .2,2.6', 7: '-.5,0 4,0 4,.8 1.4,6.6', 8: '2,0 3,0 3.9,.9 3.9,1.9 3,2.8 4,3.8 4,5 3,6 1,6 0,5 0,3.8 1,2.8 .1,1.9 .1,.9 1,0 2,0|1,2.8 3,2.8', 9: '.2,6 2.5,6 4,4 4,1 3,0 1,0 0,1 0,2.4 1,3.4 3.8,3.4',
  A: '0,6.6 0,1.6 1.5,0 2.5,0 4,1.6 4,6.6|0,3.9 4,3.9', B: '0,3 0,0 3,0 3.8,.9 3.8,2 2.9,2.9 4,3.9 4,5.1 3,6 0,6 0,2.9 3,2.9', C: '4,1.6 4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,4.4', D: '0,3 0,0 2.8,0 4,1.3 4,4.7 2.8,6 0,6 0,3', E: '4.3,0 0,0 0,6 4.3,6|0,3 3.6,3', F: '4.3,0 0,0 0,6.6|0,3.1 3.6,3.1',
  G: '4,1.4 4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3.2 2.1,3.2', H: '0,-.6 0,6.6|4,-.6 4,6.6|0,3 4,3', I: '.4,-.6 .4,6.6', J: '3.2,-.6 3.2,5 2.2,6 1,6 0,5 0,4.3', K: '0,-.6 0,6.6|4.2,-.4 .6,3 4.2,6.4', L: '0,-.6 0,6 4.1,6', M: '0,6.6 0,.2 2.3,3.4 4.6,.2 4.6,6.6', N: '0,6.6 0,.2 4,5.8 4,-.6', O: '2,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0 2,0',
  P: '0,6.6 0,0 3,0 4,1 4,2.6 3,3.6 0,3.6', Q: '2,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0 2,0|2.4,4.2 4.4,6.7', R: '0,6.6 0,0 3,0 4,1 4,2.4 3,3.4 0,3.4|2.2,3.4 4.2,6.6', S: '4,1.3 3,0 1,0 0,1 0,2 4,4 4,5 3,6 1,6 0,4.7', T: '-.4,0 4.4,0|2,0 2,6.6', U: '0,-.6 0,5 1,6 3,6 4,5 4,-.6', V: '0,-.6 2,5.8 4,-.6', W: '0,-.6 .9,5.7 2.4,2 3.9,5.7 4.8,-.6',
  X: '0,-.4 4,6.4|4,-.4 0,6.4', Y: '0,-.5 2,3 4,-.5|2,3 2,6.6', Z: '-.4,0 4,0 .1,6 4.5,6', '+': '0,3.2 4,3.2|2,1.2 2,5.2', '-': '.3,3.2 3.5,3.2', '.': '.4,5.1 .4,6.6', '!': '.6,-.6 .6,3.9|.6,5.1 .6,6.6', '?': '0,1.4 1,0 3,0 4,1 4,2 2,3.3 2,4|2,5.1 2,6.6', '%': '4,-.4 0,6.4|.4,-.2 .4,1.6|3.6,4.4 3.6,6.2', "'": '.4,-.6 .4,1.4', ':': '.5,1.2 .5,2.6|.5,4.2 .5,5.6', '/': '3.4,-.5 0,6.5', ' ': '',
};
const KEYS = Object.keys(F), CW = 100, CH = 128, COLS = 10, UN = 13, SW = 21, X0 = 24, Y0 = 26, W = COLS * CW, H = Math.ceil(KEYS.length / COLS) * CH, wide = {};
function atlas() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  KEYS.forEach((k, i) => {
    const ox = i % COLS * CW + X0, oy = (i / COLS | 0) * CH + Y0; let mx = .9;
    const path = () => { x.beginPath(); for (const s of F[k].split('|')) { if (!s) continue; s.split(' ').forEach((p, n) => { const [a, b] = p.split(',').map(Number); mx = Math.max(mx, a); x[n ? 'lineTo' : 'moveTo'](a * UN, b * UN); }); const q = s.split(' '); if (q.length > 3 && q[0] === q[q.length - 1]) x.closePath(); } };
    const half = up => { x.save(); x.beginPath(); const y = 3.1 * UN; x.moveTo(-30, up ? -40 : 140); for (let n = 0; n <= 8; n++) x.lineTo(-22 + n * 13, y + (n % 2 ? 8 : -6)); x.lineTo(90, up ? -40 : 140); x.closePath(); x.clip(); path(); x.stroke(); x.restore(); };
    x.save(); x.beginPath(); x.rect(i % COLS * CW, (i / COLS | 0) * CH, CW, CH); x.clip(); x.translate(ox, oy); x.lineJoin = 'miter'; x.miterLimit = 2.4; x.lineCap = 'butt';
    path(); x.strokeStyle = '#000'; x.lineWidth = SW + 15; x.lineCap = 'square'; x.lineJoin = 'round'; x.stroke(); x.lineCap = 'butt'; x.lineJoin = 'miter'; x.lineWidth = SW; x.strokeStyle = '#f00'; half(true); x.strokeStyle = '#0f0'; half(false); x.restore(); wide[k] = k === ' ' ? 34 : mx * UN + SW + 5;
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
// size in metres, seconds, colours above and below, way (0 pop and drift, 1 jolt, 2 rise, 3 slam)
const KIND = { hit: [.5, .62, '#ffffff', '#ffd98a', 0], crit: [.86, .95, '#fff6c8', '#ffab1c', 1], hurt: [.6, .8, '#ffd9d0', '#ff3b30', 1], heal: [.54, .95, '#f0ffd9', '#4fdc74', 2], info: [.42, 1, '#ffffff', '#8fd2ff', 2], miss: [.38, .7, '#eef1f8', '#98a2bd', 0], big: [1.15, 1.35, '#fff6c8', '#ff7a2a', 3] };

export class Numbers {
  constructor(fx) {
    this.fx = fx; this.seen = Array.from({ length: 16 }, () => ({ x: 0, y: 0, z: 0, t: -9, n: 0 })); this.k = 0; fx.u.uN = { value: atlas() };
    // A place, birth | B life, size, way, seed | C letter, x in the word, side drift, lift | D upper colour | E lower colour
    this.pool = new Pool(fx, 720, { iA: 4, iB: 4, iC: 4, iD: 4, iE: 4 }, build({ position: 3 }, a => { for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) a.position.push(x, y, 0); }), flat(fx, `
attribute vec4 iA, iB, iC, iD, iE; varying vec2 vU; flat varying vec3 vD, vE; varying float vO;
void main() {
  float t = uT - iA.w, x = t / iB.x, w = iB.z; if (t < 0. || x >= 1.) { GONE; return; }
  vec4 mv = viewMatrix * vec4(iA.xyz, 1.); float dist = -mv.z, s = iB.y * clamp(dist / 9., .55, 2.6), pop = t < .05 ? mix(1.35, 1.75, t / .05) : mix(1.75, 1., back(min(1., (t - .05) / .12))), shake = 0.;
  if (w > .5 && w < 1.5) { pop = t < .04 ? 2.3 : mix(2.3, 1., back(min(1., (t - .04) / .14))); shake = sin(t * 70.) * .16 * exp(-t * 11.); } if (w > 1.5 && w < 2.5) pop = back(min(1., (t + .03) / .16)); if (w > 2.5) { pop = mix(3.2, 1., min(1., t / .11)); shake = sin(t * 60.) * .06 * exp(-max(0., t - .1) * 9.) * step(.1, t); }
  float out_ = smoothstep(.72, 1., x); vec2 q = vec2(iC.y + position.x * ${(CW / CH).toFixed(5)}, position.y - .5); q.x += q.y * .24; q = rot(shake + (iB.w - .5) * .12) * q * s * pop * vec2(1., 1. - out_ * .75);
  float up = w > 1.5 && w < 2.5 ? x * .9 : w > 2.5 ? .15 * x : outq(x) * .55; q += vec2(iC.z * outq(t / .22), iC.w + up) * clamp(dist / 9., .55, 2.6); mv.xy += q; gl_Position = projectionMatrix * mv;
  float c = mod(iC.x, ${COLS}.), r = floor(iC.x / ${COLS}.); vU = vec2((c + position.x) / ${COLS}., 1. - (r + 1. - position.y) * ${(CH / H).toFixed(6)}); vD = iD.rgb; vE = iE.rgb; vO = 1. - out_ * out_;
}`, `uniform sampler2D uN; varying vec2 vU; flat varying vec3 vD, vE; varying float vO;
void main() { vec4 m = texture2D(uN, vU); gl_FragColor = vec4(vec3(.022, .014, .04) * (1. - m.r - m.g) + vD * m.r + vE * m.g, m.a * vO); }`, { depthTest: false }), 40);
  }
  show(o) {
    const fx = this.fx, K = KIND[o.kind] || KIND.hit, at = o.at, now = fx.t; let s = String(o.text ?? '').toUpperCase(); if (o.kind === 'heal' && /^\d/.test(s)) s = '+' + s;
    // hits on the same spot within a moment fan out
    let e = null; for (const q of this.seen) if (now - q.t < .15 && Math.abs(q.x - at.x) + Math.abs(q.y - at.y) + Math.abs(q.z - at.z) < 1.4) { e = q; break; }
    if (!e) { e = this.seen[this.k = (this.k + 1) % 16]; e.n = 0; e.x = at.x; e.y = at.y; e.z = at.z; } else e.n++; e.t = now;
    const n = e.n % 7, side = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .62 : (Math.random() - .5) * .3, lift = n ? -.12 * Math.ceil(n / 2) + (n % 2) * .16 : 0, size = K[0] * (o.size || 1), top = rgb(o.top || K[2]), low = rgb(o.color || K[3]), seed = Math.random(), P = this.pool, d = P.d;
    let w = 0; for (const c of s) w += (wide[c] ?? 60) / CH; let x = -w / 2;
    for (const c of s) { const i = KEYS.indexOf(c); if (c !== ' ' && i >= 0) { let p = P.take(0, o.life || K[1]); d[p++] = at.x; d[p++] = at.y; d[p++] = at.z; d[p++] = now; d[p++] = o.life || K[1]; d[p++] = size; d[p++] = K[4]; d[p++] = seed; d[p++] = i; d[p++] = x - (X0 - SW / 2 - 3) / CH; d[p++] = side; d[p++] = lift; for (const q of [top, low]) { const g = o.kind === 'crit' || o.kind === 'big' ? 1.25 : 1; d[p++] = q[0] * g; d[p++] = q[1] * g; d[p++] = q[2] * g; d[p++] = 0; } } x += (wide[c] ?? 60) / CH; }
  }
  clear() { for (const q of this.seen) q.t = -9; }
}
