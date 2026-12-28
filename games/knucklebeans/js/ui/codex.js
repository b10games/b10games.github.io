// The six weapons with their trees, and the numbers of all your runs.
import { h, slab, key, fill, num, short, mmss } from './dom.js';
import { cut } from './cut.js';
import { icon } from './symbols.js';
import { form, WEAPONS, modelOf } from './data.js';

export class Codex {
  constructor(ui) { this.ui = ui; this.w = null; this.f = 'base'; this.list = h('nav.wlist'); this.tree = h('div.tree'); this.info = h('div.cinfo'); this.el = h('section.scr.codex', h('div.dim'), this.list, this.tree, this.info); ui.el.append(this.el); }
  ids() { const k = Object.keys(this.ui.app.weapons || {}), at = id => (WEAPONS.indexOf(id) + 99) % 99; return k.length ? k.sort((a, b) => at(a) - at(b)) : WEAPONS; }
  known(id, f) { return this.ui.known(modelOf(id, f)); }
  enter() { if (!this.w) this.w = this.ids()[0]; this.draw(); }
  leave() { this.ui.unmount(this.el); this.info.replaceChildren(); this.tree.replaceChildren(); }
  draw() {
    const ui = this.ui, ids = this.ids(); fill(this.list, ids.map(id => { const f = form(ui, id), n = ['base', 'a', 'b', 'a1', 'a2', 'b1', 'b2'].filter(k => this.known(id, k)).length; return cut(h('button.wt' + (id === this.w ? '.sel' : '') + (n ? '' : '.dark'), { type: 'button', onclick: () => { if (id === this.w) return; ui.sfx('ui_click'); this.w = id; this.f = 'base'; this.draw(); }, onpointerenter: () => ui.sfx('ui_hover') }, h('span.in', h('span.pic', icon(f.icon)), h('span.nm', h('b', f.name), h('span', n + ' / 7 forms')))), { c: [16, 7, 20, 7], b: 4, w: 3, planes: 1, drop: 5, seed: 'cx' + id }); })); this.#tree(); this.#info();
  }
  #tree() {
    const id = this.w, node = (k, x, y) => { const f = form(this.ui, id, k), on = this.known(id, k), e = cut(h('button.node' + (on ? '' : '.dark') + (k === this.f ? '.sel' : '') + '.l' + (k === 'base' ? 0 : k.length), { type: 'button', style: { '--w1': f.c1, '--w2': f.c2, left: x + '%', top: y + '%' }, onclick: () => { this.ui.sfx('ui_click'); this.f = k; this.#tree(); this.#info(); }, onpointerenter: () => this.ui.sfx('ui_hover') }, h('span.pic', icon(f.icon, [f.emblem])), h('b', on ? f.name : '???')), { c: [18, 8, 22, 8], b: 5, w: 3, planes: 1, drop: 6, seed: 'nd' + id + k }); return e; };
    const pos = { base: [10, 50], a: [48, 25], b: [48, 75], a1: [88, 11], a2: [88, 38], b1: [88, 62], b2: [88, 89] }, L = [['base', 'a'], ['base', 'b'], ['a', 'a1'], ['a', 'a2'], ['b', 'b1'], ['b', 'b2']];
    const lines = L.map(([p, q]) => { const [x, y] = pos[p], [u, v] = pos[q], m = (x + u) / 2; return `<polyline class="${this.known(id, q) ? 'on' : ''}" points="${x},${y} ${m - 3},${y + (v - y) * .12} ${m + 3},${v - (v - y) * .12} ${u},${v}"/>`; }).join('');
    fill(this.tree, h('div.lines', { html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>` }), h('span.col.c0', 'START'), h('span.col.c1', 'LEVEL 10'), h('span.col.c2', 'LEVEL 20'), Object.entries(pos).map(([k, p]) => node(k, ...p)));
  }
  #info() {
    this.ui.unmount(this.info); const f = form(this.ui, this.w, this.f), on = this.known(this.w, this.f), s = this.ui.app.stats?.weapons?.[this.w] || {};
    fill(this.info, slab('div.ci' + (on ? '' : '.dark'), { c: [30, 14, 36, 12], b: 6, w: 6, planes: 2, z: { y: 270, amp: 24, step: 42, end: -14 } }, h('div.art', { style: { '--w1': f.c1, '--w2': f.c2 } }, this.ui.mount(h('div.view3d'), { ...f.model, spin: true, dark: !on })), f.path && h('span.path', { style: { '--w1': f.c1, '--w2': f.c2 } }, icon(f.emblem), f.path), h('h2', on ? f.name : '???'), h('p', on ? f.text : this.f === 'base' ? 'Choose this weapon once in a run to learn about it.' : 'Reach this form in a run to uncover it.'), on && h('div.lns', f.lines.map(l => h('div.ln', key(l[0]), h('span', l[1])))), this.f === 'base' && on && h('div.fsts', h('span', 'Runs', h('b', num(s.runs))), h('span', 'Wins', h('b', num(s.wins))))));
  }
}

export class Stats {
  constructor(ui) { this.ui = ui; this.box = h('div.sbox'); this.el = h('section.scr.stats', h('div.dim'), this.box); ui.el.append(this.el); }
  enter() {
    const ui = this.ui, s = ui.app.stats || {}, big = (ic, v, n, c) => slab('div.sb', { c: [24, 10, 30, 10], b: 6, w: 5, planes: 2 }, h('span.pic', { style: { color: c } }, icon(ic)), h('b', v), h('span', n)), t = s.played || 0, best = Object.entries(s.weapons || {}).sort((a, b) => (b[1].runs || 0) - (a[1].runs || 0));
    fill(this.box, h('div.srow.a', big('trophy', num((s.wins || 0) + (s.quickWins || 0)), 'Runs won', '#ffc83d'), big('swords', num(s.runs), 'Runs played', '#c9d3e6'), big('clock', s.fastest ? mmss(s.fastest) : '-', 'Fastest win', '#7fd0ff'), big('star', num(s.bestCombo), 'Best combo', '#ff8a3c')),
      h('div.srow.b', slab('div.sl', { c: [24, 12, 30, 12], b: 6, w: 5, planes: 1 }, h('h3', 'ALL YOUR RUNS'), [['kills', 'Carvings broken', num(s.kills)], ['crown', 'Champions beaten', num(s.champions)], ['boss', 'Bosses beaten', num(s.bosses)], ['fists', 'Most damage in a run', short(s.bestDamage)], ['friend', 'Friends lifted up', num(s.lifts)], ['clock', 'Time played', (t / 3600 | 0) + ' h ' + (t / 60 % 60 | 0) + ' min']].map(r => h('div.sr', icon(r[0]), h('span', r[1]), h('b', r[2])))),
        slab('div.sl.w', { c: [12, 26, 14, 28], b: 6, w: 5, planes: 1 }, h('h3', 'WEAPONS'), best.length ? best.map(([id, w]) => { const f = form(ui, id), m = best[0][1].runs || 1; return h('div.sr', icon(f.icon), h('span.nm', f.name), h('span.bar', h('i.f', { style: { transform: `scaleX(${(w.runs || 0) / m})` } })), h('span', num(w.runs) + ' runs'), h('b', num(w.wins) + (w.wins === 1 ? ' win' : ' wins'))); }) : h('p', 'Play a run and your weapons show up here.'))));
  }
}
