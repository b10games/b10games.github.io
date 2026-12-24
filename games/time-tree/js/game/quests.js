// Quests: the main story and the jobs the villagers ask for. Each quest is a list of steps; a step is done
// either when a conversation says so (advance) or when its check comes true (has five glowcaps, the glade
// is free of Gloom…). The tracked quest's current step shows on the right of the screen, with a marker
// in the world pointing where to go. Progress lives in the save (prog.quests).
import { ITEMS } from './items.js';

// where things are (for the markers)
const at = (x, z) => () => [x, z];
const npc = (id) => Object.assign((g) => { const v = g.town && g.town.find(id); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; }, { who: id });      // (who: they wait there for Sprig, npc.js)
const GLADE = ['glade-a', 'glade-b'];
const cleared = (g, ids) => ids.filter(id => g.prog.cleared && g.prog.cleared[id]).length;
const seedAt = (g, id) => { const sd = g.restore && g.restore.seeds.find(s => s.id === id); return sd ? [sd.pos.x, sd.pos.z, sd.pos.y + 2.6] : null; };
const shrineAt = (g, id) => { const s = g.era.shrines[id]; return s ? [s.x, s.z, s.top + 1.6] : null; };
const portalAt = (g) => { const P = g.era && g.era.portal; return P ? [P.x, P.z, P.gy + 9] : null; };
const campsDone = (g, ids) => ids.every(id => { const c = g.spawner.camps.find(c => c.id === id); return !c || c.cleared || !c.alive || (c.on && c.alive.every(e => !e.alive)); });

// the nearest place where creatures of a kind live (a healed land is quiet; places they are away from just now come last)
export const campWith = (kind) => (g) => {
  const P = g.player.pos; let best = null, bd = 1e9;
  for (const c of (g.spawner && g.spawner.camps) || []) {
    if (!c.list.some(([k]) => k === kind) || (c.zone && g.era.isHealed(c.zone))) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z) + (c.cleared ? 1500 : 0); if (d < bd) { bd = d; best = c; }
  }
  return best ? [best.x, best.z] : null;
};

