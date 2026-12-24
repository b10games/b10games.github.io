// The next morning at the end of time: L.h = hour, L.day = how many mornings, L.first = nobody has been there yet, L.at = [x, z, yaw]
await ev(async ([h, day, first, at]) => {
  const A = window.__app, F = A.prog.flags, S = A.prog.end || (A.prog.end = {}); F.homecoming = 1; F.endVisited = 1; F.lastOpen = 1; delete F.lanternNight; S.done = 1; S.morning = 1; S.days = day; S.moss = S.kite = S.rain = 1; S.king = 3; delete S.small; if (first) { delete F.nextMorning; } else F.nextMorning = 1; S.kept = S.kept || {};
  const t0 = performance.now(); if (!A.eras.end) await A.buildEra('end', () => {}); if (A.era.id !== 'end') A.switchEra(A.eras.end); else A.era.activate(); A.sky.time = h; A.sky.hold = null; A.state = 'play'; A.hud.show && A.hud.show(true); window.__ms = Math.round(performance.now() - t0);
}, [L.h ?? 9, L.day ?? 3, !!L.first, L.at]);
const at = L.at || [-3.5, 296.5, -2.2]; await H.place(at[0], at[1], at[2]);
await ticks(p, 20, true);
log(JSON.stringify(await ev(() => { const A = window.__app, E = A.era, M = E.morning; return { era: E.id, name: E.name, free: E.free, ms: window.__ms, h: A.sky.time, hold: A.sky.hold, wind: A.UW, book: !!(M && M.orin.book && M.orin.book !== 1), leaves: M && M.leaves.count, grow: M && +M.grow.value.toFixed(3), tips: E.tree.tips.length, target: (A.town.talkTarget(A.player.pos) || {}).name, P: [A.player.pos.x, A.player.pos.y, A.player.pos.z].map(v => +v.toFixed(2)) }; })));
if (L.nopic !== true) await H.snap(L.name || 'morn');
