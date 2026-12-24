// every attack, picture by picture, from the real camera: node mini/king_moves.js "stay:.5,1.2,1.7;nibs:.5,.9" [phase] [distance]
const { openKing, sheet } = require('./kingpage');
const ALL = { 1: 'stay:0.7,1.4,1.9;nibs:0.5,0.95,1.2;pages:0.8,1.5,2.2;swipe:0.5,0.72,0.95;whirl:0.45,0.8,1.2;write:1.0,3.5,5.2', 2: 'recall:0.8,1.6,2.3;slip:0.35,0.95,1.3;stay:1.2,1.9,2.4;nibs:0.8,1.0,1.6;over:1.0,3.0,4.6', 3: 'star:0.6,1.0,1.7;rain:1.0,1.8,2.4;pull:1.2,2.6,3.1;pages:0.9,1.6,2.4;gather:0.8,1.6;open:0.8,3' };
const DIST = { whirl: 3.6, swipe: 7, write: 5, over: 7, open: 5 };
(async () => {
  const phase = +(process.argv[3] || 1), dist = +(process.argv[4] || 0), R = await openKing({ flags: { nimbus: 1 } }), { p, errs, close } = R; console.log(JSON.stringify(R.info)); const cells = [];
  for (const q of (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : ALL[phase]).split(';')) {
    const [mv0, ts] = q.split(':'), [mv, arg] = mv0.split('/'), times = ts.split(',').map(Number), t0 = Date.now();
    await p.evaluate(([mv, arg, ph, d]) => { A.fight(ph, d); A.step(ph === 3 ? 110 : 30); const B = A.boss, P = A.player; P.hp = P.maxHp; if (mv === 'call') { const F = B.friends_; A.prog.end.friends = 1; F.bring(); F.cd = 0; F.i = F.order.indexOf(arg); P.hp = 40; if (arg === 'bird') { B.start('nibs'); A.step(20); for (let i = 0; i < 3; i++) A.spawn('inkling', B.C.x - 5 + i * 5, B.C.z + 1, {}); } if (arg === 'machine') { B.start('pages'); A.step(30); } F.call(); return; } if (arg) B.echoN = +arg; B.aim = 0; B.start(mv); }, [mv, arg, phase, dist || DIST[mv] || 9]); let t = 0;
    for (const T of times) { const n = Math.round((T - t) * 60); t = T; const s = await p.evaluate((n) => { A.step(n); const B = A.boss, P = A.player; return B.state + ' hp ' + Math.round(P.hp); }, n); cells.push({ t: mv0 + ' ' + T + ' · ' + s, u: process.env.PAGE ? await R.page() : await R.shot(900, 522) }); } console.log(mv0, Date.now() - t0 + ' ms');
  }
  await sheet(p, cells, 'kingm_' + (process.env.TAG || phase) + '.png', +(process.env.COLS || 3), +(process.env.CW || 600)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 4), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
