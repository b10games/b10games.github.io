// say good evening to every guest: walk up to each, look at the prompt, press E, read it to its end
const ids = L.ids || ['vela','orin','wren','lio','skye','vesper','juno','rook','pixel','quill','cf3','cf4','byte','aegis'];
for (const id of ids) {
  const r = await ev((id) => { const A = __app, Y = A.party, o = Y[id]; if (!o) return null; const P = A.player, big = id === 'aegis'; const at = o.at && o.at.x !== undefined ? o.at : o.pos, d = big ? 3.6 : 1.5, a = big ? 1.18 : Math.atan2(150 - at.x, 882 - at.z); const x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d; P.place(x, z, Math.atan2(at.x - x, at.z - z)); A.cam.snap(P.pos, P.yaw + Math.PI); return [+at.x.toFixed(1), +at.y.toFixed(1), +at.z.toFixed(1)]; }, id);
  await ticks(p, 24); const pr = await H.prompt(); await H.key('KeyE'); await ticks(p, 40); const on = await ev(() => __app.dialogue.on + ' ' + (__app.dialogue.id || '') + ' who ' + (__app.dialogue.who && __app.dialogue.who.id)); if (L.pics && L.pics.includes(id)) { await H.through([], null).catch(() => {}); }
  if (L.shot) { await H.snap('tk_' + id, 120); }
  const seen = []; const path = await H.through([], seen); log(id, JSON.stringify(r), '|', pr, '|', on, '|', path, '|', seen.join(' // ').slice(0, 260));
}
log(JSON.stringify(await ev(() => ({ g: Object.keys(__app.prog.guests || {}).length, q: __app.prog.quests.guests, state: __app.state, hp: __app.player.hp }))));
