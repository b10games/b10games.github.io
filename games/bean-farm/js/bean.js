// The bean: every character in Bean Farm is one. A real bean-shaped body (a kidney curve: round belly,
// slightly hollow back with the little "bean eye" mark, a bit wider at the bottom), big expressive eyes,
// a mouth that smiles, grins, gasps and pouts, stubby arms and legs, and accessories.
// Animation is procedural: a locomotion layer (idle, walk, run, jump, land) plus actions (dig, water,
// plant, harvest, dance, wave, laugh, sleep, celebrate, surprised, sad, fall...) with squash and stretch.
import { THREE, T, toonGradient, canvasTex, clamp, lerp, damp, smooth, fxLayer, place } from './engine.js';
import { VARIETIES } from './data.js';

// ---------- the bean shape ----------
const P_EXP = 2.35;
export function beanProfile(o = {}) {
  const H = o.H ?? 1.1, rb = o.rb ?? 0.47, rt = o.rt ?? 0.42, depth = o.depth ?? 0.84, bend = o.bend ?? 0.075;
  const r = v => { const t = Math.abs(2 * v - 1); return lerp(rb, rt, v) * Math.pow(Math.max(0, 1 - Math.pow(t, P_EXP)), 1 / P_EXP); };
  const bz = v => { const t = 2 * v - 1; return bend * (1 - t * t); };
  return { H, depth, r, bz, front: v => r(v) * depth + bz(v) };
}
export function beanGeometry(o = {}, segs = 34, rings = 26) {
  const pf = beanProfile(o), pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const v = i / rings, y = v * pf.H, r = pf.r(v), b = pf.bz(v);
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2 + Math.PI;        // seam at the back
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r * pf.depth + b);
      uv.push(j / segs, v);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + segs + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);          // counter-clockwise from outside (so the body is solid)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j <= segs; j++) { n.setXYZ(j, 0, -1, 0); n.setXYZ(rings * (segs + 1) + j, 0, 1, 0); }
  g.computeBoundingSphere();
  g.userData.pf = pf;
  return g;
}

// ---------- skins ----------
const skinCache = new Map();
function skinTexture(vid, c1, c2) {
  const key = vid + c1 + c2;
  if (skinCache.has(key)) return skinCache.get(key);
  const V = VARIETIES[vid] || {}, pat = V.pattern || 'plain';
  const t = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    let R = 1;
    const rnd = () => { R = (R * 16807) % 2147483647; return R / 2147483647; };
    if (pat === 'speckle') { g.fillStyle = c2; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 7, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } }
    if (pat === 'bumpy') { g.fillStyle = c2; g.globalAlpha = 0.45; for (let i = 0; i < 120; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (pat === 'fuzz') { g.fillStyle = '#e9ffd8'; g.globalAlpha = 0.5; for (let i = 0; i < 260; i++) g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); g.globalAlpha = 1; }
    if (pat === 'candy') { g.fillStyle = c2; g.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.5, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (pat === 'crease') { g.strokeStyle = c2; g.lineWidth = 7; g.beginPath(); g.moveTo(4, h * 0.12); g.bezierCurveTo(14, h * 0.4, -6, h * 0.6, 4, h * 0.88); g.stroke(); g.beginPath(); g.moveTo(w - 4, h * 0.12); g.bezierCurveTo(w + 6, h * 0.4, w - 14, h * 0.6, w - 4, h * 0.88); g.stroke(); }
    if (pat === 'gold') { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#d99a12'); gr.addColorStop(0.5, c1); gr.addColorStop(1, '#fff0a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fffbe0'; for (let i = 0; i < 30; i++) star(g, rnd() * w, rnd() * h, 2 + rnd() * 3); }
    if (pat === 'rainbow') { const gr = g.createLinearGradient(0, h, 0, 0); ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5ce07a', '#4dc3ff', '#9b6bff', '#ff4d6d'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    if (pat === 'stars') { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#141a40'); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < 40; i++) star(g, rnd() * w, rnd() * h, 1.5 + rnd() * 3.5); }
    if (pat === 'gloss' || pat === 'candy') { g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(w * 0.36, h * 0.72, 10, 26, 0.15, 0, 7); g.fill(); }
    if (pat !== 'rainbow' && pat !== 'gold' && pat !== 'stars') {
      const sh = g.createLinearGradient(0, h, 0, h * 0.45); sh.addColorStop(0, 'rgba(0,0,0,0.12)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    }
    // the hilum: the little "bean eye" scar on the back (wraps around the seam)
    g.fillStyle = pat === 'stars' ? '#cfe0ff' : V.c1 === '#2b2a36' ? '#f4f0e8' : 'rgba(255,250,235,0.75)';
    for (const x of [0, w]) { g.beginPath(); g.ellipse(x, h * 0.5, 7, 15, 0, 0, 7); g.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  skinCache.set(key, t);
  return t;
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
export function shade(hex, k) { const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + k, 0, 1)); return c; }

// ---------- shared geometry ----------
const G = {
  eyeW: new THREE.SphereGeometry(1, 20, 14), iris: new THREE.SphereGeometry(1, 16, 12), shine: new THREE.SphereGeometry(1, 8, 6),
  arc: new THREE.TorusGeometry(0.06, 0.017, 6, 14, Math.PI), mouthArc: new THREE.TorusGeometry(0.06, 0.016, 6, 14, Math.PI),
  half: new THREE.CircleGeometry(0.075, 18, Math.PI, Math.PI), disc: new THREE.CircleGeometry(1, 18),
  brow: new THREE.CapsuleGeometry(0.014, 0.07, 3, 6), arm: new THREE.CapsuleGeometry(0.068, 0.2, 4, 10), hand: new THREE.SphereGeometry(0.082, 12, 10),
  leg: new THREE.CapsuleGeometry(0.075, 0.08, 4, 10), foot: new THREE.SphereGeometry(1, 14, 10), blob: new THREE.CircleGeometry(0.55, 24),
  ring: new THREE.RingGeometry(0.62, 0.72, 40), tongue: new THREE.CircleGeometry(0.035, 12)
};
G.brow.rotateZ(Math.PI / 2);
const M = {
  white: T('#ffffff'), ink: T('#1b2233'), iris: T('#20232f'), mouth: T('#5a1f2a'), tongue: T('#ff7a8a'),
  shine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  cheek: new THREE.MeshBasicMaterial({ color: 0xff6f8e, transparent: true, opacity: 0.45, depthWrite: false }),
  blob: new THREE.MeshBasicMaterial({ color: 0x0c1a10, transparent: true, opacity: 0.22, depthWrite: false }),
  ring: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })
};
const blobTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
M.blob.map = blobTex; M.blob.color.set(0x16261a); M.blob.opacity = 0.35;

// ---------- tools and props held in the hand ----------
const CAN_COLS = ['#5aa7d8', '#d8894a', '#c9d3de', '#ffcf3a', '#8fe8ff'];
export function makeProp(name, lvl = 1) {
  const g = new THREE.Group(), add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const wood = T('#b07a45'), metal = T(['#9aa6b2', '#c98a4a', '#dfe6ee', '#ffd23a'][Math.min(3, lvl - 1)]);
  if (name === 'hoe') {
    add(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), wood, 0, 0.2, 0);
    add(new THREE.BoxGeometry(0.26, 0.05, 0.16), metal, 0, 0.7, 0.07, 0.3);
  } else if (name === 'can') {
    const c = T(CAN_COLS[lvl - 1]);
    add(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 14), c, 0, -0.08, 0.12);
    add(new THREE.CylinderGeometry(0.02, 0.035, 0.3, 8), c, 0, -0.02, 0.33, 1.0);
    add(new THREE.TorusGeometry(0.09, 0.02, 6, 12, Math.PI), c, 0, 0.06, 0.12, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.05, 0.04, 0.03, 10), T('#2f3a48'), 0, -0.05, 0.47, 1.0);
  } else if (name === 'seeds') {
    add(new THREE.SphereGeometry(0.15, 14, 10), T('#e8d5a6'), 0, -0.12, 0.08).scale.set(1, 1.15, 0.9);
    add(new THREE.CylinderGeometry(0.05, 0.08, 0.07, 10), T('#c9b07a'), 0, 0.03, 0.08);
    add(new THREE.CircleGeometry(0.06, 10), T('#5cc94a'), 0, -0.1, 0.215);
  } else if (name === 'basket') {
    const w = T('#c99a5a');
    const b = add(new THREE.CylinderGeometry(0.2, 0.15, 0.17, 14, 1, true), w, 0, -0.2, 0.12); b.material = T('#c99a5a', { double: true });
    add(new THREE.CircleGeometry(0.15, 14), T('#a87a40'), 0, -0.285, 0.12, -Math.PI / 2);
    add(new THREE.TorusGeometry(0.19, 0.018, 6, 16, Math.PI), w, 0, -0.12, 0.12, 0, Math.PI / 2);
  } else if (name === 'fert') {
    add(new THREE.SphereGeometry(0.17, 12, 10), T('#8a6a48'), 0, -0.14, 0.1).scale.set(1, 1.2, 0.85);
    add(new THREE.CylinderGeometry(0.05, 0.09, 0.08, 10), T('#6e5236'), 0, 0.04, 0.1);
    add(new THREE.CircleGeometry(0.07, 5), T('#ffd23a'), 0, -0.12, 0.245);
  } else if (name === 'pickaxe' || name === 'hammer') {
    // lvl: a colour for the pickaxe head (from the blacksmith), or 1
    const head = T(typeof lvl === 'string' ? lvl : '#9aa6b2', typeof lvl === 'string' && /9a6aff|8af0ff|ff2a55/.test(lvl) ? { emissive: lvl, ei: 0.35 } : {});
    add(new THREE.CylinderGeometry(0.028, 0.03, 0.8, 6), wood, 0, 0.12, 0.05);
    if (name === 'hammer') add(new THREE.BoxGeometry(0.3, 0.15, 0.15), T('#4a4f5a'), 0, 0.5, 0.05);
    else {
      const pk = new THREE.Group(); pk.position.set(0, 0.5, 0.05); g.add(pk);
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 6), head); m.rotation.z = -s * (Math.PI / 2 + 0.25); m.position.set(s * 0.17, -0.03, 0); m.castShadow = true; pk.add(m); }
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.1), head); pk.add(c);
    }
  } else if (name === 'axe') {
    // a red-handled axe with a shiny blade
    add(new THREE.CylinderGeometry(0.03, 0.034, 0.82, 6), T('#c4462a'), 0, 0.12, 0.05);
    const bl = new THREE.Group(); bl.position.set(0, 0.46, 0.05); g.add(bl);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.04), T('#dfe6ee')); blade.position.set(0.13, 0, 0); blade.castShadow = true; bl.add(blade);
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 12, 1, false, 0, Math.PI), T('#f4f8ff')); edge.rotation.set(Math.PI / 2, 0, 0); edge.position.set(0.25, 0, 0); bl.add(edge);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.07), T('#4a4f5a')); back.position.set(-0.03, 0, 0); bl.add(back);
  } else if (name === 'umbrella') {
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), T('#6a4a2a'), 0, 0.35, 0);
    const top = add(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), T('#5cc94a', { double: true }), 0, 0.72, 0);
    top.scale.y = 0.6;
    add(new THREE.SphereGeometry(0.04, 6, 6), T('#3f8f32'), 0, 1.1, 0);
  } else if (name === 'net') {
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 6), wood, 0, 0.3, 0);
    add(new THREE.TorusGeometry(0.18, 0.02, 6, 16), T('#e0e0e0'), 0, 0.85, 0, Math.PI / 2);
  }
  return g;
}

