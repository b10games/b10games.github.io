// After a run.
import { h, btn, key, slab, fill, clamp, num, short, mmss, sleep } from './dom.js';
import { cut, wordSvg, rng, P } from './cut.js';
import { icon, beanFace } from './symbols.js';
import { form, upgrade, LANDS, myColor } from './data.js';

const ROAD = [['Dawnfield', '#b6e07a', '#4f9c5c', 70], ['Amber Gorge', '#ffc06a', '#b8542c', 100], ['Glasspeak', '#cfe0ff', '#7d5ce0', 132], ['The Throne', '#fff3d0', '#c99a4a', 172]];
const upTile = (ui, u) => { const x = upgrade(ui, u); return cut(h('span.up', { style: { '--rc': x.col }, title: x.name }, icon(x.icon, x.tags), h('em', Array.from({ length: x.step }, () => h('i')))), { c: [9, 4, 11, 4], b: 3, w: 1.5, planes: 0 }); };

export class Results {
  constructor(ui) { this.ui = ui; this.el = h('div.win.results'); ui.el.append(this.el); }
  show(o = {}) {
    const ui = this.ui, win = !!o.win, list = ['base', ...(o.forms || []).filter(x => x !== 'base')]; this.el.className = 'win results' + (win ? ' won' : '');
    const word = wordSvg(win ? 'THE KING FALLS' : 'KNOCKED OUT', win ? { color: '#fff3c4', color2: '#ffc83d', wild: 1.4, depth: 18 } : { color: '#ece6f7', color2: '#a49cc4', wild: 1.8, depth: 18 }), at = Math.max(0, LANDS.indexOf(String(o.region || '').toUpperCase()));
    const head = h('div.rh', h('div', h('div.w', { html: word }), h('p', win ? 'He sits down, looks at the beans, and lets go of the chisel.' : `You made it to ${o.region || 'Dawnfield'}. The King is still carving.`)), o.mode === 'quick' && h('span.chip', 'Quick Game'));
    const numbers = slab('div.rp', { c: [12, 26, 14, 22], b: 6, w: 5, planes: 1 }, [['clock', 'Time', mmss(o.time)], ['up', 'Level', o.level ?? 1], ['kills', 'Carvings broken', num(o.kills)], ['crown', 'Champions', num(o.champions)], ['boss', 'Bosses', (o.bosses || 0) + ' / 4'], ['fists', 'Damage', short(o.damage)], ['star', 'Best combo', num(o.combo)]].map(([ic, n, v]) => h('div.rs', icon(ic), h('span', n), h('b', v))));
    const path = h('div.forms', list.map((k, i) => { const g = form(ui, o.weapon, k); return h('div.pn' + (i === list.length - 1 ? '.last' : ''), { style: { '--w1': g.c1 } }, i > 0 && h('i'), cut(h('span.pic', i === list.length - 1 && g.model ? ui.mount(h('div.view3d'), { ...g.model, spin: true, zoom: 1.2 }) : icon(g.icon, g.emblem && [g.emblem])), { c: [16, 7, 20, 7], b: 4, w: 2.5, planes: 1, drop: 5 }), h('b', g.name)); }));
    const mid = slab('div.rm', { c: [24, 14, 30, 12], b: 6, w: 5, planes: 2 }, path, h('h3', 'UPGRADES'), o.up?.length ? h('div.ups' + (o.up.length > 12 ? '.many' : ''), o.up.map(u => upTile(ui, u))) : h('p', 'None this time.'));
    this.lv = h('b', String(o.bean?.from?.level ?? ui.state.me.level ?? 1)); this.xp = h('i.f'); this.gl = h('b', '0'); this.up = h('em');
    const right = slab('div.rr', { c: [14, 28, 12, 32], b: 6, w: 5, planes: 2, z: { y: 124, amp: 18, step: 34, end: 8 } }, h('div.gl', icon('glint'), this.gl, h('span', 'GLINTS', h('br'), 'EARNED')), h('div.bl', cut(h('span.hex', this.lv), { c: [18, 15, 19, 14], b: 5, w: 2.5, planes: 2, drop: 4 }), h('div', h('span', 'BEAN LEVEL'), h('span.bar', this.xp)), this.up), o.unlocked?.length > 0 && h('div.unl', icon('gift'), h('div', h('span', 'NEW IN YOUR LOCKER'), h('b', o.unlocked.map(u => u?.name || u).join(', ')))));
    const best = Math.max(...(o.party || []).map(p => p.damage || 0)), low = o.party?.length > 1 ? slab('div.rt', { c: [18, 10, 24, 10], b: 5, w: 4, planes: 1 }, h('div.tr.th', h('span'), h('span', 'PARTY'), h('span', 'WEAPON'), h('span', 'BROKEN'), h('span', 'DAMAGE'), h('span', 'LIFTED UP')),
      o.party.map(p => { const g = form(ui, p.weapon, p.form || 'base'); return h('div.tr' + (p.you ? '.you' : ''), h('span.pic', beanFace(p.color)), h('b', p.name || 'Bean', p.leader && icon('crown')), h('span.wp', icon(g.icon), g.name), h('span', num(p.kills)), h('span' + (p.damage === best ? '.best' : ''), short(p.damage)), h('span', num(p.lifts))); })) : road(at, o.bosses || 0, myColor(ui));
    const res = new Promise(r => this.done = r), end = v => () => { ui.sfx('ui_click'); this.run = null; ui.shut(this); this.#clear(); this.done?.(v); this.done = null; };
    const acts = h('div.ra', o.again !== false && btn('PLAY AGAIN', { icon: 'reroll', cls: 'mid', on: end('again') }), btn('BACK TO LOBBY', { kind: 'go', cls: 'big', cut: { c: [28, 12, 32, 12], b: 7, w: 5, drop: 14, planes: 3, shine: true }, on: end('lobby') }));
    [numbers, mid, right, low, acts].forEach((e, i) => e.style.setProperty('--i', i)); fill(this.el, h('div.dark'), h('div.bgr', { html: rays() }), win && confetti(), h('div.rbox', head, numbers, mid, right, low, acts)); this.esc = end('lobby'); ui.raise(this); this.#count(o); return res;
  }
  async #count(o) {
    const a = o.bean?.from || {}, b = o.bean?.to || a, run = this.run = {}, bar = (k, still) => { this.xp.style.transition = still ? 'none' : ''; this.xp.style.transform = `scaleX(${clamp(k || 0)})`; if (still) void this.xp.offsetWidth; }; bar(a.xp, true); await sleep(700); if (this.run !== run) return;
    const n = o.glints || 0, t0 = performance.now(), tick = () => { if (this.run !== run) return; const k = clamp((performance.now() - t0) / 900); this.gl.textContent = num(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); }; tick(); if (n) this.ui.sfx('glint');
    for (let l = a.level || 1; l <= (b.level || 1); l++) { bar(l === a.level ? a.xp : 0, true); bar(l < b.level ? 1 : b.xp); await sleep(950); if (this.run !== run) return; if (l < b.level) { this.lv.textContent = l + 1; this.up.textContent = 'LEVEL UP!'; this.ui.sfx('levelup'); } }
  }
  shut(now) { if (!now) return; this.run = null; this.#clear(); this.done?.('lobby'); this.done = null; }
  #clear() { this.ui.unmount(this.el); this.el.replaceChildren(); }
  hide() { this.ui.shut(this, true); }
  key(e) { if (e.code === 'Enter') { this.esc(); return true; } return false; }
}
/** how far up the road: four regions, the bean stands on the last one it reached */
function road(at, bosses, color) {
  let s = ''; for (let i = 3; i >= 0; i--) { const [, a, b, H] = ROAD[i], x = 150 + 300 * i, y = 186 - H, on = i <= at, l = on ? a : '#3f3a68', d = on ? b : '#332f58', r = rng(i + 5), w = 172 + r() * 24; s += `<polygon fill="${d}" points="${P([[x - w, 186], [x - 14, y], [x + w, 186]])}"/><polygon fill="${l}" points="${P([[x - w, 186], [x - 14, y], [x + 8, y + H * .45], [x - 26, 186]])}"/><polygon fill="${on ? '#ffffff' : '#565089'}" opacity=".55" points="${P([[x - 14, y], [x - 14 - w * .3, y + H * .36], [x - 20, y + H * .27], [x + 8, y + H * .45]])}"/><polygon fill="#1a1138" opacity=".22" points="${P([[x + w, 186], [x + 60, 186], [x + 34, y + H * .5]])}"/>`; }
  return slab('div.climb', { c: [18, 10, 24, 10], b: 5, w: 4, planes: 1 }, h('div', { html: `<svg class="hills" viewBox="0 0 1200 186" preserveAspectRatio="none">${s}</svg>` }), Object.assign(beanFace(color), { className: 'ico face who1', style: `color:${color || '#ffb02e'};left:${(150 + 300 * at - 14) / 12}%;bottom:${(.5 + ROAD[at][3] / 186 * 1.8).toFixed(2)}rem` }), h('div.nms', ROAD.map(([n], i) => h('span' + (i <= at ? '.on' : ''), i < bosses && icon('check'), n))));
}
const rays = () => { const r = rng(12); let s = ''; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + r() * .16, w = .05 + r() * .07; s += `<polygon points="${P([[430, 150], [430 + Math.cos(a - w) * 2200, 150 + Math.sin(a - w) * 2200], [430 + Math.cos(a + w) * 2200, 150 + Math.sin(a + w) * 2200]])}"/>`; } return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${s}</svg>`; };
const confetti = () => { const r = rng(77), c = ['#ffc83d', '#ff6b57', '#4df0c0', '#7fd0ff', '#b45cff', '#f6efe2']; return h('div.bgr', Array.from({ length: 28 }, (_, i) => h('i.conf', { style: { left: (r() * 100).toFixed(1) + '%', background: c[i % 6], 'animation-delay': (-r() * 3.6).toFixed(2) + 's', 'animation-duration': (3 + r() * 2.4).toFixed(2) + 's' } }))); };
