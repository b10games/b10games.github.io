// What stays on this computer: settings, looks, Glints and the level of the bean. Never anything that makes a run easier.
const KEY = 'knucklebeans';
export const DEFAULTS = { v: 1, name: '', xp: 0, glints: 150, look: {}, owned: [], known: [], taught: {}, settings: { quality: null, shake: 1, numbers: true, names: true, master: .8, music: .55, sfx: .8, mouse: 1, invert: false, tips: true }, stats: { runs: 0, wins: 0, quickWins: 0, kills: 0, bosses: 0, champions: 0, kings: 0, bestCombo: 0, bestDamage: 0, fastest: 0, played: 0, lifts: 0, weapons: {} } };
const num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
export const save = { data: null, load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; } if (!d || typeof d !== 'object') d = {}; const o = this.data = { ...structuredClone(DEFAULTS), ...d }; o.settings = { ...DEFAULTS.settings, ...(d.settings || {}) }; o.stats = { ...structuredClone(DEFAULTS.stats), ...(d.stats || {}) }; if (!o.stats.weapons || typeof o.stats.weapons !== 'object') o.stats.weapons = {};
  o.xp = Math.max(0, num(o.xp, 0)); o.glints = Math.max(0, num(o.glints, 0)); if (!Array.isArray(o.owned)) o.owned = []; if (!Array.isArray(o.known)) o.known = []; if (typeof o.look !== 'object' || !o.look) o.look = {}; if (typeof o.taught !== 'object' || !o.taught) o.taught = {}; return o;
}, write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* private window: this visit only */ } } };
/** level of the bean from all its experience: { level, xp: 0..1, have, need } */
export function beanLevel(x) { let l = 1; for (;;) { const need = 200 + 90 * (l - 1); if (x < need || l >= 99) return { level: l, xp: Math.min(1, x / need), have: Math.floor(x), need }; x -= need; l++; } }
