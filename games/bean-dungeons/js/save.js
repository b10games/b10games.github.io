// Your progress: coins, the weapons you own and use, your armor (the bag and what you wear), your bean,
// best Infinity waves, cleared dungeons, how far you got in the tutorial and settings.
// Stored in this browser (and synced to your B10GAMES account when you are logged in).
import { TOUCH, clamp } from './engine.js';
import { WEAPONS, WMAX, wUpCost } from './weapons.js';
import { SLOTS, RARITY, MAX_LVL, validItem, upCost, salvageValue, score, fusePlan, fuseBase } from './armor.js';
import { cleanCos, cosItem, cosKey } from './cosmetics.js';

const KEY = 'bean-dungeons-v1';
export const COLORS = ['#5cc94a', '#e8523a', '#3a9ae8', '#f0b43a', '#b46bff', '#ff6fae', '#3fd6c6', '#f2f2f2', '#ff8a2a', '#8a6a4a'];
export const BAG = 150;     // pieces of armor you can keep
// bean level: XP from your runs. xpNeed(l) = the XP from level l to l + 1
export const MAX_LEVEL = 50;
export const xpNeed = l => Math.round(150 + l * 45 + l * l * 3.5);
export const levelCoins = l => 100 + l * 50;      // coins for reaching level l
export function levelOf(xp) { let l = 1; xp = Math.max(0, Math.floor(+xp || 0)); while (l < MAX_LEVEL && xp >= xpNeed(l)) { xp -= xpNeed(l); l++; } return { lvl: l, xp, need: l < MAX_LEVEL ? xpNeed(l) : 0 }; }

