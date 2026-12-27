// Small helpers for all screens.
import { cut } from './cut.js';
import { icon } from './symbols.js';

/** h('div.card.big#id', { onclick, style: { '--c': '#fff' }, title }, 'text', element, [more]) - text is always plain text */
export const h = (sel, ...kids) => {
  const [, tag, rest] = sel.match(/^([a-z0-9]*)(.*)$/i), e = document.createElement(tag || 'div');
  for (const m of rest.match(/[.#][\w-]+/g) || []) if (m[0] === '#') e.id = m.slice(1); else e.classList.add(m.slice(1));
  put(e, kids); return e;
};
export const put = (e, kids) => {
  for (const k of [kids].flat(4)) {
    if (k == null || k === false || k === true) continue; if (k instanceof Node) { e.append(k); continue; } if (typeof k !== 'object') { e.append(String(k)); continue; }
    for (const a in k) { const v = k[a]; if (v == null || v === false) continue; if (a.startsWith('on')) e.addEventListener(a.slice(2), v); else if (a === 'style' && typeof v === 'object') for (const p in v) e.style.setProperty(p, v[p]); else if (a === 'html') e.innerHTML = v; else e.setAttribute(a, v === true ? '' : v); }
  }
  return e;
};
export const fill = (e, ...kids) => { e.replaceChildren(); return put(e, kids); };
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const onTap = (e, f) => { e.addEventListener('click', f); return e; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+$)/g, ' ');
export const short = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + ' M' : n >= 1e4 ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + ' k' : num(n);
export const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
/** text with **bold** parts as nodes */
export const rich = t => String(t ?? '').split('**').map((x, i) => i % 2 ? h('b', x) : x);

/** The design is drawn for 1920 x 1080; 1rem = 100 of its pixels. Small windows get slightly larger text. */
export let S = 1;
export const fit = () => { S = Math.min(innerWidth / 1920, innerHeight / 1080) ** .86; document.documentElement.style.fontSize = (S * 100).toFixed(2) + 'px'; };

/** a button: btn('PLAY', { icon, kind: 'go' | 'light' | 'plain' | 'bad', cls, on, cut: {}, sound }) */
export const btn = (label, o = {}) => {
  const b = h(`button.btn.${o.kind || 'plain'}`, { type: 'button', title: o.title, 'aria-label': o.title }, h('span.in', o.icon && icon(o.icon), label != null && label !== '' && h('span.lb', label), o.more));
  if (o.cls) b.classList.add(...o.cls.split(' ')); if (o.on) b.addEventListener('click', o.on);
  return cut(b, { c: [14, 8, 18, 7], b: 4, w: 2.5, drop: o.kind === 'go' ? 11 : 7, planes: 2, ...o.cut });
};
/** a panel cut out of a dark slab */
export const slab = (sel, o, ...kids) => cut(h(sel, ...kids), { c: [26, 12, 32, 10], b: 5, w: 4, drop: 0, planes: 2, ...o });
/** a key on the keyboard or a mouse button */
export const key = k => /^(LMB|RMB|MMB)$/.test(k) ? h('span.key.mouse', icon('mouse_' + k[0].toLowerCase())) : cut(h('span.key', { 'data-k': k }, h('span.in', k)), { c: [6, 3, 7, 3], b: 2.5, w: 1, drop: 4, planes: 0 });
/** plays the css animation cls again from the start */
export const replay = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
