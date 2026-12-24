// leaves in front of the camera: node mini/see.js -> out/mini_see.png (left: as it was, right: with "see")
const { openArena, sheet } = require('./arena');
(async () => {
  const { p, errs, close } = await openArena({ w: 640, h: 380, q: 'medium', post: true });
  const cells = await p.evaluate(async () => {
    const E = await import('/games/time-tree/js/core/engine.js'), P = await import('/games/time-tree/js/world/plants.js'), T = A.THREE, cam = new T.PerspectiveCamera(58, 640 / 380, 0.05, 400), out = [], pos = A.player.pos; A.camera = cam;
    const mk = (kind, see) => { const K = P.KINDS[kind], n = new T.InstancedMesh(K.make({ far: false }), E.worldMat({ vc: true, wind: K.wind, windH: K.H, corr: 'inst', crown: true, leaf: true, wrap: 0.45, see }), 1); n.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); n.setMatrixAt(0, new T.Matrix4()); n.castShadow = true; n.frustumCulled = false; return n; };
    const view = (name, kind, see, tx, tz, cx, cy, cz) => { const t = mk(kind, see); t.position.set(pos.x + tx, 0, pos.z + tz); A.scene.add(t); E.U.uPlayer.value.copy(pos); if (E.U.uSee) E.U.uSee.value = 1; cam.position.set(pos.x + cx, cy, pos.z + cz); cam.lookAt(pos.x, 0.9, pos.z); cam.updateMatrixWorld(true); A.render(); out.push({ t: name + (see ? ' SEE' : ''), u: A.renderer.domElement.toDataURL('image/jpeg', 0.9) }); t.removeFromParent(); };
    for (const [n, k, ...v] of [['pine between', 'cloudpine', 0.4, 2.6, 0, 2.4, 5.4], ['pine beside', 'cloudpine', 1.9, 3.4, 0, 2.2, 5.4], ['oak crown', 'oak', 0.6, 3.4, 0, 5.6, 6.2], ['bush close', 'bush', 0.1, 3.9, 0, 1.5, 5.2], ['pine behind Sprig', 'cloudpine', 0.3, -2.4, 0, 2.4, 5.4]]) for (const s of [false, true]) view(n, k, s, ...v);
    return out;
  });
  await sheet(p, cells, 'mini_see.png', 2, 640); console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
