// Bean creatures: farm animals that are beans too. Moo, Fluff and Oink beans lie on four stubby legs,
// Cluck beans stand on two, Quack beans paddle in the pond, Glow-Bug beans fly at night and the Sprout
// Spirit floats around the field. They wander, eat, sleep, love being petted and drop their products.
// Also the troublemakers for events: crow beans and the mole bean.
import { THREE, T, clamp, damp, dampAngle, rand, pick, canvasTex, fxLayer } from './engine.js';
import { beanGeometry } from './bean.js';
import { CREATURES, ITEMS } from './data.js';
import { PEN, POND, FIELD0 } from './world.js';

const EYE = { w: new THREE.SphereGeometry(1, 14, 10), i: new THREE.SphereGeometry(1, 12, 8) };
const WHITE = T('#ffffff'), IRIS = T('#20232f'), INK = T('#1b2233'), SHINE = new THREE.MeshBasicMaterial({ color: 0xffffff });
function eye(s = 1) {
  const g = new THREE.Group();
  const w = new THREE.Mesh(EYE.w, WHITE); w.scale.set(0.09 * s, 0.11 * s, 0.05 * s); g.add(w);
  const i = new THREE.Mesh(EYE.i, IRIS); i.scale.set(0.06 * s, 0.075 * s, 0.03 * s); i.position.z = 0.03 * s; g.add(i);
  const sh = new THREE.Mesh(EYE.i, SHINE); sh.scale.set(0.02 * s, 0.022 * s, 0.01 * s); sh.position.set(-0.018 * s, 0.025 * s, 0.06 * s); fxLayer(sh); g.add(sh);
  return g;
}
function spotsTex(c1, c2, n = 7) {
  return canvasTex(128, 64, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse((i * 41) % w, (i * 23 + 10) % h, 9 + (i % 3) * 4, 6 + (i % 2) * 4, i, 0, 7); g.fill(); } });
}
const mesh = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };

