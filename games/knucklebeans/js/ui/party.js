// Invite friends, join with a code.
import { h, btn, slab, fill, replay } from './dom.js';
import { cut } from './cut.js';
import { icon, beanFace } from './symbols.js';

export class Party {
  constructor(ui) { this.ui = ui; this.el = h('div.win.center.party'); ui.el.append(this.el); this.sig = ''; }
  show(at) {
    const ui = this.ui; if (!ui.state.party?.code && at !== 'join') ui.act('openParty'); ui.act('friends');
    this.code = h('div.pcode'); this.friends = h('div.friends'); this.err = h('p.err'); this.input = h('input', { type: 'text', maxlength: 40, placeholder: 'BEAN42', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Party code', oninput: () => { this.err.textContent = ''; } });
    fill(this.el, h('div.dark'), slab('div.sheet', { c: [38, 16, 44, 14], b: 7, w: 6, planes: 2, drop: 10, z: { y: 104, amp: 20, step: 40, end: 12 } }, h('div.sh', h('h2', 'PLAY TOGETHER'), btn('', { icon: 'close', cls: 'sq small', title: 'Close', on: () => this.esc() })), h('div.cols',
      h('div.c', h('h3', 'YOUR PARTY'), this.code, h('h3', 'JOIN A PARTY'), h('div.join', cut(h('label.field', this.input), { c: [12, 6, 14, 6], b: 4, w: 2, planes: 0 }), this.joinB = btn('JOIN', { kind: 'go', cls: 'mid', on: () => this.#join() })), this.err),
      h('div.c', h('h3', 'FRIENDS ONLINE'), this.friends)))); this.sig = ''; ui.raise(this); this.draw(); if (at === 'join') this.input.focus();
  }
  draw() {
    const ui = this.ui; if (!ui.wins.includes(this)) return; const { party, friends } = ui.state, sig = JSON.stringify([party?.code, party?.members?.length, friends]); if (sig === this.sig) return; this.sig = sig; const code = party?.code;
    const link = location.origin + location.pathname + '?join=' + code, copy = (text, b) => async () => { try { await navigator.clipboard.writeText(text); } catch (e) { const t = h('textarea', { style: { position: 'fixed', opacity: 0 } }); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (x) { /* no clipboard here */ } t.remove(); } ui.sfx('ui_click'); ui.toast(b, { icon: 'check' }); };
    fill(this.code, code ? [cut(h('div.big', [...code].map(c => h('b', c))), { c: [20, 10, 26, 10], b: 6, w: 4, planes: 2, drop: 8 }), h('div.row', btn('COPY CODE', { icon: 'copy', on: copy(code, 'Code copied') }), btn('COPY LINK', { icon: 'link', on: copy(link, 'Link copied: send it to your friends') })), h('p.hint', 'Up to four beans. Friends type this code or open the link.')] : [cut(h('div.big.load', h('span', 'Making a code'), h('i.dots', h('i'), h('i'), h('i'))), { c: [20, 10, 26, 10], b: 6, w: 4, planes: 1, drop: 8 }), h('p.hint', 'One moment.')]);
    const f = friends || {}, l = [...(f.list || [])].sort((a, b) => !!b.online - !!a.online), inIt = n => party?.members?.some(m => m.name?.toLowerCase() === n?.toLowerCase());
    if (f.state === 'out') fill(this.friends, h('div.empty', icon('party'), h('b', 'No account yet'), h('p', 'Log in on the front page of B10GAMES to see here which friends are playing.')));
    else if (f.state === 'error') fill(this.friends, h('div.empty', icon('ping'), h('b', 'No connection'), h('p', 'Your friends could not be loaded.'), btn('TRY AGAIN', { icon: 'reroll', cls: 'small', on: () => ui.act('friends') })));
    else if (f.state === 'load' && !l.length) fill(this.friends, h('div.empty', h('i.dots', h('i'), h('i'), h('i')), h('p', 'Looking for your friends')));
    else if (!l.length) fill(this.friends, h('div.empty', icon('party'), h('b', 'No friends yet'), h('p', 'Add friends on the front page of B10GAMES, or just send them the code.')));
    else fill(this.friends, l.map(x => cut(h('div.fr' + (x.online ? '' : '.off'), h('span.pic', beanFace(x.color || (x.online ? '#ffb02e' : '#8a86a8'))), h('span.nm', h('b', x.name || 'Friend'), h('span', x.online ? x.where || 'Online' : 'Offline')), inIt(x.name) ? h('span.st.ok', 'IN YOUR PARTY') : x.code ? btn('JOIN', { kind: 'light', cls: 'small', on: () => this.#join(x.code) }) : x.online && (x.asked ? h('span.st', 'ASKED') : btn('INVITE', { cls: 'small', on: () => { ui.sfx('ui_click'); ui.act('inviteFriend', x.name); } }))), { c: [12, 6, 16, 6], b: 3, w: 2.5, planes: 1, seed: 'fr' + x.name })));
  }
  async #join(code) {
    const ui = this.ui, own = code == null; if (own) code = (this.input.value.match(/join=([\w-]+)/i)?.[1] || this.input.value).trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (this.busy) return;
    if (code.length < 4) { this.err.textContent = 'Type the code of the party, for example BEAN42.'; ui.sfx('ui_error'); replay(this.input.parentNode, 'shake'); return; }
    this.busy = true; this.joinB.classList.add('off'); this.err.textContent = ''; let r; try { r = await ui.act('join', code); } catch (e) { r = String(e?.message || 'That did not work. Try again.'); } this.busy = false; this.joinB.classList.remove('off');
    if (r === true || r == null) { ui.sfx('ui_join'); if (ui.wins.includes(this)) this.esc(true); } else { this.err.textContent = typeof r === 'string' ? r : 'There is no party with that code.'; ui.sfx('ui_error'); replay(this.input.parentNode, 'shake'); }
  }
  rename() {
    const ui = this.ui, i = h('input', { type: 'text', maxlength: 16, value: ui.state.me.name || '', 'aria-label': 'Your name' }), end = ok => { const n = i.value.replace(/\s+/g, ' ').trim(); if (ok && n.length < 2) { ui.sfx('ui_error'); replay(i.parentNode, 'shake'); return; } ui.sfx(ok ? 'ui_click' : 'ui_back'); ui.shut(w); w.el.remove(); if (ok) ui.act('rename', n); };
    const w = { el: h('div.win.box', slab('div.sheet.ask', { c: [34, 14, 40, 12], b: 7, w: 6, planes: 2, drop: 10 }, h('h2', 'YOUR NAME'), cut(h('label.field', i), { c: [12, 6, 14, 6], b: 4, w: 2, planes: 0 }), h('div.row', btn('CANCEL', { on: () => end(false) }), btn('KEEP', { kind: 'go', on: () => end(true) })))), esc: () => end(false), key: e => e.code === 'Enter' && (end(true), true) }; ui.sfx('ui_open'); ui.raise(w); i.focus(); i.select();
  }
  esc(quiet) { if (!quiet) this.ui.sfx('ui_close'); this.ui.shut(this); this.el.replaceChildren(); }
  key(e) { if (e.code === 'Enter' && document.activeElement === this.input) { this.#join(); return true; } return false; }
}
