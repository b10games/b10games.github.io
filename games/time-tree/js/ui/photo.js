// Little pictures of things, drawn once and kept (armour pieces, weapons): one small renderer shared by all the pages and
// the HUD, apart from the world's own.
import { THREE } from '../core/engine.js';
import { makeWeapon } from '../actors/weapons.js';
import { ARMS } from '../game/arms.js';

let r = null;
export function snapshot(scene, cam, size = 160) {
  if (!r) { const c = document.createElement('canvas'); r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x000000, 0); }
  if (r.domElement.width !== size) r.setSize(size, size, false);
  r.render(scene, cam); return r.domElement.toDataURL('image/png');
}
export function lights(scene, k = 1) {
  scene.add(new THREE.HemisphereLight('#cfe6ff', '#5a4a6a', 1.15 * k));
  const key = new THREE.DirectionalLight('#fff4e0', 1.6 * k); key.position.set(2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#9fd8ff', 1.1 * k); rim.position.set(-2.5, 2, -3); scene.add(rim);
}

// ---------- weapons ----------
const pics = new Map(); let S = null, cam = null;
export const hasArmPic = (id) => pics.has(id);
export function armPic(id) {
  if (pics.has(id)) return pics.get(id); if (!ARMS[id]) return '';
  if (!S) { S = new THREE.Scene(); lights(S, 1.15); cam = new THREE.PerspectiveCamera(16, 1, 0.1, 60); }
  let url = ''; const g = new THREE.Group();
  try {
    const m = makeWeapon(id), l = m.userData.pair, box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    // its broad side towards us, lying from bottom left to top right (a pair crosses)
    const one = (w, tilt, x) => { const a = new THREE.Group(), b = new THREE.Group(); w.position.set(0, 0, 0); w.quaternion.identity(); w.scale.setScalar(1); b.add(w); b.position.copy(c).negate(); const t = new THREE.Group(); t.add(b); if (sz.z > sz.x * 1.6) t.rotation.y = -Math.PI / 2 + 0.25; else t.rotation.y = 0.28; a.add(t); a.rotation.z = tilt; a.position.x = x; g.add(a); };
    const fists = ARMS[id].family === 'fists';
    if (l) { one(m, fists ? -0.25 : -0.6, fists ? 0.24 : 0.08); one(l, fists ? 0.25 : 0.6, fists ? -0.24 : -0.08); } else one(m, ARMS[id].family === 'bell' ? -0.5 : -0.78, 0);
    if (m.userData.tick) m.userData.tick(0.016, 0.4, false);
    // (a halo only adds light, and there is nothing behind it here to add it to)
    g.traverse(o => { if (o.material && o.material.blending === THREE.AdditiveBlending && o.material.transparent && !o.userData.keep) o.visible = false; });
    S.add(g); g.updateMatrixWorld(true);
    const B = new THREE.Box3().setFromObject(g), s = B.getSize(new THREE.Vector3()), q = B.getCenter(new THREE.Vector3()), d = Math.max(s.x, s.y) * 0.54 / Math.tan(8 * Math.PI / 180);
    cam.position.set(q.x, q.y + d * 0.12, q.z + d); cam.lookAt(q); url = snapshot(S, cam, 160);
  } catch (e) { console.warn('no picture of ' + id, e); }
  g.removeFromParent(); pics.set(id, url); return url;
}
