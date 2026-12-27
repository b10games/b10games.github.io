// Small 3D pictures inside the interface: weapons on cards, enemies in the codex. One extra renderer draws them one after the other into plain canvases.
import * as THREE from 'three';
import { assets } from './assets.js';
import { facet, makeEnv } from './facet.js';
import { MOODS } from './palette.js';

const SIZE = 420, box = new THREE.Box3(), v = new THREE.Vector3();
export class Stage {
  constructor() { this.views = new Map(); this.turn = 0; }
  #start() {
    if (this.r) return; const r = this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); r.setSize(SIZE, SIZE, false); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; const M = MOODS.studio;
    this.scene = new THREE.Scene(); this.scene.environment = makeEnv(r, M).texture; this.scene.environmentIntensity = 1.05; const s = new THREE.DirectionalLight('#fff3e0', 3.1), b = new THREE.DirectionalLight('#9fc4ff', 1.6); s.position.set(-3, 5, 5); b.position.set(4, 2, -5); this.scene.add(s, b); this.cam = new THREE.PerspectiveCamera(26, 1, .05, 60);
    this.mat = facet({ tints: { 1: '#ffb02e', 2: '#fff0cf', 3: '#ff6b57', 4: '#3a3550' } }); this.black = new THREE.MeshBasicMaterial({ color: '#15132a' });
  }
  /** o: { file, obj, spin, tilt (degrees), zoom, dark, clip } */
  async mount(el, o) {
    this.unmount(el); const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(48, el.clientWidth || 200), h = Math.max(48, el.clientHeight || 200); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); el.append(c); const q = { el, o, c, x: c.getContext('2d'), t: 0, obj: null, dirty: true }; this.views.set(el, q);
    try { await assets.load(o.file); } catch (e) { return; } if (this.views.get(el) !== q) return; this.#start(); q.obj = this.#model(o); if (!q.obj) return; box.setFromObject(q.obj); q.mid = box.getCenter(new THREE.Vector3()); q.rad = Math.max(.05, box.getSize(v).length() / 2); q.dirty = true;
  }
  #model(o) {
    const mat = o.dark ? this.black : this.mat, g = new THREE.Group(), file = assets.get(o.file); let skinned = false; file.scene.traverse(m => { if (m.isSkinnedMesh) skinned = true; });
    if (skinned) { const r = assets.rigged(o.file, mat); g.add(r.root); const c = r.clips[o.clip || 'idle'] || Object.values(r.clips)[0]; if (c) { const m = new THREE.AnimationMixer(r.root); m.clipAction(c).play(); m.setTime(c.duration * .3); g.userData.mix = m; } r.root.updateMatrixWorld(true); r.root.traverse(m => { if (m.isSkinnedMesh) { m.computeBoundingBox(); m.geometry.boundingBox = m.boundingBox.clone(); } }); return g; }
    const one = n => assets.obj(o.file, n, mat), a = one(o.obj); if (a) { g.add(a); return g; } const l = one(o.obj + '_L'), r = one(o.obj + '_R'); if (!l && !r) return null; if (r) { box.setFromObject(r); const w = Math.max(.3, box.getSize(v).x * .75); r.position.x = -w; r.rotation.z = .22; g.add(r); if (l) { l.position.x = w; l.rotation.z = -.22; g.add(l); } } else g.add(l); return g;
  }
  unmount(el) { const q = this.views.get(el); if (!q) return; this.views.delete(el); q.c.remove(); }
  clear() { for (const el of [...this.views.keys()]) this.unmount(el); }
  update(dt) {
    if (!this.views.size || !this.r) return; let n = 0; const l = [...this.views.values()].filter(q => q.obj && (q.dirty || q.o.spin !== false)); if (!l.length) return;
    for (let i = 0; i < l.length && n < 6; i++, n++) { const q = l[(this.turn + i) % l.length], O = q.o; q.t += dt * Math.max(1, l.length / 6); if (!q.el.isConnected) { this.unmount(q.el); continue; } q.dirty = false; const g = q.obj; g.userData.mix?.update(dt * Math.max(1, l.length / 6)); g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); this.scene.add(g);
      const a = O.spin === false ? .5 : .5 + (O.spin === 'slow' ? .4 : .8) * q.t, d = q.rad / Math.sin(13 * Math.PI / 180) * 1.02 / (O.zoom || 1); this.cam.position.set(q.mid.x + Math.sin(a) * d * .97, q.mid.y + d * .24, q.mid.z + Math.cos(a) * d * .97); this.cam.up.set(0, 1, 0); this.cam.lookAt(q.mid); if (O.tilt) this.cam.rotateZ(O.tilt * Math.PI / 180); const W = q.c.width, H = q.c.height, k = SIZE / Math.max(W, H); this.cam.aspect = W / H; if (W < H) this.cam.fov = 26 / this.cam.aspect; else this.cam.fov = 26; this.cam.updateProjectionMatrix(); const w = Math.round(W * k), h = Math.round(H * k); this.r.setViewport(0, 0, w, h); this.r.setScissor(0, 0, w, h); this.r.setScissorTest(true); this.r.render(this.scene, this.cam); this.scene.remove(g);
      q.x.clearRect(0, 0, W, H); q.x.drawImage(this.r.domElement, 0, SIZE - h, w, h, 0, 0, W, H); }
    this.turn = (this.turn + n) % Math.max(1, l.length);
  }
}
