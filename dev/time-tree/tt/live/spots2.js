// the places of every town of an age that has more than one (sky, city)
if (await ev(() => __app.era.id) !== L.era) await H.goEra(L.era);
log(await ev(() => { const t = __app.era.sys.town, r = (v) => Math.round(v * 10) / 10; return (t.towns || [t]).filter(T => T.plan).map(T => { const o = {}; for (const k in T.spots) { const s = T.spots[k]; if (s && s.x !== undefined) o[k] = [r(s.x), r(__app.era.groundAt(s.x, s.z)), r(s.z), s.ry === undefined ? '' : r(s.ry)].join(','); } return JSON.stringify({ c: [T.plan.CX, T.plan.CZ], ids: T.people.map(v => v.id).join(' '), o }); }).join("\n"); }));
