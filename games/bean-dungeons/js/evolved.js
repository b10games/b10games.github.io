// The evolved abilities. When a weapon reaches level 5, 10 and 15 (Inventory), its E, R and T turn into brand-new
// abilities with a new name, icon and script that works very differently from the one it replaces: a dash becomes
// homing swords, a spin becomes a halo of blades, a leap becomes a rain of axes. They also hit harder (the tier's
// damage, area and cooldown in abilities.js come on top). The scripts use the same API as the normal abilities (Ctx in
// abilities.js) and run on every machine; only the caster's own machine deals the damage.
import { THREE, clamp, lerp, TAU, rand, G, T } from './engine.js';
import { ELEM_COLS, PF, glowMat } from './fx.js';
import { WEAPONS } from './weapons.js';
import { eqBars, ampMesh, serpentMesh, holdOff, rune, Twin } from './abilities.js';

const C = ELEM_COLS, PI = Math.PI;
const keep = g => { g.userData.keep = true; return g; };
const SPH = keep(new THREE.SphereGeometry(1, 14, 10)), GEM = keep(new THREE.OctahedronGeometry(1, 0)), BOX = keep(new THREE.BoxGeometry(1, 1, 1));
const CONE = keep(new THREE.ConeGeometry(1, 1, 8)), CYL = keep(new THREE.CylinderGeometry(1, 1, 1, 12)), ROCK = keep(new THREE.DodecahedronGeometry(1, 0));
const TOR = keep(new THREE.TorusGeometry(1, 0.07, 6, 40)), DISC = keep(new THREE.CircleGeometry(1, 32));
const BEAM = keep(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true)); BEAM.rotateX(PI / 2); BEAM.translate(0, 0, 0.5);   // a unit beam from 0 to 1 along +Z
const WING = keep(new THREE.BufferGeometry());   // a flat wing along +X
WING.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.35, 1, 0, -0.15, 0, 0, 0.35, 1, 0, -0.15, 0.85, 0, 0.32, 0.85, 0, 0.32, 1, 0, -0.15, 1.25, 0, 0.1], 3)); WING.computeVertexNormals();

// colours of things that are not an element
const SHADOW = ['#e0ffd8', '#4f9a3a', '#0c2a10'], STATUE = ['#ffffff', '#c8f4ff', '#5ad0ff'], SOUL = ['#e8fff4', '#6affc0', '#0a7a5a'];
const IRON = ['#ffffff', '#c8c8d8', '#5a5a6a'], WARN = ['#ffffff', '#ff6a9a', '#ff1a5a'], TEAR = ['#ffffff', '#d8a8ff', '#6a1aff'];
const PRISM = [['#ffffff', '#ff8ac8', '#c2185b'], ['#ffffff', '#ffd27a', '#ff7a1a'], ['#ffffff', '#fff27a', '#c8b000'], ['#ffffff', '#8aff9a', '#1a9a3a'], ['#ffffff', '#7ae8ff', '#1a8ac8'], ['#ffffff', '#9a9aff', '#3a2ac8'], ['#ffffff', '#e08aff', '#8a1ac8']];
const SPOTS = ['#ff4fd8', '#3ff0ff', '#ffd23f', '#8a6aff'];

// ---------- small helpers ----------
const mk = (geo, mat, sx, sy, sz, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy ?? sx, sz ?? sx); m.position.set(x, y, z); return m; };
// a glowing material of its own: fade() changes it, the object frees it when it is gone
function gm(col, a = 1) { const m = G(col, { add: true }).clone(); m.opacity = a; m.side = THREE.DoubleSide; m.userData = { own: true, a }; return m; }
function glw(col, rim, a = 1) { const m = glowMat(col, rim); m.uniforms.alpha.value = a; m.userData = { own: true, a }; return m; }
function fade(o, k) { o.traverse(m => { const M = m.material; if (!M || !M.userData || !M.userData.own) return; if (M.uniforms && M.uniforms.alpha) M.uniforms.alpha.value = k * M.userData.a; else M.opacity = k * M.userData.a; }); }
const env = (t, dur, a = 0.12, b = 0.25) => clamp(Math.min(t / a, (dur - t) / b), 0, 1);   // fade in, then out at the end
const dirOf = yaw => [Math.sin(yaw), Math.cos(yaw)];
const sideOf = yaw => [Math.cos(yaw), -Math.sin(yaw)];
const unite = lists => { const s = new Set(), out = []; for (const L of lists) for (const e of L) if (!s.has(e.id)) { s.add(e.id); out.push(e); } return out; };
const near = (c, e) => e && e.st !== 'dead';
// the closest point on a segment and how far the pea is from it
function onSeg(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0, qx = ax + dx * t, qz = az + dz * t; return [qx, qz, Math.hypot(px - qx, pz - qz)]; }
// a spectral copy of the caster (clones, mirror images, ice statues)
function clone(c, x, z, yaw, cols, life, op) { const tw = new Twin(c.sys, c.c, x, z, yaw, { cols, life, op }); if (!tw.bean) return null; c.sys.twins.push(tw); return tw; }
// a golden X-cut on a pea
function xcut(c, x, z, yaw, cols, s = 1.1) {
  for (const a of [yaw + PI / 4, yaw - PI / 4]) { const dx = Math.sin(a) * s, dz = Math.cos(a) * s; c.streak(x - dx, z - dz, x + dx, z + dz, { w: 0.5, dur: 0.3, cols, a: 1.8, y: 1 }); }
  c.fx.burst('hit', x, 1, z, { cols, scale: 0.9 });
}
// a column of fire / venom / light bursting out of the ground after a short warning
function geyser(c, x, z, r, mul, o = {}) {
  const cols = o.cols || C.fire, el = o.elem || 'fire';
  c.fx.decal({ x, z, r, dur: o.warn ?? 0.22, col: cols[1] });
  c.at(c.T + (o.warn ?? 0.22), () => {
    c.spikes([[x, z]], { col: o.rock || '#4a2416', glow: cols[1], h: 1.3, r: 0.42, dur: 0.75 });
    c.fx.pillar({ x, z, r: r * 0.45, h: o.h ?? 5, dur: 0.45, col: cols[1], rim: cols[0] });
    c.fx.burst(o.burst || 'fire', x, 0.2, z, { cols, n: 12, scale: 1.3 }); c.fx.burst('debris', x, 0.2, z, { n: 3 });
    c.light(x, z, cols[1], 4, 7, 0.35, 0.8); c.sfx(o.sfx || 'explode', x, z, 0.4);
    c.deal(c.circle(x, z, r), mul, { elem: el, kb: 2, up: o.up ?? 8, from: [x, z], slow: o.slow });
  });
}
// a sky strike: a pillar of light / lightning on a spot
function bolt(c, x, z, cols = C.shock) { c.fx.bolt({ x: x + rand(-1.2, 1.2), y: 11, z: z + rand(-1.2, 1.2) }, { x, y: 0.15, z }, { cols, w: 0.36, dur: 0.24 }); c.ring(x, z, 1.4, { cols, dur: 0.3 }); c.fx.burst('shock', x, 0.4, z, { n: 6 }); }

// ---------- meshes ----------
// a spectral blade, pointing along +Z (fixed: shared materials that cannot fade, for projectiles)
function blade(cols, L = 1.2, fixed = false) {
  const M = fixed ? (col, a) => G(col, { add: true, opacity: a, double: true }) : gm;
  const g = new THREE.Group(), b = new THREE.Group(); b.rotation.x = PI / 2; g.add(b);
  b.add(mk(GEM, M(cols[1], 0.85), 0.11, L * 0.5, 0.03, 0, L * 0.5 + 0.12, 0));
  b.add(mk(GEM, M(cols[0], 0.95), 0.045, L * 0.46, 0.02, 0, L * 0.5 + 0.12, 0));
  b.add(mk(BOX, M(cols[2], 0.9), 0.36, 0.05, 0.07, 0, 0.1, 0));
  b.add(mk(BOX, M(cols[1], 0.7), 0.05, 0.24, 0.05, 0, -0.04, 0));
  return g;
}
function meteorMesh(cols = C.fire, rockCol = '#3a2418', s = 1) {
  const g = new THREE.Group();
  g.add(mk(ROCK, T(rockCol, { emissive: cols[2], ei: 0.55 }), 1.5 * s));
  g.add(mk(SPH, glw(cols[1], cols[0], 0.9), 2.1 * s)); g.add(mk(SPH, gm(cols[0], 0.3), 1.7 * s));
  return g;
}
function golemMesh() {
  const g = new THREE.Group(), st = T('#9a8f7a'), dk = T('#6a6254'), gold = T('#ffd23f', { emissive: '#ffb000', ei: 0.6 });
  const body = new THREE.Group(); g.add(body);
  body.add(mk(BOX, st, 1.5, 1.4, 1.0, 0, 1.75, 0)); body.add(mk(BOX, st, 1.1, 0.6, 0.8, 0, 0.85, 0)); body.add(mk(BOX, dk, 0.8, 0.7, 0.75, 0, 2.8, 0.05));
  for (const s of [-1, 1]) body.add(mk(BOX, G('#ffe27a'), 0.16, 0.09, 0.05, s * 0.2, 2.86, 0.44));
  body.add(mk(GEM, gold, 0.22, 0.3, 0.12, 0, 1.85, 0.52));
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.98, 2.3, 0);
    a.add(mk(BOX, st, 0.5, 1.5, 0.55, 0, -0.75, 0)); a.add(mk(BOX, gold, 0.58, 0.2, 0.62, 0, -0.35, 0)); a.add(mk(BOX, dk, 0.64, 0.52, 0.66, 0, -1.56, 0));
    body.add(a); arms.push(a);
    const l = new THREE.Group(); l.position.set(s * 0.38, 0.75, 0); l.add(mk(BOX, dk, 0.5, 0.8, 0.55, 0, -0.4, 0)); g.add(l); legs.push(l);
  }
  g.traverse(o => { o.castShadow = true; });
  g.userData = { body, arms, legs };
  return g;
}
// a giant golden fist, knuckles down, with its arm reaching up into the sky
function fistMesh() {
  const g = new THREE.Group(), st = T('#c8a24a', { emissive: '#ffb000', ei: 0.3 }), gold = T('#ffe27a', { emissive: '#ff9a1a', ei: 0.6 });
  g.add(mk(BOX, st, 2.4, 1.7, 1.8, 0, 1.3, 0));
  for (let i = 0; i < 4; i++) g.add(mk(BOX, st, 0.52, 0.6, 0.64, -0.84 + i * 0.56, 0.32, 0.55));
  g.add(mk(BOX, st, 0.55, 0.95, 0.7, 1.35, 1.15, 0.38)); g.add(mk(CYL, st, 0.85, 5, 0.85, 0, 4.6, 0));
  for (const y of [2.5, 3.2]) g.add(mk(CYL, gold, 0.96, 0.22, 0.96, 0, y, 0));
  g.add(mk(SPH, glw('#ffd23f', '#ffffff', 0.55), 2.3, 2.0, 2.3, 0, 1.2, 0));
  return g;
}
function birdMesh(cols) {
  const g = new THREE.Group();
  g.add(mk(SPH, glw(cols[1], cols[0], 1.2), 0.45, 0.4, 1.2));
  g.add(mk(SPH, glw(cols[0], '#ffffff', 1.2), 0.32, 0.3, 0.38, 0, 0.18, 1.05));
  const beak = mk(CONE, gm(cols[0], 1), 0.12, 0.5, 0.12, 0, 0.12, 1.5); beak.rotation.x = PI / 2; g.add(beak);
  const wm = gm(cols[1], 0.85), wl = new THREE.Group(), wr = new THREE.Group();
  wl.add(mk(WING, wm, 3.4, 1, 1.7)); wr.add(mk(WING, wm, -3.4, 1, 1.7)); wl.position.set(0.3, 0.1, 0.2); wr.position.set(-0.3, 0.1, 0.2); g.add(wl, wr);
  const tail = mk(CONE, gm(cols[2], 0.8), 0.45, 1.4, 0.12, 0, 0, -1.4); tail.rotation.x = -PI / 2; g.add(tail);
  g.userData = { wl, wr };
  return g;
}
function wolfMesh() {
  const g = new THREE.Group(), ice = T('#dff8ff', { emissive: '#4ad8ff', ei: 0.45 }), dk = T('#7ac8e8', { emissive: '#2a8ad8', ei: 0.3 });
  g.add(mk(SPH, ice, 0.34, 0.34, 0.72, 0, 0.78, 0));
  const head = new THREE.Group(); head.position.set(0, 1.05, 0.68); g.add(head);
  head.add(mk(SPH, ice, 0.26, 0.24, 0.3)); const sn = mk(CONE, dk, 0.13, 0.36, 0.13, 0, -0.05, 0.3); sn.rotation.x = PI / 2; head.add(sn);
  for (const s of [-1, 1]) { head.add(mk(CONE, dk, 0.07, 0.22, 0.07, s * 0.13, 0.25, -0.05)); head.add(mk(SPH, G('#ffffff'), 0.045, 0.045, 0.045, s * 0.11, 0.07, 0.24)); }
  const tail = mk(CONE, ice, 0.1, 0.7, 0.1, 0, 0.95, -0.85); tail.rotation.x = -2.2; g.add(tail);
  const legs = []; for (const [x, z] of [[-0.18, 0.42], [0.18, 0.42], [-0.18, -0.42], [0.18, -0.42]]) { const l = new THREE.Group(); l.position.set(x, 0.62, z); l.add(mk(BOX, dk, 0.1, 0.62, 0.12, 0, -0.31, 0)); g.add(l); legs.push(l); }
  g.add(mk(SPH, gm('#7ae8ff', 0.22), 0.7, 0.7, 1.15, 0, 0.85, 0));
  g.userData = { legs, head };
  return g;
}
// a ghostly hand reaching out of the ground
function handMesh(cols) {
  const g = new THREE.Group(), m = gm(cols[1], 0.75), m2 = gm(cols[0], 0.9), fing = [];
  g.add(mk(CYL, m, 0.2, 1.2, 0.2, 0, 0.2, 0)); g.add(mk(BOX, m, 0.5, 0.5, 0.18, 0, 1.0, 0));
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-0.19 + i * 0.125, 1.25, 0); f.add(mk(BOX, m2, 0.085, 0.5, 0.09, 0, 0.25, 0)); g.add(f); fing.push(f); }
  const th = new THREE.Group(); th.position.set(0.27, 0.95, 0); th.rotation.z = -0.7; th.add(mk(BOX, m2, 0.09, 0.38, 0.09, 0, 0.19, 0)); g.add(th); fing.push(th);
  g.userData = { fing };
  return g;
}
function wraithMesh(cols) {
  const g = new THREE.Group();
  g.add(mk(SPH, glw(cols[1], cols[0], 1.1), 0.42, 0.5, 0.42, 0, 1.3, 0));
  for (const s of [-1, 1]) g.add(mk(SPH, G('#ffffff'), 0.06, 0.08, 0.04, s * 0.13, 1.36, 0.37));
  const robe = mk(CONE, gm(cols[1], 0.5), 0.5, 1.7, 0.5, 0, 0.6, -0.4); robe.rotation.x = -1.1; g.add(robe);
  return g;
}
function giantShield(cols) {
  const g = new THREE.Group(), gold = T('#ffd23f', { emissive: '#ff9a1a', ei: 0.4 }), wh = T('#fff6d8', { emissive: '#ffe27a', ei: 0.5 });
  const disc = mk(CYL, gold, 2.4, 0.3, 2.4); disc.rotation.x = PI / 2; g.add(disc);
  g.add(mk(TOR, wh, 2.4)); g.add(mk(SPH, wh, 0.55, 0.55, 0.3, 0, 0, 0.2));
  g.add(mk(BOX, wh, 0.35, 3.4, 0.12, 0, 0, 0.17)); g.add(mk(BOX, wh, 3.4, 0.35, 0.12, 0, 0, 0.17));
  g.add(mk(SPH, glw(cols[1], cols[0], 0.5), 2.7, 2.7, 0.8));
  return g;
}
function totemMesh(cols) {
  const g = new THREE.Group(), iron = T('#4a4e5a'), gl = G(cols[1]);
  g.add(mk(CONE, iron, 0.42, 0.6, 0.42, 0, 0.3, 0)); g.add(mk(CYL, iron, 0.13, 3.0, 0.13, 0, 1.5, 0));
  for (const y of [0.9, 1.6, 2.3]) { const r = mk(TOR, gl, 0.32, 0.32, 0.32, 0, y, 0); r.rotation.x = PI / 2; g.add(r); }
  const orb = mk(SPH, glw(cols[1], cols[0], 1.2), 0.34, 0.34, 0.34, 0, 3.15, 0); g.add(orb);
  g.userData = { orb };
  return g;
}
function riftMesh(cols) {
  const g = new THREE.Group();
  g.add(mk(DISC, G('#06000c', { double: true }), 0.55, 1.5, 1));
  g.add(mk(TOR, gm(cols[1], 1), 0.6, 1.58, 1)); g.add(mk(DISC, gm(cols[2], 0.45), 0.85, 1.9, 1, 0, 0, -0.02));
  return g;
}
// a whirling wind (Gale Fans): stacked rings around an open cone
function windMesh(cols, h, r0, r1, n) {
  const g = new THREE.Group(), rings = [];
  for (let i = 0; i < n; i++) { const k = i / (n - 1), r = mk(TOR, gm(cols[i % 3], 0.55), lerp(r0, r1, k), lerp(r0, r1, k), lerp(r0, r1, k) * 2.2, 0, 0.25 + k * h, 0); r.rotation.x = PI / 2; g.add(r); rings.push(r); }
  const cone = mk(CONE, gm(cols[1], 0.16), r1, h, r1, 0, h / 2 + 0.1, 0); cone.rotation.x = PI; g.add(cone);
  g.userData = { rings };
  return g;
}
function angelMesh(cols) {
  const g = new THREE.Group();
  g.add(mk(SPH, glw(cols[1], cols[0], 1.2), 0.3, 0.42, 0.3)); g.add(mk(SPH, glw(cols[0], '#ffffff', 1.2), 0.18, 0.18, 0.18, 0, 0.5, 0));
  const halo = mk(TOR, gm('#ffe27a', 1), 0.24, 0.24, 0.24, 0, 0.82, 0); halo.rotation.x = PI / 2; g.add(halo);
  const wm = gm(cols[0], 0.7), wl = new THREE.Group(), wr = new THREE.Group();
  wl.add(mk(WING, wm, 1.4, 1, 0.9)); wr.add(mk(WING, wm, -1.4, 1, 0.9)); wl.position.set(0.12, 0.2, -0.15); wr.position.set(-0.12, 0.2, -0.15); wl.rotation.x = wr.rotation.x = -PI / 2.4; g.add(wl, wr);
  g.userData = { wl, wr, halo };
  return g;
}
function jawMesh(len) {
  const g = new THREE.Group(), sc = T('#7a1a0a', { emissive: '#ff3a0a', ei: 0.35 }), tooth = T('#fff6e0');
  g.add(mk(BOX, sc, 0.7, 3.2, len, 0, 1.6, 0));
  for (let i = 0; i < 7; i++) { const t = mk(CONE, tooth, 0.17, 0.75, 0.17, 0.5, 2.95 - (i % 2) * 0.25, -len / 2 + (i + 0.5) * len / 7); t.rotation.z = -PI / 2; g.add(t); }
  for (let i = 0; i < 4; i++) g.add(mk(CONE, sc, 0.2, 0.6, 0.2, -0.2, 3.4, -len / 2 + (i + 0.5) * len / 4));
  g.add(mk(SPH, gm('#ff7a1a', 0.35), 0.8, 1.9, len * 0.6, 0.3, 1.8, 0));
  return g;
}

export const EVO_ABIL = {};

// ===== Basic Sword =====
Object.assign(EVO_ABIL, {
  dash_slash: { name: 'Phantom Swords', icon: ['knives'], mul: 1.15, aoe: '4 homing swords', type: 'Homing',
    desc: 'Four spectral swords appear over your shoulders and fly one after another at the nearest peas. They turn to follow them, pierce through two peas each and burst in a bright X-cut.',
    run(c) {
      c.anim('raise', { dur: 0.42 }); c.lock(0.3, 0.6); c.sfx('charge', null, null, 0.6);
      for (let i = 0; i < 4; i++) c.at(0.1 + i * 0.12, () => {
        const s = i % 2 ? 1 : -1, yaw = c.yawNow, off = 0.75 + (i >> 1) * 0.45, [sx, sz] = sideOf(yaw), x = c.cx + sx * s * off, z = c.cz + sz * s * off;
        const L = c.nearest(c.cx, c.cz, c.L(13), 4), tgt = L.length ? L[i % L.length] : null, aim = tgt ? Math.atan2(tgt.x - x, tgt.z - z) : yaw;
        c.burst('magic', x, 1.9, z, { n: 6, scale: 0.6 }); c.sfx('whoosh', x, z, 0.5);
        c.proj({ mesh: blade(c.cols, 1.25, true), x, z, y: 1.4, yaw: aim, speed: 21, range: c.L(15), r: c.A(0.95), mul: 1.15, pierce: 2, home: 9, tgt, kb: 3,
          onHit: (e, p) => { if (p.hits > 1) return; xcut(c, e.x, e.z, p.yaw, c.cols); c.deal(c.circle(e.x, e.z, c.A(1.6)), 0.55, { kb: 2, from: [e.x, e.z], noExtra: true }); } });
      });
    } },
  whirlwind: { name: 'Sword Halo', icon: ['sun'], mul: 0.5, aoe: '8 blades · 5 m · 3 s', type: 'AOE',
    desc: 'Eight spectral swords form a halo around you and spin for 3 seconds, swinging out to 5 m and back again. They cut every pea they pass, and you can keep walking and attacking.',
    run(c) {
      c.anim('spin', { dur: 0.55 }); c.lock(0.3, 0.7); c.sfx('whoosh');
      const N = 8, dur = 3, last = new Map();
      c.at(0.05, () => {
        const g = new THREE.Group(), bl = [];
        for (let i = 0; i < N; i++) { const piv = new THREE.Group(), b = blade(c.cols, 1.2); piv.add(b); g.add(piv); bl.push(b); }
        c.ring(c.cx, c.cz, c.A(2.2), { dur: 0.4 }); c.burst('magic', c.cx, 1, c.cz, { n: 14 });
        let snd = 0;
        c.obj(g, dur, (dt, k, t) => {
          const R = lerp(1.3, c.A(5), 0.5 - 0.5 * Math.cos(t * TAU / 1.5)), spin = t * 4.4, hits = [];
          g.position.set(c.cx, 1.0, c.cz); fade(g, env(t, dur, 0.15, 0.3));
          bl.forEach((b, i) => {
            const a = spin + i * TAU / N; b.parent.rotation.y = a; b.position.z = R - 0.6;
            const x = c.cx + Math.sin(a) * R, z = c.cz + Math.cos(a) * R;
            for (const e of c.circle(x, z, c.A(0.9))) if (t - (last.get(e.id) ?? -9) > 0.3) { last.set(e.id, t); hits.push(e); }
            if (Math.random() < 0.25 * c.fx.q) c.fx.spawn({ x, y: 1.0, z, vy: rand(0, 1), life: 0.3, s0: 0.18, s1: 0.02, col: c.cols[0], f: PF.spark });
          });
          if (hits.length) { c.deal(hits, 0.5, { kb: 3, from: [c.cx, c.cz] }); for (const e of hits) c.fx.burst('hit', e.x, 1, e.z, { cols: c.cols, scale: 0.7 }); }
          snd -= dt; if (snd <= 0) { snd = 0.38; c.sfx('whoosh', c.cx, c.cz, 0.35); }
        });
      });
    } },
  blade_wave: { name: 'Mirror Legion', icon: ['clones'], mul: 2.4, aoe: '4 mirror dashes + 3.2 m cross', type: 'Clones',
    desc: 'Four mirror images of you appear around the spot you aim at and dash through it from every side in a star. Then you leap in and finish with a crossing cut that throws every pea up.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(5.2);
      c.anim('cross', { dur: 0.5 }); c.lock(1.45, 0); c.iframes(0.4); c.sfx('charge');
      c.at(0.1, () => { c.ring(px, pz, R, { dur: 0.55 }); rune(c.fx, px, pz, R * 0.55, c.cols[1], 1.2); });
      for (let i = 0; i < 4; i++) {
        const a = c.yaw + PI / 4 + i * PI / 2, sx = px + Math.sin(a) * R, sz = pz + Math.cos(a) * R, [ex, ez] = [px - Math.sin(a) * R, pz - Math.cos(a) * R];
        let tw = null;
        c.at(0.15 + i * 0.09, () => { tw = clone(c, sx, sz, a + PI, c.cols, 0.75, 0.7); c.burst('magic', sx, 1, sz, { n: 10 }); });
        c.at(0.45 + i * 0.09, () => {
          if (tw) { tw.dash(ex, ez, 0.2); tw.bean.play('dash', { dur: 0.3 }); }
          c.streak(sx, sz, ex, ez, { w: 1.4, dur: 0.35, a: 1.6 });
          c.deal(c.line(sx, sz, ex, ez, c.A(1.9)), 1.0, { kb: 5, from: [sx, sz] }); c.sfx('slash', px, pz, 0.6);
        });
      }
      c.at(0.86, () => { c.anim('jump', { dur: 0.4 }); c.leap(px, pz, 0.34, 2.4); });
      c.at(1.2, () => {
        for (const s of [1, -1]) c.slash({ x: px, z: pz, yaw: c.yaw + s * PI / 4, span: 200, r0: 0.6, r1: c.A(3.4), dur: 0.36, dir: s, a: 1.6, sym: true });
        c.boom(px, pz, c.A(3.2), { shake: 0.6 }); c.stop(0.08); c.sfx('heavyslash'); c.sfx('surge', px, pz, 0.7);
        c.deal(c.circle(px, pz, c.A(3.4)), 2.4, { kb: 9, up: 5, heavy: true, from: [px, pz] });
      });
    } }
});

