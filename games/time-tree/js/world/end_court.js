// The Court of the Clock, under the Time Tree at the end of time: three round steps, a floor that is one great clock
// face, two hands of old gold that have stood at one minute to twelve since he stopped them, and seven high seats for the
// seven Keepers. Six of them are empty. Round the rim runs what they swore: "We will keep it until the end", with the
// last word scratched out.
import { THREE, worldMat, glowMat, merge, tint, place, TAU, clamp } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { paint } from './landmarks.js';

const V3 = THREE.Vector3;
export const NAMES7 = ['Maelis', 'Tobb', 'Ferrow', 'Orin', 'Sanna', 'Ilk', 'Wyn'];

function face() {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), R = rng(41), h = S / 2; c.translate(h, h);
  const ring = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); };
  // slabs in rings, each a little different from its neighbour
  const RAD = [0, 150, 330, 540, 760, 1000]; c.fillStyle = '#b99a96'; c.beginPath(); c.arc(0, 0, h, 0, TAU); c.fill();
  for (let i = 0; i < 5; i++) { const n = [1, 10, 18, 26, 36][i]; for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.21, b = (k + 1) / n * TAU + i * 0.21, l = 60 + R() * 13, s = 14 + R() * 10; c.fillStyle = `hsl(${352 + R() * 26},${s}%,${l}%)`; c.beginPath(); c.arc(0, 0, RAD[i + 1], a, b); c.arc(0, 0, RAD[i], b, a, true); c.fill(); c.strokeStyle = 'rgba(70,40,60,.55)'; c.lineWidth = 4; c.stroke(); } }
  for (let i = 0; i < 5200; i++) { const a = R() * TAU, r = Math.sqrt(R()) * h; c.fillStyle = R() < 0.5 ? 'rgba(255,240,230,.09)' : 'rgba(60,30,60,.09)'; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1 + R() * 7, 1 + R() * 4, R() * 3, 0, TAU); c.fill(); }
  // cracks
  c.strokeStyle = 'rgba(60,32,58,.6)'; for (let i = 0; i < 16; i++) { let a = R() * TAU, r = 200 + R() * 600, x = Math.cos(a) * r, y = Math.sin(a) * r, d = R() * TAU; c.lineWidth = 2 + R() * 2.5; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { d += (R() - 0.5) * 1.1; x += Math.cos(d) * 24; y += Math.sin(d) * 24; c.lineTo(x, y); } c.stroke(); }
  // the dial, inlaid in gold
  const G = '#8f6a2c', G2 = '#d9ab52'; ring(985, 20, G); ring(985, 9, G2); ring(832, 12, G); ring(832, 5, G2); ring(330, 12, G); ring(330, 5, G2);
  for (let i = 0; i < 60; i++) { const big = i % 5 === 0; c.save(); c.rotate(i / 60 * TAU); c.translate(0, -770); if (big) { c.fillStyle = G; c.beginPath(); c.moveTo(0, -56); c.quadraticCurveTo(34, 0, 0, 70); c.quadraticCurveTo(-34, 0, 0, -56); c.fill(); c.fillStyle = G2; c.beginPath(); c.moveTo(0, -44); c.quadraticCurveTo(23, 0, 0, 56); c.quadraticCurveTo(-23, 0, 0, -44); c.fill(); } else { c.fillStyle = G; c.fillRect(-5, -44, 10, 34); c.fillStyle = G2; c.fillRect(-2.5, -42, 5, 30); } c.restore(); }
  // twelve is marked with a tree; the seven Keepers have a small round each
  c.save(); c.translate(0, -600); c.strokeStyle = G; c.lineWidth = 13; c.lineCap = 'round'; const br = (x, y, a, l, w) => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (l > 13) for (const d of [-0.55, 0.05, 0.6]) br(X, Y, a + d, l * 0.64, w * 0.68); }; br(0, 70, 0, 52, 13); c.restore();
  for (let i = 0; i < 7; i++) { const a = (i - 3) / 7 * TAU; c.save(); c.rotate(a); c.translate(0, -440); c.strokeStyle = G; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.stroke(); c.strokeStyle = G2; c.lineWidth = 4; c.stroke(); c.fillStyle = i === 3 ? 'rgba(60,80,160,.75)' : 'rgba(120,90,80,.35)'; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = G2; c.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 46 : 132, a = i / 24 * TAU; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = '#6e4a4c'; c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.fill();
  // the oath, letter by letter round the rim
  const text = 'WE WILL KEEP IT UNTIL THE END  ·  WE WILL KEEP IT UNTIL THE END  ·  '; c.font = '600 62px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) { const a = -i / text.length * TAU + Math.PI * 0.5; c.save(); c.rotate(a); c.translate(0, -910); c.rotate(Math.PI); c.fillStyle = '#6a4650'; c.fillText(text[i], 0, 2); c.restore(); }   // (their feet point outwards: read them from outside)
  for (const f of [26, 60]) { const a0 = -(f + 2.6) / text.length * TAU + Math.PI * 0.5, a1 = -(f - 0.6) / text.length * TAU + Math.PI * 0.5; for (let k = 0; k < 16; k++) { c.strokeStyle = k % 3 ? 'rgba(30,14,40,.8)' : 'rgba(240,215,205,.5)'; c.lineWidth = 3 + R() * 6; const A = a0 + (a1 - a0) * R() * 0.3, B = a1 - (a1 - a0) * R() * 0.3, r0 = 880 + R() * 60, r1 = 880 + R() * 60; c.beginPath(); c.moveTo(Math.sin(A) * r0, -Math.cos(A) * r0); c.lineTo(Math.sin(B) * r1, -Math.cos(B) * r1); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// a hand of the clock: from the middle out to L (lying along -z)
function hand(L, w) {
  const s = new THREE.Shape(); s.moveTo(-w * 0.5, 3.4); s.lineTo(-w * 0.32, -L * 0.62); s.quadraticCurveTo(-w * 1.5, -L * 0.78, 0, -L); s.quadraticCurveTo(w * 1.5, -L * 0.78, w * 0.32, -L * 0.62); s.lineTo(w * 0.5, 3.4); s.quadraticCurveTo(0, 5, -w * 0.5, 3.4);
  const hole = new THREE.Path(); hole.absellipse(0, -L * 0.795, w * 0.42, L * 0.075, 0, TAU, false); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.08, bevelSegments: 2, curveSegments: 14 }); g.rotateX(Math.PI / 2); g.translate(0, 0.27, 0); return g;
}

function seat(R, broken) {
  const p = [], A = '#b79c9c', B = '#8b7078', put = (w, h, d, x, y, z, rx = 0, rz = 0) => p.push(paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, 0, rz), A, B, 1.1, x + y + 3));
  put(3.4, 0.5, 2.9, 0, 0.25, 0); put(2.7, 0.9, 2.1, 0, 0.95, 0.1); put(0.5, 1.9, 2.1, -1.35, 1.45, 0.1); put(0.5, 1.9, 2.1, 1.35, 1.45, 0.1);
  if (broken) { put(3.2, 2.6, 0.55, 0, 2.7, -1.05, -0.06); put(1.4, 1.5, 0.5, -0.9, 0.7, 2.3, 1.35, 0.3); put(1.1, 1.0, 0.5, 1.3, 0.62, 2.7, 1.5, -0.5); }
  else { put(3.2, 5.0, 0.55, 0, 3.9, -1.05, -0.06); const h = new THREE.CylinderGeometry(1.6, 1.6, 0.55, 24, 1, false, Math.PI / 2, Math.PI); h.rotateX(Math.PI / 2); p.push(paint(place(h, 0, 6.38, -1.2, -0.06), A, B, 1.1, 4)); }
  return p;
}

