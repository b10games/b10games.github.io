// The five newest weapons of all and everything they cast: Comet Yo-Yo (stars on a string), Hive Staff (bees and
// honey), Chef's Pan (hot oil and fire), Miner's Pickaxe (rock, dynamite and gems) and Paint Brush (paint that makes
// peas take more damage). Their basic-attack specials, E R T abilities, ultimates and the brand-new abilities those
// evolve into are merged into ABIL, ULTS, EVOLVE and EVO_ABIL by abilities.js. They use the same script API as every
// other ability (Ctx in abilities.js): the scripts run on every machine and only the caster's own machine deals damage.
import { THREE, clamp, lerp, TAU, rand, wrapAngle, G, T, canvasTex } from './engine.js';
import { ELEM_COLS, PF } from './fx.js';
import { keep, mk, gm, glw, fade, env, dirOf, sideOf, unite, onSeg, SPH, GEM, BOX, CONE, CYL, TOR, DISC, BEAM, ROCK } from './evolved.js';

const PI = Math.PI, C = ELEM_COLS;
export const STAR = ['#ffffff', '#7ae8ff', '#c86aff'], HONEY = ['#fffbe0', '#ffd23f', '#c8780a'], CHEF = ['#fff6e0', '#ffb03a', '#e8451a'];
export const ORE = ['#fff4d8', '#ffb84a', '#7a4a1a'], PAINT = ['#ffffff', '#ff4ad8', '#4a6aff'];
export const PAINTS = ['#ff4ad8', '#4a8aff', '#ffd23f', '#5aff7a', '#ff7a3a', '#a85aff'];
const GEMS = ['#4affd8', '#ff4a9a', '#ffd23f', '#7a9aff', '#9aff5a'];
const PLANE = keep(new THREE.PlaneGeometry(1, 1)); PLANE.rotateX(-PI / 2);   // a flat square on the floor
const RING = keep(new THREE.RingGeometry(0.82, 1, 48)); RING.rotateX(-PI / 2);

// ---------- small helpers ----------
const alive = e => e && e.st !== 'dead';
const ey = e => (e.y || 0) + 0.85 * (e.scale || 1);   // the middle of a pea's body
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const arcY = (u, h) => 4 * h * u * (1 - u);              // a throw's height along its flight (0..1)
// a flat glowing disc on the floor (fades with fade())
function floorDisc(col, a, r, x, z, y = 0.06) { const m = mk(DISC, gm(col, a), r, r, r, x, y, z); m.rotation.x = -PI / 2; return m; }
// the most crowded spots: up to n centres, each the pea with the most others within r (peas near a chosen centre are skipped)
function clusters(c, x, z, range, n, r) {
  const L = c.circle(x, z, range), out = [], used = new Set();
  for (let k = 0; k < n; k++) {
    let best = null, bn = -1;
    for (const e of L) { if (used.has(e.id)) continue; let m = 0; for (const f of L) if (Math.hypot(f.x - e.x, f.z - e.z) < r) m++; if (m > bn) { bn = m; best = e; } }
    if (!best) break;
    out.push([best.x, best.z]); for (const f of L) if (Math.hypot(f.x - best.x, f.z - best.z) < r * 1.4) used.add(f.id);
  }
  return out;
}

export const ARM_ABIL = {}, ARM_EVO = {};

// =================== Comet Yo-Yo (stars on a string) ===================
// a yo-yo: two discs on an axle along X (it rolls forward along +Z)
function yoyoMesh(s = 1, glow = true) {
  const g = new THREE.Group(), shell = T('#3a2a8a', { emissive: '#2a1a7a', ei: 0.45 }), rim = T('#7ae8ff', { emissive: '#3ab8ff', ei: 0.6 });
  for (const k of [-1, 1]) {
    const d = mk(CYL, shell, 0.34 * s, 0.13 * s, 0.34 * s, k * 0.09 * s, 0, 0); d.rotation.z = PI / 2; g.add(d);
    const r = mk(TOR, rim, 0.33 * s, 0.33 * s, 1.2 * s, k * 0.16 * s, 0, 0); r.rotation.y = PI / 2; g.add(r);
  }
  g.add(mk(GEM, G('#ffffff'), 0.13 * s));
  if (glow) g.add(mk(SPH, G('#7ae8ff', { add: true, opacity: 0.2 }), 0.55 * s));
  return g;
}
// the yo-yo in the caster's hand hides while a thrown one is out (the hand model shows it again after sec seconds)
function yoAway(c, sec) { if (c.ghost || !c.b || !c.b.wpn) return; const w = c.b.wpn[0]; if (w && w.userData.yo) w.userData.away = Math.max(w.userData.away || 0, performance.now() + sec * 1000); }
function hand(c) { const y = c.yawNow; return [c.cx + Math.sin(y) * 0.45, 1.15, c.cz + Math.cos(y) * 0.45]; }
// a glowing string from the caster's hand to end() = [x, y, z] (it stops when end() gives null)
function tether(c, dur, end, w = 0.024, col = '#e8f4ff') {
  const s = mk(BEAM, G(col, { add: true, opacity: 0.85 }), w, w, 1);
  c.obj(s, dur, () => {
    const p = end(); if (!p) return false;
    const [hx, hy, hz] = hand(c); s.position.set(hx, hy, hz); s.scale.set(w, w, Math.max(0.05, Math.hypot(p[0] - hx, p[1] - hy, p[2] - hz))); s.lookAt(p[0], p[1], p[2]);
  });
  return s;
}
function starTrail(c, x, y, z, k = 1) {
  if (Math.random() < 0.6 * c.fx.q * k) c.fx.spawn({ x: x + rand(-0.2, 0.2), y: y + rand(-0.2, 0.2), z: z + rand(-0.2, 0.2), vx: rand(-0.5, 0.5), vy: rand(-0.3, 0.6), vz: rand(-0.5, 0.5), life: rand(0.3, 0.6), s0: rand(0.14, 0.28), s1: 0.02, col: Math.random() < 0.5 ? STAR[1] : STAR[2], f: PF.star, vr: rand(-4, 4) });
}
function starBurst(c, x, z, r, n = 14, y = 0.8) {
  c.fx.burst('magic', x, y + 0.2, z, { cols: STAR, n: 8, scale: clamp(r / 2, 0.6, 2) });
  for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), v = rand(3, 7) * r / 2.4; c.fx.spawn({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(1, 5), life: rand(0.4, 0.8), s0: rand(0.2, 0.42), s1: 0.03, col: i % 3 ? STAR[1] : i % 2 ? STAR[2] : '#ffffff', f: PF.star, vr: rand(-6, 6), g: 6, drag: 1 }); }
}
// a comet: a burning star head with a long glowing tail behind it (+Z is forward)
function cometMesh(s = 1) {
  const g = new THREE.Group();
  g.add(yoyoMesh(1.3 * s, false));
  g.add(mk(SPH, glw(STAR[1], '#ffffff', 1), 1.05 * s));
  const tail = mk(CONE, gm(STAR[2], 0.55), 0.95 * s, 5 * s, 0.95 * s, 0, 0, -2.6 * s); tail.rotation.x = -PI / 2; g.add(tail);
  const core = mk(CONE, gm('#ffffff', 0.5), 0.5 * s, 3.4 * s, 0.5 * s, 0, 0, -1.8 * s); core.rotation.x = -PI / 2; g.add(core);
  return g;
}
// a big five-pointed star (Supernova Swing, the film), flat in XY
let STAR5 = null;
function star5Geo() {
  if (STAR5) return STAR5;
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i / 10 * TAU, r = i % 2 ? 0.42 : 1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  STAR5 = keep(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 1 })); STAR5.translate(0, 0, -0.15);
  return STAR5;
}
function bigStar(s = 1) {
  const g = new THREE.Group();
  g.add(mk(star5Geo(), T('#fff4c8', { emissive: '#ffd23f', ei: 0.8 }), s, s, s));
  g.add(mk(SPH, glw(STAR[1], '#ffffff', 0.9), 1.25 * s));
  g.add(mk(SPH, gm(STAR[2], 0.25), 1.9 * s));
  return g;
}
// the same star for a projectile: shared materials only (a projectile never disposes its materials)
function starShot(s = 1) {
  const g = new THREE.Group();
  g.add(mk(star5Geo(), T('#fff4c8', { emissive: '#ffd23f', ei: 0.8 }), s, s, s));
  g.add(mk(SPH, G(STAR[1], { add: true, opacity: 0.45 }), 1.25 * s));
  g.add(mk(SPH, G(STAR[2], { add: true, opacity: 0.2 }), 1.9 * s));
  return g;
}

