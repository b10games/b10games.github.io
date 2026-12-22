// The lots round the sleeping weapons of Neon City. A block in the city is a hundred metres wide: with nothing but a
// little scene in the middle it would be a bare field, so each of the four has a place of its own round it.
//   neonfangs   the back yard of the night market: containers to climb, carts parked under their awnings, strings of
//               bulbs from pole to pole, puddles that hold the neon
//   frostline   an old cold store: silos, tanks on cradles, pipes across the floor, and frost creeping over the steel
//   bassline    an open-air dance floor: rings of tiles that light up on the beat, towers of moving lamps, a bar,
//               palms wound with lights and a few holograms who never stopped dancing
//   hush        a forgotten square: the lamps have bent down towards the pool as if they were listening to it
// The ring of a trial (13.5 m) is always kept clear. Local space is the scene's own: +z is the side people come from.
import { THREE, U, worldMat, patchWorld, glowMat, tint, merge, place, TAU, clamp } from '../core/engine.js';
import { Kit } from './rest_props.js';
import { nightGlowMat } from './city_mats.js';
import { lampsAt } from './city_build.js';

const PI = Math.PI, CLEAR = 14.8, SIZE = { neonfangs: 27, frostline: 28, bassline: 31, hush: 25 };   // (half the width of each floor)
const COLS = ['#ff7ab8', '#ffd25a', '#5ee0ff', '#b48cff', '#7cff9a', '#ff9a5a'];

