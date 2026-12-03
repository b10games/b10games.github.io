// All the game's content in one place: crops, items, tools, buildings, creatures, bean varieties,
// accessories, the villagers, the regions and the quests.

export const T = 1.5;                         // one farm tile (metres)
export const DAY_LEN = 720;                   // real seconds for 24 game hours (12 minutes)
export const MOIST_TIME = 150;                // seconds a watered plot stays wet
export const RARITY = {
  common: { name: 'Common', col: '#b9c4cf' }, uncommon: { name: 'Uncommon', col: '#6bd46a' },
  rare: { name: 'Rare', col: '#4fa6ff' }, epic: { name: 'Epic', col: '#b96bff' }, legendary: { name: 'Legendary', col: '#ffc23a' },
  mythical: { name: 'Mythical', col: '#ff4fd8' }
};
// Every crop rolls a rarity when it gets ripe. Better rarities glow with a coloured outline in the garden
// and sell for much more. chance = the base chance (fertilizer and luck make the good ones likelier).
export const TIERS = [
  { id: 'common', mult: 1, chance: 0 },
  { id: 'uncommon', mult: 1.5, chance: 0.22 },
  { id: 'rare', mult: 2.5, chance: 0.10 },
  { id: 'epic', mult: 5, chance: 0.04 },
  { id: 'legendary', mult: 12, chance: 0.012 },
  { id: 'mythical', mult: 40, chance: 0.003 }
];
// the item you get from a crop of a rarity (common is the plain crop)
export const tierItem = (crop, t) => t > 0 ? crop + '__' + TIERS[t].id : crop;

