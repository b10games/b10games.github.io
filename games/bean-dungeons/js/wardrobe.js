// The wardrobe: your bean up close in the lobby, and a panel where you try on and buy hats, things for your back,
// skins and weapon skins, pick your colour, and the big HIDE ARMOR button (hidden armor still protects you).
import { $, esc } from './ui.js';
import { COS, COS_TABS, cosItem, cosKey, cosThumb, cleanCos } from './cosmetics.js';
import { COLORS } from './save.js';
import { TOUCH, clamp } from './engine.js';
import { RARITY } from './armor.js';

const TAB_NOTE = { hat: 'A hat covers your helmet. Your helmet still protects you.', back: 'Capes and wings move when you run and jump.', pat: 'Most skins are painted in your own colour.', wsk: 'The skin goes on every weapon you hold.', col: 'Your bean\'s colour. Free to change any time.' };

export class Wardrobe {
  constructor(app) {
    this.app = app; this.on = false; this.tab = 'hat'; this.pick = null; this.yaw = -0.35; this.yawGoal = -0.35; this.yawV = 0; this.drag = null; this.queue = []; this.raf = 0;
    this.bind();
  }
  get save() { return this.app.save; }
  worn() { return cleanCos(this.save.d.cos); }
  open(tab) {
    const a = this.app; if (this.on) return;
    this.on = true; this.pick = null; if (tab) this.tab = tab; this.yawGoal = this.tab === 'back' ? Math.PI - 0.45 : -0.35; this.yaw = this.yawGoal;
    a.lobby.setWard(true); $('wardrobe').classList.remove('hidden'); $('wdHint').textContent = TOUCH ? 'Drag to turn your bean' : 'Drag with the mouse to turn your bean';
    this.preview(); this.render(); this.measure(); a.audio.ui('click');
  }
  close(quiet) {
    if (!this.on) return; const a = this.app;
    this.on = false; this.pick = null; this.drag = null; this.queue = [];
    a.lobby.tryCos = null; a.lobby.setWard(false); $('wardrobe').classList.add('hidden'); a.lobby.refresh();
    if (!quiet) a.audio.ui('back');
  }
  // where the panel is, so the camera can put your bean in the free part of the screen
  measure() { const r = document.querySelector('.wdpanel').getBoundingClientRect(); if (r.width) this.app.lobby.wardBox = { left: r.left / innerWidth, top: r.top / innerHeight }; }
  // the bean in front of you wears what you wear, plus the thing you're trying on
  preview() {
    const c = { ...this.worn() };
    if (this.pick && this.pick.kind !== 'col') c[cosKey(this.pick.kind)] = this.pick.id;
    this.app.lobby.tryCos = c; this.app.lobby.refresh();
  }
  owns(kind, id) { return !id || this.save.ownsCos(kind, id); }
  bind() {
    const a = this.app;
    $('bWard').addEventListener('click', () => this.open());
    $('wdBack').addEventListener('click', () => this.close());
    $('wdHide').addEventListener('click', () => {
      const s = this.save, on = !s.d.cos.x; s.hideArmor(on); a.cosChanged(); this.preview(); this.render();
      a.audio.ui(on ? 'lock' : 'equip'); const B = a.lobby.beans[0]; if (B) B.bean.play('twirl', { dur: 0.7 });
    });
    $('wdKits').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b && !b.disabled) this.kitAct(b); });
    $('wdTabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b || b.dataset.t === this.tab) return; this.setTab(b.dataset.t); });
    $('wdGrid').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) this.choose(b.dataset.id); });
    $('wdInfo').addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b) this.act(b.dataset.act); });
    addEventListener('keydown', e => { if (this.on && e.code === 'Escape') { e.stopImmediatePropagation(); this.close(); } }, true);
    addEventListener('resize', () => { if (this.on) requestAnimationFrame(() => this.measure()); });
    // drag on the 3D view turns your bean; it keeps turning a little when you let go
    const cv = a.canvas;
    cv.addEventListener('pointerdown', e => { if (this.on) this.drag = { id: e.pointerId, lx: e.clientX, t: performance.now(), v: 0 }; });
    addEventListener('pointermove', e => { const D = this.drag; if (!D || e.pointerId !== D.id) return; const now = performance.now(), da = (e.clientX - D.lx) * 0.012; D.lx = e.clientX; this.yaw += da; this.yawGoal = null; D.v = D.v * 0.5 + da / Math.max(0.008, (now - D.t) / 1000) * 0.5; D.t = now; });
    const up = e => { const D = this.drag; if (!D || e.pointerId !== D.id) return; this.drag = null; this.yawV = performance.now() - D.t > 120 ? 0 : clamp(D.v, -10, 10); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  // called by the lobby every frame while the wardrobe is open: how your bean is turned
  turn(dt) {
    if (!this.drag) { this.yaw += this.yawV * dt; this.yawV *= Math.exp(-3 * dt); if (this.yawGoal !== null && Math.abs(this.yawV) < 0.05) { let d = this.yawGoal - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 5); } }
    return this.yaw;
  }
  setTab(t) {
    this.tab = t; this.pick = null; this.yawGoal = t === 'back' ? Math.PI - 0.45 : t === 'wsk' ? -0.9 : -0.35; this.yawV = 0;
    this.preview(); this.render(); this.app.audio.ui('click');
  }
  // tap a card: things you own go on at once; others you try on, and the BUY button shows
  choose(id) {
    const a = this.app, s = this.save, t = this.tab;
    if (t === 'col') { if (!COLORS.includes(id)) return; a.me.color = id; s.set('color', id); a.net.updateProfile(); a.lobby.refresh(); a.lobby.renderParty(); this.render(); a.audio.ui('click'); return; }
    if (id === '-') { this.pick = null; if (this.worn()[cosKey(t)]) { s.wearCos(t, ''); a.cosChanged(); a.audio.ui('back'); } this.preview(); this.render(); return; }
    const it = cosItem(t, id); if (!it) return;
    if (this.owns(t, id)) {
      this.pick = null; const on = this.worn()[cosKey(t)] === id;
      s.wearCos(t, on ? '' : id); a.cosChanged(); this.preview(); this.render();
      if (!on) { a.audio.ui('equip'); this.cheer(); } else a.audio.ui('back');
      return;
    }
    this.pick = { kind: t, id }; this.preview(); this.render(); a.audio.ui('hover');
  }
  act(what) {
    const a = this.app, s = this.save, P = this.pick; if (!P) return;
    if (what === 'buy') {
      const it = cosItem(P.kind, P.id);
      if (!it || it.lvl || it.story) return;
      if (s.coins < it.price) { a.audio.ui('deny'); this.flash('You need ' + (it.price - s.coins).toLocaleString() + ' more coins'); return; }
      if (!s.buyCos(P.kind, P.id)) return;
      s.wearCos(P.kind, P.id); a.cosChanged(); this.pick = null; this.preview(); this.render(); a.lobby.renderCoins();
      a.audio.ui('buy'); this.cheer(true);
    } else if (what === 'cancel') { this.pick = null; this.preview(); this.render(); a.audio.ui('back'); }
  }
  cheer(big) {
    const a = this.app, B = a.lobby.beans[0]; if (!B) return;
    B.bean.play('cheer', { dur: 0.9 }); B.bean.say('joy', 1.2);
    const fx = a.stage.fx; fx.burst('magic', B.x, 1.2, B.z, { n: big ? 26 : 12, cols: ['#ffffff', '#ffd23f', '#a77bff'] });
    if (big) fx.ring({ x: B.x, z: B.z, r0: 0.3, r1: 1.6, dur: 0.5, cols: ['#ffffff', '#ffd23f', '#ff9a1a'] });
  }
  flash(text) { const n = $('wdNote'); n.textContent = text; n.classList.add('on'); clearTimeout(this.flT); this.flT = setTimeout(() => n.classList.remove('on'), 1800); }
  // ---------- your saved armor sets (the same three as in the Inventory): save what you wear, put a set on ----------
  renderKits() {
    const s = this.save;
    $('wdKits').innerHTML = '<span class="klab">ARMOR<br>SETS</span>' + [0, 1, 2].map(i => {
      const k = s.d.kits[i], on = s.kitOn(i), miss = k ? k.eq.filter(id => id < 0).length : 0;
      const dots = k ? `<span class="kdots">${k.eq.map(id => { const x = id > 0 && s.item(id); return `<i${x ? ` style="background:${RARITY[x.rar].col}"` : ''}></i>`; }).join('')}</span>` : '';
      return `<div class="kit${k ? '' : ' empty'}${on ? ' on' : ''}"><button class="kw" data-k="wear" data-i="${i}"${k ? '' : ' disabled'} title="${k ? 'Put on armor set ' + (i + 1) : 'Empty: press the disk to save the armor you wear now'}"><b>${k ? 'SET ' + (i + 1) : 'EMPTY'}${miss ? '<em>!</em>' : ''}</b>${dots}</button><button class="ks" data-k="save" data-i="${i}" title="Save the armor you wear now as set ${i + 1}">💾</button></div>`;
    }).join('');
  }
  kitAct(b) {
    const a = this.app, s = this.save, i = +b.dataset.i;
    if (b.dataset.k === 'save') {
      if (!s.d.eq.some(Boolean)) { a.audio.ui('deny'); this.flash('Put some armor on first (in the Inventory)'); return; }
      if (s.d.kits[i] && !s.kitOn(i) && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE?'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderKits(); }, 2500); return; }
      s.saveKit(i); a.audio.ui('equip', 2); this.flash(`Saved as armor set ${i + 1}!`);
    } else {
      const r = s.wearKit(i); if (!r) { a.audio.ui('deny'); return; }
      if (r.ch.length) { a.gearChanged(); this.preview(); const B = a.lobby.beans[0]; if (B) B.bean.play('twirl', { dur: 0.8 }); a.audio.ui('equip', 3); this.flash(`Armor set ${i + 1}!`); }
      else if (!r.miss) { a.audio.ui('click'); this.flash(`You already wear set ${i + 1}`); }
      if (r.miss) { a.audio.ui(r.ch.length ? 'equip' : 'deny'); this.flash(`${r.miss} piece${r.miss > 1 ? 's' : ''} of set ${i + 1} ${r.miss > 1 ? 'are' : 'is'} gone (sold or used up)`); }
    }
    this.renderKits();
  }
  // ---------- drawing the panel ----------
  render() {
    if (!this.on) return;
    const a = this.app, s = this.save, worn = this.worn(), t = this.tab;
    $('wdCoins').textContent = s.coins.toLocaleString();
    const hid = !!worn.x; $('wdHide').classList.toggle('on', hid);
    $('wdHideT').textContent = hid ? 'ARMOR HIDDEN' : 'HIDE ARMOR';
    $('wdHideS').textContent = hid ? 'Tap to show your armor again. It still protects you.' : 'Hide the look of your armor. It still protects you.';
    this.renderKits();
    $('wdTabs').innerHTML = COS_TABS.map(([k, n]) => `<button data-t="${k}" class="${k === t ? 'on' : ''}">${n}</button>`).join('');
    $('wdNoteTab').textContent = TAB_NOTE[t] || '';
    const g = $('wdGrid'); this.queue = [];
    if (t === 'col') {
      g.className = 'wdgrid cols';
      g.innerHTML = COLORS.map(c => `<button data-id="${c}" class="wdsw${a.me.color === c ? ' worn' : ''}" style="--c:${c}" aria-label="Colour ${c}"><i></i></button>`).join('');
      $('wdInfo').innerHTML = ''; $('wdInfo').classList.add('hidden'); return;
    }
    g.className = 'wdgrid';
    const cur = worn[cosKey(t)], P = this.pick, lvl = s.level;
    let html = `<button data-id="-" class="wdcard none${!cur ? ' worn' : ''}"><div class="th"><i class="nothing"></i></div><b>None</b><small>${!cur ? 'Wearing' : 'Take off'}</small></button>`;
    for (const it of COS[t]) {
      const own = this.owns(t, it.id), on = cur === it.id, lock = (!!it.lvl && lvl < it.lvl) || (!!it.story && !own), sel = P && P.id === it.id;
      const tag = on ? 'Wearing' : own ? 'Owned' : it.story ? 'Beat the Void Pod' : it.lvl ? `Bean level ${it.lvl}` : `<em class="coin"></em>${it.price.toLocaleString()}`;
      html += `<button data-id="${it.id}" class="wdcard${on ? ' worn' : ''}${own ? ' own' : ''}${lock ? ' locked' : ''}${sel ? ' sel' : ''}${!own && !it.lvl && !it.story && s.coins < it.price ? ' poor' : ''}"><div class="th"><img alt=""></div><b>${esc(it.name)}</b><small>${tag}</small></button>`;
    }
    g.innerHTML = html;
    // pictures: drawn a few per frame (the first time), so opening a tab never stutters
    [...g.querySelectorAll('button[data-id]')].forEach(b => { if (b.dataset.id !== '-') this.queue.push([b, t, b.dataset.id]); });
    this.pump();
    // the picked thing: what it costs, BUY
    const I = $('wdInfo');
    if (!P) { I.classList.add('hidden'); I.innerHTML = ''; return; }
    const it = cosItem(P.kind, P.id); I.classList.remove('hidden');
    if (it.story) I.innerHTML = `<div><b>${esc(it.name)}</b><small>Professor Pod's thank-you gift. Finish the story and beat the Void Pod in the Final Battle to win it!</small></div><button data-act="cancel" class="btn ghost">OK</button>`;
    else if (it.lvl) I.innerHTML = `<div><b>${esc(it.name)}</b><small>A reward for reaching bean level ${it.lvl} (you are level ${lvl}). Play runs to level up!</small></div><button data-act="cancel" class="btn ghost">OK</button>`;
    else {
      const can = s.coins >= it.price;
      I.innerHTML = `<div><b>${esc(it.name)}</b><small>Trying it on. ${can ? 'Buy it to keep it.' : 'You need ' + (it.price - s.coins).toLocaleString() + ' more coins.'}</small></div><button data-act="cancel" class="btn ghost">Back</button><button data-act="buy" class="btn ${can ? 'green' : 'ghost'}"${can ? '' : ' disabled'}>BUY <em class="coin"></em>${it.price.toLocaleString()}</button>`;
    }
  }
  pump() {
    if (this.raf) return;
    const step = () => {
      this.raf = 0; if (!this.on) return;
      const t0 = performance.now(), a = this.app;
      while (this.queue.length && performance.now() - t0 < 14) {
        const [b, kind, id] = this.queue.shift(); if (!b.isConnected) continue;
        const url = cosThumb(kind, id, { col: a.me.color, wid: a.me.wid }), img = b.querySelector('img'); if (img && url) img.src = url;
      }
      if (this.queue.length) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}
