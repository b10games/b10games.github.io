// What the people of Neon City say, and the city's quests.
// The main road: Dr. Vesper Kade bottled the last of the Tree's light in Viridian Cells; one cell in a Heartline
// Relay lights a district again. She gives Sprig her last cell for the relay beside her lab, then sends her
// robot Byte along to listen for the other cells, scattered when the dark came. Light all eight relays, and
// something old at Antler Stadium wakes up.
// The jobs: Rook needs scrap to build Sprig a hoverboard (and, once AEGIS is free, its gravity core to make the
// board fly: Sparrow, see board.js), Pixel's racing drone is stuck on a roof, Old Sable
// shows Sprig a vision for three Holo Shards (a boy with a book, who could not bear for anything to end),
// Officer Dex wants the wandering machine gangs cleared, and Professor Marrow is looking for three stones of the
// village that stood here eleven thousand years ago (Mossbrook), and has a very old drawing to show Sprig.
import './city_story.js';   // (the first city quest, 'neon', leads on to these)
import { NAMES, LINES, TALK, MORE_BARKS, has, take } from './story.js';
import { QUESTS, campWith } from './quests.js';
import { RELAY_IDS } from '../world/city_relays.js';
import { RINGS, VESPER_BEST, fmtTime } from './skyrings.js';

const Q = g => g.quests;
const near = (g, x, z, r) => Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < r;
const npc = (id) => Object.assign((g) => { const v = g.town && g.town.find && g.town.find(id); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; }, { who: id });      // (who: they wait there for Sprig, npc.js)
const lit = g => RELAY_IDS.filter(id => g.prog.relays && g.prog.relays[id]).length;
const relayAt = (id) => (g) => { const R = g.era.relays && g.era.relays[id]; return R ? [R.x, R.z, R.gy + 11] : null; };
const campAt = (id) => (g) => { const c = g.spawner && g.spawner.camps.find(c => c.id === id); return c ? [c.x, c.z] : null; };
const cleared = (g, id) => !!(g.prog.cleared && g.prog.cleared[id]);
const thingAt = (id) => (g) => { const t = g.town && g.town.find && g.town.find(id); return t ? [t.pos.x, t.pos.z, t.pos.y + 2] : null; };
// the nearest Viridian Cell: one lying about in the city, or the one the Sentinel of Amber Yards carries (held)
function nextCell(g) {
  const P = g.player.pos, R = g.restore || {}; let best = null, bd = 1e9;
  for (const c of R.cells || []) { if (c.flyT !== undefined || c.gone) continue; const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d < bd) { bd = d; best = { pos: c.pos }; } }
  const q = R.carried && R.carried(); if (q && Math.hypot(q.x - P.x, q.z - P.z) < bd) best = { pos: q, held: true };
  return best;
}
const heldWords = g => { if (!g.era.relays || (g.prog.items.cell || 0) > 0) return ''; const c = nextCell(g); return c && c.held ? '. The *Sentinel* in *Amber Yards* is carrying one of the cells' : ''; };
// the way to the next relay: with a cell in hand the nearest dark relay (its guards first); else the nearest cell
function nextLight(g) {
  const E = g.era, P = g.player.pos; if (!E.relays) return null;
  if ((g.prog.items.cell || 0) > 0) {
    let best = null, bd = 1e9;
    for (const id of RELAY_IDS) { if (g.prog.relays && g.prog.relays[id]) continue; const R = E.relays[id], d = Math.hypot(R.x - P.x, R.z - P.z); if (d < bd) { bd = d; best = R; } }
    return best ? [best.x, best.z, best.gy + 11] : null;
  }
  const c = nextCell(g); return c ? [c.pos.x, c.pos.z, c.pos.y + 3] : null;
}
// which way, in words
function compass(dx, dz) { const a = (Math.atan2(dx, -dz) / (Math.PI * 2) * 8 + 8.5) % 8 | 0; return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][a]; }
const GANGS = ['city-rail', 'city-scrap', 'city-glitch'];
const gangsDone = g => GANGS.filter(id => cleared(g, id)).length;
const STONES = ['stone-well', 'stone-mill', 'stone-bridge'];
const stonesDone = g => STONES.filter(id => g.prog.flags[id]).length;

// ---------- the people ----------
Object.assign(NAMES, {
  vesper: { name: 'Dr. Vesper Kade', title: 'Inventor of the Heartlines', color: '#9dffc8' },
  byte: { name: 'Byte', title: 'Lab Robot', color: '#8ff0ff' },
  lin: { name: 'Lin', title: 'Lab Assistant', color: '#c8e8ff' }, otto: { name: 'Otto', title: 'Lab Assistant', color: '#ffe8c8' },
  juno: { name: 'Juno Vale', title: 'Noodle Cook', color: '#ff9ac0' },
  rook: { name: 'Rook', title: 'Mechanic', color: '#ffc87a' },
  sable: { name: 'Old Sable', title: 'Fortune-teller', color: '#d8b8ff' },
  pixel: { name: 'Pixel', title: 'Racer (in training)', color: '#9fe8ff' },
  mei: { name: 'Mei', title: 'Holo Trinkets', color: '#c8f4ff' }, fern: { name: 'Fern', title: 'Flower Seller', color: '#b8ffc0' },
  taro: { name: 'Taro', title: 'Bubble Tea', color: '#e0c8ff' }, kip: { name: 'Kip', title: 'Skewers', color: '#ffe08a' }, gus: { name: 'Gus', title: 'Parts & Pieces', color: '#c8d8ff' },
  dex: { name: 'Officer Dex', title: 'City Patrol', color: '#a8c8ff' },
  marrow: { name: 'Professor Ilsa Marrow', title: 'Historian', color: '#e8d8b8' },
  quill: { name: 'Quill', title: 'Street Musician', color: '#ffc8a8' }, basil: { name: 'Basil', color: '#e0e8d0' }, nova: { name: 'Nova', color: '#ffc0d8' }, juniper: { name: 'Juniper', color: '#c8ffd0' },
  cf1: { name: 'Zia', color: '#ffd0e0' }, cf2: { name: 'Bram', color: '#c8d8ff' }, cf3: { name: 'Lumi', color: '#fff0c0' }, cf4: { name: 'Odo', color: '#d8ffd0' },
  'stone-well': { name: 'Old Well Stone', color: '#c8f0c8' }, 'stone-mill': { name: 'Old Mill Stone', color: '#c8f0c8' }, 'stone-bridge': { name: 'Old Bridge Stone', color: '#c8f0c8' },
  zippy: { name: 'Zippy', color: '#ffc87a' },
  aegis: { name: 'AEGIS', title: 'Guardian of Neon City', color: '#8ff0ff' }
});

