// Lake Glimmer's bed on a light page: the real ground, water, sky and what lies down there, without the forest.
// node mini/lake.js "x,y,z,lx,ly,lz[,hour[,seconds]];…" (y: metres above the bed there when it starts with b, e.g. b3)
// env: NAME (sheet), COLS, CW, Q (quality), STEP=x0,z0,size of the ground piece, BUG=1 Burdock and Sprig at the point looked at
const { sheet } = require('./arena'), { openLake } = require('./lakeworld');
(async () => {
  const V = (process.argv[2] || '866,b3,690,890,b4,640').split(';').map(s => s.split(',')), [cx, cz, S] = (process.env.STEP || '880,620,760').split(',').map(Number), t0 = Date.now();
  const { p, errs, close } = await openLake({ w: +(process.env.W || 960), h: +(process.env.H || 540), q: process.env.Q || 'high', step: [cx, cz, S] });
  if (process.env.MORE) await p.evaluate(`(async () => { ${process.env.MORE} })()`);
  console.log('ready', Date.now() - t0, 'ms'); const cells = [];
  for (const v of V) { const u = await p.evaluate(([v, n]) => { const T = A.TT, y = (s, x, z) => s[0] === 'b' ? T.height(x, z) + +s.slice(1) : s[0] === 's' ? T.LAKE_Y + +s.slice(1) : +s, x = +v[0], z = +v[2], lx = +v[3], lz = +v[5]; A.sky.time = +(v[6] || 11); A.camera.position.set(x, y(v[1], x, z), z); A.camera.lookAt(lx, y(v[4], lx, lz), lz); A.camera.updateMatrixWorld(); A.go(Math.round((+(v[7] || 3)) * 30)); if (A.every) A.every(n); A.render(); return A.renderer.domElement.toDataURL('image/jpeg', 0.9); }, [v, cells.length]); cells.push({ t: v.join(','), u }); }
  await sheet(p, cells, (process.env.NAME || 'lake') + '.png', +(process.env.COLS || 2), +(process.env.CW || 720)); console.log('done', Date.now() - t0, 'ms, errors', errs.length, errs.slice(0, 3).join('\n').slice(0, 1500)); await close();
})();
