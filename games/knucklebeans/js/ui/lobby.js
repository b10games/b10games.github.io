// The bar at the top of all menus, and the lobby itself. The middle stays free: the beans stand there.
import { h, btn, slab, fill, num, replay, clamp, mmss, onTap } from './dom.js';
import { icon, beanFace } from './symbols.js';
import { cut, wordSvg } from './cut.js';
import { mark } from './logo.js';
import { myColor } from './data.js';
import { mapButton } from './maps.js';

const HUGE = { c: [40, 18, 46, 16], b: 9, w: 6, drop: 18, planes: 3, z: { y: 116, amp: 13, step: 27, end: -6 } };          // PLAY and its brothers: two tones with a jagged edge
const TABS = [['lobby', 'PLAY', 'play'], ['locker', 'LOCKER', 'hanger'], ['codex', 'WEAPONS', 'swords'], ['stats', 'STATS', 'chart']];

export class Top {
  constructor(ui) {
    this.ui = ui; this.tabs = {};
    const tabs = TABS.map(([id, name, ic], i) => this.tabs[id] = cut(h('button.tab', { type: 'button', onclick: () => ui.go(id), onpointerenter: () => ui.sfx('ui_hover') }, h('span.in', icon(ic), name)), { c: [i ? 5 : 18, i === 3 ? 22 : 5, i === 3 ? 14 : 4, i ? 4 : 12], s: 16, b: 4, w: 2, drop: 6, planes: 1 }));
    this.glints = h('b.num', '0'); this.lvNo = h('b.no', '1'); this.lvName = h('b.nm'); this.lvBar = h('i.f'); this.lvText = h('span.tx');
    this.el = h('header.top', h('button.brand', { type: 'button', title: 'Knucklebeans', onclick: () => ui.go('lobby'), html: mark() }), h('nav.tabs', tabs), h('div.gap'),
      slab('div.purse', { c: [18, 8, 14, 8], b: 4, planes: 1, drop: 5 }, h('span.in', icon('glint'), this.glints)),
      slab('div.rank', { c: [22, 14, 12, 18], b: 4, planes: 1, drop: 5 }, cut(h('span.hex', this.lvNo), { c: [15, 13, 16, 12], b: 4, w: 2, planes: 2 }), h('span.who', this.lvName, h('span.bar', this.lvBar), this.lvText)),
      btn('', { icon: 'gear', cls: 'sq', title: 'Settings', on: () => { ui.sfx('ui_open'); ui.settings.show(); } }));
    ui.el.append(this.el);
  }
  set() {
    const m = this.ui.state.me; for (const id in this.tabs) this.tabs[id].classList.toggle('sel', id === this.ui.screen);
    this.glints.textContent = num(m.glints); this.lvNo.textContent = m.level ?? 1; this.lvName.textContent = m.name || 'Bean'; this.lvBar.style.transform = `scaleX(${clamp(m.xp || 0)})`; this.lvText.textContent = m.xpText || 'Bean Level';
  }
}

