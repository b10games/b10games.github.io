// What is left of his ink: three small drops of it, with paper-white eyes and a quill for a tail (actors/inkling.js). It had
// only ever been told one sentence. Now somebody has given it a clean page, and it draws: it slides over the sand in front
// of his chair and leaves a line behind it. The wind takes the pictures away in the night, and in the morning it starts again.
import { THREE, worldMat, clamp, lerp, smooth, damp, dampAngle, TAU } from '../core/engine.js';
import { buildInkling, setEyes, blinkOf } from './inkling.js';
import { rng } from '../core/noise.js';

const V = THREE.Vector3, PI = Math.PI, D2R = PI / 180, rand = (a, b) => a + Math.random() * (b - a), PX = 320, SIZE = 1.05;

// ---------- what it can draw ----------
// (lines from -1 to 1 across and up. The one who draws them has seen the thing once, from a long way off)
const arc = (x, y, r, a0, a1, q = 1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * D2R; return [x + Math.cos(a) * r, y + Math.sin(a) * r * q]; });
const dot = (x, y) => arc(x, y, 0.022, 0, 360, 1, 5), star = (x, y, r) => Array.from({ length: 6 }, (_, i) => { const a = (90 + i * 144) * D2R; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const PICS = {
  // (five legs. They are working on it)
  cat: (n) => [arc(-0.12, -0.04, 0.44, 20, 380, 0.6), arc(0.44, 0.32, 0.24, 200, 560), [[0.27, 0.48], [0.29, 0.76], [0.42, 0.55]], [[0.5, 0.55], [0.63, 0.75], [0.63, 0.46]], [[-0.55, 0.02], [-0.76, 0.14], [-0.8, 0.38], [-0.66, 0.54], [-0.56, 0.44]], ...(n < 12 ? [-0.42, -0.26, -0.08, 0.08, 0.22] : [-0.4, -0.22, 0.06, 0.22]).map(x => [[x, -0.26], [x - 0.03, -0.72], [x + 0.06, -0.74]]), dot(0.37, 0.36), dot(0.53, 0.36), arc(0.45, 0.25, 0.05, 200, 340)],
  sun: () => [arc(0, 0, 0.36, 90, 450), ...Array.from({ length: 9 }, (_, i) => { const a = (i * 40 + 10) * D2R; return [[Math.cos(a) * 0.48, Math.sin(a) * 0.48], [Math.cos(a) * 0.78, Math.sin(a) * 0.76]]; }), dot(-0.13, 0.07), dot(0.13, 0.07), arc(0, -0.04, 0.16, 200, 340)],
  kite: () => [[[0.1, 0.84], [0.44, 0.36], [0.06, -0.14], [-0.28, 0.36], [0.1, 0.84]], [[0.1, 0.84], [0.06, -0.14]], [[-0.28, 0.36], [0.44, 0.36]], Array.from({ length: 13 }, (_, i) => [0.06 - i * 0.045 + Math.sin(i * 1.1) * 0.09, -0.14 - i * 0.06]), [[-0.3, -0.42], [-0.12, -0.52]], [[-0.42, -0.62], [-0.22, -0.72]]],
  whale: () => [[...arc(-0.05, 0, 0.62, 10, 180, 0.62, 12), ...arc(-0.05, 0, 0.62, 180, 330, 0.42, 10), [0.72, 0.12], [0.94, 0.4], [0.7, 0.34], [0.5, 0.44], [0.56, 0.12]], dot(-0.44, 0.06), arc(-0.5, -0.02, 0.16, 250, 330), [[-0.12, 0.42], [-0.12, 0.62], [-0.3, 0.76]], [[-0.12, 0.62], [0.08, 0.78]], Array.from({ length: 11 }, (_, i) => [-0.9 + i * 0.18, -0.46 + (i % 2) * 0.09])],
  ship: () => [[[-0.7, -0.2], [0.7, -0.2], [0.48, -0.52], [-0.46, -0.52], [-0.7, -0.2]], [[0, -0.2], [0, 0.8]], [[0.04, 0.74], [0.5, 0.12], [0.04, 0.08], [0.04, 0.74]], [[-0.05, 0.6], [-0.42, 0.08], [-0.05, 0.06], [-0.05, 0.6]], Array.from({ length: 12 }, (_, i) => [-0.92 + i * 0.165, -0.7 + (i % 2) * 0.08])],
  // (that is Sprig)
  bean: () => [[...arc(0, 0.22, 0.34, 0, 180, 1.1, 10), ...arc(0, -0.2, 0.4, 180, 360, 1, 10), [0.34, 0.22]], arc(-0.12, 0.6, 0.02, 0, 360, 1, 4), [[0, 0.58], [0.02, 0.72], [-0.24, 0.92], [-0.28, 0.72], [0.02, 0.72], [0.26, 0.96], [0.32, 0.74], [0.02, 0.72]], dot(-0.13, 0.22), dot(0.13, 0.22), arc(0, 0.12, 0.12, 200, 340), arc(-0.18, -0.68, 0.1, 0, 360, 0.6, 8), arc(0.18, -0.68, 0.1, 0, 360, 0.6, 8)],
  // (and that is him: mostly beard)
  him: () => [[...arc(0, 0.3, 0.3, 0, 180, 1.1, 10), [-0.36, -0.2], [-0.2, -0.62], [0, -0.44], [0.18, -0.64], [0.36, -0.2], [0.3, 0.3]], dot(-0.12, 0.34), dot(0.12, 0.34), [[-0.24, 0.12], [-0.1, 0.2], [0, 0.12], [0.1, 0.2], [0.24, 0.12]], [[-0.56, 0.7], [-0.52, -0.82]], [[0.56, 0.7], [0.52, -0.82]], [[-0.56, 0.7], [0.56, 0.7]]],
  // six of them, and one
  stars: () => [[-0.72, 0.1, 0.13], [-0.5, 0.42, 0.13], [-0.18, 0.62, 0.14], [0.18, 0.62, 0.14], [0.5, 0.42, 0.13], [0.72, 0.1, 0.13], [0, -0.3, 0.26]].map(([x, y, r]) => star(x, y, r)),
  spoon: () => [arc(0, 0.5, 0.2, 270, 630, 1.4), [[0, 0.22], [0, -0.6]], [[0, -0.1], [0.2, 0.02], [0.3, -0.08], [0.12, -0.16], [0, -0.1]], [[0, -0.26], [-0.22, -0.14], [-0.3, -0.26], [-0.12, -0.34], [0, -0.26]], [[-0.7, -0.6], [-0.3, -0.52], [0, -0.6], [0.34, -0.52], [0.7, -0.6]]]
};
const ORDER = ['cat', 'bean', 'whale', 'sun', 'him', 'kite', 'stars', 'ship', 'spoon'];

// one place on the sand, and what is being drawn on it
class Drawing {
  constructor(E, x, z, a) {
    this.x = x; this.z = z; this.a = a; const cv = this.cv = document.createElement('canvas'); cv.width = cv.height = PX; this.c = cv.getContext('2d'); this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const n = 12, g = new THREE.PlaneGeometry(SIZE * 2.2, SIZE * 2.2, n, n).rotateX(-PI / 2).rotateY(a), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, E.groundAt(x + P.getX(i), z + P.getZ(i)) + 0.02); g.computeVertexNormals();
    this.mat = worldMat({ map: this.tex, transparent: true, depthWrite: false, wrap: 0.6 }); this.mat.polygonOffset = true; this.mat.polygonOffsetFactor = -2; this.m = new THREE.Mesh(g, this.mat); this.m.position.set(x, 0, z); this.m.receiveShadow = true; this.m.visible = false; this.m.renderOrder = 1; E.scene.add(this.m); this.state = 'free'; this.k = 0; this.L = null;
  }
  begin(name, day) { this.name = name; this.L = PICS[name](day); this.len = this.L.map(p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0)); this.i = 0; this.d = 0; this.c.clearRect(0, 0, PX, PX); this.tex.needsUpdate = true; this.k = 1; this.m.visible = true; this.state = 'drawing'; this.seed = Math.random() * 99; }
  // where on the sand the line stands now
  at(out, i = this.i, d = this.d) { const p = this.L[i]; let q = d; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); if (q <= l || j === p.length - 1) { const k = l ? clamp(q / l, 0, 1) : 1; return this.world(lerp(p[j - 1][0], p[j][0], k), lerp(p[j - 1][1], p[j][1], k), out); } q -= l; } return this.world(p[0][0], p[0][1], out); }
  world(u, v, out) { const x = u * SIZE, z = -v * SIZE, c = Math.cos(this.a), s = Math.sin(this.a); return out.set(this.x + c * x + s * z, 0, this.z - s * x + c * z); }
  // the line goes on for d (in units of the picture); true when this line is at its end
  draw(d) {
    const p = this.L[this.i], from = this.d, to = Math.min(this.len[this.i], from + d); this.d = to; const c = this.c, px = (q) => [PX / 2 + q[0] * PX / 2.2, PX / 2 - q[1] * PX / 2.2]; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#2a2164'; let s = 0; c.beginPath(); let on = false;
    for (let j = 1; j < p.length; j++) { const a = p[j - 1], b = p[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = s + l; if (e >= from && s <= to && l) { const k0 = clamp((from - s) / l, 0, 1), k1 = clamp((to - s) / l, 0, 1); if (!on) { c.moveTo(...px([lerp(a[0], b[0], k0), lerp(a[1], b[1], k0)])); on = true; } c.lineTo(...px([lerp(a[0], b[0], k1), lerp(a[1], b[1], k1)])); } s = e; }
    c.lineWidth = 9 + Math.sin(this.d * 5 + this.seed) * 1.8; c.globalAlpha = 0.86; c.stroke(); c.globalAlpha = 1; this.tex.needsUpdate = true; return to >= this.len[this.i] - 1e-4;
  }
  next() { this.i++; this.d = 0; if (this.i >= this.L.length) { this.i = this.L.length - 1; this.d = this.len[this.i]; this.state = 'done'; return false; } return true; }
  update(dt) { if (this.state === 'going') { this.k -= dt / 3.4; if (this.k <= 0) { this.state = 'free'; this.m.visible = false; } } this.mat.opacity = clamp(this.k, 0, 1); }
}

