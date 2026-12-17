// The tutorial, step by step and shown with little animations:
//  1. a tour of the lobby the first time you open the game: seven cards (STEP 1 OF 7...), each with a small looping
//     cartoon of what it is about. The rest of the lobby dims, a spotlight glides to the button the card talks about
//     and a hand (a mouse pointer on PC) moves there from the Next button and taps it;
//  2. in your first run the controls come one at a time (STEP 1 OF 4: walk, attack, dodge, abilities). Each step
//     shows how: keys and mouse buttons pressing in the tip on PC, a hand tapping the real buttons on touch (and a
//     ghost joystick sliding under it for walking). A bar fills while you try it and a cheer pops when you did it.
//     Tips for the waves (the hand taps a real pea to lock on), the ultimate, upgrades, armor and the boss show up
//     when they happen, each with its own little cartoon. The upgrade tip sits inside the upgrade screen so it never
//     covers a card, and the control tips wait for big titles to go away;
//  3. one tip the first time you open the shop, the inventory and its weapon tab, with the hand showing what to press.
// Keys follow your key map and iPads get their own words. "?" in the lobby shows it all again; Skip turns it off.
import { $, esc } from './ui.js';
import { keyOf } from './input.js';
import { WEAPONS } from './weapons.js';
import { ABIL, ULTS } from './abilities.js';
import { icon } from './icons.js';
import { armorThumb, itemThumb } from './armor.js';
import { COLORS } from './save.js';

// *word* is highlighted, [K] is a key cap
const fmt = s => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\[(.+?)\]/g, '<kbd>$1</kbd>');
const ease = t => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const CTL = ['move', 'attack', 'dodge', 'abil'];   // the control steps, in order
const PRAISE = ['Nice!', 'Great!', 'Awesome!', 'Perfect!'];

// where to tap on an element: a function giving the point on screen (a bit right of and below the middle, so the
// finger doesn't hide the words), or null while it is hidden, off screen or (check) covered by something
const mid = (sel, o = {}) => () => {
  const e = typeof sel === 'function' ? sel() : typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!e || !e.isConnected) return null;
  const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
  const x = r.left + r.width * (0.5 + (o.dx || 0)), y = r.top + r.height * (0.5 + (o.dy ?? 0.1));
  if (x < 4 || y < 4 || x > innerWidth - 4 || y > innerHeight - 4) return null;
  if (o.check) { const h = document.elementFromPoint(x, y); if (!h || !e.contains(h)) return null; }
  return { x, y };
};
// a little way from a point toward the middle of the screen (where the hand waits between taps)
const toward = (p, d = 58) => { const dx = innerWidth / 2 - p.x, dy = innerHeight / 2 - p.y, L = Math.hypot(dx, dy) || 1; return { x: p.x + dx / L * d, y: p.y + dy / L * d }; };
// one thing to tap, over and over: tap it, back off a little, come back
const one = (at, taps = 1, hold = 0.75) => [{ at, taps, hold }, { at: () => { const p = at(); return p && toward(p); }, taps: 0, hold: 0.12 }];

// ================= the hand (a mouse pointer on PC) =================
// It glides to each spot in turn, taps it (a ripple shows where), waits a moment and goes on to the next one. It can
// also hold something down and drag it (the ghost joystick).
const CURSOR = '<svg viewBox="0 0 24 30" width="30" height="38" aria-hidden="true"><path d="M3 2 L3 22.5 L8.2 17.6 L11.6 25.6 L15.3 24 L11.9 16.2 L18.8 16.2 Z" fill="#fff" stroke="#15102a" stroke-width="1.9" stroke-linejoin="round"/></svg>';
class Hand {
  constructor() {
    const el = this.el = document.createElement('div'); el.id = 'tutHand'; el.className = 'hidden';
    el.innerHTML = '<span class="th"></span>'; document.body.appendChild(el); this.th = el.firstChild;
    this.rips = [0, 1, 2].map(() => { const r = document.createElement('i'); r.className = 'tut-rip'; document.body.appendChild(r); return r; });
    this.ri = 0; this.key = null; this.mode = null; this.kind = ''; this.x = innerWidth / 2; this.y = innerHeight / 2;
  }
  // a finger on touch screens, a mouse pointer on PC; (hx, hy) is the fingertip / the arrow's tip
  look(touch) {
    const k = touch ? 'f' : 'c'; if (this.kind === k) return; this.kind = k;
    this.th.className = 'th ' + k; this.th.innerHTML = touch ? '👆' : CURSOR;
  }
  hot() { if (this.kind === 'c') return [4, 3]; const s = this.th.offsetHeight || 44; return [s * 0.42, s * 0.05]; }
  // spots: [{ at: () => point | null, taps, hold }]; key names what is shown, so calling it again every frame with
  // the same key changes nothing; from: where it comes from
  show(key, spots, from) {
    if (this.key === key && this.mode === 'tap') return;
    this.key = key; this.mode = 'tap'; this.spots = spots; this.i = 0; this.lost = 0; this.el.classList.remove('down');
    if (from && this.el.classList.contains('hidden')) { this.x = from.x; this.y = from.y; }
    this.go();
  }
  go() { this.ph = 'move'; this.t = 0; this.n = 0; this.dur = 0; this.fx = this.x; this.fy = this.y; }
  drag(key, x, y) {
    if (this.key !== key || this.mode !== 'drag') { this.key = key; this.mode = 'drag'; this.spots = null; this.el.classList.add('down'); }
    this.x = x; this.y = y;
  }
  hide() { this.key = null; this.mode = null; this.spots = null; this.el.classList.add('hidden'); this.el.classList.remove('down'); }
  hideIf(prefix) { if (this.key && this.key.startsWith(prefix)) this.hide(); }
  tap(x, y) {
    const el = this.el; el.classList.remove('press'); void el.offsetWidth; el.classList.add('press');
    const r = this.rips[this.ri++ % this.rips.length]; r.style.left = x + 'px'; r.style.top = y + 'px';
    r.classList.remove('go'); void r.offsetWidth; r.classList.add('go');
  }
  update(dt) {
    if (!this.mode) return;
    if (this.mode === 'tap') {
      const S = this.spots[this.i], p = S && S.at();
      if (!p) {   // hidden or off screen: wait a moment, then try the next one
        this.el.classList.add('hidden'); this.lost += dt;
        if (this.lost > 0.5) { this.lost = 0; this.i = (this.i + 1) % this.spots.length; this.go(); }
        return;
      }
      this.lost = 0; this.t += dt;
      if (this.ph === 'move') {
        if (!this.dur) this.dur = Math.min(0.85, 0.32 + Math.hypot(p.x - this.fx, p.y - this.fy) / 1400);
        const k = ease(Math.min(1, this.t / this.dur)); this.x = this.fx + (p.x - this.fx) * k; this.y = this.fy + (p.y - this.fy) * k;
        if (this.t >= this.dur) { this.ph = 'tap'; this.t = 0; }
      } else {
        this.x = p.x; this.y = p.y;   // it follows the spot (a pea walks)
        const taps = S.taps ?? 1, gap = 0.24;
        if (this.n < taps && this.t >= 0.1 + this.n * gap) { this.n++; this.tap(p.x, p.y); }
        if (this.t >= 0.1 + Math.max(0, taps - 1) * gap + (S.hold ?? 0.75)) { this.i = (this.i + 1) % this.spots.length; this.go(); }
      }
    }
    this.el.classList.remove('hidden');
    const [hx, hy] = this.hot();
    this.el.style.transform = `translate3d(${(this.x - hx).toFixed(1)}px, ${(this.y - hy).toFixed(1)}px, 0)`;
  }
}

