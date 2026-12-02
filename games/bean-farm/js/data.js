// All the game's content in one place: crops, items, tools, buildings, creatures, bean varieties,
// accessories, the villagers, the regions and the quests.

export const T = 1.5;                         // one farm tile (metres)
export const DAY_LEN = 720;                   // real seconds for 24 game hours (12 minutes)
export const MOIST_TIME = 150;                // seconds a watered plot stays wet
export const RARITY = {
  common: { name: 'Common', col: '#b9c4cf' }, uncommon: { name: 'Uncommon', col: '#6bd46a' },
  rare: { name: 'Rare', col: '#4fa6ff' }, epic: { name: 'Epic', col: '#b96bff' }, legendary: { name: 'Legendary', col: '#ffc23a' }
};

// ---------- crops ----------
// grow: seconds of wet soil from seed to harvest; regrow: seconds to fruit again after a harvest
// kind picks the 3D model (crops.js); rare: the rare version that can pop out of a harvest
export const CROPS = {
  carrot:     { name: 'Carrot', icon: '🥕', seed: 10, sell: 25, grow: 55, xp: 4, lvl: 1, kind: 'root', col: '#ff8a26', leaf: '#5cc94a', rare: 'golden_carrot' },
  lettuce:    { name: 'Lettuce', icon: '🥬', seed: 15, sell: 36, grow: 70, xp: 5, lvl: 1, kind: 'leafy', col: '#9ee05a', leaf: '#6cc947' },
  potato:     { name: 'Potato', icon: '🥔', seed: 20, sell: 48, grow: 90, xp: 6, lvl: 2, kind: 'tuber', col: '#c9995a', leaf: '#4fa23c', rare: 'crystal_potato' },
  wheat:      { name: 'Wheat', icon: '🌾', seed: 15, sell: 42, grow: 85, xp: 5, lvl: 2, kind: 'grain', col: '#f0c75a', leaf: '#a8c24a' },
  tomato:     { name: 'Tomato', icon: '🍅', seed: 30, sell: 38, grow: 130, regrow: 55, xp: 7, lvl: 3, kind: 'vine', col: '#ff4a3a', leaf: '#3f9e3a', fruit: 'round' },
  strawberry: { name: 'Strawberry', icon: '🍓', seed: 40, sell: 32, grow: 110, regrow: 45, xp: 7, lvl: 3, kind: 'berry', col: '#ff3a5a', leaf: '#3fa84a', rare: 'rainbow_strawberry' },
  onion:      { name: 'Onion', icon: '🧅', seed: 25, sell: 62, grow: 115, xp: 8, lvl: 4, kind: 'bulb', col: '#e0a2c8', leaf: '#6fc24a' },
  corn:       { name: 'Corn', icon: '🌽', seed: 35, sell: 88, grow: 165, xp: 10, lvl: 4, kind: 'stalk', col: '#ffd23a', leaf: '#5db83e' },
  blueberry:  { name: 'Blueberry', icon: '🫐', seed: 60, sell: 34, grow: 180, regrow: 60, xp: 9, lvl: 5, kind: 'berry', col: '#4a63ff', leaf: '#3e8f45', rare: 'glowing_blueberry' },
  pepper:     { name: 'Hot Pepper', icon: '🌶️', seed: 50, sell: 58, grow: 150, regrow: 60, xp: 9, lvl: 6, kind: 'vine', col: '#ff3322', leaf: '#46a63a', fruit: 'long' },
  sunflower:  { name: 'Sunflower', icon: '🌻', seed: 70, sell: 180, grow: 220, xp: 14, lvl: 6, kind: 'flower', col: '#ffd000', leaf: '#5aae3c', rare: 'moon_flower' },
  eggplant:   { name: 'Eggplant', icon: '🍆', seed: 55, sell: 125, grow: 200, xp: 13, lvl: 7, kind: 'vine', col: '#7a3fb0', leaf: '#4c9a3c', fruit: 'egg' },
  pumpkin:    { name: 'Pumpkin', icon: '🎃', seed: 80, sell: 260, grow: 280, xp: 18, lvl: 7, kind: 'gourd', col: '#ff8a1a', leaf: '#4f9e36', rare: 'giant_pumpkin' },
  watermelon: { name: 'Watermelon', icon: '🍉', seed: 90, sell: 300, grow: 300, xp: 20, lvl: 8, kind: 'gourd', col: '#3aa03a', leaf: '#4f9e36', stripes: true },
  // the rare crops: seeds come from the regions, and they can pop out of a normal harvest
  glowing_blueberry:  { name: 'Glowing Blueberry', icon: '🫐', seed: 160, sell: 480, grow: 200, xp: 30, lvl: 5, kind: 'berry', col: '#5fe8ff', leaf: '#2f6f6a', glow: '#38d8ff', rarity: 'rare', region: 'mushroom' },
  giant_pumpkin:      { name: 'Giant Pumpkin', icon: '🎃', seed: 240, sell: 1400, grow: 420, xp: 60, lvl: 7, kind: 'gourd', col: '#ff7a00', leaf: '#4f9e36', giant: true, rarity: 'epic', region: 'pumpkin' },
  crystal_potato:     { name: 'Crystal Potato', icon: '💠', seed: 300, sell: 900, grow: 260, xp: 45, lvl: 10, kind: 'tuber', col: '#9be8ff', leaf: '#6aa6c9', crystal: true, rarity: 'epic', region: 'crystal' },
  rainbow_strawberry: { name: 'Rainbow Strawberry', icon: '🍓', seed: 280, sell: 620, grow: 220, xp: 40, lvl: 12, kind: 'berry', col: '#ff5ac8', leaf: '#3fa84a', rainbow: true, rarity: 'epic', region: 'rainbow' },
  moon_flower:        { name: 'Moon Flower', icon: '🌙', seed: 400, sell: 1200, grow: 240, xp: 70, lvl: 3, kind: 'flower', col: '#cfd8ff', leaf: '#3f6f8a', glow: '#9fb4ff', night: true, rarity: 'legendary', region: 'meadow' },
  golden_carrot:      { name: 'Golden Carrot', icon: '🥕', seed: 350, sell: 420, grow: 150, xp: 35, lvl: 15, kind: 'root', col: '#ffcc33', leaf: '#e8c440', gold: true, rarity: 'legendary', region: 'woods' }
};
export const BASIC_CROPS = Object.keys(CROPS).filter(k => !CROPS[k].rarity);

