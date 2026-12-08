// The tutorial, short and simple:
//  1. a quick tour of the lobby the first time you open the game: seven little cards, each pointing at one button
//     (Map, Shop, Inventory, Party, Settings, Play) with a sentence or two about it;
//  2. tips in your first run that go away as soon as you have tried the thing (walk, attack, dodge, abilities,
//     lock on, the ultimate) or after a moment (waves, upgrades, armor, the boss). The upgrade tip sits inside the
//     upgrade screen so it never covers a card, and the control tips wait for big titles to go away;
//  3. one tip the first time you open the shop, the inventory and its weapon tab.
// Keys follow your key map and iPads get their own words. "?" in the lobby shows it all again; Skip turns it off.
import { $, esc } from './ui.js';
import { keyOf } from './input.js';

// *word* is highlighted, [K] is a key cap
const fmt = s => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\[(.+?)\]/g, '<kbd>$1</kbd>');

export class Tutorial {
  constructor(app) {
    this.app = app; this.si = -1; this.lobbyT = 0; this.g = null; this.tip = null; this.tipQ = []; this.cnt = null;
    const d = app.save.d; if (!d.tut || typeof d.tut !== 'object') d.tut = { tour: 0, hints: 1, seen: {} };
    if (!d.tut.seen || typeof d.tut.seen !== 'object') d.tut.seen = {};
    this.T = d.tut;
    // the lobby card
    const c = this.card = document.createElement('div'); c.id = 'tutCard'; c.className = 'hidden';
    c.innerHTML = `<div class="tc-top"><span class="tc-ic"></span><small class="tc-step"></small><button class="tc-skip">Skip tutorial</button></div>
      <h3 class="tc-title"></h3><p class="tc-text"></p>
      <div class="tc-foot"><div class="tc-dots"></div><button class="tc-back btn ghost">Back</button><button class="tc-next btn orange">Next</button></div>`;
    document.body.appendChild(c);
    c.querySelector('.tc-next').addEventListener('click', () => this.next());
    c.querySelector('.tc-back').addEventListener('click', () => this.back());
    c.querySelector('.tc-skip').addEventListener('click', () => this.skip());
    // glowing rings around what a card or tip talks about
    this.rings = [0, 1, 2].map(() => { const r = document.createElement('div'); r.className = 'tut-ring hidden'; document.body.appendChild(r); return r; });
    // the little tip in a run and in the shop / inventory
    const t = this.tipEl = document.createElement('div'); t.id = 'tutTip'; t.className = 'hidden';
    t.innerHTML = '<span class="tt-ic"></span><div class="tt-tx"><b></b><span></span></div><i class="tt-ok">✓</i><button class="tt-x" aria-label="Close tip">✕</button>';
    document.body.appendChild(t);
    t.querySelector('.tt-x').addEventListener('click', () => { if (this.tip) { this.app.audio.ui('back'); this.finishTip(); } });
    $('bHelp').addEventListener('click', () => { this.app.audio.ui('click'); this.startTour(); });
    addEventListener('keydown', e => {
      if (this.si < 0 || this.card.classList.contains('hidden') || e.target.closest('input, select, textarea')) return;
      if (e.code === 'Enter' || e.code === 'ArrowRight') { e.preventDefault(); this.next(); } else if (e.code === 'ArrowLeft') { e.preventDefault(); this.back(); }
    });
    this.steps = this.makeSteps();
  }
  get touch() { return document.body.classList.contains('touch'); }
  key(a) { return keyOf(this.app.input.keys, a); }
  save() { this.app.save.write(); }

