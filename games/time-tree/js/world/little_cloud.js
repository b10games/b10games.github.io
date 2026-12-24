// What came back to Galewatch when the story was over: a cloud no bigger than a hat. Una calls him Gerald the Second. He
// follows her about, a little behind and above her shoulder. He has one drop in him, which he lets fall now and then, and
// once in a while he does a thunder.
import { THREE, worldMat, glowMat, blobGeo, merge, damp, tubeGeo } from '../core/engine.js';

export class LittleCloud {
  constructor(scene) {
    const parts = [], top = new THREE.Color('#ffffff'), low = new THREE.Color('#93a0c4'), c = new THREE.Color();
    for (const [x, y, z, r, s] of [[0, 0.02, 0, 0.17, 1], [0.17, -0.02, 0.03, 0.125, 2], [-0.17, -0.02, -0.02, 0.13, 3], [0.07, 0.07, -0.08, 0.13, 4], [-0.07, 0.06, 0.07, 0.125, 5]]) {
      const g = blobGeo(r, 700 + s, 2, 0.14, 0.9, 1.4); g.translate(x, y, z); const P = g.attributes.position, C = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { if (P.getY(i) < -0.07) P.setY(i, -0.07 + (P.getY(i) + 0.07) * 0.3); const k = Math.max(0, Math.min(1, (P.getY(i) + 0.1) / 0.2)); c.copy(low).lerp(top, k * k * (3 - 2 * k)); C.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); g.computeVertexNormals(); parts.push(g);
    }
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.body = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.85 })); this.body.castShadow = true; this.group.add(this.body);
    this.bolt = new THREE.Mesh(tubeGeo([[0.02, -0.06, 0, 0.011], [-0.03, -0.13, 0, 0.012], [0.03, -0.14, 0, 0.012], [-0.02, -0.24, 0, 0.004]], 4), glowMat('#fff0a0', { k: 1.7 })); this.bolt.visible = false; this.group.add(this.bolt);
    this.drop = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 6), glowMat('#8fd0ff', { k: 0.75 })); this.drop.visible = false; scene.add(this.drop);
    this.p = null; this.wait = 2; this.grumble = 5; this.flash = 0; this.vy = 0; this.floor = 0; this.puff = 0;
  }
  update(app, t, dt) {
    const u = app.town && app.town.find && app.town.find('una'), root = u && u.rig && u.rig.root, on = !!root && root.visible; this.group.visible = on; if (!on) { this.drop.visible = false; this.p = null; return; }
    // where he likes to be: behind her left shoulder, a hand's breadth over her hood (and in front of her when she talks, to hear better)
    const f = u.yaw || 0, talk = app.state === 'talk' && app.dialogue && app.dialogue.who && app.dialogue.who.id === 'una', a = talk ? 0.35 : -0.42, b = 0.52, w = { x: root.position.x + Math.sin(f) * a + Math.cos(f) * b, y: root.position.y + 1.5 + 0.06 * Math.sin(t * 1.3), z: root.position.z + Math.cos(f) * a - Math.sin(f) * b };
    if (!this.p || Math.hypot(this.p.x - w.x, this.p.z - w.z) > 9) this.p = { ...w }; for (const k of ['x', 'y', 'z']) this.p[k] = damp(this.p[k], w[k], 1.7, dt);
    this.puff = Math.max(0, this.puff - dt * 1.6); const s = 1 + 0.035 * Math.sin(t * 2.1) + 0.22 * Math.sin(this.puff * Math.PI); this.group.position.set(this.p.x, this.p.y, this.p.z); this.group.rotation.set(0.05 * Math.sin(t * 0.9), f + 0.4 * Math.sin(t * 0.37), 0.06 * Math.sin(t * 1.1)); this.body.scale.set(s, 2 - s, s);
    // his drop
    if (this.drop.visible) { this.vy -= 9.8 * dt; this.drop.position.y += this.vy * dt; if (this.drop.position.y < this.floor) { this.drop.visible = false; if (app.fx) app.fx.burst('splash', this.drop.position.x, this.floor + 0.02, this.drop.position.z, 3, 0.7, { scale: 0.35 }); } }
    else if ((this.wait -= dt) < 0) { this.wait = 2.5 + Math.random() * 4; this.drop.visible = true; this.vy = 0; this.drop.position.set(this.p.x + (Math.random() - 0.5) * 0.12, this.p.y - 0.1, this.p.z); this.floor = root.position.y + 0.03; }
    // his thunder
    if ((this.grumble -= dt) < 0) { this.grumble = 9 + Math.random() * 14; this.flash = 1; this.puff = 1; this.bolt.rotation.y = Math.random() * 3; app.bus.emit('littleThunder', { p: { ...this.p } }); }
    this.flash = Math.max(0, this.flash - dt * 2.6); this.bolt.visible = this.flash > 0.72 || this.flash > 0.3 && this.flash < 0.5;
  }
}
