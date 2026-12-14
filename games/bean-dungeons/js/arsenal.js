// The five newest weapons and everything they cast: Bubble Wand (water), Joker's Deck (cards and tricks), Chrono
// Staff (time), Hunter's Bow (arrows and traps) and Magnet Gauntlets (pulling and pushing). Their basic-attack
// specials, E R T abilities, ultimates and the brand-new abilities those evolve into are merged into ABIL, ULTS,
// EVOLVE and EVO_ABIL by abilities.js. They use the same script API as every other ability (Ctx in abilities.js).
import { THREE, clamp, lerp, TAU, rand, wrapAngle, G, T, canvasTex } from './engine.js';
import { ELEM_COLS, PF } from './fx.js';
import { keep, mk, gm, glw, fade, env, dirOf, sideOf, unite, onSeg, xcut, SPH, GEM, BOX, CONE, CYL, TOR, DISC, WING, BEAM, ROCK } from './evolved.js';

const PI = Math.PI, C = ELEM_COLS;
export const WATER = ['#f4ffff', '#6ae4ff', '#1a7ad8'], TIME = ['#fffbe8', '#ffd86a', '#2ad8c8'];
const CARD = ['#ffffff', '#ff4a6a', '#3a1a5a'], HUNT = ['#ffffff', '#c8ff6a', '#3a8a2a'], MAG = ['#ffffff', '#ff4a4a', '#4a7aff'], GOLD = ['#fffbe0', '#ffd23f', '#ff9a1a'];
const HALF = keep(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, 0, PI)); HALF.rotateZ(PI / 2);   // an arch along X, bulging up (a wave)

// ---------- props ----------
// a soap bubble (fixed: shared materials, for projectiles)
function bubble(r, fixed) {
  const g = new THREE.Group();
  if (fixed) { g.add(mk(SPH, G('#9aefff', { add: true, opacity: 0.32 }), r)); g.add(mk(SPH, G('#ffffff', { add: true, opacity: 0.9 }), r * 0.2, r * 0.13, r * 0.2, -r * 0.4, r * 0.45, r * 0.3)); }
  else { g.add(mk(SPH, glw('#5ad8ff', '#ffffff', 0.6), r)); g.add(mk(SPH, gm('#ffffff', 0.9), r * 0.2, r * 0.13, r * 0.2, -r * 0.4, r * 0.45, r * 0.3)); }
  return g;
}
function whaleMesh() {
  const g = new THREE.Group(), top = T('#2a5aa8'), belly = T('#dff4ff'), fin = T('#1f4a8a');
  g.add(mk(SPH, top, 1.5, 1.3, 3.1)); g.add(mk(SPH, belly, 1.3, 0.9, 2.7, 0, -0.45, 0.2));
  for (const s of [-1, 1]) { g.add(mk(SPH, G('#ffffff'), 0.16, 0.16, 0.16, s * 1.2, 0.05, 2.0)); g.add(mk(SPH, G('#0a1428'), 0.08, 0.08, 0.08, s * 1.3, 0.05, 2.08)); const f = mk(SPH, fin, 0.9, 0.12, 0.5, s * 1.6, -0.5, 0.9); f.rotation.z = s * -0.5; g.add(f); }
  const tail = new THREE.Group(); tail.position.set(0, 0.1, -3); g.add(tail);
  for (const s of [-1, 1]) { const f = mk(SPH, fin, 1.3, 0.14, 0.55, s * 0.9, 0, -0.4); f.rotation.y = s * 0.5; tail.add(f); }
  for (let i = 0; i < 5; i++) g.add(mk(BOX, belly, 0.08, 0.05, 1.8, -0.6 + i * 0.3, -1.15, 0.6));
  g.add(mk(SPH, gm('#7ae8ff', 0.2), 2.0, 1.8, 3.7));
  g.traverse(o => { o.castShadow = true; }); g.userData.tail = tail;
  return g;
}
// playing cards: a face per suit / rank, painted once
const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'], SUIT_CH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
const CARD_G = keep(new THREE.BoxGeometry(0.62, 0.88, 0.02)), faceMats = {};
let backMat = null, edgeMat = null;
function cardMats(suit, rank) {
  const key = suit + rank;
  if (!faceMats[key]) {
    const red = suit === 'hearts' || suit === 'diamonds', ink = red ? '#e8203a' : '#1a1024';
    const tex = canvasTex(124, 176, (g, w, h) => {
      g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 12); g.fill(); g.strokeStyle = '#c8b8a0'; g.lineWidth = 3; g.stroke();
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 26px sans-serif'; g.fillText(rank, 18, 20); g.save(); g.translate(w - 18, h - 20); g.rotate(PI); g.fillText(rank, 0, 0); g.restore();
      g.font = '18px sans-serif'; g.fillText(SUIT_CH[suit], 18, 42);
      g.font = (rank === 'J' || rank === 'Q' || rank === 'K' || rank === '★' ? 'bold 64px' : '84px') + ' serif'; g.fillText(rank === 'J' || rank === 'Q' || rank === 'K' || rank === '★' ? rank : SUIT_CH[suit], w / 2, h / 2 + 4);
      if (rank === 'J' || rank === 'Q' || rank === 'K') { g.font = '30px serif'; g.fillText(SUIT_CH[suit], w / 2, h / 2 + 50); }
    });
    faceMats[key] = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }
  if (!backMat) {
    backMat = new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(124, 176, (g, w, h) => {
      g.fillStyle = '#3a1a5a'; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 12); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = '#ff4a6a'; for (let y = 24; y < h - 16; y += 16) for (let x = 24; x < w - 16; x += 16) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
      g.fillStyle = '#ffd23f'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', w / 2, h / 2);
    }) });
    edgeMat = T('#f4ead8');
  }
  return [edgeMat, edgeMat, edgeMat, edgeMat, faceMats[key], backMat];
}
export function cardMesh(suit = 'spades', rank = 'A', s = 1) { const m = new THREE.Mesh(CARD_G, cardMats(suit, rank)); m.scale.setScalar(s); return m; }
// a clock face, painted once
let CLOCK = null;
function clockMat() {
  if (!CLOCK) CLOCK = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(256, 256, (g, w) => {
    const c = w / 2; g.fillStyle = 'rgba(255,248,220,0.92)'; g.beginPath(); g.arc(c, c, c - 6, 0, TAU); g.fill();
    g.strokeStyle = '#c8962a'; g.lineWidth = 10; g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 22, 0, TAU); g.stroke();
    g.fillStyle = '#5a3a10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 30px serif';
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - PI / 2; g.fillText(R[i], c + Math.cos(a) * (c - 48), c + Math.sin(a) * (c - 48)); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.fillRect(c + Math.cos(a) * (c - 26) - 1.5, c + Math.sin(a) * (c - 26) - 1.5, 3, 3); }
  }) });
  return CLOCK;
}
// a clock with two hands (userData.hour, userData.min turn around Z); its face is +Z
function clockMesh(r = 1) {
  const g = new THREE.Group(), gold = T('#e8b830', { emissive: '#ffb43a', ei: 0.4 });
  g.add(mk(DISC, clockMat(), r)); g.add(mk(TOR, gold, r, r, r * 2.2));
  const hour = new THREE.Group(), min = new THREE.Group(); hour.position.z = min.position.z = 0.03 * r;
  hour.add(mk(BOX, T('#3a2410'), 0.07 * r, 0.5 * r, 0.02, 0, 0.22 * r, 0)); min.add(mk(BOX, T('#3a2410'), 0.05 * r, 0.78 * r, 0.02, 0, 0.36 * r, 0.01));
  g.add(hour, min, mk(SPH, gold, 0.07 * r)); g.userData = { hour, min };
  return g;
}
function arrowMesh(s = 1, col = HUNT[1]) {
  const g = new THREE.Group(), shaft = mk(CYL, T('#8a5a2a'), 0.035 * s, 1.1 * s, 0.035 * s); shaft.rotation.x = PI / 2; g.add(shaft);
  const head = mk(CONE, T('#c8ccd8', { emissive: '#5a6a8a', ei: 0.3 }), 0.09 * s, 0.24 * s, 0.09 * s, 0, 0, 0.62 * s); head.rotation.x = PI / 2; g.add(head);
  for (const r of [0, PI / 2]) { const f = mk(BOX, G(col), 0.005, 0.16 * s, 0.26 * s, 0, 0, -0.46 * s); f.rotation.z = r; g.add(f); }
  return g;
}
function hatMesh() {
  const g = new THREE.Group(), blk = T('#1a1424'), red = T('#d8203a');
  g.add(mk(CYL, blk, 1.1, 0.1, 1.1, 0, 0.05, 0)); g.add(mk(CYL, blk, 0.72, 1.5, 0.72, 0, 0.85, 0)); g.add(mk(CYL, red, 0.74, 0.28, 0.74, 0, 0.3, 0));
  g.add(mk(DISC, G('#3a0a6a'), 0.68, 0.68, 0.68, 0, 1.61, 0)); g.children[3].rotation.x = -PI / 2;
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function trapMesh() {
  const g = new THREE.Group(), steel = T('#8a8e9a'), dark = T('#3a3c44');
  g.add(mk(CYL, dark, 0.55, 0.08, 0.55, 0, 0.04, 0)); g.add(mk(CYL, T('#c8a24a'), 0.18, 0.1, 0.18, 0, 0.09, 0));
  const jaws = [];
  for (const s of [-1, 1]) {
    const j = new THREE.Group(); j.position.y = 0.08; j.rotation.y = s > 0 ? 0 : PI; g.add(j); jaws.push(j);
    const arc = new THREE.Group(); j.add(arc);
    arc.add(mk(TOR, steel, 0.6, 0.6, 1.3)); arc.children[0].rotation.x = PI / 2;
    for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.6, t = mk(CONE, T('#e8eaf0'), 0.06, 0.2, 0.06, Math.sin(a) * 0.55, 0.12, Math.cos(a) * 0.55); g.add(t); t.removeFromParent(); arc.add(t); }
  }
  g.userData.jaws = jaws;
  return g;
}
// a magnet scrap piece: a nut, a gear or a bolt (shared materials)
function scrapMesh(i) {
  const steel = T('#9aa0ac', { emissive: '#3a4a6a', ei: 0.25 });
  if (i % 3 === 0) { const m = mk(TOR, steel, 0.28, 0.28, 0.9); return m; }
  if (i % 3 === 1) { const g = new THREE.Group(); g.add(mk(CYL, steel, 0.3, 0.1, 0.3)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.add(mk(BOX, steel, 0.1, 0.1, 0.1, Math.sin(a) * 0.33, 0, Math.cos(a) * 0.33)); } return g; }
  const g = new THREE.Group(); g.add(mk(CYL, steel, 0.06, 0.6, 0.06)); g.add(mk(CYL, steel, 0.14, 0.08, 0.14, 0, 0.3, 0)); return g;
}
// a red/blue charge mark over a pea (Polarity)
function chargeMesh(plus) {
  const g = new THREE.Group(), col = plus ? '#ff4a4a' : '#4a7aff';
  g.add(mk(SPH, glw(col, '#ffffff', 1.1), 0.32));
  g.add(mk(BOX, gm('#ffffff', 1), 0.34, 0.08, 0.08)); if (plus) g.add(mk(BOX, gm('#ffffff', 1), 0.08, 0.34, 0.08));
  return g;
}

// ---------- small helpers ----------
const alive = e => e && e.st !== 'dead';
const ey = e => (e.y || 0) + 0.85 * (e.scale || 1);   // the middle of a pea's body
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pick = (c, L) => L[(c.R() * L.length) | 0];
// a pop of foam and droplets
function popFx(c, x, y, z, s = 1) {
  c.fx.burst('magic', x, y, z, { cols: WATER, n: 8, scale: 0.7 * s });
  for (let i = 0, n = c.fx.n(7 * s); i < n; i++) { const a = rand(0, TAU), v = rand(2, 4.5) * s; c.fx.spawn({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(0.5, 4), life: rand(0.3, 0.6), s0: rand(0.1, 0.22) * s, s1: 0.02, col: i % 2 ? '#ffffff' : WATER[1], f: PF.bubble, g: 9 }); }
  c.sfx('pop', x, z, 0.6);
}
// a splash of water flying up and out
function splash(c, x, z, r, n = 14) {
  for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), v = rand(2, 6) * r / 3; c.fx.spawn({ x: x + Math.cos(a) * r * 0.3, y: 0.3, z: z + Math.sin(a) * r * 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(5, 10), life: rand(0.5, 0.9), s0: rand(0.2, 0.4), s1: 0.05, col: i % 3 ? WATER[1] : '#ffffff', f: i % 2 ? PF.dot : PF.bubble, g: 18 }); }
}
// little bubbles trailing a projectile
const bubTrail = c => p => { if (Math.random() < 0.35 * c.fx.q) c.fx.spawn({ x: p.x + rand(-0.3, 0.3), y: p.y + rand(-0.2, 0.3), z: p.z + rand(-0.3, 0.3), vy: rand(0.2, 0.9), life: 0.5, s0: 0.1, s1: 0.03, col: WATER[0], f: PF.bubble }); };
// a bubble closes around a pea and floats it for dur seconds, then pops; onPop(e) deals the pop
function trapBubble(c, e, dur, onPop) {
  const r = Math.max(0.95, (e.r || 0.6) * 1.5) * (e.scale || 1), b = bubble(r);
  c.obj(b, dur + 0.15, (dt, k, t) => {
    const w = 1 + 0.07 * Math.sin(t * 8), s = Math.min(1, t / 0.14);
    b.scale.set(s * w, s / w, s * w); b.position.set(e.x, ey(e) + 0.15, e.z); b.rotation.y += dt * 0.8;
    if (t >= dur || (!alive(e) && t > 0.1)) { popFx(c, e.x, ey(e), e.z, 1.1); if (onPop && alive(e)) onPop(e); return false; }
  });
}
// a tentacle: a chain of round segments, laid out every frame by poseTentacle
const TENT_N = 11;
function tentacleMesh() {
  const g = new THREE.Group(), skin = T('#8a3aa8', { emissive: '#2a0a4a', ei: 0.35 }), sucker = T('#ffc0e8'), segs = [];
  for (let i = 0; i < TENT_N; i++) {
    const u = i / (TENT_N - 1), r = lerp(0.7, 0.14, u), s = new THREE.Group();
    s.add(mk(SPH, skin, r, r * 1.3, r)); if (i % 2 === 0 && i < TENT_N - 1) s.add(mk(SPH, sucker, r * 0.36, r * 0.36, r * 0.2, 0, 0, r * 0.88));
    g.add(s); segs.push(s);
  }
  g.traverse(o => { o.castShadow = true; }); g.userData.segs = segs;
  return g;
}
// lays a tentacle out from its base (x, z), leaning toward yaw: bend is how far it curls over (radians, more at the tip)
function poseTentacle(g, x, z, yaw, h, bend, wig, t) {
  const segs = g.userData.segs, n = segs.length, step = h / n, [dx, dz] = dirOf(yaw);
  let f = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), a = bend * Math.pow(u, 1.25) + wig * Math.sin(t * 5 + u * 4) * u;
    f += Math.sin(a) * step; y += Math.cos(a) * step;
    const s = segs[i]; s.position.set(x + dx * f, Math.max(0.15, y - step * 0.4), z + dz * f); s.rotation.set(a, yaw, 0, 'YXZ');
    s.scale.setScalar(h > 0.05 ? 1 : 0.01);
  }
  return [x + dx * f, z + dz * f];
}

export const NEW_ABIL = {}, NEW_EVO = {};

