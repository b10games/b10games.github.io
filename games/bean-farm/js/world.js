// The world: your farm in the middle, Bean City along the road to the east (shops, the blacksmith, the
// city hall and beans walking about), the Bean Mine up the lane behind the farmhouse and the Bean Forest
// down the path below the field. Areas are rectangles joined by short corridors; hills and trees fill the rest.
import { THREE, T, clamp, lerp, smooth, fbm, vnoise, hash2, rng, fxLayer, LAYER_FX, canvasTex } from './engine.js';
import * as P from './props.js';
import { REGIONS } from './data.js';

export const AREAS = {
  farm: { x0: -28, x1: 28, z0: -26, z1: 26, amp: 0, col: '#7ccb58' },
  city: { x0: 36, x1: 102, z0: -32, z1: 12, amp: 0, col: '#86cf5e' },
  mine: { x0: -34, x1: 12, z0: -74, z1: -35, amp: 0, col: '#bdb09a' },
  forest: { x0: -32, x1: 26, z0: 36, z1: 88, amp: 0, col: '#6cbf52' }
};
// the road east to the city, and the lane north to the mine (between the farmhouse and the shed)
export const CORRIDORS = [{ x0: 26, x1: 38, z0: -14.5, z1: -6.5 }, { x0: -11, x1: -5, z0: -37, z1: -24 }, { x0: -1, x1: 5, z0: 24, z1: 38 }];
export const POND = { x: -20, z: 10, rx: 6, rz: 4.5 };
export const LAKE = { x: 0, z: -500, rx: 0.01, rz: 0.01 };
export const PEN = { x0: 900, x1: 901, z0: 900, z1: 901, gate: 900 };   // (the creature pen is gone)
export const FIELD0 = { x: -10, z: -8 };
export const FARM = {
  spawn: { x: -20, z: -10.6 }, door: { x: -20, z: -11.6 }, mailbox: { x: -23.4, z: -12.0 }, shed: { x: -2.4, z: -15.2 }, buy: { x: 4.5, z: -12.6 }, sell: { x: 14, z: -12.6 },
  sign: { x: 26.5, z: 4.5 }
};
export const CITY = { clothes: { x: 44, z: -12.2 }, smith: { x: 84, z: -12.4 }, fountain: { x: 70, z: -2 } };
export const CAVE = { x: -11, z: -73 };
export const HOUSE = { x: -20, front: -13.5 };      // your house grows backwards (and sideways) from its front wall
// named places villagers walk between
export const SPOTS = {
  crate: [4.5, -16.0], sellBack: [14, -16.0], clothesBack: [44, -16.0], anvil: [83.4, -16.7],
  plaza: [70, 3], fountain: [70, -6.4], bench1: [63, 4.2], bench2: [77, 4.2], board: [62.5, -6], tables: [57.5, -13.2],
  street_w: [48, -10.5], street_e: [96, -10.5], lane: [52, -3], lane2: [89, -3], dance: [70, 3.5], park: [86, 6],
  barnDoor: [57, -17], storeDoor: [70, -17], cafeDoor: [57, -17], hutDoor: [96, -17], boutiqueDoor: [44, -17], labDoor: [96, -17]
};
export const STALLS = {};
export const ANCIENT = { x: 900, z: 900 };

const PATHS = [
  { w: 2.4, p: [[-20, -12.5], [-20, -10.5], [40, -10.5]] },
  { w: 1.8, p: [[24, -10.5], [24, 2]] },
  { w: 1.8, p: [[-11.5, -10.5], [-11.5, 9.5], [16, 9.5], [16, -10.5]] },
  { w: 2.2, p: [[-8, -10.5], [-8, -40], [-10, -54], [-11, -66]] },
  { w: 2.2, p: [[2, 9.5], [2, 46], [-4, 60], [-6, 80]] },
  { w: 3.4, p: [[40, -10.5], [99, -10.5]] },
  { w: 1.6, p: [[52, -10.5], [52, -3], [58, 2]] }, { w: 1.6, p: [[89, -10.5], [89, -3], [82, 2]] }
];
const PLAZA = { x0: 59, x1: 81, z0: -8.8, z1: 6 };

// ---------- shape helpers ----------
function sd(r, x, z) {
  const dx = Math.max(r.x0 - x, x - r.x1), dz = Math.max(r.z0 - z, z - r.z1);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
}
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1;
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L, 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
export function pathDist(x, z) {
  let d = Infinity;
  for (const pa of PATHS) for (let i = 0; i < pa.p.length - 1; i++) d = Math.min(d, segDist(x, z, pa.p[i], pa.p[i + 1]) - pa.w / 2);
  return d;
}
const ell = (e, x, z) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2;
// where the rocks in the mine grow (deep = 0 at the entrance .. 1 at the back, where the rare ores are)
export const MINE_SPOTS = (() => {
  const R = rng(4242), A = AREAS.mine, out = [];
  for (let t = 0; t < 2000 && out.length < 30; t++) {
    const x = lerp(A.x0 + 3, A.x1 - 3, R()), z = lerp(A.z0 + 6, A.z1 - 3, R());
    if (pathDist(x, z) < 1.6 || Math.hypot(x - CAVE.x, z - CAVE.z) < 7.5 || Math.abs(x - CAVE.x) < 2 && z < -62) continue;
    if (out.some(o => Math.hypot(o.x - x, o.z - z) < 3.1)) continue;
    out.push({ x, z, deep: clamp((A.z1 - 3 - z) / (A.z1 - A.z0 - 9), 0, 1) });
  }
  return out;
})();

// where the trees you can chop grow in the Bean Forest (deep = 0 at the entrance .. 1 at the far end)
export const FOREST_SPOTS = (() => {
  const R = rng(777), A = AREAS.forest, out = [];
  for (let t = 0; t < 3000 && out.length < 40; t++) {
    const x = lerp(A.x0 + 2.5, A.x1 - 2.5, R()), z = lerp(A.z0 + 7, A.z1 - 2.5, R());
    if (pathDist(x, z) < 2.2 || out.some(o => Math.hypot(o.x - x, o.z - z) < 3.6)) continue;
    out.push({ x, z, deep: clamp((z - A.z0 - 7) / (A.z1 - A.z0 - 9.5), 0, 1), r: R() });
  }
  return out;
})();
export function edgeDist(x, z) {
  let e = Infinity;
  for (const k in AREAS) e = Math.min(e, sd(AREAS[k], x, z));
  for (const c of CORRIDORS) e = Math.min(e, sd(c, x, z));
  return e;
}
export function regionAt(x, z) {
  let best = 'farm', bd = Infinity;
  for (const k in AREAS) { const s = sd(AREAS[k], x, z); if (s < bd) { bd = s; best = k; } }
  return best;
}
export function height(x, z) {
  let e = Infinity, inA = null, sIn = 0;
  for (const k in AREAS) { const s = sd(AREAS[k], x, z); if (s < e) e = s; if (s < 0) { inA = AREAS[k]; sIn = s; } }
  for (const c of CORRIDORS) e = Math.min(e, sd(c, x, z));
  let h = 0;
  if (inA && inA.amp) h += inA.amp * (fbm(x * 0.045, z * 0.045, 3) - 0.42) * 2 * smooth(0, 8, -sIn) * clamp(pathDist(x, z) / 3 + 0.25, 0.25, 1);
  if (e > 0) h += smooth(0, 16, e) * (4 + 6 * fbm(x * 0.035 + 7, z * 0.035, 3));
  const q = ell(POND, x, z); if (q < 1.5) h -= 1.1 * smooth(1.3, 0.55, q);
  const q2 = ell(LAKE, x, z); if (q2 < 1.5) h -= 1.2 * smooth(1.3, 0.55, q2);
  return h;
}

