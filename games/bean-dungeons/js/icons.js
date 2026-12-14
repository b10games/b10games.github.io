// Ability icons, painted once on canvases: a glowing badge in the ability's element colours with a white-hot
// symbol that matches the effect (a flame, a poison drop, a lightning bolt, an ice crystal, a tornado...).
import { ELEM_COLS } from './fx.js';

const cache = new Map();
const TAU = Math.PI * 2;
function blade(g, x0, y0, x1, y1, w) { const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); g.save(); g.translate(x0, y0); g.rotate(a); g.beginPath(); g.moveTo(0, -w * 0.5); g.lineTo(L * 0.82, -w * 0.5); g.lineTo(L, 0); g.lineTo(L * 0.82, w * 0.5); g.lineTo(0, w * 0.5); g.closePath(); g.fill(); g.fillRect(-w * 0.2, -w * 1.4, w * 0.5, w * 2.8); g.fillRect(-w * 2.4, -w * 0.32, w * 2.2, w * 0.64); g.restore(); }
function crescent(g, cx, cy, r, a0, a1, w) { g.beginPath(); g.arc(cx, cy, r, a0, a1); g.arc(cx + Math.cos((a0 + a1) / 2) * w, cy + Math.sin((a0 + a1) / 2) * w, r - w * 0.4, a1, a0, true); g.closePath(); g.fill(); }
function star(g, cx, cy, r, n = 4, k = 0.28, rot = 0) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = i % 2 ? r * k : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); }
function flame(g, cx, cy, s) { g.beginPath(); g.moveTo(cx, cy - 30 * s); g.bezierCurveTo(cx + 22 * s, cy - 8 * s, cx + 20 * s, cy + 22 * s, cx, cy + 24 * s); g.bezierCurveTo(cx - 20 * s, cy + 22 * s, cx - 20 * s, cy + 2 * s, cx - 8 * s, cy - 10 * s); g.bezierCurveTo(cx - 6 * s, cy - 2 * s, cx - 2 * s, cy + 2 * s, cx + 1 * s, cy - 4 * s); g.bezierCurveTo(cx + 4 * s, cy - 14 * s, cx - 2 * s, cy - 22 * s, cx, cy - 30 * s); g.fill(); }
function bolt(g, cx, cy, s) { g.beginPath(); g.moveTo(cx + 6 * s, cy - 32 * s); g.lineTo(cx - 14 * s, cy + 4 * s); g.lineTo(cx - 1 * s, cy + 4 * s); g.lineTo(cx - 8 * s, cy + 32 * s); g.lineTo(cx + 15 * s, cy - 6 * s); g.lineTo(cx + 2 * s, cy - 6 * s); g.closePath(); g.fill(); }
function drop(g, cx, cy, s) { g.beginPath(); g.moveTo(cx, cy - 28 * s); g.bezierCurveTo(cx + 20 * s, cy - 2 * s, cx + 20 * s, cy + 22 * s, cx, cy + 22 * s); g.bezierCurveTo(cx - 20 * s, cy + 22 * s, cx - 20 * s, cy - 2 * s, cx, cy - 28 * s); g.fill(); }
function crystal(g, cx, cy, h, w, rot = 0) { g.save(); g.translate(cx, cy); g.rotate(rot); g.beginPath(); g.moveTo(0, -h); g.lineTo(w, -h * 0.55); g.lineTo(w, h * 0.6); g.lineTo(0, h); g.lineTo(-w, h * 0.6); g.lineTo(-w, -h * 0.55); g.closePath(); g.fill(); g.restore(); }
function ring(g, cx, cy, r, w) { g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); }
function arrow(g, x0, y0, x1, y1, w) { const a = Math.atan2(y1 - y0, x1 - x0); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.beginPath(); g.moveTo(x1 + Math.cos(a) * w, y1 + Math.sin(a) * w); g.lineTo(x1 + Math.cos(a + 2.5) * w * 2.2, y1 + Math.sin(a + 2.5) * w * 2.2); g.lineTo(x1 + Math.cos(a - 2.5) * w * 2.2, y1 + Math.sin(a - 2.5) * w * 2.2); g.fill(); }
function snow(g, cx, cy, r, w) { g.lineWidth = w; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); const mx = cx + Math.cos(a) * r * 0.6, my = cy + Math.sin(a) * r * 0.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a + s * 0.8) * r * 0.3, my + Math.sin(a + s * 0.8) * r * 0.3); g.stroke(); } } }
function swirl(g, cx, cy, r, turns, w) { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * turns * TAU, rr = r * t; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }

