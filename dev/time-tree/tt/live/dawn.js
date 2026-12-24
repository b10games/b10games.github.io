// the night ends: the guests go home
const st = () => ev(() => { const A = __app, Y = A.party; return JSON.stringify({ state: A.state, t: +A.sky.time.toFixed(2), len: Math.round(A.sky.dayLen), party: !!Y, on: Y && Y.on, leaving: Y && Y.leaving, left: Y && +(Y.left || 0).toFixed(1), n: Y ? Y.list.length : 0, lights: Y ? Y.lights.length : 0, flag: A.prog.flags.lanternNight || 0, things: A.town.things.map(t => t.id).join(','), people: A.town.people.length, kids: A.eras.forest.scene.children.length }); });
await ev(() => { const A = __app; A.sky.time = 4.86; A.player.place(150, 893, Math.PI); A.cam.snap(A.player.pos, 0); }); await ticks(p, 20); log(await st()); await H.snap('d0');
await ev(() => { __app.sky.time = 4.91; }); await ticks(p, 20); log(await st(), await H.toast());
for (const [n, s] of [['d1', 4], ['d2', 6], ['d3', 8], ['d4', 8], ['d5', 8]]) { await H.run(s); await H.snap(n); log(await st()); }