Object.assign(ARM_ABIL, {
  yoyo_flick: { name: 'Yo-Yo Flick', slot: 'B', basic: true, elem: 'normal', cd: 0, mul: 0.62, desc: 'Every normal attack flicks the yo-yo 6.5 m out and back. It cuts every pea it passes on the way out and again on the way back.',
    run(c) {
      const [hx, , hz] = hand(c), m = yoyoMesh(0.62), tg = c.nearest(c.cx, c.cz, c.L(7.5), 1)[0]; let spin = 0;
      c.sfx('yoyo', hx, hz, 0.55); yoAway(c, 0.7);
      const p = c.proj({ mesh: m, x: hx, z: hz, y: 1.1, yaw: c.yaw, speed: 24, range: c.L(6.5), r: c.A(0.85), mul: 0.62, kb: 3, pierce: true, ret: true, home: 1.5, tgt: tg, sparks: false, cols: STAR,
        each: (q, dt) => { spin += dt * 34; m.rotation.set(spin, 0, 0); starTrail(c, q.x, q.y, q.z, 0.6); } });
      tether(c, 1.3, () => p.done ? null : [p.x, p.y, p.z]);
    } },
  yoyo_slam: { name: 'Around the World', slot: 'B', basic: true, elem: 'normal', cd: 0, mul: 1.2, desc: 'The last attack swings the yo-yo up over your head and slams it down 4 m in front of you: a burst of stars hits every pea within 2.2 m.',
    run(c) {
      const [px, pz] = c.aim(c.L(4.5), 2.5), m = yoyoMesh(0.72), T0 = 0.24, T1 = 0.2; let x = c.cx, z = c.cz, y = 1.2, spin = 0;
      yoAway(c, T0 + T1 + 0.15); c.sfx('yoyo', c.cx, c.cz, 0.6);
      c.obj(m, T0 + T1 + 0.05, (dt, k, t) => {
        const [hx, hy, hz] = hand(c);
        if (t < T0) { const u = t / T0; x = lerp(hx, px, u); z = lerp(hz, pz, u); y = lerp(hy, 0.45, u) + Math.sin(u * PI) * 3.2; }
        else { const u = Math.min(1, (t - T0) / T1); x = lerp(px, hx, u); z = lerp(pz, hz, u); y = lerp(0.45, hy, u) + Math.sin(u * PI) * 1.2; }
        spin += dt * 30; m.position.set(x, y, z); m.rotation.set(spin, c.yaw, 0, 'YXZ'); starTrail(c, x, y, z);
      });
      tether(c, T0 + T1, () => [x, y, z]);
      c.at(T0, () => {
        const R = c.A(2.2); c.deal(c.circle(px, pz, R), 1.2, { kb: 6, up: 3, from: [px, pz] });
        c.ring(px, pz, R, { cols: STAR, dur: 0.35 }); starBurst(c, px, pz, R, 10); c.fx.burst('dust', px, 0.1, pz, { n: 5 }); c.shake(0.18); c.sfx('thud', px, pz, 0.6); c.sfx('twang', px, pz, 0.3);
      });
    } },
  walk_the_dog: { name: 'Walk the Dog', slot: 'E', elem: 'normal', cd: 6, mul: 0.45, aoe: '1.4 m saw · 2.6 s', type: 'Steer', icon: ['walkdog', STAR], cols: STAR,
    desc: 'Drop the yo-yo to the floor, spinning like a buzzsaw. For 2.6 seconds it races along the ground wherever you face (up to 7 m from you) and cuts every pea it touches, again and again.',
    run(c) {
      c.anim('punch', { dur: 0.3 }); c.lock(0.25, 0.6); c.sfx('yoyo'); c.sfx('whirr', null, null, 0.6);
      const dur = 2.6, R = c.A(1.4), m = yoyoMesh(0.95); let x = c.cx + Math.sin(c.yaw) * 1.2, z = c.cz + Math.cos(c.yaw) * 1.2, acc = 0.1, spin = 0, head = c.yaw, snd = 0.3;
      yoAway(c, dur + 0.25);
      c.obj(m, dur, (dt, k, t) => {
        const yaw = c.yawNow, [tx, tz] = c.reach(c.cx + Math.sin(yaw) * c.L(5.5), c.cz + Math.cos(yaw) * c.L(5.5), c.cx, c.cz);
        const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz), st = 13 * dt;
        if (d > 0.05) { const s = Math.min(1, st / d); x += dx * s; z += dz * s; head = Math.atan2(dx, dz); }
        const ox = x - c.cx, oz = z - c.cz, od = Math.hypot(ox, oz), Lm = c.L(7); if (od > Lm) { x = c.cx + ox / od * Lm; z = c.cz + oz / od * Lm; }
        spin += dt * 42; m.position.set(x, 0.5, z); m.rotation.set(spin, head, 0, 'YXZ'); m.scale.setScalar(Math.min(1, t / 0.12) * (t > dur - 0.15 ? (dur - t) / 0.15 : 1) + 0.001);
        for (let i = 0, n = c.fx.n(2); i < n; i++) c.fx.spawn({ x: x + rand(-0.2, 0.2), y: 0.15, z: z + rand(-0.2, 0.2), vx: -Math.sin(head) * rand(2, 5) + rand(-2, 2), vz: -Math.cos(head) * rand(2, 5) + rand(-2, 2), vy: rand(1.5, 4), life: rand(0.2, 0.4), s0: rand(0.1, 0.2), s1: 0.02, col: i ? STAR[1] : '#ffffff', f: PF.spark, g: 12, st: 0.05 });
        acc += dt; if (acc >= 0.2) { acc = 0; const L = c.circle(x, z, R); if (L.length) { c.deal(L, 0.45, { kb: 3, from: [x, z], slow: [0.3, 0.4], noExtra: true }); c.fx.burst('sparks', x, 0.6, z, { cols: STAR, n: 4 }); } }
        snd -= dt; if (snd <= 0) { snd = 0.45; c.sfx('whirr', x, z, 0.35); }
      });
      tether(c, dur, () => [x, 0.5, z]);
    } },
  cats_cradle: { name: "Cat's Cradle", slot: 'R', elem: 'normal', cd: 10, mul: 1.7, aoe: '3.4 m star · 2 s', type: 'Snare', icon: ['cradle', STAR], cols: STAR,
    desc: 'The yo-yo zips around five points where you aim and ties a glowing star of string. The peas inside are tangled up (85% slower) and cut for 2 seconds, then the strings snap tight and yank them all into the middle.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3), R = c.A(3.4), pts = [], order = [0, 2, 4, 1, 3, 0], hop = 0.07, tie = 0.15 + hop * 5, snap = tie + 2;
      c.anim('cast', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('yoyo');
      for (let i = 0; i < 5; i++) { const a = c.yaw + i / 5 * TAU; pts.push([px + Math.sin(a) * R, pz + Math.cos(a) * R]); }
      yoAway(c, snap + 0.3);
      c.fx.decal({ x: px, z: pz, r: R, dur: snap, col: STAR[2], a: 0.55 });
      // the yo-yo flies around the points, leaving a string behind it
      const segs = [], grp = new THREE.Group(), y0 = 0.75, posts = [];
      for (let i = 0; i < 5; i++) { const s = mk(BEAM, gm(i % 2 ? STAR[1] : '#ffffff', 0.95), 0.05, 0.05, 1); s.visible = false; grp.add(s); segs.push(s); }
      for (const [x, z] of pts) { const p = mk(GEM, glw(STAR[1], '#ffffff', 1), 0.22, 0.32, 0.22, x, y0, z); grp.add(p); posts.push(p); }
      const yo = yoyoMesh(0.6); grp.add(yo);
      c.obj(grp, snap + 0.35, (dt, k, t) => {
        const f = Math.min(5, Math.max(0, (t - 0.15) / hop)), i = Math.min(4, Math.floor(f)), u = f - i, cx0 = t < snap ? 1 : 1 - sm(snap, snap + 0.18, t);
        const P = j => { const [x, z] = pts[order[j]]; return [lerp(px, x, cx0), lerp(pz, z, cx0)]; };
        if (t < 0.15) { const [hx, , hz] = hand(c), [x, z] = P(0), w = t / 0.15; yo.position.set(lerp(hx, x, w), y0, lerp(hz, z, w)); }
        else if (f < 5) { const [ax, az] = P(i), [bx, bz] = P(i + 1); yo.position.set(lerp(ax, bx, u), y0, lerp(az, bz, u)); }
        else { const [x, z] = P(0); yo.position.set(x, y0, z); }
        yo.rotation.x += dt * 30; yo.visible = t < snap;
        for (let j = 0; j < 5; j++) {
          const s = segs[j]; if (f <= j) { s.visible = false; continue; }
          const [ax, az] = P(j), [bx0, bz0] = P(j + 1), w = Math.min(1, f - j), bx = lerp(ax, bx0, w), bz = lerp(az, bz0, w), L = Math.hypot(bx - ax, bz - az), th = 0.05 * (1 + 0.25 * Math.sin(t * 40 + j));
          s.visible = L > 0.05; s.position.set(ax, y0, az); s.scale.set(th, th, Math.max(0.05, L)); s.lookAt(bx, y0, bz);
        }
        posts.forEach((p, j) => { const [x, z] = pts[j]; p.position.set(lerp(px, x, cx0), y0, lerp(pz, z, cx0)); p.rotation.y += dt * 3; });
        fade(grp, t > snap + 0.1 ? Math.max(0, 1 - (t - snap - 0.1) / 0.25) : 1);
      });
      c.every(tie, 0.3, 7, i => {
        const L = c.circle(px, pz, R);
        if (L.length) { c.deal(L, 0.25, { kb: 0, slow: [0.85, 0.5], noExtra: true }); for (const e of L) if (Math.random() < 0.5) c.fx.burst('sparks', e.x, 1, e.z, { cols: STAR, n: 3 }); }
        if (i % 2 === 0) c.sfx('twang', px, pz, 0.25);
      });
      c.at(snap + 0.12, () => {
        c.deal(c.circle(px, pz, R + 0.4), 1.7, { kb: -11, stun: 0.8, from: [px, pz], heavy: true });
        starBurst(c, px, pz, R * 0.7, 18); c.ring(px, pz, R, { cols: STAR, dur: 0.4 }); c.shake(0.4); c.stop(0.05); c.sfx('twang', px, pz); c.sfx('slam', px, pz, 0.5);
      });
    } },
  moonshot: { name: 'Moonshot', slot: 'T', elem: 'normal', cd: 15, mul: 3.4, aoe: '5 m comet + crater', type: 'AOE', icon: ['moonshot', STAR], cols: STAR,
    desc: 'Fling the yo-yo straight up into the sky. A moment later it comes back down as a blazing comet on the spot you aim at, crushing every pea within 5 m, and its crater of stardust pulses three more times.',
    run(c) {
      const [px, pz] = c.aim(c.L(10), 3), R = c.A(5), fall = 0.42, hitT = 1.0, yaw = c.yaw, [dx, dz] = dirOf(yaw);
      c.anim('uppercut', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('yoyo'); c.sfx('whoosh', null, null, 0.7);
      yoAway(c, hitT + 0.5);
      const up = yoyoMesh(0.8), x0 = c.cx, z0 = c.cz;
      c.obj(up, 0.45, (dt, k, t) => { up.position.set(x0, 1.4 + t * t * 90, z0); up.rotation.x += dt * 30; starTrail(c, up.position.x, up.position.y, up.position.z, 2); });
      c.fx.decal({ x: px, z: pz, r: R, dur: hitT, col: STAR[1] });
      c.at(hitT - fall, () => {
        const m = cometMesh(1); c.sfx('charge', px, pz, 0.5);
        c.obj(m, fall, (dt, k, t) => {
          const u = t / fall, x = lerp(px - dx * 9, px, u), y = lerp(24, 0.8, u * u), z = lerp(pz - dz * 9, pz, u);
          m.position.set(x, y, z); m.lookAt(px + dx * 0.5, 0, pz + dz * 0.5);
          for (let i = 0, n = c.fx.n(4); i < n; i++) c.fx.spawn({ x: x + rand(-0.8, 0.8), y: y + rand(-0.8, 0.8), z: z + rand(-0.8, 0.8), vx: rand(-1, 1), vy: rand(0, 3), vz: rand(-1, 1), life: rand(0.3, 0.6), s0: rand(0.3, 0.6), s1: 0.05, col: i % 2 ? STAR[2] : STAR[1], f: i % 3 ? PF.star : PF.flame, vr: rand(-3, 3) });
        });
      });
      c.at(hitT, () => {
        c.deal(c.circle(px, pz, R), 3.4, { kb: 10, up: 6, heavy: true, from: [px, pz] });
        c.boom(px, pz, R, { cols: STAR, type: 'magic', shake: 0.9 }); starBurst(c, px, pz, R, 30); c.fx.burst('debris', px, 0.3, pz, { n: 12, scale: 1.4 }); c.fx.burst('dust', px, 0.2, pz, { n: 14, scale: 1.6 });
        c.flash(STAR[1], 0.2); c.stop(0.08); c.sfx('explode', px, pz); c.sfx('slam', px, pz, 0.8);
        // the crater: a glowing ring of stardust that pulses three times
        const cr = new THREE.Group(), rim = mk(RING, gm(STAR[1], 0.8), c.A(3.6)), floor = floorDisc(STAR[2], 0.35, c.A(3.4), 0, 0);
        rim.position.y = 0.07; cr.add(rim, floor); cr.position.set(px, 0, pz);
        c.obj(cr, 2.4, (dt, k, t) => { const p = Math.max(0, Math.sin(t * PI * 2 - 0.4)); rim.scale.setScalar(c.A(3.6) * (1 + 0.06 * p)); fade(cr, Math.min(1, (2.4 - t) / 0.4) * (0.7 + 0.3 * p)); starTrail(c, px + rand(-3, 3), 0.3, pz + rand(-3, 3)); });
        const [hx, hy, hz] = hand(c), back = yoyoMesh(0.7);
        c.obj(back, 0.3, (dt, k, t) => { const [hx2, hy2, hz2] = hand(c), u = t / 0.3; back.position.set(lerp(px, hx2, u), lerp(0.6, hy2, u) + Math.sin(u * PI) * 3, lerp(pz, hz2, u)); back.rotation.x += dt * 30; });
      });
      c.every(hitT + 0.5, 0.5, 3, () => { const r = c.A(3.6); c.deal(c.circle(px, pz, r), 0.45, { kb: 2, up: 2, slow: [0.4, 0.8], from: [px, pz], noExtra: true }); c.ring(px, pz, r, { cols: STAR, dur: 0.35 }); starBurst(c, px, pz, r * 0.6, 8, 0.3); c.sfx('chime', px, pz, 0.35); });
    } }
});
Object.assign(ARM_EVO, {
  walk_the_dog: { name: 'Grapple Comet', icon: ['grapple'], mul: 1.5, aoe: '4 peas · 2.4 m starbursts', type: 'Dash',
    desc: 'Fling the yo-yo at the nearest pea. It hooks on and the string yanks you to it like a comet, a starburst explodes there, and it jumps on to the next pea: up to four in a row. Nothing can hurt you while you fly.',
    run(c) {
      const hop = 0.27, chain = [], seen = new Set(); let qx = c.cx, qz = c.cz;
      for (let i = 0; i < 4; i++) { const e = c.nearest(qx, qz, c.L(i ? 8 : 10), 1, seen)[0]; if (!e) break; seen.add(e.id); chain.push(e); qx = e.x; qz = e.z; }
      const n = Math.max(1, chain.length), total = n * hop + 0.15;
      c.iframes(total + 0.3); c.lock(total, 0); yoAway(c, total + 0.2); c.sfx('yoyo');
      let yx = c.cx, yz = c.cz, tx = c.cx, tz = c.cz;
      const yo = yoyoMesh(0.7); c.obj(yo, total, (dt) => { yx = lerp(yx, tx, Math.min(1, dt * 22)); yz = lerp(yz, tz, Math.min(1, dt * 22)); yo.position.set(yx, 1.0, yz); yo.rotation.x += dt * 30; });
      tether(c, total, () => [yx, 1.0, yz], 0.04, STAR[1]);
      for (let i = 0; i < n; i++) {
        const t0 = i * hop;
        c.at(t0, () => {
          const e = chain[i]; let ex, ez;
          if (e && alive(e)) { ex = e.x; ez = e.z; } else if (e) { ex = e.x; ez = e.z; } else { [ex, ez] = c.reach(c.cx + Math.sin(c.yaw) * c.L(6), c.cz + Math.cos(c.yaw) * c.L(6), c.cx, c.cz); }
          tx = ex; tz = ez;
          const d = Math.hypot(ex - c.cx, ez - c.cz), k = d > 1.2 ? (d - 1.0) / d : 0, [dx, dz] = c.reach(c.cx + (ex - c.cx) * k, c.cz + (ez - c.cz) * k, c.cx, c.cz);
          c.at(c.T + 0.07, () => { c.face(Math.atan2(ex - c.cx, ez - c.cz)); c.anim('dash', { dur: hop }); c.dash(dx, dz, 0.15); c.sfx('dash', null, null, 0.7); c.streak(c.cx, c.cz, dx, dz, { cols: STAR, w: 1.1, dur: 0.3 }); });
          c.at(c.T + 0.22, () => {
            const R = c.A(2.4); c.deal(c.circle(ex, ez, R), 1.5, { kb: 7, up: 2, from: [ex, ez] });
            c.boom(ex, ez, R, { cols: STAR, type: 'magic', dome: false, shake: 0.35 }); starBurst(c, ex, ez, R, 12); c.sfx('chime', ex, ez, 0.4); c.sfx('hit', ex, ez, 0.6);
          });
        });
      }
    } },
  cats_cradle: { name: 'Ricochet', icon: ['ricochet'], mul: 1.1, aoe: '10 bounces · +12% each + 3 m burst', type: 'Chain',
    desc: 'Throw the yo-yo as hard as you can. It pinballs between the peas, bouncing ten times and hitting harder and faster with every bounce, and the last bounce explodes in a shower of stars.',
    run(c) {
      c.anim('punch', { dur: 0.3 }); c.lock(0.3, 0.4); c.sfx('yoyo'); c.sfx('whoosh', null, null, 0.6);
      const N = 10, m = yoyoMesh(0.8); let x = c.cx, z = c.cz, sx = x, sz = z, tgt = null, pt = null, prev = null, prev2 = null, i = 0, u = 0, dur = 0.18, done = false, ex = x, ez = z;
      const next = () => {
        const L = c.nearest(x, z, c.L(i ? 7.5 : 11), 4).filter(e => e !== prev && e !== prev2);
        tgt = L[0] || null; pt = null;
        if (!tgt && prev && alive(prev)) { const a = rand(0, TAU); pt = c.reach(prev.x + Math.sin(a) * 3, prev.z + Math.cos(a) * 3, prev.x, prev.z); }   // only one pea: bounce off a spot next to it and come back
        if (!tgt && !pt) { if (i === 0) { pt = c.reach(c.cx + Math.sin(c.yaw) * c.L(8), c.cz + Math.cos(c.yaw) * c.L(8), c.cx, c.cz); } else done = true; }
        sx = x; sz = z; u = 0; dur = 0.17 * Math.pow(0.93, i);
      };
      next();
      yoAway(c, 3);
      c.obj(m, 3.2, (dt, k, t) => {
        if (done) { // fly back to the hand
          const [hx, hy, hz] = hand(c), d = Math.hypot(hx - x, hz - z); if (d < 0.7) return false;
          const s = Math.min(1, 26 * dt / d); x += (hx - x) * s; z += (hz - z) * s; m.position.set(x, 1.1, z); m.rotation.x += dt * 30; return;
        }
        const gx = tgt ? tgt.x : pt[0], gz = tgt ? tgt.z : pt[1];
        u += dt / dur; const w = Math.min(1, u); x = lerp(sx, gx, w); z = lerp(sz, gz, w);
        m.position.set(x, 1.0 + Math.sin(w * PI) * 0.6, z); m.rotation.set(m.rotation.x + dt * 40, Math.atan2(gx - sx, gz - sz), 0, 'YXZ'); starTrail(c, x, 1, z, 1.5);
        if (u >= 1) {
          if (tgt) {
            const k2 = Math.pow(1.12, i); c.deal([tgt], 1.1 * k2, { kb: 4 + i * 0.4, from: [sx, sz], noExtra: i % 3 !== 0 }); c.fx.burst('hit', tgt.x, 1, tgt.z, { cols: STAR, scale: 0.7 + i * 0.06 }); starBurst(c, tgt.x, tgt.z, 1.2, 5, 1);
            c.sfx('hit', tgt.x, tgt.z, 0.5 + i * 0.04); c.sfx('twang', tgt.x, tgt.z, 0.2); prev2 = prev; prev = tgt;
          } else c.fx.burst('sparks', x, 1, z, { cols: STAR, n: 4 });
          ex = x; ez = z; i++;
          if (i >= N) {
            done = true; const R = c.A(3); c.deal(c.circle(ex, ez, R), 2.8, { kb: 7, up: 4, from: [ex, ez] });
            c.boom(ex, ez, R, { cols: STAR, type: 'magic', shake: 0.4 }); starBurst(c, ex, ez, R, 20); c.sfx('chime', ex, ez); c.sfx('explode', ex, ez, 0.5);
          } else next();
        }
      });
    } },
  moonshot: { name: 'Supernova Swing', icon: ['supernova'], mul: 6, aoe: '6.2 m circle + 12 shooting stars', type: 'Spin',
    desc: 'The yo-yo swells into a giant blazing star on a string of light. Swing it in a full circle around you, smashing every pea within 7 m, then the star bursts into a ring of twelve shooting stars.',
    run(c) {
      const Rr = c.A(6.2), t0 = 0.3, sw = 0.75, hit = new Set(), yaw0 = c.yaw; let sx = c.cx, sz = c.cz, sy = 1.3;
      c.anim('raise', { dur: 0.3 }); c.lock(t0 + sw + 0.2, 0); c.sfx('charge'); yoAway(c, t0 + sw + 0.5);
      c.at(t0, () => { c.anim('spin', { dur: sw }); c.sfx('whirr'); c.sfx('yoyo'); });
      const st = bigStar(1);
      c.obj(st, t0 + sw + 0.1, (dt, k, t) => {
        let a, r, s;
        if (t < t0) { a = yaw0; r = lerp(0.6, 2, t / t0); s = lerp(0.2, 0.9, t / t0); }
        else { const u = Math.min(1, (t - t0) / sw); a = yaw0 + u * TAU; r = lerp(2, Rr, Math.min(1, u * 3)); s = 0.9 + 0.25 * Math.min(1, u * 3); }
        sx = c.cx + Math.sin(a) * r; sz = c.cz + Math.cos(a) * r; sy = 1.3 + Math.sin(Math.min(1, t / t0) * PI * 0.5) * 0.4;
        st.position.set(sx, sy, sz); st.scale.setScalar(s); st.rotation.set(0, a + PI / 2, t * 9);
        for (let i = 0, n = c.fx.n(4); i < n; i++) c.fx.spawn({ x: sx + rand(-0.8, 0.8), y: sy + rand(-0.6, 0.6), z: sz + rand(-0.8, 0.8), vx: rand(-1, 1), vy: rand(0, 2), vz: rand(-1, 1), life: rand(0.35, 0.6), s0: rand(0.3, 0.55), s1: 0.04, col: i % 2 ? STAR[2] : '#fff4c8', f: PF.star, vr: rand(-4, 4) });
        if (t >= t0) { const L = c.circle(sx, sz, c.A(2.4)).filter(e => !hit.has(e.id)); if (L.length) { for (const e of L) hit.add(e.id); c.deal(L, 6, { kb: 11, up: 3, heavy: true, from: [c.cx, c.cz] }); c.stop(0.04); c.sfx('heavyhit', sx, sz, 0.7); starBurst(c, sx, sz, 1.6, 6, sy); } }
      });
      tether(c, t0 + sw + 0.1, () => [sx, sy, sz], 0.07, STAR[1]);
      c.at(t0 + sw + 0.1, () => {
        c.boom(sx, sz, c.A(2.6), { cols: STAR, type: 'magic', shake: 0.6 }); starBurst(c, sx, sz, 2.6, 24, sy); c.flash(STAR[1], 0.14); c.sfx('explode', sx, sz, 0.7); c.sfx('chime', sx, sz);
        for (let i = 0; i < 12; i++) { const s = starShot(0.28); c.proj({ mesh: s, x: c.cx, z: c.cz, y: 1.1, yaw: yaw0 + i / 12 * TAU, speed: 20, range: c.L(10), r: c.A(0.9), mul: 1.0, kb: 5, pierce: 2, sparks: false, cols: STAR, each: (p, dt) => { s.rotation.z += dt * 12; starTrail(c, p.x, p.y, p.z); } }); }
      });
    } }
});

