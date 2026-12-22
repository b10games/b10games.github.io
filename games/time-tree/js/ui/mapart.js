// The painted map of an age: the ground's own colours, hills shaded as if lit from the north-west, water
// coloured by its depth with a bright shoreline, rivers drawn as smooth lines and roads as dotted ones.
// It is drawn once (in small slices, so nothing stutters) and kept. The Gloom and the parchment over places
// not yet seen are drawn on top of it each time the map is shown (see journal.js).
import { clamp } from '../core/engine.js';

const wait = () => new Promise(r => setTimeout(r, 0));
const toSRGB = new Uint8Array(256);
for (let i = 0; i < 256; i++) toSRGB[i] = Math.round(Math.pow(i / 255, 1 / 2.2) * 255);
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

export async function buildMapArt(info, onProgress) {
  const { box, H } = info, N = box.N, s = box.s, x0 = box.x0;
  // the colours may still be on their way from the workers
  for (let i = 0; i < 400 && !info.colors; i++) { await new Promise(r => setTimeout(r, 50)); info.colors = info.getColors ? info.getColors() : info.colors; }
  const C = info.colors, CN = info.colorsN;
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N), d = img.data;
  const L = [-0.52, 0.62, -0.58], ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
  const EX = 2.2;                                       // hills a little steeper than they are, so they read
  const SH = hex('#7fe6dc'), DP = hex('#2a64b8'), FOAM = hex('#d8fbff');
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * N + i, h = H[k];
      // the ground's colour (from the coarser grid, blended)
      let r = 120, g = 170, b = 90;
      if (C) {
        const u = i / (N - 1) * (CN - 1), v = j / (N - 1) * (CN - 1), iu = Math.min(CN - 2, u | 0), iv = Math.min(CN - 2, v | 0), fu = u - iu, fv = v - iv;
        const a = (iv * CN + iu) * 3, bq = a + 3, c = a + CN * 3, dq = c + 3;
        const w0 = (1 - fu) * (1 - fv), w1 = fu * (1 - fv), w2 = (1 - fu) * fv, w3 = fu * fv;
        r = toSRGB[Math.round(C[a] * w0 + C[bq] * w1 + C[c] * w2 + C[dq] * w3)];
        g = toSRGB[Math.round(C[a + 1] * w0 + C[bq + 1] * w1 + C[c + 1] * w2 + C[dq + 1] * w3)];
        b = toSRGB[Math.round(C[a + 2] * w0 + C[bq + 2] * w1 + C[c + 2] * w2 + C[dq + 2] * w3)];
      }
      // shaded hills
      const hl = H[i > 0 ? k - 1 : k], hr = H[i < N - 1 ? k + 1 : k], hu = H[j > 0 ? k - N : k], hd = H[j < N - 1 ? k + N : k];
      let nx = (hl - hr) / (2 * s) * EX, nz = (hu - hd) / (2 * s) * EX; const nl = Math.hypot(nx, 1, nz);
      const dot = (nx * L[0] + L[1] + nz * L[2]) / nl;
      const shade = 0.5 + 0.62 * clamp(dot, 0, 1) + 0.12 * (1 / nl);
      r *= shade; g *= shade; b *= shade;
      // a touch more colour, like a painting
      const m = (r + g + b) / 3; r = m + (r - m) * 1.18; g = m + (g - m) * 1.18; b = m + (b - m) * 1.18;
      // water
      const x = x0 + i * s, z = x0 + j * s, w = info.water(x, z);
      if (w > h + 0.05) {
        const dep = w - h, t = clamp(dep / 9, 0, 1);
        r = SH[0] + (DP[0] - SH[0]) * t; g = SH[1] + (DP[1] - SH[1]) * t; b = SH[2] + (DP[2] - SH[2]) * t;
        if (dep < 0.7) { const f = 1 - dep / 0.7; r += (FOAM[0] - r) * f * 0.6; g += (FOAM[1] - g) * f * 0.6; b += (FOAM[2] - b) * f * 0.6; }
      }
      const o = k * 4; d[o] = clamp(r, 0, 255); d[o + 1] = clamp(g, 0, 255); d[o + 2] = clamp(b, 0, 255); d[o + 3] = 255;
    }
    if ((j & 31) === 31) { if (onProgress) onProgress(j / N * 0.5); await wait(); }
  }
  ctx.putImageData(img, 0, 0);
  // the painted layers go on a canvas twice as big, so trees, houses and paths stay sharp when zoomed in
  const A = N * 2, k = A / box.size, X = (x) => (x - x0) * k;
  const art = document.createElement('canvas'); art.width = art.height = A;
  const c = art.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(cv, 0, 0, A, A);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // rivers: smooth lines over the water the grid drew
  for (const [path, at] of info.rivers) {
    const P = path.pts;
    for (let i = 0; i < P.length - 1; i++) {
      const w = at(path.len[i]).w * k;
      c.strokeStyle = 'rgba(104, 214, 230, 0.95)'; c.lineWidth = Math.max(2.2, w * 0.9);
      c.beginPath(); c.moveTo(X(P[i][0]), X(P[i][1])); c.lineTo(X(P[i + 1][0]), X(P[i + 1][1])); c.stroke();
    }
  }
  // every tree and stone, as little painted crowns (worked out cell by cell)
  const groups = {};
  if (info.plants) {
    await info.plants((kind, x, z, sc, tint) => {
      const T = TREE[kind]; if (!T) return;
      const key = kind + (tint < 1 ? 'd' : 'l'); (groups[key] || (groups[key] = { T, dark: tint < 1, list: [] })).list.push(X(x), X(z), T[0] * sc * k);
    }, async (f) => { if (onProgress) onProgress(0.5 + f * 0.42); await wait(); });
  }
  const crowns = [];
  for (const cr of info.crowns || []) for (const [x, z, r, kind] of cr.list) crowns.push(X(x), X(z), r * k * 0.82, cr.big ? kind : 3);
  // shadows first (the light comes from the north-west), then the crowns, then their lit tops
  const circles = (list, step, f) => { c.beginPath(); for (let i = 0; i < list.length; i += step) { const [x, y, r] = f(list, i); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); };
  c.fillStyle = 'rgba(16, 36, 12, 0.34)';
  for (const key in groups) circles(groups[key].list, 3, (L, i) => [L[i] + L[i + 2] * 0.32, L[i + 1] + L[i + 2] * 0.42, L[i + 2]]);
  circles(crowns, 4, (L, i) => [L[i] + L[i + 2] * 0.28, L[i + 1] + L[i + 2] * 0.36, L[i + 2]]);
  for (const key in groups) { const G = groups[key]; c.fillStyle = G.dark ? shade(G.T[1], 0.86) : G.T[1]; circles(G.list, 3, (L, i) => [L[i], L[i + 1], L[i + 2]]); }
  for (const key in groups) { const G = groups[key]; c.fillStyle = G.T[2]; c.globalAlpha = G.dark ? 0.7 : 0.88; circles(G.list, 3, (L, i) => [L[i] - L[i + 2] * 0.26, L[i + 1] - L[i + 2] * 0.3, L[i + 2] * 0.52]); }
  c.globalAlpha = 1;
  // the giants: the Time Tree's great crown (green, gold, and violet where the Gloom took it), the Skyspires
  const CROWN = [['#2a7040', '#a8e86a'], ['#c8821e', '#fff0a0'], ['#3a1f5a', '#9a6ac6'], ['#1b5a32', '#5cbf54']];
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < crowns.length; i += 4) {
    const [x, y, r, kind] = [crowns[i], crowns[i + 1], crowns[i + 2], crowns[i + 3]];
    c.beginPath();
    if (pass === 2) { c.arc(x - r * 0.24, y - r * 0.28, r * 0.5, 0, TAU); c.fillStyle = CROWN[kind][1]; c.globalAlpha = 0.75; c.fill(); }
    else { c.arc(x, y, r, 0, TAU); c.fillStyle = CROWN[kind][0]; c.globalAlpha = 1; c.fill(); if (pass === 1) { c.strokeStyle = 'rgba(8, 26, 10, .35)'; c.lineWidth = 1.2; c.stroke(); } }
  }
  c.globalAlpha = 1;
  if (onProgress) onProgress(0.95);
  // roads: dotted lines
  c.setLineDash([5, 5]); c.lineWidth = 2.6; c.strokeStyle = 'rgba(255, 238, 196, 0.9)';
  for (const road of info.roads) { c.beginPath(); road.pts.forEach((p, i) => { if (i) c.lineTo(X(p[0]), X(p[1])); else c.moveTo(X(p[0]), X(p[1])); }); c.stroke(); }
  c.setLineDash([]);
  // a city's blocks: the shadow of each building (longer for a taller one), its roof, the tower standing on
  // it, and a thin line of its neon
  const blocks = (info.houses || []).filter(h => h.kind === 'block');
  if (blocks.length) {
    c.fillStyle = 'rgba(14, 8, 34, 0.42)';
    for (const h of blocks) { const o = clamp(h.h * 0.05, 0.8, 16) * k; c.fillRect(X(h.x - h.hx) + o * 0.7, X(h.z - h.hz) + o, h.hx * 2 * k, h.hz * 2 * k); }
    for (const h of blocks) {
      const x = X(h.x - h.hx), y = X(h.z - h.hz), w = h.hx * 2 * k, d = h.hz * 2 * k;
      c.fillStyle = shade(h.col, 0.78); c.fillRect(x, y, w, d);
      if (h.thx < h.hx - 0.5 || h.thz < h.hz - 0.5) { c.fillStyle = shade(h.col, 1.08); c.fillRect(X(h.tx - h.thx), X(h.tz - h.thz), h.thx * 2 * k, h.thz * 2 * k); }
      else { c.fillStyle = shade(h.col, 1.0); c.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, d - 2)); }
      if (h.neon) { c.strokeStyle = h.neon; c.globalAlpha = 0.75; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, d - 1); c.globalAlpha = 1; }
    }
  }
  // the houses of Mossbrook: little roofs
  for (const h of info.houses || []) {
    if (h.kind === 'block') continue;
    c.save(); c.translate(X(h.x), X(h.z)); c.rotate(-h.ry);
    c.shadowColor = 'rgba(0, 0, 0, .35)'; c.shadowBlur = 2; c.shadowOffsetX = 1; c.shadowOffsetY = 1.4;
    if (h.kind === 'gable') {
      const w = 6.4 * k * HK, d = 5.4 * k * HK; c.fillStyle = '#c9603a'; c.fillRect(-w / 2, -d / 2, w, d);
      c.shadowColor = 'transparent'; c.fillStyle = '#e88a58'; c.fillRect(-w / 2, -d / 2, w / 2, d);
    } else {
      const r = (h.kind === 'stump' ? 4.4 : 3.3) * k * HK;
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = h.kind === 'stump' ? '#8a5a32' : h.kind === 'mush' ? '#d84a5a' : '#d9883e'; c.fill();
      c.shadowColor = 'transparent';
      if (h.kind === 'mush') { c.fillStyle = '#fff4e0'; for (const [a, b] of [[-0.4, -0.3], [0.35, 0.1], [-0.1, 0.45]]) { c.beginPath(); c.arc(a * r, b * r, r * 0.16, 0, TAU); c.fill(); } }
      else { c.strokeStyle = 'rgba(60, 30, 10, .5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r * 0.55, 0, TAU); c.stroke(); }
    }
    c.restore();
  }
  return art;
}
// how each kind of plant looks on the map: [crown radius in metres, colour, colour of its lit top]
const TAU = Math.PI * 2, HK = 1.7;
const TREE = {
  oak: [4.6, '#2f7a34', '#6cc04a'], oak2: [4.2, '#3f8a34', '#9bd85a'], autumn: [4.6, '#b8502a', '#ffb347'],
  blossom: [4.2, '#d0709a', '#ffd0e6'], birch: [3.2, '#4f9a40', '#bfe878'], pine: [3.0, '#1d5236', '#3f8a50'],
  giantwood: [11, '#1d5e42', '#5cb86a'], mushroom: [3.2, '#c8406a', '#ff9ab4'], mushroom2: [2.8, '#6a58e8', '#b7fff4'],
  dead: [2.2, '#5e5044', '#8a7a68'], rock: [1.8, '#7c766c', '#c4beb0'], rock2: [1.8, '#7a8470', '#b8c2a8'],
  // the Sky Isles
  skyoak: [4.4, '#3f9a3a', '#8fe060'], sunbloom: [4.0, '#d09a20', '#ffe680'], skyblossom: [4.0, '#d08ab8', '#ffe0f2'], cloudpine: [3.0, '#2f7a5a', '#9fe0c0'],
  skyapple: [3.2, '#4f9a3a', '#ff9a7a'], crystal: [2.4, '#5a7ad8', '#d0f0ff'], crystal2: [1.6, '#7a6ae8', '#e8e0ff']
};
function shade(h, f) { const [r, g, b] = hex(h); return `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`; }

