// start the published version again after a change (the same save, saving off)
await p.reload(); for (let i = 0; i < 240; i++) { if (await ev(() => !!(window.__app && __app.ready)).catch(() => false)) break; await sleep(250); }
await ev(() => { const A = __app; A.play(); A.save = () => {}; }); await ticks(p, 10); log(await ev(() => __app.state + ' ' + __app.era.id + ' h ' + __app.sky.time.toFixed(1) + ' quest ' + __app.quests.stepText(__app.quests.tracked())));