export class Lobby {
  constructor(ui) {
    this.ui = ui; this.pool = new Map(); this.sig = '';
    this.head = h('div.ph'); this.list = h('div.slots'); this.foot = h('div.pf');
    this.side = slab('aside.partyp', { c: [30, 14, 34, 12], b: 6, w: 5, planes: 2, z: { y: 84, amp: 18, step: 34, end: -10 } }, this.head, this.list, this.foot);
    this.info = h('div.info'); this.acts = h('div.acts'); this.plateBox = h('div.plates'); this.counter = h('div.count');
    this.el = h('section.scr.lobby', this.plateBox, this.side, h('div.corner', this.info, this.acts), h('div.tips', btn('HOW TO PLAY', { cls: 'small', on: () => { ui.sfx('ui_open'); ui.help.show(); } })), this.counter);
    ui.el.append(this.el);
  }
  enter() { this.sig = ''; this.draw(); }
  draw() {
    if (this.ui.screen !== 'lobby') return; const { me, party, map, mapLoad } = this.ui.state, sig = JSON.stringify([me.name, me.level, me.canRename, party, myColor(this.ui), map, mapLoad]); if (sig === this.sig) return; this.sig = sig; const ui = this.ui;
    const list = party?.members?.length ? party.members : [{ color: myColor(ui), ...me, you: true, leader: true }], self = list.find(m => m.you) || list[0], lead = !party || !!self.leader, late = list.filter(m => !m.ready && !m.leader && !m.you);
    fill(this.head, h('h2', 'PARTY'), h('span.cnt', list.length + ' / 4'), party?.code && h('button.code', { type: 'button', title: 'Invite friends', onclick: () => ui.party.show() }, party.code));
    fill(this.list, [0, 1, 2, 3].map(i => list[i] ? this.#slot(list[i], lead, !!party) : this.#empty(i)));
    fill(this.foot, party ? btn('LEAVE PARTY', { icon: 'leave', cls: 'small', on: async () => { if (await ui.ask({ title: 'Leave the party?', yes: 'LEAVE', no: 'STAY' })) { ui.sfx('ui_leave'); ui.act('leaveParty'); } } }) : btn('JOIN WITH A CODE', { icon: 'next', cls: 'small', on: () => ui.party.show('join') }));
    const wait = lead && late.length, main = b => h('div.main', mapButton(ui, map, mapLoad, lead), b);
    if (party?.running) {
      fill(this.info, slab('div.note', { c: [16, 8, 20, 8], b: 4, planes: 1 }, icon('swords'), h('div', h('b', 'YOUR PARTY IS PLAYING'), h('span', (party.mode === 'quick' ? 'Quick Game' : 'Normal run') + (party.time != null ? ' · ' + mmss(party.time) + ' left' : '')))));
      fill(this.acts, party.watch && btn('WATCH', { icon: 'eye', cls: 'mid', on: () => ui.act('watch') }), party.join && btn('JOIN RUN', { kind: 'go', cls: 'huge', cut: { ...HUGE, shine: true }, more: h('span.sub', icon('party'), 'WITH YOUR PARTY'), on: () => { ui.sfx('ui_go'); ui.act('joinRun'); } }));
    } else if (lead) {
      fill(this.info, wait ? slab('div.note.wait', { c: [16, 8, 20, 8], b: 4, planes: 1 }, icon('clock'), h('div', h('b', 'NOT READY YET'), h('span', late.map(m => m.name).join(', ')))) : null);
      const go = mode => () => { if (wait) { ui.sfx('ui_error'); replay(this.info, 'shake'); return; } ui.sfx('ui_go'); ui.act('play', mode); };
      fill(this.acts, btn('QUICK GAME', { cls: 'mid', cut: { c: [22, 10, 26, 9], b: 6, w: 4, drop: 12 }, more: h('span.sub', icon('clock'), '10 MIN'), on: go('quick') }), main(btn('PLAY', { kind: wait ? 'light' : 'go', cls: 'huge', cut: { ...HUGE, shine: !wait }, more: h('span.sub', icon('clock'), '20 MIN'), on: go('normal') })));
    } else {
      fill(this.info, slab('div.note', { c: [16, 8, 20, 8], b: 4, planes: 1 }, icon('crown'), h('div', h('b', self.ready ? 'WAITING FOR THE LEADER' : 'ARE YOU READY?'), h('span', (list.find(m => m.leader)?.name || 'The leader') + ' starts the run'))));
      fill(this.acts, main(btn(self.ready ? 'READY!' : 'READY', { icon: self.ready ? 'check' : null, kind: self.ready ? 'ok' : 'go', cls: 'huge', cut: { ...HUGE, shine: !self.ready }, more: h('span.sub', self.ready ? 'PRESS TO CANCEL' : 'TELL THE LEADER'), on: () => { ui.sfx(self.ready ? 'ui_unready' : 'ui_ready'); ui.act('ready', !self.ready); } })));
    }
  }
  #slot(m, lead, inParty) {
    const ui = this.ui, busy = m.state === 'run';
    return cut(h('div.slot' + (m.you ? '.you' : ''), h('span.pic', beanFace(m.color)), h('span.nm', h('b', m.name || 'Bean', m.leader && inParty && icon('crown')), h('span', inParty && h('i.st' + (busy ? '.run' : m.ready || m.leader ? '.ok' : ''), busy ? 'PLAYING' : m.leader ? 'LEADER' : m.ready ? 'READY' : 'NOT READY'), 'Level ' + (m.level ?? 1), !m.you && m.ping != null && h('em', m.ping + ' ms'))),
      m.you && m.canRename !== false && this.ui.state.me.canRename && h('button.mini', { type: 'button', title: 'Change your name', onclick: () => ui.party.rename() }, icon('pen')),
      lead && !m.you && inParty && h('button.mini.kick', { type: 'button', title: 'Remove from the party', onclick: async () => { if (await ui.ask({ title: `Remove ${m.name}?`, text: 'They go back to their own lobby.', yes: 'REMOVE', no: 'KEEP', danger: true })) ui.act('kick', m.id); } }, icon('kick'))),
    { c: [12, 6, 18, 6], b: 3, w: 2.5, planes: 1, seed: 'slot' + m.name });
  }
  #empty(i) { const ui = this.ui; return cut(h('button.slot.empty', { type: 'button', onclick: () => { ui.sfx('ui_open'); ui.party.show(); }, onpointerenter: () => ui.sfx('ui_hover') }, h('span.pic', icon('plus')), h('span.nm', h('b', 'INVITE'), h('span', 'Free place'))), { c: [12, 6, 18, 6], b: 3, w: 2.5, planes: 0, seed: 'free' + i }); }
  plates(list = []) {
    const seen = new Set();
    for (const p of list) {
      seen.add(p.id); let e = this.pool.get(p.id), s = [p.name, p.level, p.ready, p.leader, p.you, p.hint].join('|');
      if (!e) { e = { el: h('div.plate') }; this.pool.set(p.id, e); this.plateBox.append(e.el); }
      if (e.s !== s) { e.s = s; e.el.replaceChildren(cut(h('div.pl' + (p.you ? '.you' : '') + (p.ready ? '.ok' : ''), p.leader && icon('crown'), h('b', p.name || 'Bean'), h('span.lv', String(p.level ?? 1)), p.ready && !p.leader && icon('check')), { c: [10, 5, 12, 5], b: 3, w: 2, planes: 1, drop: 4 }), ...(p.hint ? [h('span.hint', p.hint)] : [])); }
      const x = Math.round(p.x) || 0, y = Math.round(p.y) || 0; if (x !== e.x || y !== e.y) { e.x = x; e.y = y; e.el.style.transform = `translate(${x}px,${y}px)`; }
    }
    for (const [id, e] of this.pool) if (!seen.has(id)) { e.el.remove(); this.pool.delete(id); }
  }
  /** the part of the screen that nothing covers (pixels): the beans should stand in its middle */
  room() { const k = parseFloat(document.documentElement.style.fontSize) || 100, x = 5 * k, y = 1.4 * k; return { x, y, w: innerWidth - x - .3 * k, h: innerHeight - y - 2.4 * k }; }
  count(n) { this.counter.innerHTML = n == null ? '' : wordSvg(n > 0 ? String(n) : 'GO!', { color: '#ffc83d', color2: '#ff8a3c', depth: 18, wild: 1.6 }); if (n != null) { replay(this.counter, 'pop'); this.ui.sfx(n > 0 ? 'ui_count' : 'ui_go'); } }
}
