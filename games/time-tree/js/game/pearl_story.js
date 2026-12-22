// The words round the Sunpearls (game/sunpearls.js): the two quests, what is written in the places that only wings can
// reach, and what people say when the last two dragon eggs in the sky have hatched. Seven name stones in the Hall of
// Winds tell what became of Nimbus's brothers and sisters: none of them says *died*. That is the other half of what
// young Orin is so afraid of.
import * as T from '../world/sky_terrain.js';
import { NEST } from '../world/roost_nest.js';
import { NAMES, LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import { NEED } from './sunpearls.js';

const F = g => g.prog.flags, Q = g => g.quests, pearls = g => { const S = g.eras && g.eras.sky && g.eras.sky.sys, R = S && S.riding; return R && R.pearls; };
const near = g => { const H = pearls(g), q = H && H.nearest(); return q ? [q.p.x, q.p.z, q.p.y + 2.5] : nest(); }, nest = () => [NEST.x, NEST.z, T.height(NEST.x, NEST.z) + 5];

Object.assign(QUESTS, {
  warmth: { kind: 'side', era: 'sky', title: 'The First Kind of Warmth', giver: 'An egg that knocks', desc: 'The last two dragon eggs in the world have been cold for two hundred years. A fire is no good. They want the *first* kind of warmth, the kind the sun had on its very first morning, and there is a little of it left: seven Sunpearls, in places that only wings can reach.',
    steps: [
      { id: 'first', text: 'Find a *Sunpearl* together with *Nimbus* (it turns its head when one is near, and the map has a riddle for each)', where: near, check: g => { const H = pearls(g); return !!H && H.found > 0; } },
      { id: 'lay', text: 'Lay the *Sunpearl* by the eggs, up in the *nest*', where: nest, check: g => { const H = pearls(g); return !!H && H.laid > 0; } },
      { id: 'warm', text: g => { const H = pearls(g); if (!H) return 'Warm the eggs'; const n = H.laid, b = H.bag; return n + b >= NEED ? `Bring the *${b} Sunpearl${b > 1 ? 's' : ''}* home to the *nest*` : `Find more *Sunpearls* for the eggs (${n + b} of ${NEED})`; }, where: g => { const H = pearls(g); return H && H.laid + H.bag >= NEED ? nest() : near(g); }, check: g => !!F(g).hatched }
    ], reward: { amber: 300, items: { dew: 3 } } },
  morning: { kind: 'side', era: 'sky', title: 'The First Morning', giver: 'Seven small suns', desc: 'Five were enough for two eggs. But there were seven, once, and they all belong to the same morning. What happens when they lie side by side again?',
    steps: [{ id: 'all', text: g => { const H = pearls(g); if (!H) return 'Bring all seven *Sunpearls* together'; return H.found >= 7 ? 'Lay the last *Sunpearls* in the *nest*' : `Find the last *Sunpearls* (${H.found} of 7)`; }, where: g => { const H = pearls(g); return H && H.found >= 7 ? nest() : near(g); }, check: g => !!F(g).morning }], reward: { amber: 250 } }
});

// ---------- what is written there ----------
const WIND = {
  cirrus: ['CIRRUS, the eldest', 'Slept the longest and rose the highest. *Became the thin white clouds that tell you tomorrow will be fine.* Scratched underneath, with seven different claws: \"Round the temple before breakfast: 52.\" And very small, at the bottom: \"I was first ONCE.\"'],
  squall: ['SQUALL', 'Never once came in quietly. *Became the wind that slams your door, and then holds it open for you.*'],
  halo: ['HALO', 'Always sat in front of the lamp. *Became the ring round the moon.*'],
  nacre: ['NACRE', 'Could not go past a puddle without looking in it. *Became all the colours in the rain.*'],
  mizzle: ['MIZZLE', 'Cried at everything, and mostly from joy. *Became the rain that is so fine that you have to go out and stand in it.*'],
  brume: ['BRUME', 'Hid so well that the others are still looking. *Became the mist in the morning.*'],
  nimbus: ['NIMBUS, the youngest', 'The bed is much too big. Under the name there is nothing yet, only a great deal of empty stone. *Somebody has polished it.*']
};
Object.assign(NAMES, {
  docklog: { name: 'The Harbour Log', title: 'The Old Dock, under Aerie', color: '#ffd9a0' },
  cavepic: { name: 'The Painted Wall', title: 'Older than the year 0', color: '#8ff0f0' },
  olddragon: { name: 'The Old Dragon', title: 'Dragonrest', color: '#f0e6d0' }
});
Object.assign(LINES, {
  docklog_0: { t: '*Day 1.* The dock is open! Balloon-boats from nine islands, all at once, and nobody had thought of making more than two rings to tie them to.', n: 'docklog_1' },
  docklog_1: { t: '*Day 9,870.* One boat. It only wanted to know the way to somewhere else. *Day 14,601.* No boat. I have sent everybody home.', n: 'docklog_2' },
  docklog_2: { t: 'But somebody may come in the dark one night, so I shall leave the lantern lit. I have found a light for it that does not go out. A young dragon dropped it, and never came back to ask. *Odda, harbour master.*', n: 'docklog_3' },
  docklog_3: { t: 'The last line is in another hand, and the ink is still blue: *"Went down to blow it out, so that nobody has to wait for boats that never come. Could not do it. Good night, little light. O."*', do: g => { F(g).readLog = 1; } },
  cavepic_0: { t: 'A dragon as long as the wall lies curled up round a very small sun. In the corner stand two even smaller people, singing to it with their mouths wide open.', n: 'cavepic_1' },
  cavepic_1: { t: 'You put your hand on the wall. There is another hand there already, painted round the edge, and it is just your size.', n: 'cavepic_2' },
  cavepic_2: { t: g => F(g).hatched ? 'Somebody stood here with wet fingers before the years had numbers, and wanted you to know how it is done. *You know now.*' : 'So that is how it is done. *A dragon, a small sun, and somebody to sing.*', do: g => { F(g).readCave = 1; } },
  olddragon_0: { t: g => F(g).ribs ? 'Its mouth is open, like somebody who has just finished singing and is waiting to hear if you liked it.' : 'It lay down here with its chin on its paws, to watch the sun come up. It never got up again, and it does not look as if it minded. Its mouth is *closed*.', n: 'olddragon_1' },
  olddragon_1: { t: g => F(g).ribs ? 'The grass is greener between its ribs than anywhere else in the sky.' : 'When the wind goes through the ribs they hum, each on its own note. There are nine. It sounds like the beginning of something. *A tune for somebody with wings.*' },
  wind_all: { t: 'You have read all seven stones now. You go through them again in your head. Not one of them says *died*. They all say *became*.', do: g => { if (!F(g).windAll) { F(g).windAll = 1; g.bus.emit('amber', { n: 80 }); } } }
});
Object.keys(WIND).forEach((id, i, all) => {
  const k = 'wind_' + id, [who, t] = WIND[id]; NAMES[k] = { name: 'A Name Stone', title: 'The Hall of Winds', color: '#cfe4ff' }; LINES[k + '_0'] = { t: '*' + who + '.* ' + t }; LINES[k + '_1'] = { t: '*' + who + '.* ' + t, n: 'wind_all' };
  TALK[k] = g => { const f = F(g); f.wind = (f.wind || 0) | 1 << i; return f.wind === (1 << all.length) - 1 && !f.windAll ? k + '_1' : k + '_0'; };
});
Object.assign(TALK, { docklog: () => 'docklog_0', cavepic: () => 'cavepic_0', olddragon: () => 'olddragon_0' });

// ---------- what people say about two very small dragons ----------
Object.assign(LINES, {
  wren_h0: { t: 'Two very small dragons came in through my window this morning and ate my washing-up sponge.', c: [{ t: 'That was Cirra and Tuft.', n: 'wren_h1' }, { t: 'I\'m so sorry.', n: 'wren_h1b' }] },
  wren_h1: { t: 'They are called *Out Of My Kitchen*. ...What did you say? Cirra. And Tuft. Those are good names. Those are names that somebody will still be saying in a thousand years.', n: 'wren_h2' },
  wren_h1b: { t: 'Don\'t you dare be sorry. I have waited eighty years for something to come in through that window.', n: 'wren_h2' },
  wren_h2: { t: 'You may tell them that there will be a new sponge on Thursday.', do: g => { F(g).wrenHatch = 1; } },
  skye_h0: { t: 'BABY dragons?! TWO?! What do they eat? Where do they sleep? Are they soft? Do they *bite*?', c: [{ t: 'Very soft.', n: 'skye_h1' }, { t: 'Only tails.', n: 'skye_h1' }] },
  skye_h1: { t: 'I\'m going to learn to fly. I was going to ask Lio, but he falls off things. I\'m going to ask *them*. They\'re new at it too, so we can be bad at it together.', do: g => { F(g).skyeHatch = 1; } },
  lio_h0: { t: 'One of them sat on my kite. *On* it. While it was *flying*. I don\'t know who won.', do: g => { F(g).lioHatch = 1; } },
  roc_h0: { s: 'halcyon', t: 'Two new voices this morning. They sang the old song, small one, the whole of it, and both of them were out of tune.', n: 'roc_h1' },
  roc_h1: { s: 'halcyon', t: 'I have heard the wind when it was young, and all five of the great harps on one evening. *That* was the best singing I ever heard in my life.', do: g => { F(g).rocHatch = 1; } },
  vela_p0: { t: 'There is a light missing over the temple. I have said good morning to it every day for sixty years. I believed that it was a star.', c: [{ t: 'I needed it. For an egg.', n: 'vela_p1' }, { t: 'It was a small sun.', n: 'vela_p1' }] },
  vela_p1: { t: 'Then it has gone to work at last. *Good.* I was beginning to be afraid that it was only beautiful.', do: g => { F(g).velaPearl = 1; } },
  orin_h0: { t: 'They hatched. I saw the light all the way from the ledge. I\'ve listened to those eggs since I was little, Sprig. I used to think: at least *that* can\'t end. Because it hasn\'t begun.', c: [{ t: 'And now it has begun.', n: 'orin_h1' }, { t: 'You wrote in the log, under Aerie.', if: g => F(g).readLog, n: 'orin_h2' }] },
  orin_h1: { t: 'Yes. So I sat down and waited to be sad about it. All morning. I\'m still waiting. ...They\'re so *loud*.', n: 'orin_h3' },
  orin_h2: { t: 'You found that? I only went down to blow it out. It seemed so lonely, to go on waiting for boats. And then I couldn\'t. I\'m not very good at... *last* things.', n: 'orin_h3' },
  orin_h3: { t: 'It was the last morning of two eggs. And it was the first morning of Cirra and Tuft. And it was *the same morning*. Nobody ever told me it could be like that. Somebody should write that down.', do: g => { F(g).orinHatch = 1; } }
});
let hooked = false;
export function hookPearlTalk() {
  if (hooked) return; hooked = true; const { wren, skye, lio, halcyon, vela, orin } = TALK, once = (old, on, flag, line, idle) => g => { if (!F(g)[on] || F(g)[flag]) return old(g); if (!idle) return line; const id = old(g); return id === idle ? line : id; };
  TALK.wren = once(wren, 'hatched', 'wrenHatch', 'wren_h0'); TALK.skye = once(skye, 'hatched', 'skyeHatch', 'skye_h0'); TALK.lio = once(lio, 'hatched', 'lioHatch', 'lio_h0'); TALK.halcyon = once(halcyon, 'hatched', 'rocHatch', 'roc_h0');
  TALK.orin = once(orin, 'hatched', 'orinHatch', 'orin_h0', 'orin_idle'); const v = vela; TALK.vela = g => { const id = v(g), P = g.prog.pearls; return id === 'vela_idle' && P && P.crown && !F(g).velaPearl ? 'vela_p0' : id; };
}
