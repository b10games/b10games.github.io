// the films of the ending, picture by picture: node mini/ending.js "ribbon:1,3;small:0;page:2;goodbye:3;sunset:9" ; TAG, COLS, CW, BIRD=1, STEP=dt factor
const { openKing, sheet } = require('./kingpage');
(async () => {
  const R = await openKing({ flags: { kingDown: 1, kingMet: 1 }, w: +(process.env.W || 1000), h: +(process.env.H || 563) }), { p, errs, close } = R; console.log(JSON.stringify(R.info)); const cells = [];
  await p.evaluate(() => { A.log2 = []; const emit = A.bus.emit.bind(A.bus); A.bus.emit = (n, e) => { if (A.film) A.log2.push([A.director ? +A.director.t.toFixed(1) : -1, n]); return emit(n, e); }; });
  for (const q of process.argv[2].split(';')) {
    const [name, ts = '0'] = q.split(':'), times = ts.split(',').map(Number), t0 = Date.now();
    const made = await p.evaluate(([name, bird]) => {
      const B = A.boss, C = E.court, S = A.prog.end; A.director = null; A.state = 'play'; delete S.done; delete S.small; if (bird) S.bird = 1; if (name !== 'ribbon' && name !== 'knees') S.small = 1; A.sky.hold = 18; A.sky.apply(); B.sync(); A.player.rig.root.visible = true; A.put(C.x + 0.7, C.z + 7.2 + 4.4, Math.PI); A.step(20); const t = performance.now();
      if (name === 'ribbon') B.end.ribbonFilm(); else if (name === 'page') B.end.pageFilm(); else if (name === 'goodbye') B.end.goodbyeFilm(); else if (name === 'sunset') B.end.sunsetFilm(); A.film = A.director; return Math.round(performance.now() - t);
    }, [name, !!process.env.BIRD]);
    for (const T of times) { const s = await p.evaluate(([T]) => { let n = 0; const f = A.film; if (!f) { A.step(Math.max(1, Math.round(T * 60))); return A.boss.state; } while (A.director === f && f.t < T && n++ < 9000) A.step(1); return A.director === f ? f.t.toFixed(1) : 'over: ' + A.boss.state; }, [T]); cells.push({ t: name + ' ' + T + ' · ' + s, u: await R.page() }); }
    console.log(name, 'start', made + ' ms', Date.now() - t0 + ' ms', await p.evaluate(() => JSON.stringify({ len: A.film && +A.film.total.toFixed(1), st: A.boss.state, saves: A.saves, log: A.log2.splice(0).filter(q => !['blip', 'step'].includes(q[1])).map(q => q.join(' ')).join(', ').slice(0, 900) })));
  }
  await sheet(p, cells, 'ending_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 3), +(process.env.CW || 640)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 4), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
