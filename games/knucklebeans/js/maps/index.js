// All maps, in the order in which they can be chosen. A map that is not ready is not in this list: tools open it with --map <id> (KB_DEV).
import { MOODS } from '../core/palette.js';
import climb from './climb.js';
import tangle from './tangle.js';

export const MAPS = [climb, tangle];
for (const id of globalThis.KB_DEV || []) if (!MAPS.some(m => m.id === id)) MAPS.push((await import(`./${id}.js`)).default);
for (const m of MAPS) Object.assign(MOODS, m.moods);
/** maps that are still being made: the chooser shows them, but they cannot be played yet */
export const SOON = [{ id: 'tangle', name: 'TANGLEWILD', colors: ['#5ff0b4', '#1f6b5c', '#2a1a4a'] }, { id: 'court', name: 'THE DROWNED COURT', colors: ['#6ff2e6', '#1a6f9c', '#0b1440'] }, { id: 'ember', name: 'EMBERWORKS', colors: ['#ffb347', '#d8431f', '#241a2c'] }, { id: 'neon', name: 'NEON HEIGHTS', colors: ['#ff4fd8', '#25d8ff', '#170b3a'] }].filter(s => !MAPS.some(m => m.id === s.id));
export const mapOf = id => MAPS.find(m => m.id === id) || MAPS[0];
/** every enemy that can appear on a map, the ones of the first region first */
export const foesOf = m => [...new Set([...m.menu, m.beside, m.swarm, m.champ].flatMap((l, i) => i < m.menu.length ? l.map(e => e[0]) : l.flat()).concat(m.foes || [], m.small))];
