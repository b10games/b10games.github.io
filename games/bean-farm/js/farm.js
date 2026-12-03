// The field: a grid of square plots. Every crop sits in the middle of one square (trees and the giant
// pumpkin need the 8 squares around them too). Crops grow through 5 visible stages, faster where a
// sprinkler waters them; ready crops sparkle and bob; when a crop gets ripe it rolls its rarity.
import { THREE, T, clamp, rand, tint, place, merge, fxLayer, LAYER_MASK } from './engine.js';
import { T as TILE, CROPS, FIELD_SIZES, BUILDS, TIERS, RARITY, SPRINKLERS, tierItem } from './data.js';
import { FIELD0 } from './world.js';
import { getCropGeo } from './crops.js';

const MAXN = 420;
export const PICK_LAYER = 3;   // seen by clicks (the raycaster), never drawn
const MASK_MATS = TIERS.map(t => new THREE.MeshBasicMaterial({ color: RARITY[t.id].col, fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
const CROP_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap });
const GLOW_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color('#6ab8ff'), emissiveIntensity: 0.2 });
const GLOWS = new Map();   // one glowing material per glow colour
const glowMat = col => GLOWS.get(col) || GLOWS.set(col, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color(col), emissiveIntensity: 0.3 })).get(col);
const matOf = C => C.glow ? glowMat(C.glow) : C.gold ? GOLD_MAT : CROP_MAT;
const GOLD_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color('#6a4a00'), emissiveIntensity: 0.35 });
const DRY = new THREE.Color('#8f6038'), WET = new THREE.Color('#5a3c2c');
const bigOf = c => CROPS[c]?.big ? 1 : 0;   // big = giant pumpkins and trees: they take a 3x3 block

export const key = (i, j) => i + ',' + j;
export const gridAt = (x, z) => ({ i: Math.floor((x - FIELD0.x) / TILE), j: Math.floor((z - FIELD0.z) / TILE) });
export const tileCenter = (i, j) => ({ x: FIELD0.x + (i + 0.5) * TILE, z: FIELD0.z + (j + 0.5) * TILE });