export const QUESTS = {
  // ---------- main story ----------
  sprout: { kind: 'main', title: 'A Sprout in Mossbrook', desc: 'The Heartling in the village square is turning violet, and last night the Time Tree went dark.',
    steps: [
      { id: 'rowan', text: 'Talk to *Elder Rowan* at his hollow tree', where: npc('rowan') },
      { id: 'bramble', text: 'Ask *Bramble* at the smithy to wake your Sproutblade', where: npc('bramble') },
      { id: 'juni', text: 'Find *Juni* at the west gate', where: npc('juni') }
    ], reward: { amber: 20, items: { dew: 2 } }, next: 'seeds' },
  seeds: { kind: 'main', title: 'Seeds in the Dark', desc: 'The Gloom spreads from the Wilted Glade, where an old Root Shrine has gone dark.',
    steps: [
      { id: 'go', text: 'Follow the west road to the *Wilted Glade*', where: at(-215, 745), check: g => g.regionId === 'glade' || g.prog.found.glade && near(g, -215, 745, 140) },
      { id: 'clear', text: g => `Drive the Gloom creatures out of the glade (${cleared(g, GLADE)}/2)`, where: g => nearestCamp(g, GLADE), check: g => cleared(g, GLADE) >= 2 },
      { id: 'seed', text: 'Pick up the *Timeseed* the Gloomlings were hoarding', where: g => seedAt(g, 'seed-glade'), check: g => g.prog.opened['seed-glade'] || g.prog.healed.glade },
      { id: 'shrine', text: 'Plant the Timeseed in the *Root Shrine*', where: g => shrineAt(g, 'glade'), check: g => g.prog.healed.glade }
    ], reward: { amber: 40, items: { dew: 1 } }, next: 'guardian' },
  guardian: { kind: 'main', title: 'The Blighted Guardian', desc: 'The great stag who guards the forest has been taken by the Gloom.',
    steps: [
      { id: 'rowan', text: 'Tell *Elder Rowan* at his hollow tree about the glade', where: npc('rowan') },
      { id: 'ring', text: 'Find the *Antler Ring* beyond Whisperwood', where: at(-905, 255), check: g => near(g, -905, 255, 70) },
      { id: 'boss', text: 'Free *Gloamhorn* from the Gloom', where: at(-905, 255), check: g => g.prog.flags.gloamhorn },
      { id: 'seed', text: 'Pick up the *Timeseed* Glimmerhorn gave you', where: g => seedAt(g, 'seed-arena'), check: g => g.prog.opened['seed-arena'] || g.prog.healed.arena },
      { id: 'shrine', text: g => g.restore && g.restore.sealed('arena') ? 'Drive the Gloom creatures away from the *Ring Road* to free its Root Shrine' : 'Plant the Timeseed in the *Root Shrine* by the Antler Ring', where: g => g.restore && g.restore.sealed('arena') ? nearestCamp(g, ['ring-road']) : shrineAt(g, 'arena'), check: g => g.prog.healed.arena }
    ], reward: { amber: 120, items: { dew: 2 } }, next: 'door' },
  door: { kind: 'main', title: 'The Green Door', desc: 'An old Keepers\' song says the Time Tree keeps a door at its foot, and that it wakes when the roots are healed.',
    steps: [
      { id: 'rowan', text: 'Ask *Elder Rowan* at his hollow tree what comes next', where: npc('rowan') },
      { id: 'seed', text: 'Find the *Timeseed* among the roots of the Time Tree', where: g => seedAt(g, 'seed-tree'), check: g => g.prog.opened['seed-tree'] || g.prog.healed.tree },
      { id: 'shrine', text: g => g.restore && g.restore.sealed('tree') ? 'Drive the Gloom creatures away from the *Root Shrine* by the Time Tree' : 'Plant the Timeseed in the *Root Shrine* by the Time Tree', where: g => g.restore && g.restore.sealed('tree') ? nearestCamp(g, ['tree']) || shrineAt(g, 'tree') : shrineAt(g, 'tree'), check: g => g.prog.healed.tree },
      { id: 'door', text: 'Go to the *Green Door* at the foot of the Time Tree', where: portalAt, check: g => g.prog.flags.doorOpen && g.era.portal && near(g, g.era.portal.x, g.era.portal.z, 16) },
      { id: 'step', era: 'any', text: 'Step through the *Green Door* (E)', where: portalAt, check: g => g.prog.flags.skyVisited }
    ], reward: { amber: 60, items: { dew: 2 } }, next: 'dawn' },
  dawn: { kind: 'main', era: 'sky', title: 'Year Zero', desc: 'The Green Door opened onto the first days: islands floating over a sea of clouds, and a young Time Tree.',
    steps: [
      { id: 'tree', text: 'Look at the young *Time Tree* on Heartspring', where: g => g.era.tree ? [g.era.tree.x, g.era.tree.z, g.era.tree.gy + 30] : null, check: g => g.era.tree && near(g, g.era.tree.x, g.era.tree.z, 34) },
      { id: 'aerie', text: 'Follow the *Sky Road* east to the village of *Aerie*', where: g => g.era.village ? [g.era.village.x, g.era.village.z, g.era.village.gy + 6] : null, check: g => g.era.village && near(g, g.era.village.x, g.era.village.z, 55) && g.player.pos.y > g.era.village.gy - 12 }
    ], reward: { amber: 40, items: { dew: 1 } }, next: null },
  // ---------- jobs around the village ----------
  lanterns: { kind: 'side', title: 'Lantern Lights', giver: 'hazel', desc: 'Hazel needs fresh glowcaps for the Sleepy Acorn\'s lanterns before Lantern Night.',
    steps: [
      { id: 'find', text: g => `Gather glowcaps in Whisperwood or the fen (${Math.min(5, g.prog.items.glowcap || 0)}/5)`, where: g => (g.gather && g.gather.nearest('glowcap')) || [-560, 600], check: g => (g.prog.items.glowcap || 0) >= 5 },
      { id: 'back', text: 'Bring the glowcaps to *Hazel* at the inn', where: npc('hazel') }
    ], reward: { amber: 30, items: { honeybread: 2 } } },
  lure: { kind: 'side', title: 'Fennick\'s Big Catch', giver: 'fennick', desc: 'A Murkwisp stole Old Fennick\'s lucky lure and flew off towards Lake Glimmer.',
    steps: [
      { id: 'find', text: 'Get the lucky lure back from the wisps by *Lake Glimmer*', where: g => (g.carriers && g.carriers.where('lure')) || [600, 430], check: g => (g.prog.items.lure || 0) > 0 },
      { id: 'back', text: 'Give the lure back to *Old Fennick*', where: npc('fennick') }
    ], reward: { amber: 25, items: { starshell: 1 } } },
  hides: { kind: 'side', title: 'Bramble\'s Bellows', giver: 'bramble', desc: 'The smithy\'s bellows are torn. Thornback hide would patch them.',
    steps: [
      { id: 'find', text: g => `Collect thornhide from Thornbacks (${Math.min(3, g.prog.items.thornhide || 0)}/3)`, where: campWith('thornback'), check: g => (g.prog.items.thornhide || 0) >= 3 },
      { id: 'back', text: 'Bring the thornhide to *Bramble*', where: npc('bramble') }
    ], reward: { amber: 35, items: { dew: 1 } } }
};
// which age a step happens in (the quest's, unless the step says; 'any' = wherever Sprig is)
const eraOf = (Q, st) => st.era || Q.era || 'forest';
export const ERA_NAMES = { forest: 'Magic Forest', sky: 'Sky Isles', city: 'Neon City', get end() { const A = window.__app; return A && A.prog && A.prog.flags.homecoming ? 'Next Morning' : 'Last Evening'; } };
function near(g, x, z, r) { const p = g.player.pos; return Math.hypot(p.x - x, p.z - z) < r; }
function nearestCamp(g, ids) { const p = g.player.pos; let best = null, bd = 1e9; for (const id of ids) { const c = g.spawner.camps.find(c => c.id === id); if (!c || c.cleared || (g.prog.cleared && g.prog.cleared[id])) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = [c.x, c.z]; } } return best; }