// =================== Bubble Wand (water) ===================
Object.assign(NEW_ABIL, {
  bubble_shot: { name: 'Bubble Shot', slot: 'B', basic: true, elem: 'water', cd: 0, mul: 0.7, desc: 'The casting swing blows a big soap bubble. The first pea it touches is trapped inside and floats helplessly until the bubble pops.',
    run(c) {
      const [x, z] = c.fwd(1.1, c.yaw, c.cx, c.cz); c.sfx('bubbles', x, z, 0.5);
      c.proj({ mesh: bubble(0.42, true), x, z, y: 1.25, speed: 14, range: c.L(10), r: c.A(0.95), mul: 0.7, kb: 0, float: 0.9, home: 2, sparks: false, each: bubTrail(c),
        onHit: e => trapBubble(c, e, 0.9, e2 => c.deal([e2], 0.45, { kb: 3, drop: true, noExtra: true })) });
    } },
  bubble_trap: { name: 'Bubble Trap', slot: 'E', elem: 'water', cd: 5, mul: 0.6, aoe: '5 bubbles · 12 m', type: 'Homing', icon: ['bubbles', 'water'],
    desc: 'Blow five big soap bubbles that drift after the nearest peas. A pea caught in one floats up helplessly for 1.5 seconds, then the bubble pops and slams it into the ground.',
    run(c) {
      c.anim('cast', { dur: 0.5 }); c.lock(0.4, 0.4); c.sfx('bubbles');
      const L = c.nearest(c.cx, c.cz, c.L(12), 5), caught = new Set();
      for (let i = 0; i < 5; i++) c.at(0.14 + i * 0.07, () => {
        const yaw = c.yawNow + (i - 2) * 0.3, [x, z] = c.fwd(1.0, yaw, c.cx, c.cz), tgt = L.length ? L[i % L.length] : null;
        c.proj({ mesh: bubble(0.55, true), x, z, y: 1.3, yaw, speed: 10, range: c.L(12), r: c.A(1.05), mul: 0.6, kb: 0, float: 1.5, home: 3.5, tgt, sparks: false, each: bubTrail(c),
          onHit: e => { if (caught.has(e.id)) return; caught.add(e.id); trapBubble(c, e, 1.5, e2 => c.deal([e2], 1.3, { kb: 2, drop: true, noExtra: true })); } });
      });
    } },
  tidal_wave: { name: 'Tidal Wave', slot: 'R', elem: 'water', cd: 10, mul: 1.6, aoe: '7 m wide · 11 m', type: 'Wave', icon: ['tide', 'water'],
    desc: 'Raise the wand and a huge wave rises behind you. It rolls 11 m forward, sweeps every pea along with it and crashes down at the end.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('splash');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw), W = c.A(7), D = c.L(11), x0 = c.cx - dx * 1.2, z0 = c.cz - dz * 1.2, dur = 1.0, hit = new Set();
      const g = new THREE.Group(), body = mk(HALF, glw(WATER[1], WATER[0], 0.9), W, 1, 1), foam = mk(HALF, gm('#ffffff', 0.35), W, 1, 1);
      g.add(body, foam); g.rotation.y = yaw;
      c.at(0.12, () => c.obj(g, dur + 0.3, (dt, k, t) => {
        const rise = Math.min(1, t / 0.18), fall = t > dur ? Math.max(0, 1 - (t - dur) / 0.3) : 1, d = D * Math.min(1, t / dur), h = 2.4 * rise * (0.4 + 0.6 * fall);
        const x = x0 + dx * d, z = z0 + dz * d;
        g.position.set(x, 0, z); body.scale.set(W, h, 1.4 * rise); foam.scale.set(W * 0.99, h * 0.92, 1.0 * rise); foam.position.z = 0.35; fade(g, fall);
        for (let i = 0, n = c.fx.n(5); i < n; i++) { const s = rand(-0.5, 0.5) * W; c.fx.spawn({ x: x + sx * s + dx * 0.6, y: h * 0.95, z: z + sz * s + dz * 0.6, vx: dx * rand(3, 7), vz: dz * rand(3, 7), vy: rand(1, 4), life: rand(0.3, 0.6), s0: rand(0.15, 0.35), s1: 0.03, col: Math.random() < 0.5 ? '#ffffff' : WATER[1], f: Math.random() < 0.4 ? PF.bubble : PF.dot, g: 9 }); }
        if (t <= dur) {
          const L = c.line(x + sx * W / 2, z + sz * W / 2, x - sx * W / 2, z - sz * W / 2, 2.4).filter(e => !hit.has(e.id));
          if (L.length) { for (const e of L) { hit.add(e.id); c.fx.burst('magic', e.x, 1, e.z, { cols: WATER, n: 6 }); } c.deal(L, 1.6, { kb: 15, up: 3, fromE: e => [e.x - dx, e.z - dz] }); }
        }
      }));
      c.at(0.12 + dur, () => {
        const ex = x0 + dx * D, ez = z0 + dz * D, r = c.A(3.4);
        c.boom(ex, ez, r, { cols: WATER, type: 'magic', shake: 0.5 }); splash(c, ex, ez, r, 18); c.sfx('splash', ex, ez);
        c.deal(c.line(ex + sx * W / 2, ez + sz * W / 2, ex - sx * W / 2, ez - sz * W / 2, 3.6), 0.8, { kb: 6, up: 5, fromE: e => [e.x - dx, e.z - dz] });
      });
    } },
  whale_breach: { name: 'Whale Breach', slot: 'T', elem: 'water', cd: 15, mul: 4.2, aoe: '5.5 m splash', type: 'AOE', icon: ['whale', 'water'],
    desc: 'Open a pool in the ground. A giant whale bursts out of it, flies through the air and belly-flops onto the spot you aim at, crushing every pea within 5.5 m in a huge splash.',
    run(c) {
      const [px, pz] = c.aim(c.L(10), 5), yaw = Math.atan2(px - c.cx, pz - c.cz), [dx, dz] = dirOf(yaw), S = 6, x0 = px - dx * S, z0 = pz - dz * S, R = c.A(5.5), fly = 0.95;
      c.anim('raise', { dur: 0.6 }); c.lock(0.6, 0); c.sfx('charge', null, null, 0.6);
      c.at(0.05, () => { c.fx.decal({ x: x0, z: z0, r: 2.3, dur: 0.5, col: WATER[2] }); c.fx.decal({ x: px, z: pz, r: R, dur: 1.45, col: WATER[1] }); c.ring(x0, z0, 2.6, { cols: WATER, dur: 0.5 }); });
      c.at(0.55, () => {
        c.fx.pillar({ x: x0, z: z0, r: 1.7, h: 6, dur: 0.5, col: WATER[1], rim: WATER[0] }); splash(c, x0, z0, 2.5, 16); c.sfx('splash', x0, z0);
        c.deal(c.circle(x0, z0, c.A(2.6)), 0.9, { kb: 4, up: 10, from: [x0, z0] });
        const wh = whaleMesh(), tail = wh.userData.tail;
        c.obj(wh, fly + 0.55, (dt, k, t) => {
          const u = Math.min(1, t / fly); let y = lerp(-3, 1.0, u) + 26 * u * (1 - u), pitch = Math.atan2(30 - 52 * u, S) * (1 - sm(0.72, 1, u));
          if (t > fly) { y = 1.0 - (t - fly) * 4.5; pitch = 0; }
          wh.position.set(x0 + dx * S * u, y, z0 + dz * S * u); wh.rotation.set(-pitch, yaw, Math.sin(u * PI) * 0.45, 'YXZ');
          tail.rotation.x = Math.sin(t * 14) * 0.45;
          if (t < fly && Math.random() < 0.7 * c.fx.q) c.fx.spawn({ x: wh.position.x + rand(-1, 1), y: y + rand(-0.5, 1), z: wh.position.z + rand(-1, 1), vy: rand(-2, 1), life: rand(0.4, 0.7), s0: rand(0.15, 0.3), s1: 0.04, col: Math.random() < 0.5 ? '#ffffff' : WATER[1], f: PF.dot, g: 12 });
        });
      });
      c.at(0.55 + fly, () => {
        c.boom(px, pz, R, { cols: WATER, type: 'magic', shake: 0.9 }); c.ring(px, pz, R * 1.3, { cols: WATER, dur: 0.8 }); splash(c, px, pz, R, 26);
        c.stop(0.08); c.sfx('splash', px, pz); c.sfx('slam', px, pz, 0.8); c.flash(WATER[1], 0.18);
        c.deal(c.circle(px, pz, R), 4.2, { kb: 12, up: 6, heavy: true, from: [px, pz] });
        c.zone({ x: px, z: pz, r: c.A(4.2), dur: 2, every: 0.5, mul: 0.25, elem: 'water', slow: [0.5, 1], cols: WATER });
      });
    } }
});
Object.assign(NEW_EVO, {
  bubble_trap: { name: 'Hydro Cannon', icon: ['hydro'], mul: 0.42, aoe: '10 m jet · 1.8 s + 3 m splash', type: 'Beam',
    desc: 'Point the wand and blast a thick jet of water for 1.8 seconds. It follows where you face, hits every pea in it again and again, shoves them away and ends in a big splash.',
    run(c) {
      c.anim('cast', { dur: 0.5 }); c.lock(1.95, 0.25); c.sfx('splash');
      const dur = 1.8, W = c.A(1.5), g = new THREE.Group(), outer = mk(BEAM, glw(WATER[1], WATER[0], 0.95), 1, 1, 1), core = mk(BEAM, gm('#ffffff', 0.75), 1, 1, 1);
      g.add(outer, core); let acc = 0.2, snd = 0, ex = c.cx, ez = c.cz;
      c.at(0.15, () => c.obj(g, dur, (dt, k, t) => {
        const yaw = c.yawNow, [dx, dz] = dirOf(yaw), x0 = c.cx + dx * 0.9, z0 = c.cz + dz * 0.9;
        [ex, ez] = c.reach(x0 + dx * c.L(10), z0 + dz * c.L(10), x0, z0);
        const len = Math.max(0.5, Math.hypot(ex - x0, ez - z0)), e = env(t, dur, 0.1, 0.2), w = W * 0.5 * (0.85 + 0.15 * Math.sin(t * 40)) * e;
        g.position.set(x0, 1.1, z0); g.rotation.y = yaw; outer.scale.set(w, w, len); core.scale.set(w * 0.42, w * 0.42, len); fade(g, e);
        for (let i = 0, n = c.fx.n(4); i < n; i++) { const a = rand(0, TAU), v = rand(2, 5); c.fx.spawn({ x: ex, y: 1.1, z: ez, vx: Math.cos(a) * v - dx * 2, vz: Math.sin(a) * v - dz * 2, vy: rand(1, 5), life: rand(0.3, 0.6), s0: rand(0.15, 0.3), s1: 0.03, col: i % 2 ? '#ffffff' : WATER[1], f: i % 3 ? PF.dot : PF.bubble, g: 12 }); }
        if (Math.random() < 0.5 * c.fx.q) { const f = rand(0, len); c.fx.spawn({ x: x0 + dx * f, y: 1.1 + rand(-0.3, 0.3), z: z0 + dz * f, vx: dx * 8, vz: dz * 8, vy: rand(0, 1), life: 0.3, s0: 0.25, s1: 0.05, col: '#ffffff', f: PF.dot }); }
        acc += dt; if (acc >= 0.2) { acc = 0; const L = c.line(x0, z0, ex, ez, W); if (L.length) c.deal(L, 0.42, { kb: 5, from: [c.cx, c.cz], slow: [0.4, 0.6], noExtra: k > 0.5 }); }
        snd -= dt; if (snd <= 0) { snd = 0.3; c.sfx('splash', ex, ez, 0.3); }
      }));
      c.at(0.15 + dur, () => { const r = c.A(3); c.boom(ex, ez, r, { cols: WATER, type: 'magic', shake: 0.35 }); splash(c, ex, ez, r, 16); c.deal(c.circle(ex, ez, r), 1.2, { kb: 8, up: 3, from: [ex, ez] }); c.sfx('splash', ex, ez); });
    } },
  tidal_wave: { name: 'Maelstrom', icon: ['vortex'], mul: 0.42, aoe: '4.6 m whirlpool · 3 s + waterspout', type: 'Pull',
    desc: 'Open a roaring whirlpool where you aim. For 3 seconds it drags every pea around and into the middle, then a waterspout shoots up and throws them all high into the air.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3), R = c.A(4.6), dur = 3;
      c.anim('raise', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('vortex', px, pz);
      const g = new THREE.Group(), rings = [], disc = mk(DISC, glw(WATER[2], WATER[1], 0.55), 1);
      disc.rotation.x = -PI / 2; g.add(disc);
      for (let i = 0; i < 5; i++) { const r = mk(TOR, gm(i % 2 ? '#ffffff' : WATER[1], 0.8), 1); r.rotation.x = PI / 2; g.add(r); rings.push(r); }
      let acc = 0.25;
      c.at(0.1, () => c.obj(g, dur + 0.35, (dt, k, t) => {
        const e = env(t, dur + 0.35, 0.3, 0.3); g.position.set(px, 0.1, pz); g.rotation.y = -t * 2.5; fade(g, e); disc.scale.setScalar(R * Math.max(0.01, e));
        rings.forEach((r, i) => { const f = (t * 0.6 + i / 5) % 1, rr = Math.max(0.01, R * (1 - f) * e); r.scale.setScalar(rr); r.position.y = -0.25 * f; });
        for (let i = 0, n = c.fx.n(4); i < n; i++) { const a = rand(0, TAU), rr = rand(0.4, 1) * R, x = px + Math.sin(a) * rr, z = pz + Math.cos(a) * rr, tx = Math.cos(a), tz = -Math.sin(a); c.fx.spawn({ x, y: rand(0.1, 0.6), z, vx: tx * 6 - (x - px) * 1.2, vz: tz * 6 - (z - pz) * 1.2, vy: rand(0, 1.2), life: rand(0.4, 0.7), s0: rand(0.15, 0.3), s1: 0.03, col: i % 2 ? '#ffffff' : WATER[1], f: i % 3 ? PF.dot : PF.bubble, drag: 0.4 }); }
        acc += dt;
        if (t < dur && acc >= 0.25) {
          acc = 0; const L = c.circle(px, pz, R);
          if (L.length) c.deal(L, 0.42, { kb: -5, slow: [0.5, 0.5], noExtra: true, fromE: e => { const a = Math.atan2(e.x - px, e.z - pz) + 0.9, d = Math.hypot(e.x - px, e.z - pz) * 0.45; return [px + Math.sin(a) * d, pz + Math.cos(a) * d]; } });
        }
      }));
      c.every(0.4, 0.75, 4, () => c.sfx('splash', px, pz, 0.4));
      c.at(0.1 + dur, () => {
        c.fx.pillar({ x: px, z: pz, r: c.A(2.2), h: 13, dur: 0.8, col: WATER[1], rim: WATER[0] }); c.fx.pillar({ x: px, z: pz, r: c.A(1.2), h: 15, dur: 0.6, col: '#ffffff', rim: WATER[0] });
        splash(c, px, pz, R, 30); c.boom(px, pz, R * 0.85, { cols: WATER, type: 'magic', shake: 0.6 }); c.sfx('splash', px, pz); c.sfx('explode', px, pz, 0.5);
        c.deal(c.circle(px, pz, R * 0.9), 2.4, { kb: 3, float: 1.3, from: [px, pz] });
      });
    } },
  whale_breach: { name: 'Kraken', icon: ['kraken'], mul: 1.6, aoe: '4 tentacles · 3 slams + 3.6 m squeeze', type: 'Summon',
    desc: 'Four giant kraken tentacles burst out of the ground around the spot you aim at. Each one slams down on the nearest pea three times, then they all wrap around the middle and squeeze.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3.5), Rb = c.A(3.4), H = c.A(5.2), t0 = 0.45, cyc = 0.7, sq = t0 + 0.36 + 3 * cyc + 0.15, end = sq + 0.75;
      c.anim('raise', { dur: 0.55 }); c.lock(0.5, 0); c.sfx('charge', null, null, 0.6);
      c.at(0.05, () => { c.fx.decal({ x: px, z: pz, r: Rb + 1.4, dur: end - 0.2, col: '#3a1a6a', a: 0.8 }); c.ring(px, pz, Rb + 1.2, { cols: WATER, dur: 0.6 }); });
      const tents = [];
      for (let i = 0; i < 4; i++) {
        const a = c.yaw + PI / 4 + i * PI / 2, bx = px + Math.sin(a) * Rb, bz = pz + Math.cos(a) * Rb, toC = a + PI, st = t0 + i * 0.12, tn = { bx, bz, yaw: toC, aim: toC };
        tents.push(tn);
        const m = tentacleMesh();
        c.at(st - 0.05, () => { splash(c, bx, bz, 1.6, 10); c.burst('debris', bx, 0.2, bz, { n: 4 }); c.sfx('splash', bx, bz, 0.5); });
        c.at(st, () => c.obj(m, end - st + 0.05, (dt, k, t) => {
          const TT = st + t, up = sm(0, 0.3, t) * (1 - sm(end - st - 0.4, end - st, t)), f = TT - st - 0.3; let bend = 0.15, wig = 0.25;
          if (TT < sq && f > 0) { const g = f % cyc; bend = g < 0.3 ? lerp(0.2, -0.5, sm(0, 0.3, g)) : g < 0.42 ? lerp(-0.5, 1.95, (g - 0.3) / 0.12) : g < 0.57 ? 1.95 : lerp(1.95, 0.2, sm(0.57, cyc, g)); wig = g > 0.3 && g < 0.57 ? 0.05 : 0.25; }
          else if (TT >= sq) { const g = TT - sq; tn.aim = toC; bend = g < 0.25 ? lerp(0.2, -0.3, sm(0, 0.25, g)) : lerp(-0.3, 1.25, sm(0.25, 0.37, g)); wig = 0.1; }
          tn.yaw += clamp(wrapAngle(tn.aim - tn.yaw), -8 * dt, 8 * dt);
          poseTentacle(m, bx, bz, tn.yaw, H * Math.max(0.02, up), bend, wig, TT);
        }));
        for (let s = 0; s < 3; s++) {
          c.at(st + 0.3 + s * cyc, () => { const e = c.nearest(bx, bz, H * 1.15, 1)[0]; tn.aim = e ? Math.atan2(e.x - bx, e.z - bz) : toC; });
          c.at(st + 0.3 + s * cyc + 0.42, () => {
            const [dx, dz] = dirOf(tn.yaw), ex = bx + dx * H * 0.9, ez = bz + dz * H * 0.9;
            c.deal(c.line(bx, bz, ex, ez, c.A(1.7)), 1.6, { kb: 5, up: 2, from: [bx, bz] });
            c.boom(ex, ez, c.A(1.6), { cols: WATER, type: 'magic', dome: false, shake: 0.3 }); splash(c, ex, ez, 1.6, 10); c.sfx('slam', ex, ez, 0.5);
          });
        }
      }
      c.at(sq + 0.37, () => {
        const r = c.A(3.6);
        c.deal(c.circle(px, pz, r), 3.2, { kb: 4, up: 4, stun: 1.5, heavy: true, from: [px, pz] });
        c.boom(px, pz, r, { cols: ['#ffffff', '#c86aff', '#3a1a8a'], type: 'magic', shake: 0.8 }); splash(c, px, pz, r, 24); c.stop(0.07); c.sfx('slam', px, pz); c.sfx('splash', px, pz);
      });
    } }
});

