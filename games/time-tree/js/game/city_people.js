// The people of Neon City, Year 12,000.
// Lumen Row, the night market: Juno Vale ladling noodles, Rook hammering at his repair stand, Old Sable in her
// fortune tent, Pixel the racing-mad kid, the stall keepers Mei, Fern, Taro, Kip and Gus, and shoppers.
// Kade Labs: Dr. Vesper Kade at her workbench in the yard, her assistants Lin and Otto, and her robot Byte.
// Heartline Plaza: Officer Dex on patrol, Professor Ilsa Marrow reading under the Tree, a street musician,
// an old man on a bench, a jogger and a child at the fountain.
// They are beans like the villagers of the other ages (npc.js) in the clothes of the far future; their paths
// are found on grids over each place (gridnav.js). Byte is a machine of his own (byte.js). A few things can
// be looked at too: Pixel's lost racing drone up on a roof, and three old stones of the village that stood
// here eleven thousand years ago.
import { THREE, glowMat, worldMat, tint, merge, TAU } from '../core/engine.js';
import { Town } from '../actors/npc.js';
import { GridNav } from '../actors/gridnav.js';
import { TownGroup } from './sky_people.js';
import { Byte } from '../actors/byte.js';
import * as T from '../world/city_terrain.js';

const V3 = THREE.Vector3;
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// ---------- Lumen Row ----------
// stall0 = Juno's noodles, 1 = Rook's repairs, 2 = holo trinkets, 3 = Old Sable's tent, 4 = flowers,
// 5 = bubble tea, 6 = skewers, 7 = parts (stallNf = the customer's place in front of it)
const ROW = [
  { id: 'juno', name: 'Juno Vale', title: 'Noodle Cook', home: 'h0', speed: 1.2,
    look: { body: '#ffc8a8', belly: '#fff2ea', leaf: '#6fd04a', scarf: '#ff6aa0', boots: '#4a3a4a', scale: 1.06, hat: 'bandana', hatC: { a: '#ff6aa0' }, apron: '#ffffff', tool: 'ladle' },
    day: [[0, 'stall0', 'sell'], [5, 'in'], [9, 'stall0', 'sell']], post: ['stall0', 'sell'] },
  { id: 'rook', name: 'Rook', title: 'Mechanic', home: 'h1', speed: 1.1,
    look: { body: '#c8b090', belly: '#f4ece0', leaf: '#5fb84a', boots: '#3a3a42', scale: 1.14, noScarf: true, hat: 'goggles', hatC: { a: '#4a4a52', b: '#ffb43a' }, apron: '#5a5a66', tool: 'wrench', brows: true },
    day: [[0, 'stall1', 'idle'], [7, 'stall1', 'hammer'], [13, 'stall0f', 'chat'], [14, 'stall1', 'hammer'], [23, 'stall1', 'idle']], post: ['stall1', 'idle'] },
  { id: 'sable', name: 'Old Sable', title: 'Fortune-teller', home: 'h2', speed: 0.8,
    look: { body: '#d8c8e8', belly: '#f8f2ff', leaf: '#9fd08a', boots: '#3a2a4a', scale: 0.92, noScarf: true, hat: 'hood', hatC: { a: '#4a2a7a', b: '#ffd23a' }, tool: 'orb' },
    day: [[0, 'stall3', 'idle'], [6, 'in'], [9, 'stall3', 'idle']], post: ['stall3', 'idle'] },
  { id: 'pixel', name: 'Pixel', title: 'Racer (in training)', home: 'h3', speed: 3.4, kid: true,
    look: { body: '#9fe8ff', belly: '#eefcff', scarf: '#ffb43a', scale: 0.66, hat: 'visor', hatC: { a: '#ff6aa0', b: '#5ee0ff' } },
    day: [[0, 'in'], [7, 'lane1', 'play'], [12, 'stall5f', 'chat'], [13, 'lane1', 'play'], [21, 'in']], post: ['lane1', 'idle'] },
  { id: 'mei', name: 'Mei', title: 'Holo Trinkets', home: 'h4', look: { body: '#e8d0ff', belly: '#faf4ff', scarf: '#5ee0ff', scale: 0.96, hat: 'headphones', hatC: { a: '#2a2a36', b: '#5ee0ff' }, tool: 'tablet' }, day: [[0, 'stall2', 'sell'], [3, 'in'], [10, 'stall2', 'sell']] },
  { id: 'fern', name: 'Fern', title: 'Flower Seller', home: 'h5', look: { body: '#d0f0c0', belly: '#f4fff0', scarf: '#ff7ab8', scale: 0.98, hat: 'flowers', apron: '#7cff9a', tool: 'basket' }, day: [[0, 'in'], [6, 'stall4', 'sell'], [23, 'in']] },
  { id: 'taro', name: 'Taro', title: 'Bubble Tea', home: 'h6', look: { body: '#ffe0a8', belly: '#fff8ea', scarf: '#b48cff', scale: 1.02, hat: 'cap', hatC: { a: '#b48cff' }, apron: '#f4eeff' }, day: [[0, 'stall5', 'sell'], [4, 'in'], [9, 'stall5', 'sell']] },
  { id: 'kip', name: 'Kip', title: 'Skewers', home: 'h7', look: { body: '#f0b890', belly: '#fff0e4', scarf: '#ffd25a', scale: 1.1, noScarf: true, hat: 'bandana', hatC: { a: '#ffd25a' }, apron: '#3a3a42', tool: 'ladle', brows: true }, day: [[0, 'stall6', 'sell'], [4, 'in'], [13, 'stall6', 'sell']] },
  { id: 'gus', name: 'Gus', title: 'Parts & Pieces', home: 'h1', look: { body: '#b8c8d8', belly: '#eef4fa', scarf: '#7a9aff', scale: 1.08, hat: 'beanie', hatC: { a: '#7a9aff' }, beard: '#e8e4dc', tool: 'wrench' }, day: [[0, 'stall7', 'sell'], [3, 'in'], [7, 'stall7', 'sell']] },
  { id: 'cf1', name: 'Zia', home: 'h2', look: { body: '#ffd0e0', scarf: '#5ee0ff', hat: 'headphones', hatC: { a: '#ffffff', b: '#ff6aa0' } }, day: [[0, 'errand'], [2, 'in'], [9, 'errand']] },
  { id: 'cf2', name: 'Bram', home: 'h5', look: { body: '#c8d8ff', scarf: '#ffb43a', hat: 'visor', hatC: { a: '#2a2a36', b: '#7cff9a' }, tool: 'umbrella', umbC: '#ff6aa0' }, day: [[0, 'in'], [8, 'errand'], [23, 'in']] },
  { id: 'cf3', name: 'Lumi', home: 'h6', look: { body: '#fff0c0', scarf: '#b48cff', hat: 'beanie', hatC: { a: '#5ee0ff' }, tool: 'tablet' }, day: [[0, 'errand'], [4, 'in'], [12, 'errand']] },
  { id: 'cf4', name: 'Odo', home: 'h7', look: { body: '#d8ffd0', noScarf: true, hat: 'cap', hatC: { a: '#ff6aa0' }, tool: 'sack' }, day: [[0, 'in'], [7, 'errand'], [22, 'in']] }
];
export const CITY_CAST = () => Object.fromEntries([...ROW, ...LABS, ...PLAZA].map(d => [d.id, d]));
const ROW_ERRANDS = ['stall0f', 'stall2f', 'stall4f', 'stall5f', 'stall6f', 'stall7f', 'lane0', 'lane2', 'stall0f', 'stall5f'];

