// pictures of a weapon in use: node arms_sheet.js <id> [combo|heavy|q1|q3|plunge|air] ... -> out/sheet_<id>.png
const { openArena, sheet } = require('./arena');
(async () => {
  const ids = process.argv[2].split(','), parts = process.argv.slice(3).length ? process.argv.slice(3) : ['combo', 'heavy', 'q1', 'q3'], W = +(process.env.CW || 330), H = Math.round(W * 2 / 3), cols = +(process.env.COLS || 6);
  const { p, errs, close } = await openArena({ w: +(process.env.VW || 660), h: Math.round((process.env.VW || 660) * 2 / 3), q: process.env.Q || 'high', post: process.env.POST ? 1 : 0, shadows: 1, night: process.env.NIGHT ? 1 : 0 });
  for (const id of ids) {
    const cells = await p.evaluate(([id, parts, W, H, every, side]) => {
      const cells = [], C = A.combat, P = A.player, snap = (t) => cells.push({ t, u: A.shot(W, H, side) });
      for (const part of parts) {
        A.reset(); A.give(id, part === 'q3' ? 3 : part.endsWith('5') ? 5 : 1); A.spawn('gloomling', 0.4, 3.0, { hp: 900, still: 1 }); A.spawn('thornback', -1.8, 4.6, { hp: 900, still: 1 }); A.spawn('gloomling', 2.2, 5.0, { hp: 900, still: 1 }); if (part[0] === 'q') { A.spawn('gloomling', -0.8, 8, { hp: 900, still: 1 }); A.spawn('murkwisp', 3, 9, { hp: 900, still: 1 }); }
        P.combatT = 5; A.step(50); let n = 0, k = 0; const name = part.slice(0, 5), ev = () => A.log.splice(0).filter(x => /swing|special|freeze|shatter|zap|bloom/.test(x)).slice(0, 1).join('');
        const go = (total, ev2 = every) => { for (let i = 0; i < total; i++) { A.step(1); n++; if (n % ev2 === 0) snap(part + ' ' + (n / 60).toFixed(2) + ' ' + ev()); if (name === 'combo' && C.act && C.act.M && C.act.ci < C.style.combo.length - 1 && C.act.u > 0.5) A.click(); if (!C.act && name !== 'combo' && part[0] !== 'q' && n > 20) break; if (name === 'combo' && !C.act && C.comboT <= 0 && n > 10) break; } };
        if (name === 'combo') { A.click(); go(200, 5); }
        else if (name === 'heavy') { A.hold(2, true); go(66, 11); A.hold(2, false); go(120, 5); }
        else if (name === 'plung') { P.pos.y = 9; P.ground = false; P.mode = 'air'; P.pos.z = 1.5; A.step(3); A.click(); go(80, 6); }
        else if (name === 'air') { A.key('Space', true); A.step(12); A.key('Space', false); A.click(); go(40, 5); }
        else { A.key('KeyQ', true); A.step(1); A.key('KeyQ', false); go(+(({ secondhand: 420, hush: 300, mossmother: 240, galecaller: 240, oldtoll: 210, firstray: 150, bassline: 150 })[id] || 110), ({ secondhand: 24, hush: 24, mossmother: 18, galecaller: 16, oldtoll: 14, firstray: 10, bassline: 9 })[id] || 7); }
      }
      return cells;
    }, [id, parts, W, H, 5, +(process.env.SIDE || 0)]);
    await sheet(p, cells, 'sheet_' + id + (process.env.TAG || '') + '.png', cols, W); console.log(id, cells.length, 'pictures');
  }
  const E = await p.evaluate(() => A.errs.slice(0, 5)); console.log('errors', errs.slice(0, 4), E); await close();
})();
