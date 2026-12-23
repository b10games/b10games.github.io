// The Dark King. Tall and thin, wrapped in a long cloak that frays into Gloom at the hem, a collar of
// withered leaves on his shoulders, a deep hood with two pale gold eyes in the dark (sad eyes, not cruel
// ones), and a crown of dead branches. Who he was is a secret the story keeps for later.
// He floats rather than walks. His arms can hang, reach out, or hold something to his chest.
import { THREE, worldMat, glowMat, tubeGeo, blobGeo, tint, merge, clamp, lerp, damp, TAU } from '../core/engine.js';
import { leafGeo } from './bean.js';
import { HoodRibbon } from './ribbonwear.js';

const V = THREE.Vector3;
export const REST = { on: 0, lx: 0, lz: 0.12, lh: 0, rx: 0, rz: 0.12, rh: 0, lean: 0, roll: 0, spin: 0, sink: 0, flare: 0, twist: 0, sit: 0, headP: 0, headY: 0, lid: 0, ruffle: 0 };
const st = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let INKMAP = null;
function rngLite(s) { return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

export class DarkKing {
  constructor() {
    const R = rngLite(77);
    const root = this.root = new THREE.Group();
    this.body = new THREE.Group(); root.add(this.body);
    const M = this.mats = {
      cloak: worldMat({ vc: true, wrap: 0.35, rim: 1.8, emissive: '#2a0b4a', ei: 0.55, double: true }),
      leaf: worldMat({ vc: true, wrap: 0.5, rim: 1.3, double: true, emissive: '#2a1206', ei: 0.3 }),
      crown: worldMat({ vc: true, wrap: 0.3, rim: 1.5, emissive: '#3a1260', ei: 0.45 }),
      eye: glowMat('#ffe08a', { k: 3.4 }),
      dark: new THREE.MeshBasicMaterial({ color: 0x050208 }),
      lining: glowMat('#7a2ad0', { k: 0.85, double: true, add: true, vc: true })
    };
    M.cloak.color.set('#ffffff'); M.leaf.color.set('#ffffff'); M.crown.color.set('#ffffff');
    // the cloak: wide at the hem, narrow at the shoulders, the hem torn into points
    const prof = [[1.25, 0], [1.02, 0.55], [0.8, 1.4], [0.64, 2.3], [0.6, 3.1], [0.66, 3.62], [0.5, 3.95], [0.2, 4.08], [0.02, 4.1]];
    const cg = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 96, 0, TAU);
    {
      const p = cg.attributes.position, col = new Float32Array(p.count * 3), lo = new THREE.Color('#0c0618'), hi = new THREE.Color('#3a2260'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        if (y < 0.05) p.setY(i, 0.12 - 0.72 * Math.pow(Math.abs(Math.sin(a * 6.5 + Math.sin(a * 3) * 0.8)), 1.3) - 0.16 * Math.abs(Math.sin(a * 23 + 1)));
        // folds running down the cloak
        const k = 1 + 0.05 * Math.sin(a * 9) * Math.min(1, (3.6 - y) / 2);
        if (y < 3.7) { p.setX(i, x * k); p.setZ(i, z * k); }
        c.copy(lo).lerp(hi, clamp(y / 4, 0, 1) * 0.8 + 0.1 * Math.sin(a * 9)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); cg.computeVertexNormals();
    }
    this.cloak = new THREE.Mesh(cg, M.cloak); this.body.add(this.cloak);
    // a faint violet glow inside the hem
    const ln = new THREE.CylinderGeometry(0.98, 1.16, 0.62, 40, 1, true); ln.translate(0, 0.0, 0);
    { const p = ln.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(p.getY(i) > 0 ? 0 : 1, i * 3, i * 3 + 3); ln.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    this.lining = new THREE.Mesh(ln, M.lining); this.body.add(this.lining);
    // the hood and the dark inside it, with the eyes
    const head = this.head = new THREE.Group(); head.position.set(0, 4.1, 0.02); this.body.add(head);
    const hood = blobGeo(0.5, 5, 2, 0.08, 1, 1.2); hood.scale(0.92, 1.25, 1.05); hood.translate(0, 0.42, -0.06);
    // pull the top of the hood back into a point
    { const p = hood.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.6) { p.setZ(i, p.getZ(i) - (y - 0.6) * 0.9); } } hood.computeVertexNormals(); }
    head.add(new THREE.Mesh(tint(hood, '#2a1846'), M.cloak));
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), M.dark); face.scale.set(0.95, 1.2, 1); face.position.set(0, 0.36, 0.43); head.add(face);
    this.eyes = [];
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), M.eye); e.scale.set(1.5, 0.75, 0.5); e.position.set(s * 0.12, 0.42, 0.46); e.rotation.z = -s * 0.18; head.add(e); this.eyes.push(e); }
    // the crown: dead branches growing up out of the hood, with thorny twigs
    const cr = [], parts = (L, k) => { const n = L.map(g => g.index ? g.index.count : g.attributes.position.count), o = []; for (let i = 0; i < n.length; i += k) o.push(n.slice(i, i + k).reduce((a, b) => a + b, 0)); return o; };   // (which corners belong to which branch and which leaf: they can come loose)
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.42, lean = 0.35 + Math.abs(i - 3) * 0.12, h = 0.95 - Math.abs(i - 3) * 0.12 + R() * 0.15;
      const bx = Math.sin(a) * 0.38, bz = -Math.cos(a) * 0.38 * 0.5 + 0.05, pts = [];
      for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([bx + Math.sin(a) * lean * t, 0.82 + t * h, bz - Math.cos(a) * 0.12 * t + Math.sin(t * 3 + i) * 0.04, 0.055 * (1 - t * 0.85)]); }
      cr.push(tubeGeo(pts, 5));
      for (let k = 2; k <= 4; k++) { const p = pts[k], s2 = (k % 2 ? 1 : -1), tw = []; for (let q = 0; q <= 3; q++) { const t = q / 3; tw.push([p[0] + s2 * 0.16 * t + Math.sin(a) * 0.05 * t, p[1] + 0.2 * t, p[2] + 0.04 * t, 0.025 * (1 - t * 0.8)]); } cr.push(tubeGeo(tw, 4)); }
    }
    this.crownParts = parts(cr, 4); const crown = merge(cr.map(g => g.toNonIndexed()));
    { const p = crown.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color('#1a0f22'), b = new THREE.Color('#5a3a6a'), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, clamp((p.getY(i) - 0.8) / 1.1, 0, 1)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } crown.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    this.crown = new THREE.Mesh(crown, M.crown); head.add(this.crown);
    // the one thing on him that is not black
    this.ribbon = new HoodRibbon(head); this.pull = null;
    // the collar of withered leaves round the shoulders
    const lv = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, g = leafGeo(0.75 + R() * 0.3, 0.26, 0.3, -0.15, 6).toNonIndexed();
      g.rotateX(Math.PI * 0.5 + 0.55 + R() * 0.2); g.rotateY(-a + Math.PI * 0.5); g.translate(Math.cos(a) * 0.5, 3.9, Math.sin(a) * 0.5);
      const c = new THREE.Color().setHSL(0.06 + R() * 0.05, 0.45, 0.16 + R() * 0.1); if (R() < 0.35) c.setHSL(0.78, 0.35, 0.22);
      lv.push(tint(g, c));
    }
    this.collarParts = parts(lv, 1); this.collar = new THREE.Mesh(merge(lv), M.leaf); this.body.add(this.collar);
    // arms: long sleeves from the shoulders, thin twig fingers
    this.arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * 0.58, 3.72, 0.02); this.body.add(sh);
      const sl = tubeGeo([[0, 0, 0, 0.2], [s * 0.08, -0.5, 0.04, 0.2], [s * 0.12, -1.0, 0.06, 0.22], [s * 0.14, -1.38, 0.08, 0.3]], 10);
      sh.add(new THREE.Mesh(tint(sl.toNonIndexed(), '#24143a'), M.cloak));
      const hand = new THREE.Group(); hand.position.set(s * 0.14, -1.42, 0.08); sh.add(hand);
      const fg = [];
      for (let f = 0; f < 4; f++) { const fa = (f - 1.5) * 0.32, pts = []; for (let k = 0; k <= 3; k++) { const t = k / 3; pts.push([Math.sin(fa) * 0.12 * t + s * 0.02, -0.06 - t * 0.38, Math.cos(fa) * 0.05 + t * t * 0.12, 0.035 * (1 - t * 0.7)]); } fg.push(tubeGeo(pts, 4).toNonIndexed()); }
      hand.add(new THREE.Mesh(tint(merge(fg), '#140a1e'), M.crown));
      this.arms.push({ sh, hand, s });
    }
    root.traverse(o => { if (o.isMesh && o.material !== M.eye && o.material !== M.lining && o.material !== M.dark) o.castShadow = true; });
    // pose: 0..1 each, eased towards
    this.a = { reach: 0, hold: 0, lift: 0, bow: 0, look: 0 };
    this.cur = { reach: 0, hold: 0, lift: 0, bow: 0, look: 0 };
    // A fight asks more of him than a film: each arm by itself (l: his left, r: his right; x forward and up, z out to the side,
    // h the hand), a cloak that flares, twists and drags behind him, a body that leans, spins, sinks and sits, eyes that
    // close. `on` says how much of all this counts, `rate` how quickly he gets there.
    this.f = Object.assign({}, REST); this.fc = Object.assign({}, REST); this.rate = 8; this.drag = new V(); this.bent = false; this.rest0 = null;
    this.t = 0;
  }
  // at the end of time it can be seen what the cloak is made of: everything he ever wrote, line under line
  written(k = 1) {
    if (!INKMAP) {
      const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), R = rngLite(12); c.fillStyle = '#0e0a16'; c.fillRect(0, 0, S, S); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
      for (let y = 26; y < S * 0.86; y += 25) { let x = -R() * 40; c.lineWidth = 2 + R() * 0.8; c.globalAlpha = 0.45 + R() * 0.55; while (x < S) { const w = 22 + R() * 74, n = Math.round(w / 8); c.beginPath(); c.moveTo(x, y); for (let i = 0; i < n; i++) { const a = x + i / n * w, b = x + (i + 1) / n * w, h = R() < 0.22 ? 17 : R() < 0.15 ? -10 : 8; c.quadraticCurveTo((a + b) / 2 - 2, y - h * (0.7 + R() * 0.5), b, y + (R() - 0.5) * 2.4); } c.stroke(); x += w + 13; } }
      INKMAP = new THREE.CanvasTexture(cv); INKMAP.wrapS = THREE.RepeatWrapping; INKMAP.repeat.set(2, 1); INKMAP.anisotropy = 4;
    }
    const M = this.mats.cloak; if (!M.emissiveMap) { M.emissiveMap = INKMAP; M.needsUpdate = true; } M.emissive.set('#7a45e0'); M.emissiveIntensity = k;
  }
  // where his hands meet when he holds something to his chest
  holdWorld(out) { return this.body.localToWorld(out.set(0, 2.85 + this.cur.lift * 0.9, 0.75 + this.cur.reach * 0.4)); }
  update(dt) {
    this.t += dt; const t = this.t, A = this.a, C = this.cur; if (this.fallen) { this.fallen.tick(dt); return; }   // (actors/king_fall.js)
    for (const k in A) C[k] = damp(C[k], A[k], 3, dt);
    // floating, the cloak swaying
    this.body.position.y = 0.25 + Math.sin(t * 1.1) * 0.12;
    this.body.rotation.x = C.bow * 0.25 + Math.sin(t * 0.7) * 0.02;
    this.cloak.rotation.y = Math.sin(t * 0.9) * 0.04;
    this.cloak.scale.set(1 + Math.sin(t * 1.7) * 0.015, 1, 1 + Math.cos(t * 1.3) * 0.015);
    this.head.rotation.x = -C.look * 0.35 + C.bow * 0.3; this.head.rotation.y = Math.sin(t * 0.4) * 0.06;
    for (const L of this.arms) {
      // hanging, reaching forward (and up), or holding to the chest
      const hangX = Math.sin(t * 1.1 + L.s) * 0.04, reachX = -1.35 - C.lift * 0.45, holdX = -0.95 - C.lift * 0.7;
      L.sh.rotation.x = lerp(lerp(hangX, reachX, C.reach), holdX, C.hold);
      L.sh.rotation.z = L.s * lerp(lerp(0.12, 0.05, C.reach), -0.42, C.hold);
      L.hand.rotation.x = lerp(0, -0.4, C.reach) + C.hold * 0.5;
    }
    const F = this.f, G = this.fc; for (const k in F) G[k] = k === 'spin' ? F[k] : damp(G[k], F[k], this.rate, dt); const on = G.on;
    if (on > 0.001) {
      for (const L of this.arms) {
        const q = L.s < 0 ? 'r' : 'l'; L.sh.rotation.x = lerp(L.sh.rotation.x, -G[q + 'x'] + Math.sin(t * 1.3 + L.s) * 0.03, on); L.sh.rotation.z = lerp(L.sh.rotation.z, L.s * G[q + 'z'], on); L.hand.rotation.x = lerp(L.hand.rotation.x, -G[q + 'h'], on);
      }
      this.body.rotation.x += G.lean * on; this.body.rotation.z = G.roll * on; this.body.rotation.y = G.spin * on; this.body.position.y -= G.sink * on; this.head.rotation.x += G.headP * on; this.head.rotation.y += G.headY * on;
    } else if (this.body.rotation.y || this.body.rotation.z) this.body.rotation.y = this.body.rotation.z = 0;
    this.drape(on);
    const pulse = 1 + Math.sin(t * 2.3) * 0.12; for (const e of this.eyes) e.scale.set(1.5 * pulse, 0.75 * pulse * (1 - G.lid * on * 0.86), 0.5);
    this.ribbon.update(dt, this.pull);
  }
}

