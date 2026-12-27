// Looks: try on, buy, wear. The bean stands on the right side of the picture.
import { h, btn, slab, fill, num } from './dom.js';
import { cut } from './cut.js';
import { icon } from './symbols.js';
import { RARITY } from './data.js';

export class Locker {
  constructor(ui) { this.ui = ui; this.cats = h('nav.cats'); this.grid = h('div.grid'); this.info = h('div.linfo'); this.el = h('section.scr.locker', slab('div.lbox', { c: [30, 14, 36, 12], b: 6, w: 6, planes: 2 }, this.cats, this.grid), this.info); ui.el.append(this.el); }
  get looks() { return Array.isArray(this.ui.app.looks) ? this.ui.app.looks : []; }
  enter() { this.cat = this.looks.find(c => c.id === this.cat?.id) || this.looks[0]; this.item = null; this.draw(); }
  leave() { this.ui.unmount(this.grid); if (this.item) this.ui.act('tryLook', this.cat?.id, null); }
  owns(c, i) { const o = this.ui.app.owned, k = c.id + ':' + i.id; return (i.price == null && !i.need) || i.price === 0 && !i.need || !!o && (o.has ? o.has(k) : !!o[k]); }
  worn(c, i) { return this.ui.app.look?.[c.id] === i.id; }
  draw() {
    if (this.ui.screen !== 'locker' || !this.cat) return; const c = this.cat, ui = this.ui; this.item = c.items?.find(i => i.id === this.item?.id) || c.items?.find(i => this.worn(c, i)) || c.items?.[0];
    fill(this.cats, this.looks.map(k => cut(h('button.cat' + (k === c ? '.sel' : ''), { type: 'button', onclick: () => { if (k === this.cat) return; ui.sfx('ui_click'); ui.act('tryLook', this.cat.id, null); this.cat = k; this.item = null; this.draw(); this.grid.scrollTop = 0; }, onpointerenter: () => ui.sfx('ui_hover') }, h('span.in', icon(k.icon || k.id), h('b', k.name), h('em', (k.items || []).filter(i => this.owns(k, i)).length + ' / ' + (k.items || []).length))), { c: [16, 6, 18, 6], b: 4, w: 3, planes: 1, drop: 5, seed: 'cat' + k.id })));
    ui.unmount(this.grid); fill(this.grid, (c.items || []).map(i => this.#tile(c, i))); this.#info();
  }
  #tile(c, i) {
    const ui = this.ui, own = this.owns(c, i), col = i.colors || (i.color ? [i.color] : null), e = cut(h('button.tile' + (i === this.item ? '.sel' : '') + (own ? '.own' : '') + (this.worn(c, i) ? '.worn' : ''), { type: 'button', style: { '--rc': RARITY[i.rarity] || RARITY.common }, onclick: () => { if (this.item === i) return own && !this.worn(c, i) ? this.#wear() : null; ui.sfx('ui_click'); this.item = i; ui.act('tryLook', c.id, i.id); for (const t of this.grid.children) t.classList.toggle('sel', t === e); this.#info(); }, onpointerenter: () => ui.sfx('ui_hover') },
      h('span.pic', i.model ? ui.mount(h('div.view3d'), { ...i.model, still: true, spin: false }) : col ? swatch(col) : icon(i.icon || c.id + '_' + i.id, [c.icon || c.id])), h('b', i.name || i.id), h('span.tg', this.worn(c, i) ? [icon('check'), c.id === 'emote' ? 'CHOSEN' : 'WORN'] : own ? 'YOURS' : i.price != null ? [icon('glint'), num(i.price)] : [icon('lock'), 'LOCKED'])), { c: [16, 7, 20, 7], b: 4, w: 3, planes: 1, drop: 5, z: { y: -52, amp: -9, step: 24 }, seed: 'it' + i.id }); return e;
  }
  #info() {
    const c = this.cat, i = this.item, ui = this.ui; if (!i) { this.info.replaceChildren(); return; } const own = this.owns(c, i), worn = this.worn(c, i), poor = i.price != null && (ui.state.me.glints || 0) < i.price;
    fill(this.info, slab('div.lcard', { c: [24, 12, 30, 10], b: 6, w: 5, planes: 1, drop: 8 }, h('span.rar', { style: { '--rc': RARITY[i.rarity] || RARITY.common } }, (i.rarity || 'common').toUpperCase()), h('h2', i.name || i.id), h('p', own ? worn ? c.id === 'emote' ? 'This is your emote.' : 'Your bean wears it.' : 'It is yours.' : i.need || i.text || (poor ? 'You need ' + num(i.price - (ui.state.me.glints || 0)) + ' more Glints. Every run earns some.' : 'Only looks, no power: every bean fights the same.')),
      worn ? btn(c.id === 'emote' ? 'CHOSEN' : 'WORN', { icon: 'check', cls: 'mid off' }) : own ? btn(c.id === 'emote' ? 'USE IT' : 'WEAR IT', { kind: 'go', cls: 'mid', on: () => this.#wear() }) : i.price != null && !i.need ? btn(null, { kind: poor ? 'plain' : 'go', cls: 'mid buy' + (poor ? ' off' : ''), more: [h('span.lb', 'BUY'), icon('glint'), h('b', num(i.price))], on: () => this.#buy(poor) }) : btn('LOCKED', { icon: 'lock', cls: 'mid off' })));
  }
  #wear() { this.ui.sfx('ui_equip'); this.ui.act('equip', this.cat.id, this.item.id); this.draw(); }
  async #buy(poor) { const ui = this.ui, c = this.cat, i = this.item; if (poor) { ui.sfx('ui_error'); ui.toast('Not enough Glints', { icon: 'glint' }); return; } if (this.busy) return; this.busy = true; const r = await ui.act('buy', c.id, i.id); this.busy = false; if (r === true || r == null) { ui.sfx('ui_buy'); ui.toast(i.name + ' is yours', { icon: 'check' }); } else { ui.sfx('ui_error'); ui.toast(typeof r === 'string' ? r : 'That did not work.', { icon: 'glint' }); } this.draw(); }
}
/** a colour as a cut stone with light and shade */
const swatch = l => { const [a, b = a, c = b] = l, e = h('i.ico.sw'); e.style.setProperty('--a', a); e.style.setProperty('--b', b); e.style.setProperty('--c3', c); e.innerHTML = '<svg viewBox="0 0 32 32"><polygon fill="var(--a)" points="9,3 24,2 30,12 27,26 14,30 3,22 2,10"/><polygon fill="var(--b)" points="30,12 27,26 14,30 16,24 20,25 21,19 26,18 25,13"/><polygon fill="var(--c3)" points="27,26 14,30 16,24 20,25 21,21"/><polygon fill="#fff" opacity=".34" points="9,3 24,2 19,8 8,10"/><polygon fill="#fff" opacity=".16" points="9,3 8,10 2,10"/><polygon fill="#170f33" opacity=".2" points="3,22 14,30 13,22"/></svg>'; return e; };
