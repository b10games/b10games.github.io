// Choosing a map: the window with the clear pictures (RANDOMIZE is the last one), and what lies over the film of the wheel.
import { h, btn, slab, fill, replay } from './dom.js';
import { cut, wordSvg } from './cut.js';
import { icon } from './symbols.js';
import { MAPS, SOON, mapOf } from '../maps/index.js';

/** the picture of a map (assets/maps/<id>.webp, made by tools/mappics.mjs) */
export const mapPic = id => { const f = `assets/maps/${id}.webp`, v = globalThis.KB_FILES?.[f]; return new URL('../../' + f, import.meta.url).href + (v ? '?v=' + v : ''); };
const img = (id, alt = '') => h('img', { src: mapPic(id), alt, draggable: 'false', onerror: e => e.target.remove() });
const RANDOM = { id: 'wheel', name: 'RANDOMIZE', text: 'Let the wheel decide!', colors: ['#ffc83d', '#ff6b57', '#3a2170'] };

/** the button above PLAY: which map is next. can = false: only the leader of the party chooses */
export const mapButton = (ui, id, loads, can) => {
  const M = mapOf(id); return cut(h('button.mapb' + (can ? '' : '.no') + (loads ? '.loads' : ''), { type: 'button', title: can ? 'Choose a map' : 'The leader of the party chooses the map', style: { '--m': M.colors[0] }, onpointerenter: () => ui.sfx('ui_hover'), onclick: () => { ui.sfx('ui_open'); ui.maps.show(); } },
    h('span.in', h('span.pic', img(M.id)), h('span.tx', h('b', 'MAP'), h('span', loads ? 'Loading ...' : M.name)), icon('next'))), { c: [30, 12, 20, 14], b: 7, w: 5, drop: 11, planes: 1, seed: 'mapb' });
};

export class Maps {
  constructor(ui) { this.ui = ui; this.el = h('div.win.center.maps'); ui.el.append(this.el); }
  get can() { const p = this.ui.state.party; return !p || !!p.members?.find(m => m.you)?.leader; }
  show() { this.ui.act('maps'); this.draw(); this.ui.raise(this); }
  draw() {
    const n = MAPS.length;
    fill(this.el, h('div.dark'), slab('div.sheet', { c: [38, 16, 44, 14], b: 7, w: 6, planes: 2, drop: 10, z: { y: 104, amp: 20, step: 40, end: -12 } }, h('div.sh', h('h2', 'CHOOSE A MAP'), !this.can && h('span.who', icon('crown'), 'The leader chooses'), btn('', { icon: 'close', cls: 'sq small', title: 'Close', on: () => this.esc() })),
      h('div.grid', [...MAPS, ...SOON, RANDOM].map((M, i) => this.#card(M, i, i >= n && M !== RANDOM)))));
  }
  #card(M, i, soon) {
    const ui = this.ui, S = ui.state, sel = M.id === S.map, won = S.won?.[M.id]?.wins, rnd = M === RANDOM;
    return cut(h('button.mapc' + (sel ? '.sel' : '') + (soon ? '.soon' : '') + (rnd ? '.rnd' : ''), { type: 'button', 'data-map': M.id, style: { '--m': M.colors[0], '--m2': M.colors[1], '--m3': M.colors[2], '--i': i }, onpointerenter: () => !soon && ui.sfx('ui_hover'), onclick: e => this.#pick(M, soon, e.currentTarget) },
      h('span.pic', !soon && img(M.id, M.name), soon && icon('lock')), h('span.foot', h('b', M.name), h('span', soon ? 'Coming soon' : M.text)), sel && h('span.badge', icon('check'), 'CHOSEN'), !!won && h('span.won', icon('crown'), won > 1 && String(won))), { c: [24, 10, 30, 12], b: 6, w: 5, drop: 10, planes: 0, seed: 'map' + M.id });
  }
  #pick(M, soon, el) {
    const ui = this.ui; if (soon || !this.can) { ui.sfx('ui_error'); replay(el, 'shake'); ui.toast(soon ? M.name + ' is still being carved' : 'Only the leader of the party chooses the map', { icon: soon ? 'clock' : 'crown' }); return; }
    if (M === RANDOM) { ui.sfx('ui_go'); ui.shut(this); this.el.replaceChildren(); ui.act('wheel'); return; } ui.sfx(M.id === ui.state.map ? 'ui_close' : 'ui_equip'); if (M.id !== ui.state.map) ui.act('map', M.id); ui.shut(this); this.el.replaceChildren();
  }
  shut() { this.el.replaceChildren(); }
  esc() { this.ui.sfx('ui_close'); this.ui.shut(this); }
  key(e) { const n = e.code.match(/^Digit([1-6])$/)?.[1], l = n && this.el.querySelectorAll('.mapc')[n - 1]; if (l) l.click(); return !!l; }
}

/** over the film of the wheel: two black bars, SKIP, and the name of the map that has won */
export class WheelScreen {
  constructor(ui) { this.ui = ui; this.who = h('span.who'); this.word = h('div.wname'); this.card = h('div.wcard'); this.skip = btn('SKIP', { icon: 'next', cls: 'small', on: () => this.esc() }); this.el = h('section.scr.wheel', h('i.bar.t'), h('i.bar.b'), this.who, this.word, this.card, this.skip); ui.el.append(this.el); }
  /** who: the name of the bean that spins, '' = I am alone */
  enter() { this.el.classList.remove('won', 'last'); this.word.replaceChildren(); this.card.replaceChildren(); this.who.textContent = this.name ? this.name + ' spins the wheel!' : 'Where will it stop?'; }
  leave() { clearTimeout(this.t); this.name = ''; }
  /** the wheel has stopped: s = seconds until the last picture */
  win(id, s = 1.75) {
    const M = mapOf(id), long = M.name.length > 12, word = id => wordSvg(M.name, { color: M.colors[0], color2: M.colors[1], depth: 16, wild: 1.2, id }); this.word.innerHTML = word('w'); this.word.classList.toggle('long', long);
    fill(this.card, cut(h('div.wc', { style: { '--m': M.colors[0] } }, h('span.pic', img(M.id, M.name))), { c: [26, 12, 34, 14], b: 8, w: 6, drop: 12, planes: 0, seed: 'won' + M.id }), h('span.nm', { html: word('c') }), h('span.tx', M.text)); this.card.classList.toggle('long', long); this.el.classList.add('won'); this.t = setTimeout(() => this.el.classList.add('last'), s * 1000);
  }
  esc() { this.ui.sfx('ui_click'); this.ui.act('skipWheel'); }
  key(e) { if (e.repeat || !['Space', 'Enter'].includes(e.code)) return false; this.esc(); return true; }
}
