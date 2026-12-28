// The land of Facet: every map has four regions on the way to its last boss. World holds the maps that are loaded and shows one of them (land.js).
import * as THREE from 'three';
import { Land } from './land.js';
import { U } from './mats.js';
import { mapOf } from '../maps/index.js';

const V = THREE.Vector3, way = {};

export class World {
  constructor(engine) { this.engine = engine; this.group = new THREE.Group(); this.group.name = 'world'; engine.scene.add(this.group); this.lands = new Map(); this.land = null; this.region = 0; this.q = 2; this.blend = null; this.kingState = 'sleep'; }
  get map() { return this.land.map; }
  get regions() { return this.land.regions; }
  get bridges() { return this.land.bridges; }
  get ground() { return this.land.ground; }
  get flow() { return this.land.flow; }
  get throne() { return this.land.throne; }
  get sky() { return this.land.sky; }
  // --- maps
  has(id) { return !!this.lands.get(id)?.land.done; }
  /** loads a map without showing it; asked again it is the same promise */
  load(id, progress) {
    let e = this.lands.get(id); if (!e) { const land = new Land(this, mapOf(id)); e = { land }; e.wait = land.load(progress).then(() => land.quality(this.q), x => { land.drop(); this.lands.delete(id); throw x; }); this.lands.set(id, e); } return e.wait;
  }
  /** shows a map that is loaded; besides it only the one before stays in memory */
  use(id) {
    const e = this.lands.get(id); if (!e?.land.done) return false; if (this.land === e.land) return true; const old = this.land; this.land = e.land; this.now = null; for (const [k, q] of this.lands) { q.land.group.visible = q === e; if (q !== e && q.land !== old && q.land.done) { q.land.drop(); this.lands.delete(k); } } this.reset(); return true;
  }
  // --- what is seen
  /** shows region i, the one before and the one after it */
  setRegion(i) { this.region = i; for (const r of this.regions) r.group.visible = Math.abs(r.i - i) < 2; this.bridges.forEach((b, k) => { b.mesh.visible = k === i || k === i - 1; }); this.#detail(i); }
  /** small things only where the party is, and on the other side as soon as the bridge begins to build itself */
  #detail(t) {
    for (const r of this.regions) { const near = Math.abs(t - r.i) < .97 || (r.i === Math.round(t) + 1 && this.bridges[r.i - 1].t > 0); for (const m of r.many || []) m.visible = near && (!m.userData.soft || Math.abs(t - r.i) < .8); if (r.mirror) r.mirror.visible = this.q > 1 && Math.abs(t - r.i) < .02; }
  }
  /** blends light, sky and fog to region i (or to a mood by its name) */
  mood(i, seconds = 0) {
    const to = typeof i === 'string' ? i : this.regions[i].mood, from = this.blend ? (this.blend.k < .5 ? this.blend.from : this.blend.to) : this.now || to;
    this.now = to; if (!seconds || from === to) { this.blend = null; this.engine.mood(to); } else this.blend = { from, to, k: 0, s: seconds };
  }
  show(on) { this.group.visible = on; }
  /** the figure far away: 'sleep' 'eyes' 'head' 'stand' 'gone' */
  king(state) { this.kingState = state; this.sky.setKing(state); this.land.stand(state !== 'gone'); }
  quality(q) { this.q = q; for (const e of this.lands.values()) if (e.land.done) e.land.quality(q); }
  // --- what bodies need
  groundY(x, z) { const y = this.ground.y(x, z); return y > -1e8 ? y : this.regions[this.region].center.y - 40; }
  /** moves a Vector3 out of walls, props and the edge; true if it had to */
  push(pos, r = .5) { return this.ground.push(pos, r); }
  /** goes dx, dz in small steps, so that even very fast things stop at walls; true if something was in the way */
  move(pos, dx, dz, r = .5) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(.3, r * .8))); let hit = false; for (let i = 0; i < n; i++) { pos.x += dx / n; pos.z += dz / n; hit = this.ground.push(pos, r) || hit; } return hit; }
  free(x, z, r = .5) { return this.ground.free(x, z, r); }
  /** something round that stands in the way for a while; call .free() when it is gone */
  block(x, z, r) { const L = this.ground.extra, e = { x, z, r, free: () => { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); } }; L.push(e); return e; }
  /** n good places to appear: free, inside the region, with a way to the beans, min..max metres from `from`, not on top of each other */
  spots(n, from, min = 10, max = 24, rand = Math.random) {
    const out = [], c = this.regions[this.region].center;
    for (let k = 0, gap = 2.4; out.length < n && k < 600; k++) {
      if (k % 60 === 59) { gap *= .75; max *= 1.12; } const a = rand() * Math.PI * 2, d = min + (max - min) * Math.sqrt(rand()), x = from.x + Math.sin(a) * d, z = from.z + Math.cos(a) * d;
      if (Math.hypot(x - c.x, z - c.z) > this.regions[this.region].radius + 4 || !this.free(x, z, k < 300 ? 1.6 : .8) || this.flow.dir(x, z, way, .6) === Infinity || out.some(p => Math.hypot(p.x - x, p.z - z) < gap)) continue; out.push(new V(x, this.groundY(x, z), z));
    }
    while (out.length < n) { const p = out.length ? out[Math.floor(rand() * out.length)].clone() : new V(from.x, 0, from.z); p.x += rand() - .5; p.z += rand() - .5; this.push(p, .6); p.y = this.groundY(p.x, p.z); out.push(p); }
    return out;
  }
  // --- the ways up
  /** the bridge from region i to i + 1 builds itself; returns the seconds until one can walk on it */
  openGate(i, now = false) { return this.bridges[i].start(now); }
  gateOpen(i) { return this.bridges[i].done; }
  /** where to go next on the way from region i to i + 1: the foot of the bridge, then along it, then into the region */
  lead(i, x, z) { const b = this.bridges[i], N = this.regions[i + 1], s = b.along(x, z); if (Math.hypot(x - N.center.x, z - N.center.z) < N.radius + 1) return N.center; if (!b.done || b.off > b.half + 1.5 || s < .02) return b.pts[1]; return s > .94 ? N.entry : b.pts[Math.min(24, Math.ceil(s * 24) + 2)]; }
  bridgeAt(x, z) { return this.bridges.findIndex(b => b.done && b.along(x, z) > .01 && b.along(x, z) < .99 && b.off < b.half + .6); }
  onBridge(x, z) { return this.bridgeAt(x, z) >= 0; }
  /** how far up the way a point is: 0..3 = in region 0..3, in between = on the bridge to the next one */
  way(x, z) { let best = 1e9, r = this.region; for (const q of this.regions) { const d = Math.hypot(x - q.center.x, z - q.center.z); if (d < best) { best = d; r = q.i; } } if (best < 46) return r; for (const [i, b] of this.bridges.entries()) { const s = b.along(x, z); if (b.off < b.half + 3 && s > 0 && s < 1) return i + s; } return r; }
  // --- every frame
  update(dt, camera = this.engine.camera) {
    const f = this.engine.focus, B = this.blend; if (B) { B.k = Math.min(1, B.k + dt / B.s); this.engine.mood(B.from, B.to, B.k * B.k * (3 - 2 * B.k)); if (B.k >= 1) { this.blend = null; this.engine.mood(B.to); } }
    camera.updateMatrixWorld(); U.wFocus.value.copy(f).setY(f.y + .9).applyMatrix4(camera.matrixWorldInverse); U.wUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); if (this.filming) U.eFocus.value.set(0, 0, -.1); else U.eFocus.value.copy(U.wFocus.value);
    const t = this.way(f.x, f.z); this.#detail(t); this.land.update(dt, camera, t);
  }
  reset() { this.bridges.forEach(b => b.close()); this.ground.extra.length = 0; this.king('sleep'); this.setRegion(0); this.mood(0); }
}
