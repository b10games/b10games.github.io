// The weapons in the full game: node t29_arms.js A|B|C|D|E
//   A  every resting place in the three ages: where it is, how flat, what is near, pictures by day and by night
//   B  the village: the Weapons page (T), Bramble's bench and hammer, Tansy's stew (cold, then in time), the skillet
//   C  a trial in the real forest (lost, then won), the clock in the Keepers' hall, New Game puts it all back
//   D  the sky: a trial, a shard of night    E  the city: a trial, the last shard and the Trial of Silence
const { open, ticks, close } = require('./lib'); const part = process.argv[2] || 'A', sleep = (ms) => new Promise(r => setTimeout(r, ms));
const DONE = (n) => ({ step: n, done: true, t: 1 });
const HARPS = { harpdawn: 1, harpsun: 1, harpglass: 1, harpstorm: 1, harpgold: 1 }, RELAYS = Object.fromEntries(['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'].map(k => [k, 1]));
// (a game well under way, from before there were weapons to find)
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'forest', pos: null, yaw: 0, time: 10.5, hp: 150, maxHp: 150, level: 5, xp: 0, amber: 400, items: { dew: 3, thornhide: 12, gloomheart: 6, gloomdust: 9 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, tree: 1, lake: 1, arena: 1 }, harps: HARPS, relays: RELAYS, cleared: { 'glade-a': 1, 'glade-b': 1 }, drops: {}, checkpoint: null, quests: { sprout: DONE(3), seeds: DONE(4), guardian: DONE(5), door: DONE(5) }, track: null,
  flags: { intro: 1, juniThanks: 1, bramble: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, gloamhorn: 1, glimbond: 1 }, found: {}, talked: {}, opened: { 'seed-glade': 1 }, seen: '', pin: null
};
(async () => {
  const { p, errs: E0, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t29')) { sessionStorage.setItem('t29', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) }); console.log('loaded in', loadMs, 'ms');
  const H = require('./help')(p, { pre: 'arms_' + part + '_' }), { settle, run, snap, key, hold, place, prompt, toast, goEra, through, filmTo, filmEnd, hook, evs, track, banner, where } = H;
  await p.evaluate(() => { __app.play(); __app.setTime(10.5, true); }); await settle(4);
  const say = (...a) => console.log(...a);
  const info = (id) => p.evaluate((id) => {
    const A = __app, E = A.eras[id], out = []; const near = (L, x, z) => { let b = [1e9, '']; for (const [n, q] of L) { const d = Math.hypot(q.x - x, q.z - z); if (d < b[0]) b = [Math.round(d), n]; } return b.reverse().join('@'); };
    const camps = (A.spawner && A.spawner.camps ? A.spawner.camps : E.camps || []).map(c => [c.id || c.zone, c]), chests = (A.chests.byEra[id] || []).map(K => [K.c.id, K.s]), place = Object.entries(id === 'forest' ? E.shrines : id === 'sky' ? E.harps : E.relays);
    for (const K of A.rests.byEra[id] || []) { const s = K.s; let lo = 1e9, hi = -1e9, wet = 0, hit = 0; const L = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r = [4, 8, 12][i % 3], x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, y = E.groundAt(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); if (E.waterAt(x, z) > y - 0.05) wet++; for (const c of E.cols.near(x, z, L)) if (c.y1 > y + 0.4 && c.y0 < y + 1.5 && E.cols.push(c, x, z, 0.4, y + 0.1, y + 1.4)) { hit++; break; } }
      out.push(`${K.w.padEnd(12)} ${[s.x, s.y, s.z].map(v => v.toFixed(0)).join(',').padEnd(17)} face ${s.face.toFixed(1)} height ${(lo - s.y).toFixed(1)}..${(hi - s.y).toFixed(1)} wet ${wet}/48 blocked ${hit}/48 | camp ${near(camps, s.x, s.z)} chest ${near(chests, s.x, s.z)} heal ${near(place, s.x, s.z)} | ${K.g.position.y.toFixed(1)} ${[].concat(E.regionName ? E.regionName(s.x, s.z) : '').join('/')}`); }
    return out;
  }, id);
  const at = (w, d, a = 0, yawTo = true) => p.evaluate(([w, d, a]) => { const A = __app, K = A.rests.list().find(K => K.w === w), s = K.s, t = s.face + a, x = s.x + Math.sin(t) * d, z = s.z + Math.cos(t) * d; A.player.place(x, z, t + Math.PI); A.cam.yaw = t; A.cam.pitch = d > 30 ? 0.12 : 0.26; A.cam.snap(A.player.pos, t); }, [w, d, a]);
  const time = (h) => p.evaluate(h => __app.setTime(h, true), h);
  const calm = () => p.evaluate(() => { const A = __app; A.spawner.reset(); A.spawner.off = true; A.player.hp = A.player.maxHp; });

  if (part === 'A') {
    for (const id of (process.argv[3] || 'forest,sky,city').split(',')) {
      if (id !== 'forest') await goEra(id); await settle(4); say('== ' + id); for (const l of await info(id)) say('  ' + l);
      const L = await p.evaluate(() => __app.rests.list().map(K => K.w)), only = (process.argv[4] || '').split(',').filter(Boolean); for (const w of L) { if (w === 'secondhand' || (only.length && !only.includes(w))) continue; await time(13); await at(w, 15); await settle(5); await calm(); await run(1.2); await snap(id + '_' + w + '_day'); await time(23.5); await at(w, 7, 0.5); await run(2.6); await snap(id + '_' + w + '_night'); if (!process.env.FAR) continue; await at(w, 75, 0.3); await settle(5); await run(0.8); await snap(id + '_' + w + '_far'); }
      say('  toast', await toast()); say('  marks', JSON.stringify(await p.evaluate(() => __app.rests.mapMarks().map(m => m.kind + ' ' + m.name + ' / ' + m.sub)))); say('  errors', E0().length);
    }
  }

  // ---------- talking, by the words on the answers ----------
  const goTo = async (id, d = 1.6) => { const v = await p.evaluate((id) => { const v = __app.town.find(id); return v ? [v.pos.x, v.pos.z, v.yaw ?? 0, v.pos.y] : null; }, id); if (!v) return say('  NOBODY called', id); await place(v[0] + Math.sin(v[2]) * d, v[1] + Math.cos(v[2]) * d, v[2] + Math.PI, v[3] > 0.5 && id === 'sky' ? v[3] : undefined); await settle(2); };
  const words = async (wants = [], log = []) => {
    for (let i = 0; i < 80; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing, ch: (d.choices || []).map(c => typeof c.t === 'function' ? c.t(__app) : c.t), t: d.plain }; }); if (!s.on) break;
      if (log[log.length - 1] !== s.id) log.push(s.id); if (s.typing) { await key('KeyE'); await ticks(p, 3); continue; }
      if (s.ch.length) { let k = wants.length ? s.ch.findIndex(t => t.includes(wants[0])) : s.ch.length - 1; if (k < 0) { log.push('[NOT THERE: ' + wants[0] + ' in ' + s.ch.join(' / ') + ']'); k = s.ch.length - 1; } wants.shift(); await p.evaluate(k => __app.dialogue.pick(k), k); await ticks(p, 4); continue; }
      await key('KeyE'); await ticks(p, 4);
    } return log.join(' > ');
  };
  const talk = async (id, wants = []) => { await goTo(id); const pr = await prompt(); await key('KeyE'); await ticks(p, 6); say('  talk', id, '|', pr, '|', await words(wants)); };
  const arms = () => p.evaluate(() => { const S = __app.prog; return JSON.stringify({ has: S.weapons, hand: S.weapon, slots: S.slots, lv: Object.fromEntries(Object.entries(S.arms || {}).map(([k, v]) => [k, v.lv])), amber: S.amber, shard: S.items.nightshard || 0 }); });
  const q = (id) => p.evaluate((id) => { const Q = __app.quests; return JSON.stringify([Q.state(id), Q.stepId(id)]); }, id);
  await hook(['armGet', 'armLift', 'armUp', 'armWake', 'buy', 'questStart', 'questStep', 'questDone', 'runStart', 'runGive', 'runWon', 'runCold', 'nope', 'trialStart', 'trialWave', 'trialWin', 'trialLose', 'dialWake', 'dialStand', 'shardRise', 'shardTake', 'trialSweep', 'sweepPass', 'weaponSwitch']);

  if (part === 'B') {
    say('start', await arms()); await key('KeyT'); await run(0.8, true); await snap('page', 500); say('T opens', await p.evaluate(() => [__app.journal.isOpen, __app.journal.tab, document.getElementById('wpBar').textContent.slice(0, 60)].join(' | '))); await key('KeyT'); await ticks(p, 4); say('T again', await p.evaluate(() => __app.state));
    // the bench
    await talk('bramble', ['make my weapon better']); await sleep(60); await run(0.8, true); say('the bench', await p.evaluate(() => [__app.state, __app.journal.tab, __app.journal.arms.smith, document.getElementById('wpBar').textContent.slice(0, 80)].join(' | '))); await snap('bench', 500);
    const up = await p.evaluate(() => { const b = [...document.querySelectorAll('#wpInfo button')].find(b => /level|upgrade|improve|make/i.test(b.textContent)); if (!b) return 'NO BUTTON: ' + [...document.querySelectorAll('#wpInfo button')].map(b => b.textContent).join(' / '); b.click(); return 'clicked ' + b.textContent; }); await run(1, true); say('upgrade:', up, await arms()); await snap('upgraded', 400);
    await key('Escape'); await ticks(p, 4); say('closed', await p.evaluate(() => [__app.state, String(__app.journal.arms.smith)].join(' '))); say('  events', await evs());
    // the hammer
    await talk('bramble', ['hammer for sale', 'goat', 'take it']); await sleep(80); await ticks(p, 6); say('film', await p.evaluate(() => !!__app.director)); await filmTo(0.9); await snap('hammer1', 300); await filmTo(3.1); await snap('hammer2', 700); await filmEnd(); await settle(2); say('after', await arms(), '|', await toast(), '|', await evs());
    await run(0.5); await key('Digit1'); await run(0.5); say('key 1', await arms()); await key('Digit2'); await run(0.5); await snap('hud', 200); say('key 2', await arms()); await talk('bramble', ['hammer for sale']);
    // Tansy
    await p.evaluate(() => __app.setTime(8.5, true)); await run(1); await talk('tansy', ['Who is it', 'tie my boots']); say('stew', await q('stew'), await track()); await talk('tansy', ['Ready']); say('running', await p.evaluate(() => JSON.stringify([__app.deliveries.on, __app.deliveries.run && __app.deliveries.run.left, __app.quests.target()]))); await run(0.4);
    await hold('KeyW', true); await hold('ShiftLeft', true); await run(1.4); await snap('stew_run', 100); await hold('KeyW', false); await hold('ShiftLeft', false); await key('KeyH'); await ticks(p, 3); say('H:', await toast()); await p.evaluate(() => { __app.deliveries.run.left = 0.4; }); await run(1); say('cold:', await toast(), await q('stew'), await p.evaluate(() => __app.player.rig.headSlot.children.length));
    await talk('tansy', ['Ready']); await run(0.3); await goTo('tansy'); say('  hurry:', await prompt()); for (const id of ['fennick', 'thistle', 'juni']) { await run(0.6); say('  next', await p.evaluate(() => JSON.stringify([__app.quests.target().map(Math.round), document.getElementById('hTrack').textContent.trim().slice(0, 120)]))); await goTo(id); say('  prompt', await prompt()); await key('KeyE'); await ticks(p, 6); if (id === 'thistle') { await sleep(500); await snap('stew_give', 200); } say('  ' + id, await words()); if (id === 'juni') { await run(0.2); say('  banner', await p.evaluate(() => [...document.querySelectorAll('#banner, .banner')].map(b => b.textContent).join('|'))); await snap('stew_won', 700); } }
    await run(1); say('all fed', await q('stew'), await track()); await talk('tansy', []); await sleep(80); await ticks(p, 6); say('film', await p.evaluate(() => !!__app.director)); await filmTo(3.1); await snap('skillet', 700); await filmEnd(); await settle(2); await run(2); say('after', await arms(), await q('stew'), '|', await evs()); await talk('tansy', ['stew to carry', 'Not now']);
    // a bed until dark
    await talk('hazel', ['rest here', 'gets dark']); await sleep(1300); await run(0.5); say('time', await p.evaluate(() => __app.sky.time.toFixed(1))); await snap('dusk', 1200);
    await H.reload(); await p.evaluate(() => __app.play()); await settle(3); say('reloaded', await arms(), await q('stew'), await p.evaluate(() => [__app.deliveries.on, __app.player.wield.id].join(' ')));
  }

  // a whole trial with the game's own creatures: finish = 'win' | 'lose'
  const trial = async (finish, name) => {
    say('  asleep', await prompt()); await key('KeyE'); await ticks(p, 4); say('  on', await p.evaluate(() => !!__app.rests.trial), await p.evaluate(() => JSON.stringify(__app.travelBlocked())));
    if (finish === 'lose') { await run(3); await p.evaluate(() => { __app.player.hurt(9999, null); }); await run(5.5); say('  lost', await p.evaluate(() => JSON.stringify([__app.player.mode, __app.player.hp, !!__app.rests.trial, __app.combat.enemies.length, +Math.hypot(__app.player.pos.x - __app.rests.K0.s.x, __app.player.pos.z - __app.rests.K0.s.z).toFixed(1)])), await toast()); return; }
    let shot = 0; for (let i = 0; i < 700; i++) { const s = await p.evaluate(() => { const A = __app, T = A.rests.trial, P = A.player; P.hp = P.maxHp; if (!T || T.done) return { done: T ? T.done : 'gone' }; let b = null, bd = 1e9; for (const e of T.foes) if (e.alive && e.state !== 'dying') { const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < bd) { bd = d; b = e; } } const I = A.input; if (b) { let a = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z); const mv = Math.hypot(P.pos.x - (A._lx || 0), P.pos.z - (A._lz || 0)); A._lx = P.pos.x; A._lz = P.pos.z; if (bd > 2.6 && mv < 0.3 && !(A._st > 0)) { A._st = 7; A._sd = -(A._sd || 1); } if (A._st > 0) { A._st--; a += 1.35 * A._sd; } P.yaw = a; A.cam.yaw = a + Math.PI; if (bd > 2.6) A.key('KeyW', true); else { A.key('KeyW', false); I.mb[0] = true; I.mhit[0] = true; } if (T.sweep && P.ground && T.sweep.t > 1.2) A.key('Space', true); else A.key('Space', false); if (A.prog.flags.bramble) A.key('KeyQ', true); } return { i: T.i, n: T.foes.filter(e => e.alive).length, sw: !!T.sweep || T.marks.length + T.rings.length > 0 }; });
      await ticks(p, 6); await p.evaluate(() => { const I = __app.input; I.mb[0] = false; I.mup[0] = true; __app.key('KeyQ', false); }); await ticks(p, 4); if (s.done) { say('  finished', s.done, 'after', (i / 6).toFixed(0), 's'); break; } if (s.i >= 1 && s.sw && shot < 2) { shot++; await ticks(p, 14); await snap(name + '_fight' + shot); } if (i === 5) await snap(name + '_wave1'); if (i === 699) say('  NOT FINISHED', JSON.stringify(s)); }
    await p.evaluate(() => { for (const k of ['KeyW', 'Space', 'KeyQ']) __app.key(k, false); }); for (let i = 0; i < 40 && !(await p.evaluate(() => !!__app.director)); i++) await ticks(p, 10); await filmTo(1.4); await snap(name + '_pull', 200); await filmTo(4.2); await snap(name + '_up', 900); await filmEnd(); await settle(2); await run(0.6); say('  after', await arms(), '|', await toast()); say('  events', (await evs()).slice(0, 400));
  };
  const stand = (w) => p.evaluate((w) => { const A = __app, K = A.rests.K0 = A.rests.list().find(K => K.w === w), q = K.world(K.R.stand[0], 0, K.R.stand[1] + 0.5); A.player.place(q.x, q.z, Math.atan2(K.s.x - q.x, K.s.z - q.z)); A.cam.yaw = A.player.yaw + Math.PI; A.cam.pitch = 0.3; A.cam.snap(A.player.pos, A.cam.yaw); }, w);

  if (part === 'C') {
    // (the thread of the Keepers' Door: open, all paintings seen)
    await stand('mossmother'); await settle(5); await run(1); say('trial 1: lose'); await trial('lose', 'moss'); say('  events', await evs()); await run(1); await stand('mossmother'); await run(1); say('trial 2: win'); await trial('win', 'moss');
    await p.evaluate(() => { const F = __app.prog.flags; F.vaultOpen = 1; F.mural1 = F.mural2 = F.mural3 = F.mural4 = 1; __app.threads.syncAll(); __app.rests.sync('forest'); }); await stand('secondhand'); await settle(5); await run(1.5); await snap('dial_asleep'); say('dial', await prompt()); await key('KeyE'); await ticks(p, 30); await snap('dial_talk', 500); say('  ', await words()); await p.evaluate(() => { __app.prog.flags.vaultEye = 1; }); await run(1.6); await snap('dial_wakes'); await run(3); await snap('dial_ticks'); say('dial', await prompt(), await toast()); await key('KeyE'); await filmTo(2.4); await snap('dial_pull', 200); await filmTo(4.6); await snap('dial_up', 900); await filmEnd(); await settle(2); say('  after', await arms(), await evs());
    say('map', JSON.stringify(await p.evaluate(() => __app.rests.mapMarks().map(m => m.kind + ' ' + m.name + ' / ' + m.sub))));
    // a reload in between, then a new game: everything back where it slept
    await H.reload(); await p.evaluate(() => __app.play()); await settle(3); say('reloaded', await arms(), JSON.stringify(await p.evaluate(() => __app.rests.list().map(K => [K.w, K.taken, K.hold.visible]))));
    await p.evaluate(() => { __app.showTitle ? 0 : 0; }); const ng = await p.evaluate(async () => { const A = __app; A.state = 'title'; A.showTitle(); await new Promise(r => setTimeout(r, 200)); const b = [...document.querySelectorAll('#title button')].find(b => /new game/i.test(b.textContent)); if (!b) return 'NO BUTTON ' + [...document.querySelectorAll('#title button')].map(b => b.textContent).join('/'); b.click(); await new Promise(r => setTimeout(r, 300)); const y = [...document.querySelectorAll('button')].find(b => b.offsetParent && /yes|start over|begin|new game/i.test(b.textContent)); if (y) y.click(); return 'ok ' + (y ? y.textContent : ''); }); await sleep(400); await settle(3); await filmEnd(); await settle(3); say('new game:', ng, await arms(), JSON.stringify(await p.evaluate(() => __app.rests.list().map(K => [K.w, K.taken, K.hold.visible]))), await p.evaluate(() => JSON.stringify(__app.prog.flags).slice(0, 160)));
  }

  const pool = async (tag) => { await p.evaluate(() => __app.setTime(13, true)); await stand('hush'); await settle(5); await run(1.5); await snap('pool_day'); say('pool by day', await prompt()); await key('KeyE'); await ticks(p, 30); await snap('pool_talk', 500); say('  ', await words(['until dark'])); await sleep(1500); await p.evaluate(() => { const t = __app.sky.time; __app.setTime(t, true); }); await run(3.6); say('  time', await p.evaluate(() => __app.sky.time.toFixed(1) + ' night ' + __app.sky.night.toFixed(2)), await prompt()); await snap('pool_night'); };
  if (part === 'D') {
    await goEra('sky'); await settle(3); await pool(); await key('KeyE'); await filmTo(1.6); await snap('pool_film1', 200); await filmTo(4.4); await snap('pool_film2', 300); await filmEnd(); await settle(2); await run(1.4); say('  after', await arms(), await q('hush'), await track(), await evs());
    await p.evaluate(() => __app.setTime(12, true)); await stand('firstray'); await settle(5); await run(1); say('trial'); await trial('win', 'ray');
    await stand('skysplitter'); await settle(5); await run(1); say('trial'); await trial('win', 'storm');
  }
  if (part === 'D2') { await goEra('sky'); await p.evaluate(() => __app.setTime(12, true)); await stand('skysplitter'); await settle(5); await run(1); say('trial'); await trial('win', 'storm'); }
  if (part === 'E') {
    await p.evaluate(() => { Object.assign(__app.prog.flags, { shard_forest: 1, shard_sky: 1 }); __app.prog.items.nightshard = 2; }); await goEra('city'); await settle(3); await pool(); say('Trial of Silence'); await trial('win', 'silence'); say('  ', await q('hush'), 'vignette', await p.evaluate(() => { const e = document.querySelector('.chush'); return e ? getComputedStyle(e).opacity : '-'; }));
    await stand('neonfangs'); await settle(5); await run(1); say('trial'); await trial('win', 'neon'); await stand('bassline'); await settle(5); await run(1); say('trial'); await trial('win', 'bass');
  }
  const er = E0(); console.log('errors:', er.length ? er.slice(0, 5) : 'none'); await close();
})().catch(e => { console.log('CRASH', e.stack.slice(0, 900)); process.exit(1); });