// The cloak itself, bent point by point: it flares and lags when he spins, trails behind him when he moves, and falls over
// his knees when he sits
DarkKing.prototype.drape = function (on) {
  const G = this.fc, d = this.drag, fl = G.flare * on, tw = G.twist * on, si = G.sit * on, ru = G.ruffle * on, dx = d.x * on, dz = d.z * on, any = Math.abs(fl) + Math.abs(tw) + si + ru + Math.abs(dx) + Math.abs(dz) > 0.004; if (!any && !this.bent) return; this.bent = any;
  const g = this.cloak.geometry, A = g.attributes.position, p = A.array, b = this.rest0 || (this.rest0 = p.slice()), t = this.t;
  for (let i = 0; i < b.length; i += 3) {
    const x = b[i], y = b[i + 1], z = b[i + 2], u = clamp(1 - y / 3.75, 0, 1.15), u2 = u * u, a = tw * u2, c = Math.cos(a), s = Math.sin(a), an = Math.atan2(z, x), r = 1 + fl * u2 * 1.45 + (ru + Math.abs(fl) * 0.35) * u2 * 0.3 * Math.sin(an * 5 + t * 11);
    let X = (x * c + z * s) * r, Z = (-x * s + z * c) * r, Y = y + fl * u2 * 1.05 + ru * u2 * 0.16 * Math.sin(an * 3 - t * 9); X += dx * u2; Z += dz * u2 + si * 1.3 * st(2.5, 1.5, y); Y += si * 0.4 * st(2.5, 1.7, y) * st(0.5, 1.7, y); p[i] = X; p[i + 1] = Y; p[i + 2] = Z;
  }
  A.needsUpdate = true; g.computeVertexNormals(); this.lining.scale.set(1 + fl * 1.2, 1, 1 + fl * 1.2); this.lining.position.set(dx, fl * 0.8, dz + si * 1.3); this.lining.visible = si < 0.5;
};