// =================== Joker's Deck (cards and tricks) ===================
const RANKS = ['A', 'K', 'Q', 'J', '10', '9', '7'], CONF = ['#ff4a6a', '#ffd23f', '#4ad8ff', '#7aff6a', '#c86aff', '#ffffff'];
function confetti(c, x, z, n = 30, h = 1, v0 = 1) {
  for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), v = rand(2, 7) * v0; c.fx.spawn({ x, y: h, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(4, 9), life: rand(0.8, 1.4), s0: rand(0.14, 0.24), s1: 0.12, col: CONF[i % CONF.length], f: PF.petal, g: 9, drag: 1.2, vr: rand(-8, 8), add: false }); }
}
function rabbitMesh() {
  const g = new THREE.Group(), fur = T('#ffffff'), pink = T('#ffb0c8'), eye = G('#1a1024');
  g.add(mk(SPH, fur, 0.32, 0.3, 0.4, 0, 0.32, 0), mk(SPH, fur, 0.22, 0.22, 0.22, 0, 0.58, 0.3), mk(SPH, fur, 0.1, 0.1, 0.1, 0, 0.34, -0.4));
  for (const s of [-1, 1]) {
    const ear = mk(SPH, fur, 0.07, 0.26, 0.05, s * 0.09, 0.9, 0.26), inner = mk(SPH, pink, 0.04, 0.18, 0.03, s * 0.09, 0.9, 0.29);
    ear.rotation.z = inner.rotation.z = s * -0.2; g.add(ear, inner, mk(SPH, eye, 0.035, 0.035, 0.035, s * 0.09, 0.63, 0.5));
  }
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function doveMesh() {
  const g = new THREE.Group(), w = T('#ffffff'), wing = T('#ffffff', { double: true }), beak = mk(CONE, T('#ffb43a'), 0.04, 0.12, 0.04, 0, 0.12, 0.46);
  beak.rotation.x = PI / 2; g.add(mk(SPH, w, 0.2, 0.18, 0.38), mk(SPH, w, 0.13, 0.13, 0.13, 0, 0.12, 0.3), beak, mk(SPH, w, 0.16, 0.04, 0.22, 0, 0.02, -0.42));
  const L = mk(WING, wing, 0.75, 1, 0.75), R = mk(WING, wing, -0.75, 1, 0.75); g.add(L, R); g.userData.wings = [L, R];
  return g;
}
const flap = (m, t, k = 0.7) => { const [L, R] = m.userData.wings; L.rotation.z = Math.sin(t * 30) * k; R.rotation.z = -L.rotation.z; };
function rabbit(c, hx, hz, R) {
  const e = c.nearest(hx, hz, R, 1)[0], tx = e ? e.x : hx + rand(-2, 2), tz = e ? e.z : hz + rand(-2, 2), m = rabbitMesh(), yaw = Math.atan2(tx - hx, tz - hz);
  c.fx.burst('magic', hx, 1.2, hz, { cols: CARD, n: 6 }); c.sfx('pop', hx, hz, 0.4);
  c.obj(m, 0.52, (dt, k, t) => { const u = Math.min(1, t / 0.5), x = lerp(hx, e && alive(e) ? e.x : tx, u), z = lerp(hz, e && alive(e) ? e.z : tz, u); m.position.set(x, Math.abs(Math.sin(u * PI * 2)) * 1.3 + (1 - u) * 0.9, z); m.rotation.set(Math.sin(u * PI * 4) * 0.3, yaw, 0); });
  c.at(c.T + 0.5, () => { const x = e && alive(e) ? e.x : tx, z = e && alive(e) ? e.z : tz; c.deal(c.circle(x, z, c.A(1.4)), 0.8, { kb: 4, up: 2, from: [x, z] }); c.fx.burst('smoke', x, 0.5, z, { n: 6 }); c.fx.burst('hit', x, 0.8, z, { cols: CARD }); c.sfx('poof', x, z, 0.4); });
}
function dove(c, hx, hz, R) {
  const e = c.nearest(hx, hz, R, 1)[0], yaw = e ? Math.atan2(e.x - hx, e.z - hz) : rand(0, TAU), m = doveMesh();
  c.fx.burst('magic', hx, 1.5, hz, { cols: ['#ffffff', '#ffffff', '#c8d8ff'], n: 6 }); c.sfx('whoosh', hx, hz, 0.3);
  c.proj({ mesh: m, x: hx, z: hz, y: 1.6, yaw, speed: 13, range: R + 2, r: c.A(0.9), mul: 0.7, kb: 3, home: 6, tgt: e, sparks: false, cols: ['#ffffff', '#ffffff', '#c8d8ff'], each: p => flap(m, p.t) });
}
function hatCards(c, hx, hz, R) {
  const e = c.nearest(hx, hz, R, 1)[0], yaw = e ? Math.atan2(e.x - hx, e.z - hz) : rand(0, TAU); c.sfx('card', hx, hz, 0.5);
  for (let i = -1; i <= 1; i++) c.proj({ mesh: cardMesh(SUITS[(i + 1) % 4], RANKS[i + 3], 1.0), x: hx, z: hz, y: 1.5, yaw: yaw + i * 0.25, speed: 20, range: R, r: c.A(0.8), mul: 0.4, kb: 2, pierce: 2, spin: 3, cols: CARD });
}
function soldierMesh(suit, rank) {
  const g = new THREE.Group(), card = cardMesh(suit, rank, 3.1), blk = T('#1a1424'), gold = T('#ffd23f', { emissive: '#ff9a1a', ei: 0.4 }), steel = T('#dfe6f2', { emissive: '#6a7a9a', ei: 0.3 });
  card.position.y = 1.75; card.rotation.y = PI; g.add(card);
  for (const s of [-1, 1]) g.add(mk(CYL, blk, 0.07, 0.5, 0.07, s * 0.35, 0.25, 0), mk(SPH, blk, 0.13, 0.08, 0.2, s * 0.35, 0.04, 0.06), mk(BOX, blk, 0.4, 0.07, 0.07, s * 1.1, 1.6, 0.1));
  g.add(mk(GEM, gold, 0.28, 0.2, 0.28, 0, 3.25, 0));
  const spear = new THREE.Group(), shaft = mk(CYL, T('#8a5a2a'), 0.05, 2.8, 0.05), head = mk(CONE, steel, 0.16, 0.45, 0.16, 0, 0, 1.55);
  shaft.rotation.x = head.rotation.x = PI / 2; spear.add(shaft, head); spear.position.set(1.3, 1.6, 0.3); g.add(spear);
  g.traverse(o => { o.castShadow = true; }); g.userData.spear = spear;
  return g;
}
function swordMesh(L) {
  const g = new THREE.Group(), steel = T('#e8eef8', { emissive: '#8aa0c8', ei: 0.35 }), gold = T('#ffd23f', { emissive: '#ff9a1a', ei: 0.4 }), grip = mk(CYL, T('#5a1a3a'), 0.06, 0.5, 0.06, 0, 0, -L / 2 - 0.3);
  grip.rotation.x = PI / 2; g.add(mk(BOX, steel, 0.18, 0.04, L, 0, 0, 0.05), mk(BOX, gold, 0.65, 0.1, 0.1, 0, 0, -L / 2), grip, mk(SPH, gold, 0.1, 0.1, 0.1, 0, 0, -L / 2 - 0.58));
  return g;
}
// what each suit does when Pick a Card throws it (px, pz: where you aim)
const SUIT_FX = {
  hearts(c, px, pz) {
    const yaw = Math.atan2(px - c.cx, pz - c.cz); let healed = 0;
    c.proj({ mesh: cardMesh('hearts', 'A', 1.6), yaw, speed: 22, range: c.L(11), r: c.A(1.2), mul: 1.7, elem: 'bleed', kb: 4, pierce: true, spin: 3, y: 1.2, cols: C.bleed,
      onHit: e => { if (healed < 4) { healed++; c.heal(0.03); } c.fx.burst('heal', e.x, 1.4, e.z, { n: 3 }); } });
  },
  diamonds(c, px, pz) {
    const yaw = Math.atan2(px - c.cx, pz - c.cz), d = Math.hypot(px - c.cx, pz - c.cz);
    c.proj({ mesh: cardMesh('diamonds', 'A', 1.6), yaw, speed: 20, range: Math.max(2, d), r: c.A(0.9), mul: 0.4, kb: 2, spin: 3, y: 1.2, cols: C.blast,
      onEnd: p => { const r = c.A(3.2); c.boom(p.x, p.z, r, { cols: C.blast }); c.deal(c.circle(p.x, p.z, r), 2.0, { elem: 'blast', kb: 8, up: 3, from: [p.x, p.z] }); c.fx.burst('magic', p.x, 1, p.z, { cols: ['#ffffff', '#8ae8ff', '#ff4a6a'], n: 14 }); c.sfx('explode', p.x, p.z, 0.7); } });
  },
  clubs(c, px, pz) {
    const m = cardMesh('clubs', 'A', 1.8), x0 = c.cx, z0 = c.cz, yaw = Math.atan2(px - x0, pz - z0);
    c.obj(m, 3.4, (dt, k, t) => { const u = Math.min(1, t / 0.3); m.position.set(lerp(x0, px, u), lerp(1.3, 0.55, u) + Math.sin(u * PI) * 1.5, lerp(z0, pz, u)); m.rotation.set(u < 1 ? t * 20 : -0.5, yaw, 0, 'YXZ'); if (t > 3.1) m.scale.setScalar(Math.max(0.01, 1.8 * (1 - (t - 3.1) / 0.3))); });
    c.at(c.T + 0.3, () => { c.fx.burst('poison', px, 0.5, pz, { n: 14 }); c.sfx('splat', px, pz, 0.6); c.zone({ x: px, z: pz, r: c.A(3.4), dur: 2.8, every: 0.4, mul: 0.45, elem: 'poison', kind: 'poison', cols: C.poison }); });
  },
  spades(c, px, pz) {
    const yaw = Math.atan2(px - c.cx, pz - c.cz), [dx, dz] = dirOf(yaw), x0 = c.cx, z0 = c.cz, [ex, ez] = c.reach(x0 + dx * c.L(12), z0 + dz * c.L(12), x0, z0), m = cardMesh('spades', 'A', 1.8);
    c.obj(m, 0.3, (dt, k, t) => { const u = Math.min(1, t / 0.28); m.position.set(lerp(x0, ex, u), 1.2, lerp(z0, ez, u)); m.rotation.set(PI / 2, t * 30, 0); });
    c.at(c.T + 0.1, () => {
      c.streak(x0, z0, ex, ez, { w: 2.4, dur: 0.5, cols: C.void, a: 1.8, y: 1.0 }); c.sfx('rift', ex, ez, 0.7);
      c.deal(c.line(x0, z0, ex, ez, c.A(2.2)), 2.3, { elem: 'void', kb: 6, from: [x0, z0] });
      for (let i = 0, n = c.fx.n(16); i < n; i++) { const f = Math.random(); c.fx.spawn({ x: lerp(x0, ex, f), y: rand(0.4, 1.6), z: lerp(z0, ez, f), vy: rand(0.5, 2), life: rand(0.4, 0.8), s0: rand(0.2, 0.35), s1: 0.03, col: i % 2 ? C.void[1] : '#2a0a4a', f: PF.soul, add: i % 2 === 0 }); }
    });
  }
};
Object.assign(NEW_ABIL, {
  card_throw: { name: 'Card Throw', slot: 'B', basic: true, elem: 'normal', cd: 0, mul: 0.5, desc: 'The crossing cut flings three razor cards forward in a fan. Each one cuts through two peas.',
    run(c) {
      c.sfx('card', c.cx, c.cz, 0.7); const [x, z] = c.fwd(0.8, c.yaw, c.cx, c.cz);
      for (let i = -1; i <= 1; i++) c.proj({ mesh: cardMesh(SUITS[(c.R() * 4) | 0], RANKS[(c.R() * RANKS.length) | 0], 1.15), x, z, y: 1.15, yaw: c.yaw + i * 0.17, speed: 25, range: c.L(9), r: c.A(0.8), mul: 0.5, kb: 2, pierce: 2, spin: 3.5, cols: CARD });
    } },
  pick_a_card: { name: 'Pick a Card', slot: 'E', elem: 'normal', cd: 5, mul: 1.8, aoe: 'A random card · 11 m', type: 'Random', icon: ['card', 'normal'],
    desc: 'Draw a random card and throw it. Hearts cut an 11 m line and heal you, Diamonds explode, Clubs leave a cloud of poison and Spades slice everything in a void cut. Sometimes you draw the Joker and get all four at once.',
    run(c) {
      const roll = c.R(), joker = roll < 0.07, suit = joker ? null : SUITS[Math.min(3, ((roll - 0.07) / 0.93 * 4) | 0)], cam = c.fx.camera;
      c.anim('raise', { dur: 0.45 }); c.lock(0.6, 0.3); c.sfx('trick');
      const card = cardMesh(joker ? 'hearts' : suit, joker ? '★' : 'A', 2.2);
      c.obj(card, 0.62, (dt, k, t) => {
        card.position.set(c.cx, 3.0 + Math.min(1, t / 0.15) * 0.4, c.cz); card.quaternion.copy(cam.quaternion); card.rotateY(Math.pow(1 - Math.min(1, t / 0.4), 2) * 4 * PI);
        card.scale.setScalar(2.2 * Math.max(0.01, Math.min(1, t / 0.12) * (t > 0.5 ? 1 - (t - 0.5) / 0.12 : 1)));
      });
      c.at(0.42, () => { c.sfx('card'); c.fx.burst('magic', c.cx, 3.3, c.cz, { cols: joker ? CARD : (suit === 'hearts' || suit === 'diamonds' ? CARD : ['#ffffff', '#c8c8d8', '#1a1024']), n: joker ? 24 : 10 }); if (joker) { confetti(c, c.cx, c.cz, 30, 3.3); c.flash('#ffd23f', 0.15); } });
      c.at(0.5, () => c.anim('throw', { dur: 0.35 }));
      c.at(0.58, () => { const [px, pz] = c.aim(c.L(10), 3); for (const s of joker ? SUITS : [suit]) SUIT_FX[s](c, px, pz); });
    } },
  magic_hat: { name: 'Magic Hat', slot: 'R', elem: 'normal', cd: 10, mul: 0.8, aoe: 'Hat · 3.6 s · 6.5 m', type: 'Summon', icon: ['hat', 'normal'],
    desc: 'Throw your top hat where you aim. For 3.6 seconds rabbits, doves and cards pop out of it and attack the nearest peas, then it bursts in a cloud of confetti.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), dur = 3.6, R = c.A(6.5), x0 = c.cx, z0 = c.cz, picks = Array.from({ length: 10 }, () => c.R());
      c.anim('throw', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('throw');
      const hat = hatMesh();
      c.obj(hat, dur + 0.75, (dt, k, t) => {
        const f = Math.min(1, t / 0.4), s = t > dur + 0.4 ? Math.max(0.01, 1 - (t - dur - 0.4) / 0.3) : 1;
        hat.position.set(lerp(x0, px, f), 8.8 * f * (1 - f), lerp(z0, pz, f)); hat.rotation.set(0, t < 0.4 ? t * 18 : Math.sin(t * 3) * 0.25, t > 0.4 ? Math.sin(t * 7) * 0.08 : 0); hat.scale.setScalar(s);
        if (t > 0.4 && Math.random() < 0.3 * c.fx.q) c.fx.spawn({ x: px + rand(-0.4, 0.4), y: 1.7, z: pz + rand(-0.4, 0.4), vy: rand(1, 2.5), life: 0.6, s0: 0.2, s1: 0.02, col: Math.random() < 0.5 ? '#ffd23f' : '#c86aff', f: PF.star, vr: 3 });
      });
      c.at(0.4, () => { c.fx.burst('smoke', px, 0.3, pz, { n: 8 }); c.sfx('thud', px, pz, 0.5); });
      picks.forEach((r, i) => c.at(0.6 + i * 0.32, () => { if (r < 0.4) rabbit(c, px, pz, R); else if (r < 0.75) dove(c, px, pz, R); else hatCards(c, px, pz, R); }));
      c.at(0.4 + dur, () => {
        const r = c.A(3.6); c.boom(px, pz, r, { cols: CARD, type: 'magic', shake: 0.5 }); confetti(c, px, pz, 50, 1.5); c.sfx('trick', px, pz); c.sfx('explode', px, pz, 0.5);
        c.deal(c.circle(px, pz, r), 1.2, { kb: 7, up: 4, from: [px, pz] });
      });
    } },
  house_of_cards: { name: 'House of Cards', slot: 'T', elem: 'normal', cd: 15, mul: 3.0, aoe: '12 cards + 5 m collapse', type: 'AOE', icon: ['house', 'normal'],
    desc: 'Throw twelve giant cards that land on top of each other in a tall house of cards where you aim, hitting the peas under them. Then the whole house collapses in an explosion of cards that knocks out every pea within 5 m.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 4), a = c.yaw + PI, ca = Math.cos(a), sa = Math.sin(a), R = c.A(5), s = 2.3, h = 0.88 * s, th = 0.36, Hh = h * Math.cos(th), off = h / 2 * Math.sin(th);
      c.anim('cross', { dur: 0.5 }); c.lock(0.7, 0.3); c.sfx('trick');
      const house = new THREE.Group(), slots = [];
      [[-1.6, 0, 1.6], [-0.8, 0.8], [0]].forEach((row, lv) => row.forEach(xo => { for (const sd of [-1, 1]) slots.push([xo + sd * off, lv * Hh + Hh / 2, sd * th]); }));
      const wx = lx => px + lx * ca, wz = lx => pz - lx * sa;   // a point of the house in the world (local z = 0)
      const dx = c.cx - px, dz = c.cz - pz, lx0 = dx * ca - dz * sa, lz0 = dx * sa + dz * ca, tc = 0.15 + 12 * 0.09 + 0.32 + 0.4;
      const cards = slots.map((sl, i) => { const m = cardMesh(SUITS[i % 4], RANKS[i % RANKS.length], s); m.visible = false; house.add(m); return { m, sl, t0: 0.15 + i * 0.09, v: null }; });
      house.position.set(px, 0, pz); house.rotation.y = a;
      c.obj(house, tc + 1.4, (dt, k, t) => {
        for (const cd of cards) {
          const f = (t - cd.t0) / 0.32, m = cd.m; if (f < 0) { m.visible = false; continue; } m.visible = true;
          if (t < tc) { const u = Math.min(1, f), [x1, y1, rz] = cd.sl; m.position.set(lerp(lx0, x1, u), lerp(1.3, y1, u) + Math.sin(u * PI) * 2.5, lerp(lz0, 0, u)); m.rotation.set(0, (1 - u) * 6, lerp(0, rz, u)); continue; }
          if (!cd.v) cd.v = [cd.sl[0] * 1.6 + rand(-1.5, 1.5), rand(2, 6), rand(-3.5, 3.5), rand(-6, 6), rand(-6, 6)];
          const v = cd.v; v[1] -= 20 * dt; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt;
          if (m.position.y > 0.1) { m.rotation.x += v[3] * dt; m.rotation.z += v[4] * dt; } else { m.position.y = 0.06; v[0] *= 0.8; v[2] *= 0.8; v[1] = 0; m.rotation.x = -PI / 2; m.rotation.z *= 0.9; }
          if (t > tc + 1.0) m.scale.setScalar(s * Math.max(0.01, 1 - (t - tc - 1.0) / 0.4));
        }
      });
      cards.forEach(cd => c.at(cd.t0 + 0.32, () => { const x = wx(cd.sl[0]), z = wz(cd.sl[0]); c.deal(c.circle(x, z, c.A(1.3)), 0.3, { kb: 2, noExtra: true, from: [x, z] }); c.fx.burst('dust', x, 0.2, z, { n: 3 }); c.sfx('card', x, z, 0.35); }));
      c.at(tc - 0.25, () => { c.shake(0.2); c.sfx('trick', px, pz, 0.6); });
      c.at(tc + 0.3, () => {
        c.boom(px, pz, R, { cols: CARD, type: 'magic', shake: 0.8 }); confetti(c, px, pz, 40, 2); c.stop(0.06); c.sfx('slam', px, pz); c.sfx('explode', px, pz, 0.6);
        c.deal(c.circle(px, pz, R), 3.0, { kb: 8, up: 3, stun: 1.2, heavy: true, from: [px, pz] });
      });
    } }
});
Object.assign(NEW_EVO, {
  pick_a_card: { name: 'Royal Guard', icon: ['guards'], mul: 0.85, aoe: '4 card soldiers · 3 stabs · 8 m march', type: 'Summon',
    desc: 'Four giant card soldiers (King, Queen, Jack and Ace) jump out of your deck, march 8 m forward side by side and stab every pea in front of them three times, then fall flat on the peas.',
    run(c) {
      c.anim('raise', { dur: 0.45 }); c.lock(0.45, 0.3); c.sfx('trick');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw), x0 = c.cx + dx * 1.4, z0 = c.cz + dz * 1.4, sp = c.A(1.75), D = c.L(8), dur = 1.5, ranks = ['K', 'Q', 'J', 'A'], suits = ['spades', 'hearts', 'clubs', 'diamonds'];
      const pos = (i, t) => { const d = D * clamp((t - 0.25) / dur, 0, 1), off = (i - 1.5) * sp; return [x0 + sx * off + dx * d, z0 + sz * off + dz * d]; };
      const stabT = [0.55, 0.97, 1.39];
      for (let i = 0; i < 4; i++) {
        const g = soldierMesh(suits[i], ranks[i]), spear = g.userData.spear;
        c.at(i * 0.05, () => { const [bx, bz] = pos(i, 0); c.burst('magic', bx, 1.5, bz, { cols: CARD, n: 8 }); c.sfx('pop', bx, bz, 0.3); });
        c.obj(g, dur + 1.05, (dt, k, t) => {
          const [x, z] = pos(i, t), pop = Math.min(1, t / 0.2), fall = sm(0.25 + dur, 0.5 + dur, t), walking = t > 0.25 && t < 0.25 + dur;
          g.position.set(x, walking ? Math.abs(Math.sin(t * 12 + i)) * 0.25 : 0, z); g.rotation.set(fall * PI / 2, yaw, walking ? Math.sin(t * 12 + i) * 0.06 : 0, 'YXZ');
          g.scale.setScalar(Math.max(0.01, pop * (t > dur + 0.75 ? 1 - (t - dur - 0.75) / 0.3 : 1)));
          let st = 0; for (const s of stabT) { const q = t - s + 0.12; if (q > 0 && q < 0.3) st = Math.max(st, Math.sin(q / 0.3 * PI)); } spear.position.z = 0.3 + st * 1.3;
        });
      }
      stabT.forEach(s => c.at(s, () => {
        for (let i = 0; i < 4; i++) { const [x, z] = pos(i, s), ex = x + dx * c.A(2.8), ez = z + dz * c.A(2.8); c.deal(c.line(x, z, ex, ez, c.A(1.4)), 0.85, { kb: 4, from: [x, z] }); c.streak(x + sx * 1.3, z + sz * 1.3, ex + sx * 1.3, ez + sz * 1.3, { w: 0.6, dur: 0.2, cols: CARD, y: 1.6 }); }
        c.sfx('stab'); c.sfx('slash', null, null, 0.5);
      }));
      c.at(0.5 + dur, () => {
        const d = D + 1.4, ax = x0 + dx * d, az = z0 + dz * d, w = 2 * sp + 1.2;
        c.deal(c.line(ax + sx * w, az + sz * w, ax - sx * w, az - sz * w, 3.0), 1.4, { kb: 6, up: 2, stun: 0.8, fromE: e => [e.x - dx, e.z - dz] });
        for (let i = 0; i < 4; i++) { const [x, z] = pos(i, 9); c.fx.burst('dust', x + dx * 1.4, 0.2, z + dz * 1.4, { n: 6 }); }
        c.shake(0.45); c.sfx('slam', ax, az, 0.8); confetti(c, ax, az, 24, 0.6);
      });
    } },
  magic_hat: { name: 'Sword Box', icon: ['swordbox'], mul: 0.55, aoe: '2.8 m box · 8 swords + burst', type: 'Trap',
    desc: 'A magician\'s box drops over the peas where you aim and locks them inside. Eight giant swords stab through the box one after another, then it bursts open in a cloud of doves and confetti.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), B = c.A(2.8), yaw = c.yaw, L = 2 * B + 1.8, tb = 2.45;
      c.anim('raise', { dur: 0.5 }); c.lock(0.5, 0.3); c.sfx('trick');
      const box = new THREE.Group(), wallM = T('#4a1a6a', { emissive: '#1a0430', ei: 0.4 }), gold = T('#ffd23f', { emissive: '#ff9a1a', ei: 0.45 }), walls = [];
      for (let i = 0; i < 4; i++) { const w = new THREE.Group(), a = i * PI / 2; w.rotation.y = a; w.add(mk(BOX, wallM, 2 * B, 2.3, 0.14, 0, 1.15, B), mk(BOX, gold, 2 * B + 0.1, 0.12, 0.2, 0, 2.3, B), mk(BOX, gold, 2 * B + 0.1, 0.12, 0.2, 0, 0.06, B), mk(GEM, gold, 0.35, 0.35, 0.08, 0, 1.2, B + 0.09)); box.add(w); walls.push(w); }
      box.traverse(o => { o.castShadow = true; });
      c.obj(box, tb + 0.9, (dt, k, t) => {
        box.position.set(px, Math.max(0, 9 * (1 - t / 0.3)), pz); box.rotation.y = yaw;
        if (t > tb) { const u = t - tb; walls.forEach((w, i) => { w.position.set(0, 0, 0); w.children.forEach(m => { m.position.z = B + u * 9; }); w.children[0].rotation.x = Math.min(PI / 2, u * 5); }); box.scale.setScalar(Math.max(0.01, 1 - Math.max(0, u - 0.5) / 0.4)); }
      });
      c.at(0.3, () => {
        c.deal(c.circle(px, pz, B * 1.15), 1.0, { kb: -3, stun: tb - 0.1, from: [px, pz] }); c.shake(0.4); c.sfx('slam', px, pz, 0.7); c.fx.burst('dust', px, 0.2, pz, { n: 12, scale: 1.4 }); c.fx.burst('magic', px, 2.3, pz, { cols: CARD, n: 12 });
      });
      for (let i = 0; i < 8; i++) {
        const a = yaw + i * PI / 4 + 0.2, y = 0.7 + (i % 3) * 0.45, sw = swordMesh(L), t0 = 0.55 + i * 0.2;
        c.at(t0, () => c.obj(sw, tb - t0 + 0.6, (dt, k, t) => { const u = Math.min(1, t / 0.12), [dx, dz] = dirOf(a), d = lerp(-B - L, 0.4, u); sw.position.set(px + dx * d, y, pz + dz * d); sw.rotation.y = a; if (t > tb - t0) sw.scale.setScalar(Math.max(0.01, 1 - (t - tb + t0) / 0.3)); }));
        c.at(t0 + 0.12, () => { const [dx, dz] = dirOf(a); c.deal(c.circle(px, pz, B), 0.55, { kb: 0, noExtra: i % 2 === 1 }); c.fx.burst('sparks', px - dx * B, y, pz - dz * B, { n: 6 }); c.fx.burst('sparks', px + dx * B, y, pz + dz * B, { n: 6 }); c.sfx('stab', px, pz, 0.6); c.sfx('clang', px, pz, 0.35); });
      }
      c.at(tb, () => {
        const r = B * 1.45; c.boom(px, pz, r, { cols: CARD, type: 'magic', shake: 0.6 }); confetti(c, px, pz, 46, 1.5); c.sfx('trick', px, pz); c.sfx('explode', px, pz, 0.5);
        c.deal(c.circle(px, pz, r), 1.4, { kb: 9, up: 4, from: [px, pz] });
        for (let i = 0; i < 6; i++) { const m = doveMesh(), a = i / 6 * TAU, v = rand(3, 5); c.obj(m, 1.3, (dt, k, t) => { m.position.set(px + Math.sin(a) * v * t, 1.5 + t * 5, pz + Math.cos(a) * v * t); m.rotation.set(-0.5, a, 0); flap(m, t, 0.8); m.scale.setScalar(t > 1 ? Math.max(0.01, 1 - (t - 1) / 0.3) : 1); }); }
      });
    } },
  house_of_cards: { name: '52 Pickup', icon: ['deck'], mul: 0.6, aoe: '52 cards · 7.5 m + blasts', type: 'AOE',
    desc: 'Throw the whole deck into the air. All 52 cards rain down over a 7.5 m circle, stab into the peas and the ground, then explode one after another in a chain of card blasts.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 3), R = c.A(7.5);
      c.anim('raise', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('trick');
      c.at(0.12, () => { c.sfx('card', null, null, 0.8); for (let i = 0, n = c.fx.n(26); i < n; i++) c.fx.spawn({ x: c.cx, y: 2, z: c.cz, vx: rand(-3, 3), vz: rand(-3, 3), vy: rand(10, 16), life: 0.7, s0: 0.3, s1: 0.3, col: i % 2 ? '#ffffff' : '#ff4a6a', f: PF.petal, vr: rand(-10, 10), add: false }); });
      const peas = c.circle(px, pz, R).slice(0, 13), spots = [];
      for (let k = 0; k < 4; k++) for (const e of peas) spots.push(e);
      while (spots.length < 52) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; spots.push([px + Math.sin(a) * r, pz + Math.cos(a) * r]); }
      spots.length = 52;
      spots.forEach((sp, i) => {
        const t0 = 0.5 + i * 0.026, te = 2.0 + i * 0.016, m = cardMesh(SUITS[i % 4], RANKS[(i * 3) % RANKS.length], 1.5), tilt = rand(0.3, 0.8), ry = rand(0, TAU);
        let x = 0, z = 0;
        c.at(t0, () => { [x, z] = Array.isArray(sp) ? sp : [sp.x + rand(-0.4, 0.4), sp.z + rand(-0.4, 0.4)]; c.obj(m, te - t0 + 0.05, (dt, k, t) => { const u = Math.min(1, t / 0.32); m.position.set(x + (1 - u) * 1.5, lerp(12, 0.45, u), z + (1 - u) * 1.5); m.rotation.set(u < 1 ? t * 25 : tilt, ry, 0, 'YXZ'); }); });
        c.at(t0 + 0.32, () => { c.deal(c.circle(x, z, c.A(1.0)), 0.6, { kb: 1, noExtra: true, from: [x, z] }); if (i % 3 === 0) { c.fx.burst('dust', x, 0.2, z, { n: 3 }); c.sfx('card', x, z, 0.3); } });
        c.at(te, () => {
          c.ring(x, z, c.A(1.6), { cols: CARD, dur: 0.32, flash: i % 4 === 0 }); c.fx.burst(i % 2 ? 'sparks' : 'magic', x, 0.6, z, { cols: CARD, n: 6 }); if (i % 4 === 0) { c.light(x, z, CARD[1], 4, 6, 0.25); c.sfx('explode', x, z, 0.3); }
          c.deal(c.circle(x, z, c.A(1.6)), 0.9, { kb: 4, up: 1.5, noExtra: i % 3 !== 0, from: [x, z] });
        });
      });
      c.at(2.0, () => c.shake(0.5)); c.at(2.5, () => { c.shake(0.4); confetti(c, px, pz, 30, 1); });
    } }
});

