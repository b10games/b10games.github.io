// Test helper: opens pages of this repo in a browser, three.js and PeerJS come from a local copy.
//   import { page, close, OUT } from './lib.mjs'
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
let chromium; try { ({ chromium } = req('playwright')); } catch (e) { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }
export const ROOT = process.env.KB_ROOT || path.resolve(here, '../../..'), VENDOR = process.env.KB_VENDOR || '/tmp/claude-0/s/796632787297/scratchpad/kb/vendor', BASE = 'http://localhost:8794/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
let browser = null;
export async function getBrowser() { return browser || (browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(process.env.KB_ARGS || '').split(' ').filter(Boolean)] })); }
export async function close() { if (browser) await browser.close(); browser = null; }
const file = (r, f, root) => { if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' }); return r.fulfill({ status: 200, contentType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } }); };
/** o: w, h, dpr, init(fn), initArg, scripts [text], expose {name: fn}, map (a map that is not in the list yet), only [ids of enemies and bosses to load instead of all] */
export async function page(url, o = {}) {
  const b = await getBrowser(), ctx = await b.newContext({ viewport: { width: o.w || 1280, height: o.h || 720 }, deviceScaleFactor: o.dpr || 1 }), p = await ctx.newPage(), errs = [], logs = [];
  p.setDefaultTimeout(180000);
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message))); p.on('console', m => { (m.type() === 'error' ? errs : logs).push((m.type() === 'error' ? 'console: ' : '') + m.text()); });
  for (const k in o.expose || {}) await p.exposeFunction(k, o.expose[k]);
  for (const s of o.scripts || []) await p.addInitScript(s);
  if (o.init) await p.addInitScript(o.init, o.initArg); if (o.map || o.only) await p.addInitScript(([m, l]) => { if (m) window.KB_DEV = [m]; if (l) window.KB_ONLY = l; }, [o.map, o.only]);
  await p.route(/^https?:\/\//, r => {
    const u = r.request().url(), q = decodeURIComponent(u.split(/[?#]/)[0]);
    if (q.startsWith(BASE)) return file(r, path.join(ROOT, q.slice(BASE.length)), ROOT);
    let m = q.match(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)$/); if (m) return file(r, path.join(VENDOR, 'node_modules/three', m[1]), VENDOR);
    return r.abort();
  });
  await p.goto(BASE + url);
  return { p, ctx, logs, errs: () => errs.filter(e => !/GPU stall|ERR_FAILED|net::ERR|Failed to load resource/.test(e)) };
}
