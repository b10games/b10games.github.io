// What everyone says. LINES are the lines of every conversation (s: who speaks, t: the text, n: the next
// line, c: Sprig's answers, do: what happens when the line is shown, if/else: a line only for some
// moments). TALK picks where a conversation with someone starts, from how far the story has got. BARKS
// are the little things villagers say when Sprig walks past.
import { ITEMS } from './items.js';

export const NAMES = {
  sprig: { name: 'Sprig', color: '#9bd768' },
  rowan: { name: 'Elder Rowan', title: 'Keeper of the Heartling', color: '#c8ec96' },
  juni: { name: 'Juni', title: 'Scout of the Old Roads', color: '#ffad5a' },
  bramble: { name: 'Bramble', title: 'Smith', color: '#ff9a6a' },
  marigold: { name: 'Marigold', title: 'Merchant', color: '#ffd66b' },
  fennick: { name: 'Old Fennick', title: 'Fisher', color: '#9fd0f0' },
  thistle: { name: 'Thistle', title: 'Farmer', color: '#d6b0ff' },
  hazel: { name: 'Hazel', title: 'Keeper of the Sleepy Acorn', color: '#ffb6cc' },
  oswin: { name: 'Oswin', title: 'Miller', color: '#f0e2c4' },
  pip: { name: 'Pip', color: '#8fe0ff' }, posy: { name: 'Posy', color: '#ffb6d6' },
  board: { name: 'Notice Board', title: 'Mossbrook Square', color: '#e8c890' },
  glimmer: { name: 'Glimmerhorn', title: 'Spirit of Whisperwood', color: '#ffe6a0' }
};

// ---------- helpers for lines that do things ----------
const Q = g => g.quests;
export const has = (g, id, n = 1) => (g.prog.items[id] || 0) >= n;
export const take = (g, id, n = 1) => { g.prog.items[id] = Math.max(0, (g.prog.items[id] || 0) - n); };
function buy(g, id, price) {
  if (g.prog.amber < price) { g.shopMsg = 'Oh, sweetpea, you\'re a little short on Amber. Come back after you\'ve poked a few Gloomlings.'; g.bus.emit('nope'); return; }
  g.prog.amber -= price; g.prog.items[id] = (g.prog.items[id] || 0) + 1; g.hud.item(id, 1); g.bus.emit('buy');
  g.shopMsg = ['Pleasure doing business! Anything else?', 'A fine choice. Anything else, sweetpea?', 'There you go! What else?'][Math.floor(Math.random() * 3)];
}
const PRICE = { gloomdust: 2, thornhide: 4, wispglass: 5, gloomheart: 20, eveink: 9 };
function sellAll(g) {
  let n = 0, keep = Q(g).state('hides') !== -1 && Q(g).state('hides') !== 'done' ? 3 : 0;
  for (const id in PRICE) { let k = g.prog.items[id] || 0; if (id === 'thornhide') k = Math.max(0, k - keep); if (k > 0) { n += k * PRICE[id]; g.prog.items[id] -= k; } }
  g.prog.amber += n; if (n) g.bus.emit('buy');
  g.shopMsg = n ? `Gloom Dust, thornhide, wisp glass... the alchemists in Aldermoor pay well for these. Here you are: *${n} Amber*.` : 'You\'ve nothing I can sell on, sweetpea. Creatures drop all sorts when the Gloom leaves them.';
}
const canSell = g => Object.keys(PRICE).some(id => (g.prog.items[id] || 0) > 0);
function wakeBlade(g) {
  g.prog.flags.bramble = 1;
  const v = g.town && g.town.find('bramble'), p = v ? v.pos : g.player.pos;
  g.fx.burst('spark', p.x, p.y + 1.2, p.z, 30, 4, { up: 2 }); g.fx.burst('magic', g.player.pos.x, g.player.pos.y + 1, g.player.pos.z, 26, 2.5, { up: 1.2 });
  g.bus.emit('bladeWake'); g.cam && g.cam.shake && g.cam.shake(0.25);
}
function rest(g) {
  g.sky.time = 7; g.player.hp = g.player.maxHp; g.player.st = g.player.maxSt;
  const f = document.getElementById('fade'); f.style.opacity = 1; setTimeout(() => { f.style.opacity = 0; }, 900);
  g.bus.emit('rest');
}

