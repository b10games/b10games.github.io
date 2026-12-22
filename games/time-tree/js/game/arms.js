// The weapons of all three ages: what each one is, how strong, what its element does, its special move (Q), how it
// grows, and where it rests until Sprig finds it. Plain rules, no three.js (the page, the tests and node all use the
// same). How they look is in actors/weapon_models.js, how they swing in game/movesets.js, what the elements do to a
// creature in game/elements.js, and the special moves in game/specials.js.
//
// Growing: every weapon has five levels. A level costs Amber and materials from the weapon's own age (some of the
// later ones need something from another age too, so Sprig has a reason to travel).
//   level 2: the first temper, one of two picked by the player      level 4: the second temper, one of two
//   level 3: the special move evolves into a bigger one             level 5: awakened: it glows, and the last blow of
//                                                                             its combo lets its element burst out
// Tempers can be changed later for a little Amber.

export const ELEMENTS = {
  none: { name: 'Plain', color: '#e8e2d4', text: 'No magic at all, just weight and a good edge: a fifth more damage, and more critical hits.' },
  nature: { name: 'Nature', color: '#8dff6a', text: 'Every fourth hit makes a flower spring up that gives a little health back.' },
  fire: { name: 'Fire', color: '#ff8a3a', text: 'Sets creatures alight: they burn for three seconds.' },
  ice: { name: 'Ice', color: '#9fe8ff', text: 'Chills and slows. The fourth chill freezes solid, and the next blow shatters the ice.' },
  storm: { name: 'Lightning', color: '#ffe14a', text: 'Every third hit leaps on to other creatures close by.' },
  air: { name: 'Air', color: '#d6fff4', text: 'Throws creatures further and higher; they take harm when they come down.' },
  water: { name: 'Water', color: '#4ab8ff', text: 'Soaks creatures: they take a quarter more from everything, and lightning jumps twice as far.' },
  earth: { name: 'Earth', color: '#d8a45a', text: 'Cracks their guard: each hit makes the next ones do more, up to a third.' },
  light: { name: 'Light', color: '#ffe9a0', text: 'Marks creatures with dawn. The third mark bursts and hurts everything round it.' },
  sound: { name: 'Sound', color: '#ff8ad8', text: 'Has a beat. Strike in time with it and the blow lands half as hard again.' },
  time: { name: 'Time', color: '#8dffc8', text: 'Every blow happens twice: an echo lands a moment later.' },
  dark: { name: 'Dark', color: '#a45cff', text: 'Drinks a little health with every hit, and grows with every creature it takes.' }
};

// what each kind of weapon is called, and in a few words how it fights
export const FAMILIES = {
  sword: { name: 'Sword', text: 'Quick and even. A three-cut combo; hold the right button for a spinning cut.' },
  great: { name: 'Greatblade', text: 'Two hands, long reach, slow and heavy. Hold the right button for a leaping cleave.' },
  hammer: { name: 'Hammer', text: 'The slowest and the hardest. Hold the right button to whirl it, let go to throw your whole weight in.' },
  staff: { name: 'Staff', text: 'Never stops turning: sweeps, a windmill and a thrust. Hold the right button to whirl it overhead.' },
  scythe: { name: 'Scythe', text: 'Great round cuts that drag creatures in. Hold the right button to reap everything round you.' },
  spear: { name: 'Spear', text: 'Fast thrusts with the longest reach. Hold the right button to run a whole row through.' },
  twin: { name: 'Twin Blades', text: 'Five quick cuts in the time others make two. Hold the right button for a flurry.' },
  fists: { name: 'Gauntlets', text: 'Jab, cross, hook, uppercut. Hold the right button and hit the ground itself.' },
  bell: { name: 'Chain Bell', text: 'A heavy bell on a chain: slow, wide, and it hits everything it passes. Hold the right button to swing it round and round.' }
};