// ================= the spotlight: the lobby dims, with a hole around each thing the card talks about =================
class Spot {
  constructor() {
    const s = this.el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'tutDim'; s.classList.add('hidden');
    s.innerHTML = '<defs><mask id="tutMask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="#fff"/>'
      + '<rect class="h" fill="#000"/><rect class="h" fill="#000"/><rect class="h" fill="#000"/></mask></defs><rect width="100%" height="100%" fill="rgba(8,5,22,.6)" mask="url(#tutMask)"/>';
    document.body.appendChild(s);
    this.holes = [...s.querySelectorAll('.h')].map(el => ({ el, x: 0, y: 0, w: 0, h: 0, r: 12 })); this.els = [];
  }
  show(els) { this.els = els; if (this.el.classList.contains('hidden')) { this.el.classList.remove('hidden'); for (const H of this.holes) H.w = H.h = 0; } }
  hide() { this.el.classList.add('hidden'); }
  update(dt) {
    if (this.el.classList.contains('hidden')) return;
    const k = 1 - Math.exp(-dt * 11);
    this.holes.forEach((H, i) => {
      const e = this.els[i], b = e && e.offsetParent !== null ? e.getBoundingClientRect() : null;
      let tx, ty, tw, th, tr = H.r;
      if (b && b.width > 0) {   // a new hole opens from the middle of its button
        const p = 7; tx = b.left - p; ty = b.top - p; tw = b.width + p * 2; th = b.height + p * 2;
        tr = Math.min((parseFloat(getComputedStyle(e).borderTopLeftRadius) || 10) + p, th / 2);
        if (H.w < 1) { H.x = tx + tw / 2; H.y = ty + th / 2; }
      } else { tx = H.x + H.w / 2; ty = H.y + H.h / 2; tw = th = 0; }
      H.x += (tx - H.x) * k; H.y += (ty - H.y) * k; H.w += (tw - H.w) * k; H.h += (th - H.h) * k; H.r += (tr - H.r) * k;
      const on = H.w > 0.5, a = H.el;
      a.setAttribute('x', H.x.toFixed(1)); a.setAttribute('y', H.y.toFixed(1)); a.setAttribute('width', on ? H.w.toFixed(1) : 0); a.setAttribute('height', on ? H.h.toFixed(1) : 0);
      a.setAttribute('rx', Math.max(0, Math.min(H.r, H.w / 2, H.h / 2)).toFixed(1));
    });
  }
}

const MOUSE = b => `<svg class="d-mouse ${b}" viewBox="0 0 30 42" aria-hidden="true"><rect x="2" y="2" width="26" height="38" rx="13" fill="#0b0918" stroke="rgba(255,255,255,.55)" stroke-width="2"/><path class="lb" d="M4 16 V15 A11 11 0 0 1 14 4.05 V16 Z"/><path class="rb" d="M16 4.05 A11 11 0 0 1 26 15 V16 H16 Z"/></svg>`;

