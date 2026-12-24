// The words of Lake Glimmer: Whiskerby, the Mayor of Old Glimmer (a very old catfish who takes his office seriously), what
// Old Tolly wrote in his seven days at the bell, and what they say about it up in Mossbrook. What happens down there is in
// game/lake.js, the little films in game/lake_films.js.
//
// The story: in the Year 640 Silverfall broke through the cliff and filled the valley, in seven days. Old Tolly rang the
// bell in the fog so that everybody could hear which way was out. They carried their chairs up the river and founded
// Mossbrook. Somebody said "look after the place", and the only one who heard it was the fish in the well.
import { NAMES, LINES, TALK, MORE_BARKS } from './story.js';
import { QUESTS } from './quests.js';
import { LG } from '../world/old_glimmer.js';

const F = g => g.prog.flags, Q = g => g.quests, has = (g, id, n = 1) => (g.prog.items[id] || 0) >= n;
const take = (g, id, n = 1) => { g.prog.items[id] = Math.max(0, (g.prog.items[id] || 0) - n); };
const lake = g => g.lake, below = g => !!(g.lake && g.lake.below);
const npc = (id) => Object.assign((g) => { const v = g.town && g.town.find(id); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; }, { who: id });
const POST = [604.6, 700.6];
// (from the land the marker shows where the old road walks into the water; down there it shows the thing itself)
const down = (x, z, h = 3) => g => below(g) ? [x, z, LG.CHAPEL.gy + h] : [POST[0], POST[1], g.era.groundAt ? g.era.groundAt(...POST) + 4 : 14];
const mayorAt = g => { const M = lake(g) && lake(g).mayor; return M && below(g) ? [M.pos.x, M.pos.z, M.pos.y + 3.2] : down(LG.SQ.x, LG.SQ.z)(g); };
export const pearlsOf = g => [0, 1, 2, 3, 4].filter(i => F(g)['lakePearl' + i]).length;

Object.assign(NAMES, {
  mayor: { name: 'Whiskerby', title: 'Mayor of Old Glimmer', color: '#ffd98a' }, pinch: { name: 'Pinch', title: 'Clerk of Old Glimmer', color: '#ff9a7a' },
  tollylog: { name: 'Old Tolly\'s Log', title: 'The bell-ringer of Old Glimmer, Year 640', color: '#c8ffb0' }, grandadbox: { name: 'A Note in the Lid', title: 'The ink has run a little', color: '#ffc88a' },
  sign_well: { name: 'The Sign on the Well', title: 'Old Glimmer', color: '#e0d0a8' }, sign_board: { name: 'The Board in the Square', title: 'Old Glimmer', color: '#e0d0a8' }, sign_bread: { name: 'Over the Oven', title: 'The bakery of Old Glimmer', color: '#e0d0a8' },
  sign_school: { name: 'Eleven Little Hooks', title: 'The school of Old Glimmer', color: '#e0d0a8' }, sign_inn: { name: 'The Slate', title: 'The Dry Boot', color: '#e0d0a8' }
});
Object.assign(QUESTS, {
  glimmer: { kind: 'side', title: 'The Mayor of the Lake', giver: 'Old Fennick', desc: 'There is a village at the bottom of Lake Glimmer. The water came in the Year 640, and everybody left in time, with their chairs on their heads. Everybody but the Mayor. He is still in office.',
    steps: [
      { id: 'down', text: g => below(g) ? 'Follow the old road down to the *square* of Old Glimmer' : 'Ride *Burdock* along the old road, straight into *Lake Glimmer* (H calls him)', where: down(LG.SQ.x, LG.SQ.z, 5), check: g => !!F(g).metMayor },
      { id: 'clapper', text: g => F(g).lakeWheel ? 'Take the bell\'s *clapper* on Burdock\'s horn' : 'Heave the *mill wheel* off the bell\'s clapper (*LMB*: Horn Toss)', where: down(LG.WHEEL.x, LG.WHEEL.z, 4), check: g => !!F(g).lakeClapper },
      { id: 'bell', text: 'Stand under the bell in the *drowned chapel* and toss the clapper up (*LMB*)', where: down(LG.CHAPEL.x, LG.CHAPEL.z, 9), check: g => !!F(g).lakeBell },
      { id: 'tolly', text: 'Look into *Old Tolly\'s chest*, by the wall with the seven marks', where: g => below(g) && lake(g).G ? [lake(g).G.chestAt.x, lake(g).G.chestAt.z, lake(g).G.chestAt.y + 1.6] : down(LG.CHAPEL.x, LG.CHAPEL.z)(g), check: g => !!F(g).breathmoss },
      { id: 'mayor', text: 'Tell *the Mayor* what Old Tolly wrote', where: mayorAt }
    ], reward: { amber: 260, items: { mayorkey: 1 } } },
  chain: { kind: 'side', title: 'The Mayor\'s Chain', giver: 'Whiskerby', desc: 'The chain of office had five pearls, one for every lane of Old Glimmer. The clams borrowed them in the year 702. Clams are shy: they shut when anything moves fast, and open again when it is quiet.',
    steps: [
      { id: 'pearls', text: g => `Bring back the *Lake Pearls* from the giant clams (${pearlsOf(g)} of 5). Go *slowly*: hold *Alt*`, where: g => below(g) && lake(g).clams ? lake(g).clams.nearest() : down(LG.SQ.x, LG.SQ.z)(g), check: g => pearlsOf(g) >= 5 },
      { id: 'mayor', text: 'Give *the Mayor* his chain back', where: mayorAt }
    ], reward: { amber: 320 } }
});