// ---------- accessories ----------
function buildHat(type, c) {
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  switch (type) {
    case 'straw':
      add(new THREE.CylinderGeometry(0.56, 0.6, 0.04, 28), T('#f0cf6e'), 0, 0.02, 0);
      add(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#f0cf6e'), 0, 0.02, 0).scale.y = 0.75;
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), T('#d9453a'), 0, 0.07, 0); break;
    case 'farmer': {
      // a wide, slightly floppy work hat with a denim band and a wheat sprig + little carrot tucked in
      const tan = '#d6a456', brim = new THREE.LatheGeometry([0.27, 0.34, 0.42, 0.5, 0.56, 0.6].map((r, i) => new THREE.Vector2(r, 0.03 - i * i * 0.0022)), 30);
      add(brim, T(tan, { double: true }), 0, 0.02, 0).scale.z = 0.94;
      add(new THREE.CylinderGeometry(0.25, 0.31, 0.22, 20), T(tan), 0, 0.13, 0);
      const top = add(new THREE.SphereGeometry(0.25, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#c99446'), 0, 0.24, 0); top.scale.y = 0.3;
      add(new THREE.CylinderGeometry(0.312, 0.31, 0.08, 20), T('#3a6bb0'), 0, 0.07, 0);
      for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.012, 0.081, 0.02), T('#e8e0cc'), Math.sin(0.9 + i * 0.5) * 0.312, 0.07, Math.cos(0.9 + i * 0.5) * 0.312, 0, 0.9 + i * 0.5);
      const wheat = new THREE.Group(); wheat.position.set(0.25, 0.1, 0.16); wheat.rotation.set(-0.25, 0.6, -0.55); g.add(wheat);
      for (let k = -1; k <= 1; k++) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), T('#c9a63a')); st.position.set(k * 0.03, 0.15, 0); st.rotation.z = k * 0.18; wheat.add(st);
        for (let j = 0; j < 4; j++) { const gr = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), T('#f2c64a')); gr.scale.y = 1.7; gr.position.set(k * 0.03 - Math.sin(k * 0.18) * (0.2 + j * 0.035) + (j % 2 ? 0.014 : -0.014), 0.2 + j * 0.035, 0); wheat.add(gr); }
      }
      const car = add(new THREE.ConeGeometry(0.045, 0.2, 8), T('#ff8a2a'), -0.29, 0.1, 0.12, 0.3, 0, 2.3);
      car.castShadow = false;
      add(new THREE.ConeGeometry(0.03, 0.07, 5), T('#4fb04a'), -0.37, 0.17, 0.1, 0, 0, 0.7); break; }
    case 'cap':
      add(new THREE.SphereGeometry(0.33, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#3a7bd5'), 0, 0, 0).scale.y = 0.8;
      add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16, 1, false, -Math.PI / 2, Math.PI), T('#2a5fae'), 0, 0.01, 0.2, 0.15);
      add(new THREE.SphereGeometry(0.04, 8, 6), T('#ffffff'), 0, 0.26, 0); break;
    case 'beanie':
      add(new THREE.SphereGeometry(0.36, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#e8523a'), 0, -0.04, 0).scale.y = 0.95;
      add(new THREE.TorusGeometry(0.34, 0.05, 8, 24), T('#ffffff'), 0, -0.02, 0, Math.PI / 2);
      add(new THREE.SphereGeometry(0.1, 10, 8), T('#ffffff'), 0, 0.33, 0); break;
    case 'cowboy':
      add(new THREE.CylinderGeometry(0.58, 0.58, 0.03, 26), T('#9a5f32'), 0, 0.02, 0).scale.z = 0.85;
      add(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 16), T('#9a5f32'), 0, 0.17, 0);
      add(new THREE.CylinderGeometry(0.285, 0.285, 0.06, 16), T('#4a2a18'), 0, 0.06, 0); break;
    case 'flower':
      add(new THREE.TorusGeometry(0.31, 0.035, 6, 24), T('#5aae3c'), 0, 0.02, 0, Math.PI / 2);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add(new THREE.SphereGeometry(0.07, 8, 6), T(['#ff7ab6', '#ffd23a', '#ffffff', '#b98cff'][i % 4]), Math.sin(a) * 0.31, 0.05, Math.cos(a) * 0.31); } break;
    case 'party':
      add(new THREE.ConeGeometry(0.2, 0.5, 16), T('#b46bff'), 0, 0.25, 0);
      add(new THREE.SphereGeometry(0.06, 8, 6), T('#ffd23a'), 0, 0.52, 0);
      add(new THREE.TorusGeometry(0.15, 0.03, 6, 16), T('#ffd23a'), 0, 0.12, 0, Math.PI / 2); break;
    case 'top':
      add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), T('#24242e'), 0, 0.01, 0);
      add(new THREE.CylinderGeometry(0.26, 0.26, 0.48, 20), T('#24242e'), 0, 0.26, 0);
      add(new THREE.CylinderGeometry(0.265, 0.265, 0.08, 20), T('#d43a6a'), 0, 0.08, 0); break;
    case 'sleepy': {
      add(new THREE.SphereGeometry(0.36, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#6a8ad8'), 0, -0.05, 0).scale.y = 0.8;
      const tip = add(new THREE.ConeGeometry(0.16, 0.5, 12), T('#6a8ad8'), 0.14, 0.32, -0.1, -0.4, 0, -0.9);
      tip.userData.flop = true;
      add(new THREE.SphereGeometry(0.08, 8, 6), T('#ffffff'), 0.38, 0.3, -0.2);
      add(new THREE.TorusGeometry(0.35, 0.05, 8, 24), T('#ffffff'), 0, -0.04, 0, Math.PI / 2); break; }
    case 'explorer':
      add(new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#d8c08a'), 0, 0, 0).scale.y = 0.85;
      add(new THREE.CylinderGeometry(0.5, 0.52, 0.03, 24), T('#c9ad72'), 0, 0.02, 0);
      add(new THREE.CylinderGeometry(0.345, 0.345, 0.05, 20), T('#6a4a2a'), 0, 0.05, 0); break;
    case 'chef':
      add(new THREE.CylinderGeometry(0.27, 0.27, 0.3, 18), T('#ffffff'), 0, 0.15, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.SphereGeometry(0.17, 10, 8), T('#ffffff'), Math.sin(a) * 0.15, 0.36, Math.cos(a) * 0.15); }
      add(new THREE.SphereGeometry(0.18, 10, 8), T('#ffffff'), 0, 0.42, 0); break;
    case 'propeller': {
      const cols = ['#e8423a', '#ffd23a', '#3a7bd5', '#5cbf4a'];
      for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.33, 5, 10, i * Math.PI / 2, Math.PI / 2, 0, Math.PI / 2), T(cols[i]), 0, 0, 0).scale.y = 0.8;
      add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16, 1, false, -Math.PI / 2, Math.PI), T('#2a5fae'), 0, 0.01, 0.2, 0.15);
      add(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 6), T('#9aa0aa'), 0, 0.32, 0);
      const p = new THREE.Group(); p.position.y = 0.4; p.userData.spin = true; g.add(p);
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.014, 0.08), T(s > 0 ? '#e8423a' : '#ffd23a')); b.position.x = 0.18 * s; b.rotation.x = 0.3 * s; b.castShadow = true; p.add(b); }
      const nub = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), T('#3a7bd5')); nub.position.y = 0.01; p.add(nub); break; }
    case 'bunny': {
      add(new THREE.TorusGeometry(0.33, 0.028, 6, 24, Math.PI), T('#ff9ec4'), 0, -0.2, 0.02);
      for (const s of [-1, 1]) {
        const e = new THREE.Group(); e.position.set(0.13 * s, 0.06, 0.02); e.rotation.z = s > 0 ? -0.55 : 0.12; g.add(e);
        const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 4, 10), T('#f6f2ee')); o.scale.z = 0.5; o.position.y = 0.22; o.castShadow = true; e.add(o);
        const n = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.24, 4, 8), T('#ffa8c8')); n.scale.z = 0.3; n.position.set(0, 0.22, 0.03); e.add(n);
        if (s > 0) e.userData.ear = true;
      } break; }
    case 'pirate': {
      const blk = T('#22222a', { double: true });
      add(new THREE.SphereGeometry(0.31, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), blk, 0, 0, 0).scale.y = 0.7;
      add(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 24), blk, 0, 0.02, 0).scale.z = 0.7;
      for (const s of [-1, 1]) { const f = add(new THREE.CircleGeometry(0.44, 24, 0, Math.PI), blk, 0, 0.02, 0.16 * s, -0.32 * s); f.scale.y = 0.68; }
      add(new THREE.TorusGeometry(0.44, 0.014, 4, 24, Math.PI), T('#ffcc33'), 0, 0.03, 0.163, -0.32).scale.y = 0.68;
      const bone = T('#f4f0e6');
      add(new THREE.SphereGeometry(0.055, 10, 8), bone, 0, 0.16, 0.13);
      for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.012, 0.13, 2, 4), bone, 0, 0.09, 0.16, -0.32, 0, 0.8 * s);
      break; }
    case 'viking': {
      add(new THREE.SphereGeometry(0.35, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#a9b3bf'), 0, -0.05, 0).scale.y = 0.95;
      add(new THREE.TorusGeometry(0.345, 0.04, 6, 26), T('#c99a32'), 0, -0.03, 0, Math.PI / 2);
      add(new THREE.TorusGeometry(0.335, 0.032, 6, 20, Math.PI), T('#c99a32'), 0, -0.05, 0, 0, Math.PI / 2).scale.y = 0.95;
      for (const s of [-1, 1]) {
        add(new THREE.ConeGeometry(0.075, 0.26, 10), T('#f3ead2'), 0.36 * s, 0.13, 0, 0, 0, -1.05 * s);
        add(new THREE.ConeGeometry(0.045, 0.16, 8), T('#f3ead2'), 0.47 * s, 0.31, 0, 0, 0, -0.25 * s);
      } break; }
    case 'halo': {
      const h = add(new THREE.TorusGeometry(0.24, 0.035, 8, 30), T('#ffe27a', { emissive: '#ffbf1a', ei: 0.9 }), 0, 0.32, 0, Math.PI / 2);
      h.castShadow = false; h.userData.bob = 0.32; break; }
    case 'crown': {
      const gold = T('#ffcc33', { emissive: '#7a5200', ei: 0.35 });
      add(new THREE.CylinderGeometry(0.27, 0.25, 0.16, 18, 1, true), T('#ffcc33', { double: true, emissive: '#7a5200', ei: 0.35 }), 0, 0.08, 0);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.ConeGeometry(0.06, 0.16, 6), gold, Math.sin(a) * 0.25, 0.23, Math.cos(a) * 0.25); add(new THREE.SphereGeometry(0.03, 6, 6), gold, Math.sin(a) * 0.25, 0.32, Math.cos(a) * 0.25); }
      add(new THREE.OctahedronGeometry(0.06), T('#ff3a6a', { emissive: '#ff3a6a', ei: 0.4 }), 0, 0.1, 0.265); break; }
  }
  return g;
}

