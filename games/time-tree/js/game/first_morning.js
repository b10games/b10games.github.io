// Year 0, the first morning of all (a part of the way home, homecoming.js). There is stone, and there is sky, and
// nobody. A small golden thing that fell off the last branch at the end of time comes down on the bare hill of the heart
// isle; the green runs out from it over the stone; a sprout comes up, with the same two leaves that Sprig has; and then
// all the years it took the Tree to grow go by in a few seconds, and its three stems part, and its Heart begins to beat.
// It is the real world: everything that anybody ever built there is only put out of sight for as long as the film lasts.
import { THREE, U, clamp, lerp, smooth, rand, TAU, worldMat, tint, merge } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { Cinema, titleCard } from './cinema.js';
import { LastSeed, flight } from './last_seed.js';
import { leafGeo } from '../actors/bean.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), _a = new V(), _b = new V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V(), _m = new THREE.Matrix4();
const back = (t, k = 1.4) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);      // (a little too far, and back)

// the ground as it is drawn (its triangles are a few metres wide, so from very close by it is not quite where it should be)
function drawnGround(E, X, Z, r) {
  const tri = [], p = [new V(), new V(), new V()], G = E.T.height(X, Z);
  for (const m of E.wild) {
    const g = m.geometry, at = g && g.attributes.position; if (!m.isMesh || m.isInstancedMesh || !at || !g.index || at.count > 60000) continue; if (!g.boundingSphere) g.computeBoundingSphere();
    m.updateMatrixWorld(); _a.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld); if (Math.hypot(_a.x - X, _a.z - Z) > g.boundingSphere.radius + r) continue; const I = g.index.array;
    for (let i = 0; i < I.length; i += 3) { let near = 0; for (let k = 0; k < 3; k++) { p[k].fromBufferAttribute(at, I[i + k]).applyMatrix4(m.matrixWorld); if (Math.abs(p[k].x - X) < r + 6 && Math.abs(p[k].z - Z) < r + 6 && Math.abs(p[k].y - G) < 5) near++; } if (near === 3) tri.push(p.flatMap(q => [q.x, q.y, q.z])); }
  }
  return (x, z) => {
    let best = -1e9; for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of tri) { const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v; if (u > -1e-4 && v > -1e-4 && w > -1e-4) best = Math.max(best, u * ay + v * by + w * cy); }
    return best > -1e8 ? best : E.T.height(x, z);
  };
}

// two leaves on a stalk (Sprig's own, a good deal bigger)
export class Sprout {
  constructor(scene) {
    const g = this.root = new THREE.Group(), m = worldMat({ vc: true, double: true, wrap: 0.85, rim: 0.35, emissive: '#ffffff', ei: 0.3, eshade: true }), rib = new THREE.Color('#d2f79a'), rim = new THREE.Color('#4fae34'), base = new THREE.Color('#8fe060'), c = new THREE.Color();
    // (a light rib down the middle of a leaf, and darker towards its edge)
    const paint = (l) => { const p = l.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.22; c.copy(i % 3 === 1 ? rib : rim).lerp(base, i % 3 === 1 ? t * 0.7 : (1 - t) * 0.35); C.set([c.r, c.g, c.b], i * 3); } l.setAttribute('color', new THREE.BufferAttribute(C, 3)); return l; };
    this.stem = new THREE.Mesh(tint(new THREE.CylinderGeometry(0.0115, 0.022, 0.52, 12, 4).translate(0, 0.04, 0), '#9be468'), m); this.stem.castShadow = true; g.add(this.stem);
    this.top = new THREE.Group(); g.add(this.top);
    this.leaves = [-1, 1].map(s => { const l = new THREE.Mesh(paint(leafGeo(0.22, 0.075, 0.3, 0.15, 14)), m); l.castShadow = true; this.top.add(l); return { l, s }; });
    this.mat = m; this.t = 0; g.visible = false; scene.add(g);
  }
  // up: 0 (still under the ground) … 1; open: 0 (the leaves are folded together) … 1
  pose(up, open, dt = 0) {
    this.t += dt; const y = Math.max(0.001, up); this.stem.scale.set(0.5 + 0.5 * up, y, 0.5 + 0.5 * up); this.top.position.y = 0.29 * y; this.top.scale.setScalar(0.2 + 0.8 * up);
    for (const { l, s } of this.leaves) l.rotation.set(0.15, 0, s * -lerp(0.06, 0.95, open) + Math.sin(this.t * 2.1 + s) * 0.035 * open);
    this.root.rotation.z = Math.sin(this.t * 1.6) * 0.05 * up; this.root.rotation.x = Math.sin(this.t * 1.1) * 0.04 * up;
  }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.mat.dispose(); }
}

