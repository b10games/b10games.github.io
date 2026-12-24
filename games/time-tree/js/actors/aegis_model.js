// AEGIS, the guardian machine of Neon City. The city built it a hundred years ago to keep its people safe, and
// it slept under the field of Antler Stadium (where the Antler Ring stood in the age of the forest). Its makers
// built it in memory of the old stag guardian of the forest: it wears a crown of antlers made of light.
// It is tall and white and gold and floats on a hover skirt instead of legs, with one great round eye. In its
// left hand a shield of seven hexagons of hard light, in its right a lance of light. While the Gloom is in it,
// its lights burn violet and violet cracks run over its armour; freed, they turn the city's cyan.
// The fight drives it through `a` (listed in the constructor); the body works out the rest.
import { THREE, worldMat, glowMat, tubeGeo, merge, clamp, lerp, damp, TAU } from '../core/engine.js';

const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler;
const GLOOM = new THREE.Color('#c45aff'), CITY = new THREE.Color('#5ef0ff');
const CORE_GLOOM = new THREE.Color('#b44aff'), CORE_FREE = new THREE.Color('#7dffb0');
const _v = new V(), _w = new V(), _q = new Q(), _q2 = new Q(), _e = new E(), _m = new THREE.Matrix4(), _c = new THREE.Color();

const lathe = (prof, seg = 32) => new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg);
const at = (g, x, y, z) => { g.translate(x, y, z); return g; };

// where each of the seven hexagons sits in the shield (flat-topped hexagons: one in the middle, six round it)
export const HEX_R = 0.5;
// split off the shield, the hexagons circle low round it like a turning fence (radius, height, size)
export const FENCE_R = 5.2, FENCE_Y = 1.2, FENCE_S = 1.5;
const HEX_AT = [[0, 0]];
for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, d = Math.sqrt(3) * HEX_R * 1.06; HEX_AT.push([Math.cos(a) * d, Math.sin(a) * d]); }

// the poses of the lance arm: [shoulder x, shoulder z, elbow x, wrist x]
const R_REST = [-0.25, 0.2, -1.35, -1.5], R_DRAW = [0.55, 0.35, -1.9, -0.02], R_THRUST = [-1.0, 0.06, -0.06, 0];   // (the thrust stabs down at a small bean)
// the sweep: crouched low on its skirt, the arm hanging down and out, the wrist turning the blade flat over the grass
const R_SWEEP = [-0.15, 0.35, 0, 0], SWEEP_WRIST = 1.07;
// the shield arm: guard (in front of the chest) and low (at the side)
const L_GUARD = [-1.05, 0.38, -0.95], L_LOW = [-0.18, -0.28, -0.55];
// braced: the shield held low in front, its face tipped down at whoever is small and close (the hand grips its top)
const L_BRACE = [-0.56, 0.32, -0.64];