// ---------- the Bean ----------
let NEXT_ID = 1;
// shared body shapes: 2 = full detail, 1 = lighter (Ultra Fast)
const BODY_GEO = {}; let DETAIL = 2;
const bodyGeo = l => BODY_GEO[l] || (BODY_GEO[l] = l === 2 ? beanGeometry({}) : beanGeometry({}, 18, 13));
const ALL = new Set();
export function setBeanDetail(l) {
  DETAIL = l;
  for (const b of [...ALL]) { let o = b.root; while (o.parent) o = o.parent; if (!o.isScene) { ALL.delete(b); continue; } b.mesh.geometry = bodyGeo(l); }
}
export class Bean {
  // o: { variety, look:{hat,glasses,scarf,boots,backpack,gloves}, scale, mustache, coat, sleepy, ring, c1, c2 }
  constructor(o = {}) {
    this.id = NEXT_ID++; this.o = o;
    this.root = new THREE.Group();                 // feet on the ground, rotation.y = facing
    this.pivot = new THREE.Group(); this.pivot.position.y = 0.2; this.root.add(this.pivot);
    this.body = new THREE.Group(); this.pivot.add(this.body);   // origin at the bottom of the bean, squashes
    const geo = bodyGeo(DETAIL), pf = geo.userData.pf; this.pf = pf; ALL.add(this);
    this.mat = new THREE.MeshToonMaterial({ gradientMap: toonGradient() });
    this.limbMat = new THREE.MeshToonMaterial({ gradientMap: toonGradient() });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true; this.body.add(this.mesh);
    this.buildFace();
    // arms (pivot at the shoulder) with round hands
    const vs = 0.47, sy = vs * pf.H, sx = pf.r(vs) + 0.01;
    this.arms = [-1, 1].map(s => {
      const a = new THREE.Group(); a.position.set(sx * s, sy, pf.bz(vs) * 0.6);
      const m = new THREE.Mesh(G.arm, this.limbMat); m.position.y = -0.15; m.castShadow = true; a.add(m);
      const h = new THREE.Mesh(G.hand, this.limbMat); h.position.y = -0.3; h.castShadow = true; a.add(h);
      const grip = new THREE.Group(); grip.position.y = -0.3; a.add(grip);
      a.userData = { s, hand: h, grip };
      this.body.add(a); return a;
    });
    this.legs = [-1, 1].map(s => {
      const l = new THREE.Group(); l.position.set(0.17 * s, 0.06, 0.02);
      const m = new THREE.Mesh(G.leg, this.limbMat); m.position.y = -0.1; m.castShadow = true; l.add(m);
      const f = new THREE.Mesh(G.foot, this.limbMat); f.position.set(0, -0.2, 0.05); f.scale.set(0.1, 0.065, 0.14); f.castShadow = true; l.add(f);
      l.userData = { foot: f, leg: m };
      this.pivot.add(l); return l;
    });
    // accessories hang off these
    this.hatSlot = new THREE.Group(); this.hatSlot.position.set(0, pf.H - 0.07, pf.bz(0.95) * 0.5); this.hatSlot.rotation.x = -0.12; this.body.add(this.hatSlot);
    this.acc = new THREE.Group(); this.body.add(this.acc);
    // a soft round shadow, and the white ring the player stands in
    this.blob = new THREE.Mesh(G.blob, M.blob); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.02; this.blob.renderOrder = 1; fxLayer(this.blob); this.root.add(this.blob);
    if (o.ring) { this.ring = new THREE.Mesh(G.ring, M.ring); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.03; fxLayer(this.ring); this.root.add(this.ring); }
    this.hold = null; this.holdName = ''; this.carryObj = null;
    // animation state
    this.t = Math.random() * 10; this.phase = 0; this.sq = 1; this.sqV = 0; this.wasGround = true;
    this.blinkT = 1 + Math.random() * 3; this.lookT = 0; this.gaze = new THREE.Vector2(); this.lookTo = new THREE.Vector2();
    this.act = null; this.actT = 0; this.actW = 0; this.expr = 'smile'; this.exprT = 0; this.talk = 0; this.idleT = 0; this.fidget = null;
    this.cur = { aLx: 0, aLz: 0.15, aRx: 0, aRz: 0.15, lL: 0, lR: 0, lean: 0, roll: 0, twist: 0, bob: 0, py: 0 };
    if (o.scale) this.root.scale.setScalar(o.scale);
    this.setLook(o.variety || 'pinto', o.look || {});
  }

