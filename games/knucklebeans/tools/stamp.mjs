// Writes files.json: which version of every script, stylesheet, model and font is the newest (a short fingerprint of what is in it).
// index.html reads it first and asks for exactly those versions, so a reload right after an update never mixes old and new files.
//   node tools/stamp.mjs           write it        (run this before every release)
//   node tools/stamp.mjs --check   only say whether it is up to date
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), files = [], sha = b => createHash('sha1').update(b).digest('hex').slice(0, 8);
const walk = d => { for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = d + '/' + f.name; if (f.isDirectory()) walk(p); else if (/\.(js|css|glb|webp)$/.test(f.name)) files.push(p); } }; for (const d of ['js', 'css', 'assets']) walk(d); files.sort();
const v = {}; for (const f of files) v[f] = sha(fs.readFileSync(path.join(ROOT, f)));
// the page's own fingerprint (taken without the fingerprint in it) stands in the page and in files.json
const PAGE = path.join(ROOT, 'index.html'), html = fs.readFileSync(PAGE, 'utf8'), bare = html.replace(/data-page="\w*"/, 'data-page=""'), page = sha(bare), html2 = bare.replace('data-page=""', 'data-page="' + page + '"');
const out = JSON.stringify({ page, v }).replace(/","/g, '",\n"') + '\n', to = path.join(ROOT, 'files.json'), old = fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : '';
if (process.argv.includes('--check')) { const ok = old === out && html === html2; console.log(ok ? 'files.json is up to date' : 'files.json is OLD: run node tools/stamp.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(to, out); if (html !== html2) fs.writeFileSync(PAGE, html2); console.log(files.length + ' files' + (old === out ? ', nothing new' : ', written'));