// ---------- items ----------
export const ITEMS = {};
for (const [id, c] of Object.entries(CROPS)) {
  ITEMS[id] = { name: c.name, icon: c.icon, sell: c.sell, cat: 'crop', rarity: c.rarity || (c.sell >= 150 ? 'uncommon' : 'common'), crop: id };
  ITEMS[id + '_seed'] = { name: c.name + ' Seeds', icon: c.icon, sell: Math.max(1, Math.round(c.seed / 2)), cat: 'seed', rarity: c.rarity || 'common', seedOf: id, price: c.seed };
}
Object.assign(ITEMS, {
  fertilizer:   { name: 'Fertilizer', icon: '🟤', sell: 10, cat: 'tool', rarity: 'common', price: 25, desc: 'Crops grow 40% faster and rare crops are 3x more likely.' },
  super_fert:   { name: 'Super Fertilizer', icon: '🌟', sell: 40, cat: 'tool', rarity: 'rare', price: 120, desc: 'Grows 80% faster, 5x rare chance and +1 harvest.' },
  creature_food:{ name: 'Bean Feed', icon: '🥣', sell: 5, cat: 'tool', rarity: 'common', price: 15, desc: 'Fill the trough so your creatures are fed.' },
  egg:          { name: 'Bean Egg', icon: '🥚', sell: 60, cat: 'animal', rarity: 'common' },
  milk:         { name: 'Bean Milk', icon: '🥛', sell: 110, cat: 'animal', rarity: 'uncommon' },
  wool:         { name: 'Fluffy Wool', icon: '🧶', sell: 130, cat: 'animal', rarity: 'uncommon' },
  truffle:      { name: 'Truffle', icon: '🍄‍🟫', sell: 260, cat: 'animal', rarity: 'rare' },
  feather:      { name: 'Feather', icon: '🪶', sell: 45, cat: 'animal', rarity: 'common' },
  glow_dust:    { name: 'Glow Dust', icon: '✨', sell: 180, cat: 'animal', rarity: 'rare' },
  honey:        { name: 'Honey', icon: '🍯', sell: 140, cat: 'animal', rarity: 'uncommon' },
  wildflower:   { name: 'Wildflower', icon: '🌼', sell: 20, cat: 'forage', rarity: 'common' },
  mushroom:     { name: 'Mushroom', icon: '🍄', sell: 35, cat: 'forage', rarity: 'common' },
  coffee_bean:  { name: 'Wild Coffee Bean', icon: '☕', sell: 40, cat: 'forage', rarity: 'uncommon' },
  wild_pumpkin: { name: 'Mini Pumpkin', icon: '🎃', sell: 55, cat: 'forage', rarity: 'common' },
  crystal_shard:{ name: 'Crystal Shard', icon: '💎', sell: 150, cat: 'forage', rarity: 'rare' },
  rainbow_petal:{ name: 'Rainbow Petal', icon: '🌈', sell: 120, cat: 'forage', rarity: 'rare' },
  magic_acorn:  { name: 'Magic Acorn', icon: '🌰', sell: 200, cat: 'forage', rarity: 'epic' },
  star_fragment:{ name: 'Star Fragment', icon: '⭐', sell: 300, cat: 'forage', rarity: 'epic' },
  snowflake:    { name: 'Frost Flake', icon: '❄️', sell: 90, cat: 'forage', rarity: 'uncommon' }
});