// ---------- the floors: painted by the graphics card (p: metres from the middle, r: how far) ----------
const FNS = `
uniform float lt;
// what a puddle shows at night: upright streaks of the signs behind it, a little broken by ripples
vec3 lotSheen(vec2 p){ vec2 d = normalize(vWP.xz - cameraPosition.xz); float a = atan(d.y, d.x) * 9. + tt_noise(p * 2.6 + lt * 0.35) * 0.16, h = tt_noise(vec2(a, 3.)), s = smoothstep(0.35, 0.8, tt_noise(vec2(a * 3.1, 9.)));
  vec3 c = h < 0.42 ? vec3(1.0, 0.28, 0.72) : h < 0.62 ? vec3(0.2, 0.85, 1.0) : vec3(1.0, 0.66, 0.28); return c * (0.12 + 0.88 * s) + vec3(0.05, 0.06, 0.12); }
float lotLine(float d, float w){ return 1. - smoothstep(w, w + 0.05, abs(d)); }`;
const FLOORS = {
  neonfangs: `
    float n = tt_noise(p * 0.35) * 0.6 + tt_noise(p * 1.7) * 0.4, worn = smoothstep(0.32, 0.6, tt_noise(p * 0.8 + 9.));
    col = vec3(0.105, 0.1, 0.14) * (0.72 + 0.56 * n); vec2 s = abs(fract(p / 4.) - 0.5); col *= 1. - 0.4 * smoothstep(0.487, 0.495, max(s.x, s.y));
    // bays where the carts are parked, and the worn circle they turn in
    float bay = step(17., abs(p.x)) * step(abs(p.x), 24.) * step(abs(p.y), 18.) * lotLine((fract(p.y / 4.5) - 0.5) * 4.5, 0.06);
    float back = lotLine(abs(p.x) - 24., 0.06) * step(abs(p.y), 18.);
    col = mix(col, vec3(0.7, 0.72, 0.78), max(bay, back) * worn * 0.75); col = mix(col, vec3(0.8, 0.56, 0.1), max(lotLine(r - 14.2, 0.09), lotLine(r - 14.7, 0.04)) * worn * 0.8);
    float oil = smoothstep(0.5, 0.85, tt_noise(p * 0.55 + 21.)); col *= 1. - oil * 0.3;
    float wet = smoothstep(0.57, 0.7, tt_noise(p * 0.12 + 3.) * 0.65 + tt_noise(p * 0.42) * 0.35), graze = 1. - abs(normalize(vWP - cameraPosition).y); col *= 1. - 0.3 * wet;
    totalEmissiveRadiance += (lotSheen(p) * uNight * 0.55 + vec3(0.4, 0.5, 0.62) * (1. - uNight) * 0.4) * wet * (0.08 + 0.92 * graze * graze * graze);`,
  frostline: `
    vec2 c = floor(p / 3.), f = fract(p / 3.); float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * 3.;
    col = mix(vec3(0.15, 0.18, 0.23), vec3(0.21, 0.245, 0.3), tt_hash(c)) * (0.8 + 0.4 * tt_noise(p * 1.3)); vec2 q = abs(fract(p * 2.6 + step(0.5, fract(p.y * 1.3)) * vec2(0.5, 0.)) - 0.5); col *= 1. + 0.16 * step(abs(q.x - q.y), 0.09) * step(q.x, 0.3);
    col *= 1. - 0.5 * (1. - smoothstep(0.015, 0.06, e)); col = mix(col, vec3(0.44, 0.48, 0.56), 1. - smoothstep(0.045, 0.075, length(abs(f - 0.5) * 3. - vec2(1.34))));
    float mm = max(abs(p.x), abs(p.y)), hz = step(hw - 2.4, mm) * step(mm, hw - 0.8), st = step(0.5, fract((p.x + p.y) / 1.7)); col = mix(col, mix(vec3(0.045), vec3(0.85, 0.58, 0.07), st) * (0.6 + 0.4 * tt_noise(p * 0.9)), hz * 0.9);
    // frost that has crept out from the capsule, further in some directions than in others
    vec2 dv = p / max(r, 0.01); float reach = 9. + 6. * tt_noise(dv * 2.3 + 5.) + 3.5 * tt_noise(dv * 6. + 2.), k = 1. - smoothstep(reach - 8., reach, r + 2.6 * tt_noise(p * 0.9) + 1.2 * tt_noise(p * 2.7)); k *= 0.5 + 0.5 * smoothstep(0.25, 0.7, tt_noise(p * 3.1));
    col = mix(col, vec3(0.74, 0.9, 1.0), k * 0.85); totalEmissiveRadiance += vec3(0.25, 0.62, 0.85) * k * (0.02 + uNight * 0.13);`,
  bassline: `
    float n = tt_noise(p * 0.7) * 0.5 + tt_noise(p * 2.9) * 0.5; vec2 b = vec2(fract(p.x / 1.1), fract(p.y / 6.6 + floor(p.x / 1.1) * 0.37)); col = vec3(0.16, 0.13, 0.22) * (0.8 + 0.35 * n) * (1. - 0.4 * (1. - smoothstep(0.0, 0.05, min(b.x, 1. - b.x)))) * (1. - 0.4 * (1. - smoothstep(0.0, 0.01, min(b.y, 1. - b.y))));
    // rings of tiles: on every beat other ones light up
    float q = (r - 3.1) / 2.1, ring = floor(q); if (ring >= 0. && ring < 7.) {
      float N = 12. + ring * 8., an = (atan(p.y, p.x) / 6.2831853 + 0.5) * N, seg = floor(an), fq = fract(q), fa = fract(an), wide = r * 6.2831853 / N, e = min(min(fq, 1. - fq) * 2.1, min(fa, 1. - fa) * wide);
      float beat = fract(lt / 0.6), k = pow(1. - beat, 2.5), on = step(0.6, tt_hash(vec2(ring * 7.3 + 1.7, seg + floor(lt / 0.6) * 3.1))), h = fract(ring * 0.37 + tt_hash(vec2(seg, ring)) * 0.6);
      vec3 hue = h < 0.34 ? vec3(1.0, 0.32, 0.72) : h < 0.67 ? vec3(0.24, 0.84, 1.0) : vec3(1.0, 0.66, 0.24); float tile = smoothstep(0.05, 0.09, e); col = mix(vec3(0.035, 0.03, 0.055), vec3(0.1, 0.09, 0.15) + hue * 0.07, tile);
      totalEmissiveRadiance += hue * tile * (0.05 + on * k * 0.95) * (0.16 + 0.84 * uNight) * (0.75 + 0.25 * smoothstep(0.05, 0.5, e)); }`,
  hush: `
    vec2 c = floor(p / 1.5), f = fract(p / 1.5); float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); col = vec3(0.2, 0.19, 0.25) * (0.68 + 0.42 * tt_hash(c)) * (0.72 + 0.5 * tt_noise(p * 1.1)); col *= 1. - 0.45 * (1. - smoothstep(0.015, 0.05, e));
    col *= 1. - 0.45 * smoothstep(0.4, 0.75, tt_noise(p * 0.16 + 2.) * 0.7 + tt_noise(p * 0.7) * 0.3); col = mix(col, vec3(0.075, 0.062, 0.07) * (0.6 + 0.8 * tt_noise(p * 4.)), step(0.93, tt_hash(c + 7.)) * smoothstep(0.02, 0.07, e));
    col = mix(col, vec3(0.13, 0.19, 0.1) * (0.6 + 0.8 * tt_noise(p * 9.)), (1. - smoothstep(0.03, 0.12, e + 0.05 * tt_noise(p * 6.))) * smoothstep(0.45, 0.62, tt_noise(p * 0.3 + 11.)));
    float cr = abs(tt_noise(p * 0.55 + 4.) - 0.5) + abs(tt_noise(p * 2.1) - 0.5) * 0.12; col *= 1. - 0.6 * (1. - smoothstep(0.004, 0.02, cr));
    // the stones have gone dark round the pool, and something runs in the cracks
    float dk = smoothstep(2.6, 16., r + 4. * (tt_noise(p * 0.45) - 0.5)); col *= mix(0.07, 1., dk); float a = lt * 0.35 - r * 0.5; totalEmissiveRadiance += vec3(0.52, 0.2, 1.0) * (1. - smoothstep(0.004, 0.018, cr)) * (1. - smoothstep(5., 18., r)) * (0.5 + 0.5 * sin(a)) * (0.18 + 0.6 * uNight);`
};
function floorMat(kind, uni) {
  const o = { wrap: 0.3, corr: 'frag' }, m = worldMat(o);
  m.onBeforeCompile = (sh) => {
    patchWorld(sh, o); sh.uniforms.lt = uni;
    sh.vertexShader = 'varying vec2 vLP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position.xz;');
    sh.fragmentShader = 'varying vec2 vLP;\n' + sh.fragmentShader.replace('void main() {', FNS + '\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vLP; float r = length(p), hw = ${SIZE[kind].toFixed(1)}; vec3 col = diffuseColor.rgb; ${FLOORS[kind]}
        float rim = max(abs(p.x), abs(p.y)); diffuseColor.rgb = mix(col, vec3(0.5, 0.5, 0.56), smoothstep(hw - 0.42, hw - 0.36, rim) * 0.85); }`);
  };
  m.customProgramCacheKey = () => 'tt|lot|' + kind; m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -2; return m;
}

// ---------- building blocks ----------
// (N: pieces that only glow properly at night, like bulbs and lamps)
class Lot extends Kit {
  constructor(seed) { super(seed); this.N = []; this.L = []; this.beams = []; this.extra = []; this.vents = []; }
  // a box tipped over round its own long side, then turned
  slab(w, h, d, c, x, y, z, tilt, a) { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(tilt); return this.put(g, c, x, y, z, 0, a, 0); }
  // light that falls on the ground
  glow(x, z, r, color, k = 1) { const g = new THREE.RingGeometry(0.001, r, 26, 5), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(color); for (let i = 0; i < P.count; i++) { const q = Math.min(1, Math.hypot(P.getX(i), P.getY(i)) / r), v = k * (1 - q * q) ** 2; C.set([c.r * v, c.g * v, c.b * v], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.rotateX(-PI / 2); g.translate(x, 0.07, z); this.L.push(g); return this; }
  bulb(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) { this.N.push(tint(place(geo, x, y, z, rx, ry, rz, 1, 1, 1), color)); return this; }
  turned(x, z, a) { const c = Math.cos(a), s = Math.sin(a); return (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]; }
  // a shipping container (its long side along x): ribs, corner posts, doors with their bars. It can be stood on.
  container(x, y, z, a, c, dark) {
    const L = 6.1, H = 2.6, W = 2.44, at = this.turned(x, z, a); this.box(L - 0.08, H - 0.12, W - 0.14, c, x, y + H / 2, z, 0, a, 0);
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const [px, pz] = at(-2.8 + i * 0.43, s * (W / 2 - 0.05)); this.box(0.2, H - 0.42, 0.09, c, px, y + H / 2, pz, 0, a, 0); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [px, pz] = at(sx * (L / 2 - 0.08), sz * (W / 2 - 0.08)); this.box(0.17, H, 0.17, dark, px, y + H / 2, pz, 0, a, 0); }
    for (const h of [0.08, H - 0.08]) for (const s of [-1, 1]) { const [px, pz] = at(0, s * (W / 2 - 0.06)); this.box(L, 0.16, 0.13, dark, px, y + h, pz, 0, a, 0); const [qx, qz] = at(s * (L / 2 - 0.06), 0); this.box(0.13, 0.16, W, dark, qx, y + h, qz, 0, a, 0); }
    for (const s of [-1, 1]) { const [px, pz] = at(L / 2 + 0.01, s * 0.57); this.box(0.06, H - 0.36, 1.1, c, px, y + H / 2, pz, 0, a, 0); for (const o of [-0.24, 0.24]) { const [qx, qz] = at(L / 2 + 0.07, s * 0.57 + o); this.cyl(0.026, 0.026, H - 0.3, 6, '#c8ccd8', qx, y + H / 2, qz); } }
    this.wall(x, z, L / 2, W / 2, y + H, -a, { y0: y - 0.35, bld: true }); return at;
  }
  crate(x, y, z, s, a, c = '#5b4a78', trim = '#33284a') { this.box(s, s, s, c, x, y + s / 2, z, 0, a, 0); for (const h of [0.04, s - 0.04]) this.box(s + 0.05, 0.08, s + 0.05, trim, x, y + h, z, 0, a, 0); this.wall(x, z, s / 2, s / 2, y + s, -a, { y0: y - 0.3 }); }
  barrel(x, z, c, r = 0.32, h = 0.95) { this.cyl(r, r, h, 14, c, x, h / 2, z); for (const y of [0.05, h * 0.36, h * 0.68, h - 0.04]) this.cyl(r + 0.02, r + 0.02, 0.05, 14, '#2c3040', x, y, z); this.bump(x, z, r + 0.02, h); }
  // a wire that hangs between two points, bulbs along it
  string(a, b, sag, n, cols = COLS) { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8; p.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * PI) * sag, a[2] + (b[2] - a[2]) * u]); } this.limb(p, 0.018, 0.018, '#15161f', 4, 16); for (let i = 1; i < n; i++) { const u = i / n; this.bulb(new THREE.SphereGeometry(0.11, 7, 5), cols[i % cols.length], a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * PI) * sag - 0.12, a[2] + (b[2] - a[2]) * u); } }
  pole(x, z, h, c = '#3c414e', r = 0.075) { this.cyl(r * 0.8, r, h, 8, c, x, h / 2, z); this.cyl(r * 2.2, r * 2.6, 0.22, 8, c, x, 0.1, z); this.bump(x, z, r + 0.05, h, { noCam: true, noStand: true }); }
  // a street cook's cart: wheels, counter, a striped awning, lanterns
  cart(x, z, a, c1, c2, glow) {
    const at = this.turned(x, z, a), B = (w, h, d, c, lx, y, lz, rx = 0) => { const [px, pz] = at(lx, lz); this.slab(w, h, d, c, px, y, pz, rx, a); };
    B(2.5, 0.78, 1.05, '#6a4a3c', 0, 0.76, 0); B(2.62, 0.07, 1.2, '#c9a678', 0, 1.18, 0); B(2.52, 0.1, 1.07, c1, 0, 0.98, 0); B(2.5, 0.05, 0.42, '#8a6a50', 0, 0.42, 0.62);
    for (const s of [-1, 1]) { const [wx, wz] = at(s * 1.32, -0.05); this.put(new THREE.TorusGeometry(0.4, 0.055, 6, 18), '#23242e', wx, 0.45, wz, 0, a + PI / 2, 0); for (let i = 0; i < 4; i++) this.box(0.035, 0.76, 0.035, '#8a6a50', wx, 0.45, wz, i * PI / 4, a, 0); }
    for (const sx of [-1.18, 1.18]) for (const sz of [-0.5, 0.5]) { const [px, pz] = at(sx, sz); this.cyl(0.03, 0.03, 1.5, 6, '#3c3e4c', px, 1.92, pz); }
    for (let i = 0; i < 7; i++) B(0.42, 0.05, 1.75, i % 2 ? c1 : c2, -1.26 + i * 0.42, 2.7, 0.1, 0.17); for (let i = 0; i < 7; i++) B(0.42, 0.2, 0.04, i % 2 ? c1 : c2, -1.26 + i * 0.42, 2.47, 0.95);
    for (let i = 0; i < 4; i++) { const [px, pz] = at(-0.95 + i * 0.63, 0.86); const g = new THREE.SphereGeometry(0.13, 9, 7); g.scale(1, 1.25, 1); this.bulb(g, glow, px, 2.24, pz); }
    for (let i = 0; i < 3; i++) { const [px, pz] = at(-0.8 + i * 0.5, -0.1); this.cyl(0.15, 0.11, 0.2, 10, ['#c8ccd8', c1, '#e8d8b0'][i], px, 1.31, pz); } const [gx, gz] = at(0, 1.3); this.glow(gx, gz, 3.1, glow, 0.5); this.wall(x, z, 1.32, 0.62, 1.22, -a); return at;
  }
  fence(x0, z0, x1, z1, h = 1.9, c = '#5a6078') {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.round(L / 2.4), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; for (let i = 0; i <= n; i++) { const u = i / n; this.cyl(0.04, 0.045, h + 0.1, 6, c, x0 + (x1 - x0) * u, h / 2, z0 + (z1 - z0) * u); }
    for (const y of [0.1, h]) this.box(L, 0.045, 0.045, c, mx, y, mz, 0, a, 0);
    // (the mesh: thin wires both ways)
    for (let i = 1; i < L / 0.32; i++) { const u = i * 0.32 / L; this.box(0.012, h - 0.1, 0.012, c, x0 + (x1 - x0) * u, h / 2 + 0.05, z0 + (z1 - z0) * u, 0, a, 0); } for (let i = 1; i < h / 0.32; i++) this.box(L, 0.012, 0.012, c, mx, i * 0.32, mz, 0, a, 0);
    this.wall(mx, mz, L / 2, 0.09, h + 0.05, -a, { noCam: true, noStand: true });
  }
  // a machine that sells drinks, with a front that lights up
  vending(x, z, a, c, glow) { const at = this.turned(x, z, a); this.box(1.05, 2.0, 0.8, c, x, 1.0, z, 0, a, 0); this.box(1.09, 0.1, 0.84, '#20222e', x, 0.05, z, 0, a, 0); const [px, pz] = at(-0.13, 0.405); this.box(0.7, 1.3, 0.02, '#141a28', px, 1.2, pz, 0, a, 0); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const [qx, qz] = at(-0.4 + i * 0.18, 0.425); this.bulb(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 7), COLS[(i + j * 2) % 6], qx, 0.72 + j * 0.31, qz); } const [bx, bz] = at(0, 0.41); this.bulb(new THREE.BoxGeometry(1.0, 0.07, 0.03), glow, bx, 1.93, bz, 0, a, 0); const [gx, gz] = at(0, 1.2); this.glow(gx, gz, 2.4, glow, 0.45); this.wall(x, z, 0.53, 0.4, 2, -a, { bld: true }); return at; }
  // a picture on a wall (draw: what is on it); lit: letters of light
  board(draw, W, H, w, h, x, y, z, a, o = {}) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); draw(c, W, H); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = o.lit ? nightGlowMat('#ffffff', { k: o.k ?? 1.5, day: 0.5, add: !!o.add, double: !!o.double }) : worldMat({ map: t, transparent: !!o.cut, wrap: 0.4, depthWrite: !o.cut }); if (o.lit) m.map = t; if (o.cut) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = a; q.renderOrder = o.cut || o.add ? 2 : 0; this.extra.push(q); return q;
  }
  // a beam of a moving lamp
  beam(x, y, z, color, len, r) { const g = new THREE.CylinderGeometry(0.1, r, len, 14, 1, true); g.translate(0, -len / 2, 0); const m = new THREE.Mesh(g, glowMat(color, { add: true, opacity: 0.1, double: true, depthWrite: false })); m.position.set(x, y, z); m.renderOrder = 4; this.beams.push(m); this.extra.push(m); return m; }
}
const neon = (txt, color, size = 120) => (c, W, H) => { c.clearRect(0, 0, W, H); c.font = `900 ${size}px "Arial Black", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = color; c.shadowBlur = 26; c.lineWidth = 8; c.strokeStyle = color; c.strokeText(txt, W / 2, H / 2 + 4); c.shadowBlur = 6; c.lineWidth = 2.5; c.strokeStyle = '#ffffff'; c.strokeText(txt, W / 2, H / 2 + 4); };

