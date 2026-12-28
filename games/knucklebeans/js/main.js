// Puts everything together: loading, lobby, runs, party, settings and what is kept on this computer.
import * as THREE from 'three';
import { Engine } from './core/engine.js';
import { assets } from './core/assets.js';
import { Input } from './core/input.js';
import { Stage } from './core/stage.js';
import { save, beanLevel } from './core/save.js';
import { again, clamp, later } from './core/util.js';
import { UI } from './ui/ui.js';
import { World } from './world/world.js';
import { foesOf, mapOf, MAPS } from './maps/index.js';
import { Fx } from './fx/fx.js';
import { Run } from './game/run.js';
import { UPGRADES } from './game/upgrades.js';
import { loadFoe } from './game/foes.js';
import { loadBoss } from './game/boss.js';
import { beanBank, loadWeapon } from './game/beanmodel.js';
import { Together, Beat, cleanCode } from './net/together.js';

export const VERSION = '1';
const WEAPONS = ['greatblade', 'axes', 'hammer', 'scythe', 'chainball', 'mitts'], SILENT = { sfx() {}, music() {}, listener() {}, volume() {}, intensity() {}, start() {}, add() {}, update() {}, tunes() {} };
const Q = new URLSearchParams(location.search), wait = s => new Promise(r => setTimeout(r, s * 1000));