  // ================= 1. the lobby tour =================
  makeSteps() {
    const tch = () => this.touch;
    return [
      { ic: '👋', title: 'Welcome to Bean Dungeons!', text: () => 'Fight your way through dungeons full of zombie peas and grab their loot. Here is how it all works, quick and easy.' },
      { ic: '🗺️', hl: ['#lSummary', '#bMap'], title: 'Choose a dungeon', text: () => 'Pick a *dungeon*, a *difficulty* and *how many waves* you want. The 10 dungeons get harder and harder, and *Infinity* has waves that never end.' },
      { ic: '🛒', hl: ['#bShop'], title: 'Shop', text: () => 'Peas drop *coins*. Spend them on new *weapons*: every weapon has its own attacks, 3 abilities and an ultimate.' },
      { ic: '🎒', hl: ['#bInv'], title: 'Inventory', text: () => 'Peas drop *armor* too. Put it on here, *fuse* pieces into rarer ones and *level up* your weapon to make its abilities evolve.' },
      { ic: '👥', hl: ['#bParty'], title: 'Party', text: () => 'Play together with up to *3 friends*: make a party and send them the code.' },
      { ic: '⚙️', hl: ['#bSettings', '#bHelp'], title: 'Settings', text: () => `Graphics, sound and ${tch() ? '*button size*' : '*your keys*'}. Press *?* at the top to see this tutorial again.` },
      { ic: '⚔️', hl: ['#bPlay'], title: 'Ready? Press PLAY!', text: () => 'Clear room after room of *waves*, pick an *upgrade* every 5 waves and beat the *boss* at the end. I\'ll show you the controls in the dungeon!', last: true }
    ];
  }
  startTour() {
    this.T.tour = 0; this.T.hints = 1; this.T.seen = {}; this.save();
    this.si = 0; this.lobbyT = 0; $('bPlay').classList.remove('tut-glow'); this.renderCard();
  }
  next() { if (this.si < 0) return; if (this.si >= this.steps.length - 1) return this.endTour(); this.si++; this.app.audio.ui('click'); this.renderCard(); }
  back() { if (this.si <= 0) return; this.si--; this.app.audio.ui('back'); this.renderCard(); }
  endTour() { this.si = -1; this.T.tour = 1; this.save(); this.cardHide(); this.hideRings(); $('bPlay').classList.add('tut-glow'); this.app.audio.ui('ready'); }
  // skipping turns the whole tutorial off (the tips in a run too); "?" brings it back
  skip() { this.si = -1; this.T.tour = 1; this.T.hints = 0; this.save(); this.cardHide(); this.hideRings(); this.app.audio.ui('back'); }
  renderCard() {
    const S = this.steps[this.si], c = this.card; if (!S) return;
    c.querySelector('.tc-ic').textContent = S.ic; c.querySelector('.tc-step').textContent = `${this.si + 1} / ${this.steps.length}`;
    c.querySelector('.tc-title').textContent = S.title; c.querySelector('.tc-text').innerHTML = fmt(S.text());
    c.querySelector('.tc-dots').innerHTML = this.steps.map((_, i) => `<i class="${i === this.si ? 'on' : i < this.si ? 'done' : ''}"></i>`).join('');
    c.querySelector('.tc-back').classList.toggle('hidden', this.si === 0);
    c.querySelector('.tc-next').textContent = S.last ? 'Let\'s go!' : 'Next';
    c.classList.remove('hidden', 'pop'); void c.offsetWidth; c.classList.add('pop'); document.body.classList.add('tutour');
  }
  cardHide() { this.card.classList.add('hidden'); document.body.classList.remove('tutour'); }
  // the lobby is on screen with nothing open on top of it
  lobbyFree() {
    const a = this.app;
    return !a.game && a.lobby.on && !a.shop.on && !a.inv.on && ['mapPanel', 'partyPanel', 'settings'].every(id => $(id).classList.contains('hidden'));
  }