// build a creature model: returns { root, body, legs[], head, tail, wings[], parts }
export function creatureModel(type) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const R = { root, body, legs: [], wings: [], tail: null, eyes: [] };
  const lying = ['moo', 'fluff', 'oink', 'quack', 'glow'].includes(type);
  const C = CREATURES[type] || { col: '#2b2a36' };
  let mat = T(C.col), geoOpts = { H: 1.1, rb: 0.42, rt: 0.38, bend: 0.06 };
  if (type === 'moo') mat = new THREE.MeshToonMaterial({ map: spotsTex('#ffffff', '#2b2a36'), gradientMap: T('#fff').gradientMap });
  if (type === 'oink') geoOpts = { H: 1.0, rb: 0.42, rt: 0.4, bend: 0.04 };
  if (type === 'quack') geoOpts = { H: 0.75, rb: 0.3, rt: 0.26, bend: 0.05 };
  if (type === 'glow') geoOpts = { H: 0.55, rb: 0.2, rt: 0.17, bend: 0.04 };
  if (type === 'cluck') geoOpts = { H: 0.7, rb: 0.3, rt: 0.27, bend: 0.05 };
  if (type === 'spirit') { geoOpts = { H: 0.9, rb: 0.34, rt: 0.3, bend: 0.05 }; mat = T('#bff5c9', { opacity: 0.85, emissive: '#3ad89a', ei: 0.35 }); }
  if (type === 'crow') { geoOpts = { H: 0.62, rb: 0.26, rt: 0.23, bend: 0.05 }; }
  if (type === 'mole') { geoOpts = { H: 0.7, rb: 0.3, rt: 0.26, bend: 0.04 }; mat = T('#8a5a3a'); }
  const geo = beanGeometry(geoOpts, 24, 18), H = geoOpts.H;
  const b = new THREE.Mesh(geo, mat); b.castShadow = true; R.bodyMesh = b;
  if (lying) {
    // the bean lies along z: its "top" becomes the head end (front)
    b.rotation.x = Math.PI / 2; b.position.set(0, (geoOpts.rb) + 0.18, -H / 2);
    body.add(b);
    const fz = H / 2 - 0.02, fy = geoOpts.rb + 0.25;
    for (const s of [-1, 1]) { const e = eye(type === 'glow' ? 0.7 : type === 'quack' ? 0.8 : 1); e.position.set(s * geoOpts.rt * 0.45, fy + 0.05, fz - 0.05); e.rotation.y = s * 0.35; body.add(e); R.eyes.push(e); }
    // four stubby legs (quack and glow have none / tiny)
    if (type !== 'quack' && type !== 'glow') for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const l = new THREE.Group(); l.position.set(x * 0.2, 0.25, z * H * 0.28); body.add(l);
      l.add(mesh(new THREE.CapsuleGeometry(0.075, 0.12, 3, 8), type === 'fluff' ? T('#3a3440') : type === 'oink' ? T('#f08aa8') : T('#e8e0d8'), 0, -0.1, 0));
      R.legs.push(l);
    }
    if (type === 'moo') {
      body.add(mesh(new THREE.SphereGeometry(0.17, 12, 8), T('#ffb3c6'), 0, fy - 0.15, fz + 0.04, 1.2, 0.8, 0.7));
      for (const s of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.025, 6, 5), INK, s * 0.06, fy - 0.15, fz + 0.16)); body.add(mesh(new THREE.ConeGeometry(0.05, 0.16, 6), T('#f2e4c8'), s * 0.2, fy + 0.3, fz - 0.2)); const ear = mesh(new THREE.SphereGeometry(0.09, 8, 6), T('#f6f0e8'), s * 0.36, fy + 0.15, fz - 0.25, 1.4, 0.6, 0.8); ear.rotation.z = s * 0.4; body.add(ear); }
      body.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), T('#ffcc33'), 0, fy - 0.33, fz - 0.15));
    }
    if (type === 'fluff') {
      const wool = T('#f8f4ee');
      for (let i = 0; i < 16; i++) { const a = i * 2.4, zz = -H / 2 + 0.15 + (i / 16) * (H - 0.35); body.add(mesh(new THREE.IcosahedronGeometry(0.2, 1), wool, Math.cos(a) * 0.3, fy - 0.05 + Math.sin(a) * 0.2 + 0.1, zz)); }
      body.add(mesh(new THREE.IcosahedronGeometry(0.22, 1), wool, 0, fy + 0.32, fz - 0.2));
      b.material = T('#3a3440');
      for (const s of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(0.08, 8, 6), T('#3a3440'), s * 0.33, fy + 0.12, fz - 0.15, 1.5, 0.5, 0.7); body.add(ear); }
    }
    if (type === 'oink') {
      body.add(mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.1, 14), T('#ff8fb0'), 0, fy - 0.12, fz + 0.05, 1, 1, 1)).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.025, 6, 5), INK, s * 0.04, fy - 0.12, fz + 0.11)); const ear = mesh(new THREE.ConeGeometry(0.1, 0.16, 4), T('#ff9ab8'), s * 0.22, fy + 0.3, fz - 0.15); ear.rotation.z = -s * 0.4; body.add(ear); }
      const tail = mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12, Math.PI * 1.6), T('#ff9ab8'), 0, fy + 0.05, -H / 2 - 0.05); body.add(tail); R.tail = tail;
    }
    if (type === 'quack') {
      body.add(mesh(new THREE.SphereGeometry(0.1, 10, 6), T('#ffa531'), 0, fy - 0.08, fz + 0.06, 1.3, 0.35, 1.4));
      for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.16, 10, 6), T('#e8e8e8'), s * 0.27, fy - 0.08, -0.05, 0.3, 0.5, 1); body.add(w); R.wings.push(w); }
    }
    if (type === 'glow') {
      const bulb = mesh(new THREE.SphereGeometry(0.15, 10, 8), T('#eaff7a', { emissive: '#d8ff4a', ei: 1.2 }), 0, fy - 0.1, -H / 2 + 0.02); body.add(bulb); R.bulb = bulb;
      for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.2, 10, 6), T('#dff6ff', { opacity: 0.6 }), s * 0.2, fy + 0.15, -0.02, 1, 0.08, 0.6); body.add(w); R.wings.push(w); }
      for (const s of [-1, 1]) body.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4), INK, s * 0.06, fy + 0.25, fz - 0.05));
    }
    if (type !== 'oink' && type !== 'quack' && type !== 'glow') { const tail = mesh(new THREE.CapsuleGeometry(0.03, 0.18, 3, 6), type === 'fluff' ? T('#f8f4ee') : T('#e8e0d8'), 0, fy - 0.05, -H / 2 - 0.08); tail.rotation.x = -0.7; body.add(tail); R.tail = tail; }
  } else {
    b.position.y = 0.12; body.add(b);
    const pfR = geoOpts.rt, ey = H * 0.66 + 0.12;
    for (const s of [-1, 1]) { const e = eye(type === 'spirit' ? 0.9 : 0.75); e.position.set(s * pfR * 0.42, ey, pfR * 0.95 + 0.02); e.rotation.y = s * 0.3; body.add(e); R.eyes.push(e); }
    for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.1, 0.13, 0); body.add(l); l.add(mesh(new THREE.CapsuleGeometry(0.03, 0.08, 3, 6), type === 'cluck' || type === 'crow' ? T('#ffa531') : mat, 0, -0.06, 0.02)); R.legs.push(l); }
    if (type === 'cluck' || type === 'crow') {
      body.add(mesh(new THREE.ConeGeometry(0.06, 0.14, 8), T('#ffa531'), 0, ey - 0.12, pfR + 0.08)).rotation.x = Math.PI / 2;
      if (type === 'cluck') for (let i = 0; i < 3; i++) body.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), T('#e8423a'), 0, H + 0.12 + (i === 1 ? 0.04 : 0), -0.05 + i * 0.06));
      for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.14, 10, 6), type === 'crow' ? T('#3a3848') : T('#ffd84a'), s * (pfR + 0.06), H * 0.45, -0.02, 0.35, 0.75, 0.8); body.add(w); R.wings.push(w); }
      if (type === 'crow') { b.material = T('#2b2a36'); for (const e of R.eyes) e.children[0].material = T('#fff6d8'); }
    }
    if (type === 'spirit') {
      const st = mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.25, 5), T('#4fae4a'), 0, H + 0.22, 0); body.add(st);
      for (const s of [-1, 1]) { const lf = mesh(new THREE.SphereGeometry(0.12, 8, 6), T('#6cd860'), s * 0.1, H + 0.34, 0, 1, 0.25, 0.55); lf.rotation.z = s * 0.5; body.add(lf); }
    }
    if (type === 'mole') {
      body.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), T('#ff8fb0'), 0, ey - 0.14, pfR + 0.05));
      for (const s of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.08, 8, 6), T('#f0c8a8'), s * 0.3, H * 0.5, 0.2, 1.3, 0.7, 0.5));
    }
  }
  root.traverse(m => { if (m.isMesh && m.layers.mask === 1) m.castShadow = true; });
  return R;
}