  buildFace() {
    const pf = this.pf, f = this.face = new THREE.Group(); this.body.add(f);
    const ev = 0.645, ey = ev * pf.H, ex = 0.15;
    // where a point on the face sits on the bean surface, and which way the surface faces there
    const surf = (x, v) => { const r = pf.r(v), a = Math.asin(clamp(x / r, -1, 1)); return new THREE.Vector3(Math.sin(a) * r, v * pf.H, Math.cos(a) * r * pf.depth + pf.bz(v)); };
    const orient = (o, x, v) => { const p = surf(x, v); o.position.copy(p); const r = pf.r(v); o.rotation.set(-(v - 0.5) * 1.0, Math.asin(clamp(x / r, -1, 1)) * 0.9, 0); };
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); orient(e, ex * s, ev);
      const open = new THREE.Group(); e.add(open);
      const w = new THREE.Mesh(G.eyeW, M.white); w.scale.set(0.115, 0.15, 0.042); open.add(w);
      const iris = new THREE.Group(); iris.position.z = 0.034; open.add(iris);
      const ir = new THREE.Mesh(G.iris, M.iris); ir.scale.set(0.074, 0.1, 0.026); iris.add(ir);
      const sh1 = new THREE.Mesh(G.shine, M.shine); sh1.scale.set(0.026, 0.03, 0.01); sh1.position.set(-0.022, 0.034, 0.03); iris.add(sh1);
      const sh2 = new THREE.Mesh(G.shine, M.shine); sh2.scale.set(0.012, 0.012, 0.008); sh2.position.set(0.024, -0.03, 0.03); iris.add(sh2);
      fxLayer(sh1); fxLayer(sh2);
      const closed = new THREE.Mesh(G.arc, M.ink); closed.position.z = 0.015; closed.visible = false; e.add(closed);
      const brow = new THREE.Mesh(G.brow, M.ink); brow.position.set(0, 0.19, 0.01); e.add(brow);
      e.userData = { open, iris, closed, brow, s };
      f.add(e); this.eyes.push(e);
    }
    // mouths
    const mg = new THREE.Group(); orient(mg, 0, 0.465); f.add(mg); this.mouthG = mg;
    const smile = new THREE.Mesh(G.mouthArc, M.ink); smile.rotation.z = Math.PI; smile.position.y = 0.03; mg.add(smile);
    const frown = new THREE.Mesh(G.mouthArc, M.ink); frown.position.y = -0.03; frown.scale.set(0.8, 0.7, 1); mg.add(frown);
    const grin = new THREE.Group(); mg.add(grin);
    const gm = new THREE.Mesh(G.half, M.mouth); gm.position.z = 0.004; grin.add(gm);
    const tg = new THREE.Mesh(G.tongue, M.tongue); tg.position.set(0, -0.045, 0.008); tg.scale.y = 0.6; grin.add(tg);
    const o = new THREE.Mesh(G.disc, M.mouth); o.scale.set(0.04, 0.05, 1); o.position.z = 0.004; mg.add(o);
    const flat = new THREE.Mesh(G.brow, M.ink); flat.scale.set(1.2, 1, 1); mg.add(flat);
    this.mouths = { smile, frown, grin, o, flat };
    // rosy cheeks
    this.cheeks = [-1, 1].map(s => { const c = new THREE.Mesh(G.disc, M.cheek); orient(c, 0.27 * s, 0.53); c.scale.set(0.06, 0.035, 1); c.position.z += 0.004; fxLayer(c); f.add(c); return c; });
    this.surf = surf; this.orient = orient;
  }

  setLook(variety, look = {}) {
    const V = VARIETIES[variety] || VARIETIES.pinto;
    this.variety = variety; this.look = Object.assign({ hat: 'none', glasses: 'none', scarf: 'none', boots: 'none', backpack: 'none', gloves: 'none' }, look);
    const c1 = this.o.c1 || V.c1, c2 = this.o.c2 || V.c2;
    this.glowy = V.pattern === 'stars'; this.rainbowy = V.pattern === 'rainbow'; this.goldy = V.pattern === 'gold';
    if (this.o.solid) {
      // the player: one clean colour, arms and legs too
      this.mat.map = null; this.mat.emissiveMap = null; this.mat.color.set(c1); this.mat.needsUpdate = true;
      this.mat.emissive.set(this.goldy ? '#5a3a00' : this.glowy ? '#3a4aa8' : '#000000'); this.mat.emissiveIntensity = this.goldy ? 0.35 : 0;
      this.limbBase = new THREE.Color(c1); this.limbMat.color.copy(this.limbBase);
    } else {
      this.mat.color.set('#ffffff');
      this.mat.map = skinTexture(variety, c1, c2); this.mat.needsUpdate = true;
      this.mat.emissive.set(V.pattern === 'gold' ? '#5a3a00' : V.pattern === 'stars' ? '#1a2a6a' : '#000000');
      this.mat.emissiveIntensity = V.pattern === 'gold' ? 0.35 : 0.2;
      if (V.pattern === 'stars') { this.mat.emissiveMap = this.mat.map; this.mat.emissive.set('#ffffff'); this.mat.emissiveIntensity = 0; } else this.mat.emissiveMap = null;
      this.limbBase = shade(V.pattern === 'rainbow' ? '#ff7aa8' : V.pattern === 'stars' ? '#27306a' : c1, -0.1);
      this.limbMat.color.copy(this.limbBase);
    }
    // clear old accessories
    for (const c of [...this.hatSlot.children]) c.removeFromParent();
    for (const c of [...this.acc.children]) c.removeFromParent();
    this.flop = null; this.rocket = null; this.spin = null; this.bobber = null; this.ear = null; this.wings = null;
    const L = this.look, pf = this.pf;
    if (L.hat !== 'none') { const h = buildHat(L.hat); this.hatSlot.add(h); h.traverse(m => { if (m.userData.flop) this.flop = m; if (m.userData.spin) this.spin = m; if (m.userData.bob) this.bobber = m; if (m.userData.ear) this.ear = m; }); }
    // glasses
    if (L.glasses !== 'none') {
      const g = new THREE.Group(); this.orient(g, 0, 0.645); g.position.z += 0.03; this.acc.add(g);
      const frame = T({ monocle: '#ffcc33', star: '#ff5ab0', goggles: '#4a4f5a', heart: '#ff3f86', threed: '#f4f4f4' }[L.glasses] || '#2a2a34');
      for (const s of (L.glasses === 'monocle' ? [1] : [-1, 1])) {
        if (L.glasses === 'heart') {
          const sh = new THREE.Shape(); sh.moveTo(0, -0.11); sh.bezierCurveTo(0.04, -0.07, 0.14, -0.02, 0.13, 0.045); sh.bezierCurveTo(0.12, 0.11, 0.04, 0.12, 0, 0.065); sh.bezierCurveTo(-0.04, 0.12, -0.12, 0.11, -0.13, 0.045); sh.bezierCurveTo(-0.14, -0.02, -0.04, -0.07, 0, -0.11);
          const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false, curveSegments: 6 }), frame); m.position.set(0.145 * s, 0, 0); m.rotation.y = 0.3 * s; g.add(m);
        } else if (L.glasses === 'threed') {
          const fr = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.015), frame); fr.position.set(0.14 * s, 0, 0); fr.rotation.y = 0.3 * s; g.add(fr);
          const lens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.105, 0.02), T(s < 0 ? '#ff3346' : '#2fb4ff')); lens.position.set(0.142 * s, 0, 0.004); lens.rotation.y = 0.3 * s; g.add(lens);
        } else if (L.glasses === 'star') {
          const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.055 : 0.13; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
          const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), frame); m.position.set(0.145 * s, 0, 0); g.add(m);
        } else {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(L.glasses === 'goggles' ? 0.11 : 0.1, L.glasses === 'goggles' ? 0.035 : 0.018, 6, 20), frame); ring.position.set(0.145 * s, 0, 0); ring.rotation.y = 0.3 * s; g.add(ring);
          if (L.glasses === 'sun' || L.glasses === 'goggles' || L.glasses === 'disguise') { const lens = new THREE.Mesh(G.disc, L.glasses === 'sun' ? T('#1b1d2a') : T('#9fe0ff', { opacity: L.glasses === 'disguise' ? 0.25 : 0.55 })); lens.scale.setScalar(0.1); lens.position.set(0.145 * s, 0, 0.005); lens.rotation.y = 0.3 * s; g.add(lens); }
        }
      }
      if (L.glasses !== 'monocle') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), frame); b.rotation.z = Math.PI / 2; b.position.y = 0.02; g.add(b); }
      else { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4), frame); ch.position.set(0.22, -0.16, -0.02); ch.rotation.z = 0.3; g.add(ch); }
      if (L.glasses === 'disguise') {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), T('#f2a58a')); this.orient(nose, 0, 0.575); nose.position.z += 0.07; nose.scale.set(0.85, 1, 1.1); this.acc.add(nose);
        for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.11, 3, 8), T('#3a2416')); this.orient(m, 0.075 * s, 0.525); m.rotation.z = (Math.PI / 2 - 0.3) * s; m.position.z += 0.035; this.acc.add(m); }
        const brow = T('#3a2416'); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), brow); b.position.set(0.145 * s, 0.135, 0.01); b.rotation.z = -0.15 * s; g.add(b); }
      }
      if (L.glasses === 'goggles') { const band = new THREE.Mesh(new THREE.TorusGeometry(pf.r(0.665) * 1.02, 0.03, 6, 30), T('#4a4f5a')); band.rotation.x = Math.PI / 2; band.scale.y = pf.depth; band.position.set(0, 0.665 * pf.H, pf.bz(0.665)); this.acc.add(band); }
    }
    // scarf: a ring around the "neck" with a tail
    if (L.scarf === 'bowtie') {
      const v = 0.4, bt = new THREE.Group(); bt.position.set(0, v * pf.H, pf.front(v) + 0.025); this.acc.add(bt);
      for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 4), T('#d63a6a')); c.rotation.set(0, 0, Math.PI / 2 * s); c.scale.z = 0.45; c.position.x = 0.085 * s; bt.add(c); }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), T('#a8264f')); knot.scale.z = 0.7; bt.add(knot);
      this.scarfTail = null;
    } else if (L.scarf !== 'none') {
      const col = { red: '#e8423a', striped: '#3a7bd5', rainbow: '#ff5ab0' }[L.scarf];
      const v = 0.4, r = pf.r(v) + 0.02, tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 30), T(col)); tor.rotation.x = Math.PI / 2; tor.scale.y = pf.depth; tor.position.set(0, v * pf.H, pf.bz(v)); this.acc.add(tor);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.05), T(L.scarf === 'striped' ? '#ffffff' : L.scarf === 'rainbow' ? '#5ad1ff' : col)); tail.position.set(0.18, v * pf.H - 0.14, pf.front(v) + 0.03); tail.rotation.z = 0.2; this.acc.add(tail);
      this.scarfTail = tail;
    } else this.scarfTail = null;
    // backpack on the back
    if (L.backpack !== 'none') {
      const v = 0.45, z = -pf.r(v) * pf.depth + pf.bz(v) - 0.08, bp = new THREE.Group(); bp.position.set(0, v * pf.H, z); this.acc.add(bp);
      if (L.backpack === 'leaf') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), T('#4caf50')); m.scale.set(1, 1.25, 0.35); bp.add(m); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 4), T('#2f7a32')); bp.add(st); }
      else if (L.backpack === 'bean') { const m = new THREE.Mesh(beanGeometry({ H: 0.45, rb: 0.2, rt: 0.17, bend: 0.03 }, 16, 10), T('#e8523a')); m.position.y = -0.22; m.rotation.y = Math.PI; bp.add(m); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), T('#ffd23a')); fl.position.set(0, 0.06, -0.17); bp.add(fl); }
      else if (L.backpack === 'wings') {
        const wm = T('#bfe6ff', { opacity: 0.75, double: true, emissive: '#7fcfff', ei: 0.3 }), edge = T('#ff8ad0', { double: true });
        bp.position.z -= 0.02; this.wings = [];
        for (const s of [-1, 1]) {
          const w = new THREE.Group(); w.position.x = 0.04 * s; bp.add(w);
          for (const [y, sc, r] of [[0.13, 1, 0.45], [-0.12, 0.68, -0.4]]) {
            const m = new THREE.Mesh(G.disc, wm); m.scale.set(0.27 * sc, 0.17 * sc, 1); m.position.set(0.25 * s * sc, y, 0); m.rotation.set(0, Math.PI, r * s); w.add(m);
            const d = new THREE.Mesh(G.disc, edge); d.scale.set(0.07 * sc, 0.07 * sc, 1); d.position.set(0.36 * s * sc, y + 0.03 * Math.sign(y), -0.005); d.rotation.y = Math.PI; w.add(d);
          }
          w.userData.s = s; this.wings.push(w);
        }
      }
      else if (L.backpack === 'rocket') {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 12), T('#e8e8ee')); bp.add(m);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 12), T('#e8423a')); nose.position.y = 0.35; bp.add(nose);
        for (const s of [-1, 1]) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.16), T('#e8423a')); fin.position.set(0.13 * s, -0.2, 0); bp.add(fin); }
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 10), new THREE.MeshBasicMaterial({ color: 0xffa531 })); fl.rotation.x = Math.PI; fl.position.y = -0.42; fxLayer(fl); bp.add(fl); this.rocket = fl;
      }
    }
    // gloves and boots recolour the hands and feet
    const handCol = L.gloves === 'garden' ? '#5cbf4a' : L.gloves === 'golden' ? '#ffcc33' : null;
    for (const a of this.arms) a.userData.hand.material = handCol ? T(handCol) : this.limbMat;
    const bootCol = { rain: '#ffd23a', sneakers: '#f4f4f4', cowboy: '#8a5530' }[L.boots];
    for (const l of this.legs) {
      l.userData.foot.material = bootCol ? T(bootCol) : this.limbMat;
      l.userData.foot.scale.set(bootCol ? 0.115 : 0.1, bootCol ? 0.08 : 0.065, bootCol ? 0.155 : 0.14);
      l.userData.leg.material = L.boots === 'rain' || L.boots === 'cowboy' ? T(bootCol) : this.limbMat;
    }
    // villager extras
    if (this.o.mustache) {
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.09, 3, 8), T('#f2f2f2')); this.orient(m, 0.06 * s, 0.565); m.rotation.z = (Math.PI / 2 - 0.35) * s; m.position.x += 0.02 * s; this.acc.add(m); }
    }
    if (this.o.coat) {
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(pf.r(0.45) + 0.03, pf.r(0.08) + 0.08, 0.5, 24, 1, true, Math.PI * 0.18, Math.PI * 1.64), T('#ffffff', { double: true }));
      coat.scale.z = pf.depth; coat.position.set(0, 0.25, pf.bz(0.25) * 0.5); this.acc.add(coat);
    }
    if (V.beak) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 10), this.mat); b.position.set(0, pf.H - 0.05, pf.bz(0.95) + 0.12); b.rotation.x = 0.9; this.acc.add(b); }
    this.acc.traverse(m => { if (m.isMesh && m.layers.mask === 1) m.castShadow = true; });
    this.baseEyes = this.o.sleepy ? 'sleepy' : null;
  }

  // the tool or thing in the right hand ('' for none)
  setHold(name, lvl = 1) {
    if (this.holdName === name + lvl) return;
    this.holdName = name + lvl;
    const grip = this.arms[1].userData.grip;
    if (this.hold) this.hold.removeFromParent();
    this.hold = name ? makeProp(name, lvl) : null;
    if (this.hold) { grip.add(this.hold); this.hold.userData.name = name; }
  }
  // something held up over the head (a fresh harvest)
  carry(obj) {
    if (this.carryObj) this.carryObj.removeFromParent();
    this.carryObj = obj;
    if (obj) { obj.position.set(0, this.pf.H + 0.35, 0.05); this.body.add(obj); }
  }

  // play an action: name, { loop, dur, onHit } — returns its length in seconds
  play(name, o = {}) {
    const A = ACTIONS[name]; if (!A) return 0;
    this.act = { name, A, t: 0, dur: o.dur || A.dur, loop: o.loop ?? A.loop, onHit: o.onHit, hit: false, onEnd: o.onEnd };
    if (A.pop) this.sqV += A.pop;
    return this.act.dur;
  }
  stop(name) { if (this.act && (!name || this.act.name === name)) { const e = this.act.onEnd; this.act = null; if (e) e(); } }
  get busy() { return !!(this.act && !this.act.loop); }
  say(expr, dur = 1.5) { this.expr = expr; this.exprT = dur; }
  bounce(k = 1) { this.sqV += 5 * k; }

  // st: { speed, run, grounded, vy, landV, wet, night, talk }
  update(dt, st = {}) {
    this.t += dt;
    const sp = st.speed || 0, grounded = st.grounded !== false, run = clamp(sp / 4.2, 0, 1.6), C = this.cur;
    // squash and stretch: a spring
    if (grounded && !this.wasGround) { const k = Math.min(1, -(st.landV || 0) / 14); this.sqV -= 3 + k * 7; }
    if (!grounded && this.wasGround && (st.vy || 0) > 2) this.sqV += 6;
    this.wasGround = grounded;
    this.sqV += (1 - this.sq) * 260 * dt; this.sqV *= Math.exp(-11 * dt); this.sq += this.sqV * dt;
    // ---- locomotion pose ----
    const P = { aLx: 0, aLz: 0.18, aRx: 0, aRz: 0.18, lL: 0, lR: 0, lean: 0, roll: 0, twist: 0, bob: 0, py: 0, expr: null, sq: 0 };
    if (!grounded) {
      const up = (st.vy || 0) > 0;
      P.lL = -0.9; P.lR = -0.3; P.aLx = P.aRx = up ? -2.4 : -1.2; P.aLz = P.aRz = up ? 0.5 : 1.0 + Math.sin(this.t * 20) * 0.25; P.lean = up ? 0.05 : -0.1; P.expr = up ? 'happy' : 'o';
      this.idleT = 0;
    } else if (sp > 0.3) {
      this.phase += dt * (5.5 + sp * 1.45);
      const s = Math.sin(this.phase), c = Math.cos(this.phase), k = Math.min(1.25, run);
      P.lL = s * 0.85 * k; P.lR = -s * 0.85 * k;
      P.aLx = -s * 0.85 * k - (run > 1.2 ? 0.3 : 0); P.aRx = s * 0.85 * k - (run > 1.2 ? 0.3 : 0);
      P.aLz = P.aRz = 0.2 + (run > 1.2 ? 0.25 : 0);
      P.bob = Math.abs(c) * 0.075 * k; P.lean = 0.08 + 0.14 * clamp(run - 0.3, 0, 1.3); P.roll = s * 0.09 * Math.min(1, k); P.twist = s * 0.12 * k;
      if (run > 1.2) P.expr = 'happy';
      this.idleT = 0;
    } else {
      this.idleT += dt;
      const b = Math.sin(this.t * 2.2);
      P.bob = 0; P.sq = b * 0.018; P.aLz = P.aRz = 0.16 + b * 0.04; P.roll = Math.sin(this.t * 1.1) * 0.025;
      // little fidgets when standing around
      if (!this.act && this.idleT > 6 && !this.fidget && Math.random() < dt * 0.25) this.fidget = { n: st.night ? 'yawn' : ['lookup', 'tap', 'stretch', 'sway'][Math.random() * 4 | 0], t: 0 };
    }
    if (this.fidget) {
      const F = this.fidget; F.t += dt; const k = Math.sin(clamp(F.t / 2, 0, 1) * Math.PI);
      if (F.n === 'lookup') { P.lean = -0.25 * k; this.lookTo.set(0, 0.02); }
      if (F.n === 'tap') { P.lR = -0.3 * Math.max(0, Math.sin(this.t * 12)) * k; P.aLz = P.aRz = 0.5 * k; }
      if (F.n === 'stretch') { P.aLx = P.aRx = -2.9 * k; P.sq = 0.12 * k; P.expr = 'joy'; }
      if (F.n === 'sway') { P.roll = Math.sin(F.t * 4) * 0.15 * k; P.expr = 'happy'; }
      if (F.n === 'yawn') { P.aLx = -2.6 * k; P.lean = -0.15 * k; P.expr = 'o'; P.sq = 0.08 * k; }
      if (F.t > 2 || sp > 0.3 || this.act) this.fidget = null;
    }
    // ---- action layer ----
    let w = 0;
    if (this.act) {
      const a = this.act; a.t += dt;
      let u = a.t / a.dur;
      if (a.A.hit !== undefined && !a.hit && u >= a.A.hit) { a.hit = true; if (a.onHit) a.onHit(); }
      if (u >= 1) { if (a.loop) { a.t -= a.dur; a.hit = false; u = a.t / a.dur; } else { const e = a.onEnd; this.act = null; if (e) e(); u = 1; } }
      if (this.act === a) { w = 1; a.A.f(u, P, this, a.t); }
    }
    // weather reactions: hunched in the rain, shivering in snow
    if (st.cold && !this.act) { P.aLz = P.aRz = 0.05; P.aLx = P.aRx = -0.5; P.roll += Math.sin(this.t * 50) * 0.02; P.expr = P.expr || 'flat'; }
    // ---- blend toward the pose ----
    const k = 16;
    for (const key of ['aLx', 'aLz', 'aRx', 'aRz', 'lL', 'lR', 'lean', 'roll', 'twist', 'bob', 'py']) C[key] = damp(C[key], P[key], w ? 20 : k, dt);
    const sq = clamp(this.sq + P.sq, 0.6, 1.45);
    this.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.pivot.position.y = 0.2 + C.bob + C.py;
    this.pivot.rotation.set(C.lean, C.twist, C.roll);
    const [aL, aR] = this.arms, [lL, lR] = this.legs;
    aL.rotation.set(C.aLx, 0, -C.aLz); aR.rotation.set(C.aRx, 0, C.aRz);
    lL.rotation.x = C.lL; lR.rotation.x = C.lR;
    // ---- face ----
    if (this.exprT > 0) this.exprT -= dt;
    let ex = P.expr || (this.exprT > 0 ? this.expr : null) || this.baseEyes || (st.sad ? 'sad' : 'smile');
    if (st.talk) { this.talk += dt; ex = Math.sin(this.talk * 17) > 0 ? 'grin' : (ex === 'sleepy' ? 'sleepy' : 'smile'); }
    this.setExpr(ex, dt);
    // hat flops, rocket flame, rare bean shimmer
    if (this.flop) this.flop.rotation.z = -0.9 + Math.sin(this.t * 3) * 0.08 + C.roll * 1.5;
    if (this.spin) this.spin.rotation.y += dt * (6 + sp * 3);
    if (this.bobber) this.bobber.position.y = this.bobber.userData.bob + Math.sin(this.t * 2.4) * 0.03;
    if (this.ear) this.ear.rotation.z = -0.55 + Math.sin(this.t * 2.2) * 0.07 - C.roll;
    if (this.wings) { const f = Math.sin(this.t * (sp > 2 ? 14 : 4)) * (sp > 2 ? 0.45 : 0.18); for (const w of this.wings) w.rotation.y = w.userData.s * (0.35 + f); }
    if (this.rocket) { this.rocket.visible = sp > 5; this.rocket.scale.y = 0.8 + Math.random() * 0.5; }
    if (this.scarfTail) this.scarfTail.rotation.x = 0.2 + clamp(sp * 0.08, 0, 0.8) + Math.sin(this.t * 8) * 0.05 * run;
    if (this.rainbowy) { if (this.o.solid) { this.mat.color.setHSL((this.t * 0.08) % 1, 0.75, 0.62); this.limbMat.color.copy(this.mat.color); } else this.mat.map.offset.y = (this.t * 0.15) % 1; }
    if (this.glowy) this.mat.emissiveIntensity = st.night ? 0.8 : 0.15;
    if (this.carryObj) this.carryObj.rotation.y += dt * 2;
  }

  setExpr(ex, dt) {
    const m = this.mouths;
    m.smile.visible = ex === 'smile' || ex === 'sleepy' || ex === 'determined';
    m.grin.visible = ex === 'happy' || ex === 'joy' || ex === 'grin';
    m.o.visible = ex === 'o' || ex === 'surprised';
    m.frown.visible = ex === 'sad';
    m.flat.visible = ex === 'flat';
    m.smile.scale.setScalar(ex === 'sleepy' ? 0.55 : 0.85);
    m.o.scale.set(ex === 'surprised' ? 0.05 : 0.035, ex === 'surprised' ? 0.065 : 0.045, 1);
    // blink
    this.blinkT -= dt;
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3.5;
    const blink = this.blinkT < 0.11;
    const closed = ex === 'joy' || ex === 'sleep' || ex === 'sleepy';
    // look around now and then
    this.lookT -= dt;
    if (this.lookT < 0) { this.lookT = 0.7 + Math.random() * 2.5; this.lookTo.set(Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.03); }
    this.gaze.x = damp(this.gaze.x, this.lookTo.x, 12, dt || 0); this.gaze.y = damp(this.gaze.y, ex === 'sad' ? -0.03 : this.lookTo.y, 12, dt || 0);
    for (const e of this.eyes) {
      const u = e.userData;
      u.open.visible = !closed; u.closed.visible = closed;
      u.closed.rotation.z = ex === 'sleep' || ex === 'sleepy' ? Math.PI : 0;
      u.closed.position.y = ex === 'sleepy' ? 0.01 : 0;
      const big = ex === 'surprised' ? 1.22 : ex === 'determined' ? 0.85 : 1;
      u.open.scale.set(big, blink ? 0.1 : big * (ex === 'determined' ? 0.72 : 1), 1);
      u.iris.position.x = this.gaze.x; u.iris.position.y = this.gaze.y;
      // brows
      const s = u.s;
      u.brow.position.y = ex === 'surprised' ? 0.225 : ex === 'sad' ? 0.185 : 0.19;
      u.brow.rotation.z = ex === 'sad' ? -0.45 * s : ex === 'determined' ? 0.4 * s : ex === 'happy' || ex === 'joy' ? -0.1 * s : 0;
    }
  }

  dispose() { this.root.removeFromParent(); ALL.delete(this); }
}

