// The Bean Forest: trees you chop with your axe. Hit one a few times and it creaks, tips over and crashes
// down, leaving a stump; the wood flies into your backpack and a little sapling grows back later.
// Oaks near the entrance, pines and maples further in, and now and then a rare Golden Tree.
// Trees between the camera and your bean turn see-through so you never lose sight of it.
import { THREE, T, rand } from './engine.js';
import { TREES } from './data.js';
import { FOREST_SPOTS } from './world.js';
import * as P from './props.js';

const TREE_IDS = Object.keys(TREES);
// how likely each tree is at the entrance (deep 0) and at the far end (deep 1)
const NEAR = { oak: 70, pine: 25, maple: 5, golden: 0 };
const FAR = { oak: 25, pine: 38, maple: 33, golden: 4 };
export function rollTree(deep, R = Math.random) {
  let tot = 0; const w = TREE_IDS.map(id => { const v = NEAR[id] + (FAR[id] - NEAR[id]) * deep; tot += v; return v; });
  let u = R() * tot; for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return TREE_IDS[i]; } return 'oak';
}

// shapes: the usual round / pine / autumn trees, a golden one, and a stump
const goldGeo = () => {
  const g = P.treeGeo('round'), pos = g.attributes.position, col = g.attributes.color, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.set(pos.getY(i) > 1.95 ? ['#ffd23a', '#ffe680', '#f2b632'][i % 3] : '#b8863a'); col.setXYZ(i, c.r, c.g, c.b); }
  return g;
};
const GEO = { round: P.treeGeo('round'), pine: P.treeGeo('pine'), autumn: P.treeGeo('autumn'), golden: goldGeo() };
const STUMP = P.treeGeo('stump');
const MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap });
const GOLD = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color('#ffb000'), emissiveIntensity: 0.35 });
const see = m => { const c = m.clone(); c.transparent = true; c.opacity = 0.32; c.depthWrite = false; return c; };
const MAT_SEE = see(MAT), GOLD_SEE = see(GOLD);
const AX = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export class Forest {
  constructor(scene, world, S, fx) {
    this.scene = scene; this.world = world; this.S = S; this.fx = fx; this.t = 0;
    this.group = new THREE.Group(); scene.add(this.group);
    this.nodes = FOREST_SPOTS.map((sp, i) => {
      const root = new THREE.Group(); root.position.set(sp.x, world.groundY(sp.x, sp.z), sp.z); root.rotation.y = i * 2.1;
      const pivot = new THREE.Group(); root.add(pivot);                      // the tree tips over around its foot
      const tree = new THREE.Mesh(GEO.round, MAT), stump = new THREE.Mesh(STUMP, MAT);
      tree.castShadow = stump.castShadow = true; tree.receiveShadow = true; pivot.add(tree); root.add(stump); this.group.add(root);
      const n = { i, x: sp.x, z: sp.z, deep: sp.deep, root, pivot, tree, stump, hp: 0, max: 1, id: 'oak', back: 0, shake: 0, pop: 1, fall: 0, fallDir: 0, size: 1, col: null, see: false };
      n.col = world.circle(sp.x, sp.z, 0.6);
      this.grow(n, true);
      return n;
    });
  }
  // a fresh tree
  grow(n, instant) {
    n.id = rollTree(n.deep); const D = TREES[n.id];
    n.tree.geometry = GEO[D.geo]; n.gold = n.id === 'golden'; n.tree.material = n.gold ? GOLD : MAT; n.see = false;
    n.max = n.hp = D.hp; n.back = 0; n.fall = 0; n.pivot.rotation.set(0, 0, 0); n.pivot.visible = true;
    n.pop = instant ? 1 : 0; n.size = n.gold ? 1.15 : 0.9 + ((n.i * 7) % 5) * 0.07;
    n.col.off = false;
    if (!instant) { this.fx.burst('leaf', n.x, 0.2, n.z, 8); if (n.gold) this.fx.burst('sparkle', n.x, 1.5, n.z, 12, { color: '#ffd23a' }); }
  }
  // the tree nearest to (x, z) within r metres that is still standing
  nearest(x, z, r = 2) { let b = null, bd = r; for (const n of this.nodes) { if (n.back > 0 || n.fall > 0) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
  // one chop. Returns 'hit' or 'fell' (or 'gone' when it is already down). from: where the bean stands
  hit(n, fromX, fromZ) {
    if (n.back > 0 || n.fall > 0) return 'gone';
    n.hp -= 1; n.shake = 1;
    const a = Math.atan2(fromZ - n.z, fromX - n.x);
    for (let k = 0; k < 6; k++) { const b = a + rand(-0.8, 0.8); this.fx.spawn({ x: n.x + Math.cos(a) * 0.4, y: 0.8, z: n.z + Math.sin(a) * 0.4, vx: Math.cos(b) * rand(1.5, 3), vy: rand(2, 4), vz: Math.sin(b) * rand(1.5, 3), g: 12, life: rand(0.4, 0.7), size: rand(0.14, 0.24), color: k % 2 ? '#e8c896' : '#9a6a3e', frame: 0 }); }
    this.fx.burst('leaf', n.x, 2.4, n.z, 4, { color: n.gold ? '#ffd23a' : n.id === 'maple' ? '#ff9a3a' : '#6cc947' });
    if (n.hp > 0) return 'hit';
    // TIMBER! it tips over away from you
    n.fall = 0.001; n.fallDir = Math.atan2(n.x - fromX, n.z - fromZ); n.col.off = true;
    n.back = TREES[n.id].back;
    return 'fell';
  }
  update(dt, P) {
    this.t += dt;
    const near = P && Math.abs(P.z - 62) < 50 && P.z > 14;
    for (const n of this.nodes) {
      if (n.fall > 0) {
        // falling: speeds up, then crashes down with a puff of leaves and disappears
        n.fall += dt;
        const k = Math.min(1, n.fall * n.fall * 2.4), ang = k * 1.45;
        AX.set(Math.cos(n.fallDir), 0, -Math.sin(n.fallDir)).applyAxisAngle(UP, -n.root.rotation.y);   // tips the top toward fallDir
        n.pivot.quaternion.setFromAxisAngle(AX, ang);
        if (k >= 1 && !n.landed) { n.landed = true; const lx = n.x + Math.sin(n.fallDir) * 2.6, lz = n.z + Math.cos(n.fallDir) * 2.6; this.fx.burst('leaf', lx, 0.4, lz, 16, { color: n.gold ? '#ffd23a' : n.id === 'maple' ? '#ff9a3a' : '#6cc947' }); this.fx.burst('dust', lx, 0, lz, 10); if (this.onCrash) this.onCrash(n, lx, lz); }
        if (n.fall > 1.6) { n.fall = 0; n.landed = false; n.pivot.visible = false; this.fx.burst('poof', n.x + Math.sin(n.fallDir) * 2.2, 0, n.z + Math.cos(n.fallDir) * 2.2, 6); }
        continue;
      }
      if (n.back > 0) { n.back -= dt; if (n.back <= 0) this.grow(n); continue; }
      if (!near) continue;
      n.pop = Math.min(1, n.pop + dt * 1.2); n.shake = Math.max(0, n.shake - dt * 3);
      const k = n.pop < 1 ? n.pop * n.pop * (3 - 2 * n.pop) : 1;
      n.pivot.scale.setScalar(n.size * Math.max(0.05, k));
      n.pivot.rotation.z = Math.sin(this.t * 40) * n.shake * 0.05;
      // see-through when it stands between the camera and the bean
      const see = n.z > P.z + 0.2 && n.z < P.z + 7.5 && Math.abs(n.x - P.x) < 2.6 + (n.z - P.z) * 0.15;
      if (see !== n.see) { n.see = see; n.tree.material = see ? (n.gold ? GOLD_SEE : MAT_SEE) : (n.gold ? GOLD : MAT); n.tree.castShadow = !see; }
      if (n.gold && Math.random() < dt * 1.5) this.fx.burst('sparkle', n.x + rand(-1, 1), rand(1.6, 3.6), n.z + rand(-1, 1), 1, { color: '#ffe680' });
    }
  }
}
