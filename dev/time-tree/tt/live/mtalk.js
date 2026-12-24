// talk to Orin in his chair: L.stand = [x, z] seen from the chair, L.picks = answers (0-based) one after the other, L.pics = which steps to photograph, L.tag
const st = L.stand || [0.25, 2.1], tag = L.tag || 'mt';
await ev(([x, z]) => { const A = __app, H = A.era.morning.orin; if (H.seat) H.standUp(true); if (A.dialogue.on) A.dialogue.close(); const q = H.ch(x, 0, z), s = H.sit; A.state = 'play'; A.player.lock = 0; A.player.place(q.x, q.z, Math.atan2(s.x - q.x, s.z - q.z)); A.cam.snap(A.player.pos, A.player.yaw + Math.PI); }, st);
await ticks(p, 24, true); log('prompt: ' + await H.prompt());
await H.key('KeyE'); await ticks(p, 30, true);
for (let i = 0; i < (L.picks || []).length; i++) {
  const d = await ev(() => { const D = __app.dialogue; if (!D.on) return null; D.finishTyping(); return { id: D.id, name: (document.querySelector('#dlg .name, #dialogue .name') || {}).textContent, text: D.plain || (D.line && D.line.t), ch: (D.choices || []).map(c => typeof c.t === 'function' ? c.t(__app) : c.t) }; });
  if (!d) { log('(closed) ' + await ev(() => __app.state)); break; } log(d.id + ': ' + d.text + '\n    ' + d.ch.map((c, k) => (k + 1) + ' ' + c).join(' | ')); await ticks(p, 20, true); if ((L.pics || []).includes(i)) await H.snap(tag + i);
  await ev((k) => { const D = __app.dialogue; if (D.choices && D.choices.length) D.pick(k); else D.next(); }, L.picks[i]); await ticks(p, 12, true);
}
log(JSON.stringify(await ev(() => { const A = __app; return { state: A.state, film: !!A.director, seat: !!A.era.morning.orin.seat, tea: A.quests.state('tea'), book: A.prog.items.emptybook || 0, h: +A.sky.time.toFixed(2) }; })));
