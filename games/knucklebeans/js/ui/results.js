// After a run.
import { h, btn, slab, fill, clamp, num, short, mmss, sleep, rich } from './dom.js';
import { cut } from './cut.js';
import { icon, beanFace } from './symbols.js';
import { form, upgrade, parent, children, modelOf, land } from './data.js';
import { title } from './hud.js';

export class Results {
  constructor(ui) { this.ui = ui; this.el = h('div.win.results'); ui.el.append(this.el); }
  show(o = {}) {
    const ui = this.ui, f = form(ui, o.weapon, (o.forms || []).at(-1) || 'base'), win = !!o.win; this.el.className = 'win results' + (win ? ' won' : ''); clearTimeout(this.t);
    const stat = (ic, n, v) => h('div.rs', icon(ic), h('span', n), h('b', v));
    const lv = this.lv = h('b', String(o.bean?.from?.level ?? ui.state.me.level ?? 1)), xp = this.xp = h('i.f'), gl = this.gl = h('b', '0');
    const path = o.weapon && h('div.path', ['base', ...(o.forms || []).filter(x => x !== 'base')].map((k, i, l) => { const g = form(ui, o.weapon, k), other = children(parent(k)).find(x => x !== k); return h('div.pn' + (i === l.length - 1 ? '.last' : ''), { style: { '--w1': g.c1, '--w2': g.c2 } }, i > 0 && h('i.ln'), cut(h('span.pic', icon(g.icon)), { c: [14, 6, 18, 6], b: 4, w: 2.5, planes: 1, drop: 4 }), h('span', g.name), other && h('span.other', icon(modelOf(o.weapon, other)))); }));
    const left = h('div.rl', h('div.w', { html: title(win ? 'THE KING FALLS' : 'KNOCKED OUT', win ? { color: '#fff3c4', color2: '#ffc83d', wild: 1.4, depth: 18 } : { color: '#d7cfe8', color2: '#8d86a8', wild: 1.8, depth: 18 }) }), h('p.sb', win ? (o.mode === 'quick' ? 'Quick Game · ' : '') + 'He sits down, looks at the beans, and lets go of the chisel.' : 'You made it to ' + (o.region || 'Dawnfield') + '. The King is still carving.'),
      h('div.grid', stat('clock', 'Time', mmss(o.time)), stat('up', 'Level', o.level ?? 1), stat('kills', 'Carvings broken', num(o.kills)), stat('crown', 'Champions', num(o.champions)), stat('boss', 'Bosses', (o.bosses || 0) + ' / 4'), stat('fists', 'Damage', short(o.damage)), stat('star', 'Best combo', num(o.combo))));
    const mid = slab('div.rm', { c: [24, 14, 30, 12], b: 6, w: 5, planes: 2 }, h('h3', 'YOUR WEAPON'), path || h('p', 'Only your fists.'), h('h3', 'UPGRADES'), h('div.ups', (o.up || []).map(u => { const x = upgrade(ui, u); return cut(h('span.up', { style: { '--rc': x.col }, title: x.name }, icon(x.icon, x.tags), h('em', Array.from({ length: x.step }, () => h('i')))), { c: [9, 4, 11, 4], b: 3, w: 1.5, planes: 0 }); })), !o.up?.length && h('p', 'None this time.'));
    const right = slab('div.rr', { c: [14, 26, 12, 30], b: 6, w: 5, planes: 2, z: { y: 128, amp: 18, step: 34, end: 8 } }, h('div.gl', icon('glint'), gl, h('span', 'GLINTS EARNED')), h('div.bl', cut(h('span.hex', lv), { c: [15, 13, 16, 12], b: 4, w: 2, planes: 2 }), h('div', h('span', 'BEAN LEVEL'), h('span.bar', xp)), this.upMsg = h('em')), (o.unlocked || []).length > 0 && h('div.unl', h('span', 'NEW IN YOUR LOCKER'), h('b', o.unlocked.join(', '))));
    const table = o.party?.length > 1 && slab('div.rt', { c: [18, 10, 24, 10], b: 5, w: 4, planes: 1 }, h('div.tr.th', h('span'), h('span', 'PARTY'), h('span', 'WEAPON'), h('span', 'BROKEN'), h('span', 'DAMAGE'), h('span', 'LIFTED UP')), o.party.map(p => { const g = form(ui, p.weapon, p.form || 'base'), best = Math.max(...o.party.map(q => q.damage || 0)); return h('div.tr' + (p.you ? '.you' : ''), h('span.pic', beanFace(p.color)), h('b', p.name || 'Bean', p.leader && icon('crown')), h('span.wp', icon(g.icon), g.name), h('span', num(p.kills)), h('span' + (p.damage === best ? '.top' : ''), short(p.damage)), h('span', num(p.lifts))); }));
    const res = new Promise(r => this.done = r), end = v => () => { ui.sfx('ui_click'); ui.shut(this); this.el.replaceChildren(); this.done?.(v); this.done = null; };
    fill(this.el, h('div.dark'), left, h('div.rx', mid, right, table), h('div.ra', o.again !== false && btn('PLAY AGAIN', { icon: 'reroll', cls: 'mid', on: end('again') }), btn('BACK TO LOBBY', { kind: 'go', cls: 'big', cut: { c: [28, 12, 32, 12], b: 7, w: 5, drop: 14, planes: 3, shine: true }, on: end('lobby') })));
    this.esc = end('lobby'); ui.raise(this); this.#count(o); return res;
  }
  async #count(o) {
    const a = o.bean?.from || {}, b = o.bean?.to || a, run = this.run = {}; this.xp.style.transition = 'none'; this.xp.style.transform = `scaleX(${clamp(a.xp || 0)})`; await sleep(700); if (this.run !== run || !this.ui.wins.includes(this)) return;
    const n = o.glints || 0, t0 = performance.now(); const tick = () => { if (this.run !== run) return; const k = clamp((performance.now() - t0) / 900); this.gl.textContent = num(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); }; tick(); if (n) this.ui.sfx('glint');
    for (let l = a.level || 1; l <= (b.level || 1); l++) { const to = l < b.level ? 1 : b.xp || 0; this.xp.style.transition = 'none'; this.xp.style.transform = `scaleX(${l === a.level ? clamp(a.xp || 0) : 0})`; void this.xp.offsetWidth; this.xp.style.transition = ''; this.xp.style.transform = `scaleX(${clamp(to)})`; await sleep(950); if (this.run !== run || !this.ui.wins.includes(this)) return; if (l < b.level) { this.lv.textContent = l + 1; this.upMsg.textContent = 'LEVEL UP!'; this.ui.sfx('levelup'); } }
  }
  hide() { this.run = null; this.ui.shut(this); this.el.replaceChildren(); this.done?.('lobby'); this.done = null; }
  key(e) { if (e.code === 'Enter') { this.esc(); return true; } return false; }
}
