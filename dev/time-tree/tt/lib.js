// Test helper for Time Tree: serves the repo, three.js from the local copy, and opens the game page.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT || '/home/user/b10games.github.io', BASE = 'http://localhost:8793/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const OUT = path.join(__dirname, 'out') + '/';
const THREE = path.join(__dirname, '..', 'vendor', 'node_modules', 'three');
let browser = null;
async function getBrowser() { return browser || (browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })); }
async function open(o = {}) {
  const b = await getBrowser();
  const ctx = await b.newContext({ viewport: { width: o.w || 1280, height: o.h || 720 }, deviceScaleFactor: o.dpr || 1 });
  const p = await ctx.newPage(); const errs = [], logs = [];
  p.setDefaultTimeout(150000);   // (software rendering on a busy machine: a screenshot can take a while)
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); else logs.push(m.text()); });
  await p.addInitScript(([noLoop]) => { if (noLoop) window.__noLoop = true; }, [o.noLoop !== false]);
  // (this browser has no real mouse: with the pointer locked it sends itself thousands of made-up mouse moves in every
  // frame, which costs a second and tens of MB each time. The lock is only acted here; REAL_LOCK=1 uses the browser's own.)
  if (!process.env.REAL_LOCK) await p.addInitScript(() => {
    let el = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return el; } });
    Element.prototype.requestPointerLock = function () { return new Promise(r => setTimeout(() => { if (el !== this) { el = this; tell(); } r(); }, 0)); };
    Document.prototype.exitPointerLock = function () { setTimeout(() => { if (el) { el = null; tell(); } }, 0); };
  });
  if (o.init) await p.addInitScript(o.init, o.initArg);
  await p.route(/^http:\/\/localhost:8793\//, r => {
    const u = r.request().url().slice(BASE.length).split(/[?#]/)[0];
    const f = path.join(ROOT, decodeURIComponent(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, r => {
    const u = r.request().url().replace(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, '').split(/[?#]/)[0];
    const f = path.join(THREE, u);
    if (!f.startsWith(THREE) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } });
  });
  await p.route(/fonts\.googleapis|fonts\.gstatic|googletagmanager|google-analytics/, r => r.abort());
  const t0 = Date.now();
  await p.goto(BASE + 'games/time-tree/index.html' + (o.query || ''));
  try { await p.waitForFunction(() => (window.__app && window.__app.ready) || document.getElementById('err').textContent.length > 0, null, { timeout: o.timeout || 240000 }); }
  catch (e) { console.log('NOT READY. errors:\n' + errs.join('\n') + '\nlogs:\n' + logs.slice(-10).join('\n')); throw e; }
  const loadMs = Date.now() - t0;
  const err = await p.evaluate(() => document.getElementById('err').textContent);
  if (err) errs.push('ui: ' + err);
  return { b, ctx, p, loadMs, logs, errs: () => errs.filter(e => !/GPU stall|ERR_FAILED|net::ERR|Failed to load resource/.test(e)) };
}
async function ticks(p, n, draw = false) { await p.evaluate(([n, draw]) => { for (let i = 0; i < n; i++) __app.tick(1 / 60, draw && i === n - 1); }, [n, draw]); }
async function close() { if (browser) await browser.close(); browser = null; }
module.exports = { open, ticks, close, OUT, ROOT };
