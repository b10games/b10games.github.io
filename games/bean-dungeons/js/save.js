// Your progress: coins, the weapons you own and use, your bean, best Infinity waves, cleared dungeons and settings.
// Stored in this browser (and synced to your B10GAMES account when you are logged in).
import { TOUCH } from './engine.js';
import { WEAPONS } from './weapons.js';

const KEY = 'bean-dungeons-v1';
export const COLORS = ['#5cc94a', '#e8523a', '#3a9ae8', '#f0b43a', '#b46bff', '#ff6fae', '#3fd6c6', '#f2f2f2', '#ff8a2a', '#8a6a4a'];

export class Save {
  constructor() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    const def = { v: 1, name: 'Bean' + (100 + ((Math.random() * 900) | 0)), color: COLORS[(Math.random() * 5) | 0], coins: 0, owned: ['basic'], wid: 'basic',
      best: {}, cleared: {}, map: 'crystal', mode: 'normal', diff: 'medium', stats: { kills: 0, runs: 0, wins: 0 },
      settings: { q: TOUCH ? 'fast' : 'high', sfx: 0.8, music: 0.5, zoom: 21, hitstop: true, shake: true, nums: true } };
    this.d = Object.assign(def, d || {}); this.d.settings = Object.assign(def.settings, (d && d.settings) || {}); this.d.stats = Object.assign(def.stats, (d && d.stats) || {});
    if (!this.d.owned.includes('basic')) this.d.owned.unshift('basic');
    if (!WEAPONS[this.d.wid] || !this.d.owned.includes(this.d.wid)) this.d.wid = 'basic';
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
}
