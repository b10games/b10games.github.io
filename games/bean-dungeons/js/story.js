// The story, "The Void Star": short films that tell why the peas turned into zombies. The prologue plays before your
// first solo run; each dungeon you beat in Dungeon mode unlocks its chapter, which plays right after the victory; the
// last chapter unlocks the Final Battle, and beating it plays the ending. Every film you have unlocked can be watched
// again from the lobby's Story book. A film has a stage of its own (scene, camera, lights, effects), so it never
// touches the dungeon or the lobby behind it: the chapters are filmed in the real dungeon (in its boss arena), the
// prologue and the ending in Pod Valley, and Professor Pod's memories in his lab. Skip with the button or Escape.
import { THREE, clamp, lerp, rand, TAU, T, G, rockGeo, merge, place, tint, fxLayer, TOUCH } from './engine.js';
import { Stage } from './world.js';
import { Bean } from './bean.js';
import { WEAPONS } from './weapons.js';
import { buildMap, CUT, MAPS } from './maps.js';
import { dressAll } from './cosmetics.js';
import { glowMat, PF } from './fx.js';
import { $, esc } from './ui.js';

// ---------- the chapters ----------
export const STORY = [
  { id: 'prologue', top: 'PROLOGUE', name: 'The Falling Star', sub: 'How it all began' },
  { id: 'crystal', top: 'CHAPTER 1', name: 'The Purple Glow', map: 'crystal' },
  { id: 'forest', top: 'CHAPTER 2', name: 'The Torn Coat', map: 'forest' },
  { id: 'frost', top: 'CHAPTER 3', name: 'The Frozen Notebook', map: 'frost' },
  { id: 'grave', top: 'CHAPTER 4', name: 'Glowing Eyes', map: 'grave' },
  { id: 'lava', top: 'CHAPTER 5', name: 'It Grew', map: 'lava' },
  { id: 'temple', top: 'CHAPTER 6', name: 'The Old Mural', map: 'temple' },
  { id: 'foundry', top: 'CHAPTER 7', name: 'The Star Engine', map: 'foundry' },
  { id: 'tomb', top: 'CHAPTER 8', name: 'The Last Page', map: 'tomb' },
  { id: 'spire', top: 'CHAPTER 9', name: 'The Edge of the World', map: 'spire' },
  { id: 'void', top: 'CHAPTER 10', name: 'The Void Pod', map: 'void' },
  { id: 'ending', top: 'THE END', name: 'Free at Last', sub: 'After the final battle' }
];
export const chapter = id => STORY.find(c => c.id === id) || null;
// a dungeon's chapter opens when you beat it in Dungeon mode (any difficulty, any number of waves)
export function storyOpen(save, id) {
  const d = save.d, S = d.story;
  if (id === 'prologue') return true;
  if (id === 'ending') return (S.won | 0) > 0;
  return !!S.open[id] || ['easy', 'medium', 'hard'].some(k => d.cleared[id + '-' + k]);
}
export const finalOpen = save => storyOpen(save, 'void');
export const storyNew = save => STORY.filter(c => storyOpen(save, c.id) && !save.d.story.seen.includes(c.id)).length;

