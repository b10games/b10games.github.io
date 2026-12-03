// The game itself: inventory and coins, XP and levels, using tools on plots, talking to beans,
// selling and buying, time of day, weather days, regions and gates, and saving.
import { THREE, T, clamp, rand, pick, bus } from './engine.js';
import { CROPS, ITEMS, BUILDS, CREATURES, VARIETIES, ACCESSORIES, REGIONS, QUESTS, SHOPS, NPCS, LEVEL_UNLOCKS, FIELD_SIZES, FIELD_COST, xpFor, BASIC_CROPS, T as TILE, RARITY, TIERS, SPRINKLERS, ORES, PICKAXES, TREES, HOUSE_LEVELS, tierItem } from './data.js';
import { regionAt, FARM, AREAS, SPOTS, FIELD0, HOUSE } from './world.js';
import { PINTO_AT } from './npc.js';
import { fmt } from './ui.js';
import { gridAt, tileCenter, key, PICK_LAYER } from './farm.js';
import { produceModel } from './crops.js';
import { rollWeather, WEATHER } from './sky.js';
import { save as saveState } from './save.js';
import { sfx, setMusic, setAmbience } from './audio.js';

const TRAVEL = { farm: [-20, -10.6], city: [40, -10.5], mine: [-8, -40], forest: [2, 42] };
const MOOD = { farm: 0, city: 1, mine: 3, forest: 2 };

export class Game {
  constructor(o) {
    Object.assign(this, o);       // S, scene, camera, renderer, world, sky, fx, farm, player, cam, npcs, creatures, builder, quests, events, ui, input
    this.sfx = sfx; this.region = 'farm'; this.speaking = false; this.talkingTo = null; this.saveT = 20; this.stepT = 0;
    this.tmpV = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.ray.layers.enable(PICK_LAYER); this.mouseTile = null; this.party = false;
    this.npcs.sfx = sfx; this.flyers = []; this.npcs.pintoAt = 'buy';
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
  // ---------- the seed bar: pick a seed, then click the field ----------
  selectable() {
    // every seed you own, then your sprinklers
    const ids = Object.keys(CROPS).map(c => c + '_seed').filter(id => this.count(id) > 0);
    for (const w of Object.keys(SPRINKLERS)) if (this.count(w) > 0) ids.push(w);
    return ids;
  }
  seedsOwned() { return Object.keys(CROPS).filter(c => this.count(c + '_seed') > 0); }
  select(id, quiet) {
    const S = this.S;
    // a sprinkler: pick where it goes (a see-through one follows the mouse, with the square it will water)
    if (id && ITEMS[id]?.cat === 'sprinkler') {
      if (this.region !== 'farm') { sfx.error(); this.ui.toast('💧 Sprinklers go on your farm. Walk back home first!', 'info'); return; }
      if (this.builder.item === id) { this.builder.cancel(); this.farm.showTargets(null); this.ui.lastHud = ''; return; }
      this.jobs = []; this.job = null; this.builder.start(id, id); this.ui.lastHud = '';
      if (!quiet) { sfx.click(); this.ui.toast(ITEMS[id].icon + ' Click where your *' + ITEMS[id].name + '* should go: in the field or anywhere around it. Crops in the blue square grow faster!', 'info'); }
      return;
    }
    if (this.builder.item) { this.builder.cancel(); this.farm.showTargets(null); }
    S.sel = id; S.seed = id && ITEMS[id]?.seedOf ? ITEMS[id].seedOf : S.seed; this.ui.lastHud = '';
    bus.emit('tool', { i: 2 });
    if (!quiet && id) { sfx.click(); this.ui.toast(ITEMS[id].icon + ' *' + ITEMS[id].name.replace(' Seeds', '') + '* picked. Now *click the field* to ' + (ITEMS[id].seedOf ? 'plant it!' : 'help a crop grow!'), 'info'); }
  }
  // keep the selection valid (when you run out, pick the next seed)
  fixSelection() {
    const S = this.S;
    if (S.sel && this.count(S.sel) > 0) return;
    const list = this.selectable(), next = list.find(id => ITEMS[id].seedOf) || null;
    if (S.sel !== next) { const bi = this.builder.item; this.select(next, true); if (bi && this.count(bi)) this.builder.start(bi, bi); }
  }
  cycleSeed(d) { const list = this.selectable(); if (!list.length) return; const i = list.indexOf(this.S.sel); this.select(list[(i + d + list.length) % list.length]); }

  // what clicking (or pressing E on) a spot in the garden would do. s = { k } for a crop, or { x, z } for bare soil
  plotAction(s) {
    const F = this.farm, S = this.S, p = s.k ? F.plot(s.k) : null, C = p && p.c ? CROPS[p.c] : null, sel = S.sel, I = sel ? ITEMS[sel] : null;
    const A = (name, label, ok = true, icon = '') => ({ name, label, ok, icon });
    if (F.ready(p)) return A('harvest', 'Harvest ' + C.name, true, '🧺');
    if (C) {
      return A('none', C.name + ' is growing · ' + Math.floor(p.g / C.grow * 100) + '%' + (C.night && !this.night ? ' (grows at night)' : ''), false, '🌱');
    }
    if (I && I.seedOf) {
      const c = F.snap(s.x, s.z), why = F.spotCheck(c.x, c.z, I.seedOf), big = CROPS[I.seedOf].big;
      if (why === 'crowded') return A('crowded', big ? CROPS[I.seedOf].name + ' needs the 8 squares around it free' : 'Something is growing here', false, '🚫');
      if (why === 'build') return A('crowded', 'Something is in the way', false, '🚫');
      if (why) return A('crowded', big ? 'Trees need room: plant it one square in from the edge' : 'Plant inside the brown field', false, '🚫');
      return A('plant', 'Plant ' + CROPS[I.seedOf].name, true, CROPS[I.seedOf].icon);
    }
    if (!this.seedsOwned().length) return A('noseeds', 'No seeds! Buy some at the blue *BUY* stand', false, '🌱');
    return A('noseeds', 'Pick a seed at the bottom first', false, '🌱');
  }
  spotPos(s) { const p = s.k && this.farm.plot(s.k); return p ? { x: p.x, z: p.z } : this.farm.snap(s.x, s.z); }
  // the thing E would use
  focus() {
    const P = this.player.pos, F = this.farm;
    if (this.builder.ghost) return { kind: 'build' };
    const npc = this.npcs.nearest(P.x, P.z, 2.3);
    const fx = P.x + this.player.aim.x * 1.0, fz = P.z + this.player.aim.z * 1.0, inF = this.region === 'farm' && F.inGarden(fx, fz, -0.4);
    if (npc && (!inF || Math.hypot(npc.pos.x - P.x, npc.pos.z - P.z) < 1.7)) return { kind: 'npc', v: npc, label: (npc.sleepwalk ? 'Wake up ' : 'Talk to ') + npc.name };
    const mole = this.events.cur.find(e => e.kind === 'mole');
    if (mole) { const c = mole.pos(); if (Math.hypot(c.x - P.x, c.z - P.z) < 2) return { kind: 'mole', e: mole, label: 'Bonk the Mole Bean!' }; }
    if (this.region === 'farm') {
      // 1) a crop near the front of the bean that has something to do (harvest, fertilize)
      let best = null, bd = 1.6, near = null, nd = 1.3;
      for (const [k, p] of F.plants()) {
        const d = Math.hypot(p.x - fx, p.z - fz); if (d >= bd && d >= nd) continue;
        const s = { k, x: p.x, z: p.z }, a = this.plotAction(s);
        if (a.ok && d < bd) { bd = d; best = { kind: 'plot', s, a }; }
        if (d < nd) { nd = d; near = { kind: 'plot', s, a }; }
      }
      if (best) return best;
      // 2) bare soil in front: the free spot closest to it
      if (inF) {
        const crop = ITEMS[this.S.sel]?.seedOf, spot = crop && F.freeSpotNear(fx, fz, crop, 1.4);
        if (spot) { const s = { x: spot.x, z: spot.z }, a = this.plotAction(s); if (a.ok) return { kind: 'plot', s, a }; }
      }
      if (near) return near;
      if (inF) return { kind: 'plot', s: { x: fx, z: fz }, a: this.plotAction({ x: fx, z: fz }) };
    }
    if (this.region === 'mine') { const n = this.mine.nearest(P.x + this.player.aim.x * 0.8, P.z + this.player.aim.z * 0.8, 1.9); if (n) return { kind: 'rock', n, label: this.rockLabel(n) }; }
    if (this.region === 'forest') { const n = this.forest.nearest(P.x + this.player.aim.x * 0.8, P.z + this.player.aim.z * 0.8, 2.0); if (n) return { kind: 'tree', n, label: this.treeLabel(n) }; }
    let best = null, bd = 99;
    for (const it of this.world.inter) { const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < it.r && d < bd) { bd = d; best = it; } }
    const cr = this.creatures.nearest(P.x, P.z, 1.9);
    if (cr && (!best || Math.hypot(cr.pos.x - P.x, cr.pos.z - P.z) < bd)) return { kind: 'creature', o: cr, label: 'Pet ' + cr.c.name + ' the ' + CREATURES[cr.c.type].name };
    if (best) return { kind: 'inter', it: best, label: this.interLabel(best) };
    return null;
  }
  interLabel(it) {
    const S = this.S;
    if (it.gate) { if (this.world.gateOpen(it.gate)) return REGIONS[it.gate].name; const R = REGIONS[it.gate]; return R.quest ? '🔒 The bridge is broken. Finish *' + QUESTS[R.quest].title + '*' : '🔒 ' + R.name + ' · reach *level ' + R.lvl + '*'; }
    if (it.id === 'buy') return 'BUY seeds & sprinklers';
    if (it.id === 'sell') return 'SELL crops & ores';
    if (it.id === 'clothes') return 'Bean Style · clothes';
    if (it.id === 'mailbox') { const L = HOUSE_LEVELS[(S.houseLvl || 1) + 1]; return L ? '📬 Upgrade your house' : '📬 Your house (max level!)'; }
    if (it.id === 'smith') return 'Blacksmith · pickaxes';
    if (it.id === 'home') return 'Go inside (Wardrobe)';
    if (it.shop) return 'Enter ' + it.label;
    return it.label;
  }