// ---------- the Mayor ----------
// (f: the face he makes; w: Pinch writes it down)
const say = (id, t, o = {}) => { LINES[id] = Object.assign({ t }, o); };
say('may_0', 'I said *halt*. This is a *town*. Do you have an *appointment*?', { f: 'stern', w: 1, c: [{ t: 'I have a hill.', n: 'may_hill' }, { t: 'I didn\'t know that I needed one.', n: 'may_none' }] });
say('may_none', 'Nobody does. That is why nobody *has* one. Three hundred and eighty-four years, and not one single appointment.', { f: 'proud', n: 'may_hill' });
say('may_hill', '...I see that you have a *hill*. We have no form for hills. Pinch! We need a form for hills.', { f: 'oh', w: 1, n: 'may_1' });
say('may_1', 'Welcome to *Old Glimmer*. I am the Mayor. Population: *one*. ...Two. I always forget Pinch. He does the minutes.', { f: 'proud', n: 'may_2' });
say('may_2', 'It used to be two hundred and twelve. And then it *rained*.', { f: 'far', c: [{ t: 'What happened here?', n: 'may_3' }] });
say('may_3', 'Silverfall came down through the cliff one night and walked in at the front door. It was very polite about it, as water goes. It took *seven days* to reach the bell.', { f: 'far', n: 'may_4' });
say('may_4', 'They went up the river with their chairs on their heads. All of them. They will have found somewhere *dry*, I expect.', { f: 'moved', c: [{ t: 'They founded *Mossbrook*.', n: 'may_moss' }] });
say('may_moss', '...Did they. ...*Mossbrook.* Write that down, Pinch. No. Write it down *twice*.', { f: 'moved', w: 1, c: [{ t: 'Their great-great-grandchildren are doing well.', n: 'may_well' }, { t: 'It has a very good bakery.', n: 'may_bake' }] });
say('may_well', 'Of course they are. They are *Glimmer* people. ...I shall need a moment. The water is very *salty* in here today.', { f: 'moved', n: 'may_5' });
say('may_bake', 'Naturally it has. We had one first. ...I shall need a moment. The water is very *salty* in here today.', { f: 'moved', n: 'may_5' });
say('may_5', 'There is one thing that still troubles this office. The *bell*. It fell silent on the last night. Its tongue came down, and the current took it as far as the mill, and then the *wheel* lay down on top of it.', { f: 'stern', n: 'may_5b' });
say('may_5b', 'I have looked at that wheel every day for three hundred and eighty-four years. I am a *mayor*. I can\'t *lift* things. I have no *hands*.', { f: 'far', c: [{ t: 'We have a *horn*.', n: 'may_6' }] });
say('may_6', '...*So you do.* Pinch! Write: *the hill has a horn*. Follow me! Mind the fence. It was here before you were.', { f: 'glad', w: 1, do: g => { F(g).metMayor = 1; Q(g).start('glimmer'); }, after: g => lake(g) && lake(g).show('mill') });
// at the mill
say('may_mill', 'There. Under the wheel. *Heave!* ...I would help, but I shall float here and be *encouraging*.', { f: 'proud', c: [{ t: 'How do I heave?', n: 'may_heave' }, { t: 'Stand back!' }] });
say('may_heave', 'Horn *down*, horn *up*. I have seen crabs do it. (Walk Burdock up to the wheel and press the *left mouse button*.)', { f: 'sly' });
say('may_clap', '*Look at it.* Not a spot of rust. ...Quite a lot of rust. But you\'ll have to hang it on his *horn*. It is far too heavy for a clerk.', { f: 'moved' });
say('may_chapel', 'To the *chapel*, then! It\'s the one with the bubble. Under the bell with it, and then *up*. I can\'t come in. It is full of *air* in there. Ghastly stuff.', { f: 'stern', after: g => lake(g) && lake(g).show('chapel') });
// after the bell
say('may_rang', '...Oh. Did you *hear* that?', { f: 'moved', n: 'may_rang2' });
say('may_rang2', '*That* is the way home. That is what it was *for*, you know. He rang it in the fog, so that they could hear which way was *up*.', { f: 'moved', c: [{ t: 'Who did?', n: 'may_rang3' }, { t: 'I read his log.', if: g => !!F(g).breathmoss, n: 'may_log' }] });
say('may_rang3', 'Old *Tolly*. His chest is still in there, by the wall. I have never been able to look. ...Because of the *air*.', { f: 'far' });
// the end: what he was
say('may_log', 'You did? ...Did he write it down? The last one? The *boy*?', { f: 'oh', c: [{ t: 'The boy *and* the cat.', n: 'may_log2' }] });
say('may_log2', '*And the cat.* ...Three hundred and eighty-four years I have wondered about that cat.', { f: 'moved', n: 'may_log3' });
say('may_log3', 'You see, I wasn\'t... There is something that this office ought to *declare*. When the water came, I wasn\'t the mayor. I was the *fish in the well*.', { f: 'far', n: 'may_log4' });
say('may_log4', 'They used to give me crumbs. Of honey bread. Every morning, and every one of them said good morning, too. And then one night the well got very, very *big*.', { f: 'moved', n: 'may_log5' });
say('may_log5', 'The mayor was the last up the hill but one. He hung his chain on the well, and he said: *somebody look after the place.* He was looking at the bucket. But I was *in* the bucket.', { f: 'moved', n: 'may_log6' });
say('may_log6', 'And the hat came floating by. So I thought: well. ...*Somebody* had to.', { f: 'far', c: [{ t: 'You are a very good mayor.', n: 'may_good' }, { t: 'He wrote: leave a door open, in case.', n: 'may_case' }] });
say('may_good', '...Write that down, Pinch. ...No. Don\'t write it down. I shall just *remember* it.', { f: 'moved', n: 'may_case2' });
say('may_case', '*In case.* I know. I\'ve been minding it. ...Yes. That was what I was for, you see. I was the *in case*.', { f: 'moved', n: 'may_case2' });
say('may_case2', 'Here. The *Key to the Town*. It opens nothing. We have no locks left, and only one door, and that one is always open. ...That is rather the *point* of it.', { f: 'proud', w: 1, do: g => { F(g).mayorTold = 1; Q(g).advance('glimmer', 'mayor'); }, n: 'may_pop' });
say('may_pop', 'Pinch! The board. Population: *four*. Two residents, one honorary citizen, and one *hill*. ...It\'s a boom.', { f: 'glad', w: 1, after: g => lake(g) && lake(g).board() });
// the chain
say('may_chain', 'There is one more thing. I would not mention it, but it is *draughty*. This chain had five *pearls*. One for every lane.', { f: 'sly', n: 'may_chain2' });
say('may_chain2', 'The *clams* borrowed them. In the year 702. I have sent *letters*.', { f: 'stern', w: 1, c: [{ t: 'I\'ll ask them nicely.', n: 'may_chain3' }, { t: 'Another day, perhaps.', n: 'may_later' }] });
say('may_chain3', '*Very* nicely. And very *slowly*. Clams can\'t bear hurry. If they shut, stand still, and think of something that isn\'t pearls.', { f: 'glad', do: g => Q(g).start('chain') });
say('may_later', 'Of course. I am in the office all day. ...And all night. And all *century*.', { f: 'far' });
say('may_pearls', g => pearlsOf(g) ? `${['No', 'One', 'Two', 'Three', 'Four', 'Five'][pearlsOf(g)]} already! Do I look *official*? More official? Pinch says I look like a *lamp*.` : 'No hurry. That is the whole *secret* of clams.', { f: 'proud' });
say('may_five', 'All *five*. ...The Lower Lane. Mill Lane. The Chapel Road. Baker\'s Row. And the one round the well that never had a name.', { f: 'moved', n: 'may_five2' });
say('may_five2', 'I know who lived in every house, you know. I hear them all when it shines. ...This is for you. Somebody left it in the lost and found in 640. I think that they have *stopped looking*.', { f: 'moved', do: g => Q(g).advance('chain', 'mayor') });
// honey bread
say('may_bread', '...Is that... Is that *honey bread*?', { f: 'oh', c: [{ t: '*(Give him the honey bread.)*', n: 'may_bread2', do: g => { take(g, 'honeybread'); F(g).mayorBread = 1; g.bus.emit('mayorBread'); } }, { t: 'It\'s my lunch.', n: 'may_lunch' }] });
say('may_bread2', '*(He eats it with his eyes shut. It takes a long time.)* ...It is exactly as *wet* as I remember.', { f: 'sleepy', n: 'may_bread3' });
say('may_bread3', 'Tell the baker that the recipe has been *kept*. Tell her... tell her *good morning*.', { f: 'moved' });
say('may_lunch', 'Of course. Of course it is. *(He looks at it until you have put it away.)*', { f: 'far' });
// day after day
say('may_wait', g => ({ clapper: F(g).lakeWheel ? 'The clapper, if you please! It has been lying down for long enough.' : 'The wheel is by the *mill*. It is the round thing that isn\'t a mill any more.', bell: 'The *chapel*! The one with the bubble. Under the bell, and then *up*.', tolly: 'His chest is by the wall. The one with the seven marks. I would go myself, but... *air*.' }[Q(g).stepId('glimmer')] || 'Carry on! Carry on.'), { f: 'stern' });
say('may_idle', g => [
  'Office hours are from the morning until the *next* morning. Do come in.', 'It rings by itself now, at six o\'clock. I have told it that it may.', 'On Tuesday somebody dropped a boot in the lake. I have opened a *file*.', 'Yesterday I inspected the school. Everybody was absent. I let them off with a warning.',
  'Do they still argue about whose turn it is to sweep the square? ...Good. *Good.* That means that they have a square.', 'You float *down*. I have always thought that was very stylish.'][Math.floor(g.t / 24) % 6], { f: 'proud', c: [
  { t: 'About the chain...', if: g => Q(g).state('chain') === -1, n: 'may_chain2' }, { t: 'I brought something from Mossbrook.', if: g => has(g, 'honeybread') && !F(g).mayorBread, n: 'may_bread' }, { t: 'Tell me about the people who lived here.', n: 'may_who' }, { t: 'Good day, Mr. Mayor.', n: 'may_bye' }] });
