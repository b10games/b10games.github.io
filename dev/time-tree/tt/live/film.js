// one film of Lantern Night from its own beginning: L.film = [file, function], L.at = seconds of that film (L.go = false: go on with the one that runs)
if (L.go !== false) await ev(async ([file, fn]) => {
  const A = __app, lp = await import('./js/game/lantern_party.js'), hh = await import('./js/world/heart.js'), m = await import(file), hc = await import('./js/game/homecoming.js');
  A.director = null; A.state = 'play'; A.prog.end = Object.assign(A.prog.end || {}, { done: 1 }); A.prog.flags.lanternNight = 1; A.prog.flags.homecoming = 0; A.prog.flags.nimbus = 1;
  const E = A.eras.forest; if (A.era !== E) A.switchEra(E); hh.heartIn(E, true); E.setDim(0); hc.clock(A, 20.5); if (!A.party) { const p = new lp.Party(A); await p.build(); }
  A.homing = { app: A, skip: false, party: A.party }; hc.hero(A, 176, 912); if (!A.party.on) A.party.begin(); A.party.glow = 13; window.__next = 0; m[fn](A, A.party, () => { window.__next = 1; }, A.homing);
}, L.film);
const files = [], t0 = Date.now();
for (const t of L.at) { for (let i = 0; i < 900; i++) { const d = await ev(() => __app.director ? __app.director.t : 1e9); if (d >= t - 0.001) break; await ticks(p, Math.max(1, Math.min(12, Math.ceil((t - d) * 60)))); } await p.waitForTimeout(100); const n = 'ln_' + String(Math.round(t * 10)).padStart(4, '0'); await H.snap(n); files.push('lv_f_' + n); }
log('FILES ' + files.join(' ') + ' | ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s | next ' + (await ev(() => window.__next)) + ' film t ' + (await ev(() => __app.director ? __app.director.t.toFixed(1) + '/' + __app.director.total : 'none')));
