// every weapon once: the combo, the charged move, the air spin, the plunge and the special at level 1 and 3; what it
// did, and whether anything went wrong (numbers only, no pictures)
const { openArena } = require('./arena');
(async () => {
  const { p, errs, close } = await openArena({ w: 320, h: 200, q: 'low' }); const only = (process.argv[2] || '').split(',').filter(Boolean);
  const ids = only.length ? only : await p.evaluate(() => A.ARM_IDS); let bad = 0;
  for (const id of ids) {
    const r = await p.evaluate((id) => {
      const out = { id }, C = A.combat, P = A.player; const nan = () => { const v = [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.wield.tip.x, P.wield.tip.y, ...C.enemies.flatMap(e => [e.pos.x, e.pos.y, e.pos.z, e.hp])]; return v.some(x => !Number.isFinite(x)); };
      const until = (max = 600) => { let n = 0; while (C.act && n++ < max) { A.step(1); if (nan()) { out.nan = (out.nan || 0) + 1; return n; } } return n; };
      let D = []; const dummies = () => { D = []; D.push(A.spawn('brute', 0, 2.6, { hp: 9000, still: 1 }), A.spawn('gloomling', 1.3, 3, { hp: 9000, still: 1 }), A.spawn('gloomling', -1.4, 3.2, { hp: 9000, still: 1 })); };
      const part = (name, f) => { A.reset(); A.give(id, name === 'q3' ? 3 : 1); dummies(); A.step(2); const e0 = A.errs.length; let n = 0; try { n = f(); } catch (e) { A.errs.push(name + ' ' + e.stack.slice(0, 500)); } A.step(30); out[name] = D.map(e => Math.round(9000 - e.hp)).join('+') + ' in ' + (n / 60).toFixed(2) + 's' + (A.errs.length > e0 ? ' ERR ' + A.errs[e0].slice(0, 400) : ''); };
      part('combo', () => { let n = 0; A.click(); A.step(1); while (n < 900 && (C.act || C.comboT > 0)) { if (C.act && C.act.M && C.act.ci < C.style.combo.length - 1 && C.act.u > 0.5) A.click(); A.step(1); n++; } return n; });
      part('heavy', () => { A.hold(2, true); A.step(80); A.hold(2, false); return 80 + until(); });
      part('air', () => { A.key('Space', true); A.step(12); A.key('Space', false); A.click(); A.step(1); const n = until(); A.step(40); return n; });
      part('plunge', () => { P.pos.y = 9; P.ground = false; P.mode = 'air'; P.pos.z = 1.5; A.step(3); A.click(); A.step(1); return until(); });
      part('q1', () => { A.key('KeyQ', true); A.step(1); A.key('KeyQ', false); const n = until(); A.step(420); return n; });
      part('q3', () => { A.key('KeyQ', true); A.step(1); A.key('KeyQ', false); const n = until(); A.step(420); return n; });
      out.stuck = !!C.act; out.left = [C.sfx.list ? C.sfx.list.length : -1, C.roots.length, C.rootQ.length, C.nums.length];
      return out;
    }, id).catch(e => ({ id, crash: e.message.slice(0, 600) }));
    if (r.crash || r.nan || r.stuck || JSON.stringify(r).includes('ERR')) bad++;
    console.log(JSON.stringify(r));
  }
  const E = await p.evaluate(() => A.errs.slice(0, 12)).catch(() => []); console.log('bad', bad, 'errors', errs.length, [...new Set(errs)].slice(0, 6), [...new Set(E)].slice(0, 6)); await close();
})();
