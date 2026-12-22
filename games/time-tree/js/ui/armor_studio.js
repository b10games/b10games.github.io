// The Armor page's little studio: a stage where Sprig stands in what it wears (turn it with the mouse; it
// hops when something new goes on), and pictures of each piece as it looks when worn (drawn once, kept).
// It has its own small renderer, so the world behind the journal is left alone.
import { THREE } from '../core/engine.js';
import { BeanRig } from '../actors/bean.js';
import { makeWeapon } from '../actors/weapons.js';
import { dressBean } from '../actors/armor_look.js';
import { RARITY } from '../game/armor.js';

// how each slot is seen in its picture: from how far round to the side, and from how high
const ANGLE = { head: [0.55, 0.3], chest: [0.55, 0.03], legs: [0.6, 0.2], feet: [0.75, 0.42] };

function lights(scene, k = 1) {
  scene.add(new THREE.HemisphereLight('#cfe6ff', '#5a4a6a', 1.15 * k));
  const key = new THREE.DirectionalLight('#fff4e0', 1.6 * k); key.position.set(2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#9fd8ff', 1.1 * k); rim.position.set(-2.5, 2, -3); scene.add(rim);
}

export class ArmorStudio {
  constructor() { this.thumbs = new Map(); this.yaw = 0.5; this.spin = 0; this.cheerT = 0; this.t = 0; }
  // ---------- the stage ----------
  attach(canvas) {
    if (this.canvas === canvas && this.r) return;
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.setClearColor(0x000000, 0);
    const S = this.scene = new THREE.Scene(); lights(S);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.rig = new BeanRig({ hero: true }); S.add(this.rig.root); S.add(this.rig.tailMesh);
    try { const w = makeWeapon('sproutblade'); this.rig.backSlot.add(w); } catch (e) { /* (no sword is fine) */ }
    // a soft pool of light to stand in, in the colour of the best piece worn
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }));
    this.pool.rotation.x = -Math.PI / 2; this.pool.position.y = 0.005; S.add(this.pool);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 0.88, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.01; S.add(this.ring);
    // drag to turn
    let down = null;
    canvas.onpointerdown = (e) => { down = { x: e.clientX, yaw: this.yaw }; canvas.setPointerCapture(e.pointerId); this.spin = 0; };
    canvas.onpointermove = (e) => { if (down) this.yaw = down.yaw + (e.clientX - down.x) * 0.012; };
    canvas.onpointerup = canvas.onpointercancel = () => { down = null; this.spin = 2.5; };
    this.spin = 0;
  }
  dress(W) {
    if (!this.rig) return;
    const best = dressBean(this.rig, W);
    const c = best >= 0 ? RARITY[['common', 'uncommon', 'rare', 'epic', 'legendary'][best]].color : '#9fd8ff';
    this.pool.material.color.set(c); this.ring.material.color.set(c);
  }
  cheer() { this.cheerT = 1.1; }
  draw(dt) {
    if (!this.r) return;
    const cv = this.canvas, w = cv.clientWidth | 0, h = cv.clientHeight | 0; if (w < 2 || h < 2) return;
    if (cv.width !== Math.round(w * Math.min(2, devicePixelRatio || 1))) { this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false); }
    this.t += dt;
    // turning slowly by itself (a moment after being let go)
    if (this.spin > 0) this.spin -= dt; else this.yaw += dt * 0.35;
    const R = this.rig; R.root.rotation.y = this.yaw;
    this.cheerT -= dt;
    R.update(dt, { speed: 0, ground: true, vy: 0, mode: this.cheerT > 0 ? 'cheer' : 'ground', turn: 0 });
    this.ring.scale.setScalar(1 + Math.sin(this.t * 2.2) * 0.03);
    const cam = this.cam; cam.aspect = w / h; cam.fov = 30; cam.updateProjectionMatrix();
    cam.position.set(0, 1.02, 3.9); cam.lookAt(0, 0.66, 0);
    this.r.render(this.scene, cam);
  }
  // ---------- pictures of pieces ----------
  thumb(p) {
    const key = p.set + '|' + p.slot + '|' + p.rarity;
    if (this.thumbs.has(key)) return this.thumbs.get(key);
    if (!this.tr) {
      const c = document.createElement('canvas'); c.width = c.height = 160;
      this.tr = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.tr.outputColorSpace = THREE.SRGBColorSpace; this.tr.setClearColor(0x000000, 0); this.tr.setSize(160, 160, false);
      this.ts = new THREE.Scene(); lights(this.ts, 1.05);
      this.tc = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
      // a see-through stand-in bean with no face: each piece shows whole, as it sits when worn
      this.tb = new BeanRig({ noScarf: true });
      this.tb.face.visible = false;
      const ghost = new THREE.MeshStandardMaterial({ color: '#9db4dc', roughness: 0.55, transparent: true, opacity: 0.2, depthWrite: false });
      this.tb.root.traverse(o => { if (o.isMesh) { o.material = ghost; o.castShadow = false; } });
      this.ts.add(this.tb.root);
      this.tb.update(1 / 60, { speed: 0, ground: true, vy: 0, mode: 'ground', turn: 0 });
      this.box = new THREE.Box3(); this.v = new THREE.Vector3(); this.c = new THREE.Vector3();
    }
    const W = { head: null, chest: null, legs: null, feet: null }; W[p.slot] = p;
    dressBean(this.tb, W);
    for (let i = 0; i < 3; i++) this.tb.update(1 / 60, { speed: 0, ground: true, vy: 0, mode: 'ground', turn: 0 });
    this.tb.root.rotation.y = 0; this.tb.root.updateMatrixWorld(true);
    // frame the piece itself: its bounds, seen a little from the side and from above, fill the picture
    const B = this.box.makeEmpty(); for (const m of this.tb.armorMeshes || []) B.expandByObject(m);
    if (B.isEmpty()) B.setFromCenterAndSize(this.c.set(0, 0.6, 0), this.v.set(1, 1, 1));
    const [a, el] = ANGLE[p.slot] || ANGLE.chest, sz = B.getSize(this.v), c = B.getCenter(this.c);
    const span = Math.max(sz.x, sz.y, sz.z), d = span * 0.5 / Math.tan(THREE.MathUtils.degToRad(this.tc.fov / 2)) * 1.12 + span * 0.5;
    this.tc.position.set(c.x + Math.sin(a) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(a) * Math.cos(el) * d); this.tc.lookAt(c);
    this.tr.render(this.ts, this.tc);
    const url = this.tr.domElement.toDataURL('image/png');
    this.thumbs.set(key, url);
    return url;
  }
}
