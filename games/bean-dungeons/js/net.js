// Parties for Bean Dungeons, over WebRTC (PeerJS finds the other players over the internet). Up to 4 players.
// The party leader's browser is the server: it runs the dungeon simulation, checks every hit and ultimate,
// and passes each player's messages on to the others. Codes look like BEAN42.
import { SETS, MAX_RAR, MAX_LVL, cleanWr } from './armor.js';
import { cleanCos } from './cosmetics.js';
const PREFIX = 'b10games-beandun-';
const MAX = 4;
const WORDS = ['BEAN', 'PEAS', 'CAVE', 'GLOW', 'LAVA', 'MOSS', 'RUNE', 'DOOM', 'GOLD', 'SOUP', 'BOLT', 'FANG', 'GRIM', 'JADE', 'MINT', 'NOVA', 'ONYX', 'PODS', 'RUBY', 'SAGE', 'TOMB', 'VINE', 'WISP', 'ZAPS', 'AXES', 'BOOM', 'CLAW', 'DUSK', 'FIRE', 'HERO', 'IRON', 'KING', 'LOOT', 'MAGE', 'OOZE', 'PUNK', 'ROAR', 'STAR', 'TUSK', 'YETI'];
const OPTS = { debug: 1 };
// what only the players in a run (and the friends watching it) need; the others in the lobby don't get it
const RUN_T = new Set(['snap', 'ev', 'st', 'cine', 'ab', 'act']);
export function cleanCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
// what a player wears, as 5 small number lists (see packArmor in armor.js); anything odd is dropped.
// A Prismatic piece, a piece with another look or with runes has two more: the look and a list of up to 3 rune numbers
const okPiece = c => Array.isArray(c) && (c.length === 4 || c.length === 6) && c.slice(0, c.length === 6 ? 5 : 4).every(Number.isInteger) && c[0] >= 0 && c[0] < SETS.length && c[1] >= 0 && c[1] <= MAX_RAR
  && c[2] >= 0 && c[2] <= MAX_LVL && c[3] >= 90 && c[3] <= 110 && (c.length === 4 || (c[4] >= 0 && c[4] < 128 && Array.isArray(c[5]) && c[5].length <= 3 && c[5].every(n => Number.isInteger(n) && n >= 0 && n < 64)));
export const cleanArm = a => Array.isArray(a) && a.length === 5 ? a.map(c => okPiece(c) ? c.map(x => Array.isArray(x) ? x.slice() : x) : 0) : 0;
// the trophy shelf: up to 3 [slot, ...piece]; offerings for the next run: up to 3 [slot, rarity]
export const cleanTro = a => Array.isArray(a) ? a.slice(0, 3).filter(c => Array.isArray(c) && Number.isInteger(c[0]) && c[0] >= 0 && c[0] < 5 && okPiece(c.slice(1))).map(c => [c[0], ...c.slice(1).map(x => Array.isArray(x) ? x.slice() : x)]) : [];
export const cleanBoons = a => Array.isArray(a) ? a.slice(0, 3).filter(b => Array.isArray(b) && b.length === 2 && b.every(Number.isInteger) && b[0] >= 0 && b[0] < 5 && b[1] >= 0 && b[1] <= MAX_RAR).map(b => b.slice()) : [];