// =================== Hive Staff (bees and honey) ===================
// a bee (shared parts, so swarms cost nothing): +Z is forward, userData.wings flap
function beeMesh(s = 1) {
  const g = new THREE.Group(), blk = T('#1a1208');
  g.add(mk(SPH, T('#ffd23f', { emissive: '#8a6a00', ei: 0.35 }), 0.06 * s, 0.055 * s, 0.085 * s));
  for (const z of [-0.025, 0.02]) g.add(mk(BOX, blk, 0.126 * s, 0.116 * s, 0.022 * s, 0, 0, z * s));
  g.add(mk(SPH, blk, 0.04 * s, 0.04 * s, 0.04 * s, 0, 0.005 * s, 0.085 * s));
  const wings = [];
  for (const x of [-1, 1]) { const w = mk(SPH, G('#eaf8ff', { add: true, opacity: 0.6 }), 0.05 * s, 0.008 * s, 0.03 * s, x * 0.05 * s, 0.055 * s, -0.01 * s); g.add(w); wings.push(w); }
  g.userData.wings = wings;
  return g;
}
const flap = (b, t) => { const w = b.userData.wings; if (w) { const a = Math.sin(t * 60) * 0.7; w[0].rotation.z = a; w[1].rotation.z = -a; } };
// a bee that chases a pea and stings it (poison)
function beeProj(c, x, z, yaw, mul, o = {}) {
  const b = beeMesh(o.s || 2.3); let t = rand(0, 3);
  return c.proj({ mesh: b, x, z, y: o.y ?? 1.3, yaw, speed: o.speed ?? 12, range: o.range ?? c.L(13), r: c.A(o.r ?? 0.75), mul, kb: 1.5, home: o.home ?? 7, seekR: o.seekR ?? 12, tgt: o.tgt, elem: 'poison', sparks: false, cols: HONEY, noWall: true, slow: o.slow,
    each: (p, dt) => { t += dt; flap(b, t); b.position.y = Math.sin(t * 18) * 0.12; b.rotation.z = Math.sin(t * 9) * 0.3; if (Math.random() < 0.25 * c.fx.q) c.fx.spawn({ x: p.x, y: p.y, z: p.z, vy: 0.3, life: 0.3, s0: 0.08, s1: 0.02, col: HONEY[1], f: PF.dot }); },
    onHit: e => { c.fx.burst('poison', e.x, 1, e.z, { n: 3 }); if (o.onHit) o.onHit(e); } });
}
function queenMesh() {
  const g = new THREE.Group(), q = beeMesh(6), gold = T('#ffd23f', { emissive: '#c88a00', ei: 0.6 }), crown = new THREE.Group();
  g.add(q); g.userData.wings = q.userData.wings; crown.position.set(0, 0.24, 0.47); g.add(crown);
  crown.add(mk(CYL, gold, 0.16, 0.07, 0.16));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; crown.add(mk(CONE, gold, 0.045, 0.14, 0.045, Math.sin(a) * 0.14, 0.09, Math.cos(a) * 0.14)); }
  crown.add(mk(GEM, G('#ff4a9a'), 0.05, 0.05, 0.05, 0, 0.03, 0.16));
  g.add(mk(SPH, G('#ffd23f', { add: true, opacity: 0.16 }), 0.75));
  return g;
}
function stingerMesh() { const g = new THREE.Group(), s = mk(CONE, T('#2a1a08'), 0.07, 0.38, 0.07); s.rotation.x = PI / 2; g.add(s); g.add(mk(SPH, G(HONEY[1], { add: true, opacity: 0.5 }), 0.16)); return g; }
// a straw beehive (skep) with a dark entrance on +Z
function hiveMesh(s = 1) {
  const g = new THREE.Group(), straw = T('#ffd24a', { emissive: '#8a5a00', ei: 0.25 });
  g.add(mk(SPH, T('#ffb81a', { emissive: '#a85a00', ei: 0.3 }), 0.85 * s, 1.05 * s, 0.85 * s, 0, 0.95 * s, 0));
  for (const [r, y] of [[0.86, 0.2], [1.02, 0.55], [1.05, 0.95], [0.95, 1.35], [0.74, 1.72], [0.42, 2.0]]) { const t = mk(TOR, straw, r * s, r * s, 3 * s, 0, y * s, 0); t.rotation.x = PI / 2; g.add(t); }
  g.add(mk(DISC, T('#2a1404'), 0.24 * s, 0.24 * s, 1, 0, 0.62 * s, 1.03 * s));
  for (const [x, z, l] of [[0.6, 0.6, 3], [-0.7, 0.4, 2], [0.2, -0.85, 3.4]]) g.add(mk(SPH, G(HONEY[1]), 0.07 * s, 0.07 * s * l, 0.07 * s, x * s, 0.4 * s - l * 0.05 * s, z * s));
  g.add(mk(SPH, G('#ffd23f', { add: true, opacity: 0.14 }), 1.5 * s, 1.5 * s, 1.5 * s, 0, 1 * s, 0));
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function honeyDrops(c, x, z, r, n = 10) { for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), v = rand(1.5, 4) * r / 3; c.fx.spawn({ x, y: 0.4, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(3, 7), life: rand(0.5, 0.8), s0: rand(0.18, 0.32), s1: 0.08, col: i % 3 ? HONEY[1] : '#ffe07a', f: PF.goo, g: 16, add: false }); } }
function flowerMesh() {
  const g = new THREE.Group(), petals = [];
  g.add(mk(CYL, T('#4a9a3a'), 0.16, 1.6, 0.16, 0, 0.8, 0));
  for (const s of [-1, 1]) { const l = mk(SPH, T('#5ab84a'), 0.7, 0.08, 0.3, s * 0.6, 0.5, 0); l.rotation.z = s * 0.4; g.add(l); }
  const head = new THREE.Group(); head.position.y = 1.65; g.add(head);
  head.add(mk(SPH, T('#ffc83a', { emissive: '#c87a00', ei: 0.5 }), 0.62, 0.3, 0.62));
  for (let i = 0; i < 10; i++) { const piv = new THREE.Group(); piv.rotation.y = i / 10 * TAU; head.add(piv); piv.add(mk(SPH, T(i % 2 ? '#ff7ac8' : '#fff0f8', { emissive: '#ff4a9a', ei: 0.25 }), 0.48, 0.08, 1.2, 0, 0, 1.3)); petals.push(piv); }
  g.traverse(o => { o.castShadow = true; }); g.userData = { head, petals };
  return g;
}
const pollen = (c, x, z, r) => { for (let i = 0, n = c.fx.n(3); i < n; i++) { const a = rand(0, TAU), d = rand(0, r); c.fx.spawn({ x: x + Math.cos(a) * d, y: rand(0.4, 2.4), z: z + Math.sin(a) * d, vx: rand(-1, 1), vy: rand(-0.2, 0.8), vz: rand(-1, 1), life: rand(0.6, 1.1), s0: rand(0.1, 0.22), s1: 0.03, col: i % 2 ? '#fff27a' : '#ffd23f', f: PF.dot, drag: 0.6 }); } };

Object.assign(ARM_ABIL, {
  bee_sting: { name: 'Bee Sting', slot: 'B', basic: true, elem: 'poison', cd: 0, mul: 0.5, desc: 'The casting swing lets three bees out of the hive. They chase the nearest peas and sting them with poison.',
    run(c) {
      const [x, z] = c.fwd(1.2, c.yaw, c.cx, c.cz), L = c.nearest(c.cx, c.cz, c.L(11), 3); c.sfx('buzz', x, z, 0.5);
      for (let i = 0; i < 3; i++) c.at(i * 0.06, () => beeProj(c, x, z, c.yaw + (i - 1) * 0.5, 0.5, { tgt: L.length ? L[i % L.length] : null, y: 1.6 }));
    } },
  swarm: { name: 'Swarm', slot: 'E', elem: 'poison', cd: 6, mul: 0.24, aoe: '1.8 m swarm · 5 jumps', type: 'Chain', icon: ['swarm', 'poison'], cols: HONEY,
    desc: 'Send a buzzing swarm out of the hive. It jumps from pea to pea five times and stings every pea around each one twice before it moves on.',
    run(c) {
      c.anim('cast', { dur: 0.45 }); c.lock(0.35, 0.4); c.sfx('buzz');
      const g = new THREE.Group(), bees = [], R = c.A(1.8), seen = new Set();
      for (let i = 0; i < 14; i++) { const b = beeMesh(2); g.add(b); bees.push([b, rand(0, TAU), rand(0.3, 1.1), rand(0.5, 1.9), rand(2, 5)]); }
      let x = c.cx + Math.sin(c.yaw) * 1.2, z = c.cz + Math.cos(c.yaw) * 1.2, tgt = null, hops = 0, st = 'fly', stay = 0, acc = 0, leave = 0, snd = 0;
      const pick = () => { tgt = c.nearest(x, z, c.L(hops ? 8 : 11), 1, seen)[0] || null; if (tgt) seen.add(tgt.id); };
      pick(); const [fx0, fz0] = c.reach(c.cx + Math.sin(c.yaw) * c.L(6), c.cz + Math.cos(c.yaw) * c.L(6), c.cx, c.cz);
      c.obj(g, 4.6, (dt, k, t) => {
        if (st === 'fly') {
          const gx = tgt ? tgt.x : fx0, gz = tgt ? tgt.z : fz0, d = Math.hypot(gx - x, gz - z), s = Math.min(1, 15 * dt / Math.max(d, 0.01));
          x += (gx - x) * s; z += (gz - z) * s;
          if (d < 0.6) { if (tgt) { st = 'sting'; stay = 0; acc = 0.1; hops++; c.sfx('buzz', x, z, 0.4); } else st = 'leave'; }
          if (tgt && !alive(tgt) && d > 0.6) pick();
        } else if (st === 'sting') {
          if (alive(tgt)) { x = lerp(x, tgt.x, Math.min(1, dt * 10)); z = lerp(z, tgt.z, Math.min(1, dt * 10)); }
          stay += dt; acc += dt;
          if (acc >= 0.25) { acc = 0; const L = c.circle(x, z, R); if (L.length) { c.deal(L, 0.24, { kb: 1, noExtra: true }); for (const e of L) c.fx.burst('poison', e.x, 1.1, e.z, { n: 2 }); } }
          if (stay >= 0.5) { if (hops < 5) { pick(); st = tgt ? 'fly' : 'leave'; } else st = 'leave'; }
        } else { leave += dt; x = lerp(x, c.cx, Math.min(1, dt * 4)); z = lerp(z, c.cz, Math.min(1, dt * 4)); fade(g, 1); if (leave > 0.5 || Math.hypot(x - c.cx, z - c.cz) < 0.8) return false; }
        for (const [b, a0, r, h, w] of bees) { const a = a0 + t * w * (st === 'sting' ? 2.2 : 1); b.position.set(x + Math.cos(a) * r, h + Math.sin(t * 7 + a0) * 0.2, z + Math.sin(a) * r); b.rotation.y = -a + (st === 'sting' ? 0 : PI / 2); flap(b, t + a0); }
        snd -= dt; if (snd <= 0) { snd = 0.6; c.sfx('buzz', x, z, 0.25); }
      });
    } },
  honey_trap: { name: 'Honey Trap', slot: 'R', elem: 'poison', cd: 10, mul: 0.15, aoe: '4.5 m pool · 4 s', type: 'Zone', icon: ['honey', 'poison'], cols: HONEY,
    desc: 'Throw a jar of honey where you aim. It smashes into a big sticky pool: the peas in it are stuck (90% slower) for 4 seconds while bees sting them over and over.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(4.5), fl = 0.4, x0 = c.cx, z0 = c.cz;
      c.anim('cast', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('throw');
      const jar = new THREE.Group(); jar.add(mk(CYL, T('#ffb81a', { emissive: '#a85a00', ei: 0.4 }), 0.32, 0.5, 0.32)); jar.add(mk(CYL, T('#8a5a2a'), 0.26, 0.12, 0.26, 0, 0.3, 0)); jar.add(mk(SPH, G('#ffffff', { add: true, opacity: 0.4 }), 0.1, 0.2, 0.05, -0.15, 0.05, 0.3));
      c.at(0.18, () => c.obj(jar, fl, (dt, k, t) => { const u = t / fl; jar.position.set(lerp(x0, px, u), 1.2 + arcY(u, 3), lerp(z0, pz, u)); jar.rotation.x += dt * 10; }));
      c.at(0.18 + fl, () => {
        c.sfx('splash', px, pz); c.sfx('crack', px, pz, 0.5); honeyDrops(c, px, pz, R, 16);
        c.deal(c.circle(px, pz, R), 0.4, { kb: 0, slow: [0.9, 0.8] });
        const pool = new THREE.Group(), d = floorDisc(HONEY[1], 0.42, 1, 0, 0), rim = mk(RING, gm('#ffe07a', 0.6), 1); rim.position.y = 0.075; pool.add(d, rim); pool.position.set(px, 0, pz);
        c.obj(pool, 4.3, (dt, k, t) => { const s = R * Math.min(1, t / 0.2); d.scale.setScalar(s); rim.scale.setScalar(s * (1 + 0.02 * Math.sin(t * 5))); fade(pool, Math.min(1, (4.3 - t) / 0.4)); });
        c.zone({ x: px, z: pz, r: R, dur: 4, every: 0.4, mul: 0.15, elem: 'poison', slow: [0.9, 0.6], kind: 'honey', cols: HONEY });
        const bz = new THREE.Group(), bees = []; for (let i = 0; i < 7; i++) { const b = beeMesh(2.2); bz.add(b); bees.push(b); }
        c.obj(bz, 4, (dt, k, t) => { bees.forEach((b, i) => { const a = i / 7 * TAU + t * (1.5 + i * 0.1), r = R * (0.35 + 0.4 * ((i * 0.37) % 1)); b.position.set(px + Math.cos(a) * r, 1 + Math.sin(t * 6 + i) * 0.3, pz + Math.sin(a) * r); b.rotation.y = -a; flap(b, t + i); }); });
        c.every(0.4, 0.8, 4, () => c.sfx('buzz', px, pz, 0.3));
      });
    } },
  hive_tower: { name: 'Hive Tower', slot: 'T', elem: 'poison', cd: 15, mul: 0.7, aoe: '9 m · 5 s + 4 m burst', type: 'Summon', icon: ['hivetower', 'poison'], cols: HONEY,
    desc: 'Plant a giant beehive where you aim. For 5 seconds it sends out bee after bee that chase every pea within 9 m, then the hive bursts in a wave of honey that glues the peas around it to the floor.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2), dur = 5, S = 1.3;
      c.anim('plant', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('thud', px, pz); c.sfx('buzz', px, pz);
      c.fx.burst('dust', px, 0.2, pz, { n: 10, scale: 1.4 }); c.ring(px, pz, c.L(9), { cols: HONEY, dur: 0.6 });
      const h = hiveMesh(S);
      c.obj(h, dur, (dt, k, t) => { const s = sm(0, 0.25, t) * (t > dur - 0.12 ? 1.25 : 1); h.position.set(px, 0, pz); h.scale.set(s, s * (1 + 0.04 * Math.sin(t * 20)), s); h.rotation.y = Math.sin(t * 3) * 0.08; });
      c.every(0.45, 0.28, 16, i => {
        const L = c.circle(px, pz, c.L(9)); if (!L.length) return;
        const e = L[(i * 7) % L.length], yaw = Math.atan2(e.x - px, e.z - pz);
        beeProj(c, px + Math.sin(yaw) * 1.3, pz + Math.cos(yaw) * 1.3, yaw, 0.7, { tgt: e, y: 2.2, home: 9, s: 2.6 });
        if (i % 3 === 0) c.sfx('buzz', px, pz, 0.35);
      });
      c.at(dur, () => {
        const R = c.A(4);
        c.deal(c.circle(px, pz, R), 3.0, { kb: 6, slow: [0.8, 2], from: [px, pz] });
        c.boom(px, pz, R, { cols: HONEY, type: 'poison', shake: 0.6 }); honeyDrops(c, px, pz, R, 26); c.fx.burst('debris', px, 1, pz, { n: 10, cols: HONEY });
        c.sfx('splash', px, pz); c.sfx('explode', px, pz, 0.5);
        const pool = floorDisc(HONEY[1], 0.4, R, px, pz); c.obj(pool, 2.2, (dt, k, t) => fade(pool, Math.min(1, (2.2 - t) / 0.5)));
        for (let i = 0; i < 8; i++) beeProj(c, px, pz, i / 8 * TAU, 0.6, { y: 1.8, home: 9 });
      });
    } }
});
Object.assign(ARM_EVO, {
  swarm: { name: 'Queen Bee', icon: ['queen'], mul: 0.75, aoe: '6 s · 3 stingers a second + healing', type: 'Pet',
    desc: 'Call out the queen bee. For 6 seconds she flies at your side, shoots three poison stingers a second at the nearest pea and every 2 seconds sprinkles royal jelly on you that heals 3% of your health.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(0.3, 0.5); c.sfx('buzz'); c.sfx('chime', null, null, 0.6);
      const q = queenMesh(), dur = 6; let qx = c.cx, qz = c.cz, fire = 0.3, heal = 1.2, face = c.yaw, snd = 0;
      c.fx.burst('magic', c.cx, 1.5, c.cz, { cols: HONEY, n: 10 });
      c.obj(q, dur, (dt, k, t) => {
        const yw = c.yawNow, [sx, sz] = sideOf(yw), tx = c.cx + sx * 1.3 - Math.sin(yw) * 0.5, tz = c.cz + sz * 1.3 - Math.cos(yw) * 0.5;
        qx = lerp(qx, tx, Math.min(1, dt * 5)); qz = lerp(qz, tz, Math.min(1, dt * 5));
        const e = c.nearest(qx, qz, c.L(11), 1)[0]; face = e ? Math.atan2(e.x - qx, e.z - qz) : yw;
        const s = Math.min(1, t / 0.3) * (t > dur - 0.3 ? (dur - t) / 0.3 : 1) + 0.001;
        q.position.set(qx, 2.2 + Math.sin(t * 4) * 0.18, qz); q.rotation.set(0, face, Math.sin(t * 3) * 0.12); q.scale.setScalar(s); flap(q, t);
        fire -= dt;
        if (fire <= 0 && t < dur - 0.3) {
          fire = 0.3;
          if (e) { const st = stingerMesh(); c.proj({ mesh: st, x: qx, z: qz, y: 2.0, yaw: face, speed: 26, range: c.L(12), r: c.A(0.7), mul: 0.75, kb: 2, home: 5, tgt: e, elem: 'poison', sparks: false, cols: HONEY, noWall: true, onHit: h => c.fx.burst('poison', h.x, 1, h.z, { n: 3 }) }); c.sfx('stab', qx, qz, 0.25); }
        }
        heal -= dt;
        if (heal <= 0) {
          heal = 2; c.heal(0.03); c.sfx('heal', c.cx, c.cz, 0.4);
          for (let i = 0, n = c.fx.n(10); i < n; i++) c.fx.spawn({ x: c.cx + rand(-0.6, 0.6), y: 2.6 + rand(0, 0.5), z: c.cz + rand(-0.6, 0.6), vy: rand(-2, -0.5), life: rand(0.5, 0.8), s0: rand(0.14, 0.24), s1: 0.06, col: i % 2 ? '#ffe07a' : HONEY[1], f: PF.goo, g: 6, add: false });
          c.fx.burst('heal', c.cx, 1, c.cz, { n: 6 });
        }
        snd -= dt; if (snd <= 0) { snd = 0.9; c.sfx('buzz', qx, qz, 0.2); }
      });
    } },
  honey_trap: { name: 'Pollen Bloom', icon: ['bloom'], mul: 0.18, aoe: '6 m · 4 s of sneezing + 3.2 m snap', type: 'Control',
    desc: 'A giant flower bursts out of the ground and blows clouds of pollen. Every pea within 6 m sneezes out of control for 4 seconds: they stumble around, crash into each other and can\'t attack. Then the flower snaps shut on the middle.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2), R = c.A(6), dur = 4.4, snap = 4.5;
      c.anim('plant', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('raise', px, pz); c.sfx('pop', px, pz);
      c.fx.burst('debris', px, 0.3, pz, { n: 8 }); c.fx.decal({ x: px, z: pz, r: R, dur: snap, col: '#ffd23f', a: 0.5 });
      const f = flowerMesh(), { head, petals } = f.userData, S = c.A(1.5);
      c.obj(f, snap + 0.5, (dt, k, t) => {
        const grow = sm(0, 0.35, t), open = t < snap - 0.15 ? sm(0.2, 0.6, t) : 1 - sm(snap - 0.15, snap, t), sink = t > snap + 0.15 ? sm(snap + 0.15, snap + 0.5, t) : 0;
        f.position.set(px, -sink * 3, pz); f.scale.setScalar(S * Math.max(0.01, grow)); head.rotation.y = t * 0.8;
        for (const p of petals) p.rotation.x = lerp(-1.35, 0.25 + 0.06 * Math.sin(t * 5), open);
        if (t < snap) pollen(c, px, pz, R * 0.8);
      });
      c.every(0.4, 0.35, 12, i => {
        const L = c.circle(px, pz, R); if (!L.length) return;
        c.deal(L, 0.18, { kb: 6, stun: 0.45, fromE: e => [e.x + rand(-1, 1), e.z + rand(-1, 1)], noExtra: true });
        const bump = L.filter(e => L.some(f2 => f2 !== e && Math.hypot(f2.x - e.x, f2.z - e.z) < 1.4));
        if (bump.length) { c.deal(bump, 0.14, { kb: 3, fromE: e => [e.x + rand(-1, 1), e.z + rand(-1, 1)], noExtra: true }); for (const e of bump) c.fx.burst('hit', e.x, 1, e.z, { cols: HONEY, scale: 0.5 }); }
        if (i % 3 === 0) c.sfx('poof', px, pz, 0.4);
        for (const e of L) if (Math.random() < 0.3) c.fx.burst('sparks', e.x, 1.3, e.z, { cols: ['#ffffff', '#fff27a', '#ffd23f'], n: 3 });
      });
      c.at(snap, () => {
        const r = c.A(3.2);
        c.deal(c.circle(px, pz, r), 2.0, { kb: -9, stun: 1.2, from: [px, pz], heavy: true });
        c.boom(px, pz, r, { cols: ['#ffffff', '#ff7ac8', '#c8287a'], type: 'magic', shake: 0.6 }); c.stop(0.06); c.sfx('slam', px, pz, 0.7); c.sfx('crack', px, pz, 0.5);
        for (let i = 0, n = c.fx.n(18); i < n; i++) { const a = rand(0, TAU), v = rand(3, 8); c.fx.spawn({ x: px, y: 2, z: pz, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(2, 6), life: rand(0.6, 1.1), s0: rand(0.25, 0.4), s1: 0.1, col: i % 2 ? '#ff7ac8' : '#ffffff', f: PF.petal, g: 6, drag: 1, vr: rand(-6, 6), add: false }); }
      });
    } },
  hive_tower: { name: 'Bee Tornado', icon: ['beenado'], mul: 0.26, aoe: '3.2 m tornado · 4.5 s + fling', type: 'Steer',
    desc: 'Whip the swarm into a tornado of bees that roars in front of you for 4.5 seconds. It follows where you aim, sucks the peas in and stings them all again and again, then flings them high into the air.',
    run(c) {
      c.anim('staffSpin', { dur: 0.6 }); c.lock(0.4, 0.5); c.sfx('gust'); c.sfx('buzz');
      const dur = 4.5, R = c.A(3.2), g = new THREE.Group(), rings = [], bees = [];
      for (let i = 0; i < 6; i++) { const r = mk(TOR, gm(i % 2 ? HONEY[1] : '#fff4c8', 0.45), 1); r.rotation.x = PI / 2; g.add(r); rings.push(r); }
      for (let i = 0; i < 22; i++) { const b = beeMesh(2.2); g.add(b); bees.push([b, rand(0, TAU), rand(0, 1)]); }
      let x = c.cx + Math.sin(c.yaw) * 2, z = c.cz + Math.cos(c.yaw) * 2, acc = 0.1, snd = 0;
      c.obj(g, dur + 0.3, (dt, k, t) => {
        const yaw = c.yawNow, [tx, tz] = c.reach(c.cx + Math.sin(yaw) * c.L(6), c.cz + Math.cos(yaw) * c.L(6), c.cx, c.cz), d = Math.hypot(tx - x, tz - z), s = Math.min(1, 7 * dt / Math.max(d, 0.01));
        if (t < dur) { x += (tx - x) * s; z += (tz - z) * s; }
        const e = env(t, dur + 0.3, 0.3, 0.3); g.position.set(x, 0, z); fade(g, e);
        rings.forEach((r, i) => { const h = 0.3 + i * 0.75, rr = (0.6 + i * 0.42) * R / 3.2 * Math.max(0.05, e); r.position.y = h; r.scale.set(rr, rr, 2.5); r.rotation.z = t * (4 + i); });
        for (const [b, a0, f] of bees) { const h = f * 4.2 + 0.3, a = a0 + t * (7 - f * 3), rr = (0.6 + f * 2.2) * R / 3.2 * Math.max(0.05, e); b.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr); b.rotation.y = -a; flap(b, t + a0); }
        if (t < dur) {
          for (let i = 0, n = c.fx.n(2); i < n; i++) { const a = rand(0, TAU), rr = rand(0.5, R); c.fx.spawn({ x: x + Math.cos(a) * rr, y: rand(0.2, 4), z: z + Math.sin(a) * rr, vx: -Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: rand(1, 3), life: rand(0.3, 0.6), s0: rand(0.1, 0.2), s1: 0.02, col: i ? HONEY[1] : '#fff4c8', f: PF.dot }); }
          acc += dt; if (acc >= 0.25) { acc = 0; const L = c.circle(x, z, R); if (L.length) c.deal(L, 0.26, { kb: -4, from: [x, z], noExtra: true }); }
          snd -= dt; if (snd <= 0) { snd = 0.5; c.sfx('buzz', x, z, 0.4); c.sfx('gust', x, z, 0.25); }
        }
      });
      c.at(dur, () => {
        const r = R + 0.4; c.deal(c.circle(x, z, r), 2.0, { kb: 4, up: 12, from: [x, z] });
        c.boom(x, z, r, { cols: HONEY, type: 'poison', dome: false, shake: 0.5 }); c.fx.pillar({ x, z, r: R * 0.5, h: 8, dur: 0.5, col: HONEY[1], rim: HONEY[0] }); c.sfx('gust', x, z); c.sfx('buzz', x, z);
      });
    } }
});

