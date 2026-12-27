// What you see while you fight. set() is called every frame: a part of the page is only touched when its value has changed.
import { h, slab, key, fill, clamp, num, mmss, replay, rich, ROMAN } from './dom.js';
import { cut, recut, wordSvg, svgEl, P, rng } from './cut.js';
import { icon, beanFace } from './symbols.js';
import { form, upgrade, land, lines } from './data.js';

const X = (e, k) => { e.style.transform = `scaleX(${clamp(k || 0).toFixed(3)})`; };
/** big words, broken into lines when they are long */
export const title = (t, o) => lines(t).map((l, i) => wordSvg(l, { ...o, id: 'l' + i })).join('');

export class Hud {
  constructor(ui) {
    this.ui = ui; this.v = {}; this.arrowPool = new Map(); this.tagPool = new Map(); const q = {}; this.q = q;
    q.lv = h('b.no', '1'); q.hpF = h('i.f'); q.hpG = h('i.g'); q.hpS = h('i.s'); q.hpT = h('span.tx'); q.pips = h('div.pips'); q.buffs = h('div.buffs'); q.xp = h('i.f');
    q.time = h('b.t', '20:00'); q.region = h('span.rg'); q.kills = h('b', '0'); q.ping = h('span.ping'); q.combo = h('b.n'); q.comboF = h('i.f'); q.wname = h('div.wn'); q.slots = {}; q.ups = h('div.ups'); q.mates = h('div.mates');
    const bar = cut(h('div.hp', h('span.track', q.hpG, q.hpF, q.hpS), q.hpT), { c: [7, 14, 10, 22], b: 5, w: 2.5, s: 10, planes: 0, drop: 4 });
    this.me = h('div.me', cut(h('div.lvl', q.lv), { c: [30, 26, 30, 26], b: 6, w: 3, planes: 3, drop: 6 }), h('div.col', q.buffs, bar, q.pips));
    const slot = (id, k) => { const e = q.slots[id] = { ic: h('span.pic'), cov: h('span.cov', h('i')), sec: h('b.sec'), lock: h('span.lock', icon('lock'), h('em', id === 'q' ? 'LV 10' : 'LV 20')) }; e.el = cut(h(`div.sk.${id}`, h('span.box', e.ic, e.cov, h('i.fl')), e.sec, (id === 'q' || id === 'r') && e.lock, key(k)), { c: [14, 6, 18, 6], b: 4, w: 2.5, planes: 1, drop: 5 }); return e.el; };
    this.wep = h('div.wep', q.wname, h('div.row', slot('lmb', 'LMB'), slot('rmb', 'RMB'), slot('q', 'Q'), slot('r', 'R')));
    this.clock = h('div.clock', slab('div.tm', { c: [16, 14, 26, 28], b: 5, w: 3, planes: 1, drop: 5 }, q.time, q.region), slab('div.kl', { c: [6, 14, 16, 4], b: 4, w: 2, planes: 0, drop: 4 }, icon('kills'), q.kills));
    q.bn = h('div.w'); q.bt = h('span'); q.bf = h('i.f'); q.bg = h('i.g'); q.bs = h('i.s'); q.bm = h('span.marks'); q.bp = h('div.parts');
    this.bossEl = h('div.boss', h('div.nm', q.bn, q.bt), cut(h('div.bbar', h('span.track', q.bg, q.bf, q.bs, q.bm)), { c: [20, 14, 24, 16], b: 5, w: 3, planes: 0, drop: 5 }), q.bp);
    this.comboEl = h('div.combo', q.combo, h('span.w', 'COMBO'), h('span.bar', q.comboF)); this.promptEl = h('div.prompt'); this.downEl = h('div.down');
    this.big1 = h('div.big'); this.reg = h('div.regcard'); this.edge = h('div.edge', { html: shards() }); this.hits = h('div.hits'); this.arrowBox = h('div.arrows'); this.tagBox = h('div.htags');
    this.el = h('section.scr.hud', this.edge, this.tagBox, this.arrowBox, this.hits, h('div.xp', q.xp), this.me, this.wep, this.clock, this.bossEl, h('div.hright', q.ups, q.ping), q.mates, this.comboEl, this.promptEl, this.downEl, this.reg, this.big1); ui.el.append(this.el); this.reset();
  }
  reset() {
    clearTimeout(this.bt); this.v = {}; this.queue = []; this.sig = {}; this.downW = null; for (const e of [this.big1, this.reg, this.hits, this.downEl, this.promptEl]) { e.classList.remove('go', 'on'); e.replaceChildren(); } this.bossEl.classList.remove('on', 'open'); this.comboEl.classList.remove('on'); this.el.classList.remove('low', 'isdown'); this.clock.classList.remove('hot'); this.arrows(); this.tags();
    this.set({ hp: 100, hpMax: 100, shield: 0, xp: 0, level: 1, time: 0, kills: 0, combo: 0, dodge: 2, dodgeMax: 2, weapon: null, form: 'base', rmb: 0, q: 0, r: 0, up: [], buffs: [], mates: [], boss: null, prompt: null, down: null, region: '' });
  }
  enter() { }
  set(o = {}) {
    const v = this.v, c = {}; let any = false; for (const k in o) if (o[k] !== v[k] || (typeof o[k] === 'object' && o[k])) { v[k] = o[k]; c[k] = any = true; } if (!any) return; const q = this.q, W = this;
    if (c.hp || c.hpMax || c.shield) { const m = v.hpMax || 1, k = clamp(v.hp / m), s = v.shield || 0, old = this.sig.hp; X(q.hpF, k); X(q.hpG, k); q.hpS.style.transform = `scaleX(${clamp(s / m).toFixed(3)})`; q.hpT.textContent = Math.ceil(v.hp) + (s > 0 ? ' +' + Math.ceil(s) : ''); const low = v.hp > 0 && k <= .3; if (low !== this.sig.low) { this.sig.low = low; this.el.classList.toggle('low', low); } if (old != null && v.hp < old - .5) replay(this.me, 'hit'); else if (old != null && v.hp > old + 1) replay(this.me, 'heal'); this.sig.hp = v.hp; }
    if (c.xp) X(q.xp, v.xp); if (c.level) { q.lv.textContent = v.level; if (this.sig.lv && v.level > this.sig.lv) replay(this.me, 'lvup'); this.sig.lv = v.level; }
    if (c.time) { const t = Math.floor(v.time || 0), over = v.time < 0; if (t !== this.sig.t) { this.sig.t = t; q.time.textContent = (over ? '+' : '') + mmss(Math.abs(v.time)); const hot = v.time < 60; if (hot !== this.sig.hot) { this.sig.hot = hot; this.clock.classList.toggle('hot', hot); } } }
    if (c.region) q.region.textContent = v.region || ''; if (c.kills) q.kills.textContent = num(v.kills); if (c.ping) { const p = v.ping; q.ping.textContent = p == null ? '' : Math.round(p) + ' ms'; q.ping.classList.toggle('bad', p > 180); }
    if (c.dodge || c.dodgeMax) this.#pips(); if (c.combo) { const n = v.combo | 0; if (n >= 3) { q.combo.textContent = n; replay(this.comboEl, 'pop'); this.comboEl.dataset.k = n >= 100 ? 3 : n >= 50 ? 2 : n >= 20 ? 1 : 0; } this.comboEl.classList.toggle('on', n >= 3); } if (c.comboLeft) X(q.comboF, v.comboLeft);
    if (c.weapon || c.form) this.#weapon(); if (c.rmb || c.rmbMax) this.#cool('rmb', v.rmb, v.rmbMax); if (c.q || c.qMax) this.#cool('q', v.q, v.qMax); if (c.r) this.#charge(v.r);
    if (c.up) this.#ups(v.up || []); if (c.buffs) this.#buffs(v.buffs || []); if (c.mates) this.#mates(v.mates || []); if (c.boss) this.#boss(v.boss); if (c.prompt) this.#prompt(v.prompt); if (c.down) this.#down(v.down);
  }
  #pips() { const v = this.v, m = v.dodgeMax || 2, p = this.q.pips; while (p.children.length > m) p.lastChild.remove(); while (p.children.length < m) p.append(h('span.pip', h('i'))); [...p.children].forEach((e, i) => { const k = clamp((v.dodge || 0) - i), s = k >= 1 ? 1 : Math.round(k * 20) / 20; if (e._k !== s) { if (s === 1 && e._k != null) replay(e, 'full'); e._k = s; X(e.firstChild, s); e.classList.toggle('ok', s === 1); } }); }
  #weapon() {
    const v = this.v, f = form(this.ui, v.weapon, v.form || 'base'), q = this.q, n = !v.weapon ? 0 : f.f === 'base' ? 0 : f.f.length; if (this.sig.w === f.icon + f.name) return; this.sig.w = f.icon + f.name; this.wep.style.setProperty('--w1', f.c1); this.wep.style.setProperty('--w2', f.c2); q.wname.textContent = f.name;
    fill(q.slots.lmb.ic, icon(f.icon)); fill(q.slots.rmb.ic, icon(f.icon + '_rmb', ['power'])); fill(q.slots.q.ic, icon(f.icon + '_q', [f.emblem])); fill(q.slots.r.ic, icon(f.icon + '_r', ['star'])); q.slots.q.el.classList.toggle('locked', n < 1); q.slots.r.el.classList.toggle('locked', n < 2); replay(this.wep, 'new');
  }
  #cool(id, left = 0, max = 0) { const s = this.q.slots[id], k = max > 0 ? clamp(left / max) : left > 0 ? 1 : 0, kk = Math.round(k * 60) / 60, t = left > 0 ? left >= 1 ? String(Math.ceil(left)) : left.toFixed(1) : ''; if (s.k !== kk) { if (s.k > 0 && kk === 0) replay(s.el, 'now'); s.k = kk; s.cov.style.transform = `translateY(${((1 - kk) * 112).toFixed(1)}%)`; s.el.classList.toggle('wait', kk > 0); } if (s.t !== t) s.sec.textContent = s.t = t; }
  #charge(k = 0) { const s = this.q.slots.r, kk = Math.round(clamp(k) * 100) / 100; if (s.k === kk) return; const full = kk >= 1; if (full && s.k < 1) replay(s.el, 'now'); s.k = kk; s.cov.style.transform = `translateY(${-kk * 112}%)`; s.el.classList.toggle('wait', !full); s.el.classList.toggle('full', full); s.sec.textContent = full || !kk ? '' : Math.round(kk * 100) + '%'; }
  #ups(l) { const s = l.map(u => u.id + u.step).join(); if (s === this.sig.up) return; const old = this.sig.ups || {}; this.sig.up = s; this.sig.ups = {}; fill(this.q.ups, l.map(u => { const x = upgrade(this.ui, u), e = cut(h('span.up', { style: { '--rc': x.col } }, icon(x.icon, x.tags), h('em', Array.from({ length: x.step }, () => h('i')))), { c: [9, 4, 11, 4], b: 3, w: 1.5, planes: 0 }); this.sig.ups[u.id] = u.step; if (old[u.id] !== u.step) e.classList.add('fresh'); return e; })); }
  #buffs(l) { const s = l.map(b => b.id + (b.n || '')).join(); if (s !== this.sig.bu) { this.sig.bu = s; this.buffEls = l.map(b => { const f = h('i.f'); return Object.assign(h('span.bf', icon(b.icon || b.id), b.n > 1 && h('em', '×' + b.n), h('span.bar', f)), { f }); }); fill(this.q.buffs, this.buffEls); } l.forEach((b, i) => { const k = Math.round((b.left ?? 1) * 40) / 40, e = this.buffEls[i]; if (e && e.k !== k) { e.k = k; X(e.f, k); } }); }
  #mates(l) {
    const s = l.map(m => m.id + m.name).join(); if (s !== this.sig.ma) { this.sig.ma = s; this.mateEls = l.map(m => { const f = h('i.f'), up = h('i.f.lift'), e = cut(h('div.mate', { style: { '--mc': m.color || '#ffb02e' } }, h('span.pic', beanFace(m.color)), h('span.c', h('b', m.name || 'Bean'), h('span.bar', f, up)), h('em')), { c: [10, 5, 14, 5], b: 3, w: 2, planes: 1, drop: 3 }); return Object.assign(e, { f, up }); }); fill(this.q.mates, this.mateEls); }
    l.forEach((m, i) => { const e = this.mateEls[i], k = Math.round(clamp(m.hp ?? 1) * 100) / 100, u = Math.round((m.lift || 0) * 40) / 40; if (e.k !== k) { e.k = k; X(e.f, k); e.classList.toggle('weak', k < .3); } if (e.d !== !!m.dead) { e.d = !!m.dead; e.classList.toggle('dead', e.d); e.lastChild.textContent = e.d ? 'DOWN' : ''; } if (e.u !== u) { e.u = u; X(e.up, u); } });
  }
  #boss(b) {
    const q = this.q; if (!b) { if (this.sig.bo) { this.sig.bo = null; this.bossEl.classList.remove('on'); } return; }
    if (this.sig.bo !== b.name) { this.sig.bo = b.name; this.sig.bh = this.sig.bpt = null; q.bn.innerHTML = wordSvg(b.name || '', { color: '#fff1dc', color2: '#ff9a52', ink: '#2a1030', depth: 12, bevel: 5, wild: 1.1 }); q.bt.textContent = b.title || ''; q.bt.style.display = b.title ? '' : 'none'; fill(q.bm, (b.phases || []).map(p => h('i', { style: { left: p * 100 + '%' } }))); this.bossEl.classList.add('on'); replay(this.bossEl, 'in'); }
    const k = Math.round(clamp(b.hp ?? 1) * 400) / 400, s = Math.round((b.shield || 0) * 100) / 100, p = (b.parts || []).map(x => x.id + (x.hp > 0 ? Math.ceil(x.hp * 8) : 0)).join(); if (this.sig.bh !== k) { this.sig.bh = k; X(q.bf, k); X(q.bg, k); [...q.bm.children].forEach((e, i) => e.classList.toggle('past', k <= b.phases[i])); } if (this.sig.bs !== s) { this.sig.bs = s; X(q.bs, s); } if (this.sig.bopen !== !!b.open) { this.sig.bopen = !!b.open; this.bossEl.classList.toggle('open', !!b.open); }
    if (this.sig.bpt !== p) { this.sig.bpt = p; fill(q.bp, (b.parts || []).filter(x => x.hp != null).map(x => h('span.part' + (x.hp > 0 ? '' : '.gone'), h('b', x.name || x.id), h('span.bar', h('i.f', { style: { transform: `scaleX(${clamp(x.hp)})` } }))))); }
  }
  #prompt(p) { const s = p ? (p.key || 'E') + p.text : ''; if (s !== this.sig.pr) { this.sig.pr = s; this.promptEl.classList.toggle('on', !!p); if (p) { this.pf = h('i.f'); fill(this.promptEl, slab('div.in2', { c: [12, 6, 16, 6], b: 4, w: 2, planes: 0, drop: 4 }, h('span.bar', this.pf), key(p.key || 'E'), h('b', p.text || ''))); } } if (p && this.pf) X(this.pf, p.k); }
  #down(d) { const s = d ? (d.by || '') + Math.ceil(d.left ?? 0) : ''; if (s === this.sig.dn) return; if (!!d !== !!this.sig.dn) this.el.classList.toggle('isdown', !!d); this.sig.dn = s; if (!d) { this.downEl.replaceChildren(); this.downW = null; return; } if (!this.downW) { this.downW = h('div.w', { html: wordSvg("YOU'RE DOWN", { color: '#ff8fa8', color2: '#c4305a', wild: 1.4 }) }); this.downT = h('p'); fill(this.downEl, this.downW, this.downT); } fill(this.downT, d.by ? [h('b', d.by), ' is lifting you up'] : d.left != null ? ['A friend can lift you up · ', h('b', Math.ceil(d.left) + ' s')] : 'A friend can lift you up'); }

  arrows(list = []) {
    const W = innerWidth, H = innerHeight, k = parseFloat(document.documentElement.style.fontSize) || 100, mx = 1.2 * k, my = 1.5 * k, rx = W / 2 - 3.7 * k, ry = H / 2 - 2.1 * k, seen = new Set();          // at the edge they move on an ellipse, clear of everything else
    for (const a of list) {
      let x = a.x, y = a.y; if (a.behind) { x = W - x; y = H + Math.abs(y); } const cx = W / 2, cy = H / 2, dx = x - cx, dy = y - cy, out = a.behind || x < mx || x > W - mx || y < my || y > H - my; if (!out && a.kind !== 'friend') continue; seen.add(a.id);
      let e = this.arrowPool.get(a.id); if (!e) { e = { el: h(`div.arrow.${a.kind || 'gate'}`, h('span.tip'), icon(a.kind || 'gate'), h('b')) }; cut(e.el, { c: [14, 12, 16, 12], b: 4, w: 2, planes: 1, drop: 3 }); e.tip = e.el.querySelector('.tip'); e.tx = e.el.querySelector('b'); this.arrowPool.set(a.id, e); this.arrowBox.append(e.el); }
      if (out) { const s = 1 / Math.max(.001, Math.hypot(dx / rx, dy / ry)); x = cx + dx * s; y = cy + dy * s; } const t = `translate(${Math.round(x)}px,${Math.round(y)}px)`, r = out ? Math.round(Math.atan2(dy, dx) * 57.3) : 90, m = a.dist != null ? Math.round(a.dist) + ' m' : '';
      if (e.t !== t) e.el.style.transform = e.t = t; if (e.r !== r) { e.r = r; e.tip.style.transform = `rotate(${r}deg)`; } if (e.m !== m) e.tx.textContent = e.m = m;
    }
    for (const [id, e] of this.arrowPool) if (!seen.has(id)) { e.el.remove(); this.arrowPool.delete(id); }
  }
  tags(list = []) {
    const seen = new Set(); for (const a of list) { seen.add(a.id); let e = this.tagPool.get(a.id); if (!e) { const f = h('i.f'); e = { f, el: h('div.tag', h('b', { style: { color: a.color } }, a.name || ''), h('span.bar', f)) }; this.tagPool.set(a.id, e); this.tagBox.append(e.el); } const t = `translate(${Math.round(a.x)}px,${Math.round(a.y)}px)`, k = Math.round(clamp(a.hp ?? 1) * 50) / 50; if (e.t !== t) e.el.style.transform = e.t = t; if (e.k !== k) { e.k = k; X(e.f, k); } if (e.d !== !!a.dead) { e.d = !!a.dead; e.el.classList.toggle('dead', e.d); } }
    for (const [id, e] of this.tagPool) if (!seen.has(id)) { e.el.remove(); this.tagPool.delete(id); }
  }
  region(name, sub) { const [a, b] = land(name); fill(this.reg, h('div.r1', cut(h('span', sub || 'NEW REGION'), { c: [10, 5, 14, 5], b: 3, w: 2, planes: 0 })), h('div.r2.fitw', { html: title(name || '', { color: a, color2: b, depth: 16, wild: 1.2 }) }), h('div.r3')); replay(this.reg, 'go'); }
  big(text, o = {}) { this.reg.classList.remove('go'); this.queue.push([text, o]); if (this.queue.length === 1 || this.queue.length > 3) this.#nextBig(); }
  #nextBig() { clearTimeout(this.bt); const j = this.queue[0]; if (!j) return; const [text, o] = j, t = (o.time || 2.2) * (this.queue.length > 1 ? .55 : 1); fill(this.big1, h('div.w.fitw', { html: title(text || '', { color: o.color || '#ffc83d', color2: o.color2 || (o.color ? null : '#ff8a3c'), wild: 1.6, depth: 17, slant: .16 }) }), o.sub && cut(h('div.sub', o.sub), { c: [12, 6, 16, 6], b: 3, w: 2, planes: 0 })); this.big1.style.setProperty('--t', t + 's'); replay(this.big1, 'go'); this.bt = setTimeout(() => { this.queue.shift(); this.big1.classList.remove('go'); this.#nextBig(); }, t * 1000); }
  hurt(k = .5, angle) { this.edge.style.setProperty('--k', clamp(.35 + k)); replay(this.edge, 'hit'); if (angle == null) return; const e = h('i', { style: { '--a': (angle * 57.3).toFixed(0) + 'deg', '--s': (.7 + clamp(k) * .8).toFixed(2) } }, h('u')); this.hits.append(e); setTimeout(() => e.remove(), 700); while (this.hits.children.length > 5) this.hits.firstChild.remove(); }
}
/** jagged pieces of glass around the edge of the screen: low health and hits */
function shards() {
  const r = rng(4), one = (W, H, flip) => { let s = ''; for (let i = 0, x = -2; x < W; i++) { const w = 5 + r() * 9, d = (3 + r() * 7) * (1 + 1.1 * Math.pow(Math.abs((x + w / 2) / W - .5) * 2, 2)); const m = x + w * (.3 + r() * .4), pts = [[x, 0], [x + w, 0], [m, d]], q = [[m, 0], [x + w, 0], [m, d]]; s += `<polygon class="e1" points="${P(pts.map(flip))}"/><polygon class="e2" points="${P(q.map(flip))}"/>`; x += w * (.62 + r() * .4); } return s; };
  return `<svg viewBox="0 0 160 90" preserveAspectRatio="none">${one(160, 90, p => p)}${one(160, 90, p => [p[0], 90 - p[1]])}${one(90, 160, p => [p[1] * 1.1, p[0]])}${one(90, 160, p => [160 - p[1] * 1.1, p[0]])}</svg>`;
}

