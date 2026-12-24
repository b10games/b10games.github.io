// the Armor page and the Weapons page at the end of time
await ev(() => { __app.state = 'play'; }); await H.key('KeyG'); await ticks(p, 30); await sleep(500); await p.screenshot({ path: 'out/lv_f_armor_end.png' }); log(await ev(() => (document.querySelector('.armory, #armory, .jpage') || document.body).innerText.slice(0, 700))); await H.key('KeyG'); await ticks(p, 10);
await H.key('KeyT'); await ticks(p, 30); await sleep(400); await p.screenshot({ path: 'out/lv_f_arms_end.png' }); await H.key('KeyT'); await ticks(p, 10); log(await ev(() => __app.state));
