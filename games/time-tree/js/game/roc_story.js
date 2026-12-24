// The Storm that Weeps: what Elder Wren hears once all five harps sing, the main quest that leads up into the crown of
// Stormcrown (the boss itself is actors/roc.js), and what Halcyon, the first kingfisher, has to say when she is free.
// She carried the Dark King's tears without knowing whose they were: "somebody else's sorrow". What she gives Sprig,
// Halcyon's Plume, makes every wind a friend: gliding costs half as much, and rising air lifts higher (player.js).
import { NAMES, LINES, TALK, MORE_BARKS } from './story.js';
import { QUESTS } from './quests.js';
import './sky_story.js';               // (its quests first: the fifth harp's leads on to this one)
import { CROWN } from '../world/stormnest.js';

const Q = g => g.quests, F = g => g.prog.flags;
const bird = (h) => (g) => g.boss && g.boss.id === 'mournwing' && g.boss.pos ? [g.boss.pos.x, g.boss.pos.z, g.boss.gy + g.boss.alt + h] : [CROWN.x, CROWN.z];
const inCrown = g => Math.hypot(g.player.pos.x - CROWN.x, g.player.pos.z - CROWN.z) < 46;

Object.assign(NAMES, { halcyon: { name: 'Halcyon', title: 'The First Kingfisher', color: '#7fe6ff' } });