/** hold Tab: what your bean has become */
export class Build {
  constructor(ui) { this.ui = ui; this.el = h('div.buildv'); ui.el.append(this.el); }
  view(d = {}) {
    const f = form(this.ui, d.weapon, d.form || 'base'), up = (d.up || []).map(u => upgrade(this.ui, u)), v = f.model && this.ui.mount(h('div.view3d'), { ...f.model, spin: true });
    return [slab('div.bw', { c: [28, 12, 34, 12], b: 6, w: 5, planes: 2, z: { y: 262, amp: 20, step: 38, end: 14 } }, h('div.art', { style: { '--w1': f.c1, '--w2': f.c2 } }, v || h('span.pic', icon('fists'))), h('h2', f.name), f.path && h('span.path', icon(f.emblem), f.path), h('p', f.text), h('div.lns', f.lines.map(l => h('div.ln', key(l[0]), h('span', l[1])))), d.stats?.length && h('div.fsts', d.stats.map(s => h('span', s[0], h('b', s[1]))))),
      slab('div.bu' + (up.length > 16 ? '.wide' : ''), { c: [12, 34, 14, 30], b: 6, w: 5, planes: 1 }, h('h3', 'UPGRADES ', h('em', up.length)), h('div.ul' + (up.length > 16 ? '.lots' : up.length > 8 ? '.many' : ''), up.length ? up.map(u => h('div.ur', { style: { '--rc': u.col } }, cut(h('span.up', icon(u.icon, u.tags)), { c: [9, 4, 11, 4], b: 3, w: 1.5, planes: 0 }), h('div', h('b', u.name, ' ', h('em', ROMAN[u.step] || '')), h('p', rich(u.text))))) : h('p.none', 'Nothing yet. Every level brings one.')))];
  }
  show(d) { fill(this.el, this.view(d)); this.el.classList.add('on'); }
  hide() { if (!this.el.classList.contains('on')) return; this.el.classList.remove('on'); this.ui.unmount(this.el); this.el.replaceChildren(); }
}