// the very first grass, and the first few flowers, round the place where it fell: blade by blade, as the green reaches them
class FirstGreens {
  constructor(scene, X, Z, H) {
    const R = rng(77), N = 1500, F = 34; this.b = []; this.f = []; this.root = new THREE.Group(); scene.add(this.root);
    // one blade: bent a little, broad below, dark at the foot and bright at the tip
    const pos = [], col = [], nor = [], idx = [], lo = new THREE.Color('#3f9a38'), hi = new THREE.Color('#c8f27a'), c = new THREE.Color();
    for (let i = 0; i <= 4; i++) { const t = i / 4, w = 0.062 * (1 - Math.pow(t, 1.7)), z = t * t * 0.34; for (const s of [-1, 1]) { pos.push(s * w, t, z); c.copy(lo).lerp(hi, t); col.push(c.r, c.g, c.b); nor.push(s * 0.25, 0.95, 0.2); } if (i < 4) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const mat = worldMat({ vc: true, double: true, wrap: 1, wind: 0.22, windH: 1.2, emissive: '#5a9a34', ei: 0.3 }), im = this.blades = new THREE.InstancedMesh(g, mat, N); im.frustumCulled = false; im.receiveShadow = true; this.root.add(im);
    for (let i = 0; i < N; i++) { const a = R() * TAU, d = 0.1 + Math.pow(R(), 0.62) * 5.6, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d; this.b.push({ x, z, y: H(x, z) - 0.02, d, a: R() * TAU, lean: (R() - 0.5) * 0.7, s: (0.1 + 0.2 * R()) * (d < 0.6 ? 0.55 : 1) * (0.8 + 0.6 * R()), w: 0.7 + R() * 0.8, late: R() * 0.7 }); }
    // a flower: a stalk, five petals and a yellow heart
    const stalk = tint(new THREE.CylinderGeometry(0.008, 0.012, 1, 5).translate(0, 0.5, 0), '#4c9a3a'), eye = tint(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 1.02, 0), '#ffc83a'), cols = ['#ffffff', '#ffe9a0', '#ffb8d8', '#c9d4ff'];
    this.fl = cols.map((k, q) => { const L = [stalk.clone(), eye.clone()]; for (let i = 0; i < 6; i++) { const l = leafGeo(0.15, 0.05, 0.2, 0.25, 4); l.rotateX(1.15); l.rotateY(i / 6 * TAU); l.translate(0, 1.0, 0); L.push(tint(l, k)); } const m = new THREE.InstancedMesh(merge(L.map(l => { const o = l.index ? l.toNonIndexed() : l; for (const n in o.attributes) if (!['position', 'normal', 'color'].includes(n)) o.deleteAttribute(n); return o; })), worldMat({ vc: true, double: true, wrap: 1, wind: 0.1, windH: 1.2, emissive: '#ffffff', ei: 0.12, eshade: true }), Math.ceil(F / 4)); m.frustumCulled = false; m.castShadow = true; this.root.add(m); return { m, q }; });
    for (let i = 0; i < Math.ceil(F / 4) * 4; i++) { const a = i * 2.4 + R(), d = 0.75 + Math.pow(R(), 0.7) * 4.2, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d; this.f.push({ x, z, y: H(x, z) - 0.02, d, a: R() * TAU, lean: (R() - 0.5) * 0.4, s: 0.2 + R() * 0.18, late: 0.5 + R() * 2 }); }
    this.at = new Map();
  }
  // R: how far the green has come; t: the film's clock (each of them starts when the green has passed it, and a little after)
  update(t, R, away = 0) {
    const set = (m, i, o, k, w) => { _e.set(o.lean * 0.6, o.a, o.lean, 'YXZ'); _q.setFromEuler(_e); _s.set(k * w, k, k * w); _m.compose(_a.set(o.x, o.y, o.z), _q, _s); m.setMatrixAt(i, _m); };
    const grown = (o, dur) => { if (o.t0 === undefined && R > o.d + 0.25) o.t0 = t + o.late; return o.t0 === undefined ? 0 : back(clamp((t - o.t0) / dur, 0, 1), 1.1) * (1 - away); };
    this.b.forEach((o, i) => set(this.blades, i, o, Math.max(0.0001, o.s * grown(o, 1.1)), o.w)); this.blades.instanceMatrix.needsUpdate = true;
    this.f.forEach((o, i) => set(this.fl[i % 4].m, Math.floor(i / 4), o, Math.max(0.0001, o.s * grown(o, 0.9)), 1)); for (const { m } of this.fl) m.instanceMatrix.needsUpdate = true;
    this.root.visible = away < 1;
  }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose && o.dispose(); } }); }
}

