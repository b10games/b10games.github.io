// Armor from the dungeons. Five slots (helmet, chest, gloves, legs, boots), one set from every dungeon
// (Amethyst, Wildwood, Frostbound, Gravewarden, Magmaforged, and from the five harder dungeons Tidebound,
// Gearwright, Sunscarab, Thunderborn and Voidborn) and five rarities, Common to Legendary, plus Prismatic
// (only made by fusing two Legendary pieces: it shines in every colour and counts twice for its set bonus).
// Every piece adds stats. Uncommon and better add the set's own stat, Rare and better the set's special
// effect, and wearing 2 or 4 pieces of one set unlocks set bonuses.
// Every piece is a real 3D part on the bean: helmets and chest plates follow the bean's round shape,
// gloves sit on the hands, knee guards and boots on the legs. Better rarities get more ornaments and glow.
// An item is a tiny record { id, set, slot, rar, q, lvl }: stats, names and looks all come from it, so the
// save stays small and party members can tell each other what they wear in a few numbers.
import { THREE, T, G, clamp, lerp, tint, merge, TAU } from './engine.js';
import { beanProfile } from './bean.js';

export const SLOTS = ['helmet', 'chest', 'gloves', 'legs', 'boots'];
export const SLOT_NAME = { helmet: 'Helmet', chest: 'Chest', gloves: 'Gloves', legs: 'Legs', boots: 'Boots' };
export const SLOT_ICON = { helmet: 'helmet', chest: 'chestplate', gloves: 'glove', legs: 'greaves', boots: 'boot' };
export const SETS = ['crystal', 'forest', 'frost', 'grave', 'lava', 'temple', 'foundry', 'tomb', 'spire', 'void'];
export const RARITY = [
  { id: 'common', name: 'Common', col: '#c9cfdc', k: 1, w: 58 },
  { id: 'uncommon', name: 'Uncommon', col: '#6bdc6a', k: 1.22, w: 27 },
  { id: 'rare', name: 'Rare', col: '#4aa8ff', k: 1.5, w: 10.5 },
  { id: 'epic', name: 'Epic', col: '#c86bff', k: 1.85, w: 3.6 },
  { id: 'legendary', name: 'Legendary', col: '#ffb43a', k: 2.3, w: 0.9 },
  { id: 'prismatic', name: 'Prismatic', col: '#ff9af0', k: 2.9, w: 0 }       // never drops: fuse 2 Legendary
];
export const MAX_RAR = RARITY.length - 1;
export const MAX_LVL = 10;
export const TIER = { crystal: 1, forest: 2, frost: 3, grave: 4, lava: 5, temple: 6, foundry: 7, tomb: 8, spire: 9, void: 10 };
const f1 = v => (Math.round(v * 10) / 10).toString();
// u: how strong the special effect is (adds up over all pieces of the set you wear)
export const SET_INFO = {
  crystal: { name: 'Amethyst', from: 'Crystal Cave', stat: 'def', statV: 0.8, eff: 'Shard Block', effDesc: u => `${f1(2.5 * u)}% chance to block a hit completely`,
    two: '+6% defense', four: 'Prism Barrier: a crystal shield blocks one whole hit, then grows back after 10 seconds',
    names: ['Amethyst Crown', 'Prism Plate', 'Shard Gauntlets', 'Geode Greaves', 'Quartz Boots'] },
  forest: { name: 'Wildwood', from: 'Dark Forest', stat: 'hp', statV: 6, eff: 'Regrowth', effDesc: u => `Regrow ${f1(0.2 * u)}% of your max HP every second`,
    two: '+35 max HP', four: 'Heartwood: +12% max HP, and regrow 1% of your HP every second',
    names: ['Antler Hood', 'Barkskin Vest', 'Thorn Gloves', 'Mossweave Leggings', 'Rootwalkers'] },
  frost: { name: 'Frostbound', from: 'Frost Mountain', stat: 'cdr', statV: 1.2, eff: 'Frostbite', effDesc: u => `${f1(6 * u)}% chance on hit to chill a pea (40% slower)`,
    two: 'Abilities recharge 8% faster', four: 'Permafrost: you can\'t be chilled, and 12% of your hits freeze peas solid',
    names: ['Frostbound Helm', 'Glacier Plate', 'Icefur Mittens', 'Snowdrift Greaves', 'Furlined Boots'] },
  grave: { name: 'Gravewarden', from: 'Cursed Graveyard', stat: 'ult', statV: 2.5, eff: 'Soul Drain', effDesc: u => `Heal ${f1(0.6 * u)}% of the damage you deal`,
    two: 'Your ultimate charges 15% faster', four: 'Undying: once a minute, a hit that would knock you out leaves you at 30% HP',
    names: ['Bone Crown', 'Ribcage Mail', 'Gravedigger Gloves', 'Shroud Leggings', 'Tombstone Boots'] },
  lava: { name: 'Magmaforged', from: 'Lava Caverns', stat: 'dmg', statV: 1.2, eff: 'Ember Touch', effDesc: u => `${f1(5 * u)}% chance on hit to set a pea on fire`,
    two: '+8% damage', four: 'Magma Heart: +25% damage to burning peas, and 15% more burn chance',
    names: ['Magma Helm', 'Obsidian Plate', 'Ember Gauntlets', 'Molten Greaves', 'Cinder Boots'] },
  // the five harder dungeons
  temple: { name: 'Tidebound', from: 'Sunken Temple', stat: 'hp', statV: 7, eff: 'Tidal Splash', effDesc: u => `${f1(5 * u)}% chance on hit to make a splash that hits every pea around`,
    two: '+50 max HP', four: 'Undertow: after a dodge roll your next hit sends a tidal wave through the peas around it (every 3 seconds at most)',
    names: ['Coral Crown', 'Nautilus Plate', 'Tide Gauntlets', 'Kelpweave Greaves', 'Seafoam Boots'] },
  foundry: { name: 'Gearwright', from: 'Clockwork Foundry', stat: 'crit', statV: 0.5, eff: 'Overclock', effDesc: u => `Critical hits take ${f1(0.06 * u)} s off your ability cooldowns`,
    two: '+5% crit chance', four: 'Overdrive: critical hits do 2.4x damage instead of 1.8x',
    names: ['Goggle Helm', 'Boiler Plate', 'Piston Gauntlets', 'Cogwheel Greaves', 'Steamstride Boots'] },
  tomb: { name: 'Sunscarab', from: 'Scorched Tomb', stat: 'def', statV: 0.8, eff: 'Sand Curse', effDesc: u => `${f1(5 * u)}% chance on hit to curse a pea: it takes 15% more damage from everyone for 4 seconds`,
    two: '+8% defense', four: 'Eternal Wraps: while you are under half HP you take 25% less damage',
    names: ['Scarab Crown', 'Gilded Chestguard', 'Sandwrap Gloves', 'Dune Greaves', 'Sunstep Sandals'] },
  spire: { name: 'Thunderborn', from: 'Storm Spire', stat: 'spd', statV: 1, eff: 'Static Charge', effDesc: u => `${f1(6 * u)}% chance on hit to fork lightning into 3 peas nearby`,
    two: '+8% move speed', four: 'Thunderstrike: every 7th hit calls lightning down from the sky onto the pea (every 1.5 seconds at most)',
    names: ['Stormcrest Helm', 'Thunderplate', 'Arcspark Gauntlets', 'Galeguard Greaves', 'Cloudstriders'] },
  void: { name: 'Voidborn', from: 'Void Rift', stat: 'dmg', statV: 1.3, eff: 'Void Rend', effDesc: u => `${f1(4 * u)}% chance on hit to rend a pea for 4% of its max HP (bosses 1%)`,
    two: '+10% damage', four: 'Void Hunger: +30% damage to peas under half HP',
    names: ['Starcrown Visor', 'Nebula Plate', 'Riftgrasp Gauntlets', 'Eclipse Greaves', 'Starfall Boots'] }
};
export const STAT_LABEL = { hp: 'Max HP', def: 'Defense', dmg: 'Damage', crit: 'Crit chance', spd: 'Move speed', cdr: 'Cooldowns', ult: 'Ult charge' };
export const STAT_ORDER = ['hp', 'def', 'dmg', 'crit', 'spd', 'cdr', 'ult'];
export const fmtStat = (k, v) => k === 'hp' ? '+' + Math.round(v) : (k === 'cdr' ? '−' : '+') + f1(v) + '%';
const BASE = { helmet: { hp: 12, crit: 1.2 }, chest: { hp: 22, def: 2.5 }, gloves: { dmg: 3, crit: 1 }, legs: { hp: 14, def: 1.5 }, boots: { spd: 3, def: 1 } };
export const EFF_U = [0, 0, 1, 1.3, 1.7, 2.2];
export const CAP = { def: 55, cdr: 40, spd: 25, crit: 30 };
// the most the Giant Slayer, Vampire and Greedy runes can give together (armor and weapon)
export const XCAP = { slay: 100, vamp: 10, greed: 100 };

// ---------- items ----------
export const validItem = it => !!it && SETS.includes(it.set) && SLOTS.includes(it.slot) && it.rar >= 0 && it.rar <= MAX_RAR;
export const itemName = it => SET_INFO[it.set].names[SLOTS.indexOf(it.slot)];
export function power(it, lvl = it.lvl || 0) { return (1 + 0.12 * ((TIER[it.set] || 1) - 1)) * RARITY[it.rar].k * (1 + 0.08 * lvl) * (it.q || 1); }
// a piece's stats (at its level, or at another level to preview an upgrade)
export function itemStats(it, lvl) {
  const F = power(it, lvl), out = {}, B = BASE[it.slot];
  for (const k in B) out[k] = B[k] * F;
  if (it.rar >= 1) { const S = SET_INFO[it.set]; out[S.stat] = (out[S.stat] || 0) + S.statV * F; }
  for (const k in out) out[k] = k === 'hp' ? Math.round(out[k]) : Math.round(out[k] * 10) / 10;
  return out;
}
export const effectText = it => it.rar >= 2 ? SET_INFO[it.set].eff + ': ' + SET_INFO[it.set].effDesc(EFF_U[it.rar]) : '';
export const PRISM_TEXT = 'Prismatic: counts as 2 pieces for its set bonuses';
export const score = it => power(it) * (it.rar >= 2 ? 1.15 : 1);
// coins to upgrade a piece one level, and what salvaging it gives back
export function upCost(it, lvl = it.lvl || 0) { return Math.round(60 * Math.pow(1.45, lvl) * RARITY[it.rar].k * (1 + 0.25 * ((TIER[it.set] || 1) - 1)) / 5) * 5; }
// spent: the coins its levels cost, plus the XP it was fed towards the next one
export function spent(it) { let s = 0; for (let l = 0; l < (it.lvl || 0); l++) s += upCost(it, l); return s + (it.xp || 0); }
export const salvageBase = it => Math.round(12 * RARITY[it.rar].k * RARITY[it.rar].k * (1 + 0.12 * ((TIER[it.set] || 1) - 1)));
export function salvageValue(it) { return Math.round(salvageBase(it) + spent(it) * 0.4); }
// the next level with coins: what is left after the XP it was fed
export const upCostNow = it => Math.max(5, upCost(it) - (it.xp || 0));
// stardust: selling armor gives it too (the smith wants it), more for rarer pieces
export const DUST = [1, 2, 4, 8, 16, 32];
export const dustOf = it => DUST[it.rar] || 1;

// ---------- feeding and moving levels ----------
// a piece fed to another gives 3x what selling it would (and most of what was spent on it); XP buys levels like coins do
export const feedXp = it => Math.round(3 * salvageBase(it) + 0.8 * spent(it));
// XP on a piece: level it up as far as the XP goes (what is left waits for the next level; at the top nothing is kept)
export function addXp(it, n) {
  it.xp = (it.xp || 0) + Math.max(0, Math.round(n)); let up = 0;
  while (it.lvl < MAX_LVL && it.xp >= upCost(it)) { it.xp -= upCost(it); it.lvl++; up++; }
  if (it.lvl >= MAX_LVL) it.xp = 0;
  return up;
}
// what XP would do to a piece without changing it: { lvl, xp, up, waste }
export function xpPreview(it, n) {
  const c = { set: it.set, slot: it.slot, rar: it.rar, q: it.q, lvl: it.lvl || 0, xp: it.xp || 0 }; let need = 0;
  for (let l = c.lvl; l < MAX_LVL; l++) need += upCost(c, l); need -= c.xp;
  const up = addXp(c, n); return { lvl: c.lvl, xp: c.xp, up, waste: Math.max(0, Math.round(n) - Math.max(0, need)), need: Math.max(0, need) };
}

