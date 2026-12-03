// Bean Farm: start-up, the title screen and the main loop.
import { THREE, createRenderer, ComicRenderer, bus, GFX } from './engine.js';
import { World, FARM } from './world.js';
import { Sky } from './sky.js';
import { FarmCam } from './camera.js';
import { Farm } from './farm.js';
import { FX } from './fx.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { NPCs } from './npc.js';
import { Creatures } from './creatures.js';
import { Builder } from './build.js';
import { Quests } from './quests.js';
import { Events } from './events.js';
import { UI } from './ui.js';
import { Menus } from './menus.js';
import { Game } from './game.js';
import { Bean, setBeanDetail } from './bean.js';
import { Tutorial } from './tutorial.js';
import { load, newState, save } from './save.js';
import { unlock, setVolumes, sfx } from './audio.js';
import { CREATURES, QUESTS, BUILDS, ITEMS } from './data.js';
import { Mine } from './mine.js';
import { Forest } from './forest.js';

const $ = s => document.querySelector(s);
function fail(e) { console.error(e); const el = $('#err'); el.style.display = 'block'; el.innerHTML = 'Oops! Bean Farm could not start on this device.<br><small>' + String(e && e.message || e) + '</small>'; }

async function boot() {
  const loaded = load(), S = loaded || newState(), isNew = !loaded;
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!S.settings.quality) S.settings.quality = touch ? 'low' : 'high';
  // fonts first, so signs and bubbles get the comic letters
  try { await Promise.race([document.fonts.load('32px "Lilita One"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  const canvas = $('#c');
  const renderer = createRenderer(canvas, S.settings.quality);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 1, 260);
  const comic = new ComicRenderer(renderer, scene, camera, S.settings.quality);
  const sky = new Sky(scene, S.settings.quality);
  if (S.forageDay !== S.day) { S.forage = {}; S.forageDay = S.day; }
  // buildings that are gone now (coops, barns, compost bins): give their coins back
  const GONE = { coop: 1500, barn: 4000, compost: 300 };
  for (const b of [...S.builds]) if (!BUILDS[b.type] || BUILDS[b.type].item && !ITEMS[b.type]) { S.coins += GONE[b.type] ?? 400; S.builds.splice(S.builds.indexOf(b), 1); }
  // the animal pen is gone: creatures go back for their full price; fertilizer and feed become coins
  for (const c of S.creatures || []) S.coins += CREATURES[c.type]?.price || 500;
  S.creatures = [];
  for (const [id, v] of [['fertilizer', 100], ['super_fert', 1500], ['creature_food', 15]]) for (const bag of [S.inv, S.shed]) if (bag[id]) { S.coins += bag[id] * v; delete bag[id]; }
  if (S.sel && !S.inv[S.sel]) S.sel = null;
  S.picks = S.picks || { wood: 1 }; S.pick = S.pick || 'wood';
  if (S.houseLvl == null) S.houseLvl = isNew ? 1 : 2;   // farmers from before house levels keep their farmhouse
  const world = new World(scene, S);
  world.setForage(S.forage);
  const fx = new FX(scene, renderer);
  const farm = new Farm(scene, S, fx);
  const input = new Input(canvas);
  const player = new Player(scene, world, S);
  const cam = new FarmCam(camera);
  const npcs = new NPCs(scene, world, S, fx);
  const creatures = new Creatures(scene, world, S, fx);
  const builder = new Builder(scene, world, farm, S, fx);
  const mine = new Mine(scene, world, S, fx), forest = new Forest(scene, world, S, fx);
  const G = new Game({ S, scene, camera, renderer, comic, world, sky, fx, farm, player, cam, npcs, creatures, builder, mine, forest, input });
  forest.onCrash = (n, x, z) => G.treeDown(n, x, z);
  for (const id of Object.keys(S.quests.active)) if (!QUESTS[id]) delete S.quests.active[id];
  if (S.quests.tracked && !QUESTS[S.quests.tracked]) S.quests.tracked = null;
  G.ui = new UI(G); G.menus = new Menus(G); G.quests = new Quests(S, G); G.events = new Events(G); G.quests.refresh();
  // players who already farmed before the tutorial existed don't get it forced on them
  if (!S.flags.tutorial && !isNew && (S.level > 2 || S.stats.harvested > 5)) S.flags.tutorial = 1;
  G.tutorial = new Tutorial(G);
  window.__G = G;
  farm.onTier = (p, t) => G.tierShow(p, t);

  // ---- look + portrait ----
  const pScene = new THREE.Scene(), pCam = new THREE.OrthographicCamera(-0.62, 0.62, 0.62, -0.62, 0.1, 10);
  pScene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const pl = new THREE.DirectionalLight(0xffffff, 2.2); pl.position.set(1, 2, 3); pScene.add(pl);
  const pRT = new THREE.WebGLRenderTarget(128, 128), pBuf = new Uint8Array(128 * 128 * 4), pCanvas = document.createElement('canvas'); pCanvas.width = pCanvas.height = 128;
  // draw a bean's face into a small canvas (the HUD portrait, the tutorial guide)
  G.faceCanvas = (o, out) => {
    const b = new Bean({ variety: o.variety, look: o.look || {}, mustache: o.mustache, solid: o.solid }); b.blob.visible = false; pScene.add(b.root);
    b.update(0.016, { speed: 0 }); b.setExpr('happy', 0);
    pCam.position.set(0, 1.05, 3); pCam.lookAt(0, 0.98, 0);
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(pRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pScene, pCam); renderer.readRenderTargetPixels(pRT, 0, 0, 128, 128, pBuf); renderer.setRenderTarget(old); renderer.setClearColor(0x000000, 1);
    b.dispose();
    if (!out) { out = document.createElement('canvas'); out.width = out.height = 128; }
    const g = out.getContext('2d'), img = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const s = ((127 - y) * 128 + x) * 4, d = (y * 128 + x) * 4; for (let k = 0; k < 3; k++) img.data[d + k] = Math.round(Math.pow(pBuf[s + k] / 255, 1 / 2.2) * 255); img.data[d + 3] = pBuf[s + 3]; }
    g.putImageData(img, 0, 0);
    return out;
  };
  G.portrait = () => { G.faceCanvas({ variety: S.look.variety, look: S.look, solid: true }, pCanvas); G.ui.setFace(pCanvas); };
  G.refreshLook = () => { player.bean.setLook(S.look.variety, S.look); G.portrait(); };
  // graphics modes: everything changes at once, right away, and is remembered
  G.applyGraphics = q => {
    const cfg = GFX[q];
    comic.setQuality(q); sky.setGfx(cfg, renderer, scene); world.setDetail(cfg); fx.density = cfg.particles; setBeanDetail(cfg.beanDetail);
    camera.far = cfg.draw + 70; camera.updateProjectionMatrix();
    document.body.dataset.gfx = q;
  };
  G.setQuality = (q, manual = true, silent = false) => {
    if (!GFX[q]) return;
    S.settings.quality = q; if (manual) S.settings.qualityManual = true;
    G.applyGraphics(q); G.save();
    if (!silent) G.ui.toast('🎨 Graphics: *' + GFX[q].name + '*', 'info');
    G.ui.refresh();
  };
  G.applyGraphics(S.settings.quality);
  G.refreshLook();
  setVolumes({ master: S.settings.master, music: S.settings.music, sfx: S.settings.sfx });

  // ---- world state ----
  npcs.settle(G.hours);
  sky.setWeather(S.weather.today, false);
  fx.setGlows(world.lights.map(l => ({ x: l.x, y: l.y, z: l.z, size: 7 })), scene);
  S.time = 10.5 * 60;
  sky.onBolt = () => { if (G.region === 'crystal') return; sfx.thunder(); G.bolt = true; cam.shake(0.25); G.events.zap(); };
  // offline growth
  let away = null;
  if (!isNew) {
    const sec = Math.min(8 * 3600, (Date.now() - (S.savedAt || Date.now())) / 1000);
    if (sec > 90) {
      const grown = farm.fastForward(sec);
      let drops = 0;
      for (const c of S.creatures) {
        const C = CREATURES[c.type]; if (!C.product) continue;
        const n = Math.min(3 - S.drops.filter(d => d.from === c.id).length, Math.floor(sec / C.every * 0.5));
        for (let k = 0; k < n; k++) { const o = creatures.list.find(o => o.c === c); const h = creatures.home(o); creatures.addDrop({ item: C.product, x: C.home === 'pond' ? h.x + 7 : h.x, z: h.z, from: c.id }); drops++; }
      }
      const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
      away = { time: h ? `${h} h ${m} min` : `${m} min`, grown, drops };
    }
  }
  G.jobs = []; G.fixSelection(); G.select(S.sel, true);
  cam.update(0, player.pos, player.vel, true);
  addEventListener('resize', () => { comic.resize(); });
  const saveNow = () => { if (!G.resetting) G.save(); };
  addEventListener('pagehide', saveNow); addEventListener('beforeunload', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

  // ---- title ----
  let playing = false, t0 = performance.now();
  const qBox = $('#quality');
  const drawQ = () => { qBox.innerHTML = '<span>Graphics:</span>'; for (const [k, l] of [['high', '🌟 Normal'], ['low', '⚡ Fast'], ['ultra', '🚀 Ultra Fast']]) { const b = document.createElement('button'); b.textContent = l; b.className = S.settings.quality === k ? 'on' : ''; b.onclick = () => { G.setQuality(k, true, true); drawQ(); }; qBox.append(b); } };
  drawQ();
  const playBtn = $('#play'); playBtn.disabled = false; playBtn.textContent = isNew ? 'PLAY' : 'CONTINUE';
  $('#loading').textContent = isNew ? '' : `Level ${S.level} · ${S.coins} coins`;
  const start = () => {
    if (playing) return; playing = true; unlock(); sfx.quest();
    document.body.classList.remove('title');
    cam.distT = 23; cam.yawT = 0;
    if (!S.flags.tutorial) setTimeout(() => G.tutorial.start(), 600);
    else if (away) G.menus.welcomeBack(away);
    else G.ui.toast('Welcome back to *' + S.farmName + '*!', 'good');
  };
  playBtn.addEventListener('click', start);
  addEventListener('keydown', e => { if (!playing && (e.code === 'Enter' || e.code === 'Space')) start(); });

  // ---- if a device struggles (and the player never picked a mode), step down once in a while ----
  let wdT = 0, wdFrames = 0, wdSlow = 0, wdWait = 8;
  function watchdog(dt) {
    if (S.settings.qualityManual || S.settings.quality === 'ultra' || document.hidden) return;
    wdT += dt; wdFrames++; wdWait -= dt;
    if (wdT < 4) return;
    const fps = wdFrames / wdT; wdT = 0; wdFrames = 0;
    if (wdWait > 0) return;
    wdSlow = fps < 26 ? wdSlow + 1 : 0;
    if (wdSlow >= 2) {
      wdSlow = 0; wdWait = 12;
      const next = S.settings.quality === 'high' ? 'low' : 'ultra';
      G.setQuality(next, false, true);
      G.ui.toast('🎨 Switched to *' + GFX[next].name + '* graphics so the game runs smoother. You can change it in ⚙️ Settings.', 'info');
    }
  }

  // ---- loop ----
  const fpsEl = document.createElement('div'); fpsEl.id = 'fpsm'; fpsEl.style.display = 'none'; document.body.append(fpsEl);
  let last = performance.now(), fpsT = 0, frames = 0;
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    try {
      if (!playing) {
        // title: the camera drifts over the farm
        const t = (now - t0) / 1000;
        cam.yawT = Math.sin(t * 0.12) * 0.45; cam.distT = 30;
        player.update(dt, { move: () => ({ x: 0, y: 0 }), down: () => false }, cam, true, { night: sky.night });
        npcs.update(dt, { hours: G.hours % 24, night: sky.night, rain: false, player: { pos: player.pos }, marks: {}, party: false });
        creatures.update(dt, { night: sky.night > 0.5, hours: G.hours % 24, player: player.pos });
        farm.update(dt, { night: sky.night > 0.5, rain: false, spirits: [] });
        input.endFrame();
      } else { G.update(dt); G.tutorial.update(dt); watchdog(dt); }
      cam.update(dt, player.pos, player.vel);
      sky.update(dt, G.hours % 24, cam.look, camera.position);
      world.update(dt, sky.night);
      fx.setScale(innerHeight * renderer.getPixelRatio());
      fx.update(dt, sky.night, player.pos);
      world.fadeFor(player.pos.x, player.pos.z);
      world.updateDraw(dt, cam.look.x, cam.look.z);
      if (Math.random() < dt * 1.2) for (const c of world.chimneys) fx.burst('smoke', c.x, c.y, c.z, 1);
      comic.useMask = farm.maskN > 0; comic.render(); comic.adapt(now);
      input.endFrame();
    } catch (e) { if (!frame.err) { frame.err = true; console.error(e); } }
    frames++; fpsT += dt; if (fpsT > 1) {
      window.__fps = frames / fpsT; frames = 0; fpsT = 0;
      fpsEl.style.display = S.settings.showFps ? '' : 'none';
      if (S.settings.showFps) fpsEl.textContent = Math.round(comic.fps || window.__fps) + ' FPS · ' + renderer.getPixelRatio().toFixed(2).replace(/0$/, '') + 'x';
    }
  }
  frame();
}
boot().catch(fail);
