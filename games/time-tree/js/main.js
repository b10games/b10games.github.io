// TIME TREE: The Stolen Heart. The app: the renderer, the main loop, loading an era, the title screen and
// (for now) a free-flying camera to look around the world. The hero, fighting, the village, quests and the
// rest are added on top of this.
import { THREE, QUALITY, defaultQuality, createRenderer, U, clamp, damp, lerp, smooth, dampAngle, bus, lamp, lampOff } from './core/engine.js';
import { Post } from './core/post.js';
import { Input } from './core/input.js';
import { Sky, KEYS_FOREST, KEYS_SKY, KEYS_CITY, KEYS_END } from './world/sky.js';
import { FX } from './world/fx.js';
import { ForestEra, CAMPS } from './world/forest_world.js';
import { SkyEra } from './world/sky_world.js';
import { CityEra } from './world/city_world.js';
import { heartIn, syncHearts } from './world/heart.js';
import { EndEra } from './world/end_world.js';
import { Player } from './actors/player.js';
import { CamRig } from './actors/camera.js';
import { Under } from './world/underwater.js';
import { Spawner } from './actors/enemies.js';
import { Combat } from './game/combat.js';
import { newState, loadState, saveState, hasSave, wipeState } from './game/state.js';
import { fixArms } from './game/arms.js';
import { HUD } from './ui/hud.js';
import { Town } from './actors/npc.js';
import { Dialogue } from './game/dialogue.js';
import { Quests } from './game/quests.js';
import { bark } from './game/story.js';
import { Restoration } from './game/restore.js';
import { Critters } from './actors/critters.js';
import { Gloamhorn } from './actors/gloamhorn.js';
import { ForestRides } from './game/forest_rides.js';
import { Gear } from './game/gear.js';
import { Chests } from './game/chests.js';
import { Gather, Carriers } from './game/gather.js';
import { WayBack } from './game/wake.js';
import { Rests } from './game/rests.js';
import { Deliveries } from './game/deliveries.js';
import { hookArmsTalk } from './game/arms_story.js';
import { hookRocTalk } from './game/roc_story.js';
import { hookNimbusTalk } from './game/nimbus_story.js';
import { hookPearlTalk } from './game/pearl_story.js';
import { hookRunTalk } from './game/run_story.js';
import { Threads } from './game/threads.js';
import { playOpening } from './game/opening.js';
import { Explore } from './game/explore.js';
import { Journal } from './ui/journal.js';
import { AudioSys } from './audio/audio.js';
import { Tunnel } from './game/tunnel.js';
import { noSystems } from './game/stubs.js';
import { skySystems } from './game/sky_systems.js';
import { citySystems } from './game/city_systems.js';
import { endSystems } from './game/end_systems.js';
import './game/city_story.js';
import './game/sky_story.js';
import { hookEndTalk, ribbonPull } from './game/end_story.js';
import { hookAfterTalk } from './game/after_talk.js';
import { Cinema, titleCard } from './game/cinema.js';
import { homecoming, due } from './game/homecoming.js';
import { partyAgain } from './game/lantern_party.js';
import { nightAgain } from './game/free_evening.js';
import { hookMorningTalk } from './game/morning_talk.js';
import { Lake } from './game/lake.js';
import { hookLakeTalk } from './game/lake_story.js';
import { afterStory } from './game/next_morning.js';

// the three ages, in time order, and what lies behind the last of them. The Green Door can take Sprig to any age it has
// opened. (hidden: nobody knows about it until the story gets there)
const over = () => !!(window.__app && window.__app.prog && window.__app.prog.flags.homecoming);
const AGES = [
  { id: 'sky', name: 'SKY ISLES', year: 0, yearText: 'YEAR 0', sub: 'The first days: islands above the clouds', color: '#8fdcff', make: (app) => new SkyEra(app), keys: KEYS_SKY },
  { id: 'forest', name: 'MAGIC FOREST', year: 1024, yearText: 'YEAR 1,024', sub: 'Mossbrook, Whisperwood and the Time Tree', color: '#8dff7a', keys: KEYS_FOREST },
  { id: 'city', name: 'NEON CITY', year: 12000, yearText: 'YEAR 12,000', sub: 'The far future: towers, neon and an ancient Tree', color: '#ff6ad5', make: (app) => new CityEra(app), keys: KEYS_CITY },
  { id: 'end', get name() { return over() ? 'THE NEXT MORNING' : 'THE LAST EVENING'; }, year: 99999, yearText: 'AFTER THE LAST YEAR', get sub() { return over() ? 'Behind the last year: a sea like a mirror, and a chair in the sun' : 'Behind the last year: a sea like a mirror, and a sun that never sets'; }, color: '#ffc35a', make: (app) => new EndEra(app), keys: KEYS_END, last: true, hidden: (app) => app.quests.state('lastdoor') === -1 && !app.prog.flags.lastOpen }
];
const AGE = Object.fromEntries(AGES.map(a => [a.id, a]));

const $ = (id) => document.getElementById(id);
const TIPS = [
  'The <b>Time Tree</b> holds every era together. Without its Heart, the Gloom spreads through time.',
  'Plant a <b>Timeseed</b> at a Root Shrine and watch the colour come back.',
  'Hold <b>Space</b> in the air to glide on a leaf.',
  'Tap <b>Shift</b> to dash through attacks. Hold it to sprint.',
  'Whisperwood\'s giant trees have shelf fungus you can climb all the way up.',
  'Beanfolk say the stag of the Antler Ring was once the forest\'s guardian.'
];

function showError(e) { const el = $('err'); el.classList.remove('hidden'); el.textContent += (e && (e.stack || e.message) || String(e)) + '\n'; }
addEventListener('error', e => showError(e.error || e.message));
addEventListener('unhandledrejection', e => showError(e.reason));

function loadSettings() { try { return JSON.parse(localStorage.getItem('tt_settings') || '{}'); } catch (e) { return {}; } }