const _a = new V(), _b = new V();
class Blot {
  constructor(app, E, i, s) {
    this.app = app; this.E = E; this.i = i; this.s = s; const e = this.e = { g: app, t: rand(0, 9), bob: i * 1.7 }; this.root = buildInkling(e); if (e.nib) e.nib.removeFromParent(); this.root.scale.setScalar(s); E.scene.add(this.root);
    this.p = new V(); this.yaw = rand(0, TAU); this.to = null; this.job = null; this.wait = rand(1, 4); this.hop = 0; this.air = 0; this.flat = 0; this.t = rand(0, 9); this.glad = 0; this.sp = 1.7;
  }
  place(x, z) { this.p.set(x, this.E.groundAt(x, z), z); this.to = null; this.root.position.copy(this.p); }
  go(x, z, sp = 1.7) { (this.to || (this.to = new V())).set(x, 0, z); this.sp = sp; }
  // look: a point it looks at (or null)
  update(dt, look) {
    const e = this.e, p = this.p; this.t += dt; e.t += dt; let sp = 0, sliding = this.job && this.job.sliding;
    if (this.to) { const dx = this.to.x - p.x, dz = this.to.z - p.z, d = Math.hypot(dx, dz), v = this.sp * (sliding ? 1 : 0.35 + 0.65 * Math.abs(Math.sin(this.hop))) * dt; if (d < Math.max(0.03, v)) { p.x = this.to.x; p.z = this.to.z; this.to = null; } else { p.x += dx / d * v; p.z += dz / d * v; sp = this.sp; this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), sliding ? 7 : 10, dt); } }
    else if (look) this.yaw = dampAngle(this.yaw, Math.atan2(look.x - p.x, look.z - p.z), 5, dt);
    if (this.sleep) look = null;
    // it hops when it walks, slides flat when it draws, and jumps up and down when it likes what it sees
    this.glad = Math.max(0, this.glad - dt); if (sp && !sliding) this.hop += dt * 7.5; else if (this.glad > 0) this.hop += dt * 9; else this.hop = lerp(this.hop, Math.round(this.hop / PI) * PI, Math.min(1, dt * 12)); const up = Math.abs(Math.sin(this.hop)) * (this.glad > 0 ? 0.34 : 0.2) * (sliding ? 0 : 1); this.flat = damp(this.flat, sliding ? 0.62 : 0, 9, dt);
    p.y = this.E.groundAt(p.x, p.z); this.root.position.set(p.x, p.y + up * this.s * 2.4, p.z); this.root.rotation.y = this.yaw; const f = this.flat = this.sleep && !sp ? damp(this.flat, 0.34, 2, dt) : this.flat, q = 1 + (this.sleep ? 0.05 * Math.sin(e.t * 1.6 + e.bob) : 0.03 * Math.sin(e.t * 5 + e.bob)) + (up > 0.02 ? 0.1 : -0.02);
    e.skin.scale.set((1 + 0.5 * f) / Math.sqrt(q), lerp(q, 0.42, f), (1 + 0.5 * f) / Math.sqrt(q)); e.face.position.y = lerp(0, -0.24, f); e.face.position.z = lerp(0, 0.1, f);
    let lx = Math.sin(e.t * 0.7 + e.bob) * 0.7, ly = 0.1 + Math.sin(e.t * 0.43) * 0.3; if (sliding) { lx = 0; ly = -0.7; } else if (look) { const d = Math.max(0.6, Math.hypot(look.x - p.x, look.z - p.z)), a = Math.atan2(look.x - p.x, look.z - p.z) - this.yaw; lx = clamp(Math.sin(a) * 1.4, -1, 1); ly = clamp((look.y - p.y - this.s * 0.5) / d * 1.3, -1, 1); }
    this.lid = damp(this.lid ?? 1, this.sleep && !sp ? 0.02 : 1, 4, dt); setEyes(e.look2, dt, lx, ly, blinkOf(e) * this.lid, 0); const T = e.tail; T.position.y = lerp(0.86, 0.42, f); T.rotation.x = damp(T.rotation.x, sliding ? -0.95 : -0.38, 7, dt); T.rotation.z = Math.sin(e.t * (sliding ? 13 : sp || this.glad > 0 ? 11 : this.sleep ? 0.8 : 2.6) + e.bob) * (sliding ? 0.3 : 0.14);
  }
}

