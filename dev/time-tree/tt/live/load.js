// load another saved game into the open page: L.save = path under tt/
const fs = require('fs'), s = fs.readFileSync('/tmp/claude-0/s/796632787297/scratchpad/tt/' + L.save, 'utf8');
await ev(v => { __app.save = () => {}; localStorage.setItem('tt_save_v1', v); }, s); await p.reload(); await p.waitForFunction(() => window.__app && __app.state === 'title', null, { timeout: 60000, polling: 300 });
await ev(v => { __app.play(); }, s); await ticks(p, 30, true); log(await ev(() => __app.era.id + ' ' + JSON.stringify(__app.player.pos) + ' quest ' + __app.quests.tracked() + '/' + __app.quests.stepId(__app.quests.tracked())));
