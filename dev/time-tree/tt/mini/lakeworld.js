// The world of Lake Glimmer for light pages (lake.js, dive.js): the real ground of the lake, water, sky, light under water
const { openArena, sheet } = require('./arena');
module.exports.openLake = async (o = {}) => {
  const step = o.step || [880, 620, 760], q = o.q || 'high', R = await openArena({ w: o.w || 960, h: o.h || 540, q, post: true, shadows: true, pitch: 0.12 });
  await R.p.evaluate(async ([cx, cz, S, q]) => {
    const { THREE, U, worldMat, QUALITY } = await import('/games/time-tree/js/core/engine.js'), T = await import('/games/time-tree/js/world/forest_terrain.js'), { Water } = await import('/games/time-tree/js/world/water.js'), { Sky } = await import('/games/time-tree/js/world/sky.js'), { Under } = await import('/games/time-tree/js/world/underwater.js'), sc = A.scene;
    if (T.init) T.init(); for (const o of [...sc.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) sc.remove(o); sc.background = null;
    const N = 230, st = S / (N - 1), X0 = cx - S / 2, Z0 = cz - S / 2, H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = T.height(X0 + i * st, Z0 + j * st);
    const g = new THREE.PlaneGeometry(S, S, N - 1, N - 1); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz); const P = g.attributes.position, C = new Float32Array(N * N * 3), K = new Float32Array(N * N); for (let i = 0; i < P.count; i++) P.setY(i, H[i]); g.computeVertexNormals();
    for (let i = 0; i < P.count; i++) { const c = T.groundColor(P.getX(i), P.getZ(i), H[i], g.attributes.normal.getY(i)); C[i * 3] = c.c[0]; C[i * 3 + 1] = c.c[1]; C[i * 3 + 2] = c.c[2]; K[i] = c.rock; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('rock', new THREE.BufferAttribute(K, 1)); const m = new THREE.Mesh(g, worldMat({ vc: true, terrain: true, corr: 'frag', wrap: 0.3 })); m.receiveShadow = true; sc.add(m);
    const hf = new Uint16Array(N * N); for (let i = 0; i < N * N; i++) hf[i] = THREE.DataUtils.toHalfFloat(H[i]); const tx = new THREE.DataTexture(hf, N, N, THREE.RedFormat, THREE.HalfFloatType); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
    const cfg = Object.assign({}, QUALITY[q]); A.cfg = cfg; A.camera.far = 14000; A.camera.near = 0.3; A.camera.updateProjectionMatrix(); A.sky = new Sky(sc, cfg); A.sky.frozen = true; A.sky.time = 11;
    const L = T.P.lake, W = A.water = new Water(sc, 'forest', T); W.setHeights(tx, X0, Z0, S); W.sheet(L.x, L.z, L.rx * 2.9, L.rz * 2.9, T.LAKE_Y, { shallow: '#43d6c6', deep: '#1b5fae' }); const un = W.below(L.x, L.z, L.rx * 2.9, L.rz * 2.9, T.LAKE_Y);
    // (what one walks on is the drawn ground)
    const E = A.era, at = (x, z) => { const u = (x - X0) / st, v = (z - Z0) / st, i = Math.max(0, Math.min(N - 2, Math.floor(u))), j = Math.max(0, Math.min(N - 2, Math.floor(v))), a = u - i, b = v - j, h = (i, j) => H[j * N + i]; return a + b < 1 ? h(i, j) + (h(i + 1, j) - h(i, j)) * a + (h(i, j + 1) - h(i, j)) * b : h(i + 1, j + 1) + (h(i, j + 1) - h(i + 1, j + 1)) * (1 - a) + (h(i + 1, j) - h(i + 1, j + 1)) * (1 - b); };
    const inL = (x, z) => { const a = (x - L.x) / L.rx, b = (z - L.z) / L.rz; return a * a + b * b < 1.9; };
    E.groundAt = at; E.T = Object.assign({}, T, { height: T.height }); E.pockets = []; E.waterAt = (x, z, y) => { if (y !== undefined) for (const q of E.pockets) if ((x - q.x) ** 2 + (z - q.z) ** 2 + (y - q.y) ** 2 < q.r * q.r) return -Infinity; return inL(x, z) ? T.LAKE_Y : -Infinity; }; E.corrAt = () => 0; E.deeps = [{ y: T.LAKE_Y, has: inL, under: un }];
    A.under = new Under(A); A.T3 = THREE; A.UU = U; A.TT = T; A.post = A.post || { fx: {} }; U.uSee.value = 1;
    A.world = (dt) => { U.uTime.value += dt; A.sky.update(dt, A.camera, A.player.pos); W.update(A.sky); A.under.update(dt); if (A.more) A.more(dt); };
    A.go = (n) => { for (let i = 0; i < n; i++) { A.world(1 / 30); A.fx.update(1 / 30, A.camera); } };
  }, [...step, q]);
  return Object.assign(R, { sheet });
};
