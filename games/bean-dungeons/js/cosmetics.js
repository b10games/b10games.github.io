// The wardrobe's things: hats, things for your back, skins (patterns painted on your bean) and weapon skins.
// Bought with coins (a few are rewards for your bean level). They only change how you look: armor you hide
// still protects you, and a hat simply covers your helmet. Your party sees everything you wear.
import { THREE, T, G, merge, place, tint, clamp, TAU, fxLayer, rng, toonGradient } from './engine.js';
import { beanGeometry } from './bean.js';
import { dressBean, looksOf, unpackArmor, objThumb } from './armor.js';
import { WEAPONS } from './weapons.js';

// ---------- the catalogue: a price in coins, or lvl = a reward for reaching that bean level ----------
export const COS = {
  hat: [
    { id: 'party', name: 'Party Hat', price: 250 }, { id: 'beanie', name: 'Beanie', price: 400 }, { id: 'flower', name: 'Flower Crown', price: 700 },
    { id: 'cap', name: 'Propeller Cap', price: 900 }, { id: 'chef', name: 'Chef Hat', price: 1100 }, { id: 'cone', name: 'Traffic Cone', price: 1200 },
    { id: 'cowboy', name: 'Cowboy Hat', price: 1500 }, { id: 'bunny', name: 'Bunny Ears', price: 1800 }, { id: 'pirate', name: 'Pirate Hat', price: 2400 },
    { id: 'wizard', name: 'Wizard Hat', price: 3000 }, { id: 'tophat', name: 'Top Hat', price: 3800 }, { id: 'halo', name: 'Halo', lvl: 10 },
    { id: 'horns', name: 'Devil Horns', lvl: 20 }, { id: 'crown', name: 'Royal Crown', price: 9000 },
    { id: 'starcrown', name: 'Star Crown', story: 1 }
  ],
  back: [
    { id: 'backpack', name: 'Backpack', price: 600 }, { id: 'cape', name: 'Hero Cape', price: 900 }, { id: 'shell', name: 'Turtle Shell', price: 1600 },
    { id: 'bat', name: 'Bat Wings', price: 2600 }, { id: 'angel', name: 'Angel Wings', price: 4200 }, { id: 'jet', name: 'Jetpack', price: 5500 },
    { id: 'royal', name: 'Royal Cape', lvl: 15 }, { id: 'dragon', name: 'Dragon Wings', price: 12000 }
  ],
  pat: [
    { id: 'spots', name: 'Spots', price: 300 }, { id: 'stripes', name: 'Stripes', price: 300 }, { id: 'hearts', name: 'Hearts', price: 600 },
    { id: 'checker', name: 'Checkers', price: 800 }, { id: 'stars', name: 'Stars', price: 900 }, { id: 'camo', name: 'Camo', price: 1100 },
    { id: 'zebra', name: 'Zebra', price: 1300 }, { id: 'pixel', name: 'Pixels', price: 1600 }, { id: 'lava', name: 'Lava Rock', price: 3200 },
    { id: 'galaxy', name: 'Galaxy', price: 5000 }, { id: 'rainbow', name: 'Rainbow', lvl: 25 }, { id: 'goldskin', name: 'Solid Gold', price: 15000 }
  ],
  wsk: [
    { id: 'candy', name: 'Candy', price: 2000 }, { id: 'frost', name: 'Frost', price: 3000 }, { id: 'shadow', name: 'Shadow', price: 3500 },
    { id: 'magma', name: 'Magma', price: 4000 }, { id: 'gold', name: 'Golden', price: 6000 }, { id: 'diamond', name: 'Diamond', lvl: 30 },
    { id: 'prism', name: 'Prism', price: 12000 }
  ]
};
export const COS_TABS = [['hat', 'Hats'], ['back', 'Back'], ['pat', 'Skins'], ['wsk', 'Weapon'], ['col', 'Color']];
const SHORT = { hat: 'h', back: 'b', pat: 'p', wsk: 'w' };
export const cosKey = k => SHORT[k];
export const cosItem = (kind, id) => (COS[kind] || []).find(c => c.id === id) || null;
// the wardrobe rewards for bean levels: [{ lvl, kind, it }], lowest level first
export const LEVEL_REWARDS = Object.entries(COS).flatMap(([kind, list]) => list.filter(it => it.lvl).map(it => ({ lvl: it.lvl, kind, it }))).sort((a, b) => a.lvl - b.lvl);
export const KIND_NAME = { hat: 'hat', back: 'back item', pat: 'skin', wsk: 'weapon skin' };
// what you wear, as saved and sent to your party: { h: hat, b: back, p: skin, w: weapon skin, x: 1 = armor hidden }
export function cleanCos(c) {
  const o = { h: '', b: '', p: '', w: '', x: 0 };
  if (!c || typeof c !== 'object') return o;
  for (const k in SHORT) { const v = typeof c[SHORT[k]] === 'string' ? c[SHORT[k]] : ''; if (cosItem(k, v)) o[SHORT[k]] = v; }
  o.x = c.x ? 1 : 0; return o;
}
// armor + wardrobe on a bean: hidden armor isn't drawn, a hat covers the helmet
export function dressAll(bean, arm, cos) {
  const c = cleanCos(cos), looks = c.x ? null : looksOf(Array.isArray(arm) && arm.some(a => a && a.set) ? arm : unpackArmor(arm));
  if (looks && c.h) looks[0] = null;
  dressBean(bean, looks); dressCos(bean, c);
}

