// Models for buildings and props, made from simple shapes with flat toon colours (the outline pass gives
// them their comic ink lines). Every builder returns a Group with its origin at the centre of its base;
// fronts face +z (towards the camera).
import { THREE, T, canvasTex, tint, place, merge, fxLayer } from './engine.js';

export const WINDOW = new THREE.MeshToonMaterial({ color: new THREE.Color('#bfe6ff'), emissive: new THREE.Color('#ffc861'), emissiveIntensity: 0 });
export const LAMP = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c4') });

function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 12) => new THREE.CylinderGeometry(r1, r2, h, s);

// a triangular roof (prism) along x
function roofGeo(w, d, h) {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0);
  return g;
}
// a sign board with comic lettering
const signCache = new Map();
export function signTex(text, bg = '#fff7e0', fg = '#1b2233', w = 256, h = 80) {
  const key = text + bg + fg + w;
  if (signCache.has(key)) return signCache.get(key);
  const t = canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1b2233'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    let size = h * 0.55; g.font = `${size}px "Lilita One", "Arial Black", sans-serif`;
    while (g.measureText(text).width > w - 28 && size > 10) { size -= 2; g.font = `${size}px "Lilita One", "Arial Black", sans-serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 3);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  signCache.set(key, t);
  return t;
}
export function signBoard(text, w = 2.4, h = 0.75, bg, fg) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: signTex(text, bg, fg, 256, Math.round(256 * h / w)) }));
  return m;
}

// ---------- houses ----------
// o: { w, d, h, wall, roof, roofH, trim, door, sign, signBg, windows, chimney, awning, porch, barn }
export function house(o) {
  const g = new THREE.Group(), w = o.w, d = o.d, h = o.h ?? 3.2, wall = T(o.wall), trim = T(o.trim || '#fff4dc');
  add(g, box(w, h, d), wall, 0, h / 2, 0);
  add(g, box(w + 0.15, 0.3, d + 0.15), T(o.base || '#9a8a78'), 0, 0.15, 0);
  // roof
  const rh = o.roofH ?? 1.8, roof = T(o.roof);
  add(g, roofGeo(w + 0.9, d + 1.1, rh), roof, 0, h, 0);
  add(g, box(w + 1.0, 0.18, 0.2), T(o.roofTrim || '#fff4dc'), 0, h + 0.02, d / 2 + 0.55);
  // door
  const dw = o.doorW ?? 1.2;
  add(g, box(dw + 0.3, 2.15, 0.12), trim, o.doorX ?? 0, 1.07, d / 2 + 0.03);
  add(g, box(dw, 1.95, 0.14), T(o.door || '#8a5530'), o.doorX ?? 0, 0.98, d / 2 + 0.05);
  add(g, new THREE.SphereGeometry(0.07, 8, 6), T('#ffd23a'), (o.doorX ?? 0) + dw * 0.32, 1.0, d / 2 + 0.14);
  if (o.barn) { const x = add(g, box(dw * 1.25, 0.12, 0.05), trim, o.doorX ?? 0, 1.0, d / 2 + 0.13, 0, 0, 0.95); add(g, box(dw * 1.25, 0.12, 0.05), trim, o.doorX ?? 0, 1.0, d / 2 + 0.13, 0, 0, -0.95); }
  // windows (glow at night)
  const nw = o.windows ?? 2;
  for (let i = 0; i < nw; i++) {
    const x = nw === 1 ? (o.doorX ? -o.doorX : w / 3) : (-w / 2 + (i + 0.5) * w / nw) * 0.92;
    if (Math.abs(x - (o.doorX ?? 0)) < dw) continue;
    add(g, box(1.0, 1.0, 0.12), trim, x, h * 0.55, d / 2 + 0.03);
    add(g, box(0.8, 0.8, 0.14), WINDOW, x, h * 0.55, d / 2 + 0.05);
    add(g, box(0.06, 0.8, 0.16), trim, x, h * 0.55, d / 2 + 0.06);
    add(g, box(0.8, 0.06, 0.16), trim, x, h * 0.55, d / 2 + 0.06);
    if (o.flowerbox) { add(g, box(1.1, 0.22, 0.3), T('#a8643a'), x, h * 0.55 - 0.6, d / 2 + 0.2); for (let k = -1; k <= 1; k++) add(g, new THREE.SphereGeometry(0.11, 8, 6), T(['#ff6fa8', '#ffd23a', '#ff8a3a'][k + 1]), x + k * 0.32, h * 0.55 - 0.42, d / 2 + 0.22); }
  }
  // side windows
  for (const s of [-1, 1]) { add(g, box(0.12, 0.8, 0.8), WINDOW, s * (w / 2 + 0.03), h * 0.55, 0); }
  if (o.chimney) { add(g, box(0.7, 1.6, 0.7), T('#b5654a'), w * 0.28, h + rh * 0.6, -d * 0.15); g.userData.chimney = new THREE.Vector3(w * 0.28, h + rh * 0.6 + 0.9, -d * 0.15); }
  if (o.awning) {
    const aw = new THREE.Group(); aw.position.set(0, h * 0.82, d / 2 + 0.6); g.add(aw);
    const n = Math.round(w / 0.6);
    for (let i = 0; i < n; i++) add(aw, box(w / n, 0.08, 1.3), T(i % 2 ? '#ffffff' : o.awning), -w / 2 + (i + 0.5) * w / n, 0, 0, 0.35);
  }
  if (o.porch) {
    const ph = o.porchH ?? h;
    add(g, box(w * 0.6, 0.2, 2.0), T('#b98a5a'), 0, 0.1, d / 2 + 1.0);
    for (const s of [-1, 1]) add(g, cyl(0.1, 0.1, ph * 0.8, 8), T('#fff4dc'), s * w * 0.28, ph * 0.4, d / 2 + 1.8);
    add(g, box(w * 0.65, 0.15, 1.5), T(o.roof), 0, ph * 0.9, d / 2 + 0.7, 0.3);
  }
  if (o.sign) { const s = signBoard(o.sign, Math.min(w * 0.7, 3.6), 0.8, o.signBg, o.signFg); s.position.set(0, h + 0.15, d / 2 + 0.62); s.rotation.x = -0.25; g.add(s); }
  return g;
}

export function farmhouse() {
  const g = house({ w: 10, d: 7, h: 3.4, wall: '#fff0d2', roof: '#d9453a', roofH: 2.4, door: '#8a5530', windows: 3, chimney: true, porch: true, flowerbox: true, base: '#a89584' });
  // wooden beams
  for (const x of [-4.9, 4.9]) add(g, box(0.25, 3.4, 0.25), T('#9a6a3e'), x, 1.7, 3.52);
  return g;
}

export function shed() {
  const g = house({ w: 5, d: 4, h: 2.6, wall: '#b98a5a', roof: '#6f7c8a', roofH: 1.3, door: '#7a4a2a', windows: 0, sign: 'STORAGE', signBg: '#fff7e0', doorW: 1.8, barn: true });
  for (let i = -2; i <= 2; i++) add(g, box(0.05, 2.6, 0.05), T('#8a6440'), i, 1.3, 2.03);
  return g;
}

export function seedHut() {
  const g = new THREE.Group();
  add(g, box(3, 1.1, 1.6), T('#c98a52'), 0, 0.55, 0);
  add(g, box(3.2, 0.1, 1.8), T('#a8643a'), 0, 1.12, 0);
  for (const s of [-1, 1]) add(g, cyl(0.07, 0.07, 1.4, 6), T('#8a5530'), s * 1.45, 1.8, 0.75);
  add(g, box(3.3, 0.14, 2.0), T('#5cae4a'), 0, 2.55, 0.15, 0.22);
  // seed packets on the counter
  const cols = ['#ff8a26', '#9ee05a', '#c9995a', '#f0c75a', '#ff4a3a'];
  for (let i = 0; i < 5; i++) { add(g, box(0.36, 0.48, 0.06), T(cols[i]), -1.1 + i * 0.55, 1.42, 0.3, -0.2); add(g, box(0.2, 0.14, 0.07), T('#ffffff'), -1.1 + i * 0.55, 1.46, 0.33, -0.2); }
  const s = signBoard('SEEDS', 1.6, 0.5); s.position.set(0, 2.45, 1.16); s.rotation.x = -0.4; g.add(s);
  return g;
}

export function well() {
  const g = new THREE.Group();
  add(g, cyl(1.05, 1.15, 0.9, 16), T('#a9a49a'), 0, 0.45, 0);
  add(g, cyl(0.85, 0.85, 0.05, 16), new THREE.MeshBasicMaterial({ color: '#2f6f9a' }), 0, 0.82, 0);
  for (const s of [-1, 1]) add(g, box(0.15, 2.0, 0.15), T('#8a5530'), s * 0.95, 1.4, 0);
  add(g, roofGeo(2.6, 1.9, 0.8), T('#c94a3a'), 0, 2.35, 0);
  add(g, cyl(0.08, 0.08, 1.9, 8), T('#6a4228'), 0, 1.95, 0, 0, 0, Math.PI / 2);
  add(g, cyl(0.22, 0.18, 0.3, 10), T('#9a6a3e'), 0, 1.35, 0);
  add(g, cyl(0.015, 0.015, 0.5, 4), T('#ddd'), 0, 1.7, 0);
  return g;
}

export function veggieStand() {
  const g = new THREE.Group();
  add(g, box(4.4, 1.1, 1.4), T('#c98a52'), 0, 0.55, 0);
  add(g, box(4.6, 0.12, 1.6), T('#a8643a'), 0, 1.15, 0);
  for (const s of [-1, 1]) add(g, cyl(0.08, 0.08, 1.7, 6), T('#8a5530'), s * 2.1, 1.95, -0.5);
  const aw = new THREE.Group(); aw.position.set(0, 2.85, 0.1); g.add(aw);
  for (let i = 0; i < 8; i++) add(aw, box(0.58, 0.08, 1.9), T(i % 2 ? '#ffffff' : '#e8423a'), -2.03 + i * 0.58, 0, 0, 0.25);
  // crates of veggies
  const vc = [['#ff8a26', '#5cc94a'], ['#ff4a3a', '#3f9e3a'], ['#9ee05a', '#6cc947'], ['#ffd23a', '#5db83e']];
  vc.forEach(([c, l], i) => {
    const x = -1.6 + i * 1.05;
    add(g, box(0.9, 0.35, 0.8), T('#b07a45'), x, 1.38, 0.05);
    for (let k = 0; k < 4; k++) add(g, new THREE.SphereGeometry(0.15, 8, 6), T(c), x - 0.22 + (k % 2) * 0.44, 1.62, -0.15 + (k >> 1) * 0.32);
  });
  const s = signBoard('VEGGIE STAND', 2.8, 0.55, '#fff7e0', '#c4362a'); s.position.set(0, 3.25, 1.05); s.rotation.x = -0.3; g.add(s);
  // coin jar
  add(g, cyl(0.16, 0.16, 0.32, 10), T('#cfeaff', { opacity: 0.7 }), 1.9, 1.38, 0.5);
  add(g, cyl(0.12, 0.12, 0.12, 10), T('#ffcc33'), 1.9, 1.3, 0.5);
  return g;
}

// the big market stands on the farm: green SELL and blue BUY
export function marketStand(kind) {
  const g = new THREE.Group(), sell = kind === 'sell', col = sell ? '#3fbf4a' : '#3a8bff', dark = sell ? '#2a8a34' : '#2560c9';
  add(g, box(4.6, 0.8, 1.6), T(dark), 0, 0.4, 0);          // a low counter, so Old Pinto shows above it
  add(g, box(4.8, 0.14, 1.8), T('#fff4dc'), 0, 0.85, 0);
  // no roof: just a big sign on two poles at the back, so you can see Old Pinto behind the counter
  for (const s2 of [-1, 1]) add(g, cyl(0.1, 0.12, 4.2, 8), T('#8a5530'), s2 * 1.85, 2.1, -1.9);
  // big sign with a picture on it
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), new THREE.MeshToonMaterial({ map: canvasTex(320, 112, (c, w, h) => {
    c.fillStyle = col; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill(); c.lineWidth = 8; c.strokeStyle = '#1b2233'; c.stroke();
    c.font = '72px "Lilita One", "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#1b2233'; c.strokeText(sell ? 'SELL' : 'BUY', w / 2 + 34, h / 2 + 4); c.fillStyle = '#ffffff'; c.fillText(sell ? 'SELL' : 'BUY', w / 2 + 34, h / 2 + 4);
    c.font = '60px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; c.fillText(sell ? '🪙' : '🌱', 64, h / 2 + 4);
  }), gradientMap: T('#fff').gradientMap }));
  sg.material.map.wrapS = sg.material.map.wrapT = THREE.ClampToEdgeWrapping;
  sg.position.set(0, 3.55, -1.82); sg.rotation.x = -0.12; g.add(sg);
  add(g, box(3.6, 1.35, 0.1), T('#8a5530'), 0, 3.55, -1.92, -0.12);
  if (sell) {
    const vc = [['#ff8a26', '#5cc94a'], ['#ff4a3a', '#3f9e3a'], ['#9ee05a', '#6cc947'], ['#ffd23a', '#5db83e']];
    vc.forEach(([c], i) => { const x = -1.6 + i * 1.05; add(g, box(0.9, 0.35, 0.8), T('#b07a45'), x, 1.07, 0.05); for (let k = 0; k < 4; k++) add(g, new THREE.SphereGeometry(0.15, 8, 6), T(c), x - 0.22 + (k % 2) * 0.44, 1.31, -0.15 + (k >> 1) * 0.32); });
    add(g, cyl(0.18, 0.18, 0.34, 10), T('#cfeaff', { opacity: 0.7 }), 2.0, 1.1, 0.55); add(g, cyl(0.14, 0.14, 0.14, 10), T('#ffcc33'), 2.0, 1.01, 0.55);
  } else {
    const cols = ['#ff8a26', '#9ee05a', '#c9995a', '#f0c75a', '#ff4a3a', '#4a63ff', '#ffd23a'];
    for (let i = 0; i < 7; i++) { add(g, box(0.42, 0.56, 0.06), T(cols[i]), -1.8 + i * 0.6, 1.2, 0.35, -0.2); add(g, box(0.26, 0.16, 0.07), T('#ffffff'), -1.8 + i * 0.6, 1.25, 0.38, -0.2); }
  }
  return g;
}

export function mailbox() {
  const g = new THREE.Group();
  add(g, cyl(0.07, 0.07, 1.1, 6), T('#8a5530'), 0, 0.55, 0);
  add(g, box(0.5, 0.42, 0.75), T('#3a7bd5'), 0, 1.25, 0);
  add(g, cyl(0.25, 0.25, 0.75, 12), T('#3a7bd5'), 0, 1.46, 0, Math.PI / 2, 0, 0);
  const flag = new THREE.Group(); flag.position.set(0.27, 1.3, -0.1); g.add(flag);
  add(flag, box(0.04, 0.5, 0.04), T('#e8423a'), 0, 0.25, 0); add(flag, box(0.04, 0.18, 0.25), T('#e8423a'), 0, 0.44, 0.12);
  g.userData.flag = flag;
  return g;
}

export function farmSign(name) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) add(g, cyl(0.1, 0.12, 2.2, 6), T('#8a5530'), s * 1.5, 1.1, 0);
  const s = signBoard(name.toUpperCase(), 3.6, 1.1, '#fff0c8', '#2f6f3a'); s.position.set(0, 1.85, 0.12); g.add(s);
  add(g, box(3.8, 1.25, 0.15), T('#a8643a'), 0, 1.85, 0.02);
  g.userData.board = s;
  for (let i = 0; i < 4; i++) add(g, new THREE.SphereGeometry(0.17, 8, 6), T(['#ff6fa8', '#ffd23a', '#ffffff', '#ff8a3a'][i]), -1.2 + i * 0.8, 0.15, 0.3);
  return g;
}

export function compostBin() {
  const g = new THREE.Group();
  add(g, box(1.4, 0.9, 1.4), T('#7a9a4a'), 0, 0.45, 0);
  for (let i = -1; i <= 1; i++) add(g, box(1.45, 0.08, 1.45), T('#5f7a38'), 0, 0.2 + (i + 1) * 0.3, 0);
  add(g, box(1.2, 0.12, 1.2), T('#6a4a2a'), 0, 0.88, 0);
  add(g, new THREE.SphereGeometry(0.2, 8, 6), T('#ff8a26'), 0.2, 0.98, 0.1);
  add(g, new THREE.SphereGeometry(0.16, 8, 6), T('#9ee05a'), -0.25, 0.97, -0.15);
  return g;
}

export function trough() {
  const g = new THREE.Group();
  add(g, box(2.2, 0.5, 0.8), T('#a8643a'), 0, 0.4, 0);
  for (const s of [-1, 1]) add(g, box(0.15, 0.4, 0.8), T('#8a5530'), s * 0.95, 0.2, 0);
  const food = add(g, box(2.0, 0.12, 0.6), T('#e8c35a'), 0, 0.62, 0); food.visible = false; g.userData.food = food;
  return g;
}

export function fencePiece(len = 1.5, col = '#f4ead2') {
  const g = new THREE.Group(), m = T(col);
  for (const s of [-1, 1]) add(g, box(0.16, 0.9, 0.16), m, s * len / 2, 0.45, 0);
  add(g, box(len + 0.1, 0.12, 0.08), m, 0, 0.62, 0); add(g, box(len + 0.1, 0.12, 0.08), m, 0, 0.3, 0);
  return g;
}
// a fence along a line (in pieces), returns the group; posts every ~1.5 m
export function fenceLine(x0, z0, x1, z1, col) {
  const g = new THREE.Group(), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), a = Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = fencePiece(L / n, col); p.position.set(x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t); p.rotation.y = -a; g.add(p); }
  return g;
}

export function lampPost() {
  const g = new THREE.Group();
  add(g, cyl(0.08, 0.12, 2.4, 8), T('#3a4250'), 0, 1.2, 0);
  add(g, cyl(0.25, 0.3, 0.12, 8), T('#3a4250'), 0, 0.06, 0);
  add(g, cyl(0.2, 0.25, 0.4, 6), LAMP, 0, 2.55, 0, 0, 0, 0, false);
  add(g, new THREE.ConeGeometry(0.34, 0.3, 6), T('#3a4250'), 0, 2.9, 0);
  g.userData.light = new THREE.Vector3(0, 2.55, 0);
  return g;
}

export function bench() {
  const g = new THREE.Group(), w = T('#b07a45'), m = T('#3a4250');
  add(g, box(2.2, 0.12, 0.6), w, 0, 0.5, 0);
  add(g, box(2.2, 0.5, 0.1), w, 0, 0.85, -0.3, -0.15);
  for (const s of [-1, 1]) add(g, box(0.12, 0.5, 0.6), m, s * 0.95, 0.25, 0);
  return g;
}

export function flowerPot() {
  const g = new THREE.Group();
  add(g, cyl(0.32, 0.24, 0.45, 10), T('#c9643a'), 0, 0.22, 0);
  add(g, cyl(0.28, 0.28, 0.05, 10), T('#5a3a22'), 0, 0.44, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(g, new THREE.SphereGeometry(0.11, 8, 6), T(['#ff6fa8', '#ffd23a', '#b98cff', '#ffffff', '#ff8a3a'][i]), Math.sin(a) * 0.15, 0.62 + (i % 2) * 0.08, Math.cos(a) * 0.15); }
  add(g, new THREE.SphereGeometry(0.16, 8, 6), T('#5cae4a'), 0, 0.5, 0);
  return g;
}

export function stoneTile() {
  const g = new THREE.Group();
  add(g, cyl(0.68, 0.7, 0.08, 7), T('#c9c4b8'), 0, 0.04, 0, 0, 0.3, 0, false);
  return g;
}

export function beanStatue() {
  const g = new THREE.Group();
  add(g, box(1.2, 0.6, 1.2), T('#cfc8b8'), 0, 0.3, 0);
  const b = add(g, new THREE.CapsuleGeometry(0.4, 0.6, 6, 14), T('#ffcc33', { emissive: '#7a5200', ei: 0.3 }), 0, 1.4, 0, 0.2, 0, 0.2);
  b.scale.z = 0.85;
  return g;
}

export function fountain() {
  const g = new THREE.Group();
  add(g, cyl(3.1, 3.3, 0.7, 24), T('#d8d2c4'), 0, 0.35, 0);
  add(g, cyl(2.75, 2.75, 0.1, 24), new THREE.MeshBasicMaterial({ color: '#5bc0eb' }), 0, 0.62, 0);
  add(g, cyl(0.45, 0.6, 1.6, 12), T('#d8d2c4'), 0, 1.0, 0);
  add(g, cyl(1.3, 1.1, 0.3, 16), T('#d8d2c4'), 0, 1.85, 0);
  add(g, cyl(1.1, 1.1, 0.05, 16), new THREE.MeshBasicMaterial({ color: '#7fd3f5' }), 0, 2.0, 0);
  // a bean statue on top, of course
  const b = add(g, new THREE.CapsuleGeometry(0.35, 0.5, 6, 14), T('#9fd0c9'), 0, 2.6, 0, 0.15);
  b.scale.z = 0.85;
  return g;
}

export function requestBoard() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) add(g, cyl(0.09, 0.1, 2.3, 6), T('#8a5530'), s * 1.1, 1.15, 0);
  add(g, box(2.5, 1.5, 0.12), T('#c98a52'), 0, 1.6, 0);
  const notes = ['#fff7e0', '#ffe3a8', '#d8f0ff'];
  for (let i = 0; i < 3; i++) add(g, box(0.6, 0.75, 0.04), T(notes[i]), -0.75 + i * 0.75, 1.6, 0.08, 0, 0, (i - 1) * 0.08);
  const s = signBoard('REQUESTS', 2.2, 0.45); s.position.set(0, 2.6, 0.08); g.add(s);
  return g;
}

export function hammock() {
  const g = new THREE.Group();
  const c = add(g, new THREE.CylinderGeometry(0.6, 0.6, 3.2, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), T('#e8523a', { double: true }), 0, 1.25, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) add(g, cyl(0.02, 0.02, 1.2, 4), T('#ddd'), s * 1.9, 1.5, 0, 0, 0, s * 0.8);
  return g;
}

export function stall(col = '#b46bff') {
  const g = new THREE.Group();
  add(g, box(2.6, 1.0, 1.2), T('#b07a45'), 0, 0.5, 0);
  for (const s of [-1, 1]) add(g, cyl(0.07, 0.07, 1.6, 6), T('#8a5530'), s * 1.2, 1.8, -0.4);
  const aw = new THREE.Group(); aw.position.set(0, 2.65, 0.05); g.add(aw);
  for (let i = 0; i < 5; i++) add(aw, box(0.56, 0.07, 1.6), T(i % 2 ? '#ffffff' : col), -1.12 + i * 0.56, 0, 0, 0.25);
  for (let i = 0; i < 4; i++) add(g, box(0.34, 0.45, 0.06), T(col), -0.9 + i * 0.6, 1.25, 0.3, -0.25);
  return g;
}

export function gateModel(kind) {
  // two stone posts with a wooden gate; kind 'bridge' is a plank bridge instead
  const g = new THREE.Group();
  if (kind === 'bridge') {
    const deck = new THREE.Group(); g.add(deck); g.userData.deck = deck;
    for (let i = 0; i < 7; i++) add(deck, box(1.0, 0.16, 4.6), T(i % 2 ? '#b07a45' : '#a06a3a'), -3 + i * 1.0, 0.27, 0);
    for (const s of [-1, 1]) { add(g, box(7.4, 0.12, 0.12), T('#8a5530'), 0, 0.95, s * 2.3); for (let i = 0; i < 4; i++) add(g, box(0.14, 0.9, 0.14), T('#8a5530'), -3.3 + i * 2.2, 0.55, s * 2.3); }
    return g;
  }
  for (const s of [-1, 1]) { add(g, box(0.8, 2.4, 0.8), T('#b8b0a2'), s * 3.4, 1.2, 0); add(g, new THREE.ConeGeometry(0.6, 0.6, 4), T('#8a8070'), s * 3.4, 2.7, 0, 0, Math.PI / 4); }
  const doors = [];
  for (const s of [-1, 1]) {
    const d = new THREE.Group(); d.position.set(s * 3.0, 0, 0); g.add(d);
    for (let i = 0; i < 4; i++) add(d, box(0.14, 1.6, 0.1), T('#a8643a'), -s * (0.3 + i * 0.75), 0.9, 0);
    add(d, box(3.0, 0.16, 0.12), T('#8a5530'), -s * 1.5, 1.4, 0.03); add(d, box(3.0, 0.16, 0.12), T('#8a5530'), -s * 1.5, 0.5, 0.03);
    d.userData.s = s; doors.push(d);
  }
  const lock = add(g, new THREE.BoxGeometry(0.4, 0.4, 0.2), T('#ffcc33'), 0, 1.0, 0.15); g.userData.lock = lock;
  g.userData.doors = doors;
  return g;
}

// ---------- scenery geometry for instancing (vertex coloured, one draw call per kind) ----------
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
export function treeGeo(kind) {
  const P = [];
  const trunk = c => P.push(tint(place(cyl(0.22, 0.32, 2.0, 7), 0, 1.0, 0), c));
  switch (kind) {
    case 'round': trunk('#8a5a34'); P.push(tint(place(ico(1.6), 0, 3.0, 0), '#5cb84a'), tint(place(ico(1.2), 0.9, 2.5, 0.4), '#6cc957'), tint(place(ico(1.15), -0.8, 2.6, -0.3), '#53a842')); break;
    case 'pine': trunk('#7a4a2c'); P.push(tint(place(new THREE.ConeGeometry(1.7, 2.2, 8), 0, 2.6, 0), '#3f9a5a'), tint(place(new THREE.ConeGeometry(1.3, 1.9, 8), 0, 3.6, 0), '#4aab66'), tint(place(new THREE.ConeGeometry(0.85, 1.5, 8), 0, 4.5, 0), '#57bb72')); break;
    case 'fruit': trunk('#8a5a34'); P.push(tint(place(ico(1.5), 0, 2.9, 0), '#64c050'), ...[[0.8, 3.2, 1.1], [-0.9, 2.7, 1.0], [0.2, 2.3, 1.35], [1.2, 2.5, 0.2]].map(([x, y, z]) => tint(place(ico(0.18, 0), x, y, z), '#ff4a3a'))); break;
    case 'bush': P.push(tint(place(ico(0.9), 0, 0.6, 0), '#56b046'), tint(place(ico(0.7), 0.6, 0.5, 0.2), '#63c04f'), tint(place(ico(0.65), -0.6, 0.45, -0.1), '#4ea03f')); break;
    case 'mushroomTree': P.push(tint(place(cyl(0.35, 0.5, 3.0, 9), 0, 1.5, 0), '#f2e8d6'), tint(place(new THREE.SphereGeometry(2.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 2.9, 0, 0, 0, 0, 1, 0.75, 1), '#d94a5a'), ...[[0.8, 3.9, 0.9], [-1.0, 3.6, 0.6], [0.2, 4.3, -0.4], [1.2, 3.3, -0.8]].map(([x, y, z]) => tint(place(ico(0.25, 0), x, y, z), '#fff4e8'))); break;
    case 'glowShroom': P.push(tint(place(cyl(0.12, 0.16, 0.8, 7), 0, 0.4, 0), '#e8f6ff'), tint(place(new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.75, 0, 0, 0, 0, 1, 0.7, 1), '#4ad8ff')); break;
    case 'crystalTree': P.push(tint(place(cyl(0.18, 0.3, 1.8, 6), 0, 0.9, 0), '#7a8aa8'), tint(place(new THREE.OctahedronGeometry(1.4), 0, 3.0, 0, 0, 0.4, 0, 0.8, 1.5, 0.8), '#bfe8ff'), tint(place(new THREE.OctahedronGeometry(0.7), 0.9, 2.2, 0.2, 0, 0, 0.5, 0.7, 1.3, 0.7), '#d8c8ff')); break;
    case 'snowPine': trunk('#6a4a2c'); P.push(tint(place(new THREE.ConeGeometry(1.7, 2.2, 8), 0, 2.6, 0), '#3f8a6a'), tint(place(new THREE.ConeGeometry(1.3, 1.9, 8), 0, 3.6, 0), '#f4f8ff'), tint(place(new THREE.ConeGeometry(0.85, 1.5, 8), 0, 4.5, 0), '#ffffff')); break;
    case 'candy': P.push(tint(place(cyl(0.18, 0.25, 2.2, 8), 0, 1.1, 0), '#fff0f6'), tint(place(ico(1.4), 0, 3.0, 0), '#ff8ac8'), tint(place(ico(0.9), 0.9, 2.7, 0.3), '#9be0ff'), tint(place(ico(0.85), -0.9, 2.6, -0.2), '#fff07a')); break;
    case 'magic': trunk('#5a4a6a'); P.push(tint(place(ico(1.7), 0, 3.2, 0), '#3fbfa8'), tint(place(ico(1.2), 1.0, 2.7, 0.3), '#5ad8c0'), tint(place(ico(1.1), -0.9, 2.8, -0.3), '#7a6aff')); break;
    case 'autumn': trunk('#7a4a2c'); P.push(tint(place(ico(1.6), 0, 3.0, 0), '#ff9a3a'), tint(place(ico(1.2), 0.9, 2.5, 0.4), '#ffc23a'), tint(place(ico(1.15), -0.8, 2.6, -0.3), '#e8642a')); break;
    case 'rock': P.push(tint(place(ico(0.8, 0), 0, 0.3, 0, 0, 0, 0, 1.2, 0.7, 1), '#b8b2a6'), tint(place(ico(0.5, 0), 0.7, 0.2, 0.3, 0, 0, 0, 1, 0.8, 1), '#a8a296')); break;
    case 'crystal': P.push(tint(place(new THREE.OctahedronGeometry(0.5), 0, 0.6, 0, 0, 0, 0, 0.6, 1.5, 0.6), '#9fe8ff'), tint(place(new THREE.OctahedronGeometry(0.35), 0.4, 0.4, 0.1, 0, 0, 0.5, 0.6, 1.3, 0.6), '#c8b0ff'), tint(place(new THREE.OctahedronGeometry(0.3), -0.35, 0.35, 0.15, 0, 0, -0.5, 0.6, 1.2, 0.6), '#bff8ff')); break;
    case 'pumpkin': P.push(tint(place(new THREE.SphereGeometry(0.55, 12, 8), 0, 0.42, 0, 0, 0, 0, 1.2, 0.85, 1.2), '#ff8a1a'), tint(place(cyl(0.06, 0.08, 0.25, 6), 0, 0.95, 0), '#5a7a2a')); break;
    case 'hay': P.push(tint(place(cyl(0.8, 0.8, 1.2, 12), 0, 0.8, 0, Math.PI / 2), '#f0c75a'), tint(place(cyl(0.82, 0.82, 0.1, 12), 0, 0.8, 0.35, Math.PI / 2), '#d8a83a')); break;
    case 'stump': P.push(tint(place(cyl(0.45, 0.55, 0.5, 9), 0, 0.25, 0), '#9a6a3e'), tint(place(cyl(0.42, 0.42, 0.05, 9), 0, 0.51, 0), '#e8c896')); break;
  }
  return merge(P);
}
export function grassGeo() {
  const P = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry(0.07, 0.45, 3); place(g, (i - 1) * 0.08, 0.2, 0, 0, i * 0.9, (i - 1) * 0.35); P.push(tint(g, i === 1 ? '#8fdc62' : '#6fc24a')); }
  return merge(P);
}
export function flowerGeo() {
  const P = [tint(place(cyl(0.015, 0.015, 0.35, 4), 0, 0.17, 0), '#4f9e3a')];
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P.push(tint(place(new THREE.SphereGeometry(0.06, 6, 4), Math.sin(a) * 0.07, 0.36, Math.cos(a) * 0.07, 0, 0, 0, 1, 0.5, 1), '#ffffff')); }
  P.push(tint(place(new THREE.SphereGeometry(0.045, 6, 4), 0, 0.38, 0), '#ffe680'));
  return merge(P);
}
export function mushroomGeo() {
  return merge([tint(place(cyl(0.05, 0.07, 0.22, 6), 0, 0.11, 0), '#f6ecdc'), tint(place(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.2, 0, 0, 0, 0, 1, 0.75, 1), '#e84a4a'), tint(place(ico(0.035, 0), 0.06, 0.3, 0.05), '#ffffff'), tint(place(ico(0.03, 0), -0.07, 0.28, -0.03), '#ffffff')]);
}

// ---------- Bean City ----------
// a low shop counter with things on display (Old Pinto stands behind it at the clothes shop)
export function shopCounter(col, kind = 'clothes') {
  const g = new THREE.Group();
  add(g, box(4.4, 0.8, 1.4), T(col), 0, 0.4, 0);
  add(g, box(4.6, 0.14, 1.6), T('#fff4dc'), 0, 0.85, 0);
  for (let i = 0; i < 9; i++) add(g, box(0.06, 0.7, 0.04), T('#ffffff'), -2 + i * 0.5, 0.4, 0.71);
  if (kind === 'clothes') {
    // little hat stands and a stack of folded shirts
    const hats = [['#f0cf6e', 'straw'], ['#24242e', 'top'], ['#b46bff', 'party'], ['#ffcc33', 'crown']];
    hats.forEach(([c, h], i) => {
      const x = -1.7 + i * 0.85; add(g, cyl(0.03, 0.03, 0.4, 6), T('#8a5530'), x, 1.1, 0.1); add(g, new THREE.SphereGeometry(0.16, 10, 8), T('#f6e8d8'), x, 1.38, 0.1);
      if (h === 'straw') { add(g, cyl(0.3, 0.32, 0.03, 16), T(c), x, 1.5, 0.1); add(g, new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), T(c), x, 1.5, 0.1); }
      if (h === 'top') { add(g, cyl(0.24, 0.24, 0.03, 14), T(c), x, 1.5, 0.1); add(g, cyl(0.14, 0.14, 0.3, 12), T(c), x, 1.65, 0.1); add(g, cyl(0.145, 0.145, 0.06, 12), T('#d43a6a'), x, 1.55, 0.1); }
      if (h === 'party') { add(g, new THREE.ConeGeometry(0.13, 0.36, 12), T(c), x, 1.68, 0.1); add(g, new THREE.SphereGeometry(0.04, 6, 6), T('#ffd23a'), x, 1.87, 0.1); }
      if (h === 'crown') { add(g, cyl(0.15, 0.14, 0.12, 12, 1), T(c, { emissive: '#7a5200', ei: 0.35 }), x, 1.55, 0.1); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; add(g, new THREE.ConeGeometry(0.035, 0.1, 5), T(c), x + Math.sin(a) * 0.14, 1.65, 0.1 + Math.cos(a) * 0.14); } }
    });
    ['#3a7bd5', '#e8523a', '#5cbf4a'].forEach((c, i) => add(g, box(0.5, 0.09, 0.4), T(c), 1.75, 0.97 + i * 0.09, 0.2, 0, 0.1 * i));
  }
  return g;
}
// the clothes shop: a pink house with big shop windows (bean mannequins wearing outfits)
export function clothesShop() {
  const g = house({ w: 10, d: 7, h: 3.8, wall: '#ffc8e0', roof: '#9b5ad8', trim: '#ffffff', roofTrim: '#ffe08a', windows: 0, door: '#9b3ad8', sign: 'BEAN STYLE', signBg: '#fff0f8', signFg: '#9b3ad8', base: '#c9a0b8', awning: '#e86ab0' });
  for (const s of [-1, 1]) {
    add(g, box(2.8, 2.0, 0.12), T('#ffffff'), s * 3.0, 1.45, 3.53);
    add(g, box(2.5, 1.75, 0.14), WINDOW, s * 3.0, 1.45, 3.55);
    // a mannequin bean in each window
    const b = add(g, new THREE.CapsuleGeometry(0.32, 0.45, 6, 12), T(s < 0 ? '#ffd23a' : '#8ad8ff'), s * 3.0, 1.25, 3.2); b.scale.z = 0.8;
    if (s < 0) { add(g, cyl(0.42, 0.42, 0.03, 16), T('#24242e'), s * 3.0, 1.85, 3.2); add(g, cyl(0.24, 0.24, 0.36, 14), T('#24242e'), s * 3.0, 2.03, 3.2); }
    else { add(g, new THREE.ConeGeometry(0.22, 0.5, 12), T('#ff6fb5'), s * 3.0, 2.05, 3.2); }
  }
  return g;
}
// the blacksmith: a stone workshop with a glowing forge, an anvil and a rack of pickaxes
export function forge() {
  const g = house({ w: 10, d: 7, h: 3.4, wall: '#9aa0aa', roof: '#4a4f5a', trim: '#d8d2c4', roofTrim: '#ffb04a', windows: 1, doorX: -2.6, door: '#5a4030', sign: 'BLACKSMITH', signBg: '#2b2a36', signFg: '#ffb04a', base: '#6a6e78', chimney: true });
  // stone blocks on the walls
  for (let i = 0; i < 10; i++) add(g, box(0.9, 0.4, 0.08), T(i % 2 ? '#8a909a' : '#b0b6c0'), -4.2 + (i % 5) * 2.1 + (i > 4 ? 1 : 0), 0.7 + (i > 4 ? 1.6 : 0), 3.53);
  // the forge: a stone hearth with hot coals
  add(g, box(2.0, 1.0, 1.4), T('#6a6e78'), 2.6, 0.5, 4.2);
  const coals = add(g, box(1.6, 0.12, 1.0), T('#ff7a1a', { emissive: '#ff5a00', ei: 1.2 }), 2.6, 1.02, 4.2); g.userData.coals = coals;
  add(g, box(2.2, 0.5, 1.6), T('#4a4f5a'), 2.6, 2.6, 4.1);
  add(g, box(1.0, 1.2, 0.8), T('#4a4f5a'), 2.6, 1.95, 3.8);
  // the anvil
  add(g, box(0.5, 0.5, 0.4), T('#3a3e48'), -0.6, 0.25, 5.1);
  add(g, box(1.1, 0.25, 0.45), T('#4a4f5a'), -0.6, 0.62, 5.1);
  add(g, new THREE.ConeGeometry(0.2, 0.45, 8), T('#4a4f5a'), -1.35, 0.62, 5.1, 0, 0, Math.PI / 2);
  // a rack of pickaxes
  add(g, box(2.2, 0.12, 0.2), T('#8a5530'), -3.6, 1.9, 3.75);
  ['#b07a45', '#9a968e', '#d8dde4', '#ffcc33'].forEach((c, i) => {
    const x = -4.4 + i * 0.55; add(g, cyl(0.03, 0.03, 1.2, 6), T('#8a5530'), x, 1.3, 3.8);
    add(g, box(0.5, 0.09, 0.08), T(c), x, 1.88, 3.86, 0, 0, 0.12);
  });
  // a water barrel
  add(g, cyl(0.4, 0.4, 0.9, 12), T('#a8643a'), 4.4, 0.45, 4.6); add(g, cyl(0.36, 0.36, 0.05, 12), new THREE.MeshBasicMaterial({ color: '#5bc0eb' }), 4.4, 0.88, 4.6);
  return g;
}
// the city hall with a clock tower and a flag
export function cityHall() {
  const g = house({ w: 11, d: 7, h: 4.2, wall: '#f4ead2', roof: '#3a6bb0', trim: '#ffffff', roofTrim: '#ffe08a', windows: 2, door: '#3a6bb0', doorW: 1.6, sign: 'CITY HALL', signBg: '#ffffff', signFg: '#3a6bb0', base: '#a89a88', flowerbox: true });
  add(g, box(2.6, 4.0, 2.6), T('#f4ead2'), 0, 6.0, -0.6);
  add(g, new THREE.ConeGeometry(2.1, 2.0, 4), T('#3a6bb0'), 0, 9.0, -0.6, 0, Math.PI / 4);
  add(g, cyl(0.9, 0.9, 0.1, 24), T('#ffffff'), 0, 6.6, 0.76, Math.PI / 2);
  add(g, box(0.08, 0.6, 0.05), T('#1b2233'), 0, 6.78, 0.83); add(g, box(0.45, 0.08, 0.05), T('#1b2233'), 0.18, 6.6, 0.83);
  add(g, cyl(0.04, 0.04, 2.0, 6), T('#cfc8b8'), 0, 10.6, -0.6);
  const flag = add(g, box(1.0, 0.6, 0.04), T('#5cbf4a'), 0.5, 11.2, -0.6); g.userData.flag = flag;
  for (const s of [-1, 1]) add(g, cyl(0.2, 0.22, 3.6, 10), T('#ffffff'), s * 1.3, 1.8, 3.9);
  add(g, box(3.6, 0.3, 1.2), T('#3a6bb0'), 0, 3.7, 3.9);
  return g;
}
// a little park table with an umbrella
export function cafeTable(col = '#e8743a') {
  const g = new THREE.Group();
  add(g, cyl(0.7, 0.7, 0.08, 14), T('#ffffff'), 0, 0.8, 0); add(g, cyl(0.06, 0.06, 0.8, 6), T('#3a4250'), 0, 0.4, 0);
  add(g, new THREE.ConeGeometry(1.3, 0.6, 8), T(col), 0, 2.3, 0); add(g, cyl(0.03, 0.03, 1.6, 4), T('#dddddd'), 0, 1.5, 0);
  for (const s of [-1, 1]) { add(g, cyl(0.22, 0.22, 0.06, 10), T(col), s * 0.95, 0.5, 0); add(g, cyl(0.04, 0.04, 0.5, 5), T('#3a4250'), s * 0.95, 0.25, 0); }
  return g;
}
// a big wooden arch with a sign over a road
export function archSign(text, w = 7, bg = '#fff0c8', fg = '#2f6f3a', post = '#8a5530') {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { add(g, cyl(0.16, 0.2, 4.2, 8), T(post), s * w / 2, 2.1, 0); add(g, new THREE.SphereGeometry(0.24, 8, 6), T(post), s * w / 2, 4.3, 0); }
  add(g, box(w + 0.4, 0.22, 0.22), T(post), 0, 3.9, 0);
  const sg = signBoard(text, Math.min(w - 0.6, 4.6), 0.9, bg, fg); sg.position.set(0, 3.25, 0.13); g.add(sg);
  add(g, box(Math.min(w - 0.4, 4.8), 1.05, 0.1), T(post), 0, 3.25, 0.06);
  return g;
}

// ---------- the mine ----------
// a rocky hill with a timbered tunnel and rails going in
export function caveMouth() {
  const g = new THREE.Group(), rock = ['#8f877a', '#a39a8c', '#7d7568'];
  [[0, 2.6, -1.5, 5.2], [-4.8, 1.8, -0.6, 3.4], [4.6, 2.0, -0.8, 3.6], [-2.6, 4.6, -2.2, 3.4], [2.8, 4.8, -2.0, 3.2], [0, 6.4, -3.0, 3.6], [-7.4, 1.2, 0.2, 2.4], [7.2, 1.3, 0.2, 2.5]]
    .forEach(([x, y, z, r], i) => add(g, new THREE.DodecahedronGeometry(r, 0), T(rock[i % 3]), x, y, z, i * 0.7, i * 1.3, 0).scale.set(1.15, 0.85, 1));
  add(g, new THREE.CircleGeometry(1.6, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#15121a' }), 0, 0.02, 1.95, 0, 0, 0, false).scale.y = 1.45;
  add(g, box(3.2, 0.02, 2.0), new THREE.MeshBasicMaterial({ color: '#15121a' }), 0, 0.03, 1.0, 0, 0, 0, false);
  const wood = T('#8a5a34');
  for (const s of [-1, 1]) add(g, box(0.35, 2.6, 0.35), wood, s * 1.75, 1.3, 2.05);
  add(g, box(4.2, 0.4, 0.4), wood, 0, 2.7, 2.05);
  const sg = signBoard('MINE', 1.6, 0.5, '#f0e4c8', '#5a3a1a'); sg.position.set(0, 3.25, 2.1); g.add(sg);
  add(g, cyl(0.06, 0.06, 0.4, 6), T('#3a4250'), 1.5, 2.3, 2.3);
  add(g, cyl(0.14, 0.16, 0.3, 6), LAMP, 1.5, 2.0, 2.3, 0, 0, 0, false);
  return g;
}
// rails with wooden sleepers from (0,0,0) towards -z, `len` metres long
export function rails(len) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) add(g, box(0.08, 0.08, len), T('#7a8290'), s * 0.45, 0.1, -len / 2);
  for (let i = 0; i < len / 0.8; i++) add(g, box(1.3, 0.08, 0.26), T('#7a5232'), 0, 0.04, -0.4 - i * 0.8, 0, 0, 0, false);
  return g;
}
export function mineCart(ore = '#ffcc33') {
  const g = new THREE.Group();
  add(g, box(1.1, 0.6, 1.5), T('#6a6e78'), 0, 0.6, 0);
  add(g, box(1.2, 0.08, 1.6), T('#8a909a'), 0, 0.92, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, cyl(0.18, 0.18, 0.1, 10), T('#3a3e48'), sx * 0.5, 0.22, sz * 0.5, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) add(g, new THREE.DodecahedronGeometry(0.22, 0), T(i % 2 ? ore : '#9a958c'), -0.3 + (i % 3) * 0.3, 1.0 + (i > 2 ? 0.12 : 0), -0.3 + (i % 2) * 0.5);
  return g;
}
export function crate() {
  const g = new THREE.Group();
  add(g, box(0.9, 0.9, 0.9), T('#b07a45'), 0, 0.45, 0);
  for (const s of [-1, 1]) add(g, box(0.95, 0.12, 0.95), T('#8a5530'), 0, 0.45 + s * 0.38, 0);
  return g;
}

// ---------- your house: 5 levels, each one bigger (upgrade it at the mailbox) ----------
const HOUSES = [
  null,
  { w: 7, d: 5.5, h: 2.9, wall: '#f4e2c0', roof: '#c9643a', roofH: 1.9, windows: 2, chimney: true, door: '#8a5530', base: '#a89584', flowerbox: true },
  { w: 10, d: 7, h: 3.4, wall: '#fff0d2', roof: '#d9453a', roofH: 2.4, door: '#8a5530', windows: 3, chimney: true, porch: true, flowerbox: true, base: '#a89584', beams: true },
  { w: 11, d: 8, h: 5.8, floors: 2, wall: '#fff6e0', roof: '#3a7bd5', roofH: 2.6, door: '#2f5fae', windows: 3, chimney: true, porch: true, flowerbox: true, base: '#9a8a78', beams: true },
  { w: 12.5, d: 8.5, h: 6.0, floors: 2, wall: '#ffe8f0', roof: '#7a4ac8', roofH: 2.8, door: '#6a3aa8', windows: 4, chimney: true, porch: true, flowerbox: true, towers: 1, base: '#9a8a98' },
  { w: 13, d: 9, h: 8.4, floors: 3, wall: '#fffaf0', roof: '#2f8a5a', roofTrim: '#ffcc33', trim: '#ffe08a', roofH: 3.2, door: '#c9962a', windows: 4, chimney: true, porch: true, flowerbox: true, towers: 2, gold: true, base: '#c9b48a' }
];
export const HOUSE_DIMS = HOUSES.map(o => o && { w: o.w, d: o.d, h: o.h + o.roofH });
export function farmHouse(lvl) {
  const o = HOUSES[Math.max(1, Math.min(5, lvl || 1))], fl = o.floors || 1, fh = o.h / fl;
  const g = house({ ...o, windows: fl > 1 ? 0 : o.windows, porchH: fh * 1.05 });
  const trim = T(o.trim || '#fff4dc');
  if (fl > 1) {
    // a row of windows on every floor, and a band between the floors
    for (let f = 0; f < fl; f++) for (let i = 0; i < o.windows; i++) {
      const x = (-o.w / 2 + (i + 0.5) * o.w / o.windows) * 0.92, y = fh * f + fh * 0.58;
      if (f === 0 && Math.abs(x) < 1.3) continue;
      add(g, box(1.0, 1.1, 0.12), trim, x, y, o.d / 2 + 0.03);
      add(g, box(0.8, 0.9, 0.14), WINDOW, x, y, o.d / 2 + 0.05);
      add(g, box(0.06, 0.9, 0.16), trim, x, y, o.d / 2 + 0.06);
      add(g, box(0.8, 0.06, 0.16), trim, x, y, o.d / 2 + 0.06);
      if (o.flowerbox && f > 0) { add(g, box(1.1, 0.22, 0.3), T('#a8643a'), x, y - 0.62, o.d / 2 + 0.2); for (let k = -1; k <= 1; k++) add(g, new THREE.SphereGeometry(0.11, 8, 6), T(['#ff6fa8', '#ffd23a', '#ff8a3a'][k + 1]), x + k * 0.32, y - 0.44, o.d / 2 + 0.22); }
    }
    for (let f = 1; f < fl; f++) add(g, box(o.w + 0.12, 0.2, o.d + 0.12), trim, 0, fh * f, 0);
    for (const s of [-1, 1]) for (let f = 1; f < fl; f++) add(g, box(0.12, 0.8, 0.8), WINDOW, s * (o.w / 2 + 0.03), fh * f + fh * 0.55, 0);
  }
  if (o.beams) for (const x of [-o.w / 2 + 0.1, o.w / 2 - 0.1]) add(g, box(0.25, o.h, 0.25), T('#9a6a3e'), x, o.h / 2, o.d / 2 + 0.02);
  // towers with pointy roofs on the front corners
  if (o.towers) for (const s of o.towers === 2 ? [-1, 1] : [1]) {
    const tx = s * (o.w / 2 - 0.4), tz = o.d / 2 - 0.9, th = o.h + 1.2;
    add(g, cyl(1.15, 1.25, th, 14), T(o.wall), tx, th / 2, tz);
    add(g, cyl(1.3, 1.3, 0.25, 14), trim, tx, th, tz);
    add(g, new THREE.ConeGeometry(1.45, 2.6, 14), T(o.roof), tx, th + 1.4, tz);
    add(g, new THREE.SphereGeometry(0.16, 10, 8), T(o.gold ? '#ffcc33' : '#fff4dc', o.gold ? { emissive: '#8a6a00', ei: 0.4 } : {}), tx, th + 2.8, tz);
    for (let f = 0; f < Math.max(1, fl); f++) { add(g, box(0.6, 0.8, 0.12), WINDOW, tx, fh * f + fh * 0.6, tz + 1.2); }
  }
  if (o.gold) {
    // a golden bean on the roof and golden lamps by the door
    const bean = add(g, new THREE.CapsuleGeometry(0.4, 0.5, 6, 12), T('#ffcc33', { emissive: '#8a6a00', ei: 0.45 }), 0, o.h + o.roofH + 0.55, 0);
    bean.rotation.z = 0.25;
    for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.18, 10, 8), T('#fff2a8', { emissive: '#ffcc33', ei: 0.8 }), s * 1.1, 2.1, o.d / 2 + 0.2);
  }
  return g;
}
