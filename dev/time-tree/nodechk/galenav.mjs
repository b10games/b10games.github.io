// can Una walk between her places without passing through a wall?
const root = process.argv[2], J = `file://${root}/games/time-tree/js/`; const T = await import(J + 'world/sky_terrain.js'), { Colliders } = await import(J + 'world/colliders.js'), G = await import(J + 'world/galewatch.js');
console.log(JSON.stringify(G.GALE)); void Colliders; void T;
