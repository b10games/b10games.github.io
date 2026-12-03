// The Bean Mine: rocks with ore in them. Hit one with your pickaxe until it cracks open; the ore flies into
// your backpack and a new rock grows back a little later. Rocks near the entrance are mostly stone and
// copper; the deeper you go, the better the chance of gold, rubies, diamonds and galaxy crystals.
import { THREE, T, rand, tint, place, merge } from './engine.js';
import { ORES } from './data.js';
import { MINE_SPOTS } from './world.js';

const ORE_IDS = Object.keys(ORES);
// how likely each ore is at the entrance (deep 0) and at the very back (deep 1)
const NEAR = { stone: 55, copper: 32, iron: 11, gold: 2, ruby: 0, diamond: 0, galaxy: 0 };
const FAR = { stone: 18, copper: 18, iron: 22, gold: 18, ruby: 13, diamond: 8, galaxy: 3 };
export function rollOre(deep, R = Math.random) {
  let tot = 0; const w = ORE_IDS.map(id => { const v = NEAR[id] + (FAR[id] - NEAR[id]) * deep; tot += v; return v; });
  let u = R() * tot; for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return ORE_IDS[i]; } return 'stone';
}

// shared shapes: a lumpy grey rock, and the bits of ore poking out of it
const ROCK_GEO = (() => {
  const P = [tint(place(new THREE.DodecahedronGeometry(0.8, 0), 0, 0.42, 0, 0.3, 0.5, 0, 1.15, 0.78, 1), '#a29c92'), tint(place(new THREE.DodecahedronGeometry(0.5, 0), 0.55, 0.3, 0.25, 0.8, 0.2, 0.4, 1, 0.8, 1), '#948e84'), tint(place(new THREE.DodecahedronGeometry(0.42, 0), -0.5, 0.26, -0.3, 0.2, 1.1, 0.3), '#b0aaa0')];
  return merge(P);
})();
const ORE_GEO = (() => {
  const P = [];
  for (const [x, y, z, s, r] of [[0.15, 0.95, 0.35, 0.22, 0.4], [-0.45, 0.62, 0.48, 0.18, 1.2], [0.62, 0.62, 0.38, 0.17, 2.1], [-0.2, 0.86, -0.45, 0.2, 0.9], [0.4, 0.42, 0.72, 0.15, 1.7], [-0.7, 0.4, 0.1, 0.15, 2.6]])
    P.push(tint(place(new THREE.OctahedronGeometry(s, 0), x, y, z, r, r * 1.3, r * 0.7, 1, 1.4, 1), '#ffffff'));
  return merge(P);
})();
const ROCK_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap });
const ORE_MAT = {};
for (const [id, O] of Object.entries(ORES)) {
  const gem = ['ruby', 'diamond', 'galaxy', 'gold'].includes(id);
  ORE_MAT[id] = new THREE.MeshToonMaterial({ vertexColors: true, color: new THREE.Color(O.col), gradientMap: T('#fff').gradientMap, emissive: new THREE.Color(gem ? O.col : '#000000'), emissiveIntensity: gem ? 0.45 : 0 });
}