// the tempers a weapon can be given (two to pick from at level 2, two at level 4)
export const TEMPERS = {
  keen: { name: 'Keen Edge', text: '+12% chance of a critical hit', crit: 0.12 },
  swift: { name: 'Swift', text: 'Swings 14% faster', speed: 0.14 },
  heavy: { name: 'Heavy', text: '+16% damage, and creatures stagger sooner', dmg: 0.16, stagger: 0.4 },
  long: { name: 'Long Reach', text: 'Reaches a fifth further', reach: 0.2 },
  thirsty: { name: 'Thirsty', text: 'Every hit gives 1 health back', leech: 1 },
  clear: { name: 'Clear Mind', text: 'The special move is ready a quarter sooner', cool: 0.25 },
  deep: { name: 'Deep Element', text: 'Its element works half as strongly again', element: 0.5 },
  sturdy: { name: 'Sturdy Grip', text: 'Take 12% less damage while you hold it', guard: 0.12 },
  light: { name: 'Light Foot', text: 'Run 8% faster while you hold it', run: 0.08 },
  lucky: { name: 'Lucky Charm', text: 'Creatures leave materials behind half as often again', luck: 0.5 },
  finisher: { name: 'Big Finish', text: 'The last blow of its combo does 40% more', last: 0.4 },
  charge: { name: 'Quick Wind-up', text: 'Charges a third faster', charge: 0.34 }
};

const COST = [null, null,
  { amber: 120, n: 3 }, { amber: 260, n: 5, second: 1 }, { amber: 480, n: 7, second: 3 }, { amber: 850, n: 10, second: 5, rare: 1 }
];
export const MAX_LEVEL = 5;
export const RETEMPER = 80;

