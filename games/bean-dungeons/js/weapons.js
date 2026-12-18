// The 30 weapons: their 3D models, stats, attack combos and colours. Models are built along +Y with the
// hand at the origin; the cutting edge faces -X (the leading side of a swing) and the flat faces ±Z.
import { THREE, T, G, fxLayer, canvasTex } from './engine.js';

// ---------- model helpers ----------
function mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
// a flat blade from an outline [[x, y], ...], extruded to a thickness with a sharp bevel
function blade(pts, thick = 0.035, bevel = 0.012) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -thick / 2); g.computeVertexNormals();
  return g;
}
// a smooth outline from a few control points (closed Catmull-Rom)
function smoothPts(pts, n = 6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'centripetal', 0.5);
  return c.getPoints(pts.length * n).map(v => [v.x, v.y]);
}
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
const glowFx = m => { fxLayer(m); return m; };
function grip(g, y0, y1, r, col, wrap) {
  g.add(mesh(cyl(r, r, y1 - y0, 10), T(col), 0, (y0 + y1) / 2, 0));
  if (wrap) for (let y = y0 + 0.04; y < y1 - 0.02; y += 0.06) g.add(mesh(new THREE.TorusGeometry(r + 0.002, 0.008, 4, 10), T(wrap), 0, y, 0, Math.PI / 2));
}

