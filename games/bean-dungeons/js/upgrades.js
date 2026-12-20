// Upgrade picks every 5 waves (Dungeon and Infinity). There are 71 of them in five rarities: Common ones are small
// boosts, Rare ones add an effect to your hits, Epic ones add a whole new way to fight (blades that circle you, meteors,
// a spirit shield...), Legendary ones change your run and Mythic ones are game changers.
// In a Dungeon run the cards get better the further you get: early picks are mostly Common and Rare, the last ones are
// often Epic, Legendary or even Mythic. In Infinity every card is 100% random: any upgrade can show up at any wave.
// The numbers live in the player's "mods" object, which swings, abilities, the ultimate and perks.js all read.
import { rng } from './engine.js';
import { BASE_HP } from './player.js';

// 0 Common, 1 Rare, 2 Epic, 3 Legendary, 4 Mythic (the colours match the armor rarities)
export const RARS = [
  { id: 'common', name: 'Common', col: '#c9cfdc' },
  { id: 'rare', name: 'Rare', col: '#4aa8ff' },
  { id: 'epic', name: 'Epic', col: '#c86bff' },
  { id: 'legendary', name: 'Legendary', col: '#ffb43a' },
  { id: 'mythic', name: 'Mythic', col: '#ff4f8b' }
];
// max HP after a change to mods.hp / mods.hpK (more max HP also fills the bar by as much, plus heal)
function fixHp(m, p, heal = 0) {
  if (!p || !p.maxHp) return;
  const old = p.maxHp; p.maxHp = Math.max(1, Math.round((BASE_HP + m.hp) * (m.hpK || 1)));
  p.hp = Math.min(p.maxHp, Math.max(1, p.hp + Math.max(0, p.maxHp - old) + heal));
}
const U = (rar, id, name, icon, max, tag, desc, apply, need) => ({ rar, id, name, icon, max, tag, desc, apply, need });