export class Save {
  constructor() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    const def = { v: 1, name: 'Bean' + (100 + ((Math.random() * 900) | 0)), color: COLORS[(Math.random() * 5) | 0], coins: 0, owned: ['basic'], wid: 'basic',
      best: {}, cleared: {}, map: 'crystal', mode: 'normal', diff: 'medium', stats: { kills: 0, runs: 0, wins: 0, bosses: 0, golden: 0, revives: 0, deaths: 0, waves: 0, coins: 0, armor: 0, time: 0, maxKills: 0, ults: 0, secrets: 0, chests: 0 }, armor: [], eq: [0, 0, 0, 0, 0], aid: 1, wlvl: {}, tut: { tour: 0, hints: 1, seen: {} }, story: { seen: [], open: {}, won: 0, first: {} },
      settings: { q: TOUCH ? 'fast' : 'high', sfx: 0.8, music: 0.5, zoom: 21, hitstop: true, shake: true, nums: true } };
    this.d = Object.assign(def, d || {}); this.d.settings = Object.assign(def.settings, (d && d.settings) || {}); this.d.stats = Object.assign(def.stats, (d && d.stats) || {});
    if (!this.d.owned.includes('basic')) this.d.owned.unshift('basic');
    if (!WEAPONS[this.d.wid] || !this.d.owned.includes(this.d.wid)) this.d.wid = 'basic';
    // armor: only real pieces, each with its own id; you can only wear pieces you have, each in its own slot
    const seen = new Set(), D = this.d;
    D.armor = (Array.isArray(D.armor) ? D.armor : []).filter(it => validItem(it) && it.id > 0 && !seen.has(it.id) && seen.add(it.id))
      .map(it => ({ id: it.id | 0, set: it.set, slot: it.slot, rar: it.rar | 0, q: clamp(Math.round((+it.q || 1) * 100) / 100, 0.9, 1.1), lvl: clamp(it.lvl | 0, 0, MAX_LVL), n: it.n ? 1 : 0, t: +it.t || 0 }));
    D.aid = D.armor.reduce((m, a) => Math.max(m, a.id + 1), Math.max(1, D.aid | 0));
    // auto-sell: for every rarity, the slots whose new pieces are sold the moment you find them (keep: never one that beats what you wear)
    const as = Array.isArray(D.as) ? D.as : []; D.as = RARITY.map((_, r) => clamp(as[r] | 0, 0, 31)); D.asKeep = D.asKeep !== false && D.asKeep !== 0;
    const eq = Array.isArray(D.eq) ? D.eq : [];
    D.eq = SLOTS.map((s, i) => { const it = D.armor.find(a => a.id === (eq[i] | 0)); return it && it.slot === s ? it.id : 0; });
    // weapon levels: only for weapons you own, 0..WMAX
    const wl = D.wlvl && typeof D.wlvl === 'object' ? D.wlvl : {}; D.wlvl = {};
    for (const id of D.owned) { const l = clamp(wl[id] | 0, 0, WMAX); if (WEAPONS[id] && l > 0) D.wlvl[id] = l; }
    // the wardrobe: what you bought ("hat:party") and what you wear; level rewards are yours once your bean is that level
    D.xp = Math.max(0, Math.floor(+D.xp || 0));
    // Boss Rush: the most bosses you beat in one go, per dungeon
    const ru = D.rush && typeof D.rush === 'object' ? D.rush : {}; D.rush = {}; for (const id in ru) { const n = clamp(ru[id] | 0, 0, 10); if (n > 0 && /^[a-z]+$/.test(id)) D.rush[id] = n; }
    for (const k in D.stats) D.stats[k] = Math.max(0, Math.floor(+D.stats[k] || 0));
    const wr = D.wruns && typeof D.wruns === 'object' ? D.wruns : {}; D.wruns = {}; for (const id in wr) if (WEAPONS[id] && wr[id] > 0) D.wruns[id] = Math.floor(wr[id]);
    // the story: films you have seen, chapters opened by beating a dungeon, Final Battle wins (and on which difficulties)
    const so = D.story && typeof D.story === 'object' ? D.story : {};
    D.story = { seen: (Array.isArray(so.seen) ? so.seen : []).filter((k, i, A) => typeof k === 'string' && /^[a-z]+$/.test(k) && A.indexOf(k) === i), open: {}, won: Math.max(0, Math.floor(+so.won || 0)), first: {} };
    for (const k in (so.open && typeof so.open === 'object' ? so.open : {})) if (/^[a-z]+$/.test(k) && so.open[k]) D.story.open[k] = 1;
    for (const k of ['easy', 'medium', 'hard']) if (so.first && so.first[k]) D.story.first[k] = 1;
    D.cosOwn = (Array.isArray(D.cosOwn) ? D.cosOwn : []).filter((k, i, A) => { if (typeof k !== 'string' || A.indexOf(k) !== i) return false; const [kind, id] = k.split(':'), it = cosItem(kind, id); return !!it && !it.lvl && !it.story; });
    D.cos = cleanCos(D.cos);
    for (const kind of ['hat', 'back', 'pat', 'wsk']) { const k = cosKey(kind); if (D.cos[k] && !this.ownsCos(kind, D.cos[k])) D.cos[k] = ''; }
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
  setRush(map, n) { const old = this.d.rush[map] || 0; n = clamp(n | 0, 0, 10); if (n > old) { this.d.rush[map] = n; this.write(); return { n, isNew: true }; } return { n: old, isNew: false }; }
  markCleared(map, diff) { this.d.cleared[map + '-' + diff] = true; this.d.stats.wins++; this.write(); }
  // ---------- the story ----------
  storySeen(id) { const S = this.d.story; if (!S.seen.includes(id)) { S.seen.push(id); this.write(); } }
  storyOpenMap(map) { const S = this.d.story; if (S.open[map]) return false; S.open[map] = 1; this.write(); return true; }
  finalWon(diff) { const S = this.d.story, first = !S.first[diff]; S.won++; S.first[diff] = 1; this.write(); return first; }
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
  // sell many pieces at once (never one you wear): how many and the coins they were worth
  sellMany(ids) {
    const pick = new Set(ids), out = { n: 0, v: 0 };
    this.d.armor = this.d.armor.filter(a => { if (!pick.has(a.id) || this.isWorn(a.id)) return true; out.n++; out.v += salvageValue(a); return false; });
    if (out.n) { this.d.coins += out.v; this.write(); }
    return out;
  }
  // ---------- auto-sell ----------
  autoOn(rar, slot) { return !!((this.d.as[rar] >> SLOTS.indexOf(slot)) & 1); }
  setAuto(rar, slot, on) { const b = 1 << SLOTS.indexOf(slot); this.d.as[rar] = on ? this.d.as[rar] | b : this.d.as[rar] & ~b; this.write(); }
  get autoAny() { return this.d.as.some(Boolean); }
  beatsWorn(it) { const w = this.item(this.d.eq[SLOTS.indexOf(it.slot)]); return !w || score(it) > score(w); }
  autoSells(it) { return !!it && this.autoOn(it.rar | 0, it.slot) && !(this.d.asKeep && this.beatsWorn(it)); }
  // the pieces in your bag the rules would sell now (never worn or upgraded ones)
  autoMatches() { return this.d.armor.filter(a => !this.isWorn(a.id) && !a.lvl && this.autoSells(a)); }
  // the strongest piece you have for every slot (what you wear wins a tie), and putting all of it on
  best() {
    return SLOTS.map((slot, i) => {
      let b = null, bs = -1;
      for (const a of this.d.armor) { if (a.slot !== slot) continue; const s = score(a) + (a.id === this.d.eq[i] ? 1e-6 : 0); if (s > bs) { b = a; bs = s; } }
      return b;
    });
  }
  get betterCount() { return this.best().filter((it, i) => it && this.d.eq[i] !== it.id).length; }
  equipBest() {
    const B = this.best(), changed = [];
    B.forEach((it, i) => { if (it && this.d.eq[i] !== it.id) { this.d.eq[i] = it.id; it.n = 0; changed.push(it); } });
    if (changed.length) this.write();
    return changed;
  }
  // ---------- fusion (rules in armor.js) ----------
  fusePlan(id) { return fusePlan(this.d.armor, this.d.eq, this.item(id)); }
  fuseGroupPlan(slot, rar) { return fusePlan(this.d.armor, this.d.eq, fuseBase(this.d.armor, this.d.eq, slot, rar)); }
  // fuse a piece with the weakest others of its kind; the new piece replaces it on your bean if you wore it
  fuse(id) {
    const P = this.fusePlan(id); if (!P || !P.ok) return null;
    const [list, x] = fuseApply(this.d.armor, this.d.eq, P, this.d.aid++);
    this.d.armor = list; this.write(); return x;
  }
  // fuse everything that can be fused, Common first, so new pieces can fuse on (dry: only work out what would happen).
  // Returns the number of fusions, the new pieces that are left at the end and the pieces that were used up.
  fuseAll(dry) {
    const eq = dry ? this.d.eq.slice() : this.d.eq, before = this.d.armor; let list = before, aid = this.d.aid, n = 0;
    for (let r = 0; r < 4; r++) for (const slot of SLOTS) for (let guard = 0; guard < 200; guard++) {
      const P = fusePlan(list, eq, fuseBase(list, eq, slot, r)); if (!P || !P.ok) break;
      let x; [list, x] = fuseApply(list, eq, P, aid++); x.n = eq.includes(x.id) ? 0 : 1; n++;
    }
    const keep = new Set(before), made = list.filter(a => !keep.has(a)), left = new Set(list), gone = before.filter(a => !left.has(a));
    if (!dry && n) { this.d.armor = list; this.d.aid = aid; this.write(); }
    return { n, made, gone };
  }
  // ---------- bean level and the wardrobe ----------
  get level() { return levelOf(this.d.xp).lvl; }
  // XP from a run: what happened, for the results screen (the levels you reached and the coins they gave)
  addXp(n) {
    n = Math.max(0, Math.round(+n || 0)); const from = levelOf(this.d.xp); this.d.xp += n; const to = levelOf(this.d.xp), ups = []; let coins = 0;
    for (let l = from.lvl + 1; l <= to.lvl; l++) { ups.push(l); coins += levelCoins(l); }
    this.d.coins += coins; this.write(); return { gain: n, from, to, ups, coins };
  }
  ownsCos(kind, id) { const it = cosItem(kind, id); return !!it && (it.story ? (this.d.story.won | 0) > 0 : it.lvl ? this.level >= it.lvl : this.d.cosOwn.includes(kind + ':' + id)); }
  buyCos(kind, id) { const it = cosItem(kind, id); if (!it || it.lvl || it.story || this.ownsCos(kind, id) || this.d.coins < it.price) return false; this.d.coins -= it.price; this.d.cosOwn.push(kind + ':' + id); this.write(); return true; }
  wearCos(kind, id) { const k = cosKey(kind); if (!k || (id && !this.ownsCos(kind, id))) return false; this.d.cos[k] = id || ''; this.write(); return true; }
  hideArmor(on) { this.d.cos.x = on ? 1 : 0; this.write(); }
  // ---------- weapon levels ----------
  wlvl(wid) { return this.d.wlvl[wid] | 0; }
  upgradeWeapon(wid) { const l = this.wlvl(wid); if (!this.owns(wid) || l >= WMAX) return false; const c = wUpCost(wid, l); if (this.d.coins < c) return false; this.d.coins -= c; this.d.wlvl[wid] = l + 1; this.write(); return true; }
  upgradeArmor(id) { const it = this.item(id); if (!it || it.lvl >= MAX_LVL) return false; const c = upCost(it); if (this.d.coins < c) return false; this.d.coins -= c; it.lvl++; this.write(); return true; }
}
// a fusion done on a bag (list) and the worn ids (eq, changed in place): returns the new bag and the new piece
function fuseApply(list, eq, P, id) {
  const gone = new Set([P.base, ...P.use]), x = { id, ...P.out, n: 0, t: Date.now() };
  const i = eq.indexOf(P.base.id); if (i >= 0) eq[i] = id;
  return [list.filter(a => !gone.has(a)).concat(x), x];
}
