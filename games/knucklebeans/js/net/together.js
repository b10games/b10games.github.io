// Everything about playing together that is not the fight itself: the party in the lobby, ready, starting together, coming late, friends and invitations.
import { Party, cleanCode } from './party.js';
import { Sync } from '../game/sync.js';

const GAME = 'knucklebeans';
export class Together {
  constructor(app) {
    this.app = app; this.party = new Party(() => app.profile()); this.sync = null; this.friends = { state: 'load', list: [] }; this.asked = new Map(); this.seen = new Set(); this.t = 0; const P = this.party, ui = app.ui;
    P.on('roster', () => { this.show(); this.#map(); }); P.on('msg', (m, from) => this.#got(m, from)); P.on('joined', m => { app.audio.sfx('ui_join'); ui.toast(m.name + ' joined the party', { icon: 'party', color: m.color }); });
    P.on('left', m => { app.audio.sfx('ui_leave'); ui.toast(m.name + ' left the party', { icon: 'leave' }); if (P.leader) this.sync?.gone(m.id, m.key); }); P.on('ended', why => { this.sync = null; app.audio.sfx('ui_leave'); ui.note(null); ui.toast(why, { icon: 'party', time: 5 }); if (app.run) app.leave(); });
  }
  get on() { return !!this.party.code; }
  get leader() { return !this.on || this.party.leader; }
  /** the map that the leader has chosen; null for the leader and for a bean alone */
  get map() { return this.leader ? null : this.party.info?.map || null; }
  /** the leader has chosen another map: it is loaded here too, and the lobby moves there */
  #map() { const id = this.map; if (id === this.mapWas) return; this.mapWas = id; const A = this.app; if (A.ready && !A.run && !A.busy) A.follow(); }
  /** the beans that stand in the lobby */
  members() { return this.on ? this.party.list().sort((a, b) => (b.id === this.party.leaderId) - (a.id === this.party.leaderId)).map(m => ({ id: m.id, name: m.name, level: m.level, look: m.look, color: m.color, ready: m.ready, leader: m.id === this.party.leaderId, you: m.id === this.party.id, em: m.em, busy: m.busy })) : null; }
  /** tells the interface */
  show() {
    const P = this.party, A = this.app, f = P.info || {}, running = !!f.run && !A.run; if (!P.code) { A.ui.set({ party: null }); return; } this.shown = performance.now();
    A.ui.set({ party: { code: P.code, members: this.members().map(m => ({ ...m, look: undefined, ping: m.you ? undefined : P.members.get(m.id).ping, state: m.busy ? 'run' : 'lobby' })), running, mode: f.mode || 'normal', map: f.map, time: running && f.total ? Math.max(0, Math.round(f.total - f.t - (P.now() - f.at))) : undefined, join: running, watch: false } });
  }
  // ---------- buttons ----------
  #create() { return this.party.create().then(c => { this.info(); return c; }); }
  open() { if (this.on || this.making) return; this.making = true; this.#create().catch(e => { this.app.ui.toast(e.message, { icon: 'ping', time: 5 }); this.app.audio.sfx('ui_error'); }).then(() => { this.making = false; }); }
  async join(code) { try { await this.party.join(code); this.app.audio.sfx('ui_join'); return true; } catch (e) { return e.message; } }
  leave() { this.party.leave(); }
  kick(id) { this.party.kick(id); }
  ready(on) { this.party.ready = !!on; this.party.update(); }
  /** the leader begins */
  async play(mode) {
    const P = this.party, A = this.app; if (!P.leader || A.run || A.busy || this.waitMap) return; const late = P.list().filter(m => m.id !== P.id && (!m.ready || m.busy)); if (late.length) { A.ui.toast(late.map(m => m.name).join(', ') + (late.length > 1 ? ' are' : ' is') + ' not ready', { icon: 'clock' }); return; }
    const map = A.mapId, slow = () => [...(A.has(map) ? [] : ['you']), ...P.list().filter(m => m.id !== P.id && m.has !== map).map(m => m.name)];
    if (slow().length) {                              // somebody still loads the map: it begins as soon as everybody has it
      this.waitMap = true; A.need(map).then(() => P.update(), () => {}); const until = performance.now() + 45000; for (let was = ''; this.waitMap && P.leader && P.code && performance.now() < until;) { const s = slow().join(', '); if (!s) break; if (s !== was) { was = s; A.ui.note({ title: 'Getting the map ready', text: 'Still loading: ' + s, busy: true, button: 'CANCEL' }); } await new Promise(r => setTimeout(r, 200)); }
      const go = this.waitMap && P.leader && P.code && A.mapId === map; this.waitMap = false; A.ui.note(null); if (!go || A.run || A.busy) return;
    }
    const m = { t: 'start', mode, map, seed: Math.random() * 1e6 | 0, at: P.now() + 3.4, players: P.list().map(p => ({ id: p.id, name: p.name, color: p.color, look: p.look })) }; P.sendAll(m); this.#start(m);
  }
  /** the leader lets the wheel choose: everybody in the lobby sees the same film */
  spin(o) { if (this.on && this.party.leader) this.party.sendAll({ t: 'wheel', ...o }); }
  #start(m) {
    const P = this.party, A = this.app; if (A.run || A.busy) return; const S = this.sync = new Sync(P, P.leader); if (P.leader) { for (const p of m.players) if (p.id !== P.id) S.ids.add(p.id); S.onChange = () => this.info(); this.mode = m.mode; }
    P.ready = false; P.busy = true; P.update(); A.start({ mode: m.mode, map: m.map, seed: m.seed, wait: () => m.at - P.now(), players: m.players.map(p => ({ ...p, look: A.wear(p.look), raw: p.look, you: p.id === P.id })), net: S, host: P.leader }); if (P.leader) this.info();
  }
  /** what the members see: the chosen map, and the run that is going */
  info() { const P = this.party, R = this.app.run; if (!P.leader) return; this.t = 12; P.setInfo({ map: this.sync && R ? R.map.id : this.app.mapId, ...(this.sync && !(R && R.over) && { run: 1, mode: this.mode, t: Math.round(R?.time || 0), at: Math.round(P.now()), total: this.mode === 'quick' ? 600 : 1200 }) }); }
  // ---------- into a run that is going ----------
  async joinRun() { const A = this.app, id = A.mapId; if (A.run || A.busy || this.waiting) return; this.waiting = true; A.ui.note({ title: 'Joining your party', text: 'You get in at the next calm moment. Boss fights end first.', busy: true, button: 'CANCEL' }); try { await A.need(id); } catch (e) { this.waiting = false; A.ui.note(null); A.ui.toast('This map could not be loaded.', { icon: 'ping' }); return; } if (this.waiting && this.on) this.party.toLeader({ t: 'in?' }); }
  note() { this.waitMap = false; if (this.waiting) { this.waiting = false; this.party.toLeader({ t: 'in-off' }); } this.app.ui.note(null); }
  // ---------- messages ----------
  #got(m, from) {
    const A = this.app, P = this.party; switch (m.t) {
      case 'start': if (!P.leader) this.#start(m); return;
      case 'wheel': if (!P.leader && from === P.leaderId) A.film({ map: String(m.map), seed: m.seed | 0 }); return;
      case 'in?': if (P.leader) { if (this.sync && A.run && !A.run.over) this.sync.wish.add(from); else P.sendTo(from, { t: 'in-no' }); } return;
      case 'in-off': this.sync?.wish.delete(from); return;
      case 'in-no': if (this.waiting) { this.waiting = false; A.ui.note(null); A.ui.toast('That run is over', { icon: 'clock' }); } return;
      case 'in': { if (P.leader) return; if (!this.waiting || A.run || A.busy) { P.toLeader({ t: 'bye' + '-run' }); return; } this.waiting = false; A.ui.note(null); const S = this.sync = new Sync(P, false); P.ready = false; P.busy = true; P.update(); const mine = P.members.get(P.id); A.start({ mode: m.mode, map: m.map, seed: m.seed, full: m, net: S, host: false, players: [{ id: P.id, name: mine.name, color: mine.color, look: A.wear(mine.look), raw: mine.look, you: true }, ...m.beans.filter(b => b.id !== P.id).map(b => ({ id: b.id, name: b.name, color: b.color, look: A.wear(b.look), raw: b.look }))] }); return; }
      case 'bye-run': if (P.leader) this.sync?.gone(from, P.members.get(from)?.key); return;
      case 'stop': if (!P.leader && (A.run || A.busy)) { this.sync = null; if (!A.run?.over) { A.ui.toast('The leader ended the run', { icon: 'crown', time: 4 }); A.leave(); } } return;
      default: this.sync?.got(m, from);
    }
  }
  /** this machine goes back to the lobby */
  left(R) { const P = this.party, S = this.sync; this.sync = null; if (!S || !P.code) return; S.stop(); if (P.leader) { if (!R?.over) P.sendAll({ t: 'stop' }, null, S.ids); this.info(); } else if (!R?.over) P.toLeader({ t: 'bye-run' }); }
  /** in the lobby again */
  home() { if (!this.on) return; this.party.busy = false; this.party.ready = false; this.party.update(); if (this.party.leader) this.info(); }
  // ---------- friends of the site ----------
  async load() {
    const B = window.B10Account, ui = this.app.ui; if (!B?.user) { ui.set({ friends: this.friends = { state: 'out', list: [] } }); return; } if (!this.friends.list.length) ui.set({ friends: { state: 'load', list: [] } });
    try { const l = await B.friends(), n = Date.now(); this.friends = l.length && l.every(f => f.unknown) ? { state: 'error', list: [] } : { state: 'ok', list: l.map(f => ({ name: f.name, online: f.online, where: f.online ? f.gameName || 'On B10GAMES' : '', code: f.online && f.game === GAME && f.party && f.party !== this.party.code ? f.party : null, asked: n - (this.asked.get(f.name) || 0) < 60000 })) }; } catch (e) { this.friends = { state: 'error', list: [] }; } ui.set({ friends: this.friends });
  }
  async invite(name) {
    const B = window.B10Account, ui = this.app.ui; if (!B?.invite) return; try { if (!this.on) await this.#create(); await B.invite(name, this.party.code); this.asked.set(name, Date.now()); ui.toast(name + ' has been invited', { icon: 'party' }); } catch (e) { ui.toast(e.message || 'That did not work', { icon: 'ping' }); } this.load();
  }
  async #invites() {
    const B = window.B10Account; if (!B?.invites || !B.user) return; let l = []; try { l = await B.invites(); } catch (e) { return; } const A = this.app; for (const q of l) { const k = q.from + q.at; if (q.game !== GAME || this.seen.has(k)) continue; this.seen.add(k); if (A.run || A.busy || q.code === this.party.code) continue; const yes = await A.ui.invite({ from: q.from, code: q.code }); if (!yes || A.run || A.busy) continue; const r = await this.join(q.code); if (r !== true) A.ui.toast(r, { icon: 'party', time: 5 }); }
  }
  /** every frame */
  update(dt) {
    if ((this.askT = (this.askT ?? 4) - dt) <= 0) { this.askT = 14; if (!this.app.run && !document.hidden) this.#invites(); } if (!this.on) return; if (this.party.leader && this.sync && (this.t -= dt) <= 0) this.info(); if (!this.app.run && this.party.info?.run && performance.now() - (this.shown || 0) > 1000) this.show();
  }
}
/** a clock that goes on while the tab is in the background, so that the friends of the leader can play on */
export class Beat {
  constructor(fn) { this.fn = fn; this.w = null; }
  set(on) { if (on === !!this.w) return; if (!on) { this.w.terminate(); this.w = null; return; } try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })); this.w = new Worker(u); this.w.onmessage = this.fn; URL.revokeObjectURL(u); } catch (e) { this.w = null; } }
}
export { cleanCode };