// ---------- building the models ----------
const MT = () => T('#ffffff', { vc: true }), MC = () => T('#ffffff', { vc: true, double: true }), MG = () => G('#ffffff', { vc: true });
const C = (geo, col) => tint(geo, col);
const shade = (c, k) => { const a = new THREE.Color(c); return '#' + (k < 0 ? a.lerp(new THREE.Color(0), -k) : a.lerp(new THREE.Color(1, 1, 1), k)).getHexString(); };
// vertex colours from the position, one colour per triangle (stripes and patches stay crisp like the toon shading)
function paint(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i + 2 < n; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    c.set(fn(x, y, z)); for (let k = 0; k < 3; k++) { a[(i + k) * 3] = c.r; a[(i + k) * 3 + 1] = c.g; a[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const S = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
const dome = (r, w = 24, h = 10) => new THREE.SphereGeometry(r, w, h, 0, TAU, 0, Math.PI / 2);
const cyl = (r0, r1, h, n = 20, open = false, t0, tl) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open, t0, tl);
// a model: lit parts, two-sided cloth, glowing parts and moving groups (each { obj, kit }), plus what moves them
class Kit { constructor() { this.toon = []; this.cloth = []; this.glow = []; this.subs = []; this.tick = null; } }
function finish(K) {
  const g = new THREE.Group(), geos = [];
  const add = (list, mat, glow, to) => { if (!list.length) return; const geo = merge(list); geos.push(geo); const m = new THREE.Mesh(geo, mat); if (glow) fxLayer(m); else m.castShadow = true; to.add(m); };
  add(K.toon, MT(), false, g); add(K.cloth, MC(), false, g); add(K.glow, MG(), true, g);
  for (const s of K.subs) { add(s.kit.toon, MT(), false, s.obj); add(s.kit.cloth, MC(), false, s.obj); add(s.kit.glow, MG(), true, s.obj); if (!s.obj.parent) g.add(s.obj); }
  g.userData.tick = K.tick; g.userData.dispose = () => { for (const x of geos) x.dispose(); };
  return g;
}
const sub = (K, obj = new THREE.Group()) => { const k = new Kit(); K.subs.push({ obj, kit: k }); return [obj, k]; };

// ----- hats: made around the top of the head (y 0 = the hat slot, a little below the very top; the head is 0.24 wide
//       there, 0.33 at y -0.08, 0.37 at -0.15; the eyes start below -0.17; front = +z, the head is 0.84 as deep as wide)
const HATS = {
  party(K) {
    const c1 = '#ff4fa3', c2 = '#ffd93d', c3 = '#3fd0ff';
    K.toon.push(paint(place(new THREE.ConeGeometry(0.15, 0.42, 18, 7), 0.03, 0.19, 0, -0.04, 0, -0.16), (x, y, z) => { const b = Math.floor((y + Math.atan2(x, z) * 0.025 + 0.02) / 0.075); return [c1, c2, c3][((b % 3) + 3) % 3]; }));
    K.toon.push(C(place(S(0.062, 10, 8), 0.1, 0.41, -0.02), '#ffffff'));
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; K.toon.push(C(place(S(0.03, 6, 5), Math.sin(a) * 0.155, 0, Math.cos(a) * 0.14), i % 2 ? c2 : c1)); }
  },
  beanie(K) {
    K.toon.push(paint(place(dome(0.39, 24, 9), 0, -0.15, 0, 0, 0, 0, 1, 0.6, 0.9), (x, y, z) => (Math.floor((Math.atan2(x, z) + 7) / (TAU / 18)) % 2 ? '#3a7ae8' : '#2f62c0')));
    K.toon.push(paint(place(new THREE.TorusGeometry(0.385, 0.055, 8, 32), 0, -0.14, 0, Math.PI / 2, 0, 0, 1, 1, 0.9), (x, y, z) => (Math.floor((Math.atan2(x, z) + 7) / (TAU / 24)) % 2 ? '#f4f4f4' : '#dcdcdc')));
    K.toon.push(C(place(new THREE.IcosahedronGeometry(0.095, 1), 0, 0.11, 0), '#ffffff'));
  },
  flower(K) {
    K.toon.push(C(place(new THREE.TorusGeometry(0.335, 0.022, 6, 32), 0, -0.1, 0, Math.PI / 2, 0, 0, 1, 1, 0.88), '#3a9a3a'));
    const cols = ['#ff7ab8', '#ffffff', '#ffe14d', '#8ac8ff', '#ff9a4a'];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + 0.2, x = Math.sin(a) * 0.335, z = Math.cos(a) * 0.335 * 0.88, col = cols[i % cols.length];
      for (let p = 0; p < 5; p++) { const b = p / 5 * TAU; const g = place(S(0.034, 8, 6), Math.cos(b) * 0.036, Math.sin(b) * 0.036, 0.01, 0, 0, b, 1.25, 0.7, 0.45); g.rotateX(-0.35); g.rotateY(a); g.translate(x, -0.08, z); K.toon.push(C(g, col)); }
      const c = place(S(0.024, 8, 6), 0, 0, 0.022); c.rotateX(-0.35); c.rotateY(a); c.translate(x, -0.08, z); K.toon.push(C(c, i % 2 ? '#ffd23f' : '#ff9a1a'));
      const l = place(S(0.03, 6, 5), 0, 0, 0, 0, 0, 0, 1.6, 0.5, 0.8); l.rotateY(a + 0.35); l.translate(Math.sin(a + 0.35) * 0.345, -0.11, Math.cos(a + 0.35) * 0.345 * 0.88); K.toon.push(C(l, '#5ac84a'));
    }
  },
  cap(K) {
    const Q = ['#e8523a', '#ffd23f', '#3a9ae8', '#5cc94a'];
    K.toon.push(paint(place(dome(0.37, 24, 9), 0, -0.1, 0, 0, 0, 0, 1, 0.55, 0.9), (x, y, z) => Q[(Math.floor((Math.atan2(x, z) + Math.PI) / (TAU / 4)) % 4 + 4) % 4]));
    K.toon.push(C(place(cyl(0.3, 0.3, 0.022, 20, false, -Math.PI / 2, Math.PI), 0, -0.11, 0.17, 0.08, 0, 0, 0.95, 1, 0.8), '#3a9ae8'));
    K.toon.push(C(place(cyl(0.012, 0.012, 0.09, 6), 0, 0.14, 0), '#d8d8e0'));
    const [pr, k] = sub(K); pr.position.set(0, 0.185, 0);
    k.toon.push(C(place(S(0.028, 8, 6), 0, 0, 0), '#ffd23f'));
    for (const s of [-1, 1]) k.toon.push(C(place(new THREE.BoxGeometry(0.17, 0.01, 0.055), s * 0.1, 0, 0, s * 0.25, 0, 0), s > 0 ? '#e8523a' : '#3a9ae8'));
    K.tick = (dt, t, b) => { pr.rotation.y += dt * (9 + Math.min(10, b.spd * 2.5) + (b.air ? 10 : 0)); };
  },
  chef(K) {
    K.toon.push(C(place(cyl(0.31, 0.3, 0.16, 24), 0, -0.03, 0, 0, 0, 0, 1, 1, 0.9), '#f4f4ee'));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.toon.push(C(place(S(0.15, 12, 9), Math.sin(a) * 0.17, 0.12, Math.cos(a) * 0.15), i % 2 ? '#ffffff' : '#f0f0ea')); }
    K.toon.push(C(place(S(0.18, 14, 10), 0, 0.2, 0), '#ffffff'));
  },
  cone(K) {
    K.toon.push(C(place(new THREE.BoxGeometry(0.44, 0.05, 0.4), 0, -0.02, 0), '#ff6a1a'));
    K.toon.push(paint(place(new THREE.ConeGeometry(0.2, 0.56, 20, 10), 0, 0.27, 0), (x, y) => ((y > 0.13 && y < 0.21) || (y > 0.31 && y < 0.38) ? '#ffffff' : '#ff6a1a')));
  },
  cowboy(K) {
    const brim = place(cyl(0.52, 0.52, 0.026, 32, false), 0, -0.08, 0, 0, 0, 0, 1, 1, 0.82), p = brim.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + Math.pow(Math.abs(x) / 0.52, 3) * 0.12); }
    brim.computeVertexNormals(); K.toon.push(C(brim, '#a8743a'));
    K.toon.push(C(place(cyl(0.2, 0.26, 0.27, 20), 0, 0.06, 0, 0, 0, 0, 1, 1, 0.85), '#b8844a'));
    K.toon.push(C(place(cyl(0.263, 0.268, 0.05, 20), 0, -0.04, 0, 0, 0, 0, 1, 1, 0.85), '#4a2a14'));
  },
  bunny(K) {
    const band = place(new THREE.TorusGeometry(0.33, 0.024, 6, 24, Math.PI), 0, -0.25, 0, 0, 0, 0, 1.2, 1, 1); K.toon.push(C(band, '#ff7ab8'));
    for (const s of [-1, 1]) {
      const e = place(new THREE.CapsuleGeometry(0.058, 0.32, 4, 10), 0, 0.22, 0, 0, 0, 0, 1, 1, 0.45); e.rotateZ(-s * 0.22); e.rotateX(-0.12); e.translate(s * 0.14, 0.03, -0.01); K.toon.push(C(e, '#f8f8f8'));
      const n = place(new THREE.CapsuleGeometry(0.032, 0.24, 4, 8), 0, 0.22, 0.022, 0, 0, 0, 1, 1, 0.4); n.rotateZ(-s * 0.22); n.rotateX(-0.12); n.translate(s * 0.14, 0.03, -0.01); K.toon.push(C(n, '#ffb0cc'));
    }
  },
  pirate(K) {
    const sh = new THREE.Shape(); sh.moveTo(-0.42, 0); sh.quadraticCurveTo(-0.3, 0.12, 0, 0.3); sh.quadraticCurveTo(0.3, 0.12, 0.42, 0); sh.lineTo(-0.42, 0);
    const hat = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2, curveSegments: 10 }); hat.translate(0, -0.06, -0.1);
    K.toon.push(C(hat, '#1d1d26'));
    K.toon.push(C(place(new THREE.BoxGeometry(0.86, 0.035, 0.27), 0, -0.05, 0), '#e8b84a'));
    K.toon.push(C(place(S(0.06, 10, 8), 0, 0.1, 0.135, 0, 0, 0, 1, 1.1, 0.6), '#ffffff'));
    for (const s of [-1, 1]) { K.toon.push(C(place(new THREE.CapsuleGeometry(0.011, 0.15, 3, 6), 0, 0.1, 0.125, 0, 0, s * 0.8), '#ffffff')); K.toon.push(C(place(S(0.012, 6, 5), s * 0.022, 0.11, 0.17), '#1d1d26')); }
  },
  wizard(K) {
    K.toon.push(C(place(cyl(0.46, 0.46, 0.026, 32), 0, -0.07, 0, 0, 0, 0, 1, 1, 0.86), '#2a1d6a'));
    const cone = new THREE.ConeGeometry(0.27, 0.74, 22, 12); cone.translate(0, 0.37, 0); const p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = Math.pow(Math.max(0, p.getY(i)) / 0.74, 2.2); p.setX(i, p.getX(i) - k * 0.2); p.setZ(i, p.getZ(i) * 0.86 - k * 0.14); }
    cone.computeVertexNormals(); cone.translate(0, -0.07, 0); K.toon.push(C(cone, '#3b2a8a'));
    K.toon.push(C(place(cyl(0.262, 0.27, 0.06, 22), 0, -0.02, 0, 0, 0, 0, 1, 1, 0.86), '#ffd23f'));
    for (const [x, y, z, s] of [[0.13, 0.2, 0.12, 1], [-0.12, 0.33, 0.07, 0.8], [0.05, 0.42, 0.06, 0.7], [-0.17, 0.1, 0.13, 0.9], [0.17, 0.06, -0.1, 0.8]]) K.glow.push(C(place(new THREE.OctahedronGeometry(0.035 * s, 0), x, y, z), '#ffe14d'));
  },
  tophat(K) {
    const brim = place(cyl(0.38, 0.38, 0.026, 28), 0, -0.05, 0, 0, 0, 0, 1, 1, 0.88), p = brim.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(Math.abs(p.getX(i)) / 0.38, 3) * 0.05);
    brim.computeVertexNormals(); K.toon.push(C(brim, '#1a1a22'));
    K.toon.push(C(place(cyl(0.245, 0.235, 0.42, 24), 0, 0.16, 0, 0, 0, 0, 1, 1, 0.9), '#1f1f2a'));
    K.toon.push(C(place(cyl(0.25, 0.25, 0.07, 24), 0, 0.0, 0, 0, 0, 0, 1, 1, 0.9), '#c0283a'));
  },
  halo(K) {
    const [h, k] = sub(K); h.position.y = 0.24;
    k.glow.push(C(place(new THREE.TorusGeometry(0.22, 0.028, 8, 36), 0, 0, 0, Math.PI / 2), '#fff4a8'));
    K.tick = (dt, t) => { h.position.y = 0.24 + Math.sin(t * 2.2) * 0.025; h.rotation.y += dt * 0.6; };
  },
  horns(K) {
    for (const s of [-1, 1]) {
      const g = new THREE.ConeGeometry(0.075, 0.32, 12, 8); g.translate(0, 0.16, 0); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = Math.pow(p.getY(i) / 0.32, 2); p.setX(i, p.getX(i) + s * k * 0.12); }
      g.computeVertexNormals(); g.rotateZ(-s * 0.35); g.translate(s * 0.17, -0.07, 0.03);
      K.toon.push(paint(g, (x, y) => (y > 0.17 ? '#ffd8c8' : '#c41e2e')));
    }
  },
  // the story's prize: a gold band with star-tipped points, and the fallen star (gold and friendly now) in front
  starcrown(K) {
    const star = r => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? r * 0.45 : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.4, bevelEnabled: false }); g.center(); return g; };
    K.toon.push(C(place(cyl(0.32, 0.3, 0.12, 28), 0, 0, 0, 0, 0, 0, 1, 1, 0.88), '#ffc83a'));
    K.toon.push(C(place(new THREE.TorusGeometry(0.318, 0.02, 6, 32), 0, 0.06, 0, Math.PI / 2, 0, 0, 1, 1, 0.88), '#fff0b0'));
    K.toon.push(C(place(new THREE.TorusGeometry(0.31, 0.02, 6, 32), 0, -0.058, 0, Math.PI / 2, 0, 0, 1, 1, 0.88), '#d89a1a'));
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) / 6 * TAU, x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3 * 0.88, h = i === 2 || i === 3 ? 0.15 : 0.12;
      K.toon.push(C(place(new THREE.ConeGeometry(0.045, h, 6), x, 0.06 + h / 2, z), '#ffd84a'));
      K.glow.push(C(place(star(0.05), x, 0.08 + h, z, 0, a, 0), i % 2 ? '#fff3a0' : '#ffb0f0'));
    }
    K.toon.push(C(place(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), 0, 0.08, 0.27, Math.PI / 2, 0, 0), '#d89a1a'));
    K.glow.push(C(place(star(0.12), 0, 0.12, 0.3), '#ffe14a'));
    K.glow.push(C(place(star(0.06), 0, 0.12, 0.33), '#ff8af0'));
  },
  crown(K) {
    K.toon.push(C(place(cyl(0.31, 0.29, 0.13, 24), 0, 0.02, 0, 0, 0, 0, 1, 1, 0.88), '#ffc83a'));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.toon.push(C(place(new THREE.ConeGeometry(0.05, 0.14, 6), Math.sin(a) * 0.3, 0.15, Math.cos(a) * 0.3 * 0.88), '#ffd84a')); K.toon.push(C(place(S(0.022, 6, 5), Math.sin(a) * 0.3, 0.23, Math.cos(a) * 0.3 * 0.88), '#fff6c8')); }
    const gems = ['#ff2a4a', '#3a8aff', '#3ae87a', '#3a8aff'];
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; K.glow.push(C(place(new THREE.OctahedronGeometry(i ? 0.035 : 0.05, 0), Math.sin(a) * 0.305, 0.02, Math.cos(a) * 0.305 * 0.88 + (i ? 0 : 0.01), 0, a, 0, 1, 1.2, 0.6), gems[i])); }
  }
};