// ===== Greatsword =====
Object.assign(EVO_ABIL, {
  ground_splitter: { name: 'Brand of Ruin', icon: ['spear'], mul: 1.4, aoe: '3 m blaze · 4 pulses', type: 'Totem',
    desc: 'Hurl the greatsword into the ground where you aim. It blazes like a torch and sends out four rings of fire, then erupts in a pillar of flame that throws the peas up, and flies back to your hand.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), W = WEAPONS[c.c.wid], len = W.len || 1.6;
      c.anim('throw', { dur: 0.45 }); c.lock(0.4, 0); c.sfx('whoosh');
      let back = null;
      c.at(0.16, () => {
        back = holdOff(c, -1);
        const g = new THREE.Group(), sw = W.build(); g.add(sw); g.rotation.order = 'YXZ';
        const x0 = c.cx, z0 = c.cz, yaw = c.yaw; let landed = false;
        c.obj(g, 2.75, (dt, k, t) => {
          if (t < 0.32) { const u = t / 0.32; g.position.set(lerp(x0, px, u), 1.2 + Math.sin(u * PI) * 2.6, lerp(z0, pz, u)); g.rotation.set(-t * 18, yaw, 0); }
          else if (t < 2.45) {
            if (!landed) { landed = true; c.boom(px, pz, c.A(1.8), { cols: C.fire, shake: 0.4 }); c.sfx('slam', px, pz); c.spikes([[px + 0.6, pz], [px - 0.5, pz + 0.4], [px, pz - 0.6]], { col: '#4a2416', glow: '#ff7a1a', h: 0.8, r: 0.3, dur: 2 }); }
            g.position.set(px, len * 0.72, pz); g.rotation.set(PI + 0.18, yaw, 0);
            if (Math.random() < 0.7 * c.fx.q) c.fx.spawn({ x: px + rand(-0.3, 0.3), y: rand(0.3, len), z: pz + rand(-0.3, 0.3), vy: rand(2, 4), life: rand(0.3, 0.55), s0: rand(0.3, 0.5), s1: 0.08, col: Math.random() < 0.5 ? '#ffd23f' : '#ff5a1a', f: PF.flame, drag: 1 });
          } else { const u = (t - 2.45) / 0.3; g.position.set(lerp(px, c.cx, u), lerp(len * 0.72, 1.2, u) + Math.sin(u * PI), lerp(pz, c.cz, u)); g.rotation.x += dt * 20; }
        });
      });
      for (let i = 0; i < 4; i++) c.at(0.75 + i * 0.42, () => {
        const r = c.A(3); c.ring(px, pz, r, { cols: C.fire, dur: 0.45 }); c.fx.burst('fire', px, 0.3, pz, { n: 10, scale: 1.2 }); c.light(px, pz, '#ff7a1a', 5, 8, 0.3);
        c.deal(c.circle(px, pz, r), 0.45, { elem: 'fire', kb: 3, from: [px, pz] }); c.sfx('whoosh', px, pz, 0.4);
      });
      c.at(2.55, () => {
        const r = c.A(3.6); c.fx.pillar({ x: px, z: pz, r: 1.6, h: 10, dur: 0.6, col: '#ff7a1a', rim: '#fff0a0' }); c.boom(px, pz, r, { cols: C.fire, shake: 0.6 });
        c.deal(c.circle(px, pz, r), 1.4, { elem: 'fire', kb: 8, up: 7, heavy: true, from: [px, pz] }); c.sfx('explode', px, pz);
      });
      c.at(2.95, () => { if (back) back(); c.sfx('catch'); });
    } },
  titan_sweep: { name: 'Volcano', icon: ['magma'], mul: 0.95, aoe: '6 m · 12 lava geysers', type: 'AOE',
    desc: 'Slam the greatsword down and wake a volcano under your feet. Twelve lava geysers burst up around you, most of them right under the peas, and a ring of magma blasts them away at the end.',
    run(c) {
      c.anim('slam', { dur: 0.7 }); c.lock(0.65, 0); c.sfx('charge');
      const R = c.A(6.2);
      c.at(0.34, () => {
        const x0 = c.cx, z0 = c.cz, live = c.circle(x0, z0, R);
        c.boom(x0, z0, c.A(2.4), { cols: C.fire, shake: 0.55 }); c.sfx('slam'); c.stop(0.05);
        c.deal(c.circle(x0, z0, c.A(2.4)), 0.8, { elem: 'fire', kb: 6, up: 4, from: [x0, z0] });
        for (let i = 0; i < 12; i++) c.at(0.45 + i * 0.13, () => {
          const e = live[i % Math.max(1, live.length)]; let x, z;
          if (near(c, e) && i % 3 !== 2) { x = e.x + (c.R() - 0.5); z = e.z + (c.R() - 0.5); } else { const a = c.R() * TAU, d = Math.sqrt(c.R()) * R; x = x0 + Math.sin(a) * d; z = z0 + Math.cos(a) * d; }
          geyser(c, x, z, c.A(1.6), 0.95);
        });
        c.at(2.2, () => {
          c.ring(x0, z0, R, { cols: C.fire, dur: 0.6 }); c.ring(x0, z0, R * 0.7, { cols: C.fire, dur: 0.5 });
          const pts = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; pts.push([x0 + Math.sin(a) * R * 0.92, z0 + Math.cos(a) * R * 0.92]); }
          c.spikes(pts, { col: '#4a2416', glow: '#ff7a1a', h: 1.2, r: 0.38, dur: 0.9 }); c.shake(0.5); c.sfx('explode', x0, z0, 0.7);
          c.deal(c.circle(x0, z0, R), 0.8, { elem: 'fire', kb: 9, from: [x0, z0] });
        });
      });
    } },
  inferno_cleave: { name: 'Meteor Fall', icon: ['meteor'], mul: 4.4, aoe: '4.6 m impact + fragments + crater', type: 'AOE',
    desc: 'Point the greatsword at the sky and call down a giant meteor where you aim. It smashes into the peas, throws six burning fragments out in every direction and leaves a molten crater that burns for 4 seconds.',
    run(c) {
      const [px, pz] = c.aim(c.L(10), 3), R = c.A(4.6);
      c.anim('raise', { dur: 0.6 }); c.lock(0.55, 0); c.sfx('charge');
      c.at(0.1, () => {
        c.fx.decal({ x: px, z: pz, r: R, dur: 1.05, col: '#ff6a1a' }); c.sfx('whistle', px, pz, 0.8);
        const m = meteorMesh(), [dx, dz] = dirOf(c.yaw), sx = px - dx * 7, sz = pz - dz * 7;
        c.obj(m, 1.05, (dt, k) => {
          const u = k * k; m.position.set(lerp(sx, px, u), lerp(24, 1, u), lerp(sz, pz, u)); m.rotation.x += dt * 3; m.rotation.z += dt * 2;
          for (let i = 0; i < 2; i++) c.fx.spawn({ x: m.position.x + rand(-0.8, 0.8), y: m.position.y + rand(-0.6, 0.8), z: m.position.z + rand(-0.8, 0.8), vy: rand(1, 3), life: rand(0.3, 0.6), s0: rand(0.6, 1.0), s1: 0.2, col: i ? '#ffd23f' : '#ff5a1a', f: PF.flame, drag: 1 });
        });
      });
      c.at(1.15, () => {
        c.boom(px, pz, R, { cols: C.fire, shake: 1 }); c.fx.pillar({ x: px, z: pz, r: 2.2, h: 14, dur: 0.7, col: '#ff5a1a', rim: '#fff0a0' });
        c.fx.burst('debris', px, 0.3, pz, { n: 18, scale: 1.6 }); c.fx.burst('fire', px, 0.3, pz, { n: 20, scale: 1.8 });
        const pts = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; pts.push([px + Math.sin(a) * R * 0.75, pz + Math.cos(a) * R * 0.75]); }
        c.spikes(pts, { col: '#3a2418', glow: '#ff5a1a', h: 1.6, r: 0.5, dur: 1.6 });
        c.stop(0.1); c.flash('#ffb060', 0.3); c.sfx('ultboom'); c.sfx('explode');
        c.deal(c.circle(px, pz, R), 4.4, { elem: 'fire', kb: 13, up: 9, heavy: true, from: [px, pz] });
        for (let i = 0; i < 6; i++) c.proj({ vis: 'orb', orbR: 0.42, x: px, z: pz, y: 1.0, yaw: c.yaw + 0.3 + i * TAU / 6, speed: 13, range: c.L(7.5), r: c.A(1.1), mul: 0.8, elem: 'fire', kb: 6, up: 3, pierce: true, cols: C.fire });
        c.zone({ x: px, z: pz, r: R * 0.8, dur: 4, every: 0.5, mul: 0.3, elem: 'fire', kind: 'fire', cols: C.fire });
      });
    } }
});

// ===== Katana =====
Object.assign(EVO_ABIL, {
  quickdraw: { name: 'Crescent Moon', icon: ['moon'], mul: 1.3, aoe: '6 m ring · out and back', type: 'AOE',
    desc: 'Draw the katana in a full circle. A razor ring of moonlight flies out 6 m around you and cuts every pea it passes, then comes back in and cuts them again, pulling them toward you.',
    run(c) {
      c.anim('iaido', { dur: 0.5 }); c.lock(0.95, 0); c.iframes(0.3); c.sfx('katana');
      const R = c.A(6.2);
      const wave = (t0, out, mul, extra) => c.at(t0, () => {
        const x0 = c.cx, z0 = c.cz, hit = new Set();
        for (let j = 0; j < 4; j++) c.at(t0 + j * 0.065, () => { const r = out ? lerp(1.3, R, (j + 1) / 4) : lerp(R, 1.3, (j + 1) / 4); c.slash({ x: x0, z: z0, span: 360, r0: Math.max(0.2, r - 0.8), r1: r, dur: 0.24, y: 0.95, dir: out ? 1 : -1, a: 1.3 }); });
        c.ring(x0, z0, out ? R : 0.8, { r0: out ? 0.6 : R, dur: 0.3 }); c.sfx(out ? 'slash' : 'whoosh', x0, z0, 0.8);
        c.tick(0.28, (dt, k) => {
          const r = out ? lerp(0.6, R, k) : lerp(R, 0.6, k);
          const L = c.circle(x0, z0, R + 0.5).filter(e => { if (hit.has(e.id)) return false; const d = Math.hypot(e.x - x0, e.z - z0); return out ? d < r + e.r : d > r - e.r; });
          if (!L.length) return; for (const e of L) { hit.add(e.id); c.burst('petals', e.x, 0.9, e.z, { n: 4 }); }
          c.deal(L, mul, { kb: out ? 5 : -7, from: [x0, z0], crit: 0.1, ...extra });
        });
      });
      wave(0.12, true, 1.3); wave(0.62, false, 1.3, { slow: [0.4, 1.5] });
      c.at(0.98, () => { c.burst('petals', c.cx, 1, c.cz, { n: 12, scale: 1.2 }); c.sfx('katana', null, null, 0.6); });
    } },
  thousand_cuts: { name: 'Blade Lotus', icon: ['blossom'], mul: 1.6, aoe: '4.6 m flower · 2 cuts + bloom', type: 'AOE',
    desc: 'Six katanas of light open like a lotus around the spot you aim at. They thrust through the middle from every side, turn and thrust again, then plunge into the centre in a burst of petals. Every cut makes the peas bleed.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), R = c.A(4.6), N = 6;
      c.anim('cast', { dur: 0.5 }); c.lock(0.5, 0.3); c.sfx('katana');
      const lines = rot => [0, 1, 2].map(i => { const a = c.yaw + rot + i * PI / 3; return [px - Math.sin(a) * R, pz - Math.cos(a) * R, px + Math.sin(a) * R, pz + Math.cos(a) * R]; });
      const cut = rot => { const L = unite(lines(rot).map(l => c.line(...l, c.A(1.4)))); c.deal(L, 1.6, { kb: 3, from: [px, pz] }); for (const l of lines(rot)) c.streak(...l, { w: 0.9, dur: 0.3, a: 1.6, y: 1 }); c.sfx('slash', px, pz, 0.9); c.shake(0.3); };
      c.at(0.1, () => {
        const g = new THREE.Group(), bl = []; g.position.set(px, 0, pz);
        for (let i = 0; i < N; i++) { const b = blade(c.cols, 1.6); b.rotation.order = 'YXZ'; g.add(b); bl.push(b); }
        c.burst('petals', px, 1, pz, { n: 16, scale: 1.4 }); c.ring(px, pz, R, { dur: 0.5 });
        let f1 = false, f2 = false, f3 = false;
        c.obj(g, 1.6, (dt, k, t) => {
          fade(g, env(t, 1.6, 0.2, 0.2));
          bl.forEach((b, i) => {
            let h = c.yaw + i * TAU / N, s = R, face = h + PI, y = 1.0, pitch = 0;
            if (t < 0.35) s = R + Math.sin(t * 9) * 0.1;
            else if (t < 0.5) s = lerp(R, -R, (t - 0.35) / 0.15);
            else if (t < 0.75) { const u = (t - 0.5) / 0.25; h += PI + u * PI / 6; s = R; face = h + PI * u; }
            else if (t < 0.9) { h += PI + PI / 6; s = lerp(R, -R, (t - 0.75) / 0.15); face = h + PI; }
            else { const u = clamp((t - 0.9) / 0.35, 0, 1); h += PI + PI / 6; s = lerp(-R, 0, u) * (1 - u * 0.3); face = h; y = 1 + u * 2.4 - (t > 1.25 ? (t - 1.25) * 14 : 0); pitch = u * PI / 2; }
            b.position.set(Math.sin(h) * s, Math.max(0.1, y), Math.cos(h) * s); b.rotation.set(pitch, face, 0);
          });
          if (!f1 && t > 0.42) { f1 = true; cut(0); }
          if (!f2 && t > 0.82) { f2 = true; cut(PI / 6); }
          if (!f3 && t > 1.3) {
            f3 = true; c.boom(px, pz, c.A(2.9), { cols: C.bleed, shake: 0.5 }); c.burst('petals', px, 1, pz, { n: 26, scale: 1.8 });
            c.deal(c.circle(px, pz, c.A(2.9)), 1.5, { kb: 7, up: 5, from: [px, pz] }); c.sfx('heavyslash', px, pz);
          }
        });
      });
    } },
  shadow_step: { name: 'Moonlit Execution', icon: ['horizon'], mul: 2.3, aoe: '130° · 10.5 m', type: 'Cone',
    desc: 'A blood moon rises behind you while you gather yourself. Then one draw cuts a huge 10 m cone in front of you, and when you sheathe the blade every pea it cut splits open again. Both cuts often crit.',
    run(c) {
      const R = c.A(10.5), span = 130, moon = ['#ffffff', '#ffd6ec', '#ff4a8a'];
      c.anim('charge', { dur: 0.6 }); c.lock(1.25, 0); c.iframes(1.1); c.sfx('charge');
      c.at(0.05, () => {
        const [bx, bz] = c.fwd(-1.4, c.yaw, c.cx, c.cz);
        c.slash({ x: bx, z: bz, y: 3.6, yaw: c.yaw, span: 230, r0: 1.25, r1: 1.75, dur: 1.15, tilt: PI / 2, cols: moon, a: 1.3, sweep: 0.001, sym: true });
        c.tick(0.5, () => { if (Math.random() < 0.8) { const a = rand(0, TAU), r = rand(2, 4); c.fx.spawn({ x: c.cx + Math.sin(a) * r, y: rand(0.4, 2), z: c.cz + Math.cos(a) * r, vx: -Math.sin(a) * 6, vz: -Math.cos(a) * 6, vy: 0, life: 0.45, s0: 0.22, s1: 0.05, col: '#ffb8d8', f: PF.petal, vr: rand(-6, 6) }); } });
      });
      let marked = [];
      c.at(0.55, () => { c.anim('iaido', { dur: 0.45 }); const [ex, ez] = c.reach(...c.fwd(c.L(2.5))); c.dash(ex, ez, 0.1); c.sfx('katana'); });
      c.at(0.68, () => {
        const x0 = c.cx, z0 = c.cz; marked = c.arc(x0, z0, c.yaw, span, R);
        for (let j = 0; j < 3; j++) c.slash({ x: x0, z: z0, span: span + 10, r0: 0.8 + j * 1.6, r1: R * (0.6 + j * 0.2), dur: 0.35 + j * 0.08, y: 0.9 + j * 0.15, a: 1.5, dir: j % 2 ? -1 : 1 });
        c.deal(marked, 2.3, { crit: 0.5, kb: 4 }); c.stop(0.16); c.shake(0.7); c.flash('#ffd6ec', 0.25); c.sfx('heavyslash');
      });
      c.at(1.12, () => {
        c.sfx('katana', null, null, 0.8); const live = marked.filter(e => e.st !== 'dead');
        for (const e of live) { xcut(c, e.x, e.z, c.yaw, C.bleed, 1.3); c.burst('petals', e.x, 1, e.z, { n: 6 }); }
        if (live.length) { c.deal(live, 1.9, { elem: 'bleed', crit: 0.3, kb: 2 }); c.shake(0.4); c.sfx('slash'); }
      });
    } }
});

