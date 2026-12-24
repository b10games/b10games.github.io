// The way up in Neon City (Year 12,000): when the quest marker is high up on a roof or a platform and Sprig is down in the
// street, it first leads to the foot of the grav-lift that goes up there.
export class CityGuide {
  constructor(app, era) { this.app = app; this.E = era; }
  reset() {}
  // the lift that goes up to t [x, z, y], or null (nothing up there, or Sprig is up there already, or flying)
  lift(t) {
    const P = this.app.player; if (!t || t[2] === undefined || P.forceMode === 'drive') return null;
    const floor = P.groundHeight(t[0], t[1], t[2]); if (floor - P.pos.y < 5) return null;
    let best = null, bd = 90;
    for (const L of this.E.lifts.lifts) { if (Math.abs(L.roof - floor) > 3) continue; const d = Math.hypot(t[0] - L.x, t[1] - L.z); if (d < bd) { bd = d; best = L; } }
    return best;
  }
  lead(t) {
    const L = this.lift(t); if (!L) return t;
    const F = this.app.prog.flags, P = this.app.player.pos;
    if (!F.liftTip && Math.hypot(L.x - P.x, L.z - P.z) < 70) { F.liftTip = 1; this.app.hud.toast('It is up on a <b>roof</b>. Step into the <b>grav-lift</b>: it carries Sprig all the way up', '#9ff4ff'); }
    return [L.x, L.z, L.y0 + 3, 'Grav-lift', 'lift'];
  }
  points() { return []; }
}