// ---------- the noodle bar ----------
const PARTS = { circuit: 5, scrap: 4, holoshard: 6 };
// (what a job still needs is kept back)
const KEEP = { scrap: ['parts', 4], holoshard: ['fortune', 3] };
function buy(g, id, price) {
  if (g.prog.amber < price) { g.shopMsg = `Ah, sweetpea, you're a few Amber short. The machines out there drop all sorts of bits. Bring me some and we'll call it even.`; g.bus.emit('nope'); return; }
  g.prog.amber -= price; g.prog.items[id] = (g.prog.items[id] || 0) + 1; g.hud.item(id, 1); g.bus.emit('buy');
  g.shopMsg = [`Hot and fresh! What else?`, `Careful, it's spicy. Anything else?`, `Slurp responsibly! What else, sweetpea?`][Math.floor(Math.random() * 3)];
}
function sellParts(g) {
  let n = 0;
  for (const id in PARTS) {
    let k = g.prog.items[id] || 0; const kp = KEEP[id];
    if (kp) { const st = Q(g).state(kp[0]); if (st !== -1 && st !== 'done') k = Math.max(0, k - kp[1]); }
    if (k > 0) { n += k * PARTS[id]; g.prog.items[id] -= k; }
  }
  g.prog.amber += n; if (n) g.bus.emit('buy');
  g.shopMsg = n ? `Circuits, plating, little cubes of frozen light... my cousin Gus pays well for these, and I pass it on. Here: *${n} Amber*.` : `Nothing I can pass on, sweetpea. The machines drop circuits and plating and holo shards when you knock the glitch out of them.`;
}
const canSell = g => Object.keys(PARTS).some(id => (g.prog.items[id] || 0) > 0);
const SHOP = (last) => [
  { t: 'A Noodle Bowl (*12 Amber*)', n: 'juno_res', do: g => buy(g, 'noodles', 12) },
  { t: 'A Dew Tonic (*15 Amber*)', n: 'juno_res', do: g => buy(g, 'dew', 15) },
  { t: 'Sell what the machines dropped', n: 'juno_res', do: sellParts, if: canSell },
  { t: last, n: 'juno_bye' }
];

// ---------- Byte's hints ----------
function byteHint(g) {
  const L = lit(g), cells = (g.restore && g.restore.cells || []).filter(c => c.flyT === undefined), P = g.player.pos;
  if (L >= 8) return `*Bip-bip-bweeee!* (BYTE'S SCREEN: GRID 100%. ALL HEARTLINES GREEN. BYTE IS VERY HAPPY.)`;
  if ((g.prog.items.cell || 0) > 0) return `*Bwip!* (BYTE'S SCREEN: CELL IN BAG. FIND A DARK RELAY. ${8 - L} LEFT.)`;
  if (!cells.length) return `*Bweee...?* (BYTE'S SCREEN: NO HUM NEARBY. THE MACHINES MAY BE CARRYING ONE.)`;
  let best = null, bd = 1e9; for (const c of cells) { const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d < bd) { bd = d; best = c; } }
  const dir = compass(best.pos.x - P.x, best.pos.z - P.z), up = best.pos.y - P.y > 8 ? ' UP HIGH' : best.pos.y - P.y < -4 ? ' DOWN LOW' : '';
  return `*Bip... bip... bip!* (BYTE'S SCREEN: NEAREST CELL ${Math.round(bd / 10) * 10} M ${dir.toUpperCase()}${up}.)`;
}