export function buildCourt(scene, cols, T) {
  const C = T.COURT, G = new THREE.Group(); G.position.set(C.x, 0, C.z); scene.add(G); const st = [], R = rng(5);
  for (let i = 0; i < C.steps; i++) {
    const r = C.r + (C.steps - 1 - i) * 2.6, top = C.y + C.step * (i + 1), g = new THREE.CylinderGeometry(r, r + 0.12, C.step + (i ? 0.02 : 1.2), 96, 1, true); g.translate(0, top - (C.step + (i ? 0.02 : 1.2)) / 2, 0); st.push(paint(g, '#c7a9a4', '#9d7f86', 0.5, i));
    if (i < C.steps - 1) { const t = new THREE.RingGeometry(r - 2.8, r, 96, 1); t.rotateX(-Math.PI / 2); t.translate(0, top, 0); st.push(paint(t, '#c9aea8', '#a98c90', 0.4, i + 5)); }
    cols.cyl(C.x, C.z, r, top - C.step - 1, top - 0.2, { shelf: true, court: true });   // (a little lower than the step, or Sprig would bump into it instead of walking up)
  }
  const steps = new THREE.Mesh(merge(st), worldMat({ vc: true, wrap: 0.5, bounce: 0.25 })); steps.receiveShadow = true; G.add(steps);
  const dg = new THREE.CircleGeometry(C.r, 96); dg.rotateX(-Math.PI / 2); dg.translate(0, T.COURT_Y, 0);
  const floor = new THREE.Mesh(dg, worldMat({ map: face(), wrap: 0.6, bounce: 0.3 })); floor.receiveShadow = true; G.add(floor);
  // the hands (long, short) and the boss in the middle
  const gold = worldMat({ color: '#c07a22', wrap: 0.4, rim: 0.5, bounce: 0.14 }), hands = [hand(29, 1.5), hand(20, 1.9)].map((g, i) => { const m = new THREE.Mesh(g, gold); m.position.y = T.COURT_Y + i * 0.03; m.castShadow = m.receiveShadow = true; G.add(m); return m; });
  const hub = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 12, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, T.COURT_Y + 0.05, 0), gold); hub.castShadow = true; G.add(hub);
  // seven seats round the edge: the way in is in the south, the Tree in the north
  const sg = [], seats = []; for (let i = 0; i < 7; i++) {
    const a = [-2.05, -1.42, -0.79, 0, 0.79, 1.42, 2.05][i], x = Math.sin(a) * (C.r + 1.4), z = -Math.cos(a) * (C.r + 1.4), yaw = Math.atan2(-x, -z), y = C.y + C.step * 2, big = i === 3;
    for (const g of seat(R, false)) { if (big) g.scale(1.35, 1.35, 1.35); g.rotateY(yaw); g.translate(x, y, z); sg.push(g); } cols.cyl(C.x + x * 1.02, C.z + z * 1.02, big ? 2.4 : 1.8, y - 1, y + (big ? 9.5 : 7), { noStand: true }); seats.push({ name: NAMES7[i], x: C.x + x, z: C.z + z, y, yaw, a });
  }
  const chairs = new THREE.Mesh(merge(sg), worldMat({ vc: true, wrap: 0.5, rim: 0.6, bounce: 0.3 })); chairs.castShadow = chairs.receiveShadow = true; G.add(chairs);
  const S = { group: G, floor, hands, seats, x: C.x, z: C.z, y: T.COURT_Y, r: C.r,
    // turn the hands (in hours, 0..12)
    time(h) { hands[1].rotation.y = -h / 12 * TAU; hands[0].rotation.y = -(h % 1) * TAU; } };
  S.time(12 - 1 / 60); return S;
}