export class Blots {
  constructor(app, E, home) {
    this.app = app; this.E = E; this.home = home; const at = (x, z) => { const p = home.ch(x, 0, z); return [p.x, p.z]; }, a = home.sit.a + PI;      // (the pictures lie so that he can see them from his chair)
    this.spots = [[0.9, 4.3], [-2.4, 5.0], [3.6, 5.8], [-0.6, 7.4], [-5.0, 3.6]].map(([x, z], i) => { const [X, Z] = at(x, z); return new Drawing(E, X, Z, a + [0.1, -0.22, 0.3, -0.05, -0.5][i]); });
    this.list = [0.44, 0.36, 0.3].map((s, i) => { const b = new Blot(app, E, i, s), [X, Z] = at(-1.2 + i * 1.3, 2.9 + i * 0.4); b.place(X, Z); return b; }); this.at = at; this.next = 0; this.day = -1; this.on = false; this.set(false);
  }
  set(on) { this.on = on; for (const b of this.list) b.root.visible = on; if (!on) { for (const d of this.spots) { d.state = 'free'; d.m.visible = false; } for (const b of this.list) b.job = null; this.next = 0; } }
  get busy() { return this.list.some(b => b.job); }
  update(dt, focus, S) {
    if (!this.on) return; const H = this.home, app = this.app, P = app.player.pos, far = Math.hypot(focus.x - H.sit.x, focus.z - H.sit.z) > 70, night = H.night; for (const b of this.list) b.root.visible = !far; for (const d of this.spots) d.update(dt); if (far) return;
    // a new morning: the wind has been here
    const day = (S && S.days) || 1; if (day !== this.day) { this.day = day; this.next = 0; for (const d of this.spots) if (d.state !== 'free' && d.state !== 'going') { d.state = 'going'; for (const b of this.list) if (b.job && b.job.d === d) b.job = null; } }
    const head = _a.set(P.x, P.y + 0.75, P.z), still = app.state === 'talk' && app.dialogue && app.dialogue.who === H.who;
    for (const b of this.list) {
      const J = b.job, d = Math.hypot(P.x - b.p.x, P.z - b.p.z); let look = d < 6 ? head : null;
      if (J) {
        // to the beginning of the line, along it, up, and to the next one
        const D = J.d; look = null; if (J.st === 'to') { J.sliding = false; if (!b.to) { J.st = 'line'; } } else if (J.st === 'line') { J.sliding = true; const end = D.draw(dt * 0.8); D.at(_b); b.go(_b.x, _b.z, 4); if (end) { if (D.next()) { D.at(_b); J.st = 'to'; b.go(_b.x, _b.z, 1.9); } else { J.st = 'back'; J.sliding = false; J.t = 0; const u = D.world(rand(-0.5, 0.5), -1.5, _b); b.go(u.x, u.z, 1.9); } } }
        else { J.t += dt; if (!b.to) { look = _b.set(D.x, b.p.y, D.z); if (!J.glad && J.t > 0.9) { J.glad = 1; b.glad = 1.5; app.bus.emit('blot', { s: 'glad', p: b.p, i: b.i }); } if (J.t > 4) { b.job = null; b.wait = rand(4, 11); } } }
      } else {
        b.wait -= dt; const bed = night && !this.list.some(q => q.job); if (bed && !b.sleep) { b.sleep = true; const u = this.at([-0.62, 0.58, 0.05][b.i], [1.5, 1.62, 1.95][b.i]); b.go(u[0], u[1]); } else if (!bed && b.sleep) { b.sleep = false; b.wait = 1 + b.i * 1.4; b.glad = 0.8; } if (b.sleep) { b.update(dt, null); continue; }
        // too close: out of the way (but not very far, it wants to see who it is)
        if (d < 0.95 && !H.seat) { const a = Math.atan2(b.p.x - P.x, b.p.z - P.z) + rand(-0.4, 0.4); b.go(b.p.x + Math.sin(a) * 1.3, b.p.z + Math.cos(a) * 1.3, 2.6); }
        if (b.wait <= 0 && !b.to) {
          b.wait = rand(3, 8); const D = !night && !still && this.spots.find(q => q.state === 'free'); if (D && !this.list.some(q => q !== b && q.job && q.job.st !== 'back') && this.next < this.spots.length) { D.begin(ORDER[(this.next + (day - 1) * 2) % ORDER.length === 0 || this.next === 0 ? 0 : 1 + (this.next - 1 + (day - 1) * 3) % (ORDER.length - 1)], day); this.next++; D.at(_b); b.job = { d: D, st: 'to', sliding: false }; b.go(_b.x, _b.z, 1.9); app.bus.emit('blot', { s: 'off', p: b.p, i: b.i }); }
          else if (!still) { const u = this.at(rand(-3.2, 3), night ? rand(1.6, 2.6) : rand(1.9, 4.4)); b.go(u[0], u[1]); }
        }
        // (when somebody sits and looks at the sea, so does it; at night it sleeps)
        if (H.seat && !b.to && d > 2.5) look = null;
      }
      b.update(dt, look);
    }
  }
}
