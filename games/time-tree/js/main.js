// TIME TREE: The Stolen Heart. The app: the renderer, the main loop, loading an era, the title screen and
// (for now) a free-flying camera to look around the world. The hero, fighting, the village, quests and the
// rest are added on top of this.
import { THREE, QUALITY, defaultQuality, createRenderer, U, clamp, damp, lerp, smooth, bus } from './core/engine.js';
import { Post } from './core/post.js';
import { Input } from './core/input.js';
import { Sky } from './world/sky.js';
import { FX } from './world/fx.js';
import { ForestEra, CAMPS } from './world/forest_world.js';
import { Player } from './actors/player.js';
import { CamRig } from './actors/camera.js';
import { Spawner } from './actors/enemies.js';
import { Combat } from './game/combat.js';
import { newState, loadState, saveState, hasSave, wipeState } from './game/state.js';
import { HUD } from './ui/hud.js';
import { Town } from './actors/npc.js';
import { Dialogue } from './game/dialogue.js';
import { Quests } from './game/quests.js';
import { bark } from './game/story.js';
import { Restoration } from './game/restore.js';
import { Critters } from './actors/critters.js';
import { Gloamhorn } from './actors/gloamhorn.js';
import { Riding } from './actors/riding.js';
import { playOpening } from './game/opening.js';
import { Explore } from './game/explore.js';
import { Journal } from './ui/journal.js';
import { AudioSys } from './audio/audio.js';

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
    this.sky = new Sky(this.scene, this.cfg);
    this.fx = new FX(this.scene, this.cfg);
    this.era = new ForestEra(this);
    await this.era.build(progress);
    this.prog = loadState() || newState();
    this.explore = new Explore(); this.explore.load(this.prog.seen);
    this.player = new Player(this);
    this.cam = new CamRig(this.camera, this);
    this.combat = new Combat(this);
    this.spawner = new Spawner(this, CAMPS);
    this.hud = new HUD(this); this.hud.setEra(this.era);
    this.town = new Town(this, this.era.village);
    this.quests = new Quests(this);
    this.dialogue = new Dialogue(this);
    this.critters = new Critters(this);
    this.restore = new Restoration(this);
    this.boss = new Gloamhorn(this, this.era.ring);
    this.riding = new Riding(this);
    this.journal = new Journal(this);
    this.applySettings();
    // the pointer let go during play (Esc, or another window): stop and show the menu
    this.input.onLock = (on) => { if (!on && this.state === 'play' && this.input.wantLock && this.ready) this.pauseMenu(); };
    this.hookEvents();
    this.placeHero();
    clearInterval(tipTimer);
    // look at the world from the title camera, let the ground near it fill in, then show the title
    this.titleCam(0);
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
        wipeState(); this.prog = newState(); this.explore.load(''); this.spawner.reset(); for (const c of this.spawner.camps) { c.cleared = false; c.timer = 0; }
        this.critters.clear(); this.restore.sync(false); this.boss.sync(); this.placeHero(); this.sky.time = 9.5; this.beginPlay();
      });
    } else add('Play', 'main', () => this.beginPlay());
    if (hasSave() && this.prog.flags.intro) add('Watch the Opening', '', () => { $('title').classList.add('hidden'); this.hud.show(true); this.state = 'play'; this.input.wantLock = true; this.input.lock(); const keep = this.player.pos.clone(), yaw = this.player.yaw, tm = this.sky.time; playOpening(this, () => { this.player.place(keep.x, keep.z, yaw); this.setTime(tm, false); this.cam.snap(this.player.pos, yaw + Math.PI); }); });
    if (hasSave() && this.prog.playTime > 5) add('Map', '', () => { $('title').classList.add('hidden'); this.journal.open('map', 'title'); });
    add('Settings', '', () => { $('title').classList.add('hidden'); this.journal.open('settings', 'title'); });
    if (this.dev) add('Free camera', '', () => this.beginFly());
  }
  pauseMenu() { this.state = 'title'; this.input.wantLock = false; this.input.unlock(); this.showTitle(); }
  // where the hero stands at the start: the saved place, or Sprig's doorstep
  placeHero() {
    const S = this.prog, sp = this.era.spawn, P = this.player;
    if (S.pos && S.playTime > 5 && S.era === this.era.id) { P.place(S.pos[0], S.pos[2], S.yaw || 0); if (S.hp) P.hp = Math.max(1, Math.min(P.maxHp, S.hp)); if (S.time !== undefined) this.sky.time = S.time; }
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
    if (this.quests.state('sprout') === -1) setTimeout(() => { if (this.quests.state('sprout') === -1) this.quests.start('sprout'); }, 2200);
    this.quests.refresh();
    this.cam.snap(this.player.pos, this.player.yaw + Math.PI);
    this.input.wantLock = true; this.input.lock();
  }
  // a slow circle around the valley, looking at the Time Tree
  titleCam(t) {
    const tr = this.era.tree, a = 2.1 + t * 0.018, r = 620;
    const x = tr.x + Math.sin(a) * r, z = tr.z + Math.cos(a) * r;
    const y = Math.max(this.era.T.height(x, z) + 40, 150) + 30;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(tr.x, tr.gy + 120, tr.z);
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
    const g = this.era.groundAt(F.pos.x, F.pos.z); if (F.pos.y < g + 1.6) F.pos.y = g + 1.6;
    this.camera.position.copy(F.pos);
    this.camera.lookAt(F.pos.x + fw.x, F.pos.y + fw.y, F.pos.z + fw.z);
    if (I.pressed('Escape') || (!I.locked && I.pressed('KeyP'))) { this.state = 'title'; this.input.wantLock = false; this.input.unlock(); this.showTitle(); }
  }
  update(dt) {
    this.t += dt; U.uTime.value += dt;
    this.audio.update(dt);
    if (this.state === 'title') this.titleCam(this.t);
    else if (this.state === 'fly') this.updateFly(dt);
    const wasPlay = this.state === 'play';   // (an Escape that just closed a talk, a film or the journal doesn't also open the menu)
    if (this.state === 'menu') this.journal.update(dt);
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
      this.updateHero(dt);
      this.hud.marker(this.quests.target(), this.camera);
      if (this.state === 'play') {
        this.cam.update(dt, this.input);
        const I = this.input, free = wasPlay && this.player.mode !== 'ko' && !this.travelling;
        if (wasPlay && (I.pressed('Escape') || (!I.locked && I.pressed('KeyP')))) this.pauseMenu();
        else if (free && I.pressed('KeyM')) this.journal.open('map');
        else if (free && I.pressed('KeyJ')) this.journal.open('quests');
        else if (free && I.pressed('KeyI')) this.journal.open('bag');
      }
    }
    const cam = this.camera;
    cam.updateMatrixWorld();
    const inPlay = this.state === 'play' || this.state === 'talk' || this.state === 'cine' || (this.state === 'menu' && this.journal.from !== 'title');
    const focus = inPlay ? this.player.pos : cam.position;
    if (inPlay) U.uPlayer.value.copy(this.player.pos); else U.uPlayer.value.set(0, -999, 0);
    this.sky.update(this.state === 'menu' ? 0 : dt, cam, focus);   // (time stands still while the journal is open)
    this.era.update(dt, cam, focus);
    // drifting things around the camera (the player later)
    this.envT = (this.envT || 0) - dt;
    if (this.envT <= 0) { this.envT = 0.3; this.env = this.era.ambience(focus.x, focus.z, this.sky.night); this.env.ground = (x, z) => this.era.groundAt(x, z); this.env.water = (x, z) => this.era.waterAt(x, z); }
    this.fx.ambient(dt, focus, this.env);
    this.fx.update(live ? this.wdt : dt, cam);
    if (this.hud && live) this.hud.update(dt);
    // light shafts when the sun is on screen
    const sd = U.uSunDir.value, sp = new THREE.Vector3().copy(cam.position).addScaledVector(sd, 1000).project(cam);
    const onScreen = sp.z < 1 && Math.abs(sp.x) < 1.6 && Math.abs(sp.y) < 1.6;
    this.post.fx.sunUV = onScreen ? new THREE.Vector2(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5) : null;
    this.post.fx.raysK = onScreen ? (1 - this.sky.night) * 0.35 * clamp(1.6 - Math.hypot(sp.x, sp.y), 0, 1) : 0;
    this.input.endFrame();
  }
  // things that happen to the hero over time: drinking a Dew Tonic (R), being knocked out, the region
  updateHero(dt) {
    const P = this.player, S = this.prog, I = this.input;
    // someone to talk to (or something to read) close by
    if (this.state === 'play') {
      const R = this.riding;
      if (P.ride) {
        // on a steed: E climbs down (talk, plant and pick up on foot)
        this.hud.prompt(null);
        if (I.pressed('KeyE')) R.dismount();
      } else {
        const free = !this.combat.act && P.mode !== 'ko' && P.ground;
        const t = free ? this.town.talkTarget(P.pos, P.yaw) : null, sh = free && !t ? this.restore.near(P.pos) : null, mt = free && !t && !sh && R.canMount();
        if (t) { this.hud.prompt(t.verb ? t.verb + ' <b>' + t.name + '</b>' : 'Talk to <b>' + t.name + '</b>'); if (I.pressed('KeyE')) this.dialogue.open(t); }
        else if (sh) { const pr = this.restore.promptFor(sh); this.hud.prompt(pr.html, pr.act ? 'E' : null); if (pr.act && I.pressed('KeyE')) { if (pr.rest) this.restore.rest(sh); else this.restore.plant(sh); } }
        else if (mt) { this.hud.prompt('Ride <b>' + R.mount.name + '</b>'); if (I.pressed('KeyE')) R.mountUp(); }
        else this.hud.prompt(null);
        if (I.pressed('KeyH') && R.ready && P.mode !== 'ko') R.call();
      }
    }
    if (this.state === 'play' && I.pressed('KeyR') && P.mode !== 'ko' && !this.combat.act) {
      if ((S.items.dew || 0) > 0 && P.hp < P.maxHp && !(P.healT > 0)) { S.items.dew--; P.healT = 0.9; P.healLeft = 45; this.bus.emit('drink'); this.fx.burst('heal', P.pos.x, P.pos.y + 0.8, P.pos.z, 18, 1.8, { up: 1 }); }
      else this.hud.pop(document.getElementById('hR'), 'shake');
    }
    if (P.healT > 0) { const k = Math.min(P.healT, dt) / 0.9 * 45; P.hp = Math.min(P.maxHp, P.hp + k); P.healT -= dt; if (Math.random() < dt * 20) this.fx.one('heal', P.pos.x + (Math.random() - 0.5) * 0.8, P.pos.y + Math.random() * 1.2, P.pos.z + (Math.random() - 0.5) * 0.8, 0, 1.2, 0, { life: 0.8 }); }
    // knocked out: fade to black, wake up in Mossbrook (or at the last shrine) with full health
    if (P.mode === 'ko') {
      this.koT = (this.koT || 0) + dt;
      if (this.koT > 1.5 && !this.koFade) { this.koFade = true; document.getElementById('fade').style.opacity = 1; }
      if (this.koT > 2.4) {
        const sp = this.prog.checkpoint || this.era.spawn;
        this.combat.clear(); this.spawner.reset(); this.boss.reset();
        P.place(sp.x, sp.z, sp.a ?? 0); P.hp = P.maxHp; P.st = P.maxSt; P.mode = 'ground'; P.iframes = 2;
        this.cam.snap(P.pos, P.yaw + Math.PI);
        this.koT = 0; this.koFade = false; document.getElementById('fade').style.opacity = 0;
        this.hud.toast('Sprig woke up ' + (sp.name ? 'at the shrine in <b>' + sp.name + '</b>' : 'in <b>Mossbrook</b>'), '#ffd66b'); this.bus.emit('wake');
      }
    }
    // the map uncovers what Sprig has seen
    this.explT = (this.explT || 0) - dt;
    if (this.explT <= 0) { this.explT = 0.5; this.explore.mark(P.pos.x, P.pos.z, P.pos.y - this.era.T.height(P.pos.x, P.pos.z) > 25 ? 320 : 200); }
    // the region's name
    this.regT = (this.regT || 0) - dt;
    if (this.regT <= 0) {
      this.regT = 0.5;
      const id = this.era.regionName(P.pos.x, P.pos.z);
      if (id !== this.regionId) {
        const [name, sub] = this.era.regionTitle(id), seen = this.bannerSeen || (this.bannerSeen = {});
        this.hud.setRegion(name);
        if (this.regionId !== undefined && (!seen[id] || this.t - seen[id] > 90)) this.banner(name, sub);
        seen[id] = this.t; this.regionId = id;
        if (!this.prog.found[id]) { this.prog.found[id] = 1; this.bus.emit('discover', { id, name }); }
      }
    }
    this.prog.playTime += dt;
    this.saveT = (this.saveT || 30) - dt;
    if (this.saveT <= 0 && this.state === 'play' && P.mode !== 'ko') { this.saveT = 30; this.save(); }
  }
  // a region's name across the screen
  banner(title, sub, ms = 3400) {
    const el = document.getElementById('banner'); el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub || '';
    el.classList.add('on'); clearTimeout(this._bannerT); this._bannerT = setTimeout(() => el.classList.remove('on'), ms);
  }
  save() {
    const P = this.player, S = this.prog;
    S.pos = [P.pos.x, P.pos.y, P.pos.z]; S.yaw = P.yaw; S.hp = P.hp; S.time = this.sky.time; S.era = this.era.id; S.seen = this.explore.save();
    saveState(S);
  }
  hookEvents() {
    const b = this.bus, S = this.prog;
    b.on('amber', ({ n }) => { S.amber += n; });
    b.on('loot', ({ item, n }) => { S.items[item] = (S.items[item] || 0) + n; this.hud.item(item, n); });
    b.on('campCleared', () => { if (this.player.mode !== 'ko') this.player.cheerT = 1.6; });
    for (const ev of ['questStart', 'questStep', 'questDone']) b.on(ev, () => this.save());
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
    if (this.boss && this.boss.awake) return 'Not now: Gloamhorn is fighting you!';
    const near = this.combat.enemies.some(e => e.alive && e.state !== 'dying' && (e.aggro || e.state === 'chase' || e.state === 'attack') && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 45);
    if (near) return 'Gloom creatures are after you. Get away from them first.';
    return null;
  }
  travel(id) {
    const R = this.restore.shrines[id];
    if (!R || !this.restore.healed(id) || this.travelBlocked()) return false;
    const s = R.s, sp = this.era.spawn, P = this.player, fade = $('fade'), rode = !!P.ride;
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
        this.prog.checkpoint = { x, z, a: a + Math.PI, name: R.name };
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
        this.hud.toast(`Sprig travelled to <b>${R.name}</b>`, '#b6ff7a');
        this.regT = 0; this.save();
        if (rode) setTimeout(() => { if (this.state === 'play' && !P.ride) this.riding.call(); }, 500);
      }
    } };
    return true;
  }
  render() { this.post.render(this.scene, this.camera); }
  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (!this.manual) { this.update(dt); this.render(); this.post.adapt(now); }
    requestAnimationFrame(t => this.loop(t));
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