// ---------- crops ----------
// grow: seconds of wet soil from seed to harvest; regrow: seconds to fruit again after a harvest
// kind picks the 3D model (crops.js); rare: the rare version that can pop out of a harvest
export const CROPS = {
  // starter crops
  carrot:     { name: 'Carrot', icon: '🥕', seed: 15, sell: 33, grow: 55, xp: 4, lvl: 1, kind: 'root', col: '#ff8a26', leaf: '#5cc94a' },
  radish:     { name: 'Radish', icon: '🔴', seed: 38, sell: 82, grow: 60, xp: 4, lvl: 1, kind: 'root', col: '#e8364f', leaf: '#62c24a', tip: '#ffffff' },
  lettuce:    { name: 'Lettuce', icon: '🥬', seed: 60, sell: 130, grow: 70, xp: 5, lvl: 1, kind: 'leafy', col: '#9ee05a', leaf: '#6cc947' },
  potato:     { name: 'Potato', icon: '🥔', seed: 110, sell: 250, grow: 90, xp: 6, lvl: 2, kind: 'tuber', col: '#c9995a', leaf: '#4fa23c' },
  beet:       { name: 'Beet', icon: '🟣', seed: 240, sell: 540, grow: 95, xp: 6, lvl: 2, kind: 'root', col: '#a0204a', leaf: '#4fa84a' },
  wheat:      { name: 'Wheat', icon: '🌾', seed: 160, sell: 360, grow: 85, xp: 6, lvl: 2, kind: 'grain', col: '#f0c75a', leaf: '#a8c24a' },
  // regrowing and mid crops
  tomato:     { name: 'Tomato', icon: '🍅', seed: 380, sell: 140, grow: 78, regrow: 36, xp: 7, lvl: 3, kind: 'vine', col: '#ff4a3a', leaf: '#3f9e3a', fruit: 'round' },
  cauliflower:{ name: 'Cauliflower', icon: '🥦', seed: 480, sell: 1000, grow: 120, xp: 8, lvl: 3, kind: 'leafy', col: '#f6f1df', leaf: '#5aa848', bumpy: true },
  strawberry: { name: 'Strawberry', icon: '🍓', seed: 680, sell: 210, grow: 66, regrow: 29, xp: 8, lvl: 3, kind: 'berry', col: '#ff3a5a', leaf: '#3fa84a' },
  pea:        { name: 'Pea Pod', icon: '🟢', seed: 780, sell: 260, grow: 66, regrow: 32, xp: 8, lvl: 3, kind: 'vine', col: '#6ad04a', leaf: '#3f9e3a', fruit: 'long' },
  onion:      { name: 'Onion', icon: '🧅', seed: 900, sell: 2000, grow: 115, xp: 9, lvl: 4, kind: 'bulb', col: '#e0a2c8', leaf: '#6fc24a' },
  garlic:     { name: 'Garlic', icon: '🧄', seed: 1600, sell: 3600, grow: 140, xp: 10, lvl: 4, kind: 'bulb', col: '#f4efe2', leaf: '#7ac24a' },
  corn:       { name: 'Corn', icon: '🌽', seed: 1400, sell: 2900, grow: 165, xp: 11, lvl: 4, kind: 'stalk', col: '#ffd23a', leaf: '#5db83e' },
  blueberry:  { name: 'Blueberry', icon: '🫐', seed: 2100, sell: 600, grow: 108, regrow: 39, xp: 10, lvl: 5, kind: 'berry', col: '#4a63ff', leaf: '#3e8f45' },
  grape:      { name: 'Grapes', icon: '🍇', seed: 3300, sell: 840, grow: 114, regrow: 42, xp: 11, lvl: 5, kind: 'vine', col: '#8a3fd0', leaf: '#4a9a3a', fruit: 'bunch' },
  cucumber:   { name: 'Cucumber', icon: '🥒', seed: 4000, sell: 1000, grow: 96, regrow: 39, xp: 11, lvl: 5, kind: 'vine', col: '#3a9a3a', leaf: '#4a9a3a', fruit: 'long' },
  pepper:     { name: 'Hot Pepper', icon: '🌶️', seed: 4800, sell: 1300, grow: 90, regrow: 39, xp: 12, lvl: 6, kind: 'vine', col: '#ff3322', leaf: '#46a63a', fruit: 'long' },
  sunflower:  { name: 'Sunflower', icon: '🌻', seed: 6800, sell: 15000, grow: 220, xp: 15, lvl: 6, kind: 'flower', col: '#ffd000', leaf: '#5aae3c' },
  red_cabbage:{ name: 'Red Cabbage', icon: '🥬', seed: 7800, sell: 17000, grow: 210, xp: 15, lvl: 6, kind: 'leafy', col: '#8a3fd0', leaf: '#6a4a9a' },
  eggplant:   { name: 'Eggplant', icon: '🍆', seed: 9800, sell: 21000, grow: 200, xp: 15, lvl: 7, kind: 'vine', col: '#7a3fb0', leaf: '#4c9a3c', fruit: 'egg' },
  pumpkin:    { name: 'Pumpkin', icon: '🎃', seed: 14000, sell: 32000, grow: 280, xp: 19, lvl: 7, kind: 'gourd', col: '#ff8a1a', leaf: '#4f9e36' },
  // big money crops
  watermelon: { name: 'Watermelon', icon: '🍉', seed: 22000, sell: 50000, grow: 300, xp: 21, lvl: 8, kind: 'gourd', col: '#3aa03a', leaf: '#4f9e36', stripes: true },
  pineapple:  { name: 'Pineapple', icon: '🍍', seed: 36000, sell: 78000, grow: 320, xp: 24, lvl: 8, kind: 'pineapple', col: '#f2b632', leaf: '#3f9a4a' },
  prickly_pear:{ name: 'Prickly Pear', icon: '🌵', seed: 45000, sell: 11000, grow: 204, regrow: 58, xp: 25, lvl: 8, kind: 'cactus', col: '#ff7a3a', leaf: '#5aaf6a' },
  apple:      { name: 'Apple Tree', icon: '🍎', seed: 57000, sell: 10000, grow: 216, regrow: 58, xp: 26, lvl: 9, kind: 'tree', col: '#ff3b3b', leaf: '#4cb04a', short: 'Apple', big: true },
  cherry:     { name: 'Cherry Tree', icon: '🍒', seed: 78000, sell: 16000, grow: 228, regrow: 62, xp: 30, lvl: 9, kind: 'tree', col: '#d8203a', leaf: '#3fa04a', short: 'Cherries', big: true },
  giant_pumpkin: { name: 'Giant Pumpkin', icon: '🎃', seed: 90000, sell: 200000, grow: 420, xp: 60, lvl: 9, kind: 'gourd', col: '#ff7a00', leaf: '#4f9e36', giant: true, big: true, special: true },
  glowing_blueberry: { name: 'Glowing Blueberry', icon: '🫐', seed: 140000, sell: 33000, grow: 156, regrow: 52, xp: 32, lvl: 10, kind: 'berry', col: '#5fe8ff', leaf: '#2f6f6a', glow: '#38d8ff', special: true },
  dragon_fruit: { name: 'Dragon Fruit', icon: '🐉', seed: 200000, sell: 45000, grow: 228, regrow: 55, xp: 36, lvl: 10, kind: 'cactus', col: '#ff3fa0', leaf: '#4caf6a', special: true },
  lemon:      { name: 'Lemon Tree', icon: '🍋', seed: 240000, sell: 54000, grow: 240, regrow: 65, xp: 40, lvl: 10, kind: 'tree', col: '#fff04a', leaf: '#4cb04a', short: 'Lemon', big: true, special: true },
  crystal_potato: { name: 'Crystal Potato', icon: '💠', seed: 300000, sell: 660000, grow: 300, xp: 45, lvl: 11, kind: 'tuber', col: '#9be8ff', leaf: '#6aa6c9', crystal: true, special: true },
  coconut:    { name: 'Coconut Palm', icon: '🥥', seed: 450000, sell: 100000, grow: 252, regrow: 65, xp: 48, lvl: 11, kind: 'tree', col: '#7a4a24', leaf: '#3fae5a', palm: true, short: 'Coconut', special: true, big: true },
  rainbow_strawberry: { name: 'Rainbow Strawberry', icon: '🍓', seed: 680000, sell: 150000, grow: 180, regrow: 52, xp: 50, lvl: 12, kind: 'berry', col: '#ff5ac8', leaf: '#3fa84a', rainbow: true, special: true },
  star_fruit: { name: 'Star Fruit Tree', icon: '⭐', seed: 1000000, sell: 240000, grow: 270, regrow: 72, xp: 60, lvl: 12, kind: 'tree', col: '#ffe14d', leaf: '#3a9e8a', star: true, short: 'Star Fruit', special: true, big: true },
  moon_flower: { name: 'Moon Flower', icon: '🌙', seed: 1500000, sell: 3300000, grow: 360, xp: 70, lvl: 13, kind: 'flower', col: '#cfd8ff', leaf: '#3f6f8a', glow: '#9fb4ff', special: true },
  ice_berry:  { name: 'Ice Berry', icon: '🧊', seed: 2000000, sell: 450000, grow: 228, regrow: 72, xp: 72, lvl: 13, kind: 'berry', col: '#bff8ff', leaf: '#4a8aa8', glow: '#7fe8ff', special: true },
  dragon_pepper: { name: 'Dragon Pepper', icon: '🔥', seed: 2400000, sell: 570000, grow: 252, regrow: 78, xp: 75, lvl: 14, kind: 'vine', col: '#ff5a10', leaf: '#2f6a3a', fruit: 'long', special: true },
  golden_carrot: { name: 'Golden Carrot', icon: '🥕', seed: 3800000, sell: 8200000, grow: 400, xp: 90, lvl: 15, kind: 'root', col: '#ffcc33', leaf: '#e8c440', gold: true, special: true },
  galaxy_melon: { name: 'Galaxy Melon', icon: '🌌', seed: 9000000, sell: 20000000, grow: 540, xp: 120, lvl: 15, kind: 'gourd', col: '#4a2a9a', leaf: '#3a3a8a', galaxy: true, glow: '#8a6aff', special: true },
  sun_melon:  { name: 'Sun Melon', icon: '🌞', seed: 22000000, sell: 51000000, grow: 600, xp: 150, lvl: 16, kind: 'gourd', col: '#ffb000', leaf: '#5a9e36', glow: '#ff9a00', special: true },
  phoenix_flower: { name: 'Phoenix Flower', icon: '🔥', seed: 60000000, sell: 140000000, grow: 660, xp: 190, lvl: 17, kind: 'flower', col: '#ff5a10', leaf: '#8a3a1a', glow: '#ff6a1a', special: true },
  magic_beanstalk: { name: 'Magic Beanstalk', icon: '🫘', seed: 180000000, sell: 400000000, grow: 720, xp: 250, lvl: 18, kind: 'stalk', col: '#7aff6a', leaf: '#3ac85a', glow: '#5aff8a', special: true }
};
// how fancy a seed looks in the shop: by how much it costs
export const seedRarity = c => { const p = CROPS[c].seed; return p >= 2e6 ? 'mythical' : p >= 4e5 ? 'legendary' : p >= 6e4 ? 'epic' : p >= 8000 ? 'rare' : p >= 800 ? 'uncommon' : 'common'; };
export const BASIC_CROPS = Object.keys(CROPS).filter(k => !CROPS[k].special);

