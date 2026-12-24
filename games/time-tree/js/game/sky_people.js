// The people of the first days. Aerie, the village above the clouds: Elder Wren the Windkeeper by the
// wind-bell, Lio flying kites off the dock, Tamsin, Corra, Bo and Hollis at the market stalls, Mabbin the
// weaver, the children Wick and Skye playing tag round the bell, and neighbours going about their day.
// Out on Galewatch, half way to the storm, Una watches it (gale_story.js). High above on the temple island, Sister Vela plays her lyre by the altar of the First Light and her pupil
// Orin watches the clouds from the ledge, or writes in his book.
// They are the same villagers as Mossbrook's (npc.js); their paths are found on a grid over the island
// (gridnav.js), so they walk round houses, stalls and lamp posts and never off the edge.
import { Town } from '../actors/npc.js';
import { GridNav } from '../actors/gridnav.js';
import { GALE, inFront } from '../world/galewatch.js';

// ---------- who lives in Aerie ----------
// home 'hN' = the Nth house of the village (round white houses on rings round the plaza)
const AERIE = [
  { id: 'wren', name: 'Elder Wren', title: 'Windkeeper of Aerie', home: 'h0', speed: 1.0,
    look: { body: '#c9d8f0', belly: '#f4f8ff', leaf: '#8fd0a0', boots: '#5a5a7a', scale: 1.02, noScarf: true, hat: 'hood', hatC: { a: '#8fc8f0', b: '#ffd23a' }, beard: '#f6f4ee', tool: 'staff' },
    day: [[0, 'bell', 'look'], [6, 'bell', 'staff'], [21, 'bell', 'look']], post: ['bell', 'staff'],
    where: g => g.quests && (g.quests.on('silent', 'wren') || g.quests.on('eye', 'wren')) ? ['bell', 'staff'] : null },
  { id: 'lio', name: 'Lio', title: 'Kite-flyer', home: 'h2', speed: 2.2,
    look: { body: '#ffc58a', belly: '#fff3e0', leaf: '#6fd04a', scarf: '#2fb5e8', boots: '#6a4a2a', scale: 0.86, hat: 'goggles', hatC: { a: '#7a5638', b: '#8fe8ff' }, tool: 'kite', kiteC: '#ff6b5a', kiteC2: '#ffd23a' },
    day: [[0, 'dock', 'look'], [2, 'in'], [6, 'dock', 'kite'], [12, 'square', 'chat'], [13, 'dock', 'kite'], [19, 'bell1', 'chat'], [22, 'dock', 'look']], post: ['dock', 'kite'],
    where: g => g.quests && (g.quests.on('silent', 'lio') || g.quests.on('silent', 'wren')) && !g.prog.flags.lioCrystal ? ['dock', 'kite'] : null },
  { id: 'tamsin', name: 'Tamsin', title: 'Trader', home: 'h4', speed: 1.3,
    look: { body: '#ffd9a0', belly: '#fff6e4', leaf: '#5fc04a', scarf: '#e84a7f', boots: '#7a4a2a', scale: 0.98, hat: 'feather', hatC: { a: '#4fa8e8', f: '#ffd23a' }, apron: '#ffffff', tool: 'basket' },
    day: [[0, 'stall0', 'sell'], [2, 'in'], [6, 'stall0', 'sell'], [19, 'bell2', 'chat'], [21, 'stall0', 'sell']] },
  { id: 'corra', name: 'Corra', title: 'Kite Maker', home: 'h6', speed: 1.4,
    look: { body: '#f4b0c8', belly: '#fff0f4', leaf: '#5fc04a', scarf: '#8a5ad8', boots: '#6a3a5a', scale: 0.96, hat: 'goggles', hatC: { a: '#5a4a7a', b: '#ffd0f0' }, tool: 'kite', kiteC: '#8a5ad8', kiteC2: '#5fe0ff' },
    day: [[0, 'in'], [7, 'stall1', 'sell'], [17, 'dock2', 'kite'], [20, 'stall1', 'sell'], [23, 'in']] },
  { id: 'bo', name: 'Bo', title: 'Baker', home: 'h8', speed: 1.15,
    look: { body: '#f2dcb4', belly: '#fffaf0', leaf: '#6fbf45', boots: '#6a5a4a', scale: 1.12, noScarf: true, hat: 'cap', hatC: { a: '#fff8ec' }, apron: '#fff8ec', tool: 'basket', brows: true },
    day: [[0, 'in'], [4, 'stall2', 'sell'], [15, 'home', 'idle'], [18, 'stall2', 'sell'], [22, 'in']] },
  { id: 'mabbin', name: 'Mabbin', title: 'Weaver', home: 'h10', speed: 0.9,
    look: { body: '#d0c4f0', belly: '#f6f2ff', leaf: '#8fcf6a', scarf: '#ffd23a', boots: '#4a3a5a', scale: 0.94, hat: 'bonnet', hatC: { a: '#efe6ff', b: '#8a5ad8' }, tool: 'sack' },
    day: [[0, 'in'], [7, 'home', 'idle'], [12, 'square', 'chat'], [14, 'home', 'idle'], [22, 'in']], post: ['home', 'idle'] },
  { id: 'hollis', name: 'Hollis', home: 'h12', speed: 1.2,
    look: { body: '#bfe8a0', belly: '#f4fff0', scarf: '#e8473f', scale: 1.04, hat: 'straw', hatC: { a: '#f0d890', b: '#4fa8e8' }, tool: 'basket' },
    day: [[0, 'in'], [7, 'stall3', 'sell'], [18, 'errand'], [22, 'in']] },
  { id: 'wick', name: 'Wick', home: 'h14', speed: 3.6, kid: true,
    look: { body: '#9fe0ff', belly: '#eefaff', scarf: '#ff8a3a', scale: 0.66, hat: 'goggles', hatC: { a: '#4a6a8a', b: '#ffe08a' } },
    day: [[0, 'in'], [7, 'square', 'play'], [20, 'in']] },
  { id: 'skye', name: 'Skye', home: 'h14', speed: 3.6, kid: true,
    look: { body: '#ffc0dc', belly: '#fff2f8', scarf: '#5fd0ff', scale: 0.62, hat: 'flowers' },
    day: [[0, 'in'], [7, 'square', 'play'], [20, 'in']] },
  { id: 'pell', name: 'Pell', home: 'h16', look: { body: '#c8e0ff', scarf: '#ffd23a', hat: 'feather', hatC: { a: '#e8473f', f: '#ffffff' }, tool: 'sack' }, day: [[0, 'in'], [7, 'errand'], [22, 'in']] },
  { id: 'nim', name: 'Nim', home: 'h18', look: { body: '#ffe0c0', scarf: '#5fc04a', hat: 'beanie', hatC: { a: '#8fc8f0' }, tool: 'book' }, day: [[0, 'errand'], [3, 'in'], [9, 'errand']] },
  { id: 'dot', name: 'Dot', home: 'h20', look: { body: '#f0d0ff', scarf: '#2fb5a8', hat: 'sunhat', hatC: { a: '#fff4e0', b: '#8fd0ff' }, tool: 'basket' }, day: [[0, 'in'], [7, 'errand'], [23, 'in']] },
  { id: 'arlo', name: 'Arlo', home: 'h22', look: { body: '#d0ffd8', noScarf: true, hat: 'cap', hatC: { a: '#7a9ab8' }, beard: '#f0ece0', tool: 'staff' }, day: [[0, 'bell3', 'chat'], [1, 'in'], [6, 'errand'], [18, 'bell3', 'chat']] }
];
// (what they look like, for whoever goes on a journey)
export const SKY_CAST = () => Object.fromEntries([...AERIE, ...TEMPLE, ...GALEWATCH].map(d => [d.id, d]));
const AERIE_ERRANDS = ['stall0f', 'stall1f', 'stall2f', 'stall3f', 'bell', 'dock', 'mill0', 'mill1', 'home', 'stall2f'];

