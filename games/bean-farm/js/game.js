// The game itself: inventory and coins, XP and levels, using tools on plots, talking to beans,
// selling and buying, time of day, weather days, regions and gates, and saving.
import { THREE, clamp, rand, pick, bus } from './engine.js';
import { CROPS, ITEMS, TOOLS, BUILDS, CREATURES, VARIETIES, ACCESSORIES, REGIONS, QUESTS, SHOPS, NPCS, LEVEL_UNLOCKS, FIELD_SIZES, FIELD_COST, PEN_BASE, MOIST_TIME, DAY_LEN, xpFor, BASIC_CROPS, T as TILE } from './data.js';
import { regionAt, FARM, POND, LAKE, PEN, AREAS, STALLS, ANCIENT } from './world.js';
import { gridAt, tileCenter, key } from './farm.js';
import { produceModel } from './crops.js';
import { rollWeather, WEATHER } from './sky.js';
import { randomName } from './creatures.js';
import { save as saveState } from './save.js';
import { sfx, setMusic, setAmbience } from './audio.js';

const TRAVEL = { farm: [-16, -10.6], village: [56, 0], meadow: [0, -40], mushroom: [-42, 0], pumpkin: [0, 40], crystal: [85, -40], rainbow: [85, 40], woods: [-46, -65] };
const MOOD = { farm: 0, village: 1, meadow: 2, pumpkin: 2, rainbow: 2, mushroom: 3, crystal: 3, woods: 3 };

export class Game {
  constructor(o) {
    Object.assign(this, o);       // S, scene, camera, renderer, world, sky, fx, farm, player, cam, npcs, creatures, builder, quests, events, ui, input
    this.sfx = sfx; this.region = 'farm'; this.speaking = false; this.talkingTo = null; this.saveT = 20; this.stepT = 0;
    this.tmpV = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.mouseTile = null; this.party = false;
    bus.on('questStart', ({ Q }) => { this.ui.toast((Q.main ? '★ New quest: ' : 'New quest: ') + '*' + Q.title + '*', 'quest'); sfx.alert(); });
    bus.on('questDone', ({ id, Q }) => this.questDone(id, Q));
  }
  get hours() { return this.S.time / 60; }
  get night() { return this.sky.night; }

  // ---------- inventory ----------
  count(id) { return (this.S.inv[id] || 0) + (this.S.shed[id] || 0); }
  bagCount(id) { return this.S.inv[id] || 0; }
  slotsUsed() { return Object.keys(this.S.inv).filter(k => this.S.inv[k] > 0).length; }
  give(id, n = 1, silent = false) {
    const S = this.S; if (!ITEMS[id] || n <= 0) return null;
    let where = 'bag';
    if (S.inv[id] || this.slotsUsed() < S.slots) S.inv[id] = (S.inv[id] || 0) + n;
    else { S.shed[id] = (S.shed[id] || 0) + n; where = 'shed'; if (!silent) this.ui.toast('🎒 Backpack full! Sent *' + ITEMS[id].name + '* to the storage shed.', 'info'); }
    return where;
  }
  take(id, n = 1) {
    const S = this.S; if (this.count(id) < n) return false;
    const a = Math.min(n, S.inv[id] || 0); S.inv[id] = (S.inv[id] || 0) - a; if (S.inv[id] <= 0) delete S.inv[id];
    const b = n - a; if (b) { S.shed[id] -= b; if (S.shed[id] <= 0) delete S.shed[id]; }
    return true;
  }
  addCoins(n, silent) {
    this.S.coins += n; if (n > 0) { this.S.stats.earned += n; if (!silent) { sfx.coin(Math.ceil(n / 40)); } }
    const p = this.player.pos; if (n > 0) this.ui.float(`+${n} <b class="coin"></b>`, p.x, p.y + 2.2, p.z, 'gold');
  }
  spend(n) { if (this.S.coins < n) { sfx.error(); this.ui.toast('Not enough coins! You need ' + n + ' 🪙.', 'bad'); return false; } this.S.coins -= n; sfx.buy(); return true; }
  addXP(n) {
    const S = this.S; S.xp += n;
    const p = this.player.pos; this.ui.float(`+${n} XP`, p.x + 0.6, p.y + 1.8, p.z, 'xp');
    while (S.xp >= xpFor(S.level)) { S.xp -= xpFor(S.level); S.level++; this.levelUp(); }
  }
  levelUp() {
    const S = this.S, p = this.player.pos;
    sfx.levelup(); this.fx.burst('confetti', p.x, p.y, p.z, 40); this.player.bean.play('celebrate'); this.player.lock = 1.4; this.cam.pulse(1);
    this.ui.banner('LEVEL ' + S.level + '!', LEVEL_UNLOCKS[S.level] ? 'New: *' + LEVEL_UNLOCKS[S.level] + '*' : 'Keep farming, bean!', 'level');
    for (const v of Object.keys(VARIETIES)) if (VARIETIES[v].unlock.lvl === S.level) this.ui.toast('🫘 New bean variety in your wardrobe: *' + VARIETIES[v].name + '*', 'good');
    this.checkRegions(); this.quests.refresh();
  }
  canCap() { return TOOLS[1].cap[this.S.tools.can - 1]; }

  // ---------- tools ----------
  selectTool(i) { this.S.tool = i; this.ui.lastHud = ''; this.player.bean.setHold(TOOLS[i].id === 'seeds' ? 'seeds' : TOOLS[i].id, this.S.tools[TOOLS[i].id]); }
  seedsOwned() { return Object.keys(CROPS).filter(c => this.count(c + '_seed') > 0); }
  cycleSeed(d) {
    const list = this.seedsOwned(); if (!list.length) { this.ui.toast('You have no seeds. Buy some at the *Seed Crate*!', 'bad'); return; }
    const i = list.indexOf(this.S.seed); this.S.seed = list[(i + d + list.length) % list.length]; this.ui.lastHud = '';
    this.ui.toast(CROPS[this.S.seed].icon + ' Planting *' + CROPS[this.S.seed].name + '* (' + this.count(this.S.seed + '_seed') + ' seeds)', 'info'); sfx.click();
  }

