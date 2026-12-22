// "A Strip of Red", the third thread of time: the words and the quest. In Year 0 the last cloud dragon was all alone,
// until its two eggs hatched. In Year 1,024 the sky over the forest is full of dragons, and one of them lies in the
// Amber Fields, as big as a hill, with a faded strip of red round one horn. Somebody has to go and tie it there. In
// Year 12,000 it is a dragon of stone, and the city still ties red ribbons to its horns.
// What happens is in ribbon.js, the places are in world/dragon_sites.js.
import { P } from '../world/forest_terrain.js';
import { NAMES, LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import './pearl_story.js';

const F = g => g.prog.flags, Q = g => g.quests, rib = g => g.threads && g.threads.ribbon;
export const SPOT = P.elder;                 // the same spot in all three ages: where the nest was

Object.assign(NAMES, {
  oldnimbus: { name: 'Old Nimbus', title: 'Cloud dragon, 1,024 years old', color: '#cfe4ff' },
  sleepstone: { name: 'The Sleeping Stone', title: 'Amber Fields', color: '#cfd8c4' },
  oldshell: { name: 'An old eggshell', title: 'Amber Fields', color: '#ffd9ea' },
  obstacle: { name: 'Obstacle 114', title: 'Amber Yards', color: '#ffd27a' },
  dragonplaque: { name: 'Plaque', title: 'Dragon Square', color: '#8ff0ff' },
  stonedragon: { name: 'The Stone Dragon', title: 'Dragon Square', color: '#d8dccf' },
  chalk: { name: 'Chalk, low down', title: 'Dragon Square', color: '#ffffff' }
});

const night = g => g.sky && g.sky.night > 0.5;
Object.assign(LINES, {
  // ---------- before the eggs have hatched: a dragon of stone, alone ----------
  sleepstone_0: { t: 'A hill shaped like a dragon. Or a dragon shaped like a hill. There is moss on its eyelids. It lies curled round an empty place, *as if something small should have been there*.', n: 'sleepstone_1' },
  sleepstone_1: { t: g => night(g) ? 'You put your ear to the stone. Very far down, slower than you can count, something is humming. It only knows the first half of the tune.' : 'In Mossbrook they say that it hums on cold nights. Nobody knows the tune. Nobody has ever heard the end of it.', n: 'sleepstone_2' },
  sleepstone_2: { if: g => !!F(g).nimbus, t: 'You know this face. You know where it likes to be scratched. ...*It hasn\'t happened yet.* Somewhere up in Year 0 there are two eggs in a nest, and there is still time.' },
  obstacle_0: { t: '*OBSTACLE 114.* Natural stone, 900 tons, shape unknown. Too heavy to move. The streets have been built round it. Please do not park on it.', n: 'obstacle_1' },
  obstacle_1: { if: g => !!F(g).nimbus, t: 'You lay your hand on the cold nose. It has been a very long time since anybody did.' },

  // ---------- Old Nimbus ----------
  old_0: { t: '...Small friend. You are *late*.', c: [{ t: 'Nimbus?!', n: 'old_1' }, { t: 'You got BIG.', n: 'old_1b' }] },
  old_1b: { t: 'One of us had to.', n: 'old_1' },
  old_1: { t: 'One thousand and twenty-four winters. I counted. The first hundred were long.', n: 'old_2' },
  old_2: { t: 'I was the last one. Do you remember? Then you came up the wind on a leaf, and sang *all* the wrong notes.', n: 'old_3' },
  old_3: { t: 'Now look up. Cirra\'s children. And theirs, and theirs, and theirs. They are very loud. I would not have it any other way.', c: [{ t: 'What is that round your horn?', n: 'old_4' }] },
  old_4: { t: 'This? It was longer, once. And redder.', c: [{ t: 'It looks like my scarf.', n: 'old_5' }, { t: 'Who tied it there?', n: 'old_5' }] },
  old_5: { t: g => F(g).redTied ? 'You did. You stood on your toes, and you said: *so I can find you*. And you did.' : 'You did.', n: 'old_6' },
  old_6: { if: g => !F(g).redTied, else: 'old_8', t: '...Ah. *Not yet?* Then I have said too much. Or exactly enough. It is so hard to tell, with you.', n: 'old_7' },
  old_7: { t: 'You will find me on the Roost, chasing my own tail. Tie it well. It has to last. You said something when you did it: *so I can find you*. And look. You did.', do: g => { F(g).oldMet = 1; } },
  old_8: { t: 'It has itched for a thousand years. I would not give it back for all the clouds there are.', do: g => { F(g).oldMet = 1; } },
  // after that: he has a great deal of time
  old_wait: { t: 'Up on the Roost, small friend. In Year 0. A strip of red, round the left horn. *Your* left. No. Mine.', c: [{ t: 'Tell me about the dragons.', n: 'old_d0' }, { t: 'Does it hurt, to be so old?', n: 'old_s0' }, { t: 'I\'ll go and tie it.' }] },
  old_hub: { t: g => night(g) ? 'Listen. *That* is the whole song, from the top of the sky to the bottom. When I was small, I had to sing all of the parts myself.' : F(g).stoneSeen && !F(g).oldStone ? 'You have been to see me. Further down. ...I can smell it on you: rain, and lamps, and a great many ribbons.' : 'Sit, small friend. I have a great deal of time.', c: [{ t: 'I saw the stone dragon.', n: 'old_e0', if: g => !!F(g).stoneSeen }, { t: 'Tell me about the dragons.', n: 'old_d0' }, { t: 'Did you know a boy named Orin?', n: 'old_o0', if: g => !!F(g).metOrin }, { t: 'I just wanted to see you.', n: 'old_bye' }] },
  old_d0: { t: 'Forty-one, this morning. The two in my hair are *Drizzle* and *Thunder*. They are four years old. They are going to be very good at ears.', n: 'old_d1' },
  old_d1: { t: 'We carry the rain from the sea to the fields. It is good work. You take it on your back when it is grey, and you put it down where it is yellow, and when you come by again it is green.' },
  old_s0: { t: 'Only in the left wing, and only when it is sunny. When my time comes, I will lie down just here, and be stone. Do not be sad, small friend. Stone is only sleeping *very* well.' },
  old_o0: { t: 'The one with the blue ribbon. He came up here every spring, for years. He could not bear it when the old ones went to stone. I told him: it does not hurt.', n: 'old_o1' },
  old_o1: { t: 'He did not believe me. One spring he did not come. ...If you see him, small friend, before I do: tell him that the eggs hatched. I think he has forgotten.', do: g => { F(g).oldOrin = 1; } },
  old_e0: { t: 'Was it a good place? Were there children?', c: [{ t: 'They write to you with chalk.', n: 'old_e1' }, { t: 'They tie red ribbons to your horns.', n: 'old_e1' }] },
  old_e1: { t: '*(The whole hill laughs. Two small dragons fall off it.)* Then it is a very good place. Thank you for telling me the end. It is a great comfort to know that one is going to be a *slide*.', do: g => { F(g).oldStone = 1; } },
  old_bye: { t: 'And I you. Every time. *Every* time.' },
  oldshell_0: { t: 'Half of an eggshell, big enough to sit in. It is older than Mossbrook, and it still smells a little of rain. Somebody has planted forget-me-nots in it, and somebody has gone on watering them.' },

  // ---------- Year 12,000: Dragon Square ----------
  dragonplaque_0: { t: '*NIMBUS.* Cloud dragon, hatched before the first day was counted. Carried the rain to the fields for nine thousand years, then lay down here, where the nest once was. The streets were built around.', n: 'dragonplaque_1' },
  dragonplaque_1: { t: 'Every spring the city ties new red ribbons to the stone dragon\'s horns. *Nobody remembers who began it.*', n: 'dragonplaque_2' },
  dragonplaque_2: { if: g => !!F(g).redTied, t: 'You do.' },
  stonedragon_0: { t: g => night(g) ? 'You lay your hand on the great stone nose. It is warm. It must be the sun. ...It is the middle of the night.' : 'You lay your hand on the great stone nose. It is worn quite smooth, just there, by twelve thousand years of hands.', n: 'stonedragon_1' },
  stonedragon_1: { if: g => !!F(g).oldMet, t: 'Stone is only sleeping *very* well.' },
  chalk_0: { t: 'Somebody small has written on the big paw with chalk: *hi nimbus. you are the best hill. i went down your tail 14 times. love pixel*' },

  // ---------- what people say, in an age that has always had dragons ----------
  thistle_d0: { t: 'Dragons are flying low today. That\'ll be rain by supper. *Good* dragons.', c: [{ t: 'Since when are there dragons?!', n: 'thistle_d1' }, { t: 'Aren\'t they wonderful?', n: 'thistle_d2' }] },
  thistle_d1: { t: 'Since *when*? Since always, you daft bean. Who did you think carried the rain?', do: g => { F(g).thistleDragon = 1; } },
  thistle_d2: { t: 'They\'re all right. One of them sat on my shed. It\'s a very flat shed now. But you should see my pumpkins.', do: g => { F(g).thistleDragon = 1; } },
  pip_d0: { t: 'I counted forty-one dragons! Posy says forty-two, but she counted a cloud. The BIG one sleeps out in the Amber Fields. My gran sat on him when she was little. *Her* gran did too!', do: g => { F(g).pipDragon = 1; } },
  juno_d0: { t: 'Careful with that bowl, sweetie. There\'s a dragon that comes past at noodle time. Swoops right down the street. Never pays. Always says thank you, though.', do: g => { F(g).junoDragon = 1; } },
  pixel_d0: { t: 'Have you been to Dragon Square? You can slide ALL the way down the tail! I wrote him a letter. On his foot. So he can\'t lose it.', do: g => { F(g).pixelDragon = 1; } }
});

Object.assign(TALK, {
  sleepstone: () => 'sleepstone_0', obstacle: () => 'obstacle_0', oldshell: () => 'oldshell_0', dragonplaque: () => 'dragonplaque_0', stonedragon: () => 'stonedragon_0', chalk: () => 'chalk_0',
  oldnimbus: g => !F(g).oldMet ? 'old_0' : F(g).redTied ? 'old_hub' : 'old_wait'
});
let hooked = false;
export function hookRibbonTalk() {
  if (hooked) return; hooked = true; const { thistle, pip, juno, pixel } = TALK, once = (old, flag, line) => g => F(g).hatched && F(g).dragonSky && !F(g)[flag] ? line : old(g);
  TALK.thistle = once(thistle, 'thistleDragon', 'thistle_d0'); TALK.pip = once(pip, 'pipDragon', 'pip_d0'); TALK.juno = once(juno, 'junoDragon', 'juno_d0');
  // (Pixel has a car to find first)
  TALK.pixel = g => { const id = pixel(g); return id === 'pixel_idle' && F(g).hatched && !F(g).pixelDragon ? 'pixel_d0' : id; };
}

const nim = g => { const R = g.riding, n = R && R.n; return n && n.pos ? [n.pos.x, n.pos.z, n.pos.y + 5] : null; };
Object.assign(QUESTS, {
  ribbon: { kind: 'thread', era: 'forest', title: 'A Strip of Red', giver: null, desc: 'Two dragon eggs hatched in Year 0, and far down the river of time something has changed. Something big. Quite a lot of it has wings.',
    steps: [
      { id: 'see', era: 'forest', text: 'See what has changed in the *Magic Forest*. *Look up.*', where: () => null, check: g => !!F(g).dragonSky || !!F(g).oldMet },
      { id: 'old', era: 'forest', text: 'Find where the dragons are circling, far out in the *Amber Fields*', where: () => [SPOT.x, SPOT.z, 60], check: g => !!F(g).oldMet },
      { id: 'tie', era: 'sky', text: 'Tie a strip of red round *Nimbus\'s* horn, in *Year 0*', where: nim, check: g => !!F(g).redTied },
      { id: 'city', era: 'city', text: 'The same spot, in *Year 12,000*: go to the *Amber Yards*', where: () => [SPOT.x, SPOT.z, 16], check: g => !!F(g).stoneSeen }
    ], reward: { amber: 300, items: { dew: 3 } } }
});
export const wantsTie = g => !!F(g).nimbus && !F(g).redTied && Q(g).on('ribbon', 'tie');