// =================== Chef's Pan (hot oil and fire) ===================
// a giant frying pan lying flat, the cooking side up and the handle toward -Z
function panMesh(s = 1) {
  const g = new THREE.Group(), iron = T('#2c2a30', { emissive: '#2a0e04', ei: 0.35 });
  g.add(mk(CYL, iron, 1 * s, 0.16 * s, 1 * s));
  const rim = mk(TOR, iron, 1 * s, 1 * s, 2 * s, 0, 0.08 * s, 0); rim.rotation.x = PI / 2; g.add(rim);
  g.add(mk(CYL, T('#45444e'), 0.93 * s, 0.02 * s, 0.93 * s, 0, 0.085 * s, 0));
  g.add(mk(BOX, T('#8a5a2a'), 0.2 * s, 0.13 * s, 1.4 * s, 0, 0.04 * s, -1.65 * s));
  g.add(mk(SPH, gm('#ff6a1a', 0.45), 1.05 * s, 0.1 * s, 1.05 * s, 0, -0.09 * s, 0));
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function flames(c, x, z, r, n = 6, h = 1) { for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r; c.fx.spawn({ x: x + Math.cos(a) * d, y: 0.15, z: z + Math.sin(a) * d, vx: rand(-0.4, 0.4), vy: rand(2.5, 5.5) * h, vz: rand(-0.4, 0.4), life: rand(0.35, 0.65), s0: rand(0.35, 0.65), s1: 0.06, col: i % 3 ? CHEF[1] : '#fff0a0', f: PF.flame, drag: 1 }); } }
// which peas are inside a square (side 2 x half) turned to yaw
function inSquare(c, x, z, yaw, half) { const [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw); return c.foes().filter(e => { const ox = e.x - x, oz = e.z - z, m = half + (e.r || 0.5) * 0.6; return Math.abs(ox * dx + oz * dz) < m && Math.abs(ox * sx + oz * sz) < m; }); }
function pinMesh(W) {
  const g = new THREE.Group(), roll = new THREE.Group(), wood = T('#e8c890', { emissive: '#5a3a1a', ei: 0.15 }), dark = T('#a8743a');
  g.add(roll); const body = mk(CYL, wood, 0.6, W * 0.82, 0.6); body.rotation.z = PI / 2; roll.add(body);
  for (const k of [-1, 1]) { const h = mk(CYL, dark, 0.16, W * 0.12, 0.16, k * W * 0.47, 0, 0); h.rotation.z = PI / 2; roll.add(h); const e = mk(SPH, dark, 0.2, 0.2, 0.2, k * W * 0.54, 0, 0); roll.add(e); }
  for (let i = 0; i < 5; i++) { const b = mk(TOR, T('#d8b070'), 0.61, 0.61, 2, (i - 2) * W * 0.17, 0, 0); b.rotation.y = PI / 2; roll.add(b); }
  g.traverse(o => { o.castShadow = true; }); g.userData.roll = roll;
  return g;
}
function grillMesh(S) {
  const g = new THREE.Group(), iron = T('#2a2a30', { emissive: '#3a0a04', ei: 0.4 }), hot = gm('#ff6a1a', 0.85), h = S / 2;
  for (const k of [-1, 1]) { g.add(mk(BOX, iron, S, 0.16, 0.2, 0, 0, k * h)); g.add(mk(BOX, iron, 0.2, 0.16, S, k * h, 0, 0)); }
  for (let i = 1; i < 8; i++) { const x = -h + i * S / 8; g.add(mk(BOX, iron, 0.12, 0.12, S, x, 0.02, 0)); g.add(mk(BOX, hot, 0.07, 0.04, S * 0.98, x, 0.09, 0)); }
  for (const k of [-1, 1]) g.add(mk(BOX, T('#1a1a20'), 0.2, 0.2, 1.2, k * (h + 0.3), 0.15, 0));   // two handles
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function potMesh(R) {
  const g = new THREE.Group(), steel = T('#c8ccd8', { emissive: '#3a3a4a', ei: 0.2 }), dark = T('#2a2a30'), lid = new THREE.Group();
  g.add(mk(CYL, steel, R, 2.2, R, 0, 1.1, 0)); g.add(mk(CYL, T('#9aa0ac'), R * 1.02, 0.14, R * 1.02, 0, 0.5, 0)); g.add(mk(CYL, T('#9aa0ac'), R * 1.02, 0.14, R * 1.02, 0, 1.8, 0));
  for (const k of [-1, 1]) g.add(mk(BOX, dark, 0.5, 0.18, 0.3, k * (R + 0.2), 1.9, 0));
  lid.position.y = 2.2; g.add(lid);
  lid.add(mk(CYL, steel, R * 1.06, 0.2, R * 1.06, 0, 0.1, 0)); lid.add(mk(SPH, steel, R * 0.9, 0.32, R * 0.9, 0, 0.2, 0));
  lid.add(mk(CYL, dark, 0.22, 0.4, 0.22, 0, 0.55, 0)); const valve = mk(CYL, T('#e8303a', { emissive: '#8a0a0a', ei: 0.4 }), 0.12, 0.3, 0.12, 0, 0.85, 0); lid.add(valve);
  g.traverse(o => { o.castShadow = true; }); g.userData = { lid, valve };
  return g;
}
function skewerMesh() {
  const g = new THREE.Group(), steel = T('#dfe4ee', { emissive: '#5a5a6a', ei: 0.25 }), veg = ['#e8302a', '#5ac83a', '#ffd23f', '#ffffff', '#c8783a'];
  const shaft = mk(BEAM, steel, 0.07, 0.07, 1); g.add(shaft);
  const tip = mk(CONE, steel, 0.11, 0.4, 0.11); tip.rotation.x = PI / 2; g.add(tip);
  const bits = []; for (let i = 0; i < 6; i++) { const b = mk(i % 2 ? BOX : SPH, T(veg[i % 5]), 0.26, 0.26, 0.2); g.add(b); bits.push(b); }
  g.add(mk(SPH, T('#5a3a1a'), 0.16, 0.16, 0.16));
  g.userData = { shaft, tip, bits };
  return g;
}
const popcornMesh = () => { const g = new THREE.Group(), w = T('#fff8e8'); g.add(mk(SPH, w, 0.2, 0.17, 0.2)); g.add(mk(SPH, w, 0.15, 0.15, 0.15, 0.13, 0.08, 0.04)); g.add(mk(SPH, w, 0.14, 0.13, 0.14, -0.1, 0.1, -0.06)); g.add(mk(SPH, T('#ffd23f'), 0.07, 0.07, 0.07, 0, -0.12, 0)); return g; };

Object.assign(ARM_ABIL, {
  pancake_flip: { name: 'Pancake Flip', slot: 'B', basic: true, elem: 'fire', cd: 0, mul: 0.8, desc: 'The overhead swing flips the peas in front of you up into the air like pancakes. They spin, land and are dizzy for a moment.',
    run(c) {
      const L = c.arc(c.cx, c.cz, c.yaw, 140, c.L(3.2)); c.sfx('bonk', c.cx, c.cz, 0.7);
      if (!L.length) return;
      c.deal(L, 0.8, { kb: 2, up: 10, stun: 0.7 });
      for (const e of L.slice(0, 4)) {
        c.fx.burst('sparks', e.x, 1, e.z, { cols: CHEF, n: 4 });
        const p = mk(SPH, T('#e8b060', { emissive: '#8a4a10', ei: 0.3 }), 0.55, 0.09, 0.55), ex = e.x, ez = e.z;
        c.obj(p, 0.6, (dt, k, t) => { p.position.set(ex, 1.2 + arcY(t / 0.6, 2.2), ez); p.rotation.x = t * 13; p.scale.setScalar(t > 0.45 ? (0.6 - t) / 0.15 : 1); });
      }
    } },
  hot_oil: { name: 'Hot Oil', slot: 'E', elem: 'fire', cd: 5, mul: 1.0, aoe: '100° cone · 6 m + 3 s puddle', type: 'Cone', icon: ['oil', 'fire'], cols: CHEF,
    desc: 'Splash a wave of boiling oil out of the pan in a cone in front of you. It burns every pea it hits and leaves a slippery puddle of burning oil for 3 seconds that makes the peas slide around.',
    run(c) {
      c.anim('slashH', { dur: 0.4 }); c.lock(0.35, 0.3); c.sfx('sizzle'); c.sfx('splash', null, null, 0.5);
      const yaw = c.yaw, Rr = c.L(6), [ox, oz] = c.reach(c.cx + Math.sin(yaw) * c.L(3.4), c.cz + Math.cos(yaw) * c.L(3.4), c.cx, c.cz), r = c.A(2.6);
      for (let i = 0, n = c.fx.n(40); i < n; i++) { const a = yaw + rand(-0.85, 0.85), v = rand(6, 14); c.fx.spawn({ x: c.cx + Math.sin(a), y: 1.1, z: c.cz + Math.cos(a), vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(1, 4), life: rand(0.35, 0.55), s0: rand(0.2, 0.36), s1: 0.06, col: i % 3 ? CHEF[1] : '#ffe8a0', f: i % 2 ? PF.goo : PF.flame, g: 10, add: i % 2 === 1 }); }
      c.slash({ span: 100, r0: 0.8, r1: Rr, dur: 0.3, cols: CHEF, y: 0.7 });
      c.at(0.08, () => c.deal(c.arc(c.cx, c.cz, yaw, 100, Rr), 1.0, { kb: 6 }));
      c.at(0.15, () => {
        const pool = new THREE.Group(), d = floorDisc(CHEF[1], 0.5, r, 0, 0), dk = floorDisc('#ffe07a', 0.3, r * 0.6, 0.3, -0.2, 0.065); pool.add(d, dk); pool.position.set(ox, 0, oz);
        c.obj(pool, 3.2, (dt, k, t) => { const s = Math.min(1, t / 0.15); pool.scale.setScalar(s * (1 + 0.03 * Math.sin(t * 9))); fade(pool, Math.min(1, (3.2 - t) / 0.4)); if (Math.random() < 0.5) flames(c, ox, oz, r, 1, 0.7); });
      });
      c.every(0.4, 0.4, 7, i => { const L = c.circle(ox, oz, r); if (L.length) c.deal(L, 0.2, { kb: 3.5, fromE: e => [e.x + rand(-1, 1), e.z + rand(-1, 1)], noExtra: true }); if (i % 2 === 0) c.sfx('sizzle', ox, oz, 0.35); });
    } },
  rolling_pin: { name: 'Rolling Pin', slot: 'R', elem: 'fire', cd: 10, mul: 1.8, aoe: '4.2 m wide · 12 m', type: 'Line', icon: ['pin', 'fire'], cols: CHEF,
    desc: 'Roll a giant rolling pin 12 m forward. It flattens every pea it rolls over, pushes them along and leaves them dizzy (stunned) for 1.2 seconds.',
    run(c) {
      c.anim('thrust', { dur: 0.4 }); c.lock(0.4, 0); c.sfx('rumble');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw), W = c.A(4.2), x0 = c.cx + dx * 0.9, z0 = c.cz + dz * 0.9, dur = 0.9, hit = new Set();
      const [ex, ez] = c.reach(x0 + dx * c.L(12), z0 + dz * c.L(12), x0, z0), D = Math.hypot(ex - x0, ez - z0), m = pinMesh(W), roll = m.userData.roll;
      c.obj(m, dur + 0.35, (dt, k, t) => {
        const d = D * Math.min(1, t / dur) + (t > dur ? (t - dur) * 2 : 0), x = x0 + dx * d, z = z0 + dz * d;
        m.position.set(x, 0.6, z); m.rotation.y = yaw; roll.rotation.x += dt * (t < dur ? D / dur : 2) / 0.6; m.scale.setScalar(t > dur ? Math.max(0.01, 1 - (t - dur) / 0.35) : Math.min(1, t / 0.1));
        if (Math.random() < 0.8 * c.fx.q) c.fx.spawn({ x: x + sx * rand(-W / 2, W / 2), y: 0.1, z: z + sz * rand(-W / 2, W / 2), vx: -dx * 2 + rand(-1, 1), vy: rand(0.5, 2), vz: -dz * 2 + rand(-1, 1), life: rand(0.5, 0.9), s0: rand(0.3, 0.5), s1: 0.6, col: '#fff8ec', f: PF.smoke, add: false, a: 0.5 });
        if (t <= dur) {
          const L = c.line(x + sx * W / 2, z + sz * W / 2, x - sx * W / 2, z - sz * W / 2, 1.7).filter(e => !hit.has(e.id));
          if (L.length) { for (const e of L) hit.add(e.id); c.deal(L, 1.8, { kb: 8, stun: 1.2, heavy: true, fromE: e => [e.x - dx, e.z - dz] }); c.sfx('bonk', x, z, 0.8); c.shake(0.2); for (const e of L) c.fx.burst('sparks', e.x, 1, e.z, { cols: CHEF, n: 5 }); }
        }
      });
    } },
  grill_slam: { name: 'Grill Slam', slot: 'T', elem: 'fire', cd: 15, mul: 1.4, aoe: '6 x 6 m grill · 2 s', type: 'AOE', icon: ['grill', 'fire'], cols: CHEF,
    desc: 'Slam a giant red-hot grill down on the peas. They\'re pinned under it for 2 seconds while flames burst up through the bars three times, then they\'re thrown off it.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3.5), S = c.A(6), h = S / 2, yaw = c.yaw, [dx, dz] = dirOf(yaw), hitT = 0.55;
      c.anim('slam', { dur: 0.6 }); c.lock(0.55, 0); c.sfx('whoosh');
      c.fx.decal({ x: px - dx * h, z: pz - dz * h, yaw, l: S, w: S, dur: hitT, col: CHEF[2] });
      const g = grillMesh(S);
      c.obj(g, hitT + 2.25, (dt, k, t) => {
        const y = t < hitT ? lerp(9, 0.3, sm(0.15, hitT, t) ** 2) : t < hitT + 1.9 ? 0.3 + Math.max(0, 0.15 - (t - hitT)) * Math.sin(t * 60) : 0.3 + (t - hitT - 1.9) * 12;
        g.position.set(px, y, pz); g.rotation.y = yaw; fade(g, 1); g.visible = t < hitT + 2.2;
      });
      c.at(hitT, () => {
        c.deal(inSquare(c, px, pz, yaw, h), 1.4, { kb: 0, stun: 2.2, heavy: true });
        c.boom(px, pz, h, { cols: CHEF, dome: false, shake: 0.8 }); c.fx.burst('dust', px, 0.2, pz, { n: 14, scale: 1.6 }); c.stop(0.07); c.sfx('clang', px, pz); c.sfx('slam', px, pz);
      });
      for (let j = 0; j < 3; j++) c.at(hitT + 0.5 + j * 0.45, () => {
        c.deal(inSquare(c, px, pz, yaw, h), 0.8, { kb: 0, stun: 0.6, noExtra: j > 0 });
        const [sx, sz] = sideOf(yaw);
        for (let i = 1; i < 8; i++) { const u = -h + i * S / 8; for (let q = 0; q < 3; q++) { const v = rand(-h, h); flames(c, px + sx * u + dx * v, pz + sz * u + dz * v, 0.2, 1, 1.4); } }
        c.light(px, pz, CHEF[1], 6, S * 2, 0.4, 1); c.sfx('sizzle', px, pz); c.sfx('poof', px, pz, 0.4);
      });
      c.at(hitT + 1.9, () => { c.deal(inSquare(c, px, pz, yaw, h + 0.5), 0.6, { kb: 6, up: 7, from: [px, pz] }); c.sfx('clang', px, pz, 0.6); c.fx.burst('smoke', px, 0.6, pz, { n: 10, scale: 1.4 }); });
    } }
});
Object.assign(ARM_EVO, {
  hot_oil: { name: 'Popcorn Party', icon: ['popcorn'], mul: 0.8, aoe: '18 kernels · 1.9 m pops', type: 'AOE',
    desc: 'Throw a big handful of popcorn kernels all around the peas. They sizzle for a moment, then pop one after another in a chain of little explosions, and every pop throws the peas a little higher.',
    run(c) {
      c.anim('slashH', { dur: 0.4 }); c.lock(0.35, 0.3); c.sfx('throw'); c.sfx('sizzle', null, null, 0.5);
      const [ax, az] = c.aim(c.L(8), 3), peas = c.nearest(c.cx, c.cz, c.L(10), 9), N = 18, x0 = c.cx, z0 = c.cz;
      for (let i = 0; i < N; i++) {
        let x, z; if (peas.length && i < peas.length * 2) { const e = peas[i % peas.length]; x = e.x + rand(-1.1, 1.1); z = e.z + rand(-1.1, 1.1); } else { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * c.A(4.5); x = ax + Math.sin(a) * r; z = az + Math.cos(a) * r; }
        [x, z] = c.reach(x, z, x0, z0);
        const land = 0.25 + i * 0.012, pop = 0.6 + i * 0.075, k = mk(SPH, T('#ffc83a', { emissive: '#c86a00', ei: 0.5 }), 0.13, 0.17, 0.13);
        c.obj(k, pop, (dt, kk, t) => { if (t < land) { const u = t / land; k.position.set(lerp(x0, x, u), 1.2 + arcY(u, 2), lerp(z0, z, u)); } else { k.position.set(x + Math.sin(t * 50) * 0.04, 0.15, z); k.scale.setScalar(1 + (t - land) * 0.6); } });
        c.at(pop, () => {
          const r = c.A(1.9); c.deal(c.circle(x, z, r), 0.8, { kb: 3, up: 5 + i * 0.35, from: [x, z], noExtra: i % 3 !== 0 });
          c.ring(x, z, r, { cols: CHEF, dur: 0.25 }); c.fx.burst('fire', x, 0.3, z, { cols: CHEF, n: 5 }); c.sfx('pop', x, z, 0.6); if (i % 4 === 0) c.sfx('explode', x, z, 0.25);
          for (let q = 0; q < 2; q++) { const pc = popcornMesh(), vx = rand(-2.5, 2.5), vz = rand(-2.5, 2.5), vy = rand(5, 8); c.obj(pc, 0.9, (dt, kk, t) => { pc.position.set(x + vx * t, 0.3 + vy * t - 9 * t * t, z + vz * t); pc.rotation.set(t * 8, t * 5, 0); if (pc.position.y < 0.15) pc.position.y = 0.15; pc.scale.setScalar(Math.min(1, t * 8) * (t > 0.7 ? (0.9 - t) / 0.2 : 1) + 0.001); }); }
        });
      }
    } },
  rolling_pin: { name: 'Skewer & Roast', icon: ['skewer'], mul: 1.6, aoe: '10 m skewer + 3 m roast', type: 'Pull',
    desc: 'Stab a giant kebab skewer 10 m forward. It spears every pea in the line and drags them all back to you, then a burst of fire roasts them right in front of you.',
    run(c) {
      c.anim('thrust', { dur: 0.45 }); c.lock(0.8, 0); c.sfx('stab'); c.sfx('whoosh');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), x0 = c.cx + dx * 0.6, z0 = c.cz + dz * 0.6, [ex, ez] = c.reach(x0 + dx * c.L(10), z0 + dz * c.L(10), x0, z0), D = Math.max(1, Math.hypot(ex - x0, ez - z0)), W = c.A(1.6);
      const m = skewerMesh(), { shaft, tip, bits } = m.userData;
      c.obj(m, 0.85, (dt, k, t) => {
        const L = t < 0.14 ? D * (t / 0.14) : t < 0.24 ? D : t < 0.56 ? lerp(D, 1.6, sm(0.24, 0.56, t)) : lerp(1.6, 0.3, sm(0.65, 0.85, t));
        m.position.set(c.cx + dx * 0.6, 1.0, c.cz + dz * 0.6); m.rotation.y = yaw; shaft.scale.set(0.07, 0.07, L); tip.position.z = L + 0.15;
        bits.forEach((b, i) => { b.position.z = L * (0.35 + i * 0.1); b.rotation.z = i; });
      });
      c.at(0.12, () => {
        const L = c.line(x0, z0, ex, ez, W);
        L.forEach((e, i) => { const d = Math.hypot(e.x - c.cx, e.z - c.cz); c.deal([e], 1.6, { kb: -Math.max(3, (d - 1.6) * 6.5), stun: 0.7, from: [c.cx, c.cz], noExtra: i > 0 }); c.fx.burst('hit', e.x, 1, e.z, { cols: CHEF, scale: 0.8 }); });
        if (L.length) { c.sfx('stab', ex, ez); c.stop(0.05); }
      });
      c.at(0.62, () => {
        const [fx, fz] = c.fwd(2, yaw, c.cx, c.cz), r = c.A(3);
        c.deal(c.circle(fx, fz, r), 4.0, { kb: 6, up: 4, from: [c.cx, c.cz] });
        c.boom(fx, fz, r, { cols: CHEF, type: 'fire', shake: 0.5 }); flames(c, fx, fz, r, 14, 1.3); c.sfx('explode', fx, fz, 0.6); c.sfx('sizzle', fx, fz);
      });
    } },
  grill_slam: { name: 'Pressure Cooker', icon: ['cooker'], mul: 4.6, aoe: '4.5 m pot · 2.2 s + steam blast', type: 'AOE',
    desc: 'A giant pressure cooker drops over the spot you aim at and traps every pea within 4.5 m. It shakes, rattles and whistles louder and louder, then blows its lid off in a huge blast of steam that throws the peas sky-high.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3.5), R = c.A(4.5), PR = c.A(3), drop = 0.45, boil = 2.2, blow = drop + boil;
      c.anim('raise', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('whoosh');
      c.fx.decal({ x: px, z: pz, r: R, dur: drop, col: CHEF[2] });
      const pot = potMesh(PR), { lid, valve } = pot.userData; let lidY = 2.2, lidV = 0, lidR = 0;
      c.obj(pot, blow + 0.9, (dt, k, t) => {
        const y = t < drop ? lerp(10, 0, sm(0, drop, t) ** 2) : 0, shake = t > drop && t < blow ? sm(drop, blow, t) : 0;
        pot.position.set(px + Math.sin(t * 47) * 0.12 * shake, y, pz + Math.cos(t * 53) * 0.12 * shake); pot.rotation.z = Math.sin(t * 31) * 0.05 * shake;
        valve.rotation.y += dt * (4 + 40 * shake);
        if (t >= blow) { lidV -= 22 * dt; lidY += (lidV + 26) * dt; lidR += dt * 9; lid.position.y = lidY; lid.rotation.set(lidR, 0, lidR * 0.6); pot.scale.setScalar(Math.max(0.01, 1 - (t - blow) / 0.9)); }
        if (shake > 0 && Math.random() < 0.4 + shake) c.fx.spawn({ x: px + rand(-0.2, 0.2), y: 3.2, z: pz + rand(-0.2, 0.2), vx: rand(-1, 1), vy: rand(3, 7) * (0.5 + shake), vz: rand(-1, 1), life: rand(0.4, 0.8), s0: rand(0.3, 0.5), s1: 1.2, col: '#ffffff', f: PF.smoke, add: false, a: 0.6 });
      });
      c.at(drop, () => {
        c.deal(c.circle(px, pz, R), 0.8, { kb: -8, stun: 3, heavy: true, from: [px, pz] });
        c.boom(px, pz, R, { cols: CHEF, dome: false, shake: 0.8 }); c.fx.burst('dust', px, 0.2, pz, { n: 16, scale: 1.8 }); c.stop(0.07); c.sfx('clang', px, pz); c.sfx('slam', px, pz);
      });
      c.every(drop + 0.3, 0.4, 5, i => { c.deal(c.circle(px, pz, PR + 0.6), 0.5, { kb: 0, stun: 0.7, noExtra: true }); c.sfx('whistle', px, pz, 0.25 + i * 0.12); if (i % 2) c.sfx('sizzle', px, pz, 0.4); });
      c.at(blow, () => {
        const r = R + 0.5;
        c.deal(c.circle(px, pz, r), 4.6, { kb: 10, up: 14, heavy: true, elem: 'blast', from: [px, pz] });
        c.boom(px, pz, r, { cols: ['#ffffff', '#fff0d8', CHEF[1]], type: 'explosion', shake: 1.1 }); c.fx.pillar({ x: px, z: pz, r: PR * 0.7, h: 14, dur: 0.7, col: '#ffffff', rim: CHEF[0] });
        for (let i = 0, n = c.fx.n(26); i < n; i++) { const a = rand(0, TAU), v = rand(4, 10); c.fx.spawn({ x: px, y: 2.5, z: pz, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(3, 9), life: rand(0.6, 1.1), s0: rand(0.6, 1), s1: 2, col: '#ffffff', f: PF.smoke, add: false, a: 0.55, drag: 1.5 }); }
        c.flash('#ffffff', 0.25); c.stop(0.1); c.sfx('explode', px, pz); c.sfx('whistle', px, pz, 1);
      });
    } }
});

