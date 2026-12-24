// the lie of the land on Stormcrown: heights on a grid round its middle (args: root, isle)
const R = process.argv[2] + '/games/time-tree/js/', T = await import(R + 'world/sky_terrain.js'), S = await import(R + 'world/rest_spots.js'), id = process.argv[3] || 'storm', I = T.ISLANDS.find(i => i.id === id); console.log(id, JSON.stringify(I).slice(0, 400));
const step = +(process.argv[4] || 20), N = Math.ceil(I.r * 1.15 / step); let head = '      '; for (let i = -N; i <= N; i++) head += String(Math.round(I.x + i * step)).padStart(6); console.log(head);
for (let j = -N; j <= N; j++) { let l = String(Math.round(I.z + j * step)).padStart(6); for (let i = -N; i <= N; i++) { const h = T.height(I.x + i * step, I.z + j * step); l += (h < -50 ? '.' : h.toFixed(0)).padStart(6); } console.log(l); }