// ---------- Kade Labs ----------
const LABS = [
  { id: 'vesper', name: 'Dr. Vesper Kade', title: 'Inventor of the Heartlines', home: 'inside', speed: 1.5,
    look: { body: '#f0e0c8', belly: '#fffaf0', leaf: '#7dffb0', scarf: '#2fd08a', boots: '#3a3a4a', scale: 1.0, hat: 'goggles', hatC: { a: '#2a2a36', b: '#7dffb0' }, apron: '#ffffff', tool: 'tablet' },
    day: [[0, 'bench', 'hammer'], [3, 'vdoor', 'idle'], [9, 'bench', 'hammer'], [12, 'screen', 'look'], [14, 'bench', 'hammer'], [17, 'rack', 'idle'], [19, 'vdoor', 'idle'], [22, 'bench', 'hammer']], post: ['vdoor', 'idle'],
    // (while the story needs her, she waits by the door)
    where: g => g.quests && (g.quests.on('cells', 'vesper') || g.quests.on('cells', 'back') || g.quests.on('heartlines', 'vesper')) ? ['vdoor', 'idle'] : null },
  { id: 'lin', name: 'Lin', title: 'Lab Assistant', home: 'inside', look: { body: '#d0e8ff', belly: '#f4faff', scarf: '#7dffb0', scale: 0.94, hat: 'visor', hatC: { a: '#ffffff', b: '#7dffb0' }, apron: '#ffffff', tool: 'tablet' }, day: [[0, 'in'], [7, 'screen', 'look'], [11, 'rack', 'idle'], [14, 'screen', 'look'], [21, 'in']] },
  { id: 'otto', name: 'Otto', title: 'Lab Assistant', home: 'inside', look: { body: '#ffe8c8', belly: '#fffaf2', scarf: '#5ee0ff', scale: 1.12, hat: 'cap', hatC: { a: '#7dffb0' }, apron: '#ffffff', tool: 'sack', brows: true }, day: [[0, 'in'], [7, 'crates', 'idle'], [10, 'errand'], [16, 'seat', 'idle'], [22, 'in']] }
];