// ----- things on your back: made in the body's space (feet at 0; the back is at z -0.3 from y 0.25 to 0.85) -----
// a cape: a cloth that hangs from the shoulders and flies back when you run or jump
function cape(K, col, len, o = {}) {
  const [cp, k] = sub(K); cp.position.set(0, 0.86, -0.2);
  const g = new THREE.PlaneGeometry(0.7, len, 6, 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.35, w = (len / 2 - p.getY(i)) / len; p.setXYZ(i, p.getX(i) * (1 + 0.5 * w), -len * w, -0.1 - 0.16 * w + 0.1 * u * u * (1 - w)); }
  g.computeVertexNormals();
  k.cloth.push(paint(g, (x, y) => (o.trim && y < -len * 0.9 ? o.trim : col)));
  if (o.fur) for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; k.toon.push(C(place(S(0.06, 8, 6), u * 0.36, 0.01, -0.1 + 0.1 * u * u + 0.02), '#ffffff')); if (i % 2) k.toon.push(C(place(S(0.014, 5, 4), u * 0.36, 0.03, -0.1 + 0.1 * u * u + 0.075), '#1d1d26')); }
  for (const s of [-1, 1]) k.toon.push(C(place(S(0.045, 8, 6), s * 0.33, 0, 0.0), o.clasp || '#ffd23f'));
  let a = 0;
  K.tick = (dt, t, b) => { const goal = 0.06 + Math.min(1, b.spd / 6) * 0.55 + (b.air ? 0.35 : 0) + Math.sin(t * 2.3) * 0.04; a += (goal - a) * Math.min(1, dt * 6); cp.rotation.x = a; };
}
// wings: two of them on the back, flapping (faster when you run, hard when you jump)
function wings(K, build, o = {}) {
  const W = [];
  for (const s of [-1, 1]) { const [w, k] = sub(K); w.position.set(s * 0.09, o.y || 0.72, -0.3); w.scale.x = s; build(k); W.push([w, s]); }
  const base = o.base ?? 0.55, amp = o.amp ?? 0.3, sp = o.speed ?? 5;
  K.tick = (dt, t, b) => { const f = sp + Math.min(6, b.spd) * 0.8 + (b.air ? 6 : 0), k = Math.sin(t * f) * amp * (b.air ? 1.5 : 1); for (const [w, s] of W) { w.rotation.y = s * (base + k); w.rotation.z = s * 0.12; } };
}
function membrane(k, col, col2, span, h, bone) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0.05); sh.quadraticCurveTo(span * 0.45, h * 0.9, span, h);
  const tips = [[span * 0.8, -h * 0.25], [span * 0.52, -h * 0.05], [span * 0.28, -h * 0.35]];
  sh.quadraticCurveTo(span * 0.93, h * 0.3, tips[0][0], tips[0][1]); sh.quadraticCurveTo(span * 0.68, h * 0.05, tips[1][0], tips[1][1]);
  sh.quadraticCurveTo(span * 0.42, -h * 0.05, tips[2][0], tips[2][1]); sh.quadraticCurveTo(span * 0.12, -h * 0.1, 0, -0.04); sh.lineTo(0, 0.05);
  const g = new THREE.ShapeGeometry(sh, 8); k.cloth.push(paint(g, (x, y) => (y < -h * 0.05 && col2 ? col2 : col)));
  for (const [x, y] of [[span, h], ...tips]) { const L = Math.hypot(x, y), b = place(new THREE.CapsuleGeometry(0.012, L, 3, 6), 0, L / 2, 0.005); b.rotateZ(-Math.atan2(x, y)); k.toon.push(C(b, bone)); }
  k.toon.push(C(place(S(0.035, 8, 6), span, h, 0.005), bone));
}
const BACKS = {
  backpack(K) {
    K.toon.push(C(place(S(1, 16, 12), 0, 0.55, -0.37, 0, 0, 0, 0.23, 0.26, 0.13), '#e88a2a'));
    K.toon.push(C(place(S(1, 14, 10), 0, 0.71, -0.4, 0.2, 0, 0, 0.21, 0.09, 0.1), '#c46a1a'));
    K.toon.push(C(place(new THREE.BoxGeometry(0.22, 0.13, 0.06), 0, 0.44, -0.49), '#c46a1a'));
    K.toon.push(C(place(new THREE.BoxGeometry(0.05, 0.05, 0.02), 0, 0.66, -0.505), '#ffd23f'));
    for (const s of [-1, 1]) K.toon.push(C(place(new THREE.CapsuleGeometry(0.022, 0.4, 3, 6), s * 0.2, 0.56, -0.3, 0.08, 0, s * 0.06), '#8a4a14'));
  },
  cape(K) { cape(K, '#d42a3a', 0.84); },
  royal(K) { cape(K, '#6a2a9a', 0.92, { trim: '#ffd23f', fur: true, clasp: '#ffd23f' }); },
  shell(K) {
    const g = place(dome(0.42, 20, 10), 0, 0, 0, -Math.PI / 2, 0, 0, 0.95, 0.52, 1.08); g.translate(0, 0.55, -0.25);
    K.toon.push(paint(g, (x, y) => { const i = Math.floor((x + 1) / 0.14), j = Math.floor((y + 1 + (i % 2) * 0.07) / 0.14); return (i + j) % 3 === 0 ? '#2f7a34' : (i + j) % 3 === 1 ? '#4a9a3e' : '#3c8a38'; }));
    K.toon.push(C(place(new THREE.TorusGeometry(0.4, 0.035, 6, 28), 0, 0.55, -0.25, 0, 0, 0, 1, 1.08, 1), '#d8b878'));
  },
  bat(K) { wings(K, k => membrane(k, '#4a2a66', '#3a1f52', 0.62, 0.36, '#1d1226'), { base: 0.5, amp: 0.28, speed: 5 }); },
  dragon(K) { wings(K, k => { membrane(k, '#b0281c', '#ff7a1a', 0.72, 0.42, '#e8d0a0'); k.toon.push(C(place(new THREE.ConeGeometry(0.03, 0.09, 6), 0.72, 0.48, 0.005), '#e8d0a0')); }, { base: 0.5, amp: 0.34, speed: 3.6, y: 0.74 }); },
  angel(K) {
    wings(K, k => {
      for (let i = 0; i < 7; i++) {
        const L = 0.66 - i * 0.05, a = 0.45 + i * 0.27, f = place(S(1, 10, 8), 0, 0, 0, 0, 0, 0, 0.085, L / 2, 0.024);
        f.translate(0, L / 2, 0); f.rotateZ(-a); f.translate(0.02, 0.02, -0.008 * i);
        k.toon.push(paint(f, (x, y) => (Math.hypot(x, y) > L * 0.75 ? '#e4f2ff' : '#ffffff')));
      }
    }, { base: 0.55, amp: 0.22, speed: 3.2, y: 0.74 });
  },
  jet(K) {
    for (const s of [-1, 1]) {
      K.toon.push(C(place(cyl(0.085, 0.085, 0.36, 14), s * 0.11, 0.56, -0.41), '#a8b2c2'));
      K.toon.push(C(place(dome(0.085, 14, 6), s * 0.11, 0.74, -0.41), '#e8523a'));
      K.toon.push(C(place(cyl(0.05, 0.075, 0.08, 12), s * 0.11, 0.35, -0.41), '#3a3f4c'));
    }
    K.toon.push(C(place(new THREE.BoxGeometry(0.15, 0.3, 0.07), 0, 0.57, -0.34), '#4a5060'));
    K.toon.push(C(place(new THREE.BoxGeometry(0.05, 0.05, 0.02), 0, 0.62, -0.38), '#3ff0ff'));
    const F = [];
    for (const s of [-1, 1]) { const [f, k] = sub(K); f.position.set(s * 0.11, 0.31, -0.41); k.glow.push(paint(place(new THREE.ConeGeometry(0.055, 0.24, 10, 4), 0, -0.12, 0, Math.PI), (x, y) => (y > -0.07 ? '#fff6c0' : y > -0.15 ? '#ffb43a' : '#ff5a1a'))); F.push(f); }
    K.tick = (dt, t, b) => { const big = b.air ? 1.9 : b.spd > 3 ? 1.15 : 0.55; for (const f of F) { const k = big * (0.8 + Math.random() * 0.35); f.scale.set(1, k, 1); } };
  }
};