  // ================= 2. tips in your first run, 3. tips in the shop and inventory =================
  // w: when it may show (an event happened), done: you did it, max: it goes away by itself after this many seconds
  makeTips() {
    const t = this, tch = () => t.touch, k = a => `[${t.key(a)}]`;
    const inf = () => t.g && t.g.cfg.mode === 'infinity';
    return [
      // events first: they are shown as soon as they happen
      { id: 'upgrade', ic: '⬆️', title: 'Upgrade time!', text: () => 'Every 5 waves you pick an *upgrade* that makes you stronger. Choose one!', w: g => g.state === 'upgrade', done: g => g.state !== 'upgrade', up: true, inline: 'upTip' },
      { id: 'boss', ic: '👑', title: 'Boss fight!', text: () => 'Watch the floor: when a *warning* shows up, *dodge* out of it. Keep hitting the boss!', w: g => g.boss && !g.boss.introActive && !g.boss.dead, max: 8 },
      { id: 'ult', ic: '🌟', hl: ['#abar .abil.ult'], title: 'Your ultimate is ready!', text: () => tch() ? 'Tap the big *gold button* for a huge attack!' : `Press ${k('V')} for a huge attack!`, w: g => g.local.ult >= 1, done: () => t.cnt.ult > t.tip.c0.ult, max: 14 },
      { id: 'wave', ic: '🎯', title: () => inf() ? 'Endless waves!' : 'Beat the waves!', text: () => (inf() ? 'The peas keep coming and get harder every wave. How long can you last? ' : 'The gates are locked: beat every *wave* of peas to open them. ') + (tch() ? '*Tap a pea* to lock on to it.' : '*Click a pea* to lock on to it.'), w: g => g.wave > 0, done: () => t.cnt.lock > 0, max: 9, minT: 3 },
      { id: 'loot', ic: '🛡️', title: 'You found armor!', text: () => 'It went into your bag. Put it on in the *Inventory* after the run to get stronger.', w: g => g.found.length > 0, max: 7 },
      // the controls, one after another, from the start of your first run
      { id: 'move', ic: '🕹️', title: 'Walk', text: () => tch() ? 'Put your *left thumb* down anywhere on the left and slide it to walk.' : `Walk with ${['up', 'left', 'down', 'right'].map(k).join(' ')}.`, done: () => t.cnt.dist > 5, ctl: true },
      { id: 'attack', ic: '⚔️', hl: ['#tbtns .atk'], title: 'Attack', text: () => tch() ? 'Tap *ATTACK*. Hold it down for a combo!' : '*Click* to attack. Hold the button down for a combo!', done: () => t.cnt.atk >= 3, ctl: true },
      { id: 'dodge', ic: '💨', hl: ['#tbtns .dge', '#tbtns .jmp'], title: 'Dodge and jump', text: () => tch() ? '*DODGE* rolls you away: nothing can hit you while you roll. *JUMP* jumps.' : `${k('dodge')} or *right click* rolls you away: nothing can hit you while you roll. ${k('jump')} jumps.`, done: () => t.cnt.roll > 0, ctl: true },
      { id: 'abil', ic: '✨', hl: ['#abar .abil[data-slot="E"]', '#abar .abil[data-slot="R"]', '#abar .abil[data-slot="T"]'], title: 'Abilities', text: () => tch() ? 'The 3 square buttons are your *abilities*. Try one! Each needs a moment to charge again.' : `${k('E')} ${k('R')} ${k('T')} are your *abilities*. Try one! Each needs a moment to charge again.`, done: () => t.cnt.abil > 0, ctl: true },
      // the shop and the inventory, the first time you open them
      { id: 'shop', ic: '🛒', scr: 'shop', title: 'The weapon shop', text: () => `${tch() ? 'Tap' : 'Click'} a weapon to see it, and an ability to watch it in action. *BUY* it with coins, then *EQUIP* it.`, max: 12 },
      { id: 'inv', ic: '🎒', scr: 'inv', hl: ['#iBest', '#iFuse'], title: 'Your armor', text: () => '*EQUIP BEST* puts on your strongest pieces. *FUSE* turns a few pieces of the same rarity into a rarer one.', max: 12 },
      { id: 'invw', ic: '⚔️', scr: 'invw', title: 'Weapon levels', text: () => 'Spend coins to *level up* your weapon. At level 5, 10, 15 and 20 one of its abilities *evolves* into a much stronger one!', max: 12 }
    ];
  }
  // a new run started: count what you do from now on
  runStart(g) {
    this.g = g; this.tipQ = this.makeTips(); this.hideTip(); this.runT = 0;
    const L = g.local; this.cnt = { dist: 0, atk: 0, roll: 0, abil: 0, ult: 0, lock: 0, x: L.x, z: L.z, lastAtk: L.lastAtk, rolling: false, cd: { ...L.cd }, ultFull: false };
  }
  // what you did this frame (read from your bean, so the game needs no extra hooks)
  watch(g) {
    const L = g.local, C = this.cnt; if (!L || !C) return;
    const d = Math.hypot(L.x - C.x, L.z - C.z); if (d < 3) C.dist += d; C.x = L.x; C.z = L.z;
    if (L.lastAtk !== C.lastAtk) { C.lastAtk = L.lastAtk; C.atk++; }
    if (L.rollT > 0 && !C.rolling) C.roll++; C.rolling = L.rollT > 0;
    for (const s of ['E', 'R', 'T']) { if (L.cd[s] > C.cd[s] + 0.4) C.abil++; C.cd[s] = L.cd[s]; }
    if (L.ult >= 1) C.ultFull = true; else if (C.ultFull && L.ult < 0.5) { C.ultFull = false; C.ult++; }
    if (g.target) C.lock++;
  }
  // tips may show: hints are on and nothing big is happening (the opening film, an ultimate film, the boss's
  // entrance, the pause menu, being knocked out, the end of the run)
  quiet(g) { return !(g.intro && g.intro.active) && !g.cine.active && !(g.boss && g.boss.introActive) && !g.paused && !g.dead && g.state !== 'over' && $('pause').classList.contains('hidden') && !document.body.classList.contains('cine'); }
  // the tip that should show now: an event that just happened, else the next control you haven't tried yet
  // (a control you already did is never explained; the controls wait until the run has settled)
  pickTip(g) {
    for (const D of this.tipQ) {
      if (this.T.seen[D.id] || D.scr) continue;
      if (g.state === 'upgrade' && !D.up) continue;
      if (D.ctl) { if (D.done()) { this.T.seen[D.id] = 1; this.save(); continue; } return this.runT >= 1.6 && !$('announce').classList.contains('show') ? D : null; }
      if (D.w(g)) return D;
    }
    return null;
  }
  updateRun(dt, g) {
    this.watch(g);
    if (!this.T.hints) { if (this.tip) this.hideTip(); return; }
    const can = this.quiet(g) || g.state === 'upgrade'; if (can) this.runT += dt;
    let cur = this.tip;
    if (cur && cur.def.scr) { this.hideTip(); cur = null; }
    if (!can) { this.tipEl.classList.add('hidden'); this.hideRings(); return; }
    const want = this.pickTip(g);
    // an event takes over from a control tip (that one comes back later), from a less important event that has
    // been up a moment (counted as read after 4 s), and the upgrade pick takes over from anything
    if (cur && want && want !== cur.def && cur.ok <= 0 && !want.ctl) {
      const Q = this.tipQ, more = Q.indexOf(want) < Q.indexOf(cur.def);
      if (cur.def.ctl || want.up || (more && cur.t > 2.5)) { if (!cur.def.ctl && cur.t > 4) this.T.seen[cur.def.id] = 1; this.hideTip(); cur = null; }
    }
    if (!cur) { if (want) this.showTip(want); return; }
    const D = cur.def;
    if (D.inline) { cur.t += dt; if (D.done(g)) this.finishTip(); return; }
    if (g.state === 'upgrade' && !D.up) { this.tipEl.classList.add('hidden'); this.hideRings(); return; }
    this.tipEl.classList.remove('hidden'); cur.t += dt;
    if (cur.ok > 0) { cur.ok -= dt; if (cur.ok <= 0) this.finishTip(); else this.placeTip(); return; }
    if (D.done && D.done(g) && cur.t > (D.minT || 0.6)) { cur.ok = 0.8; this.tipEl.classList.add('ok'); this.hideRings(); this.app.audio.ui('ready'); return; }
    if (D.max && cur.t > D.max) { this.finishTip(); return; }
    this.placeTip();
  }
  updateScreen(dt) {
    const a = this.app, scr = a.shop.on ? 'shop' : a.inv.on ? (a.inv.tab === 'weapon' ? 'invw' : 'inv') : null;
    if (this.tip && (!this.tip.def.scr || this.tip.def.scr !== scr)) this.hideTip();
    if (!scr || !this.T.hints || this.T.seen[scr]) { if (!this.tip) this.hideRings(); return; }
    if (!this.tip) { const D = (this.scrTips || (this.scrTips = this.makeTips().filter(x => x.scr))).find(x => x.scr === scr); if (D) this.showTip(D); }
    const cur = this.tip; if (!cur) return;
    cur.t += dt; if (cur.t > cur.def.max) this.finishTip(); else this.placeTip();
  }
  showTip(D) {
    this.tip = { def: D, t: 0, ok: 0, c0: { ...this.cnt } }; const el = this.tipEl;
    if (D.inline) { const u = $(D.inline); u.innerHTML = esc(D.ic) + ' ' + fmt(D.text()); u.classList.remove('hidden'); this.app.audio.ui('chime'); return; }
    el.querySelector('.tt-ic').textContent = D.ic; el.querySelector('b').textContent = typeof D.title === 'function' ? D.title() : D.title;
    el.querySelector('.tt-tx span').innerHTML = fmt(D.text());
    el.classList.remove('hidden', 'ok', 'scr', 'pop'); el.classList.toggle('scr', !!D.scr); void el.offsetWidth; el.classList.add('pop');
    this.app.audio.ui('chime'); this.placeTip();
  }
  finishTip() { const cur = this.tip; if (!cur) return; this.T.seen[cur.def.id] = 1; this.save(); this.hideTip(); }
  hideTip() { this.tip = null; this.tipEl.classList.add('hidden'); this.tipEl.classList.remove('ok'); $('upTip').classList.add('hidden'); this.hideRings(); }
  // in a run the tip sits under your health bar (and your party's, and under the wave counter or boss bar on narrow
  // screens), in the shop and inventory under the top bar
  placeTip() {
    const el = this.tipEl, D = this.tip && this.tip.def; if (!D || D.inline) return;
    let top = 76;
    if (!D.scr) {
      const right = el.getBoundingClientRect().right || 360;
      for (const id of ['hpBox', 'party', 'waveBox', 'bossBar']) {
        const r = $(id).getBoundingClientRect(); if (r.height <= 0 || r.width <= 0) continue;
        if (id === 'hpBox' || id === 'party' || r.left < right) top = Math.max(top, r.bottom + 10);
      }
    }
    el.style.top = Math.round(top) + 'px';
    if (this.tip.ok > 0) this.hideRings(); else this.ringOn(D.hl);
  }