// the Gloom as a violet stain (worked out again whenever the map is opened, since healing changes it)
export function gloomLayer(info, n = 200) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(n, n), d = img.data, { x0, size } = info.box;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) / n * size, z = x0 + (j + 0.5) / n * size, k = info.gloom(x, z), o = (j * n + i) * 4;
    d[o] = 120; d[o + 1] = 40; d[o + 2] = 190; d[o + 3] = Math.round(clamp(k, 0, 1) * 150);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// old parchment over every place not yet seen: soft-edged, with paper grain and a darker, burnt-looking rim
export function fogLayer(explore) {
  const n = explore.n, m = n * 4, cv = document.createElement('canvas'); cv.width = cv.height = m;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(m, m), d = img.data, B = explore.bits;
  const bit = (i, j) => (i < 0 || j < 0 || i >= n || j >= n) ? 0 : B[j * n + i];
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    // how "seen" this spot is: the squares around it, blended
    const u = (x + 0.5) / 4 - 0.5, v = (y + 0.5) / 4 - 0.5, iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
    const sv = bit(iu, iv) * (1 - fu) * (1 - fv) + bit(iu + 1, iv) * fu * (1 - fv) + bit(iu, iv + 1) * (1 - fu) * fv + bit(iu + 1, iv + 1) * fu * fv;
    const seen = clamp((sv - 0.22) / 0.5, 0, 1), a = 1 - seen * seen * (3 - 2 * seen);
    const h = ((x * 374761393 + y * 668265263) ^ (x * y * 2654435761)) >>> 0, grain = ((h >>> 8) & 15) - 7;
    const blot = Math.sin(x * 0.045 + Math.sin(y * 0.031) * 2) * Math.sin(y * 0.052 + Math.sin(x * 0.027) * 2) * 9;
    const rim = a > 0.08 && a < 0.75 ? (1 - Math.abs(a - 0.4) / 0.36) * 46 : 0;
    const o = (y * m + x) * 4;
    d[o] = 216 + grain + blot - rim; d[o + 1] = 198 + grain + blot - rim * 1.15; d[o + 2] = 160 + grain * 0.8 + blot - rim * 1.4; d[o + 3] = Math.round(a * 248);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