// ---------- skins: patterns painted on the bean (u goes around the body from the back, v goes up) ----------
// most are painted in your own colour; lava, galaxy, rainbow and gold have their own colours (and glow a little)
const PAT = {
  spots: { draw(g, W, H, b, R) { g.fillStyle = shade(b, -0.38); for (let i = 0; i < 28; i++) blob(g, W, R() * W, R() * H, 10 + R() * 14); } },
  stripes: { draw(g, W, H, b) { g.fillStyle = shade(b, 0.6); for (let y = 6; y < H; y += 40) g.fillRect(0, y, W, 16); } },
  hearts: { draw(g, W, H, b, R) { for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H, s = 16 + R() * 10; for (const dx of [0, -W, W]) heart(g, x + dx, y, s, i % 2 ? '#ff4a7a' : '#ffffff'); } } },
  checker: { draw(g, W, H, b) { g.fillStyle = shade(b, 0.55); for (let i = 0; i < W / 32; i++) for (let j = 0; j < H / 32; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); } },
  stars: { draw(g, W, H, b, R) { for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * H, s = 8 + R() * 8; for (const dx of [0, -W, W]) star(g, x + dx, y, s, '#ffe14d'); } g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(R() * W, R() * H, 3, 3); } },
  camo: { draw(g, W, H, b, R) { for (const [c, n, r] of [[shade(b, -0.35), 26, 16], [shade(b, 0.3), 22, 13], ['#2a2a22', 16, 8]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = R() * W, y = R() * H; for (let k = 0; k < 4; k++) blob(g, W, x + (R() - 0.5) * r * 2, y + (R() - 0.5) * r * 1.6, r * (0.6 + R() * 0.5)); } } } },
  zebra: { draw(g, W, H, b, R) { g.fillStyle = shade(b, -0.82); for (let i = 0; i < 18; i++) { const x0 = i / 18 * W + R() * 8, w = 7 + R() * 7, ph = R() * 6; for (const dx of [0, -W, W]) { g.beginPath(); for (let y = 0; y <= H; y += 8) g.lineTo(x0 + dx + Math.sin(y * 0.045 + ph) * 10, y); for (let y = H; y >= 0; y -= 8) g.lineTo(x0 + dx + w * (0.5 + 0.5 * Math.sin(y * 0.03 + ph)) + Math.sin(y * 0.045 + ph) * 10, y); g.fill(); } } } },
  pixel: { draw(g, W, H, b, R) { const cs = [shade(b, -0.22), shade(b, 0.22), shade(b, -0.42), b]; for (let i = 0; i < W / 16; i++) for (let j = 0; j < H / 16; j++) { g.fillStyle = cs[(R() * 4) | 0]; g.fillRect(i * 16, j * 16, 16, 16); } } },
  lava: { own: true, glow: 0.85, draw(g, W, H, b, R) { g.fillStyle = '#2a1612'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a201a'; for (let i = 0; i < 30; i++) blob(g, W, R() * W, R() * H, 10 + R() * 18); cracks(g, W, H, R, ['#ff5a10', '#ffb43a'], 22); } },
  galaxy: { own: true, glow: 0.5, draw(g, W, H, b, R) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a1060'); gr.addColorStop(0.5, '#120a34'); gr.addColorStop(1, '#2a0f4a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { const x = R() * W, y = R() * H, r = 30 + R() * 50, c = ['rgba(180,90,255,', 'rgba(60,140,255,', 'rgba(255,90,200,'][i % 3]; for (const dx of [0, -W, W]) { const rg = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); rg.addColorStop(0, c + '.55)'); rg.addColorStop(1, c + '0)'); g.fillStyle = rg; g.fillRect(x + dx - r, y - r, r * 2, r * 2); } }
    for (let i = 0; i < 120; i++) { g.fillStyle = R() < 0.2 ? '#bfe6ff' : '#ffffff'; const s = R() < 0.1 ? 3 : 1.6; g.fillRect(R() * W, R() * H, s, s); } } },
  rainbow: { own: true, glow: 0.18, draw(g, W, H) { const cs = ['#ff3b3b', '#ff9a1a', '#ffe14d', '#5cdc4a', '#3a9ae8', '#9a5aff']; const gr = g.createLinearGradient(0, H, 0, 0); cs.forEach((c, i) => { gr.addColorStop(i / cs.length, c); gr.addColorStop((i + 1) / cs.length - 0.001, c); }); g.fillStyle = gr; g.fillRect(0, 0, W, H); } },
  goldskin: { own: true, glow: 0.22, draw(g, W, H, b, R) { const gr = g.createLinearGradient(0, 0, 0, H); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, i % 2 ? '#ffd23f' : '#fff0a0'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(160,100,10,.35)'; for (let y = 20; y < H; y += 44) g.fillRect(0, y, W, 4); for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H; for (const dx of [0, -W, W]) star(g, x + dx, y, 5, '#ffffff', 4); } } }
};
function blob(g, W, x, y, r) { for (const dx of [0, -W, W]) { g.beginPath(); g.ellipse(x + dx, y, r * 0.8, r, 0, 0, TAU); g.fill(); } }
function heart(g, x, y, s, col) { g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + s * 0.6); g.bezierCurveTo(x - s * 1.1, y - s * 0.1, x - s * 0.45, y - s * 0.9, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.45, y - s * 0.9, x + s * 1.1, y - s * 0.1, x, y + s * 0.6); g.fill(); g.stroke(); }
function star(g, x, y, s, col, n = 5) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, r = i % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r); } g.fill(); }
function cracks(g, W, H, R, cols, n) {
  for (let i = 0; i < n; i++) {
    let x = R() * W, y = R() * H; const pts = [[x, y]]; for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 40; pts.push([x, y]); }
    for (const [c, w, blur] of [[cols[0], 6, 12], [cols[1], 2.2, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.shadowColor = c; g.shadowBlur = blur; for (const dx of [0, -W, W]) { g.beginPath(); for (const [px, py] of pts) g.lineTo(px + dx, py); g.stroke(); } }
    g.shadowBlur = 0;
  }
}
const texCache = new Map();
function patTex(id, base) {
  const P = PAT[id], key = id + (P.own ? '' : base);
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  if (!P.own) { g.fillStyle = base; g.fillRect(0, 0, 512, 256); }
  P.draw(g, 512, 256, base, rng(id.length * 131 + id.charCodeAt(0) * 7));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  texCache.set(key, t); return t;
}
function setPattern(bean, id) {
  const m = bean.mat;
  if (!PAT[id]) { bean.patFn = null; m.map = null; m.emissiveMap = null; bean.emiBase = 0; m.needsUpdate = true; m.color.set(bean.col); return; }
  const P = PAT[id];
  bean.patFn = c => { const t = patTex(id, c); m.map = t; m.emissiveMap = P.glow ? t : null; bean.emiBase = P.glow || 0; m.color.set('#ffffff'); m.needsUpdate = true; };
  bean.patFn(bean.col);
}

// ---------- weapon skins: every part of the weapon recoloured by how light it was (dark -> lo, light -> hi) ----------
const WSK = {
  candy: { lo: '#d81b60', hi: '#fff0f8', glow: '#ff8ad8' }, frost: { lo: '#1e5a8a', hi: '#effcff', glow: '#7af0ff' }, shadow: { lo: '#07050e', hi: '#3c2c5c', glow: '#b44aff' },
  magma: { lo: '#240804', hi: '#ff8a2a', glow: '#ffbe3a' }, gold: { lo: '#6a3e06', hi: '#fff2a8', glow: '#ffe27a' }, diamond: { lo: '#4aa8e0', hi: '#ffffff', glow: '#c8fbff' },
  prism: { prism: true }
};
const skinCache = new Map(), _a = new THREE.Color(), _b = new THREE.Color();
function skinMat(id, m0) {
  const key = id + ':' + m0.uuid; if (skinCache.has(key)) return skinCache.get(key);
  const S = WSK[id], m = m0.clone(), glow = m0.isMeshBasicMaterial;
  if (glow) m.color.set(S.glow);
  else if (m.color) { const L = clamp(m0.color.r * 0.3 + m0.color.g * 0.55 + m0.color.b * 0.15, 0, 1); m.color.copy(_a.set(S.lo)).lerp(_b.set(S.hi), clamp((L - 0.08) / 0.85, 0, 1)); if (m.emissive && m0.emissive && m0.emissive.getHex()) m.emissive.set(S.glow); }
  skinCache.set(key, m); return m;
}
export function skinWeapon(bean, id) {
  const S = WSK[id]; if (bean.prism) for (const p of bean.prism) p.m.dispose(); bean.prism = null; let i = 0;
  for (const w of bean.wpn || []) w.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.isShaderMaterial) return;
    if (!o.userData.m0) o.userData.m0 = o.material;
    const m0 = o.userData.m0;
    if (!S) { o.material = m0; return; }
    if (S.prism) { const m = m0.clone(); (bean.prism || (bean.prism = [])).push({ m, i: i++, glow: m0.isMeshBasicMaterial }); o.material = m; return; }
    o.material = skinMat(id, m0);
  });
}

