// Neon City's story: how the way to Year 12,000 opens, and the first walk through the far future. (Its people,
// Dr. Vesper Kade and her robot Byte, and the Heartline Relays come next; see ROADMAP.md.)
import { QUESTS } from './quests.js';

const near = (g, x, z, r) => Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < r;
const portalAt = (g) => { const P = g.era && g.era.portal; return P ? [P.x, P.z, P.gy + 9] : null; };
const cityAt = (x, z, y = 6) => (g) => g.era && g.era.id === 'city' ? [x, z, g.era.groundAt(x, z) + y] : null;
const PLAZA = [-40, -60], MARKET = [150, 880], LABS = [780, -640];

Object.assign(QUESTS, {
  future: { kind: 'main', title: 'A Light from Far Ahead', desc: 'When the five harps sang, the Green Door flickered with a pink light that was not there before. Something very far ahead in time is answering the song.',
    steps: [
      { id: 'door', era: 'any', text: 'Go to a *Green Door* and see what changed', where: portalAt, check: g => !!(g.era.portal && near(g, g.era.portal.x, g.era.portal.z, 16)) },
      { id: 'step', era: 'any', text: 'Step through the *Green Door* into *Year 12,000* (E)', where: portalAt, check: g => !!g.prog.flags.cityVisited }
    ], reward: { amber: 60, items: { dew: 2 } }, next: 'neon' },
  neon: { kind: 'main', era: 'city', title: 'Year 12,000', desc: 'The Door opened onto a city of towers and neon, grown up around a Time Tree eleven thousand years older. Its silver bark is wrapped in machines, and its light has gone out here too.',
    steps: [
      { id: 'plaza', text: 'Follow one of the dark *Heartlines* out of *Heartline Plaza*', where: cityAt(PLAZA[0] + 175, PLAZA[1] + 40), check: g => !near(g, PLAZA[0], PLAZA[1], 178) },
      { id: 'market', text: 'Find *Lumen Row*, the night market down by the canal', where: cityAt(...MARKET), check: g => near(g, ...MARKET, 130) },
      { id: 'labs', text: 'Find out who built the glowing spire at *Kade Labs*', where: cityAt(LABS[0], LABS[1], 12), check: g => near(g, ...LABS, 130) }
    ], reward: { amber: 80, items: { dew: 2 } }, next: null }
});
