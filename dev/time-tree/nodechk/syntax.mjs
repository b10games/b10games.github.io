// can every script be read? one process for all of them:  node --experimental-vm-modules --no-warnings syntax.mjs <folder with games/time-tree>
import vm from 'node:vm'; import fs from 'node:fs'; import path from 'node:path';
const R = process.argv[2] + '/games/time-tree/js'; let n = 0, bad = 0; const src = {};
const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js')) { n++; const s = src[p] = fs.readFileSync(p, 'utf8'); try { new vm.SourceTextModule(s, { identifier: p, importModuleDynamically: () => {} }); } catch (e) { bad++; console.log('BAD', path.relative(R, p), e.message, (e.stack || '').split('\n')[0]); } } } }; walk(R);
// does every file that is imported exist, and does it export what is asked for?
for (const p in src) for (const m of src[p].matchAll(/^\s*(?:import|export)\s+(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s+as\s+\w+)?\s*from\s*['"](\.[^'"]+)['"]/gm)) {
  const q = path.join(path.dirname(p), m[3]); if (!(q in src)) { bad++; console.log('NO SUCH FILE', path.relative(R, p), m[3]); continue; }
  for (const x of (m[2] || '').split(',').map(t => t.trim().split(/\s+as\s+/)[0]).filter(Boolean)) if (x !== 'default') { const S = src[q], ok = new RegExp('export\\s+(?:async\\s+)?(?:const|let|var|function\\*?|class)\\s+' + x.replace('$', '\\$') + '\\b').test(S) || [...S.matchAll(/export\s*\{([^}]*)\}/g)].some(e => e[1].split(',').some(t => t.trim().split(/\s+as\s+/).pop() === x)) || [...S.matchAll(/export\s+(?:const|let)\s+([^;]*);/g)].some(e => new RegExp('(^|,)\\s*' + x + '\\s*=').test(e[1])) || /export\s*\*\s*from/.test(S); if (!ok) { bad++; console.log('NOT EXPORTED', x, 'asked by', path.relative(R, p), 'from', m[3]); } }
}
console.log(n + ' scripts, ' + bad + ' faults'); process.exit(bad ? 1 : 0);