// ---------- the smith: new quality, another set ----------
export const REROLL = [3, 5, 8, 12, 20, 30];                  // stardust for a new quality roll
export const reforgeCost = (it, set) => Math.round([10, 15, 25, 40, 60, 90][it.rar] * (1 + 0.15 * ((TIER[set] || 1) - 1)));

// ---------- runes: sockets in Rare and better pieces ----------
// tier I is made from 3 pieces of armor; 3 of one rune make the next tier. Stat runes add to your armor stats (with the same caps).
export const RUNES = {
  slay:  { name: 'Giant Slayer', icon: ['axe', ['#ffffff', '#ff5a5a', '#5a1010']], v: [6, 12, 20], desc: v => `+${v}% damage to elite peas and bosses` },
  vamp:  { name: 'Vampire', icon: ['fang', ['#ffffff', '#ff4a8a', '#4a0a24']], v: [1, 2, 3.5], desc: v => `Every pea you knock out heals ${v}% of your max HP` },
  greed: { name: 'Greedy', icon: ['crown', ['#fff6c0', '#ffc23a', '#4a3008']], v: [5, 10, 18], desc: v => `+${v}% coins from the peas you knock out` },
  sharp: { name: 'Sharp', icon: ['crit', ['#ffffff', '#ffe04a', '#4a3a08']], v: [2, 4, 7], stat: 'crit', desc: v => `+${v}% crit chance` },
  iron:  { name: 'Iron', icon: ['shield', ['#ffffff', '#b8c4d8', '#2a3040']], v: [2, 4, 7], stat: 'def', desc: v => `+${v}% defense` },
  vital: { name: 'Vital', icon: ['heart', ['#ffffff', '#6aff8a', '#0a3a18']], v: [15, 30, 50], stat: 'hp', desc: v => `+${v} max HP` },
  swift: { name: 'Swift', icon: ['boots', ['#ffffff', '#7ae4ff', '#0a2a3a']], v: [3, 6, 10], stat: 'spd', desc: v => `+${v}% move speed` },
  quick: { name: 'Quick', icon: ['clock', ['#ffffff', '#b07bff', '#24104a']], v: [3, 6, 10], stat: 'cdr', desc: v => `E, R and T recharge ${v}% faster` },
  spark: { name: 'Spark', icon: ['battery', ['#ffffff', '#ffd23f', '#3a2a08']], v: [5, 10, 18], stat: 'ult', desc: v => `Your ultimate charges ${v}% faster` }
};
export const RUNE_ORDER = Object.keys(RUNES);
export const SOCKETS = [0, 0, 1, 2, 3, 3];                    // rune slots per rarity
export const RUNE_MAKE = 3;                                    // pieces of armor for one tier I rune
export const RUNE_UP = [0, 10, 30];                            // stardust to make tier II and tier III (from 3 runes)
export const TIER_NAME = ['', 'I', 'II', 'III'];
// a rune is written 'slay1' .. 'spark3'
export function runeOf(c) { const m = /^([a-z]+)([123])$/.exec(String(c || '')); return m && RUNES[m[1]] ? { kind: m[1], tier: +m[2] } : null; }
export const runeName = c => { const R = runeOf(c); return R ? RUNES[R.kind].name + ' ' + TIER_NAME[R.tier] : ''; };
export const runeText = c => { const R = runeOf(c); return R ? RUNES[R.kind].desc(RUNES[R.kind].v[R.tier - 1]) : ''; };
const runeInt = c => { const R = runeOf(c); return R ? RUNE_ORDER.indexOf(R.kind) * 3 + R.tier - 1 : -1; };
const intRune = n => (n >= 0 && n < RUNE_ORDER.length * 3) ? RUNE_ORDER[(n / 3) | 0] + ((n % 3) + 1) : null;
export const cleanRunes = (list, rar) => (Array.isArray(list) ? list : []).filter(c => runeOf(c)).slice(0, SOCKETS[rar] || 0);
// the runes on a weapon as a friend sends them: rune codes ('slay1' .. 'spark3'), at most 8
export const cleanWr = a => Array.isArray(a) ? a.slice(0, 8).filter(c => typeof c === 'string' && c.length <= 8 && !!runeOf(c)) : [];

// ---------- looks: wear the look of another piece (same slot) and keep your stats ----------
// a look is written as one number: set * 8 + rarity + 1 (0: the piece's own look)
export const lookCode = (set, rar) => SETS.includes(set) && rar >= 0 && rar <= MAX_RAR ? SETS.indexOf(set) * 8 + rar + 1 : 0;
export function lookOf(code) { code |= 0; if (code <= 0) return null; const set = SETS[((code - 1) / 8) | 0], rar = (code - 1) % 8; return set && rar <= MAX_RAR ? { set, rar } : null; }
export const pieceLook = it => (it && lookOf(it.lo)) || (it ? { set: it.set, rar: it.rar } : null);

// ---------- offerings: burn a piece in the smith's forge for a boost in your next run ----------
// the slot decides what it gives, the rarity how much
export const BOON = {
  helmet: { name: 'Crit chance', v: [1.5, 2.5, 4, 6, 9, 12], apply: (m, v) => { m.crit += v / 100; } },
  chest:  { name: 'Max HP', v: [4, 6, 10, 15, 22, 30], apply: (m, v) => { m.hpK = (m.hpK || 1) * (1 + v / 100); } },
  gloves: { name: 'Damage', v: [3, 5, 8, 12, 18, 25], apply: (m, v) => { m.dmg *= 1 + v / 100; } },
  legs:   { name: 'Defense', v: [2, 3, 5, 8, 12, 16], apply: (m, v) => { m.def = Math.min(0.65, (m.def || 0) + v / 100); } },
  boots:  { name: 'Move speed', v: [2, 3, 5, 7, 10, 14], apply: (m, v) => { m.spd = (m.spd || 1) * (1 + v / 100); } }
};
export const BOON_MAX = 3;
export const boonText = (slot, rar) => { const B = BOON[slot]; return B ? `+${B.v[rar]}% ${B.name.toLowerCase()}` : ''; };
// boons: [[slot index, rarity], ...] as saved and sent to the party
export function applyBoons(m, boons) {
  for (const b of Array.isArray(boons) ? boons.slice(0, BOON_MAX) : []) { const slot = SLOTS[b && b[0]], B = BOON[slot], r = b && b[1] | 0; if (B && r >= 0 && r <= MAX_RAR) B.apply(m, B.v[r]); }
  return m;
}

// ---------- fusion: 5 Common → 1 Uncommon, 4 Uncommon → 1 Rare, 3 Rare → 1 Epic, 2 Epic → 1 Legendary, 2 Legendary → 1 Prismatic ----------
// All pieces are of one slot and one rarity (any set). The piece you fuse is the base: the new piece gets its set,
// and the highest level and the best quality of all the pieces used. The others are the weakest pieces you have
// of that slot and rarity (the least upgraded first), never the one you wear, a locked one or one on your trophy shelf
// (guard: true for the pieces that may not be used up).
export const FUSE_N = [5, 4, 3, 2, 2];
export function fusePlan(list, eq, base, guard) {
  if (!validItem(base) || base.rar >= MAX_RAR) return null;
  const need = FUSE_N[base.rar];
  const pool = list.filter(a => a !== base && a.slot === base.slot && a.rar === base.rar && !eq.includes(a.id) && !(guard && guard(a)))
    .sort((a, b) => (a.lvl - b.lvl) || (score(a) - score(b)) || (a.id - b.id));
  const use = pool.slice(0, need - 1), all = [base, ...use];
  return { base, use, need, have: pool.length + 1, ok: use.length === need - 1,
    lost: Math.max(0, all.filter(a => a.lvl > 0).length - 1),       // upgraded pieces whose levels don't carry over
    out: { set: base.set, slot: base.slot, rar: base.rar + 1, q: Math.max(...all.map(a => a.q)), lvl: Math.max(...all.map(a => a.lvl)), xp: 0, lk: base.lk ? 1 : 0, lo: base.lo | 0, rn: (base.rn || []).slice() } };
}
// the base for fusing a whole group: the piece you wear if it is in it (so you keep wearing it), else the strongest
export function fuseBase(list, eq, slot, rar, guard) {
  const g = list.filter(a => a.slot === slot && a.rar === rar);
  return g.find(a => eq.includes(a.id)) || g.find(a => guard && guard(a)) || g.reduce((b, a) => !b || score(a) > score(b) ? a : b, null);
}

// everything you wear added up: stats (with caps), effect strengths per set and how many pieces of each set.
// wr: the runes on the weapon you use (they count just like the runes in your armor). over: what hit its max
export function armorTotals(items, wr) {
  const S = { hp: 0, def: 0, dmg: 0, crit: 0, spd: 0, cdr: 0, ult: 0 }, U = {}, N = {}, X = { slay: 0, vamp: 0, greed: 0 }, over = {};
  const rune = c => { const R = runeOf(c); if (!R) return; const v = RUNES[R.kind].v[R.tier - 1]; if (RUNES[R.kind].stat) S[RUNES[R.kind].stat] += v; else X[R.kind] += v; };
  for (const s of SETS) { U[s] = 0; N[s] = 0; }
  for (const it of items || []) {
    if (!validItem(it)) continue; const st = itemStats(it); for (const k in st) S[k] += st[k]; U[it.set] += EFF_U[it.rar]; N[it.set] += it.rar >= 5 ? 2 : 1;
    for (const c of it.rn || []) rune(c);
  }
  for (const c of wr || []) rune(c);
  for (const s of SETS) N[s] = Math.min(5, N[s]);
  if (N.crystal >= 2) S.def += 6; if (N.forest >= 2) S.hp += 35; if (N.frost >= 2) S.cdr += 8; if (N.grave >= 2) S.ult += 15; if (N.lava >= 2) S.dmg += 8;
  if (N.temple >= 2) S.hp += 50; if (N.foundry >= 2) S.crit += 5; if (N.tomb >= 2) S.def += 8; if (N.spire >= 2) S.spd += 8; if (N.void >= 2) S.dmg += 10;
  for (const k in CAP) if (S[k] > CAP[k]) { S[k] = CAP[k]; over[k] = 1; }
  for (const k in XCAP) if (X[k] > XCAP[k]) { X[k] = XCAP[k]; over[k] = 1; }
  for (const k in S) S[k] = k === 'hp' ? Math.round(S[k]) : Math.round(S[k] * 10) / 10;
  return { S, U, N, X, over };
}
// a list of runes added up per kind (for "what the runes on this weapon do"), in the rune order
export function runeSums(list) { const T = {}; for (const c of list || []) { const R = runeOf(c); if (R) T[R.kind] = Math.round(((T[R.kind] || 0) + RUNES[R.kind].v[R.tier - 1]) * 10) / 10; } return RUNE_ORDER.filter(k => T[k]).map(k => ({ kind: k, v: T[k] })); }
// the most one rune kind can give (its stat's cap), or 0 when it has none
export const runeMax = kind => { const D = RUNES[kind]; return D ? (D.stat ? CAP[D.stat] || 0 : XCAP[kind] || 0) : 0; };
// write what you wear into the fight numbers ("mods") that swings, abilities and taking hits all read
export function applyArmor(m, items, wr) {
  const { S, U, N, X } = armorTotals(items, wr);
  // runes: Giant Slayer, Vampire and Greedy (the stat runes are in S already)
  m.slayer = (m.slayer || 0) + X.slay / 100; m.killHeal = (m.killHeal || 0) + X.vamp / 100; m.coinK = (m.coinK || 0) + X.greed / 100;
  m.hp += S.hp; m.def = S.def / 100; m.dmg *= 1 + S.dmg / 100; m.crit += S.crit / 100; m.spd = 1 + S.spd / 100; m.cd *= 1 - S.cdr / 100; m.ultK *= 1 + S.ult / 100;
  m.block = U.crystal * 0.025; m.regen = U.forest * 0.002; m.chillHit = U.frost * 0.06; m.leech = U.grave * 0.006; m.burnHit = U.lava * 0.05;
  m.prism = N.crystal >= 4; m.permafrost = N.frost >= 4; m.undying = N.grave >= 4; m.magma = N.lava >= 4;
  if (N.forest >= 4) { m.hpK = 1.12; m.regen += 0.01; }
  if (m.magma) m.burnHit += 0.15;
  // the harder dungeons' sets: splash, overclock (seconds off your cooldowns per crit), curse, forked lightning, rend
  m.splash = U.temple * 0.05; m.overclock = U.foundry * 0.06; m.curseHit = U.tomb * 0.05; m.staticHit = U.spire * 0.06; m.rendHit = U.void * 0.04;
  m.undertow = N.temple >= 4; m.overdrive = N.foundry >= 4; m.wraps = N.tomb >= 4; m.thunder = N.spire >= 4; m.hunger = N.void >= 4;
  m.armorFx = !!(m.block || m.regen || m.chillHit || m.leech || m.burnHit || m.prism || m.permafrost || m.undying || m.splash || m.overclock || m.curseHit || m.staticHit || m.rendHit || m.undertow || m.overdrive || m.thunder || m.hunger);
  return m;
}
// which set bonuses are on, as text
export function activeBonuses(items) {
  const { N } = armorTotals(items), out = [];
  for (const s of SETS) { if (N[s] >= 2) out.push({ set: s, n: 2, text: SET_INFO[s].two }); if (N[s] >= 4) out.push({ set: s, n: 4, text: SET_INFO[s].four }); }
  return out;
}