export const UPGRADES = [
  // ---------- Common: small, solid boosts that stack ----------
  U(0, 'sharp', 'Sharpened Edges', ['plus', 'normal'], 5, 'Damage', '+12% damage on everything: swings, abilities and your ultimate.', m => { m.dmg *= 1.12; }),
  U(0, 'quick', 'Quick Hands', ['clock', 'shock'], 4, 'Cooldown', 'E, R and T recharge 10% faster.', m => { m.cd *= 0.9; }),
  U(0, 'wide', 'Wide Arcs', ['wide', 'blast'], 4, 'Area', 'Slashes, rings and explosions grow 15% bigger.', m => { m.aoe *= 1.15; }),
  U(0, 'reach', 'Long Reach', ['reach', 'normal'], 4, 'Range', '+15% range: longer dashes, leaps, throws, waves and swings.', m => { m.range *= 1.15; }),
  U(0, 'skin', 'Thick Skin', ['heart', 'holy'], 5, 'Health', '+35 max HP, and heal 35 HP right now.', (m, p) => { m.hp += 35; fixHp(m, p, 35); }),
  U(0, 'swift', 'Swift Feet', ['boots', 'wind'], 3, 'Speed', 'You walk 8% faster.', m => { m.spd *= 1.08; }),
  U(0, 'hasty', 'Quick Swings', ['cuts', 'fire'], 4, 'Speed', '+10% attack speed: faster swings and combos.', m => { m.atk *= 1.1; }),
  U(0, 'drill', 'Sword Drills', ['sweep', 'normal'], 4, 'Weapon', '+12% damage on normal attacks.', m => { m.swing *= 1.12; }),
  U(0, 'spark', 'Spark of Power', ['nova', 'void'], 4, 'Abilities', '+15% damage for E, R and T.', m => { m.abil *= 1.15; }),
  U(0, 'lucky', 'Lucky Strikes', ['star', 'holy'], 4, 'Crit', '+5% chance of a critical hit.', m => { m.crit += 0.05; }),
  U(0, 'keen', 'Keen Eye', ['crit', 'bleed'], 3, 'Crit', 'Critical hits deal 25% more damage.', m => { m.critX += 0.45; }),
  U(0, 'charge', 'Ult Spark', ['battery', 'holy'], 4, 'Ultimate', 'Your ultimate charges 15% faster.', m => { m.ultK *= 1.15; }),
  U(0, 'leech', 'Leech', ['fang', 'bleed'], 3, 'Heal', 'Heal 1.5% of all the damage you deal.', m => { m.vamp += 0.015; }),
  U(0, 'shell', 'Tough Shell', ['shield', 'normal'], 4, 'Defense', 'Take 6% less damage from every hit.', m => { m.def += 0.06; }),
  U(0, 'mend', 'Second Breath', ['heart', 'poison'], 3, 'Heal', 'Slowly heal 0.4% of your max HP every second.', m => { m.regenU += 0.004; }),
  U(0, 'tumble', 'Light Roll', ['step', 'wind'], 2, 'Dodge', 'Your dodge roll recharges 30% faster.', m => { m.rollK *= 0.7; }),
  U(0, 'hunter', 'Hunter', ['clock', 'bleed'], 3, 'Cooldown', 'Every pea you kill takes 0.15 s off E, R and T.', m => { m.killCd += 0.15; }),

  // ---------- Rare: stronger boosts and effects on every hit ----------
  U(1, 'heavy', 'Heavy Hitter', ['burst', 'normal'], 3, 'Damage', '+25% damage on everything: swings, abilities and your ultimate.', m => { m.dmg *= 1.25; }),
  U(1, 'overclock', 'Overclocked', ['clock', 'void'], 3, 'Cooldown', 'E, R and T recharge 20% faster.', m => { m.cd *= 0.8; }),
  U(1, 'giantarc', "Giant's Arcs", ['wide', 'fire'], 2, 'Area', 'Slashes, rings and explosions grow 30% bigger.', m => { m.aoe *= 1.3; }),
  U(1, 'inferno', 'Inferno', ['flame', 'fire'], 3, 'Fire', 'Every hit also sets peas on fire. Burning does 40% more damage.', m => { m.burn++; m.dotK *= 1.4; }),
  U(1, 'toxic', 'Toxic Blades', ['drop', 'poison'], 3, 'Poison', 'Every hit also poisons. Poison lasts 50% longer.', m => { m.toxic++; m.durK *= 1.5; }),
  U(1, 'serrated', 'Serrated Edge', ['claw', 'bleed'], 3, 'Bleed', 'Every hit also makes peas bleed.', m => { m.bleed++; }),
  U(1, 'frost', 'Frostbite', ['snowflake', 'ice'], 1, 'Ice', 'Your hits chill peas: 40% slower for 2 seconds.', m => { m.frost = 1; }),
  U(1, 'shock', 'Shockwave', ['burst', 'blast'], 2, 'Effect', 'Your hits make an explosion that blasts the peas around them.', m => { m.shock++; }),
  U(1, 'chain', 'Chain Lightning', ['chain', 'shock'], 2, 'Effect', 'Your hits jump as lightning to 2 more peas (4 at level 2).', m => { m.chain++; }),
  U(1, 'vamp', 'Vampiric', ['fang', 'void'], 3, 'Heal', 'Heal 3% of all the damage you deal.', m => { m.vamp += 0.03; }),
  U(1, 'execute', 'Executioner', ['scythe', 'void'], 2, 'Damage', '+50% damage to peas that are under 30% HP.', m => { m.exec += 0.5; }),
  U(1, 'slayer', 'Giant Slayer', ['axe', 'fire'], 2, 'Damage', '+35% damage to elite peas and bosses.', m => { m.slayer += 0.35; }),
  U(1, 'ambush', 'Ambush', ['step', 'bleed'], 1, 'Crit', 'After a dodge roll, your next hit is always a critical hit.', m => { m.ambush = 1; }),
  U(1, 'rollcut', 'Slicing Roll', ['dash', 'normal'], 2, 'Dodge', 'Your dodge roll slices every pea you roll through (1.8x weapon damage at level 2).', m => { m.rollCut += m.rollCut ? 0.8 : 1; }),
  U(1, 'thorns', 'Thorns', ['spikes', 'poison'], 2, 'Defense', 'Peas that bite you take 2x your weapon damage back (4x at level 2).', m => { m.thorns += 2; }),
  U(1, 'soulsip', 'Soul Sip', ['souls', 'void'], 3, 'Heal', 'Every pea you kill heals 2% of your max HP.', m => { m.killHeal += 0.02; }),
  U(1, 'static', 'Static Field', ['shock', 'shock'], 2, 'Effect', 'A spark zaps the nearest pea every 3 s for 1.5x weapon damage (every 2 s at level 2).', m => { m.statT = m.statT ? 2 : 3; }),
  U(1, 'battery', 'Ult Battery', ['battery', 'fire'], 2, 'Ultimate', 'Your ultimate charges 35% faster.', m => { m.ultK *= 1.35; }),
  U(1, 'power', 'Ability Power', ['nova', 'holy'], 3, 'Abilities', '+30% damage for E, R and T.', m => { m.abil *= 1.3; }),
  U(1, 'mastery', 'Weapon Mastery', ['cuts', 'bleed'], 3, 'Weapon', '+20% damage on normal attacks and +6% critical hit chance.', m => { m.swing *= 1.2; m.crit += 0.06; }),
  U(1, 'berserk', 'Berserker', ['frenzy', 'fire'], 3, 'Speed', '+20% attack speed: faster swings and combos.', m => { m.atk *= 1.2; }),
  U(1, 'forge', 'Armor Forge', ['shield', 'holy'], 2, 'Armor', 'The special effects of your armor (shard block, regrowth, frostbite, soul drain, ember touch, splash, overclock, curse, lightning and rend) get 50% stronger.', m => { m.armorK *= 1.5; }, p => !!(p && p.mods && p.mods.armorFx)),

  // ---------- Epic: a new way to fight ----------
  U(2, 'echo', 'Echo', ['echo', 'void'], 1, 'Abilities', 'E, R and T play again as a ghost 0.65 s later, at half damage.', m => { m.echo = 1; }),
  U(2, 'orbit', 'Orbiting Blades', ['spin', 'void'], 3, 'Blades', 'Spectral blades circle you and cut every pea they touch: 2 blades, 3 at level 2, 4 faster ones at level 3.', m => { m.orbit++; }),
  U(2, 'meteor', 'Meteor Strikes', ['meteor', 'fire'], 2, 'Fire', 'Every 12th hit calls a meteor down on the pea: 3x weapon damage in a big fiery blast (every 8th at level 2).', m => { m.meteorN = m.meteorN ? 8 : 12; }),
  U(2, 'corpse', 'Corpse Explosion', ['burst', 'poison'], 2, 'Effect', 'Peas you kill explode and hit the peas around them for 1.2x weapon damage (2x at level 2).', m => { m.dburst += m.dburst ? 0.8 : 1.2; }),
  U(2, 'thunder', 'Thunder God', ['thundercloud', 'shock'], 2, 'Lightning', 'Every 2.5 s lightning strikes a pea near you for 2x weapon damage and stuns it (2 bolts at level 2).', m => { m.thunderN++; }),
  U(2, 'frenzy', 'Blood Frenzy', ['frenzy', 'bleed'], 1, 'Speed', 'Every kill gives +5% damage and attack speed for 6 s, stacking up to +50%.', m => { m.frenzy = 1; }),
  U(2, 'spirit', 'Spirit Shield', ['bastion', 'holy'], 2, 'Defense', 'A spirit bubble blocks a whole hit, then comes back after 8 s (5 s at level 2).', m => { m.shieldT = m.shieldT ? 5 : 8; }),
  U(2, 'glass', 'Glass Cannon', ['crack', 'blast'], 1, 'Damage', '+60% damage on everything, but 25% less max HP.', (m, p) => { m.dmg *= 1.6; m.hpK *= 0.75; fixHp(m, p); }),
  U(2, 'frostarmor', 'Frost Armor', ['icenova', 'ice'], 1, 'Ice', 'When a pea hits you, it hurts 30% less and every pea within 4 m freezes solid (once every 3 s).', m => { m.frostArm = 1; }),
  U(2, 'waves', 'Sword Waves', ['wave', 'normal'], 2, 'Weapon', 'Every 3rd normal swing also throws a crescent wave that flies through peas: 1.2x weapon damage (every 2nd swing at level 2).', m => { m.waves++; }),
  U(2, 'precision', 'Deadly Precision', ['crit', 'holy'], 1, 'Crit', '+15% critical hit chance, and critical hits deal 3x damage instead of 1.8x.', m => { m.crit += 0.15; m.critX += 1.2; }),
  U(2, 'momentum', 'Momentum', ['clock', 'fire'], 2, 'Cooldown', 'Every pea you kill takes 0.6 s off E, R and T.', m => { m.killCd += 0.6; }),
  U(2, 'ultpower', 'Ultimate Power', ['finale', 'holy'], 2, 'Ultimate', 'Your ultimate deals 50% more damage and charges 25% faster.', m => { m.ultD *= 1.5; m.ultK *= 1.25; }),
  U(2, 'concuss', 'Concussion', ['quake', 'normal'], 2, 'Effect', 'Your hits have a 15% chance to stun peas for 1 s (25% at level 2).', m => { m.stunCh += m.stunCh ? 0.1 : 0.15; }),

  // ---------- Legendary: changes your whole run ----------
  U(3, 'phoenix', 'Phoenix Heart', ['flame', 'holy'], 1, 'Life', 'Once per run: when you would fall, you burst into flames, rise with 60% HP and burn every pea around you.', m => { m.lives++; m.phoenix = 1; }),
  U(3, 'double', 'Double Cast', ['clones', 'void'], 1, 'Abilities', 'E, R and T have a 40% chance to cast twice, both at full damage.', m => { m.dbl = Math.max(m.dbl, 0.4); }),
  U(3, 'timeloop', 'Time Loop', ['clock', 'holy'], 1, 'Cooldown', 'Every pea you kill has a 12% chance to reset all your E, R and T cooldowns.', m => { m.reset = 0.12; }),
  U(3, 'hole', 'Black Hole', ['blackhole', 'void'], 1, 'Void', 'Every 8 s a black hole opens on the biggest crowd near you, pulls the peas in and collapses for 4x weapon damage.', m => { m.hole = 1; }),
  U(3, 'colossus', 'Colossus', ['quake', 'fire'], 1, 'Giant', 'You grow 30% bigger: +100 max HP, +25% damage and +25% area.', (m, p) => { m.giant = 1; m.hp += 100; m.dmg *= 1.25; m.aoe *= 1.25; fixHp(m, p, 100); }),
  U(3, 'storm', 'Stormcaller', ['storm', 'shock'], 1, 'Lightning', 'Every hit has a 25% chance to call a lightning bolt down on the pea: 2.5x weapon damage.', m => { m.storm = 1; }),
  U(3, 'infaura', 'Inferno Aura', ['magma', 'fire'], 1, 'Fire', 'You burn like a little sun: peas within 3.5 m take 0.6x weapon fire damage every half second.', m => { m.infAura = 1; }),
  U(3, 'timewarp', 'Time Warp', ['vortex', 'holy'], 1, 'Cooldown', 'E, R and T recharge 35% faster and your ultimate charges 50% faster.', m => { m.cd *= 0.65; m.ultK *= 1.5; }),
  U(3, 'vlord', 'Vampire Lord', ['fang', 'bleed'], 1, 'Heal', 'Heal 8% of all the damage you deal, and every kill heals 3% of your max HP.', m => { m.vamp += 0.08; m.killHeal += 0.03; }),
  U(3, 'reaper', "Reaper's Mark", ['scythe', 'bleed'], 1, 'Execute', 'Peas under 20% HP die at once when you hit them (not bosses).', m => { m.exe = 0.2; }),

  // ---------- Mythic: game changers ----------
  U(4, 'avatar', 'Avatar of War', ['sun', 'holy'], 1, 'Mythic', 'Every 20 s you turn golden for 5 s: nothing can hurt you, you deal double damage and move 30% faster.', m => { m.avatar = 1; }),
  U(4, 'twinsoul', 'Twin Souls', ['clones', 'holy'], 1, 'Mythic', 'E, R and T always cast twice, both at full damage.', m => { m.dbl = 1; }),
  U(4, 'apocalypse', 'Apocalypse', ['meteor', 'blast'], 1, 'Mythic', 'Every 5 s four meteors rain down on the peas around you: 3x weapon damage each.', m => { m.apoc = 1; }),
  U(4, 'godspeed', 'Godspeed', ['boots', 'shock'], 1, 'Mythic', '+35% move speed, +40% attack speed, and E, R and T recharge 40% faster.', m => { m.spd *= 1.35; m.atk *= 1.4; m.cd *= 0.6; }),
  U(4, 'immortal', 'Immortal', ['heart', 'holy'], 1, 'Mythic', 'You come back twice with full HP when you fall, and heal 1.5% of your max HP every second.', m => { m.lives += 2; m.immortal = 1; m.regenU += 0.015; }),
  U(4, 'supernova', 'Supernova', ['nova', 'blast'], 1, 'Mythic', 'Every 10th kill releases a supernova around you: 8x weapon damage in a 7 m circle.', m => { m.nova = 1; }),
  U(4, 'chaos', 'Chaos Blade', ['vortex', 'void'], 1, 'Mythic', 'Every hit also sets off a random element: a fire burst, a freeze, chain lightning, poison or an explosion.', m => { m.chaos = 1; }),
  U(4, 'handofgod', 'Hand of God', ['dawn', 'holy'], 1, 'Mythic', 'Your ultimate charges twice as fast and deals double damage.', m => { m.ultK *= 2; m.ultD *= 2; })
];
export const UPG = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
export const level = (mods, id) => mods.picks.filter(p => p === id).length;

