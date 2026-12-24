// do two kitchens make a sound with the same name?
const R = process.argv[2] + '/games/time-tree/js/audio/', fs = await import('node:fs'); const seen = {}; let bad = 0;
for (const f of fs.readdirSync(R).filter(f => f.startsWith('kitchen'))) { const s = fs.readFileSync(R + f, 'utf8'); for (const m of s.matchAll(/^ {2,4}([a-zA-Z_]\w*): \(r(?:, v)?\) =>/gm)) { if (seen[m[1]] && seen[m[1]] !== f) { console.log('TWICE', m[1], seen[m[1]], f); bad++; } seen[m[1]] = f; } }
console.log('names', Object.keys(seen).length, 'twice', bad);
// every sound that a hook plays exists, and has a loudness
const K = await import(R + 'kitchen.js'), all = new Set([...K.NAMES, ...Object.values(K.LATER).flat()]); const s = fs.readFileSync(R + 'king_audio.js', 'utf8'); for (const m of s.matchAll(/play\('(\w+)'/g)) if (!all.has(m[1])) console.log('NO SUCH SOUND', m[1]); for (const m of s.matchAll(/'(echo\w+|quill\w+|cloak\w+)'/g)) if (!all.has(m[1])) console.log('NO SUCH SOUND', m[1]);