  // ================= rings =================
  ringOn(list) {
    const els = (list || []).map(s => document.querySelector(s)).filter(e => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0);
    this.rings.forEach((r, i) => {
      const e = els[i]; if (!e) { r.classList.add('hidden'); return; }
      const b = e.getBoundingClientRect(), round = getComputedStyle(e).borderRadius, p = 6;
      r.style.left = (b.left - p) + 'px'; r.style.top = (b.top - p) + 'px'; r.style.width = (b.width + p * 2) + 'px'; r.style.height = (b.height + p * 2) + 'px';
      r.style.borderRadius = round && round !== '0px' ? `calc(${round} + ${p}px)` : '14px';
      r.classList.remove('hidden');
    });
  }
  hideRings() { for (const r of this.rings) r.classList.add('hidden'); }

  // ================= every frame =================
  update(dt) {
    const a = this.app;
    if (a.game) {
      if (this.si >= 0) this.cardHide();
      $('bPlay').classList.remove('tut-glow');
      if (a.game !== this.g) this.runStart(a.game);
      this.updateRun(dt, a.game); return;
    }
    this.g = null; this.cnt = null;
    if (a.shop.on || a.inv.on) { this.cardHide(); this.updateScreen(dt); return; }
    if (this.tip) this.hideTip();
    // the lobby: the tour starts by itself the first time
    if (!this.lobbyFree()) { this.cardHide(); this.hideRings(); return; }
    this.lobbyT += dt;
    if (this.si < 0 && !this.T.tour && this.lobbyT > 0.9) { this.si = 0; this.renderCard(); }
    if (this.si < 0) { this.hideRings(); return; }
    if (this.card.classList.contains('hidden')) this.renderCard();
    this.ringOn(this.steps[this.si].hl);
  }
}
