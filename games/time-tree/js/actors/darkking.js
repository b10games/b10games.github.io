// The Dark King. Tall and thin, wrapped in a long cloak that frays into Gloom at the hem, a collar of
// withered leaves on his shoulders, a deep hood with two pale gold eyes in the dark (sad eyes, not cruel
// ones), and a crown of dead branches. Who he was is a secret the story keeps for later.
// He floats rather than walks. His arms can hang, reach out, or hold something to his chest.
import { THREE, worldMat, glowMat, tubeGeo, blobGeo, tint, merge, clamp, lerp, damp, TAU } from '../core/engine.js';
import { leafGeo } from './bean.js';
import { HoodRibbon } from './ribbonwear.js';

const V = THREE.Vector3;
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
      lining: glowMat('#7a2ad0', { k: 0.9, double: true })
    };
    M.cloak.color.set('#ffffff'); M.leaf.color.set('#ffffff'); M.crown.color.set('#ffffff');
    // the cloak: wide at the hem, narrow at the shoulders, the hem torn into points
    const prof = [[1.25, 0], [1.02, 0.55], [0.8, 1.4], [0.64, 2.3], [0.6, 3.1], [0.66, 3.62], [0.5, 3.95], [0.2, 4.08], [0.02, 4.1]];
    const cg = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 48, 0, TAU);
    {
      const p = cg.attributes.position, col = new Float32Array(p.count * 3), lo = new THREE.Color('#0c0618'), hi = new THREE.Color('#3a2260'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        if (y < 0.05) p.setY(i, -0.15 - 0.45 * Math.pow(Math.abs(Math.sin(a * 6.5 + Math.sin(a * 3) * 0.8)), 1.6));
        // folds running down the cloak
        const k = 1 + 0.05 * Math.sin(a * 9) * Math.min(1, (3.6 - y) / 2);
        if (y < 3.7) { p.setX(i, x * k); p.setZ(i, z * k); }
        c.copy(lo).lerp(hi, clamp(y / 4, 0, 1) * 0.8 + 0.1 * Math.sin(a * 9)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); cg.computeVertexNormals();
    }
    this.cloak = new THREE.Mesh(cg, M.cloak); this.body.add(this.cloak);
    // a faint violet glow inside the hem
    const ln = new THREE.CylinderGeometry(1.05, 1.2, 0.5, 32, 1, true); ln.translate(0, 0.1, 0);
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
    const cr = [];
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.5 + (i - 3) * 0.42, lean = 0.35 + Math.abs(i - 3) * 0.12, h = 0.95 - Math.abs(i - 3) * 0.12 + R() * 0.15;
      const bx = Math.sin(a) * 0.38, bz = -Math.cos(a) * 0.38 * 0.5 + 0.05, pts = [];
      for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([bx + Math.sin(a) * lean * t, 0.82 + t * h, bz - Math.cos(a) * 0.12 * t + Math.sin(t * 3 + i) * 0.04, 0.055 * (1 - t * 0.85)]); }
      cr.push(tubeGeo(pts, 5));
      for (let k = 2; k <= 4; k++) { const p = pts[k], s2 = (k % 2 ? 1 : -1), tw = []; for (let q = 0; q <= 3; q++) { const t = q / 3; tw.push([p[0] + s2 * 0.16 * t + Math.sin(a) * 0.05 * t, p[1] + 0.2 * t, p[2] + 0.04 * t, 0.025 * (1 - t * 0.8)]); } cr.push(tubeGeo(tw, 4)); }
    }
    const crown = merge(cr.map(g => g.toNonIndexed()));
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
    this.collar = new THREE.Mesh(merge(lv), M.leaf); this.body.add(this.collar);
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
    this.t = 0;
  }
  // where his hands meet when he holds something to his chest
  holdWorld(out) { return this.body.localToWorld(out.set(0, 2.85 + this.cur.lift * 0.9, 0.75 + this.cur.reach * 0.4)); }
  update(dt) {
    this.t += dt; const t = this.t, A = this.a, C = this.cur;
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
    const pulse = 1 + Math.sin(t * 2.3) * 0.12; for (const e of this.eyes) e.scale.set(1.5 * pulse, 0.75 * pulse, 0.5);
    this.ribbon.update(dt, this.pull);
  }
}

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
