const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<p>x</p>'); const B = await b.newBrowserCDPSession(), evs = []; B.on('Tracing.dataCollected', d => evs.push(...d.value));
  await B.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  const r = await B.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed' }); console.log(JSON.stringify(r)); const done = new Promise(r => B.once('Tracing.tracingComplete', r)); await B.send('Tracing.end'); await done;
  const seen = {}; for (const e of evs) { const k = e.pid + ' ' + e.ph + ' ' + e.name + ' ' + Object.keys((e.args || {}).dumps || {}).join(','); seen[k] = (seen[k] || 0) + 1; } console.log(seen);
  for (const e of evs) { const d = e.args && e.args.dumps; if (d && d.allocators) { console.log(e.pid, Object.keys(d.allocators).filter(k => k.split('/').length <= 2).slice(0, 60).join(' ')); const a = d.allocators; for (const k of ['blink_gc', 'blink_gc/main', 'cppgc', 'cppgc/main', 'partition_alloc', 'v8', 'malloc']) if (a[k]) console.log('  ', k, JSON.stringify(a[k]).slice(0, 300)); } if (d && d.process_totals) console.log(e.pid, 'totals', JSON.stringify(d.process_totals).slice(0, 300)); }
  await b.close(); process.exit(0);
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