// ---------- the four places ----------
const LOTS = {
  neonfangs() {
    const K = new Lot(41), red = '#b0483e', teal = '#2f8088', must = '#c8932e', vio = '#6a4a9c', dk = '#2a2c3a';
    // containers along the back and both sides, two of them stacked (crates lead up to the roof)
    K.container(-12, 0, -19.9, 0, teal, dk); K.container(-5.4, 0, -19.6, 0.03, red, dk); K.container(-9, 2.6, -19.8, -0.03, must, dk); K.container(7.6, 0, -20.2, -0.1, vio, dk); K.container(-20.4, 0, -12.4, PI / 2, red, dk); K.container(-20.6, 0, -5.8, PI / 2 + 0.05, teal, dk); K.container(20.6, 0, -13.6, PI / 2 - 0.04, must, dk);
    K.crate(-0.9, 0, -18.4, 1.2, 0.2); K.crate(0.4, 0, -18.8, 0.8, -0.3, '#7a5a3a', '#4a3524'); K.crate(-1.5, 0, -17.2, 0.6, 0.5, '#4a6a78', '#2a3e48'); K.crate(-4.2, 2.6, -19.6, 1.15, 0.12); K.crate(12.4, 0, -19.2, 1.1, 0.35, '#7a5a3a', '#4a3524'); K.crate(12.3, 1.1, -19.2, 0.7, -0.2); K.crate(20.5, 2.6, -14.5, 1, 0.3, '#4a6a78', '#2a3e48');
    // the sign over it all, that can be seen from the street
    for (const x of [-13.2, 2.2]) { K.cyl(0.13, 0.16, 9.2, 8, dk, x, 4.6, -22.4); K.bump(x, -22.4, 0.2, 9, { noStand: true, noCam: true }); } for (const y of [5.9, 9]) K.box(15.6, 0.1, 0.1, dk, -5.5, y, -22.4); for (let i = 0; i < 10; i++) K.box(0.05, 3.5, 0.05, dk, -12.4 + i * 1.53, 7.45, -22.45, 0, 0, i % 2 ? 0.45 : -0.45);
    K.board((c, W, H) => { neon('BACK LANES', '#5ae8ff', 150)(c, W, H - 90); c.globalCompositeOperation = 'lighter'; c.save(); c.translate(0, 132); c.font = '900 58px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = c.strokeStyle = '#ff5ad0'; c.shadowBlur = 18; c.lineWidth = 5; c.strokeText('of Lumen Row', W / 2, 62); c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = '#fff'; c.strokeText('of Lumen Row', W / 2, 62); c.restore(); }, 1120, 240, 14, 3, -5.5, 7.45, -22.3, 0, { lit: true, add: true, k: 2, double: true });
    // what somebody painted on them one night
    K.board((c, W, H) => {
      c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round'; const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#ff5ad0'); g.addColorStop(0.5, '#ffd25a'); g.addColorStop(1, '#5ae8ff');
      // a cat with lightning for whiskers, looking back over its shoulder
      c.fillStyle = g; c.beginPath(); c.moveTo(90, 250); c.quadraticCurveTo(70, 110, 160, 104); c.lineTo(172, 40); c.lineTo(216, 92); c.lineTo(268, 92); c.lineTo(312, 40); c.lineTo(324, 104); c.quadraticCurveTo(414, 110, 394, 250); c.closePath(); c.fill(); c.lineWidth = 9; c.strokeStyle = '#1a1424'; c.stroke();
      c.fillStyle = '#1a1424'; for (const x of [196, 288]) { c.beginPath(); c.ellipse(x, 152, 21, 27, 0, 0, TAU); c.fill(); } c.fillStyle = '#aaff5a'; for (const x of [202, 294]) { c.beginPath(); c.ellipse(x, 146, 9, 15, 0, 0, TAU); c.fill(); }
      c.lineWidth = 7; c.beginPath(); c.moveTo(222, 196); c.quadraticCurveTo(242, 214, 262, 196); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 6; for (const s of [-1, 1]) for (const y of [182, 206]) { c.beginPath(); c.moveTo(242 + s * 62, y); c.lineTo(242 + s * 112, y - 14); c.lineTo(242 + s * 104, y + 8); c.lineTo(242 + s * 168, y - 8); c.stroke(); }
      c.font = 'italic 900 74px "Arial Black", Arial, sans-serif'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#1a1424'; c.strokeText('STAY UP', 440, 96); c.fillStyle = '#5ae8ff'; c.fillText('STAY UP', 440, 96); c.strokeText('LATE', 520, 180); c.fillStyle = '#ff5ad0'; c.fillText('LATE', 520, 180);
    }, 840, 280, 5.6, 1.9, -12, 1.32, -18.6, 0, { cut: true });
    // an advert for a bowl of noodles
    K.board((c, W, H) => {
      c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#ffe9c0'; c.beginPath(); c.arc(150, 130, 112, 0, TAU); c.fill(); c.lineWidth = 8; c.strokeStyle = '#241a30'; c.stroke();
      c.strokeStyle = '#e8a03a'; c.lineWidth = 9; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(92 + i * 22, 140); c.quadraticCurveTo(84 + i * 24, 112, 100 + i * 21, 96); c.stroke(); } c.fillStyle = '#d8405a'; c.beginPath(); c.moveTo(66, 132); c.lineTo(234, 132); c.quadraticCurveTo(222, 208, 150, 210); c.quadraticCurveTo(78, 208, 66, 132); c.fill(); c.strokeStyle = '#241a30'; c.lineWidth = 7; c.stroke();
      c.strokeStyle = '#8a5a3a'; c.lineWidth = 7; for (const o of [0, 16]) { c.beginPath(); c.moveTo(168 + o, 118); c.lineTo(236 + o, 30); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; for (const x of [112, 146]) { c.beginPath(); c.moveTo(x, 84); c.bezierCurveTo(x - 16, 66, x + 16, 54, x, 34); c.stroke(); }
      c.font = '900 62px "Arial Black", Arial, sans-serif'; c.textBaseline = 'middle'; c.lineWidth = 11; c.strokeStyle = '#241a30'; for (const [t, y, f] of [['JUNO\'S', 84, '#ffe9c0'], ['NOODLES', 156, '#ffb43a']]) { c.strokeText(t, 290, y); c.fillStyle = f; c.fillText(t, 290, y); } c.font = 'bold 30px Arial, sans-serif'; c.fillStyle = '#c8f4ff'; c.fillText('two streets that way  \u2192', 292, 214);
    }, 720, 260, 5.2, 1.88, 7.75, 1.32, -18.9, -0.1, { cut: true });
    // the carts, parked for the day (their lanterns come on at night)
    K.cart(-17.7, 1.6, PI / 2, '#ff6aa0', '#fff0f6', '#ffd0a0'); K.cart(-17.9, 6.4, PI / 2 + 0.06, '#ffb43a', '#fff4dc', '#ffe0a0'); K.cart(17.8, -6.2, -PI / 2, '#5ee0ff', '#e8fcff', '#c8f4ff'); K.cart(17.6, -0.9, -PI / 2 - 0.07, '#7cff9a', '#effff2', '#ffe8a8'); K.cart(17.9, 4.2, -PI / 2 + 0.05, '#b48cff', '#f4eeff', '#ffd8f0');
    K.vending(19.6, 9.6, -PI / 2, '#c83a6a', '#ff9ad0'); K.vending(19.6, 10.9, -PI / 2, '#2a6a9a', '#9ae8ff'); K.vending(-19.8, 11.6, PI / 2, '#3a7a5a', '#a8ffc8');
    for (const [x, z, c] of [[16.4, -17.6, '#2f8088'], [17.2, -18.1, '#b0483e'], [-14.6, 15.4, '#6a4a9c'], [-15.4, 15.8, '#2f8088'], [15.2, 16.2, '#c8932e']]) K.barrel(x, z, c);
    // an oil drum with a fire in it, and something to sit on round it
    K.barrel(-17.4, 18.6, '#6a4a3a', 0.4, 0.9); K.bulb(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 12), '#ff8a3c', -17.4, 0.9, 18.6); K.glow(-17.4, 18.6, 5, '#ff9a4a', 0.75); K.fire = [-17.4, 0.95, 18.6]; for (const a of [0.4, 2.0, 3.7]) K.crate(-17.4 + Math.cos(a) * 1.9, 0, 18.6 + Math.sin(a) * 1.9, 0.55, a, '#7a5a3a', '#4a3524');
    for (const [x, z, a] of [[-15.6, -15.8, 0.3], [-17.2, -16.7, -0.2]]) { for (let i = 0; i < 5; i++) { const [px, pz] = K.turned(x, z, a)(0, -0.46 + i * 0.23); K.box(1.3, 0.05, 0.16, '#a8845a', px, 0.14, pz, 0, a, 0); } for (const q of [-0.5, 0, 0.5]) { const [px, pz] = K.turned(x, z, a)(q, 0); K.box(0.1, 0.1, 1.05, '#8a6a46', px, 0.06, pz, 0, a, 0); } }
    // poles, and the strings of bulbs between them (round the ring, never across it)
    const P = [[-15.4, -15.2], [15.4, -15.2], [15.4, 14.4], [-15.4, 13.6]], Q = [[-13.2, -22.3], [22.5, -20], [24, 23], [-24, 23]]; for (const [x, z] of [...P, Q[1], Q[2], Q[3]]) K.pole(x, z, 6.4);
    for (let i = 0; i < 4; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 4]; K.string([ax, 6.3, az], [bx, 6.3, bz], 1.5, 17); K.string([ax, 6.2, az], [Q[i][0], i ? 6.3 : 8.8, Q[i][1]], 0.7, 8); } K.string([15.4, 6.2, -15.2], [2.2, 8.8, -22.3], 1, 12);
    K.fence(-26, 25.6, -7, 25.6); K.fence(7, 25.6, 26, 25.6); K.fence(26.2, 25.2, 26.2, 14); K.fence(-26.2, 25.2, -26.2, 12); K.vents = [[-9.5, 16.4, '#c8d8ff'], [16.2, 12.6, '#ffc8f0']]; for (const [x, z] of K.vents) { for (let i = 0; i < 6; i++) K.box(1.1, 0.04, 0.08, '#15161f', x, 0.05, z - 0.4 + i * 0.16); }
    K.lamps = [[-22.4, 17.4, 1.8], [23.2, 17, -1.9]]; return K;
  },
  frostline() {
    const K = new Lot(43), met = '#8a94a8', dk = '#39404f', rust = '#b8623e', ice = '#cfefff';
    // three silos in the back corner, joined at the top by a walkway
    const silo = (x, z, r, h) => { K.cyl(r, r, h, 22, met, x, h / 2 + 0.5, z); K.put(new THREE.SphereGeometry(r, 22, 8, 0, TAU, 0, PI / 2), '#a4aec0', x, h + 0.5, z, 0, 0, 0, 1, 0.42, 1); for (const y of [1.2, h * 0.5, h - 0.2]) K.cyl(r + 0.06, r + 0.06, 0.2, 22, dk, x, y + 0.3, z); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.box(0.3, 0.9, 0.3, dk, x + Math.cos(a) * r * 0.86, 0.4, z + Math.sin(a) * r * 0.86, 0, -a, 0); } K.lit(new THREE.TorusGeometry(r + 0.07, 0.04, 5, 44), '#7fe8ff', x, h * 0.72, z, PI / 2, 0, 0); K.bump(x, z, r + 0.1, h + 0.5, { bld: true, noStand: true }); for (let i = 0; i < 11; i++) { const a = K.r(0, TAU), l = K.r(0.3, 1.1); K.put(new THREE.ConeGeometry(0.08, l, 5), ice, x + Math.cos(a) * (r + 0.05), h * 0.5 + 0.2 - l / 2, z + Math.sin(a) * (r + 0.05), PI, 0, 0); } };
    silo(-17.4, -17.4, 3.4, 11); silo(-8.6, -20.6, 2.7, 8.5); silo(-20.6, -8.6, 2.7, 9.5); K.slab(7.4, 0.14, 1.1, dk, -13, 9.2, -19, 0, 0.35); K.slab(1.1, 0.14, 7.4, dk, -19, 10.1, -13, 0, 0.35);
    // tanks lying on cradles
    const tank = (x, z, a, c) => { const at = K.turned(x, z, a); K.cyl(1.5, 1.5, 7, 20, c, x, 1.95, z, 0, a, PI / 2); for (const s of [-1, 1]) { const [px, pz] = at(s * 3.5, 0); K.put(new THREE.SphereGeometry(1.5, 18, 12), c, px, 1.95, pz, 0, a, 0, 0.38, 1, 1); const [qx, qz] = at(s * 2.2, 0); K.box(0.5, 1.3, 2.7, dk, qx, 0.6, qz, 0, a, 0); K.cyl(1.54, 1.54, 0.18, 20, dk, qx, 1.95, qz, 0, a, PI / 2); } const [vx, vz] = at(0.6, 0); K.cyl(0.24, 0.24, 0.5, 10, dk, vx, 3.55, vz); K.put(new THREE.TorusGeometry(0.34, 0.05, 6, 16), '#d84a3a', vx, 3.85, vz, PI / 2, 0, 0); K.wall(x, z, 3.9, 1.45, 3.45, -a, { bld: true }); };
    tank(17.8, -13.4, PI / 2, rust); tank(21.6, -14, PI / 2 + 0.03, '#7c8aa2'); tank(-19.6, 14.4, PI / 2 - 0.05, '#7c8aa2');
    // pipes over the floor to the capsule (low enough to step over) and through the wall
    const collar = (a, b, r) => { const g = new THREE.CylinderGeometry(r, r, 0.18, 12), d = Math.hypot(b[0] - a[0], b[2] - a[2]); g.rotateX(PI / 2); g.rotateX(-Math.atan2(b[1] - a[1], d)); K.put(g, dk, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0); };
    const pipe = (pts, r, c) => { K.limb(pts, r, r, c, 9, 40); for (let i = 1; i < pts.length; i++) collar(pts[i - 1], pts[i], r * 1.4); };
    pipe([[-15.2, 1.6, -15.2], [-13.6, 0.4, -13.6], [-10, 0.12, -10.4], [-6.4, 0.1, -7], [-3.4, 0.06, -3.2], [-1.6, 0.05, -1.6]], 0.2, rust); pipe([[-18.2, 1.4, -8], [-15.4, 0.3, -7.2], [-10.5, 0.1, -6], [-6.4, 0.08, -3.2], [-2, 0.05, -1.4]], 0.15, met); pipe([[16.4, 1.0, -9.6], [14, 0.25, -8.4], [9.5, 0.1, -6.4], [5.4, 0.08, -3.2], [2, 0.05, -1.4]], 0.17, met);
    // a rack of pipes over the back of the yard, from the silos to the tanks
    for (const x of [-3.6, 2.6, 8.8, 14.4]) { for (const z of [-20.4, -18.8]) { K.box(0.2, 5, 0.2, dk, x, 2.5, z); K.box(0.42, 0.12, 0.42, '#1c1e26', x, 0.08, z); } K.box(0.24, 0.2, 2.2, dk, x, 4.3, -19.6); K.box(0.24, 0.2, 2.2, dk, x, 5.0, -19.6); K.box(0.06, 0.06, 2.1, '#5a6478', x, 3.2, -19.6, 0.75, 0, 0); K.wall(x, -19.6, 0.14, 0.95, 5, 0, { noCam: true, noStand: true }); }
    for (const [z, y, r, c] of [[-20.2, 4.56, 0.2, rust], [-19.6, 4.52, 0.15, met], [-19.05, 4.54, 0.18, '#5a8aa8'], [-19.9, 5.22, 0.13, met], [-19.3, 5.25, 0.16, '#d8a030']]) { const e = 16.6 + (z + 20) * 1.2; pipe([[-6, y, z], [1, y, z], [8, y, z], [e - 1.6, y, z], [e, y - 0.6, z + 0.7], [17.8 + (z + 19.6) * 0.8, 3.5, -16.2]], r, c); }
    for (let i = 0; i < 20; i++) { const h = K.r(0.25, 0.9); K.put(new THREE.ConeGeometry(0.06, h, 5), ice, -5 + i * 1.03, 4.36 - h / 2, -19.6 + K.r(-0.5, 0.5), PI, 0, 0); }
    // a gate of pipes with its name on it, and warning lamps that turn
    for (const s of [-1, 1]) { K.cyl(0.24, 0.28, 5, 12, dk, s * 4.4, 2.5, 21.5); for (let i = 0; i < 5; i++) K.cyl(0.265, 0.27, 0.38, 12, i % 2 ? '#1c1e26' : '#e0a020', s * 4.4, 0.5 + i * 0.38, 21.5); K.bump(s * 4.4, 21.5, 0.32, 5, { noStand: true }); } K.cyl(0.22, 0.22, 9.2, 12, dk, 0, 5, 21.5, 0, 0, PI / 2); K.box(5.6, 1.15, 0.16, '#1b2230', 0, 4.15, 21.5); for (const s of [-1, 1]) K.cyl(0.03, 0.03, 0.5, 5, dk, s * 2.2, 4.85, 21.5);
    K.board((c, W, H) => { c.fillStyle = '#1b2230'; c.fillRect(0, 0, W, H); c.strokeStyle = '#7fe8ff'; c.lineWidth = 5; c.strokeRect(9, 9, W - 18, H - 18); c.fillStyle = '#d8f6ff'; c.font = '900 58px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('COLD STORE 7', W / 2, 47); c.fillStyle = '#7fe8ff'; c.font = 'bold 27px Arial, sans-serif'; c.fillText('Keep it closed. Keep it cold.', W / 2, 92); }, 560, 116, 5.4, 1.12, 0, 4.15, 21.6, 0, { lit: true, k: 1.1 }); K.glow(0, 22.6, 4.4, '#7fe8ff', 0.35);
    for (let i = 0; i < 9; i++) { const x = i < 5 ? 14.6 + (i % 3) * 0.78 : -12.6 - (i % 3) * 0.78, z = i < 5 ? 9.8 + Math.floor(i / 3) * 0.8 : 15.6 + Math.floor((i - 5) / 3) * 0.8; K.barrel(x, z, i % 3 === 1 ? rust : '#5a7a98'); }
    for (const [x, z, s] of [[15.9, -3.4, 1], [-15.9, 1.6, 0.9], [16.4, 4.6, 0.7], [-4.6, -15.8, 0.8], [6.4, -15.9, 1.1], [-14.6, 7.2, 0.6]]) { for (let i = 0; i < 7; i++) { const a = K.r(0, TAU), h = K.r(0.4, 1.5) * s; K.put(new THREE.CylinderGeometry(0, K.r(0.12, 0.26) * s, h, 5), ice, x + Math.cos(a) * 0.5 * s, h * 0.4, z + Math.sin(a) * 0.5 * s, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); } K.bump(x, z, 0.6 * s, 0.8 * s); }
    K.crate(14.6, 0, 16.4, 1.3, 0.2, '#4c5a70', '#2a3242'); K.crate(16.2, 0, 17, 1.0, -0.25, '#4c5a70', '#2a3242'); K.crate(14.8, 1.3, 16.5, 0.8, 0.6, '#6a7a90', '#2a3242'); K.crate(17.6, 0, 14.8, 1.2, 0.5, '#6a7a90', '#2a3242'); K.fence(-26.4, 26.6, -5.2, 26.6, 2.3); K.fence(5.2, 26.6, 26.4, 26.6, 2.3); K.fence(26.6, 26, 26.6, -7, 2.3); K.fence(-26.6, 26, -26.6, -3, 2.3);
    K.turn = [[-4.4, 5.25, 21.5], [4.4, 5.25, 21.5], [-8.6, 10.35, -20.6], [14.4, 5.4, -19.6]]; K.vents = [[-15.9, 1.6, '#d8f4ff'], [6.4, -15.9, '#d8f4ff'], [0, 0, '#d8f4ff'], [15.9, -3.4, '#d8f4ff']]; for (const [x, y, z] of K.turn) { K.cyl(0.13, 0.17, 0.12, 10, dk, x, y - 0.1, z); K.bulb(new THREE.SphereGeometry(0.15, 10, 8), '#ffa030', x, y + 0.05, z); }
    K.lamps = [[22.4, 7, -PI / 2], [-22.8, 4.6, PI / 2]]; return K;
  },
  bassline() {
    const K = new Lot(47), dk = '#26283c', mid = '#3a3d58', pink = '#ff8ad8', gold = '#ffb84a', cy = '#5ae8ff';
    // four towers of lamps
    for (const [x, z] of [[-18.5, -18.5], [18.5, -18.5], [18.5, 18.5], [-18.5, 18.5]]) {
      for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) K.cyl(0.035, 0.035, 7, 6, '#9aa0b8', x + a, 3.5, z + b); for (let i = 0; i < 11; i++) for (const [a, b, r] of [[0, -0.3, 0], [0, 0.3, 0], [-0.3, 0, PI / 2], [0.3, 0, PI / 2]]) K.box(0.84, 0.025, 0.025, '#9aa0b8', x + a, 0.55 + i * 0.6, z + b, 0, r, i % 2 ? 0.78 : -0.78);
      K.box(1.2, 0.3, 1.2, dk, x, 0.12, z); K.box(1.9, 0.14, 1.9, dk, x, 7.05, z); K.bump(x, z, 0.62, 7.2, { noStand: true, noCam: true }); K.bulb(new THREE.TorusGeometry(0.62, 0.03, 5, 28), pink, x, 0.32, z, PI / 2, 0, 0);
      for (let i = 0; i < 2; i++) { const c = [pink, cy, gold, '#a88aff'][(i + (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)) % 4], bx = x + (i ? 0.6 : -0.6), m = K.beam(bx, 6.75, z, c, 17, 1.9); m.userData = { ph: x * 0.31 + z * 0.17 + i * 2.1, to: Math.atan2(-x, -z) }; K.cyl(0.18, 0.24, 0.42, 10, '#15161f', bx, 6.75, z); K.bulb(new THREE.SphereGeometry(0.15, 10, 7), c, bx, 6.55, z); }
    }
    // the bar at the back: a counter of light, shelves of bottles, stools
    K.box(9, 1.08, 0.9, mid, 0, 0.54, -22.6); K.box(9.3, 0.09, 1.15, '#e8e0f4', 0, 1.12, -22.6); K.bulb(new THREE.BoxGeometry(8.9, 0.07, 0.03), cy, 0, 0.2, -22.13); K.bulb(new THREE.BoxGeometry(8.9, 0.07, 0.03), pink, 0, 0.9, -22.13); K.box(9.4, 3.5, 0.3, dk, 0, 1.75, -25.6); K.wall(0, -22.6, 4.6, 0.52, 1.16); K.wall(0, -25.6, 4.7, 0.2, 3.5, 0, { bld: true });
    for (const y of [1.35, 2.05]) { K.box(8.4, 0.07, 0.42, '#9aa0b8', 0, y, -25.25); K.bulb(new THREE.BoxGeometry(8.3, 0.03, 0.03), y > 2 ? gold : cy, 0, y - 0.05, -25.02); for (let i = 0; i < 17; i++) { const h = K.r(0.26, 0.44); K.lit(new THREE.CylinderGeometry(0.035, 0.07, h, 7), COLS[Math.floor(K.r(0, 6))], -3.9 + i * 0.49, y + 0.04 + h / 2, -25.25); } }
    K.box(10.4, 0.16, 5, dk, 0, 3.75, -24.1, 0.06, 0, 0); for (const s of [-1, 1]) { K.cyl(0.07, 0.07, 3.6, 8, '#9aa0b8', s * 4.9, 1.8, -21.9); K.bump(s * 4.9, -21.9, 0.1, 3.6, { noStand: true, noCam: true }); } K.bulb(new THREE.BoxGeometry(10.4, 0.06, 0.05), pink, 0, 3.7, -21.58);
    K.board(neon('THE DROP', '#ff8ad8', 104), 760, 170, 5.4, 1.2, 0, 4.5, -21.8, 0, { lit: true, add: true, k: 1.7, double: true }); for (let i = 0; i < 6; i++) { const x = -3.6 + i * 1.44; K.cyl(0.23, 0.2, 0.12, 12, i % 2 ? '#d84a9a' : '#3a9ac8', x, 0.78, -21.2); K.cyl(0.035, 0.05, 0.72, 6, '#9aa0b8', x, 0.38, -21.2); K.cyl(0.2, 0.22, 0.05, 12, '#9aa0b8', x, 0.03, -21.2); K.bump(x, -21.2, 0.22, 0.84); }
    // places to sit: low tables and cushions
    for (const [x, z, c] of [[-23, -5, '#d84a9a'], [-23.5, 6.5, '#e88a3a'], [23, -5.5, '#3a9ac8'], [23.6, 6, '#8a5ae0']]) { K.cyl(0.72, 0.6, 0.12, 18, '#e8e0f4', x, 0.5, z); K.cyl(0.12, 0.3, 0.46, 10, mid, x, 0.23, z); K.bulb(new THREE.SphereGeometry(0.13, 10, 8), gold, x, 0.68, z); K.bump(x, z, 0.7, 0.57); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5, px = x + Math.cos(a) * 1.75, pz = z + Math.sin(a) * 1.75; K.ball(0.6, c, px, 0.26, pz, 1, 0.58, 1, 14); K.cyl(0.06, 0.09, 0.05, 8, '#ffffff', px, 0.61, pz); K.bump(px, pz, 0.55, 0.58); } }
    // palms, their trunks wound with lights
    for (const [x, z, h] of [[-26.5, -15, 6.2], [26.5, -15, 5.6], [-27, 15, 5.4], [27, 15.5, 6.4], [-11, 27, 5.8], [11, 27, 6]]) {
      const l = K.r(-0.5, 0.5), top = [x + l * 1.6, h, z + l]; K.cyl(1.0, 1.15, 0.5, 14, '#d8d0e4', x, 0.22, z); K.cyl(0.9, 0.9, 0.08, 14, '#4a3a34', x, 0.47, z); K.limb([[x, 0.3, z], [x + l * 0.4, h * 0.4, z + l * 0.2], [x + l, h * 0.75, z + l * 0.6], top], 0.2, 0.13, '#8a6a50', 8, 12);
      for (let i = 0; i < 26; i++) { const u = i / 25, a = u * 22, q = u * u * l; K.bulb(new THREE.SphereGeometry(0.05, 6, 4), i % 2 ? gold : pink, x + q + Math.cos(a) * (0.26 - u * 0.07), 0.7 + u * (h - 1.1), z + q * 0.6 + Math.sin(a) * (0.26 - u * 0.07)); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + K.r(-0.15, 0.15), L = K.r(2.1, 2.8), g = new THREE.BoxGeometry(0.44, 0.03, L, 2, 1, 7); g.translate(0, 0, L / 2); const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = P.getZ(k) / L; P.setX(k, P.getX(k) * (0.25 + 1.1 * Math.sin(Math.min(1, u * 1.15) * PI * 0.85))); P.setY(k, P.getY(k) + 0.5 * u - 1.5 * u * u - Math.abs(P.getX(k)) * 0.5); } g.computeVertexNormals(); K.put(g, i % 2 ? '#3f9a5a' : '#58b868', top[0], top[1], top[2], 0, a, 0); } K.bump(x, z, 1.1, 0.5).bump(x, z, 0.24, h, { noStand: true, noCam: true });
    }
    // the way in: flags on both sides and a line of light
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * 5.2, z = 18.5 + i * 4.2; K.pole(x, z, 5, '#9aa0b8', 0.05); const g = new THREE.PlaneGeometry(0.95, 3.3, 3, 8); g.translate(s * 0.53, 0, 0); const P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, Math.sin(P.getY(k) * 1.6 + i) * 0.14 * Math.abs(P.getX(k))); g.computeVertexNormals(); const m = new THREE.Mesh(g, worldMat({ color: ['#ff6ac0', '#ffb84a', '#4ac8f0'][i], double: true, wrap: 0.6, emissive: ['#ff6ac0', '#ffb84a', '#4ac8f0'][i], ei: 0.18 })); m.position.set(x, 3.2, z); m.castShadow = true; K.extra.push(m); }
    K.vending(27.5, 0, -PI / 2, '#8a3a9a', '#ffa0ea'); K.dance = [[-15.8, 3.6, 0], [15.6, -2.8, 1], [-9.8, 13, 2], [10.6, 12.2, 3], [3.4, -16.6, 1]]; K.lamps = []; return K;
  },
  hush() {
    const K = new Lot(53), iron = '#2a2834', stone = '#5a5766'; K.flick = [];
    // eight old lamps, bent down towards the pool
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + 0.39, c = Math.cos(a), s = Math.sin(a), R = 16.4, w = K.r(-0.7, 0.7), q = (r, y, o = 0) => [c * r - s * o, y, s * r + c * o]; K.limb([q(R, -0.1), q(R + 0.1, 2.0, w * 0.1), q(R - 0.3, 4.1, w * 0.3), q(R - 1.7, 5.4, w * 0.7), q(R - 3.6, 5.1, w), q(R - 4.8, 3.9, w)], 0.14, 0.07, iron, 8, 22); K.cyl(0.3, 0.38, 0.4, 8, iron, c * R, 0.18, s * R); K.bump(c * R, s * R, 0.24, 4, { noStand: true, noCam: true });
      const [x, y, z] = q(R - 4.85, 3.72, w); K.put(new THREE.ConeGeometry(0.34, 0.3, 8, 1, true), iron, x, y + 0.02, z); if (i % 3 !== 1) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), glowMat('#c8b0ff', { k: 1.2 })); g.position.set(x, y - 0.1, z); K.extra.push(g); const keep = K.L; K.L = []; K.glow(0, 0, 3.6, '#ffffff', 0.2); const f = new THREE.Mesh(K.L[0], glowMat('#ffffff', { vc: true, add: true, depthWrite: false })); K.L = keep; f.position.set(x, 0, z); f.renderOrder = 3; K.extra.push(f); K.flick.push([g, f]); }
    }
    // benches turned towards the water, broken planters, trees that died standing
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78, x = Math.cos(a) * 15.6, z = Math.sin(a) * 15.6, r = -a - PI / 2, at = K.turned(x, z, r); for (const y of [[0.46, 0, 0.5, 0], [0.86, -0.27, 0.42, 1.35]]) { const [px, pz] = at(0, y[1]); K.slab(2.1, 0.07, y[2], '#5c4a44', px, y[0], pz, y[3], r); } for (const s of [-0.85, 0.85]) { const [px, pz] = at(s, 0); K.box(0.09, 0.46, 0.5, iron, px, 0.22, pz, 0, r, 0); } K.wall(x, z, 1.05, 0.28, 0.5, -r); }
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + 0.1, R = 18.6, x = Math.cos(a) * R, z = Math.sin(a) * R; K.cyl(1.5, 1.6, 0.6, 9, stone, x, 0.26, z, 0, i, K.r(-0.03, 0.03)); K.cyl(1.32, 1.32, 0.06, 9, '#221e28', x, 0.57, z, 0, i, 0); K.bump(x, z, 1.5, 0.58);
      const h = K.r(3.4, 4.8), b = '#3a3240'; K.limb([[x, 0.3, z], [x - Math.cos(a) * 0.3, h * 0.5, z - Math.sin(a) * 0.3], [x - Math.cos(a) * 1.3, h, z - Math.sin(a) * 1.3]], 0.22, 0.05, b, 7, 12); K.bump(x, z, 0.26, h * 0.8, { noStand: true, noCam: true });
      for (let k = 0; k < 7; k++) { const u = 0.35 + k * 0.09, y = 0.3 + (h - 0.3) * u, o = -u * u * 1.2, bx = x + Math.cos(a) * o, bz = z + Math.sin(a) * o, d = K.r(0, TAU), l = K.r(0.7, 1.6) * (1.2 - u * 0.6); K.limb([[bx, y, bz], [bx + Math.cos(d) * l * 0.5, y + 0.35, bz + Math.sin(d) * l * 0.5], [bx + Math.cos(d) * l, y + K.r(0.2, 0.8), bz + Math.sin(d) * l]], 0.06, 0.012, b, 5, 6); }
    }
    for (let i = 0; i < 14; i++) { const a = K.r(0, TAU), R = K.r(CLEAR + 0.6, 22); K.rock(K.r(0.14, 0.38), stone, Math.cos(a) * R, 0.05, Math.sin(a) * R, 1.2, 0.6, 1); }
    // leaves that nobody has swept up
    for (let i = 0; i < 90; i++) { const a = K.r(0, TAU), R = 4 + 19 * Math.sqrt(K.r()), g = new THREE.CircleGeometry(K.r(0.07, 0.14), 5); g.scale(1, 0.55, 1); g.rotateX(-PI / 2 + K.r(-0.3, 0.3)); K.put(g, ['#6a4a52', '#8a5a4a', '#5a4a6a', '#7a6a4a'][i % 4], Math.cos(a) * R, 0.06 + K.r(0, 0.02), Math.sin(a) * R, 0, K.r(0, 6), 0); }
    // a sign that somebody has written on
    K.pole(3.4, 17.6, 2.4, iron, 0.05); K.board((c, W, H) => { c.fillStyle = '#2a2834'; c.fillRect(0, 0, W, H); c.strokeStyle = '#8a86a0'; c.lineWidth = 5; c.strokeRect(8, 8, W - 16, H - 16); c.fillStyle = '#c8c4d8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 36px Arial, sans-serif'; c.fillText('STILLWATER SQUARE', W / 2, 48); c.font = '26px Arial, sans-serif'; c.fillText('Fountain switched off', W / 2, 96); c.fillStyle = '#d8b8ff'; c.font = 'italic bold 33px Georgia, serif'; c.save(); c.translate(W / 2, 142); c.rotate(-0.04); c.fillText('there are stars in it', 0, 0); c.restore(); }, 420, 180, 1.75, 0.75, 3.4, 2.0, 17.69, 0, { double: true });
    K.lamps = []; return K;
  }
};