// ===== Dual Daggers =====
function mine(c, x0, z0, tx, tz) {
  const g = new THREE.Group(); g.add(mk(SPH, T('#1a2a14'), 0.26)); const glow = mk(SPH, gm('#9aff3a', 0.8), 0.33); g.add(glow);
  const ring = mk(TOR, gm('#c8ff6a', 0.9), 0.4); ring.rotation.x = PI / 2; g.add(ring);
  let gone = false;
  const blow = () => {
    gone = true; const r = c.A(2.5);
    c.boom(tx, tz, r, { cols: C.poison, type: 'poison', shake: 0.3 }); c.fx.burst('poison', tx, 0.4, tz, { n: 16, scale: 1.4 }); c.sfx('splat', tx, tz, 0.8);
    c.deal(c.circle(tx, tz, r), 1.6, { elem: 'poison', kb: 6, up: 3, slow: [0.35, 2], from: [tx, tz] });
    c.zone({ x: tx, z: tz, r: r * 0.85, dur: 1.6, every: 0.5, mul: 0.2, elem: 'poison', kind: 'poison', cols: C.poison });
  };
  c.obj(g, 3.6, (dt, k, t) => {
    if (gone) return false;
    if (t < 0.32) { const u = t / 0.32; g.position.set(lerp(x0, tx, u), 0.3 + Math.sin(u * PI) * 1.6, lerp(z0, tz, u)); return true; }
    g.position.set(tx, 0.2, tz); ring.scale.setScalar(0.4 + 0.12 * Math.sin(t * 14)); fade(glow, 0.5 + 0.5 * Math.sin(t * 12));
    if ((t > 0.5 && c.circle(tx, tz, c.A(1.25)).length) || t > 3.3) blow();
    return true;
  });
}
Object.assign(EVO_ABIL, {
  venom_flurry: { name: 'Viper Mines', icon: ['drop'], mul: 1.6, aoe: '3 mines · 2.5 m blasts', type: 'Traps',
    desc: 'Toss three venom mines in a fan. They arm in half a second and blow up the moment a pea steps close (or after 3 seconds), poisoning everything around them and leaving a toxic cloud behind.',
    run(c) {
      c.anim('throw', { dur: 0.4 }); c.lock(0.3, 0.6); c.sfx('throw');
      for (let i = 0; i < 3; i++) c.at(0.1 + i * 0.07, () => {
        const a = c.yaw + (i - 1) * 0.42, d = c.L(i === 1 ? 6.2 : 5.2), [tx, tz] = c.reach(c.cx + Math.sin(a) * d, c.cz + Math.cos(a) * d, c.cx, c.cz);
        mine(c, c.cx, c.cz, tx, tz);
      });
    } },
  fan_of_knives: { name: 'Shadow Clones', icon: ['echo'], mul: 0.55, aoe: '3 clones · 4 stabs each', type: 'Clones',
    desc: 'Burst into smoke and split into three shadow clones. Each one dashes to a different pea, stabs it four times with poison and then explodes in a cloud of venom.',
    run(c) {
      c.anim('cross', { dur: 0.4 }); c.lock(0.35, 0.5); c.sfx('poof');
      c.at(0.02, () => c.burst('smoke', c.cx, 0.6, c.cz, { n: 14, scale: 1.2 }));
      c.at(0.12, () => {
        const L = c.nearest(c.cx, c.cz, c.A(10), 3);
        for (let i = 0; i < 3; i++) {
          const a = c.yaw + (i - 1) * 1.6, sx = c.cx + Math.sin(a) * 1.2, sz = c.cz + Math.cos(a) * 1.2;
          const tw = clone(c, sx, sz, c.yaw, SHADOW, 1.75, 0.8); if (!tw) continue;
          let e = L.length ? L[i % L.length] : null;
          c.burst('smoke', sx, 0.6, sz, { n: 8 });
          c.at(c.T + 0.12, () => {
            const [tx, tz] = e ? [e.x - Math.sin(a) * 0.8, e.z - Math.cos(a) * 0.8] : [sx + Math.sin(c.yaw) * 4, sz + Math.cos(c.yaw) * 4];
            tw.dash(...c.reach(tx, tz, tw.x, tw.z), 0.18); tw.bean.play('dash', { dur: 0.25 }); c.sfx('dash', tw.x, tw.z, 0.4);
          });
          for (let j = 0; j < 4; j++) c.at(c.T + 0.42 + j * 0.22, () => {
            if (!near(c, e)) e = c.nearest(tw.x, tw.z, c.A(5), 1)[0] || null;
            tw.bean.play(j % 2 ? 'thrust' : 'cross', { dur: 0.2 });
            if (!e) return;
            tw.face(Math.atan2(e.x - tw.x, e.z - tw.z)); const d = Math.hypot(e.x - tw.x, e.z - tw.z); if (d > 1.3) tw.teleport(e.x - (e.x - tw.x) / d * 0.9, e.z - (e.z - tw.z) / d * 0.9);
            c.fx.burst('poison', e.x, 1, e.z, { n: 5 }); c.slash({ x: e.x, z: e.z, yaw: tw.yaw, span: 70, r0: 0.1, r1: 1.1, dur: 0.16, y: 1, cols: C.poison, roll: j % 2 ? 0.8 : -0.8 });
            c.deal([e], 0.55, { elem: 'poison', kb: 1, from: [tw.x, tw.z] }); c.sfx('stab', e.x, e.z, 0.5);
          });
          c.at(c.T + 1.4, () => { c.burst('smoke', tw.x, 0.7, tw.z, { n: 12 }); c.fx.burst('poison', tw.x, 0.6, tw.z, { n: 12, scale: 1.2 }); c.deal(c.circle(tw.x, tw.z, c.A(2.1)), 0.6, { elem: 'poison', kb: 4, from: [tw.x, tw.z] }); c.sfx('poof', tw.x, tw.z, 0.6); });
        }
      });
    } },
  toxic_vanish: { name: 'Assassinate', icon: ['crit'], mul: 6, aoe: 'Target + 3 m burst + 3 jumps', type: 'Execute',
    desc: 'Vanish in smoke and appear right above your target (or 6 m ahead), then drive both daggers down into it for huge damage that often crits. Venom bursts out around it and jumps to three more peas.',
    run(c) {
      const t = c.nearest(c.cx, c.cz, c.L(10), 1)[0] || null, [fx0, fz0] = c.reach(...c.fwd(c.L(6)));
      c.anim('cross', { dur: 0.3 }); c.lock(0.95, 0); c.iframes(0.95); c.sfx('poof');
      c.at(0.02, () => { c.burst('smoke', c.cx, 0.7, c.cz, { n: 18, scale: 1.4 }); if (!c.ghost && c.c.vanish) c.c.vanish(0.3); });
      let x = fx0, z = fz0;
      c.at(0.28, () => {
        if (near(c, t)) { x = t.x; z = t.z; }
        const yaw = Math.atan2(x - c.cx, z - c.cz), [bx, bz] = c.reach(x - Math.sin(yaw) * 0.8, z - Math.cos(yaw) * 0.8);
        c.tp(bx, bz, yaw); c.burst('smoke', bx, 1.2, bz, { n: 12 }); c.anim('slam', { dur: 0.4 }); c.leap(bx, bz, 0.26, 1.6); c.sfx('dash');
      });
      c.at(0.55, () => {
        if (near(c, t)) { x = t.x; z = t.z; }
        xcut(c, x, z, c.yaw, C.poison, 1.5); c.fx.burst('poison', x, 0.8, z, { n: 20, scale: 1.5 }); c.ring(x, z, c.A(3), { cols: C.poison, dur: 0.45 });
        c.stop(0.1); c.shake(0.6); c.sfx('crit'); c.sfx('splat', x, z);
        if (near(c, t)) c.deal([t], 6, { elem: 'poison', crit: 0.6, kb: 3 });
        c.deal(c.circle(x, z, c.A(3)).filter(e => e !== t), 1.5, { elem: 'poison', kb: 6, slow: [0.4, 2], from: [x, z] });
        const hit = new Set(t ? [t.id] : []); let from = { x, z };
        for (let k = 0; k < 3; k++) c.at(0.66 + k * 0.1, () => {
          const nx = c.nearest(from.x, from.z, c.A(6.5), 1, hit)[0]; if (!nx) return; hit.add(nx.id);
          c.fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: C.poison, w: 0.3, dur: 0.22 }); c.fx.burst('poison', nx.x, 1, nx.z, { n: 8 });
          c.deal([nx], 2.2, { elem: 'poison', kb: 3, from: [from.x, from.z] }); from = { x: nx.x, z: nx.z }; c.sfx('hiss', nx.x, nx.z, 0.5);
        });
      });
    } }
});

// ===== Battle Axe =====
function fallingAxe(c, x, z, dur, onLand, s = 1) {
  const g = new THREE.Group(), m = WEAPONS[c.c.wid].build(); m.scale.setScalar(s); g.add(m); g.rotation.order = 'YXZ';
  let landed = false; const yaw = rand(0, TAU);
  c.obj(g, dur + 0.45, (dt, k, t) => {
    if (t < dur) { const u = t / dur; g.position.set(x, lerp(13, 1.25 * s, u * u), z); g.rotation.set(t * 16, yaw, 0); }
    else { if (!landed) { landed = true; onLand(); } g.position.set(x, 1.25 * s - (t - dur) * 0.6, z); g.rotation.set(PI + 0.25, yaw, 0); }
  });
}
Object.assign(EVO_ABIL, {
  hatchet_throw: { name: 'Chain Hook', icon: ['chain'], mul: 2.6, aoe: '6 hooks · 11 m + chop + whirl', type: 'Pull',
    desc: 'Hurl the axe on a chain at up to six peas in front of you. The hooks bite in and yank them all right in front of you, you bring the axe down on the pile with a huge chop that stuns, then whirl the chain around you and fling them all away.',
    run(c) {
      c.anim('throw', { dur: 0.4 }); c.lock(1.4, 0); c.sfx('throw');
      c.at(0.14, () => {
        const x0 = c.cx, z0 = c.cz, L = c.arc(x0, z0, c.yaw, 140, c.L(11)).sort((a, b) => Math.hypot(a.x - x0, a.z - z0) - Math.hypot(b.x - x0, b.z - z0)).slice(0, 6);
        if (!L.length) for (const o of [-0.4, 0, 0.4]) { const [ex, ez] = c.reach(...c.fwd(c.L(8), c.yaw + o, x0, z0), x0, z0); c.streak(x0, z0, ex, ez, { w: 0.28, dur: 0.45, cols: IRON, a: 1.6 }); }
        for (const e of L) {
          c.streak(x0, z0, e.x, e.z, { w: 0.3, dur: 0.5, cols: IRON, a: 1.8 }); c.fx.burst('bleed', e.x, 1, e.z, { n: 8 }); c.fx.burst('sparks', e.x, 1, e.z, { n: 6, cols: IRON });
          const d = Math.hypot(e.x - x0, e.z - z0); c.deal([e], 1.1, { elem: 'bleed', kb: -(3 + d * 1.7), up: 2, from: [x0, z0] });
        }
        c.sfx('clang'); c.sfx('catch', x0, z0, 0.6);
      });
      c.at(0.48, () => c.anim('heavy', { dur: 0.5 }));
      c.at(0.74, () => {
        const r = c.A(3.4), [fx, fz] = c.fwd(1.4, c.yaw, c.cx, c.cz);
        c.slash({ span: 180, r0: 0.6, r1: r + 0.4, dur: 0.36, a: 1.6, tilt: 0.9, cols: C.bleed }); c.boom(fx, fz, c.A(2), { cols: C.bleed, shake: 0.6, dome: false });
        c.spikes([0, 1, 2, 3].map(i => c.fwd(1.5 + i * 0.8, c.yaw, c.cx, c.cz)), { col: '#3a1010', glow: '#ff2a4a', h: 0.8, r: 0.3, dur: 0.8 });
        c.deal(c.arc(c.cx, c.cz, c.yaw, 170, r), 2.6, { elem: 'bleed', kb: 2, stun: 0.7, heavy: true }); c.stop(0.07); c.sfx('heavyslash');
      });
      // the chain whirls once around you and flings everything away
      c.at(1.02, () => c.anim('spin', { dur: 0.42 }));
      c.at(1.1, () => {
        const x = c.cx, z = c.cz, r = c.A(4.6);
        c.slash({ x, z, span: 360, r0: 1.2, r1: r, dur: 0.4, a: 1.5, tilt: 0.15, cols: IRON }); c.slash({ x, z, span: 360, r0: r * 0.55, r1: r + 0.3, dur: 0.36, a: 1.2, tilt: 0.1, cols: C.bleed });
        c.deal(c.circle(x, z, r), 1.3, { elem: 'bleed', kb: 10, up: 3, from: [x, z] }); c.sfx('whoosh', x, z); c.sfx('clang', x, z, 0.5); c.shake(0.35);
      });
    } },
  berserker_spin: { name: 'Blood Star', icon: ['star'], mul: 1.6, aoe: '6 cracks · 7.5 m', type: 'AOE',
    desc: 'Smash the axe down so hard that six cracks race out from you in a star, cutting every pea on them. A moment later blood erupts from every crack and launches the peas into the air.',
    run(c) {
      c.anim('slam', { dur: 0.7 }); c.lock(1.1, 0); c.sfx('charge');
      const N = 6, R = c.A(7.5), W = c.A(1.7);
      c.at(0.32, () => {
        const x0 = c.cx, z0 = c.cz, ang = []; for (let i = 0; i < N; i++) ang.push(c.yaw + i * TAU / N);
        const segs = ang.map(a => [x0, z0, x0 + Math.sin(a) * R, z0 + Math.cos(a) * R]);
        c.boom(x0, z0, c.A(2.2), { cols: C.bleed, shake: 0.5 }); c.sfx('slam'); c.stop(0.05);
        c.deal(c.circle(x0, z0, c.A(2.2)), 1.0, { elem: 'bleed', kb: 5, from: [x0, z0] });
        for (let j = 0; j < 7; j++) c.at(0.34 + j * 0.035, () => { const d = 1.2 + j * (R - 1.2) / 6; c.spikes(ang.map(a => [x0 + Math.sin(a) * d, z0 + Math.cos(a) * d]), { col: '#3a1010', glow: '#ff2a4a', h: 0.9, r: 0.28, dur: 1.3 }); });
        c.at(0.5, () => { for (const s of segs) c.streak(...s, { w: 0.7, dur: 0.45, cols: C.bleed, a: 1.5, y: 0.15 }); c.deal(unite(segs.map(s => c.line(...s, W))), 1.2, { elem: 'bleed', kb: 2, from: [x0, z0] }); c.sfx('crack', x0, z0); });
        c.at(0.95, () => {
          for (const a of ang) for (let k = 1; k <= 4; k++) { const d = k * R / 4.4, x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d; c.fx.burst('bleed', x, 0.3, z, { n: 6, scale: 1.2 }); if (k % 2) c.fx.pillar({ x, z, r: 0.5, h: 4, dur: 0.4, col: '#ff2a4a', rim: '#ffd0d8' }); }
          c.deal(unite(segs.map(s => c.line(...s, W * 1.25))), 1.6, { elem: 'bleed', kb: 3, up: 7, from: [x0, z0] }); c.shake(0.6); c.sfx('explode', x0, z0, 0.7);
        });
      });
    } },
  earthshatter_leap: { name: 'Ragnarok', icon: ['axe'], mul: 3.0, aoe: '8 axes + 4.6 m smash', type: 'AOE',
    desc: 'Throw your axe high into the sky where it splits into eight axes. They rain down spinning in a ring around the spot you aim at, then the real axe crashes into the middle with a huge explosion and comes back to you.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(3.6);
      c.anim('throw', { dur: 0.45 }); c.lock(0.45, 0); c.sfx('throw');
      let back = null;
      c.at(0.15, () => {
        back = holdOff(c, -1);
        const g = new THREE.Group(); g.add(WEAPONS[c.c.wid].build()); const x0 = c.cx, z0 = c.cz;
        c.obj(g, 0.5, (dt, k) => { g.position.set(lerp(x0, px, k), 1.2 + k * 13, lerp(z0, pz, k)); g.rotation.x += dt * 18; });
        c.fx.decal({ x: px, z: pz, r: c.A(4.6), dur: 1.3, col: '#ff2a4a' });
      });
      c.at(0.66, () => { c.fx.burst('magic', px, 13, pz, { cols: C.bleed, n: 20, scale: 2 }); c.light(px, pz, '#ff2a4a', 6, 14, 0.4, 10); c.sfx('surge', px, pz, 0.7); });
      for (let i = 0; i < 8; i++) c.at(0.7 + i * 0.08, () => {
        const a = c.yaw + i * TAU / 8, x = px + Math.sin(a) * R, z = pz + Math.cos(a) * R;
        fallingAxe(c, x, z, 0.3, () => { c.fx.burst('bleed', x, 0.5, z, { n: 10 }); c.spikes([[x, z]], { col: '#3a1010', glow: '#ff2a4a', h: 0.9, r: 0.35, dur: 0.7 }); c.ring(x, z, c.A(1.7), { cols: C.bleed, dur: 0.3 }); c.deal(c.circle(x, z, c.A(1.7)), 1.2, { elem: 'bleed', kb: 4, stun: 0.3, from: [x, z] }); c.sfx('thud', x, z, 0.6); });
      });
      c.at(1.45, () => fallingAxe(c, px, pz, 0.3, () => {
        c.boom(px, pz, c.A(4.6), { cols: C.bleed, shake: 0.9 }); c.fx.pillar({ x: px, z: pz, r: 1.6, h: 11, dur: 0.6, col: '#ff2a4a', rim: '#ffd0d8' });
        c.deal(c.circle(px, pz, c.A(4.6)), 3.0, { elem: 'bleed', kb: 10, up: 6, heavy: true, from: [px, pz] }); c.stop(0.09); c.sfx('slam', px, pz); c.sfx('explode', px, pz);
      }, 1.7));
      c.at(2.25, () => { if (back) back(); c.sfx('catch'); });
    } }
});

// ===== Spear =====
Object.assign(EVO_ABIL, {
  piercing_thrust: { name: 'Lightning Fence', icon: ['arcs'], mul: 0.8, aoe: '3 javelins + 2.5 s fence', type: 'Trap',
    desc: 'Throw three lightning javelins in a fan. They pierce the peas on the way and stick in the ground, and lightning crackles between them for 2.5 seconds, shocking and stunning every pea that crosses the fence. Then they explode.',
    run(c) {
      c.anim('throw', { dur: 0.4 }); c.lock(0.35, 0.4); c.sfx('throw');
      const pts = [-1, 0, 1].map(i => { const a = c.yaw + i * 0.5, d = c.L(i ? 5.2 : 6.4); return c.reach(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d); });
      const W = WEAPONS[c.c.wid] || WEAPONS.spear;
      c.at(0.12, () => pts.forEach(([tx, tz], i) => {
        const g = new THREE.Group(), m = W.build(); m.scale.setScalar(0.85); g.add(m); g.rotation.order = 'YXZ';
        const x0 = c.cx, z0 = c.cz, yaw = Math.atan2(tx - x0, tz - z0); let hit = false;
        c.obj(g, 3.0, (dt, k, t) => {
          if (t < 0.22) { const u = t / 0.22; g.position.set(lerp(x0, tx, u), 1.3 + Math.sin(u * PI) * 0.8, lerp(z0, tz, u)); g.rotation.set(PI / 2, yaw, 0); }
          else { if (!hit) { hit = true; c.deal(c.line(x0, z0, tx, tz, c.A(1.3)), 0.8, { elem: 'shock', stun: 0.3, kb: 3, from: [x0, z0] }); c.fx.burst('shock', tx, 0.4, tz, { n: 8 }); c.sfx('zap', tx, tz, 0.5); } g.position.set(tx, 1.0, tz); g.rotation.set(PI * 0.78, yaw, 0); }
        });
      }));
      c.at(0.36, () => {
        const edges = [[0, 1], [1, 2], [0, 2]]; let vis = 0, dmg = 0;
        c.tick(2.5, (dt) => {
          vis -= dt; if (vis <= 0) { vis = 0.11; for (const [a, b] of edges) c.fx.bolt({ x: pts[a][0], y: 1.15, z: pts[a][1] }, { x: pts[b][0], y: 1.15, z: pts[b][1] }, { cols: C.shock, w: 0.22, dur: 0.13 }); }
          dmg -= dt; if (dmg <= 0) {
            dmg = 0.25; const L = c.foes().filter(e => edges.some(([a, b]) => onSeg(e.x, e.z, pts[a][0], pts[a][1], pts[b][0], pts[b][1])[2] < c.A(0.9) + e.r * 0.7));
            if (L.length) { c.deal(L, 0.32, { elem: 'shock', stun: 0.25, kb: 0, noExtra: true }); c.sfx('zap', pts[1][0], pts[1][1], 0.35); }
          }
        });
      });
      c.at(2.9, () => { for (const [x, z] of pts) { c.boom(x, z, c.A(2), { cols: C.shock, shake: 0.25 }); c.deal(c.circle(x, z, c.A(2)), 0.9, { elem: 'shock', kb: 6, from: [x, z] }); } c.sfx('thunder'); });
    } },
  lightning_javelin: { name: 'Ball Lightning', icon: ['nova'], mul: 0.42, aoe: '4.4 m zaps · 2.6 s', type: 'Projectile',
    desc: 'Release a big crackling ball of lightning that drifts slowly forward for 2.6 seconds. Five times a second it zaps up to three peas around it, and at the end it explodes in a stunning blast.',
    run(c) {
      c.anim('thrust', { dur: 0.4 }); c.lock(0.32, 0.3); c.sfx('zap');
      c.at(0.14, () => {
        const yaw = c.yaw, sp = 4.6, dur = 2.6; let x = c.cx + Math.sin(yaw) * 1.4, z = c.cz + Math.cos(yaw) * 1.4, acc = 0;
        const orb = new THREE.Group(); orb.add(mk(SPH, glw('#e8fbff', '#7ad8ff', 1.3), 0.75)); orb.add(mk(SPH, gm('#7ad8ff', 0.3), 1.25)); orb.add(mk(SPH, G('#ffffff'), 0.3));
        c.sfx('surge', x, z, 0.6);
        c.obj(orb, dur, (dt, k, t) => {
          [x, z] = c.reach(x + Math.sin(yaw) * sp * dt, z + Math.cos(yaw) * sp * dt, x, z);
          orb.position.set(x, 1.3 + Math.sin(t * 5) * 0.15, z); orb.scale.setScalar(Math.min(1, t * 6) * (1 + Math.sin(t * 23) * 0.08));
          if (Math.random() < 0.8 * c.fx.q) { const a = rand(0, TAU); c.fx.spawn({ x: x + Math.sin(a) * 0.8, y: 1.3 + rand(-0.6, 0.6), z: z + Math.cos(a) * 0.8, vx: Math.sin(a) * 2, vz: Math.cos(a) * 2, vy: rand(-1, 1), life: 0.25, s0: 0.2, s1: 0.03, col: '#bff4ff', f: PF.zap, st: 0.03 }); }
          acc += dt; if (acc >= 0.2) {
            acc = 0; const L = c.nearest(x, z, c.A(4.4), 3);
            for (const e of L) c.fx.bolt({ x, y: 1.3, z }, { x: e.x, y: 0.9, z: e.z }, { cols: C.shock, w: 0.28, dur: 0.16 });
            if (L.length) { c.deal(L, 0.42, { elem: 'shock', stun: 0.15, kb: 1, from: [x, z] }); c.sfx('zap', x, z, 0.45); }
            else { const a = rand(0, TAU); c.fx.bolt({ x, y: 1.3, z }, { x: x + Math.sin(a) * 2.5, y: 0, z: z + Math.cos(a) * 2.5 }, { cols: C.shock, w: 0.2, dur: 0.12 }); }
          }
        });
        c.at(c.T + dur, () => { c.boom(x, z, c.A(3.2), { cols: C.shock, shake: 0.45 }); c.deal(c.circle(x, z, c.A(3.2)), 1.4, { elem: 'shock', stun: 0.6, kb: 7, from: [x, z] }); c.sfx('thunder', x, z); });
      });
    } },
  storm_vault: { name: 'Thunderbird', icon: ['cranes'], mul: 2.0, aoe: '16 m strafing run', type: 'Line',
    desc: 'Call down a giant bird of lightning. It swoops in from behind you and dives along a 16 m line in front of you, striking the ground with bolts all the way and slamming every pea under its wings, then crashes into the end of the line.',
    run(c) {
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), x0 = c.x - dx * 3, z0 = c.z - dz * 3, [ex, ez] = c.reach(c.x + dx * c.L(16), c.z + dz * c.L(16));
      c.anim('raise', { dur: 0.6 }); c.lock(0.7, 0); c.sfx('thunder'); c.flash('#7ad8ff', 0.15);
      c.at(0.25, () => {
        const b = birdMesh(C.shock), hit = new Set(), struck = new Map(); let acc = 0; b.rotation.order = 'YXZ';
        c.sfx('surge');
        c.obj(b, 1.0, (dt, k, t) => {
          const px = lerp(x0, ex, k), pz = lerp(z0, ez, k), y = Math.max(0.2, 1.6 + 6 * Math.pow(1 - Math.sin(Math.min(1, k * 1.25) * PI / 2), 2) - (k > 0.8 ? (k - 0.8) * 8 : 0));
          b.position.set(px, y, pz); b.rotation.set(k < 0.3 ? 0.4 : k > 0.8 ? 0.6 : 0, yaw, Math.sin(t * 6) * 0.15);
          b.userData.wl.rotation.z = Math.sin(t * 14) * 0.5; b.userData.wr.rotation.z = -Math.sin(t * 14) * 0.5;
          if (Math.random() < 0.9) c.fx.spawn({ x: px + rand(-1.5, 1.5), y: y + rand(-0.3, 0.3), z: pz + rand(-1.5, 1.5), vx: -dx * 4, vz: -dz * 4, vy: 0, life: 0.3, s0: 0.25, s1: 0.03, col: '#bff4ff', f: PF.zap });
          if (y < 4) { const L = c.circle(px, pz, c.A(2.8)).filter(e => !hit.has(e.id)); if (L.length) { for (const e of L) hit.add(e.id); c.deal(L, 2.0, { elem: 'shock', stun: 0.8, kb: 7, from: [px - dx, pz - dz] }); } }
          acc += dt; if (acc > 0.07 && k > 0.1) {
            acc = 0; const [sx, sz] = sideOf(yaw), o = rand(-2.2, 2.2), x = px + sx * o, z = pz + sz * o;
            c.fx.bolt({ x: px, y, z: pz }, { x, y: 0.1, z }, { cols: C.shock, w: 0.35, dur: 0.15 }); c.ring(x, z, c.A(1.5), { cols: C.shock, dur: 0.25, flash: false });
            const L = c.circle(x, z, c.A(1.5)).filter(e => (struck.get(e.id) || 0) < 2); if (L.length) { for (const e of L) struck.set(e.id, (struck.get(e.id) || 0) + 1); c.deal(L, 0.6, { elem: 'shock', stun: 0.2, kb: 2, from: [x, z], noExtra: true }); }
          }
        });
        c.at(1.25, () => {
          c.boom(ex, ez, c.A(3.5), { cols: C.shock, shake: 0.7 }); for (let i = 0; i < 4; i++) bolt(c, ex + rand(-2, 2), ez + rand(-2, 2));
          c.deal(c.circle(ex, ez, c.A(3.5)), 1.5, { elem: 'shock', stun: 0.8, kb: 9, up: 4, from: [ex, ez] }); c.stop(0.06); c.sfx('thunder', ex, ez); c.sfx('explode', ex, ez, 0.6);
        });
      });
    } }
});

