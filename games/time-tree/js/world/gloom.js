// The Gloom in an age: where it lies (its zones: [x, z, how far it reaches, how strong]), how deep it is at a point, and how
// it is healed, by a wave that runs out from a shrine, a harp or a relay. All three ages work the same way:
//   Object.assign(ForestEra.prototype, gloomOf(ZONES));
import { U, NCORR, smooth } from '../core/engine.js';

export function gloomOf(ZONES, { speed = 26, cap = 60 } = {}) {
  const IDS = Object.keys(ZONES);
  return {
    // how much of it is left in the places that nobody has healed yet (it was the empty hollow that fed it: when the Heart is
    // home again there is only a shadow of it; heart.js)
    dim: 1,
    setDim(k) { this.dim = k; if (this.app.era === this) this.showGloom(); },
    showGloom() { IDS.forEach((id, i) => { const z = ZONES[id]; U.uCorr.value[i].set(z[0], z[1], z[2], z[3] * this.dim); }); },
    // this age becomes the one being played: its Gloom goes into the shaders
    activate() { this.showGloom(); for (let i = IDS.length; i < NCORR; i++) U.uCorr.value[i].set(0, 0, 0, 0); this.applyHeal(); },
    // how deep in the Gloom a point is (0..1), the same as the shaders work it out (without the wobble)
    corrAt(x, z) {
      let c = 0;
      for (const id of IDS) {
        const Z = ZONES[id], d = Math.hypot(x - Z[0], z - Z[1]); if (d >= Z[2]) continue;
        let k = Z[3] * this.dim * (1 - smooth(Z[2] * 0.6, Z[2], d));
        const h = this.healed[id]; if (h && h.r > 0) k *= smooth(h.r - 9, h.r, Math.hypot(x - h.x, z - h.z));
        c = Math.max(c, k);
      }
      return c;
    },
    // start (or finish at once) the healing of a zone from a point
    heal(id, x, z, instant) {
      const Z = ZONES[id]; if (!Z) return;
      const reach = Math.hypot(Z[0] - x, Z[1] - z) + Z[2] + 30;
      this.healed[id] = { x, z, r: instant ? reach : 0.1, target: reach, glow: instant ? 0 : 1, speed };
      this.applyHeal();
    },
    isHealed(id) { const h = this.healed[id]; return !!h && h.r >= h.target - 1; },
    applyHeal() { IDS.forEach((id, i) => { const h = this.healed[id], v = U.uHeal.value[i]; if (h) v.set(h.x, h.z, h.r, h.glow); else v.set(0, 0, 0, 0); }); },
    // healing waves roll outwards, then their glow fades (called every frame)
    healWaves(dt) {
      let changed = false;
      for (const id in this.healed) {
        const h = this.healed[id];
        if (h.r < h.target) { h.speed = Math.min(h.speed + dt * 10, cap); h.r = Math.min(h.target, h.r + h.speed * dt); changed = true; }
        else if (h.glow > 0) { h.glow = Math.max(0, h.glow - dt * 0.6); changed = true; }
      }
      if (changed) this.applyHeal();
    }
  };
}
