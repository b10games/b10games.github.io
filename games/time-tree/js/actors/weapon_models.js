// How the weapons look, all built from code (the Sproutblade is in weapons.js). In a weapon's own space the hand
// holds it at (0, 0, 0), it runs up along +y, and +x is the way it cuts (so a scythe's blade points along +x and a
// hammer strikes with its +x face). Every model tells the game: base and tip (where its trail hangs), glow(k) (how it
// lights up when charged), tick(dt, t, fight) (what moves by itself: flames, rings, a clock's hand, an eye), pair (the
// one for the left hand) and back (how it hangs on Sprig's back).
import { THREE, worldMat, glowMat, tubeGeo, tint, merge, place, blobGeo, TAU, clamp } from '../core/engine.js';
import { leafGeo } from './bean.js';

const V = THREE.Vector3;
// a flat blade along a path of [x, y, width to the front edge, width to the back edge], with a ridge on both sides
function pathBlade(P, thick, colFn) {
  const pos = [], idx = [], n = P.length, col = colFn ? [] : null, c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], p = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, w1 = p[2], w2 = p[3] ?? p[2], th = thick * Math.min(1, (w1 + w2) / 0.05) * (1 - 0.45 * i / n);
    pos.push(p[0] + nx * w1, p[1] + ny * w1, 0, p[0], p[1], th, p[0] - nx * w2, p[1] - ny * w2, 0, p[0], p[1], -th);
    if (col) for (let k = 0; k < 4; k++) { c.set(colFn(i / (n - 1), k)); col.push(c.r, c.g, c.b); }
  }
  for (let i = 0; i < n - 1; i++) { const a = i * 4, b = a + 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, a + k2, a + k2, b + k, b + k2); } }
  // (closed at both ends)
  idx.push(0, 1, 2, 0, 2, 3); const e = (n - 1) * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}