export class Tutorial {
  constructor(app) {
    this.app = app; this.si = -1; this.lobbyT = 0; this.stepT = 0; this.g = null; this.tip = null; this.tipQ = []; this.cnt = null; this.nice = 0;
    const d = app.save.d; if (!d.tut || typeof d.tut !== 'object') d.tut = { tour: 0, hints: 1, seen: {} };
    if (!d.tut.seen || typeof d.tut.seen !== 'object') d.tut.seen = {};
    this.T = d.tut;
    // the lobby card
    const c = this.card = document.createElement('div'); c.id = 'tutCard'; c.className = 'hidden';
    c.innerHTML = `<div class="tc-top"><span class="tc-ic"></span><small class="tc-step"></small><button class="tc-skip">Skip tutorial</button></div>
      <div class="tc-bar"><i></i></div>
      <div class="tc-body"><div class="tc-demo"></div><h3 class="tc-title"></h3><p class="tc-text"></p></div>
      <div class="tc-foot"><div class="tc-dots"></div><button class="tc-back btn ghost">Back</button><button class="tc-next btn orange">Next</button></div>`;
    document.body.appendChild(c);
    c.querySelector('.tc-next').addEventListener('click', () => this.next());
    c.querySelector('.tc-back').addEventListener('click', () => this.back());
    c.querySelector('.tc-skip').addEventListener('click', () => this.skip());
    // glowing rings around what a card or tip talks about
    this.rings = [0, 1, 2].map(() => { const r = document.createElement('div'); r.className = 'tut-ring hidden'; document.body.appendChild(r); return r; });
    // the little tip in a run and in the shop / inventory: its step, words, cartoon, progress and the cheer
    const t = this.tipEl = document.createElement('div'); t.id = 'tutTip'; t.className = 'hidden';
    t.innerHTML = '<span class="tt-ic"></span><div class="tt-tx"><small class="tt-step"></small><b></b><span></span><div class="tt-demo"></div><div class="tt-prog"></div></div>'
      + '<i class="tt-ok">✓</i><b class="tt-nice"></b><div class="tt-burst">' + Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--c:${['#ffd23f', '#6bdc6a', '#ffffff', '#ff9a3a', '#7ae8ff'][i % 5]}"></i>`).join('') + '</div>'
      + '<button class="tt-x" aria-label="Close tip">✕</button>';
    document.body.appendChild(t);
    t.querySelector('.tt-x').addEventListener('click', () => { if (this.tip) { this.app.audio.ui('back'); this.finishTip(); } });
    // the hand, the spotlight and the ghost joystick
    this.hand = new Hand(); this.spot = new Spot();
    const j = this.joyEl = document.createElement('div'); j.id = 'tutJoy'; j.className = 'hidden'; j.innerHTML = '<i></i><b>Slide to walk</b>';
    document.body.appendChild(j); this.joyT = 0; this.joyWait = 0;
    $('bHelp').addEventListener('click', () => { this.app.audio.ui('click'); this.startTour(); });
    $('setTut').addEventListener('click', () => this.review());
    addEventListener('keydown', e => {
      if (this.si < 0 || this.card.classList.contains('hidden') || e.target.closest('input, select, textarea')) return;
      if (e.code === 'Enter' || e.code === 'ArrowRight') { e.preventDefault(); this.next(); } else if (e.code === 'ArrowLeft') { e.preventDefault(); this.back(); }
    });
    this.steps = this.makeSteps();
  }
  get touch() { return document.body.classList.contains('touch'); }
  key(a) { return keyOf(this.app.input.keys, a); }
  save() { this.app.save.write(); }
  get myCol() { return this.app.me.color || COLORS[0]; }

