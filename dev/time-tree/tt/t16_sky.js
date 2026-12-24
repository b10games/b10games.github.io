// The Sky Isles' gameplay: arriving with a save in the sky, the people of Aerie and the temple walking about,
// Elder Wren and Lio (the first Aria Crystal), the camp at the Dawn Harp (the Gloom crystals crack), setting
// the crystal (the harp's film), the choked updraft clearing, the temple, Orin and Vela, the map's harp
// markers, travelling between singing harps, and a save in the middle.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 600, era: 'sky', pos: null, yaw: 0, time: 10,
  hp: 140, maxHp: 140, level: 1, xp: 0, amber: 50, items: { dew: 3, honeybread: 1 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null
};
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t16')) { sessionStorage.setItem('t16', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'sky_' + name + '.png' }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const st = () => p.evaluate(() => { const a = __app; return { state: a.state, era: a.era.id, q: Object.fromEntries(Object.entries(a.prog.quests).filter(([k, v]) => !v.done).map(([k, v]) => [k, a.quests.stepId(k)])), done: Object.keys(a.prog.quests).filter(k => a.prog.quests[k].done).join(','), amber: a.prog.amber, items: JSON.stringify(a.prog.items), harps: JSON.stringify(a.prog.harps), track: document.getElementById('hTrackS').textContent, maxHp: a.player.maxHp }; });
  const goTalk = async (id) => {
    await p.evaluate(id => { const v = __app.town.find(id), P = __app.player; const a = v.yaw; const x = v.pos.x + Math.sin(a) * 1.8, z = v.pos.z + Math.cos(a) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, id);
    await settle(2);
    const pr = await p.evaluate(() => document.getElementById('hPrompt').textContent);
    await key('KeyE'); await ticks(p, 30);
    return pr;
  };
  const through = async (picks = [], shotAt = -1, name = '') => {
    let k = 0, log = [];
    for (let i = 0; i < 50; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing, n: d.choices ? d.choices.length : 0 }; });
      if (!s.on) break;
      log.push(s.id);
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      if (i === shotAt) { await ticks(p, 20); await snap(name); }
      const s2 = await p.evaluate(() => { const d = __app.dialogue; return { n: d.choices ? d.choices.length : 0 }; });
      if (s2.n) { const c = k < picks.length ? picks[k] : s2.n; k++; await key('Digit' + c); } else await key('KeyE');
      await ticks(p, 4);
    }
    return log.join(' > ');
  };
  // ---------- arriving ----------
  await p.evaluate(() => { __app.play(); __app.setTime(10.5, false); });
  await settle(6); await sleep(1500); await settle(4);
  console.log('start', JSON.stringify(await st()));
  console.log('systems', JSON.stringify(await p.evaluate(() => { const a = __app; return { people: a.town.people.map(v => v.id), camps: a.spawner.camps.length, harps: Object.keys(a.restore.shrines), crystals: a.restore.crystals.map(c => c.def.id), shrines: Object.keys(a.era.shrines) }; })));
  // ---------- Aerie ----------
  const people = () => p.evaluate(() => __app.town.people.map(v => { const g = v.town.ground(v.pos.x, v.pos.z); return v.id + ':' + (v.inside ? 'in' : v.act) + '@' + v.pos.x.toFixed(0) + ',' + v.pos.z.toFixed(0) + ' dy' + (v.pos.y - g).toFixed(2); }).join(' | '));
  await p.evaluate(() => { const A = __app.era.village, P = __app.player; P.place(A.x - 14, A.z + 10, Math.atan2(14, -10)); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(10);
  console.log('people', await people());
  await snap('01_aerie');
  for (let i = 0; i < 12; i++) await ticks(p, 60);
  console.log('people after 12 s', await people());
  const fell = await p.evaluate(() => __app.town.people.filter(v => v.pos.y < -50 || !isFinite(v.pos.y)).map(v => v.id));
  console.log('fell off', JSON.stringify(fell));
  await snap('02_aerie_later');
  // ---------- Elder Wren and Lio ----------
  console.log('prompt wren:', await goTalk('wren'));
  await ticks(p, 40); await snap('03_wren');
  console.log('wren:', await through([1, 1, 1, 1], 2, '03b_wren_talk'));
  console.log('after wren', JSON.stringify(await st()));
  console.log('prompt lio:', await goTalk('lio'));
  console.log('lio:', await through([1, 1, 1]));
  await sleep(500); await ticks(p, 30);
  console.log('after lio', JSON.stringify(await st()));
  // the shop
  console.log('prompt tamsin:', await goTalk('tamsin'));
  console.log('tamsin:', await through([1, 2, 9]));
  console.log('after tamsin', JSON.stringify(await st()));
  // ---------- the Dawn Harp: the camp, the crystals crack, set the crystal ----------
  await p.evaluate(() => { const h = __app.era.harps.harpdawn, P = __app.player; P.place(h.x - 12, h.z + 8, Math.atan2(12, -8)); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(6);
  const camp = await p.evaluate(() => { const a = __app, c = a.spawner.camps.find(c => c.id === 'sky-dawn'); return { on: c.on, n: c.alive.length, enemies: a.combat.enemies.map(e => e.kind + '@' + e.pos.x.toFixed(0) + ',' + e.pos.z.toFixed(0)), prompt: document.getElementById('hPrompt').textContent, sealed: a.restore.sealed('harpdawn') }; });
  console.log('dawn camp', JSON.stringify(camp));
  await snap('04_dawn_camp');
  await p.evaluate(() => { for (const e of __app.combat.enemies) e.hit(999, null, {}); });
  for (let i = 0; i < 10; i++) { await ticks(p, 30); await sleep(30); }
  await sleep(1200); await settle(3);
  console.log('after camp', JSON.stringify(await p.evaluate(() => { const a = __app; return { cleared: a.prog.cleared, sealed: a.restore.sealed('harpdawn'), shards: !!a.restore.shrines.harpdawn.shards }; })), JSON.stringify(await st()));
  await p.evaluate(() => { const S = __app.restore.shrines.harpdawn, s = S.s, a = S.h.group.rotation.y, P = __app.player; P.place(s.x + Math.sin(a) * 2.6, s.z + Math.cos(a) * 2.6, a + Math.PI); __app.cam.snap(P.pos, a); });
  await settle(2);
  console.log('harp prompt:', await p.evaluate(() => document.getElementById('hPrompt').textContent));
  await key('KeyE');
  let n = 0;
  for (; n < 900; n += 10) { await ticks(p, 10); if (n === 60) await snap('05_aria_rise'); if (n === 200) await snap('06_harp_strings'); if (n === 330) await snap('07_harp_sing'); if (await p.evaluate(() => __app.state === 'play')) break; }
  console.log('harp film frames', n);
  await sleep(3000); await settle(4);
  console.log('after harp', JSON.stringify(await st()), 'draft gloom', await p.evaluate(() => JSON.stringify(__app.era.T.DRAFT_GLOOM)));
  await snap('08_after_harp');
  // ---------- up the Windstep updraft to the temple ----------
  const lift = await p.evaluate(() => { const a = __app, T = a.era.T, [x, z, r, top] = T.UPDRAFTS[1], P = a.player; P.place(x, z, 0); P.pos.y = a.era.groundAt(x, z) + 30; P.mode = 'glide'; P.ground = false; P.vel.set(0, 0, 0); a.key('Space', true); const y0 = P.pos.y; let maxY = y0; for (let i = 0; i < 900; i++) { a.tick(1 / 60, false); maxY = Math.max(maxY, P.pos.y); } a.key('Space', false); return { y0: +y0.toFixed(1), y1: +P.pos.y.toFixed(1), maxY: +maxY.toFixed(1), top, mode: P.mode, off: +Math.hypot(P.pos.x - x, P.pos.z - z).toFixed(1), tip: !!a.prog.flags.draftTip }; });
  console.log('windstep updraft', JSON.stringify(lift));
  await p.evaluate(() => { const a = __app, T = a.era.temple, P = a.player; P.place(T.x, T.z + 13.5, Math.PI); a.cam.snap(P.pos, 0); });
  await settle(8);
  console.log('at temple', JSON.stringify(await st()), 'hero y', await p.evaluate(() => [__app.player.pos.y.toFixed(1), __app.era.temple.floor.toFixed(1), __app.player.ground]));
  console.log('temple people', await p.evaluate(() => __app.town.people.filter(v => v.id === 'vela' || v.id === 'orin').map(v => v.id + ':' + v.act + '@' + v.pos.x.toFixed(1) + ',' + v.pos.y.toFixed(1) + ',' + v.pos.z.toFixed(1) + ' g' + v.town.ground(v.pos.x, v.pos.z).toFixed(1)).join(' | ')));
  await snap('09_temple');
  console.log('prompt orin:', await goTalk('orin'));
  console.log('orin:', await through([1, 1], 3, '10_orin'));
  console.log('after orin', JSON.stringify(await st()));
  // the dome crystal
  const dome = await p.evaluate(() => { const c = __app.restore.crystals.find(c => c.def.id === 'aria-temple'); return c ? [c.pos.x, c.pos.y, c.pos.z] : null; });
  console.log('dome crystal at', JSON.stringify(dome));
  if (dome) {
    await p.evaluate(([x, y, z]) => { const P = __app.player; P.place(x + 3, z, -Math.PI / 2); P.pos.y = y + 6; P.mode = 'air'; P.ground = false; P.vel.set(0, 0, 0); __app.cam.snap(P.pos, Math.PI / 2); }, dome);
    for (let i = 0; i < 12; i++) { await ticks(p, 10); }
    console.log('on dome', await p.evaluate(() => { const P = __app.player; return [P.pos.x.toFixed(1), P.pos.y.toFixed(1), P.pos.z.toFixed(1), P.ground, P.mode].join(' '); }));
    await snap('11_dome');
    await p.evaluate(([x, y, z]) => { const P = __app.player; P.place(x, z, 0); P.pos.y = y + 0.3; }, dome);
    for (let i = 0; i < 20; i++) { await ticks(p, 10); await sleep(20); }
    await sleep(2500); await settle(3);
    console.log('after dome', JSON.stringify(await st()));
  }
  await p.evaluate(() => { const a = __app, T = a.era.temple, P = a.player; P.place(T.x, T.z + 13.5, Math.PI); a.cam.snap(P.pos, 0); });
  await settle(4);
  console.log('prompt vela:', await goTalk('vela'));
  console.log('vela:', await through([2, 1]));
  await sleep(3000); await settle(3);
  console.log('after vela', JSON.stringify(await st()));
  // ---------- the map: harp markers, travel ----------
  await p.evaluate(() => __app.journal.open('map'));
  for (let i = 0; i < 40 && await p.evaluate(() => !__app.journal.art); i++) { await ticks(p, 4); await sleep(200); }
  await ticks(p, 4, true);
  console.log('markers', await p.evaluate(() => __app.journal.markers().filter(m => m.kind !== 'quest').map(m => m.kind + ':' + m.name + (m.travel ? '*' : '') + (m.sealed ? '(sealed)' : '')).join(' | ')));
  console.log('legend', await p.evaluate(() => document.getElementById('jmLegend').textContent));
  await snap('12_map');
  await p.evaluate(() => __app.journal.open('bag')); await ticks(p, 4, true);
  console.log('bag cats', await p.evaluate(() => document.getElementById('jbCats').textContent));
  await p.evaluate(() => { __app.player.hp = 60; __app.journal.bagSel = 'cloudbread'; __app.journal.renderBag(); });
  console.log('eat button', await p.evaluate(() => { const b = document.getElementById('jbEat'); return b ? b.textContent + (b.disabled ? ' [off]' : '') : 'none'; }));
  await snap('13_bag');
  await p.evaluate(() => { const b = document.getElementById('jbEat'); if (b) b.click(); });
  console.log('after eating', await p.evaluate(() => [Math.round(__app.player.hp), __app.prog.items.cloudbread || 0].join(' ')));
  await p.evaluate(() => __app.journal.close()); await ticks(p, 4);
  console.log('travel to dawn:', await p.evaluate(() => __app.travel('harpdawn')));
  for (let i = 0; i < 40; i++) { await ticks(p, 10); if (await p.evaluate(() => __app.state === 'play' && !__app.travelling)) break; await sleep(30); }
  console.log('after travel', await p.evaluate(() => { const P = __app.player, cp = __app.prog.checkpoint; return [P.pos.x.toFixed(0), P.pos.y.toFixed(0), P.pos.z.toFixed(0), JSON.stringify(cp)].join(' '); }));
  await snap('14_travelled');
  // ---------- knocked out wakes by the harp ----------
  await p.evaluate(() => { __app.player.hp = 0; __app.player.mode = 'ko'; });
  for (let i = 0; i < 20; i++) { await ticks(p, 10); }
  console.log('after ko', await p.evaluate(() => { const P = __app.player; return [P.mode, P.pos.x.toFixed(0), P.pos.z.toFixed(0), document.querySelector('#toasts') ? document.querySelector('#toasts').textContent.slice(-120) : ''].join(' '); }));
  await p.evaluate(() => __app.save());
  console.log('errors:', errs().length ? errs().slice(0, 10).join('\n') : 'none');
  await close();
})().catch(async e => { console.error('FAILED', e); await close(); process.exit(1); });