// ---------- the World ----------
export class World {
  constructor(scene, state) {
    this.scene = scene; this.S = state;
    this.colliders = []; this.grid = new Map(); this.inter = []; this.lights = []; this.windows = [];
    this.uTime = { value: 0 };
    this.gates = {}; this.forage = []; this.fadeables = []; this.chimneys = [];
    this.root = new THREE.Group(); scene.add(this.root);
    this.buildTerrain();
    this.buildPaths();
    this.buildWater();
    this.buildFarm();
    this.buildCity();
    this.buildMine();
    this.buildForest();
    this.scatter();
    this.mergeStatic();
  }

  // Many small things that never move (fences, houses, stands, rocks...) become a few big meshes, one per
  // material in each 24 m square. Far fewer draw calls in every pass (shadows, colour, outlines): that is what
  // makes iPads and phones slow. Things that move, fade, change or can be clicked stay as they are.
  mergeStatic() {
    if (/nomerge/.test(location.search)) return;   // (for comparing)
    const roots = [...this.fadeables.map(f => f.obj), ...this.inter.map(i => i.obj)].filter(Boolean);
    const keep = new Set([this.blades, this.signObj, this.flag, this.coals, this.house, this.mailbox, ...roots, ...this.forage.map(f => f.mesh), ...Object.values(this.gates).map(g => g.m)].filter(Boolean));
    this.root.updateMatrixWorld(true);
    this.merged = { before: 0, after: 0 };
    // the open world: one mesh per material in each 24 m square
    this.mergeIn(this.root, keep, 24);
    // houses and stands you can click: their own parts merge inside them (so clicks and fading still work),
    // except parts the game moves or changes later (anything a model remembers in its userData)
    for (const o of new Set(roots)) {
      if (o === this.signObj) continue;
      const own = new Set();
      o.traverse(n => { for (const v of Object.values(n.userData)) for (const x of [].concat(v)) if (x && x.isObject3D) own.add(x); });
      this.mergeIn(o, own, 0);
    }
  }
  mergeIn(root, keep, cell) {
    const groups = new Map(), wp = new THREE.Vector3(), inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mat = new THREE.Matrix4();
    const ok = o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.children.length && o.layers.mask === 1 && o.frustumCulled && !Array.isArray(o.material) && !o.material.transparent
      && !o.customDepthMaterial && !o.userData.keep && o.geometry.attributes.position && o.geometry.attributes.position.count < 4000 && !o.geometry.morphAttributes.position && o.matrixWorld.determinant() > 0;
    const walk = (o, top) => {
      if ((keep.has(o) && !top) || !o.visible) return;
      if (ok(o)) {
        o.getWorldPosition(wp);
        const key = o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow + (cell ? '|' + Math.floor(wp.x / cell) + ',' + Math.floor(wp.z / cell) : '');
        if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o);
      }
      for (const c of [...o.children]) walk(c, false);
    };
    walk(root, true);
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const m0 = list[0].material, geos = list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(mat.multiplyMatrices(inv, o.matrixWorld)); return g; });
      const names = ['position', 'normal', 'uv', 'color'].filter(n => geos.every(g => g.attributes[n] && g.attributes[n].itemSize === geos[0].attributes[n].itemSize));
      if (!names.includes('normal') || (m0.map && !names.includes('uv')) || (m0.vertexColors && !names.includes('color'))) { geos.forEach(g => g.dispose()); continue; }
      const out = new THREE.BufferGeometry();
      for (const n of names) {
        const size = geos[0].attributes[n].itemSize, arr = new Float32Array(geos.reduce((a, g) => a + g.attributes[n].count * size, 0));
        let off = 0; for (const g of geos) { const a = g.attributes[n]; for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) arr[off++] = a.getComponent(i, c); }
        out.setAttribute(n, new THREE.BufferAttribute(arr, size));
      }
      out.computeBoundingSphere(); out.computeBoundingBox();
      const m = new THREE.Mesh(out, m0); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.name = 'merged';
      root.add(m); m.updateMatrixWorld(true);
      for (const o of list) o.removeFromParent();
      geos.forEach(g => g.dispose());
      this.merged.before += list.length; this.merged.after++;
    }
  }

  // ---------- collisions ----------
  addCol(c) {
    this.colliders.push(c);
    const b = c.r ? [c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r] : c.rx ? [c.x - c.rx, c.x + c.rx, c.z - c.rz, c.z + c.rz] : [c.x0, c.x1, c.z0, c.z1];
    for (let i = Math.floor(b[0] / 8); i <= Math.floor(b[1] / 8); i++) for (let j = Math.floor(b[2] / 8); j <= Math.floor(b[3] / 8); j++) {
      const k = i + ',' + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(c);
    }
    return c;
  }
  removeCol(c) { c.dead = true; }
  box(x, z, w, d, rot = 0, pad = 0) {
    const sw = (rot % 2) ? d : w, sd2 = (rot % 2) ? w : d;
    return this.addCol({ x0: x - sw / 2 - pad, x1: x + sw / 2 + pad, z0: z - sd2 / 2 - pad, z1: z + sd2 / 2 + pad });
  }
  circle(x, z, r) { return this.addCol({ x, z, r }); }
  // can a bean of radius r stand here?
  walkable(x, z) {
    if (edgeDist(x, z) > -0.5) return false;
    for (const c of CORRIDORS) {
      const g = c.gate; if (!g || this.gateOpen(c.to)) continue;
      const band = g.kind === 'bridge' ? 2.6 : 0.9;
      if (sd(c, x, z) < 0.5 && Math.abs((g.axis === 'x' ? x - g.x : z - g.z)) < band) return false;
    }
    if (ell(POND, x, z) < 0.85 || ell(LAKE, x, z) < 0.85) return false;
    return true;
  }
  gateOpen(region) { const s = this.S; return region === 'village' ? !!s.unlocked.village : !!s.unlocked[region]; }
  // push a circle out of everything it overlaps
  collide(p, r) {
    const i = Math.floor(p.x / 8), j = Math.floor(p.z / 8);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const list = this.grid.get(a + ',' + b); if (!list) continue;
      for (const c of list) {
        if (c.dead || c.off) continue;
        if (c.r !== undefined) {
          const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
          if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
        } else if (c.x0 !== undefined) {
          const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
          if (d < r) {
            if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
            else { const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, bb = c.z1 - p.z, m = Math.min(l, rr, t, bb); if (m === l) p.x = c.x0 - r; else if (m === rr) p.x = c.x1 + r; else if (m === t) p.z = c.z0 - r; else p.z = c.z1 + r; }
          }
        }
      }
    }
  }
  groundY(x, z) {
    return height(x, z);
  }

  // ---------- terrain ----------
  buildTerrain() {
    const g = new THREE.PlaneGeometry(220, 224, 176, 179); g.rotateX(-Math.PI / 2); g.translate(25, 0, -7);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), tmp = new THREE.Color();
    const dirt = new THREE.Color('#dcb67c'), dirtEdge = new THREE.Color('#c79a5e'), stone = new THREE.Color('#e6dcc6'), forest = new THREE.Color('#5b9b48'), water = new THREE.Color('#3f8fa8');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setX(i, x); pos.setZ(i, z);
      const h = height(x, z); pos.setY(i, h);
      const reg = regionAt(x, z), A = AREAS[reg], e = edgeDist(x, z);
      c.set(A.col);
      if (reg === 'rainbow') c.lerp(tmp.setHSL(((x + z) * 0.012) % 1, 0.55, 0.72), 0.35);
      if (reg === 'meadow') c.lerp(tmp.set('#c6ea7a'), smooth(0.45, 0.75, vnoise(x * 0.12, z * 0.12)) * 0.5);
      if (reg === 'pumpkin') c.lerp(tmp.set('#d8c46a'), smooth(0.4, 0.8, vnoise(x * 0.08, z * 0.08)) * 0.6);
      if (reg === 'mine') c.lerp(tmp.set('#a8997f'), smooth(0.35, 0.75, vnoise(x * 0.09, z * 0.09)) * 0.7);
      if (reg === 'forest') c.lerp(tmp.set('#4f9e44'), smooth(0.4, 0.8, vnoise(x * 0.1, z * 0.1)) * 0.6);
      const outC = reg === 'forest' ? tmp.set('#3f7f45') : reg === 'mine' ? tmp.set('#8d8476') : reg === 'crystal' ? tmp.set('#dfe9f6') : reg === 'mushroom' || reg === 'woods' ? tmp.set('#3f7f52') : reg === 'pumpkin' ? tmp.set('#a8a24a') : forest;
      c.lerp(outC, smooth(0, 6, e));
      // paths and the village square
      const pd = pathDist(x, z);
      if (pd < 0.4) c.lerp(dirtEdge, smooth(0.4, -0.6, pd) * 0.7);
      const ps = sd(PLAZA, x, z); if (ps < 0.5) c.lerp(stone, smooth(0.5, -0.6, ps) * 0.7);
      if (h < -0.35) c.lerp(water, smooth(-0.35, -0.9, h));
      const n = 0.9 + 0.2 * fbm(x * 0.15, z * 0.15, 2);
      col[i * 3] = c.r * n; col[i * 3 + 1] = c.g * n; col[i * 3 + 2] = c.b * n;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, T('#ffffff', { vc: true })); m.receiveShadow = true; this.root.add(m); this.terrain = m;
  }

  // dirt paths and the village square as crisp flat shapes on top of the grass
  buildPaths() {
    const pos = [], col = [], idx = [], c0 = new THREE.Color('#e0bb80'), c1 = new THREE.Color('#c99c60');
    const vtx = (x, z, c, lift = 0.07) => { pos.push(x, height(x, z) + lift, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
    for (const pa of PATHS) {
      const pts = [];
      for (let i = 0; i < pa.p.length - 1; i++) {
        const [ax, az] = pa.p[i], [bx, bz] = pa.p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.9));
        for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, (bx - ax) / L, (bz - az) / L]);
      }
      const last = pa.p[pa.p.length - 1], prev = pa.p[pa.p.length - 2], LL = Math.hypot(last[0] - prev[0], last[1] - prev[1]);
      pts.push([last[0], last[1], (last[0] - prev[0]) / LL, (last[1] - prev[1]) / LL]);
      const h = pa.w / 2, offs = [-h, -h * 0.72, h * 0.72, h], cols = [c1, c0, c0, c1];
      let prevRow = null;
      for (const [x, z, dx, dz] of pts) {
        const row = offs.map((o, k) => vtx(x - dz * o, z + dx * o, cols[k]));
        if (prevRow) for (let k = 0; k < 3; k++) idx.push(prevRow[k], row[k], prevRow[k + 1], row[k], row[k + 1], prevRow[k + 1]);
        prevRow = row;
      }
      // round joints and ends
      for (const [x, z] of pa.p) {
        const ctr = vtx(x, z, c0, 0.075), ring = [];
        for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2; ring.push(vtx(x + Math.cos(a) * h * 0.99, z + Math.sin(a) * h * 0.99, k % 2 ? c1 : c1, 0.065)); }
        for (let k = 0; k < 16; k++) idx.push(ctr, ring[k + 1], ring[k]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.root.add(m);
    // village square: cobbles
    const tex = canvasTex(128, 128, (cg, w, hh) => {
      cg.fillStyle = '#d9ccb2'; cg.fillRect(0, 0, w, hh);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { cg.fillStyle = ['#e9dfca', '#e2d6bd', '#efe6d4'][(x + y * 3) % 3]; cg.beginPath(); cg.roundRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 7); cg.fill(); }
    });
    tex.repeat.set((PLAZA.x1 - PLAZA.x0) / 4, (PLAZA.z1 - PLAZA.z0) / 4);
    const sq = new THREE.Shape(), r = 3, A = PLAZA;
    sq.moveTo(A.x0 + r, A.z0); sq.lineTo(A.x1 - r, A.z0); sq.quadraticCurveTo(A.x1, A.z0, A.x1, A.z0 + r); sq.lineTo(A.x1, A.z1 - r); sq.quadraticCurveTo(A.x1, A.z1, A.x1 - r, A.z1); sq.lineTo(A.x0 + r, A.z1); sq.quadraticCurveTo(A.x0, A.z1, A.x0, A.z1 - r); sq.lineTo(A.x0, A.z0 + r); sq.quadraticCurveTo(A.x0, A.z0, A.x0 + r, A.z0);
    const pg = new THREE.ShapeGeometry(sq, 6); pg.rotateX(Math.PI / 2);
    const uv = pg.attributes.uv, pp = pg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) - A.x0) / (A.x1 - A.x0), (pp.getZ(i) - A.z0) / (A.z1 - A.z0));
    const plaza = new THREE.Mesh(pg, new THREE.MeshToonMaterial({ map: tex, gradientMap: T('#fff').gradientMap, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }));
    plaza.position.y = 0.08; plaza.receiveShadow = true; this.root.add(plaza);
  }

  buildWater() {
    const tex = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#5cc3ea'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const x = (i * 47) % w, y = (i * 83) % h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y); g.stroke(); }
    }, [1, 1]);
    this.waterTex = tex;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9 });
    const mk = (geo, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; fxLayer(m); this.root.add(m); return m; };
    const ellGeo = (e) => { const g = new THREE.CircleGeometry(1, 40); g.scale(e.rx * 1.02, e.rz * 1.02, 1); return g; };
    const p = mk(ellGeo(POND), -0.28); p.position.x = POND.x; p.position.z = POND.z; tex.repeat.set(2, 2);

    // lily pads and reeds
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = 0.3 + (i % 3) * 0.22;
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12, 0.4, Math.PI * 1.8), T('#4fae4a'));
      pad.rotation.x = -Math.PI / 2; pad.position.set(POND.x + Math.cos(a) * POND.rx * r, -0.24, POND.z + Math.sin(a) * POND.rz * r); this.root.add(pad);
      if (i % 3 === 0) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), T('#ff9ac8')); fl.position.copy(pad.position).add(new THREE.Vector3(0.1, 0.1, 0)); this.root.add(fl); }
    }
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.3, x = POND.x + Math.cos(a) * POND.rx * 1.05, z = POND.z + Math.sin(a) * POND.rz * 1.05;
      if (z > POND.z + 2 && Math.abs(x - POND.x) < 3) continue;
      const reed = new THREE.Group(); reed.position.set(x, height(x, z), z); this.root.add(reed);
      for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 4), T('#5a9a3a')); st.position.set(k * 0.15 - 0.15, 0.65, (k % 2) * 0.1); reed.add(st); if (k === 1) { const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.25, 3, 6), T('#8a5530')); top.position.set(0, 1.3, 0.1); reed.add(top); } }
    }
  }

  // place a model; col: 'box' (w,d) or 'circle' r
  put(obj, x, z, o = {}) {
    obj.position.set(x, o.y ?? this.groundY(x, z), z); obj.rotation.y = o.ry || 0;
    obj.traverse(m => { if (m.isMesh && m.layers.mask === 1) { m.castShadow = o.shadow !== false; m.receiveShadow = true; } });
    this.root.add(obj);
    if (o.w) this.box(x, z, o.w, o.d, 0, o.pad || 0);
    if (o.r) this.circle(x, z, o.r);
    if (o.fade) this.fadeables.push({ obj, x, z, w: o.w, d: o.d, h: o.fade });
    this.lastPut = obj;
    return obj;
  }
  // something you can click or use with E; it remembers the model just placed so clicks on it count
  interact(o) {
    const L = this.lastPut;
    if (!o.obj && L && Math.hypot(L.position.x - o.x, L.position.z - o.z) < 6) o.obj = L;
    this.inter.push(o); return o;
  }

  // ---------- the farm ----------
  buildFarm() {
    const F = FARM;
    this.setHouse(this.S.houseLvl || 1);
    this.interact({ id: 'home', x: F.door.x, z: F.door.z, r: 1.8, label: 'Go Home', icon: '🏠', obj: this.house });
    // the mailbox: press E here to make your house bigger
    const mb = this.put(P.mailbox(), F.mailbox.x, F.mailbox.z, { r: 0.3 }); this.mailbox = mb; this.mailFlag = mb.userData.flag;
    this.interact({ id: 'mailbox', x: F.mailbox.x, z: F.mailbox.z + 0.6, r: 1.6, label: 'Mailbox · house upgrades', icon: '📬', obj: mb });
    this.put(P.shed(), -2.4, -18, { w: 5.2, d: 4.2, fade: 4 });
    this.interact({ id: 'shed', x: F.shed.x, z: F.shed.z, r: 1.8, label: 'Storage Shed', icon: '📦' });
    // the two market stands: blue BUY (seeds) and green SELL (crops)
    this.put(P.marketStand('buy'), 4.5, -14.4, { w: 4.8, d: 1.8 });
    this.interact({ id: 'buy', x: F.buy.x, z: F.buy.z, r: 2.4, label: 'BUY seeds & sprinklers', icon: '🌱' });
    this.put(P.marketStand('sell'), 14, -14.4, { w: 4.8, d: 1.8 });
    this.interact({ id: 'sell', x: F.sell.x, z: F.sell.z, r: 2.4, label: 'SELL crops & ores', icon: '🪙' });

    this.signObj = this.put(P.farmSign(this.S.farmName || 'Bean Farm'), F.sign.x, F.sign.z, {});
    for (const s of [-1, 1]) this.circle(F.sign.x + s * 1.5, F.sign.z, 0.25);
    this.interact({ id: 'sign', x: F.sign.x, z: F.sign.z + 1.1, r: 1.7, label: 'Farm Sign', icon: '🪧' });
    // signposts where the road leaves the farm
    const post = (x, z, a, b) => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), T('#8a5530')); p.position.y = 1.1; g.add(p);
      const s1 = P.signBoard(a, 1.9, 0.42, '#fff0c8', '#2f6f3a'); s1.position.set(0, 1.85, 0.07); g.add(s1); if (b) { const s2 = P.signBoard(b, 1.9, 0.42, '#f0e4c8', '#5a3a1a'); s2.position.set(0, 1.35, 0.07); g.add(s2); } return this.put(g, x, z, { r: 0.2 }); };
    post(25.8, -13.4, 'BEAN CITY ➜');
    post(-4.4, -22.4, '⬆ BEAN MINE');
    post(5.4, 21.6, 'FOREST ⬇', '🌲 chop trees 🪓');
    // lamps, benches, a few fences and flowers
    for (const [x, z] of [[-13, -11.6], [9.3, -12.4], [27.6, -2.2], [-13, 10.8], [18, 11.2], [1.6, -26], [-4.6, -31], [-11.4, -36], [-1.4, 18], [5.6, 30]]) this.lamp(x, z);
    this.put(P.bench(), -22, 2.2, { w: 2.2, d: 0.7 });
    this.root.add(P.fenceLine(-26, -24, -11.4, -24), P.fenceLine(-4.6, -24, 26, -24));
    for (const [x, z] of [[-11.6, -13.8], [-26.2, -12.4], [19.2, -13.4], [21, -13.4]]) this.put(P.flowerPot(), x, z, { r: 0.3 });
  }
  // your house (level 1-5). Called again when you upgrade it: the old one goes, a bigger one pops up
  setHouse(lvl) {
    const D = P.HOUSE_DIMS[lvl], x = HOUSE.x, z = HOUSE.front - D.d / 2, first = !this.house;
    if (this.house) {
      this.house.removeFromParent(); for (const c of this.houseCols) c.dead = true;
      this.fadeables = this.fadeables.filter(f => f.obj !== this.house);
      this.chimneys = this.chimneys.filter(c => c !== this.houseChimney);
    }
    const h = P.farmHouse(lvl); this.put(h, x, z, {});
    this.house = h; this.houseLvl = lvl; this.housePop = first ? 1 : 0;
    this.houseCols = [this.box(x, z, D.w + 0.2, D.d + 0.2)];
    if (lvl >= 2) for (const s of [-1, 1]) this.houseCols.push(this.circle(x + s * D.w * 0.28, HOUSE.front + 1.8, 0.2));
    this.fadeables.push({ obj: h, x, z, w: D.w + 0.2, d: D.d + 0.2, h: D.h + 1 });
    if (h.userData.chimney) { this.houseChimney = h.localToWorld(h.userData.chimney.clone()); this.chimneys.push(this.houseChimney); }
    const it = this.inter.find(i => i.id === 'home'); if (it) it.obj = h;
    return h;
  }
  // ---------- the Bean Forest ----------
  buildForest() {
    this.put(P.archSign('FOREST 🌲', 5.6, '#e8f6d8', '#2f6f3a', '#6a4a2a'), 2, 37.5, {}); for (const s of [-1, 1]) this.circle(2 + s * 2.8, 37.5, 0.3);
    for (const [x, z] of [[4.4, 44], [-3.2, 54], [-2.6, 66], [-8.6, 76]]) this.lamp(x, z);
    // a woodcutter's corner: a chopping block, a pile of logs and a sign
    const logs = new THREE.Group();
    for (let i = 0; i < 6; i++) { const r = i < 3 ? 0 : i < 5 ? 1 : 2, k = i < 3 ? i : i < 5 ? i - 3 : 0, m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.2, 10), T('#9a6a3e')); m.rotation.z = Math.PI / 2; m.position.set(0, 0.28 + r * 0.48, (k - (r === 0 ? 1 : r === 1 ? 0.5 : 0)) * 0.56); logs.add(m); const e = new THREE.Mesh(new THREE.CircleGeometry(0.26, 10), T('#e8c896')); e.rotation.y = Math.PI / 2; e.position.set(1.11, m.position.y, m.position.z); logs.add(e); }
    this.put(logs, 7.2, 47.5, { w: 2.4, d: 1.8 });
    const block = new THREE.Group(); const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.7, 12), T('#9a6a3e')); bm.position.y = 0.35; block.add(bm);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 12), T('#e8c896')); top.position.y = 0.71; block.add(top);
    this.put(block, 5.2, 49.6, { r: 0.55 });
    const s = P.signBoard('CHOP CHOP!', 2.0, 0.5, '#e8f6d8', '#2f6f3a'), sg = new THREE.Group(); sg.add(s); s.position.y = 1.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.6, 6), T('#6a4a2a')); pole.position.y = 0.8; sg.add(pole);
    this.put(sg, -1.8, 44.5, { r: 0.2 });
  }
  // ---------- Bean City ----------
  buildCity() {
    const C = CITY;
    this.put(P.archSign('BEAN CITY', 8.4), 37.5, -10.5, { ry: 0 }); for (const s of [-1, 1]) this.circle(37.5 + s * 4.2, -10.5, 0.3);
    // north side of the main street: the clothes shop, a café, the city hall, the blacksmith and a house
    this.put(P.clothesShop(), 44, -21, { w: 10.2, d: 7.2, fade: 5 });
    this.put(P.shopCounter('#c45ad8'), 44, -14.4, { w: 4.6, d: 1.6 });
    this.interact({ id: 'clothes', x: C.clothes.x, z: C.clothes.z, r: 2.4, label: 'Bean Style', icon: '👕' });
    this.put(P.house({ w: 9, d: 7, h: 3.3, wall: '#ffe08a', roof: '#e8743a', awning: '#e8743a', windows: 2, sign: 'CAFÉ', signBg: '#fff7e0', signFg: '#c4362a', flowerbox: true }), 57, -21, { w: 9.2, d: 7.2, fade: 5 });
    for (const x of [54.5, 59.5]) this.put(P.cafeTable(), x, -14.2, { r: 0.8 });
    const hall = this.put(P.cityHall(), 70, -21, { w: 11.2, d: 7.2, fade: 8 }); this.flag = hall.userData.flag;
    const smith = this.put(P.forge(), 84, -21, { w: 10.2, d: 7.2, fade: 5 });
    this.coals = smith.userData.coals; this.chimneys.push(smith.localToWorld(smith.userData.chimney.clone()));
    this.box(84 + 2.6, -21 + 4.2, 2.1, 1.5); this.box(84 - 0.8, -21 + 5.1, 1.4, 0.6); this.circle(84 + 4.4, -21 + 4.6, 0.45);
    this.interact({ id: 'smith', x: C.smith.x, z: C.smith.z, r: 2.4, label: 'Blacksmith', icon: '⛏️', obj: smith });
    this.put(P.house({ w: 8, d: 6.5, h: 3.2, wall: '#bfe0ff', roof: '#c94a3a', windows: 2, chimney: true, flowerbox: true }), 96, -21, { w: 8.2, d: 6.7, fade: 5 });
    // south side: homes and the square with the fountain, benches, flower beds and lamps
    const h1 = this.put(P.house({ w: 7, d: 6, h: 3.0, wall: '#d8f0c8', roof: '#5a7a3a', windows: 2, chimney: true }), 45, 3, { w: 7.2, d: 6.2, fade: 4 }); this.chimneys.push(h1.localToWorld(h1.userData.chimney.clone()));
    this.put(P.house({ w: 7, d: 6, h: 3.0, wall: '#ffd8b8', roof: '#9b5ad8', windows: 2, flowerbox: true }), 95, 3, { w: 7.2, d: 6.2, fade: 4 });
    this.put(P.fountain(), C.fountain.x, C.fountain.z, { r: 3.3 });
    this.put(P.bench(), 63, 5.2, { w: 2.2, d: 0.7, ry: Math.PI }); this.put(P.bench(), 77, 5.2, { w: 2.2, d: 0.7, ry: Math.PI });
    for (const [x, z] of [[41, -8.2], [50, -8.2], [62, -8.2], [78, -8.2], [91, -8.2], [100, -8.2], [59.5, 5], [80.5, 5]]) this.lamp(x, z);
    for (const [x, z] of [[62, 0], [78, 0], [52.5, -14.2], [91.5, -14.2]]) { const bed = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(3, 0.35, 1.2), T('#a8643a')); b.position.y = 0.17; bed.add(b); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), T(['#ff6fa8', '#ffd23a', '#ffffff', '#b98cff', '#ff8a3a', '#ff4a5a'][i])); f.position.set(-1.2 + i * 0.48, 0.5, (i % 2) * 0.3 - 0.15); bed.add(f); } this.put(bed, x, z, { w: 3, d: 1.2 }); }
  }
  // ---------- the Bean Mine ----------
  buildMine() {
    this.put(P.archSign('BEAN MINE ⛏️', 5.6, '#f0e4c8', '#5a3a1a', '#6a4a2a'), -8, -36.2, {}); for (const s of [-1, 1]) this.circle(-8 + s * 2.8, -36.2, 0.3);
    this.put(P.caveMouth(), CAVE.x, CAVE.z - 1.5, {});
    for (const [x, z, r] of [[-11, -74.8, 4.6], [-15.8, -73.4, 2.6], [-6.2, -73.6, 2.8], [-18.4, -72.6, 2.0], [-3.6, -72.8, 2.0]]) this.circle(x, z, r);
    this.put(P.rails(10), CAVE.x, CAVE.z + 9.5, { shadow: false });
    this.put(P.mineCart(), CAVE.x, CAVE.z + 6.5, { w: 1.2, d: 1.6 });
    for (const [x, z, ry] of [[-14.5, -64.5, 0.3], [-15.4, -63.4, 0.9], [-5.6, -40.5, 0.2], [2.5, -57, 0.6]]) this.put(P.crate(), x, z, { w: 0.9, d: 0.9, ry });
    for (const [x, z] of [[-5.2, -44], [-12.6, -52], [-7.6, -62], [-14.6, -68]]) this.lamp(x, z);
    const s = P.signBoard('DEEPER = RARER!', 2.4, 0.5, '#f0e4c8', '#5a3a1a'), sg = new THREE.Group(); sg.add(s); s.position.y = 1.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.6, 6), T('#6a4a2a')); pole.position.y = 0.8; sg.add(pole);
    this.put(sg, -5.2, -50.5, { r: 0.2 });
  }
  lamp(x, z) {
    const l = this.put(P.lampPost(), x, z, { r: 0.22 });
    this.lights.push(new THREE.Vector3(x, this.groundY(x, z) + 2.55, z));
    return l;
  }

  // ---------- the village ----------
  buildVillage() {
    const B = (o, x, z, id, door, label) => { const h = this.put(P.house(o), x, z, { w: o.w + 0.2, d: o.d + 0.2, fade: o.h + 2 }); if (id) this.interact({ id, x: door[0], z: door[1], r: 1.6, label, icon: '🛒', shop: id }); return h; };
    B({ w: 9, d: 7, h: 3.6, wall: '#d9543a', roof: '#7a3a2a', trim: '#ffffff', roofH: 2.6, door: '#7a3a2a', barn: true, doorW: 2.2, windows: 2, sign: 'SEED BARN', signBg: '#fff7e0', signFg: '#2f6f3a' }, 60, -16, 'seeds', SPOTS.barnDoor, 'Seed Barn');
    B({ w: 9, d: 7, h: 3.4, wall: '#fff0d2', roof: '#3f9a5a', awning: '#3f9a5a', windows: 2, sign: 'MUNGO\'S STORE', signBg: '#fff7e0', signFg: '#2f6f3a', flowerbox: true }, 75, -17, 'store', SPOTS.storeDoor, 'General Store');
    const lab = B({ w: 8, d: 7, h: 3.6, wall: '#e8eef4', roof: '#3a7bd5', windows: 2, sign: 'LAB', signBg: '#e8f6ff', signFg: '#1f5fae', base: '#8a96a8' }, 92, -16, 'lab', SPOTS.labDoor, 'Laboratory');
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#c9d3de')); dome.position.set(2.2, 4.4, -1.2); lab.add(dome);
    const tele = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 10), T('#5a6a7a')); tele.position.set(2.6, 5.3, -1.0); tele.rotation.z = -0.7; lab.add(tele);
    for (let i = 0; i < 3; i++) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.7, 8), T(['#5cf08a', '#ff5ab0', '#5ad1ff'][i], { emissive: ['#2a8a4a', '#8a2a60', '#2a6a8a'][i], ei: 0.6 })); tb.position.set(-3 + i * 0.5, 0.35, 3.8); lab.add(tb); }
    B({ w: 9, d: 7, h: 3.3, wall: '#ffe08a', roof: '#e8743a', awning: '#e8743a', windows: 2, sign: 'CAFÉ FAVA', signBg: '#fff7e0', signFg: '#c4362a', flowerbox: true }, 62, 14, 'cafe', SPOTS.cafeDoor, 'Café');
    for (const x of [57.5, 66.5]) { const tb = new THREE.Group(); tb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 14), T('#ffffff'))); tb.children[0].position.y = 0.8; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), T('#3a4250')); leg.position.y = 0.4; tb.add(leg); const um = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.6, 8), T('#e8743a')); um.position.y = 2.3; tb.add(um); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 4), T('#ddd')); pole.position.y = 1.5; tb.add(pole); this.put(tb, x, 21.8, { r: 0.75 }); }
    B({ w: 7, d: 6, h: 3.0, wall: '#b98a5a', roof: '#5a7a3a', windows: 1, doorX: -1.4, sign: 'EXPLORER', signBg: '#f0e4c8', signFg: '#5a3a1a' }, 78, 14, 'explore', SPOTS.hutDoor, 'Explorer\'s Hut');
    B({ w: 9, d: 7, h: 3.8, wall: '#ffc0dd', roof: '#9b5ad8', trim: '#ffe08a', roofTrim: '#ffcc33', windows: 2, sign: 'BOUTIQUE', signBg: '#fff0f8', signFg: '#9b3ad8', base: '#c9a0b8' }, 95, 14, 'boutique', SPOTS.boutiqueDoor, 'Boutique');
    // square: fountain, request board, benches, lamps, flower beds
    this.put(P.fountain(), 76, -1, { r: 3.3 });
    this.put(P.requestBoard(), 68, -3.4, { w: 2.6, d: 0.4 });
    this.interact({ id: 'board', x: SPOTS.board[0], z: SPOTS.board[1], r: 1.7, label: 'Request Board', icon: '📋' });
    this.put(P.bench(), 70, 5.4, { w: 2.2, d: 0.7, ry: Math.PI }); this.put(P.bench(), 82, 5.4, { w: 2.2, d: 0.7, ry: Math.PI });
    for (const [x, z] of [[54, -9], [66, -9], [86, -9], [100, -9], [54, 6], [86, 6], [100, 6], [70.5, 22.5], [100, 22.5], [44.5, 3.2], [35.5, 3.2]]) this.lamp(x, z);
    this.put(P.hammock(), 103, -1.8, {});
    const s = P.signBoard('BEANBURY', 2.6, 0.7, '#fff0c8', '#2f6f3a'); const sg = new THREE.Group(); sg.add(s); s.position.y = 1.8; for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), T('#8a5530')); p.position.set(k * 1.1, 1.1, -0.05); sg.add(p); } this.put(sg, 51.5, -4.2, { w: 2.6, d: 0.3 });
    for (const [x, z] of [[58, 4], [94, 4], [62, -9.3], [88, -9.3]]) { const bed = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(3, 0.35, 1.2), T('#a8643a')); b.position.y = 0.17; bed.add(b); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), T(['#ff6fa8', '#ffd23a', '#ffffff', '#b98cff', '#ff8a3a', '#ff4a5a'][i])); f.position.set(-1.2 + i * 0.48, 0.5, (i % 2) * 0.3 - 0.15); bed.add(f); } this.put(bed, x, z, { w: 3, d: 1.2 }); }
  }

  // ---------- regions ----------
  buildRegions() {
    for (const [reg, st] of Object.entries(STALLS)) {
      this.put(P.stall(st.col), st.x, st.z, { w: 2.7, d: 1.3 });
      this.interact({ id: 'stall_' + reg, x: st.x, z: st.z + 1.6, r: 1.8, label: st.name + '\'s Stall', icon: '🌟', stall: reg, region: reg });
    }
    // windmill in Pumpkin Hills
    const wm = new THREE.Group(); const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 6, 8), T('#f4ead2')); tw.position.y = 3; wm.add(tw);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.6, 8), T('#c94a3a')); rf.position.y = 6.8; wm.add(rf);
    const blades = new THREE.Group(); blades.position.set(0, 5.6, 1.5); wm.add(blades); this.blades = blades;
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2, 0.08), T('#fff4dc')); b.position.y = 1.6; const h = new THREE.Group(); h.rotation.z = i * Math.PI / 2; h.add(b); blades.add(h); }
    this.put(wm, -16, 72, { r: 1.8 });
    // rainbow arch
    const arch = new THREE.Group(); ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5ce07a', '#4dc3ff', '#9b6bff'].forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.55, 0.28, 8, 40, Math.PI), T(c, { emissive: c, ei: 0.15 })); arch.add(t); });
    this.put(arch, 86, 78, { y: 0, shadow: false });
    // crystal formations and a frozen pond feel
    for (const [x, z, s] of [[95, -80, 2.2], [62, -84, 1.6], [100, -50, 1.4], [58, -64, 1.8]]) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1), T('#bfe8ff', { emissive: '#5ab0ff', ei: 0.25 })); c.scale.set(s * 0.8, s * 2.2, s * 0.8); c.position.y = s * 1.6; const g = new THREE.Group(); g.add(c); this.put(g, x, z, { r: s * 0.9 }); }
    // the Ancient Bean's giant tree in the woods
    const at = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 9, 10), T('#6a5a7a')); trunk.position.y = 4.5; at.add(trunk);
    for (const [x, y, z, r] of [[0, 10, 0, 5], [3.5, 8.5, 1, 3.5], [-3.6, 8.8, -0.5, 3.6], [0.5, 12.5, -1, 3.2]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), T('#3fbfa8', { emissive: '#1a6a5a', ei: 0.3 })); b.position.set(x, y, z); at.add(b); }
    this.put(at, ANCIENT.x, ANCIENT.z - 4, { r: 2.4 });
    // gate signs for the regions
  }

  buildGates() {
    for (const c of CORRIDORS) {
      const g = c.gate, kind = g.kind || 'gate', m = P.gateModel(kind);
      m.position.set(g.x, this.groundY(g.x, g.z), g.z); m.rotation.y = g.axis === 'x' ? Math.PI / 2 : 0;
      if (kind === 'bridge') m.position.y = 0.05;
      m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.root.add(m);
      if (kind !== 'bridge') { for (const s of [-1, 1]) this.circle(g.axis === 'x' ? g.x : g.x + s * 3.4, g.axis === 'x' ? g.z + s * 3.4 : g.z, 0.6); }
      const R = REGIONS[c.to];
      const sg = P.signBoard(R.name.toUpperCase(), 3, 0.55); sg.position.set(0, 3.2, 0.5);
      if (kind !== 'bridge') m.add(sg);
      // which side of the gate is "home": the label stands on the near side
      const nx = g.axis === 'x' ? (c.to === 'mushroom' || c.to === 'woods' ? 1 : -1) * 2.2 : 0, nz = g.axis === 'z' ? ((c.to === 'meadow' || c.to === 'crystal') ? 2.2 : -2.2) : 0;
      this.gates[c.to] = { c, m, open: false, k: 0 };
      this.interact({ id: 'gate_' + c.to, x: g.x + nx, z: g.z + nz, r: 2.4, label: R.name, icon: '🚪', gate: c.to });
      this.setGate(c.to, this.gateOpen(c.to), true);
    }
  }
  setGate(region, open, instant) {
    const G = this.gates[region]; if (!G) return;
    G.open = open; if (instant) G.k = open ? 1 : 0;
    this.applyGate(G);
  }
  applyGate(G) {
    const m = G.m, k = G.k;
    if (m.userData.deck) {
      // the bridge: planks drop into place one by one
      m.userData.deck.children.forEach((p, i) => { const t = clamp(k * 8 - i, 0, 1); p.visible = i === 0 || i === 6 || t > 0; p.position.y = 0.27 + (1 - t) * 3; });
    } else {
      for (const d of m.userData.doors) d.rotation.y = d.userData.s * k * 1.7;
      m.userData.lock.visible = k < 0.5;
    }
  }

  // ---------- scenery scatter ----------
  scatter() {
    const R = rng(1234), kinds = {}, push = (kind, x, z, s, ry, col) => { (kinds[kind] = kinds[kind] || []).push({ x, z, s, ry, col }); };
    const forestKind = (reg, r) => ({ farm: r < 0.6 ? 'round' : 'pine', city: r < 0.7 ? 'round' : 'fruit', mine: r < 0.55 ? 'rock' : 'pine', forest: r < 0.5 ? 'pine' : r < 0.85 ? 'round' : 'autumn', village: r < 0.7 ? 'round' : 'fruit', meadow: r < 0.55 ? 'round' : 'pine', mushroom: r < 0.55 ? 'mushroomTree' : 'pine', pumpkin: 'autumn', crystal: r < 0.75 ? 'snowPine' : 'crystalTree', rainbow: 'candy', woods: r < 0.7 ? 'magic' : 'pine' })[reg];
    // forests around every area (outside where you can walk)
    for (let x = -82; x < 132; x += 3.4) for (let z = -110; z < 102; z += 3.4) {
      const jx = x + (R() - 0.5) * 3, jz = z + (R() - 0.5) * 3, e = edgeDist(jx, jz);
      if (e < 1.2 || e > 40) continue;
      const reg = regionAt(jx, jz);
      if (R() < 0.12) { push(R() < 0.5 ? 'bush' : 'rock', jx, jz, 0.8 + R() * 0.6, R() * 6); continue; }
      const fk = forestKind(reg, R());
      push(fk, jx, jz, fk === 'rock' ? 1.6 + R() * 2.2 : 0.85 + R() * 0.6, R() * 6);
    }
    // inside the areas: trees with colliders, bushes, flowers, grass
    const free = (x, z, pad = 1.5) => {
      if (!this.walkable(x, z) || pathDist(x, z) < pad) return false;
      if (sd(PLAZA, x, z) < pad) return false;
      if (x > -12 && x < 26 && z > -11 && z < 12) return false;          // the field and its paths
      for (const m of MINE_SPOTS) if (Math.hypot(x - m.x, z - m.z) < 2.2) return false;
      for (const m of FOREST_SPOTS) if (Math.hypot(x - m.x, z - m.z) < 2.4) return false;
      if (Math.hypot(x - CAVE.x, z - CAVE.z) < 10 || (Math.abs(x - CAVE.x) < 2.5 && z < -60)) return false;
      if (ell(POND, x, z) < 1.6 || ell(LAKE, x, z) < 1.6) return false;
      for (const s of Object.values(STALLS)) if (Math.abs(x - s.x) < 4 && Math.abs(z - s.z) < 4) return false;
      if (Math.hypot(x - ANCIENT.x, z - ANCIENT.z) < 9) return false;
      for (const c of this.colliders) { if (c.x0 !== undefined && x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad) return false; if (c.r && Math.hypot(x - c.x, z - c.z) < c.r + pad) return false; }
      return true;
    };
    const inner = { farm: [['round', 6], ['fruit', 4], ['bush', 8], ['rock', 3]], city: [['round', 9], ['fruit', 5], ['bush', 14]], mine: [['rock', 16], ['pine', 4], ['stump', 3]], forest: [['bush', 16], ['stump', 8], ['rock', 4]], village: [['round', 10], ['fruit', 4], ['bush', 10]], meadow: [['round', 10], ['bush', 12], ['rock', 5], ['stump', 3]],
      mushroom: [['mushroomTree', 22], ['glowShroom', 30], ['stump', 6], ['pine', 6]], pumpkin: [['autumn', 14], ['pumpkin', 40], ['hay', 12], ['rock', 4]],
      crystal: [['snowPine', 16], ['crystalTree', 10], ['crystal', 26], ['rock', 8]], rainbow: [['candy', 22], ['bush', 10], ['rock', 3]], woods: [['magic', 26], ['glowShroom', 18], ['stump', 6], ['pine', 6]] };
    this.treeCols = [];
    for (const [reg, list] of Object.entries(inner)) {
      const A = AREAS[reg]; if (!A) continue;
      for (const [kind, n] of list) for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
        const x = lerp(A.x0 + 2, A.x1 - 2, R()), z = lerp(A.z0 + 2, A.z1 - 2, R());
        const big = !['bush', 'rock', 'crystal', 'pumpkin', 'stump', 'glowShroom'].includes(kind);
        if (!free(x, z, big ? 3 : 1.8)) continue;
        const s = 0.8 + R() * 0.5; push(kind, x, z, s, R() * 6); i++;
        this.circle(x, z, (kind === 'mushroomTree' ? 0.7 : big ? 0.5 : kind === 'hay' ? 0.9 : kind === 'pumpkin' ? 0.55 : 0.45) * s);
      }
    }
    // flowers and grass tufts (no colliders, never outlined)
    const flowerCols = { forest: ['#ffffff', '#ffd23a', '#ff8ac8', '#b98cff'], city: ['#ff6fa8', '#ffd23a', '#ffffff', '#b98cff'], mine: ['#ffffff', '#ffd23a'], farm: ['#ffffff', '#ffd23a', '#ff8ac8'], village: ['#ff6fa8', '#ffd23a', '#ffffff'], meadow: ['#ff6fa8', '#ffd23a', '#ffffff', '#b98cff', '#ff8a3a', '#7ad8ff'], mushroom: ['#9fe8ff', '#ffffff'], pumpkin: ['#ffd23a', '#ff8a3a'], crystal: ['#cfe0ff', '#ffffff'], rainbow: ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5ce07a', '#4dc3ff', '#9b6bff'], woods: ['#7a6aff', '#5ad8c0', '#ffffff'] };
    const flowerN = { forest: 120, city: 80, mine: 12, farm: 90, village: 70, meadow: 700, mushroom: 60, pumpkin: 120, crystal: 40, rainbow: 600, woods: 160 };
    const grassN = { forest: 450, city: 300, mine: 90, farm: 500, village: 300, meadow: 700, mushroom: 300, pumpkin: 500, crystal: 0, rainbow: 500, woods: 400 };
    for (const reg in AREAS) {
      const A = AREAS[reg];
      for (let i = 0, t = 0; i < flowerN[reg] && t < flowerN[reg] * 4; t++) { const x = lerp(A.x0, A.x1, R()), z = lerp(A.z0, A.z1, R()); if (!free(x, z, 0.4)) continue; push('flower', x, z, 0.8 + R() * 0.7, R() * 6, flowerCols[reg][(R() * flowerCols[reg].length) | 0]); i++; }
      for (let i = 0, t = 0; i < grassN[reg] && t < grassN[reg] * 3; t++) { const x = lerp(A.x0, A.x1, R()), z = lerp(A.z0, A.z1, R()); if (!this.walkable(x, z) || pathDist(x, z) < 0.3 || sd(PLAZA, x, z) < 0.3 || (x > -11 && x < 15 && z > -9 && z < 8)) continue; push('grass', x, z, 0.7 + R() * 0.8, R() * 6, reg === 'mine' ? '#a8a86a' : reg === 'pumpkin' ? '#c9c45a' : reg === 'woods' ? '#5ad8a0' : reg === 'mushroom' ? '#6aa860' : null); i++; }
    }
    for (let i = 0; i < 30; i++) { const a = R() * 6.28, r = 1.3 + R() * 0.8, x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r; if (free(x, z, 0.3)) push('mushroom', x, z, 0.9 + R() * 0.6, R() * 6); }
    for (let i = 0; i < 50; i++) { const A = AREAS.forest, x = lerp(A.x0, A.x1, R()), z = lerp(A.z0, A.z1, R()); if (free(x, z, 0.5)) push('mushroom', x, z, 0.9 + R() * 0.7, R() * 6); }
    if (AREAS.mushroom) for (let i = 0; i < 40; i++) { const A = AREAS.mushroom, x = lerp(A.x0, A.x1, R()), z = lerp(A.z0, A.z1, R()); if (free(x, z, 0.3)) push('mushroom', x, z, 1 + R() * 0.8, R() * 6); }
    // build chunked instanced meshes
    const geos = {}, mats = {};
    const sway = this.uTime;
    const mkMat = (kind) => {
      const glow = kind === 'glowShroom' || kind === 'crystal' || kind === 'crystalTree';
      const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap });
      if (glow) { m.emissive = new THREE.Color('#2a7aa8'); m.emissiveIntensity = 0.5; }
      const swayK = kind === 'grass' ? 0.12 : kind === 'flower' ? 0.06 : ['round', 'pine', 'fruit', 'autumn', 'candy', 'magic', 'snowPine'].includes(kind) ? 0.05 : 0;
      if (swayK) m.onBeforeCompile = sh => {
        sh.uniforms.uTime = sway;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          float hk = max(0., position.y - ${kind === 'grass' || kind === 'flower' ? '0.0' : '1.6'});
          transformed.x += sin(uTime * 1.7 + ph) * ${swayK} * hk; transformed.z += cos(uTime * 1.3 + ph) * ${swayK * 0.6} * hk;
          #endif`);
      };
      return m;
    };
    const dummy = new THREE.Object3D(), CH = 48; this.chunks = [];
    for (const [kind, list] of Object.entries(kinds)) {
      const geo = kind === 'grass' ? P.grassGeo() : kind === 'flower' ? P.flowerGeo() : kind === 'mushroom' ? P.mushroomGeo() : P.treeGeo(kind);
      const mat = mkMat(kind), chunks = new Map();
      for (const it of list) { const k = Math.floor(it.x / CH) + ',' + Math.floor(it.z / CH); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(it); }
      for (const items of chunks.values()) {
        const im = new THREE.InstancedMesh(geo, mat, items.length);
        items.forEach((it, i) => {
          dummy.position.set(it.x, height(it.x, it.z) - 0.05, it.z); dummy.rotation.set(0, it.ry, 0); dummy.scale.setScalar(it.s); dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
          if (it.col || kind === 'flower' || kind === 'grass') im.setColorAt(i, new THREE.Color(it.col || '#ffffff'));
        });
        im.computeBoundingSphere();
        const small = kind === 'grass' || kind === 'flower' || kind === 'mushroom';
        im.castShadow = !small; im.receiveShadow = true;
        if (kind === 'grass') fxLayer(im);
        this.root.add(im);
        let cx = 0, cz = 0; for (const it of items) { cx += it.x; cz += it.z; } cx /= items.length; cz /= items.length;
        let r = 0; for (const it of items) r = Math.max(r, Math.hypot(it.x - cx, it.z - cz));
        this.chunks.push({ im, kind, x: cx, z: cz, r: r + 6, total: items.length, small });
      }
    }
  }

  // ---------- forage: things to pick up in the wild, back every morning ----------
  buildForage() {
    const R = rng(777), FORAGE_MODEL = {
      wildflower: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), T(['#ffd23a', '#ff6fa8', '#ffffff'][i])); f.position.set((i - 1) * 0.15, 0.35, (i % 2) * 0.1); g.add(f); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 4), T('#4f9e3a')); s.position.set((i - 1) * 0.15, 0.17, (i % 2) * 0.1); g.add(s); } return g; },
      honey: () => { const g = new THREE.Group(); const j = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.3, 10), T('#ffb21a', { emissive: '#7a4a00', ei: 0.3 })); j.position.y = 0.15; g.add(j); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10), T('#c98a52')); l.position.y = 0.32; g.add(l); return g; },
      mushroom: () => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.25, 6), T('#f6ecdc')); s.position.y = 0.12; g.add(s); const c = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), T('#c94a3a')); c.position.y = 0.22; c.scale.y = 0.8; g.add(c); return g; },
      coffee_bean: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), T('#3f8a3a')); b.position.y = 0.35; g.add(b); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), T('#c4362a')); c.position.set(Math.sin(i) * 0.35, 0.35 + Math.cos(i * 2) * 0.2, Math.cos(i) * 0.35); g.add(c); } return g; },
      wild_pumpkin: () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), T('#ff8a1a')); p.scale.set(1.15, 0.85, 1.15); p.position.y = 0.25; g.add(p); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.15, 5), T('#5a7a2a')); s.position.y = 0.55; g.add(s); return g; },
      crystal_shard: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), T('#9fe8ff', { emissive: '#3a9aff', ei: 0.5 })); c.scale.y = 1.8; c.position.y = 0.4; g.add(c); return g; },
      snowflake: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), T('#e8f6ff', { emissive: '#8ac8ff', ei: 0.4 })); b.rotation.z = i * Math.PI / 3; b.position.y = 0.45; g.add(b); } return g; },
      rainbow_petal: () => { const g = new THREE.Group(); ['#ff4d6d', '#ffe14d', '#4dc3ff'].forEach((c, i) => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), T(c, { emissive: c, ei: 0.25 })); p.scale.set(1, 0.4, 1.6); p.position.set((i - 1) * 0.18, 0.2 + i * 0.04, 0); p.rotation.y = i; g.add(p); }); return g; },
      magic_acorn: () => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), T('#c98a52', { emissive: '#5ad8c0', ei: 0.35 })); a.scale.y = 1.25; a.position.y = 0.22; g.add(a); const c = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), T('#6a4a2a')); c.position.y = 0.32; g.add(c); return g; }
    };
    for (const [reg, Rg] of Object.entries(REGIONS)) {
      if (!Rg.forage) continue;
      const A = AREAS[reg];
      for (let i = 0, t = 0; i < 14 && t < 400; t++) {
        const x = lerp(A.x0 + 4, A.x1 - 4, R()), z = lerp(A.z0 + 4, A.z1 - 4, R());
        if (!this.walkable(x, z) || pathDist(x, z) < 0.5) continue;
        let ok = true; for (const c of this.colliders) if (c.r && Math.hypot(x - c.x, z - c.z) < c.r + 1) { ok = false; break; }
        if (!ok) continue;
        const item = Rg.forage[i % Rg.forage.length], mesh = FORAGE_MODEL[item]();
        mesh.position.set(x, height(x, z), z); mesh.traverse(m => { if (m.isMesh) m.castShadow = true; });
        this.root.add(mesh);
        this.forage.push({ id: reg + i, reg, x, z, item, mesh, taken: false });
        i++;
      }
    }
  }
  setForage(takenIds) { for (const f of this.forage) { f.taken = !!takenIds[f.id]; f.mesh.visible = !f.taken; } }

  rename(name) {
    const b = this.signObj.userData.board;
    b.material.map = P.signTex(name.toUpperCase(), '#fff0c8', '#2f6f3a', 256, Math.round(256 * 1.1 / 3.6)); b.material.needsUpdate = true;
  }

  // graphics mode: how much grass and how many flowers, and how far to draw
  setDetail(cfg) {
    this.gfx = cfg;
    for (const c of this.chunks) {
      const k = c.kind === 'grass' ? cfg.grass : c.kind === 'flower' ? cfg.flowers : c.kind === 'mushroom' ? Math.max(0.5, cfg.flowers) : 1;
      c.im.count = Math.max(1, Math.round(c.total * k));
    }
    this.drawT = 0;
  }
  updateDraw(dt, x, z) {
    if (!this.gfx) return;
    this.drawT -= dt; if (this.drawT > 0) return; this.drawT = 0.3;
    for (const c of this.chunks) { const d = Math.hypot(c.x - x, c.z - z) - c.r; c.im.visible = d < (c.small ? this.gfx.detail : this.gfx.draw); }
  }

  // things that hide the player (roofs) fade when the player walks behind them
  fadeFor(px, pz) {
    for (const f of this.fadeables) {
      const behind = px > f.x - f.w / 2 - 0.5 && px < f.x + f.w / 2 + 0.5 && pz < f.z + f.d / 2 - 0.2 && pz > f.z - f.d / 2 - f.h;
      const want = behind ? 0.35 : 1;
      if (f.k === undefined) { f.k = 1; f.mats = []; f.obj.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; f.mats.push(m.material); } }); }
      if (Math.abs(f.k - want) > 0.01) { f.k += (want - f.k) * 0.15; for (const m of f.mats) { m.opacity = f.k; m.depthWrite = f.k > 0.95; } }
    }
  }

  update(dt, night) {
    this.uTime.value += dt;
    this.waterTex.offset.x = (this.waterTex.offset.x + dt * 0.02) % 1; this.waterTex.offset.y = Math.sin(this.uTime.value * 0.4) * 0.03;
    if (this.blades) this.blades.rotation.z += dt * 0.6;
    if (this.flag) this.flag.rotation.y = Math.sin(this.uTime.value * 2.2) * 0.35;
    // a new house pops up after an upgrade; the mailbox flag is up when you can afford the next one
    if (this.house && this.housePop < 1) {
      const k = this.housePop = Math.min(1, this.housePop + dt * 1.4), b = Math.sin(k * Math.PI) * 0.12;
      this.house.scale.set(0.7 + 0.3 * k + b, 0.25 + 0.75 * k + b * 1.5, 0.7 + 0.3 * k + b);
    }
    if (this.mailFlag) this.mailFlag.rotation.z += ((this.flagUp ? 0 : -1.45) - this.mailFlag.rotation.z) * Math.min(1, dt * 6);
    if (this.coals) this.coals.material.emissiveIntensity = 1.0 + Math.sin(this.uTime.value * 9) * 0.2 + Math.sin(this.uTime.value * 23) * 0.12;
    for (const G of Object.values(this.gates)) {
      const want = G.open ? 1 : 0;
      if (G.k !== want) { G.k = clamp(G.k + (want > G.k ? dt : -dt) * 0.6, 0, 1); this.applyGate(G); }
    }
    P.WINDOW.emissiveIntensity = night * 1.1;
    for (const f of this.forage) if (!f.taken) f.mesh.rotation.y += dt * 0.6;
  }
}
