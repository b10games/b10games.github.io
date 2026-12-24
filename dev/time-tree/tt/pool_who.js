// Which thing paints the white over the sky's pool of night? Draw the scene small, then hide things one by one and see when the spot changes
const { open, close, OUT } = require('./lib'), fs = require('fs');
(async () => {
  const { p, errs } = await open({ query: '?q=medium', w: 960, h: 540 }), H = require('./help')(p, { pre: 'who_' });
  await p.evaluate(() => { const a = __app; a.play(); a.setTime(13, true); }); await H.goEra('sky'); await H.settle(4);
  await p.evaluate(() => { const A = __app, K = A.rests.list().find(K => K.w === 'hush'), s = K.s, t = s.face + 0.5, d = 7; A.player.place(s.x + Math.sin(t) * d, s.z + Math.cos(t) * d, t + Math.PI); A.cam.yaw = t; A.cam.pitch = 0.3; A.cam.snap(A.player.pos, t); A.spawner.reset(); A.spawner.off = true; }); await H.settle(3); await H.run(0.5);
  const r = await p.evaluate(async () => {
    const T3 = (await import('/games/time-tree/js/core/engine.js')).THREE, A = __app, E = A.era, R = A.renderer || (A.post && A.post.r) || (A.engine && A.engine.renderer), W = 320, H = 180, rt = new T3.WebGLRenderTarget(W, H, { type: T3.FloatType }), out = { keys: Object.keys(A).slice(0, 80) };
    if (!R) return out; const buf = new Float32Array(W * H * 4);
    const draw = () => { const was = R.getRenderTarget(); R.setRenderTarget(rt); R.clear(); R.render(E.scene, A.camera); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(was); };
    const at = (x, y) => { const i = ((Math.round((y + 1) / 2 * (H - 1))) * W + Math.round((x + 1) / 2 * (W - 1))) * 4; return [buf[i], buf[i + 1], buf[i + 2]].map(v => +v.toFixed(3)); };
    const pic = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), d = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4; for (let k = 0; k < 3; k++) d.data[o + k] = 255 * Math.pow(Math.min(1, Math.max(0, buf[i + k])), 1 / 2.2); d.data[o + 3] = 255; } g.putImageData(d, 0, 0); return c.toDataURL(); };
    A.camera.updateMatrixWorld(); draw(); out.base = [at(-0.06, 0.118), at(-0.06, 0.02), at(0, -0.3)]; out.pic = pic(); const spot = at(-0.06, 0.118);
    out.who = []; const name = (o) => (o.name || o.type) + ' ' + (o.material ? o.material.type + ' tr ' + o.material.transparent + ' ro ' + o.renderOrder + (o.isInstancedMesh ? ' inst ' + o.count : '') : 'kids ' + o.children.length) + ' at ' + o.position.toArray().map(v => v.toFixed(0)).join(',');
    for (const o of E.scene.children) { if (!o.visible) continue; o.visible = false; draw(); const c = at(-0.06, 0.118); if (Math.abs(c[0] - spot[0]) + Math.abs(c[1] - spot[1]) + Math.abs(c[2] - spot[2]) > 0.02) { out.who.push([name(o), c]); if (out.who.length < 3) out['pic' + out.who.length] = pic(); } o.visible = true; }
    return out;
  });
  for (const k of ['pic', 'pic1', 'pic2']) if (r[k]) { fs.writeFileSync(OUT + '/who_' + k + '.png', Buffer.from(r[k].split(',')[1], 'base64')); delete r[k]; }
  console.log(JSON.stringify(r, null, 1)); console.log('errors', errs().length, errs().slice(0, 3)); await close();
})();