export class AegisModel {
  constructor() {
    const root = this.root = new THREE.Group();
    const body = this.body = new THREE.Group(); root.add(body);
    const M = this.mats = {
      armor: worldMat({ color: '#f1eff6', wrap: 0.45, rim: 1.1 }),
      plate: worldMat({ color: '#dcdae6', wrap: 0.45, rim: 1.1 }),
      gold: worldMat({ color: '#e8c060', wrap: 0.4, rim: 1.3 }),
      dark: worldMat({ color: '#3a3e4e', wrap: 0.4, rim: 1.0 }),
      light: glowMat('#ffffff', { k: 1 }),
      core: glowMat('#ffffff', { k: 1 }),
      eye: glowMat('#ffffff', { k: 1 }),
      crack: glowMat('#ffffff', { add: true, opacity: 1 }),
      face: glowMat('#ffffff', { add: true, opacity: 0.5, double: true, depthWrite: false }),
      rim: glowMat('#ffffff', { k: 1, double: true }),
      jet: glowMat('#ffffff', { add: true, opacity: 0.7, double: true, depthWrite: false })
    };
    const mesh = (g, m, parent = body) => { const o = new THREE.Mesh(g, m); o.castShadow = m !== M.light && m !== M.face && m !== M.jet && m !== M.crack; parent.add(o); return o; };

    // ---------- the hover skirt, and the light under it ----------
    mesh(lathe([[0.5, 0.6], [0.85, 0.78], [1.3, 1.3], [1.58, 1.95], [1.64, 2.3], [1.48, 2.48], [1.0, 2.56]], 40), M.armor);
    mesh(at(new THREE.TorusGeometry(1.62, 0.07, 8, 48).rotateX(Math.PI / 2), 0, 2.3, 0), M.gold);
    mesh(at(new THREE.TorusGeometry(1.0, 0.05, 6, 40).rotateX(Math.PI / 2), 0, 0.95, 0), M.gold);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const fin = new THREE.BoxGeometry(0.08, 1.1, 0.5); fin.rotateZ(0.42); fin.rotateY(-a + Math.PI / 2); fin.translate(Math.cos(a) * 1.28, 1.55, Math.sin(a) * 1.28); mesh(fin, M.plate); }
    mesh(at(new THREE.CircleGeometry(0.5, 24).rotateX(Math.PI / 2), 0, 0.59, 0), M.light);
    { const j = new THREE.ConeGeometry(0.5, 1.2, 20, 1, true); j.rotateX(Math.PI); j.translate(0, -0.6, 0); this.jet = mesh(j, M.jet); this.jet.position.y = 0.6; }   // (its wide end at the top, under the skirt)
    // a soft ring of light on the ground under it (stays on the ground while the body bobs)
    {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 4, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(cv);
      this.pool = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      this.poolMat = this.pool.material; this.pool.position.y = 0.06; this.pool.renderOrder = 2; root.add(this.pool);
    }

    // ---------- the waist and the chest ----------
    mesh(at(new THREE.CylinderGeometry(0.95, 1.15, 0.36, 24), 0, 2.66, 0), M.dark);
    mesh(at(new THREE.TorusGeometry(1.0, 0.06, 6, 40).rotateX(Math.PI / 2), 0, 2.84, 0), M.gold);
    const chest = lathe([[1.0, 2.82], [1.22, 3.1], [1.52, 3.7], [1.76, 4.3], [1.82, 4.74], [1.52, 5.05], [0.7, 5.2], [0.4, 5.22]], 40); chest.scale(1, 1, 0.72);
    mesh(chest, M.armor);
    for (const [y, r] of [[3.25, 1.33], [4.55, 1.84]]) { const t = new THREE.TorusGeometry(r, 0.045, 6, 48); t.rotateX(Math.PI / 2); t.scale(1, 1, 0.72); t.translate(0, y, 0); mesh(t, M.gold); }
    // the core in the chest, and the two plates that cover it (they swing open on hinges at their outer edges)
    mesh(at(new THREE.CylinderGeometry(0.68, 0.68, 0.32, 28).rotateX(Math.PI / 2), 0, 3.95, 1.09), M.dark);
    mesh(at(new THREE.TorusGeometry(0.68, 0.07, 8, 32), 0, 3.95, 1.25), M.gold);
    // (placed by position, so its throb scales it about its own middle)
    this.core = mesh(new THREE.SphereGeometry(0.5, 22, 16), M.core); this.core.position.set(0, 3.95, 1.0);
    this.plates = [];
    for (const s of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(s * 0.98, 3.95, 1.22); hinge.rotation.y = s * 0.38; body.add(hinge);
      const p = new THREE.BoxGeometry(1.0, 1.35, 0.16); p.translate(-s * 0.5, 0, 0.02); mesh(p, M.plate, hinge);
      const tr = new THREE.BoxGeometry(0.06, 1.2, 0.05); tr.translate(-s * 0.96, 0, 0.11); mesh(tr, M.gold, hinge);
      this.plates.push({ g: hinge, s });
    }
    // the collar
    mesh(at(new THREE.CylinderGeometry(0.42, 0.55, 0.32, 20), 0, 5.3, 0), M.dark);

