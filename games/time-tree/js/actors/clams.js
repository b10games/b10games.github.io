// The five giant clams of Lake Glimmer. In the year 702 they borrowed the pearls from the Mayor's chain, one for every
// lane of the drowned village. Clams are shy: when anything near them moves fast they clap shut, and when it has been
// quiet for a while they open again, first a finger wide, then all the way. One of them sits on a string of bubbles that
// tickles, and one would rather hop away than be looked at in a hurry.
import { THREE, U, GLSL_COMMON, worldMat, tint, clamp, lerp, damp, smooth, rand, lamp, TAU } from '../core/engine.js';
import { bubble } from '../world/underwater.js';
import { LAKE_Y } from '../world/forest_terrain.js';
import { bedAt } from '../world/old_glimmer.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), PI = Math.PI;
// calm: how fast one may move without frightening it (m/s), and how far away it feels one
const CALM = 3.3, FEELS = 13, QUIET = 2.3;
export const CLAMS = [
  { id: 0, x: 771.3, z: 650.6, yaw: 0.6, k: 1.05, skin: ['#3f6fe0', '#46e0d8'], kind: 'plain' },
  { id: 1, x: 738.3, z: 591, yaw: 1.3, k: 1.15, skin: ['#8a3fd8', '#ff9ae0'], kind: 'tickle' },
  { id: 2, x: 833.5, z: 568.8, yaw: -1.2, k: 1.3, skin: ['#1f9a8a', '#d8ff8a'], kind: 'plain' },
  { id: 3, x: 873.5, z: 586, yaw: -1.6, k: 1.0, skin: ['#d8602f', '#ffe07a'], kind: 'plain' },
  { id: 4, x: 811, z: 700.7, yaw: 2.9, k: 0.9, skin: ['#c83a78', '#ffc0a0'], kind: 'hop' }
];

// ---------- one shell half: a fan of folds, and its edge goes up and down so that the two halves bite into each other ----------
// up: 1 the lid, -1 the bowl. The hinge is the x axis at z = 0, the mouth points to +z.
const EDGE = (a) => 0.13 * Math.cos(a * 5.5) * smooth(0, 0.45, PI / 2 - Math.abs(a - PI / 2) + 0.2), RIM = (a) => 1.42 * (1 + 0.05 * Math.cos(a * 5.5)) * (0.86 + 0.14 * Math.sin(a));
function shell(up, inside) {
  const P = [], C = [], I = [], N = 72, M = 16, c = new THREE.Color(), d = new THREE.Color();
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const a = i / N * PI, v = j / M, r = RIM(a) * Math.pow(v, 0.92), fold = Math.cos(a * 11) * 0.055 * v * (1 - v * 0.2), dome = 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.5 + 0.5)), 0.75) * (1 - 0.25 * v), t = inside ? 0.055 : 0;
    P.push(Math.cos(a) * r * (1 - t * 0.6), EDGE(a) * v * v + up * Math.max(0, dome + (inside ? -0.07 : fold)) * (1 - Math.pow(v, 9)), Math.sin(a) * r * (1 - t * 0.6) + (1 - v) * 0.02);
    if (inside) c.set('#f6ead8').lerp(d.set('#e8c8e8'), v * 0.6); else { const ring = 0.5 + 0.5 * Math.sin(v * 34 + Math.sin(a * 7) * 0.6); c.set('#d8c8a4').lerp(d.set('#8f9c7c'), 0.25 + 0.35 * ring).lerp(d.set('#5fae84'), clamp(Math.sin(a * 3 + v * 5) * 0.8 - 0.25, 0, 0.6) * (up > 0 ? 1 : 0.4)).multiplyScalar(0.82 + 0.18 * Math.cos(a * 11)); if (v > 0.93) c.lerp(d.set('#fff3d8'), 0.6); }
    C.push(c.r, c.g, c.b); if (i < N && j < M) { const q = j * (N + 1) + i, w = N + 1; if ((up > 0) !== !!inside) I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); else I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// the soft lip of a clam: wavy, in the brightest colours of the whole lake, with little lights in it. uO: how far open