// =================== Chrono Staff (time) ===================
const goldM = () => T('#ffd86a', { emissive: '#ffb43a', ei: 0.45 });
function timeDust(c, x, z, r, n = 3) { for (let i = 0, m = c.fx.n(n); i < m; i++) { const a = rand(0, TAU), rr = Math.sqrt(Math.random()) * r; c.fx.spawn({ x: x + Math.sin(a) * rr, y: rand(0.2, 2.5), z: z + Math.cos(a) * rr, vy: rand(-0.2, 0.3), life: rand(0.8, 1.4), s0: rand(0.1, 0.22), s1: 0.02, col: Math.random() < 0.5 ? TIME[1] : TIME[2], f: Math.random() < 0.5 ? PF.star : PF.ring, vr: rand(-1, 1) }); } }
function gearMesh(r, mat) { const g = new THREE.Group(); g.add(mk(CYL, mat, r, 0.14, r)); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, t = mk(BOX, mat, 0.22 * r, 0.14, 0.3 * r, Math.sin(a) * r, 0, Math.cos(a) * r); t.rotation.y = a; g.add(t); } return g; }
function towerMesh() {
  const g = new THREE.Group(), stone = T('#d8c8a8'), dark = T('#8a7a5a'), roof = T('#4a3a6a'), gold = goldM(), clocks = [];
  g.add(mk(BOX, stone, 2.4, 6.5, 2.4, 0, 3.25, 0), mk(BOX, dark, 2.75, 0.4, 2.75, 0, 0.2, 0), mk(BOX, dark, 2.75, 0.32, 2.75, 0, 6.55, 0), mk(BOX, dark, 2.6, 0.25, 2.6, 0, 8.3, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mk(BOX, stone, 0.32, 1.6, 0.32, x * 1.05, 7.45, z * 1.05));
  const bell = new THREE.Group(); bell.add(mk(SPH, gold, 0.6, 0.62, 0.6, 0, 0, 0), mk(CYL, gold, 0.72, 0.12, 0.72, 0, -0.5, 0)); bell.position.y = 7.55; g.add(bell);
  g.add(mk(CONE, roof, 1.95, 2.3, 1.95, 0, 9.55, 0), mk(SPH, gold, 0.18, 0.18, 0.18, 0, 10.75, 0));
  for (let i = 0; i < 4; i++) { const k = clockMesh(0.95), a = i * PI / 2; k.position.set(Math.sin(a) * 1.23, 5.2, Math.cos(a) * 1.23); k.rotation.y = a; g.add(k); clocks.push(k); }
  for (let i = 0; i < 6; i++) g.add(mk(BOX, dark, 0.5, 0.7, 0.06, (i % 2 ? 0.55 : -0.55), 1.6 + (i >> 1) * 1.3, 1.21));
  g.traverse(o => { o.castShadow = true; }); g.userData = { bell, clocks };
  return g;
}
function bombMesh() {
  const g = new THREE.Group(), k = clockMesh(0.42); k.position.z = 0.42; g.add(mk(SPH, T('#2a2434'), 0.55), k, mk(CYL, T('#8a7a5a'), 0.07, 0.35, 0.07, 0, 0.66, 0), mk(SPH, G('#ffd86a', { add: true }), 0.12, 0.12, 0.12, 0, 0.86, 0));
  g.userData.k = k; return g;
}
function hourglassMesh() {
  const g = new THREE.Group(), glass = glw('#fff4c8', TIME[0], 0.35), sand = T('#e8c070', { emissive: '#c88a2a', ei: 0.35 }), gold = goldM();
  const top = mk(CONE, glass, 1.1, 1.6, 1.1, 0, 0.8, 0), bot = mk(CONE, glass, 1.1, 1.6, 1.1, 0, -0.8, 0), sTop = mk(CONE, sand, 0.9, 1.25, 0.9, 0, 0.75, 0), sBot = mk(CONE, sand, 1.0, 1.0, 1.0, 0, -1.1, 0), stream = mk(CYL, sand, 0.05, 1.6, 0.05, 0, -0.8, 0);
  top.rotation.x = sTop.rotation.x = PI; g.add(top, bot, sTop, sBot, stream, mk(CYL, gold, 1.3, 0.16, 1.3, 0, 1.68, 0), mk(CYL, gold, 1.3, 0.16, 1.3, 0, -1.68, 0));
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mk(CYL, gold, 0.07, 3.3, 0.07, Math.sin(a) * 1.18, 0, Math.cos(a) * 1.18)); }
  g.userData = { sTop, sBot };
  return g;
}
// is a clockwise angle th inside the sweep from a0 to a1 (radians, a1 >= a0)?
const swept = (th, a0, a1, m) => (((th - a0 + m) % TAU) + TAU) % TAU <= a1 - a0 + m;
Object.assign(NEW_ABIL, {
  tick_tock: { name: 'Tick Tock', slot: 'B', basic: true, elem: 'time', cd: 0, mul: 0.4, desc: 'The casting swing hangs a ticking clock over up to 3 nearby peas. It hits them now, and again harder when it rings a second later.',
    run(c) {
      const L = c.nearest(c.cx, c.cz, c.A(6), 3), cam = c.fx.camera; c.sfx('tick', c.cx, c.cz, 0.8);
      if (!L.length) { c.ring(c.cx, c.cz, 2, { cols: TIME, dur: 0.3 }); return; }
      c.deal(L, 0.4, { kb: 2 });
      for (const e of L) {
        const m = clockMesh(0.45);
        c.obj(m, 1.05, (dt, k, t) => { if (!alive(e) && t > 0.1) return false; m.position.set(e.x, ey(e) + 1.25, e.z); m.quaternion.copy(cam.quaternion); m.userData.min.rotation.z = -t * TAU * 2; m.userData.hour.rotation.z = -t * TAU / 6; m.scale.setScalar(Math.min(1, t / 0.12) * (1 + (t > 0.8 ? Math.sin(t * 70) * 0.12 : 0))); });
      }
      c.at(1.0, () => { const A = L.filter(alive); if (!A.length) return; c.deal(A, 0.75, { kb: 4, stun: 0.3, noExtra: true }); for (const e of A) { c.ring(e.x, e.z, 1.4, { cols: TIME, dur: 0.3 }); c.fx.burst('magic', e.x, ey(e) + 1.2, e.z, { cols: TIME, n: 8 }); } c.sfx('clock', A[0].x, A[0].z, 0.5); });
    } },
  pendulum: { name: 'Pendulum', slot: 'E', elem: 'time', cd: 5, mul: 1.25, aoe: '10 m swing · there and back', type: 'Sweep', icon: ['pendulum', 'time'],
    desc: 'A giant golden clock pendulum appears in front of you and swings across from side to side, hitting every pea in its path on the way there and again on the way back.',
    run(c) {
      c.anim('raise', { dur: 0.45 }); c.lock(0.45, 0.3); c.sfx('clock');
      const yaw = c.yaw, [dx, dz] = dirOf(yaw), [sx, sz] = sideOf(yaw), d0 = c.L(3.8), px = c.cx + dx * d0, pz = c.cz + dz * d0, Lr = 8.6, py = 9.4, amp = Math.asin(Math.min(0.92, c.A(5.2) / Lr)), pass = 0.46, t1 = 0.25, end = t1 + 2 * pass + 0.3;
      const g = new THREE.Group(), gold = goldM(), bob = new THREE.Group(), face = clockMesh(0.9), hit = [new Set(), new Set()];
      bob.add(mk(CYL, gold, 1.15, 0.3, 1.15), mk(SPH, glw(TIME[1], TIME[0], 0.6), 1.5, 1.5, 0.5)); bob.children[0].rotation.x = PI / 2; face.position.z = -0.17; face.rotation.y = PI; bob.add(face); bob.position.y = -Lr;
      g.add(mk(CYL, gold, 0.09, Lr, 0.09, 0, -Lr / 2, 0), bob, mk(SPH, gold, 0.3)); g.traverse(o => { o.castShadow = true; });
      c.obj(g, end, (dt, k, t) => {
        const u = clamp((t - t1) / pass, 0, 2), phi = -amp * Math.cos(PI * u), dir = Math.sin(PI * u) >= 0 ? 1 : -1, s = Math.min(1, t / 0.2) * (t > end - 0.25 ? Math.max(0.01, (end - t) / 0.25) : 1);
        g.position.set(px, py, pz); g.rotation.set(0, yaw, phi, 'YXZ'); g.scale.setScalar(s);
        const bx = px + sx * Lr * Math.sin(phi), by = py - Lr * Math.cos(phi), bz = pz + sz * Lr * Math.sin(phi);
        if (t > t1 && t < t1 + 2 * pass) {
          if (Math.random() < 0.8 * c.fx.q) c.fx.spawn({ x: bx + rand(-0.6, 0.6), y: by + rand(-0.6, 0.6), z: bz + rand(-0.6, 0.6), vy: rand(-0.5, 0.5), life: 0.45, s0: 0.3, s1: 0.03, col: Math.random() < 0.5 ? TIME[0] : TIME[1], f: PF.star, vr: 3 });
          if (by < 2.9) { const P = u < 1 ? 0 : 1, L = c.circle(bx, bz, c.A(1.8)).filter(e => !hit[P].has(e.id)); if (L.length) { for (const e of L) hit[P].add(e.id); c.deal(L, 1.25, { kb: 7, up: 2, fromE: e => [e.x + sx * dir, e.z + sz * dir], cols: TIME }); c.sfx('clang', bx, bz, 0.3); } }
        }
      });
      c.at(t1 + pass * 0.5, () => c.sfx('whoosh', px, pz)); c.at(t1 + pass * 1.5, () => c.sfx('whoosh', px, pz)); c.at(t1 + pass, () => c.sfx('tick', px, pz));
    } },
  stasis_field: { name: 'Stasis Field', slot: 'R', elem: 'time', cd: 10, mul: 2.6, aoe: '4.4 m bubble · 3 s', type: 'Control', icon: ['stasis', 'time'],
    desc: 'Stop time in a golden bubble where you aim. Every pea inside freezes in place for 3 seconds while the clock runs backwards, then time snaps back all at once and they all take a big hit.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(4.4), dur = 3;
      c.anim('raise', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('clock', px, pz);
      const g = new THREE.Group(), dome = mk(SPH, glw(TIME[1], TIME[0], 0.32), 1), clock = clockMesh(1), gears = [];
      clock.rotation.x = -PI / 2; clock.position.y = 0.1; g.add(dome, clock);
      for (let i = 0; i < 5; i++) { const gr = gearMesh(rand(0.4, 0.7), goldM()), a = i / 5 * TAU; gr.position.set(Math.sin(a) * R * 0.6, rand(1.2, 3), Math.cos(a) * R * 0.6); gr.rotation.x = rand(0.4, 1.2); g.add(gr); gears.push(gr); }
      c.at(0.15, () => {
        c.deal(c.circle(px, pz, R), 0.6, { kb: 0, stun: dur }); c.ring(px, pz, R, { cols: TIME, dur: 0.5 }); c.flash(TIME[1], 0.1); c.sfx('rewind', px, pz, 0.7);
        c.obj(g, dur + 0.3, (dt, k, t) => {
          const e = env(t, dur + 0.3, 0.2, 0.3); g.position.set(px, 0, pz); dome.scale.set(R * e, R * 0.72 * e, R * e); clock.scale.setScalar(R * 0.92 * Math.max(0.01, e)); fade(g, e);
          clock.userData.min.rotation.z = t * 6; clock.userData.hour.rotation.z = t * 1.2; gears.forEach((gr, i) => { gr.rotation.y += dt * (i % 2 ? 1 : -1) * 0.8; gr.position.y += Math.sin(t * 2 + i) * dt * 0.3; });
          timeDust(c, px, pz, R, 2);
        });
      });
      c.every(0.65, 0.5, 5, () => c.sfx('tick', px, pz, 0.5));
      c.at(0.15 + dur, () => {
        c.deal(c.circle(px, pz, R * 1.05), 2.6, { kb: 8, up: 3, from: [px, pz] }); c.boom(px, pz, R, { cols: TIME, type: 'magic', shake: 0.6 }); c.flash(TIME[1], 0.18); c.stop(0.06); c.sfx('rewind', px, pz); c.sfx('shatter', px, pz, 0.6);
        for (let i = 0, n = c.fx.n(20); i < n; i++) { const a = rand(0, TAU), v = rand(3, 8); c.fx.spawn({ x: px, y: 1.5, z: pz, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(2, 7), life: rand(0.5, 0.9), s0: rand(0.2, 0.35), s1: 0.05, col: i % 2 ? TIME[1] : '#ffffff', f: PF.shard, g: 14, vr: rand(-8, 8) }); }
      });
    } },
  clock_tower: { name: 'Clock Tower', slot: 'T', elem: 'time', cd: 15, mul: 2.2, aoe: '3 m crash + 3 bells 5 m + 10 m topple', type: 'AOE', icon: ['tower', 'time'],
    desc: 'A huge clock tower crashes down where you aim. Its bell rings three times and every ring hits the peas around it, then the whole tower tips over and flattens everything in a 10 m line.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 3.5), yaw = c.yaw, [dx, dz] = dirOf(yaw), R = c.A(3), tf = 0.45, tt = 2.3, tl = tt + 0.45, end = tl + 0.9, Lt = 10.5 * Math.min(1.3, c.A(1));
      c.anim('raise', { dur: 0.55 }); c.lock(0.55, 0); c.sfx('charge', null, null, 0.6);
      c.fx.decal({ x: px, z: pz, r: R, dur: tf, col: TIME[1] });
      const tw = towerMesh(), bell = tw.userData.bell;
      c.obj(tw, end, (dt, k, t) => {
        const fall = Math.min(1, t / tf), tip = sm(tt, tl, t), s = t > end - 0.4 ? Math.max(0.01, (end - t) / 0.4) : 1;
        tw.position.set(px, 16 * (1 - fall * fall), pz); tw.rotation.set(Math.pow(tip, 1.6) * PI / 2 * 0.98, yaw, 0, 'YXZ'); tw.scale.setScalar(s);
        bell.rotation.z = t > 0.8 && t < tt ? Math.sin((t - 0.8) * 11) * 0.5 * Math.exp(-((t - 0.8) % 0.5) * 3) : 0;
        tw.userData.clocks.forEach(k2 => { k2.userData.min.rotation.z = -t * 3; k2.userData.hour.rotation.z = -t * 0.25; });
      });
      c.at(tf, () => { c.deal(c.circle(px, pz, R), 1.4, { kb: 6, up: 3, stun: 0.8, from: [px, pz] }); c.boom(px, pz, R, { cols: TIME, shake: 0.7, dome: false }); c.fx.burst('dust', px, 0.2, pz, { n: 18, scale: 1.6 }); c.fx.burst('debris', px, 0.2, pz, { n: 8 }); c.stop(0.06); c.sfx('slam', px, pz); });
      for (let i = 0; i < 3; i++) c.at(0.8 + i * 0.5, () => { const r = c.A(5); c.ring(px, pz, r, { cols: TIME, dur: 0.5 }); c.ring(px, pz, r * 0.7, { cols: TIME, dur: 0.4, y: 7.5 }); c.deal(c.circle(px, pz, r), 0.7, { kb: 4, from: [px, pz], noExtra: i > 0 }); c.sfx('clock', px, pz, 0.8); c.shake(0.15); });
      c.at(tt, () => c.sfx('whoosh', px, pz));
      c.at(tl, () => {
        const ex = px + dx * Lt, ez = pz + dz * Lt; c.deal(c.line(px, pz, ex, ez, c.A(2.8)), 2.2, { kb: 8, up: 3, heavy: true, fromE: e => [e.x - dx, e.z - dz] });
        for (let i = 0; i <= 5; i++) { const x = lerp(px, ex, i / 5), z = lerp(pz, ez, i / 5); c.fx.burst('dust', x, 0.2, z, { n: 6, scale: 1.3 }); }
        c.boom(ex, ez, c.A(2.4), { cols: TIME, dome: false, shake: 0.9 }); c.stop(0.07); c.sfx('slam', ex, ez); c.sfx('explode', ex, ez, 0.5);
      });
    } }
});
Object.assign(NEW_EVO, {
  pendulum: { name: 'Time Bomb', icon: ['timebomb'], mul: 2.7, aoe: 'Bomb 3.6 m + 4 clocks 2 m · 2.5 s fuse', type: 'Delayed',
    desc: 'Throw a ticking time bomb onto the nearest pea and little clock bombs onto four more. They stick to them, tick faster and faster for 2.5 seconds, then all go off at once.',
    run(c) {
      c.anim('throw', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('throw');
      const L = c.nearest(c.cx, c.cz, c.L(11), 5), [ax, az] = c.aim(c.L(9), 3), fuse = 2.5, x0 = c.cx, z0 = c.cz, cam = c.fx.camera, tb = 0.15 + 0.3 + fuse;
      const bombs = [{ e: L[0] || null, big: true }, ...L.slice(1, 5).map(e => ({ e, big: false }))];
      bombs.forEach((b, i) => {
        const m = b.big ? bombMesh() : clockMesh(0.42), t0 = 0.15 + i * 0.05, s0 = b.big ? 1 : 1;
        b.x = b.e ? b.e.x : ax; b.z = b.e ? b.e.z : az;
        c.at(t0, () => c.obj(m, tb - t0 + 0.02, (dt, k, t) => {
          if (b.e && alive(b.e)) { b.x = b.e.x; b.z = b.e.z; }
          const u = Math.min(1, t / 0.3), y = b.e ? ey(b.e) + (b.big ? 1.3 : 1.1) : 0.7, pulse = 1 + Math.max(0, Math.sin(t * (4 + t * 8))) * 0.18 * k;
          m.position.set(lerp(x0, b.x, u), lerp(1.5, y, u) + Math.sin(u * PI) * 2, lerp(z0, b.z, u)); m.quaternion.copy(cam.quaternion); m.scale.setScalar(s0 * pulse);
          const hands = b.big ? m.userData.k.userData : m.userData; hands.min.rotation.z = -t * 8; hands.hour.rotation.z = -t;
        }));
        c.at(t0 + 0.3, () => { if (b.e && alive(b.e)) c.deal([b.e], b.big ? 0.5 : 0.3, { kb: 1, noExtra: true }); });
        c.at(tb, () => {
          const r = c.A(b.big ? 3.6 : 2.0), x = b.x, z = b.z;
          c.boom(x, z, r, { cols: TIME, shake: b.big ? 0.8 : 0.25, dome: b.big }); if (b.big) { c.flash(TIME[1], 0.15); c.stop(0.06); c.sfx('explode', x, z); } else c.sfx('explode', x, z, 0.4);
          c.deal(c.circle(x, z, r), b.big ? 2.7 : 1.2, { kb: b.big ? 10 : 6, up: b.big ? 5 : 3, from: [x, z], noExtra: !b.big });
        });
      });
      [0.6, 1.1, 1.5, 1.85, 2.15, 2.4, 2.58, 2.7].forEach(t => c.at(t, () => c.sfx('tick', bombs[0].x, bombs[0].z, 0.7)));
    } },
  stasis_field: { name: 'Sands of Time', icon: ['hourglass'], mul: 0.3, aoe: '4.5 m sandstorm · 3.3 s + shatter', type: 'AOE',
    desc: 'A giant hourglass appears over the spot you aim at and pours out a sandstorm that ages every pea inside. Each second it hits harder and slows them more, then the hourglass shatters on top of them.',
    run(c) {
      const [px, pz] = c.aim(c.L(9), 2.5), R = c.A(4.5), dur = 3.3, SAND = ['#fff4d8', '#e8c070', '#a8742a'];
      c.anim('raise', { dur: 0.5 }); c.lock(0.45, 0); c.sfx('rewind', px, pz, 0.7);
      const hg = hourglassMesh(), { sTop, sBot } = hg.userData;
      c.obj(hg, dur + 0.5, (dt, k, t) => {
        const e = env(t, dur + 0.5, 0.25, 0.2), f = clamp(t / dur, 0, 1); hg.position.set(px, 5.6 + Math.sin(t * 2) * 0.15, pz); hg.rotation.y = t * 0.6; hg.scale.setScalar(1.6 * Math.max(0.01, e)); fade(hg, e);
        sTop.scale.set(0.9 * (1 - f) + 0.01, 1.25 * (1 - f) + 0.01, 0.9 * (1 - f) + 0.01); sBot.scale.set(0.2 + 0.8 * f, 0.2 + 0.8 * f, 0.2 + 0.8 * f); sBot.position.y = -1.6 + 0.5 * (0.2 + 0.8 * f);
        for (let i = 0, n = c.fx.n(6); i < n; i++) { const a = rand(0, TAU), rr = Math.sqrt(Math.random()) * R, x = px + Math.sin(a) * rr, z = pz + Math.cos(a) * rr; c.fx.spawn({ x, y: rand(0.1, 2.2), z, vx: Math.cos(a) * 5, vz: -Math.sin(a) * 5, vy: rand(-0.3, 0.6), life: rand(0.4, 0.8), s0: rand(0.12, 0.28), s1: 0.04, col: SAND[i % 3], f: PF.dot, add: i % 2 === 0, drag: 0.4 }); }
        if (Math.random() < 0.6 * c.fx.q) c.fx.spawn({ x: px + rand(-0.15, 0.15), y: 4.8, z: pz + rand(-0.15, 0.15), vy: -9, life: 0.5, s0: 0.2, s1: 0.1, col: SAND[1], f: PF.dot });
      });
      c.at(0.15, () => { c.ring(px, pz, R, { cols: SAND, dur: 0.6 }); c.fx.decal({ x: px, z: pz, r: R, dur: dur, col: SAND[1], a: 0.6 }); });
      for (let i = 0; i < 11; i++) c.at(0.3 + i * 0.3, () => { const L = c.circle(px, pz, R); if (L.length) c.deal(L, 0.12 + 0.05 * i, { kb: 0, slow: [Math.min(0.75, 0.3 + i * 0.04), 0.6], noExtra: i % 3 !== 2, cols: SAND }); if (i % 2 === 0) c.sfx('tick', px, pz, 0.4); });
      c.at(0.3 + dur, () => {
        const r = R * 1.05; c.deal(c.circle(px, pz, r), 2.0, { kb: 6, up: 3, from: [px, pz] }); c.boom(px, pz, r, { cols: SAND, type: 'magic', shake: 0.6 }); c.flash(TIME[1], 0.12); c.sfx('shatter', px, pz); c.sfx('explode', px, pz, 0.5);
        for (let i = 0, n = c.fx.n(24); i < n; i++) { const a = rand(0, TAU), v = rand(3, 9); c.fx.spawn({ x: px, y: 5.5, z: pz, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(-2, 5), life: rand(0.6, 1.0), s0: rand(0.2, 0.4), s1: 0.05, col: i % 3 ? '#ffffff' : TIME[1], f: PF.shard, g: 14, vr: rand(-8, 8) }); }
      });
    } },
  clock_tower: { name: 'Doomsday Clock', icon: ['dial'], mul: 2.0, aoe: '6.5 m clock · 2 hands + midnight blast', type: 'AOE',
    desc: 'A giant clock face spreads across the ground where you aim. Its minute hand sweeps once around and cuts every pea, the heavy hour hand follows, and at midnight the whole clock explodes.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 3), R = c.A(6.5), yaw = c.yaw, tm = 0.35, dm = 1.1, th = tm + dm + 0.1, dh = 1.1, tx = th + dh + 0.25;
      c.anim('raise', { dur: 0.55 }); c.lock(0.55, 0); c.sfx('clock', px, pz);
      const g = new THREE.Group(), clock = clockMesh(1), rim = mk(DISC, glw(TIME[1], TIME[0], 0.3), 1);
      clock.rotation.x = -PI / 2; clock.position.y = 0.12; rim.rotation.x = -PI / 2; rim.position.y = 0.08; g.add(rim, clock); g.rotation.y = yaw + PI;
      const { min, hour } = clock.userData;
      for (const h of [min, hour]) h.scale.set(2.2, 1, 1);
      let a0 = 0, b0 = 0; const hitM = new Set(), hitH = new Set(), cw = e => (((yaw - Math.atan2(e.x - px, e.z - pz)) % TAU) + TAU) % TAU;
      c.obj(g, tx + 0.35, (dt, k, t) => {
        const e = env(t, tx + 0.35, 0.25, 0.3); g.position.set(px, 0, pz); clock.scale.setScalar(R * Math.max(0.01, e)); rim.scale.setScalar(R * 1.06 * Math.max(0.01, e)); fade(g, e);
        const a1 = TAU * sm(tm, tm + dm, t), b1 = TAU * sm(th, th + dh, t);
        min.rotation.z = -a1; hour.rotation.z = -b1;
        for (const [A0, A1, set, mul, len, w] of [[a0, a1, hitM, 2.0, 0.85, 1.0], [b0, b1, hitH, 2.6, 0.6, 1.5]]) {
          if (A1 <= A0) continue;
          const L = c.circle(px, pz, R * len + 0.6).filter(e2 => !set.has(e2.id) && swept(cw(e2), A0, A1, Math.asin(Math.min(1, w / Math.max(0.5, Math.hypot(e2.x - px, e2.z - pz))))));
          if (L.length) { for (const e2 of L) { set.add(e2.id); c.fx.burst('hit', e2.x, 1, e2.z, { cols: TIME }); } c.deal(L, mul, { kb: 5, from: [px, pz] }); c.sfx('slash', px, pz, 0.5); }
          const ang = yaw - A1, n = c.fx.n(3); for (let i = 0; i < n; i++) { const f = rand(0.2, len); c.fx.spawn({ x: px + Math.sin(ang) * R * f, y: 0.4, z: pz + Math.cos(ang) * R * f, vy: rand(1, 3), life: 0.4, s0: 0.25, s1: 0.03, col: TIME[i % 2], f: PF.star, vr: 4 }); }
        }
        a0 = a1; b0 = b1;
      });
      for (let i = 0; i < 12; i++) c.at(tm + i * dm / 12, () => c.sfx('tick', px, pz, 0.4));
      c.at(th, () => c.sfx('clock', px, pz, 0.7));
      c.at(tx, () => {
        c.deal(c.circle(px, pz, R), 3.0, { kb: 10, up: 5, heavy: true, from: [px, pz] }); c.boom(px, pz, R, { cols: TIME, shake: 1.0 }); c.flash(TIME[1], 0.22); c.stop(0.08); c.sfx('clock', px, pz); c.sfx('explode', px, pz);
        for (let i = 0; i < 12; i++) { const a = yaw - i / 12 * TAU; c.fx.pillar({ x: px + Math.sin(a) * R * 0.82, z: pz + Math.cos(a) * R * 0.82, r: 0.7, h: 9, dur: 0.6, col: TIME[1], rim: TIME[0] }); }
      });
    } }
});