// ---------- little helpers ----------
const sm = k => k * k * (3 - 2 * k);
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GEO = {
  sph: new THREE.SphereGeometry(1, 24, 16), lo: new THREE.SphereGeometry(1, 10, 8), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 12), disc: new THREE.CircleGeometry(1, 32), plane: new THREE.PlaneGeometry(1, 1), torus: new THREE.TorusGeometry(1, 0.12, 8, 28),
  smile: (() => { const g = new THREE.TorusGeometry(0.11, 0.026, 6, 16, Math.PI); g.rotateZ(Math.PI); return g; })(),
  oct: new THREE.OctahedronGeometry(1, 0)
};
function mk(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = shadow; return m; }
function starShape(R = 0.5, r = 0.22) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? r : R; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; }
const STAR_GEO = (() => { const g = new THREE.ExtrudeGeometry(starShape(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }); g.center(); return g; })();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function drawStar(x, cx, cy, R, fill, stroke, lw = 4) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? R * 0.44 : R; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } }
function wrapText(x, text, maxW) { const out = []; for (const para of text.split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }

// ---------- the actors and props ----------
// a happy pea, the way they were before the star: big eyes, rosy cheeks and a sprout. Feet at y = 0.
function peaModel(o = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = T(o.col || '#7ccf4e'), dk = T('#3f8a2a'), wh = T('#ffffff'), bl = T('#16121c'), pk = T('#ff8fa8');
  body.add(mk(GEO.sph, skin, 0, 0.6, 0, 0.5, 0.48, 0.5));
  const pupils = [];
  for (const s of [-1, 1]) {
    body.add(mk(GEO.sph, wh, s * 0.17, 0.72, 0.38, 0.13, 0.15, 0.09));
    const p = mk(GEO.sph, bl, s * 0.165, 0.71, 0.455, 0.066, 0.076, 0.04); body.add(p); pupils.push(p);
    body.add(mk(GEO.lo, wh, s * 0.165 + 0.03, 0.75, 0.49, 0.022));
    const c = mk(GEO.lo, pk, s * 0.3, 0.57, 0.375, 0.065, 0.038, 0.02, false); c.rotation.y = s * 0.62; body.add(c);
  }
  body.add(mk(GEO.smile, bl, 0, 0.575, 0.47));
  body.add(mk(GEO.cyl, dk, 0, 1.12, 0, 0.022, 0.16, 0.022));
  const leaf = mk(GEO.sph, T('#5ab83a'), 0.08, 1.19, 0, 0.11, 0.035, 0.065); leaf.rotation.z = -0.5; body.add(leaf);
  for (const s of [-1, 1]) root.add(mk(GEO.sph, dk, s * 0.18, 0.07, 0.06, 0.12, 0.075, 0.15));
  root.userData = { body, pupils, hop: Math.random() * TAU, hopK: 0 };
  if (o.scale) root.scale.setScalar(o.scale);
  return root;
}
// Professor Pod: a pea in a lab coat, with round glasses, a grey moustache and a tuft of white hair
function profModel() {
  const P = peaModel({ col: '#8fd468' }), b = P.userData.body;
  const coatG = new THREE.CylinderGeometry(0.36, 0.6, 0.86, 22, 1, true, 0.78, TAU - 1.56);
  const coat = mk(coatG, T('#f4f6fb', { double: true }), 0, 0.53, 0); b.add(coat);
  for (const s of [-1, 1]) { const lap = mk(GEO.box, T('#e2e6f0'), s * 0.27, 0.62, 0.36, 0.05, 0.36, 0.035); lap.rotation.set(-0.35, s * -0.65, s * 0.25); b.add(lap); }
  const pk = mk(GEO.box, T('#dfe4ee'), -0.36, 0.36, 0.38, 0.13, 0.12, 0.02); pk.rotation.y = -0.75; b.add(pk);
  for (const [dx, c] of [[-0.025, '#ff4a5a'], [0.02, '#3a8aff']]) { const pen = mk(GEO.cyl, T(c), -0.36 + dx, 0.45, 0.385, 0.012, 0.12, 0.012); pen.rotation.y = -0.75; b.add(pen); }
  const fr = T('#2a2633');
  for (const s of [-1, 1]) { const r = mk(GEO.torus, fr, s * 0.17, 0.72, 0.475, 0.12, 0.12, 0.12); b.add(r); }
  b.add(mk(GEO.box, fr, 0, 0.73, 0.49, 0.1, 0.018, 0.018));
  for (const s of [-1, 1]) { const m = mk(GEO.sph, T('#d8d4cc'), s * 0.075, 0.625, 0.475, 0.085, 0.035, 0.04); m.rotation.z = s * -0.35; b.add(m); }
  for (const [x, y, z, r] of [[0, 1.07, -0.12, 0.09], [-0.1, 1.04, -0.08, 0.075], [0.1, 1.04, -0.09, 0.075], [-0.18, 0.98, -0.02, 0.06], [0.18, 0.98, -0.03, 0.06]]) b.add(mk(GEO.lo, T('#f2f2f0'), x, y, z, r));
  P.userData.coat = coat;
  return P;
}
// the fallen star: a glowing purple star in a halo, with a light of its own
function starModel(col = '#d86bff') {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  spin.add(mk(STAR_GEO, G('#fbe6ff'), 0, 0, 0, 1, 1, 1, false));
  const out = mk(STAR_GEO, G(col, { add: true, opacity: 0.85 }), 0, 0, -0.02, 1.22, 1.22, 1.5, false); spin.add(out);
  const hm = glowMat(col, '#ffffff'); hm.uniforms.alpha.value = 0.9;
  const halo = mk(GEO.sph, hm, 0, 0, 0, 0.95, 0.95, 0.95, false); g.add(halo);
  fxLayer(g); g.userData = { spin, halo, hm, col };
  return g;
}
// the Void Pod: the star grown into a giant pea pod, two dark shells around three peas, the star blazing in the middle
export function podModel(fog = true) {
  const g = new THREE.Group(), o = { fog };
  const shell = T('#3a1656', { emissive: '#3a0a5a', ei: 0.4, double: true, fog }), vein = G('#e070ff', { fog: false }), dark = T('#2a0f40', { fog }), eye = G('#ff5ae8', { fog: false });
  const half = new THREE.SphereGeometry(1, 28, 20, 0, Math.PI);   // x from -1..1, only z >= 0... the open side faces -z
  const L = new THREE.Group(), R = new THREE.Group(); g.add(L, R);
  for (const [grp, s] of [[L, -1], [R, 1]]) {
    const m = mk(half, shell, 0, 0, 0, 0.75, 2.2, 1.05); m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.x = s * 0.1; grp.add(m);
    for (let i = 0; i < 5; i++) { const v = mk(GEO.torus, vein, s * 0.25, -1.4 + i * 0.7, 0, 0.74 - Math.abs(i - 2) * 0.12, 0.74 - Math.abs(i - 2) * 0.12, 0.6, false); v.rotation.y = Math.PI / 2; v.scale.z = 0.2; grp.add(v); }
    grp.position.z = -0.6;
  }
  // three peas: the top and bottom ones dark with glowing eyes, the star in the middle
  const peas = new THREE.Group(); g.add(peas);
  for (const y of [-1.25, 1.25]) {
    peas.add(mk(GEO.sph, dark, 0, y, -0.15, 0.55));
    for (const s of [-1, 1]) peas.add(mk(GEO.lo, eye, s * 0.2, y + 0.08, 0.32, 0.09, 0.06, 0.05, false));
  }
  const core = starModel('#ff6af0'); core.scale.setScalar(1.25); core.position.set(0, 0, 0.05); peas.add(core);
  // a curly stem on top and roots below
  const stem = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 2.1, -0.5), V(0.1, 2.7, -0.55), V(0.55, 3.0, -0.3), V(0.75, 2.75, 0.05)]), 16, 0.12, 8);
  g.add(mk(stem, dark));
  void o;
  g.userData = { L, R, core, peas };
  return g;
}
// a page from the professor's notebook (handwriting on lined paper)
function pageTex(o) {
  const [c, x] = canvas(512, 660);
  const gr = x.createLinearGradient(0, 0, 512, 660); gr.addColorStop(0, '#fbf2da'); gr.addColorStop(1, '#ecdcb2'); x.fillStyle = gr; x.fillRect(0, 0, 512, 660);
  x.strokeStyle = 'rgba(70,110,200,.22)'; x.lineWidth = 2; for (let y = 132; y < 650; y += 46) { x.beginPath(); x.moveTo(24, y); x.lineTo(490, y); x.stroke(); }
  x.strokeStyle = 'rgba(220,70,70,.35)'; x.beginPath(); x.moveTo(66, 0); x.lineTo(66, 660); x.stroke();
  x.fillStyle = o.ink || '#3a2860'; x.font = '700 42px Fredoka, sans-serif'; x.fillText(o.day, 82, 86);
  x.font = `500 ${o.size || 31}px Fredoka, sans-serif`;
  let y = 172;
  for (const ln of wrapText(x, o.text, 400)) { if (o.shaky) { let cx = 82; for (const ch of ln) { x.fillText(ch, cx, y + rand(-3, 3)); cx += x.measureText(ch).width; } } else x.fillText(ln, 82, y); y += 46; }
  if (o.sign) { x.font = '600 italic 30px Fredoka, sans-serif'; x.fillText(o.sign, 300, Math.min(610, y + 20)); }
  if (o.doodle === 'star') { drawStar(x, 420, 70, 34, 'rgba(200,110,255,.35)', '#8a3ad8', 3); }
  if (o.doodle === 'eyes') { for (const ex of [395, 445]) { x.fillStyle = '#c050ff'; x.beginPath(); x.ellipse(ex, 70, 16, 11, 0, 0, TAU); x.fill(); } }
  if (o.burnt) {
    const e = x.createRadialGradient(256, 330, 220, 256, 330, 420); e.addColorStop(0, 'rgba(60,30,10,0)'); e.addColorStop(1, 'rgba(60,30,10,.9)'); x.fillStyle = e; x.fillRect(0, 0, 512, 660);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const a = Math.random() * TAU; x.beginPath(); x.arc(256 + Math.cos(a) * 300, 330 + Math.sin(a) * 380, rand(20, 50), 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over';
  }
  return tex(c);
}
function pageMesh(o, w = 0.82) {
  const m = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: pageTex(o), transparent: !!o.burnt, side: THREE.DoubleSide, toneMapped: false }));
  m.material.color.setScalar(0.86);        // paper, not a lamp: it doesn't glow, so the ink stays easy to read
  m.scale.set(w, w * 660 / 512, 1); m.userData.own = true; return m;
}
// a small canvas sign: o: { w, h, bg, fg, lines: [[text, size, y]] }
function signMesh(o) {
  const [c, x] = canvas(o.w || 512, o.h || 256);
  x.fillStyle = o.bg; x.fillRect(0, 0, c.width, c.height);
  if (o.border) { x.strokeStyle = o.border; x.lineWidth = 14; x.strokeRect(7, 7, c.width - 14, c.height - 14); }
  x.fillStyle = o.fg; x.textAlign = 'center';
  for (const [t, s, y, f] of o.lines) { x.font = `${f || 700} ${s}px Fredoka, sans-serif`; x.fillText(t, c.width / 2, y); }
  const m = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: tex(c), toneMapped: false })); m.userData.own = true; return m;
}
// the ancient mural in the Sunken Temple: three panels drawn in gold on dark stone
function muralTex(i) {
  const [c, x] = canvas(512, 512);
  x.fillStyle = '#123236'; x.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; x.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
  const gold = '#ffd88a'; x.strokeStyle = gold; x.fillStyle = gold; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeRect(18, 18, 476, 476);
  const pea = (px, py, r, up) => { x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); x.beginPath(); x.arc(px - r * 0.35, py - r * (up ? 0.35 : 0.1), r * 0.14, 0, TAU); x.arc(px + r * 0.35, py - r * (up ? 0.35 : 0.1), r * 0.14, 0, TAU); x.fill(); };
  const bean = (px, py, s) => { x.beginPath(); x.ellipse(px, py, 26 * s, 40 * s, 0, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(px + 22 * s, py); x.lineTo(px + 62 * s, py - 46 * s); x.stroke(); x.beginPath(); x.arc(px - 8 * s, py - 12 * s, 5 * s, 0, TAU); x.arc(px + 10 * s, py - 12 * s, 5 * s, 0, TAU); x.fill(); };
  if (i === 0) {        // a star falls on a village of peas
    drawStar(x, 330, 130, 52, null, gold, 7);
    x.beginPath(); x.moveTo(300, 160); x.lineTo(120, 70); x.moveTo(310, 180); x.lineTo(150, 120); x.moveTo(290, 140); x.lineTo(160, 40); x.stroke();
    pea(120, 390, 34, true); pea(210, 410, 30, true); pea(300, 395, 34, true); pea(390, 415, 28, true);
    x.beginPath(); x.moveTo(50, 450); x.lineTo(462, 450); x.stroke();
  } else if (i === 1) { // heroes fight a giant pod with the star inside
    x.beginPath(); x.ellipse(355, 250, 80, 175, 0, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(355, 80); x.lineTo(355, 420); x.stroke();
    drawStar(x, 355, 250, 40, null, gold, 6);
    bean(110, 330, 1.1); bean(190, 380, 1); bean(110, 430, 0.85);
  } else {              // the star locked away in the Void
    x.beginPath(); x.arc(256, 240, 150, 0, TAU); x.stroke(); x.beginPath(); x.arc(256, 240, 118, 0, TAU); x.setLineDash([14, 14]); x.stroke(); x.setLineDash([]);
    drawStar(x, 256, 240, 46, null, gold, 6);
    for (const a of [0.6, 2.5, 3.7, 5.6]) { x.beginPath(); x.moveTo(256 + Math.cos(a) * 150, 240 + Math.sin(a) * 150); x.lineTo(256 + Math.cos(a) * 235, 240 + Math.sin(a) * 235); x.stroke(); for (let k = 0; k < 3; k++) { const d = 165 + k * 22; x.beginPath(); x.ellipse(256 + Math.cos(a) * d, 240 + Math.sin(a) * d, 10, 6, a, 0, TAU); x.stroke(); } }
    bean(90, 440, 0.7); bean(420, 440, 0.7);
  }
  return tex(c);
}
// the lab's chalkboard
function boardTex() {
  const [c, x] = canvas(512, 320);
  x.fillStyle = '#23402f'; x.fillRect(0, 0, 512, 320); x.strokeStyle = '#8a6a3a'; x.lineWidth = 16; x.strokeRect(8, 8, 496, 304);
  x.strokeStyle = 'rgba(240,240,230,.85)'; x.fillStyle = 'rgba(240,240,230,.85)'; x.lineWidth = 4;
  drawStar(x, 110, 120, 50, null, 'rgba(240,240,230,.85)', 4);
  x.font = '600 34px Fredoka, sans-serif'; x.fillText('STAR + PEA = ?', 210, 110); x.fillText('hums at 7 Hz!', 210, 170);
  x.beginPath(); x.arc(120, 245, 34, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(170, 245); x.lineTo(240, 245); x.lineTo(228, 235); x.moveTo(240, 245); x.lineTo(228, 255); x.stroke();
  x.fillText('???', 270, 258);
  return tex(c);
}

// ---------- the film stage: sets ----------
const SKY_VS = `varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const SKY_FS = `uniform vec3 top; uniform vec3 hor; varying float vY; void main(){ gl_FragColor = vec4(mix(hor, top, smoothstep(-0.05, 0.55, vY)), 1.); }`;
const MOODS = {
  day:   { top: '#4aa8ff', hor: '#d8f2ff', fog: '#c8e8ff', hemi: ['#ffffff', '#6a9a4a', 1.25], sun: ['#fff2d8', 1.7], win: 0, stars: 0 },
  dusk:  { top: '#4a3a8a', hor: '#ff9a6a', fog: '#e08a72', hemi: ['#ffc4a8', '#4a3a5a', 1.0], sun: ['#ffaa70', 1.25], win: 0.6, stars: 0.3 },
  night: { top: '#0c0a26', hor: '#2a2050', fog: '#1e1840', hemi: ['#7070ff', '#1a1a3a', 0.8], sun: ['#9a9aff', 0.55], win: 1, stars: 1 },
  doom:  { top: '#1a0628', hor: '#6a1a7a', fog: '#3a1048', hemi: ['#c070ff', '#2a0a3a', 0.9], sun: ['#e08aff', 0.7], win: 1, stars: 0.6 },
  dawn:  { top: '#6ab4ff', hor: '#ffd8a0', fog: '#ffe0c0', hemi: ['#fff0e0', '#6a8a4a', 1.2], sun: ['#ffe0b0', 1.6], win: 0.2, stars: 0 }
};

// ---------- the player ----------
export class Story {
  constructor(app) {
    this.app = app; this.on = false; this.st = null; this.F = null; this.tw = null;
    $('stSkip').addEventListener('click', e => { e.stopPropagation(); this.skip(); });
    $('story').addEventListener('pointerdown', e => e.stopPropagation());
    // while a film plays, the keys belong to it: Escape (or Enter) skips, the rest do nothing
    addEventListener('keydown', e => { if (!this.on) return; e.stopImmediatePropagation(); if (/^F\d+$/.test(e.code)) return; e.preventDefault(); if (!e.repeat && (e.code === 'Escape' || e.code === 'Enter')) this.skip(); }, true);
  }
  stage() {
    if (!this.st) { this.st = new Stage(this.app.renderer, this.app.q, { main: false }); this.st.fx.numLayer = null; }
    return this.st;
  }
  setQuality(q) { if (this.st) this.st.setQuality(q); }
  // o: { onEnd(skipped), cast: [{ color, wid, arm, cos, name }] (you first) }
  play(id, o = {}) {
    const ch = chapter(id); if (!ch || !FILMS[id]) return false;      // false: nothing plays (the caller goes on by itself)
    if (this.on) this.finish(true, true);
    const a = this.app, st = this.stage();
    this.on = true; this.onEnd = o.onEnd || null; this.id = id;
    document.body.classList.add('story'); $('story').classList.remove('hidden');
    $('stCap').classList.remove('show'); $('stBan').classList.remove('show'); $('stCard').classList.remove('show');
    $('stSkip').textContent = TOUCH ? 'Skip ▸▸' : 'Skip (Esc) ▸▸';
    this.mus = { want: a.audio.mus.want, map: a.audio.mus.map };
    a.save.storySeen(id);
    try { this.F = new Film(this, ch, o); }
    catch (e) { console.error(e); this.finish(true, true); return false; }
    st.fx.clear();
    return true;
  }
  skip() { if (this.on && this.F && this.F.t > 0.5) this.finish(true); }
  update(rdt) {
    if (!this.on || !this.F) return;
    try { this.F.update(Math.min(rdt, 0.05)); } catch (e) { console.error(e); this.finish(true); }
  }
  render() { if (this.on && this.st) { this.F && this.F.cut(); this.app.renderer.shadowMap.autoUpdate = true; this.st.render(); } }
  finish(skipped, quiet) {
    if (!this.on) return; this.on = false;
    const F = this.F; this.F = null;
    if (F) F.dispose();
    const st = this.st; if (st) { st.clearMap(); st.fx.clear(); st.cineCam = null; st.drawEnemies([], null, true); st.post.dispose(); st.post.w = st.post.h = 0; Object.assign(st.post.fx, { sat: 1, tintK: 0, vign: 0.32, dark: 0, flash: 0 }); }
    CUT.r.value = 0; CUT.k.value = 0;
    document.body.classList.remove('story'); $('story').classList.add('hidden'); $('stFade').style.opacity = 0;
    clearInterval(this.tw);
    const A = this.app.audio; A.setMap(this.mus.map); A.setMusic(this.mus.want);
    const cb = this.onEnd; this.onEnd = null;
    if (cb && !quiet) cb(skipped);
  }
  // ---------- the overlay ----------
  caption(text, who) {
    const el = $('stCap'); clearInterval(this.tw);
    if (!text) { el.classList.remove('show'); return; }
    $('stWho').textContent = who || ''; $('stWho').classList.toggle('hidden', !who);
    const P = $('stTxt'); P.textContent = ''; el.classList.add('show');
    // typed out, a few letters at a time
    let i = 0; this.tw = setInterval(() => { i = Math.min(text.length, i + 2); P.textContent = text.slice(0, i); if (i >= text.length) clearInterval(this.tw); }, 33);
  }
  card(top, name, sub) {
    const el = $('stCard'); if (!top) { el.classList.remove('show'); return; }
    $('stTop').textContent = top; $('stName').textContent = name; $('stSub').textContent = sub || ''; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  banner(title, sub) {
    const el = $('stBan'); if (!title) { el.classList.remove('show'); return; }
    $('stBanT').textContent = title; $('stBanS').textContent = sub || ''; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
}

// ---------- one film ----------
class Film {
  constructor(S, ch, o) {
    this.S = S; this.app = S.app; this.st = S.stage(); this.ch = ch; this.t = 0; this.i = -1; this.lt = 0;
    this.grp = new THREE.Group(); this.st.scene.add(this.grp);
    this.cc = { pos: V(0, 6, 12), look: V(), fov: 40, near: 0.12 }; this.st.cineCam = this.cc;
    this.peas = []; this.beans = []; this.ticks = []; this.anchors = []; this.capI = 0; this.fade = 0; this.flashK = 0;
    this.post = this.st.post.fx; Object.assign(this.post, { sat: 1, tintK: 0, vign: 0.36, dark: 0, flash: 0 });
    this.mem = false;
    // the cast: you (and your party, after a run together)
    const me = this.app.me, cast = (o.cast && o.cast.length ? o.cast : [{ color: me.color, wid: me.wid, arm: me.arm, cos: me.cos, name: me.name }]).slice(0, 4);
    this.cast = cast.map(p => this.bean(p));
    this.hero = this.cast[0];
    const film = FILMS[ch.id](this);
    this.shots = film.shots; this.music = film.music || 'story';
    let t = 0; this.starts = this.shots.map(s => { const a = t; t += s.d; return a; }); this.total = t;
    const A = this.app.audio; A.setMap(film.key || ch.map || 'lobby'); A.setMusic(this.music);
    this.S.card(ch.top, ch.name, ch.map ? MAPS[ch.map].name : ch.sub);
    this.cardT = film.cardT ?? 3.2;
    this.next();
  }
  // ----- the cast and props -----
  bean(p) {
    const b = new Bean({ color: p.color || '#e8523a' }); if (WEAPONS[p.wid]) b.setWeapon(p.wid);
    try { dressAll(b, p.arm, p.cos); } catch (e) { /* plain bean */ }
    this.grp.add(b.root); b.spd = 0; b.root.visible = false;
    this.beans.push(b); return b;
  }
  add(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); this.grp.add(o); return o; }
  // a zombie pea for the horde renderer
  zpea(x, z, rot = 0, o = {}) {
    const e = { v: o.v ?? (Math.random() * 10) | 0, x, y: 0, z, rot, scale: o.scale || 1, phase: Math.random() * TAU, walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: Math.random(), spawn: o.spawn ?? 1, tint: [0, 0, 0, 0], hpf: 1, bar: false, spd: 0 };
    if (e.v === 6) e.v = 0;      // no brutes in the films
    this.peas.push(e); return e;
  }
  light(x, y, z, col, i = 4, d = 10) { const a = { x, y, z, col: new THREE.Color(col), i, d }; this.anchors.push(a); this.st.anchors.push(a); return a; }
  sfx(n, v = 0.8) { this.app.audio.play(n, null, null, v); }
  shake(k) { this.st.shake(k); }
  flash(col = '#ffffff', k = 0.8) { this.post.flashCol.set(col); this.flashK = Math.max(this.flashK, k); }
  // the look of a memory: warm, faded colours and a soft dark edge
  memory(on) { this.mem = on; $('story').classList.toggle('mem', on); }
  every(fn) { this.ticks.push(fn); }
  // ----- sets -----
  dungeon(id) {
    const map = buildMap(id, 'normal', 4242); this.st.setMap(map); this.map = map;
    const B = map.rooms[map.rooms.length - 1]; this.B = B;
    this.st.anchors = this.st.anchors.concat(this.anchors);
    return B;
  }
  valley(mood = 'day') {
    const st = this.st, g = new THREE.Group(); this.grp.add(g);
    st.th = null;
    // the sky: a gradient dome and stars
    const sm2 = new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } } });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(112, 32, 16), sm2); sky.userData.own = true; fxLayer(sky); g.add(sky);
    const sp = []; for (let i = 0; i < 420; i++) { const a = Math.random() * TAU, e = rand(0.12, 1.4); sp.push(Math.cos(a) * Math.cos(e) * 104, Math.sin(e) * 104, Math.sin(a) * Math.cos(e) * 104); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stM = new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const stars = new THREE.Points(sg, stM); stars.userData.own = true; fxLayer(stars); g.add(stars);
    st.scene.background = new THREE.Color('#9ad8ff'); st.scene.fog = new THREE.Fog('#c8e8ff', 34, 100);
    // the ground: grass, a sandy plaza, a pond and hills all around
    const ground = mk(new THREE.CircleGeometry(95, 64), T('#6ec24c'), 0, 0, 0, 1, 1, 1, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.own = true; g.add(ground);
    const plaza = mk(new THREE.CircleGeometry(5.5, 40), T('#d8c08a'), 0, 0.02, 1, 1, 1, 1, false); plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true; plaza.userData.own = true; g.add(plaza);
    const pond = mk(new THREE.CircleGeometry(2.6, 32), T('#5ac0f0', { emissive: '#1a5a8a', ei: 0.3 }), 9.5, 0.03, 5.5, 1, 1, 0.7, false); pond.rotation.x = -Math.PI / 2; pond.userData.own = true; g.add(pond);
    const hills = [], R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 42 + R() * 16, s = 7 + R() * 9; hills.push(tint(place(rockGeo(s, i + 3, 1, 0.5), Math.cos(a) * r, -s * 0.25, Math.sin(a) * r), R() < 0.5 ? '#5aa83a' : '#4c9a34')); }
    hills.push(tint(place(rockGeo(14, 91, 1, 0.55), 2, -3, -36), '#58a43c'));        // Star Hill, behind the village
    hills.push(tint(place(rockGeo(9, 57, 1, 0.75), -15, -2.2, -24), '#6a6a5a'));     // the rocky hill with the dungeon's cave
    const hm = mk(merge(hills), T('#ffffff', { vc: true }), 0, 0, 0, 1, 1, 1, true); hm.receiveShadow = true; hm.userData.own = true; g.add(hm);
    // the cave into the dungeons: a dark arch in the rocky hill, glowing purple when the peas go in
    const cave = new THREE.Group(); cave.position.set(-12.2, 0, -17.6); cave.rotation.y = 0.55; g.add(cave);
    cave.add(mk(new THREE.TorusGeometry(2.3, 0.65, 8, 20, Math.PI), T('#4a4a40'), 0, 0, 0));
    const hole = mk(new THREE.CircleGeometry(2.2, 28, 0, Math.PI), T('#0a0610'), 0, 0, -0.1, 1, 1, 1, false); cave.add(hole);
    const caveGlow = mk(new THREE.CircleGeometry(2.1, 28, 0, Math.PI), G('#a040ff', { add: true, opacity: 0 }).clone(), 0, 0, -0.05, 1, 1, 1, false); caveGlow.material.opacity = 0; fxLayer(caveGlow); cave.add(caveGlow);
    // pod houses: a big pea pod with three round bumps, a door and a glowing window
    const houses = [[-8.5, -5.5, 0.6], [8, -6.5, -0.5], [-12.5, 3.5, 1.3], [12, 2, -1.4], [-3.5, -12.5, 0.15], [5.5, -14, -0.2]], winM = new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false, fog: false });
    const parts = [], wins = [];
    for (const [x, z, ry] of houses) {
      const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry; g.add(h);
      h.add(mk(GEO.sph, T('#5aa83a'), 0, 0.3, 0, 1.9, 1.55, 2.6));
      h.add(mk(GEO.sph, T('#4a9430'), 0, 1.75, 0, 0.35, 0.12, 2.4));
      for (const dz of [-1.1, 0, 1.1]) h.add(mk(GEO.sph, T('#7ad058'), 0, 1.55, dz, 0.62));
      const door = mk(GEO.disc, T('#6a4426'), 0, 0.75, 0, 0.5, 0.72, 1, false); door.position.set(0, 0.62, 2.43); door.rotation.x = -0.12; h.add(door);
      const w = mk(GEO.disc, winM, 1.25, 1.05, 1.95, 0.28, 0.28, 1, false); w.rotation.y = 0.6; h.add(w); wins.push(w);
      void parts;
    }
    // trees and flowers
    const tr = [], fl = [];
    for (const [x, z, s] of [[-16, -8, 1.2], [15.5, -9, 1.1], [-18, 8, 1], [17, 9, 1.3], [-6, -20, 1.2], [9, -21, 1], [-22, -2, 1.3], [22, -1, 1.1], [0, 17, 1], [-11, 14, 0.9], [12, 15, 1.1]]) {
      tr.push(tint(place(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 2.2 * s, 7), x, 1.1 * s, z), '#7a5232'));
      for (let k = 0; k < 3; k++) tr.push(tint(place(new THREE.IcosahedronGeometry((1.2 - k * 0.2) * s, 1), x + rand(-0.4, 0.4) * s, (2.6 + k * 0.7) * s, z + rand(-0.4, 0.4) * s), k % 2 ? '#4cb03a' : '#3e9a30'));
    }
    for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, r = rand(6.5, 24), x = Math.cos(a) * r, z = Math.sin(a) * r; fl.push(tint(place(new THREE.IcosahedronGeometry(0.13, 0), x, 0.16, z), ['#ff7ab0', '#ffe14a', '#ffffff', '#b48aff'][i % 4])); }
    const tm = mk(merge(tr), T('#ffffff', { vc: true }), 0, 0, 0, 1, 1, 1, true); tm.userData.own = true; g.add(tm);
    const fm = mk(merge(fl), T('#ffffff', { vc: true }), 0, 0, 0, 1, 1, 1, false); fm.userData.own = true; g.add(fm);
    const lights = houses.map(([x, z, ry]) => this.light(x + Math.sin(ry) * 3.2, 1.6, z + Math.cos(ry) * 3.2, '#ffc070', 0, 9));
    st.anchors = this.anchors;
    const V2 = { sm: sm2, stM, wins, winM, lights, caveGlow, mood: null };
    this.sky = (m, k = 1) => {      // move toward a mood (k = how far, 0..1)
      const M = MOODS[m], A = V2.from || M;
      const c = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
      sm2.uniforms.top.value.copy(c(A.top, M.top)); sm2.uniforms.hor.value.copy(c(A.hor, M.hor));
      st.scene.fog.color.copy(c(A.fog, M.fog)); st.scene.background.copy(st.scene.fog.color);
      st.hemi.color.copy(c(A.hemi[0], M.hemi[0])); st.hemi.groundColor.copy(c(A.hemi[1], M.hemi[1])); st.hemi.intensity = lerp(A.hemi[2], M.hemi[2], k);
      st.sun.color.copy(c(A.sun[0], M.sun[0])); st.sun.intensity = lerp(A.sun[1], M.sun[1], k);
      const win = lerp(A.win, M.win, k); winM.color.set('#3a3020').lerp(new THREE.Color('#ffd27a'), win); for (const l of lights) l.i = win * 3.5;
      stM.opacity = lerp(A.stars, M.stars, k);
      if (k >= 1) V2.from = M;
    };
    this.setMood = m => { V2.from = MOODS[m]; this.sky(m, 1); };
    this.setMood(mood);
    this.V = V2;
    return g;
  }
  // Professor Pod's lab (his memories), far away from everything else
  lab(x0 = 400, z0 = 0) {
    const g = new THREE.Group(); g.position.set(x0, 0, z0); this.grp.add(g);
    const floor = mk(new THREE.CircleGeometry(8, 40), T('#7a5a3a'), 0, 0.01, 0, 1, 1, 1, false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.userData.own = true; g.add(floor);
    const wallG = new THREE.CylinderGeometry(7.5, 7.5, 6, 32, 1, true, Math.PI * 0.62, Math.PI * 0.76);
    const wall = mk(wallG, T('#4a3a5a', { double: true }), 0, 3, 0); wall.userData.own = true; wall.receiveShadow = true; g.add(wall);
    // shelves with glowing bottles
    for (const [a, h] of [[-0.42, 1.6], [-0.42, 2.7], [0.42, 1.6], [0.42, 2.7], [0, 3.6]]) {
      const ang = Math.PI + a, sx = Math.sin(ang) * 7.0, sz = Math.cos(ang) * 7.0;
      const sh = mk(GEO.box, T('#7a5232'), sx, h, sz, 2.4, 0.12, 0.6); sh.rotation.y = ang; g.add(sh);
      for (let k = 0; k < 5; k++) { const off = (k - 2) * 0.45, bx = sx + Math.cos(ang) * off, bz = sz - Math.sin(ang) * off, c = ['#7affc0', '#ff7ae0', '#7ad0ff', '#ffe07a', '#c07aff'][(k + Math.round(h)) % 5]; g.add(mk(GEO.cyl, G(c), bx, h + 0.24, bz, 0.12, 0.36, 0.12, false)); }
    }
    // the chalkboard
    const bd = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: boardTex(), toneMapped: false })); bd.userData.own = true; bd.scale.set(3.4, 2.1, 1); bd.position.set(-2.6, 2.6, -6.4); bd.rotation.y = 0.36; g.add(bd);
    // the desk with the star on its stand
    g.add(mk(GEO.box, T('#8a6038'), 0, 0.9, -2.2, 2.8, 0.14, 1.2));
    for (const [dx, dz] of [[-1.25, -0.5], [1.25, -0.5], [-1.25, 0.5], [1.25, 0.5]]) g.add(mk(GEO.box, T('#6a4426'), dx, 0.45, -2.2 + dz, 0.12, 0.9, 0.12));
    g.add(mk(GEO.cyl, T('#c8c0b0'), 0, 1.06, -2.2, 0.22, 0.18, 0.22));
    g.add(mk(GEO.box, T('#3a5aa8'), 0.9, 1.02, -2.0, 0.42, 0.08, 0.3));
    const lamp = this.light(x0, 3.4, z0 - 1.2, '#ffd8a0', 3.4, 12);
    const st = this.star(x0, 1.55, z0 - 2.2, 0.55);
    return { g, x0, z0, star: st, lamp };
  }
  star(x, y, z, s = 1) {
    const S = starModel(); S.position.set(x, y, z); S.scale.setScalar(s); this.grp.add(S);
    const L = this.light(x, y + 0.5, z, '#d86bff', 3.5, 9 * Math.max(1, s));
    const it = { S, L, pulse: 1, spin: 1.1, base: s };
    this.every((dt, t) => { const U = S.userData, p = 1 + 0.08 * Math.sin(t * 5) * it.pulse; U.spin.rotation.y += dt * it.spin; U.halo.scale.setScalar(0.95 * p); U.hm.uniforms.time.value = t; L.x = S.position.x; L.y = S.position.y + 0.5; L.z = S.position.z;
      if (S.visible && Math.random() < dt * 10 * it.pulse) this.st.fx.spawn({ x: S.position.x + rand(-0.6, 0.6) * S.scale.x, y: S.position.y + rand(-0.5, 0.6) * S.scale.x, z: S.position.z + rand(-0.6, 0.6) * S.scale.x, vy: rand(0.2, 0.7), life: 0.8, s0: 0.22, s1: 0.02, col: Math.random() < 0.5 ? '#e9a8ff' : '#ffffff', f: PF.star, vr: rand(-3, 3) }); });
    return it;
  }
  // a pea that hops about while it's happy
  hopper(P, k = 1) { P.userData.hopK = k; this.every((dt, t) => { const U = P.userData; if (!P.visible) return; const h = Math.abs(Math.sin(t * 5.2 + U.hop)) * 0.32 * U.hopK; U.body.position.y = h; U.body.scale.set(1 + (0.32 * U.hopK - h) * 0.25, 1 - (0.32 * U.hopK - h) * 0.3, 1 + (0.32 * U.hopK - h) * 0.25); }); return P; }
  // ----- the timeline -----
  next() {
    this.i++; const s = this.shots[this.i]; if (!s) return;
    this.lt = 0; this.capI = 0;
    if (s.fade) this.fade = Math.max(this.fade, 1);
    if (s.go) s.go(this);
    if (!s.cap || !s.cap.length || s.cap[0][0] > 0.05) this.S.caption(null);
  }
  update(dt) {
    this.t += dt; this.lt += dt;
    let s = this.shots[this.i];
    if (this.t >= this.total) { this.S.finish(false); return; }
    while (s && this.lt >= s.d && this.i < this.shots.length - 1) { this.lt -= s.d; this.next(); s = this.shots[this.i]; }
    const u = clamp(this.lt / s.d, 0, 1);
    if (this.t >= this.cardT && this.cardT > 0) { this.cardT = -1; this.S.card(null); }
    // captions in this shot
    while (s.cap && this.capI < s.cap.length && this.lt >= s.cap[this.capI][0]) { const [, txt, who] = s.cap[this.capI++]; this.S.caption(txt, who); }
    if (s.ban && !s.banDone && this.lt >= s.ban[0]) { s.banDone = true; this.S.banner(s.ban[1], s.ban[2]); }
    if (s.tick) s.tick(this, u, dt, this.lt);
    for (const f of this.ticks) f(dt, this.t);
    // fades: in at the start of a shot that asks for it, out before the next one that does
    const nx = this.shots[this.i + 1], out = nx && nx.fade ? seg(this.lt, s.d - 0.4, s.d) : 0, end = this.i === this.shots.length - 1 ? seg(this.lt, s.d - 0.6, s.d) : 0;
    this.fade = Math.max(out, end, Math.max(0, this.fade - dt * 2.6));
    $('stFade').style.opacity = this.fade.toFixed(3);
    // the cast
    for (const b of this.beans) if (b.root.visible) b.update(dt, { speed: b.spd || 0, grounded: (b.root.position.y || 0) < 0.02 });
    for (const e of this.peas) { e.phase += dt * (e.spd ? 4 + e.spd * 1.8 : 1.5); e.walk = lerp(e.walk, e.spd ? Math.min(1.2, e.spd / 2.2) : 0, Math.min(1, dt * 8)); e.hit = Math.max(0, e.hit - dt * 3); e.wob = Math.max(0, e.wob - dt); }
    this.cc.fov = s.cam(u, this.cc.pos, this.cc.look, this) || 40;
    this.flashK = Math.max(0, this.flashK - dt * 1.8); this.post.flash = this.flashK * this.flashK;
    // a memory is warm and faded
    const P = this.post, mk2 = this.mem ? 1 : 0; P.sat = lerp(P.sat, this.mem ? 0.5 : 1, Math.min(1, dt * 6)); P.tintK = lerp(P.tintK, mk2 * 0.24, Math.min(1, dt * 6)); P.tint.set('#ffcf9a'); P.vign = lerp(P.vign, this.mem ? 0.62 : 0.36, Math.min(1, dt * 6));
    const L = this.cc.look; this.st.update(dt, dt, L.x, L.z);
    this.st.drawEnemies(this.peas, null, true);
  }
  // keep what the camera looks at clear of the dungeon's rock
  cut() { CUT.p.value.copy(this.cc.look); CUT.q.value.copy(this.cc.look); CUT.c.value.copy(this.cc.pos); CUT.r.value = 2.4; CUT.k.value = 0.1; }
  dispose() {
    this.S.caption(null); this.S.card(null); this.S.banner(null); this.memory(false);
    for (const b of this.beans) b.dispose();
    this.grp.traverse(o => { if (o.userData && o.userData.own) { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } } });
    this.grp.removeFromParent();
    const st = this.st; st.anchors = [];
  }
}

// ---------- camera helpers ----------
// around (x, z) at angle a (0 = from the south), distance r, height h, looking at height ly
function orbit(P, L, x, z, a, r, h, ly = 1) { P.set(x + Math.sin(a) * r, h, z + Math.cos(a) * r); L.set(x, ly, z); }
// a bean walks from one spot to another during [u0, u1] of the shot
function walk(b, x0, z0, x1, z1, u, u0, u1, d) {
  const k = seg(u, u0, u1), kk = sm(k);
  b.root.position.set(lerp(x0, x1, kk), 0, lerp(z0, z1, kk));
  b.spd = k > 0 && k < 1 ? Math.hypot(x1 - x0, z1 - z0) / ((u1 - u0) * d) * 1.3 : 0;
  if (k > 0 && k < 1) b.root.rotation.y = Math.atan2(x1 - x0, z1 - z0);
}
function show(b, x, z, rot) { b.root.visible = true; b.root.position.set(x, 0, z); b.root.rotation.y = rot; b.spd = 0; }
// the rest of the party stands around the hero
function party(F, x, z, rot) { F.cast.forEach((b, i) => { if (!i) return; const a = rot + Math.PI + (i === 1 ? -0.9 : i === 2 ? 0.9 : Math.PI * 0.75); show(b, x + Math.sin(a) * 1.7, z + Math.cos(a) * 1.7, rot); }); }

// ---------- the films ----------
// each returns { shots: [{ d, fade, go(F), tick(F, u, dt, t), cam(u, P, L, F) -> fov, cap: [[t, text, who]], ban: [t, title, sub] }], music, key }
const FILMS = {
  // ======== PROLOGUE: Pod Valley, the night the star fell ========
  prologue(F) {
    F.valley('day');
    const H = F.hero, peas = [], spots = [[-2.2, 0.5], [2.4, 1.2], [-0.4, 3.3], [3.6, -1.8], [-3.6, -1.5], [1, -2.6], [-1.6, 5.4], [4.6, 3.6]];
    for (const [x, z] of spots) { const p = F.hopper(peaModel({ col: ['#7ccf4e', '#8ad85a', '#6cc244'][peas.length % 3] })); F.add(p, x, 0, z); p.rotation.y = rand(-0.8, 0.8); peas.push(p); }
    show(H, 0.6, 1.6, 0.2); party(F, 0.6, 1.6, 0.2);
    const star = F.star(-30, 40, -60, 2.2); star.S.visible = false;
    const zs = [];
    return { key: 'lobby', cardT: 4, shots: [
      { d: 7, fade: true, go() { H.emote('wave', 3); },
        cam: (u, P, L) => { orbit(P, L, 0, 0.5, lerp(-0.55, 0.15, sm(u)), lerp(17, 12.5, sm(u)), lerp(9, 5.2, sm(u)), 0.8); return 40; },
        cap: [[3.2, 'Pod Valley. Beans and peas had always lived here together, happy as can be.']] },
      { d: 7.5,
        go(F) { F.V.from = MOODS.day; },
        tick(F, u, dt, t) {
          F.sky(u < 0.5 ? 'dusk' : 'night', u < 0.5 ? sm(u / 0.5) : sm((u - 0.5) / 0.5)); if (u >= 0.5 && !F.nightSet) { F.nightSet = true; F.V.from = MOODS.dusk; }
          for (const p of peas) { p.userData.hopK = lerp(1, 0.15, u); p.rotation.y = lerp(p.rotation.y, Math.PI + 0.2, dt * 2); }
          H.root.rotation.y = lerp(H.root.rotation.y, Math.PI, dt * 2);
          // the star streaks across the sky and crashes behind Star Hill
          const k = seg(t, 3.0, 5.6), S = star.S;
          if (k > 0 && k < 1) { S.visible = true; S.position.set(lerp(-34, 3, k), lerp(42, 2, k * k), lerp(-70, -40, k)); S.scale.setScalar(2.2); for (let i = 0; i < 4; i++) F.st.fx.spawn({ x: S.position.x + rand(-0.6, 0.6), y: S.position.y + rand(-0.6, 0.6), z: S.position.z, vx: rand(-1, 1), vy: rand(-1, 1), life: 1.2, s0: 1.4, s1: 0.1, col: Math.random() < 0.5 ? '#e070ff' : '#ffffff', f: PF.star }); }
          if (t >= 3.0 && !F.whoosh) { F.whoosh = true; F.sfx('ultriser', 0.6); }
          if (k >= 1 && !F.boom) { F.boom = true; S.visible = false; F.flash('#e8a0ff', 0.9); F.shake(0.9); F.sfx('ultboom', 1); F.sfx('rumble', 0.8);
            F.st.fx.dome({ x: 3, y: 0, z: -40, r0: 2, r1: 26, dur: 1.4, col: '#c050ff', rim: '#ffffff', squash: 0.6 }); F.st.fx.pillar({ x: 3, z: -40, r: 3.5, h: 40, dur: 1.6, col: '#e070ff', rim: '#ffffff' });
            F.glow = F.light(3, 6, -34, '#c050ff', 6, 40); }
        },
        cam: (u, P, L) => { P.set(1.5, 2.2, 8.5); L.set(lerp(0, -6, sm(seg(u, 0, 0.45))) + lerp(0, 8, sm(seg(u, 0.45, 0.75))), lerp(2, 9, sm(seg(u, 0, 0.4))) - lerp(0, 6, sm(seg(u, 0.45, 0.8))), lerp(-4, -40, sm(u))); return 46; },
        cap: [[0.6, 'Then one night, something fell from the sky...'], [5.2, 'A purple star!']] },
      { d: 8, fade: true,
        go(F) { F.setMood('doom'); },
        tick(F, u, dt, t) {
          if (F.glow) F.glow.i = 6 + Math.sin(t * 6) * 2;
          // waves of purple light roll over the village from the hill
          if (Math.floor((t + 0.6) / 1.3) !== F.wv) { F.wv = Math.floor((t + 0.6) / 1.3); F.st.fx.ring({ x: 1, z: -14, r0: 2, r1: 26, dur: 1.6, cols: ['#ffffff', '#e070ff', '#7a1aff'], a: 0.9, flash: false }); F.sfx('void', 0.35); }
          peas.forEach((p, i) => {
            if (!p.visible) return; const due = 2.2 + i * 0.55;
            p.userData.body.rotation.z = Math.sin(t * 40 + i) * 0.06 * seg(t, 0.5, due);
            if (t > due - 1) for (const q of p.userData.pupils) q.material = G('#ff5ae8');
            if (t >= due) { p.visible = false; const z = F.zpea(p.position.x, p.position.z, p.rotation.y, { v: [0, 1, 3, 4, 7, 9][i % 6] }); z.hit = 1; z.wob = 0.6; zs.push(z);
              F.st.fx.burst('magic', p.position.x, 0.6, p.position.z, { n: 14, cols: ['#ffffff', '#e070ff', '#7a1aff'] }); F.st.fx.burst('smoke', p.position.x, 0.4, p.position.z, { n: 6 }); F.sfx('poof', 0.5); F.sfx('growl', 0.35); }
          });
        },
        cam: (u, P, L) => { orbit(P, L, 0.6, 1, lerp(0.5, -0.3, sm(u)), lerp(9, 7, u), lerp(3.4, 2.6, u), 0.7); return 44; },
        cap: [[0.5, 'Its strange glow crept into every pea in the valley...'], [4.6, 'By morning, the peas had turned into ZOMBIES!']] },
      { d: 9, fade: true,
        go(F) { F.setMood('doom'); F.V.caveGlow.material.opacity = 0.7; zs.forEach((z, i) => { z.x = rand(-4, 4); z.z = rand(-4, 2); z.spd = 2 + Math.random() * 0.6; z.goT = i * 0.25; });
          for (let i = 0; i < 10; i++) { const z = F.zpea(rand(-7, 7), rand(-6, 4), 0); z.spd = 2.2; z.goT = 0.3 + i * 0.3; zs.push(z); }
          show(H, 1.5, 6.5, Math.PI + 0.4); party(F, 1.5, 6.5, Math.PI + 0.4); },
        tick(F, u, dt, t) {
          const cx = -12.2, cz = -17.6;
          for (const z of zs) {
            if (t < z.goT) { z.spd = 0; continue; } z.spd = 2.2;
            const dx = cx - z.x, dz = cz - z.z, d = Math.hypot(dx, dz) || 1; z.rot = Math.atan2(dx, dz);
            if (d > 2.6) { z.x += dx / d * 2.2 * dt; z.z += dz / d * 2.2 * dt; } else z.spawn = Math.max(0, z.spawn - dt * 1.2);
          }
          if (t > 6.2 && !F.turned) { F.turned = true; H.root.rotation.y = 0.25; H.say('determined', 3); F.sfx('raise', 0.6); H.play('twirl', { dur: 0.9 }); }
        },
        cam: (u, P, L) => { const k = sm(seg(u, 0.62, 0.8)); P.set(lerp(3.8, 1.9, k), lerp(2.6, 1.6, k), lerp(10.5, 9.3, k)); L.set(lerp(-6, 1.5, k), lerp(1.2, 1.1, k), lerp(-10, 6.5, k)); return lerp(44, 34, k); },
        cap: [[0.4, 'And they all marched into the dungeons, following the glow.'], [5.4, 'Somebody has to find out why. Somebody brave...'], [7.0, 'Somebody like YOU!']] }
    ] };
  },

  // ======== CHAPTER 1: Crystal Cave ========
  crystal(F) {
    const B = F.dungeon('crystal'), H = F.hero, x = B.x, z = B.z;
    // crystals that pulse with the star's glow, and glowing pea tracks to a crack in the north wall
    const cm = new THREE.MeshBasicMaterial({ color: '#c58bff', toneMapped: false }); const cr = [];
    for (const [cx, cz, s] of [[-4.5, -3.5, 1.2], [5, -4.5, 1.4], [-6, 3, 0.9], [6.5, 2.5, 1]]) for (let i = 0; i < 6; i++) { const h = rand(0.8, 2.2) * s; cr.push(place(new THREE.OctahedronGeometry(1, 0).scale(0.3 * s, h, 0.3 * s), x + cx + rand(-0.9, 0.9), h * 0.5, z + cz + rand(-0.9, 0.9), rand(-0.4, 0.4), rand(0, TAU), rand(-0.4, 0.4))); }
    const crm = new THREE.Mesh(merge(cr), cm); crm.userData.own = true; fxLayer(crm); F.grp.add(crm);
    for (const [cx, cz] of [[-4.5, -3.5], [5, -4.5]]) F.light(x + cx, 2, z + cz, '#c070ff', 3, 9);
    const steps = [], fm = new THREE.MeshBasicMaterial({ color: '#e070ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, sx = x + 0.6 + s * 0.22 + Math.sin(i * 0.5) * 0.6, sz = z + 1 - i * 0.82; const m = mk(GEO.disc, fm.clone(), sx, 0.06, sz, 0.15, 0.24, 1, false); m.rotation.x = -Math.PI / 2; m.userData.own = true; fxLayer(m); F.grp.add(m); steps.push(m); }
    const crack = mk(GEO.plane, G('#e070ff', { add: true, opacity: 0.85 }), x + 0.6, 2, z - B.rz + 1.1, 0.7, 4, 1, false); fxLayer(crack); F.grp.add(crack);
    F.light(x + 0.6, 2, z - B.rz + 2, '#d060ff', 4, 10);
    F.every((dt, t) => { const k = 0.55 + 0.45 * Math.sin(t * 2.6); cm.color.set('#7a4ad8').lerp(new THREE.Color('#ffc8ff'), k); });
    show(H, x + 1.2, z + 3.5, Math.PI); party(F, x + 1.2, z + 3.5, Math.PI);
    return { shots: [
      { d: 7, fade: true,
        cam: (u, P, L) => { orbit(P, L, x, z - 1, lerp(-0.9, -0.2, sm(u)), lerp(16, 12, sm(u)), lerp(9, 5.5, sm(u)), 1.2); return 42; },
        cap: [[3.3, 'Deep in the Crystal Cave, the crystals pulse with a strange purple glow...'], [5.6, 'The same glow as the star!']] },
      { d: 6,
        go() { H.root.rotation.y = Math.PI; },
        tick(F, u, dt, t) { steps.forEach((m, i) => { m.material.opacity = seg(t, 0.4 + i * 0.16, 0.7 + i * 0.16) * (0.75 + 0.25 * Math.sin(F.t * 4 + i)); }); if (t > 0.8 && !F.s1) { F.s1 = true; H.say('surprised', 1.5); F.sfx('chime', 0.5); } },
        cam: (u, P, L) => { P.set(x + 3.4, 1.6, z + 5.6); L.set(lerp(x + 1, x + 0.6, u), 0.4, lerp(z + 1.5, z - 4, sm(u))); return 44; },
        cap: [[0.4, 'Glowing pea tracks! The zombie peas came through here...']] },
      { d: 5.5,
        tick(F, u) { walk(H, x + 1.2, z + 3.5, x + 0.7, z - 2, u, 0.1, 0.9, 5.5); },
        cam: (u, P, L) => { P.set(x + 1.5, lerp(2.4, 4, u), lerp(z + 4, z - 1, sm(u))); L.set(x + 0.6, 1.8, z - B.rz + 1); return 46; },
        cap: [[0.3, '...and the tracks lead on, deeper, into the Dark Forest.']] }
    ] };
  },

  // ======== CHAPTER 2: Dark Forest ========
  forest(F) {
    const B = F.dungeon('forest'), H = F.hero, x = B.x, z = B.z;
    // roots that glow purple inside, pulsing
    const vm = new THREE.MeshBasicMaterial({ color: '#e070ff', toneMapped: false }), wood = T('#3a2818');
    for (let r = 0; r < 6; r++) {
      const a0 = -1.2 + r * 0.5, pts = []; for (let i = 0; i < 6; i++) { const k = i / 5; pts.push(V(x + Math.sin(a0) * lerp(14, 2.5, k) + Math.sin(k * 5 + r) * 0.8, 0.1 + Math.sin(k * 7 + r) * 0.1, z - Math.cos(a0) * lerp(13, 2.5, k))); }
      const c = new THREE.CatmullRomCurve3(pts); const m1 = mk(new THREE.TubeGeometry(c, 40, 0.28, 8), wood); m1.userData.own = true; F.grp.add(m1);
      const m2 = mk(new THREE.TubeGeometry(c, 40, 0.31, 8), vm, 0, 0, 0, 1, 1, 1, false); m2.material = vm; m2.scale.y = 0.6; m2.userData.own = true; fxLayer(m2); F.grp.add(m2);
    }
    F.every((dt, t) => vm.color.set('#5a1a8a').lerp(new THREE.Color('#ffa0ff'), 0.5 + 0.5 * Math.sin(t * 3)));
    // a dead tree with a torn lab coat on a branch
    const tx = x + 3, tz = z - 3.5, tree = new THREE.Group(); tree.position.set(tx, 0, tz); F.grp.add(tree);
    tree.add(mk(GEO.cyl, wood, 0, 1.8, 0, 0.32, 3.6, 0.32)); const br = mk(GEO.cyl, wood, -0.9, 3.0, 0, 0.12, 2.2, 0.12); br.rotation.z = 1.1; tree.add(br);
    const coat = new THREE.Group(); coat.position.set(-1.4, 2.75, 0.1); tree.add(coat);
    const cg = new THREE.CylinderGeometry(0.22, 0.42, 1.0, 14, 4, true, 0.6, TAU - 1.2), cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) if (cp.getY(i) < -0.4) cp.setY(i, cp.getY(i) + Math.abs(Math.sin(i * 1.7)) * 0.18);
    cg.computeVertexNormals(); const cm = mk(cg, T('#b3b8c6', { double: true }), 0, -0.55, 0); cm.userData.own = true; coat.add(cm);
    coat.add(mk(cg, T('#6a6f80', { double: true }), 0, -0.55, 0, 0.96, 0.99, 0.96, false));       // the dark inside of the coat
    for (const s of [-1, 1]) {
      const sl = mk(GEO.cyl, T('#bcc0cc'), s * 0.3, -0.25, 0, 0.08, 0.55, 0.08); sl.rotation.z = s * 0.35; coat.add(sl);
      const lp = mk(GEO.box, T('#a8adba'), s * 0.13, -0.2, 0.22, 0.1, 0.32, 0.03, false); lp.rotation.set(-0.15, s * 0.5, s * 0.25); coat.add(lp);   // the lapels
      coat.add(mk(GEO.sph, T('#3a3a48'), s * 0.16, -0.62 - (s + 1) * 0.12, 0.28, 0.035, 0.035, 0.02, false));                                    // buttons
    }
    const tag = signMesh({ w: 256, h: 128, bg: '#ffffff', fg: '#c0283a', border: '#c0283a', lines: [['PROF. POD', 50, 68], ['Star Lab', 30, 106, 600]] }); tag.scale.set(0.38, 0.19, 1); tag.position.set(0, -0.42, 0.37); tag.rotation.x = -0.12; coat.add(tag);
    tag.material.color.setScalar(0.82);                                    // a paper tag, not a lamp
    F.every((dt, t) => { coat.rotation.z = Math.sin(t * 1.6) * 0.08; coat.rotation.x = Math.sin(t * 1.1) * 0.05; });
    F.light(tx - 1.4, 3.4, tz + 2.4, '#d8e0ff', 1.1, 7);
    show(H, x + 0.5, z + 4.5, Math.PI); party(F, x + 0.5, z + 4.5, Math.PI);
    return { shots: [
      { d: 6, fade: true,
        cam: (u, P, L) => { P.set(lerp(x - 7, x - 3, sm(u)), lerp(1.5, 2.4, u), lerp(z + 2, z - 1, sm(u))); L.set(x + 2, 0.4, lerp(z - 4, z - 8, u)); return 44; },
        cap: [[3.3, 'Even the old roots of the Dark Forest glow purple now.']] },
      { d: 6.5,
        tick(F, u) { walk(H, x + 0.5, z + 4.5, tx - 1.0, tz + 1.4, u, 0.05, 0.6, 6.5); if (u > 0.62 && !F.s1) { F.s1 = true; H.root.rotation.y = Math.PI - 0.3; H.say('surprised', 2); F.sfx('ping', 0.5); } },
        cam: (u, P, L) => { P.set(lerp(x + 2.5, tx + 1.2, sm(u)), lerp(1.8, 1.4, u), lerp(z + 7, tz + 4.6, sm(u))); L.set(lerp(x + 1, tx - 1.4, sm(u)), lerp(1.2, 2.4, sm(u)), lerp(z + 2, tz, sm(u))); return 42; },
        cap: [[0.3, 'Wait... what is that, hanging from the branch?'], [3.8, 'A torn lab coat!']] },
      { d: 6.5,
        cam: (u, P, L) => { P.set(tx - 1.05, 2.4, tz + lerp(2.6, 2.05, sm(u))); L.set(tx - 1.42, 2.2, tz + 0.25); return 38; },
        cap: [[0.3, 'The name tag says PROF. POD.'], [2.8, 'Who is Professor Pod? And what was he doing down here?']] }
    ] };
  },

  // ======== CHAPTER 3: Frost Mountain ========
  frost(F) {
    const B = F.dungeon('frost'), H = F.hero, x = B.x, z = B.z, bx = x, bz = z - 1.5;
    const book = new THREE.Group(); book.position.set(bx, 0.55, bz); F.grp.add(book);
    for (const s of [-1, 1]) { const c = mk(GEO.box, T('#7a3a8a'), s * 0.27, 0, 0, 0.5, 0.05, 0.66); c.rotation.z = s * 0.12; book.add(c); const pg = mk(GEO.box, T('#fbf1d6'), s * 0.25, 0.04, 0, 0.46, 0.04, 0.6); pg.rotation.z = s * 0.12; book.add(pg); }
    const ice = mk(GEO.box, new THREE.MeshToonMaterial({ color: '#bfeaff', transparent: true, opacity: 0.55, emissive: new THREE.Color('#3a8ad8'), emissiveIntensity: 0.4, depthWrite: false }), bx, 0.8, bz, 1.7, 1.6, 1.5, false); ice.userData.own = true; F.grp.add(ice);
    F.light(bx, 2, bz + 1, '#bfe8ff', 3, 8);
    const page = pageMesh({ day: 'Day 1', text: 'I found a fallen star! It hums softly whenever a pea comes near. I will take it home to my lab.', sign: '— Prof. Pod', doodle: 'star' });
    page.position.set(bx, 0.62, bz); page.rotation.x = -Math.PI / 2 + 0.25; page.visible = false; F.grp.add(page);
    const lab = F.lab(), prof = profModel(), L0 = lab.x0, Z0 = lab.z0;
    F.add(prof, L0 + 0.9, 0, Z0 - 0.9); prof.rotation.y = -2.4; const glass = new THREE.Group(); glass.position.set(0.42, 0.8, 0.42); prof.userData.body.add(glass);
    glass.add(mk(GEO.torus, T('#c8a040'), 0, 0.2, 0, 0.14, 0.14, 0.14)); glass.add(mk(GEO.cyl, T('#6a4426'), 0, 0, 0, 0.03, 0.3, 0.03));
    const kids = [F.hopper(peaModel(), 0.5), F.hopper(peaModel({ col: '#8ad85a' }), 0.5)]; F.add(kids[0], L0 - 1.6, 0, Z0 - 1.2); F.add(kids[1], L0 - 1.0, 0, Z0 - 0.2); kids[0].rotation.y = 2.2; kids[1].rotation.y = 2.8; kids.forEach(k => k.scale.setScalar(0.8));
    show(H, x + 0.2, z + 3.6, Math.PI); party(F, x + 0.2, z + 3.6, Math.PI);
    return { shots: [
      { d: 6.5, fade: true,
        tick(F, u, dt, t) {
          walk(H, x + 0.2, z + 3.6, bx + 0.2, bz + 1.6, u, 0.05, 0.42, 6.5);
          if (t > 3.1 && !F.hitIce) { F.hitIce = true; H.root.rotation.y = Math.PI; H.play('heavy', { dur: 0.75 }); }
          if (t > 3.6 && !F.broke) { F.broke = true; ice.visible = false; F.st.fx.burst('ice', bx, 0.9, bz, { n: 30 }); F.st.fx.burst('snow', bx, 1, bz, { n: 20 }); F.st.fx.ring({ x: bx, z: bz, r0: 0.5, r1: 4, dur: 0.5, cols: ['#ffffff', '#bfeaff', '#3a8ad8'] }); F.sfx('shatter', 1); F.shake(0.5); F.flash('#dff6ff', 0.4); }
        },
        cam: (u, P, L) => { orbit(P, L, bx, bz, lerp(0.75, 0.45, u), lerp(8, 6, sm(u)), lerp(3.6, 2.6, u), 0.8); return 42; },
        cap: [[0.4, 'Something is frozen inside the ice...']] },
      { d: 7,
        go() { book.visible = false; page.visible = true; },
        cam: (u, P, L) => { P.set(bx, lerp(2.05, 1.85, sm(u)), bz + lerp(0.7, 0.52, sm(u))); L.set(bx, 0.6, bz - 0.06); return 40; },
        cap: [[0.3, '"I found a fallen star! It hums softly whenever a pea comes near. I will take it home to my lab."', "PROF. POD'S NOTEBOOK · DAY 1"]] },
      { d: 7.5, fade: true,
        go(F) { F.memory(true); },
        tick(F, u, dt, t) { glass.rotation.z = Math.sin(t * 2) * 0.2; prof.userData.body.position.y = Math.abs(Math.sin(t * 3)) * 0.05; if (Math.random() < dt * 3) F.st.fx.spawn({ x: L0 + rand(-0.3, 0.3), y: 1.9, z: Z0 - 2.2, vy: 0.8, vx: rand(-0.4, 0.4), life: 1.4, s0: 0.3, s1: 0.2, col: '#ffffff', f: PF.note, vr: rand(-1, 1) }); },
        cam: (u, P, L) => { P.set(L0 + lerp(2.6, 1.8, sm(u)), lerp(2.3, 2.0, u), Z0 + lerp(2.6, 1.6, sm(u))); L.set(L0, 1.3, Z0 - 1.6); return 44; },
        cap: [[0.4, 'So Professor Pod was a pea... and the star was his great discovery.', 'A MEMORY'], [4.2, 'Every pea in the valley came to see it.', 'A MEMORY']] }
    ] };
  },

  // ======== CHAPTER 4: Cursed Graveyard ========
  grave(F) {
    const B = F.dungeon('grave'), H = F.hero, x = B.x, z = B.z, gx = x + 1.5, gz = z - 2.5;
    const stone = new THREE.Group(); stone.position.set(gx, 0, gz); F.grp.add(stone);
    stone.add(mk(GEO.box, T('#6a6a74'), 0, 0.85, 0, 1.2, 1.7, 0.3)); stone.add(mk(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 20, 1, false, -Math.PI / 2, Math.PI), T('#6a6a74'), 0, 1.7, 0, 1, 1, 1));
    const sp = stone.children[1]; sp.rotation.x = Math.PI / 2; sp.userData.own = true;
    const page = pageMesh({ day: 'Day 9', text: "The peas don't listen to me anymore. At night their eyes glow purple, and they just stare and stare at the star...", sign: '— P.P.', doodle: 'eyes' }, 0.62);
    page.position.set(0, 1.1, 0.17); stone.add(page);
    F.every((dt, t) => { page.rotation.x = Math.sin(t * 3) * 0.06; });
    F.light(gx, 2.2, gz + 1.4, '#9dffc8', 3, 8);
    const lab = F.lab(), L0 = lab.x0, Z0 = lab.z0, prof = profModel(); F.add(prof, L0 + 1.25, 0, Z0 - 0.4); prof.rotation.y = -0.6;
    const row = []; for (let i = 0; i < 4; i++) { const p = peaModel({ col: '#6cb844' }); F.add(p, L0 - 1.8 + i * 0.95, 0, Z0 + 0.6 - Math.abs(i - 1.5) * 0.3); p.rotation.y = Math.PI + (i - 1.5) * 0.15; for (const q of p.userData.pupils) q.material = G('#ff5ae8'); p.userData.body.children.forEach(c => { if (c.geometry === GEO.smile) c.visible = false; }); row.push(p); }
    lab.lamp.i = 1.2;
    show(H, x, z + 3.4, Math.PI); party(F, x, z + 3.4, Math.PI);
    return { shots: [
      { d: 6, fade: true,
        tick(F, u) { walk(H, x, z + 3.4, gx - 0.95, gz + 1.25, u, 0.1, 0.65, 6); if (u > 0.7 && !F.s1) { F.s1 = true; H.root.rotation.y = Math.PI - 0.4; H.say('surprised', 1.5); F.sfx('ping', 0.5); } },
        cam: (u, P, L) => { orbit(P, L, gx, gz, lerp(-0.5, -0.15, sm(u)), lerp(9, 5.5, sm(u)), lerp(4, 2.4, u), 1.1); return 42; },
        cap: [[0.4, 'Another page from the notebook, pinned to a gravestone!']] },
      { d: 7,
        go(F) { for (const b of F.beans) b.root.visible = false; },     // nothing (no sword) pokes into the close-up
        cam: (u, P, L) => { P.set(gx, 1.13, gz + lerp(1.55, 1.32, sm(u))); L.set(gx, 1.1, gz); return 40; },
        cap: [[0.3, '"The peas don\'t listen to me anymore. At night their eyes glow purple, and they just stare and stare at the star..."', "PROF. POD'S NOTEBOOK · DAY 9"]] },
      { d: 7, fade: true,
        go(F) { F.memory(true); },
        tick(F, u, dt, t) { prof.position.x = L0 + 1.25 + seg(t, 2, 4) * 0.45; prof.userData.body.rotation.z = Math.sin(t * 30) * 0.03 * seg(t, 1.5, 2.5); if (t > 2 && !F.s2) { F.s2 = true; F.sfx('growl', 0.3); } },
        cam: (u, P, L) => { P.set(L0 + lerp(-0.9, -0.45, sm(u)), lerp(2.45, 2.15, sm(u)), Z0 + lerp(-2.0, -1.7, sm(u))); L.set(L0 - 0.3, 0.6, Z0 + 0.35); return 50; },
        cap: [[0.4, 'The star was changing them, a little more every night...', 'A MEMORY']] }
    ] };
  },

  // ======== CHAPTER 5: Lava Caverns ========
  lava(F) {
    const B = F.dungeon('lava'), H = F.hero, x = B.x, z = B.z, px = x - 1, pz = z - 3.5;
    const pool = mk(new THREE.CircleGeometry(2.4, 36), G('#ff7a1a'), px, 0.05, pz, 1, 1, 1, false); pool.rotation.x = -Math.PI / 2; pool.userData.own = true; F.grp.add(pool);
    const rim = mk(new THREE.TorusGeometry(2.45, 0.35, 8, 36), T('#2a1a16'), px, 0.05, pz, 1, 1, 0.5); rim.rotation.x = -Math.PI / 2; rim.userData.own = true; F.grp.add(rim);
    F.light(px, 1, pz, '#ff8a2a', 5, 10);
    F.every((dt) => { if (Math.random() < dt * 8) F.st.fx.burst('embers', px + rand(-1.6, 1.6), 0.1, pz + rand(-1.6, 1.6), { n: 1 }); });
    const page = pageMesh({ day: 'Day 20', text: 'I threw the star into the lava to get rid of it. It did not melt. It GREW.', sign: '— P.P.', burnt: true, size: 33 });
    page.position.set(px + 2.8, 0.06, pz + 1.5); page.rotation.set(-Math.PI / 2, 0, 0.3); F.grp.add(page);
    const prof = profModel(); prof.visible = false; F.add(prof, px + 2.6, 0, pz + 1.6);
    const star = F.star(px, 1.2, pz, 0.5); star.S.visible = false;
    show(H, x + 1, z + 3.2, Math.PI - 0.4); party(F, x + 1, z + 3.2, Math.PI - 0.4);
    return { shots: [
      { d: 6, fade: true,
        tick(F, u) { walk(H, x + 1, z + 3.2, px + 2.8, pz + 2.6, u, 0.1, 0.6, 6); if (u > 0.64 && !F.s1) { F.s1 = true; H.root.rotation.y = Math.PI; H.say('o', 1.5); } },
        cam: (u, P, L) => { orbit(P, L, px + 1.6, pz + 1.6, lerp(0.9, 0.5, sm(u)), lerp(9, 6, sm(u)), lerp(4.2, 3, u), 0.6); return 42; },
        cap: [[0.4, 'This page fell right next to the lava. Its edges are all burnt...']] },
      { d: 6,
        cam: (u, P, L) => { P.set(px + 2.8, lerp(1.4, 1.2, sm(u)), pz + 1.55 + lerp(0.36, 0.28, u)); L.set(px + 2.8, 0.06, pz + 1.48); return 42; },
        cap: [[0.3, '"I threw the star into the lava to get rid of it. It did not melt. It GREW."', "PROF. POD'S NOTEBOOK · DAY 20"]] },
      { d: 8.5, fade: true,
        go(F) { F.memory(true); page.visible = false; for (const b of F.beans) b.root.visible = false; prof.visible = true; prof.rotation.y = -2.3; star.S.visible = true; star.S.position.set(px + 2.4, 1.2, pz + 1.2); },
        tick(F, u, dt, t) {
          const S = star.S, k = seg(t, 1.0, 2.0);
          if (t < 1) S.position.set(prof.position.x - 0.4, 1.0, prof.position.z - 0.4);
          else if (k < 1) S.position.set(lerp(px + 2.2, px, k), 1.0 + Math.sin(k * Math.PI) * 2 - k * 1.3, lerp(pz + 1.2, pz, k));
          if (k >= 1 && !F.splash) { F.splash = true; S.visible = false; F.st.fx.burst('fire', px, 0.3, pz, { n: 26 }); F.st.fx.burst('embers', px, 0.3, pz, { n: 16 }); F.sfx('splash', 0.8); F.sfx('sizzle', 0.7); }
          if (t > 3.4) { S.visible = true; const g = seg(t, 3.4, 6.5); S.position.set(px, lerp(-0.6, 2.2, sm(g)), pz); S.scale.setScalar(lerp(0.5, 1.9, sm(g))); star.pulse = 1 + g * 2; if (!F.rise) { F.rise = true; F.sfx('ultriser', 0.7); F.shake(0.4); } }
          if (t > 5.4 && !F.fall) { F.fall = true; prof.rotation.x = -0.5; prof.position.z += 0.6; F.sfx('thud', 0.5); }
        },
        cam: (u, P, L) => { orbit(P, L, px + 0.9, pz + 0.6, lerp(1.0, 0.7, u), lerp(7.5, 6.5, u), lerp(2.6, 3.2, u), lerp(1, 1.8, sm(u))); return 44; },
        cap: [[0.4, 'Fire could not hurt the star...', 'A MEMORY'], [3.8, '...it only made it bigger and stronger!', 'A MEMORY']] }
    ] };
  },

  // ======== CHAPTER 6: Sunken Temple ========
  temple(F) {
    const B = F.dungeon('temple'), H = F.hero, x = B.x, z = B.z, mz = z - 6, W = 2.9;
    const wall = mk(GEO.box, T('#2a4a4a'), x, 2.3, mz - 0.35, W * 3 + 1.4, 4.8, 0.6); F.grp.add(wall);
    const panels = [0, 1, 2].map(i => { const m = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: muralTex(i), color: '#3a4448', toneMapped: false })); m.userData.own = true; m.scale.set(W - 0.15, W - 0.15, 1); m.position.set(x + (i - 1) * W, 2.4, mz - 0.03); F.grp.add(m); return m; });
    const glows = panels.map(p => F.light(p.position.x, 2.4, mz + 1.5, '#ffd88a', 0, 6));
    show(H, x, z + 3, Math.PI); party(F, x, z + 3, Math.PI);
    const lit = i => { const m = panels[i].material; return { m, k: 0 }; };
    const L = [lit(0), lit(1), lit(2)];
    F.every(dt => L.forEach((o, i) => { o.m.color.set('#3a4448').lerp(new THREE.Color('#ffffff'), o.k); glows[i].i = o.k * 3; }));
    const on = (i, F2) => { if (L[i].on) return; L[i].on = true; F2.sfx('chime', 0.6); F2.st.fx.burst('sparks', panels[i].position.x, 2.4, mz + 0.2, { n: 14, cols: ['#ffffff', '#ffd88a', '#ffb03a'] }); };
    return { shots: [
      { d: 6.5, fade: true,
        tick(F, u) { walk(H, x, z + 3, x, z, u, 0.1, 0.6, 6.5); },
        cam: (u, P, L2) => { P.set(x + lerp(-1.5, 0, u), lerp(1.4, 3.2, sm(u)), lerp(z + 8, z + 5, sm(u))); L2.set(x, lerp(1, 2.4, sm(u)), mz); return 44; },
        cap: [[0.4, 'An ancient mural... older than anything in Pod Valley.']] },
      { d: 8.5,
        tick(F, u, dt, t) { for (let i = 0; i < 3; i++) { if (t > 0.4 + i * 2.6) { on(i, F); L[i].k = Math.min(1, L[i].k + dt * 1.5); } } },
        cam: (u, P, L2) => { const k = sm(u); P.set(x + lerp(-W, W, k), 2.5, mz + 4.6); L2.set(x + lerp(-W, W, k), 2.4, mz); return 40; },
        cap: [[0.5, 'It shows a purple star falling on a village of peas, long, long ago.'], [3.1, 'Brave beans fought the star when it grew into a giant pod...'], [5.7, '...and locked it far away, in the Void.']] },
      { d: 6,
        go() { H.root.rotation.y = 0.25; H.say('determined', 6); },
        cam: (u, P, L2) => { P.set(x + 0.4, 1.2, z + lerp(2.6, 2.1, sm(u))); L2.set(x, 1, z); return 40; },
        cap: [[0.3, 'So this has happened before.'], [2.4, 'And now it is happening again!']] }
    ] };
  },

  // ======== CHAPTER 7: Clockwork Foundry ========
  foundry(F) {
    const B = F.dungeon('foundry'), H = F.hero, x = B.x, z = B.z, mx = x - 2.5, mz = z - 4.5;
    const M = new THREE.Group(); M.position.set(mx, 0, mz); F.grp.add(M);
    const metal = T('#5a4a3a'), brass = T('#c8902a', { emissive: '#5a3a0a', ei: 0.3 });
    M.add(mk(GEO.cyl, metal, 0, 0.3, 0, 1.6, 0.6, 1.6));
    const liquid = new THREE.MeshBasicMaterial({ color: '#b040ff', transparent: true, opacity: 0.75, toneMapped: false });
    const tank = mk(GEO.cyl, liquid, 0, 2.2, 0, 1.15, 3.2, 1.15, false); tank.userData.own = true; tank.material = liquid; fxLayer(tank); M.add(tank);
    const glassM = new THREE.MeshToonMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.25, depthWrite: false }); const gl = mk(GEO.cyl, glassM, 0, 2.2, 0, 1.3, 3.3, 1.3, false); gl.userData.own = true; M.add(gl);
    for (const y of [0.65, 2.2, 3.85]) { const r = mk(GEO.torus, brass, 0, y, 0, 1.32, 1.32, 1.5); r.rotation.x = Math.PI / 2; M.add(r); }
    M.add(mk(GEO.cone, metal, 0, 4.2, 0, 1.4, 0.7, 1.4));
    const gears = []; for (const [gx, gy, s] of [[1.9, 1.5, 0.8], [2.4, 2.6, 0.55], [-1.9, 2.0, 0.7]]) { const gr = new THREE.Group(); gr.position.set(gx, gy, 0.2); M.add(gr); gr.add(mk(new THREE.CylinderGeometry(s, s, 0.2, 12), brass, 0, 0, 0)); gr.children[0].rotation.x = Math.PI / 2; gr.children[0].userData.own = true; for (let i = 0; i < 10; i++) { const t2 = mk(GEO.box, brass, Math.cos(i / 10 * TAU) * s, Math.sin(i / 10 * TAU) * s, 0, 0.22, 0.22, 0.2); t2.rotation.z = i / 10 * TAU; gr.add(t2); } gears.push(gr); }
    const panel = new THREE.Group(); panel.position.set(1.8, 0, 1.6); panel.rotation.y = -0.5; M.add(panel);
    panel.add(mk(GEO.box, metal, 0, 0.6, 0, 1.0, 1.2, 0.5));
    const lamps = []; for (let i = 0; i < 3; i++) { const l = mk(GEO.lo, G(['#ff3a3a', '#ffd23a', '#3aff7a'][i]), -0.3 + i * 0.3, 1.0, 0.27, 0.08, 0.08, 0.05, false); panel.add(l); lamps.push(l); }
    const sign = signMesh({ w: 512, h: 160, bg: '#2a2018', fg: '#ffd27a', border: '#c8902a', lines: [['STAR ENGINE', 64, 80], ['built by Prof. Pod', 32, 128, 600]] }); sign.scale.set(2.2, 0.69, 1); sign.position.set(0, 4.8, 0.6); M.add(sign);
    const lt = F.light(mx, 2.5, mz + 1.5, '#c050ff', 6, 12);
    F.every((dt, t) => { for (const [i, g] of gears.entries()) g.rotation.z += dt * (i % 2 ? -1.6 : 1.2) * (F.dead ? 0.05 : 1); liquid.color.set('#6a1aaa').lerp(new THREE.Color('#e080ff'), F.dead ? 0.05 : 0.5 + 0.5 * Math.sin(t * 4)); lt.i = F.dead ? 0.5 : 5 + Math.sin(t * 6) * 1.5; lamps.forEach((l, i) => { l.visible = F.dead ? i === 0 && Math.sin(t * 12) > 0 : Math.sin(t * 5 + i * 2) > -0.3; });
      if (!F.dead && Math.random() < dt * 6) F.st.fx.spawn({ x: mx + rand(-1, 1), y: rand(0.8, 3.6), z: mz + rand(-1, 1), vy: rand(0.4, 1.2), life: 1, s0: 0.25, s1: 0.03, col: '#e8a0ff', f: PF.star });
      if (Math.random() < dt * 2) F.st.fx.spawn({ x: mx + 1.2, y: 4.3, z: mz, vy: 1.2, vx: 0.3, life: 2, s0: 0.6, s1: 1.8, col: '#d8d0c8', a: 0.25, f: PF.smoke, add: false }); });
    // a line of zombie peas marching past the engine
    const line = []; for (let i = 0; i < 7; i++) { const e = F.zpea(x + 7 - i * 1.6, mz + 3.2, -Math.PI / 2); e.spd = 1.6; line.push(e); }
    show(H, x + 2.5, z + 4, Math.PI - 0.3); party(F, x + 2.5, z + 4, Math.PI - 0.3);
    return { shots: [
      { d: 7, fade: true,
        cam: (u, P, L) => { orbit(P, L, mx, mz, lerp(0.9, 0.2, sm(u)), lerp(10, 7.5, sm(u)), lerp(2.2, 3.8, u), 2.4); return 44; },
        cap: [[0.4, "Professor Pod's machine: the STAR ENGINE!"], [3.2, "He built it to control the star's power..."]] },
      { d: 7.5,
        tick(F, u, dt, t) {
          for (const e of line) { e.x -= 1.6 * dt; if (e.x < mx - 6) e.x += 11.2; const d = Math.abs(e.x - mx); if (d < 0.6 && !e.zapped) { e.zapped = true; F.st.fx.bolt({ x: mx, y: 2.5, z: mz + 1 }, { x: e.x, y: 0.8, z: e.z }, { w: 0.35, dur: 0.3, cols: ['#ffffff', '#e8a0ff', '#a040ff'] }); e.hit = 1; e.tint = [0.75, 0.3, 1, 0.45]; F.sfx('zap', 0.4); } if (e.zapped) e.scale = Math.min(1.28, e.scale + dt * 0.8); }
        },
        cam: (u, P, L) => { P.set(lerp(mx + 4, mx + 1.5, sm(u)), 1.6, mz + 7.5); L.set(mx, 1.2, mz + 2.6); return 44; },
        cap: [[0.3, '...but the engine pumped the power straight into the peas!'], [4, 'That is why they keep getting stronger.']] },
      { d: 6,
        go() { line.forEach((e, i) => { e.z = mz - 2.4 - (i % 2) * 0.9; e.x = mx - 4.6 + i * 1.5; e.rot = -Math.PI / 2; }); },     // the marching line is behind the engine now, out of the way
        tick(F, u, dt, t) {
          walk(H, x + 2.5, z + 4, mx + 2.4, mz + 2.6, u, 0.02, 0.32, 6);
          if (t > 2.1 && !F.hitP) { F.hitP = true; H.root.rotation.y = Math.atan2(-0.6, -1); H.play('slam', { dur: 0.8 }); }
          if (t > 2.6 && !F.dead) { F.dead = true; F.st.fx.burst('explosion', mx + 1.8, 0.8, mz + 1.6, { scale: 0.9 }); F.st.fx.burst('sparks', mx + 1.8, 1, mz + 1.6, { n: 26 }); F.sfx('explode', 1); F.sfx('clang', 0.7); F.shake(0.8); F.flash('#ffd0a0', 0.5); for (const e of line) e.spd = 0; }
          if (F.dead && Math.random() < dt * 10) F.st.fx.burst('sparks', mx + rand(-1, 2), rand(0.5, 3), mz + 1, { n: 2 });
        },
        cam: (u, P, L) => { orbit(P, L, mx + 1.2, mz + 1.6, lerp(0.45, 0.8, u), lerp(7, 6, u), 3.1, 1.4); return 44; },
        cap: [[0.3, 'Well. Not anymore!']] }
    ] };
  },

  // ======== CHAPTER 8: Scorched Tomb ========
  tomb(F) {
    const B = F.dungeon('tomb'), H = F.hero, x = B.x, z = B.z, sx = x, sz = z - 2.5;
    const sar = new THREE.Group(); sar.position.set(sx, 0, sz); F.grp.add(sar);
    const sand = T('#c8a060'), gold = T('#e8b830', { emissive: '#6a4a00', ei: 0.35 });
    sar.add(mk(GEO.box, sand, 0, 0.5, 0, 1.4, 1.0, 2.6));
    const lid = mk(GEO.box, gold, 0, 1.1, 0, 1.5, 0.2, 2.7); sar.add(lid);
    lid.add(mk(GEO.sph, T('#d8a020'), 0, 0.9, 0.7, 0.28, 2, 0.28));
    const glowP = mk(GEO.plane, G('#ffe8a0', { add: true, opacity: 0.32 }), 0, 1.02, 0, 1.2, 2.4, 1, false); glowP.rotation.x = -Math.PI / 2; fxLayer(glowP); sar.add(glowP); glowP.visible = false;
    const page = pageMesh({ day: 'Day 40', text: 'It is too strong. It talks to me now. If anyone finds this: SMASH THE STAR. Do not let it take you, like it took me.', sign: '— P', shaky: true, size: 29 }, 0.62);
    page.position.set(0, 1.03, 0); page.rotation.x = -Math.PI / 2; sar.add(page);
    F.light(sx, 2.4, sz + 1, '#ffd88a', 3, 8);
    show(H, x + 0.3, z + 3, Math.PI); party(F, x + 0.3, z + 3, Math.PI);
    return { shots: [
      { d: 6.5, fade: true,
        tick(F, u, dt, t) {
          walk(H, x + 0.3, z + 3, sx + 0.95, sz + 0.2, u, 0.05, 0.4, 6.5);
          if (t > 2.8 && !F.push) { F.push = true; H.root.rotation.y = -Math.PI / 2; H.play('bash', { dur: 0.6 }); F.sfx('rumble', 0.6); }
          if (t > 3) { const k = seg(t, 3, 5); lid.position.x = -k * 1.25; lid.rotation.z = k * 0.3; lid.position.y = 1.1 - k * 0.3; glowP.visible = true; if (Math.random() < dt * 20) F.st.fx.burst('dust', sx + rand(-0.8, 0.8), 0.9, sz + rand(-1, 1), { n: 2 }); }
          if (t > 5 && !F.thud) { F.thud = true; F.sfx('thud', 0.8); F.shake(0.4); }
        },
        cam: (u, P, L) => { orbit(P, L, sx, sz, lerp(0.8, 0.55, u), lerp(8.5, 6.5, sm(u)), lerp(3.8, 3.2, u), 0.8); return 42; },
        cap: [[0.4, 'Something is hidden in this old tomb...']] },
      { d: 7.5,
        go(F) { glowP.visible = false; for (const b of F.beans) b.root.visible = false; },
        cam: (u, P, L) => { P.set(sx, lerp(2.46, 2.3, sm(u)), sz + lerp(0.34, 0.24, u)); L.set(sx, 1.0, sz - 0.02); return 36; },
        cap: [[0.3, '"It is too strong. It talks to me now. If anyone finds this: SMASH THE STAR. Do not let it take you, like it took me."', 'THE LAST PAGE · DAY 40']] },
      { d: 5.5,
        go(F) { glowP.visible = true; for (const b of F.beans) b.root.visible = true; H.root.rotation.y = 0.3; H.say('determined', 6); },
        tick(F, u, dt) { if (Math.random() < dt * 14) F.st.fx.spawn({ x: sx + rand(-4, 2), y: rand(0.1, 1.4), z: sz + rand(0, 5), vx: rand(3, 5), life: 1.4, s0: 0.05, s1: 0.02, col: '#f0d8a0', a: 0.8, add: false }); },
        cam: (u, P, L) => { P.set(sx + 1.2, lerp(1.4, 2.4, sm(u)), sz + lerp(2.6, 4.2, sm(u))); L.set(sx + 0.9, 1, sz + 0.2); return 40; },
        cap: [[0.3, '"Like it took me"...?'], [2.4, 'Then where is Professor Pod now?']] }
    ] };
  },

  // ======== CHAPTER 9: Storm Spire ========
  spire(F) {
    const B = F.dungeon('spire'), H = F.hero, x = B.x, z = B.z, ex = x, ez = z - B.rz + 3;
    // far away, past the clouds: the Void, and something huge in it, beating like a heart
    const far = new THREE.Group(); far.position.set(x - 20, 6, z - 118); F.grp.add(far);
    const pod = podModel(false); pod.scale.setScalar(8); far.add(pod);
    const gm = glowMat('#c040ff', '#ffb0ff'); gm.uniforms.alpha.value = 0.8; const halo = mk(GEO.sph, gm, 0, 0, 0, 30, 30, 30, false); halo.userData.own = true; fxLayer(halo); far.add(halo);
    F.every((dt, t) => { const b = 1 + 0.06 * Math.max(0, Math.sin(t * 3.2)) ** 6; pod.scale.setScalar(8 * b); gm.uniforms.alpha.value = 0.6 + 0.35 * Math.max(0, Math.sin(t * 3.2)) ** 6; gm.uniforms.time.value = t; });
    show(H, ex, ez + 3.5, Math.PI); party(F, ex, ez + 3.5, Math.PI);
    return { shots: [
      { d: 6, fade: true,
        tick(F, u) { walk(H, ex, ez + 3.5, ex, ez + 1, u, 0.1, 0.6, 6); },
        cam: (u, P, L) => { P.set(ex + 1.6, lerp(1.4, 3.4, sm(u)), ez + lerp(6.5, 5.2, u)); L.set(ex, lerp(1.2, 3.5, sm(u)), ez - 6); return 46; },
        cap: [[0.4, 'From the top of the Storm Spire you can see the whole world...']] },
      { d: 7.5,
        tick(F, u, dt, t) { if (Math.floor(t / 1.8) !== F.bt) { F.bt = Math.floor(t / 1.8); F.st.boltT = 0; F.sfx('thunder', 0.4); } },
        cam: (u, P, L) => { P.set(ex + lerp(1.2, 0.4, u), lerp(3.6, 4.6, u), ez + lerp(4.8, 2.2, sm(u))); L.set(lerp(ex - 4, x - 20, sm(seg(u, 0, 0.6))), lerp(4, 7, u), lerp(ez - 12, z - 118, sm(seg(u, 0, 0.6)))); return lerp(46, 26, sm(seg(u, 0.2, 1))); },
        cap: [[0.4, '...and far away, at the edge of the Void...'], [3.4, 'something ENORMOUS is beating like a heart.']] },
      { d: 5,
        go() { H.root.rotation.y = 0.35; H.say('surprised', 5); },
        cam: (u, P, L) => { P.set(ex + 0.5, 1.2, ez + lerp(2.9, 2.5, u)); L.set(ex, 1.05, ez + 1); return 38; },
        cap: [[0.3, 'The star is out there.'], [2.2, 'And it is waiting.']] }
    ] };
  },

  // ======== CHAPTER 10: Void Rift ========
  void(F) {
    const B = F.dungeon('void'), H = F.hero, x = B.x, z = B.z, cx = x + 0.5, cz = z - 1.5;
    const crown = new THREE.Group(); crown.position.set(cx - 1.1, 0.12, cz + 0.4); crown.rotation.set(0.5, 0.4, 0.2); F.grp.add(crown);
    const gold = T('#ffc83a', { emissive: '#6a4a00', ei: 0.4 });
    for (const s of [-1, 1]) { const half = mk(new THREE.TorusGeometry(0.42, 0.08, 6, 16, Math.PI * 0.9), gold, s * 0.12, 0, 0); half.rotation.set(Math.PI / 2, 0, s > 0 ? 0 : Math.PI); half.userData.own = true; crown.add(half); for (let i = 0; i < 3; i++) { const a = (i + 0.5) / 3 * Math.PI * 0.9 + (s > 0 ? 0 : Math.PI); crown.add(mk(GEO.cone, gold, Math.cos(a) * 0.42 + s * 0.12, 0.16, Math.sin(a) * 0.42, 0.08, 0.3, 0.08)); } }
    const prof = profModel(); F.add(prof, cx, 0, cz); prof.rotation.set(-1.35, 0.3, 0); prof.userData.coat.material = T('#b8b0c8', { double: true });
    const dizzy = new THREE.Group(); dizzy.position.set(0, 1.25, 0); prof.add(dizzy); for (let i = 0; i < 4; i++) dizzy.add(mk(STAR_GEO, G('#ffe14a'), Math.cos(i / 4 * TAU) * 0.35, 0, Math.sin(i / 4 * TAU) * 0.35, 0.18, 0.18, 0.18, false)); fxLayer(dizzy); dizzy.visible = false;
    F.light(cx, 2.5, cz + 2, '#e0d0ff', 3, 9);
    const pod = podModel(); pod.scale.setScalar(4.2); pod.position.set(x, -24, z - B.rz - 10); F.grp.add(pod); const pk = pod.userData;
    const podL = F.light(x, 6, z - B.rz - 5, '#e060ff', 0, 40);
    F.every((dt, t) => { dizzy.rotation.y += dt * 4; const b = 1 + 0.05 * Math.max(0, Math.sin(t * 3.4)) ** 6; pk.peas.scale.setScalar(b); });
    show(H, cx + 1.4, cz + 2.4, Math.PI + 0.5); party(F, cx + 1.4, cz + 2.4, Math.PI + 0.5);
    return { music: 'story', shots: [
      { d: 7, fade: true,
        tick(F, u, dt, t) {
          if (t > 2.6 && !F.wake) { F.wake = true; dizzy.visible = true; F.sfx('poof', 0.4); }
          const k = seg(t, 3.2, 4.4); prof.rotation.x = lerp(-1.35, 0, sm(k)); prof.position.y = Math.sin(k * Math.PI) * 0.15;
          if (t > 4.6) dizzy.visible = t < 6.2;
          if (t > 4.4 && !F.s1) { F.s1 = true; H.say('surprised', 2.5); F.sfx('chime', 0.6); }
        },
        cam: (u, P, L) => { orbit(P, L, cx - 0.4, cz + 0.2, lerp(0.35, 0.65, u), lerp(7, 4.6, sm(u)), lerp(3, 1.8, sm(u)), 0.5); return 40; },
        cap: [[0.4, "The Void Emperor's crown cracks in two... and underneath it is..."], [4.4, 'PROFESSOR POD!']] },
      { d: 8,
        tick(F, u, dt, t) { prof.userData.body.position.y = Math.abs(Math.sin(t * 7)) * 0.04 * (Math.sin(t * 1.3) > -0.4 ? 1 : 0); prof.rotation.y = 0.5; },
        cam: (u, P, L) => { P.set(cx + 0.5, 1.25, cz + lerp(2.6, 2.2, u)); L.set(cx, 0.85, cz); return 38; },
        cap: [[0.3, 'Thank you, little bean! The star took over my mind. I was the Void Emperor!', 'PROF. POD'], [4.3, 'But the star is still out there... and it has grown into something terrible!', 'PROF. POD']] },
      { d: 8.5,
        go(F) { F.app.audio.setMusic('boss'); },
        tick(F, u, dt, t) {
          const k = seg(t, 0.6, 6); pod.position.y = lerp(-24, -1.5, sm(k)); podL.i = 6 * k;
          const o = seg(t, 4.5, 6.5); pk.L.rotation.y = -o * 0.7; pk.R.rotation.y = o * 0.7;
          if (t < 6) F.shake(0.25); if (t > 0.6 && !F.r1) { F.r1 = true; F.sfx('rumble', 1); }
          if (t > 4.6 && !F.r2) { F.r2 = true; F.sfx('roar', 1); F.flash('#e070ff', 0.5); F.shake(1); }
          prof.rotation.y = lerp(prof.rotation.y, Math.PI, dt * 3); H.root.rotation.y = lerp(H.root.rotation.y, Math.PI, dt * 3); if (t > 4.6) H.say('surprised', 3);
        },
        cam: (u, P, L) => { P.set(cx + 2, lerp(1.2, 1.6, u), cz + 5.5); L.set(lerp(cx, x, sm(u)), lerp(1.5, 9, sm(seg(u, 0.1, 0.85))), lerp(cz, z - B.rz - 10, sm(seg(u, 0, 0.5)))); return lerp(42, 50, u); },
        cap: [[0.3, 'The ground is shaking!'], [4.6, 'The star has become... the VOID POD!']] },
      { d: 6,
        cam: (u, P, L) => { P.set(x + lerp(-4, 4, u), lerp(3, 5, u), z - B.rz + 6); L.set(x, 8, z - B.rz - 10); return 50; },
        cap: [[0.2, 'Beat it, and every pea will be free!']], ban: [0.6, 'FINAL BATTLE UNLOCKED!', 'Pick it under Map → Final Battle, or in the Story book'] }
    ] };
  },

  // ======== THE END: the Void Pod breaks, the peas are free ========
  ending(F) {
    // part 1 happens in the Void, the rest in Pod Valley (at a different place in the same scene)
    const B = F.dungeon('void'), x = B.x, z = B.z, H = F.hero;
    const pod = podModel(); pod.scale.setScalar(3.4); pod.position.set(x, 0.2, z - 5); F.grp.add(pod); const pk = pod.userData; pk.L.rotation.y = -0.5; pk.R.rotation.y = 0.5;
    const pl = F.light(x, 4, z - 3, '#e060ff', 6, 30);
    show(H, x + 1, z + 4, Math.PI); party(F, x + 1, z + 4, Math.PI);
    const vx = 600;      // the valley, far from the Void
    const zs = [], happy = [];
    let prof = null;
    return { key: 'lobby', music: 'story', shots: [
      { d: 6.5, fade: true,
        tick(F, u, dt, t) {
          const k = seg(t, 0.5, 4.2); pod.rotation.z = Math.sin(t * 40) * 0.03 * k; pl.i = 6 + k * 10;
          if (Math.random() < dt * 30 * k) F.st.fx.burst('magic', x + rand(-2, 2), rand(1, 9), z - 5 + rand(-1, 1), { n: 3, cols: ['#ffffff', '#ffd0ff', '#e070ff'] });
          if (t > 4.2 && !F.boom) { F.boom = true; pod.visible = false; F.flash('#ffffff', 1.2); F.shake(1.2); F.sfx('ultboom', 1); F.sfx('shatter', 0.8);
            F.st.fx.dome({ x, y: 4, z: z - 5, r0: 2, r1: 22, dur: 1.4, col: '#ffd0ff', rim: '#ffffff', squash: 1 });
            for (let i = 0; i < 80; i++) { const a = rand(0, TAU), e = rand(-0.4, 1.2), v = rand(6, 22); F.st.fx.spawn({ x, y: 5, z: z - 5, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, life: rand(1, 2.2), s0: rand(0.3, 0.7), s1: 0.05, col: ['#ffffff', '#ffe14a', '#ffb0ff'][i % 3], f: PF.star, drag: 1.2, vr: rand(-4, 4) }); } }
        },
        cam: (u, P, L) => { orbit(P, L, x, z - 5, lerp(0.3, 0.1, u), lerp(15, 13, u), lerp(3, 4, u), 5); return 46; },
        cap: [[0.4, 'The Void Pod cracks...'], [3.6, '...and the star shatters into a million sparkles!']] },
      { d: 8, fade: true,
        go(F) {
          F.st.clearMap(); F.valley('dawn'); F.grp.children[F.grp.children.length - 1].position.x = vx; F.st.th = null;
          for (const a of F.anchors) if (a.i !== undefined && a !== pl && a.x < 300) a.x += vx;
          pl.i = 0;
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rand(-0.2, 0.2), r = rand(2.5, 7), e = F.zpea(vx + Math.cos(a) * r, Math.sin(a) * r, rand(0, TAU)); e.cureT = 1.4 + i * 0.42; zs.push(e); }
          F.cast.forEach((b, i) => show(b, vx + 1.5 + i * 1.4, 7, Math.PI));
        },
        tick(F, u, dt, t) {
          for (let i = 0; i < 6; i++) F.st.fx.spawn({ x: vx + rand(-12, 12), y: rand(8, 14), z: rand(-8, 8), vy: -rand(1.5, 3), vx: rand(-0.3, 0.3), life: 4, s0: rand(0.12, 0.28), s1: 0.1, col: ['#ffffff', '#ffe14a', '#ffb0ff'][i % 3], f: PF.star, vr: rand(-3, 3), a: 0.95 });
          for (const e of zs) if (!e.cured && t > e.cureT) {
            e.cured = true; e.spawn = 0; e.x += 1000;
            const p = F.hopper(peaModel({ col: ['#7ccf4e', '#8ad85a', '#6cc244'][happy.length % 3] })); F.add(p, e.x - 1000, 0, e.z); p.rotation.y = rand(-0.6, 0.6); happy.push(p);
            F.st.fx.burst('magic', p.position.x, 0.7, p.position.z, { n: 16, cols: ['#ffffff', '#ffe14a', '#7cff6a'] }); F.st.fx.burst('smoke', p.position.x, 0.5, p.position.z, { n: 4 }); F.sfx('pop', 0.45); F.sfx('chime', 0.25);
          }
        },
        cam: (u, P, L) => { orbit(P, L, vx, 0, lerp(-0.4, 0.3, u), lerp(16, 12, sm(u)), lerp(8, 5, sm(u)), 1); return 42; },
        cap: [[0.4, 'The sparkles rain down over Pod Valley...'], [3.6, '...and one by one, the peas wake up. They are FREE!']] },
      { d: 9,
        go(F) {
          F.app.audio.setMusic('lobby');
          prof = profModel(); F.add(prof, vx - 3, 0, 3); prof.rotation.y = 0.9;
          F.cast.forEach((b, i) => { show(b, vx + 0.4 + i * 1.5, 2.6 + i * 0.4, -0.6); if (i) b.emote(i % 2 ? 'dance' : 'gg', 8); });
          for (const p of happy) p.userData.hopK = 1.3;
        },
        tick(F, u, dt, t) {
          if (Math.floor(t / 0.7) !== F.fw && t < 8) { F.fw = Math.floor(t / 0.7); const fx2 = vx + rand(-10, 10), fz = rand(-14, -6), fy = rand(9, 14); F.st.fx.burst('explosion', fx2, fy, fz, { cols: [['#ffffff', '#ff7ab0', '#ff3a7a'], ['#ffffff', '#7ad8ff', '#3a8aff'], ['#ffffff', '#ffe14a', '#ff9a1a']][F.fw % 3], scale: 0.8 }); F.sfx('pop', 0.35); }
          const kp = sm(seg(u, 0.05, 0.35)); prof.position.set(lerp(vx - 3, vx - 0.6, kp), 0, lerp(3, 2.6, kp)); prof.userData.body.position.y = Math.abs(Math.sin(t * 6)) * 0.08 * (kp > 0 && kp < 1 ? 1 : 0.4);
          const k = seg(t, 4.2, 6.2), cr = F.crown;
          if (t > 4.2 && !cr) { F.crown = { m: (() => { const S = starModel('#ffd23f'); S.scale.setScalar(0.35); F.grp.add(S); return S; })() }; F.sfx('chime', 0.8); }
          if (F.crown && !F.crowned) { const S = F.crown.m, hx = H.root.position.x, hz = H.root.position.z; S.position.set(lerp(vx - 0.4, hx, sm(k)), 1.3 + Math.sin(k * Math.PI) * 1.4 + k * 0.4, lerp(2.7, hz, sm(k))); if (k >= 1) { F.crowned = true; S.visible = false; const c = { ...(F.app.me.cos || {}), h: 'starcrown' }; try { dressAll(H, F.app.me.arm, c); } catch (e) { /* no crown */ } H.play('cheer', { dur: 1.2 }); H.say('joy', 3); F.st.fx.burst('magic', hx, 2, hz, { n: 24, cols: ['#ffffff', '#ffe14a', '#ffb0ff'] }); F.sfx('evolve', 0.8); } }
        },
        cam: (u, P, L) => { P.set(vx + lerp(1.2, 0.6, u), lerp(2.2, 1.9, u), lerp(8.5, 7, sm(u))); L.set(vx, 1.1, 2.6); return 40; },
        cap: [[0.4, 'You saved us all! I am so sorry for all the trouble.', 'PROF. POD'], [4.4, 'Please take this STAR CROWN. You earned it, hero!', 'PROF. POD']] },
      { d: 8,
        go(F) { F.S.card('THE END', 'Thanks for playing!', 'Bean Dungeons'); F.cardT = F.t + 6.5; },
        tick(F, u, dt) { F.sky('dusk', sm(u)); if (Math.random() < dt * 3) F.st.fx.burst('explosion', vx + rand(-12, 12), rand(10, 15), rand(-16, -8), { cols: ['#ffffff', '#ffe14a', '#ff7ab0'], scale: 0.7 }); },
        cam: (u, P, L) => { orbit(P, L, vx, 1, lerp(0.15, -0.25, u), lerp(14, 20, sm(u)), lerp(4, 9, sm(u)), 2.5); return 44; },
        cap: [] }
    ] };
  }
};
