// All maps, in the order in which they can be chosen. A map that is not ready is not in this list: tools open it with --map <id> (KB_DEV).
import { MOODS } from '../core/palette.js';
import climb from './climb.js';

export const MAPS = [climb];
for (const id of globalThis.KB_DEV || []) if (!MAPS.some(m => m.id === id)) MAPS.push((await import(`./${id}.js`)).default);
for (const m of MAPS) Object.assign(MOODS, m.moods);
export const mapOf = id => MAPS.find(m => m.id === id) || MAPS[0];
/** every enemy that can appear on a map, the ones of the first region first */
export const foesOf = m => [...new Set([...m.menu, m.beside, m.swarm, m.champ].flatMap((l, i) => i < m.menu.length ? l.map(e => e[0]) : l.flat()).concat(m.foes || [], m.small))];