// ===== War Hammer =====
Object.assign(EVO_ABIL, {
  stomp_shock: { name: 'Pillar Ring', icon: ['spikes'], mul: 2.3, aoe: 'Ring of 8 pillars · 7 m', type: 'AOE',
    desc: 'Smash the hammer down and eight golden stone pillars burst out of the ground around you, launching the peas next to them. Then the pillars topple outward and crush the peas further out, stunning them.',
    run(c) {
      c.anim('slam', { dur: 0.7 }); c.lock(1.15, 0); c.sfx('charge');
      const N = 8, R0 = c.A(2.6), R1 = c.A(7);
      c.at(0.3, () => {
        const x0 = c.cx, z0 = c.cz, base = c.yaw, st = T('#8a8274'), gold = T('#ffd23f', { emissive: '#ffb000', ei: 0.6 });
        c.shake(0.5); c.sfx('slam'); c.stop(0.05); c.ring(x0, z0, R0 + 1, { dur: 0.4 });
        const g = new THREE.Group(), P = [];
        for (let i = 0; i < N; i++) {
          const a = base + i * TAU / N, piv = new THREE.Group(), m = new THREE.Group(); piv.position.set(x0 + Math.sin(a) * R0, 0, z0 + Math.cos(a) * R0); piv.rotation.order = 'YXZ'; piv.rotation.y = a;
          m.add(mk(BOX, st, 0.9, 3.2, 0.9, 0, 1.6, 0)); m.add(mk(BOX, gold, 0.98, 0.18, 0.98, 0, 0.8, 0)); m.add(mk(BOX, gold, 0.98, 0.18, 0.98, 0, 2.3, 0)); m.add(mk(GEM, G('#fff6c8'), 0.3, 0.36, 0.3, 0, 3.4, 0));
          m.traverse(o => { o.castShadow = true; }); piv.add(m); g.add(piv); P.push({ piv, m, a, x: piv.position.x, z: piv.position.z });
          c.fx.burst('debris', piv.position.x, 0.3, piv.position.z, { n: 5 });
        }
        c.deal(c.circle(x0, z0, R0 + c.A(1.5)), 1.9, { stun: 0.8, up: 9, kb: 3, from: [x0, z0] });
        c.obj(g, 1.6, (dt, k, t) => {
          for (const p of P) {
            p.m.position.y = t < 0.12 ? lerp(-3.4, 0, t / 0.12) : t > 1.0 ? -(t - 1.0) * 5 : 0;
            p.piv.rotation.x = t < 0.55 ? 0 : Math.min(PI / 2, Math.pow((t - 0.55) / 0.22, 2) * PI / 2);
          }
        });
        c.at(1.07, () => {
          for (const p of P) { const ex = x0 + Math.sin(p.a) * R1, ez = z0 + Math.cos(p.a) * R1; c.fx.burst('dust', (p.x + ex) / 2, 0.2, (p.z + ez) / 2, { n: 8, scale: 1.2 }); c.fx.burst('debris', ex, 0.2, ez, { n: 4 }); }
          c.ring(x0, z0, R1, { r0: R0, dur: 0.45 });
          c.deal(c.circle(x0, z0, R1 + 0.6).filter(e => Math.hypot(e.x - x0, e.z - z0) > R0 - 0.6), 2.0, { stun: 1.0, kb: 8, from: [x0, z0], heavy: true });   // the falling pillars and their dust cover the whole ring
          c.shake(0.6); c.sfx('slam', x0, z0); c.sfx('thud', x0, z0);
        });
      });
    } },
  seismic_line: { name: 'Golden Golem', icon: ['clap'], mul: 1.35, aoe: 'Golem · 5 stomps · 3.5 m', type: 'Summon',
    desc: 'A golden stone golem climbs out of the ground where you aim. For 4 seconds it marches to the nearest peas and stomps five times, stunning everything around it, then crumbles in a final blast.',
    run(c) {
      let [gx, gz] = c.aim(c.L(6), 2);
      c.anim('raise', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('slam');
      c.at(0.2, () => {
        const M = golemMesh(), { body, arms, legs } = M.userData; let yaw = c.yaw, next = 0.75, n = 0, walk = 0, crumble = false;
        c.burst('debris', gx, 0.2, gz, { n: 14, scale: 1.3 }); c.ring(gx, gz, c.A(2.5), { dur: 0.45 }); c.shake(0.4);
        const stomp = () => { n++; c.ring(gx, gz, c.A(3.5), { dur: 0.45 }); c.fx.burst('dust', gx, 0.2, gz, { n: 12, scale: 1.4 }); c.fx.burst('debris', gx, 0.2, gz, { n: 5 }); c.shake(0.35); c.sfx('slam', gx, gz, 0.8); c.deal(c.circle(gx, gz, c.A(3.5)), 1.35, { stun: 0.7, kb: 6, up: 3, from: [gx, gz] }); };
        c.obj(M, 4.75, (dt, k, t) => {
          M.position.set(gx, t < 0.45 ? lerp(-3, 0, t / 0.45) : crumble ? -(t - 4.35) * 6 : 0, gz); M.rotation.y = yaw;
          if (t > 0.45 && t < 4.3) {
            const e = c.nearest(gx, gz, c.A(15), 1)[0];
            if (e) { const d = Math.hypot(e.x - gx, e.z - gz); yaw = Math.atan2(e.x - gx, e.z - gz); if (d > 1.9 && next > 0.4) { walk += dt * 9; [gx, gz] = c.reach(gx + (e.x - gx) / d * 2.7 * dt, gz + (e.z - gz) / d * 2.7 * dt, gx, gz); } }
            next -= dt; const wind = clamp(1 - next / 0.35, 0, 1);
            for (const a of arms) a.rotation.x = -wind * 2.4; body.rotation.x = -wind * 0.15;
            legs[0].rotation.x = Math.sin(walk) * 0.5; legs[1].rotation.x = -Math.sin(walk) * 0.5;
            if (next <= 0 && n < 5) { next = 0.75; stomp(); for (const a of arms) a.rotation.x = 0.3; body.rotation.x = 0.12; }
          }
          if (t > 4.35 && !crumble) { crumble = true; c.boom(gx, gz, c.A(4), { shake: 0.5 }); c.fx.burst('debris', gx, 1, gz, { n: 18, scale: 1.6 }); c.deal(c.circle(gx, gz, c.A(4)), 1.8, { kb: 8, up: 4, from: [gx, gz] }); c.sfx('explode', gx, gz, 0.7); }
        });
      });
    } },
  gravity_well: { name: 'Colossus Fist', icon: ['burst'], mul: 2.6, aoe: '4.8 m pull + 2 smashes', type: 'AOE',
    desc: 'A golden rune grabs the peas where you aim, pulls them together and lifts them off the ground. Then a gigantic stone fist punches down out of the sky on top of them, twice, and stuns everything that survives.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(4.8);
      c.anim('slam', { dur: 0.7 }); c.lock(0.7, 0); c.sfx('charge');
      c.at(0.25, () => { rune(c.fx, px, pz, R, '#ffd23f', 1.2); c.fx.decal({ x: px, z: pz, r: R, dur: 0.75, col: '#ffd23f' }); c.sfx('surge', px, pz, 0.6); });
      c.at(0.4, () => { c.deal(c.circle(px, pz, R + 1), 1.2, { kb: -12, float: 1.0, from: [px, pz] }); c.fx.burst('magic', px, 0.5, pz, { cols: C.holy, n: 20, scale: 1.6 }); c.sfx('crack', px, pz); });
      c.at(0.45, () => {
        const F = fistMesh(); F.rotation.y = c.yaw;
        const ys = [[0, 24], [0.55, 0.3], [0.75, 6.5], [1.0, 0.3], [1.6, 0.3], [1.95, 26]];
        c.obj(F, 1.95, (dt, k, t) => {
          let y = 26; for (let i = 1; i < ys.length; i++) if (t <= ys[i][0]) { const [t0, y0] = ys[i - 1], [t1, y1] = ys[i], u = (t - t0) / (t1 - t0); y = lerp(y0, y1, y1 < y0 ? u * u : 1 - (1 - u) * (1 - u)); break; }
          F.position.set(px, y - 0.3, pz);
        });
      });
      const smash = (t, mul, stun) => c.at(t, () => {
        c.boom(px, pz, R * 1.05, { cols: C.holy, shake: 0.85 }); c.fx.burst('debris', px, 0.3, pz, { n: 16, scale: 1.6 });
        const pts = []; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; pts.push([px + Math.sin(a) * R * 0.8, pz + Math.cos(a) * R * 0.8]); }
        c.spikes(pts, { col: '#8a7a4a', glow: '#ffd23f', h: 1.1, r: 0.45, dur: 0.9 });
        c.deal(c.circle(px, pz, R * 1.05), mul, { stun, drop: true, kb: 6, heavy: true, from: [px, pz] }); c.stop(0.08); c.sfx('slam', px, pz); c.sfx('explode', px, pz, 0.7);
      });
      smash(1.0, 2.6, 1.2); smash(1.45, 2.0, 1.0);
    } }
});

// ===== Scythe =====
Object.assign(EVO_ABIL, {
  reap: { name: 'Grave Hands', icon: ['hydra'], mul: 0.32, aoe: 'Up to 6 peas · 7.5 m', type: 'Hold',
    desc: 'Ghostly hands burst out of the ground under up to six peas in front of you and hold them still. For 1.5 seconds they drain the peas\' life into you, then crush them.',
    run(c) {
      c.anim('raise', { dur: 0.45 }); c.lock(0.45, 0.4); c.sfx('souls');
      c.at(0.18, () => {
        const x0 = c.cx, z0 = c.cz, hold = 1.5;
        let L = c.arc(x0, z0, c.yaw, 160, c.A(7.5)).sort((a, b) => Math.hypot(a.x - x0, a.z - z0) - Math.hypot(b.x - x0, b.z - z0)).slice(0, 6);
        const spots = L.length ? L.map(e => [e.x, e.z, e]) : [-0.5, 0, 0.5].map(o => [...c.fwd(4.5, c.yaw + o, x0, z0), null]);
        for (const [hx, hz, e] of spots) {
          const H = handMesh(SOUL), f = H.userData.fing, yaw = Math.atan2(x0 - hx, z0 - hz); H.rotation.y = yaw;
          c.fx.burst('souls', hx, 0.3, hz, { n: 6 }); c.ring(hx, hz, 1.2, { cols: SOUL, dur: 0.35 });
          c.obj(H, hold + 0.55, (dt, k, t) => {
            const x = near(c, e) ? e.x : hx, z = near(c, e) ? e.z : hz; H.position.set(x, t < 0.2 ? lerp(-1.6, -0.25, t / 0.2) : t > hold + 0.2 ? -0.25 - (t - hold - 0.2) * 5 : -0.25, z);
            const curl = clamp((t - 0.15) / 0.15, 0, 1) * (t > hold + 0.1 ? 1.5 : 1.15); f.forEach((g, i) => { g.rotation.x = curl * (i < 4 ? 1 : 0.4); });
            fade(H, env(t, hold + 0.55, 0.1, 0.3));
          });
        }
        if (L.length) c.deal(L, 0.4, { elem: 'void', stun: hold + 0.1, kb: 0 });
        for (let j = 0; j < 5; j++) c.at(0.48 + j * 0.3, () => {
          L = L.filter(e => e.st !== 'dead'); if (!L.length) return;
          c.deal(L, 0.32, { elem: 'void', kb: 0 }); c.heal(0.004 * L.length);
          for (const e of L) c.fx.spawn({ x: e.x, y: 1.2, z: e.z, vx: (c.cx - e.x) * 2, vz: (c.cz - e.z) * 2, vy: 1.5, life: 0.5, s0: 0.3, s1: 0.1, col: SOUL[1], f: PF.soul, drag: 0.3 });
        });
        c.at(0.18 + hold + 0.15, () => { L = L.filter(e => e.st !== 'dead'); for (const e of L) c.fx.burst('souls', e.x, 1, e.z, { n: 8 }); if (L.length) { c.deal(L, 1.0, { elem: 'void', kb: 4, up: 3 }); c.sfx('crack', x0, z0, 0.6); } });
      });
    } },
  soul_harvest: { name: 'Wraith Stampede', icon: ['cloud'], mul: 1.6, aoe: '5 wraiths · 5.5 m wide · 13 m', type: 'Wave',
    desc: 'Five wraiths burst out behind you and charge 13 m forward side by side, a wall of ghosts that slams through every pea in its way. Every pea a wraith passes through heals you.',
    run(c) {
      c.anim('reap', { dur: 0.6 }); c.lock(0.55, 0); c.sfx('souls');
      c.at(0.2, () => {
        const yaw = c.yaw, N = 5, Wd = c.A(5.5), D = c.L(13), [dx, dz] = dirOf(yaw), [sx0, sz0] = sideOf(yaw), x0 = c.cx - dx, z0 = c.cz - dz;
        c.sfx('void', c.cx, c.cz, 0.7);
        for (let i = 0; i < N; i++) {
          const s = (i / (N - 1) - 0.5) * Wd, sx = x0 + sx0 * s, sz = z0 + sz0 * s, [ex, ez] = c.reach(sx + dx * D, sz + dz * D, sx, sz), hit = new Set(), M = wraithMesh(SOUL);
          M.rotation.y = yaw;
          c.obj(M, 0.95 + i * 0.03, (dt, k, t) => {
            const u = Math.min(1, t / 0.9), e2 = u * u * (3 - 2 * u), x = lerp(sx, ex, e2), z = lerp(sz, ez, e2); M.position.set(x, Math.sin(t * 9 + i) * 0.15, z); fade(M, env(t, 0.95, 0.08, 0.2));
            if (Math.random() < 0.6 * c.fx.q) c.fx.spawn({ x, y: rand(0.4, 1.6), z, vx: -dx * 3, vz: -dz * 3, vy: 0.4, life: 0.4, s0: 0.3, s1: 0.05, col: SOUL[i % 2], f: PF.soul });
            const L = c.circle(x, z, c.A(1.5)).filter(e => !hit.has(e.id)); if (L.length) { for (const e of L) { hit.add(e.id); c.fx.burst('souls', e.x, 1, e.z, { n: 5 }); } c.deal(L, 1.6, { elem: 'void', kb: 7, from: [x - dx, z - dz] }); c.heal(0.005 * L.length); }
            if (t > 0.92 && !M.userData.done) { M.userData.done = true; c.fx.burst('souls', x, 1, z, { n: 10 }); }
          });
        }
      });
    } },
  death_spiral: { name: 'Soul Eclipse', icon: ['oblivion'], mul: 3.4, aoe: '5.6 m circle', type: 'AOE',
    desc: 'Darken the sky over the spot you aim at: an eclipse rises, every pea under it is slowed and marked, and then a gigantic spectral scythe sweeps through the whole circle, twice. You heal for every pea it hits.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), R = c.A(5.6);
      c.anim('raise', { dur: 0.8 }); c.lock(1.4, 0); c.sfx('void');
      c.at(0.1, () => {
        const g = new THREE.Group(), dark = mk(DISC, gm('#1a0a2a', 0.55), R); dark.rotation.x = -PI / 2; dark.position.set(px, 0.06, pz); dark.material.blending = THREE.NormalBlending; g.add(dark);
        const ecl = new THREE.Group(); ecl.position.set(px, 7.5, pz); ecl.add(mk(SPH, T('#05030a'), 1.7)); ecl.add(mk(SPH, glw('#b06aff', '#ffffff', 1.4), 2.25)); g.add(ecl);
        c.obj(g, 1.55, (dt, k, t) => { fade(g, env(t, 1.55, 0.25, 0.3)); ecl.scale.setScalar(Math.min(1, t * 3)); if (Math.random() < 0.7) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; c.fx.spawn({ x: px + Math.sin(a) * r, y: 0.2, z: pz + Math.cos(a) * r, vy: rand(1, 2.5), life: 0.7, s0: 0.25, s1: 0.05, col: '#b06aff', f: PF.soul }); } });
        c.deal(c.circle(px, pz, R), 0.3, { elem: 'void', slow: [0.5, 1.6], kb: -2, from: [px, pz] }); c.ring(px, pz, R, { cols: C.void, dur: 0.6 });
      });
      const sweep = (t, mul, dir) => c.at(t, () => {
        c.slash({ x: px, z: pz, span: 360, r0: 1, r1: R + 0.4, dur: 0.5, y: 1.3, a: 1.7, cols: SOUL, dir }); c.slash({ x: px, z: pz, span: 360, r0: 2, r1: R + 0.9, dur: 0.55, y: 2.1, a: 1.1, cols: C.void, dir });
        const L = c.circle(px, pz, R + 0.4); c.deal(L, mul, { elem: 'void', kb: 9, up: 4, heavy: true, from: [px, pz] }); c.heal(Math.min(0.1, 0.012 * L.length));
        for (const e of L.slice(0, 10)) c.fx.spawn({ x: e.x, y: 1.2, z: e.z, vx: (c.cx - e.x) * 1.6, vz: (c.cz - e.z) * 1.6, vy: 2, life: 0.6, s0: 0.35, s1: 0.1, col: SOUL[1], f: PF.soul, drag: 0.2 });
        c.shake(0.7); c.stop(0.07); c.sfx('heavyslash', px, pz); c.sfx('souls', px, pz, 0.7);
      });
      sweep(1.0, 3.4, 1); sweep(1.32, 1.6, -1);
    } }
});

