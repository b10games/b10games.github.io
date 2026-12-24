// The Court of the Clock with Sprig and the Dark King in it: real floor, sea, sky, Tree, camera, weapons, films; nothing else of the game.
const { openArena, sheet } = require('./arena');
module.exports.sheet = sheet;
module.exports.openKing = async (o = {}) => {
  const R = await openArena(Object.assign({ w: 1000, h: 580, post: true, q: 'medium', shadows: true, pitch: 0.2 }, o)), { p, errs } = R;
  const info = await p.evaluate(async (o) => {
    document.body.insertAdjacentHTML('beforeend', '<div id="hud"></div><div id="bars"><i></i><i></i><span id="skipHint"></span></div><div id="caption"></div><div id="titlecard"><small></small><b></b><span></span></div>');
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), { King } = await import(J + 'actors/king_boss.js'), { END_ENEMIES } = await import(J + 'actors/inkling.js'), { KINDS } = await import(J + 'actors/enemies.js'); Object.assign(KINDS, END_ENEMIES);
    for (const x of [...A.scene.children]) if (x.isLight || (x.isMesh && x.geometry.type === 'PlaneGeometry')) A.scene.remove(x); A.scene.background = null; A.camera.far = 12000; A.camera.near = 0.2; A.camera.updateProjectionMatrix(); A.cfg = { ...E3.QUALITY.medium }; A.settings.quality = 'medium'; E3.U.uSee.value = 1;
    const t0 = performance.now(), E = window.E = new EndEra(A); E.scene = A.scene; await E.build(); const t1 = performance.now(); A.era = E; E.id = 'end'; const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.hold = 18; sky.apply(); A.renderer.shadowMap.enabled = true;
    A.prog.end = { moss: 1, kite: 1, rain: 1, kept: {} }; Object.assign(A.prog.flags, { orinRibbon: 1, lastOpen: 1, endVisited: 1, bramble: 1, kingPageTip: 1, kingWriteTip: 1, kingKeptTip: 1 }, o.flags || {}); E.activate(); for (const k in E.pages) E.pages[k].set(false);
    A.hud.root = document.getElementById('hud'); A.hud.prompt = () => {}; A.said = []; A.hud.toast = (t) => A.said.push('toast ' + t); A.hud.boss = (b) => { A.bossBar = b && { hp: b.hp, name: b.name }; }; A.save = () => { A.saves = (A.saves || 0) + 1; }; A.director = null; A.quests = { refresh() {}, on: () => false, state: () => 0 }; A.travelling = false;
    const B = A.boss = new King(A, E), t2 = performance.now(), step1 = A.step; const endF = A.input.endFrame.bind(A.input); A.input.endFrame = () => {}; A.each = () => { const dt = 1 / 60; if (A.director) { A.director.update(dt); } B.update(A.wdt, dt); E.update(dt, A.camera, A.player.pos); A.camera.updateMatrixWorld(); endF(); };
    A.step = (n = 1, draw = false) => { for (let i = 0; i < n; i++) { E3.U.uSee.value = A.state === 'play' || (A.director && A.director.see) ? 1 : 0; if (A.director) { const up = A.cam.update, hi = A.combat.heroInput; A.cam.update = () => {}; A.combat.heroInput = () => {}; step1(1); A.cam.update = up; A.combat.heroInput = hi; } else step1(1); if (A.track) A.track(); } if (draw) A.render(); };
    const r0 = A.render; A.render = () => { sky.update(0, A.camera, A.player.pos); A.camera.updateMatrixWorld(); E.preRender(A.renderer, A.camera); r0(); };
    A.put = (x, z, yaw) => { const P = A.player; P.place(x, z, yaw, E.court.y); P.hp = P.maxHp; P.mode = 'ground'; P.lock = 0; P.slowT = 0; A.cam.yaw = yaw + Math.PI; A.cam.pitch = o.pitch ?? 0.2; A.cam.snap(P.pos, yaw + Math.PI); };
    // straight into the fight: he stands north of the middle, Sprig `dist` metres south of him
    A.fight = (phase = 1, dist = 8, friends = 0) => { const P = A.player, C = E.court; B.sync(); A.combat.clear(); A.director = null; A.state = 'play'; A.prog.end.king = phase; A.prog.end.friends = friends; A.prog.flags.kingMet = 1; B.fights = 2; B.awake = true; A.combat.boss = B; B.phase = phase; B.hp = Math.round(B.maxHp * [1, 1, 0.66, 0.33][phase]); B.setWall(1, true); B.pos.set(C.x, 0, C.z - dist / 2); B.alt = 0; B.yaw = 0; B.dress(); B.bookSnap = B.heartSnap = true; B.go('hover'); B.cool = 99; B.sideT = 99; if (phase === 3) { B.hands.start(); B.keepers.rise(0); } A.put(C.x + 0.5, C.z + dist / 2, Math.PI); };
    return { build: Math.round(t1 - t0), king: Math.round(t2 - t1), hp: B.maxHp };
  }, o);
  R.shot = (w = 0, h = 0) => p.evaluate(([w, h]) => { A.render(); const cv = A.renderer.domElement; if (!w) return cv.toDataURL('image/jpeg', 0.9); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.9); }, [w, h]);
  // (the page itself, with title cards, words and film bars)
  R.page = async () => { await p.evaluate(() => A.render()); return 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64'); };
  R.info = info; return R;
};
