// the film with the sunrise beside Orin, from its own beginning: L.h = hour before, L.at = [seconds], sheet by hand
const at = L.at || [1, 4, 7, 10]; let t = 0;
if (L.go !== false) await ev(([h]) => { const A = __app, H = A.era.morning.orin; if (A.director) { A.director.finish && A.director.finish(true); } if (H.seat) H.standUp(true); A.state = 'play'; A.sky.frozen = false; A.sky.time = h; A.hud.show(true); H.sunrise(); window.__t0 = 0; }, [L.h ?? 4.3]);
t = await ev(() => __app.director ? __app.director.t : -1);
for (const x of at) { const n = Math.max(1, Math.round((x - t) * 60)); if (x > t) { await ticks(p, n - 1); t = await ev(() => __app.director ? __app.director.t : -1); } await H.snap('ms_' + String(Math.round(x * 10)).padStart(4, '0')); t = await ev(() => __app.director ? __app.director.t : -1); if (t < 0) { log('film over'); break; } }
log(JSON.stringify(await ev(() => { const A = __app, D = A.director; return { t: D && +D.t.toFixed(2), total: D && +D.total.toFixed(1), h: +A.sky.time.toFixed(2), open: A.era.portal.open, state: A.state }; })));