Object.assign(LINES, {
  // ---------- Dr. Vesper Kade ----------
  ves_0: { t: `Byte, look! A visitor! A small green visitor with a... is that a leaf? A real leaf? Growing out of your head?`, n: 'ves_1' },
  ves_1: { t: `Sorry, sorry. Dr. Vesper Kade. I build things. That spire over there, the Heartlines, the relays... most of the city's glowing bits, really. Or they were glowing.`, c: [{ t: 'I came through the Green Door.', n: 'ves_2a' }, { t: 'What happened to the light?', n: 'ves_2b' }] },
  ves_2a: { t: `The Door? The old Door in the plaza? It's been a lump of dead wood for as long as anyone remembers. ...Unless you're not from now. Oh. Oh my. You're not from now, are you?`, n: 'ves_3' },
  ves_2b: { t: `That's the question! For eleven thousand years the Tree's light ran down the Heartlines into every street. Then one night last spring it went out. Just like that. As if someone had cut a thread.`, n: 'ves_3' },
  ves_3: { s: 'me', t: `I'm from long ago. Someone stole the Heart of the Time Tree, in my time. They call him the Dark King.`, n: 'ves_4' },
  ves_4: { t: `Stolen... in the past. Then the dark here is an echo, travelling forward through time! That fits. That fits everything! Byte, write that down!`, n: 'ves_4b' },
  ves_4b: { s: 'byte', t: `*Bip-bwee!* (BYTE'S SCREEN: WRITING IT DOWN.)`, n: 'ves_5' },
  ves_5: { t: `Listen. Before the light died, I caught some of it: the last green sap the Tree gave, sealed in glass. *Viridian Cells*, I call them. One cell in a *Heartline Relay*, and a whole district lights up again.`, n: 'ves_6' },
  ves_6: { t: `Here, take this one. It's my last. The *Kade Labs Relay* stands just round the dome. Only... the machines have gone strange since the dark came. *Glitch Drones* are nesting round it.`, n: 'ves_7', do: g => { if (!g.prog.flags.vesperCell && g.restore && g.restore.give) g.restore.give(); } },
  ves_7: { t: `You look like you can handle a sword. Is that a sword? It's a leaf. A leaf-sword. Marvellous. Mind their lasers, they sweep!`, do: g => Q(g).advance('cells', 'vesper') },
  ves_w: { t: g => cleared(g, 'city-labs-a') ? `The drones are gone! Now plug the cell into the relay, the socket faces the Tree. Press it in firmly, it likes to be pressed firmly.` : `The relay's just round the dome, past the cell rack. Watch the drones' lasers: when the pink line locks on, move!` },
  ves_b0: { t: `You did it! Look at the screen, Sprig: the first Heartline is green! Do you know how long I've waited to see that?`, n: 'ves_b1' },
  ves_b1: { t: `Seven more relays. Seven more districts. But that was my last cell. When the dark came, the rest were scattered: carried off by the machines, dropped in the strangest places.`, n: 'ves_b2' },
  ves_b2: { t: `Byte can hear a cell's hum from a long way off. Byte, would you go with Sprig? ...He says yes. He says it very dramatically, but it's a yes.`, n: 'ves_b3', do: g => { g.prog.flags.byteJoined = 1; } },
  ves_b3: { s: 'byte', t: `*Bip-bip-BWEEEE!* (BYTE'S SCREEN: ADVENTURE MODE: ON.)`, n: 'ves_b4' },
  ves_b4: { t: `Talk to him when you want a hint. And Sprig... thank you. Whatever you are, whenever you're from.`, do: g => Q(g).advance('cells', 'back') },
  ves_h0: { t: `All eight! The whole city is humming with the Tree's light again. Listen... you can hear it in the walls.`, n: 'ves_h1' },
  ves_h1: { t: `But something's wrong at *Antler Stadium*. The city's old guardian machine, *AEGIS*, has been asleep under the field for a hundred years. When the last relay lit, it woke.`, n: 'ves_h2' },
  ves_h2: { t: `And its eyes are violet, Sprig. The same violet as the dark. Whatever took the Heart... I think it left something of itself inside AEGIS. Be careful.`, n: 'ves_l0', do: g => { g.prog.flags.aegisAwake = 1; Q(g).advance('heartlines', 'vesper'); if (Q(g).state('lark') === -1) Q(g).start('lark'); } },
  ves_a0: { t: `You fought AEGIS? And you're in one piece? Byte, check Sprig for dents. ...No dents. Marvellous.`, n: 'ves_a1' },
  ves_a1: { s: 'me', t: `The Gloom is gone from it. And it showed me something: the Dark King, a hundred years ago, stepping out of the Time Tree.`, n: 'ves_a2' },
  ves_a2: { t: `Out of the Tree? Then he isn't only in your time, Sprig. He walks through time the way you do. Through the Tree's own doors.`, n: 'ves_a3' },
  ves_a3: { t: `"If time stops, nothing ever has to end." ...That isn't what a villain says. That's what someone says when they're frightened.`, n: 'ves_a4' },
  ves_a4: { t: `And he looked up at the sky, you said? Then whatever he's afraid of began a very long time ago. Somewhere above the clouds. Year zero, maybe. The very first days.`, n: 'ves_a5' },
  ves_a5: { t: `Go and find out, Sprig. And take care of that gravity core. Rook will cry when he sees it. Happy crying.`, do: g => { Q(g).advance('aegis', 'vesper'); if (Q(g).state('board') === -1 && !g.prog.flags.hoverboard) Q(g).start('board'); } },
  // the Lark, her old flying car
  ves_l0: { t: g => `${Q(g).state('aegis') === 'done' ? 'Oh! Sprig, one more thing.' : 'One more thing, before the stadium.'} See the pad out by the yard? The car on it is mine. *The Lark*. Fastest thing in the sky, once.`, n: 'ves_l1' },
  ves_l1: { t: `She ran on the Heartlines. When the light died she dropped onto her pad like a sleepy pigeon, and she hasn't stirred since.`, n: 'ves_l2' },
  ves_l2: { t: `But with the grid back... she might just wake. Here, her key. Put it in her nose and Byte will do the rest. He likes doing the rest.`, n: 'ves_l3', do: g => { g.prog.flags.larkKey = 1; g.prog.items.larkkey = Math.max(1, g.prog.items.larkkey || 0); } },
  ves_l3: { s: 'byte', t: `*Bzzt-bip!* (BYTE'S SCREEN: ZAP READY.)`, n: 'ves_l4' },
  ves_l4: { t: `If she flies, take her out over *Glimmer Bay*. My old test course is still out there: six *Sky Rings*. My best is thirty-four seconds, and I built her, so I'm allowed to be good.`, do: g => { if (Q(g).on('lark', 'talk')) Q(g).advance('lark', 'talk'); } },
  ves_r0: { t: g => { const b = g.prog.ringBest || 0; return b && b < VESPER_BEST ? `You flew my rings in *${fmtTime(b)}*? That's faster than me! Byte, are you recording this? ...Of course you are.` : `You flew my rings! *${fmtTime(b)}*. My best is still thirty-four seconds. Not that I'm counting. I'm counting.`; }, n: 'ves_r1' },
  ves_r1: { t: `She's yours now, Sprig. Press *C* anywhere in the city and she'll come down to you. She always comes. She's a good girl.`, do: g => { if (Q(g).on('lark', 'back')) Q(g).advance('lark', 'back'); } },
  ves_idle: { t: g => { const n = lit(g); return n >= 8 ? [`The grid is at a hundred percent. I keep checking. It's still a hundred. I might cry.`, `Byte sends me little reports. Mostly about pigeons.`][Math.floor(g.t / 9) % 2] : [`The Heartline Grid is at ${Math.round(n / 8 * 100)}%. Every relay you light, the screen gets greener.`, `A Viridian Cell hums at a very particular note. B-flat, I think. Byte can hear it through walls.`, `Did you know the Tree here is eleven thousand years older than yours? Its bark is silver now. Still the same Tree, though.`][Math.floor(g.t / 9) % 3]; } },
  // ---------- Byte ----------
  byte_0: { t: `*Bip?* (BYTE'S SCREEN: WHO ARE YOU?) *Bwip-bwip.* (BYTE'S SCREEN: YOU SMELL LIKE TREES.)` },
  byte_h: { t: g => byteHint(g) },
  // ---------- Lin and Otto ----------
  lin_0: { t: g => lit(g) ? `The grid readings are climbing! Dr. Kade hasn't slept. Well, she never sleeps, but now she has a reason.` : `Shh, I'm watching the grid. It's... all violet. Still. It's been violet for a year.` },
  otto_0: { t: `These crates are full of empty cell glass. Dr. Kade says one day we'll fill them all. I carry them about so they feel useful.` },
  // ---------- Juno Vale, the noodle bar ----------
  juno_0: { t: `Welcome to Juno's! Best noodles on Lumen Row, which makes them the best in the city, which makes them the best in... time? You look like you've come a long way, sweetpea.`, n: 'juno_shop' },
  juno_shop: { t: g => g.shopMsg || `What'll it be?`, c: SHOP(`What is this place?`) },
  juno_res: { t: g => g.shopMsg, c: SHOP(`That's all, thanks.`) },
  juno_bye: { t: g => g.shopMsg === null || !g.shopMsg ? `Lumen Row! The night market. They say this street's older than the city. There was a village here once, with a well right about where my pots are. Ask Professor Marrow in the plaza, she knows all about it.` : `Come back hungry!`, after: g => { g.shopMsg = null; } },
  // ---------- Rook ----------
  rook_0: { t: `Hold still. ...Huh. You're not a machine. Shame. I'd have fixed you up lovely.`, n: 'rook_1' },
  rook_1: { t: `Rook. I fix things. Hoverbikes, toasters, robot dogs that bite. Since the dark came I've got more broken things than parts to fix them with.`, n: 'rook_2' },
  rook_2: { t: `Tell you what. Bring me *Scrap Plating*, four plates, off those *Scrap Hounds* that prowl the yards and the park. Do that, and I'll build you something that'll make you the fastest bean in this city.`, c: [{ t: 'Deal!', n: 'rook_3' }, { t: 'Maybe later.' }] },
  rook_3: { t: `Good. Four plates. They're under the Hounds' armour, so you'll have to knock it loose. Mind the teeth, they jump.`, do: g => Q(g).start('parts') },
  rook_wait: { t: g => `${Math.min(4, g.prog.items.scrap || 0)} of four plates. The Hounds crouch before they jump: when you see the ring on the ground, get out of it.` },
  rook_done: { t: `Ha! Look at these! Good thick plate. Right...`, n: 'rook_done2', do: g => { take(g, 'scrap', 4); Q(g).advance('parts', 'back'); g.prog.flags.rookBoard = 1; } },
  rook_done2: { if: g => !has(g, 'gravcore', 1), else: 'rook_core0', t: `A hoverboard needs a heart, see, something to make it float. I haven't got one yet. When this city's lights are all back on, come and find me. It'll be ready.` },
  // the gravity core: Sparrow
  rook_core0: { t: `Is that... is that a *gravity core*? AEGIS's own? It gave you this? ...Don't look at me. I've got oil in my eye.`, n: 'rook_core1' },
  rook_core1: { t: `Feel that hum, bean. A core like this held up a machine the size of a tower. It wants to fly. It's been wanting to fly for twelve thousand years.`, n: 'rook_core2' },
  rook_core2: { t: `Give it here. The board's been waiting on my bench all year. Ten seconds. Don't blink.`, after: (g, who) => { if (g.riding && g.riding.build) g.riding.build(who); } },
  rook_core3: { t: `There. Light as a feather, quick as a spark. I'm calling her *Sparrow*. Small things fly best. ...Huh. Now where did I hear that?`, n: 'rook_core4' },
  rook_core4: { t: `Press *H* and she's under your feet. *Shift* to boost. Hold *Space* and let go to leap, and hold it again to float down. She skims water too, so the canals are yours now.`, n: 'rook_core5' },
  rook_core5: { t: `Bring her back in one piece. Or a few pieces. I can work with a few pieces.` },
  rook_board: { t: g => [`How's Sparrow flying? If she pulls to the left, that's the core. It likes to wave at the stadium.`, `Boost into a hard turn and she'll slide. That's not a fault, that's style.`, `Pixel keeps asking me for a board of his own. After what happened to his brother's? When he's taller.`][Math.floor(g.t / 9) % 3] },
  rook_idle: { t: g => g.prog.flags.rookBoard ? `The board's coming along. It just needs a heart. Light the city up, and I'll find one.` : [`Clang, clang. Don't mind me.`, `Everything breaks. That's good news, if you fix things.`][Math.floor(g.t / 9) % 2] },
  // ---------- Old Sable ----------
  sable_0: { t: `Sit, little traveller. I have been waiting for you. ...No, truly. I saw you in the smoke three nights ago: a green bean, a red scarf, a road that runs through time.`, n: 'sable_1' },
  sable_1: { t: `But the smoke grows thin since the light went out. Bring me three *Holo Shards*, the frozen light the *Holo-Wisps* leave behind, and I will show you what the smoke has shown me.`, c: [{ t: 'I\'ll find them.', n: 'sable_2' }, { t: 'I don\'t believe in fortunes.', n: 'sable_1b' }] },
  sable_1b: { t: `Neither did I, at your age. And yet here you are, eleven thousand years from home. Three shards. The Wisps blink about by the bay and in the Lowlines.`, do: g => Q(g).start('fortune') },
  sable_2: { t: `The Wisps blink about by the bay and in the Lowlines. Strike when they appear beside you, before they burst.`, do: g => Q(g).start('fortune') },
  sable_wait: { t: g => `${Math.min(3, g.prog.items.holoshard || 0)} of three shards. The smoke is patient. So am I.` },
  sable_v0: { t: `Ah. Give them here...`, n: 'sable_v1', do: g => { take(g, 'holoshard', 3); } },
  sable_v1: { t: `Look into the light with me. ...I see a boy. A small green boy with a book, high on an island in the clouds. He writes everything down. Every leaf. Every wind.`, n: 'sable_v2' },
  sable_v2: { t: `He loves the Tree so very much. He cannot bear for anything to end. Not one leaf. Not one day.`, n: 'sable_v3' },
  sable_v3: { t: `Now he is older. His book is black. He wears a crown of thorns, and in his hands he holds something that beats... like a heart.`, n: 'sable_v4' },
  sable_v4: { t: `...The smoke is gone. Whoever he is, little one, he is closer to you than you think.`, c: [{ t: 'Orin...?', n: 'sable_v5', if: g => !!g.prog.flags.metOrin }, { t: 'Thank you, Sable.', n: 'sable_v6' }] },
  sable_v5: { t: `A name. Names are heavy things. Carry it carefully.`, n: 'sable_v6' },
  sable_v6: { t: `Go on. The future is not written yet. Not all of it.`, do: g => { g.prog.flags.sableVision = 1; Q(g).advance('fortune', 'back'); } },
  sable_idle: { t: g => g.prog.flags.sableVision ? [`The boy with the book... I dream of him now. He is always writing.`, `The smoke says you are braver than you think. The smoke is usually right.`][Math.floor(g.t / 9) % 2] : `The smoke is restless tonight.` },
  // ---------- Pixel ----------
  pixel_0: { t: `Are you a racer? You look fast. You've got a racing scarf and everything!`, n: 'pixel_1' },
  pixel_1: { t: `I'm gonna race at Antler Stadium when I'm big. I practise every day with Zippy, my racing drone. Except... yesterday Zippy went all wobbly and violet and flew up, up, UP, onto a roof.`, n: 'pixel_2' },
  pixel_2: { t: `Can you get her down? The *grav-lifts* go up to the roofs, there's one just near the market. Please? She's orange! With pink rotors!`, c: [{ t: 'I\'ll find Zippy.', n: 'pixel_3' }, { t: 'Not right now.' }] },
  pixel_3: { t: `YES! Thank you thank you thank you! Stand in the green light at the bottom of a lift and it carries you right up!`, do: g => Q(g).start('zippy') },
  pixel_wait: { t: `Zippy's on a roof near the market, I saw her go! Take a grav-lift up. Stand in the green light!` },
  pixel_done: { t: `ZIPPY! You found her! Look, she's blinking at me! You're the best racer EVER.`, n: 'pixel_done2', do: g => Q(g).advance('zippy', 'back') },
  pixel_done2: { t: `Here, have my lucky Amber. I was saving it for racing gloves, but you deserve it more. ...I'll still get the gloves. One day.` },
  pixel_idle: { t: g => [`Vrrrrooom! Zippy and me are practising cornering.`, `When I'm big I'll race at the stadium and everyone will shout PIXEL! PIXEL!`, (g.prog.flags.hoverboard ? `Is that SPARROW? Rook let you have SPARROW? When I'm taller I'm getting one. With flames painted on.` : `Have you ever ridden a hoverboard? Rook makes the best ones. He made one for my brother. It exploded. But a good explode.`)][Math.floor(g.t / 9) % 3] },
  // ---------- the stall keepers ----------
  mei_0: { t: `Holo trinkets! This one shows the city a thousand years ago. Same towers. People never change their minds about towers.` },
  fern_0: { t: g => lit(g) >= 8 ? `The park's blooming again! Real flowers, everywhere! I'll have to find a bigger stall.` : `Real flowers! Grown in real soil! There's only one place they'll grow in this whole city: Rootwood Park, under the giant trees. Well... they used to grow, before the dark.` },
  taro_0: { t: `Bubble tea! Glow-berry, sky-melon, and plain, for people with no imagination. The bubbles light up. That's not a joke, they really do.` },
  kip_0: { t: `Skewers! Hot off the grill! The grill's the only thing on this street that glowed right through the dark, and that's because it's on fire.` },
  gus_0: { t: `Parts and pieces. Bolts, gears, a left-handed sprocket. If it's broken, I've got a bit of it.` },
  // ---------- Officer Dex ----------
  dex_0: { t: `Halt! ...Oh. You're a bean. Sorry. Everyone's a bit jumpy since the lights went out. Officer Dex, City Patrol. Well. What's left of it.`, n: 'dex_1' },
  dex_1: { t: `Three gangs of glitched machines wander the city: one round the *old rail yard*, one in the *scrap heaps* west of the plaza, and a pack of rogue units east of Downtown. The patrol's down to me and a broken scooter.`, c: [{ t: 'I\'ll clear them out.', n: 'dex_2' }, { t: 'Good luck with that.' }] },
  dex_2: { t: `Ha! I like you. Break up all three gangs and the patrol owes you. The map shows where they've been seen.`, do: g => Q(g).start('patrol') },
  dex_wait: { t: g => `${gangsDone(g)} of three gangs broken up. Keep at it, deputy. I'm calling you deputy now.` },
  dex_done: { t: `All three? You're a one-bean patrol! Here, from the patrol's emergency fund. Don't tell the chief. There is no chief. Don't tell him anyway.`, do: g => Q(g).advance('patrol', 'back') },
  dex_idle: { t: g => lit(g) ? `The streets feel safer with the lights back. Even the pigeons look less nervous.` : `Move along, citizen. Nicely. Please.` },
  // ---------- Professor Ilsa Marrow ----------
  mar_0: { t: `Ah! A visitor who looks up at the Tree instead of down at their feet. Professor Ilsa Marrow, historian. I study what was here before the city.`, n: 'mar_1' },
  mar_1: { t: `Did you know there was a village here, once? Eleven thousand years ago: round houses, a mill, a well, a little stone bridge. The oldest stories call it *Mossbrook*.`, c: [{ t: 'Mossbrook? That\'s my home!', n: 'mar_2a' }, { t: 'Tell me more.', n: 'mar_2' }] },
  mar_2a: { t: `Your... home? My dear bean, Mossbrook is older than the oldest tower. Unless... no. No, that's impossible. Isn't it?`, n: 'mar_2' },
  mar_2: { t: `Three of its stones still stand in the city, if you know where to look: the *well stone* by Lumen Row, the *mill stone* by the pond in Rootwood Park, the *bridge stone* down in the Lowlines. People say that if you touch them, they remember.`, c: [{ t: 'I\'ll find them.', n: 'mar_3' }, { t: 'Maybe another time.' }] },
  mar_3: { t: `Marvellous! Come back and tell me what they remember. I have been waiting forty years for someone to ask.`, do: g => Q(g).start('beneath') },
  mar_wait: { t: g => `${stonesDone(g)} of three stones. The well, the mill, the bridge. The leaf carved on each one glows when you're close.` },
  mar_d0: { t: `You found all three? And they... spoke to you? Then let me show you something I have never shown anyone.`, n: 'mar_d1', do: g => Q(g).advance('beneath', 'back') },
  mar_d1: { t: `This is the oldest page in the city's archive. A child's drawing: a little green bean with a red scarf, standing in front of the Tree. Underneath, in letters eleven thousand years old: *SPRIG, WHO WOKE THE TREE.*`, n: 'mar_d2' },
  mar_d2: { t: `...Sprig. That's what they call you, isn't it? Oh, my. Oh my, my, my.`, do: g => { g.prog.flags.marrowPage = 1; } },
  mar_idle: { t: g => g.prog.flags.marrowPage ? `I keep looking at the drawing, and then at you. Then at the drawing again. History is going to need a footnote.` : [`Fascinating. Eleven thousand years of roots under our feet.`, `The Tree remembers everything, you know. Every leaf it ever grew.`][Math.floor(g.t / 9) % 2] },
  // ---------- the stones ----------
  st_well: { t: `The stone is warm. For a moment you hear a bucket splash, and children laughing. *...the well in Mossbrook's square, where Pip and Posy play tag...*`, do: g => { g.prog.flags['stone-well'] = 1; g.bus.emit('memory'); } },
  st_mill: { t: `You hear the creak of a water wheel, and someone humming over the flour. *...Oswin's mill, its wheel turning in the brook...*`, do: g => { g.prog.flags['stone-mill'] = 1; g.bus.emit('memory'); } },
  st_bridge: { t: `Footsteps on old boards, and the brook running underneath. *...the little bridge, where Old Fennick sits with his rod and says shh...*`, do: g => { g.prog.flags['stone-bridge'] = 1; g.bus.emit('memory'); } },
  st_plain: { t: `An old, old stone, worn smooth by eleven thousand years of rain. A leaf is carved on it.` },
  st_again: { t: `The stone is quiet now. It has told you what it remembers.` },
  // ---------- AEGIS ----------
  aegis_0: { s: 'aegis', t: `...SYSTEMS... CLEAR. The violet is gone. I can see my city again. All of it. Green.`, n: 'aegis_1' },
  aegis_1: { s: 'aegis', t: `You are the small green one who walked onto my field. I struck at you. I am sorry. The Gloom was in my core, and it wanted only one thing: to keep everyone out.`, n: 'aegis_2' },
  aegis_2: { s: 'aegis', t: `For a hundred years I slept under this field. Not because my makers wished it. Because *he* did. My eye recorded him. Look.`, n: 'aegis_3', do: g => g.boss && g.boss.memory && g.boss.memory(true) },
  aegis_3: { s: 'aegis', t: `He stepped out of the Time Tree itself, through a door of green light. A crown of thorns. A black book. In his hands, something that beat like a heart.`, n: 'aegis_4' },
  aegis_4: { s: 'aegis', t: `I raised my shield and asked his name. He did not answer me. He spoke to the Tree instead. I kept his words:`, n: 'aegis_5' },
  aegis_5: { s: 'aegis', t: `*"Forgive me. I will keep you safe. If time stops, nothing ever has to end."*`, n: 'aegis_6' },
  aegis_6: { s: 'aegis', t: `Then he opened his book and read one word, and I slept. Before my eye closed, he looked up. Not at my city. At the sky. As if something were waiting for him above the clouds.`,
    c: [{ t: 'The Dark King...', n: 'aegis_7a' }, { t: 'Orin?', n: 'aegis_7b', if: g => !!g.prog.flags.sableVision || !!g.prog.flags.metOrin }] },
  aegis_7a: { s: 'aegis', t: `That is what your people call him? It suits his crown. It does not suit his voice. His voice was... sad.`, n: 'aegis_8' },
  aegis_7b: { s: 'aegis', t: `A name. My records have no Orin. But you said it the way one says the name of a friend. Be careful, small one.`, n: 'aegis_8' },
  aegis_8: { s: 'aegis', t: `My makers built me to keep this city safe. I failed them once. I will not fail again. Take this: my spare *gravity core*. It is what keeps me floating.`, n: 'aegis_9',
    do: g => { g.boss && g.boss.memory && g.boss.memory(false); if (!g.prog.flags.gravcore) { g.prog.flags.gravcore = 1; g.prog.items.gravcore = (g.prog.items.gravcore || 0) + 1; g.hud.item('gravcore', 1); g.bus.emit('pickup'); } } },
  aegis_9: { s: 'aegis', t: `A mechanic could make something wonderful with it. Go well, Keeper. While I stand, no machine will trouble this field again.`, do: g => { g.prog.flags.aegisMemory = 1; Q(g).advance('aegis', 'listen'); } },
  aegis_idle: { s: 'aegis', t: g => { const L = [`All districts: green. All machines: calm. I check every hour. I like checking.`, `The children play on my field again. They climb on my skirt. I allow it.`, g.prog.flags.hoverboard ? `Your board is a good use for my core. Rook is a good mechanic. He talks to the bolts.` : `My core is in good hands with you. A mechanic could make it fly. Small things fly best.`]; return L[Math.floor((g.t || 0) / 9) % L.length]; } },
  // ---------- Zippy ----------
  zip_0: { t: `A little orange racing drone, its pink rotors bent. Its eye blinks when you pick it up. *Bzz?*`, do: g => { g.prog.flags.zippyFound = 1; Q(g).advance('zippy', 'find'); g.bus.emit('pickup'); } },
  // ---------- everyone else ----------
  cityfolk_0: { t: g => cityFolkLine(g) },
  quill_0: { t: `I play the old songs. The really old ones. There's one about a little bean who walked through time... why are you looking at me like that?` },
  basil_0: { t: g => lit(g) >= 8 ? `I can read by the Tree's light again. At my age, that's a miracle. Thank you, whoever you are.` : `When I was a sprout, the Tree glowed so bright you could read by it at midnight. I'd like to see that again before I go.` },
  nova_0: { t: `Can't stop! Training! ...Okay, I can stop. Hi. Bye! Training!` },
  juniper_0: { t: `Do you think the fish in the fountain miss the light too? I tell them it's coming back. I don't know if they believe me.` }
});