export class Quests {
  constructor(app) { this.soon = {}; this.app = app; this.t = 0; }
  get S() { return this.app.prog.quests; }
  // -1 = not started, a number = the step it is on, 'done'
  state(id) { const q = this.S[id]; return !q ? -1 : q.done ? 'done' : q.step; }
  stepId(id) { const q = this.S[id], Q = QUESTS[id], st = q && !q.done && Q.steps[q.step]; return st ? st.id : null; }
  on(id, stepId) { return this.stepId(id) === stepId; }
  active() { return Object.keys(this.S).filter(id => !this.S[id].done && QUESTS[id]); }
  start(id) {
    if (this.S[id]) return;
    this.S[id] = { step: 0, done: false, t: Date.now() };
    const Q = QUESTS[id];
    this.app.hud.questBanner(Q.kind === 'main' ? 'NEW QUEST' : Q.kind === 'thread' ? 'A THREAD OF TIME' : 'NEW JOB', Q.title);
    this.app.bus.emit('questStart', { id });
    if (Q.kind === 'main' || !this.app.prog.track || this.state(this.app.prog.track) === 'done') this.app.prog.track = id;
    this.refresh();
  }
  // the current step is done (only if it is the one named)
  advance(id, stepId) {
    const q = this.S[id], Q = QUESTS[id]; if (!q || q.done) return false;
    if (stepId && Q.steps[q.step].id !== stepId) return false;
    q.step++;
    if (q.step >= Q.steps.length) this.complete(id);
    else { this.app.hud.toast('<b>' + Q.title + '</b> · ' + fmt(this.stepText(id)), '#9dff7a'); this.refresh(); this.app.bus.emit('questStep', { id }); }
    return true;
  }
  complete(id) {
    const q = this.S[id], Q = QUESTS[id]; q.done = true; q.step = Q.steps.length;
    const R = Q.reward || {}, g = this.app;
    if (R.amber) g.prog.amber += R.amber;
    for (const k in R.items || {}) g.prog.items[k] = (g.prog.items[k] || 0) + R.items[k];
    const bits = []; if (R.amber) bits.push(R.amber + ' Amber'); for (const k in R.items || {}) bits.push(R.items[k] + '× ' + (ITEMS[k] ? ITEMS[k].name : k));
    for (const w of (g.gear ? g.gear.questReward(id) : [])) bits.push(w);
    g.hud.questBanner(Q.kind === 'main' ? 'QUEST COMPLETE' : Q.kind === 'thread' ? 'THE THREAD IS TIED' : 'JOB DONE', Q.title, bits.join(' · '));
    g.bus.emit('questDone', { id });
    if (g.prog.track === id) g.prog.track = null;
    this.refresh();
  }
  stepText(id) {
    const q = this.S[id], Q = QUESTS[id]; if (!q || q.done) return '';
    const st = Q.steps[q.step], t = typeof st.text === 'function' ? st.text(this.app) : st.text, e = eraOf(Q, st);
    // a step in another age: say where (the marker points to the way back, the Green Door)
    return e !== 'any' && e !== this.here() && !t.includes(ERA_NAMES[e]) ? t + (e === 'city' ? ' (in *' : ' (in the *') + ERA_NAMES[e] + '*)' : t;
  }
  here() { return this.app.era ? this.app.era.id : 'forest'; }
  away(id) { const q = this.S[id], Q = QUESTS[id], st = q && !q.done && Q.steps[q.step]; if (!st) return false; const e = eraOf(Q, st); return e !== 'any' && e !== this.here(); }
  // does a quest send Sprig to this person right now? (then they wait at their post, whatever the hour: npc.js)
  wanted(id) {
    const D = this.app.deliveries; if (D && D.wants && D.wants(id)) return true;
    return this.active().some(q => { const st = QUESTS[q].steps[this.S[q].step]; return !!st && (st.who || (st.where && st.where.who)) === id; });
  }
  // which quest the tracker shows
  tracked() {
    const t = this.app.prog.track; if (t && this.state(t) !== 'done' && this.state(t) !== -1) return t;
    const a = this.active(); return a.find(id => QUESTS[id].kind === 'main') || a[0] || null;
  }
  refresh() {
    const id = this.tracked(), hud = this.app.hud;
    if (!id) { hud.setTrack(null); return; }
    hud.setTrack(QUESTS[id].title, fmt(this.stepText(id)), QUESTS[id].kind);
  }
  // where the marker should point (x, z[, y])
  target() {
    const id = this.tracked(); if (!id) return null; const st = QUESTS[id].steps[this.S[id].step]; if (!st) return null;
    if (this.away(id)) return portalAt(this.app);
    return st.where ? st.where(this.app) : null;
  }
  update(dt) {
    this.t -= dt; if (this.t > 0 || this.app.homing) return; this.t = 0.4;      // (nothing is written across the way home)
    // the quest that follows a finished one begins a moment later (also when the game was closed in between)
    for (const id in this.S) { const n = this.S[id].done && QUESTS[id] && QUESTS[id].next; if (!n || this.S[n]) continue; this.soon[n] = (this.soon[n] ?? 2.8) - 0.4; if (this.soon[n] <= 0) { delete this.soon[n]; this.start(n); } }
    for (const id of this.active()) {
      const Q = QUESTS[id], st = Q.steps[this.S[id].step], e = st && eraOf(Q, st);
      if (st && st.check && (e === 'any' || e === this.here()) && st.check(this.app)) this.advance(id, st.id);
    }
    const id = this.tracked(); if (id) { const txt = fmt(this.stepText(id)); if (txt !== this._last) { this._last = txt; this.refresh(); } }
  }
}
export const fmt = (s) => String(s || '').replace(/\*(.+?)\*/g, '<b>$1</b>');
