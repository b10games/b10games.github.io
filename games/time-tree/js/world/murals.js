// The Keepers' paintings: four pictures painted straight onto a canvas for the hall behind the Keepers' Door
// (world/keepers.js), and the step with the Keepers' names. They tell what became of Orin, the first Keeper:
//  1 the first day (with Sprig in it, once the acorn is in the ground; until then, an empty outline)
//  2 the seven Keepers and the Heart    3 the years, when he had outlived them all
//  4 the last picture, painted over in black by his own hand; what still looks out of the cracks
import { THREE, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const W = 1152, H = 420;
export const EYE = [0.527, 0.5];                          // where the painted eye is in the last picture (0..1)
const PAL = { plaster: '#eadfc6', gold: '#f2b63c', blue: '#4e8fd8', green: '#8fd268' };
const ROBES = ['#b8513c', '#d49a3a', '#5a8c5a', '#7a5ea8', '#3f8c8c', '#8a8a94'];
const SKINS = ['#e9a85c', '#d88a78', '#c4b06a', '#e0b0a0', '#d8a06a', '#b8a4c4'];

export function muralTex(k, planted) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), R = rng(77 + k * 13), M = W / 2;
  const grd = (x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const oval = (px, py, rx, ry, col, a = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(px, py, rx, ry, a, 0, TAU); x.fill(); };
  const glow = (gx, gy, r, rgb, a) => { const g = x.createRadialGradient(gx, gy, 2, gx, gy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(gx, gy, r, 0, TAU); x.fill(); };
  const line = (pts, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); };
  // rays of light round something holy (the old painters loved them)
  const rays = (px, py, r0, r1, n, col) => { x.strokeStyle = col; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = i / n * TAU; x.lineWidth = i % 2 ? 2 : 4; const q = i % 2 ? 0.7 : 1; x.beginPath(); x.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0); x.lineTo(px + Math.cos(a) * (r0 + (r1 - r0) * q), py + Math.sin(a) * (r0 + (r1 - r0) * q)); x.stroke(); } };
  // a tree: trunk and limbs, then its crown in brush dabs
  const tree = (tx, ty, s, cols) => {
    line([[tx, ty], [tx - s * 0.03, ty - s * 0.35], [tx, ty - s * 0.62]], s * 0.085, '#6d4c34');
    for (const d of [-1, 1]) { line([[tx, ty - s * 0.35], [tx + d * s * 0.2, ty - s * 0.55], [tx + d * s * 0.42, ty - s * 0.62]], s * 0.04, '#6d4c34'); line([[tx, ty - s * 0.5], [tx + d * s * 0.16, ty - s * 0.74]], s * 0.03, '#6d4c34'); line([[tx, ty - s * 0.02], [tx + d * s * 0.2, ty + s * 0.02]], s * 0.045, '#6d4c34'); }
    for (let i = 0; i < 90; i++) { const a = R() * TAU, r = Math.sqrt(R()); x.globalAlpha = 0.8; oval(tx + Math.cos(a) * r * s * 0.62, ty - s * 0.72 + Math.sin(a) * r * s * 0.24, s * (0.035 + R() * 0.03), s * (0.022 + R() * 0.02), cols[i % cols.length], R() * 3); }
    x.globalAlpha = 1;
  };
  // somebody of this world: a bean, in a robe or not
  const bean = (bx, by, s, o = {}) => {
    x.save(); x.translate(bx, by); if (o.down) x.rotate(o.down);
    if (o.outline) { x.strokeStyle = o.outline; x.lineWidth = 3.5; x.setLineDash([9, 8]); x.beginPath(); x.ellipse(0, -s * 0.5, s * 0.31, s * 0.49, 0, 0, TAU); x.stroke(); if (o.sproutLine) { x.beginPath(); x.ellipse(-s * 0.09, -s * 1.08, s * 0.09, s * 0.045, 0.6, 0, TAU); x.ellipse(s * 0.09, -s * 1.08, s * 0.09, s * 0.045, -0.6, 0, TAU); x.stroke(); } x.restore(); return; }
    // the shadow side is a second colour laid on in one stroke, like the whole wall
    oval(0, -s * 0.52, s * 0.31, s * 0.49, o.body); x.save(); x.beginPath(); x.ellipse(0, -s * 0.52, s * 0.31, s * 0.49, 0, 0, TAU); x.clip(); oval(s * 0.2, -s * 0.36, s * 0.24, s * 0.5, 'rgba(90,50,30,0.2)'); oval(-s * 0.12, -s * 0.78, s * 0.12, s * 0.1, 'rgba(255,250,230,0.35)'); x.restore();
    if (o.robe) { x.fillStyle = o.robe; x.beginPath(); x.moveTo(-s * 0.3, -s * 0.46); x.quadraticCurveTo(-s * 0.4, -s * 0.05, -s * 0.37, 0); x.lineTo(s * 0.37, 0); x.quadraticCurveTo(s * 0.4, -s * 0.05, s * 0.3, -s * 0.46); x.quadraticCurveTo(0, -s * 0.34, -s * 0.3, -s * 0.46); x.fill(); x.strokeStyle = 'rgba(255,240,200,0.55)'; x.lineWidth = s * 0.02; for (const q of [-0.16, 0.02, 0.18]) { x.beginPath(); x.moveTo(q * s, -s * 0.36); x.quadraticCurveTo(q * s * 1.15, -s * 0.18, q * s * 1.3, -s * 0.03); x.stroke(); } }
    x.strokeStyle = 'rgba(74,54,36,0.8)'; x.lineWidth = Math.max(2.5, s * 0.022); x.beginPath(); x.ellipse(0, -s * 0.52, s * 0.31, s * 0.49, 0, 0, TAU); x.stroke();
    const f = o.face || 0;
    for (const d of [-1, 1]) { const ex = f * s * 0.09 + d * s * 0.1; if (o.closed) line([[ex - s * 0.035, -s * 0.68], [ex, -s * 0.665], [ex + s * 0.035, -s * 0.68]], s * 0.018, '#2e2318'); else oval(ex, -s * 0.69, s * 0.03, s * 0.048, '#2e2318'); }
    x.strokeStyle = '#2e2318'; x.lineWidth = Math.max(2, s * 0.017); x.beginPath(); if (o.sad) x.arc(f * s * 0.09, -s * 0.545, s * 0.045, Math.PI * 1.15, Math.PI * 1.85); else x.arc(f * s * 0.09, -s * 0.625, s * 0.055, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    if (o.ribbon) { x.fillStyle = PAL.blue; x.beginPath(); x.moveTo(-s * 0.215, -s * 0.9); x.quadraticCurveTo(0, -s * 0.83, s * 0.215, -s * 0.9); x.lineTo(s * 0.245, -s * 0.83); x.quadraticCurveTo(0, -s * 0.76, -s * 0.245, -s * 0.83); x.fill(); line([[s * 0.23, -s * 0.86], [s * 0.35, -s * 0.83], [s * 0.42, -s * 0.74]], s * 0.04, PAL.blue); line([[s * 0.23, -s * 0.86], [s * 0.33, -s * 0.76], [s * 0.34, -s * 0.66]], s * 0.032, PAL.blue); }
    if (o.sprout) { line([[0, -s], [0, -s * 1.08]], s * 0.03, '#4a8a2e'); oval(s * 0.09, -s * 1.12, s * 0.1, s * 0.048, '#7cd04a', -0.6); oval(-s * 0.09, -s * 1.12, s * 0.1, s * 0.048, '#63b83c', 0.6); }
    if (o.beard) { x.fillStyle = '#f3eee4'; x.beginPath(); x.moveTo(-s * 0.2, -s * 0.57); x.quadraticCurveTo(-s * 0.05, -s * 0.05, s * 0.02, -s * 0.08); x.quadraticCurveTo(s * 0.14, -s * 0.12, s * 0.2, -s * 0.57); x.quadraticCurveTo(0, -s * 0.47, -s * 0.2, -s * 0.57); x.fill(); }
    if (o.arms !== undefined) for (const d of [-1, 1]) line([[d * s * 0.28, -s * 0.42], [d * s * (0.3 + (o.spread || 0)) + (o.reach || 0) * s * 0.14, -s * (0.42 + o.arms) * 0.5 - s * 0.06], [d * s * (o.hands ?? 0.34) + (o.reach || 0) * s * 0.24, -s * o.arms]], s * 0.062, o.robe || o.body);
    x.restore();
  };
  const heart = (hx, hy, s) => { rays(hx, hy, s * 1.9, s * 4.6, 18, 'rgba(242,182,60,0.75)'); glow(hx, hy, s * 5, '255,226,130', 0.9); x.fillStyle = PAL.gold; x.beginPath(); x.moveTo(hx, hy + s); x.bezierCurveTo(hx - s * 1.6, hy - s * 0.2, hx - s * 0.8, hy - s * 1.3, hx, hy - s * 0.45); x.bezierCurveTo(hx + s * 0.8, hy - s * 1.3, hx + s * 1.6, hy - s * 0.2, hx, hy + s); x.fill(); oval(hx - s * 0.3, hy - s * 0.25, s * 0.2, s * 0.32, '#fff6cf', 0.5); };
  const words = (t, py, size, col) => { x.fillStyle = col; x.textAlign = 'center'; x.font = `italic ${size}px Georgia, 'Times New Roman', serif`; x.fillText(t, M, py); return x.measureText(t).width; };

  x.fillStyle = PAL.plaster; x.fillRect(0, 0, W, H);
  if (k === 0) {
    // the first day: a boy with a ribbon in a ring of seven stones, and somebody beside him
    x.fillStyle = grd(0, 0, 0, H * 0.8, [0, '#8fc4e8'], [0.6, '#f6d9b8'], [1, '#f8e8c8']); x.fillRect(0, 0, W, H);
    for (const [ix, iy, iw] of [[150, 120, 92], [320, 66, 58], [990, 128, 104], [800, 62, 50], [600, 44, 34]]) { x.fillStyle = '#a58a6e'; x.beginPath(); x.moveTo(ix - iw * 0.92, iy + 2); x.quadraticCurveTo(ix - iw * 0.2, iy + iw * 0.35, ix, iy + iw * 0.72); x.quadraticCurveTo(ix + iw * 0.2, iy + iw * 0.35, ix + iw * 0.92, iy + 2); x.fill(); oval(ix, iy, iw, iw * 0.17, '#8fb56a'); oval(ix - iw * 0.3, iy - iw * 0.1, iw * 0.2, iw * 0.1, '#f3efe2'); }
    x.fillStyle = '#9cc870'; x.beginPath(); x.ellipse(M, H * 1.0, W * 0.62, H * 0.3, 0, 0, TAU); x.fill();
    const ring = []; for (const a of [-2.75, -2.2, -1.57, -0.94, -0.39, 0.42, 2.72]) ring.push([M + Math.cos(a) * 300, 352 + Math.sin(a) * 40, 32 + Math.sin(a) * 9, Math.sin(a)]);
    const st = ([sx, sy, s]) => { oval(sx, sy - s, s * 0.62, s * 1.35, '#f4efe4'); oval(sx + s * 0.2, sy - s * 0.9, s * 0.36, s * 1.2, 'rgba(150,130,100,0.25)'); x.strokeStyle = PAL.gold; x.lineWidth = 3.5; x.beginPath(); x.ellipse(sx, sy - s * 1.1, s * 0.24, s * 0.46, 0, 0, TAU); x.stroke(); line([[sx, sy - s * 0.66], [sx, sy - s * 1.5]], 2.5, PAL.gold); };
    ring.filter(s => s[3] < 0.35).forEach(st);
    rays(M, 336, 26, 90, 20, 'rgba(242,182,60,0.8)'); glow(M, 338, 130, '255,224,130', 0.9); oval(M, 340, 13, 17, PAL.gold); oval(M, 329, 15, 7, '#7a5634'); line([[M, 322], [M + 3, 315]], 4, '#7a5634');
    bean(M - 122, 386, 150, { body: '#e9b06a', robe: '#efe9da', ribbon: 1, arms: 0.36, reach: 1, face: 1 });
    if (planted) bean(M + 122, 386, 154, { body: PAL.green, sprout: 1, arms: 0.36, reach: -1, face: -1 }); else bean(M + 122, 386, 154, { outline: 'rgba(110,86,58,0.7)', sproutLine: 1 });
    ring.filter(s => s[3] >= 0.35).forEach(st);
  } else if (k === 1) {
    // the first Keepers: the boy grown, six others, the Tree, the Heart in his hands
    x.fillStyle = grd(0, 0, 0, H, [0, '#bfe0c8'], [1, '#f6ebc6']); x.fillRect(0, 0, W, H);
    tree(M, 350, 440, ['#7fbf4c', '#a6d466', '#5f9f3c', '#e6c14a']); x.fillStyle = '#a8c878'; x.fillRect(0, 346, W, H); oval(M, 352, W * 0.5, 16, '#a8c878');
    for (let i = 0; i < 6; i++) { const d = i < 3 ? -1 : 1, q = i % 3; bean(M + d * (165 + q * 132), 360 + q * 3, 150 - q * 9, { body: SKINS[i], robe: ROBES[i], arms: 0.9, hands: 0.42, spread: 0.12, face: -d }); }
    bean(M, 364, 186, { body: '#e9b06a', robe: '#3f7ec4', ribbon: 1 }); heart(M, 306, 14); for (const d of [-1, 1]) line([[M + d * 53, 292], [M + d * 40, 322], [M + d * 14, 326]], 12, '#3f7ec4');
    x.fillStyle = 'rgba(244,234,206,0.92)'; x.fillRect(M - 215, 367, 430, 30);
    const w = words('We will keep it until the end.', 390, 25, '#4b3d2a'), e0 = M + w * 0.5 - 52; for (let i = 0; i < 26; i++) line([[e0 + R() * 46, 371 + R() * 22], [e0 + R() * 46, 371 + R() * 22]], 2.4, i % 3 ? '#cdbf9e' : '#4b3d2a');
  } else if (k === 2) {
    // the years: the same man, old, alone under an autumn tree; of the others only outlines are left
    x.fillStyle = grd(0, 0, 0, H, [0, '#c99a72'], [0.7, '#eac9a0'], [1, '#caa07a']); x.fillRect(0, 0, W, H);
    tree(M, 350, 440, ['#d2762e', '#c49a3a', '#b8522a', '#e0a04a']); x.fillStyle = '#a98a5e'; x.fillRect(0, 346, W, H);
    for (let i = 0; i < 46; i++) oval(R() * W, 90 + R() * 310, 8, 4.5, ['#c46a2a', '#d8a040', '#b8522a'][i % 3], R() * 3);
    for (let i = 0; i < 6; i++) { const d = i < 3 ? -1 : 1, q = i % 3; bean(M + d * (175 + q * 132), 366 + q * 4, 150 - q * 9, { outline: 'rgba(92,66,44,0.75)' }); }
    // their robes, hung up in the branches
    for (let i = 0; i < 6; i++) { const d = i < 3 ? -1 : 1, q = i % 3, rx = M + d * (62 + q * 62), ry = 92 - q * 6 + (i % 2) * 8; line([[rx, ry - 14], [rx, ry]], 2.5, '#5a4632'); x.fillStyle = ROBES[i]; x.beginPath(); x.moveTo(rx - 9, ry); x.lineTo(rx + 9, ry); x.lineTo(rx + 21, ry + 52); x.quadraticCurveTo(rx, ry + 60, rx - 21, ry + 52); x.fill(); x.strokeStyle = 'rgba(255,240,200,0.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(rx - 4, ry + 8); x.lineTo(rx - 9, ry + 50); x.moveTo(rx + 4, ry + 8); x.lineTo(rx + 9, ry + 50); x.stroke(); }
    bean(M, 376, 178, { body: '#d9a068', robe: '#35628f', ribbon: 1, beard: 1, sad: 1, closed: 1, down: 0.07 }); heart(M + 6, 306, 14); for (const d of [-1, 1]) line([[M + d * 50, 306], [M + 6 + d * 26, 322], [M + 6 + d * 9, 326]], 12, '#35628f');
  } else {
    // the last picture, painted over in black; where it has cracked: a crown, one eye, a hand with a golden light
    x.fillStyle = grd(0, 0, 0, H, [0, '#5a3f66'], [1, '#33243c']); x.fillRect(0, 0, W, H);
    const ex = W * EYE[0], ey = H * EYE[1];
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.24, L = 132 + (i % 2) * 40; line([[M + Math.cos(a) * 80, ey - 14 + Math.sin(a) * 74], [M + Math.cos(a + 0.05) * L * 0.8, ey - 20 + Math.sin(a) * L * 0.72], [M + Math.cos(a - 0.03) * L, ey - 24 + Math.sin(a) * L * 0.95]], 11 - Math.abs(i - 4), '#9a63d0'); }
    oval(M, ey + 40, 108, 134, '#1a1220'); glow(ex, ey, 40, '205,130,255', 0.95); oval(ex, ey, 17, 11, '#f3dcff'); oval(ex, ey, 5, 10, '#4a1a70');
    line([[M - 214, ey + 12], [M - 90, ey - 22], [M + 80, ey - 26]], 15, PAL.blue); line([[M + 80, ey - 26], [M + 142, ey - 2], [M + 160, ey + 44]], 13, PAL.blue);   // (the ribbon, over his brow)
    oval(M, ey - 6, 1, 1, '#000'); glow(ex, ey, 30, '205,130,255', 0.8); oval(ex, ey, 17, 11, '#f3dcff'); oval(ex, ey, 4.5, 10, '#4a1a70');
    line([[M - 92, ey + 128], [M - 190, ey + 104], [M - 262, ey + 84]], 26, '#2a1f30'); heart(M - 284, ey + 72, 17); for (let i = 0; i < 4; i++) line([[M - 262, ey + 88 - i * 9], [M - 290, ey + 92 - i * 12]], 8, '#2a1f30');
    // the black, in great strokes, with gaps where it has cracked and fallen
    for (let i = 0; i < 420; i++) {
      const px = R() * W, py = R() * H, a = -0.35 + R() * 0.7, l = 46 + R() * 44, sh = R(), w = 12 + R() * 22; let gap = 1e9;
      for (const q of [-1, -0.5, 0, 0.5, 1]) { const qx = px + Math.cos(a) * l * q, qy = py + Math.sin(a) * l * 0.5 * q; gap = Math.min(gap, Math.hypot((qx - ex) / 1.9, qy - ey) - 15, Math.hypot((qx - (M - 280)) / 1.35, qy - (ey + 74)) - 40, Math.hypot((qx - (M + 60)) / 2.2, qy - (ey + 6)) - 6, Math.hypot((qx - M) / 3, qy - (ey - 118)) - 16); }
      if (gap - w * 0.5 < R() * 14) continue;
      x.strokeStyle = `rgb(${12 + sh * 16},${8 + sh * 10},${16 + sh * 14})`; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(px - Math.cos(a) * l, py - Math.sin(a) * l * 0.5); x.quadraticCurveTo(px, py + (R() - 0.5) * 26, px + Math.cos(a) * l, py + Math.sin(a) * l * 0.5); x.stroke();
    }
    x.fillStyle = '#0c0810'; x.fillRect(0, 346, W, 74); x.strokeStyle = 'rgba(240,228,206,0.92)'; x.lineWidth = 1.6; x.font = '30px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; for (let q = 0; q < 3; q++) x.strokeText('IF IT CANNOT END, IT CANNOT BE LOST.  — O.', M + (R() - 0.5) * 2.4, 383 + (R() - 0.5) * 2.4);
  }
  // an ochre border with little leaves, then worn plaster and cracks over it all
  x.strokeStyle = '#b8863c'; x.lineWidth = 14; x.strokeRect(9, 9, W - 18, H - 18); x.strokeStyle = '#8a5f2a'; x.lineWidth = 3; x.strokeRect(19, 19, W - 38, H - 38);
  for (let i = 0; i < 60; i++) { const e = i < 44, u = e ? 30 + (i % 22) * 52 : 0; oval(e ? u : (i % 2 ? 9 : W - 9), e ? (i < 22 ? 9 : H - 9) : 40 + Math.floor((i - 44) / 2) * 48, 9, 3.6, '#5f8f3e', e ? (i % 2 ? 0.4 : -0.4) : 1.2); }
  for (let i = 0; i < 4200; i++) { x.fillStyle = R() < 0.5 ? `rgba(255,250,236,${R() * 0.14})` : `rgba(80,60,40,${R() * 0.12})`; x.fillRect(R() * W, R() * H, 1 + R() * 2.5, 1 + R() * 2.5); }
  for (let i = 0; i < 9; i++) { let px = R() * W, py = R() * H, a = R() * TAU; const pts = [[px, py]]; for (let q = 0; q < 10; q++) { a += (R() - 0.5) * 0.9; px += Math.cos(a) * 22; py += Math.sin(a) * 22; pts.push([px, py]); } line(pts, 1.3, k === 3 ? 'rgba(150,120,170,0.35)' : 'rgba(70,50,34,0.45)'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// the step in the hall: seven names; six of them have a year and a line through them
export function namesTex() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 202; const x = c.getContext('2d'), R = rng(9);
  x.fillStyle = '#ddd2bc'; x.fillRect(0, 0, 640, 202); for (let k = 0; k < 1200; k++) { x.fillStyle = `rgba(90,76,54,${R() * 0.13})`; x.fillRect(R() * 640, R() * 202, 2, 2); }
  x.strokeStyle = '#a08a5a'; x.lineWidth = 5; x.strokeRect(8, 8, 624, 186);
  x.fillStyle = '#4b3d2a'; x.textAlign = 'center'; x.font = 'bold 30px Georgia, serif'; x.fillText('THE KEEPERS OF THE TREE', 320, 46); x.font = '24px Georgia, serif';
  [['Maelis', 71], ['Tobb', 78], ['Ferrow', 80], ['Sanna', 84], ['Ilk', 91], ['Wyn', 93]].forEach(([nm, yr], i) => { const px = 120 + (i % 3) * 200, py = 88 + Math.floor(i / 3) * 38; x.fillText(nm + ' · ' + yr, px, py); x.strokeStyle = '#4b3d2a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px - 66, py - 7); x.lineTo(px + 66, py - 9); x.stroke(); });
  x.font = 'bold 30px Georgia, serif'; x.fillText('Orin', 320, 174);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// The eye in the last picture when it wakes: an almond of lids that part, a violet iris full of threads, a slit that
// narrows as it finds who is standing there. userData.set(open 0..1, seconds): nothing to see at 0.
const EYE_FS = `uniform float o, t; varying vec2 vP; void main(){ vec2 p = vP; float hh = .64 * o * max(0., 1. - pow(abs(p.x), 2.3)); float e = hh - abs(p.y), ins = smoothstep(0., .035, e) * step(abs(p.x), 1.);
  vec2 q = p - vec2(sin(t * .9) * .05 * (1. - smoothstep(1., 2.2, t)), 0.); float r = length(q) / .58, an = atan(q.y, q.x); float th = .72 + .28 * sin(an * 38. + sin(an * 11.) * 2.4 + r * 5.);
  vec3 iris = mix(vec3(.86, .22, 1.5), vec3(.2, .02, .58), smoothstep(.16, .95, r)) * th; iris += vec3(.9, .5, 1.15) * exp(-pow((r - .4 - .03 * sin(an * 19.)) / .055, 2.)) * .5; iris *= 1. - .75 * smoothstep(.82, 1., r);
  vec3 c = mix(iris, vec3(.13, .035, .22), smoothstep(.95, 1.03, r)); float w = mix(.17, .075, smoothstep(.6, 2.4, t)); float sl = smoothstep(0., .045, abs(q.x) - w * sqrt(max(0., 1. - pow(q.y / .5, 2.)))); c *= mix(.015, 1., max(sl, step(.5, abs(q.y))));
  c += vec3(1.5, 1.35, 1.6) * exp(-dot(q - vec2(-.17, .2), q - vec2(-.17, .2)) / .0032); c += vec3(1.05, .3, 1.9) * exp(-pow((e - .02) / .035, 2.)) * .8; c *= .82 + .18 * smoothstep(0., .3, e);
  float d = length(vec2(p.x * .62, p.y)); vec3 halo = vec3(.42, .11, .85) * (exp(-d * 2.1) * .9 - .06) * o * (.9 + .1 * sin(t * 7.)); gl_FragColor = vec4(c * ins + max(halo, vec3(0.)) * (1. - ins), ins); }`;
export function buildEye() {
  const S = 0.17, g = new THREE.PlaneGeometry(S * 5, S * 3.6), a = g.attributes.position, uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { uv[i * 2] = a.getX(i) / S; uv[i * 2 + 1] = a.getY(i) / S; }
  g.setAttribute('ep', new THREE.BufferAttribute(uv, 2));
  const mat = new THREE.ShaderMaterial({ uniforms: { o: { value: 0 }, t: { value: 0 } }, vertexShader: 'attribute vec2 ep; varying vec2 vP; void main(){ vP = ep; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: EYE_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  const m = new THREE.Mesh(g, mat); m.visible = false; m.renderOrder = 3; let t0 = 0; m.userData.set = (o, t) => { if (o > 0.01 && !m.visible) t0 = t; m.visible = o > 0.01; mat.uniforms.o.value = o; mat.uniforms.t.value = t - t0; }; return m;
}
