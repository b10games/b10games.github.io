import { h, fill, clamp } from './dom.js';
import { cut } from './cut.js';
import { logo } from './logo.js';

const TIPS = ['Everything in Facet was carved. You were not.', 'A heavy hit throws foes into each other.', 'Dodge just before a hit lands: time slows down for a moment.', 'Red on the ground means: be somewhere else.', 'At level 10 your weapon takes one of two paths. At 20 it does so again.',
  'A fallen friend can be lifted up. Stand close and hold E.', 'The outer part of a scythe hurts the most.', 'When a boss bends down after a big attack, that is your moment.', 'Jump and hit: the drop attack breaks shields.', 'When Doodledoom takes a deep breath, look at his throat.', 'Gilded foes carry a chest. It has a better card.', 'Everybody in the party levels up together.', 'Hold Tab to see what your bean has become.'];

export class Loading {
  constructor(ui) {
    this.bar = h('i.f'); this.text = h('span.tx'); this.tip = h('p.tip');
    this.el = h('section.scr.loading', h('div.lg', { html: logo() }), cut(h('div.lbar', h('span.track', this.bar)), { c: [16, 8, 20, 8], b: 5, w: 3, planes: 0, drop: 6 }), this.text, this.tip); ui.el.append(this.el);
  }
  enter() { this.n = Math.random() * TIPS.length | 0; this.next(); this.t = setInterval(() => this.next(), 5200); }
  leave() { clearInterval(this.t); }
  next() { this.n = (this.n + 1) % TIPS.length; fill(this.tip, TIPS[this.n]); this.tip.classList.remove('in'); void this.tip.offsetWidth; this.tip.classList.add('in'); }
  set(k, text) { if (k != null) this.bar.style.transform = `scaleX(${clamp(k)})`; if (text != null) this.text.textContent = text; }
}
