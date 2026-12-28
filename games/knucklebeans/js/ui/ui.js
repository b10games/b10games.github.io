/* THE CONTRACT BETWEEN THE GAME AND THE INTERFACE
   const ui = new UI(app)          adds its own css and draws over the canvas. Nothing here ever throws: every value may be missing, unknown keys are ignored.

   A. WHAT THE GAME CALLS
   ------------------------------------------------------------------------------------------------------------------------------------------------
   ui.show(name)                   'loading' | 'lobby' | 'locker' | 'codex' | 'stats' | 'wheel' (over the film) | 'run' (the HUD) | null. Closes all windows. The player moves between lobby, locker, codex and
                                   stats without the game: it only hears act.screen(name) (to move its camera).
   ui.screen   ui.open             the screen that is shown · true while the UI needs mouse and keys (all but a bare HUD): give the mouse free, ignore game input
   ui.load(k, text)                loading bar, k = 0..1
   ui.set({ me, party, friends })  facts for all screens, give only what changed:
      me       { id, name, level, xp: 0..1, xpText: '340 / 900', glints, canRename }
      map      'climb'  the map that is chosen (js/maps/index.js) · mapLoad: true while it is still loading · won: app.stats.maps
      party    null (alone) or { code: 'BEAN42', members: [{ id, name, level, ready, leader, you, color: '#ffb02e', ping, state: 'lobby' | 'run' }],
                                 running: false, mode: 'normal', time: 312, join: true, watch: true }       (running = the party is in a run without you)
      friends  { state: 'ok' | 'load' | 'out' (no site account) | 'error', list: [{ name, online, where: 'Knucklebeans', code: 'BEAN42' | null, asked }] }
   ui.toast(text, { icon, color, time })
   ui.ask({ title, text, yes, no, danger })     -> Promise<true | false>
   ui.note({ title, text, busy, button })       a message that stays ("Connecting ..."), ui.note(null) takes it away. button = text of a button, pressing it calls act.note()
   ui.invite({ from, code, level })             -> Promise<true | false>     an invitation that came in
   ui.build.show(data) / ui.build.hide()        while Tab is held: { weapon, form, up: [{ id, step }], stats: [['Damage', '+35 %'], ...] }

   ui.lobby.plates([{ id, x, y, name, level, ready, leader, you, hint }])    every frame; x, y = screen pixels just above the bean's head
   ui.lobby.room()                 { x, y, w, h } the part of the screen that no panel covers: the beans should stand in its middle (the party panel covers the left side)
   ui.lobby.count(3)               big 3 2 1 before a run, null = gone

   ui.hud.set({ ... })             every frame, cheap: only what changed touches the page
      hp hpMax shield · xp: 0..1 · level · time: seconds left (below 0 = overtime) · region: 'Dawnfield' · kills · combo, comboLeft: 0..1 · ping
      dodge (2.4 = two full pips and one at 40 %), dodgeMax
      weapon: 'hammer' (null = fists), form: 'base' | 'a' | 'a1' ...       Q opens with a / b, R with a1 .. b2 (the UI knows)
      rmb, rmbMax, q, qMax: seconds left and the whole wait · r: 0..1 charge of the ultimate
      up: [{ id, step }] · buffs: [{ id, icon, left: 0..1, n }] · mates: [{ id, name, hp: 0..1, dead, lift: 0..1, color, ping }]
      boss: null | { name, title, hp: 0..1, phases: [.66, .33], parts: [{ id, name, hp: 0..1 }], open: true while it can be hurt more, shield: 0..1 }
      prompt: null | { key: 'E', text: 'Lift up Bob', k: 0..1 } · down: null | { left: seconds, by: 'Bob' }       (you are on the ground)
   ui.hud.arrows([{ id, kind: 'gate' | 'friend' | 'chest' | 'boss' | 'champion', x, y, behind, dist, name }])     every frame; x, y = screen pixels, also outside: the UI puts them at the edge
   ui.hud.tags([{ id, x, y, name, hp, dead, color }])                       every frame, names over other beans
   ui.hud.region('Dawnfield', 'Region 1')     title card
   ui.hud.big('CHAMPION!', { sub, color, color2, time })                    big message
   ui.hud.hurt(k, angle)           you were hit: k = 0..1 how hard, angle = where from (radians, 0 = from ahead on the screen, clockwise)
   ui.hud.reset()                  before a new run

   ui.cards.show({ kind: 'weapon' | 'upgrade' | 'chest', cards, title, sub, rerolls, time, party }) -> Promise<{ i, id }>
      cards    weapon: ['hammer', 'axes', 'scythe'] · upgrade: [{ id, step }] step = the one you would get (1..3); any field of app.upgrades[id] can be overridden here
      time     seconds to choose, the UI counts down and picks the first card by itself at 0 · party [{ id, name, color, done }]
      After the pick the chosen card waits on the screen until ui.cards.hide(). REROLL calls act.reroll(): answer with ui.cards.set({ cards, rerolls }).
   ui.cards.set({ cards, rerolls, time, party })      while it is open
   ui.evolve.show({ level: 10 | 20, weapon: 'hammer', form: 'base', time, party }) -> Promise<'a' | 'b' | 'a1' ...>       the two paths come from app.weapons
   await ui.evolve.hide()          resolves when the payoff has been seen (about 2 s after the pick)        ui.evolve.set({ time, party })
   ui.pause.show({ solo: true }) / ui.pause.hide()       pause menu (settings and how to play are in it)
   ui.settings.show()  ui.party.show()  ui.help.show()  ui.maps.show()   windows, the UI opens them by itself too
   ui.wheel.name = 'Bob'           before ui.show('wheel'): who spins ('' = I am alone) · ui.wheel.win(id, s)   it has stopped at this map, the last picture comes after s seconds
   ui.results.show({ win, mode: 'normal', map: 'climb', at: 0..3 (the region they reached), time, region, level, kills, champions, bosses, damage, combo, weapon: 'hammer', forms: ['base', 'a', 'a2'], up: [{ id, step }], glints: 120,
                     bean: { from: { level: 7, xp: .35 }, to: { level: 8, xp: .2 } }, unlocked: ['Rose Cape'], again: true,
                     party: [{ name, you, leader, color, weapon, form, level, kills, damage, lifts, downs }] })        -> Promise<'lobby' | 'again'>

   B. WHAT THE UI CALLS: app.act.<name>(...) and reads: app.*        (everything optional)
   ------------------------------------------------------------------------------------------------------------------------------------------------
   act.screen(name)                the player went to 'lobby' | 'locker' | 'codex' | 'stats'
   act.play('normal' | 'quick')    PLAY was pressed (alone or as the leader)          act.ready(true | false)          act.map(id)   this map was chosen
   act.maps()                      the window with the maps was opened: get the wheel ready          act.wheel()   RANDOMIZE        act.skipWheel()
   act.joinRun()  act.watch()      the party is playing without you
   act.openParty()                 a code is wanted: make the party, then ui.set({ party })         act.leaveParty()   act.kick(id)
   act.join(code)                  -> Promise<true | 'There is no party with that code.'>
   act.friends()                   the friends list is being looked at: load it again               act.inviteFriend(name)   act.rename(name)
   act.resume()                    pause is over        act.leaveRun()    act.reroll()    act.note()
   act.setting(key, value)         keep and use it; keys = those of app.settings        act.taught()   a lesson of the first runs was learned
   act.tryLook(cat, id)            show it on the bean (id null = back to what is worn)       act.equip(cat, id)    act.buy(cat, id) -> Promise<true | 'Not enough Glints.'>
   act.quit()                      back to the B10GAMES page

   app.weapons     { hammer: <the weapon file, SPEC 4.2>, ... }        form icons and models are called hammer, hammer_a, hammer_a1 ... in assets/w_hammer.glb
   app.upgrades    { ember: { name, rarity: 'common' | 'rare' | 'epic' | 'legendary', text: 'one text' | ['step 1', 'step 2', 'step 3'] | step => text, tags: ['fire'], max: 3 } }      **bold** in texts
   app.known       Set or object of the forms played so far: 'hammer', 'hammer_a' ...
   app.looks       [{ id: 'hat', name: 'Hats', items: [{ id, name, rarity, price: 300 | need: 'Reach Bean Level 5', color: '#..' | colors: [..], icon,
                   model: { file, obj } (a 3D picture in the tile, asked for with still: true) }] }]
   app.look        { hat: 'crown', color: 'sun' }  worn now           app.owned  Set or object of 'hat:crown'
   app.stats       { runs, wins, quickWins, kills, bosses, champions, kings, bestCombo, bestDamage, fastest (s), played (s), lifts, weapons: { hammer: { runs, wins, best: 'hammer_a1' } },
                     maps: { climb: { runs, wins, best: bosses beaten in the best run } } }
   app.settings    { quality: 0..3, shake: 0..1, numbers: true, names: true, master: 0..1, music: 0..1, sfx: 0..1, mouse: .2..3, invert: false }
   app.audio       .sfx(name)          app.version   text added to file addresses (?v=)
   app.stage       .mount(el, { file: 'w_hammer', obj: 'hammer_a', spin: true, tilt, zoom, dark })  .unmount(el)      el = <div class="view3d">: put a transparent canvas into it that fills it
                   (css is ready for "div.view3d > canvas"). If there is no object obj, show obj_L and obj_R together. dark = draw it as a dark shape.
                   mount is called when el stands in the page with its full size (up to 700 pixels in the evolution). unmount(el) comes when it goes. still = one picture is enough.
*/
import { h, fit, sleep, onTap } from './dom.js';
import { setGlyphs } from './cut.js';
import { GLYPHS } from './glyphs.js';
import { loadAtlas } from './symbols.js';
import { Loading } from './loading.js';
import { Top, Lobby } from './lobby.js';
import { Party } from './party.js';
import { Locker } from './locker.js';
import { Codex, Stats } from './codex.js';
import { Hud, Build } from './hud.js';
import { Cards } from './cards.js';
import { Evolve } from './evolve.js';
import { Results } from './results.js';
import { Settings, Pause, Help } from './menus.js';
import { Note } from './note.js';
import { Coach } from './coach.js';
import { Maps, WheelScreen } from './maps.js';