// The list. dmg: damage of a plain blow; speed: how fast it swings (1 = the Sproutblade); reach is added to its moves.
// mats: [the main material, the second one (from another age for the later levels), the rare one].
// q: the special move { name, text, more (what level 3 adds), cd (seconds) }.
// rest: where it waits: { era, x, z | isle, hint, trial (the creatures that guard it) } or { from: a person's gift }.
export const ARMS = {
  sproutblade: {
    name: 'Sproutblade', family: 'sword', element: 'nature', rarity: 'rare', era: 'forest', dmg: 14, speed: 1, reach: 0,
    desc: 'A living branch from the Time Tree, grown into a blade. Its leaf-edge never dulls.',
    q: { name: 'Bramble Line', text: 'Roots burst from the ground in a line ahead and throw creatures up.', more: 'Bramble Grove: three lines at once, spread like a fan.', cd: 8 },
    tempers: [['keen', 'thirsty'], ['clear', 'swift']], mats: ['thornhide', 'glowcap', 'heartwood'], rest: { from: 'start' }
  },
  oldfaithful: {
    name: 'Old Faithful', family: 'hammer', element: 'none', rarity: 'uncommon', era: 'forest', dmg: 26, speed: 1, reach: 0,
    desc: 'Bramble\'s second-best hammer. It has shod every pony in the valley and one very surprised goat.',
    q: { name: 'Anvil Song', text: 'Three blows on the ground, each ringing out wider than the last. The creatures near you are too shaken to move.', more: 'A fourth blow, twice as wide, that throws everything into the air.', cd: 11 },
    tempers: [['heavy', 'sturdy'], ['charge', 'finisher']], mats: ['thornhide', 'scrap', 'gloomheart'], rest: { from: 'bramble', price: 160, hint: 'Bramble the smith in Mossbrook sells it' }
  },
  cinderbriar: {
    name: 'Cinderbriar', family: 'sword', element: 'fire', rarity: 'rare', era: 'forest', dmg: 13, speed: 1.08, reach: 0.1,
    desc: 'A thorn branch from a wood that burned a hundred years ago. This one never went out.',
    q: { name: 'Wildfire Waltz', text: 'Three dancing dashes from creature to creature, leaving the ground on fire behind you.', more: 'Five dashes, and the fire you left goes up all at once.', cd: 10 },
    tempers: [['swift', 'deep'], ['clear', 'finisher']], mats: ['gloomdust', 'scrap', 'gloomheart'],
    rest: { era: 'forest', x: -1010, z: -420, hint: 'in a stump that still smoulders, out in the Amber Fields', prop: 'stump' }
  },
  mossmother: {
    name: 'Mossmother', family: 'staff', element: 'nature', rarity: 'rare', era: 'forest', dmg: 14, speed: 1, reach: 0,
    desc: 'A walking stick that took root whenever its owner stopped for lunch. It has never quite stopped growing.',
    q: { name: 'Mother\'s Garden', text: 'A ring of great flowers springs up. Inside it Sprig heals and creatures wade as if through honey.', more: 'The flowers spit seeds at every creature near the garden.', cd: 14 },
    tempers: [['thirsty', 'long'], ['clear', 'sturdy']], mats: ['glowcap', 'stormwool', 'heartwood'],
    rest: { era: 'forest', x: -940, z: 740, hint: 'in the oldest fairy ring, deep in Whisperwood', prop: 'ring' }
  },
  harvestmoon: {
    name: 'Harvest Moon', family: 'scythe', element: 'light', rarity: 'epic', era: 'forest', dmg: 21, speed: 1, reach: 0.2,
    desc: 'The farmers of Thistledown forged it from a fallen piece of moonlight. It is brightest when the nights are long.',
    q: { name: 'Moonrise', text: 'A crescent of moonlight flies out in a great circle and comes back, cutting everything twice.', more: 'Two moons, one each way round.', cd: 10 },
    tempers: [['long', 'keen'], ['deep', 'finisher']], mats: ['wispglass', 'shardscale', 'gloomheart'],
    rest: { era: 'forest', x: -690, z: -820, hint: 'in the arms of the scarecrow behind Thistledown', prop: 'scarecrow' }
  },
  tidebreaker: {
    name: 'Tidebreaker', family: 'great', element: 'water', rarity: 'rare', era: 'forest', dmg: 23, speed: 1, reach: 0.2,
    desc: 'The anchor of a ship that never came home to Lake Glimmer. It still remembers the sea.',
    q: { name: 'High Tide', text: 'A wave as tall as a house rolls out ahead and carries the creatures away with it.', more: 'The wave turns and drags them all the way back to you.', cd: 12 },
    tempers: [['heavy', 'long'], ['sturdy', 'clear']], mats: ['wispglass', 'galefeather', 'heartwood'],
    rest: { era: 'forest', x: 716, z: 780, hint: 'stuck in the sand on the south-west shore of Lake Glimmer', prop: 'shore' }
  },
  galecaller: {
    name: 'Galecaller', family: 'staff', element: 'air', rarity: 'rare', era: 'sky', dmg: 12.5, speed: 1.12, reach: 0.1,
    desc: 'Two rings of white wood that the wind can\'t leave alone. The first beans steered their kites by it.',
    q: { name: 'Little Cyclone', text: 'A whirlwind walks ahead, picks creatures up and drops them. Jump into it yourself and it throws you sky-high.', more: 'Two whirlwinds that circle each other, and whatever burns or freezes in them spreads.', cd: 11 },
    tempers: [['light', 'swift'], ['clear', 'long']], mats: ['galefeather', 'gloomdust', 'heartwood'],
    rest: { era: 'sky', isle: 'windstep', a: 0.9, f: 0.45, hint: 'where the wind turns, on the islet of Windstep', prop: 'vane' }
  },
  skysplitter: {
    name: 'Skysplitter', family: 'sword', element: 'storm', rarity: 'epic', era: 'sky', dmg: 11, speed: 1.16, reach: 0,
    desc: 'Lightning struck the peak of Stormcrown, and liked it, and stayed. This is the shape it stayed in.',
    q: { name: 'Thunderstep', text: 'Sprig becomes the lightning, and leaps through up to five creatures one after another.', more: 'Up to nine, and the sky answers with a bolt on each of them.', cd: 11 },
    tempers: [['swift', 'keen'], ['deep', 'clear']], mats: ['stormwool', 'circuit', 'gloomheart'],
    rest: { era: 'sky', isle: 'storm', a: 0.26, f: 0.26, hint: 'where lightning strikes twice, on Stormcrown', prop: 'spire' }
  },
  firstray: {
    name: 'First Ray', family: 'spear', element: 'light', rarity: 'epic', era: 'sky', dmg: 16, speed: 1, reach: 0.2,
    desc: 'The first sunbeam that ever touched the Isles. Sister Vela\'s temple was built round the spot where it stuck in the ground.',
    q: { name: 'Daybreak', text: 'Morning bursts out of the spear: a long beam that burns everything in front of you.', more: 'The beam is twice as wide, and leaves every creature marked with dawn.', cd: 11 },
    tempers: [['long', 'deep'], ['swift', 'keen']], mats: ['shardscale', 'glowcap', 'heartwood'],
    rest: { era: 'sky', isle: 'roost', a: -0.7, f: 0.4, hint: 'where the first light of the morning falls, high on the Roost', prop: 'dais' }
  },
  oldtoll: {
    name: 'Old Toll', family: 'bell', element: 'sound', rarity: 'rare', era: 'sky', dmg: 27, speed: 1, reach: 0.2,
    desc: 'The bell of the Old Rookery. It cracked the day the birds left, and has been in a bad mood ever since.',
    q: { name: 'Toll the Hour', text: 'Three great strokes roll out from Sprig in rings you can see. Every creature they touch stands dazed.', more: 'Five strokes, and the last one brings the roof down.', cd: 13 },
    tempers: [['heavy', 'long'], ['deep', 'finisher']], mats: ['shardscale', 'scrap', 'gloomheart'],
    rest: { era: 'sky', isle: 'rookery', a: 2.23, f: 0.59, hint: 'under the broken belfry of the Old Rookery', prop: 'belfry' }
  },
  neonfangs: {
    name: 'Neon Fangs', family: 'twin', element: 'storm', rarity: 'rare', era: 'city', dmg: 9.5, speed: 1.1, reach: 0,
    desc: 'Two shards of a broken sign that used to say OPEN LATE. They still buzz.',
    q: { name: 'Afterimages', text: 'Four neon Sprigs step out of you and all attack at once.', more: 'Seven of them.', cd: 10 },
    tempers: [['swift', 'thirsty'], ['keen', 'clear']], mats: ['holoshard', 'wispglass', 'gravcoreshard'],
    rest: { era: 'city', x: -40, z: 840, hint: 'under a dead sign in the back lanes by Lumen Row', prop: 'sign' }
  },
  frostline: {
    name: 'Frostline', family: 'sword', element: 'ice', rarity: 'epic', era: 'city', dmg: 18, speed: 0.95, reach: 0.25,
    desc: 'A blade drawn from the coolant that keeps ten thousand years of memory from melting. Do not lick.',
    q: { name: 'Absolute Zero', text: 'One cut, and the world goes white: a fan of ice bursts out and freezes everything in it.', more: 'The ice reaches half as far again, and shatters when it ends.', cd: 13 },
    tempers: [['keen', 'deep'], ['long', 'clear']], mats: ['circuit', 'shardscale', 'gravcoreshard'],
    rest: { era: 'city', x: -1140, z: -260, hint: 'in a cold store that nobody has opened for a century, in the Lowlines', prop: 'cryo' }
  },
  bassline: {
    name: 'Bassline', family: 'fists', element: 'earth', rarity: 'rare', era: 'city', dmg: 12, speed: 1, reach: 0,
    desc: 'A pair of loudspeakers from the best night Arcade Pier ever had. Wear them on your hands. Hit things.',
    q: { name: 'Drop the Bass', text: 'Sprig leaps up and comes down on the beat: four rings of sound rise out of the ground one after another.', more: 'Six rings, and the creatures cannot help but dance.', cd: 11 },
    tempers: [['swift', 'heavy'], ['charge', 'finisher']], mats: ['scrap', 'thornhide', 'gravcoreshard'],
    rest: { era: 'city', x: 660, z: 340, hint: 'on a stage by the bay, waiting for somebody to turn it up', prop: 'stage' }
  },
  skillet: {
    name: 'Tansy\'s Skillet', family: 'hammer', element: 'none', rarity: 'common', era: 'forest', dmg: 10, speed: 1.15, reach: -0.5,
    desc: 'A frying pan. A good one. Whatever you throw at it comes straight back.',
    q: { name: 'Pancake Flip', text: 'Everything near you is flipped into the air and lands flat on its back.', more: 'They land twice as hard, and leave a pancake behind that heals.', cd: 9 },
    tempers: [['lucky', 'light'], ['thirsty', 'sturdy']], mats: ['gloomdust', 'cloudbread', 'heartwood'], rest: { from: 'tansy', hint: 'Somebody in Mossbrook cooks far too well to need only one pan' }
  },
  secondhand: {
    name: 'The Second Hand', family: 'great', element: 'time', rarity: 'legendary', era: 'forest', dmg: 24, speed: 1.05, reach: 0.35,
    desc: 'The long hand of the Keepers\' clock. It stopped on the day they shut their door, and waited. It has not missed a second since.',
    q: { name: 'Rewind', text: 'For five seconds a clock face remembers every blow you land. Then its hand springs back, and more than half of them land again.', more: 'All of them land again, and Sprig\'s health goes back to what it was if that was more.', cd: 16 },
    tempers: [['heavy', 'swift'], ['deep', 'clear']], mats: ['heartwood', 'holoshard', 'shardscale'], rest: { from: 'vault', prop: 'dial', hint: 'Behind a door that opens for two other ages' }
  },
  hush: {
    name: 'Hush', family: 'scythe', element: 'dark', rarity: 'legendary', era: 'forest', dmg: 23, speed: 1.08, reach: 0.3,
    desc: 'A piece of the night that learned to cut. It is very quiet, and very hungry, and it likes you.',
    q: { name: 'Silence', text: 'The world goes dim and still. For four seconds no creature near you can attack, and every blow you land is a critical one.', more: 'Six seconds, and creatures that fall in the silence give their health to you.', cd: 18 },
    tempers: [['keen', 'thirsty'], ['swift', 'deep']], mats: ['gloomheart', 'gravcoreshard', 'shardscale'], rest: { from: 'shards', prop: 'pool', hint: 'Three shards of night, one hidden in the darkest corner of every age',
      pools: { forest: { x: -1040, z: 140 }, sky: { isle: 'hollows', a: -0.44, f: 0.47 }, city: { x: -1040, z: 140 } } }
  }
};
export const ARM_IDS = Object.keys(ARMS);
export const RARITY_COLOR = { common: '#c9ced8', uncommon: '#7fdc6a', rare: '#5aa8ff', epic: '#c77dff', legendary: '#ffb83a' };
export const SLOT_COUNT = 3;
// who can make a weapon better (one in every age)
export const SMITHS = {
  bramble: { name: 'Bramble', era: 'forest', say: '"Hold it still. No, the weapon. You can wiggle."' },
  corra: { name: 'Corra', era: 'sky', say: '"I mostly do kites. A blade is only a kite that got angry."' },
  rook: { name: 'Rook', era: 'city', say: '"No receipt, no refund, no smoke. Well. Some smoke."' }
};

