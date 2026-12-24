// Burdock in the real forest: L.b = { at: [x, z, yaw], do: [[key, from, to]…], t: seconds, every: seconds, name, side }
const B = L.b; const app = await ev(([B]) => {
  const a = window.__app, P = a.player, R = a.riding, b = R.beetle.b; a.state = 'play'; a.prog.flags.burdock = 1; a.prog.flags.rodeBurdock = B.tip ? 0 : 1; a.prog.steed = 'burdock'; if (B.hour !== undefined) a.setTime(B.hour, true); if (P.ride) P.ride.dismount(true);
  if (B.at) { P.place(B.at[0] + Math.cos(B.at[2]) * 3, B.at[1] - Math.sin(B.at[2]) * 3, B.at[2], B.at[3]); a.cam.yaw = B.at[2] + Math.PI; a.cam.pitch = B.pitch ?? 0.12; a.era.terrain.warm(a.camera, 60); b.root.visible = true; b.brain = null; b.place(B.at[0], B.at[1], B.at[2], B.at[3]); R.beetle.riseT = -1; R.near = R.all[1]; R.mountUp(); a.cam.snap(P.pos, a.cam.yaw); }
  a.god = true; return [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1));
}, [B]);
log('start', JSON.stringify(app)); const names = []; let t = 0; const N = Math.round(B.t / B.every);
for (let k = 0; k <= N; k++) {
  if (k) { const n = Math.round(B.every * 30); const r = await ev(([B, t, n]) => { const a = window.__app, I = a.input; for (let i = 0; i < n; i++) { const now = t + i / 30; for (const [c, f, z] of B.do) { const on = now >= f && now < z; if (c === 'LMB') { if (on && !B.hitL) { I.mhit[0] = true; B.hitL = 1; } } else if (on !== I.down.has(c)) a.key(c, on); } a.tick(1 / 30, false); } a.tick(1 / 30, true); return 0; }, [B, t, n - 1]); t += B.every; }
  const s = await ev(() => { const a = window.__app, b = a.riding.beetle.b; return [b.mode, b.pos.x, b.pos.y, b.pos.z, b.speed, b.up.y, b.deep, a.renderer.info.render.triangles]; });
  if (!B.nopic) { await H.snap(`${B.name || 'bug'}_${String(k).padStart(2, '0')}`); names.push(`lv_f_${B.name || 'bug'}_${String(k).padStart(2, '0')}`); }
  log(t.toFixed(1), s[0], s.slice(1, 4).map(v => v.toFixed(1)).join(' '), 'v', s[4].toFixed(1), 'up', s[5].toFixed(2), 'deep', s[6].toFixed(1));
}
log(names.join(' '));
