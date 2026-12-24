// Her own feather ends a part of the fight (or the whole fight) while others are still in the air: node mini/roc_ownend.js
const { openRoc } = require('./rocpage');
(async () => {
  const { p, errs, close } = await openRoc({}); 
  const r = await p.evaluate(() => { const out = []; for (const [ph, left] of [[1, 'phase'], [2, 'phase'], [3, 'end']]) { const P = A.player, B = A.boss; A.prog.flags = { bramble: 1, rocMet: 1, rocSpearTip: 1 }; A.give('sproutblade', 2, []); P.maxHp = P.hp = 400; A.fight(ph, 10); B.cool = 99;
      for (let i = 0; i < 7; i++) B.throwSpear(i, P, {}); for (let i = 0; i < 80; i++) { P.hp = 400; A.step(1); } for (let i = 0; i < 4; i++) B.throwSpear(i, P, {}); A.step(2);
      const S = B.spears.find(s => s.state === 'stuck'); if (!S) { out.push([ph, 'no feather stands']); continue; } B.struck(S); if (left === 'end') B.hp = 5; else B.hp = Math.min(B.hp, (B.K.hp || 4400) * (ph === 1 ? 0.67 : 0.34)); const hp0 = B.hp; let e = '', n = 0;
      try { for (; n < 160; n++) { P.hp = 400; A.step(1); } } catch (x) { e = String(x.message || x) + ' ' + String(x.stack || '').split('\n')[1]; } out.push([ph, 'phase now ' + B.phase, B.state, 'hp ' + Math.round(hp0) + ' -> ' + Math.round(B.hp), 'feathers ' + B.spears.length, e || 'fine']); if (A.director) for (let i = 0; i < 1500 && A.director; i++) A.step(1); } return out; });
  for (const q of r) console.log(q.join(' | ')); console.log('errors', errs.length, errs.slice(0, 2).join(' ').slice(0, 400)); await close();
})();