// ---------- products on the ground ----------
const DROP_MODEL = {
  egg: () => mesh(new THREE.SphereGeometry(0.16, 12, 8), T('#fff6e8'), 0, 0.2, 0, 0.85, 1.1, 0.85),
  milk: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.32, 10), T('#ffffff'), 0, 0.17, 0)); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.12, 10), T('#ffffff'), 0, 0.38, 0)); g.add(mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), T('#3a7bd5'), 0, 0.45, 0)); return g; },
  wool: () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(mesh(new THREE.IcosahedronGeometry(0.13, 1), T('#f8f4ee'), (i % 2 - 0.5) * 0.15, 0.17 + (i >> 1) * 0.08, (i >> 1) * 0.06)); return g; },
  truffle: () => mesh(new THREE.IcosahedronGeometry(0.15, 0), T('#5a3a2a'), 0, 0.15, 0),
  feather: () => { const m = mesh(new THREE.SphereGeometry(0.12, 8, 6), T('#f4f4f4'), 0, 0.2, 0, 0.5, 0.15, 1.6); m.rotation.y = 0.6; return m; },
  glow_dust: () => mesh(new THREE.IcosahedronGeometry(0.12, 1), T('#eaff7a', { emissive: '#d8ff4a', ei: 1.2 }), 0, 0.25, 0),
  honey: () => mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 10), T('#ffb21a', { emissive: '#7a4a00', ei: 0.3 }), 0, 0.15, 0),
  fertilizer: () => mesh(new THREE.SphereGeometry(0.17, 10, 8), T('#8a6a48'), 0, 0.17, 0, 1, 1.1, 0.9),
  star_fragment: () => mesh(new THREE.OctahedronGeometry(0.2), T('#fff07a', { emissive: '#ffd23a', ei: 1.0 }), 0, 0.3, 0)
};
export function dropModel(item) { const f = DROP_MODEL[item]; if (f) return f(); const C = ITEMS[item]; return mesh(new THREE.SphereGeometry(0.15, 10, 8), T(C?.cat === 'crop' ? '#ff8a26' : '#ffcc33'), 0, 0.18, 0); }