// how likely each rarity is, from the first pick of a run (k = 0) to the last (k = 1)
const W0 = [62, 28, 9, 1, 0], W1 = [6, 18, 33, 28, 15];
export function rarityOdds(k) { const w = W0.map((a, i) => a + (W1[i] - a) * Math.pow(k, 1.1)), s = w.reduce((a, b) => a + b, 0); return w.map(x => x / s); }
// how far into the run this pick is: 0 at wave 5, 1 at the last wave (Infinity has none: everything is random there)
export const runProgress = (wave, total) => total > 5 ? Math.max(0, Math.min(1, (wave - 5) / (total - 5))) : 0;

// three different cards you can still take. o: { inf (Infinity: 100% random), total (waves in the run) }
export function rollUpgrades(player, wave, o = {}) {
  const R = rng(((Math.random() * 1e9) | 0) + wave), m = player.mods;
  const pool = UPGRADES.filter(u => level(m, u.id) < u.max && (!u.need || u.need(player)));
  const odds = rarityOdds(o.k ?? runProgress(wave, o.total || 0)), out = [];
  while (out.length < 3 && pool.length) {
    let list = pool;
    if (!o.inf) {
      // pick a rarity by the odds (among the ones that still have cards), then a card of that rarity
      const have = odds.map((w, r) => pool.some(u => u.rar === r) ? w : 0), s = have.reduce((a, b) => a + b, 0);
      let x = R() * s, r = 0; while (r < 4 && x >= have[r]) { x -= have[r]; r++; }
      list = pool.filter(u => u.rar === r); if (!list.length) list = pool;
    }
    const u = list[(R() * list.length) | 0]; pool.splice(pool.indexOf(u), 1); out.push(u);
  }
  return out.map(u => ({ id: u.id, name: u.name, icon: u.icon, desc: u.desc, tag: u.tag, rar: u.rar, lv: level(m, u.id) + 1, max: u.max }));
}
// the same cards again (your saved run was waiting for this pick): the ones you can still take
export function cardsOf(player, ids) {
  const m = player.mods, out = [];
  for (const id of Array.isArray(ids) ? ids.slice(0, 3) : []) { const u = UPG[id]; if (u && level(m, u.id) < u.max && (!u.need || u.need(player)) && !out.some(c => c.id === u.id)) out.push({ id: u.id, name: u.name, icon: u.icon, desc: u.desc, tag: u.tag, rar: u.rar, lv: level(m, u.id) + 1, max: u.max }); }
  return out;
}
export function applyUpgrade(player, card) { applyMods(player.mods, card.id, player); }
export function applyMods(m, id, p) { const u = UPG[id]; if (!u || level(m, id) >= u.max) return false; u.apply(m, p); m.picks.push(id); return true; }
// how much harder than a plain hit a party member's single hit may land with their upgrades (the leader's damage check)
export const capK = M => (1.8 + (M.critX || 0)) / 1.8 * (1 + (M.exec || 0)) * (1 + (M.slayer || 0)) * (M.avatar ? 2 : 1) * (M.frenzy ? 1.5 : 1);
