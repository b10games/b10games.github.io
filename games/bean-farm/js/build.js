// Buildings you place on your farm. Build mode shows a see-through preview on the grid (green = fits,
// red = blocked), R turns it, E / click builds it (it pops out of the ground with dust and a bounce),
// Esc cancels. Sprinklers and the Scare-Bean go in the field; everything else around the farm.
import { THREE, T, clamp, fxLayer } from './engine.js';
import { BUILDS, T as TILE } from './data.js';
import * as P from './props.js';
import { gridAt, tileCenter } from './farm.js';
import { pathDist, POND, PEN, FIELD0 } from './world.js';
import { Bean } from './bean.js';

function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
export function buildModel(type) {
  const g = new THREE.Group();
  switch (type) {
    case 'sprinkler': case 'super_sprinkler': {
      const sup = type === 'super_sprinkler', c = sup ? T('#9fe8ff') : T('#c9d3de');
      add(g, new THREE.CylinderGeometry(0.3, 0.38, 0.3, 10), T('#7a8a9a'), 0, 0.15, 0);
      add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), c, 0, 0.55, 0);
      const head = new THREE.Group(); head.position.y = 0.9; g.add(head); g.userData.spin = head;
      for (let i = 0; i < (sup ? 4 : 2); i++) add(head, new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), c, 0, 0, 0, 0, i * Math.PI / (sup ? 2 : 1), Math.PI / 2);
      add(head, new THREE.SphereGeometry(0.1, 10, 8), sup ? T('#5ad1ff', { emissive: '#2a8aff', ei: 0.4 }) : T('#3a7bd5'), 0, 0, 0);
      break; }
    case 'scarecrow': {
      // a scarecrow that is a bean, naturally
      add(g, new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), T('#8a5530'), 0, 0.6, 0);
      add(g, new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), T('#8a5530'), 0, 1.1, 0, 0, 0, Math.PI / 2);
      const b = new Bean({ variety: 'navy', look: { hat: 'straw', scarf: 'red' }, c1: '#e8d08a', scale: 0.85 }); b.root.position.y = 0.55; b.mesh.material.color.set('#f2deb0');
      b.arms.forEach(a => a.rotation.z = a.userData.s * 1.45); b.legs.forEach(l => l.visible = false); b.setExpr('happy', 0);
      g.add(b.root); g.userData.bean = b;
      break; }
    case 'compost': return P.compostBin();
    case 'beehive': {
      add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), T('#8a5530'), 0, 0.3, 0);
      for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(0.45 - i * 0.07, 0.48 - i * 0.07, 0.24, 14), T(i % 2 ? '#ffc23a' : '#ffb21a'), 0, 0.72 + i * 0.22, 0);
      add(g, new THREE.CircleGeometry(0.1, 10), T('#3a2a1a'), 0, 0.82, 0.47);
      break; }
    case 'coop': {
      const h = P.house({ w: 4.2, d: 2.8, h: 2.0, wall: '#ffe08a', roof: '#e8743a', roofH: 1.0, windows: 0, door: '#8a5530', doorW: 0.9 }); g.add(h);
      add(g, new THREE.BoxGeometry(1.2, 0.08, 0.8), T('#b07a45'), 1.4, 0.4, 1.7, -0.4);
      break; }
    case 'barn': {
      const h = P.house({ w: 5.6, d: 4.2, h: 3.0, wall: '#d9543a', roof: '#7a3a2a', roofH: 1.8, trim: '#ffffff', barn: true, doorW: 2.0, windows: 0 }); g.add(h);
      break; }
    case 'lamp': return P.lampPost();
    case 'fence': return P.fencePiece(1.5);
    case 'flowerpot': return P.flowerPot();
    case 'bench': return P.bench();
    case 'statue': return P.beanStatue();
    case 'path': return P.stoneTile();
  }
  return g;
}