// a bean made of light, dancing (the same simple figure for all of them)
let HOLO = null;
function holoMat() {
  return HOLO || (HOLO = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'attribute vec3 color; varying vec3 vC, vW, vN; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float t, a; varying vec3 vC, vW, vN; void main(){ float l = 0.55 + 0.45 * sin(vW.y * 46. - t * 7.), f = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.5), q = 0.86 + 0.14 * sin(t * 31. + vW.x) * sin(t * 11.); gl_FragColor = vec4(vC * (0.16 + f * 1.1) * l * q * a * 1.5, 1.); }' }));
}
function dancer(c) {
  const G = new THREE.Group(), part = (g, x, y, z) => { const m = new THREE.Mesh(tint(g, c), holoMat()); m.position.set(x, y, z); m.renderOrder = 4; G.add(m); return m; }, b = new THREE.SphereGeometry(0.42, 18, 14); b.scale(1, 1.36, 0.94);
  return { G, body: part(b, 0, 0.75, 0), h: [part(new THREE.SphereGeometry(0.13, 10, 8), -0.52, 0.8, 0.1), part(new THREE.SphereGeometry(0.13, 10, 8), 0.52, 0.8, 0.1)], f: [part(new THREE.SphereGeometry(0.15, 10, 7), -0.2, 0.1, 0.05), part(new THREE.SphereGeometry(0.15, 10, 7), 0.2, 0.1, 0.05)] };
}