// ---------- drops (rolled by the party leader after every wave, for every player) ----------
// o: { tier, diff, wave, boss, elite } -> null, or [slot index, rarity, quality 90..110]
export function rollLoot(R, o) {
  // a treasure chest (o.chest): small ones hold Rare or better about half the time, the big one always holds Epic or better
  const p = o.boss || o.chest === 2 ? 1 : o.chest ? 0.55 : clamp(0.42 + 0.03 * o.tier + (o.diff === 'hard' ? 0.08 : o.diff === 'easy' ? -0.05 : 0) + (o.elite ? 0.2 : 0), 0.2, 0.85);
  if (R() >= p) return null;
  const luck = 1 + 0.025 * Math.min(o.wave || 1, 120) + 0.12 * (o.tier - 1) + (o.diff === 'hard' ? 0.35 : o.diff === 'easy' ? 0 : 0.12) + (o.boss ? 1 : 0) + (o.chest === 2 ? 2 : o.chest ? 0.6 : 0);
  const low = o.chest === 2 ? 3 : o.boss || o.chest ? 2 : 0;
  const w = RARITY.map((r, i) => i < low ? 0 : r.w * Math.pow(luck, i * 0.75));
  let t = w.reduce((s, x) => s + x, 0) * R(), rar = 0;
  for (; rar < 4; rar++) { t -= w[rar]; if (t < 0) break; }
  return [(R() * 5) | 0, rar, 90 + ((R() * 21) | 0)];
}
export function lootItem(set, code) {
  if (!Array.isArray(code) || !SETS.includes(set)) return null;
  const s = code[0] | 0, r = code[1] | 0, q = code[2] | 0;
  if (s < 0 || s > 4 || r < 0 || r > 4 || q < 90 || q > 110) return null;
  return { set, slot: SLOTS[s], rar: r, q: q / 100, lvl: 0 };
}
// what you wear, for the party: per slot 0 or [set index, rarity, level, quality %]; a Prismatic piece, another look or
// runes add [.., look, [runes]] (older copies of the game skip those pieces, everything else still works with them)
export function packPiece(it) {
  const c = [SETS.indexOf(it.set), it.rar, it.lvl | 0, Math.round((it.q || 1) * 100)], rn = (it.rn || []).map(runeInt).filter(n => n >= 0);
  if (it.rar > 4 || it.lo || rn.length) c.push(it.lo | 0, rn);
  return c;
}
export function packArmor(items) { return SLOTS.map((s, i) => { const it = items && items[i]; return validItem(it) ? packPiece(it) : 0; }); }
export function unpackPiece(c, slot) {
  if (!Array.isArray(c) || (c.length !== 4 && c.length !== 6) || !SLOTS.includes(slot)) return null;
  const set = SETS[c[0] | 0], rar = c[1] | 0, lvl = c[2] | 0, q = c[3] | 0;
  if (!set || rar < 0 || rar > MAX_RAR || lvl < 0 || lvl > MAX_LVL || q < 90 || q > 110) return null;
  const it = { set, slot, rar, lvl, q: q / 100 };
  if (c.length === 6) { const L = lookOf(c[4]); if (L) it.lo = c[4] | 0; it.rn = (Array.isArray(c[5]) ? c[5] : []).map(n => intRune(n | 0)).filter(Boolean).slice(0, SOCKETS[rar]); }
  return it;
}
export function unpackArmor(a) {
  if (!Array.isArray(a)) return [null, null, null, null, null];
  return SLOTS.map((slot, i) => unpackPiece(a[i], slot));
}

