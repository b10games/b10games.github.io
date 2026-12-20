// Your progress: coins, the weapons you own and use, your armor (the bag and what you wear), your bean,
// best Infinity waves, cleared dungeons, how far you got in the tutorial and settings.
// Stored in this browser (and synced to your B10GAMES account when you are logged in).
import { TOUCH, clamp } from './engine.js';
import { WEAPONS, WMAX, wUpCost, wRuneSlots } from './weapons.js';
import { SLOTS, SETS, RARITY, MAX_LVL, MAX_RAR, validItem, upCostNow, salvageValue, score, fusePlan, fuseBase, dustOf, feedXp, addXp, xpPreview, spent,
  REROLL, reforgeCost, RUNES, RUNE_MAKE, RUNE_UP, runeOf, lookOf, BOON_MAX } from './armor.js';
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
    // armor: only real pieces, each with its own id; you can only wear pieces you have, each in its own slot.
    // Runes only go in weapons now: runes that sat in a piece of armor go back into your rune bag (back)
    const seen = new Set(), D = this.d, back = [];
    D.armor = (Array.isArray(D.armor) ? D.armor : []).filter(it => validItem(it) && it.id > 0 && !seen.has(it.id) && seen.add(it.id))
      .map(it => { for (const c of (Array.isArray(it.rn) ? it.rn : []).slice(0, 3)) if (typeof c === 'string' && runeOf(c)) back.push(c);
        return { id: it.id | 0, set: it.set, slot: it.slot, rar: it.rar | 0, q: clamp(Math.round((+it.q || 1) * 100) / 100, 0.9, 1.1), lvl: clamp(it.lvl | 0, 0, MAX_LVL), n: it.n ? 1 : 0, t: +it.t || 0,
          lk: it.lk ? 1 : 0, xp: (it.lvl | 0) >= MAX_LVL ? 0 : Math.max(0, Math.floor(+it.xp || 0)), lo: lookOf(it.lo) ? it.lo | 0 : 0 }; });
    D.aid = D.armor.reduce((m, a) => Math.max(m, a.id + 1), Math.max(1, D.aid | 0));
    // stardust, loose runes, the looks you have found (per slot and set: the best rarity + 1), 3 saved armor sets,
    // the pieces you offered for your next run, your trophy shelf and a smith's quality roll that waits for "keep"
    D.dust = Math.max(0, Math.floor(+D.dust || 0));
    const rb = D.runes && typeof D.runes === 'object' ? D.runes : {}; D.runes = {}; for (const k in rb) { const n = Math.floor(+rb[k] || 0); if (runeOf(k) && n > 0) D.runes[k] = Math.min(999, n); }
    for (const c of back) D.runes[c] = Math.min(999, (D.runes[c] | 0) + 1);
    D.rnBack = Math.max(0, Math.floor(+D.rnBack || 0)) + back.length;     // how many came out of your armor (a note says so once)
    const lk = D.looks && typeof D.looks === 'object' ? D.looks : {}; D.looks = {};
    for (const s of SLOTS) D.looks[s] = SETS.map((_, i) => clamp((Array.isArray(lk[s]) ? lk[s][i] : 0) | 0, 0, MAX_RAR + 1));
    for (const a of D.armor) this.seeLook(a, true);
    const kits = Array.isArray(D.kits) ? D.kits : [];
    D.kits = [0, 1, 2].map(i => { const k = kits[i]; if (!k || !Array.isArray(k.eq)) return null; return { eq: SLOTS.map((s, j) => { const id = k.eq[j] | 0; if (id <= 0) return id < 0 ? -1 : 0; const it = D.armor.find(a => a.id === id); return it && it.slot === s ? it.id : -1; }) }; });
    D.boons = (Array.isArray(D.boons) ? D.boons : []).filter(b => Array.isArray(b) && SLOTS[b[0] | 0] && (b[1] | 0) >= 0 && (b[1] | 0) <= MAX_RAR).slice(0, BOON_MAX).map(b => [b[0] | 0, b[1] | 0]);
    D.tro = (Array.isArray(D.tro) ? D.tro : []).map(x => x | 0).filter((id, i, A) => id > 0 && A.indexOf(id) === i && D.armor.some(a => a.id === id)).slice(0, 3);
    D.roll = D.roll && D.armor.some(a => a.id === (D.roll.id | 0)) && D.roll.q >= 90 && D.roll.q <= 110 ? { id: D.roll.id | 0, q: D.roll.q | 0 } : null;
    // auto-sell: for every rarity, the slots whose new pieces are sold the moment you find them (keep: never one that beats what you wear)
    const as = Array.isArray(D.as) ? D.as : []; D.as = RARITY.map((_, r) => clamp(as[r] | 0, 0, 31)); D.asKeep = D.asKeep !== false && D.asKeep !== 0;
    const eq = Array.isArray(D.eq) ? D.eq : [];
    D.eq = SLOTS.map((s, i) => { const it = D.armor.find(a => a.id === (eq[i] | 0)); return it && it.slot === s ? it.id : 0; });
    // weapon levels: only for weapons you own, 0..WMAX
    const wl = D.wlvl && typeof D.wlvl === 'object' ? D.wlvl : {}; D.wlvl = {};
    for (const id of D.owned) { const l = clamp(wl[id] | 0, 0, WMAX); if (WEAPONS[id] && l > 0) D.wlvl[id] = l; }
    // weapon runes: every weapon keeps its own, in 4 slots + 1 per evolved ability; runes without a slot go back into the bag
    const wn = D.wrn && typeof D.wrn === 'object' ? D.wrn : {}; D.wrn = {};
    for (const id in wn) {
      const L = (Array.isArray(wn[id]) ? wn[id] : []).filter(c => typeof c === 'string' && runeOf(c)), keep = WEAPONS[id] && D.owned.includes(id) ? L.slice(0, wRuneSlots(D.wlvl[id] | 0)) : [];
      if (keep.length) D.wrn[id] = keep; for (const c of L.slice(keep.length)) D.runes[c] = Math.min(999, (D.runes[c] | 0) + 1);
    }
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
    // a solo run you left, to go on with from the lobby (CONTINUE RUN); see Game.runRecord
    const C = D.cont; D.cont = C && typeof C === 'object' && C.v === 1 && C.cfg && typeof C.cfg === 'object' && typeof C.cfg.map === 'string' && C.mods && typeof C.mods === 'object' ? C : null;
    this.t = null; this.write();
  }
  get coins() { return this.d.coins; }
  get settings() { return this.d.settings; }
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) {} }
  // coins arrive often in a fight: write at most twice a second
  soon() { if (this.t) return; this.t = setTimeout(() => { this.t = null; this.write(); }, 500); }
  // a fixed random key for this browser: your party's leader knows you by it when you left a run and come back (after a reload too)
  pkey() { if (typeof this.d.pkey !== 'string' || !/^[a-z0-9]{6,20}$/.test(this.d.pkey)) { this.d.pkey = (Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, '').slice(0, 16) || 'k' + Date.now().toString(36); this.write(); } return this.d.pkey; }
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
    const x = { id: this.d.aid++, set: it.set, slot: it.slot, rar: it.rar | 0, q: clamp(Math.round((+it.q || 1) * 100) / 100, 0.9, 1.1), lvl: 0, n: 1, t: Date.now(), lk: 0, xp: 0, lo: 0 };
    this.d.armor.push(x); this.seeLook(x, true); this.write(); return x;
  }
  wear(id) { const it = this.item(id); if (!it) return false; this.d.eq[SLOTS.indexOf(it.slot)] = it.id; it.n = 0; this.write(); return true; }
  takeOff(slot) { const i = SLOTS.indexOf(slot); if (i < 0 || !this.d.eq[i]) return false; this.d.eq[i] = 0; this.write(); return true; }
  seen(id) { const it = this.item(id); if (it && it.n) { it.n = 0; this.soon(); } }
  get newCount() { let n = 0; for (const a of this.d.armor) if (a.n) n++; return n; }
  // ---------- what may happen to a piece ----------
  onShelf(id) { return !!id && this.d.tro.includes(id); }
  inKit(id) { return id > 0 && this.d.kits.some(k => k && k.eq.includes(id)); }
  // guarded: never sold, fed, traded, offered, given away or used up by fusing (worn, locked or on your trophy shelf)
  guarded(it) { return !!it && (this.isWorn(it.id) || !!it.lk || this.onShelf(it.id)); }
  // kept: also left out when a whole group is picked (upgraded pieces and pieces in a saved set)
  kept(it) { return this.guarded(it) || it.lvl > 0 || it.xp > 0 || this.inKit(it.id); }
  lock(id, on) { const it = this.item(id); if (!it) return false; it.lk = on ? 1 : 0; this.write(); return true; }
  // the weakest pieces nothing keeps (for Mungo's trade and the rune forge)
  weakest(n) { return this.d.armor.filter(a => !this.kept(a)).sort((a, b) => score(a) - score(b) || a.id - b.id).slice(0, n); }
  // take pieces out of the bag: they leave your saved sets and the shelf
  drop(list) {
    const gone = new Set(list); if (!gone.size) return;
    this.d.armor = this.d.armor.filter(a => !gone.has(a));
    const ids = new Set([...gone].map(a => a.id));
    for (const k of this.d.kits) if (k) k.eq = k.eq.map(id => ids.has(id) ? -1 : id);
    this.d.tro = this.d.tro.filter(id => !ids.has(id));
    if (this.d.roll && ids.has(this.d.roll.id)) this.d.roll = null;
  }
  addDust(n) { if (n > 0) { this.d.dust += Math.round(n); this.soon(); } }
  // melt a piece you don't wear into coins (and stardust)
  salvage(id) { const it = this.item(id); if (!it || this.guarded(it)) return 0; const v = salvageValue(it); this.drop([it]); this.d.coins += v; this.d.dust += dustOf(it); this.write(); return v; }
  // sell many pieces at once (never a guarded one): how many, the coins and the stardust they were worth
  sellMany(ids) {
    const pick = new Set(ids), out = { n: 0, v: 0, d: 0 }, L = this.d.armor.filter(a => pick.has(a.id) && !this.guarded(a));
    for (const a of L) { out.n++; out.v += salvageValue(a); out.d += dustOf(a); }
    if (out.n) { this.drop(L); this.d.coins += out.v; this.d.dust += out.d; this.write(); }
    return out;
  }
  // ---------- feeding: old pieces become XP for another piece ----------
  feedPlan(id, ids) { const it = this.item(id); if (!it) return null; const L = (ids || []).map(x => this.item(x)).filter(a => a && a !== it && !this.guarded(a)); const xp = L.reduce((s, a) => s + feedXp(a), 0); return { it, L, xp, pv: xpPreview(it, xp) }; }
  feed(id, ids) { const P = this.feedPlan(id, ids); if (!P || !P.L.length || P.it.lvl >= MAX_LVL) return null; this.drop(P.L); const up = addXp(P.it, P.xp); this.write(); return { n: P.L.length, xp: P.xp, up, lvl: P.it.lvl }; }
  // ---------- moving levels: what an old piece cost goes to another piece ----------
  movePlan(fromId, toId) { const a = this.item(fromId), b = this.item(toId); if (!a || !b || a === b) return null; const xp = spent(a); if (xp <= 0) return null; return { a, b, xp, pv: xpPreview(b, xp) }; }
  moveLevels(fromId, toId) { const P = this.movePlan(fromId, toId); if (!P || P.b.lvl >= MAX_LVL) return null; P.a.lvl = 0; P.a.xp = 0; const up = addXp(P.b, P.xp); this.write(); return { up, lvl: P.b.lvl, xp: P.xp }; }
  // ---------- the smith ----------
  knowsSet(set) { const i = SETS.indexOf(set); return i >= 0 && SLOTS.some(s => this.d.looks[s][i] > 0); }
  rollQuality(id) { const it = this.item(id); if (!it || this.d.roll) return null; const c = REROLL[it.rar]; if (this.d.dust < c) return null; this.d.dust -= c; const q = 90 + ((Math.random() * 21) | 0); this.d.roll = { id, q }; this.write(); return q; }
  keepRoll(keepNew) { const R = this.d.roll; if (!R) return false; const it = this.item(R.id); if (it && keepNew) it.q = R.q / 100; this.d.roll = null; this.write(); return true; }
  reforge(id, set) { const it = this.item(id); if (!it || !SETS.includes(set) || set === it.set || !this.knowsSet(set)) return false; const c = reforgeCost(it, set); if (this.d.dust < c) return false; this.d.dust -= c; it.set = set; this.seeLook(it); this.write(); return true; }
  // ---------- runes ----------
  runeCount(c) { return this.d.runes[c] | 0; }
  makeRune(kind, ids) {
    if (!RUNES[kind]) return null; const L = [...new Set(ids || [])].map(x => this.item(x)).filter(a => a && !this.guarded(a)); if (L.length !== RUNE_MAKE) return null;
    this.drop(L); const c = kind + '1'; this.d.runes[c] = (this.d.runes[c] | 0) + 1; this.write(); return c;
  }
  upRune(c) {
    const R = runeOf(c); if (!R || R.tier >= 3 || this.runeCount(c) < 3) return null; const cost = RUNE_UP[R.tier]; if (this.d.dust < cost) return null;
    this.d.dust -= cost; this.d.runes[c] -= 3; if (!this.d.runes[c]) delete this.d.runes[c]; const n = R.kind + (R.tier + 1); this.d.runes[n] = (this.d.runes[n] | 0) + 1; this.write(); return n;
  }
  // ---------- looks ----------
  seeLook(it, quiet) { const i = SETS.indexOf(it.set), L = this.d.looks && this.d.looks[it.slot]; if (!L || i < 0 || L[i] >= it.rar + 1) return false; L[i] = it.rar + 1; if (!quiet) this.soon(); return true; }
  lookOpen(slot, set, rar) { const L = this.d.looks[slot], i = SETS.indexOf(set); return !!L && i >= 0 && L[i] >= rar + 1; }
  setLook(id, code) {
    const it = this.item(id); if (!it) return false; const L = lookOf(code);
    if (!L || (L.set === it.set && L.rar === it.rar)) code = 0; else if (!this.lookOpen(it.slot, L.set, L.rar)) return false;
    it.lo = code | 0; this.write(); return true;
  }
  // ---------- saved armor sets ----------
  saveKit(i) { if (!(i >= 0 && i < 3)) return false; this.d.kits[i] = { eq: this.d.eq.slice() }; this.write(); return true; }
  clearKit(i) { if (!(i >= 0 && i < 3)) return false; this.d.kits[i] = null; this.write(); return true; }
  kitOn(i) { const k = this.d.kits[i]; return !!k && k.eq.some(id => id > 0) && k.eq.every((id, j) => id < 0 || id === this.d.eq[j]); }
  wearKit(i) {
    const k = this.d.kits[i]; if (!k) return null; let miss = 0; const ch = [];
    k.eq.forEach((id, j) => {
      if (id < 0) { miss++; return; }
      if (id === 0) { if (this.d.eq[j]) { this.d.eq[j] = 0; ch.push(null); } return; }
      const it = this.item(id); if (!it || it.slot !== SLOTS[j]) { miss++; return; }
      if (this.d.eq[j] !== id) { this.d.eq[j] = id; it.n = 0; ch.push(it); }
    });
    this.write(); return { ch, miss };
  }
  // ---------- offerings for your next run ----------
  offer(id) { const it = this.item(id); if (!it || this.guarded(it) || this.d.boons.length >= BOON_MAX) return null; const b = [SLOTS.indexOf(it.slot), it.rar]; this.drop([it]); this.d.boons.push(b); this.write(); return b; }
  takeBoons() { const b = this.d.boons; if (b.length) { this.d.boons = []; this.write(); } return b; }
  // ---------- the trophy shelf (up to 3 pieces; they are locked while they stand there) ----------
  shelf(id, on) {
    const it = this.item(id); if (!it) return false; const T = this.d.tro;
    if (on) { if (T.includes(id)) return true; if (T.length >= 3) return false; T.push(id); it.lk = 1; } else this.d.tro = T.filter(x => x !== id);
    this.write(); return true;
  }
  trophies() { return this.d.tro.map(id => this.item(id)).filter(Boolean); }
  // ---------- gifts in a party ----------
  // give a piece away: the record that goes to your friend (its runes stay with you)
  giveOut(id) { const it = this.item(id); if (!it || this.guarded(it)) return null; const rec = { set: it.set, slot: it.slot, rar: it.rar, q: it.q, lvl: it.lvl | 0, xp: it.xp | 0, lo: it.lo | 0 }; this.drop([it]); this.write(); return rec; }
  // a piece from a friend (or one that comes back): into your bag; null when the bag is full
  receive(rec, back) {
    if (!validItem(rec) || (this.bagFull && !back)) return null;   // a gift that comes back always fits (it was in this bag a moment ago)
    const lvl = clamp(rec.lvl | 0, 0, MAX_LVL), x = { id: this.d.aid++, set: rec.set, slot: rec.slot, rar: clamp(rec.rar | 0, 0, MAX_RAR), q: clamp(Math.round((+rec.q || 1) * 100) / 100, 0.9, 1.1), lvl,
      xp: lvl >= MAX_LVL ? 0 : clamp(rec.xp | 0, 0, 1e6), lo: lookOf(rec.lo) ? rec.lo | 0 : 0, lk: 0, n: 1, t: Date.now() };
    this.d.armor.push(x); this.seeLook(x, true); this.write(); return x;
  }
  // ---------- Mungo's trade: 10 old pieces for a mystery chest ----------
  trade(ids) { const L = (ids || []).map(x => this.item(x)).filter(a => a && !this.kept(a)); if (!L.length || L.length < ids.length) return false; this.drop(L); this.write(); return true; }
  // ---------- auto-sell ----------
  autoOn(rar, slot) { return !!((this.d.as[rar] >> SLOTS.indexOf(slot)) & 1); }
  setAuto(rar, slot, on) { const b = 1 << SLOTS.indexOf(slot); this.d.as[rar] = on ? this.d.as[rar] | b : this.d.as[rar] & ~b; this.write(); }
  get autoAny() { return this.d.as.some(Boolean); }
  beatsWorn(it) { const w = this.item(this.d.eq[SLOTS.indexOf(it.slot)]); return !w || score(it) > score(w); }
  autoSells(it) { return !!it && this.autoOn(clamp(it.rar | 0, 0, MAX_RAR), it.slot) && !(this.d.asKeep && this.beatsWorn(it)); }
  // the pieces in your bag the rules would sell now (never worn, locked, upgraded, runed or saved ones)
  autoMatches() { return this.d.armor.filter(a => !this.kept(a) && this.autoSells(a)); }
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
  // pieces that are never used up by fusing others (the piece you fuse yourself can be one of them)
  get fuseGuard() { return a => !!a.lk || this.onShelf(a.id) || this.inKit(a.id); }
  fusePlan(id) { return fusePlan(this.d.armor, this.d.eq, this.item(id), this.fuseGuard); }
  fuseGroupPlan(slot, rar) { const g = this.fuseGuard; return fusePlan(this.d.armor, this.d.eq, fuseBase(this.d.armor, this.d.eq, slot, rar, g), g); }
  // after a fusion: saved sets and the shelf point at the new piece
  fuseBook(P, x) {
    const used = new Set(P.use.map(a => a.id)), b = P.base.id;
    for (const k of this.d.kits) if (k) k.eq = k.eq.map(id => id === b ? x.id : used.has(id) ? -1 : id);
    this.d.tro = this.d.tro.map(id => id === b ? x.id : id).filter(id => !used.has(id));
    if (this.d.roll && (used.has(this.d.roll.id) || this.d.roll.id === b)) this.d.roll = null;
    this.seeLook(x, true);
  }
  // fuse a piece with the weakest others of its kind; the new piece replaces it on your bean if you wore it
  fuse(id) {
    const P = this.fusePlan(id); if (!P || !P.ok) return null;
    const [list, x] = fuseApply(this.d.armor, this.d.eq, P, this.d.aid++);
    this.fuseBook(P, x); this.d.armor = list; this.write(); return x;
  }
  // fuse everything that can be fused, Common first, so new pieces can fuse on (dry: only work out what would happen).
  // Returns the number of fusions, the new pieces that are left at the end and the pieces that were used up.
  fuseAll(dry) {
    const eq = dry ? this.d.eq.slice() : this.d.eq, before = this.d.armor, G = this.fuseGuard, book = []; let list = before, aid = this.d.aid, n = 0;
    for (let r = 0; r < MAX_RAR; r++) for (const slot of SLOTS) for (let guard = 0; guard < 200; guard++) {
      const P = fusePlan(list, eq, fuseBase(list, eq, slot, r, G), G); if (!P || !P.ok) break;
      let x; [list, x] = fuseApply(list, eq, P, aid++); x.n = eq.includes(x.id) ? 0 : 1; n++; book.push([P, x]);
    }
    if (!dry) for (const [P, x] of book) this.fuseBook(P, x);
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
  // ---------- CONTINUE RUN: your solo run, saved when you leave it (or the page goes away) ----------
  cont() { return this.d.cont || null; }
  setCont(R) { if (!R || typeof R !== 'object') return; this.d.cont = R; this.write(); }
  clearCont() { if (!this.d.cont) return; this.d.cont = null; this.write(); }
  // a run's XP and stats (see Game.bankData): the stats page, how often you played each weapon, then the XP (and level-ups)
  bankRun(B, kills) {
    if (!B || typeof B !== 'object') return null;
    const st = this.d.stats, S = B.st && typeof B.st === 'object' ? B.st : {}, n = v => Math.max(0, Math.floor(+v || 0));
    for (const k of ['bosses', 'golden', 'revives', 'deaths', 'ults', 'secrets', 'chests', 'waves', 'coins', 'armor', 'time']) st[k] = (st[k] || 0) + n(S[k]);
    st.maxKills = Math.max(st.maxKills || 0, n(B.max));
    if (kills) st.kills = (st.kills || 0) + n(B.kills);
    if (typeof B.wid === 'string' && WEAPONS[B.wid]) this.d.wruns[B.wid] = (this.d.wruns[B.wid] | 0) + 1;
    return this.addXp(n(B.xp));
  }
  ownsCos(kind, id) { const it = cosItem(kind, id); return !!it && (it.story ? (this.d.story.won | 0) > 0 : it.lvl ? this.level >= it.lvl : this.d.cosOwn.includes(kind + ':' + id)); }
  buyCos(kind, id) { const it = cosItem(kind, id); if (!it || it.lvl || it.story || this.ownsCos(kind, id) || this.d.coins < it.price) return false; this.d.coins -= it.price; this.d.cosOwn.push(kind + ':' + id); this.write(); return true; }
  wearCos(kind, id) { const k = cosKey(kind); if (!k || (id && !this.ownsCos(kind, id))) return false; this.d.cos[k] = id || ''; this.write(); return true; }
  hideArmor(on) { this.d.cos.x = on ? 1 : 0; this.write(); }
  // ---------- weapon levels ----------
  wlvl(wid) { return this.d.wlvl[wid] | 0; }
  // ---------- weapon runes: each weapon keeps its own (4 slots, +1 for every evolved ability) ----------
  wRunes(wid) { return (this.d.wrn[wid] || []).slice(); }
  wSlots(wid) { return wRuneSlots(this.wlvl(wid)); }
  wSocket(wid, c) {
    if (!this.owns(wid) || !runeOf(c) || this.runeCount(c) < 1) return false; const L = this.d.wrn[wid] || []; if (L.length >= this.wSlots(wid)) return false;
    L.push(c); this.d.wrn[wid] = L; this.d.runes[c]--; if (!this.d.runes[c]) delete this.d.runes[c]; this.write(); return true;
  }
  wUnsocket(wid, i) { const L = this.d.wrn[wid]; if (!L || !L[i]) return null; const c = L.splice(i, 1)[0]; if (!L.length) delete this.d.wrn[wid]; this.d.runes[c] = Math.min(999, (this.d.runes[c] | 0) + 1); this.write(); return c; }
  upgradeWeapon(wid) { const l = this.wlvl(wid); if (!this.owns(wid) || l >= WMAX) return false; const c = wUpCost(wid, l); if (this.d.coins < c) return false; this.d.coins -= c; this.d.wlvl[wid] = l + 1; this.write(); return true; }
  upgradeArmor(id) { const it = this.item(id); if (!it || it.lvl >= MAX_LVL) return false; const c = upCostNow(it); if (this.d.coins < c) return false; this.d.coins -= c; it.xp = 0; it.lvl++; this.write(); return true; }
}
// a fusion done on a bag (list) and the worn ids (eq, changed in place): returns the new bag and the new piece
function fuseApply(list, eq, P, id) {
  const gone = new Set([P.base, ...P.use]), x = { id, ...P.out, n: 0, t: Date.now() };
  const i = eq.indexOf(P.base.id); if (i >= 0) eq[i] = id;
  return [list.filter(a => !gone.has(a)).concat(x), x];
}