// ---------- tools (hotbar 1-5) ----------
// area by level: 1 = one plot, 2 = a row of 3 across, 3 = 3x3
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', max: 3, cost: [0, 600, 2400], area: [1, 2, 3], desc: ['Tills one plot', 'Tills 3 plots in a row', 'Tills 3x3 plots'] },
  { id: 'can', name: 'Watering Can', key: '2', max: 5, cost: [0, 400, 1200, 3200, 8000], mats: [null, null, null, { crystal_shard: 3 }, { star_fragment: 2 }],
    cap: [8, 14, 24, 40, 80], area: [1, 1, 2, 3, 3], desc: ['Holds 8 water', 'Holds 14 water', 'Holds 24, waters 3 in a row', 'Holds 40, waters 3x3', 'Holds 80, waters 3x3, sparkles'] },
  { id: 'seeds', name: 'Seed Bag', key: '3', max: 3, cost: [0, 800, 3000], area: [1, 2, 3], desc: ['Plants one seed', 'Plants 3 in a row', 'Plants 3x3'] },
  { id: 'basket', name: 'Basket', key: '4', max: 3, cost: [0, 700, 2800], area: [1, 2, 3], desc: ['Harvests one plot', 'Harvests 3 in a row', 'Harvests 3x3'] },
  { id: 'fert', name: 'Fertilizer Bag', key: '5', max: 2, cost: [0, 1500], area: [1, 3], desc: ['Fertilizes one plot', 'Fertilizes 3x3'] }
];

// ---------- buildings ----------
export const BUILDS = {
  sprinkler:      { name: 'Sprinkler', icon: '💦', cost: 400, lvl: 4, w: 1, d: 1, field: true, desc: 'Waters the 4 plots next to it every morning and every minute.' },
  super_sprinkler:{ name: 'Super Sprinkler', icon: '⛲', cost: 1600, mats: { crystal_shard: 2 }, lvl: 9, w: 1, d: 1, field: true, desc: 'Waters all 8 plots around it.' },
  scarecrow:      { name: 'Scare-Bean', icon: '🎎', cost: 250, lvl: 3, w: 1, d: 1, field: true, desc: 'A scarecrow bean. Crow beans stay away (7 m).' },
  compost:        { name: 'Compost Bin', icon: '🗑️', cost: 300, lvl: 2, w: 1, d: 1, desc: 'Turns 3 crops into fertilizer.' },
  beehive:        { name: 'Bee-Bean Hive', icon: '🐝', cost: 800, lvl: 6, w: 1, d: 1, desc: 'Bee beans make honey. Faster near flowers.' },
  coop:           { name: 'Bean Coop', icon: '🛖', cost: 1500, lvl: 5, w: 3, d: 2, desc: 'Room for 4 more creatures.' },
  barn:           { name: 'Big Barn', icon: '🏚️', cost: 4000, lvl: 8, w: 4, d: 3, desc: 'Room for 6 more creatures.' },
  lamp:           { name: 'Lamp Post', icon: '🏮', cost: 80, lvl: 1, w: 1, d: 1, deco: true, desc: 'Glows at night. Fireflies love it.' },
  fence:          { name: 'Fence', icon: '🪵', cost: 15, lvl: 1, w: 1, d: 1, deco: true, desc: 'A little wooden fence.' },
  flowerpot:      { name: 'Flower Pot', icon: '🌷', cost: 30, lvl: 1, w: 1, d: 1, deco: true, desc: 'Pretty flowers.' },
  bench:          { name: 'Bench', icon: '🪑', cost: 120, lvl: 2, w: 2, d: 1, deco: true, desc: 'Sit and watch your beans grow.' },
  statue:         { name: 'Golden Bean Statue', icon: '🗿', cost: 2500, lvl: 10, w: 1, d: 1, deco: true, desc: 'A shiny monument to beans. +5% sell price.' },
  path:           { name: 'Stone Path', icon: '🪨', cost: 5, lvl: 1, w: 1, d: 1, deco: true, flat: true, desc: 'A stepping stone.' }
};

