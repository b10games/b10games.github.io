// where people and places are: L.era
if (await ev(() => __app.era.id) !== L.era) await H.goEra(L.era);
log(await ev(() => { const A = __app, S = A.era.sys.town && A.era.sys.town.spots || {}; const o = {}; for (const k in S) { const s = S[k]; if (s && s.x !== undefined) o[k] = [Math.round(s.x * 10) / 10, Math.round(s.z * 10) / 10, s.ry === undefined ? '' : Math.round(s.ry * 100) / 100].join(','); } const t = A.era.sys.town; return JSON.stringify({ towns: t && t.towns ? t.towns.length : 0, o, tree: [A.era.tree.x, A.era.tree.gy, A.era.tree.z] }); }));
