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
    for (const b of bev) { if (b.inner.length) top += D(b.inner); for (const q of b.faces) { const l = lit(q.x, q.y), kk = l > 0 ? l * .62 : l * .42; f += `<path fill="${tone(c1, kk)}" stroke="${tone(c1, kk)}" d="${D(q.p)}"/>`; if (c2) f2 += `<path fill="${tone(c2, kk)}" stroke="${tone(c2, kk)}" d="${D(q.p)}"/>`; } }
    face += `<path fill="${c1}" stroke="${c1}" fill-rule="evenodd" d="${top}"/>` + f; if (c2) low += `<path fill="${c2}" stroke="${c2}" fill-rule="evenodd" d="${top}"/>` + f2;
    x += g[0] + gap;
  }
  const w = x + 100 * sl, pad = 14; if (c2) { const y = o.cut ?? 62; clip = `<clipPath id="${id}"><path d="${D([...zigzag([-20, y + 8], [w + 20, y - 6], 24, -20, r), [w + 20, 160], [-20, 160]])}"/></clipPath>`; }
  return `<svg xmlns="${NS}" class="word" viewBox="${-pad} ${-pad} ${(w + pad * 2).toFixed(0)} ${100 + dep + pad * 2}" style="aspect-ratio:${((w + pad * 2) / (100 + dep + pad * 2)).toFixed(3)}">${clip}<path d="${base}" transform="translate(0 ${dep})" fill="${ink}" stroke="${ink}" stroke-width="${line}" stroke-linejoin="miter" stroke-miterlimit="3"/><path d="${base}" fill="${ink}" stroke="${ink}" stroke-width="${line}" stroke-linejoin="miter" stroke-miterlimit="3"/>${side}<g stroke-width=".5" stroke-linejoin="round">${face}</g>${c2 ? `<g clip-path="url(#${id})" stroke-width=".5" stroke-linejoin="round">${low}</g>` : ''}</svg>`;
}

// ---------- slabs: panels, buttons, cards ----------
let uid = 0; const RO = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(l => { for (const e of l) draw(e.target); });
/** Gives an element a cut shape behind its content; the colours come from css: --c (surface), --hi / --lo (light and shade), --c2 --hi2 --lo2 (second colour), --x (thickness).
 *  o: c [top left, top right, bottom right, bottom left] size of the cut corners (number or [x, y]), b bevel, w crookedness, s slant, drop thickness, planes 0..3,
 *     z { y | x, amp, step, end } zigzag border of the second colour (from the top / left, negative = from the bottom / right), shine */
