// The way from isle to isle (Year 0). The quest marker does not point across the open sky: it leads Sprig there, over
// the next bridge, from stone to stone, into the rising air, up in it, and down to where the leaf can land.
// (which flights are possible is worked out beforehand by tools/skyways.mjs: world/sky_ways.js)
import * as T from '../world/sky_terrain.js';
import { AIR, GLIDES } from '../world/sky_ways.js';

const FALL = 2.4, SPEED = 9.5, COST = 2.6, RISE = 0.06, HOP = 2.3;      // (the leaf, as in actors/player.js; stamina for a metre of rising; how high a stone may be to jump up on it)
const [DX, DZ, DR, DY] = T.DOME;
const WAYS = {}, add = (a, b, kind, cost, o) => (WAYS[a] || (WAYS[a] = [])).push({ a, b, kind, cost, ...o });
const yAt = (x, z) => { const h = T.height(x, z); return h > -100 ? h : null; };
for (const [ax, az, bx, bz, a, b] of T.BRIDGES) { const L = Math.hypot(bx - ax, bz - az); add(a, b, 'bridge', L * 0.6, { x0: ax, z0: az, x1: bx, z1: bz }); add(b, a, 'bridge', L * 0.6, { x0: bx, z0: bz, x1: ax, z1: az }); }
for (const [a, b] of T.HOPS) {
  const L = [T.BYID[a], ...T.ISLANDS.filter(I => I.small && I.id.startsWith('stone' + a)), T.BYID[b]];
  // (onto an island: a few metres in from its edge, not its middle)
  const spot = (I, from) => { if (I.small) return { x1: I.x, z1: I.z }; const w = Math.atan2(from.z - I.z, from.x - I.x), r = T.rimAt(I, w) - 4; return { x1: I.x + Math.cos(w) * r, z1: I.z + Math.sin(w) * r }; };
  const hop = (A, B) => { const s = spot(B, A), o = spot(A, B); if (yAt(s.x1, s.z1) - yAt(o.x1, o.z1) < HOP) add(A.id, B.id, 'jump', 24, s); };
  for (let i = 0; i + 1 < L.length; i++) { hop(L[i], L[i + 1]); hop(L[i + 1], L[i]); }
}
// (the easy ways first: bridges, rising air close by, short flights)
const far = st => Math.max(0, st - 55) * 4;
for (const [a, i, b, m, st, x0, z0, x1, z1] of AIR) add(a, b, 'air', 90 + st * 1.3 + far(st) + Math.hypot(x0 - T.UPDRAFTS[i][0], z0 - T.UPDRAFTS[i][1]) * 0.8 + (m < 10 ? 60 : 0), { i, m, st, x0, z0, x1, z1 });
// (down from the golden dome: off the side where the Keepers' Stair ends, and land there, in front of the temple's steps)
{ const D = T.KEEPERS.discs[1], a = T.KEEPERS.end; add('dome', 'temple', 'down', 30, { x0: DX + Math.cos(a) * 8.5, z0: DZ + Math.sin(a) * 8.5, x1: D[0], z1: D[1] }); }
for (const [a, b, m, st, x0, z0, x1, z1] of GLIDES) add(a, b, 'glide', 70 + st * 1.6 + far(st) + (m < 8 ? 80 : 0), { m, st, x0, z0, x1, z1 });
// a good place to come down on an isle: as near to (x, z) as can be, but m metres or more from its edge
const inland = (id, x, z, m = 24) => { const I = T.BYID[id]; if (!I || I.small) return [x, z]; const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz), r = Math.max(0, T.rimAt(I, Math.atan2(dz, dx)) - Math.min(m, I.r * 0.5)), k = d > r ? r / d : 1; return [I.x + dx * k, I.z + dz * k]; };

