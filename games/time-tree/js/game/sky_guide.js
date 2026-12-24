// The way from isle to isle (Year 0). The quest marker does not point across the open sky: it leads Sprig there, over
// the next bridge, from stone to stone, into the rising air, up in it, and down to where the leaf can land.
// (which flights are possible is worked out beforehand by tools/skyways.mjs: world/sky_ways.js)
import * as T from '../world/sky_terrain.js';
import { AIR, GLIDES } from '../world/sky_ways.js';

const FALL = 2.4, SPEED = 9.5, COST = 2.6;      // (the leaf, as in actors/player.js)
const [DX, DZ, DR, DY] = T.DOME;
const WAYS = {}, add = (a, b, kind, cost, o) => (WAYS[a] || (WAYS[a] = [])).push({ a, b, kind, cost, ...o });
const yAt = (x, z) => { const h = T.height(x, z); return h > -100 ? h : null; };
for (const [ax, az, bx, bz, a, b] of T.BRIDGES) { const L = Math.hypot(bx - ax, bz - az); add(a, b, 'bridge', L * 0.6, { x0: ax, z0: az, x1: bx, z1: bz }); add(b, a, 'bridge', L * 0.6, { x0: bx, z0: bz, x1: ax, z1: az }); }
for (const [a, b] of T.HOPS) {
  const L = [T.BYID[a], ...T.ISLANDS.filter(I => I.small && I.id.startsWith('stone' + a)), T.BYID[b]];
  // (onto an island: a few metres in from its edge, not its middle)
  const spot = (I, from) => { if (I.small) return { x1: I.x, z1: I.z }; const w = Math.atan2(from.z - I.z, from.x - I.x), r = T.rimAt(I, w) - 4; return { x1: I.x + Math.cos(w) * r, z1: I.z + Math.sin(w) * r }; };
  for (let i = 0; i + 1 < L.length; i++) { add(L[i].id, L[i + 1].id, 'jump', 24, spot(L[i + 1], L[i])); add(L[i + 1].id, L[i].id, 'jump', 24, spot(L[i], L[i + 1])); }
}
// (the easy ways first: bridges, rising air close by, short flights)
const far = st => Math.max(0, st - 55) * 4;
for (const [a, i, b, m, st, x0, z0, x1, z1] of AIR) add(a, b, 'air', 90 + st * 1.3 + far(st) + Math.hypot(x0 - T.UPDRAFTS[i][0], z0 - T.UPDRAFTS[i][1]) * 0.8 + (m < 10 ? 60 : 0), { i, m, st, x0, z0, x1, z1 });
// (down from the golden dome: off its south side, and land in front of the temple's steps)
add('dome', 'temple', 'down', 30, { x0: DX, z0: DZ + 8.5, x1: DX, z1: DZ + 28 });
for (const [a, b, m, st, x0, z0, x1, z1] of GLIDES) add(a, b, 'glide', 70 + st * 1.6 + far(st) + (m < 8 ? 80 : 0), { m, st, x0, z0, x1, z1 });