const MENUS = ['lobby', 'locker', 'codex', 'stats'];

export class UI {
  constructor(app = {}) {
    this.app = app; this.state = { me: {}, party: null, friends: { state: 'load', list: [] } }; this.screen = null; this.wins = []; setGlyphs(GLYPHS);
    const newest = f => { const v = globalThis.KB_FILES?.[f]; return v ? '?v=' + v : ''; };
    for (const f of ['ui', 'menu', 'run']) if (!document.querySelector(`link[href*="css/${f}.css"]`)) { const url = new URL(`../../css/${f}.css`, import.meta.url).href + newest(`css/${f}.css`), l = document.createElement('link'); let n = 0; l.rel = 'stylesheet'; l.onerror = () => { if (n++ < 3) setTimeout(() => { l.href = url + (url.includes('?') ? '&' : '?') + 'again=' + n; }, 400 * 3 ** n); }; l.href = url; document.head.append(l); }
    this.el = h('div#ui'); document.body.append(this.el); fit(); addEventListener('resize', fit); loadAtlas(newest);
    this.hud = new Hud(this); this.coach = new Coach(this); this.top = new Top(this); this.lobby = new Lobby(this); this.locker = new Locker(this); this.codex = new Codex(this); this.stats = new Stats(this);
    this.build = new Build(this); this.cards = new Cards(this); this.evolve = new Evolve(this); this.results = new Results(this);
    this.maps = new Maps(this); this.wheel = new WheelScreen(this); this.pause = new Pause(this); this.party = new Party(this); this.settings = new Settings(this); this.help = new Help(this); this.notes = new Note(this); this.loading = new Loading(this);
    this.screens = { loading: this.loading, lobby: this.lobby, locker: this.locker, codex: this.codex, stats: this.stats, wheel: this.wheel, run: this.hud };
    this.el.addEventListener('mousedown', e => { const a = document.activeElement; if (e.target.closest('input')) return; e.preventDefault(); if (a?.tagName === 'INPUT') a.blur(); });
    this.el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => this.#key(e), true);
  }
  // ---------- what every screen uses ----------
  act(name, ...a) { try { return this.app.act?.[name]?.(...a); } catch (e) { console.error(e); } }
  sfx(name, o) { try { this.app.audio?.sfx?.(name, o); } catch (e) { /* no sound is no reason to stop */ } }
  weapon(id) { return this.app.weapons?.[id] || null; }
  known(id) { const k = this.app.known; return !!k && (k.has ? k.has(id) : !!k[id]); }
  mount(el, o) { const go = () => { if (!el.isConnected || el._gone) return; try { this.app.stage?.mount?.(el, o); } catch (e) { console.error(e); } }; queueMicrotask(go); return el; }
  unmount(root) { for (const e of root.querySelectorAll('.view3d')) if (!e._gone) try { e._gone = true; this.app.stage?.unmount?.(e); } catch (x) { console.error(x); } }
  // ---------- screens and windows ----------
  get open() { return this.wins.length > 0 || (!!this.screen && this.screen !== 'run'); }
  show(name) {
    for (const w of [...this.wins]) this.shut(w, true);
    const old = this.screens[this.screen]; if (old && this.screen !== name) { old.el.classList.remove('on'); old.leave?.(); }
    this.screen = name || null; const s = this.screens[name]; this.el.dataset.screen = name || ''; this.top.el.classList.toggle('on', MENUS.includes(name)); if (MENUS.includes(name)) this.top.set();
    if (s && s !== old) { s.el.classList.add('on'); s.enter?.(); }
  }
  /** the player pressed a tab */
  go(name) { if (name === this.screen) return; this.sfx('ui_open'); this.show(name); this.act('screen', name); }
  /** windows lie on top of each other: { el, esc(), key(e) } */
  raise(w) { if (!this.wins.includes(w)) this.wins.push(w); w.el.classList.remove('off'); w.el.classList.add('on'); this.el.append(w.el); }
  shut(w, now) { const i = this.wins.indexOf(w); if (i < 0) return; this.wins.splice(i, 1); w.el.classList.remove('on'); w.shut?.(now); }
  #key(e) {
    if (!this.open) return; const w = this.wins[this.wins.length - 1] || this.screens[this.screen], typing = e.target?.tagName === 'INPUT'; let used = false;
    if (e.code === 'Escape') used = w?.esc ? (w.esc(), true) : false; else if (!typing || e.code === 'Enter') used = !!w?.key?.(e);
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  // ---------- facts ----------
  set(o = {}) {
    const s = this.state; if (o.me) Object.assign(s.me, o.me); if ('party' in o) s.party = o.party || null; for (const k of ['map', 'mapLoad', 'won']) if (k in o) s[k] = o[k]; if (o.friends) s.friends = { list: [], ...o.friends };
    if (MENUS.includes(this.screen)) this.top.set(); this.lobby.draw(); this.party.draw(); if (this.wins.includes(this.maps) && ('party' in o || 'map' in o)) this.maps.draw(); if (this.screen === 'locker') this.locker.draw();
  }
  load(k, text) { this.loading.set(k, text); }
  toast(text, o) { this.notes.toast(text, o); }
  note(o) { this.notes.note(o); }
  ask(o) { return this.notes.ask(o); }
  invite(o) { return this.notes.invite(o); }
}
export { h, sleep, onTap };