  // ================= 1. the lobby tour =================
  makeSteps() {
    const tch = () => this.touch;
    return [
      { ic: '👋', demo: 'welcome', title: 'Welcome to Bean Dungeons!', text: () => 'Fight your way through dungeons full of zombie peas and grab their loot. Here is how it all works, step by step.' },
      { ic: '🗺️', demo: 'map', hl: ['#lSummary', '#bMap'], tap: ['#bMap'], title: 'Choose a dungeon', text: () => 'Press *Map* to pick a *dungeon*, a *difficulty* and *how many waves*. The 10 dungeons get harder and harder, *Infinity* never ends and *Boss Rush* has all 10 bosses in a row.' },
      { ic: '🛒', demo: 'shop', hl: ['#bShop'], title: 'Shop', text: () => 'Peas drop *coins*. Spend them on new *weapons*: every weapon has its own attacks, 3 abilities and an ultimate.' },
      { ic: '🎒', demo: 'inv', hl: ['#bInv'], title: 'Inventory', text: () => 'Peas drop *armor* too. Put it on here, *fuse* pieces into rarer ones and *level up* your weapon to make its abilities evolve.' },
      { ic: '👒', demo: 'ward', hl: ['#bWard'], title: 'Wardrobe', text: () => 'Buy *hats*, *capes*, *skins* and *weapon skins* with your coins. *HIDE ARMOR* hides how your armor looks, but it still protects you.' },
      { ic: '👥', demo: 'party', hl: ['#bParty', '#lEmo'], title: 'Party', text: () => `Play together with up to *3 friends*: make a party and send them the code. Press *😀*${tch() ? '' : ' or *B*'} to wave, dance or say *GG*.` },
      { ic: '⚙️', demo: 'settings', hl: ['#bSettings', '#bHelp'], title: 'Settings', text: () => `Graphics, sound and ${tch() ? '*button size*' : '*your keys*'}. Press *Review tutorial* in there, or *?* at the top, to see this tutorial again.` },
      { ic: '⚔️', demo: 'play', hl: ['#bPlay'], title: 'Ready? Press PLAY!', text: () => 'Clear room after room of *waves*, pick an *upgrade* every 5 waves, fight a *boss* every 10 waves and beat the big boss at the end. I\'ll show you the controls in the dungeon!', last: true }
    ];
  }
  // the little looping cartoon on each card
  demo(id) {
    const me = this.myCol;
    switch (id) {
      case 'welcome':   // your bean runs up to a pea, swings, the pea pops and coins fly out
        return `<div class="tdm dw"><i class="d-gnd"></i><i class="d-pea"></i><i class="d-bean" style="--bc:${me}"><i class="d-sw"></i></i><i class="d-slash"></i>`
          + [[-18, -30, -26], [2, -38, 2], [18, -28, 26]].map(([cx, cy, fx]) => `<em class="coin d-coin" style="--cx:${cx}px;--cy:${cy}px;--fx:${fx}px"></em>`).join('') + '<b class="d-plus">+12</b></div>';
      case 'map':       // a gold frame picks one dungeon after another; difficulty and waves change with it
        return '<div class="tdm dmap">' + [['#7a5cff', '#d9ccff', '💎'], ['#2e7d32', '#b5e06a', '🌲'], ['#b23a0c', '#ffa040', '🌋']].map(([a, b, e], i) => `<i class="d-tile" style="left:${14 + i * 54}px;--a:${a};--b:${b}">${e}</i>`).join('')
          + '<i class="d-pick"></i><div class="d-tick" style="top:14px"><span style="color:#7dff8a">Easy</span><span style="color:#ffd23f">Medium</span><span style="color:#ff6a4a">Hard</span></div>'
          + '<div class="d-tick" style="top:46px"><span>20 waves</span><span>30 waves</span><span>∞ Infinity</span></div></div>';
      case 'shop': {    // a coin flies into a weapon card, it's bought, and its 3 abilities and ultimate pop up
        const W = WEAPONS.katana, ics = W.abil.map((a, i) => { const D = i < 3 ? ABIL[a] : ULTS[a]; return D ? icon(D.icon[0], D.icon[1] || D.elem, 64) : ''; });
        return `<div class="tdm dshop"><i class="d-fly"><em class="coin"></em></i><div class="d-wc" style="--c1:${W.col[1]};--c2:${W.col[2]}"><i class="d-swq"></i><b>${esc(W.name)}</b><span class="d-pr"><em class="coin"></em>${W.price}</span><span class="d-ok">BOUGHT ✓</span></div>`
          + `<div class="d-ab">${ics.map((s, i) => `<span class="a${i}${i === 3 ? ' u' : ''}"><img src="${s}" alt=""><i>${'ERTV'[i]}</i></span>`).join('')}</div></div>`;
      }
      case 'inv': {     // three Rare pieces fuse into an Epic one; then your weapon levels up and evolves
        const a = armorThumb('crystal', 'helmet', 2, 64), b = armorThumb('crystal', 'helmet', 3, 64), pic = u => u ? `<img src="${u}" alt="">` : '🪖';
        const W = WEAPONS[this.app.me.wid] || WEAPONS.basic;
        return '<div class="tdm dinv">' + [0, 1, 2].map(i => `<i class="d-it r2 f${i}">${pic(a)}</i>`).join('') + `<i class="d-flash"></i><i class="d-it r3 d-big">${pic(b)}</i><b class="d-tag">FUSE!</b>`
          + `<i class="d-swq" style="--c1:${W.col[1]};--c2:${W.col[2]}"></i><span class="d-l4">Lv 4</span><span class="d-l5">Lv 5</span><div class="d-bar"><i></i></div><b class="d-evo">★ EVOLVED!</b></div>`;
      }
      case 'party': {   // the party code, then three friends drop in and everybody jumps
        const cs = [me, ...COLORS.filter(c => c !== me).slice(0, 3)];
        return `<div class="tdm dparty"><i class="d-gnd"></i>${cs.map((c, i) => `<i class="d-bean pb${i}" style="--bc:${c};left:${72 + i * 44}px"></i>`).join('')}<b class="d-code">BEAN42</b></div>`;
      }
      case 'ward':      // HIDE ARMOR flips on and the helmet poofs away, then hats pop on one after another
        return `<div class="tdm dward"><i class="d-gnd"></i><i class="d-bean" style="--bc:${me}"></i><i class="d-hat hm">🪖</i><i class="d-hat h0">🧢</i><i class="d-hat h1">🎩</i><i class="d-hat h2">👑</i><i class="d-spk">✨</i>`
          + '<i class="d-tg"><i></i></i><b class="d-tl">HIDE ARMOR</b></div>';
      case 'settings':  // gears turn, sliders slide, and the ? button glows
        return '<div class="tdm dset"><i class="d-gear">⚙️</i><i class="d-gear s">⚙️</i><div class="d-sl" style="top:20px"><small>🔊</small><i><b></b></i></div><div class="d-sl two" style="top:48px"><small>✨</small><i><b></b></i></div><i class="d-q">?</i></div>';
      case 'play': {    // your bean hops along the waves, past an upgrade, to the boss
        const nodes = [22, 50, 78, 106, 134].map((x, i) => `<i class="d-node" style="left:${x}px">${i + 1}</i>`).join('');
        return `<div class="tdm dplay"><i class="d-track"></i><i class="d-fill"></i>${nodes}<i class="d-node up" style="left:168px">⬆</i><i class="d-node dots" style="left:202px">···</i><i class="d-node boss" style="left:240px">👑</i>`
          + `<i class="d-run"><i class="d-bean" style="--bc:${me}"></i></i><b class="d-upc">UPGRADE!</b><b class="d-win">WIN!</b></div>`;
      }
    }
    return '';
  }
  startTour() {
    this.T.tour = 0; this.T.hints = 1; this.T.seen = {}; this.save();
    this.si = 0; this.lobbyT = 0; $('bPlay').classList.remove('tut-glow'); this.renderCard();
  }
  // the big REVIEW TUTORIAL button in Settings: the whole tutorial again. In the lobby the tour starts right away;
  // in a run (pause menu -> Settings) the game goes on and the control tips start again from STEP 1, and the tour
  // shows the next time you are in the lobby
  review() {
    const a = this.app; a.audio.ui('click');
    $('settings').classList.add('hidden'); a.keyListen = null; $('keyNote').textContent = '';
    if (!a.game) return this.startTour();
    this.T.tour = 0; this.T.hints = 1; this.T.seen = {}; this.save();
    this.runStart(a.game);
    if (!$('pause').classList.contains('hidden')) a.ui.togglePause(a.game);
  }
  next() { if (this.si < 0) return; if (this.si >= this.steps.length - 1) return this.endTour(); this.si++; this.app.audio.ui('click'); this.renderCard(1); }
  back() { if (this.si <= 0) return; this.si--; this.app.audio.ui('back'); this.renderCard(-1); }
  endTour() { this.si = -1; this.T.tour = 1; this.save(); this.cardHide(); this.hideRings(); $('bPlay').classList.add('tut-glow'); this.app.audio.ui('ready'); }
  // skipping turns the whole tutorial off (the tips in a run too); "?" brings it back
  skip() { this.si = -1; this.T.tour = 1; this.T.hints = 0; this.save(); this.cardHide(); this.hideRings(); this.app.audio.ui('back'); }
  // dir: 1 = Next (the new step slides in from the right), -1 = Back, 0 = the card pops up
  renderCard(dir = 0) {
    const S = this.steps[this.si], c = this.card, q = s => c.querySelector(s), n = this.steps.length; if (!S) return;
    q('.tc-ic').textContent = S.ic; q('.tc-step').textContent = `STEP ${this.si + 1} OF ${n}`;
    q('.tc-bar i').style.width = ((this.si + 1) / n * 100).toFixed(1) + '%';
    q('.tc-demo').innerHTML = this.demo(S.demo);
    q('.tc-title').textContent = S.title; q('.tc-text').innerHTML = fmt(S.text());
    q('.tc-dots').innerHTML = this.steps.map((_, i) => `<i class="${i === this.si ? 'on' : i < this.si ? 'done' : ''}"></i>`).join('');
    q('.tc-back').classList.toggle('hidden', this.si === 0);
    q('.tc-next').textContent = S.last ? 'Let\'s go!' : 'Next';
    const shown = !c.classList.contains('hidden'), b = q('.tc-body');
    c.classList.remove('hidden'); document.body.classList.add('tutour');
    if (shown && dir) { b.style.setProperty('--dir', dir); b.classList.remove('slide'); void b.offsetWidth; b.classList.add('slide'); }
    else { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    this.hand.hideIf('step'); this.stepT = 0;   // it comes again from the Next button
  }
  cardHide() { this.card.classList.add('hidden'); document.body.classList.remove('tutour'); this.spot.hide(); this.hand.hideIf('step'); }
  // the lobby is on screen with nothing open on top of it
  lobbyFree() {
    const a = this.app;
    return !a.game && a.lobby.on && !a.shop.on && !a.inv.on && ['mapPanel', 'partyPanel', 'settings'].every(id => $(id).classList.contains('hidden'));
  }
  updateTour(dt) {
    const S = this.steps[this.si];
    this.ringOn(S.hl); this.spot.show((S.hl || []).map(s => document.querySelector(s))); this.spot.update(dt);
    const taps = S.tap || S.hl; this.stepT += dt;
    if (!taps || this.stepT < 0.3) { this.hand.hideIf('step'); return; }
    const L = taps.map(s => ({ at: mid(s, { dx: 0.22, dy: 0.12 }), taps: 1, hold: 0.8 }));
    this.hand.show('step' + this.si, L.length > 1 ? L : one(L[0].at, 1, 0.8), mid('#tutCard .tc-next', { dy: 0 })());
  }

  // ================= 2. tips in your first run, 3. tips in the shop and inventory =================
  // w: when it may show (an event happened), done: you did it, max: it goes away by itself after this many seconds
  makeTips() {
    const t = this, tch = () => t.touch, k = a => `[${t.key(a)}]`;
    const inf = () => t.g && t.g.cfg.mode === 'infinity', rush = () => t.g && t.g.cfg.mode === 'rush';
    return [
      // events first: they are shown as soon as they happen
      { id: 'upgrade', ic: '⬆️', title: 'Upgrade time!', text: () => rush() ? 'After every boss you pick an *upgrade* that makes you stronger. Choose one!' : 'Every 5 waves you pick an *upgrade* that makes you stronger. Choose one!', w: g => g.state === 'upgrade', done: g => g.state !== 'upgrade', up: true, inline: 'upTip' },
      { id: 'boss', ic: '👑', title: 'Boss fight!', text: () => 'Watch the floor: when a *warning* shows up, *dodge* out of it. Keep hitting the boss!', w: g => g.boss && !g.boss.introActive && !g.boss.dead, max: 9 },
      { id: 'ult', ic: '🔥', hl: ['#abar .abil.ult'], title: 'Your ultimate is ready!', text: () => tch() ? 'The big button is *on fire*: tap it for a huge attack!' : `The ${k('V')} button is *on fire*: press it for a huge attack!`, w: g => g.local.ult >= 1, done: () => t.cnt.ult > t.tip.c0.ult, max: 14 },
      { id: 'wave', ic: '🎯', title: () => rush() ? 'Boss Rush!' : inf() ? 'Endless waves!' : 'Beat the waves!', text: () => (rush() ? 'All *10 bosses*, one after the other. Between them you heal and pick an upgrade. ' : inf() ? 'The peas keep coming and get harder every wave. How long can you last? ' : 'The gates are locked: beat every *wave* of peas to open them. ') + (tch() ? '*Tap a pea* to lock on to it.' : '*Click a pea* to lock on to it.'), w: g => g.wave > 0, done: () => t.cnt.lock > 0, max: 10, minT: 3 },
      { id: 'golden', ic: '💰', title: 'A golden pea!', text: () => 'It runs away with a bag of *coins*: every hit makes coins fly out. Catch it before it digs away!', w: g => g.enemies.some(e => e.kind === 'golden' && e.st !== 'dead'), max: 8 },
      { id: 'revive', ic: '💚', title: 'A friend is down!', text: () => 'Stand in the *green ring* around them for 3 seconds to *revive* them.', w: g => !g.dead && !g.spec && [...g.remotes.values()].some(r => !r.alive), max: 9 },
      { id: 'loot', ic: '🛡️', title: 'You found armor!', text: () => 'It went into your bag. Put it on in the *Inventory* after the run to get stronger.', w: g => g.found.length > 0, max: 7 },
      // the controls, one step after another, from the start of your first run
      { id: 'move', ic: '🕹️', title: 'Walk', text: () => tch() ? 'Put your *left thumb* down anywhere on the left side and slide it.' : `Walk with ${['up', 'left', 'down', 'right'].map(k).join(' ')}.`, done: () => t.cnt.dist > 5, ctl: true },
      { id: 'attack', ic: '⚔️', hl: ['#tbtns .atk'], title: 'Attack', text: () => tch() ? 'Tap *ATTACK* 3 times. Hold it down for a combo!' : '*Click* to attack, 3 times. Hold the button down for a combo!', done: () => t.cnt.atk >= 3, ctl: true },
      { id: 'dodge', ic: '💨', hl: ['#tbtns .dge', '#tbtns .jmp'], title: 'Dodge and jump', text: () => tch() ? '*DODGE* rolls you away: nothing can hit you while you roll. *JUMP* jumps.' : `${k('dodge')} or *right click* rolls you away: nothing can hit you while you roll. ${k('jump')} jumps.`, done: () => t.cnt.roll > 0, ctl: true },
      { id: 'abil', ic: '✨', hl: ['#abar .abil[data-slot="E"]', '#abar .abil[data-slot="R"]', '#abar .abil[data-slot="T"]'], title: 'Abilities', text: () => tch() ? 'The 3 square buttons are your *abilities*. Try one! Each needs a moment to charge again.' : `${k('E')} ${k('R')} ${k('T')} are your *abilities*. Try one! Each needs a moment to charge again.`, done: () => t.cnt.abil > 0, ctl: true },
      // the shop and the inventory, the first time you open them
      { id: 'shop', ic: '🛒', scr: 'shop', title: 'The weapon shop', text: () => `${tch() ? 'Tap' : 'Click'} a weapon to see it, and an ability to watch it in action. *BUY* it with coins, then *EQUIP* it.`, max: 12 },
      { id: 'inv', ic: '🎒', scr: 'inv', hl: ['#iBest', '#iFuse'], title: 'Your armor', text: () => '*EQUIP BEST* puts on your strongest pieces. *FUSE* turns a few pieces of the same rarity into a rarer one.', max: 12 },
      { id: 'invw', ic: '⚔️', scr: 'invw', title: 'Weapon levels', text: () => 'Spend coins to *level up* your weapon. At level 5, 10, 15 and 20 one of its abilities *evolves* into a much stronger one!', max: 12 }
    ];
  }
  // the little cartoon in a tip: on PC the keys and mouse buttons press (your own keys); the boss, armor and
  // lock-on cartoons show on every screen (on touch the hand shows the controls on the real buttons instead)
  tipDemo(D) {
    const pc = !this.touch, me = this.myCol, k = a => esc(this.key(a) || '?');
    const cap = (txt, d, T) => `<i class="k-cap pz" style="--d:${d}s;--T:${T}s">${txt}</i>`;
    const img = s => { const e = document.querySelector(`#abar .abil[data-slot="${s}"] img`); return e && e.src ? `<img src="${e.src}" alt="">` : ''; };
    const bean = `<i class="d-bean" style="--bc:${me}"></i>`;
    switch (D.id) {
      case 'move': return pc ? `<div class="k-wasd">${cap(k('up'), 0, 2.8)}${cap(k('left'), 2.1, 2.8)}${cap(k('down'), 1.4, 2.8)}${cap(k('right'), 0.7, 2.8)}</div><div class="d-ar"><i class="d-mv">${bean}</i></div>` : '';
      case 'attack': return pc ? `${MOUSE('l')}<div class="d-cmb"><i>1</i><i>2</i><i>3</i><b>COMBO!</b></div>` : '';
      case 'dodge': return pc ? `${cap(k('dodge'), 0, 3)}<small class="d-or">or</small>${MOUSE('r')}<div class="d-ar w"><i class="d-roll g">${bean}</i><i class="d-roll">${bean}</i></div>` : '';
      case 'abil': return pc ? ['E', 'R', 'T'].map((s, i) => `<span class="d-ab1" style="--d:${i * 0.9}s">${cap(k(s), i * 0.9, 2.7)}${img(s)}</span>`).join('') : '';
      case 'ult': return pc ? `<span class="d-ab1 u" style="--d:0s">${cap(k('V'), 0, 2)}${img('V')}</span>` : '';
      case 'boss': return `<div class="d-ar boss"><i class="d-warn"></i><i class="d-dodge">${bean}</i></div>`;
      case 'loot': { const it = this.g && this.g.found[0], u = it ? itemThumb(it, 64) : ''; return `<div class="d-loot"><i class="d-drop">${u ? `<img src="${u}" alt="">` : '🛡️'}</i><i class="d-bag">🎒</i><b>+1</b></div>`; }
      case 'wave': return `<div class="d-ar lock"><i class="d-pea"></i><i class="d-ret"></i><i class="d-ptr" style="${pc ? '--px:33px;--py:20px' : '--px:26px;--py:21px'}">${pc ? CURSOR : '👆'}</i></div>`;
    }
    return '';
  }
  // a new run started: count what you do from now on
  runStart(g) {
    this.g = g; this.tipQ = this.makeTips(); this.hideTip(); this.runT = 0; this.peaE = null;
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
  quiet(g) { return !(g.intro && g.intro.active) && !g.cine.active && !(g.boss && g.boss.introActive) && !g.paused && !g.dead && g.state !== 'over' && g.state !== 'shop' && $('pause').classList.contains('hidden') && !document.body.classList.contains('cine'); }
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
  // nothing of the tutorial on screen in a run (a film, the pause menu...)
  runOff() { this.tipEl.classList.add('hidden'); this.hideRings(); this.hand.hide(); this.joyOff(); }
  updateRun(dt, g) {
    this.watch(g);
    if (!this.T.hints) { if (this.tip) this.hideTip(); return; }
    const can = this.quiet(g) || g.state === 'upgrade'; if (can) this.runT += dt;
    let cur = this.tip;
    if (cur && cur.def.scr) { this.hideTip(); cur = null; }
    if (!can) { this.runOff(); return; }
    const want = this.pickTip(g);
    // an event takes over from a control tip (that one comes back later), from a less important event that has
    // been up a moment (counted as read after 4 s), and the upgrade pick takes over from anything
    if (cur && want && want !== cur.def && cur.ok <= 0 && !want.ctl) {
      const Q = this.tipQ, more = Q.indexOf(want) < Q.indexOf(cur.def);
      if (cur.def.ctl || want.up || (more && cur.t > 2.5)) { if (!cur.def.ctl && cur.t > 4) this.T.seen[cur.def.id] = 1; this.hideTip(); cur = null; }
    }
    if (!cur) { if (want) this.showTip(want); return; }
    const D = cur.def;
    if (D.inline) { cur.t += dt; if (D.done(g)) this.finishTip(); else this.showHand(D, cur, dt); return; }
    if (g.state === 'upgrade' && !D.up) { this.runOff(); return; }
    this.tipEl.classList.remove('hidden'); cur.t += dt;
    this.progress(D);
    if (cur.ok > 0) { cur.ok -= dt; if (cur.ok <= 0) this.finishTip(); else this.placeTip(); return; }
    if (D.done && D.done(g) && cur.t > (D.minT || 0.6)) { this.cheer(cur); return; }
    if (D.max && cur.t > D.max) { this.finishTip(); return; }
    this.placeTip(); this.showHand(D, cur, dt);
  }
  // you did it: the tip turns green, a check, a burst and a "Nice!", then the next step comes
  cheer(cur) {
    cur.ok = 0.95; const el = this.tipEl;
    el.querySelector('.tt-nice').textContent = PRAISE[this.nice++ % PRAISE.length];
    el.classList.add('ok'); this.progress(cur.def, true); this.hideRings(); this.hand.hide(); this.joyOff(); this.app.audio.ui('ready');
  }
  // how far along a step is: walking fills a bar, attacking lights three pips
  progress(D, full) {
    const C = this.cnt, P = this.tipEl.querySelector('.tt-prog').firstChild; if (!P || !C) return;
    if (D.id === 'move') P.style.setProperty('--p', full ? 1 : Math.min(1, C.dist / 5).toFixed(3));
    else if (D.id === 'attack') [...P.children].forEach((e, i) => e.classList.toggle('on', full || i < C.atk));
  }
  // the hand showing how to do what the tip says (on touch: the real buttons; walking: the ghost joystick); it
  // comes once the tip has popped up
  showHand(D, cur, dt) {
    if (cur.t < 0.35) return;
    if (D.id === 'move' && this.touch) { this.joyRun(dt); return; }
    this.joyOff();
    const S = this.handSpots(D.id);
    if (S) this.hand.show('tip:' + D.id, S, this.tipCorner(D)); else this.hand.hideIf('tip:');
  }
  handSpots(id) {
    switch (id) {
      case 'wave': return one(() => this.peaPt(), 1, 1.1);
      case 'upgrade': {   // it glides over the cards (not once you picked and wait for your party)
        const L = [...document.querySelectorAll('#upCards .card')].slice(0, 3).map(e => { const at = mid(e, { dx: 0.3, dy: 0.22 }); return { at: () => $('upWait').classList.contains('hidden') ? at() : null, taps: 0, hold: 0.55 }; });
        return L.length ? L : null;
      }
    }
    if (!this.touch) return null;
    switch (id) {
      case 'attack': return one(mid('#tbtns .atk', { dy: 0.05 }), 3);
      case 'dodge': return [{ at: mid('#tbtns .dge', { dy: 0.05 }) }, { at: mid('#tbtns .jmp', { dy: 0.05 }) }];
      case 'abil': return ['E', 'R', 'T'].map(s => ({ at: mid(`#abar .abil[data-slot="${s}"]`) }));
      case 'ult': return one(mid('#abar .abil.ult'), 1);
    }
    return null;
  }
  // where the hand comes from: the tip (or the upgrade screen's line)
  tipCorner(D) { const r = (D && D.inline ? $(D.inline) : this.tipEl).getBoundingClientRect(); return { x: r.right - 30, y: r.bottom - 8 }; }
  // the pea the hand taps to show locking on: the nearest one on screen, kept until it dies or walks off screen
  peaPt() {
    const g = this.g; if (!g || !g.stage || g.target) return null;
    const live = e => e && e.st !== 'dead' && e.st !== 'rise' && g.enemies.includes(e), P = this._pp || (this._pp = { x: 0, y: 0, vis: true });
    const cover = [this.tipEl, $('hpBox')].map(el => el.getBoundingClientRect()).filter(r => r.width > 0);
    const at = e => {
      const sc = e.scale || 1; g.stage.toScreen(e.x, (e.y || 0) + 0.7 * sc, e.z, P);
      if (!P.vis || P.x < 30 || P.y < 70 || P.x > innerWidth - 30 || P.y > innerHeight - 30) return null;
      for (const r of cover) if (P.x > r.left - 24 && P.x < r.right + 24 && P.y > r.top - 24 && P.y < r.bottom + 44) return null;   // hidden under the tip
      return { x: P.x, y: P.y };
    };
    let e = this.peaE, p = live(e) ? at(e) : null;
    if (!p) {
      e = null; let bd = 1e9; const L = g.local;
      for (const q of g.enemies) { if (!live(q)) continue; const d = Math.hypot(q.x - L.x, q.z - L.z); if (d < bd && at(q)) { bd = d; e = q; } }
      this.peaE = e; p = e ? at(e) : null;
    }
    return p;
  }
  // the ghost joystick: a thumb slides its knob round and round where your left thumb goes; it steps aside while
  // your own thumb is on the screen
  joyRun(dt) {
    const j = this.joyEl;
    if (this.app.input.joy) this.joyWait = 1.4;
    if (this.joyWait > 0) { this.joyWait -= dt; j.classList.add('hidden'); this.hand.hideIf('joy'); return; }
    if (j.classList.contains('hidden')) { j.classList.remove('hidden'); this.joyT = 0; }
    const bx = Math.max(96, innerWidth * 0.2), ab = $('abar').getBoundingClientRect();
    let by = Math.min(innerHeight - 100, innerHeight * 0.72);
    if (ab.width > 0 && ab.left < bx + 72 && ab.top < by + 100) by = Math.max(innerHeight * 0.42, ab.top - 104);
    this.joyT += dt; const a = this.joyT * 2.4 - Math.PI / 2, kx = Math.cos(a) * 30, ky = Math.sin(a) * 30;
    j.style.left = bx + 'px'; j.style.top = by + 'px'; j.firstChild.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    this.hand.drag('joy', bx + kx, by + ky);
  }
  joyOff() { this.joyEl.classList.add('hidden'); this.hand.hideIf('joy'); }
  updateScreen(dt) {
    const a = this.app, scr = a.shop.on ? 'shop' : a.inv.on ? (a.inv.tab === 'weapon' ? 'invw' : 'inv') : null;
    if (this.tip && (!this.tip.def.scr || this.tip.def.scr !== scr)) this.hideTip();
    if (!scr || !this.T.hints || this.T.seen[scr]) { if (!this.tip) { this.hideRings(); this.hand.hideIf('scr:'); } return; }
    if (!this.tip) { const D = (this.scrTips || (this.scrTips = this.makeTips().filter(x => x.scr))).find(x => x.scr === scr); if (D) this.showTip(D); }
    const cur = this.tip; if (!cur) return;
    cur.t += dt; if (cur.t > cur.def.max) { this.finishTip(); return; }
    this.placeTip();
    if (cur.t > 0.35) this.hand.show('scr:' + scr, this.screenSpots(scr), this.tipCorner());
  }
  // in the shop: a weapon, one of its abilities, then BUY (or EQUIP); in the inventory: EQUIP BEST, then FUSE
  screenSpots(scr) {
    const V = { check: true };
    if (scr === 'shop') return [
      { at: mid(() => document.querySelector('#sList .wcard:not(.own)') || document.querySelector('#sList .wcard.on'), { ...V, dy: 0.15 }) },
      { at: mid('#sAbils button', V) },
      { at: () => mid('#sBuy', V)() || mid('#sEquip', V)() }
    ];
    if (scr === 'inv') return [{ at: mid('#iBest', V) }, { at: mid('#iFuse', V) }];
    return one(mid('#iWUp', V), 1);
  }
  showTip(D) {
    this.tip = { def: D, t: 0, ok: 0, c0: { ...this.cnt } }; const el = this.tipEl;
    this.hand.hide(); this.joyOff();
    if (D.inline) { const u = $(D.inline); u.innerHTML = esc(D.ic) + ' ' + fmt(D.text()); u.classList.remove('hidden'); this.app.audio.ui('chime'); return; }
    const ci = CTL.indexOf(D.id);
    el.querySelector('.tt-ic').textContent = D.ic; el.querySelector('.tt-step').textContent = ci >= 0 ? `STEP ${ci + 1} OF ${CTL.length}` : '';
    el.querySelector('.tt-tx > b').textContent = typeof D.title === 'function' ? D.title() : D.title;
    el.querySelector('.tt-tx > span').innerHTML = fmt(D.text());
    el.querySelector('.tt-demo').innerHTML = this.tipDemo(D);
    el.querySelector('.tt-prog').innerHTML = D.id === 'move' ? '<div class="tt-bar"><i></i></div>' : D.id === 'attack' ? '<div class="tt-pips"><i></i><i></i><i></i></div>' : '';
    el.classList.remove('hidden', 'ok', 'scr', 'pop'); el.classList.toggle('scr', !!D.scr); void el.offsetWidth; el.classList.add('pop');
    this.app.audio.ui('chime'); this.progress(D); this.placeTip();
  }
  finishTip() { const cur = this.tip; if (!cur) return; this.T.seen[cur.def.id] = 1; this.save(); this.hideTip(); }
  hideTip() {
    this.tip = null; this.tipEl.classList.add('hidden'); this.tipEl.classList.remove('ok'); this.tipEl.querySelector('.tt-demo').innerHTML = '';
    $('upTip').classList.add('hidden'); this.hideRings(); this.hand.hide(); this.joyOff();
  }
  // in a run the tip sits under your health bar (and your party's, and under the wave counter or boss bar on narrow
  // screens), in the shop and inventory under the top bar
  placeTip() {
    const el = this.tipEl, D = this.tip && this.tip.def; if (!D || D.inline) return;
    let top = 76;
    if (D.scr) { const st = document.querySelector(this.app.shop.on ? '#shop .stop' : '#inv .stop'), r = st && st.getBoundingClientRect(); if (r && r.height > 0) top = Math.max(top, r.bottom + 8); }
    else {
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
    const a = this.app; this.hand.look(this.touch);
    if (a.game) {
      if (this.si >= 0) this.cardHide();
      $('bPlay').classList.remove('tut-glow');
      if (a.game.spec) { if (this.tip) this.hideTip(); this.joyOff(); this.hideRings(); this.hand.hideIf('tip:'); this.hand.update(dt); return; }   // only watching
      if (a.game !== this.g) this.runStart(a.game);
      this.updateRun(dt, a.game); this.hand.update(dt); return;
    }
    if (this.g) { this.g = null; this.cnt = null; this.joyOff(); }
    if (a.shop.on || a.inv.on) { this.cardHide(); this.updateScreen(dt); this.hand.update(dt); return; }
    if (this.tip) this.hideTip();
    this.hand.hideIf('scr:');
    // the lobby: the tour starts by itself the first time
    if (!this.lobbyFree()) { this.cardHide(); this.hideRings(); return; }
    this.lobbyT += dt;
    if (this.si < 0 && !this.T.tour && this.lobbyT > 0.9) { this.si = 0; this.renderCard(); }
    if (this.si < 0) { this.hideRings(); this.spot.hide(); this.hand.hideIf('step'); return; }
    if (this.card.classList.contains('hidden')) this.renderCard();
    this.updateTour(dt); this.hand.update(dt);
  }
}
