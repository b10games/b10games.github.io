// Pause, settings and how to play.
import { h, btn, slab, key, fill, clamp } from './dom.js';
import { cut } from './cut.js';
import { icon } from './symbols.js';

export const KEYS = [['W A S D', 'Move'], ['Mouse', 'Look around'], ['LMB', 'Attack (hold to keep going)'], ['RMB', 'Power move'], ['Q', 'Signature move (level 10)'], ['R', 'Ultimate (level 20)'], ['Shift', 'Dodge'], ['Space', 'Jump, hit in the air = drop attack'], ['E', 'Use, lift up a friend'], ['Tab', 'Your build'], ['1 2 3', 'Pick a card'], ['B', 'Emote'], ['Wheel', 'Camera distance'], ['Esc', 'Pause']];
const keys = s => /^[A-Z0-9]( [A-Z0-9])+$/.test(s) ? s.split(' ').map(k => key(k)) : s === 'Mouse' ? h('span.key.mouse', icon('mouse')) : s === 'Wheel' ? key('MMB') : key(s);
export const keyList = l => h('div.klist', l.map(([k, t]) => h('div.kl', h('span.ks', keys(k)), h('span', t))));

/** a row of choices, a slider, a switch */
const choice = (names, v, on) => { const l = names.map((n, i) => cut(h('button.ch' + (i === v ? '.sel' : ''), { type: 'button', onclick: () => { l.forEach((e, k) => e.classList.toggle('sel', k === i)); on(i); } }, h('span.in', n)), { c: [i ? 3 : 10, i === names.length - 1 ? 12 : 3, i === names.length - 1 ? 8 : 3, i ? 3 : 7], b: 3, w: 1.5, s: 8, planes: 0, drop: 3 })); return h('div.choice', l); };
const slider = (v, a, b, on, show) => {
  const f = h('i.f'), n = h('i.kn'), t = h('b'), e = h('div.slider', h('span.track', f), n, t); let x = clamp((v - a) / (b - a)); const put = () => { f.style.transform = `scaleX(${x})`; n.style.left = `calc((100% - .9rem) * ${x})`; t.textContent = show(a + (b - a) * x); }; put();
  const set = ev => { const r = e.querySelector('.track').getBoundingClientRect(); x = Math.round(clamp((ev.clientX - r.left) / r.width) * 20) / 20; put(); on(a + (b - a) * x); };
  e.addEventListener('pointerdown', ev => { e.setPointerCapture(ev.pointerId); e.classList.add('hold'); set(ev); }); e.addEventListener('pointermove', ev => e.classList.contains('hold') && set(ev)); for (const k of ['pointerup', 'pointercancel']) e.addEventListener(k, () => e.classList.remove('hold')); return e;
};
const toggle = (v, on) => { const e = cut(h('button.tog' + (v ? '.on' : ''), { type: 'button', onclick: () => { v = !v; e.classList.toggle('on', v); e.querySelector('b').textContent = v ? 'ON' : 'OFF'; on(v); } }, h('span.in', h('i'), h('b', v ? 'ON' : 'OFF'))), { c: [12, 6, 14, 6], b: 4, w: 2, planes: 0, drop: 4 }); return e; };