// ---------- on a bean ----------
function drop(bean, k) { const g = bean[k]; if (!g) return; g.removeFromParent(); if (g.userData.dispose) g.userData.dispose(); bean[k] = null; }
function make(fn) { const K = new Kit(); fn(K); return finish(K); }
export function dressCos(bean, cos) {
  const c = cleanCos(cos), o = bean.cos || { h: '', b: '', p: '', w: '' };
  if (o.h === c.h && o.b === c.b && o.p === c.p && o.w === c.w && bean.cos) return;
  bean.cos = c;
  if (o.h !== c.h || !bean.cosHat && c.h) { drop(bean, 'cosHat'); if (c.h) { bean.cosHat = make(HATS[c.h]); bean.hatSlot.add(bean.cosHat); } }
  if (o.b !== c.b || !bean.cosBack && c.b) { drop(bean, 'cosBack'); if (c.b) { bean.cosBack = make(BACKS[c.b]); bean.body.add(bean.cosBack); } }
  if (o.p !== c.p) setPattern(bean, c.p);
  if (o.w !== c.w) { bean.onWeapon = c.w ? () => skinWeapon(bean, c.w) : null; skinWeapon(bean, c.w); }
  bean.cosTick = cosTick;
}
function cosTick(dt, bean) {
  const t = bean.cosT = (bean.cosT || 0) + dt;
  for (const g of [bean.cosHat, bean.cosBack]) if (g && g.userData.tick) g.userData.tick(dt, t, bean);
  if (bean.prism) for (const p of bean.prism) p.m.color.setHSL((t * 0.22 + p.i * 0.11) % 1, 0.85, p.glow ? 0.62 : 0.56);
}

