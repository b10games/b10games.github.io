// BEAN DUNGEONS: start-up, the screens (lobby, shop, dungeon run), parties, settings and the frame loop.
import { createRenderer, pixelRatio, GFX, TOUCH } from './engine.js';
import { setBeanDetail } from './bean.js';
import { Stage, CAM } from './world.js';
import { Input, ACTIONS, DEFAULT_KEYS, bindKey, keyName, keyOf } from './input.js';
import { Audio } from './audio.js';
import { UI, $, esc } from './ui.js';
import { Save } from './save.js';
import { Net, cleanCode } from './net.js';
import { Lobby } from './lobby.js';
import { Shop } from './shop.js';
import { Inventory } from './inventory.js';
import { Game } from './game.js';
import { Tutorial } from './tutorial.js';
import { DIFF, runWaves, ARENA_MODES } from './sim.js';
const cleanMode = m => ARENA_MODES.includes(m) ? m : 'normal';
import { MAPS } from './maps.js';
import { WEAPONS, applyWeaponLvl } from './weapons.js';
import { newMods, cleanMods } from './player.js';
import { applyArmor, packArmor, packPiece, applyBoons, prismTick, SLOTS, RARITY, itemName } from './armor.js';
import { cleanCos } from './cosmetics.js';
import { Wardrobe } from './wardrobe.js';
import { Emotes } from './emotes.js';
import { StatsPage } from './stats.js';
import { Story, finalOpen } from './story.js';