// =================== Miner's Pickaxe (rock, dynamite and gems) ===================
const rockMesh = (s = 1, gem = -1) => { const g = new THREE.Group(); g.add(mk(ROCK, T('#7a5a3a'), 0.36 * s)); if (gem >= 0) g.add(mk(GEM, G(GEMS[gem % 5]), 0.13 * s, 0.2 * s, 0.13 * s, 0.2 * s, 0.16 * s, 0)); g.traverse(o => { o.castShadow = true; }); return g; };
function dynamiteMesh() {
  const g = new THREE.Group(), red = T('#d8302a', { emissive: '#5a0a0a', ei: 0.3 }), band = T('#3a2a1a');
  for (const x of [-0.14, 0, 0.14]) g.add(mk(CYL, red, 0.075, 0.62, 0.075, x, 0, 0));
  for (const y of [-0.14, 0.14]) g.add(mk(BOX, band, 0.44, 0.07, 0.17, 0, y, 0));
  g.add(mk(CYL, T('#e8d8a8'), 0.014, 0.26, 0.014, 0, 0.43, 0)); g.add(mk(SPH, G('#ffd23f', { add: true, opacity: 0.95 }), 0.07, 0.07, 0.07, 0, 0.57, 0));
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function fuseSparks(c, x, y, z) { if (Math.random() < 0.8 * c.fx.q) c.fx.spawn({ x, y, z, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), life: rand(0.15, 0.3), s0: rand(0.08, 0.16), s1: 0.02, col: Math.random() < 0.5 ? '#fff4a0' : '#ff8a2a', f: PF.spark, g: 8, st: 0.03 }); }
function blast(c, x, z, r, mul, o = {}) {
  c.deal(c.circle(x, z, r), mul, { kb: o.kb ?? 7, up: o.up ?? 5, from: [x, z], heavy: o.heavy, noExtra: o.noExtra, elem: o.elem });
  c.boom(x, z, r, { cols: o.cols || C.blast, type: 'explosion', shake: o.shake ?? 0.5 }); c.fx.burst('debris', x, 0.3, z, { n: 8, scale: r / 2.4 }); c.fx.burst('smoke', x, 0.6, z, { n: 6, scale: r / 2.4 });
  c.sfx('explode', x, z, o.v ?? 0.7);
}
function cartMesh() {
  const g = new THREE.Group(), rust = T('#8a4a2a', { emissive: '#2a0a04', ei: 0.2 }), iron = T('#3a3a44'), gold = T('#ffd23f', { emissive: '#c88a00', ei: 0.6 });
  g.add(mk(BOX, rust, 1.6, 0.9, 2.2, 0, 0.85, 0)); g.add(mk(BOX, iron, 1.7, 0.12, 2.3, 0, 1.3, 0)); g.add(mk(BOX, iron, 1.7, 0.12, 2.3, 0, 0.42, 0));
  for (let i = 0; i < 7; i++) g.add(mk(GEM, i % 3 ? gold : G(GEMS[i % 5]), 0.28, 0.24, 0.28, rand(-0.5, 0.5), 1.45 + rand(0, 0.2), rand(-0.7, 0.7)));
  const wheels = []; for (const x of [-0.85, 0.85]) for (const z of [-0.7, 0.7]) { const w = mk(CYL, iron, 0.36, 0.16, 0.36, x, 0.36, z); w.rotation.z = PI / 2; g.add(w); wheels.push(w); }
  g.traverse(o => { o.castShadow = true; }); g.userData.wheels = wheels;
  return g;
}
// two rails with sleepers from (x0, z0) along yaw for D metres (they appear from the start to the end over grow seconds)
function railsMesh(D) {
  const g = new THREE.Group(), steel = T('#b8bcc8', { emissive: '#3a3a4a', ei: 0.2 }), wood = T('#6a4a2a');
  for (const k of [-0.55, 0.55]) g.add(mk(BOX, steel, 0.1, 0.1, D, k, 0.12, D / 2));
  for (let z = 0.4; z < D; z += 0.8) g.add(mk(BOX, wood, 1.6, 0.08, 0.3, 0, 0.05, z));
  return g;
}
function drillMesh() {
  const g = new THREE.Group(), steel = T('#c8ccd8', { emissive: '#3a3a4a', ei: 0.25 }), yel = T('#ffd23f', { emissive: '#8a6a00', ei: 0.3 }), bit = new THREE.Group();
  g.add(bit); const cone = mk(CONE, steel, 0.9, 2.6, 0.9, 0, -1.3, 0); cone.rotation.x = PI; bit.add(cone);
  for (let i = 0; i < 6; i++) { const r = mk(TOR, T('#8a909c'), 0.85 - i * 0.13, 0.85 - i * 0.13, 2.5, 0, -0.2 - i * 0.38, 0); r.rotation.x = PI / 2 + 0.25; bit.add(r); }
  g.add(mk(CYL, yel, 1.1, 1.2, 1.1, 0, 0.6, 0)); g.add(mk(CYL, T('#1a1a20'), 1.15, 0.2, 1.15, 0, 0.4, 0)); g.add(mk(CYL, T('#1a1a20'), 1.15, 0.2, 1.15, 0, 0.9, 0));
  g.add(mk(CYL, T('#3a3a44'), 0.25, 1.4, 0.25, 0, 1.8, 0)); g.add(mk(SPH, G('#ff4a2a'), 0.18, 0.18, 0.18, 0, 2.55, 0));
  g.traverse(o => { o.castShadow = true; }); g.userData.bit = bit;
  return g;
}
const gemRain = (c, x, z, n, r) => { for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), v = rand(2, 6) * r / 3; c.fx.spawn({ x, y: 1, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(6, 12), life: rand(0.7, 1.1), s0: rand(0.2, 0.35), s1: 0.1, col: GEMS[i % 5], f: PF.shard, g: 16, vr: rand(-8, 8) }); } };

