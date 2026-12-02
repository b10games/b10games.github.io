// The field: a grid of plots. Each plot can be tilled, planted, watered and fertilized; wet plots grow
// through 5 visible stages; ready crops sparkle and bob; harvests pop out with a chance of a rare crop.
import { THREE, T, clamp, rand, tint, place, merge, fxLayer } from './engine.js';
import { T as TILE, CROPS, FIELD_SIZES, MOIST_TIME, BUILDS } from './data.js';
import { FIELD0 } from './world.js';
import { getCropGeo } from './crops.js';

const MAXN = 16 * 10;
const CROP_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap });
const GLOW_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color('#6ab8ff'), emissiveIntensity: 0.2 });
const GOLD_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color('#6a4a00'), emissiveIntensity: 0.35 });
const DRY = new THREE.Color('#a8774a'), WET = new THREE.Color('#5d3c24'), FERT = new THREE.Color('#7a5a3a'), SUPER = new THREE.Color('#6a4a62');

export const key = (i, j) => i + ',' + j;
export const gridAt = (x, z) => ({ i: Math.floor((x - FIELD0.x) / TILE), j: Math.floor((z - FIELD0.z) / TILE) });
export const tileCenter = (i, j) => ({ x: FIELD0.x + (i + 0.5) * TILE, z: FIELD0.z + (j + 0.5) * TILE });

