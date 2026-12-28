// Small helpers.
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);                          // moves a towards b, the same at every frame rate
export const angle = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };  // -PI..PI
export const turnTo = (a, b, max) => { const d = angle(b - a); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; };
export const dampAngle = (a, b, k, dt) => a + angle(b - a) * (1 - Math.exp(-k * dt));
export const easeOut = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p);
/** the same numbers on every machine for the same seed */
export function rng(seed) { let s = (seed * 1000003) >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pick = (list, r = Math.random) => list[Math.min(list.length - 1, r() * list.length | 0)];
export const shuffle = (list, r = Math.random) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
/** a value that swings after its target like a spring */
export class Spring { constructor(k = 180, d = 14, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; this.to = x; } step(dt) { dt = Math.min(dt, .04); for (let i = 0; i < 2; i++) { const h = dt / 2; this.v += ((this.to - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; } kick(v) { this.v += v; } }
/** tries something over the net a few times before it gives up: f(0), f(1), f(2) */
export async function again(f, n = 3) { for (let i = 0; ; i++) try { return await f(i); } catch (e) { if (i >= n - 1) throw e; await new Promise(r => setTimeout(r, 500 * 3 ** i)); } }
/** a module; a second try asks for it under another name, because browsers can remember a failed one */
export const later = i => i ? '?again=' + i : '';
