// prints dialogue lines as they stand: node … nodechk/idles.mjs <root> id id …
const root = process.argv[2], ids = process.argv.slice(3), G = root + '/games/time-tree/js/game/';
const S = await import(G + 'story.js'); for (const f of ['sky_story.js', 'city_talk.js', 'arms_story.js', 'roc_story.js', 'nimbus_story.js', 'pearl_story.js', 'ribbon_story.js', 'vault_story.js', 'end_story.js']) { try { await import(G + f); } catch (e) { console.log('!', f, String(e).slice(0, 160)); } }
const src = v => typeof v === 'function' ? v.toString().slice(0, 700) : JSON.stringify(v);
for (const id of ids) { const L = S.LINES[id]; if (!L) { console.log(id, '-- none; TALK:', S.TALK[id] ? S.TALK[id].toString().slice(0, 500) : 'none'); continue; } console.log('\n' + id + (L.s ? ' (' + L.s + ')' : '') + (L.n ? ' → ' + src(L.n) : '') + '\n  t: ' + src(L.t) + (L.c ? '\n  c: ' + L.c.map(c => src(c.t) + '→' + src(c.n) + (c.if ? ' [if ' + src(c.if) + ']' : '')).join(' | ') : '')); }
