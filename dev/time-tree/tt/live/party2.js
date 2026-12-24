// a fresh party in free play: L.go2 = what to do ('byte','nim','photo','juno')
await ev(async () => {
  const A = __app, lp = await import('./js/game/lantern_party.js'), hh = await import('./js/world/heart.js'), hc = await import('./js/game/homecoming.js'), fe = await import('./js/game/free_evening.js');
  A.director = null; A.state = 'play'; Object.assign(A.prog.flags, { lanternNight: 1, nimbus: 1, homecoming: 1 }); A.prog.end = Object.assign(A.prog.end || {}, { done: 1 }); for (const q of ['evening', 'lastdoor']) A.prog.quests[q] = { step: 9, done: true };
  const E = A.eras.forest; if (A.era !== E) A.switchEra(E); hh.syncHearts(A); if (!A.party) { const p = new lp.Party(A); await p.build(); } A.party.begin(); A.party.sky.go(60); A.sky.frozen = false; A.sky.hold = null; A.sky.time = 21; A.town.hour = -1; fe.free(A); A.homing = null; A.quests.refresh();
});
await ticks(p, 30); log('party', await ev(() => !!__app.party.on + ' ' + __app.party.town.things.map(t => t.id).join(',')));