Object.assign(LINES, {
  // ---------- Elder Wren, when all five harps sing ----------
  wren_e1: { t: 'And under the song... did you hear? Two other voices. One is far to the north-west, at the *Roost*. A dragon\'s song. *Nimbus* is answering the harps.', n: 'wren_e2' },
  wren_e2: { t: 'The young cloud dragon has not sung since the Gloom came. The Roost is high, and the winds round it are wild. But when the time comes, Sprig... I think Nimbus would like to meet you.', do: g => { F(g).nimbusCall = 1; }, c: [{ t: 'And the other voice?', n: 'wren_e5' }, { t: 'Who is Nimbus?', n: 'wren_e4' }] },
  wren_e4: { t: 'The last of the cloud dragons born in the first days. Young, and proud, and lonely. Dragons bond for life, little one. Choose your words with care when you meet.', c: [{ t: 'And the other voice?', n: 'wren_e5' }] },
  wren_e5: { t: 'The other one is not singing. The storm over *Stormcrown* has blown itself out, and still something up there is *crying*. Sixty years I have listened to the wind, and I never knew there was somebody inside the storm.', do: g => Q(g).advance('eye', 'wren'), n: 'wren_e6' },
  wren_e6: { t: 'Go and see, Sprig. But go softly. A thing that has wept that long is either very dangerous or very sad. Most often it is both.', c: [{ t: 'Skye said it was a giant crying.', n: 'wren_e7' }, { t: 'I\'ll go.' }] },
  wren_e7: { t: 'Did she? ...And I told that child a storm is only weather. I shall have to say sorry to a six-year-old.' },
  wren_r0: { t: 'It is still crying, little one. Up in the ring of black rocks on the west side of *Stormcrown*. Rest first, and take all the dew you can carry.', c: [{ t: 'Can I rest at your house?', n: 'wren_rest' }, { t: 'I\'ll go now.' }] },
  wren_f0: { t: 'This morning a shadow passed over my house, and I thought: *not again*. Then it sang. Halcyon, Sprig! The bird who taught the first winds to blow. My grandmother told me about her. I thought she was only a story.', n: 'wren_f1' },
  wren_f1: { t: 'And all that sorrow was not even hers. Somebody laid it on her and walked away. ...I wonder who could be that sad and still *leave*.', do: g => { F(g).wrenRoc = 1; } },
  // ---------- Halcyon ----------
  roc_0: { s: 'halcyon', t: '...It is quiet. I had forgotten quiet. How long was I crying, small one?', c: [{ t: 'Since the harps stopped singing.', n: 'roc_1' }, { t: 'A long time. Are you all right?', n: 'roc_1b' }] },
  roc_1b: { s: 'halcyon', t: 'I am *myself*. That is better than all right. Come out from under my feet, let me look at you. Green! What a good colour to be.', n: 'roc_1' },
  roc_1: { s: 'halcyon', t: 'I am Halcyon. When the sky was new and the winds still had no manners, I taught them when to blow and when to sleep. Your people called me a storm. That was never weather. That was *me*.', n: 'roc_2' },
  roc_2: { s: 'halcyon', t: 'And do you know the strangest thing? I looked all through that sorrow for something of mine. A lost egg. A lost friend. There was nothing. I was crying *somebody else\'s tears*.', c: [{ t: 'Whose?', n: 'roc_3' }, { t: 'Who put the thorn there?', n: 'roc_3' }] },
  roc_3: { s: 'halcyon', t: 'He came through a door that was not there a moment before. A king, I think. He wore a crown of thorns. And he was so *tired*, small one. He asked me to carry something for him, all the way to the end of time, because nothing else has wings for it.', n: 'roc_4' },
  roc_4: { s: 'halcyon', t: 'It was wrapped in a black cloth, and it was beating. I said no. Nothing should be carried to the end of time. Things are supposed to *end*. That is how the next thing gets its turn.', n: 'roc_5' },
  roc_5: { s: 'halcyon', t: 'He looked at me as if I had struck him. Then he broke a thorn from his own crown, and he said: *"Then carry this instead."* And after that I remember only rain.', c: [{ t: 'He took the Heart of the Time Tree.', n: 'roc_6' }, { t: 'I think I know who he is.', n: 'roc_6b', if: g => !!(F(g).sableVision || F(g).vaultEye) }] },
  roc_6: { s: 'halcyon', t: 'The Heart... So *that* is why the light tastes thin. Then listen, small one, because I carried his sorrow, and I know its weight. A thief is afraid of being caught. He is not afraid of that. He is afraid of *losing* something. All of it. Everything.', n: 'roc_7' },
  roc_6b: { s: 'halcyon', t: 'Then be kind when you meet him. And be quick. I carried his sorrow, small one, and I know its weight. Whatever he is now, nobody that sad was ever *only* a king.', n: 'roc_7' },
  roc_7: { s: 'halcyon', t: 'Where did he go? Through his door, the other way. *Forward.* As far as forward goes. And when your harps sang, something very far ahead sang back. Look to your Green Door.', n: 'roc_8' },
  roc_8: { s: 'halcyon', t: 'But first: hold still. This one is loose anyway. ...There. A *plume*. No wind that remembers me will ever throw you down again. They will carry you further, too, if you ask them nicely.', do: g => plume(g), n: 'roc_9' },
  roc_9: { s: 'halcyon', t: 'Now I am going to sit in my nest and do *nothing at all*, and listen to it being quiet. Come and see me, small one. Mind the ships. I may have borrowed some ships.', do: g => { F(g).rocTalk = 1; Q(g).advance('roc', 'talk'); g.save && g.save(); }, after: g => { const B = g.boss; if (B && B.goHome) setTimeout(() => B.goHome(), 300); } },
  roc_idle: { s: 'halcyon', t: g => { const L = ['The winds are sleeping. I told them a story about a cloud that wanted to be a stone. They always drop off before the end.', 'I found a kite in my nest. A very brave kite. It flew straight into me and did not even say sorry. Somebody down there will want to know.', 'My great-great-grandchildren will be very small, and very blue, and very fond of fish. I have decided it.', 'I still have a little of his sorrow left. A crumb. I keep it. Somebody should.'];
    if (F(g).aegis) L.push('Your friend made of light, the guardian far ahead... It looked up at the sky once and did not know why. I like that.'); if (F(g).nimbus) L.push('The winds tell me the Roost has *visitors* now. The young one is unbearable about it. It has told every single cloud.'); if (F(g).orinRibbon) L.push('A blue ribbon. Hm. He had one like it. Old, and grey, and worn almost through. He held on to it the whole time he spoke to me.'); return L[Math.floor(g.t / 25) % L.length]; },
    c: [{ t: 'Can you quiet the winds for me?', n: 'roc_w' }, { t: 'About that kite...', n: 'roc_k', if: g => !F(g).lioKite }, { t: 'Sleep well, Halcyon.' }] },
  roc_w: { s: 'halcyon', t: 'They *are* quiet. The ones round the Roost are not mine, though. Those belong to a young dragon with a great deal of temper. Take my plume when you go there.' },
  roc_k: { s: 'halcyon', t: 'Is it yours? No, it smells of a boy, and of jam. Take it back to him. Tell him it flew higher than any kite has ever flown. It is true. It flew all the way to me.', do: g => { F(g).lioKite = 1; g.prog.items.stormkite = 1; g.hud.item('stormkite', 1); const N = g.era.stormnest; if (N && N.kite) N.kite.visible = false; g.save && g.save(); } },
  // ---------- Lio's kite ----------
  lio_k0: { t: 'Is that... that\'s *Bluebeard*! My best kite! The storm ate her the week the harps went quiet! Where did you... wait. No. She went all the way to the *top*?', n: 'lio_k1' },
  lio_k1: { t: 'Higher than any kite has ever flown? A giant bird said that? A real one? ...Wren is never going to say "too young" to me again. Here. I was saving this, but you\'ve earned it. It fell out of the storm too.', do: g => { delete g.prog.items.stormkite; F(g).lioKite = 2; g.prog.amber += 60; g.hud.toast('<b>+60</b> Amber', '#ffc24a'); const n = 3; g.prog.items.stormwool = (g.prog.items.stormwool || 0) + n; g.hud.item('stormwool', n); g.bus.emit('buy'); g.save && g.save(); } },
  skye_f: { t: 'It WAS crying! I told Wick! I told *everybody*! Is it better now? Did you give it a hug?', c: [{ t: 'Sort of. I pulled out a thorn.', n: 'skye_f2' }, { t: 'She\'s much better.', n: 'skye_f2' }] },
  skye_f2: { t: 'Good. That\'s what you do when somebody\'s crying. You don\'t *shout* at them for being weather.' }
});