// The Heart of the Time Tree: a green-gold jewel of light with two rings of gold turning round it
export class HeartGem {
  constructor() {
    const g = this.root = new THREE.Group();
    this.core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), glowMat('#d8ff8a', { k: 3.2 })); g.add(this.core);
    this.shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 0), glowMat('#7dff6a', { k: 1.2, add: true, opacity: 0.5 })); g.add(this.shell);
    this.rings = [];
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.0 + i * 0.35, 0.06, 6, 64), glowMat('#ffd76a', { k: 2.4 })); r.rotation.x = i ? 1.1 : -0.5; g.add(r); this.rings.push(r); }
    this.halo = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), glowMat('#b6ff6a', { k: 0.6, add: true, opacity: 0.2 })); g.add(this.halo);
    this.t = 0; this.dim = 0;
  }
  update(dt) {
    this.t += dt; const t = this.t;
    const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) * 0.12;
    this.core.scale.setScalar(beat); this.core.rotation.y += dt * 0.4; this.shell.rotation.y -= dt * 0.25; this.shell.rotation.x += dt * 0.15;
    this.rings[0].rotation.z += dt * 0.7; this.rings[1].rotation.z -= dt * 0.5; this.rings[1].rotation.y += dt * 0.3;
    this.halo.scale.setScalar(1 + Math.sin(t * 2.6) * 0.04);
  }
}