class App {
  constructor() {
    this.settings = Object.assign({ quality: defaultQuality(), sens: 1, invertY: false, volume: 0.8, music: 0.6 }, loadSettings());
    const qs = new URLSearchParams(location.search);
    if (qs.get('q') && QUALITY[qs.get('q')]) this.settings.quality = qs.get('q');
    this.dev = qs.has('dev');
    this.q = this.settings.quality; this.cfg = QUALITY[this.q];
    this.canvas = $('c');
    this.renderer = createRenderer(this.canvas);
    this.renderer.shadowMap.enabled = this.cfg.shadows > 0;
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.post = new Post(this.renderer, this.q);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, 14000);
    this.input = new Input(this.canvas);
    this.bus = bus;
    // the sounds start cooking now, while the world is being built (they play after the first click or key)
    this.audio = new AudioSys(this);
    this.state = 'loading'; this.t = 0; this.last = performance.now();
    this.fly = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, speed: 30 };
    addEventListener('resize', () => { this.renderer.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); });
    window.__app = this;
  }
  async start() {
    let tip = Math.floor(Math.random() * TIPS.length);
    $('loadTip').innerHTML = TIPS[tip];
    const tipTimer = setInterval(() => { tip = (tip + 1) % TIPS.length; $('loadTip').innerHTML = TIPS[tip]; }, 4500);
    const progress = (p, msg) => { $('loadFill').style.width = (p * 100).toFixed(1) + '%'; $('loadLeaf').style.left = (p * 100).toFixed(1) + '%'; if (msg) $('loadText').textContent = msg + '…'; };
    // (the save first: a game saved in another age builds that age too, after the forest)
    this.prog = loadState() || newState();
    const startEra = this.prog.playTime > 5 && this.prog.era && this.prog.era !== 'forest' && AGE[this.prog.era] && AGE[this.prog.era].make ? this.prog.era : 'forest';
    const part = startEra !== 'forest' ? 0.62 : 1;
    this.sky = new Sky(this.scene, this.cfg);
    this.fx = new FX(this.scene, this.cfg); this.fx.eraNow = 'forest';
    this.eras = {};
    this.era = this.eras.forest = new ForestEra(this);
    await this.era.build((p, m) => progress(p * part, m));
    this.explore = new Explore(); this.explore.load(this.prog.seen);
    this.explores = { forest: this.explore };
    this.player = new Player(this);
    this.cam = new CamRig(this.camera, this); this.under = new Under(this);
    this.combat = new Combat(this);
    this.spawner = new Spawner(this, CAMPS);
    this.hud = new HUD(this); this.hud.setEra(this.era);
    this.wayBack = new WayBack(this);
    this.town = new Town(this, this.era.village);
    this.quests = new Quests(this);
    this.dialogue = new Dialogue(this);
    this.critters = new Critters(this);
    this.restore = new Restoration(this);
    this.boss = new Gloamhorn(this, this.era.ring);
    this.riding = new ForestRides(this, this.eras.forest);
    this.threads = new Threads(this); this.gear = new Gear(this); this.chests = new Chests(this); this.rests = new Rests(this); this.gather = new Gather(this); this.carriers = new Carriers(this); this.deliveries = new Deliveries(this); hookArmsTalk(); hookRocTalk(); hookNimbusTalk(); hookPearlTalk(); hookRunTalk(); hookEndTalk(); hookAfterTalk(); hookMorningTalk(); hookLakeTalk(); this.lake = new Lake(this, this.eras.forest);
    this.eras.forest.sys = { town: this.town, spawner: this.spawner, critters: this.critters, restore: this.restore, boss: this.boss, riding: this.riding };
    this.journal = new Journal(this);
    this.tunnel = new Tunnel(this);
    this.syncDoor();
    if (startEra !== 'forest') this.switchEra(await this.buildEra(startEra, (p, m) => progress(part + p * (1 - part), m)));
    syncHearts(this);      // (whether the Heart is home shows in every age that stands; switchEra does the later ones)
    // what Sprig wears (before Sprig is placed: it changes the health), and the chests of the age it starts in
    this.loadArms(); this.gear.load(); this.threads.build(this.era.id); this.chests.build(this.era.id); this.rests.build(this.era.id); this.gather.build(this.era.id);
    this.applySettings();
    // the pointer let go during play (Esc, or another window): stop and show the menu
    this.input.onLock = (on) => { if (!on && this.state === 'play' && this.input.wantLock && this.ready) this.pauseMenu(); };
    this.hookEvents();
    this.placeHero();
    clearInterval(tipTimer);
    // look at the world from the title camera, let the ground near it fill in, then show the title
    this.titleCam(0);
    this.camera.updateMatrixWorld();
    this.era.terrain.warm(this.camera, 30);
    for (let i = 0; i < 3; i++) this.era.update(1 / 60, this.camera, this.camera.position);
    this.ready = true;
    this.state = 'title';
    this.showTitle();
    $('loading').classList.add('gone'); setTimeout(() => $('loading').classList.add('hidden'), 1000);
    if (!window.__noLoop) requestAnimationFrame(t => this.loop(t));
  }
  showTitle() {
    $('title').classList.remove('hidden'); if (this.hud) this.hud.show(false);
    const menu = $('titleMenu'); menu.innerHTML = '';
    const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'mbtn ' + (cls || ''); b.textContent = label; b.onclick = fn; menu.appendChild(b); return b; };
    if (hasSave() && this.prog.playTime > 5) {
      add('Continue', 'main', () => this.beginPlay());
      const nb = add('New Game', '', () => {
        if (!nb.dataset.sure) { nb.dataset.sure = 1; nb.textContent = 'Start over? Click again'; return; }
        if (this.party) this.party.end(true); this.rests.cancel(); this.deliveries.stop(); this.gather.settle(false); wipeState(); this.prog = newState(); this.switchEra(this.eras.forest);
        for (const id in this.explores) this.explores[id].load('');
        this.spawner.reset(); for (const c of this.spawner.camps) { c.cleared = false; c.timer = 0; }
        this.critters.clear(); this.restore.sync(false); this.boss.sync(); this.lake.sync(); this.syncDoor(); syncHearts(this); this.loadArms(); this.gear.reset(); this.threads.busy = false; this.threads.syncAll(); for (const id in this.chests.byEra) this.chests.sync(id); for (const id in this.rests.byEra) this.rests.sync(id); this.placeHero(); this.sky.time = 9.5; this.beginPlay();
      });
    } else add('Play', 'main', () => this.beginPlay());
    if (hasSave() && this.prog.flags.intro) add('Watch the Opening', '', () => { $('title').classList.add('hidden'); this.hud.show(true); this.state = 'play'; this.input.wantLock = true; this.input.lock(); const keep = this.player.pos.clone(), yaw = this.player.yaw, tm = this.sky.time; playOpening(this, () => { this.player.place(keep.x, keep.z, yaw); this.setTime(tm, false); this.cam.snap(this.player.pos, yaw + Math.PI); }); });
    if (hasSave() && this.prog.playTime > 5) add('Map', '', () => { $('title').classList.add('hidden'); this.journal.open('map', 'title'); });
    add('Settings', '', () => { $('title').classList.add('hidden'); this.journal.open('settings', 'title'); });
    if (this.dev) add('Free camera', '', () => this.beginFly());
  }
  pauseMenu() { this.state = 'title'; this.input.wantLock = false; this.input.unlock(); this.showTitle(); }
  // the weapons in the save (older saves only know the Sproutblade), and the one in hand
  loadArms() { fixArms(this.prog); this.combat.cds = {}; this.player.setWeapon(this.prog.weapon, true); }
  // where the hero stands at the start: the saved place, or Sprig's doorstep
  placeHero() {
    const S = this.prog, sp = this.era.spawn, P = this.player;
    if (S.pos && S.playTime > 5 && S.era === this.era.id) {
      // (a place in mid-air over the clouds: the last checkpoint instead)
      const y = P.footing(S.pos[0], S.pos[2], S.pos[1]), c = y !== null ? { x: S.pos[0], z: S.pos[2], a: S.yaw } : S.checkpoint && S.checkpoint.era === S.era ? S.checkpoint : sp;
      P.place(c.x, c.z, c.a || 0, y ?? undefined); if (S.hp) P.hp = Math.max(1, Math.min(P.maxHp, S.hp)); if (S.time !== undefined) this.sky.time = S.time; }
    else P.place(sp.x, sp.z, sp.a);
    this.quests && this.quests.refresh();
  }
  beginFly() {
    $('title').classList.add('hidden');
    this.state = 'fly';
    const c = this.camera; this.fly.pos.copy(c.position);
    const d = new THREE.Vector3(); c.getWorldDirection(d); this.fly.yaw = Math.atan2(-d.x, -d.z); this.fly.pitch = Math.asin(clamp(d.y, -1, 1));
    this.input.wantLock = true; this.input.lock();
  }
  beginPlay() {
    $('title').classList.add('hidden');
    this.state = 'play'; this.hud.show(true);
    // a brand new game: the opening film first (Escape skips it), then the first quest
    if (this.quests.state('sprout') === -1 && !this.prog.flags.intro && !this.noIntro) {
      this.input.wantLock = true; this.input.lock();
      playOpening(this, () => {
        this.cam.snap(this.player.pos, this.player.yaw + Math.PI); this.quests.refresh();
        setTimeout(() => { if (this.quests.state('sprout') === -1) this.quests.start('sprout'); }, 1400);
      });
      return;
    }
    // a new game: the first quest begins once the title has gone
    if (this.quests.state('sprout') === -1 && this.era.id === 'forest') setTimeout(() => { if (this.quests.state('sprout') === -1 && this.era.id === 'forest') this.quests.start('sprout'); }, 2200);
    // (a game saved before the Green Door was found: its quest starts now)
    if (this.quests.state('guardian') === 'done' && this.quests.state('door') === -1) setTimeout(() => { if (this.quests.state('door') === -1) this.quests.start('door'); }, 2600);
    // (and one saved after the isles sang, before the way to the far future opened)
    if (this.quests.state('eye') === 'done' && this.quests.state('future') === -1) setTimeout(() => { if (this.quests.state('future') === -1) this.quests.start('future'); }, 2600);
    // (and one saved after AEGIS was free, before there was a way to the last evening)
    if (this.quests.state('aegis') === 'done' && this.quests.state('lastdoor') === -1) setTimeout(() => { if (this.quests.state('lastdoor') === -1) this.quests.start('lastdoor'); }, 2600);
    this.quests.refresh();
    this.cam.snap(this.player.pos, this.player.yaw + Math.PI);
    this.input.wantLock = true; this.input.lock();
  }
  // a slow circle around the valley, looking at the Time Tree
  titleCam(t) {
    const E = this.era, tr = E.tree, V = E.titleView || { r: 620, look: 120 }, a = 2.1 + t * 0.018;
    const x = tr.x + Math.sin(a) * V.r, z = tr.z + Math.cos(a) * V.r;
    const y = V.y !== undefined ? tr.gy + V.y : Math.max(E.T.height(x, z) + 40, 150) + 30;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(tr.x, tr.gy + V.look, tr.z);
  }
  updateFly(dt) {
    const I = this.input, F = this.fly;
    const [dx, dy] = I.look(); F.yaw -= dx; F.pitch = clamp(F.pitch - dy, -1.45, 1.45);
    if (I.wheel) F.speed = clamp(F.speed * (I.wheel < 0 ? 1.25 : 0.8), 3, 600);
    const fw = new THREE.Vector3(-Math.sin(F.yaw) * Math.cos(F.pitch), Math.sin(F.pitch), -Math.cos(F.yaw) * Math.cos(F.pitch));
    const rt = new THREE.Vector3(Math.cos(F.yaw), 0, -Math.sin(F.yaw));
    const v = new THREE.Vector3();
    if (I.held('KeyW')) v.add(fw); if (I.held('KeyS')) v.sub(fw);
    if (I.held('KeyD')) v.add(rt); if (I.held('KeyA')) v.sub(rt);
    if (I.held('KeyE') || I.held('Space')) v.y += 1; if (I.held('KeyQ') || I.held('ControlLeft')) v.y -= 1;
    const sp = F.speed * (I.held('ShiftLeft') ? 4 : 1);
    F.pos.addScaledVector(v, sp * dt);
    const E = this.era, g = E.camFloor ? E.camFloor(F.pos.x, F.pos.y, F.pos.z) : E.groundAt(F.pos.x, F.pos.z); if (F.pos.y < g + 1.6) F.pos.y = g + 1.6;
    this.camera.position.copy(F.pos);
    this.camera.lookAt(F.pos.x + fw.x, F.pos.y + fw.y, F.pos.z + fw.z);
    if (I.pressed('Escape') || (!I.locked && I.pressed('KeyP'))) { this.state = 'title'; this.input.wantLock = false; this.input.unlock(); this.showTitle(); }
  }
  update(dt) {
    this.t += dt; U.uTime.value += dt; lampOff();
    this.audio.update(dt);
    if (this.state === 'title') this.titleCam(this.t);
    else if (this.state === 'fly') this.updateFly(dt);
    const wasPlay = this.state === 'play';   // (an Escape that just closed a talk, a film or the journal doesn't also open the menu)
    if (this.state === 'menu') this.journal.update(dt);
    if (this.state === 'ages') this.updateAges(dt);
    if (this.doorWakes && this.state === 'play' && !this.director && !this.restore.cine) { this.doorWakes = false; this.wakeDoor(); }
    const live = this.state === 'play' || this.state === 'still' || this.state === 'talk' || this.state === 'cine';
    if (live) {
      // a hit freezes the action for a blink; a Time Slip slows the world (not the hero)
      const C = this.combat, hs = C.hitstop > 0; C.hitstop = Math.max(0, C.hitstop - dt);
      const hdt = hs ? dt * 0.02 : dt; this.wdt = hdt * C.slow;
      const talk = this.state === 'talk', cine = this.state === 'cine';
      if (talk) this.dialogue.update(dt);
      // (while talking, or in a little scene, the hero doesn't listen to the keys)
      if (talk || cine) this.input.enabled = false;
      if (cine) { this.input.enabled = true; if (this.director) this.director.update(dt); else this.restore.update(dt); this.input.enabled = false; } else C.heroInput(hdt);
      this.player.update(hdt);
      this.input.enabled = true;
      C.update(hdt, this.wdt);
      this.riding.update(dt);
      this.boss.update(this.wdt, dt);
      this.spawner.update(dt);
      this.town.update(dt, this.player.pos, this.player.yaw, this.camera, v => bark(this, v));
      this.quests.update(dt);
      if (!cine || this.director) this.restore.update(dt);
      this.critters.update(dt);
      if (this.party) this.party.update(dt);      // (Lantern Night)
      this.gear.update(dt); this.chests.update(dt); this.threads.update(dt); this.rests.update(dt, this.wdt); this.gather.update(dt); this.carriers.update(dt); this.deliveries.update(dt); this.lake.update(dt);
      this.updateHero(dt);
      const mark = this.riding && this.riding.runs && this.riding.runs.mark(), goal = mark || this.quests.target();
      this.hud.marker(this.era.guide && !mark ? this.era.guide.lead(goal, dt) : goal, this.camera);
      if (this.state === 'play') {
        this.cam.update(dt, this.input);
        const I = this.input, free = wasPlay && this.player.mode !== 'ko' && !this.travelling;
        if (wasPlay && (I.pressed('Escape') || (!I.locked && I.pressed('KeyP')))) this.pauseMenu();
        else if (free && I.pressed('KeyM')) this.journal.open('map');
        else if (free && I.pressed('KeyJ')) this.journal.open('quests');
        else if (free && I.pressed('KeyI')) this.journal.open('bag');
        else if (free && I.pressed('KeyG')) this.journal.open('armor');
        else if (free && I.pressed('KeyT')) this.journal.open('arms');
        else if (free && I.pressed('KeyY')) this.journal.open('steeds');
      }
    }
    const cam = this.camera;
    cam.updateMatrixWorld();
    const inPlay = this.state === 'play' || this.state === 'talk' || this.state === 'cine' || (this.state === 'menu' && this.journal.from !== 'title');
    const focus = inPlay ? this.player.pos : cam.position;
    if (inPlay) U.uPlayer.value.copy(this.player.pos); else U.uPlayer.value.set(0, -999, 0);
    U.uSee.value = this.state === 'play' || (this.director && this.director.see) ? 1 : 0;
    this.sky.update(this.state === 'menu' ? 0 : dt, cam, focus);   // (time stands still while the journal is open)
    this.under.update(dt); this.under.window(dt, this.player.pos, this.player.ride || this.player.below || this.player.pos.y < 5.6 ? 1 : 0);   // (5.6: on foot in the drowned chapel's bubble)
    if (this.state !== 'menu') afterStory(this, dt);
    this.era.update(dt, cam, focus);
    // drifting things around the camera (the player later)
    this.envT = (this.envT || 0) - dt;
    if (this.envT <= 0) { this.envT = 0.3; this.env = this.era.ambience(focus.x, focus.z, this.sky.night); this.env.ground = (x, z) => this.era.groundAt(x, z); this.env.water = (x, z) => this.era.waterAt(x, z); }
    this.fx.ambient(dt, focus, this.env);
    this.fx.update(live ? this.wdt : dt, cam);
    if (this.hud && live) this.hud.update(dt);
    // light shafts when the sun is on screen
    const sd = U.uSunDir.value, sp = new THREE.Vector3().copy(cam.position).addScaledVector(sd, 1000).project(cam);
    const onScreen = !this.tunnelView && !this.under.on && sp.z < 1 && Math.abs(sp.x) < 1.6 && Math.abs(sp.y) < 1.6;
    this.post.fx.sunUV = onScreen ? new THREE.Vector2(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5) : null;
    this.post.fx.raysK = onScreen ? (1 - this.sky.night) * 0.35 * clamp(1.6 - Math.hypot(sp.x, sp.y), 0, 1) : 0;
    this.input.endFrame();
  }
  // things that happen to the hero over time: drinking a Dew Tonic (R), being knocked out, the region
  updateHero(dt) {
    const P = this.player, S = this.prog, I = this.input;
    // someone to talk to (or something to read) close by
    if (this.state === 'play') {
      const R = this.riding, lk = this.lake.near(P);
      if (P.ride) {
        // on a steed: E climbs down (talk, plant and pick up on foot; only at the bottom of the lake one stays in the saddle for that)
        if (lk) this.hud.prompt(lk.html, lk.act ? 'E' : null); else this.hud.prompt(null);
        if (lk && lk.act && I.pressed('KeyE')) lk.use(); else if (I.pressed('KeyE') || (I.pressed('KeyH') && P.ride.offH)) P.ride.dismount();
      } else {
        const free = !this.combat.act && P.mode !== 'ko' && P.ground;
        const t = free ? (this.invite && this.invite.near(P.pos)) || this.town.talkTarget(P.pos, P.yaw) : null, sh = free && !t ? this.restore.near(P.pos) : null, ch = free && !t && !sh ? this.chests.near(P) : null, th = free && !t && !sh && !ch ? this.threads.near(P) : null, rs = free && !t && !sh && !ch && !th ? this.rests.near(P) : null, ga = free && !t && !sh && !ch && !th && !rs ? this.gather.near(P) : null, mt = free && !t && !sh && !ch && !th && !rs && !ga && !this.rests.on && R.canMount();
        const door = free && !t && !sh && !ch && !th && !rs && !ga && !mt ? this.nearDoor() : null;
        if (lk) { this.hud.prompt(lk.html, lk.act ? 'E' : null); if (lk.act && I.pressed('KeyE')) lk.use(); }
        else if (door) {
          if (door.want) { this.hud.prompt('Step through the <b>' + (this.era.doorName || 'Green Door') + '</b>'); if (I.pressed('KeyE') && !this.deliveries.noRide()) this.openAges(); }
          else this.hud.prompt('The <b>Green Door</b> is asleep · heal the roots of the Time Tree', null);
        }
        else if (t) { this.hud.prompt(this.deliveries.promptFor(t) || (t.verb ? t.verb + ' <b>' + t.name + '</b>' : 'Talk to <b>' + t.name + '</b>')); if (I.pressed('KeyE')) { if (t.use) t.use(); else this.dialogue.open(t); } }
        else if (sh) { const pr = this.restore.promptFor(sh); this.hud.prompt(pr.html, pr.act ? 'E' : null); if (pr.act && I.pressed('KeyE')) { if (pr.rest) this.restore.rest(sh); else this.restore.plant(sh); } }
        else if (ch) { this.hud.prompt(this.chests.promptFor(ch)); if (I.pressed('KeyE')) this.chests.open(ch); }
        else if (th) { this.hud.prompt(this.threads.promptFor(th)); if (I.pressed('KeyE')) this.threads.use(th); }
        else if (rs) { this.hud.prompt(this.rests.promptFor(rs)); if (I.pressed('KeyE')) this.rests.use(rs); }
        else if (ga) { this.hud.prompt(this.gather.promptFor(ga)); if (I.pressed('KeyE')) this.gather.use(ga); }
        else if (mt) { this.hud.prompt((R.mount.verb || 'Ride') + ' <b>' + R.mount.name + '</b>'); if (I.pressed('KeyE') && !this.deliveries.noRide()) R.mountUp(); }
        else this.hud.prompt(null);
        if (R.ready && P.mode !== 'ko' && !this.rests.on && (!I.pressed('KeyH') || !this.deliveries.noRide())) { if (R.keys) R.keys(dt, I); else if (I.pressed('KeyH')) R.call(); }
        // C: call the Lark (in Neon City, once it is awake)
        if (I.pressed('KeyC') && R.callCar && P.mode !== 'ko' && !this.rests.on && !this.deliveries.noRide()) R.callCar();
        // B: ask Byte (when it goes along with Sprig in Neon City)
        const B = this.town.byte; if (I.pressed('KeyB') && free && B && B.mode === 'follow' && !this.dialogue.on) this.dialogue.open(B);
      }
    }
    // (the first time a glide finds rising air: how to ride it)
    if (this.state === 'play' && this.era.id === 'sky' && this.hud.wayText && !S.flags.wayTip) { S.flags.wayTip = 1; this.hud.toast('The marker shows the <b>way</b> to your quest: over bridges, from stone to stone and up in the <b>rising air</b> (jump and hold <b>Space</b> to open your leaf).', '#bfe8ff'); }
    if (this.state === 'play' && P.mode === 'glide' && P.lift > 2 && !S.flags.draftTip) { S.flags.draftTip = 1; this.hud.toast('Rising air! <b>Let go of the movement keys</b> and it carries you up. Steer to glide away.', '#bfe8ff'); }
    if (this.state === 'play' && I.pressed('KeyR') && P.mode !== 'ko' && !this.combat.act) {
      if ((S.items.dew || 0) > 0 && P.hp < P.maxHp && !(P.healT > 0)) { S.items.dew--; P.healT = 0.9; P.healLeft = 45; this.bus.emit('drink'); this.fx.burst('heal', P.pos.x, P.pos.y + 0.8, P.pos.z, 18, 1.8, { up: 1 }); }
      else this.hud.pop(document.getElementById('hR'), 'shake');
    }
    if (P.healT > 0) { const k = Math.min(P.healT, dt) / 0.9 * 45; P.hp = Math.min(P.maxHp, P.hp + k); P.healT -= dt; if (Math.random() < dt * 20) this.fx.one('heal', P.pos.x + (Math.random() - 0.5) * 0.8, P.pos.y + Math.random() * 1.2, P.pos.z + (Math.random() - 0.5) * 0.8, 0, 1.2, 0, { life: 0.8 }); }
    // Sprig's leaf glows softly in the dark (not in films: they have their own light)
    this.leafK = damp(this.leafK || 0, this.director ? 0 : this.sky.night, 2, dt); if (this.leafK > 0.03) lamp({ x: P.pos.x, y: P.pos.y + 2.1, z: P.pos.z }, 12, '#d2eeb8', 1.1 * this.leafK);
    // knocked out: fade to black and wake up not far away with full health (wake.js)
    this.wayBack.update(dt);
    if (P.mode === 'ko') {
      this.koT = (this.koT || 0) + dt;
      if (this.koT > 1.5 && !this.koFade) { this.koFade = true; document.getElementById('fade').style.opacity = 1; }
      if (this.koT > 2.4) {
        // (whoever loses a weapon's trial wakes up beside it)
        const sp = this.koSpot || this.wayBack.spot(); this.koSpot = null;
        this.combat.clear(); this.spawner.reset(); this.boss.reset();
        P.place(sp.x, sp.z, sp.a ?? 0, sp.y); P.hp = P.maxHp; P.st = P.maxSt; P.mode = 'ground'; P.iframes = 2;
        this.cam.snap(P.pos, P.yaw + Math.PI);
        this.koT = 0; this.koFade = false; document.getElementById('fade').style.opacity = 0;
        this.hud.toast(sp.text, '#ffd66b'); this.wayBack.woke(sp); this.bus.emit('wake');
      }
    }
    // the map uncovers what Sprig has seen
    this.explT = (this.explT || 0) - dt;
    if (this.explT <= 0) { this.explT = 0.5; this.explore.mark(P.pos.x, P.pos.z, this.era.seeR || (P.pos.y - this.era.T.height(P.pos.x, P.pos.z) > 25 ? 320 : 200)); this.ribbonPull = ribbonPull(this); }
    // the region's name
    this.regT = (this.regT || 0) - dt;
    if (this.regT <= 0 && !this.director) {   // (a film has its own words: the place is named when it is over)
      this.regT = 0.5;
      const id = this.era.regionName(P.pos.x, P.pos.z);
      if (id !== this.regionId) {
        const [name, sub, quiet] = this.era.regionTitle(id), seen = this.bannerSeen || (this.bannerSeen = {});
        this.hud.setRegion(name);
        if (this.regionId !== undefined && !(this.boss && this.boss.awake) && (!seen[id] || (!quiet && this.t - seen[id] > 90))) this.banner(name, sub);
        seen[id] = this.t; this.regionId = id;
        if (!this.prog.found[id]) { this.prog.found[id] = 1; this.bus.emit('discover', { id, name }); }
      }
    }
    this.prog.playTime += dt;
    if (this.state === 'play' && !this.homing && due(this)) homecoming(this);
    if (this.prog.flags.lanternNight && !this.party) partyAgain(this);
    if (this.wantNight && this.state === 'play') { this.wantNight = false; nightAgain(this); }
    this.saveT = (this.saveT || 30) - dt;
    if (this.saveT <= 0 && this.state === 'play' && P.mode !== 'ko') { this.saveT = 30; this.save(); }
  }
  // a region's name across the screen
  banner(title, sub, ms = 3400) {
    // wait for a quest banner to finish first: the two share the top of the screen
    clearTimeout(this._bannerWait);
    const wait = (this.hud.qbUntil || 0) - performance.now();
    if (wait > 0) { this._bannerWait = setTimeout(() => this.banner(title, sub, ms), wait + 200); return; }
    this._bannerNow = [title, sub, ms];
    const el = document.getElementById('banner'); el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub || '';
    el.classList.add('on'); clearTimeout(this._bannerT); this._bannerT = setTimeout(() => el.classList.remove('on'), ms);
  }
  save() {
    if (this.homing && !this.homing.mark) return;      // (on the way home only the beginning of each part is written down)
    const P = this.player, S = this.prog;
    // (in mid-air over the clouds there is nothing to begin on again: the last good ground instead)
    const at = P.footing(P.pos.x, P.pos.z, P.pos.y) === null && P.safe ? P.safe : P.pos; S.pos = [at.x, at.y, at.z]; S.yaw = P.yaw; S.hp = P.hp; S.time = this.sky.time; S.era = this.era.id;
    // what has been seen of each age's map
    S.seen = this.explores.forest.save(); S.seenAt = S.seenAt || {}; for (const id in this.explores) if (id !== 'forest') S.seenAt[id] = this.explores[id].save();
    saveState(S);
  }
  hookEvents() {
    const b = this.bus;
    // (always this.prog itself: New Game makes a new one)
    b.on('amber', ({ n }) => { this.prog.amber += n; });
    b.on('loot', ({ item, n }) => { const S = this.prog; S.items[item] = (S.items[item] || 0) + n; this.hud.item(item, n); });
    b.on('campCleared', () => { if (this.player.mode !== 'ko') this.player.cheerT = 1.6; });
    for (const ev of ['questStart', 'questStep', 'questDone']) b.on(ev, () => this.save());
    // the Root Shrine by the Time Tree wakes the Green Door (once its own little film is over)
    b.on('restore', (e) => { if (e && e.id === 'tree' && !this.prog.flags.doorOpen) { this.prog.flags.doorOpen = 1; this.doorWakes = true; } });
  }
  // the Settings page changed something: mouse and sound now, graphics after a reload
  applySettings() {
    const st = this.settings;
    this.input.sens = +st.sens || 1; this.input.invertY = !!st.invertY;
    if (this.audio) this.audio.setVolumes(st.volume, st.music);
    try { localStorage.setItem('tt_settings', JSON.stringify(st)); } catch (e) {}
  }
  // ---------- travelling between healed Root Shrines ----------
  travelBlocked() {
    const P = this.player;
    if (P.mode === 'ko') return 'Sprig is knocked out.';
    if (this.travelling) return 'Sprig is already on the way.';
    if (this.rests.on) return 'The sleeping weapon will not let go. Win its trial first.';
    if (this.era.sys && this.era.sys.keeping && this.era.sys.keeping.on) return 'The ink will not let go!';
    if (this.deliveries.on) return 'Not now! There are three bowls of stew on your head.';
    if (this.boss && this.boss.awake) return 'Not now: ' + (this.boss.called || this.boss.title || 'Gloamhorn') + ' is fighting you!';
    const near = this.combat.enemies.some(e => e.alive && e.state !== 'dying' && (e.aggro || e.state === 'chase' || e.state === 'attack') && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 45);
    if (near) return 'Gloom creatures are after you. Get away from them first.';
    return null;
  }
  travel(id) {
    const R = this.restore.shrines[id];
    if (!R || !this.restore.healed(id) || this.travelBlocked()) return false;
    const s = R.s, sp = this.era.spawn, P = this.player, fade = $('fade'), rode = P.ride ? (P.ride.icon === 'car' ? 'car' : 'ride') : null;
    // land on the shrine's Mossbrook side, facing it
    const a = Math.atan2(sp.x - s.x, sp.z - s.z), x = s.x + Math.sin(a) * 7.5, z = s.z + Math.cos(a) * 7.5;
    this.travelling = true; this.state = 'cine'; this.hud.root.classList.add('cine');
    this.bus.emit('travel', { id, phase: 'go' });
    this.fx.burst('heal', P.pos.x, P.pos.y + 0.8, P.pos.z, 26, 2.4, { up: 1.4 });
    fade.style.background = '#0a1a08'; fade.style.opacity = 1;
    let t = 0, moved = false, wait = 0;
    this.director = { update: (dt) => {
      t += dt;
      if (!moved && t > 0.65) {
        moved = true;
        this.combat.clear(); P.place(x, z, a + Math.PI); P.st = P.maxSt;
        this.prog.checkpoint = { era: this.era.id, harp: this.era.id === 'sky' ? 1 : undefined, x, z, a: a + Math.PI, name: R.name };
        this.cam.snap(P.pos, P.yaw + Math.PI); this.camera.updateMatrixWorld();
        this.era.terrain.warm(this.camera, 40);
        this.explore.mark(x, z, 200);
      }
      // (a moment longer in the dark while the ground there loads)
      if (moved && this.era.terrain.pendingCount > 0 && wait < 1.6) { wait += dt; return; }
      if (moved && fade.style.opacity !== '0') {
        fade.style.opacity = 0;
        this.fx.burst('gold', P.pos.x, P.pos.y + 0.9, P.pos.z, 30, 2.6, { up: 1.2 }); this.fx.ring('heal', s.x, s.top, s.z, 0.6, 16, 2.5, { vy: 0.8 });
        this.bus.emit('travel', { id, phase: 'arrive' });
      }
      if (moved && t > 0.65 + wait + 0.55) {
        this.director = null; this.travelling = false; this.state = 'play'; this.hud.root.classList.remove('cine');
        setTimeout(() => { fade.style.background = ''; }, 700);
        this.hud.toast(`Sprig travelled to <b>${R.name.replace(/^The /, 'the ')}</b>`, '#b6ff7a');
        this.regT = 0; this.save();
        if (rode) setTimeout(() => { if (this.state === 'play' && !P.ride) { if (rode === 'car' && this.riding.callCar) this.riding.callCar(true); else this.riding.call(); } }, 500);
      }
    } };
    return true;
  }
  // ---------- the ages ----------
  // build an age the first time it is visited (while the tunnel plays)
  buildEra(id, progress = () => {}) {
    if (this.eras[id]) return Promise.resolve(this.eras[id]);
    if (this.building && this.building.id === id) return this.building.p;
    const e = AGE[id].make(this);
    const p = e.build(progress).then(() => { e.sys = id === 'sky' ? skySystems(this, e) : id === 'city' ? citySystems(this, e) : id === 'end' ? endSystems(this, e) : noSystems(); this.eras[id] = e; this.building = null; return e; });
    this.building = { id, p };
    return p;
  }
  // make an age the one being played: the things every age shares (the sky, the sun, the particles, the hero)
  // move into its scene, and its people, creatures and shrines take over
  switchEra(era) {
    const from = this.era; if (from === era) return;
    const M = this.eras.end && this.eras.end.morning; if (M && M.orin.seat && era.id !== 'end') M.orin.standUp(true);      // (somebody may still sit there)
    const P = this.player, sky = this.sky;
    if (P.ride) P.ride.dismount(true);
    // (the creatures of the age left behind go home: their camps are not won)
    if (this.spawner) this.spawner.reset();
    this.combat.clear(); this.combat.boss = null;
    for (const o of [sky.dome, sky.sun, sky.sun.target, sky.hemi, ...sky.clouds, this.fx.add.mesh, this.fx.norm.mesh, P.rig.root, P.rig.tailMesh, ...P.wield.trails.map(t => t.mesh)]) if (o) era.scene.add(o);
    this.scene = era.scene; this.era = era;
    Object.assign(this, era.sys);
    if (era.sys.enter) era.sys.enter();
    this.fx.eraNow = era.id; this.fx.flush();
    sky.setEra(AGE[era.id].keys || KEYS_FOREST, era.sky || {}); U.uWind.value = era.wind ?? 1;      // (at the end of time there is no wind)
    era.activate(); heartIn(era, !!this.prog.flags.homecoming);
    this.hud.setEra(era);
    if (!this.explores[era.id]) { const X = this.explores[era.id] = era.seeBox ? new Explore(...era.seeBox) : new Explore(); X.load((this.prog.seenAt || {})[era.id] || ''); }
    this.explore = this.explores[era.id];
    this.regionId = undefined; this.regT = 0; this.envT = 0; this.env = null; this.ribbonPull = null; this.goldDoor();
    this.quests.refresh();
    this.bus.emit('era', { id: era.id });
  }
  ageOpen(id) { const F = this.prog.flags; return id === 'forest' || (id === 'sky' && !!F.doorOpen) || (id === 'city' && (!!F.cityOpen || this.quests.state('future') !== -1)) || (id === 'end' && !!F.lastOpen); }
  // the forest's Green Door sleeps until the roots of the Time Tree are healed
  syncDoor() {
    const open = !!(this.prog.healed && this.prog.healed.tree);
    if (open) this.prog.flags.doorOpen = 1;
    this.eras.forest.portal.setOpen(!!this.prog.flags.doorOpen, true); this.goldDoor();
  }
  // once Orin's Ribbon has shown it the way, a little of the last evening's gold stays in the Green Door
  goldDoor() { const k = this.prog.flags.lastOpen ? 0.42 : 0; for (const id in this.eras) if (id !== 'end' && this.eras[id].portal && this.eras[id].portal.gold) this.eras[id].portal.gold(k); }
  nearDoor() { const D = this.era.portal, p = this.player.pos; return D && Math.hypot(p.x - D.x, p.z - D.z) < 8.5 && p.y > D.gy - 1.5 ? D : null; }
  // a short film: the runes turn green and the Door fills with light
  wakeDoor() {
    const D = this.eras.forest.portal; if (this.era.id !== 'forest') { D.setOpen(true, true); return; }
    const c = D.centre, f = D.front, side = new THREE.Vector3(Math.cos(D.face), 0, -Math.sin(D.face));
    const far = c.clone().addScaledVector(f, 30).addScaledVector(side, 9).add(new THREE.Vector3(0, 7, 0));
    const mid = c.clone().addScaledVector(f, 20).addScaledVector(side, 4).add(new THREE.Vector3(0, 3, 0));
    const near = c.clone().addScaledVector(f, 13.5).add(new THREE.Vector3(0, 0.6, 0));
    new Cinema(this, {
      mood: 'film', skipAfter: 1.5,
      shots: [{ dur: 2.4, from: [far, c], to: [mid, c] }, { dur: 3.8, from: [mid, c], to: [near, c] }],
      events: [
        { at: 0.7, fn: () => { D.setOpen(true); this.bus.emit('portalWake'); }, must: true },
        { at: 2.4, fn: () => titleCard('BY THE TIME TREE', 'THE GREEN DOOR', 'has woken', 3300, 'era') }
      ],
      captions: [{ at: 3.6, until: 6.1, text: 'Step onto the Door\'s stones and press <b>E</b> to travel through time.' }],
      onEnd: () => { D.setOpen(true, true); this.quests.refresh(); this.save(); }
    }).start();
  }
  // the Door's menu: the ages, in time order
  openAges() {
    if (this.era.id === 'forest' && this.quests.on('lastdoor', 'door') && this.prog.flags.orinRibbon && !this.prog.flags.lastOpen && !this.player.inCombat) return;   // (the last door opens by itself: game/end_story.js)
    const here = this.era.id, list = $('agesList'), el = $('ages'); list.innerHTML = '';
    this.state = 'ages'; this.input.wantLock = false; this.input.unlock();
    this.hud.prompt(null); this.hud.root.classList.add('cine');
    this.agesBtns = AGES.filter(A => !A.hidden || !A.hidden(this)).map((A, i) => {
      const b = document.createElement('button'), open = this.ageOpen(A.id), cur = A.id === here;
      b.className = 'age' + (cur ? ' here' : ''); b.disabled = cur || !open || !this.canTravelTo(A.id);
      b.innerHTML = `<i class="ageNum" style="--c:${A.color}">${i + 1}</i><div class="ageTxt"><b>${A.last && !open ? '?  ?  ?' : A.name}</b><span>${A.yearText} · ${cur ? 'You are here' : open ? A.sub : A.last ? 'A door that has no number' : 'The way there is still closed'}</span></div><em>${cur ? 'HERE' : open ? 'TRAVEL' : 'LOCKED'}</em>`;
      b.onclick = () => { if (b.disabled) return; this.closeAges(false); this.timeTravel(A.id); };
      list.appendChild(b); return b;
    });
    el.querySelector('small').textContent = 'THE ' + (this.era.doorName || 'Green Door').toUpperCase(); el.querySelector('.agesKeys').innerHTML = this.agesBtns.map((_, i) => `<kbd>${i + 1}</kbd>`).join(' ');
    el.classList.remove('hidden'); requestAnimationFrame(() => el.classList.add('on'));
    this.bus.emit('journal', { open: true });
  }
  canTravelTo(id) { return !!(AGE[id] && (AGE[id].make || id === 'forest')); }
  closeAges(back) {
    const el = $('ages'); el.classList.remove('on'); el.classList.add('hidden'); this.hud.root.classList.remove('cine');
    if (back) { this.state = 'play'; this.input.wantLock = true; this.input.lock(); this.bus.emit('journal', { open: false }); }
  }
  updateAges() {
    const I = this.input;
    if (I.pressed('Escape')) { this.closeAges(true); return; }
    for (let i = 0; i < AGES.length; i++) if (I.pressed('Digit' + (i + 1)) || I.pressed('Numpad' + (i + 1))) { const b = this.agesBtns && this.agesBtns[i]; if (b && !b.disabled) b.click(); }
  }
  // ---------- travelling through time ----------
  // Sprig walks into the Door's light, the world falls away into the green tunnel (where the next age is
  // built the first time), the years count up or down, and Sprig steps out of the other age's Door
  timeTravel(toId) {
    if (this.travelling || toId === this.era.id || !this.canTravelTo(toId)) return false;
    const from = this.era, A0 = AGE[from.id], A1 = AGE[toId], P = this.player, D = from.portal, fade = $('fade'), V3 = THREE.Vector3;
    this.travelling = true; this.save();
    if (P.ride) P.ride.dismount(true);
    let built = this.eras[toId] || null, failed = null;
    const loadEl = $('tunnelLoad'); loadEl.textContent = '';
    if (!built) this.buildEra(toId, (p, m) => { if (m) loadEl.textContent = m + '…'; }).then(e => { built = e; loadEl.textContent = ''; }).catch(e => { failed = e; showError(e); });
    this.state = 'cine'; this.hud.root.classList.add('cine'); this.hud.prompt(null); $('bars').classList.add('on');
    this.bus.emit('timeTravel', { phase: 'go', to: toId });
    const c = D.centre.clone(), f = D.front, start = P.pos.clone(), camFrom = this.camera.position.clone(), lookFrom = camFrom.clone().add(this.camera.getWorldDirection(new V3()).multiplyScalar(8));
    const inDoor = new V3(D.x + f.x * 0.4, D.gy + 0.9, D.z + f.z * 0.4), fov0 = this.camera.fov;
    let t = 0, phase = 'pull', tt = 0, at = 0, arrived = false, endPos = null, endLook = null, fromPos = null, fromLook = null, orbit = null;
    const minTunnel = this.eras[toId] ? 4.2 : 6.2;   // (a longer ride the first time: the age is being built)
    const arrive = () => {
      arrived = true;
      const E = built; this.switchEra(E);
      const D2 = E.portal, f2 = D2.front;
      // Sprig lands on the front of the dais, facing out (the camera then sits between Sprig and the Door)
      P.place(D2.x + f2.x * 5.2, D2.z + f2.z * 5.2, D2.face); P.rig.root.visible = false; P.rig.tailMesh.visible = false;
      this.cam.pitch = 0.16; this.cam.snap(P.pos, D2.face + Math.PI);
      endPos = this.camera.position.clone(); endLook = endPos.clone().add(this.camera.getWorldDirection(new V3()).multiplyScalar(8));
      // the arrival shot starts wide, in front of the Door and a little to one side, and swings round behind Sprig
      const side = new V3(Math.cos(D2.face), 0, -Math.sin(D2.face));
      fromPos = D2.centre.clone().addScaledVector(f2, 19).addScaledVector(side, -7).add(new V3(0, 3.5, 0)); fromLook = D2.centre.clone();
      orbit = { x: P.pos.x, z: P.pos.z, a0: Math.atan2(fromPos.x - P.pos.x, fromPos.z - P.pos.z), r0: Math.hypot(fromPos.x - P.pos.x, fromPos.z - P.pos.z), y0: fromPos.y,
        a1: Math.atan2(endPos.x - P.pos.x, endPos.z - P.pos.z), r1: Math.hypot(endPos.x - P.pos.x, endPos.z - P.pos.z), y1: endPos.y };
      // (round the side the shot starts on)
      let da = orbit.a1 - orbit.a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; orbit.da = da;
      this.camera.position.copy(fromPos); this.camera.lookAt(fromLook); this.camera.updateMatrixWorld();
      E.terrain.warm(this.camera, 40);
      this.tunnel.leave();
    };
    this.director = { film: true, mood: 'tunnel', update: (dt) => {
      t += dt;
      if (phase === 'pull') {
        // Sprig walks into the light; the camera comes in close behind; the Door brightens to white-green
        const k = smooth(0.15, 1.5, t);
        P.pos.lerpVectors(start, inDoor, k); P.vel.set(0, 0, 0); P.yaw = dampAngle(P.yaw, D.face + Math.PI, 8, dt); P.rig.root.position.copy(P.pos);
        const cp = c.clone().addScaledVector(f, lerp(9, 3.2, smooth(0, 1.7, t))).add(new V3(0, lerp(0.4, -0.6, k), 0));
        const e = smooth(0, 0.9, t);
        this.camera.position.lerpVectors(camFrom, cp, e); this.camera.lookAt(new V3().lerpVectors(lookFrom, c, e));
        this.camera.fov = fov0 + smooth(0.6, 1.7, t) * 22; this.camera.updateProjectionMatrix();
        D.u.uPull.value = smooth(0.2, 1.6, t);
        if (t > 1.05 && fade.style.opacity !== '1') { fade.style.transition = 'opacity .55s'; fade.style.background = A1.last || A0.last ? '#fff0cc' : '#d8ffe4'; fade.style.opacity = 1; }
        if (t > 1.75) {
          phase = 'tunnel'; tt = 0;
          this.tunnel.begin({ year: A0.year, name: A0.name, last: A0.last }, { year: A1.year, name: A1.name, last: A1.last });
          this.tunnelView = true; P.rig.root.visible = false; D.u.uPull.value = 0;
          this.camera.fov = fov0; this.camera.updateProjectionMatrix();
          fade.style.transition = 'opacity .7s'; fade.style.opacity = 0;
        }
        return;
      }
      if (phase === 'tunnel') {
        tt += dt;
        if (failed) { phase = 'end'; this.tunnel.end(); this.tunnelView = false; this.endTravel(); return; }
        if (built && !arrived && tt > minTunnel) arrive();
        if (this.tunnel.update(dt) && arrived) {
          // out of the tunnel's mouth: a white flash, then the new age
          phase = 'arrive'; at = 0; this.tunnel.end(); this.tunnelView = false;
          fade.style.transition = 'none'; fade.style.background = '#ffffff'; fade.style.opacity = 1; void fade.offsetWidth;
          fade.style.transition = 'opacity 1.3s'; fade.style.opacity = 0;
          P.rig.root.visible = true; P.rig.tailMesh.visible = true;
          const E = this.era, D2 = E.portal, f2 = D2.front;
          P.vel.set(f2.x * 1.5, 5.5, f2.z * 1.5); P.ground = false; P.mode = 'air';
          this.fx.burst('magic', D2.centre.x + f2.x, D2.centre.y - 2, D2.centre.z + f2.z, 40, 4, { up: 1 }); this.fx.burst('gold', P.pos.x, P.pos.y + 1, P.pos.z, 24, 2.6, { up: 1.2 });
          this.bus.emit('timeTravel', { phase: 'arrive', to: E.id });
          titleCard(A1.yearText, A1.name, E.id === 'sky' ? 'The first days' : E.id === 'city' ? 'The far future' : E.id === 'end' ? (over() ? 'And after that, another one' : 'Where nothing is ever over') : 'Home again', 4400, 'era ' + E.id);
        }
        return;
      }
      if (phase === 'arrive') {
        at += dt;
        const k = smooth(0.4, 3.6, at), O = orbit, a = O.a0 + O.da * k, r = lerp(O.r0, O.r1, k);
        this.camera.position.set(O.x + Math.sin(a) * r, lerp(O.y0, O.y1, k), O.z + Math.cos(a) * r);
        this.camera.lookAt(new V3().lerpVectors(fromLook, endLook, smooth(0.6, 3.6, at))); this.camera.updateMatrixWorld();
        if (at > 3.7) { phase = 'end'; this.endTravel(toId); }
      }
    } };
    return true;
  }
  endTravel(toId) {
    const P = this.player, fade = $('fade');
    this.director = null; this.travelling = false; this.state = 'play';
    this.hud.root.classList.remove('cine'); $('bars').classList.remove('on');
    setTimeout(() => { fade.style.background = ''; fade.style.transition = ''; }, 1400);
    P.rig.root.visible = true; P.rig.tailMesh.visible = true;
    this.cam.snap(P.pos, this.cam.yaw);
    if (toId === 'sky' && !this.prog.flags.skyVisited) { this.prog.flags.skyVisited = 1; this.quests.advance('door', 'step'); }
    if (toId === 'city' && !this.prog.flags.cityVisited) { this.prog.flags.cityVisited = 1; this.quests.advance('future', 'step'); }
    this.regT = 0; this.save();
    this.input.wantLock = true; this.input.lock();
  }
  render() {
    if (this.tunnelView) this.post.render(this.tunnel.scene, this.tunnel.camera);
    else { if (this.era.preRender) this.era.preRender(this.renderer, this.camera); this.post.render(this.scene, this.camera); }
  }
  loop(now) {
    // (asked for first: one mistake in one frame must never stop the whole game)
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (this.manual) return;
    try { this.update(dt); this.render(); this.post.adapt(now); this.slips = Math.max(0, (this.slips || 0) - 0.05); }
    catch (e) { this.slip(e); }
  }
  // something went wrong in this frame: write it down and go on; if it goes on going wrong, say so (the game is saved)
  slip(e) {
    this.slips = (this.slips || 0) + 1; if (this.slips < 4) console.error(e); try { this.input.endFrame(); } catch (_) {}
    if (this.slips > 150 && !this.slipTold) { this.slipTold = true; this.hud && this.hud.toast('Something got stuck. Your journey is saved: <b>load the page again</b> to go on.', '#ffb0a0'); }
  }
  // ---------- for tests ----------
  tick(dt = 1 / 60, draw = false) { this.manual = true; this.update(dt); if (draw) this.render(); }
  look(px, py, pz, tx, ty, tz) { this.state = 'still'; document.getElementById('title').classList.add('hidden'); this.camera.position.set(px, py, pz); this.camera.lookAt(tx, ty, tz); this.camera.updateMatrixWorld(); }
  // the same, with heights above the ground
  lookG(px, pz, ph, tx, tz, th) { const T = this.era.T; this.look(px, T.height(px, pz) + ph, pz, tx, T.height(tx, tz) + th, tz); }
  setTime(h, freeze = true) { this.sky.time = h; this.sky.frozen = freeze; this.sky.apply(); }
  play(intro = false) { this.noIntro = !intro; this.beginPlay(); }
  key(code, down) { if (down) { if (!this.input.down.has(code)) this.input.hit.add(code); this.input.down.add(code); } else { this.input.down.delete(code); this.input.up.add(code); } }
}

const app = new App();
app.start().catch(showError);