function lip(skin) {
  const P = [], Q = [], I = [], N = 96, M = 7; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = 0.05 + i / N * (PI - 0.1), v = j / M; P.push(Math.cos(a), 0, Math.sin(a)); Q.push(a, v); if (i < N && j < M) { const q = j * (N + 1) + i, w = N + 1; I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new V(0, 0.2, 0.7), 2.2);
  const u = Object.assign({}, U, { uO: { value: 0 }, uA: { value: new THREE.Color(skin[0]) }, uB: { value: new THREE.Color(skin[1]) } });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `uniform float uO; varying vec2 vQ; varying vec3 vWP; varying vec3 vN;\n${GLSL_COMMON}
    vec3 at(float a, float v){ float r = 1.42 * (1. + 0.05 * cos(a * 5.5)) * (0.86 + 0.14 * sin(a)), e = 0.13 * cos(a * 5.5); float w = sin(a * 17. + uTime * 1.1) * 0.6 + sin(a * 29. - uTime * 0.7) * 0.4; float q = mix(0.62, 1.03 + 0.05 * w, v) ; float h = mix(-0.12, e + 0.06, smoothstep(0., 0.75, v)) + v * v * (0.09 * w + 0.03 * sin(uTime * 0.8 + a * 3.)); q *= mix(0.9, 1., uO); return vec3(cos(a) * r * q, h * uO + 0.02, sin(a) * r * q); }
    void main(){ vQ = uv; vec3 p = at(uv.x, uv.y), t = at(uv.x + 0.02, uv.y) - p, b = at(uv.x, uv.y + 0.03) - p; vN = normalize(mat3(modelMatrix) * cross(b, t)); if (vN.y < 0.) vN = -vN; vec4 w = modelMatrix * vec4(p, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uA; uniform vec3 uB; varying vec2 vQ; varying vec3 vWP; varying vec3 vN;\n${GLSL_COMMON}\nvoid main(){ float a = vQ.x, v = vQ.y, st = 0.5 + 0.5 * sin(a * 46. + sin(v * 9. + a * 6.) * 1.6); vec3 c = mix(uA * 0.55, uA, v); c = mix(c, uB, smoothstep(0.62, 0.98, st) * 0.55 * v + smoothstep(0.86, 1., v) * 0.7); vec2 g = vec2(a * 26., v * 6.); vec2 q = fract(g) - 0.5; float n = tt_hash(floor(g)), dot_ = (1. - smoothstep(0.08, 0.2, length(q))) * step(0.72, n); float l = 0.5 + 0.5 * max(0., vN.y); c *= 0.4 + 0.75 * l; c += uB * dot_ * (0.5 + 0.9 * uNight) * (0.7 + 0.3 * sin(uTime * 1.6 + n * 40.)); gl_FragColor = vec4(tt_deep(c, vWP), 1.); }` })); m.userData.u = u; return m;
}
let G0 = null; const geos = () => G0 || (G0 = { lid: shell(1), lidIn: shell(1, 1), bowl: shell(-1), bowlIn: shell(-1, 1) });
export const pearlMat = () => { const m = worldMat({ color: '#ffe9ee', wrap: 0.7, rim: 1.6, emissive: '#ff9ac0', ei: 0.35 }); return m; };
let PM = null;
class Clam {
  constructor(o, root) {
    const g = geos(), hard = worldMat({ vc: true, wrap: 0.5, rim: 0.4 }), soft = worldMat({ vc: true, wrap: 0.8, rim: 0.8 }); this.o = o; this.g = new THREE.Group(); this.k = o.k * 1.12; this.lid = new THREE.Group(); const add = (p, q, m) => { const x = new THREE.Mesh(q, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
    add(this.g, g.bowl, hard); add(this.g, g.bowlIn, soft); add(this.lid, g.lid, hard); add(this.lid, g.lidIn, soft); this.g.add(this.lid); this.lip = lip(o.skin); this.g.add(this.lip);
    const bed = new THREE.Mesh(tint(new THREE.SphereGeometry(0.62, 22, 14), o.skin[1]), soft); bed.scale.set(1.25, 0.42, 1); bed.position.set(0, -0.16, 0.72); this.g.add(bed); this.bed = bed;
    this.pearl = new THREE.Mesh(new THREE.SphereGeometry(0.235, 28, 20), PM || (PM = pearlMat())); this.pearl.position.set(0, 0.2, 0.76); this.g.add(this.pearl); this.home = new V(); this.pos = new V(); this.n = new V(0, 1, 0); this.open = 0; this.want = 1; this.quiet = 9; this.glint = 0; this.yaw = o.yaw; this.jump = null; this.t = o.id * 3.7; this.reset(); root.add(this.g);
  }
  reset() { const o = this.o; this.home.set(o.x, bedAt(o.x, o.z), o.z); this.stand(o.x, o.z); this.open = 0.8; this.quiet = 9; this.jump = null; }
  stand(x, z) { const e = 0.9, y = bedAt(x, z); this.pos.set(x, y + 0.3 * this.k, z); this.n.set(bedAt(x - e, z) - bedAt(x + e, z), 2 * e, bedAt(x, z - e) - bedAt(x, z + e)).normalize().lerp(_a.set(0, 1, 0), 0.45).normalize(); }
  frame(dt) {
    const g = this.g, o = this.open, br = o > 0.4 ? Math.sin(this.t * 0.9) * 0.03 : 0; g.position.copy(this.pos); g.quaternion.setFromUnitVectors(_a.set(0, 1, 0), this.n).multiply(_q.setFromAxisAngle(_a, this.yaw)); g.scale.setScalar(this.k); this.lid.rotation.x = -(0.02 + o * 0.92 + br); this.lip.userData.u.uO.value = smooth(0.05, 0.75, o); this.lip.visible = o > 0.04; this.bed.scale.y = 0.42 * (0.4 + 0.6 * smooth(0, 0.6, o)); if (this.has) this.pearl.position.y = 0.02 + 0.2 * smooth(0, 0.5, o);
  }
}
const _q = new THREE.Quaternion();

export class Clams {
  constructor(app, root) { this.app = app; this.group = new THREE.Group(); root.add(this.group); this.list = CLAMS.map(o => new Clam(o, this.group)); this.fly = null; this.sync(); }
  flag(i) { return 'lakePearl' + i; }
  sync() { const f = this.app.prog.flags; for (const c of this.list) { c.has = !f[this.flag(c.o.id)]; c.kind = c.has ? '' : 'given'; c.pearl.visible = c.has; c.reset(); c.frame(0); } if (this.fly) { this.fly.m.removeFromParent(); this.fly = null; } }
  // for the quest's marker: the nearest one that still has something to give back
  nearest() { const P = this.app.player.pos; let b = null, bd = 1e9; for (const c of this.list) { if (!c.has) continue; const d = Math.hypot(P.x - c.pos.x, P.z - c.pos.z); if (d < bd) { bd = d; b = c; } } return b ? [b.pos.x, b.pos.z, b.pos.y + 2.6] : null; }
  // the one close enough to take the pearl from
  near(p, reach) { if (this.fly) return null; for (const c of this.list) if (c.has && c.open > 0.55 && !c.jump && p.distanceTo(c.pos) < reach) return c; return null; }
  // (shut, but one stands right beside it: why)
  shy(p, reach) { for (const c of this.list) if (c.has && c.open < 0.55 && p.distanceTo(c.pos) < reach) return c; return null; }
  take(c) {
    const app = this.app, m = c.pearl.clone(), at = c.pearl.getWorldPosition(new V()); c.has = false; c.pearl.visible = false; app.prog.flags[this.flag(c.o.id)] = 1; app.scene.add(m); m.position.copy(at); m.scale.setScalar(c.k); this.fly = { m, t: 0, from: at, c, k: c.k };
    app.bus.emit('lake', { s: 'pearl', p: at }); app.fx.burst('gold', at.x, at.y, at.z, 16, 2, { up: 1 }); c.kind = 'given';
  }
  clap(c) { if (c.want === 0) return; c.want = 0; const p = c.pos; if (c.open > 0.15) { this.app.bus.emit('lake', { s: 'clam', p }); for (let i = 0; i < 9; i++) { const a = c.yaw + rand(-1.2, 1.2); bubble(this.app.fx, p.x + Math.sin(a) * 1.4, p.y + 0.3 + i * 0.05, p.z + Math.cos(a) * 1.4, LAKE_Y, rand(0.5, 1.3), { vx: Math.sin(a) * 2, vz: Math.cos(a) * 2 }); } } }
  // up and away: it claps its shell twice and sails off backwards
  hop(c) {
    const P = this.app.player.pos, dx = c.pos.x - P.x, dz = c.pos.z - P.z; let a = Math.atan2(dx, dz); const hx = c.home.x - c.pos.x, hz = c.home.z - c.pos.z; if (Math.hypot(hx, hz) > 9) a = Math.atan2(hx, hz) + (Math.random() - 0.5) * 0.8;
    const r = rand(6.5, 8.5), x = c.pos.x + Math.sin(a) * r, z = c.pos.z + Math.cos(a) * r; if (LAKE_Y - bedAt(x, z) < 8) return; c.jump = { t: 0, from: c.pos.clone(), to: new V(x, bedAt(x, z) + 0.3 * c.k, z), yaw0: c.yaw, yaw1: a + PI };
  }
  // P: where Sprig is, speed: how fast he (or his steed) moves, there: is anybody there at all
  update(dt, P, speed, there) {
    const app = this.app;
    for (const c of this.list) {
      const d = there ? P.distanceTo(c.pos) : 99; c.t += dt; if (d > 90 && !c.jump) continue;
      const reach = c.kind === 'given' ? 7 : FEELS, scared = d < reach && speed > CALM + (d > 8 ? 1.2 : 0); c.quiet = scared ? 0 : c.quiet + dt;
      if (scared) { this.clap(c); if (c.o.kind === 'hop' && c.has && !c.jump && d < 7.5 && speed > CALM + 0.6) this.hop(c); } else if (c.want === 0 && c.quiet > QUIET && !c.jump) { c.want = 1; if (d < 30) app.bus.emit('lake', { s: 'clamOpen', p: c.pos }); }
      // (bubbles from below tickle: this one can never stay open for long)
      if (c.o.kind === 'tickle' && c.has) { const k = c.t % 7.2; if (k < dt && c.open > 0.4) this.clap(c); if (k > 5.8 && d < 40 && Math.random() < dt * 14) bubble(app.fx, c.pos.x + rand(-0.6, 0.6), c.pos.y - 0.2, c.pos.z + rand(-0.6, 0.6), LAKE_Y, rand(0.5, 1.2)); }
      c.open = c.want ? Math.min(1, c.open + dt * (c.open < 0.18 ? 0.22 : 0.75)) : Math.max(0, c.open - dt * 9);
      if (c.jump) { const J = c.jump, k = clamp((J.t += dt) / 1.7, 0, 1), e = k * k * (3 - 2 * k); c.pos.lerpVectors(J.from, J.to, e); c.pos.y += Math.sin(k * PI) * 2.6; c.yaw = lerp(J.yaw0, J.yaw0 + Math.atan2(Math.sin(J.yaw1 - J.yaw0), Math.cos(J.yaw1 - J.yaw0)), Math.min(1, k * 2)); const f = J.t % 0.42; c.open = k < 0.72 ? 0.42 * Math.abs(Math.sin(f / 0.42 * PI)) : 0; if (f < dt && k < 0.72) app.bus.emit('lake', { s: 'clap', p: c.pos }); if (Math.random() < dt * 30) bubble(app.fx, c.pos.x, c.pos.y, c.pos.z, LAKE_Y, rand(0.4, 1)); if (k >= 1) { c.jump = null; c.stand(J.to.x, J.to.z); c.quiet = 0; app.fx.burst('mist', c.pos.x, c.pos.y, c.pos.z, 10, 2, { r: 0.8 }); app.bus.emit('lake', { s: 'sand', p: c.pos }); } }
      if (d < 60) c.frame(dt); if (c.has && c.open > 0.5 && d < 34) { lamp(_b.set(c.pos.x, c.pos.y + 0.9, c.pos.z), 4.5, '#ffc0d8', 0.75 * c.open); if ((c.glint -= dt) <= 0) { c.glint = rand(0.5, 1.4); app.fx.one('star', c.pos.x + rand(-0.3, 0.3), c.pos.y + rand(0.5, 0.9), c.pos.z + rand(-0.3, 0.3), 0, 0.25, 0, { life: 0.8, scale: 0.7 }); } }
    }
    const F = this.fly; if (F) { F.t += dt; const k = clamp(F.t / 1.15, 0, 1), P1 = _a.set(P.x, P.y + 0.9, P.z); if (F.t < 0.45) F.m.position.copy(F.from).setY(F.from.y + smooth(0, 0.45, F.t) * 1.1); else { const e = Math.pow((k - 0.39) / 0.61, 2); F.m.position.lerpVectors(_b.copy(F.from).setY(F.from.y + 1.1), P1, clamp(e, 0, 1)); F.m.scale.setScalar(F.k * (1 - 0.7 * clamp(e, 0, 1))); } F.m.rotation.y += dt * 4; lamp(F.m.position, 5, '#ffc0d8', 1); if (k >= 1) { F.m.removeFromParent(); this.fly = null; this.clap(F.c); if (this.got) this.got(F.c); } }
  }
}