// =================== Hunter's Bow (arrows and traps) ===================
const arrowTrail = c => p => { if (Math.random() < 0.7 * c.fx.q) c.fx.spawn({ x: p.x, y: p.y, z: p.z, life: 0.16, s0: 0.14, s1: 0.02, col: HUNT[1], f: PF.dot }); };
function shootArrow(c, x, z, yaw, mul, o = {}) {
  return c.proj({ mesh: arrowMesh(o.s || 1.25, o.col), x, z, y: o.y ?? 1.2, yaw, speed: o.speed ?? 34, range: o.range ?? c.L(15), r: c.A(o.r ?? 0.7), mul, kb: o.kb ?? 3, pierce: o.pierce ?? 2, home: o.home ?? 1.2, tgt: o.tgt,
    cols: HUNT, elem: o.elem, sparks: false, each: arrowTrail(c), onHit: o.onHit, onEnd: o.onEnd });
}
// an arrow falling from the sky onto (x, z): hits there after ft seconds, then sticks in the ground for a moment
function fallingArrow(c, x, z, mul, o = {}) {
  const m = arrowMesh(o.s || 1.4, o.col), ft = o.ft ?? 0.26, sx = x + (o.dx ?? rand(-1, 1)) * 2.5, sz = z + (o.dz ?? rand(-1, 1)) * 2.5, sy = 11, stay = o.stay ?? 0.6;
  const yaw = Math.atan2(x - sx, z - sz), pitch = Math.atan2(sy - 0.35, Math.hypot(x - sx, z - sz));
  c.obj(m, ft + stay, (dt, k, t) => { const u = Math.min(1, t / ft); m.position.set(lerp(sx, x, u), lerp(sy, 0.35, u), lerp(sz, z, u)); m.rotation.set(pitch, yaw, 0, 'YXZ'); if (t > ft + stay - 0.2) m.scale.setScalar(Math.max(0.01, (ft + stay - t) / 0.2)); });
  c.at(c.T + ft, () => { c.deal(c.circle(x, z, o.r ?? c.A(1.1)), mul, { kb: 2, noExtra: o.noExtra ?? true, from: [x, z], elem: o.elem }); c.fx.burst('dust', x, 0.15, z, { n: 3 }); if (o.snd !== false) c.sfx('stab', x, z, 0.35); });
}
function ballistaMesh() {
  const g = new THREE.Group(), wood = T('#8a5a2a'), dark = T('#5a3a1a'), iron = T('#8a8e9a'), top = new THREE.Group();
  g.add(mk(BOX, dark, 1.3, 0.3, 1.3, 0, 0.15, 0), mk(CYL, wood, 0.18, 0.9, 0.18, 0, 0.7, 0)); top.position.y = 1.2; g.add(top);
  top.add(mk(BOX, wood, 0.34, 0.24, 2.4, 0, 0, 0), mk(BOX, iron, 0.42, 0.3, 0.3, 0, 0, 0.9));
  for (const s of [-1, 1]) { const arm = mk(BOX, wood, 1.3, 0.14, 0.18, s * 0.7, 0, 0.8); arm.rotation.y = s * 0.35; top.add(arm); }
  const string = mk(BOX, T('#f4ead8'), 2.1, 0.04, 0.04, 0, 0, 0.25); top.add(string);
  const bolt = arrowMesh(2.2, HUNT[1]); bolt.position.set(0, 0.2, 0.6); top.add(bolt);
  g.traverse(o => { o.castShadow = true; }); g.userData = { top, string, bolt };
  return g;
}
function hawkMesh() {
  const g = new THREE.Group(), brown = T('#8a5a2a'), white = T('#f4ead8'), wing = T('#6a4220', { double: true }), beak = mk(CONE, T('#ffc83a'), 0.08, 0.22, 0.08, 0, 0.25, 0.85);
  beak.rotation.x = PI / 2; g.add(mk(SPH, brown, 0.38, 0.32, 0.75), mk(SPH, white, 0.27, 0.27, 0.27, 0, 0.22, 0.6), beak, mk(SPH, brown, 0.3, 0.06, 0.5, 0, 0.02, -0.8), mk(SPH, G('#ffd23f'), 0.06, 0.06, 0.06, 0.13, 0.3, 0.78), mk(SPH, G('#ffd23f'), 0.06, 0.06, 0.06, -0.13, 0.3, 0.78));
  const L = mk(WING, wing, 1.9, 1, 1.4), R = mk(WING, wing, -1.9, 1, 1.4); g.add(L, R); g.userData.wings = [L, R];
  g.traverse(o => { o.castShadow = true; });
  return g;
}
function netMesh(R) {
  const g = new THREE.Group(), rope = T('#c8a26a'), spike = T('#c8ccd8', { emissive: '#5a6a8a', ei: 0.3 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = mk(BOX, rope, 0.06, 0.06, R * 1.08); b.position.set(Math.sin(a) * R * 0.5, 0.8, Math.cos(a) * R * 0.5); b.rotation.set(0.25, a, 0, 'YXZ'); g.add(b); g.add(mk(SPH, T('#5a5a6a'), 0.18, 0.18, 0.18, Math.sin(a) * R, 0.12, Math.cos(a) * R)); }
  for (const [f, y] of [[0.36, 1.22], [0.7, 0.68], [1, 0.14]]) { const t = mk(TOR, rope, R * f, R * f, 1.4); t.rotation.x = PI / 2; t.position.y = y; g.add(t); for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, s = mk(CONE, spike, 0.08, 0.3, 0.08, Math.sin(a) * R * f, y - 0.15, Math.cos(a) * R * f); s.rotation.x = PI; g.add(s); } }
  return g;
}
Object.assign(NEW_ABIL, {
  arrow_shot: { name: 'Arrow', slot: 'B', basic: true, elem: 'bleed', cd: 0, mul: 1.15, desc: 'Every normal attack shoots an arrow that flies 15 m, bends a little toward the peas and goes through two of them.',
    run(c) { const [x, z] = c.fwd(0.8, c.yaw, c.cx, c.cz); c.sfx('twang', x, z, 0.6); c.sfx('arrow', x, z, 0.35); shootArrow(c, x, z, c.yaw, 1.15, { tgt: c.nearest(c.cx, c.cz, c.L(15), 1)[0] }); } },
  arrow_volley: { name: 'Triple Shot', slot: 'B', basic: true, elem: 'bleed', cd: 0, mul: 0.9, desc: 'The last attack of the combo shoots three arrows at once in a narrow fan.',
    run(c) { const [x, z] = c.fwd(0.8, c.yaw, c.cx, c.cz); c.sfx('twang', x, z, 0.8); c.sfx('arrow', x, z, 0.5); for (let i = -1; i <= 1; i++) shootArrow(c, x, z, c.yaw + i * 0.12, 0.9, { home: 0.6 }); } },
  arrow_rain: { name: 'Arrow Rain', slot: 'E', elem: 'bleed', cd: 5, mul: 0.55, aoe: '14 arrows · 4 m circle', type: 'AOE', icon: ['arrows', 'bleed'],
    desc: 'Shoot a volley high into the sky. Fourteen arrows rain down on the spot you aim at, most of them right on the peas standing there.',
    run(c) {
      const [px, pz] = c.aim(c.L(11), 3), R = c.A(4);
      c.anim('shoot', { dur: 0.4 }); c.lock(0.4, 0.3); c.sfx('twang');
      c.at(0.1, () => { for (let i = 0; i < 5; i++) { const m = arrowMesh(1.2), a = c.yaw + (i - 2) * 0.15, x0 = c.cx, z0 = c.cz; c.obj(m, 0.4, (dt, k, t) => { m.position.set(x0 + Math.sin(a) * t * 3, 1.5 + t * 26, z0 + Math.cos(a) * t * 3); m.rotation.set(-1.3, a, 0, 'YXZ'); }); } c.sfx('arrow'); });
      c.fx.decal({ x: px, z: pz, r: R, dur: 0.6, col: HUNT[1] });
      const peas = c.circle(px, pz, R);
      for (let i = 0; i < 14; i++) c.at(0.5 + i * 0.05, () => {
        const e = i < 9 && peas.length ? peas[i % peas.length] : null, a = rand(0, TAU), r = Math.sqrt(Math.random()) * R;
        const [x, z] = e && alive(e) ? [e.x + rand(-0.35, 0.35), e.z + rand(-0.35, 0.35)] : [px + Math.sin(a) * r, pz + Math.cos(a) * r];
        fallingArrow(c, x, z, 0.55, { r: c.A(1.1), noExtra: i % 4 !== 0, snd: i % 3 === 0 });
      });
    } },
  bear_traps: { name: 'Bear Traps', slot: 'R', elem: 'bleed', cd: 10, mul: 1.8, aoe: '3 traps · wait 8 s', type: 'Traps', icon: ['trap', 'bleed'],
    desc: 'Throw three bear traps on the ground in front of you. They wait up to 8 seconds, and when a pea steps on one it snaps shut, bites hard, stuns it and pulls the peas around it in.',
    run(c) {
      c.anim('throw', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('throw');
      const yaw = c.yaw, x0 = c.cx, z0 = c.cz;
      for (let i = 0; i < 3; i++) {
        const a = yaw + (i - 1) * 0.42, [tx, tz] = c.reach(...c.fwd(c.L(i === 1 ? 6 : 4.6), a, x0, z0), x0, z0), m = trapMesh(), jaws = m.userData.jaws;
        let snapT = -1, landed = false;
        c.obj(m, 8.6, (dt, k, t) => {
          const u = Math.min(1, t / 0.35); m.position.set(lerp(x0, tx, u), 5.2 * u * (1 - u), lerp(z0, tz, u)); m.rotation.y = a + (1 - u) * 8; m.scale.setScalar(1.3);
          if (u >= 1 && !landed) { landed = true; c.fx.burst('dust', tx, 0.1, tz, { n: 4 }); c.sfx('clang', tx, tz, 0.3); }
          if (landed && snapT < 0 && t < 8.2) {
            const L = c.circle(tx, tz, c.A(1.1));
            if (L.length) {
              snapT = t; c.deal(L, 1.8, { kb: 0, stun: 1.5, heavy: true, from: [tx, tz] }); const P = c.circle(tx, tz, c.A(3.4)).filter(e => !L.includes(e)); if (P.length) c.deal(P, 0.5, { kb: -9, from: [tx, tz], noExtra: true });
              c.fx.burst('bleed', tx, 0.6, tz, { n: 10 }); c.fx.burst('sparks', tx, 0.5, tz, { n: 10 }); c.ring(tx, tz, c.A(3.4), { r0: c.A(3.4), cols: HUNT, dur: 0.35 }); c.shake(0.3); c.sfx('trap', tx, tz);
            }
          }
          const close = snapT >= 0 ? Math.min(1, (t - snapT) / 0.06) : 0; jaws.forEach(j => j.rotation.set(-PI / 2 * close * 0.92, j.rotation.y, 0, 'YXZ'));
          if (snapT >= 0 && t - snapT > 1.4) return false;
          if (t > 8.2) m.scale.setScalar(1.3 * Math.max(0.01, (8.6 - t) / 0.4));
        });
      }
    } },
  ballista: { name: 'Ballista', slot: 'T', elem: 'bleed', cd: 15, mul: 1.5, aoe: '6 s turret · 14 m bolts', type: 'Turret', icon: ['ballista', 'bleed'],
    desc: 'Build a ballista next to you. For 6 seconds it turns toward the nearest pea and fires huge bolts that pierce every pea in a line. Its last bolt explodes.',
    run(c) {
      const yaw = c.yaw, [sx, sz] = sideOf(yaw), [bx, bz] = c.reach(c.cx + sx * 1.7, c.cz + sz * 1.7, c.cx, c.cz), m = ballistaMesh(), { top, string, bolt } = m.userData;
      c.anim('plant', { dur: 0.5 }); c.lock(0.5, 0); c.sfx('clang');
      let aim = yaw, shot = -9;
      c.obj(m, 6.7, (dt, k, t) => {
        m.position.set(bx, 0, bz); m.scale.setScalar(Math.min(1, t / 0.3) * (t > 6.3 ? Math.max(0.01, (6.7 - t) / 0.4) : 1));
        const e = c.nearest(bx, bz, c.L(14), 1)[0]; if (e) aim += clamp(wrapAngle(Math.atan2(e.x - bx, e.z - bz) - aim), -7 * dt, 7 * dt); top.rotation.y = aim;
        const r = clamp((t - shot) / 0.6, 0, 1); bolt.visible = r > 0.5; string.position.z = 0.25 - 0.3 * r;
      });
      c.at(0.15, () => { c.fx.burst('dust', bx, 0.2, bz, { n: 8 }); c.sfx('thud', bx, bz, 0.5); });
      for (let i = 0; i < 7; i++) c.at(0.55 + i * 0.8, () => {
        const last = i === 6, [dx, dz] = dirOf(aim), x = bx + dx * 1.2, z = bz + dz * 1.2; shot = 0.55 + i * 0.8 - 0.1;
        c.proj({ mesh: arrowMesh(2.4, HUNT[1]), x, z, y: 1.35, yaw: aim, speed: 40, range: c.L(14), r: c.A(1.0), mul: 1.5, kb: 9, pierce: !last, cols: HUNT, sparks: false, each: arrowTrail(c),
          onEnd: last ? p => { const r = c.A(3); c.boom(p.x, p.z, r, { cols: C.blast }); c.deal(c.circle(p.x, p.z, r), 2.4, { elem: 'blast', kb: 9, up: 4, from: [p.x, p.z] }); c.sfx('explode', p.x, p.z, 0.8); } : null });
        c.sfx('twang', bx, bz, 0.9); c.sfx('arrow', bx, bz, 0.5); c.fx.burst('dust', bx, 0.4, bz, { n: 3 }); c.shake(0.1);
      });
    } }
});
Object.assign(NEW_EVO, {
  arrow_rain: { name: 'Hawk Eye', icon: ['hawk'], mul: 1.8, aoe: 'Hawk · 8 dives · 1.8 m', type: 'Summon',
    desc: 'Whistle for your hunting hawk. It circles over the battle and dives at the peas eight times, one after another, slashing everything where it lands with its talons.',
    run(c) {
      c.anim('raise', { dur: 0.45 }); c.lock(0.4, 0.3); c.sfx('whistle');
      const hk = hawkMesh(), n = 8, gap = 0.42, t0 = 0.45, end = t0 + n * gap + 0.6, P = { from: [c.cx, 1.5, c.cz], to: [c.cx, 6, c.cz], s: 0, d: 0.45 }, skip = new Set();
      let px = c.cx, py = 1.5, pz = c.cz, last = [];
      c.obj(hk, end, (dt, k, t) => {
        const u = clamp((c.T - P.s) / P.d, 0, 1), e = u * u * (3 - 2 * u), nx = lerp(P.from[0], P.to[0], e), ny = lerp(P.from[1], P.to[1], e), nz = lerp(P.from[2], P.to[2], e);
        const vx = nx - px, vz = nz - pz, vy = ny - py; if (Math.hypot(vx, vz) > 0.01) hk.rotation.set(-Math.atan2(vy, Math.hypot(vx, vz)) * 0.8, Math.atan2(vx, vz), 0, 'YXZ');
        px = nx; py = ny; pz = nz; hk.position.set(px, py, pz); flap(hk, t, ny > 4 ? 0.6 : 0.15); hk.scale.setScalar(t > end - 0.3 ? Math.max(0.01, (end - t) / 0.3) : 1);
        if (Math.random() < 0.4 * c.fx.q) c.fx.spawn({ x: px, y: py, z: pz, vy: -1, life: 0.5, s0: 0.25, s1: 0.05, col: '#c89a5a', f: PF.feather, vr: 3, add: false, g: 2 });
      });
      for (let i = 0; i < n; i++) {
        const T0 = t0 + i * gap;
        c.at(T0, () => {
          let e = c.nearest(px, pz, c.L(14), 1, skip)[0] || c.nearest(px, pz, c.L(14), 1)[0];
          if (e) { last.push(e.id); skip.add(e.id); if (last.length > Math.min(3, c.foes().length - 1)) skip.delete(last.shift()); }
          const tx = e ? e.x : c.cx + rand(-4, 4), tz = e ? e.z : c.cz + rand(-4, 4);
          P.from = [px, py, pz]; P.to = [tx, 0.9, tz]; P.s = c.T; P.d = 0.18; P.e = e;
          c.sfx('whistle', tx, tz, 0.3);
        });
        c.at(T0 + 0.18, () => {
          const [tx, , tz] = P.to, r = c.A(1.8); c.deal(c.circle(tx, tz, r), 1.8, { kb: 5, up: 2, from: [tx, tz], noExtra: i % 2 === 1 });
          for (const s of [-1, 1]) c.slash({ x: tx, z: tz, yaw: Math.atan2(tx - px, tz - pz) + s * 0.5, span: 120, r0: 0.4, r1: r, dur: 0.22, dir: s, cols: HUNT, sym: true });
          c.fx.burst('bleed', tx, 0.8, tz, { n: 6 }); c.fx.burst('dust', tx, 0.2, tz, { n: 4 }); c.sfx('slash', tx, tz, 0.6);
          const a = rand(0, TAU); P.from = [tx, 0.9, tz]; P.to = [tx + Math.sin(a) * 3.5, 6, tz + Math.cos(a) * 3.5]; P.s = c.T; P.d = gap - 0.18;
        });
      }
      c.at(t0 + n * gap, () => { P.from = [px, py, pz]; P.to = [c.cx, 9, c.cz]; P.s = c.T; P.d = 0.6; });
    } },
  bear_traps: { name: 'Net Launcher', icon: ['net'], mul: 0.6, aoe: '3.6 m net · 3 s + snap', type: 'Trap',
    desc: 'Fire a huge spiked net that lands on the spot you aim at. Every pea under it is caught and stuck for 3 seconds while the spikes keep cutting them, then you yank the net tight and drag them all together.',
    run(c) {
      const [px, pz] = c.aim(c.L(10), 3), R = c.A(3.6), fly = 0.35, dur = 3, x0 = c.cx, z0 = c.cz, yaw = Math.atan2(px - x0, pz - z0);
      c.anim('shoot', { dur: 0.4 }); c.lock(0.4, 0); c.sfx('twang'); c.sfx('whoosh');
      const net = netMesh(R);
      c.obj(net, fly + dur + 0.5, (dt, k, t) => {
        const u = Math.min(1, t / fly), snap = sm(fly + dur, fly + dur + 0.2, t), s = lerp(0.2, 1, u) * lerp(1, 0.3, snap) * (t > fly + dur + 0.3 ? Math.max(0.01, 1 - (t - fly - dur - 0.3) / 0.2) : 1);
        net.position.set(lerp(x0, px, u), lerp(1.4, 0, u) + Math.sin(u * PI) * 2.5 + (u >= 1 ? Math.sin(t * 9) * 0.05 : 0), lerp(z0, pz, u)); net.rotation.y = yaw + (1 - u) * 6; net.scale.set(s, u < 1 ? s : 1 + 0.4 * snap, s);
      });
      c.at(fly, () => { c.deal(c.circle(px, pz, R), 0.6, { kb: -2, stun: dur, from: [px, pz] }); c.fx.burst('dust', px, 0.2, pz, { n: 12, scale: 1.3 }); c.sfx('trap', px, pz, 0.7); c.shake(0.3); });
      for (let i = 0; i < 8; i++) c.at(fly + 0.3 + i * 0.35, () => { const L = c.circle(px, pz, R); if (L.length) { c.deal(L, 0.4, { kb: 0, noExtra: i % 3 !== 0 }); for (const e of L) c.fx.burst('bleed', e.x, 0.8, e.z, { n: 3 }); } if (i % 2 === 0) c.sfx('stab', px, pz, 0.4); });
      c.at(fly + dur + 0.12, () => { const L = c.circle(px, pz, R * 1.1); c.deal(L, 1.6, { kb: -12, up: 2, from: [px, pz] }); c.ring(px, pz, R * 1.1, { r0: R * 1.1, cols: HUNT, dur: 0.3 }); c.fx.burst('sparks', px, 0.8, pz, { n: 14 }); c.shake(0.4); c.sfx('trap', px, pz); c.sfx('slam', px, pz, 0.5); });
    } },
  ballista: { name: 'Sky Splitter', icon: ['splitter'], mul: 5.0, aoe: '18 m line · 3 m wide + eruption', type: 'Line',
    desc: 'Draw the bow with all your strength for a moment. A giant glowing arrow splits the air in an 18 m line through every pea, and the ground it flew over cracks open and erupts behind it.',
    run(c) {
      c.anim('charge', { dur: 0.85 }); c.lock(1.3, 0); c.sfx('charge');
      const big = new THREE.Group(), glow = mk(SPH, glw(HUNT[1], HUNT[0], 0.8), 0.6, 0.6, 2.6, 0, 0, 0.6); big.add(arrowMesh(4, HUNT[1]), glow);
      let fired = false, x0 = c.cx, z0 = c.cz, ex = x0, ez = z0, yaw = c.yaw;
      c.obj(big, 1.3, (dt, k, t) => {
        if (!fired) { yaw = c.yawNow; const [dx, dz] = dirOf(yaw); big.position.set(c.cx + dx * 1.2, 1.3, c.cz + dz * 1.2); big.rotation.y = yaw; big.scale.setScalar(Math.min(1, t / 0.6)); fade(big, 0.6 + 0.4 * Math.sin(t * 30));
          for (let i = 0, n = c.fx.n(3); i < n; i++) { const a = rand(0, TAU), r = rand(1.5, 3); c.fx.spawn({ x: big.position.x + Math.sin(a) * r, y: 1.3 + rand(-1, 1.5), z: big.position.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 3, vz: -Math.cos(a) * r * 3, vy: 0, life: 0.3, s0: 0.2, s1: 0.04, col: HUNT[i % 2], f: PF.spark }); } }
        else { const u = Math.min(1, (t - 0.85) / 0.28); big.position.set(lerp(x0, ex, u), 1.3, lerp(z0, ez, u)); if (u >= 1) big.scale.setScalar(Math.max(0.01, 1 - (t - 1.13) / 0.15)); }
      });
      c.at(0.85, () => {
        fired = true; const [dx, dz] = dirOf(yaw); x0 = c.cx + dx * 1.2; z0 = c.cz + dz * 1.2; [ex, ez] = c.reach(x0 + dx * c.L(18), z0 + dz * c.L(18), x0, z0);
        c.anim('shoot', { dur: 0.36 }); c.streak(x0, z0, ex, ez, { w: 3.2, dur: 0.55, cols: HUNT, a: 2.2, y: 1.3 }); c.flash(HUNT[1], 0.18); c.stop(0.08); c.shake(0.7); c.sfx('twang'); c.sfx('surge'); c.sfx('arrow', ex, ez);
        c.deal(c.line(x0, z0, ex, ez, c.A(3)), 5.0, { kb: 10, up: 2, heavy: true, fromE: e => { const [qx, qz] = onSeg(e.x, e.z, x0, z0, ex, ez); return [qx - dx * 2, qz - dz * 2]; } });
      });
      c.at(1.35, () => {
        const pts = [], n = Math.max(4, Math.round(Math.hypot(ex - x0, ez - z0) / 1.3));
        for (let i = 0; i <= n; i++) pts.push([lerp(x0, ex, i / n) + rand(-0.4, 0.4), lerp(z0, ez, i / n) + rand(-0.4, 0.4)]);
        c.spikes(pts, { col: '#5a4a3a', glow: HUNT[1], h: 1.6, r: 0.45, dur: 0.9 }); for (let i = 0; i <= n; i += 2) c.fx.pillar({ x: pts[i][0], z: pts[i][1], r: 0.9, h: 6, dur: 0.45, col: HUNT[1], rim: HUNT[0] });
        c.deal(c.line(x0, z0, ex, ez, c.A(3)), 3.6, { kb: 3, up: 8, from: [x0, z0] }); c.shake(0.6); c.sfx('explode', (x0 + ex) / 2, (z0 + ez) / 2, 0.8); c.sfx('slam', (x0 + ex) / 2, (z0 + ez) / 2, 0.6);
      });
    } }
});

// =================== Magnet Gauntlets (pull and push) ===================
// magnetic rings closing in (or flying out) in red and blue, with sparks
function magRings(c, x, z, r, inward = true) {
  for (let i = 0; i < 2; i++) c.fx.ring({ x, z, y: 0.15 + i * 0.3, r0: inward ? r : 0.4, r1: inward ? 0.4 : r, dur: 0.4 + i * 0.08, cols: i ? ['#ffffff', '#4a7aff', '#1a2a8a'] : ['#ffffff', '#ff4a4a', '#8a1a1a'], flash: false });
  for (let i = 0, n = c.fx.n(10); i < n; i++) { const a = rand(0, TAU), rr = inward ? r : 0.5, v = (inward ? -1 : 1) * rand(6, 10); c.fx.spawn({ x: x + Math.sin(a) * rr, y: rand(0.3, 1.6), z: z + Math.cos(a) * rr, vx: Math.sin(a) * v, vz: Math.cos(a) * v, life: Math.min(0.5, r / Math.abs(v)), s0: 0.18, s1: 0.04, col: i % 2 ? MAG[1] : MAG[2], f: PF.spark }); }
}
function cageMesh(R) {
  const g = new THREE.Group(), iron = T('#7a7e8a', { emissive: '#2a3a5a', ei: 0.3 }), spikeM = T('#c8ccd8', { emissive: '#5a6a8a', ei: 0.3 }), spikes = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU; g.add(mk(CYL, iron, 0.09, 3.2, 0.09, Math.sin(a) * R, 1.6, Math.cos(a) * R));
    const s = new THREE.Group(), cone = mk(CONE, spikeM, 0.13, 0.8, 0.13, 0, 0, 0.4); cone.rotation.x = PI / 2; s.add(cone); s.position.set(Math.sin(a) * R, 0.7 + (i % 3) * 0.35, Math.cos(a) * R); s.rotation.y = a + PI; g.add(s); spikes.push(s);
  }
  for (const y of [0.1, 3.2]) { const t = mk(TOR, iron, R, R, 2.2); t.rotation.x = PI / 2; t.position.y = y; g.add(t); }
  g.traverse(o => { o.castShadow = true; }); g.userData.spikes = spikes;
  return g;
}
Object.assign(NEW_ABIL, {
  mag_pulse: { name: 'Magnet Pulse', slot: 'B', basic: true, elem: 'shock', cd: 0, mul: 0.6, desc: 'The ground slam sends out a magnetic pulse that pulls every pea within 4.5 m in toward you.',
    run(c) { const r = c.A(4.5); c.deal(c.circle(c.cx, c.cz, r), 0.6, { kb: -8, from: [c.cx, c.cz] }); magRings(c, c.cx, c.cz, r, true); c.sfx('magnet', c.cx, c.cz, 0.6); } },
  magnet_pull: { name: 'Magnet Pull', slot: 'E', elem: 'shock', cd: 5, mul: 1.5, aoe: '80° cone · 10 m pull + 3 m blast', type: 'Pull', icon: ['magnet', 'shock'],
    desc: 'Thrust both magnets forward and rip every pea in a 10 m cone toward you, then slam them together in front of you with a stunning magnetic blast.',
    run(c) {
      c.anim('thrust', { dur: 0.45 }); c.lock(0.7, 0); c.sfx('magnet');
      const yaw = c.yaw, [fx, fz] = c.fwd(1.9, yaw, c.cx, c.cz);
      c.at(0.1, () => {
        const L = c.arc(c.cx, c.cz, yaw, 80, c.L(10));
        L.forEach((e, i) => c.deal([e], 0.3, { kb: -Math.min(70, Math.max(0, Math.hypot(e.x - fx, e.z - fz) - 0.8) * 7.5), from: [fx, fz], noExtra: i > 0 }));
        for (let i = 0; i < 7; i++) { const a = yaw + (i / 6 - 0.5) * 1.4, [x1, z1] = c.fwd(c.L(10), a, c.cx, c.cz); c.streak(x1, z1, fx, fz, { w: 0.45, dur: 0.4, cols: i % 2 ? ['#ffffff', '#4a7aff', '#1a2a8a'] : ['#ffffff', '#ff4a4a', '#8a1a1a'], y: 1.0 }); }
        magRings(c, fx, fz, c.L(5), true);
      });
      c.at(0.5, () => { const r = c.A(3); c.deal(c.circle(fx, fz, r), 1.5, { kb: 7, stun: 0.9, from: [fx, fz] }); c.boom(fx, fz, r, { cols: MAG, shake: 0.45 }); c.fx.burst('shock', fx, 1, fz, { n: 10 }); c.sfx('zap', fx, fz); c.sfx('slam', fx, fz, 0.6); });
    } },
  polarity: { name: 'Polarity', slot: 'R', elem: 'shock', cd: 10, mul: 0.55, aoe: 'Up to 12 peas · 8 m · 6 crashes', type: 'Multi target', icon: ['polarity', 'shock'],
    desc: 'Charge up to 12 peas around you, half plus and half minus. Six times in a row every pea is yanked into the nearest pea with the opposite charge and they crash together, then every charge blows up.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(0.45, 0.3); c.sfx('magnet');
      const L = c.nearest(c.cx, c.cz, c.A(8), 12), n = 6, gap = 0.42, t0 = 0.5, tb = t0 + n * gap + 0.05;
      if (!L.length) { magRings(c, c.cx, c.cz, c.A(8), false); return; }
      const plus = new Map(L.map((e, i) => [e.id, i % 2 === 0]));
      L.forEach((e, i) => {
        const m = chargeMesh(plus.get(e.id));
        c.at(0.15 + i * 0.02, () => { c.fx.burst('shock', e.x, 1.5, e.z, { n: 4 }); c.obj(m, tb - 0.15, (dt, k, t) => { if (!alive(e) && t > 0.1) return false; m.position.set(e.x, ey(e) + 1.35 + Math.sin(t * 6 + i) * 0.1, e.z); m.rotation.y = t * 3; m.scale.setScalar(Math.min(1, t / 0.15)); }); });
      });
      for (let k = 0; k < n; k++) c.at(t0 + k * gap, () => {
        const A = L.filter(alive); let first = true;
        for (const e of A) {
          const P = plus.get(e.id), O = A.filter(o => plus.get(o.id) !== P), o = O.sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0];
          const ox = o ? o.x : c.cx, oz = o ? o.z : c.cz, d = Math.hypot(ox - e.x, oz - e.z);
          c.deal([e], 0.55, { kb: -Math.min(45, Math.max(0, d * 0.5 - 0.5) * 7.5), from: [ox, oz], noExtra: !first }); first = false;
          if (P && o) c.fx.bolt({ x: e.x, y: 1.2, z: e.z }, { x: ox, y: 1.2, z: oz }, { cols: MAG, w: 0.25, dur: 0.2 });
          if (d < 2.4) c.fx.burst('sparks', (e.x + ox) / 2, 1, (e.z + oz) / 2, { n: 4, cols: MAG });
        }
        c.sfx('zap', c.cx, c.cz, 0.6); c.sfx('magnet', c.cx, c.cz, 0.3);
      });
      c.at(tb, () => { const A = L.filter(alive); A.forEach((e, i) => { const r = c.A(1.8); c.boom(e.x, e.z, r, { cols: plus.get(e.id) ? ['#ffffff', '#ff4a4a', '#8a1a1a'] : ['#ffffff', '#4a7aff', '#1a2a8a'], dome: i < 4, shake: 0.2 }); c.deal(c.circle(e.x, e.z, r), 1.3, { kb: 6, up: 2, from: [e.x, e.z], noExtra: i > 0 }); }); c.sfx('explode', c.cx, c.cz, 0.7); });
    } },
  scrap_storm: { name: 'Scrap Storm', slot: 'T', elem: 'shock', cd: 15, mul: 0.4, aoe: '18 pieces · 4.2 m · 3.5 s + 12 shots', type: 'AOE', icon: ['scrap', 'shock'],
    desc: 'Pull scrap metal out of the ground into a storm of nuts, bolts and gears that circles around you for 3.5 seconds and shreds every pea it touches. At the end you fire all the scrap at the nearest peas.',
    run(c) {
      c.anim('raise', { dur: 0.5 }); c.lock(0.4, 0.5); c.sfx('magnet');
      const N = 18, dur = 3.5, g = new THREE.Group(), bits = [], Ro = c.A(4.2), Ri = c.A(1.2);
      for (let i = 0; i < N; i++) { const m = scrapMesh(i); m.scale.setScalar(1.3); g.add(m); bits.push({ m, a: i / N * TAU, r: rand(0.5, 0.95), y: rand(0.5, 2.3), sp: rand(0.85, 1.2) }); }
      c.at(0.1, () => { magRings(c, c.cx, c.cz, Ro, true); c.fx.burst('debris', c.cx, 0.2, c.cz, { n: 10 }); c.obj(g, dur + 0.05, (dt, k, t) => {
        g.position.set(c.cx, 0, c.cz); const rise = Math.min(1, t / 0.4);
        bits.forEach(b => { const a = b.a + t * 3.4 * b.sp, r = lerp(Ri, Ro, b.r) * rise; b.m.position.set(Math.sin(a) * r, b.y * rise, Math.cos(a) * r); b.m.rotation.x += dt * 6; b.m.rotation.y += dt * 4; });
        if (Math.random() < 0.5 * c.fx.q) { const b = bits[(Math.random() * N) | 0]; c.fx.spawn({ x: c.cx + b.m.position.x, y: b.m.position.y, z: c.cz + b.m.position.z, vy: rand(0, 1), life: 0.3, s0: 0.15, s1: 0.02, col: MAG[(Math.random() * 3) | 0], f: PF.spark }); }
      }); });
      for (let i = 0; i < 9; i++) c.at(0.5 + i * 0.36, () => {
        const L = c.circle(c.cx, c.cz, Ro).filter(e => Math.hypot(e.x - c.cx, e.z - c.cz) > Ri * 0.6);
        if (L.length) { c.deal(L, 0.4, { kb: 3, noExtra: i % 3 !== 0, fromE: e => { const a = Math.atan2(e.x - c.cx, e.z - c.cz) - 0.6; return [c.cx + Math.sin(a) * 0.5, c.cz + Math.cos(a) * 0.5]; } }); for (const e of L) c.fx.burst('sparks', e.x, 1, e.z, { n: 3, cols: MAG }); }
        if (i % 2 === 0) c.sfx('whirr', c.cx, c.cz, 0.6);
      });
      c.at(0.1 + dur, () => {
        const T2 = c.nearest(c.cx, c.cz, c.L(13), 6); c.sfx('magnet'); c.sfx('gunshot', null, null, 0.5);
        for (let i = 0; i < 12; i++) { const e = T2.length ? T2[i % T2.length] : null, a = e ? Math.atan2(e.x - c.cx, e.z - c.cz) + rand(-0.15, 0.15) : i / 12 * TAU, b = bits[i];
          c.proj({ mesh: scrapMesh(i), x: c.cx + b.m.position.x, z: c.cz + b.m.position.z, y: 1.2, yaw: a, speed: 26, range: c.L(13), r: c.A(0.8), mul: 0.75, kb: 4, pierce: 2, home: 4, tgt: e, spin: 2, cols: MAG }); }
      });
    } }
});
Object.assign(NEW_EVO, {
  magnet_pull: { name: 'Magnet Rush', icon: ['rush'], mul: 2.0, aoe: '10 m dash + 4 m repel blast', type: 'Dash',
    desc: 'Lock onto the farthest pea within 10 m and let the magnets drag you to it at full speed, smashing every pea on the way. When you arrive the poles flip and a repel blast throws everything around you far away.',
    run(c) {
      const F = c.foes().map(e => [e, Math.hypot(e.x - c.cx, e.z - c.cz)]).filter(a => a[1] < c.L(10.5)).sort((a, b) => b[1] - a[1]), lock = c.tgt && F.find(a => a[0].id === c.tgt), far = lock ? lock[0] : F.length ? F[0][0] : null;
      const yaw = far ? Math.atan2(far.x - c.cx, far.z - c.cz) : c.yaw, [dx, dz] = dirOf(yaw), d = far ? Math.max(1, Math.hypot(far.x - c.cx, far.z - c.cz) - 1.1) : c.L(8), x0 = c.cx, z0 = c.cz, [tx, tz] = c.reach(x0 + dx * d, z0 + dz * d, x0, z0);
      c.face(yaw); c.anim('dash', { dur: 0.4 }); c.dash(tx, tz, 0.28); c.iframes(0.5); c.lock(0.62, 0); c.sfx('magnet'); c.sfx('dash');
      c.at(0.04, () => {
        c.streak(x0, z0, tx, tz, { w: 1.8, dur: 0.4, cols: MAG }); c.fx.bolt({ x: x0, y: 1, z: z0 }, { x: tx, y: 1, z: tz }, { cols: MAG, w: 0.3, dur: 0.3 });
        c.deal(c.line(x0, z0, tx, tz, c.A(2.2)), 2.0, { kb: 8, fromE: e => { const [qx, qz] = onSeg(e.x, e.z, x0, z0, tx, tz); return [qx, qz]; } });
      });
      c.at(0.32, () => {
        const r = c.A(4); c.deal(c.circle(tx, tz, r), 3.0, { kb: 16, up: 4, heavy: true, from: [tx, tz] }); c.boom(tx, tz, r, { cols: MAG, shake: 0.6 }); magRings(c, tx, tz, r * 1.3, false);
        c.stop(0.06); c.sfx('zap', tx, tz); c.sfx('explode', tx, tz, 0.6);
      });
    } },
  polarity: { name: 'Iron Maiden', icon: ['cage'], mul: 0.7, aoe: '3.2 m cage · 7 stabs + blast', type: 'Trap',
    desc: 'Pull a cage of iron spikes out of the ground around the spot you aim at. The peas inside are locked in, the spikes stab inward again and again, then the cage blows apart.',
    run(c) {
      const [px, pz] = c.aim(c.L(8), 2.5), R = c.A(3.2), ts = 0.6, gap = 0.27, n = 7, tb = ts + n * gap + 0.15;
      c.anim('slam', { dur: 0.62 }); c.lock(0.6, 0); c.sfx('magnet');
      const cage = cageMesh(R), spikes = cage.userData.spikes;
      c.at(0.25, () => c.obj(cage, tb - 0.25 + 0.7, (dt, k, t) => {
        const T2 = t + 0.25, up = Math.min(1, t / 0.2), out = Math.max(0, T2 - tb);
        cage.position.set(px, -3.2 * (1 - up), pz); cage.scale.set(1 + out * 2.5, 1, 1 + out * 2.5); if (out > 0.4) cage.scale.multiplyScalar(Math.max(0.01, 1 - (out - 0.4) / 0.3));
        let st = 0; for (let i = 0; i < n; i++) { const q = T2 - (ts + i * gap) + 0.08; if (q > 0 && q < 0.2) st = Math.max(st, Math.sin(q / 0.2 * PI)); }
        spikes.forEach((s, i) => { s.children[0].position.z = 0.4 + st * R * 0.55; });
      }));
      c.at(0.3, () => { c.deal(c.circle(px, pz, R), 0.8, { kb: -4, stun: tb - 0.3, from: [px, pz] }); c.fx.burst('debris', px, 0.2, pz, { n: 10 }); c.shake(0.35); c.sfx('slam', px, pz, 0.7); c.sfx('clang', px, pz, 0.5); });
      for (let i = 0; i < n; i++) c.at(ts + i * gap, () => { const L = c.circle(px, pz, R); if (L.length) { c.deal(L, 0.7, { kb: 0, noExtra: i % 3 !== 0 }); for (const e of L) c.fx.burst('sparks', e.x, 1, e.z, { n: 4, cols: MAG }); } c.sfx('stab', px, pz, 0.6); if (i % 2 === 0) c.sfx('clang', px, pz, 0.3); });
      c.at(tb, () => { const r = R * 1.35; c.deal(c.circle(px, pz, r), 2.2, { kb: 12, up: 4, heavy: true, from: [px, pz] }); c.boom(px, pz, r, { cols: MAG, shake: 0.7 }); magRings(c, px, pz, r * 1.4, false); c.fx.burst('debris', px, 0.5, pz, { n: 12 }); c.stop(0.06); c.sfx('explode', px, pz); c.sfx('zap', px, pz); });
    } },
  scrap_storm: { name: 'Iron Meteor', icon: ['ironball'], mul: 6.0, aoe: '6 m impact + 16 shrapnel shots', type: 'AOE',
    desc: 'Rip every piece of scrap out of the ground and crush it into a giant iron ball over your head. Hurl it at the spot you aim at: it drags the peas in while it falls, smashes down and bursts into shrapnel that flies everywhere.',
    run(c) {
      const [px, pz] = c.aim(c.L(10), 4), R = c.A(6), tt = 0.95, fly = 0.55, ti = tt + fly;
      c.anim('raise', { dur: 0.95 }); c.lock(1.2, 0); c.sfx('magnet'); c.sfx('charge', null, null, 0.6);
      for (let i = 0; i < 20; i++) { const m = scrapMesh(i), a = rand(0, TAU), r = rand(3, 6.5), sx = c.cx + Math.sin(a) * r, sz = c.cz + Math.cos(a) * r, d0 = i * 0.02;
        c.at(d0, () => c.obj(m, 0.62 - d0, (dt, k, t) => { const u = sm(0, 0.55 - d0, t); m.position.set(lerp(sx, c.cx, u), lerp(0.2, 5, u) + Math.sin(u * PI) * 1.5, lerp(sz, c.cz, u)); m.rotation.x += dt * 9; m.scale.setScalar(1.3 * (1 - u * 0.6)); })); }
      const ball = new THREE.Group(), core = mk(ROCK, T('#5a5e6a', { emissive: '#2a3a6a', ei: 0.35 }), 1.5), aura = mk(SPH, glw(MAG[2], MAG[0], 0.5), 2.1);
      ball.add(core, aura); for (let i = 0; i < 14; i++) { const s = scrapMesh(i), a = i * 2.4, e = (i / 14 - 0.5) * 2.6; s.position.set(Math.cos(a) * Math.cos(e) * 1.45, Math.sin(e) * 1.45, Math.sin(a) * Math.cos(e) * 1.45); s.scale.setScalar(1.4); ball.add(s); }
      let bx = c.cx, bz = c.cz;
      c.at(0.55, () => c.obj(ball, ti - 0.55 + 0.05, (dt, k, t) => {
        const T2 = t + 0.55; if (T2 < tt) { bx = c.cx; bz = c.cz; ball.position.set(bx, 5 + Math.sin(T2 * 8) * 0.1, bz); ball.scale.setScalar(Math.min(1, t / 0.3)); }
        else { const u = Math.min(1, (T2 - tt) / fly); ball.position.set(lerp(bx, px, u), lerp(5, 1.2, u) + Math.sin(u * PI) * 3, lerp(bz, pz, u)); }
        ball.rotation.x += dt * 4; ball.rotation.y += dt * 3; fade(ball, 0.7 + 0.3 * Math.sin(T2 * 20));
      }));
      c.at(tt, () => { c.anim('throw', { dur: 0.45 }); c.sfx('whoosh'); c.fx.decal({ x: px, z: pz, r: R, dur: fly, col: MAG[1] }); });
      for (let i = 0; i < 2; i++) c.at(tt + 0.1 + i * 0.22, () => { const L = c.circle(px, pz, c.A(7.5)); L.forEach((e, j) => c.deal([e], 0.3, { kb: -Math.min(40, Math.max(0, Math.hypot(e.x - px, e.z - pz) - 1) * 4), from: [px, pz], noExtra: true })); magRings(c, px, pz, c.A(7.5), true); });
      c.at(ti, () => {
        c.deal(c.circle(px, pz, R), 6.0, { kb: 12, up: 6, heavy: true, from: [px, pz] }); c.boom(px, pz, R, { cols: MAG, shake: 1.0 }); c.fx.burst('debris', px, 0.3, pz, { n: 16, scale: 1.6 }); c.fx.burst('dust', px, 0.2, pz, { n: 16, scale: 1.8 });
        c.flash(MAG[1], 0.18); c.stop(0.09); c.sfx('slam', px, pz); c.sfx('explode', px, pz);
        for (let i = 0; i < 16; i++) c.proj({ mesh: scrapMesh(i), x: px, z: pz, y: 1.0, yaw: i / 16 * TAU, speed: 22, range: c.L(9), r: c.A(0.8), mul: 0.8, kb: 5, pierce: 2, spin: 2.5, cols: MAG });
      });
    } }
});

