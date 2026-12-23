// Armour: four slots (head, chest, legs, feet), five rarities, nine sets from the three ages, and fusion.
// A piece is { id, set, slot, rarity, lines: [[stat, value], ...], lock?, isNew? }. Its armour value comes from its
// slot and rarity; its lines (bonus stats) are rolled when it is made, more and bigger the rarer it is, drawn
// mostly from what its set is good at. Wearing two or four pieces of one set wakes the set's bonuses.
//
// Fusion (exactly as the brief asks): 5 Common make 1 Uncommon, 4 Uncommon make 1 Rare, 3 Rare make 1 Epic,
// 2 Epic make 1 Legendary. The first piece picked is the base: the new piece keeps its set and slot, one rarity
// higher, with its lines rolled again (from a seed kept with the fusion, so the preview is exactly what you get).
// Worn pieces can go in only after a warning; locked pieces cannot go in at all.
//
// Damage taken: each point of armour takes a little off (100 / (100 + 1.6 x armour)), and a resistance takes
// its share off the damage done by that age's enemies (the Gloom in the forest, storms in the Sky Isles, the
// glitch in Neon City). Plain rules, no three.js: the page, the tests and node all use the same.

export const SLOTS = ['head', 'chest', 'legs', 'feet'];
export const SLOT_NAMES = { head: 'Head', chest: 'Chest', legs: 'Legs', feet: 'Feet' };
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY = {
  common: { name: 'Common', color: '#c9ced8', mul: 1.0, lines: 0 },
  uncommon: { name: 'Uncommon', color: '#7fdc6a', mul: 1.45, lines: 1 },
  rare: { name: 'Rare', color: '#5aa8ff', mul: 2.0, lines: 2 },
  epic: { name: 'Epic', color: '#c77dff', mul: 2.7, lines: 3 },
  legendary: { name: 'Legendary', color: '#ffb83a', mul: 3.6, lines: 4 }
};
// how many of a rarity make one of the next
export const FUSE = { common: 5, uncommon: 4, rare: 3, epic: 2 };
export const nextRarity = (r) => RARITIES[RARITIES.indexOf(r) + 1] || null;
export const rarityIndex = (r) => Math.max(0, RARITIES.indexOf(r));

// armour points of each slot at Common (times the rarity's multiplier)
const BASE = { head: 3, chest: 6, legs: 4, feet: 2 };
// the bonus lines: [low, high] at Common; each rarity above adds 35% to both
export const STATS = {
  hp: { name: 'Health', unit: '', roll: [6, 12] },
  st: { name: 'Stamina', unit: '', roll: [5, 10] },
  atk: { name: 'Attack', unit: '%', roll: [3, 6] },
  spd: { name: 'Speed', unit: '%', roll: [2, 4] },
  gloom: { name: 'Gloom resistance', unit: '%', roll: [4, 8], era: 'forest' },
  storm: { name: 'Storm resistance', unit: '%', roll: [4, 8], era: 'sky' },
  glitch: { name: 'Glitch resistance', unit: '%', roll: [4, 8], era: 'city' }
};
export const RES_OF = { forest: 'gloom', sky: 'storm', city: 'glitch' };
// (at the end of time all the ages come together: the one that Sprig is best protected against is the one that counts)
export const resOf = (t, era) => RES_OF[era] || ['gloom', 'storm', 'glitch'].reduce((a, b) => ((t[b] || 0) > (t[a] || 0) ? b : a));
export const fmtStat = (k, v) => (STATS[k].unit === '%' && STATS[k].era ? v + '% ' : '+' + v + STATS[k].unit + ' ') + STATS[k].name.toLowerCase();

