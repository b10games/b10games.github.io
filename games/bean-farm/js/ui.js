// Everything on screen that isn't 3D: the HUD (portrait with XP and water bars, coins, clock, quest
// tracker, round tool slots), prompts, toasts, the dialogue box, and all the menus (backpack, shops,
// quest journal, build menu, wardrobe, mail, storage, map, settings) plus touch controls.
import { ITEMS, CROPS, TOOLS, BUILDS, CREATURES, VARIETIES, ACCESSORIES, ACC_SLOTS, RARITY, QUESTS, MAIN_ORDER, REGIONS, LEVEL_UNLOCKS, SHOPS, FIELD_SIZES, FIELD_COST, NPCS, xpFor } from './data.js';
import { WEATHER } from './sky.js';
import { AREAS, CORRIDORS } from './world.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hl = s => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');
const fmt = n => n >= 1e9 ? +(n / 1e9).toFixed(n >= 1e10 ? 1 : 2) + 'B' : n >= 1e6 ? +(n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + 'M' : n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : String(n);
export const TOOL_SVG = {
  hoe: '<svg viewBox="0 0 64 64"><path d="M14 54 L44 18" stroke="#8a5530" stroke-width="7" stroke-linecap="round"/><path d="M36 10 L56 14 L52 26 L40 22 Z" fill="#c9d3de" stroke="#1b2233" stroke-width="4" stroke-linejoin="round"/><path d="M14 54 L44 18" stroke="#1b2233" stroke-width="2" fill="none" opacity=".3"/></svg>',
  can: '<svg viewBox="0 0 64 64"><path d="M14 26 h28 v24 a4 4 0 0 1 -4 4 h-20 a4 4 0 0 1 -4 -4 z" fill="#5aa7d8" stroke="#1b2233" stroke-width="4" stroke-linejoin="round"/><path d="M42 32 L58 20" stroke="#5aa7d8" stroke-width="7" stroke-linecap="round"/><path d="M42 32 L58 20" stroke="#1b2233" stroke-width="2"/><path d="M20 26 a8 8 0 0 1 16 0" fill="none" stroke="#1b2233" stroke-width="4"/><circle cx="58" cy="17" r="4" fill="#59c7ff"/></svg>',
  seeds: '<svg viewBox="0 0 64 64"><path d="M18 22 Q32 14 46 22 L50 50 Q32 58 14 50 Z" fill="#e8d5a6" stroke="#1b2233" stroke-width="4" stroke-linejoin="round"/><path d="M24 14 Q32 22 40 14" fill="none" stroke="#1b2233" stroke-width="4"/><circle cx="32" cy="38" r="7" fill="#5cc94a" stroke="#1b2233" stroke-width="3"/></svg>',
  basket: '<svg viewBox="0 0 64 64"><path d="M10 30 h44 l-5 22 h-34 z" fill="#c99a5a" stroke="#1b2233" stroke-width="4" stroke-linejoin="round"/><path d="M18 30 Q32 6 46 30" fill="none" stroke="#1b2233" stroke-width="4"/><path d="M14 38 h36 M16 45 h32" stroke="#1b2233" stroke-width="2" opacity=".5"/><circle cx="26" cy="27" r="5" fill="#ff8a26" stroke="#1b2233" stroke-width="2"/><circle cx="37" cy="27" r="5" fill="#ff4a3a" stroke="#1b2233" stroke-width="2"/></svg>',
  fert: '<svg viewBox="0 0 64 64"><path d="M16 22 Q32 14 48 22 L52 52 Q32 60 12 52 Z" fill="#8a6a48" stroke="#1b2233" stroke-width="4" stroke-linejoin="round"/><path d="M32 30 l3 6 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 z" fill="#ffd23a" stroke="#1b2233" stroke-width="2"/></svg>'
};

export class UI {
  constructor(G) {
    this.G = G; this.panel = null; this.dlg = null; this.toasts = []; this.floats = [];
    this.root = $('#ui');
    this.root.innerHTML = `
      <div id="hud">
        <div id="me"><canvas id="face" width="128" height="128"></canvas><div id="lvl">1</div></div>
        <div id="bars"><div class="bar xp"><i></i><span></span></div><div id="coins"><b class="coin"></b><span>0</span></div></div>

        <div id="menubtns">
          <button data-k="Tab" title="Backpack (Tab)">🎒</button><button data-k="KeyJ" title="Quests (J)">📜</button><button data-k="KeyB" title="Build (B)">🔨</button><button data-k="KeyT" title="Emotes (T)">😄</button><button data-k="Escape" title="Menu (Esc)">⚙️</button>
        </div>
        <div id="track"></div>
        <div id="seedhint"></div>
        <div id="hotbar"></div>
        <div id="cursor"></div>
        <div id="croptip"></div>
        <div id="prompt"></div>
        <div id="buildhint"></div>
        <div id="banner"></div>
        <div id="toasts"></div>
        <div id="floats"></div>
      </div>
      <div id="dialog"><div class="tab"></div><div class="text"></div><div class="choices"></div><div class="next">▼</div></div>
      <div id="panel"><div class="box"><div class="head"><h2></h2><button class="x">✕</button></div><div class="tabs"></div><div class="body"></div></div></div>
      <div id="emotes"></div>
      <div id="touch"><div id="joy"><div id="knob"></div></div><div id="tbtns"><button id="tb-act">E</button><button id="tb-jump">⤒</button><button id="tb-run">🏃</button></div></div>
      <div id="cinebars"><div class="top"></div><div class="bot"><span id="cinecap"></span><button id="cineskip">Skip ⏭</button></div></div>
      <div id="fade"></div>`;
    this.hot = $('#hotbar');
    // the seed bar: tap a seed, then tap the field
    this.hot.addEventListener('click', e => {
      const sl = e.target.closest('.slot'); if (!sl) return;
      if (sl.dataset.id === 'shop') { G.sfx.click(); G.goShop(); return; }
      G.select(sl.dataset.id);
    });
    this.root.querySelectorAll('#menubtns button').forEach(b => b.addEventListener('click', () => G.input.press(b.dataset.k)));
    $('#panel .x').addEventListener('click', () => this.close());
    $('#cineskip').addEventListener('click', () => G.skipCine());
    $('#panel').addEventListener('mousedown', e => { if (e.target.id === 'panel') this.close(); });
    $('#dialog').addEventListener('click', e => { if (!e.target.closest('.choices')) this.advance(); });
    $('#emotes').innerHTML = [['wave', '👋 Wave'], ['dance', '💃 Dance'], ['laugh', '😂 Laugh'], ['celebrate', '🎉 Cheer'], ['sad', '😢 Sad'], ['sleep', '😴 Nap']].map(([k, l]) => `<button data-e="${k}">${l}</button>`).join('');
    $('#emotes').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { G.emote(b.dataset.e); this.toggleEmotes(false); }));
    this.setupTouch();
    this.lastHud = '';
  }

  // ---------- HUD ----------
  update(dt) {
    const G = this.G, S = G.S;
    const need = xpFor(S.level);
    $('#lvl').textContent = S.level;
    $('.bar.xp i').style.width = Math.min(100, S.xp / need * 100) + '%'; $('.bar.xp span').textContent = `LV ${S.level} · ${S.xp}/${need} XP`;
    this.coinShow = this.coinShow ?? S.coins; this.coinShow += (S.coins - this.coinShow) * Math.min(1, dt * 8); if (Math.abs(S.coins - this.coinShow) < 1) this.coinShow = S.coins;
    $('#coins span').textContent = fmt(Math.round(this.coinShow));
    // seed bar
    const list = G.selectable(), bi = G.builder.item, sig = list.map(id => id + G.count(id)).join('|') + '|' + S.sel + '|' + bi;
    if (sig !== this.lastHud) {
      this.lastHud = sig;
      this.hot.innerHTML = list.slice(0, 9).map((id, i) => { const I = ITEMS[id]; return `<div class="slot ${(bi ? bi === id : S.sel === id) ? 'on' : ''}" data-id="${id}" title="${esc(I.name)}"><div class="key">${i + 1}</div><div class="ic"><div class="emo">${I.icon}</div></div>${I.seedOf ? '' : '<div class="tag">💧</div>'}<div class="pill">${G.count(id)}</div></div>`; }).join('')
        + `<div class="slot shop" data-id="shop" title="Buy seeds"><div class="ic"><div class="emo">🛒</div></div><div class="pill buy">BUY</div></div>`;
      const sel = S.sel && ITEMS[S.sel];
      const hint = bi ? `${ITEMS[bi].icon} Click where your ${ITEMS[bi].name} should go (right-click to stop)` : !list.length ? 'No seeds left! Tap 🛒 to buy more.' : sel && sel.seedOf ? `${sel.icon} Click a square in the field to plant a ${CROPS[sel.seedOf].name} (drag for a row)` : 'Pick a seed below, then click the field';
      $('#seedhint').textContent = hint;
    }
    $('#seedhint').style.display = G.region === 'farm' && (S.stats.planted < 15 || !list.length || bi) ? '' : 'none';
    // quest tracker
    const tq = G.quests.tracked();
    const tsig = tq ? tq.id + tq.goals.map(g => g.p).join(',') : '';
    if (tsig !== this.lastTrack) {
      this.lastTrack = tsig;
      $('#track').innerHTML = tq ? `<div class="tt">${tq.Q.main ? '★ ' : ''}${esc(tq.Q.title)}</div>` + tq.goals.map(g => `<div class="tg ${g.done ? 'done' : ''}"><b>${g.done ? '✔' : '◇'}</b> ${esc(g.label)}${g.n > 1 && !g.done ? ` <span>${Math.min(g.p, g.n)}/${g.n}</span>` : ''}</div>`).join('') : '';
      $('#track').style.display = tq ? '' : 'none';
    }
    // floating numbers follow the world
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; f.t += dt;
      const p = G.project(f.x, f.y + f.t * 1.2, f.z);
      f.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${f.t < 0.15 ? f.t / 0.15 : 1})`;
      f.el.style.opacity = f.t > 1 ? Math.max(0, 1.4 - f.t) / 0.4 : 1;
      if (f.t > 1.4) { f.el.remove(); this.floats.splice(i, 1); }
    }
    // dialogue typewriter
    if (this.dlg && this.dlg.shown < this.dlg.text.length) {
      const before = Math.floor(this.dlg.shown);
      this.dlg.shown = Math.min(this.dlg.text.length, this.dlg.shown + dt * 55);
      if (Math.floor(this.dlg.shown) !== before) { this.renderText(); if (before % 3 === 0) G.sfx.talk(this.dlg.pitch || 1); }
      G.speaking = true;
    } else G.speaking = false;
  }
  // a little label by the mouse that says what a click will do
  cursor(h) {
    const c = $('#cursor'), canvas = document.querySelector('canvas#c');
    if (!h) { c.style.display = 'none'; canvas.style.cursor = ''; return; }
    const I = this.G.input; c.style.display = 'block'; c.style.transform = `translate(${I.mouse.x + 18}px, ${I.mouse.y + 14}px)`;
    if (c.dataset.l !== h.label) { c.dataset.l = h.label; c.textContent = h.label; }
    c.classList.toggle('bad', h.kind === 'plot' && !h.a.ok);
    canvas.style.cursor = h.kind === 'ground' ? '' : 'pointer';
  }
  // the growth bubble over a crop: name, a bar and the percent (or "Ready!")
  cropTip(info, x, z) {
    const el = $('#croptip');
    if (!info) { el.style.display = 'none'; this.tipKey = ''; return; }
    const key = info.icon + info.name + info.pct + info.ready + info.touch + info.k + info.sell;
    if (key !== this.tipKey) {
      this.tipKey = key;
      el.className = (info.ready ? 'ready' : '') + (info.touch ? ' touch' : '');
      el.innerHTML = (info.ready ? `<div class="ct-n"><span class="emo">${info.icon}</span> <span${info.col ? ` class="ct-tier" style="color:${info.col}"` : ''}>${esc(info.name)}</span></div><div class="ct-r">✨ Ready! ${info.touch ? 'Tap' : 'Press E or click'} to harvest${info.sell ? ` · <b>${fmt(info.sell)}</b> 🪙` : ''}</div>`
        : `<div class="ct-n"><span class="emo">${info.icon}</span> ${esc(info.name)} <b>${info.pct}%</b></div><div class="ct-bar"><i style="width:${info.pct}%"></i></div>`)
        + (info.touch ? '<button class="ct-del">🗑️ Remove</button>' : '<div class="ct-h">🗑️ right-click or Delete to remove</div>');
      const del = el.querySelector('.ct-del'); if (del) del.addEventListener('pointerdown', e => { e.stopPropagation(); this.G.removeCrop(info.k); this.cropTip(null); });
    }
    const p = this.G.project(x, 1.7, z);
    el.style.display = 'block'; el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
  }
  setFace(canvas) { const c = $('#face'), g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.drawImage(canvas, 0, 0, 128, 128); }

  // cutscene subtitles in the bottom black bar
  cineCap(txt) { const c = $('#cinecap'); c.classList.remove('on'); if (!txt) return; void c.offsetWidth; c.innerHTML = hl(txt); c.classList.add('on'); }
  prompt(txt, key = 'E') { const p = $('#prompt'); if (!txt) { p.style.display = 'none'; this.lastPrompt = ''; return; } if (txt !== this.lastPrompt) { p.innerHTML = `<b>${key}</b>${hl(txt)}`; this.lastPrompt = txt; } p.style.display = ''; }
  buildHint(txt) { const b = $('#buildhint'); b.style.display = txt ? '' : 'none'; if (txt) b.innerHTML = txt; }
  toast(text, kind = 'info') {
    const el = document.createElement('div'); el.className = 'toast ' + (kind === 'info' ? 'note' : kind); el.innerHTML = hl(text);
    $('#toasts').prepend(el); setTimeout(() => el.classList.add('out'), 3800); setTimeout(() => el.remove(), 4300);
    const all = $('#toasts').children; if (all.length > 4) all[all.length - 1].remove();
  }
  float(text, x, y, z, cls = '', col = null) { const el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = text; if (col) el.style.color = col; $('#floats').append(el); this.floats.push({ el, x, y, z, t: 0 }); }
  banner(title, sub = '', cls = '') {
    const b = $('#banner'); b.className = cls; b.innerHTML = `<div class="b1">${esc(title)}</div>${sub ? `<div class="b2">${hl(sub)}</div>` : ''}`;
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    b.classList.add('show'); clearTimeout(this.bT); this.bT = setTimeout(() => b.classList.remove('show'), 3600);
  }
  fade(on) { $('#fade').classList.toggle('on', on); }
  toggleEmotes(v) { const e = $('#emotes'); v = v ?? !e.classList.contains('on'); e.classList.toggle('on', v); }
  blocking() { return !!this.panel || !!this.dlg; }

  // ---------- dialogue ----------
  // node: { name, role, color, text, choices:[{label, fn}], pitch, onClose }
  dialog(node) {
    if (!node) return this.closeDialog();
    this.dlg = Object.assign({ shown: 0 }, node);
    const d = $('#dialog'); d.classList.add('on'); document.body.classList.add('dlg-on');
    d.querySelector('.tab').innerHTML = `${esc(node.name)}${node.role ? `<span>${esc(node.role)}</span>` : ''}`;
    d.querySelector('.tab').style.background = node.color || '#ffffff';
    this.renderText(); this.renderChoices(false);
  }
  renderText() { const d = this.dlg; $('#dialog .text').innerHTML = hl(d.text.slice(0, Math.floor(d.shown))) + '<span class="ghost">' + esc(d.text.slice(Math.floor(d.shown)).replace(/\*/g, '')) + '</span>'; if (d.shown >= d.text.length) this.renderChoices(true); }
  renderChoices(show) {
    const c = $('#dialog .choices'), d = this.dlg;
    if (!show || !d.choices || !d.choices.length) { c.innerHTML = ''; $('#dialog .next').style.display = show && (!d.choices || !d.choices.length) ? '' : 'none'; return; }
    if (c.dataset.for === d.text && c.children.length) return;
    c.dataset.for = d.text;
    $('#dialog .next').style.display = 'none';
    c.innerHTML = d.choices.map((ch, i) => `<button data-i="${i}" class="${ch.cls || ''}"><b>${i + 1}</b>${hl(ch.label)}</button>`).join('');
    c.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.choose(+b.dataset.i); }));
  }
  choose(i) {
    const d = this.dlg; if (!d || !d.choices || !d.choices[i] || d.shown < d.text.length) return;
    this.G.sfx.click();
    const r = d.choices[i].fn ? d.choices[i].fn() : null;
    if (r && r.text) this.dialog(Object.assign({ name: d.name, role: d.role, color: d.color, pitch: d.pitch, onClose: d.onClose }, r));
    else if (r !== 'keep') this.closeDialog();
  }
  advance() {
    const d = this.dlg; if (!d) return;
    if (d.shown < d.text.length) { d.shown = d.text.length; this.renderText(); return; }
    if (d.choices && d.choices.length) return;
    if (d.next) { const n = d.next(); if (n && n.text) return this.dialog(Object.assign({ name: d.name, role: d.role, color: d.color, pitch: d.pitch, onClose: d.onClose }, n)); }
    this.closeDialog();
  }
  closeDialog() {
    const d = this.dlg; this.dlg = null; $('#dialog').classList.remove('on'); document.body.classList.remove('dlg-on'); $('#dialog .choices').innerHTML = ''; $('#dialog .choices').dataset.for = '';
    if (d && d.onClose) d.onClose();
  }

  // ---------- panels ----------
  open(title, tabs, render, o = {}) {
    this.G.sfx.open();
    this.panel = { title, tabs, render, tab: o.tab ?? 0, onClose: o.onClose, cls: o.cls || '' };
    $('#panel').className = 'on ' + this.panel.cls;
    this.refresh();
  }
  refresh() {
    const P = this.panel; if (!P) return;
    $('#panel h2').innerHTML = P.title;
    const tabs = $('#panel .tabs');
    tabs.innerHTML = (P.tabs || []).map((t, i) => `<button class="${i === P.tab ? 'on' : ''}" data-i="${i}">${t}</button>`).join('');
    tabs.style.display = P.tabs && P.tabs.length > 1 ? '' : 'none';
    tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { this.G.sfx.click(); P.tab = +b.dataset.i; this.refresh(); }));
    const body = $('#panel .body'), st = body.scrollTop;
    body.innerHTML = ''; P.render(body, P.tab); body.scrollTop = st;
  }
  close() {
    if (!this.panel) return;
    const P = this.panel; this.panel = null; $('#panel').className = ''; this.G.sfx.close();
    if (P.onClose) P.onClose();
  }

  // a grid of item slots: list = [{id, n}], onClick(id, e)
  itemGrid(list, onClick, o = {}) {
    const wrap = document.createElement('div'); wrap.className = 'grid' + (o.small ? ' small' : '');
    const slots = Math.max(o.slots || 0, list.length);
    for (let i = 0; i < slots; i++) {
      const it = list[i], el = document.createElement('div'); el.className = 'islot';
      if (it) {
        const I = ITEMS[it.id] || { name: it.id, icon: '❓', rarity: 'common' };
        el.style.setProperty('--r', RARITY[I.rarity].col);
        el.innerHTML = `<div class="emo">${I.icon}</div>${I.cat === 'seed' ? '<div class="sd">SEED</div>' : ''}<div class="n">${fmt(it.n)}</div>`;
        el.title = I.name;
        el.addEventListener('click', e => onClick && onClick(it.id, e));
        el.addEventListener('mouseenter', () => o.onHover && o.onHover(it.id));
        if (o.sel === it.id) el.classList.add('sel');
      } else el.classList.add('empty');
      wrap.append(el);
    }
    return wrap;
  }
  itemInfo(id, extra = '') {
    const I = ITEMS[id]; if (!I) return '<div class="info muted">Pick an item to see it here.</div>';
    const R = RARITY[I.rarity], C = I.crop ? CROPS[I.crop] : I.seedOf ? CROPS[I.seedOf] : null;
    let d = I.desc || '';
    if (I.seedOf) d = `Grows all by itself in ${Math.round(C.grow)} s${C.regrow ? `, then fruits again every ${C.regrow} s` : ''}. Sells for ${C.sell} 🪙.${C.night ? ' Only grows at night!' : ''}`;
    if (I.cat === 'crop') d = d || `Fresh from the farm. ${C && C.rarity ? 'A very rare crop!' : ''}`;
    return `<div class="info"><div class="big emo">${I.icon}</div><div><div class="iname">${esc(I.name)}</div><div class="rar" style="color:${R.col}">${R.name}</div><div class="idesc">${esc(d)}</div><div class="iprice">Sells for <b>${I.sell}</b> 🪙</div>${extra}</div></div>`;
  }

  // ---------- touch controls ----------
  setupTouch() {
    const G = this.G, joy = $('#joy'), knob = $('#knob');
    if (G.input.touch) document.body.classList.add('touch');
    // some tablets only tell us they have touch when you touch them: switch on the joystick then
    addEventListener('touchstart', () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); G.input.touch = true; } }, { passive: true });
    let id = null, cx = 0, cy = 0;
    const move = (x, y) => { let dx = x - cx, dy = y - cy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px, ${dy}px)`; G.input.joy = { x: dx / m, y: -dy / m, on: true }; };
    joy.addEventListener('touchstart', e => { const t = e.changedTouches[0]; id = t.identifier; const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    joy.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) move(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; knob.style.transform = ''; G.input.joy = { x: 0, y: 0, on: false }; } };
    joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
    const tap = (sel, f) => { const b = $(sel); b.addEventListener('touchstart', e => { e.preventDefault(); f(b); }, { passive: false }); b.addEventListener('click', () => f(b)); };
    tap('#tb-act', () => G.input.press('KeyE'));
    tap('#tb-jump', () => G.input.press('Space'));
    tap('#tb-run', b => { G.player.runToggle = !G.player.runToggle; b.classList.toggle('on', G.player.runToggle); });

  }
}

export { esc, hl, fmt };
