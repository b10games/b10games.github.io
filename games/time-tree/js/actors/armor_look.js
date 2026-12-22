// How armour looks on the bean: each set has its own shape for each slot (a leaf hood, a thorn helm, an antler
// crown, a kingfisher's crest, a feather cap, a thunder helm, a sun circlet, goggles, a hex helm; vests, plates, mantles, tunics, robes,
// jackets; belts, tassets, sashes, greaves; boots, spurs, hooves, winged boots, sandals, sneakers, grav boots), in
// its own colours, and the rarer the piece the finer it is: Rare pieces carry gems, Epic pieces glowing lines,
// Legendary pieces gold trim, bigger gems and a shimmer. Everything is built in the bean's own body space (feet at
// y = 0, facing +z) and follows its shape, so the pieces sit snugly and squash and lean with it. The eyes, the
// cheeks, the scarf and the leaf sprout always stay in sight.
import { THREE, worldMat, glowMat, tint, merge, tubeGeo, TAU, clamp, lerp } from '../core/engine.js';
import { SETS, RARITY, rarityIndex } from '../game/armor.js';

const V3 = THREE.Vector3;
// the bean's body: [radius, height] up its side (the same as bean.js), and its back a little flatter
const PR = [[0, 0.07], [0.2, 0.1], [0.33, 0.18], [0.405, 0.32], [0.43, 0.5], [0.42, 0.68], [0.385, 0.84], [0.315, 0.97], [0.21, 1.06], [0.1, 1.105], [0, 1.115]];
const backK = (y) => 1 - 0.1 * Math.sin(Math.PI * clamp(y / 1.1, 0, 1));
// the profile, measured along its length (so bands over the round top are spaced evenly)
const ARC = (() => { const a = [0]; for (let i = 1; i < PR.length; i++) a.push(a[i - 1] + Math.hypot(PR[i][0] - PR[i - 1][0], PR[i][1] - PR[i - 1][1])); return a; })();
function atArc(s) {
  s = clamp(s, 0, ARC[ARC.length - 1]);
  for (let i = 1; i < PR.length; i++) if (s <= ARC[i]) {
    const k = (s - ARC[i - 1]) / (ARC[i] - ARC[i - 1]), r = lerp(PR[i - 1][0], PR[i][0], k), y = lerp(PR[i - 1][1], PR[i][1], k);
    const dr = PR[i][0] - PR[i - 1][0], dy = PR[i][1] - PR[i - 1][1], l = Math.hypot(dr, dy) || 1;
    return [r, y, dy / l, -dr / l];          // (the outward normal of the profile: right of going up)
  }
  return [0, 1.115, 0, 1];
}
function arcOfY(y) {   // where along the profile a height is (on the side that faces out)
  for (let i = 1; i < PR.length; i++) if (y <= PR[i][1]) { const k = (y - PR[i - 1][1]) / ((PR[i][1] - PR[i - 1][1]) || 1); return lerp(ARC[i - 1], ARC[i], clamp(k, 0, 1)); }
  return ARC[ARC.length - 1];
}
// a point on the body (a: round it, 0 = the front, +x at a = PI/2), pushed out by `out`
function surf(y, a, out, v = new V3()) {
  const [r, yy, nr, ny] = atArc(arcOfY(y)), R = r + nr * out, Y = yy + ny * out;
  const x = Math.sin(a) * R, z = Math.cos(a) * R;
  return v.set(x, Y, z < 0 ? z * backK(Y) : z);
}
// a band of cloth or plate round the body: from y0(a) up to y1(a), from angle a0 to a1, `out` from the skin (a
// number, or a function of how far up the band: 0..1). rows/cols: how finely
function band(o) {
  const a0 = o.a0 ?? -Math.PI, a1 = o.a1 ?? Math.PI, cols = o.cols || 36, rows = o.rows || 6;
  const y0 = typeof o.y0 === 'function' ? o.y0 : () => o.y0, y1 = typeof o.y1 === 'function' ? o.y1 : () => o.y1, out = typeof o.out === 'function' ? o.out : () => o.out ?? 0.03;
  const pos = [], col = [], idx = [], c = new THREE.Color(), cA = new THREE.Color(o.color || '#fff'), cB = new THREE.Color(o.color2 || o.color || '#fff'), v = new V3();
  for (let j = 0; j <= cols; j++) {
    const a = lerp(a0, a1, j / cols), s0 = arcOfY(y0(a)), s1 = arcOfY(y1(a));
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, [r, y, nr, ny] = atArc(lerp(s0, s1, t)), d = out(t, a), R = r + nr * d, Y = y + ny * d;
      const x = Math.sin(a) * R, z = Math.cos(a) * R; v.set(x, Y, z < 0 ? z * backK(Y) : z);
      pos.push(v.x, v.y, v.z);
      c.copy(cA); if (o.stripes) { if (Math.floor(t * o.stripes) % 2) c.copy(cB); } else if (o.color2) c.lerp(cB, t);
      if (o.shade) c.multiplyScalar(o.shade(t, a));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < cols; j++) for (let i = 0; i < rows; i++) { const p = j * (rows + 1) + i, q = p + rows + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a line round the body (a trim or a glowing seam): along y(a), from a0 to a1
function ring(y, out, r, a0 = -Math.PI, a1 = Math.PI, n = 40) {
  const pts = [], Y = typeof y === 'function' ? y : () => y, v = new V3();
  for (let j = 0; j <= n; j++) { const a = lerp(a0, a1, j / n); surf(Y(a), a, out, v); pts.push([v.x, v.y, v.z, r]); }
  return tubeGeo(pts, 5);
}
// a line up the body at one angle
function seam(a, ya, yb, out, r, n = 10) { const pts = [], v = new V3(); for (let i = 0; i <= n; i++) { surf(lerp(ya, yb, i / n), a, out, v); pts.push([v.x, v.y, v.z, r]); } return tubeGeo(pts, 5); }
// something set on the surface, facing out (a gem, a stud, an emblem): g is made facing +z at the origin
function onSkin(g, y, a, out, tilt = 0) {
  const p = surf(y, a, out), n = surf(y, a, out + 0.05).sub(p).normalize();
  const m = new THREE.Matrix4().lookAt(new V3(), n, new V3(0, 1, 0)); m.premultiply(new THREE.Matrix4().makeRotationX(0)); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-tilt)); g.applyMatrix4(new THREE.Matrix4().extractRotation(m).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
  g.translate(p.x, p.y, p.z); return g;
}
const gem = (r = 0.03) => new THREE.OctahedronGeometry(r * 0.78, 0).scale(1, 1.3, 0.6);
const stud = (r = 0.018) => new THREE.SphereGeometry(r, 8, 6);
// the hood's and helms' rim: a little lower at the back than over the eyes
const rim = (front, back) => (a) => lerp(front, back, (1 - Math.cos(a)) / 2);
// a flat feather: L long, W wide, growing up (+y) from the origin, its face to +z, bent back as it goes
function vane(L, W, c0, c1, bend = 0.25, n = 5) {
  const pos = [], col = [], idx = [], a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color();
  for (let i = 0; i <= n; i++) { const t = i / n, w = W * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.86)), 0.7); for (const s of [-1, 0, 1]) { pos.push(s * w, t * L, -bend * L * t * t + (s ? 0 : W * 0.14)); c.copy(a).lerp(b, t); if (s) c.multiplyScalar(0.86); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const q = i * 3 + s; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// set it into the skin at height y and angle a: up (1) or down (-1) the body, turned by `roll`, standing out by `lean`
function quill(g, y, a, off, up = 1, roll = 0, lean = 0.3) {
  const p = surf(y, a, off), n = surf(y, a, off + 0.05).sub(p).normalize(), u = surf(Math.min(1.1, y + 0.02), a, off).sub(surf(y - 0.02, a, off)).normalize().multiplyScalar(up);
  u.applyAxisAngle(n, roll); const d = u.clone().multiplyScalar(Math.cos(lean)).addScaledVector(n, Math.sin(lean)), f = n.clone().multiplyScalar(Math.cos(lean)).addScaledVector(u, -Math.sin(lean));
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(new V3().crossVectors(d, f), d, f).setPosition(p));
}
const TOP = 1.1;   // (a hole round the leaf sprout)
const GOLD = '#ffd66b';