class App {
  constructor() {
    this.save = new Save(); const S = this.save.settings;
    this.q = GFX[S.q] ? S.q : 'high'; setBeanDetail(GFX[this.q].beanDetail);
    this.canvas = $('c'); this.renderer = createRenderer(this.canvas, this.q);
    this.stage = new Stage(this.renderer, this.q);
    this.stage.dist = S.zoom || CAM.dist;
    this.input = new Input(this.canvas, S.keys); this.audio = new Audio(); this.ui = new UI(this);
    this.audio.vol.sfx = S.sfx; this.audio.vol.music = S.music;
    this.me = { id: Math.random().toString(36).slice(2, 10), key: this.save.pkey(), name: this.save.d.name, color: this.save.d.color, wid: this.save.d.wid, ready: false, arm: packArmor(this.save.equipped()), wl: this.save.wlvl(this.save.d.wid), cos: cleanCos(this.save.d.cos), lv: this.save.level, tr: [], bn: this.save.d.boons.map(b => b.slice()), wr: this.save.wRunes(this.save.d.wid) };
    this.me.tr = this.trophyPack();
    this.net = new Net(this.me);
    this.sel = { map: MAPS[this.save.d.map] ? this.save.d.map : 'crystal', mode: cleanMode(this.save.d.mode), diff: DIFF[this.save.d.diff] ? this.save.d.diff : 'medium' };
    if (this.sel.mode === 'final') { if (finalOpen(this.save)) this.sel.map = 'void'; else this.sel.mode = 'normal'; }
    this.sel.waves = runWaves(this.sel.diff, this.save.d.waves);
    this.settings = S; this.game = null; this.lastCfg = null;
    this.lobby = new Lobby(this); this.shop = new Shop(this); this.inv = new Inventory(this); this.tut = new Tutorial(this);
    this.ward = new Wardrobe(this); this.emotes = new Emotes(this); this.stats = new StatsPage(this); this.story = new Story(this);
    this.bindNet(); this.bindSettings();
    addEventListener('resize', () => this.resize()); this.resize();
    document.body.classList.toggle('touch', TOUCH);
    // sound can only start after the first tap or key
    const wake = () => { this.audio.init(); this.audio.setVol('sfx', S.sfx); this.audio.setVol('music', S.music); this.audio.setMenu(!this.game); };
    addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
    this.lobby.show();
    $('boot').classList.add('done'); setTimeout(() => $('boot').remove(), 600);
    // runes only go in weapons now: say once that the runes from your armor are back in your rune bag
    const back = this.save.d.rnBack | 0;
    if (back > 0) { this.save.d.rnBack = 0; this.save.write(); setTimeout(() => this.ui.toast(`◆ Runes only go in weapons now: the ${back} rune${back > 1 ? 's' : ''} from your armor ${back > 1 ? 'are' : 'is'} back in your rune bag`, 7000), 1200); }
    this.last = performance.now(); requestAnimationFrame(t => this.frame(t));
    // invite links: ?join=BEAN42
    const code = cleanCode(new URLSearchParams(location.search).get('join'));
    if (code) { history.replaceState(null, '', location.pathname); const tryJoin = (n) => { if (typeof window.Peer === 'function') this.joinParty(code); else if (n > 0) setTimeout(() => tryJoin(n - 1), 400); }; tryJoin(20); }
    // use your B10GAMES account name if you are logged in and still have the random one
    setTimeout(() => { const u = window.B10Account && window.B10Account.user; if (u && u.name && /^Bean\d+$/.test(this.me.name)) { this.me.name = u.name.slice(0, 14); this.save.set('name', this.me.name); this.net.updateProfile(); if (!this.game) this.lobby.refresh(); } }, 1500);
    // a solo run is also saved when the page goes away (closed, reloaded, another app on top): CONTINUE RUN picks it up
    const keep = () => { const g = this.game; if (g && !g.ended && g.canSave) g.checkpoint(); };
    addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keep(); });
    window.__app = this;
  }
  resize() { this.stage.post.refit(); this.renderer.setSize(innerWidth, innerHeight, false); this.stage.cam.aspect = innerWidth / innerHeight; this.stage.cam.updateProjectionMatrix(); }
  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    if (window.__noLoop) { this.last = now; return; }   // tests drive tick() by hand
    const rdt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)); this.last = now;
    prismTick(rdt); this.tick(rdt);
    this.stage.post.adapt(now);
  }
  tick(rdt, draw = true) {
    // a story film: it has a stage of its own and covers everything (a finished run behind it keeps going quietly)
    if (this.story.on) {
      try { if (this.game) this.game.update(rdt); } catch (e) { console.error(e); }
      this.story.update(rdt);
      if (this.story.on) { if (draw) { try { this.story.render(); } catch (e) { console.error(e); } } return; }
    }
    try {
      if (this.game) this.game.update(rdt);
      else if (this.shop.on) this.shop.update(rdt);
      else if (this.inv.on) this.inv.update(rdt);
      else this.lobby.update(rdt);
    } catch (e) { console.error(e); }
    try { this.tut.update(rdt); } catch (e) { console.error(e); }      // the tutorial's tour and tips
    try { this.emotes.update(rdt); } catch (e) { console.error(e); }   // emote bubbles over the beans
    // the inventory's live ability video is drawn into a corner first, then the main frame covers that corner
    if (draw) { if (this.inv.on) { try { this.inv.drawPreview(); } catch (e) { console.error(e); } } this.stage.render(); }
  }
  // ---------- choosing the dungeon ----------
  setSel(o) {
    if (this.net.code && !this.net.leader) return;
    const S = this.sel, std = DIFF[S.diff] ? DIFF[S.diff].waves : 30;
    // the Final Battle is always in the Void, and only once the story has got there; another dungeon means Dungeon mode again
    if (o.mode === 'final') { if (!finalOpen(this.save)) return; o = { ...o, map: 'void' }; }
    else if (o.map && o.map !== 'void' && S.mode === 'final' && !o.mode) o = { ...o, mode: 'normal' };
    // a wave count nobody changed follows the difficulty's standard (20 / 30 / 40); a picked one stays
    if (o.diff && DIFF[o.diff] && o.waves === undefined && S.waves === std) o = { ...o, waves: DIFF[o.diff].waves };
    if (o.waves !== undefined) o = { ...o, waves: runWaves(o.diff || S.diff, o.waves) };
    Object.assign(S, o); this.save.set('map', S.map); this.save.set('mode', S.mode); this.save.set('diff', S.diff); this.save.set('waves', S.waves);
    this.lobby.renderSummary(); if (this.net.code) this.net.send({ t: 'sel', sel: this.sel });
  }
  // ---------- runs ----------
  // who comes along: everybody in the party (or just you), with their bean, weapon and armor
  partyList() { const n = this.net, mine = { id: this.me.id, key: this.me.key, name: this.me.name, color: this.me.color, wid: this.me.wid, arm: this.me.arm || 0, wl: this.me.wl | 0, cos: this.me.cos, bn: this.me.bn || [], wr: this.me.wr || [] }; return n.code ? n.list().map(p => p.id === this.me.id ? mine : { id: p.id, key: p.key || '', name: p.name, color: p.color, wid: p.wid, arm: p.arm || 0, wl: p.wl | 0, cos: p.cos || null, bn: p.bn || [], wr: p.wr || [] }) : [mine]; }
  // your armor, weapon, weapon level or weapon runes changed (shop, inventory): your bean in the lobby and your party see it
  gearChanged() { this.me.arm = packArmor(this.save.equipped()); this.me.wl = this.save.wlvl(this.me.wid); this.me.wr = this.save.wRunes(this.me.wid); this.me.tr = this.trophyPack(); this.me.bn = this.save.d.boons.map(b => b.slice()); this.net.updateProfile(); }
  // your trophy shelf, as the party sees it
  trophyPack() { return this.save.trophies().map(it => [SLOTS.indexOf(it.slot), ...packPiece(it)]); }
  // what you wear from the wardrobe changed (or you hid your armor): your bean in the lobby and your party see it
  cosChanged() { this.me.cos = cleanCos(this.save.d.cos); this.net.updateProfile(); if (!this.game && !this.shop.on && !this.inv.on) this.lobby.refresh(); }
  // your fight numbers at the start of a run: armor (and the runes on your weapon) and weapon level
  myMods() { return applyBoons(applyWeaponLvl(applyArmor(newMods(), this.save.equipped(), this.save.wRunes(this.me.wid)), this.save.wlvl(this.me.wid)), this.save.d.boons); }
  pressPlay() {
    this.audio.init(); const n = this.net;
    if (n.code && !n.leader && n.live) { if (this.canRejoin()) this.rejoinRun(); else this.watchRun(); return; }     // your party is in a dungeon: go back in if you left it, else watch them
    if (n.code && !n.leader) { this.me.ready = !this.me.ready; n.updateProfile(); this.lobby.refresh(); this.audio.ui(this.me.ready ? 'ready' : 'click'); return; }
    // the story's prologue plays before your first solo run (it can be skipped, and watched again in the Story book)
    if (!n.code && !window.__noIntro && !this.save.d.story.seen.includes('prologue') && this.story.play('prologue', { onEnd: () => { if (!this.game && !this.net.code) this.pressPlay(); else this.lobby.refresh(); } })) return;
    const party = this.partyList();
    const cfg = { ...this.sel, seed: (Math.random() * 1e9) | 0, party };
    if (n.code) n.send({ t: 'start', cfg });
    this.audio.ui('click'); this.startRun(cfg);
  }
  // leave the lobby, the shop and every panel for a dungeon
  leaveMenus() {
    if (this.story.on) this.story.finish(true, true);       // a run starts: a film you were watching stops
    if (this.game) this.endGame();
    this.watchReq = 0; clearTimeout(this.watchTimer);
    if (this.shop.on) { this.shop.on = false; this.shop.grp.visible = false; $('shop').classList.add('hidden'); this.shop.clearPeas(); }
    if (this.inv.on) this.inv.close(true);
    if (this.ward.on) this.ward.close(true);
    this.emotes.closeWheel();
    for (const id of ['mapPanel', 'partyPanel', 'settings', 'statsPanel', 'storyPanel']) $(id).classList.add('hidden');
    this.lobby.hide(); this.stage.cam.clearViewOffset(); this.stage.cineCam = null;
  }
  startRun(cfg) {
    this.leaveMenus(); this.rejoinReq = 0; clearTimeout(this.rejoinTimer);
    if (!this.net.code) this.dropCont();     // a new solo run: the one you left (CONTINUE RUN) is replaced
    this.lastCfg = cfg; this.net.inRun = !!this.net.code; this.me.ready = false;
    const n = this.net, host = !n.code || n.leader;
    this.game = new Game(this, { map: cfg.map, mode: cfg.mode, diff: cfg.diff, waves: runWaves(cfg.diff, cfg.waves), diffName: DIFF[cfg.diff] ? DIFF[cfg.diff].name : '', seed: cfg.seed, host,
      me: { id: this.me.id, name: this.me.name, color: this.me.color, wid: this.me.wid, arm: this.me.arm, wl: this.me.wl | 0, cos: this.me.cos, wr: this.me.wr || [], mods: this.myMods() },
      party: cfg.party.some(p => p.id === this.me.id) ? cfg.party : [...cfg.party, { id: this.me.id, name: this.me.name, color: this.me.color, wid: this.me.wid, arm: this.me.arm, wl: this.me.wl | 0, cos: this.me.cos, wr: this.me.wr || [] }] });
    if (n.leader) n.runStart(this.game.cfg.party.map(p => p.id));     // who plays (the others can watch)
    // the pieces you offered in the smith's forge: their boost is in this run's numbers, and they are used up now
    const used = this.save.takeBoons(); if (used.length) { this.me.bn = []; n.updateProfile(); this.game.boons = used; }
    this.save.stat('runs');
    this.audio.setMenu(false);
  }
  endGame() {
    if (!this.game) return; const g = this.game, n = this.net;
    if (g.spec) { if (n.code && !n.leader) n.send({ t: 'unwatch' }); }      // you were only watching: nothing to save
    else {
      if (!g.ended) g.bank(false);      // leaving a run early: the XP for what you did so far
      if (g.cfg.mode === 'infinity' && !g.ended && g.wave > 0) this.save.setBest(g.cfg.map, g.wave);   // leaving an Infinity run still counts
      if (g.cfg.mode === 'rush' && !g.ended && g.wave > 1) this.save.setRush(g.cfg.map, g.wave - 1);     // and so do the bosses you beat in a Boss Rush
      this.save.stat('kills', g.local.stats.kills);
      // a solo run you leave is saved: CONTINUE RUN in the lobby takes you back to the start of the wave you were in
      if (!g.ended && g.canSave) { const R = g.runRecord(false); if (R) this.save.setCont(R); }
    }
    this.save.write(); g.dispose(); this.game = null; this.ui.endRun(); this.input.reset();
    if (!g.spec) { n.inRun = false; if (n.leader) n.runOver(); }
  }
  // ---------- watching your party's run from the lobby ----------
  watchRun() {
    const n = this.net; if (!n.code || n.leader || !n.live || this.game || this.watchReq) return;
    this.audio.ui('click'); n.send({ t: 'watch' }); this.watchReq = 1; this.lobby.renderPlay();
    clearTimeout(this.watchTimer);
    this.watchTimer = setTimeout(() => { if (!this.watchReq) return; this.watchReq = 0; this.lobby.note('Could not reach the dungeon. Try again!'); }, 9000);
  }
  // the leader sent what the run looks like right now: build the same dungeon, without a bean of your own
  startWatch(m) {
    const n = this.net, c = m.cfg;
    if (!this.watchReq || this.game || !n.live) { n.send({ t: 'unwatch' }); return; }     // you didn't ask (or not any more)
    if (!c || !MAPS[c.map] || !Array.isArray(c.party) || !c.party.length) { this.watchReq = 0; this.lobby.renderPlay(); return; }
    this.leaveMenus();
    const party = c.party.filter(p => p && p.id !== this.me.id).slice(0, 4).map(p => ({ id: String(p.id), name: String(p.name || 'Bean').slice(0, 16), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#5cc94a', wid: WEAPONS[p.wid] ? p.wid : 'basic', arm: p.arm || 0, wl: p.wl | 0, cos: cleanCos(p.cos) }));
    this.game = new Game(this, { map: c.map, mode: cleanMode(c.mode), diff: DIFF[c.diff] ? c.diff : 'medium', waves: c.waves | 0, diffName: DIFF[c.diff] ? DIFF[c.diff].name : '', seed: c.seed | 0, host: false, spec: true,
      me: { id: this.me.id, name: this.me.name, color: this.me.color, wid: this.me.wid, arm: 0, wl: 0, mods: newMods() }, party });
    this.game.lateJoin(m.st || {});
    this.audio.setMenu(false); this.audio.ui('ready');
  }
  // leader: a friend in the lobby wants to watch the run
  serveWatch(id) {
    const n = this.net, g = this.game;
    if (!g || g.spec || g.ended || !n.live || g.remotes.has(id)) { n.sendTo(id, { t: 'nowatch' }); return; }
    n.watch(id, true);
    n.sendTo(id, { t: 'runinfo', ...g.watchInfo() });     // first, so it arrives before the next snapshot
    const p = n.members.get(id); g.emit('spec', { pid: id, name: p ? p.name : 'A friend' });
  }
  // ---------- CONTINUE RUN: the solo run you left (only when you are not in a party) ----------
  contRun() {
    const R = this.save.cont(), c = R && R.cfg;
    if (!R || !c || !MAPS[c.map] || !DIFF[c.diff] || cleanMode(c.mode) !== c.mode) return null;
    return R;
  }
  // PLAY with a saved solo run: it is given up. What the page did not count yet (it went away mid-run) is counted now
  dropCont() {
    const R = this.save.cont(); if (!R) return;
    if (R.ub) this.save.bankRun(R.ub, true);
    const c = R.cfg || {}, at = Math.max(0, R.at | 0);
    if (R.ub && MAPS[c.map] && c.mode === 'infinity' && at > 0) this.save.setBest(c.map, at);
    if (R.ub && MAPS[c.map] && c.mode === 'rush' && at > 1) this.save.setRush(c.map, at - 1);
    this.save.clearCont();
  }
  continueRun() {
    const R = this.contRun(); if (this.net.code || this.game || !R) { this.lobby.renderPlay(); return; }
    this.audio.init(); this.audio.ui('click');
    // the page went away in the middle of the run: what you did then is counted now (XP, stats)
    if (R.ub) { const r = this.save.bankRun(R.ub, true); R.ub = null; this.save.setCont(R); if (r && r.ups.length) this.ui.toast(`Level up! You are level ${r.to.lvl} (+${r.coins} coins)`); }
    this.leaveMenus(); this.rejoinReq = 0; this.me.ready = false;
    const c = R.cfg, wid = WEAPONS[R.wid] && this.save.owns(R.wid) ? R.wid : this.me.wid, wl = Math.min(20, Math.max(0, R.wl | 0));
    const me = { id: this.me.id, name: this.me.name, color: this.me.color, wid, arm: this.me.arm, wl, cos: this.me.cos, wr: [] };
    this.lastCfg = { map: c.map, mode: c.mode, diff: c.diff, waves: c.waves };     // "Play again" after it starts a new run like it
    this.game = new Game(this, { map: c.map, mode: c.mode, diff: c.diff, waves: c.waves | 0 || runWaves(c.diff), diffName: DIFF[c.diff].name, seed: c.seed | 0, host: true, cont: true,
      me: { ...me, mods: cleanMods(R.mods) }, party: [me] });
    this.game.resumeRun(R);
    this.audio.setMenu(false);
  }
  // ---------- going back into your party's run after you left it ----------
  canRejoin() { const n = this.net, m = n.code && !n.leader && n.live && n.members.get(this.me.id); return !!(m && m.rj); }
  rejoinRun() {
    const n = this.net; if (!this.canRejoin() || this.rejoinReq || this.game) return;
    this.audio.ui('click'); n.send({ t: 'rejoin' }); this.rejoinReq = 1; this.lobby.renderPlay();
    clearTimeout(this.rejoinTimer);
    this.rejoinTimer = setTimeout(() => { if (!this.rejoinReq) return; this.rejoinReq = 0; this.lobby.note('Could not get back in. Try again!'); this.lobby.renderPlay(); }, 40000);
  }
  // the leader let you back in: the same run, with the upgrades, HP and weapon you left with
  startRejoin(m) {
    const n = this.net, c = m.cfg, R = m.rec && typeof m.rec === 'object' ? m.rec : {};
    if (!this.rejoinReq || !n.live || this.game) { n.send({ t: 'unrejoin' }); return; }
    this.rejoinReq = 0; clearTimeout(this.rejoinTimer);
    if (!c || !MAPS[c.map] || !Array.isArray(c.party)) { this.lobby.renderPlay(); return; }
    this.leaveMenus();
    const wid = WEAPONS[R.wid] ? R.wid : WEAPONS[this.me.wid] ? this.me.wid : 'basic', wl = Math.min(20, Math.max(0, R.wl | 0));
    const party = c.party.filter(p => p && p.id !== this.me.id).slice(0, 4).map(p => ({ id: String(p.id), key: String(p.key || ''), name: String(p.name || 'Bean').slice(0, 16), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#5cc94a', wid: WEAPONS[p.wid] ? p.wid : 'basic', arm: p.arm || 0, wl: p.wl | 0, cos: cleanCos(p.cos) }));
    const mods = cleanMods(R.mods);     // only the numbers (and the list of picks) a run knows
    const mine = { id: this.me.id, key: this.me.key, name: this.me.name, color: this.me.color, wid, arm: this.me.arm || 0, wl, cos: this.me.cos, wr: [] };
    n.inRun = true; this.me.ready = false;
    this.game = new Game(this, { map: c.map, mode: cleanMode(c.mode), diff: DIFF[c.diff] ? c.diff : 'medium', waves: c.waves | 0, diffName: DIFF[c.diff] ? DIFF[c.diff].name : '', seed: c.seed | 0, host: false, late: true,
      me: { ...mine, mods }, party: [...party, mine] });
    this.game.lateJoin(m.st || {}); this.game.rejoin(R);
    this.audio.setMenu(false); this.audio.ui('ready');
  }
  // leader: a friend who left the run wants back in
  serveRejoin(id) {
    const n = this.net, g = this.game, p = n.members.get(id), why = !g || g.spec || g.ended || !n.live ? 'over' : !p || !p.key || !g.gone.has(p.key) ? 'new' : g.remotes.has(id) ? 'in' : '';
    if (why) { n.sendTo(id, { t: 'norejoin', why }); return; }
    g.queueRejoin(id, p);
  }
  toLobby() { this.endGame(); this.me.lv = this.save.level; if (this.shop.on) this.shop.close(); if (this.inv.on) this.inv.close(true); this.lobby.show(); this.lobby.renderCoins(); if (this.net.code) this.net.updateProfile(); }
  playAgain() { if (!this.lastCfg) return this.toLobby(); const n = this.net; if (n.code && !n.leader) return this.toLobby(); const cfg = { ...this.lastCfg, seed: (Math.random() * 1e9) | 0, party: this.partyList() }; if (n.code) n.send({ t: 'start', cfg }); this.startRun(cfg); }
  leaveRun() { const n = this.net; if (n.code && this.game && !this.game.spec) { if (n.leader) n.send({ t: 'runend' }); else n.send({ t: 'quit' }); } this.toLobby(); }
  // the shop (from the inventory's "See E live" its back button goes back to the inventory)
  openShop(wid, slot) { if (this.ward.on) this.ward.close(true); const fromInv = this.inv.on; if (fromInv) this.inv.close(true); this.lobby.hide(); this.shop.backTo = fromInv ? 'inv' : null; this.shop.open(wid, slot); }
  openInventory(tab, wid) { if (this.ward.on) this.ward.close(true); this.lobby.hide(); this.inv.open(tab, wid); }
  // ---------- parties ----------
  async createParty() {
    this.audio.init(); $('pErr').textContent = ''; $('pCreate').disabled = true; $('pCreate').textContent = 'Making party…';
    try { await this.net.create(); this.audio.ui('ready'); this.net.send({ t: 'sel', sel: this.sel }); } catch (e) { $('pErr').textContent = e.message; }
    $('pCreate').disabled = false; $('pCreate').textContent = 'Create party'; this.lobby.refresh();
  }
  async joinParty(code) {
    this.audio.init(); $('pErr').textContent = ''; $('pJoin').disabled = true; $('pJoin').textContent = 'Joining…';
    if (!this.game) { this.lobby.openParty(); }
    try { await this.net.join(code); this.audio.ui('ready'); this.ui.toast('You joined party ' + this.net.code + '!'); } catch (e) { $('pErr').textContent = e.message; this.lobby.openParty(); }
    $('pJoin').disabled = false; $('pJoin').textContent = 'Join'; if (!this.game) this.lobby.refresh();
  }
  bindNet() {
    const n = this.net;
    n.on('roster', () => { if (this.rejoinReq && !n.live) { this.rejoinReq = 0; clearTimeout(this.rejoinTimer); } if (!this.game && !this.shop.on && !this.inv.on) this.lobby.refresh(); else this.lobby.renderParty(); });
    n.on('joined', p => { this.ui.toast(p.name + ' joined the party!'); this.audio.ui('ready'); if (n.leader) n.sendTo(p.id, { t: 'sel', sel: this.sel }); });
    n.on('left', p => { this.audio.ui('back'); if (this.game) this.game.removeRemote(p.id); else this.ui.toast(p.name + ' left the party'); });
    n.on('ended', why => { if (this.game) this.toLobby(); this.ui.toast(why); this.me.ready = false; this.lobby.refresh(); this.lobby.note(why); });
    n.on('msg', (m, from) => {
      if (m.t === 'start' && !n.leader) { if (m.cfg && m.cfg.party) this.startRun({ ...m.cfg, mode: cleanMode(m.cfg.mode) }); return; }
      if (m.t === 'sel' && !n.leader) { if (m.sel && MAPS[m.sel.map]) { Object.assign(this.sel, m.sel); this.sel.mode = cleanMode(this.sel.mode); this.lobby.renderSummary(); if (!$('mapPanel').classList.contains('hidden')) this.lobby.renderMap(); } return; }
      if (m.t === 'runend' && !n.leader) { if (this.game) { this.toLobby(); this.lobby.note('The leader ended the run.'); } return; }
      if (m.t === 'quit' && n.leader) { n.runLeft(from); if (this.game) this.game.removeRemote(from); return; }
      if (m.t === 'watch' && n.leader) { this.serveWatch(from); return; }
      if (m.t === 'rejoin' && n.leader) { this.serveRejoin(from); return; }
      if (m.t === 'unrejoin' && n.leader) { const g = this.game; if (g) { g.dropRejoin(from); if (g.remotes.has(from) && !g.spec) { n.runLeft(from); g.removeRemote(from); } } return; }     // they did not come in after all: their bean leaves again (and can come back later)
      if (m.t === 'rejoinok' && !n.leader) { this.startRejoin(m); return; }
      if (m.t === 'norejoin' && !n.leader) { if (this.rejoinReq) { this.rejoinReq = 0; clearTimeout(this.rejoinTimer); this.lobby.note(m.why === 'busy' ? 'Your party is busy right now (upgrades, the shop or a film). Try again in a moment!' : m.why === 'new' ? 'You were not in this run: you can watch it.' : m.why === 'over' ? 'The run just ended. Your party is coming back to the lobby!' : 'Could not get back in. Try again!'); this.lobby.renderPlay(); } return; }
      if (m.t === 'unwatch' && n.leader) { n.watch(from, false); return; }
      if (m.t === 'runinfo' && !n.leader) { this.startWatch(m); return; }
      if (m.t === 'emo') { this.emotes.onNet(from, m.e); return; }
      if (m.t === 'gift' || m.t === 'giftok' || m.t === 'giftno') { this.onGift(m, from); return; }
      if (m.t === 'nowatch' && !n.leader) { if (this.watchReq) { this.watchReq = 0; clearTimeout(this.watchTimer); this.lobby.note('The run just ended. Your party is coming back to the lobby!'); } return; }
      if (this.game) this.game.onNet(m, from);
    });
  }
  // ---------- gifts: a piece of armor for a friend in the party (the leader passes it on) ----------
  sendDirect(to, m) { const n = this.net; if (!n.code) return false; m.to = to; if (n.leader) { if (!n.conns.has(to)) return false; n.sendTo(to, { ...m, from: this.me.id }); } else n.send(m); return true; }
  giveTo(to, id) {
    const n = this.net, p = n.code && n.members.get(to); if (!p || to === this.me.id) return false;
    const c = n.leader ? n.conns.get(to) : n.conn; if (!c || !c.open) return false;     // no way to reach them: the piece stays in your bag
    const rec = this.save.giveOut(id); if (!rec) return false;
    const g = Math.random().toString(36).slice(2, 10); if (!this.gifts) this.gifts = new Map();
    this.gifts.set(g, { rec, to, name: p.name, T: setTimeout(() => this.giftBack(g, 'late'), 30000) });   // no answer in 30 seconds: it comes back
    this.sendDirect(to, { t: 'gift', g, rec, name: this.me.name });
    return true;
  }
  giftBack(g, why) {
    const G = this.gifts && this.gifts.get(g); if (!G) return; this.gifts.delete(g); clearTimeout(G.T);
    this.save.receive(G.rec, true);
    if (why !== 'gone') this.ui.toast(why === 'full' ? `${G.name}'s bag is full. Your gift came back to you.` : `${G.name} did not get your gift. It came back to you.`);
    this.giftRedraw();
  }
  giftRedraw() { if (this.inv.on) this.inv.render(); else this.lobby.renderCoins(); }
  onGift(m, from) {
    const n = this.net;
    if (m.to && m.to !== this.me.id) { if (n.leader && n.conns.has(m.to)) n.sendTo(m.to, { ...m, from }); return; }   // not for me: the leader passes it on
    if (typeof m.g !== 'string' || m.g.length > 12) return;
    if (m.t === 'gift') {
      const who = (n.members.get(from) || {}).name || String(m.name || 'A friend').slice(0, 16), x = this.save.receive(m.rec);
      this.sendDirect(from, { t: x ? 'giftok' : 'giftno', g: m.g, why: x ? '' : 'full' });
      if (!x) { this.ui.toast(`${who} tried to give you armor, but your bag is full!`); this.audio.ui('deny'); return; }
      this.ui.toast(`🎁 ${who} gave you ${RARITY[x.rar].name} ${itemName(x)}!`); this.audio.ui('chime'); this.giftRedraw();
      return;
    }
    const G = this.gifts && this.gifts.get(m.g); if (!G || G.to !== from) return;
    if (m.t === 'giftok') { this.gifts.delete(m.g); clearTimeout(G.T); this.ui.toast(`🎁 ${G.name} got your gift!`); }
    else this.giftBack(m.g, m.why === 'full' ? 'full' : 'no');
  }
  // ---------- settings ----------
  openSettings() {
    $('settings').classList.remove('hidden'); this.renderSettings(); this.audio.ui('click');
    $('setTutSub').textContent = this.game && !this.game.spec ? 'The control tips start again right now, the tour in the lobby' : 'See the step-by-step tour and the controls again';
  }
  renderSettings() {
    const S = this.settings;
    for (const b of $('setQ').children) b.classList.toggle('on', b.dataset.q === this.q);
    $('setSfx').value = S.sfx; $('setMusic').value = S.music; $('setZoom').value = S.zoom;
    for (const k of ['shake', 'hitstop', 'nums']) $('set_' + k).classList.toggle('on', S[k] !== false);
    for (const b of $('setTsize').children) b.classList.toggle('on', +b.dataset.k === (+S.tsize || 1));
    $('fps').textContent = this.stage.post.fps ? Math.round(this.stage.post.fps) + ' fps' : '';
  }
  bindSettings() {
    const S = this.settings;
    $('settings').querySelector('.x').addEventListener('click', () => { $('settings').classList.add('hidden'); this.audio.ui('back'); });
    for (const b of $('setQ').children) b.addEventListener('click', () => { this.setQuality(b.dataset.q); this.renderSettings(); });
    $('setSfx').addEventListener('input', e => { S.sfx = +e.target.value; this.audio.setVol('sfx', S.sfx); this.save.setting('sfx', S.sfx); });
    $('setMusic').addEventListener('input', e => { S.music = +e.target.value; this.audio.setVol('music', S.music); this.save.setting('music', S.music); });
    $('setZoom').addEventListener('input', e => { S.zoom = +e.target.value; this.stage.dist = S.zoom; this.save.setting('zoom', S.zoom); });
    for (const k of ['shake', 'hitstop', 'nums']) $('set_' + k).addEventListener('click', () => { S[k] = S[k] === false; this.save.setting(k, S[k]); this.applyToggles(); this.renderSettings(); this.audio.ui('click'); });
    for (const b of $('setTsize').children) b.addEventListener('click', () => { S.tsize = +b.dataset.k; this.save.setting('tsize', S.tsize); this.applyToggles(); this.renderSettings(); this.audio.ui('click'); });
    $('settings').querySelector('.x').addEventListener('click', () => { this.keyListen = null; $('keyNote').textContent = ''; });
    this.applyToggles(); this.bindKeys();
  }
  applyToggles() { const S = this.settings; document.body.classList.toggle('nonums', S.nums === false); this.stage.shakeOff = S.shake === false; document.body.style.setProperty('--tk', [0.85, 1, 1.18].includes(+S.tsize) ? S.tsize : 1); }
  // ---------- keys ----------
  // the key list in Settings: click a key, press the new one (Backspace clears it, Esc cancels)
  bindKeys() {
    $('keyMap').addEventListener('click', e => {
      const b = e.target.closest('.kb'); if (!b) return;
      const L = this.keyListen; this.keyListen = L && L.a === b.dataset.a && L.i === +b.dataset.i ? null : { a: b.dataset.a, i: +b.dataset.i };
      $('keyNote').textContent = this.keyListen ? 'Press a key…' : ''; this.renderKeys(); this.audio.ui('click');
    });
    $('keyReset').addEventListener('click', () => { this.keyListen = null; this.setKeys(JSON.parse(JSON.stringify(DEFAULT_KEYS))); $('keyNote').textContent = 'Keys are back to normal.'; this.audio.ui('ready'); });
    // while a key button waits, the next key press goes to it (and nowhere else)
    addEventListener('keydown', e => {
      const L = this.keyListen; if (!L || $('settings').classList.contains('hidden')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      const k = JSON.parse(JSON.stringify(this.input.keys)); let note = '';
      if (e.code === 'Escape') note = '';
      else if (e.code === 'Backspace' || e.code === 'Delete') { k[L.a][L.i] = ''; if (!k[L.a][0] && k[L.a][1]) k[L.a] = [k[L.a][1], '']; note = 'Key cleared.'; }
      else { const from = bindKey(k, L.a, L.i, e.code); if (from === undefined || from === null && !k[L.a].includes(e.code)) note = 'That key can\'t be used.'; else note = from ? `${keyName(e.code)} moved here from ${ACTIONS.find(x => x[0] === from)[1]}.` : `${keyName(e.code)} is set.`; }
      this.keyListen = null; this.setKeys(k); $('keyNote').textContent = note; this.audio.ui('click');
    }, true);
    // clicking anywhere else stops waiting
    addEventListener('pointerdown', e => { if (this.keyListen && !e.target.closest('.kb')) { this.keyListen = null; $('keyNote').textContent = ''; this.renderKeys(); } }, true);
    if (TOUCH) $('keyBox').removeAttribute('open');
    $('bSettings').querySelector('small').textContent = TOUCH ? 'Graphics, sound & buttons' : 'Graphics, sound & keys';
    this.applyKeys();
  }
  setKeys(k) { this.input.setKeys(k); this.save.setting('keys', this.input.keys); this.applyKeys(); }
  // every place that shows a key follows your key map: the list, the ability buttons, the lobby help
  applyKeys() {
    const K = this.input.keys;
    for (const s of ['E', 'R', 'T', 'V']) { const el = document.querySelector(`.abil[data-slot="${s}"] kbd`); if (el) el.textContent = keyOf(K, s); }
    const kb = a => `<kbd>${esc(keyOf(K, a))}</kbd>`, mv = ['up', 'left', 'down', 'right'].map(a => esc(keyOf(K, a)));
    const help = document.querySelector('.lhelp.pc');
    if (help) help.innerHTML = `<kbd>${mv.join(' ')}</kbd> move · <kbd>Mouse</kbd> aim · <kbd>Click</kbd> attack · <kbd>Click a pea</kbd> lock on · ${kb('jump')} jump · ${kb('dodge')} dodge<br>${kb('E')} ${kb('R')} ${kb('T')} abilities · ${kb('V')} ultimate · <kbd>Esc</kbd> menu`;
    this.renderKeys();
  }
  renderKeys() {
    const K = this.input.keys, L = this.keyListen;
    $('keyMap').innerHTML = ACTIONS.map(([a, name]) => `<div class="krow${K[a][0] || K[a][1] ? '' : ' miss'}"><span>${name}</span>` +
      [0, 1].map(i => { const on = L && L.a === a && L.i === i; return `<button class="kb${on ? ' listen' : K[a][i] ? '' : ' none'}" data-a="${a}" data-i="${i}">${on ? 'press…' : K[a][i] ? esc(keyName(K[a][i])) : '–'}</button>`; }).join('') + '</div>').join('');
  }
  setQuality(q) {
    if (!GFX[q] || q === this.q) return;
    this.q = q; this.save.setting('q', q); setBeanDetail(GFX[q].beanDetail);
    this.renderer.setPixelRatio(pixelRatio(q)); this.stage.setQuality(q); if (this.inv.pv) this.inv.pv.setQuality(q); this.story.setQuality(q); this.resize();
    this.ui.toast('Graphics: ' + GFX[q].name); this.audio.ui('click');
  }
}

new App();