Object.assign(ARM_ABIL, {
  ore_burst: { name: 'Ore Burst', slot: 'B', basic: true, elem: 'blast', cd: 0, mul: 0.5, desc: 'The slam cracks the floor and throws three chunks of rock forward in a fan. Each one hits up to two peas.',
    run(c) {
      const [x, z] = c.fwd(1.4, c.yaw, c.cx, c.cz); c.sfx('dig', x, z, 0.6); c.fx.burst('debris', x, 0.2, z, { n: 6 });
      for (let i = -1; i <= 1; i++) { const r = rockMesh(1, i === 0 ? 2 : -1); c.proj({ mesh: r, x, z, y: 0.8, yaw: c.yaw + i * 0.28, speed: 17, range: c.L(7), r: c.A(0.8), mul: 0.5, kb: 5, pierce: 2, sparks: false, cols: ORE, each: (p, dt) => { r.rotation.x += dt * 8; r.rotation.z += dt * 5; } }); }
    } },
  dynamite: { name: 'Dynamite', slot: 'E', elem: 'blast', cd: 6, mul: 1.4, aoe: '3 sticks · 2.8 m blasts', type: 'Bombs', icon: ['dynamite', 'blast'], cols: ORE,
    desc: 'Throw three bundles of dynamite with fizzing fuses. They bounce across the floor and blow up one after another, each one throwing every pea within 2.8 m into the air.',
    run(c) {
      c.anim('cast', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('throw'); c.sfx('fizz', null, null, 0.6);
      const x0 = c.cx, z0 = c.cz;
      for (let i = 0; i < 3; i++) {
        const yaw = c.yaw + (i - 1) * 0.32, d = c.L(4.5 + i * 1.5), [lx, lz] = c.reach(x0 + Math.sin(yaw) * d, z0 + Math.cos(yaw) * d, x0, z0), [bx, bz] = c.reach(lx + Math.sin(yaw) * 0.9, lz + Math.cos(yaw) * 0.9, lx, lz), fl = 0.38, boomT = 1.15 + i * 0.16, m = dynamiteMesh();
        c.at(0.16, () => c.obj(m, boomT - 0.16, (dt, k, t) => {
          let x, y, z; if (t < fl) { const u = t / fl; x = lerp(x0, lx, u); z = lerp(z0, lz, u); y = 1.2 + arcY(u, 2.6); m.rotation.x = t * 14; }
          else if (t < fl + 0.25) { const u = (t - fl) / 0.25; x = lerp(lx, bx, u); z = lerp(lz, bz, u); y = 0.35 + arcY(u, 0.7); m.rotation.x = t * 10; }
          else { x = bx; z = bz; y = 0.35; m.rotation.x = PI / 2; m.scale.setScalar(1 + Math.sin(t * 30) * 0.06 * (t / (boomT - 0.16))); }
          m.position.set(x, y, z); m.rotation.y = yaw; fuseSparks(c, x, y + 0.5, z);
        }));
        c.at(boomT, () => blast(c, bx, bz, c.A(2.8), 1.4, { cols: ORE, noExtra: i > 0, shake: 0.45 }));
      }
    } },
  mine_cart: { name: 'Mine Cart', slot: 'R', elem: 'blast', cd: 10, mul: 1.8, aoe: '12 m track + 4 m crash', type: 'Line', icon: ['cart', 'blast'], cols: ORE,
    desc: 'Lay a rail track 12 m forward and send a mine cart full of gold racing down it. It rams every pea on the track and shoves them all down the rails to the end, where it crashes into them in an explosion of gold.',
    run(c) {
      c.anim('slam', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('clang', null, null, 0.6);
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), x0 = c.cx + dx * 0.8, z0 = c.cz + dz * 0.8, [ex, ez] = c.reach(x0 + dx * c.L(12), z0 + dz * c.L(12), x0, z0), D = Math.max(2, Math.hypot(ex - x0, ez - z0)), W = c.A(2.8), ride = 0.85, hit = new Set();
      const rails = railsMesh(D); rails.position.set(x0, 0, z0); rails.rotation.y = yaw;
      c.obj(rails, 0.35 + ride + 0.9, (dt, k, t) => { const n = rails.children.length; rails.children.forEach((r, i) => { r.visible = i < 2 ? t > 0.02 : (i - 2) / (n - 2) < t / 0.3; }); rails.children[0].scale.z = rails.children[1].scale.z = Math.min(1, t / 0.3) + 0.001; rails.children[0].position.z = rails.children[1].position.z = D / 2 * Math.min(1, t / 0.3); });
      const cart = cartMesh(), wh = cart.userData.wheels;
      c.at(0.3, () => { c.sfx('rumble'); c.obj(cart, ride + 0.05, (dt, k, t) => {
        const u = Math.min(1, t / ride), d = D * u * u * (1.6 - 0.6 * u), x = x0 + dx * d, z = z0 + dz * d;
        cart.position.set(x, 0.12 + Math.abs(Math.sin(t * 30)) * 0.05, z); cart.rotation.y = yaw; for (const w of wh) w.rotation.x += dt * 25;
        if (Math.random() < c.fx.q) c.fx.spawn({ x: x + rand(-0.6, 0.6), y: 0.15, z: z + rand(-0.6, 0.6), vx: -dx * 3 + rand(-1, 1), vy: rand(1, 3), vz: -dz * 3 + rand(-1, 1), life: rand(0.2, 0.35), s0: rand(0.08, 0.15), s1: 0.02, col: '#fff4a0', f: PF.spark, g: 8, st: 0.03 });
        const L = c.line(x - dx * 1.1, z - dz * 1.1, x + dx * 1.1, z + dz * 1.1, W).filter(e => !hit.has(e.id));
        if (L.length) { L.forEach((e, j) => { hit.add(e.id); const d = Math.hypot(ex - e.x, ez - e.z); c.deal([e], 1.8, { kb: -Math.min(60, Math.max(4, (d - 0.8) * 6.5)), up: 3, stun: 1.0, heavy: true, from: [ex, ez], noExtra: j > 0 }); }); c.sfx('heavyhit', x, z, 0.6); c.shake(0.2); }
      }); });
      c.at(0.3 + ride, () => {
        blast(c, ex, ez, c.A(4), 2.4, { cols: ORE, shake: 0.6, v: 0.9 }); gemRain(c, ex, ez, 14, 3); for (let i = 0, m = c.fx.n(16); i < m; i++) { const a = rand(0, TAU), v = rand(2, 6); c.fx.spawn({ x: ex, y: 1, z: ez, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(5, 10), life: rand(0.6, 1), s0: rand(0.22, 0.34), s1: 0.1, col: i % 2 ? '#ffd23f' : '#fff4a0', f: PF.star, g: 16, vr: rand(-8, 8) }); } c.sfx('clang', ex, ez); c.sfx('chime', ex, ez, 0.4);
      });
    } },
  diamond_drill: { name: 'Diamond Drill', slot: 'T', elem: 'blast', cd: 15, mul: 3.0, aoe: '3.5 m quakes · 2.5 s + geyser', type: 'AOE', icon: ['drill', 'blast'], cols: ORE,
    desc: 'Plant a giant drill where you aim. It shakes the ground for 2.5 seconds, stunning the peas around it again and again, then it hits a vein of diamonds: a geyser blasts every pea into the air and a rain of gems falls around it.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), R = c.A(3.5), geyT = 2.9;
      c.anim('plant', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('thud', px, pz); c.sfx('drill', px, pz);
      const m = drillMesh(), bit = m.userData.bit;
      c.obj(m, geyT + 0.4, (dt, k, t) => { const y = t < 0.35 ? lerp(6, 2.6, sm(0, 0.35, t)) : lerp(2.6, 1.0, sm(0.35, geyT, t)); m.position.set(px + Math.sin(t * 60) * 0.05, y, pz + Math.cos(t * 55) * 0.05); bit.rotation.y += dt * 30; m.scale.setScalar(t > geyT ? Math.max(0.01, 1 - (t - geyT) / 0.4) : 1); if (t > 0.35 && t < geyT) { c.fx.burst('dust', px + rand(-1, 1), 0.1, pz + rand(-1, 1), { n: 1 }); if (Math.random() < 0.3) c.fx.burst('debris', px, 0.2, pz, { n: 1 }); } });
      c.every(0.5, 0.48, 5, i => { c.deal(c.circle(px, pz, R), 0.4, { kb: 2, stun: 0.6, from: [px, pz], noExtra: i > 0 }); c.ring(px, pz, R, { cols: ORE, dur: 0.35 }); c.shake(0.2); c.sfx('drill', px, pz, 0.4); c.sfx('thud', px, pz, 0.4); });
      c.at(geyT, () => {
        const r = c.A(3.2);
        c.deal(c.circle(px, pz, r), 3.0, { kb: 4, up: 12, heavy: true, from: [px, pz] });
        c.fx.pillar({ x: px, z: pz, r: r * 0.55, h: 12, dur: 0.6, col: '#7af0ff', rim: '#ffffff' }); c.boom(px, pz, r, { cols: ['#ffffff', '#7af0ff', '#3a8aff'], type: 'magic', shake: 0.8 });
        gemRain(c, px, pz, 30, r); c.flash('#7af0ff', 0.15); c.stop(0.07); c.sfx('explode', px, pz); c.sfx('chime', px, pz); c.sfx('shatter', px, pz, 0.6);
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * TAU + rand(-0.2, 0.2), d = rand(1.2, c.A(4.6)), [gx, gz] = c.reach(px + Math.sin(a) * d, pz + Math.cos(a) * d, px, pz), ft = 0.55 + i * 0.05, gem = mk(GEM, G(GEMS[i % 5]), 0.35, 0.5, 0.35);
          c.obj(gem, ft, (dt, k, t) => { const u = t / ft; gem.position.set(lerp(px, gx, u), 1 + arcY(u, 6), lerp(pz, gz, u)); gem.rotation.y += dt * 10; });
          c.at(c.T + ft, () => { c.deal(c.circle(gx, gz, c.A(1.2)), 0.5, { kb: 3, from: [gx, gz], noExtra: true }); c.fx.burst('ice', gx, 0.3, gz, { cols: ['#ffffff', GEMS[i % 5], GEMS[(i + 2) % 5]], n: 5 }); if (i % 3 === 0) c.sfx('shatter', gx, gz, 0.3); });
        }
      });
    } }
});
Object.assign(ARM_EVO, {
  dynamite: { name: 'Burrow', icon: ['burrow'], mul: 0.9, aoe: '9 m tunnel + 3.2 m burst', type: 'Dash',
    desc: 'Dive into the ground and tunnel 9 m forward. Every pea you pass under is thrown into the air, then you burst out of the ground in an explosion of rock. Nothing can hurt you underground.',
    run(c) {
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [ex, ez] = c.reach(c.cx + dx * c.L(9), c.cz + dz * c.L(9), c.cx, c.cz), dur = 0.7, hit = new Set(), t0 = 0.18;
      c.anim('slam', { dur: 0.3 }); c.iframes(t0 + dur + 0.5); c.lock(t0 + dur + 0.35, 0); c.sfx('dig');
      c.at(t0, () => { c.fx.burst('debris', c.cx, 0.2, c.cz, { n: 10 }); c.fx.burst('dust', c.cx, 0.2, c.cz, { n: 10, scale: 1.3 }); if (!c.ghost && c.c.vanish) c.c.vanish(dur + 0.05); c.dash(ex, ez, dur); c.sfx('rumble'); });
      const mound = new THREE.Group(); for (let i = 0; i < 7; i++) mound.add(mk(ROCK, T(i % 2 ? '#6a4a2a' : '#8a6a4a'), rand(0.3, 0.5), rand(0.2, 0.35), rand(0.3, 0.5), rand(-0.6, 0.6), 0.1, rand(-0.6, 0.6)));
      c.at(t0, () => c.obj(mound, dur + 0.05, (dt, k, t) => {
        mound.position.set(c.cx, Math.sin(t * 40) * 0.05, c.cz); mound.rotation.y += dt * 4;
        c.fx.burst('dust', c.cx + rand(-0.4, 0.4), 0.1, c.cz + rand(-0.4, 0.4), { n: 1, scale: 1.2 }); if (Math.random() < 0.5) c.fx.burst('debris', c.cx, 0.2, c.cz, { n: 1 });
        const L = c.circle(c.cx, c.cz, c.A(1.7)).filter(e => !hit.has(e.id));
        if (L.length) { for (const e of L) hit.add(e.id); c.deal(L, 0.9, { kb: 2, up: 9, from: [c.cx, c.cz], noExtra: true }); c.sfx('thud', c.cx, c.cz, 0.5); }
      }));
      c.at(t0 + dur, () => {
        c.anim('uppercut', { dur: 0.45 }); const r = c.A(3.2);
        blast(c, ex, ez, r, 2.2, { cols: ORE, up: 10, kb: 8, heavy: true, shake: 0.7, v: 0.9 });
        c.spikes(Array.from({ length: 8 }, (_, i) => [ex + Math.sin(i / 8 * TAU) * r * 0.6, ez + Math.cos(i / 8 * TAU) * r * 0.6]), { col: '#6a4a2a', glow: ORE[1], h: 1.4, r: 0.4, dur: 0.8 });
        c.stop(0.06); c.sfx('crack', ex, ez);
      });
    } },
  mine_cart: { name: 'Fissure', icon: ['fissure'], mul: 3.4, aoe: '12 m crack · stuck 1.5 s + eruption', type: 'Line',
    desc: 'Strike the ground so hard it splits open in a jagged crack 12 m long. Every pea along it falls in and is stuck for 1.5 seconds, then rock spikes and fire burst out of the whole crack.',
    run(c) {
      c.anim('slam', { dur: 0.55 }); c.lock(0.55, 0); c.sfx('slam'); c.sfx('crack');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw), x0 = c.cx + dx * 1, z0 = c.cz + dz * 1, [ex, ez] = c.reach(x0 + dx * c.L(12), z0 + dz * c.L(12), x0, z0), D = Math.max(2, Math.hypot(ex - x0, ez - z0)), W = c.A(2.6), n = 10;
      const pts = []; for (let i = 0; i <= n; i++) { const f = i / n * D, off = i === 0 ? 0 : (i % 2 ? 1 : -1) * rand(0.4, 0.9); pts.push([x0 + dx * f + sx * off, z0 + dz * f + sz * off]); }
      const segs = new THREE.Group(), lav = [];
      for (let i = 0; i < n; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
        const dark = mk(BOX, T('#1a0e08'), 0.7, 0.04, L + 0.2, (ax + bx) / 2, 0.05, (az + bz) / 2); dark.rotation.y = a; segs.add(dark);
        const lava = mk(BOX, gm(ORE[1], 0.95), 0.3, 0.05, L + 0.1, (ax + bx) / 2, 0.07, (az + bz) / 2); lava.rotation.y = a; segs.add(lava); lav.push([dark, lava]);
      }
      c.obj(segs, 2.4, (dt, k, t) => { lav.forEach(([d, l], i) => { const on = t > i * 0.035; d.visible = l.visible = on; l.scale.x = 1 + 0.5 * Math.sin(t * 12 + i) * (t > 1.0 ? 1.6 : 1); }); fade(segs, Math.min(1, (2.4 - t) / 0.4)); });
      const onCrack = () => c.foes().filter(e => { for (let i = 0; i < n; i++) { const [, , d] = onSeg(e.x, e.z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); if (d < W / 2 + (e.r || 0.5) * 0.7) return true; } return false; });
      c.at(0.2, () => { c.deal(onCrack(), 0.8, { kb: 0, stun: 1.6, heavy: true }); c.shake(0.5); c.fx.burst('dust', (x0 + ex) / 2, 0.2, (z0 + ez) / 2, { n: 14, scale: 1.6 }); for (let i = 0; i <= n; i += 2) c.fx.burst('debris', pts[i][0], 0.2, pts[i][1], { n: 2 }); });
      c.every(0.45, 0.25, 3, () => { for (let i = 0; i <= n; i += 2) c.fx.burst('fire', pts[i][0], 0.2, pts[i][1], { cols: ORE, n: 2 }); c.sfx('rumble', (x0 + ex) / 2, (z0 + ez) / 2, 0.4); });
      c.at(1.35, () => {
        c.spikes(pts.map(([x, z], i) => [x + rand(-0.3, 0.3), z + rand(-0.3, 0.3), i * 0.02]), { col: '#5a3a1a', glow: ORE[1], h: 2.1, r: 0.5, dur: 1.0, stagger: 0.025 });
        for (let i = 0; i <= n; i += 2) c.fx.pillar({ x: pts[i][0], z: pts[i][1], r: 0.7, h: 4, dur: 0.4, col: ORE[1], rim: ORE[0] });
        c.deal(onCrack(), 3.4, { kb: 4, up: 8, heavy: true, elem: 'fire' });
        c.shake(0.8); c.stop(0.07); c.flash(ORE[1], 0.12); c.sfx('explode', (x0 + ex) / 2, (z0 + ez) / 2); c.sfx('crack', (x0 + ex) / 2, (z0 + ez) / 2);
      });
    } },
  diamond_drill: { name: 'Rolling Boulder', icon: ['boulder'], mul: 2.0, aoe: '2.2 m boulder · 5 s of bouncing + crash', type: 'Bounce',
    desc: 'Shove a giant boulder that rolls forward and bounces off the walls for 5 seconds, getting faster with every bounce. It flattens every pea it rolls over (each one at most twice a second), then smashes apart.',
    run(c) {
      c.anim('rush', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('rumble'); c.sfx('heavyhit', null, null, 0.6);
      const R = c.A(2.2), dur = 5, last = new Map(), map = c.w.map, m = new THREE.Group(), rock = mk(ROCK, T('#7a6a5a', { emissive: '#2a1a0a', ei: 0.2 }), 1.25);
      m.add(rock); for (let i = 0; i < 4; i++) m.add(mk(GEM, G(GEMS[i]), 0.22, 0.32, 0.22, Math.sin(i * 1.6) * 1.05, Math.cos(i * 2.1) * 0.8, Math.cos(i * 1.6) * 1.05)); m.traverse(o => { o.castShadow = true; });
      let x = c.cx + Math.sin(c.yaw) * 1.8, z = c.cz + Math.cos(c.yaw) * 1.8, vx = Math.sin(c.yaw), vz = Math.cos(c.yaw), sp = 9, snd = 0;
      const wall = (px, pz) => map && (map.sample(px, pz) < 0.15 || (map.gateBlocks && map.gateBlocks(px, pz, 0.3)));
      c.obj(m, dur + 0.1, (dt, k, t) => {
        const st = sp * dt, nx = x + vx * st, nz = z + vz * st, ahead = 1.1;
        if (wall(nx + vx * ahead, nz + vz * ahead)) {
          if (!wall(x - vx * ahead, nz + vz * ahead)) vx = -vx; else if (!wall(nx + vx * ahead, z - vz * ahead)) vz = -vz; else { vx = -vx; vz = -vz; }
          sp = Math.min(17, sp + 2); c.shake(0.3); c.sfx('thud', x, z, 0.8); c.fx.burst('debris', x + vx, 0.5, z + vz, { n: 5 }); c.fx.burst('dust', x, 0.3, z, { n: 6 });
        } else { x = nx; z = nz; }
        m.position.set(x, 1.15 + Math.abs(Math.sin(t * 9)) * 0.08, z); rock.rotation.x += st / 1.2; m.rotation.y = Math.atan2(vx, vz); m.scale.setScalar(Math.min(1, t / 0.15) * (t > dur - 0.1 ? 0.01 : 1) + 0.001);
        if (Math.random() < c.fx.q) c.fx.burst('dust', x - vx * 1.2, 0.1, z - vz * 1.2, { n: 1 });
        const now = t, L = c.circle(x, z, R).filter(e => !(last.get(e.id) > now - 0.5));
        if (L.length) { for (const e of L) last.set(e.id, now); c.deal(L, 2.0, { kb: 9, up: 3, heavy: true, from: [x - vx, z - vz], noExtra: true }); c.sfx('heavyhit', x, z, 0.5); }
        snd -= dt; if (snd <= 0) { snd = 0.5; c.sfx('rumble', x, z, 0.35); }
      });
      c.at(dur, () => { const r = c.A(3.5); blast(c, x, z, r, 3.0, { cols: ORE, shake: 0.7, heavy: true }); c.spikes(Array.from({ length: 6 }, (_, i) => [x + Math.sin(i) * r * 0.5, z + Math.cos(i) * r * 0.5]), { col: '#6a5a4a', glow: ORE[1], h: 1.2, r: 0.45, dur: 0.7 }); gemRain(c, x, z, 16, r); });
    } }
});