// ---------- Heartline Plaza ----------
const PLAZA = [
  { id: 'dex', name: 'Officer Dex', title: 'City Patrol', home: 'h0', speed: 1.3,
    look: { body: '#a8c8f0', belly: '#eef6ff', leaf: '#5fc04a', scarf: '#2a4a8a', boots: '#2a2a36', scale: 1.16, hat: 'cap', hatC: { a: '#2a4a8a' }, tool: 'baton', brows: true },
    day: [[0, 'p3', 'look'], [6, 'p0', 'look'], [12, 'p1', 'look'], [17, 'p2', 'look'], [22, 'p3', 'look']], post: ['p0', 'look'] },
  { id: 'marrow', name: 'Professor Ilsa Marrow', title: 'Historian', home: 'h1', speed: 0.9,
    look: { body: '#e8dcc8', belly: '#fffaf0', leaf: '#8fcf6a', scarf: '#8a5ad8', boots: '#4a3a3a', scale: 0.98, hat: 'bonnet', hatC: { a: '#efe6ff', b: '#8a5ad8' }, tool: 'book' },
    day: [[0, 'in'], [6, 'roots', 'read'], [23, 'in']], post: ['roots', 'read'] },
  { id: 'quill', name: 'Quill', title: 'Street Musician', home: 'h2', look: { body: '#ffd8b0', scarf: '#ff6aa0', hat: 'beanie', hatC: { a: '#ff6aa0' }, tool: 'lyre' }, day: [[0, 'f0', 'lyre'], [2, 'in'], [9, 'f0', 'lyre']] },
  { id: 'basil', name: 'Basil', home: 'h3', speed: 0.7, look: { body: '#e0e8d0', noScarf: true, hat: 'cap', hatC: { a: '#7a8a9a' }, beard: '#f0ece0', tool: 'staff' }, day: [[0, 'b1', 'idle'], [3, 'in'], [9, 'b1', 'idle']] },
  { id: 'nova', name: 'Nova', home: 'h4', speed: 2.4, look: { body: '#ffc0d8', scarf: '#5ee0ff', hat: 'headphones', hatC: { a: '#2a2a36', b: '#ffb43a' } }, day: [[0, 'errand'], [1, 'in'], [6, 'errand']] },
  { id: 'juniper', name: 'Juniper', home: 'h4', speed: 3.4, kid: true, look: { body: '#c8ffd0', belly: '#f4fff6', scarf: '#ff6aa0', scale: 0.62, hat: 'flowers' }, day: [[0, 'in'], [8, 'f1', 'play'], [20, 'in']] }
];
const PLAZA_ERRANDS = ['f0', 'f1', 'k0f', 'k1f', 'k2f', 'b0', 'b1', 'b2', 'roots'];

// can someone stand at a point: inside the area, not in the water, not inside a wall, a stall or a lamp post
function freeOn(era, inside) {
  const cols = era.cols, tmp = [];
  return (x, z) => {
    if (!inside(x, z) || !era.isSafe(x, z)) return false;
    const g = era.groundAt(x, z);
    for (const c of cols.near(x, z, tmp)) { if (c.off || c.npc) continue; if (c.y1 > g + 0.3 && c.y0 < g + 1.6 && cols.over(c, x, z, 0.5)) return false; }
    return true;
  };
}
// the nearest spot that is free near (x, z), searching outwards
function freeNear(free, x, z, R = 12) {
  if (free(x, z)) return [x, z];
  for (let r = 1; r <= R; r += 1) for (let i = 0, n = Math.max(6, Math.round(r * 3)); i < n; i++) { const a = i / n * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (free(px, pz)) return [px, pz]; }
  return [x, z];
}

