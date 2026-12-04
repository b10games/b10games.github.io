// The 10 weapons: their 3D models, stats, attack combos and colours. Models are built along +Y with the
// hand at the origin; the cutting edge faces -X (the leading side of a swing) and the flat faces ±Z.
import { THREE, T, G, fxLayer } from './engine.js';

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
  }
};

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
    combo: [['slashH', 0.36], ['slashBack', 0.36], ['cross', 0.48]], rest: { az: -30, el: 36, r: 0.32 }, runPose: { az: -152, el: 8, r: 0.34 }, sound: 'energy', stats: { dmg: 4, spd: 4, rng: 3 } }
};
export const WEAPON_ORDER = ['basic', 'katana', 'daggers', 'great', 'spear', 'axe', 'hammer', 'scythe', 'crystal', 'energy'];
// weapons are drawn chunkier than real life so they read well from the high camera
const SX = 1.45, SY = 1.12;
for (const id in WEAPONS) {
  const W = WEAPONS[id], b = W.build; W.id = id; W.len *= SY; W.tr0 *= SY;
  W.build = (left) => { const g = b(left); g.scale.set(SX * Math.sign(g.scale.x), SY, SX); return g; };
}
