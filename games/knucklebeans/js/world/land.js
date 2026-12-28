// One map as it stands in the world: its regions, the ways between them, floor and sky. World shows one land at a time.
// A map can bring its own code: js/world/maps/<id>.js with any of
//   files: ['name', ...]            more models to load
//   load(L)                         before the regions are put together
//   material(name, X, r, L)         material of the mesh `name` of region r (X: the shared ones), nothing = the usual one
//   build(L, r, data)               region r stands: add things to r.group
//   deck(b, i, looks)               the stones of bridge i, like deck() in deck.js
//   ready(L)   quality(L, q)   update(L, dt, camera, t)     t: how far along the way, 0..3
//   lobby(L, on)                    the isle of the lobby floats here (map.lobby)
import * as THREE from 'three';
import { Ground } from './ground.js';
import { Flow } from './flow.js';
import { Bridge } from './bridge.js';
import { deck } from './deck.js';
import { build } from './region.js';
import { Sky } from './sky.js';
import { assets } from '../core/assets.js';
import { again, later } from '../core/util.js';

const V = THREE.Vector3, breathe = () => new Promise(r => setTimeout(r)), KEEP = new Set(['world_props', 'world_far']);

/** where a bridge begins and ends: 48 m from the middle of both regions */
const ends = (a, b) => { const d = b.clone().sub(a).setY(0).setLength(48); return { from: [a.x + d.x, a.y, a.z + d.z], to: [b.x - d.x, b.y, b.z - d.z] }; };

export class Land {
  constructor(world, map) {
    this.world = world; this.engine = world.engine; this.map = map; this.files = new Set(); this.done = false; this.group = new THREE.Group(); this.group.name = map.id; this.group.visible = false; world.group.add(this.group);
    this.regions = map.regions.map((r, i) => ({ i, id: r.id, name: r.name, mood: r.mood, radius: r.radius, center: new V(...r.at), entry: new V(r.at[0] + r.entry[0], r.at[1], r.at[2] + r.entry[1]), bossSpot: new V(r.at[0] + r.boss[0], r.at[1], r.at[2] + r.boss[1]), group: new THREE.Group() }));
    for (const r of this.regions) { r.group.name = r.id; r.group.position.copy(r.center); this.group.add(r.group); }
    this.ground = new Ground(...map.bounds); this.throne = { pos: new V(...map.seat), yaw: 0 }; this.sky = new Sky(this);
  }
  /** a model that belongs to this map */
  file(name) { this.files.add(name); return assets.load(name); }
  /** an object that stands in this map: first in its own props, then in the ones everybody shares */
  find(name) { return assets.find(this.map.props, name) || assets.find('world_props', name); }
  async load(progress = () => {}) {
    const M = this.map; await Promise.all([this.file('world_props'), this.file(M.props), this.sky.load(), M.code && again(i => import(`./maps/${M.id}.js${later(i)}`)).then(m => { this.code = m.default; })]);
    const K = this.code || {}; await Promise.all((K.files || []).map(f => this.file(f))); await K.load?.(this);
    for (const r of this.regions) { const [d] = await Promise.all([again(i => import(`./${r.id}.js${later(i)}`)), this.file('world_' + r.id)]); await breathe(); build(this, r, d.default); K.build?.(this, r, d.default); progress((r.i + 1) / 5); await breathe(); }
    const looks = M.regions.map(r => r.deck); this.bridges = M.bridges.map((q, i) => { const b = new Bridge(this.ground, q.from ? q : { ...q, ...ends(this.regions[i].center, this.regions[i + 1].center) }); b.skin((K.deck || deck)(b, i, looks), looks[i + 1].glow); this.group.add(b.mesh); b.onDone = () => this.flow.map(b.line, 8); return b; });
    await breathe(); this.ground.build(); await breathe(); this.flow = new Flow(this.ground); for (const r of this.regions) for (const p of [r.center, r.entry, r.bossSpot]) p.y = Math.max(this.ground.y(p.x, p.z), r.center.y - 40); K.ready?.(this); this.done = true; progress(1); return this;
  }
  quality(q) { this.sky.q = q; for (const r of this.regions) for (const m of r.many || []) if (m.userData.soft) m.count = Math.round(m.userData.all * [.3, .6, 1, 1][q]); this.code?.quality?.(this, q); }
  update(dt, camera, t) { this.sky.update(dt, camera, t); for (const b of this.bridges) b.update(dt); for (const r of this.regions) if (r.group.visible) for (const m of r.moving) m(dt); this.code?.update?.(this, dt, camera, t); }
  lobby(on) { this.code?.lobby?.(this, on); }
  /** the far figure stands in the last region until its fight begins: sky.figure.solid = its radius */
  stand(on) { const r = this.map.sky.figure?.solid, G = this.ground, p = this.throne.pos; if (!r || !!this.stone === on) return; if (on) G.solids.push(this.stone = { x: p.x, z: p.z, r }); else { G.solids.splice(G.solids.indexOf(this.stone), 1); this.stone = null; } G.build([p.x, p.z], r + 8); this.flow.map([p.x, p.z], r + 9); }
  /** this map is not needed any more */
  drop() { this.world.group.remove(this.group); const seen = new Set(); this.group.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } if (o.isInstancedMesh) o.dispose(); }); for (const f of this.files) if (!KEEP.has(f)) assets.drop(f); }
}
