// Threads of Time: the words. Orin's acorn (what Orin says when he gives it to Sprig and after it is planted),
// what the Cradle's stones say in each age, the carved stone at the Firstday Oak's foot, the plaque in Rootwood
// Park, the acorn itself, and the quest that ties the three ages together. Everything here is added to the
// game's lists (story.js, quests.js, items.js) when the game starts. The places are in world/oak.js, the films
// and the planting in threads.js.
import { NAMES, LINES, TALK, has } from './story.js';
import { QUESTS } from './quests.js';
import { ITEMS } from './items.js';
import { QUEST_ARMOR } from './gear.js';

const Q = g => g.quests, F = g => g.prog.flags;
// where a thread's place is in the age being played (for the quest marker)
const siteAt = (h) => (g) => { const s = g.threads && g.threads.sites[g.era.id]; return s ? [s.x, s.z, s.gy + h] : null; };
const loftAt = (g) => { const s = g.threads && g.threads.sites.forest, L = s && s.loft; return L && g.era.id === 'forest' ? [L.x, L.z, L.y + 2] : null; };
export const onLoft = (g) => { const s = g.threads && g.threads.sites.forest, L = s && s.loft, P = g.player.pos; return !!(L && g.era.id === 'forest' && Math.hypot(P.x - L.x, P.z - L.z) < 7 && P.y > L.y - 1.2); };

ITEMS.acorn = { name: 'Orin\'s Acorn', cat: 'quest', icon: 'acorn', color: '#e8b84a', desc: 'The first acorn the Time Tree ever dropped: warm, smooth, and faintly glowing, as if a little sun were asleep inside. Orin asked you to plant it in the Cradle, the ring of seven stones on Sunfield.' };

Object.assign(NAMES, {
  cradle: { name: 'The Cradle', title: 'Seven stones on Sunfield', color: '#ffe9a0' },
  oakstones: { name: 'The Cradle Stones', title: 'Whisperwood', color: '#c8f0b0' },
  oakstone: { name: 'Old Stone', title: 'At the foot of the Firstday Oak', color: '#e8e0b8' },
  cradleplaque: { name: 'Plaque', title: 'Rootwood Park', color: '#8ff0ff' },
  oakplaque: { name: 'Plaque', title: 'Rootwood Park', color: '#8ff0ff' }
});

Object.assign(LINES, {
  // ---------- Orin gives Sprig the acorn ----------
  orin_a0: { t: 'Sprig! Wait, don\'t go yet. I want to show you something.', n: 'orin_a1' },
  orin_a1: { t: 'This fell from the Tree this morning, right at my feet. Sister Vela says it\'s the *first acorn* the Tree has ever dropped. The very first one!', n: 'orin_a2' },
  orin_a2: { t: 'She says a Keeper has to look after things. But everything up here drifts away in the end. If I plant it on the temple isle, one day the isle might float off into the clouds... and the tree with it.', c: [{ t: 'Then let\'s plant it somewhere safe.', n: 'orin_a3' }, { t: 'What do you want to do with it?', n: 'orin_a3' }] },
  orin_a3: { t: 'There\'s a ring of seven stones on *Sunfield*, past the pond. The *Cradle*. The first people cut them for something that hadn\'t come yet. Sister Vela doesn\'t know what.', n: 'orin_a4' },
  orin_a4: { t: 'I think they were waiting for this. Will you plant it there for me? You\'re from *when*. You can go and see if it grew.', n: 'orin_a5' },
  orin_a5: { t: 'If it did... then something I held will still be there in your time. Then not everything ends.', do: g => { if (Q(g).state('acorn') === -1) { g.prog.items.acorn = 1; g.hud.item('acorn', 1); g.bus.emit('acornGive'); Q(g).start('acorn'); } } },
  orin_aw: { t: 'The Cradle is on *Sunfield*, past the pond. Seven stones in a ring. You can\'t miss it. ...Well. I did, the first three times.' },
  // ---------- after it is planted ----------
  orin_ad: { t: 'You planted it! I went down on a kite to look. It\'s so small. Four leaves, and one of them is upside down.', n: 'orin_ad1' },
  orin_ad1: { if: g => !!F(g).oakSeenForest, else: 'orin_ad1b', t: 'Sprig... in your time... is it big?', c: [{ t: 'It\'s the broadest tree in all the forest.', n: 'orin_ad2' }, { t: 'You\'ll have to wait and see.', n: 'orin_ad2b' }] },
  orin_ad1b: { t: 'Will you go and see it, in your time? And then come back and tell me? I have to know.', do: g => { F(g).orinOakAsked = 1; } },
  orin_ab: { t: 'You came back! Did you see it? Did it grow? Is it big?', c: [{ t: 'It\'s the broadest tree in all the forest.', n: 'orin_ad2' }, { t: 'You\'ll have to wait and see.', n: 'orin_ad2b' }] },
  orin_ad2: { t: '...The *broadest*? Bigger than the temple?', c: [{ t: 'The Cradle\'s stones are up in its roots.', n: 'orin_ad3' }] },
  orin_ad3: { t: '*(Orin laughs. It is the first time you have heard him laugh.)* Then I\'ll visit it. Every year, for as long as I live. I\'ll cut my letter in a stone, so it knows me.', do: g => { F(g).orinOakTold = 1; } },
  orin_ad2b: { t: 'Wait and see! That\'s what Sister Vela always says. ...All right. I\'m good at waiting. I\'ll visit it every year until it\'s big. I\'ll cut my letter in a stone, so it knows me.', do: g => { F(g).orinOakTold = 1; } },
  // ---------- the Cradle in Year 0 ----------
  cradle_0: { if: g => !F(g).oakPlanted, else: 'cradle_1', t: 'Seven white stones in a ring, newly cut, with a golden leaf carved on each. In the middle lies a bed of soft, dark earth. Nothing grows in it. It looks as if it is *waiting*.' },
  cradle_1: { t: 'In the middle of the Cradle, a sapling four leaves high. One leaf is upside down. Orin has tied a little blue ribbon round its stem.' },
  // ---------- the forest: the stones alone, or the oak ----------
  oakstones_0: { t: 'Seven old stones in a ring, grey with moss. A leaf is carved on each, so worn you can only find it with your fingers. In the middle the ground is soft and bare. Nothing has ever grown there, the foresters say. Not even moss.' },
  oakstone_0: { t: g => F(g).orinOakTold ? 'Words are cut in the stone in a careful, small hand, worn almost smooth: *"For Sprig, who came from when. I came every year, as I said I would. — O."*' : 'Words are cut in the stone in a careful, small hand, worn almost smooth: *"Planted on the first day, by a friend from when. — O."*', n: 'oakstone_1' },
  oakstone_1: { t: 'Below, cut much deeper and much later, by a hand that shook: *"Nothing should ever have to end."*' },
  // ---------- the city: the monument, or the oak ----------
  cradleplaque_0: { t: '*THE CRADLE STONES.* Seven stones, older than the city and older than the forest that grew here before it. A leaf is carved on each. What they were for, nobody knows. The ground in the middle is soft, but nothing has ever grown in it.' },
  oakplaque_0: { t: '*THE FIRSTDAY OAK.* The oldest living thing in Neon City, some twelve thousand years old. It stood here before the forest became a park, and the park became a city. Who planted it, nobody knows.', n: 'oakplaque_1' },
  oakplaque_1: { t: 'Small print at the bottom: *Please do not climb the oak.* Someone has scratched under it: *(everybody does)*.' }
});