export class SkyGuide {
  constructor(app, era) { this.app = app; this.E = era; this.reset(); }
  reset() { this.at = null; this.plan = null; this.key = ''; this.step = 0; this.over = false; this.wait = 0; }
  // the isle a place belongs to ('dome': on top of the temple)
  nodeOf(x, z, y) {
    if (y !== undefined && y > DY - 6 && Math.hypot(x - DX, z - DZ) < DR + 2) return 'dome';
    const h = T.islandAt(x, z); if (h) return h.I.id;
    let best = null, bd = 34; for (const I of T.ISLANDS) { const d = Math.hypot(x - I.x, z - I.z) - I.r; if (d < bd) { bd = d; best = I.id; } }
    return best;
  }
  // may this way be taken now?
  open(e) {
    if (e.i !== undefined && !(T.DRAFT_ON[e.i] > 0.5 && T.DRAFT_GLOOM[e.i] < 0.5)) return false;
    return !(e.b === 'storm' && this.H && this.H.raging);
  }
  // the bridges of wind that stand now
  winds() {
    const L = [], H = this.H; if (!H || !H.shrines) return L;
    for (const id in H.shrines) { const S = H.shrines[id], B = S.bridge; if (!B || !(B.grow > 0.98)) continue; const a = id, b = S.info.bridge, c = B.L * 0.6; L.push({ a, b, kind: 'bridge', cost: c, x0: B.ax, z0: B.az, x1: B.bx, z1: B.bz }, { a: b, b: a, kind: 'bridge', cost: c, x0: B.bx, z0: B.bz, x1: B.ax, z1: B.az }); }
    return L;
  }
  route(from, goal) {
    const W = this.winds(), dist = { [from]: 0 }, by = {}, done = new Set();
    for (;;) {
      let a = null; for (const k in dist) if (!done.has(k) && (a === null || dist[k] < dist[a])) a = k;
      if (a === null) return null; if (a === goal) break; done.add(a); const A = T.BYID[a];
      const go = e => { if (done.has(e.b) || !this.open(e)) return; const B = T.BYID[e.b], c = dist[a] + e.cost + (A && B ? Math.hypot(A.x - B.x, A.z - B.z) * 0.2 : 0); if (dist[e.b] === undefined || c < dist[e.b]) { dist[e.b] = c; by[e.b] = e; } };
      for (const e of WAYS[a] || []) go(e); for (const e of W) if (e.a === a) go(e);
    }
    const L = []; for (let k = goal; k !== from; k = by[k].a) L.unshift(by[k]); return L;
  }
  // t: where the quest wants him [x, z, y?]. Gives back where to go now: [x, z, y, words, kind], or t itself on the last isle
  lead(t, dt = 0.016) {
    const app = this.app, P = app.player, p = P.pos; this.H = this.E.sys && this.E.sys.restore;
    if (!t || P.forceMode === 'dragon' || P.mode === 'ko') return t;
    const goal = this.nodeOf(t[0], t[1], t[2]); if (!goal) return t;
    let h = P.ground ? T.islandAt(p.x, p.z) : null; if (h && h.I.small && Math.abs(p.y - T.height(p.x, p.z)) > 1.6) h = null;      // (on a bridge over a stone)
    if (!P.ground && P.mode !== 'glide' && this.at) { const k = T.islandAt(p.x, p.z); if (k && k.I.id === this.at && p.y - T.height(p.x, p.z) < 5) h = k; }      // (a hop on his own isle is not a flight)
    const here = !P.ground && !h ? null : p.y > DY - 10 && Math.hypot(p.x - DX, p.z - DZ) < DR + 1.5 ? 'dome' : h ? h.I.id : null;
    if (here) { this.at = here; this.over = false; } else if (!this.at) this.at = this.nodeOf(p.x, p.z, p.y);
    if (!this.at) return t;
    // think again when he has come to another isle, when the quest's place has moved, and now and then
    this.wait -= dt; const key = this.at + '>' + goal; if (key !== this.key || (this.wait <= 0 && here)) { this.key = key; this.wait = 1; this.on = null; this.plan = this.at === goal ? [] : this.route(this.at, goal); }
    if (!this.plan || !this.plan.length) return t;
    return this[this.plan[0].kind](this.plan[0], p, P, !!here);
  }
  // first to the middle of its near end, a little in front of the posts, and from there to the other side
  bridge(e, p, P, here) {
    const dx = e.x1 - e.x0, dz = e.z1 - e.z0, L = Math.hypot(dx, dz) || 1, s = ((p.x - e.x0) * dx + (p.z - e.z0) * dz) / L, q = Math.abs((p.x - e.x0) * dz - (p.z - e.z0) * dx) / L;
    const own = here || (T.islandAt(p.x, p.z) || { I: {} }).I.id === this.at;
    if (q < 1.1 && s > -4.5) this.on = e; else if (own && (q > 2.4 || s < -7 || (q > 1.3 && s > -1.2))) this.on = null;      // (beside the posts, outside the rope: back to its end)
    const go = this.on === e || !own, x = go ? e.x1 : e.x0 - dx / L * 2.5, z = go ? e.z1 : e.z0 - dz / L * 2.5; return [x, z, (yAt(x, z) ?? p.y) + 2.5, 'Bridge', 'bridge'];
  }
  jump(e, p) { return [e.x1, e.z1, (yAt(e.x1, e.z1) ?? p.y) + 1.4, 'Stepping stone', 'jump']; }
  air(e, p, P, here) {
    const [ux, uz, r, top] = T.UPDRAFTS[e.i], d = Math.hypot(p.x - ux, p.z - uz), ground = e.b === 'dome' ? DY : yAt(e.x1, e.z1) ?? T.BYID[e.b].y;
    const need = Math.min(top - 13, ground + Math.hypot(e.x1 - ux, e.z1 - uz) / SPEED * FALL + Math.min(16, e.m * 0.6));      // (from this height the leaf gets there)
    if (!here && (this.over || (d < r * 2 && p.y >= need))) { this.over = true; return [e.x1, e.z1, ground + 2, 'Glide', 'glide']; }
    if (!here && d < r * 1.5) return [ux, uz, need + 4, 'Up', 'up'];
    return [ux, uz, Math.max(p.y + 1.5, (yAt(e.x0, e.z0) ?? p.y) + 3), this.breath(e, P, here && d < 34) || 'Rising air', 'air'];
  }
  glide(e, p, P, here) {
    const ground = yAt(e.x1, e.z1) ?? T.BYID[e.b].y, d = Math.hypot(p.x - e.x1, p.z - e.z1);
    if (!here || (p.y + 2.9 - d / SPEED * FALL - ground > 3 && d / SPEED * COST < 84)) return [e.x1, e.z1, ground + 2, 'Glide', 'glide'];
    return [e.x0, e.z0, (yAt(e.x0, e.z0) ?? p.y) + 2.5, this.breath(e, P, here && Math.hypot(p.x - e.x0, p.z - e.z0) < 16) || 'Jump off here', 'edge'];
  }
  down(e, p, P, here) { return here ? [e.x0, e.z0, DY - 1, 'Jump off here', 'edge'] : [e.x1, e.z1, (yAt(e.x1, e.z1) ?? p.y) + 2, 'Glide', 'glide']; }
  // out of breath, right before a long flight
  breath(e, P, near) { return near && P.st < Math.min(e.st + 6, P.maxSt * 0.95) ? 'Catch your breath' : ''; }
  // the whole way for the map: a list of [x, z, 'air' where a column of rising air carries him up]
  points(t) {
    const L = [], P = this.app.player.pos; if (!t || !this.plan || !this.plan.length || this.nodeOf(t[0], t[1], t[2]) !== this.plan[this.plan.length - 1].b) return L;
    L.push([P.x, P.z]); for (const e of this.plan) { if (e.kind === 'air') { const U = T.UPDRAFTS[e.i]; L.push([U[0], U[1], 'air']); } else if (e.x0 !== undefined) L.push([e.x0, e.z0]); L.push([e.x1, e.z1]); } L.push([t[0], t[1]]); return L;
  }
}