// ---------- the temple ----------
const TEMPLE = [
  { id: 'vela', name: 'Sister Vela', title: 'Keeper of the First Light', home: 'cell', speed: 0.9,
    look: { body: '#f2ead8', belly: '#fffdf6', leaf: '#9fe0a0', boots: '#7a6a52', scale: 1.0, noScarf: true, hat: 'circlet', hatC: { a: '#8ff6ff' }, apron: '#dfe8ff', tool: 'lyre' },
    day: [[0, 'altar', 'idle'], [6, 'altar', 'lyre'], [12, 'lyre', 'lyre'], [18, 'altar', 'idle']], post: ['altar', 'idle'],
    where: g => g.quests && g.quests.on('light', 'vela') ? ['lyre', 'lyre'] : null },
  { id: 'orin', name: 'Orin', title: 'Apprentice of the Temple', home: 'cell2', speed: 1.5,
    look: { body: '#d8f0b8', belly: '#f8fff0', leaf: '#7fd45a', scarf: '#ffcf5a', boots: '#5a4a32', scale: 0.84, hat: 'sprigcrown', hatC: { a: '#7fd45a' }, tool: 'book', ribbon: true },
    day: [[0, 'ledge', 'look'], [10, 'books', 'read'], [14, 'ledge', 'look'], [17, 'altar2', 'idle'], [21, 'ledge', 'look']], post: ['ledge', 'look'],
    where: g => !g.prog.flags.metOrin && g.quests && (g.quests.state('light') !== -1 || g.quests.state('silent') === 'done') ? ['ledge', 'look'] : null }
];