// ===== Crystal Sword =====
Object.assign(EVO_ABIL, {
  frost_slash: { name: 'Prism Shards', icon: ['snowflake'], mul: 1.2, aoe: 'Prism + 2 fans of 7 beams', type: 'Beams',
    desc: 'Throw a crystal prism forward. It stops after 4.6 m, spins and splits the light into a fan of seven freezing beams, twice. The first fan chills the peas and the second one freezes them solid.',
    run(c) {
      c.anim('thrust', { dur: 0.4 }); c.lock(0.35, 0.3); c.sfx('ice');
      c.at(0.12, () => {
        const yaw = c.yaw, x0 = c.cx, z0 = c.cz, [tx, tz] = c.reach(...c.fwd(c.L(4.6), yaw, x0, z0), x0, z0);
        const P = new THREE.Group(); P.add(mk(GEM, glw('#dff8ff', '#ffffff', 1.4), 0.35, 0.6, 0.35)); P.add(mk(GEM, gm('#7ae8ff', 0.5), 0.5, 0.85, 0.5));
        let flew = false;
        const fan = (off, mul, o) => { const segs = []; for (let i = 0; i < 7; i++) { const a = yaw + (i - 3) * 0.29 + off, [ex, ez] = c.reach(tx + Math.sin(a) * c.A(7.5), tz + Math.cos(a) * c.A(7.5), tx, tz); segs.push([tx, tz, ex, ez]); c.streak(tx, tz, ex, ez, { w: 0.55, dur: 0.35, cols: PRISM[i], y: 1.2, a: 1.8 }); } c.deal(unite(segs.map(s => c.line(...s, c.A(1.2)))), mul, { elem: 'ice', kb: 2, from: [tx, tz], ...o }); c.sfx('ice', tx, tz, 0.7); c.light(tx, tz, '#bff4ff', 5, 10, 0.3, 1.2); };
        c.obj(P, 1.05, (dt, k, t) => {
          if (t < 0.22) P.position.set(lerp(x0, tx, t / 0.22), 1.2, lerp(z0, tz, t / 0.22));
          else { if (!flew) { flew = true; c.deal(c.line(x0, z0, tx, tz, c.A(1.2)), 1.0, { elem: 'ice', kb: 2, from: [x0, z0] }); } P.position.set(tx, 1.2 + Math.sin(t * 6) * 0.1, tz); }
          P.rotation.y += dt * 9; fade(P, env(t, 1.05, 0.05, 0.15));
        });
        c.at(c.T + 0.42, () => fan(0, 1.2, { slow: [0.5, 2.5] }));
        c.at(c.T + 0.75, () => fan(0.145, 0.9, { freeze: 1.2 }));
        c.at(c.T + 1.05, () => { c.fx.burst('ice', tx, 1.2, tz, { n: 14, scale: 1.2 }); c.sfx('shatter', tx, tz, 0.6); });
      });
    } },
  crystal_spikes: { name: 'Crystal Cage', icon: ['icenova'], mul: 2.4, aoe: '4.2 m cage · 2.5 s', type: 'Trap',
    desc: 'A ring of crystal walls shoots up around the spot you aim at and traps the peas inside: they can\'t get out, and ice shards keep falling on them. After 2.5 seconds the whole cage collapses inward and freezes them solid.',
    run(c) {
      const [px, pz] = c.aim(c.L(7), 2), R = c.A(4.2), N = 12;
      c.anim('plant', { dur: 0.6 }); c.lock(0.55, 0); c.sfx('ice');
      c.at(0.25, () => {
        const g = new THREE.Group(), cr = T('#bff4ff', { emissive: '#4ad8ff', ei: 0.55 }), W = [];
        for (let i = 0; i < N; i++) { const a = i * TAU / N, piv = new THREE.Group(); piv.position.set(px + Math.sin(a) * R, 0, pz + Math.cos(a) * R); piv.rotation.order = 'YXZ'; piv.rotation.y = a + PI; const m = mk(GEM, cr, 0.55, 1.9, 0.4, 0, 1.6, 0); m.castShadow = true; piv.add(m); g.add(piv); W.push(piv); }
        c.ring(px, pz, R, { cols: C.ice, dur: 0.5 }); c.fx.burst('ice', px, 0.5, pz, { n: 14, scale: 1.4 }); c.shake(0.35);
        c.deal(c.circle(px, pz, R), 0.6, { elem: 'ice', slow: [0.5, 2.6], kb: -3, from: [px, pz] });
        c.obj(g, 2.85, (dt, k, t) => { for (const w of W) { w.position.y = t < 0.2 ? lerp(-3.6, 0, t / 0.2) : 0; w.rotation.x = t > 2.45 ? Math.min(1.2, (t - 2.45) * 5) : 0; } });
        let acc = 0, sh = 0;
        c.tick(2.5, (dt) => {
          acc += dt; if (acc >= 0.2) { acc = 0; const L = c.foes().filter(e => { const d = Math.hypot(e.x - px, e.z - pz); return d > R - 1 && d < R + 0.7; }); if (L.length) c.deal(L, 0.12, { elem: 'ice', kb: -7, from: [px, pz], noExtra: true }); }
          sh += dt; if (sh >= 0.25) {
            sh = 0; const a = rand(0, TAU), d = Math.sqrt(Math.random()) * R * 0.8, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d;
            for (let i = 0; i < 3; i++) c.fx.spawn({ x: x + rand(-0.3, 0.3), y: 5 + i, z: z + rand(-0.3, 0.3), vy: -16, life: 0.32, s0: 0.3, s1: 0.2, col: '#dff8ff', f: PF.shard, vr: rand(-4, 4) });
            c.at(c.T + 0.3, () => { c.fx.burst('ice', x, 0.3, z, { n: 5 }); c.deal(c.circle(x, z, c.A(1.3)), 0.35, { elem: 'ice', slow: [0.5, 1], kb: 1, from: [x, z], noExtra: true }); });
          }
        });
      });
      c.at(2.8, () => {
        c.boom(px, pz, R, { cols: C.ice, shake: 0.7 }); c.fx.burst('ice', px, 1, pz, { n: 26, scale: 1.8 });
        const pts = []; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; pts.push([px + Math.sin(a) * R * 0.5, pz + Math.cos(a) * R * 0.5]); }
        c.spikes(pts, { col: '#bff4ff', glow: '#4ad8ff', h: 2, r: 0.45, dur: 1.2 });
        c.deal(c.circle(px, pz, R + 0.4), 2.4, { elem: 'ice', freeze: 1.5, kb: 4, from: [px, pz] }); c.sfx('shatter', px, pz); c.stop(0.06);
      });
    } },
  shatter_prison: { name: 'Diamond Storm', icon: ['blizzard'], mul: 1.4, aoe: '5.6 m storm · 6 icicles', type: 'AOE',
    desc: 'Whip up a storm of diamond shards that whirls around the spot you aim at for 2.6 seconds, cutting and slowing every pea inside and dragging them in. Then six giant icicles crash down on them and freeze them.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(5.6);
      c.anim('cast', { dur: 0.6 }); c.lock(0.6, 0.3); c.sfx('freeze');
      c.at(0.2, () => {
        let acc = 0, rg = 0;
        c.tick(2.6, (dt, k, t) => {
          for (let i = 0; i < 6; i++) { if (i > 1 && Math.random() > c.fx.q) continue; const a = rand(0, TAU), r = rand(0.5, R), sp = rand(7, 11); c.fx.spawn({ x: px + Math.sin(a) * r, y: rand(0.2, 2.6), z: pz + Math.cos(a) * r, vx: Math.cos(a) * sp, vz: -Math.sin(a) * sp, vy: rand(-0.3, 0.6), life: rand(0.25, 0.45), s0: rand(0.14, 0.26), s1: 0.04, col: i % 3 ? '#e8fbff' : '#7ae8ff', f: i % 2 ? PF.shard : PF.star, vr: rand(-8, 8) }); }
          rg -= dt; if (rg <= 0) { rg = 0.55; c.ring(px, pz, R, { r0: R * 0.9, cols: C.ice, dur: 0.5, a: 0.8, flash: false }); c.sfx('freeze', px, pz, 0.3); }
          acc += dt; if (acc >= 0.3) { acc = 0; const L = c.circle(px, pz, R); if (L.length) c.deal(L, 0.42, { elem: 'ice', slow: [0.5, 1], kb: -2.5, from: [px, pz] }); }
        });
      });
      c.at(2.4, () => {
        const L = c.circle(px, pz, R);
        for (let i = 0; i < 6; i++) c.at(2.4 + i * 0.09, () => {
          const e = L[i % Math.max(1, L.length)], a = rand(0, TAU), d = Math.sqrt(Math.random()) * R * 0.7, x = near(c, e) ? e.x : px + Math.sin(a) * d, z = near(c, e) ? e.z : pz + Math.cos(a) * d;
          const m = new THREE.Group(), ic = mk(CONE, T('#dff8ff', { emissive: '#4ad8ff', ei: 0.5 }), 0.55, 2.6, 0.55); ic.rotation.x = PI; m.add(ic);
          let hit = false;
          c.obj(m, 0.55, (dt, k, t) => {
            if (t < 0.25) m.position.set(x, lerp(14, 1.2, (t / 0.25) ** 2), z);
            else { if (!hit) { hit = true; c.fx.burst('ice', x, 0.5, z, { n: 12, scale: 1.3 }); c.spikes([[x + 0.5, z], [x - 0.4, z + 0.4], [x, z - 0.5]], { col: '#bff4ff', glow: '#4ad8ff', h: 1.1, r: 0.3, dur: 0.8 }); c.ring(x, z, c.A(1.8), { cols: C.ice, dur: 0.3 }); c.deal(c.circle(x, z, c.A(1.8)), 1.4, { elem: 'ice', freeze: 1.6, kb: 3, from: [x, z] }); c.sfx('shatter', x, z, 0.6); c.shake(0.25); } m.position.y = 1.2 - (t - 0.25) * 4; }
          });
        });
      });
    } }
});

// ===== Energy Blade =====
Object.assign(EVO_ABIL, {
  plasma_slash: { name: 'Laser Grid', icon: ['beam'], mul: 1.35, aoe: '9 m grid · 6 lasers', type: 'Lines',
    desc: 'Snap a grid of pink lasers over the area in front of you: three lines flash along your aim, then three across it. Every pea on a line is cut, and the nine crossing points blow up at the end.',
    run(c) {
      const [cx0, cz0] = c.aim(c.L(5.5), 3), yaw = c.yaw, Lh = c.A(4.5), gap = c.A(2.1), F = dirOf(yaw), S = sideOf(yaw);
      c.anim('cross', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('energy');
      const set = (axis, t0) => {
        const dir = axis ? S : F, perp = axis ? F : S;
        const lines = [-1, 0, 1].map(o => { const ox = cx0 + perp[0] * o * gap, oz = cz0 + perp[1] * o * gap; return [ox - dir[0] * Lh, oz - dir[1] * Lh, ox + dir[0] * Lh, oz + dir[1] * Lh]; });
        c.at(t0, () => { for (const l of lines) c.streak(...l, { w: 0.12, dur: 0.3, a: 1.4, cols: WARN }); c.sfx('click', cx0, cz0, 0.5); });
        c.at(t0 + 0.28, () => { for (const l of lines) { c.streak(...l, { w: 0.95, dur: 0.32, a: 2.2 }); c.streak(...l, { w: 0.3, dur: 0.3, a: 2.6, cols: ['#ffffff', '#ffffff', '#ffd0f0'] }); } c.deal(unite(lines.map(l => c.line(...l, c.A(1.1)))), 1.35, { elem: 'void', kb: 3 }); c.sfx('beam', cx0, cz0, 0.8); c.shake(0.25); });
      };
      set(0, 0.08); set(1, 0.45);
      c.at(0.95, () => {
        for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const x = cx0 + S[0] * a * gap + F[0] * b * gap, z = cz0 + S[1] * a * gap + F[1] * b * gap; c.fx.burst('explosion', x, 0.5, z, { cols: c.cols, scale: 0.5 }); c.ring(x, z, c.A(1.2), { dur: 0.3, flash: false }); }
        const L = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) L.push(c.circle(cx0 + S[0] * a * gap + F[0] * b * gap, cz0 + S[1] * a * gap + F[1] * b * gap, c.A(1.2)));
        c.deal(unite(L), 0.6, { elem: 'blast', kb: 5, up: 3, from: [cx0, cz0] }); c.sfx('explode', cx0, cz0, 0.6);
      });
    } },
  photon_dash: { name: 'Orbital Lasers', icon: ['overdrive'], mul: 0.42, aoe: '3 lasers · 7 m · 2.5 s', type: 'AOE',
    desc: 'Three little plasma drones fly around you for 2.5 seconds, each firing a 7 m laser straight out. The lasers sweep around and around, cutting every pea they touch, and you can keep moving and fighting.',
    run(c) {
      c.anim('twirl', { dur: 0.5 }); c.lock(0.4, 0.7); c.sfx('energy');
      c.at(0.12, () => {
        const g = new THREE.Group(), N = 3, last = new Map(), D = [], len = c.A(7), dur = 2.5;
        for (let i = 0; i < N; i++) {
          const d = new THREE.Group(); d.add(mk(SPH, glw(c.cols[1], c.cols[0], 1.3), 0.26)); const r = mk(TOR, gm(c.cols[0], 0.9), 0.36); r.rotation.x = PI / 2; d.add(r);
          const b = mk(BEAM, gm(c.cols[1], 0.6), 0.13, 0.13, len), core = mk(BEAM, gm('#ffffff', 0.85), 0.05, 0.05, len); d.add(b, core); g.add(d); D.push(d);
        }
        let snd = 0;
        c.obj(g, dur, (dt, k, t) => {
          g.position.set(c.cx, 1.1, c.cz); fade(g, env(t, dur, 0.15, 0.25)); const spin = t * 1.25 * TAU, hits = [];
          D.forEach((d, i) => {
            const a = spin + i * TAU / N; d.position.set(Math.sin(a) * 1.2, 0.1 * Math.sin(t * 5 + i), Math.cos(a) * 1.2); d.rotation.y = a;
            const x0 = c.cx + Math.sin(a) * 1.2, z0 = c.cz + Math.cos(a) * 1.2, [x1, z1] = [x0 + Math.sin(a) * len, z0 + Math.cos(a) * len];
            for (const e of c.line(x0, z0, x1, z1, c.A(0.8))) if (t - (last.get(e.id) ?? -9) > 0.25) { last.set(e.id, t); hits.push(e); c.fx.burst('hit', e.x, 1, e.z, { cols: c.cols, scale: 0.6 }); }
          });
          if (hits.length) c.deal(hits, 0.42, { elem: 'void', kb: 1, from: [c.cx, c.cz] });
          snd -= dt; if (snd <= 0) { snd = 0.3; c.sfx('beam', c.cx, c.cz, 0.3); }
        });
        c.at(c.T + dur, () => { for (let i = 0; i < N; i++) { const a = (dur * 1.25 * TAU) + i * TAU / N, x = c.cx + Math.sin(a) * 1.6, z = c.cz + Math.cos(a) * 1.6; c.boom(x, z, c.A(1.6), { shake: 0.2 }); c.deal(c.circle(x, z, c.A(1.6)), 0.8, { elem: 'blast', kb: 6, from: [x, z] }); } c.sfx('explode', c.cx, c.cz, 0.5); });
      });
    } },
  nova_burst: { name: 'Antimatter', icon: ['blackhole'], mul: 2.6, aoe: '3 spheres · pull 3.6 m · 3.3 m blasts', type: 'Projectile',
    desc: 'Charge up and fire three heavy spheres of antimatter in a fan. They drift slowly forward and suck in every pea around them, then collapse and explode in three huge blasts.',
    run(c) {
      c.anim('charge', { dur: 0.5 }); c.lock(0.75, 0); c.sfx('charge');
      c.at(0.45, () => {
        c.anim('thrust', { dur: 0.4 }); c.sfx('surge');
        for (let i = 0; i < 3; i++) {
          const yaw = c.yaw + (i - 1) * 0.42, sp = 5.2, dur = 1.75; let x = c.cx + Math.sin(yaw) * 1.2, z = c.cz + Math.cos(yaw) * 1.2, acc = 0;
          const S = new THREE.Group(); S.add(mk(SPH, glw(c.cols[1], c.cols[0], 1.3), 0.9)); S.add(mk(SPH, T('#0a0410'), 0.45)); const r = mk(TOR, gm(c.cols[0], 0.9), 1.25); S.add(r);
          c.obj(S, dur + 0.2, (dt, k, t) => {
            if (t < dur) {
              [x, z] = c.reach(x + Math.sin(yaw) * sp * dt, z + Math.cos(yaw) * sp * dt, x, z); S.position.set(x, 1.2, z); S.scale.setScalar(Math.min(1, t * 5)); r.rotation.x += dt * 4; r.rotation.y += dt * 3;
              if (Math.random() < 0.8 * c.fx.q) { const a = rand(0, TAU), rr = rand(2, 3.4); c.fx.spawn({ x: x + Math.sin(a) * rr, y: rand(0.4, 2), z: z + Math.cos(a) * rr, vx: -Math.sin(a) * rr * 3, vz: -Math.cos(a) * rr * 3, vy: 0, life: 0.3, s0: 0.2, s1: 0.03, col: c.cols[i % 2], f: PF.dot }); }
              acc += dt; if (acc >= 0.2) { acc = 0; const L = c.circle(x, z, c.A(3.6)); if (L.length) c.deal(L, 0.22, { elem: 'void', kb: -6, from: [x, z], noExtra: true }); }
            } else S.scale.setScalar(Math.max(0.01, 1 - (t - dur) / 0.2));
          });
          c.at(0.45 + dur + 0.2, () => { c.boom(x, z, c.A(3.3), { shake: 0.6 }); c.fx.pillar({ x, z, r: 1.2, h: 8, dur: 0.45, col: c.cols[1], rim: c.cols[0] }); c.deal(c.circle(x, z, c.A(3.3)), 2.6, { elem: 'blast', kb: 11, up: 6, heavy: true, from: [x, z] }); c.sfx('explode', x, z, 0.8); if (i === 1) c.flash(c.cols[1], 0.2); });
        }
      });
    } }
});

// ===== Venom Whip =====
Object.assign(EVO_ABIL, {
  venom_lash: { name: 'Thorn Garden', icon: ['spikes'], mul: 1.1, aoe: '4.8 m circle · 2 s', type: 'AOE',
    desc: 'Crack the whip against the ground and a garden of venom thorns bursts up all around you. Every pea inside is caught in the thorns for 1.4 seconds and keeps getting poisoned, until the thorns rip out of the ground.',
    run(c) {
      c.anim('spin', { dur: 0.55 }); c.lock(0.55, 0); c.sfx('crack');
      const R = c.A(4.8);
      c.at(0.25, () => {
        const x0 = c.cx, z0 = c.cz, pts = [];
        for (let i = 0; i < 28; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 28) * R; pts.push([x0 + Math.sin(a) * d, z0 + Math.cos(a) * d]); }
        c.spikes(pts, { col: '#2f5a1a', glow: '#9aff3a', h: 1.5, r: 0.16, dur: 2.3, stagger: 0.012 });
        c.ring(x0, z0, R, { cols: C.poison, dur: 0.5 }); c.fx.burst('poison', x0, 0.3, z0, { n: 16, scale: 1.4 }); c.sfx('crack', x0, z0, 0.7); c.shake(0.35);
        c.deal(c.circle(x0, z0, R), 1.1, { elem: 'poison', stun: 1.4, kb: 0, from: [x0, z0] });
        c.zone({ x: x0, z: z0, r: R, dur: 2.0, every: 0.5, mul: 0.28, elem: 'poison', kind: 'poison', cols: C.poison, slow: [0.45, 1] });
        c.at(2.5, () => { c.fx.burst('poison', x0, 0.3, z0, { n: 18, scale: 1.6 }); c.fx.burst('debris', x0, 0.3, z0, { n: 8 }); c.deal(c.circle(x0, z0, R), 0.6, { elem: 'poison', kb: 5, up: 3, from: [x0, z0] }); c.sfx('hiss', x0, z0); });
      });
    } },
  serpent_coil: { name: 'Venom Rain', icon: ['thundercloud'], mul: 0.45, aoe: '4.8 m cloud · 3 s', type: 'AOE',
    desc: 'Crack the whip at the sky and a toxic cloud gathers over the spot you aim at. For 3 seconds it rains acid: every pea under it is poisoned and slowed, and fat venom drops splash all over them.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2), R = c.A(4.8);
      c.anim('uppercut', { dur: 0.45 }); c.lock(0.45, 0); c.sfx('crack');
      c.at(0.2, () => {
        c.sfx('hiss', px, pz, 0.7); let dr = 0;
        c.tick(3.2, (dt, k, t) => {
          for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; c.fx.spawn({ x: px + Math.sin(a) * r, y: rand(6, 7), z: pz + Math.cos(a) * r, vx: rand(-0.4, 0.4), vy: rand(-0.2, 0.2), life: rand(0.6, 0.9), s0: rand(1.0, 1.4), s1: rand(1.4, 1.9), col: i ? '#3a5a1a' : '#2a3a14', f: PF.smoke, add: false, a: 0.6 }); }
          for (let i = 0; i < 4; i++) { if (i > 1 && Math.random() > c.fx.q) continue; const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; c.fx.spawn({ x: px + Math.sin(a) * r, y: 6, z: pz + Math.cos(a) * r, vy: -15, life: 0.38, s0: 0.12, s1: 0.1, col: '#b8ff4a', f: PF.dot, st: 0.08 }); }
          dr -= dt; if (dr <= 0) {
            dr = 0.3; for (let j = 0; j < 2; j++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R * 0.85, x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r; c.fx.burst('poison', x, 0.2, z, { n: 6 }); c.ring(x, z, c.A(1.1), { cols: C.poison, dur: 0.25, flash: false }); c.deal(c.circle(x, z, c.A(1.1)), 0.3, { elem: 'poison', kb: 0, noExtra: true }); }
          }
        });
        c.zone({ x: px, z: pz, r: R, dur: 3, every: 0.5, mul: 0.45, elem: 'poison', kind: 'poison', cols: C.poison, slow: [0.35, 1] });
      });
    } },
  viper_strike: { name: 'Hydra Nest', icon: ['hydra'], mul: 1.3, aoe: '3 heads · 5 bites each · 5 m', type: 'Summon',
    desc: 'Three giant venom serpents burst out of the ground around the spot you aim at. Each one bites the nearest pea five times, poisoning every pea next to it too, then they sink back down and leave a big pool of venom behind.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), R = c.A(2.3);
      c.anim('slam', { dur: 0.6 }); c.lock(0.6, 0); c.sfx('hiss');
      c.at(0.25, () => {
        c.fx.burst('debris', px, 0.2, pz, { n: 12 }); c.ring(px, pz, c.A(4.8), { cols: C.poison, dur: 0.5 }); c.shake(0.4);
        for (let i = 0; i < 3; i++) {
          const a = c.yaw + PI + i * TAU / 3, hx = px + Math.sin(a) * R, hz = pz + Math.cos(a) * R, S = serpentMesh(C.poison, 2.1), g = new THREE.Group();
          S.rotation.x = -0.85; g.add(S); let yaw = Math.atan2(px - hx, pz - hz), bite = 0.5 + i * 0.12, n = 0, lunge = 0;
          c.fx.burst('poison', hx, 0.3, hz, { n: 10 });
          c.obj(g, 2.8, (dt, k, t) => {
            const y = t < 0.3 ? lerp(-3, 1.5, t / 0.3) : t > 2.45 ? 1.5 - (t - 2.45) * 9 : 1.5;
            bite -= dt; lunge = Math.max(0, lunge - dt * 4);
            if (bite <= 0 && n < 5 && t < 2.4) {
              bite = 0.4; n++; const e = c.nearest(hx, hz, c.A(5), 1)[0];
              if (e) { yaw = Math.atan2(e.x - hx, e.z - hz); lunge = 1; c.fx.burst('poison', e.x, 1, e.z, { n: 8 }); c.deal(c.circle(e.x, e.z, c.A(1.3)), 1.3, { elem: 'poison', slow: [0.4, 1.5], kb: 4, from: [hx, hz] }); c.sfx('bite', e.x, e.z, 0.6); }
            }
            g.position.set(hx, y, hz); g.rotation.y = yaw; S.position.z = Math.sin(lunge * PI / 2) * 1.6; S.rotation.x = -0.85 + lunge * 0.45;
          });
        }
      });
      c.at(2.95, () => c.zone({ x: px, z: pz, r: c.A(4.4), dur: 2.5, every: 0.5, mul: 0.4, elem: 'poison', kind: 'poison', cols: C.poison }));
    } }
});