function lumenTown(app, era) {
  const M = era.row, cx = (M.x0 + M.x1) / 2, cz = M.z, spots = {};
  for (const s of M.stalls) { spots['stall' + s.kind] = { x: s.x, z: s.z, ry: s.ry }; spots['stall' + s.kind + 'f'] = s.front; }
  const free = freeOn(era, (x, z) => Math.abs(x - cx) < 50 && Math.abs(z - cz) < 13);
  // in and out of a stall by its open side (and out of Sable's tent past her table)
  for (const s of M.stalls) { const c = Math.cos(s.ry), q = Math.sin(s.ry), at = (a, b) => [s.x + c * a + q * b, s.z - q * a + c * b]; spots['stall' + s.kind].via = s.kind === 3 ? at(1.25, 2.9) : free(...at(2.9, 0)) ? at(2.9, 0) : at(-2.9, 0); }
  for (let k = 0; k < 3; k++) { const [x, z] = freeNear(free, cx + (k - 1) * 18, cz + (k - 1) * 1.5); spots['lane' + k] = { x, z, ry: k % 2 ? 0 : Math.PI }; }
  spots.lane1.play = [cx, cz, 3.2];   // (Pixel races round in the middle of the street)
  // doors along the sidewalks, both sides (people go in at night)
  for (let k = 0; k < 8; k++) { const sd = k % 2 ? 1 : -1, [x, z] = freeNear(free, M.x0 + 18 + Math.floor(k / 2) * 16, cz + sd * 11.2, 4); spots['h' + k] = { x, z, ry: sd > 0 ? 0 : Math.PI }; }
  spots.square = spots.lane1;
  const nav = new GridNav(free, cx, cz, 52, 1.4);
  return new Town(app, { plan: { CX: cx, CZ: cz }, spots, houses: [], nav, cast: ROW, errands: ROW_ERRANDS, farR: 220 }, era);
}

function labsTown(app, era) {
  const Y = era.labYard, cx = Y.door.x, cz = Y.door.z + 4, spots = Object.assign({}, Y.spots);
  spots.square = spots.vdoor;
  const free = freeOn(era, (x, z) => Math.hypot(x - cx, z - cz) < 20 || Math.hypot(x - Y.spots.inside.x, z - Y.spots.inside.z) < 1.5);
  const nav = new GridNav((x, z) => free(x, z) || Math.hypot(x - Y.spots.inside.x, z - Y.spots.inside.z) < 1.5, cx, cz, 21, 1.2);
  return new Town(app, { plan: { CX: cx, CZ: cz }, spots, houses: [], nav, cast: LABS, errands: ['bench', 'rack', 'screen', 'crates', 'seat'], farR: 200 }, era);
}

