// Playing together: what travels between the machines during a run.
//   The host runs enemies, bosses and the director. It tells everybody what happens (events, in order) and ten times a second where everything is.
//   Every other machine tells the moves of its own bean, what it hit, and fifteen times a second where the bean is. The host passes that on to the others.
// Attacks are time lines with a seed, so every machine plays them alike and looks only after its own bean: what you see is what can hit you.
import { FOES } from './foes.js';
import { UPGRADES } from './upgrades.js';
import { call } from './moves.js';
import { DODGE } from './bean.js';
import { xpNeed } from './run.js';
import { angle, clamp } from '../core/util.js';

const MINE = new Set(['mv', 'dg', 'jp', 'ac', 'em', 'up', 'pk', 'bx']), NUM = ['dmg', 'kx', 'kz', 'up', 'stun', 'burn', 'frost', 'shock', 'weak', 'bowl', 'burnX', 'pull'], r2 = v => Math.round(v * 100) / 100, real = () => performance.now() / 1000;

export class Sync {
  constructor(party, host) { this.party = party; this.host = host; this.run = null; this.ids = new Set(); this.out = []; this.early = []; this.kept = new Map(); this.wish = new Set(); this.tS = this.tF = this.tH = this.wait = this.last = 0; this.still = false; }
  // ---------- what the run sees as `net` ----------
  get active() { return !this.host || (this.run ? this.run.beans.size > 1 : this.ids.size > 0); }
  get ping() { return this.host ? 0 : Math.round(this.party.ping); }
  now() { return this.party.now(); }
  send(m) { this.out.push(MINE.has(m.t) ? { ...m, by: this.party.id } : m); }
  // ---------- begin ----------
  attach(run) { this.run = run; run.sync = this; const l = this.early; this.early = []; for (const m of l) this.got(m.m, m.from); }
  stop() { this.flush(); this.run = null; this.out.length = 0; }
  // ---------- every frame ----------
  update(dt) {
    const R = this.run, P = this.party; if (!R) return; if ((this.tS -= dt) <= 0) { this.tS = 1 / 15; this.state(); }
    if (this.host) {
      if (this.ids.size && (this.tF -= dt) <= 0) { this.tF = R.choice || R.frozen ? .35 : .1; this.#snapshot(); }
      const all = R.beans.size > 1 && [...R.beans.values()].every(b => b.paused); if (all !== this.still) { this.still = all; R.frozen = all; this.out.push({ t: 'fz', on: all ? 1 : 0 }); }
      if (R.choice && !R.choice.ends && this.active) { if ((this.wait += dt) > 26) { this.wait = 0; this.out.push({ t: 'go' }); R.goOn(); } } else this.wait = 0;
      if (this.wish.size && this.good()) for (const id of [...this.wish]) { this.wish.delete(id); this.#letIn(id); }
    } else if (R.out.hits.length && (this.tH -= dt) <= 0) { this.tH = .035; const l = R.out.hits.splice(0).map(([id, h]) => { const o = {}; for (const k of NUM) if (h[k]) o[k] = r2(h[k]); if (h.part) o.part = h.part; return [id, o]; }); for (let i = 0; i < l.length; i += 90) P.toLeader({ t: 'ht', l: l.slice(i, i + 90) }); }
    this.flush();
  }
  flush() {
    const L = this.out; if (!L.length) return; this.out = []; if (!this.host) { for (let i = 0; i < L.length; i += 60) this.party.toLeader({ t: 'r', l: L.slice(i, i + 60) }); return; }
    for (const id of this.ids) { const l = L.filter(m => m.by !== id); for (let i = 0; i < l.length; i += 60) this.party.sendTo(id, { t: 'r', l: l.slice(i, i + 60) }); }
  }
  /** where my bean is */
  state() { const b = this.run?.me; if (!b) return; const f = (b.air ? 1 : 0) | (b.move?.down ? 2 : 0) | (b.paused ? 4 : 0) | (b.using ? 8 : 0) | (b.safe ? 32 : 0), s = [Math.round(this.now() * 1000) / 1000, r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), r2(b.yaw), Math.ceil(b.hp), Math.round(b.maxHp), Math.round(b.shield), f]; if (this.host) this.party.sendAll({ t: 'st', i: this.party.id, s }, null, this.ids); else this.party.toLeader({ t: 'st', s }); }
  #snapshot() {
    const R = this.run, F = []; for (const f of R.foes.list) if (!f.dead && !f.boss) F.push(f.id, Math.round(f.pos.x * 25), Math.round(f.pos.z * 25), Math.round((f.pos.y - f.y0) * 12), Math.round(angle(f.yaw) * 40), Math.max(1, Math.ceil(f.hp / f.max * 200)), f.status | (f.stunT > 0 ? 8 : 0) | (f.move ? 16 : 0) | (f.shieldHp > 0 ? 32 : 0));
    const m = { t: 'sn', n: Math.round(this.now() * 1000), T: Math.round(R.time * 100), x: Math.round(clamp(R.xp / xpNeed(R.level)) * 1000), k: R.kills, d: Math.round(R.foeDmg * 100), f: F }, b = R.boss, D = [...R.beans.values()].filter(q => q.act === 'down').map(q => [q.id, Math.round(q.lift * 100), Math.round(q.leftT)]); if (D.length) m.l = D;
    if (b && !b.dead) m.b = [Math.round(b.pos.x * 25), Math.round(b.pos.z * 25), Math.round(b.pos.y * 25), Math.round(angle(b.yaw) * 100), Math.max(1, Math.ceil(b.hp / b.max * 4000)), ...Object.values(b.parts).filter(p => p.max).map(p => Math.ceil(p.hp / p.max * 100))]; for (const id of this.ids) this.party.sendTo(id, m);
  }
  // ---------- what comes in ----------
  got(m, from) {
    const R = this.run; if (!R) { if (m.t === 'r' && this.early.length < 400) this.early.push({ m, from }); return; }
    if (m.t === 'r') { for (const q of m.l || []) { if (this.host) { if (MINE.has(q.t)) { q.by = from; this.out.push(q); } else if (q.t !== 'tk?' && q.t !== 'bl') continue; } call(this.#do, this, q); } } else if (m.t === 'st') { const id = this.host ? from : m.i, b = R.beans.get(id); if (b && !b.local && Array.isArray(m.s)) b.hear(m.s); if (this.host) this.party.sendAll({ t: 'st', i: from, s: m.s }, from, this.ids); }
    else if (m.t === 'sn' && !this.host) this.#snap(m); else if (m.t === 'ht' && this.host) this.#hits(m.l, from);
  }
  #hits(l, from) {
    const R = this.run, b = R.beans.get(from); if (!b || !Array.isArray(l)) return; let n = 0;
    for (const e of l) { const f = R.foes.get(e?.[0]), h = e?.[1]; if (!f || f.dead || !h) continue; for (const k of NUM) h[k] = Number.isFinite(h[k]) ? h[k] : 0; if (h.dmg < 0 || h.dmg > 1e7) continue; h.by = from; b.count.dmg += h.dmg; f.flash = Math.max(f.flash, h.dmg > f.max * .02 ? .8 : .3); f.sqv = (f.sqv || 0) + 2; if (n++ < 4 && h.dmg > f.max * .03) R.fx.hit({ at: f.pos.clone().setY(f.pos.y + Math.min(f.h * .6, 2.2)), size: .8, kind: 'steel' }); R.foes.apply(f, h); }
  }
  #do(S, q) { S.act(q); }
  act(q) {
    const R = this.run, F = R.foes, b = q.by !== undefined ? R.beans.get(q.by) : null; if (q.by !== undefined && (!b || b.local) && q.t !== 'bx') return;
    switch (q.t) {
      // beans
      case 'mv': if (b.act === 'dodge' || b.act === 'getup') b.act = 'free'; b.begin(q.k, q.i, q.s, clamp(q.v, .2, 6)); b.heardMove = real(); break;
      case 'dg': b.stopMove(true); b.act = 'dodge'; b.actT = DODGE.dur; b.dodgeLook(); if (b.form.on?.dodge) call(b.form.on.dodge, b.fctx); break;
      case 'jp': b.stopMove(true); b.model.sq.kick(3); b.model.anim.low.play(b.model.clip('jump'), { fade: .05, loop: false, again: true }).once = .3; R.sfx('jump', { at: b.pos }); break;
      case 'ac': b.stopMove(true); if (q.a === 'hurt') b.flinchLook(); else if (q.a === 'knock') { b.act = 'knock'; b.actT = .62; b.knockLook(); } else if (q.a === 'down') { b.act = 'down'; b.leftT = 30; b.lift = 0; b.count.downs++; b.downLook(); R.beanDown(b); } break;
      case 'em': R.emote(b, q.e); break;
      case 'up': if (UPGRADES[q.i]) R.proc(b, q.i, q.d); break;
      case 'pk': if (typeof q.w === 'string' && R.app.weapons[q.w]) b.setWeapon(R.app.weapons[q.w], 'base'); else if (q.f && b.weapon.forms[q.f]) b.setWeapon(b.weapon, q.f); else if (q.u && UPGRADES[q.u]) b.addUpgrade(q.u, q.s); if (!q.more) R.picked(b.id); break;
      // enemies
      case 'sp': F.make(q.k, q.i, q.x, q.z, { ...q.o, hp: q.h }); break;
      case 'fa': { const f = F.get(q.i); if (!f || f.dead) return; f.yaw = q.y; if (f.net) { f.net.x = f.net.sx = q.x; f.net.z = f.net.sz = q.z; f.net.yaw = q.y; } f.stunT = 0; if (f.st === 'spawn' && !f.boss) f.st = 'idle'; F.begin(f, q.n, q.s, q.d); break; }
      case 'hf': { const f = F.get(q.i); if (f && !f.dead) F.halt(f, true); break; }
      case 'kl': { const f = F.get(q.i); if (f && !f.dead) { F.fall(f, q.b, q.y, q.q); R.fell(f, q.b); } break; }
      case 'sh': R.shown(q.k, q.i, q.d); break;
      case 'bl': { const f = F.get(q.i); if (f && !f.dead) call(f.def.onBlock, f, f.move?.c); break; }
      // things
      case 'dr': R.pickups.put(q.i, q.k, q.x, q.z, q.o); break;
      case 'tk': R.pickups.take(q.i, q.b); break;
      case 'tk?': { const p = R.pickups.get(q.i); if (p && !p.open) { this.out.push({ t: 'tk', i: q.i }); R.pickups.take(q.i); } break; }
      // the run
      case 'an': R.announce(q.a, { sub: q.s, color: q.c }); R.sfx('champion', { vol: .7 }); break;
      case 'lv': R.level = q.l; R.xp = 0; R.levelUp(); break;
      case 'ch': R.queue.push(q.c); break;
      case 'go': R.goOn(); break;
      case 'ra': R.raged(q.n); break;
      case 'gt': R.openGate(q.i); break;
      case 'rg': R.enter(q.n); break;
      case 'rv': { const p = R.beans.get(q.b); if (p) R.revive(p, q.k); break; }
      case 'ot': { const p = R.beans.get(q.b); if (p) p.goOut(); break; }
      case 'fz': R.frozen = !!q.on; break;
      case 'fi': for (const s of q.s || []) { const p = R.beans.get(s[0]); if (p && !p.local) Object.assign(p.count, { kills: s[3], dmg: s[4], lifts: s[5], downs: s[6] }); else if (p) p.count.lifts = Math.max(p.count.lifts, s[5]); } R.bossesDown = Math.max(R.bossesDown, q.d | 0); R.champions = q.m | 0; R.end(!!q.w); break;
      case 'jn': { const p = R.join(q.p); if (q.k) R.dress(p, q.k); p.pos.set(q.x, R.ground(q.x, q.z), q.z); p.arrive(); R.announce(p.name + ' is here!', { color: p.color, time: 1.4 }); break; }
      case 'lf': { const p = R.beans.get(q.i); if (p && !p.local) { R.announce(p.name + ' left', { color: '#c7cbe8', time: 1.4 }); R.leave(q.i); } break; }
      // bosses
      case 'bo': R.bossHpK = q.k; R.startBoss(q.id, q); break;
      case 'bp': R.boss?.break(q.p); break;
      case 'bph': R.boss?.enter(q.n); break;
      case 'bf': R.boss?.toForm(q.n); break;
      case 'bm': R.boss?.mend(q.p); break;
      case 'bs': R.boss?.stunFor(q.s); break;
      case 'bd': if (R.boss) { R.boss.hp = 0; R.boss.die(); } break;
      case 'bx': R.bossGot(q.n, q.d); break;
    }
  }
  /** where everything is, from the host */
  #snap(m) {
    const R = this.run, gap = clamp((m.n - (this.last || m.n - 100)) / 1000, .04, .5), now = real(); this.last = m.n; const T = m.T / 100 + this.party.ping / 2000; if (Math.abs(T - R.time) > .5) R.time = T; else R.time += (T - R.time) * .1; R.xp = m.x / 1000 * xpNeed(R.level); R.kills = m.k; R.foeDmg = m.d / 100;
    const L = m.f; for (let i = 0; i + 6 < L.length; i += 7) {
      const f = R.foes.get(L[i]); if (!f || f.dead) continue; f.seen = m.n; this.#to(f, L[i + 1] / 25, L[i + 2] / 25, L[i + 3] / 12, L[i + 4] / 40, gap); const hp = L[i + 5] / 200 * f.max, s = L[i + 6];
      if (now - (f.hitAt || 0) < .35) f.hp = Math.min(f.hp, hp); else { if (hp < f.hp - f.max * .015) { f.flash = Math.max(f.flash, .6); f.sqv += 1.4; } f.hp = hp; } f.status = s & 7; f.shieldHp = s & 32 ? Math.max(f.shieldHp, 1) : 0; if (s & 8 && !(f.mine > 0)) { f.stunT = Math.max(f.stunT, .16); if (!f.move) f.st = 'stun'; }
      if (f.move && !(s & 16) && f.move.t > .3) { if ((f.idle = (f.idle || 0) + 1) > 2) R.foes.halt(f, true); } else f.idle = 0;
    }
    for (const f of R.foes.list) if (!f.dead && !f.boss && f.seen && m.n - f.seen > 1500) R.foes.fall(f, null, f.yaw, 3); // cannot happen, but nobody should fight ghosts
    const b = R.boss, B = m.b; if (b && B && !b.dead) { this.#to(b, B[0] / 25, B[1] / 25, B[2] / 25, B[3] / 100, gap); const hp = B[4] / 4000 * b.max; b.hp = now - (b.hitAt || 0) < .35 ? Math.min(b.hp, hp) : hp; Object.values(b.parts).filter(p => p.max).forEach((p, i) => { if (B[5 + i] !== undefined) p.hp = B[5 + i] / 100 * p.max; }); }
    for (const [id, k, t] of m.l || []) { const p = R.beans.get(id); if (p) { p.lift = k / 100; p.leftT = t; } }
  }
  #to(f, x, z, y, yaw, gap) { const n = f.net || (f.net = { sx: x, sz: z }), v = 14; n.vx = clamp((x - n.sx) / gap, -v, v); n.vz = clamp((z - n.sz) / gap, -v, v); n.x = n.sx = x; n.z = n.sz = z; n.y = y; n.yaw = yaw; }
  // ---------- friends come and go (host) ----------
  /** a good moment to let somebody in: nothing special is going on */
  good() { const R = this.run; return !!R && R.live && !R.over && !R.boss && !R.choice && !R.gate && !R.queue.length && R.film <= 0 && !R.frozen; }
  #letIn(id) {
    const R = this.run, M = this.party.members.get(id); if (!M || R.beans.has(id)) return; const k = M.key && this.kept.get(M.key) || null, near = R.prey[0]?.pos || R.world.regions[R.region].entry, at = near.clone(); at.x += Math.random() * 3 - 1.5; at.z += Math.random() * 3 - 1.5; R.world.push(at, .5);
    this.party.sendTo(id, { t: 'in', ...R.full(), you: k, x: r2(at.x), z: r2(at.z) }); const p = { id, name: M.name, color: M.color, look: R.app.wear(M.look), raw: M.look }, b = R.join(p); if (k) R.dress(b, k); b.pos.copy(at); b.arrive(); this.out.push({ t: 'jn', p, k, x: r2(at.x), z: r2(at.z), by: undefined }); this.flush(); this.ids.add(id); R.announce(M.name + ' is here!', { color: M.color, time: 1.4 }); this.onChange?.();
  }
  /** somebody left the run; what they had is kept in case they come back */
  gone(id, key) { const R = this.run, b = R?.beans.get(id); this.ids.delete(id); this.wish.delete(id); if (!b) return; if (key) this.kept.set(key, { w: b.weapon.id, f: b.formId, up: { ...b.up }, count: { ...b.count } }); R.announce(b.name + ' left', { color: '#c7cbe8', time: 1.4 }); this.out.push({ t: 'lf', i: id }); R.leave(id); this.onChange?.(); }
}
export { FOES };
