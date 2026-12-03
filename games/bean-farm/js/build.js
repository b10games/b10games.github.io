// Buildings you place on your farm. Build mode shows a see-through preview on the grid (green = fits,
// red = blocked), R turns it, E / click builds it (it pops out of the ground with dust and a bounce),
// Esc cancels. The Scare-Bean goes in the field, sprinklers anywhere on the farm (from the backpack), the
// rest around the field. A sprinkler shows the blue square it waters while you place it.
import { THREE, T, clamp, fxLayer } from './engine.js';
import { BUILDS, SPRINKLERS, T as TILE } from './data.js';
import * as P from './props.js';
import { gridAt, tileCenter } from './farm.js';
import { pathDist, POND, FIELD0, AREAS } from './world.js';
import { Bean } from './bean.js';

function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
export function buildModel(type) {
  const g = new THREE.Group();
  switch (type) {
    case 'sprinkler': case 'big_sprinkler': case 'super_sprinkler': case 'golden_sprinkler': {
      const lv = ['sprinkler', 'big_sprinkler', 'super_sprinkler', 'golden_sprinkler'].indexOf(type), gold = lv === 3;
      const metal = gold ? T('#ffcc33', { emissive: '#7a5200', ei: 0.35 }) : T(['#c9d3de', '#9fb8d8', '#c8b0ff'][lv]), tip = T(SPRINKLERS[type].col, { emissive: SPRINKLERS[type].col, ei: 0.3 + lv * 0.1 });
      add(g, new THREE.CylinderGeometry(0.22 + lv * 0.03, 0.3 + lv * 0.03, 0.22, 10), T(gold ? '#c99a32' : '#7a8a9a'), 0, 0.11, 0);
      add(g, new THREE.CylinderGeometry(0.05, 0.06, 0.55 + lv * 0.15, 8), metal, 0, 0.45 + lv * 0.07, 0);
      const head = new THREE.Group(); head.position.y = 0.78 + lv * 0.15; g.add(head); g.userData.spin = head;
      const arms = [2, 2, 4, 4][lv];
      for (let i = 0; i < arms; i++) { const a = i / arms * Math.PI * 2, L = 0.22 + lv * 0.05; add(head, new THREE.CylinderGeometry(0.028, 0.028, L * 2, 6), metal, Math.cos(a) * L, 0, Math.sin(a) * L, 0, -a, Math.PI / 2); add(head, new THREE.SphereGeometry(0.05, 8, 6), tip, Math.cos(a) * L * 2, 0, Math.sin(a) * L * 2); }
      add(head, new THREE.SphereGeometry(0.09 + lv * 0.015, 10, 8), tip, 0, 0, 0);
      if (gold) add(head, new THREE.OctahedronGeometry(0.08), T('#ffffff', { emissive: '#ffe680', ei: 0.8 }), 0, 0.16, 0);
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

// the square a sprinkler waters: a see-through blue (or gold) tile area with a bright edge
const AREA_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function areaMesh(type) {
  const W = SPRINKLERS[type], L = (W.r * 2 + 1) * TILE, g = new THREE.Group(), col = new THREE.Color(W.col);
  const fill = new THREE.Mesh(AREA_GEO, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, depthWrite: false }));
  fill.scale.set(L - 0.1, 1, L - 0.1); g.add(fill);
  const edge = new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color('#ffffff'), 0.35), transparent: true, opacity: 0.9, depthWrite: false });
  for (const [x, z, w, d] of [[0, -L / 2, L, 0.12], [0, L / 2, L, 0.12], [-L / 2, 0, 0.12, L], [L / 2, 0, 0.12, L]]) { const e = new THREE.Mesh(AREA_GEO, edge); e.position.set(x, 0.005, z); e.scale.set(w, 1, d); g.add(e); }
  g.traverse(m => { m.renderOrder = 2; }); fxLayer(g); g.visible = false; g.userData.mats = [fill.material, edge];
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
    const o = { b, obj, col, k: animate ? 0 : 1, c, sprayT: Math.random() };
    if (b.type === 'lamp') this.world.lights.push(new THREE.Vector3(c.x, 2.55, c.z));
    if (SPRINKLERS[b.type]) { o.area = areaMesh(b.type); o.area.position.set(c.x, this.world.groundY(c.x, c.z) + 0.07, c.z); this.scene.add(o.area); this.farm.colorSoil(); }
    this.objs.push(o);
    if (animate) { this.fx.burst('dust', c.x, 0, c.z, 16); this.fx.burst('sparkle', c.x, 0.5, c.z, 10); }
    // interactions
    if (['compost', 'bench', 'beehive'].includes(b.type)) o.inter = this.world.interact({ obj, id: 'build_' + b.id, x: c.x, z: c.z + d * TILE / 2 + 0.6, r: 1.6, label: BUILDS[b.type].name, icon: BUILDS[b.type].icon, build: b });
    return o;
  }
  remove(o) {
    o.obj.removeFromParent(); if (o.col) this.world.removeCol(o.col); if (o.area) o.area.removeFromParent();
    if (o.inter) this.world.inter.splice(this.world.inter.indexOf(o.inter), 1);
    this.objs.splice(this.objs.indexOf(o), 1); this.S.builds.splice(this.S.builds.indexOf(o.b), 1);
    this.fx.burst('dust', o.c.x, 0, o.c.z, 10);
    if (o.area) this.farm.colorSoil();
  }
  at(x, z) { for (const o of this.objs) { const [w, d] = this.dims(o.b.type, o.b.rot || 0); if (Math.abs(x - o.c.x) < w * TILE / 2 + 0.2 && Math.abs(z - o.c.z) < d * TILE / 2 + 0.2) return o; } return null; }

  // item: placing a sprinkler from the backpack (it costs the item, not coins)
  start(type, item = null) {
    this.cancel(); this.type = type; this.item = item; this.rot = 0; this.ghost = buildModel(type); this.ghost.traverse(m => { if (m.isMesh) { m.material = this.okMat; m.castShadow = false; } }); fxLayer(this.ghost); this.scene.add(this.ghost);
    if (SPRINKLERS[type]) { this.ghostArea = areaMesh(type); this.ghostArea.visible = true; this.scene.add(this.ghostArea); }
  }
  cancel() { if (this.ghost) this.ghost.removeFromParent(); if (this.ghostArea) this.ghostArea.removeFromParent(); this.ghost = null; this.ghostArea = null; this.type = null; this.item = null; }
  sprinklers() { return this.objs.filter(o => o.area); }
  rotate() { this.rot = (this.rot + 1) % 4; }
  // can this go here? returns '' if yes, or the reason
  check(type, i, j, rot) {
    const B = BUILDS[type], [w, d] = this.dims(type, rot);
    for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) {
      const ti = i + a, tj = j + b, c = tileCenter(ti, tj);
      const F = AREAS.farm;
      if (c.x < F.x0 + 1.5 || c.x > F.x1 - 1.5 || c.z < -24 || c.z > F.z1 - 1.5) return 'Only on your farm';
      const inF = this.farm.inField(ti, tj);
      if (B.field || (B.any && inF)) {
        if (!inF) return 'Put it in the field';
        if (this.farm.cropAt(c.x, c.z)) return 'A crop is growing there';
      } else {
        if (!B.any && c.x > FIELD0.x - 0.5 && c.x < FIELD0.x + 24.5 && c.z > FIELD0.z - 0.5 && c.z < FIELD0.z + 15.5) return 'Keep the field free';
        if (type !== 'path' && pathDist(c.x, c.z) < -0.3) return 'Not on the path';
      }
      if (!this.world.walkable(c.x, c.z)) return 'Can\'t build here';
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
    if (this.ghostArea) { this.ghostArea.position.set(c.x, this.world.groundY(c.x, c.z) + 0.08, c.z); for (const m of this.ghostArea.userData.mats) m.color.set(this.valid ? SPRINKLERS[this.type].col : '#ff5a5a'); }
  }
  tilesOf(type, i, j, rot) { const [w, d] = this.dims(type, rot), r = []; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) r.push([i + a, j + b]); return r.slice(0, 9); }
  place() {
    if (!this.ghost || !this.valid) return null;
    const B = BUILDS[this.type];
    if (B.field) for (const [ti, tj] of this.tilesOf(this.type, this.i, this.j, this.rot)) { const c = tileCenter(ti, tj), k = this.farm.cropAt(c.x, c.z); if (k) this.farm.remove(k); }
    const b = { id: Date.now().toString(36) + Math.floor(Math.random() * 99), type: this.type, i: this.i, j: this.j, rot: this.rot, t: 0 };
    this.S.builds.push(b);
    return this.spawn(b, true);
  }
  update(dt, night, near) {
    for (const o of this.objs) {
      if (o.k < 1) {
        o.k = Math.min(1, o.k + dt * 1.4); const k = o.k;
        const sy = k < 0.5 ? Math.max(0.01, k / 0.5 * 1.25) : 1 + 0.25 * Math.cos((k - 0.5) / 0.5 * Math.PI * 1.5) * (1 - (k - 0.5) / 0.5);
        const sx = 1 / Math.sqrt(Math.max(0.35, sy)); o.obj.scale.set(sx, sy, sx);
        if (k >= 1) o.obj.scale.set(1, 1, 1);
      }
      const u = o.obj.userData;
      if (u.spin) u.spin.rotation.y += dt * (o.area ? 2.2 + SPRINKLERS[o.b.type].r * 0.4 : 1.5);
      // sprinklers: a spinning jet of water drops that land all over their square
      if (o.area && o.k >= 1 && near && Math.hypot(o.c.x - near.x, o.c.z - near.z) < 34) {
        const W = SPRINKLERS[o.b.type]; o.sprayT += dt * (10 + W.r * 4) * this.fx.density;
        while (o.sprayT > 1) {
          o.sprayT -= 1; const a = u.spin.rotation.y * 2 + Math.random() * 0.5 + (Math.random() < 0.5 ? Math.PI : 0), R = (W.r + 0.5) * TILE * (0.25 + Math.random() * 0.8), v = R / 0.8;
          this.fx.spawn({ x: o.c.x, y: u.spin.position.y + 0.05, z: o.c.z, vx: Math.cos(a) * v, vy: 3.2, vz: Math.sin(a) * v, g: 9, life: 0.8, size: 0.2, color: o.b.type === 'golden_sprinkler' && Math.random() < 0.3 ? '#ffe680' : '#7fd3ff', frame: 2, rot: 0, a: 0.9 });
        }
      }
      if (o.area) o.area.visible = !!this.showAreas;
      if (u.bean) { u.bean.root.rotation.z = Math.sin(performance.now() / 700 + o.c.x) * 0.06; }
      if (o.b.type === 'beehive' && Math.random() < dt * 3) this.fx.spawn({ x: o.c.x + Math.sin(performance.now() / 300) * 0.8, y: 1.2 + Math.random() * 0.4, z: o.c.z + Math.cos(performance.now() / 260) * 0.8, life: 0.4, size: 0.18, color: '#ffd23a', frame: 0 });
    }
    if (this.ghost) this.ghost.position.y += Math.sin(performance.now() / 200) * 0.002;
  }
}
