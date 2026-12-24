// the films of the last fight, picture by picture: node mini/king_films.js "meet:1,3,5,7,9.5,11,13,15.5;book:…" ; TAG, COLS, CW, DRAGON=1
const { openKing, sheet } = require('./kingpage');
const ALL = 'meet:1.2,3,4.6,7.6,9.6,11.6,13.4,16.2;book:0.8,2.4,4.6,6.8;friends:1,2.4,3.6,5.6,7.4,8.4,9.3,9.7,10.9,11.3,12.4,12.8,13.8,16,18,20.6;heart:0.8,1.6,3.4,5.4,7.2,9.4,11.2;knees:0.8,2.4,5,7.6,9.4,11.2';
(async () => {
  const R = await openKing({ flags: process.env.DRAGON ? { nimbus: 1 } : {} }), { p, errs, close } = R; console.log(JSON.stringify(R.info)); const cells = [];
  for (const q of (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : ALL).split(';')) {
    const [name, ts] = q.split(':'), times = ts.split(',').map(Number), t0 = Date.now();
    await p.evaluate(async (name) => {
      const M = await import('/games/time-tree/js/game/king_films.js'), B = A.boss, C = E.court; A.director = null; A.state = 'play';
      if (name === 'meet') { A.prog.end.king = 0; A.prog.end.friends = 0; A.prog.flags.kingMet = 0; B.sync(); A.put(C.x + 1, C.z + 16, Math.PI); A.step(10); if (!A.director) B.wake(); }
      else { A.fight(name === 'heart' ? 2 : name === 'knees' ? 3 : name === 'friends' ? 2 : 1, 9, name === 'heart' || name === 'knees' ? 1 : 0); A.step(name === 'knees' ? 100 : 20); if (name === 'friends') { B.go('over'); A.step(300); A.key('KeyH', true); A.step(2); A.key('KeyH', false); let n = 0; while (!A.director && n++ < 200) A.step(1); A.waited = n; } else M[name + 'Film'](B); }
    }, name);
    let t = 0; for (const T of times) { const s = await p.evaluate(([T]) => { let n = 0; while (A.director && A.director.t < T && n++ < 3000) A.step(1); return A.director ? A.director.t.toFixed(1) : 'film is over: ' + A.boss.state; }, [T]); cells.push({ t: name + ' ' + T + ' · ' + s, u: await R.page() }); }
    const end = await p.evaluate(() => { let n = 0; while (A.director && n++ < 3000) A.step(1); A.step(30); const B = A.boss; return { state: B.state, phase: B.phase, hp: B.hp, awake: B.awake, king: A.prog.end, waited: A.waited, bar: A.bossBar, P: A.player.pos.toArray().map(x => +x.toFixed(1)), mode: A.player.mode, lock: A.player.lock, said: A.said.splice(0) }; }); cells.push({ t: name + ' · afterwards ' + end.state, u: await R.page() }); console.log(name, Date.now() - t0 + ' ms', JSON.stringify(end));
  }
  await sheet(p, cells, 'kingf_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 3), +(process.env.CW || 600)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 4), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
