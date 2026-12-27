// A stand-in for PeerJS in tests: every page lives in its own browser context (its own save) and the Node test hub
// passes the messages between them. Same events and calls the game uses: open, connection, error, disconnected, close; connect, send, destroy.
(() => {
  const local = {}, conns = {};
  const rid = () => Math.random().toString(36).slice(2, 10);
  class Em { constructor() { this.h = {}; } on(t, f) { (this.h[t] = this.h[t] || []).push(f); return this; } off(t, f) { this.h[t] = (this.h[t] || []).filter(g => g !== f); } emit(t, ...a) { (this.h[t] || []).slice().forEach(f => { try { f(...a); } catch (e) { console.error(e); } }); } }
  const out = m => window.__fpOut && window.__fpOut(m);
  class Conn extends Em {
    constructor(me, to, cid, md) { super(); this._me = me; this.peer = to; this.cid = cid; this.open = false; this.metadata = md; this.reliable = true; this.serialization = 'json'; }
    send(d) { if (!this.open) return; out({ k: 'data', to: this.peer, from: this._me.id, cid: this.cid, d: JSON.parse(JSON.stringify(d)) }); }
    close() { if (this._closed) return; this._closed = true; const was = this.open; this.open = false; delete conns[this.cid]; out({ k: 'close', to: this.peer, from: this._me.id, cid: this.cid }); if (was) this.emit('close'); }
  }
  class Peer extends Em {
    constructor(id, opts) {
      super(); if (id && typeof id === 'object') { opts = id; id = undefined; } if (!id) id = 'peer-' + rid();
      this.id = id; this.open = false; this.destroyed = false; this.disconnected = false;
      Promise.resolve(out({ k: 'reg', id })).then(ok => {
        if (this.destroyed) return;
        if (!ok) { const e = new Error('ID "' + id + '" is taken'); e.type = 'unavailable-id'; this.emit('error', e); return; }
        local[id] = this; this.open = true; this.emit('open', id);
      });
    }
    connect(to, o) {
      const c = new Conn(this, to, rid(), o && o.metadata); conns[c.cid] = c;
      Promise.resolve(out({ k: 'conn', to, from: this.id, cid: c.cid })).then(ok => { if (!ok) { const e = new Error('Could not connect to peer ' + to); e.type = 'peer-unavailable'; this.emit('error', e); } });
      return c;
    }
    destroy() { if (this.destroyed) return; this.destroyed = true; for (const c of Object.values(conns)) if (c._me === this) c.close(); delete local[this.id]; out({ k: 'unreg', id: this.id }); this.open = false; this.emit('close'); }
    disconnect() {} reconnect() {}
  }
  window.__fpIn = m => {
    const p = local[m.to]; if (!p || p.destroyed) return;
    if (m.k === 'conn') { const c = new Conn(p, m.from, m.cid); conns[m.cid] = c; c.open = true; p.emit('connection', c); setTimeout(() => c.emit('open'), 0); out({ k: 'ack', to: m.from, from: p.id, cid: m.cid }); }
    else if (m.k === 'ack') { const c = conns[m.cid]; if (c && !c.open && !c._closed) { c.open = true; c.emit('open'); } }
    else if (m.k === 'data') { const c = conns[m.cid]; if (c && c.open) c.emit('data', m.d); }
    else if (m.k === 'close') { const c = conns[m.cid]; if (c && !c._closed) { c._closed = true; const was = c.open; c.open = false; delete conns[m.cid]; if (was) c.emit('close'); } }
  };
  window.Peer = Peer;
})();
