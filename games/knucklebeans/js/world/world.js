// The land of Facet: four regions on the way up the King's mountain.
import * as THREE from 'three';
import { REGIONS, BRIDGES, THRONE } from './layout.js';
import { Ground } from './ground.js';
import { Flow } from './flow.js';
import { Bridge } from './bridge.js';
import { U } from './mats.js';
import { deck, GLOW } from './deck.js';
import { build } from './region.js';
import { assets } from '../core/assets.js';
import { Sky } from './sky.js';
import { again, later } from '../core/util.js';

const V = THREE.Vector3, way = {};

export class World {
  constructor(engine) {
    this.engine = engine; this.group = new THREE.Group(); this.group.name = 'world'; engine.scene.add(this.group); this.region = 0; this.q = 2; this.blend = null; this.kingState = 'sleep';
    this.regions = REGIONS.map((r, i) => ({ i, id: r.id, name: r.name, mood: r.mood, radius: r.radius, center: new V(...r.at), entry: new V(r.at[0] + r.entry[0], r.at[1], r.at[2] + r.entry[1]), bossSpot: new V(r.at[0] + r.boss[0], r.at[1], r.at[2] + r.boss[1]), group: new THREE.Group() }));
    for (const r of this.regions) { r.group.name = r.id; r.group.position.copy(r.center); this.group.add(r.group); }
    this.ground = new Ground(-72, -506, 160, 72); this.throne = { pos: new V(...THRONE.at), yaw: 0 }; this.sky = new Sky(this);
  }
  async load(progress = () => {}) {
    this.ground.areas.length = this.ground.solids.length = this.ground.tiles.length = 0;
    await Promise.all([assets.load('world_props'), this.sky.load()]);
    for (const r of this.regions) { const [d] = await Promise.all([again(i => import(`./${r.id}.js${later(i)}`)), assets.load('world_' + r.id)]); build(this, r, d.default); progress((r.i + 1) / 5); await 0; }
    this.bridges = BRIDGES.map((q, i) => { const b = new Bridge(this.ground, q); b.skin(deck(b, i), GLOW[i + 1]); this.group.add(b.mesh); b.onDone = () => this.flow.map(b.line, 8); return b; });
    this.ground.build(); this.flow = new Flow(this.ground); for (const r of this.regions) for (const p of [r.center, r.entry, r.bossSpot]) p.y = this.groundY(p.x, p.z);
    this.setRegion(0); progress(1);
  }
  // --- what is seen
  /** shows region i, the one before and the one after it */
  setRegion(i) { this.region = i; for (const r of this.regions) r.group.visible = Math.abs(r.i - i) < 2; if (this.bridges) this.bridges.forEach((b, k) => { b.mesh.visible = k === i || k === i - 1; }); this.#detail(i); }
  /** small things only where the party is, and on the other side as soon as the bridge begins to build itself */
  #detail(t) {
    for (const r of this.regions) { const near = Math.abs(t - r.i) < .97 || (r.i === Math.round(t) + 1 && this.bridges?.[r.i - 1].t > 0); for (const m of r.many || []) m.visible = near && (!m.userData.soft || Math.abs(t - r.i) < .8); if (r.mirror) r.mirror.visible = this.q > 1 && Math.abs(t - r.i) < .02; }
  }
  /** blends light, sky and fog to region i (or to a mood by its name) */
  mood(i, seconds = 0) {
    const to = typeof i === 'string' ? i : this.regions[i].mood, from = this.blend ? (this.blend.k < .5 ? this.blend.from : this.blend.to) : this.now || to;
    this.now = to; if (!seconds || from === to) { this.blend = null; this.engine.mood(to); } else this.blend = { from, to, k: 0, s: seconds };
  }
  show(on) { this.group.visible = on; }
  /** the figure far away: 'sleep' 'eyes' 'head' 'stand' 'gone' */
  king(state) { this.kingState = state; this.sky.setKing(state); }
  quality(q) { this.q = this.sky.q = q; for (const r of this.regions) for (const m of r.many || []) if (m.userData.soft) m.count = Math.round(m.userData.all * [.3, .6, 1, 1][q]); }
  // --- what bodies need
  groundY(x, z) { const y = this.ground.y(x, z); return y > -1e8 ? y : this.regions[this.region].center.y - 40; }
  /** moves a Vector3 out of walls, props and the edge; true if it had to */
  push(pos, r = .5) { return this.ground.push(pos, r); }
  /** goes dx, dz in small steps, so that even very fast things stop at walls; true if something was in the way */
  move(pos, dx, dz, r = .5) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(.3, r * .8))); let hit = false; for (let i = 0; i < n; i++) { pos.x += dx / n; pos.z += dz / n; hit = this.ground.push(pos, r) || hit; } return hit; }
  free(x, z, r = .5) { return this.ground.free(x, z, r); }
  /** something round that stands in the way for a while; call .free() when it is gone */
  block(x, z, r) { const e = { x, z, r, free: () => { const i = this.ground.extra.indexOf(e); if (i >= 0) this.ground.extra.splice(i, 1); } }; this.ground.extra.push(e); return e; }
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
    const t = this.way(f.x, f.z); this.#detail(t); this.sky.update(dt, camera, t); for (const b of this.bridges) b.update(dt); this.time = (this.time || 0) + dt;
    for (const r of this.regions) if (r.group.visible) { if (r.sails) r.sails.children[0].rotation.z -= dt * .35; if (r.floats) { r.floats.userData.y ??= r.floats.position.y; r.floats.position.y = r.floats.userData.y + Math.sin(this.time * .45) * .7; } }
  }
  reset() { this.bridges.forEach(b => b.close()); this.ground.extra.length = 0; this.king('sleep'); this.setRegion(0); this.mood(0); }
}