// ---------- bean creatures ----------
export const CREATURES = {
  cluck: { name: 'Cluck Bean', icon: '🐣', price: 400, lvl: 4, product: 'egg', every: 110, col: '#ffe066', home: 'pen', desc: 'A bean with a beak. Lays Bean Eggs.' },
  quack: { name: 'Quack Bean', icon: '🦆', price: 600, lvl: 5, product: 'feather', every: 130, col: '#f4f4f4', home: 'pond', desc: 'Paddles in the pond. Drops feathers.' },
  moo:   { name: 'Moo Bean', icon: '🐮', price: 1200, lvl: 6, product: 'milk', every: 170, col: '#ffffff', home: 'pen', desc: 'Spotty and slow. Gives Bean Milk.' },
  fluff: { name: 'Fluff Bean', icon: '🐑', price: 1000, lvl: 6, product: 'wool', every: 190, col: '#f6f1ea', home: 'pen', desc: 'So fluffy! Grows wool.' },
  oink:  { name: 'Oink Bean', icon: '🐷', price: 1600, lvl: 8, product: 'truffle', every: 230, col: '#ffadc0', home: 'pen', desc: 'Sniffs out truffles.' },
  glow:  { name: 'Glow-Bug Bean', icon: '🐛', price: 900, lvl: 9, product: 'glow_dust', every: 150, col: '#c7ff6b', home: 'farm', night: true, desc: 'Flies around at night making glow dust.' },
  spirit:{ name: 'Sprout Spirit', icon: '🌱', price: 3000, lvl: 11, product: null, every: 0, col: '#bff5c9', home: 'farm', desc: 'A forest spirit. Crops near it grow 25% faster.' }
};
export const PEN_BASE = 4;

// ---------- bean varieties (the player's look) ----------
// unlock: lvl = free at that level, price = buy at the boutique, quest = a reward
export const VARIETIES = {
  pinto:    { name: 'Pinto Bean', c1: '#e0b083', c2: '#8a5634', pattern: 'speckle', unlock: { lvl: 1 } },
  kidney:   { name: 'Kidney Bean', c1: '#c2283a', c2: '#e86a72', pattern: 'gloss', unlock: { lvl: 1 } },
  black:    { name: 'Black Bean', c1: '#2b2a36', c2: '#f4f0e8', pattern: 'gloss', unlock: { lvl: 1 } },
  navy:     { name: 'Navy Bean', c1: '#f4efe2', c2: '#d8d0bf', pattern: 'plain', unlock: { lvl: 1 } },
  lima:     { name: 'Lima Bean', c1: '#c9e690', c2: '#a5cc6a', pattern: 'plain', unlock: { lvl: 1 } },
  jelly:    { name: 'Jelly Bean', c1: '#ff6fb5', c2: '#ffd6ec', pattern: 'candy', unlock: { lvl: 1 } },
  coffee:   { name: 'Coffee Bean', c1: '#7a4b2c', c2: '#3f2414', pattern: 'crease', unlock: { lvl: 3 } },
  cocoa:    { name: 'Cocoa Bean', c1: '#57301f', c2: '#7b4a33', pattern: 'plain', unlock: { lvl: 4 } },
  mung:     { name: 'Mung Bean', c1: '#5faa3a', c2: '#3f7f28', pattern: 'plain', unlock: { lvl: 5 } },
  fava:     { name: 'Fava Bean', c1: '#d6dc8c', c2: '#9da85a', pattern: 'plain', unlock: { lvl: 6 } },
  chickpea: { name: 'Chickpea', c1: '#edc98e', c2: '#c9a26a', pattern: 'bumpy', beak: true, unlock: { lvl: 7 } },
  edamame:  { name: 'Edamame', c1: '#86de5a', c2: '#5fb83a', pattern: 'fuzz', unlock: { lvl: 8 } },
  golden:   { name: 'Golden Bean', c1: '#ffcf33', c2: '#fff2a8', pattern: 'gold', rare: true, effect: 'Sparkles. +5% coins from selling.', unlock: { price: 6000 } },
  rainbow:  { name: 'Rainbow Bean', c1: '#ff5a8a', c2: '#5ad1ff', pattern: 'rainbow', rare: true, effect: 'Shimmers. Rare crops 2x more likely.', unlock: { quest: 'm14' } },
  moon:     { name: 'Moon Bean', c1: '#27306a', c2: '#cfe0ff', pattern: 'stars', rare: true, effect: 'Glows at night. Crops grow 20% faster at night.', unlock: { price: 15000 } }
};