say('may_who', g => [
  'The *Pembles*, over there. Nine children and one cat. The cat was in charge.', 'The weaver had a loom as big as a barn. When the water came in, she let the last cloth go with it. It went up past the bell like a *sunrise*.', 'The smith tried to hammer the water back. I admired that. It *went* on for some time.',
  'The school had eleven pupils, and a rule: no swimming in the *rain barrel*. I think about that rule a good deal.', 'The inn was called The *Dry Boot*. Every joke has its day, and then it has a very long evening.'][(F(g).mayorTales = (F(g).mayorTales || 0) + 1) % 5], { f: 'far', c: [{ t: 'Another one?', n: 'may_who' }, { t: 'Thank you.', n: 'may_bye' }] });
say('may_bye', 'Good day! Mind the fence.', { f: 'glad' });

// ---------- what is written down there ----------
const LOG = ['*Day 1.* The water is in the lower lane. Everybody is packing. I ring, so that they can hear which way is up.', '*Day 2.* Fog. Rang till my arms went. Changed arms.', '*Day 3.* The baker wanted to take her oven. It took four of us to say no. She cried, and took the recipe instead.',
  '*Day 4.* Two hundred and eleven through the gate. I counted. I ring for the last one.', '*Day 5.* It is the Pemble boy. He went back for his cat. I ring.', '*Day 6.* I can hear him calling, out in the fog. I ring. He is coming nearer. *Ring, Tolly.*',
  '*Day 7.* The boy. *And* the cat. Wet to the ears, all three of us. Going up now. Somebody ought to leave a door open down here, in case.'];