// ---------- the sets ----------
// look: the colours the pieces are drawn in (main, second, trim, glow) and which shape each slot takes
export const SETS = {
  wanderer: {
    name: 'Wanderer', era: 'forest', desc: 'What Mossbrook\'s scouts wear on the long paths: soft leaves, moss and bark.',
    pieces: { head: 'Leaf Hood', chest: 'Moss Jerkin', legs: 'Barkweave Belt', feet: 'Rootstep Boots' },
    stats: ['st', 'spd', 'gloom'], two: { text: '+20 stamina', st: 20 }, four: { text: 'Heal 2 health a second when no one is fighting you', regen: 2 },
    look: { main: '#7b5a3c', second: '#4f8a3a', trim: '#d9e98a', glow: '#c8ff8a', head: 'hood', chest: 'vest', legs: 'belt', feet: 'boots' }
  },
  thorn: {
    name: 'Thornguard', era: 'forest', desc: 'Armour grown from the hides of Thornbacks. It bites back.',
    pieces: { head: 'Thorn Helm', chest: 'Thornplate', legs: 'Bramble Tassets', feet: 'Spurred Boots' },
    stats: ['hp', 'atk', 'gloom'], two: { text: '+10% attack', atk: 10 }, four: { text: 'Whatever hits you takes a third of it back', thorns: 0.33 },
    look: { main: '#3d2c2c', second: '#6b2a24', trim: '#d0573a', glow: '#ff7a4a', head: 'spikes', chest: 'plate', legs: 'tassets', feet: 'spurs' }
  },
  glimmer: {
    name: 'Glimmerhorn', era: 'forest', boss: 'gloamhorn', desc: 'Woven from the starlight that was left when Gloamhorn was freed. The great stag\'s blessing.',
    pieces: { head: 'Antler Crown', chest: 'Starlit Mantle', legs: 'Moonhoof Greaves', feet: 'Silverhoof Boots' },
    stats: ['hp', 'spd', 'gloom'], two: { text: '+8% speed', spd: 8 }, four: { text: 'Each blow you land heals 2 health', leech: 2 },
    look: { main: '#f4f1ff', second: '#c9b6ff', trim: '#ffd66b', glow: '#fff2b0', head: 'antlers', chest: 'mantle', legs: 'tassets', feet: 'hooves' }
  },
  windwalker: {
    name: 'Windwalker', era: 'sky', desc: 'Kite-silk and feathers from Aerie, so light the wind wants to carry you off.',
    pieces: { head: 'Feather Cap', chest: 'Kite-silk Tunic', legs: 'Cloud Sash', feet: 'Gale Boots' },
    stats: ['st', 'spd', 'storm'], two: { text: 'Gliding costs half the stamina', glide: 0.5 }, four: { text: 'A third jump in the air', jumps: 1 },
    look: { main: '#8fd0ff', second: '#ffb35a', trim: '#ffffff', glow: '#bff4ff', head: 'feather', chest: 'tunic', legs: 'sash', feet: 'wings' }
  },
  storm: {
    name: 'Stormcrown', era: 'sky', desc: 'Iron from the Stormcrown\'s peak, still crackling with the storm it was forged in.',
    pieces: { head: 'Thunder Helm', chest: 'Stormplate', legs: 'Squall Tassets', feet: 'Bolt Boots' },
    stats: ['hp', 'atk', 'storm'], two: { text: '+15% storm resistance', storm: 15 }, four: { text: 'Charged spins hit half again as hard', spin: 0.5 },
    look: { main: '#4a5670', second: '#2a3040', trim: '#ffe14a', glow: '#fff07a', head: 'crest', chest: 'plate', legs: 'tassets', feet: 'boots' }
  },
  firstlight: {
    name: 'First Light', era: 'sky', desc: 'Robes of the Temple of First Light, where the first Keepers learned to listen to the Tree.',
    pieces: { head: 'Sun Circlet', chest: 'Temple Robe', legs: 'Dawn Sash', feet: 'Sunstep Sandals' },
    stats: ['hp', 'st', 'storm'], two: { text: '+20 health', hp: 20 }, four: { text: 'Once a fight, a blow that would knock you out leaves you with 1 health', lastStand: 1 },
    look: { main: '#fff4dc', second: '#e8b84a', trim: '#ffd66b', glow: '#fff0a0', head: 'circlet', chest: 'robe', legs: 'sash', feet: 'sandals' }
  },
  halcyon: {
    name: 'Halcyon', era: 'sky', boss: 'mournwing', desc: 'Feathers of the first kingfisher, blue and white and orange. The wind makes room for whoever wears them.',
    pieces: { head: 'Kingfisher Crest', chest: 'Plume Mantle', legs: 'Tailfeather Sash', feet: 'Talon Boots' },
    stats: ['st', 'atk', 'storm'], two: { text: '+8% attack and +10 stamina', atk: 8, st: 10 }, four: { text: 'Tap Shift while gliding: a wing beat throws you up and forward', beat: 1 },
    look: { main: '#1f9fc9', second: '#ff9a3c', trim: '#ffffff', glow: '#8ff4ff', head: 'quills', chest: 'plumage', legs: 'tail', feet: 'talons' }
  },
  runner: {
    name: 'Neon Runner', era: 'city', desc: 'What the couriers of Lumen Row wear: padded, quick, and lit up like a sign.',
    pieces: { head: 'Hologoggles', chest: 'Glow Jacket', legs: 'Circuit Belt', feet: 'Light Sneakers' },
    stats: ['spd', 'st', 'glitch'], two: { text: '+10% speed', spd: 10 }, four: { text: 'Sparrow and the Lark boost for half the cost', ride: 0.5 },
    look: { main: '#2a2238', second: '#ff5fd2', trim: '#7ff4ff', glow: '#ff8adf', head: 'goggles', chest: 'jacket', legs: 'belt', feet: 'sneakers' }
  },
  guardian: {
    name: 'Guardian', era: 'city', boss: 'aegis', desc: 'Plates of hard light from AEGIS, the guardian of Neon City, given to the one who woke it from the glitch.',
    pieces: { head: 'Hex Helm', chest: 'Aegis Plate', legs: 'Hover Greaves', feet: 'Grav Boots' },
    stats: ['hp', 'atk', 'glitch'], two: { text: '+15% glitch resistance', glitch: 15 }, four: { text: 'A shield of hard light stops one blow every 20 seconds', shield: 20 },
    look: { main: '#d8e4f4', second: '#3a4a66', trim: '#7ff4ff', glow: '#8ff0ff', head: 'hex', chest: 'core', legs: 'greaves', feet: 'grav' }
  }
};
export const SET_IDS = Object.keys(SETS);
export const setsOf = (era, boss = false) => SET_IDS.filter(id => SETS[id].era === era && (boss || !SETS[id].boss));