export class Farm {
  constructor(scene, S, fx) {
    this.scene = scene; this.S = S; this.fx = fx; this.vis = new Map(); this.t = 0;
    this.group = new THREE.Group(); scene.add(this.group);
    this.migrate();
    // a square of tilled soil with three furrows under every crop: one instanced mesh
    const parts = [tint(new THREE.BoxGeometry(1.38, 0.12, 1.38).translate(0, 0.04, 0), '#ffffff')];
    for (let k = -1; k <= 1; k++) parts.push(tint(place(new THREE.CapsuleGeometry(0.09, 1.05, 3, 6), 0, 0.1, k * 0.42, 0, 0, Math.PI / 2, 1, 1, 0.7), '#d8d0c8'));
    this.soil = new THREE.InstancedMesh(merge(parts), new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap }), MAXN);
    this.soil.receiveShadow = true; this.soil.count = 0; this.soil.frustumCulled = false; this.group.add(this.soil);
    for (let i = 0; i < MAXN; i++) this.soil.setColorAt(i, DRY);
    // square markers: build tiles (Scare-Bean, sprinklers) and the plots a click would use
    const sq = new THREE.Shape(); sq.moveTo(-0.72, -0.72); sq.lineTo(0.72, -0.72); sq.lineTo(0.72, 0.72); sq.lineTo(-0.72, 0.72); sq.closePath();
    const hole = new THREE.Path(); hole.moveTo(-0.6, -0.6); hole.lineTo(-0.6, 0.6); hole.lineTo(0.6, 0.6); hole.lineTo(0.6, -0.6); hole.closePath(); sq.holes.push(hole);
    const sqGeo = new THREE.ShapeGeometry(sq); sqGeo.rotateX(-Math.PI / 2);
    this.tMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
    this.targets = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(sqGeo, this.tMat); m.visible = false; m.renderOrder = 3; fxLayer(m); this.group.add(m); this.targets.push(m); }
    const fillGeo = new THREE.PlaneGeometry(1.2, 1.2); fillGeo.rotateX(-Math.PI / 2);
    this.sMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
    this.sFill = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
    this.spots = []; for (let i = 0; i < 14; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(sqGeo, this.sMat), new THREE.Mesh(fillGeo, this.sFill)); g.visible = false; g.renderOrder = 3; fxLayer(g); this.group.add(g); this.spots.push(g); }
    this.buildZone();
    this.rebuildSoil();
  }
  // old saves: a grid of plots ("i,j"), or crops put down anywhere (the open garden): every crop moves to
  // the middle of the nearest free square (no room left = the seed goes back in the backpack)
  migrate() {
    const S = this.S, old = Object.keys(S.plots).filter(k => /^-?\d+,-?\d+$/.test(k));
    for (const k of old) {
      const p = S.plots[k]; delete S.plots[k]; if (!p.c) continue;
      const [i, j] = k.split(',').map(Number), c = tileCenter(i, j);
      S.plots[this.newKey()] = { x: c.x, z: c.z, c: p.c, g: p.g || 0, h: p.h || 0, gold: !!p.gold };
    }
    if (S.gridV === 2) return;
    S.gridV = 2;
    const list = Object.entries(S.plots); S.plots = {};
    for (const [k, p] of list) {
      if (!p.c) continue;
      const spot = this.freeSpotNear(p.x, p.z, p.c, 6);
      if (spot) { p.x = spot.x; p.z = spot.z; delete p.f; S.plots[k] = p; }
      else S.inv[p.c + '_seed'] = (S.inv[p.c + '_seed'] || 0) + 1;
    }
  }
  newKey() { this.S.plotN = (this.S.plotN || 0) + 1; return 'p' + this.S.plotN; }
  get size() { return FIELD_SIZES[this.S.fieldLvl || 0]; }           // width x depth in metres
  get tiles() { const [w, h] = this.size; return [Math.round(w / TILE), Math.round(h / TILE)]; }
  get rect() { const [w, h] = this.size; return { x0: FIELD0.x, z0: FIELD0.z, x1: FIELD0.x + w, z1: FIELD0.z + h }; }
  get center() { const r = this.rect; return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }; }
  inGarden(x, z, pad = 0.5) { const r = this.rect; return x > r.x0 + pad && x < r.x1 - pad && z > r.z0 + pad && z < r.z1 - pad; }
  inField(i, j) { const [w, h] = this.tiles; return i >= 0 && j >= 0 && i < w && j < h; }
  snap(x, z) { const g = gridAt(x, z); return tileCenter(g.i, g.j); }
  plot(k) { return k ? this.S.plots[k] : null; }
  plants() { return Object.entries(this.S.plots).filter(([, p]) => p.c); }
  // the crop on the square under (x, z) (a tree counts for its whole 3x3 block): its key, or null
  cropAt(x, z) {
    const g = gridAt(x, z);
    for (const [k, p] of Object.entries(this.S.plots)) { if (!p.c) continue; const q = gridAt(p.x, p.z), b = bigOf(p.c); if (Math.abs(q.i - g.i) <= b && Math.abs(q.j - g.j) <= b) return k; }
    return null;
  }
  plantNear(x, z) { return this.cropAt(x, z); }
  // a Scare-Bean or a sprinkler standing on square (i, j)
  buildOn(i, j) { return this.S.builds.find(b => (BUILDS[b.type]?.field || BUILDS[b.type]?.any) && b.i === i && b.j === j); }
  blockedAt(x, z) { const g = gridAt(x, z); return this.buildOn(g.i, g.j); }
  // can a crop go on the square at (x, z)? '' if yes, else why not ('outside', 'crowded', 'build'); extra = squares already taken by a line you are planting
  spotCheck(x, z, crop, extra = []) {
    const { i, j } = gridAt(x, z), b = bigOf(crop);
    for (let a = -b; a <= b; a++) for (let c = -b; c <= b; c++) if (!this.inField(i + a, j + c)) return 'outside';
    for (let a = -b; a <= b; a++) for (let c = -b; c <= b; c++) if (this.buildOn(i + a, j + c)) return 'build';
    const clash = (px, pz, pc) => { const q = gridAt(px, pz); return Math.max(Math.abs(q.i - i), Math.abs(q.j - j)) < 1 + b + bigOf(pc); };
    for (const p of Object.values(this.S.plots)) if (p.c && clash(p.x, p.z, p.c)) return 'crowded';
    for (const e of extra) if (clash(e.x, e.z, e.crop)) return 'crowded';
    return '';
  }
  // the free square closest to (x, z), up to `reach` metres away (for pressing E): its middle, or null
  freeSpotNear(x, z, crop, reach = 1.3) {
    const g = gridAt(x, z), R = Math.ceil(reach / TILE) + 1, list = [];
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const c = tileCenter(g.i + a, g.j + b), d = Math.hypot(c.x - x, c.z - z); if (d <= reach + 0.75) list.push({ ...c, d }); }
    list.sort((p, q) => p.d - q.d);
    for (const c of list) if (!this.spotCheck(c.x, c.z, crop)) return { x: c.x, z: c.z };
    return null;
  }
  // the sprinklers that water square (i, j): the best one's growth speed and luck
  waterAt(x, z) {
    const g = gridAt(x, z); let best = null;
    for (const b of this.S.builds) { const W = SPRINKLERS[b.type]; if (W && Math.abs(b.i - g.i) <= W.r && Math.abs(b.j - g.j) <= W.r && (!best || W.speed > best.speed)) best = W; }
    return best;
  }

  // the field: soft soil cut into squares, inside a little wooden frame
  buildZone() {
    if (this.zone) this.zone.removeFromParent();
    const [W, H] = this.size, [tw, th] = this.tiles, g = new THREE.Group(), cx = FIELD0.x + W / 2, cz = FIELD0.z + H / 2;
    const tex = document.createElement('canvas'); tex.width = 64; tex.height = 64; const c = tex.getContext('2d');
    c.fillStyle = '#b08455'; c.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? '#a07648' : '#bb9060'; c.fillRect((i * 37) % 60 + 2, (i * 53 + (i >> 3)) % 60 + 2, 3, 2); }
    c.fillStyle = 'rgba(110,160,70,.35)'; for (let i = 0; i < 5; i++) c.fillRect((i * 29) % 56 + 4, (i * 41) % 56 + 4, 2, 4);
    c.fillStyle = '#8c6440'; c.fillRect(0, 0, 64, 2); c.fillRect(0, 0, 2, 64);   // the lines between the squares
    c.fillStyle = '#c39a6a'; c.fillRect(0, 2, 64, 1); c.fillRect(2, 0, 1, 64);
    const t = new THREE.CanvasTexture(tex); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tw, th); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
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
      if (!p.c || n >= MAXN) continue;
      const big = bigOf(p.c) ? 2.2 : 1;
      m.makeScale(big, 1, big).setPosition(p.x, 0, p.z); this.soil.setMatrixAt(n, m); this.soilIdx.set(k, n); n++;
    }
    this.soil.count = n; this.soil.instanceMatrix.needsUpdate = true;
    this.colorSoil();
  }
  colorSoil() {
    for (const [k, n] of this.soilIdx) { const p = this.S.plots[k]; if (p) this.soil.setColorAt(n, this.waterAt(p.x, p.z) ? WET : DRY); }
    if (this.soil.instanceColor) this.soil.instanceColor.needsUpdate = true;
  }
  stageOf(p) { if (!p || !p.c) return -1; const C = CROPS[p.c]; return p.g >= C.grow ? 4 : Math.min(3, Math.floor(p.g / C.grow * 4)); }
  ready(p) { return !!(p && p.c && p.g >= CROPS[p.c].grow); }

  // ---------- actions ----------
  // plant a crop on the square at (x, z); returns its key (or null when there is no room)
  plant(x, z, crop) {
    ({ x, z } = this.snap(x, z));
    if (this.spotCheck(x, z, crop)) return null;
    const k = this.newKey();
    this.S.plots[k] = { x, z, c: crop, g: 0, h: 0 };
    this.rebuildSoil();
    this.fx.burst('soil', x, 0, z, 6); this.fx.burst('leaf', x, 0, z, 3);
    return k;
  }
  remove(k) { if (!this.S.plots[k]) return; delete this.S.plots[k]; this.rebuildSoil(); }
  harvest(k) {
    const p = this.plot(k); if (!this.ready(p)) return null;
    const C = CROPS[p.c], t = p.r ?? this.rollTier(p), W = this.waterAt(p.x, p.z);
    let n = 1 + (Math.random() < (W ? 0.2 : 0.1) ? 1 : 0);
    if (C.giant || C.special) n = 1;
    p.h = (p.h || 0) + 1; p.gold = false; p.r = null;
    const tc = t ? RARITY[TIERS[t].id].col : '#ffe680';
    this.fx.burst('leaf', p.x, 0.2, p.z, 7, { color: C.leaf }); this.fx.burst('sparkle', p.x, 0.4, p.z, 6 + t * 5, { color: tc });
    if (C.regrow) { p.g = C.grow - C.regrow; this.colorSoil(); }
    else this.remove(k);
    return { id: tierItem(p.c, t), crop: p.c, n, tier: t, rare: t >= 2, C, x: p.x, z: p.z };
  }
  // the rarity a crop gets when it is ripe: good sprinklers, a rainbow bean and lucky events make the good ones likelier
  rollTier(p) {
    const S = this.S, luck = (this.waterAt(p.x, p.z)?.luck || 1) * ((S.rainbowUntil || 0) > (S.playT || 0) ? 2 : 1) * (S.look && S.look.variety === 'rainbow' ? 1.5 : 1);
    let u = Math.random(), t = 0;
    for (let i = TIERS.length - 1; i > 0; i--) { const c = Math.min(0.45, TIERS[i].chance * (i >= 2 ? luck : Math.sqrt(luck))); if (u < c) { t = i; break; } u -= c; }
    return p.gold ? Math.max(4, t) : t;
  }
  // a crow bean nibbles a crop: it loses some growth
  nibble(k, f = 0.35) { const p = this.plot(k); if (!p || !p.c) return false; p.g = Math.max(0, p.g - CROPS[p.c].grow * f); return true; }
  zap(k) { const p = this.plot(k); if (!p || !p.c) return false; p.gold = true; p.g = CROPS[p.c].grow; p.r = Math.max(4, p.r || 0); return true; }   // lightning: Legendary (or better)

  // ---------- markers ----------
  // squares for building tiles (Scare-Bean, sprinklers)
  showTargets(tiles, kind) {
    const col = kind === 'bad' ? 0xff5a5a : kind === 'harvest' ? 0xffe14d : kind === 'build' ? 0x7dff8a : 0xffffff;
    this.tMat.color.setHex(col);
    this.targets.forEach((m, k) => {
      const t = tiles && tiles[k];
      m.visible = !!t;
      if (m.visible) { const c = tileCenter(t[0], t[1]); m.position.set(c.x, 0.2, c.z); }
    });
  }
  // square markers on the plots a click would use (a tree shows its whole 3x3 block)
  showSpots(spots, kind) {
    const col = kind === 'bad' ? 0xff5a5a : kind === 'harvest' ? 0xffe14d : 0xffffff;
    this.sMat.color.setHex(col); this.sFill.color.setHex(col);
    this.spots.forEach((m, k) => {
      const s = spots && spots[k]; m.visible = !!s;
      if (s) { const c = this.snap(s.x, s.z); m.position.set(c.x, 0.2, c.z); m.scale.setScalar(s.crop && bigOf(s.crop) ? 3 : 1); }
    });
  }

  // ---------- growth + visuals ----------
  // ctx: { night, rain, moonBean, spirits:[{x,z}], sprinklers }
  update(dt, ctx) {
    this.t += dt;
    for (const [k, p] of Object.entries(this.S.plots)) {
      if (!p.c) continue;
      const C = CROPS[p.c];
      if (p.g < C.grow) {
        // crops grow all by themselves (no watering needed)
        let r = this.waterAt(p.x, p.z)?.speed || 1;
        if (C.night && !ctx.night) r = 0;
        if (ctx.moonBean && ctx.night) r *= 1.2;
        if (ctx.spirits.length && ctx.spirits.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 7)) r *= 1.25;
        p.g = Math.min(C.grow, p.g + dt * r);
      }
    }
    this.syncCrops(dt, ctx);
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
        if (!v) { v = { mesh: new THREE.Mesh(getCropGeo(p.c, st), matOf(C)), pop: 0 }; v.mesh.layers.set(PICK_LAYER); this.group.add(v.mesh); this.vis.set(k, v); v.mesh.userData.k = k; v.mesh.position.set(p.x, 0.1, p.z); v.mesh.rotation.y = (Math.sin(p.x * 3.1 + p.z * 1.7) * 0.5); }
        else { v.mesh.geometry = getCropGeo(p.c, st); v.mesh.material = matOf(C); }
        if (!isNew && st > v.stage) { v.pop = 1; const c = v.mesh.position; this.fx.burst('leaf', c.x, 0.2, c.z, st === 4 ? 6 : 3, { color: C.leaf }); if (st === 4) this.fx.burst('sparkle', c.x, 0.5, c.z, 8); }
        v.crop = p.c; v.stage = st;
      }
      // ripe: it gets its rarity now (a little show for the good ones)
      if (st === 4 && p.r == null) {
        p.r = this.rollTier(p);
        if (this.t > 2 && p.r) { const c = RARITY[TIERS[p.r].id].col; this.fx.burst('sparkle', p.x, 0.5, p.z, 6 + p.r * 6, { color: c }); if (p.r >= 3) this.fx.burst('confetti', p.x, 0.4, p.z, p.r * 6); if (this.onTier) this.onTier(p, p.r); }
      }
      // grow inside a stage, pop when a stage is reached, bob when ready
      const C2 = C, within = st === 4 ? 1 : (p.g / C2.grow * 4) - st;
      v.pop = Math.max(0, v.pop - dt * 2.5);
      const popS = 1 + Math.sin(v.pop * Math.PI) * 0.35 * v.pop;
      const s = (st === 4 ? 1 : 0.78 + within * 0.22) * popS;
      const bob = st === 4 ? 1 + Math.sin(this.t * 4 + v.mesh.position.x) * 0.04 : 1;
      v.mesh.scale.set(s, s * bob, s);
      if (st === 4 && Math.random() < dt * (0.9 + (p.r || 0) * 0.5)) this.fx.burst('sparkle', v.mesh.position.x, 0.3 + (p.r || 0) * 0.08, v.mesh.position.z, 1, { color: p.r ? RARITY[TIERS[p.r].id].col : p.gold ? '#ffcc33' : '#fff3a8' });
      v.tier = st === 4 ? p.r || 0 : 0;
    }
    for (const [k, v] of this.vis) if (!seen.has(k)) { v.mesh.removeFromParent(); this.vis.delete(k); }
    for (const m of GLOWS.values()) m.emissiveIntensity = 0.3 + ctx.night * 1.0;
    this.drawCrops();
  }
  // Crops are drawn with one instanced mesh per (shape, material): a big garden costs a few draw calls instead of
  // hundreds. Each crop's own mesh stays (unseen, on the pick layer) for clicks and for hiding in cutscenes.
  drawCrops() {
    const B = this.cropIM || (this.cropIM = new Map()); if (!this.maskIM) this.maskIM = new Map();
    for (const b of B.values()) b.n = 0;
    for (const v of this.vis.values()) {
      const m = v.mesh; if (!m.visible) continue;
      const key = m.geometry.id + ':' + m.material.id;
      let b = B.get(key);
      if (!b || b.n >= b.im.instanceMatrix.count) {
        const old = b, im = new THREE.InstancedMesh(m.geometry, m.material, old ? old.im.instanceMatrix.count * 2 : 16);
        im.castShadow = true; im.frustumCulled = false; this.group.add(im);
        if (old) { im.instanceMatrix.array.set(old.im.instanceMatrix.array.subarray(0, old.n * 16)); old.im.removeFromParent(); old.im.dispose(); }
        b = { im, n: old ? old.n : 0 }; B.set(key, b);
      }
      m.updateMatrix(); b.im.setMatrixAt(b.n++, m.matrix);
      if (v.tier) this.addMask(m, v.tier);
    }
    for (const b of B.values()) { b.im.count = b.n; b.im.visible = b.n > 0; if (b.n) b.im.instanceMatrix.needsUpdate = true; }
    // rarity outlines: Legendary pulses, Mythical shifts through pink, purple and gold
    this.maskN = 0;
    for (const b of this.maskIM.values()) { b.im.count = b.n; b.im.visible = b.n > 0; this.maskN += b.n; if (b.n) b.im.instanceMatrix.needsUpdate = true; b.n = 0; }
    MASK_MATS[4].color.set(RARITY.legendary.col).multiplyScalar(1 + Math.sin(this.t * 4) * 0.25);
    MASK_MATS[5].color.setHSL((0.86 + Math.sin(this.t * 1.5) * 0.12 + 1) % 1, 1, 0.62);
  }
  addMask(m, t) {
    const B = this.maskIM, key = m.geometry.id + ':' + t;
    let b = B.get(key);
    if (!b || b.n >= b.im.instanceMatrix.count) {
      const old = b, im = new THREE.InstancedMesh(m.geometry, MASK_MATS[t], old ? old.im.instanceMatrix.count * 2 : 8);
      im.frustumCulled = false; im.layers.set(LAYER_MASK); this.group.add(im);
      if (old) { im.instanceMatrix.array.set(old.im.instanceMatrix.array.subarray(0, old.n * 16)); old.im.removeFromParent(); old.im.dispose(); }
      b = { im, n: old ? old.n : 0 }; B.set(key, b);
    }
    b.im.setMatrixAt(b.n++, m.matrix);
  }
  // grow everything as if `sec` seconds passed (offline growth)
  fastForward(sec, nightFrac = 0.3) {
    let grown = 0;
    for (const p of Object.values(this.S.plots)) {
      if (!p.c) continue;
      const C = CROPS[p.c], r = (this.waterAt(p.x, p.z)?.speed || 1) * (C.night ? nightFrac : 1);
      const before = p.g; p.g = Math.min(C.grow, p.g + sec * r);
      if (p.g >= C.grow && before < C.grow) grown++;
    }
    return grown;
  }
}