// ---------- items ----------
export const ITEMS = {};
for (const [id, c] of Object.entries(CROPS)) {
  const nm = c.short || c.name;
  ITEMS[id] = { name: nm, icon: c.icon, sell: c.sell, cat: 'crop', rarity: 'common', crop: id, tier: 0 };
  TIERS.forEach((t, i) => { if (i) ITEMS[tierItem(id, i)] = { name: RARITY[t.id].name + ' ' + nm, icon: c.icon, sell: Math.round(c.sell * t.mult), cat: 'crop', rarity: t.id, crop: id, tier: i }; });
  ITEMS[id + '_seed'] = { name: c.name + ' Seeds', icon: c.icon, sell: Math.max(1, Math.round(c.seed / 2)), cat: 'seed', rarity: seedRarity(id), seedOf: id, price: c.seed };
}
// ---------- sprinklers: put them anywhere on your farm; crops in the blue square around them grow faster ----------
// r = how many squares they reach on every side (1 = a 3x3 square), speed = growth, luck = better rarities
export const SPRINKLERS = {
  sprinkler:        { name: 'Sprinkler', icon: '💧', price: 2500, r: 1, speed: 1.5, luck: 1, rarity: 'uncommon', col: '#5ab0ff', desc: 'Waters a 3x3 square. Crops there grow 1.5x faster.' },
  big_sprinkler:    { name: 'Big Sprinkler', icon: '💦', price: 25000, r: 2, speed: 1.75, luck: 1.25, rarity: 'rare', col: '#3a8aff', desc: 'Waters a 5x5 square. Crops grow 1.75x faster and are a bit luckier.' },
  super_sprinkler:  { name: 'Super Sprinkler', icon: '🌊', price: 200000, r: 3, speed: 2, luck: 1.6, rarity: 'epic', col: '#b46bff', desc: 'Waters a 7x7 square. Crops grow 2x faster, better rarities 1.6x likelier.' },
  golden_sprinkler: { name: 'Golden Sprinkler', icon: '⛲', price: 1500000, r: 4, speed: 2.5, luck: 2.5, rarity: 'legendary', col: '#ffcc33', desc: 'Waters a 9x9 square. Crops grow 2.5x faster, better rarities 2.5x likelier!' }
};
// ---------- the mine: rocks with ore in them, and the pickaxes from the blacksmith ----------
// hard = the pickaxe power you need, hp = hits with a pickaxe that is just strong enough, back = seconds until a new rock grows
export const ORES = {
  stone:   { name: 'Stone', icon: '🪨', sell: 10, hard: 1, hp: 3, col: '#a8a49c', back: 20, xp: 1 },
  copper:  { name: 'Copper Ore', icon: '🟠', sell: 45, hard: 1, hp: 4, col: '#e8813a', back: 30, xp: 2 },
  iron:    { name: 'Iron Ore', icon: '🔩', sell: 220, hard: 2, hp: 6, col: '#d8dde4', back: 40, xp: 4 },
  gold:    { name: 'Gold Ore', icon: '🟡', sell: 1200, hard: 3, hp: 8, col: '#ffcc33', back: 55, xp: 8 },
  ruby:    { name: 'Ruby', icon: '🔴', sell: 6500, hard: 4, hp: 10, col: '#ff2a55', back: 75, xp: 15 },
  diamond: { name: 'Diamond', icon: '💠', sell: 32000, hard: 5, hp: 12, col: '#8af0ff', back: 100, xp: 30 },
  galaxy:  { name: 'Galaxy Crystal', icon: '🌌', sell: 180000, hard: 6, hp: 16, col: '#9a6aff', back: 150, xp: 60 }
};
export const PICKAXES = {
  wood:    { name: 'Wooden Pickaxe', power: 1, price: 0, col: '#b07a45', rarity: 'common', desc: 'Breaks Stone and Copper.' },
  stone:   { name: 'Stone Pickaxe', power: 2, price: 2000, col: '#9a968e', rarity: 'common', desc: 'Breaks Iron. Faster on Stone and Copper.' },
  iron:    { name: 'Iron Pickaxe', power: 3, price: 15000, col: '#d8dde4', rarity: 'uncommon', desc: 'Breaks Gold.' },
  gold:    { name: 'Gold Pickaxe', power: 4, price: 90000, col: '#ffcc33', rarity: 'rare', desc: 'Breaks Rubies.' },
  ruby:    { name: 'Ruby Pickaxe', power: 5, price: 500000, col: '#ff2a55', rarity: 'epic', desc: 'Breaks Diamonds.' },
  diamond: { name: 'Diamond Pickaxe', power: 6, price: 3000000, col: '#8af0ff', rarity: 'legendary', desc: 'Breaks Galaxy Crystals.' },
  galaxy:  { name: 'Galaxy Pickaxe', power: 8, price: 20000000, col: '#9a6aff', rarity: 'mythical', desc: 'Smashes everything in 1-2 hits. It sparkles!' }
};
// ---------- the Bean Forest: trees you chop with your axe. They fall over, leave a stump and grow back ----------
export const TREES = {
  oak:    { name: 'Oak Tree', geo: 'round', hp: 4, wood: [2, 3], back: 35, xp: 3 },
  pine:   { name: 'Pine Tree', geo: 'pine', hp: 5, wood: [3, 4], back: 45, xp: 4 },
  maple:  { name: 'Maple Tree', geo: 'autumn', hp: 6, wood: [4, 6], back: 55, xp: 5 },
  golden: { name: 'Golden Tree', geo: 'golden', hp: 10, wood: [1, 1], item: 'golden_wood', back: 150, xp: 30 }
};
// ---------- your house: upgrade it at the mailbox (coins + wood); every level is bigger ----------
export const HOUSE_LEVELS = [
  null,
  { name: 'Little Cottage', coins: 0, wood: 0, desc: 'A small, cozy start.' },
  { name: 'Farmhouse', coins: 30000, wood: 25, desc: 'A proper farmhouse with a porch and flower boxes.' },
  { name: 'Big Farmhouse', coins: 250000, wood: 80, desc: 'Two floors! Room for the whole bean family.' },
  { name: 'Bean Villa', coins: 2000000, wood: 200, desc: 'Two floors, a tower and a purple roof. Fancy!' },
  { name: 'Bean Mansion', coins: 15000000, wood: 500, desc: 'Three floors, two towers and golden trim. The biggest house in Beanland!' }
];
for (const [id, W] of Object.entries(SPRINKLERS)) ITEMS[id] = { name: W.name, icon: W.icon, sell: 0, cat: 'sprinkler', rarity: W.rarity, price: W.price, desc: W.desc, build: id };
for (const [id, O] of Object.entries(ORES)) ITEMS[id] = { name: O.name, icon: O.icon, sell: O.sell, cat: 'ore', rarity: { stone: 'common', copper: 'common', iron: 'uncommon', gold: 'rare', ruby: 'epic', diamond: 'legendary', galaxy: 'mythical' }[id] };
Object.assign(ITEMS, {
  wood:         { name: 'Wood', icon: '🪵', sell: 30, cat: 'wood', rarity: 'common', desc: 'Chopped in the Bean Forest. Sell it, or use it to make your house bigger (at your mailbox).' },
  golden_wood:  { name: 'Golden Wood', icon: '✨', sell: 4500, cat: 'wood', rarity: 'legendary', desc: 'From a rare Golden Tree. Worth a lot of coins!' },
  fertilizer:   { name: 'Fertilizer', icon: '🟤', sell: 10, cat: 'tool', rarity: 'common', price: 100, desc: 'Old fertilizer.' },
  super_fert:   { name: 'Super Fertilizer', icon: '🌟', sell: 40, cat: 'tool', rarity: 'rare', price: 1500, desc: 'Old super fertilizer.' },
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
  scarecrow:      { name: 'Scare-Bean', icon: '🎎', cost: 250, lvl: 3, w: 1, d: 1, field: true, desc: 'A scarecrow bean. Crow beans stay away (7 m).' },
  beehive:        { name: 'Bee-Bean Hive', icon: '🐝', cost: 800, lvl: 6, w: 1, d: 1, desc: 'Bee beans make honey. Faster near flowers.' },
  lamp:           { name: 'Lamp Post', icon: '🏮', cost: 80, lvl: 1, w: 1, d: 1, deco: true, desc: 'Glows at night. Fireflies love it.' },
  fence:          { name: 'Fence', icon: '🪵', cost: 15, lvl: 1, w: 1, d: 1, deco: true, desc: 'A little wooden fence.' },
  flowerpot:      { name: 'Flower Pot', icon: '🌷', cost: 30, lvl: 1, w: 1, d: 1, deco: true, desc: 'Pretty flowers.' },
  bench:          { name: 'Bench', icon: '🪑', cost: 120, lvl: 2, w: 2, d: 1, deco: true, desc: 'Sit and watch your beans grow.' },
  statue:         { name: 'Golden Bean Statue', icon: '🗿', cost: 2500, lvl: 10, w: 1, d: 1, deco: true, desc: 'A shiny monument to beans. +5% sell price.' },
  path:           { name: 'Stone Path', icon: '🪨', cost: 5, lvl: 1, w: 1, d: 1, deco: true, flat: true, desc: 'A stepping stone.' }
};
// sprinklers are placed from the backpack (they go in the field or anywhere around it)
for (const [id, W] of Object.entries(SPRINKLERS)) BUILDS[id] = { name: W.name, icon: W.icon, cost: 0, lvl: 1, w: 1, d: 1, any: true, item: id, desc: W.desc };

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
  kidney:   { name: 'Red Bean', c1: '#ef5a4c', c2: '#e86a72', pattern: 'gloss', unlock: { lvl: 1 } },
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
    none: { name: 'No Hat', price: 0, icon: '🚫' }, straw: { name: 'Straw Hat', price: 0, icon: '👒' }, party: { name: 'Party Hat', price: 120, icon: '🥳' },
    cap: { name: 'Farm Cap', price: 150, icon: '🧢' }, beanie: { name: 'Cozy Beanie', price: 200, icon: '🧶' }, sleepy: { name: 'Sleepy Cap', price: 280, icon: '😴' },
    flower: { name: 'Flower Crown', price: 350, icon: '🌸' }, bunny: { name: 'Bunny Ears', price: 380, icon: '🐰' }, explorer: { name: 'Explorer Hat', price: 400, icon: '🧭' },
    cowboy: { name: 'Cowboy Hat', price: 450, icon: '🤠' }, propeller: { name: 'Propeller Cap', price: 500, icon: '🚁', desc: 'It spins!' }, chef: { name: 'Chef Hat', price: 550, icon: '👨‍🍳' },
    farmer: { name: 'Farmer Hat', price: 600, icon: '👨‍🌾', desc: 'A real farmer\'s hat, with wheat and a carrot tucked in.', rarity: 'rare' },
    pirate: { name: 'Pirate Hat', price: 650, icon: '🏴‍☠️' }, viking: { name: 'Viking Helmet', price: 800, icon: '🪖' }, top: { name: 'Top Hat', price: 900, icon: '🎩' },
    halo: { name: 'Golden Halo', price: 1500, icon: '😇', desc: 'It glows and floats!', rarity: 'epic' }, crown: { name: 'Bean Crown', quest: 'm15', icon: '👑', rarity: 'legendary' }
  },
  glasses: {
    none: { name: 'No Glasses', price: 0, icon: '🚫' }, round: { name: 'Round Glasses', price: 180, icon: '👓' }, threed: { name: '3D Glasses', price: 250, icon: '🎬' },
    sun: { name: 'Sunglasses', price: 300, icon: '🕶️', desc: 'Super cool.' }, heart: { name: 'Heart Glasses', price: 350, icon: '💖' }, star: { name: 'Star Glasses', price: 420, icon: '⭐' },
    disguise: { name: 'Disguise Glasses', price: 550, icon: '🥸', desc: 'Nobody will know it is you.' }, goggles: { name: 'Lab Goggles', price: 600, icon: '🥽' }, monocle: { name: 'Fancy Monocle', price: 750, icon: '🧐' }
  },
  scarf: { none: { name: 'Nothing', price: 0, icon: '🚫' }, red: { name: 'Red Scarf', price: 140, icon: '🧣' }, striped: { name: 'Striped Scarf', price: 220, icon: '🧣' }, bowtie: { name: 'Bow Tie', price: 260, icon: '🎀' }, rainbow: { name: 'Rainbow Scarf', price: 700, icon: '🌈' } },
  boots: { none: { name: 'No Boots', price: 0, icon: '🚫' }, rain: { name: 'Rain Boots', price: 160, icon: '👢' }, sneakers: { name: 'Sneakers', price: 260, icon: '👟' }, cowboy: { name: 'Cowboy Boots', price: 400, icon: '🤠' } },
  backpack: { none: { name: 'Nothing', price: 0, icon: '🚫' }, leaf: { name: 'Leaf Pack', price: 200, icon: '🍃' }, bean: { name: 'Bean Pack', price: 350, icon: '🫘' }, wings: { name: 'Butterfly Wings', price: 900, icon: '🦋', desc: 'They flap!', rarity: 'epic' }, rocket: { name: 'Toy Rocket', price: 1200, icon: '🚀', desc: 'Flames when you run!' } },
  gloves: { none: { name: 'No Gloves', price: 0, icon: '🚫' }, garden: { name: 'Garden Gloves', price: 100, icon: '🧤' }, golden: { name: 'Golden Gloves', price: 2000, icon: '✨', rarity: 'legendary' } }
};
export const ACC_SLOTS = ['hat', 'glasses', 'scarf', 'boots', 'backpack', 'gloves'];
export const ACC_TABS = { hat: '🎩 Hats', glasses: '🕶️ Glasses', scarf: '🧣 Neck', boots: '👢 Boots', backpack: '🎒 Back', gloves: '🧤 Gloves' };