const BUILD = {
  basic() {
    const g = new THREE.Group(), steel = T('#dfe8f2'), gold = T('#e8b84a');
    grip(g, -0.13, 0.13, 0.034, '#5a3a24', '#3a2416');
    g.add(mesh(new THREE.SphereGeometry(0.055, 12, 10), gold, 0, -0.16, 0));
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.06, 0.09), gold, 0, 0.16, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), gold, s * 0.2, 0.16, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.045), G('#5ff6ff'), 0, 0.16, 0.05));
    g.add(mesh(blade([[-0.075, 0.19], [0.075, 0.19], [0.068, 1.12], [0, 1.36], [-0.068, 1.12]], 0.03, 0.012), steel));
    for (const z of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.022, 0.78, 0.004), T('#8a9aac'), 0, 0.62, z * 0.029));
    return g;
  },
  great() {
    const g = new THREE.Group(), steel = T('#c9d0da'), gold = T('#d9a23a'), dark = T('#2a2230');
    grip(g, -0.22, 0.22, 0.04, '#3a2a40', '#d9a23a');
    g.add(mesh(new THREE.OctahedronGeometry(0.075), gold, 0, -0.28, 0));
    // winged cross-guard
    const wing = blade(smoothPts([[0, 0.2], [0.18, 0.24], [0.36, 0.34], [0.32, 0.22], [0.2, 0.17], [0, 0.15]], 3), 0.08, 0.015);
    g.add(mesh(wing, gold)); const w2 = mesh(wing, gold); w2.scale.x = -1; g.add(w2);
    g.add(mesh(new THREE.SphereGeometry(0.07, 12, 10), dark, 0, 0.21, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.06), G('#ff8a2a'), 0, 0.21, 0.06));
    g.add(mesh(blade([[-0.15, 0.27], [0.15, 0.27], [0.15, 0.42], [0.13, 1.6], [0, 1.95], [-0.13, 1.6], [-0.15, 0.42]], 0.05, 0.016), steel));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.16, 0.062), gold, 0, 0.36, 0));
    // a burning rune line down the middle
    for (const z of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.05, 1.12, 0.004), dark, 0, 1.02, z * 0.034));
      g.add(mesh(new THREE.BoxGeometry(0.022, 1.06, 0.006), G('#ff7a1a'), 0, 1.02, z * 0.036));
      for (let i = 0; i < 5; i++) g.add(mesh(new THREE.BoxGeometry(0.06, 0.018, 0.006), G('#ffc04a'), 0, 0.6 + i * 0.22, z * 0.037, 0, 0, i % 2 ? 0.5 : -0.5));
    }
    return g;
  },
  katana() {
    const g = new THREE.Group();
    grip(g, -0.2, 0.18, 0.03, '#f0ece4', null);
    for (let y = -0.17; y < 0.16; y += 0.05) for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.064), T('#2a2638'), 0, y, 0, 0, 0, s * 0.7));
    g.add(mesh(cyl(0.035, 0.032, 0.035, 10), T('#c9a23a'), 0, -0.215, 0));
    g.add(mesh(cyl(0.085, 0.085, 0.02, 18), T('#2a2638'), 0, 0.195, 0));
    g.add(mesh(new THREE.TorusGeometry(0.085, 0.008, 4, 18), T('#c9a23a'), 0, 0.195, 0, Math.PI / 2));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.04, 0.034), T('#c9a23a'), 0, 0.225, 0));
    // gently curved single-edged blade (edge on -X), with a pink hamon line
    const pts = [], n = 14;
    for (let i = 0; i <= n; i++) { const t = i / n, y = 0.24 + t * 1.2, c = 0.06 * t * t; pts.push([-0.03 + c * 1.1 - (i === n ? -0.012 : 0), y]); }
    for (let i = n; i >= 0; i--) { const t = i / n, y = 0.24 + t * 1.2, c = 0.06 * t * t, w = i === n ? 0 : 0.058 * (1 - t * 0.35); pts.push([-0.03 + c * 1.1 + w, y + (i === n ? -0.1 : 0)]); }
    g.add(mesh(blade(pts, 0.016, 0.006), T('#e8eef6')));
    for (const z of [-1, 1]) { const hp = []; for (let i = 0; i <= n; i++) { const t = i / n; hp.push([-0.012 + 0.066 * t * t + Math.sin(i * 1.7) * 0.004, 0.25 + t * 1.12]); } for (let i = n; i >= 0; i--) { const t = i / n; hp.push([-0.004 + 0.066 * t * t, 0.25 + t * 1.12]); } g.add(mesh(blade(hp, 0.002, 0), G('#ffb6d9'), 0, 0, z * 0.0145)); }
    // red tassel
    const ts = mesh(new THREE.ConeGeometry(0.03, 0.16, 8), T('#e8304a'), 0, -0.3, 0, Math.PI); g.add(ts);
    return g;
  },
  dagger(left) {
    const g = new THREE.Group();
    grip(g, -0.09, 0.09, 0.03, '#2a3a2a', '#7dff4a');
    g.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), T('#3a4a3a'), 0, -0.11, 0));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.04, 0.06), T('#3a4a3a'), 0, 0.11, 0, 0, 0, left ? -0.25 : 0.25));
    g.add(mesh(new THREE.OctahedronGeometry(0.035), G('#7dff4a'), 0, 0.11, 0.035));
    const pts = smoothPts([[-0.055, 0.13], [-0.07, 0.35], [-0.03, 0.62], [0.01, 0.8], [0.03, 0.6], [0.055, 0.36], [0.05, 0.13]], 4);
    g.add(mesh(blade(pts, 0.022, 0.008), T('#3d4752')));
    const edge = smoothPts([[-0.062, 0.16], [-0.076, 0.36], [-0.036, 0.62], [0.006, 0.79], [-0.02, 0.6], [-0.055, 0.36], [-0.046, 0.16]], 3);
    for (const z of [-1, 1]) g.add(mesh(blade(edge, 0.002, 0), G('#8aff5a'), 0, 0, z * 0.019));
    if (left) g.scale.x = -1;
    return g;
  },
  axe() {
    const g = new THREE.Group(), metal = T('#9aa2ae'), red = G('#ff3a3a');
    g.add(mesh(cyl(0.036, 0.04, 1.75, 10), T('#5a3a26'), 0, 0.43, 0));
    for (const y of [-0.05, 0.3, 1.0]) g.add(mesh(cyl(0.045, 0.045, 0.1, 10), T('#2a1a14'), 0, y, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.06), T('#4a4f5a'), 0, -0.47, 0));
    // double crescent head
    const half = blade(smoothPts([[0.04, 1.05], [0.2, 1.0], [0.42, 0.9], [0.5, 1.2], [0.42, 1.5], [0.2, 1.42], [0.04, 1.36]], 4), 0.045, 0.014);
    for (const s of [-1, 1]) { const h = mesh(half, metal); h.scale.x = s; g.add(h); }
    const edgeP = smoothPts([[0.4, 0.92], [0.5, 1.2], [0.4, 1.48], [0.45, 1.2]], 4);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { const e = mesh(blade(edgeP, 0.002, 0), red, 0, 0, z * 0.03); e.scale.x = s; g.add(e); }
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.38, 0.1), T('#4a4f5a'), 0, 1.2, 0));
    g.add(mesh(new THREE.ConeGeometry(0.05, 0.26, 6), metal, 0, 1.52, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.04), G('#ff3a3a'), 0, 1.2, 0.055));
    return g;
  },
  spear() {
    const g = new THREE.Group(), gold = T('#e8c84a');
    g.add(mesh(cyl(0.03, 0.034, 2.5, 10), T('#2a3348'), 0, 0.62, 0));
    for (const y of [-0.1, 0.1, 1.2]) g.add(mesh(cyl(0.04, 0.04, 0.06, 10), gold, 0, y, 0));
    g.add(mesh(new THREE.ConeGeometry(0.045, 0.14, 8), gold, 0, -0.68, 0, Math.PI));
    g.add(mesh(cyl(0.05, 0.035, 0.12, 10), gold, 0, 1.9, 0));
    g.add(mesh(blade(smoothPts([[-0.02, 1.94], [-0.1, 2.08], [-0.07, 2.28], [0, 2.5], [0.07, 2.28], [0.1, 2.08], [0.02, 1.94]], 4), 0.035, 0.012), T('#e6ecf4')));
    for (const s of [-1, 1]) { const p = mesh(blade([[0.04, 1.92], [0.2, 1.98], [0.24, 2.08], [0.06, 1.99]], 0.025, 0.008), T('#e6ecf4')); p.scale.x = s; g.add(p); }
    for (const z of [-1, 1]) g.add(mesh(blade([[-0.012, 2.0], [0.03, 2.12], [-0.02, 2.2], [0.012, 2.38], [-0.004, 2.38], [-0.034, 2.2], [0.016, 2.12], [-0.026, 2.0]], 0.002, 0), G('#ffe94a'), 0, 0, z * 0.03));
    for (let i = 0; i < 5; i++) { const t = mesh(new THREE.ConeGeometry(0.02, 0.24, 5), T('#3a8aff'), Math.cos(i * 1.26) * 0.04, 1.74, Math.sin(i * 1.26) * 0.04, Math.PI, 0, Math.cos(i * 1.26) * 0.3); g.add(t); }
    return g;
  },
  hammer() {
    const g = new THREE.Group(), gold = T('#e8b43a');
    g.add(mesh(cyl(0.04, 0.045, 1.55, 10), T('#4a3a2e'), 0, 0.45, 0));
    for (let y = -0.2; y < 0.25; y += 0.07) g.add(mesh(new THREE.TorusGeometry(0.046, 0.009, 4, 10), T('#2a1e18'), 0, y, 0, Math.PI / 2));
    g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), gold, 0, -0.33, 0));
    const head = mesh(new THREE.BoxGeometry(0.64, 0.36, 0.36), T('#6a7280'), 0, 1.33, 0); g.add(head);
    for (const s of [-1, 1]) {
      g.add(mesh(cyl(0.2, 0.2, 0.05, 16), gold, s * 0.33, 1.33, 0, 0, 0, Math.PI / 2));
      g.add(mesh(cyl(0.12, 0.12, 0.012, 16), G('#5fd0ff'), s * 0.36, 1.33, 0, 0, 0, Math.PI / 2));
      g.add(mesh(new THREE.BoxGeometry(0.06, 0.37, 0.37), gold, s * 0.2, 1.33, 0));
    }
    for (const z of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.2, 0.06, 0.005), G('#5fd0ff'), 0, 1.33, z * 0.183));
    g.add(mesh(new THREE.ConeGeometry(0.07, 0.24, 6), gold, 0, 1.62, 0));
    return g;
  },
  scythe() {
    const g = new THREE.Group();
    g.add(mesh(cyl(0.032, 0.036, 2.3, 10), T('#2a2238'), 0, 0.6, 0));
    for (const y of [-0.12, 0.12, 1.3]) g.add(mesh(cyl(0.042, 0.042, 0.05, 10), T('#7a5aa8'), 0, y, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.06), G('#b46bff'), 0, -0.6, 0));
    // the curved blade sweeps out toward -X (the leading side) and curls down
    const pts = smoothPts([[0.04, 1.84], [-0.3, 1.98], [-0.72, 1.92], [-1.02, 1.62], [-0.82, 1.76], [-0.42, 1.78], [-0.06, 1.68]], 5);
    g.add(mesh(blade(pts, 0.03, 0.01), T('#3a3448')));
    const e = smoothPts([[-0.3, 1.8], [-0.72, 1.8], [-1.0, 1.63], [-0.76, 1.76], [-0.36, 1.76]], 4);
    for (const z of [-1, 1]) g.add(mesh(blade(e, 0.002, 0), G('#c98aff'), 0, 0, z * 0.026));
    // a little skull where the blade meets the shaft
    const sk = new THREE.Group(); sk.position.set(0, 1.78, 0); g.add(sk);
    sk.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), T('#efe8d8')));
    for (const s of [-1, 1]) sk.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), G('#7dff9a'), s * 0.04, 0.01, 0.085));
    sk.add(mesh(new THREE.BoxGeometry(0.08, 0.04, 0.06), T('#efe8d8'), 0, -0.07, 0.04));
    return g;
  },
  crystal() {
    const g = new THREE.Group(), silver = T('#dfe6f2');
    grip(g, -0.13, 0.13, 0.033, '#2a3a6a', '#dfe6f2');
    g.add(mesh(new THREE.OctahedronGeometry(0.06), G('#8ae8ff'), 0, -0.18, 0));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.05, 0.08), silver, 0, 0.16, 0));
    for (const s of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(0.04, 0.2, 5), G('#aef2ff'), s * 0.19, 0.22, 0, 0, 0, -s * 0.6); g.add(c); }
    // a faceted crystal blade (diamond cross-section), glowing inside
    const prof = [[0, 0.17], [0.08, 0.22], [0.1, 0.5], [0.085, 1.05], [0.055, 1.35], [0, 1.52]].map(p => new THREE.Vector2(p[0], p[1]));
    const bl = new THREE.LatheGeometry(prof, 4); bl.scale(1, 1, 0.38); bl.computeVertexNormals();
    g.add(mesh(bl, T('#9fe6ff', { emissive: '#2a8aff', ei: 0.55 }), 0, 0, 0, 0, Math.PI / 4, 0));
    const core = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p.x * 0.35, p.y)), 4); core.scale(1, 1, 0.5);
    g.add(glowFx(mesh(core, G('#e6fbff', { add: true, opacity: 0.8 }), 0, 0, 0, 0, Math.PI / 4, 0)));
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; g.add(mesh(new THREE.ConeGeometry(0.03, 0.16, 4), T('#bff4ff', { emissive: '#4ab8ff', ei: 0.5 }), s * 0.085, 0.45 + i * 0.2, 0, 0, 0, -s * 0.9)); }
    return g;
  },
  energy() {
    const g = new THREE.Group(), dark = T('#1e1a2e');
    g.add(mesh(cyl(0.036, 0.04, 0.3, 12), dark, 0, 0, 0));
    for (const y of [-0.1, 0, 0.1]) g.add(mesh(cyl(0.042, 0.042, 0.02, 12), G('#ff4fd8'), 0, y, 0));
    g.add(mesh(cyl(0.05, 0.03, 0.05, 12), T('#c0c4d8'), 0, -0.17, 0));
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.05, 0.08), T('#c0c4d8'), 0, 0.17, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.12, 0.06), dark, s * 0.11, 0.2, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.04), G('#3ff0ff'), 0, 0.17, 0.045));
    // the blade is pure energy: a bright core and a glowing pink shell with a cyan edge
    const pts = smoothPts([[-0.06, 0.2], [-0.085, 0.6], [-0.07, 1.2], [0.0, 1.58], [0.05, 1.2], [0.07, 0.6], [0.06, 0.2]], 4);
    g.add(mesh(blade(pts, 0.03, 0.01), G('#ffe8fb')));
    const shell = mesh(blade(smoothPts([[-0.11, 0.18], [-0.14, 0.6], [-0.12, 1.22], [0.0, 1.68], [0.1, 1.22], [0.12, 0.6], [0.1, 0.18]], 4), 0.07, 0.02), G('#ff3fd0', { add: true, opacity: 0.55 }));
    g.add(glowFx(shell));
    for (const z of [-1, 1]) g.add(mesh(blade(smoothPts([[-0.09, 0.25], [-0.1, 0.62], [-0.075, 1.22], [-0.01, 1.56], [-0.06, 1.2], [-0.08, 0.62], [-0.075, 0.25]], 3), 0.002, 0), G('#5ff8ff'), 0, 0, z * 0.026));
    return g;
  },
  // a curved sabre of glacier ice: horned guard, icicles growing from the spine, a frost line along the edge
  frostblade() {
    const g = new THREE.Group(), ice = T('#86d2ff', { emissive: '#1a58c8', ei: 0.32 }), rime = T('#c4ecff', { emissive: '#2a6ad8', ei: 0.25 }), silver = T('#e8f0fa'), glow = G('#effcff');
    grip(g, -0.14, 0.14, 0.033, '#1f3550', '#bfefff');
    g.add(mesh(new THREE.OctahedronGeometry(0.07), G('#9fe8ff'), 0, -0.21, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.022, 0.12, 4), ice, s * 0.05, -0.22, 0, 0, 0, s * 2.3));
    // horned guard: two ice horns curling up around a silver block with crystals
    const horn = blade(smoothPts([[0.03, 0.14], [0.16, 0.13], [0.27, 0.2], [0.33, 0.4], [0.24, 0.25], [0.12, 0.2], [0.03, 0.21]], 4), 0.05, 0.012);
    for (const s of [-1, 1]) { const h = mesh(horn, rime); h.scale.x = s; g.add(h); }
    g.add(mesh(new THREE.BoxGeometry(0.13, 0.1, 0.085), silver, 0, 0.175, 0));
    for (const z of [-1, 1]) g.add(mesh(new THREE.OctahedronGeometry(0.045), G('#5ff6ff'), 0, 0.175, z * 0.045));
    // the blade: edge on -X, curving back toward +X near the tip like a sabre
    const n = 16, cx = t => 0.17 * t * t, yy = t => 0.22 + t * 1.32, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([cx(t) - 0.085 * Math.pow(1 - t, 0.55) - 0.005, yy(t)]); }
    pts.push([cx(1) + 0.035, yy(1) + 0.07]);
    for (let i = n; i >= 0; i--) { const t = i / n; pts.push([cx(t) + 0.05 * (1 - t * t * 0.7), yy(t)]); }
    g.add(mesh(blade(pts, 0.028, 0.011), ice));
    // a glowing frost line just inside the edge, and a rune line down the middle, on both faces
    const fl = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 0.97; fl.push([cx(t) - 0.075 * Math.pow(1 - t, 0.55), yy(t)]); }
    for (let i = n; i >= 0; i--) { const t = i / n * 0.97; fl.push([cx(t) - 0.075 * Math.pow(1 - t, 0.55) + 0.016 * (1 - t * 0.6), yy(t)]); }
    const fg = blade(fl, 0.002, 0);
    for (const z of [-1, 1]) {
      g.add(mesh(fg, glow, 0, 0, z * 0.0255));
      for (let i = 0; i < 4; i++) { const t = 0.12 + i * 0.17; g.add(mesh(new THREE.OctahedronGeometry(0.018), G('#5ff6ff'), cx(t) + 0.005, yy(t), z * 0.026)); }
    }
    // icicles growing out of the spine, pointing back and up
    for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.16, h = 0.16 - i * 0.022; g.add(mesh(new THREE.ConeGeometry(0.024 - i * 0.003, h, 5), rime, cx(t) + 0.05 * (1 - t * t * 0.7) + h * 0.3, yy(t) + 0.02, 0, 0, 0, -0.95)); }
    return g;
  },
  // an iron drum maul with gold rims, lightning sigils on both faces and crackling blue bands
  maul() {
    const g = new THREE.Group(), iron = T('#3e4352'), gold = T('#e8c04a'), yel = G('#fff04a'), hy = 1.42;
    g.add(mesh(cyl(0.042, 0.048, 1.7, 10), T('#3a2e2a'), 0, 0.5, 0));
    for (let y = -0.25; y < 0.25; y += 0.07) g.add(mesh(new THREE.TorusGeometry(0.048, 0.009, 4, 10), T('#1e1a24'), 0, y, 0, Math.PI / 2));
    g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), gold, 0, -0.38, 0));
    g.add(mesh(new THREE.ConeGeometry(0.05, 0.16, 6), gold, 0, -0.5, 0, Math.PI));
    g.add(mesh(cyl(0.07, 0.05, 0.14, 10), gold, 0, 1.12, 0));
    // the drum lies across the shaft: striking faces at ±X
    g.add(mesh(cyl(0.25, 0.25, 0.6, 20), iron, 0, hy, 0, 0, 0, Math.PI / 2));
    const arcs = [];
    for (const s of [-1, 1]) {
      g.add(mesh(cyl(0.28, 0.27, 0.07, 20), gold, s * 0.32, hy, 0, 0, 0, Math.PI / 2));
      g.add(mesh(cyl(0.2, 0.2, 0.02, 20), T('#262a36'), s * 0.36, hy, 0, 0, 0, Math.PI / 2));
      g.add(mesh(BOLT_GEO(), yel, s * 0.373, hy, 0, 0, s * Math.PI / 2, 0));
      g.add(glowFx(mesh(new THREE.TorusGeometry(0.254, 0.013, 5, 26), G('#6a9aff'), s * 0.15, hy, 0, 0, Math.PI / 2, 0)));
      const a = mesh(BOLT_GEO(0.8), G('#bfe0ff'), 0, hy, s * 0.252); arcs.push(a); g.add(a);
    }
    for (const a of [Math.PI / 3, 2 * Math.PI / 3, -Math.PI / 3, -2 * Math.PI / 3]) g.add(mesh(new THREE.ConeGeometry(0.04, 0.1, 5), gold, 0, hy + Math.cos(a) * 0.27, Math.sin(a) * 0.27, a, 0, 0));
    g.add(mesh(new THREE.ConeGeometry(0.07, 0.26, 6), gold, 0, hy + 0.36, 0));
    // the side sigils flicker like live lightning
    let t = 0; g.userData.tick = (dt) => { t -= dt; if (t <= 0) { t = 0.05 + Math.random() * 0.12; for (const a of arcs) a.visible = Math.random() < 0.7; } };
    return g;
  },
  // a thorned whip: a wrapped handle with a snake-skull pommel, and a lash that swings and drapes like a real rope
  whip() {
    const g = new THREE.Group();
    grip(g, -0.16, 0.12, 0.034, '#3a2a1a', '#9bff3a');
    g.add(mesh(new THREE.SphereGeometry(0.062, 12, 10), T('#e8dcb8'), 0, -0.21, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.017, 8, 6), G('#b8ff5a'), s * 0.026, -0.205, 0.05));
    g.add(mesh(new THREE.ConeGeometry(0.02, 0.07, 4), T('#e8dcb8'), 0, -0.26, 0.04, 2.2, 0, 0));
    g.add(mesh(cyl(0.05, 0.04, 0.06, 10), T('#c9a23a'), 0, 0.15, 0));
    g.add(mesh(cyl(0.032, 0.05, 0.07, 10), T('#c9a23a'), 0, 0.2, 0));
    const segs = [], N = WHIP_N, L0 = WHIP_L, y0 = 0.23;
    for (let i = 0; i < N; i++) {
      const t = i / N, r0 = 0.03 - 0.019 * t, r1 = 0.03 - 0.019 * (i + 1) / N, s = new THREE.Group();
      s.add(mesh(cyl(r1, r0, L0 * 1.06, 7), T(i % 2 ? '#2e5a26' : '#3f7a30'), 0, L0 / 2, 0));
      if (i % 2 === 0 && i < N - 1) for (const k of [-1, 1]) s.add(mesh(new THREE.ConeGeometry(0.013, 0.06, 4), T('#dfe8b8'), k * r0 * 0.9, L0 * 0.5, 0, 0, 0, -k * 2.07));
      if (i % 3 === 1) s.add(glowFx(mesh(new THREE.TorusGeometry(r0 + 0.004, 0.006, 4, 10), G('#9bff3a'), 0, L0 * 0.3, 0, Math.PI / 2)));
      s.position.set(0, y0 + i * L0, 0); g.add(s); segs.push(s);
    }
    const tip = segs[N - 1];
    tip.add(mesh(new THREE.ConeGeometry(0.034, 0.17, 6), T('#1f3a18'), 0, L0 + 0.085, 0));
    tip.add(mesh(new THREE.SphereGeometry(0.042, 10, 8), G('#b8ff5a'), 0, L0 + 0.02, 0));
    // simulation: nodes in world space follow the handle (stiff while attacking, loose at rest) and droop
    const P = [], Q = [], R = [], A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), inv = new THREE.Matrix4();
    for (let i = 0; i <= N; i++) { P.push(new THREE.Vector3()); Q.push(new THREE.Vector3()); R.push(new THREE.Vector3()); }
    let init = false;
    g.userData.tick = (dt, bean) => {
      g.updateMatrixWorld(true);
      for (let i = 0; i <= N; i++) R[i].set(0, y0 + i * L0, 0).applyMatrix4(g.matrixWorld);
      if (!init || P[0].distanceToSquared(R[0]) > 4) { for (let i = 0; i <= N; i++) { P[i].copy(R[i]); Q[i].copy(R[i]); } init = true; }
      if (!(dt > 0)) return;
      dt = Math.min(dt, 1 / 30);
      const L = R[0].distanceTo(R[1]), act = !!(bean && bean.act), base = act ? 30 : 0.9, dmp = Math.exp(-3.5 * dt), gy = 20 * dt * dt;
      P[0].copy(R[0]); Q[0].copy(R[0]);
      for (let i = 1; i <= N; i++) {
        const p = P[i], q = Q[i], vx = (p.x - q.x) * dmp, vy = (p.y - q.y) * dmp, vz = (p.z - q.z) * dmp, u = 1 - i / (N + 1);
        q.copy(p); p.x += vx; p.y += vy - gy; p.z += vz;
        p.lerp(R[i], 1 - Math.exp(-base * (act ? 0.25 + 0.75 * u : u * u) * dt));
      }
      for (let it = 0; it < 2; it++) for (let i = 1; i <= N; i++) { const a = P[i - 1], p = P[i]; A.subVectors(p, a); const d = A.length() || 1e-6; p.copy(a).addScaledVector(A, L / d); if (p.y < 0.035) p.y = 0.035; }
      inv.copy(g.matrixWorld).invert();
      for (let i = 0; i < N; i++) {
        A.copy(P[i]).applyMatrix4(inv); B.copy(P[i + 1]).applyMatrix4(inv); B.sub(A);
        const s = segs[i], len = B.length() || 1e-6;
        s.position.copy(A); s.quaternion.setFromUnitVectors(UP, B.multiplyScalar(1 / len)); s.scale.set(1, len / L0, 1);
      }
    };
    return g;
  },
  // dragon-scale gauntlets with three hooked talons each (side by side, flats facing ±Z), glowing like embers
  claw(left) {
    const g = new THREE.Group(), red = T('#a81c1c'), dark = T('#3a1414'), gold = T('#e8a83a'), steel = T('#2c2832');
    g.add(mesh(cyl(0.072, 0.062, 0.32, 12), red, 0, -0.08, 0));
    for (const y of [-0.21, 0.05]) g.add(mesh(new THREE.TorusGeometry(0.07, 0.012, 5, 14), gold, 0, y, 0, Math.PI / 2));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.ConeGeometry(0.028, 0.09, 4), dark, 0.072, -0.19 + i * 0.07, 0, 0, 0, -1.95));
    g.add(mesh(new THREE.BoxGeometry(0.15, 0.08, 0.21), red, 0, 0.12, 0));
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.024, 0.22), gold, 0, 0.165, 0));
    for (const z of [-0.07, 0, 0.07]) g.add(mesh(new THREE.OctahedronGeometry(0.022), G('#ff8a2a'), -0.079, 0.12, z));
    const tal = blade(smoothPts([[0.04, 0.16], [0.03, 0.42], [-0.04, 0.66], [-0.17, 0.86], [-0.065, 0.62], [-0.025, 0.4], [-0.035, 0.16]], 5), 0.014, 0.006);
    const edge = blade(smoothPts([[-0.035, 0.18], [-0.027, 0.4], [-0.064, 0.62], [-0.16, 0.84], [-0.052, 0.62], [-0.016, 0.4], [-0.023, 0.18]], 4), 0.002, 0);
    for (const z of [-0.07, 0, 0.07]) {
      const s = z === 0 ? 1.12 : 0.95, t = mesh(tal, steel, 0, 0, z); t.scale.set(s, s, 1); g.add(t);
      for (const k of [-1, 1]) { const e = mesh(edge, G('#ff7a2a'), 0, 0, z + k * 0.0135); e.scale.set(s, s, 1); g.add(e); }
    }
    if (left) g.scale.x = -1;
    return g;
  },
  // a black obsidian war scythe with two crescents (a big one leading, a small one behind), void-lit edges and a floating void orb
  reaper() {
    const g = new THREE.Group(), obs = T('#1c1626'), trim = T('#4a2a7a', { emissive: '#2a0a5a', ei: 0.5 }), vg = G('#b46bff');
    g.add(mesh(cyl(0.034, 0.038, 2.45, 10), obs, 0, 0.62, 0));
    for (const y of [-0.15, 0.15, 0.9, 1.55]) g.add(mesh(cyl(0.045, 0.045, 0.05, 10), trim, 0, y, 0));
    for (const y of [0.45, 1.22]) g.add(glowFx(mesh(new THREE.TorusGeometry(0.04, 0.007, 4, 12), vg, 0, y, 0, Math.PI / 2)));
    g.add(mesh(new THREE.ConeGeometry(0.05, 0.24, 6), obs, 0, -0.74, 0, Math.PI));
    g.add(mesh(new THREE.OctahedronGeometry(0.05), vg, 0, -0.6, 0));
    const big = smoothPts([[0.05, 1.86], [-0.36, 2.03], [-0.82, 1.99], [-1.14, 1.66], [-0.92, 1.8], [-0.46, 1.83], [-0.06, 1.73]], 5);
    const small = smoothPts([[-0.04, 1.8], [0.22, 1.9], [0.5, 1.85], [0.7, 1.6], [0.53, 1.72], [0.27, 1.75], [0.05, 1.69]], 5);
    g.add(mesh(blade(big, 0.034, 0.012), obs)); g.add(mesh(blade(small, 0.03, 0.01), obs));
    const eb = blade(smoothPts([[-0.36, 1.85], [-0.82, 1.86], [-1.12, 1.67], [-0.88, 1.8], [-0.42, 1.81]], 4), 0.002, 0);
    const es = blade(smoothPts([[0.26, 1.78], [0.52, 1.77], [0.68, 1.61], [0.54, 1.73], [0.3, 1.76]], 4), 0.002, 0);
    for (const z of [-1, 1]) { g.add(mesh(eb, vg, 0, 0, z * 0.03)); g.add(mesh(es, vg, 0, 0, z * 0.027)); }
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.2, 0.1), trim, 0, 1.79, 0));
    g.add(mesh(new THREE.ConeGeometry(0.045, 0.3, 6), obs, 0, 2.02, 0));
    // the orb floats above the head, its rings turning
    const orb = new THREE.Group(); orb.position.set(0, 2.32, 0); g.add(orb);
    orb.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), T('#0a0012', { emissive: '#30006a', ei: 0.7 })));
    const r1 = glowFx(mesh(new THREE.TorusGeometry(0.17, 0.008, 4, 28), vg)), r2 = glowFx(mesh(new THREE.TorusGeometry(0.21, 0.006, 4, 28), G('#e0c0ff')));
    orb.add(r1); orb.add(r2);
    let t = Math.random() * 9;
    g.userData.tick = (dt) => { t += dt; orb.position.y = 2.32 + Math.sin(t * 2.2) * 0.03; r1.rotation.set(1.1 + Math.sin(t) * 0.3, t * 2.4, 0); r2.rotation.set(-0.6, -t * 1.7, 0.5); };
    return g;
  }  ,
  // a staff of white birch crowned with a golden sun: eight rays turn slowly around a floating orb of light
  sunstaff() {
    const g = new THREE.Group(), wood = T('#efe3c8'), gold = T('#f0c040', { emissive: '#7a4a00', ei: 0.25 }), pale = T('#fff2b0', { emissive: '#ffb43a', ei: 0.5 }), hy = 1.86;
    g.add(mesh(cyl(0.03, 0.035, 2.1, 10), wood, 0, 0.55, 0));
    for (const y of [-0.12, 0.12, 1.18, 1.52]) g.add(mesh(cyl(0.041, 0.041, 0.05, 10), gold, 0, y, 0));
    for (let i = 0; i < 12; i++) { const t = i / 12, a = t * 4 * Math.PI; g.add(mesh(new THREE.SphereGeometry(0.013, 6, 4), gold, Math.cos(a) * 0.034, 1.2 + t * 0.3, Math.sin(a) * 0.034)); }
    g.add(mesh(new THREE.ConeGeometry(0.045, 0.16, 8), gold, 0, -0.53, 0, Math.PI));
    // the holder: two golden arms curling up around the sun
    g.add(mesh(cyl(0.05, 0.034, 0.1, 10), gold, 0, 1.6, 0));
    const arm = blade(smoothPts([[0.02, 1.6], [0.12, 1.66], [0.2, 1.8], [0.17, 1.95], [0.15, 1.8], [0.09, 1.7], [0.01, 1.66]], 4), 0.03, 0.008);
    for (const s of [-1, 1]) { const a = mesh(arm, gold); a.scale.x = s; g.add(a); }
    // the sun: a gold ring, eight rays that turn, and a glowing orb in the middle
    const sun = new THREE.Group(); sun.position.set(0, hy, 0); g.add(sun);
    sun.add(mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 28), gold));
    const ray = blade([[-0.035, 0.18], [0.035, 0.18], [0, 0.34]], 0.02, 0.006), rays = new THREE.Group(); sun.add(rays);
    for (let i = 0; i < 8; i++) { const r = mesh(ray, i % 2 ? gold : pale); r.rotation.z = i / 8 * Math.PI * 2; if (i % 2) r.scale.set(0.8, 0.8, 1); rays.add(r); }
    const orb = mesh(new THREE.SphereGeometry(0.1, 16, 12), G('#fff6c8')); sun.add(orb);
    const halo = glowFx(mesh(new THREE.SphereGeometry(0.16, 16, 12), G('#ffcf4a', { add: true, opacity: 0.45 }))); sun.add(halo);
    // two ribbons hang under the head
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.035, 0.3, 0.006), T(s < 0 ? '#e8304a' : '#f0c040'), s * 0.05, 1.42, 0.03, 0, 0, s * 0.18));
    let t = Math.random() * 9;
    g.userData.tick = (dt) => { t += dt; rays.rotation.z = t * 0.8; orb.scale.setScalar(1 + Math.sin(t * 4) * 0.08); halo.scale.setScalar(1 + Math.sin(t * 4 + 1) * 0.12); };
    return g;
  },
  // a heavy gunblade: a broad single-edged blade with a cannon barrel along its spine (+X), a revolver drum at the
  // guard, brass bands and glowing heat vents
  gunblade() {
    const g = new THREE.Group(), steel = T('#a9b2c2'), edge = T('#f4f8ff', { emissive: '#8a96aa', ei: 0.25 }), brass = T('#d9a441'), dark = T('#2a2c36'), hot = G('#ffb43a');
    grip(g, -0.17, 0.12, 0.034, '#2a1e1a', '#d9a441');
    g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), brass, 0, -0.2, 0));
    g.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 14, Math.PI), brass, -0.05, 0.08, 0, 0, 0, Math.PI / 2));
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.14, 0.11), dark, 0.03, 0.2, 0));
    g.add(mesh(cyl(0.075, 0.075, 0.125, 14), steel, 0.08, 0.2, 0, Math.PI / 2, 0, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(mesh(cyl(0.017, 0.017, 0.128, 6), dark, 0.08 + Math.cos(a) * 0.046, 0.2 + Math.sin(a) * 0.046, 0, Math.PI / 2, 0, 0)); }
    // the blade (edge on -X) with a bright bevelled edge on both faces
    g.add(mesh(blade([[-0.11, 0.27], [0.06, 0.27], [0.06, 1.3], [0.0, 1.42], [-0.13, 1.52], [-0.115, 1.2], [-0.125, 0.5]], 0.045, 0.014), steel));
    for (const z of [-1, 1]) g.add(mesh(blade([[-0.125, 0.3], [-0.09, 0.3], [-0.085, 1.2], [-0.105, 1.44], [-0.128, 1.48], [-0.11, 1.2]], 0.002, 0), edge, 0, 0, z * 0.024));
    // the barrel along the spine, brass bands and a glowing muzzle
    g.add(mesh(cyl(0.045, 0.05, 1.1, 12), dark, 0.1, 0.84, 0));
    for (const y of [0.5, 0.9, 1.2]) g.add(mesh(cyl(0.056, 0.056, 0.03, 12), brass, 0.1, y, 0));
    g.add(mesh(cyl(0.064, 0.064, 0.09, 12), brass, 0.1, 1.42, 0));
    g.add(glowFx(mesh(cyl(0.034, 0.034, 0.012, 12), hot, 0.1, 1.47, 0)));
    for (const z of [-1, 1]) for (let i = 0; i < 4; i++) g.add(glowFx(mesh(new THREE.BoxGeometry(0.06, 0.018, 0.004), hot, -0.02, 0.5 + i * 0.17, z * 0.025)));
    return g;
  },
  // a folding war fan of jade silk on gold ribs, a painted gust and glowing tips (one in each hand)
  fan(left) {
    const g = new THREE.Group(), gold = T('#e8c25a'), jade = T('#2fbf95'), pale = T('#e6fff4'), py = 0.14, R0 = 0.11, R1 = 0.5, A = 54 * Math.PI / 180;
    grip(g, -0.1, 0.1, 0.028, '#1f4a3c', '#e8c25a');
    g.add(mesh(new THREE.SphereGeometry(0.034, 10, 8), gold, 0, -0.12, 0));
    g.add(mesh(new THREE.ConeGeometry(0.026, 0.15, 6), T('#ff5a7a'), 0, -0.21, 0, Math.PI));
    const sector = (r0, r1, a0, a1, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([Math.sin(a) * r1, py + Math.cos(a) * r1]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([Math.sin(a) * r0, py + Math.cos(a) * r0]); } return p; };
    g.add(mesh(blade(sector(R0, R1, -A, A), 0.012, 0.004), jade));
    for (const z of [-1, 1]) {
      g.add(mesh(blade(sector(0.27, 0.3, -A * 0.85, A * 0.2, 10), 0.002, 0), pale, 0, 0, z * 0.0095));
      g.add(mesh(blade(sector(0.36, 0.39, -A * 0.3, A * 0.8, 10), 0.002, 0), pale, 0, 0, z * 0.0095));
      g.add(glowFx(mesh(blade(sector(R1 - 0.022, R1, -A, A, 20), 0.002, 0), G('#8affc8'), 0, 0, z * 0.0098)));
    }
    for (let i = 0; i <= 8; i++) {
      const a = -A + 2 * A * i / 8, L = R1 + 0.02;
      g.add(mesh(new THREE.BoxGeometry(0.014, L, 0.016), gold, Math.sin(a) * L / 2, py + Math.cos(a) * L / 2, 0, 0, 0, -a));
      g.add(mesh(new THREE.ConeGeometry(0.014, 0.06, 4), G('#c8ffe8'), Math.sin(a) * (L + 0.03), py + Math.cos(a) * (L + 0.03), 0, 0, 0, -a));
    }
    g.add(mesh(new THREE.SphereGeometry(0.032, 10, 8), gold, 0, py, 0));
    for (const z of [-1, 1]) g.add(mesh(new THREE.OctahedronGeometry(0.022), G('#5affc0'), 0, py, z * 0.03));
    if (left) g.scale.x = -1;
    return g;
  },
  // a knight's set: an arming sword in the right hand and a heater shield in the left (its face turned to -X, the
  // side that leads), royal blue with a gold sun crest
  aegis(left) {
    const g = new THREE.Group(), gold = T('#e8bd4a'), blue = T('#2a4ab8'), steel = T('#dce4f0'), dark = T('#1a2450');
    if (left) {
      const sh = new THREE.Group(); sh.rotation.y = -Math.PI / 2; sh.position.y = -0.1; sh.scale.setScalar(0.9); g.add(sh);
      const out = smoothPts([[-0.27, 0.48], [0, 0.53], [0.27, 0.48], [0.27, 0.1], [0.16, -0.18], [0, -0.33], [-0.16, -0.18], [-0.27, 0.1]], 4);
      const inner = out.map(([x, y]) => [x * 0.86, 0.1 + (y - 0.1) * 0.88]);
      sh.add(mesh(blade(out, 0.05, 0.016), gold));
      sh.add(mesh(blade(inner, 0.03, 0.01), blue, 0, 0, 0.024));
      sh.add(mesh(blade(inner, 0.03, 0.01), dark, 0, 0, -0.024));
      // the crest: a gold sun with rays and a white gem
      sh.add(mesh(cyl(0.095, 0.095, 0.02, 18), gold, 0, 0.14, 0.045, Math.PI / 2, 0, 0));
      const ray = blade([[-0.025, 0.1], [0.025, 0.1], [0, 0.19]], 0.012, 0.004);
      for (let i = 0; i < 8; i++) { const r = mesh(ray, gold); r.position.set(0, 0.14, 0.045); r.rotation.z = i / 8 * Math.PI * 2; sh.add(r); }
      sh.add(mesh(new THREE.OctahedronGeometry(0.045), G('#dff0ff'), 0, 0.14, 0.06));
      for (const y of [-0.12, 0.36]) sh.add(mesh(new THREE.BoxGeometry(0.34 * (y < 0 ? 0.55 : 0.95), 0.025, 0.012), gold, 0, y, 0.042));
      sh.add(mesh(new THREE.BoxGeometry(0.06, 0.2, 0.03), T('#5a3a26'), 0, 0.1, -0.05));
      return g;
    }
    grip(g, -0.12, 0.12, 0.032, '#3a2a5a', '#e8bd4a');
    g.add(mesh(new THREE.OctahedronGeometry(0.05), gold, 0, -0.16, 0));
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.05, 0.08), gold, 0, 0.15, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.035, 0.09, 6), gold, s * 0.2, 0.15, 0, 0, 0, -s * Math.PI / 2));
    g.add(mesh(new THREE.OctahedronGeometry(0.04), G('#5aa8ff'), 0, 0.15, 0.045));
    g.add(mesh(blade([[-0.065, 0.18], [0.065, 0.18], [0.058, 1.0], [0, 1.18], [-0.058, 1.0]], 0.028, 0.011), steel));
    for (const z of [-1, 1]) g.add(glowFx(mesh(new THREE.BoxGeometry(0.018, 0.66, 0.004), G('#7ab8ff'), 0, 0.56, z * 0.027)));
    return g;
  },
  // a rock guitar swung like an axe: held by the neck, its jagged lightning-shaped body is the head, with neon edges,
  // glowing strings and chrome pegs
  guitar() {
    const G0 = new THREE.Group(), g = new THREE.Group(), body = T('#e8307a'), black = T('#1a1420'), wood = T('#5a3a26'), chrome = T('#d8dce8'), neon = G('#2ad8ff');
    g.rotation.y = Math.PI / 2; G0.add(g);
    g.add(mesh(blade([[-0.045, -0.2], [0.045, -0.18], [0.038, -0.04], [-0.038, -0.04]], 0.026, 0.007), body));
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) g.add(mesh(cyl(0.011, 0.011, 0.04, 6), chrome, s * 0.052, -0.09 - i * 0.07, 0, 0, 0, Math.PI / 2));
    g.add(mesh(new THREE.BoxGeometry(0.075, 0.95, 0.035), wood, 0, 0.42, 0));
    for (let i = 0; i < 9; i++) g.add(mesh(new THREE.BoxGeometry(0.078, 0.006, 0.038), chrome, 0, 0.02 + i * 0.095, 0));
    const pts = [[-0.06, 0.84], [-0.3, 0.9], [-0.22, 1.05], [-0.44, 1.15], [-0.16, 1.22], [-0.25, 1.43], [0.0, 1.3], [0.15, 1.5], [0.18, 1.24], [0.38, 1.18], [0.2, 1.06], [0.3, 0.88], [0.06, 0.84]];
    g.add(mesh(blade(pts, 0.06, 0.016), body));
    g.add(glowFx(mesh(blade(pts.map(([x, y]) => [x * 1.09, 1.15 + (y - 1.15) * 1.09]), 0.03, 0), neon)));
    for (const z of [-1, 1]) {
      for (const y of [1.0, 1.12]) g.add(mesh(new THREE.BoxGeometry(0.14, 0.05, 0.01), black, 0, y, z * 0.036));
      g.add(mesh(new THREE.BoxGeometry(0.12, 0.02, 0.012), chrome, 0, 1.26, z * 0.036));
      for (let i = 0; i < 4; i++) g.add(glowFx(mesh(new THREE.BoxGeometry(0.004, 1.32, 0.004), G('#ffe8f6'), -0.024 + i * 0.016, 0.6, z * 0.021)));
      for (const [x, y] of [[0.16, 0.98], [0.22, 1.08]]) g.add(mesh(cyl(0.022, 0.022, 0.02, 10), chrome, x, y, z * 0.038, Math.PI / 2, 0, 0));
    }
    return G0;
  },
  // ---- the five newest ----
  // a sea-glass wand with a pearl and a scallop shell, ending in a golden loop with a shimmering soap film
  bubble() {
    const g = new THREE.Group(), gold = T('#f0c45a'), glass = T('#5ad8e8', { emissive: '#1a8aa8', ei: 0.3 }), shell = T('#ffc8b4'), pearl = T('#fffaf0', { emissive: '#ffe8f4', ei: 0.35 });
    grip(g, -0.14, 0.14, 0.032, '#ff7a8a', '#ffe0a0');
    g.add(mesh(new THREE.SphereGeometry(0.055, 14, 10), pearl, 0, -0.18, 0));
    g.add(mesh(cyl(0.024, 0.018, 0.86, 10), glass, 0, 0.58, 0));
    for (const y of [0.17, 0.5, 0.86]) g.add(mesh(cyl(0.03, 0.03, 0.03, 10), gold, 0, y, 0));
    // a scallop shell over the hand
    const sc = new THREE.Group(); sc.position.set(0, 0.2, 0); g.add(sc);
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; sc.add(mesh(new THREE.BoxGeometry(0.034, 0.17, 0.02), shell, Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0, 0, 0, -a)); }
    // the loop and its soap film, and a few bubbles drifting off it
    const lp = 1.17;
    g.add(mesh(new THREE.TorusGeometry(0.2, 0.026, 8, 30), gold, 0, lp, 0));
    g.add(mesh(cyl(0.03, 0.02, 0.1, 8), gold, 0, lp - 0.24, 0));
    g.add(glowFx(mesh(new THREE.CircleGeometry(0.185, 28), G('#bff4ff', { add: true, opacity: 0.32, double: true }), 0, lp, 0)));
    for (const [x, y, z, r] of [[0.17, 1.44, 0.02, 0.06], [-0.13, 1.52, -0.04, 0.045], [0.04, 1.62, 0.05, 0.035]]) g.add(glowFx(mesh(new THREE.SphereGeometry(r, 12, 8), G('#c8f8ff', { add: true, opacity: 0.45 }), x, y, z)));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), pearl, Math.cos(a) * 0.2, lp + Math.sin(a) * 0.2, 0.025)); }
    return g;
  },
  // a fanned hand of five razor-edged playing cards (one in each hand), the joker glowing in the middle
  cards(left) {
    const g = new THREE.Group(), geo = new THREE.BoxGeometry(0.2, 0.3, 0.006), edge = T('#f6efe0'), faces = cardFaces();
    g.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), T('#3a1a5a'), 0, 0, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.32, piv = new THREE.Group(); piv.rotation.z = -a; g.add(piv);
      const f = faces[i], c = new THREE.Mesh(geo, [edge, edge, edge, edge, f, faces.back]); c.position.set(0, 0.17, (i - 2) * 0.008); piv.add(c);
      if (i === 2) piv.add(glowFx(mesh(new THREE.BoxGeometry(0.22, 0.32, 0.002), G('#c86aff', { add: true, opacity: 0.45 }), 0, 0.17, 0.006)));
    }
    if (left) g.scale.x = -1;
    return g;
  },
  // a dark staff with a brass hourglass and a clock on top inside a ring of gears
  chrono() {
    const g = new THREE.Group(), wood = T('#3a2a4a'), brass = T('#e8b84a', { emissive: '#6a4a00', ei: 0.25 }), teal = G('#4af0d8'), hy = 1.84;
    g.add(mesh(cyl(0.03, 0.036, 2.1, 10), wood, 0, 0.55, 0));
    for (const y of [-0.12, 0.12, 1.0, 1.5]) g.add(mesh(cyl(0.042, 0.042, 0.05, 10), brass, 0, y, 0));
    g.add(mesh(new THREE.ConeGeometry(0.045, 0.16, 8), brass, 0, -0.53, 0, Math.PI));
    // the hourglass in the shaft
    g.add(mesh(cyl(0.07, 0.07, 0.02, 12), brass, 0, 1.08, 0)); g.add(mesh(cyl(0.07, 0.07, 0.02, 12), brass, 0, 1.42, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.06, 0.15, 12), G('#dff8ff', { add: true, opacity: 0.4 }), 0, 1.25 - s * 0.08, 0, s > 0 ? Math.PI : 0));
    g.add(mesh(new THREE.ConeGeometry(0.04, 0.06, 10), T('#ffd86a', { emissive: '#ffb43a', ei: 0.4 }), 0, 1.13, 0));
    for (const a of [0, 2.1, 4.2]) g.add(mesh(cyl(0.008, 0.008, 0.34, 6), brass, Math.cos(a) * 0.065, 1.25, Math.sin(a) * 0.065));
    // the clock: a face, two hands, a ring of gear teeth and a glowing centre
    const head = new THREE.Group(); head.position.y = hy; g.add(head);
    g.add(mesh(cyl(0.05, 0.03, 0.14, 10), brass, 0, hy - 0.26, 0));
    head.add(mesh(new THREE.CircleGeometry(0.2, 28), clockFace(), 0, 0, 0.012)); head.add(mesh(new THREE.CircleGeometry(0.2, 28), clockFace(), 0, 0, -0.012, 0, Math.PI, 0));
    head.add(mesh(new THREE.TorusGeometry(0.21, 0.03, 8, 32), brass));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; head.add(mesh(new THREE.BoxGeometry(0.06, 0.05, 0.05), brass, Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0, 0, 0, a)); }
    for (const z of [-1, 1]) { head.add(mesh(new THREE.BoxGeometry(0.022, 0.13, 0.006), T('#2a1a10'), 0.035, 0.05, z * 0.02, 0, 0, -0.6)); head.add(mesh(new THREE.BoxGeometry(0.016, 0.17, 0.006), T('#2a1a10'), -0.02, 0.075, z * 0.022, 0, 0, 0.25)); }
    head.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), teal));
    head.add(glowFx(mesh(new THREE.SphereGeometry(0.3, 16, 12), G('#4af0d8', { add: true, opacity: 0.16 }))));
    return g;
  },
  // a recurve hunting bow (limbs to the sides) with an arrow nocked along +Y, ready to fire
  bow() {
    const g = new THREE.Group(), wood = T('#8a5a2a'), dark = T('#4a2a14'), green = T('#5a8a2a'), str = G('#f4f0e0');
    grip(g, -0.07, 0.07, 0.035, '#3a2a1a', '#c8a24a');
    for (const s of [-1, 1]) {
      const L = blade(smoothPts([[0, -0.04], [0.2, 0.02], [0.4, -0.06], [0.54, -0.2], [0.6, -0.3], [0.56, -0.31], [0.5, -0.22], [0.37, -0.1], [0.2, -0.02], [0, 0.04]].map(([x, y]) => [x * s, y]), 3), 0.04, 0.01);
      g.add(mesh(L, wood));
      g.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.05), green, s * 0.2, 0.0, 0));
    }
    // the string, pulled back a little, and the arrow
    for (const s of [-1, 1]) { const dx = 0.58 * s, dy = -0.31, L = Math.hypot(dx, dy + 0.4); g.add(mesh(cyl(0.006, 0.006, L, 4), str, dx / 2, (dy - 0.4) / 2, 0, 0, 0, Math.atan2(-dx, dy + 0.4))); }
    g.add(mesh(cyl(0.012, 0.012, 1.1, 6), T('#c89a5a'), 0, 0.15, 0));
    g.add(mesh(new THREE.ConeGeometry(0.035, 0.12, 4), T('#d8dce8', { emissive: '#5a6a8a', ei: 0.3 }), 0, 0.76, 0));
    for (const r of [0, Math.PI / 2]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.12, 0.004), T('#c8ff6a'), 0, -0.32, 0, 0, r, 0));
    g.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), dark, 0, -0.4, 0));
    return g;
  },
  // a big horseshoe magnet on a coiled gauntlet: red north pole, blue south pole (one on each fist)
  magnet(left) {
    const g = new THREE.Group(), steel = T('#3a3f4a'), copper = T('#d87a3a', { emissive: '#6a2a00', ei: 0.2 }), red = T('#e8303a', { emissive: '#ff2a2a', ei: 0.35 }), blue = T('#2a5ae8', { emissive: '#2a6aff', ei: 0.35 }), tip = T('#e8ecf4');
    g.add(mesh(cyl(0.072, 0.062, 0.32, 12), steel, 0, -0.08, 0));
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(0.075, 0.012, 5, 14), copper, 0, -0.2 + i * 0.042, 0, Math.PI / 2));
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.09, 0.21), steel, 0, 0.12, 0));
    // the horseshoe: a half ring under, two legs up, pole caps
    const R = 0.11, cy = 0.27;
    g.add(mesh(new THREE.TorusGeometry(R, 0.04, 8, 16, Math.PI), red, 0, cy, 0, 0, 0, Math.PI));
    for (const s of [-1, 1]) {
      g.add(mesh(cyl(0.04, 0.04, 0.16, 10), s < 0 ? red : blue, s * R, cy + 0.08, 0));
      g.add(mesh(cyl(0.043, 0.043, 0.06, 10), tip, s * R, cy + 0.19, 0));
      g.add(glowFx(mesh(new THREE.SphereGeometry(0.05, 10, 8), G(s < 0 ? '#ff6a6a' : '#6a9aff', { add: true, opacity: 0.5 }), s * R, cy + 0.23, 0)));
    }
    g.add(mesh(new THREE.TorusGeometry(R, 0.042, 8, 8, Math.PI / 2), blue, 0, cy, 0, 0, 0, Math.PI * 1.5));
    if (left) g.scale.x = -1;
    return g;
  },
  // ---- the five newest of all (armory.js) ----
  // a glowing comet yo-yo on a starlit string, a ring on the finger (userData.yo is the yo-yo: it hides while it flies)
  yoyo() {
    const g = new THREE.Group(), shell = T('#3a2a8a', { emissive: '#2a1a7a', ei: 0.45 }), rim = T('#7ae8ff', { emissive: '#3ab8ff', ei: 0.55 }), star = G('#ffffff');
    const out = new THREE.Group(), ring = mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 16), T('#e8d8ff', { emissive: '#8a6aff', ei: 0.4 }), 0, -0.02, 0, Math.PI / 2);
    g.add(ring, out); out.add(mesh(cyl(0.007, 0.007, 0.3, 4), G('#e8f4ff'), 0, 0.15, 0));
    const yo = new THREE.Group(); yo.position.set(0, 0.36, 0); out.add(yo); g.userData.yo = yo;
    ring.onBeforeRender = () => { out.visible = !(g.userData.away > performance.now()); };   // hidden while a thrown yo-yo is out (armory.js)
    const sp = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.04 : 0.095; sp.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const starG = blade(sp, 0.008, 0);
    for (const s of [-1, 1]) {
      yo.add(mesh(cyl(0.17, 0.11, 0.075, 24), shell, 0, 0, s * 0.055, s * Math.PI / 2));
      yo.add(mesh(new THREE.TorusGeometry(0.165, 0.018, 6, 28), rim, 0, 0, s * 0.092));
      yo.add(mesh(starG, star, 0, 0, s * 0.096));
    }
    yo.add(mesh(cyl(0.03, 0.03, 0.05, 8), T('#d8dce8'), 0, 0, 0, Math.PI / 2));
    yo.add(glowFx(mesh(new THREE.SphereGeometry(0.27, 14, 10), G('#7ae8ff', { add: true, opacity: 0.16 }))));
    for (const [x, y, r] of [[0.14, -0.16, 0.05], [0.22, -0.28, 0.035], [0.27, -0.38, 0.024]]) yo.add(glowFx(mesh(new THREE.SphereGeometry(r, 8, 6), G('#c86aff', { add: true, opacity: 0.6 }), x, y, 0)));
    return g;
  },
  // a red-hot cast-iron frying pan on a wooden handle, with a fried egg in it (the cooking side is +Z)
  pan() {
    const g = new THREE.Group(), iron = T('#2c2a30', { emissive: '#2a0e04', ei: 0.35 }), inner = T('#45444e'), steel = T('#c8ccd8'), py = 0.8, R = 0.37;
    grip(g, -0.16, 0.32, 0.036, '#8a5a2a', '#5a3a1a');
    g.add(mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), steel, 0, -0.22, 0));
    g.add(mesh(cyl(0.03, 0.04, 0.16, 8), steel, 0, 0.38, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.018, 8, 6), steel, 0, 0.36, s * 0.04));
    g.add(mesh(cyl(R, R * 0.84, 0.09, 30), iron, 0, py, 0, Math.PI / 2));
    g.add(mesh(new THREE.TorusGeometry(R, 0.026, 6, 32), iron, 0, py, 0.045));
    g.add(mesh(new THREE.CircleGeometry(R * 0.92, 30), inner, 0, py, 0.047));
    const white = mesh(new THREE.SphereGeometry(0.17, 16, 8), T('#fffaf0'), 0.04, py + 0.03, 0.05); white.scale.set(1.15, 0.9, 0.16); g.add(white);
    const yolk = mesh(new THREE.SphereGeometry(0.07, 14, 10), T('#ffb81a', { emissive: '#ff8a00', ei: 0.35 }), 0.06, py + 0.05, 0.074); yolk.scale.z = 0.55; g.add(yolk);
    g.add(glowFx(mesh(new THREE.CircleGeometry(R * 0.8, 28), G('#ff6a1a', { add: true, opacity: 0.55, double: true }), 0, py, -0.05)));
    g.add(glowFx(mesh(new THREE.TorusGeometry(R * 0.9, 0.03, 6, 30), G('#ffb03a', { add: true, opacity: 0.5 }), 0, py, -0.048)));
    return g;
  },
  // a staff of dark wood with a golden straw beehive on top, dripping honey, and bees buzzing around it
  hive() {
    const g = new THREE.Group(), wood = T('#4a3020'), straw = T('#ffd24a', { emissive: '#8a5a00', ei: 0.25 }), honey = G('#ffb81a'), hy = 1.8;
    g.add(mesh(cyl(0.03, 0.036, 2.1, 10), wood, 0, 0.55, 0));
    for (const y of [-0.12, 0.12, 1.12]) g.add(mesh(cyl(0.042, 0.042, 0.05, 10), straw, 0, y, 0));
    g.add(mesh(new THREE.ConeGeometry(0.045, 0.16, 8), straw, 0, -0.53, 0, Math.PI));
    // a vine with two leaves climbing up to the hive
    for (const [y, s] of [[1.32, 1], [1.46, -1]]) { const l = mesh(new THREE.SphereGeometry(0.07, 10, 6), T('#5aa83a'), s * 0.07, y, 0); l.scale.set(1, 0.4, 0.5); l.rotation.z = s * 0.6; g.add(l); }
    const H = new THREE.Group(); H.position.y = hy; g.add(H);
    const core = mesh(new THREE.SphereGeometry(0.2, 14, 10), T('#ffb81a', { emissive: '#a85a00', ei: 0.3 })); core.scale.y = 1.25; H.add(core);
    for (const [r, y] of [[0.2, -0.17], [0.245, -0.07], [0.25, 0.04], [0.225, 0.14], [0.175, 0.23], [0.1, 0.3]]) H.add(mesh(new THREE.TorusGeometry(r, 0.055, 8, 24), straw, 0, y, 0, Math.PI / 2));
    H.add(mesh(new THREE.CircleGeometry(0.06, 14), T('#2a1404'), 0, -0.04, 0.262));
    for (const [x, z, l] of [[0.14, 0.13, 2.6], [-0.16, 0.07, 1.8], [0.04, -0.21, 3]]) { const d = mesh(new THREE.SphereGeometry(0.03, 8, 6), honey, x, -0.2 - l * 0.02, z); d.scale.y = l; H.add(d); }
    H.add(glowFx(mesh(new THREE.SphereGeometry(0.36, 14, 10), G('#ffd23f', { add: true, opacity: 0.12 }))));
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.4, b = beeModel(); b.position.set(Math.cos(a) * 0.42, hy + 0.08 + (i - 1) * 0.13, Math.sin(a) * 0.42); b.rotation.y = -a; g.add(b); }
    return g;
  },
  // a miner's pickaxe: a long ash handle, a curved steel pick with glowing gems in it and a little lantern
  pickaxe() {
    const g = new THREE.Group(), steel = T('#8a909c', { emissive: '#22242c', ei: 0.25 }), edge = T('#eef2f8'), band = T('#5a3a1a'), hy = 1.22;
    grip(g, -0.3, 1.14, 0.036, '#a8743a', null);
    for (const y of [-0.22, 0.0, 0.2]) g.add(mesh(cyl(0.043, 0.043, 0.06, 10), band, 0, y, 0));
    g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), band, 0, -0.33, 0));
    const P = [[-0.76, -0.2], [-0.56, -0.04], [-0.3, 0.06], [0, 0.11], [0.3, 0.08], [0.52, 0.02], [0.64, -0.05], [0.66, -0.17], [0.5, -0.11], [0.3, -0.06], [0, -0.07], [-0.3, -0.07], [-0.56, -0.13]];
    g.add(mesh(blade(P.map(([x, y]) => [x, y + hy]), 0.09, 0.02), steel));
    g.add(mesh(blade([[-0.76, hy - 0.2], [-0.56, hy - 0.04], [-0.5, hy - 0.06], [-0.56, hy - 0.13]], 0.1, 0.01), edge));
    g.add(mesh(new THREE.BoxGeometry(0.17, 0.24, 0.14), steel, 0, hy - 0.01, 0));
    g.add(mesh(new THREE.BoxGeometry(0.19, 0.04, 0.16), band, 0, hy - 0.11, 0));
    for (const [x, col] of [[-0.3, '#4affd8'], [0.3, '#ff4a9a'], [0, '#ffd23f']]) for (const s of [-1, 1]) g.add(mesh(new THREE.OctahedronGeometry(0.045), G(col), x, hy + 0.01, s * 0.06));
    // the lantern hanging off the collar
    const L = new THREE.Group(); L.position.set(0.14, hy - 0.3, 0.09); g.add(L);
    L.add(mesh(cyl(0.004, 0.004, 0.12, 4), band, 0, 0.12, 0));
    L.add(mesh(cyl(0.05, 0.05, 0.1, 8), G('#ffcf5a', { add: true, opacity: 0.9 }), 0, 0, 0));
    for (const y of [-0.06, 0.06]) L.add(mesh(cyl(0.06, 0.06, 0.02, 8), band, 0, y, 0));
    L.add(glowFx(mesh(new THREE.SphereGeometry(0.14, 10, 8), G('#ffb84a', { add: true, opacity: 0.22 }))));
    return g;
  },
  // a giant painter's brush: a lacquered handle with rainbow bands, a silver ferrule and bristles dripping glowing paint
  brush() {
    const g = new THREE.Group(), lac = T('#2a1a3a', { emissive: '#1a0a2a', ei: 0.3 }), silver = T('#dfe4ee', { emissive: '#5a5a6a', ei: 0.2 }), pink = G('#ff4ad8'), blue = G('#4a6aff');
    g.add(mesh(cyl(0.042, 0.024, 0.92, 12), lac, 0, 0.2, 0));
    g.add(mesh(new THREE.SphereGeometry(0.034, 10, 8), lac, 0, -0.27, 0));
    ['#ff4ad8', '#ffd23f', '#4ad8ff', '#7aff6a'].forEach((c, i) => g.add(mesh(new THREE.TorusGeometry(0.036 + i * 0.002, 0.009, 5, 14), T(c, { emissive: c, ei: 0.4 }), 0, 0.34 + i * 0.07, 0, Math.PI / 2)));
    g.add(mesh(cyl(0.062, 0.044, 0.24, 14), silver, 0, 0.77, 0));
    for (const y of [0.7, 0.84]) g.add(mesh(new THREE.TorusGeometry(0.058, 0.008, 5, 16), silver, 0, y, 0, Math.PI / 2));
    const base = mesh(cyl(0.066, 0.062, 0.16, 14), T('#f0d8a8'), 0, 0.97, 0); base.scale.z = 0.55; g.add(base);
    const tip = mesh(new THREE.ConeGeometry(0.07, 0.3, 14), pink, 0, 1.2, 0); tip.scale.z = 0.55; g.add(tip);
    const mid = mesh(cyl(0.07, 0.066, 0.06, 14), blue, 0, 1.06, 0); mid.scale.z = 0.56; g.add(mid);
    for (const [x, y, l, c] of [[0.05, 1.0, 2.2, pink], [-0.045, 1.04, 1.6, blue], [0.01, 1.09, 2.6, pink]]) { const d = mesh(new THREE.SphereGeometry(0.022, 8, 6), c, x, y - l * 0.03, 0.045); d.scale.y = l; g.add(d); }
    g.add(glowFx(mesh(new THREE.SphereGeometry(0.22, 12, 10), G('#ff7ae8', { add: true, opacity: 0.18 }), 0, 1.16, 0)));
    return g;
  }
};
// a little bee (the Hive Staff and its abilities): yellow and black, two see-through wings, facing +Z
export function beeModel(s = 1) {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 10, 8), T('#ffd23f', { emissive: '#8a6a00', ei: 0.3 }));
  body.scale.set(0.9, 0.85, 1.3); g.add(body);
  for (const z of [-0.012, 0.03]) g.add(mesh(new THREE.TorusGeometry(0.052 * s, 0.014 * s, 5, 14), T('#1a1208'), 0, 0, z * s));
  g.add(mesh(new THREE.SphereGeometry(0.035 * s, 8, 6), T('#1a1208'), 0, 0.005 * s, 0.075 * s));
  g.add(mesh(new THREE.ConeGeometry(0.014 * s, 0.05 * s, 5), T('#1a1208'), 0, 0, -0.09 * s, -Math.PI / 2));
  for (const x of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.045 * s, 8, 6), G('#e8f8ff', { add: true, opacity: 0.55 }), x * 0.05 * s, 0.05 * s, -0.005); w.scale.set(1, 0.2, 0.55); w.rotation.z = x * 0.5; g.add(w); }
  return g;
}
// the painted faces of the Joker's Deck cards (shared by both hands)
let CARD_FACES = null;
function cardFaces() {
  if (CARD_FACES) return CARD_FACES;
  const face = (rank, suit, red, joker) => new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(64, 96, (g, w, h) => {
    g.fillStyle = joker ? '#2a1040' : '#fffdf6'; g.fillRect(0, 0, w, h); g.strokeStyle = joker ? '#c86aff' : '#c8b8a0'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = joker ? '#ffd23f' : red ? '#e8203a' : '#1a1024'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 15px sans-serif'; g.fillText(rank, 11, 12); g.font = (joker ? 'bold 40px' : '44px') + ' serif'; g.fillText(joker ? '★' : suit, w / 2, h / 2 + 4);
  }) });
  CARD_FACES = [face('A', '♠'), face('K', '♥', true), face('J', '★', false, true), face('Q', '♦', true), face('10', '♣')];
  CARD_FACES.back = new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(64, 96, (g, w, h) => { g.fillStyle = '#3a1a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#ff4a6a'; for (let y = 14; y < h - 8; y += 10) for (let x = 14; x < w - 8; x += 10) g.fillRect(x - 1.5, y - 1.5, 3, 3); }) });
  return CARD_FACES;
}
// the Chrono Staff's clock face (both sides)
let CLOCK_FACE = null;
function clockFace() {
  return CLOCK_FACE || (CLOCK_FACE = new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(128, 128, (g, w) => {
    const c = w / 2; g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a3a10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 17px serif';
    const R = ['XII', 'III', 'VI', 'IX']; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 - Math.PI / 2; g.fillText(R[i], c + Math.cos(a) * (c - 20), c + Math.sin(a) * (c - 20)); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * (c - 8), c + Math.sin(a) * (c - 8), 2.5, 0, Math.PI * 2); g.fill(); }
  }) }));
}
// a little lightning-bolt plate (facing ±Z): the maul's sigils
function BOLT_GEO(k = 1) { return blade([[0.03, 0.16], [-0.07, -0.02], [-0.005, -0.02], [-0.04, -0.16], [0.075, 0.03], [0.01, 0.03]].map(([x, y]) => [x * k, y * k]), 0.01, 0); }
const WHIP_N = 14, WHIP_L = 0.15;

