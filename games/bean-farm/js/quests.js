// Quests: the main story (15 steps from your first carrot to the Ancient Bean), side quests from the
// villagers, and daily requests on the village board. Progress comes from game events.
import { QUESTS, MAIN_ORDER, CROPS, ITEMS, REQUESTERS, NPCS, REGIONS, BASIC_CROPS, BUILDS } from './data.js';
import { bus, pick } from './engine.js';

export class Quests {
  constructor(S, G) {
    this.S = S; this.G = G;
    if (!Object.keys(S.quests.active).length && !S.quests.done.m1) this.start('m1', true);
    for (const [ev, type] of [['till', 'till'], ['plant', 'plant'], ['water', 'water'], ['harvest', 'harvest'], ['sell', 'sell'], ['collect', 'collect'], ['feed', 'feed'], ['build', 'build'], ['buy', 'buy'], ['expand', 'expand'], ['sprinkler', 'sprinkler'], ['mine', 'mine'], ['chop', 'chop'], ['house', 'house']]) bus.on(ev, d => this.progress(type, d || {}));
  }
  get active() { return this.S.quests.active; }
  isDone(id) { return !!this.S.quests.done[id]; }
  start(id, silent) {
    const Q = QUESTS[id]; if (!Q || this.active[id] || this.isDone(id)) return;
    this.active[id] = { p: Q.goals.map(() => 0) };
    if (!this.S.quests.tracked || !this.active[this.S.quests.tracked]) this.S.quests.tracked = id;
    if (Q.main) this.S.quests.tracked = id;
    this.refresh();
    if (!silent) bus.emit('questStart', { id, Q });
  }
  // the counted kind of goals
  progress(type, d) {
    for (const [id, st] of Object.entries(this.active)) {
      const Q = QUESTS[id];
      Q.goals.forEach((g, i) => {
        if (g.t !== type) return;
        if (type === 'sellCount' || (type === 'sell' && g.t === 'sell')) { st.p[i] += type === 'sell' ? (d.coins || 0) : (d.n || 1); }
        else if ((g.crop && g.crop !== d.crop) || (g.item && g.item !== d.item) || (g.npc && d.npc && g.npc !== d.npc)) return;
        else st.p[i] += d.n || 1;
        st.p[i] = Math.min(st.p[i], g.n);
      });
      if (type === 'sell') Q.goals.forEach((g, i) => { if (g.t === 'sellCount') st.p[i] = Math.min(g.n, st.p[i] + (d.n || 0)); });
    }
    this.checkAll();
  }
  // goals that just read the state (level, visits, upgrades...)
  refresh() {
    const S = this.S;
    for (const [id, st] of Object.entries(this.active)) {
      QUESTS[id].goals.forEach((g, i) => {
        if (g.t === 'level') st.p[i] = Math.min(g.n, S.level);
        if (g.t === 'visit') st.p[i] = S.visited[g.region] ? 1 : 0;
        if (g.t === 'upgrade') st.p[i] = Math.min(g.n, S.tools[g.tool]);
        if (g.t === 'adopt') st.p[i] = Math.min(g.n, S.creatures.length);
        if (g.t === 'sprinkler') st.p[i] = Math.min(g.n, S.builds.filter(b => BUILDS[b.type]?.item).length);
        if (g.t === 'meet') st.p[i] = Math.min(g.n, Object.keys(S.met).filter(k => NPCS[k]).length);
        if (g.t === 'regions') st.p[i] = Math.min(g.n, Object.keys(S.visited).filter(k => !['farm', 'village'].includes(k)).length);
      });
    }
    this.checkAll();
  }
  talked(npc) { this.S.met[npc] = 1; this.progress('talk', { npc }); this.refresh(); }
  checkAll() { for (const id of Object.keys(this.active)) { const Q = QUESTS[id], st = this.active[id]; if (Q.goals.every((g, i) => st.p[i] >= g.n)) this.complete(id); } }
  complete(id) {
    const Q = QUESTS[id], S = this.S; if (!this.active[id]) return;
    delete this.active[id]; S.quests.done[id] = S.day;
    const R = Q.reward || {};
    if (R.coins) this.G.addCoins(R.coins, true);
    if (R.items) for (const [k, n] of Object.entries(R.items)) this.G.give(k, n, true);
    if (R.acc) { S.owned[R.acc[0]][R.acc[1]] = 1; }
    if (R.variety) S.owned.variety[R.variety] = 1;
    if (R.slots) S.slots += R.slots;
    if (Q.unlock) this.G.unlockRegion(Q.unlock);
    bus.emit('questDone', { id, Q });
    if (R.xp) this.G.addXP(R.xp);
    if (S.quests.tracked === id) S.quests.tracked = null;
    if (Q.next) this.start(Q.next);
    if (!S.quests.tracked) S.quests.tracked = Object.keys(this.active)[0] || null;
  }
  // side quests a villager can offer now
  offers(npc) {
    return Object.entries(QUESTS).filter(([id, Q]) => !Q.main && Q.giver === npc && !this.active[id] && !this.isDone(id) && (!Q.min || this.isDone(Q.min))).map(([id]) => id);
  }
  // deliveries this villager is waiting for that you can give now
  deliverables(npc) {
    const r = [];
    for (const [id, st] of Object.entries(this.active)) QUESTS[id].goals.forEach((g, i) => {
      if (g.t === 'deliver' && g.npc === npc && st.p[i] < g.n && this.G.count(g.item) > 0) r.push({ id, i, g, need: g.n - st.p[i] });
    });
    return r;
  }
  waiting(npc) { for (const [id, st] of Object.entries(this.active)) for (const [i, g] of QUESTS[id].goals.entries()) if ((g.t === 'deliver' || g.t === 'talk') && g.npc === npc && st.p[i] < g.n) return true; return false; }
  talkGoal(npc) { for (const [id, st] of Object.entries(this.active)) for (const [i, g] of QUESTS[id].goals.entries()) if (g.t === 'talk' && g.npc === npc && st.p[i] < g.n) return true; return false; }
  deliver(id, i) {
    const st = this.active[id], g = QUESTS[id].goals[i], n = Math.min(g.n - st.p[i], this.G.count(g.item));
    if (n <= 0) return 0;
    this.G.take(g.item, n); st.p[i] += n; this.checkAll(); return n;
  }
  // bubbles over heads: ! for a quest to start, ? when they wait for something
  marks() {
    const m = {};
    for (const npc of Object.keys(NPCS)) { if (this.deliverables(npc).length || this.talkGoal(npc)) m[npc] = 'give'; else if (this.offers(npc).length) m[npc] = 'quest'; }
    if (this.active.m15 && this.G.count('moon_flower')) m.ancient = 'give';
    return m;
  }

