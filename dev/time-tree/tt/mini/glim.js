// Old Glimmer on the light page: node mini/glim.js "<cams as in lake.js>" (env BELL=radius, NAME, COLS, CW, Q)
process.env.STEP = process.env.STEP || '800,630,330';
process.env.MORE = `const M = await import('/games/time-tree/js/world/old_glimmer.js'); const cols = A.era.cols; const t0 = performance.now(); A.lk = M.buildOldGlimmer(A.scene, cols); M.growLake(A.lk); A.lkms = performance.now() - t0; A.LG = M.LG; M.BELL.uBell.value.z = ${+(process.env.BELL || 0)}; A.era.pockets.push({ x: M.LG.CHAPEL.x, z: M.LG.CHAPEL.z, y: M.LG.CHAPEL.cy, r: M.LG.CHAPEL.r }); ` + (process.env.MORE || '');
require('./lake.js');