// everything but the stone, the water, the sky and what grows is out of sight (in every picture that is drawn: some things
// put themselves back); returns how to bring it back
export function beforeAnybody(app, mine = []) {
  const E = app.era, sky = app.sky, sc = E.scene, keep = new Set([...E.wild, ...E.tree.parts, sky.dome, sky.sun, sky.sun.target, sky.hemi, ...sky.clouds, app.fx.add.mesh, app.fx.norm.mesh, ...mine]), away = new Set();
  const put = () => { for (const c of sc.children) if (c.visible && !keep.has(c)) { away.add(c); c.visible = false; } };
  keep.delete(E.farWoods); put(); sc.onBeforeRender = put; const bub = document.getElementById('bubbles'); if (bub) bub.style.visibility = 'hidden';
  return { back() { delete sc.onBeforeRender; for (const c of away) c.visible = true; away.clear(); if (bub) bub.style.visibility = ''; } };
}

export function firstMorning(app, done) {
  const E = app.era, T = E.T, tr = E.tree, sky = app.sky, fx = app.fx, bus = app.bus, P = app.player, post = app.post.fx;
  const X = tr.x, Z = tr.z, G = T.height(X, Z), at = (x, y, z) => v3(X + x, G + y, Z + z), up = (x, h, z) => v3(X + x, T.height(X + x, Z + z) + h, Z + z);
  const LAND = 8.0, POP = 13.0, GROW = 17.0, G1 = GROW + 8.6, BEAT = G1 + 0.9, END = BEAT + 12.6;
  const seed = new LastSeed(E.scene), sprout = new Sprout(E.scene), H = drawnGround(E, X, Z, 7), greens = new FirstGreens(E.scene, X, Z, H), S = beforeAnybody(app, [seed.root, sprout.root, greens.root]);
  const corr = U.uCorr.value.map(v => v.w), heal = U.uHeal.value.map(v => v.w), g0 = H(X, Z);
  sprout.root.position.set(X, g0 - 0.03, Z); sprout.root.scale.setScalar(1.7); sprout.root.rotation.y = -0.75;
  tr.asleep = true; tr.heart.visible = tr.halo.visible = false; tr.grow(0, 0); U.uDawn.value.set(X, Z, 0, 1); E.quiet = true; P.place(X + 40, Z + 60, 0);
  U.uCorr.value.forEach(v => { v.w = 0; }); U.uHeal.value.forEach(v => { v.w = 0; });
  // the way down: out of the last of the night, once round the hill, and on to the stone
  const fly = flight([[0.4, X + 620, G + 700, Z - 1500], [3.2, X + 330, G + 330, Z - 640], [5.4, X + 96, G + 96, Z - 150], [6.9, X + 16, G + 26, Z - 18], [7.6, X + 2.2, G + 5, Z - 1.2], [LAND, X, g0 + 0.3, Z]]);
  const grown = (t) => clamp((t - GROW) / (G1 - GROW), 0, 1), g01 = (t) => { const k = grown(t); return k * k * (3 - 2 * k) * 0.55 + k * 0.45; };
  // the hours: before dawn, first light when the leaves open, then three days and nights in eight seconds, and a morning
  const hour = (t) => t < GROW ? lerp(3.9, 5.75, smooth(0, GROW, t)) : t < G1 + 1 ? 5.75 + smooth(GROW, G1 + 1, t) * (72 - 0.55) : 5.2 + 1.75 * smooth(BEAT + 2.4, END - 1, t);
  let trail = 0, h0 = hour(0), first = -1, wide = -1; const heart = tr.heart, halo = tr.halo, gem = tr.gem, veins = (k) => tr.veinMat.color.set('#ffd76a').multiplyScalar(k);
  const film = new Cinema(app, {
    mood: 'firstday', skipAfter: 0.8,
    shots: [
      // the islands, before anything. Something falls
      { dur: 5.2, from: [at(-128, 34, 172), at(70, 78, -190)], to: [at(-112, 30, 152), at(34, 46, -120)], fov: 52, blendIn: 0 },
      { dur: LAND - 5.2, cam: (k, lt) => { const q = fly(Math.min(LAND, 5.2 + lt), _a); return [up(-7.2 + k * 1.6, 1.1, 9.4 - k * 2.2), _b.set(q.x, lerp(q.y, G + 0.5, smooth(0.55, 1, k)), q.z).clone()]; }, fov: 48 },
      // on the stone, and round it
      { dur: POP - LAND, from: [v3(X - 2.5, g0 + 0.7, Z + 3.3), v3(X, g0 + 0.3, Z)], to: [v3(X - 1.5, g0 + 0.5, Z + 2.0), v3(X, g0 + 0.24, Z)], ease: 'out', fov: 40 },
      { dur: GROW - POP, from: [v3(X - 1.15, g0 + 0.44, Z + 1.6), v3(X, g0 + 0.32, Z)], to: [v3(X - 0.86, g0 + 0.36, Z + 1.28), v3(X, g0 + 0.5, Z)], ease: 'out', fov: 38 },
      // all the years
      { dur: BEAT - GROW - 0.25, cam: (k, lt) => { const g = g01(GROW + lt), a = -0.592 + 1.2 * smooth(0, 1, k), d = 1.54 + Math.pow(g, 0.8) * 88, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d; return [v3(x, Math.max(T.height(x, z) + 0.4, g0 + 0.36 + g * 7.5), z), v3(X, g0 + 0.5 + g * 26.5, Z)]; }, fov: 50 },
      // its Heart
      { dur: 5.2, from: [at(8.4, 12.9, 15.6), at(0, 14.9, 0)], to: [at(11.6, 13.4, 21.4), at(0, 15.6, 0)], ease: 'out', fov: 44 },
      { dur: END - BEAT - 4.95, from: [at(-104, 62, 150), at(4, 18, -10)], to: [at(-150, 88, 205), at(10, 14, -30)], fov: 50 }
    ],
    captions: [
      { at: LAND + 1.0, until: POP - 0.4, cls: 'story', text: 'On the first morning of all, a seed fell out of the sky.' },
      { at: POP + 0.7, until: GROW + 0.6, cls: 'story', text: 'Nobody was there to see where it had come from.' },
      { at: BEAT + 5.2, until: END - 1.3, cls: 'story', text: 'The end was where the beginning was <b>kept</b>.' }
    ],
    events: [
      { at: 0.7, fn: () => titleCard('YEAR 0', 'THE FIRST MORNING', 'before there was anybody', 3900, 'era sky') },
      { at: LAND, fn: () => { bus.emit('firstSeed', {}); film.shake = 0.12; fx.ring('gold', X, g0 + 0.3, Z, 0.4, 40, 6, { vy: 0.5, scale: 0.7 }); fx.burst('gold', X, g0 + 0.3, Z, 34, 3.6, { up: 1.3, scale: 0.7 }); fx.burst('smoke', X, g0 + 0.5, Z, 9, 1.8, { up: 0.5, col: '#8a7a9a', a: 0.35, scale: 0.35 }); } },
      { at: POP, fn: () => { bus.emit('sprout', {}); fx.burst('gold', X, g0 + 0.1, Z, 12, 1.1, { up: 1.2, scale: 0.3 }); } },
      { at: GROW - 0.05, fn: () => { bus.emit('treeGrows', {}); } },
      { at: BEAT, fn: () => { bus.emit('firstBeat', {}); first = 0; fx.burst('gold', X, G + 15, Z, 60, 6, { up: 0.4, range: 300 }); } }
    ],
    update: (dt, t) => {
      // ----- the hour, and everything that goes with it when the years fly
      const h = hour(t), rush = clamp((h - h0) / Math.max(1e-3, dt), 0, 14); h0 = h; sky.hold = h % 24;
      if (t > GROW) for (const im of sky.clouds) for (const c of im.userData.list) c.x += dt * rush * 26 * c.sp;
      // ----- the seed
      if (t < LAND) { seed.at(fly(Math.max(0.4, t), _a)); seed.scale = lerp(3, 1, smooth(4.6, 7, t)); seed.near = lerp(4.5, 1.5, smooth(5, 7.4, t)); seed.far = 0.04; seed.update(dt, app.camera); if ((trail -= dt) <= 0) { trail = 0.022; const p = seed.root.position, d = p.distanceTo(app.camera.position); fx.one('gold', p.x + rand(-0.1, 0.1), p.y, p.z + rand(-0.1, 0.1), 0, -0.4, 0, { life: rand(0.8, 1.7), scale: clamp(d * 0.02, 0.4, 9), range: 3000 }); } }
      else if (t < POP) { const q = t - LAND, hop = q < 0.9 ? Math.abs(Math.sin(q / 0.9 * Math.PI * 2)) * 0.16 * (1 - q / 0.9) : 0, k = smooth(LAND + 1.6, POP - 0.4, t); seed.at(_a.set(X, g0 + 0.29 + hop - k * 0.62, Z)); seed.near = 1.0 + 1.5 * Math.exp(-q * 3); seed.update(dt, app.camera); seed.root.rotation.z = 0.32; }
      else if (seed.root.visible) seed.show(false);
      // ----- the green
      const g = g01(t), R = t < LAND + 0.3 ? 0 : t < GROW ? 4.2 * smooth(LAND + 0.3, LAND + 4, t) + 10.3 * smooth(LAND + 2.5, GROW, t) : 14.5 + Math.pow(g, 1.2) * 60 + 420 * Math.pow(clamp((t - G1 + 1.9) / 2.6, 0, 1), 1.5) + 2600 * Math.pow(clamp((t - G1 - 0.2) / 3.4, 0, 1), 1.5); U.uDawn.value.set(X, Z, R, 1 - smooth(G1 + 3.2, G1 + 4.4, t));
      if (t > LAND && t < GROW + 3 && Math.random() < dt * 22) { const a = Math.random() * TAU, d = R * rand(0.75, 0.98); _a.set(X + Math.sin(a) * d, 0, Z + Math.cos(a) * d); fx.one('gold', _a.x, H(_a.x, _a.z) + 0.1, _a.z, 0, rand(0.3, 0.9), 0, { life: rand(0.6, 1.3), scale: 0.3 }); }
      if (t > LAND && g < 0.5) greens.update(t, R, smooth(0.3, 0.45, g)); else greens.root.visible = false;
      // ----- the sprout, and then the Tree
      const k = t - POP; sprout.root.visible = k > 0 && g < 0.09;
      if (k > 0) sprout.pose(back(clamp(k / 0.8, 0, 1)), back(clamp((k - 0.45) / 1.1, 0, 1)), dt);
      if (g > 0 && t < BEAT) { const top = tr.grow(g, 0) * 40; sprout.root.position.y = g0 - 0.03 + Math.max(0, top - 1.2); sprout.root.scale.setScalar(1.7 * (1 + g * 9)); }
      if (t > GROW && t < G1 && Math.random() < dt * 30 * g) { const a = Math.random() * TAU, d = rand(4, 22) * g; fx.one(Math.random() < 0.5 ? 'leaf' : 'gold', X + Math.sin(a) * d, G + 46 * g * rand(0.7, 1.05), Z + Math.cos(a) * d, rand(-1, 1), rand(-0.6, 0.6), rand(-1, 1), { life: 2.4, scale: 1.4, range: 400 }); }
      if (g > 0 && t < G1 + 0.2) film.shake = Math.max(film.shake || 0, 0.03 * Math.sin(Math.PI * grown(t)));
      // ----- and something in it begins
      if (first >= 0) {
        first += dt; const o = first < 1.7 ? back(clamp(first / 1.7, 0, 1), 0.9) : 1; if (o !== wide) tr.grow(1, wide = o); heart.visible = halo.visible = true; gem.update(dt);
        let b = 0; for (const q of [0, 1.5, 2.7, 3.8, 5.0, 6.2, 7.4, 8.6, 9.8, 11, 12.2]) { const u = first - q; if (u > 0) b = Math.max(b, Math.exp(-u * 3.4) * smooth(0, 0.09, u)); }
        const on = back(clamp(first / 1.3, 0, 1), 0.8); heart.scale.setScalar(on * (0.92 + b * 0.3)); halo.scale.setScalar(on * (11 + b * 15)); halo.material.opacity = 0.35 + b * 0.65; veins(0.25 + on * 0.65 + b * 1.3);
      } else veins(0.12 + 0.25 * g);
      // (out of the light at the start, into the light at the end)
      post.flash = Math.max(1 - smooth(0, 1.1, t), smooth(END - 0.9, END - 0.05, t)); post.flashCol.set('#fff3d0');
    },
    onEnd: () => {
      seed.dispose(); sprout.dispose(); greens.dispose(); S.back(); tr.grow(1, 1); tr.asleep = false; heart.visible = halo.visible = true; U.uDawn.value.set(0, 0, 0, 0); E.quiet = false; sky.hold = null; post.flash = 0; post.flashCol.set(1, 1, 1);
      U.uCorr.value.forEach((v, i) => { v.w = corr[i]; }); U.uHeal.value.forEach((v, i) => { v.w = heal[i]; }); if (done) done();
    }
  });
  return film.start();
}
