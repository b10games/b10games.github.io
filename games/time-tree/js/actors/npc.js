// The beanfolk of Mossbrook. Every villager has a look (colours, a hat, a beard, an apron, a tool in the
// hand), a home and a day: where they are at each hour and what they do there (hammering at the anvil,
// selling at the market, fishing off the jetty, hoeing the field, sweeping the inn's step, children
// playing tag round the well). They walk there along the streets, turn to look at Sprig when Sprig comes
// close, now and then say something (a little bubble over the head) and can be talked to with E.
import { BrowRibbon } from './ribbonwear.js';
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, tint, merge, clamp, lerp, damp, dampAngle, wrapAngle, TAU } from '../core/engine.js';
import { BeanRig, leafGeo } from './bean.js';
import { rng } from '../core/noise.js';
import { CITY_HATS, CITY_TOOLS } from './city_gear.js';
import { GridNav } from './gridnav.js';

const V3 = THREE.Vector3;
const M = (c, o = {}) => worldMat(Object.assign({ color: c, wrap: 0.55, rim: 0.9 }, o));

// ---------- clothes and tools ----------
function hat(kind, c = {}) {
  if (CITY_HATS[kind]) return CITY_HATS[kind](c || {});
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (s) m.scale.set(...s); m.castShadow = true; g.add(m); return m; };
  if (kind === 'leafhat') {          // Rowan: a wide, flat brim of leaves above the eyes, a little round cap, a curled stalk
    const m = M(c.a || '#5fae46', { double: true, leaf: true }), m2 = M(c.b || '#86cc5a', { double: true, leaf: true });
    const leaf = (len, wid, tilt, ang, curl) => { const q = leafGeo(len, wid, 0.28, curl); q.rotateX(tilt); q.rotateY(ang); return q; };
    for (let i = 0; i < 8; i++) add(leaf(0.46, 0.24, 1.66, i / 8 * TAU, 0.1), m, 0, 0.02, 0);
    for (let i = 0; i < 6; i++) add(leaf(0.3, 0.17, 1.2, (i + 0.5) / 6 * TAU, 0.08), m2, 0, 0.07, 0);
    add(new THREE.SphereGeometry(0.2, 16, 8, 0, TAU, 0, Math.PI / 2), M(c.d || '#4f9a3a'), 0, 0.04, 0, 0, 0, 0, [1, 0.7, 1]);
    add(tubeGeo([[0, 0.14, 0, 0.032], [0.02, 0.25, 0, 0.028], [0.09, 0.33, 0, 0.023], [0.16, 0.3, 0, 0.019], [0.15, 0.24, 0, 0.015]], 6), M('#6a5032'));
    add(new THREE.SphereGeometry(0.05, 8, 6), M('#ffd23a'), 0.15, 0.23, 0.02);
  } else if (kind === 'foxhood') {   // Juni: a hood with fox ears
    const m = M(c.a || '#f08a3a');
    add(new THREE.SphereGeometry(0.4, 20, 12, 0, TAU, 0, Math.PI * 0.55), m, 0, -0.14, -0.04, 0, 0, 0, [1.06, 0.95, 1.05]);
    for (const s of [-1, 1]) { add(new THREE.ConeGeometry(0.11, 0.3, 4), m, s * 0.2, 0.22, -0.02, 0, Math.PI / 4, s * -0.35); add(new THREE.ConeGeometry(0.06, 0.18, 4), M('#fff0e0'), s * 0.19, 0.2, 0.03, 0, Math.PI / 4, s * -0.35); }
  } else if (kind === 'sunhat') {    // Marigold: a straw sun hat with flowers
    const m = M(c.a || '#f2cf7a');
    add(new THREE.CylinderGeometry(0.62, 0.66, 0.04, 24), m, 0, -0.02, 0);
    add(new THREE.SphereGeometry(0.3, 18, 10, 0, TAU, 0, Math.PI / 2), m, 0, -0.02, 0, 0, 0, 0, [1, 0.8, 1]);
    add(new THREE.TorusGeometry(0.3, 0.035, 6, 20), M(c.b || '#e8473f'), 0, 0.03, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.06, 8, 6), M(['#ffffff', '#ff6b8a', '#ffd23a', '#c86bff'][i]), Math.cos(i * 0.5 + 0.3) * 0.31, 0.06, Math.sin(i * 0.5 + 0.3) * 0.31);
  } else if (kind === 'bucket') {    // Fennick: a floppy fisher's hat with a fly hooked on it
    const m = M(c.a || '#7a8a6a');
    add(new THREE.CylinderGeometry(0.26, 0.31, 0.24, 18), m, 0, 0.08, 0);
    add(new THREE.CylinderGeometry(0.46, 0.5, 0.05, 20), m, 0, -0.03, 0, 0.08, 0, 0);
    add(new THREE.SphereGeometry(0.04, 6, 5), M('#e8473f'), 0.22, 0.12, 0.12);
  } else if (kind === 'straw') {     // Thistle: a farmer's straw hat
    const m = M(c.a || '#e6c46a');
    add(new THREE.CylinderGeometry(0.56, 0.58, 0.035, 22), m, 0, -0.02, 0);
    add(new THREE.CylinderGeometry(0.22, 0.27, 0.26, 16), m, 0, 0.12, 0);
    add(new THREE.CylinderGeometry(0.275, 0.275, 0.07, 16), M(c.b || '#7a5ad8'), 0, 0.03, 0);
  } else if (kind === 'bandana') {   // Bramble: a bandana knotted at the back
    const m = M(c.a || '#c0503a');
    add(new THREE.SphereGeometry(0.4, 18, 10, 0, TAU, 0, Math.PI * 0.32), m, 0, -0.3, 0, -0.12, 0, 0, [1.04, 1, 1.04]);
    for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.06, 0.2, 5), m, s * 0.06, -0.02, -0.38, 1.9, 0, s * 0.5);
  } else if (kind === 'cap') {       // Oswin the miller: a flat cap, dusted with flour
    const m = M(c.a || '#c8c0b0');
    add(new THREE.SphereGeometry(0.32, 16, 8, 0, TAU, 0, Math.PI / 2), m, 0, -0.05, 0, -0.1, 0, 0, [1, 0.5, 1.05]);
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 12, 1, false, -Math.PI / 2, Math.PI), m, 0, -0.04, 0.28);
  } else if (kind === 'bonnet') {    // Hazel at the inn: a bonnet with a ribbon
    const m = M(c.a || '#fff4e0');
    add(new THREE.SphereGeometry(0.36, 16, 10, 0, TAU, 0, Math.PI * 0.5), m, 0, -0.12, -0.06, -0.35, 0, 0, [1.05, 1, 1]);
    add(new THREE.TorusGeometry(0.33, 0.03, 6, 18), M(c.b || '#ff8aa8'), 0, -0.08, 0.02, 1.2);
  } else if (kind === 'flowers') {   // a crown of little flowers
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(new THREE.SphereGeometry(0.055, 7, 5), M(['#ff6b8a', '#ffd23a', '#ffffff', '#8fd0ff'][i % 4]), Math.cos(a) * 0.27, -0.06, Math.sin(a) * 0.27); }
  } else if (kind === 'feather') {  // the sky folk: a round cap with a long feather swept back
    const m = M(c.a || '#4fa8e8');
    add(new THREE.SphereGeometry(0.33, 16, 8, 0, TAU, 0, Math.PI / 2), m, 0, -0.1, 0, 0, 0, 0, [1.03, 0.75, 1.03]);
    add(new THREE.TorusGeometry(0.31, 0.03, 6, 20), M(c.b || '#ffffff'), 0, -0.07, 0, Math.PI / 2);
    add(tubeGeo([[0.18, 0.02, -0.05, 0.05], [0.3, 0.22, -0.22, 0.06], [0.38, 0.38, -0.45, 0.04], [0.36, 0.48, -0.62, 0.01]], 6), M(c.f || '#ffd23a'));
  } else if (kind === 'goggles') {  // a kite-flyer's goggles pushed up on the forehead
    add(new THREE.TorusGeometry(0.36, 0.035, 6, 24), M(c.a || '#7a5638'), 0, -0.16, 0, Math.PI / 2 - 0.25);
    for (const s of [-1, 1]) { add(new THREE.TorusGeometry(0.085, 0.028, 6, 14), M('#c89a3a'), s * 0.13, -0.08, 0.31, -0.25); add(new THREE.CircleGeometry(0.08, 14), glowMat(c.b || '#8fe8ff', { k: 1.1 }), s * 0.13, -0.08, 0.322, -0.25); }
  } else if (kind === 'hood') {     // a soft pointed wind-hood
    const m = M(c.a || '#8fc8f0', { double: true });
    add(new THREE.SphereGeometry(0.41, 20, 12, 0, TAU, 0, Math.PI * 0.55), m, 0, -0.16, -0.04, 0, 0, 0, [1.06, 0.95, 1.05]);
    add(tubeGeo([[0, 0.16, -0.12, 0.2], [0, 0.32, -0.28, 0.12], [0.02, 0.4, -0.5, 0.05], [0.06, 0.34, -0.66, 0.01]], 8), m);
    add(new THREE.TorusGeometry(0.36, 0.03, 6, 22), M(c.b || '#ffd23a'), 0, -0.12, 0.02, 1.25);
  } else if (kind === 'sprigcrown') {   // a crown of little living twigs, green leaves on every tip
    const w = M('#8a6a44'), lf = M(c.a || '#7fd45a', { double: true, leaf: true });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU, x = Math.cos(a) * 0.27, z = Math.sin(a) * 0.24, h = 0.16 + (i % 2) * 0.08;
      add(tubeGeo([[x, -0.08, z, 0.025], [x * 1.05, -0.08 + h * 0.6, z * 1.05, 0.02], [x * 1.12, -0.08 + h, z * 1.12, 0.012]], 5), w);
      const q = leafGeo(0.1, 0.05); q.rotateX(-0.5); q.rotateY(-a + Math.PI / 2); add(q, lf, x * 1.14, -0.06 + h, z * 1.14);
    }
    add(new THREE.TorusGeometry(0.27, 0.025, 6, 20), w, 0, -0.08, 0, Math.PI / 2, 0, 0, [1, 0.9, 1]);
  } else if (kind === 'circlet') {  // a thin gold band with a sky crystal at the front
    add(new THREE.TorusGeometry(0.33, 0.022, 6, 24), M('#ffcf5a', { emissive: '#ffb030', ei: 0.3 }), 0, -0.1, 0, Math.PI / 2 - 0.12);
    add(new THREE.OctahedronGeometry(0.06, 0), glowMat(c.a || '#8ff6ff', { k: 2.2 }), 0, -0.04, 0.33, 0, 0, 0, [1, 1.5, 1]);
  } else if (kind === 'beanie') {
    const m = M(c.a || '#4f8ad8');
    add(new THREE.SphereGeometry(0.34, 16, 10, 0, TAU, 0, Math.PI / 2), m, 0, -0.12, 0, 0, 0, 0, [1.04, 0.9, 1.04]);
    add(new THREE.SphereGeometry(0.08, 8, 6), M(c.b || '#ffffff'), 0, 0.2, 0);
  }
  return g;
}
function tool(kind, L = {}) {
  if (CITY_TOOLS[kind]) return CITY_TOOLS[kind](L);
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const wood = M('#8a5a34'), dark = M('#4a4a52');
  if (kind === 'staff') {            // Rowan's staff: a crooked branch with a glowing seed in the crook
    add(tubeGeo([[0, -0.75, 0, 0.035], [0.02, 0.2, 0, 0.03], [-0.02, 0.85, 0, 0.028], [0.08, 1.0, 0, 0.024], [0.14, 0.92, 0, 0.02]], 6), wood);
    add(new THREE.SphereGeometry(0.06, 10, 8), glowMat('#9dff7a', { k: 2.2 }), 0.06, 0.93, 0);
    add(leafGeo(0.14, 0.05), M('#5fc04a', { double: true, leaf: true }), 0.02, 0.8, 0, 0, 0, -0.9);
  } else if (kind === 'hammer') {
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), wood, 0, 0.12, 0);
    add(new THREE.BoxGeometry(0.22, 0.11, 0.11), dark, 0, 0.4, 0);
  } else if (kind === 'rod') {       // a fishing rod with a line (the line and bobber are drawn by the villager)
    add(new THREE.CylinderGeometry(0.012, 0.025, 2.2, 6), wood, 0, 0.95, 0);
    add(new THREE.TorusGeometry(0.05, 0.015, 5, 10), dark, 0, 0.1, 0.04, 0, Math.PI / 2);
  } else if (kind === 'hoe') {
    add(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), wood, 0, 0.3, 0);
    add(new THREE.BoxGeometry(0.2, 0.04, 0.16), dark, 0, 1.05, 0.08, 0.4);
  } else if (kind === 'broom') {
    add(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 6), wood, 0, 0.2, 0);
    add(new THREE.ConeGeometry(0.16, 0.42, 10), M('#d9a24e'), 0, -0.55, 0, Math.PI);
  } else if (kind === 'basket') {
    add(new THREE.CylinderGeometry(0.2, 0.15, 0.18, 12, 1, true), M('#c89a5a', { double: true }), 0, -0.2, 0.08);
    add(new THREE.TorusGeometry(0.17, 0.015, 5, 14, Math.PI), M('#a8763e'), 0, -0.12, 0.08);
    for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.06, 7, 5), M(['#e8402a', '#ffd23a', '#7bd44a', '#ff8a2a'][i]), Math.cos(i * 1.6) * 0.08, -0.12, 0.08 + Math.sin(i * 1.6) * 0.08);
  } else if (kind === 'sack') {
    add(new THREE.SphereGeometry(0.24, 10, 8), M('#e8dcc0'), 0, 0.05, 0.1, 0, 0, 0).scale.set(1, 1.2, 0.8);
  } else if (kind === 'book') {
    add(new THREE.BoxGeometry(0.22, 0.04, 0.3), M('#6a3a6a'), 0, 0, 0.05);
  } else if (kind === 'kite') {      // a kite-flyer's spool: a wooden handle and a reel of bright string
    add(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6), wood, 0, 0.05, 0);
    add(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12), M('#ffd23a'), 0, 0.22, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 12), wood, s * 0.045, 0.22, 0, 0, 0, Math.PI / 2);
  } else if (kind === 'lyre') {      // a small lyre of pale wood
    for (const s of [-1, 1]) add(tubeGeo([[s * 0.05, 0, 0.06, 0.02], [s * 0.13, 0.12, 0.06, 0.018], [s * 0.1, 0.26, 0.06, 0.015], [s * 0.14, 0.32, 0.06, 0.012]], 5), M('#f2e6c8'));
    add(new THREE.BoxGeometry(0.26, 0.025, 0.025), M('#f2e6c8'), 0, 0.27, 0.06);
    for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 3), glowMat('#c8fbff', { k: 1.4 }), -0.045 + i * 0.03, 0.14, 0.06);
  } else if (kind === 'net') {       // a butterfly net (the children)
    add(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 5), wood, 0, 0.35, 0);
    add(new THREE.TorusGeometry(0.13, 0.012, 5, 14), wood, 0, 0.9, 0, Math.PI / 2);
    add(new THREE.ConeGeometry(0.13, 0.22, 10, 1, true), M('#ffffff', { double: true, opacity: 0.6 }), 0, 0.79, 0, Math.PI);
  }
  return g;
}