export class Farm {
  constructor(scene, S, fx) {
    this.scene = scene; this.S = S; this.fx = fx; this.vis = new Map(); this.t = 0; this.sprinkT = 0;
    this.group = new THREE.Group(); scene.add(this.group);
    // tilled soil: one instanced mesh
    const parts = [tint(new THREE.BoxGeometry(1.38, 0.12, 1.38).translate(0, 0.04, 0), '#ffffff')];
    for (let k = -1; k <= 1; k++) parts.push(tint(place(new THREE.CapsuleGeometry(0.09, 1.05, 3, 6), 0, 0.1, k * 0.42, 0, 0, Math.PI / 2, 1, 1, 0.7), '#d8d0c8'));
    this.soil = new THREE.InstancedMesh(merge(parts), new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap }), MAXN);
    this.soil.receiveShadow = true; this.soil.count = 0; this.soil.frustumCulled = false; this.group.add(this.soil);
    for (let i = 0; i < MAXN; i++) this.soil.setColorAt(i, DRY);
    // target squares
    const sq = new THREE.Shape(); sq.moveTo(-0.72, -0.72); sq.lineTo(0.72, -0.72); sq.lineTo(0.72, 0.72); sq.lineTo(-0.72, 0.72); sq.closePath();
    const hole = new THREE.Path(); hole.moveTo(-0.6, -0.6); hole.lineTo(-0.6, 0.6); hole.lineTo(0.6, 0.6); hole.lineTo(0.6, -0.6); hole.closePath(); sq.holes.push(hole);
    const sqGeo = new THREE.ShapeGeometry(sq); sqGeo.rotateX(-Math.PI / 2);
    this.tMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
    this.targets = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(sqGeo, this.tMat); m.visible = false; m.renderOrder = 3; fxLayer(m); this.group.add(m); this.targets.push(m); }
    this.buildZone();
    this.rebuildSoil();
  }
  get size() { return FIELD_SIZES[this.S.fieldLvl || 0]; }
  inField(i, j) { const [w, h] = this.size; return i >= 0 && j >= 0 && i < w && j < h; }
  plot(i, j) { return this.S.plots[key(i, j)]; }
  blockedBy(i, j) { return this.S.builds.find(b => BUILDS[b.type].field && b.i === i && b.j === j); }

  // the field zone: soft soil inside a little wooden frame
  buildZone() {
    if (this.zone) this.zone.removeFromParent();
    const [w, h] = this.size, g = new THREE.Group(), W = w * TILE, H = h * TILE, cx = FIELD0.x + W / 2, cz = FIELD0.z + H / 2;
    const tex = document.createElement('canvas'); tex.width = 64; tex.height = 64; const c = tex.getContext('2d');
    c.fillStyle = '#b7955e'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#a7854f'; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % 64, (i * 53) % 64, 3, 2);
    c.fillStyle = 'rgba(120,170,80,.35)'; for (let i = 0; i < 18; i++) c.fillRect((i * 29) % 64, (i * 41) % 64, 2, 4);
    const t = new THREE.CanvasTexture(tex); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    const base = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshToonMaterial({ map: t, gradientMap: T('#fff').gradientMap }));
    base.rotation.x = -Math.PI / 2; base.position.set(cx, 0.015, cz); base.receiveShadow = true; g.add(base);
    const wood = T('#b07a45');
    for (const [x, z, sx, sz] of [[cx, FIELD0.z - 0.08, W + 0.32, 0.16], [cx, FIELD0.z + H + 0.08, W + 0.32, 0.16], [FIELD0.x - 0.08, cz, 0.16, H], [FIELD0.x + W + 0.08, cz, 0.16, H]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.16, sz), wood); b.position.set(x, 0.08, z); b.receiveShadow = true; g.add(b);
    }
    this.zone = g; this.group.add(g);
  }

  rebuildSoil() {
    let n = 0; const m = new THREE.Matrix4();
    this.soilIdx = new Map();
    for (const [k, p] of Object.entries(this.S.plots)) {
      if (!p.t) continue;
      const [i, j] = k.split(',').map(Number), c = tileCenter(i, j);
      m.makeTranslation(c.x, 0, c.z); this.soil.setMatrixAt(n, m); this.soilIdx.set(k, n); n++;
    }
    this.soil.count = n; this.soil.instanceMatrix.needsUpdate = true;
    this.colorSoil();
  }
  colorSoil() {
    for (const [k, n] of this.soilIdx) {
      const p = this.S.plots[k], c = new THREE.Color().copy(p.f === 2 ? SUPER : p.f === 1 ? FERT : DRY);
      if (p.m > 0) c.lerp(WET, clamp(p.m / 30, 0.35, 1));
      this.soil.setColorAt(n, c);
    }
    if (this.soil.instanceColor) this.soil.instanceColor.needsUpdate = true;
  }

  // tiles a tool covers: area 1 = one, 2 = a row of 3 across the facing direction, 3 = 3x3
  area(i, j, a, dir) {
    if (a <= 1) return [[i, j]];
    if (a === 2) return Math.abs(dir.x) > Math.abs(dir.z) ? [[i, j - 1], [i, j], [i, j + 1]] : [[i - 1, j], [i, j], [i + 1, j]];
    const r = []; for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) r.push([i + x, j + z]); return r;
  }
  stageOf(p) { if (!p || !p.c) return -1; const C = CROPS[p.c]; return p.g >= C.grow ? 4 : Math.min(3, Math.floor(p.g / C.grow * 4)); }
  ready(p) { return p && p.c && p.g >= CROPS[p.c].grow; }

  // ---------- actions (return true when something happened) ----------
  till(i, j) {
    if (!this.inField(i, j) || this.blockedBy(i, j)) return false;
    const k = key(i, j); if (this.S.plots[k]?.t) return false;
    this.S.plots[k] = { t: 1, m: 0, c: null, g: 0, f: 0 };
    this.rebuildSoil();
    const c = tileCenter(i, j); this.fx.burst('soil', c.x, 0, c.z, 10); this.fx.burst('dust', c.x, 0, c.z, 5);
    return true;
  }
  plant(i, j, crop) {
    const p = this.plot(i, j); if (!p || !p.t || p.c) return false;
    p.c = crop; p.g = 0; p.h = 0;
    const c = tileCenter(i, j); this.fx.burst('soil', c.x, 0, c.z, 4); this.fx.burst('leaf', c.x, 0, c.z, 3);
    return true;
  }
  water(i, j) {
    const p = this.plot(i, j); if (!p || !p.t) return false;
    const was = p.m; p.m = MOIST_TIME;
    const c = tileCenter(i, j); this.fx.burst('water', c.x, 0.6, c.z, 10); this.fx.burst('splash', c.x, 0.1, c.z, 5);
    this.colorSoil();
    return was < MOIST_TIME - 5;
  }
  fertilize(i, j, level) {
    const p = this.plot(i, j); if (!p || !p.t || (p.f || 0) >= level) return false;
    p.f = level; const c = tileCenter(i, j); this.fx.burst('sparkle', c.x, 0.2, c.z, 8, { color: level === 2 ? '#d8a0ff' : '#ffe680' });
    this.colorSoil();
    return true;
  }
  // rareMul: luck from fertilizer, rainbows and the rainbow bean
  harvest(i, j, rareMul = 1) {
    const p = this.plot(i, j); if (!this.ready(p)) return null;
    const C = CROPS[p.c]; let id = p.c, n = 1 + (p.f === 2 ? 1 : 0) + (Math.random() < (p.f ? 0.25 : 0.1) ? 1 : 0);
    let rare = false;
    if (p.gold && C.rare) { id = C.rare; rare = true; n = 1; }
    else if (C.rare && Math.random() < 0.025 * rareMul * (p.f === 2 ? 5 : p.f === 1 ? 3 : 1)) { id = C.rare; rare = true; n = 1; }
    if (C.giant || C.rarity) n = 1;
    p.h = (p.h || 0) + 1; p.gold = false;
    if (C.regrow) { p.g = C.grow - C.regrow; }
    else { p.c = null; p.g = 0; p.f = 0; }
    const c = tileCenter(i, j);
    this.fx.burst('leaf', c.x, 0.2, c.z, 7, { color: C.leaf }); this.fx.burst('sparkle', c.x, 0.4, c.z, rare ? 18 : 6, { color: rare ? '#ff9ae0' : '#ffe680' });
    this.colorSoil();
    return { id, n, rare, crop: C };
  }
  // a crow bean or a mole bean nibbles a crop: it loses some growth
  nibble(i, j, k = 0.35) { const p = this.plot(i, j); if (!p || !p.c) return false; p.g = Math.max(0, p.g - CROPS[p.c].grow * k); return true; }
  zap(i, j) { const p = this.plot(i, j); if (!p || !p.c || !CROPS[p.c].rare) return false; p.gold = true; p.g = CROPS[p.c].grow; return true; }

  // ---------- target highlight ----------
  showTargets(tiles, kind) {
    const col = kind === 'bad' ? 0xff5a5a : kind === 'harvest' ? 0xffe14d : kind === 'build' ? 0x7dff8a : 0xffffff;
    this.tMat.color.setHex(col);
    this.targets.forEach((m, k) => {
      const t = tiles && tiles[k];
      m.visible = !!t && this.inField(t[0], t[1]);
      if (m.visible) { const c = tileCenter(t[0], t[1]); m.position.set(c.x, 0.2, c.z); }
    });
  }

  // ---------- growth + visuals ----------
  // ctx: { night, rain, moonBean, spirits:[{x,z}], sprinklers }
  update(dt, ctx) {
    this.t += dt;
    const S = this.S; let soilDirty = false;
    // sprinklers water their neighbours every 60 s
    this.sprinkT -= dt;
    if (this.sprinkT <= 0) { this.sprinkT = 60; this.runSprinklers(); soilDirty = true; }
    for (const [k, p] of Object.entries(S.plots)) {
      if (!p.t) continue;
      const wasWet = p.m > 0;
      if (ctx.rain) p.m = MOIST_TIME;
      if (p.c) {
        const C = CROPS[p.c];
        if (p.m > 0 && p.g < C.grow) {
          let r = p.f === 2 ? 1.8 : p.f === 1 ? 1.4 : 1;
          if (C.night && !ctx.night) r = 0;
          if (ctx.moonBean && ctx.night) r *= 1.2;
          if (ctx.spirits.length) { const c = tileCenter(...k.split(',').map(Number)); if (ctx.spirits.some(s => Math.hypot(s.x - c.x, s.z - c.z) < 7)) r *= 1.25; }
          p.g = Math.min(C.grow, p.g + dt * r);
        }
      }
      if (p.m > 0) { p.m = Math.max(0, p.m - dt); }
      if (wasWet !== p.m > 0 || (p.m > 0 && p.m < 30)) soilDirty = true;
    }
    if (soilDirty || Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.colorSoil();
    this.syncCrops(dt, ctx);
  }
  runSprinklers(fx = true) {
    for (const b of this.S.builds) {
      if (b.type !== 'sprinkler' && b.type !== 'super_sprinkler') continue;
      const R = b.type === 'super_sprinkler' ? [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] : [[0, -1], [-1, 0], [1, 0], [0, 1]];
      for (const [di, dj] of R) { const p = this.plot(b.i + di, b.j + dj); if (p && p.t) p.m = MOIST_TIME; }
      if (fx) { const c = tileCenter(b.i, b.j); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; this.fx.spawn({ x: c.x, y: 0.9, z: c.z, vx: Math.cos(a) * 2.2, vy: 2.5, vz: Math.sin(a) * 2.2, g: 9, life: 0.6, size: 0.25, color: '#59c7ff', frame: 2, rot: 0 }); } }
    }
  }
  syncCrops(dt, ctx) {
    const seen = new Set();
    for (const [k, p] of Object.entries(this.S.plots)) {
      if (!p.c) continue;
      seen.add(k);
      const st = this.stageOf(p), C = CROPS[p.c];
      let v = this.vis.get(k);
      if (!v || v.crop !== p.c || v.stage !== st) {
        const isNew = !v || v.crop !== p.c;
        if (!v) { v = { mesh: new THREE.Mesh(getCropGeo(p.c, st), C.glow ? GLOW_MAT : C.gold ? GOLD_MAT : CROP_MAT), pop: 0 }; v.mesh.castShadow = true; this.group.add(v.mesh); this.vis.set(k, v); const c = tileCenter(...k.split(',').map(Number)); v.mesh.position.set(c.x, 0.1, c.z); v.mesh.rotation.y = (Math.sin(c.x * 3.1 + c.z * 1.7) * 0.5); }
        else { v.mesh.geometry = getCropGeo(p.c, st); v.mesh.material = C.glow ? GLOW_MAT : C.gold ? GOLD_MAT : CROP_MAT; }
        if (!isNew && st > v.stage) { v.pop = 1; const c = v.mesh.position; this.fx.burst('leaf', c.x, 0.2, c.z, st === 4 ? 6 : 3, { color: C.leaf }); if (st === 4) this.fx.burst('sparkle', c.x, 0.5, c.z, 8); }
        v.crop = p.c; v.stage = st;
      }
      // grow inside a stage, pop when a stage is reached, bob when ready
      const C2 = C, within = st === 4 ? 1 : (p.g / C2.grow * 4) - st;
      v.pop = Math.max(0, v.pop - dt * 2.5);
      const popS = 1 + Math.sin(v.pop * Math.PI) * 0.35 * v.pop;
      const s = (st === 4 ? 1 : 0.78 + within * 0.22) * popS;
      const bob = st === 4 ? 1 + Math.sin(this.t * 4 + v.mesh.position.x) * 0.04 : 1;
      v.mesh.scale.set(s, s * bob, s);
      if (st === 4 && Math.random() < dt * 0.9) this.fx.burst('sparkle', v.mesh.position.x, 0.3, v.mesh.position.z, 1, { color: p.gold ? '#ffcc33' : '#fff3a8' });
      if (st < 4 && p.m <= 0 && Math.random() < dt * 0.35) this.fx.spawn({ x: v.mesh.position.x, y: 0.9, z: v.mesh.position.z, vy: 0.35, life: 1.3, size: 0.3, color: '#59c7ff', frame: 2, rot: 0, a: 0.85 });
    }
    for (const [k, v] of this.vis) if (!seen.has(k)) { v.mesh.removeFromParent(); this.vis.delete(k); }
    GLOW_MAT.emissiveIntensity = 0.15 + ctx.night * 1.1;
  }
  // grow everything as if `sec` seconds passed (offline growth)
  fastForward(sec, nightFrac = 0.3) {
    const covered = new Set();
    for (const b of this.S.builds) if (b.type === 'sprinkler' || b.type === 'super_sprinkler') for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) covered.add(key(b.i + di, b.j + dj));
    let grown = 0;
    for (const [k, p] of Object.entries(this.S.plots)) {
      if (!p.c) continue;
      const C = CROPS[p.c], wetT = covered.has(k) ? sec : Math.min(sec, p.m), r = (p.f === 2 ? 1.8 : p.f === 1 ? 1.4 : 1) * (C.night ? nightFrac : 1);
      const before = p.g; p.g = Math.min(C.grow, p.g + wetT * r); p.m = Math.max(0, p.m - sec);
      if (p.g >= C.grow && before < C.grow) grown++;
    }
    return grown;
  }
}