LOG.forEach((t, i) => { LINES['tolly_' + i] = { t, day: i + 1, n: i < 6 ? 'tolly_' + (i + 1) : undefined, do: i === 6 ? g => { F(g).tollyLog = 1; } : undefined }; });
Object.assign(LINES, {
  grandad_0: { t: '*To whoever comes down here.* The door is at the bottom, just as I said. It is a *chapel*. It has a bubble on it, and I could not get in: it floated me back up again, eleven times.', n: 'grandad_1' },
  grandad_1: { t: 'On the twelfth time I lost the boat. If you are reading this you can hold your breath better than I can. *Tell the boy that I was not making it up. E. Fennick.*', do: g => { F(g).grandadNote = 1; } },
  sign_well: { t: '*WATER, 2 coppers.* Somebody has crossed it out, and written underneath, in very small claw marks: *no longer necessary*.' },
  sign_board: { t: g => F(g).mayorTold ? '*OLD GLIMMER. Population:* ~212~ ~1~ ~2~ *4*. The last number is still a little wet. ...Everything here is still a little wet.'.replace(/~(\d+)~/g, '$1, crossed out,') : '*OLD GLIMMER. Population:* 212, crossed out. 1, crossed out. *2*. (The 2 is in another hand. In another *claw*.)' },
  sign_bread: { t: 'The baker\'s recipe is cut into the stone over the oven, for everybody to see: *First: keep it dry.*' },
  sign_school: { t: 'Eleven little hooks, and over every hook a name. Under the last one somebody has written: *Pemble (and cat)*.' },
  sign_inn: { t: 'The slate behind the bar. Everybody in the village owes for soup. At the bottom, in chalk that has not washed out in all this time: *Pay me when we are dry. T.*' }
});