// Orin: what he says about the acorn (null: nothing about it right now)
export function acornTalk(g) {
  const q = Q(g), f = F(g), st = q.state('acorn');
  if (st === -1) return q.state('light') === 'done' || q.on('light', 'vela') ? 'orin_a0' : null;
  if (!f.oakPlanted) return has(g, 'acorn') ? 'orin_aw' : null;
  if (f.orinOakTold) return null;
  if (!f.orinOakAsked) return 'orin_ad';
  return f.oakSeenForest ? 'orin_ab' : null;
}

Object.assign(TALK, {
  cradle: () => 'cradle_0',
  oakstones: () => 'oakstones_0',
  oakstone: () => 'oakstone_0',
  cradleplaque: () => 'cradleplaque_0',
  oakplaque: () => 'oakplaque_0'
});

// the acorn's thread: planted in Year 0, found grown in Year 1,024 and still standing in Year 12,000
Object.assign(QUESTS, {
  acorn: { kind: 'thread', era: 'sky', title: 'Orin\'s Acorn', giver: 'orin', desc: 'Young Orin gave me the first acorn the Time Tree ever dropped, to plant somewhere it can never drift away. Something planted in Year 0 might still be standing in the ages to come.',
    steps: [
      { id: 'plant', text: 'Plant Orin\'s acorn in *the Cradle*, the ring of seven stones on *Sunfield*', where: siteAt(3), check: g => !!F(g).oakPlanted },
      { id: 'forest', era: 'forest', text: 'See what became of the acorn a thousand years later, in *Whisperwood*', where: siteAt(36), check: g => !!F(g).oakSeenForest },
      { id: 'loft', era: 'forest', text: 'Climb the shelf fungus up the Firstday Oak to the *Acorn Loft*', where: loftAt, check: onLoft },
      { id: 'city', era: 'city', text: g => g.ageOpen && g.ageOpen('city') ? 'Find out if the oak still stands twelve thousand years on, in *Rootwood Park*' : 'Does the oak still stand far in the future? (The way to *Neon City* is not open yet)', where: siteAt(36), check: g => !!F(g).oakSeenCity }
    ], reward: { amber: 250, items: { dew: 2 } } }
});
QUEST_ARMOR.acorn = [{ set: 'firstlight', slot: 'chest', rarity: 'epic' }];
