// Small lessons in the first runs. One at a time, each stays until it has been done once, and then it never comes back (Settings > Tips shows them again).
import { h, slab, key, fill } from './dom.js';
import { icon } from './symbols.js';

const mouse = () => h('span.key.mouse', icon('mouse'));
/** when: (run, bean, learned) => show it now    done: (learned) => it has been done    most: seconds until it goes by itself    pad: the names on a gamepad */
export const LESSONS = [
  { id: 'move', keys: ['W', 'A', 'S', 'D', 'mouse'], pad: ['LS', 'RS'], title: 'Run and look around', when: () => true, done: c => c.walk > 7 },
  { id: 'combo', keys: ['LMB'], pad: ['X'], title: 'Punch', text: 'Hold it to keep the combo going.', when: () => true, done: c => c.combo > 5 },
  { id: 'dodge', keys: ['SHIFT'], pad: ['B'], title: 'Dodge', text: 'Red ground: a hit is coming. Dodge it!', when: (r, m) => r.time > 9, done: c => c.dodge > 1 },
  { id: 'power', keys: ['RMB'], pad: ['Y'], title: 'Power move', text: 'Hits hard, then needs a short rest.', when: (r, m) => m.weapon.id !== 'fists' && m.cd.power <= 0, done: c => c.power > 1 },
  { id: 'air', keys: ['SPACE', 'LMB'], pad: ['A', 'X'], title: 'Drop attack', text: 'Jump, then hit.', when: r => r.time > 80, done: c => c.air > 0, most: 14 },
  { id: 'build', keys: ['TAB'], title: 'Your build', text: 'Shows your weapon and all your cards.', when: r => r.level > 5 && !r.boss, done: c => c.build > 0, most: 12 },
  { id: 'sig', keys: ['Q'], pad: ['LB'], title: 'Signature move', text: 'New from level 10. Every path has its own.', when: (r, m) => !!m.form.sig && m.cd.sig <= 0, done: c => c.sig > 0 },
  { id: 'ult', keys: ['R'], pad: ['RB'], title: 'Ultimate', text: 'It is charged. Let it loose!', when: (r, m) => !!m.form.ult && m.charge >= 1, done: c => c.ult > 0 }
];

export class Coach {
  constructor(ui) { this.ui = ui; this.el = h('div.coach'); this.run = null; this.now = null; }
  /** `taught` is kept on this computer: { move: 1, ... } */
  start(run) { this.run = run; this.c = { walk: 0, combo: 0, power: 0, sig: 0, ult: 0, air: 0, dodge: 0, build: 0 }; this.last = null; this.act = ''; this.at = null; this.t = 0; this.rest = 1.2; this.skip = new Set(); this.hide(true); if (this.el.parentNode !== this.ui.hud.el) this.ui.hud.el.append(this.el); }
  hide(now) { this.now = null; this.el.classList.remove('on', 'done'); if (now) this.el.replaceChildren(); }
  #show(l, pad) {
    this.now = l; this.t = 0; this.pad = pad; const ks = pad && l.pad ? l.pad : l.keys; this.el.classList.remove('done');
    fill(this.el, slab('div.co', { c: [14, 8, 20, 8], b: 5, w: 2.5, planes: 1, drop: 6 }, h('span.ks', ks.map(k => k === 'mouse' ? mouse() : key(k))), h('span.tx', h('b', l.title), l.text && h('span', l.text)), h('i.ok', icon('check')))); this.el.classList.add('on');
  }
  update(dt, run, input) {
    if (!run) { if (this.run) { this.run = null; this.hide(true); } return; } const app = this.ui.app, S = app.settings; if (S?.tips === false) { if (this.now) this.hide(true); return; } const T = this.taught(); if (LESSONS.every(l => T[l.id])) { if (this.now) this.hide(); return; }
    if (this.run !== run) this.start(run); const m = run.me, c = this.c, on = run.canPlay && !m.dead && !this.ui.open; if (!m) return;
    // what the player does
    if (on) { if (this.at) { const d = Math.hypot(m.pos.x - this.at.x, m.pos.z - this.at.z); if (d < 2 && m.act === 'free' && !m.move) c.walk += d; } this.at = { x: m.pos.x, z: m.pos.z }; } else this.at = null;
    if (m.move !== this.last) { this.last = m.move; if (m.move && c[m.move.kind] !== undefined) c[m.move.kind]++; } if (m.act !== this.act) { this.act = m.act; if (m.act === 'dodge') c.dodge++; } if (input.down.build) c.build++;
    const p = input.pad, pd = input.padDown; if (Math.abs(p.lx) + Math.abs(p.ly) > .4 || Object.values(pd).some(Boolean)) this.isPad = true; else if (input.dx || input.dy) this.isPad = false;
    for (const l of LESSONS) if (!T[l.id] && l !== this.now && l.done(c)) this.#learn(l, T);
    this.el.classList.toggle('away', !on); const l = this.now; if (l) {
      if (on) this.t += dt; if (this.leave > 0) { this.leave -= dt; if (this.leave <= 0) { this.hide(); this.rest = 1.4; } return; }
      if (l.done(c)) { this.#learn(l, T); this.el.classList.add('done'); this.ui.sfx('ui_ready', { vol: .5 }); this.leave = .9; } else if (l.most && this.t > l.most) { this.skip.add(l.id); this.hide(); this.rest = 4; } else if (!!this.isPad !== !!this.pad) this.#show(l, !!this.isPad); return;
    }
    if (!on || (this.rest -= dt) > 0) return; const next = LESSONS.find(l => !T[l.id] && !this.skip.has(l.id) && l.when(run, m, c)); if (next) this.#show(next, !!this.isPad);
  }
  taught() { const a = this.ui.app; return a.taught || (a.taught = {}); }
  #learn(l, T) { T[l.id] = 1; this.ui.act('taught'); }
}