  // ---------- doing things ----------
  act() {
    const f = this.focus(), P = this.player;
    if (P.lock > 0 || !f || this.cine) return;
    this.doFocus(f);
  }
  doFocus(f) {
    const P = this.player;
    if (f.kind === 'build') { this.placeBuild(); return; }
    if (f.kind === 'npc') { this.talk(f.v); return; }
    if (f.kind === 'mole') { P.faceTo(f.e.pos().x, f.e.pos().z); P.bean.play('till'); P.lock = 0.6; f.e.whack(); return; }
    if (f.kind === 'creature') { this.pet(f.o); return; }
    if (f.kind === 'rock') { this.mineRock(f.n); return; }
    if (f.kind === 'tree') { this.chopTree(f.n); return; }
    if (f.kind === 'inter') { this.useInter(f.it); return; }
    if (f.kind === 'plot') { this.jobs = []; if (f.a.ok) this.doPlot(f.s, f.a); else this.addJob(f.s, true); return; }
  }
  // garden jobs: each clicked spot is visited in turn (drag over the garden to plant a whole line)
  addJob(s, single) {
    const a = this.plotAction(s);
    if (!a.ok) { if (single || !this.jobs.length) { if (['noseeds', 'none', 'crowded'].includes(a.name) && single) { sfx.error(); this.ui.toast(a.label, a.name === 'noseeds' ? 'alert' : 'info'); } } return false; }
    if (this.jobs.length && this.jobs[0].name !== a.name) return false;
    if (s.k && this.jobs.some(o => o.s.k === s.k)) return false;
    if (a.name === 'plant') {
      // keep room for the spots already waiting in the line
      const crop = ITEMS[this.S.sel].seedOf, extra = this.jobs.filter(o => o.name === 'plant').map(o => ({ x: o.s.x, z: o.s.z, crop }));
      if (this.farm.spotCheck(s.x, s.z, crop, extra)) return false;
      if (this.count(this.S.sel) <= this.jobs.length) return false;
    }
    this.jobs.push({ s: s.k ? { k: s.k } : { x: s.x, z: s.z }, name: a.name });
    return true;
  }
  runJobs() {
    const P = this.player;
    if (!this.jobs.length || this.job || P.lock > 0 || this.cine) return;
    const jb = this.job = this.jobs[0], c = this.spotPos(jb.s);
    const go = () => {
      const a = this.plotAction(jb.s);
      this.jobs.shift(); this.job = null;
      if (!a.ok || a.name !== jb.name) return;
      this.doPlot(jb.s, a);
    };
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) <= 1.5) go();
    else {
      // stand next to the spot, on the side we come from
      const dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz) || 1;
      P.walkTo(c.x + dx / d * 0.9, c.z + dz / d * 0.9, 0.35, go);
      setTimeout(() => { if (this.job === jb && !P.goal) { this.jobs.shift(); this.job = null; } }, 0);
    }
  }
  doPlot(s, a) {
    const S = this.S, F = this.farm;
    if (a.name === 'plant') {
      const seed = S.sel, crop = ITEMS[seed].seedOf, k = this.count(seed) && F.plant(s.x, s.z, crop);
      if (!k) return;
      this.take(seed); sfx.plant(); S.stats.planted++; bus.emit('plant', { n: 1, crop, k }); this.addXP(1);
      this.fixSelection(); this.ui.lastHud = '';
      if (!this.count(seed) && !this.seedsOwned().length) this.ui.toast('That was your last seed! Buy more at the blue *BUY* stand.', 'info');
    }
    if (a.name === 'harvest') this.harvestAt(s.k);
  }
  harvestAt(k) {
    const S = this.S, F = this.farm;
    const r = F.harvest(k); if (!r) return;
    const name = ITEMS[r.id].name, tc = RARITY[ITEMS[r.id].rarity].col;
    this.give(r.id, r.n); S.stats.harvested += r.n; bus.emit('harvest', { crop: r.crop, n: r.n, tier: r.tier });
    this.addXP(Math.round((r.C.xp || 4) * r.n * (1 + r.tier * 0.5))); sfx.harvest(r.tier >= 2);
    this.flyProduce(r.crop, r.x, r.z, r.tier >= 2);
    this.ui.float(`+${r.n} ${r.tier ? name : ITEMS[r.id].icon}`, r.x, 1.6, r.z, r.tier >= 2 ? 'rare' : '', r.tier ? tc : null);
    if (r.tier >= 2) { S.stats.rare++; bus.emit('rare', { n: 1 }); }
    if (r.tier >= 4) { this.ui.banner(r.tier === 5 ? 'MYTHICAL!!' : 'LEGENDARY!', 'You picked a *' + name + '*! It sells for ' + this.priceOf(r.id) + ' coins!', 'rare'); this.fx.burst('confetti', r.x, 0.3, r.z, 40); this.cam.pulse(1); }
    else if (r.tier === 3) this.fx.burst('confetti', r.x, 0.3, r.z, 20);
  }
  // a crop just got ripe with a good rarity
  tierShow(p, t) {
    const C = CROPS[p.c], nm = RARITY[TIERS[t].id].name;
    if (t >= 4) { this.ui.toast(`${t === 5 ? '🌈' : '🌟'} WOW! A *${nm.toUpperCase()} ${C.short || C.name}* grew in your garden!`, 'good'); sfx.quest(); this.cam.shake(0.25); }
    else if (t === 3) this.ui.toast(`💜 An *Epic ${C.short || C.name}* grew!`, 'good');
  }
  // the produce jumps out of the soil and flies into the bean's pocket
  flyProduce(id, x, z, big, delay = 0) {
    const m = ORES[id] ? new THREE.Mesh(new THREE.OctahedronGeometry(0.2), T(ORES[id].col, ORES[id].hard >= 3 ? { emissive: ORES[id].col, ei: 0.4 } : {}))
      : ITEMS[id]?.cat === 'wood' ? new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 8).rotateZ(Math.PI / 2), T(id === 'golden_wood' ? '#ffcc33' : '#9a6a3e', id === 'golden_wood' ? { emissive: '#8a6a00', ei: 0.5 } : {})) : produceModel(id); if (!m) return;
    m.scale.setScalar(big ? 1.5 : 1.2); m.position.set(x, 0.2, z); m.visible = delay <= 0; this.scene.add(m);
    this.flyers.push({ m, x, z, t: -delay, spin: (Math.random() - 0.5) * 12 });
  }
  updateFlyers(dt) {
    const P = this.player.pos;
    for (let k = this.flyers.length - 1; k >= 0; k--) {
      const f = this.flyers[k]; f.t += dt; if (f.t < 0) continue; f.m.visible = true;
      if (f.t < 0.35) { const u = f.t / 0.35; f.m.position.set(f.x, 0.2 + Math.sin(u * Math.PI * 0.5) * 1.6, f.z); }
      else { const u = Math.min(1, (f.t - 0.35) / 0.35), e = u * u; f.m.position.set(f.x + (P.x - f.x) * e, 1.8 + (P.y + 1.2 - 1.8) * e + Math.sin(u * Math.PI) * 0.6, f.z + (P.z - f.z) * e); f.m.scale.multiplyScalar(1 - dt * 1.6); }
      f.m.rotation.y += f.spin * dt;
      if (f.t > 0.7) { f.m.removeFromParent(); this.flyers.splice(k, 1); }
    }
  }
  // remove a crop (right-click, Delete key, or the bin button on a touch screen)
  removeCrop(k) {
    const p = this.farm.plot(k); if (!p || !p.c) return false;
    this.fx.burst('poof', p.x, 0, p.z, 6); this.fx.burst('soil', p.x, 0, p.z, 8); sfx.pop();
    this.farm.remove(k); this.tipFor = null; return true;
  }

  // ---------- Explode Farm: a little movie with black bars ----------
  // shot 1 is seen from down between the crops (a crop's view), shot 2 from behind the detonator
  async explodeFarm() {
    if (this.cine) return;
    const S = this.S, P = this.player, F = this.farm, [w, h] = F.size, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const cx = FIELD0.x + w / 2, cz = FIELD0.z + h / 2, fz1 = FIELD0.z + h;   // garden middle, garden front edge
    this.ui.close(); this.ui.closeDialog(); this.ui.toggleEmotes(false); this.jobs = []; this.job = null; this.builder.cancel(); P.cancelWalk(); P.emoting = null; P.bean.stop();
    // the props: a bundle of dynamite, a detonator box with a T-handle, and a wire between them
    const dyn = new THREE.Group();
    for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.75, 10), T('#e8423a')); st.position.set((k - 1) * 0.24, 0.38, (k % 2) * 0.12); st.castShadow = true; dyn.add(st); }
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), T('#2b2a36')); band.position.y = 0.4; band.scale.z = 0.6; dyn.add(band);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 5), T('#3a3440')); fuse.position.set(0, 0.95, 0); fuse.rotation.z = 0.5; dyn.add(fuse);
    const dx = cx - 0.6, dz = cz + 0.1;                // a little to the side, so it never hides the bean
    dyn.position.set(dx, 0.05, dz); dyn.visible = false; this.scene.add(dyn);
    const px = cx + 3, pz = fz1 + 2.6, plg = new THREE.Group();
    const bx = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), T('#b07a45')); bx.position.y = 0.25; bx.castShadow = true; plg.add(bx);
    const tnt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.02), T('#e8423a')); tnt.position.set(0, 0.27, 0.31); plg.add(tnt);
    const handle = new THREE.Group(); handle.position.y = 0.5; plg.add(handle);       // a short handle, so it never hides the bean's face
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), T('#9aa6b2')); rod.position.y = 0.22; handle.add(rod);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), T('#2b2a36')); bar.rotation.z = Math.PI / 2; bar.position.y = 0.45; handle.add(bar);
    plg.position.set(px, 0, pz); plg.visible = false; this.scene.add(plg);
    const curve = new THREE.CatmullRomCurve3([V(px - 0.3, 0.06, pz - 0.2), V(px - 0.6, 0.05, pz - 1.6), V((px + dx) / 2 + 0.4, 0.05, (pz + dz) / 2), V(dx + 0.5, 0.05, dz + 0.7), V(dx, 0.12, dz)]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 5), T('#2b2a36')); wire.visible = false; this.scene.add(wire);
    const c = this.cine = { time: 0, waits: [], skip: false, dyn, plg, wire, handle, shotUpdate: null };
    P.noInput = true; document.body.classList.add('cinema'); sfx.click2(); if (P.bean.ring) P.bean.ring.visible = false;
    const wait = s2 => this.cineWait(s2), damp3 = (v, x, y, z, k, dt) => { v.x += (x - v.x) * (1 - Math.exp(-k * dt)); v.y += (y - v.y) * (1 - Math.exp(-k * dt)); v.z += (z - v.z) * (1 - Math.exp(-k * dt)); };

    // ---- shot 1: down between the crops. Your bean walks up and plants the dynamite right in front of us
    const z0 = Math.min(fz1 + 1.5, cz + 6);
    P.teleport(cx, z0); P.yaw = P.yawT = Math.PI;
    const p1 = V(cx + 0.25, 0.8, cz - 3.0), l1 = V(cx, 1.0, z0);
    this.cam.shoot({ pos: p1, look: l1, fov: 44 });
    // crops sit anywhere now: hide the few that would be inside the camera, on the bean's path or under the dynamite
    const segD = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1), 0, 1); return Math.hypot(x - ax - vx * t, z - az - vz * t); };
    for (const v of F.vis.values()) { const m = v.mesh.position; if (Math.hypot(m.x - p1.x, m.z - p1.z) < 0.8 || segD(m.x, m.z, p1.x, p1.z, cx, cz + 0.95) < 0.55 || segD(m.x, m.z, cx, z0, cx, cz + 0.95) < 0.6 || Math.hypot(m.x - dx, m.z - dz) < 0.75) v.mesh.visible = false; }
    c.shotUpdate = dt => { damp3(l1, P.pos.x - 0.3, P.pos.y + 0.95, P.pos.z, 3, dt); p1.x += dt * 0.05; };   // follow the bean with a slow drift
    await wait(0.7);
    this.ui.cineCap('Step 1: plant the *dynamite*');
    P.slow = 0.45; await this.cineWalk(cx, cz + 0.95); P.slow = 1;
    P.faceTo(dx, dz); await wait(0.25);
    P.bean.play('plant', { onHit: () => { dyn.visible = true; sfx.fuse(); this.fx.burst('sparkle', dx, 1, dz, 10, { color: '#ffd23a' }); } });
    await wait(0.9); P.faceTo(cx + 0.1, cz - 5);       // and grins at us
    c.spark = true;                                    // the fuse fizzes from now on
    P.bean.play('laugh'); sfx.laugh(); await wait(1.3);
    this.ui.cineCap('Step 2: *RUN!*');
    P.bean.play('surprised'); await wait(0.45);
    this.cineWalk(cx, z0 + 3, true); await wait(0.8);

    // ---- shot 2: from behind the detonator. The bean runs to it, grins at us and pushes the handle
    P.cancelWalk(); P.teleport(px - 0.4, fz1 - 0.8); P.yaw = P.yawT = 0;
    plg.visible = true; wire.visible = true;
    const p2 = V(px + 1.5, 1.7, pz + 4.6), l2 = V(px - 1.5, 1.05, pz - 2.4);
    this.cam.shoot({ pos: p2, look: l2, fov: 40 });
    c.shotUpdate = dt => { p2.x -= dt * 0.08; };       // a slow sideways drift
    await this.cineWalk(px, pz - 0.75, true);
    P.faceTo(px, pz + 6); await wait(0.5);
    this.ui.cineCap('Step 3: push the *handle*...');
    P.bean.play('push'); await wait(0.22);
    const t0 = c.time; c.shotUpdate = dt => { p2.x -= dt * 0.08; handle.position.y = 0.5 - Math.min(1, (c.time - t0) / 0.35) * 0.3; };
    await wait(0.4); sfx.click2(); await wait(0.35);

    // ---- KA-BOOM: every crop comes back to the backpack (ripe ones as crops, the rest as their seeds)
    c.spark = false; sfx.boom(); this.cam.shake(1.6); this.sky.flash = 1; this.ui.cineCap('*KA-BOOM!*');
    this.fx.burst('boom', dx, 0.3, dz, 50); this.fx.burst('boom', dx, 1.6, dz, 30); this.fx.burst('dirt', dx, 0, dz, 50); this.fx.burst('poof', dx, 0, dz, 30); this.fx.burst('confetti', dx, 1, dz, 40); this.fx.burst('sparkle', dx, 1, dz, 30);
    dyn.removeFromParent(); wire.removeFromParent();
    const got = {}; let k = 0;
    for (const [, p] of F.plants()) {
      const id = F.ready(p) ? tierItem(p.c, p.r || 0) : p.c + '_seed'; got[id] = (got[id] || 0) + 1;
      if (k++ < 40) this.flyProduce(p.c, p.x, p.z, false, 0.35 + k * 0.03);
    }
    for (const [id, n] of Object.entries(got)) this.give(id, n, true);
    for (const k2 of Object.keys(S.plots)) delete S.plots[k2];
    F.rebuildSoil();
    await wait(0.12); P.bean.play('surprised');
    await wait(1.6); P.bean.play('laugh'); sfx.laugh();
    await wait(1.6);

    // ---- back to the game
    this.ui.cineCap(''); document.body.classList.remove('cinema');
    plg.removeFromParent(); this.cam.endShot(); P.noInput = false; P.slow = 1; this.cine = null; if (P.bean.ring) P.bean.ring.visible = true;
    const list = Object.entries(got).map(([id, n]) => n + ' ' + ITEMS[id].icon + (id.endsWith('_seed') ? ' seeds' : '')).join(', ');
    this.ui.banner('KA-BOOM!', list ? 'Everything is back in your backpack: ' + list : 'The field was empty, but that was *fun!*', 'level');
    this.fixSelection(); this.ui.lastHud = ''; this.save();
  }
  // cutscene helpers: wait in game time, walk somewhere (skipping jumps straight to the end)
  cineWait(sec) { const c = this.cine; return new Promise(res => { if (!c || c.skip) return res(); c.waits.push({ t: c.time + sec, res }); }); }
  cineWalk(x, z, fast = false) {
    const c = this.cine, P = this.player;
    return new Promise(res => {
      if (!c || c.skip) { P.cancelWalk(); P.teleport(x, z); return res(); }
      c.walkRes = res; P.walkTo(x, z, 0.3, () => { if (c.walkRes === res) c.walkRes = null; res(); }, fast);
    });
  }
  updateCine(dt) {
    const c = this.cine; c.time += dt;
    if (c.shotUpdate) c.shotUpdate(dt);
    if (c.spark && Math.random() < dt * 14) { const d = c.dyn.position; this.fx.burst('sparkle', d.x + 0.2, 1.2, d.z, 1, { color: Math.random() < 0.5 ? '#ffd23a' : '#ff8a26' }); }
    if (c.skip && c.walkRes) { const r = c.walkRes, g = this.player.goal; c.walkRes = null; this.player.cancelWalk(); if (g) this.player.teleport(g.x, g.z); r(); }
    const due = c.waits.filter(w => c.skip || c.time >= w.t); c.waits = c.waits.filter(w => !due.includes(w)); due.forEach(w => w.res());
  }
  skipCine() { if (this.cine && !this.cine.skip) { this.cine.skip = true; this.ui.cineCap(''); } }

  // ---------- clicking and tapping in the world ----------
  // what is under a screen point: a villager, a stand, a creature, a plot or just ground
  pickAt(sx, sy) {
    const near = (x, y, z, r) => { const q = this.project(x, y, z); return Math.hypot(q.x - sx, q.y - sy) < r; };
    const zoom = 23 / this.cam.dist, rr = 46 * zoom;
    const npcHit = v => ({ kind: 'npc', v, x: v.pos.x, z: v.pos.z, label: '💬 Talk to ' + v.name, r: v.def.scale > 2 ? 3 : 1.8 });
    const crHit = o => ({ kind: 'creature', o, x: o.pos.x, z: o.pos.z, label: '💗 Pet ' + o.c.name, r: 1.5 });
    const plotHit = (k, x, z) => {
      const F = this.farm, p = k && F.plot(k), s = p ? { k, x: p.x, z: p.z } : { x, z }, a = this.plotAction(s), C = p ? CROPS[p.c] : null;
      const tr = p && F.ready(p) && p.r ? TIERS[p.r].id : null;
      const crop = C ? { icon: C.icon, name: (tr ? RARITY[tr].name + ' ' : '') + (C.short || C.name), col: tr ? RARITY[tr].col : null, pct: Math.min(100, Math.floor(p.g / C.grow * 100)), ready: F.ready(p) } : null;
      return { kind: 'plot', s, a, crop, x: s.x, z: s.z, label: (a.icon ? a.icon + ' ' : '') + a.label.replace(/\*/g, '') };
    };
    const rockHit = n => ({ kind: 'rock', n, x: n.x, z: n.z, label: this.rockLabel(n), r: 1.5 });
    const treeHit = n => ({ kind: 'tree', n, x: n.x, z: n.z, label: this.treeLabel(n), r: 1.6 });
    const sprHit = o => { const W = SPRINKLERS[o.b.type]; return { kind: 'sprinkler', o, x: o.c.x, z: o.c.z, label: `${W.icon} ${W.name} · ${W.speed}x faster in the blue square`, r: 1.4 }; };
    const itHit = it => ({ kind: 'inter', it, x: it.x, z: it.z, label: (it.icon ? it.icon + ' ' : '') + this.interLabel(it).replace(/\*/g, ''), r: Math.max(1.2, it.r - 0.5) });
    // 1) what the pointer really touches: villagers, creatures, stands, shops, mailbox...
    this.ray.setFromCamera({ x: sx / innerWidth * 2 - 1, y: -(sy / innerHeight) * 2 + 1 }, this.camera);
    const owner = new Map(), roots = [];
    for (const v of this.npcs.list) if (!v.hidden) { owner.set(v.bean.root, () => npcHit(v)); roots.push(v.bean.root); }
    for (const o of this.creatures.list) { owner.set(o.M.root, () => crHit(o)); roots.push(o.M.root); }
    for (const it of this.world.inter) if (it.obj) { owner.set(it.obj, () => itHit(it)); roots.push(it.obj); }
    if (this.region === 'farm') for (const [k, v] of this.farm.vis) { owner.set(v.mesh, () => plotHit(k)); roots.push(v.mesh); }
    if (this.region === 'farm') for (const o of this.builder.sprinklers()) { owner.set(o.obj, () => sprHit(o)); roots.push(o.obj); }
    if (this.region === 'mine') for (const n of this.mine.nodes) if (n.back <= 0) { owner.set(n.root, () => rockHit(n)); roots.push(n.root); }
    if (this.region === 'forest') for (const n of this.forest.nodes) if (n.back <= 0 && !n.fall && !n.see) { owner.set(n.root, () => treeHit(n)); roots.push(n.root); }
    const hits = this.ray.intersectObjects(roots, true);
    for (const h of hits) { let o = h.object; while (o && !owner.has(o)) o = o.parent; if (o) return owner.get(o)(); }
    // 2) close enough on screen (easy on touch screens)
    for (const v of this.npcs.list) if (!v.hidden && near(v.pos.x, v.pos.y + 1.1 * (v.def.scale || 1.2), v.pos.z, rr * (v.def.scale > 2 ? 2.5 : 1))) return npcHit(v);
    for (const o of this.creatures.list) if (near(o.pos.x, o.pos.y + 0.5, o.pos.z, rr * 0.8)) return crHit(o);
    // 3) the ground under the pointer
    const o = this.ray.ray.origin, d = this.ray.ray.direction;
    let t = -o.y / d.y; for (let k = 0; k < 4; k++) { const x = o.x + d.x * t, z = o.z + d.z * t; t = (this.world.groundY(x, z) - o.y) / d.y; }
    const gx = o.x + d.x * t, gz = o.z + d.z * t;
    for (const it of this.world.inter) if (Math.hypot(gx - it.x, gz - it.z) < Math.min(it.r, 2.2) || (!it.obj && near(it.x, 1.2, it.z, rr * 1.2))) return itHit(it);
    if (this.region === 'mine') { const n = this.mine.nearest(gx, gz, 1.2); if (n) return rockHit(n); }
    if (this.region === 'forest') { const n = this.forest.nearest(gx, gz, 1.5); if (n) return treeHit(n); }
    if (this.region === 'farm') { const o = this.builder.at(gx, gz); if (o && o.area) return sprHit(o); }
    if (this.region === 'farm' && this.farm.inGarden(gx, gz, -0.2)) { const k = this.farm.cropAt(gx, gz), c = this.farm.snap(gx, gz); return plotHit(k, c.x, c.z); }
    if (!this.world.walkable(gx, gz)) return { kind: 'none', x: gx, z: gz };
    return { kind: 'ground', x: gx, z: gz, label: '' };
  }
  // the 🛒 button: walk to the blue BUY stand and open it
  goShop() {
    const it = this.world.inter.find(i => i.id === 'buy'), P = this.player;
    if (this.region !== 'farm' || !it) { this.ui.toast('Seeds are sold at the blue *BUY* stand on your farm (and at Pinto\'s Seed Barn in the village).', 'info'); return; }
    this.jobs = []; this.job = null;
    if (Math.hypot(it.x - P.pos.x, it.z - P.pos.z) < it.r) this.useInter(it); else P.walkTo(it.x, it.z, 1.2, () => this.useInter(it));
  }
  clickAt(sx, sy) {
    const P = this.player, h = this.pickAt(sx, sy);
    if (!h || h.kind === 'none') return;
    P.cancelWalk(); this.mining = null; this.chopping = null;
    if (P.emoting) { P.bean.stop(); P.emoting = null; }
    if (h.kind === 'plot') {
      this.jobs = []; this.job = null; P.cancelWalk();
      if (h.crop && !h.crop.ready && h.a.name === 'none') { this.tipFor = { k: h.s.k, t: 3.5 }; sfx.click(); return; }
      this.dragKind = this.addJob(h.s, true) ? 'plot' : null; return;
    }
    this.jobs = []; this.job = null;
    if (h.kind === 'rock') {
      const d = Math.hypot(h.x - P.pos.x, h.z - P.pos.z);
      if (d <= 1.9) this.mineRock(h.n); else { const dx = P.pos.x - h.x, dz = P.pos.z - h.z; P.walkTo(h.x + dx / d * 1.35, h.z + dz / d * 1.35, 0.3, () => this.mineRock(h.n)); }
      return;
    }
    if (h.kind === 'tree') {
      const d = Math.hypot(h.x - P.pos.x, h.z - P.pos.z);
      if (d <= 2.0) this.chopTree(h.n); else { const dx = P.pos.x - h.x, dz = P.pos.z - h.z; P.walkTo(h.x + dx / d * 1.45, h.z + dz / d * 1.45, 0.3, () => this.chopTree(h.n)); }
      return;
    }
    if (h.kind === 'sprinkler') { this.sprinklerInfo(h.o); return; }
    if (h.kind === 'npc' && h.v.id === 'flint') { const it = this.world.inter.find(i => i.id === 'smith'); if (Math.hypot(it.x - P.pos.x, it.z - P.pos.z) <= 1.6) this.useInter(it); else P.walkTo(it.x, it.z, 0.5, () => this.useInter(it)); return; }
    if (h.kind === 'ground') { P.walkTo(h.x, h.z, 0.25); this.fx.burst('sparkle', h.x, 0.1, h.z, 3, { color: '#ffffff' }); return; }
    const f = h.kind === 'npc' ? { kind: 'npc', v: h.v } : h.kind === 'creature' ? { kind: 'creature', o: h.o } : { kind: 'inter', it: h.it };
    // Old Pinto stands behind his counter: walk up to the front of that stand, then chat
    if (h.kind === 'npc' && h.v.id === 'pinto') { const it = this.world.inter.find(i => i.id === this.npcs.pintoAt); if (it) { if (Math.hypot(it.x - P.pos.x, it.z - P.pos.z) <= 1.4) this.doFocus(f); else P.walkTo(it.x, it.z, 0.5, () => this.doFocus(f)); return; } }
    const dist = Math.hypot(h.x - P.pos.x, h.z - P.pos.z);
    if (dist <= h.r + 0.3) this.doFocus(f);
    else { const dx = P.pos.x - h.x, dz = P.pos.z - h.z, d = Math.hypot(dx, dz) || 1; P.walkTo(h.x + dx / d * h.r * 0.8, h.z + dz / d * h.r * 0.8, 0.3, () => this.doFocus(f)); }
  }
  pet(o) {
    const S = this.S, P = this.player; P.faceTo(o.pos.x, o.pos.z); P.lock = 0.9;
    P.bean.play('pet', { onHit: () => { const first = (S.playT || 0) - (o.c.petT ?? -999) > 180; o.c.petT = S.playT || 0; this.creatures.pet(o); sfx.pet(); sfx.creature(o.c.type); if (first) this.addXP(5); } });
  }
  emote(name) {
    const P = this.player; if (P.lock > 0) return;
    P.bean.stop(); P.bean.play(name, { loop: name === 'dance' || name === 'sleep' }); P.emoting = name;
    if (name === 'laugh') sfx.laugh();
  }

  useInter(it) {
    const S = this.S, P = this.player; P.faceTo(it.x, it.z);
    if (it.gate) { if (!this.world.gateOpen(it.gate)) { sfx.error(); this.ui.toast(this.interLabel(it), 'bad'); P.bean.play('sad'); } return; }
    switch (it.id) {
      case 'sell': this.atStand('sell'); return;
      case 'buy': this.atStand('buy'); return;
      case 'shed': this.menus.storage(); return;
      case 'home': this.menus.home(); return;
      case 'sign': this.menus.rename(); return;
      case 'compost': this.menus.compost('farm'); return;
      case 'clothes': this.atStand('clothes'); return;
      case 'mailbox': this.houseView(); return;
      case 'smith': this.atSmith(); return;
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
  fed() { return (this.S.fedUntil || 0) > (this.S.playT || 0); }
  // the BUY and SELL stands and the clothes shop: Old Pinto pops over (spin + smoke), says something silly, then the shop opens
  atStand(kind) {
    const v = this.npcs.get('pinto'), P = this.player, it = this.world.inter.find(i => i.id === kind);
    if (!v) return;
    if (v.tp) { this.pendingStand = kind; this.cam.frame(it.x, it.z - 1.4, 15); return; }   // he is still on his way: wait for him
    const LINES = {
      buy: ['Seeds! Fresh seeds! Some of them even grow!', 'These carrot seeds are so fresh, they still have their *alarm clocks* set!', 'Buy one seed, get... one seed! *What a deal!*', 'I talk to my seeds every morning. They never answer. *Rude.*', 'Plant a seed, grow a snack. That\'s the *bean way!*', 'Sprinklers! Get your sprinklers! Crops *love* a little shower.'],
      sell: ['Ooh, shiny veggies! I\'ll give you *shiny coins!*', 'Is that a tomato or a very red potato? Either way, *I\'m buying!*', 'My wallet is ready. Is your *basket* ready?', 'Coins for crops! Crops for coins! *I love this job!*', 'Rocks from the mine? Sure, I buy those too! *Shiny ones especially.*', 'Phew, that teleport made me dizzy. *Let\'s trade!*'],
      clothes: ['Hats! Glasses! Boots! Everything a *fancy bean* needs!', 'I sell seeds AND hats. I\'m a bean of *many talents.*', 'Try something on! You look *bean-tastic* already.', 'This straw hat? Vintage. *Very* vintage. Like me!', 'Poof! Did you miss me? I work at *all* my shops!']
    };
    const ROLE = { buy: 'BUY stand', sell: 'SELL stand', clothes: 'Bean Style' }, COL = { buy: '#a9d0ff', sell: '#b8f0b0', clothes: '#ffc8e0' };
    const talk = () => {
      v.talking = true; this.talkingTo = v; P.faceTo(it.x, it.z - 1.6);
      this.ui.dialog({ name: 'Old Pinto', role: ROLE[kind], color: COL[kind], text: pick(LINES[kind]) + ' (click to continue)',
        onClose: () => { v.talking = false; this.talkingTo = null; this.cam.unframe(); if (kind === 'buy') this.menus.shop('buy'); else if (kind === 'sell') this.menus.sell(); else this.menus.clothes(); } });
    };
    this.cam.frame(it.x, it.z - 1.4, 15);
    if (this.npcs.pintoAt !== kind) {
      this.npcs.pintoAt = kind; const [x, z] = PINTO_AT[kind];
      this.npcs.teleport(v, x, z, talk);
    } else talk();
  }
  // Old Pinto pops over to the counter you are heading for, so he is already there when you arrive
  pintoAhead() {
    const v = this.npcs.get('pinto');
    if (!v) return;
    if (this.pendingStand && !v.tp) { const k = this.pendingStand; this.pendingStand = null; this.atStand(k); return; }
    this.pintoCD = Math.max(0, (this.pintoCD || 0) - this.lastDt);
    if (v.tp || v.talking || this.cine || this.ui.dlg || this.ui.panel || this.pintoCD > 0) return;
    const P = this.player, p = P.pos, cur = this.npcs.pintoAt, g = P.goal, sp = Math.hypot(P.vel.x, P.vel.z);
    const stands = ['buy', 'sell', 'clothes'].map(id => this.world.inter.find(i => i.id === id)).filter(Boolean), a = stands.find(st => st.id === cur);
    const dA = a ? Math.hypot(a.x - p.x, a.z - p.z) : 1e9;
    for (const b of stands) {
      if (b.id === cur) continue;
      const dB = Math.hypot(b.x - p.x, b.z - p.z), goingB = g && Math.hypot(g.x - b.x, g.z - b.z) < 3.2;
      const towards = sp > 1.2 && ((b.x - p.x) * P.vel.x + (b.z - p.z) * P.vel.z) / (dB * sp) > 0.8;
      if (goingB || dB < 3.2 || (towards && dB < (b.id === 'clothes' ? 16 : 9) && dB < dA - 1.5)) {
        this.npcs.pintoAt = b.id; const [x, z] = PINTO_AT[b.id];
        this.npcs.teleport(v, x, z); this.pintoCD = 2.5; return;
      }
    }
  }
  // the blacksmith: Flint looks up from his anvil, then shows his pickaxes
  atSmith() {
    const v = this.npcs.get('flint'), P = this.player, it = this.world.inter.find(i => i.id === 'smith');
    const LINES = ['*CLANG!* Oh, hello! Looking for a better pickaxe?', 'Hot off the anvil! These pickaxes could crack a *mountain*.', 'A better pickaxe breaks *harder* rocks, and it breaks them *faster*!', 'The deeper you dig in the mine, the shinier it gets. *Trust me.*', 'Rubies, diamonds, galaxy crystals... you need the right pickaxe for each!'];
    this.cam.frame(it.x, it.z - 1.6, 15); P.faceTo(it.x, it.z - 2);
    if (!v) { this.menus.smith(); return; }
    v.talking = true; this.talkingTo = v; this.S.met.flint = 1;
    this.ui.dialog({ name: 'Flint', role: 'Blacksmith', color: '#ffb04a', pitch: 0.75, text: pick(LINES) + ' (click to continue)', onClose: () => { v.talking = false; this.talkingTo = null; this.cam.unframe(); this.menus.smith(); } });
  }
  // a sprinkler you clicked: what it does, and you can pick it up again
  sprinklerInfo(o) {
    const W = SPRINKLERS[o.b.type], n = W.r * 2 + 1; sfx.click(); this.sprDlg = true;
    this.ui.dialog({ name: W.name, role: 'Sprinkler', color: '#bfe6ff', text: `This *${W.name}* waters a *${n}x${n}* square. Crops in it grow *${W.speed}x* faster${W.luck > 1 ? ' and turn rare *' + W.luck + 'x* more often' : ''}!`,
      choices: [{ label: '💧 Pick it up', fn: () => { this.pickUpSprinkler(o); return null; } }, { label: 'Leave it', fn: () => null }], onClose: () => { this.sprDlg = false; } });
  }
  pickUpSprinkler(o) {
    const t = o.b.type; if (!this.builder.objs.includes(o)) return;
    this.builder.remove(o); this.give(t, 1); sfx.pop(); this.fx.burst('splash', o.c.x, 0.3, o.c.z, 8);
    this.ui.toast(`${ITEMS[t].icon} Picked up the *${ITEMS[t].name}*. Pick it at the bottom of the screen to put it somewhere else.`, 'info');
  }
  // ---------- the mine ----------
  rockLabel(n) {
    const O = ORES[n.id], pw = PICKAXES[this.S.pick || 'wood'].power;
    if (pw >= O.hard) return '⛏️ Mine ' + O.name;
    const need = Object.values(PICKAXES).find(p => p.power >= O.hard);
    return '🔒 ' + O.name + ' · needs a ' + need.name;
  }
  mineRock(n) { if (!n || n.back > 0) return; this.mining = n; this.jobs = []; this.job = null; }
  updateMining() {
    const n = this.mining, P = this.player;
    if (!n) return;
    if (n.back > 0 || this.region !== 'mine' || Math.hypot(n.x - P.pos.x, n.z - P.pos.z) > 2.4) { this.mining = null; return; }
    if (P.lock > 0 || P.goal) return;
    const pk = PICKAXES[this.S.pick || 'wood'], O = ORES[n.id];
    P.faceTo(n.x, n.z); P.cancelWalk();
    if (pk.power < O.hard) {
      this.mining = null; P.bean.play('till', { onHit: () => { this.mine.hit(n, pk.power); sfx.error(); this.cam.shake(0.1); } }); P.lock = 0.62;
      this.ui.toast(`🔒 *${O.name}* is too hard for your ${pk.name}! Buy a stronger pickaxe from *Flint the Blacksmith* in Bean City.`, 'bad');
      return;
    }
    const spd = 1 + (pk.power - 1) * 0.08;
    P.bean.play('till', { dur: 0.6 / spd, onHit: () => this.rockHit(n, pk) }); P.lock = 0.62 / spd;
  }
  // ---------- the forest ----------
  treeLabel(n) { return '🪓 Chop the ' + TREES[n.id].name; }
  chopTree(n) { if (!n || n.back > 0 || n.fall) return; this.chopping = n; this.mining = null; this.jobs = []; this.job = null; }
  updateChopping() {
    const n = this.chopping, P = this.player;
    if (!n) return;
    if (n.back > 0 || n.fall || this.region !== 'forest' || Math.hypot(n.x - P.pos.x, n.z - P.pos.z) > 2.6) { this.chopping = null; return; }
    if (P.lock > 0 || P.goal) return;
    P.faceTo(n.x, n.z); P.cancelWalk();
    P.bean.play('till', { dur: 0.5, onHit: () => this.treeHit(n) }); P.lock = 0.52;
  }
  treeHit(n) {
    const P = this.player, r = this.forest.hit(n, P.pos.x, P.pos.z); sfx.till(); this.cam.shake(0.05);
    if (r !== 'fell') return;
    this.chopping = null; this.ui.float('TIMBER!', n.x, 3.2, n.z, n.gold ? 'rare' : 'gold');
  }
  // the tree hit the ground: the wood flies to you
  treeDown(n, x, z) {
    const D = TREES[n.id], id = D.item || 'wood', cnt = D.wood[0] + Math.floor(Math.random() * (D.wood[1] - D.wood[0] + 1));
    this.give(id, cnt); this.S.stats.chopped = (this.S.stats.chopped || 0) + 1; bus.emit('chop', { item: id, n: 1 });
    this.addXP(D.xp); this.cam.shake(n.gold ? 0.35 : 0.22); sfx.fall(); sfx.harvest(!!n.gold);
    this.flyProduce(id, x, z, !!n.gold);
    this.ui.float(`+${cnt} ${ITEMS[id].icon}${n.gold ? ' Golden Wood!' : ''}`, x, 1.6, z, n.gold ? 'rare' : '', n.gold ? '#ffd23a' : '#e8c896');
    if (n.gold) { this.ui.banner('GOLDEN TREE!', `You got *Golden Wood*! It sells for ${fmt(this.priceOf(id))} coins!`, 'rare'); this.fx.burst('confetti', x, 0.3, z, 40); }
  }
  // ---------- your house ----------
  houseCost(lvl) { return HOUSE_LEVELS[lvl]; }
  canUpgradeHouse() { const L = HOUSE_LEVELS[(this.S.houseLvl || 1) + 1]; return !!L && this.S.coins >= L.coins && this.count('wood') >= L.wood; }
  // the mailbox: the camera swings round to look at your house, and the upgrade menu opens
  houseView() {
    const hz = HOUSE.front - 4;
    this.houseShot(); this.player.faceTo(HOUSE.x, hz); sfx.mail(); this.houseCam = true;
    this.menus.house();
  }
  // a camera looking at the house from the front-right, further back for the bigger houses
  houseShot() {
    const lvl = this.S.houseLvl || 1, hz = HOUSE.front - 4, tall = innerWidth < 760 || innerHeight > innerWidth;
    this.cam.shoot({ pos: new THREE.Vector3(HOUSE.x + 10 + lvl * 2.6, 3.5 + lvl * 2.1, HOUSE.front + 11 + lvl * 3.6), look: new THREE.Vector3(HOUSE.x + (tall ? 0 : 3 + lvl * 0.9), 1.2 + lvl * 1.0, hz + (tall ? 3 + lvl : 0)), fov: 40 });
  }
  houseViewEnd() { if (!this.houseCam) return; this.houseCam = false; this.cam.endShot(); this.cam.update(0, this.player.pos, this.player.vel, true); }
  upgradeHouse() {
    const S = this.S, lvl = (S.houseLvl || 1) + 1, L = HOUSE_LEVELS[lvl];
    if (!L) return false;
    if (S.coins < L.coins || this.count('wood') < L.wood) { sfx.error(); this.ui.toast('🔒 You need *' + fmt(L.coins) + '* coins and *' + L.wood + '* 🪵 wood. Chop trees in the *forest* (south of your field)!', 'bad'); return false; }
    if (!this.spend(L.coins)) return false;
    this.take('wood', L.wood); S.houseLvl = lvl;
    this.world.setHouse(lvl); this.world.flagUp = this.canUpgradeHouse();
    if (this.houseCam) this.houseShot();
    const x = HOUSE.x, z = HOUSE.front - 4;
    this.fx.burst('poof', x, 0, z, 26); this.fx.burst('confetti', x, 3, z, 60); this.fx.burst('dust', x, 0, z, 20);
    sfx.build(); sfx.quest(); this.cam.shake(0.5); this.addXP(40 * lvl); this.player.bean.play('celebrate');
    bus.emit('house', { n: 1, lvl });
    this.ui.banner('🏠 ' + L.name.toUpperCase() + '!', 'Your house is *bigger*! ' + L.desc, 'good');
    return true;
  }
  rockHit(n, pk) {
    const id = n.id, O = ORES[id], r = this.mine.hit(n, pk.power); sfx.till(); this.cam.shake(0.06);
    if (r !== 'break') return;
    const cnt = 1 + (Math.random() < (pk.power - O.hard) * 0.1 ? 1 : 0);
    this.give(id, cnt); this.S.stats.mined = (this.S.stats.mined || 0) + cnt; bus.emit('mine', { item: id, n: 1 });
    this.addXP(O.xp); sfx.harvest(O.hard >= 4); this.mining = null;
    this.flyProduce(id, n.x, n.z, O.hard >= 3);
    this.ui.float(`+${cnt} ${O.icon}${O.hard >= 2 ? ' ' + O.name : ''}`, n.x, 1.8, n.z, O.hard >= 4 ? 'rare' : '', O.hard >= 2 ? O.col : null);
    if (O.hard >= 5) { this.ui.banner(id === 'galaxy' ? 'GALAXY CRYSTAL!!' : 'DIAMOND!', `You found a *${O.name}*! It sells for ${fmt(this.priceOf(id))} coins!`, 'rare'); this.fx.burst('confetti', n.x, 0.3, n.z, 40); this.cam.pulse(1); }
    else if (O.hard >= 3) this.fx.burst('confetti', n.x, 0.3, n.z, 16);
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
    const s = where === 'stand' ? FARM.sell : this.player.pos; this.fx.burst('coin', s.x, 1.2, s.z, Math.min(14, 3 + n));
    this.ui.float(`+${coins} <b class="coin"></b>`, this.player.pos.x, this.player.pos.y + 2.4, this.player.pos.z, 'gold');
    this.addXP(Math.max(1, Math.round(coins / 40)));
    return coins;
  }
  buy(id, n, price) {
    if (!this.spend(price * n)) return false;
    this.give(id, n, false); this.player.bean.play('sell');
    if (ITEMS[id].seedOf || ITEMS[id].cat === 'sprinkler') { bus.emit('buy', { n, item: id }); if (ITEMS[id].seedOf) this.select(id, true); }
    return true;
  }
  expandField() {
    const S = this.S, nl = (S.fieldLvl || 0) + 1; if (nl >= FIELD_SIZES.length) return;
    if (!this.spend(FIELD_COST[nl])) return;
    S.fieldLvl = nl; this.farm.buildZone(); sfx.build(); bus.emit('expand', { n: 1 }); this.ui.banner('Bigger farm!', 'Your garden is now *' + FIELD_SIZES[nl].join(' x ') + ' m*. More room for crops!', 'good'); this.fx.burst('dust', FIELD0.x + FIELD_SIZES[nl][0] / 2, 0, FIELD0.z + FIELD_SIZES[nl][1] / 2, 30);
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
    const B = this.builder, type = B.type, D = BUILDS[type], item = B.item;
    if (!B.valid) { sfx.error(); this.ui.toast(B.reason || 'Can\'t build here', 'bad'); return; }
    if (item) { if (!this.take(item, 1)) { B.cancel(); return; } }
    else { if (!this.spend(D.cost)) { B.cancel(); return; } if (D.mats) for (const [k, n] of Object.entries(D.mats)) this.take(k, n); }
    const o = B.place(); sfx.build(); this.cam.shake(0.25); this.player.bean.play('till'); this.addXP(10);
    bus.emit('build', { type, n: 1 });
    if (item) {
      bus.emit('sprinkler', { n: 1 }); sfx.splash(); this.fx.burst('splash', o.c.x, 0.4, o.c.z, 12);
      this.ui.toast(`${ITEMS[item].icon} *${ITEMS[item].name}* placed! Crops in its blue square grow *${SPRINKLERS[type].speed}x* faster.`, 'good');
      if (!this.count(item)) { B.cancel(); this.farm.showTargets(null); }
      this.ui.lastHud = '';
    } else if (!D.deco || this.S.coins < D.cost) B.cancel();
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
    if (v.sleepwalk) { v.wokeUp = true; v.bean.play('surprised'); this.give('sprinkler', 1); this.addXP(15); return { text: 'Zzz... huh?! *WHERE AM I?!* Your farm?! I must have sleepwalked again... Here, take this *Sprinkler* for your trouble. Shhh, don\'t tell anyone!' }; }
    if (id === 'ancient') {
      if (Q.active.m15 && this.count('moon_flower')) return { text: 'Mmm... I smell the night bloom... A *Moon Flower*... will you give it to me, little bean?', choices: [{ label: 'Give the Moon Flower 🌙', fn: () => { Q.deliver('m15', 2); return { text: 'The woods remember you now. *You are a true Bean Farmer.* Wear this crown, and may your fields always sparkle.' }; } }, { label: 'Not yet', fn: () => null }] };
      return { text: S.quests.done.m15 ? 'Your fields sing, little farmer. *The soil remembers.*' : '...zzz... the Ancient Bean is sleeping deeply. Maybe a *Moon Flower* would wake it...' };
    }
    if (def.stall) return { text: this.npcs.line(v) + ' I sell *' + CROPS[REGIONS[def.stall].seed].name + '* seeds, found only out here.', choices: [{ label: 'Show me your seeds', fn: () => { this.menus.stall(def.stall); return null; } }, bye] };
    if (NPCS[id]) { S.met[id] = 1; Q.refresh(); }
    if (id === 'snoozy' && v.act === 'sleep' && !Q.active.s_lazy && !Q.offers('snoozy').length) return { text: 'Zzz... zzz... *snort*... five more minutes, mom... zzz...', choices: [{ label: 'Poke him', fn: () => { v.bean.play('surprised'); return { text: 'WAH! Oh. It\'s you. I was just... *resting my eyes*. Zzz...' }; } }, bye] };
    // first chat of the day: friendship
    const f = this.friend(id, 0); if (NPCS[id] && (S.playT || 0) - (f.lastT ?? -999) > 300) { f.lastT = S.playT || 0; this.friend(id, 2); }
    const wasMet = S.met[id]; Q.talked(id);
    if (!wasMet && NPCS[id] && id !== 'pinto') this.addXP(8);
    let text = '';
    // story moments
    if (id === 'pinto' && !S.flags.introDone && this.tutorial && this.tutorial.active) { S.flags.introDone = 1; return { text: 'Howdy, sprout! Welcome to *your* new farm! Stick with me and I\'ll show you how it all works.' }; }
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
    if (def.shop) choices.push({ label: { seeds: '🌱 Buy seeds', smith: '⛏️ Show me pickaxes!', store: '🛒 Let\'s trade!', lab: '🔬 Research', cafe: '🍲 Sell to the café', explore: '🗺️ Regions & travel', boutique: '👒 Fashion!' }[def.shop], fn: () => { this.menus.shop(def.shop); return null; } });
    if (NPCS[id]) choices.push({ label: '🎁 Give a gift', fn: () => this.giftNode(v) });
    choices.push(bye);
    return { text, choices };
  }
  giftNode(v) {
    const S = this.S, f = this.friend(v.id, 0);
    if ((S.playT || 0) - (f.giftT ?? -999) < 300) return { text: 'You just gave me something. You\'re *too kind*!' };
    const items = Object.keys(S.inv).filter(k => ITEMS[k] && ['crop', 'animal', 'forage', 'ore', 'wood'].includes(ITEMS[k].cat)).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell).slice(0, 4);
    if (!items.length) return { text: 'That\'s sweet, but your backpack has no crops or goodies to give.' };
    return { text: 'A gift? For *me*? What is it?', choices: items.map(k => ({ label: ITEMS[k].icon + ' ' + ITEMS[k].name, fn: () => { this.take(k, 1); f.giftT = S.playT || 0; const pts = Math.min(15, 4 + Math.round(ITEMS[k].sell / 30)); this.friend(v.id, pts); v.bean.play('celebrate'); this.fx.burst('heart', v.pos.x, 2, v.pos.z, 8); sfx.pet(); this.addXP(5); return { text: ITEMS[k].sell > 150 ? 'WOW! A *' + ITEMS[k].name + '*?! This is the best day ever!' : 'Aww, a ' + ITEMS[k].name + '! Thank you, friend!' }; } })).concat([{ label: 'Never mind', fn: () => null }]) };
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
  checkRegions() { }
  regionSnow() { return this.region === 'crystal'; }
  travel(r) {
    if (!this.S.unlocked[r] && r !== 'farm') return;
    this.ui.close(); this.ui.fade(true);
    setTimeout(() => { const [x, z] = TRAVEL[r]; this.player.teleport(x, z); this.cam.update(0, this.player.pos, this.player.vel, true); this.ui.fade(false); this.fx.burst('dust', x, 0, z, 10); }, 450);
  }

  // ---------- time (no days: it is always a nice day on the farm, only the weather changes) ----------
  tickTime(dt) {
    const S = this.S;
    S.playT = (S.playT || 0) + dt; S.time = 10.5 * 60;
    S.wxT = (S.wxT ?? 240) - dt;
    if (S.wxT <= 0) {
      const was = S.weather.today; S.weather.today = rollWeather(was); S.wxT = 180 + Math.random() * 240;
      this.sky.setWeather(S.weather.today, false);
      if ((was === 'rain' || was === 'storm') && S.weather.today !== 'rain' && S.weather.today !== 'storm') {
        S.rainbowUntil = S.playT + 150; this.sky.wx.rainbow = 1;
        this.ui.toast('🌈 The rain stopped and a *rainbow* appeared! Rare crops are 2x more likely for a while.', 'good');
      }
    }
  }
  save() { this.S.px = this.player.pos.x; this.S.pz = this.player.pos.z; return saveState(this.S); }
  project(x, y, z) { const v = this.tmpV.set(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }

  // ---------- the frame ----------
  update(dt) {
    const S = this.S, P = this.player, I = this.input, ui = this.ui; this.lastDt = dt;
    const blocked = ui.blocking() || this.sleeping;
    this.jobs = this.jobs || [];
    // keys
    if (I.hit('Escape')) { if (this.cine) this.skipCine(); else if (this.builder.ghost) { this.builder.cancel(); this.farm.showTargets(null); ui.buildHint(''); } else if (ui.dlg) ui.closeDialog(); else if (ui.panel) ui.close(); else this.menus.pause(); }
    this.cam.hold = false;
    if (this.cine) this.updateCine(dt);   // the bean is busy blowing things up
    else if (!this.sleeping) {
      if (ui.dlg) {
        if (I.hit('KeyE') || I.hit('Space') || I.hit('Enter')) ui.advance();
        for (let k = 1; k <= 5; k++) if (I.hit('Digit' + k)) ui.choose(k - 1);
      } else if (ui.panel) {
        if (I.hit('Tab') && ui.panel.title.includes('Backpack')) ui.close();
        else if (I.hit('KeyJ') && ui.panel.title.includes('Quest')) ui.close();
        else if (I.hit('KeyB') && ui.panel.title.includes('Build')) ui.close();
      } else {
        const list = this.selectable();
        for (let k = 1; k <= 9; k++) if (I.hit('Digit' + k) && list[k - 1]) this.select(list[k - 1]);
        if (I.hit('KeyQ')) this.cycleSeed(1);
        if (I.hit('Tab')) this.menus.inventory();
        if (I.hit('KeyJ')) this.menus.journal();
        if (I.hit('KeyB')) { if (this.builder.ghost) { this.builder.cancel(); this.farm.showTargets(null); } else this.menus.build(); }
        if (I.hit('KeyT')) ui.toggleEmotes();
        if (I.hit('KeyR') && this.builder.ghost) this.builder.rotate();
        if (I.hit('KeyE') || I.hit('Enter')) { this.jobs = []; this.job = null; P.cancelWalk(); this.act(); }
        // click / tap: walk, plant, harvest, talk, shop
        for (const c of I.clicks) { if (this.builder.ghost) { const h = this.builder.item && this.pickAt(c.x, c.y); if (h && h.kind === 'inter' && h.it.id === 'buy') { this.builder.cancel(); this.farm.showTargets(null); this.clickAt(c.x, c.y); } else this.placeBuild(); } else this.clickAt(c.x, c.y); }
        // drag over the field to plant (or harvest) a whole row
        if (I.held && this.dragKind === 'plot' && !this.builder.ghost) { const h = this.pickAt(I.mouse.x, I.mouse.y); if (h && h.kind === 'plot') this.addJob(h.s, false); }
        if (!I.held) this.dragKind = null;
        this.cam.hold = !!(I.held && this.dragKind === 'plot');
        // remove a crop: right-click it, or press Delete while the mouse is over it
        for (const c of I.rclicks) { if (this.builder.ghost) { this.builder.cancel(); this.farm.showTargets(null); this.ui.lastHud = ''; continue; } const h = this.pickAt(c.x, c.y); if (h && h.kind === 'plot' && h.crop) this.removeCrop(h.s.k); if (h && h.kind === 'sprinkler') this.pickUpSprinkler(h.o); }
        if ((I.hit('Delete') || I.hit('Backspace')) && I.mouse.on) { const h = this.pickAt(I.mouse.x, I.mouse.y); if (h && h.kind === 'plot' && h.crop) this.removeCrop(h.s.k); if (h && h.kind === 'sprinkler') this.pickUpSprinkler(h.o); }
        if (I.hit('Space') && P.jump()) { sfx.jump(); P.bean.stop(); this.jumped = true; }
        if (I.hit('KeyZ')) this.emote('wave'); if (I.hit('KeyX')) this.emote('dance'); if (I.hit('KeyC')) this.emote('laugh');
      }
    }
    if (I.wheel && !ui.panel) this.cam.zoom(I.wheel); if (I.drag) this.cam.rotate(I.drag);
    // stop emotes when walking
    const mv = I.move();
    if (Math.abs(mv.x) + Math.abs(mv.y) > 0.1) { this.jobs = []; this.job = null; this.mining = null; this.chopping = null; }
    if (P.emoting && (Math.abs(mv.x) + Math.abs(mv.y) > 0.1 || this.jumped || P.goal)) { P.bean.stop(); P.emoting = null; }
    if (!blocked || ui.panel) this.tickTime(dt * (ui.panel ? 0.25 : 1));
    const hrs = this.hours % 24;
    // the player
    const cold = this.region === 'crystal' && !P.speed;
    P.slow = this.hours > 24 ? 0.8 : 1;
    P.update(dt, I, this.cam, blocked, { night: this.night, cold });
    this.npcs.push(P.pos);
    if (!blocked) { this.runJobs(); this.updateMining(); this.updateChopping(); }
    // a pickaxe in your hand in the mine
    P.bean.setHold(this.cine ? '' : this.region === 'mine' ? 'pickaxe' : this.region === 'forest' ? 'axe' : '', this.region === 'mine' ? PICKAXES[S.pick || 'wood'].col : 1);
    if (P.justLanded) { P.justLanded = false; sfx.land(); this.fx.burst(this.region === 'crystal' ? 'snowpuff' : 'dust', P.pos.x, P.pos.y, P.pos.z, 6); }
    if (P.grounded && P.speed > 1) { this.stepT -= dt * P.speed; if (this.stepT < 0) { this.stepT = 1.6; sfx.step(Math.random()); if (P.speed > 6) this.fx.burst(this.region === 'crystal' ? 'snowpuff' : 'dust', P.pos.x, P.pos.y, P.pos.z, 1); } }
    // region changes
    const reg = regionAt(P.pos.x, P.pos.z);
    if (reg !== this.region) {
      const from = this.region; this.region = reg; const R = REGIONS[reg];
      if (this.builder.ghost && reg !== 'farm') { this.builder.cancel(); this.farm.showTargets(null); this.ui.lastHud = ''; }
      if (reg === 'forest' && !S.axe) { S.axe = 1; sfx.quest(); this.player.bean.play('celebrate'); this.ui.banner('🪓 YOU GOT AN AXE!', 'Welcome to the *Bean Forest*! Click a tree to chop it. Sell the 🪵 wood, or use it to make your *house* bigger (at your mailbox).', 'good'); }
      else if (!S.visited[reg] && reg !== 'farm') this.ui.banner(R.icon + ' ' + R.name.toUpperCase(), reg === 'city' ? 'Shops, the *blacksmith* and lots of beans! *Old Pinto* sells clothes here too.' : reg === 'forest' ? 'Click a tree to chop it!' : 'Click a rock to mine it. The *deeper* you go, the *rarer* the rocks!', 'good');
      else if (from) this.ui.toast(R.icon + ' *' + R.name + '*', 'info');
      if (!S.visited[reg]) { S.visited[reg] = 1; this.quests.refresh(); }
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
    this.fixSelection();
    // build mode preview
    if (this.cine) { ui.prompt(''); ui.cursor(null); ui.cropTip(null); this.farm.showSpots(null); }
    else if (this.builder.ghost) {
      const h = I.mouse.on && performance.now() - I.mouse.moved < 2500 ? this.pickAt(I.mouse.x, I.mouse.y) : null;
      const ax = h && Math.hypot(h.x - P.pos.x, h.z - P.pos.z) < 10 ? h.x : P.pos.x + P.aim.x * 2.2, az = h && Math.hypot(h.x - P.pos.x, h.z - P.pos.z) < 10 ? h.z : P.pos.z + P.aim.z * 2.2;
      this.builder.aim(ax, az);
      ui.buildHint(`<b>${BUILDS[this.builder.type].icon} ${BUILDS[this.builder.type].name}</b> · ${this.builder.item ? 'you have ' + this.count(this.builder.item) : BUILDS[this.builder.type].cost + ' 🪙'} · <span class="${this.builder.valid ? 'ok' : 'no'}">${this.builder.valid ? 'Fits here!' : this.builder.reason}</span><br>${this.builder.item ? 'Click to put it down · <kbd>Esc</kbd> or right-click to stop' : 'Click to build · <kbd>R</kbd> rotate · <kbd>Esc</kbd> cancel'}`);
      ui.prompt(''); ui.cursor(null); ui.cropTip(null); this.farm.showSpots(null);
    } else {
      ui.buildHint('');
      // what the pointer is over (desktop): a square on the plot and a little label by the cursor
      let hov = null;
      if (I.mouse.on && !I.mouse.touch && !blocked) hov = this.pickAt(I.mouse.x, I.mouse.y);
      // round markers: the spot under the mouse, the spots waiting in line, or where E would plant
      const crop = ITEMS[this.S.sel]?.seedOf, queued = this.jobs.map(j => ({ ...this.spotPos(j.s), crop: j.s.k ? this.farm.plot(j.s.k)?.c : crop }));
      const f = blocked ? null : this.focus();
      if (hov && hov.kind === 'plot') this.farm.showSpots([{ x: hov.s.x, z: hov.s.z, crop: hov.crop ? this.farm.plot(hov.s.k)?.c : crop }, ...queued], hov.crop && !hov.crop.ready && hov.a.name !== 'fert' ? 'ok' : !hov.a.ok ? 'bad' : hov.a.name === 'harvest' ? 'harvest' : 'ok');
      else if (queued.length) this.farm.showSpots(queued, this.jobs[0]?.name === 'harvest' ? 'harvest' : 'ok');
      else if (f && f.kind === 'plot' && f.a.ok) this.farm.showSpots([{ ...this.spotPos(f.s), crop: f.s.k ? this.farm.plot(f.s.k)?.c : crop }], f.a.name === 'harvest' ? 'harvest' : 'ok');
      else this.farm.showSpots(null);
      // a crop under the mouse (or just tapped) shows how far it has grown
      if (this.tipFor) { this.tipFor.t -= dt; if (this.tipFor.t <= 0) this.tipFor = null; }
      const tipK = hov && hov.kind === 'plot' && hov.crop ? hov.s.k : this.tipFor && this.tipFor.k;
      const tp = tipK && this.farm.plot(tipK);
      if (tp && tp.c) { const C = CROPS[tp.c], rd = this.farm.ready(tp), tr = rd && tp.r ? TIERS[tp.r].id : null; ui.cropTip({ icon: C.icon, name: (tr ? RARITY[tr].name + ' ' : '') + (C.short || C.name), col: tr ? RARITY[tr].col : null, sell: rd ? this.priceOf(tierItem(tp.c, tp.r || 0)) : 0, pct: Math.min(100, Math.floor(tp.g / C.grow * 100)), ready: rd, touch: !hov, k: tipK }, tp.x, tp.z); }
      else ui.cropTip(null);
      ui.cursor(hov && hov.label && !(hov.kind === 'plot' && hov.crop) ? hov : null);
      this.hovSpr = hov && hov.kind === 'sprinkler';
      // keyboard prompt for E
      ui.prompt(f && f.kind !== 'plot' ? f.label : f && f.kind === 'plot' && f.a.ok ? f.a.label : '');
    }
    // systems
    const ctx = { hours: hrs, night: 0, rain: this.sky.wx.rain > 0.5, player: { pos: P.pos, jumped: this.jumped }, marks: this.quests.marks(), speaking: this.speaking, party: false, bolt: this.bolt };
    this.npcs.update(dt, ctx); this.bolt = false; this.jumped = false; this.pintoAhead();
    this.creatures.update(dt, { night: false, hours: hrs, player: P.pos });
    this.farm.update(dt, { night: false, moonBean: false, spirits: this.creatures.spirits });
    this.builder.showAreas = !!(this.builder.ghostArea || this.hovSpr || this.sprDlg);
    this.builder.update(dt, this.night, P.pos);
    this.mine.update(dt, P.pos.z < -20);
    this.forest.update(dt, P.pos);
    this.mailT = (this.mailT || 0) - dt; if (this.mailT < 0) { this.mailT = 0.5; this.world.flagUp = this.canUpgradeHouse(); }
    this.updateFlyers(dt);
    this.events.update(dt, { hours: hrs, night: this.night });
    for (const [id, c] of Object.entries(S.compost || {})) if (c.n >= 3 && c.t > 0) { c.t -= dt; if (c.t <= 0) { c.t = 0; c.ready = (c.ready || 0) + 1; c.n -= 3; if (c.n >= 3) c.t = 45; } }
    for (const b of S.builds) if (b.type === 'beehive') { b.t = (b.t || 0) + dt; if (b.t > 150) { b.t = 0; const c = tileCenter(b.i, b.j); if (this.creatures.drops.filter(d => d.d.from === b.id).length < 2) this.creatures.addDrop({ item: 'honey', x: c.x + 1, z: c.z + 1, from: b.id }); } }
    setMusic({ night: 0, party: false });
    setAmbience({ rain: this.region === 'crystal' ? 0 : this.sky.wx.rain, nightK: this.night });
    this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 20; this.save(); }
    ui.update(dt);
  }
}
