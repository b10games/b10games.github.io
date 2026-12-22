// The special moves (Q), one for each weapon, each with a bigger version from level 3 on. What the player reads about
// them is in arms.js; the shapes of light, ice, water and wind are in world/spellfx.js. A special has a pose for Sprig
// (a timeline like those in movesets.js), a step that runs while Sprig does it, and often something that stays behind
// and goes on by itself for a while: a garden, a whirlwind, a clock, a dome of silence.
import { THREE, clamp, lerp, damp, dampAngle, smooth, rand, glowMat, worldMat, TAU } from '../core/engine.js';
import { timeline, sampleKeys } from './movesets.js';
import { crescentGeo } from '../actors/weapon_models.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), DR = Math.PI / 180;
const once = (A, name, when, fn) => { if (when && !A.done[name]) { A.done[name] = true; fn(); } };
const isBoss = (e) => e.kind === 'boss', heavy = (e) => isBoss(e) || !!(e.K && e.K.elite);

// several strokes one after another: raise, strike, hold (up/down for a hammer, side to side for a bell)
function strokes(n, raise, strike, o = {}) {
  const K = [{ u: 0, a: o.from || [-40, 40], tw: -0.2 }];
  for (let i = 0; i < n; i++) { const s = o.swing && i % 2 ? -1 : 1, u = i / n, d = 1 / n; K.push({ u: u + d * 0.44, a: [raise[0] * s, raise[1]], tw: -0.5 * s * (o.swing ? 1 : 0), le: o.swing ? -0.05 : -0.38, bo: 0.1 }, { u: u + d * 0.7, a: [strike[0] * s, strike[1]], tw: 0.6 * s * (o.swing ? 1 : 0), le: o.swing ? 0.15 : 0.66, bo: o.swing ? 0 : -0.15, s: 1 }); }
  K.push({ u: 1, a: [strike[0] * 0.8, strike[1]], le: 0.2, bo: -0.04 }); return timeline(K);
}
const at = (i, n) => (i + 0.69) / n;