// ---------- regions ----------
export const REGIONS = {
  farm: { name: 'Bean Farm', lvl: 0, music: 0, icon: '🏡' },
  city: { name: 'Bean City', lvl: 0, music: 1, icon: '🏙️' },
  mine: { name: 'Bean Mine', lvl: 0, music: 2, icon: '⛏️' },
  forest: { name: 'Bean Forest', lvl: 0, music: 2, icon: '🌲' }
};

// ---------- levels ----------
export const xpFor = l => Math.round(70 + 45 * (l - 1) + 11 * (l - 1) * (l - 1));   // xp from level l to l+1
export const LEVEL_UNLOCKS = {
  2: 'Potatoes and Wheat', 3: 'Tomatoes, Cauliflower, Strawberries and the Scare-Bean', 4: 'Onions, Corn and a bigger field',
  5: 'Blueberries and Grapes', 6: 'Peppers, Sunflowers and the Bee-Bean Hive', 7: 'Eggplants and Pumpkins',
  8: 'Watermelons and Pineapples', 9: 'Apple Trees and Giant Pumpkins', 10: 'Glowing Blueberries, Dragon Fruit and the Golden Bean Statue',
  11: 'Crystal Potatoes and Coconut Palms', 12: 'Rainbow Strawberries and Star Fruit Trees', 13: 'Moon Flowers and Ice Berries', 14: 'Dragon Peppers', 15: 'Golden Carrots and Galaxy Melons',
  16: 'Sun Melons', 17: 'Phoenix Flowers', 18: 'the Magic Beanstalk'
};