const NAMES = { cluck: ['Nugget', 'Peep', 'Yolko', 'Clucky'], quack: ['Waddles', 'Puddle', 'Quacky'], moo: ['Moolissa', 'Daisy', 'Spot', 'Bessie'], fluff: ['Cotton', 'Puff', 'Woolly', 'Cloud'], oink: ['Truffles', 'Hammy', 'Pinky'], glow: ['Sparky', 'Lumi', 'Blink'], spirit: ['Sprig', 'Willow'] };
export const randomName = type => pick(NAMES[type] || ['Bean']);

export class Creatures {
  constructor(scene, world, S, fx) {
    this.scene = scene; this.world = world; this.S = S; this.fx = fx; this.list = []; this.drops = [];
    for (const c of S.creatures) this.spawn(c);
    for (const d of S.drops) this.addDrop(d, true);
  }
  spawn(c) {
    const M = creatureModel(c.type); this.scene.add(M.root);
    const o = { c, M, pos: new THREE.Vector3(c.x, 0, c.z), yaw: rand(0, 6), target: null, wait: rand(0, 3), t: rand(0, 10), mode: 'idle', hop: 0, happy: 0 };
    this.list.push(o); return o;
  }
  // where this creature can roam
  home(o) {
    const h = CREATURES[o.c.type].home;
    if (h === 'pen') return { x: rand(PEN.x0 + 1.2, PEN.x1 - 1.2), z: rand(PEN.z0 + 2.2, PEN.z1 - 1.2) };
    if (h === 'pond') { const a = rand(0, 6.28), r = rand(0, 0.65); return { x: POND.x + Math.cos(a) * POND.rx * r, z: POND.z + Math.sin(a) * POND.rz * r }; }
    return { x: rand(FIELD0.x - 2, FIELD0.x + 22), z: rand(FIELD0.z - 2, FIELD0.z + 14) };
  }
  addDrop(d, loaded) {
    const m = dropModel(d.item); m.position.set(d.x, this.world.groundY(d.x, d.z), d.z); this.scene.add(m);
    const o = { d, m, t: rand(0, 6), pop: loaded ? 0 : 1 }; this.drops.push(o);
    if (!loaded) { this.S.drops.push(d); this.fx.burst('sparkle', d.x, 0.2, d.z, 6); }
    return o;
  }
  removeDrop(o) { o.m.removeFromParent(); this.drops.splice(this.drops.indexOf(o), 1); const i = this.S.drops.indexOf(o.d); if (i >= 0) this.S.drops.splice(i, 1); }
  pet(o) { o.happy = 2; o.c.pet = this.S.day; o.c.hap = Math.min(100, (o.c.hap || 50) + 10); this.fx.burst('heart', o.pos.x, o.pos.y + 0.8, o.pos.z, 5); o.hop = 1; }
  nearest(x, z, r = 1.8) { let b = null, bd = r; for (const o of this.list) { const d = Math.hypot(o.pos.x - x, o.pos.z - z); if (d < bd) { bd = d; b = o; } } return b; }
  get spirits() { return this.list.filter(o => o.c.type === 'spirit').map(o => o.pos); }

