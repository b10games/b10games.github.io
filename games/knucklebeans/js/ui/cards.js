// Choosing 1 of 3: weapons, upgrades, chests.
import { h, btn, key, fill, clamp, sleep, replay, rich, ROMAN } from './dom.js';
import { cut, wordSvg } from './cut.js';
import { icon, beanFace } from './symbols.js';
import { form, upgrade, kindColor } from './data.js';

const TEXT = { weapon: ['CHOOSE YOUR WEAPON', 'It grows with you: at level 10 and 20 it becomes something else.'], upgrade: ['LEVEL UP', 'Double-click to choose'], chest: ['A GILDED CHEST', 'Double-click to choose'] };
/** ms: a blow that was meant for an enemy must not choose a power-up (level up or chest). For this long a choice does nothing - and nothing on the screen says so (that is on purpose) */
const CALM = 3000;
/** power-ups and paths need two clicks (or the same key twice) on the same one, this close together (ms). o keeps the first one */
export const twice = (o, i) => { const t = performance.now(), yes = o.tap?.i === i && t - o.tap.t < 600; o.tap = yes ? null : { i, t }; return yes; };
/** the row that shows who in the party has already chosen */
export const partyRow = l => !l?.length ? null : h('div.who', l.map(p => h('span.p' + (p.done ? '.done' : ''), beanFace(p.color), h('b', p.name || 'Bean'), p.done ? icon('check') : h('i.dots', h('i'), h('i'), h('i')))));

