// The few new things in the world after the last evening: a new, empty book, a small burnt-out lantern that came down
// out of the sky after ninety-nine thousand years, and steam over a cup of tea that has remembered how to rise.
import { THREE, worldMat, tint, merge, tubeGeo, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { Lantern } from './lanterns.js';
import { quillGeo } from '../actors/inkling.js';
import { rng } from '../core/noise.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), _d = new V(), PI = Math.PI, INK = '#2c3560', W = 640, H = 840, PW = 0.31, PH = 0.405;
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// ---------- the book: open, two pages, a quill ----------
// The one who reads it sits at -z and looks towards +z: up on the page is +z, and right on the page is -x
const leafY = (u) => 0.03 * Math.pow(Math.sin(PI * Math.pow(clamp(u, 0, 1), 0.55)), 1.2) + 0.012;      // (u: 0 at the spine .. 1 at the edge: how high the paper stands)
function sheetGeo(s) {      // (s: 1 the left page, at +x; -1 the right one)
  const N = 14, P = [], U = [], I = []; for (let i = 0; i <= N; i++) for (const e of [0, 1]) { const u = i / N; P.push(s * (0.006 + u * PW), leafY(u), (e - 0.5) * PH); U.push(s > 0 ? 1 - u : u, e); }
  for (let i = 0; i < N; i++) { const a = i * 2; if (s > 0) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function paper(c, seed, spine) {
  const R = rng(seed), g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, spine > 0 ? '#f6ecd2' : '#dfcfa9'); g.addColorStop(spine > 0 ? 0.86 : 0.14, '#f8efd8'); g.addColorStop(1, spine > 0 ? '#dfcfa9' : '#f6ecd2'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { c.fillStyle = R() < 0.6 ? 'rgba(255,252,236,.4)' : 'rgba(196,160,100,.07)'; c.beginPath(); c.ellipse(R() * W, R() * H, 30 + R() * 120, 12 + R() * 40, R() * 3, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(120,90,50,.05)'; for (let i = 0; i < 420; i++) c.fillRect(R() * W, R() * H, 1 + R() * 9, 1);
}
const font = (px) => `italic 600 ${px}px Georgia, "Times New Roman", serif`;
// what he writes on the first morning: [text, x, y (the line it stands on), size, from, until (seconds after he opened the book), wobble]
export const MORNING1 = [['Morning 1.', 70, 170, 74, 0.9, 2.75], ['Somebody came', 70, 338, 58, 3.3, 4.75], ['through the Door.', 70, 420, 58, 4.9, 6.25], ['Good', 70, 548, 58, 6.6, 7.1], ['.', 0, 548, 58, 7.36, 7.4]];

export class MorningBook {
  // picture: a canvas or an image, or null
  constructor(picture) {
    const root = this.root = new THREE.Group(), L = [], pg = '#efe2c2'; this.lines = MORNING1; this.t = 99;
    // the cover (dark blue, a golden edge) and all the pages that are still to come
    for (const s of [-1, 1]) { L.push(tint(box(PW + 0.022, 0.014, PH + 0.036, s * (PW / 2 + 0.012), -0.007, 0), '#33468a'), tint(box(PW + 0.026, 0.006, 0.012, s * (PW / 2 + 0.012), 0.001, PH / 2 + 0.014), '#d8a24a'), tint(box(PW + 0.026, 0.006, 0.012, s * (PW / 2 + 0.012), 0.001, -PH / 2 - 0.014), '#d8a24a'), tint(box(0.012, 0.006, PH + 0.04, s * (PW + 0.018), 0.001, 0), '#d8a24a')); const n = 10; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h = leafY(u) - 0.003; L.push(tint(box(PW / n + 0.001, h, PH - 0.006, s * (0.006 + u * PW), h / 2, 0), new THREE.Color(pg).multiplyScalar(i % 2 ? 0.96 : 1))); } }
    L.push(tint(box(0.03, 0.02, PH + 0.036, 0, -0.012, 0), '#2a3a74')); const m = new THREE.Mesh(merge(L), worldMat({ vc: true, wrap: 0.55, rim: 0.4 })); m.castShadow = true; root.add(m);
    this.pages = [1, -1].map((s, i) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const q = new THREE.Mesh(sheetGeo(s), worldMat({ map: tex, wrap: 0.75, double: true })); q.receiveShadow = true; root.add(q); const c = cv.getContext('2d'); return { cv, c, tex, m: q, s }; });
    paper(this.pages[0].c, 31, 1); this.keep(this.pages[0].c, picture); this.pages[0].tex.needsUpdate = true;
    const base = this.base = document.createElement('canvas'); base.width = W; base.height = H; paper(base.getContext('2d'), 57, -1); this.draw(0);
    this.quill = new THREE.Group(); const q = new THREE.Mesh(quillGeo(0.36, 0.062, { bend: 0.24, a: '#e8dcc8', b: '#c2d4f2', c: '#6f9ae0' }), worldMat({ vc: true, double: true, wrap: 0.75, rim: 0.8 })); q.castShadow = true; this.quill.add(q); root.add(this.quill); this.tip = new V();
  }
  // on the left: something he has kept in a book for a very long time
  keep(c, pic) {
    const w = 500, h = pic ? 334 : 0; c.save(); c.translate(W / 2 - 14, 300); c.rotate(-0.035); c.shadowColor = 'rgba(70,45,20,.45)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    if (pic) {
      c.fillStyle = '#ecdcb8'; c.fillRect(-w / 2 - 20, -h / 2 - 20, w + 40, h + 40); c.shadowColor = 'transparent'; c.drawImage(pic, -w / 2, -h / 2, w, h);
      // (all of its colours have gone the colour of tea)
      c.globalCompositeOperation = 'color'; c.globalAlpha = 0.74; c.fillStyle = '#a07a45'; c.fillRect(-w / 2, -h / 2, w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.2; c.fillStyle = '#e8cf9a'; c.fillRect(-w / 2, -h / 2, w, h); c.globalAlpha = 1;
      const g = c.createRadialGradient(0, 0, 120, 0, 0, 330); g.addColorStop(0, 'rgba(90,55,20,0)'); g.addColorStop(1, 'rgba(90,55,20,.5)'); c.fillStyle = g; c.fillRect(-w / 2 - 20, -h / 2 - 20, w + 40, h + 40);
      const R = rng(9); c.strokeStyle = 'rgba(255,240,208,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-w / 2 - 20, 38); for (let x = -w / 2; x <= w / 2 + 20; x += 18) c.lineTo(x, 38 - (x + w / 2) * 0.07 + (R() - 0.5) * 4); c.stroke(); for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '255,238,200' : '100,66,30'},${0.1 + R() * 0.22})`; c.beginPath(); c.arc((R() - 0.5) * w, (R() - 0.5) * h, 1 + R() * 4, 0, TAU); c.fill(); }
      for (const [x, y, a] of [[-1, -1, 0], [1, -1, PI / 2], [1, 1, PI], [-1, 1, -PI / 2]]) { c.save(); c.translate(x * (w / 2 + 22), y * (h / 2 + 22)); c.rotate(a); c.fillStyle = '#4a3a5a'; c.beginPath(); c.moveTo(-6, -6); c.lineTo(44, -6); c.lineTo(-6, 44); c.closePath(); c.fill(); c.restore(); }
      c.restore(); c.save(); c.translate(W / 2 - 10, 566); c.rotate(-0.02); c.font = font(42); c.fillStyle = '#7d6a58'; c.textAlign = 'center'; c.fillText('Lantern Night. Everybody.', 0, 0);
    } else {      // (nobody took a picture: a leaf, then. The last one there was)
      c.shadowBlur = 10; const g = c.createLinearGradient(0, -190, 0, 190); g.addColorStop(0, '#e8903a'); g.addColorStop(1, '#c8503a'); c.fillStyle = g; c.rotate(0.24); c.beginPath(); c.moveTo(0, -200); c.bezierCurveTo(150, -110, 150, 90, 0, 190); c.bezierCurveTo(-150, 90, -150, -110, 0, -200); c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(120,50,30,.65)'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -180); c.lineTo(0, 246); c.stroke(); c.lineWidth = 2.6; for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, i * 34 + 22); c.quadraticCurveTo(s * 50, i * 34 + 4, s * (102 - Math.abs(i) * 13), i * 34 - 26); c.stroke(); }
      c.restore(); c.save(); c.translate(W / 2 - 10, 640); c.rotate(-0.02); c.font = font(42); c.fillStyle = '#5d5470'; c.textAlign = 'center'; c.fillText('The last leaf. It was beautiful.', 0, 0);
    }
    c.restore();
  }
  // the right page as far as it has been written by now (t: seconds after he opened the book), and where the nib is
  draw(t) {
    const P = this.pages[1], c = P.c, far = Math.min(t, this.lines[this.lines.length - 1][5] + 0.02); if (far === this.far) return; this.far = far; c.drawImage(this.base, 0, 0); c.fillStyle = INK; c.textAlign = 'left'; let last = 0, dot = 0;
    for (const [text, x0, y, px, a, b] of this.lines) {
      c.font = font(px); const x = text === '.' ? dot + 2 : x0, w = c.measureText(text).width; if (text === 'Good') dot = x + w; if (t <= a) { last = Math.max(last, 0); continue; } const k = clamp((t - a) / (b - a), 0, 1);
      c.save(); if (k < 1) { c.beginPath(); c.rect(x - 14, y - px * 1.2, 14 + w * k + 2, px * 1.8); c.clip(); } if (text === '.') { c.beginPath(); c.arc(x + 9, y - 6, 6.4 + 1.2 * k, 0, TAU); c.fill(); } else { let u = x; const R = rng(px + text.length); for (const ch of text) { c.save(); c.translate(u, y + (R() - 0.5) * 5); c.rotate((R() - 0.5) * 0.06); c.fillText(ch, 0, 0); c.restore(); u += c.measureText(ch).width; } } c.restore();
    }
    P.tex.needsUpdate = true;
  }
  // where the nib touches the paper at t (page: 0..1 across, 0..1 down), and how high it is held above it
  nib(t, out) {
    let x = 90, y = 130, up = 0.05; const c = this.pages[1].c, at = (l, k) => { c.font = font(l[3]); const w = l[0] === '.' ? 0 : c.measureText(l[0]).width; let x0 = l[1]; if (l[0] === '.') { const g = this.lines.find(q => q[0] === 'Good'); c.font = font(g[3]); x0 = g[1] + c.measureText('Good').width + 11; } return [x0 + w * k, l[2] - l[3] * 0.22]; };
    const L = this.lines; for (let i = 0; i < L.length; i++) { const l = L[i], [, , , , a, b] = l; if (t < a) { const p = i ? at(L[i - 1], 1) : [230, 330], q = at(l, 0), t0 = i ? L[i - 1][5] : a - 0.9, k = smooth(t0, a, t); x = lerp(p[0], q[0], k); y = lerp(p[1], q[1], k); up = (i ? 0.018 : 0.06 * (1 - k)) * Math.sin(PI * Math.min(1, i ? k : 0.5)); break; } if (t < b || i === L.length - 1) { const k = clamp((t - a) / (b - a), 0, 1), p = at(l, k); x = p[0]; y = p[1] + Math.sin(t * 31) * l[3] * 0.2 * (l[0] === '.' ? 0 : 1); up = t < b ? 0.001 + Math.max(0, Math.sin(t * 13)) * 0.0015 : 0.05 * smooth(b + 0.15, b + 0.8, t); break; } }
    const u = clamp(x / W, 0, 1), e = L[L.length - 1][5], go = smooth(e + 0.14, e + 0.9, t); return out.set(-(0.006 + u * PW) - 0.2 * go, leafY(u) + up, (0.5 - y / H) * PH - 0.13 * go);      // (and then he takes his hand away, to look at it)
  }
  // t: seconds after he opened the book
  write(t) { this.draw(t); this.nib(t, this.tip); this.quill.position.copy(this.tip); this.quill.quaternion.setFromUnitVectors(UP, _d.set(-0.5 + Math.sin(t * 9) * 0.03, 0.78, -0.3 + Math.sin(t * 13) * 0.03).normalize()); return this.tip; }
  // it is all there, and the quill lies in the fold
  done() { this.draw(1e3); this.quill.position.set(0.02, 0.03, -0.17); this.quill.rotation.set(1.45, 0, 0.12); return this; }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); for (const p of this.pages) { p.tex.dispose(); p.m.material.dispose(); } }
}

// ---------- the lantern that somebody let go on Lantern Night ----------
// (it hangs on his chair afterwards, from a bent bit of wire)
export function helloLantern() { return new Lantern({ color: '#ffb648', word: 'hello', ribbon: true, old: 1 }); }
export function hookGeo() { return tint(tubeGeo([[-0.42, 1.45, -0.46, 0.012], [-0.52, 1.62, -0.46, 0.011], [-0.66, 1.64, -0.46, 0.01], [-0.72, 1.4, -0.46, 0.006]], 5), '#8a6a3a'); }
export const HANG = new V(-0.72, 1.14, -0.46);      // (where it hangs, seen from the chair)

// ---------- the steam over his tea ----------
export class Steam {
  // mesh: the still one of the last evening (end_kept.js)
  constructor(mesh) { this.m = mesh; this.p = mesh.geometry.attributes.position; this.b = this.p.array.slice(); this.t = 0; let lo = 1e9, hi = -1e9; for (let i = 1; i < this.b.length; i += 3) { lo = Math.min(lo, this.b[i]); hi = Math.max(hi, this.b[i]); } this.lo = lo; this.h = hi - lo; }
  update(dt) { const t = this.t += dt, a = this.p.array, b = this.b; for (let i = 0; i < b.length; i += 3) { const v = (b[i + 1] - this.lo) / this.h; a[i] = b[i] + Math.sin(v * 5.2 - t * 1.9) * 0.05 * v; a[i + 2] = b[i + 2] + Math.cos(v * 4.4 - t * 1.6) * 0.04 * v; a[i + 1] = b[i + 1] + v * 0.05 * Math.sin(t * 0.9); } this.p.needsUpdate = true; this.m.material.opacity = 0.42 + Math.sin(t * 0.7) * 0.08; }
}