  update(dt, ctx) {
    const S = this.S;
    for (const o of this.list) {
      const C = CREATURES[o.c.type], M = o.M; o.t += dt;
      const asleep = C.night ? !ctx.night && ctx.hours > 7 && ctx.hours < 18 : ctx.night && ctx.hours > 21 || ctx.hours < 5;
      // wander
      let speed = 0;
      if (asleep) { o.target = null; }
      else if (o.target) {
        const dx = o.target.x - o.pos.x, dz = o.target.z - o.pos.z, d = Math.hypot(dx, dz), sp = o.c.type === 'glow' ? 1.6 : o.c.type === 'cluck' ? 1.5 : 1.1;
        if (d < 0.2) { o.target = null; o.wait = rand(2, 6); o.mode = Math.random() < 0.4 ? 'eat' : 'idle'; }
        else { const s = Math.min(d, sp * dt); o.pos.x += dx / d * s; o.pos.z += dz / d * s; o.yaw = dampAngle(o.yaw, Math.atan2(dx, dz), 5, dt); speed = sp; }
      } else { o.wait -= dt; if (o.wait <= 0) { o.target = this.home(o); o.mode = 'walk'; } }
      // keep out of the player's way a little
      const pdx = o.pos.x - ctx.player.x, pdz = o.pos.z - ctx.player.z, pd = Math.hypot(pdx, pdz);
      if (pd < 0.9 && pd > 0.01) { o.pos.x += pdx / pd * (0.9 - pd); o.pos.z += pdz / pd * (0.9 - pd); }
      const flying = o.c.type === 'glow' || o.c.type === 'spirit';
      const gy = this.world.groundY(o.pos.x, o.pos.z);
      o.pos.y = o.c.type === 'quack' ? -0.42 : flying ? gy + (asleep ? 0.3 : 1.2 + Math.sin(o.t * 2) * 0.25) : gy;
      // animate: waddle, nibble grass, sleep, hop with joy
      o.hop = Math.max(0, o.hop - dt * 1.6);
      const hopY = Math.abs(Math.sin(o.hop * Math.PI * 3)) * 0.35 * o.hop;
      M.root.position.set(o.pos.x, o.pos.y + hopY, o.pos.z); M.root.rotation.y = o.yaw;
      const wk = speed > 0 ? Math.sin(o.t * 12) : 0;
      M.legs.forEach((l, i) => l.rotation.x = wk * 0.6 * (i % 2 ? 1 : -1) * (i > 1 ? -1 : 1));
      M.body.rotation.z = wk * 0.06;
      M.body.rotation.x = o.mode === 'eat' && !speed && !asleep ? 0.25 + Math.max(0, Math.sin(o.t * 6)) * 0.15 : asleep ? 0.08 : 0;
      M.body.scale.y = asleep ? 0.88 + Math.sin(o.t * 1.5) * 0.03 : 1 + Math.abs(wk) * 0.04;
      for (const e of M.eyes) e.scale.y = asleep ? 0.12 : (o.t % 4 < 0.12 ? 0.12 : 1);
      if (M.tail) M.tail.rotation.z = Math.sin(o.t * (o.happy > 0 ? 14 : 4)) * 0.4;
      M.wings.forEach((w, i) => w.rotation.z = flying ? Math.sin(o.t * 30) * 0.6 * (i ? 1 : -1) : Math.sin(o.t * 3) * 0.08);
      if (M.bulb) M.bulb.material.emissiveIntensity = ctx.night ? 1.6 : 0.4;
      o.happy = Math.max(0, o.happy - dt);
      if (asleep && Math.random() < dt * 0.35) this.fx.burst('z', o.pos.x, o.pos.y + 0.9, o.pos.z, 1);
      if (o.c.type === 'spirit' && Math.random() < dt * 2) this.fx.burst('magic', o.pos.x, o.pos.y, o.pos.z, 1, { color: '#9ff5c0' });
      if (o.c.type === 'quack' && speed && Math.random() < dt * 3) this.fx.burst('splash', o.pos.x, -0.3, o.pos.z, 1);
      // products: faster when fed today and petted
      if (C.product && !asleep) {
        const fed = S.fedDay === S.day, mine = this.drops.filter(d => d.d.from === o.c.id).length;
        o.c.prod = (o.c.prod || 0) + dt * (fed ? 1 : 0.5) * (o.c.pet === S.day ? 1.25 : 1);
        if (o.c.prod >= C.every && mine < 3) {
          o.c.prod = 0;
          const a = rand(0, 6.28), x = o.pos.x + Math.cos(a) * 0.6, z = o.pos.z + Math.sin(a) * 0.6;
          const d = { item: C.product, x: C.home === 'pond' ? POND.x + POND.rx * 1.15 * Math.cos(a) : x, z: C.home === 'pond' ? POND.z + POND.rz * 1.15 * Math.sin(a) : z, from: o.c.id };
          this.addDrop(d); o.hop = 1;
        }
      }
      o.c.x = o.pos.x; o.c.z = o.pos.z;
    }
    // products bob and wait to be picked up
    for (const d of this.drops) {
      d.t += dt; d.pop = Math.max(0, d.pop - dt * 2);
      d.m.position.y = this.world.groundY(d.d.x, d.d.z) + 0.1 + Math.abs(Math.sin(d.t * 3)) * 0.15 + Math.sin(d.pop * Math.PI) * 0.8;
      d.m.rotation.y += dt * 1.5;
    }
  }
}

// ---------- event troublemakers ----------
export class Pest {
  constructor(scene, type, x, z) {
    this.M = creatureModel(type); this.type = type; scene.add(this.M.root);
    this.pos = new THREE.Vector3(x, 0, z); this.t = 0; this.state = 'in'; this.y = 12; this.yaw = rand(0, 6);
  }
  remove() { this.M.root.removeFromParent(); }
}