function plazaTown(app, era) {
  const P = T.P.plaza, PL = era.plaza, cx = P.x, cz = P.z, spots = {}, tree = era.tree.heartline.centre;
  const free = freeOn(era, (x, z) => { const d = Math.hypot(x - cx, z - cz); return d < P.r - 4 && Math.hypot(x - tree[0], z - tree[1]) > 52; });
  const at = (r, a, look) => { const [x, z] = freeNear(free, cx + Math.cos(a) * r, cz + Math.sin(a) * r); return { x, z, ry: look === 'in' ? face(x, z, tree[0], tree[1]) : look === 'out' ? face(tree[0], tree[1], x, z) : look || 0 }; };
  // Dex's beat: four places round the plaza; the professor's reading place by the roots
  for (let k = 0; k < 4; k++) spots['p' + k] = at(100, k / 4 * TAU + 0.6, 'out');
  spots.roots = at(60, 2.2, 'in');
  // the fountains (where the musician plays and the child splashes), benches and kiosks
  (PL.fountains || []).forEach(([x, z], i) => { const a = Math.atan2(z - cz, x - cx), [fx, fz] = freeNear(free, x - Math.cos(a) * 8.4, z - Math.sin(a) * 8.4); spots['f' + i] = { x: fx, z: fz, ry: face(fx, fz, x, z), play: [x, z, 8.6] }; });
  if (!spots.f0) spots.f0 = at(90, 1.0, 'in'); if (!spots.f1) spots.f1 = at(90, 4.0, 'in');
  (PL.benches || []).slice(0, 3).forEach((b, i) => { spots['b' + i] = b.front; });
  for (let i = 0; i < 3; i++) if (!spots['b' + i]) spots['b' + i] = at(88, 0.5 + i * 2, 'in');
  (PL.kiosks || []).slice(0, 3).forEach((k, i) => { const [x, z] = freeNear(free, k.front.x, k.front.z, 4); spots['k' + i + 'f'] = { x, z, ry: k.front.ry }; });
  for (let i = 0; i < 3; i++) if (!spots['k' + i + 'f']) spots['k' + i + 'f'] = at(118, 1.3 + i * 2.1, 'out');
  // homes at the plaza's edge (to the streets beyond)
  for (let k = 0; k < 5; k++) spots['h' + k] = at(P.r - 8, k / 5 * TAU + 0.3, 'out');
  spots.square = spots.roots;
  const nav = new GridNav(free, cx, cz, P.r - 2, 3);
  return new Town(app, { plan: { CX: cx, CZ: cz }, spots, houses: [], nav, cast: PLAZA, errands: PLAZA_ERRANDS, farR: 260 }, era);
}

// ---------- Byte: one robot, answering like a little town of its own ----------
// AEGIS, once freed, stands on the field of Antler Stadium: Sprig can talk to it
class AegisTalk {
  constructor(app) { this.app = app; this.people = []; }
  update() {}
  boss() { const B = this.app.boss; return B && B.kind === 'boss' && B.name === 'AEGIS' && B.state === 'free' ? B : null; }
  find(id) { const B = id === 'aegis' && this.boss(); return B ? B.talker() : null; }
  // (P: where the hero stands) close to its skirt, on the field
  talkTarget(P) {
    const B = this.boss(); if (!B) return null;
    const d = Math.hypot(P.x - B.pos.x, P.z - B.pos.z);
    return d < 5.2 && Math.abs(P.y - B.gy) < 3 ? B.talker() : null;
  }
}
class ByteCrew {
  constructor(app, era, labs) {
    this.app = app; this.byte = new Byte(app, era); this.people = [this.byte]; this.labs = labs;
    this.vesper = labs.find('vesper');
  }
  find(id) { return id === 'byte' ? this.byte : null; }
  talkTarget(P, yaw) {
    // (while it goes along with Sprig it is asked with B, so it never stands in the way of E)
    if (this.byte.mode === 'follow') return null;
    const b = this.byte, dx = b.pos.x - P.x, dz = b.pos.z - P.z, d = Math.hypot(dx, dz);
    if (d > 3.2 || Math.abs(b.pos.y - P.y - 1.4) > 2.2) return null;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw)));
    return off < 1.6 ? b : null;
  }
  say(v, text, ms) { v.say(text, ms); }
  update(dt, hero, heroYaw) {
    const b = this.byte, F = this.app.prog.flags;
    b.follow(!!F.byteJoined);
    // at the lab it keeps near Vesper (wherever she is), at shoulder height
    const v = this.vesper;
    if (v && !v.inside) b.setHome(v.pos.x + 1.4, v.pos.y + 1.7, v.pos.z + 0.6);
    else { const Y = this.app.era.labYard; if (Y) b.setHome(Y.door.x, Y.gy + 1.9, Y.door.z + 1.5); }
    b.update(dt, hero, heroYaw);
  }
}