// each glyph draws on a 100x100 box, centre (50, 50); main colour already set for fill and stroke
const GLYPH = {
  dash: (g, C) => { g.globalAlpha = 0.55; for (let i = 0; i < 3; i++) g.fillRect(14, 36 + i * 12, 26 - i * 6, 4); g.globalAlpha = 1; blade(g, 30, 72, 84, 22, 9); },
  spin: (g, C) => { crescent(g, 50, 50, 34, -2.6, 0.6, 12); g.save(); g.translate(100, 100); g.rotate(Math.PI); crescent(g, 50, 50, 34, -2.6, 0.6, 12); g.restore(); },
  wave: (g, C) => { crescent(g, 30, 50, 36, -1.1, 1.1, 16); g.globalAlpha = 0.6; crescent(g, 16, 50, 30, -1, 1, 10); g.globalAlpha = 0.3; crescent(g, 4, 50, 26, -0.9, 0.9, 8); g.globalAlpha = 1; },
  sun: (g, C) => { star(g, 50, 50, 42, 4, 0.18); star(g, 50, 50, 26, 4, 0.3, Math.PI / 4); g.fillStyle = C[0]; g.beginPath(); g.arc(50, 50, 10, 0, TAU); g.fill(); },
  crack: (g, C) => { g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(50, 92); g.lineTo(44, 72); g.lineTo(56, 58); g.lineTo(46, 42); g.lineTo(54, 26); g.lineTo(50, 8); g.stroke(); flame(g, 30, 60, 0.45); flame(g, 70, 44, 0.5); flame(g, 50, 22, 0.35); },
  sweep: (g, C) => { crescent(g, 50, 62, 40, -3.0, -0.15, 16); blade(g, 50, 62, 88, 30, 7); },
  flame: (g, C) => { flame(g, 50, 52, 1.15); g.fillStyle = C[0]; flame(g, 50, 62, 0.5); },
  meteor: (g, C) => { g.globalAlpha = 0.5; g.lineWidth = 10; g.beginPath(); g.moveTo(12, 10); g.lineTo(52, 58); g.stroke(); g.globalAlpha = 1; blade(g, 30, 30, 70, 82, 12); star(g, 70, 84, 18, 6, 0.4); },
  draw: (g, C) => { g.lineWidth = 3; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(8, 50); g.lineTo(92, 50); g.stroke(); g.globalAlpha = 1; blade(g, 14, 62, 90, 38, 7); for (let i = 0; i < 3; i++) star(g, 30 + i * 22, 50, 7, 4, 0.3); },
  cuts: (g, C) => { g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * 0.9, x = 50 + Math.cos(a) * 18, y = 50 + Math.sin(a) * 18; g.beginPath(); g.moveTo(x - Math.cos(a + 1) * 22, y - Math.sin(a + 1) * 22); g.lineTo(x + Math.cos(a + 1) * 22, y + Math.sin(a + 1) * 22); g.stroke(); } },
  step: (g, C) => { g.globalAlpha = 0.35; g.beginPath(); g.ellipse(26, 56, 14, 22, 0, 0, TAU); g.fill(); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(44, 52, 14, 22, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.ellipse(66, 48, 15, 23, 0, 0, TAU); g.fill(); blade(g, 70, 76, 92, 14, 5); },
  blossom: (g, C) => { for (let i = 0; i < 5; i++) { g.save(); g.translate(50, 50); g.rotate(i / 5 * TAU); g.beginPath(); g.ellipse(0, -22, 12, 20, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = C[0]; g.beginPath(); g.arc(50, 50, 9, 0, TAU); g.fill(); },
  claw: (g, C) => { for (let i = -1; i <= 1; i++) { g.save(); g.translate(50 + i * 18, 50); g.rotate(0.35); g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(9, 0, 0, 36); g.quadraticCurveTo(3, 0, 0, -36); g.lineTo(-5, 0); g.fill(); g.restore(); } drop(g, 80, 76, 0.35); },
  knives: (g, C) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; blade(g, 50 + Math.cos(a) * 12, 50 + Math.sin(a) * 12, 50 + Math.cos(a) * 44, 50 + Math.sin(a) * 44, 5); } },
  cloud: (g, C) => { for (const [x, y, r] of [[34, 58, 18], [52, 48, 22], [70, 58, 17], [50, 66, 18]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.fillStyle = C[2]; g.beginPath(); g.arc(44, 56, 4, 0, TAU); g.arc(58, 56, 4, 0, TAU); g.fill(); g.fillRect(44, 66, 14, 4); },
  clones: (g, C) => { for (let i = 0; i < 4; i++) { g.globalAlpha = 0.35 + i * 0.2; g.beginPath(); g.ellipse(20 + i * 20, 56 - (i % 2) * 8, 11, 18, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; blade(g, 10, 86, 92, 12, 4); },
  axe: (g, C) => { g.save(); g.translate(50, 50); g.rotate(-0.6); g.fillRect(-3, -40, 6, 80); g.beginPath(); g.moveTo(3, -32); g.quadraticCurveTo(38, -28, 32, 4); g.quadraticCurveTo(22, -12, 3, -8); g.fill(); g.beginPath(); g.moveTo(-3, -32); g.quadraticCurveTo(-38, -28, -32, 4); g.quadraticCurveTo(-22, -12, -3, -8); g.fill(); g.restore(); g.globalAlpha = 0.5; ring(g, 50, 50, 44, 3); },
  tornado: (g, C) => { g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const y = 18 + i * 13, w = 38 - i * 6; g.beginPath(); g.ellipse(50 + Math.sin(i) * 5, y, w, 5, 0, 0, Math.PI * 1.6); g.stroke(); } },
  leap: (g, C) => { g.lineWidth = 5; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(14, 80); g.quadraticCurveTo(40, 0, 74, 58); g.stroke(); g.setLineDash([]); star(g, 74, 72, 22, 7, 0.4); },
  thrust: (g, C) => { g.globalAlpha = 0.5; for (let i = 0; i < 3; i++) g.fillRect(8, 44 + (i - 1) * 10, 30, 3); g.globalAlpha = 1; g.fillRect(14, 47, 60, 6); g.beginPath(); g.moveTo(68, 38); g.lineTo(94, 50); g.lineTo(68, 62); g.closePath(); g.fill(); },
  bolt: (g, C) => { g.save(); g.translate(50, 50); g.rotate(0.6); g.fillRect(-3, -40, 6, 56); g.beginPath(); g.moveTo(-9, -34); g.lineTo(0, -48); g.lineTo(9, -34); g.fill(); g.restore(); bolt(g, 64, 62, 0.6); },
  storm: (g, C) => { for (const [x, y, r] of [[34, 30, 16], [52, 24, 19], [68, 32, 15]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } bolt(g, 38, 66, 0.55); bolt(g, 64, 70, 0.5); },
  spear: (g, C) => { g.fillRect(46, 4, 8, 66); g.beginPath(); g.moveTo(36, 62); g.lineTo(50, 96); g.lineTo(64, 62); g.closePath(); g.fill(); bolt(g, 24, 40, 0.4); bolt(g, 78, 44, 0.4); },
  shock: (g, C) => { ring(g, 50, 62, 34, 5); ring(g, 50, 62, 20, 4); g.save(); g.translate(50, 30); g.fillRect(-16, -16, 32, 22); g.fillRect(-3, 4, 6, 30); g.restore(); },
  quake: (g, C) => { for (let i = 0; i < 3; i++) { const x = 20 + i * 28, h = 22 + i * 10; g.beginPath(); g.moveTo(x - 10, 82); g.lineTo(x - 3, 82 - h); g.lineTo(x + 3, 82 - h * 0.7); g.lineTo(x + 11, 82); g.fill(); } g.fillRect(6, 84, 88, 6); },
  vortex: (g, C) => { swirl(g, 50, 50, 42, 2.6, 6); g.fillStyle = C[0]; g.beginPath(); g.arc(50, 50, 7, 0, TAU); g.fill(); },
  magma: (g, C) => { g.lineWidth = 6; g.lineJoin = 'round'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; g.beginPath(); g.moveTo(50, 50); g.lineTo(50 + Math.cos(a) * 22, 50 + Math.sin(a) * 22 + 6); g.lineTo(50 + Math.cos(a + 0.2) * 42, 50 + Math.sin(a + 0.2) * 42); g.stroke(); } g.beginPath(); g.arc(50, 50, 12, 0, TAU); g.fill(); },
  scythe: (g, C) => { g.save(); g.translate(50, 50); g.rotate(0.5); g.fillRect(-3, -40, 6, 84); g.beginPath(); g.moveTo(3, -40); g.quadraticCurveTo(44, -40, 40, -2); g.quadraticCurveTo(30, -26, 3, -28); g.fill(); g.restore(); },
  souls: (g, C) => { for (const [x, y, s] of [[30, 62, 0.8], [52, 40, 1], [74, 60, 0.75]]) { g.beginPath(); g.arc(x, y - 6 * s, 12 * s, Math.PI, 0); g.lineTo(x + 12 * s, y + 12 * s); for (let i = 0; i < 4; i++) g.lineTo(x + 12 * s - (i + 1) * 6 * s, y + (i % 2 ? 12 : 6) * s); g.closePath(); g.fill(); } },
  spiral: (g, C) => { swirl(g, 50, 50, 44, 1.8, 5); g.save(); g.translate(78, 30); g.rotate(0.9); g.fillRect(-2, -10, 4, 22); g.beginPath(); g.moveTo(2, -10); g.quadraticCurveTo(18, -10, 16, 4); g.quadraticCurveTo(12, -4, 2, -4); g.fill(); g.restore(); },
  moon: (g, C) => { g.beginPath(); g.arc(50, 50, 36, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(62, 42, 32, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; star(g, 70, 64, 8, 4, 0.3); },
  frost: (g, C) => { g.globalAlpha = 0.8; for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; crystal(g, 50 + Math.sin(a) * 28, 62 - Math.cos(a) * 28, 14, 5, a); } g.globalAlpha = 1; crescent(g, 50, 78, 34, -2.5, -0.64, 10); },
  spikes: (g, C) => { for (let i = 0; i < 5; i++) { const x = 14 + i * 18, h = i === 2 ? 36 : i % 2 ? 26 : 18; crystal(g, x, 80 - h, h, 7); } g.fillRect(4, 84, 92, 5); },
  prison: (g, C) => { g.globalAlpha = 0.45; g.beginPath(); g.ellipse(50, 54, 26, 34, 0, 0, TAU); g.fill(); g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; crystal(g, 50 + Math.cos(a) * 30, 54 + Math.sin(a) * 34, 14, 5, a + Math.PI / 2); } },
  snowflake: (g, C) => { snow(g, 50, 50, 40, 6); },
  plasma: (g, C) => { crescent(g, 40, 50, 38, -1.3, 1.3, 14); for (let i = 0; i < 3; i++) star(g, 66 + (i - 1) * 4, 50 + (i - 1) * 24, 9, 4, 0.3); },
  zigzag: (g, C) => { g.lineWidth = 8; g.lineJoin = 'miter'; g.lineCap = 'round'; g.beginPath(); g.moveTo(12, 80); g.lineTo(36, 30); g.lineTo(58, 72); g.lineTo(86, 20); g.stroke(); star(g, 86, 20, 12, 4, 0.3); },
  nova: (g, C) => { star(g, 50, 50, 44, 8, 0.35); g.fillStyle = C[0]; g.beginPath(); g.arc(50, 50, 14, 0, TAU); g.fill(); },
  horizon: (g, C) => { crescent(g, 20, 50, 46, -1.2, 1.2, 22); g.globalAlpha = 0.5; g.fillRect(8, 48, 84, 4); g.globalAlpha = 1; },
  // Venom Whip
  whip: (g, C) => { g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 84); g.bezierCurveTo(30, 24, 62, 92, 82, 30); g.stroke(); g.lineWidth = 12; g.beginPath(); g.moveTo(8, 94); g.lineTo(18, 80); g.stroke(); star(g, 84, 26, 16, 6, 0.38); },
  coil: (g, C) => { swirl(g, 50, 52, 40, 2.3, 6); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 92); g.lineTo(22, 78); g.stroke(); drop(g, 82, 22, 0.35); },
  serpent: (g, C) => { g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(12, 86); g.bezierCurveTo(30, 50, 58, 96, 70, 46); g.stroke(); g.beginPath(); g.ellipse(74, 34, 15, 11, -0.9, 0, TAU); g.fill(); g.fillStyle = C[2]; g.beginPath(); g.arc(78, 30, 3.5, 0, TAU); g.fill(); g.strokeStyle = C[1]; g.lineWidth = 3; g.beginPath(); g.moveTo(84, 22); g.lineTo(92, 12); g.moveTo(88, 17); g.lineTo(94, 20); g.stroke(); },
  hydra: (g, C) => { g.lineWidth = 9; g.lineCap = 'round'; for (const [x0, x1, y1] of [[34, 18, 30], [50, 50, 16], [66, 82, 30]]) { g.beginPath(); g.moveTo(x0, 94); g.quadraticCurveTo(x0 + (x1 - x0) * 0.2, 58, x1, y1); g.stroke(); g.beginPath(); g.ellipse(x1, y1 - 4, 10, 8, 0, 0, TAU); g.fill(); } g.fillStyle = C[2]; for (const [x, y] of [[18, 24], [50, 10], [82, 24]]) { g.beginPath(); g.arc(x + 3, y, 2.5, 0, TAU); g.fill(); } },
  // Dragon Claws
  clawdash: (g, C) => { g.globalAlpha = 0.5; for (let i = 0; i < 3; i++) g.fillRect(6, 30 + i * 16, 22 - i * 5, 4); g.globalAlpha = 1; for (let i = 0; i < 3; i++) { g.save(); g.translate(44 + i * 16, 50); g.rotate(-0.5); g.beginPath(); g.moveTo(0, -38); g.quadraticCurveTo(8, 0, 0, 38); g.quadraticCurveTo(2, 0, 0, -38); g.fill(); g.restore(); } },
  frenzy: (g, C) => { for (const [x, y, r] of [[34, 40, -0.6], [62, 38, 0.6], [48, 66, -0.2]]) for (let i = 0; i < 3; i++) { g.save(); g.translate(x + (i - 1) * 7, y); g.rotate(r); g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(5, 0, 0, 24); g.quadraticCurveTo(1.5, 0, 0, -24); g.fill(); g.restore(); } },
  pounce: (g, C) => { g.lineWidth = 5; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(10, 84); g.quadraticCurveTo(34, 6, 64, 54); g.stroke(); g.setLineDash([]); for (let i = 0; i < 3; i++) { g.save(); g.translate(62 + i * 10, 68); g.rotate(0.5); g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(5, 0, 0, 20); g.quadraticCurveTo(1.5, 0, 0, -20); g.fill(); g.restore(); } flame(g, 82, 36, 0.4); },
  dragon: (g, C) => { g.beginPath(); g.moveTo(12, 56); g.lineTo(30, 34); g.lineTo(50, 28); g.lineTo(58, 10); g.lineTo(64, 30); g.lineTo(92, 40); g.lineTo(70, 50); g.lineTo(92, 62); g.lineTo(60, 64); g.lineTo(44, 84); g.lineTo(36, 64); g.closePath(); g.fill(); g.fillStyle = C[2]; g.beginPath(); g.moveTo(56, 38); g.lineTo(66, 40); g.lineTo(58, 44); g.closePath(); g.fill(); g.fillStyle = C[1]; flame(g, 92, 56, 0.28); },
  // Frostblade
  icicle: (g, C) => { g.globalAlpha = 0.5; for (let i = 0; i < 3; i++) g.fillRect(6, 34 + i * 12, 24 - i * 7, 4); g.globalAlpha = 1; for (let i = 0; i < 3; i++) crystal(g, 30 + i * 18, 80 - i * 3, 9 + i * 3, 5); g.beginPath(); g.moveTo(32, 42); g.lineTo(94, 50); g.lineTo(32, 58); g.lineTo(42, 50); g.closePath(); g.fill(); },
  icenova: (g, C) => { snow(g, 50, 50, 18, 5); ring(g, 50, 50, 30, 4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; crystal(g, 50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40, 8, 4, a + Math.PI / 2); } },
  avalanche: (g, C) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const n = 4 - r, x = 50 + (i - (n - 1) / 2) * (26 - r * 2), y = 34 + r * 26, h = 7 + r * 5; crystal(g, x, y, h, 3 + r * 1.5); } g.fillRect(8, 88, 84, 5); },
  blizzard: (g, C) => { snow(g, 32, 34, 22, 4); g.globalAlpha = 0.5; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(10 + i * 22, 70); g.lineTo(24 + i * 22, 60); g.stroke(); } g.globalAlpha = 1; for (const [x, y] of [[66, 30], [82, 58], [58, 74]]) { g.beginPath(); g.moveTo(x - 7, y - 18); g.lineTo(x + 7, y - 18); g.lineTo(x, y + 16); g.closePath(); g.fill(); } },
  // Thunder Maul
  clap: (g, C) => { g.fillRect(26, 12, 48, 26); g.fillRect(46, 36, 8, 24); g.lineWidth = 4; g.beginPath(); g.ellipse(50, 74, 38, 12, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(50, 74, 22, 7, 0, 0, TAU); g.stroke(); bolt(g, 16, 50, 0.38); bolt(g, 86, 50, 0.38); },
  arcs: (g, C) => { g.lineWidth = 5; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(18, 74); g.lineTo(30, 52); g.lineTo(26, 46); g.lineTo(50, 24); g.lineTo(58, 44); g.lineTo(64, 40); g.lineTo(82, 70); g.stroke(); for (const [x, y] of [[18, 74], [50, 24], [82, 70]]) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); } },
  hammerthrow: (g, C) => { g.lineWidth = 4; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(10, 86); g.quadraticCurveTo(30, 8, 58, 24); g.stroke(); g.setLineDash([]); g.save(); g.translate(66, 26); g.rotate(0.7); g.fillRect(-16, -9, 32, 18); g.fillRect(-3, 8, 6, 20); g.restore(); bolt(g, 70, 70, 0.6); },
  thundercloud: (g, C) => { for (const [x, y, r] of [[28, 30, 16], [48, 22, 20], [70, 30, 17], [50, 36, 18]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } bolt(g, 28, 72, 0.42); bolt(g, 52, 76, 0.5); bolt(g, 76, 72, 0.42); },
  // Void Reaper
  blink: (g, C) => { g.lineWidth = 6; for (const x of [26, 74]) { g.beginPath(); g.ellipse(x, 50, 11, 34, 0, 0, TAU); g.stroke(); } g.globalAlpha = 0.6; g.beginPath(); g.ellipse(26, 50, 5, 26, 0, 0, TAU); g.fill(); g.globalAlpha = 1; arrow(g, 38, 50, 58, 50, 5); },
  rift: (g, C) => { crescent(g, 56, 52, 38, -2.2, 0.9, 14); g.lineWidth = 5; g.beginPath(); g.ellipse(22, 54, 9, 26, 0.2, 0, TAU); g.stroke(); },
  blackhole: (g, C) => { swirl(g, 50, 50, 44, 2.4, 5); g.fillStyle = C[2]; g.beginPath(); g.arc(50, 50, 14, 0, TAU); g.fill(); ring(g, 50, 50, 16, 3); },
  oblivion: (g, C) => { g.beginPath(); g.moveTo(6, 50); g.quadraticCurveTo(50, 6, 94, 50); g.quadraticCurveTo(50, 94, 6, 50); g.fill(); g.fillStyle = C[2]; g.beginPath(); g.arc(50, 50, 18, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; star(g, 50, 50, 9, 4, 0.3); },
  // upgrade + misc icons
  plus: (g) => { g.fillRect(42, 16, 16, 68); g.fillRect(16, 42, 68, 16); },
  heart: (g) => { g.beginPath(); g.moveTo(50, 84); g.bezierCurveTo(4, 52, 18, 12, 50, 34); g.bezierCurveTo(82, 12, 96, 52, 50, 84); g.fill(); },
  clock: (g) => { ring(g, 50, 50, 34, 7); g.fillRect(47, 26, 6, 26); g.fillRect(47, 47, 22, 6); },
  burst: (g) => { star(g, 50, 50, 44, 10, 0.45); },
  // upgrade cards: a lucky star, and a critical hit (a sharp burst with a slash through it)
  star: (g) => { star(g, 50, 52, 42, 5, 0.42, -Math.PI / 2); },
  crit: (g, C) => { star(g, 50, 50, 44, 8, 0.32, 0.2); g.fillStyle = C[2]; blade(g, 18, 82, 84, 16, 8); },
  echo: (g) => { g.globalAlpha = 0.35; crescent(g, 30, 50, 34, -1.1, 1.1, 12); g.globalAlpha = 0.65; crescent(g, 42, 50, 34, -1.1, 1.1, 12); g.globalAlpha = 1; crescent(g, 54, 50, 34, -1.1, 1.1, 12); },
  chain: (g) => { bolt(g, 30, 44, 0.5); bolt(g, 66, 56, 0.5); g.lineWidth = 4; g.beginPath(); g.moveTo(34, 60); g.lineTo(62, 40); g.stroke(); },
  drop: (g) => { drop(g, 50, 54, 1.2); },
  fang: (g) => { g.beginPath(); g.moveTo(26, 20); g.quadraticCurveTo(36, 70, 44, 84); g.quadraticCurveTo(46, 50, 56, 20); g.fill(); g.beginPath(); g.moveTo(58, 20); g.quadraticCurveTo(64, 60, 70, 74); g.quadraticCurveTo(74, 44, 80, 20); g.fill(); },
  battery: (g) => { g.lineWidth = 6; g.strokeRect(22, 28, 52, 44); g.fillRect(76, 42, 8, 16); bolt(g, 48, 50, 0.5); },
  // wind (fan)
  galewall: (g, C) => { g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const y = 22 + i * 18; g.globalAlpha = 0.45 + i * 0.12; g.beginPath(); g.moveTo(10, y); g.bezierCurveTo(28, y - 9, 40, y + 9, 58, y); g.stroke(); } g.globalAlpha = 1; crescent(g, 34, 50, 48, -0.85, 0.85, 15); },
  updraft: (g, C) => { g.lineCap = 'round'; arrow(g, 50, 88, 50, 22, 8); g.globalAlpha = 0.7; arrow(g, 26, 90, 26, 40, 6); arrow(g, 74, 90, 74, 40, 6); g.globalAlpha = 1; g.beginPath(); g.ellipse(50, 14, 9, 7, 0, 0, TAU); g.fill(); },
  eyestorm: (g, C) => { swirl(g, 50, 50, 20, 2.2, 5); for (let i = 0; i < 2; i++) { g.save(); g.translate(50, 50); g.rotate(i * Math.PI + 0.5); g.translate(30, 0); g.beginPath(); g.moveTo(-8, 10); g.arc(-8, 10, 22, -1.9, -0.6); g.closePath(); g.fill(); g.restore(); } g.globalAlpha = 0.5; g.setLineDash([5, 7]); ring(g, 50, 50, 40, 3); g.setLineDash([]); },
  cranes: (g, C) => { const crane = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-26, 4); g.lineTo(0, -4); g.lineTo(-6, -26); g.lineTo(10, -2); g.lineTo(26, -10); g.lineTo(14, 6); g.lineTo(2, 10); g.closePath(); g.fill(); g.restore(); }; crane(54, 46, 1.25); g.globalAlpha = 0.6; crane(24, 76, 0.7); crane(80, 80, 0.6); g.globalAlpha = 1; },
  // holy (staff)
  beam: (g, C) => { g.globalAlpha = 0.45; g.fillRect(30, 36, 64, 28); g.globalAlpha = 1; g.fillRect(30, 44, 64, 12); star(g, 24, 50, 22, 8, 0.5); g.fillStyle = C[0]; g.beginPath(); g.arc(24, 50, 8, 0, TAU); g.fill(); },
  sanctuary: (g, C) => { g.lineWidth = 5; g.beginPath(); g.ellipse(50, 74, 40, 14, 0, 0, TAU); g.stroke(); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(50, 74, 26, 8, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; g.fillRect(44, 12, 12, 50); g.fillRect(30, 26, 40, 12); },
  littlesun: (g, C) => { g.lineWidth = 4; g.lineCap = 'round'; for (const x of [16, 50, 84]) { g.globalAlpha = 0.7; g.beginPath(); g.moveTo(50, 36); g.lineTo(x, 90); g.stroke(); } g.globalAlpha = 1; star(g, 50, 32, 26, 8, 0.55); g.fillStyle = C[0]; g.beginPath(); g.arc(50, 32, 10, 0, TAU); g.fill(); },
  dawn: (g, C) => { g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) / 7 * Math.PI; g.beginPath(); g.moveTo(50 + Math.cos(a) * 30, 66 + Math.sin(a) * 30); g.lineTo(50 + Math.cos(a) * 46, 66 + Math.sin(a) * 46); g.stroke(); } g.beginPath(); g.arc(50, 66, 24, Math.PI, 0); g.closePath(); g.fill(); g.fillRect(8, 72, 84, 6); },
  // aegis (sword + shield)
  rush: (g, C) => { g.globalAlpha = 0.55; for (let i = 0; i < 3; i++) g.fillRect(8, 32 + i * 16, 30 - i * 6, 5); g.globalAlpha = 1; g.beginPath(); g.moveTo(64, 14); g.lineTo(90, 24); g.quadraticCurveTo(90, 64, 64, 86); g.quadraticCurveTo(38, 64, 38, 24); g.closePath(); g.fill(); },
  ricochet: (g, C) => { g.lineWidth = 4; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(12, 84); g.lineTo(36, 22); g.lineTo(60, 76); g.lineTo(80, 34); g.stroke(); g.setLineDash([]); for (const [x, y] of [[36, 22], [60, 76]]) star(g, x, y, 10, 5, 0.4); g.beginPath(); g.arc(80, 30, 14, 0, TAU); g.fill(); g.fillStyle = C[1]; g.beginPath(); g.arc(80, 30, 5, 0, TAU); g.fill(); },
  bastion: (g, C) => { g.lineWidth = 6; g.beginPath(); g.arc(50, 80, 40, Math.PI, 0); g.stroke(); g.globalAlpha = 0.25; g.beginPath(); g.arc(50, 80, 40, Math.PI, 0); g.fill(); g.globalAlpha = 1; g.beginPath(); g.moveTo(50, 40); g.lineTo(66, 46); g.quadraticCurveTo(66, 70, 50, 82); g.quadraticCurveTo(34, 70, 34, 46); g.closePath(); g.fill(); },
  phalanx: (g, C) => { const sh = (x, y, s) => { g.beginPath(); g.moveTo(x, y - 22 * s); g.lineTo(x + 17 * s, y - 16 * s); g.quadraticCurveTo(x + 17 * s, y + 10 * s, x, y + 24 * s); g.quadraticCurveTo(x - 17 * s, y + 10 * s, x - 17 * s, y - 16 * s); g.closePath(); g.fill(); }; g.globalAlpha = 0.7; sh(22, 58, 0.85); sh(78, 58, 0.85); g.globalAlpha = 1; sh(50, 50, 1.2); },
  // gunblade
  recoil: (g, C) => { g.globalAlpha = 0.5; g.beginPath(); g.moveTo(44, 50); g.lineTo(94, 18); g.lineTo(94, 82); g.closePath(); g.fill(); g.globalAlpha = 1; star(g, 52, 50, 16, 6, 0.4); arrow(g, 40, 50, 10, 50, 7); },
  mortar: (g, C) => { g.lineWidth = 4; g.setLineDash([5, 6]); for (const [x, y] of [[60, 80], [76, 64], [88, 84]]) { g.beginPath(); g.moveTo(12, 86); g.quadraticCurveTo((12 + x) / 2, -10, x, y); g.stroke(); } g.setLineDash([]); for (const [x, y] of [[60, 80], [76, 64], [88, 84]]) star(g, x, y, 12, 6, 0.4); },
  overdrive: (g, C) => { g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -0.75 + i * 0.375, x = 14 + Math.cos(a) * 70, y = 60 + Math.sin(a) * 70 * 0.75; g.beginPath(); g.moveTo(14 + Math.cos(a) * 22, 60 + Math.sin(a) * 16); g.lineTo(x, y); g.stroke(); g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); } g.beginPath(); g.arc(14, 60, 10, 0, TAU); g.fill(); },
  cannon: (g, C) => { g.save(); g.translate(40, 60); g.rotate(-0.45); g.fillRect(-6, -13, 52, 26); g.fillRect(40, -17, 10, 34); g.restore(); g.beginPath(); g.arc(30, 72, 15, 0, TAU); g.fill(); star(g, 80, 30, 18, 8, 0.45); },
  // guitar
  chord: (g, C) => { const hs = [30, 52, 70, 44, 62, 36]; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.6 + (i % 2) * 0.4; g.fillRect(12 + i * 13, 88 - hs[i], 9, hs[i]); } g.globalAlpha = 1; },
  amp: (g, C) => { g.lineWidth = 5; g.beginPath(); g.roundRect ? g.roundRect(22, 14, 56, 74, 8) : g.rect(22, 14, 56, 74); g.stroke(); ring(g, 50, 40, 13, 5); ring(g, 50, 70, 10, 5); g.beginPath(); g.arc(50, 40, 4, 0, TAU); g.fill(); g.globalAlpha = 0.55; g.lineWidth = 4; for (const r of [10, 18]) { g.beginPath(); g.arc(78, 50, r, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(22, 50, r, Math.PI - 0.8, Math.PI + 0.8); g.stroke(); } g.globalAlpha = 1; },
  strings: (g, C) => { g.lineWidth = 3; g.lineCap = 'round'; const pts = [[14, 22], [86, 18], [90, 66], [16, 78], [52, 92]]; for (const [x, y] of pts) { g.beginPath(); g.moveTo(50, 46); g.quadraticCurveTo((50 + x) / 2 + 6, (46 + y) / 2 - 6, x, y); g.stroke(); g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); } g.beginPath(); g.arc(50, 46, 10, 0, TAU); g.fill(); },
  finale: (g, C) => { g.lineWidth = 7; g.beginPath(); g.moveTo(40, 70); g.lineTo(40, 18); g.lineTo(76, 10); g.lineTo(76, 62); g.stroke(); g.beginPath(); g.ellipse(32, 72, 11, 8, -0.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(68, 64, 11, 8, -0.4, 0, TAU); g.fill(); star(g, 18, 26, 10, 4, 0.3); star(g, 88, 84, 9, 4, 0.3); },
  boots: (g) => { arrow(g, 14, 70, 86, 30, 7); arrow(g, 14, 86, 60, 62, 5); },
  shield: (g) => { g.beginPath(); g.moveTo(50, 10); g.lineTo(84, 22); g.quadraticCurveTo(84, 66, 50, 90); g.quadraticCurveTo(16, 66, 16, 22); g.closePath(); g.fill(); },
  reach: (g) => { arrow(g, 20, 50, 86, 50, 7); g.globalAlpha = 0.5; ring(g, 20, 50, 12, 4); },
  wide: (g) => { ring(g, 50, 50, 20, 5); g.globalAlpha = 0.6; ring(g, 50, 50, 32, 4); g.globalAlpha = 0.3; ring(g, 50, 50, 44, 3); }
};