// ---------- Galewatch ----------
const GALEWATCH = [
  { id: 'una', name: 'Una', title: 'Storm-watcher', home: 'step', speed: 1.3,
    look: { body: '#a9c8ea', belly: '#f4f9ff', leaf: '#6fc04a', scarf: '#ff8436', boots: '#3a4a6a', scale: 0.92, hat: 'hood', hatC: { a: '#ffc93a', b: '#3f74b8' }, tool: 'book' },
    day: [[0, 'bench', 'look'], [5, 'scope', 'look'], [11, 'drawings', 'read'], [13, 'scope', 'look'], [19, 'bench', 'look']], post: ['scope', 'look'] }
];

// can someone stand at a point: on the island (not near its edge), not inside a wall, a stall or a lamp post
function freeOn(era, inside) {
  const cols = era.cols, tmp = [];
  return (x, z) => {
    if (!inside(x, z) || !era.isSafe(x, z)) return false;
    const g = era.groundAt(x, z);
    for (const c of cols.near(x, z, tmp)) { if (c.off || c.npc) continue; if (c.y1 > g + 0.3 && c.y0 < g + 1.6 && cols.over(c, x, z, 0.55)) return false; }
    return true;
  };
}
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// the village of Aerie: its places, its paths and its people
export function aerieTown(app, era) {
  const A = era.village, cx = A.x, cz = A.z, spots = {};
  // (Wren stands by the wind-bell, looking at it)
  { const x = cx + 4.2, z = cz - 3.0; spots.bell = { x, z, ry: face(x, z, cx, cz) }; }
  // (three more places round the bell, for whoever comes to talk to Wren in the evening)
  for (let k = 1; k <= 3; k++) { const a = Math.atan2(-3.0, 4.2) + k * 0.62, x = cx + Math.cos(a) * 5.6, z = cz + Math.sin(a) * 5.6; spots['bell' + k] = { x, z, ry: face(x, z, cx, cz) }; }
  A.stalls.forEach((s, i) => { spots['stall' + i] = { x: s.x, z: s.z, ry: s.ry }; spots['stall' + i + 'f'] = s.front; });
  // the kite dock: at its foot (on the island), looking out over the clouds; a second place a little to one side
  { const D = A.dock, x = D.x - Math.cos(D.a) * 1.5, z = D.z - Math.sin(D.a) * 1.5; spots.dock = { x, z, ry: D.ry }; spots.dock2 = { x: x + Math.sin(D.a) * 3.2, z: z - Math.cos(D.a) * 3.2, ry: D.ry }; }
  A.millSpots.forEach((m, i) => { spots['mill' + i] = m; });
  A.houses.forEach((h, i) => { spots['h' + i] = h; });
  spots.square = { x: cx, z: cz, ry: 0 };
  // everyone's home is one of the houses that is really there
  const n = A.houses.length, cast = AERIE.map(d => Object.assign({}, d, { home: d.home.startsWith('h') ? 'h' + (+d.home.slice(1) % n) : d.home }));
  const R = 150, nav = new GridNav(freeOn(era, (x, z) => Math.hypot(x - cx, z - cz) < R), cx, cz, R, 4.5);
  const village = { plan: { CX: cx, CZ: cz }, spots, houses: A.houses, nav, cast, errands: AERIE_ERRANDS, farR: 240 };
  return new Town(app, village, era);
}