// ---------- accessories ----------
export const ACCESSORIES = {
  hat: {
    none: { name: 'No Hat', price: 0 }, straw: { name: 'Straw Hat', price: 0 }, cap: { name: 'Farm Cap', price: 150 },
    beanie: { name: 'Cozy Beanie', price: 200 }, cowboy: { name: 'Cowboy Hat', price: 450 }, flower: { name: 'Flower Crown', price: 350 },
    party: { name: 'Party Hat', price: 120 }, top: { name: 'Top Hat', price: 900 }, sleepy: { name: 'Sleepy Cap', quest: 's_lazy' },
    explorer: { name: 'Explorer Hat', quest: 's_explore' }, chef: { name: 'Chef Hat', quest: 's_chef' }, crown: { name: 'Bean Crown', quest: 'm15', rarity: 'legendary' }
  },
  glasses: { none: { name: 'None', price: 0 }, round: { name: 'Round Glasses', price: 180 }, sun: { name: 'Sunglasses', price: 300 }, star: { name: 'Star Glasses', price: 420 }, monocle: { name: 'Monocle', quest: 's_rich' }, goggles: { name: 'Lab Goggles', quest: 's_sci' } },
  scarf: { none: { name: 'None', price: 0 }, red: { name: 'Red Scarf', price: 140 }, striped: { name: 'Striped Scarf', price: 220 }, rainbow: { name: 'Rainbow Scarf', price: 700 } },
  boots: { none: { name: 'None', price: 0 }, rain: { name: 'Rain Boots', price: 160 }, sneakers: { name: 'Sneakers', price: 260 }, cowboy: { name: 'Cowboy Boots', price: 400 } },
  backpack: { none: { name: 'None', price: 0 }, leaf: { name: 'Leaf Pack', price: 200 }, bean: { name: 'Bean Pack', price: 350 }, rocket: { name: 'Toy Rocket', price: 1200 } },
  gloves: { none: { name: 'None', price: 0 }, garden: { name: 'Garden Gloves', price: 100 }, golden: { name: 'Golden Gloves', price: 2000 } }
};
export const ACC_SLOTS = ['hat', 'glasses', 'scarf', 'boots', 'backpack', 'gloves'];

// ---------- regions ----------
export const REGIONS = {
  farm:     { name: 'Bean Farm', lvl: 0, music: 0 },
  village:  { name: 'Beanbury Village', lvl: 0, quest: 'm6', music: 1 },
  meadow:   { name: 'Flower Meadow', lvl: 3, music: 2, seed: 'moon_flower', forage: ['wildflower', 'wildflower', 'honey'] },
  mushroom: { name: 'Mushroom Forest', lvl: 5, music: 3, seed: 'glowing_blueberry', forage: ['mushroom', 'mushroom', 'coffee_bean'] },
  pumpkin:  { name: 'Pumpkin Hills', lvl: 7, music: 2, seed: 'giant_pumpkin', forage: ['wild_pumpkin', 'wild_pumpkin', 'mushroom'] },
  crystal:  { name: 'Crystal Garden', lvl: 10, music: 3, seed: 'crystal_potato', forage: ['crystal_shard', 'snowflake', 'snowflake'], snow: true },
  rainbow:  { name: 'Rainbow Fields', lvl: 12, music: 2, seed: 'rainbow_strawberry', forage: ['rainbow_petal', 'wildflower', 'rainbow_petal'] },
  woods:    { name: 'Magical Bean Woods', lvl: 15, music: 3, seed: 'golden_carrot', forage: ['magic_acorn', 'mushroom', 'magic_acorn'] }
};

// ---------- levels ----------
export const xpFor = l => Math.round(70 + 45 * (l - 1) + 11 * (l - 1) * (l - 1));   // xp from level l to l+1
export const LEVEL_UNLOCKS = {
  2: 'Potatoes, Wheat and the Compost Bin', 3: 'Tomatoes, Strawberries, the Scare-Bean and the Flower Meadow',
  4: 'Onions, Corn, Sprinklers and Cluck Beans', 5: 'Blueberries, the Coop, Quack Beans and the Mushroom Forest',
  6: 'Peppers, Sunflowers, Moo & Fluff Beans and the Bee-Bean Hive', 7: 'Eggplants, Pumpkins and Pumpkin Hills',
  8: 'Watermelons, the Big Barn and Oink Beans', 9: 'Super Sprinklers and Glow-Bug Beans', 10: 'The Crystal Garden and the Golden Bean Statue',
  11: 'The Sprout Spirit', 12: 'Rainbow Fields', 15: 'The Magical Bean Woods'
};

