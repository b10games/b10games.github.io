// every attack, picture by picture, from the real camera: node mini/roc_moves.js "peck:.3,.6,.9;slap:.4,.75" [phase]
const { openRoc, sheet } = require('./rocpage');
const ALL = 'stalk:0.6,1.3;peck:0.45,0.78,1.4;slap:0.45,0.8,0.98;gust:0.5,1.05,1.5;feathers:0.7,1.5,2.6;dive:0.9,2.6,3.6,4.2';
const DIST = { peck: 9, slap: 7, gust: 13, feathers: 13, dive: 12, sweep: 12, weep: 12, eye: 12, stalk: 11 };
(async () => {
  const R = await openRoc({ night: !!process.env.NIGHT }), { p, errs, close } = R; console.log(JSON.stringify(R.info)); const cells = [], phase = +(process.argv[3] || 1);
  for (const q of (process.argv[2] || ALL).split(';')) { const [mv, ts] = q.split(':'), times = ts.split(',').map(Number); await p.evaluate(([mv, ph, d, stay]) => { A.fight(ph, d); A.track = null; if (stay) A.player.g.god = false; A.step(20); if (mv === 'stalk') { A.boss.hopT = 0.2; A.boss.cool = 9; } else if (['stagger', 'cry', 'spent', 'stuck'].includes(mv)) { A.boss.go(mv); A.boss.T = 4; } else A.boss.start(mv); }, [mv, phase, DIST[mv] || 11, true]); let t = 0;
    for (const T of times) { const n = Math.round((T - t) * 60); t = T; const s = await p.evaluate((n) => { A.step(n); const B = A.boss, P = A.player; return B.state + ' alt ' + B.alt.toFixed(1) + ' hp ' + Math.round(P.hp); }, n); cells.push({ t: mv + ' ' + T + ' · ' + s, u: await R.shot(800, 464) }); } }
  await sheet(p, cells, 'roc_moves' + (process.env.TAG || '') + '.png', +(process.env.COLS || 3), +(process.env.CW || 560)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 3)); await close();
})();
