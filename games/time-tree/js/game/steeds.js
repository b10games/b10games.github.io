// Everything the journal's Steeds page (ui/steeds.js) says about what Sprig can ride: who they are, where they live, how
// to call them, what their keys do, how quick they are, what they can show, and a riddle for the ones not found yet.
// (How they really move: actors/riding.js, board.js, car.js and dragon.js.)
import { fmtTime } from './skyrings.js';
import { RUNS } from './dragon_runs.js';
import { STEEDS } from '../actors/riding.js';
import { BOARD } from '../actors/board.js';
import { LARK } from '../actors/car.js';
import { FLY } from '../actors/dragon.js';

const kmh = v => Math.round(v * 3.6);
const G = STEEDS.glimmerhorn;
// bars: how full (0 to 1) and what stands behind it. show: what it can do on the stage ([what, name])
export const MOUNTS = [
  { id: 'glimmerhorn', name: 'Glimmerhorn', title: 'Spirit of Whisperwood', era: 'forest', icon: 'stag', color: '#ffe6a0', has: S => !!(S.flags.gloamhorn && S.flags.glimbond),
    text: 'The great stag of Whisperwood. The Gloom held him for seven nights, and a small sprout with a soft blade set him free. He is proud and gentle, and he never forgets a kindness. Where he gallops, flowers open for a moment, even in the Gloom.',
    home: 'Lives in Whisperwood, in the Magic Forest. He hears you anywhere in his forest.', call: 'KeyH', callText: 'Call him. He gallops in from between the trees.',
    keys: [['E', 'Climb on · climb off'], ['W A S D', 'Steer'], ['Shift', 'Gallop'], ['Space', 'Leap over streams, logs and fences'], ['Left button', 'Antler Sweep: throws creatures aside']],
    bars: [['Top speed', G.gallop / 60, kmh(G.gallop) + ' km/h'], ['Turning', 0.72, 'Quick'], ['Leaps', 0.62, 'Long and high'], ['Water', 0.4, 'Swims slowly']],
    show: [['go', 'Gallop'], ['leap', 'Leap'], ['sweep', 'Antler Sweep']],
    riddle: 'Something great walks the fen beyond Whisperwood, and it has thorns where its flowers should be. It was not always angry.' },
  { id: 'nimbus', name: 'Nimbus', title: 'The last cloud dragon', era: 'sky', icon: 'dragon', color: '#a9e4ff', has: S => !!S.flags.nimbus,
    text: 'The last of the cloud dragons that stayed. Nimbus kept two cold eggs company for two hundred years, all alone at the end of the sky, until somebody small came up the Wind Stair and sang. Likes: being scratched behind the horns, songs, wigs of cloud. Does not like: thunder.',
    home: 'Lives on the Roost, far in the west of the Sky Isles. Hears you all over the sky.', call: 'KeyH', callText: 'Whistle. If you fall off an island, Nimbus comes by itself.',
    keys: [['E', 'Climb on · jump off · on foot by its head: stroke it'], ['Mouse', 'Look up and down to climb and dive'], ['Shift', 'Fly fast (it costs breath)'], ['Space · C', 'Up and down'], ['Q', 'Roll'], ['Left button', 'Cloud breath']],
    bars: [['Top speed', FLY.sprint / 60, kmh(FLY.sprint) + ' km/h'], ['In a dive', FLY.dive / 80, kmh(FLY.dive) + ' km/h'], ['Turning', 0.55, 'Wide and soft'], ['Height', 1, 'Sky high']],
    show: [['go', 'Fly'], ['dive', 'Dive'], ['roll', 'Roll'], ['breath', 'Cloud breath'], ['rest', 'Rest']],
    riddle: 'Far in the west, higher than any bridge goes, somebody has been keeping something warm for a very long time.' },
  { id: 'sparrow', name: 'Sparrow', title: 'Hoverboard', era: 'city', icon: 'board', color: '#8ff0ff', has: S => !!S.flags.hoverboard,
    text: 'Four plates of a Scrap Hound, two gold wings, and in the middle a gravity core that once held up a machine as big as a tower. Rook built her in ten seconds, after thinking about it for a year. "Small things fly best," said Rook, and did not know why.',
    home: 'Folded in your bag, everywhere in Neon City.', call: 'KeyH', callText: 'Throw her down and hop on.',
    keys: [['E', 'Step off'], ['W A S D', 'Ride: hard turns make her slide'], ['Shift', 'Boost'], ['Space', 'Hop · hold and let go: Gravity Leap · hold in the air: float down'], ['Left button', 'Spin: knocks machines away']],
    bars: [['Top speed', BOARD.boost / 60, kmh(BOARD.boost) + ' km/h'], ['Turning', 0.95, 'On a coin'], ['Leaps', 0.8, 'Low roofs'], ['Water', 1, 'Skims over it']],
    show: [['go', 'Boost'], ['leap', 'Gravity Leap'], ['spin', 'Spin']],
    riddle: 'A mechanic in Lumen Row says the board is as good as done. It only needs a heart.' },
  { id: 'lark', name: 'The Lark', title: 'Flying car', era: 'city', icon: 'car', color: '#ff8adf', has: S => !!S.flags.lark,
    text: 'Vesper Kade built her to win races, then parked her and grew up. When the Heartlines went dark she dropped onto her pad like a sleepy pigeon. Now she hums again, and Byte is quite sure he did it.',
    home: 'Wherever you left her in Neon City.', call: 'KeyC', callText: 'Call her. She comes down out of the sky beside you.',
    keys: [['E', 'Get in · get out'], ['W A S D', 'Fly'], ['Space · C', 'Up and down'], ['Shift', 'Boost'], ['Alt', 'Ease off'], ['Left button', 'Horn']],
    bars: [['Top speed', LARK.boost / 60, kmh(LARK.boost) + ' km/h'], ['Turning', 0.5, 'Wide when fast'], ['Height', 0.72, 'Over every tower'], ['Water', 1, 'What water?']],
    show: [['go', 'Fly'], ['climb', 'Climb'], ['roll', 'Roll']],
    riddle: 'By the yard of Kade Labs stands something with a glass roof and a cold nose. It dreams of the bay.' }
];
export const MOUNT = Object.fromEntries(MOUNTS.map(m => [m.id, m]));

// how each of Nimbus's coats is won
export const COAT_HOW = {
  dawn: 'What Nimbus hatched in',
  dusk: `Fly ${RUNS.falls.name} faster than ${RUNS.falls.who}`,
  aurora: `Fly ${RUNS.stair.name} faster than ${RUNS.stair.who} did`,
  storm: 'Beat Halcyon round Stormcrown',
  sunrise: 'Seven sunrises, brought home to where they are missed',
  silver: 'Tie a strip of red to one horn, and see how far it gets'
};
export const COAT_IDS = Object.keys(COAT_HOW);
export const hasCoat = (S, id) => id === 'dawn' || !!(S.coats && S.coats[id]);

// little facts about the two of them, for the page ([what, how much])
export function facts(S, id) {
  const F = [];
  if (id === 'nimbus') {
    const n = Object.keys(S.pearls || {}).length; if (S.flags.pearls || n) F.push(['Sunpearls', `${n} of 7`]);
    if (S.flags.hatched) F.push(['Hatchlings', 'Cirra and Tuft']);
    for (const r in RUNS) { const b = S.runs && S.runs[r] && S.runs[r].best; if (b) F.push([RUNS[r].name, fmtTime(b) + (S.runs[r].won ? ' ★' : '')]); }
  }
  if (id === 'lark' && S.ringBest) F.push(['Sky Rings', fmtTime(S.ringBest)]);
  return F;
}