export function cut(el, o = {}) {
  const svg = svgEl('svg', { class: 'cuts', 'aria-hidden': 'true' }), n = ++uid; el.prepend(svg); el.classList.add('cut');
  el._cut = { c: [16, 8, 20, 6], b: 5, w: 3, s: 0, drop: 0, planes: 2, id: 'c' + n, svg, ...o, seed: hash(o.seed ?? n * 7919) }; RO?.observe(el); return el;
}
export function recut(el, o) { if (!el._cut) return; Object.assign(el._cut, o); el._cut.key = ''; draw(el); }
/** the part of a polygon on the right side of the way a -> b */
const half = (poly, a, b) => { const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], s = side(p), t = side(q); if (s >= 0) out.push(p); if (s * t < 0) { const k = s / (s - t); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return out; };
const poly = (cls, p) => p.length > 2 ? `<polygon class="${cls}" points="${P(p)}"/>` : '';
/** the outline of a slab w x h, in pixels, clockwise */
export function outline(w, h, o, k, r) {
  const q = () => r() * o.w * k, lim = Math.min(w, h) * .5, sl = (o.s || 0) * k, pts = [], X = (x, y) => x * (w - Math.abs(sl)) / w + (sl > 0 ? sl * (1 - y / h) : -sl * y / h), add = (x, y) => pts.push([X(x, y), y]);
  const c = o.c.map(v => { const z = Array.isArray(v) ? v : [v * (.95 + r() * .5), v * (.62 + r() * .4)]; return [Math.min(z[0] * k, lim), Math.min(z[1] * k, lim * .94)]; }), W = w > 230 * k && o.w, H = h > 200 * k && o.w;
  add(c[0][0] || q(), q()); if (W) add(w * (.3 + r() * .4), q() * 1.3);
  if (c[1][0]) { add(w - c[1][0], q()); add(w - q(), c[1][1]); } else add(w - q(), q()); if (H) add(w - q() * 1.3, h * (.35 + r() * .3));
  if (c[2][0]) { add(w - q(), h - c[2][1]); add(w - c[2][0], h - q()); } else add(w - q(), h - q()); if (W) add(w * (.7 - r() * .4), h - q() * 1.3);
  if (c[3][0]) { add(c[3][0], h - q()); add(q(), h - c[3][1]); } else add(q(), h - q()); if (H) add(q() * 1.3, h * (.65 - r() * .3)); if (c[0][0]) add(q(), c[0][1]);
  return pts;
}
function draw(el) {
  const o = el._cut, k = parseFloat(document.documentElement.style.fontSize) / 100 || 1, w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || o.key === w + ' ' + h + ' ' + k) return; o.key = w + ' ' + h + ' ' + k;
  const r = rng(o.seed), pts = outline(w, h, o, k, r), n = pts.length, B = o.b * k, d = o.drop * k, down = pts.map(p => [p[0], p[1] + d]); let s = '', f = '';
  const out = pts.map((a, i) => { const b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
  if (d) { s += `<g class="bs">` + poly('x0', down); out.forEach((m, i) => { if (m[1] < .12) return; const j = (i + 1) % n; s += poly(m[0] < -.3 ? 'x1' : m[0] > .3 ? 'x2' : 'x0', [pts[i], pts[j], down[j], down[i]]); }); s += '</g>'; } else s += `<g class="bs">${poly('x0', pts)}</g>`;
  const bv = B ? bevel(pts, out.map(m => B * (m[1] < -.5 ? .85 : m[1] > .5 ? 1.25 : 1) * (.85 + r() * .3))) : { faces: [], inner: pts }, I = bv.inner; f += poly('t0', I);
  if (o.planes > 0) { const u = .6 + r() * .22, v = .45 + r() * .3; f += poly('p1', half(I, [w, h * v], [w * u, 0])); if (o.planes > 2) f += poly('p3', half(I, [w, h * v * .5], [w * (u + .16), 0])); }
  if (o.planes > 1) f += poly('p2', half(I, [0, h * (.5 + r() * .25)], [w * (.22 + r() * .25), h]));
  for (const q of bv.faces) { const v = lit(q.x, q.y); f += poly(v > .72 ? 'h3' : v > .3 ? 'h2' : v > 0 ? 'h1' : v > -.35 ? 's1' : v > -.75 ? 's2' : 's3', q.p); }
  s += `<g class="tp"><g class="z1">${f}</g>`;
  if (o.z) {
    const z = o.z, L = z.y != null, at = (L ? z.y : z.x) * k, neg = at < 0, y = neg ? (L ? h : w) + at : at, y2 = y + (z.end ?? 0) * k, a = L ? [-9, y] : [y, -9], b = L ? [w + 9, y2] : [y2, h + 9], t = zigzag(a, b, (z.step || 26) * k, (z.amp || 14) * k * (L ? 1 : -1) * (neg ? -1 : 1), r);
    const far = L ? (neg ? [[w + 9, h + 99], [-9, h + 99]] : [[w + 9, -99], [-9, -99]]) : (neg ? [[w + 99, h + 9], [w + 99, -9]] : [[-99, h + 9], [-99, -9]]);
    s += `<clipPath id="${o.id}">${poly('', [...t, ...far])}</clipPath><g class="z2" clip-path="url(#${o.id})">${f}</g>`;
  }
  if (o.shine) s += `<clipPath id="${o.id}s">${poly('', pts)}</clipPath><g clip-path="url(#${o.id}s)"><polygon class="shine" points="${P([[-h * .9, h], [-h * .5, 0], [-h * .1, 0], [-h * .5, h]])}" style="--w:${w + h * 1.6}px"/></g>`;
  o.svg.innerHTML = s + '</g>';
}