export { hat as hatOf, tool as toolOf };
// a kite: a diamond of cloth on two spars, with a tail of little bows
export function flyingKite(c1, c2) {
  const g = new THREE.Group(), tri = (pts, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); q.computeVertexNormals(); const m = new THREE.Mesh(q, M(c, { double: true })); g.add(m); return m; };
  tri([0, 0.9, 0, -0.65, 0.15, 0, 0, 0.15, 0.04, 0, 0.9, 0, 0, 0.15, 0.04, 0.65, 0.15, 0], c1);
  tri([-0.65, 0.15, 0, 0, -1.0, 0, 0, 0.15, 0.04, 0, 0.15, 0.04, 0, -1.0, 0, 0.65, 0.15, 0], c2);
  const spar = M('#7a5638'); for (const [w, h, y] of [[0.03, 1.9, -0.05], [1.3, 0.03, 0.15]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), spar); m.position.set(0, y, 0.03); g.add(m); }
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 3), M(i % 2 ? c1 : c2)); b.rotation.z = Math.PI / 2; b.position.set(Math.sin(i * 1.3) * 0.12, -1.2 - i * 0.38, 0); g.add(b); }
  g.scale.setScalar(1.3); return g;
}

// ---------- the people of Mossbrook ----------
// day: [hour, place, what they do there]; places are spots of the village (or 'home' = their own door,
// 'in' = inside their house, 'square' = somewhere on the square, 'errand' = wherever they need to go)
// post: where they wait, day and night, while a quest sends Sprig to them (if it is not where they work by day)
export const CAST = [
  { id: 'rowan', name: 'Elder Rowan', title: 'Keeper of the Heartling', home: 'rowanDoor', speed: 1.05,
    look: { body: '#a9bf8e', belly: '#eef2dc', leaf: '#8fcf6a', boots: '#5a4636', scale: 1.04, noScarf: true, hat: 'leafhat', beard: '#f4f1e8', tool: 'staff' },
    day: [[0, 'rowanDoor', 'look'], [6, 'rowanDoor', 'staff'], [11, 'well', 'look'], [15, 'rowanDoor', 'staff'], [22, 'rowanDoor', 'look']], post: ['rowanDoor', 'staff'] },
  { id: 'juni', name: 'Juni', title: 'Scout of the Old Roads', home: 'house:N34+', speed: 1.9,
    look: { body: '#f6c08a', belly: '#fff3df', leaf: '#5fc04a', scarf: '#2fb5a8', boots: '#5a3a2a', scale: 0.92, hat: 'foxhood', hatC: { a: '#f08a3a' } },
    day: [[0, 'inn2', 'chat'], [1, 'gateN', 'scout'], [12, 'square', 'chat'], [14, 'gateN', 'scout'], [20, 'inn2', 'chat']], post: ['gateN', 'scout'],
    where: g => g.quests && g.quests.on('sprout', 'juni') ? ['gateW', 'scout'] : null },
  { id: 'bramble', name: 'Bramble', title: 'Smith', home: 'house:W66+', speed: 1.3,
    look: { body: '#c7865a', belly: '#f2d6b8', leaf: '#4f9a3a', boots: '#3a2a1a', scale: 1.22, noScarf: true, hat: 'bandana', apron: '#6a4630', tool: 'hammer', brows: true },
    day: [[0, 'anvil', 'idle'], [7, 'anvil', 'hammer'], [12, 'inn0', 'chat'], [13, 'anvil', 'hammer'], [19, 'inn0', 'chat'], [22, 'anvil', 'idle']], post: ['anvil', 'idle'] },
  { id: 'marigold', name: 'Marigold', title: 'Merchant', home: 'marigold', speed: 1.4,
    look: { body: '#ffd36b', belly: '#fff6d8', leaf: '#5fc04a', scarf: '#e8473f', boots: '#8a4a2a', scale: 0.98, hat: 'sunhat', apron: '#ffffff', tool: 'basket' },
    day: [[0, 'marigold', 'idle'], [7, 'stall', 'sell'], [21, 'marigold', 'idle']] },
  { id: 'fennick', name: 'Old Fennick', title: 'Fisher', home: 'house:E50-', speed: 0.95,
    look: { body: '#8fb0c8', belly: '#e6f0f6', leaf: '#6fbf45', boots: '#3a4a5a', scale: 1.0, noScarf: true, hat: 'bucket', beard: '#dfe6ea', tool: 'rod' },
    day: [[0, 'jettyEnd', 'fish'], [17, 'inn4', 'chat'], [20, 'jettyEnd', 'fish']] },
  { id: 'thistle', name: 'Thistle', title: 'Farmer', home: 'house:S48-', speed: 1.3,
    look: { body: '#b48ad8', belly: '#efe2fb', leaf: '#7fcf5a', scarf: '#f0b02a', boots: '#5a3a2a', scale: 1.0, hat: 'straw', tool: 'hoe' },
    day: [[0, 'in'], [5, 'field', 'farm'], [12, 'square', 'chat'], [13, 'field', 'farm'], [19, 'inn1', 'chat'], [23, 'in']] },
  { id: 'hazel', name: 'Hazel', title: 'Keeper of the Sleepy Acorn', home: 'innDoor', speed: 1.3,
    look: { body: '#e8a8b8', belly: '#fff0f3', leaf: '#5fc04a', boots: '#6a3a3a', scale: 1.0, noScarf: true, hat: 'bonnet', apron: '#fff4e0', tool: 'broom' },
    day: [[0, 'innDoor', 'idle'], [7, 'innDoor', 'sweep'], [10, 'innDoor', 'idle']], post: ['innDoor', 'idle'] },
  { id: 'oswin', name: 'Oswin', title: 'Miller', home: 'millDoor', speed: 1.2,
    look: { body: '#e2d2b0', belly: '#fbf6ea', leaf: '#6fbf45', boots: '#6a5a4a', scale: 1.08, noScarf: true, hat: 'cap', apron: '#d8d0c0', tool: 'sack' },
    day: [[0, 'in'], [5, 'millDoor', 'idle'], [12, 'square', 'chat'], [13, 'millDoor', 'idle'], [20, 'square', 'chat'], [23, 'in']] },
  { id: 'pip', name: 'Pip', title: '', home: 'house:R50', speed: 3.6, kid: true,
    look: { body: '#7fd4f0', belly: '#e8f8ff', leaf: '#5fc04a', scarf: '#ffd23a', boots: '#3a5a8a', scale: 0.68, hat: 'beanie', hatC: { a: '#e8473f' }, tool: 'net' },
    day: [[0, 'in'], [7, 'square', 'play'], [20, 'in']], post: ['square', 'idle'] },
  { id: 'posy', name: 'Posy', title: '', home: 'house:R50', speed: 3.6, kid: true,
    look: { body: '#ffb0c8', belly: '#fff0f5', leaf: '#5fc04a', scarf: '#8fd0ff', boots: '#8a3a5a', scale: 0.64, hat: 'flowers' },
    day: [[0, 'in'], [7, 'square', 'play'], [20, 'in']], post: ['square', 'idle'] },
  // more neighbours going about their day
  { id: 'basil', name: 'Basil', home: 'house:W52-', look: { body: '#9bd08a', scarf: '#8a5ad8', hat: 'beanie', hatC: { a: '#6a8a3a' }, tool: 'basket' }, day: [[0, 'in'], [7, 'errand'], [22, 'in']] },
  { id: 'clover', name: 'Clover', home: 'house:N48+', look: { body: '#f0e08a', scarf: '#3f8ae8', hat: 'flowers', tool: 'book' }, day: [[0, 'in'], [8, 'errand'], [23, 'in']] },
  { id: 'tansy', name: 'Tansy', home: 'house:S34+', look: { body: '#f4a070', scarf: '#2fb5a8', noScarf: false }, day: [[0, 'in'], [6, 'errand'], [22, 'in']], post: ['shopSide', 'idle'] },
  { id: 'moss', name: 'Moss', home: 'house:E36+', look: { body: '#7fb88a', noScarf: true, hat: 'cap', hatC: { a: '#5a7a4a' }, tool: 'sack', beard: '#e8e0d0' }, day: [[0, 'square', 'chat'], [2, 'in'], [6, 'errand'], [18, 'inn3', 'chat'], [23, 'square', 'chat']] },
  { id: 'peony', name: 'Peony', home: 'house:W36+', look: { body: '#d0a0e8', scarf: '#ffd23a', hat: 'sunhat', hatC: { a: '#ffffff', b: '#c86bff' }, tool: 'basket' }, day: [[0, 'errand'], [3, 'in'], [8, 'errand']] }
];

