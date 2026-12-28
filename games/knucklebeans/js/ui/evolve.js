// Level 10 and 20: the weapon cracks and becomes one of two others. The biggest moment of a run.
import { h, key, slab, fill, clamp, sleep } from './dom.js';
import { cut, wordSvg, zigzag, rng, P, tone, mix } from './cut.js';
import { icon } from './symbols.js';
import { form, children, lines } from './data.js';
import { title } from './hud.js';
import { partyRow, twice } from './cards.js';

const ZIG = (() => { const r = rng(23); return zigzag([0, -40], [0, 1120], 118, 74, r).map((p, i) => [p[0] + (i % 2 ? 0 : -(r() * 40)) + 26, p[1]]); })();       // the crack, in a field 1080 high, around x = 0

export class Evolve {
  constructor(ui) { this.ui = ui; this.stage = h('div.st'); this.top = h('div.etop'); this.foot = h('div.cparty'); this.el = h('div.win.evolve', this.stage, this.top, this.foot); ui.el.append(this.el); }
  show(o = {}) {
    const ui = this.ui; clearTimeout(this.gone); this.o = o; this.picked = null; this.tap = null; this.sel = -1; this.el.className = 'win evolve'; const from = form(ui, o.weapon, o.form || 'base'), opts = children(o.form || 'base').map(k => form(ui, o.weapon, k)); this.opts = opts; if (opts[1]?.f.length > 1) opts[1] = { ...opts[1], c2: mix(opts[1].c2, '#1d1640', .5) };          // two forms of one path: the right one is the darker one
    this.halves = opts.map((f, i) => this.#half(f, i)); this.core = h('div.core', ui.mount(h('div.view3d'), { ...from.model, spin: true, zoom: 1.1 }), h('div.cracks', { html: cracks() }), h('b', from.name));
    this.line = h('div.rift', { html: `<svg viewBox="-200 0 400 1080" preserveAspectRatio="xMidYMid slice"><polyline class="r1" points="${P(ZIG)}"/><polyline class="r2" points="${P(ZIG)}"/></svg>` });
    fill(this.stage, h('div.burst', { html: burst(opts) }), this.halves, this.line, this.core, h('div.eflash'));
    fill(this.top, slab('div.eplate', { c: [0, 0, 70, 62], b: 6, w: 5, planes: 2, drop: 9 }, h('span.chip', { style: { '--k0': '#ffc83d' } }, 'LEVEL ' + (o.level || 10)), h('div.w', { html: wordSvg(o.level === 20 ? 'FINAL FORM' : 'CHOOSE A PATH', { color: '#f6efe2', color2: '#ffc83d', wild: 1.2 }) }), h('p', 'Double-click to choose'), this.tbox = h('div.tbox', icon('clock'), this.time = h('span.time', h('i.f')), this.secs = h('b.secs')))); this.#party(); this.#clock(o.time); ui.raise(this); ui.sfx('evolve_start'); void this.el.offsetWidth; this.el.classList.add('s1');
    this.open = setTimeout(() => { this.el.classList.add('s2'); }, 1050); return new Promise(r => this.done = r);
  }
  set(o = {}) { if (!this.o) return; Object.assign(this.o, o); if (o.party) this.#party(); if ('time' in o) this.#clock(o.time); }
  #half(f, i) {
    const key2 = f.f.length === 1 ? 'Q' : 'R';
    const word = f.own || f.name, e = h(`button.half.h${'AB'[i]}`, { type: 'button', style: { '--p1': f.c1, '--p2': f.c2, '--pg': f.glow, '--pd': mix(tone(f.c2, -.45), '#1d1b2e', .3) }, onclick: () => this.pick(i), onpointerenter: () => this.#hover(i) }, h('div.bg', { html: rays(i, f) }), h('div.stk', h('div.mod', h('div.disc', { html: disc(i) }), this.ui.mount(h('div.view3d'), { ...f.model, spin: true, zoom: 1.1 })), h('div.lo', h('div.big.fitw' + (lines(word).length > 1 ? '.two' : ''), { html: title(word, { color: tone(f.c1, .25), color2: f.c1, ink: tone(f.c2, -.72), wild: 1.5, depth: 18, bevel: 7 }) }),
        cut(h('div.txt', h('span.em', icon(f.emblem)), f.own && h('h3', f.name), h('p', f.text), h('div.lns', f.lines.map(l => h('div.ln' + (l[0] === key2 ? '.new' : ''), key(l[0]), h('span', l[1]), l[0] === key2 && h('em', key2 === 'Q' ? 'SIGNATURE' : 'ULTIMATE'))))), { c: i ? [16, 36, 16, 40] : [36, 16, 40, 16], b: 7, w: 6, planes: 2, drop: 10 }), key(String(i + 1))))); return e;
  }
  #hover(i) { if (this.picked != null || this.sel === i) return; this.sel = i; this.el.dataset.sel = i; this.ui.sfx('card_hover'); }
  #party() { fill(this.foot, partyRow(this.o.party)); }
  #clock(t) { clearInterval(this.t); this.end = t > 0 ? performance.now() + t * 1000 : 0; this.tbox.style.display = this.end ? '' : 'none'; if (!this.end) return; const step = () => { const l = Math.max(0, (this.end - performance.now()) / 1000), s = String(Math.ceil(l)); this.time.firstChild.style.transform = `scaleX(${clamp(l / t)})`; if (this.secs.textContent !== s) { this.secs.textContent = s; this.tbox.classList.toggle('hot', l <= 5); } if (l <= 0) { clearInterval(this.t); if (this.picked == null) this.pick(Math.max(0, this.sel), true); } }; this.t = setInterval(step, 100); step(); }
  key(e) { if (e.repeat) return true; const n = /^(Digit|Numpad)([12])$/.exec(e.code); if (n) { this.pick(+n[2] - 1); return true; } if (e.code === 'ArrowLeft') { this.#hover(0); return true; } if (e.code === 'ArrowRight') { this.#hover(1); return true; } if (e.code === 'Enter' && this.sel >= 0) { this.pick(this.sel); return true; } return false; }
  esc() { }
  pick(i, now) {
    if (this.picked != null || !this.opts?.[i]) return; if (!now && !twice(this, i)) { this.#hover(i); return; } this.picked = i; clearInterval(this.t); clearTimeout(this.open); const f = this.opts[i], q = f.f.length === 1 ? 'Q' : 'R', l = f.lines.find(x => x[0] === q); this.el.dataset.sel = i; this.el.classList.add('s1', 's2', 'done', 'win' + i); this.at = performance.now(); this.ui.sfx('evolve_pick'); setTimeout(() => this.ui.sfx('evolve_done'), 520);
    this.stage.append(h('div.pay', h('div.w.fitw' + (lines(f.name).length > 1 ? '.two' : ''), { html: title(f.name, { color: tone(f.c1, .35), color2: f.c1, ink: tone(f.c2, -.75), wild: 1.7, depth: 20, bevel: 7 }) }), l && cut(h('div.got', key(q), h('div', h('em', q === 'Q' ? 'SIGNATURE MOVE UNLOCKED' : 'ULTIMATE UNLOCKED'), h('span', l[1]))), { c: [20, 10, 26, 10], b: 6, w: 4, planes: 1, drop: 8 }))); const d = this.done; this.done = null; d?.(f.f);
  }
  async hide() { if (!this.o) return; if (this.picked != null) await sleep(Math.max(0, 2300 - (performance.now() - this.at))); if (!this.o) return; this.ui.shut(this); this.#clean(true); }
  shut(now) { if (now) this.#clean(); }
  #clean(soft) { clearInterval(this.t); clearTimeout(this.open); this.o = null; this.done?.(null); this.done = null; if (soft) this.el.classList.add('on', 'bye'); const f = () => { this.ui.unmount(this.el); this.el.classList.remove('on', 'bye'); this.stage.replaceChildren(); }; if (soft) this.gone = setTimeout(f, 260); else f(); }
}
/** light in the path's colours behind each half */
function rays(i, f) { const r = rng(i * 7 + 3), cx = i ? 560 : 440; let s = `<rect width="1000" height="1080" class="b0"/>`; for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283 + r() * .3, w = .1 + r() * .16, R = 1500; s += `<polygon class="b${1 + k % 2}" points="${P([[cx, 470], [cx + Math.cos(a - w) * R, 470 + Math.sin(a - w) * R], [cx + Math.cos(a + w) * R, 470 + Math.sin(a + w) * R]])}"/>`; }
for (let k = 0; k < 16; k++) { const x = r() * 1000, y = 200 + r() * 860, z = 10 + r() * 46, a = r() * 6; s += `<polygon class="b${3 + k % 2} fly" style="--d:${(r() * 6).toFixed(1)}s" points="${P([0, 1, 2].map(j => [x + Math.cos(a + j * 2.1) * z, y + Math.sin(a + j * 2.1) * z * 1.4]))}"/>`; } return `<svg viewBox="0 0 1000 1080" preserveAspectRatio="xMidYMid slice">${s}</svg>`; }
/** the bright stone behind a weapon */
const disc = i => { const r = rng(i * 5 + 9); return '<svg viewBox="-100 -100 200 200">' + [[98, 'b5'], [74, 'b6']].map(([R, c]) => `<polygon class="${c}" points="${P(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * 6.283 + r() * .3, q = R * (.86 + r() * .2); return [Math.cos(a) * q, Math.sin(a) * q]; }))}"/>`).join('') + '</svg>'; };
/** cracks that run over the old weapon */
function cracks() { const r = rng(8); let s = ''; for (let i = 0; i < 9; i++) { let a = i / 9 * 6.283 + r() * .5, x = 200, y = 200; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { const l = 22 + r() * 40; a += (r() - .5) * 1.2; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); } s += `<polyline style="--d:${(i * .05).toFixed(2)}s" pathLength="1" points="${P(pts)}"/>`; } return `<svg viewBox="0 0 400 400">${s}</svg>`; }

/** light that breaks out of the weapon, in the colours of the two paths */
function burst(opts) { const r = rng(31); let s = ''; for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283 + r() * .2, w = .03 + r() * .08, R = 260 + r() * 260, f = opts[Math.cos(a) > 0 ? 1 : 0]; if (f) s += `<polygon style="--d:${(r() * .5).toFixed(2)}s" fill="${mix(k % 3 ? f.c2 : f.c1, '#100e1c', .35)}" points="${P([[500, 500], [500 + Math.cos(a - w) * R, 500 + Math.sin(a - w) * R], [500 + Math.cos(a + w) * R, 500 + Math.sin(a + w) * R]])}"/>`; } return `<svg viewBox="0 0 1000 1000">${s}</svg>`; }