    // ---------- the head: a smooth helm, one great eye, a crest, a crown of antlers of light ----------
    const head = this.head = new THREE.Group(); head.position.set(0, 5.42, 0.05); body.add(head);
    { const h = new THREE.SphereGeometry(0.62, 28, 20); h.scale(1, 1.12, 1.05); h.translate(0, 0.6, 0); mesh(h, M.armor, head); }
    { const c = new THREE.BoxGeometry(0.1, 0.16, 1.1); c.translate(0, 1.27, -0.05); mesh(c, M.gold, head); }
    { const band = new THREE.TorusGeometry(0.6, 0.045, 6, 40); band.rotateX(Math.PI / 2); band.scale(1, 1, 1.05); band.translate(0, 0.32, 0); mesh(band, M.gold, head); }
    this.eyeRing = mesh(at(new THREE.TorusGeometry(0.3, 0.055, 8, 32), 0, 0.62, 0.645), M.gold, head);
    // (scaled about their own middles, so a flaring eye stays on the face)
    this.eye = mesh(new THREE.CircleGeometry(0.25, 28), M.eye, head); this.eye.position.set(0, 0.62, 0.665);
    this.pupil = mesh(new THREE.RingGeometry(0.07, 0.11, 24), M.dark, head); this.pupil.position.set(0, 0.62, 0.675);
    const antler = (s) => {
      const parts = [], P = (x, y, z, r) => [s * x, y, z, r];
      parts.push(tubeGeo([P(0.42, 0.92, 0, 0.075), P(0.62, 1.3, -0.1, 0.066), P(0.86, 1.72, -0.26, 0.058), P(1.0, 2.15, -0.46, 0.05), P(1.05, 2.55, -0.72, 0.04), P(1.0, 2.86, -1.02, 0.026)], 6));
      parts.push(tubeGeo([P(0.62, 1.3, -0.1, 0.05), P(0.76, 1.55, 0.25, 0.034), P(0.8, 1.76, 0.46, 0.018)], 5));
      parts.push(tubeGeo([P(1.0, 2.15, -0.46, 0.044), P(1.3, 2.45, -0.36, 0.03), P(1.46, 2.7, -0.3, 0.016)], 5));
      parts.push(tubeGeo([P(1.05, 2.55, -0.72, 0.034), P(1.0, 2.95, -0.46, 0.024), P(0.95, 3.16, -0.36, 0.014)], 5));
      return merge(parts.map(g => g.index ? g.toNonIndexed() : g));
    };
    this.antlers = mesh(merge([antler(-1), antler(1)]), M.light, head);
    for (const s of [-1, 1]) mesh(at(new THREE.SphereGeometry(0.12, 10, 8), s * 0.42, 0.92, 0), M.gold, head);