  // ---------- what's in front of the bean ----------
  aimTile() {
    const P = this.player;
    if (this.mouseTile && performance.now() - this.input.mouse.moved < 2500) return this.mouseTile;
    const x = P.pos.x + P.aim.x * 1.15, z = P.pos.z + P.aim.z * 1.15;
    return gridAt(x, z);
  }
  // decide what E would do on a plot
  plotAction(i, j) {
    const F = this.farm, S = this.S, p = F.plot(i, j), tool = TOOLS[S.tool].id, smart = S.settings.smart;
    const st = F.stageOf(p), C = p && p.c ? CROPS[p.c] : null;
    const A = (name, label, t, ok = true) => ({ name, label, tool: t, ok });
    if (F.blockedBy(i, j)) return A('none', BUILDS[F.blockedBy(i, j).type].name, tool, false);
    if (F.ready(p)) return A('harvest', 'Harvest ' + C.name, 'basket');
    if (tool === 'fert' && p && p.t && (p.f || 0) < S.tools.fert) { const has = this.count('super_fert') ? 'super_fert' : this.count('fertilizer') ? 'fertilizer' : null; if (has) return A('fert', 'Fertilize (' + ITEMS[has].name + ')', 'fert'); if (!smart) return A('none', 'No fertilizer left', 'fert', false); }
    if (tool === 'can' && p && p.t) { if (S.water <= 0) return A('none', 'Watering can is empty! Refill at the *well* or *pond*', 'can', false); return A('water', p.m > 0 ? 'Water again' : 'Water', 'can'); }
    if (tool === 'basket' && p && p.c && !smart) return A('none', C.name + ' is growing (' + Math.floor(p.g / C.grow * 100) + '%)', 'basket', false);
    if (tool === 'seeds' && p && p.t && !p.c) {
      if (!this.count(S.seed + '_seed')) { const any = this.seedsOwned()[0]; if (any) { S.seed = any; this.ui.lastHud = ''; } else return A('none', 'No seeds! Buy some at the *Seed Crate*', 'seeds', false); }
      return A('plant', 'Plant ' + CROPS[S.seed].name, 'seeds');
    }
    if (tool === 'hoe' && !(p && p.t)) return A('till', 'Till soil', 'hoe');
    if (!smart) {
      if (tool === 'hoe') return A('none', 'Already tilled', 'hoe', false);
      if (tool === 'seeds') return A('none', p && p.c ? 'Something is growing here' : 'Till the soil first (1)', 'seeds', false);
      if (tool === 'can') return A('none', 'Till the soil first (1)', 'can', false);
      return A('none', '', tool, false);
    }
    // smart tools: the natural next step
    if (!p || !p.t) return A('till', 'Till soil', 'hoe');
    if (!p.c) {
      if (!this.count(S.seed + '_seed')) { const any = this.seedsOwned()[0]; if (any) { S.seed = any; this.ui.lastHud = ''; } else return A('none', 'No seeds! Buy some at the *Seed Crate*', 'seeds', false); }
      return A('plant', 'Plant ' + CROPS[S.seed].name, 'seeds');
    }
    if (p.m <= 0) { if (S.water <= 0) return A('none', 'Thirsty! Refill your can at the *well*', 'can', false); return A('water', 'Water ' + C.name, 'can'); }
    return A('none', C.name + ' · ' + ['seed', 'sprout', 'growing', 'almost ready'][Math.max(0, st)] + ' · ' + Math.floor(p.g / C.grow * 100) + '%' + (C.night && !this.night ? ' (grows at night)' : ''), tool, false);
  }
  // find the best thing to interact with
  focus() {
    const P = this.player.pos, S = this.S;
    if (this.builder.ghost) return { kind: 'build' };
    const npc = this.npcs.nearest(P.x, P.z, 2.3);
    const t = this.aimTile(), inF = this.farm.inField(t.i, t.j) && this.region === 'farm';
    if (npc && (!inF || Math.hypot(npc.pos.x - P.x, npc.pos.z - P.z) < 1.7)) return { kind: 'npc', v: npc, label: (npc.sleepwalk ? 'Wake up ' : 'Talk to ') + npc.name };
    const mole = this.events.cur.find(e => e.kind === 'mole');
    if (mole) { const c = mole.pos(); if (Math.hypot(c.x - P.x, c.z - P.z) < 2) return { kind: 'mole', e: mole, label: 'Bonk the Mole Bean!' }; }
    if (inF) return { kind: 'plot', i: t.i, j: t.j, a: this.plotAction(t.i, t.j) };
    let best = null, bd = 99;
    for (const it of this.world.inter) { const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < it.r && d < bd) { bd = d; best = it; } }
    const cr = this.creatures.nearest(P.x, P.z, 1.9);
    if (cr && (!best || Math.hypot(cr.pos.x - P.x, cr.pos.z - P.z) < bd)) return { kind: 'creature', o: cr, label: 'Pet ' + cr.c.name + ' the ' + CREATURES[cr.c.type].name };
    if (best) return { kind: 'inter', it: best, label: this.interLabel(best) };
    if (TOOLS[S.tool].id === 'can' && S.water < this.canCap() && this.nearWater()) return { kind: 'pond', label: 'Refill can at the water' };
    return null;
  }
  nearWater() { const P = this.player.pos, e = (E) => ((P.x - E.x) / E.rx) ** 2 + ((P.z - E.z) / E.rz) ** 2; return e(POND) < 1.9 || e(LAKE) < 1.9 || (Math.abs(P.x - 40) < 4.5 && Math.abs(P.z) < 3.5); }
  interLabel(it) {
    const S = this.S;
    if (it.gate) { if (this.world.gateOpen(it.gate)) return REGIONS[it.gate].name; const R = REGIONS[it.gate]; return R.quest ? '🔒 The bridge is broken. Finish *' + QUESTS[R.quest].title + '*' : '🔒 ' + R.name + ' · reach *level ' + R.lvl + '*'; }
    if (it.id === 'well') return S.water >= this.canCap() ? 'Well (your can is full)' : 'Refill Watering Can';
    if (it.id === 'mailbox') { const n = S.mail.filter(m => !m.read).length; return 'Mailbox' + (n ? ' (' + n + ' new!)' : ''); }
    if (it.id === 'trough') return S.fedDay === S.day ? 'Trough (creatures are fed today)' : 'Fill the Feed Trough';
    if (it.id === 'home') return 'Go inside (Sleep / Wardrobe)';
    if (it.shop) return 'Enter ' + it.label;
    return it.label;
  }

  // ---------- doing things ----------
  act() {
    const f = this.focus(), S = this.S, P = this.player;
    if (P.lock > 0 || P.bean.busy) return;
    if (!f) { return; }
    if (f.kind === 'build') { this.placeBuild(); return; }
    if (f.kind === 'npc') { this.talk(f.v); return; }
    if (f.kind === 'mole') { P.faceTo(f.e.pos().x, f.e.pos().z); P.bean.play('till'); P.lock = 0.6; f.e.whack(); return; }
    if (f.kind === 'creature') { this.pet(f.o); return; }
    if (f.kind === 'pond') { this.refill(); return; }
    if (f.kind === 'inter') { this.useInter(f.it); return; }
    if (f.kind === 'plot') { this.usePlot(f.i, f.j, f.a); return; }
  }
  usePlot(i, j, a) {
    const S = this.S, P = this.player, F = this.farm;
    if (!a.ok) { if (a.label) { sfx.error(); this.ui.toast(a.label, 'bad'); } return; }
    const ti = TOOLS.findIndex(t => t.id === a.tool); if (ti >= 0 && S.tool !== ti) this.selectTool(ti);
    const lvl = S.tools[a.tool] || 1, area = TOOLS[ti].area[lvl - 1], tiles = F.area(i, j, area, P.aim);
    const c = tileCenter(i, j); P.faceTo(c.x, c.z);
    const anim = { till: 'till', water: 'water', plant: 'plant', harvest: 'harvest', fert: 'fert' }[a.name];
    P.lock = { till: 0.55, water: 0.85, plant: 0.5, harvest: 0.65, fert: 0.6 }[a.name];
    P.bean.play(anim, { onHit: () => this.applyPlot(a.name, tiles) });
  }
  applyPlot(name, tiles) {
    const S = this.S, F = this.farm, P = this.player; let n = 0;
    if (name === 'till') { for (const [i, j] of tiles) if (F.till(i, j)) n++; if (n) { sfx.till(); this.cam.shake(0.12); S.stats.tilled += n; bus.emit('till', { n }); this.addXP(n); } }
    if (name === 'plant') {
      for (const [i, j] of tiles) { if (!this.count(S.seed + '_seed')) break; if (F.plant(i, j, S.seed)) { this.take(S.seed + '_seed'); n++; } }
      if (n) { sfx.plant(); S.stats.planted += n; bus.emit('plant', { n, crop: S.seed }); this.addXP(n); this.ui.lastHud = ''; }
      if (!this.count(S.seed + '_seed')) { const any = this.seedsOwned()[0]; if (any) S.seed = any; else this.ui.toast('Out of seeds! Get more at the *Seed Crate* or *Seed Barn*.', 'info'); }
    }
    if (name === 'water') {
      for (const [i, j] of tiles) { if (S.water <= 0) break; const p = F.plot(i, j); if (p && p.t) { F.water(i, j); S.water--; n++; } }
      if (n) { sfx.water(); S.stats.watered += n; bus.emit('water', { n }); this.addXP(Math.ceil(n / 2)); }
      if (S.water === 0) this.ui.toast('💧 Your watering can is empty! Refill it at the *well* or the *pond*.', 'info');
    }
    if (name === 'fert') {
      const type = this.count('super_fert') ? 'super_fert' : 'fertilizer', lv = type === 'super_fert' ? 2 : 1;
      for (const [i, j] of tiles) { if (!this.count(type)) break; if (F.fertilize(i, j, lv)) { this.take(type); n++; } }
      if (n) { sfx.plant(); this.addXP(n); }
    }
    if (name === 'harvest') {
      const got = {}; let rare = null, first = null;
      const luck = (S.rainbowDay === S.day ? 2 : 1) * (S.look.variety === 'rainbow' ? 2 : 1);
      for (const [i, j] of tiles) { const r = F.harvest(i, j, luck); if (r) { got[r.id] = (got[r.id] || 0) + r.n; if (r.rare) rare = r.id; first = first || r.id; } }
      const ids = Object.keys(got);
      if (ids.length) {
        let xp = 0;
        for (const id of ids) { this.give(id, got[id]); S.stats.harvested += got[id]; xp += (CROPS[id]?.xp || 4) * got[id]; bus.emit('harvest', { crop: id, n: got[id] }); }
        this.addXP(xp); sfx.harvest(!!rare); this.cam.pulse(0.6);
        const show = rare || first, pm = produceModel(show); if (pm) { P.bean.carry(pm); pm.scale.setScalar(rare ? 1.6 : 1.3); }
        P.bean.play('carry', { onEnd: () => P.bean.carry(null) }); P.lock = 0.6;
        const p = P.pos; this.ui.float(ids.map(id => `+${got[id]} ${ITEMS[id].icon}`).join(' '), p.x, p.y + 2.6, p.z, rare ? 'rare' : '');
        if (rare) { S.stats.rare++; this.ui.banner('RARE CROP!', 'You found a *' + ITEMS[rare].name + '*!', 'rare'); this.fx.burst('confetti', p.x, p.y, p.z, 30); }
      }
    }
    if (!n && name !== 'harvest') sfx.error();
  }
  refill() {
    const S = this.S, P = this.player;
    if (S.water >= this.canCap()) { this.ui.toast('Your watering can is already full.', 'info'); return; }
    this.selectTool(1); P.lock = 0.8;
    P.bean.play('refill', { onHit: () => { S.water = this.canCap(); sfx.splash(); this.fx.burst('splash', P.pos.x + P.aim.x, 0.3, P.pos.z + P.aim.z, 10); this.ui.toast('💧 Watering can filled! (' + S.water + ')', 'good'); this.ui.lastHud = ''; } });
  }
  pet(o) {
    const S = this.S, P = this.player; P.faceTo(o.pos.x, o.pos.z); P.lock = 0.9;
    P.bean.play('pet', { onHit: () => { const first = o.c.pet !== S.day; this.creatures.pet(o); sfx.pet(); sfx.creature(o.c.type); if (first) this.addXP(5); } });
  }
  emote(name) {
    const P = this.player; if (P.lock > 0) return;
    P.bean.stop(); P.bean.play(name, { loop: name === 'dance' || name === 'sleep' }); P.emoting = name;
    if (name === 'laugh') sfx.laugh();
    if (name === 'dance' && this.party && Math.hypot(P.pos.x - 76, P.pos.z - 7.5) < 12 && this.S.flags.danced !== this.S.day) { this.S.flags.danced = this.S.day; this.addXP(40); this.ui.toast('💃 You joined the dance party! The village loves it.', 'good'); for (const id of Object.keys(NPCS)) this.friend(id, 3); }
  }

  useInter(it) {
    const S = this.S, P = this.player; P.faceTo(it.x, it.z);
    if (it.gate) { if (!this.world.gateOpen(it.gate)) { sfx.error(); this.ui.toast(this.interLabel(it), 'bad'); P.bean.play('sad'); } return; }
    switch (it.id) {
      case 'well': this.refill(); return;
      case 'stand': this.menus.sell(); return;
      case 'crate': this.menus.shop('crate'); return;
      case 'shed': this.menus.storage(); return;
      case 'home': this.menus.home(); return;
      case 'mailbox': this.menus.mail(); return;
      case 'sign': this.menus.rename(); return;
      case 'board': this.menus.board(); return;
      case 'compost': this.menus.compost('farm'); return;
      case 'trough': this.feed(); return;
    }
    if (it.shop) { this.menus.shop(it.shop); return; }
    if (it.stall) { this.menus.stall(it.stall); return; }
    if (it.build) {
      const b = it.build;
      if (b.type === 'compost') this.menus.compost(b.id);
      if (b.type === 'bench') { P.teleport(it.x, it.z - 0.9); P.yaw = 0; P.yawT = 0; P.bean.play('sit', { loop: true }); P.emoting = 'sit'; this.ui.toast('You sit and watch your farm. Ahh...', 'info'); }
      if (b.type === 'beehive') this.ui.toast('🐝 The bee beans are busy. Honey drops next to the hive now and then.', 'info');
    }
  }
  feed() {
    const S = this.S;
    if (S.fedDay === S.day) { this.ui.toast('The trough is full. Your creatures are happy!', 'info'); return; }
    if (!S.creatures.length) { this.ui.toast('You have no creatures yet. Adopt one at *Mungo\'s Store*!', 'info'); return; }
    let used = null;
    if (this.take('creature_food', 1)) used = 'Bean Feed';
    else { const crop = BASIC_CROPS.find(c => this.bagCount(c) >= 2); if (crop && this.take(crop, 2)) used = '2 ' + CROPS[crop].name; }
    if (!used) { sfx.error(); this.ui.toast('You need *Bean Feed* (Mungo\'s Store) or 2 crops to fill the trough.', 'bad'); return; }
    S.fedDay = S.day; this.world.trough.userData.food.visible = true; this.player.bean.play('plant'); sfx.plant();
    this.fx.burst('heart', FARM.trough.x, 1, FARM.trough.z, 6); this.ui.toast('🥣 Trough filled with ' + used + '. Fed creatures make twice as much!', 'good');
    bus.emit('feed', { n: 1 }); this.addXP(5);
    for (const o of this.creatures.list) if (CREATURES[o.c.type].home === 'pen') { o.target = { x: FARM.trough.x + rand(-1, 1), z: FARM.trough.z + 1.2 }; o.mode = 'walk'; }
  }

  // ---------- selling and buying ----------
  priceOf(id, mult = 1) {
    let p = ITEMS[id].sell * mult;
    if (this.S.look.variety === 'golden') p *= 1.05;
    if (this.S.builds.some(b => b.type === 'statue')) p *= 1.05;
    return Math.max(1, Math.round(p));
  }
  sell(id, n, mult = 1, where = 'stand') {
    n = Math.min(n, this.count(id)); if (n <= 0) return 0;
    const coins = this.priceOf(id, mult) * n; this.take(id, n);
    this.S.coins += coins; this.S.stats.earned += coins; this.S.stats.sold += n;
    bus.emit('sell', { coins, n, item: id });
    sfx.coin(Math.ceil(coins / 50)); this.player.bean.play('sell');
    const s = where === 'stand' ? FARM.stand : this.player.pos; this.fx.burst('coin', s.x, 1.2, s.z, Math.min(14, 3 + n));
    this.ui.float(`+${coins} <b class="coin"></b>`, this.player.pos.x, this.player.pos.y + 2.4, this.player.pos.z, 'gold');
    this.addXP(Math.max(1, Math.round(coins / 40)));
    return coins;
  }
  buy(id, n, price) {
    if (!this.spend(price * n)) return false;
    this.give(id, n, false); this.player.bean.play('sell'); return true;
  }
  upgradeTool(ti) {
    const T = TOOLS[ti], S = this.S, lv = S.tools[T.id]; if (lv >= T.max) return;
    const cost = T.cost[lv], mats = T.mats && T.mats[lv];
    if (mats) for (const [k, n] of Object.entries(mats)) if (this.count(k) < n) { sfx.error(); this.ui.toast('You need ' + n + ' ' + ITEMS[k].name + ' for this upgrade.', 'bad'); return; }
    if (!this.spend(cost)) return;
    if (mats) for (const [k, n] of Object.entries(mats)) this.take(k, n);
    S.tools[T.id]++; if (T.id === 'can') S.water = this.canCap();
    sfx.levelup(); this.ui.banner(T.name + ' upgraded!', T.desc[S.tools[T.id] - 1], 'level'); this.player.bean.play('celebrate'); this.selectTool(ti);
    this.quests.refresh(); this.ui.lastHud = '';
  }
  penCap() { return PEN_BASE + this.S.builds.filter(b => b.type === 'coop').length * 4 + this.S.builds.filter(b => b.type === 'barn').length * 6; }
  adopt(type) {
    const S = this.S, C = CREATURES[type];
    if (C.home === 'pen' && S.creatures.filter(c => CREATURES[c.type].home === 'pen').length >= this.penCap()) { sfx.error(); this.ui.toast('Your pen is full! Build a *Bean Coop* or *Big Barn* for more room.', 'bad'); return false; }
    if (!this.spend(C.price)) return false;
    const c = { id: 'c' + Date.now().toString(36), type, name: randomName(type), x: 0, z: 0, prod: 0, pet: 0, hap: 50 };
    const h = C.home === 'pen' ? { x: (PEN.x0 + PEN.x1) / 2, z: (PEN.z0 + PEN.z1) / 2 } : C.home === 'pond' ? { x: POND.x, z: POND.z } : { x: 2, z: 0 };
    c.x = h.x; c.z = h.z; S.creatures.push(c); const o = this.creatures.spawn(c); o.hop = 1;
    sfx.creature(type); this.ui.banner('Welcome, ' + c.name + '!', 'Your new *' + C.name + '* is waiting at the farm.', 'good');
    this.quests.refresh(); return true;
  }
  expandField() {
    const S = this.S, nl = (S.fieldLvl || 0) + 1; if (nl >= FIELD_SIZES.length) return;
    if (S.level < (nl === 1 ? 4 : 9)) { sfx.error(); this.ui.toast('Reach level ' + (nl === 1 ? 4 : 9) + ' to expand your field.', 'bad'); return; }
    if (!this.spend(FIELD_COST[nl])) return;
    S.fieldLvl = nl; this.farm.buildZone(); sfx.build(); this.ui.banner('Field expanded!', 'Your field is now *' + FIELD_SIZES[nl].join(' x ') + '* plots.', 'good');
  }
  buyBackpack() { if (this.S.slots >= 48) return; if (!this.spend(this.S.slots * 40)) return; this.S.slots += 8; this.ui.toast('🎒 Your backpack now holds *' + this.S.slots + '* kinds of items!', 'good'); }

  // ---------- building ----------
  startBuild(type) {
    const B = BUILDS[type], S = this.S;
    if (S.level < B.lvl) { sfx.error(); this.ui.toast('Reach level ' + B.lvl + ' to build this.', 'bad'); return; }
    if (S.coins < B.cost) { sfx.error(); this.ui.toast('Not enough coins (' + B.cost + ' 🪙).', 'bad'); return; }
    if (B.mats) for (const [k, n] of Object.entries(B.mats)) if (this.count(k) < n) { sfx.error(); this.ui.toast('You need ' + n + ' ' + ITEMS[k].name + '.', 'bad'); return; }
    if (this.region !== 'farm') { this.ui.toast('You can only build on your farm.', 'bad'); return; }
    this.ui.close(); this.builder.start(type);
  }
  placeBuild() {
    const B = this.builder, type = B.type, D = BUILDS[type];
    if (!B.valid) { sfx.error(); this.ui.toast(B.reason || 'Can\'t build here', 'bad'); return; }
    if (!this.spend(D.cost)) { B.cancel(); return; }
    if (D.mats) for (const [k, n] of Object.entries(D.mats)) this.take(k, n);
    const o = B.place(); sfx.build(); this.cam.shake(0.25); this.player.bean.play('till'); this.addXP(10);
    bus.emit('build', { type, n: 1 });
    if (!D.deco || this.S.coins < D.cost) B.cancel();
    if (type === 'lamp') this.fx.setGlows(this.world.lights.map(l => ({ x: l.x, y: l.y, z: l.z, size: 7 })), this.scene);
    return o;
  }

  // ---------- friends and talking ----------
  friend(id, n) { const f = this.S.npcs[id] = this.S.npcs[id] || { f: 0, last: 0, gift: 0 }; f.f = Math.min(100, f.f + n); return f; }
  talk(v) {
    const P = this.player, S = this.S, def = v.def;
    P.faceTo(v.pos.x, v.pos.z); v.talking = true; this.talkingTo = v; this.cam.frame(v.pos.x, v.pos.z, def.scale > 2 ? 22 : 16);
    const base = { name: def.name, role: def.role, color: NPCS[v.id]?.color || def.col || '#ffffff', pitch: def.voice || (def.scale > 2 ? 0.5 : 1), onClose: () => { v.talking = false; this.talkingTo = null; this.cam.unframe(); this.quests.refresh(); } };
    const node = this.dialogFor(v);
    if (node) this.ui.dialog(Object.assign(base, node)); else base.onClose();
  }
  dialogFor(v) {
    const S = this.S, Q = this.quests, def = v.def, id = v.id, bye = { label: 'Bye!', fn: () => null };
    if (v.sleepwalk) { v.wokeUp = true; v.bean.play('surprised'); this.give('super_fert', 1); this.addXP(15); return { text: 'Zzz... huh?! *WHERE AM I?!* Your farm?! I must have sleepwalked again... Here, take this *Super Fertilizer* for your trouble. Shhh, don\'t tell anyone!' }; }
    if (id === 'ancient') {
      if (Q.active.m15 && this.count('moon_flower')) return { text: 'Mmm... I smell the night bloom... A *Moon Flower*... will you give it to me, little bean?', choices: [{ label: 'Give the Moon Flower 🌙', fn: () => { Q.deliver('m15', 2); return { text: 'The woods remember you now. *You are a true Bean Farmer.* Wear this crown, and may your fields always sparkle.' }; } }, { label: 'Not yet', fn: () => null }] };
      return { text: S.quests.done.m15 ? 'Your fields sing, little farmer. *The soil remembers.*' : '...zzz... the Ancient Bean is sleeping deeply. Maybe a *Moon Flower* would wake it...' };
    }
    if (def.stall) return { text: this.npcs.line(v) + ' I sell *' + CROPS[REGIONS[def.stall].seed].name + '* seeds, found only out here.', choices: [{ label: 'Show me your seeds', fn: () => { this.menus.stall(def.stall); return null; } }, bye] };
    if (NPCS[id]) { S.met[id] = 1; Q.refresh(); }
    if (id === 'snoozy' && v.act === 'sleep' && !Q.active.s_lazy && !Q.offers('snoozy').length) return { text: 'Zzz... zzz... *snort*... five more minutes, mom... zzz...', choices: [{ label: 'Poke him', fn: () => { v.bean.play('surprised'); return { text: 'WAH! Oh. It\'s you. I was just... *resting my eyes*. Zzz...' }; } }, bye] };
    // first chat of the day: friendship
    const f = this.friend(id, 0); if (NPCS[id] && f.last !== S.day) { f.last = S.day; this.friend(id, 2); }
    const wasMet = S.met[id]; Q.talked(id);
    if (!wasMet && NPCS[id] && id !== 'pinto') this.addXP(8);
    let text = '';
    // story moments
    if (id === 'pinto' && !S.flags.introDone) {
      S.flags.introDone = 1;
      return { text: 'Howdy, sprout! Welcome to *your* new farm! This old field has been waiting for a bean like you.', next: () => ({ text: 'Press *1* for your hoe and till the brown soil. Then plant seeds with *3*, and water them with your can (*2*). Fill it up at the *well*!', next: () => ({ text: 'Wet crops grow. When they *sparkle*, they are ready to harvest. Sell them at the *Veggie Stand* by the road. Now go on, get your hands dirty!' }) }) };
    }
    if (id === 'pinto' && Q.active.m6 && !S.unlocked.village) text = 'Sell your harvest at the *Veggie Stand* and I\'ll get the builder beans to fix that bridge to the village!';
    const main = Object.keys(Q.active).find(k => QUESTS[k].main && QUESTS[k].giver === id);
    if (!text && main && Math.random() < 0.6) text = QUESTS[main].desc;
    if (!text) text = this.npcs.line(v);
    if (S.weather.today === 'rain' && Math.random() < 0.3) text = 'Rain, rain, beautiful rain! Your crops will be *so happy* today.';
    const choices = [];
    for (const d of Q.deliverables(id)) choices.push({ label: `Give ${Math.min(d.need, this.count(d.g.item))} ${ITEMS[d.g.item].icon} ${ITEMS[d.g.item].name}`, cls: 'hi', fn: () => { const n = Q.deliver(d.id, d.i); this.friend(id, 5); sfx.quest(); return { text: n ? 'Oh, *thank you*! That\'s exactly what I needed!' : 'Hmm, you don\'t have that.' }; } });
    for (const qid of Q.offers(id)) { const QQ = QUESTS[qid]; choices.push({ label: '❗ ' + QQ.title, cls: 'hi', fn: () => ({ text: QQ.desc + (QQ.reward ? ' I\'ll make it worth your while!' : ''), choices: [{ label: 'I\'ll do it!', fn: () => { Q.start(qid); return { text: 'Wonderful! I knew I could count on you.' }; } }, { label: 'Maybe later', fn: () => null }] }) }); }
    if (def.shop) choices.push({ label: { seeds: '🌱 Buy seeds', store: '🛒 Let\'s trade!', lab: '🔬 Research', cafe: '🍲 Sell to the café', explore: '🗺️ Regions & travel', boutique: '👒 Fashion!' }[def.shop], fn: () => { this.menus.shop(def.shop); return null; } });
    if (NPCS[id]) choices.push({ label: '🎁 Give a gift', fn: () => this.giftNode(v) });
    choices.push(bye);
    return { text, choices };
  }
  giftNode(v) {
    const S = this.S, f = this.friend(v.id, 0);
    if (f.gift === S.day) return { text: 'You already gave me something today. You\'re *too kind*!' };
    const items = Object.keys(S.inv).filter(k => ITEMS[k] && ['crop', 'animal', 'forage'].includes(ITEMS[k].cat)).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell).slice(0, 4);
    if (!items.length) return { text: 'That\'s sweet, but your backpack has no crops or goodies to give.' };
    return { text: 'A gift? For *me*? What is it?', choices: items.map(k => ({ label: ITEMS[k].icon + ' ' + ITEMS[k].name, fn: () => { this.take(k, 1); f.gift = S.day; const pts = Math.min(15, 4 + Math.round(ITEMS[k].sell / 30)); this.friend(v.id, pts); v.bean.play('celebrate'); this.fx.burst('heart', v.pos.x, 2, v.pos.z, 8); sfx.pet(); this.addXP(5); return { text: ITEMS[k].sell > 150 ? 'WOW! A *' + ITEMS[k].name + '*?! This is the best day ever!' : 'Aww, a ' + ITEMS[k].name + '! Thank you, friend!' }; } })).concat([{ label: 'Never mind', fn: () => null }]) };
  }
  questDone(id, Q) {
    sfx.quest();
    const R = Q.reward || {}, parts = [];
    if (R.coins) parts.push(R.coins + ' 🪙'); if (R.xp) parts.push(R.xp + ' XP');
    if (R.items) for (const [k, n] of Object.entries(R.items)) parts.push(n + ' ' + ITEMS[k].name);
    if (R.acc) parts.push(ACCESSORIES[R.acc[0]][R.acc[1]].name); if (R.variety) parts.push(VARIETIES[R.variety].name); if (R.slots) parts.push('+' + R.slots + ' backpack slots');
    this.ui.banner('QUEST COMPLETE!', '*' + Q.title + '* · ' + parts.join(' · '), 'quest');
    this.player.bean.play('celebrate'); this.fx.burst('confetti', this.player.pos.x, this.player.pos.y, this.player.pos.z, 30);
    if (id === 'm15') { this.ui.banner('YOU ARE A BEAN LEGEND!', 'The Ancient Bean gave you the *Bean Crown*. Your farm will grow forever!', 'level'); }
  }

  // ---------- regions ----------
  unlockRegion(r) {
    const S = this.S; if (S.unlocked[r]) return; S.unlocked[r] = true; this.world.setGate(r, true);
    if (r === 'village') { this.ui.banner('The bridge is fixed!', 'Cross the river east of your farm to visit *Beanbury Village*.', 'good'); sfx.build(); this.npcs.settle(this.hours); setTimeout(() => this.checkRegions(), 4000); }
    else { this.ui.toast('🗺️ Navy opened the gate to *' + REGIONS[r].name + '*!', 'quest'); sfx.alert(); }
  }
  checkRegions() { for (const [r, R] of Object.entries(REGIONS)) if (R.lvl && this.S.level >= R.lvl && this.S.unlocked.village) this.unlockRegion(r); }
  regionSnow() { return this.region === 'crystal'; }
  travel(r) {
    if (!this.S.unlocked[r] && r !== 'farm') return;
    this.ui.close(); this.ui.fade(true);
    setTimeout(() => { const [x, z] = TRAVEL[r]; this.player.teleport(x, z); this.cam.update(0, this.player.pos, this.player.vel, true); this.ui.fade(false); this.fx.burst('dust', x, 0, z, 10); }, 450);
  }

  // ---------- time ----------
  tickTime(dt) {
    const S = this.S, before = S.time;
    S.time += dt * 1440 / DAY_LEN;
    const h = S.time / 60;
    // the rain stops in the afternoon sometimes, and a rainbow follows
    if ((S.weather.today === 'rain' || S.weather.today === 'storm') && S.weather.clearAt && h >= S.weather.clearAt) {
      S.weather.today = 'cloudy'; S.weather.clearAt = 0; S.rainbowDay = S.day; this.sky.wx.rainbow = 1;
      this.ui.toast('🌈 The rain stopped and a *rainbow* appeared! Rare crops are 2x more likely today.', 'good');
      for (const v of this.npcs.list) if (!v.hidden && Math.random() < 0.6) v.bean.play('celebrate');
    }
    // the village dance party, every third evening
    const party = S.unlocked.village && S.day % 3 === 0 && h >= 19.5 && h < 22.5;
    if (party !== this.party) { this.party = party; if (party) { this.ui.toast('🎶 Dance party in the village square tonight! Go dance (T)!', 'quest'); sfx.alert(); } }
    if (h >= 22.5 && before / 60 < 22.5) this.ui.toast('😴 It\'s getting late. Go home to sleep (or you\'ll faint at 2 AM).', 'info');
    if (h >= 26) { this.ui.toast('😵 You fell asleep outside! Old Pinto carried you home.', 'bad'); this.player.bean.play('fall'); this.sleep(true); }
  }
  sleep(fainted) {
    if (this.sleeping) return; this.sleeping = true;
    this.ui.close(); this.ui.fade(true);
    setTimeout(() => {
      this.newDay();
      this.player.teleport(FARM.spawn.x, FARM.spawn.z); this.player.yaw = 0;
      this.cam.update(0, this.player.pos, this.player.vel, true);
      this.ui.fade(false); this.sleeping = false;
      this.player.bean.play(fainted ? 'sad' : 'wave');
      const W = WEATHER[this.S.weather.today];
      this.ui.banner('Day ' + this.S.day, W.icon + ' ' + W.name + (this.S.weather.today === 'rain' || this.S.weather.today === 'storm' ? ' · your crops get watered!' : ''), 'day');
      this.save();
    }, 900);
  }
  newDay() {
    const S = this.S;
    S.day++; S.time = 6 * 60;
    S.weather.today = S.weather.tomorrow; S.weather.tomorrow = rollWeather(S.weather.today);
    S.weather.clearAt = (S.weather.today === 'rain' || S.weather.today === 'storm') && Math.random() < 0.5 ? 12 + Math.random() * 5 : 0;
    S.water = this.canCap();
    S.forage = {}; S.forageDay = S.day; this.world.setForage(S.forage);
    this.world.trough.userData.food.visible = false;
    this.farm.runSprinklers(false);
    this.quests.dailyRequests();
    this.npcs.settle(this.hours);
    // mail: tomorrow's weather and maybe a present from a friend
    const W = WEATHER[S.weather.tomorrow];
    S.mail = S.mail.filter(m => !m.read || m.gift).slice(-14);
    S.mail.push({ id: 'wx' + S.day, from: 'Beanbury Weather Bean', title: 'Forecast for tomorrow: ' + W.name, text: 'Tomorrow will be ' + W.name.toLowerCase() + ' ' + W.icon + '. ' + (S.weather.tomorrow === 'rain' || S.weather.tomorrow === 'storm' ? 'No need to water! The sky will do it for you.' : 'Don\'t forget to water your crops!'), read: false });
    const friends = Object.entries(S.npcs).filter(([id, f]) => f.f >= 20 && NPCS[id]);
    if (friends.length && Math.random() < 0.5) {
      const [id, f] = pick(friends), gifts = { pinto: 'fertilizer', mungo: 'creature_food', lima: 'super_fert', fava: 'tomato_seed', navy: 'magic_acorn', jelly: 'golden_carrot_seed', snoozy: 'coffee_bean' };
      const g = f.f >= 60 ? gifts[id] : 'fertilizer', n = g.endsWith('_seed') && f.f < 60 ? 3 : 1;
      if (ITEMS[g]) S.mail.push({ id: 'g' + S.day, from: NPCS[id].name, title: 'A little something for you', text: 'Hi friend! I thought you might like this. Thanks for being so nice to me! - ' + NPCS[id].name, gift: { [g]: n }, read: false });
    }
    if (S.weather.today === 'rain' || S.weather.today === 'storm') for (const p of Object.values(S.plots)) if (p.t) p.m = MOIST_TIME;
    this.sky.setWeather(S.weather.today, this.regionSnow());
  }

  save() { this.S.px = this.player.pos.x; this.S.pz = this.player.pos.z; return saveState(this.S); }
  project(x, y, z) { const v = this.tmpV.set(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }

  // ---------- the frame ----------
  update(dt) {
    const S = this.S, P = this.player, I = this.input, ui = this.ui;
    const blocked = ui.blocking() || this.sleeping;
    // keys
    if (I.hit('Escape')) { if (this.builder.ghost) { this.builder.cancel(); this.farm.showTargets(null); ui.buildHint(''); } else if (ui.dlg) ui.closeDialog(); else if (ui.panel) ui.close(); else this.menus.pause(); }
    if (!this.sleeping) {
      if (ui.dlg) {
        if (I.hit('KeyE') || I.hit('Space') || I.hit('Enter')) ui.advance();
        for (let k = 1; k <= 5; k++) if (I.hit('Digit' + k)) ui.choose(k - 1);
      } else if (ui.panel) {
        if (I.hit('Tab') && ui.panel.title.includes('Backpack')) ui.close();
        else if (I.hit('KeyJ') && ui.panel.title.includes('Quest')) ui.close();
        else if (I.hit('KeyB') && ui.panel.title.includes('Build')) ui.close();
        else if (I.hit('KeyM') && ui.panel.title.includes('Map')) ui.close();
      } else {
        for (let k = 1; k <= 5; k++) if (I.hit('Digit' + k)) { if (k === 3 && S.tool === 2) this.cycleSeed(1); else this.selectTool(k - 1); sfx.click(); }
        if (I.hit('KeyQ')) this.cycleSeed(-1);
        if (I.hit('Tab')) this.menus.inventory();
        if (I.hit('KeyJ')) this.menus.journal();
        if (I.hit('KeyB')) { if (this.builder.ghost) { this.builder.cancel(); this.farm.showTargets(null); } else this.menus.build(); }
        if (I.hit('KeyM')) this.menus.map();
        if (I.hit('KeyT')) ui.toggleEmotes();
        if (I.hit('KeyR') && this.builder.ghost) this.builder.rotate();
        if (I.hit('KeyE') || I.hit('Enter')) this.act();
        if (I.clicks.length && !this.builder.ghost) { const f = this.focus(); if (f && (f.kind === 'plot' || f.kind === 'build')) this.act(); }
        else if (I.clicks.length && this.builder.ghost) this.placeBuild();
        if (I.hit('Space') && P.jump()) { sfx.jump(); P.bean.stop(); this.jumped = true; }
        if (I.hit('KeyZ')) this.emote('wave'); if (I.hit('KeyX')) this.emote('dance'); if (I.hit('KeyC')) this.emote('laugh');
      }
    }
    if (I.wheel && !ui.panel) this.cam.zoom(I.wheel); if (I.drag) this.cam.rotate(I.drag);
    // stop emotes when walking
    const mv = I.move();
    if (P.emoting && (Math.abs(mv.x) + Math.abs(mv.y) > 0.1 || this.jumped)) { P.bean.stop(); P.emoting = null; }
    // time and the world
    if (!blocked || ui.panel) this.tickTime(dt * (ui.panel ? 0.25 : 1));
    const hrs = this.hours % 24;
    // the player
    const cold = this.region === 'crystal' && !P.speed;
    P.slow = this.hours > 24 ? 0.8 : 1;
    P.update(dt, I, this.cam, blocked, { night: this.night, cold });
    this.npcs.push(P.pos);
    if (P.justLanded) { P.justLanded = false; sfx.land(); this.fx.burst(this.region === 'crystal' ? 'snowpuff' : 'dust', P.pos.x, P.pos.y, P.pos.z, 6); }
    if (P.grounded && P.speed > 1) { this.stepT -= dt * P.speed; if (this.stepT < 0) { this.stepT = 1.6; sfx.step(Math.random()); if (P.speed > 6) this.fx.burst(this.region === 'crystal' ? 'snowpuff' : 'dust', P.pos.x, P.pos.y, P.pos.z, 1); } }
    // slipping in the rain when running
    if (this.sky.wx.rain > 0.6 && P.speed > 6 && P.grounded && !P.lock && Math.random() < dt * 0.04) { P.bean.play('slip'); P.lock = 1.2; P.vel.multiplyScalar(1.4); sfx.fall(); this.ui.toast('Whoa! Slippery! 💦', 'info'); this.fx.burst('splash', P.pos.x, 0.1, P.pos.z, 10); }
    // region changes
    const reg = regionAt(P.pos.x, P.pos.z);
    if (reg !== this.region) {
      this.region = reg; const R = REGIONS[reg];
      if (!S.visited[reg]) { S.visited[reg] = 1; if (reg !== 'village') this.addXP(25); this.quests.refresh(); }
      ui.banner(R.name, reg === 'crystal' ? 'Brr! It\'s *snowing* here.' : '', 'region');
      this.sky.setWeather(S.weather.today, this.regionSnow());
      setMusic({ mood: MOOD[reg] ?? 0 });
    }
    // pick up products and forage by walking over them
    for (const d of [...this.creatures.drops]) if (Math.hypot(d.d.x - P.pos.x, d.d.z - P.pos.z) < 1.2) {
      this.creatures.removeDrop(d); this.give(d.d.item, 1); sfx.pop(); this.fx.burst('sparkle', d.d.x, 0.4, d.d.z, 6);
      ui.float('+1 ' + ITEMS[d.d.item].icon, d.d.x, 1.5, d.d.z); this.addXP(3); bus.emit('collect', { item: d.d.item, n: 1 });
    }
    for (const f of this.world.forage) if (!f.taken && Math.hypot(f.x - P.pos.x, f.z - P.pos.z) < 1.3) {
      f.taken = true; f.mesh.visible = false; S.forage[f.id] = 1; this.give(f.item, 1); sfx.pop(); P.bean.play('plant'); this.fx.burst('sparkle', f.x, 0.4, f.z, 8);
      ui.float('+1 ' + ITEMS[f.item].icon, f.x, 1.5, f.z); this.addXP(4); bus.emit('collect', { item: f.item, n: 1 });
    }
    // mouse aim on the field
    this.mouseTile = null;
    if (I.mouse.on && !blocked && this.region === 'farm') {
      this.ray.setFromCamera({ x: I.mouse.nx, y: I.mouse.ny }, this.camera);
      const t = -this.ray.ray.origin.y / this.ray.ray.direction.y, x = this.ray.ray.origin.x + this.ray.ray.direction.x * t, z = this.ray.ray.origin.z + this.ray.ray.direction.z * t;
      if (Math.hypot(x - P.pos.x, z - P.pos.z) < 3.4) { const g = gridAt(x, z); if (this.farm.inField(g.i, g.j)) this.mouseTile = g; }
      this.mouseWorld = { x, z };
    }
    // build mode preview
    if (this.builder.ghost) {
      const ax = this.mouseWorld && performance.now() - I.mouse.moved < 2500 && Math.hypot(this.mouseWorld.x - P.pos.x, this.mouseWorld.z - P.pos.z) < 8 ? this.mouseWorld.x : P.pos.x + P.aim.x * 2.2;
      const az = this.mouseWorld && performance.now() - I.mouse.moved < 2500 && Math.hypot(this.mouseWorld.x - P.pos.x, this.mouseWorld.z - P.pos.z) < 8 ? this.mouseWorld.z : P.pos.z + P.aim.z * 2.2;
      this.builder.aim(ax, az);
      ui.buildHint(`<b>${BUILDS[this.builder.type].icon} ${BUILDS[this.builder.type].name}</b> · ${BUILDS[this.builder.type].cost} 🪙 · <span class="${this.builder.valid ? 'ok' : 'no'}">${this.builder.valid ? 'Fits here!' : this.builder.reason}</span><br><kbd>E</kbd>/click build · <kbd>R</kbd> rotate · <kbd>Esc</kbd> cancel`);
      ui.prompt('');
    } else {
      ui.buildHint('');
      // prompt + target squares
      const f = blocked ? null : this.focus();
      if (f && f.kind === 'plot') {
        const a = f.a, lvl = S.tools[a.tool] || 1, ti = TOOLS.findIndex(t => t.id === a.tool), area = a.ok && ti >= 0 ? TOOLS[ti].area[lvl - 1] : 1;
        this.farm.showTargets(this.farm.area(f.i, f.j, area, P.aim), !a.ok ? 'bad' : a.name === 'harvest' ? 'harvest' : 'ok');
        ui.prompt(a.label, a.ok ? 'E' : '·');
      } else { this.farm.showTargets(null); ui.prompt(f ? f.label : ''); }
    }
    // systems
    const ctx = { hours: hrs, night: this.night, rain: this.sky.wx.rain > 0.5 && this.region !== 'crystal', player: { pos: P.pos, jumped: this.jumped }, marks: this.quests.marks(), speaking: this.speaking, party: this.party, bolt: this.bolt };
    this.npcs.update(dt, ctx); this.bolt = false; this.jumped = false;
    this.creatures.update(dt, { night: this.night > 0.5, hours: hrs, player: P.pos });
    this.farm.update(dt, { night: this.night > 0.5, rain: this.sky.wx.rain > 0.5 && S.weather.today !== 'cloudy', moonBean: S.look.variety === 'moon', spirits: this.creatures.spirits });
    this.builder.update(dt, this.night);
    this.events.update(dt, { hours: hrs, night: this.night });
    // compost bins work in the background
    for (const [id, c] of Object.entries(S.compost || {})) if (c.n >= 3 && c.t > 0) { c.t -= dt; if (c.t <= 0) { c.t = 0; c.ready = (c.ready || 0) + 1; c.n -= 3; if (c.n >= 3) c.t = 45; } }
    // beehives make honey
    for (const b of S.builds) if (b.type === 'beehive') { b.t = (b.t || 0) + dt; if (b.t > 150) { b.t = 0; const c = tileCenter(b.i, b.j); if (this.creatures.drops.filter(d => d.d.from === b.id).length < 2) this.creatures.addDrop({ item: 'honey', x: c.x + 1, z: c.z + 1, from: b.id }); } }
    // mailbox flag
    this.world.mailbox.userData.flag.rotation.z = S.mail.some(m => !m.read) ? 0 : -Math.PI / 2;
    // music and ambience
    setMusic({ night: this.night, party: this.party && this.region === 'village' });
    setAmbience({ rain: this.region === 'crystal' ? 0 : this.sky.wx.rain, nightK: this.night });
    // autosave
    this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 20; this.save(); }
    ui.update(dt);
  }
}
