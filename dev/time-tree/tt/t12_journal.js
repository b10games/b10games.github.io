// The journal: map (art, fog, markers, zoom, drag, hover, pin, fast travel), quests, bag, settings, keys,
// the title menu's Settings, and the explored map surviving a reload.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t0 = Date.now();
  let { p, errs, loadMs } = await open({ query: '?q=medium' });
  console.log('load', loadMs, 'ms; colours ready at start:', await p.evaluate(() => !!__app.era.mapColors));
  const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(5); } };
  const shot = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'j_' + name + '.png' }); };
  const key = async (code) => { await p.evaluate(c => __app.key(c, true), code); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), code); await ticks(p, 1); };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.play(); });
  await run(1);
  // walk about a bit (as if): uncover the village, the glade, Whisperwood, the lake; find the regions
  await p.evaluate(() => {
    const X = __app.explore, S = __app.prog;
    for (const [x, z] of [[150, 880], [-215, 745], [-470, 930], [-660, 560], [-40, -60], [400, 400], [880, 620], [1230, 604], [-905, 255]]) X.mark(x, z, 260);
    for (const id of ['village', 'meadow', 'glade', 'whisper', 'lake', 'hill']) S.found[id] = 1;
    __app.quests.start('lanterns');
  });
  await run(0.3);
  const tWait = Date.now();
  await p.waitForFunction(() => !!__app.era.mapColors, null, { timeout: 90000 });
  console.log('colour bake done after', Date.now() - t0, 'ms from page open (waited', Date.now() - tWait, 'ms more)');
  // M opens the map
  await key('KeyM');
  console.log('after M:', await p.evaluate(() => ({ st: __app.state, open: __app.journal.isOpen, tab: __app.journal.tab })));
  const tArt = Date.now();
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!__app.journal.art)); i++) { await sleep(50); await ticks(p, 1); }
  console.log('map art drawn in', Date.now() - tArt, 'ms');
  const time0 = await p.evaluate(() => __app.sky.time);
  await run(2);
  console.log('sky time frozen in the menu:', await p.evaluate(t => Math.abs(__app.sky.time - t) < 1e-6, time0));
  await shot('map');
  // zoom in about the village, drag, hover
  const R = await p.evaluate(() => { const r = document.getElementById('jmC').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const vs = await p.evaluate(() => __app.journal.toScreen(150, 880));
  await p.mouse.move(R.x + vs[0], R.y + vs[1]);
  for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, -120); await sleep(30); }
  await run(0.2);
  console.log('zoom', await p.evaluate(() => __app.journal.view.zoom.toFixed(3)));
  await shot('map_zoom');
  await p.mouse.move(R.x + R.w / 2, R.y + R.h / 2); await p.mouse.down(); await p.mouse.move(R.x + R.w / 2 - 200, R.y + R.h / 2 - 80, { steps: 6 }); await p.mouse.up();
  await run(0.2);
  console.log('after drag centre', await p.evaluate(() => [Math.round(__app.journal.view.cx), Math.round(__app.journal.view.cz)]));
  // back to the whole map; hover the village marker
  await p.evaluate(() => { const J = __app.journal; J.view.zoom = J.minZoom() * 1.5; J.view.cx = -150; J.view.cz = 500; J.dirty = true; });
  await run(0.2);
  const v2 = await p.evaluate(() => __app.journal.toScreen(150, 880));
  await p.mouse.move(R.x + v2[0], R.y + v2[1]);
  await run(0.2);
  console.log('tooltip:', await p.evaluate(() => { const t = document.getElementById('jmTip'); return t.classList.contains('hidden') ? null : t.textContent; }));
  await shot('map_hover');
  // a pin
  await p.mouse.click(R.x + v2[0] + 140, R.y + v2[1] - 120, { button: 'right' });
  await run(0.2);
  console.log('pin', await p.evaluate(() => JSON.stringify(__app.prog.pin)));
  // fast travel: heal the glade shrine, click it on the map, travel
  await p.evaluate(() => { __app.prog.healed.glade = 1; __app.restore.sync(false); __app.journal.dirty = true; });
  await run(0.2);
  const gs = await p.evaluate(() => { const s = __app.era.shrines.glade; return [s.x, s.z, ...__app.journal.toScreen(s.x, s.z)]; });
  await p.mouse.move(R.x + gs[2], R.y + gs[3]); await run(0.1);
  await p.mouse.click(R.x + gs[2], R.y + gs[3]);
  await run(0.2);
  console.log('ask:', await p.evaluate(() => { const a = document.getElementById('jmAsk'); return a.classList.contains('hidden') ? null : a.textContent; }));
  await shot('map_ask');
  // (first try it with a Gloom creature chasing: blocked)
  const blocked = await p.evaluate(() => { const P = __app.player.pos; const fake = { alive: true, state: 'chase', aggro: true, pos: { x: P.x + 5, z: P.z } }; __app.combat.enemies.push(fake); const why = __app.travelBlocked(); __app.combat.enemies.pop(); return why; });
  console.log('blocked while chased:', blocked);
  await p.click('#jmAsk [data-a=go]');
  console.log('travelling:', await p.evaluate(() => ({ st: __app.state, tr: __app.travelling, open: __app.journal.isOpen })));
  await run(0.4); await shot('travel_dark');
  await run(2.6);
  const at = await p.evaluate(() => { const P = __app.player.pos, s = __app.era.shrines.glade; return { st: __app.state, tr: __app.travelling, d: +Math.hypot(P.x - s.x, P.z - s.z).toFixed(1), cp: __app.prog.checkpoint && __app.prog.checkpoint.name, fade: document.getElementById('fade').style.opacity, hud: document.getElementById('hud').className }; });
  console.log('arrived:', JSON.stringify(at));
  await run(1.0); await shot('travel_arrive');
  // quests page
  await key('KeyJ');
  await run(0.2); await shot('quests');
  console.log('quest list:', await p.evaluate(() => [...document.querySelectorAll('#jqList .qItem b')].map(b => b.textContent)));
  await p.click('#jqList .qItem.side'); await run(0.1);
  const follow = await p.$('#jqDetail [data-a=track]'); if (follow) await follow.click();
  await run(0.1);
  console.log('tracked now:', await p.evaluate(() => __app.quests.tracked()));
  await shot('quests_side');
  // bag
  await p.evaluate(() => { Object.assign(__app.prog.items, { honeybread: 2, gloomdust: 7, thornhide: 3, wispglass: 1, glowcap: 4, timeseed: 1, starshell: 1, lantern: 1 }); __app.prog.amber = 137; });
  await key('KeyI'); await run(0.1);
  await p.click('#jbGrid .bItem[data-k=wispglass]'); await run(0.1);
  await shot('bag');
  await p.click('#jbCats .bCat[data-c=materials]'); await run(0.1);
  console.log('materials:', await p.evaluate(() => [...document.querySelectorAll('#jbGrid .bItem[data-k]')].map(b => b.dataset.k)));
  // settings
  await p.click('.jTab[data-tab=settings]'); await run(0.1);
  await p.evaluate(() => { const s = document.getElementById('jsSens'); s.value = 1.6; s.dispatchEvent(new Event('input')); const c = document.getElementById('jsInv'); c.checked = true; c.dispatchEvent(new Event('change')); });
  console.log('settings applied:', await p.evaluate(() => ({ sens: __app.input.sens, inv: __app.input.invertY, saved: localStorage.getItem('tt_settings') })));
  await p.click('#jsCol [data-q=low]'); await run(0.1);
  console.log('quality note:', await p.evaluate(() => document.querySelector('#jsCol .sNote').textContent), !!(await p.$('#jsReload')));
  await shot('settings');
  await p.click('#jsCol [data-q=medium]'); await run(0.1);
  // Escape closes, and doesn't open the title menu
  await key('Escape'); await run(0.2);
  console.log('after Esc:', await p.evaluate(() => ({ st: __app.state, open: __app.journal.isOpen, title: !document.getElementById('title').classList.contains('hidden'), hud: document.getElementById('hud').className })));
  // M twice: open, close
  await key('KeyM'); await run(0.1); const o1 = await p.evaluate(() => __app.journal.isOpen); await key('KeyM'); await run(0.1);
  console.log('M opens', o1, 'M again closes', !(await p.evaluate(() => __app.journal.isOpen)), await p.evaluate(() => __app.state));
  // the pause menu: Settings, then back
  await p.evaluate(() => __app.pauseMenu()); await run(0.1);
  console.log('pause menu buttons:', await p.evaluate(() => [...document.querySelectorAll('#titleMenu button')].map(b => b.textContent)));
  await p.click('#titleMenu button:has-text("Settings")'); await run(0.1);
  console.log('from title:', await p.evaluate(() => ({ st: __app.state, open: __app.journal.isOpen, from: __app.journal.from, tab: __app.journal.tab })));
  await shot('title_settings');
  await p.click('#jClose'); await run(0.1);
  console.log('closed to title:', await p.evaluate(() => ({ st: __app.state, title: !document.getElementById('title').classList.contains('hidden') })));
  // back in, save, reload: the map remembers
  await p.click('#titleMenu button.main'); await run(0.3);
  const share = await p.evaluate(() => { __app.save(); return { share: +__app.explore.share().toFixed(3), len: JSON.parse(localStorage.getItem('tt_save_v1')).seen.length, pin: JSON.parse(localStorage.getItem('tt_save_v1')).pin }; });
  console.log('saved explore:', JSON.stringify(share));
  const e1 = errs(); console.log(e1.length ? 'ERRORS:\n' + e1.slice(0, 12).join('\n') : 'no errors (1)');
  await p.reload();
  await p.waitForFunction(() => window.__app && __app.ready, null, { timeout: 240000 });
  console.log('after reload explore share', await p.evaluate(() => +__app.explore.share().toFixed(3)), 'sens', await p.evaluate(() => __app.input.sens));
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})();
