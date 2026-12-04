// Your progress: coins, the weapons you own and use, your armor (the bag and what you wear), your bean,
// best Infinity waves, cleared dungeons and settings.
// Stored in this browser (and synced to your B10GAMES account when you are logged in).
import { TOUCH, clamp } from './engine.js';
import { WEAPONS, WMAX, wUpCost } from './weapons.js';
import { SLOTS, MAX_LVL, validItem, upCost, salvageValue } from './armor.js';

const KEY = 'bean-dungeons-v1';
export const COLORS = ['#5cc94a', '#e8523a', '#3a9ae8', '#f0b43a', '#b46bff', '#ff6fae', '#3fd6c6', '#f2f2f2', '#ff8a2a', '#8a6a4a'];
export const BAG = 150;     // pieces of armor you can keep

export class Save {
  constructor() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    const def = { v: 1, name: 'Bean' + (100 + ((Math.random() * 900) | 0)), color: COLORS[(Math.random() * 5) | 0], coins: 0, owned: ['basic'], wid: 'basic',
      best: {}, cleared: {}, map: 'crystal', mode: 'normal', diff: 'medium', stats: { kills: 0, runs: 0, wins: 0 }, armor: [], eq: [0, 0, 0, 0, 0], aid: 1, wlvl: {},
      settings: { q: TOUCH ? 'fast' : 'high', sfx: 0.8, music: 0.5, zoom: 21, hitstop: true, shake: true, nums: true } };
    this.d = Object.assign(def, d || {}); this.d.settings = Object.assign(def.settings, (d && d.settings) || {}); this.d.stats = Object.assign(def.stats, (d && d.stats) || {});
    if (!this.d.owned.includes('basic')) this.d.owned.unshift('basic');
    if (!WEAPONS[this.d.wid] || !this.d.owned.includes(this.d.wid)) this.d.wid = 'basic';
    // armor: only real pieces, each with its own id; you can only wear pieces you have, each in its own slot
    const seen = new Set(), D = this.d;
    D.armor = (Array.isArray(D.armor) ? D.armor : []).filter(it => validItem(it) && it.id > 0 && !seen.has(it.id) && seen.add(it.id))
      .map(it => ({ id: it.id | 0, set: it.set, slot: it.slot, rar: it.rar | 0, q: clamp(Math.round((+it.q || 1) * 100) / 100, 0.9, 1.1), lvl: clamp(it.lvl | 0, 0, MAX_LVL), n: it.n ? 1 : 0, t: +it.t || 0 }));
    D.aid = D.armor.reduce((m, a) => Math.max(m, a.id + 1), Math.max(1, D.aid | 0));
    const eq = Array.isArray(D.eq) ? D.eq : [];
    D.eq = SLOTS.map((s, i) => { const it = D.armor.find(a => a.id === (eq[i] | 0)); return it && it.slot === s ? it.id : 0; });
    // weapon levels: only for weapons you own, 0..WMAX
    const wl = D.wlvl && typeof D.wlvl === 'object' ? D.wlvl : {}; D.wlvl = {};
    for (const id of D.owned) { const l = clamp(wl[id] | 0, 0, WMAX); if (WEAPONS[id] && l > 0) D.wlvl[id] = l; }
    this.t = null; this.write();
  }
  get coins() { return this.d.coins; }
  get settings() { return this.d.settings; }
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) {} }
  // coins arrive often in a fight: write at most twice a second
  soon() { if (this.t) return; this.t = setTimeout(() => { this.t = null; this.write(); }, 500); }
  addCoins(n) { if (!(n > 0)) return; this.d.coins += Math.round(n); this.soon(); }
  owns(wid) { return this.d.owned.includes(wid); }
  buy(wid) { const W = WEAPONS[wid]; if (!W || this.owns(wid) || this.d.coins < W.price) return false; this.d.coins -= W.price; this.d.owned.push(wid); this.write(); return true; }
  equip(wid) { if (!this.owns(wid)) return false; this.d.wid = wid; this.write(); return true; }
  setBest(map, wave) { const old = this.d.best[map] || 0; if (wave > old) { this.d.best[map] = wave; this.write(); return { wave, isNew: true }; } return { wave: old, isNew: false }; }
  markCleared(map, diff) { this.d.cleared[map + '-' + diff] = true; this.d.stats.wins++; this.write(); }
  set(k, v) { this.d[k] = v; this.write(); }
  setting(k, v) { this.d.settings[k] = v; this.write(); }
  stat(k, n = 1) { this.d.stats[k] = (this.d.stats[k] || 0) + n; this.soon(); }
  // ---------- armor ----------
  get armor() { return this.d.armor; }
  item(id) { return id ? this.d.armor.find(a => a.id === id) || null : null; }
  equipped() { return SLOTS.map((s, i) => this.item(this.d.eq[i])); }
  isWorn(id) { return !!id && this.d.eq.includes(id); }
  get bagFull() { return this.d.armor.length >= BAG; }
  // a new piece goes into the bag (never onto your bean); null when the bag is full
  addArmor(it) {
    if (!validItem(it) || this.bagFull) return null;
    const x = { id: this.d.aid++, set: it.set, slot: it.slot, rar: it.rar | 0, q: clamp(Math.round((+it.q || 1) * 100) / 100, 0.9, 1.1), lvl: 0, n: 1, t: Date.now() };
    this.d.armor.push(x); this.write(); return x;
  }
  wear(id) { const it = this.item(id); if (!it) return false; this.d.eq[SLOTS.indexOf(it.slot)] = it.id; it.n = 0; this.write(); return true; }
  takeOff(slot) { const i = SLOTS.indexOf(slot); if (i < 0 || !this.d.eq[i]) return false; this.d.eq[i] = 0; this.write(); return true; }
  seen(id) { const it = this.item(id); if (it && it.n) { it.n = 0; this.soon(); } }
  get newCount() { let n = 0; for (const a of this.d.armor) if (a.n) n++; return n; }
  // melt a piece you don't wear into coins
  salvage(id) { const it = this.item(id); if (!it || this.isWorn(id)) return 0; const v = salvageValue(it); this.d.armor = this.d.armor.filter(a => a !== it); this.d.coins += v; this.write(); return v; }
  // ---------- weapon levels ----------
  wlvl(wid) { return this.d.wlvl[wid] | 0; }
  upgradeWeapon(wid) { const l = this.wlvl(wid); if (!this.owns(wid) || l >= WMAX) return false; const c = wUpCost(wid, l); if (this.d.coins < c) return false; this.d.coins -= c; this.d.wlvl[wid] = l + 1; this.write(); return true; }
  upgradeArmor(id) { const it = this.item(id); if (!it || it.lvl >= MAX_LVL) return false; const c = upCost(it); if (this.d.coins < c) return false; this.d.coins -= c; it.lvl++; this.write(); return true; }
}