// ---------- the weapons ----------
// dmg: damage per normal hit, combo: the attack animations in order with their durations (seconds),
// range/arc: how far and how wide a normal hit reaches, len/tr0: where the slash trail is drawn on the blade,
// col: trail colours [white-hot core, main, deep], rest/runPose: how the weapon is held
export const WEAPONS = {
  basic: { name: 'Basic Sword', price: 0, tier: 'Starter', desc: 'A trusty, balanced sword. Quick swings, a dash and a spin. Good at everything.', dmg: 22, range: 2.7, arc: 150, len: 1.36, tr0: 0.3, col: ['#ffffff', '#3ff0ff', '#2a5bff'], build: BUILD.basic, abil: ['dash_slash', 'whirlwind', 'blade_wave', 'heros_judgment'],
    combo: [['slashH', 0.4], ['slashBack', 0.4], ['slashV', 0.5]], rest: { az: -28, el: 38, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'blade', stats: { dmg: 3, spd: 3, rng: 3 } },
  great: { name: 'Greatsword', price: 1200, tier: 'Heavy', desc: 'A gigantic burning sword. Slow, but every swing hits like a truck and sets peas on fire.', dmg: 50, range: 3.3, arc: 190, len: 1.95, tr0: 0.4, col: ['#fff6d8', '#ffaa2a', '#ff3a10'], build: BUILD.great, two: true, abil: ['ground_splitter', 'titan_sweep', 'inferno_cleave', 'colossus_strike'],
    combo: [['slashH', 0.62], ['slashBack', 0.62], ['heavy', 0.82]], rest: { az: 165, el: 48, r: 0.12, hx: -0.18, hy: 0.06, hz: 0.24 }, runPose: { az: 172, el: 30, r: 0.1, hx: -0.2, hy: 0.05, hz: 0.26 }, restFlip: true, sound: 'heavy', stats: { dmg: 5, spd: 1, rng: 4 } },
  katana: { name: 'Katana', price: 500, tier: 'Fast', desc: 'Fast and precise. Lightning-quick cuts that make peas bleed, and teleporting strikes.', dmg: 19, crit: 0.25, range: 2.9, arc: 125, len: 1.44, tr0: 0.3, col: ['#ffffff', '#ff6fae', '#c2185b'], build: BUILD.katana, abil: ['quickdraw', 'thousand_cuts', 'shadow_step', 'blossom_storm'],
    combo: [['slashD', 0.3], ['slashBack', 0.3], ['thrust', 0.32], ['iaido', 0.42]], rest: { az: -32, el: 30, r: 0.3 }, runPose: { az: -155, el: 4, r: 0.36 }, sound: 'katana', stats: { dmg: 2, spd: 5, rng: 3 } },
  daggers: { name: 'Dual Daggers', price: 800, tier: 'Fast', desc: 'Two poison daggers. The fastest weapon: stack poison, throw knives and vanish in smoke.', dmg: 11, range: 2.1, arc: 110, len: 0.78, tr0: 0.18, col: ['#f4ffe0', '#7dff4a', '#1f9e3a'], build: BUILD.dagger, dual: true, abil: ['venom_flurry', 'fan_of_knives', 'toxic_vanish', 'assassins_dance'],
    combo: [['double', 0.26], ['double', 0.26, true], ['cross', 0.36]], rest: { az: -40, el: -30, r: 0.3, azL: 40, elL: -30, rL: 0.3 }, runPose: { az: -150, el: -10, r: 0.32, azL: 150, elL: -10, rL: 0.32 }, sound: 'dagger', stats: { dmg: 1, spd: 5, rng: 1 } },
  axe: { name: 'Battle Axe', price: 1800, tier: 'Heavy', desc: 'A brutal double axe. Wide spinning chops that make peas bleed. Throw it and it comes back.', dmg: 34, range: 3.0, arc: 170, len: 1.55, tr0: 0.95, col: ['#fff0f0', '#ff3a3a', '#8a0a1a'], build: BUILD.axe, two: true, abil: ['hatchet_throw', 'berserker_spin', 'earthshatter_leap', 'blood_tornado'],
    combo: [['slashD', 0.5], ['slashBack', 0.5], ['heavy', 0.7], ['spin', 0.66]], rest: { az: 168, el: 44, r: 0.12, hx: -0.2, hy: 0.05, hz: 0.22 }, runPose: { az: 172, el: 30, r: 0.1, hx: -0.2, hy: 0.05, hz: 0.24 }, sound: 'heavy', stats: { dmg: 4, spd: 2, rng: 3 } },
  spear: { name: 'Spear', price: 1500, tier: 'Reach', desc: 'A long lightning spear. Hit from far away, pierce through lines of peas and call down storms.', dmg: 27, range: 3.8, arc: 60, len: 2.48, tr0: 1.9, col: ['#ffffff', '#ffe94a', '#3a8aff'], build: BUILD.spear, two: true, abil: ['piercing_thrust', 'lightning_javelin', 'storm_vault', 'thunder_descent'],
    combo: [['thrust', 0.4], ['thrust', 0.38], ['slashH', 0.48]], rest: { az: -10, el: 62, r: 0.16, hx: -0.16, hy: -0.1, hz: 0.1 }, runPose: { az: -160, el: 20, r: 0.2, hx: -0.1 }, sound: 'spear', stats: { dmg: 3, spd: 3, rng: 5 } },
  hammer: { name: 'War Hammer', price: 2500, tier: 'Heavy', desc: 'A massive hammer. Every slam makes shockwaves that stun whole crowds of peas.', dmg: 46, range: 2.8, arc: 150, len: 1.6, tr0: 1.1, col: ['#ffffff', '#ffd23a', '#ff7a1a'], build: BUILD.hammer, two: true, abil: ['stomp_shock', 'seismic_line', 'gravity_well', 'worldbreaker'],
    combo: [['heavy', 0.74], ['slashH', 0.62], ['slam', 0.86]], rest: { az: 170, el: 40, r: 0.12, hx: -0.2, hy: 0.05, hz: 0.24 }, runPose: { az: 172, el: 28, r: 0.1, hx: -0.2, hy: 0.05, hz: 0.26 }, sound: 'hammer', stats: { dmg: 5, spd: 1, rng: 3 } },
  scythe: { name: 'Scythe', price: 3500, tier: 'Dark', desc: 'A haunted scythe. Huge reaping sweeps that steal life from every pea they touch.', dmg: 30, lifesteal: 0.06, range: 3.3, arc: 230, len: 1.98, tr0: 1.2, col: ['#f6e8ff', '#b46bff', '#4a148c'], build: BUILD.scythe, two: true, abil: ['reap', 'soul_harvest', 'death_spiral', 'grim_eclipse'],
    combo: [['reap', 0.5], ['reapBack', 0.5], ['spin', 0.62]], rest: { az: -20, el: 64, r: 0.16, hx: -0.16, hy: -0.1, hz: 0.08 }, runPose: { az: -165, el: 28, r: 0.18, hx: -0.1 }, sound: 'scythe', stats: { dmg: 4, spd: 2, rng: 4 } },
  crystal: { name: 'Crystal Sword', price: 5000, tier: 'Magic', desc: 'A blade of living ice. Slows and freezes peas, then shatters them into sparkling dust.', dmg: 26, range: 2.9, arc: 150, len: 1.52, tr0: 0.3, col: ['#ffffff', '#8ae8ff', '#4a7bff'], build: BUILD.crystal, abil: ['frost_slash', 'crystal_spikes', 'shatter_prison', 'absolute_zero'],
    combo: [['slashH', 0.4], ['slashD', 0.42], ['slashV', 0.5]], rest: { az: -28, el: 40, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'crystal', stats: { dmg: 3, spd: 3, rng: 3 } },
  energy: { name: 'Energy Blade', price: 8000, tier: 'Legendary', desc: 'A blade of pure pink energy. Every third hit explodes, and its ultimate splits the cave in two.', dmg: 28, range: 3.0, arc: 160, len: 1.66, tr0: 0.22, col: ['#ffffff', '#ff4fd8', '#6a3aff'], col2: '#3ff0ff', build: BUILD.energy, abil: ['plasma_slash', 'photon_dash', 'nova_burst', 'event_horizon'],
    combo: [['slashH', 0.36], ['slashBack', 0.36], ['cross', 0.48]], rest: { az: -30, el: 36, r: 0.32 }, runPose: { az: -152, el: 8, r: 0.34 }, sound: 'energy', stats: { dmg: 4, spd: 4, rng: 3 } },
  whip: { name: 'Venom Whip', price: 2200, tier: 'Reach', desc: 'A thorned whip with a venom stinger. Lash peas from far away, yank them in and drown them in poison.', dmg: 21, range: 4.4, arc: 100, len: 2.4, tr0: 0.9, col: ['#f4ffe0', '#9bff3a', '#1f8a2a'], build: BUILD.whip, abil: ['venom_lash', 'serpent_coil', 'viper_strike', 'hydra_venom'],
    combo: [['slashH', 0.42], ['slashBack', 0.42], ['slashV', 0.5], ['spin', 0.6]], rest: { az: -35, el: 12, r: 0.32 }, runPose: { az: -150, el: -5, r: 0.32 }, sound: 'whip', stats: { dmg: 2, spd: 3, rng: 5 } },
  claws: { name: 'Dragon Claws', price: 3000, tier: 'Fast', desc: 'Two dragon-scale gauntlets with burning talons. Endless fast combos, burning dashes and a dragon\'s roar.', dmg: 11, crit: 0.15, range: 2.3, arc: 140, len: 0.92, tr0: 0.3, col: ['#fff4d8', '#ff8a2a', '#c21a1a'], build: BUILD.claw, dual: true, abil: ['rending_dash', 'claw_frenzy', 'dragon_pounce', 'dragon_rage'],
    combo: [['double', 0.24], ['double', 0.24, true], ['flurry', 0.42], ['cross', 0.34]], rest: { az: -38, el: 4, r: 0.32, azL: 38, elL: 4, rL: 0.32 }, runPose: { az: -150, el: -10, r: 0.32, azL: 150, elL: -10, rL: 0.32 }, sound: 'claw', stats: { dmg: 2, spd: 5, rng: 2 } },
  frostblade: { name: 'Frostblade', price: 4200, tier: 'Ice', desc: 'A curved sabre of glacier ice. Every cut chills the peas, its abilities freeze whole crowds and its winter buries the room.', dmg: 24, crit: 0.12, range: 3.0, arc: 160, len: 1.62, tr0: 0.3, col: ['#ffffff', '#9fe8ff', '#3a7bd8'], build: BUILD.frostblade, abil: ['glacial_lunge', 'frost_nova', 'avalanche', 'eternal_winter'],
    combo: [['slashD', 0.38], ['slashBack', 0.38], ['uppercut', 0.46], ['spin', 0.56]], rest: { az: -28, el: 38, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'frost', stats: { dmg: 3, spd: 4, rng: 3 } },
  maul: { name: 'Thunder Maul', price: 6500, tier: 'Heavy', desc: 'An iron maul full of storm. Slow, crushing smashes that stun, and every ability calls down lightning.', dmg: 58, range: 3.0, arc: 160, len: 1.68, tr0: 1.1, col: ['#ffffff', '#fff04a', '#4a6bff'], build: BUILD.maul, two: true, abil: ['thunderclap', 'chain_lightning', 'storm_hammer', 'raging_storm'],
    combo: [['heavy', 0.76], ['slashBack', 0.64], ['slam', 0.88]], rest: { az: 170, el: 40, r: 0.12, hx: -0.2, hy: 0.05, hz: 0.24 }, runPose: { az: 172, el: 28, r: 0.1, hx: -0.2, hy: 0.05, hz: 0.26 }, sound: 'maul', stats: { dmg: 5, spd: 1, rng: 3 } },
  reaper: { name: 'Void Reaper', price: 10000, tier: 'Legendary', desc: 'A war scythe of black obsidian and void. Teleporting cuts, rifts, a black hole, and huge sweeps that steal life.', dmg: 40, lifesteal: 0.04, range: 3.5, arc: 210, len: 2.04, tr0: 1.2, col: ['#f4e8ff', '#a44aff', '#1a0640'], build: BUILD.reaper, two: true, abil: ['rift_step', 'void_cleave', 'singularity', 'oblivion'],
    combo: [['reap', 0.48], ['reapBack', 0.48], ['spin', 0.56], ['slashV', 0.5]], rest: { az: -20, el: 64, r: 0.16, hx: -0.16, hy: -0.1, hz: 0.08 }, runPose: { az: -165, el: 28, r: 0.18, hx: -0.1 }, sound: 'reaper', stats: { dmg: 5, spd: 3, rng: 4 } },
  // ---- the five newest: every one fights its own way, and one swing of each combo does something extra (the 4th
  // value of a combo step names that little script, slot 'B' in abilities.js)
  fans: { name: 'Gale Fans', price: 4600, tier: 'Wind', desc: 'Two jade war fans. Fast, wide sweeps of wind that throw peas far away: push them with walls of wind, lift them into the sky and trap them in a storm.', dmg: 14, range: 2.7, arc: 170, len: 0.64, tr0: 0.3, col: ['#ffffff', '#8affc8', '#1f9a7a'], build: BUILD.fan, dual: true, abil: ['gale_wall', 'updraft', 'eye_of_storm', 'thousand_cranes'],
    combo: [['fanSweep', 0.34], ['fanCross', 0.34], ['fanRise', 0.46, false, 'twin_gust']], rest: { az: -40, el: 12, r: 0.3, azL: 40, elL: 12, rL: 0.3 }, runPose: { az: -150, el: -8, r: 0.3, azL: 150, elL: -8, rL: 0.3 }, sound: 'fan', stats: { dmg: 2, spd: 5, rng: 3 } },
  sunstaff: { name: 'Sun Staff', price: 5600, tier: 'Magic', desc: 'A staff with a little sun on top. Every third swing shoots a bolt of sunlight, it burns peas with beams, heals you in a holy circle and throws a small sun.', dmg: 25, range: 3.3, arc: 130, len: 2.08, tr0: 1.55, col: ['#ffffff', '#ffe066', '#ff9a1a'], build: BUILD.sunstaff, two: true, abil: ['sunbeam', 'sanctuary', 'little_sun', 'dawnbreaker'],
    combo: [['slashD', 0.44], ['staffSpin', 0.52], ['cast', 0.5, false, 'sun_bolt']], rest: { az: -10, el: 62, r: 0.16, hx: -0.16, hy: -0.1, hz: 0.1 }, runPose: { az: -160, el: 20, r: 0.2, hx: -0.1 }, sound: 'staff', stats: { dmg: 3, spd: 3, rng: 5 } },
  aegis: { name: 'Aegis', price: 6200, tier: 'Guardian', desc: 'A knight\'s sword and shield. The shield takes 15% of every hit, bashes stun the peas, and you can charge, throw the shield and hide in a golden dome.', dmg: 27, range: 2.7, arc: 150, len: 1.18, tr0: 0.25, col: ['#ffffff', '#7ab8ff', '#2a4ab8'], build: BUILD.aegis, dual: true, shield: true, def: 0.15, abil: ['shield_rush', 'ricochet_shield', 'bastion', 'aegis_phalanx'],
    combo: [['slashH', 0.38], ['slashBack', 0.38], ['bash', 0.46, false, 'shield_bash'], ['slashV', 0.48]], rest: { az: -28, el: 34, r: 0.3, azL: 60, elL: 10, rL: 0.45 }, runPose: { az: -150, el: 8, r: 0.32, azL: 84, elL: 4, rL: 0.42 }, sound: 'aegis', stats: { dmg: 3, spd: 3, rng: 2 } },
  gunblade: { name: 'Blast Gunblade', price: 7200, tier: 'Explosive', desc: 'A sword with a cannon in it. Every third swing fires an exploding shell, and its abilities blast, bombard and blow up whole crowds.', dmg: 32, range: 3.0, arc: 150, len: 1.52, tr0: 0.32, col: ['#fff8e0', '#ffd23a', '#ff6a00'], build: BUILD.gunblade, abil: ['recoil_blast', 'mortar_volley', 'overdrive', 'doomsday_cannon'],
    combo: [['slashH', 0.42], ['slashBack', 0.42], ['fire', 0.48, false, 'gun_shell']], rest: { az: -28, el: 38, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'gunblade', stats: { dmg: 4, spd: 3, rng: 4 } },
  guitar: { name: 'Rock Guitar', price: 7800, tier: 'Sonic', desc: 'A rock guitar you swing like an axe. Strum it and sound waves knock the peas around, set up a giant amp and tie the peas up in glowing strings.', dmg: 30, range: 3.0, arc: 165, len: 1.5, tr0: 0.85, col: ['#ffffff', '#ff5ab8', '#2ad8ff'], build: BUILD.guitar, two: true, abil: ['power_chord', 'amp_stack', 'string_snare', 'grand_finale'],
    combo: [['slashD', 0.46], ['slashBack', 0.46], ['strum', 0.5, false, 'riff_wave'], ['slam', 0.82]], rest: { az: 168, el: 44, r: 0.12, hx: -0.2, hy: 0.05, hz: 0.22 }, runPose: { az: 172, el: 30, r: 0.1, hx: -0.2, hy: 0.05, hz: 0.24 }, sound: 'guitar', stats: { dmg: 4, spd: 2, rng: 3 } },
  // ---- the five newest (arsenal.js): water and bubbles, card tricks, time, arrows from far away, magnetism
  bubble: { name: 'Bubble Wand', price: 5200, tier: 'Water', desc: 'A wand that blows giant soap bubbles. Trap peas inside bubbles and float them away, wash the room with a tidal wave and call a whale up from the deep.', dmg: 23, range: 3.0, arc: 150, len: 1.4, tr0: 0.95, col: ['#f4ffff', '#6ae4ff', '#1a7ad8'], build: BUILD.bubble, abil: ['bubble_trap', 'tidal_wave', 'whale_breach', 'leviathan'],
    combo: [['slashH', 0.4], ['slashBack', 0.4], ['cast', 0.5, false, 'bubble_shot']], rest: { az: -28, el: 38, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'bubble', stats: { dmg: 3, spd: 3, rng: 4 } },
  cards: { name: "Joker's Deck", price: 5400, tier: 'Trick', desc: 'Razor-sharp playing cards in both hands. Fast cuts and thrown cards, a random card trick every time, a magic hat full of surprises and a house of cards that falls on the peas.', dmg: 13, crit: 0.2, range: 2.6, arc: 150, len: 0.5, tr0: 0.12, col: ['#ffffff', '#ff4a6a', '#6a2aa8'], build: BUILD.cards, dual: true, abil: ['pick_a_card', 'magic_hat', 'house_of_cards', 'royal_flush'],
    combo: [['double', 0.26], ['double', 0.26, true], ['cross', 0.36, false, 'card_throw']], rest: { az: -40, el: 12, r: 0.3, azL: 40, elL: 12, rL: 0.3 }, runPose: { az: -150, el: -8, r: 0.3, azL: 150, elL: -8, rL: 0.3 }, sound: 'cards', stats: { dmg: 2, spd: 5, rng: 3 } },
  bow: { name: "Hunter's Bow", price: 5800, tier: 'Ranged', desc: 'The only weapon that fights from far away: every attack shoots arrows. Rain arrows down on the peas, set bear traps that snap shut and build a ballista that fires on its own.', dmg: 20, range: 2.2, arc: 120, len: 0.8, tr0: 0.3, col: ['#ffffff', '#c8ff6a', '#3a8a2a'], build: BUILD.bow, ranged: true, abil: ['arrow_rain', 'bear_traps', 'ballista', 'arrow_storm'],
    combo: [['shoot', 0.34, false, 'arrow_shot'], ['shoot', 0.34, false, 'arrow_shot'], ['shoot', 0.48, false, 'arrow_volley']], rest: { az: -30, el: 20, r: 0.32 }, runPose: { az: -150, el: 0, r: 0.34 }, sound: 'bow', stats: { dmg: 3, spd: 4, rng: 5 } },
  chrono: { name: 'Chrono Staff', price: 6800, tier: 'Time', desc: 'A staff with a clock on top that bends time. Every third swing plants a time bomb, and you can swing a giant pendulum, freeze time in a bubble and drop a clock tower on the peas.', dmg: 26, range: 3.3, arc: 140, len: 2.08, tr0: 1.5, col: ['#fffbe8', '#ffd86a', '#2ad8c8'], build: BUILD.chrono, two: true, abil: ['pendulum', 'stasis_field', 'clock_tower', 'zero_hour'],
    combo: [['slashD', 0.44], ['staffSpin', 0.52], ['cast', 0.5, false, 'tick_tock']], rest: { az: -10, el: 62, r: 0.16, hx: -0.16, hy: -0.1, hz: 0.1 }, runPose: { az: -160, el: 20, r: 0.2, hx: -0.1 }, sound: 'chrono', stats: { dmg: 3, spd: 3, rng: 4 } },
  magnet: { name: 'Magnet Gauntlets', price: 7400, tier: 'Magnetic', desc: 'Two huge horseshoe magnets on your fists. Punch fast, pull peas in from far away, charge them plus and minus so they smash into each other and fling a storm of scrap metal.', dmg: 16, range: 2.5, arc: 130, len: 0.62, tr0: 0.3, col: ['#ffffff', '#ff4a4a', '#4a7aff'], build: BUILD.magnet, dual: true, abil: ['magnet_pull', 'polarity', 'scrap_storm', 'magnetar'],
    combo: [['punch', 0.28], ['punchL', 0.28], ['punch', 0.28], ['slam', 0.62, false, 'mag_pulse']], rest: { az: -38, el: 4, r: 0.32, azL: 38, elL: 4, rL: 0.32 }, runPose: { az: -150, el: -10, r: 0.32, azL: 150, elL: -10, rL: 0.32 }, sound: 'magnet', stats: { dmg: 3, spd: 4, rng: 2 } },
  // ---- the five newest of all (armory.js): a comet yo-yo, a frying pan, a beehive staff, a pickaxe and a paint brush
  yoyo: { name: 'Comet Yo-Yo', price: 6000, tier: 'Cosmic', desc: 'A glowing yo-yo made from a falling star. It fights from a distance: every attack flicks it out and back through the peas. Walk it across the floor like a buzzsaw, tie the peas up in a cat\'s cradle of strings and bring it down as a comet.', dmg: 18, range: 2.4, arc: 120, len: 0.5, tr0: 0.15, col: ['#ffffff', '#7ae8ff', '#c86aff'], build: BUILD.yoyo, ranged: true, abil: ['walk_the_dog', 'cats_cradle', 'moonshot', 'starfall_trick'],
    combo: [['punch', 0.3, false, 'yoyo_flick'], ['slashBack', 0.32, false, 'yoyo_flick'], ['slashV', 0.54, false, 'yoyo_slam']], rest: { az: -30, el: 10, r: 0.32 }, runPose: { az: -150, el: -6, r: 0.34 }, sound: 'yoyo', stats: { dmg: 2, spd: 5, rng: 4 } },
  hive: { name: 'Hive Staff', price: 6100, tier: 'Nature', desc: 'A staff with a living beehive on top. Every third swing sends out stinging bees. A swarm jumps from pea to pea, honey glues them to the floor and a hive tower sends out bees all by itself.', dmg: 21, range: 3.2, arc: 140, len: 2.0, tr0: 1.5, col: ['#fffbe0', '#ffd23f', '#8a5a0a'], build: BUILD.hive, two: true, abil: ['swarm', 'honey_trap', 'hive_tower', 'royal_swarm'],
    combo: [['slashD', 0.44], ['staffSpin', 0.52], ['cast', 0.48, false, 'bee_sting']], rest: { az: -10, el: 62, r: 0.16, hx: -0.16, hy: -0.1, hz: 0.1 }, runPose: { az: -160, el: 20, r: 0.2, hx: -0.1 }, sound: 'hive', stats: { dmg: 2, spd: 3, rng: 4 } },
  pan: { name: "Chef's Pan", price: 6400, tier: 'Kitchen', desc: 'A red-hot cast-iron frying pan. Every hit BONKs and burns, and the last swing flips the peas into the air like pancakes. Fry them in hot oil, flatten them with a giant rolling pin and grill them on a giant grill.', dmg: 34, range: 2.8, arc: 160, len: 1.3, tr0: 0.75, col: ['#fff6e0', '#ffb03a', '#e8451a'], build: BUILD.pan, abil: ['hot_oil', 'rolling_pin', 'grill_slam', 'pea_soup'],
    combo: [['slashH', 0.44], ['slashBack', 0.44], ['slashV', 0.58, false, 'pancake_flip']], rest: { az: -28, el: 38, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'pan', stats: { dmg: 4, spd: 3, rng: 3 } },
  pickaxe: { name: "Miner's Pickaxe", price: 6600, tier: 'Heavy', desc: 'A huge pickaxe with gems in the steel. Slow, crushing blows that crack the floor and throw rocks. Throw dynamite, send a mine cart rolling through the peas and drill a geyser of diamonds out of the ground.', dmg: 42, range: 2.9, arc: 150, len: 1.5, tr0: 1.0, col: ['#fff4d8', '#ffb84a', '#5a3a1a'], build: BUILD.pickaxe, two: true, abil: ['dynamite', 'mine_cart', 'diamond_drill', 'motherlode'],
    combo: [['heavy', 0.72], ['slashBack', 0.6], ['slam', 0.84, false, 'ore_burst']], rest: { az: 170, el: 40, r: 0.12, hx: -0.2, hy: 0.05, hz: 0.24 }, runPose: { az: 172, el: 28, r: 0.1, hx: -0.2, hy: 0.05, hz: 0.26 }, sound: 'pick', stats: { dmg: 5, spd: 1, rng: 3 } },
  brush: { name: 'Paint Brush', price: 7000, tier: 'Art', desc: 'A giant magic paint brush. Painted peas take 20% more damage from everyone. Dash through them in a stripe of paint, spill a bucket of paint on the floor and paint them into a picture.', dmg: 19, range: 2.9, arc: 160, len: 1.3, tr0: 0.9, col: ['#ffffff', '#ff4ad8', '#4a6aff'], build: BUILD.brush, abil: ['color_dash', 'paint_bucket', 'picture_frame', 'masterpiece'],
    combo: [['slashH', 0.36], ['slashBack', 0.36], ['slashD', 0.38], ['cross', 0.46, false, 'paint_splat']], rest: { az: -28, el: 38, r: 0.32 }, runPose: { az: -150, el: 10, r: 0.34 }, sound: 'brush', stats: { dmg: 2, spd: 4, rng: 3 } }
};
export const WEAPON_ORDER = ['basic', 'katana', 'daggers', 'great', 'spear', 'axe', 'whip', 'hammer', 'claws', 'scythe', 'frostblade', 'fans', 'crystal', 'bubble', 'cards', 'sunstaff', 'bow', 'yoyo', 'hive', 'aegis', 'pan', 'maul', 'pickaxe', 'chrono', 'brush', 'gunblade', 'magnet', 'guitar', 'energy', 'reaper'];
// weapons are drawn chunkier than real life so they read well from the high camera
const SX = 1.45, SY = 1.12;
for (const id in WEAPONS) {
  const W = WEAPONS[id], b = W.build; W.id = id; W.len *= SY; W.tr0 *= SY;
  W.build = (left) => { const g = b(left); g.scale.set(SX * Math.sign(g.scale.x), SY, SX); return g; };
}

// ---------- weapon levels (upgraded with coins in the inventory) ----------
// levels 1-10 add 5% damage each, 11-20 add 3% each. The abilities evolve on the way: E at level 5, R at 10,
// T at 15 and the ultimate (V) at 20 (see TIERS and EVOLVE in abilities.js)
export const WMAX = 20, EVO_LVL = 5;
export const EVO_AT = { E: 5, R: 10, T: 15, V: 20 };
export const wDmgK = lvl => { const l = clampLvl(lvl); return 1 + 0.05 * Math.min(l, 10) + 0.03 * Math.max(0, l - 10); };
// coins for the next level: x1.35 a level up to 10, then x1.1 a level
export function wUpCost(wid, lvl) { const W = WEAPONS[wid]; if (!W) return 0; const l = clampLvl(lvl), k = l < 10 ? Math.pow(1.35, l) : Math.pow(1.35, 9) * Math.pow(1.1, l - 9); return Math.round((60 + W.price * 0.06) * k / 5) * 5; }
function clampLvl(l) { l = l | 0; return l < 0 ? 0 : l > WMAX ? WMAX : l; }
// is the ability in this slot evolved at that weapon level?
export const evoAt = (lvl, slot) => !!EVO_AT[slot] && (lvl | 0) >= EVO_AT[slot];
// the next ability that evolves after that level ('E' | 'R' | 'T' | 'V' | null)
export const nextEvo = lvl => ['E', 'R', 'T', 'V'].find(s => (lvl | 0) < EVO_AT[s]) || null;
// how many of the four abilities have evolved at a level, and the highest one ('E'..'V' or null)
export const evoCount = lvl => ['E', 'R', 'T', 'V'].filter(s => (lvl | 0) >= EVO_AT[s]).length;
export const topEvo = lvl => ['V', 'T', 'R', 'E'].find(s => (lvl | 0) >= EVO_AT[s]) || null;
// rune slots on a weapon: 4, and one more for every evolved ability (E, R, T and V), so 8 when it is fully upgraded
export const W_RUNES = 8;
export const wRuneSlots = lvl => 4 + evoCount(lvl);
// write a weapon's level into the fight numbers ("mods"): more damage, and which abilities are evolved
export function applyWeaponLvl(m, lvl) { const l = clampLvl(lvl); m.dmg *= wDmgK(l); m.wl = l; m.evo = l >= EVO_AT.E; m.evoR = l >= EVO_AT.R; m.evoT = l >= EVO_AT.T; m.evoV = l >= EVO_AT.V; return m; }
