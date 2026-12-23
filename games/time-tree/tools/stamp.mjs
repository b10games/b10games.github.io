// Writes files.json: which version of every script and stylesheet is the newest (a short fingerprint of what is in it).
// index.html reads it first and asks for exactly those versions, so a reload right after an update never runs old files.
//   node tools/stamp.mjs           write it        (run this before every release)
//   node tools/stamp.mjs --check   only say whether it is up to date
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), files = [];
const walk = d => { for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = d + '/' + f.name; if (f.isDirectory()) walk(p); else if (/\.(js|css)$/.test(f.name)) files.push(p); } };
walk('js'); walk('css'); files.sort();
const v = {}; for (const f of files) v[f] = createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
// everything the background workers load themselves (the page's list of versions does not reach them)
const workers = new Set(), follow = f => { if (workers.has(f)) return; workers.add(f); const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)\b[^;]*?from\s*['"](\.[^'"]+)['"]/gm)) follow(path.posix.join(path.posix.dirname(f), m[1])); };
for (const f of files) if (f.endsWith('.js')) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/new Worker\(new URL\('(\.[^']+)'/g)) follow(path.posix.join(path.posix.dirname(f), m[1]));
// the page's own fingerprint (taken without the fingerprint in it) stands in the page and in files.json
const PAGE = path.join(ROOT, 'index.html'), html = fs.readFileSync(PAGE, 'utf8'), bare = html.replace(/data-page="\w*"/, 'data-page=""'), page = createHash('sha1').update(bare).digest('hex').slice(0, 8), html2 = bare.replace('data-page=""', 'data-page="' + page + '"');
const out = JSON.stringify({ page, v, workers: [...workers].sort() }, null, 0).replace(/","/g, '",\n"') + '\n', to = path.join(ROOT, 'files.json');
const old = fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : '';
if (process.argv.includes('--check')) { const ok = old === out && html === html2; console.log(ok ? 'files.json is up to date' : 'files.json is OLD: run node tools/stamp.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(to, out); if (html !== html2) fs.writeFileSync(PAGE, html2);
console.log(files.length + ' files, ' + workers.size + ' of them for the workers' + (old === out ? ', nothing new' : ', written'));