// ---------- the pieces ----------
// each gets: K (colours: main, second, trim, glow, gem; and r, the rarity 0..4) and the two lists to add to
const HEAD = {
  hood(K, A, G) {
    const y0 = rim(0.925, 0.62);
    A(band({ y0, y1: TOP, out: (t) => 0.03 + 0.012 * Math.sin(t * Math.PI), color: K.main, color2: K.shade(K.main, 1.15), rows: 8 }));
    A(ring(y0, 0.034, 0.012 + K.r * 0.0015, -Math.PI, Math.PI, 48), K.trimC);
    // the leaf tip of the hood, curling back
    const tip = []; for (let i = 0; i <= 8; i++) { const t = i / 8; tip.push([0, 1.06 + t * 0.12 - t * t * 0.08, -0.12 - t * 0.26, 0.07 * (1 - t) + 0.006]); }
    A(tint(tubeGeo(tip, 7), K.main));
    if (K.r >= 2) G(onSkin(gem(0.032 + K.r * 0.005), 0.955, 0, 0.05), K.gem);
    if (K.r >= 3) for (const s of [-1, 1]) G(ring(rim(0.97, 0.7), 0.038, 0.006, s * 0.25, s * 1.9, 16), K.glow);
  },
  spikes(K, A, G) {
    const y0 = rim(0.92, 0.72);
    A(band({ y0, y1: TOP, out: 0.035, color: K.main, color2: K.second, rows: 8 }));
    A(ring(y0, 0.04, 0.016, -Math.PI, Math.PI, 48), K.second);
    const nS = 7 + K.r * 2;
    for (let i = 0; i < nS; i++) {
      const a = i / nS * TAU + 0.35, y = 0.98 + (i % 2) * 0.05, p = surf(y, a, 0.04), n = surf(y, a, 0.12).sub(p).normalize();
      const L = 0.1 + (i % 3) * 0.03 + K.r * 0.012, c = new THREE.ConeGeometry(0.026, L, 6); c.translate(0, L / 2, 0);
      c.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), n.add(new V3(0, 0.7, 0)).normalize())));
      c.translate(p.x, p.y, p.z);
      (K.r >= 3 ? G : A)(c, K.r >= 3 ? K.glow : K.shade(K.second, 1.3));
      if (K.r >= 1) A(stud(0.018).translate(p.x, p.y - 0.02, p.z), K.trim);
    }
    if (K.r >= 2) G(onSkin(gem(0.034 + K.r * 0.004), 0.96, 0, 0.05), K.gem);
  },
  antlers(K, A, G) {
    A(ring(0.935, 0.02, 0.018 + K.r * 0.002, -Math.PI, Math.PI, 48), K.trimC);
    for (const s of [-1, 1]) {
      const b = surf(1.0, s * 1.15, 0.02), main = [[b.x, b.y, b.z, 0.034]], g = 1 + K.r * 0.12;
      for (let i = 1; i <= 7; i++) { const t = i / 7; main.push([b.x + s * t * 0.2 * g, b.y + t * 0.36 * g, b.z - t * 0.06 + Math.sin(t * 3) * 0.03, 0.034 * (1 - t) + 0.01]); }
      A(tint(tubeGeo(main, 6), K.main));
      for (const [k, dx, dy, dz] of [[3, 0.12, 0.1, 0.06], [5, 0.04, 0.14, 0.08], [6, 0.13, 0.05, -0.03]]) {
        const p = main[k], tine = []; for (let i = 0; i <= 4; i++) { const t = i / 4; tine.push([p[0] + s * dx * t, p[1] + dy * t, p[2] + dz * t, 0.018 * (1 - t) + 0.006]); }
        A(tint(tubeGeo(tine, 5), K.main));
        if (K.r >= 3) G(new THREE.SphereGeometry(0.014, 6, 5).translate(tine[4][0], tine[4][1], tine[4][2]), K.glow);
      }
    }
    if (K.r >= 2) G(onSkin(gem(0.036 + K.r * 0.005), 0.95, 0, 0.04), K.gem);
    if (K.r >= 4) G(new THREE.OctahedronGeometry(0.05, 0).scale(1, 1.5, 0.4).translate(0, 1.3, 0.05), K.glow);
  },
  feather(K, A, G) {
    A(band({ y0: rim(0.955, 0.9), y1: TOP, out: 0.03, color: K.main, rows: 6 }));
    // the brim, out over the brow
    const brim = band({ y0: 0.95, y1: 0.97, out: (t) => 0.03 + (1 - t) * 0.06, color: K.second, rows: 2 }); A(brim);
    A(ring(0.95, 0.09, 0.012, -Math.PI, Math.PI, 40), K.trimC);
    const n = 1 + (K.r >= 3 ? 1 : 0) + (K.r >= 4 ? 1 : 0);
    for (let f = 0; f < n; f++) {
      const s = f === 1 ? -1 : 1, base = surf(1.0, s * (2.2 - f * 0.3), 0.03), pts = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([base.x + s * t * 0.08, base.y + t * (0.5 - f * 0.08), base.z - t * 0.26 + t * t * 0.1, 0.035 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)) + 0.004]); }
      const g = tubeGeo(pts, 6); g.scale(1, 1, 1); A(tint(g, f === 0 ? '#ffffff' : K.second));
      if (K.r >= 3) G(tubeGeo(pts.map(p => [p[0], p[1], p[2], p[3] * 0.25]), 4), K.glow);
    }
    if (K.r >= 2) G(onSkin(gem(0.03 + K.r * 0.004), 0.975, 0.55, 0.06), K.gem);
  },
  crest(K, A, G) {
    const y0 = rim(0.92, 0.7);
    A(band({ y0, y1: TOP, out: 0.038, color: K.main, color2: K.shade(K.main, 1.2), rows: 8 }));
    A(ring(y0, 0.042, 0.016, -Math.PI, Math.PI, 48), K.second);
    // a zig-zag fin of lightning from the brow over the top
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.06, 0.16); sh.lineTo(0.02, 0.15); sh.lineTo(0.1, 0.3); sh.lineTo(-0.02, 0.13); sh.lineTo(0.02, 0.14); sh.lineTo(-0.04, 0); sh.lineTo(0, 0);
    const fin = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false }); fin.translate(0, 0, -0.0125); fin.rotateY(Math.PI / 2); fin.rotateX(-0.5); fin.translate(0, 1.07, 0.06);
    (K.r >= 3 ? G : A)(fin, K.r >= 3 ? K.glow : K.trim);
    for (const s of [-1, 1]) { const g = band({ y0: 0.74, y1: 0.86, a0: s * 1.25 - 0.3, a1: s * 1.25 + 0.3, out: 0.045, color: K.second, rows: 3, cols: 6 }); A(g); }
    if (K.r >= 2) for (const s of [-1, 1]) G(onSkin(gem(0.026 + K.r * 0.004), 0.95, s * 0.42, 0.05), K.gem);
  },
  quills(K, A, G) {
    // a cap of blue down with pale spots, a beak over the brow, orange cheeks, and a crest of long feathers swept back
    A(band({ y0: rim(0.94, 0.74), y1: TOP, out: 0.03, color: K.main, color2: K.shade(K.main, 1.25), rows: 8 }));
    A(ring(rim(0.94, 0.74), 0.034, 0.012, -Math.PI, Math.PI, 48), K.trimC);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) A(quill(vane(0.15 - i * 0.012, 0.075, i === 3 ? '#ffffff' : K.second, i === 3 ? '#dff2ff' : K.shade(K.second, 1.25), 0.1, 4), 0.845 - i * 0.033, s * 1.12, 0.034 + i * 0.002, 1, -s * (1.42 + i * 0.1), 0.08));
    { const p = surf(0.93, 0, 0.012); for (const [y, h, c, w] of [[0.012, 0.21, '#24384e', 1], [-0.012, 0.18, K.second, 0.82]]) { const b = new THREE.ConeGeometry(0.052 * w, h, 7); b.scale(1, 1, 0.62); b.rotateX(Math.PI / 2 + 0.2); b.translate(p.x, p.y + y, p.z + h * 0.42); A(b, c); } for (const s of [-1, 1]) A(stud(0.007).translate(p.x + s * 0.018, p.y + 0.036, p.z + 0.05), '#0e1a28'); }
    for (let i = 0; i < 12; i++) { const a = 0.7 + i * 0.44; A(stud(0.011).translate(...surf(0.99 + (i % 2) * 0.045, a, 0.034).toArray()), '#bff4ff'); }
    const n = 5 + K.r, L = 0.23 + K.r * 0.022;
    for (let i = 0; i < n; i++) { const k = i / (n - 1) - 0.5, a = Math.PI + k * 2.3, l = L * (1 - Math.abs(k) * 0.7); A(quill(vane(l, 0.085, K.main, K.shade(K.main, 1.5), 0.3), 1.0, a, 0.03, 1, k * 0.7, 0.62)); if (K.r >= 3) G(quill(new THREE.CylinderGeometry(0.004, 0.006, l * 0.8, 4).translate(0, l * 0.4, 0.014), 1.0, a, 0.03, 1, k * 0.7, 0.62), K.glow); }
    for (let i = 0; i < 6; i++) { const k = i / 5 - 0.5; A(quill(vane(L * 0.55, 0.07, K.second, K.shade(K.second, 1.2), 0.3), 0.955, Math.PI + k * 1.9, 0.03, 1, k * 0.7, 1.0)); }
    if (K.r >= 2) G(onSkin(gem(0.03 + K.r * 0.004), 0.975, 0, 0.045), K.gem);
  },
  circlet(K, A, G) {
    A(ring(0.955, 0.015, 0.016 + K.r * 0.002, -Math.PI, Math.PI, 48), K.trimC);
    // the sun at the front: a disc and its rays
    const sun = new THREE.CircleGeometry(0.055 + K.r * 0.006, 20); A(onSkin(sun, 0.985, 0, 0.03), K.r >= 2 ? K.gem : K.trim);
    const nR = 6 + K.r * 2; for (let i = 0; i < nR; i++) { const a = i / nR * TAU, r = new THREE.BoxGeometry(0.012, 0.05 + (i % 2) * 0.03 + K.r * 0.008, 0.006); r.translate(0, 0.09, 0); r.rotateZ(a); (K.r >= 3 ? G : A)(onSkin(r, 0.985, 0, 0.028), K.r >= 3 ? K.glow : K.trim); }
    if (K.r >= 4) G(new THREE.TorusGeometry(0.2, 0.012, 6, 40).rotateX(Math.PI / 2).translate(0, 1.27, 0), K.glow);
  },
  goggles(K, A, G) {
    A(ring(rim(0.955, 0.86), 0.02, 0.022, -Math.PI, Math.PI, 48), K.main);
    for (const s of [-1, 1]) {
      const f = new THREE.TorusGeometry(0.075, 0.018, 8, 20); A(onSkin(f, 0.975, s * 0.33, 0.04, 0.35), K.trim === '#7ff4ff' ? '#c8ccd8' : K.trim);
      const l = new THREE.CircleGeometry(0.066, 20); G(onSkin(l, 0.975, s * 0.33, 0.05, 0.35), K.r >= 2 ? K.gem : K.glow);
    }
    if (K.r >= 3) G(band({ y0: 1.02, y1: 1.06, a0: -0.9, a1: 0.9, out: 0.055, color: K.glow, rows: 1, cols: 16 }), K.glow);
  },
  hex(K, A, G) {
    const y0 = rim(0.92, 0.72);
    A(band({ y0, y1: TOP, out: 0.036, color: K.main, rows: 7, cols: 12, shade: (t, a) => 0.86 + 0.14 * ((Math.round(a / TAU * 12 + 0.5) + Math.round(t * 7)) % 2) }));
    A(ring(y0, 0.042, 0.015, -Math.PI, Math.PI, 12), K.second);
    // a hexagon of light on the brow, and a fin of hard light over the top
    const hx = new THREE.RingGeometry(0.035, 0.05, 6); G(onSkin(hx, 0.965, 0, 0.05), K.glow);
    const fin = new THREE.BoxGeometry(0.012, 0.09 + K.r * 0.02, 0.32); fin.translate(0, 1.12 + K.r * 0.01, -0.02); G(fin, K.glow);
    if (K.r >= 2) for (const s of [-1, 1]) G(onSkin(gem(0.024 + K.r * 0.004), 0.935, s * 0.5, 0.05), K.gem);
  }
};
const CHEST = {
  vest(K, A, G) {
    A(band({ y0: 0.2, y1: 0.49, a0: 0.32, a1: TAU - 0.32, out: 0.03, color: K.main, color2: K.shade(K.main, 1.12), rows: 7, cols: 32 }));
    for (const s of [-1, 1]) A(seam(s * 0.32, 0.2, 0.49, 0.036, 0.013), K.trimC);
    A(ring(0.2, 0.036, 0.014, 0.32, TAU - 0.32, 32), K.trimC);
    if (K.r >= 1) for (let i = 0; i < 3; i++) A(stud(0.018).translate(...surf(0.27 + i * 0.07, 0.42, 0.04).toArray()), K.trim);
    if (K.r >= 2) G(onSkin(gem(0.03 + K.r * 0.004), 0.42, -0.45, 0.05), K.gem);
    if (K.r >= 3) G(ring(0.34, 0.035, 0.006, 0.5, TAU - 0.5, 28), K.glow);
    if (K.r >= 4) for (const s of [-1, 1]) { const p = surf(0.47, s * 1.5, 0.03), d = new THREE.SphereGeometry(0.085, 14, 8, 0, TAU, 0, Math.PI / 2); d.scale(1, 0.5, 1.1); d.translate(p.x, p.y, p.z); A(tint(d, K.second)); A(ring(0.45, 0.04, 0.01, s * 1.5 - 0.32, s * 1.5 + 0.32, 8), K.trim); }
  },
  plate(K, A, G) {
    A(band({ y0: 0.17, y1: 0.49, out: 0.042, color: K.main, color2: K.shade(K.main, 1.18), rows: 8, cols: 40 }));
    A(ring(0.17, 0.048, 0.017, -Math.PI, Math.PI, 40), K.second);
    A(seam(0, 0.18, 0.48, 0.05, 0.014), K.trimC);
    for (const s of [-1, 1]) { const p = surf(0.47, s * 1.5, 0.04), d = new THREE.SphereGeometry(0.1, 14, 8, 0, TAU, 0, Math.PI / 2); d.scale(1, 0.55, 1.1); d.translate(p.x, p.y, p.z); A(tint(d, K.second)); A(ring(0.45, 0.05, 0.012, s * 1.5 - 0.35, s * 1.5 + 0.35, 8), K.trim); }
    if (K.r >= 1) for (let i = 0; i < 6; i++) A(stud().translate(...surf(0.24, (i - 2.5) * 0.45, 0.05).toArray()), K.trim);
    if (K.r >= 2) G(onSkin(gem(0.036 + K.r * 0.005), 0.36, 0, 0.06), K.gem);
    if (K.r >= 3) for (const s of [-1, 1]) G(seam(s * 0.55, 0.22, 0.44, 0.047, 0.006), K.glow);
  },
  mantle(K, A, G) {
    A(band({ y0: 0.25, y1: 0.49, out: 0.03, color: K.main, rows: 6, cols: 36 }));
    // the cloak at the back, swinging out a little as it falls
    A(band({ y0: 0.12, y1: 0.48, a0: Math.PI - 1.0, a1: Math.PI + 1.0, out: (t) => 0.03 + (1 - t) * 0.09, color: K.second, color2: K.main, rows: 8, cols: 18 }));
    A(ring(0.25, 0.036, 0.012, -Math.PI, Math.PI, 40), K.trimC);
    A(onSkin(new THREE.CircleGeometry(0.045, 16), 0.45, 0, 0.04), K.trimC);
    const n = 4 + K.r * 3; for (let i = 0; i < n; i++) { const a = Math.PI + (i / n - 0.5) * 1.8, y = 0.16 + ((i * 7) % 5) / 5 * 0.28; G(new THREE.OctahedronGeometry(0.012 + (i % 3) * 0.004, 0).translate(...surf(y, a, 0.04 + (1 - (y - 0.12) / 0.36) * 0.09 + 0.005).toArray()), K.glow); }
    if (K.r >= 2) G(onSkin(gem(0.03 + K.r * 0.005), 0.45, 0, 0.055), K.gem);
  },
  tunic(K, A, G) {
    A(band({ y0: 0.13, y1: 0.49, out: (t) => 0.03 + (1 - t) * 0.02, color: K.main, color2: K.second, stripes: 6, rows: 12, cols: 36 }));
    A(ring(0.13, 0.052, 0.013, -Math.PI, Math.PI, 40), K.trimC);
    const kite = new THREE.CircleGeometry(0.06, 4); kite.scale(0.8, 1.2, 1); (K.r >= 3 ? G : A)(onSkin(kite, 0.36, 0, 0.05), K.r >= 3 ? K.glow : K.trim);
    if (K.r >= 2) for (const s of [-1, 1]) G(onSkin(gem(0.024 + K.r * 0.004), 0.44, s * 0.9, 0.045), K.gem);
  },
  robe(K, A, G) {
    A(band({ y0: 0.07, y1: 0.49, out: (t) => 0.03 + Math.pow(1 - t, 2) * 0.09, color: K.main, color2: K.shade(K.main, 1.08), rows: 12, cols: 40 }));
    A(ring(0.075, 0.115, 0.016, -Math.PI, Math.PI, 48), K.trimC);
    A(seam(0, 0.08, 0.48, 0.05, 0.014), K.second);
    const sun = new THREE.CircleGeometry(0.05, 18); (K.r >= 3 ? G : A)(onSkin(sun, 0.4, 0, 0.05), K.r >= 3 ? K.glow : K.trim);
    if (K.r >= 2) G(onSkin(gem(0.028 + K.r * 0.004), 0.4, 0, 0.06), K.gem);
    if (K.r >= 4) G(ring(0.09, 0.12, 0.008, -Math.PI, Math.PI, 48), K.glow);
  },
  plumage(K, A, G) {
    // an orange breast under a collar of white feathers, and two small blue wings folded on the back
    A(band({ y0: 0.17, y1: 0.46, out: 0.032, color: K.second, color2: K.shade(K.second, 1.15), rows: 6, cols: 36 }));
    A(ring(0.17, 0.038, 0.013, -Math.PI, Math.PI, 40), K.trimC);
    A(band({ y0: 0.435, y1: 0.5, out: 0.04, color: '#ffffff', rows: 2, cols: 40 }));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) { const a = (i + (r % 2) * 0.5) / 24 * TAU; A(quill(vane(0.088, 0.1, '#ffffff', r === 2 && K.r ? '#cfeeff' : '#eef6fb', 0.16, 4), 0.505 - r * 0.026, a, 0.05 - r * 0.004, -1, 0, 0.16)); }
    const n = 5 + Math.min(3, K.r), L = 0.27 + K.r * 0.022;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.PI - s * (0.3 + t * 0.36), l = L * (0.72 + 0.28 * Math.sin(Math.PI * (0.25 + t * 0.6))); A(quill(vane(l, 0.1, K.shade(K.main, 0.8 + t * 0.2), K.shade(K.main, 1.35), 0.12), 0.46 - t * 0.02, a, 0.075 + t * 0.01, -1, s * (0.12 + t * 0.62), 0.24 + t * 0.12)); if (K.r >= 3 && i % 2 === 0) G(quill(new THREE.CylinderGeometry(0.003, 0.005, l * 0.8, 4).translate(0, l * 0.42, 0.018), 0.46 - t * 0.02, a, 0.075 + t * 0.01, -1, s * (0.12 + t * 0.62), 0.24 + t * 0.12), K.glow); }
    for (const s of [-1, 1]) for (let q = 0; q < 2; q++) for (let i = 0; i < 4 - q; i++) { const t = (i + q * 0.5) / 3; A(quill(vane(0.13, 0.09, K.shade(K.main, 1.15), q ? '#d9fbff' : K.shade(K.main, 1.6), 0.2, 4), 0.505 - q * 0.02, Math.PI - s * (0.24 + t * 0.44), 0.1 + q * 0.012, -1, s * (0.1 + t * 0.4), 0.26)); }
    if (K.r >= 2) G(onSkin(gem(0.032 + K.r * 0.005), 0.4, 0, 0.09), K.gem);
  },
  jacket(K, A, G) {
    A(band({ y0: 0.18, y1: 0.49, a0: 0.24, a1: TAU - 0.24, out: 0.035, color: K.main, color2: K.shade(K.main, 1.3), rows: 7, cols: 32 }));
    // neon piping down the front and round the hem, chevrons on the sides
    for (const s of [-1, 1]) G(seam(s * 0.24, 0.18, 0.49, 0.042, 0.009 + K.r * 0.002), K.second);
    G(ring(0.18, 0.042, 0.009, 0.24, TAU - 0.24, 32), K.second);
    for (const s of [-1, 1]) for (let i = 0; i < 2 + Math.min(2, K.r); i++) { const c = new THREE.BoxGeometry(0.09, 0.012, 0.006); c.rotateZ(s * 0.6); G(onSkin(c, 0.3 + i * 0.05, s * 1.4, 0.045), K.trim); }
    if (K.r >= 2) G(onSkin(gem(0.028 + K.r * 0.004), 0.42, 0.55, 0.05), K.gem);
  },
  core(K, A, G) {
    A(band({ y0: 0.17, y1: 0.49, out: 0.042, color: K.main, rows: 8, cols: 12, shade: (t, a) => 0.85 + 0.15 * ((Math.round(a / TAU * 12 + 0.5) + Math.round(t * 8)) % 2) }));
    A(ring(0.17, 0.047, 0.015, -Math.PI, Math.PI, 12), K.second); A(ring(0.49, 0.042, 0.012, -Math.PI, Math.PI, 12), K.second);
    const hx = new THREE.CircleGeometry(0.06 + K.r * 0.008, 6); G(onSkin(hx, 0.34, 0, 0.055), K.glow);
    G(onSkin(new THREE.RingGeometry(0.075 + K.r * 0.008, 0.085 + K.r * 0.008, 6), 0.34, 0, 0.056), K.r >= 2 ? K.gem : K.trim);
    if (K.r >= 3) for (const s of [-1, 1]) G(seam(s * 0.7, 0.2, 0.46, 0.05, 0.006), K.glow);
  }
};
const LEGS = {
  belt(K, A, G) {
    A(band({ y0: 0.17, y1: 0.235, out: 0.035, color: K.main, rows: 2, cols: 40 }));
    const b = new THREE.BoxGeometry(0.09, 0.07, 0.02); A(onSkin(b, 0.2, 0, 0.05), K.trimC);
    for (const s of [-1, 1]) { const p = new THREE.BoxGeometry(0.08, 0.07, 0.05); A(onSkin(p, 0.18, s * 1.6, 0.06), K.second); }
    if (K.r >= 2) G(onSkin(gem(0.022 + K.r * 0.004), 0.2, 0, 0.065), K.gem);
    if (K.r >= 3) G(ring(0.2, 0.04, 0.005, -Math.PI, Math.PI, 40), K.glow);
  },
  tassets(K, A, G) {
    A(band({ y0: 0.2, y1: 0.25, out: 0.035, color: K.second, rows: 2, cols: 40 }));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2, p = band({ y0: 0.075, y1: 0.215, a0: a - 0.26, a1: a + 0.26, out: (t) => 0.035 + (1 - t) * 0.05, color: K.main, color2: K.shade(K.main, 1.15), rows: 3, cols: 4 });
      A(p); A(seam(a, 0.08, 0.2, 0.06, 0.007), K.trimC);
    }
    if (K.r >= 2) G(onSkin(gem(0.022 + K.r * 0.004), 0.225, 0, 0.05), K.gem);
    if (K.r >= 3) G(ring(0.205, 0.05, 0.006, -Math.PI, Math.PI, 40), K.glow);
  },
  sash(K, A, G) {
    A(band({ y0: 0.17, y1: 0.25, out: 0.033, color: K.main, rows: 3, cols: 40 }));
    const kp = surf(0.21, 1.3, 0.05); A(new THREE.SphereGeometry(0.04, 10, 8).translate(kp.x, kp.y, kp.z), K.second);
    for (const k of [0, 1]) { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6, p = surf(0.2 - t * 0.15, 1.3 + k * 0.22 + t * 0.15, 0.055 + t * 0.03); pts.push([p.x, p.y, p.z, 0.022]); } const g = tubeGeo(pts, 5); g.scale(1, 1, 1); A(tint(g, K.second)); if (K.r >= 3) G(tubeGeo(pts.map(p => [p[0], p[1], p[2], 0.006]), 4), K.glow); }
    if (K.r >= 2) G(onSkin(gem(0.024 + K.r * 0.004), 0.21, 0, 0.05), K.gem);
  },
  tail(K, A, G) {
    // a blue sash with short feathers all round it, and the long fan of a tail behind
    A(band({ y0: 0.175, y1: 0.245, out: 0.036, color: K.main, rows: 3, cols: 40 })); A(ring(0.245, 0.04, 0.009, -Math.PI, Math.PI, 40), K.trimC);
    for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + 0.24; A(quill(vane(0.125, 0.115, i % 2 ? K.second : K.shade(K.main, 0.9), i % 2 ? K.shade(K.second, 1.2) : K.shade(K.main, 1.3), 0.15, 4), 0.2, a, 0.045, -1, 0, 0.3)); }
    const n = 5 + Math.min(2, K.r); for (let i = 0; i < n; i++) { const k = i / (n - 1) - 0.5, l = (0.26 + K.r * 0.02) * (1 - Math.abs(k) * 0.35); A(quill(vane(l, 0.095, K.main, K.shade(K.main, 1.5), 0.1), 0.215, Math.PI + k * 0.7, 0.05, -1, -k * 0.95, 0.85)); if (K.r >= 3) G(quill(new THREE.CylinderGeometry(0.003, 0.005, l * 0.8, 4).translate(0, l * 0.42, 0.018), 0.215, Math.PI + k * 0.7, 0.05, -1, -k * 0.95, 0.85), K.glow); }
    if (K.r >= 2) G(onSkin(gem(0.024 + K.r * 0.004), 0.21, 0, 0.055), K.gem);
  },
  greaves(K, A, G) {
    A(band({ y0: 0.075, y1: 0.24, out: 0.035, color: K.main, color2: K.shade(K.main, 0.85), rows: 5, cols: 40 }));
    A(ring(0.24, 0.045, 0.014, -Math.PI, Math.PI, 40), K.second);
    for (let i = 0; i < 1 + Math.min(2, K.r); i++) G(ring(0.11 + i * 0.04, 0.042, 0.006, -Math.PI, Math.PI, 40), K.glow);
    if (K.r >= 2) G(onSkin(gem(0.024 + K.r * 0.004), 0.2, 0, 0.05), K.gem);
  }
};
// the feet: built at their true size round a foot (about 0.13 across, 0.08 high, 0.36 long), then squeezed by the
// foot's own scale so they come out the right shape on it
const FOOT_S = new V3(1, 0.62, 1.38);
function bootShell(K, A, color, grow = 1.1) { const g = new THREE.SphereGeometry(0.13 * grow, 16, 10); g.scale(1, 0.66, 1.42); A(tint(g, color)); }
function cuff(K, A, color, y = 0.07, r = 0.086) { const g = new THREE.TorusGeometry(r, 0.016, 6, 20); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.25); g.translate(0, y, -0.04); A(tint(g, color)); }
// a band round the sole in the trim colour (plain on Common, gold on Legendary), studs from Uncommon
function welt(K, A, grow = 1.1) {
  const g = new THREE.TorusGeometry(0.13 * grow * 0.93, 0.011, 5, 26); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.42); g.translate(0, -0.03, 0); A(tint(g, K.trimC));
  if (K.r >= 1) for (const s of [-1, 1]) for (const z of [-0.07, 0.07]) A(tint(new THREE.SphereGeometry(0.011, 6, 4).translate(s * 0.13 * grow * 0.9, -0.022, z), K.trim));
}
const SOLE_GLOW = () => new THREE.TorusGeometry(0.13, 0.007, 4, 26).rotateX(Math.PI / 2).scale(1, 1, 1.42).translate(0, -0.05, 0);
const FEET = {
  boots(K, A, G) { bootShell(K, A, K.main); cuff(K, A, K.second); welt(K, A); if (K.r >= 2) G(gem(0.022).translate(0, 0.064, 0.148), K.gem); if (K.r >= 3) G(SOLE_GLOW(), K.glow); },
  spurs(K, A, G) { bootShell(K, A, K.main); cuff(K, A, K.second); welt(K, A); const c = new THREE.ConeGeometry(0.018, 0.08, 6); c.rotateX(-Math.PI / 2); c.translate(0, 0.01, -0.22); (K.r >= 3 ? G : A)(c, K.r >= 3 ? K.glow : K.trim); if (K.r >= 2) G(gem(0.022).translate(0, 0.064, 0.148), K.gem); },
  hooves(K, A, G) { bootShell(K, A, K.main, 1.12); A(tint(new THREE.BoxGeometry(0.008, 0.06, 0.05).translate(0, -0.005, 0.17), '#3a3448')); cuff(K, A, K.trim); welt(K, A, 1.12); if (K.r >= 2) G(gem(0.022).translate(0, 0.064, 0.148), K.gem); if (K.r >= 3) G(SOLE_GLOW(), K.glow); },
  wings(K, A, G) {
    bootShell(K, A, K.main); cuff(K, A, K.second); welt(K, A);
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([s * (0.12 + t * 0.06), 0.02 + t * 0.09, -0.04 - t * 0.12, 0.022 * Math.sin(Math.PI * Math.min(1, t + 0.1)) + 0.003]); } A(tint(tubeGeo(pts, 5), '#ffffff')); if (K.r >= 3) G(tubeGeo(pts.map(p => [p[0], p[1], p[2], 0.005]), 4), K.glow); }
    if (K.r >= 2) G(gem(0.022).translate(0, 0.064, 0.148), K.gem);
  },
  talons(K, A, G) {
    // orange scales, a cuff of white down, three dark claws in front and one behind
    bootShell(K, A, K.second, 1.09); welt(K, A, 1.09);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, f = vane(0.075, 0.07, '#ffffff', '#dff2ff', 0.1, 3); f.rotateX(0.5); f.rotateY(a); f.translate(Math.sin(a) * 0.062, 0.05, Math.cos(a) * 0.075 - 0.04); A(f); }
    for (const [x, z, y] of [[-0.062, 0.165, 0.45], [0, 0.185, 0], [0.062, 0.165, -0.45], [0, -0.17, Math.PI]]) { const c = new THREE.ConeGeometry(0.021, 0.095, 6); c.rotateX(Math.PI / 2 + 0.35); c.rotateY(-y); c.translate(x, -0.025, z + (z > 0 ? 0.03 : -0.03)); (K.r >= 3 ? G : A)(c, K.r >= 3 ? K.glow : '#2a3548'); }
    if (K.r >= 2) G(gem(0.022).translate(0, 0.064, 0.13), K.gem); if (K.r >= 3) G(SOLE_GLOW(), K.glow);
  },
  sandals(K, A, G) {
    const sole = new THREE.CylinderGeometry(0.14, 0.14, 0.025, 18); sole.scale(1, 1, 1.45); sole.translate(0, -0.07, 0); A(tint(sole, K.second));
    for (const z of [-0.08, 0.02, 0.11]) { const t = new THREE.TorusGeometry(0.115, 0.012, 5, 18, Math.PI); t.translate(0, -0.05, 0); t.translate(0, 0, z); A(tint(t, K.trim)); }
    if (K.r >= 2) G(gem(0.02).translate(0, 0.05, 0.02), K.gem); if (K.r >= 3) G(new THREE.TorusGeometry(0.14, 0.006, 4, 22).rotateX(Math.PI / 2).scale(1, 1, 1.45).translate(0, -0.06, 0), K.glow);
  },
  sneakers(K, A, G) {
    bootShell(K, A, K.main, 1.08);
    const sole = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18); sole.scale(1, 1, 1.45); sole.translate(0, -0.06, 0.01); A(tint(sole, '#f4f6ff'));
    G(new THREE.TorusGeometry(0.15, 0.008, 4, 24).rotateX(Math.PI / 2).scale(1, 1, 1.45).translate(0, -0.04, 0.01), K.second);
    for (const s of [-1, 1]) G(new THREE.BoxGeometry(0.006, 0.012, 0.12).rotateX(0.3).translate(s * 0.138, 0.0, -0.02), K.trim);
    if (K.r >= 2) G(gem(0.02).translate(0, 0.064, 0.148), K.gem);
  },
  grav(K, A, G) {
    bootShell(K, A, K.main, 1.12); cuff(K, A, K.second); welt(K, A, 1.12);
    G(new THREE.TorusGeometry(0.12 + K.r * 0.006, 0.01, 4, 24).rotateX(Math.PI / 2).scale(1, 1, 1.35).translate(0, -0.085, 0), K.glow);
    if (K.r >= 2) G(gem(0.022).translate(0, 0.064, 0.148), K.gem);
  }
};
const BUILD = { head: HEAD, chest: CHEST, legs: LEGS, feet: FEET };

