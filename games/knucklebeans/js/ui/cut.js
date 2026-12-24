// Cut shapes: everything angular in the interface is made here, as polygons with bevelled edges and light from the upper left.
const NS = 'http://www.w3.org/2000/svg';
export const svgEl = (tag, at = {}) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };
export const P = pts => pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
const D = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';

// ---------- colours ----------
const hex = c => { c = c.slice(1); if (c.length === 3) c = [...c].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
export const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/** lighter (k > 0) or darker (k < 0), the dark side leans to violet like the shadows in the world */
export const tone = (c, k) => k >= 0 ? mix(c, '#fffaf0', k) : mix(c, '#170f33', -k);
const LX = -.5, LY = -.86;                                   // where the light comes from
/** how light a bevel is that looks to (x, y): -1..1 */
export const lit = (x, y) => x * LX + y * LY;

// ---------- geometry ----------
/** Moves the outline of a polygon (clockwise; holes the other way round) inwards by d (a number, or one per edge).
 *  Returns the bevel faces [{ p: points, x, y }] (x, y = where the face looks) and the outline that is left. */
export function bevel(pts, d) {
  const n = pts.length, all = pts.map((a, i) => { const b = pts[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return { x: -y / l, y: x / l, w: Array.isArray(d) ? d[i] : d, L: [a], R: [b] }; });
  let A = all.slice(), V = pts, rest = 1;
  for (let g = 0; g < 60 && rest > 1e-6 && A.length > 2; g++) {
    const m = A.length, vel = A.map((e, k) => { const p = A[(k + m - 1) % m], q = p.x * e.y - p.y * e.x; return Math.abs(q) < .03 ? [e.x * e.w, e.y * e.w] : [(p.w * e.y - e.w * p.y) / q, (e.w * p.x - p.w * e.x) / q]; });
    let t = rest, hit = -1;
    for (let k = 0; k < m; k++) { const e = A[k], j = (k + 1) % m, len = (V[j][0] - V[k][0]) * e.y - (V[j][1] - V[k][1]) * e.x, r = (vel[k][0] - vel[j][0]) * e.y - (vel[k][1] - vel[j][1]) * e.x; if (r > 1e-9 && len / r < t) { t = Math.max(0, len / r); hit = k; } }
    V = V.map((p, k) => [p[0] + vel[k][0] * t, p[1] + vel[k][1] * t]); A.forEach((e, k) => { e.L.push(V[k]); e.R.push(V[(k + 1) % m]); });
    rest -= t; if (hit < 0) break; A.splice(hit, 1); V.splice(hit, 1);
  }
  return { faces: all.map(e => ({ p: [e.L[0], ...e.R, ...e.L.slice(1).reverse()], x: -e.x, y: -e.y })), inner: A.length > 2 ? V : [] };
}
/** an irregular zigzag line from a to b; amp = how far the teeth reach to the right of the way */
export function zigzag(a, b, step, amp, r = Math.random) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, n = Math.max(1, Math.round(l / step)), out = [a.slice()];
  for (let i = 0; i < n; i++) { const m = (i + .38 + r() * .24) / n * l, h = amp * (.55 + r() * .45), e = i === n - 1 ? l : (i + .92 + r() * .16) / n * l, o = i === n - 1 ? 0 : amp * r() * .18; out.push([a[0] + ux * m - uy * h, a[1] + uy * m + ux * h], [a[0] + ux * e - uy * o, a[1] + uy * e + ux * o]); }
  return out;
}

// ---------- words cut out of stone ----------
let GLYPHS = null;
export const setGlyphs = g => { GLYPHS = g; };
/** SVG text of a word made of facets. o: color, color2 (lower part with a zigzag border), ink, depth, bevel, slant, gap, wild (crooked), seed */
export function wordSvg(text, o = {}) {
  const G = o.glyphs || GLYPHS, c1 = o.color || '#f6efe2', c2 = o.color2, ink = o.ink || '#1d1b2e', dep = o.depth ?? 13, bw = o.bevel ?? 6.5, sl = o.slant ?? .12, gap = o.gap ?? 1, wild = o.wild ?? 1, r = rng(o.seed ?? hash(text)), line = o.line ?? 11;
  let x = 0, base = '', side = '', face = '', low = '', clip = ''; const id = 'z' + (hash(text + c1 + c2) % 1e6) + (o.id || '');
  for (const ch of text.toUpperCase()) {
    const g = G[ch]; if (!g) { x += 34; continue; }
    const rot = (r() - .5) * .05 * wild, up = (r() - .5) * 5 * wild, k = 1 + (r() - .5) * .06 * wild, cx = g[0] / 2;
    const T = p => { const X = (p[0] - cx) * k, Y = (p[1] - 50) * k; let a = X * Math.cos(rot) - Y * Math.sin(rot) + cx + x, b = X * Math.sin(rot) + Y * Math.cos(rot) + 50 + up; return [a + (100 - b) * sl, b]; };
    const cs = g[1].map(c => c.map(T)), bev = cs.map(c => bevel(c, bw)); let top = '', f = '', f2 = '';
    for (const c of cs) { base += D(c); c.forEach((p, i) => { const q = c[(i + 1) % c.length], nx = q[1] - p[1], ny = p[0] - q[0]; if (ny > 0 || (nx < 0 && ny > -.4 * Math.hypot(nx, ny))) return; side += `<path fill="${tone(ink, ny < 0 ? Math.abs(nx) > Math.abs(ny) ? .16 : .06 : .1)}" d="${D([p, q, [q[0], q[1] + dep], [p[0], p[1] + dep]])}"/>`; }); }
    for (const b of bev) { if (b.inner.length) top += D(b.inner); for (const q of b.faces) { const l = lit(q.x, q.y), kk = l > 0 ? l * .62 : l * .42; f += `<path fill="${tone(c1, kk)}" d="${D(q.p)}"/>`; if (c2) f2 += `<path fill="${tone(c2, kk)}" d="${D(q.p)}"/>`; } }
    face += `<path fill="${c1}" fill-rule="evenodd" d="${top}"/>` + f; if (c2) low += `<path fill="${c2}" fill-rule="evenodd" d="${top}"/>` + f2;
    x += g[0] + gap;
  }
  const w = x + 100 * sl, pad = 14; if (c2) { const y = o.cut ?? 62; clip = `<clipPath id="${id}"><path d="${D([...zigzag([-20, y + 8], [w + 20, y - 6], 24, -20, r), [w + 20, 160], [-20, 160]])}"/></clipPath>`; }
  return `<svg xmlns="${NS}" class="word" viewBox="${-pad} ${-pad} ${(w + pad * 2).toFixed(0)} ${100 + dep + pad * 2}" style="aspect-ratio:${((w + pad * 2) / (100 + dep + pad * 2)).toFixed(3)}">${clip}<path d="${base}" transform="translate(0 ${dep})" fill="${ink}" stroke="${ink}" stroke-width="${line}" stroke-linejoin="miter" stroke-miterlimit="3"/><path d="${base}" fill="${ink}" stroke="${ink}" stroke-width="${line}" stroke-linejoin="miter" stroke-miterlimit="3"/>${side}<g stroke-width=".5" stroke-linejoin="round">${face}</g>${c2 ? `<g clip-path="url(#${id})">${low}</g>` : ''}</svg>`;
}
