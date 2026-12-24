// Old Glimmer: the village on the bed of Lake Glimmer. In Year 640 the cliff above it gave way, and the river came in. The
// houses have no roofs any more and the lantern weed has grown up through the kitchens, but the well still has its price on
// it, the baker's oven still has its door, and in the middle of the drowned chapel hangs a bell that has lost its tongue.
// The breathing moss that grows on the chapel's floor makes a big bubble of air round it.
// Here: where everything stands, how it is built, and what moves by itself. (The story: game/lake_story.js.)
import { THREE, U, GLSL_COMMON, worldMat, tint, merge, place, clamp, smooth, lerp, lamp, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { Kit } from './rest_props.js';
import * as T from './forest_terrain.js';
import { bubble } from './underwater.js';

const V = THREE.Vector3, PI = Math.PI;
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// where things stand (world space)
const SQ = { x: 808, z: 630 };
export const LG = {
  SQ, CHAPEL: { x: 814, z: 562, r: 12, up: 1 }, MILL: { x: 762, z: 606, ry: 0.9 }, WHEEL: { x: 769.5, z: 613.5, ry: 0.75 }, BOAT: { x: 853, z: 684, ry: 2.2 }, GARDEN: { x: 838, z: 664, ry: 0.25 },
  ROAD: [[606, 698], [655, 683], [705, 663], [752, 645], [797, 633]], CHAPELROAD: [[808, 621], [810, 604], [813, 588], [814, 576]], MILLROAD: [[800, 626], [788, 620], [777, 616]], LANE: [[816, 634], [828, 645], [835, 656]],
  // (w: how wide, d: how deep; the door looks at the square or at the lane)
  HOUSES: [
    { id: 'bakery', x: 787, z: 612.5, w: 8, d: 6.4, to: [799, 623] }, { id: 'inn', x: 829, z: 634, w: 10, d: 7.4, to: [815, 631] }, { id: 'tolly', x: 827, z: 611, w: 6.4, d: 5.6, to: [814, 616] },
    { id: 'pemble', x: 789, z: 650, w: 7, d: 6, to: [800, 638] }, { id: 'weaver', x: 811, z: 655, w: 7.4, d: 6, to: [809, 640] }, { id: 'smith', x: 771, z: 659, w: 7.6, d: 6.4, to: [772, 645] }, { id: 'school', x: 798, z: 592, w: 7.4, d: 6.6, to: [811, 594] }
  ]
};
for (const h of LG.HOUSES) h.ry = face(h.x, h.z, ...h.to);
LG.CHAPEL.gy = T.LAKE_Y - 16; LG.CHAPEL.cy = LG.CHAPEL.gy + LG.CHAPEL.up;
export const bedAt = (x, z) => T.height(x, z);
const low = (x, z, r) => { let y = bedAt(x, z); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; y = Math.min(y, bedAt(x + Math.cos(a) * r, z + Math.sin(a) * r)); } return y; };
const high = (x, z, r) => { let y = bedAt(x, z); for (let q = r / 3; q <= r + 0.01; q += r / 3) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; y = Math.max(y, bedAt(x + Math.cos(a) * q, z + Math.sin(a) * q)); } return y; };
export const inFront = (P, side, out) => { const c = Math.cos(P.ry), s = Math.sin(P.ry); return { x: P.x + side * c + out * s, z: P.z - side * s + out * c }; };

// ---------- what glows down here ----------
// everything that shines is dim until the bell has rung; then the ring of light goes out from the chapel (uBell: x, z, how
// far it has come, how bright its edge is)
// uBell: x, z, how far out its light reaches, how bright the edge is; uToll: a ring that runs out in the evening (how far, how bright)
export const BELL = { uBell: { value: new THREE.Vector4(LG.CHAPEL.x, LG.CHAPEL.z, 0, 0) }, uToll: { value: new THREE.Vector2(0, 0) } };
export const GLIM = `uniform vec4 uBell; uniform vec2 uToll; float lk_on(vec2 p){ return 1. - smoothstep(uBell.z - 7., uBell.z, length(p - uBell.xy)); } float lk_rim(vec2 p){ float d = length(p - uBell.xy) - uBell.z; float e = d + uBell.z - uToll.x; return uBell.w * exp(-d * d * 0.09) + uToll.y * exp(-e * e * 0.05); }`;
// (plants sway like something under water: slowly, and the top follows later than the foot)
const SWAY = (k) => `{ float ph = 0.; 
#ifdef USE_INSTANCING
 ph = instanceMatrix[3].x * 0.43 + instanceMatrix[3].z * 0.71;
#endif
 float hk = max(position.y, 0.); hk *= hk; transformed.x += (sin(uTime * 0.85 + ph - position.y * 2.6) * 0.62 + sin(uTime * 0.31 + ph * 0.5) * 0.5) * hk * ${k.toFixed(3)}; transformed.z += (cos(uTime * 0.67 + ph * 1.3 - position.y * 2.2) * 0.6 + 0.35) * hk * ${(k * 0.7).toFixed(3)}; }`;