export class Cards {
  constructor(ui) { this.ui = ui; this.head = h('div.chead'); this.row = h('div.crow'); this.foot = h('div.cfoot'); this.party = h('div.cparty'); this.el = h('div.win.cards', h('div.dark'), this.head, this.row, this.foot, this.party); ui.el.append(this.el); }
  show(o = {}) {
    const ui = this.ui, T = TEXT[o.kind] || TEXT.upgrade; clearTimeout(this.gone); this.o = { ...o }; this.picked = null; this.sel = -1; this.el.classList.remove('bye', 'chosen'); this.el.dataset.kind = o.kind || 'upgrade'; this.tap = null; this.calm = o.kind === 'weapon' ? 0 : performance.now() + CALM;
    fill(this.head, h('div.w.fitw', { html: wordSvg(o.title || T[0], { color: '#f6efe2', color2: '#ffc83d', wild: 1.2 }) }), h('p', o.sub ?? T[1])); this.#deal(); this.#foot(); this.#clock(o.time); this.#party(); ui.raise(this); ui.sfx('card_show');
    return new Promise(r => this.done = r);
  }
  set(o = {}) { if (!this.o) return; Object.assign(this.o, o); if (o.cards && this.picked == null) { this.sel = -1; this.tap = null; this.ui.sfx('reroll'); this.#deal(); } if ('rerolls' in o) this.#foot(); if ('time' in o) this.#clock(o.time); if (o.party) this.#party(); }
  hide() {
    if (!this.o) return; this.ui.shut(this); this.el.classList.add('on', 'bye'); clearInterval(this.t); const left = this.picked == null ? 0 : Math.max(60, 620 - (performance.now() - this.at)); this.o = null; this.done?.(null); this.done = null;
    this.gone = setTimeout(() => { this.el.classList.remove('on', 'bye', 'chosen'); this.ui.unmount(this.el); this.row.replaceChildren(); }, left);
  }
  shut(now) { if (now && this.o) { this.o = null; clearInterval(this.t); this.done?.(null); this.done = null; this.ui.unmount(this.el); this.row.replaceChildren(); } }
  #deal() {
    const ui = this.ui; ui.unmount(this.row); this.row.className = 'crow'; const weapon = this.o.kind === 'weapon';
    this.cards = (this.o.cards || []).filter(Boolean).slice(0, 3).map((c, i) => { const id = typeof c === 'string' ? c : c.id, e = weapon ? this.#weapon(id, i) : this.#upgrade(c, i); e.id_ = id; e.addEventListener('click', () => this.pick(i)); e.addEventListener('pointerenter', () => this.#hover(i)); e.style.setProperty('--i', i); return e; });
    fill(this.row, this.cards); void this.row.offsetWidth; this.row.classList.add('deal'); if (!weapon && this.cards.some(e => e.classList.contains('legendary'))) setTimeout(() => ui.sfx('card_legend'), 420);
  }
  #weapon(id, i) {
    const f = form(this.ui, id), s = f.stats || {}, bar = (n, v) => h('div.cst', h('span', n), h('span.pp', [1, 2, 3, 4, 5].map(k => h('i' + (k <= v ? '.on' : '')))));
    return h('button.card.wcard', { type: 'button', style: { '--rc': kindColor(f.kind) } }, cut(h('div.body', h('span.kind', f.kind), h('div.art', this.ui.mount(h('div.view3d'), { ...f.model, spin: true })), h('h3', f.name), h('p', f.text), h('div.csts', bar('POWER', s.power), bar('SPEED', s.speed), bar('REACH', s.reach)), h('div.lns', f.lines.slice(0, 2).map(l => h('div.ln', key(l[0]), h('span', l[1]))))), { c: [34, 14, 40, 14], b: 7, w: 7, planes: 2, drop: 14, z: { y: 250, amp: 26, step: 44, end: i === 1 ? -10 : 12 }, seed: 'w' + id + i }), key(String(i + 1)));
  }
  #upgrade(c, i) {
    const u = upgrade(this.ui, c);
    return h('button.card.ucard.' + u.rarity, { type: 'button', style: { '--rc': u.col } }, cut(h('div.body', h('span.kind', u.rarity.toUpperCase()), h('div.art', cut(h('span.medal', icon(u.icon, u.tags)), { c: [40, 34, 44, 36], b: 11, w: 6, planes: 3, drop: 8, seed: 'm' + u.id })), h('span.wmark', icon(u.tags[0] || u.icon)), h('h3', u.name), h('p', rich(u.text)), h('div.low', h('span.tags', u.tags.slice(0, 2).map(t => h('em', icon(t), t))), h('span.step', u.step <= 1 ? h('b.new', 'NEW') : [h('b', ROMAN[u.step - 1]), icon('next'), h('b.to', ROMAN[u.step])]))), { c: [34, 14, 40, 14], b: 7, w: 7, planes: 2, drop: 14, z: { y: 274, amp: 26, step: 44, end: i === 1 ? -10 : 12 }, seed: 'u' + u.id + i }), key(String(i + 1)));
  }
  #foot() { const n = this.o.rerolls; this.time = h('span.time', h('i.f')); this.secs = h('b.secs'); this.tbox = h('div.tbox', icon('clock'), this.time, this.secs); fill(this.foot, n != null && btn('REROLL', { icon: 'reroll', cls: n > 0 ? 'mid' : 'mid off', more: [h('span.no', String(n)), key('R')], on: () => this.#reroll() }), this.tbox); this.tbox.style.display = this.end ? '' : 'none'; }
  #reroll() { if (this.picked != null) return; if (!(this.o.rerolls > 0)) { this.ui.sfx('ui_error'); return; } this.ui.act('reroll'); }
  #clock(t) {
    clearInterval(this.t); this.end = t > 0 ? performance.now() + t * 1000 : 0; this.all = t; if (this.tbox) this.tbox.style.display = this.end ? '' : 'none'; if (!this.end) return;
    const step = () => { const l = Math.max(0, (this.end - performance.now()) / 1000), s = Math.ceil(l); this.time.firstChild.style.transform = `scaleX(${clamp(l / this.all)})`; if (this.secs.textContent !== String(s)) { this.secs.textContent = s; if (s <= 5 && s > 0 && this.picked == null) this.ui.sfx('ui_count'); this.tbox.classList.toggle('hot', s <= 5); } if (l <= 0) { clearInterval(this.t); if (this.picked == null) this.pick(Math.max(0, this.sel), true); } }; this.t = setInterval(step, 100); step();
  }
  #party() { fill(this.party, partyRow(this.o.party)); }
  #hover(i) { if (this.picked != null || this.sel === i) return; this.sel = i; this.cards.forEach((c, k) => c.classList.toggle('sel', k === i)); if (i >= 0) this.ui.sfx('card_hover'); }
  key(e) {
    if (e.repeat && /^(Digit|Numpad)|^(Enter|Space)$/.test(e.code)) return true;
    const n = /^(Digit|Numpad)([1-3])$/.exec(e.code); if (n) { this.pick(+n[2] - 1); return true; } if (e.code === 'KeyR') { this.#reroll(); return true; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { this.#hover(((this.sel < 0 ? (e.code === 'ArrowRight' ? -1 : 0) : this.sel) + (e.code === 'ArrowRight' ? 1 : this.cards.length - 1)) % this.cards.length); return true; } if ((e.code === 'Enter' || e.code === 'Space') && this.sel >= 0) { this.pick(this.sel); return true; } return false;
  }
  esc() { }
  /** now: the time is up, or the party goes on: this choice does not wait for anything */
  pick(i, now) {
    if (this.picked != null || !this.cards?.[i] || !now && performance.now() < this.calm) return; if (!now && this.o?.kind !== 'weapon' && !twice(this, i)) { this.#hover(i); return; } this.picked = i; this.at = performance.now(); this.el.classList.add('chosen'); this.cards.forEach((c, k) => { c.classList.remove('sel'); c.classList.add(k === i ? 'picked' : 'drop'); }); const box = this.row.getBoundingClientRect(), r = this.cards[i].getBoundingClientRect(); this.cards[i].style.setProperty('--dx', (box.left + box.width / 2 - r.left - r.width / 2).toFixed(0) + 'px'); this.ui.sfx('card_pick'); const d = this.done; this.done = null; d?.({ i, id: this.cards[i].id_ });
  }
}
