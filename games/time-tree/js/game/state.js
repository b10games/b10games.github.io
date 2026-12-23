// What the player has done and owns: Amber (money), the bags, the weapon and armour, which patches of
// Gloom are healed, quests, discovered places, the time of day, where the hero stands. Saved in this
// browser (localStorage) whenever something important happens, and every half minute.
const KEY = 'tt_save_v1';
export function newState() {
  return {
    v: 1, created: Date.now(), playTime: 0,
    era: 'forest', pos: null, yaw: 0, time: 9.5,
    hp: 100, maxHp: 100, level: 1, xp: 0,
    amber: 0, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', arms: {}, slots: ['sproutblade', null, null], armor: [], equip: { head: null, chest: null, legs: null, feet: null },
    healed: {}, cleared: {}, drops: {}, checkpoint: null, quests: {}, track: null, flags: {}, found: {}, talked: {}, opened: {},
    seen: '', pin: null
  };
}
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
export function loadState() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) return Object.assign(newState(), s); } catch (e) {}
  return null;
}
export function saveState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
export function wipeState() { try { localStorage.removeItem(KEY); localStorage.removeItem('tt_photo_v1'); } catch (e) {} }      // (and the picture of everybody: credits.js)