// ---------- the save ----------
// S.weapons: ids owned; S.weapon: the one in hand; S.arms[id] = { lv, t: [temper of level 2, temper of level 4] };
// S.slots: what the keys 1-3 hold
export function fixArms(S) {
  S.weapons = (S.weapons || []).filter((w, i, L) => ARMS[w] && L.indexOf(w) === i);
  if (!S.weapons.includes('sproutblade')) S.weapons.unshift('sproutblade');
  S.arms = S.arms && typeof S.arms === 'object' ? S.arms : {};
  for (const id of S.weapons) { const a = S.arms[id] || (S.arms[id] = { lv: 1, t: [] }); a.lv = Math.max(1, Math.min(MAX_LEVEL, Math.round(a.lv) || 1)); if (!Array.isArray(a.t)) a.t = []; a.t = a.t.map((t, i) => ARMS[id].tempers[i] && ARMS[id].tempers[i].includes(t) ? t : null); }
  if (!S.weapons.includes(S.weapon)) S.weapon = 'sproutblade';
  S.slots = Array.isArray(S.slots) ? S.slots.slice(0, SLOT_COUNT) : [];
  for (let i = 0; i < SLOT_COUNT; i++) if (!S.weapons.includes(S.slots[i]) || S.slots.indexOf(S.slots[i]) !== i) S.slots[i] = null;
  // (new weapons fall into empty slots by themselves, and what is in hand always has a slot)
  for (const id of S.weapons) if (!S.slots.includes(id)) { const i = S.slots.indexOf(null); if (i >= 0) S.slots[i] = id; }
  if (!S.slots.includes(S.weapon)) S.slots[0] = S.weapon;
  return S;
}
export const owns = (S, id) => (S.weapons || []).includes(id);
export const levelOf = (S, id) => (S.arms && S.arms[id] ? S.arms[id].lv : 1);
export const tempersOf = (S, id) => (S.arms && S.arms[id] ? S.arms[id].t : []);
export function giveArm(S, id) {
  if (!ARMS[id] || owns(S, id)) return false;
  S.weapons.push(id); S.arms = S.arms || {}; S.arms[id] = { lv: 1, t: [] };
  fixArms(S); return true;
}
export function putInSlot(S, id, i) {
  if (!owns(S, id) || i < 0 || i >= SLOT_COUNT) return false;
  const was = S.slots.indexOf(id);
  // (already in another slot: the two change places)
  if (was >= 0) S.slots[was] = S.slots[i]; S.slots[i] = id;
  if (!S.slots.includes(S.weapon)) S.weapon = S.slots.find(Boolean);
  return true;
}