// ---------- pictures for the wardrobe ----------
// hats and back things alone; a skin on a bean; a weapon skin on the weapon you hold
export function cosThumb(kind, id, o = {}) {
  if (kind === 'hat' && HATS[id]) return objThumb('hat:' + id, () => make(HATS[id]), [0.5, 0.42, 1]);
  if (kind === 'back' && BACKS[id]) return objThumb('back:' + id, () => { const g = make(BACKS[id]); if (g.userData.tick) g.userData.tick(0, 0.4, { spd: 0, air: false }); return g; }, [0.55, 0.3, -1]);
  if (kind === 'pat' && PAT[id]) { const col = PAT[id].own ? '' : (o.col || '#5cc94a'); return objThumb('pat:' + id + col, () => patBean(id, o.col || '#5cc94a'), [0.35, 0.18, 1], 112, 0.92); }
  if (kind === 'wsk' && WSK[id]) { const wid = WEAPONS[o.wid] ? o.wid : 'basic'; return objThumb('wsk:' + id + ':' + wid, () => skinnedWeapon(id, wid), [1, 0.2, 0.35], 112, 0.95); }
  return '';
}
function patBean(id, col) {
  const g = new THREE.Group(), mat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), color: '#ffffff' }), t = patTex(id, col);
  mat.map = t; if (PAT[id].glow) { mat.emissiveMap = t; mat.emissive.setRGB(PAT[id].glow, PAT[id].glow, PAT[id].glow); }
  const geo = beanGeometry({}, 30, 22); g.add(new THREE.Mesh(geo, mat));
  g.userData.dispose = () => { geo.dispose(); mat.dispose(); };
  return g;
}
function skinnedWeapon(id, wid) {
  const W = WEAPONS[wid], m = W.build(), fake = { wpn: [m] };
  skinWeapon(fake, id);
  if (fake.prism) for (const p of fake.prism) p.m.color.setHSL((p.i * 0.11) % 1, 0.85, 0.58);
  const g = new THREE.Group(); g.add(m); m.rotation.z = -0.5; return g;
}
