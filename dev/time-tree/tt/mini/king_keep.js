// the last part from beginning to end: the paper Keepers are woken with a real weapon, he is open, twice over, and then his knees
const { openKing, sheet } = require('./kingpage');
(async () => {
  const R = await openKing({}), { p, errs, close } = R, cells = [], snap = async (t) => cells.push({ t, u: await R.page() }), out = [];
  await p.evaluate(() => {
    A.give('sproutblade', 5, []); A.prog.flags.kingKeptTip = 0; A.fight(3, 9, 1); A.player.maxHp = A.player.hp = 280; A.step(130); const B = A.boss, P = A.player; B.hands.still(); B.hands.start = () => {};
    // walk up to a Keeper and strike until it wakes
    A.wakeOne = () => { const q = B.keepers.L.find(q => !q.free); if (!q) return 'none'; let n = 0, hits = 0; const g = q.n; B.cool = 99; while (!q.free && n++ < 900) { const dx = q.pos.x - P.pos.x, dz = q.pos.z - P.pos.z, d = Math.hypot(dx, dz); A.cam.yaw = Math.atan2(dx, dz) + Math.PI; P.hp = P.maxHp; if (d > 1.7) A.key('KeyW', true); else { A.key('KeyW', false); if (n % 14 === 0) A.click(0); } A.step(1); if (B.state !== 'hover' && B.state !== 'tired') { B.clearAttack(); B.go('hover'); B.cool = 99; } } A.key('KeyW', false); return q.d.name + ' after ' + (n / 60).toFixed(1) + ' s, ' + q.n + ' blows'; };
  });
  await snap('they stand round him'); out.push(await p.evaluate(() => { const B = A.boss, h = B.hp; const r = B.hit(100, null, {}); return 'a blow on him now: ' + r + ' hp ' + (B.hp - h); }));
  for (let i = 0; i < 3; i++) { out.push(await p.evaluate(() => A.wakeOne())); await p.evaluate(() => A.step(40)); await snap(`one awake (${i + 1})`); if (i === 0) { await p.evaluate(() => A.step(70)); await snap('…and what it says'); } }
  await p.evaluate(() => A.step(70)); out.push(await p.evaluate(() => A.boss.state + ' round ' + A.boss.keepers.round)); await snap('open');
  out.push(await p.evaluate(() => { const B = A.boss; B.hit(5000, null, {}); A.step(40); return 'after a huge blow: ' + B.state + ' hp ' + B.hp + ' round ' + B.keepers.round + ' floor ' + B.floorHp; })); await p.evaluate(() => A.step(90)); await snap('the next three');
  for (let i = 0; i < 3; i++) out.push(await p.evaluate(() => { const r = A.wakeOne(); A.step(60); return r; })); await p.evaluate(() => A.step(60)); await snap('open again'); out.push(await p.evaluate(() => { const B = A.boss; B.hit(9000, null, {}); A.step(10); return B.state + ' hp ' + B.hp + ' film ' + !!A.director; })); await p.evaluate(() => { let n = 0; while (A.director && A.director.t < 5 && n++ < 999) A.step(1); }); await snap('his knees'); 
  out.push(await p.evaluate(() => { let n = 0; while (A.director && n++ < 3000) A.step(1); A.step(30); const B = A.boss, P = A.player; const a = [B.state, 'awake ' + B.awake, 'flag ' + A.prog.flags.kingDown, 'talker ' + !!B.talker, 'd ' + Math.hypot(P.pos.x - B.pos.x, P.pos.z - B.pos.z).toFixed(1)]; A.boss.sync(); a.push('after sync: ' + B.state); return a.join(' | '); }));
  console.log(out.join('\n')); await sheet(p, cells, 'king_keep.png', 4, 480); console.log('errors', errs.length, errs.slice(0, 4), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
