// Waking up after a knock-out. Losing to a boss costs the fight, not the long way back to it: Sprig wakes just outside
// its ring, on the path Sprig came by, with a few dewdrops and a hint for the next try. Anywhere else it is the
// nearest place that is safe: a healed shrine, harp or relay, or this age's home.
// (Whoever wants something else sets app.koSpot = {x, z, a, y?, text}: the weapons' trials, Nimbus's eggs.)

// out: how far from the middle one stands outside; way: the direction somebody normally comes from (if Sprig left no steps)
const RINGS = {
  gloamhorn: { place: 'the Antler Ring', out: 47, way: Math.atan2(133, 137), tips: [
    'When Gloamhorn <b>paws the ground</b>, stand in front of a <b>standing stone</b> and jump aside. He runs right into it!',
    'He swings his antlers in a wide half circle <b>in front of him</b>. Dash away with <b>Shift</b>, or slip in behind him.',
    'Drink a dewdrop (<b>R</b>) while he is <b>dizzy</b> from hitting a stone. And hold the <b>right mouse button</b> for a heavy blow.'] },
  aegis: { place: 'Antler Stadium', out: 46, way: Math.PI / 2 - 0.13, tips: [
    'The shield stops every blow from the front. Run round AEGIS and strike from the <b>side</b> or the <b>back</b>.',
    'When AEGIS gets ready to <b>rush</b>, stand behind the <b>shining relay</b> in the middle. The Tree\'s light will shock it.',
    '<b>Jump</b> over the beam and over the rings on the ground, and stay <b>close</b> when the lance sweeps round.'] },
  mournwing: { place: 'the Crown of Stormcrown', out: 31.4, way: null, tips: [
    'After a peck her <b>beak sticks in the ground</b> for a moment. That is when to strike!',
    'A <b>feather</b> that stands in the ground can be struck back at her. It even brings her down <b>out of the air</b>.',
    'Step out of the <b>ring on the ground</b> before she dives. If she misses, her talons are stuck.'] }
};
const STEP = 2.5, KEEP = 40, DEW = 3;

export class WayBack {
  constructor(app) { this.app = app; this.steps = []; this.era = null; this.lost = {}; this.hint = null; }
  // the last steps Sprig took on firm ground
  update(dt) {
    const app = this.app, P = app.player, L = this.steps;
    if (this.era !== app.era) { this.era = app.era; L.length = 0; this.hint = null; }
    if (this.hint && app.state === 'play' && (this.hint.t -= dt) <= 0) { app.hud.toast(this.hint.text, '#bfe8ff'); this.hint = null; }
    if (app.state !== 'play' || P.mode !== 'ground' || !P.ground || P.ride) return;
    const e = L[L.length - 1]; if (e && Math.hypot(P.pos.x - e.x, P.pos.z - e.z) < STEP) return;
    L.push({ x: P.pos.x, y: P.pos.y, z: P.pos.z }); if (L.length > KEEP) L.shift();
  }
  // where to wake up (asked before the fight is cleared away)
  spot() {
    const app = this.app, P = app.player, B = app.combat.boss, R = B && B.awake && B.c && RINGS[B.id];
    if (R) {
      const c = B.c, far = (p) => Math.hypot(p.x - c.x, p.z - c.z), s = this.steps.findLast(p => far(p) > R.out && far(p) < R.out + 40) || this.edge(c, R, P);
      this.steps.length = 0;
      return { x: s.x, y: s.y, z: s.z, a: Math.atan2(c.x - s.x, c.z - s.z), boss: B.id, text: `Sprig woke up outside <b>${R.place}</b>` };
    }
    this.steps.length = 0; return this.nearest(P.pos);
  }
  // no steps to go by (Sprig came by air): the usual way in, on dry, open ground
  edge(c, R, P) {
    const E = this.app.era, near = [], a0 = R.way ?? Math.atan2(P.pos.x - c.x, P.pos.z - c.z);
    for (let i = 0; i < 40; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.16, x = c.x + Math.sin(a) * (R.out + 0.6), z = c.z + Math.cos(a) * (R.out + 0.6), y = P.groundHeight(x, z, E.groundAt(x, z) + 1);
      if (E.waterAt && E.waterAt(x, z) > y - 0.1 || Math.abs(y - E.groundAt(c.x, c.z)) > 6) continue;
      if (E.cols.near(x, z, near).some(q => E.cols.push(q, x, z, 0.8, y + 0.3, y + 1.2))) continue;
      return { x, y, z };
    }
    return { x: c.x, z: c.z };
  }
  // the nearest place that is safe
  nearest(p) {
    const app = this.app, E = app.era, sp = E.spawn, H = app.restore, away = (q, y) => Math.hypot(q.x - p.x, q.z - p.z, (y - p.y) * 1.5);
    let best = { x: sp.x, z: sp.z, a: sp.a || 0, text: 'Sprig woke up ' + (E.id === 'forest' ? 'in <b>Mossbrook</b>' : `by <b>${E.home}</b>`) }, d = away(sp, E.groundAt(sp.x, sp.z));
    for (const id in H.shrines || {}) {
      const R = H.shrines[id], s = R.s; if (!s || !H.healed(id)) continue; const k = away(s, E.groundAt(s.x, s.z)); if (k >= d) continue; d = k;
      // (on the side towards home, looking at it, like after quick travel)
      const a = Math.atan2(sp.x - s.x, sp.z - s.z), n = R.name.replace(/^The /, 'the ');
      best = { x: s.x + Math.sin(a) * 7.5, z: s.z + Math.cos(a) * 7.5, a: a + Math.PI, text: `Sprig woke up ${E.id === 'sky' ? `by <b>${n}</b>` : E.id === 'city' ? `by the relay in <b>${n}</b>` : `at the shrine in <b>${n}</b>`}` };
    }
    return best;
  }
  // awake again: what helps the next time
  woke(s) {
    if (!s.boss) return; const app = this.app, I = app.prog.items, n = DEW - (I.dew || 0), R = RINGS[s.boss], k = this.lost[s.boss] = (this.lost[s.boss] || 0) + 1;
    if (n > 0) { I.dew = DEW; app.hud.item('dew', n); }
    this.hint = { t: 2.2, text: R.tips[(k - 1) % R.tips.length] };
  }
}
