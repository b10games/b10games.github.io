// Small things that can come up on any screen: notes, questions, invitations, messages.
import { h, btn, slab, fill, sleep } from './dom.js';
import { icon } from './symbols.js';

export class Note {
  constructor(ui) { this.ui = ui; this.list = h('div.toasts'); ui.el.append(this.list); }
  toast(text, o = {}) {
    const same = [...this.list.children].find(e => e._t === text); if (same) same.remove(); while (this.list.children.length > 4) this.list.firstChild.remove();
    const e = slab('div.toast', { c: [14, 6, 18, 6], b: 4, w: 2.5, planes: 1, drop: 4 }, icon(o.icon || 'gem'), h('span', text)); e._t = text; if (o.color) e.style.setProperty('--tc', o.color); this.list.append(e);
    setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 220); }, (o.time || 2.6) * 1000);
  }
  #box(cls, ...kids) { const w = { el: h('div.win.box', slab('div.sheet.' + cls, { c: [34, 14, 40, 12], b: 7, w: 6, planes: 2, drop: 10 }, ...kids)) }; return w; }
  ask({ title, text, yes = 'YES', no = 'NO', danger } = {}) {
    return new Promise(res => {
      const ui = this.ui, end = v => { ui.sfx(v ? 'ui_click' : 'ui_back'); ui.shut(w); w.el.remove(); res(v); };
      const w = this.#box('ask', h('h2', title || 'Are you sure?'), text && h('p', text), h('div.row', btn(no, { on: () => end(false) }), btn(yes, { kind: danger ? 'bad' : 'go', on: () => end(true) }))); w.esc = () => end(false); w.key = e => e.code === 'Enter' && (end(true), true); w.shut = now => { if (now) { w.el.remove(); res(false); } }; ui.sfx('ui_open'); ui.raise(w);
    });
  }
  note(o) {
    const ui = this.ui; if (this.w) { ui.shut(this.w); this.w.el.remove(); this.w = null; } if (!o) return;
    this.w = this.#box('msg', o.busy && h('div.busy', h('i'), h('i'), h('i')), h('h2', o.title || ''), o.text && h('p', o.text), o.button && h('div.row', btn(o.button, { kind: 'go', on: () => { ui.sfx('ui_click'); this.note(null); ui.act('note'); } })));
    this.w.shut = now => { if (now) { this.w?.el.remove(); this.w = null; } }; ui.raise(this.w);
  }
  invite({ from, code, level } = {}) {
    return new Promise(res => {
      const ui = this.ui, e = slab('div.invite', { c: [26, 12, 32, 10], b: 6, w: 4, planes: 2, drop: 8, z: { x: 96, amp: 14, step: 26 } }, h('span.pic', icon('party')), h('div', h('b', (from || 'A friend') + ' invites you'), h('span', code ? 'Party ' + code : 'to a party', level && ' · Level ' + level)), btn('NO', { cls: 'small', on: () => end(false) }), btn('ACCEPT', { kind: 'go', cls: 'small', on: () => end(true) }));
      const end = async v => { clearTimeout(t); ui.sfx(v ? 'ui_join' : 'ui_back'); e.classList.add('out'); res(v); await sleep(200); e.remove(); }, t = setTimeout(() => end(false), 30000); ui.sfx('ui_open'); this.list.append(e);
    });
  }
}