export class Settings {
  constructor(ui) { this.ui = ui; this.el = h('div.win.center.settings'); ui.el.append(this.el); }
  show() {
    const ui = this.ui, s = ui.app.settings || {}, set = k => v => { ui.sfx('ui_click'); ui.act('setting', k, v); }, quiet = k => v => ui.act('setting', k, v), pc = v => Math.round(v * 100) + ' %', row = (n, e) => h('div.set', h('span', n), e), full = !!document.fullscreenElement;
    fill(this.el, h('div.dark'), slab('div.sheet', { c: [38, 16, 44, 14], b: 7, w: 6, planes: 2, drop: 10, z: { y: 104, amp: 20, step: 40, end: -12 } }, h('div.sh', h('h2', 'SETTINGS'), btn('', { icon: 'close', cls: 'sq small', title: 'Close', on: () => this.esc() })), h('div.cols',
      h('div.c', h('h3', icon('screen'), 'PICTURE'), row('Graphics', choice(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'], s.quality ?? 2, set('quality'))), row('Full screen', toggle(full, v => { ui.sfx('ui_click'); try { v ? document.documentElement.requestFullscreen() : document.exitFullscreen(); } catch (e) { /* not allowed here */ } })), row('Screen shake', slider(s.shake ?? 1, 0, 1, quiet('shake'), pc)), row('Damage numbers', toggle(s.numbers ?? true, set('numbers'))), row('Names over beans', toggle(s.names ?? true, set('names'))),
        h('h3', icon('sound'), 'SOUND'), row('Everything', slider(s.master ?? .8, 0, 1, quiet('master'), pc)), row('Music', slider(s.music ?? .7, 0, 1, quiet('music'), pc)), row('Effects', slider(s.sfx ?? 1, 0, 1, quiet('sfx'), pc)),
        h('h3', icon('mouse'), 'MOUSE'), row('Speed', slider(s.mouse ?? 1, .2, 3, quiet('mouse'), v => v.toFixed(1))), row('Turn up and down around', toggle(s.invert ?? false, set('invert'))), row('Tips while you play', toggle(s.tips ?? true, set('tips')))),
      h('div.c.k', h('h3', icon('fists'), 'KEYS'), keyList(KEYS))))); ui.raise(this);
  }
  esc() { this.ui.sfx('ui_close'); this.ui.shut(this); this.el.replaceChildren(); }
}

export class Pause {
  constructor(ui) { this.ui = ui; this.el = h('div.win.pause'); ui.el.append(this.el); }
  show(o = {}) {
    const ui = this.ui, v = ui.hud.v, leave = async () => { if (await ui.ask({ title: 'Leave the run?', text: 'All weapons and upgrades of this run are gone. You keep the Glints you have earned.', yes: 'LEAVE', no: 'STAY', danger: true })) { this.hide(); ui.act('leaveRun'); } };
    const item = (t, ic, on, kind) => btn(t, { icon: ic, kind, cls: 'item', cut: { c: [18, 8, 24, 8], b: 5, w: 4, s: 12, drop: 8 }, on });
    fill(this.el, h('div.dark'), h('div.pmenu', h('h1', 'PAUSED'), h('p', o.solo === false ? 'Your friends keep fighting.' : 'The Carvings wait politely.'), item('CONTINUE', 'play', () => this.esc(), 'go'), item('SETTINGS', 'gear', () => { ui.sfx('ui_open'); ui.settings.show(); }), item('HOW TO PLAY', 'eye', () => { ui.sfx('ui_open'); ui.help.show(); }), item('LEAVE RUN', 'leave', leave)), h('div.pb', ui.build.view({ weapon: v.weapon, form: v.form, up: v.up, stats: o.stats })));
    ui.sfx('ui_open'); ui.raise(this);
  }
  hide() { if (!this.ui.wins.includes(this)) return; this.ui.shut(this); this.shut(true); }
  shut() { this.ui.unmount(this.el); this.el.replaceChildren(); }
  esc() { this.ui.sfx('ui_close'); this.hide(); this.ui.act('resume'); }
}

export class Help {
  constructor(ui) { this.ui = ui; this.el = h('div.win.center.help'); ui.el.append(this.el); }
  show() {
    const p = (n, art, t, ...x) => slab('div.hp1', { c: [22, 10, 28, 10], b: 6, w: 5, planes: 1, z: { y: 218, amp: 18, step: 34, end: n % 2 ? 10 : -10 } }, h('div.art', art), h('h3', t), ...x);
    fill(this.el, h('div.dark'), slab('div.sheet', { c: [38, 16, 44, 14], b: 7, w: 6, planes: 2, drop: 10 }, h('div.sh', h('h2', 'HOW TO PLAY'), btn('', { icon: 'close', cls: 'sq small', title: 'Close', on: () => this.esc() })), h('div.four',
      p(1, h('div.a1', icon('fists'), icon('next'), icon('hammer'), icon('next'), icon('hammer_a', ['earth'])), '1 · GROW', h('p', 'Start with your fists. Broken Carvings drop shards; every level brings a new card. At ', h('b', 'level 10'), ' and ', h('b', '20'), ' your weapon takes a new path.')),
      p(2, h('div.a2', key('LMB'), key('RMB'), key('Q'), key('R')), '2 · HIT', h('p', h('b', 'LMB'), ' combo, ', h('b', 'RMB'), ' power move, ', h('b', 'Q'), ' signature, ', h('b', 'R'), ' ultimate. In the air LMB is a drop attack.')),
      p(3, h('div.a3', h('i.zone'), icon('bean'), icon('dodge')), '3 · MOVE', h('p', h('b', 'Red ground'), ' means a hit is coming. ', h('b', 'Shift'), ' dodges right through it. After a big attack a boss is open.')),
      p(4, h('div.a4', icon('gate'), icon('next'), icon('boss')), '4 · GO ON', h('p', 'Every map has four regions and four bosses, in 20 minutes. Lift up friends with ', h('b', 'E'), '. At the end waits the one with the ', h('b', 'crown'), '.'))),
      h('div.row', btn('GOT IT', { kind: 'go', cls: 'mid', on: () => this.esc() })))); this.ui.raise(this);
  }
  esc() { this.ui.sfx('ui_close'); this.ui.shut(this); this.el.replaceChildren(); }
  key(e) { if (e.code === 'Enter') { this.esc(); return true; } return false; }
}