export function glimMat(o = {}) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  m.customProgramCacheKey = () => 'glim|' + (o.sway || 0) + '|' + (o.dim ?? 0.3) + '|' + (o.lit ?? 1.7);
  m.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = U[k]; sh.uniforms.uBell = BELL.uBell; sh.uniforms.uToll = BELL.uToll;
    sh.vertexShader = 'varying vec3 vWP; varying float vPh;\n' + GLSL_COMMON + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.sway ? SWAY(o.sway) : '')).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.); vPh = 0.;
        #ifdef USE_INSTANCING
          w = instanceMatrix * w; vPh = instanceMatrix[3].x + instanceMatrix[3].z * 1.7;
        #endif
        vWP = (modelMatrix * w).xyz; }`);
    sh.fragmentShader = 'varying vec3 vWP; varying float vPh;\n' + GLSL_COMMON + GLIM + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float on = lk_on(vWP.xz), pu = 0.86 + 0.14 * sin(uTime * 1.3 + vPh + vWP.y * 0.8);
      vec3 c0 = outgoingLight; outgoingLight = c0 * (mix(${(o.dim ?? 0.3).toFixed(3)}, ${(o.lit ?? 1.7).toFixed(3)}, on) * pu + lk_rim(vWP.xz) * 2.6); outgoingLight = mix(tt_fog(outgoingLight, vWP), outgoingLight, 0.22 * on); }
      #include <opaque_fragment>`).replace('#include <fog_fragment>', '');
  };
  return m;
}
// a lit material whose plants sway, and that catches the ring of light as it passes
function plantMat(sway, o = {}) {
  const m = worldMat({ vc: true, double: true, wrap: 0.6, ...o }), was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + '|lake' + sway;
  m.onBeforeCompile = (sh) => { was(sh); sh.uniforms.uBell = BELL.uBell; sh.uniforms.uToll = BELL.uToll; if (sway) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY(sway)); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb += gl_FragColor.rgb * (lk_rim(vWP.xz) * 1.6 + lk_on(vWP.xz) * 0.12);').replace('void main() {', GLIM + '\nvoid main() {'); };
  return m;
}

// soft light round what glows. glows: rounds of light in the water, always turned to the camera. at = [[x, y, z, size, colour]…]
// in the space of one thing; M = where the things stand (they sway along with them). pools: light that lies on the sand.
const GLOW_FS = (k, p) => `varying vec2 vQ; varying vec3 vC; varying vec3 vWP; varying float vPh;\n${GLSL_COMMON}\n${GLIM}\nvoid main(){ float r = length(vQ), k = max(0., 1. - r); k *= ${p}; float on = lk_on(vWP.xz) * (0.9 + 0.1 * sin(uTime * 1.3 + vPh)) + lk_rim(vWP.xz) * 0.8; gl_FragColor = vec4(vC * k * on * ${k.toFixed(3)} * (0.45 + 0.55 * uNight) * exp(-length(vWP - cameraPosition) * 0.028), 1.); }`;
const glowMatOf = (vs, fs) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, BELL), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, vertexShader: vs, fragmentShader: fs });
export function glows(root, at, M, sway = 0, k = 0.42) {
  const P = [], Q = [], C = [], I = [], c = new THREE.Color(); at.forEach(([x, y, z, s, col], n) => { c.set(col); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); Q.push(a, b, s); C.push(c.r, c.g, c.b); } const i = n * 4; I.push(i, i + 1, i + 2, i, i + 2, i + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const im = new THREE.InstancedMesh(g, glowMatOf(`attribute vec3 aQ; attribute vec3 color; varying vec2 vQ; varying vec3 vC; varying vec3 vWP; varying float vPh;\n${GLSL_COMMON}\nvoid main(){ vQ = aQ.xy; vC = color; vPh = instanceMatrix[3].x + instanceMatrix[3].z * 1.7; vec3 transformed = position; ${sway ? SWAY(sway) : ''} vec4 w = modelMatrix * instanceMatrix * vec4(transformed, 1.); vWP = w.xyz; vec4 v = viewMatrix * w; v.xy += aQ.xy * aQ.z * length(instanceMatrix[1].xyz); v.z += 0.25; gl_Position = projectionMatrix * v; }`, GLOW_FS(k, 'k * k')), M.length);
  M.forEach((m, i) => im.setMatrixAt(i, m)); im.renderOrder = 5; im.computeBoundingSphere(); im.boundingSphere.radius += 6; root.add(im); return im;
}
export function pools(root, L, k = 0.34) {
  const P = [], Q = [], C = [], I = [], c = new THREE.Color(), N = 8; for (const [x, z, r, col] of L) { c.set(col); const b = P.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / N * 2 - 1, X = x + u * r, Z = z + v * r; P.push(X, bedAt(X, Z) + 0.07, Z); Q.push(u, v); C.push(c.r, c.g, c.b); if (i < N && j < N) { const a = b + j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, glowMatOf(`attribute vec2 aQ; attribute vec3 color; varying vec2 vQ; varying vec3 vC; varying vec3 vWP; varying float vPh; void main(){ vQ = aQ; vC = color; vPh = 0.; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, GLOW_FS(k, 'k'))); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -6; m.renderOrder = 4; root.add(m); return m;
}

// ---------- walls of stone, half fallen ----------
const STONE = ['#aab8a2', '#97a998', '#bfc4a6', '#8b9f95', '#b1bfae'], MOSS = ['#5cc06c', '#3fa680', '#8ad45e'], WOOD = '#a8845f', WOOD2 = '#8a6c50', CORAL = ['#ff8f6b', '#ffb84e', '#ff7fae', '#b28cff', '#ffd76a'];
// from (x0, z0) to (x1, z1); top(t) = how much is left standing; gaps [[t0, t1, y0, y1]] = doors and windows
function masonry(K, x0, z0, x1, z1, top, gaps = [], o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, yaw = Math.atan2(-uz, ux), H = 0.44, TH = o.th || 0.42;
  const open = (t, y) => gaps.some(g => t > g[0] && t < g[1] && y > g[2] && y < g[3]);
  for (let row = 0; row < 14; row++) {
    const y = (row + 0.5) * H; let s = row % 2 ? -0.45 : 0;
    while (s < L) {
      const w = Math.min(K.r(0.72, 1.2), L - s + 0.02), a = Math.max(0, s), b = Math.min(L, s + w), t = (a + b) / 2 / L; s += w; if (b - a < 0.16) continue;
      const left = top(t) + K.r(-0.16, 0.16); if (y > left || open(t, y)) continue; const last = y + H > left, x = x0 + ux * (a + b) / 2, z = z0 + uz * (a + b) / 2;
      K.box(b - a - 0.05, H - 0.045, TH + K.r(-0.05, 0.05), STONE[Math.floor(K.r(0, 4.99))], x, y, z, last ? K.r(-0.05, 0.05) : 0, yaw + (last ? K.r(-0.09, 0.09) : 0), last ? K.r(-0.06, 0.06) : 0);
      K.box(b - a + 0.02, H + 0.01, TH - 0.12, '#5d6f6a', x, y, z, 0, yaw, 0);
      if (last && K.r() < 0.72) K.ball(0.36, MOSS[Math.floor(K.r(0, 2.99))], x, y + H / 2, z, 1.15, 0.34, 0.85, 8);
    }
  }
  // something to bump into, piece by piece (between the doors)
  const cuts = [0, ...gaps.filter(g => g[2] <= 0.1).flatMap(g => [g[0], g[1]]), 1];
  for (let i = 0; i < cuts.length; i += 2) { const a = cuts[i], b = cuts[i + 1], l = (b - a) * L; if (l < 0.3) continue; const m = (a + b) / 2, n = Math.max(1, Math.round(l / 2.6)); for (let k = 0; k < n; k++) { const q = a + (b - a) * (k + 0.5) / n, h = Math.max(top(q), 0.4); K.wall(x0 + ux * L * q, z0 + uz * L * q, l / n / 2 + 0.06, TH / 2, h, yaw, { noStand: true }); } }
}
const jag = (K, h, k = 0.5) => { const a = K.r(0, 6), b = K.r(2, 4), c = K.r(5, 9); return t => Math.max(0.5, h * (1 + k * (0.55 * Math.sin(a + t * b) + 0.3 * Math.sin(a * 2 + t * c)) - k * 0.25)); };
// a tuft of coral or a cushion of moss, for colour
const coral = (K, x, y, z, k = 1, c) => { const col = c || CORAL[Math.floor(K.r(0, 4.99))], n = 4 + Math.floor(K.r(0, 4)); for (let i = 0; i < n; i++) { const a = K.r(0, TAU), l = K.r(0.35, 0.8) * k, q = K.r(0.1, 0.5); K.limb([[x, y - 0.04, z], [x + Math.cos(a) * l * q * 0.5, y + l * 0.55, z + Math.sin(a) * l * q * 0.5], [x + Math.cos(a) * l * q, y + l, z + Math.sin(a) * l * q]], 0.085 * k, 0.05 * k, col, 6, 4); K.ball(0.075 * k, col, x + Math.cos(a) * l * q, y + l, z + Math.sin(a) * l * q, 1, 1, 1, 7); } };
const fan = (K, x, y, z, k, c, ry) => { const g = new THREE.CircleGeometry(0.62 * k, 14, 0.25, PI - 0.5), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 6 / k) * 0.06 * k); g.computeVertexNormals(); const b = g.clone(); b.scale(1, 1, -1); const I = b.index; for (let i = 0; i < I.count; i += 3) { const q = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, q); } b.computeVertexNormals(); K.put(g, c, x, y - 0.05, z, 0, ry, 0).put(b, c, x, y - 0.05, z, 0, ry, 0); };

function house(K, h, o = {}) {
  const W = h.w / 2, D = h.d / 2, H = o.h || 2.3, dw = 1.0 / h.w, win = (c, w = 0.09) => [c - w, c + w, 1.05, 2.1];
  masonry(K, -W, D, W, D, jag(K, H, 0.4), [[0.5 - dw, 0.5 + dw, 0, 2.5], ...(o.front || [win(0.2), win(0.8)])]); masonry(K, W, D, W, -D, jag(K, H * 0.95), [win(0.5, 0.11)]); masonry(K, W, -D, -W, -D, jag(K, o.back || H * 1.35, 0.35), o.backWin || [win(0.3)]); masonry(K, -W, -D, -W, D, jag(K, H * 0.8, 0.7), [win(0.55, 0.11)]);
  // a floor of boards with holes in it, posts at the door, a lintel
  for (let i = 0; i < Math.floor(h.w / 0.62); i++) { const x = -W + 0.5 + i * 0.62; if (K.r() < 0.16) continue; const l = h.d - 0.7 - (K.r() < 0.35 ? K.r(1, 3) : 0); K.box(0.54, 0.08, l, i % 2 ? WOOD : '#6d5440', x, 0.05 + K.r(0, 0.05), K.r(-0.2, 0.2), 0, K.r(-0.03, 0.03), 0); }
  for (const s of [-1, 1]) K.box(0.24, 2.6, 0.5, WOOD2, s * 1.08, 1.3, D, 0, 0, s * K.r(-0.03, 0.04)); K.box(2.7, 0.26, 0.54, WOOD2, 0, 2.66, D, 0, 0, K.r(-0.05, 0.05));
  // what is left of the roof: two or three pairs of rafters
  if (o.roof) for (let i = 0; i < o.roof; i++) { const z = -D + 0.6 + i * 1.5, y = H * 1.15, r = h.w * 0.5; K.limb([[-W + 0.1, y - 0.2, z], [-W * 0.5, y + r * 0.42, z], [0, y + r * 0.8, z]], 0.13, 0.11, WOOD2, 5, 3); if (i || o.roof < 2) K.limb([[W - 0.1, y - 0.2, z], [W * 0.5, y + r * 0.42, z], [0, y + r * 0.8, z]], 0.13, 0.11, WOOD2, 5, 3); }
  for (let i = 0; i < 7; i++) { const a = K.r(0, TAU), r = K.r(1.02, 1.3), x = Math.cos(a) * W * r * 1.1, z = Math.sin(a) * D * r * 1.1; if (z > D - 0.5 && Math.abs(x) < 1.7) continue; if (i % 3 === 0) coral(K, x, 0, z, K.r(0.9, 1.5)); else if (i % 3 === 1) fan(K, x, 0, z, K.r(1, 1.7), CORAL[Math.floor(K.r(0, 4.99))], K.r(0, 3)); else K.rock(K.r(0.25, 0.5), STONE[i % 5], x, 0.1, z, 1.2, 0.7, 1); }
}
// a board with words on it (drawn once): a plane in front of a plank
export function board(text, o = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = o.tall ? 256 : 96; const g = c.getContext('2d'); g.fillStyle = o.bg || '#b79a72'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = 'rgba(60,40,24,.28)'; g.lineWidth = 2; for (let y = 12; y < c.height; y += 23) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 6, 170, y - 6, 256, y + 3); g.stroke(); }
  g.fillStyle = o.ink || '#3b2a1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = text.split('\n'); let s = o.size || Math.min(54, 380 / Math.max(...L.map(t => t.length)) * 1.25); L.forEach((t, i) => { g.font = `700 ${i ? s * (o.sub || 0.72) : s}px Georgia, serif`; s *= Math.min(1, 226 / g.measureText(t).width); }); L.forEach((t, i) => { g.font = `700 ${i ? s * (o.sub || 0.72) : s}px Georgia, serif`; g.fillText(t, 128, c.height / 2 + (i - (L.length - 1) / 2) * s * 1.05); });
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w || 1.5, o.h || 0.56), worldMat({ map: x, wrap: 0.6 })); return m;
}

export function buildOldGlimmer(scene, cols, o = {}) {
  const root = new THREE.Group(); root.name = 'old glimmer'; scene.add(root); const R = rng(640), rr = (a, b) => a + R() * (b - a), out = { root, vents: [], lamps: [], spots: {}, tick: null };
  // put a finished Kit where it belongs, with what there is to bump into
  const stand = (K, P, y, k = 1.2) => { const D = K.done({ k }), c = Math.cos(P.ry || 0), s = Math.sin(P.ry || 0); D.group.position.set(P.x, y, P.z); D.group.rotation.y = P.ry || 0; root.add(D.group); for (const { x, z, r, hw, hd, rot = 0, y0, y1, ...q } of K.cols) { const wx = P.x + x * c + z * s, wz = P.z - x * s + z * c; if (hw) cols.box(wx, wz, hw, hd, -((P.ry || 0) + rot), y + y0, y + y1, q); else cols.cyl(wx, wz, r, y + y0, y + y1, q); } return D; };
  const at = (P, y, x, h, z) => { const q = inFront(P, x, z); return new V(q.x, y + h, q.z); };
  const sign = (m, P, y, x, h, z, ry = 0, rz = 0) => { const p = at(P, y, x, h, z); m.position.copy(p); m.rotation.set(0, (P.ry || 0) + ry, rz, 'YXZ'); root.add(m); return m; };

  out.kit = { stand, at, sign, low, cols };
  // ---------- the old road: it comes down from the shore, and there are lanes ----------
  {
    const roads = [[LG.ROAD, 2.6, 5], [LG.CHAPELROAD, 2.1, 5.4], [LG.MILLROAD, 1.9, 4.8], [LG.LANE, 1.7, 4.4]], M = [], C = [], q = new V(), d = new V(), m4 = new THREE.Matrix4(), e = new THREE.Euler(), qt = new THREE.Quaternion(), col = new THREE.Color();
    const stone = (x, z, k, far) => { const y = bedAt(x, z); e.set(rr(-0.08, 0.08), rr(0, 3), rr(-0.08, 0.08)); qt.setFromEuler(e); m4.compose(new V(x, y + rr(-0.05, 0.04), z), qt, new V(k * rr(0.8, 1.2), 0.24, k * rr(0.8, 1.2))); M.push(m4.clone()); col.set(STONE[Math.floor(R() * 5)]).multiplyScalar(rr(0.82, 1.08)); if (R() < 0.12) col.lerp(new THREE.Color(MOSS[0]), 0.6); C.push(col.clone()); };
    for (const [pts, half, per] of roads) { const cv = new THREE.CatmullRomCurve3(pts.map(p => new V(p[0], 0, p[1]))), L = cv.getLength(), n = Math.round(L * per); for (let i = 0; i < n; i++) { const t = (i + R()) / n; cv.getPointAt(t, q); cv.getTangentAt(t, d); const s = rr(-1, 1) * half, x = q.x - d.z * s, z = q.z + d.x * s; if (Math.hypot(x - SQ.x, z - SQ.z) < 9.4) continue; if (R() < (pts === LG.ROAD ? 0.42 - 0.34 * t : 0.08)) continue; stone(x, z, rr(0.3, 0.52)); } }
    // the square: rings of cobbles
    for (let r = 2.5; r < 9.3; r += 0.82) { const n = Math.floor(r * TAU / 0.92); for (let i = 0; i < n; i++) { if (R() < 0.05) continue; const a = (i + (Math.round(r / 0.82) % 2) * 0.5) / n * TAU; stone(SQ.x + Math.cos(a) * r, SQ.z + Math.sin(a) * r, 0.47); } }
    const g = new THREE.LatheGeometry([[1.02, -0.5], [1, 0.1], [0.9, 0.36], [0.62, 0.48], [0, 0.5]].map(([r, h]) => new THREE.Vector2(r, h)), 9), im = new THREE.InstancedMesh(g, worldMat({ wrap: 0.35 }), M.length); M.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, C[i]); }); im.receiveShadow = true; im.computeBoundingSphere(); root.add(im);
    // lanterns that nobody has lit for a long time (they get their light back with the bell)
    const K = new Kit(12), Kl = []; const cv = new THREE.CatmullRomCurve3(LG.ROAD.map(p => new V(p[0], 0, p[1]))), L = cv.getLength(); let side = 1;
    for (let s = 46; s < L - 4; s += 19) { cv.getPointAt(s / L, q); cv.getTangentAt(s / L, d); side = -side; const x = q.x - d.z * 3.7 * side, z = q.z + d.x * 3.7 * side; out.lamps.push([x, z, Math.atan2(d.z * side, -d.x * side)]); }
    for (const [x, z] of [[801.2, 622.5], [815.6, 637.2], [814.2, 621], [806.4, 604], [817.6, 588], [806.6, 577], [782, 619], [831, 654]]) out.lamps.push([x, z, R() * 6]);
    const lit = []; for (const [x, z, a] of out.lamps) { const y = bedAt(x, z) - 0.1, tx = rr(-0.07, 0.07), S = Math.sin(a), Cc = Math.cos(a); K.cyl(0.09, 0.13, 3, 7, WOOD2, x, y + 1.5, z, tx, 0, tx); K.limb([[x, y + 2.8, z], [x + S * 0.35, y + 3.12, z + Cc * 0.35], [x + S * 0.72, y + 2.98, z + Cc * 0.72]], 0.055, 0.04, WOOD2, 5, 5); const lx = x + S * 0.72, lz = z + Cc * 0.72; K.cyl(0.03, 0.2, 0.16, 6, '#54483c', lx, y + 2.88, lz).cyl(0.17, 0.13, 0.07, 6, '#54483c', lx, y + 2.38, lz); lit.push(tint(place(new THREE.SphereGeometry(0.17, 10, 8), lx, y + 2.6, lz, 0, 0, 0, 1, 1.15, 1), '#ffd98a')); cols.cyl(x, z, 0.16, y, y + 2.9, { noStand: true }); }
    stand(K, { x: 0, z: 0 }, 0); root.add(new THREE.Mesh(merge(lit), glimMat({ dim: 0.1, lit: 2.1 })));
  }
  // ---------- the square: the well and the signpost ----------
  {
    const P = { x: SQ.x, z: SQ.z, ry: 0.6 }, y = low(P.x, P.z, 1.6), K = new Kit(31);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) { const a = (i + row * 0.5) / 11 * TAU; K.box(0.72, 0.34, 0.4, STONE[(i * 3 + row) % 5], Math.cos(a) * 1.25, 0.17 + row * 0.34, Math.sin(a) * 1.25, 0, -a + PI / 2, 0); }
    K.cyl(1.15, 1.15, 0.05, 20, '#16343c', 0, 0.75, 0); K.bump(0, 0, 1.5, 1.05); for (const s of [-1, 1]) K.box(0.18, 2.5, 0.18, WOOD2, s * 1.2, 1.55, 0); K.cyl(0.08, 0.08, 2.7, 8, WOOD, 0, 2.3, 0, 0, 0, PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.box(0.6, 0.06, 1.15, i % 2 ? '#8f4f42' : '#a55c4a', -1.24 + i * 0.62, 3.06, s * 0.5, s * 0.62, 0, 0);
    // (wood floats: the bucket hangs upwards on its rope)
    K.limb([[0, 2.3, 0.1], [0.05, 2.9, 0.75], [0.1, 4.05, 1.05]], 0.028, 0.028, '#cbb98a', 5, 7); K.cyl(0.24, 0.3, 0.42, 10, WOOD, 0.1, 4.32, 1.08, PI + 0.15, 0, 0.1).cyl(0.3, 0.3, 0.05, 10, '#54483c', 0.1, 4.14, 1.05, 0.15, 0, 0.1); out.spots.bucket = [0.1, 4.2, 1.06];
    coral(K, 1.5, 0, -1, 1.1, CORAL[2]); fan(K, -1.7, 0, -0.6, 1.3, CORAL[3], 0.8); stand(K, P, y); sign(board('WATER\n2 coppers', { w: 1.15, h: 0.5, size: 40 }), P, y, 0, 1.75, 1.42); { const Kb = new Kit(3); Kb.box(1.25, 0.6, 0.05, WOOD, 0, 1.75, 1.385); stand(Kb, P, y); }
    // the signpost
    const S = { x: SQ.x - 5.6, z: SQ.z + 4.4, ry: 0 }, sy = low(S.x, S.z, 0.5), Ks = new Kit(33); Ks.cyl(0.11, 0.15, 3.5, 8, WOOD2, 0, 1.7, 0, 0.03, 0, -0.04).bump(0, 0, 0.2, 3, { noStand: true });
    [['MILL', LG.MILL, 3.0], ['CHAPEL', LG.CHAPEL, 2.45], ['MOSSBROOK\nnot yet', { x: 150, z: 880 }, 1.9]].forEach(([t, G, h], i) => { const a = face(S.x, S.z, G.x, G.z) - PI / 2; Ks.box(1.5, 0.42, 0.06, WOOD, Math.cos(a) * 0.75, h, -Math.sin(a) * 0.75, 0, a, i === 1 ? 0.07 : -0.04); for (const s of [0, 1]) { const m = board(t, { w: 1.42, h: 0.38, size: 44, sub: 0.6 }); m.position.set(S.x + Math.cos(a) * 0.75 + Math.sin(a) * (s ? -0.035 : 0.035), sy + h, S.z - Math.sin(a) * 0.75 + Math.cos(a) * (s ? -0.035 : 0.035)); m.rotation.set(0, a + (s ? PI : 0), (i === 1 ? 0.07 : -0.04) * (s ? -1 : 1), 'YXZ'); root.add(m); } }); stand(Ks, S, sy);
    // the old signpost on the shore, where the road walks into the lake
    const Q = { x: 604.6, z: 700.6, ry: 0 }, qy = bedAt(Q.x, Q.z) - 0.1, Kq = new Kit(35), a = face(Q.x, Q.z, 655, 683) - PI / 2; Kq.cyl(0.1, 0.14, 2.5, 8, WOOD2, 0, 1.2, 0, 0.05, 0, 0.06).box(1.9, 0.5, 0.07, WOOD, Math.cos(a) * 0.8, 2.05, -Math.sin(a) * 0.8, 0, a, -0.05).box(1.3, 0.3, 0.06, WOOD, Math.cos(a) * 0.72, 1.6, -Math.sin(a) * 0.72, 0, a, 0.04).bump(0, 0, 0.18, 2.4, { noStand: true }); for (const s of [0, 1]) { const n = Math.sin(a) * (s ? -0.04 : 0.04), k = Math.cos(a) * (s ? -0.04 : 0.04); for (const [t, w, h, y, x, rz] of [['OLD GLIMMER', 1.82, 0.42, 2.05, 0.8, -0.05], ['mind the step', 1.24, 0.25, 1.6, 0.72, 0.04]]) { const m = board(t, { w, h, size: t[0] === 'm' ? 33 : 36 }); m.position.set(Q.x + Math.cos(a) * x + n, qy + y, Q.z - Math.sin(a) * x + k); m.rotation.set(0, a + (s ? PI : 0), rz * (s ? -1 : 1), 'YXZ'); root.add(m); } } stand(Kq, Q, qy);
  }
  // ---------- the houses, and what people could not carry up the hill ----------
  const HK = { bakery: { h: 2.5, roof: 0, back: 3.4 }, inn: { h: 3.4, roof: 0, back: 4.6, front: [[0.12, 0.26, 1.05, 2.2], [0.74, 0.88, 1.05, 2.2]] }, tolly: { h: 2.1, roof: 3 }, pemble: { h: 1.9, roof: 2 }, weaver: { h: 2.3, roof: 0 }, smith: { h: 2.4, roof: 1 }, school: { h: 2.6, roof: 2, back: 3.6 } };
  LG.HOUSES.forEach((h, i) => {
    const y = low(h.x, h.z, 3) - 0.04, K = new Kit(50 + i * 7), W = h.w / 2, D = h.d / 2; house(K, h, HK[h.id]);
    if (h.id === 'bakery') {   // the oven that would not go through the gate: its door is still shut
      K.ball(1.25, '#c9b497', -W + 1.7, 0.75, -D + 1.6, 1, 0.95, 1, 16).cyl(1.35, 1.45, 0.75, 14, STONE[1], -W + 1.7, 0.37, -D + 1.6).cyl(0.34, 0.42, 2.6, 8, STONE[3], -W + 1.4, 2.6, -D + 1.1); K.box(0.8, 0.62, 0.12, '#4a4038', -W + 2.35, 0.95, -D + 2.62, 0, 0.55, 0).ball(0.06, '#d8b04a', -W + 2.62, 0.95, -D + 2.56); K.bump(-W + 1.7, -D + 1.6, 1.35, 2);
      K.box(2.4, 0.1, 0.8, WOOD, W - 1.7, 0.95, 0.2); for (const s of [-1, 1]) K.box(0.12, 0.95, 0.6, WOOD2, W - 1.7 + s, 0.47, 0.2); for (let k = 0; k < 4; k++) K.ball(0.17, ['#c9a26a', '#b98f58'][k % 2], W - 2.5 + k * 0.5, 1.1, 0.2, 1.25, 0.8, 0.95, 9);
    } else if (h.id === 'inn') {   // THE DRY BOOT: a counter, barrels, and a stair that goes up to nothing
      K.box(3.2, 1.05, 0.7, WOOD, -W + 2.6, 0.55, -D + 1.7).box(3.4, 0.1, 0.9, WOOD2, -W + 2.6, 1.12, -D + 1.7); K.wall(-W + 2.6, -D + 1.7, 1.7, 0.45, 1.15); for (let k = 0; k < 3; k++) K.cyl(0.4, 0.4, 0.95, 12, k % 2 ? '#8a6040' : '#7a5236', W - 0.95 - (k === 2 ? 0.45 : 0), k === 2 ? 1.4 : 0.48, -D + 0.95 + k * 0.45 * (k === 2 ? 0.5 : 2), k === 2 ? PI / 2 : 0, 0, 0);
      for (let k = 0; k < 8; k++) { K.box(1.3, 0.14, 0.42, k % 2 ? WOOD : WOOD2, W - 1.1, 0.35 + k * 0.38, 1.9 - k * 0.4); } K.box(0.14, 0.24, 4.2, WOOD2, W - 1.75, 1.75, 0.5, 0.76, 0, 0); K.wall(W - 1.1, 0.4, 0.7, 1.7, 1.8, 0, { noStand: true });
      for (const [x, z] of [[-1.4, 1.2], [0.9, -0.4]]) { K.cyl(0.62, 0.62, 0.08, 14, WOOD, x, 0.85, z).cyl(0.09, 0.14, 0.82, 8, WOOD2, x, 0.42, z).cyl(0.09, 0.07, 0.17, 9, '#d8c9a0', x + 0.2, 0.97, z + 0.1); K.bump(x, z, 0.5, 0.9); }
      K.box(0.1, 0.1, 1.1, WOOD2, -W * 0.5, 3.05, D + 0.55); K.limb([[-W * 0.5, 3, D + 0.95], [-W * 0.5, 2.72, D + 0.95]], 0.02, 0.02, '#54483c', 4, 2);
      // the sign: a boot (dry, once)
      K.box(0.34, 0.62, 0.16, '#c07a3e', -W * 0.5, 2.42, D + 0.95).box(0.34, 0.24, 0.5, '#c07a3e', -W * 0.5, 2.1, D + 1.1).box(0.4, 0.07, 0.58, '#5a3a26', -W * 0.5, 1.96, D + 1.1).box(0.4, 0.1, 0.22, '#e8c27a', -W * 0.5, 2.7, D + 0.95);
    } else if (h.id === 'tolly') {   // the bell-ringer's: one bed, one chair, one cup, and a coil of rope
      K.box(1.0, 0.34, 2.1, WOOD2, -W + 1, 0.35, -D + 1.5).box(0.92, 0.16, 1.95, '#a9c4c0', -W + 1, 0.58, -D + 1.5).box(0.7, 0.14, 0.42, '#dfe8dc', -W + 1, 0.7, -D + 0.75).box(1.05, 0.7, 0.1, WOOD, -W + 1, 0.6, -D + 0.45); K.wall(-W + 1, -D + 1.5, 0.55, 1.1, 0.7);
      K.box(1.1, 0.08, 0.7, WOOD, W - 1.2, 0.82, -D + 0.9); for (const s of [-1, 1]) K.box(0.08, 0.8, 0.6, WOOD2, W - 1.2 + s * 0.48, 0.4, -D + 0.9); K.cyl(0.08, 0.06, 0.15, 9, '#d98a6a', W - 1.35, 0.94, -D + 0.9); for (let k = 0; k < 4; k++) K.put(new THREE.TorusGeometry(0.34 - k * 0.03, 0.05, 6, 16).rotateX(PI / 2), '#cbb98a', W - 0.9, 0.12 + k * 0.09, 0.9);
    } else if (h.id === 'pemble') {   // the house of the boy who went back for his cat: a small bed, a bowl, a basket
      K.box(0.8, 0.3, 1.5, WOOD2, -W + 0.9, 0.3, -D + 1.2).box(0.72, 0.14, 1.4, '#c4a0c8', -W + 0.9, 0.5, -D + 1.2); K.cyl(0.2, 0.13, 0.12, 12, '#6aa0d8', W - 1.2, 0.17, -D + 0.9).cyl(0.42, 0.34, 0.26, 12, '#b89a6a', W - 1.5, 0.22, 0.4).cyl(0.33, 0.33, 0.05, 12, '#d8879a', W - 1.5, 0.32, 0.4); out.spots.bowl = at(h, y, W - 1.2, 0.3, -D + 0.9);
    } else if (h.id === 'weaver') {
      for (const s of [-1, 1]) K.box(0.14, 1.9, 0.14, WOOD2, s * 0.95 - 1, 0.95, -D + 1.1); K.box(2.1, 0.14, 0.14, WOOD2, -1, 1.85, -D + 1.1).box(2.1, 0.14, 0.14, WOOD2, -1, 0.5, -D + 1.1); for (let k = 0; k < 9; k++) K.box(0.14, K.r(0.6, 1.25), 0.03, ['#e0705a', '#f0c25a', '#5ab8a8', '#e8e0c8'][k % 4], -1.8 + k * 0.2, 1.75 - 0.5, -D + 1.1); K.wall(-1, -D + 1.1, 1.05, 0.15, 1.8);
    } else if (h.id === 'smith') {
      K.cyl(0.42, 0.52, 0.55, 10, WOOD2, 0.6, 0.27, -0.6).box(0.95, 0.24, 0.36, '#5d6870', 0.6, 0.72, -0.6).cyl(0.02, 0.15, 0.5, 8, '#5d6870', 1.25, 0.72, -0.6, 0, 0, PI / 2); K.bump(0.6, -0.6, 0.55, 0.85); K.box(1.9, 0.95, 1.2, STONE[2], -W + 1.4, 0.47, -D + 1.1).box(1.3, 0.12, 0.7, '#3a3230', -W + 1.4, 0.97, -D + 1.1); K.wall(-W + 1.4, -D + 1.1, 0.95, 0.6, 1);
    } else if (h.id === 'school') {   // little benches, and a board that still has a sum on it
      for (let k = 0; k < 4; k++) { const x = k % 2 ? 1.2 : -1.2, z = 0.9 - Math.floor(k / 2) * 1.5; K.box(1.5, 0.08, 0.4, WOOD, x, 0.62, z).box(1.5, 0.07, 0.32, WOOD, x, 0.36, z + 0.5); for (const s of [-1, 1]) K.box(0.08, 0.6, 0.36, WOOD2, x + s * 0.6, 0.3, z).box(0.08, 0.34, 0.26, WOOD2, x + s * 0.6, 0.17, z + 0.5); } K.box(2.7, 1.45, 0.08, WOOD2, 0, 1.75, -D + 0.32);
    }
    stand(K, h, y, 1.1); out.spots[h.id] = { x: h.x, y, z: h.z, ry: h.ry };
    if (h.id === 'inn') { sign(board('THE DRY BOOT', { w: 2.5, h: 0.6, size: 36, bg: '#8f5a44', ink: '#ffe9b8' }), h, y, 0.9, 3.05, D + 0.31); }
    if (h.id === 'school') sign(board('2 + 2 = 4\nwater + rain = more', { w: 2.5, h: 1.28, tall: true, size: 40, sub: 0.62, bg: '#2f4a42', ink: '#dff0e4' }), h, y, 0, 1.75, -D + 0.38);
    if (h.id === 'bakery') sign(board('Back on\nTuesday', { w: 0.9, h: 0.56, size: 42, sub: 1, bg: '#e6d6b0' }), h, y, 1.95, 1.7, D + 0.28, 0, 0.05);
  });
  // ---------- the garden (it still grows, only not what was planted), and a cart that was packed too full ----------
  {
    const G = LG.GARDEN, y = low(G.x, G.z, 4) - 0.02, K = new Kit(91); for (let i = 0; i < 5; i++) { K.box(7.4, 0.2, 0.85, '#8a7f66', 0, 0.08, -2.7 + i * 1.35, 0, K.r(-0.02, 0.02), 0); for (let k = 0; k < 7; k++) { const x = -3.2 + k * 1.05, z = -2.7 + i * 1.35; if (K.r() < 0.18) continue; for (let l = 0; l < 6; l++) { const a = l / 6 * TAU; K.ball(0.26, i % 2 ? '#7fe08a' : '#c4e860', x + Math.cos(a) * 0.16, 0.24, z + Math.sin(a) * 0.16, 0.7, 0.8, 0.7, 7); } K.ball(0.15, i % 2 ? '#d8ffb0' : '#fff0a0', x, 0.36, z, 1, 0.9, 1, 7); } }
    for (const [x0, z0, x1, z1] of [[-4.4, -3.7, 4.4, -3.7], [4.4, -3.7, 4.4, 3.7], [4.4, 3.7, 1, 3.7], [-1.2, 3.7, -4.4, 3.7], [-4.4, 3.7, -4.4, -3.7]]) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.25), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) if (K.r() > 0.14) K.box(0.12, K.r(0.8, 1.05), 0.12, WOOD2, lerp(x0, x1, i / n), 0.45, lerp(z0, z1, i / n), K.r(-0.1, 0.1), yaw, K.r(-0.1, 0.1)); for (const h of [0.42, 0.78]) K.box(L, 0.08, 0.05, WOOD, (x0 + x1) / 2, h, (z0 + z1) / 2, K.r(-0.02, 0.02), yaw, K.r(-0.03, 0.03)); K.wall((x0 + x1) / 2, (z0 + z1) / 2, L / 2, 0.08, 0.9, yaw); }
    stand(K, G, y);
    const C = { x: 797.5, z: 640.5, ry: 2.5 }, cy = low(C.x, C.z, 1.4), Kc = new Kit(93); Kc.box(1.7, 0.12, 2.9, WOOD, 0, 0.82, 0, 0.1, 0, 0.12); for (const s of [-1, 1]) Kc.box(0.08, 0.5, 2.9, WOOD2, s * 0.82, 1.08, 0, 0.1, 0, 0.12); for (const s of [-1, 1]) { Kc.put(new THREE.TorusGeometry(0.62, 0.08, 6, 20).rotateY(PI / 2), WOOD2, s * 1.0, s > 0 ? 0.62 : 0.55, -0.3, 0, 0, s > 0 ? 0 : 0.35); for (let k = 0; k < 4; k++) Kc.box(0.05, 1.16, 0.06, WOOD, s * 1.0, 0.6, -0.3, k * PI / 4, 0, s > 0 ? 0 : 0.35); }
    // (two chairs, a clock and a picture that somebody meant to come back for)
    for (const [x, z, q] of [[-0.35, 0.7, 0.3], [0.35, -0.5, 2.6]]) { Kc.box(0.5, 0.07, 0.5, '#a8744a', x, 1.4, z, 0.4, q, 0.2).box(0.5, 0.62, 0.07, '#a8744a', x, 1.72, z - 0.2, 0.4, q, 0.2); for (const a of [-1, 1]) Kc.box(0.06, 0.5, 0.06, WOOD2, x + a * 0.2, 1.16, z + 0.18, 0.4, q, 0.2); } Kc.box(0.5, 1.5, 0.36, '#6b4630', 0.35, 1.45, 0.55, 1.25, 0.4, 0.2).cyl(0.18, 0.18, 0.05, 16, '#f0e6c8', 0.32, 1.72, 0.05, 1.25 - PI / 2, 0.4, 0.2); Kc.wall(0, 0, 0.9, 1.5, 1.7); coral(Kc, 1.4, 0, 1.1, 1.2, CORAL[0]); stand(Kc, C, cy);
  }
  // ---------- the mill: a round tower, the stump of its axle, and the wheel that came off it ----------
  {
    const M = LG.MILL, y = low(M.x, M.z, 3.4) - 0.04, K = new Kit(101), Rr = 3.3, h0 = jag(K, 5.2, 0.34); for (let row = 0; row < 16; row++) { const n = 19, h = 0.46; for (let i = 0; i < n; i++) { const a = (i + (row % 2) * 0.5) / n * TAU, t = a / TAU % 1, hy = (row + 0.5) * h; if (hy > h0(t) + K.r(-0.2, 0.2)) continue; if (Math.abs(((a + PI) % TAU) - PI) < 0.36 && hy < 2.5) continue; const r = Rr - row * 0.035; K.box(1.06, h - 0.05, 0.5, STONE[Math.floor(K.r(0, 4.99))], Math.sin(a) * r, hy, Math.cos(a) * r, 0, a, 0).box(1.12, h + 0.02, 0.3, '#5d6f6a', Math.sin(a) * r, hy, Math.cos(a) * r, 0, a, 0); if (hy + h > h0(t) && K.r() < 0.6) K.ball(0.36, MOSS[i % 3], Math.sin(a) * r, hy + h / 2, Math.cos(a) * r, 1.1, 0.35, 0.8, 8); } }
    for (let i = 1; i < 12; i++) { const a = i / 12 * TAU; K.wall(Math.sin(a) * Rr, Math.cos(a) * Rr, 0.92, 0.26, Math.max(1, h0(i / 12)), a, { noStand: true }); } K.cyl(0.26, 0.26, 1.7, 12, WOOD2, Math.sin(0.9) * 3.7, 2.7, Math.cos(0.9) * 3.7, PI / 2, 0.9, 0, 1).cyl(1.25, 1.35, 0.4, 18, STONE[2], 0, 0.3, 0).cyl(1.1, 1.1, 0.36, 18, STONE[4], 0.1, 0.68, 0.05, 0.05, 0, 0.04).cyl(0.16, 0.16, 0.5, 8, '#3f4c4a', 0.1, 0.8, 0.05); K.bump(0, 0, 1.3, 0.9); coral(K, 3.7, 0, -1.6, 1.5, CORAL[1]); fan(K, -2.2, 0, 3.5, 1.7, CORAL[2], 0.5); stand(K, M, y);
    // the wheel (its own thing: Burdock can heave it over). In its own space it stands upright, z = its axle
    const w = new THREE.Group(), Kw = new Kit(103), WR = 3.0; for (const s of [-1, 1]) { for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; Kw.box(1.2, 0.3, 0.12, i % 2 ? WOOD : '#8a6b50', Math.cos(a) * (WR - 0.12), Math.sin(a) * (WR - 0.12), s * 0.48, 0, 0, a + PI / 2); } for (let i = 0; i < 4; i++) Kw.box(WR * 1.95, 0.2, 0.12, WOOD2, 0, 0, s * 0.48, 0, 0, i * PI / 4); } for (let i = 0; i < 12; i++) { if (i === 5) continue; const a = i / 12 * TAU; Kw.box(0.75, 0.08, 1.05, i % 3 ? WOOD : MOSS[1], Math.cos(a) * (WR + 0.02), Math.sin(a) * (WR + 0.02), 0, 0, 0, a); } Kw.cyl(0.36, 0.36, 1.2, 12, WOOD2, 0, 0, 0, PI / 2, 0, 0).cyl(0.2, 0.2, 1.5, 10, '#3f4c4a', 0, 0, 0, PI / 2, 0, 0); for (let i = 0; i < 7; i++) { const a = K.r(0, TAU); Kw.ball(0.3, MOSS[i % 3], Math.cos(a) * WR, Math.sin(a) * WR, K.r(-0.5, 0.5), 1.1, 0.8, 1, 7); } w.add(Kw.done().group); root.add(w); out.wheel = w;
    const Q = LG.WHEEL, qy = low(Q.x, Q.z, 2.6); out.wheelPose = (k) => {   // 0 = flat on its side on top of the rubble … 1 = heaved over, leaning on the tower
      const e = k, up = smooth(0, 0.55, e), over = smooth(0.4, 1, e), tilt = lerp(-1.32, 0, up) + over * 1.12; const lift = lerp(0.9, WR + 0.1, Math.sin(clamp(e * 1.15, 0, 1) * PI / 2)) * (1 - over * 0.42); const back = over * 2.6; w.position.set(Q.x + Math.sin(Q.ry) * -back, qy + lift, Q.z + Math.cos(Q.ry) * -back); w.rotation.set(tilt, Q.ry, 0, 'YXZ'); };
    out.wheelPose(0); out.wheelCol = cols.cyl(Q.x, Q.z, 2.6, qy, qy + 1.6, { noStand: true }) || null; out.wheelCol2 = cols.cyl(Q.x - Math.sin(Q.ry) * 2.9, Q.z - Math.cos(Q.ry) * 2.9, 1.5, qy, qy + 4, { noStand: true, off: true }); out.wheelAt = new V(Q.x, qy, Q.z);
    // what lies under it: the bell's tongue, in a hollow
    out.clapper = clapper(); out.clapperAt = new V(Q.x + 0.2, qy + 0.3, Q.z + 0.1); root.add(out.clapper);
  }
  chapel(out, { root, stand, cols, rr, sign, at });
  const C = LG.CHAPEL; out.pocket = { x: C.x, y: C.cy, z: C.z, r: C.r }; out.t = 0; out.airT = 0; let was = null;
  // what moves by itself: the bell, the strings of bubbles, the light of the nearest lantern. (drawn only near the lake)
  out.update = (dt, cam, P, app) => {
    const far = Math.hypot(cam.x - SQ.x, cam.z - SQ.z), see = far < 340; if (see !== was) root.visible = was = see; const S = out.shineRoot; if (S) S.visible = far < 1400 && U.uNight.value > 0.03 && !(app && app.under && app.under.on); if (!see) return; out.t += dt;
    if (out.swingV || out.swing) { out.swingV += (-out.swing * 7.5 - out.swingV * 0.16) * dt; out.swing += out.swingV * dt; if (Math.abs(out.swing) + Math.abs(out.swingV) < 0.004) out.swing = out.swingV = 0; out.bell.rotation.x = out.swing; }
    if (out.tongue.visible) out.tongue.rotation.x = clamp(-out.swing * 1.5, -0.42, 0.42);
    const u = BELL.uBell.value, wet = app && app.under && app.under.on; if (!wet) return;
    // (vents: strings of bubbles that come up from the sand; kind 1: beside the big bubble, more of them)
    if ((out.airT -= dt) <= 0) { out.airT = 0.12; for (const [x, z, k] of out.vents) { const d = Math.hypot(cam.x - x, cam.z - z); if (d < 46 && Math.random() < (k ? 0.5 : 0.26)) bubble(app.fx, x + rr(-0.15, 0.15), bedAt(x, z) + 0.1, z + rr(-0.15, 0.15), T.LAKE_Y, 0.6 + Math.random() * (k ? 1.5 : 1)); } }
    if (u.z > 8) { let best = null, bd = 13; for (const l of out.lamps) { const d = Math.hypot(P.x - l[0], P.z - l[1]); if (d < bd && Math.hypot(l[0] - u.x, l[1] - u.y) < u.z) { bd = d; best = l; } } if (best) lamp(_p.set(best[0] + Math.sin(best[2]) * 0.72, bedAt(best[0], best[1]) + 2.5, best[1] + Math.cos(best[2]) * 0.72), 9, '#ffc070', 0.9 * smooth(13, 8, bd)); }
  };
  return out;
}
const _p = new V();
// the bell's tongue: an eye to hang it by, a long shank and a heavy ball. Its own space: hangs down from (0, 0, 0)
export function clapper() {
  const g = [tint(place(new THREE.TorusGeometry(0.15, 0.05, 8, 16), 0, -0.12, 0), '#e8b858'), tint(place(new THREE.CylinderGeometry(0.06, 0.09, 1.15, 10), 0, -0.82, 0), '#d8a44a'), tint(place(new THREE.SphereGeometry(0.27, 16, 12), 0, -1.5, 0), '#ffcf6a'), tint(place(new THREE.CylinderGeometry(0.1, 0.05, 0.22, 10), 0, -1.82, 0), '#d8a44a')];
  const m = new THREE.Mesh(merge(g), worldMat({ vc: true, wrap: 0.5, rim: 1, emissive: '#5a3a08', ei: 0.6 })); m.castShadow = true; const G = new THREE.Group(); G.add(m); return G;
}
// ---------- the drowned chapel: eight ribs of stone, a ring, the bell, and a big bubble that has never burst ----------
function chapel(out, { root, stand, cols, rr, sign, at }) {
  const C = LG.CHAPEL, P = { x: C.x, z: C.z, ry: 0 }, y = C.gy = high(C.x, C.z, 9.4) - 0.06, K = new Kit(121), RR = 9.6, TOP = 8.9; C.cy = y + C.up;
  // the floor: rings of slabs, half under moss (raised a hand's breadth)
  for (let r = 1.2; r < 9; r += 1.3) { const n = Math.round(r * TAU / 1.5); for (let i = 0; i < n; i++) { if (K.r() < 0.06 + r * 0.02) continue; const a = (i + (Math.round(r / 1.3) % 2) * 0.5) / n * TAU; K.box(1.36, 0.16, 1.18, STONE[Math.floor(K.r(0, 4.99))], Math.sin(a) * r, 0.07 + K.r(-0.03, 0.03), Math.cos(a) * r, K.r(-0.02, 0.02), a, K.r(-0.02, 0.02)); } }
  for (let i = 0; i < 26; i++) { const a = K.r(0, TAU), r = Math.sqrt(K.r(0.02, 1)) * 10.4; K.ball(K.r(0.5, 1.3), MOSS[i % 3], Math.sin(a) * r, 0.06, Math.cos(a) * r, 1, 0.16, 1, 12); }
  // the ribs lean in over one: thick at the foot, and at the top they carry the ring
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * TAU, S = Math.sin(a), Q = Math.cos(a), broken = i === 2 || i === 5, pts = [[S * RR, -0.3, Q * RR], [S * (RR + 0.25), 2.6, Q * (RR + 0.25)], [S * (RR - 1.1), 5.4, Q * (RR - 1.1)], [S * (RR - 4), 7.9, Q * (RR - 4)], [S * 2.1, TOP, Q * 2.1]];
    K.limb(broken ? pts.slice(0, 3) : pts, 0.72, broken ? 0.52 : 0.4, i % 2 ? STONE[4] : STONE[2], 7, broken ? 8 : 16); K.box(1.7, 0.7, 1.7, STONE[1], S * RR, 0.28, Q * RR, 0, a, 0).box(1.4, 0.26, 1.4, STONE[2], S * RR, 0.74, Q * RR, 0, a, 0); for (let k = 0; k < 4; k++) { const t = k / 4; K.ball(0.4, MOSS[(i + k) % 3], S * (RR + 0.2 - t) + K.r(-0.3, 0.3), 1 + t * 5, Q * (RR + 0.2 - t) + K.r(-0.3, 0.3), 1, 0.7, 1, 8); }
    if (broken) for (let k = 0; k < 4; k++) K.rock(K.r(0.4, 0.8), STONE[k], S * (RR - 3 - k * 0.7) + K.r(-1, 1), 0.3, Q * (RR - 3 - k * 0.7) + K.r(-1, 1), 1.3, 0.8, 1); K.bump(S * RR, Q * RR, 0.95, 6, { noStand: true });
  }
  K.put(new THREE.TorusGeometry(2.1, 0.3, 8, 28).rotateX(PI / 2), STONE[2], 0, TOP, 0); for (const a of [0, PI / 2]) K.box(4.2, 0.3, 0.34, WOOD2, 0, TOP + 0.1, 0, 0, a, 0);
  // where Tolly stood for seven days: a worn step, a peg for a coat, and a wall with seven marks on it
  K.cyl(0.8, 0.95, 0.24, 16, STONE[0], 0, 0.2, 0); const Wz = -6.7; masonry(K, -2.3, Wz, 2.3, Wz, t => 2.7 - Math.abs(t - 0.5) * 1.1, []); K.box(3.4, 1.5, 0.1, '#c9cfb4', 0, 1.45, Wz + 0.27); for (let i = 0; i < 7; i++) K.box(0.08, i === 6 ? 0.62 : 0.5, 0.05, '#4a5a55', -1.2 + i * 0.4, 1.62, Wz + 0.33, 0, 0, K.r(-0.08, 0.08)); K.box(2.5, 0.05, 0.05, '#4a5a55', 0, 1.2, Wz + 0.33);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { K.box(2.3, 0.12, 0.5, WOOD, s * 4.1, 0.55, -2 + k * 2.1, 0, s * 0.12, k === 1 && s > 0 ? 0.14 : 0); for (const q of [-1, 1]) K.box(0.12, 0.5, 0.42, WOOD2, s * 4.1 + q * 0.9, 0.28, -2 + k * 2.1, 0, s * 0.12, 0); K.wall(s * 4.1, -2 + k * 2.1, 1.15, 0.26, 0.6, s * 0.12); }
  // candles, burnt down to stumps, all round (they catch the light of the bell)
  const wax = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.1, r = 8.1 + (i % 2) * 0.5, h = K.r(0.16, 0.42), x = Math.sin(a) * r, z = Math.cos(a) * r; K.cyl(0.1, 0.12, h, 8, '#efe6cc', x, 0.12 + h / 2, z); wax.push(tint(place(new THREE.SphereGeometry(0.09, 8, 6), x, 0.2 + h, z, 0, 0, 0, 0.8, 1.6, 0.8), '#ffc46a')); }
  stand(K, P, y); const wm = new THREE.Mesh(merge(wax), glimMat({ dim: 0.12, lit: 2.4 })); wm.position.set(P.x, y, P.z); root.add(wm);
  // the bell: it hangs from the ring on a yoke of oak, green in the folds and still gold where Tolly polished it
  const bell = out.bell = new THREE.Group(), prof = [[0.02, 0], [0.34, -0.03], [0.52, -0.16], [0.6, -0.5], [0.68, -0.95], [0.86, -1.38], [1.12, -1.68], [1.16, -1.8], [1.06, -1.82], [0.98, -1.7], [0.72, -1.34], [0.56, -0.9], [0.48, -0.45], [0.3, -0.2], [0.02, -0.18]].map(([r, h]) => new THREE.Vector2(r, h)), bg = new THREE.LatheGeometry(prof, 32), BP = bg.attributes.position, BC = new Float32Array(BP.count * 3), gold = new THREE.Color('#e8ac4c'), green = new THREE.Color('#5fae92'), tmp = new THREE.Color();
  for (let i = 0; i < BP.count; i++) { const h = BP.getY(i), a = Math.atan2(BP.getZ(i), BP.getX(i)), g = clamp(0.35 + 0.45 * Math.sin(a * 3 + h * 4) * Math.sin(a * 5 - h * 3) + (h < -1.6 ? -0.5 : 0) + (h > -0.3 ? 0.4 : 0), 0, 0.85); tmp.copy(gold).lerp(green, g); BC.set([tmp.r, tmp.g, tmp.b], i * 3); } bg.setAttribute('color', new THREE.BufferAttribute(BC, 3)); if (bg.attributes.uv) bg.deleteAttribute('uv');
  const parts = [bg.toNonIndexed()]; for (const [r, h] of [[0.585, -0.42], [0.625, -0.7], [0.93, -1.48]]) parts.push(tint(place(new THREE.TorusGeometry(r, 0.028, 6, 32).rotateX(PI / 2), 0, h, 0), '#ffd27a')); parts.push(tint(place(new THREE.BoxGeometry(1.9, 0.3, 0.34), 0, 0.16, 0), WOOD2), tint(place(new THREE.TorusGeometry(0.17, 0.06, 6, 14), 0, 0.02, 0), '#8a8f8a'));
  const bm = new THREE.Mesh(merge(parts), worldMat({ vc: true, double: true, wrap: 0.45, rim: 1.2 })); bm.castShadow = true; bell.add(bm); bell.position.set(P.x, y + TOP - 0.35, P.z); root.add(bell); out.bellAt = bell.position.clone(); out.swing = 0; out.swingV = 0; out.tongue = clapper(); out.tongue.scale.setScalar(0.92); out.tongue.position.y = -0.3; out.tongue.visible = false; bell.add(out.tongue);
  // the rope that still hangs there, with the breathing moss on it
  const Kr = new Kit(131); Kr.limb([[0.9, TOP - 0.3, 0], [0.98, 6, 0.05], [0.9, 3.8, 0], [1.02, 2.2, 0.08]], 0.045, 0.045, '#cbb98a', 6, 12); for (let i = 0; i < 11; i++) Kr.ball(0.16, i % 2 ? '#a6ff8a' : '#6be08a', 0.94 + Kr.r(-0.05, 0.05), 2.2 + i * 0.32, Kr.r(-0.06, 0.06), 1, 1.1, 1, 8); stand(Kr, P, y);
  // Tolly's chest beside the wall
  out.chest = chest(); const cp = at(P, y, 3.1, 0.12, -5.9); out.chest.root.position.copy(cp); out.chest.root.rotation.y = -0.5; root.add(out.chest.root); cols.cyl(cp.x, cp.z, 0.62, y, y + 0.95); out.chestAt = cp;
  out.spots.chapel = { x: C.x, y, z: C.z }; out.spots.marks = at(P, y, 0, 1.5, Wz + 0.3);
  // the bubble
  const big = out.bubble = bigBubble(C.r); big.position.set(C.x, C.cy, C.z); root.add(big); out.vents.push([C.x + 3, C.z - 10, 1], [C.x - 9, C.z + 5, 1]);
  const g = new THREE.CircleGeometry(C.r * 0.995, 40).rotateX(-PI / 2); const rim = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(C.r ** 2 - (C.cy - y) ** 2), 0.09, 6, 90).rotateX(PI / 2), glimMat({ dim: 0.35, lit: 0.9 })); tint(rim.geometry, '#bff8ff'); rim.position.set(C.x, y + 0.1, C.z); root.add(rim); g.dispose();
}
// a chest with a round lid that opens (k 0..1) and shines from inside
function chest() {
  const root = new THREE.Group(), K = new Kit(141), W = '#8a5f3c', G = '#e8b858'; K.box(1.1, 0.5, 0.72, W, 0, 0.27, 0); for (const s of [-1, 1]) K.box(0.1, 0.56, 0.78, G, s * 0.44, 0.27, 0); K.box(1.16, 0.08, 0.78, G, 0, 0.5, 0).box(0.96, 0.05, 0.58, '#1b2a28', 0, 0.525, 0); root.add(K.done().group);
  const lid = new THREE.Group(), Kl = new Kit(143); Kl.put(new THREE.CylinderGeometry(0.36, 0.36, 1.1, 14, 1, false, -PI / 2, PI).rotateZ(PI / 2).rotateX(0), W, 0, 0, 0.36); for (const s of [-1, 1]) Kl.put(new THREE.CylinderGeometry(0.385, 0.385, 0.11, 14, 1, false, -PI / 2, PI).rotateZ(PI / 2), G, s * 0.44, 0, 0.36); Kl.box(0.22, 0.26, 0.09, G, 0, -0.02, 0.74); lid.add(Kl.done().group); lid.position.set(0, 0.54, -0.36); root.add(lid);
  const shine = new THREE.Mesh(tint(new THREE.PlaneGeometry(0.94, 0.56).rotateX(-PI / 2), '#c8ffb0'), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); shine.material.color.setScalar(1.8); shine.position.y = 0.56; shine.visible = false; root.add(shine);
  return { root, lid, open(k) { lid.rotation.x = -1.95 * k; shine.visible = k > 0.05; } };
}
// the bubble round the chapel, from outside and from inside: a thin skin with rainbows in it that trembles
function bigBubble(r) {
  const u = Object.assign({}, U, BELL), m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40, 0, TAU, 0, PI * 0.56), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN; varying vec3 vWP; varying vec3 vL; uniform float uTime;
    void main(){ vec3 n = normalize(position); float w = sin(n.y * 7. + uTime * 1.1) * 0.5 + sin(n.x * 9. - uTime * 0.9 + n.z * 7.) * 0.5; vL = n; vN = normalize(mat3(modelMatrix) * n); vec4 p = modelMatrix * vec4(position * (1. + w * 0.006), 1.); vWP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vWP; varying vec3 vL;
${GLSL_COMMON}
${GLIM}
    void main(){
      vec3 n = normalize(vN), v = normalize(cameraPosition - vWP); float c = abs(dot(n, v)), f = pow(1. - c, 2.2), nz = tt_noise(vL.xz * 5. + vec2(uTime * 0.05, vL.y * 6. - uTime * 0.04)) * 0.6 + tt_noise(vL.xy * 11. + uTime * 0.03) * 0.4;
      vec3 film = 0.5 + 0.5 * cos(6.2832 * (vec3(0., 0.33, 0.67) + f * 0.9 + nz * 1.1 + n.y * 0.4)); float net = tt_net(vWP.xz * 0.7 + vWP.y * 0.4), day = 0.4 + 0.6 * (1. - uNight), on = lk_on(vWP.xz);
      vec3 q = mix(uDeepSun * 1.1, film * vec3(0.9, 1., 1.05), 0.42) * day + vec3(0.8, 1., 0.55) * on * 0.12 + lk_rim(vWP.xz) * vec3(1.6, 1.9, 1.);
      float a = 0.05 + f * 0.62 + smoothstep(0.62, 0.95, nz) * 0.12 + net * 0.14 * max(n.y, 0.) + smoothstep(0.16, 0.0, abs(vL.y + 0.06)) * 0.25;
      float far = length(cameraPosition - vWP); q = mix(q, tt_deepcol(-v, cameraPosition.y), clamp((far - 14.) / 70., 0., 0.85)); gl_FragColor = vec4(q, clamp(a, 0., 0.9));
    }` })); m.renderOrder = 6; return m;
}

// ---------- what grows: lantern weed, eelgrass, and small things on the sand ----------
// One strand of lantern weed, 1 high: a stem, leaves by turns, and at the foot of each leaf a little lamp.
function strand(seed) {
  const R = rng(seed), leaf = [], bulb = [], n = 9, bend = (h) => [Math.sin(h * 3.1 + seed) * 0.035 * h, Math.cos(h * 2.6 + seed * 2) * 0.03 * h], stem = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => { const h = i / 6, b = bend(h); return new V(b[0], h, b[1]); })), 9, 0.0085, 5, false); leaf.push(tint(stem, '#3aa070'));
  for (let i = 0; i < n; i++) {
    const h = 0.12 + i / n * 0.86, a = i * 2.4 + R() * 0.5, L = 0.25 * (1.2 - h * 0.6), b = bend(h), S = Math.sin(a), C = Math.cos(a), P = [], I = [], M = 4; for (let k = 0; k <= M; k++) { const t = k / M, w = 0.05 * (1.2 - h * 0.6) * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), out = L * t, up = 0.12 * t - 0.17 * t * t; for (const s of [-1, 1]) P.push(b[0] + S * out + C * w * s, h + up, b[1] + C * out - S * w * s); if (k) { const q = k * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); leaf.push(tint(g, ['#52d088', '#86e07a', '#3cbf98'][i % 3])); bulb.push(tint(place(new THREE.IcosahedronGeometry(0.021 * (1.2 - h * 0.4), 1), b[0] + S * 0.03, h + 0.006, b[1] + C * 0.03), i % 3 === 1 ? '#fff0a0' : '#b8ffb0'));
  }
  bulb.push(tint(place(new THREE.IcosahedronGeometry(0.03, 1), ...(() => { const b = bend(1); return [b[0], 1.012, b[1]]; })()), '#ffe48a')); return [merge(leaf), merge(bulb), [[1.01, 0.22, '#ffe28a'], [0.66, 0.19, '#86ffb0'], [0.32, 0.2, '#86ffb0']].map(([h, s, c]) => { const b = bend(h); return [b[0], h, b[1], s, c]; })];
}
export function growLake(out, near = () => false) {
  const { root } = out, R = rng(812), rr = (a, b) => a + R() * (b - a), q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), col = new THREE.Color();
  // (nothing grows on the roads, on the square, in the chapel or inside a house)
  const lines = [LG.ROAD, LG.CHAPELROAD, LG.MILLROAD, LG.LANE], segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const road = (x, z) => { let d = 99; for (const L of lines) for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, z, L[i - 1], L[i])); return d; };
  const free = (x, z, k) => { if (Math.hypot(x - SQ.x, z - SQ.z) < 9.6 + k || Math.hypot(x - LG.CHAPEL.x, z - LG.CHAPEL.z) < LG.CHAPEL.r + 0.6 + k || Math.hypot(x - LG.WHEEL.x, z - LG.WHEEL.z) < 5 + k || Math.hypot(x - LG.MILL.x, z - LG.MILL.z) < 4 + k || road(x, z) < 2.7 + k) return false; for (const h of LG.HOUSES) { const c = Math.cos(h.ry), s = Math.sin(h.ry), dx = x - h.x, dz = z - h.z; if (Math.abs(dx * c - dz * s) < h.w / 2 + 0.5 + k && Math.abs(dx * s + dz * c) < h.d / 2 + 0.6 + k) return false; } const G = LG.GARDEN; return Math.hypot(x - G.x, z - G.z) > 5.4 + k; };
  const deep = (x, z, m = 7) => T.LAKE_Y - bedAt(x, z) > m;
  const put = (M, C, x, y, z, s, sy = s, tilt = 0, c) => { e.set(rr(-tilt, tilt), rr(0, TAU), rr(-tilt, tilt)); q.setFromEuler(e); M.push(m4.compose(new V(x, y, z), q, new V(s, sy, s)).clone()); if (C) C.push(c.clone()); };
  const mesh = (g, mat, M, C) => { const im = new THREE.InstancedMesh(g, mat, M.length); M.forEach((m, i) => { im.setMatrixAt(i, m); if (C) im.setColorAt(i, C[i]); }); im.computeBoundingSphere(); root.add(im); return im; };
  // lantern weed: single ones in the village, little woods of it all round
  const S = [[], []], heads = out.heads = []; const weed = (x, z, h) => { const y = bedAt(x, z); if (T.LAKE_Y - y < h + 1.4) h = T.LAKE_Y - y - 1.4; if (h < 3) return; put(S[R() < 0.5 ? 0 : 1], null, x, y - 0.1, z, h); heads.push([x, y + h, z]); };
  for (const [cx, cz, r, n] of [[752, 632, 9, 9], [772, 636, 6, 5], [784, 582, 11, 13], [836, 588, 10, 12], [846, 620, 8, 9], [846, 646, 8, 7], [820, 676, 12, 13], [782, 676, 12, 12], [746, 582, 12, 12], [745, 664, 13, 12], [790, 554, 12, 13], [842, 560, 12, 12], [812, 534, 14, 12], [800, 704, 14, 10], [858, 716, 12, 8], [718, 690, 10, 7], [724, 622, 10, 7]]) for (let i = 0, k = 0; i < n && k < n * 8; k++) { const a = rr(0, TAU), d = Math.sqrt(R()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!free(x, z, 0.4) || !deep(x, z)) continue; weed(x, z, rr(5.5, 12.5)); i++; }
  const lm = plantMat(0.13), bm = glimMat({ sway: 0.13, dim: 0.34, lit: 1.9 }); S.forEach((M, i) => { if (!M.length) return; const [a, b, at] = strand(5 + i * 4); mesh(a, lm, M); mesh(b, bm, M); glows(root, at, M, 0.13, 0.4); });
  // eelgrass: tufts of nine blades, and the bed's own colours in them
  { const P = [], I = [], N = [], H = []; for (let b = 0; b < 9; b++) { const a = b / 9 * TAU + (b % 2) * 0.4, r = 0.05 + (b % 3) * 0.07, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.6 + (b * 37 % 10) / 22, w = 0.045, lx = Math.cos(a) * 0.3, lz = Math.sin(a) * 0.3, s = Math.sin(a), c = Math.cos(a), k = P.length / 3; for (let j = 0; j < 4; j++) { const t = j / 3, ww = w * (1 - t * 0.85); for (const o of [-1, 1]) { P.push(x + lx * t * t - s * ww * o, h * t, z + lz * t * t + c * ww * o); N.push(c * 0.12, 1, s * 0.12); H.push(0.95 + t * 0.55, 1 + t * 0.45, 0.95 + t * 0.35); } if (j) I.push(k + j * 2 - 2, k + j * 2 - 1, k + j * 2, k + j * 2, k + j * 2 - 1, k + j * 2 + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(H, 3)); g.setIndex(I);
    const M = [], C = [], cs = ['#4fc98a', '#8fe07a', '#36b59a', '#c8ec84', '#58c8c0']; for (let i = 0, k = 0; i < 1500 && k < 14000; k++) { const a = rr(0, TAU), d = 8 + Math.pow(R(), 0.8) * 92, x = 806 + Math.cos(a) * d, z = 624 + Math.sin(a) * d * 0.95; if (T.height(x, z) > T.LAKE_Y - 4 || !free(x, z, -0.5)) continue; const n = Math.sin(x * 0.11 + 2) * Math.cos(z * 0.13) + Math.sin(x * 0.31 - z * 0.27) * 0.6; if (n < 0.05 + R() * 0.5) continue; put(M, C, x, bedAt(x, z) - 0.05, z, rr(1, 2), rr(0.9, 2.3), 0.1, col.set(cs[Math.floor(R() * 5)]).multiplyScalar(rr(0.85, 1.15))); i++; } mesh(g, plantMat(0.22), M, C); }
  // stones, shells and stars on the sand
  { const M = [], C = [], g = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 260; i++) { const a = rr(0, TAU), d = 10 + R() * 95, x = 806 + Math.cos(a) * d, z = 624 + Math.sin(a) * d; if (T.height(x, z) > T.LAKE_Y - 3 || !free(x, z, 0)) continue; const s = Math.pow(R(), 3) * 0.9 + 0.12; put(M, C, x, bedAt(x, z) - s * 0.15, z, s, s * rr(0.5, 0.8), 0.2, col.set(STONE[Math.floor(R() * 5)]).multiplyScalar(rr(0.7, 1.05))); } mesh(g, worldMat({ wrap: 0.35 }), M, C);
    const st = []; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; st.push(place(new THREE.SphereGeometry(0.2, 7, 5), Math.cos(a) * 0.24, 0.04, Math.sin(a) * 0.24, 0, -a, 0, 1.5, 0.35, 0.6)); } const sg = merge(st), M2 = [], C2 = []; for (let i = 0, k = 0; i < 70 && k < 900; k++) { const a = rr(0, TAU), d = 10 + R() * 70, x = 806 + Math.cos(a) * d, z = 624 + Math.sin(a) * d; if (!deep(x, z, 5) || !free(x, z, 0)) continue; put(M2, C2, x, bedAt(x, z), z, rr(0.6, 1.3), rr(0.8, 1.2), 0.1, col.set(CORAL[Math.floor(R() * 5)])); i++; } mesh(sg, worldMat({ wrap: 0.5 }), M2, C2); }
  // gardens of coral and fans here and there
  { const K = new Kit(151); for (let i = 0, k = 0; i < 46 && k < 700; k++) { const a = rr(0, TAU), d = 12 + R() * 66, x = 806 + Math.cos(a) * d, z = 624 + Math.sin(a) * d; if (!deep(x, z, 6) || !free(x, z, 0.8)) continue; const y = bedAt(x, z); if (i % 3) coral(K, x, y, z, rr(1, 2.1)); else fan(K, x, y, z, rr(1.3, 2.7), CORAL[Math.floor(R() * 5)], rr(0, 3)); if (R() < 0.4) coral(K, x + rr(-1, 1), y, z + rr(-1, 1), rr(0.7, 1.1)); i++; } const D = K.done(); root.add(D.group); }
  for (const [x, z] of [[776, 640], [842, 634], [796, 574], [822, 668], [758, 628], [848, 672], [830, 596], [748, 648]]) out.vents.push([x, z, 0]);
  // the light round the lanterns and on the sand below (seen when they shine)
  const H = [], G = []; for (const [x, z, a] of out.lamps) { const lx = x + Math.sin(a) * 0.72, lz = z + Math.cos(a) * 0.72, y = bedAt(lx, lz); H.push(new THREE.Matrix4().makeTranslation(lx, y + 2.5, lz)); G.push([lx, lz, 6.5, '#ffb45a']); }
  const cell = new Map(); for (const [x, , z] of heads) { const k = Math.round(x / 7) + ',' + Math.round(z / 7), q = cell.get(k) || cell.set(k, [0, 0, 0]).get(k); q[0] += x; q[1] += z; q[2]++; }
  for (const [x, z, n] of cell.values()) G.push([x / n, z / n, 6 + n * 1.1, '#5affa0']);
  glows(root, [[0, 0, 0, 2.6, '#ffc46a']], H, 0, 0.42); pools(root, G);
  return out;
}
