// The real game, kept open: node live.js <name> [save json file] — it waits for little programs in live/<name>/ (written by lv.sh)
// and runs them one after another, so that a new camera or a changed film can be tried in seconds instead of minutes.
// Each program is the body of `async (p, H, ev, L) => { … }`; what it logs goes to <n>.out
const { open, ticks, close } = require('./lib.js'); const fs = require('fs'), path = require('path'), sleep = ms => new Promise(r => setTimeout(r, ms));
const name = process.argv[2] || 'a', dir = path.join(__dirname, 'live', name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const init = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : null;
  const o = { query: '?q=' + (process.env.Q || 'medium'), w: +(process.env.W || 1280), h: +(process.env.HH || 720) }; if (init) { o.init = s => { if (!sessionStorage.getItem('live')) { sessionStorage.setItem('live', 1); localStorage.setItem('tt_save_v1', s); } }; o.initArg = init; }
  const { p, errs, loadMs, logs } = await open(o), H = require('./help')(p, { pre: 'lv_' + name + '_' }), ev = (f, a) => p.evaluate(f, a);
  await ev(() => { __app.play(); __app.save = () => {}; }); await H.settle(2); fs.writeFileSync(path.join(dir, 'ready'), 'loaded in ' + loadMs + ' ms\n'); let n = 1, last = 0; const L = {};
  for (let idle = 0; idle < 60 * 60 * 5;) {
    const f = path.join(dir, n + '.js'); if (!fs.existsSync(f)) { await sleep(200); idle++; continue; } idle = 0; const out = [], log = (...a) => out.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); const src = fs.readFileSync(f, 'utf8'); if (src.trim() === 'quit') break;
    const t0 = Date.now(), con = console.log; console.log = log;
    try { const fn = new Function('p', 'H', 'ev', 'L', 'ticks', 'sleep', 'log', 'require', 'return (async () => {' + src + '\n})()'); const r = await fn(p, H, ev, L, ticks, sleep, log, require); if (r !== undefined) log(r); } catch (e) { log('FAILED ' + (e.stack || e.message).split('\n').slice(0, 6).join('\n')); }
    console.log = con; const E = errs(); if (E.length > last) { log('ERRORS ' + JSON.stringify(E.slice(last, last + 4))); last = E.length; } log('(' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); fs.writeFileSync(path.join(dir, n + '.tmp'), out.join('\n') + '\n'); fs.renameSync(path.join(dir, n + '.tmp'), path.join(dir, n + '.out')); n++;
  }
  await close(); process.exit(0);
})().catch(async e => { fs.writeFileSync(path.join(dir, 'ready'), 'FAILED ' + e.stack); try { await close(); } catch {} process.exit(1); });
