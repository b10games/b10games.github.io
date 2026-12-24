// Una of Galewatch, who has looked at the storm every day since it came, and named it. She points Sprig the right way,
// lets him look through her telescope at what is shining in the middle of it, and when it is over she finds out that you
// can miss a thing and still be glad that it is gone. (Nobody has to talk to her: she stands on the way, that is all.)
import { NAMES, LINES, TALK, MORE_BARKS } from './story.js';
import { THREE } from '../core/engine.js';
import { Cinema } from './cinema.js';
import { HARP_IDS } from './harps.js';

const F = g => g.prog.flags, Q = g => g.quests;
const singing = g => HARP_IDS.filter(id => g.prog.harps && g.prog.harps[id]).length;
const gone = g => !!(g.prog.harps && g.prog.harps.harpstorm);
const soft = g => !gone(g) && singing(g) >= 4;
const NUM = ['none', 'one', 'two', 'three', 'four', 'five'];

Object.assign(NAMES, { una: { name: 'Una', title: 'Storm-watcher', color: '#ffc46a' } });

// through the telescope: the storm close by, and in the middle of it something that shines
export function lookThrough(g) {
  const E = g.era, S = E && E.gale, st = E && E.storm; if (!S || !st || g.state !== 'play') return;
  const eye = new THREE.Vector3(S.sight.x, S.sight.y + 0.02, S.sight.z), fx = g.post && g.post.fx, v0 = fx ? fx.vign : 0, clear = gone(g);
  const to = (x, y, z) => [eye, new THREE.Vector3(x, y, z)], P = g.player.rig, was = P.root ? P.root.visible : true;
  const show = (on) => { if (P.root) P.root.visible = on; const u = g.town && g.town.find && g.town.find('una'); if (u && u.rig) u.rig.root.visible = on; };
  const end = () => { if (fx) fx.vign = v0; show(was); };
  new Cinema(g, {
    skipAfter: 0.8, mood: 'film', shots: [
      { dur: 0.5, from: to(940, 262, -480), to: to(940, 262, -480), fov: 40 },
      { dur: 3.4, from: to(905, 300, -430), to: to(938, 268, -478), fov: 15, ease: 'inOut' },
      { dur: 3.6, from: to(938, 262, -478), to: to(940, 256, -480), fov: clear ? 8 : 7, ease: 'inOut' }
    ],
    captions: clear ? [{ at: 0.9, until: 3.6, text: 'Nothing but sky. Miles and miles of it.' }, { at: 4.2, until: 7.2, text: 'So <b>that</b> is what was behind him.' }]
      : [{ at: 0.9, until: 3.7, text: 'He goes round and round, and never gets anywhere.' }, { at: 4.2, until: 7.2, text: 'But right in the middle, where nothing moves, something is <b>shining</b>.' }],
    events: [{ at: 0, fn: () => { if (fx) fx.vign = 1.25; show(false); g.bus.emit('scopeLook'); } }],
    onEnd: end
  }).start();
}
const scope = { t: 'May I look through that?', n: 'una_look' };