// a house's spot is its middle: people go to its door
const doorOf = (s) => s && s.door ? { x: s.door.x, z: s.door.z, ry: s.ry } : s;

// ---------- finding the way along the streets ----------
// Mossbrook's streets as open ground to walk on: the square, the four streets, the way to every door and to every place
// where somebody works (with walls, posts and stalls left out). GridNav finds the way over it, so nobody walks into a wall.
function streets(town) {
  const { CX, CZ, along } = town.plan, V = town.village, S = town.spots, cols = town.cols, era = town.era, tmp = [], L = [];
  const foot = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return [ax + dx * t, az + dz * t]; };
  const off = (x, z, l) => { const [fx, fz] = foot(x, z, l); return Math.hypot(fx - x, fz - z); };
  for (const [st, n] of [['W', 94], ['N', 92], ['E', 66], ['S', 64]]) L.push([CX, CZ, ...along(st, n, 0), 4.2]);
  for (const w of V.ways || []) for (let i = 1; i < w.length; i++) L.push([...w[i - 1], ...w[i], 1.9]);
  const main = L.slice();
  const to = (p, w) => {    // from a door or a place to the nearest street (or straight to the square)
    let best = null, bd = 1e9; for (const l of main) { const q = foot(p.x, p.z, l), d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } }
    const dx = p.x - CX, dz = p.z - CZ, r = Math.hypot(dx, dz); if (r - 13 < bd) best = [CX + dx / r * 12, CZ + dz / r * 12];
    L.push([p.x, p.z, ...best, w]);
  };
  for (const H of V.houses) to(H.door, 1.7);
  for (const k in S) { const q = doorOf(S[k]); if (q && q.x !== undefined) to(q, 2.4); }
  const free = (x, z) => {
    if (Math.hypot(x - CX, z - CZ) > 17 && !L.some(l => off(x, z, l) < l[4])) return false;
    const near = cols.near(x, z, tmp), g = era.groundAt(x, z); let y = g;
    for (const c of near) if (!c.npc && !c.noStand && c.y1 > y && (c.y1 < g + 0.45 || c.deck || c.bridge) && cols.over(c, x, z, c.deck ? -0.3 : 0)) y = c.y1;     // a step up, a jetty, a bridge
    if (y < town.waterY + 0.25) return false;
    for (const c of near) if (!c.npc && !c.deck && !c.bridge && c.y1 > y + 0.45 && c.y0 < y + 1.6 && cols.over(c, x, z, 0.5)) return false;
    return true;
  };
  return new GridNav(free, CX, CZ, 112, 1.6);
}