// ---------- villagers ----------
// look: variety + accessories; spots are named places in world.js
export const NPCS = {
  pinto: { name: 'Old Pinto', role: 'Farmer', variety: 'pinto', look: { hat: 'straw', scarf: 'red', boots: 'rain' }, mustache: true, voice: 0.8,
    shop: 'seeds', color: '#e0b083',
    lines: ['Back in my day, we grew beans uphill both ways!', 'Water early, harvest happy. That\'s the bean way.', 'Them carrots look *mighty fine*, sprout.', 'My knees creak like an old barn door. Heh!', 'A bean without a farm is just a snack.'] },
  mungo: { name: 'Mungo', role: 'Merchant', variety: 'mung', look: { hat: 'cap', backpack: 'bean' }, voice: 1.1, shop: 'store', color: '#5faa3a',
    lines: ['Tools, upgrades, creatures! Mungo has it ALL!', 'Coins in, happiness out. *Great deal!*', 'I once sold a cloud. It rained on me.', 'Upgrade that watering can, friend. Trust Mungo.'] },
  lima: { name: 'Dr. Lima', role: 'Scientist', variety: 'lima', look: { glasses: 'goggles' }, coat: true, voice: 1.25, shop: 'lab', color: '#c9e690',
    lines: ['Fascinating! Your *photosynthesis* is excellent today.', 'I am 87% sure that beans are the future.', 'Do NOT touch the green button. Or the blue one.', 'Rare crops have unusual *bean-ergy*. I need samples!'] },
  fava: { name: 'Chef Fava', role: 'Chef', variety: 'fava', look: { hat: 'chef' }, voice: 0.95, shop: 'cafe', color: '#d6dc8c',
    lines: ['Mamma mia! Fresh veggies make *magnifico* soup!', 'A pinch of salt, a pinch of love, a pinch of bean.', 'Bring me your best tomatoes and I will sing!', 'I tried cooking a cloud once. Mungo sold it to me.'] },
  navy: { name: 'Navy', role: 'Explorer', variety: 'navy', look: { hat: 'explorer', backpack: 'leaf', boots: 'cowboy' }, voice: 1.0, shop: 'explore', color: '#f4efe2',
    lines: ['Beyond those trees lies *adventure*! And more trees.', 'I mapped every region. Then I lost the map.', 'Level up and I will open new paths for you!', 'They say the Ancient Bean sleeps in the Magical Woods...'] },
  jelly: { name: 'Sir Jellybean', role: 'Rich Bean', variety: 'jelly', look: { hat: 'top', glasses: 'monocle', gloves: 'golden' }, voice: 1.15, shop: 'boutique', color: '#ff6fb5',
    lines: ['Darling, have you seen my *fabulous* new hat?', 'I only eat golden carrots. Plain ones are SO common.', 'Fashion is temporary. Beans are forever.', 'My mansion has 12 bathrooms. I use one.'] },
  snoozy: { name: 'Snoozy', role: 'Lazy Bean', variety: 'coffee', look: { hat: 'sleepy' }, sleepy: true, voice: 0.7, color: '#7a4b2c',
    lines: ['Zzz... five more minutes... zzz...', 'Huh? Oh. Hi. I was *resting my eyes*.', 'Working is great. I could watch it all day.', 'Ironic, right? A coffee bean that sleeps all day.'] }
};

