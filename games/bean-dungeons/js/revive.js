// Reviving a fallen friend (party runs): stand next to them for a few seconds and they get back up.
// The leader counts it (who is close to whom) and tells everybody how far along it is; every player draws a ring
// on the floor around each fallen bean that fills up while somebody stands in it, with a little tag over it.
import { THREE, fxLayer } from './engine.js';
import { $ } from './ui.js';

export const REV_R = 2.3;       // how close you must stand (m)
export const REV_T = 3;         // seconds it takes (a second friend makes it quicker)
export const REV_HP = 0.35;     // share of their HP they get back
const ARC = 48;

// leader: step every fallen player's revive; returns nothing, emits 'revp' (progress) and 'revive'
export function reviveStep(g, dt) {
  const P = g.sim.P; if (P.size < 2) return;
  for (const d of P.values()) {
    if (d.alive) { d.revT = 0; d.revSent = 0; d.revCool = 0; continue; }
    if (d.revCool > 0) { d.revCool -= dt; continue; }
    let n = 0, by = null;
    for (const p of P.values()) if (p !== d && p.alive && !p.pz && Math.hypot(p.x - d.x, p.z - d.z) < REV_R) { n++; if (!by) by = p.id; }
    const was = d.revT || 0;
    d.revT = n ? was + dt * (1 + 0.5 * (n - 1)) : Math.max(0, was - dt * 0.8);
    if (d.revT >= REV_T) { d.revT = 0; d.revSent = 0; d.revCool = 1; g.emit('revive', { pid: d.id, hp: REV_HP, by }); continue; }
    if (Math.abs(d.revT - (d.revSent || 0)) > 0.14 || (d.revT === 0 && d.revSent)) { d.revSent = d.revT; g.emit('revp', { pid: d.id, k: Math.round(d.revT / REV_T * 100) / 100 }); }
  }
}

const BG_MAT = new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
export class ReviveMarks {
  constructor(g) { this.g = g; this.m = new Map(); this.k = {}; this.box = $('revTags'); this.t = 0; }
  progress(pid, k) { this.k[pid] = Math.max(0, Math.min(1, +k || 0)); }
  // every frame: a ring and a tag on every fallen player in a party run
  update(dt) {
    const g = this.g; this.t += dt;
    const want = new Map();
    if (g.cfg.party && g.cfg.party.length > 1 && g.state !== 'over') {
      if (g.dead && !g.spec) want.set(g.me, g.local);
      for (const r of g.remotes.values()) if (!r.alive) want.set(r.id, r);
    }
    for (const id of [...this.m.keys()]) if (!want.has(id)) this.drop(id);
    const cam = g.stage.cam, v = new THREE.Vector3(), W = innerWidth, H = innerHeight, me = g.local, film = g.cine.active;
    for (const [id, p] of want) {
      let M = this.m.get(id); if (!M) M = this.make(id, p);
      const k = this.k[id] || 0; M.k += (k - M.k) * Math.min(1, dt * 12);
      M.root.position.set(p.x, 0.07, p.z);
      M.bg.material.opacity = 0.18 + 0.14 * (0.5 + 0.5 * Math.sin(this.t * 4));
      const segs = Math.round(ARC * M.k); M.arc.geometry.setDrawRange(0, segs * 6); M.arc.visible = segs > 0;
      M.root.visible = !film;
      // the tag over the fallen bean
      v.set(p.x, 2.1, p.z).project(cam);
      const show = !film && v.z < 1 && id !== g.me;
      M.tag.style.display = show ? '' : 'none';
      if (show) {
        const near = me.alive && Math.hypot(me.x - p.x, me.z - p.z) < 9;
        const txt = M.k > 0.02 ? `REVIVING ${Math.round(M.k * 100)}%` : near ? `STAND HERE: REVIVE ${M.name}` : `${M.name} IS DOWN`;
        if (M.txt !== txt) { M.txt = txt; M.lab.textContent = txt; }
        M.tag.style.setProperty('--k', M.k.toFixed(3));
        M.tag.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`;
      }
    }
    // you are down: how far your friends are with you
    if (g.dead && !g.spec) { const k = this.m.get(g.me) ? this.m.get(g.me).k : 0, el = $('deathRev'); if (el) { el.style.setProperty('--k', k.toFixed(3)); el.classList.toggle('on', k > 0.02); } }
  }
  make(id, p) {
    const root = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.RingGeometry(REV_R - 0.1, REV_R, 64), BG_MAT.clone()); bg.rotation.x = -Math.PI / 2; root.add(bg);
    const arc = new THREE.Mesh(new THREE.RingGeometry(REV_R - 0.2, REV_R + 0.05, ARC, 1, Math.PI / 2, Math.PI * 2), new THREE.MeshBasicMaterial({ color: '#b8ffb0', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    arc.rotation.x = -Math.PI / 2; arc.scale.x = -1; arc.position.y = 0.01; root.add(arc);
    fxLayer(root); this.g.stage.scene.add(root);
    const tag = document.createElement('div'); tag.className = 'revtag'; tag.innerHTML = '<b></b><i></i>'; this.box.appendChild(tag);
    const name = String(id === this.g.me ? 'YOU' : (p.name || 'FRIEND')).toUpperCase().slice(0, 14);    // shown with textContent
    const M = { root, bg, arc, tag, lab: tag.querySelector('b'), name, k: this.k[id] || 0, txt: '' };
    this.m.set(id, M); return M;
  }
  drop(id) {
    const M = this.m.get(id); if (!M) return;
    M.root.removeFromParent(); M.bg.geometry.dispose(); M.arc.geometry.dispose(); M.bg.material.dispose(); M.arc.material.dispose(); M.tag.remove();
    this.m.delete(id); delete this.k[id];
  }
  dispose() { for (const id of [...this.m.keys()]) this.drop(id); const el = $('deathRev'); if (el) el.classList.remove('on'); }
}