export class Builder {
  constructor(scene, world, farm, S, fx) {
    this.scene = scene; this.world = world; this.farm = farm; this.S = S; this.fx = fx; this.objs = [];
    for (const b of S.builds) this.spawn(b, false);
    this.ghost = null; this.type = null; this.rot = 0; this.valid = false;
    this.okMat = new THREE.MeshBasicMaterial({ color: 0x7dff8a, transparent: true, opacity: 0.5, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.5, depthWrite: false });
  }
  dims(type, rot) { const B = BUILDS[type]; return rot % 2 ? [B.d, B.w] : [B.w, B.d]; }
  center(type, i, j, rot) { const [w, d] = this.dims(type, rot), a = tileCenter(i, j), b = tileCenter(i + w - 1, j + d - 1); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; }
  spawn(b, animate) {
    const obj = buildModel(b.type), c = this.center(b.type, b.i, b.j, b.rot || 0), [w, d] = this.dims(b.type, b.rot || 0);
    obj.position.set(c.x, this.world.groundY(c.x, c.z), c.z); obj.rotation.y = -(b.rot || 0) * Math.PI / 2;
    obj.traverse(m => { if (m.isMesh && m.layers.mask === 1) { m.castShadow = true; m.receiveShadow = true; } });
    this.scene.add(obj);
    const B = BUILDS[b.type];
    let col = null;
    if (!B.flat) col = B.w === 1 && B.d === 1 ? this.world.circle(c.x, c.z, b.type === 'lamp' ? 0.22 : 0.45) : this.world.box(c.x, c.z, w * TILE - 0.3, d * TILE - 0.3);
    const o = { b, obj, col, k: animate ? 0 : 1, c };
    if (b.type === 'lamp') this.world.lights.push(new THREE.Vector3(c.x, 2.55, c.z));
    this.objs.push(o);
    if (animate) { this.fx.burst('dust', c.x, 0, c.z, 16); this.fx.burst('sparkle', c.x, 0.5, c.z, 10); }
    // interactions
    if (['compost', 'bench', 'beehive'].includes(b.type)) o.inter = this.world.interact({ obj, id: 'build_' + b.id, x: c.x, z: c.z + d * TILE / 2 + 0.6, r: 1.6, label: BUILDS[b.type].name, icon: BUILDS[b.type].icon, build: b });
    return o;
  }
  remove(o) {
    o.obj.removeFromParent(); if (o.col) this.world.removeCol(o.col);
    if (o.inter) this.world.inter.splice(this.world.inter.indexOf(o.inter), 1);
    this.objs.splice(this.objs.indexOf(o), 1); this.S.builds.splice(this.S.builds.indexOf(o.b), 1);
    this.fx.burst('dust', o.c.x, 0, o.c.z, 10);
  }
  at(x, z) { for (const o of this.objs) { const [w, d] = this.dims(o.b.type, o.b.rot || 0); if (Math.abs(x - o.c.x) < w * TILE / 2 + 0.2 && Math.abs(z - o.c.z) < d * TILE / 2 + 0.2) return o; } return null; }