// E: the city being built; rests: where the weapons lie ({ id: { x, y, z, face } }, from rest_spots.js)
export function buildRestLots(E, scene, cols, rests) {
  const list = [], fx = E && E.app && E.app.fx;
  for (const id in LOTS) {
    const s = rests[id]; if (!s) continue; const uni = { value: 0 }, K = LOTS[id](), R = K.done({ k: 1.4 }), G = R.group, c = Math.cos(s.face), n = Math.sin(s.face); G.position.set(s.x, s.y, s.z); G.rotation.y = s.face;
    const fg = new THREE.PlaneGeometry(SIZE[id] * 2, SIZE[id] * 2); fg.rotateX(-PI / 2); const floor = new THREE.Mesh(fg, floorMat(id, uni)); floor.position.y = 0.035; floor.receiveShadow = true; floor.renderOrder = -1; G.add(floor);
    if (K.N.length) G.add(new THREE.Mesh(merge(K.N), nightGlowMat('#ffffff', { vc: true, k: 2.2, day: 0.3 }))); if (K.extra.length) G.add(...K.extra); if (K.L.length) { const m = new THREE.Mesh(merge(K.L), nightGlowMat('#ffffff', { vc: true, day: 0.03, add: true, depthWrite: false })); m.renderOrder = 3; G.add(m); }
    const w = (x, z) => [s.x + x * c + z * n, s.z - x * n + z * c];
    for (const q of K.cols) { const [x, z] = w(q.x, q.z), o = {}; for (const k of ['bld', 'noCam', 'noStand']) if (q[k]) o[k] = true; if (q.r) cols.cyl(x, z, q.r, s.y + q.y0, s.y + q.y1, o); else cols.box(x, z, q.hw, q.hd, q.rot - s.face, s.y + q.y0, s.y + q.y1, o); }
    if (K.lamps.length) lampsAt(scene, cols, K.lamps.map(([x, z, a]) => [...w(x, z), a + s.face]));
    const crowd = (K.dance || []).map(([x, z, i]) => { const D = dancer([pinkish, cyanish, goldish, violet][i]); D.G.position.set(x, 0.04, z); D.G.rotation.y = Math.atan2(-x, -z); D.ph = i; G.add(D.G); return D; });
    scene.add(G); list.push({ id, s, G, uni, K, crowd });
  }
  let puff = 0;
  return {
    list,
    // t: the clock the scenes themselves use (so the floor and the stage keep the same beat)
    update(t, dt, cam) {
      const night = U.uNight.value;
      for (const L of list) {
        const d = Math.hypot(cam.position.x - L.s.x, cam.position.z - L.s.z), on = d < 430; if (L.G.visible !== on) L.G.visible = on; if (!on) continue; L.uni.value = t; if (d > 220) continue;
        const beat = t % 0.6 / 0.6, hit = Math.pow(1 - beat, 3), k = Math.floor(t / 0.6);
        for (const m of L.K.beams) { const q = m.userData; m.rotation.set(0.75 + 0.42 * Math.sin(t * 0.8 + q.ph), q.to + 0.5 * Math.sin(t * 0.57 + q.ph * 1.7), 0, 'YXZ'); m.rotation.x *= -1; m.material.opacity = (0.03 + 0.12 * night) * (0.65 + 0.5 * hit); }
        if (L.crowd.length) { const H = holoMat().uniforms; H.t.value = t; H.a.value = 0.35 + 0.65 * night; }
        for (const D of L.crowd) {
          const p = D.ph, sw = Math.sin((t / 0.6 + p) * PI), up = Math.abs(Math.cos((t / 0.6) * PI)), four = Math.floor((k + p * 3) / 8) % 3; D.G.position.y = 0.04 + up * 0.13; D.body.scale.set(1 + 0.07 * (1 - up), 1 - 0.09 * (1 - up), 1 + 0.07 * (1 - up)); D.body.rotation.z = sw * 0.16; 
          D.h.forEach((h, i) => { const e = i ? 1 : -1; if (four === 0) h.position.set(e * 0.5, 0.95 + 0.45 * Math.max(0, e * sw), 0.2); else if (four === 1) h.position.set(e * 0.42 + sw * 0.2, 1.45 + up * 0.12, 0.05); else h.position.set(e * 0.55, 0.72 + e * sw * 0.18, 0.12 - e * sw * 0.3); });
          D.f.forEach((f, i) => { const e = i ? 1 : -1; f.position.set(e * (0.2 + (four === 1 ? 0.1 * up : 0)), 0.1 + 0.16 * Math.max(0, -e * sw), 0.05); });
        }
        for (const [i, m] of (L.K.flick || []).entries()) { const k = Math.sin(t * 17 + i * 5) + Math.sin(t * 6.3 + i * 2) > -0.4 ? 1 : 0.12; m[0].material.color.setRGB(0.78, 0.69, 1).multiplyScalar(0.25 + 1.6 * k * (0.35 + 0.65 * night)); m[1].material.color.setRGB(0.6, 0.45, 1).multiplyScalar(k * (0.04 + 0.96 * night)); }
        // steam from the drains, cold mist from the ice, sparks from the fire
        if (fx && d < 75) { puff -= dt; if (puff <= 0) { puff = 0.13; const V = L.K.vents, q = V[Math.floor(Math.random() * V.length)]; if (q) { const [x, z] = w0(L.s, q[0], q[1]), cold = L.id === 'frostline', a = Math.random() * TAU; fx.one('mist', x + Math.cos(a) * 0.5, L.s.y + 0.25, z + Math.sin(a) * 0.5, Math.cos(a) * (cold ? 0.9 : 0.15), cold ? 0.12 : 0.9, Math.sin(a) * (cold ? 0.9 : 0.15), { life: 2.6, scale: cold ? 0.55 : 0.36, col: q[2], a: cold ? 0.2 : 0.24 }); } if (L.K.fire && Math.random() < 0.6) { const [x, z] = w0(L.s, L.K.fire[0], L.K.fire[2]); fx.one('ember', x + (Math.random() - 0.5) * 0.4, L.s.y + 1, z + (Math.random() - 0.5) * 0.4, 0, 1.3 + Math.random(), 0, { life: 1, scale: 0.8 }); } } }
      }
    }
  };
}
const w0 = (s, x, z) => { const c = Math.cos(s.face), n = Math.sin(s.face); return [s.x + x * c + z * n, s.z - x * n + z * c]; };
const pinkish = '#ff6ac8', cyanish = '#4ae0ff', goldish = '#ffc04a', violet = '#a88aff';