// Halcyon's Plume: gliding for half the stamina, and rising air lifts Sprig higher
function plume(g) {
  if (F(g).plume) return; F(g).plume = 1; g.prog.items.plume = 1; g.hud.item('plume', 1); g.gear && g.gear.apply && g.gear.apply(true);
  g.hud.questBanner('HALCYON\'S PLUME', 'Every wind is a friend now', 'Gliding sinks slower and costs half the stamina · rising air lifts you higher'); g.bus.emit('plume');
}

// where these conversations start
TALK.halcyon = g => { if (Q(g).state('roc') === -1) Q(g).start('roc'); if (Q(g).on('roc', 'cry')) Q(g).advance('roc', 'cry'); if (Q(g).on('roc', 'fight') && F(g).roc) Q(g).advance('roc', 'fight'); return F(g).rocTalk ? 'roc_idle' : 'roc_0'; };
// (over what sky_story.js says; called when the game is ready, so everybody's own lines are in the list by then)
let hooked = false;
export function hookRocTalk() {
  if (hooked) return; hooked = true;
  const wren = TALK.wren, lio = TALK.lio, skye = TALK.skye;
  TALK.wren = g => { const q = Q(g); if (q.on('roc', 'cry') || q.on('roc', 'fight')) return 'wren_r0'; if (F(g).rocTalk && !F(g).wrenRoc && !q.on('eye', 'wren')) return 'wren_f0'; return wren(g); };
  TALK.lio = g => F(g).lioKite === 1 ? 'lio_k0' : lio(g);
  TALK.skye = g => F(g).roc ? 'skye_f' : skye(g);
}

Object.assign(QUESTS, {
  roc: { kind: 'main', era: 'sky', title: 'The Storm that Weeps', desc: 'All five harps sing, and the storm over Stormcrown has blown itself out. But up in the ring of black rocks on top of the island something is still crying.',
    steps: [
      { id: 'cry', text: 'Follow the crying into the ring of black rocks on *Stormcrown*', where: bird(9), check: g => !!(F(g).roc || F(g).rocMet || inCrown(g)) },
      // (she wakes when somebody stands in the ring, not by her nest)
      { id: 'fight', text: g => g.boss && g.boss.awake ? 'Calm *Mournwing*: strike when she is stuck, and hit her fallen feathers back at her' : 'Step into the ring of black rocks and calm *Mournwing*', where: g => g.boss && g.boss.awake ? bird(9)(g) : [CROWN.x, CROWN.z], check: g => !!F(g).roc },
      { id: 'talk', text: 'Talk to *Halcyon*', where: bird(9), check: g => !!F(g).rocTalk }
    ], reward: { amber: 180, items: { dew: 3 } }, next: 'future' }
});
// (the fifth harp's quest leads up to her now, and she sends Sprig on to the far future)
QUESTS.eye.next = 'roc';
