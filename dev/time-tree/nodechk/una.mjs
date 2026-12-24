const root = process.argv[2], J = `file://${root}/games/time-tree/js/game/`; const S = await import(J + 'story.js'); await import(J + 'gale_story.js');
let bad = 0, n = 0; const seen = new Set();
for (const harps of [{}, { harpdawn: 1 }, { harpdawn: 1, harpsun: 1, harpglass: 1, harpgold: 1 }, { harpdawn: 1, harpsun: 1, harpglass: 1, harpgold: 1, harpstorm: 1 }]) for (const F of [{}, { metUna: 1 }, { unaGift: 1 }, { unaGift: 1, roc: 1 }]) for (const t of [0, 6, 12, 18]) {
  const g = { t, state: 'talk', prog: { flags: { ...F }, harps, items: {} }, quests: { state: () => -1, on: () => false }, hud: { item() {} }, bus: { emit() {} }, player: { pos: { x: 0, y: 0, z: 0 } } };
  const walk = (id, path) => {
    const L = S.LINES[id]; if (!L) { bad++; console.log('no line', id, path); return; } if (path.length > 9) return; const txt = typeof L.t === 'function' ? L.t(g) : L.t; n++; if (!txt || /undefined|NaN/.test(txt)) { bad++; console.log('text?', id, txt); }
    if (!seen.has(id + txt)) { seen.add(id + txt); if (process.argv[3]) console.log(id.padEnd(10), String(txt.length).padStart(4), txt); if (txt.length > 230) { bad++; console.log('long', id, txt.length); } }
    if (L.do) L.do(g, {}); const C = (L.c || []).filter(c => !c.if || c.if(g)); if (C.length > 4) { bad++; console.log('choices', id); } for (const c of C) if (c.n) walk(c.n, [...path, c.t]); if (L.n && !L.c) walk(L.n, [...path, '>']);
  };
  walk(S.TALK.una(g), []); for (const b of S.MORE_BARKS.una(g)) if (!b) bad++;
}
console.log('lines walked', n, 'different', seen.size, 'faults', bad);