// ---------- which line he begins with ----------
Object.assign(TALK, {
  mayor: g => { const f = F(g), q = Q(g), st = q.stepId('glimmer');
    if (!f.metMayor) return 'may_0'; if (st === 'clapper') return f.lakeWheel ? 'may_clap' : lake(g) && lake(g).at === 'mill' ? 'may_mill' : 'may_wait'; if (st === 'bell') return 'may_chapel'; if (st === 'tolly') return 'may_rang'; if (st === 'mayor') return 'may_log';
    if (q.on('chain', 'mayor')) return 'may_five'; if (q.state('chain') === -1 && !f.chainAsked) { f.chainAsked = 1; return 'may_chain'; } if (has(g, 'honeybread') && !f.mayorBread) return 'may_bread'; if (q.on('chain', 'pearls') && Math.random() < 0.6) return 'may_pearls'; return 'may_idle'; },
  tollylog: () => 'tolly_0', grandadbox: () => 'grandad_0', sign_well: () => 'sign_well', sign_board: () => 'sign_board', sign_bread: () => 'sign_bread', sign_school: () => 'sign_school', sign_inn: () => 'sign_inn'
});
// what he says when nobody has asked (a bubble over his hat)
export const MAYOR_BARKS = {
  mill: ['Mind the fence!', 'That was the *bakery*. You can still smell it. ...No, you can\'t.', 'Left at the *trout*. He isn\'t always there.'], chapel: ['This way! Follow the *pilgrims*. They are mostly shrimps.', 'I have never been late in my life. There was nothing to be late *for*.'], heave: ['*Heave!*', 'With the *horn*! The front end!', 'Pinch says: *bend the knees*.'],
  up: ['In you go! I shall wait out here, where it is *wet*.', 'Under the bell! Then *up*!'], idle: ['Good day! Do you have an appointment?', 'Mind the *cobbles*.', 'Everything in order. As usual.'], after: ['Good day, citizen!', 'Good day, *hill*!', 'Population: *four*!'], doze: ['*Zzz*... motion carried... *zzz*...', '*Zzz*... any other business... *zzz*...']
};