export const LINES = {
  // ---------- Elder Rowan ----------
  rowan_0: { t: 'Ah, little sprout. You came. Good.', n: 'rowan_1' },
  rowan_1: { t: 'Look up at the Heartling, Sprig. Its leaves are turning violet. It was grown from a cutting of the *Time Tree* itself, long before I was born. What the Tree feels, it feels.', n: 'rowan_2' },
  rowan_2: { t: 'Last night the Time Tree\'s glow went out. For the first time in a thousand years.', c: [{ t: 'What does that mean?', n: 'rowan_3' }, { t: 'Is that why the Gloom came to the glade?', n: 'rowan_3b' }] },
  rowan_3b: { t: 'Juni saw Gloom creatures in the *Wilted Glade* at dawn. It is creeping up from the old roots, where the Tree reaches furthest under the ground. But that is only what we can see.', n: 'rowan_3' },
  rowan_3: { t: 'Deep inside the Tree beats its *Heart*. It keeps every day in its place: yesterday behind us, tomorrow ahead of us. Without it, time begins to fray. And where time frays, the *Gloom* gets in.', n: 'rowan_4' },
  rowan_4: { t: 'Something has happened to the Heart. I am too old to go and look. But you, little sprout, carry a *Sproutblade*.', c: [{ t: 'This old thing? It can\'t even cut bread.', n: 'rowan_5' }, { t: 'Who would want to hurt the Heart?', n: 'rowan_4b' }] },
  rowan_4b: { t: 'Who indeed. There is an old story about a bean who wanted to stop time altogether, so that nothing he loved could ever end. A story, Sprig. Only a story.', n: 'rowan_5' },
  rowan_5: { t: 'It was grown from a twig of the Time Tree. It sleeps until it is needed. Take it to *Bramble*; the forge will wake it.', do: g => Q(g).advance('sprout', 'rowan'), c: [{ t: 'I\'ll go and see Bramble.' }] },
  rowan_b: { t: 'Bramble\'s forge is on the *west street*. Follow the sound of the hammer.' },
  rowan_j: { t: 'Juni knows the old roads better than anyone. She will be waiting for you at the *west gate*.' },
  rowan_seeds: { t: 'A *Timeseed* is the Time Tree\'s own seed. Plant one in a Root Shrine and the Gloom there has to let go. Gloomlings hoard anything that glows: if the glade\'s seed is gone, look where they nest.', n: 'rowan_seeds2' },
  rowan_seeds2: { t: 'And there are more seeds out in the forest, Sprig. Some hidden, some carried off. Wherever you see a thread of *gold light* rising into the sky, go and look.' },
  rowan_g0: { t: 'I felt it, Sprig. This morning the Heartling grew one green leaf. One! You did that.', n: 'rowan_g1' },
  rowan_g1: { t: 'But the Gloom is thickest in the fen, at the *Antler Ring*. The forest\'s guardian lives there: *Gloamhorn*, the great stag. He has kept Whisperwood safe for three hundred years.', n: 'rowan_g2' },
  rowan_g2: { t: 'If the Gloom has taken him, the whole forest will follow. Go carefully. And Sprig... don\'t hurt him more than you must. He is not the enemy.', do: g => Q(g).advance('guardian', 'rowan'), c: [{ t: 'I\'ll bring him back.', n: 'rowan_g3' }, { t: 'Where is the Antler Ring?', n: 'rowan_gw' }] },
  rowan_g3: { t: 'That is all an old bean can ask.' },
  rowan_gw: { t: 'West along the road, through *Whisperwood* with its giant trees, then south-west where the ground turns soft. The stones of the Ring stand up out of the fen like antlers.' },
  rowan_d0: { t: 'Glimmerhorn runs free again, and Whisperwood is breathing. But look at the Tree, Sprig. Still dark. Without its Heart, the Gloom will only creep back.', n: 'rowan_d1' },
  rowan_d1: { t: 'There is an old song the Keepers sing. *"At the Tree\'s foot a Green Door sleeps. Heal the roots, and the Door will wake."* I always thought it was only a song.', n: 'rowan_d2' },
  rowan_d2: { t: 'The Gloom has its teeth in the roots of the Tree itself. A *Timeseed* fell among them the night the Heart was taken. Find it, and wake the *Root Shrine* there.', do: g => Q(g).advance('door', 'rowan'), c: [{ t: 'Then I\'ll wake the Door.', n: 'rowan_d3' }, { t: 'Where would a door like that go?', n: 'rowan_d4' }] },
  rowan_d3: { t: 'Go well, little sprout. And if it opens... listen to where it wants to take you.' },
  rowan_d4: { t: 'To other times, the song says. To the first days, when the Tree was young. Whoever took the Heart, Sprig... perhaps the answer is not in our age at all.' },
  rowan_dw: { t: 'The Time Tree stands north of Mossbrook, up the hill road. The seed will be glowing somewhere among the roots. Mind the Gloom creatures there.' },
  rowan_do: { t: g => g.prog.flags.skyVisited ? 'You went through! Islands in the sky, you say? The song never said the first days were so... high. Go back when you are ready. The Door will wait.' : 'The whole village felt it when the Door woke. A green light, like the first leaf of spring. Go, Sprig. The past is waiting.' },
  rowan_idle: { t: g => ['Every era has its keepers, little sprout. Mossbrook\'s is me. For now.', 'The Heartling hums when you are near. It knows you.', 'Rest when you can. The Gloom does not sleep, but beans must.'][Math.floor(g.t / 30) % 3] },
  // ---------- Bramble ----------
  bramble_0: { t: 'Hmph. Sprig. Heard the hammer, did you?', c: [{ t: 'Rowan says you can wake my Sproutblade.', n: 'bramble_1' }, { t: 'What are you making?', n: 'bramble_0b' }] },
  bramble_0b: { t: 'Horseshoes. For a horse we don\'t have. Keeps the hands busy.', c: [{ t: 'Rowan says you can wake my Sproutblade.', n: 'bramble_1' }] },
  bramble_1: { t: 'Hmph. So the old twig\'s needed again.', n: 'bramble_2' },
  bramble_2: { t: 'Give it here.', n: 'bramble_3' },
  bramble_3: { t: '...There. Feel that? It\'s *listening* now.', do: wakeBlade, n: 'bramble_4' },
  bramble_4: { t: 'Plant it in the ground and the roots will answer. My old master called it the *Bramble Line*. Press *Q*: roots burst up in a line and throw whatever stands on them.', n: 'bramble_5' },
  bramble_5: { t: 'Don\'t try it in my smithy.', do: g => Q(g).advance('sprout', 'bramble') },
  bramble_idle: { t: 'Hmph. Steel is honest. Gloom isn\'t.', c: [{ t: 'Do you need anything?', n: 'bramble_h0', if: g => Q(g).state('hides') === -1 }, { t: 'I brought thornhide.', n: 'bramble_h2', if: g => Q(g).on('hides', 'back') && has(g, 'thornhide', 3) }, { t: 'See you, Bramble.' }] },
  bramble_h0: { t: 'Bellows are torn. *Thornback hide* would patch them. Three pieces. Thornbacks roam the road to the *Hollow Stump*, past the glade.', do: g => Q(g).start('hides'), n: 'bramble_h1' },
  bramble_h1: { t: 'They charge in a straight line. Step aside and let them meet a tree.' },
  bramble_h2: { t: 'Hmph. Good hide. ...Thank you, Sprig.', do: g => { take(g, 'thornhide', 3); Q(g).advance('hides', 'back'); } },
  // ---------- Juni ----------
  juni_0: { t: 'There you are! I\'ve been waiting since breakfast. Well. Second breakfast.', n: 'juni_1' },
  juni_1: { t: 'I scouted the *Wilted Glade* this morning. It\'s crawling with Gloomlings: little violet things with too many teeth. And the *Root Shrine* in the middle has gone completely dark.', c: [{ t: 'A Root Shrine?', n: 'juni_2' }, { t: 'Gloomlings? They sound cute.', n: 'juni_1b' }] },
  juni_1b: { t: 'Cute until they bite your ankles. Trust me.', n: 'juni_2' },
  juni_2: { t: 'It\'s where the Time Tree\'s roots come up out of the ground. Plant a *Timeseed* in one and the Gloom has to back off. But Gloomlings hoard anything shiny. I\'d bet a week of pies they\'ve got the glade\'s seed.', n: 'juni_3' },
  juni_3: { t: 'Follow the *west road*. I\'ll keep watch here. Someone has to stop Pip and Posy marching off to fight the Gloom with a butterfly net.', do: g => Q(g).advance('sprout', 'juni'), c: [{ t: 'Wish me luck.', n: 'juni_4' }] },
  juni_4: { t: 'Luck? You\'ve got a magic sword and a scarf. What more do you want?' },
  juni_seeds: { t: 'The glade\'s along the west road. You can\'t miss it: it\'s the bit of forest that looks like a bruise.' },
  juni_after: { t: 'You actually did it! I saw the light from here, like a sunrise going the wrong way.', c: [{ t: 'It was nothing.', n: 'juni_after2' }, { t: 'Have you seen anything strange lately?', n: 'juni_stars' }] },
  juni_after2: { t: 'It was *something*. Don\'t let it go to your sprout.' },
  juni_stars: { t: 'Have you looked at the stars? Some of them blink twice. Like they\'re... repeating. I counted. I always count.' },
  juni_idle: { t: g => ['I\'ve mapped every road in the valley. Twice. The second time with my eyes open.', 'The Gloom smells like a candle someone just blew out. Have you noticed?', 'One day I\'m going to walk the road past the mountains and see what\'s there.'][Math.floor(g.t / 30) % 3] },
  // ---------- Marigold ----------
  mari_0: { t: 'Sprig, sweetpea! Honey bread, Dew Tonics, everything a hero needs. Well. Everything I have.', n: 'mari_shop' },
  mari_shop: { t: g => g.shopMsg || 'What\'ll it be?', c: [
    { t: 'Buy a Dew Tonic (*15 Amber*)', n: 'mari_res', do: g => buy(g, 'dew', 15) },
    { t: 'Buy Honey Bread (*8 Amber*)', n: 'mari_res', do: g => buy(g, 'honeybread', 8) },
    { t: 'Sell what the creatures dropped', n: 'mari_res', do: sellAll, if: canSell },
    { t: 'Just looking.', n: 'mari_bye' }] },
  mari_res: { t: g => g.shopMsg, n: null, c: [
    { t: 'Buy a Dew Tonic (*15 Amber*)', n: 'mari_res', do: g => buy(g, 'dew', 15) },
    { t: 'Buy Honey Bread (*8 Amber*)', n: 'mari_res', do: g => buy(g, 'honeybread', 8) },
    { t: 'Sell what the creatures dropped', n: 'mari_res', do: sellAll, if: canSell },
    { t: 'That\'s all, thanks.', n: 'mari_bye' }] },
  mari_bye: { t: 'Come back soon! Bring Amber!', after: g => { g.shopMsg = null; } },
  // ---------- Old Fennick ----------
  fen_0: { t: 'Shh. You\'ll scare the fish. ...Oh, it\'s you, young Sprig.', n: 'fen_1' },
  fen_1: { t: 'Forty years I\'ve fished this river and never once lost my *lucky lure*. Then this morning a *Murkwisp*, glowing like a bad dream, snatched it right off my line.', n: 'fen_2' },
  fen_2: { t: 'Flew off towards *Lake Glimmer*, it did. East, over the bridge.', c: [{ t: 'I\'ll get it back for you.', n: 'fen_3' }, { t: 'Maybe it\'s time for a new lure?', n: 'fen_2b' }] },
  fen_2b: { t: 'A NEW lure? Hah! You young beans. That lure has caught forty years of supper.', c: [{ t: 'All right, I\'ll get it back.', n: 'fen_3' }, { t: 'Good luck with the fish.' }] },
  fen_3: { t: 'You would? Bless your sprout. Look along the lake\'s *north-west shore*. Wisps love the shimmer on the water.', do: g => Q(g).start('lure') },
  fen_wait: { t: 'Wisps love the shimmer on Lake Glimmer. East over the bridge, down the road to the shore, then north along the water. One of them will have something *copper* dangling under it.' },
  fen_done: { t: 'My lure! Look at it, still shiny. Here, take this. Found it inside a fish once. Don\'t ask.', do: g => { take(g, 'lure'); Q(g).advance('lure', 'back'); } },
  fen_idle: { t: g => ['The river\'s been running strange. Yesterday it ran a little *uphill*. Only for a moment. I\'m old, Sprig, but I\'m not that old.', 'My grandfather said the lake hides a door at the bottom. A door to *when*, not where. Hah. Fishermen\'s tales.', 'Best bait in the valley? Honey bread. Don\'t tell Marigold.'][Math.floor(g.t / 30) % 3] },
  // ---------- Hazel ----------
  hazel_0: { t: 'Welcome to the *Sleepy Acorn*, dear! Beds upstairs, soup on the fire, gossip for free.', n: 'hazel_1' },
  hazel_1: { t: 'Lantern Night is in three days, and look at my lanterns: dark as old tea. The glowcaps inside went grey with this Gloom.', c: [{ t: 'I\'ll find you fresh glowcaps.', n: 'hazel_2' }, { t: 'Where do glowcaps grow?', n: 'hazel_1b' }, { t: 'Can I rest here?', n: 'hazel_rest' }] },
  hazel_1b: { t: 'In the shade of *Whisperwood*, under the giant trees, and along the edge of the fen. They glow blue. You can\'t miss them.', c: [{ t: 'I\'ll find you some.', n: 'hazel_2' }, { t: 'Maybe later.' }] },
  hazel_2: { t: 'Five would do it. Oh, you\'re a dear. The whole village will see them!', do: g => Q(g).start('lanterns') },
  hazel_wait: { t: g => `Five glowcaps, dear${has(g, 'glowcap') ? ` (you have ${g.prog.items.glowcap})` : ''}. Whisperwood, under the big trees.`, c: [{ t: 'Can I rest here?', n: 'hazel_rest' }, { t: 'I\'m on it.' }] },
  hazel_done: { t: 'Oh, look at them glow! Lantern Night is saved. Here, for your trouble, and a loaf for the road.', do: g => { take(g, 'glowcap', 5); g.prog.flags.lanterns = 1; Q(g).advance('lanterns', 'back'); } },
  hazel_idle: { t: 'Oswin says the mill wheel turned backwards for a whole minute last Tuesday. Backwards! I said, Oswin, you\'ve been at the cider.', c: [{ t: 'Can I rest here?', n: 'hazel_rest' }, { t: 'Bye, Hazel.' }] },
  hazel_rest: { t: 'A room\'s always free for you, dear. Sleep until morning?', c: [{ t: 'Yes, until morning.', n: 'hazel_rested', do: rest }, { t: 'Not now.' }] },
  hazel_rested: { t: 'Rise and shine! There\'s porridge if you want it.' },
  // ---------- Oswin, Thistle, the children ----------
  oswin_0: { t: g => ['Flour to you, Sprig! ...That\'s a miller\'s joke. Flour. Flower. I\'ll keep working on it.', 'The wheel turned backwards last Tuesday. For a whole minute. The river didn\'t, mind. Just the wheel.', 'What do you call a bean who guards the mill? A *mill-itary* bean. ...No? Hazel laughed.'][Math.floor(g.t / 20) % 3] },
  thistle_0: { t: g => Q(g).state('seeds') === 'done' ? 'My field\'s green again at the edges! Whatever you did out there, Sprig, do it again.' : 'The edges of my field went grey overnight. *Grey!* Pumpkins don\'t come in grey.' },
  pip_0: { t: g => Q(g).state('seeds') === 'done' ? 'Did you really beat the Gloom? Was it scary? Did it have teeth? How many teeth?' : 'You\'re it! ...Wait, are you playing? You\'re not even playing. Posy, Sprig isn\'t playing!' },
  posy_0: { t: 'When I grow up I\'m going to have a Sproutblade too. A pink one. With sparkles.' },
  folk_0: { t: g => folkLine(g) },
  // ---------- Glimmerhorn, freed ----------
  glim_0: { t: '...Little sprout. Your blade is gentle. The Gloom could not hold me while you fought it so.', n: 'glim_1' },
  glim_1: { t: 'For seven nights it whispered in my ears. It came from the *Time Tree*. From the hollow where the Heart used to beat.', n: 'glim_2' },
  glim_2: { t: 'A tall shape walked out of that hollow with the Heart in its hands. Its crown was made of thorns, and it walked like a king.', c: [{ t: 'The Dark King?', n: 'glim_3' }, { t: 'Where did it go?', n: 'glim_3b' }] },
  glim_3: { t: 'So the beanfolk call him. But he did not smell of darkness, little one. He smelled of old leaves and of sorrow. As if he had loved that Tree once.', n: 'glim_4' },
  glim_3b: { t: 'Not anywhere. *Anywhen*. He stepped into the Tree\'s light and was gone, into another age. The Tree remembers every age, you see.', n: 'glim_4' },
  glim_4: { t: 'Take this seed. It fell from my antlers when the Gloom left me. Plant it in the *Root Shrine* by the Ring and the fen will breathe again.', n: 'glim_5' },
  glim_5: { t: 'And when you need to be swift, call for me. I carried the Keepers of old across this forest. I will carry you.', do: g => { g.prog.flags.glimbond = 1; }, n: 'glim_6' },
  glim_6: { s: 'me', t: 'Thank you, Glimmerhorn. I\'ll bring the Heart back. I promise.' },
  glim_idle: { t: g => g.prog.healed.arena ? 'The fen sings again. Listen... frogs! I had forgotten frogs.' : 'The seed, little sprout. The Root Shrine by the Ring is waiting for it.' },
  // ---------- things to read ----------
  board_0: { s: 'board', t: g => 'LANTERN NIGHT in three days! Lanterns by the Sleepy Acorn. *Lost:* one lucky lure, copper, one glass eye. Ask Fennick. *Wanted:* thornback hide. Bramble. *Seen the Gloom?* Tell Elder Rowan.' }
};

