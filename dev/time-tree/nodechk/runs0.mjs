// facts for the routes of the dragon runs: islands' depth, falls, pillars
const T = await import(process.argv[2] + '/games/time-tree/js/world/sky_terrain.js');
for (const id of ['cascade','cascade2','cascade3','temple','storm','heart','windstep','harpstorm','harpdawn','aerie']) { const I = T.BYID ? T.BYID[id] : T.ISLANDS.find(i => i.id === id); console.log(id, 'at', I.x, I.z, 'r', I.r, 'rmax', I.rmax && +I.rmax.toFixed(0), 'y', I.y, 'D', I.D && +I.D.toFixed(0), 'mid top', +T.height(I.x, I.z).toFixed(0), 'bottom', [0, .3, .6, .9].map(u => +T.bottomOf(I, u).toFixed(0)).join(',')); }
for (const s of T.STREAMS) console.log('stream', s.id, 'fall', JSON.stringify(s.fall && Object.fromEntries(Object.entries(s.fall).map(([k, v]) => [k, +(+v).toFixed(1)]))), 'w', s.w);
console.log('flats', JSON.stringify(T.FLATS)); console.log('updrafts', JSON.stringify(T.UPDRAFTS));
