// What lies around: shards of experience that fly to you, hearts and chests.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { propOf } from './helpers.js';
import { TAU, clamp } from '../core/util.js';

const MAX = 420, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), C = new THREE.Color(), KINDS = [[1, '#5ff2c6', .30], [5, '#6fb4ff', .40], [20, '#c58bff', .52], [80, '#ffc94d', .70]];
export class Pickups {
  constructor(run, mat) {
    this.run = run; this.shards = []; this.things = []; this.tone = 0; this.toneT = 0; const g = assets.geometry('things', 'shard'), src = assets.find('things', 'shard'); src.updateWorldMatrix(true, true); let m = null; src.traverse(o => { if (o.isMesh && !m) m = o; }); this.fix = m.matrixWorld.clone();
    this.mesh = new THREE.InstancedMesh(g, mat, MAX); this.mesh.setColorAt(0, C.set('#fff')); this.mesh.frustumCulled = false; this.mesh.count = 0; run.scene.add(this.mesh);
  }
  /** a beaten enemy turns into shards worth xp */
  burst(at, xp, big) {
    let left = xp, k = big ? 3 : 1; for (let i = KINDS.length - 1; i >= 0; i--) { const v = KINDS[i][0]; while (left >= v - 1e-6 && (i === 0 || left >= v * 1.5 || !big)) { this.#shard(at, v, i, k); left -= v; if (this.shards.length > MAX - 30) { this.#shard(at, left, i, k); return; } } } if (left > .01) this.#shard(at, left, 0, k);
  }
  #shard(at, v, i, k) { if (v <= 0) return; const a = Math.random() * TAU, s = (1.2 + Math.random() * 2.2) * k; this.shards.push({ x: at.x, y: at.y + .5, z: at.z, vx: Math.sin(a) * s, vy: 4 + Math.random() * 3.5, vz: Math.cos(a) * s, v, i, t: 0, r: Math.random() * TAU, goal: null }); }
  /** host: puts a thing down. kind: heart | chest */
  drop(kind, x, z, o = {}) { const at = this.run.me.pos.clone(); at.x = x; at.z = z; this.run.world.push(at, 1); x = at.x; z = at.z; const id = this.next = (this.next || 0) + 1; this.run.tell({ t: 'dr', i: id, k: kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, o }); this.put(id, kind, x, z, o); }
  put(id, kind, x, z, o = {}) {
    const p = new THREE.Vector3(x, 0, z); this.run.world.push(p, kind === 'chest' ? 1 : .4); p.y = this.run.ground(p.x, p.z); const g = new THREE.Group(), body = propOf(kind); if (body) g.add(body); let lid = null; if (kind === 'chest') { lid = propOf('chest_lid'); if (lid) { lid.position.set(0, .58, -.40); g.add(lid); } g.rotation.y = this.run.cam.yaw + Math.PI; g.scale.setScalar(1.25); } g.position.copy(p); this.run.scene.add(g);
    this.things.push({ id, kind, pos: p, obj: g, lid, t: 0, o, open: 0 }); this.run.fx.ring({ at: p, r: kind === 'chest' ? 2.4 : 1, color: kind === 'chest' ? '#ffd75e' : '#ff8aa5', life: .5, kind: 'glow' });
  }
  get(id) { return this.things.find(q => q.id === id); }
  chests() { return this.things.filter(q => q.kind === 'chest' && !q.open); }
  /** somebody has it now */
  take(id, by) {
    const q = this.get(id); if (!q || q.open) return; const run = this.run; q.open = .001; if (q.kind === 'heart') { this.#gone(q); run.fx.shards({ at: q.pos.clone().setY(q.pos.y + .6), n: 9, color: '#ff6f8f', speed: 4, up: 4, size: .11, life: .5, glow: true }); run.sfx('heart', { at: q.pos }); } else { run.sfx('chest_open', { at: q.pos }); run.fx.pillar({ at: q.pos, r: .7, h: 6, color: '#ffe08a', life: .9 }); run.fx.shards({ at: q.pos.clone().setY(q.pos.y + 1), n: 22, colors: ['#ffd75e', '#fff3b8', '#5fe3ff'], speed: 5, up: 7, size: .13, life: 1, glow: true }); if (run.host) run.choose({ kind: 'chest', by }); }
  }
  #gone(q) { q.obj.removeFromParent(); this.things.splice(this.things.indexOf(q), 1); }
  update(dt) {
    const run = this.run, L = this.shards; let n = 0, sum = 0, mine = 0; if (this.toneT > 0 && (this.toneT -= dt) <= 0) this.tone = 0;
    for (const s of L) {
      s.t += dt; s.r += dt * 5; const wait = .55 + s.i * .05; if (s.t < wait) { s.vy -= 20 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const g = run.ground(s.x, s.z) + .3; if (s.y < g) { s.y = g; s.vy *= -.35; s.vx *= .5; s.vz *= .5; } }
      else { const b = s.goal = s.goal && !s.goal.dead ? s.goal : run.nearestBean(s) || s.goal; if (b) { const k = s.t - wait, dx = b.pos.x - s.x, dy = b.pos.y + .8 - s.y, dz = b.pos.z - s.z, d = Math.hypot(dx, dy, dz) || 1, v = Math.min(5 + k * k * 46, 44); if (d < Math.max(.6, v * dt)) { if (run.host) sum += s.v; if (b === run.me) mine++; continue; } const lift = Math.max(0, .5 - k) * 5; s.x += dx / d * v * dt; s.y += dy / d * v * dt + lift * dt; s.z += dz / d * v * dt; } }
      L[n++] = s;
    }
    L.length = n; if (sum) run.gain(sum); if (mine) { this.tone = Math.min(14, this.tone + 1); this.toneT = .8; run.sfx('xp', { vol: .35, pitch: 1 + this.tone * .045 }); run.me.model.sq.kick(.5); }
    let i = 0; for (const s of L) { if (i >= MAX) break; const z = KINDS[s.i][2] * (s.t < .12 ? s.t / .12 : 1); M.compose(S.set(s.x, s.y, s.z), Q.setFromEuler(E.set(.25, s.r, 0)), S.clone().set(z, z, z)); M.multiply(this.fix); this.mesh.setMatrixAt(i, M); this.mesh.setColorAt(i, C.set(KINDS[s.i][1])); i++; } this.mesh.count = i; if (i) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
    const me = run.me; for (let k = this.things.length - 1; k >= 0; k--) {
      const q = this.things[k]; q.t += dt; const o = q.obj, pop = Math.min(1, q.t * 4), z = (q.kind === 'chest' ? 1.25 : 1) * (pop < 1 ? pop * (1 + .5 * (1 - pop)) : 1); o.scale.setScalar(z); if (q.kind === 'heart') { o.rotation.y = q.t * 2; o.position.y = q.pos.y + .25 + Math.sin(q.t * 3) * .1; } else o.position.y = q.pos.y + (q.t < .5 ? (1 - q.t * 2) * 5 * (1 - q.t * 2) : 0);
      if (q.kind === 'chest') { if (q.open) { q.open += dt; if (q.lid) q.lid.rotation.x = -1.9 * clamp(q.open * 4); if (q.open > 6) { const f = clamp(1 - (q.open - 6) * 3); o.scale.setScalar(1.25 * f); if (f <= 0) this.#gone(q); } continue; } if (q.lid) q.lid.rotation.x = -.06 - .05 * Math.max(0, Math.sin(q.t * 6)); if ((q.puff = (q.puff || 0) - dt) <= 0) { q.puff = .5; run.fx.shards({ at: q.pos.clone().setY(q.pos.y + 1.1), n: 1, color: '#ffe08a', speed: 1, up: 2.4, size: .08, life: .9, glow: true, grav: 1 }); } }
      if (me && !me.dead && run.live && q.t > .4 && !q.asked && Math.hypot(me.pos.x - q.pos.x, me.pos.z - q.pos.z) < (q.kind === 'chest' ? 1.7 : 1.15) && Math.abs(me.pos.y - q.pos.y) < 2.5 && !(q.kind === 'heart' && me.hp >= me.maxHp)) { q.asked = true; if (q.kind === 'heart') me.heal(22 + me.maxHp * .08); if (run.host) { run.tell({ t: 'tk', i: q.id, b: me.id }); this.take(q.id, me.id); } else run.tell({ t: 'tk?', i: q.id }); }
    }
  }
  clear() { this.shards.length = 0; for (const q of this.things) q.obj.removeFromParent(); this.things.length = 0; this.mesh.count = 0; }
  dispose() { this.clear(); this.mesh.removeFromParent(); }
}