export class SkyGuide {
  constructor(app, era) { this.app = app; this.E = era; this.reset(); }
  reset() { this.at = null; this.plan = null; this.key = ''; this.on = null; this.wait = 0; this.fly(null); }
  // what he is doing in the air: over = high enough in the rising air, back = too tired for the flight, sky = he has come to an isle and is still up in the air, spot = where to land there
  fly(e) { this.leg = e; this.over = false; this.back = false; this.sky = false; this.spot = null; }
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
  // is he on a bridge? (it may pass high over another isle)
  deck(p) {
    const on = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), s = ((p.x - ax) * dx + (p.z - az) * dz) / L; return s > 0 && s < L && Math.abs((p.x - ax) * dz - (p.z - az) * dx) / L < 2.4; };
    return T.BRIDGES.some(B => on(B[0], B[1], B[2], B[3])) || this.winds().some(e => on(e.x0, e.z0, e.x1, e.z1));
  }
  // t: where the quest wants him [x, z, y?]. Gives back where to go now: [x, z, y, words, kind], or t itself on the last isle
  lead(t, dt = 0.016) {
    const app = this.app, P = app.player, p = P.pos; this.H = this.E.sys && this.E.sys.restore;
    if (!t || P.forceMode === 'dragon' || P.mode === 'ko') return t;
    if (t[4] && Math.hypot(p.x - t[0], p.z - t[1]) < 140) return t;      // (the story shows this bit of the way itself: the Wind Stair)
    const goal = this.nodeOf(t[0], t[1], t[2]); if (!goal) return t;
    // which isle is he on? (null: on none, or up in the air)
    const under = T.islandAt(p.x, p.z), I = under && under.I, up = I ? p.y - T.height(p.x, p.z) : 0, dome = p.y > DY - 10 && Math.hypot(p.x - DX, p.z - DZ) < DR + 1.5; let here = null;
    if (P.ground) here = dome ? 'dome' : I && !(Math.abs(up) > 1.6 && (I.small || this.deck(p))) ? I.id : null;
    else if (P.mode !== 'glide' && this.at && I && I.id === this.at && up < 5) here = dome ? 'dome' : I.id;      // (a hop on his own isle is not a flight)
    if (here) { this.at = here; this.fly(this.leg); } else if (!this.at) this.at = this.nodeOf(p.x, p.z, p.y);
    if (!this.at) return t;
    // under the leaf, and an isle of the way lies below him: he has come to it, even if he is still up in the air
    if (!here && P.mode === 'glide' && I && !I.small && I.id !== this.at && this.at !== 'dome' && up > 1 && (I.id === goal || (this.plan || []).some(e => e.b === I.id && e !== this.plan[this.plan.length - 1]))) { this.at = I.id; this.fly(null); this.sky = true; }
    // think again when he has come to another isle, when the quest's place has moved, and now and then
    this.wait -= dt; const key = this.at + '>' + goal; if (key !== this.key || (this.wait <= 0 && here)) { this.key = key; this.wait = 1; this.on = null; this.plan = this.at === goal ? [] : this.route(this.at, goal); }
    if (!this.plan || !this.plan.length) return this.at === 'temple' ? this.stair(t, p, !!here) : t;
    const e = this.plan[0]; if (e !== this.leg) { const sky = this.sky; this.fly(e); this.sky = sky; }
    if (this.sky && !here) { if (this.ready(e, p, P)) this.sky = false; else return this.land(e, p, P); }
    return this[e.kind](e, p, P, !!here);
  }
  // still up in the air over an isle: is it high enough, and he strong enough, to fly straight on?
  ready(e, p, P) {
    if (e.kind !== 'air' && e.kind !== 'glide') return false;
    if (e.kind === 'glide') { const d = Math.hypot(p.x - e.x1, p.z - e.z1); return p.y - d / SPEED * FALL - (yAt(e.x1, e.z1) ?? 0) > 6 && d / SPEED * COST < P.st - 10; }
    const [ux, uz, , top] = T.UPDRAFTS[e.i], d = Math.hypot(p.x - ux, p.z - uz), y = p.y - d / SPEED * FALL; return d < 130 && y > (yAt(e.x0, e.z0) ?? p.y) + 2 && P.st - d / SPEED * COST - Math.max(0, top - 13 - y) * RISE - Math.hypot(e.x1 - ux, e.z1 - uz) / SPEED * COST > 12;
  }
  // no: down onto the grass, near the next way if the leaf reaches that far, and never close to the edge
  land(e, p, P) {
    if (!this.spot) {
      const id = this.at, near = inland(id, p.x, p.z), next = inland(id, e.x0 ?? e.x1, e.z0 ?? e.z1), d = Math.hypot(next[0] - p.x, next[1] - p.z); let ok = d / SPEED * COST < P.st - 8 && p.y - d / SPEED * FALL > (yAt(...next) ?? 1e9) + 4;
      for (let k = 1; ok && k < 9; k++) { const h = T.islandAt(p.x + (next[0] - p.x) * k / 9, p.z + (next[1] - p.z) * k / 9); if (!h || h.I.id !== id) ok = false; }
      this.spot = ok ? next : near;
    }
    const [x, z] = this.spot; return [x, z, (yAt(x, z) ?? p.y) + 2, 'Land here', 'land'];
  }
  // up to the temple: by the Keepers' Stair, and then up the last steps between two of its columns
  stair(t, p, here) {
    const K = T.KEEPERS, r = Math.hypot(p.x - K.x, p.z - K.z), r1 = Math.hypot(t[0] - K.x, t[1] - K.z); if (r1 > 19 || (t[2] ?? T.height(t[0], t[1])) < K.top - 4) return t;
    if (p.y > K.top - 2.5) {
      if (r1 > 12.8 || p.y > K.top + 2.6 || r > 24) return t; const c = Math.cos(K.end), s = Math.sin(K.end), side = Math.abs((p.x - K.x) * s - (p.z - K.z) * c), out = (p.x - K.x) * c + (p.z - K.z) * s;
      if (out > 0 && side < 1.7) return [K.x + c * 11, K.z + s * 11, K.top + 5, 'Stairs', 'walk'];      // (in front of them, or on them)
      // round the rock's flat top to them
      const a = Math.atan2(p.z - K.z, p.x - K.x), d = Math.atan2(Math.sin(K.end - a), Math.cos(K.end - a)), k = a + Math.max(-0.6, Math.min(0.6, d)), R = Math.abs(d) < 0.3 ? 20.3 : 17.6; return [K.x + Math.cos(k) * R, K.z + Math.sin(k) * R, K.top + 2, 'Stairs', 'walk'];
    }
    const N = T.stairNear(p.x, p.z), on = here && N && N.d < 3.2 && Math.abs(p.y - N.y) < 1.6, q = T.stairAt(on ? Math.min(K.total, N.s + 7) : 0); return [q[0], q[1], q[2] + 2, 'Stairs', 'walk'];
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
    const [ux, uz, r, top] = T.UPDRAFTS[e.i], d = Math.hypot(p.x - ux, p.z - uz), ground = e.b === 'dome' ? DY : yAt(e.x1, e.z1) ?? T.BYID[e.b].y, L = Math.hypot(e.x1 - ux, e.z1 - uz);
    const need = Math.min(top - 13, ground + L / SPEED * FALL + Math.min(16, e.m * 0.6));      // (from this height the leaf gets there)
    if (!here && !this.over && d < r * 2) {
      // (too tired for what is left of the flight: back to the grass first)
      if (P.st < Math.min(P.maxSt * 0.9, Math.max(0, need - p.y) * RISE + L / SPEED * COST + 4)) this.back = true; else if (p.y >= need) this.over = true;
    }
    if (!here && this.over) { const [x, z] = e.b === 'dome' ? [e.x1, e.z1] : inland(e.b, e.x1, e.z1); return [x, z, (e.b === 'dome' ? DY : yAt(x, z) ?? ground) + 2, 'Glide', 'glide']; }
    if (!here && this.back) { const [x, z] = inland(e.a, e.x0, e.z0, 14); return [x, z, (yAt(x, z) ?? p.y) + 2, 'Catch your breath', 'land']; }
    if (!here && d < r * 1.5) return [ux, uz, need + 4, 'Up', 'up'];
    return [ux, uz, Math.max(p.y + 1.5, (yAt(e.x0, e.z0) ?? p.y) + 3), this.breath(e, P, here && d < 34) || 'Rising air', 'air'];
  }
  glide(e, p, P, here) {
    const ground = yAt(e.x1, e.z1) ?? T.BYID[e.b].y, d = Math.hypot(p.x - e.x1, p.z - e.z1), [x, z] = inland(e.b, e.x1, e.z1);
    if (!here || (p.y + 2.9 - d / SPEED * FALL - ground > 3 && d / SPEED * COST < Math.min(84, P.st - 4))) return [x, z, (yAt(x, z) ?? ground) + 2, 'Glide', 'glide'];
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