// where a conversation with someone starts
export const TALK = {
  rowan: g => { const q = Q(g); if (q.state('sprout') === -1) q.start('sprout');
    if (q.on('sprout', 'rowan')) return 'rowan_0'; if (q.on('sprout', 'bramble')) return 'rowan_b'; if (q.on('sprout', 'juni')) return 'rowan_j';
    if (q.on('guardian', 'rowan')) return 'rowan_g0'; if (q.state('guardian') !== -1 && q.state('guardian') !== 'done') return 'rowan_gw';
    if (q.state('seeds') !== -1 && q.state('seeds') !== 'done') return 'rowan_seeds';
    if (q.on('door', 'rowan')) return 'rowan_d0'; if (q.on('door', 'seed') || q.on('door', 'shrine')) return 'rowan_dw';
    if (q.state('door') !== -1 && (q.state('door') !== 'done' || !g.prog.flags.rowanSky)) { if (g.prog.flags.skyVisited) g.prog.flags.rowanSky = 1; return 'rowan_do'; }
    return 'rowan_idle'; },
  bramble: g => Q(g).on('sprout', 'bramble') ? 'bramble_0' : 'bramble_idle',
  juni: g => { const q = Q(g); if (q.on('sprout', 'juni')) return 'juni_0'; if (q.state('seeds') !== -1 && q.state('seeds') !== 'done') return 'juni_seeds'; if (q.state('seeds') === 'done' && !g.prog.flags.juniThanks) { g.prog.flags.juniThanks = 1; return 'juni_after'; } return 'juni_idle'; },
  marigold: g => 'mari_0',
  fennick: g => { const q = Q(g); if (q.state('lure') === -1) return 'fen_0'; if (q.on('lure', 'back') || q.on('lure', 'find') && has(g, 'lure')) { if (q.on('lure', 'find')) q.advance('lure', 'find'); return 'fen_done'; } if (q.state('lure') !== 'done') return 'fen_wait'; return 'fen_idle'; },
  hazel: g => { const q = Q(g); if (q.state('lanterns') === -1) return 'hazel_0'; if (q.state('lanterns') !== 'done' && has(g, 'glowcap', 5)) { if (q.on('lanterns', 'find')) q.advance('lanterns', 'find'); return 'hazel_done'; } if (q.state('lanterns') !== 'done') return 'hazel_wait'; return 'hazel_idle'; },
  oswin: g => 'oswin_0', thistle: g => 'thistle_0', pip: g => 'pip_0', posy: g => 'posy_0', board: g => 'board_0',
  glimmer: g => 'glim_idle'
};
for (const id of ['basil', 'clover', 'tansy', 'moss', 'peony']) TALK[id] = () => 'folk_0';

