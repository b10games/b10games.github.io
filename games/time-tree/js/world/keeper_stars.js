// Six golden stars that nobody had seen before: they stand in one bow beside the Time Tree, with room for one more.
// They went up on the last evening of all, and since then they are there every night, in every age.
import { THREE, clamp, smooth } from '../core/engine.js';

const V = THREE.Vector3, PI = Math.PI;
// which way to look for each of them (from anywhere: they are as far away as stars are)
export const sixAt = (i, out = new V()) => { const a = (-42 + [0, 6.5, 12.5, 19.5, 26, 31.5][i]) * PI / 180, e = [21, 26.5, 30, 31, 28.5, 24][i] * PI / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

// a small light with a soft edge
let _gt = null;
export function glowTex() {
  if (_gt) return _gt; const n = 128, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x - 63.5, y - 63.5) / 63), q = 1 - r, a = Math.exp(-r * r * 170) * 0.9 + Math.exp(-r * 7.5) * 0.42 * q * q * (3 - 2 * q), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(clamp(a, 0, 1) * 255); }
  _gt = new THREE.DataTexture(d, n, n); _gt.magFilter = THREE.LinearFilter; _gt.minFilter = THREE.LinearMipmapLinearFilter; _gt.generateMipmaps = true; _gt.needsUpdate = true; return _gt;
}
export const glowMatOf = (r = 1.9, g = 1.25, b = 0.5) => new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(r, g, b), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });

const FAR = 4600;
export class KeeperStars {
  constructor(scene) {
    this.g = new THREE.Group(); this.k = -1; this.t = 0; this.s = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(glowMatOf()); sixAt(i, s.position).multiplyScalar(FAR); s.renderOrder = -1; this.g.add(s); this.s.push(s); } this.g.visible = false; if (scene) scene.add(this.g);
  }
  // k: how dark the sky is (0 day .. 1 night); one: how many of them are up
  update(dt, cam, k, n = 6) {
    this.t += dt; this.g.visible = k > 0.01; if (!this.g.visible) return; this.g.position.copy(cam.position);
    this.s.forEach((s, i) => { const on = clamp(n - i, 0, 1) * k, tw = 1 + Math.sin(this.t * (1.7 + i * 0.23) + i * 1.9) * 0.14; s.visible = on > 0.01; s.scale.setScalar(FAR * 0.052 * (this.big || 1) * tw * smooth(0, 1, on)); s.material.opacity = on; });
  }
  dispose() { this.g.removeFromParent(); for (const s of this.s) s.material.dispose(); }
}
