// the story is over, it is an ordinary day: walk up to people in Mossbrook, read what they say the first time and after that
await ev(async () => {
  const A = __app, hh = await import('./js/world/heart.js'); if (A.party) A.party.end(true); A.director = null; A.state = 'play'; A.homing = null; delete A.prog.flags.lanternNight; Object.assign(A.prog.flags, { homecoming: 1 }); A.prog.end = Object.assign(A.prog.end || {}, { done: 1 });
  for (const q of ['evening', 'lastdoor']) A.prog.quests[q] = { step: 9, done: true }; const E = A.eras.forest; if (A.era !== E) A.switchEra(E); hh.syncHearts(A); A.sky.frozen = false; A.sky.hold = null; A.sky.time = L_hour(); A.town.hour = -1; A.player.lock = 0; A.quests.refresh();
  function L_hour() { return 11; }
});
await ticks(p, 30);
const ids = L.ids || ['rowan', 'juni', 'bramble', 'marigold', 'fennick', 'hazel', 'oswin', 'thistle', 'pip', 'posy'];
for (const id of ids) for (let k = 0; k < (L.times || 2); k++) {
  const r = await ev((id) => { const A = __app, v = A.town.find(id); if (!v) return null; const P = A.player, a = v.yaw, x = v.pos.x + Math.sin(a) * 1.4, z = v.pos.z + Math.cos(a) * 1.4; P.place(x, z, a + Math.PI); A.cam.snap(P.pos, P.yaw + Math.PI); return [+v.pos.x.toFixed(1), +v.pos.z.toFixed(1), v.act, v.hidden === true]; }, id);
  await ticks(p, 8); const pr = await H.prompt(); await H.key('KeyE'); await ticks(p, 30); if (L.shot && k === 0) await H.snap('aw_' + id, 90);
  const seen = []; const path = await H.through(L.pick || [], seen); log(id, JSON.stringify(r), '|', pr, '|', path, '|', seen.join(' // ').slice(0, 420));
}
log(JSON.stringify(await ev(() => ({ state: __app.state, aw: Object.keys(__app.prog.flags).filter(k => k.startsWith('aw_')).length }))));
