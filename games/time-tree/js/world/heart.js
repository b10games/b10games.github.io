// The Heart of the Time Tree.
import { THREE, glowMat } from '../core/engine.js';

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