function folkLine(g) {
  const q = Q(g), done = q.state('seeds') === 'done';
  const L = done ? ['The glade is green again! They say it was you, Sprig!', 'I slept all night without dreaming of violet. First time in a week.', 'Is it true the Heartling grew a new leaf? I must go and see.']
    : ['Have you heard? The Time Tree went dark last night.', 'Lovely morning... or it was, before the Heartling started wilting.', 'Marigold\'s honey bread is the best in the valley. Don\'t tell the bakers in Aldermoor.', 'My grandmother said the Gloom came once before, long ago. Before the Keepers.', 'Juni went out before sunrise again. That girl never sleeps.'];
  return L[Math.floor(g.t / 7 + g.player.pos.x) % L.length | 0] || L[0];
}

// barks for people of other eras (sky_story.js adds them): id -> g => [lines]; '_' + era id for anyone else there
export const MORE_BARKS = {};

// a little something to say when Sprig walks past (or null)
export function bark(g, v) {
  const q = Q(g), id = v.id, r = Math.random();
  const more = MORE_BARKS[id] || (g.era && g.era.id !== 'forest' && r < 0.5 ? MORE_BARKS['_' + g.era.id] : null);
  if (more) { const L = more(g); return L && L.length ? L[Math.floor(Math.random() * L.length)] : null; }
  if (g.era && g.era.id !== 'forest') return null;
  const by = {
    rowan: q.on('sprout', 'rowan') ? ['Sprig! Come, I must talk to you.', 'Little sprout, over here.'] : ['Mind the Gloom, little sprout.'],
    juni: q.on('sprout', 'juni') ? ['Sprig! Over here, at the gate!'] : ['Race you to the bridge! ...Later.', 'Don\'t get eaten.'],
    bramble: q.on('sprout', 'bramble') ? ['Hmph. Bring that blade here.'] : ['Hmph.', 'Mind the sparks.'],
    marigold: ['Fresh honey bread! Dew Tonics!', 'Sprig, sweetpea! Come and look!', 'Best prices this side of the Time Tree!'],
    fennick: ['Shh... they\'re biting.', 'Nibble... nibble...'],
    thistle: ['Grow, you stubborn pumpkins.', 'Morning, Sprig!'],
    hazel: ['Soup\'s on, dear!', 'Wipe your boots!'],
    oswin: ['Flour to you!', 'Mind the wheel!'],
    pip: ['You\'re it!', 'Can\'t catch me!'], posy: ['Pip, wait for me!', 'I\'m the Gloom! Rawr!']
  }[id] || (r < 0.5 ? ['Morning, Sprig!', 'Lovely day for it.', 'Off on an adventure?'] : null);
  return by ? by[Math.floor(Math.random() * by.length)] : null;
}
