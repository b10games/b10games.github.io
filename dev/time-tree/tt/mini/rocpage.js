// The Roc's crown with Sprig in it: the real ground, nest, bird, camera, weapons and films, without the rest of the world.
const { openArena, sheet } = require('./arena');
module.exports.sheet = sheet;
module.exports.openRoc = async (o = {}) => {
  const R = await openArena(Object.assign({ w: 1000, h: 580, post: true, q: 'medium', shadows: true, pitch: 0.24 }, o)), { p, errs } = R;
  const info = await p.evaluate(async (o) => {
    document.body.insertAdjacentHTML('beforeend', '<div id="hud"></div><div id="bars"><i></i><i></i><span id="skipHint"></span></div><div id="caption"></div><div id="titlecard"><small></small><b></b><span></span></div>');
    const J = '/games/time-tree/js/', T3 = A.THREE, T = await import(J + 'world/sky_terrain.js'), { buildStormnest, CROWN } = await import(J + 'world/stormnest.js'), { Roc } = await import(J + 'actors/roc.js'), { U } = await import(J + 'core/engine.js'), { Colliders } = await import(J + 'world/colliders.js');
    window.U = U; U.uFog.value.set && U.uFog.value.set(0.00016, 0.0034, -40, 0.7); U.uSee.value = 1;
    A.scene.traverse(x => { if (x.isMesh && x.geometry.type === 'PlaneGeometry') x.visible = false; }); A.scene.background = new T3.Color(o.dark ? '#4a4468' : '#8f8fc0');
    const S = 240, g = new T3.PlaneGeometry(S, S, 150, 150).rotateX(-Math.PI / 2), G = g.attributes.position; for (let i = 0; i < G.count; i++) { const h = T.height(G.getX(i) + CROWN.x, G.getZ(i) + CROWN.z); G.setY(i, h < -50 ? -60 : h); } g.computeVertexNormals();
    const gm = new T3.Mesh(g, new T3.MeshLambertMaterial({ color: '#6a5f86' })); gm.position.set(CROWN.x, 0, CROWN.z); gm.receiveShadow = true; A.scene.add(gm);
    const E = A.era; E.id = 'sky'; E.cols = new Colliders(); E.groundAt = (x, z) => T.height(x, z); E.T = { height: T.height }; E.storm = { x: 940, z: -480, calm: 1, flash: 0 }; E.spawn = { x: CROWN.x, z: CROWN.z, a: 0 };
    E.stormnest = buildStormnest(A.scene, E.cols, { fx: 1 }); A.CROWN = CROWN; A.T = T;
    A.hud.root = document.getElementById('hud'); A.hud.prompt = () => {}; A.hud.boss = (b) => { A.bossBar = b && { hp: b.hp, name: b.name }; }; A.hud.questBanner = () => {}; A.save = () => {}; A.said = [];
    A.quests = { s: { roc: -1 }, state: (id) => A.quests.s[id] ?? -1, start: (id) => { A.quests.s[id] = 0; A.said.push('quest ' + id); }, on: () => false, refresh() {} }; A.dialogue = { on: false, open: (w, l) => A.said.push('talk ' + w.id + ' ' + l) };
    const harps = { grief: 0, healed: () => A.sung !== false }; A.eras = { sky: { sys: { restore: harps } } }; A.harps = harps; A.director = null;
    const t0 = performance.now(), B = A.boss = new Roc(A, E); const ms = Math.round(performance.now() - t0);
    const step1 = A.step; A.each = () => { const dt = 1 / 60; B.update(A.wdt, dt); E.stormnest.update(A.t, dt, A.camera); if (A.director) { A.director.update(dt); A.camera.updateMatrixWorld(); } const c = A.scene.children.find(x => x.isDirectionalLight).shadow.camera; };
    // (while a film runs the hero does not listen and the camera belongs to the film)
    A.step = (n = 1, draw = false) => { for (let i = 0; i < n; i++) { const cs = A.camera.position.clone(), cq = A.camera.quaternion.clone(); if (A.director) { const up = A.cam.update; A.cam.update = () => {}; step1(1); A.cam.update = up; } else step1(1); if (A.track) A.track(); } if (draw) A.render(); };
    const sun = A.scene.children.find(x => x.isDirectionalLight), c = sun.shadow.camera; c.left = c.bottom = -44; c.right = c.top = 44; c.near = 1; c.far = 160; c.updateProjectionMatrix(); sun.shadow.mapSize.set(2048, 2048); sun.position.set(20, 60, 30);
    A.at = (d, o = 0) => { const s = E.stormnest.seat, a = s.face; return [CROWN.x + Math.sin(a) * d + Math.cos(a) * o, CROWN.z + Math.cos(a) * d - Math.sin(a) * o]; };
    A.put = (x, z, yaw) => { const P = A.player; P.place(x, z, yaw); P.hp = P.maxHp; P.mode = 'ground'; A.cam.yaw = yaw + Math.PI; A.cam.pitch = o.pitch ?? 0.24; A.cam.snap(P.pos, yaw + Math.PI); };
    // straight into the fight, she on one side of the floor and Sprig on the other
    A.fight = (phase = 1, dist = 12) => { const P = A.player; B.sync(); B.clearAttack(); B.fights = 3; B.awake = true; A.combat.boss = B; A.combat.clear(); B.phase = phase; B.hp = B.maxHp * (phase === 3 ? 0.3 : phase === 2 ? 0.6 : 1); B.go('stalk'); B.cool = 99; B.hop = null; B.hopT = 99; const [bx, bz] = A.at(-dist / 2), [px, pz] = A.at(dist / 2); B.pos.set(bx, B.gy, bz); B.alt = 0; B.yaw = E.stormnest.seat.face; E.stormnest.setWall(true, true); E.stormnest.rainWant = E.stormnest.rainK = 1; A.put(px, pz, Math.atan2(bx - px, bz - pz)); A.fx.flush(); A.log.length = 0; B.landed = B.t; };
    return { ms, T: B.maxHp };
  }, o);
  // a picture of the page itself (with the title cards and film bars), or of the canvas alone
  R.shot = (w = 0, h = 0) => p.evaluate(([w, h]) => { A.render(); const cv = A.renderer.domElement; if (!w) return cv.toDataURL('image/jpeg', 0.9); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.9); }, [w, h]);
  R.info = info; return R;
};