// =================== Paint Brush (paint makes peas take 20% more damage) ===================
let SPLAT = null, CANVAS = null, STAMPS = null;
function splatTex() {
  return SPLAT || (SPLAT = canvasTex(128, 128, (g, w) => {
    const c = w / 2; g.fillStyle = '#ffffff'; g.beginPath();
    for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = c * (0.56 + 0.13 * Math.sin(i * 2.7) + 0.09 * Math.cos(i * 5.3)); i ? g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) : g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
    g.closePath(); g.fill();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3, r = c * (0.74 + 0.08 * (i % 3)); g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 2.5 + (i % 3) * 2.5, 0, TAU); g.fill(); }
  }));
}
// a painted canvas (Picture Frame): bright brush strokes
function canvasArt() {
  return CANVAS || (CANVAS = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    const cols = ['#ff4ad8', '#4a8aff', '#ffd23f', '#5aff7a', '#ff7a3a', '#a85aff'];
    for (let i = 0; i < 16; i++) { g.strokeStyle = cols[i % 6]; g.lineWidth = 14 + (i * 7) % 18; g.globalAlpha = 0.85; g.beginPath(); const y = 20 + i * 14; g.moveTo(10, y + Math.sin(i) * 30); g.bezierCurveTo(80, y - 40 + i * 3, 170, y + 50 - i * 4, 246, y + Math.cos(i) * 30); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(196, 58, 26, 0, TAU); g.fill();
  }));
}
function paintMat(col, a = 0.9, map = null) { const m = new THREE.MeshBasicMaterial({ color: col, map, transparent: true, opacity: a, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); m.userData = { own: true, a }; return m; }
// a splat of paint on the floor that fades away
function splat(c, x, z, r, col, dur = 3) {
  const m = new THREE.Mesh(PLANE, paintMat(col, 0.9, splatTex())); m.position.set(x, 0.06 + Math.random() * 0.012, z); m.rotation.y = rand(0, TAU); m.renderOrder = 1;
  c.obj(m, dur, (dt, k, t) => { m.scale.setScalar(r * 2 * Math.min(1, t / 0.08) + 0.001); fade(m, Math.min(1, (dur - t) / 0.5)); });
  return m;
}
function paintBurst(c, x, z, r, n = 14, y = 0.8) { for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), v = rand(2, 6) * r / 2.2; c.fx.spawn({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(2, 6), life: rand(0.4, 0.7), s0: rand(0.18, 0.32), s1: 0.08, col: PAINTS[i % PAINTS.length], f: PF.goo, g: 14, add: false }); } }
function blobMesh(col) {
  const g = new THREE.Group(); g.add(mk(SPH, T(col, { emissive: col, ei: 0.35 }), 0.55, 0.45, 0.55));
  for (const s of [-1, 1]) { g.add(mk(SPH, T('#ffffff'), 0.13, 0.15, 0.1, s * 0.18, 0.16, 0.45)); g.add(mk(SPH, T('#1a1024'), 0.06, 0.07, 0.05, s * 0.18, 0.15, 0.54)); }
  g.add(mk(SPH, G(col, { add: true, opacity: 0.22 }), 0.8));
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function bucketMesh(col) {
  const g = new THREE.Group(), tin = T('#c8ccd8', { emissive: '#3a3a4a', ei: 0.2 });
  g.add(mk(CYL, tin, 0.5, 0.8, 0.5)); g.add(mk(CYL, T(col, { emissive: col, ei: 0.4 }), 0.46, 0.05, 0.46, 0, 0.38, 0));
  const hd = mk(TOR, tin, 0.5, 0.5, 1.5, 0, 0.42, 0); g.add(hd);
  for (const [a, l] of [[0.3, 2.5], [2.2, 1.6], [4.1, 3]]) g.add(mk(SPH, T(col, { emissive: col, ei: 0.4 }), 0.07, 0.07 * l, 0.07, Math.sin(a) * 0.5, 0.36 - l * 0.06, Math.cos(a) * 0.5));
  g.traverse(o => { o.castShadow = true; });
  return g;
}
// the Stencil Stamp shapes: a star, a heart and a lightning bolt (flat in XY, extruded along Z)
function stampGeos() {
  if (STAMPS) return STAMPS;
  const heart = new THREE.Shape(); heart.moveTo(0, -0.95); heart.bezierCurveTo(-1.25, -0.1, -1.05, 1, -0.45, 1); heart.bezierCurveTo(-0.1, 1, 0, 0.65, 0, 0.5); heart.bezierCurveTo(0, 0.65, 0.1, 1, 0.45, 1); heart.bezierCurveTo(1.05, 1, 1.25, -0.1, 0, -0.95);
  const bolt = new THREE.Shape(); [[0.3, 1.05], [-0.6, -0.08], [-0.05, -0.08], [-0.32, -1.05], [0.6, 0.15], [0.06, 0.15]].forEach(([x, y], i) => i ? bolt.lineTo(x, y) : bolt.moveTo(x, y));
  const ex = s => { const g = keep(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1, curveSegments: 10 })); g.translate(0, 0, -0.15); return g; };
  return (STAMPS = [star5Geo(), ex(heart), ex(bolt)]);
}
function stampMesh(i, col, s) {
  const g = new THREE.Group(), face = mk(stampGeos()[i], T(col, { emissive: col, ei: 0.5 }), s, s, s); face.rotation.x = -PI / 2; g.add(face);
  g.add(mk(BOX, T('#a8743a'), 1.7 * s, 0.5 * s, 1.7 * s, 0, 0.42 * s, 0)); g.add(mk(CYL, T('#5a3a1a'), 0.22 * s, 1.4 * s, 0.22 * s, 0, 1.35 * s, 0)); g.add(mk(SPH, T(col, { emissive: col, ei: 0.4 }), 0.42 * s, 0.42 * s, 0.42 * s, 0, 2.1 * s, 0));
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function frameMesh(S) {
  const g = new THREE.Group(), gold = T('#e8b830', { emissive: '#8a5a00', ei: 0.5 }), h = S / 2;
  for (const k of [-1, 1]) { g.add(mk(BOX, gold, S + 0.7, 0.35, 0.36, 0, 0.18, k * h)); g.add(mk(BOX, gold, 0.36, 0.35, S + 0.7, k * h, 0.18, 0)); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(mk(SPH, gold, 0.36, 0.3, 0.36, a * h, 0.36, b * h));
  const canvas = new THREE.Mesh(PLANE, paintMat('#ffffff', 0.7, canvasArt())); canvas.scale.set(S, 1, S); canvas.position.y = 0.1; g.add(canvas);
  g.traverse(o => { if (o !== canvas) o.castShadow = true; }); g.userData.canvas = canvas;
  return g;
}

Object.assign(ARM_ABIL, {
  paint_splat: { name: 'Paint Splat', slot: 'B', basic: true, elem: 'paint', cd: 0, mul: 0.5, desc: 'The last swing of the combo flicks a big blob of paint 7 m forward. It splats on the first pea it hits and paints every pea within 2.2 m.',
    run(c) {
      const [x, z] = c.fwd(1, c.yaw, c.cx, c.cz), col = PAINTS[(c.R() * 4) | 0], blob = mk(SPH, T(col, { emissive: col, ei: 0.6 }), 0.32);
      c.sfx('paint', x, z, 0.5);
      c.proj({ mesh: blob, x, z, y: 1.1, yaw: c.yaw, speed: 20, range: c.L(7), r: c.A(0.8), mul: 0.5, kb: 2, home: 1.2, sparks: false, cols: PAINT,
        each: (p, dt) => { const w = Math.sin(p.t * 30); blob.scale.set(1 + w * 0.15, 1 - w * 0.1, 1.2); if (Math.random() < 0.5 * c.fx.q) c.fx.spawn({ x: p.x, y: p.y, z: p.z, vy: -1, life: 0.4, s0: 0.14, s1: 0.04, col, f: PF.goo, g: 8, add: false }); },
        onEnd: p => { const r = c.A(2.2); c.deal(c.circle(p.x, p.z, r), 0.45, { kb: 3, from: [p.x, p.z], noExtra: true }); splat(c, p.x, p.z, r * 0.8, col, 2.5); paintBurst(c, p.x, p.z, r, 10); c.sfx('splat', p.x, p.z, 0.6); } });
    } },
  color_dash: { name: 'Color Dash', slot: 'E', elem: 'paint', cd: 5, mul: 0.8, aoe: '7 m stripe + splash', type: 'Dash', icon: ['stripe', 'paint'], cols: PAINT,
    desc: 'Dash 7 m forward and leave a stripe of wet paint behind you. The peas on the stripe are painted and slowed, then the whole stripe bursts in a splash of colour.',
    run(c) {
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), x0 = c.cx, z0 = c.cz, [ex, ez] = c.reach(x0 + dx * c.L(7), z0 + dz * c.L(7), x0, z0), D = Math.max(0.5, Math.hypot(ex - x0, ez - z0)), W = c.A(3), col = PAINTS[(c.R() * 4) | 0];
      c.anim('dash', { dur: 0.3 }); c.iframes(0.4); c.dash(ex, ez, 0.25); c.sfx('dash'); c.sfx('paint');
      const st = new THREE.Mesh(PLANE, paintMat(col, 0.85)), edge = new THREE.Mesh(PLANE, paintMat('#ffffff', 0.5)); st.renderOrder = edge.renderOrder = 1;
      const g = new THREE.Group(); g.add(st, edge); g.position.set(x0, 0.065, z0); g.rotation.y = yaw;
      c.obj(g, 1.2, (dt, k, t) => { const L = D * Math.min(1, t / 0.25); st.scale.set(W, 1, Math.max(0.01, L)); st.position.z = L / 2; edge.scale.set(W * 0.3, 1, Math.max(0.01, L)); edge.position.set(W * 0.15, 0.003, L / 2); fade(g, Math.min(1, (1.2 - t) / 0.35)); });
      c.at(0.12, () => c.deal(c.line(x0, z0, ex, ez, W), 0.8, { kb: 2, slow: [0.5, 1.5] }));
      c.at(0.8, () => {
        c.deal(c.line(x0, z0, ex, ez, W + 0.5), 1.4, { kb: 3, up: 4, noExtra: true });
        for (let i = 0; i <= 4; i++) { const f = i / 4 * D, x = x0 + dx * f, z = z0 + dz * f; paintBurst(c, x, z, 1.4, 5, 0.3); if (i % 2 === 0) splat(c, x, z, 1, PAINTS[(i + 1) % 4], 2); }
        c.sfx('splat', (x0 + ex) / 2, (z0 + ez) / 2); c.shake(0.2);
      });
    } },
  paint_bucket: { name: 'Paint Bucket', slot: 'R', elem: 'paint', cd: 10, mul: 0.35, aoe: '4.5 m pool · 4 s', type: 'Zone', icon: ['bucket', 'paint'], cols: PAINT,
    desc: 'Throw a bucket of paint where you aim. It spills in a big swirl of colour: the peas in it are painted, slowed down and splashed every half second for 4 seconds.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3), R = c.A(4.5), fl = 0.42, x0 = c.cx, z0 = c.cz, col = PAINTS[(c.R() * 4) | 0];
      c.anim('cast', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('throw');
      const b = bucketMesh(col);
      c.at(0.16, () => c.obj(b, fl + 3.6, (dt, k, t) => { if (t < fl) { const u = t / fl; b.position.set(lerp(x0, px, u), 1.2 + arcY(u, 3), lerp(z0, pz, u)); b.rotation.set(t * 12, 0, 0); } else { b.position.set(px, 0.42, pz); b.rotation.set(PI / 2, 0, 0); b.scale.setScalar(t > fl + 3.3 ? Math.max(0.01, (fl + 3.6 - t) / 0.3) : 1); } }));
      c.at(0.16 + fl, () => {
        c.deal(c.circle(px, pz, R), 0.8, { kb: 3, slow: [0.45, 1], from: [px, pz] }); c.sfx('splash', px, pz); c.sfx('splat', px, pz);
        splat(c, px, pz, R * 0.7, col, 4.3); paintBurst(c, px, pz, R, 20);
        for (let i = 0; i < 12; i++) { const a = i * 0.9, r = R * (0.25 + i / 12 * 0.7); c.at(c.T + i * 0.03, () => splat(c, px + Math.sin(a) * r, pz + Math.cos(a) * r, 0.6 + i * 0.06, PAINTS[i % 4], 4.2 - i * 0.03)); }
        c.zone({ x: px, z: pz, r: R, dur: 4, every: 0.5, mul: 0.35, elem: 'paint', slow: [0.45, 0.8], kind: 'paint', cols: PAINT });
      });
    } },
  picture_frame: { name: 'Picture Frame', slot: 'T', elem: 'paint', cd: 15, mul: 3.6, aoe: '6 x 6 m frame · frozen 2.5 s', type: 'Control', icon: ['frame', 'paint'], cols: PAINT,
    desc: 'Drop a giant golden picture frame on the floor where you aim. Every pea inside is painted into the picture and can\'t move for 2.5 seconds, then you slash the canvas and it tears apart with every pea in it.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3.5), S = c.A(6), h = S / 2, yaw = c.yaw, drop = 0.4, tear = drop + 2.5;
      c.anim('raise', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('whoosh');
      const f = frameMesh(S), canvas = f.userData.canvas;
      c.obj(f, tear + 0.6, (dt, k, t) => {
        const y = t < drop ? lerp(7, 0, sm(0, drop, t) ** 2) : 0; f.position.set(px, y, pz); f.rotation.y = yaw;
        canvas.visible = t > drop && t < tear; if (canvas.visible) fade(canvas, Math.min(1, (t - drop) / 0.3) * 0.75);
        if (t > tear) { f.scale.setScalar(Math.max(0.01, 1 - (t - tear) / 0.6)); f.position.y = (t - tear) * 4; }
      });
      c.at(drop, () => {
        c.deal(inSquare(c, px, pz, yaw, h), 0.6, { kb: 0, freeze: 2.5, stun: 2.5 });
        c.boom(px, pz, h, { cols: ['#ffffff', '#ffd23f', '#e8b830'], dome: false, shake: 0.6 }); paintBurst(c, px, pz, h, 22, 0.4); c.stop(0.06); c.sfx('clang', px, pz); c.sfx('paint', px, pz);
      });
      c.at(tear - 0.25, () => { c.anim('slashD', { dur: 0.4 }); c.sfx('whoosh', px, pz); });
      c.at(tear, () => {
        const [dx, dz] = dirOf(yaw + PI / 4);
        c.streak(px - dx * S * 0.7, pz - dz * S * 0.7, px + dx * S * 0.7, pz + dz * S * 0.7, { cols: PAINT, w: 1.4, dur: 0.4, y: 0.6 });
        c.deal(inSquare(c, px, pz, yaw, h + 0.4), 3.6, { kb: 6, up: 4, heavy: true, from: [px, pz] });
        for (const s of [-1, 1]) { const half = new THREE.Mesh(PLANE, paintMat('#ffffff', 0.75, canvasArt())), [sx, sz] = sideOf(yaw + PI / 4); c.obj(half, 0.7, (dt, k, t) => { half.position.set(px + sx * s * (S * 0.25 + t * 6), 0.2 + t * 3 - t * t * 6, pz + sz * s * (S * 0.25 + t * 6)); half.scale.set(S * 0.5, 1, S); half.rotation.set(s * t * 2, yaw, 0, 'YXZ'); fade(half, 1 - k); }); }
        for (let i = 0, n = c.fx.n(24); i < n; i++) c.fx.spawn({ x: px + rand(-h, h), y: 0.4, z: pz + rand(-h, h), vx: rand(-3, 3), vy: rand(3, 8), vz: rand(-3, 3), life: rand(0.6, 1), s0: rand(0.2, 0.34), s1: 0.12, col: i % 3 ? '#fff8ec' : PAINTS[i % 6], f: PF.shard, g: 10, vr: rand(-8, 8), add: false });
        c.flash('#ffffff', 0.16); c.stop(0.08); c.sfx('tear', px, pz); c.sfx('heavyhit', px, pz, 0.7);
      });
    } }
});
Object.assign(ARM_EVO, {
  color_dash: { name: 'Living Paint', icon: ['blobs'], mul: 0.25, aoe: '3 blobs · 5 s of hops · 1.6 m splats', type: 'Summon',
    desc: 'Three blobs of living paint jump out of the brush. For 5 seconds they hop after the peas on their own and splat on them again and again, painting every pea around them.',
    run(c) {
      c.anim('cross', { dur: 0.45 }); c.lock(0.3, 0.5); c.sfx('paint'); c.sfx('splat', null, null, 0.6);
      const dur = 5;
      for (let i = 0; i < 3; i++) {
        const col = PAINTS[i], m = blobMesh(col), a0 = c.yaw + (i - 1) * 0.9, hopT = 0.5 + i * 0.04;
        let x = c.cx + Math.sin(a0) * 1.3, z = c.cz + Math.cos(a0) * 1.3, sx = x, sz = z, tx = x, tz = z, ht = hopT * (0.5 + i * 0.2), face = a0, first = true;
        c.obj(m, dur, (dt, k, t) => {
          ht += dt;
          if (ht >= hopT) {
            ht = 0; x = tx; z = tz;
            if (!first) { const L = c.circle(x, z, c.A(1.6)); if (L.length) { c.deal(L, 0.25, { kb: 3, from: [x, z], noExtra: true }); splat(c, x, z, 0.9, col, 1.6); paintBurst(c, x, z, 1.2, 6, 0.3); c.sfx('splat', x, z, 0.35); } }
            first = false;
            const L = c.nearest(x, z, c.L(10), 3), e = L.length ? L[i % L.length] : null;
            let gx, gz; if (e) { gx = e.x; gz = e.z; } else { const a = c.yawNow + (i - 1) * 1.2; gx = c.cx + Math.sin(a) * 1.8; gz = c.cz + Math.cos(a) * 1.8; }
            const d = Math.hypot(gx - x, gz - z), s = Math.min(1, 3.4 / Math.max(d, 0.01)); [tx, tz] = c.reach(x + (gx - x) * s, z + (gz - z) * s, x, z); sx = x; sz = z;
            if (d > 0.1) face = Math.atan2(gx - x, gz - z);
          }
          const u = ht / hopT, sq = u < 0.15 ? 1 - u * 2 : u > 0.85 ? 0.7 + (1 - u) : 1 + 0.15 * Math.sin(u * PI);
          m.position.set(lerp(sx, tx, u), 0.45 + arcY(u, 1.3), lerp(sz, tz, u)); m.rotation.y = face; m.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); m.scale.multiplyScalar(Math.min(1, t / 0.2) * (t > dur - 0.2 ? (dur - t) / 0.2 : 1) + 0.001);
        });
      }
    } },
  paint_bucket: { name: 'Stencil Stamp', icon: ['stamp'], mul: 3.0, aoe: '3 stamps · 3.2 m + painted floor', type: 'AOE',
    desc: 'Three giant stamps, a star, a heart and a lightning bolt, slam down on the three biggest groups of peas. They stun the peas and leave glowing paint shapes on the floor that splash every pea standing on them.',
    run(c) {
      const [ax, az] = c.aim(c.L(9), 3), spots = clusters(c, c.cx, c.cz, c.L(12), 3, 3.2), S = c.A(1.9), R = c.A(3.2);
      while (spots.length < 3) { const i = spots.length, a = c.yaw + (i - 1) * 0.9; spots.push(c.reach(ax + Math.sin(a) * 3.2 * (i ? 1 : 0), az + Math.cos(a) * 3.2 * (i ? 1 : 0), c.cx, c.cz)); }
      c.anim('raise', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('whoosh');
      spots.forEach(([x, z], i) => {
        const hitT = 0.4 + i * 0.22, col = PAINTS[i], m = stampMesh(i, col, S), rot = rand(0, TAU);
        c.fx.decal({ x, z, r: R, dur: hitT, col });
        c.obj(m, hitT + 0.55, (dt, k, t) => { const y = t < hitT ? lerp(8, 0.16, sm(0, hitT, t) ** 2) : t < hitT + 0.25 ? 0.16 : 0.16 + (t - hitT - 0.25) * 14; m.position.set(x, y, z); m.rotation.y = rot; fade(m, 1); m.scale.setScalar(t > hitT + 0.3 ? Math.max(0.01, 1 - (t - hitT - 0.3) / 0.25) : 1); });
        c.at(hitT, () => {
          c.deal(c.circle(x, z, R), 3.0, { kb: 4, stun: 1, heavy: true, from: [x, z] });
          c.boom(x, z, R, { cols: ['#ffffff', col, col], dome: false, shake: 0.5 }); paintBurst(c, x, z, R, 16, 0.3); c.stop(0.05); c.sfx('stamp', x, z); c.sfx('splat', x, z, 0.6);
          const pr = mk(stampGeos()[i], paintMat(col, 0.75), S, S, 0.05, x, 0.07, z); pr.rotation.set(-PI / 2, 0, rot, 'YXZ'); pr.rotation.order = 'YXZ'; pr.rotation.set(-PI / 2, rot, 0); pr.renderOrder = 1;
          c.obj(pr, 3.2, (dt, k, t) => fade(pr, Math.min(1, (3.2 - t) / 0.5) * (0.8 + 0.2 * Math.sin(t * 6))));
          c.every(c.T + 0.5, 0.5, 6, () => { const L = c.circle(x, z, S * 0.95); if (L.length) { c.deal(L, 0.4, { kb: 1, from: [x, z], noExtra: true }); paintBurst(c, x, z, 1, 4, 0.3); } });
        });
      });
    } },
  picture_frame: { name: 'Masterstroke', icon: ['rainbow'], mul: 5.2, aoe: '220° · 7.5 m + rainbow blast', type: 'Sweep',
    desc: 'Swing the brush in one giant 220° stroke that paints a rainbow across the floor. Every pea within 7.5 m is hit hard and painted, then the whole rainbow explodes.',
    run(c) {
      const R = c.A(7.5), yaw = c.yaw, span = 220, bands = ['#ff4a4a', '#ff9a2a', '#ffd23f', '#5aff7a', '#4ad8ff', '#4a6aff', '#c86aff'];
      c.anim('spin', { dur: 0.55 }); c.lock(0.6, 0); c.sfx('paint'); c.sfx('whoosh');
      bands.forEach((col, i) => { const r0 = 1 + i * (R - 1) / 7, r1 = r0 + (R - 1) / 7; c.slash({ span, r0, r1, dur: 0.45, cols: ['#ffffff', col, col], y: 0.9, a: 1.3, yaw }); c.slash({ span, r0, r1: r1 - 0.05, dur: 1.3, cols: [col, col, col], y: 0.08, a: 0.9, yaw, sweep: 0.12, tail: 2 }); });
      c.at(0.1, () => { c.deal(c.arc(c.cx, c.cz, yaw, span, R), 5.2, { kb: 8, heavy: true }); c.stop(0.06); c.shake(0.5); c.sfx('heavyslash'); });
      const x0 = c.cx, z0 = c.cz;
      c.at(1.05, () => {
        c.deal(c.arc(x0, z0, yaw, span, R + 0.5), 2.4, { kb: 4, up: 6, noExtra: true });
        for (let i = 0; i < 9; i++) { const a = yaw + (i / 8 - 0.5) * span * PI / 180, r = R * rand(0.45, 0.85), x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; paintBurst(c, x, z, 1.6, 6, 0.3); c.ring(x, z, 1.4, { cols: ['#ffffff', bands[i % 7], bands[i % 7]], dur: 0.3 }); if (i % 2 === 0) splat(c, x, z, 1.2, bands[i % 7], 2.2); }
        c.flash('#ffffff', 0.12); c.sfx('explode', x0, z0, 0.6); c.sfx('splat', x0, z0);
      });
    } }
});

// =================== the ultimates (V) ===================
// Their films are in cinematic.js. mul is before the ultimate damage factor (abilities.js).
export const ARM_ULTS = {
  starfall_trick: { name: 'Starfall Trick', mul: 15, r: 11, elem: 'normal', icon: ['starfall', STAR], desc: 'Spin the yo-yo so fast it tears open the night sky. Glowing strings shoot out and tie up every pea within 11 m, yank them all high into the air, and the yo-yo comes down on them as a giant falling star.' },
  royal_swarm: { name: 'Royal Swarm', mul: 15, r: 11, elem: 'poison', icon: ['crownbee', 'poison'], desc: 'The sky turns gold and a giant queen bee rises out of the hive. Her whole swarm dives through every pea one after another, then she drops a giant drop of honey that splashes over all of them.' },
  pea_soup: { name: 'Pea Soup', mul: 15, r: 11, elem: 'fire', icon: ['soup', 'fire'], desc: 'A giant cooking pot drops from the sky. Every pea within 11 m is flipped into it with a giant pan, the soup is stirred and starts to boil, and then it boils over in a huge eruption.' },
  motherlode: { name: 'Motherlode', mul: 15, r: 12, elem: 'blast', icon: ['motherlode', 'blast'], desc: 'Strike the ground with all your strength. It cracks open into a glowing crystal cave, every pea falls in, a chain of dynamite goes off down there and a geyser of gold, gems and peas blasts out of the ground.' },
  masterpiece: { name: 'Masterpiece', mul: 15, r: 12, elem: 'paint', icon: ['easel', 'paint'], desc: 'The world turns into a pencil sketch. A giant brush paints every pea in a different colour, signs the picture with a flourish, and the painting explodes in a blast of rainbow paint.' }
};
// weapon level 20: the encore at the end of the film (styles are the STRIKE list in cinematic.js)
export const ARM_EVOLVE_V = {
  starfall_trick: { name: 'Meteor Shower', style: 'comets', el: 'normal', cols: STAR, desc: 'Encore: a blazing comet crashes down on every pea.' },
  royal_swarm: { name: 'Killer Bees', style: 'bees', el: 'poison', cols: HONEY, desc: 'Encore: a cloud of angry bees dives onto every pea.' },
  pea_soup: { name: 'Chef\'s Special', style: 'pans', el: 'fire', cols: CHEF, desc: 'Encore: a giant red-hot frying pan BONKs every pea.' },
  motherlode: { name: 'Crystal Heart', style: 'crystals', el: 'blast', cols: ['#ffffff', '#7af0ff', '#3a8aff'], desc: 'Encore: giant crystals burst out of the ground under every pea.' },
  masterpiece: { name: 'Gallery Opening', style: 'splats', el: 'paint', cols: PAINT, desc: 'Encore: a giant splash of paint lands on every pea.' }
};
// the props the films use
export { PLANE, GEMS, star5Geo, fuseSparks, flames, yoyoMesh, cometMesh, bigStar, beeMesh, queenMesh, hiveMesh, flap, panMesh, potMesh, dynamiteMesh, cartMesh, drillMesh, rockMesh, blobMesh, bucketMesh, frameMesh, splat, paintMat, splatTex, canvasArt, starBurst, paintBurst, honeyDrops, gemRain };
