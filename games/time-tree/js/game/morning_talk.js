// What Orin says, now that there is a next morning: how he says hello, everything one can ask him (one thing after another,
// and he has all day), what he writes into his new book, and what he says to the sea when somebody sits beside him. And the
// job that brings Sprig here in the first place: a paper bird with three words on it. (Where he sits: next_morning.js.)
import { NAMES, LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import { ITEMS } from './items.js';

const F = g => g.prog.flags, S = g => g.prog.end || {}, home = g => g.era && g.era.free && g.era.morning ? g.era.morning.orin : null, days = g => S(g).days || 1, hour = g => g.sky.time;
const asked = g => S(g).asked || (S(g).asked = {}), kept = g => Object.keys(S(g).kept || {}).length;
// one after the other, and never the same twice in a row
const turn = {}; const rot = (id, L) => { turn[id] = (turn[id] ?? Math.floor(Math.random() * L.length)) + 1; return L[turn[id] % L.length]; };

// ---------- the new book ----------
const BOOK = [, 'Somebody came through the Door. *Good.*', 'It did it *again*.', 'The ink has drawn a cat. Five legs.', 'There is a *leaf*. I said good morning to it.', 'Rain. I stood in it. I recommend it.', '', 'Forgot to write yesterday. *It happened all the same.*', 'Planted a spoon. (It was early.)', 'Burnt the toast. There will be *other* toast.', 'I was cross today. It went away by itself.', 'Counted the leaves. Then the wind came. *Good wind.*', 'Four legs. *FOUR.* We had cake.', 'Thought of Maelis. It hurt. Then there was tea.', 'Lost a cup. Did not look for it.', 'No spoons yet.', 'A cloud came by that looked like Tobb. Same nose.', 'Somebody waved from the ship. I waved back. We may be friends.', 'Fell in the sea. It is *extremely* wet.', 'Nothing happened, all day. It was *full* of things.', '*TWO* spoons. I do not understand gardening at all.', 'The ink asked what a mountain is. I pointed.', 'Slept in. Nobody minded.'];
const MORE = ['Sun. Tea. Sun.', 'Different again.', 'Wind from the west. It smells of bread.', 'Six stars, all night. Nobody said a word. *Splendid.*', 'I have stopped counting the leaves. There are *enough*.', 'Sneezed. It came back from the mountain, a good while later.', 'The whale was late. We waited.', 'Nothing to report. *Everything* to report.'];
export const ENTRY = (n) => BOOK[n] !== undefined ? BOOK[n] : MORE[(n * 5) % MORE.length];

// ---------- to the sea, when somebody sits beside him ----------
const IDLE = {
  dawn: ['*There.*', 'It never knocks. I like that.', '*Good morning, you.*', 'That is *one more*.', 'I always think it might not. And then it does.'],
  day: ['The ship is further along than yesterday.', 'That cloud has somewhere to be.', 'Did you hear that? ...No. Neither did I. *Lovely.*', 'The whale waves, you know. One has to be *quick*.', 'Somebody ought to write this down. ...*Not me.*', 'Do you know, I believe I am *bored*. Isn\'t it wonderful?', 'The mill has started up again. I hope that there is somebody in it.', 'I had a thought just now. *It\'s gone.* ...There will be another.'],
  dusk: ['There it goes. *Goodnight.*', 'I used to think that this was the sad part.', 'It does it a little differently every time. *I never knew.*', 'Red, today. Yesterday it was more of a *peach*.'],
  night: ['There they are. *Good evening, all of you.*', 'Maelis is the one at the front. She would *insist*.', 'It isn\'t dark at all, once you look at it.', 'I was so afraid of this. And it is full of *lights*.', 'That one is Wyn. He is a little out of line. He always was.']
};
const part = h => h >= 4.4 && h < 6.6 ? 'dawn' : h >= 6.6 && h < 17 ? 'day' : h >= 17 && h < 20.2 ? 'dusk' : 'night';
export function idleWords(g, seat) { const L = IDLE[part(hour(g))], a = L.filter(t => !seat.said.includes(t)); if (!a.length) { seat.said = seat.said.filter(t => !L.includes(t)); return null; } const t = a[Math.floor(Math.random() * a.length)]; seat.said.push(t); return t; }

// ---------- how he says hello ----------
function hello(g) {
  const f = F(g), A = asked(g), n = days(g), p = part(hour(g)), new1 = (k, on) => on && !A[k] && (A[k] = 1);
  if (new1('hSoup', f.pipSoup === 1)) return '*(There is a bowl of soup on the arm of his chair.)* This came through the Door. There was a note on it. *"You are IT."* ...I believe that I have to *catch* somebody.';
  if (new1('hNote', f.pipSoup === 2)) return 'Look at this. It came through the Door. *(It is a very small piece of paper.)* *"You are IT."* ...I believe that I have to *catch* somebody.';
  if (new1('hPost', f.aegisPost)) return '*(He is holding a very large, very flat piece of tin.)* I had a letter. From a *field*, as far as I can make out. *"ALL DISTRICTS GREEN. I FORGIVE YOU."* ...I read it in the mornings. Before the tea.';
  if (p === 'night') return rot('hn', ['*(He is looking at the six stars.)* They stay up there all night, and they don\'t say anything, and *I* don\'t say anything. It is the best company I ever had.', 'Come to look at the dark? It is *very* good tonight.', 'Sssh. *(He points.)* ...No, it\'s nothing. I only wanted to say *sssh*.']);
  if (p === 'dusk') return rot('he', ['Oh, I have *seen* the evening now. Several. Why did nobody tell me that they are all *different*?', 'You are just in time. It is going to go *down*. *(He rubs his hands.)*', 'Good evening! *(He listens to the word for a moment.)* ...It *is* one, you know. A good one.']);
  return rot('hd', ['*Good morning!* ...I have been practising. There used to be only the one evening, you see. One gets out of the habit.', n > 5 ? 'It rained in the night. *Rained!* On *everything!* I went out and stood in it.' : 'There you are! Come and look. It is *different* again.', 'There was a cloud this morning that looked like Tobb. The same nose. I told it so.', 'A kite came down in the night, with a lantern on its tail. It was still *lit*.', 'Somebody wrote *hello* on this. *(He gives the lantern a little push.)* It was me. I had quite forgotten how *friendly* I was.', 'Mind the drawings. *(You look down.)* ...They don\'t mind if you walk on them, it turns out. *I* minded. We had a talk about it.', 'You have grown. ...No? Then it is me. I am getting *shorter*. How *interesting*.']);
}
const mm = g => rot('mm', ['Anything else? ...I have all *day*. *(He says it as if he had only just noticed.)*', 'Go on. The sun isn\'t going anywhere. *(He thinks about it.)* ...Yes, it is. Isn\'t it *marvellous*?', 'Mm? *(He was watching a drop run down the teapot.)*', 'Ask, ask. I used to know the answer to *everything*. It was only ever one thing.']);

// what one can ask him: the first that has not been asked yet (and afterwards all of them again, one a day)
const ASK = [
  ['eggs', 'I have a message for you. From a dragon.', 'nm_eggs', g => !!F(g).oldOrin && !F(g).toldEggs], ['day', 'What do you do all day?', 'nm_day'], ['ink', 'Who are they?', 'nm_ink'], ['kept', 'What happened to all your things?', 'nm_kept'], ['names', 'Do you miss them?', 'nm_names'],
  ['ribbon', 'You\'ve still got your half.', 'nm_ribbon'], ['sorry', 'Are you sorry?', 'nm_sorry'], ['come', 'Do you want to come back with me?', 'nm_come'], ['next', 'What happens now?', 'nm_next']
];
const topic = g => { const A = asked(g), L = ASK.filter(a => a[0] !== 'eggs' || a[3](g)), q = L.find(a => !A[a[0]]); return (q || L[(days(g) + (turn.mm || 0)) % L.length])[0]; };
const hub = (t) => ({ t, do: g => { S(g).topic = topic(g); S(g).leaf = days(g); }, c: [
  ...ASK.map(([id, q, n]) => ({ t: q, n, if: g => S(g).topic === id, do: g => { asked(g)[id] = 1; } })), { t: 'May I read your book?', n: 'nm_book' },
  { t: '*(Sit down beside him.)*', if: g => !(home(g) && home(g).seat), do: g => { const H = home(g); if (H) H.want = 'sit'; } }, { t: 'I have to go.', n: 'nm_bye' }
] });
const more = { t: 'Can I ask you something else?', n: 'nm_more' }, thanks = { t: '*(Look at the sea with him for a while.)*' };

export function hookMorningTalk() {
  if (LINES.nm_hub) return;
  ITEMS.emptybook = { name: 'An Empty Book', cat: 'end', icon: 'emptybook', color: '#8fb4ff', desc: 'A present from Orin. It is quite new, it smells of glue, and there is nothing in it at all. That is the best thing about it.' };
  Object.assign(NAMES, { endorin: { name: 'Orin', get title() { const A = window.__app; return A && home(A) ? 'Keeper of nothing in particular' : 'The seventh Keeper'; }, color: '#9fc4ff' }, teabird: { name: 'A Paper Bird', title: 'It has come a very long way', color: '#fff0c8' } });
  QUESTS.tea = {
    kind: 'main', era: 'end', title: 'There Is Tea', desc: 'A paper bird came down in front of Sprig this morning, folded very neatly and not quite straight. Somebody has written three words under its wing, and one letter. It has come a very long way for so few of them.',
    steps: [
      { id: 'go', era: 'any', text: 'Go through the *Green Door*, to *the Next Morning* (E)', where: g => { const P = g.era && g.era.portal; return P ? [P.x, P.z, P.gy + 9] : null; }, check: g => g.era && g.era.id === 'end' && !g.travelling },
      { id: 'sit', text: 'Go and see *Orin*, in his chair by the Last Door', where: g => { const H = home(g); return H ? [H.sit.x, H.sit.z, H.sit.y + 2.4] : null; } }
    ], reward: { amber: 500, items: { honeybread: 2, dew: 2 } }
  };
  Object.assign(LINES, {
    // ---------- the invitation ----------
    tea_0: { t: '*(It hops on to your hand. It is folded very neatly, and not quite straight, and there is something written under its wing.)*', c: [{ t: '*(Unfold the wing.)*', n: 'tea_1' }] },
    tea_1: { t: '*"There is tea. — O."*', c: [{ t: 'Tea!' }], after: g => { const I = g.invite; if (I && I.B) { I.B.go(g); g.bus.emit('teaBird', { p: I.who.pos, s: 'go' }); } g.quests.start('tea'); } },
    // ---------- the first time ----------
    nm_1: { t: g => { const h = hour(g); return h > 3.2 && h < 4.95 ? '*(He is looking past you. There is something behind you that is a good deal more interesting.)* ...A little to the *left*, if you would. It is nearly at the *good* bit.' : '*(He looks at the sky behind you, and then at you.)* ...Oh, you have just *missed* it. Never mind! *(He pats the pile beside him.)* There is *another one*.'; }, c: [{ t: 'Where do I sit?', n: 'nm_1b' }, { t: '*(Sit down beside him.)*', do: g => { home(g).want = 'sunrise'; } }] },
    nm_1b: { t: 'On those. *(It is a pile of books, as high as your knees.)* They are only *evenings*.', c: [{ t: '*(Sit down on nine thousand years of evenings.)*', do: g => { home(g).want = 'sunrise'; } }] },
    nm_gift: { t: 'Before I forget. *(He looks extremely pleased.)* I *do* that now. It is such a relief. ...This is for you.', noSkip: true, c: [{ t: '*(Open it.)*', n: 'nm_gift2', do: g => { if (!g.prog.items.emptybook) { g.prog.items.emptybook = 1; g.hud.item('emptybook', 1); } } }] },
    nm_gift2: { t: '*(It is a book. It is quite new. You turn the pages, one after another. There is nothing in it at all.)*', noSkip: true, c: [{ t: 'It\'s empty.', n: 'nm_gift3' }] },
    nm_gift3: { t: '*Yes!* ...Isn\'t that the most *marvellous* thing you ever saw?', noSkip: true, after: g => { const q = g.quests; if (q.state('tea') === -1) q.start('tea'); q.advance('tea', 'go'); q.advance('tea', 'sit'); } },
    // ---------- every other time ----------
    nm_hub: hub(hello), nm_more: hub(mm),
    nm_nap: { t: 'Hm? ...*Is it morning?*', c: [{ t: 'Not yet.', n: 'nm_nap2' }, { t: '*(Sit down beside him.)*', do: g => { const H = home(g); if (H) H.want = 'sit'; } }], if: g => !(home(g) && home(g).seat), else: 'nm_hub' },
    nm_nap2: { t: 'Oh, *good*. I should hate to miss it. *(And he is asleep again.)*', after: g => { const H = home(g); if (H) H.awake = 0; } },
    nm_bye: { t: () => rot('bye', ['*Goodbye!* ...Did you hear that? I am getting rather *good* at it.', 'Of course you do. *Go on!* It is always morning somewhere.', 'Goodbye, Sprig. *(He says it as if it were any other word.)*']), after: g => { const H = home(g); if (H && H.seat) H.standUp(); } },
    nm_day: { t: 'I *look* at it. *(He points at the sea, and the sky, and a cloud.)* And then it is different, so I have to start again. ...I have *never* been so busy.', c: [more, thanks] },
    nm_ink: { t: g => '*(Three small drops of ink look up from the sand.)* It had only ever been told *one* sentence, poor thing. So I gave it a clean page. ...That is a cat. ' + (days(g) < 12 ? '*(It has five legs.)* We are working on the legs.' : '*(It has four legs.)* ...*Four.* I am so proud that I could burst.'), c: [{ t: 'It\'s a very good cat.', n: 'nm_ink2' }, more] },
    nm_ink2: { t: '*Don\'t* tell them that, they will never stop. ...Tell them that. *Please.*', c: [more, thanks] },
    nm_kept: { t: g => kept(g) >= 12 ? 'I went round this morning, to see what was left of it. The apple has got a *leaf*. Somebody has eaten the cake. And the dog came and fetched *me*.' : 'The ones on the stones? Let them go, if you pass by. *(He looks a little ashamed.)* I find that I can\'t do *all* of it on one morning.', c: [more, thanks] },
    nm_names: { t: '*(He looks up, although it is day.)* Maelis, in the mornings. Tobb, when something is funny. Wyn, nearly always. ...I thought that it would get *lighter*. It doesn\'t, you know. One only gets better at *carrying* it.', c: [{ t: '*(Say nothing. Stay there.)*', n: 'nm_names2' }] },
    nm_names2: { t: '...Yes. That is what one does. *(He pours you some tea.)*', c: [more, thanks] },
    nm_ribbon: { t: 'And you have yours. *(He looks at your wrist for a while.)* That is a *dreadful* knot. ...Don\'t you *dare* undo it.', c: [more, thanks] },
    nm_sorry: { t: g => '*Every* morning. *(He doesn\'t look away.)* It takes about as long as the first cup. And after that there is the whole rest of the day, and one can\'t go about being sorry *at* people. They want something that they can use. ...So I ' + (F(g).aegisPost ? 'write to them. One of them has written *back*.' : 'write to them. *(There is a pile of paper birds beside the teapot. None of them is quite straight.)*'), c: [more, thanks] },
    nm_come: { t: 'To Mossbrook? *(He looks at the Door. He looks at his tea.)* I *was* there. I stood beside the stalls with a lantern in my hand, and I hadn\'t the least idea. ...No. It is his turn now. *He does it so much better.*', c: [more, thanks] },
    nm_next: { t: '*(His whole face lights up.)* I have *no idea*.', c: [thanks, more] },
    nm_eggs: { t: '...From *whom*?', c: [{ t: 'He says that the eggs hatched.', n: 'nm_eggs2' }] },
    nm_eggs2: { t: '*(He puts down the quill.)* ...*Both* of them?', c: [{ t: 'Both. Cirra and Tuft.', n: 'nm_eggs3' }] },
    nm_eggs3: { t: '*Cirra.* *(He says it very carefully.)* And *Tuft*. *(He doesn\'t write it down. He only says it again.)* Cirra and Tuft. ...Is he still up there? In your time?', do: g => { F(g).toldEggs = 1; }, c: [{ t: 'He\'s asleep, mostly.', n: 'nm_eggs4' }] },
    nm_eggs4: { t: 'Then go and see him. *Often.* ...I stopped going, one spring. I thought that if I didn\'t see it, it wouldn\'t happen. *(He shakes his head.)* It happened. I just wasn\'t *there*.', c: [{ t: 'I\'ll tell him.', n: 'nm_more' }, thanks] },
    // ---------- his book ----------
    nm_book: { t: g => { const n = S(g).leaf || days(g); return (n === days(g) ? '*(He turns it round on his knees, so that you can see.)* ' : '') + `"*Morning ${n}.* ${ENTRY(n)}"`; }, c: [
      { t: '*(Turn back a page.)*', if: g => (S(g).leaf || 1) > 1, n: 'nm_book', do: g => { let n = (S(g).leaf || days(g)) - 1; while (n > 1 && !ENTRY(n)) n--; S(g).leaf = Math.max(1, n); } }, { t: '*(Turn to the first page.)*', if: g => (S(g).leaf || 1) > 3, n: 'nm_book', do: g => { S(g).leaf = 1; } }, { t: 'I like it.', n: 'nm_book2' }] },
    nm_book2: { t: 'It isn\'t very long yet. *(He strokes the empty half.)* ...Look how much is *left*.', c: [more, thanks] }
  });
  const was = TALK.endorin; TALK.endorin = g => { const H = home(g); return !H ? was(g) : !F(g).nextMorning ? 'nm_1' : H.nap ? 'nm_nap' : 'nm_hub'; }; TALK.teabird = () => 'tea_0';
}
