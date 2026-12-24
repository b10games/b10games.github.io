// What a page's memory is made of, asked of Chromium itself: node dump.js <era> [ticks] [draws] [key]
const { open, ticks, close } = require('./lib.js'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const src = require('fs').readFileSync(__dirname + '/mem.js', 'utf8'), era = process.argv[2] || 'sky', N = +(process.argv[3] || 900), DR = +(process.argv[4] || 10), KEY = process.argv[5]; const D = step => ({ step, done: true, t: 1 });
const SAVE = eval('(() => { const era = ' + JSON.stringify(era) + ', D = step => ({ step, done: true, t: 1 }); return ' + src.slice(src.indexOf('const SAVE = ') + 13, src.indexOf('pin: null };') + 11) + '; })()');
(async () => {
  const { b, p, errs, loadMs } = await open({ query: '?q=medium', init: s => { if (!sessionStorage.getItem('mem')) { sessionStorage.setItem('mem', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const cdp = await p.context().newCDPSession(p), B = await b.newBrowserCDPSession(); console.log(era, 'loaded in', loadMs, 'ms');
  const dump = async (t) => {
    const evs = []; const on = d => evs.push(...d.value); B.on('Tracing.dataCollected', on);
    await B.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
    const rd = await B.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed' }); if (!rd.success) console.log('(the report of ' + t + ' is not whole)'); const done = new Promise(r => B.once('Tracing.tracingComplete', r)); await B.send('Tracing.end'); await done; B.off('Tracing.dataCollected', on);
    const per = {}; for (const e of evs) { const d = e.args && e.args.dumps; if (!d) continue; const q = per[e.pid] || (per[e.pid] = { a: {}, rss: 0 }); if (d.process_totals) q.rss = parseInt(d.process_totals.private_footprint_bytes, 16); if (d.allocators) for (const k in d.allocators) { const at = d.allocators[k].attrs || {}, s = at.size || at.effective_size; if (s && s.units === 'bytes') q.a[k] = (q.a[k] || 0) + parseInt(s.value, 16); } }
    let best = null; for (const id in per) if (Object.keys(per[id].a).some(k => k.startsWith('blink_gc')) && (!best || per[id].rss > best.rss)) best = per[id];
    console.log('### ' + t + ': program ' + Math.round((best || {}).rss / 1048576) + ' MB'); if (!best) { console.log(Object.keys(per), evs.length); return; }
    const L = Object.entries(best.a).map(([k, v]) => [k.replace(/0x[0-9a-f]+/g, '#'), v / 1048576]), sum = {}; for (const [k, v] of L) { const q = k.split('/'); if (q.length <= 3) sum[k] = (sum[k] || 0) + v; } console.log('   ' + Object.entries(sum).filter(v => v[1] > 12).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' | '));
  };
  // (the sound worker must be done first: it can't answer while it works)
  for (let i = 0; i < 90 && !await p.evaluate(() => __app.audio.cooked); i++) await sleep(500);
  await dump('loaded'); await p.evaluate(() => __app.play()); for (let i = 0; i < N; i += 15) await ticks(p, 15); await dump('after ' + N + ' ticks'); await cdp.send('HeapProfiler.collectGarbage'); await dump('clean-up');
  if (DR) { for (let k = 0; k < DR; k++) await ticks(p, 1, true); await dump('drawn ' + DR); await cdp.send('HeapProfiler.collectGarbage'); await dump('clean-up'); await p.screenshot({ path: '/dev/null', type: 'png' }).catch(() => {}); await dump('one screenshot'); }
  console.log('errors', errs().length, JSON.stringify(errs().slice(0, 3)).slice(0, 400)); await close(); process.exit(0);
})().catch(async e => { console.log('FAILED', e.message); try { await close(); } catch {} process.exit(1); });