function cityFolkLine(g) {
  const n = lit(g);
  const L = n >= 8 ? [`Every street's green again! My grandad's been crying all morning. Happy crying.`, `They say a little bean did it. A little green bean with a sword. That can't be right.`, `The pigeons are glowing. I'm not complaining.`]
    : n > 0 ? [`The lights came back over at Kade Labs! My cousin saw it with her own eyes!`, `Have you seen the green beams? Someone's lighting the relays!`, `${n} relay${n > 1 ? 's' : ''} lit, they're saying on the news. ${n > 1 ? 'They\'re' : 'It\'s'} green, like the old stories.`]
      : [`The machines went funny when the lights died. My toaster growls at me now.`, `Have you seen the Tree? It used to glow. It used to glow all night.`, `Don't go near the drones. They've gone violet.`, `The trains still run. Nobody knows who's driving them.`];
  return L[Math.floor(g.t / 7 + g.player.pos.x) % L.length | 0] || L[0];
}

// where a conversation starts
Object.assign(TALK, {
  vesper: g => { const q = Q(g); if (q.state('cells') === -1 && q.state('neon') === 'done') q.start('cells'); if (q.on('aegis', 'vesper')) return 'ves_a0'; if (q.on('lark', 'talk')) return 'ves_l0'; if (q.on('lark', 'back')) return 'ves_r0';
    if (q.on('cells', 'vesper')) return 'ves_0'; if (q.on('cells', 'drones') || q.on('cells', 'plug')) return 'ves_w'; if (q.on('cells', 'back')) return 'ves_b0';
    if (q.on('heartlines', 'vesper')) return 'ves_h0'; return 'ves_idle'; },
  byte: g => g.prog.flags.byteJoined ? 'byte_h' : 'byte_0',
  lin: () => 'lin_0', otto: () => 'otto_0',
  juno: () => 'juno_0',
  rook: g => { const q = Q(g); if (q.state('parts') === -1) return 'rook_0'; if (q.state('parts') !== 'done') { if (has(g, 'scrap', 4)) { if (q.on('parts', 'find')) q.advance('parts', 'find'); return 'rook_done'; } return 'rook_wait'; } if (!g.prog.flags.hoverboard && has(g, 'gravcore', 1)) return 'rook_core0'; return g.prog.flags.hoverboard ? 'rook_board' : 'rook_idle'; },
  sable: g => { const q = Q(g); if (q.state('fortune') === -1) return 'sable_0'; if (q.state('fortune') !== 'done') { if (has(g, 'holoshard', 3)) { if (q.on('fortune', 'find')) q.advance('fortune', 'find'); return 'sable_v0'; } return 'sable_wait'; } return 'sable_idle'; },
  pixel: g => { const q = Q(g); if (q.state('zippy') === -1) return 'pixel_0'; if (q.on('zippy', 'back')) return 'pixel_done'; if (q.state('zippy') !== 'done') return 'pixel_wait'; return 'pixel_idle'; },
  mei: () => 'mei_0', fern: () => 'fern_0', taro: () => 'taro_0', kip: () => 'kip_0', gus: () => 'gus_0',
  dex: g => { const q = Q(g); if (q.state('patrol') === -1) return 'dex_0'; if (q.on('patrol', 'back')) return 'dex_done'; if (q.state('patrol') !== 'done') return 'dex_wait'; return 'dex_idle'; },
  marrow: g => { const q = Q(g); if (q.state('beneath') === -1) return 'mar_0'; if (q.on('beneath', 'back')) return 'mar_d0'; if (q.state('beneath') !== 'done') return 'mar_wait'; return 'mar_idle'; },
  'stone-well': g => g.prog.flags['stone-well'] ? 'st_again' : Q(g).state('beneath') === -1 ? 'st_plain' : 'st_well',
  'stone-mill': g => g.prog.flags['stone-mill'] ? 'st_again' : Q(g).state('beneath') === -1 ? 'st_plain' : 'st_mill',
  'stone-bridge': g => g.prog.flags['stone-bridge'] ? 'st_again' : Q(g).state('beneath') === -1 ? 'st_plain' : 'st_bridge',
  zippy: () => 'zip_0',
  aegis: g => g.prog.flags.aegisMemory ? 'aegis_idle' : 'aegis_0',
  quill: () => 'quill_0', basil: g => g.era && g.era.id !== 'city' ? 'folk_0' : 'basil_0', nova: () => 'nova_0', juniper: () => 'juniper_0'
});
for (const id of ['cf1', 'cf2', 'cf3', 'cf4']) TALK[id] = () => 'cityfolk_0';