// ---------- things to look at ----------
// Pixel's racing drone, crashed on a roof; three old stones of Mossbrook, the village under the city
export const MEMORY_STONES = ['stone-well', 'stone-mill', 'stone-bridge'];
class CityThings {
  constructor(app, era) {
    this.app = app; this.era = era; this.people = []; this.things = [];
    const scene = era.scene;
    // Zippy, on the roof the nearest grav-lift to Lumen Row goes up to
    const M = era.row, lifts = era.lifts.lifts.filter(l => l !== era.station.lift).sort((a, b) => Math.hypot(a.x - M.x, a.z - M.z) - Math.hypot(b.x - M.x, b.z - M.z));
    if (lifts.length) {
      const L = lifts[0], x = L.x + L.push[0] * 6.5 + L.push[1] * 2.5, z = L.z + L.push[1] * 6.5 - L.push[0] * 2.5, y = L.roof;
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0.25, 0.7, 0.35); scene.add(g);
      const body = new THREE.Mesh(merge([tint(new THREE.SphereGeometry(0.22, 12, 8).scale(1.3, 0.55, 1), '#ffb43a'), tint(new THREE.BoxGeometry(0.9, 0.05, 0.12).translate(0, 0.02, 0), '#3a3a42'), tint(new THREE.BoxGeometry(0.12, 0.05, 0.9).translate(0, 0.02, 0), '#3a3a42')]), worldMat({ vc: true, rim: 1.2 }));
      g.add(body);
      for (const [px, pz] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 4, 16), glowMat('#ff6aa0', { k: 2 })); r.rotation.x = Math.PI / 2; r.position.set(px, 0.06, pz); g.add(r); }
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowMat('#5ee0ff', { k: 2.6 })); eye.position.set(0, 0.05, 0.27); g.add(eye);
      this.things.push({ id: 'zippy', name: 'Zippy', verb: 'Pick up', pos: new V3(x, y + 0.4, z), at: new V3(x, y, z), talkable: true, mesh: g, eye, show: gg => gg.quests.on('zippy', 'find') && !gg.prog.flags.zippyFound });
    }
    // the stones: weathered, leaning, a faint green leaf carved on each (it glows while the professor's job is on)
    const P = T.P, spot = (x, z) => { const free = freeOn(era, () => true); return freeNear(free, x, z, 20); };
    const places = { 'stone-well': [M.x0 - 6, M.z + 1], 'stone-mill': [P.pond.x + P.pond.r + 7, P.pond.z + 6], 'stone-bridge': [P.low.x + 26, P.low.z + 30] };
    const NAMES = { 'stone-well': 'Old Well Stone', 'stone-mill': 'Old Mill Stone', 'stone-bridge': 'Old Bridge Stone' };
    for (const id of MEMORY_STONES) {
      const [x, z] = spot(...places[id]), y = era.groundAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.random() * TAU; scene.add(g);
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0).scale(0.8, 1.35, 0.55), worldMat({ color: '#8a8478', wrap: 0.4, rim: 0.6 })); st.position.y = 0.55; st.rotation.z = 0.12; st.castShadow = true; g.add(st);
      const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.64, 0).scale(0.82, 0.5, 0.57), worldMat({ color: '#5a8a4a', wrap: 0.5 })); moss.position.y = 0.2; g.add(moss);
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.16, 3).scale(0.6, 1.2, 1), glowMat('#7dffb0', { k: 1.2 })); leaf.position.set(0, 0.75, 0.36); g.add(leaf);
      era.cols.cyl(x, z, 0.5, y - 0.5, y + 1.1);
      this.things.push({ id, name: NAMES[id], verb: 'Touch the', pos: new V3(x, y + 1.0, z), at: new V3(x, y, z), talkable: true, mesh: g, leaf, show: () => true });
    }
  }
  find(id) { return this.things.find(t => t.id === id) || null; }
  talkTarget(P) {
    let best = null, bd = 2.4;
    for (const t of this.things) { if (!t.mesh.visible) continue; const d = Math.hypot(t.at.x - P.x, t.at.z - P.z); if (d < bd && Math.abs(t.at.y - P.y) < 1.8) { bd = d; best = t; } }
    return best;
  }
  update(dt) {
    const g = this.app, t = g.t || 0;
    for (const th of this.things) {
      th.mesh.visible = th.show(g);
      if (th.leaf) { const on = g.quests && g.quests.state('beneath') !== -1 && !(g.prog.flags[th.id]); th.leaf.material.color.setRGB(0.5, 2, 1).multiplyScalar(on ? 0.7 + Math.sin(t * 3) * 0.3 : 0.25); }
      if (th.eye) th.eye.visible = Math.sin(t * 6) > 0;
    }
  }
}

// all of the city's people together
export function cityPeople(app, era) {
  const row = lumenTown(app, era), labs = labsTown(app, era), plaza = plazaTown(app, era);
  const crew = new ByteCrew(app, era, labs), things = new CityThings(app, era);
  const g = new TownGroup([row, labs, plaza, crew, things, new AegisTalk(app)]);
  g.byte = crew.byte; g.things = things;
  return g;
}
