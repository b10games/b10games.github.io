// The word mark: KNUCKLE in stone above a fist whose five fingers carry B E A N S.
import { bevel, lit, tone, zigzag, rng, P, wordSvg } from './cut.js';
import { GLYPHS } from './glyphs.js';

const D = p => 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
const block = (pts, col, b) => { const { faces, inner } = bevel(pts, b); return `<path fill="${col}" stroke="${col}" d="${D(inner)}"/>` + faces.map(f => { const l = lit(f.x, f.y), c = tone(col, l > 0 ? l * .55 : l * .5); return `<path fill="${c}" stroke="${c}" d="${D(f.p)}"/>`; }).join(''); };
const INK = '#1d1b2e', SKIN = '#ff6b57', BAND = '#f6efe2';
// the fingers: outline in a field 520 x 200, letter middle, size and turn of the letter
const FINGERS = [
  { p: [[14, 34], [34, 8], [92, 4], [108, 26], [110, 142], [94, 160], [28, 162], [12, 144]], c: 'B', at: [61, 92], k: .84, r: -3 },
  { p: [[114, 20], [134, -6], [196, -10], [214, 14], [215, 146], [198, 165], [130, 164], [115, 146]], c: 'E', at: [164, 86], k: .9, r: -1 },
  { p: [[219, 14], [238, -10], [300, -8], [318, 16], [318, 147], [300, 165], [236, 166], [220, 147]], c: 'A', at: [268, 86], k: .9, r: 1 },
  { p: [[323, 24], [340, 0], [398, 4], [417, 28], [415, 142], [398, 160], [338, 163], [322, 145]], c: 'N', at: [369, 90], k: .86, r: 3 },
  { p: [[424, 70], [446, 40], [494, 42], [518, 74], [512, 150], [484, 178], [440, 180], [421, 158]], c: 'S', at: [469, 112], k: .8, r: 7 },
];
const letter = (f, col) => { const g = GLYPHS[f.c], a = f.r * Math.PI / 180, T = p => { const x = (p[0] - g[0] / 2) * f.k, y = (p[1] - 50) * f.k; return [f.at[0] + x * Math.cos(a) - y * Math.sin(a), f.at[1] + x * Math.sin(a) + y * Math.cos(a)]; }, cs = g[1].map(c => c.map(T)); let top = '', s = '';
  for (const c of cs) { const b = bevel(c, 5); if (b.inner.length) top += D(b.inner); for (const q of b.faces) { const l = lit(q.x, q.y), t = tone(col, l > 0 ? l * .6 : l * .42); s += `<path fill="${t}" stroke="${t}" d="${D(q.p)}"/>`; } }
  const o = cs.map(D).join(''); return `<path d="${o}" transform="translate(0 5)" fill="${INK}" stroke="${INK}" stroke-width="7"/><path d="${o}" fill="${INK}" stroke="${INK}" stroke-width="7"/><path fill="${col}" stroke="${col}" fill-rule="evenodd" d="${top}"/>${s}`; };
/** the fist with the five letters */
export function fist() {
  const r = rng(11), base = FINGERS.map(f => D(f.p)).join(''); let s = '';
  const under = [[20, 150], [100, 156], [200, 160], [310, 160], [412, 150], [500, 166], [486, 196], [404, 214], [250, 222], [110, 214], [34, 194]];
  s += `<g stroke="${INK}" stroke-width="15" stroke-linejoin="miter" stroke-miterlimit="3" fill="${INK}"><path d="${D(under)}" transform="translate(0 16)"/><path d="${base}" transform="translate(0 16)"/><path d="${D(under)}"/><path d="${base}"/></g><g stroke-width=".6">`;
  s += block(under, tone(SKIN, -.34), 7);
  for (const f of FINGERS) { const ys = f.p.map(p => p[1]), top = Math.min(...ys), bot = Math.max(...ys), id = 'f' + f.c; s += block(f.p, SKIN, 9); s += `<clipPath id="${id}"><path d="${D([...zigzag([f.p[0][0] - 20, bot - 26], [f.p[4][0] + 30, bot - 30], 21, 11, r), [f.p[4][0] + 30, bot + 20], [f.p[0][0] - 20, bot + 20]])}"/></clipPath><g clip-path="url(#${id})">${block(f.p, BAND, 9)}</g>`; const cx = (f.p[1][0] + f.p[2][0]) / 2; s += `<path fill="${tone(SKIN, .3)}" d="${D([[cx - 20, top + 12], [cx + 16, top + 10], [cx + 8, top + 19], [cx - 12, top + 20]])}"/>`; }
  return s + '</g>' + FINGERS.map(f => letter(f, '#fff6e4')).join('');
}
/** the whole logo as SVG text */
export function logo() {
  const w = wordSvg('KNUCKLE', { color: '#ffc83d', color2: '#ff9d2e', cut: 66, depth: 16, bevel: 7, slant: .1, wild: 1.5, seed: 5, line: 14, gap: 2 }).replace('<svg ', '<svg x="0" y="0" width="600" height="190" ');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="logo" viewBox="-6 0 612 392"><g transform="translate(42 164)">${fist()}</g>${w}</svg>`;
}
/** the small mark: only the fist */
export const mark = () => `<svg xmlns="http://www.w3.org/2000/svg" class="logomark" viewBox="-6 -28 540 276">${fist().replace(/id="f/g, 'id="m').replace(/url\(#f/g, 'url(#m')}</svg>`;