  // ---------- the request board ----------
  dailyRequests() {
    const S = this.S; if (S.reqDay === S.day) return;
    S.reqDay = S.day; S.reqs = [];
    const crops = BASIC_CROPS.filter(c => CROPS[c].lvl <= S.level), animals = [...new Set(S.creatures.map(c => ({ cluck: 'egg', moo: 'milk', fluff: 'wool', oink: 'truffle', quack: 'feather', glow: 'glow_dust' })[c.type]).filter(Boolean))];
    for (let k = 0; k < 3; k++) {
      const useA = animals.length && Math.random() < 0.3, item = useA ? pick(animals) : pick(crops), n = useA ? 1 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 6);
      S.reqs.push({ npc: pick(REQUESTERS), item, n, coins: Math.round(ITEMS[item].sell * n * 1.7 / 5) * 5, xp: 8 + n * 3, done: false });
    }
  }
  // what the HUD shows
  tracked() {
    const id = this.S.quests.tracked && this.active[this.S.quests.tracked] ? this.S.quests.tracked : Object.keys(this.active)[0];
    if (!id) return null;
    const Q = QUESTS[id], st = this.active[id];
    return { id, Q, goals: Q.goals.map((g, i) => ({ label: g.label, p: st.p[i], n: g.n, done: st.p[i] >= g.n })) };
  }
}