// ---------- a small seeded random (so a fusion's preview is what you get) ----------
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
let uid = 0;
export function newId(S) { const n = (S && S.armorN) || 0; if (S) S.armorN = n + 1; return 'a' + Date.now().toString(36).slice(-4) + (n + (++uid)).toString(36); }

// ---------- making a piece ----------
// o: { set, slot, rarity, seed }: anything missing is picked at random
export function rollPiece(S, o = {}, rnd = Math.random) {
  const set = o.set || SET_IDS[Math.floor(rnd() * SET_IDS.length)], slot = o.slot || SLOTS[Math.floor(rnd() * 4)], rarity = o.rarity || 'common';
  return { id: newId(S), set, slot, rarity, lines: rollLines(set, rarity, o.seed !== undefined ? rng(o.seed) : rnd), isNew: true };
}
export function rollLines(set, rarity, rnd) {
  const n = RARITY[rarity].lines, k = rarityIndex(rarity), fav = SETS[set].stats, all = Object.keys(STATS), out = [], used = new Set();
  for (let i = 0; i < n; i++) {
    // mostly the set's own (three of four), now and then any other
    let pool = (rnd() < 0.75 ? fav : all).filter(s => !used.has(s)); if (!pool.length) pool = all.filter(s => !used.has(s)); if (!pool.length) break;
    const s = pool[Math.floor(rnd() * pool.length)]; used.add(s);
    const [lo, hi] = STATS[s].roll, m = 1 + 0.35 * k;
    out.push([s, Math.max(1, Math.round((lo + (hi - lo) * rnd()) * m))]);
  }
  // a Legendary's first line is always its set's strongest at its very best
  if (rarity === 'legendary' && out.length) { const s = fav[0]; const [, hi] = STATS[s].roll; const i = out.findIndex(l => l[0] === s); const v = Math.round(hi * (1 + 0.35 * k)); if (i >= 0) out[i][1] = v; else out[0] = [s, v]; }
  return out;
}
export const pieceName = (p) => SETS[p.set].pieces[p.slot];
export const armorOf = (p) => Math.round(BASE[p.slot] * RARITY[p.rarity].mul);
// what a piece adds up to (its armour and its lines), for comparing
export function pieceStats(p) { const o = { armor: armorOf(p) }; for (const [s, v] of p.lines) o[s] = (o[s] || 0) + v; return o; }