// ---------- the 3D parts ----------
const PF = beanProfile(), H = PF.H;
const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const GOLD = '#ffcf4a';
const PAL = {
  crystal: { a: '#6a4fc4', b: '#33246e', trim: '#e4d8ff', x: '#b58bff', glow: '#8ae8ff', glow2: '#ff8ae6' },
  forest: { a: '#4f8a3a', b: '#3a2716', wood: '#6b4a2a', trim: '#a6d65a', x: '#7fbf4a', glow: '#d8ff5a', glow2: '#ffe14d', petal: '#ff8fb8' },
  frost: { a: '#7398c6', b: '#43628e', trim: '#bfcad8', x: '#7fbde4', glow: '#4ab4f0', glow2: '#bfeaff' },
  grave: { a: '#3d3550', b: '#211c2c', trim: '#ece2c8', x: '#c8bc9c', glow: '#7dffb0', glow2: '#b46bff' },
  lava: { a: '#2e2429', b: '#161114', trim: '#5a3a34', x: '#4a3a3e', glow: '#ff7a1a', glow2: '#ffd23a' },
  temple: { a: '#2a9a96', b: '#0e4658', trim: '#f2e8cc', x: '#ff8072', glow: '#5af0ff', glow2: '#d8fffa', pearl: '#fff4f0' },
  foundry: { a: '#b8742a', b: '#3a3236', trim: '#ecc878', x: '#e0a040', glow: '#ffa21a', glow2: '#fff0a0', steel: '#7a7e88' },
  tomb: { a: '#e8b84a', b: '#1f4c94', trim: '#fff0c0', x: '#36b8b0', glow: '#ffd84a', glow2: '#6af8e8', wrap: '#e8dcc0', wrap2: '#c4ae84' },
  spire: { a: '#34467a', b: '#181e3e', trim: '#d0dcf0', x: '#d08a40', glow: '#7ae4ff', glow2: '#ffffff' },
  void: { a: '#281a3e', b: '#0c0618', trim: '#c8a0f0', x: '#6a3aaa', glow: '#d86bff', glow2: '#ff9af0', star: '#fff0ff' }
};
function sp(a, v, out) { v = clamp(v, 0, 1); const r = PF.r(v); return out.set(Math.sin(a) * r, v * H, Math.cos(a) * r * PF.depth + PF.bz(v)); }
// a point on the bean's skin at angle a (0 = the face) and height v (0 = bottom, 1 = top), pushed out along the skin's normal
function skin(a, v, off, out = new THREE.Vector3(), n = new THREE.Vector3()) {
  const e = 0.004;
  sp(a + e, v, _a).sub(sp(a - e, v, _b));
  sp(a, Math.min(1, v + e), _c).sub(sp(a, Math.max(0, v - e), _d));
  n.crossVectors(_a, _c); if (n.lengthSq() < 1e-14) n.set(0, v > 0.5 ? 1 : -1, 0); else n.normalize();
  return sp(a, v, out).addScaledVector(n, off);
}
// how low a cap reaches: at the face, at the sides and at the back
const band = (front, side, back) => a => { const f = (1 - Math.cos(a)) / 2; return front + (back - front) * f + (side - (front + back) / 2) * 4 * f * (1 - f); };
// a curved plate that follows the skin between the heights lo(a) and hi(a), all around (or from a0 to a1); top: closes over the head
function shell(lo, hi, off, o = {}) {
  const na = o.na || 40, nv = o.nv || 8, a0 = o.a0 ?? -Math.PI, a1 = o.a1 ?? Math.PI, full = a1 - a0 > TAU - 1e-4, top = !!o.top;
  const pos = [], idx = [], p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= na; i++) {
    const a = a0 + (a1 - a0) * i / na, s = j / nv, v0 = lo(a), v1 = top ? 0.996 : hi(a);
    skin(a, lerp(v0, v1, top ? Math.sin(s * Math.PI / 2) : s), off + (o.bulge || 0) * Math.sin(s * Math.PI), p); pos.push(p.x, p.y, p.z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < na; i++) { const A = j * (na + 1) + i, B = A + na + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
  if (top) { const c = pos.length / 3, r0 = nv * (na + 1); pos.push(0, H + off, PF.bz(1)); for (let i = 0; i < na; i++) idx.push(r0 + i, r0 + i + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (full) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const i0 = j * (na + 1), i1 = i0 + na; _a.fromBufferAttribute(n, i0).add(_b.fromBufferAttribute(n, i1)).normalize(); n.setXYZ(i0, _a.x, _a.y, _a.z); n.setXYZ(i1, _a.x, _a.y, _a.z); } }
  return g;
}
// make a tube bumpy like fur (rings of rs+1 vertices along the tube)
function fluff(g, n, rs, amt) {
  const p = g.attributes.position, nr = g.attributes.normal;
  for (let k = 0; k < p.count; k++) {
    const i = Math.floor(k / (rs + 1)), j = k % (rs + 1), u = i / n, w = j / rs;
    const f = amt * (0.55 * Math.sin(TAU * (u * 9 + w * 2)) + 0.45 * Math.sin(TAU * (u * 23 - w * 3)));
    const r = g.parameters.radius; p.setXYZ(k, p.getX(k) + nr.getX(k) * r * f, p.getY(k) + nr.getY(k) * r * f, p.getZ(k) + nr.getZ(k) * r * f);
  }
  g.computeVertexNormals(); return g;
}
// a tube along the skin at height f(a) (a rim, a belt, a seam)
function edge(f, off, r, o = {}) {
  const n = o.n || 56, rs = o.rs || 6, a0 = o.a0 ?? -Math.PI, a1 = o.a1 ?? Math.PI, full = a1 - a0 > TAU - 1e-4, pts = [];
  for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + (a1 - a0) * i / n; pts.push(skin(a, f(a), off)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, full, 'centripetal'), n, r, rs, full);
  return o.fluff ? fluff(g, n, rs, o.fluff) : g;
}
// a fur ring around the up axis (cuffs)
function furRing(R, r, y, amt = 0.35) {
  const n = 22, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R)); }
  return fluff(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n, r, 7, true), n, 7, amt);
}
// put a part that was built along +Y at p, pointing along dir, its +X turned toward side
function aim(geo, p, dir, side, s = 1) {
  const Y = _b.copy(dir).normalize(), X = _a.copy(side).addScaledVector(Y, -side.dot(Y));
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize();
  const Z = _c.crossVectors(X, Y);
  _m.makeBasis(X, Y, Z); if (s !== 1) _m.scale(_s.set(s, s, s)); _m.setPosition(p);
  return geo.applyMatrix4(_m);
}
// put a part on the skin: along the skin's normal, tipped toward straight up by o.up
function onSkin(geo, a, v, off, o = {}) {
  const n = new THREE.Vector3(), p = skin(a, v, off, new THREE.Vector3(), n);
  const dir = o.dir ? o.dir.clone() : n.clone(); if (o.up) dir.lerp(UP, o.up).normalize();
  return aim(geo, p, dir, o.side || new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), o.s || 1);
}
// shapes, all built along +Y from the origin
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const ball = (r, sx = 1, sy = 1, sz = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
const dome = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 16, 7, 0, TAU, 0, Math.PI / 2).scale(sx, sy, sz);
const shard = (r, h) => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(r, h * 0.5, r); g.translate(0, h * 0.4, 0); return g; };
const spike = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s).translate(0, h / 2, 0);
const cyl = (r0, r1, h, y = 0, s = 14) => new THREE.CylinderGeometry(r1, r0, h, s).translate(0, y, 0);
const ringY = (R, r, y, arc = TAU) => new THREE.TorusGeometry(R, r, 6, 24, arc).rotateX(Math.PI / 2).translate(0, y, 0);
function horn(len, r, bend, seg = 8) {   // a cone bent toward +X
  const g = new THREE.ConeGeometry(r, len, seg, 7).translate(0, len / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / len; p.setX(i, p.getX(i) + bend * t * t); }
  g.computeVertexNormals(); return g;
}
const leaf = (w, l) => ball(1, w, l, 0.03, 10, 7).translate(0, l * 0.9, 0);
function skull(s = 1) {   // faces +Z; returns [bone parts, dark parts]
  const bone = [ball(0.055 * s, 1, 0.92, 1.04), at(new THREE.BoxGeometry(0.066 * s, 0.032 * s, 0.05 * s), 0, -0.046 * s, 0.012 * s)];
  const dark = [ball(0.016 * s, 1, 1.15, 0.6).translate(-0.022 * s, -0.004 * s, 0.047 * s), ball(0.016 * s, 1, 1.15, 0.6).translate(0.022 * s, -0.004 * s, 0.047 * s), spike(0.009 * s, 0.016 * s, 4).rotateX(Math.PI).translate(0, -0.02 * s, 0.054 * s)];
  return [bone, dark];
}
function bone(len, r) {   // a cartoon bone along +Y
  const parts = [new THREE.CapsuleGeometry(r, len, 3, 7).translate(0, len / 2 + r, 0)];
  for (const y of [0, len + 2 * r]) for (const x of [-1, 1]) parts.push(ball(r * 1.45).translate(x * r * 0.95, y, 0));
  return parts;
}
// a flat gear (its axis +Y, sitting on y = 0): a disc with teeth round it and a hub
function cog(R, th, n = 8) {
  const out = [new THREE.CylinderGeometry(R, R, th, 18), new THREE.CylinderGeometry(R * 0.36, R * 0.36, th * 1.7, 10)];
  for (let i = 0; i < n; i++) out.push(new THREE.BoxGeometry(R * 0.34, th, R * 0.3).translate(R * 1.04, 0, 0).rotateY(i / n * TAU));
  for (const g of out) g.translate(0, th / 2, 0);
  return out;
}
// a zigzag lightning bolt in the XY plane, from the origin up to h
function zig(h, w, t = 0.012) {
  const P = [[0, 0], [w * 0.55, h * 0.45], [-w * 0.1, h * 0.52], [w * 0.4, h]], out = [];
  for (let i = 0; i < 3; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
    out.push(new THREE.BoxGeometry(t * 2, L + t, t).rotateZ(-Math.atan2(x1 - x0, y1 - y0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0));
  }
  return out;
}
// a scallop shell facing +Z: ribs fanning up from the hinge
function scallop(s = 1) {
  const out = [ball(0.014 * s, 1.5, 0.8, 0.7, 8, 6)];
  for (let k = -2; k <= 2; k++) out.push(ball(1, 0.017 * s, 0.05 * s, 0.009 * s, 8, 6).translate(0, 0.042 * s, 0).rotateZ(k * 0.34));
  return out;
}
// a branch of coral: a bent stalk with two side branches, round tips (built along +Y)
function coral(len, r) {
  const out = [horn(len, r, 0.025, 6), ball(r * 1.15, 1, 1, 1, 8, 6).translate(0.025, len, 0)], Z = new THREE.Vector3(0, 0, 1);
  for (const [l, k, rz, y] of [[0.55, 0.75, 0.75, 0.35], [0.45, 0.7, -0.8, 0.6]]) {
    const bend = rz > 0 ? -0.02 : 0.02, tip = new THREE.Vector3(bend, len * l, 0).applyAxisAngle(Z, rz).add(new THREE.Vector3(0, len * y, 0));
    out.push(horn(len * l, r * k, bend, 6).rotateZ(rz).translate(0, len * y, 0), ball(r * k * 1.1, 1, 1, 1, 8, 6).translate(tip.x, tip.y, tip.z));
  }
  return out;
}
// a golden scarab with its wings spread, at p (its back along dir, facing out of the bean)
function scarab(B, p, dir, s, C, glow) {
  const sd = new THREE.Vector3(1, 0, 0);
  B.t(aim(ball(0.03 * s, 1, 1.3, 0.62), p, dir, sd), C.a).t(aim(ball(0.017 * s, 1, 0.8, 0.7).translate(0, 0.04 * s, 0), p, dir, sd), C.a);
  for (const k of [-1, 1]) B.tg(aim(ball(1, 0.058 * s, 0.022 * s, 0.008).rotateZ(k * 0.4).translate(k * 0.058 * s, 0.012 * s, -0.006), p, dir, sd), C.x, glow);
}
// which way is "up along the skin" at angle a between the heights v0 and v1 (to lay flat parts on the bean)
const along = (a, v0, v1, off = 0.04) => skin(a, v1, off).sub(skin(a, v0, off)).normalize();
const onSkinAll = (list, a, v, off, o) => list.map(g => onSkin(g, a, v, off, o));
// the parts of one piece, sorted by look: toon (lit) or glow (unlit, blooms); each one painted in its colour
class Parts {
  constructor() { this.toon = []; this.glow = []; }
  t(g, col) { if (Array.isArray(g)) { for (const x of g) this.t(x, col); return this; } this.toon.push(tint(g, col)); return this; }
  g(g, col) { if (Array.isArray(g)) { for (const x of g) this.g(x, col); return this; } this.glow.push(tint(g, col)); return this; }
  // toon normally, glowing from Epic up
  tg(g, col, glow) { return glow ? this.g(g, col) : this.t(g, col); }
}
const xform = (list, f) => list.map(g => f(g));
// a hanging plate (tassets): an upright band around the bottom of the bean, radius R0 at height y0 to R1 at y1
function skirt(a0, a1, y0, y1, R0, R1, na = 10) {
  const pos = [], idx = [], nv = 3, bz = PF.bz(0.14);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= na; i++) { const a = a0 + (a1 - a0) * i / na, t = j / nv, R = lerp(R0, R1, t) * (1 + 0.03 * Math.sin((i / na) * Math.PI)); pos.push(Math.sin(a) * R, lerp(y0, y1, t), Math.cos(a) * R * PF.depth + bz); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < na; i++) { const A = j * (na + 1) + i, B = A + na + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- helmets ----------
function helmet(set, rar, P) {
  const B = P.body, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  if (set === 'crystal') {
    const lo = band(0.875, 0.8, 0.7);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.03), trim);
    const n = rar >= 2 ? 6 : rar >= 1 ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : i / n * TAU, big = i === 0, h = (big ? 0.3 : i % 2 ? 0.16 : 0.22) * (rar === 4 ? 1.3 : 1);
      B.tg(onSkin(shard(big ? 0.06 : 0.045, h), a, 0.9, 0.025, { up: 0.55 }), big ? C.glow : C.x, ep);
    }
    if (rar >= 2) B.tg(onSkin(ball(0.032, 1, 1, 0.6), 0, lo(0) + 0.03, 0.06), C.glow2, ep);
    if (rar === 4) for (let i = 0; i < 10; i++) B.g(onSkin(shard(0.022, 0.09), i / 10 * TAU + 0.3, 0.97, 0.03, { up: 0.8 }), C.glow);
  } else if (set === 'forest') {
    const lo = band(0.87, 0.66, 0.5);
    B.t(shell(lo, null, 0.036, { top: true, nv: 11 }), C.a).t(edge(lo, 0.05, 0.034, { fluff: 0.3 }), trim);
    // antlers: a main beam with tines, growing up and out from the sides
    const tines = rar >= 2 ? 2 : rar >= 1 ? 1 : 0, len = rar === 0 ? 0.12 : rar >= 3 ? 0.36 : 0.3;
    for (const s of [-1, 1]) {
      const n = new THREE.Vector3(), p = skin(s * 1.15, 0.9, 0.02, new THREE.Vector3(), n), dir = n.clone().lerp(UP, 0.55).normalize(), side = new THREE.Vector3(s, 0, -0.2);
      B.t(aim(horn(len, 0.03, 0.09), p, dir, side), C.wood);
      for (let k = 0; k < tines; k++) {
        const h = horn(0.13, 0.018, -0.05), q = p.clone().addScaledVector(dir, len * (0.45 + k * 0.28)).addScaledVector(side.clone().normalize(), 0.03 + k * 0.03);
        B.t(aim(h, q, dir.clone().lerp(new THREE.Vector3(0, 0, k ? -1 : 1), 0.5).normalize(), side), C.wood);
      }
      if (ep) B.g(ball(0.022).translate(...p.clone().addScaledVector(dir, len * 0.75).addScaledVector(new THREE.Vector3(0, 0, 1), 0.04).toArray()), C.glow2);
    }
    if (rar >= 1) for (const a of [-0.5, 0.5]) B.t(onSkin(leaf(0.05, 0.09), a, lo(a) + 0.03, 0.04, { up: 0.3, side: new THREE.Vector3(Math.cos(a), 0.4, -Math.sin(a)) }), C.x);
    if (rar === 4) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; B.g(onSkin(ball(0.026, 1, 0.6, 1), a, lo(a) + 0.045, 0.06), i % 2 ? C.petal : GOLD); }
  } else if (set === 'frost') {
    const lo = band(0.875, 0.78, 0.68);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.055, 0.05, { fluff: 0.38, rs: 7 }), C.trim);
    // a crest of icicles from the forehead over the top
    const n = rar >= 2 ? 5 : rar >= 1 ? 3 : 0;
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1), a = t <= 0.5 ? 0 : Math.PI, v = 0.93 + 0.066 * (1 - Math.abs(t - 0.5) * 2), h = 0.11 + 0.08 * Math.sin(t * Math.PI); B.tg(onSkin(shard(0.04, h * (rar === 4 ? 1.35 : 1)), a, v, 0.02, { up: 0.3, side: new THREE.Vector3(1, 0, 0) }), C.x, ep); }
    if (rar >= 2) for (const s of [-1, 1]) B.tg(onSkin(spike(0.03, 0.16, 6), s * 1.35, 0.86, 0.02, { up: 0.4 }), C.x, ep);
    if (rar >= 3) B.g(onSkin(shard(0.035, 0.08), 0, lo(0) + 0.035, 0.07, { up: 0.2 }), C.glow);
    if (rar === 4) for (const s of [-1, 1]) B.t(onSkin(horn(0.2, 0.026, 0.07), s * 1.6, 0.8, 0.02, { up: 0.5, side: new THREE.Vector3(0, 0, -1) }), GOLD);
  } else if (set === 'grave') {
    const lo = band(0.87, 0.7, 0.52);
    B.t(shell(lo, null, 0.036, { top: true, nv: 11 }), C.a).t(edge(lo, 0.05, 0.028), rar === 4 ? GOLD : C.b);
    // a crown of bone spikes
    if (rar >= 2) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; B.t(onSkin(spike(0.026, 0.11 + (i % 2) * 0.04, 6), a, 0.93, 0.02, { up: 0.45 }), C.trim); }
    if (rar >= 2) B.t(edge(() => 0.925, 0.04, 0.022), C.trim);
    if (rar >= 1) {   // a little skull on the forehead
      const [b, d] = skull(rar >= 3 ? 1.15 : 0.95), p = skin(0, 0.935, 0.05), side = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(0, 1, 0.15);
      B.t(xform(b, g => aim(g, p, dir, side)), C.trim); B.tg(xform(d, g => aim(g, p, dir, side)), ep ? C.glow : '#120e18', ep);
    }
    if (rar === 4) B.g(aim(new THREE.ConeGeometry(0.06, 0.2, 8).translate(0, 0.1, 0), new THREE.Vector3(0, H + 0.05, 0), UP, new THREE.Vector3(1, 0, 0)), C.glow);
  } else if (set === 'lava') {
    const lo = band(0.875, 0.78, 0.66);
    B.t(shell(lo, null, 0.036, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.03), trim);
    // horns curving up and back
    const big = rar >= 2, len = rar === 0 ? 0.13 : big ? 0.34 : 0.22;
    for (const s of [-1, 1]) B.t(onSkin(horn(len, big ? 0.045 : 0.035, -0.14), s * 1.25, 0.86, 0.015, { up: 0.5, side: new THREE.Vector3(0, 0.3, 1) }), rar === 4 ? GOLD : C.x);
    // glowing seams in the obsidian
    if (rar >= 1) B.g(edge(a => 0.95 + 0.012 * Math.sin(a * 5), 0.04, 0.012, { a0: -2.4, a1: 2.4, n: 40, rs: 4 }), C.glow);
    if (rar >= 3) { B.g(edge(a => 0.9 + 0.015 * Math.sin(a * 7 + 1), 0.04, 0.011, { a0: 0.6, a1: 2.8, n: 24, rs: 4 }), C.glow); B.g(edge(a => 0.9 + 0.015 * Math.sin(a * 7 + 1), 0.04, 0.011, { a0: -2.8, a1: -0.6, n: 24, rs: 4 }), C.glow); }
    if (rar >= 2) B.tg(onSkin(spike(0.035, 0.14, 5), 0, 0.97, 0.02, { up: 0.6 }), ep ? C.glow2 : C.x, ep);
    if (rar === 4) for (const s of [-1, 1]) B.g(onSkin(ball(0.032).translate(-0.14, len, 0), s * 1.25, 0.86, 0.015, { up: 0.5, side: new THREE.Vector3(0, 0.3, 1) }), C.glow2);
  } else if (set === 'temple') {
    const lo = band(0.875, 0.76, 0.6);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.03), trim);
    if (rar >= 1) B.t(edge(a => 0.935 + 0.012 * Math.sin(a * 8), 0.04, 0.011, { n: 64, rs: 4 }), C.b);   // a wavy ridge like a shell's
    // branches of coral growing out of the sides
    const len = rar === 0 ? 0.12 : rar >= 2 ? 0.27 : 0.2;
    for (const s of [-1, 1]) B.t(onSkinAll(coral(len, 0.026), s * 1.2, 0.87, 0.015, { up: 0.45, side: new THREE.Vector3(s, 0.2, 0) }), C.x);
    // a scallop shell on the forehead, pearls along the rim
    if (rar >= 1) B.t(onSkinAll(scallop(rar >= 3 ? 1.25 : 1), 0, lo(0) + 0.03, 0.05, { dir: new THREE.Vector3(0, 1, 0.3), side: new THREE.Vector3(1, 0, 0) }), trim);
    if (rar >= 2) for (let i = 0; i < 10; i++) { if (i === 4 || i === 5) continue; const a = (i - 4.5) * 0.3; B.tg(onSkin(ball(0.019), a, lo(a) + 0.01, 0.068), ep ? C.glow2 : C.pearl, ep); }
    if (rar >= 3) B.g(onSkin(ball(0.022, 1, 1, 0.7), 0, lo(0) + 0.03, 0.075), C.glow);
    if (rar === 4) for (let i = 0; i < 6; i++) B.g(onSkin(spike(0.016, 0.1, 5), i / 6 * TAU + 0.5, 0.965, 0.02, { up: 0.7 }), C.glow);
  } else if (set === 'foundry') {
    const lo = band(0.875, 0.78, 0.64);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.032), rar === 4 ? GOLD : C.steel);
    // goggles pushed up on the forehead: a strap all round and two round lenses
    B.t(edge(() => 0.92, 0.042, 0.015), C.b);
    for (const s of [-1, 1]) { B.t(onSkin(cyl(0.05, 0.05, 0.045, 0.022, 14), s * 0.3, 0.92, 0.03), C.steel); B.tg(onSkin(cyl(0.038, 0.038, 0.012, 0.046, 14), s * 0.3, 0.92, 0.03), rar >= 2 ? C.glow : '#2a2630', rar >= 2); }
    if (rar >= 1) B.t(onSkinAll(cog(0.07, 0.022, 8), 1.5, 0.82, 0.03), rar === 4 ? GOLD : C.x);   // a cog on the side
    if (rar >= 2) for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU; B.t(onSkin(ball(0.012), a, lo(a) + 0.045, 0.04), C.steel); }   // rivets
    if (rar >= 3) { const p = skin(Math.PI, 0.93, 0.025), d = new THREE.Vector3(0, 1, -0.45), sd = new THREE.Vector3(1, 0, 0); B.t(aim(cyl(0.028, 0.028, 0.15, 0.075, 10), p, d, sd), C.steel).t(aim(cyl(0.036, 0.036, 0.025, 0.15, 10), p, d, sd), C.b); B.g(aim(ball(0.024).translate(0, 0.17, 0), p, d, sd), C.glow); }   // a little chimney with an ember
    if (rar === 4) B.t(onSkinAll(cog(0.055, 0.02, 7), -1.5, 0.84, 0.03), GOLD);
  } else if (set === 'tomb') {
    const lo = band(0.875, 0.74, 0.58);
    B.t(shell(lo, null, 0.034, { top: true, nv: 10 }), C.wrap);
    // linen wraps round the head and a gold circlet (with lapis from Rare up)
    for (let i = 0; i < 3; i++) B.t(edge(a => lo(a) + (1 - lo(a)) * (0.38 + 0.2 * i) + 0.008 * Math.sin(a * 2 + i * 1.7), 0.04, 0.009, { n: 48, rs: 4 }), C.wrap2);
    B.t(edge(lo, 0.048, 0.026), C.a);
    if (rar >= 2) B.t(edge(a => lo(a) + 0.028, 0.045, 0.012), C.b);
    if (rar >= 1) scarab(B, skin(0, lo(0) + 0.04, 0.05), new THREE.Vector3(0, 1, 0.25), rar >= 3 ? 1.25 : 1, C, ep);
    if (rar === 4) { const y = H + 0.13, z = PF.bz(1); B.g(new THREE.TorusGeometry(0.075, 0.011, 6, 24).translate(0, y, z), GOLD).g(ball(0.05, 1, 1, 0.25).translate(0, y, z), '#ffe28a'); }   // a sun disc
  } else if (set === 'spire') {
    const lo = band(0.875, 0.78, 0.66);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.03), rar === 4 ? GOLD : C.x);
    if (rar >= 1) B.t(edge(() => 0.945, 0.04, 0.012), C.x);   // a copper band
    // a lightning rod on top with copper coils and a glowing tip
    const p = new THREE.Vector3(0, H + 0.02, PF.bz(1)), sd = new THREE.Vector3(1, 0, 0);
    if (rar >= 1) B.t(aim(cyl(0.016, 0.011, 0.22, 0.11, 8), p, UP, sd), rar === 4 ? GOLD : C.x).tg(aim(ball(0.028).translate(0, 0.23, 0), p, UP, sd), C.glow, rar >= 2);
    if (rar >= 3) for (const y of [0.06, 0.1, 0.14]) B.t(aim(ringY(0.026, 0.006, y), p, UP, sd), C.x);
    // lightning bolts on the sides like wings
    if (rar >= 2) for (const s of [-1, 1]) B.tg(onSkinAll(zig(0.19, 0.09, 0.013), s * 1.4, 0.85, 0.03, { up: 0.55, side: new THREE.Vector3(0, 0.2, -1) }), C.glow, ep);
    if (rar === 4) B.g(onSkinAll(zig(0.1, 0.05, 0.009), 0, lo(0) + 0.03, 0.05, { dir: new THREE.Vector3(0, 1, 0.3), side: new THREE.Vector3(1, 0, 0) }), C.glow2);
  } else if (set === 'void') {
    const lo = band(0.875, 0.78, 0.64);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.028), trim);
    if (rar >= 1) B.g(edge(a => lo(a) + 0.04 + 0.01 * Math.sin(a * 6), 0.04, 0.009, { a0: -1.7, a1: 1.7, n: 34, rs: 4 }), C.glow);   // a glowing seam over the brow
    // star shards floating in a ring above the head, and a halo
    const n = rar >= 2 ? 5 : rar >= 1 ? 3 : 0;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, R = 0.21; B.tg(aim(shard(0.028, 0.13), new THREE.Vector3(Math.sin(a) * R, H + 0.08, Math.cos(a) * R + PF.bz(1)), new THREE.Vector3(Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35), new THREE.Vector3(Math.cos(a), 0, -Math.sin(a))), i === 0 ? C.glow2 : C.x, ep || i === 0); }
    if (rar >= 2) B.tg(new THREE.TorusGeometry(0.2, 0.01, 6, 32).rotateX(Math.PI / 2).translate(0, H + 0.07, PF.bz(1)), rar === 4 ? GOLD : C.glow, true);
    if (rar >= 3) for (let i = 0; i < 8; i++) B.g(onSkin(ball(0.011), i * 0.79 + 0.3, 0.9 + 0.025 * (i % 3), 0.04), C.star);
  }
}
// ---------- chest plates (with shoulder pads) ----------
function chest(set, rar, P) {
  const B = P.body, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const lo = () => 0.15, hi = a => { const f = (1 - Math.cos(a)) / 2; return 0.4 + 0.2 * Math.pow(f, 0.8); };
  const main = set === 'forest' ? C.wood : set === 'tomb' ? C.b : C.a;
  B.t(shell(lo, hi, 0.03, { nv: 7 }), main);
  if (set === 'frost') B.t(edge(hi, 0.05, 0.045, { fluff: 0.38, rs: 7 }), C.trim); else B.t(edge(hi, 0.045, 0.026), set === 'grave' ? C.b : set === 'tomb' ? C.a : trim);
  B.t(edge(lo, 0.045, 0.028), set === 'tomb' ? C.a : C.b);
  // shoulder pads
  for (const s of [-1, 1]) {
    const n = new THREE.Vector3(), p = skin(s * Math.PI / 2, 0.57, 0.03, new THREE.Vector3(), n), dir = n.clone().lerp(UP, 0.55).normalize(), side = new THREE.Vector3(0, 0, s);
    const pad = (g, col, glow) => B.tg(aim(g, p, dir, side), col, glow);
    pad(dome(0.17, 1, 0.75, 1.05), set === 'forest' ? C.a : set === 'grave' ? C.trim : C.a);
    pad(ringY(0.168, 0.02, 0.0).scale(1, 1, 1.05), set === 'grave' || set === 'tomb' ? C.b : rar === 4 ? GOLD : set === 'foundry' ? C.steel : set === 'spire' ? C.x : trim);
    if (set === 'crystal' && rar >= 1) for (let k = 0; k < (rar >= 2 ? 3 : 1); k++) pad(at(shard(0.04, 0.2 - k * 0.04), (k - 1) * 0.06 * s, 0.08, (k - 1) * 0.05, (k - 1) * 0.3, 0, -s * 0.35 * (k + 1) / 2), k === 0 ? C.glow : C.x, ep);
    if (set === 'forest' && rar >= 1) for (let k = 0; k < (rar >= 2 ? 3 : 2); k++) pad(at(leaf(0.06, 0.12), 0, 0.06, 0, 0.7 - k * 0.7, 0, -s * 0.9), k === 1 ? C.trim : C.x);
    if (set === 'frost') { pad(furRing(0.17, 0.03, -0.01, 0.4), C.trim); if (rar >= 2) for (let k = -1; k <= 1; k++) B.tg(aim(spike(0.024, 0.13 - Math.abs(k) * 0.03, 6), p.clone().add(new THREE.Vector3(s * 0.12, -0.05, k * 0.08)), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)), C.x, ep); }
    if (set === 'grave' && rar >= 1) for (let k = 0; k < (rar >= 2 ? 3 : 1); k++) pad(at(spike(0.024, 0.12, 6), (k - (rar >= 2 ? 1 : 0)) * 0.07, 0.1, 0, 0, 0, -s * 0.5), C.trim);
    if (set === 'lava') { pad(at(horn(rar >= 2 ? 0.2 : 0.11, 0.04, 0.05 * s), 0, 0.08, 0, 0, 0, -s * 0.4), rar === 4 ? GOLD : C.x); if (rar >= 1) pad(ringY(0.134, 0.012, 0.08), C.glow, true); }
    if (set === 'temple' && rar >= 1) { for (const g of coral(rar >= 2 ? 0.17 : 0.12, 0.022)) pad(at(g, 0, 0.09, 0, 0, 0, -s * 0.35), C.x); if (rar >= 2) pad(ball(0.026).translate(0.06, 0.1, 0.05), ep ? C.glow2 : C.pearl, ep); }
    if (set === 'foundry') { if (rar >= 1) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; pad(ball(0.013).translate(Math.cos(a) * 0.143, 0.065, Math.sin(a) * 0.143), C.steel); } if (rar >= 2) for (const g of cog(0.06, 0.02, 7)) pad(at(g, 0, 0.12, 0), rar === 4 ? GOLD : C.x); }
    if (set === 'tomb') { if (rar >= 1) pad(ringY(0.135, 0.013, 0.06), C.b); if (rar >= 2) pad(new THREE.OctahedronGeometry(1, 0).scale(0.03, 0.045, 0.03).translate(0, 0.15, 0), C.x, ep); }
    if (set === 'spire' && rar >= 1) { pad(cyl(0.014, 0.01, 0.17, 0.17, 8), rar === 4 ? GOLD : C.x); pad(ball(0.024).translate(0, 0.27, 0), C.glow, rar >= 2); if (rar >= 2) for (const y of [0.15, 0.19]) pad(ringY(0.024, 0.006, y), C.x); }
    if (set === 'void' && rar >= 1) { pad(at(shard(0.032, 0.13), 0, 0.2, 0), rar >= 2 ? C.glow2 : C.x, ep); if (rar >= 2) pad(ringY(0.15, 0.009, 0.05), C.glow, true); }
  }
  // the front
  if (set === 'crystal') {
    if (rar >= 1) B.tg(onSkin(new THREE.OctahedronGeometry(1, 0).scale(0.072, 0.04, 0.1), 0, 0.28, 0.035), rar >= 2 ? C.glow : C.x, rar >= 2);
    if (rar >= 2) for (const s of [-1, 1]) B.t(edge(a => 0.29 + s * 0.09 - s * 0.05 * Math.abs(a), 0.05, 0.016, { a0: -0.9, a1: 0.9, n: 20, rs: 5 }), trim);
  } else if (set === 'forest') {
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) B.t(shell(() => 0.17, () => 0.38, 0.042, { a0: a - 0.06, a1: a + 0.06, na: 3, nv: 6 }), C.b);   // bark ridges
    if (rar >= 1) B.t(onSkin(at(leaf(0.06, 0.1), 0, 0, 0, 0, 0, 0.6), 0.25, 0.33, 0.04, { up: 0.2 }), C.x).t(onSkin(at(leaf(0.06, 0.1), 0, 0, 0, 0, 0, -0.6), -0.25, 0.33, 0.04, { up: 0.2 }), C.trim);
    if (rar >= 2) B.tg(onSkin(ball(0.045, 1, 1, 0.6), 0, 0.3, 0.04), ep ? C.glow : C.trim, ep);
    if (rar === 4) for (let i = 0; i < 5; i++) B.g(onSkin(ball(0.02), (i - 2) * 0.32, 0.39, 0.05), i % 2 ? C.petal : GOLD);
  } else if (set === 'frost') {
    if (rar >= 1) { const g = []; for (let i = 0; i < 3; i++) g.push(new THREE.BoxGeometry(0.016, 0.16, 0.012).rotateZ(i * Math.PI / 3)); for (const x of g) B.tg(onSkin(x, 0, 0.28, 0.042, { dir: new THREE.Vector3(0, 1, 0), side: new THREE.Vector3(1, 0, 0) }), rar >= 2 ? C.glow : C.b, rar >= 2); }
    if (rar >= 2) for (const a of [-0.55, 0.55]) B.tg(onSkin(spike(0.022, 0.1, 6).rotateX(Math.PI), a, 0.17, 0.05, { dir: UP, side: new THREE.Vector3(1, 0, 0) }), C.x, ep);
  } else if (set === 'grave') {
    // a ribcage on the front
    const ribs = rar >= 1 ? 3 : 2;
    for (let i = 0; i < ribs; i++) { const v = 0.36 - i * 0.075, w = 0.85 - i * 0.08; for (const s of [-1, 1]) B.t(edge(a => v - 0.03 * Math.abs(a) / w, 0.045, 0.016, { a0: s > 0 ? 0.07 : -w, a1: s > 0 ? w : -0.07, n: 12, rs: 5 }), C.trim); }
    B.t(shell(() => 0.17, () => 0.39, 0.045, { a0: -0.07, a1: 0.07, na: 2, nv: 6 }), C.trim);   // the breastbone
    // a spine down the back
    if (rar >= 1) for (let i = 0; i < 5; i++) {
      const v = 0.55 - i * 0.085; B.t(onSkin(ball(0.034 - i * 0.002, 1.5, 0.6, 0.85, 10, 6), Math.PI, v, 0.04), C.trim);
      if (rar >= 3 && i % 2 === 0) B.g(onSkin(spike(0.013, 0.07, 5), Math.PI, v, 0.055, { up: 0.35 }), C.glow);
    }
    if (rar >= 3) B.g(onSkin(ball(0.03, 1, 1, 0.6), 0, 0.4, 0.06), C.glow);
    if (rar === 4) B.g(edge(() => 0.155, 0.06, 0.012), C.glow);
  } else if (set === 'lava') {
    // glowing cracks between the obsidian plates
    if (rar >= 1) B.g(edge(a => 0.3 + 0.03 * Math.sin(a * 6), 0.04, 0.012, { a0: -1.3, a1: 1.3, n: 30, rs: 4 }), C.glow);
    if (rar >= 2) { B.g(edge(a => 0.22 + 0.025 * Math.sin(a * 5 + 2), 0.04, 0.011, { a0: -1.1, a1: 1.1, n: 26, rs: 4 }), C.glow); B.tg(onSkin(ball(0.05, 1, 1, 0.55), 0, 0.27, 0.04), C.glow2, true); }
    if (rar >= 3) B.g(edge(a => 0.3 + 0.03 * Math.sin(a * 6), 0.04, 0.012, { a0: 1.9, a1: 4.4, n: 30, rs: 4 }), C.glow);
  } else if (set === 'temple') {
    B.t(edge(a => 0.24 + 0.022 * Math.sin(a * 6), 0.042, 0.012, { a0: -1.45, a1: 1.45, n: 40, rs: 4 }), C.b);   // waves
    if (rar >= 1) { B.t(onSkinAll(scallop(1.5), 0, 0.27, 0.035, { dir: along(0, 0.2, 0.34), side: new THREE.Vector3(1, 0, 0) }), trim); B.tg(onSkin(ball(0.03, 1, 1, 0.75), 0, 0.29, 0.06), rar >= 2 ? C.glow2 : C.pearl, rar >= 2); }
    if (rar >= 2) B.tg(edge(a => 0.19 + 0.02 * Math.sin(a * 6 + 1.6), 0.042, 0.01, { a0: -1.3, a1: 1.3, n: 36, rs: 4 }), C.glow, ep);
    if (rar === 4) B.t(edge(a => 0.33 + 0.02 * Math.sin(a * 6 + 3), 0.042, 0.01, { a0: -1.1, a1: 1.1, n: 30, rs: 4 }), GOLD);
  } else if (set === 'foundry') {
    // a round boiler hatch with rivets, straps up the sides, a pressure gauge, glowing vents
    B.t(onSkin(cyl(0.09, 0.09, 0.022, 0.011, 20), 0, 0.27, 0.025), C.steel);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.t(onSkin(ball(0.011).translate(Math.cos(a) * 0.072, 0.024, Math.sin(a) * 0.072), 0, 0.27, 0.025), C.b); }
    if (rar >= 1) for (const s of [-1, 1]) B.t(shell(() => 0.16, () => 0.4, 0.045, { a0: s * 0.62 - 0.05, a1: s * 0.62 + 0.05, na: 3, nv: 6 }), C.steel);
    if (rar >= 2) { B.t(onSkin(cyl(0.05, 0.05, 0.014, 0.03, 16), 0, 0.27, 0.025), C.trim); B.tg(onSkin(cyl(0.04, 0.04, 0.006, 0.04, 16), 0, 0.27, 0.025), C.glow, true); }
    if (rar >= 3) for (const s of [-1, 1]) for (const v of [0.19, 0.225, 0.26]) B.g(edge(() => v, 0.04, 0.006, { a0: s > 0 ? 0.85 : -1.2, a1: s > 0 ? 1.2 : -0.85, n: 8, rs: 3 }), C.glow);
    if (rar === 4) B.t(onSkinAll(cog(0.1, 0.028, 10), Math.PI, 0.33, 0.03), GOLD);
  } else if (set === 'tomb') {
    // a broad collar of turquoise and gold, a scarab, a linen sash
    for (let i = 0; i < 3; i++) B.t(edge(a => hi(a) - 0.035 - i * 0.03, 0.045, 0.013, { a0: -1.55, a1: 1.55, n: 32, rs: 4 }), [C.x, C.a, C.x][i]);
    if (rar >= 1) scarab(B, skin(0, 0.24, 0.045), along(0, 0.18, 0.3), rar >= 3 ? 1.6 : 1.35, C, ep);
    if (rar >= 2) B.t(edge(() => 0.175, 0.045, 0.011), C.wrap);
    if (rar === 4) B.g(onSkin(new THREE.TorusGeometry(0.04, 0.008, 6, 20).rotateX(Math.PI / 2), 0, 0.345, 0.04), GOLD);
  } else if (set === 'spire') {
    B.t(edge(() => 0.18, 0.045, 0.014), C.x);   // a copper band
    if (rar >= 1) B.tg(onSkinAll(zig(0.15, 0.075, 0.013), 0, 0.21, 0.04, { dir: along(0, 0.21, 0.34), side: new THREE.Vector3(1, 0, 0) }), rar >= 2 ? C.glow : C.trim, rar >= 2);
    if (rar >= 2) for (const s of [-1, 1]) B.t(onSkin(ball(0.016), s * 0.45, 0.3, 0.045), C.x);
    if (rar >= 3) B.g(onSkin(ball(0.032, 1, 1, 0.6), 0, 0.37, 0.045), C.glow2);
    if (rar === 4) B.t(edge(() => 0.155, 0.045, 0.01), GOLD);
  } else if (set === 'void') {
    if (rar >= 1) { B.t(onSkin(ball(0.045, 1, 1, 0.55), 0, 0.29, 0.035), '#050208'); B.tg(onSkin(new THREE.TorusGeometry(0.052, 0.009, 6, 22).rotateX(Math.PI / 2), 0, 0.29, 0.042), C.glow, true); }   // a little black hole
    if (rar >= 2) for (const s of [-1, 1]) B.g(edge(a => 0.27 + 0.035 * Math.sin(a * 11) * Math.abs(Math.sin(a * 2.5)), 0.04, 0.009, { a0: s > 0 ? 0.2 : -1.3, a1: s > 0 ? 1.3 : -0.2, n: 26, rs: 4 }), C.glow);   // rift cracks
    if (rar >= 3) for (let i = 0; i < 9; i++) B.g(onSkin(ball(0.01), (i - 4) * 0.33 + 0.1 * (i % 2), 0.19 + 0.035 * ((i * 7) % 3), 0.04), C.star);
    if (rar === 4) B.t(edge(() => 0.33, 0.042, 0.01, { a0: -1.2, a1: 1.2, n: 30, rs: 4 }), GOLD);
  }
}
// ---------- gloves (on each hand: the arm hangs along -Y, the hand is at y -0.3) ----------
function gloves(set, rar, P) {
  const A = P.arm, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const glove = set === 'forest' ? C.wood : set === 'grave' ? C.b : set === 'tomb' ? C.wrap : C.a;
  A.t(ball(0.103, 1, 1.05, 1).translate(0, -0.3, 0), glove);
  if (set === 'frost') A.t(furRing(0.085, 0.034, -0.215), C.trim); else A.t(cyl(0.078, 0.09, 0.085, -0.215), set === 'grave' ? C.trim : rar === 4 ? GOLD : set === 'tomb' ? C.a : set === 'foundry' ? C.steel : set === 'spire' ? C.x : trim);
  const around = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU + 0.4); };
  if (set === 'crystal' && rar >= 1) around(rar >= 2 ? 3 : 2, a => A.tg(aim(shard(0.026, 0.1), new THREE.Vector3(Math.cos(a) * 0.085, -0.2, Math.sin(a) * 0.085), new THREE.Vector3(Math.cos(a), 0.9, Math.sin(a)), UP), C.x, ep));
  if (set === 'crystal' && rar >= 3) A.g(ball(0.03).translate(0, -0.4, 0), C.glow);
  if (set === 'forest' && rar >= 1) { around(rar >= 2 ? 5 : 3, a => A.t(aim(spike(0.014, 0.05, 5), new THREE.Vector3(Math.cos(a) * 0.088, -0.215, Math.sin(a) * 0.088), new THREE.Vector3(Math.cos(a), 0.3, Math.sin(a)), UP), C.trim)); A.t(ringY(0.104, 0.013, -0.27), C.x); }
  if (set === 'forest' && rar >= 3) A.g(ball(0.018).translate(0.07, -0.25, 0.06), C.glow2);
  if (set === 'frost' && rar >= 2) around(3, a => A.tg(aim(shard(0.022, 0.08), new THREE.Vector3(Math.cos(a) * 0.09, -0.3, Math.sin(a) * 0.09), new THREE.Vector3(Math.cos(a), 0.2, Math.sin(a)), UP), C.x, ep));
  if (set === 'grave') { if (rar >= 1) around(4, a => A.tg(ball(0.022).translate(Math.cos(a) * 0.098, -0.33, Math.sin(a) * 0.098), ep ? C.glow : C.trim, ep)); if (rar >= 2) A.t(ringY(0.1, 0.012, -0.27), C.trim); }
  if (set === 'lava') { A.g(ringY(0.104, 0.009, -0.3), C.glow); if (rar >= 1) around(rar >= 2 ? 3 : 2, a => A.t(aim(spike(0.022, rar >= 2 ? 0.09 : 0.06, 5), new THREE.Vector3(Math.cos(a) * 0.088, -0.2, Math.sin(a) * 0.088), new THREE.Vector3(Math.cos(a), 0.6, Math.sin(a)), UP), rar === 4 ? GOLD : C.x)); if (ep) A.g(ringY(0.1, 0.009, -0.34), C.glow2); }
  if (set === 'temple') { if (rar >= 1) around(3, a => A.t(aim(horn(0.075, 0.014, 0.012, 6), new THREE.Vector3(Math.cos(a) * 0.088, -0.2, Math.sin(a) * 0.088), new THREE.Vector3(Math.cos(a), 0.7, Math.sin(a)), UP), C.x)); if (rar >= 2) A.tg(ball(0.024).translate(0, -0.27, 0.098), ep ? C.glow2 : C.pearl, ep); if (rar === 4) A.g(ringY(0.104, 0.008, -0.3), C.glow); }
  if (set === 'foundry') { if (rar >= 1) for (let k = 0; k < 4; k++) A.t(ball(0.015).translate((k - 1.5) * 0.034, -0.335, 0.093), C.steel); if (rar >= 2) A.t(cyl(0.02, 0.02, 0.13, -0.15, 8).translate(0, 0, -0.085), C.steel).t(cyl(0.028, 0.028, 0.03, -0.2, 8).translate(0, 0, -0.085), C.b); if (ep) A.g(ringY(0.1, 0.009, -0.27), C.glow); }
  if (set === 'tomb') { A.t(ringY(0.104, 0.008, -0.28), C.wrap2).t(ringY(0.1, 0.008, -0.335), C.wrap2); if (rar >= 1) A.t(ringY(0.091, 0.012, -0.2), C.b); if (rar >= 2) A.tg(new THREE.OctahedronGeometry(1, 0).scale(0.02, 0.028, 0.012).translate(0, -0.215, 0.093), C.x, ep); }
  if (set === 'spire') { if (rar >= 1) for (const y of [-0.255, -0.28]) A.t(ringY(0.1, 0.0075, y), C.x); if (rar >= 2) A.tg(ball(0.025).translate(0, -0.3, 0.1), C.glow, true); }
  if (set === 'void') { if (rar >= 1) for (const k of [-1, 0, 1]) A.tg(aim(shard(0.014, 0.075), new THREE.Vector3(k * 0.042, -0.37, 0.065), new THREE.Vector3(k * 0.35, -1, 0.55), new THREE.Vector3(1, 0, 0)), C.x, ep); if (rar >= 2) A.g(ringY(0.104, 0.008, -0.3), C.glow); }
}
// ---------- legs: a belt with plates around the bottom of the bean, and knee guards ----------
function legs(set, rar, P) {
  const B = P.body, L = P.leg, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const plate = set === 'forest' ? C.wood : set === 'tomb' ? C.wrap : C.a, SK = [[-0.95, -0.14], [0.14, 0.95], [-2.6, -1.25], [1.25, 2.6]];
  B.t(edge(() => 0.145, 0.04, 0.032), set === 'grave' ? C.b : rar === 4 ? GOLD : set === 'tomb' ? C.a : set === 'foundry' ? C.steel : set === 'spire' ? C.x : trim);
  for (const [a0, a1] of SK) B.t(skirt(a0, a1, 0.0, 0.15, 0.4, 0.39), plate);
  if (set === 'tomb') for (const [a0, a1] of SK) B.t(skirt(a0, a1, 0.0, 0.028, 0.41, 0.408), C.a);   // the linen kilt's gold hem
  B.t(onSkin(new THREE.BoxGeometry(0.09, 0.07, 0.03), 0, 0.145, 0.055, { dir: UP, side: new THREE.Vector3(1, 0, 0) }), rar === 4 ? GOLD : set === 'grave' ? C.trim : C.b);
  L.t(cyl(0.086, 0.092, 0.11, -0.07), set === 'tomb' ? C.a : plate);
  L.t(ball(0.05, 1, 1, 0.75).translate(0, -0.055, 0.078), trim);
  if (set === 'crystal' && rar >= 1) L.tg(aim(shard(0.025, 0.09), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.5, 1), new THREE.Vector3(1, 0, 0)), C.x, ep);
  if (set === 'crystal' && rar >= 2) B.tg(onSkin(new THREE.OctahedronGeometry(1, 0).scale(0.032, 0.02, 0.042), 0, 0.145, 0.07), C.glow, true);
  if (set === 'forest' && rar >= 1) L.t(aim(leaf(0.04, 0.08), new THREE.Vector3(0, -0.02, 0.1), new THREE.Vector3(0, 1, 0.5), new THREE.Vector3(1, 0, 0)), C.x);
  if (set === 'forest' && rar >= 2) B.t(edge(a => 0.09 + 0.02 * Math.sin(a * 9), 0.05, 0.01, { n: 72, rs: 4 }), C.x);
  if (set === 'frost') { L.t(furRing(0.088, 0.026, -0.012), C.trim); if (rar >= 2) L.tg(aim(spike(0.02, 0.08, 6), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.4, 1), new THREE.Vector3(1, 0, 0)), C.x, ep); }
  if (set === 'grave' && rar >= 1) { const [b, d] = skull(0.7), p = new THREE.Vector3(0, -0.05, 0.1), dir = new THREE.Vector3(0, 1, 0.1), sd = new THREE.Vector3(1, 0, 0); L.t(xform(b, g => aim(g, p, dir, sd)), C.trim); L.tg(xform(d, g => aim(g, p, dir, sd)), ep ? C.glow : '#120e18', ep); }
  if (set === 'lava') { L.g(ringY(0.092, 0.008, -0.04), C.glow); if (rar >= 1) L.t(aim(spike(0.022, rar >= 2 ? 0.1 : 0.06, 5), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.3, 1), new THREE.Vector3(1, 0, 0)), rar === 4 ? GOLD : C.x); if (ep) B.g(edge(() => 0.08, 0.055, 0.009, { a0: -0.9, a1: 0.9, n: 20, rs: 4 }), C.glow); }
  if (set === 'temple') { if (rar >= 1) L.t(xform(scallop(0.85), g => aim(g, new THREE.Vector3(0, -0.075, 0.118), new THREE.Vector3(0, 1, 0.35), new THREE.Vector3(1, 0, 0))), C.x); if (rar >= 2) B.tg(edge(a => 0.085 + 0.015 * Math.sin(a * 10), 0.052, 0.009, { n: 72, rs: 4 }), C.glow, ep); }
  if (set === 'foundry') { if (rar >= 1) L.t(xform(cog(0.045, 0.016, 7), g => aim(g, new THREE.Vector3(0, -0.055, 0.11), new THREE.Vector3(0, 0.15, 1), new THREE.Vector3(1, 0, 0))), rar === 4 ? GOLD : C.x); if (rar >= 2) for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU; B.t(onSkin(ball(0.011), a, 0.145, 0.072), C.trim); } if (ep) B.g(edge(() => 0.08, 0.055, 0.008, { a0: -0.7, a1: 0.7, n: 16, rs: 3 }), C.glow); }
  if (set === 'tomb') { if (rar >= 1) { B.t(edge(() => 0.1, 0.052, 0.009, { a0: -0.95, a1: 0.95, n: 24, rs: 4 }), C.b); L.t(ringY(0.093, 0.009, -0.035), C.b); } if (rar >= 2) B.tg(onSkin(new THREE.OctahedronGeometry(1, 0).scale(0.022, 0.03, 0.012), 0, 0.145, 0.078, { dir: UP, side: new THREE.Vector3(1, 0, 0) }), C.x, ep); }
  if (set === 'spire') { if (rar >= 1) L.tg(xform(zig(0.08, 0.04, 0.008), g => aim(g, new THREE.Vector3(-0.012, -0.1, 0.112), new THREE.Vector3(0, 1, 0.1), new THREE.Vector3(1, 0, 0))), rar >= 2 ? C.glow : C.trim, rar >= 2); if (rar >= 2) L.t(ringY(0.094, 0.007, -0.02), C.x); }
  if (set === 'void') { if (rar >= 1) B.g(edge(() => 0.08, 0.055, 0.009, { a0: -0.9, a1: 0.9, n: 20, rs: 4 }), C.glow); if (rar >= 2) L.tg(aim(shard(0.022, 0.09), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.5, 1), new THREE.Vector3(1, 0, 0)), C.x, ep); if (rar === 4) L.t(ringY(0.094, 0.008, -0.02), GOLD); }
}
// ---------- boots (the foot is at (0, -0.2, 0.05) in the leg) ----------
function boots(set, rar, P) {
  const L = P.leg, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const boot = set === 'forest' ? C.wood : set === 'grave' ? C.b : set === 'tomb' ? C.wrap : C.a;
  L.t(ball(1, 0.124, 0.088, 0.168, 14, 10).translate(0, -0.197, 0.055), boot);
  L.t(ball(1, 0.128, 0.03, 0.172, 14, 6).translate(0, -0.262, 0.055), set === 'frost' || set === 'temple' || set === 'spire' ? C.b : set === 'lava' || set === 'void' ? '#0c0a0c' : set === 'tomb' ? C.a : set === 'foundry' ? C.steel : '#2a2026');
  if (set === 'frost') L.t(furRing(0.09, 0.036, -0.128), C.trim); else L.t(cyl(0.1, 0.092, 0.085, -0.135), rar === 4 ? GOLD : set === 'tomb' ? C.a : set === 'foundry' ? C.steel : set === 'spire' ? C.x : trim);
  const onBoot = (th, ph) => new THREE.Vector3(0.124 * Math.sin(th) * Math.cos(ph) * 1.03, -0.197 + 0.088 * Math.cos(th) * 1.03, 0.055 + 0.168 * Math.sin(th) * Math.sin(ph) * 1.03), sole = ringY(0.126, 0.008, -0.235).scale(1, 1, 1.33).translate(0, 0, 0.055);
  if (set === 'crystal' && rar >= 1) { L.tg(aim(shard(0.03, rar >= 2 ? 0.14 : 0.09), new THREE.Vector3(0, -0.15, -0.07), new THREE.Vector3(0, 0.6, -1), new THREE.Vector3(1, 0, 0)), C.x, ep); if (rar >= 2) L.tg(ball(0.03, 1, 0.8, 1).translate(0, -0.17, 0.2), C.glow, true); }
  if (set === 'forest' && rar >= 1) { for (const s of [-1, 1]) L.t(aim(horn(0.09, 0.016, 0.03 * s), new THREE.Vector3(s * 0.05, -0.235, 0.17), new THREE.Vector3(s * 0.4, -0.3, 1), new THREE.Vector3(s, 0, 0)), C.b); L.t(aim(leaf(0.04, 0.08), new THREE.Vector3(0.06, -0.11, 0.05), new THREE.Vector3(0.6, 1, 0.3), new THREE.Vector3(0, 0, 1)), C.x); }
  if (set === 'forest' && rar >= 3) L.g(ball(0.016).translate(-0.07, -0.11, 0.06), C.glow2);
  if (set === 'frost' && rar >= 2) L.tg(aim(spike(0.024, 0.1, 6), new THREE.Vector3(0, -0.18, -0.09), new THREE.Vector3(0, 0.3, -1), new THREE.Vector3(1, 0, 0)), C.x, ep);
  if (set === 'grave') { if (rar >= 1) L.t(ball(1, 0.1, 0.06, 0.07, 12, 8).translate(0, -0.2, 0.17), C.trim); if (rar >= 2) L.t(ringY(0.125, 0.012, -0.19).scale(1, 1, 1.32).translate(0, 0, 0.055), C.trim); if (ep) L.g(ball(0.018).translate(0, -0.17, 0.235), C.glow); }
  if (set === 'lava') { L.g(ringY(0.126, 0.008, -0.235).scale(1, 1, 1.33).translate(0, 0, 0.055), C.glow); if (rar >= 1) for (const s of [-1, 1]) L.t(aim(spike(0.02, rar >= 2 ? 0.09 : 0.06, 5), new THREE.Vector3(s * 0.05, -0.16, -0.08), new THREE.Vector3(s * 0.4, 0.4, -1), new THREE.Vector3(1, 0, 0)), rar === 4 ? GOLD : C.x); }
  if (set === 'temple') { if (rar >= 1) L.t(aim(leaf(0.045, 0.075), new THREE.Vector3(0, -0.15, -0.075), new THREE.Vector3(0, 0.55, -1), new THREE.Vector3(0, 1, 0)), C.x); if (rar >= 2) L.tg(ball(0.024).translate(0, -0.165, 0.205), ep ? C.glow2 : C.pearl, ep); if (rar === 4) L.g(sole, C.glow); }
  if (set === 'foundry') { if (rar >= 1) L.t(xform(cog(0.04, 0.014, 7), g => aim(g, new THREE.Vector3(0, -0.14, 0.125), new THREE.Vector3(0, 0.3, 1), new THREE.Vector3(1, 0, 0))), rar === 4 ? GOLD : C.x); if (rar >= 2) L.t(cyl(0.022, 0.022, 0.06, -0.21, 8).translate(0, 0, -0.115), C.steel); if (ep) L.g(sole, C.glow); }
  if (set === 'tomb') { L.t(ringY(0.117, 0.007, -0.205).scale(1, 1, 1.3).translate(0, 0, 0.05), C.wrap2); if (rar >= 1) L.t(ringY(0.104, 0.012, -0.165), C.b); if (rar >= 2) L.tg(new THREE.OctahedronGeometry(1, 0).scale(0.022, 0.016, 0.03).translate(0, -0.168, 0.21), C.x, ep); }
  if (set === 'spire') { if (rar >= 1) for (const s of [-1, 1]) L.t(aim(leaf(0.028, 0.065), new THREE.Vector3(s * 0.105, -0.13, -0.03), new THREE.Vector3(s * 0.7, 0.55, -0.8), new THREE.Vector3(0, 1, 0)), C.trim); if (rar >= 2) L.tg(xform(zig(0.07, 0.035, 0.007), g => aim(g, new THREE.Vector3(-0.012, -0.2, 0.19), new THREE.Vector3(0, 0.8, 0.6), new THREE.Vector3(1, 0, 0))), C.glow, ep); }
  if (set === 'void') { if (rar >= 1) L.g(sole, C.glow); if (rar >= 2) L.tg(aim(shard(0.026, 0.12), new THREE.Vector3(0, -0.15, -0.075), new THREE.Vector3(0, 0.6, -1), new THREE.Vector3(1, 0, 0)), C.x, ep); if (ep) for (const ph of [0.6, 1.57, 2.5]) L.g(ball(0.011).translate(...onBoot(0.8, ph).toArray()), C.star); }
}
const BUILD = { helmet, chest, gloves, legs, boots };
const cache = new Map();
function piece(slot, set, rar) {
  const k = slot + set + rar; if (cache.has(k)) return cache.get(k);
  let P = { body: new Parts(), arm: new Parts(), leg: new Parts() };
  if (rar >= 5) P = prismatize(piece(slot, set, 4));
  else { try { BUILD[slot](set, rar, P); } catch (e) { console.error('armor', slot, set, e); } }
  cache.set(k, P); return P;
}
// Prismatic: the Legendary piece with pearl instead of gold, and every glowing part in all the colours of the rainbow
const PEARL = new THREE.Color('#f6ecff'), GOLDC = new THREE.Color(GOLD), _pc = new THREE.Color();
function prismatize(L) {
  const P = { body: new Parts(), arm: new Parts(), leg: new Parts() };
  for (const w in P) {
    for (const g of L[w].toon) {
      const c = g.clone(), a = c.getAttribute('color');
      if (a) for (let i = 0; i < a.count; i++) { _pc.fromBufferAttribute(a, i); if (Math.abs(_pc.r - GOLDC.r) + Math.abs(_pc.g - GOLDC.g) + Math.abs(_pc.b - GOLDC.b) < 0.12) a.setXYZ(i, PEARL.r, PEARL.g, PEARL.b); }
      P[w].toon.push(c);
    }
    for (const g of L[w].glow) {
      const c = g.clone(), a = c.getAttribute('color'), p = c.getAttribute('position');
      if (a && p) for (let i = 0; i < a.count; i++) { const h = ((Math.atan2(p.getX(i), p.getZ(i)) / TAU + p.getY(i) * 1.6) % 1 + 1) % 1; _pc.setHSL(h, 1, 0.62); a.setXYZ(i, _pc.r, _pc.g, _pc.b); }
      P[w].glow.push(c);
    }
  }
  return P;
}
// on a bean, the Prismatic glow keeps turning through the colours (prismTick moves it on every frame)
const PRISM_T = { value: 0 };
export const prismTick = dt => { PRISM_T.value = (PRISM_T.value + dt * 1.4) % TAU; };
function prismMat() {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false, fog: false });
  m.onBeforeCompile = s => {
    s.uniforms.uPT = PRISM_T;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPT;\nvec3 hueRot(vec3 c, float a) { const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = max(hueRot(diffuseColor.rgb, uPT), vec3(0.0));');
  };
  m.customProgramCacheKey = () => 'bd-prism-glow';
  return m;
}
let MT = null, MG = null, MP = null;
// put armor on a bean. looks: 5 entries in slot order, each null or { set, rar }
export function dressBean(bean, looks) {
  const key = (looks || []).map(l => l && SETS.includes(l.set) ? l.set + (l.rar | 0) : '-').join(',');
  if (bean.armorKey === key) return; bean.armorKey = key;
  if (bean.armor) { for (const m of bean.armor) { m.removeFromParent(); if (!m.userData.shared) m.geometry.dispose(); } }
  bean.armor = [];
  if (!looks || !looks.some(Boolean)) return;
  MT = MT || T('#ffffff', { vc: true }); MG = MG || G('#ffffff', { vc: true }); MP = MP || prismMat();
  const all = { body: { toon: [], glow: [], pg: [] }, arm: { toon: [], glow: [], pg: [] }, leg: { toon: [], glow: [], pg: [] } };
  SLOTS.forEach((slot, i) => { const l = looks[i]; if (!l || !SETS.includes(l.set)) return; const r = clamp(l.rar | 0, 0, MAX_RAR), P = piece(slot, l.set, r); for (const w in all) { all[w].toon.push(...P[w].toon); (r >= 5 ? all[w].pg : all[w].glow).push(...P[w].glow); } });
  const add = (parents, list, mat, shadow) => {
    if (!list.length) return; const geo = merge(list);
    parents.forEach((p, i) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.userData.shared = i > 0; p.add(m); bean.armor.push(m); });
  };
  add([bean.body], all.body.toon, MT, true); add([bean.body], all.body.glow, MG, false);
  add(bean.arms, all.arm.toon, MT, true); add(bean.arms, all.arm.glow, MG, false);
  add(bean.legs, all.leg.toon, MT, true); add(bean.legs, all.leg.glow, MG, false);
  add([bean.body], all.body.pg, MP, false); add(bean.arms, all.arm.pg, MP, false); add(bean.legs, all.leg.pg, MP, false);
}
export const looksOf = items => SLOTS.map((s, i) => items && items[i] ? pieceLook(items[i]) : null);
export function showArmor(bean, on) { if (bean.armor) for (const m of bean.armor) m.visible = on; }