// the Temple of First Light: two people on its round floor
export function templeTown(app, era) {
  const T = era.temple, cx = T.x, cz = T.z, spots = {};
  const at = (a, r, look) => { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return { x, z, ry: look === 'out' ? Math.atan2(Math.cos(a), Math.sin(a)) : face(x, z, cx, cz) }; };
  spots.altar = at(Math.PI / 2, 4.2); spots.altar2 = at(Math.PI / 2 - 0.62, 4.4);
  spots.ledge = at(Math.PI / 2 + Math.PI / 12, 9.6, 'out');   // between two columns, over the steps
  spots.lyre = at(Math.PI + 0.5, 5.6);
  spots.books = at(-0.4, 5.8, 'out');
  spots.cell = at(-Math.PI / 2, 8.2); spots.cell2 = at(-Math.PI / 2 + 0.5, 8.2);
  const nav = new GridNav(freeOn(era, (x, z) => { const d = Math.hypot(x - cx, z - cz); return d < 9.9 && d > 2.9; }), cx, cz, 10, 2);
  const village = { plan: { CX: cx, CZ: cz }, spots, houses: [], nav, cast: TEMPLE, errands: ['altar', 'lyre', 'books'], farR: 160 };
  return new Town(app, village, era);
}

// Galewatch: one person, a telescope and a storm
export function galeTown(app, era) {
  const L = GALE.LOOK, B = GALE.BOARD, H = GALE.HOUSE, to = (p, x, z) => ({ ...p, ry: face(p.x, p.z, x, z) }), spots = {};
  spots.scope = { ...inFront(L, 0.5, 0.75), ry: L.ry }; spots.bench = { ...inFront(L, -0.6, -1.25), ry: L.ry }; spots.drawings = to(inFront(B, 0.4, 1.7), B.x, B.z); spots.step = { ...inFront(H, 0, 3.2), ry: H.ry };
  spots.square = to(inFront(L, -0.8, -4.6), L.x, L.z);
  // (she walks up on the lookout as well: its two low steps are no wall to her)
  const cols = era.cols, tmp = [], free = (x, z) => {
    if (Math.hypot(x - GALE.x, z - GALE.z) > 21 || !era.isSafe(x, z)) return false; const g = Math.hypot(x - L.x, z - L.z) < 3 ? era.gale.floor : era.groundAt(x, z);
    for (const c of cols.near(x, z, tmp)) if (!c.off && !c.npc && !c.shelf && c.y1 > g + 0.3 && c.y0 < g + 1.6 && cols.over(c, x, z, 0.42)) return false; return true;
  };
  const nav = new GridNav(free, GALE.x, GALE.z, 23, 2), village = { plan: { CX: GALE.x, CZ: GALE.z }, spots, houses: [], nav, cast: GALEWATCH, errands: ['scope', 'drawings', 'step'], farR: 170 };
  return new Town(app, village, era);
}

// all the age's people together, answering the game as one town
export class TownGroup {
  constructor(towns) { this.towns = towns; this.people = towns.flatMap(t => t.people); }
  find(id) { for (const t of this.towns) { const v = t.find(id); if (v) return v; } return null; }
  talkTarget(P, yaw) {
    let best = null, bd = 1e9;
    for (const t of this.towns) { const v = t.talkTarget(P, yaw); if (!v) continue; const p = v.pos || v.at, d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  say(v, text, ms) { v.town.say(v, text, ms); }
  update(dt, hero, heroYaw, cam, barks) { for (const t of this.towns) t.update(dt, hero, heroYaw, cam, barks); }
}