class App {
  constructor() {
    const d = save.load(); this.version = VERSION; this.data = d; if (Q.get('map')) d.map = Q.get('map'); this.settings = d.settings; if (this.settings.quality === null) this.settings.quality = guess(); this.stats = d.stats; this.taught = d.taught; this.known = new Set(d.known); this.owned = new Set(d.owned); this.look = d.look; this.looks = []; this.weapons = {}; this.weaponIds = []; this.upgrades = UPGRADES; this.audio = SILENT; this.run = null; this.crowds = {}; this.casts = new Map(); this.busy = false; if (!d.key) { d.key = Math.random().toString(36).slice(2, 14); save.write(); }
    this.act = this.#actions(); this.engine = new Engine(document.getElementById('c'), { quality: this.settings.quality }); this.stage = new Stage(); this.input = new Input(this.engine.canvas); this.input.sens = this.settings.mouse; this.input.invert = this.settings.invert; this.ui = new UI(this); this.team = new Together(this); this.ui.show('loading'); this.tick = this.tick.bind(this); this.last = performance.now(); this.slow = 0;
    this.input.onLock = on => { if (!on && this.run && !this.run.over && !this.ui.open && this.run.live && !this.unlocking) this.pause(true); this.unlocking = false; }; this.input.onStart = () => this.run && this.pause(!this.paused);
    addEventListener('keydown', e => { if (e.code === 'Escape' && this.run && !this.run.over && !this.ui.open) this.pause(true); if (e.code === 'Tab' && this.run && this.run.live) { e.preventDefault(); if (!e.repeat && !this.ui.open) this.ui.build.show(this.run.build()); } }); addEventListener('keyup', e => { if (e.code === 'Tab') this.ui.build.hide(); }); addEventListener('pagehide', () => { if (this.run) this.team.left(this.run); this.team.leave(); });
    this.beat = new Beat(() => { const n = performance.now(); let dt = Math.min(.25, (n - this.last) / 1000); this.last = n; for (; dt > 0 && this.run; dt -= .05) this.run.update(Math.min(.05, dt)); this.team.update(.033); });
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); if (document.hidden && this.run && !this.run.over) this.pause(true); this.beat.set(document.hidden && !!this.run?.sync); }); addEventListener('pointerdown', () => this.audio.start?.(), { capture: true }); addEventListener('keydown', () => this.audio.start?.(), { capture: true });
  }
  // ---------- loading ----------
  async load() {
    const ui = this.ui; let done = 0; const parts = 8, step = t => ui.load(++done / parts, t); ui.load(.03, 'Waking up the beans'); assets.load('things');
    try { const m = await again(i => import('./audio/audio.js' + later(i))); this.audio = m.audio || new m.Audio(); this.audio.volume?.(this.settings); } catch (e) { console.warn('no sound', e.message); }
    await assets.load('bean'); beanBank(); await assets.load('things'); step('Carving the land'); this.world = new World(this.engine); this.world.quality(this.settings.quality); const land = id => this.world.load(id, k => ui.load((1 + k * 3) / parts)); try { await land(this.mapId); } catch (e) { console.warn('map', e.message); this.data.map = mapOf().id; await land(this.mapId); } this.world.use(this.mapId); done = 4;
    this.fx = new Fx(this.engine.scene, { groundAt: (x, z) => this.world.groundY(x, z), camera: this.engine.camera }); this.fx.quality = this.settings.quality; step('Sharpening things'); await Promise.all(WEAPONS.map(id => this.#weapon(id))); this.weaponIds = WEAPONS.filter(id => this.weapons[id]); step('Teaching manners to enemies');
    await Promise.all((globalThis.KB_ONLY || foesOf(this.world.map).slice(0, 4)).map(loadFoe)); step('Setting the table'); try { const m = await again(i => import('./game/looks.js' + later(i))); this.cos = m; await m.load?.(); this.looks = m.LOOKS || []; Object.assign(this.look, m.full(this.look)); } catch (e) { this.cos = null; } try { const m = await again(i => import('./world/lobby.js' + later(i))); this.place = new m.LobbyPlace(this); await this.place.load(); } catch (e) { console.warn('no lobby', e.message); this.place = null; } step('Ready');
    this.rest = this.need(this.mapId); this.last = performance.now(); requestAnimationFrame(this.tick); this.toLobby(); this.ready = true; try { delete sessionStorage.kb_try; } catch (e) { /* (no storage) */ }
    if (Q.get('mode')) this.play(Q.get('mode'), { quick: Q.has('fast') }); else if (Q.get('join')) this.#comeIn(cleanCode(Q.get('join')));
  }
  async #weapon(id) { try { const m = (await again(i => import(`./game/weapons/${id}.js${later(i)}`))).default; await loadWeapon(id); this.weapons[id] = m; } catch (e) { if (!/Failed to fetch|404|Importing/.test(String(e.message))) console.error('weapon', id, e); } }
  // ---------- maps ----------
  /** the map that is chosen: my own, or the one of the leader of the party */
  get mapId() { return mapOf(this.team.map || this.data.map).id; }
  /** true: a run on this map can begin at once */
  has(id) { return this.world.has(id) && !!this.casts.get(id)?.done; }
  /** gets everything of a map: its land, its enemies, its bosses. It comes while the player looks at the lobby; asked again it is the same promise */
  need(id, progress) {
    let c = this.casts.get(id); if (!c) { const M = mapOf(id), only = globalThis.KB_ONLY; this.casts.set(id, c = {}); c.wait = (async () => { await this.audio.tunes?.(M.tunes); for (const [l, load] of [[foesOf(M), loadFoe], [M.bosses, loadBoss]]) for (const i of only || l) { const D = await load(i); if (D?.sounds) this.audio.add(D.sounds); } c.done = true; })(); } return Promise.all([this.world.load(id, progress), c.wait]);
  }
  /** play this map next; only the leader of a party can say so */
  setMap(id) { if (!this.team.leader) return; this.data.map = mapOf(id).id; save.write(); this.team.info(); this.follow(); }
  /** the lobby floats at the edge of the chosen map: as soon as that is loaded, everything behind the beans changes */
  async follow() {
    const id = this.mapId; this.ui.set({ map: id, mapLoad: !this.has(id) }); if (!this.has(id)) { try { await this.need(id); } catch (e) { console.warn('map', id, e.message); if (this.mapId === id) { this.ui.toast('This map could not be loaded. Check your internet connection.', { icon: 'ping', time: 5 }); if (this.team.leader && this.world.map.id !== id) this.setMap(this.world.map.id); } return; } this.team.party.update(); }
    if (this.mapId !== id) return; this.ui.set({ mapLoad: false }); if (this.world.map.id === id || this.run || this.busy || this.leaving || this.show) return; if (!await this.fade(1, .22) || this.mapId !== id || this.run || this.busy || this.show) return; this.#stand(id); this.fade(0, .45);
  }
  /** shows a map that is loaded, and forgets the enemies of the others */
  #stand(id) { if (this.world.map.id !== id) { this.world.use(id); const keep = new Set(foesOf(this.world.map)); for (const k in this.crowds) if (!keep.has(k)) { this.crowds[k].mesh?.removeFromParent(); this.crowds[k].dispose?.(); delete this.crowds[k]; } } this.place?.move(); }
  // ---------- the wheel that chooses a map ----------
  /** gets the film ready (js/world/wheel.js) */
  #wheel() { return this.wheelWait ||= again(i => import('./world/wheel.js' + later(i))).then(m => { const w = new m.WheelFilm(this); return w.load().then(() => this.wheel = w); }).catch(e => { this.wheelWait = null; throw e; }); }
  /** RANDOMIZE: only the leader can say so, and everybody in the lobby sees it */
  spin() { if (!this.team.leader || this.run || this.busy || this.show || this.leaving) return; const o = { map: MAPS[Math.random() * MAPS.length | 0].id, seed: Math.random() * 1e6 | 0 }; this.team.spin(o); this.film(o); }
  async film({ map, seed }) {
    if (this.run || this.busy || this.show || this.leaving || !this.ready) return; const S = this.show = { map }, all = this.members().filter(m => !m.busy), first = all.find(m => m.leader) || all[0], ui = this.ui, off = () => this.show !== S; this.need(map).catch(() => {});
    try { const [w] = await Promise.all([this.#wheel(), this.fade(1, .28)]); if (off()) return; this.place?.show(false); this.world.show(false); this.stage.clear(); ui.wheel.name = all.length > 1 ? first.name : ''; ui.show('wheel'); w.onWin = () => { ui.wheel.win(map); this.audio.music(null, { fade: .05 }); }; w.open({ map, seed, maps: MAPS, me: this.wear(first.look), friends: all.filter(m => m !== first).map(m => this.wear(m.look)) }); await new Promise(r => { S.done = w.onEnd = r; }); }
    catch (e) { console.error(e); if (!off()) ui.toast('The wheel picks ' + mapOf(map).name, { icon: 'gate', time: 4 }); }
    if (off()) return; this.#dark(); if (this.team.leader) { this.data.map = mapOf(map).id; save.write(); this.team.info(); } this.show = null; if (this.has(this.mapId)) this.#stand(this.mapId); this.toLobby(); this.engine.fade = 1; this.fade(0, .5);
  }
  /** takes the film away */
  #dark() { this.wheel?.close(); this.world.show(true); }
  // ---------- lobby ----------
  /** opened with the link of a party */
  async #comeIn(code) { history.replaceState(null, '', location.pathname); this.ui.note({ title: 'Joining the party', text: 'Looking for ' + code + ' ...', busy: true }); const r = await this.team.join(code); this.ui.note(null); if (r !== true) { this.audio.sfx('ui_error'); this.ui.toast(r, { icon: 'party', time: 6 }); } }
  get name() { return this.data.name || window.B10Account?.user?.name?.slice(0, 14) || 'Bean'; }
  /** what friends see of me */
  profile() { return { name: this.name, color: this.wear().body || '#ffb02e', look: this.look, level: beanLevel(this.data.xp).level, key: this.data.key, em: this.place?.em, has: this.has(this.mapId) ? this.mapId : '' }; }
  /** the beans in the lobby: { id, name, level, look, ready, leader, you } */
  members() { return this.team.members() || [{ ...this.me(), look: this.look, you: true, leader: true, color: this.wear().body || '#ffb02e' }]; }
  me() { const L = beanLevel(this.data.xp); return { id: 'me', name: this.name, color: this.wear().body || '#ffb02e', level: L.level, xp: L.xp, xpText: `${L.have} / ${L.need}`, glints: this.data.glints, canRename: true }; }
  toLobby() { this.stage.clear(); this.mouse(false); this.input.on = false; this.ui.set({ me: this.me(), map: this.mapId, won: this.stats.maps }); this.ui.show('lobby'); this.team.home(); this.team.show(); this.world.reset(); this.engine.fade = 0; this.audio.music('lobby'); this.place?.move(); this.place?.show(true); this.follow(); }
  // ---------- a run ----------
  async play(mode, o = {}) {
    if (this.busy || this.run) return; this.audio.sfx('ui_go'); return this.start({ mode, map: this.mapId, players: [{ id: 'me', name: this.name, look: this.wear(), raw: this.look, you: true, color: this.wear().body }], quick: o.quick });
  }
  /** o: what a Run needs and { map, wait(): seconds until everybody begins, full: the state of a run that is already going } */
  async start(o) {
    if (this.busy || this.run) return; if (this.show) { this.show = null; this.#dark(); this.toLobby(); } this.busy = true; this.input.lock(); const S = o.net, off = () => S && this.team.sync !== S, map = mapOf(o.map).id; this.need(map).catch(() => {});
    if (o.wait) for (let last = 0, s; (s = o.wait()) > .4;) { const n = Math.ceil(s - .4); if (n !== last && n <= 3) { last = n; this.ui.lobby.count(n); this.audio.sfx('count'); } await wait(.05); if (off()) break; } this.ui.lobby.count(null); if (off()) { this.busy = false; this.mouse(false); return; }
    if (!o.quick) { const s = this.place?.launch?.(); if (s) await wait(s); await this.fade(1, .35); } if (!this.has(map)) { this.ui.show('loading'); this.ui.load(.3, 'On the way to ' + mapOf(map).name); let ok = true; try { await this.need(map); } catch (e) { ok = false; } if (!ok) { this.busy = false; this.toLobby(); this.fade(0, .4); this.ui.toast('This map could not be loaded. Check your internet connection.', { icon: 'ping', time: 5 }); if (S) this.team.left(null); return; } this.engine.fade = 1; }
    if (off()) { this.busy = false; this.toLobby(); this.fade(0, .4); return; } this.#stand(map); this.place?.show(false); this.begin(o);
  }
  begin(o) { this.ui.show('run'); this.stage.clear(); const R = this.run = new Run(this, o); R.quickStart = o.quick; if (o.full) R.resume(o.full); else R.begin(); o.net?.attach(R); this.input.clear(); this.input.lock(); this.paused = false; this.busy = false; this.fade(0, .6); if (document.hidden) { this.pause(true); this.beat.set(!!R.sync); } }
  /** what a look (ids) means in colours and models */
  wear(look = this.look) { return this.cos?.wear?.(look) || {}; }
  /** true: the mouse turns the camera; false: the mouse is free for cards and menus */
  mouse(on) { if (on) { this.input.clear(); if (this.run && !this.run.over) this.input.lock(); } else { if (document.pointerLockElement) this.unlocking = true; this.input.unlock(); this.input.clear(); } }
  /** a form was played: it shows up in the codex */
  played(w, f) { const id = f === 'base' ? w : w + '_' + f; this.audio.sfx('ui_equip'); if (!this.known.has(id)) { this.known.add(id); this.data.known = [...this.known]; save.write(); } const s = this.stats.weapons[w] = this.stats.weapons[w] || { runs: 0, wins: 0, best: null }; if (f === 'base') s.runs++; else s.best = id; }
  pause(on) {
    const R = this.run; if (!R || R.over || on === !!this.paused || on && this.ui.open) return; this.paused = on; const solo = !R.net.active;
    if (on) { this.ui.pause.show({ solo }); this.mouse(false); if (solo) R.frozen = true; if (R.sync) R.rest(true); } else { this.ui.pause.hide(); if (solo) R.frozen = false; if (R.sync) R.rest(false); if (!R.choice && !R.late) this.mouse(true); }
  }
  /** the run has ended: count it, show the results */
  async runOver(R, win) {
    this.team.info(); const S = this.stats, me = R.me, d = this.data, from = beanLevel(d.xp), quick = R.mode.id === 'quick', glints = Math.round(R.kills * .12 + R.bossesDown * 25 + R.champions * 10 + R.level * 2 + (win ? quick ? 90 : 180 : 0)), xp = Math.round(R.time * .35 + R.bossesDown * 60 + R.level * 6 + (win ? 200 : 0));
    S.runs++; S.kills += me.count.kills; S.bosses += R.bossesDown; S.champions += R.champions; S.lifts += me.count.lifts; S.played += Math.round(R.played); S.bestCombo = Math.max(S.bestCombo, R.bestCombo); S.bestDamage = Math.max(S.bestDamage, Math.round(me.count.dmg)); const M = R.map, mine = S.maps[M.id] ||= { runs: 0, wins: 0, best: 0 }; mine.runs++; mine.best = Math.max(mine.best, R.bossesDown); if (win) { S.wins++; mine.wins++; if (M.id === 'climb') S.kings++; if (quick) S.quickWins++; else if (!S.fastest || R.time < S.fastest) S.fastest = Math.round(R.time); const w = S.weapons[me.weapon.id]; if (w) w.wins++; } d.glints += glints; d.xp += xp; const unlocked = this.cos?.unlocks?.(this) || []; save.write();
    await wait(win ? 6 : 3.4); if (this.run !== R) return; this.mouse(false); const to = beanLevel(d.xp), choice = await this.ui.results.show({ win, mode: R.mode.id, map: M.id, at: R.region, time: R.time, region: R.world.regions[R.region].name, level: R.level, kills: R.kills, champions: R.champions, bosses: R.bossesDown, damage: Math.round(me.count.dmg), combo: R.bestCombo, weapon: me.weapon.id === 'fists' ? null : me.weapon.id, forms: me.formId === 'base' ? [] : me.formId.length > 1 ? [me.formId[0], me.formId] : [me.formId], up: Object.entries(me.up).map(([id, step]) => ({ id, step })), glints, bean: { from: { level: from.level, xp: from.xp }, to: { level: to.level, xp: to.xp } }, unlocked, again: !R.sync,
      party: R.beans.size > 1 ? [...R.beans.values()].map(b => ({ name: b.name, you: b.local, leader: b.id === this.team.party.leaderId, color: b.color, weapon: b.weapon.id, form: b.formId, level: R.level, kills: b.count.kills, damage: Math.round(b.count.dmg), lifts: b.count.lifts, downs: b.count.downs })) : undefined });
    if (this.run !== R) return; const mode = R.mode.id; await this.leave(); if (choice === 'again') this.play(mode);
  }
  /** back to the lobby */
  async leave() { const R = this.run; if (this.leaving) return; this.leaving = true; this.team.left(R); this.beat.set(false); await this.fade(1, .35); this.ui.lobby.count(null); R?.dispose(); this.run = null; this.paused = false; this.leaving = false; this.toLobby(); await this.fade(0, .5); }
  /** darkens (1) or clears (0) the picture; a newer fade stops an older one, that one then says false */
  async fade(to, s) { const n = this.fadeN = (this.fadeN || 0) + 1, from = this.engine.fade, t0 = performance.now(); for (;;) { if (this.fadeN !== n) return false; const k = clamp((performance.now() - t0) / 1000 / s); this.engine.fade = from + (to - from) * k; if (k >= 1) return true; await new Promise(r => setTimeout(r, 16)); } }
  // ---------- what the interface wants ----------
  #actions() {
    const A = this; return {
      screen: n => A.place?.screen?.(n), play: m => A.team.on ? A.team.play(m) : A.play(m), map: id => A.setMap(id), maps: () => A.#wheel().catch(() => {}), wheel: () => A.spin(), skipWheel: () => A.wheel?.skip(), ready: on => A.team.ready(on), joinRun: () => A.team.joinRun(), watch() {}, openParty: () => A.team.open(), leaveParty: () => A.team.leave(), kick: id => A.team.kick(id), join: c => A.team.join(c), friends: () => A.team.load(), inviteFriend: n => A.team.invite(n), rename: n => { A.data.name = String(n || '').replace(/[<>]/g, '').trim().slice(0, 14); save.write(); A.ui.set({ me: A.me() }); A.team.party.update(); },
      resume: () => A.pause(false), leaveRun: () => { A.ui.pause.hide(); A.leave(); }, reroll: () => A.run?.reroll(), note: () => A.team.note(), setting: (k, v) => A.setting(k, v), taught: () => save.write(), tryLook: (c, id) => A.place?.tryLook?.(c, id), equip: (c, id) => { A.look[c] = id; save.write(); A.place?.tryLook?.(c, null); A.ui.set({ me: A.me() }); A.team.party.update(); }, buy: async (c, id) => A.cos?.buy?.(A, c, id) ?? 'Not for sale.', quit: () => { location.href = '../../'; },
    };
  }
  setting(k, v) { this.settings[k] = v; if (k === 'tips' && v) for (const i in this.taught) delete this.taught[i]; save.write(); if (k === 'quality') { this.engine.setQuality(v); this.world?.quality(v); if (this.fx) this.fx.quality = v; } else if (k === 'mouse') this.input.sens = v; else if (k === 'invert') this.input.invert = v; else if (k === 'shake') { if (this.run) this.run.cam.shakeOn = v; } else if (['master', 'music', 'sfx'].includes(k)) this.audio.volume?.(this.settings); }
  // ---------- every frame ----------
  tick(now) {
    requestAnimationFrame(this.tick); const dt = Math.min(.1, (now - this.last) / 1000); this.last = now; if (dt <= 0) return; this.frame(dt); this.#speed(dt);
  }
  frame(dt) { this.team.update(dt); this.ui.coach?.update(dt, this.run, this.input); if (this.run) { this.run.update(Math.min(dt, .05)); if (dt > .055 && this.run) this.run.update(dt - .05); } else { if (this.wheel?.on) this.wheel.update(dt); else if (this.place) this.place.update(dt); else this.world.update(dt, this.engine.camera); this.fx.update(dt); } this.stage.update(dt); this.audio.update?.(dt); this.engine.render(dt); }
  /** too slow for this machine: fewer pixels, a little at a time */
  #speed(dt) { if (!this.run || document.hidden) return; this.avg = (this.avg ?? .016) * .97 + dt * .03; if ((this.speedT = (this.speedT || 0) - dt) > 0) return; this.speedT = 2; const E = this.engine; if (this.avg > .027 && E.scale > .6) { E.scale = Math.max(.6, E.scale - .12); E.resize(); this.speedT = 4; } else if (this.avg < .0175 && E.scale < 1) { E.scale = Math.min(1, E.scale + .06); E.resize(); this.speedT = 8; } }
}
/** a first guess for the quality of this machine */
function guess() { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); if (/swiftshader|llvmpipe|software/i.test(n)) return 0; if (/Mali|Adreno|PowerVR|Intel/i.test(n) && !/Arc/i.test(n)) return 1; return 2; } catch (e) { return 1; } }

const app = window.KB = new App(); app.THREE = THREE;
app.load().catch(e => { console.error(e); app.ui.load(0, 'Something went wrong. Please load the page again.'); });
