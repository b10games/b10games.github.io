// walk through a talk with the Mayor: L.tk = { pick: [choice, …], shots: true, name }, a picture of every line
const T = L.tk, names = []; let n = 0, picks = (T.pick || []).slice();
for (let i = 0; i < (T.max || 40); i++) {
  const s = await ev(() => { const a = window.__app, D = a.dialogue; if (!D.on) return null; for (let k = 0; k < 60 && D.typing; k++) a.tick(1 / 20, false); for (let k = 0; k < 14; k++) a.tick(1 / 30, false); a.tick(1 / 30, true); return { id: D.id, t: D.plain, c: D.choices.map(c => (typeof c.t === 'function' ? c.t(a) : c.t)), h: D.el.offsetHeight }; });
  if (!s) break; log(s.id + ' | ' + s.t + (s.c.length ? '\n      > ' + s.c.join('  /  ') : '')); if (T.shots && (T.every ? n % T.every === 0 : true)) { const q = `${T.name || 'tk'}_${String(n).padStart(2, '0')}`; await H.snap(q); names.push('lv_f_' + q); } n++;
  await ev(([c]) => { const a = window.__app, D = a.dialogue; if (D.choices.length) D.pick(Math.min(c, D.choices.length - 1)); else D.next(); a.tick(1 / 30, false); }, [D0(s)]);
}
function D0(s) { return s.c.length ? (picks.length ? picks.shift() : 0) : 0; }
log(JSON.stringify(await ev(() => { const a = window.__app; return { state: a.state, at: a.lake.at, mode: a.lake.mayor && a.lake.mayor.mode, q: a.quests.stepId('glimmer'), chain: a.quests.stepId('chain') }; }))); log('FILES ' + names.join(' '));