// little things they say when Sprig walks past
Object.assign(MORE_BARKS, {
  vesper: g => Q(g).on('cells', 'vesper') ? ['You there! Yes, you, with the leaf!', 'Byte, is that... a visitor?'] : ['Marvellous. Marvellous!', 'Where did I put my screwdriver?', 'Byte, stop that.'],
  juno: () => ['Noodles! Hot noodles!', 'Slurp responsibly!', 'Extra spicy for the brave!'],
  rook: () => ['Hold this. No, the other end.', 'Clang! ...clang.', 'Who broke this? Oh. Me.'],
  sable: () => ['The smoke is restless...', 'Your future, little one? Only three shards...'],
  pixel: () => ['Vrrrrrooom!', 'Nyoooom! I\'m winning!', 'Watch me drift!'],
  mei: () => ['Holo trinkets! Pictures that move!'], fern: () => ['Real flowers! Smell them!'], taro: () => ['Bubble tea! The bubbles glow!'], kip: () => ['Skewers! Hot off the grill!'], gus: () => ['Parts! Pieces! Sprockets!'],
  dex: () => ['Move along, citizen. Nicely.', 'All quiet. Too quiet.'],
  marrow: () => ['Fascinating...', 'Eleven thousand years... hmm.'],
  quill: () => ['La la la... the bean who walked through time...', '♪ ...under the Tree, under the Tree... ♪'],
  juniper: () => ['Splash!', 'Hello, fishies!'], nova: () => ['Left, right, left, right!'], basil: () => ['Mm. Lovely day.'],
  byte: () => [],
  _city: g => lit(g) >= 8 ? ['The lights are back!', 'What a night!'] : ['Evening.', 'Watch out for the drones.', 'Strange times.']
});

