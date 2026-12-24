// What is alive in the page (the game's objects AND the browser's own): node snap.js <era> [draws]
const { open, ticks, close } = require('./lib.js'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const src = require('fs').readFileSync(__dirname + '/mem.js', 'utf8'), era = process.argv[2] || 'sky', DR = +(process.argv[3] || 3); const D = step => ({ step, done: true, t: 1 });
const SAVE = eval('(() => { const era = ' + JSON.stringify(era) + ', D = step => ({ step, done: true, t: 1 }); return ' + src.slice(src.indexOf('const SAVE = ') + 13, src.indexOf('pin: null };') + 11) + '; })()');
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: s => { if (!sessionStorage.getItem('mem')) { sessionStorage.setItem('mem', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const cdp = await p.context().newCDPSession(p); console.log(era, 'loaded in', loadMs, 'ms'); for (let i = 0; i < 90 && !await p.evaluate(() => __app.audio.cooked); i++) await sleep(500);
  await p.evaluate(() => { __app.play(); }); await ticks(p, 60); for (let i = 0; i < DR; i++) await ticks(p, 1, true);
  let txt = []; cdp.on('HeapProfiler.addHeapSnapshotChunk', c => txt.push(c.chunk)); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, exposeInternals: true }); const S = JSON.parse(txt.join('')); txt = null;
  const M = S.snapshot.meta, F = M.node_fields, n = F.length, iT = F.indexOf('type'), iN = F.indexOf('name'), iS = F.indexOf('self_size'), types = M.node_types[iT], sum = {}, tot = {}; for (let i = 0; i < S.nodes.length; i += n) { const t = types[S.nodes[i + iT]], nm = S.strings[S.nodes[i + iN]].slice(0, 90), s = S.nodes[i + iS], k = t + ' | ' + nm; const q = sum[k] || (sum[k] = [0, 0]); q[0] += s; q[1]++; tot[t] = (tot[t] || 0) + s; }
  console.log(Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / 1048576).toFixed(1)).join(' | ')); console.log(Object.entries(sum).filter(([k]) => !k.startsWith('string')).sort((a, b) => b[1][0] - a[1][0]).slice(0, 45).map(([k, v]) => (v[0] / 1048576).toFixed(2).padStart(9) + ' MB ' + String(v[1]).padStart(7) + ' x  ' + k).join('\n'));
  console.log('errors', errs().length); await close(); process.exit(0);
})().catch(async e => { console.log('FAILED', e.message); try { await close(); } catch {} process.exit(1); });