// ---------- wearing ----------
// S: the save (S.armor: the pieces; S.equip: slot -> piece id or null)
export function find(S, id) { return (S.armor || []).find(p => p.id === id) || null; }
export function worn(S) { const out = {}; for (const k of SLOTS) { const id = S.equip && S.equip[k]; const p = id && find(S, id); out[k] = p || null; } return out; }
export function isWorn(S, p) { return !!(S.equip && S.equip[p.slot] === p.id); }
export function equip(S, id) { const p = find(S, id); if (!p) return false; S.equip = S.equip || {}; S.equip[p.slot] = p.id; p.isNew = false; return true; }
export function unequip(S, slot) { if (S.equip) S.equip[slot] = null; }
// everything worn, added up: armour, the lines, and the sets' bonuses
export function totals(S) {
  const W = worn(S), t = { armor: 0, hp: 0, st: 0, atk: 0, spd: 0, gloom: 0, storm: 0, glitch: 0, sets: {}, bonus: {} };
  for (const k of SLOTS) { const p = W[k]; if (!p) continue; t.armor += armorOf(p); for (const [s, v] of p.lines) t[s] += v; t.sets[p.set] = (t.sets[p.set] || 0) + 1; }
  for (const id in t.sets) {
    const n = t.sets[id], D = SETS[id];
    for (const B of [n >= 2 ? D.two : null, n >= 4 ? D.four : null]) if (B) for (const k in B) if (k !== 'text') { if (k in t && typeof t[k] === 'number') t[k] += B[k]; else t.bonus[k] = (t.bonus[k] || 0) + B[k]; }
  }
  for (const r of ['gloom', 'storm', 'glitch']) t[r] = Math.min(50, t[r]);   // (never more than half)
  return t;
}
// how much of a blow gets through
export function damageK(t, era) { const res = t[resOf(t, era)] || 0; return (100 / (100 + 1.6 * t.armor)) * (1 - res / 100); }

