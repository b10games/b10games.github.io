// pictures of the broken bridge to the Rook Gate (Sky Isles): L.bb = list of names (all when empty), L.bh = hour
const V = { behind: [[-766, 139, 216], [-806, 160, 192]], side: [[-797, 163, 248], [-809, 162, 190]], down: [[-846, 216, 178], [-800, 143, 195]], arrow: [[-784, 135.2, 206], [-792, 132.4, 197]], end: [[-835, 209, 199], [-827, 204, 185]], far: [[-700, 150, 236], [-820, 172, 190]] };
await ev(h => { __app.setTime(h, true); }, L.bh || 10.5);
for (const n of (L.bb && L.bb.length ? L.bb : Object.keys(V))) { await ev(([e, t]) => __app.look(...e, ...t), V[n]); await ticks(p, 30); await H.snap('bb_' + n); }
await ev(() => { __app.state = 'play'; }); log('ok');