// ---------- pictures of single pieces (inventory, loot messages, results) ----------
// drawn once per look by a small separate renderer (same materials and colours as in the game), with an ink
// outline like the game's, and kept as image URLs
const ARM_POS = [-1, 1].map(s => new THREE.Vector3((PF.r(0.47) + 0.01) * s, 0.47 * H, PF.bz(0.47) * 0.6));
const LEG_POS = [-1, 1].map(s => new THREE.Vector3(0.17 * s, 0.06, 0.02));
const VIEW = { helmet: [0.55, 0.55, 1], chest: [0.6, 0.12, 1], gloves: [0.25, 0.3, 1], legs: [0.5, 0.2, 1], boots: [0.7, 0.45, 1] };
const GLOVE_POS = [-1, 1].map(s => new THREE.Vector3(0.115 * s, 0, 0)), KNEE_POS = [-1, 1].map(s => new THREE.Vector3(0.19 * s, -0.09, 0.08));
let TK = null; const thumbs = new Map();
function thumbKit() {
  if (TK !== null) return TK;
  try {
    const canvas = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1); r.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 40); cam.layers.enableAll();     // glowing parts live on the effects layer
    scene.add(new THREE.HemisphereLight('#f4f0ff', '#3a2c4a', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.9); sun.position.set(2, 4, 5); scene.add(sun);
    const rim = new THREE.DirectionalLight('#9fc0ff', 0.9); rim.position.set(-4, 2, -3); scene.add(rim);
    TK = { r, scene, cam, sil: document.createElement('canvas'), out: document.createElement('canvas') };
  } catch (e) { console.warn('armor pictures are off', e); TK = false; }
  return TK;
}
export function armorThumb(set, slot, rar, size = 128) {
  rar = clamp(rar | 0, 0, MAX_RAR); const key = set + slot + rar + '/' + size;
  if (thumbs.has(key)) return thumbs.get(key);
  let url = '';
  const K = thumbKit();
  if (K && SETS.includes(set) && SLOTS.includes(slot)) {
    const grp = new THREE.Group(), made = [];
    try {
      const P = piece(slot, set, rar), O = [new THREE.Vector3()];
      MT = MT || T('#ffffff', { vc: true }); MG = MG || G('#ffffff', { vc: true });
      const add = (list, mat, at) => { if (!list.length) return; const geo = merge(list); made.push(geo); for (const p of at) { const m = new THREE.Mesh(geo, mat); m.position.copy(p); grp.add(m); } };
      add(P.body.toon, MT, O); add(P.body.glow, MG, O); const AP = slot === 'gloves' ? GLOVE_POS : ARM_POS; add(P.arm.toon, MT, AP); add(P.arm.glow, MG, AP); const LP = slot === 'legs' ? KNEE_POS : LEG_POS; add(P.leg.toon, MT, LP); add(P.leg.glow, MG, LP);
      url = shoot(K, grp, VIEW[slot], size);
    } catch (e) { console.warn('armor picture', e); }
    K.scene.remove(grp); for (const g of made) g.dispose();
  }
  thumbs.set(key, url); return url;
}
// a piece of armor as a small model of its own (the trophy stands in the lobby): centred, about `size` across.
// userData.dispose() frees its geometry
export function pieceModel(set, slot, rar, size = 0.4) {
  rar = clamp(rar | 0, 0, MAX_RAR); const out = new THREE.Group(), grp = new THREE.Group(), made = []; out.add(grp);
  out.userData.dispose = () => { for (const g of made) g.dispose(); made.length = 0; };
  if (!SETS.includes(set) || !SLOTS.includes(slot)) return out;
  MT = MT || T('#ffffff', { vc: true }); MG = MG || G('#ffffff', { vc: true }); MP = MP || prismMat();
  const P = piece(slot, set, rar), O = [new THREE.Vector3()], glow = rar >= 5 ? MP : MG;
  const add = (list, mat, at, shadow) => { if (!list.length) return; const geo = merge(list); made.push(geo); for (const p of at) { const m = new THREE.Mesh(geo, mat); m.position.copy(p); m.castShadow = shadow; grp.add(m); } };
  add(P.body.toon, MT, O, true); add(P.body.glow, glow, O, false);
  const AP = slot === 'gloves' ? GLOVE_POS : ARM_POS; add(P.arm.toon, MT, AP, true); add(P.arm.glow, glow, AP, false);
  const LP = slot === 'legs' ? KNEE_POS : LEG_POS; add(P.leg.toon, MT, LP, true); add(P.leg.glow, glow, LP, false);
  grp.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(grp), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2 || 1;
  grp.position.copy(c).multiplyScalar(-1); out.scale.setScalar(size / (2 * r));
  return out;
}
// frame a model from a direction, draw it with the ink outline and give back the picture
function shoot(K, grp, v, size, fill = 0.98) {
  grp.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(grp), c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
  const dir = new THREE.Vector3(v[0], v[1], v[2]).normalize();
  K.cam.position.copy(c).addScaledVector(dir, rad / Math.sin(K.cam.fov * Math.PI / 360) * fill); K.cam.lookAt(c); K.cam.updateMatrixWorld();
  K.scene.add(grp); K.r.setSize(size, size, false); K.r.render(K.scene, K.cam); K.scene.remove(grp);
  // the ink outline: the silhouette in dark ink, drawn a little around, then the picture on top
  const src = K.r.domElement, w = Math.max(1, Math.round(size / 56)), S = K.sil, Q = K.out;
  S.width = Q.width = S.height = Q.height = size;
  const s = S.getContext('2d'); s.clearRect(0, 0, size, size); s.drawImage(src, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#120a1e'; s.fillRect(0, 0, size, size); s.globalCompositeOperation = 'source-over';
  const q = Q.getContext('2d'); q.clearRect(0, 0, size, size);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; q.drawImage(S, Math.round(Math.cos(a) * w), Math.round(Math.sin(a) * w)); }
  q.drawImage(src, 0, 0);
  return Q.toDataURL('image/png');
}
// a picture of any small model (the wardrobe's hats, capes, skins and weapon skins), kept by key
export function objThumb(key, make, view = [0.55, 0.4, 1], size = 112, fill = 0.98) {
  key = 'o:' + key + '/' + size; if (thumbs.has(key)) return thumbs.get(key);
  let url = ''; const K = thumbKit();
  if (K) { let grp = null; try { grp = make(); if (grp) url = shoot(K, grp, view, size, fill); } catch (e) { console.warn('wardrobe picture', e); } if (grp && grp.userData.dispose) grp.userData.dispose(); }
  thumbs.set(key, url); return url;
}
export const itemThumb = (it, size) => it ? armorThumb(it.set, it.slot, it.rar, size) : '';
// is that picture made already? (the inventory makes missing ones a few per frame)
export const hasThumb = (set, slot, rar, size = 128) => thumbs.has(set + slot + clamp(rar | 0, 0, MAX_RAR) + '/' + size);
// the stats of a piece as short text: "+34 Max HP · +3.1% Defense"
export function statText(it, lvl, sep = ' · ') { const st = itemStats(it, lvl); return STAT_ORDER.filter(k => st[k]).map(k => fmtStat(k, st[k]) + ' ' + STAT_LABEL[k]).join(sep); }
// which set a dungeon drops: every dungeon has its own
export const mapSet = mapId => SETS.includes(mapId) ? mapId : 'crystal';
