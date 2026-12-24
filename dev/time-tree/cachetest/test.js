// a server that behaves like GitHub Pages (files may be kept for ten minutes): does a reload after an update run only new files?
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { execFileSync } = require('child_process'), crypto = require('crypto');
const G = process.argv[2], D = path.join(__dirname, 'site');
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(D, f)), { recursive: true }); fs.writeFileSync(path.join(D, f), s); };
const version = n => {
  put('js/main.js', `import { a } from './deep/a.js'; import * as THREE from 'three';\nconst w = new Worker(new URL('./w.js', import.meta.url), { type: 'module' }); w.onmessage = async e => { const k = await import('./late.js'); document.title = 'main${n} ' + a + ' ' + e.data + ' ' + k.late + ' css' + getComputedStyle(document.body).getPropertyValue('--v').trim() + ' three' + THREE.REV + ' html' + document.body.dataset.n; };\nw.postMessage(1);\n`);
  put('js/deep/a.js', `import { c } from '../c.js';\nexport const a = 'a${n} ' + c;\n`); put('js/c.js', `export const c = 'c${n}';\n`); put('js/late.js', `export const late = 'late${n}';\n`);
  put('js/w.js', `import { b } from './b.js';\nonmessage = () => postMessage('w${n} ' + b);\n`); put('js/b.js', `import { q } from './deep/q.js';\nexport const b = 'b${n} ' + q;\n`); put('js/deep/q.js', `export const q = 'q${n}';\n`);
  put('css/ui.css', `body { --v: ${n}; background: #123; }`); put('js/same.js', 'export const same = 1;');
  put('index.html', fs.readFileSync(G + '/index.html', 'utf8').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, 'http://localhost:8799/three/').replace('<body>', '<body data-n="' + n + '">')); put('three/build/three.module.js', 'export const REV = 170;');
  put('tools/stamp.mjs', fs.readFileSync(G + '/tools/stamp.mjs', 'utf8')); execFileSync('node', [D + '/tools/stamp.mjs']);
};
(async () => {
  fs.rmSync(D, { recursive: true, force: true }); let hits = [];
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(D, u === '/' ? 'index.html' : u); hits.push(q.url + (q.headers['if-none-match'] ? ' (asks)' : '')); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f), tag = '"' + crypto.createHash('md5').update(b).digest('hex') + '"', h = { 'content-type': MIME[path.extname(f)] || 'text/plain', 'cache-control': 'max-age=600', etag: tag, vary: 'Accept-Encoding' }; if (q.headers['if-none-match'] === tag) { r.writeHead(304, h); return r.end(); } r.writeHead(200, h); r.end(b); }).listen(8799);
  const b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  const see = async (name) => { try { await p.waitForFunction(() => /^main\d/.test(document.title), null, { timeout: 8000 }); } catch (e) { errs.push('no title: ' + await p.title()); } await p.waitForTimeout(300); const t = await p.title(), css = await p.evaluate(() => getComputedStyle(document.body).getPropertyValue('--v') + ' sheets ' + document.querySelectorAll('link[rel=stylesheet][href*=ui]').length); console.log(name.padEnd(34), t, '| css now', css, '| asked the server for', hits.length, 'files'); if (process.argv[3]) console.log('   ' + hits.join('\n   ')); hits = []; return t; };
  version(1); const pages = []; p.on('framenavigated', () => pages.push(1)); await p.goto('http://localhost:8799/'); await see('first visit'); await p.reload(); await see('reload, nothing new');
  version(2); await p.reload(); const t2 = await see('reload after an update'); version(3); await p.goto('about:blank'); await p.goto('http://localhost:8799/'); const t3 = await see('a link to it after an update');
  fs.rmSync(D + '/files.json'); await p.reload(); await see('without files.json');
  const bad = [t2, t3].map((t, i) => t.replace(/three170/, '').match(/\d+/g).some(d => d !== String(i + 2))); console.log(bad.some(q => q) ? 'OLD FILES WERE USED' : 'only new files each time', '| errors', errs.length, errs.join('\n').slice(0, 600)); await b.close(); s.close();
})();
