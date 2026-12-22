// How much health Sprig has: 100, and +10 for every Root Shrine woken in the forest, every Windharp singing
// in the Sky Isles and every Heartline Relay lit in Neon City. (Each age heals in its own way, but they all
// make Sprig stronger the same way, so it is worked out in one place.)
const SHRINES = ['glade', 'hollow', 'whisper', 'arena', 'fen', 'tree', 'amber', 'lake', 'ruins'];
export function strengthOf(prog) {
  const n = o => Object.keys(o || {}).filter(k => o[k]).length;
  const shrines = SHRINES.filter(k => prog.healed && prog.healed[k]).length;
  return 100 + (shrines + n(prog.harps) + n(prog.relays)) * 10;
}
export function applyStrength(app) {
  const Pl = app.player; if (!Pl || !app.prog) return;
  const max = strengthOf(app.prog) + (app.gear ? app.gear.hpBonus() : 0), was = Pl.maxHp; Pl.maxHp = max;
  if (max > was) Pl.hp += max - was;
  Pl.hp = Math.min(Pl.hp, max);
}