const SP = {
  // ---------- Bramble Line / Bramble Grove ----------
  sproutblade: {
    dur: 0.82, trail: [0.28, 0.42],
    K: timeline([{ u: 0, a: [0, 20], bo: 0.05 }, { u: 0.28, a: [0, 115], le: -0.25, bo: 0.05 }, { u: 0.4, a: [0, -82], le: 0.6, bo: -0.14, s: 1 }, { u: 0.75, a: [0, -82], le: 0.6, bo: -0.14 }, { u: 1, a: [0, -42], le: 0.15, bo: 0 }]),
    step(S, A, u) {
      once(A, 'go', u >= 0.36, () => {
        const P = S.P, C = S.C, hits = new Map(), lines = S.evo ? [-0.42, 0, 0.42] : [0], max = S.evo ? 4 : 3;
        for (const o of lines) { const yaw = P.yaw + o, fx = Math.sin(yaw), fz = Math.cos(yaw); for (let i = 0; i < 9; i++) C.rootQ.push({ at: C.time + i * 0.045, x: P.pos.x + fx * (1.7 + i * 1.55), z: P.pos.z + fz * (1.7 + i * 1.55), i, yaw, hits, max }); }
        S.g.cam.shake(0.18); S.fx.burst('leaf', P.pos.x + Math.sin(P.yaw), P.pos.y + 0.3, P.pos.z + Math.cos(P.yaw), 10, 3, { up: 0.8 });
      });
    }
  },
  // ---------- Anvil Song ----------
  oldfaithful: {
    dur: 1.75, durE: 2.35, trail: [0, 1],
    start(S, A) { A.n = S.evo ? 4 : 3; A.K = strokes(A.n, [0, 160], [0, -52]); const p = S.ahead(1.7); A.at = p; const m = S.g3(S.sfx.G.anvil, '#ffb040', 0.55); m.position.copy(p); m.rotation.y = S.P.yaw + 0.5; m.scale.setScalar(0.01); A.anvil = S.sfx.add({ m, life: A.dur + 0.4, tick: (u, dt) => { const k = Math.min(1, u * 8) * (1 - smooth(0.86, 1, u)); A.bump = damp(A.bump || 0, 0, 9, dt); m.scale.set(1 + A.bump * 0.2, k * (1 - A.bump * 0.3), 1 + A.bump * 0.2).multiplyScalar(1.05); m.material.opacity = (0.4 + A.bump) * k; }, free: () => m.material.dispose() }); },
    step(S, A, u) { for (let i = 0; i < A.n; i++) once(A, 'b' + i, u >= at(i, A.n), () => { const p = A.at, last = S.evo && i === 3, R = last ? 13 : 4.4 + i * 1.7; A.bump = 1; S.sfx.crack(p.x, p.y, p.z, { r: 2.6 + i * 0.9 + (last ? 3 : 0), color: '#ffb060' }); S.sfx.ring(p.x, p.y, p.z, { r: R, color: '#ffc070', life: 0.4 + R * 0.02, width: 0.5 }); S.wave(p, { R, T: 0.3 + R * 0.02, dmg: last ? 1.4 : 0.55 + i * 0.14, stagger: 70, knock: last ? 8 : 1, launch: last ? 9 : 2, daze: last ? 0 : 1.4 }); S.fx.burst('spark', p.x, p.y + 0.9, p.z, 20, 8, { col: [3.2, 2, 0.8], up: 0.7 }); S.fx.ring('dust', p.x, p.y + 0.1, p.z, 0.8, 16, 6 + i, { vy: 0.6 }); S.g.cam.shake(0.3 + i * 0.12); S.C.hitstop = Math.max(S.C.hitstop, 0.05); S.g.bus.emit('anvilSong', { i, last }); }); }
  },
  // ---------- Wildfire Waltz ----------
  cinderbriar: {
    dur: 9, trail: [0, 1], safe: true,
    start(S, A) { A.n = S.evo ? 5 : 3; A.i = -1; A.t1 = 0; A.seen = new Map(); A.id = 'w' + S.C.time; A.fires = []; },
    step(S, A, u, dt) {
      const P = S.P, C = S.C; A.t1 -= dt; P.iframes = Math.max(P.iframes, 0.12);
      if (A.t1 <= 0) {
        A.i++; if (A.i >= A.n) { A.drive = null; if (S.evo) A.fires.forEach((f, i) => S.later(0.12 + i * 0.05, () => { if (f.gone) return; f.gone = true; S.sfx.flash(f.x, f.y + 0.6, f.z, '#ff9a4a', 3.2); S.sfx.flame(f.x, f.y - 0.1, f.z, { s: 2.6, life: 0.55 }); S.fx.burst('ember', f.x, f.y + 0.4, f.z, 14, 6, { up: 0.8, scale: 2 }); if (i % 2 === 0) { S.sfx.ring(f.x, f.y, f.z, { r: 2.8, color: '#ff8a3a', life: 0.32 }); S.g.cam.shake(0.1); S.g.bus.emit('fireBurst', { at: f, i }); } for (const e of C.near(f.x, f.z, 2.4)) if (!f.set.has(e) && (A.boom || (A.boom = new Map())).get(e) !== 3) { A.boom.set(e, (A.boom.get(e) || 0) + 1); C.dot(e, S.arm.dmg * 0.7, 'fire', 'big'); } })); S.done(A); return; }
        // the next partner: the nearest creature not danced with yet
        let best = null, bs = 1e9; for (const e of C.near(P.pos.x, P.pos.z, 12)) { const s = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) + (A.seen.get(e) || 0) * 30; if (s < bs && Math.abs(e.pos.y - P.pos.y) < 4) { bs = s; best = e; } }
        const w = C.wish() || new V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), d = best ? new V(best.pos.x - P.pos.x, 0, best.pos.z - P.pos.z) : w.clone(), L = best ? d.length() + 2.4 : 6; if (d.lengthSq() < 1e-4) d.copy(w); d.normalize(); if (best) A.seen.set(best, (A.seen.get(best) || 0) + 1);
        A.dir = d; A.t1 = A.seg = clamp(L / 30, 0.12, 0.42); A.drive = d.clone().multiplyScalar(L / A.seg); A.face = Math.atan2(d.x, d.z); P.yaw = A.face; A.hit = new Set(); A.drop = 0; S.sfx.shadow(P.pos.x, P.pos.y, P.pos.z, P.yaw, '#ff8a3a', 0.4); S.g.bus.emit('waltz', { i: A.i });
      }
      // fire springs up behind
      A.drop -= dt; if (A.drop <= 0) { A.drop = 0.036; A.fires.push(S.fire(P.pos.x, P.pos.z, S.evo ? 2.6 : 3.4)); }
      C.sweep(A, 2.1, 360, { dmg: 1.5, knock: 3, stagger: 26, launch: 3, stop: 0.05, shake: 0.12, parry: true, tall: 1 });
      const q = 1 - A.t1 / A.seg, side = A.i % 2 ? 1 : -1; S.pose(A, [0, lerp(-130, 110, q) * side * -1, 12, 1.1, 0, 0, 0, 0, 0, 0, 1, 0.7 * side * (q - 0.5), 0.3, 0]);
      S.fx.one('ember', P.pos.x + rand(-0.4, 0.4), P.pos.y + rand(0.2, 1.1), P.pos.z + rand(-0.4, 0.4), 0, 1.5, 0, { scale: 2 });
    }
  },
  // ---------- Mother's Garden ----------
  mossmother: {
    dur: 0.95, trail: [0.2, 0.5],
    K: timeline([{ u: 0, a: [0, 90], p: [-0.06, 0.8, 0.5] }, { u: 0.3, a: [0, 90], p: [-0.06, 1.35, 0.45], le: -0.15, bo: 0.12 }, { u: 0.46, a: [0, 90], p: [-0.06, 0.62, 0.55], le: 0.3, bo: -0.12, s: 1 }, { u: 1, a: [0, 88], p: [-0.06, 0.72, 0.52], le: 0.05, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.44, () => S.garden()); }
  },
  // ---------- Moonrise ----------
  harvestmoon: {
    dur: 0.72, trail: [0.26, 0.7],
    K: timeline([{ u: 0, a: [-60, 16], tw: -0.4 }, { u: 0.3, a: [-168, 30], tw: -1.05, le: 0.12, bo: -0.08 }, { u: 0.62, a: [130, 10], e: 1.2, tw: 1.05, le: 0.2, bo: 0.02, s: 1 }, { u: 1, a: [105, -10], tw: 0.6, le: 0.05 }]),
    step(S, A, u) { once(A, 'go', u >= 0.44, () => { S.moon(1); if (S.evo) S.moon(-1); S.g.cam.shake(0.15); }); }
  },
  // ---------- High Tide ----------
  tidebreaker: {
    dur: 0.95, trail: [0.26, 0.6],
    K: timeline([{ u: 0, a: [80, -10], tw: 0.4 }, { u: 0.34, a: [170, -52], tw: 1.0, le: 0.35, bo: -0.16 }, { u: 0.56, a: [-30, 74], e: 1.15, tw: -0.6, le: -0.2, bo: 0.1, s: 1 }, { u: 1, a: [-50, 50], tw: -0.3, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.42, () => { S.tide(A.face); S.g.cam.shake(0.3); }); }
  },
  // ---------- Little Cyclone ----------
  galecaller: {
    dur: 0.8, trail: [0.05, 0.6],
    K: timeline([{ u: 0, a: [-90, 20], p: [-0.06, 1.0, 0.3] }, { u: 0.1, a: [-60, 12], p: [0, 1.42, 0.05], bo: 0.05 }, { u: 0.5, a: [500, 12], p: [0, 1.42, 0.05], bo: 0.1 }, { u: 0.64, a: [720, -10], p: [-0.05, 0.8, 0.75], le: 0.3, bo: -0.04, s: 1 }, { u: 1, a: [720, 10], p: [-0.06, 0.76, 0.5], le: 0.05, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.56, () => S.cyclone(A.face)); }
  },
  // ---------- Thunderstep ----------
  skysplitter: {
    dur: 9, trail: [2, 3], safe: true,
    start(S, A) { A.n = S.evo ? 9 : 5; A.i = 0; A.next = 0.16; A.count = new Map(); A.from = null; S.fx.burst('spark', S.P.pos.x, S.P.pos.y + 0.6, S.P.pos.z, 20, 6, { col: [3, 2.7, 1.2] }); S.sfx.flash(S.P.pos.x, S.P.pos.y + 0.7, S.P.pos.z, '#fff0a0', 3.4); },
    step(S, A, u, dt) {
      const P = S.P, C = S.C, g = S.g; P.iframes = Math.max(P.iframes, 0.2); A.next -= dt; S.pose(A, [0, 0, 110, 1, 0, 0, 0, 0, 0, 0, 1, 0, -0.2, 0.05]); A.pose.trail = 0;
      if (A.t > 0.12) { P.vel.set(0, 0, 0); A.fall = 0; if (P.rig.root.visible) { P.rig.root.visible = P.rig.tailMesh.visible = false; } const y = P.pos.y + 0.7; S.fx.one('star', P.pos.x, y, P.pos.z, 0, 0, 0, { life: 0.12, scale: 3.4, col: [3, 2.8, 1.6] }); }
      if (A.next > 0) return;
      let best = null, bs = 1e9; if (A.i < A.n) for (const e of C.near(P.pos.x, P.pos.z, 13)) { const c = A.count.get(e) || 0; if (c >= 2) continue; const s = e.pos.distanceTo(P.pos) + c * 40; if (s < bs) { bs = s; best = e; } }
      const from = new V(P.pos.x, P.pos.y + 0.7, P.pos.z);
      if (!best) { if (!A.i) { const w = C.wish() || new V(Math.sin(A.face), 0, Math.cos(A.face)); S.jumpTo(P.pos.x + w.x * 8, P.pos.z + w.z * 8, P.pos.y); S.sfx.bolt(from, new V(P.pos.x, P.pos.y + 0.7, P.pos.z), { color: '#ffe98a' }); g.bus.emit('zap', { hero: true }); } this.finish(S, A); S.done(A); return; }
      A.next = 0.115; A.i++; A.count.set(best, (A.count.get(best) || 0) + 1); const d = new V(best.pos.x - P.pos.x, 0, best.pos.z - P.pos.z); if (d.lengthSq() < 0.01) d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); d.normalize(); P.yaw = A.face = Math.atan2(d.x, d.z);
      S.jumpTo(best.pos.x + d.x * (best.r + 1.1), best.pos.z + d.z * (best.r + 1.1), best.pos.y); const mid = new V(best.pos.x, best.pos.y + C.topOf(best) * 0.5, best.pos.z); S.sfx.bolt(from, mid, { color: '#ffe98a', width: 0.1, life: 0.26 }); S.sfx.bolt(mid, new V(P.pos.x, P.pos.y + 0.7, P.pos.z), { color: '#ffe98a', width: 0.1, life: 0.26 });
      C.strike(best, { dmg: 2.2, knock: 2, stagger: 30, launch: 3, stop: 0.045, shake: 0.16, big: true }, d); g.bus.emit('zap', { hero: true, i: A.i });
    },
    finish(S, A) { const P = S.P; P.rig.root.visible = P.rig.tailMesh.visible = true; P.rig.tailInit = false; A.fall = undefined; S.sfx.flash(P.pos.x, P.pos.y + 0.7, P.pos.z, '#fff0a0', 3); if (S.evo) { let i = 0; for (const e of A.count.keys()) S.later(0.15 + i++ * 0.08, () => { if (!e.alive || e.state === 'dying') return; const b = new V(e.pos.x, e.pos.y + 0.2, e.pos.z); S.sfx.bolt(new V(b.x + rand(-2, 2), b.y + 17, b.z + rand(-2, 2)), b, { color: '#fff0b0', width: 0.2, life: 0.32, amp: 0.05, forks: 4 }); S.sfx.ring(b.x, b.y, b.z, { r: 2.6, color: '#ffe14a', life: 0.3 }); S.C.dot(e, S.arm.dmg * 1.5, 'storm', 'big'); S.g.cam.shake(0.2); S.g.bus.emit('thunder', { at: e.pos }); }); } },
    stop(S, A) { S.P.rig.root.visible = S.P.rig.tailMesh.visible = true; }
  },
  // ---------- Daybreak ----------
  firstray: {
    dur: 2.0, trail: [2, 3],
    K: timeline([{ u: 0, a: [0, 0], p: [-0.3, 0.74, -0.1], tw: -0.7, le: 0.05 }, { u: 0.17, a: [0, 0], p: [-0.36, 0.76, -0.34], tw: -0.95, le: 0.1, bo: -0.08 }, { u: 0.24, a: [0, 0], p: [-0.06, 0.78, 1.05], tw: 0.4, le: 0.34, bo: -0.04, s: 1 }, { u: 0.92, a: [0, 0], p: [-0.06, 0.78, 1.02], tw: 0.35, le: 0.3 }, { u: 1, a: [0, 6], p: [-0.2, 0.72, 0.45], tw: 0, le: 0.05, bo: 0 }]),
    step(S, A, u, dt) {
      const P = S.P, C = S.C; A.target = null; const cy = Math.atan2(C.camF().x, C.camF().z); if (u > 0.2) A.face = dampAngle(A.face, cy, 2.4, dt);
      if (u < 0.22) { const t = P.wield.tip; S.fx.one('gold', t.x + rand(-1, 1), t.y + rand(-0.8, 0.8), t.z + rand(-1, 1), 0, 0, 0, { life: 0.3 }); return; }
      const L = S.evo ? 20 : 17, W = S.evo ? 1.15 : 0.6; once(A, 'go', true, () => { A.beam = S.sfx.beam(L, W, '#ffbe3c'); S.g.cam.shake(0.3); S.g.bus.emit('daybreak'); A.tk = 0; A.marked = new Set(); });
      const f = _c.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), t = P.wield.tip, m = A.beam.m; m.position.set(t.x - f.x * 0.5, t.y, t.z - f.z * 0.5); m.rotation.y = P.yaw; A.beam.set(Math.min(1, (u - 0.22) * 14) * (1 - smooth(0.86, 0.94, u))); if (u > 0.94) A.beam.dead = true;
      S.sfx.flash(t.x, t.y, t.z, '#ffe08a', 1.6 + Math.random(), 0.08); const q = Math.random() * L; S.fx.one('gold', t.x + f.x * q + rand(-W, W), t.y + rand(-W, W), t.z + f.z * q + rand(-W, W), f.x * 6, rand(0, 1), f.z * 6, { life: 0.6 });
      A.tk -= dt; if (A.tk <= 0 && u < 0.9) { A.tk = 0.135; for (const e of C.targets()) { const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, z = dx * f.x + dz * f.z, x = Math.abs(dx * f.z - dz * f.x); if (z < -0.5 || z > L + e.r || x > W + 0.4 + e.r || Math.abs(e.pos.y + C.topOf(e) * 0.5 - t.y) > W + 0.8 + C.topOf(e) * 0.5) continue; A.marked.add(e); C.dot(e, S.arm.dmg * 0.5, 'light', '', _a.copy(f), { knock: 0.8, stagger: 6 }); S.fx.burst('gold', e.pos.x, e.pos.y + C.topOf(e) * 0.5, e.pos.z, 3, 3); } S.g.cam.shake(0.05); }
      once(A, 'end', u > 0.9, () => { if (S.evo) for (const e of A.marked) if (e.alive && e.state !== 'dying') C.elem.mark(e, 2); });
    },
    stop(S, A) { if (A.beam) A.beam.dead = true; }
  },
  // ---------- Toll the Hour ----------
  oldtoll: {
    dur: 1.95, durE: 3.0, trail: [0, 1], swing: true,
    start(S, A) { A.n = S.evo ? 5 : 3; A.K = strokes(A.n, [-120, 40], [70, 52], { swing: true, from: [-60, 20] }); },
    step(S, A, u) {
      for (let i = 0; i < A.n; i++) once(A, 'b' + i, u >= at(i, A.n), () => { const p = S.P.pos.clone(); for (let k = 0; k < 2; k++) S.later(k * 0.07, () => S.sfx.ring(p.x, p.y, p.z, { r: 9.5, color: k ? '#ffd070' : '#ff8ad8', life: 0.62, width: 0.4 })); S.wave(p, { R: 9.2, T: 0.55, dmg: 0.7, stagger: 25, knock: 2, daze: 1.5 }); S.fx.ring('magic', p.x, p.y + 1.2, p.z, 0.8, 22, 13, { vy: 0.3, col: [3, 1.5, 2.6] }); S.g.cam.shake(0.22); S.g.bus.emit('toll', { i }); });
      once(A, 'roof', S.evo && u >= 0.95, () => S.bellFall());
    }
  },
  // ---------- Afterimages ----------
  neonfangs: {
    dur: 0.62, trail: [0.1, 0.6],
    K: timeline([{ u: 0, a: [-60, 20], b: [60, 20] }, { u: 0.36, a: [30, 60], b: [-30, 60], le: 0.25, bo: -0.12 }, { u: 0.56, a: [-105, 20], e: 1.3, b: [105, 20], f: 1.3, le: -0.15, bo: 0.08, s: 1 }, { u: 1, a: [-60, -10], e: 1, b: [60, -10], f: 1, le: 0, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.42, () => S.copies(S.evo ? 7 : 4)); }
  },
  // ---------- Absolute Zero ----------
  frostline: {
    dur: 1.3, trail: [0.42, 0.6],
    K: timeline([{ u: 0, a: [120, -30], e: 0.5, tw: 0.4, le: 0.15 }, { u: 0.2, a: [168, -26], e: 0.3, tw: 1.0, le: 0.4, bo: -0.16 }, { u: 0.43, a: [170, -26], e: 0.3, tw: 1.05, le: 0.44, bo: -0.18 }, { u: 0.52, a: [-115, 6], e: 1.35, tw: -0.85, le: 0.1, bo: -0.04, s: 1 }, { u: 0.86, a: [-125, 10], e: 1.3, tw: -0.8, le: 0.06 }, { u: 1, a: [-120, 14], e: 1, tw: -0.4, le: 0, bo: 0 }]),
    start(S) { S.C.slowT = Math.max(S.C.slowT, 0.62); S.g.bus.emit('inhale'); },
    step(S, A, u) { if (u < 0.43) { const P = S.P.pos, a = Math.random() * TAU, r = rand(1.5, 3); S.fx.one('mist', P.x + Math.cos(a) * r, P.y + rand(0.1, 1), P.z + Math.sin(a) * r, -Math.cos(a) * r * 1.8, 0, -Math.sin(a) * r * 1.8, { scale: 0.1, life: 0.5, col: [0.8, 0.95, 1] }); } once(A, 'go', u >= 0.46, () => S.zero(A.face)); }
  },
  // ---------- Drop the Bass ----------
  bassline: {
    dur: 9, trail: [2, 3],
    start(S, A) { S.P.vel.y = 13; S.P.ground = false; A.phase = 0; A.dur = 9; S.fx.ring('dust', S.P.pos.x, S.P.pos.y + 0.1, S.P.pos.z, 0.5, 12, 4); S.g.bus.emit('leap'); },
    step(S, A, u, dt) {
      const P = S.P; P.iframes = Math.max(P.iframes, 0.1);
      if (A.phase === 0) { S.pose(A, [0, -14, 88, 1.8, 0, 0, 0, 0, 14, 88, 1.8, 0, -0.34, 0.12]); if (P.vel.y < 1.5 || A.t > 0.6) { A.phase = 1; A.t2 = 0; } }
      else if (A.phase === 1) { A.t2 += dt; A.fall = -34; S.pose(A, [0, -10, -62, 1.6, 0, 0, 0, 0, 10, -62, 1.6, 0, 0.78, -0.1]); if (P.ground || A.t2 > 2) { A.phase = 2; A.t2 = 0; A.fall = undefined; S.drop(); } }
      else { A.t2 += dt; const k = smooth(0.2, 0.5, A.t2); S.pose(A, [0, -14, lerp(-62, -30, k), lerp(1.6, 1, k), 0, 0, 0, 0, 14, lerp(-62, -30, k), lerp(1.6, 1, k), 0, lerp(0.78, 0.15, k), lerp(-0.24, 0, k)]); if (A.t2 > 0.5) S.done(A); }
    }
  },
  // ---------- Pancake Flip ----------
  skillet: {
    dur: 0.62, trail: [0.26, 0.6],
    K: timeline([{ u: 0, a: [-20, 10] }, { u: 0.32, a: [-10, -70], le: 0.5, bo: -0.16 }, { u: 0.52, a: [0, 128], e: 1.2, le: -0.36, bo: 0.14, s: 1 }, { u: 1, a: [0, 60], e: 1, le: 0, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.4, () => S.flipAll()); }
  },
  // ---------- Rewind ----------
  secondhand: {
    dur: 0.8, trail: [0.2, 0.6],
    K: timeline([{ u: 0, a: [0, 40] }, { u: 0.34, a: [0, 90], e: 1.2, le: -0.14, bo: 0.14 }, { u: 0.52, a: [0, -80], e: 1, le: 0.4, bo: -0.12, s: 1 }, { u: 0.8, a: [0, -80], le: 0.36, bo: -0.1 }, { u: 1, a: [-30, 30], le: 0, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.46, () => S.startClock()); }
  },
  // ---------- Silence ----------
  hush: {
    dur: 0.85, trail: [0.2, 0.6],
    K: timeline([{ u: 0, a: [-60, 20], tw: -0.3 }, { u: 0.4, a: [0, 150], e: 1.1, tw: 0, le: -0.3, bo: 0.14 }, { u: 0.56, a: [0, -40], le: 0.5, bo: -0.14, s: 1 }, { u: 0.8, a: [0, -40], le: 0.46 }, { u: 1, a: [-50, 20], le: 0, bo: 0 }]),
    step(S, A, u) { once(A, 'go', u >= 0.52, () => S.silence()); }
  }
};

export class Specials {
  constructor(combat) { this.C = combat; this.g = combat.g; this.q = []; this.waves = []; this.fires = []; this.things = []; this.clock = null; this.still = null; }
  get P() { return this.g.player; } get fx() { return this.g.fx; } get sfx() { return this.C.sfx; } get arm() { return this.C.arm; } get evo() { return this.C.arm.evolved; }
  // ---------- while Sprig does it ----------
  begin(A) { const D = SP[this.arm.id] || SP.sproutblade; A.sp = D; A.dur = this.evo && D.durE ? D.durE : D.dur; A.superArmor = true; A.K = D.K; if (D.start) D.start(this, A); }
  step(A, dt) {
    const D = A.sp, u = A.u = A.t / A.dur; if (D.safe) this.P.iframes = Math.max(this.P.iframes, 0.1);
    if (A.K) { const k = sampleKeys(A.K, u, A.k1 || (A.k1 = [])), k2 = sampleKeys(A.K, Math.min(1, u + 0.03), A.k2 || (A.k2 = [])); this.P.wield.pose(A.pose, k, k2); }
    A.pose.trail = u >= D.trail[0] && u <= D.trail[1]; A.swinging = !!D.swing && u < 0.96;
    D.step.call(D, this, A, u, dt); if (u >= 1) this.done(A);
  }
  stop(A) { if (A.sp.stop) A.sp.stop(this, A); }
  done(A) { if (this.C.act === A) this.C.end(); }
  pose(A, k) { this.P.wield.pose(A.pose, k, null, 1); A.pose.trail = true; }
  // ---------- helpers ----------
  later(t, fn) { this.q.push({ at: this.C.time + t, fn }); }
  ahead(d, y) { const P = this.P, x = P.pos.x + Math.sin(P.yaw) * d, z = P.pos.z + Math.cos(P.yaw) * d, g = this.g.era.groundAt(x, z); return new V(x, Math.abs(g - P.pos.y) > 3 ? P.pos.y : g + (y || 0), z); }
  g3(geo, color, opacity = 0.6) { const m = new THREE.Mesh(geo, glowMat(color, { add: true, opacity, k: 1.6, double: true })); m.frustumCulled = false; return m; }
  // somewhere to appear: only where there is ground to stand on
  jumpTo(x, z, y) { const P = this.P, g = this.g, h = P.groundHeight(x, z, y + 2.5); if (Math.abs(h - y) > 5 || (g.era.killY !== undefined && h < g.era.killY + 1) || (g.era.waterAt(x, z) > h + 1)) return false; P.pos.set(x, h, z); P.pushOut(); return true; }
  // a front running outwards that strikes each creature once as it passes
  wave(p, o) { this.waves.push(Object.assign({ p: p.clone(), t: 0, set: new Set(), r0: 0.5 }, o)); }
  // ---------- fire on the ground ----------
  fire(x, z, life) { const f = { x, z, y: this.g.era.groundAt(x, z), t: 0, life, tick: rand(0.1, 0.4), set: new Set(), gone: false }; if (Math.abs(f.y - this.P.pos.y) > 3) f.gone = true; else { this.fires.push(f); for (let i = 0; i < 2; i++) this.sfx.flame(x + rand(-0.45, 0.45), f.y - 0.05, z + rand(-0.45, 0.45), { s: rand(0.55, 1.15), life: life * rand(0.8, 1), wait: i * 0.05 }); } return f; }
  // ---------- the garden ----------
  garden() {
    const P = this.P.pos, R = 4.9, life = this.evo ? 9 : 8, list = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; list.push([P.x + Math.sin(a) * R * 0.93, P.z + Math.cos(a) * R * 0.93, rand(1.05, 1.45), 0.02 + (i * 4 % 9) * 0.035]); }
    const F = this.sfx.flowers(list), D = this.sfx.circle('pool', R, '#8dff6a', { k: 1.1, nr: 8 }), z = { x: P.x, z: P.z, r: R, k: 0.38 }; D.at(P.x, P.y, P.z); this.C.elem.zones.push(z); this.g.cam.shake(0.2); this.fx.ring('leaf', P.x, P.y + 0.3, P.z, 1, 30, 9, { vy: 2 }); this.fx.ring('petal', P.x, P.y + 0.5, P.z, 1, 26, 7, { vy: 2.5, life: 1.6 });
    this.wave(P, { R: R + 0.5, T: 0.3, dmg: 1.4, stagger: 30, knock: 1, launch: 5 }); this.g.bus.emit('garden', { at: P.clone() }); const c = P.clone(); let heal = 0, spit = 0.6;
    this.things.push({ t: 0, end: () => { z.gone = true; F.fade(); D.fade(); }, tick: (T, dt) => {
      if (T.t > life) return false; const H = this.P, d = Math.hypot(H.pos.x - c.x, H.pos.z - c.z); if (d < R && Math.abs(H.pos.y - c.y) < 4) { heal += dt * 2.6; if (heal >= 2) { heal -= 2; this.C.heal(2, 'quiet'); this.fx.one('heal', H.pos.x + rand(-0.4, 0.4), H.pos.y + 0.2, H.pos.z + rand(-0.4, 0.4), 0, 1.4, 0, { life: 0.9 }); } }
      if (Math.random() < dt * 9) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R; this.fx.one(Math.random() < 0.5 ? 'petal' : 'heal', c.x + Math.cos(a) * r, c.y + 0.2, c.z + Math.sin(a) * r, 0, 0.9, 0, { life: 1.6 }); }
      if (this.evo) { spit -= dt; if (spit <= 0) { let best = null, bd = 12; for (const e of this.C.near(c.x, c.z, 11.5)) { const q = Math.hypot(e.pos.x - c.x, e.pos.z - c.z); if (q < bd) { bd = q; best = e; } } if (best) { spit = 0.42; const f = list[(Math.random() * 9) | 0]; this.seed(f[0], c.y + 1.9, f[1], best); } else spit = 0.2; } }
      return true; } });
  }
  seed(x, y, z, e) { const m = this.g3(this.sfx.G.sun, '#d6ff8a', 1), p = new V(x, y, z), v = new V(rand(-2, 2), 5, rand(-2, 2)); m.position.copy(p); this.g.scene.add(m); this.g.bus.emit('seedSpit'); this.things.push({ t: 0, end: () => { m.removeFromParent(); m.material.dispose(); }, tick: (T, dt) => { if (T.t > 2 || !e.alive || e.state === 'dying') return false; _a.set(e.pos.x - p.x, e.pos.y + this.C.topOf(e) * 0.5 - p.y, e.pos.z - p.z); const d = _a.length(); if (d < e.r + 0.45) { this.C.dot(e, this.arm.dmg * 0.55, 'nature'); this.fx.burst('leaf', p.x, p.y, p.z, 5, 3); return false; } v.lerp(_a.setLength(17), 1 - Math.exp(-7 * dt)); p.addScaledVector(v, dt); m.position.copy(p); this.fx.one('magic', p.x, p.y, p.z, 0, 0, 0, { life: 0.3, scale: 0.7 }); return true; } }); }
  // ---------- the moon ----------
  moon(dir) {
    const P = this.P, start = P.pos.clone(), yaw = P.yaw, far = 11.5, wide = this.evo ? 2.5 : 1.7, reach = this.evo ? 2.15 : 1.9, sx = Math.sin(yaw), cx = Math.cos(yaw), last = new V().copy(start), g = this.moonG || (this.moonG = crescentGeo(1.15, 0.42)), mat = worldMat({ color: '#fff6d6', emissive: '#ffe08a', ei: 1.1, rim: 1.4, double: true }), m = new THREE.Mesh(g, mat), halo = this.g3(g, '#ffe9a0', 0.35); halo.scale.setScalar(1.25); m.add(halo); this.g.scene.add(m); this.g.bus.emit('moonrise', { dir });
    const sets = [new Set(), new Set()], T0 = 1.55; this.things.push({ t: 0, end: () => { m.removeFromParent(); mat.dispose(); halo.material.dispose(); }, tick: (T, dt) => {
      const s = T.t / T0; if (s >= 1) { this.fx.burst('gold', m.position.x, m.position.y, m.position.z, 10, 3); return false; } const out = Math.sin(s * Math.PI), f = far * Math.pow(out, 0.8), l = dir * wide * Math.sin(s * TAU), k = smooth(0.4, 1, s), ox = start.x + (P.pos.x - start.x) * k, oz = start.z + (P.pos.z - start.z) * k;
      const x = ox + sx * f + cx * l, z = oz + cx * f - sx * l; let y = this.g.era.groundAt(x, z); if (Math.abs(y - start.y) > 4) y = start.y; m.position.set(x, damp(m.position.y || y + 1, y + 1.0, 12, dt), z); m.rotation.set(0.25 * dir, T.t * 17 * dir, 0.2);
      const set = sets[s < 0.5 ? 0 : 1]; _b.set(x - last.x, 0, z - last.z); if (_b.lengthSq() > 1e-6) _b.normalize(); last.set(x, 0, z); for (const q of this.C.near(x, z, reach)) if (!set.has(q) && Math.abs(q.pos.y - y) < 4) { set.add(q); this.C.strike(q, { dmg: 1.45, knock: s < 0.5 ? 2 : 6, stagger: 18, stop: 0.03, shake: 0.08 }, _b.clone()); }
      for (let i = 0; i < 2; i++) this.fx.one('gold', x + rand(-0.9, 0.9), m.position.y + rand(-0.2, 0.2), z + rand(-0.9, 0.9), 0, 0.3, 0, { life: 0.7 }); return true; } });
  }
  // ---------- the tide ----------
  tide(yaw) {
    const P = this.P, W = this.sfx.wave(), m = W.m, far = 16.5, sp = 11.8; let s = 2, dir = 1, turn = 0; const o = P.pos.clone(), set = new Set(), rode = new Set(); let set2 = new Set(); m.rotation.y = yaw; this.g.bus.emit('tide');
    this.things.push({ t: 0, end: () => { W.dead = true; }, tick: (T, dt) => {
      const E = this.g.era, back = dir < 0; if (turn > 0) { turn -= dt; m.rotation.y = yaw + (1 - turn / 0.4) * Math.PI; } else s += dir * sp * dt; const x = o.x + Math.sin(yaw) * s, z = o.z + Math.cos(yaw) * s; let y = E.groundAt(x, z); const w = E.waterAt(x, z); if (w > y) y = w; const over = Math.abs(y - (T.y ?? o.y)) > 5; if (over && !back) { s -= dir * sp * dt; }
      if (!over) T.y = damp(T.y ?? o.y, y, 10, dt); const end = over || (back ? s < 1.5 : s > far); const rise = Math.min(1, T.t / 0.22), sink = T.out ? 1 - (T.out += dt * 3.4) + 0 : 1; m.position.set(x, T.y - 0.15, z); m.scale.set(1, Math.max(0.01, rise * Math.max(0, sink)), 1);
      const fx = Math.sin(m.rotation.y), fz = Math.cos(m.rotation.y); for (let i = 0; i < 3; i++) { const q = rand(-4, 4); this.fx.one('splash', x + fz * q + fx * 1.2, T.y + 2.7 * sink, z - fx * q + fz * 1.2, fx * 6 + rand(-1, 1), rand(1, 4), fz * 6 + rand(-1, 1), { scale: 1.6 }); } if (Math.random() < 0.5) this.fx.one('mist', x + fz * rand(-4, 4), T.y + 1.5, z - fx * rand(-4, 4), fx * 3, 1, fz * 3, { scale: 0.35, life: 0.9 });
      if (T.out) return T.out < 1.2 ? true : false;
      for (const e of this.C.targets()) { const dx = e.pos.x - x, dz = e.pos.z - z, lx = dx * fz - dz * fx, lz = dx * fx + dz * fz; if (Math.abs(lx) > 4.3 + e.r || lz < -1.8 - e.r || lz > 2 + e.r || Math.abs(e.pos.y - T.y) > 4) continue; const S = back ? set2 : set; if (!S.has(e)) { S.add(e); this.C.strike(e, { dmg: back ? 1.2 : 1.6, knock: 0, stagger: 40, stop: 0.02, shake: 0.08 }, _b.set(fx, 0, fz).clone()); } if (!heavy(e) && e.state !== 'dying') { rode.add(e); e.vel.x = fx * sp * 1.04; e.vel.z = fz * sp * 1.04; if (e.state !== 'stagger' && e.state !== 'stunned') { e.state = 'stunned'; e.st = 0; e.dizzy = 0.35; this.C.release(e); } e.lastHit = e.t; } }
      if (end && turn <= 0) { if (this.evo && !back && !over) { dir = -1; turn = 0.4; this.g.bus.emit('tide', { back: true }); } else { T.out = 0.001; for (const e of rode) if (e.alive && e.state !== 'dying') this.C.strike(e, { dmg: 0.7, knock: back ? 2 : 8, stagger: 20, launch: 5, stop: 0, shake: 0.05 }, _b.set(fx, 0, fz).clone()); this.fx.ring('splash', x, T.y + 0.4, z, 1.5, 30, 7, { vy: 4 }); this.g.bus.emit('splash', { big: true }); this.g.cam.shake(0.2); } } return true; } });
  }
  // ---------- whirlwinds ----------
  cyclone(yaw) {
    const p0 = this.ahead(2.6), life = this.evo ? 6 : 5.2, N = this.evo ? 2 : 1, T0 = { c: p0.clone(), v: new V(Math.sin(yaw), 0, Math.cos(yaw)) }, F = [], held = new Map(); for (let i = 0; i < N; i++) F.push({ f: this.sfx.funnel(i ? '#e8ffd6' : '#d6fff4'), p: p0.clone() }); this.g.bus.emit('cyclone', { at: p0 }); let tick = 0, spread = '';
    this.things.push({ t: 0, end: () => { for (const q of F) q.f.dead = true; for (const e of held.keys()) if (e.alive && e.state !== 'dying') { e.vel.set(rand(-3, 3), 3, rand(-3, 3)); const s = this.C.elem.st(e); s.air = true; s.airY = e.pos.y; e.state = 'stagger'; e.st = 0; } }, tick: (T, dt) => {
      if (T.t > life) return false; const E = this.g.era; let best = null, bd = 15; for (const e of this.C.targets()) { if (held.has(e)) continue; const d = Math.hypot(e.pos.x - T0.c.x, e.pos.z - T0.c.z); if (d < bd) { bd = d; best = e; } } if (best) { _a.set(best.pos.x - T0.c.x, 0, best.pos.z - T0.c.z).normalize(); T0.v.lerp(_a, 1 - Math.exp(-1.8 * dt)).normalize(); }
      const nx = T0.c.x + T0.v.x * 3.9 * dt, nz = T0.c.z + T0.v.z * 3.9 * dt, gy = E.groundAt(nx, nz); if (Math.abs(gy - T0.c.y) < 3) { T0.c.set(nx, damp(T0.c.y, gy, 8, dt), nz); } else T0.v.multiplyScalar(-1);
      const grow = Math.min(1, T.t / 0.4) * (1 - smooth(life - 0.4, life, T.t)); tick -= dt; const hitNow = tick <= 0; if (hitNow) tick = 0.45;
      F.forEach((q, i) => { const a = T.t * 2.2 + i * Math.PI, o = N > 1 ? 2.1 : 0; q.p.set(T0.c.x + Math.cos(a) * o, T0.c.y, T0.c.z + Math.sin(a) * o); q.f.m.position.copy(q.p); q.f.m.scale.set(grow, Math.max(0.01, grow), grow); for (let k = 0; k < 2; k++) { const b = Math.random() * TAU, h = rand(0, 4), r = 0.5 + h * 0.4; this.fx.one(Math.random() < 0.6 ? 'leaf' : 'dust', q.p.x + Math.cos(b) * r, q.p.y + h, q.p.z + Math.sin(b) * r, -Math.sin(b) * 9, 2.5, Math.cos(b) * 9, { life: 0.6, scale: 0.6 }); }
        for (const e of this.C.near(q.p.x, q.p.z, 2.3)) { if (Math.abs(e.pos.y - q.p.y) > 7) continue; if (heavy(e) || (e.el && e.el.frozen > 0)) { if (hitNow) this.C.dot(e, this.arm.dmg * 0.55, 'air'); } else if (!held.has(e)) held.set(e, { a: Math.atan2(e.pos.z - q.p.z, e.pos.x - q.p.x), y: 0, i }); }
        // Sprig can use it too
        const P = this.P; if (!P.ground && !P.ride && (T.up || 0) < T.t && Math.hypot(P.pos.x - q.p.x, P.pos.z - q.p.z) < 1.9 && P.pos.y - q.p.y < 4 && T.t > 0.4) { T.up = T.t + 1.2; P.vel.y = 19; P.mode = 'air'; P.jumps = 1; P.airDash = true; P.rig.kick(0.4); this.fx.ring('mist', P.pos.x, P.pos.y, P.pos.z, 0.5, 6, 3, { scale: 0.2 }); this.g.bus.emit('upward'); } });
      for (const [e, h] of held) { if (!e.alive || e.state === 'dying') { held.delete(e); continue; } const q = F[h.i]; h.a += dt * 7; h.y = Math.min(3.4, h.y + dt * 4); const r = 0.9 + h.y * 0.28 + e.r * 0.3; e.pos.x = damp(e.pos.x, q.p.x + Math.cos(h.a) * r, 10, dt); e.pos.z = damp(e.pos.z, q.p.z + Math.sin(h.a) * r, 10, dt); e.pos.y = damp(e.pos.y, q.p.y + h.y, 8, dt); e.vel.set(0, 0, 0); e.yaw += dt * 9; e.state = 'stunned'; e.st = 0; e.dizzy = 0.4; this.C.release(e); if (hitNow) { this.C.dot(e, this.arm.dmg * 0.4, 'air'); if (this.evo && e.el) { if (e.el.burn > 0) spread = 'fire'; else if (e.el.chillT > 0) spread = 'ice'; } } }
      if (spread && hitNow && this.evo) { for (const e of held.keys()) this.C.elem.hit(e, { dmg: 1, el: spread, quiet: true, half: true, p: _a.set(e.pos.x, e.pos.y + 0.6, e.pos.z) }); for (const q of F) q.f.mat.uniforms.col.value.set(spread === 'fire' ? '#ff9a4a' : '#9fe0ff'); } return true; } });
  }
  // ---------- the bell of light that brings the roof down ----------
  bellFall() {
    let t = null, bd = 12; for (const e of this.C.near(this.P.pos.x, this.P.pos.z, 11)) { const d = e.pos.distanceTo(this.P.pos); if (d < bd) { bd = d; t = e; } } const p = t ? new V(t.pos.x, this.g.era.groundAt(t.pos.x, t.pos.z), t.pos.z) : this.ahead(4), m = this.g3(this.sfx.G.bell, '#ffb8e4', 0.7); if (Math.abs(p.y - this.P.pos.y) > 5) p.y = this.P.pos.y; m.scale.setScalar(12.5); this.g.scene.add(m); const C2 = this.sfx.circle('pool', 5, '#ff8ad8', { k: 0.9 }); C2.at(p.x, p.y, p.z);
    this.things.push({ t: 0, end: () => { m.removeFromParent(); m.material.dispose(); C2.fade(); }, tick: (T, dt) => { const u = T.t / 0.5; if (u < 1) { m.position.set(p.x, p.y + 4.9 + 13 * (1 - u * u), p.z); return true; } if (!T.hit) { T.hit = true; this.g.cam.shake(0.7); this.C.hitstop = Math.max(this.C.hitstop, 0.1); this.sfx.crack(p.x, p.y, p.z, { r: 5.5, color: '#ff9ade' }); this.sfx.ring(p.x, p.y, p.z, { r: 10, color: '#ffd070', life: 0.6 }); this.fx.ring('dust', p.x, p.y + 0.2, p.z, 1.6, 30, 10, { vy: 1 }); this.wave(p, { R: 5.4, T: 0.12, dmg: 2.3, stagger: 90, knock: 9, launch: 8, big: true }); this.g.bus.emit('toll', { i: -3, roof: true }); } m.position.y = p.y + 4.9 + Math.sin(T.t * 30) * 0.1 * Math.exp(-(T.t - 0.5) * 6); m.material.opacity = 0.7 * (1 - (T.t - 0.5) / 0.9); return T.t < 1.4; } });
  }
  // ---------- copies of Sprig ----------
  copies(n) {
    const P = this.P, cols = ['#ff5ac8', '#4af0ff'], life = 3.5; this.g.bus.emit('copies', { n });
    for (let i = 0; i < n; i++) {
      const G = this.sfx.ghost(cols[i % 2], true), a = i / n * TAU, p = new V(P.pos.x, P.pos.y, P.pos.z), out = new V(P.pos.x + Math.sin(a) * 2, P.pos.y, P.pos.z + Math.cos(a) * 2); this.g.scene.add(G.g); let cut = 0.25 + i * 0.07, yaw = P.yaw, sw = 0, tgt = null, side = Math.random() * TAU;
      this.things.push({ t: 0, end: () => G.free(), tick: (T, dt) => {
        G.tick(dt); if (T.t > life) { const k = (T.t - life) / 0.35; p.lerp(P.pos, 1 - Math.exp(-14 * dt)); G.set(1 - k); G.g.position.copy(p); return k < 1; }
        if (!tgt || !tgt.alive || tgt.state === 'dying' || Math.random() < dt * 0.4) { const L = this.C.near(P.pos.x, P.pos.z, 13).filter(e => Math.abs(e.pos.y - P.pos.y) < 5); tgt = L.length ? L[(i + Math.floor(T.t)) % L.length] : null; side = Math.random() * TAU; }
        const go = tgt ? _a.set(tgt.pos.x + Math.sin(side) * (tgt.r + 1.0), 0, tgt.pos.z + Math.cos(side) * (tgt.r + 1.0)) : _a.copy(out).add(_b.set(P.pos.x - out.x + Math.sin(a + T.t) * 2, 0, P.pos.z - out.z + Math.cos(a + T.t) * 2)), dx = go.x - p.x, dz = go.z - p.z, d = Math.hypot(dx, dz), v = Math.min(d / Math.max(dt, 1e-3), 14); if (d > 0.02) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; } let y = this.g.era.groundAt(p.x, p.z); if (Math.abs(y - P.pos.y) > 6) y = P.pos.y; p.y = damp(p.y, y, 14, dt);
        yaw = tgt ? Math.atan2(tgt.pos.x - p.x, tgt.pos.z - p.z) : Math.atan2(dx, dz); cut -= dt; sw = Math.max(0, sw - dt * 5); if (tgt && cut <= 0 && Math.hypot(tgt.pos.x - p.x, tgt.pos.z - p.z) < tgt.r + 1.9) { cut = 0.42; sw = 1; side += 1.9; this.sfx.slash(tgt.pos.x, tgt.pos.y + this.C.topOf(tgt) * 0.5, tgt.pos.z, { color: cols[i % 2], size: 1 }); this.C.strike(tgt, { dmg: 0.44, knock: 0.8, stagger: 6, stop: 0, shake: 0.02, half: true, soft: true }, _b.set(Math.sin(yaw), 0, Math.cos(yaw)).clone()); }
        G.g.position.set(p.x, p.y + Math.abs(Math.sin(T.t * 11 + i)) * 0.12, p.z); G.g.rotation.set(0.25 + sw * 0.3, yaw + Math.sin(sw * Math.PI) * 1.2, 0); G.hands[0].position.set(-0.46 + sw * 0.4, 0.55 + sw * 0.2, 0.14 + sw * 0.4); G.hands[1].position.set(0.46 - sw * 0.4, 0.55, 0.14 + sw * 0.3); G.set(Math.min(1, T.t * 5) * (0.85 + Math.random() * 0.15)); return true; } });
    }
  }
  // ---------- a fan of ice ----------
  zero(yaw) {
    const P = this.P.pos, far = this.evo ? 13.5 : 9, list = [], half = 0.92; for (let r = 1.8; r <= far; r += 1.15) { const n = Math.max(2, Math.round(r * half * 1.15)); for (let i = 0; i < n; i++) { const a = yaw + (n > 1 ? (i / (n - 1) * 2 - 1) : 0) * half + rand(-0.06, 0.06), q = r + rand(-0.4, 0.4), x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q, y = this.g.era.groundAt(x, z); if (Math.abs(y - P.y) < 3.5) list.push([x, z, rand(0.8, 1.5) * (1 + r * 0.07), r * 0.021 + rand(0, 0.03)]); } }
    let n = 0; const life = this.evo ? 2.6 : 2.4, L = this.sfx.iceField(list, life, (c, i) => { if (i % 3 === 0) { this.fx.burst('mist', c.x, c.y + 0.4, c.z, 1, 1, { scale: 0.25, col: [0.85, 0.95, 1] }); this.fx.burst('spark', c.x, c.y + 0.6, c.z, 3, 4, { col: [1.4, 2.5, 3.2] }); } if (i % 9 === 0) this.g.bus.emit('ice', { i: n++ }); });
    this.C.screen('#eaffff', 0.75, 0.3); this.C.hitstop = Math.max(this.C.hitstop, 0.11); this.g.cam.shake(0.5); this.g.bus.emit('zero'); this.sfx.ring(P.x, P.y, P.z, { r: far, color: '#bff0ff', life: 0.45 }); const inFan = (e) => { const dx = e.pos.x - P.x, dz = e.pos.z - P.z, d = Math.hypot(dx, dz); if (d > far + e.r || Math.abs(e.pos.y - P.y) > 5) return -1; if (d < 1.6 + e.r) return d; return (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d > Math.cos(half + 0.12) ? d : -1; };
    for (const e of this.C.targets()) { const d = inFan(e); if (d < 0) continue; this.later(d * 0.021, () => { if (!e.alive || e.state === 'dying') return; this.C.strike(e, { dmg: 2.2, knock: 0, stagger: 30, stop: 0.03, shake: 0.1, big: true }, _b.set(Math.sin(yaw), 0, Math.cos(yaw)).clone()); if (isBoss(e)) this.C.elem.st(e).brittle = 5; else this.C.elem.freeze(e, 2.8); }); }
    if (this.evo) this.later(life * 0.84, () => { this.g.cam.shake(0.35); this.g.bus.emit('shatter', { at: P }); list.forEach((c, i) => { if (i % 4 === 0) this.sfx.shatter(c[0], P.y + 0.8, c[1], 0.6); }); for (const e of this.C.targets()) if (inFan(e) >= 0) this.C.dot(e, this.arm.dmg * 1.6, 'ice', 'big'); }); return L;
  }
  // ---------- the beat drops ----------
  drop() {
    const P = this.P.pos.clone(), n = this.evo ? 6 : 4; this.g.cam.shake(0.7); this.C.hitstop = Math.max(this.C.hitstop, 0.1); this.sfx.crack(P.x, P.y, P.z, { r: 3.4, color: '#ff9a3a' }); this.fx.ring('dust', P.x, P.y + 0.15, P.z, 0.8, 26, 9, { vy: 0.8 }); this.g.bus.emit('bassDrop', { i: 0 }); this.wave(P, { R: 2.4, T: 0.06, dmg: 1.5, stagger: 40, knock: 4, launch: 6, big: true });
    for (let i = 0; i < n; i++) { const R = 2.6 + i * 2.05; this.later(0.12 + i * 0.17, () => { this.sfx.bars(P.x, P.y, P.z, R, Math.round(8 + i * 5), { h: 2.4 + i * 0.12, shift: i }); this.sfx.ring(P.x, P.y, P.z, { r0: R - 0.6, r: R + 0.7, color: ['#ff5ac8', '#ff9a3a', '#ffe14a', '#7dffb0'][i % 4], life: 0.35 }); this.g.cam.shake(0.2); this.g.bus.emit('bassDrop', { i: i + 1 }); for (const e of this.C.near(P.x, P.z, R + 1.3)) { const d = Math.hypot(e.pos.x - P.x, e.pos.z - P.z); if (Math.abs(d - R) > 1.3 + e.r || Math.abs(e.pos.y - P.y) > 4.5) continue; this.C.strike(e, { dmg: 1.6, knock: 2, stagger: 45, launch: 8, stop: 0.03, shake: 0.05 }, _b.set(e.pos.x - P.x, 0, e.pos.z - P.z).normalize().clone()); if (this.evo && !isBoss(e)) this.C.dance(e, 2.6); } }); }
  }
  // ---------- pancakes ----------
  flipAll() {
    const P = this.P.pos.clone(), k = this.evo ? 2 : 1; this.g.cam.shake(0.3); this.sfx.ring(P.x, P.y, P.z, { r: 5.8, color: '#ffe0a0', life: 0.4 }); this.fx.ring('dust', P.x, P.y + 0.1, P.z, 1, 18, 6, { vy: 2.4 }); this.g.bus.emit('flipUp'); let any = false;
    for (const e of this.C.near(P.x, P.z, 5.4)) { if (Math.abs(e.pos.y - P.y) > 4.5) continue; any = true; const d = _b.set(e.pos.x - P.x, 0, e.pos.z - P.z).normalize().clone(); if (heavy(e) || e.fly) { this.C.strike(e, { dmg: 2.3 * k, knock: 2, stagger: 60, stop: 0.08, shake: 0.2, big: true }, d); if (!isBoss(e)) this.C.daze(e, 1.6); continue; }
      e.vel.set(d.x * 1.5, 12.5 + rand(-0.8, 0.8), d.z * 1.5); e.state = 'stunned'; e.st = 0; e.dizzy = 3; e.aggro = true; this.C.release(e); const turns = 1.5 + (Math.random() < 0.4 ? 1 : 0); this.things.push({ t: 0, end: () => { e.flipA = 0; }, tick: (T, dt) => { if (!e.alive || e.state === 'dying' || T.t > 5) return false; if (!T.down) { e.flipA = Math.min(1, T.t / 0.86) * turns * TAU; if (T.t > 0.3 && e.pos.y <= this.g.era.groundAt(e.pos.x, e.pos.z) + 0.08) { T.down = T.t; e.flipA = Math.PI; this.C.strike(e, { dmg: 2.3 * k, knock: 0, stagger: 5, stop: 0.04, shake: 0.18, big: true }, d); if (e.state !== 'dying') { e.state = 'stunned'; e.st = 0; e.dizzy = 1.7; } this.fx.ring('dust', e.pos.x, e.pos.y + 0.1, e.pos.z, 0.4, 10, 3); this.g.bus.emit('splat', { at: e.pos }); } return true; } return T.t - T.down < 1.5; } }); }
    if (this.evo && any) this.later(0.9, () => { const m = new THREE.Mesh(this.sfx.G.pancake, this.sfx.G.pancakeMat), p = this.ahead(1.6); m.castShadow = true; this.g.scene.add(m); this.things.push({ t: 0, end: () => m.removeFromParent(), tick: (T, dt) => { m.position.set(p.x, p.y + 0.35 + Math.abs(Math.sin(T.t * 3)) * 0.2 + 3 * Math.max(0, 1 - T.t * 3), p.z); m.rotation.y += dt * 1.6; if (T.t > 0.4 && this.P.pos.distanceTo(p) < 1.5) { this.C.heal(16); this.fx.burst('heal', p.x, p.y + 0.6, p.z, 14, 2, { up: 1 }); this.g.bus.emit('munch'); return false; } return T.t < 14; } }); });
  }
  // ---------- the clock that remembers ----------
  startClock() {
    if (this.clock) this.clock.c.fade(); const P = this.P; this.g.bus.emit('clockStart'); this.fx.ring('magic', P.pos.x, P.pos.y + 0.4, P.pos.z, 0.6, 26, 8, { vy: 0.4, col: [1.4, 3.2, 2.4] }); this.g.cam.shake(0.15);
    this.clock = { t: 0, T: 5, log: new Map(), hp: P.hp, sum: 0, c: this.sfx.circle('clock', 3, '#8dffc8', { k: 1.4, nr: 6 }), evo: this.evo, back: 0, beat: 0 };
  }
  record(e, dmg) { const K = this.clock; if (!K || K.back) return; K.log.set(e, (K.log.get(e) || 0) + dmg); K.sum += dmg; }
  tickClock(dt) {
    const K = this.clock, P = this.P, U = K.c.D.uni; K.c.at(P.pos.x, P.pos.y, P.pos.z);
    if (!K.back) { K.t += dt; U.w.value = Math.min(0.999, K.t / K.T); const b = Math.floor(K.t); if (b !== K.beat) { K.beat = b; this.g.bus.emit('tick', { i: b }); } if (K.t >= K.T) { K.back = 0.0001; this.g.bus.emit('rewind'); this.C.screen('#8dffc8', 0.3, 0.5); } return; }
    K.back += dt; U.w.value = Math.max(0, 1 - K.back / 0.42); if (K.back < 0.42) return;
    // all of it lands again, in five quick blows on each creature
    const part = K.evo ? 1 : 0.6, N = 5; for (const [e0, sum] of K.log) for (let i = 0; i < N; i++) this.later(i * 0.075, () => { let e = e0; if (!e.alive || e.state === 'dying') { let bd = 9; e = null; for (const q of this.C.targets()) { const d = q.pos.distanceTo(e0.pos); if (d < bd) { bd = d; e = q; } } if (!e) return; } const y = e.pos.y + this.C.topOf(e) * 0.5; this.sfx.slash(e.pos.x, y, e.pos.z, { color: '#8dffc8', size: 1.3 + e.r * 0.4 }); this.C.dot(e, sum * part / N, 'time', i === N - 1 ? 'big' : '', null, { stagger: 10 }); this.g.cam.shake(0.08); this.g.bus.emit('echo', { at: e.pos, i }); });
    if (K.evo && K.hp > P.hp && P.mode !== 'ko') this.C.heal(K.hp - P.hp); K.c.fade(); this.clock = null;
  }
  // ---------- silence ----------
  silence() {
    const p = this.P.pos.clone(), T = this.evo ? 6 : 4, R = 11; if (this.still) this.still.t = 99; const D = this.sfx.dome(R), C2 = this.sfx.circle('hush', R, '#a45cff', { k: 1.2, nr: 9 }); D.m.position.copy(p); C2.at(p.x, p.y, p.z); const st = this.still = { t: 0, T, p, R, evo: this.evo }; this.g.bus.emit('hush', { on: true }); this.g.cam.shake(0.25); this.C.vig('hush', 1);
    this.things.push({ t: 0, end: () => { D.dead = true; C2.fade(); if (this.still === st) { this.still = null; this.C.vig('hush', 0); this.g.bus.emit('hush', { on: false }); } }, tick: (Q, dt) => { st.t += dt; const k = Math.min(1, st.t / 0.35) * (1 - smooth(T - 0.4, T, st.t)); D.m.scale.setScalar(Math.max(0.01, 1 - Math.pow(1 - k, 3))); D.mat.uniforms.a.value = 0.55 * k; if (Math.random() < dt * 26) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R; this.fx.one('gloommote', p.x + Math.cos(a) * r, p.y + rand(0, 3), p.z + Math.sin(a) * r, 0, 0.4, 0, { life: 1.2, col: [1.7, 0.8, 3] }); } for (const e of this.C.enemies) if (this.hushed(e) && (e.state === 'windup')) { e.state = 'chase'; e.st = 0; e.cool = Math.max(e.cool, 0.6); this.C.release(e); } return st.t < T; } });
  }
  hushed(e) { const s = this.still; return !!s && s.t < s.T && Math.hypot(e.pos.x - s.p.x, e.pos.z - s.p.z) < s.R; }
  get quiet() { const s = this.still; return !!s && Math.hypot(this.P.pos.x - s.p.x, this.P.pos.z - s.p.z) < s.R; }
  onKill(e) { if (this.still && this.still.evo && this.hushed(e)) this.C.heal(8); }
  // ---------- every frame ----------
  update(dt, wdt) {
    const C = this.C; if (this.q.length) { const now = this.q.filter(q => q.at <= C.time); if (now.length) { this.q = this.q.filter(q => q.at > C.time); for (const q of now) q.fn(); } }
    for (const w of this.waves) { w.t += wdt; const r = w.R * Math.min(1, w.t / w.T); for (const e of C.near(w.p.x, w.p.z, r)) { if (w.set.has(e) || Math.abs(e.pos.y - w.p.y) > 4) continue; w.set.add(e); _b.set(e.pos.x - w.p.x, 0, e.pos.z - w.p.z); if (_b.lengthSq() < 1e-4) _b.set(0, 0, 1); C.strike(e, { dmg: w.dmg, knock: w.knock || 0, stagger: w.stagger || 10, launch: w.launch, stop: 0.02, shake: 0.06, big: !!w.big }, _b.normalize().clone()); if (w.daze && e.alive && e.state !== 'dying') C.daze(e, w.daze); } if (w.t > w.T) w.gone = true; } if (this.waves.length) this.waves = this.waves.filter(w => !w.gone);
    for (const f of this.fires) { f.t += wdt; f.tick -= wdt; if (f.t > f.life) f.gone = true; if (f.gone) continue; const k = 1 - f.t / f.life; if (Math.random() < wdt * 9) this.fx.one('ember', f.x + rand(-0.6, 0.6), f.y + 0.1, f.z + rand(-0.6, 0.6), 0, rand(1.5, 3.2) * (0.4 + k), 0, { scale: rand(2, 5) * (0.4 + k * 0.6), life: rand(0.3, 0.7) }); if (f.tick <= 0) { f.tick = 0.45; for (const e of C.near(f.x, f.z, 0.95)) { if (Math.abs(e.pos.y - f.y) > 2 || (e.fireT && e.fireT > C.time)) continue; e.fireT = C.time + 0.4; C.dot(e, this.arm.dmg * 0.22, 'fire'); C.elem.hit(e, { dmg: 1, el: 'fire', quiet: true, half: true, p: _a.set(e.pos.x, e.pos.y + 0.5, e.pos.z) }); } } } if (this.fires.length) this.fires = this.fires.filter(f => !f.gone);
    if (this.clock) this.tickClock(dt);
    for (const T of this.things) { T.t += wdt; if (!T.tick(T, wdt)) { T.gone = true; if (T.end) T.end(); } } if (this.things.some(t => t.gone)) this.things = this.things.filter(t => !t.gone);
  }
  clear() { for (const T of this.things) if (T.end) T.end(); this.things = []; this.q = []; this.waves = []; this.fires = []; this.still = null; this.C.vig('hush', 0); if (this.clock) { this.clock.c.dead = true; this.clock = null; } }
}
