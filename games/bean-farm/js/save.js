// Saving: everything lives in one small JSON in localStorage (so B10GAMES accounts can sync it).
// Autosave every 20 s, when you sleep, and when the page closes. Offline growth on return.
export const SAVE_KEY = 'beanfarm.save.v1';

export function newState() {
  return {
    v: 1, farmName: 'Bean Farm', coins: 120, xp: 0, level: 1, day: 1, time: 6.5 * 60,
    inv: { carrot_seed: 6, lettuce_seed: 3 }, shed: {}, slots: 24, tools: { hoe: 1, can: 1, seeds: 1, basket: 1, fert: 1 }, water: 8, tool: 0, seed: 'carrot', sel: 'carrot_seed',
    fieldLvl: 0, plots: {}, builds: [], creatures: [], drops: [], fedDay: 0, compost: {}, pick: 'wood', picks: { wood: 1 },
    quests: { active: {}, done: {}, tracked: 'm1' }, met: {}, visited: { farm: 1 }, reqs: [], reqDay: 0,
    npcs: {}, mail: [{ id: 'welcome', from: 'Old Pinto', title: 'Welcome to Bean Farm!', text: 'Howdy, sprout! This old farm is yours now. Grab your hoe, plant some seeds, and come say hello by the seed crate. - Pinto', gift: { carrot_seed: 4 }, read: false }],
    unlocked: { farm: true }, flags: {}, forage: {}, forageDay: 0,
    look: { variety: 'kidney', hat: 'none', glasses: 'none', scarf: 'none', boots: 'none', backpack: 'none', gloves: 'none' },
    owned: { hat: { none: 1, straw: 1 }, glasses: { none: 1 }, scarf: { none: 1 }, boots: { none: 1 }, backpack: { none: 1 }, gloves: { none: 1 }, variety: {} },
    stats: { harvested: 0, sold: 0, earned: 0, planted: 0, watered: 0, tilled: 0, events: 0, rare: 0 },
    weather: { today: 'sun', tomorrow: 'sun' }, rainbowDay: 0,
    settings: { master: 0.8, music: 0.55, sfx: 0.8, quality: null, smart: true, tips: true },
    savedAt: Date.now(), px: null, pz: null
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw), base = newState();
    // fill in anything a newer version added
    for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
    for (const k of Object.keys(base.owned)) if (!s.owned[k]) s.owned[k] = base.owned[k];
    for (const k of Object.keys(base.stats)) if (s.stats[k] === undefined) s.stats[k] = 0;
    for (const k of Object.keys(base.settings)) if (s.settings[k] === undefined) s.settings[k] = base.settings[k];
    return s;
  } catch (e) { console.warn('save broken', e); return null; }
}
export function save(S) {
  try { S.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
}
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