// ---------- one piece's meshes (kept, as the same piece is drawn again and again) ----------
const cache = new Map();
const MAT = { body: null, glow: null };
function mats() {
  if (!MAT.body) { MAT.body = worldMat({ vc: true, wrap: 0.5, rim: 1.4, double: true }); MAT.glow = glowMat('#ffffff', { vc: true, k: 1.7 }); MAT.glowHi = glowMat('#ffffff', { vc: true, k: 2.6 }); }
  return MAT;
}
function colours(p) {
  const L = SETS[p.set].look, r = rarityIndex(p.rarity), R = RARITY[p.rarity];
  const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
  // finer with rarity: Common is plain (its edges the same as its cloth), Uncommon gets its set's trim, Rare
  // gems, Epic glowing seams, Legendary all of it edged in gold
  const main = r === 0 ? shade(L.main, 0.86) : L.main;
  const trim = r >= 4 ? GOLD : r === 0 ? shade(L.second, 0.9) : L.trim;
  return { main, second: r === 0 ? shade(L.second, 0.85) : L.second, trim, trimC: r === 0 ? shade(L.main, 0.7) : trim, glow: L.glow, gem: r >= 4 ? '#ffcf5a' : R.color, r, shade };
}
export function pieceGeometry(p) {
  const key = p.set + '|' + p.slot + '|' + p.rarity;
  if (cache.has(key)) return cache.get(key);
  const K = colours(p), parts = [], glows = [];
  const A = (g, c) => { if (c) tint(g, c); else if (!g.attributes.color) tint(g, K.main); parts.push(g); };
  const G = (g, c) => { tint(g, c || K.glow); glows.push(g); };
  const shape = SETS[p.set].look[p.slot], fn = BUILD[p.slot][shape];
  if (fn) fn(K, A, G);
  const strip = (g) => { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); return g; };
  const out = { body: parts.length ? merge(parts.map(strip)) : null, glow: glows.length ? merge(glows.map(strip)) : null, feet: p.slot === 'feet', r: K.r };
  if (out.feet) for (const g of [out.body, out.glow]) if (g) g.scale(1 / FOOT_S.x, 1 / FOOT_S.y, 1 / FOOT_S.z);
  cache.set(key, out);
  return out;
}