// ---------- the actions ----------
// f(u 0..1, pose, bean, seconds) writes the pose; hit = when the tool lands (0..1)
const S = smooth;
const ACTIONS = {
  till: { dur: 0.6, hit: 0.56, f(u, P) {
    const up = u < 0.42 ? S(0, 0.42, u) : 1 - S(0.42, 0.58, u);
    P.aRx = P.aLx = lerp(-0.6, -2.9, up); P.aLz = P.aRz = 0.1; P.lean = lerp(0.35, -0.2, up); P.sq = u > 0.56 && u < 0.75 ? -0.12 : up * 0.06; P.expr = 'determined';
  } },
  water: { dur: 0.95, hit: 0.3, f(u, P, b) {
    const k = S(0, 0.2, u) * (1 - S(0.85, 1, u));
    P.aRx = -1.15 * k; P.aRz = 0.25; P.aLx = -0.4 * k; P.lean = 0.18 * k; P.roll = -0.06 * k; P.expr = 'happy';
    if (b.hold) b.hold.rotation.x = 0.9 * k;
  } },
  plant: { dur: 0.6, hit: 0.5, f(u, P) {
    const k = Math.sin(u * Math.PI);
    P.lean = 0.55 * k; P.sq = -0.18 * k; P.aRx = -0.6 * k; P.aRz = 0.05; P.aLx = -0.3 * k; P.lL = -0.3 * k; P.lR = -0.3 * k; P.expr = 'smile';
  } },
  harvest: { dur: 0.75, hit: 0.5, f(u, P) {
    const dig = u < 0.45 ? S(0, 0.3, u) : 0, pull = S(0.4, 0.55, u) * (1 - S(0.8, 1, u));
    P.lean = 0.5 * dig - 0.15 * pull; P.sq = -0.2 * dig + 0.22 * pull; P.aLx = P.aRx = lerp(-0.5 * dig, -2.9, pull); P.aLz = P.aRz = lerp(0.1, 0.35, pull);
    P.expr = u < 0.45 ? 'determined' : 'joy';
  } },
  carry: { dur: 0.8, f(u, P) { P.aLx = P.aRx = -2.9; P.aLz = P.aRz = 0.35; P.expr = 'joy'; P.py = Math.abs(Math.sin(u * Math.PI * 2)) * 0.05; } },
  fert: { dur: 0.7, hit: 0.35, f(u, P, b, t) { P.aRx = -1.0; P.aRz = 0.3 + Math.sin(t * 30) * 0.2; P.lean = 0.2; P.expr = 'happy'; } },
  pet: { dur: 1.0, hit: 0.3, f(u, P, b, t) { P.lean = 0.35; P.aRx = -1.1 + Math.sin(t * 14) * 0.25; P.aRz = 0.2; P.expr = 'joy'; } },
  refill: { dur: 0.8, hit: 0.5, f(u, P, b) { const k = Math.sin(u * Math.PI); P.lean = 0.45 * k; P.aRx = -0.4; P.sq = -0.1 * k; P.expr = 'smile'; if (b.hold) b.hold.rotation.x = -0.5 * k; } },
  sell: { dur: 0.8, hit: 0.5, f(u, P) { const k = Math.sin(u * Math.PI); P.aRx = P.aLx = -1.4 * k; P.lean = 0.12 * k; P.expr = u > 0.5 ? 'joy' : 'happy'; P.py = u > 0.5 ? Math.sin((u - 0.5) * 2 * Math.PI) * 0.12 : 0; } },
  wave: { dur: 1.3, f(u, P, b, t) { const k = S(0, 0.15, u) * (1 - S(0.85, 1, u)); P.aRx = -2.8 * k; P.aRz = 0.3 + Math.sin(t * 14) * 0.45 * k; P.roll = Math.sin(t * 7) * 0.06 * k; P.expr = 'happy'; } },
  dance: { dur: 1.6, loop: true, f(u, P, b, t) {
    const s = Math.sin(t * 7.5), c = Math.cos(t * 7.5);
    P.roll = s * 0.22; P.twist = c * 0.3; P.py = Math.abs(s) * 0.12; P.aLx = -1.5 + s * 1.2; P.aRx = -1.5 - s * 1.2; P.aLz = P.aRz = 0.8 + c * 0.3;
    P.lL = Math.max(0, s) * 0.7; P.lR = Math.max(0, -s) * 0.7; P.sq = Math.abs(c) * 0.08; P.expr = Math.sin(t * 2) > 0 ? 'joy' : 'happy';
  } },
  laugh: { dur: 1.5, f(u, P, b, t) { const k = S(0, 0.1, u) * (1 - S(0.85, 1, u)); P.lean = -0.3 * k; P.roll = Math.sin(t * 22) * 0.06 * k; P.sq = Math.abs(Math.sin(t * 22)) * 0.07 * k; P.aLx = P.aRx = -0.6 * k; P.aLz = P.aRz = 0.9 * k; P.expr = 'joy'; } },
  celebrate: { dur: 1.6, pop: 6, f(u, P, b, t) { const j = Math.abs(Math.sin(u * Math.PI * 3)); P.py = j * 0.45; P.aLx = P.aRx = -2.9; P.aLz = P.aRz = 0.5 + Math.sin(t * 16) * 0.25; P.sq = (j > 0.9 ? 0.1 : -0.05); P.lL = -0.5 * j; P.lR = -0.5 * j; P.expr = 'joy'; } },
  surprised: { dur: 0.9, pop: 7, f(u, P) { const k = 1 - S(0.6, 1, u); P.py = Math.sin(clamp(u / 0.4, 0, 1) * Math.PI) * 0.3; P.aLx = P.aRx = -1.2 * k; P.aLz = P.aRz = 1.3 * k; P.lean = -0.2 * k; P.expr = 'surprised'; } },
  sad: { dur: 1.8, f(u, P) { const k = S(0, 0.2, u) * (1 - S(0.85, 1, u)); P.lean = 0.35 * k; P.aLz = P.aRz = 0.02; P.sq = -0.08 * k; P.expr = 'sad'; } },
  sleep: { dur: 3, loop: true, f(u, P, b, t) { P.lean = 0.12 + Math.sin(t * 1.2) * 0.04; P.roll = 0.15; P.sq = Math.sin(t * 1.2) * 0.035 - 0.04; P.aLz = P.aRz = 0.05; P.expr = 'sleep'; } },
  sleepwalk: { dur: 2, loop: true, f(u, P, b, t) { P.aLx = P.aRx = -1.55; P.aLz = P.aRz = 0.08; P.roll = Math.sin(t * 2) * 0.1; P.lean = -0.05; P.expr = 'sleep'; P.lL = Math.sin(t * 4) * 0.4; P.lR = -Math.sin(t * 4) * 0.4; } },
  push: { dur: 0.9, f(u, P) { const k = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5); P.lean = 0.55 * k; P.aLx = P.aRx = -1.3 + 0.6 * k; P.aLz = P.aRz = 0.1; P.sq = -0.15 * k; P.lL = -0.4 * k; P.expr = u < 0.5 ? 'determined' : 'joy'; } },
  sit: { dur: 3, loop: true, f(u, P, b, t) { P.py = -0.18; P.lL = P.lR = -1.5; P.aLx = P.aRx = -0.3; P.sq = Math.sin(t * 2) * 0.015; } },
  fall: { dur: 1.8, f(u, P) {
    const down = S(0, 0.18, u), up = S(0.65, 0.95, u), k = down * (1 - up);
    P.lean = 1.45 * k; P.py = -0.12 * k; P.aLx = P.aRx = -2.6 * k; P.aLz = P.aRz = 0.6 * k; P.lL = P.lR = 0.6 * k; P.sq = u > 0.15 && u < 0.3 ? -0.15 : 0;
    P.expr = u < 0.2 ? 'surprised' : u < 0.7 ? 'sad' : 'flat';
  } },
  slip: { dur: 1.4, f(u, P, b, t) { const k = S(0, 0.1, u) * (1 - S(0.7, 1, u)); P.lean = -0.9 * k; P.py = 0.1 * k; P.lL = -1.4 * k; P.lR = -0.8 * k; P.aLx = P.aRx = -1.8 * k; P.aLz = P.aRz = 1.1 * k + Math.sin(t * 20) * 0.3 * k; P.expr = 'surprised'; } },
  talk: { dur: 2, loop: true, f(u, P, b, t) { P.aRx = -0.5 + Math.sin(t * 3) * 0.25; P.aRz = 0.35; P.roll = Math.sin(t * 2) * 0.03; } },
  work: { dur: 2.4, loop: true, f(u, P, b, t) { P.lean = 0.25; P.aLx = -0.9 + Math.sin(t * 6) * 0.3; P.aRx = -0.9 - Math.sin(t * 6) * 0.3; P.expr = 'determined'; } },
  read: { dur: 3, loop: true, f(u, P, b, t) { P.aLx = P.aRx = -1.1; P.aLz = P.aRz = 0.05; P.lean = 0.15; P.twist = Math.sin(t * 0.8) * 0.1; } },
  eat: { dur: 1.2, f(u, P, b, t) { P.aRx = -2.0; P.aRz = -0.2; P.sq = Math.abs(Math.sin(t * 16)) * 0.05; P.expr = Math.sin(t * 16) > 0 ? 'o' : 'smile'; } }
};
export const ACTION_NAMES = Object.keys(ACTIONS);