Object.assign(LINES, {
  una_0: { t: 'Shh. Wait for it. ...*There!* Did you hear? He takes a little breath before the big ones.', c: [{ t: 'Who does?', n: 'una_1' }] },
  una_1: { t: '*Gerald.* The storm. I have looked at him every single day since he came. It felt rude not to give him a name.', c: [{ t: 'Isn\'t he dangerous?', n: 'una_2' }, { t: 'I have to get past him.', n: 'una_3' }, scope] },
  una_2: { t: 'Oh, terribly. He throws everybody straight back where they came from. But he isn\'t *bad*. He has something stuck in the middle of him, and he doesn\'t know how to say so.', n: 'una_3' },
  una_3: { t: g => `Every harp that sings takes a little of his puff. It\'s all on my board: small, big, *enormous*... When *four* of them sing, he\'ll let you in. ${singing(g) ? `So far I make it ${NUM[singing(g)]}.` : 'So far I make it none.'} I\'d bet my umbrella on it.`, n: 'una_4' },
  una_4: { t: 'If I still had one. ...There\'s *rising air* off my north edge. It will carry you over to the *Storm Harp*. Fair winds!', do: g => { F(g).metUna = 1; } },
  una_look: { t: 'Mind the end, it\'s wet. No, the *other* end.', do: g => { F(g).metUna = 1; }, after: g => { const go = () => (g.state === 'play' ? lookThrough(g) : g.state === 'talk' && setTimeout(go, 60)); setTimeout(go, 30); } },
  una_idle: { t: g => ['Gerald: loud. Tea: cold. Umbrellas: *none*. There, that\'s today written down.', 'I had a hat once. Gerald has a hat now.', 'The big one in the bottom corner is my favourite. That day he threw a whole *tree*. I was so proud. And so frightened.', 'Some people look at the clouds and see a rabbit. I look and see *weather*. It\'s very restful, apart from the screaming.'][Math.floor(g.t / 6) % 4],
    c: [scope, { t: 'How do I get through him?', n: 'una_3' }, { t: 'Keep your hat on, Una.' }] },
  una_soft: { t: 'Look at him! You can see right *through* him in places. Four harps, and he is down to a grumble. If you mean to go in, go *now*... and be kind to him, would you?', c: [{ t: 'How do I get there?', n: 'una_way' }, scope, { t: 'I will.' }] },
  una_way: { t: 'Up with the *rising air* off my north edge, over to the *Storm Harp*, and then up once more on the far side of it. And hold on to your leaf. He pulls.' },
  una_gone: { t: 'He\'s gone. ...Did you see it? He didn\'t even shout. He just sort of *sighed*, and there was sky behind him.', c: [{ t: 'Are you sad?', n: 'una_g1' }, { t: 'You must be so glad!', n: 'una_g1' }] },
  una_g1: { t: 'Both. You can miss a thing and still be glad that it\'s over. They fit in the same pocket, you know.', n: 'una_g2' },
  una_g2: { t: 'So I\'ve started again, in the empty place on my board. Look! *Day one: blue.* It isn\'t much of a drawing yet. ...But I have a feeling about tomorrow.', n: 'una_g3' },
  una_g3: { t: 'Here, this is for you. He left it on my roof, the last night. I think he meant to be nice.', do: g => { if (!F(g).unaGift) { F(g).unaGift = 1; const I = g.prog.items; I.stormwool = (I.stormwool || 0) + 3; I.dew = (I.dew || 0) + 1; g.hud.item('stormwool', 3); g.hud.item('dew', 1); } } },
  una_free: { t: g => (Q(g).state('roc') !== 'done' && !F(g).roc
    ? ['A big grey bird has moved in where he used to be. ...Sprig. That is a *very* big bird.', 'She sings at night, that bird. If you can call it singing. I think she has something stuck, too.']
    : ['Day three: blue, with a bird. Day four: *two* birds! I can hardly keep up.', 'It\'s so quiet that I can hear my tea.', 'Do you think he\'s somebody\'s little breeze now? I like to think so.'])[Math.floor(g.t / 6) % (Q(g).state('roc') !== 'done' && !F(g).roc ? 2 : 3)],
    c: [scope, { t: 'Fair winds, Una.' }] }
});

Object.assign(TALK, {
  una: g => gone(g) ? (F(g).unaGift ? 'una_free' : 'una_gone') : soft(g) ? 'una_soft' : F(g).metUna ? 'una_idle' : 'una_0'
});
Object.assign(MORE_BARKS, {
  una: g => gone(g) ? ['Blue again! Look at that!', 'Hello, sky.'] : ['Ooh, that was a good one!', 'Hold on to something!', 'Steady, Gerald. Steady.']
});