    // ---------- the shoulders and arms ----------
    const arm = (s) => {
      mesh(at(new THREE.SphereGeometry(0.78, 20, 14).scale(1.1, 0.8, 1), s * 1.86, 4.88, 0), M.armor);
      mesh(at(new THREE.TorusGeometry(0.72, 0.05, 6, 32).rotateX(Math.PI / 2).scale(1.1, 1, 1), s * 1.86, 4.6, 0), M.gold);
      const sh = new THREE.Group(); sh.position.set(s * 1.86, 4.66, 0); body.add(sh);
      mesh(at(new THREE.CylinderGeometry(0.3, 0.26, 1.35, 14), 0, -0.68, 0), M.plate, sh);
      mesh(at(new THREE.TorusGeometry(0.29, 0.045, 6, 20).rotateX(Math.PI / 2), 0, -0.4, 0), M.gold, sh);
      const el = new THREE.Group(); el.position.set(0, -1.42, 0); sh.add(el);
      mesh(new THREE.SphereGeometry(0.33, 14, 10), M.dark, el);
      mesh(at(new THREE.CylinderGeometry(0.34, 0.43, 1.25, 14), 0, -0.68, 0), M.armor, el);
      mesh(at(new THREE.TorusGeometry(0.43, 0.05, 6, 20).rotateX(Math.PI / 2), 0, -1.28, 0), M.gold, el);
      const wr = new THREE.Group(); wr.position.set(0, -1.46, 0); el.add(wr);
      mesh(at(new THREE.BoxGeometry(0.46, 0.4, 0.5), 0, -0.14, 0), M.dark, wr);
      return { sh, el, wr, s };
    };
    this.armL = arm(-1); this.armR = arm(1);
    // the lance: a gold grip and a long blade of light, held in the right hand
    {
      const L = this.lance = new THREE.Group(); this.armR.wr.add(L); L.position.set(0, -0.15, 0);
      mesh(at(new THREE.CylinderGeometry(0.075, 0.075, 1.3, 10), 0, 0.15, 0), M.gold, L);
      mesh(at(new THREE.SphereGeometry(0.13, 10, 8), 0, 0.82, 0), M.gold, L);
      mesh(at(new THREE.CylinderGeometry(0.24, 0.12, 0.22, 10), 0, -0.55, 0), M.gold, L);
      const blade = new THREE.CylinderGeometry(0.17, 0.0, 3.9, 12); blade.translate(0, -2.6, 0); this.blade = mesh(blade, M.light, L);
      const glow = new THREE.CylinderGeometry(0.34, 0.02, 4.1, 12, 1, true); glow.translate(0, -2.6, 0); this.bladeGlow = mesh(glow, M.jet, L);
    }
    // the shield: seven hexagons of hard light with bright rims (each one moves on its own)
    this.mount = new THREE.Object3D(); root.add(this.mount);
    this.panels = HEX_AT.map(([hx, hy], i) => {
      const g = new THREE.Group(); root.add(g);
      const f = new THREE.Mesh(new THREE.CircleGeometry(HEX_R * 0.9, 6), M.face); f.renderOrder = 3; g.add(f);
      const r = new THREE.Mesh(new THREE.RingGeometry(HEX_R * 0.84, HEX_R, 6), M.rim); g.add(r);
      return { g, hx, hy, i, pos: new V(), q: new Q() };
    });
    // the thrusters on its back
    this.thrusters = [];
    for (const s of [-1, 1]) {
      mesh(at(new THREE.CylinderGeometry(0.26, 0.34, 0.9, 12).rotateX(0.5), s * 0.7, 4.15, -1.05), M.dark);
      mesh(at(new THREE.CircleGeometry(0.28, 16).rotateX(Math.PI / 2 + 0.5), s * 0.7, 3.72, -1.27), M.light);
      const j = new THREE.ConeGeometry(0.3, 1.6, 14, 1, true); j.rotateX(Math.PI); j.translate(0, -0.8, 0);
      const jm = mesh(j, M.jet); jm.position.set(s * 0.7, 3.7, -1.28); jm.rotation.x = 0.5; this.thrusters.push(jm);
    }
    // the Gloom's cracks over its armour (they fade away when it is freed)
    {
      let seed = 41; const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280, parts = [];
      const chestR = (y) => y < 3.1 ? lerp(1.0, 1.22, (y - 2.82) / 0.28) : y < 3.7 ? lerp(1.22, 1.52, (y - 3.1) / 0.6) : y < 4.3 ? lerp(1.52, 1.76, (y - 3.7) / 0.6) : lerp(1.76, 1.82, (y - 4.3) / 0.44);
      const skirtR = (y) => y < 1.3 ? lerp(0.85, 1.3, (y - 0.78) / 0.52) : lerp(1.3, 1.58, (y - 1.3) / 0.65);
      const crack = (rf, zs, y0, y1, a0) => {
        const pts = []; let a = a0;
        for (let k = 0; k <= 7; k++) { const y = lerp(y0, y1, k / 7); a += (R() - 0.5) * 0.36; const r = rf(y) + 0.035; pts.push([Math.sin(a) * r, y, Math.cos(a) * r * zs, 0.028 - k * 0.0025]); }
        parts.push(tubeGeo(pts, 4));
      };
      for (const a of [0.95, -1.1, 2.3, -2.5, 3.1]) crack(chestR, 0.72, 4.5 - R() * 0.3, 3.0 + R() * 0.3, a);
      for (const a of [0.6, -0.4, 1.9, -2.0, 2.9]) crack(skirtR, 1, 1.9 - R() * 0.1, 0.9 + R() * 0.2, a);
      this.cracks = mesh(merge(parts.map(g => g.index ? g.toNonIndexed() : g)), M.crack);
    }