export class Mine {
  constructor(scene, world, S, fx) {
    this.scene = scene; this.world = world; this.S = S; this.fx = fx; this.t = 0;
    this.group = new THREE.Group(); scene.add(this.group);
    this.nodes = MINE_SPOTS.map((sp, i) => {
      const root = new THREE.Group(); root.position.set(sp.x, world.groundY(sp.x, sp.z), sp.z); root.rotation.y = i * 2.4;
      const rock = new THREE.Mesh(ROCK_GEO, ROCK_MAT), ore = new THREE.Mesh(ORE_GEO, ORE_MAT.stone);
      rock.castShadow = ore.castShadow = true; rock.receiveShadow = true; root.add(rock, ore); this.group.add(root);
      const n = { i, x: sp.x, z: sp.z, deep: sp.deep, root, rock, ore, hp: 0, max: 1, id: 'stone', back: 0, shake: 0, pop: 1, col: null };
      this.grow(n, true);
      n.col = world.circle(sp.x, sp.z, 0.75);
      return n;
    });
  }
  // a fresh rock with a new ore in it
  grow(n, instant) {
    n.id = rollOre(n.deep); const O = ORES[n.id];
    n.ore.material = ORE_MAT[n.id]; n.ore.visible = n.id !== 'stone';
    n.max = n.hp = O.hp; n.back = 0; n.root.visible = true; n.pop = instant ? 1 : 0;
    const s = n.id === 'galaxy' || n.id === 'diamond' ? 1.15 : n.id === 'stone' ? 0.9 : 1; n.size = s;
    if (n.col) n.col.off = false;
    if (!instant) { this.fx.burst('dust', n.x, 0, n.z, 8, { color: '#b8b0a2' }); this.fx.burst('sparkle', n.x, 0.6, n.z, 6, { color: O.col }); }
  }
  get(i) { return this.nodes[i]; }
  // the rock nearest to (x, z) within r metres
  nearest(x, z, r = 2) { let b = null, bd = r; for (const n of this.nodes) { if (n.back > 0) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
  // one hit with a pickaxe of this power. Returns 'weak' (too hard for it), 'hit', or 'break'
  hit(n, power) {
    const O = ORES[n.id];
    if (n.back > 0) return 'gone';
    if (power < O.hard) { n.shake = 0.6; this.fx.burst('sparkle', n.x, 0.8, n.z, 4, { color: '#ffffff' }); return 'weak'; }
    n.hp -= 1 + (power - O.hard); n.shake = 1;
    for (let k = 0; k < 6; k++) { const a = rand(0, 6.28); this.fx.spawn({ x: n.x + Math.cos(a) * 0.5, y: 0.7, z: n.z + Math.sin(a) * 0.5, vx: Math.cos(a) * rand(1.5, 3), vy: rand(2.5, 4.5), vz: Math.sin(a) * rand(1.5, 3), g: 12, life: rand(0.4, 0.7), size: rand(0.16, 0.28), color: k % 2 && n.id !== 'stone' ? O.col : '#a29c92', frame: 0 }); }
    if (n.hp > 0) return 'hit';
    // cracked open!
    n.back = O.back; n.root.visible = false; if (n.col) n.col.off = true;
    this.fx.burst('poof', n.x, 0, n.z, 10); this.fx.burst('sparkle', n.x, 0.6, n.z, 10 + O.hard * 3, { color: O.col });
    for (let k = 0; k < 14; k++) { const a = rand(0, 6.28); this.fx.spawn({ x: n.x, y: 0.6, z: n.z, vx: Math.cos(a) * rand(2, 4.5), vy: rand(3, 6), vz: Math.sin(a) * rand(2, 4.5), g: 13, life: rand(0.5, 0.9), size: rand(0.2, 0.38), color: k % 3 === 0 && n.id !== 'stone' ? O.col : '#9a948a', frame: 0 }); }
    return 'break';
  }
  update(dt, near) {
    this.t += dt;
    for (const n of this.nodes) {
      if (n.back > 0) { n.back -= dt; if (n.back <= 0) this.grow(n); continue; }
      if (!near) continue;
      n.pop = Math.min(1, n.pop + dt * 2.2); n.shake = Math.max(0, n.shake - dt * 4);
      const k = n.pop < 1 ? 1 + Math.sin(n.pop * Math.PI) * 0.25 : 1, hurt = 1 - (1 - n.hp / n.max) * 0.18;
      n.root.scale.set(n.size * k * hurt, n.size * n.pop * hurt, n.size * k * hurt);
      n.root.position.x = n.x + Math.sin(this.t * 60) * n.shake * 0.06;
      if (n.id !== 'stone' && ORES[n.id].hard >= 3 && Math.random() < dt * (ORES[n.id].hard - 2) * 0.6) this.fx.burst('sparkle', n.x + rand(-0.5, 0.5), 0.9, n.z + rand(-0.5, 0.5), 1, { color: ORES[n.id].col });
    }
  }
}
