// The words round the three dragon runs (game/dragon_runs.js): Lio, who has hung up wreaths and would love to be
// beaten; Halcyon, who has been looking for somebody to race for nine hundred years; Sister Vela, whose temple is in
// the way; and the job that counts all three.
import { LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import { ROUTES } from './run_routes.js';
import { RUNS, RUN_IDS } from './dragon_runs.js';
import { fmtTime } from './skyrings.js';

const F = g => g.prog.flags, Q = g => g.quests, runs = g => { const S = g.eras && g.eras.sky && g.eras.sky.sys, R = S && S.riding; return R && R.runs; };
const start = id => { const p = ROUTES.find(r => r.id === id).pts[0]; return () => [p[0], p[2], p[1]]; }, best = (g, id) => { const D = runs(g), b = D && D.best(id); return b ? ` (your best: ${fmtTime(b)})` : ''; };
const TEXT = {
  falls: g => `Fly *The Long Splash* with *Nimbus* in less than *${fmtTime(RUNS.falls.beat)}*${best(g, 'falls')}`,
  stair: g => `Fly *The Morning Stair* faster than *Cirrus* did, *${fmtTime(RUNS.stair.beat)}*${best(g, 'stair')}`,
  storm: g => `Race *Halcyon* round *Stormcrown*, and be home first${best(g, 'storm')}`
};
Object.assign(QUESTS, {
  runs: { kind: 'side', era: 'sky', title: 'Faster Than the Wind', giver: 'A wreath of cloud', desc: 'Wreaths of cloud hang in the open sky, and the first of each row is of gold. Lio has hung one row along the waterfalls, with eleven kites and no sleep. One was flown before breakfast by seven young dragons, back when there were seven. And one goes round a storm bird\'s mountain, and she has been waiting for somebody to race for about nine hundred years.',
    steps: RUN_IDS.map(id => ({ id, text: TEXT[id], where: start(id), check: g => { const D = runs(g); return !!D && D.won(id); } })), reward: { amber: 250, items: { dew: 3 } } }
});

Object.assign(LINES, {
  lio_r0: { t: 'You\'re back! Okay. Okay okay okay. I\'ve hung *wreaths* up. Out in the sky. Out of cloud! Tamsin let me have the leftovers.', c: [{ t: 'How did you get out there?', n: 'lio_r1' }, { t: 'What are they for?', n: 'lio_r2' }] },
  lio_r1: { t: 'With *kites*. Eleven of them. It took all night. Nobody ever says I\'m not allowed to stand on the dock and hold a string.', n: 'lio_r2' },
  lio_r2: { t: 'Through the gold one by Heartspring\'s waterfall, and then all of them, down along the water and under the Cascades and *through the big fall*. I call it *The Long Splash*. My red kite did it in fifty-two seconds exactly.', c: [{ t: 'And where is your red kite now?', n: 'lio_r3' }, { t: 'Fifty-two seconds? Easy.', n: 'lio_r4' }] },
  lio_r3: { t: 'It didn\'t have a string on. So... it\'s very *free* now.', n: 'lio_r4' },
  lio_r4: { t: 'If you beat it I\'ll... I haven\'t got anything. If you beat it I\'ll tell *everybody*.', do: g => { F(g).lioRun = 1; Q(g).start('runs'); } },
  lio_rw: { t: g => `I SAW! I saw all of it! You went *through the waterfall*! ${fmtTime((g.prog.runs.falls || {}).best || 0)}! That is the fastest thing I have ever seen, and I have seen Wren when the milk boils over!`, c: [{ t: 'You hung them well, Lio.', n: 'lio_rw2' }, { t: 'I\'m soaked.', n: 'lio_rw2' }] },
  lio_rw2: { t: '...When I\'m a Windkeeper I\'m going to have a *hundred* wreaths. And Nimbus doesn\'t have to pay to get in.', do: g => { F(g).lioRunWon = 1; } },
  roc_race: { s: 'halcyon', t: 'A *race*? Small one. I have asked every bird that ever flew past this mountain, and for nine hundred years they have all just eaten.', n: 'roc_race2' },
  roc_race2: { s: 'halcyon', t: 'Round my mountain, down and *under* it, and home through the crown. There is a gold wreath beside my nest. Come through it with the young one, and I will be at your side before you have counted your feathers.', c: [{ t: 'I haven\'t got any feathers.', n: 'roc_race3' }, { t: 'See you there.' }] },
  roc_race3: { s: 'halcyon', t: 'You have one. I gave it to you. *Hold on to it.*' },
  roc_rw: { s: 'halcyon', t: 'You passed me! In my own sky, in my own storm! Do you know how long it is since I have seen anybody\'s *tail*?', c: [{ t: 'You let us win.', n: 'roc_rw2' }, { t: 'You are very fast.', n: 'roc_rw3' }] },
  roc_rw2: { s: 'halcyon', t: 'I did *not*. I have never let anybody win anything. Ask the winds. They still complain about it.', n: 'roc_rw3' },
  roc_rw3: { s: 'halcyon', t: 'I laughed so much that I dropped a perfectly good thunderclap. Tell the young one that it may wear my colours now. And come back when I have practised.', do: g => { F(g).rocRun = 1; } },
  vela_r0: { t: 'Somebody flew round my temple this morning. And over it. And *under* it. Sixty years ago I would have written a letter.', c: [{ t: 'Sorry, Sister.', n: 'vela_r1' }, { t: 'What would it have said?', n: 'vela_r1' }] },
  vela_r1: { t: 'My teacher\'s teacher wrote in the day-book that seven of them used to come past before breakfast, and that the youngest always came last, and always took a bow. I had stopped believing that page. *Do it again tomorrow.*', do: g => { F(g).velaRun = 1; } }
});
LINES.roc_idle.c.splice(LINES.roc_idle.c.length - 1, 0, { t: 'Do you ever race?', n: 'roc_race', if: g => F(g).nimFly });

let hooked = false;
export function hookRunTalk() {
  if (hooked) return; hooked = true; const { lio, vela, halcyon } = TALK, won = (g, id) => !!(g.prog.runs && g.prog.runs[id] && g.prog.runs[id].won), flown = (g, id) => !!(g.prog.runs && g.prog.runs[id]);
  TALK.lio = g => { const id = lio(g); if (id !== 'lio_idle') return id; if (F(g).lioNim && !F(g).lioRun && !won(g, 'falls')) return 'lio_r0'; if (won(g, 'falls') && !F(g).lioRunWon) return 'lio_rw'; return id; };
  TALK.halcyon = g => { const id = halcyon(g); return id === 'roc_idle' && won(g, 'storm') && !F(g).rocRun ? 'roc_rw' : id; };
  TALK.vela = g => { const id = vela(g); return id === 'vela_idle' && flown(g, 'stair') && !F(g).velaRun ? 'vela_r0' : id; };
}