export class Net {
  constructor(me) {
    this.me = me;                 // { id, name, color, wid, ready, arm (armor worn), wl (weapon level) }
    this.peer = null; this.code = null; this.leader = false; this.leaderId = null;
    this.members = new Map(); this.conns = new Map(); this.conn = null; this.handlers = {};
    this.offset = 0; this.bestRtt = 1e9; this.pingTimer = null; this.inRun = false;
    // the party's run: live while it can be watched (everybody knows); the leader also knows who plays in it and who watches
    this.live = false; this.runIds = new Set(); this.watchers = new Set(); this.rejoinKeys = new Set();     // the keys of players who left the run and may go back in
  }
  on(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); }
  emit(t, ...a) { (this.handlers[t] || []).forEach(f => { try { f(...a); } catch (e) { console.error('net', t, e); } }); }
  // true while a party run is going (solo runs never send anything)
  get active() { return !!this.code && this.inRun && this.members.size > 1; }
  get inParty() { return !!this.code; }
  // seconds on the leader's clock
  now() { return (performance.now() + (this.leader || !this.code ? 0 : this.offset)) / 1000; }
  // the leader marks who is in the dungeon (run) and who watches it (watch)
  list() { return this.leader ? [...this.members.values()].map(p => ({ ...p, run: this.live && this.runIds.has(p.id) ? 1 : 0, watch: this.live && this.watchers.has(p.id) ? 1 : 0, rj: this.live && !this.runIds.has(p.id) && !!p.key && this.rejoinKeys.has(p.key) ? 1 : 0 })) : [...this.members.values()]; }
  roster() { return { t: 'roster', members: this.list(), run: this.live ? 1 : 0 }; }
  // leader: a run starts (ids: who plays in it), ends (nobody can watch it any more) or is left
  runStart(ids) { this.runIds = new Set(ids); this.watchers.clear(); this.setLive(true); }
  setLive(on) { if (!this.leader) return; this.live = !!on; if (!on) this.watchers.clear(); this.sendAll(this.roster()); this.emit('roster'); }
  runOver() { this.runIds.clear(); this.watchers.clear(); this.rejoinKeys.clear(); if (this.live) this.setLive(false); }
  // a player who left the run may go back in (on), or went back in / can't any more (off)
  goneKey(key, on) { if (!this.leader || !key) return; if (on) this.rejoinKeys.add(key); else this.rejoinKeys.delete(key); this.sendAll(this.roster()); this.emit('roster'); }
  runBack(id) { if (!this.leader) return; this.runIds.add(id); this.watchers.delete(id); this.sendAll(this.roster()); this.emit('roster'); }
  runLeft(id) { if (!this.leader || !this.runIds.delete(id)) return; this.sendAll(this.roster()); this.emit('roster'); }
  watch(id, on) { if (!this.leader || (on ? this.watchers.has(id) : !this.watchers.has(id))) return; if (on) this.watchers.add(id); else this.watchers.delete(id); this.sendAll(this.roster()); this.emit('roster'); }
  wants(id) { return !this.inRun || this.runIds.has(id) || this.watchers.has(id); }
  profile() { return { id: this.me.id, name: this.me.name, color: this.me.color, wid: this.me.wid, ready: !!this.me.ready, arm: this.me.arm || 0, wl: this.me.wl | 0, cos: this.me.cos || null, lv: this.me.lv | 0, tr: this.me.tr || [], bn: this.me.bn || [], wr: this.me.wr || [], key: this.me.key || '' }; }

  // ---------- create ----------
  create() {
    return new Promise((resolve, reject) => {
      if (typeof window.Peer !== 'function') { reject(new Error('Multiplayer could not load. Check your internet connection.')); return; }
      this.leave(true);
      const tryCode = left => {
        const code = WORDS[(Math.random() * WORDS.length) | 0] + String((Math.random() * 100) | 0).padStart(2, '0');
        const peer = new window.Peer(PREFIX + code, OPTS); let done = false;
        peer.on('open', () => {
          if (done) return; done = true;
          this.peer = peer; this.code = code; this.leader = true; this.leaderId = this.me.id;
          this.members.clear(); this.members.set(this.me.id, { ...this.profile(), leader: true });
          this.emit('roster'); resolve(code);
        });
        peer.on('error', err => {
          if (!done) { done = true; try { peer.destroy(); } catch (e) {} if (err.type === 'unavailable-id' && left > 0) tryCode(left - 1); else reject(new Error('Could not make a party (' + err.type + ')')); }
          else console.warn('party', err.type);
        });
        peer.on('disconnected', () => { if (this.peer === peer) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000); });
        peer.on('connection', c => this.accept(c));
      };
      tryCode(8);
    });
  }
  accept(conn) {
    let id = null;
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello' && !id) {
        if (this.members.size >= MAX) { conn.send({ t: 'deny', why: 'full' }); setTimeout(() => conn.close(), 400); return; }
        // joining while the party is in a dungeon is fine: you wait in the lobby (and can watch them) until the next run
        id = String(m.p.id).slice(0, 40); this.conns.set(id, conn); this.runIds.delete(id); this.watchers.delete(id);
        this.members.set(id, { ...this.clean(m.p), id, leader: false });
        conn.send({ t: 'welcome', code: this.code, leader: this.me.id, members: this.list(), run: this.live ? 1 : 0 });
        this.sendAll(this.roster(), id);
        this.emit('roster'); this.emit('joined', this.members.get(id));
        return;
      }
      if (!id) return;
      if (m.t === 'ping') { conn.send({ t: 'pong', c: m.c, h: performance.now() }); return; }
      if (m.t === 'prof') { this.members.set(id, { ...this.clean(m.p), id, leader: false }); this.sendAll(this.roster()); this.emit('roster'); return; }
      if (m.t === 'bye') { this.drop(id); return; }
      m.from = id;
      if (m.r) this.sendAll(m, id);
      this.emit('msg', m, id);
    });
    conn.on('close', () => { if (id) this.drop(id); });
    conn.on('error', () => { if (id) this.drop(id); });
  }
  clean(p) { return { key: typeof p.key === 'string' ? p.key.replace(/[^a-z0-9]/g, '').slice(0, 20) : '', name: String(p.name || 'Bean').slice(0, 16), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#5cc94a', wid: String(p.wid || 'basic').slice(0, 12), ready: !!p.ready, arm: cleanArm(p.arm), wl: Math.min(20, Math.max(0, p.wl | 0)), cos: cleanCos(p.cos), lv: Math.min(50, Math.max(1, p.lv | 0)), tr: cleanTro(p.tr), bn: cleanBoons(p.bn), wr: cleanWr(p.wr) }; }   // weapon level 0..20 (WMAX)
  drop(id) {
    if (!this.members.has(id)) return;
    const p = this.members.get(id); this.members.delete(id); this.runIds.delete(id); this.watchers.delete(id);
    const c = this.conns.get(id); this.conns.delete(id); try { c && c.close(); } catch (e) {}
    this.sendAll(this.roster());
    this.emit('roster'); this.emit('left', p);
  }
  // ---------- join ----------
  join(code) {
    return new Promise((resolve, reject) => {
      code = cleanCode(code);
      if (!/^[A-Z0-9]{6}$/.test(code)) { reject(new Error('A party code has 6 letters and numbers, like BEAN42.')); return; }
      if (typeof window.Peer !== 'function') { reject(new Error('Multiplayer could not load. Check your internet connection.')); return; }
      if (this.code === code) { reject(new Error('You are already in that party.')); return; }
      this.leave(true);
      const peer = new window.Peer(OPTS); let settled = false;
      const fail = msg => { if (settled) return; settled = true; clearTimeout(timer); try { peer.destroy(); } catch (e) {} reject(new Error(msg)); };
      const timer = setTimeout(() => fail('There is no party with the code ' + code + '.'), 12000);
      peer.on('open', () => {
        const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
        conn.on('open', () => conn.send({ t: 'hello', p: this.profile() }));
        conn.on('data', m => {
          if (!m || typeof m !== 'object') return;
          if (m.t === 'deny') { fail(m.why === 'run' ? 'That party is in a dungeon right now. Try again when they are back in the lobby.' : 'The party is full (max ' + MAX + ' players).'); return; }
          if (m.t === 'welcome') {
            settled = true; clearTimeout(timer);
            this.peer = peer; this.conn = conn; this.code = code; this.leader = false; this.leaderId = m.leader;
            this.members.clear(); m.members.forEach(p => this.members.set(p.id, p)); this.live = !!m.run;
            this.startPing(); this.emit('roster'); resolve(code); return;
          }
          if (m.t === 'pong') { const now = performance.now(), rtt = now - m.c; if (rtt < this.bestRtt * 1.5) { this.bestRtt = Math.min(this.bestRtt, rtt); this.offset = m.h + rtt / 2 - now; } return; }
          if (m.t === 'roster') { this.members.clear(); m.members.forEach(p => this.members.set(p.id, p)); if (m.run !== undefined) this.live = !!m.run; this.emit('roster'); return; }
          if (m.t === 'end') { this.ended('The party leader closed the party.'); return; }
          if (m.t === 'kick') { this.ended('You were removed from the party.'); return; }
          this.emit('msg', m, m.from || this.leaderId);
        });
        conn.on('close', () => { if (!settled) fail('There is no party with the code ' + code + '.'); else if (this.conn === conn) this.ended('The party is gone. The leader left.'); });
      });
      peer.on('error', err => { if (!settled) fail(err.type === 'peer-unavailable' ? 'There is no party with the code ' + code + '.' : 'Could not connect (' + err.type + ').'); else console.warn('party', err.type); });
    });
  }
  startPing() {
    clearInterval(this.pingTimer); this.bestRtt = 1e9;
    const ping = () => { if (this.conn && this.conn.open) this.conn.send({ t: 'ping', c: performance.now() }); };
    for (let i = 0; i < 6; i++) setTimeout(ping, i * 150);
    this.pingTimer = setInterval(ping, 3000);
  }
  ended(why) { const was = this.code; this.reset(); if (was) this.emit('ended', why); }
  reset() {
    clearInterval(this.pingTimer); const peer = this.peer;
    this.peer = null; this.conn = null; this.code = null; this.leader = false; this.leaderId = null; this.inRun = false;
    this.conns.clear(); this.members.clear(); this.live = false; this.runIds.clear(); this.watchers.clear(); this.rejoinKeys.clear();
    setTimeout(() => { try { peer && peer.destroy(); } catch (e) {} }, 300);
    this.emit('roster');
  }
  leave(silent) {
    if (!this.code) return;
    if (this.leader) this.sendAll({ t: 'end' });
    else if (this.conn && this.conn.open) { try { this.conn.send({ t: 'bye' }); } catch (e) {} }
    this.reset(); if (!silent) this.emit('left-self');
  }
  kick(id) { if (!this.leader) return; const c = this.conns.get(id); if (c) { try { c.send({ t: 'kick' }); } catch (e) {} } setTimeout(() => this.drop(id), 200); }
  // ---------- messages ----------
  sendAll(m, except) { if (!this.leader) return; const run = RUN_T.has(m.t); this.conns.forEach((c, id) => { if (id !== except && c.open && (!run || this.wants(id))) { try { c.send(m); } catch (e) {} } }); }
  // leader: to everybody; member: to the leader (who passes it on when r = 1)
  send(m) { if (!this.code) return; if (this.leader) this.sendAll(m); else if (this.conn && this.conn.open) { try { this.conn.send(m); } catch (e) {} } }
  broadcast(m) { if (this.leader) this.sendAll(m); }
  sendTo(id, m) { const c = this.conns.get(id); if (c && c.open) { try { c.send(m); } catch (e) {} } }
  // your bean's position, sent ~15 times a second
  sendState(p) { this.send({ t: 'st', r: 1, s: { t: this.now(), x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, y: Math.round(p.y * 100) / 100, yaw: Math.round(p.yaw * 100) / 100, hp: Math.round(p.hp), mhp: p.maxHp, al: p.alive ? 1 : 0, ult: Math.round(p.ult * 100) / 100, w: p.wid, au: p.aura | 0, pk: p.pk | 0, pz: p.pz ? 1 : 0 } }); }
  updateProfile() {
    if (!this.code) return;
    if (this.leader) { this.members.set(this.me.id, { ...this.profile(), leader: true }); this.sendAll(this.roster()); this.emit('roster'); }
    else if (this.conn && this.conn.open) this.conn.send({ t: 'prof', p: this.profile() });
  }
}
