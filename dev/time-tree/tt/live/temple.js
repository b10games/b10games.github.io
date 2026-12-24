// pictures of the temple's rock and the Keepers' Stair: L.tp = names (empty: all), L.th hour
const V = { front: [[222, 330, -560], [217, 336, -620]], foot: [[214, 323.5, -583], [216, 331, -612]], turn: [[224, 330, -592], [208, 334, -616]], along: [[197, 345, -606], [204, 341, -628]], top: [[196, 362, -662], [214, 350, -640]], above: [[190, 392, -600], [216, 338, -626]], last: [[205, 353.5, -657], [219, 352, -640]], far: [[150, 352, -520], [225, 340, -632]], isle: [[70, 372, -560], [225, 325, -640]] };
await ev(() => { const P = __app.player; P.falling = false; P.place(217, -588, Math.PI); P.hp = P.maxHp; __app.cam.snap(P.pos, 0); }); await ticks(p, 6);
for (const n of (L.tp && L.tp.length ? L.tp : Object.keys(V))) { const [e, t] = V[n]; await ev(([e, t, h]) => { const A = __app; A.setTime(h, true); A.look(e[0], e[1], e[2], t[0], t[1], t[2]); }, [e, t, L.th || 10]); await ticks(p, 24, true); await H.snap('tp_' + n); }
await ev(() => { __app.state = 'play'; });