// key: glyph name; elem: colour scheme; size in px
export function icon(glyph, elem = 'normal', size = 128) {
  const key = glyph + elem + size; if (cache.has(key)) return cache.get(key);
  const C = typeof elem === 'string' ? (ELEM_COLS[elem] || ELEM_COLS.normal) : elem;
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), s = size / 100;
  g.scale(s, s);
  // badge
  const bg = g.createRadialGradient(50, 40, 6, 50, 50, 70); bg.addColorStop(0, C[2]); bg.addColorStop(1, '#0a0816');
  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(3, 3, 94, 94, 20) : g.rect(3, 3, 94, 94); g.fill();
  const rim = g.createLinearGradient(0, 0, 0, 100); rim.addColorStop(0, C[1]); rim.addColorStop(1, C[2]);
  g.strokeStyle = rim; g.lineWidth = 3.5; g.stroke();
  g.globalAlpha = 0.25; g.fillStyle = C[1]; g.beginPath(); g.arc(50, 50, 34, 0, TAU); g.fill(); g.globalAlpha = 1;
  // symbol, white-hot with a coloured glow
  g.save(); g.shadowColor = C[1]; g.shadowBlur = 14; g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff';
  const grad = g.createLinearGradient(0, 10, 0, 90); grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, C[0] === '#ffffff' ? C[1] : C[0]); g.fillStyle = grad; g.strokeStyle = grad;
  (GLYPH[glyph] || GLYPH.burst)(g, C);
  g.restore();
  // a soft shine on top
  const sh = g.createLinearGradient(0, 3, 0, 50); sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.beginPath(); g.roundRect ? g.roundRect(5, 5, 90, 44, 18) : g.rect(5, 5, 90, 44); g.fill();
  const url = c.toDataURL(); cache.set(key, url);
  return url;
}
