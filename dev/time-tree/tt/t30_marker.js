// The quest marker never lies on top of the health bar, the skills or the names: the camera is turned all the way round, in three sizes of window
const { open, close, OUT } = require('./lib');
(async () => {
  const { p, errs } = await open({ query: '?q=low' });
  await p.evaluate(() => { const a = __app; a.play(); a.setTime(11, true); });
  await p.waitForTimeout(400); let bad = 0;
  const SIZES = process.env.SIZES ? process.env.SIZES.split(',').map(q => q.split('x').map(Number)) : [[1280, 720], [1000, 560], [1920, 1000]];
  for (const [w, h] of SIZES) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const r = await p.evaluate(() => {
      const a = __app, P = a.player.pos, out = { n: 0, edge: 0, over: [], spots: [] }, box = (e) => { const b = e.getBoundingClientRect(); return b.width ? b : null; };
      const zones = [...document.querySelectorAll('#hud .hud-bl, #hud .skills, #hud .weaponTag, #hud .eraTag, #hud .hud-tr')];
      for (const dist of [12, 60, 500]) for (const pitch of [-0.5, 0.1, 0.5]) for (let i = 0; i < 24; i++) {
        const yaw = i / 24 * Math.PI * 2; a.cam.yaw = yaw; a.cam.pitch = pitch; a.cam.snap(P, yaw); a.cam.pitch = pitch; a.tick(1 / 60, false); a.camera.updateMatrixWorld();
        a.hud.marker([P.x + dist, P.z, P.y + (dist > 100 ? 40 : 2)], a.camera); const m = document.getElementById('hMark'); if (m.classList.contains('hidden')) continue; const b = box(m); if (!b) continue; out.n++; if (m.classList.contains('edge')) out.edge++;
        if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) out.over.push('off the screen ' + [b.left, b.top].map(Math.round));
        if (m.classList.contains('edge')) for (const z of zones) { const q = box(z); if (q && b.left < q.right && b.right > q.left && b.top < q.bottom && b.bottom > q.top) out.over.push(z.className + ' ' + [b.left, b.top].map(Math.round) + ' yaw ' + yaw.toFixed(2)); }
      }
      return out;
    });
    console.log(w + 'x' + h, 'looked', r.n, 'at the edge', r.edge, 'on top of something', r.over.length, r.over.slice(0, 5)); bad += r.over.length;
    await p.screenshot({ path: OUT + '/marker_' + w + '.png' });
  }
  console.log(bad ? 'BAD ' + bad : 'ok', 'errors', errs().length, errs().slice(0, 3)); await close();
})();
