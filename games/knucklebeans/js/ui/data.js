// Reads weapons and upgrades in one form for all screens; whatever is missing gets a sensible stand-in.
export const RARITY = { common: '#cfd6e6', rare: '#3fa7ff', epic: '#b45cff', legendary: '#ffb62e' };
export const PATHS = {       // light, dark, glow, icon
  SUN: ['#ffc83d', '#e8622c', '#fff0a0', 'sun'], ICE: ['#9fe4ff', '#3a78d8', '#e4fbff', 'ice'], WIND: ['#a6f2d2', '#2a9c92', '#eafff6', 'wind'], WOOD: ['#a9d85a', '#7a4a2c', '#e8ff9c', 'wood'], EARTH: ['#e0a45c', '#8a4a30', '#ffd98a', 'earth'], STORM: ['#8fb8ff', '#4a3fd0', '#dff0ff', 'storm'],
  SPIRIT: ['#bba8ff', '#5636b8', '#e9f7ff', 'spirit'], MOON: ['#dfe4ff', '#4152b4', '#fff6d0', 'moon'], FIRE: ['#ff9a3d', '#c62f2a', '#ffe27a', 'fire'], SEA: ['#5fd6da', '#1f58a6', '#d8fff8', 'sea'], ROCKET: ['#ff7a5c', '#8c2c5c', '#ffd27a', 'rocket'], DRILL: ['#ffca4a', '#5a6080', '#fff2b8', 'drill'],
};
const TITLE = { greatblade: 'Slab', axes: 'Nip & Tuck', hammer: 'Thumper', scythe: 'Long Harvest', chainball: 'Wrecker', mitts: 'Big Mitts' };
export const WEAPONS = Object.keys(TITLE);
export const parent = f => !f || f === 'base' ? null : f.length > 1 ? f[0] : 'base';
export const children = f => !f || f === 'base' ? ['a', 'b'] : f.length === 1 ? [f + '1', f + '2'] : [];
export const modelOf = (w, f) => !f || f === 'base' ? w : w + '_' + f;
/** everything about one form of a weapon */
export function form(ui, id, f = 'base') {
  if (!id) return { id: null, f: 'base', name: 'Fists', text: 'Where every legend starts.', lines: [['LMB', 'Jab, cross, hook, uppercut'], ['RMB', 'Haymaker']], c1: '#ff6b57', c2: '#8c2c3c', glow: '#ffd9a0', icon: 'fists', model: null };
  const w = ui.weapon(id) || {}, F = w.forms?.[f] || {}, up = w.forms?.[f?.[0]] || {}, path = F.path || (f.length > 1 ? up.path : '') || '', P = PATHS[path] || ['#c9d3e6', '#5a6484', '#ffffff', id];
  return { id, f, name: F.name || w.name || TITLE[id] || id, text: F.text || w.text || '', path, own: F.path || '', lines: F.lines || [], c1: P[0], c2: P[1], glow: P[2], emblem: P[3], icon: modelOf(id, f), kind: w.kind || '', stats: w.stats || {}, model: { file: 'w_' + id, obj: F.model || modelOf(id, f) } };
}
/** one upgrade at one step, over = fields that replace those of app.upgrades */
export function upgrade(ui, over) {
  const o = typeof over === 'string' ? { id: over } : over || {}, u = { ...(ui.app.upgrades?.[o.id] || {}), ...o }, step = u.step || 1, t = u.text; let text = '';
  try { text = typeof t === 'function' ? t(step) : Array.isArray(t) ? t[Math.min(step, t.length) - 1] : t || ''; } catch (e) { text = ''; }
  return { id: u.id, name: u.name || u.id || 'Upgrade', rarity: RARITY[u.rarity] ? u.rarity : 'common', col: RARITY[u.rarity] || RARITY.common, text, tags: u.tags || [], step, max: u.max || (Array.isArray(t) ? t.length : 3), icon: u.icon || u.id };
}
const LANDS = { DAWNFIELD: ['#fff3dc', '#ff8d85'], 'AMBER GORGE': ['#f8dca6', '#e0702f'], GLASSPEAK: ['#eaf3ff', '#c36bff'], 'THE UNFINISHED THRONE': ['#f6efe2', '#f5b83d'] };
export const land = n => LANDS[String(n || '').toUpperCase()] || ['#f6efe2', '#ffc83d'];
/** a long title in two lines */
export const lines = t => { t = String(t || ''); if (t.length <= 14 || !t.includes(' ')) return [t]; const w = t.split(' '); let best = 1, d = 99; for (let i = 1; i < w.length; i++) { const k = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (k < d) { d = k; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; };
