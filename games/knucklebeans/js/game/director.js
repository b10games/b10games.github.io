// Decides what comes when (only on the host): the crowd, swarms, champions, bosses and the way from region to region.
import { FOES, TRICKS, TRICK_NAME } from './foes.js';
import { BOSSES } from './boss.js';
import { clamp, pick } from '../core/util.js';

// times in seconds. level: how high the beans should be when; crowd: enemies alive at the same time (by minutes of a normal game)
export const MODES = {
  normal: { id: 'normal', name: 'Normal', total: 1200, champ: [[135], [420, 480], [720, 780], [930]], boss: [225, 525, 825, 990], rest: 70, level: [[0, 1], [60, 3], [180, 5.4], [480, 10], [900, 20], [1200, 27]], first: 8, bossHp: [.84, 2.1, 2.7, 1] },
  quick: { id: 'quick', name: 'Quick Game', total: 600, champ: [[72], [205], [325], [430]], boss: [115, 240, 370, 450], rest: 35, level: [[0, 1], [30, 3], [90, 5.4], [240, 10], [435, 20], [600, 26]], first: 5, bossHp: [.42, .72, .9, .6] },
};
// [enemy, how often, from which second in the region]
const MENU = [
  [['chipper', 10, 0], ['burrgle', 4, 30], ['beakon', 3, 65], ['grumpstump', 1.1, 110]],
  [['scuttler', 6, 0], ['chipper', 4, 0], ['sandfin', 4, 25], ['totemite', 3, 55], ['pricklefist', 2, 80], ['burrgle', 2, 0]],
  [['glazewing', 7, 0], ['glassknight', 4, 20], ['fusewick', 4, 45], ['frostweaver', 2, 75], ['chipper', 3, 0], ['scuttler', 2, 0]],
  [['chiselguard', 4, 0], ['glassknight', 3, 0], ['fusewick', 3, 0], ['chipper', 5, 0], ['glazewing', 4, 0], ['sandclock', .8, 20], ['pricklefist', 2, 0], ['grumpstump', 1, 10]],
];
const BESIDE = [['chipper'], ['chipper', 'scuttler'], ['fusewick', 'chipper'], ['chipper']], SWARM = [['chipper', 'burrgle'], ['chipper', 'sandfin', 'scuttler'], ['glazewing', 'fusewick'], ['chipper', 'glazewing']], CHAMP = [['grumpstump', 'burrgle', 'beakon'], ['pricklefist', 'scuttler', 'totemite'], ['glassknight', 'frostweaver', 'fusewick'], ['chiselguard', 'pricklefist']];
const line = (l, t) => { for (let i = 1; i < l.length; i++) if (t <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l[l.length - 1][1]; };

export class Director {
  constructor(run) { this.run = run; this.M = run.mode; this.phase = 'roam'; this.enterT = 0; this.wait = 2.5; this.swarmT = 48; this.champN = 0; this.champ = null; this.pity = 0; this.gateT = 0; this.seen = new Set(); }
  /** minutes of a normal game that this moment is worth */
  get minutes() { return this.run.time / this.M.total * 20; }
  get expected() { return line(this.M.level, this.run.time); }
  /** how strong enemies are now */
  scale() { const r = this.run, m = Math.min(this.minutes, 24), n = r.beans.size; r.hpK = (1 + .30 * m + .034 * m * m) * (1 + .32 * (n - 1)) * (r.hard || 1); r.foeDmg = (.64 + .09 * m) * (1 + .12 * r.rage) * (this.phase === 'boss' ? 1 : 1 + .014 * Math.max(0, m - 8)); r.bossHpK = this.M.bossHp[r.region] * (1 + .8 * (n - 1)) * (r.hard || 1); r.tokens = 2 + Math.floor(m / 3.4) + (r.rage > 2 ? 2 : 0); }
  update(dt) {
    const r = this.run, t = r.time, R = r.region, inR = t - this.enterT; this.scale(); const over = t - this.M.total; if (over > 0) { const g = Math.floor(over / 10) + 1; if (g > r.rage) { r.setRage(g); } }
    if (this.phase === 'roam') {
      const c = this.M.champ[R] || [], ct = c[this.champN]; if (ct !== undefined && t >= Math.max(ct, this.enterT + this.M.rest * .45) && !this.champ) { this.champN++; this.champion(); }
      if (t >= Math.max(this.M.boss[R], this.enterT + this.M.rest) && !(this.champ && !this.champ.dead && t < this.M.boss[R] + 25)) { this.boss(); return; }
      if ((this.swarmT -= dt) <= 0) { this.swarmT = (this.M.id === 'quick' ? 34 : 62) + Math.random() * 14; this.swarm(); }
    }
    if (this.champ?.dead) this.champ = null; if (this.phase === 'gate') this.gate(dt); if (this.phase !== 'gate' || this.gateT < 1) this.crowd(dt, inR);
  }
  // ---------- the crowd ----------
  want() { const m = this.minutes, n = this.run.beans.size, k = this.phase === 'boss' ? (this.run.region === 3 ? .16 : .24) : this.phase === 'gate' ? .15 : 1; return Math.min(96, (7 + 3.6 * m + .07 * m * m) * (1 + .3 * (n - 1)) * k); }
  crowd(dt, inR) {
    const r = this.run, F = r.foes; if ((this.wait -= dt) > 0) return;
    if (this.phase === 'boss') { // small waves with quiet in between: the boss is the fight
      if (F.alive > 1) { this.wait = 1; return; } const type = this.type(inR); this.wait = r.region === 3 ? 20 : 15; if (type) this.group(type, Math.round(clamp(this.want(), 3, 9 + 3 * r.beans.size)), 10, 17); return;
    }
    const want = this.want(), have = F.alive; if (have >= want) { this.wait = .5; return; } this.wait = clamp(1.7 - this.minutes * .06, .55, 1.7) * (have < want * .4 ? .45 : 1);
    const type = this.type(inR); if (!type) return; const D = FOES[type], n = D.size === 's' ? Math.round(clamp((want - have) * .5, 2, 4 + this.minutes * .35)) : D.size === 'm' ? (this.minutes > 8 ? 2 : 1) + (Math.random() < .3 ? 1 : 0) : 1; this.group(type, n);
  }
  type(inR) {
    if (this.phase === 'boss') { const s = BESIDE[this.run.region].filter(t => FOES[t]); if (s.length) return pick(s); } // beside a boss there are only small ones
    const l = MENU[this.run.region].filter(m => FOES[m[0]] && inR >= m[2] * (this.M.id === 'quick' ? .5 : 1)); if (!l.length) return FOES.chipper ? 'chipper' : Object.keys(FOES)[0]; const F = this.run.foes.list; let sum = 0; const w = l.map(m => { const D = FOES[m[0]], have = F.filter(f => f.type === m[0] && !f.dead).length, top = D.max || (D.size === 'l' ? 1 + this.minutes / 5 : D.size === 'm' ? 4 + this.minutes : 99), v = have >= top ? 0 : m[1]; sum += v; return v; }); if (!sum) return l[0][0]; let x = Math.random() * sum, i = 0; while (i < w.length - 1 && (x -= w[i]) > 0) i++; return l[i][0];
  }
  group(type, n, min = 9, max = 19) { const r = this.run, b = pick(r.prey.length ? r.prey : [r.me]); if (!b) return; const c = r.world.spots(1, b.pos, min, max)[0]; for (const p of n > 1 ? r.world.spots(n, c, 0, 1.6 + n * .35) : [c]) r.foes.spawn(type, p.x, p.z); }
  swarm() { const r = this.run, l = SWARM[r.region].filter(t => FOES[t]), type = pick(l.length ? l : ['chipper']); if (!FOES[type]) return; const n = Math.round(clamp(8 + this.minutes * 1.3, 8, 30) * (1 + .25 * (r.beans.size - 1))), b = pick(r.prey); if (!b) return; r.announce('SWARM!', { sub: FOES[type].name + 's from everywhere', color: '#ff8a3c' }); r.sfx('champion', { vol: .6 }); r.tell({ t: 'an', a: 'SWARM!', s: FOES[type].name + 's from everywhere', c: '#ff8a3c' }); for (const p of r.world.spots(n, b.pos, 8, 15)) r.foes.spawn(type, p.x, p.z); }
  champion(type, trick) {
    const r = this.run, l = CHAMP[r.region].filter(t => FOES[t]); type = type || pick(l.length ? l : Object.keys(FOES)); const all = TRICKS.filter(t => !this.seen.has(t)); trick = trick || pick(all.length ? all : TRICKS); this.seen.add(trick); const b = pick(r.prey.length ? r.prey : [r.me]), p = r.world.spots(1, b.pos, 9, 15)[0], f = r.foes.spawn(type, p.x, p.z, { champ: trick }); if (!f) return; this.champ = f; const s = `${TRICK_NAME[trick]} ${FOES[type].name}`; r.announce('CHAMPION!', { sub: s, color: '#ffd23f', color2: '#ff8a3c' }); r.tell({ t: 'an', a: 'CHAMPION!', s, c: '#ffd23f' }); r.sfx('champion'); return f;
  }
  // ---------- bosses ----------
  boss() {
    const r = this.run, id = ['doodledoom', 'totempest', 'prism', 'king'][r.region]; this.phase = 'boss'; this.wait = 10; for (const f of r.foes.list) if (!f.dead && !f.champ) r.foes.apply(f, { dmg: 1e9 }); if (!BOSSES[id]) { console.warn('no boss', id); this.beaten(); return; }
    const at = r.world.regions[r.region].bossSpot; r.tell({ t: 'bo', id, x: at.x, z: at.z, k: r.bossHpK }); r.startBoss(id, at);
  }
  /** the boss of this region is gone */
  beaten() { const r = this.run; if (r.region >= 3) { r.finish(true); return; } this.phase = 'gate'; this.gateT = 0; r.tell({ t: 'gt', i: r.region }); r.openGate(r.region); }
  /** who goes over the bridge first takes the others along */
  gate(dt) { const r = this.run, N = r.world.regions[r.region + 1]; this.gateT += dt; if (!r.world.gateOpen(r.region)) return; let first = false; for (const b of r.beans.values()) if (!b.dead && Math.hypot(b.pos.x - N.center.x, b.pos.z - N.center.z) < N.radius - 3) first = true; if (!first) return; const n = r.region + 1; r.tell({ t: 'rg', n }); r.enter(n); }
  entered() { this.phase = 'roam'; this.enterT = this.run.time; this.champN = 0; this.champ = null; this.wait = 3; this.swarmT = this.M.id === 'quick' ? 26 : 45; }
  // ---------- gifts ----------
  loot(f) {
    const r = this.run, low = r.prey.some(b => b.hp / b.maxHp < .4); this.pity += low ? .02 : .006; if (f.champ) { r.pickups.drop('chest', f.pos.x, f.pos.z); r.pickups.drop('heart', f.pos.x + 1.5, f.pos.z); if (f.champ === 'split') for (let i = 0; i < 5; i++) r.foes.spawn(f.type, f.pos.x + Math.sin(i * 1.26) * 1.6, f.pos.z + Math.cos(i * 1.26) * 1.6, { scale: .75 }); return; }
    if (Math.random() < .004 + this.pity * .1 && r.pickups.things.filter(q => q.kind === 'heart').length < 4) { this.pity = 0; r.pickups.drop('heart', f.pos.x, f.pos.z); }
  }
}