// ---------- up in Mossbrook ----------
Object.assign(LINES, {
  fen_g0: { t: 'That hill of yours, young Sprig. Does it *float*?', c: [{ t: 'He sinks.', n: 'fen_g1' }] },
  fen_g1: { t: '*Good.* ...My grandfather used to say that there\'s a *door* at the bottom of Lake Glimmer. Everybody laughed. And on Tuesday I looked over the side of the boat, and there was a *chimney* looking back.', n: 'fen_g2' },
  fen_g2: { t: 'There\'s an old signpost by the shore, where the road ends. It points straight into the water. Everybody thinks that it fell over. *I* don\'t think it fell over.', c: [{ t: 'We\'ll go and look.', n: 'fen_g3' }, { t: 'That sounds very wet.', n: 'fen_g4' }], do: g => { F(g).fenAsked = 1; } },
  fen_g3: { t: 'East over the bridge, along the road to the lake, and then just... don\'t *stop*. If there\'s a door down there, wipe your feet.', do: g => Q(g).start('glimmer') },
  fen_g4: { t: 'It\'s a lake. I\'d be worried if it was *dry*. ...You\'ll find me here, if your hill gets thirsty.' },
  fen_g5: { t: 'Well? Has your hill made up its mind about getting its feet wet?', c: [{ t: 'We\'re going in!', n: 'fen_g3' }, { t: 'It\'s still thinking.' }] },
  fen_g6: { t: 'The signpost by the lake. East over the bridge and along the road until your ears are wet. *H* calls your hill.' },
  fen_s0: { t: 'Sprig. ...I heard a *bell*. It came up the line. It came up through the *rod*.', n: 'fen_s1' },
  fen_s1: { t: 'Every fish in the lake has turned to look at it. Sixty years I\'ve sat by water, and I never knew that it had a *middle*.', c: [{ t: 'There\'s a whole village down there.', n: 'fen_s2' }] },
  fen_s2: { t: '...*Grandad.* You old... He told everybody. He told *me*. And I said: yes, Grandad. Of course, Grandad. And I gave him his soup.', c: [{ t: '*(Give him the tackle box.)*', if: g => has(g, 'tacklebox'), n: 'fen_box' }, { t: 'You believed him in the end.', n: 'fen_s3' }] },
  fen_s3: { t: 'Aye. Took me sixty years and a chimney. ...I think I\'ll sit here for a bit. You go on.', do: g => { F(g).fenHeard = 1; } },
  fen_box: { t: '*(He opens it. He reads the note, and then he reads it again, moving his lips.)* \"...Tell the boy that I was not making it up.\"', do: g => { take(g, 'tacklebox'); F(g).fenBox = 1; F(g).fenHeard = 1; }, n: 'fen_box2' },
  fen_box2: { t: 'I\'m sixty-eight, you know. And I\'m the *boy*. ...Eleven times. And then he went in *again*.', n: 'fen_box3' },
  fen_box3: { t: 'Here. This was his. He never caught a single thing with it. He said that it wasn\'t *for* catching.', do: g => { const I = g.prog.items; I.starshell = (I.starshell || 0) + 1; g.hud.item('starshell', 1); g.prog.amber += 80; g.bus.emit('amber', { n: 0 }); } },
  fen_bell: { t: g => ['It rings at six. I pull the line in and take my hat off. The fish wait for me.', 'So they\'ve got a *mayor* down there. And he\'s a *fish*. ...I\'ve been fishing in somebody\'s town for forty years, Sprig. Somebody should have *said*.', 'I only throw them back now. It\'s only polite. You never know who\'s on the council.'][Math.floor(g.t / 20) % 3] },
  mari_g0: { t: 'You were *where*? Under the... Sweetpea, my recipe is older than the village. It starts: *\"First: keep it dry.\"* My grandmother always said that somebody must have had a very bad day.', c: [{ t: 'It\'s cut in stone over an oven, down there.', n: 'mari_g1' }] },
  mari_g1: { t: '...She couldn\'t take the *oven*. *(Marigold puts a hand on hers, the way that one pats a horse.)* So she took the recipe. ...Oh, I shall have to sit down.', do: g => { F(g).mariGlim = 1; }, c: [{ t: 'The Mayor says good morning.', if: g => !!F(g).mayorBread, n: 'mari_g2' }, { t: 'It\'s a very good recipe.', n: 'mari_g3' }] },
  mari_g2: { t: 'Then you tell him *good morning* from me. And take him a fresh one. On the house! ...On *both* houses.', do: g => { const I = g.prog.items; I.honeybread = (I.honeybread || 0) + 2; g.hud.item('honeybread', 2); } },
  mari_g3: { t: 'It\'s the best there is, sweetpea. It has been *carried*.' },
  rowan_l0: { t: 'My grandmother had a chair with a white line round its legs, a hand above the floor. I asked her once what it was. She said: that is how far it came, before we picked it *up*.', c: [{ t: 'I\'ve seen where the chair stood.', n: 'rowan_l1' }] },
  rowan_l1: { t: 'Then you know something about this village that it has forgotten itself. We did not *start* here, little sprout. We were *rung* here.', do: g => { F(g).rowanGlim = 1; } }
});
let hooked = false;
export function hookLakeTalk() {
  if (hooked) return; hooked = true; const { fennick, marigold, rowan } = TALK;
  TALK.fennick = g => {
    const f = F(g), q = Q(g), own = fennick(g); if (f.lakeBell && !f.fenHeard && lake(g) && lake(g).fenOn) return 'fen_s0'; if (q.state('lure') !== 'done' || !['fen_idle', 'aw_fen'].includes(own)) return own;
    if (f.lakeBell && !f.fenHeard) return 'fen_s0'; if (f.fenHeard && !f.fenBox && has(g, 'tacklebox')) return 'fen_s2'; if (f.burdock && !f.metMayor) { if (q.state('glimmer') === -1) return f.fenAsked ? 'fen_g5' : 'fen_g0'; if (q.on('glimmer', 'down')) return 'fen_g6'; }
    return own === 'fen_idle' && f.lakeBell ? 'fen_bell' : own;
  };
  TALK.marigold = g => { const own = marigold(g); return own === 'mari_0' && F(g).tollyLog && !F(g).mariGlim ? 'mari_g0' : own; };
  TALK.rowan = g => { const own = rowan(g); return own === 'rowan_idle' && F(g).tollyLog && !F(g).rowanGlim ? 'rowan_l0' : own; };
  const kids = { pip: ['*Wet shoes, wet shoes, up the hill in wet shoes!* You\'re *out*!'], posy: ['If you hear a bell under the water, you have to say *good evening*.'], clover: ['*Two hundred and eleven, and one more, and the CAT!*'] };
  for (const id in kids) { const old = MORE_BARKS[id]; MORE_BARKS[id] = g => (old ? old(g) : []).concat(F(g).lakeBell ? kids[id] : []); }
}