// ---------- quests ----------
// goal types: talk, till, plant, water, harvest, sell(coins), meet(n villagers), level, upgrade, adopt, visit, deliver, build, collect
export const QUESTS = {
  m1: { main: true, title: 'A New Sprout', giver: 'pinto', desc: 'Old Pinto is waiting by the seed crate. Say hello!', goals: [{ t: 'talk', npc: 'pinto', n: 1, label: 'Talk to Old Pinto' }], reward: { coins: 50, xp: 15, items: { carrot_seed: 6 } }, next: 'm2' },
  m2: { main: true, title: 'Dig In', giver: 'pinto', desc: 'Grab the hoe (1) and till the soil in the field.', goals: [{ t: 'till', n: 6, label: 'Till 6 plots' }], reward: { xp: 20 }, next: 'm3' },
  m3: { main: true, title: 'Seeds of Hope', giver: 'pinto', desc: 'Pick the seed bag (3) and plant seeds in the tilled plots.', goals: [{ t: 'plant', n: 6, label: 'Plant 6 seeds' }], reward: { xp: 20, coins: 20 }, next: 'm4' },
  m4: { main: true, title: 'Thirsty Beans', giver: 'pinto', desc: 'Water your seeds with the watering can (2). Refill it at the well or the pond.', goals: [{ t: 'water', n: 6, label: 'Water 6 plots' }], reward: { xp: 20 }, next: 'm5' },
  m5: { main: true, title: 'First Harvest', giver: 'pinto', desc: 'Wet crops grow. When they sparkle they are ready: harvest them!', goals: [{ t: 'harvest', n: 5, label: 'Harvest 5 crops' }], reward: { xp: 30, coins: 30 }, next: 'm6' },
  m6: { main: true, title: 'Market Day', giver: 'pinto', desc: 'Sell your crops at the Veggie Stand by the road.', goals: [{ t: 'sell', n: 100, label: 'Earn 100 coins at the Veggie Stand' }], reward: { xp: 50, coins: 50 }, next: 'm7', unlock: 'village' },
  m7: { main: true, title: 'Meet the Neighbors', giver: 'pinto', desc: 'The bridge is fixed! Cross it and meet the beans of Beanbury Village.', goals: [{ t: 'meet', n: 6, label: 'Talk to 6 villagers' }], reward: { xp: 60, coins: 100 }, next: 'm8' },
  m8: { main: true, title: 'Growing Ambitions', giver: 'navy', desc: 'Reach level 3, then Navy the Explorer opens the gate to the Flower Meadow.', goals: [{ t: 'level', n: 3, label: 'Reach level 3' }, { t: 'visit', region: 'meadow', n: 1, label: 'Visit the Flower Meadow' }], reward: { xp: 60, coins: 150 }, next: 'm9' },
  m9: { main: true, title: 'Bigger and Better', giver: 'mungo', desc: 'Mungo upgrades tools. A bigger watering can saves a lot of walking!', goals: [{ t: 'upgrade', tool: 'can', n: 2, label: 'Upgrade the Watering Can to level 2' }], reward: { xp: 80, items: { fertilizer: 5 } }, next: 'm10' },
  m10: { main: true, title: 'Creature Comforts', giver: 'mungo', desc: 'Adopt a bean creature from Mungo and give it a home in your pen.', goals: [{ t: 'level', n: 4, label: 'Reach level 4' }, { t: 'adopt', n: 1, label: 'Adopt a bean creature' }], reward: { xp: 100, items: { creature_food: 5 } }, next: 'm11' },
  m11: { main: true, title: 'Into the Mushroom Forest', giver: 'navy', desc: 'Something glows in the forest west of your farm.', goals: [{ t: 'level', n: 5, label: 'Reach level 5' }, { t: 'visit', region: 'mushroom', n: 1, label: 'Visit the Mushroom Forest' }, { t: 'collect', item: 'mushroom', n: 3, label: 'Pick 3 mushrooms' }], reward: { xp: 150, coins: 300 }, next: 'm12' },
  m12: { main: true, title: 'Pumpkin Pride', giver: 'fava', desc: 'Chef Fava wants a real pumpkin for the Harvest Soup.', goals: [{ t: 'level', n: 7, label: 'Reach level 7' }, { t: 'visit', region: 'pumpkin', n: 1, label: 'Visit Pumpkin Hills' }, { t: 'deliver', item: 'pumpkin', npc: 'fava', n: 1, label: 'Give Chef Fava a pumpkin' }], reward: { xp: 250, coins: 600 }, next: 'm13' },
  m13: { main: true, title: 'Crystal Clear', giver: 'lima', desc: 'Dr. Lima needs crystal shards from the snowy Crystal Garden.', goals: [{ t: 'level', n: 10, label: 'Reach level 10' }, { t: 'visit', region: 'crystal', n: 1, label: 'Visit the Crystal Garden' }, { t: 'deliver', item: 'crystal_shard', npc: 'lima', n: 3, label: 'Give Dr. Lima 3 crystal shards' }], reward: { xp: 400, coins: 1000, items: { crystal_potato_seed: 3 } }, next: 'm14' },
  m14: { main: true, title: 'Over the Rainbow', giver: 'navy', desc: 'Grow a Rainbow Strawberry from the Rainbow Fields.', goals: [{ t: 'level', n: 12, label: 'Reach level 12' }, { t: 'visit', region: 'rainbow', n: 1, label: 'Visit the Rainbow Fields' }, { t: 'harvest', crop: 'rainbow_strawberry', n: 1, label: 'Harvest a Rainbow Strawberry' }], reward: { xp: 600, coins: 1500, variety: 'rainbow' }, next: 'm15' },
  m15: { main: true, title: 'The Ancient Bean', giver: 'navy', desc: 'Bring a Moon Flower to the Ancient Bean deep in the Magical Bean Woods.', goals: [{ t: 'level', n: 15, label: 'Reach level 15' }, { t: 'visit', region: 'woods', n: 1, label: 'Enter the Magical Bean Woods' }, { t: 'deliver', item: 'moon_flower', npc: 'ancient', n: 1, label: 'Give the Ancient Bean a Moon Flower' }], reward: { xp: 1500, coins: 5000, acc: ['hat', 'crown'] }, next: null },
  // side quests (offered by villagers: a ! bubble over their head)
  s_lazy: { title: 'Wake Up, Snoozy!', giver: 'snoozy', min: 'm7', desc: 'Snoozy needs a wild coffee bean from the Mushroom Forest to wake up.', goals: [{ t: 'deliver', item: 'coffee_bean', npc: 'snoozy', n: 1, label: 'Give Snoozy a Wild Coffee Bean' }], reward: { xp: 120, acc: ['hat', 'sleepy'], items: { super_fert: 2 } } },
  s_chef: { title: 'Soup of the Day', giver: 'fava', min: 'm7', desc: 'Chef Fava is cooking veggie soup and needs ingredients.', goals: [{ t: 'deliver', item: 'carrot', npc: 'fava', n: 4, label: 'Give 4 carrots' }, { t: 'deliver', item: 'potato', npc: 'fava', n: 3, label: 'Give 3 potatoes' }], reward: { xp: 100, coins: 350, acc: ['hat', 'chef'] } },
  s_sci: { title: 'For Science!', giver: 'lima', min: 'm7', desc: 'Dr. Lima wants to study wild mushrooms.', goals: [{ t: 'deliver', item: 'mushroom', npc: 'lima', n: 3, label: 'Give 3 mushrooms' }], reward: { xp: 120, acc: ['glasses', 'goggles'], items: { glowing_blueberry_seed: 2 } } },
  s_rich: { title: 'Fancy Feast', giver: 'jelly', min: 'm7', desc: 'Sir Jellybean only eats the finest food: a Golden Carrot!', goals: [{ t: 'deliver', item: 'golden_carrot', npc: 'jelly', n: 1, label: 'Give a Golden Carrot' }], reward: { xp: 300, coins: 1200, acc: ['glasses', 'monocle'] } },
  s_explore: { title: 'Explorer\'s Badge', giver: 'navy', min: 'm8', desc: 'Visit 4 different regions outside the farm and village.', goals: [{ t: 'regions', n: 4, label: 'Visit 4 wild regions' }], reward: { xp: 250, acc: ['hat', 'explorer'], coins: 500 } },
  s_merchant: { title: 'Big Seller', giver: 'mungo', min: 'm7', desc: 'Sell 60 crops at your Veggie Stand.', goals: [{ t: 'sellCount', n: 60, label: 'Sell 60 crops' }], reward: { xp: 200, coins: 400, slots: 8 } },
  s_pinto: { title: 'Bean Feed', giver: 'pinto', min: 'm10', desc: 'Feed your creatures at the trough 3 times.', goals: [{ t: 'feed', n: 3, label: 'Fill the trough 3 times' }], reward: { xp: 120, items: { creature_food: 10 } } }
};
export const MAIN_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15'];

// the request board in the village: daily deliveries
export const REQUESTERS = ['fava', 'mungo', 'lima', 'jelly', 'pinto', 'navy'];

// shop stock: which seeds each shop sells
export const SHOPS = {
  crate: { title: 'Seed Crate', owner: 'pinto', seeds: ['carrot', 'lettuce', 'potato', 'wheat'], items: [] },
  seeds: { title: 'Pinto\'s Seed Barn', owner: 'pinto', seeds: BASIC_CROPS, items: ['fertilizer'] },
  store: { title: 'Mungo\'s General Store', owner: 'mungo', items: ['fertilizer', 'super_fert', 'creature_food'], tools: true, creatures: true, expand: true, backpack: true },
  boutique: { title: 'Jellybean Boutique', owner: 'jelly', fashion: true },
  cafe: { title: 'Café Fava', owner: 'fava', buys: true },
  lab: { title: 'Dr. Lima\'s Lab', owner: 'lima', research: true },
  explore: { title: 'Explorer\'s Hut', owner: 'navy', regions: true }
};
export const FIELD_SIZES = [[8, 6], [12, 8], [16, 10]];
export const FIELD_COST = [0, 1500, 6000];