// ---------- fusion ----------
// ids: the picked pieces, the base first. Returns what would happen (and why not, when it cannot).
export function fusePlan(S, ids, seed) {
  const ps = ids.map(id => find(S, id)).filter(Boolean);
  if (!ps.length) return { ok: false, why: 'Pick the pieces to fuse' };
  const r = ps[0].rarity, need = FUSE[r], to = nextRarity(r);
  if (!need || !to) return { ok: false, why: 'Legendary pieces are as good as armour gets', rarity: r };
  if (ps.some(p => p.rarity !== r)) return { ok: false, why: 'All the pieces must be the same rarity', rarity: r, need };
  if (ps.some(p => p.lock)) return { ok: false, why: 'A locked piece cannot be fused', rarity: r, need };
  const wornOnes = ps.filter(p => isWorn(S, p));
  if (ps.length < need) return { ok: false, why: `${need - ps.length} more ${RARITY[r].name} piece${need - ps.length > 1 ? 's' : ''} needed`, rarity: r, need, have: ps.length, worn: wornOnes };
  if (ps.length > need) return { ok: false, why: `Only ${need} go in`, rarity: r, need, have: ps.length, worn: wornOnes };
  const base = ps[0], result = { id: null, set: base.set, slot: base.slot, rarity: to, lines: rollLines(base.set, to, rng(seed)), isNew: true };
  return { ok: true, rarity: r, need, have: ps.length, to, base, result, worn: wornOnes };
}
// do it: the picked pieces go, the new one comes (worn in their place when one of them was worn in its slot)
export function fuse(S, ids, seed) {
  const P = fusePlan(S, ids, seed); if (!P.ok) return null;
  const gone = new Set(ids), baseWorn = !!(S.equip && gone.has(S.equip[P.result.slot]));
  for (const k of SLOTS) if (S.equip && gone.has(S.equip[k])) S.equip[k] = null;
  S.armor = S.armor.filter(p => !gone.has(p.id));
  const out = Object.assign({}, P.result, { id: newId(S) }); S.armor.push(out);
  if (baseWorn) S.equip[out.slot] = out.id;
  S.fused = (S.fused || 0) + 1;
  return out;
}
// the pieces that could go with this one (same rarity, not locked), worn ones last
export function fuseCandidates(S, rarity) {
  return (S.armor || []).filter(p => p.rarity === rarity && !p.lock).sort((a, b) => (isWorn(S, a) - isWorn(S, b)) || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));
}

// ---------- finding armour ----------
// what a defeated creature might leave (tier: 0 a small one, 1 a big one, 2 a camp's leader)
const DROP = [{ p: 0.1, r: [0.72, 0.24, 0.04, 0, 0] }, { p: 0.22, r: [0.35, 0.45, 0.17, 0.03, 0] }, { p: 0.5, r: [0, 0.45, 0.4, 0.15, 0] }];
export function pickRarity(table, rnd = Math.random) { let x = rnd(); for (let i = 0; i < table.length; i++) { x -= table[i]; if (x <= 0) return RARITIES[i]; } return RARITIES[0]; }
// (bossSet: now and then a big creature leaves a piece of the age's boss set, once that boss is free)
export function enemyDrop(S, era, tier = 0, rnd = Math.random, bossSet = null) {
  const D = DROP[Math.min(2, tier)]; if (rnd() > D.p) return null;
  const sets = setsOf(era); if (!sets.length) return null;
  return rollPiece(S, { set: bossSet || sets[Math.floor(rnd() * sets.length)], rarity: pickRarity(D.r, rnd) }, rnd);
}
// a chest: o.rarity or a good roll, a set of that age (now and then the boss's own)
export function chestPiece(S, era, o = {}, rnd = Math.random) {
  const sets = setsOf(era, rnd() < 0.25);
  return rollPiece(S, { set: o.set || sets[Math.floor(rnd() * sets.length)], slot: o.slot, rarity: o.rarity || pickRarity([0, 0.4, 0.42, 0.18, 0], rnd) }, rnd);
}
export function give(S, piece) { S.armor = S.armor || []; S.armor.push(piece); return piece; }
// the save from before armour existed: names in equip become nothing
export function fixSave(S) {
  if (!Array.isArray(S.armor)) S.armor = [];
  S.armor = S.armor.filter(p => p && SETS[p.set] && SLOTS.includes(p.slot) && RARITY[p.rarity]);
  S.equip = S.equip || {};
  for (const k of SLOTS) if (S.equip[k] && !find(S, S.equip[k])) S.equip[k] = null;
  return S;
}