// ---------- villagers ----------
// look: variety + accessories; spots are named places in world.js
export const NPCS = {
  flint: { name: 'Flint', role: 'Blacksmith', variety: 'black', hold: 'hammer', look: { glasses: 'goggles', gloves: 'garden', boots: 'cowboy' }, mustache: true, voice: 0.75, shop: 'smith', color: '#ff8a3a', c1: '#5a5560',
    lines: ['*CLANG!* Oh, hello! Need a better pickaxe?', 'A good pickaxe makes rocks go *crumble*.', 'I made a pickaxe out of a diamond once. Then I made ten more.', 'The mine is up north, behind your farmhouse. Bring me stories!', 'Hot forge, warm heart. That\'s the smith way.'] },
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
// goal types: talk, plant, harvest, sell(coins), meet(n villagers), level, visit, deliver, build, collect, sprinkler, mine, rare
export const QUESTS = {
  m1: { main: true, title: 'A New Sprout', giver: 'pinto', desc: 'Old Pinto is waiting by the BUY stand. Click on him to say hello!', goals: [{ t: 'talk', npc: 'pinto', n: 1, label: 'Talk to Old Pinto' }], reward: { coins: 50, xp: 15, items: { carrot_seed: 6 } }, next: 'm2' },
  m2: { main: true, title: 'Plant Some Seeds', giver: 'pinto', desc: 'Pick a seed at the bottom of the screen, then click a square in the brown field to plant it.', goals: [{ t: 'plant', n: 6, label: 'Plant 6 seeds' }], reward: { xp: 25, coins: 20 }, next: 'm3' },
  m3: { main: true, title: 'First Harvest', giver: 'pinto', desc: 'Crops grow all by themselves. When they sparkle, click them to harvest!', goals: [{ t: 'harvest', n: 5, label: 'Harvest 5 crops' }], reward: { xp: 30, coins: 30 }, next: 'm4' },
  m4: { main: true, title: 'Market Day', giver: 'pinto', desc: 'Click the green SELL stand and sell your crops for coins.', goals: [{ t: 'sell', n: 100, label: 'Earn 100 coins at the SELL stand' }], reward: { xp: 50, coins: 50 }, next: 'm5' },
  m5: { main: true, title: 'Shopping Time', giver: 'pinto', desc: 'Click the blue BUY stand and buy new seeds to plant.', goals: [{ t: 'buy', n: 5, label: 'Buy 5 seeds at the BUY stand' }], reward: { xp: 40, coins: 40 }, next: 'm6' },
  m6: { main: true, title: 'Growing Up', giver: 'pinto', desc: 'Keep planting, harvesting and selling to reach level 3.', goals: [{ t: 'level', n: 3, label: 'Reach level 3' }], reward: { xp: 40, coins: 100 }, next: 'm7' },
  m7: { main: true, title: 'Tomato Time', giver: 'pinto', desc: 'Buy tomato seeds at the BUY stand, plant them and harvest 5 tomatoes.', goals: [{ t: 'harvest', crop: 'tomato', n: 5, label: 'Harvest 5 tomatoes' }], reward: { xp: 80, coins: 500, items: { sprinkler: 1 } }, next: 'm8' },
  m8: { main: true, title: 'A Bigger Farm', giver: 'pinto', desc: 'Buy a bigger farm at the blue BUY stand.', goals: [{ t: 'expand', n: 1, label: 'Buy a bigger farm' }], reward: { xp: 100, coins: 1000 }, next: 'm9' },
  m9: { main: true, title: 'Splash Zone', giver: 'pinto', desc: 'Pick the 💧 Sprinkler at the bottom of the screen and put it in your field. Crops in its blue square grow faster! (More sprinklers at the BUY stand.)', goals: [{ t: 'sprinkler', n: 1, label: 'Put down a sprinkler' }], reward: { xp: 100, coins: 1500 }, next: 'm10' },
  m10: { main: true, title: 'Rock and Roll', giver: 'pinto', desc: 'Walk up the path behind your farmhouse to the mine. Click a rock to mine it with your pickaxe, then sell what you find!', goals: [{ t: 'mine', n: 5, label: 'Mine 5 rocks' }], reward: { xp: 120, coins: 2500 }, next: 'm16' },
  m16: { main: true, title: 'Timber!', giver: 'pinto', desc: 'Walk down the path below your field to the Bean Forest. You get an axe there: click a tree to chop it!', goals: [{ t: 'chop', n: 5, label: 'Chop 5 trees' }], reward: { xp: 120, coins: 3000 }, next: 'm17' },
  m17: { main: true, title: 'Home Sweet Home', giver: 'pinto', desc: 'Go to the blue mailbox in front of your house and press E (or click it) to make your house bigger.', goals: [{ t: 'house', n: 1, label: 'Upgrade your house' }], reward: { xp: 200, coins: 10000 }, next: 'm11' },
  m11: { main: true, title: 'Pumpkin Patch', giver: 'pinto', desc: 'Pumpkins sell for lots of coins! Reach level 7 and harvest 3 pumpkins.', goals: [{ t: 'level', n: 7, label: 'Reach level 7' }, { t: 'harvest', crop: 'pumpkin', n: 3, label: 'Harvest 3 pumpkins' }], reward: { xp: 250, coins: 15000 }, next: 'm12' },
  m12: { main: true, title: 'Big Money', giver: 'pinto', desc: 'Sell crops worth 100,000 coins in total.', goals: [{ t: 'sell', n: 100000, label: 'Earn 100k coins at the SELL stand' }], reward: { xp: 300, coins: 25000 }, next: 'm13' },
  m13: { main: true, title: 'Lucky Find', giver: 'pinto', desc: 'When a crop gets ripe it can turn Rare (blue glow), Epic, Legendary or even Mythical! Good sprinklers make it more likely.', goals: [{ t: 'rare', n: 1, label: 'Harvest a Rare (or better) crop' }], reward: { xp: 400, coins: 40000 }, next: 'm14' },
  m14: { main: true, title: 'Over the Rainbow', giver: 'pinto', desc: 'Reach level 12, buy Rainbow Strawberry seeds and grow one.', goals: [{ t: 'level', n: 12, label: 'Reach level 12' }, { t: 'harvest', crop: 'rainbow_strawberry', n: 1, label: 'Harvest a Rainbow Strawberry' }], reward: { xp: 600, coins: 300000, variety: 'rainbow' }, next: 'm15' },
  m15: { main: true, title: 'Bean Legend', giver: 'pinto', desc: 'Reach level 15 and grow a Golden Carrot. You are the best bean farmer ever!', goals: [{ t: 'level', n: 15, label: 'Reach level 15' }, { t: 'harvest', crop: 'golden_carrot', n: 1, label: 'Harvest a Golden Carrot' }], reward: { xp: 1500, coins: 2000000, acc: ['hat', 'crown'] }, next: null }
};
export const MAIN_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm16', 'm17', 'm11', 'm12', 'm13', 'm14', 'm15'];

// the request board in the village: daily deliveries
export const REQUESTERS = ['fava', 'mungo', 'lima', 'jelly', 'pinto', 'navy'];

// shop stock: which seeds each shop sells
export const SHOPS = {
  buy: { title: 'BUY', owner: 'pinto', seeds: Object.keys(CROPS).sort((a, b) => CROPS[a].seed - CROPS[b].seed), items: Object.keys(SPRINKLERS) },
  seeds: { title: 'Pinto\'s Seed Barn', owner: 'pinto', seeds: BASIC_CROPS, items: ['fertilizer'] },
  store: { title: 'Mungo\'s General Store', owner: 'mungo', items: ['fertilizer', 'super_fert', 'creature_food'], tools: true, creatures: true, expand: true, backpack: true },
  boutique: { title: 'Jellybean Boutique', owner: 'jelly', fashion: true },
  cafe: { title: 'Café Fava', owner: 'fava', buys: true },
  lab: { title: 'Dr. Lima\'s Lab', owner: 'lima', research: true },
  explore: { title: 'Explorer\'s Hut', owner: 'navy', regions: true }
};
export const FIELD_SIZES = [[12, 9], [15, 10.5], [18, 12], [21, 13.5], [24, 15]];   // the garden, width x depth in metres
export const FIELD_COST = [0, 500, 5000, 40000, 250000];