// ---------- Neon City's quests ----------
Object.assign(QUESTS, {
  cells: { kind: 'main', era: 'city', title: 'The Viridian Cells', desc: 'Dr. Vesper Kade built the Heartline Relays that once carried the Tree\'s light through the city. She caught the last of that light in glass before it died.',
    steps: [
      { id: 'vesper', text: 'Talk to *Dr. Vesper Kade* outside *Kade Labs*', who: 'vesper', where: g => npc('vesper')(g) || [790, -600, 8] },
      { id: 'drones', text: 'Drive the *Glitch Drones* away from the *Kade Labs Relay*', where: g => campAt('city-labs-a')(g) || relayAt('relaylabs')(g), check: g => cleared(g, 'city-labs-a') },
      { id: 'plug', text: 'Plug the *Viridian Cell* into the *Kade Labs Relay* (E)', where: relayAt('relaylabs'), check: g => !!(g.prog.relays && g.prog.relays.relaylabs) },
      { id: 'back', text: 'Tell *Vesper* the relay is lit', where: npc('vesper') }
    ], reward: { amber: 80, items: { noodles: 2 } }, next: 'heartlines' },
  heartlines: { kind: 'main', era: 'city', title: 'Light the Heartlines', desc: 'Eight Heartline Relays carry the Tree\'s light to the districts of Neon City. Byte can hear a Viridian Cell\'s hum from a long way off; together you can find the rest.',
    steps: [
      { id: 'four', text: g => `Find Viridian Cells and light four *Heartline Relays* (${Math.min(4, lit(g))}/4)${heldWords(g)}`, where: nextLight, check: g => lit(g) >= 4 },
      { id: 'all', text: g => `Light all eight *Heartline Relays* (${lit(g)}/8)${heldWords(g)}`, where: nextLight, check: g => lit(g) >= 8 },
      { id: 'vesper', text: 'Tell *Vesper* the whole city is lit', where: npc('vesper') }
    ], reward: { amber: 200, items: { noodles: 3, dew: 2 } }, next: 'aegis' },
  aegis: { kind: 'main', era: 'city', title: 'The Guardian of Neon City', desc: 'AEGIS, the city\'s old guardian machine, woke under the field of Antler Stadium when the last relay was lit. Its eye burns violet: the Gloom is inside it.',
    steps: [
      { id: 'free', text: 'Free *AEGIS* from the Gloom in *Antler Stadium*', where: g => g.era.stadium ? [g.era.stadium.x, g.era.stadium.z, 30] : null, check: g => !!g.prog.flags.aegis },
      { id: 'listen', text: 'Talk to *AEGIS*', where: g => g.boss && g.boss.pos && g.prog.flags.aegis ? [g.boss.pos.x, g.boss.pos.z, 9.5] : null, check: g => !!g.prog.flags.aegisMemory },
      { id: 'vesper', text: 'Tell *Vesper* what AEGIS saw', where: npc('vesper') }
    ], reward: { amber: 300, items: { dew: 3, noodles: 2 } }, next: null },
  // ---------- jobs ----------
  parts: { kind: 'side', era: 'city', title: 'Spare Parts', giver: 'rook', desc: 'Rook the mechanic will build Sprig something fast, if Sprig brings him Scrap Plating from the Scrap Hounds.',
    steps: [
      { id: 'find', text: g => `Collect Scrap Plating from Scrap Hounds (${Math.min(4, g.prog.items.scrap || 0)}/4)`, where: campWith('hound'), check: g => (g.prog.items.scrap || 0) >= 4 },
      { id: 'back', text: 'Bring the plating to *Rook* on Lumen Row', where: npc('rook') }
    ], reward: { amber: 40, items: { noodles: 1 } } },
  board: { kind: 'side', era: 'city', title: 'Small Things Fly Best', giver: 'rook', desc: 'AEGIS gave Sprig the gravity core from its chest. Rook the mechanic has had a hoverboard on his bench all year, waiting for a heart.',
    steps: [
      { id: 'parts', text: 'Bring *Rook* the Scrap Plating for his board (Spare Parts)', where: npc('rook'), check: g => Q(g).state('parts') === 'done' },
      { id: 'core', text: 'Bring the *Gravity Core* to *Rook* on Lumen Row', where: npc('rook'), check: g => !!g.prog.flags.hoverboard },
      { id: 'ride', text: 'Ride *Sparrow* (*H*) and do a Gravity Leap: hold *Space*, then let go', check: g => !!g.prog.flags.boardLeapt }
    ], reward: { amber: 150, items: { noodles: 2 } } },
  lark: { kind: 'side', era: 'city', title: 'The Lark Flies Again', giver: 'vesper', desc: 'Vesper\'s old flying car has sat cold on its pad by Kade Labs since the light went out. With the Heartlines lit again, it might just wake up.',
    steps: [
      { id: 'talk', text: 'Talk to *Vesper* at Kade Labs: she has something to show you', where: npc('vesper'), check: g => !!g.prog.flags.larkKey },
      { id: 'pad', text: 'Wake *the Lark* on its pad by the yard of Kade Labs', where: g => g.riding && g.riding.lark ? [g.riding.lark.pos.x, g.riding.lark.pos.z, g.riding.lark.pos.y + 2] : null, check: g => !!g.prog.flags.lark },
      { id: 'rings', text: 'Fly *the Lark* through the six *Sky Rings* over Glimmer Bay', where: g => { const K = g.riding && g.riding.rings, r = K && K.rings[K.running ? K.next : 0]; return r ? [r.c.x, r.c.z, r.c.y] : [RINGS[0][0], RINGS[0][2], RINGS[0][1]]; }, check: g => !!g.prog.flags.ringsDone },
      { id: 'back', text: 'Tell *Vesper* how the Lark flies', where: npc('vesper') }
    ], reward: { amber: 200, items: { noodles: 2, dew: 1 } } },
  zippy: { kind: 'side', era: 'city', title: 'Zippy Flew Off', giver: 'pixel', desc: 'Pixel\'s racing drone went wobbly and violet and flew up onto a roof near Lumen Row.',
    steps: [
      { id: 'find', text: 'Take a grav-lift up and find *Zippy* on a roof near the market', where: thingAt('zippy'), check: g => !!g.prog.flags.zippyFound },
      { id: 'back', text: 'Bring Zippy back to *Pixel*', where: npc('pixel') }
    ], reward: { amber: 35, items: { dew: 1 } } },
  fortune: { kind: 'side', era: 'city', title: 'Smoke and Light', giver: 'sable', desc: 'Old Sable, the fortune-teller of Lumen Row, says she saw Sprig in her smoke. For three Holo Shards she will show what else she saw.',
    steps: [
      { id: 'find', text: g => `Collect Holo Shards from Holo-Wisps (${Math.min(3, g.prog.items.holoshard || 0)}/3)`, where: campWith('holo'), check: g => (g.prog.items.holoshard || 0) >= 3 },
      { id: 'back', text: 'Bring the shards to *Old Sable* in her tent', where: npc('sable') }
    ], reward: { amber: 30 } },
  patrol: { kind: 'side', era: 'city', title: 'Night Patrol', giver: 'dex', desc: 'Officer Dex is the last of the City Patrol. Three gangs of glitched machines wander the city.',
    steps: [
      { id: 'gangs', text: g => `Break up the wandering machine gangs (${gangsDone(g)}/3)`, where: g => { const id = GANGS.find(id => !cleared(g, id)); return id ? campAt(id)(g) : null; }, check: g => gangsDone(g) >= 3 },
      { id: 'back', text: 'Report to *Officer Dex* in Heartline Plaza', where: npc('dex') }
    ], reward: { amber: 60, items: { noodles: 2 } } },
  beneath: { kind: 'side', era: 'city', title: 'The Village Beneath', giver: 'marrow', desc: 'Professor Ilsa Marrow says three stones of a village called Mossbrook still stand in the city, and that they remember.',
    steps: [
      { id: 'stones', text: g => `Touch the three old stones of Mossbrook (${stonesDone(g)}/3)`, where: g => { const id = STONES.find(id => !g.prog.flags[id]); return id ? thingAt(id)(g) : null; }, check: g => stonesDone(g) >= 3 },
      { id: 'back', text: 'Tell *Professor Marrow* what the stones remember', where: npc('marrow') }
    ], reward: { amber: 50, items: { dew: 1 } } }
});
// the first walk through the city leads to Vesper
QUESTS.neon.next = 'cells';