// ---------- putting it on the bean ----------
// rig: a BeanRig; W: { head, chest, legs, feet } -> piece or null
export function dressBean(rig, W) {
  const M = mats();
  if (!rig._footMat) rig._footMat = rig.feet[0].material;   // (the bean's own feet, kept for when the boots come off)
  for (const m of rig.armorMeshes || []) m.parent && m.parent.remove(m);
  rig.armorMeshes = []; rig.armorGlow = [];
  let best = -1;
  for (const slot of ['head', 'chest', 'legs', 'feet']) {
    const p = W && W[slot]; if (!p) continue;
    const g = pieceGeometry(p); best = Math.max(best, g.r);
    const hosts = g.feet ? rig.feet : [rig.body];
    for (const h of hosts) {
      if (g.body) { const m = new THREE.Mesh(g.body, M.body); m.castShadow = true; h.add(m); rig.armorMeshes.push(m); }
      if (g.glow) { const m = new THREE.Mesh(g.glow, g.r >= 4 ? M.glowHi : M.glow); h.add(m); rig.armorMeshes.push(m); rig.armorGlow.push(m); }
    }
  }
  // the boots stand in for the bean's own feet (the bean's feet are hidden under them)
  const boots = !!(W && W.feet);
  for (const f of rig.feet) f.material = boots ? (rig._hideFoot || (rig._hideFoot = new THREE.MeshBasicMaterial({ visible: false }))) : rig._footMat;
  rig.armorBest = best;
  return best;
}
