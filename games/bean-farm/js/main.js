// Bean Farm: start-up, the title screen and the main loop.
import { THREE, createRenderer, ComicRenderer, bus } from './engine.js';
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
import { Bean } from './bean.js';
import { load, newState, save } from './save.js';
import { unlock, setVolumes, sfx } from './audio.js';
import { CREATURES } from './data.js';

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
  const G = new Game({ S, scene, camera, renderer, comic, world, sky, fx, farm, player, cam, npcs, creatures, builder, input });
  G.ui = new UI(G); G.menus = new Menus(G); G.quests = new Quests(S, G); G.events = new Events(G);
  window.__G = G;

  // ---- look + portrait ----
  const pScene = new THREE.Scene(), pCam = new THREE.OrthographicCamera(-0.62, 0.62, 0.62, -0.62, 0.1, 10);
  pScene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const pl = new THREE.DirectionalLight(0xffffff, 2.2); pl.position.set(1, 2, 3); pScene.add(pl);
  const pRT = new THREE.WebGLRenderTarget(128, 128), pBuf = new Uint8Array(128 * 128 * 4), pCanvas = document.createElement('canvas'); pCanvas.width = pCanvas.height = 128;
  let pBean = null;
  G.portrait = () => {
    if (pBean) pBean.dispose();
    pBean = new Bean({ variety: S.look.variety, look: S.look }); pBean.blob.visible = false; pScene.add(pBean.root);
    pBean.update(0.016, { speed: 0 }); pBean.setExpr('happy', 0);
    pCam.position.set(0, 1.05, 3); pCam.lookAt(0, 0.98, 0);
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(pRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pScene, pCam); renderer.readRenderTargetPixels(pRT, 0, 0, 128, 128, pBuf); renderer.setRenderTarget(old); renderer.setClearColor(0x000000, 1);
    const g = pCanvas.getContext('2d'), img = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const s = ((127 - y) * 128 + x) * 4, d = (y * 128 + x) * 4; for (let k = 0; k < 3; k++) img.data[d + k] = Math.round(Math.pow(pBuf[s + k] / 255, 1 / 2.2) * 255); img.data[d + 3] = pBuf[s + 3]; }
    g.putImageData(img, 0, 0); G.ui.setFace(pCanvas);
  };
  G.refreshLook = () => { player.bean.setLook(S.look.variety, S.look); player.bean.setHold(['hoe', 'can', 'seeds', 'basket', 'fert'][S.tool], S.tools[['hoe', 'can', 'seeds', 'basket', 'fert'][S.tool]]); G.portrait(); };
  G.setQuality = q => { S.settings.quality = q; comic.setQuality(q); G.ui.toast('Graphics: *' + ({ high: 'Quality', low: 'Fast', ultra: 'Ultra Fast' })[q] + '*', 'info'); G.ui.refresh(); };
  G.refreshLook();
  setVolumes({ master: S.settings.master, music: S.settings.music, sfx: S.settings.sfx });

  // ---- world state ----
  G.quests.dailyRequests();
  npcs.settle(G.hours);
  sky.setWeather(S.weather.today, false);
  fx.setGlows(world.lights.map(l => ({ x: l.x, y: l.y, z: l.z, size: 7 })), scene);
  if (S.fedDay === S.day) world.trough.userData.food.visible = true;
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
  G.selectTool(S.tool || 0);
  cam.update(0, player.pos, player.vel, true);
  addEventListener('resize', () => { comic.resize(); });
  const saveNow = () => { if (!G.resetting) G.save(); };
  addEventListener('pagehide', saveNow); addEventListener('beforeunload', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

  // ---- title ----
  let playing = false, t0 = performance.now();
  const qBox = $('#quality');
  const drawQ = () => { qBox.innerHTML = ''; for (const [k, l] of [['high', 'Quality'], ['low', 'Fast'], ['ultra', 'Ultra Fast']]) { const b = document.createElement('button'); b.textContent = l; b.className = S.settings.quality === k ? 'on' : ''; b.onclick = () => { S.settings.quality = k; comic.setQuality(k); drawQ(); }; qBox.append(b); } };
  drawQ();
  const playBtn = $('#play'); playBtn.disabled = false; playBtn.textContent = isNew ? 'PLAY' : 'CONTINUE';
  $('#loading').textContent = isNew ? '' : `Day ${S.day} · Level ${S.level} · ${S.coins} coins`;
  const start = () => {
    if (playing) return; playing = true; unlock(); sfx.quest();
    document.body.classList.remove('title');
    cam.distT = 23; cam.yawT = 0;
    if (isNew) { G.ui.banner('Welcome to Bean Farm!', 'Talk to *Old Pinto* by the seed crate (walk with *WASD*, talk with *E*)', 'good'); }
    else if (away) G.menus.welcomeBack(away);
    else G.ui.toast('Welcome back to *' + S.farmName + '*!', 'good');
  };
  playBtn.addEventListener('click', start);
  addEventListener('keydown', e => { if (!playing && (e.code === 'Enter' || e.code === 'Space')) start(); });

  // ---- loop ----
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
      } else G.update(dt);
      cam.update(dt, player.pos, player.vel);
      sky.update(dt, G.hours % 24, cam.look, camera.position);
      world.update(dt, sky.night);
      fx.setScale(innerHeight * renderer.getPixelRatio());
      fx.update(dt, sky.night, player.pos);
      world.fadeFor(player.pos.x, player.pos.z);
      if (Math.random() < dt * 1.2) for (const c of world.chimneys) fx.burst('smoke', c.x, c.y, c.z, 1);
      comic.render();
      input.endFrame();
    } catch (e) { if (!frame.err) { frame.err = true; console.error(e); } }
    frames++; fpsT += dt; if (fpsT > 1) { window.__fps = frames / fpsT; frames = 0; fpsT = 0; }
  }
  frame();
}
boot().catch(fail);
