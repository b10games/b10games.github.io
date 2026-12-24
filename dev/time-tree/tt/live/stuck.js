// one day: every place where somebody cannot get on   (L.hours, L.from)
const r = await ev(({ hours, from }) => {
  const A = __app, T = A.town.towns ? A.town.towns[L_i()] : A.town, C = T.plan, t0 = A.sky.time, dt = 1 / 15, P = { x: C.CX, y: 28, z: C.CZ + 9 }, S = [T.strike, T.dig, T.say]; T.strike = T.dig = T.say = () => {};
  function L_i() { return 0; }
  A.sky.time = from ?? 6; T.hour = -1; const n = Math.round(hours * 60 / dt), last = {}, L = {}; for (const v of T.people) last[v.id] = 0;
  for (let i = 0; i < n; i++) { A.sky.time = (A.sky.time + dt / 60) % 24; T.update(dt, P, 0, A.camera, null); for (const v of T.people) { const t = v.tries || 0; if (t > last[v.id]) { const near = T.cols.near(v.pos.x, v.pos.z, []).filter(c => c !== v.col && !(c.npc && c.npc.inside)).map(c => { const d = Math.hypot(c.x - v.pos.x, c.z - v.pos.z); return [d, c.npc ? 'npc:' + c.npc.id : c.kind + '(' + c.x.toFixed(1) + ',' + c.z.toFixed(1) + ' r' + (c.r || c.hx || 0).toFixed(1) + ')']; }).sort((a, b) => a[0] - b[0])[0]; const g = v.path && v.path[v.path.length > 1 && t ? 1 : 0] || [0, 0], k = v.pos.x.toFixed(0) + ',' + v.pos.z.toFixed(0) + ' -> ' + g[0].toFixed(0) + ',' + g[1].toFixed(0) + ' by ' + (near ? near[1] : '-'); (L[k] = L[k] || {})[v.id] = (L[k][v.id] || 0) + 1; } last[v.id] = t; } }
  A.sky.time = t0; [T.strike, T.dig, T.say] = S; T.hour = -1; return Object.entries(L).map(([k, o]) => k + '  ' + JSON.stringify(o));
}, { hours: L.hours || 24, from: L.from }); log(r.length + ' places\n' + r.join('\n'));