// ===== Dragon Claws =====
Object.assign(EVO_ABIL, {
  rending_dash: { name: 'Dragon Breath', icon: ['dragon'], mul: 0.36, aoe: '62° cone · 6.8 m · 1 s', type: 'Cone',
    desc: 'Rear back and breathe a roaring cone of dragon fire for one second. It burns every pea in front of you again and again, and you can turn to sweep the flames over the crowd.',
    run(c) {
      c.anim('charge', { dur: 0.25 }); c.lock(1.3, 0.25); c.sfx('dragon');
      c.at(0.2, () => {
        c.anim('cast', { dur: 1.0 }); let acc = 0, snd = 0;
        c.tick(1.05, (dt, k, t) => {
          const yaw = c.yawNow, x = c.cx + Math.sin(yaw) * 0.7, z = c.cz + Math.cos(yaw) * 0.7;
          for (let i = 0; i < 5; i++) { if (i > 1 && Math.random() > c.fx.q) continue; const a = yaw + rand(-0.45, 0.45), sp = rand(9, 14); c.fx.spawn({ x, y: 1.05, z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: rand(-0.2, 0.9), life: rand(0.35, 0.55), s0: rand(0.25, 0.4), s1: rand(0.8, 1.3), col: i % 2 ? '#ffd23f' : '#ff5a1a', f: PF.flame, drag: 1.2 }); }
          acc += dt; if (acc >= 0.12) { acc = 0; const L = c.arc(c.cx, c.cz, yaw, 62, c.A(6.8)); if (L.length) c.deal(L, 0.36, { elem: 'fire', kb: 2 }); c.light(x + Math.sin(yaw) * 3, z + Math.cos(yaw) * 3, '#ff7a1a', 4, 8, 0.15, 1); }
          snd -= dt; if (snd <= 0) { snd = 0.3; c.sfx('whoosh', x, z, 0.4); }
        });
      });
    } },
  claw_frenzy: { name: 'Dragon Wings', icon: ['cranes'], mul: 1.6, aoe: '2 wing blasts · 5.6 m + 3.6 m slam', type: 'AOE',
    desc: 'Burning dragon wings burst from your back. Two mighty flaps blast fire feathers out in every direction and throw the peas away, then you rise into the air and slam down in a ring of fire.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(1.05, 0); c.sfx('dragon');
      c.at(0.05, () => {
        const g = new THREE.Group(), wm = gm('#ff7a1a', 0.8), wm2 = gm('#ffd23f', 0.6), wl = new THREE.Group(), wr = new THREE.Group();
        wl.add(mk(WING, wm, 2.6, 1, 1.6)); wr.add(mk(WING, wm, -2.6, 1, 1.6)); wl.add(mk(WING, wm2, 1.9, 1, 1.1, 0, 0.02, 0)); wr.add(mk(WING, wm2, -1.9, 1, 1.1, 0, 0.02, 0));
        wl.rotation.x = wr.rotation.x = -1.2; g.add(wl, wr);
        c.obj(g, 1.05, (dt, k, t) => {
          const yaw = c.yawNow; g.position.set(c.cx - Math.sin(yaw) * 0.35, 1.3 + (c.c.y || 0), c.cz - Math.cos(yaw) * 0.35); g.rotation.y = yaw;
          const f = Math.sin(t * 11) * 0.6; wl.rotation.z = 0.3 + f; wr.rotation.z = -0.3 - f; fade(g, env(t, 1.05, 0.1, 0.2));
          if (Math.random() < 0.6) c.fx.spawn({ x: g.position.x + rand(-1.5, 1.5), y: g.position.y + rand(0, 1.2), z: g.position.z + rand(-1.5, 1.5), vy: rand(1, 2), life: 0.4, s0: 0.3, s1: 0.05, col: '#ffb43a', f: PF.flame });
        });
      });
      const flap = (t0, r, mul) => c.at(t0, () => {
        const x0 = c.cx, z0 = c.cz; c.ring(x0, z0, r, { cols: C.fire, dur: 0.45 }); c.light(x0, z0, '#ff7a1a', 6, 10, 0.3);
        for (let i = 0; i < 20; i++) { const a = i * TAU / 20; c.fx.spawn({ x: x0, y: 1.1, z: z0, vx: Math.sin(a) * 13, vz: Math.cos(a) * 13, vy: rand(0, 1.5), life: 0.42, s0: 0.42, s1: 0.18, col: i % 2 ? '#ffd23f' : '#ff5a1a', f: PF.feather, vr: rand(-6, 6), drag: 1 }); }
        c.deal(c.circle(x0, z0, r), mul, { elem: 'fire', kb: 9, from: [x0, z0] }); c.sfx('gust', x0, z0); c.shake(0.3);
      });
      flap(0.25, c.A(4.6), 1.6); flap(0.55, c.A(5.6), 1.6);
      c.at(0.6, () => { c.anim('jump', { dur: 0.42 }); c.leap(c.cx, c.cz, 0.42, 2); });
      c.at(1.02, () => { const x0 = c.cx, z0 = c.cz, r = c.A(3.6); c.boom(x0, z0, r, { cols: C.fire, shake: 0.6 }); c.fx.burst('fire', x0, 0.3, z0, { n: 20, scale: 1.6 }); c.deal(c.circle(x0, z0, r), 2.2, { elem: 'fire', kb: 8, up: 6, heavy: true, from: [x0, z0] }); c.sfx('slam', x0, z0); c.stop(0.06); });
    } },
  dragon_pounce: { name: 'Dragon Maw', icon: ['fang'], mul: 4.5, aoe: '4.2 m jaws · 2 bites + 4.6 m burst', type: 'AOE',
    desc: 'The jaws of a giant fire dragon burst out of the ground where you aim. They drag the peas into their mouth and snap shut on them, twice, and then the whole maw explodes in a burst of dragon fire.',
    run(c) {
      const [px, pz] = c.aim(c.L(7), 2.5), R = c.A(4.2), yaw = c.yaw, [sx, sz] = sideOf(yaw), off = 1.75;
      c.anim('slam', { dur: 0.6 }); c.lock(0.7, 0); c.sfx('roar');
      c.at(0.22, () => {
        c.burst('debris', px, 0.2, pz, { n: 14, scale: 1.3 }); c.ring(px, pz, R, { cols: C.fire, dur: 0.5 }); c.shake(0.45);
        c.deal(c.circle(px, pz, R + 1), 0.6, { elem: 'fire', kb: -9, from: [px, pz] });
        const J = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(px + sx * s * off, 0, pz + sz * s * off); piv.rotation.order = 'YXZ'; piv.rotation.y = yaw + (s > 0 ? PI : 0); piv.add(jawMesh(3.4)); return piv; });
        const g = new THREE.Group(); g.add(...J);
        const ang = t => { if (t < 0.25) return 0.95; if (t < 0.45) return lerp(0.95, -0.58, ((t - 0.25) / 0.2) ** 3); if (t < 0.7) return lerp(-0.58, 0.85, (t - 0.45) / 0.25); if (t < 0.9) return lerp(0.85, -0.58, ((t - 0.7) / 0.2) ** 3); return -0.58; };
        c.obj(g, 1.75, (dt, k, t) => {
          const y = t < 0.22 ? lerp(-3.6, 0, t / 0.22) : t > 1.45 ? -(t - 1.45) * 12 : 0;
          for (const j of J) { j.position.y = y; j.rotation.z = ang(t); }
          if (Math.random() < 0.7) c.fx.spawn({ x: px + rand(-1, 1), y: rand(0.3, 2), z: pz + rand(-1, 1), vy: rand(1, 3), life: 0.4, s0: 0.4, s1: 0.1, col: '#ff7a1a', f: PF.flame });
        });
      });
      const bite = (t, mul) => c.at(t, () => { c.fx.burst('fire', px, 1, pz, { n: 18, scale: 1.5 }); c.fx.burst('bleed', px, 1.2, pz, { n: 8 }); c.deal(c.circle(px, pz, R), mul, { elem: 'fire', stun: 0.6, kb: 2, heavy: true, from: [px, pz] }); c.shake(0.7); c.stop(0.08); c.sfx('bite', px, pz); c.sfx('heavyslash', px, pz, 0.7); });
      bite(0.67, 4.5); bite(1.12, 3.5);
      c.at(1.6, () => { c.boom(px, pz, c.A(4.6), { cols: C.fire, shake: 0.8 }); c.fx.pillar({ x: px, z: pz, r: 1.8, h: 10, dur: 0.6, col: '#ff5a1a', rim: '#fff0a0' }); c.deal(c.circle(px, pz, c.A(4.6)), 3.0, { elem: 'fire', kb: 11, up: 8, heavy: true, from: [px, pz] }); c.sfx('explode', px, pz); c.flash('#ffb060', 0.2); });
    } }
});

// ===== Frostblade =====
const icicle = () => { const g = new THREE.Group(), m = mk(CONE, G('#e8fbff'), 0.13, 0.85, 0.13); m.rotation.x = PI / 2; g.add(m); g.add(mk(SPH, G('#7ae8ff', { add: true, opacity: 0.45 }), 0.2, 0.2, 0.42, 0, 0, -0.1)); return g; };
Object.assign(EVO_ABIL, {
  glacial_lunge: { name: 'Shatter Step', icon: ['clones'], mul: 2.3, aoe: 'Ice statue · 3.4 m shatter', type: 'Decoy',
    desc: 'Blink 4.6 m backward and leave an ice statue of yourself where you stood. The statue drags the peas around it closer and chills them, then shatters in an icy blast that freezes them solid.',
    run(c) {
      const x0 = c.x, z0 = c.z, yaw = c.yaw, [bx, bz] = c.reach(x0 - Math.sin(yaw) * c.L(4.6), z0 - Math.cos(yaw) * c.L(4.6), x0, z0);
      c.sfx('freeze'); c.iframes(0.45); c.fx.burst('ice', x0, 1, z0, { n: 12 }); c.ring(x0, z0, 1.6, { cols: STATUE, dur: 0.35 });
      clone(c, x0, z0, yaw, STATUE, 1.3, 0.95);
      c.tp(bx, bz, yaw); c.anim('dash', { dur: 0.3 }); c.lock(0.25, 0.4); c.fx.burst('ice', bx, 1, bz, { n: 8 }); c.sfx('dash', bx, bz, 0.6);
      for (let i = 0; i < 4; i++) c.at(0.2 + i * 0.3, () => { c.ring(x0, z0, c.A(5), { r0: c.A(4.5), cols: STATUE, dur: 0.35, a: 0.7, flash: false }); const L = c.circle(x0, z0, c.A(5)); if (L.length) c.deal(L, 0.25, { elem: 'ice', slow: [0.45, 0.6], kb: -4.5, from: [x0, z0], noExtra: true }); });
      c.at(1.45, () => {
        c.boom(x0, z0, c.A(3.4), { cols: C.ice, shake: 0.55 }); c.fx.burst('ice', x0, 1, z0, { n: 26, scale: 1.7 });
        const pts = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3; pts.push([x0 + Math.sin(a) * c.A(2), z0 + Math.cos(a) * c.A(2)]); }
        c.spikes(pts, { col: '#dff8ff', glow: '#4ad8ff', h: 1.4, r: 0.32, dur: 0.9 });
        c.deal(c.circle(x0, z0, c.A(3.4)), 2.3, { elem: 'ice', freeze: 1.4, kb: 7, from: [x0, z0] }); c.sfx('shatter', x0, z0); c.stop(0.06);
      });
    } },
  frost_nova: { name: 'Blizzard Spiral', icon: ['spiral'], mul: 0.5, aoe: '48 icicles · 9 m + 3.6 m burst', type: 'Projectile',
    desc: 'Spin on the spot and fling a three-armed spiral of 48 icicles out in every direction, then finish with a freezing burst around you.',
    run(c) {
      c.anim('spin', { dur: 1.25 }); c.lock(1.3, 0.45); c.sfx('freeze');
      for (let i = 0; i < 16; i++) c.at(0.08 + i * 0.075, () => {
        for (let j = 0; j < 3; j++) c.proj({ mesh: icicle(), x: c.cx, z: c.cz, y: 1.05, yaw: c.yaw + i * 0.785 + j * TAU / 3, speed: 16, range: c.L(9), r: 0.65, mul: 0.5, elem: 'ice', slow: [0.4, 1.2], kb: 2, pierce: 2, cols: C.ice });
        if (i % 3 === 0) c.sfx('ice', c.cx, c.cz, 0.45);
      });
      c.at(1.4, () => { const x = c.cx, z = c.cz; c.boom(x, z, c.A(3.6), { cols: C.ice, shake: 0.45 }); c.fx.burst('snow', x, 1, z, { n: 20, scale: 1.5 }); c.deal(c.circle(x, z, c.A(3.6)), 1.1, { elem: 'ice', freeze: 1.2, kb: 6, from: [x, z] }); c.sfx('freeze', x, z); });
    } },
  avalanche: { name: 'Winter Pack', icon: ['claw'], mul: 1.3, aoe: '3 wolves · 3 pounces each', type: 'Summon',
    desc: 'Howl and three ice wolves leap out of the snow beside you. Each one hunts its own pea, pounces on it three times, freezing everything it lands on, and then melts away into snow.',
    run(c) {
      c.anim('cheer', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('growl');
      const taken = new Set();
      for (let w = 0; w < 3; w++) c.at(0.15 + w * 0.12, () => {
        const M = wolfMesh(), { legs, head } = M.userData, s0 = (w - 1) * 1.3, [sx, sz] = sideOf(c.yaw);
        let x = c.cx + sx * s0, z = c.cz + sz * s0, y = 0, yaw = c.yaw, st = 'run', tg = null, n = 0, pt = 0, wait = 0, run = 0, P = null;
        c.fx.burst('snow', x, 0.5, z, { n: 12 }); c.sfx('growl', x, z, 0.4);
        c.obj(M, 3.9, (dt, k, t) => {
          if (st === 'run') {
            wait -= dt;
            if (!near(c, tg)) { if (tg) taken.delete(tg.id); tg = c.nearest(x, z, c.A(14), 1, taken)[0] || c.nearest(x, z, c.A(14), 1)[0] || null; if (tg) taken.add(tg.id); }
            let vx = Math.sin(yaw), vz = Math.cos(yaw), sp = 5;
            if (tg) { const dx = tg.x - x, dz = tg.z - z, d = Math.hypot(dx, dz) || 1; yaw = Math.atan2(dx, dz); vx = dx / d; vz = dz / d; sp = 11; if (d < 3.4 && wait <= 0 && n < 3 && t < 3.4) { st = 'jump'; pt = 0; P = [x, z, tg.x - vx * 0.5, tg.z - vz * 0.5]; } }
            if (st === 'run') { [x, z] = c.reach(x + vx * sp * dt, z + vz * sp * dt, x, z); run += dt * sp * 1.6; legs.forEach((l, i) => { l.rotation.x = Math.sin(run + (i % 2) * PI + (i > 1 ? 0.6 : 0)) * 0.8; }); }
            if (t > 3.45 || n >= 3) st = 'out';
          } else if (st === 'jump') {
            pt += dt; const u = Math.min(1, pt / 0.32); x = lerp(P[0], P[2], u); z = lerp(P[1], P[3], u); y = 1.7 * 4 * u * (1 - u);
            M.rotation.x = lerp(-0.5, 0.45, u); legs.forEach((l, i) => { l.rotation.x = i < 2 ? -1.1 : 1.0; });
            if (u >= 1) {
              n++; st = 'run'; wait = 0.12; y = 0; M.rotation.x = 0;
              c.fx.burst('ice', x, 0.6, z, { n: 12, scale: 1.1 }); c.ring(x, z, c.A(1.7), { cols: C.ice, dur: 0.3 }); xcut(c, x, z, yaw, C.ice, 0.9);
              c.deal(c.circle(x, z, c.A(1.7)), 1.3, { elem: 'ice', freeze: 0.8, kb: 3, from: [x - Math.sin(yaw), z - Math.cos(yaw)] }); c.sfx('bite', x, z, 0.6); c.shake(0.15);
            }
          } else { y = 0; if (!M.userData.out) { M.userData.out = true; c.fx.burst('snow', x, 0.6, z, { n: 14 }); } }
          head.rotation.x = st === 'jump' ? -0.3 : Math.sin(t * 9) * 0.08;
          M.position.set(x, y, z); M.rotation.y = yaw;
          M.scale.setScalar(st === 'out' ? Math.max(0.01, (M.userData.s ?? 1) - dt * 4) : Math.min(1, t * 6)); if (st === 'out') M.userData.s = M.scale.x;
          if (Math.random() < 0.4 * c.fx.q) c.fx.spawn({ x: x + rand(-0.3, 0.3), y: 0.3 + y, z: z + rand(-0.3, 0.3), vy: rand(0.2, 0.8), life: 0.5, s0: 0.14, s1: 0.03, col: '#dff8ff', f: PF.snow });
        });
      });
    } }
});

// ===== Thunder Maul =====
Object.assign(EVO_ABIL, {
  thunderclap: { name: 'Thunder Bowl', icon: ['cannon'], mul: 1.3, aoe: '10 m roll + 3 m blast', type: 'Line',
    desc: 'Bowl your maul along the ground like a giant crackling ball. It rolls 10 m, flattening and stunning every pea it runs over, explodes in a thunderclap at the end, then rolls back to your hand, hitting them again.',
    run(c) {
      c.anim('throw', { dur: 0.45 }); c.lock(0.4, 0.4); c.sfx('throw');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw);
      let back = null;
      c.at(0.14, () => {
        back = holdOff(c, -1);
        const W = WEAPONS[c.c.wid] || WEAPONS.maul, g = new THREE.Group(), m = W.build(); m.position.y = -0.7; m.scale.setScalar(1.3); g.add(m); g.add(mk(SPH, glw('#bff4ff', '#7ad8ff', 0.55), 1.3));
        const x0 = c.cx, z0 = c.cz, [ex, ez] = c.reach(x0 + dx * c.L(10), z0 + dz * c.L(10), x0, z0), D = Math.hypot(ex - x0, ez - z0), out = new Set(), home = new Set();
        let x = x0, z = z0, ph = 0, ph1 = 0, spin = 0, boom = false;
        const roll = (set, mul) => { const L = c.circle(x, z, c.A(1.6)).filter(e => !set.has(e.id)); if (!L.length) return; for (const e of L) set.add(e.id); c.deal(L, mul, { elem: 'shock', stun: 0.5, kb: 6, fromE: e => { const s = (e.x - x) * sx + (e.z - z) * sz >= 0 ? 1 : -1; return [e.x - sx * s, e.z - sz * s]; } }); c.sfx('hit', x, z, 0.6); };
        c.obj(g, 3.2, (dt, k, t) => {
          if (ph === 0) { const d = Math.min(D, t * 17); x = x0 + dx * d; z = z0 + dz * d; roll(out, 1.3); if (d >= D) { ph = 1; ph1 = t; } }
          else if (ph === 1) { if (!boom) { boom = true; c.boom(x, z, c.A(3), { cols: C.shock, shake: 0.5 }); bolt(c, x, z); c.deal(c.circle(x, z, c.A(3)), 1.3, { elem: 'shock', stun: 0.6, kb: 8, up: 3, from: [x, z] }); c.sfx('thunder', x, z); } if (t - ph1 > 0.25) ph = 2; }
          else { const tx = c.cx - x, tz = c.cz - z, d = Math.hypot(tx, tz); if (d < 1) { back && back(); c.sfx('catch', c.cx, c.cz, 0.7); return false; } x += tx / d * 19 * dt; z += tz / d * 19 * dt; roll(home, 0.7); }
          spin += dt * 14 * (ph === 2 ? -1 : 1); g.position.set(x, 1.0, z); g.rotation.set(spin, ph === 2 ? Math.atan2(c.cx - x, c.cz - z) : yaw, 0, 'YXZ');
          if (Math.random() < 0.7) c.fx.spawn({ x: x + rand(-0.6, 0.6), y: rand(0.2, 1.6), z: z + rand(-0.6, 0.6), vy: rand(0, 1), life: 0.3, s0: 0.22, s1: 0.03, col: '#bff4ff', f: PF.zap });
          if (Math.random() < 0.3) c.fx.burst('dust', x, 0.1, z, { n: 2 });
        });
        c.at(3.4, () => back && back());
      });
    } },
  chain_lightning: { name: 'Storm Totem', icon: ['thundercloud'], mul: 0.85, aoe: '7.2 m · 10 strikes', type: 'Summon',
    desc: 'Slam a lightning totem into the ground where you aim. It calls down ten lightning strikes, always on the pea it has struck the least, so the whole crowd gets fried, then it explodes.',
    run(c) {
      const [px, pz] = c.aim(c.L(6), 2);
      c.anim('plant', { dur: 0.55 }); c.lock(0.5, 0); c.sfx('charge');
      c.at(0.22, () => {
        const M = totemMesh(C.shock), cnt = new Map(); let n = 0, next = 0.3;
        c.fx.burst('debris', px, 0.2, pz, { n: 8 }); c.ring(px, pz, c.A(7.2), { cols: C.shock, dur: 0.5 }); c.sfx('slam', px, pz, 0.6); c.shake(0.25);
        c.obj(M, 3.4, (dt, k, t) => {
          M.position.set(px, t < 0.15 ? lerp(-3, 0, t / 0.15) : 0, pz); M.userData.orb.scale.setScalar(0.34 * (1 + Math.sin(t * 20) * 0.2));
          if (Math.random() < 0.5) c.fx.bolt({ x: px, y: 3.15, z: pz }, { x: px + rand(-1.2, 1.2), y: 3.15 + rand(-0.6, 1.2), z: pz + rand(-1.2, 1.2) }, { cols: C.shock, w: 0.12, dur: 0.08 });
          next -= dt; if (next <= 0 && n < 10 && t < 3.0) {
            next = 0.27; n++; const L = c.circle(px, pz, c.A(7.2)).sort((a, b) => (cnt.get(a.id) || 0) - (cnt.get(b.id) || 0) || Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
            const e = L[0], x = e ? e.x : px + rand(-4, 4), z = e ? e.z : pz + rand(-4, 4);
            c.fx.bolt({ x: px, y: 3.2, z: pz }, { x, y: 6, z }, { cols: C.shock, w: 0.18, dur: 0.12 }); bolt(c, x, z);
            if (e) { cnt.set(e.id, (cnt.get(e.id) || 0) + 1); c.deal(c.circle(x, z, c.A(1.3)), 0.85, { elem: 'shock', stun: 0.35, kb: 2, from: [x, z] }); }
            c.sfx('zap', x, z, 0.6); c.light(x, z, '#bff4ff', 5, 8, 0.15, 2);
          }
          if (t > 3.1 && !M.userData.boom) { M.userData.boom = true; c.boom(px, pz, c.A(3.2), { cols: C.shock, shake: 0.5 }); c.deal(c.circle(px, pz, c.A(3.2)), 1.2, { elem: 'shock', stun: 0.6, kb: 7, from: [px, pz] }); c.sfx('thunder', px, pz); }
          if (t > 3.1) M.scale.setScalar(Math.max(0.01, 1 - (t - 3.1) * 3.3));
        });
      });
    } },
  storm_hammer: { name: 'Thunder God', icon: ['updraft'], mul: 2.8, aoe: '9 strikes + 4.4 m slam', type: 'AOE',
    desc: 'Rise high into the storm with your maul raised. While you hang in the air, nine lightning bolts lash down from you onto the peas below, then you come crashing down in a huge stunning thunder slam.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(1.85, 0); c.iframes(1.7); c.sfx('charge');
      c.at(0.1, () => { c.leap(c.cx, c.cz, 1.7, 4.2); c.anim('jump', { dur: 1.7 }); c.sfx('surge'); c.ring(c.cx, c.cz, c.A(4.4), { cols: C.shock, dur: 0.4 }); });
      for (let i = 0; i < 9; i++) c.at(0.45 + i * 0.13, () => {
        const y = 1 + Math.max(0, (c.c.y || 0)) + 1.6, L = c.circle(c.cx, c.cz, c.A(9)), e = L.length ? L[(i * 7) % L.length] : null;
        const a = rand(0, TAU), d = rand(2, 6), x = e ? e.x : c.cx + Math.sin(a) * d, z = e ? e.z : c.cz + Math.cos(a) * d;
        c.fx.bolt({ x: c.cx, y, z: c.cz }, { x, y: 0.1, z }, { cols: C.shock, w: 0.42, dur: 0.18 }); c.ring(x, z, c.A(1.8), { cols: C.shock, dur: 0.3 }); c.fx.burst('shock', x, 0.4, z, { n: 6 });
        c.deal(c.circle(x, z, c.A(1.8)), 0.9, { elem: 'shock', stun: 0.3, kb: 2, from: [x, z] }); c.sfx('zap', x, z, 0.55); c.light(x, z, '#bff4ff', 5, 8, 0.15, 1);
      });
      c.at(1.8, () => {
        const x = c.cx, z = c.cz, R = c.A(4.4); c.anim('slam', { dur: 0.45 }); c.boom(x, z, R, { cols: C.shock, shake: 0.9 }); for (let i = 0; i < 5; i++) bolt(c, x + rand(-3, 3), z + rand(-3, 3));
        const pts = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; pts.push([x + Math.sin(a) * R * 0.7, z + Math.cos(a) * R * 0.7]); }
        c.spikes(pts, { col: '#4a4e5a', glow: '#7ad8ff', h: 1.1, r: 0.4, dur: 0.9 });
        c.deal(c.circle(x, z, R), 2.8, { elem: 'shock', stun: 1.5, kb: 9, up: 5, heavy: true, from: [x, z] }); c.stop(0.08); c.flash('#bff4ff', 0.2); c.sfx('thunder', x, z); c.sfx('slam', x, z);
      });
    } }
});