// ---------- what a weapon does right now ----------
// everything the fight needs, worked out from the level and the tempers
export function armStats(S, id = S.weapon) {
  const W = ARMS[id] || ARMS.sproutblade, lv = levelOf(S, id), T = tempersOf(S, id).filter(Boolean).map(t => TEMPERS[t]);
  const sum = (k) => T.reduce((a, t) => a + (t[k] || 0), 0), plain = W.element === 'none';
  return {
    id, W, lv, element: W.element, family: W.family,
    dmg: W.dmg * (1 + 0.14 * (lv - 1)) * (1 + sum('dmg')) * (plain ? 1.2 : 1), speed: W.speed * (1 + sum('speed')), reach: W.reach, reachK: 1 + sum('reach'),
    crit: 0.12 + sum('crit') + (plain ? 0.1 : 0), stagger: 1 + sum('stagger'), leech: sum('leech'), elementK: 1 + sum('element') + (lv >= 5 ? 0.25 : 0),
    guard: sum('guard'), run: sum('run'), luck: sum('luck'), last: sum('last'), charge: 1 + sum('charge'),
    cd: W.q.cd * (1 - sum('cool')), evolved: lv >= 3, awake: lv >= 5
  };
}
// five bars for the page (0..1): damage, speed, reach, stagger and how strongly its element works
export function armBars(S, id) {
  const s = armStats(S, id), F = { sword: [1, 2.7, 0.35], great: [0.62, 3.5, 0.7], hammer: [0.52, 3.2, 1], staff: [1.12, 3.2, 0.4], scythe: [0.7, 3.7, 0.55], spear: [1.05, 4.2, 0.4], twin: [1.6, 2.4, 0.2], fists: [1.35, 2.2, 0.6], bell: [0.58, 4.2, 0.9] }[s.family];
  const c = (v) => Math.max(0.04, Math.min(1, v));
  return { damage: c(s.dmg / 62), speed: c(s.speed * F[0] / 2.1), reach: c((F[1] + s.reach) * s.reachK / 5.6), stagger: c(F[2] * s.stagger / 1.4), element: s.element === 'none' ? 0 : c(0.5 * s.elementK) };
}

