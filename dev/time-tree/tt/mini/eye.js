// the painted eye waking: node mini/eye.js -> out/mini_eye.png
const { openArena, sheet } = require('./arena');
(async () => {
  const { p, errs, close } = await openArena({ w: 760, h: 430, q: 'medium', post: true, night: true });
  const cells = await p.evaluate(async () => {
    const M = await import('/games/time-tree/js/world/murals.js'), T = A.THREE, tex = M.muralTex(3), W = 5.2, H = W * tex.image.height / tex.image.width, pic = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: tex })); pic.position.set(0, 2.4, 0); A.scene.add(pic);
    const e = M.buildEye(); e.position.set(W * (M.EYE[0] - 0.5), 2.4 + H * (0.5 - M.EYE[1]), 0.05); A.scene.add(e); const cam = new T.PerspectiveCamera(50, 760 / 430, 0.05, 100), out = []; A.camera = cam;
    for (const [o, t, d] of [[0.0, 0, 4], [0.25, 0.3, 3.4], [0.6, 0.7, 2.8], [1, 1.4, 2.4], [1, 2.6, 1.7], [1, 3.4, 1.3]]) { e.userData.set(0, 0); e.userData.set(o, 0); e.userData.set(o, t); cam.position.copy(e.position).add(new T.Vector3(0.1, 0.05, d)); cam.lookAt(e.position); cam.updateMatrixWorld(); A.render(); out.push({ t: 'open ' + o + ' t ' + t, u: A.renderer.domElement.toDataURL('image/jpeg', 0.92) }); }
    return out;
  });
  await sheet(p, cells, 'mini_eye.png', 3, 560); console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
