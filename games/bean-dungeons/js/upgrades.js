// Upgrade picks every 5 waves (Dungeon and Infinity). Each one really changes how your bean fights: bigger slashes and explosions,
// longer dashes, chain lightning that jumps between peas, abilities that echo, faster swings, and so on.
// The numbers live in the player's "mods" object, which swings, abilities and the ultimate all read.
import { rng } from './engine.js';

export const UPGRADES = [
  { id: 'sharp', name: 'Sharpened Edges', icon: ['plus', 'normal'], max: 3, tag: 'Damage', desc: '+25% damage on everything: swings, abilities and your ultimate.', apply: m => { m.dmg *= 1.25; } },
  { id: 'quick', name: 'Quick Hands', icon: ['clock', 'shock'], max: 3, tag: 'Cooldown', desc: 'E, R and T recharge 20% faster.', apply: m => { m.cd *= 0.8; } },
  { id: 'wide', name: 'Wide Arcs', icon: ['wide', 'blast'], max: 3, tag: 'Area', desc: 'Slashes, rings and explosions grow 30% bigger and hit 30% more area.', apply: m => { m.aoe *= 1.3; } },
  { id: 'toxic', name: 'Toxic Blades', icon: ['drop', 'poison'], max: 3, tag: 'Poison', desc: 'Every hit also poisons. Poison lasts 50% longer.', apply: m => { m.toxic++; m.durK *= 1.5; } },
  { id: 'inferno', name: 'Inferno', icon: ['flame', 'fire'], max: 3, tag: 'Fire', desc: 'Every hit also sets peas on fire. Burning does 40% more damage.', apply: m => { m.burn++; m.dotK *= 1.4; } },
  { id: 'reach', name: 'Long Reach', icon: ['reach', 'normal'], max: 3, tag: 'Range', desc: '+25% range: longer dashes, leaps, throws, waves and swings.', apply: m => { m.range *= 1.25; } },
  { id: 'shock', name: 'Shockwave', icon: ['burst', 'blast'], max: 2, tag: 'Effect', desc: 'Your hits make an explosion that blasts the peas around them.', apply: m => { m.shock++; } },
  { id: 'chain', name: 'Chain Lightning', icon: ['chain', 'shock'], max: 2, tag: 'Effect', desc: 'Your hits jump as lightning to 2 more peas (4 at level 2).', apply: m => { m.chain++; } },
  { id: 'echo', name: 'Echo', icon: ['echo', 'void'], max: 1, tag: 'Effect', desc: 'E, R and T play again as a ghost 0.65 s later, at half damage.', apply: m => { m.echo = 1; } },
  { id: 'frost', name: 'Frostbite', icon: ['snowflake', 'ice'], max: 1, tag: 'Ice', desc: 'Your hits chill peas: 40% slower for 2 seconds.', apply: m => { m.frost = 1; } },
  { id: 'vamp', name: 'Vampiric', icon: ['fang', 'bleed'], max: 3, tag: 'Heal', desc: 'Heal 3% of all the damage you deal.', apply: m => { m.vamp += 0.03; } },
  { id: 'battery', name: 'Ult Battery', icon: ['battery', 'holy'], max: 3, tag: 'Ultimate', desc: 'Your ultimate charges 35% faster.', apply: m => { m.ultK *= 1.35; } },
  { id: 'berserk', name: 'Berserker', icon: ['boots', 'fire'], max: 3, tag: 'Speed', desc: '+20% attack speed: faster swings and combos.', apply: m => { m.atk *= 1.2; } },
  { id: 'power', name: 'Ability Power', icon: ['nova', 'void'], max: 3, tag: 'Abilities', desc: '+30% damage for E, R and T. Their effects glow brighter.', apply: m => { m.abil *= 1.3; } },
  { id: 'mastery', name: 'Weapon Mastery', icon: ['cuts', 'bleed'], max: 3, tag: 'Weapon', desc: '+20% damage on normal attacks and +6% critical hit chance.', apply: m => { m.swing *= 1.2; m.crit += 0.06; } },
  { id: 'forge', name: 'Armor Forge', icon: ['shield', 'holy'], max: 2, tag: 'Armor', desc: 'The special effects of your armor (shard block, regrowth, frostbite, soul drain, ember touch, splash, overclock, curse, lightning and rend) get 50% stronger.', need: p => !!(p && p.mods && p.mods.armorFx), apply: m => { m.armorK *= 1.5; } },
  { id: 'skin', name: 'Thick Skin', icon: ['heart', 'holy'], max: 3, tag: 'Health', desc: '+50 max HP, and heal to full right now.', apply: (m, p) => { m.hp += 50; if (p) { p.maxHp += 50; p.hp = p.maxHp; } } }
];
export const UPG = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
export const level = (mods, id) => mods.picks.filter(p => p === id).length;

// three different cards you can still take
export function rollUpgrades(player, wave) {
  const R = rng(((Math.random() * 1e9) | 0) + wave), m = player.mods;
  const pool = UPGRADES.filter(u => level(m, u.id) < u.max && (!u.need || u.need(player)));
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice((R() * pool.length) | 0, 1)[0]);
  return out.map(u => ({ id: u.id, name: u.name, icon: u.icon, desc: u.desc, tag: u.tag, lv: level(m, u.id) + 1, max: u.max }));
}
export function applyUpgrade(player, card) { applyMods(player.mods, card.id, player); }
export function applyMods(m, id, p) { const u = UPG[id]; if (!u || level(m, id) >= u.max) return false; u.apply(m, p); m.picks.push(id); return true; }