// ===== Void Reaper =====
Object.assign(EVO_ABIL, {
  rift_step: { name: 'Rift Blades', icon: ['scythe'], mul: 0.9, aoe: '3 rifts · 2.6 m', type: 'AOE',
    desc: 'Tear three rifts open in a fan in front of you. Out of each one a spectral scythe lashes out three times, cutting everything around it, then the rifts slam shut and pull the peas in.',
    run(c) {
      c.anim('reap', { dur: 0.5 }); c.lock(0.45, 0.4); c.sfx('rift');
      const x0 = c.x, z0 = c.z, yaw = c.yaw, R = c.A(2.6);
      [-0.55, 0, 0.55].forEach((o, i) => c.at(0.12 + i * 0.08, () => {
        const a = yaw + o, [rx, rz] = c.reach(x0 + Math.sin(a) * c.L(i === 1 ? 5.4 : 4.6), z0 + Math.cos(a) * c.L(i === 1 ? 5.4 : 4.6), x0, z0), M = riftMesh(TEAR);
        M.rotation.y = Math.atan2(x0 - rx, z0 - rz); c.sfx('void', rx, rz, 0.5);
        c.obj(M, 1.35, (dt, k, t) => { M.position.set(rx, 1.6, rz); M.scale.set(1, t < 0.15 ? t / 0.15 : t > 1.15 ? Math.max(0.01, 1 - (t - 1.15) / 0.2) : 1, 1); fade(M, env(t, 1.35, 0.1, 0.2)); });
        for (let j = 0; j < 3; j++) c.at(c.T + 0.2 + j * 0.25, () => {
          const s = a + j * 2.1; c.slash({ x: rx, z: rz, yaw: s, span: 300, r0: 0.6, r1: R, dur: 0.24, y: 1.1 + j * 0.25, tilt: (j - 1) * 0.25, cols: TEAR, a: 1.8, dir: j % 2 ? -1 : 1 });
          c.deal(c.circle(rx, rz, R), 0.9, { elem: 'void', kb: 3, from: [rx, rz] }); c.sfx('scythe', rx, rz, 0.5);
        });
        c.at(c.T + 1.05, () => { c.fx.burst('magic', rx, 1.4, rz, { cols: TEAR, n: 12 }); c.deal(c.circle(rx, rz, R + 0.8), 0.6, { elem: 'void', kb: -6, from: [rx, rz] }); c.sfx('poof', rx, rz, 0.6); });
      }));
    } },
  void_cleave: { name: 'Void Tendrils', icon: ['whip'], mul: 1.25, aoe: 'Up to 8 peas · 8 m', type: 'Multi target',
    desc: 'Eight void tendrils burst out of the ground around you and lash the eight closest peas, dragging them toward you. Half a second later they lash again.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(0.55, 0.3); c.sfx('void');
      const lash = (t0, mul, first) => c.at(t0, () => {
        const x0 = c.cx, z0 = c.cz, L = c.nearest(x0, z0, c.A(8), 8), mat = gm(TEAR[1], 0.85), core = gm(TEAR[0], 0.9);
        const tips = L.length ? L.map(e => [e, e.x, e.z]) : [0, 1, 2, 3, 4, 5].map(i => { const a = c.yaw + i * TAU / 6; return [null, x0 + Math.sin(a) * 4, z0 + Math.cos(a) * 4]; });
        const g = new THREE.Group(), T8 = tips.map(([e, tx, tz], i) => { const a = Math.atan2(tx - x0, tz - z0), segs = []; for (let s = 0; s < 12; s++) { const m = mk(SPH, s % 3 ? mat : core, 0.2 - s * 0.01); g.add(m); segs.push(m); } return { e, tx, tz, rx: x0 + Math.sin(a) * 1.1, rz: z0 + Math.cos(a) * 1.1, segs, w: i * 1.3 }; });
        c.obj(g, 0.6, (dt, k, t) => {
          const grow = Math.min(1, t / 0.12), back = t > 0.3 ? Math.max(0, 1 - (t - 0.3) / 0.3) : 1;
          for (const T of T8) {
            if (near(c, T.e)) { T.tx = T.e.x; T.tz = T.e.z; }
            T.segs.forEach((m, s) => {
              const u = (s / 11) * grow * back, x = lerp(T.rx, T.tx, u), z = lerp(T.rz, T.tz, u), w = Math.sin(u * PI * 2 + t * 18 + T.w) * 0.35 * (1 - u);
              m.position.set(x + Math.cos(Math.atan2(T.tx - T.rx, T.tz - T.rz)) * w, 0.2 + Math.sin(u * PI) * 2.0 + u * 0.8, z - Math.sin(Math.atan2(T.tx - T.rx, T.tz - T.rz)) * w); m.visible = u > 0.01 || s === 0;
            });
          }
          fade(g, env(t, 0.6, 0.05, 0.2));
        });
        c.at(c.T + 0.12, () => {
          for (const [, tx, tz] of tips) c.fx.burst('magic', tx, 1, tz, { cols: TEAR, n: 6 });
          if (L.length) c.deal(L, mul, { elem: 'void', kb: first ? -9 : -5, from: [x0, z0] }); c.sfx('crack', x0, z0, 0.8); c.sfx('void', x0, z0, 0.4);
        });
      });
      lash(0.15, 1.25, true); lash(0.7, 1.0, false);
    } },
  singularity: { name: 'Reality Tear', icon: ['crack'], mul: 3.0, aoe: '12 m tear · 4 m pull', type: 'Line',
    desc: 'Rip reality open in a 12 m line in front of you. The tear sucks the peas on both sides into it for 1.6 seconds, then snaps shut with a crushing, stunning blow and a shockwave.',
    run(c) {
      c.anim('cross', { dur: 0.5 }); c.lock(0.6, 0); c.sfx('rift');
      const yaw = c.yaw, x0 = c.x + Math.sin(yaw) * 0.8, z0 = c.z + Math.cos(yaw) * 0.8, [ex, ez] = c.reach(x0 + Math.sin(yaw) * c.L(12), z0 + Math.cos(yaw) * c.L(12), x0, z0), PR = c.A(4);
      c.at(0.2, () => {
        let i8 = 0; const len = Math.hypot(ex - x0, ez - z0), g = new THREE.Group(), dk = mk(BOX, G('#06000c'), 0.5, 0.05, len, 0, 0.07, len / 2), gl = mk(BOX, gm(TEAR[1], 0.9), 0.9, 0.04, len + 0.4, 0, 0.06, len / 2), gl2 = mk(BOX, gm(TEAR[2], 0.4), 2.2, 0.03, len + 1, 0, 0.05, len / 2);
        g.add(gl2, gl, dk); g.position.set(x0, 0, z0); g.rotation.y = yaw;
        c.obj(g, 1.85, (dt, k, t) => { const o = t < 0.15 ? t / 0.15 : t > 1.6 ? Math.max(0.01, 1 - (t - 1.6) / 0.2) : 1 + Math.sin(t * 30) * 0.08; dk.scale.x = 0.5 * o; gl.scale.x = 0.9 * o; gl2.scale.x = 2.2 * o; fade(g, env(t, 1.85, 0.05, 0.2));
          if (Math.random() < 0.9) { const u = Math.random(), x = lerp(x0, ex, u), z = lerp(z0, ez, u), a = rand(0, TAU), r = rand(1.5, 3.5); c.fx.spawn({ x: x + Math.sin(a) * r, y: rand(0.2, 1.6), z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.5, vz: -Math.cos(a) * r * 2.5, vy: 0, life: 0.35, s0: 0.2, s1: 0.03, col: TEAR[i8++ % 2], f: PF.dot }); } });
        c.fx.burst('magic', (x0 + ex) / 2, 0.5, (z0 + ez) / 2, { cols: TEAR, n: 14, scale: 1.4 }); c.sfx('void', x0, z0);
        for (let j = 0; j < 8; j++) c.at(0.25 + j * 0.2, () => {
          const L = c.foes().filter(e => onSeg(e.x, e.z, x0, z0, ex, ez)[2] < PR + e.r * 0.7);
          if (L.length) c.deal(L, 0.22, { elem: 'void', slow: [0.5, 0.5], kb: -5, fromE: e => { const [qx, qz] = onSeg(e.x, e.z, x0, z0, ex, ez); return [qx, qz]; }, noExtra: true });
        });
      });
      c.at(1.85, () => {
        const L = c.foes().filter(e => onSeg(e.x, e.z, x0, z0, ex, ez)[2] < c.A(1.8) + e.r * 0.7);
        c.streak(x0, z0, ex, ez, { w: 2.2, dur: 0.4, cols: TEAR, a: 2.4, y: 0.6 }); c.streak(x0, z0, ex, ez, { w: 0.6, dur: 0.35, cols: ['#ffffff', '#ffffff', '#d8a8ff'], a: 2.6, y: 0.8 });
        if (L.length) c.deal(L, 3.0, { elem: 'void', stun: 1.0, kb: 2, heavy: true }); c.shake(0.8); c.stop(0.08); c.flash('#d8a8ff', 0.2); c.sfx('crack', x0, z0); c.sfx('explode', ex, ez, 0.6);
        const W = c.foes().filter(e => onSeg(e.x, e.z, x0, z0, ex, ez)[2] < c.A(4.6) + e.r * 0.7);
        for (let i = 0; i <= 4; i++) { const u = i / 4; c.ring(lerp(x0, ex, u), lerp(z0, ez, u), c.A(3), { cols: TEAR, dur: 0.4, flash: false }); }
        if (W.length) c.deal(W, 1.0, { elem: 'void', kb: 9, up: 3, fromE: e => { const [qx, qz] = onSeg(e.x, e.z, x0, z0, ex, ez); return [qx, qz]; } });
      });
    } }
});

// ===== Gale Fans =====
Object.assign(EVO_ABIL, {
  gale_wall: { name: 'Twin Cyclones', icon: ['tornado'], mul: 0.34, aoe: '2 hunting cyclones · 2.2 m · 2.2 s', type: 'Projectile',
    desc: 'Flick both fans and send out two cyclones that hunt down the nearest peas. They suck in and shred every pea they reach for over two seconds, then burst in a big gust of wind.',
    run(c) {
      c.anim('fanCross', { dur: 0.45 }); c.lock(0.35, 0.4); c.sfx('gust');
      [-1, 1].forEach(s => c.at(0.12, () => {
        let x = c.cx, z = c.cz, yaw = c.yaw + s * 0.7, acc = 0; const M = windMesh(C.wind, 2.6, 0.35, 1.25, 6), R = c.A(2.2), dur = 2.2; M.scale.setScalar(1.2);
        c.obj(M, dur, (dt, k, t) => {
          // after a moment each cyclone steers to the nearest pea on its own side (or any pea)
          if (t > 0.25) { const side = e => ((e.x - c.cx) * Math.cos(c.yaw) - (e.z - c.cz) * Math.sin(c.yaw)) * s >= -1, L = c.nearest(x, z, c.A(9), 4), e = L.find(side) || L[0];
            if (e) { let d = Math.atan2(e.x - x, e.z - z) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += clamp(d, -3.2 * dt, 3.2 * dt); } else yaw -= s * 1.05 * dt; }
          const sp = t < 0.25 ? 9 : 5.2; [x, z] = c.reach(x + Math.sin(yaw) * sp * dt, z + Math.cos(yaw) * sp * dt, x, z);
          M.position.set(x, 0, z); M.rotation.y += dt * 14 * s; M.userData.rings.forEach((r, i) => { r.position.x = Math.sin(t * 9 + i) * 0.12; }); fade(M, env(t, dur, 0.1, 0.2));
          if (Math.random() < 0.6 * c.fx.q) { const a = rand(0, TAU); c.fx.spawn({ x: x + Math.sin(a) * 1.2, y: rand(0.2, 2.4), z: z + Math.cos(a) * 1.2, vx: Math.cos(a) * 6 * s, vz: -Math.sin(a) * 6 * s, vy: 1.5, life: 0.35, s0: 0.25, s1: 0.05, col: '#e8fff4', f: PF.leaf, vr: 6 }); }
          acc += dt; if (acc >= 0.2) { acc = 0; const L = c.circle(x, z, R); if (L.length) c.deal(L, 0.34, { elem: 'wind', kb: -4, up: 1.2, from: [x, z] }); }
        });
        c.at(c.T + dur, () => { c.ring(x, z, c.A(3), { cols: C.wind, dur: 0.35 }); c.fx.burst('dust', x, 0.4, z, { n: 10 }); c.deal(c.circle(x, z, c.A(3)), 1.2, { elem: 'wind', kb: 9, up: 4, from: [x, z] }); c.sfx('gust', x, z, 0.7); });
      }));
    } },
  updraft: { name: 'Boomerang Gale', icon: ['wave'], mul: 0.85, aoe: '5 crescents · 9 m and back', type: 'Projectile',
    desc: 'Hurl five wind crescents in a wide fan. They fly 9 m, curve around and race back to you, cutting every pea on the way out and again on the way back, then you release a gust around you.',
    run(c) {
      c.anim('fanSweep', { dur: 0.45 }); c.lock(0.4, 0.4); c.sfx('gust');
      c.at(0.12, () => {
        for (let i = 0; i < 5; i++) c.proj({ vis: 'crescent', yaw: c.yaw + (i - 2) * 0.32, speed: 16, range: c.L(9), r: 1.3, mul: 0.85, elem: 'wind', kb: 3, pierce: true, ret: true, span: 120, r0: 0.6, r1: 1.6, cols: C.wind, y: 1.1 });
        c.sfx('whoosh');
      });
      c.at(1.55, () => { const x = c.cx, z = c.cz; c.ring(x, z, c.A(3.4), { cols: C.wind, dur: 0.4 }); c.fx.burst('dust', x, 0.4, z, { n: 12 }); c.deal(c.circle(x, z, c.A(3.4)), 0.8, { elem: 'wind', kb: 8, up: 4, from: [x, z] }); c.sfx('gust', x, z); });
    } },
  eye_of_storm: { name: 'Great Tornado', icon: ['vortex'], mul: 0.45, aoe: 'Tornado 3.2 m · 4 s', type: 'Summon',
    desc: 'Summon a towering tornado where you aim. For 4 seconds it hunts down the peas, sucking them up and spinning them in the air, then it flings everything it caught high into the sky.',
    run(c) {
      let [x, z] = c.aim(c.L(7), 2.5);
      c.anim('fanRise', { dur: 0.55 }); c.lock(0.5, 0.3); c.sfx('vortex');
      c.at(0.2, () => {
        const M = windMesh(C.wind, 7.5, 0.6, 3.4, 9), R = c.A(3.2), dur = 4; let acc = 0, snd = 0;
        c.fx.burst('dust', x, 0.3, z, { n: 16, scale: 1.5 });
        c.obj(M, dur, (dt, k, t) => {
          const e = c.nearest(x, z, c.A(12), 1)[0]; if (e) { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > 0.6) [x, z] = c.reach(x + dx / d * 3.2 * dt, z + dz / d * 3.2 * dt, x, z); }
          M.position.set(x, 0, z); M.rotation.y += dt * 9; M.scale.set(1, Math.min(1, t * 3), 1); M.userData.rings.forEach((r, i) => { r.position.x = Math.sin(t * 5 + i * 0.7) * 0.3 * (i / 9); }); fade(M, env(t, dur, 0.2, 0.3));
          for (let i = 0; i < 2; i++) { if (i && Math.random() > c.fx.q) continue; const a = rand(0, TAU), h = rand(0, 7), r = 0.8 + h * 0.35; c.fx.spawn({ x: x + Math.sin(a) * r, y: h, z: z + Math.cos(a) * r, vx: Math.cos(a) * 9, vz: -Math.sin(a) * 9, vy: 2, life: 0.4, s0: 0.3, s1: 0.06, col: i ? '#ffffff' : '#bfffe8', f: i ? PF.leaf : PF.smoke, vr: 6 }); }
          acc += dt; if (acc >= 0.25) { acc = 0; const L = c.circle(x, z, R); if (L.length) c.deal(L, 0.45, { elem: 'wind', float: 0.4, kb: -3, from: [x, z] }); }
          snd -= dt; if (snd <= 0) { snd = 0.8; c.sfx('vortex', x, z, 0.35); }
        });
        c.at(c.T + dur, () => { c.ring(x, z, c.A(4), { cols: C.wind, dur: 0.45 }); c.fx.burst('dust', x, 1, z, { n: 20, scale: 1.8 }); c.deal(c.circle(x, z, c.A(4)), 2.4, { elem: 'wind', kb: 10, up: 12, from: [x, z] }); c.shake(0.5); c.sfx('gust', x, z); });
      });
    } }
});

// ===== Sun Staff =====
Object.assign(EVO_ABIL, {
  sunbeam: { name: 'Holy Smite', icon: ['plus'], mul: 1.8, aoe: '6 strikes · 1.8 m · twice', type: 'Multi target',
    desc: 'Raise the staff and pillars of holy light smite the six closest peas in front of you, one after another, and then all six again. Every strike heals you a little.',
    run(c) {
      c.anim('raise', { dur: 0.55 }); c.lock(0.55, 0.3); c.sfx('chime');
      const x0 = c.x, z0 = c.z, yaw = c.yaw;
      let T6 = c.arc(x0, z0, yaw, 200, c.A(10)).sort((a, b) => Math.hypot(a.x - x0, a.z - z0) - Math.hypot(b.x - x0, b.z - z0)).slice(0, 6).map(e => [e, e.x, e.z]);
      if (!T6.length) T6 = [-0.6, -0.2, 0.2, 0.6].map(o => [null, ...c.fwd(5, yaw + o, x0, z0)]);
      const smite = (t, mul) => T6.forEach((T, i) => c.at(t + i * 0.09, () => {
        if (near(c, T[0])) { T[1] = T[0].x; T[2] = T[0].z; } const [, x, z] = T;
        c.fx.pillar({ x, z, r: 0.9, h: 12, dur: 0.4, col: '#ffe27a', rim: '#ffffff' }); c.ring(x, z, c.A(1.8), { cols: C.holy, dur: 0.3 }); c.fx.burst('magic', x, 0.5, z, { cols: C.holy, n: 8 }); c.light(x, z, '#ffe27a', 5, 8, 0.25, 2);
        const L = c.circle(x, z, c.A(1.8)); if (L.length) { c.deal(L, mul, { elem: 'holy', kb: 2, up: 2, from: [x, z] }); c.heal(0.006); } c.sfx('chime', x, z, 0.5);
      }));
      smite(0.22, 1.8); smite(0.95, 1.0);
    } },
  sanctuary: { name: 'Guardian Angel', icon: ['heart'], mul: 0.7, aoe: 'Angel · 5 s + 4.5 m blessing', type: 'Summon',
    desc: 'A guardian angel descends and flies at your shoulder for 5 seconds. It fires homing orbs of light that burst on the peas almost four times a second and keeps healing you, then leaves with a blessing of light that blasts the peas around you and heals you more.',
    run(c) {
      c.anim('cheer', { dur: 0.5 }); c.lock(0.35, 0.5); c.sfx('heal');
      c.at(0.15, () => {
        const M = angelMesh(C.holy), { wl, wr, halo } = M.userData, dur = 5; let fire = 0.4, hl = 0;
        c.fx.pillar({ x: c.cx, z: c.cz, r: 0.8, h: 10, dur: 0.5, col: '#ffe27a', rim: '#ffffff' });
        c.obj(M, dur, (dt, k, t) => {
          const yaw = c.yawNow, x = c.cx + Math.cos(yaw) * 1.1 - Math.sin(yaw) * 0.6, z = c.cz - Math.sin(yaw) * 1.1 - Math.cos(yaw) * 0.6;
          M.position.set(x, 2.3 + Math.sin(t * 3) * 0.18 + (t < 0.4 ? (0.4 - t) * 15 : 0), z); M.rotation.y = yaw; wl.rotation.y = Math.sin(t * 10) * 0.4; wr.rotation.y = -Math.sin(t * 10) * 0.4; halo.rotation.z += dt * 2; fade(M, env(t, dur, 0.3, 0.4));
          if (Math.random() < 0.35) c.fx.spawn({ x: x + rand(-0.5, 0.5), y: M.position.y + rand(-0.3, 0.3), z: z + rand(-0.5, 0.5), vy: -0.6, life: 0.6, s0: 0.14, s1: 0.03, col: '#fff6c8', f: PF.feather, vr: 3 });
          fire -= dt; if (fire <= 0 && t < dur - 0.3) { fire = 0.27; const e = c.nearest(x, z, c.A(11), 1)[0]; if (e) { c.proj({ vis: 'orb', orbR: 0.28, x, z, y: M.position.y, yaw: Math.atan2(e.x - x, e.z - z), tgt: e, home: 9, speed: 15, range: c.A(14), r: 0.7, mul: 0.7, elem: 'holy', kb: 2, cols: C.holy, sparks: true, onHit: h => { const L = c.circle(h.x, h.z, c.A(1.7)).filter(o => o !== h); c.fx.burst('magic', h.x, 1, h.z, { cols: C.holy, n: 5 }); if (L.length) c.deal(L, 0.4, { elem: 'holy', kb: 2, from: [h.x, h.z] }); } }); c.sfx('chime', x, z, 0.25); } }
          hl += dt; if (hl >= 0.5) { hl = 0; c.heal(0.01); }
        });
        c.at(c.T + dur - 0.25, () => {
          const x = c.cx, z = c.cz, r = c.A(4.5);
          c.fx.pillar({ x, z, r: 1.1, h: 12, dur: 0.6, col: '#ffe27a', rim: '#ffffff' }); c.ring(x, z, r, { cols: C.holy, dur: 0.5 }); c.ring(x, z, r * 0.6, { cols: C.holy, dur: 0.4 });
          c.deal(c.circle(x, z, r), 1.6, { elem: 'holy', kb: 8, stun: 0.6, from: [x, z] }); c.heal(0.06); c.sfx('chime', x, z); c.sfx('heal', x, z, 0.6); c.flash('#fff2b0', 0.12);
        });
      });
    } },
  little_sun: { name: 'Judgment Cross', icon: ['sanctuary'], mul: 3.2, aoe: '12 m cross', type: 'AOE',
    desc: 'Burn a giant holy cross onto the ground where you aim. It scorches and slows every pea on it, then pillars of light erupt along the whole cross from the middle out and smite them.',
    run(c) {
      const [px, pz] = c.aim(c.L(7), 2.5), yaw = c.yaw, H = c.A(6), W = c.A(2.4), F = dirOf(yaw), S = sideOf(yaw);
      c.anim('raise', { dur: 0.7 }); c.lock(0.7, 0); c.sfx('chime');
      const arms = [[px - F[0] * H, pz - F[1] * H, px + F[0] * H, pz + F[1] * H], [px - S[0] * H * 0.7, pz - S[1] * H * 0.7, px + S[0] * H * 0.7, pz + S[1] * H * 0.7]];
      const onCross = () => unite(arms.map(a => c.line(...a, W)));
      c.at(0.25, () => {
        for (const a of arms) { c.streak(...a, { w: W, dur: 1.25, cols: C.holy, a: 1.4, y: 0.1 }); c.streak(...a, { w: W * 0.35, dur: 1.2, cols: ['#ffffff', '#fff6c8', '#ffe27a'], a: 1.8, y: 0.12 }); }
        c.light(px, pz, '#ffe27a', 6, 14, 1.2, 1); c.deal(onCross(), 1.2, { elem: 'holy', slow: [0.55, 1.4], kb: 0 }); c.sfx('beam', px, pz, 0.6);
      });
      for (let i = 0; i <= 6; i++) c.at(0.95 + i * 0.07, () => {
        const d = i / 6, pts = i ? [[px + F[0] * H * d, pz + F[1] * H * d], [px - F[0] * H * d, pz - F[1] * H * d], [px + S[0] * H * 0.7 * d, pz + S[1] * H * 0.7 * d], [px - S[0] * H * 0.7 * d, pz - S[1] * H * 0.7 * d]] : [[px, pz]];
        for (const [x, z] of pts) { c.fx.pillar({ x, z, r: W * 0.4, h: 11, dur: 0.45, col: '#ffe27a', rim: '#ffffff' }); c.fx.burst('magic', x, 0.4, z, { cols: C.holy, n: 4 }); }
        c.sfx('chime', px, pz, 0.35);
      });
      c.at(1.1, () => { c.deal(onCross(), 3.2, { elem: 'holy', stun: 0.8, up: 6, kb: 2, heavy: true }); c.shake(0.6); c.flash('#fff6c8', 0.2); c.sfx('explode', px, pz, 0.5); });
    } }
});