// =================== the ultimates (V) ===================
// Their films are in cinematic.js. mul is before the ultimate damage factor (abilities.js).
export const NEW_ULTS = {
  leviathan: { name: 'Leviathan', mul: 15, r: 11, elem: 'water', icon: ['serpent', 'water'], desc: 'The ground turns into a dark whirlpool and a giant sea serpent rises out of it. Geysers burst up under every pea, then the serpent crashes down on all of them in a huge splash.' },
  royal_flush: { name: 'Royal Flush', mul: 16, r: 11, elem: 'normal', icon: ['crown', 'normal'], desc: 'Deal yourself the best hand there is. Five giant cards (10, J, Q, K and A) slam down around the peas, flip over one by one, spin through every pea and crash together under a golden crown.' },
  zero_hour: { name: 'Zero Hour', mul: 16, r: 12, elem: 'time', icon: ['zerohour', 'time'], desc: 'Stop time. The world turns gold and still, a giant clock rises behind you and you cut every frozen pea one after another. When the clock strikes twelve, every cut lands at once.' },
  arrow_storm: { name: 'Arrow Storm', mul: 15, r: 12, elem: 'bleed', icon: ['volley', 'bleed'], desc: 'Leap high into the air and fire a volley into the clouds. It comes back down as a storm of arrows that pins every pea within 12 m, then one giant arrow finishes them.' },
  magnetar: { name: 'Magnetar', mul: 15, r: 12, elem: 'shock', icon: ['magstar', 'shock'], desc: 'Become a living magnetic star. Every pea within 12 m is ripped toward you and spun around you in a ring, then the star collapses and blasts them all away.' }
};
// weapon level 20: the encore at the end of the film (styles are the STRIKE list in cinematic.js)
export const NEW_EVOLVE_V = {
  leviathan: { name: 'Tsunami', style: 'geysers', el: 'water', desc: 'Encore: geysers of sea water burst up under every pea and throw it into the air.' },
  royal_flush: { name: 'Jackpot', style: 'cards', el: 'normal', cols: GOLD, desc: 'Encore: a giant golden card drops out of the sky onto every pea.' },
  zero_hour: { name: 'End of Time', style: 'clocks', el: 'time', desc: 'Encore: a clock appears over every pea, strikes twelve and shatters.' },
  arrow_storm: { name: 'Falling Sky', style: 'arrows', el: 'bleed', cols: HUNT, desc: 'Encore: giant arrows fall out of the sky and pin every pea to the ground.' },
  magnetar: { name: 'Pulsar', style: 'nova', el: 'shock', cols: MAG, desc: 'Encore: a pulse of magnetic force bursts on every pea.' }
};
// the props the films use
export { bubble, whaleMesh, clockMesh, arrowMesh, hatMesh, scrapMesh, tentacleMesh, poseTentacle, hourglassMesh, hawkMesh, gearMesh, CARD, HUNT, MAG, GOLD, SUITS };
