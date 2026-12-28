// Parties over WebRTC. PeerJS finds the other players over the internet; after that the messages go straight from browser to browser.
// The leader's browser is the server: it runs the fight and passes on what the others tell. Up to 4 beans, codes look like BEAN42.
const PREFIX = 'b10games-knuckle-', MAX = 4, OPTS = { debug: 1 };
const WORDS = ['BEAN', 'FIST', 'KING', 'ROCK', 'GLOW', 'BASH', 'DAWN', 'PEAK', 'IRON', 'GOLD', 'BOLT', 'FANG', 'GRIT', 'JADE', 'MINT', 'NOVA', 'ONYX', 'PUNK', 'RUBY', 'SLAB', 'TUSK', 'WAVE', 'AXES', 'BOOM', 'CLAW', 'DUSK', 'EPIC', 'HERO', 'LUCK', 'OPAL', 'QUAD', 'ROAR', 'SNAP', 'STAR', 'THUD', 'YETI', 'ZEST', 'CARV', 'FLIP', 'KNOB'];
export const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const text = (v, n, d) => (typeof v === 'string' ? v : '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, n) || d, uid = n => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
/** what a player tells about themselves; anything odd is dropped */
function clean(p) {
  p = p || {}; const look = {}; if (p.look && typeof p.look === 'object') for (const k of Object.keys(p.look).slice(0, 12)) { const v = p.look[k]; if (typeof v === 'string' && v.length < 40 && /^[a-z]{1,12}$/i.test(k)) look[k] = v.replace(/[<>]/g, ''); }
  return { name: text(p.name, 16, 'Bean'), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#ffb02e', look, level: Math.min(99, Math.max(1, p.level | 0)), ready: !!p.ready, busy: !!p.busy, em: /^[a-z0-9]{2,10}:\d{1,6}$/.test(p.em) ? p.em : undefined, has: /^[a-z]{2,12}$/.test(p.has) ? p.has : '', key: text(p.key, 16, '').replace(/[^a-z0-9]/gi, '') };
}

export class Party {
  /** profile() -> { name, color, look, level, key, em, has (the map that is loaded) }; events: roster, msg (m, from), joined, left (member), ended (why) */
  constructor(profile) { this.profile = profile; this.id = uid(10); this.ready = false; this.busy = false; this.handlers = {}; this.members = new Map(); this.conns = new Map(); this.peer = null; this.conn = null; this.code = null; this.leader = false; this.leaderId = null; this.offset = 0; this.best = 1e9; this.ping = 0; this.info = {}; }
  on(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); return this; }
  #emit(t, ...a) { for (const f of this.handlers[t] || []) try { f(...a); } catch (e) { console.error('party', t, e); } }
  get size() { return this.members.size; }
  /** seconds on the leader's clock: the same number on every machine */
  now() { return (performance.now() + (this.leader || !this.code ? 0 : this.offset)) / 1000; }
  me() { return { ...clean({ ...this.profile(), ready: this.ready, busy: this.busy }), id: this.id, leader: this.leader, ping: this.leader ? 0 : Math.round(this.ping) }; }
  list() { return [...this.members.values()]; }
  // ---------- make a party ----------
  create() {
    return new Promise((ok, no) => {
      if (typeof window.Peer !== 'function') { no(new Error('Playing together could not load. Check your internet connection.')); return; } this.leave(true);
      const attempt = left => {
        const code = WORDS[Math.random() * WORDS.length | 0] + String(Math.random() * 100 | 0).padStart(2, '0'), peer = new window.Peer(PREFIX + code, OPTS); let done = false; const late = setTimeout(() => { if (!done) { done = true; peer.destroy(); no(new Error('The internet did not answer. Try again.')); } }, 15000);
        peer.on('open', () => { if (done) return; done = true; clearTimeout(late); this.peer = peer; this.code = code; this.leader = true; this.leaderId = this.id; this.members.clear(); this.members.set(this.id, this.me()); this.#emit('roster'); ok(code); });
        peer.on('error', e => { if (done) { console.warn('party', e.type); return; } done = true; clearTimeout(late); try { peer.destroy(); } catch (x) { /* was not open */ } if (e.type === 'unavailable-id' && left > 0) attempt(left - 1); else no(new Error('Could not make a party (' + e.type + ').')); });
        peer.on('disconnected', () => { if (this.peer === peer) setTimeout(() => { try { if (this.peer === peer && !peer.destroyed) peer.reconnect(); } catch (x) { /* tries again with the next friend */ } }, 1500); }); peer.on('connection', c => this.#accept(c));
      }; attempt(8);
    });
  }
  #accept(conn) {
    let id = null; conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello' && !id) { if (this.members.size >= MAX) { conn.send({ t: 'deny', why: 'full' }); setTimeout(() => conn.close(), 400); return; } id = text(m.id, 12, uid(10)); if (this.members.has(id)) id = uid(10); this.conns.set(id, conn); this.members.set(id, { ...clean(m.p), id, leader: false, ping: 0 }); conn.send({ t: 'welcome', id, leader: this.id, members: this.list(), info: this.info }); this.#roster(); this.#emit('joined', this.members.get(id)); return; }
      const M = id && this.members.get(id); if (!M) return; if (m.t === 'ping') { M.ping = Math.min(999, Math.max(0, m.r | 0)); conn.send({ t: 'pong', c: m.c, h: performance.now() }); return; }
      if (m.t === 'prof') { this.members.set(id, { ...clean(m.p), id, leader: false, ping: M.ping }); this.#roster(); return; } if (m.t === 'bye') { this.#drop(id); return; } this.#emit('msg', m, id);
    }); conn.on('close', () => id && this.#drop(id)); conn.on('error', () => id && this.#drop(id));
  }
  #drop(id) { const p = this.members.get(id); if (!p || id === this.id) return; this.members.delete(id); const c = this.conns.get(id); this.conns.delete(id); try { c?.close(); } catch (e) { /* already closed */ } this.#roster(); this.#emit('left', p); }
  #roster() { this.members.set(this.id, this.me()); this.sendAll({ t: 'roster', members: this.list(), info: this.info }); this.#emit('roster'); }
  /** leader: facts everybody should know, for example that a run is going */
  setInfo(o) { this.info = o; if (this.leader) this.#roster(); }
  kick(id) { if (!this.leader || id === this.id) return; const c = this.conns.get(id); try { c?.send({ t: 'kick' }); } catch (e) { /* gone already */ } setTimeout(() => this.#drop(id), 250); }
  // ---------- join one ----------
  join(code) {
    return new Promise((ok, no) => {
      code = cleanCode(code); if (!/^[A-Z0-9]{6}$/.test(code)) { no(new Error('A party code has 6 letters and numbers, like BEAN42.')); return; } if (typeof window.Peer !== 'function') { no(new Error('Playing together could not load. Check your internet connection.')); return; } if (this.code === code) { no(new Error('You are already in that party.')); return; } this.leave(true);
      const peer = new window.Peer(OPTS), none = 'There is no party with the code ' + code + '.'; let done = false; const fail = why => { if (done) return; done = true; clearTimeout(late); try { peer.destroy(); } catch (e) { /* was not open */ } no(new Error(why)); }, late = setTimeout(() => fail(none), 14000);
      peer.on('open', () => {
        const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }); conn.on('open', () => conn.send({ t: 'hello', id: this.id, p: this.me() }));
        conn.on('data', m => {
          if (!m || typeof m !== 'object') return; if (m.t === 'deny') { fail('That party is full (4 beans).'); return; }
          if (m.t === 'welcome') { if (done) return; done = true; clearTimeout(late); this.peer = peer; this.conn = conn; this.code = code; this.leader = false; this.id = m.id; this.leaderId = m.leader; this.#take(m); this.#pings(); this.#emit('roster'); ok(code); return; }
          if (m.t === 'pong') { const n = performance.now(), r = n - m.c; this.ping = this.ping ? this.ping * .7 + r * .3 : r; if (r < this.best * 1.5) { this.best = Math.min(this.best, r); this.offset = m.h + r / 2 - n; } return; }
          if (m.t === 'roster') { this.#take(m); this.#emit('roster'); return; } if (m.t === 'end') { this.#ended('The leader closed the party.'); return; } if (m.t === 'kick') { this.#ended('You were removed from the party.'); return; } this.#emit('msg', m, this.leaderId);
        }); conn.on('close', () => { if (!done) fail(none); else if (this.conn === conn) this.#ended('The party is gone: the leader left.'); });
      }); peer.on('error', e => { if (!done) fail(e.type === 'peer-unavailable' ? none : 'Could not connect (' + e.type + ').'); else console.warn('party', e.type); });
    });
  }
  #take(m) { this.members.clear(); for (const p of m.members || []) this.members.set(p.id, p); this.info = m.info || {}; }
  #pings() { clearInterval(this.timer); this.best = 1e9; this.ping = 0; const go = () => { if (this.conn?.open) this.conn.send({ t: 'ping', c: performance.now(), r: Math.round(this.ping) }); }; for (let i = 0; i < 6; i++) setTimeout(go, i * 150); this.timer = setInterval(go, 2500); }
  // ---------- leave ----------
  leave(quiet) { if (!this.code) return; if (this.leader) this.sendAll({ t: 'end' }); else if (this.conn?.open) try { this.conn.send({ t: 'bye' }); } catch (e) { /* gone already */ } this.#reset(); if (!quiet) this.#emit('roster'); }
  #ended(why) { if (!this.code) return; this.#reset(); this.#emit('ended', why); this.#emit('roster'); }
  #reset() { clearInterval(this.timer); const p = this.peer; this.peer = this.conn = this.code = null; this.leader = false; this.leaderId = null; this.ready = false; this.info = {}; this.conns.clear(); this.members.clear(); this.ping = 0; setTimeout(() => { try { p?.destroy(); } catch (e) { /* gone already */ } }, 300); }
  // ---------- messages ----------
  /** my name, look, level or ready state changed */
  update() { if (!this.code) return; if (this.leader) this.#roster(); else { const m = this.members.get(this.id); if (m) this.members.set(this.id, { ...m, ...this.me() }); if (this.conn?.open) this.conn.send({ t: 'prof', p: this.me() }); this.#emit('roster'); } }
  /** leader: to everybody (or only: a Set of ids) but one */
  sendAll(m, but, only) { if (!this.leader) return; for (const [id, c] of this.conns) if (id !== but && c.open && (!only || only.has(id))) try { c.send(m); } catch (e) { /* it closes by itself */ } }
  sendTo(id, m) { const c = this.leader ? this.conns.get(id) : id === this.leaderId ? this.conn : null; if (c?.open) try { c.send(m); } catch (e) { /* it closes by itself */ } }
  toLeader(m) { this.sendTo(this.leaderId, m); }
}