  start(type) { this.cancel(); this.type = type; this.rot = 0; this.ghost = buildModel(type); this.ghost.traverse(m => { if (m.isMesh) { m.material = this.okMat; m.castShadow = false; } }); fxLayer(this.ghost); this.scene.add(this.ghost); }
  cancel() { if (this.ghost) this.ghost.removeFromParent(); this.ghost = null; this.type = null; }
  rotate() { this.rot = (this.rot + 1) % 4; }
  // can this go here? returns '' if yes, or the reason
  check(type, i, j, rot) {
    const B = BUILDS[type], [w, d] = this.dims(type, rot);
    for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) {
      const ti = i + a, tj = j + b, c = tileCenter(ti, tj);
      if (Math.abs(c.x) > 26.5 || c.z < -24 || c.z > 24.5) return 'Only on your farm';
      if (B.field) {
        if (!this.farm.inField(ti, tj)) return 'Put it in the field';
        if (this.farm.plantNear(c.x, c.z, 1.0)) return 'A crop is growing there';
      } else {
        if (c.x > FIELD0.x - 0.5 && c.x < FIELD0.x + 24.5 && c.z > FIELD0.z - 0.5 && c.z < FIELD0.z + 15.5) return 'Keep the field free';
        if (type !== 'path' && pathDist(c.x, c.z) < -0.3) return 'Not on the path';
      }
      if (!this.world.walkable(c.x, c.z)) return 'Can\'t build here';
      if (c.x > PEN.x0 - 0.8 && c.x < PEN.x1 + 0.8 && c.z > PEN.z0 - 0.8 && c.z < PEN.z1 + 0.8) return 'That\'s the creature pen';
      if (((c.x - POND.x) / POND.rx) ** 2 + ((c.z - POND.z) / POND.rz) ** 2 < 1.6) return 'Too close to the pond';
      for (const o of this.objs) { const [ow, od] = this.dims(o.b.type, o.b.rot || 0); if (Math.abs(c.x - o.c.x) < ow * TILE / 2 + 0.1 && Math.abs(c.z - o.c.z) < od * TILE / 2 + 0.1) return 'Something is already there'; }
      for (const col of this.world.colliders) {
        if (col.dead || this.objs.some(o => o.col === col)) continue;
        const r = 0.6;
        if (col.r !== undefined && Math.hypot(c.x - col.x, c.z - col.z) < col.r + r) return 'Something is in the way';
        if (col.x0 !== undefined && c.x > col.x0 - r && c.x < col.x1 + r && c.z > col.z0 - r && c.z < col.z1 + r) return 'Something is in the way';
      }
    }
    return '';
  }
  // move the preview to the tile in front of the bean (or under the mouse)
  aim(x, z) {
    if (!this.ghost) return;
    const [w, d] = this.dims(this.type, this.rot), g = gridAt(x, z), i = g.i - Math.floor((w - 1) / 2), j = g.j - Math.floor((d - 1) / 2);
    this.i = i; this.j = j;
    const c = this.center(this.type, i, j, this.rot);
    this.ghost.position.set(c.x, this.world.groundY(c.x, c.z) + 0.02, c.z); this.ghost.rotation.y = -this.rot * Math.PI / 2;
    this.reason = this.check(this.type, i, j, this.rot); this.valid = !this.reason;
    const m = this.valid ? this.okMat : this.badMat; this.ghost.traverse(o => { if (o.isMesh) o.material = m; });
    this.farm.showTargets(this.tilesOf(this.type, i, j, this.rot), this.valid ? 'build' : 'bad');
  }
  tilesOf(type, i, j, rot) { const [w, d] = this.dims(type, rot), r = []; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) r.push([i + a, j + b]); return r.slice(0, 9); }
  place() {
    if (!this.ghost || !this.valid) return null;
    const B = BUILDS[this.type];
    if (B.field) for (const [ti, tj] of this.tilesOf(this.type, this.i, this.j, this.rot)) { const c = tileCenter(ti, tj); for (const [k, p] of this.farm.plants()) if (Math.hypot(p.x - c.x, p.z - c.z) < 1.0) this.farm.remove(k); }
    const b = { id: Date.now().toString(36) + Math.floor(Math.random() * 99), type: this.type, i: this.i, j: this.j, rot: this.rot, t: 0 };
    this.S.builds.push(b);
    return this.spawn(b, true);
  }
  update(dt, night) {
    for (const o of this.objs) {
      if (o.k < 1) {
        o.k = Math.min(1, o.k + dt * 1.4); const k = o.k;
        const sy = k < 0.5 ? Math.max(0.01, k / 0.5 * 1.25) : 1 + 0.25 * Math.cos((k - 0.5) / 0.5 * Math.PI * 1.5) * (1 - (k - 0.5) / 0.5);
        const sx = 1 / Math.sqrt(Math.max(0.35, sy)); o.obj.scale.set(sx, sy, sx);
        if (k >= 1) o.obj.scale.set(1, 1, 1);
      }
      const u = o.obj.userData;
      if (u.spin) u.spin.rotation.y += dt * (o.b.type === 'super_sprinkler' ? 3 : 1.5);
      if (u.bean) { u.bean.root.rotation.z = Math.sin(performance.now() / 700 + o.c.x) * 0.06; }
      if (o.b.type === 'beehive' && Math.random() < dt * 3) this.fx.spawn({ x: o.c.x + Math.sin(performance.now() / 300) * 0.8, y: 1.2 + Math.random() * 0.4, z: o.c.z + Math.cos(performance.now() / 260) * 0.8, life: 0.4, size: 0.18, color: '#ffd23a', frame: 0 });
    }
    if (this.ghost) this.ghost.position.y += Math.sin(performance.now() / 200) * 0.002;
  }
}
