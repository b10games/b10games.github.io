// A robot player for tests: runs to enemies, fights, steps out of danger, picks cards. Works in the browser and in Node.
export class Bot {
  /** o: { skill: 0..1 (how often it dodges in time), pick(cards, choice) } */
  constructor(run, o = {}) { this.run = run; this.skill = o.skill ?? .6; this.t = 0; this.side = 1; this.react = 0; this.o = o; }
  update(dt) {
    const run = this.run, me = run.me, I = run.input; this.t += dt; I.on = true; for (const k of ['up', 'back', 'left', 'right', 'attack', 'use']) I.down[k] = false; if (me.dead || !run.canPlay) return; const cam = run.cam;
    let goal = null, want = 1.6; const friend = [...run.beans.values()].find(b => b.act === 'down' && b !== me && Math.hypot(b.pos.x - me.pos.x, b.pos.z - me.pos.z) < 18), chest = run.pickups.things.find(q => !q.open && (q.kind === 'chest' || q.kind === 'heart' && me.hp < me.maxHp * .6)), T = run.targets().filter(f => !f.dead); let foe = null, fd = 1e9; for (const f of T) { const d = Math.hypot(f.pos.x - me.pos.x, f.pos.z - me.pos.z) - (f.r || .5) - (f.boss ? -2 : 0); if (d < fd) { fd = d; foe = f; } }
    if (friend) { goal = friend.pos; want = 1.2; I.down.use = true; } else if (chest) { goal = chest.pos; want = .3; } else if (run.gate && run.world.gateOpen(run.gate.i)) { goal = run.world.regions[run.gate.i + 1].center; want = 3; } else if (foe) { goal = foe.pos; want = (foe.r || .5) + 1.1; }
    if (foe && fd < (me.form.range || 3) * .75) { I.down.attack = true; if (me.cd.power <= 0) I.set('power', true); if (me.form.sig && me.cd.sig <= 0) I.set('sig', true); if (me.charge >= 1) I.set('ult', true); } else { I.set('power', false); }
    if (this.t % .5 < dt) for (const k of ['power', 'sig', 'ult']) I.down[k] = false;
    // danger: an attack that lands soon where we stand
    this.react -= dt; if (this.react <= 0) { this.react = .12; for (const f of run.foes.list) { if (!f.move || f.dead) continue; const w = f.move.c.warns?.length, near = Math.hypot(f.pos.x - me.pos.x, f.pos.z - me.pos.z) < (f.boss ? 9 : 3.4); if (w && near && f.move.t > .18 && Math.random() < this.skill * .35 && me.dodges >= 1) { this.away = Math.atan2(me.pos.x - f.pos.x, me.pos.z - f.pos.z) + (Math.random() - .5) * 1.6; this.awayT = .3; I.set('dodge', true); I.down.dodge = false; break; } } }
    let a = null; if (this.awayT > 0) { this.awayT -= dt; a = this.away; } else if (goal) { const dx = goal.x - me.pos.x, dz = goal.z - me.pos.z, d = Math.hypot(dx, dz); a = Math.atan2(dx, dz); if (d < want) a = d < want * .6 ? a + Math.PI : null; else if (d < 9 && me.hp < me.maxHp * .35 && !friend && !chest) a += 2.2; }
    if (this.last) { const m = Math.hypot(me.pos.x - this.last.x, me.pos.z - this.last.z); this.still = a !== null && m < dt * 1.2 ? (this.still || 0) + dt : 0; if (this.still > .7) { this.still = 0; this.dt = .8; this.side *= -1; } } this.last = me.pos.clone(); if (this.dt > 0) { this.dt -= dt; if (a !== null) a += this.side * 1.4; }
    if (a !== null) { const r = a - cam.yaw, y = Math.cos(r), x = -Math.sin(r); if (y > .38) I.down.up = true; if (y < -.38) I.down.back = true; if (x > .38) I.down.right = true; if (x < -.38) I.down.left = true; cam.yaw += Math.atan2(Math.sin(a - cam.yaw), Math.cos(a - cam.yaw)) * Math.min(1, dt * 1.5); }
  }
}
/** answers every card screen at once */
export function autoCards(ui, pick) { const show = async o => { const i = pick ? pick(o) : Math.random() * o.cards.length | 0, c = o.cards[i]; return { i, id: typeof c === 'string' ? c : c.id }; }; ui.cards.show = show; ui.cards.hide = () => {}; ui.cards.set = () => {}; ui.evolve.show = async o => { const l = o.form === 'base' ? ['a', 'b'] : [o.form + '1', o.form + '2']; return pick ? l[pick({ ...o, kind: 'evolve', cards: l })] : l[Math.random() * 2 | 0]; }; ui.evolve.hide = async () => {}; }