// ---------- one villager ----------
export class Villager {
  constructor(town, def, i) {
    this.town = town; this.def = def; this.id = def.id; this.name = def.name; this.i = i;
    const L = def.look, R = rng(i * 77 + 5);
    this.rig = new BeanRig({ body: L.body, belly: L.belly || '#fbf3dc', leaf: L.leaf || '#5fc04a', scarf: L.scarf || '#e8473f', boots: L.boots || '#6b4429', scale: L.scale || (0.92 + R() * 0.14), noScarf: L.noScarf ?? !L.scarf });
    const rig = this.rig;
    if (L.hat) { rig.headSlot.add(hat(L.hat, L.hatC)); if (!['flowers', 'bandana', 'visor', 'headphones'].includes(L.hat)) rig.sprout.visible = false; }
    if (L.beard) { const b = new THREE.Mesh(blobGeo(0.2, i + 3, 1, 0.18, 1), M(L.beard)); b.position.set(0, 0.5, 0.3); b.scale.set(1.35, 1.25, 0.75); b.castShadow = true; rig.body.add(b); rig.mouth.visible = false; }
    if (L.brows) for (const s of [-1, 1]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.03), M(L.beard || '#4a2f1d')); br.position.set(s * 0.14, 0.9, 0.37); br.rotation.set(-0.2, s * 0.3, s * -0.15); rig.body.add(br); }
    if (L.apron) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.442, 0.47, 0.44, 18, 1, true, -0.95, 1.9), M(L.apron, { double: true })); a.position.y = 0.33; rig.body.add(a); }
    if (L.ribbon) this.brow = new BrowRibbon(rig);
    if (L.tool) { this.tool = tool(L.tool, L); rig.handSlot.add(this.tool); }
    if (L.tool === 'kite') {  // a kite of their own, flown on a long line from the spool
      this.kite = flyingKite(L.kiteC || '#ff6b5a', L.kiteC2 || '#ffd23a');
      this.kline = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]), new THREE.LineBasicMaterial({ color: '#fff8e8', transparent: true, opacity: 0.75 })); this.kline.frustumCulled = false;
    }
    if (L.tool === 'rod') {   // the fishing line and the bobber
      this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]), new THREE.LineBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: 0.7 }));
      this.line.frustumCulled = false; this.bobber = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M('#e8473f'));
    }
    this.pos = new V3(); this.yaw = 0; this.speed = 0; this.path = null; this.goal = null; this.act = 'idle'; this.inside = false; this.shown = false;
    this.t = R() * 10; this.lookAt = 0; this.barkT = 5 + R() * 20; this.chase = R() * TAU; this.errandT = 0; this.stay = 0; this.stops = 0;
    this.col = { kind: 'cyl', x: 0, z: 0, r: 0.42, R: 0.42, y0: -1e4, y1: 1e4, noCam: true, noStand: true, npc: this };
    town.cols.dyn.push(this.col);
  }
  get talkable() { return !this.inside && this.shown; }
  place(x, z, yaw = this.yaw) { this.pos.set(x, this.town.ground(x, z), z); this.yaw = yaw; this.path = null; }
  // where they wait while a quest needs them: where they work by day
  get post() { const D = this.def; if (!D.post) { const d = D.day.find(q => q[0] >= 4 && !['in', 'home', 'errand'].includes(q[1])); D.post = d ? [d[1], d[2] === 'play' ? 'idle' : d[2]] : ['home', 'idle']; } return D.post; }
  // where to go now, from the hour. instant: true = be there at once, 'quiet' = be there at once if nobody is looking
  plan(hour, instant) {
    const day = this.def.day; let cur = day[day.length - 1];
    for (const d of day) if (hour >= d[0]) cur = d;
    // (the story needs them somewhere else, or it is Lantern Night; and whoever a quest sends Sprig to waits at their post, whatever the hour)
    const over = (this.town.feast && this.town.feast(this)) || (this.def.where && this.def.where(this.town.app)) || (this.town.wanted(this.id) ? this.post : null); if (over) cur = [-1, ...over];
    const key = cur[0] + ':' + cur[1];
    if (key === this.planKey && instant !== true) return;
    this.planKey = key;
    const [, place, act] = cur, S = this.town.spots, now = instant === true;
    if (!now && !this.inside && this.act !== 'in' && (place === 'errand' ? this.nextAct === 'errand' && (this.path || this.act === 'errand') : act === 'play' && this.act === 'play')) return;     // (busy with just that already)
    let spot = null;
    if (place === 'in' || place === 'home') spot = this.town.homeOf(this);
    else if (place === 'square') { const a = this.i * 1.7 + 0.4, r = this.def.kid ? 6 : 11.6; spot = { x: this.town.plan.CX + Math.cos(a) * r, z: this.town.plan.CZ + Math.sin(a) * r, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) }; }
    else if (place === 'errand') spot = this.town.errand(this);
    else spot = doorOf(S[place]);
    if (!spot) spot = this.town.homeOf(this);
    this.goInside = place === 'in'; this.nextAct = place === 'errand' ? 'errand' : (act || 'idle');
    if (!now && !this.path && !this.inside && place !== 'errand' && Math.hypot(this.pos.x - spot.x, this.pos.z - spot.z) < 0.6) { this.goal = this.prevSpot = spot; this.arrive(); return; }
    this.goTo(spot, instant);
  }
  goTo(spot, instant, quiet = instant === 'quiet') {
    const town = this.town; this.goal = spot; this.up = 0;
    if (quiet) instant = (this.inside || !this.shown || !town.seen(this.pos.x, this.pos.z)) && !town.seen(spot.x, spot.z);
    if (instant) { this.inside = false; this.place(spot.x, spot.z, spot.ry ?? this.yaw); this.arrive(); this.prevSpot = spot; return; }     // (arrive: indoors again only if that is where they are going)
    if (this.inside) { const h = this.town.homeOf(this); this.place(h.x, h.z, h.ry); this.inside = false; }
    // some spots have a way in and out (behind a market counter): walk through that point first (the 1: nothing stops them on that bit)
    const prev = this.prevSpot, pre = []; let sx = this.pos.x, sz = this.pos.z;
    if (prev && prev.via && Math.hypot(prev.x - sx, prev.z - sz) < 2.5) { pre.push([prev.via[0], prev.via[1], 1]); [sx, sz] = prev.via; }
    const path = this.town.nav.route(sx, sz, spot.via ? spot.via[0] : spot.x, spot.via ? spot.via[1] : spot.z);
    if (spot.via) path.push([spot.x, spot.z, 1]);
    this.path = pre.concat(path); if (quiet && !town.seen(this.pos.x, this.pos.z)) this.path = this.ahead(this.path);
    this.act = 'walk'; this.bestD = 1e9; this.stuckT = 0; this.prevSpot = spot;
  }
  // (nobody is looking: start from the last place on the way that is out of sight)
  ahead(path) {
    const L = [[this.pos.x, this.pos.z], ...path]; let left = 0;
    for (let i = L.length - 1; i > 0; i--) {
      const [ax, az] = L[i], [bx, bz] = L[i - 1], d = Math.hypot(bx - ax, bz - az);
      for (let q = 1; q < d; q += 2) { const x = ax + (bx - ax) * q / d, z = az + (bz - az) * q / d; if (left + q > 10 && !this.town.seen(x, z)) { this.place(x, z, Math.atan2(ax - bx, az - bz)); return L.slice(i); } }
      left += d;
    }
    return path;
  }
  // look at something, wherever it is: turn to it, lean back when it is high up; one points, one has a hand over the eyes
  watch(G, dt) {
    const p = this.pos, q = G.p, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), up = Math.atan2(q.y - p.y - 1, d), k = this.i % 5; this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), G.quick || 5, dt);
    this.rig.look.set(clamp(wrapAngle(Math.atan2(dx, dz) - this.yaw) * -1.5, -1, 1), clamp(up * 1.4, -1, 1)); const lean = clamp(-up * 0.42, -0.36, 0.2);
    return k === 1 && !this.tool ? { h0: new V3(-0.16, 0.98 + up * 0.25, 0.46), h1: new V3(0.42, 0.42, 0.06), lean } : k === 3 && !this.tool ? { h0: new V3(-0.2, 0.94, 0.32), h1: new V3(0.4, 0.4, 0.1), lean } : { h0: new V3(-0.4, 0.42, 0.12), h1: new V3(0.4, 0.42, 0.12), lean };
  }
  arrive() {
    this.path = null; this.tries = 0; this.act = this.nextAct || 'idle'; this.actT = 0;
    if (this.goal && this.goal.ry !== undefined) this.faceYaw = this.goal.ry;
    if (this.goInside) { this.inside = true; this.act = 'in'; }
    if (this.act === 'errand') this.errandT = 6 + Math.random() * 10;
  }
  // a film tells them exactly where to be and what to do: film = { x, z, y, yaw, speed, pose, look: [x, y], mode }
  filmed(dt, F) {
    const rig = this.rig, p = this.pos; this.t += dt; p.set(F.x, F.y ?? this.town.ground(F.x, F.z), F.z); if (F.yaw !== undefined) this.yaw = F.yaw; this.inside = this.goInside = false; this.path = null; this.show(!F.hide); this.col.off = true; if (F.hide) return;
    if (F.look) rig.look.set(F.look[0], F.look[1]); rig.root.position.copy(p); rig.root.rotation.y = this.yaw; rig.update(dt, { speed: F.speed || 0, ground: F.mode !== 'air', vy: 0, mode: F.mode || 'ground', pose: F.pose || null, turn: 0 });
    if (this.brow) { const q = this.town.app && this.town.app.prog; this.brow.update(dt, !!(q && q.flags && q.flags.orinRibbon)); }
  }
  show(on) {
    if (on === this.shown) return; const rig = this.rig, town = this.town; this.shown = on; rig.root.visible = on; rig.tailMesh.visible = on && !rig.o.noScarf;
    if (this.line) { if (on) { town.scene.add(this.line); town.scene.add(this.bobber); } else { this.line.removeFromParent(); this.bobber.removeFromParent(); } }
  }
  update(dt, hero, near) {
    if (this.film) { this.filmed(dt, this.film); return; }
    this.t += dt;
    const town = this.town, rig = this.rig, p = this.pos;
    let sp = 0, pose = null, mode = 'ground';
    // whoever Sprig is talking to stands still (and a moment longer), and somebody on their way stops when Sprig walks up to them
    const by = Math.hypot(hero.x - p.x, hero.z - p.z), A = town.app;
    if (this.talking) { this.stay = 2.5; this.stops = 0; }
    else {
      this.stay -= dt;
      if (by > 3.4) this.stops = Math.max(0, this.stops - dt * 0.6);
      else if ((this.path || this.act === 'play') && A.state === 'play' && !A.player.ride && this.stops < (this.def.kid ? 5 : 8)) { this.stops += dt; this.stay = Math.max(this.stay, 0.7); }
    }
    const still = this.stay > 0;
    const G = town.gaze;      // (something that everybody stops to look at; a film sets it)
    // walking along the path
    if (G || still) { /* stands still */ } else if (this.path && this.path.length) {
      const [tx, tz] = this.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      const v = this.def.speed || 1.35;
      if (d < (this.path.length === 1 ? 0.15 : 0.5)) { this.path.shift(); this.bestD = 1e9; this.stuckT = 0; if (!this.path.length) this.arrive(); }
      else {
        const k = Math.min(d, v * dt); p.x += dx / d * k; p.z += dz / d * k; this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt); sp = v;
        // (two who meet pass each other on the right)
        for (const q of town.people) { if (q === this || q.inside) continue; const ex = q.pos.x - p.x, ez = q.pos.z - p.z, e = Math.hypot(ex, ez); if (e < 1.6 && ex * dx + ez * dz > 0.3 * e * d) { p.x -= dz / d * k * 0.9; p.z += dx / d * k * 0.9; break; } }
        // stuck against something: after 2.5 s without getting closer, step round it (one side, then the other);
        // when Sprig is far away and it still doesn't work, just be there
        if (d < (this.bestD ?? 1e9) - 0.25) { this.bestD = d; this.stuckT = 0; }
        else if ((this.stuckT = (this.stuckT || 0) + dt) > 2.5) {
          this.stuckT = 0; this.bestD = 1e9; this.tries = (this.tries || 0) + 1; const sg = this.tries % 2 ? 1 : -1;
          if (this.path.length === 1 && d < 1) { this.path.shift(); this.arrive(); }   // as close as it gets
          else if (this.tries > 3 && (!hero || Math.hypot(hero.x - p.x, hero.z - p.z) > 18)) { p.x = tx; p.z = tz; this.tries = 0; }
          else this.path.unshift([p.x - dz / d * 1.5 * sg - dx / d * 0.8, p.z + dx / d * 1.5 * sg - dz / d * 0.8]);
        }
      }
    } else if (this.act === 'errand') {
      this.errandT -= dt; if (this.errandT <= 0) this.goTo(town.errand(this));
    } else if (this.up > 0) {      // (woken by a knock: back to bed after a while)
      this.up -= dt; if (this.up <= 0 && this.goInside) { this.inside = true; this.act = 'in'; }
    } else if (this.act === 'play') {
      // tag round the well (or round whatever the spot says: a fountain, the middle of a street): run in a circle, now and then hop
      const pc = this.goal && this.goal.play, R0 = pc ? pc[2] : 6.2;
      this.chase += dt * (this.def.speed / R0) * (this.id === 'posy' ? 1 : 1.04);
      const r = R0 + Math.sin(this.chase * 0.7 + this.i) * 0.6 * Math.min(1, R0 / 6.2), a = this.chase + (this.id === 'posy' ? 0.55 : 0);
      const tx = (pc ? pc[0] : town.plan.CX) + Math.cos(a) * r, tz = (pc ? pc[1] : town.plan.CZ) + Math.sin(a) * r, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { const k = Math.min(d, (this.def.speed + 1) * dt); p.x += dx / d * k; p.z += dz / d * k; this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 10, dt); sp = this.def.speed; }
      if (Math.sin(this.t * 2.3 + this.i * 3) > 0.985 && !this.hop) { this.hop = 0.45; rig.kick(0.5); }
    }
    if (this.hop > 0) { this.hop -= dt; mode = 'air'; }
    // keep out of walls, posts and each other
    const cs = town.cols.near(p.x, p.z, this._n || (this._n = [])), through = !!(this.path && this.path.length && this.path[0][2]);
    for (const c of cs) { if (c === this.col || (c.npc ? c.npc.inside : through)) continue; const y = p.y; const push = town.cols.push(c, p.x, p.z, c.npc ? 0.4 : 0.38, y + (c.npc ? 0.2 : 0.45), y + 1.4); if (push) { p.x += push[0] * (c.npc ? 0.5 : 1); p.z += push[1] * (c.npc ? 0.5 : 1); } }
    // (never off the edge of an island in the sky: back to the last good ground)
    let gy = town.ground(p.x, p.z);
    if (gy < -100 && this.lastX !== undefined) { p.x = this.lastX; p.z = this.lastZ; gy = town.ground(p.x, p.z); }
    else if (gy >= -100) { this.lastX = p.x; this.lastZ = p.z; }
    p.y = damp(p.y, gy, 14, dt);
    // (and never out of the village)
    { const ex = p.x - town.plan.CX, ez = p.z - town.plan.CZ, e = Math.hypot(ex, ez); if (e > town.reach) { p.x -= ex / e * (e - town.reach); p.z -= ez / e * (e - town.reach); if (this.path && this.goal) { this.path = null; this.goTo(this.goal); } } }
    // turn to look at Sprig when close, otherwise to what they are doing
    const hx = hero.x - p.x, hz = hero.z - p.z, hd = Math.hypot(hx, hz);
    const busy = !G && !still && (sp > 0.1 || this.act === 'play');
    this.lookAt = damp(this.lookAt, !busy && hd < (this.talking ? 30 : 5.5) ? 1 : 0, 4, dt);
    if (!busy) { const want = this.lookAt > 0.5 ? Math.atan2(hx, hz) : (this.faceYaw ?? this.yaw); this.yaw = dampAngle(this.yaw, want, this.lookAt > 0.5 ? 5 : 3, dt); }
    rig.look.set(this.lookAt > 0.5 ? clamp(wrapAngle(Math.atan2(hx, hz) - this.yaw) * -1.5, -1, 1) : Math.sin(this.t * 0.4 + this.i) * 0.5, this.lookAt > 0.5 ? 0.2 : 0);
    // what the hands do
    const a = this.act, t = this.t;
    if (G) { pose = this.watch(G, dt); if (this.jump) { mode = 'cheer'; pose = null; } }      // (jump: too happy to stand still)
    else if (!busy && a === 'hammer') {
      const c = (t * 1.6) % 1, up = c < 0.6 ? Math.sin(c / 0.6 * Math.PI * 0.5) : 1 - (c - 0.6) / 0.4;
      pose = { h0: new V3(-0.18, 0.55 + up * 0.75, 0.42 - up * 0.1), h1: new V3(0.3, 0.42, 0.25), lean: 0.12 - up * 0.1, snap: true };
      this.tool.rotation.x = -0.4 + up * -0.9;
      if (this.lastC > 0.9 && c < 0.1) town.strike(this);
      this.lastC = c;
    } else if (!busy && a === 'fish') {
      pose = { h0: new V3(-0.12, 0.62, 0.42), h1: new V3(0.1, 0.5, 0.38), lean: 0.05 };
      this.tool.rotation.set(-1.0 + Math.sin(t * 0.8) * 0.04, 0, 0);
    } else if (!busy && a === 'farm') {
      const c = (t * 0.9) % 1, up = Math.sin(c * Math.PI);
      pose = { h0: new V3(-0.1, 0.5 + up * 0.35, 0.42), h1: new V3(0.12, 0.42 + up * 0.3, 0.4), lean: 0.3 - up * 0.2 };
      this.tool.rotation.x = -1.1 + up * -0.8;
      if (this.lastC > 0.9 && c < 0.1) town.dig(this);
      this.lastC = c;
    } else if (!busy && a === 'sweep') {
      const w = Math.sin(t * 3.2);
      pose = { h0: new V3(-0.15 + w * 0.12, 0.45, 0.35), h1: new V3(0.08 + w * 0.12, 0.62, 0.32), twist: w * 0.35, lean: 0.18 };
      if (this.tool) this.tool.rotation.set(0.25, 0, w * 0.5);
    } else if (!busy && a === 'staff') {
      pose = { h0: new V3(-0.46, 0.6, 0.18), h1: new V3(0.4, 0.42 + Math.sin(t * 1.1) * 0.02, 0.1) };
    } else if (!busy && a === 'sell') {
      const wave = Math.max(0, Math.sin(t * 0.35 + this.i)) > 0.92 && this.lookAt > 0.5;
      pose = wave ? { h0: new V3(-0.3, 0.42, 0.2), h1: new V3(0.36, 1.05 + Math.sin(t * 14) * 0.06, 0.12) } : null;
    } else if (!busy && a === 'scout') {
      pose = this.lookAt > 0.5 ? null : { h0: new V3(-0.2, 0.92, 0.32), h1: new V3(0.4, 0.4, 0.1), lean: -0.05 };   // a hand over the eyes, looking down the road
    } else if (!busy && a === 'look') {
      pose = { h0: new V3(-0.46, 0.6, 0.18), h1: new V3(0.38, 0.45, 0.05), lean: -0.18 };
    } else if (!busy && a === 'chat') {
      const g = Math.sin(t * 2.1 + this.i * 2); pose = g > 0.4 ? { h0: new V3(-0.38, 0.62 + g * 0.15, 0.25), h1: new V3(0.42, 0.42, 0.05) } : null;
    } else if (!busy && a === 'kite') {   // flying a kite: the spool up high, the other hand on the line, a tug now and then
      const tug = Math.pow(Math.max(0, Math.sin(t * 1.7 + this.i)), 6);
      pose = { h0: new V3(-0.2, 0.98 + tug * 0.16, 0.42), h1: new V3(0.1, 1.08 + tug * 0.1, 0.46), lean: -0.18 - tug * 0.12 };
    } else if (!busy && a === 'dance') {  // two steps this way, two steps that way, and round
      const q = t * 4.82 + (this.i % 2) * Math.PI, s = Math.sin(q * 0.5), b = Math.abs(Math.sin(q)); pose = { h0: new V3(-0.4, 0.72 + s * 0.26, 0.16), h1: new V3(0.4, 0.72 - s * 0.26, 0.16), lean: -0.05, twist: s * 0.35, bob: b * 0.07 };
      const F = this.faceYaw ?? this.yaw, turn = Math.floor(q / (Math.PI * 8)) % 2, u = (q / (Math.PI * 8)) % 1; if (this.lookAt < 0.5) this.yaw = F + (turn ? 0 : Math.sin(u * Math.PI * 2) * 0.5) + (turn ? Math.PI * 2 * clamp(u * 2 - 0.5, 0, 1) : 0);
    } else if (!busy && a === 'lyre') {   // playing the lyre: held at the chest, the other hand strumming
      pose = { h0: new V3(-0.12, 0.56, 0.36), h1: new V3(0.06 + Math.sin(t * 7) * 0.05, 0.62, 0.4), lean: 0.04 };
      if (this.tool) this.tool.rotation.set(-0.25, 0, 0.35);
    } else if (!busy && a === 'read') {   // reading (or writing) in a book
      pose = { h0: new V3(-0.12, 0.6, 0.42), h1: new V3(0.13, 0.6 + Math.sin(t * 3) * 0.02, 0.42), lean: 0.12 };
      if (this.tool) this.tool.rotation.set(-0.9, 0, 0);
    }
    // (something a film gives them to do, or to hold; and where it wants them to look)
    if (this.do && !busy) pose = this.do(t, dt) || pose; if (this.eyes) rig.look.set(this.eyes[0], this.eyes[1]);
    // a kite up on its line
    if (this.kite) {
      const flying = a === 'kite' && !busy && this.shown;
      if (flying !== !!this.kiteOn) { this.kiteOn = flying; if (flying) { town.scene.add(this.kite); town.scene.add(this.kline); } else { this.kite.removeFromParent(); this.kline.removeFromParent(); } }
      if (flying) {
        const tip = new V3(0, 0.22, 0).applyMatrix4(this.tool.matrixWorld), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), s = t * 0.55 + this.i * 2;
        const k = this.kite.position.set(p.x + fx * 15 + fz * Math.cos(s) * 2.6, p.y + 10 + Math.sin(s * 1.7) * 1.4, p.z + fz * 15 - fx * Math.cos(s) * 2.6);
        this.kite.rotation.set(-0.45 + Math.sin(s * 2.1) * 0.1, this.yaw + Math.PI, Math.sin(s * 1.3) * 0.4);
        const pa = this.kline.geometry.attributes.position; pa.setXYZ(0, tip.x, tip.y, tip.z); pa.setXYZ(1, k.x, k.y - 0.2, k.z); pa.needsUpdate = true;
      }
    }
    // a fishing line out to the water
    if (this.line) {
      const fishing = a === 'fish' && !busy;
      this.line.visible = this.bobber.visible = fishing && this.shown;
      if (fishing && this.shown) {
        const tip = new V3(0, 2.05, 0).applyMatrix4(this.tool.matrixWorld), fw = new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const b = new V3(p.x + fw.x * 4.2, town.waterY + 0.05 + Math.sin(t * 2.2) * 0.03 - (Math.sin(t * 0.5) > 0.96 ? 0.12 : 0), p.z + fw.z * 4.2);
        this.bobber.position.copy(b); const pa = this.line.geometry.attributes.position; pa.setXYZ(0, tip.x, tip.y, tip.z); pa.setXYZ(1, b.x, b.y + 0.05, b.z); pa.needsUpdate = true;
      }
    }
    // show or hide (inside at night, or too far away to matter)
    const show = !this.inside && near; this.show(show);
    this.col.off = this.inside; this.col.x = p.x; this.col.z = p.z;
    if (!show) return;
    rig.root.position.copy(p); rig.root.rotation.y = this.yaw;
    rig.update(dt, { speed: sp, ground: mode !== 'air', vy: 0, mode, pose, turn: 0 });
    if (this.brow) { const q = town.app && town.app.prog; this.brow.update(dt, !!(q && q.flags && q.flags.orinRibbon)); }
  }
}