// ===== Aegis =====
Object.assign(EVO_ABIL, {
  shield_rush: { name: 'Shield Wall', icon: ['phalanx'], mul: 1.7, aoe: '5 shields · 7 m wide', type: 'Wall',
    desc: 'Raise a wall of five golden spectral shields in front of you. For 2.5 seconds every pea that runs into it is beaten back, then the whole wall charges 4 m forward and smashes them, stunning them.',
    run(c) {
      c.anim('bash', { dur: 0.45 }); c.lock(0.4, 0.4); c.sfx('clang');
      c.at(0.12, () => {
        const yaw = c.yaw, F = dirOf(yaw), S = sideOf(yaw), x0 = c.cx + F[0] * 2, z0 = c.cz + F[1] * 2, g = new THREE.Group(), sh = [], gap = c.A(1.45);
        for (let i = 0; i < 5; i++) { const m = giantShield(C.holy); m.scale.setScalar(0.42); m.position.set((i - 2) * gap, 1.15, 0); g.add(m); sh.push(m); }
        g.position.set(x0, 0, z0); g.rotation.y = yaw; let push = 0, hit = false, acc = 0;
        const span = () => { const cx = x0 + F[0] * push, cz = z0 + F[1] * push, h = gap * 2.5; return [cx - S[0] * h, cz - S[1] * h, cx + S[0] * h, cz + S[1] * h]; };
        c.ring(x0, z0, 2.5, { cols: C.holy, dur: 0.3 }); c.sfx('clang', x0, z0, 0.7);
        c.obj(g, 3.1, (dt, k, t) => {
          sh.forEach((m, i) => { m.position.y = 1.15 + Math.sin(t * 4 + i) * 0.06 + (t < 0.15 ? (0.15 - t) * 10 : 0); m.rotation.z = Math.sin(t * 2 + i) * 0.05; });
          if (t < 2.5) { acc += dt; if (acc >= 0.25) { acc = 0; const L = c.line(...span(), c.A(1.8)); if (L.length) c.deal(L, 0.25, { elem: 'holy', kb: 6, from: [c.cx, c.cz], noExtra: true }); } }
          else { push = Math.min(c.L(4), push + dt * 20); if (!hit && push > 2) { hit = true; const [ax, az, bx, bz] = span(); c.deal(unite([c.line(x0, z0, x0 + F[0] * c.L(4), z0 + F[1] * c.L(4), gap * 5), c.line(ax, az, bx, bz, c.A(2.4))]), 1.7, { elem: 'holy', stun: 1.0, kb: 10, from: [c.cx, c.cz], heavy: true }); c.shake(0.45); c.sfx('slam', (ax + bx) / 2, (az + bz) / 2, 0.8); c.sfx('clang'); c.fx.burst('magic', (ax + bx) / 2, 1, (az + bz) / 2, { cols: C.holy, n: 14 }); } }
          g.position.set(x0 + F[0] * push, 0, z0 + F[1] * push); fade(g, env(t, 3.1, 0.1, 0.35));
        });
      });
    } },
  ricochet_shield: { name: "Lion's Roar", icon: ['shield'], mul: 0.95, aoe: '3 waves · 10 m', type: 'Wave',
    desc: 'Let out a mighty roar. Three golden waves of sound blast out in front of you, the last one stunning every pea it hits, and for 3 seconds you take half damage.',
    run(c) {
      c.anim('cheer', { dur: 0.6 }); c.lock(0.75, 0.3); c.sfx('roar'); c.guard(3.2, 0.5);
      c.at(0.05, () => { c.ring(c.cx, c.cz, 2, { cols: C.holy, dur: 0.4 }); c.fx.burst('magic', c.cx, 1.2, c.cz, { cols: C.holy, n: 14 }); });
      for (let i = 0; i < 3; i++) c.at(0.15 + i * 0.2, () => {
        c.proj({ vis: 'crescent', yaw: c.yawNow, speed: 17, range: c.L(10), r: 2.2, mul: 0.95, elem: 'holy', kb: i === 2 ? 9 : 5, stun: i === 2 ? 1.2 : 0, pierce: true, span: 110, r0: 0.8 + i * 0.3, r1: 2.6 + i * 0.4, cols: C.holy, y: 1.1, trail: false });
        c.sfx('gust', c.cx, c.cz, 0.6); c.shake(0.2);
      });
    } },
  bastion: { name: 'Aegis Fall', icon: ['dawn'], mul: 3.2, aoe: '3.4 m crash + 4.4 m pulses', type: 'AOE',
    desc: 'A colossal golden shield falls from the sky onto the spot you aim at, crushing and stunning the peas under it. It stays planted for 2.5 seconds, pulsing holy light that burns the peas and heals you, then bursts.',
    run(c) {
      const [px, pz] = c.aim(c.L(6), 2);
      c.anim('raise', { dur: 0.6 }); c.lock(0.6, 0); c.sfx('charge');
      c.at(0.15, () => { c.fx.decal({ x: px, z: pz, r: c.A(3.4), dur: 0.4, col: '#ffe27a' }); });
      c.at(0.15, () => {
        const M = giantShield(C.holy), g = new THREE.Group(); g.add(M); M.rotation.x = -PI / 2 + 0.25; g.rotation.y = c.yaw;
        c.obj(g, 3.4, (dt, k, t) => { const y = t < 0.4 ? lerp(18, 0.3, (t / 0.4) ** 2) : t > 3.0 ? 0.3 + (t - 3.0) * 30 : 0.3; g.position.set(px, y, pz); M.rotation.z += dt * (t < 0.4 ? 6 : 0.5); fade(g, env(t, 3.4, 0.05, 0.3)); });
      });
      c.at(0.55, () => { c.boom(px, pz, c.A(3.4), { cols: C.holy, shake: 0.8 }); c.fx.burst('debris', px, 0.3, pz, { n: 14 }); c.deal(c.circle(px, pz, c.A(3.4)), 3.2, { elem: 'holy', stun: 1.4, kb: 7, heavy: true, from: [px, pz] }); c.stop(0.08); c.sfx('slam', px, pz); c.sfx('clang', px, pz); });
      for (let i = 0; i < 5; i++) c.at(0.95 + i * 0.5, () => { c.ring(px, pz, c.A(4.4), { r0: 1, cols: C.holy, dur: 0.45 }); c.fx.pillar({ x: px, z: pz, r: 1.4, h: 8, dur: 0.35, col: '#ffe27a', rim: '#ffffff' }); const L = c.circle(px, pz, c.A(4.4)); if (L.length) c.deal(L, 0.45, { elem: 'holy', kb: 2, from: [px, pz] }); c.heal(0.012); c.sfx('chime', px, pz, 0.4); });
      c.at(3.3, () => { c.boom(px, pz, c.A(4.6), { cols: C.holy, shake: 0.6 }); c.deal(c.circle(px, pz, c.A(4.6)), 1.6, { elem: 'holy', kb: 10, up: 5, from: [px, pz] }); c.flash('#fff6c8', 0.15); c.sfx('explode', px, pz, 0.6); });
    } }
});

// ===== Blast Gunblade =====
Object.assign(EVO_ABIL, {
  recoil_blast: { name: 'Bouncing Bomb', icon: ['mortar'], mul: 1.15, aoe: '3 bounces + 3 m blast', type: 'Projectile',
    desc: 'Lob a sticky bomb forward. It bounces three times, exploding every time it lands, and then goes off in one last big blast.',
    run(c) {
      c.anim('fire', { dur: 0.4 }); c.lock(0.35, 0.4); c.sfx('gunshot');
      c.at(0.1, () => {
        const yaw = c.yaw, x0 = c.cx, z0 = c.cz, B = [0, 3.6, 6.4, 9].map(d => c.reach(x0 + Math.sin(yaw) * c.L(d), z0 + Math.cos(yaw) * c.L(d), x0, z0)), seg = 0.28;
        const M = new THREE.Group(); M.add(mk(SPH, T('#2a2a32'), 0.4)); M.add(mk(SPH, glw('#ffb43a', '#fff0a0', 0.9), 0.55)); M.add(mk(CYL, G('#ff5a1a'), 0.08, 0.25, 0.08, 0, 0.45, 0));
        c.obj(M, seg * 3 + 0.2, (dt, k, t) => {
          const i = Math.min(2, Math.floor(t / seg)), u = Math.min(1, (t - i * seg) / seg), [ax, az] = B[i], [bx, bz] = B[i + 1];
          M.position.set(lerp(ax, bx, u), 0.4 + (i === 0 ? 1.0 * (1 - u) : 0) + 2.2 * 4 * u * (1 - u) * (1 - i * 0.2), lerp(az, bz, u)); M.rotation.x += dt * 12; M.scale.setScalar(1 + (t > seg * 3 ? (t - seg * 3) * 3 : 0));
          if (Math.random() < 0.6) c.fx.spawn({ x: M.position.x, y: M.position.y + 0.5, z: M.position.z, vy: 1, life: 0.3, s0: 0.15, s1: 0.03, col: '#ffd27a', f: PF.spark });
        });
        for (let i = 1; i <= 3; i++) c.at(c.T + seg * i, () => {
          const [x, z] = B[i]; c.fx.burst('explosion', x, 0.5, z, { scale: 0.65 }); c.ring(x, z, c.A(2.2), { cols: C.blast, dur: 0.3 });
          c.deal(c.circle(x, z, c.A(2.2)), 1.15, { elem: 'blast', kb: 5, up: 3, from: [x, z] }); c.sfx('explode', x, z, 0.5); c.shake(0.2);
        });
        c.at(c.T + seg * 3 + 0.2, () => { const [x, z] = B[3]; c.boom(x, z, c.A(3), { cols: C.blast, shake: 0.55 }); c.deal(c.circle(x, z, c.A(3)), 1.7, { elem: 'blast', kb: 9, up: 5, heavy: true, from: [x, z] }); c.sfx('explode', x, z); });
      });
    } },
  mortar_volley: { name: 'Gatling Spin', icon: ['burst'], mul: 0.42, aoe: '48 shots · 11 m + 3 m vent', type: 'Projectile',
    desc: 'Spin on the spot with the gunblade firing nonstop: a storm of 48 blazing shots sprays out in every direction. When the barrel overheats it vents in a blast around you.',
    run(c) {
      c.anim('sweepFire', { dur: 1.45 }); c.lock(1.5, 0.4); c.sfx('gunshot');
      for (let i = 0; i < 24; i++) c.at(0.06 + i * 0.055, () => {
        const a = c.yaw + i * 0.55;
        for (const o of [0, PI]) c.proj({ vis: 'orb', orbR: 0.17, yaw: a + o, x: c.cx + Math.sin(a + o) * 0.8, z: c.cz + Math.cos(a + o) * 0.8, y: 1.05, speed: 28, range: c.L(11), r: 0.6, mul: 0.42, elem: 'blast', kb: 2, pierce: 2, cols: C.blast, sparks: false });
        if (i % 2 === 0) c.sfx('gunshot', c.cx, c.cz, 0.3);
        c.light(c.cx + Math.sin(a) * 1.2, c.cz + Math.cos(a) * 1.2, '#ffb43a', 3, 5, 0.06, 1);
      });
      c.at(1.45, () => { const x = c.cx, z = c.cz; c.boom(x, z, c.A(3), { cols: C.blast, shake: 0.45 }); c.fx.burst('smoke', x, 1, z, { n: 14, scale: 1.4 }); c.deal(c.circle(x, z, c.A(3)), 1.2, { elem: 'blast', kb: 9, up: 3, from: [x, z] }); c.sfx('hiss', x, z); c.sfx('explode', x, z, 0.6); });
    } },
  overdrive: { name: 'Railgun', icon: ['thrust'], mul: 4.4, aoe: '18 m beam + 7 blasts', type: 'Line',
    desc: 'Charge the gunblade for a moment, then fire a railgun shot that pierces 18 m through everything in a straight line. The recoil throws you back, and the whole line explodes behind the shot.',
    run(c) {
      c.anim('charge', { dur: 0.75 }); c.lock(1.05, 0.15); c.sfx('charge');
      c.tick(0.75, (dt, k) => { const yaw = c.yawNow, x = c.cx + Math.sin(yaw) * 1.2, z = c.cz + Math.cos(yaw) * 1.2; for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(1, 2) * (1 - k); c.fx.spawn({ x: x + Math.sin(a) * r, y: 1.1 + rand(-0.6, 0.6), z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 6, vz: -Math.cos(a) * r * 6, life: 0.16, s0: 0.12, s1: 0.03, col: i ? '#fff0a0' : '#ff7a1a', f: PF.spark }); } });
      c.at(0.75, () => {
        const yaw = c.yawNow, x0 = c.cx + Math.sin(yaw) * 0.8, z0 = c.cz + Math.cos(yaw) * 0.8, [ex, ez] = c.reach(x0 + Math.sin(yaw) * c.L(18), z0 + Math.cos(yaw) * c.L(18), x0, z0);
        c.anim('fire', { dur: 0.35 }); c.streak(x0, z0, ex, ez, { w: 1.6, dur: 0.5, cols: C.blast, a: 2.4, y: 1.1 }); c.streak(x0, z0, ex, ez, { w: 0.45, dur: 0.45, cols: ['#ffffff', '#ffffff', '#fff0a0'], a: 2.8, y: 1.1 });
        c.deal(c.line(x0, z0, ex, ez, c.A(1.8)), 4.4, { elem: 'blast', kb: 6, heavy: true, from: [x0, z0] }); c.shake(0.8); c.stop(0.07); c.flash('#fff0a0', 0.25); c.sfx('beam', x0, z0); c.sfx('gunshot', x0, z0);
        const [bx, bz] = c.reach(c.cx - Math.sin(yaw) * 3, c.cz - Math.cos(yaw) * 3); c.dash(bx, bz, 0.25); c.fx.burst('smoke', x0, 1, z0, { n: 10 });
        const D = Math.hypot(ex - x0, ez - z0);
        for (let i = 0; i < 7; i++) c.at(c.T + 0.2 + i * 0.07, () => { const d = (i + 0.5) / 7 * D, x = x0 + Math.sin(yaw) * d, z = z0 + Math.cos(yaw) * d; c.fx.burst('explosion', x, 0.6, z, { scale: 0.7 }); c.ring(x, z, c.A(2), { cols: C.blast, dur: 0.3, flash: false }); c.deal(c.circle(x, z, c.A(2)), 1.0, { elem: 'blast', kb: 6, up: 4, from: [x, z], noExtra: true }); c.sfx('explode', x, z, 0.45); });
      });
    } }
});

// ===== Rock Guitar =====
const noteMesh = col => { const g = new THREE.Group(); g.add(mk(SPH, G(col), 0.24, 0.18, 0.24)); g.add(mk(BOX, G(col), 0.06, 0.62, 0.06, 0.2, 0.3, 0)); g.add(mk(BOX, G(col), 0.24, 0.07, 0.06, 0.3, 0.58, 0)); g.add(mk(SPH, G(col, { add: true, opacity: 0.35 }), 0.5)); return g; };
Object.assign(EVO_ABIL, {
  power_chord: { name: 'Guitar Solo', icon: ['star'], mul: 0.62, aoe: '14 homing notes + 4.2 m chord', type: 'Projectile',
    desc: 'Shred a lightning-fast guitar solo. Fourteen glowing music notes fly out and hunt down the peas, each one finding its own target, and the solo ends with a huge chord that blasts the peas around you away.',
    run(c) {
      c.anim('strum', { dur: 1.25 }); c.lock(1.3, 0.45); c.sfx('chord');
      for (let i = 0; i < 14; i++) c.at(0.1 + i * 0.075, () => {
        const col = SPOTS[i % 4], a = c.yaw + (i % 2 ? 1 : -1) * (0.4 + (i % 5) * 0.25);
        c.proj({ mesh: noteMesh(col), yaw: a, y: 1.3, speed: 14, range: c.A(16), r: 0.7, mul: 0.62, elem: 'sonic', kb: 3, home: 7, seekR: c.A(12), cols: [col, col, '#ffffff'], sparks: true });
        c.sfx('chord', c.cx, c.cz, 0.25);
      });
      c.at(1.25, () => { const x = c.cx, z = c.cz; c.ring(x, z, c.A(4.2), { cols: C.sonic, dur: 0.4 }); c.ring(x, z, c.A(2.8), { cols: C.sonic, dur: 0.35 }); c.deal(c.circle(x, z, c.A(4.2)), 1.6, { elem: 'sonic', kb: 10, stun: 0.5, from: [x, z] }); c.sfx('chord', x, z); c.shake(0.35); });
    } },
  amp_stack: { name: 'Mosh Pit', icon: ['eyestorm'], mul: 0.36, aoe: '5 m pit · 2.7 s', type: 'AOE',
    desc: 'Start a mosh pit where you aim: stage lights sweep over it and every pea inside gets shoved and slammed around for 2.7 seconds, then the bass drops and knocks them all flat.',
    run(c) {
      const [px, pz] = c.aim(c.L(7), 2.5), R = c.A(5);
      c.anim('strum', { dur: 0.6 }); c.lock(0.5, 0.4); c.sfx('chord');
      c.at(0.2, () => {
        const g = new THREE.Group(), cones = SPOTS.map((col, i) => { const m = mk(CONE, gm(col, 0.22), 1.3, 7, 1.3); m.position.y = -3.5; const p = new THREE.Group(); p.position.y = 7; p.add(m); g.add(p); return p; });
        g.position.set(px, 0, pz); c.ring(px, pz, R, { cols: C.sonic, dur: 0.5 });
        c.obj(g, 2.9, (dt, k, t) => { cones.forEach((p, i) => { p.rotation.x = Math.sin(t * 2.3 + i * 1.7) * 0.5; p.rotation.z = Math.cos(t * 1.9 + i * 2.1) * 0.5; p.rotation.y = t * 1.5 + i; }); fade(g, env(t, 2.9, 0.2, 0.3));
          if (Math.random() < 0.5) c.fx.spawn({ x: px + rand(-R, R) * 0.7, y: rand(1, 3), z: pz + rand(-R, R) * 0.7, vy: rand(1, 2), life: 0.8, s0: 0.35, s1: 0.1, col: SPOTS[(Math.random() * 4) | 0], f: PF.note, vr: 2 }); });
        for (let i = 0; i < 9; i++) c.at(c.T + 0.1 + i * 0.3, () => {
          const L = c.circle(px, pz, R); eqBars(c, [0, 1, 2, 3, 4, 5].map(j => { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; return [px + Math.sin(a) * r, pz + Math.cos(a) * r, j * 0.02]; }), { dur: 0.35, h: 1.4, cols: C.sonic });
          if (L.length) c.deal(L, 0.36, { elem: 'sonic', kb: 6, fromE: e => { const a = rand(0, TAU); return [e.x + Math.sin(a), e.z + Math.cos(a)]; } });
          c.sfx(i % 2 ? 'thump' : 'chord', px, pz, 0.35);
        });
        c.at(c.T + 2.75, () => { c.boom(px, pz, R, { cols: C.sonic, shake: 0.6 }); c.deal(c.circle(px, pz, R + 0.5), 1.6, { elem: 'sonic', stun: 1.0, kb: 9, up: 4, from: [px, pz] }); c.sfx('chord', px, pz); c.sfx('thump', px, pz); c.flash('#ff9ad8', 0.15); });
      });
    } },
  string_snare: { name: 'Wall of Sound', icon: ['galewall'], mul: 2.8, aoe: '5 amps · 3 walls · 12 m × 6 m', type: 'Wave',
    desc: 'Five giant amplifiers rise up behind you in a row. You hit three huge chords and three walls of sound blast out of them across 12 m, smashing every pea in front of you, stunning them and finally launching them away.',
    run(c) {
      c.anim('strum', { dur: 1.3 }); c.lock(1.5, 0); c.sfx('chord');
      const yaw = c.yaw, F = dirOf(yaw), S = sideOf(yaw), bx = c.x - F[0] * 1.8, bz = c.z - F[1] * 1.8, Wd = c.A(6), D = c.L(12);
      c.at(0.1, () => {
        const g = new THREE.Group(), amps = [];
        for (let i = 0; i < 5; i++) { const m = ampMesh(C.sonic), o = (i - 2) * Wd / 4.4; m.position.set(bx + S[0] * o, 0, bz + S[1] * o); m.rotation.y = yaw; m.scale.setScalar(i % 4 ? 1.25 : 1); g.add(m); amps.push(m); }
        c.obj(g, 2.3, (dt, k, t) => { amps.forEach((m, i) => { m.position.y = t < 0.25 ? lerp(-2.8, 0, t / 0.25) : t > 2.0 ? -(t - 2.0) * 9 : 0; for (const cn of m.userData.cones) cn.scale.setScalar(1 + Math.max(0, Math.sin(t * 40 + i)) * (t > 0.4 ? 0.25 : 0)); }); });
        c.fx.burst('debris', bx, 0.2, bz, { n: 10 }); c.sfx('slam', bx, bz, 0.5);
      });
      const wave = (t0, mul, o) => {
        c.at(t0, () => { const pts = []; for (let r = 1; r * 1.2 <= D; r++) for (let j = -2; j <= 2; j++) { const d = r * 1.2, l = j * Wd / 5; pts.push([bx + F[0] * d + S[0] * l, bz + F[1] * d + S[1] * l, d / 26]); } eqBars(c, pts, { yaw, dur: 0.45, h: 1.9, cols: C.sonic }); c.sfx('chord', c.cx, c.cz, 0.8); c.shake(0.35); });
        c.at(t0 + 0.12, () => { c.deal(c.line(bx, bz, bx + F[0] * D, bz + F[1] * D, Wd), mul, { elem: 'sonic', kb: 9, from: [bx, bz], ...o }); });
      };
      wave(0.45, 2.8, {}); wave(0.85, 1.8, { stun: 1.0 }); wave(1.3, 2.2, { kb: 13, up: 4 });
    } }
});

// the shared pieces the newest weapons (arsenal.js) build with
export { keep, mk, gm, glw, fade, env, dirOf, sideOf, unite, near, onSeg, clone, xcut, blade, SPH, GEM, BOX, CONE, CYL, ROCK, TOR, DISC, BEAM, WING };
