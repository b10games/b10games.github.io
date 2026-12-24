// kinds of creatures whose camps all fall silent for good once the land is healed
import { pathToFileURL } from 'node:url';
const R = process.argv[2] + '/games/time-tree/js/', im = f => import(pathToFileURL(R + f).href);
const sky = await im('world/sky_camps.js'), out = {}; const add = (era, c) => { for (const [k] of c.list) { const o = ((out[era] = out[era] || {})[k] = out[era][k] || { zones: [], free: [] }); (c.zone ? o.zones : o.free).push(c.id); } };
for (const c of Object.values(sky).find(Array.isArray) || []) add('sky', c);
try { const f = await im('game/camps.js'); for (const c of Object.values(f).find(Array.isArray) || []) add('forest', c); } catch (e) { console.log('forest', e.message.slice(0, 80)); }
for (const e in out) for (const k in out[e]) console.log(e, k, out[e][k].free.length ? 'free: ' + out[e][k].free.join(' ') : 'NONE LEFT once healed: ' + out[e][k].zones.join(' '));
