// Pausing in a party run: whoever opens the pause menu is safe and stands still while the others play on.
// When every player in the run has paused, the leader stops the whole dungeon, like a pause when you play alone.
// Every player sees a soft bubble around a paused bean and a tag over it.
import { THREE, fxLayer } from './engine.js';
import { $ } from './ui.js';

const GEO = new THREE.SphereGeometry(1.12, 28, 18);

export class PauseMarks {
  constructor(g) { this.g = g; this.m = new Map(); this.t = 0; this.box = $('revTags'); }
  update(dt) {
    const g = this.g; this.t += dt;
    const want = new Map();
    if (g.state !== 'over') {
      if (g.local && g.local.pz) want.set(g.me, g.local);
      for (const r of g.remotes.values()) if (r.pz) want.set(r.id, r);
    }
    for (const id of [...this.m.keys()]) if (!want.has(id)) this.drop(id);
    const cam = g.stage.cam, v = this.v || (this.v = new THREE.Vector3()), W = innerWidth, H = innerHeight, film = g.cine.active;
    for (const [id, p] of want) {
      const M = this.m.get(id) || this.make(id, p);
      const k = Math.min(1, (M.k += dt * 4)), e = 1 - Math.pow(1 - k, 3), puls = 0.5 + 0.5 * Math.sin(this.t * 2.6 + M.seed);
      M.mesh.position.set(p.x, (p.y || 0) + 0.95, p.z); M.mesh.scale.setScalar(0.6 + 0.4 * e + 0.03 * puls);
      M.mesh.material.opacity = (0.12 + 0.08 * puls) * e; M.mesh.visible = !film && p.alive;
      // the tag over a friend's bean (yours is behind the pause menu)
      v.set(p.x, (p.y || 0) + 2.55, p.z).project(cam);
      const show = !film && v.z < 1 && id !== g.me;
      M.tag.style.display = show ? '' : 'none';
      if (show) M.tag.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%) scale(${(0.7 + 0.3 * e).toFixed(3)})`;
    }
  }
  make(id, p) {
    const mesh = new THREE.Mesh(GEO, new THREE.MeshBasicMaterial({ color: '#8fd8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    fxLayer(mesh); this.g.stage.scene.add(mesh);
    const tag = document.createElement('div'); tag.className = 'pztag'; tag.innerHTML = '<i class="pzi"></i><b></b>'; this.box.appendChild(tag);
    tag.querySelector('b').textContent = String(p.name || 'FRIEND').toUpperCase().slice(0, 14) + ' PAUSED';
    const M = { mesh, tag, k: 0, seed: Math.random() * 6 };
    this.m.set(id, M); return M;
  }
  drop(id) {
    const M = this.m.get(id); if (!M) return;
    M.mesh.removeFromParent(); M.mesh.material.dispose(); M.tag.remove(); this.m.delete(id);
  }
  dispose() { for (const id of [...this.m.keys()]) this.drop(id); }
}