// ---------- growing ----------
export const MATERIAL_NAMES = {};   // (filled in by items.js's names where they are shown)
export function upgradeCost(S, id) {
  const lv = levelOf(S, id) + 1; if (lv > MAX_LEVEL) return null;
  const C = COST[lv], [a, b, r] = ARMS[id].mats, items = { [a]: C.n };
  if (C.second) items[b] = (items[b] || 0) + C.second; if (C.rare) items[r] = (items[r] || 0) + C.rare;
  return { lv, amber: C.amber, items };
}
export function canUpgrade(S, id) {
  const c = upgradeCost(S, id); if (!c || !owns(S, id)) return false;
  return S.amber >= c.amber && Object.keys(c.items).every(k => (S.items[k] || 0) >= c.items[k]);
}
export function upgradeArm(S, id) {
  const c = upgradeCost(S, id); if (!c || !canUpgrade(S, id)) return null;
  S.amber -= c.amber; for (const k in c.items) S.items[k] -= c.items[k];
  S.arms[id].lv = c.lv; return c.lv;
}
// the temper of level 2 (i = 0) or level 4 (i = 1); the first pick is free, changing it costs a little
export const temperOpen = (S, id, i) => levelOf(S, id) >= (i ? 4 : 2);
export function setTemper(S, id, i, t) {
  if (!owns(S, id) || !temperOpen(S, id, i) || !ARMS[id].tempers[i].includes(t)) return false;
  const T = S.arms[id].t; if (T[i] === t) return false;
  if (T[i]) { if (S.amber < RETEMPER) return false; S.amber -= RETEMPER; }
  T[i] = t; return true;
}
// where a weapon that has not been found yet can be looked for (a riddle, never the exact spot)
export const armHint = (id) => (ARMS[id].rest && ARMS[id].rest.hint) || '';
