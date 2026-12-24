// her two films, picture by picture: node mini/roc_film.js wake|beaten [every s]
const { openRoc, sheet } = require('./rocpage');
(async () => {
  const which = process.argv[2] || 'wake', every = +(process.argv[3] || 0.75), R = await openRoc({ night: !!process.env.NIGHT }), { p, errs, close } = R, cells = [];
  await p.evaluate((which) => {
    const B = A.boss, P = A.player; if (which === 'wake') { A.prog.flags = { bramble: 1 }; B.sync(); B.fights = 0; const [x, z] = A.at(-6, 4); A.put(x, z, Math.atan2(B.pos.x - x, B.pos.z - z)); A.step(1); }
    else { A.prog.flags = { bramble: 1, rocMet: 1 }; A.fight(3, 9); A.step(30); B.hp = 5; B.go('spent'); B.T = 4; A.step(50); B.hit(50, null, {}); }
  }, which);
  let t = 0; for (let i = 0; i < 40; i++) { const s = await p.evaluate((n) => { let k = 0; while (k < n) { A.step(1); k++; } return [A.boss.state, A.boss.film || '', A.director ? A.director.t.toFixed(1) : 'end', !!A.director]; }, Math.round(every * 60)); cells.push({ t: s[2] + ' ' + s[0] + ' ' + s[1], u: await R.shot(800, 464) }); if (!s[3]) break; }
  console.log(JSON.stringify(await p.evaluate(() => ({ said: A.said, state: A.boss.state, log: A.log.filter(x => /roc|boss|purify/i.test(x)) }))));
  await sheet(p, cells, 'roc_film_' + which + '.png', 4, 440); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 3)); await close();
})();