// ---------- everyone together ----------
export class Town {
  constructor(app, village, era = app.era) {
    this.app = app; this.era = era; this.scene = era.scene; this.village = village; this.plan = village.plan; this.cols = era.cols; this.waterY = village.waterY || 22;
    this.spots = village.spots; this.nav = village.nav || streets(this);
    this.people = (village.cast || CAST).map((d, i) => new Villager(this, d, i));
    // how far from the middle anybody ever has to go: nobody walks further than that
    this.reach = 5 + Math.max(...[...Object.values(this.spots).map(doorOf), ...this.people.map(v => this.homeOf(v))].filter(q => q && q.x !== undefined).map(q => Math.hypot(q.x - this.plan.CX, q.z - this.plan.CZ)));
    for (const v of this.people) v.rig.addTo(this.scene);
    this.bubbles = document.getElementById('bubbles');
    this.hour = -1;
    // things that are read rather than talked to
    const b = village.spots.board;
    this.things = b ? [{ id: 'board', name: 'Notice Board', verb: 'Read the', pos: new V3(b.x, era.groundAt(b.x, b.z) + 0.5, b.z), at: new V3(b.x, 0, b.z), talkable: true }] : [];
    // the quests have moved on: whoever is needed goes to their post (and is there at once, if nobody is looking)
    for (const ev of ['questStart', 'questStep', 'questDone', 'runStart']) app.bus.on(ev, () => { if (this.hour >= 0) for (const v of this.people) { v.planKey = null; v.plan(this.hour, 'quiet'); } });
  }
  ground(x, z) {
    let h = this.era.groundAt(x, z);
    // (steps one on top of another: climb them in any order they come)
    const near = this.cols.near(x, z, this._g || (this._g = []));
    for (let pass = 0, up = true; up && pass < 4; pass++) {
      up = false;
      for (const c of near) if (!c.noStand && !c.npc && c.y1 > h + 0.01 && (c.deck || c.y1 < h + 2.2) && this.cols.over(c, x, z, -0.05)) { h = c.y1; up = true; }
    }
    return h;
  }
  wanted(id) { const Q = this.app.quests; return !!(Q && Q.wanted && Q.wanted(id)); }
  // would Sprig see it if somebody suddenly stood there?
  seen(x, z) {
    const c = this.app.camera, e = c.matrixWorld.elements, dx = x - c.position.x, dz = z - c.position.z, d = Math.hypot(dx, dz);
    if (this.app.era !== this.era || d > 90) return false; return d < 9 || -(dx * e[8] + dz * e[10]) / (d * (Math.hypot(e[8], e[10]) || 1)) > 0.4;
  }
  // a villager's own front door
  homeOf(v) {
    const h = v.def.home, S = this.spots;
    if (S[h]) return doorOf(S[h]);
    if (h.startsWith('house:')) {
      const m = h.slice(6), plan = this.plan;
      let x, z;
      if (m[0] === 'R') [x, z] = plan.ring(+m.slice(1), 25);
      else { const st = m[0], s = parseFloat(m.slice(1)), side = m.endsWith('+') ? 10.5 : -10.5; [x, z] = plan.along(st, s, side); }
      // the house standing there
      let best = null, bd = 1e9; for (const H of this.village.houses) { const d = Math.hypot(H.x - x, H.z - z); if (d < bd) { bd = d; best = H; } }
      if (best) return { x: best.door.x, z: best.door.z, ry: best.ry };
    }
    return S.square;
  }
  // somewhere to go on an errand: the market, the notice board, the well, a neighbour's door, the bakery…
  errand(v) {
    const S = this.spots, list = this.village.errands ? this.village.errands.map(k => k === 'home' ? this.homeOf(v) : S[k]) : [S.shopFront, S.board, S.well, S.innFront, this.homeOf(v), S.forge, S.shopSide];
    const pick = doorOf(list[Math.floor(Math.random() * list.length)]) || S.square, F = this.nav.free; let q = null;
    // (a free place there, where nobody else is standing)
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU, r = 1.1 + Math.random() * 1.3 + i * 0.08; q = { x: pick.x + Math.cos(a) * r, z: pick.z + Math.sin(a) * r, ry: pick.ry };
      if ((!F || F(q.x, q.z)) && !this.people.some(o => o !== v && !o.inside && o.goal && Math.hypot(o.goal.x - q.x, o.goal.z - q.z) < 1.3)) break;
    }
    return q;
  }
  find(id) { return this.people.find(v => v.id === id); }
  // the villager Sprig can talk to (close, in front)
  talkTarget(P, yaw) {
    let best = null, bs = 1e9;
    for (const v of this.people) {
      if (!v.talkable) continue;
      const dx = v.pos.x - P.x, dz = v.pos.z - P.z, d = Math.hypot(dx, dz);
      if (d > (v.act === 'sell' ? 3.4 : 2.9) || Math.abs(v.pos.y - P.y) > 1.6) continue;   // over a market counter you can reach further
      const off = Math.abs(wrapAngle(Math.atan2(dx, dz) - yaw)), score = d + off * 1.2;
      if (off < 1.9 && score < bs) { bs = score; best = v; }
    }
    for (const t of this.things) { const d = Math.hypot(t.at.x - P.x, t.at.z - P.z); if (d < (t.r || 2.6) && d < bs) { bs = d; best = t; } }
    // somebody is asleep behind this door
    if (!best) for (const v of this.people) {
      if (!v.inside || v.wake > 0 || v.def.home === 'inside') continue; const D = v.door || (v.door = { id: 'door', name: v.name + '\'s door', verb: 'Knock on', pos: new V3(), use: () => this.knock(v) }), h = this.homeOf(v);
      if (Math.hypot(h.x - P.x, h.z - P.z) < 1.9) { D.pos.set(h.x, P.y, h.z); return D; }
    }
    return best;
  }
  // a knock on the door: whoever is asleep behind it comes out for a while
  knock(v) { const h = this.homeOf(v); v.wake = 1; this.app.bus.emit('knock', { x: h.x, z: h.z }); }
  // a spark from Bramble's hammer, a clod of earth from Thistle's hoe
  strike(v) { const a = v.pos; this.app.fx.burst('spark', a.x + Math.sin(v.yaw) * 0.9, a.y + 1.15, a.z + Math.cos(v.yaw) * 0.9, 7, 2.6, { up: 1.5 }); this.app.bus.emit('anvil', { x: a.x, z: a.z }); }
  dig(v) { const fw = [Math.sin(v.yaw), Math.cos(v.yaw)]; this.app.fx.burst('dust', v.pos.x + fw[0] * 0.9, v.pos.y + 0.1, v.pos.z + fw[1] * 0.9, 5, 1.2, { up: 0.8 }); }
  // a line over someone's head for a few seconds
  say(v, text, ms = 3600) {
    if (!this.bubbles) return;
    if (v.bubble) v.bubble.remove();
    const el = document.createElement('div'); el.className = 'bubble'; el.innerHTML = '<b>' + v.name + '</b>' + text.replace(/\*(.+?)\*/g, '<em>$1</em>'); this.bubbles.appendChild(el);
    v.bubble = el; v.bubbleT = ms / 1000;
  }
  update(dt, hero, heroYaw, cam, barks) {
    const hour = this.app.sky.time % 24;
    const first = this.hour < 0, far = Math.hypot(hero.x - this.plan.CX, hero.z - this.plan.CZ) > (this.village.farR || 260);
    // (while Sprig is far away everyone simply is where they should be)
    if (first || Math.floor(hour * 4) !== Math.floor(this.hour * 4)) { for (const v of this.people) v.plan(hour, first || far && !v.shown); }
    this.hour = hour;
    for (const v of this.people) {
      if (v.film) { v.filmed(dt, v.film); continue; }
      const d = Math.hypot(v.pos.x - cam.position.x, v.pos.z - cam.position.z);
      if (v.talking && !this.app.dialogue.on) v.talking = false;
      if (v.wake > 0 && (v.wake -= dt) <= 0 && v.inside) {      // (the door opens)
        const h = this.homeOf(v); v.inside = false; v.act = 'idle'; v.place(h.x - Math.sin(h.ry) * 0.6, h.z - Math.cos(h.ry) * 0.6, h.ry); v.faceYaw = h.ry; v.up = 25;
        if (this.app.state === 'play' && Math.hypot(hero.x - h.x, hero.z - h.z) < 4) { v.show ? v.show(true) : 0; this.app.dialogue.open(v); }
      }
      if (far && !v.shown) { if (v.path && v.goal) v.goTo(v.goal, true); v.col.off = v.inside; continue; }
      v.update(dt, hero, d < 95);
      // say something when Sprig walks past
      v.barkT -= dt;
      if (barks && v.talkable && v.barkT <= 0 && !v.talking && !this.app.director && Math.hypot(hero.x - v.pos.x, hero.z - v.pos.z) < 6.5) {
        const line = barks(v); if (line) { this.say(v, line); v.barkT = 40 + Math.random() * 40; } else v.barkT = 10;
      }
    }
    // bubbles follow the heads
    const W = innerWidth, H = innerHeight, q = new V3();
    for (const v of this.people) {
      if (!v.bubble) continue;
      v.bubbleT -= dt;
      if (v.bubbleT <= 0 || !v.shown || this.app.state === 'talk' || this.app.director) { v.bubble.remove(); v.bubble = null; continue; }   // (nobody talks through a film)
      q.set(v.pos.x, v.pos.y + 1.75 * (v.rig.o.scale || 1) + 0.25, v.pos.z).project(cam);
      const vis = q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1;
      v.bubble.style.display = vis ? '' : 'none';
      if (vis) { v.bubble.style.transform = `translate(${((q.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-q.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`; v.bubble.style.opacity = Math.min(1, v.bubbleT * 2).toFixed(2); }
    }
  }
}