const cyl = (r1, r2, h, y = 0, seg = 10) => new THREE.CylinderGeometry(r1, r2, h, seg).translate(0, y, 0);
const ball = (r, x, y, z, sy = 1) => new THREE.SphereGeometry(r, 12, 9).scale(1, sy, 1).translate(x, y, z);
const ringG = (r, t, y = 0, seg = 28) => new THREE.TorusGeometry(r, t, 7, seg).rotateX(Math.PI / 2).translate(0, y, 0);
// a wrap round a handle: a thin cord winding from y0 to y1
function wrapGeo(r, y0, y1, turns, t = 0.008) { const p = []; for (let k = 0; k <= turns * 10; k++) { const u = k / (turns * 10), a = u * TAU * turns; p.push([Math.cos(a) * r, y0 + (y1 - y0) * u, Math.sin(a) * r, t]); } return tubeGeo(p, 5); }
// a round glow, brightest in the middle and gone at the edge (sx, sy: how wide and tall)
function haloGeo(sx, sy, seg = 26) {
  const pos = [0, 0, 0], col = [1, 1, 1], idx = [];
  for (const [r, c] of [[0.45, 0.36], [1, 0]]) for (let k = 0; k < seg; k++) { const a = k / seg * TAU; pos.push(Math.sin(a) * sx * r, Math.cos(a) * sy * r, 0); col.push(c, c, c); }
  for (let k = 0; k < seg; k++) { const n = (k + 1) % seg; idx.push(0, 1 + k, 1 + n, 1 + k, 1 + seg + k, 1 + n, 1 + n, 1 + seg + k, 1 + seg + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const haloMat = (c, o) => glowMat(c, { add: true, opacity: o, double: true, vc: true });
function mesh(parts, mat, shadow = true) { const m = new THREE.Mesh(Array.isArray(parts) ? merge(parts) : parts, mat); m.castShadow = shadow; return m; }
const solid = (o = {}) => worldMat(Object.assign({ vc: true, wrap: 0.5, rim: 0.9 }, o));
function done(g, base, tip, o = {}) {
  const u = g.userData; u.base = new V(...base); u.tip = new V(...tip); Object.assign(u, o);
  const list = o.shine || []; const was = list.map(m => m.emissiveIntensity !== undefined && !m.isMeshBasicMaterial ? m.emissiveIntensity : 0);
  u.glow = o.glow || ((k) => { list.forEach((m, i) => { if (!m.isMeshBasicMaterial) m.emissiveIntensity = was[i] * (1 + k * 2.2); }); if (u.core) u.core.scale.set(1 + k * 1.2, 1, 1 + k * 1.2); });
  return g;
}

const MAKE = {
  // ---------- Bramble's second-best hammer: ash wood, an iron head with brass bands, a lucky horseshoe ----------
  oldfaithful() {
    const g = new THREE.Group(), P = [];
    P.push(tint(cyl(0.03, 0.036, 1.5, 0.2), '#a9764a'), tint(wrapGeo(0.036, -0.16, 0.16, 7, 0.012), '#5a3422'), tint(wrapGeo(0.036, -0.5, -0.24, 5, 0.012), '#5a3422'), tint(ball(0.052, 0, -0.56, 0), '#c99a4a'));
    const head = new THREE.CylinderGeometry(0.17, 0.17, 0.5, 8, 1); head.rotateY(Math.PI / 8); head.rotateZ(Math.PI / 2); head.translate(0, 0.98, 0); P.push(tint(head, '#5b606c'));
    for (const s of [-1, 1]) {
      const cap = new THREE.CylinderGeometry(s > 0 ? 0.185 : 0.2, s > 0 ? 0.2 : 0.185, 0.11, 8, 1); cap.rotateY(Math.PI / 8); cap.rotateZ(Math.PI / 2); cap.translate(s * 0.29, 0.98, 0); P.push(tint(cap, '#7c8290'));
      const band = new THREE.CylinderGeometry(0.182, 0.182, 0.045, 8, 1); band.rotateY(Math.PI / 8); band.rotateZ(Math.PI / 2); band.translate(s * 0.15, 0.98, 0); P.push(tint(band, '#d6a542'));
      for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; P.push(tint(ball(0.016, s * 0.15, 0.98 + Math.cos(a) * 0.17, Math.sin(a) * 0.17), '#f0cc74')); }
    }
    P.push(tint(cyl(0.05, 0.05, 0.42, 0.98, 8), '#c08a56'), tint(ball(0.052, 0, 1.2, 0, 0.5), '#d9b06a'));
    // the horseshoe, nailed on the flat of the head
    for (const s of [-1, 1]) { const h = new THREE.TorusGeometry(0.085, 0.02, 6, 18, Math.PI * 1.45); h.rotateZ(-Math.PI * 0.225); h.translate(0, 0.98, s * 0.17); P.push(tint(h, '#cfd6e2')); }
    g.add(mesh(P, solid({ rim: 1.1 })));
    return done(g, [0, 0.5, 0], [0, 1.2, 0], { back: { rot: [0.1, 0, 0.75], pos: [0.1, -0.28, -0.1] } });
  },
  // ---------- a briar that never went out: charred thorns, a glowing edge, small flames ----------
  cinderbriar() {
    const g = new THREE.Group(), W = [], bend = (t) => 0.02 + t * t * 0.2;
    const stem = []; for (let k = 0; k <= 12; k++) { const t = k / 12; stem.push([Math.sin(t * 5) * 0.012, -0.17 + t * 0.34, Math.cos(t * 4) * 0.008, 0.032 - t * 0.004]); } W.push(tint(tubeGeo(stem, 7), '#2c1d1a'));
    W.push(tint(wrapGeo(0.034, -0.12, 0.1, 5, 0.009), '#7a2c1c'));
    // the guard: two thorns curling round the hand
    for (const s of [-1, 1]) { const p = []; for (let k = 0; k <= 8; k++) { const t = k / 8; p.push([s * (0.02 + t * 0.14), 0.15 + Math.sin(t * 2.2) * 0.05 - t * t * 0.1 * s, 0, 0.024 * (1 - t * 0.85)]); } W.push(tint(tubeGeo(p, 6), '#2a1a18')); }
    // the back of the blade: a charred branch with thorns
    const br = []; for (let k = 0; k <= 14; k++) { const t = k / 14; br.push([bend(t) - 0.04 + Math.sin(t * 9) * 0.006, 0.14 + t * 0.84, Math.sin(t * 7) * 0.006, 0.03 * (1 - t * 0.8)]); } W.push(tint(tubeGeo(br, 6), '#33211d'));
    for (let k = 0; k < 7; k++) { const t = 0.08 + k * 0.125, c = new THREE.ConeGeometry(0.016, 0.1 - k * 0.006, 5); c.rotateZ(Math.PI / 2 + 0.5); c.translate(bend(t) - 0.09, 0.14 + t * 0.84, (k % 2 ? 1 : -1) * 0.012); W.push(tint(c, '#4a2a20')); }
    g.add(mesh(W, solid({ emissive: '#5a1406', ei: 0.35 })));
    // the edge: glowing like iron out of the forge, white-hot along the cut
    const P = []; for (let k = 0; k <= 16; k++) { const t = k / 16; P.push([bend(t), 0.15 + t * 0.87, 0.062 * Math.pow(Math.sin(Math.PI * (0.14 + t * 0.86)), 0.6) * (1 - t * 0.35), 0.03 * (1 - t)]); }
    const blade = mesh(pathBlade(P, 0.018, (t, k) => k === 0 ? '#ffe9b0' : k === 2 ? '#8a2410' : '#ff7a2a'), worldMat({ vc: true, wrap: 0.8, emissive: '#ff5a14', ei: 0.9, rim: 1.4 })); g.add(blade);
    const core = mesh(pathBlade(P.map(p => [p[0] + p[2] * 0.72, p[1], 0.007, 0.007]), 0.02), glowMat('#ffd27a', { k: 2.2 }), false); g.add(core);
    // small flames that lick along the back
    const fm = glowMat('#ff8a2a', { add: true, opacity: 0.75, double: true, k: 1.5 }), fg = leafGeo(0.2, 0.05, 0, 0.1, 6), flames = [];
    for (let k = 0; k < 6; k++) { const t = 0.16 + k * 0.15, f = new THREE.Mesh(fg, fm); f.position.set(bend(t) - 0.03, 0.14 + t * 0.84, 0); f.rotation.set(0, k * 1.1, 0.5); g.add(f); flames.push(f); }
    return done(g, [0.03, 0.2, 0], [0.22, 1.02, 0], { shine: [blade.material], tick: (dt, t) => { flames.forEach((f, i) => { const s = 0.65 + Math.sin(t * 13 + i * 2.1) * 0.25 + Math.sin(t * 21 + i) * 0.14; f.scale.set(1, s, 1); f.rotation.z = 0.45 + Math.sin(t * 7 + i * 1.7) * 0.22; }); } });
  },
  // ---------- a walking stick that kept growing ----------
  mossmother() {
    const g = new THREE.Group(), W = [], L = [];
    // two stems twisted round each other, ending in a crook
    for (const s of [0, 1]) { const p = []; for (let k = 0; k <= 26; k++) { const t = k / 26, a = t * 11 + s * Math.PI; p.push([Math.cos(a) * 0.026, -0.78 + t * 1.6, Math.sin(a) * 0.026, 0.03 * (0.75 + t * 0.35)]); } W.push(tint(tubeGeo(p, 6), s ? '#6b4a30' : '#7f5a3a')); }
    const c = []; for (let k = 0; k <= 22; k++) { const t = k / 22, a = -0.4 + t * 5.2, r = 0.19 * (1 - t * 0.62); c.push([Math.sin(a) * r - 0.02, 0.98 - Math.cos(a) * r, Math.sin(t * 3) * 0.02, 0.036 * (1 - t * 0.7)]); } W.push(tint(tubeGeo(c, 7), '#7a5638'));
    for (let k = 0; k < 10; k++) { const t = k / 10, a = k * 2.4, m = blobGeo(0.04 + (k % 3) * 0.012, k + 3, 0, 0.4, 0.6, 1.4); m.deleteAttribute && m.attributes.uv && m.deleteAttribute('uv'); m.translate(Math.cos(a) * 0.04, -0.55 + t * 1.35, Math.sin(a) * 0.04); W.push(tint(m, k % 2 ? '#6fae46' : '#8cc452')); }
    // two mushrooms halfway up
    for (const [x, y, z, r] of [[0.06, 0.3, 0.02, 0.05], [-0.05, 0.22, 0.03, 0.036]]) { W.push(tint(cyl(0.012, 0.016, 0.06, 0, 6).translate(x, y, z), '#f3e6cf'), tint(new THREE.SphereGeometry(r, 10, 6, 0, TAU, 0, Math.PI / 2).translate(x, y + 0.025, z), '#e8604a')); }
    g.add(mesh(W, solid()));
    const lm = worldMat({ color: '#7fd457', double: true, wrap: 0.6, rim: 0.6 });
    for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(leafGeo(0.17, 0.05, 0.3, 0.2, 6), lm); const a = -0.2 + k * 0.85; l.position.set(Math.sin(a) * 0.19 - 0.02, 0.98 - Math.cos(a) * 0.19, 0); l.rotation.set(0.3 * (k % 2 ? 1 : -1), 0, -a - 0.5); g.add(l); }
    // the heart of it: a glowing bud in the crook, and three little bells of light hanging down
    const bud = mesh([ball(0.055, 0.0, 1.0, 0, 1.25)], glowMat('#d6ff8a', { k: 1.9 }), false); g.add(bud);
    const hang = []; for (let k = 0; k < 3; k++) { const h = new THREE.Group(); h.position.set(0.17 - k * 0.05, 1.05 - k * 0.075, 0); h.add(new THREE.Mesh(cyl(0.004, 0.004, 0.09, -0.045, 4), lm)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 6).translate(0, -0.11, 0), glowMat(['#ffb0e0', '#fff0a0', '#a8f0ff'][k], { k: 1.5 })); h.add(f); g.add(h); hang.push(h); }
    return done(g, [0, 0.55, 0], [0, 1.2, 0], { core: bud, glow: (k) => bud.scale.setScalar(1 + k * 0.8), tick: (dt, t) => { hang.forEach((h, i) => { h.rotation.z = Math.sin(t * 3 + i) * 0.35; }); bud.material.color.setRGB(1.6 + Math.sin(t * 2) * 0.25, 1.9 + Math.sin(t * 2) * 0.25, 0.9); }, back: { rot: [0.1, 0, 0.55], pos: [0.06, -0.1, -0.06] } });
  },
  // ---------- a fallen piece of the moon on a farmer's pole ----------
  harvestmoon() {
    const g = new THREE.Group(), W = [], sh = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16; sh.push([Math.sin(t * 3.2) * 0.03, -0.72 + t * 1.86, 0, 0.026 + Math.sin(t * 9) * 0.002]); } W.push(tint(tubeGeo(sh, 7), '#b98a58'));
    W.push(tint(wrapGeo(0.032, -0.14, 0.1, 6, 0.01), '#7a4a2a'), tint(wrapGeo(0.032, -0.48, -0.3, 5, 0.01), '#7a4a2a'), tint(ball(0.045, 0, -0.74, 0), '#e0b45a'));
    // a small sheaf of wheat tied under the blade
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, p = [[Math.cos(a) * 0.03, 0.8, Math.sin(a) * 0.03, 0.006], [Math.cos(a) * 0.05, 0.92, Math.sin(a) * 0.05, 0.006], [Math.cos(a) * 0.1, 1.05, Math.sin(a) * 0.1, 0.013], [Math.cos(a) * 0.12, 1.12, Math.sin(a) * 0.12, 0.004]]; W.push(tint(tubeGeo(p, 5), '#f0c860')); }
    W.push(tint(ringG(0.045, 0.014, 0.86, 18), '#d0503a'));
    g.add(mesh(W, solid()));
    // the crescent
    const P = [], R = 0.56; for (let k = 0; k <= 24; k++) { const t = k / 24, a = 2.75 - t * 2.75, w = 0.135 * Math.pow(Math.sin(Math.PI * (0.05 + t * 0.95)), 0.8); P.push([0.46 + Math.cos(a) * R * 0.98, 0.78 + Math.sin(a) * R * 0.72, w * 0.35, w]); }
    const moon = mesh(pathBlade(P, 0.03, (t, k) => k === 2 ? '#ffffff' : k === 0 ? '#e8d8a0' : '#fff2c4'), worldMat({ vc: true, wrap: 0.9, emissive: '#ffdf8a', ei: 0.6, rim: 1.2 })); g.add(moon);
    const edge = mesh(pathBlade(P.map((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [p[0] - (q[1] - o[1]) / l * p[3] * 0.92, p[1] + (q[0] - o[0]) / l * p[3] * 0.92, 0.006, 0.006]; }), 0.012), glowMat('#fff6cf', { k: 2 }), false); g.add(edge);
    // craters
    const cr = []; for (const [k, r, o] of [[8, 0.03, 0.02], [12, 0.022, -0.02], [15, 0.026, 0.02], [18, 0.015, 0]]) for (const s of [-1, 1]) { const c = new THREE.CircleGeometry(r, 12); if (s < 0) c.rotateY(Math.PI); c.translate(P[k][0] - 0.02, P[k][1] + o - 0.03, s * 0.026); cr.push(tint(c, '#d8c48c')); } g.add(mesh(cr, solid({ emissive: '#a08040', ei: 0.3 }), false));
    return done(g, [0.2, 1.1, 0], [0.98, 0.72, 0], { shine: [moon.material], tick: (dt, t) => { moon.material.emissiveIntensity = moon.material.emissiveIntensity * 0.9 + (0.6 + Math.sin(t * 1.3) * 0.12) * 0.1; }, back: { rot: [0.05, 0, 0.35], pos: [0.05, -0.16, -0.05] } });
  },
  // ---------- the anchor ----------
  tidebreaker() {
    const g = new THREE.Group(), W = [], iron = '#4c6a78', dark = '#33505e';
    W.push(tint(cyl(0.05, 0.042, 1.5, 0.52, 8), iron), tint(wrapGeo(0.046, -0.16, 0.18, 6, 0.017), '#c9a878'), tint(ringG(0.1, 0.022, 0, 22).rotateX(Math.PI / 2).translate(0, -0.34, 0), '#d6a542'));
    // the stock (a guard for the hands), and the crown with its two arms and flukes
    const st = cyl(0.03, 0.03, 0.56, 0, 8); st.rotateZ(Math.PI / 2); st.translate(0, 0.32, 0); W.push(tint(st, dark)); for (const s of [-1, 1]) W.push(tint(ball(0.05, s * 0.29, 0.32, 0), '#d6a542'));
    for (const s of [-1, 1]) {
      const p = []; for (let k = 0; k <= 12; k++) { const t = k / 12, a = t * 1.5; p.push([s * Math.sin(a) * 0.46, 1.28 - (1 - Math.cos(a)) * 0.4 + 0.0, 0, 0.056 * (1 - t * 0.35)]); } W.push(tint(tubeGeo(p, 8), iron));
      const fl = pathBlade([[s * 0.34, 0.98, 0.015, 0.015], [s * 0.45, 0.9, 0.1, 0.1], [s * 0.54, 0.72, 0.001, 0.001]].map(q => [q[0], q[1], q[2], q[3]]), 0.045); W.push(tint(fl, '#6f93a2'));
    }
    W.push(tint(ball(0.085, 0, 1.3, 0), dark));
    for (const [x, y, z, r] of [[0.05, 0.7, 0.03, 0.028], [-0.045, 0.82, 0.02, 0.022], [0.03, 0.95, -0.04, 0.03], [-0.2, 1.24, 0.045, 0.026], [0.24, 1.2, 0.04, 0.022], [0.0, 0.58, 0.05, 0.02]]) W.push(tint(new THREE.ConeGeometry(r, r * 1.2, 7, 1, true).translate(x, y, z), '#e8e0cc'));
    g.add(mesh(W, solid({ rim: 1.2 })));
    // water still running down it: glowing marks and a skin of sea light along the shank
    const m = glowMat('#5fd8ff', { k: 1.7 }), R = []; for (let k = 0; k < 5; k++) { const y = 0.56 + k * 0.14; for (const s of [-1, 1]) { const c = new THREE.TorusGeometry(0.026, 0.006, 5, 12, Math.PI); if (k % 2) c.rotateZ(Math.PI); c.translate(0, y, s * 0.047); R.push(c); } } g.add(mesh(R, m, false));
    const sk = mesh([cyl(0.075, 0.06, 0.9, 0.86, 10)], glowMat('#4ab8ff', { add: true, opacity: 0.16, double: true }), false); g.add(sk);
    return done(g, [0, 0.6, 0], [0.0, 1.36, 0], { core: sk, tick: (dt, t) => { sk.material.opacity = 0.13 + Math.sin(t * 2.6) * 0.05; sk.rotation.y = t * 0.8; }, back: { rot: [0.1, 0, 0.72], pos: [0.12, -0.38, -0.1] } });
  },
  // ---------- two rings the wind can't leave alone ----------
  galecaller() {
    const g = new THREE.Group(), W = [];
    W.push(tint(cyl(0.022, 0.03, 1.66, 0.08, 9), '#f6f0e2')); for (const y of [-0.68, -0.2, 0.14, 0.62]) W.push(tint(ringG(0.032, 0.011, y, 16), '#e8bb55')); W.push(tint(wrapGeo(0.031, -0.14, 0.1, 6, 0.007), '#7ec8e8'), tint(ball(0.04, 0, -0.76, 0, 1.4), '#e8bb55'));
    // a cradle for the rings
    for (const s of [-1, 1]) { const p = []; for (let k = 0; k <= 8; k++) { const t = k / 8; p.push([s * Math.sin(t * 2.0) * 0.09, 0.86 + t * 0.12, 0, 0.018 * (1 - t * 0.7)]); } W.push(tint(tubeGeo(p, 6), '#f6f0e2')); }
    g.add(mesh(W, solid()));
    const hub = new THREE.Group(); hub.position.set(0, 1.12, 0); g.add(hub);
    const r1 = mesh([tint(new THREE.TorusGeometry(0.21, 0.02, 7, 34), '#fffaf0')], solid({ emissive: '#9fe8dc', ei: 0.25 })), r2 = mesh([tint(new THREE.TorusGeometry(0.14, 0.016, 7, 28), '#ffe2a0')], solid({ emissive: '#e8bb55', ei: 0.3 })), orb = mesh([ball(0.05, 0, 0, 0)], glowMat('#d6fff4', { k: 1.8 }), false); hub.add(r1, r2, orb);
    // three feathers on strings
    const fe = [], fm = worldMat({ color: '#a8dcf4', double: true, wrap: 0.7, rim: 0.7 }); for (let k = 0; k < 3; k++) { const h = new THREE.Group(); h.position.set([-0.03, 0.03, 0][k], 0.82 - k * 0.04, [0, 0, 0.03][k]); const l = new THREE.Mesh(leafGeo(0.2, 0.032, 0.2, 0.1, 6), fm); l.rotation.x = Math.PI; l.position.y = -0.05; h.add(l); g.add(h); fe.push(h); }
    return done(g, [0, 0.6, 0], [0, 1.34, 0], { core: orb, glow: (k) => orb.scale.setScalar(1 + k * 1.2), tick: (dt, t, f) => { const s = f ? 5 : 1.6; r1.rotation.x += dt * s; r1.rotation.y += dt * s * 0.7; r2.rotation.y -= dt * s * 1.4; r2.rotation.z += dt * s; fe.forEach((h, i) => { h.rotation.z = Math.sin(t * 2.4 + i * 1.6) * 0.3 + (i - 1) * 0.35; h.rotation.x = Math.sin(t * 1.9 + i) * 0.2; }); }, back: { rot: [0.1, 0, 0.55], pos: [0.06, -0.1, -0.06] } });
  },
  // ---------- the shape the lightning stayed in ----------
  skysplitter() {
    const g = new THREE.Group(), W = [];
    W.push(tint(cyl(0.026, 0.03, 0.26, -0.01, 8), '#3c4668'), tint(wrapGeo(0.031, -0.12, 0.1, 6, 0.008), '#ffcf4a'), tint(ball(0.042, 0, -0.17, 0), '#ffd66b'));
    // a guard like two little clouds
    for (const [x, y, r] of [[0.07, 0.13, 0.05], [0.13, 0.145, 0.038], [-0.07, 0.13, 0.05], [-0.13, 0.145, 0.038], [0, 0.14, 0.055]]) W.push(tint(ball(r, x, y, 0, 0.8), '#c8d4f0'));
    g.add(mesh(W, solid({ rim: 1.3 })));
    const Z = [[0, 0.17, 0.05], [0.05, 0.4, 0.062], [-0.055, 0.43, 0.058], [0.02, 0.66, 0.05], [-0.06, 0.69, 0.045], [0.03, 1.06, 0.001]];
    const P = []; for (let i = 0; i < Z.length - 1; i++) for (let k = 0; k < 4; k++) { const t = k / 4, a = Z[i], b = Z[i + 1]; P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } P.push(Z[Z.length - 1]);
    // (its own outline: front edge and back edge straight across, so the corners stay sharp)
    const bl = (() => { const pos = [], idx = []; P.forEach(p => { const th = 0.02 * Math.min(1, p[2] / 0.03); pos.push(p[0] + p[2], p[1], 0, p[0], p[1], th, p[0] - p[2], p[1], 0, p[0], p[1], -th); }); for (let i = 0; i < P.length - 1; i++) { const a = i * 4, b = a + 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, a + k2, a + k2, b + k, b + k2); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); const n = q.toNonIndexed(); n.computeVertexNormals(); return n; })();
    const blade = mesh(bl, worldMat({ color: '#fff3b0', wrap: 0.8, double: true, emissive: '#ffd21a', ei: 0.95, rim: 1.6 })); g.add(blade);
    const core = mesh(tubeGeo(Z.map((p, i) => [p[0], p[1], 0, i === Z.length - 1 ? 0.002 : 0.012]), 5), glowMat('#ffffff', { k: 2.4 }), false); core.scale.z = 1.9; g.add(core);
    // little arcs that jump about the blade
    const am = glowMat('#bfe0ff', { k: 2.6 }), arcs = []; for (let k = 0; k < 3; k++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 6 * 3), 3)); const m = new THREE.Mesh(geo, am); m.frustumCulled = false; g.add(m); arcs.push({ m, t: k * 0.1 }); }
    const jag = (A) => { const a = A.m.geometry.attributes.position, y = 0.25 + Math.random() * 0.6, s = Math.random() < 0.5 ? 1 : -1, z = (Math.random() - 0.5) * 0.12; let x0 = s * 0.03, y0 = y, z0 = 0, n = 0; for (let i = 0; i < 6; i++) { const x1 = x0 + s * Math.random() * 0.045 * (i < 3 ? 1 : -1), y1 = y0 + 0.04 + Math.random() * 0.03, z1 = z * Math.sin((i + 1) / 6 * Math.PI), w = 0.005; for (const v of [[x0 - w, y0, z0], [x0 + w, y0, z0], [x1 - w, y1, z1], [x0 + w, y0, z0], [x1 + w, y1, z1], [x1 - w, y1, z1]]) a.setXYZ(n++, v[0], v[1], v[2]); x0 = x1; y0 = y1; z0 = z1; } a.needsUpdate = true; };
    arcs.forEach(jag); am.side = THREE.DoubleSide;
    return done(g, [0, 0.2, 0], [0.02, 1.05, 0], { shine: [blade.material], core, tick: (dt, t, f) => { for (const A of arcs) { A.t -= dt * (f ? 2 : 1); A.m.visible = A.t < 0.09; if (A.t <= 0) { A.t = 0.12 + Math.random() * 0.35; jag(A); } } } });
  },
  // ---------- the first sunbeam ----------
  firstray() {
    const g = new THREE.Group(), W = [];
    W.push(tint(cyl(0.02, 0.026, 1.9, 0.14, 9), '#fbf3df')); for (const y of [-0.78, -0.5, 0.18, 0.74, 1.02]) W.push(tint(ringG(0.029, 0.012, y, 16), '#ffc94a')); W.push(tint(wrapGeo(0.028, -0.16, 0.12, 7, 0.007), '#e8a03a'), tint(new THREE.ConeGeometry(0.035, 0.14, 8).rotateX(Math.PI).translate(0, -0.88, 0), '#ffc94a'));
    // a small sun behind the point: a ring with rays
    const sun = []; sun.push(tint(new THREE.TorusGeometry(0.115, 0.016, 7, 30).translate(0, 1.12, 0), '#ffd66b')); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = new THREE.ConeGeometry(0.016, k % 2 ? 0.07 : 0.12, 5); r.rotateZ(-a); r.translate(Math.sin(a) * (0.13 + (k % 2 ? 0.035 : 0.06)), 1.12 + Math.cos(a) * (0.13 + (k % 2 ? 0.035 : 0.06)), 0); sun.push(tint(r, k % 2 ? '#fff0b0' : '#ffc94a')); }
    g.add(mesh(W, solid({ rim: 1.1 }))); const S = mesh(sun, solid({ emissive: '#ffb020', ei: 0.5, rim: 1.2 })); g.add(S);
    const P = [[0, 1.02, 0.02], [0, 1.16, 0.062], [0, 1.28, 0.055], [0, 1.72, 0.0012]], blade = mesh(pathBlade(P, 0.034), worldMat({ color: '#fffbe6', wrap: 0.9, emissive: '#ffd860', ei: 0.85, rim: 1.6 })); g.add(blade);
    const core = mesh(pathBlade([[0, 1.04, 0.01], [0, 1.2, 0.02], [0, 1.64, 0.001]], 0.04), glowMat('#ffffff', { k: 2.2 }), false); g.add(core);
    const halo = new THREE.Mesh(haloGeo(0.42, 0.42), haloMat('#ffd070', 0.5)); halo.position.set(0, 1.14, 0); g.add(halo);
    return done(g, [0, 0.95, 0], [0, 1.74, 0], { shine: [blade.material, S.material], core, tick: (dt, t) => { halo.scale.setScalar(1 + Math.sin(t * 2.4) * 0.08); halo.material.opacity = 0.45 + Math.sin(t * 2.4) * 0.12; }, back: { rot: [0.08, 0, 0.5], pos: [0.12, -0.32, -0.06] } });
  },
  // ---------- the cracked bell on its chain ----------
  oldtoll() {
    const g = new THREE.Group(), W = [];
    W.push(tint(cyl(0.032, 0.038, 0.5, 0.02, 9), '#6a4a34'), tint(wrapGeo(0.039, -0.16, 0.14, 7, 0.01), '#c8b48a'), tint(ringG(0.042, 0.016, 0.26, 18), '#c9943a'), tint(ringG(0.042, 0.016, -0.22, 18), '#c9943a'), tint(ball(0.046, 0, 0.29, 0), '#c9943a'));
    g.add(mesh(W, solid()));
    // chain links (moved every frame, from the handle's end to the bell)
    const N = 9, lm = solid({ rim: 1.3 }), lg = tint(new THREE.TorusGeometry(0.032, 0.011, 6, 12).scale(0.72, 1.25, 1), '#aeb6c4'), links = [];
    for (let k = 0; k < N; k++) { const m = new THREE.Mesh(lg, lm); m.castShadow = true; g.add(m); links.push(m); }
    // the bell, with its crown, its rim, its clapper, and the crack down the side with light in it
    const bell = new THREE.Group(); g.add(bell);
    const pr = [[0.0, 0], [0.07, -0.005], [0.12, -0.035], [0.145, -0.1], [0.155, -0.2], [0.18, -0.29], [0.235, -0.36], [0.245, -0.39], [0.215, -0.395], [0.16, -0.3], [0.135, -0.18], [0.11, -0.08], [0, -0.05]].map(p => new THREE.Vector2(p[0], p[1]));
    const lathe = new THREE.LatheGeometry(pr, 26); lathe.deleteAttribute('uv');
    const B = [tint(lathe, '#b98436'), tint(ringG(0.155, 0.012, -0.2, 26), '#e0b050'), tint(ringG(0.238, 0.016, -0.375, 28), '#e0b050'), tint(new THREE.TorusGeometry(0.045, 0.016, 7, 16).translate(0, 0.035, 0), '#d6a542')];
    const bm = solid({ double: true, rim: 1.3, emissive: '#402408', ei: 0.3 }), body = mesh(B, bm); bell.add(body);
    const cp = []; let a = 0.4; for (let k = 0; k <= 8; k++) { const t = k / 8, r = 0.148 + t * t * 0.09; a += (k % 2 ? 0.14 : -0.12); cp.push([Math.sin(a) * (r + 0.006), -0.08 - t * 0.3, Math.cos(a) * (r + 0.006), 0.007 + t * 0.005]); } const crack = mesh(tubeGeo(cp, 5), glowMat('#ff9ade', { k: 2 }), false); bell.add(crack);
    const clap = new THREE.Group(); clap.add(mesh([tint(cyl(0.01, 0.01, 0.3, -0.18, 6), '#8a8f9c'), tint(ball(0.05, 0, -0.36, 0), '#8a8f9c')], lm)); bell.add(clap);
    // the bell swings by itself: it is pulled along behind the handle, and flies out straight when swung
    const L = 0.95, h = new V(), w = new V(), v = new V(), want = new V(), inv = new THREE.Matrix4(), q = new THREE.Quaternion(), dn = new V(0, -1, 0), dir = new V(); let has = false, sw = 0;
    const u = done(g, [0, 0.9, 0], [0, 1.5, 0], { shine: [bm], back: { rot: [0.2, 0, 0.9], pos: [0.02, 0.1, -0.06], still: true } }).userData;
    u.sim = (dt, swing) => {
      g.updateWorldMatrix(true, false); inv.copy(g.matrixWorld).invert(); h.set(0, 0.3, 0).applyMatrix4(g.matrixWorld); dir.set(0, 1, 0).transformDirection(g.matrixWorld);
      if (!has || w.distanceToSquared(h) > 40) { w.copy(h); w.y -= 0.6; v.set(0, 0, 0); has = true; }
      sw += ((swing ? 1 : 0) - sw) * (1 - Math.exp(-(swing ? 16 : 5) * dt));
      const s = Math.min(dt, 1 / 30); v.y -= 16 * s * (1 - sw * 0.9); v.multiplyScalar(Math.exp(-(1.2 + sw * 3) * s));
      want.copy(h).addScaledVector(dir, L * 0.98); v.addScaledVector(want.sub(w), sw * 190 * s); w.addScaledVector(v, s);
      // (never longer than the chain; slack when it is put away)
      const len = L * (u.stowed ? 0.42 : 1); want.copy(w).sub(h); let d = want.length() || 1e-5; if (d > len) { want.multiplyScalar(len / d); w.copy(h).add(want); const vn = v.dot(want) / (len * len); if (vn > 0) v.addScaledVector(want, -vn); d = len; }
      const loc = w.clone().applyMatrix4(inv); bell.position.copy(loc);
      // it hangs mouth outwards, away from the handle
      const to = loc.clone(); to.y -= 0.3; const l = to.length() || 1; to.multiplyScalar(1 / l); bell.quaternion.copy(q.setFromUnitVectors(dn, to));
      for (let k = 0; k < N; k++) { const t = (k + 0.5) / N, m = links[k]; m.position.set(loc.x * t, 0.3 + (loc.y - 0.3) * t - Math.sin(t * Math.PI) * 0.1 * (1 - d / L), loc.z * t); m.quaternion.setFromUnitVectors(_up, to); m.rotateY(k % 2 ? Math.PI / 2 : 0); }
      clap.rotation.x = Math.sin(performance.now() * 0.02) * 0.3 * Math.min(1, v.length() * 0.2);
      u.base.set(loc.x * 0.75, 0.3 + (loc.y - 0.3) * 0.75, loc.z * 0.75); u.tip.copy(loc).addScaledVector(to, 0.38);
    };
    const wasGlow = u.glow; u.glow = (k) => { wasGlow(k * 1.5); crack.scale.setScalar(1 + k * 0.03); };
    // (somewhere sensible before it ever moves: on the page, in a picture)
    u.pose = () => { bell.position.set(0.22, 0.98, 0); bell.rotation.set(0, 0, 2.6); links.forEach((m, k) => { const t = (k + 0.5) / N; m.position.set(0.22 * t, 0.3 + 0.68 * t, 0); m.rotation.set(0, k % 2 ? Math.PI / 2 : 0, -0.3); }); u.base.set(0.15, 0.8, 0); u.tip.set(0.4, 1.3, 0); }; u.pose();
    return g;
  },
  // ---------- two shards of OPEN LATE ----------
  neonfangs() {
    const one = (c1, c2, letter) => {
      const g = new THREE.Group(), W = [];
      W.push(tint(cyl(0.024, 0.028, 0.2, -0.01, 8), '#23242f'), tint(wrapGeo(0.029, -0.09, 0.07, 5, 0.007), c1), tint(ball(0.032, 0, -0.13, 0), '#4a4d60'));
      const back = pathBlade([[0, 0.1, 0.05, 0.045], [0.0, 0.24, 0.055, 0.06], [0.03, 0.44, 0.05, 0.07], [0.09, 0.66, 0.002, 0.004]], 0.018); W.push(tint(back, '#2b2d3c'));
      for (const y of [0.16, 0.34]) W.push(tint(new THREE.BoxGeometry(0.1, 0.018, 0.05).translate(0, y, 0), '#8a90a4'));
      g.add(mesh(W, solid({ rim: 1.2 })));
      // the glass tube bent along the edge, and a bit of a letter
      const tube = mesh(tubeGeo([[0.05, 0.1, 0, 0.012], [0.062, 0.24, 0, 0.013], [0.088, 0.44, 0, 0.012], [0.1, 0.66, 0, 0.009], [0.03, 0.5, 0, 0.011], [-0.03, 0.34, 0, 0.011], [-0.05, 0.14, 0, 0.01]], 7), glowMat(c1, { k: 2.4 }), false); g.add(tube);
      const L = []; for (const s of [-1, 1]) { const o = letter === 'O' ? new THREE.TorusGeometry(0.032, 0.0075, 6, 18) : new THREE.TorusGeometry(0.03, 0.0075, 6, 14, Math.PI * 1.2).rotateZ(1.6); o.scale(1, 1.4, 1); o.translate(0.012, 0.3, s * 0.03); L.push(o); } g.add(mesh(L, glowMat(c2, { k: 2.2 }), false));
      const halo = new THREE.Mesh(haloGeo(0.2, 0.46), haloMat(c1, 0.4)); halo.position.set(0.04, 0.38, 0); g.add(halo);
      const col = tube.material.color.clone(); let off = 0;
      return done(g, [0, 0.14, 0], [0.1, 0.68, 0], { tube, glow: (k) => { tube.scale.set(1 + k * 0.1, 1, 1 + k * 0.6); }, tick: (dt, t) => { off -= dt; if (Math.random() < dt * 0.9) off = 0.05 + Math.random() * 0.07; tube.material.color.copy(col).multiplyScalar(off > 0 ? 0.35 : 1 + Math.sin(t * 60) * 0.04); halo.material.opacity = off > 0 ? 0.1 : 0.4; } });
    };
    const g = one('#ff5ac8', '#7ff4ff', 'O'), g2 = one('#4af0ff', '#ff9ade', 'C'), t1 = g.userData.tick, t2 = g2.userData.tick, k1 = g.userData.glow, k2 = g2.userData.glow;
    g.userData.pair = g2; g.userData.tick = (dt, t, f) => { t1(dt, t, f); t2(dt, t + 3, f); }; g.userData.glow = (k) => { k1(k); k2(k); }; g.userData.back = { rot: [0, 0, 0.35], pos: [-0.12, 0.12, 0.02] }; g2.userData.back = { rot: [0, Math.PI, 0.35], pos: [0.02, 0.12, -0.04] };
    return g;
  },
  // ---------- ten thousand years of cold ----------
  frostline() {
    const g = new THREE.Group(), W = [];
    W.push(tint(cyl(0.027, 0.03, 0.36, -0.03, 8), '#e8edf6'), tint(new THREE.BoxGeometry(0.17, 0.035, 0.075).translate(0, 0.165, 0), '#b8c4d8'), tint(new THREE.BoxGeometry(0.05, 0.06, 0.06).translate(0, -0.22, 0), '#55607a')); for (let k = 0; k < 5; k++) W.push(tint(new THREE.BoxGeometry(0.06, 0.018, 0.066).translate(0, -0.14 + k * 0.058, 0), k % 2 ? '#55607a' : '#3a4256'));
    // the coolant line that runs from the grip into the blade
    const pipe = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pipe.push([-0.05 - Math.sin(t * Math.PI) * 0.035, -0.2 + t * 0.4, 0, 0.011]); }
    g.add(mesh(W, solid({ rim: 1.1 }))); const pm = glowMat('#7fe8ff', { k: 1.7 }); g.add(mesh(tubeGeo(pipe, 6), pm, false)); g.add(mesh([new THREE.BoxGeometry(0.1, 0.008, 0.08).translate(0, 0.186, 0)], pm, false));
    // clear ice, a little curved, with a white heart
    const P = []; for (let k = 0; k <= 16; k++) { const t = k / 16; P.push([-0.0 - t * t * 0.09, 0.19 + t * 1.12, 0.045 * (t > 0.88 ? (1 - t) / 0.12 : 1) + 0.0008, 0.026 * (t > 0.94 ? (1 - t) / 0.06 : 1)]); }
    const blade = mesh(pathBlade(P, 0.016, (t, k) => k === 0 ? '#ffffff' : k === 2 ? '#7fc8ec' : '#c8f2ff'), worldMat({ vc: true, wrap: 0.9, emissive: '#5ac8f0', ei: 0.5, rim: 2, transparent: true, opacity: 0.86 })); g.add(blade);
    const core = mesh(pathBlade(P.map(p => [p[0], p[1], 0.005, 0.005]).slice(0, 15), 0.02), glowMat('#eaffff', { k: 1.9 }), false); g.add(core);
    // frost flowers near the guard
    const F = []; for (let k = 0; k < 7; k++) { const c = new THREE.ConeGeometry(0.013, 0.07 + (k % 3) * 0.03, 5), a = -1.2 + k * 0.4; c.rotateZ(-a); c.translate(Math.sin(a) * 0.06, 0.2 + Math.cos(a) * 0.04, (k % 2 ? 1 : -1) * 0.018); F.push(tint(c, '#dff8ff')); } g.add(mesh(F, solid({ emissive: '#7fd8f0', ei: 0.4 })));
    return done(g, [0, 0.24, 0], [-0.09, 1.3, 0], { shine: [blade.material], core, tick: (dt, t) => { pm.color.setRGB(0.8 + Math.sin(t * 3) * 0.15, 1.6 + Math.sin(t * 3) * 0.2, 1.9); }, back: { rot: [0, 0, 0], pos: [0.02, -0.14, 0] } });
  },
  // ---------- the loudspeakers of Arcade Pier ----------
  bassline() {
    const one = (side) => {
      const g = new THREE.Group(), W = [], b = (w, h, d, x, y, z, c) => W.push(tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c));
      b(0.34, 0.3, 0.34, 0, 0.04, 0, '#6a4aa8'); b(0.37, 0.05, 0.37, 0, 0.19, 0, '#8a6ad0'); b(0.37, 0.04, 0.37, 0, -0.11, 0, '#8a6ad0'); for (const s of [-1, 1]) { b(0.24, 0.2, 0.012, 0, 0.04, s * 0.172, '#38265e'); for (let k = 0; k < 4; k++) b(0.2, 0.012, 0.014, 0, -0.03 + k * 0.047, s * 0.174, '#ff9a3a'); } for (const x of [-1, 1]) for (const z of [-1, 1]) b(0.05, 0.34, 0.05, x * 0.165, 0.04, z * 0.165, '#ffb84a');
      W.push(tint(cyl(0.11, 0.13, 0.12, -0.18, 10), '#4a3a72'), tint(ringG(0.125, 0.014, -0.2, 20), '#ffb84a')); g.add(mesh(W, solid({ rim: 1.1 })));
      // the cone at the front (it punches out with the beat), its ring, and lights that jump on both sides
      const cone = new THREE.Group(); cone.position.y = 0.2; g.add(cone); cone.add(mesh([tint(new THREE.CylinderGeometry(0.14, 0.06, 0.06, 22, 1, true).translate(0, 0.02, 0), '#1a1524'), tint(ball(0.06, 0, 0, 0, 0.7), '#ff7a3a')], solid({ double: true, emissive: '#5a1c10', ei: 0.5 })));
      const rim = mesh([new THREE.TorusGeometry(0.142, 0.014, 6, 26).rotateX(Math.PI / 2).translate(0, 0.216, 0)], glowMat('#ff9a3a', { k: 2 }), false); g.add(rim);
      const bars = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.2, 0.04).translate(0, 0.1, 0), glowMat(['#ff5ac8', '#ff9a3a', '#ffe14a', '#7dffb0'][k], { k: 1.8 })); m.position.set(s * 0.177, -0.06, -0.09 + k * 0.06); g.add(m); bars.push(m); }
      return done(g, [0, 0.0, 0], [0, 0.34, 0], { cone, bars, glow: (k) => { rim.scale.setScalar(1 + k * 0.12); rim.material.color.set('#ff9a3a').multiplyScalar(2 + k * 2); }, tick: (dt, t) => { const beat = Math.pow(1 - (t * 2 % 1), 3); cone.position.y = 0.2 + beat * 0.045; bars.forEach((m, i) => { m.scale.y = 0.25 + Math.abs(Math.sin(t * (4 + i % 4) + i * 1.7)) * 0.5 + beat * 0.35; }); } });
    };
    const g = one(-1), g2 = one(1), t1 = g.userData.tick, t2 = g2.userData.tick, k1 = g.userData.glow, k2 = g2.userData.glow;
    g.userData.pair = g2; g.userData.tick = (dt, t) => { t1(dt, t); t2(dt, t + 0.25); }; g.userData.glow = (k) => { k1(k); k2(k); };
    g.userData.back = { rot: [0, 0, 0.35], pos: [-0.24, -0.1, 0], k: 0.8 }; g2.userData.back = { rot: [0, 0, 0.35], pos: [0.06, 0.18, 0], k: 0.8 };
    return g;
  },
  // ---------- a good pan, and an egg nobody has managed to get off it ----------
  skillet() {
    const g = new THREE.Group(), W = [];
    W.push(tint(cyl(0.026, 0.032, 0.34, 0.02, 9), '#a8683a'), tint(ball(0.034, 0, -0.16, 0), '#8a5230'), tint(new THREE.TorusGeometry(0.02, 0.007, 6, 12).translate(0, -0.21, 0), '#6a6e7a'), tint(cyl(0.02, 0.024, 0.2, 0.28, 8), '#3a3c46'));
    // the pan stands on edge: its flat bottom looks along +x, the way it hits
    const pr = [[0, 0], [0.2, 0], [0.225, 0.012], [0.265, 0.075], [0.255, 0.08], [0.212, 0.026], [0, 0.02]].map(p => new THREE.Vector2(p[0], p[1])), pan = new THREE.LatheGeometry(pr, 32); pan.deleteAttribute('uv'); pan.rotateZ(Math.PI / 2); pan.translate(0.03, 0.62, 0); W.push(tint(pan, '#3a3c46'));
    g.add(mesh(W, solid({ double: true, rim: 1.4 })));
    const egg = []; const eg = blobGeo(0.13, 5, 2, 0.5, 1, 2.2); eg.scale(0.14, 1, 1); eg.translate(0.0, 0.62, 0); egg.push(tint(eg, '#fffaf0'), tint(new THREE.SphereGeometry(0.052, 14, 10).scale(0.75, 1, 1).translate(-0.022, 0.64, 0.02), '#ffc02a')); g.add(mesh(egg, solid({ emissive: '#7a4a08', ei: 0.18 })));
    return done(g, [0, 0.4, 0], [0, 0.88, 0], { back: { rot: [0, Math.PI / 2, 0], pos: [0.08, 0.02, -0.02] } });
  },
  // ---------- the longest hand of a clock nobody has found ----------
  secondhand() {
    const g = new THREE.Group(), W = [], steel = '#2c3e78', gold = '#e8bb55';
    W.push(tint(cyl(0.03, 0.036, 0.5, -0.06, 9), '#3a2c22'), tint(wrapGeo(0.036, -0.26, 0.14, 9, 0.009), gold), tint(ball(0.06, 0, -0.34, 0), gold));
    // the hand: a long blued-steel leaf, an open ring near its end, and a point like a spade
    const b1 = pathBlade([[0, 0.3, 0.03], [0, 0.46, 0.07], [0, 0.98, 0.04], [0, 1.04, 0.036]], 0.024); W.push(tint(b1, steel)); W.push(tint(new THREE.TorusGeometry(0.115, 0.034, 8, 30).scale(1, 1, 0.7).translate(0, 1.17, 0), steel)); W.push(tint(pathBlade([[0, 1.28, 0.03], [0, 1.36, 0.085], [0, 1.42, 0.075], [0, 1.72, 0.0012]], 0.026), steel));
    for (const s of [-1, 1]) { W.push(tint(pathBlade([[0, 0.4, 0.008], [0, 0.6, 0.02], [0, 0.96, 0.006]], 0.006).translate(0, 0, s * 0.02), gold)); W.push(tint(new THREE.TorusGeometry(0.115, 0.009, 6, 30).translate(0, 1.17, s * 0.022), gold)); }
    // the guard: a small clock face, its own hand ticking
    const face = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 30); face.rotateX(Math.PI / 2); face.translate(0, 0.27, 0); W.push(tint(face, '#f4ecd6')); W.push(tint(new THREE.TorusGeometry(0.13, 0.02, 8, 32).translate(0, 0.27, 0), gold));
    for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const a = k / 12 * TAU, m = new THREE.BoxGeometry(k % 3 ? 0.007 : 0.012, k % 3 ? 0.014 : 0.024, 0.004); m.rotateZ(-a); m.translate(Math.sin(a) * 0.098, 0.27 + Math.cos(a) * 0.098, s * 0.027); W.push(tint(m, '#3a2c22')); }
    const mat = solid({ rim: 1.7, emissive: '#1a2a6a', ei: 0.35 }); g.add(mesh(W, mat));
    const hands = [-1, 1].map(s => { const h = new THREE.Mesh(tint(new THREE.BoxGeometry(0.01, 0.09, 0.004).translate(0, 0.035, 0), '#c8402a'), solid()); h.position.set(0, 0.27, s * 0.031); g.add(h); return h; });
    const core = mesh([new THREE.TorusGeometry(0.075, 0.008, 6, 26).translate(0, 1.17, 0)], glowMat('#8dffc8', { k: 2.2 }), false), pearl = mesh([ball(0.034, 0, 1.17, 0)], glowMat('#c8ffe8', { k: 1.9 }), false); g.add(core, pearl);
    let last = -1; return done(g, [0, 0.45, 0], [0, 1.72, 0], { shine: [mat], core: pearl, glow: (k) => { mat.emissiveIntensity = 0.35 + k * 1.1; pearl.scale.setScalar(1 + k * 0.9); }, tick: (dt, t) => { const s = Math.floor(t); if (s !== last) last = s; const u = Math.min(1, (t - s) * 7), e = 1 - Math.pow(1 - u, 2) * Math.cos(u * 6); hands.forEach((h, i) => { h.rotation.z = -(s - 1 + e) / 12 * TAU * (i ? 1 : -1); }); }, back: { rot: [0.05, 0, 0.55], pos: [0.12, -0.36, -0.06] } });
  },
  // ---------- a piece of the night that learned to cut ----------
  hush() {
    const g = new THREE.Group(), W = [], sh = [];
    for (let k = 0; k <= 22; k++) { const t = k / 22; sh.push([Math.sin(t * 6.5) * 0.026, -0.74 + t * 1.92, Math.cos(t * 5) * 0.012, 0.027 + Math.sin(t * 17) * 0.004]); } W.push(tint(tubeGeo(sh, 7), '#231433')); W.push(tint(wrapGeo(0.034, -0.14, 0.12, 6, 0.01), '#4a2a70'), tint(wrapGeo(0.034, -0.48, -0.3, 5, 0.01), '#4a2a70')); for (let k = 0; k < 6; k++) { const c = new THREE.ConeGeometry(0.014, 0.1, 5); c.rotateZ(k % 2 ? 1.1 : -1.1); c.translate((k % 2 ? -1 : 1) * 0.05, 0.42 + k * 0.1, 0); W.push(tint(c, '#3a2056')); }
    g.add(mesh(W, solid({ rim: 1.8, emissive: '#2a0a4a', ei: 0.5 })));
    const P = [], R = 0.66; for (let k = 0; k <= 26; k++) { const t = k / 26, a = 2.5 - t * 2.55, w = 0.16 * Math.pow(Math.sin(Math.PI * (0.12 + t * 0.88)), 0.75); P.push([0.5 + Math.cos(a) * R, 0.72 + Math.sin(a) * R * 0.74, w * 0.28 * (k % 4 === 2 && k < 20 ? 1.7 : 1), w]); }
    const bm = worldMat({ vc: true, wrap: 0.6, emissive: '#5a1aa0', ei: 0.42, rim: 2.6 }), blade = mesh(pathBlade(P, 0.03, (t, k) => k === 2 ? '#d8b0ff' : k === 0 ? '#1a0a2c' : '#2c1450'), bm); g.add(blade);
    const nrm = (i) => { const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [(q[1] - o[1]) / l, -(q[0] - o[0]) / l]; };
    const core = mesh(pathBlade(P.map((p, i) => { const n = nrm(i); return [p[0] - n[0] * p[3] * 0.93, p[1] - n[1] * p[3] * 0.93, 0.006, 0.006]; }), 0.012), glowMat('#c48aff', { k: 2.2 }), false); g.add(core);
    // stars caught in it
    const S = []; for (let k = 0; k < 20; k++) { const i = 3 + (k * 7) % 21, n = nrm(i), o = ((k * 13) % 10) / 10 * 0.7; for (const s of [-1, 1]) S.push(new THREE.OctahedronGeometry(0.004 + (k % 3) * 0.0022, 0).translate(P[i][0] - n[0] * P[i][3] * o, P[i][1] - n[1] * P[i][3] * o, s * (0.028 * (1 - o * 0.6)))); } const stars = mesh(S.map(q => { q.deleteAttribute('uv'); return q; }), glowMat('#fff0ff', { k: 1.8 }), false); g.add(stars);
    // and an eye, shut, until there is something to eat
    const eye = new THREE.Group(); eye.position.set(P[7][0] - nrm(7)[0] * 0.045, P[7][1] - nrm(7)[1] * 0.045, 0); eye.rotation.z = -0.35; g.add(eye);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10).scale(1.5, 1, 0.35).translate(0, 0, s * 0.026), glowMat('#e08bff', { k: 1.9 })), p = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6).scale(0.55, 1.7, 0.4).translate(0, 0, s * 0.037), new THREE.MeshBasicMaterial({ color: '#12041e' })); eye.add(e, p); }
    let open = 0; return done(g, [0.2, 1.06, 0], [1.14, 0.66, 0], { shine: [bm], core, tick: (dt, t, f) => { open += ((f ? 1 : 0.05) - open) * (1 - Math.exp(-6 * dt)); const bl = (t % 4.7) < 0.14 ? 0.1 : 1; eye.scale.set(1, Math.max(0.05, open * bl), 1); stars.material.color.setRGB(1.6 + Math.sin(t * 5) * 0.4, 1.4, 1.8); }, back: { rot: [0.05, 0, 0.35], pos: [0.05, -0.16, -0.05] } });
  }
};
const _up = new V(0, 1, 0);

export const hasModel = (id) => !!MAKE[id];
export function buildWeapon(id) { return MAKE[id] ? MAKE[id]() : null; }
// a small thing for effects: the crescent of Harvest Moon on its own, flat on the ground plane
export function crescentGeo(R = 1, w = 0.24) { const P = []; for (let k = 0; k <= 26; k++) { const t = k / 26, a = -1.5 + t * 3.0; const q = w * Math.pow(Math.sin(Math.PI * clamp(0.02 + t * 0.96, 0, 1)), 0.8); P.push([Math.cos(a) * R, Math.sin(a) * R, q * 0.4, q]); } const g = pathBlade(P, 0.05); g.rotateX(-Math.PI / 2); return g; }
