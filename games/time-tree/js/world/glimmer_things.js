// The smaller things of Old Glimmer that its story needs: the board with the population on it, the boat of somebody who had
// told everybody so, the seven marks that begin to shine while one reads what Old Tolly wrote, the round of light under the
// bell, and the glow of the village's lanes that one sees on the lake at night. (The village: old_glimmer.js.)
import { THREE, U, GLSL_COMMON, worldMat, glowMat, tint, merge, place, lerp, TAU } from '../core/engine.js';
import { Kit } from './rest_props.js';
import { LAKE_Y } from './forest_terrain.js';
import { LG, BELL, GLIM, bedAt, board, inFront } from './old_glimmer.js';

const V = THREE.Vector3, PI = Math.PI, WOOD = '#a8845f', WOOD2 = '#8a6c50';
export function addThings(out) {
  const { stand, low, cols } = out.kit, { root } = out, C = LG.CHAPEL, SQ = LG.SQ;
  // ---------- how many live here ----------
  {
    const P = { x: SQ.x - 7.6, z: SQ.z - 3.4, ry: -PI / 2 - 0.2 }, y = low(P.x, P.z, 1.2), K = new Kit(161); for (const s of [-1, 1]) K.cyl(0.08, 0.1, 2.5, 7, WOOD2, s * 0.86, 1.1, 0, 0, 0, s * 0.02); K.box(2.1, 1.5, 0.08, WOOD, 0, 1.62, 0).box(2.3, 0.12, 0.2, WOOD2, 0, 2.42, 0); K.wall(0, 0, 1.05, 0.14, 2.4, 0, { noStand: true }); stand(K, P, y);
    const c = document.createElement('canvas'); c.width = 384; c.height = 272; const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.4), worldMat({ map: x, wrap: 0.6 })), q = inFront(P, 0, 0.055); m.position.set(q.x, y + 1.62, q.z); m.rotation.y = P.ry; root.add(m);
    out.population = (four) => {
      const g = c.getContext('2d'); g.fillStyle = '#cbb288'; g.fillRect(0, 0, 384, 272); g.strokeStyle = 'rgba(70,46,26,.22)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 16 + i * 31); g.bezierCurveTo(120, 22 + i * 31, 250, 8 + i * 31, 384, 18 + i * 31); g.stroke(); }
      g.textAlign = 'center'; g.fillStyle = '#4a3220'; g.font = '700 37px Georgia, serif'; g.fillText('OLD GLIMMER', 192, 54); g.font = '600 21px Georgia, serif'; g.fillText('P O P U L A T I O N', 192, 88);
      const num = (t, X, Y, s, col, old) => { g.fillStyle = col; g.font = `700 ${s}px Georgia, serif`; g.fillText(t, X, Y); if (old) { const w = g.measureText(t).width; g.strokeStyle = '#a8402c'; g.lineWidth = 5; g.beginPath(); g.moveTo(X - w * 0.62, Y - s * 0.2); g.lineTo(X + w * 0.62, Y - s * 0.46); g.stroke(); } };
      num('212', 84, 168, 58, 'rgba(74,50,32,.8)', true); num('1', 176, 168, 58, 'rgba(74,50,32,.8)', true); num('2', four ? 238 : 270, 172, four ? 58 : 84, '#4a3220', four); if (four) num('4', 314, 184, 98, '#2f6a4a', false);
      g.fillStyle = 'rgba(74,50,32,.75)'; g.font = 'italic 600 19px Georgia, serif'; g.fillText(four ? 'kindly do not feed the clerk' : 'please wipe your feet', 192, 244); x.needsUpdate = true;
    };
    out.population(false); out.boardAt = new V(P.x, y + 1.6, P.z);
  }
  // ---------- the boat: it lies on its side in the sand, and its name is still quite easy to read ----------
  {
    const P = LG.BOAT, y = low(P.x, P.z, 1.6), G = new THREE.Group(); G.position.set(P.x, y - 0.1, P.z); G.rotation.set(0.05, P.ry, 0.34, 'YXZ'); root.add(G);
    const L = 5.4, N = 16, M = 12, pos = [], idx = [], cc = [], c = new THREE.Color(); const half = (u) => 1.02 * Math.pow(Math.min(1, (1.02 - u) * 2.3), 0.62) * lerp(0.8, 1, Math.min(1, u * 3)), keel = (u) => 0.62 * Math.pow(Math.max(0, (u - 0.62) / 0.38), 2), rail = (u) => 0.95 + 0.3 * u * u;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N, a = (j / M * 2 - 1) * PI / 2, k = keel(u); pos.push(half(u) * Math.sin(a), k + (rail(u) - k) * Math.pow(1 - Math.cos(a), 0.8), (u - 0.5) * L); c.set(j % 2 ? '#7d9a8c' : '#6a8a80').multiplyScalar(j < 2 || j > M - 2 ? 0.7 : 1); if (j === 1 || j === M - 1) c.set('#d8a052'); cc.push(c.r, c.g, c.b); if (i < N && j < M) { const q = i * (M + 1) + j; if (!(i > 8 && i < 11 && j > 7 && j < 10)) idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(idx); g.computeVertexNormals(); const h = new THREE.Mesh(g, worldMat({ vc: true, double: true, wrap: 0.5 })); h.castShadow = h.receiveShadow = true; G.add(h);
    const K = new Kit(171), Z = -L / 2; K.box(1.62, 0.98, 0.09, '#7d9a8c', 0, 0.52, Z).box(1.75, 0.08, 0.36, WOOD, 0, 0.74, -1.35).box(1.95, 0.08, 0.36, WOOD, 0, 0.78, 0.35).cyl(0.07, 0.09, 1.5, 7, WOOD2, 0.1, 1.05, 0.9, -0.2, 0, 0.1).cyl(0.035, 0.035, 2.6, 6, WOOD, 0.62, 1.0, -0.2, 1.42, 0.2, 0).box(0.2, 0.5, 0.04, WOOD, 0.88, 1.2, 1.05, 1.42, 0.2, 0);
    for (let k = 0; k < 5; k++) K.ball(0.13, ['#e0705a', '#f0d9a8'][k % 2], -0.95 - k * 0.1, 1.2 + k * 0.34 + (k % 2) * 0.1, 0.4 + k * 0.28); K.limb([[-0.9, 0.95, 0.2], [-1.05, 1.5, 0.7], [-1.35, 2.7, 1.6]], 0.02, 0.02, '#cbb98a', 4, 8); G.add(K.done().group);
    const n = board('TOLD YOU SO', { w: 1.36, h: 0.36, bg: '#86a596', ink: '#fff0c8' }); n.position.set(0, 0.62, Z - 0.05); n.rotation.y = PI; G.add(n);
    const B = new Kit(173), T = out.tackle = new THREE.Group(); B.box(0.56, 0.26, 0.34, '#3f7a5a', 0, 0.14, 0).box(0.58, 0.07, 0.36, '#4f9068', 0, 0.29, 0).box(0.1, 0.08, 0.04, '#e8b858', 0, 0.24, 0.19).box(0.24, 0.04, 0.05, '#e8b858', 0, 0.35, 0); for (const s of [-1, 1]) B.box(0.05, 0.3, 0.38, '#e8b858', s * 0.24, 0.16, 0); T.add(B.done().group); T.position.set(-0.1, 0.8, -1.35); T.rotation.y = 0.4; G.add(T); G.updateMatrixWorld(true);
    out.tackleAt = T.getWorldPosition(new V()); const s = Math.sin(P.ry), q = Math.cos(P.ry); for (const o of [-1.7, 0, 1.6]) cols.cyl(P.x + s * o, P.z + q * o, 1.0, y - 0.4, y + 1.0, { noStand: true });
  }
  // ---------- the seven marks: they shine one after another ----------
  {
    const y = out.spots.chapel.y, M = out.marks = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, i === 6 ? 0.64 : 0.52, 0.05), glowMat('#d8ffa0', { k: 1.6 })); m.position.set(C.x - 1.2 + i * 0.4, y + 1.62, C.z - 6.7 + 0.345); m.visible = false; root.add(m); M.push(m); }
    // where one has to stand: light falls from the bell onto the worn step
    const ring = tint(new THREE.RingGeometry(1.5, 1.66, 40).rotateX(-PI / 2), '#ffe9a0'), dash = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dash.push(tint(place(new THREE.CircleGeometry(0.09, 8).rotateX(-PI / 2), Math.cos(a) * 1.95, 0, Math.sin(a) * 1.95), '#ffe9a0')); }
    const H = out.here = new THREE.Mesh(merge([ring, ...dash]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); H.position.set(C.x, y + 0.36, C.z); H.visible = false; H.renderOrder = 5; root.add(H);
    const cone = out.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.7, 6.6, 28, 1, true).translate(0, 3.3, 0), new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { uK: { value: 0 } }), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vWP; void main(){ vY = position.y / 6.6; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uK; varying float vY; varying vec3 vN; varying vec3 vWP;\n${GLSL_COMMON}\nvoid main(){ float f = abs(dot(normalize(vN), normalize(cameraPosition - vWP))); gl_FragColor = vec4(vec3(1., 0.86, 0.5) * f * f * (0.1 + 0.16 * vY) * (0.85 + 0.15 * sin(uTime * 1.7 + vY * 9.)) * uK, 1.); }` }));
    cone.position.copy(H.position); cone.visible = false; cone.renderOrder = 5; root.add(cone);
  }
  // ---------- seen from the shore at night: light under the water, in the shape of a village ----------
  {
    const L = []; out.lamps.forEach(([x, z, a], i) => L.push([x + Math.sin(a) * 0.72, z + Math.cos(a) * 0.72, 7.5, '#ffb054', i % 4 === 1 ? 1 : 0])); L.push([C.x, C.z, 19, '#bfe8d0', 0.7]); const near = new Map(); for (const [x, , z] of out.heads) { const k = Math.round(x / 11) + ',' + Math.round(z / 11), q = near.get(k) || near.set(k, [0, 0, 0]).get(k); q[0] += x; q[1] += z; q[2]++; } for (const [x, z, n] of near.values()) L.push([x / n, z / n, 6 + n, '#4fe0a0', 0]);
    const P = [], Q = [], K = [], I = [], c = new THREE.Color(); L.forEach(([x, z, r, col, early], n) => { c.set(col); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * r, 0, z + b * r); Q.push(a, b, r, early); K.push(c.r, c.g, c.b); } const i = n * 4; I.push(i, i + 2, i + 1, i, i + 3, i + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
    const m = out.shine = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, BELL), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 aQ; attribute vec3 color; varying vec4 vQ; varying vec3 vC; varying vec3 vWP; void main(){ vQ = aQ; vC = color; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec4 vQ; varying vec3 vC; varying vec3 vWP;\n${GLSL_COMMON}\n${GLIM}\nvoid main(){ vec2 p = vWP.xz, w = vec2(sin(p.y * 1.1 + uTime * 1.3) + sin(p.x * 0.7 - uTime * 0.9), cos(p.x * 1.2 + uTime * 1.1) + sin(p.y * 0.6 + uTime * 0.8)) * 0.55 + (vec2(tt_noise(p * 0.9 + uTime * 0.25), tt_noise(p * 0.9 + 9. - uTime * 0.2)) - 0.5) * 2.2; float r = length(vQ.xy + w / vQ.z), k = max(0., 1. - r); k *= k;
        vec3 v = normalize(cameraPosition - vWP); float on = max(lk_on(p), vQ.w * 0.3), up = 0.16 + 0.84 * smoothstep(0.03, 0.4, v.y); vec3 c = vC * (k * 1.05 * on * uNight * up + lk_rim(p) * k * 0.9); gl_FragColor = vec4(c * exp(-length(cameraPosition - vWP) * 0.0011), 1.); }` }));
    m.position.y = LAKE_Y + 0.1; m.renderOrder = 3; m.visible = false; out.shineRoot = m;
  }
  // ---------- what one can read (saddle: from Burdock's back too; the others are inside, where a hill does not fit) ----------
  const S = out.spots, P = (h, x, y, z) => { const q = inFront(S[h], x, z); return new V(q.x, S[h].y + y, q.z); }; const W = (id) => LG.HOUSES.find(h => h.id === id);
  out.reads = [
    { id: 'sign_board', words: 'the *board*', at: out.boardAt, r: 3.4, saddle: 6.2 }, { id: 'sign_well', words: 'the *sign on the well*', at: new V(SQ.x, bedAt(SQ.x, SQ.z) + 1.6, SQ.z), r: 3, saddle: 5.6 },
    { id: 'sign_bread', words: 'the *baker\'s stone*', at: P('bakery', -W('bakery').w / 2 + 1.9, 1.4, -W('bakery').d / 2 + 2), r: 3 }, { id: 'sign_school', words: 'the *little hooks*', at: P('school', 0, 1.5, -W('school').d / 2 + 0.6), r: 2.8 }, { id: 'sign_inn', words: 'the *slate* behind the bar', at: P('inn', -W('inn').w / 2 + 2.4, 1.4, -W('inn').d / 2 + 0.8), r: 2.6 }
  ];
  // (a chest behind the bar, and one in the lee of the isle)
  const I = W('inn'), q = inFront(I, I.w / 2 - 3.1, -I.d / 2 + 0.95); out.chests = { inn: { x: q.x, y: S.inn.y + 0.1, z: q.z, face: I.ry } };
  return out;
}