    // what the fight sets
    this.a = {
      bob: 1,          // the gentle hover bob
      sink: 0,         // how far it has sunk towards the ground (kneeling, beaten)
      lean: 0,         // the body leaning forward (+) or back (-), radians
      twist: 0,        // the chest turning on the hover skirt
      shieldUp: 1,     // the shield raised in front (1) or held low at the side (0)
      brace: 0,        // the raised shield lowered in front of it, against a small foe close by (0..1)
      bash: 0,         // the shield pushed forward (a shield rush)
      split: 0,        // the hexagons on the arm (0) or circling round it in a low fence (1)
      gone: 0,         // the hexagons flown off (up and out into the walls of light round the field)
      spin: 0,         // the angle of the circling hexagons
      lance: 0,        // the lance arm: -1 drawn back, 0 at rest, 1 thrust
      sweep: 0,        // the lance arm swung out low to the side for a sweep (0..1)
      chest: 0,        // the chest plates open on the core
      headPitch: 0, headYaw: 0,
      thrust: 0,       // the back thrusters firing
      jet: 1,          // the hover jet under the skirt
      eye: 1,          // how bright the eye burns (it flares before attacks)
      glow: 1          // how bright the lance and antlers burn
    };
    this.t = 0; this.corrupt = 1; this.setCorrupt(1);
  }

  // 1: the Gloom is in it (violet), 0: freed (cyan)
  setCorrupt(k) {
    this.corrupt = k;
    this.cracks.visible = k > 0.02; this.mats.crack.opacity = k;
    this.mats.crack.color.copy(GLOOM).multiplyScalar(2.2);
    this.paint();
  }
  paint() {
    const a = this.a, k = this.corrupt;
    _c.copy(CITY).lerp(GLOOM, k);
    this.mats.light.color.copy(_c).multiplyScalar(1.9 * a.glow);
    // (the eye burns brighter as it flares before an attack)
    this.mats.eye.color.copy(_c).multiplyScalar(1.3 + clamp(a.eye, 0, 3.5) * 0.8);
    this.mats.rim.color.copy(_c).multiplyScalar(2.4);
    this.mats.face.color.copy(_c).multiplyScalar(0.55);
    this.mats.jet.color.copy(_c).multiplyScalar(0.9);
    this.poolMat.color.copy(_c).multiplyScalar(0.55);
    this.mats.core.color.copy(CORE_FREE).lerp(CORE_GLOOM, k).multiplyScalar(2.4 + Math.sin(this.t * 5) * 0.4);
  }

  update(dt) {
    const a = this.a; this.t += dt;
    // the body: bobbing on its jet, sinking, leaning, turning
    const bob = Math.sin(this.t * 1.6) * 0.12 * a.bob;
    this.body.position.y = 0.35 + bob - a.sink * 1.25;
    this.body.rotation.set(a.lean, a.twist, 0, 'YXZ');
    this.head.rotation.set(a.headPitch + a.sink * 0.35, a.headYaw, 0, 'YXZ');
    // the jet under the skirt flickers
    const jk = a.jet * (0.85 + Math.sin(this.t * 31) * 0.08 + Math.sin(this.t * 17.3) * 0.07);
    this.jet.visible = jk > 0.05; this.jet.scale.set(jk, 0.6 + jk * 0.6, jk);
    this.poolMat.opacity = clamp(0.35 + jk * 0.6 - this.body.position.y * 0.1, 0, 1);
    for (const j of this.thrusters) { const k = a.thrust * (0.9 + Math.sin(this.t * 37 + j.position.x) * 0.1); j.visible = k > 0.03; j.scale.set(k, k, k); }
    // the eye
    const ek = a.eye, es = clamp(0.85 + ek * 0.15, 0.85, 1.3); this.eye.scale.set(es, es, 1); this.pupil.scale.setScalar(clamp(1.6 - ek * 0.6, 0.5, 1.4));
    // the chest plates
    for (const p of this.plates) p.g.rotation.y = p.s * (0.38 + a.chest * 1.45);
    // (the open core throbs)
    this.core.scale.setScalar(1 + clamp(a.chest, 0, 1) * (0.07 + Math.sin(this.t * 7) * 0.05));
    // the lance arm
    const R = this.armR, L = a.lance, sw = a.sweep;
    let r = L < 0 ? R_REST.map((v, i) => lerp(v, R_DRAW[i], -L)) : R_REST.map((v, i) => lerp(v, R_THRUST[i], L));
    if (sw > 0) r = r.map((v, i) => lerp(v, R_SWEEP[i], sw));
    R.sh.rotation.set(r[0], 0, r[1]); R.el.rotation.set(r[2], 0, 0); R.wr.rotation.set(r[3], 0, sw * SWEEP_WRIST);
    // the shield arm
    const Lg = this.armL, su = clamp(a.shieldUp, 0, 1) * (1 - a.split), br = clamp(a.brace, 0, 1) * su;
    const l = L_LOW.map((v, i) => lerp(lerp(v, L_GUARD[i], su), L_BRACE[i], br));
    Lg.sh.rotation.set(l[0] - a.bash * 0.3, 0, l[1]); Lg.el.rotation.set(l[2] + a.bash * 0.5, 0, 0);
    // where the shield is (in the root's frame): in front of the chest when raised, at its side when low
    const by = this.body.position.y;
    _v.set(lerp(lerp(-2.3, -0.55, su), -0.5, br), by + lerp(lerp(3.0, 3.75, su), 1.65, br), lerp(lerp(0.75, 2.05, su), 2.45, br) + a.bash * 1.1);
    _e.set(lerp(lerp(0.12, -0.04, su), 0.3, br), lerp(-1.05, 0.1, su) + a.twist, 0, 'YXZ');
    // (the body's lean and turn carry the shield with it)
    _q.setFromEuler(new E(a.lean, a.twist, 0, 'YXZ'));
    const mp = _v.clone().sub(_w.set(0, by, 0)).applyQuaternion(_q).add(_w);
    this.mount.position.copy(mp); this.mount.quaternion.setFromEuler(_e);
    // the hexagons: on the shield, or circling round it, facing outwards
    const sp = clamp(a.split, 0, 1), sps = sp * sp * (3 - 2 * sp), gk = clamp(a.gone, 0, 1), gks = gk * gk * (3 - 2 * gk);
    for (const P of this.panels) {
      _w.set(P.hx, P.hy, 0).applyQuaternion(this.mount.quaternion).add(this.mount.position);
      _q2.copy(this.mount.quaternion);
      // (each hexagon takes its own path out: the middle one first)
      const k = clamp(sps * 1.25 - P.i * 0.035, 0, 1);
      if (k > 0.001) {
        const an = a.spin + P.i / 7 * TAU, rr = FENCE_R + gks * 30, y = FENCE_Y + gks * 7 + Math.sin(this.t * 2.2 + P.i * 1.3) * 0.12 + Math.sin(k * Math.PI) * 1.6;
        _v.set(Math.sin(an) * rr, y, Math.cos(an) * rr); P.pos.copy(_w).lerp(_v, k);
        _q.setFromEuler(_e.set(0, an, 0, 'YXZ')); P.q.copy(_q2).slerp(_q, k);
      } else { P.pos.copy(_w); P.q.copy(_q2); }
      const sc = lerp(1, FENCE_S, k) * (1 - gks);
      P.g.position.copy(P.pos); P.g.quaternion.copy(P.q); P.g.scale.setScalar(Math.max(0.001, sc)); P.g.visible = sc > 0.02;
    }
    this.paint();
  }

  // ---------- points in the world (after the root has been placed) ----------
  world(obj, x, y, z, v) { this.root.updateMatrixWorld(true); return v.set(x, y, z).applyMatrix4(obj.matrixWorld); }
  eyeWorld(v) { return this.world(this.head, 0, 0.62, 0.7, v); }
  coreWorld(v) { return this.world(this.body, 0, 3.95, 1.45, v); }
  headWorld(v) { return this.world(this.head, 0, 0.6, 0, v); }
  // along the lance: f = 0 at the hand, 1 at the tip
  lanceAt(f, v) { return this.world(this.lance, 0, lerp(-0.4, -4.5, f), 0, v); }
  panelWorld(i, v) { this.root.updateMatrixWorld(true); return v.copy(this.panels[i].pos).applyMatrix4(this.root.matrixWorld); }
  thrusterWorld(s, v) { return this.world(this.body, s * 0.7, 3.5, -1.4, v); }
}
