// What the people of the first days say, and the Sky Isles' quests. Aerie is the village above the clouds;
// the Temple of First Light stands on the highest island, where Sister Vela keeps the young Tree's light with
// her pupil Orin (a boy who loves the Tree so much he cannot bear to think of anything ending).
// Everything here is added to the game's lists (story.js and quests.js) when the game starts, so the sky's
// quests show in the journal even while Sprig is back in the forest.
import { NAMES, LINES, TALK, MORE_BARKS, has, take } from './story.js';
import { QUESTS, campWith } from './quests.js';
import { HARP_IDS, HARP_INFO } from './harps.js';
import { acornTalk } from './threads_story.js';

const Q = g => g.quests;
const near = (g, x, z, r) => Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < r;
const npc = (id) => Object.assign((g) => { const v = g.town && g.town.find && g.town.find(id); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; }, { who: id });      // (who: they wait there for Sprig, npc.js)
const singing = g => HARP_IDS.filter(id => g.prog.harps && g.prog.harps[id]).length;
const harpAt = (id) => (g) => { const h = g.era.harps && g.era.harps[id]; return h ? [h.x, h.z, h.gy + 8] : null; };
const crystalAt = (id) => (g) => { const c = g.restore && g.restore.crystals && g.restore.crystals.find(c => c.id === id && !c.got); return c ? [c.pos.x, c.pos.z, c.pos.y + 3] : null; };
const campAt = (id) => (g) => { const c = g.spawner && g.spawner.camps.find(c => c.id === id); return c ? [c.x, c.z] : null; };
// the nearest harp still silent
function silentHarp(g) {
  const H = g.era.harps; if (!H) return null;
  const p = g.player.pos; let best = null, bd = 1e9;
  for (const id of HARP_IDS) { if (g.prog.harps && g.prog.harps[id]) continue; const h = H[id], d = Math.hypot(h.x - p.x, h.z - p.z); if (d < bd) { bd = d; best = [h.x, h.z, h.gy + 8]; } }
  return best;
}
const sealedDawn = g => !(g.prog.cleared && g.prog.cleared['sky-dawn']);

// ---------- the people ----------
Object.assign(NAMES, {
  wren: { name: 'Elder Wren', title: 'Windkeeper of Aerie', color: '#bfe0ff' },
  lio: { name: 'Lio', title: 'Kite-flyer', color: '#ffb35a' },
  tamsin: { name: 'Tamsin', title: 'Trader', color: '#ffd66b' },
  corra: { name: 'Corra', title: 'Kite Maker', color: '#ff9ac8' },
  bo: { name: 'Bo', title: 'Baker', color: '#ffe2b0' },
  mabbin: { name: 'Mabbin', title: 'Weaver', color: '#d6c8ff' },
  wick: { name: 'Wick', color: '#9fe8ff' }, skye: { name: 'Skye', color: '#ffc0e0' },
  vela: { name: 'Sister Vela', title: 'Keeper of the First Light', color: '#fff0b8' },
  orin: { name: 'Orin', title: 'Apprentice of the Temple', color: '#a8f0a0' },
  pell: { name: 'Pell', color: '#c8e8ff' }, nim: { name: 'Nim', color: '#ffe0c8' }, dot: { name: 'Dot', color: '#f0d0ff' }, arlo: { name: 'Arlo', color: '#d0ffd8' }, hollis: { name: 'Hollis', color: '#fff0c0' }
});

// ---------- helpers for lines that do things ----------
const SKY_PRICE = { stormwool: 4, galefeather: 4, shardscale: 6, gloomdust: 2, thornhide: 4, wispglass: 5, gloomheart: 20, eveink: 9 };
// (things a job still needs are kept back)
const KEEP = { galefeather: ['kites', 3], stormwool: ['wool', 4], shardscale: ['glass', 4], thornhide: ['hides', 3] };
function buy(g, id, price) {
  if (g.prog.amber < price) { g.shopMsg = 'Ooh, not quite enough Amber, love. The creatures out on the isles drop all sorts. Bring me some and we\'ll talk.'; g.bus.emit('nope'); return; }
  g.prog.amber -= price; g.prog.items[id] = (g.prog.items[id] || 0) + 1; g.hud.item(id, 1); g.bus.emit('buy');
  g.shopMsg = ['Lovely! Anything else?', 'There you go, fresh as the morning wind. What else?', 'A fine choice. Anything else, love?'][Math.floor(Math.random() * 3)];
}
function sellSky(g) {
  let n = 0;
  for (const id in SKY_PRICE) {
    let k = g.prog.items[id] || 0; const kp = KEEP[id];
    if (kp) { const st = Q(g).state(kp[0]); if (st !== -1 && st !== 'done') k = Math.max(0, k - kp[1]); }
    if (k > 0) { n += k * SKY_PRICE[id]; g.prog.items[id] -= k; }
  }
  g.prog.amber += n; if (n) g.bus.emit('buy');
  g.shopMsg = n ? `Stormwool, feathers, crystal scales... the weavers and glassmakers will be glad of these. Here you are: *${n} Amber*.` : 'Nothing I can sell on, love. The creatures drop wool and feathers and scales when the Gloom leaves them.';
}
const canSell = g => Object.keys(SKY_PRICE).some(id => (g.prog.items[id] || 0) > 0);
function rest(g) {
  g.sky.time = 7; g.player.hp = g.player.maxHp; g.player.st = g.player.maxSt;
  const f = document.getElementById('fade'); f.style.opacity = 1; setTimeout(() => { f.style.opacity = 0; }, 900);
  g.bus.emit('rest');
}
const giveCrystal = g => { if (!g.prog.flags.lioCrystal && g.restore && g.restore.give) g.restore.give(); };

Object.assign(LINES, {
  // ---------- Elder Wren ----------
  wren_0: { t: 'Welcome, little one. You came along the Sky Road from the young Tree. You smell of it... of the Tree, and of a time that has not come yet.', n: 'wren_1' },
  wren_1: { t: 'Listen. Do you hear that? ...No? That is the trouble. Five *Windharps* stand on the little isles around Heartspring. Since the first days the wind has played them, and their song holds the isles in their places.', n: 'wren_2' },
  wren_2: { t: 'Three nights ago the harps fell silent, one after another. Their *Aria Crystals* were torn away by the Gloom. Sap of the young Tree, hardened in the first light of the world.', n: 'wren_3' },
  wren_3: { t: 'Without the song the isles drift apart. The bridges fray. And the storm over *Stormcrown* grows hungrier every day.', c: [{ t: 'How do I wake a harp?', n: 'wren_4' }, { t: 'Where would I find a crystal?', n: 'wren_5' }] },
  wren_4: { t: 'Set an Aria Crystal back in its socket, and the wind will remember the song. But the Gloom\'s creatures guard the silent harps. Drive them off first.', n: 'wren_5' },
  wren_5: { t: 'Ask *Lio*. He swears a crystal fell out of the sky into his kite lines. You\'ll find him on the *kite dock*, as always, at the edge of the village.', do: g => Q(g).advance('silent', 'wren'), c: [{ t: 'I\'ll find Lio.' }, { t: 'What is the Gloom doing here, in the first days?', n: 'wren_6' }] },
  wren_6: { t: 'I do not know, little one. It came out of nowhere, like a shadow without anything to cast it. As if something has gone wrong much later... and the wrongness is leaking back through time.' },
  wren_w: { t: 'Lio is on the *kite dock*, past the market. Follow the kites.' },
  wren_h: { t: g => sealedDawn(g) ? 'The *Dawn Harp* stands on the high islet north-east of Heartspring. Ride the rising air at Heartspring\'s north edge and glide across. Mind the creatures guarding it.' : 'The way to the Dawn Harp is clear. Set the crystal in its socket and let the wind remember.' },
  wren_s: { t: g => `${singing(g)} of five harps sing again. Can you hear the difference, little one? The isles are holding each other a little tighter.`, c: [{ t: 'Where are the other crystals?', n: 'wren_s2' }, { t: 'Can I rest at your house?', n: 'wren_rest' }, { t: 'Goodbye, Wren.' }] },
  wren_s2: { t: 'Sister Vela at the *Temple of First Light* knows the old songs better than anyone. If the crystals can be found, she will know where.' },
  wren_e0: { t: 'You hear it? All five... the *Song of the Isles*. I had begun to think I would never hear it again.', n: 'wren_e1' },
  wren_e1: { t: 'And under the song... did you hear the other voice? Far to the north-west, at the *Roost*. A dragon\'s song. *Nimbus* is answering the harps.', n: 'wren_e2' },
  wren_e2: { t: 'The young cloud dragon has not sung since the Gloom came. The Roost is high, and the winds round it are wild. But when you are ready, Sprig... I think Nimbus would like to meet you.', do: g => { g.prog.flags.nimbusCall = 1; Q(g).advance('eye', 'wren'); }, c: [{ t: 'Then I\'ll go to the Roost.', n: 'wren_e3' }, { t: 'Who is Nimbus?', n: 'wren_e4' }] },
  wren_e3: { t: 'Not yet, not yet. Even the wind needs time to settle after a song like that. But soon.' },
  wren_e4: { t: 'The last of the cloud dragons born in the first days. Young, and proud, and lonely. Dragons bond for life, little one. Choose your words with care when you meet.' },
  wren_idle: { t: g => ['The wind told me you would come. Well. It hummed something. I chose to hear it that way.', 'A Windkeeper listens more than she speaks. That is the whole secret.', 'When the bell sings by itself, a storm is coming. It has been singing a great deal lately.'][Math.floor(g.t / 30) % 3], c: [{ t: 'Can I rest at your house?', n: 'wren_rest' }, { t: 'Goodbye, Wren.' }] },
  wren_rest: { t: 'Of course. There is a hammock by the window. You will sleep like a cloud. Rest until morning?', c: [{ t: 'Yes, until morning.', n: 'wren_rested', do: rest }, { t: 'Not now.' }] },
  wren_rested: { t: 'Good morning, little one. The wind is fresh. A fine day for the harps.' },
  // ---------- Lio ----------
  lio_0: { t: 'Whoa, careful, you\'ll tangle my line! ...Hey. You\'re new. Nobody\'s new up here. Ever.', n: 'lio_1' },
  lio_1: { t: 'Wren sent you? About the crystal? Ha! I *knew* it was important. Nobody believed me.', n: 'lio_2' },
  lio_2: { t: 'Three nights back my kite went *wild*. Something bright came falling out of the clouds and caught in the line. I reeled it in, and... here. Look at it.', n: 'lio_3' },
  lio_3: { t: 'It hums when the wind blows. Like it\'s trying to sing. You should have it. Wren says you\'re here to help.', do: giveCrystal, n: 'lio_4' },
  lio_4: { t: 'The nearest silent harp is the *Dawn Harp*, on the high islet north-east of Heartspring. Ride the rising air at Heartspring\'s north edge and glide over. That\'s what I\'d do. If Wren let me.', do: g => Q(g).advance('silent', 'lio'), c: [{ t: 'Thanks, Lio. I\'ll set it in the harp.', n: 'lio_5' }, { t: 'Why won\'t Wren let you?', n: 'lio_6' }] },
  lio_5: { t: 'Tell the harp I said hello. And don\'t fall off anything. The clouds look soft. They\'re NOT.' },
  lio_6: { t: '"Too young." She says that about everything. Too young to fly the big kites, too young to be a Windkeeper. The wind doesn\'t care how old you are!' },
  lio_w: { t: g => sealedDawn(g) ? 'Rising air at Heartspring\'s north edge, then glide north-east to the *Dawn Harp*. Watch out, something nasty is hanging around it.' : 'You cleared the Dawn Harp\'s islet? Whoa. Go on, set the crystal! I want to hear it!' },
  lio_idle: { t: g => (g.prog.harps && g.prog.harps.harpdawn) ? ['I HEARD it! The Dawn Harp! The kites all jumped at once!', 'One day I\'ll fly a kite so high it touches the Heart of the Tree.', 'Race you to the end of the dock! ...Okay, the dock is short. Race you anyway!'][Math.floor(g.t / 30) % 3] : ['The wind\'s all wrong lately. My kites keep diving like they\'re scared.', 'Wren says I\'m too young to be a Windkeeper. I say the wind doesn\'t care.'][Math.floor(g.t / 30) % 2] },
  // ---------- Tamsin, the trader ----------
  tam_0: { t: 'Welcome to Tamsin\'s! Dew Tonics, fresh from the cloud-catchers, and Bo\'s cloudbread, still warm. Well. Still floating.', n: 'tam_shop' },
  tam_shop: { t: g => g.shopMsg || 'What\'ll it be, love?', c: [
    { t: 'Buy a Dew Tonic (*15 Amber*)', n: 'tam_res', do: g => buy(g, 'dew', 15) },
    { t: 'Buy Cloudbread (*8 Amber*)', n: 'tam_res', do: g => buy(g, 'cloudbread', 8) },
    { t: 'Sell what the creatures dropped', n: 'tam_res', do: sellSky, if: canSell },
    { t: 'Just looking.', n: 'tam_bye' }] },
  tam_res: { t: g => g.shopMsg, c: [
    { t: 'Buy a Dew Tonic (*15 Amber*)', n: 'tam_res', do: g => buy(g, 'dew', 15) },
    { t: 'Buy Cloudbread (*8 Amber*)', n: 'tam_res', do: g => buy(g, 'cloudbread', 8) },
    { t: 'Sell what the creatures dropped', n: 'tam_res', do: sellSky, if: canSell },
    { t: 'That\'s all, thanks.', n: 'tam_bye' }] },
  tam_bye: { t: 'Fair winds, love!', after: g => { g.shopMsg = null; } },
  // ---------- Corra, the kite maker ----------
  corra_0: { t: 'Mind the kites, they\'re drying! ...Oh, hello. You wouldn\'t happen to be good with Gale Harriers, would you?', c: [{ t: 'Why?', n: 'corra_1' }, { t: 'Not today.' }] },
  corra_1: { t: 'My kites need tails, and nothing flies like a *Gale Feather*. But the Harriers have gone wild with the Gloom. They dive at anything that moves.', n: 'corra_2' },
  corra_2: { t: 'Three feathers would do it. The Harriers circle over the Sunfield and the Orchard. Step aside when they dive and they crash right into the grass.', do: g => Q(g).start('kites') },
  corra_wait: { t: g => `Three Gale Feathers${has(g, 'galefeather') ? ` (you have ${g.prog.items.galefeather})` : ''}. Sidestep the dive, then strike while they're dizzy!` },
  corra_done: { t: 'Look at that sheen! These will fly beautifully. Here, for your trouble, and... a little kite charm. For luck.', do: g => { take(g, 'galefeather', 3); Q(g).advance('kites', 'back'); } },
  corra_idle: { t: g => ['A good kite wants to fly. You just have to let it.', 'Lio flies my kites better than I do. Don\'t tell him I said so.'][Math.floor(g.t / 30) % 2] },
  // ---------- Bo, the baker ----------
  bo_0: { t: g => { if (!g.prog.flags.boBread) { g.prog.flags.boBread = 1; g.prog.items.cloudbread = (g.prog.items.cloudbread || 0) + 1; g.hud.item('cloudbread', 1); return 'Cloudbread! Light as air. If you let go of it, it floats off. Here, catch! First one\'s free.'; }
    return ['Sky-apple and honey today. The apples come from the Orchard isle... when it hasn\'t drifted too far.', 'Tamsin sells my bread at her stall. I\'m better at baking than at counting.', 'The trick is to whisk the dough until it forgets it\'s heavy.'][Math.floor(g.t / 30) % 3]; } },
  // ---------- Mabbin, the weaver ----------
  mab_0: { t: 'Brr. The wind\'s turned cold since the harps went quiet, dear. My old bones feel every gust.', c: [{ t: 'Can I help?', n: 'mab_1' }, { t: 'Keep warm, Mabbin.' }] },
  mab_1: { t: 'Oh, would you? *Stormwool* is the warmest there is. Soft as a cloud, crackles a bit. The Stormlings shed it. Four tufts would make blankets for the whole ring.', n: 'mab_2' },
  mab_2: { t: 'Stormlings hang about the gusty isles: the *Storm Harp*\'s islet and the edge of *Stormcrown*. Keep moving when they mark the ground, dear. That ring of light means a bolt is coming.', do: g => Q(g).start('wool') },
  mab_wait: { t: g => `Four tufts of Stormwool${has(g, 'stormwool') ? ` (you have ${g.prog.items.stormwool})` : ''}, dear. Don't stand in the rings!` },
  mab_done: { t: 'Oh, it\'s *still crackling*. Lovely. Everyone in the ring will sleep warm tonight. Thank you, dear.', do: g => { take(g, 'stormwool', 4); Q(g).advance('wool', 'back'); } },
  mab_idle: { t: 'Every blanket in Aerie has a little storm woven into it. That\'s why our dreams are so loud.' },
  // ---------- the children ----------
  wick_0: { t: g => singing(g) >= 5 ? 'The harps are ALL singing! Skye cried. I didn\'t. I had wind in my eye.' : 'I\'m a Gale Harrier! SCREEEECH! ...You\'re supposed to dodge.' },
  skye_0: { t: 'Wick says the storm over Stormcrown is a giant sneezing. I think it\'s a giant *crying*.' },
  // ---------- Sister Vela ----------
  vela_0: { t: 'Peace, traveller. You have the young Tree\'s light about you... and something else. Something from far ahead. You came through the Green Door.', c: [{ t: 'How do you know?', n: 'vela_1' }, { t: 'I\'m looking for Aria Crystals.', n: 'vela_2' }] },
  vela_1: { t: 'The Door has not opened since the Tree was a seedling. When it does, the First Light flickers. It flickered three days ago, and again this morning.', n: 'vela_2' },
  vela_2: { t: g => Q(g).on('light', 'vela') ? 'You found the crystal on the dome. Orin told you, I suppose. That boy sees everything from that ledge.' : 'The crystals. Yes. Have you met my pupil, Orin? He knows where one fell.', n: 'vela_3', if: g => Q(g).on('light', 'vela'), else: 'vela_orin' },
  vela_orin: { t: 'Orin will be near the altar, or on the ledge by the steps, looking at the clouds. Talk to him. Gently: he does not meet many strangers.' },
  vela_3: { t: 'Five crystals, five harps. The Gloom carried the rest into the dark places. One sank into the *Crystal Hollows*, down where the glass grows. The old Brute of the *Old Rookery* carries one tangled in its fur.', n: 'vela_4' },
  vela_4: { t: 'And the last was swallowed by the storm over *Stormcrown*. No wings can cross that storm while it rages. But every harp that sings takes a little of its strength away.', do: g => Q(g).advance('light', 'vela'), c: [{ t: 'Then I\'ll wake the harps, one by one.', n: 'vela_5' }, { t: 'Orin seems... sad.', n: 'vela_6' }] },
  vela_5: { t: 'Go with the light, traveller.' },
  vela_6: { t: 'He loves the Tree so much it frightens me sometimes. He cannot bear for anything to end. Love that cannot let go can turn into something else, in time. ...Forgive me. An old woman\'s worry.' },
  vela_glass: { t: 'One more thing, if you have a moment. When the Gloom came, the temple\'s windows of light cracked. *Shardscales*, the crystal scales the Shardlings shed, would mend them. Four would do.', do: g => Q(g).start('glass') },
  vela_gwait: { t: g => `Four Shardscales${has(g, 'shardscale') ? ` (you have ${g.prog.items.shardscale})` : ''}. The Shardlings roll at you while they're curled up: step aside and they daze themselves.` },
  vela_gdone: { t: 'Look how the light comes through them now. Thank you, traveller. Take this: a tonic of temple dew, brewed under the First Light.', do: g => { take(g, 'shardscale', 4); Q(g).advance('glass', 'back'); } },
  vela_idle: { t: g => singing(g) >= 5 ? 'The Song of the Isles. I wept, traveller. I am not ashamed of it.' : ['The First Light was the first thing the young Tree ever made. A memory of the very first morning.', 'Every harp you wake, I feel it here, in the light. Like a held breath let go.'][Math.floor(g.t / 30) % 2],
    c: [{ t: 'Can I help with anything?', n: 'vela_glass', if: g => Q(g).state('glass') === -1 }, { t: 'I brought Shardscales.', n: 'vela_gdone', if: g => Q(g).state('glass') !== -1 && Q(g).state('glass') !== 'done' && has(g, 'shardscale', 4) }, { t: 'Peace, Sister.' }] },
  // ---------- Orin ----------
  orin_0: { t: 'Oh! You\'re not from Aerie. Nobody comes up here. Only Sister Vela and me... and the wind.', n: 'orin_1' },
  orin_1: { t: 'I\'m Orin. I help look after the First Light. Sister Vela says one day I\'ll be the *Keeper of the Tree*. The very first one.', c: [{ t: 'I came through a door at the foot of the Time Tree.', n: 'orin_2' }, { t: 'I\'m from... a long way off.', n: 'orin_2b' }] },
  orin_2b: { t: 'A long way off? There isn\'t a long way off. There\'s the isles and there\'s the clouds. ...Unless you mean *when*.', n: 'orin_2' },
  orin_2: { t: 'A door in the Tree. Then you came from *when*, not *where*. Sister Vela says the Tree remembers every day that will ever be.', n: 'orin_3' },
  orin_3: { t: 'Tell me... in your time, is the Tree still standing? Is it still green?', c: [{ t: 'It\'s sick. Someone stole its Heart.', n: 'orin_4a' }, { t: 'It\'s the biggest tree in the world.', n: 'orin_4b' }] },
  orin_4a: { t: 'Stole the *Heart*? But that\'s... who would do something so cruel? The Heart is what keeps every day in its place!', n: 'orin_5' },
  orin_4b: { t: 'Good. Good. I\'d hate for it to... end.', n: 'orin_5' },
  orin_5: { t: 'Things end up here, you know. Islands drift off into the clouds and never come back. My mother\'s island drifted away when I was small. I watched it go until I couldn\'t see it.', n: 'orin_6' },
  orin_6: { t: 'That\'s why I write everything down. *Everything.* What the wind smells like, how many leaves the Tree grew. So nothing is ever really gone.', n: 'orin_7' },
  orin_7: { t: 'You\'re looking for a crystal, aren\'t you? There\'s one on the *golden dome*. I saw it fall there when the harps went quiet. I\'m not allowed up there. But you could glide down onto it! There\'s *rising air* right at the south edge of this island. It goes up and up.', do: g => { g.prog.flags.metOrin = 1; Q(g).advance('light', 'orin'); } },
  orin_w: { t: 'The crystal\'s up on the very top of the dome, by the spire. Ride the *rising air* at the south edge of the island, high above the temple, then glide down onto it. Gently!' },
  orin_e: { t: 'The harps are singing! All of them! Sister Vela cried. I didn\'t. ...Maybe a bit.', n: 'orin_e2' },
  orin_e2: { t: 'Sprig... when you go back to your time, will you remember me?', c: [{ t: 'I promise.', n: 'orin_e3' }, { t: 'How could I forget the first Keeper?', n: 'orin_e3' }] },
  orin_e3: { t: 'Then I\'ll write it down. "Sprig came from when, and woke the harps." There. Now it can never be lost.', do: g => { g.prog.flags.orinPromise = 1; } },
  orin_idle: { t: g => ['Sister Vela says the Heart beats once for every day. I tried counting once. I fell asleep at four hundred.', 'If I were Keeper, I\'d never let anything drift away. Not one island. Not one day.', 'Do you think the future is happy, Sprig? Is it... is it better than now?', 'I\'ve filled three books already. Sister Vela says I should leave some things unwritten. I don\'t see why.'][Math.floor(g.t / 25) % 4] },
  // ---------- neighbours ----------
  skyfolk_0: { t: g => skyFolkLine(g) }
});

function skyFolkLine(g) {
  const n = singing(g);
  const L = n >= 5 ? ['Listen! All five harps! I haven\'t heard that since I was a sprout.', 'The bridges stopped creaking. You did that, didn\'t you?', 'Even the clouds look happier. Is that silly?']
    : n > 0 ? ['Did you hear the harp this morning? I nearly dropped my washing.', 'The Orchard isle stopped drifting. Bo says the apples are back.', 'One harp sings, and already the wind smells sweeter.']
      : ['The bridges creak more every day. I don\'t like crossing the long one any more.', 'A violet cloud! Over the Hollows! I never saw a violet cloud before.', 'Bo\'s cloudbread floated off my plate this morning. Well. It does that.', 'The Orchard isle drifts a little further every day. Two feet, Bo says.', 'Elder Wren hasn\'t slept since the harps went quiet.'];
  return L[Math.floor(g.t / 7 + g.player.pos.x) % L.length | 0] || L[0];
}

// where a conversation starts
Object.assign(TALK, {
  wren: g => { const q = Q(g); if (q.state('silent') === -1 && q.state('dawn') === 'done') q.start('silent');
    if (q.on('silent', 'wren')) return 'wren_0'; if (q.on('silent', 'lio')) return 'wren_w'; if (q.on('silent', 'clear') || q.on('silent', 'harp')) return 'wren_h';
    if (q.on('eye', 'wren')) return 'wren_e0'; if (singing(g) > 0 && singing(g) < 5) return 'wren_s'; return 'wren_idle'; },
  lio: g => { const q = Q(g); if (!g.prog.flags.lioCrystal && (q.on('silent', 'lio') || q.on('silent', 'wren'))) { if (q.on('silent', 'wren')) q.advance('silent', 'wren'); return 'lio_0'; }
    if (q.on('silent', 'clear') || q.on('silent', 'harp')) return 'lio_w'; return 'lio_idle'; },
  tamsin: () => 'tam_0',
  corra: g => { const q = Q(g); if (q.state('kites') === -1) return 'corra_0'; if (q.state('kites') !== 'done' && has(g, 'galefeather', 3)) { if (q.on('kites', 'find')) q.advance('kites', 'find'); return 'corra_done'; } if (q.state('kites') !== 'done') return 'corra_wait'; return 'corra_idle'; },
  bo: () => 'bo_0',
  mabbin: g => { const q = Q(g); if (q.state('wool') === -1) return 'mab_0'; if (q.state('wool') !== 'done' && has(g, 'stormwool', 4)) { if (q.on('wool', 'find')) q.advance('wool', 'find'); return 'mab_done'; } if (q.state('wool') !== 'done') return 'mab_wait'; return 'mab_idle'; },
  wick: () => 'wick_0', skye: () => 'skye_0',
  vela: g => { const q = Q(g), F = g.prog.flags;
    if (q.on('light', 'vela')) { const first = !F.metVela; F.metVela = 1; return first ? 'vela_0' : 'vela_2'; }
    if (!F.metVela) { F.metVela = 1; return 'vela_0'; }
    if (q.on('light', 'orin')) return 'vela_orin';
    if (q.state('glass') !== -1 && q.state('glass') !== 'done') { if (has(g, 'shardscale', 4)) { if (q.on('glass', 'find')) q.advance('glass', 'find'); return 'vela_gdone'; } return 'vela_gwait'; }
    return 'vela_idle'; },
  orin: g => { const q = Q(g); if (!g.prog.flags.metOrin) { if (q.state('light') === -1 && q.state('silent') === 'done') q.start('light'); if (q.on('light', 'temple')) q.advance('light', 'temple'); return 'orin_0'; }
    if (q.on('light', 'dome')) return 'orin_w'; if (singing(g) >= 5 && !g.prog.flags.orinPromise) return 'orin_e'; return acornTalk(g) || 'orin_idle'; }
});
for (const id of ['pell', 'nim', 'dot', 'arlo', 'hollis']) TALK[id] = () => 'skyfolk_0';

// little things they say when Sprig walks past
Object.assign(MORE_BARKS, {
  wren: g => Q(g).on('silent', 'wren') ? ['Little one. Come, listen with me.', 'You, from the Sky Road. A word?'] : ['The wind is quiet today. Too quiet.', 'Listen...'],
  lio: g => Q(g).on('silent', 'lio') ? ['Hey! You! Over here, on the dock!'] : ['Wheee! Look at her go!', 'Higher, higher!', 'Don\'t tangle my line!'],
  tamsin: () => ['Dew Tonics! Cloudbread!', 'Fresh from the cloud-catchers!', 'Best prices above the clouds!'],
  corra: () => ['Kites! Kites for every wind!', 'Mind the tails, they\'re drying!'],
  bo: () => ['Cloudbread, light as air!', 'Catch it before it floats off!'],
  mabbin: () => ['Brr. Cold wind.', 'Wool for the winter...'],
  wick: () => ['SCREEEECH!', 'Can\'t catch me, I\'m the wind!'], skye: () => ['Wick, wait for me!', 'I\'m the storm! Rumble rumble!'],
  vela: () => ['Peace, traveller.', 'Mind the steps, they are older than they look.'],
  orin: g => g.prog.flags.metOrin ? ['Oh! Hello again, Sprig.', 'Four hundred and one, four hundred and two...'] : ['...Who\'s that?'],
  _sky: () => ['Fair winds!', 'Morning, traveller.', 'Lovely day above the clouds.']
});

// ---------- the Sky Isles' quests ----------
Object.assign(QUESTS, {
  silent: { kind: 'main', era: 'sky', title: 'The Silent Harps', desc: 'Elder Wren, the Windkeeper of Aerie, says five Windharps once sang the isles together. Now they are silent, and the isles are drifting apart.',
    steps: [
      { id: 'wren', text: 'Talk to *Elder Wren* by the wind-bell in Aerie', where: npc('wren') },
      { id: 'lio', text: 'Find *Lio* on the kite dock', where: npc('lio') },
      { id: 'clear', text: 'Ride the rising air at Heartspring\'s north edge and drive the Gloom creatures away from the *Dawn Harp*', where: g => sealedDawn(g) ? (campAt('sky-dawn')(g) || harpAt('harpdawn')(g)) : harpAt('harpdawn')(g), check: g => !sealedDawn(g) },
      { id: 'harp', text: 'Set the Aria Crystal in the *Dawn Harp* (E)', where: harpAt('harpdawn'), check: g => !!(g.prog.harps && g.prog.harps.harpdawn) }
    ], reward: { amber: 60, items: { dew: 2 } }, next: 'light' },
  light: { kind: 'main', era: 'sky', title: 'The First Light', desc: 'The Dawn Harp has cleared the Gloom from the rising air on Windstep. Above it, on the highest island, stands the Temple of First Light.',
    steps: [
      { id: 'temple', text: 'Ride the rising air on *Windstep* up to the *Temple of First Light*', where: g => g.era.temple ? [g.era.temple.x, g.era.temple.z + 12] : null, check: g => g.era.temple && near(g, g.era.temple.x, g.era.temple.z, 48) && g.player.pos.y > g.era.temple.floor - 8 },
      { id: 'orin', text: 'Talk to the young apprentice at the temple', where: npc('orin') },
      { id: 'dome', text: 'Ride the rising air at the temple\'s south edge, glide down onto the *golden dome* and take the *Aria Crystal*', where: g => crystalAt('aria-temple')(g) || (g.era.temple ? [g.era.temple.x, g.era.temple.z, g.era.temple.floor + 23] : null), check: g => !!(g.prog.opened && g.prog.opened['aria-temple']) },
      { id: 'vela', text: 'Ask *Sister Vela* where the other crystals went', where: npc('vela') }
    ], reward: { amber: 60, items: { dew: 1 } }, next: 'songs' },
  songs: { kind: 'main', era: 'sky', title: 'Songs in the Dark', desc: 'Three Aria Crystals are lost in the dark places of the isles. Every harp that sings weakens the storm over Stormcrown.',
    steps: [
      { id: 'find', text: g => { const o = g.prog.opened || {}; return `Find the crystals in the *Crystal Hollows* and the *Old Rookery* (${(o['aria-hollows'] ? 1 : 0) + (o['aria-rookery'] ? 1 : 0)}/2)`; },
        where: g => { const o = g.prog.opened || {}; if (!o['aria-hollows']) return crystalAt('aria-hollows')(g); return crystalAt('aria-rookery')(g) || campAt('sky-rook-b')(g); },
        check: g => { const o = g.prog.opened || {}; return !!(o['aria-hollows'] && o['aria-rookery']); } },
      { id: 'harps', text: g => `Make four Windharps sing (${Math.min(4, singing(g))}/4)`, where: silentHarp, check: g => singing(g) >= 4 }
    ], reward: { amber: 100, items: { dew: 2 } }, next: 'eye' },
  eye: { kind: 'main', era: 'sky', title: 'The Eye of the Storm', desc: 'With four harps singing, the storm over Stormcrown has weakened. The last Aria Crystal waits in its eye.',
    steps: [
      { id: 'storm', text: 'Glide from Aerie\'s north edge to *Galewatch* and the *Storm Harp*, into the eye of the storm over *Stormcrown*, and take the last *Aria Crystal*', where: g => crystalAt('aria-storm')(g) || [940, -470], check: g => !!(g.prog.opened && g.prog.opened['aria-storm']) },
      { id: 'song', text: g => { const L = HARP_IDS.filter(id => !(g.prog.harps && g.prog.harps[id])); return 'Make all five Windharps sing' + (L.length === 1 ? `: only *${HARP_INFO[L[0]].name.replace(/^The /, 'the ')}* is still silent` : ''); }, where: silentHarp, check: g => singing(g) >= 5 },
      { id: 'wren', text: 'Tell *Elder Wren* the isles are singing again', where: npc('wren') }
    ], reward: { amber: 150, items: { dew: 3 } }, next: 'future' },
  // ---------- jobs ----------
  kites: { kind: 'side', era: 'sky', title: 'Tails for Kites', giver: 'corra', desc: 'Corra the kite maker needs Gale Feathers for her kites\' tails.',
    steps: [
      { id: 'find', text: g => `Collect Gale Feathers from Gale Harriers (${Math.min(3, g.prog.items.galefeather || 0)}/3)`, where: campWith('harrier'), check: g => (g.prog.items.galefeather || 0) >= 3 },
      { id: 'back', text: 'Bring the feathers to *Corra* at the market', where: npc('corra') }
    ], reward: { amber: 30, items: { cloudbread: 2 } } },
  wool: { kind: 'side', era: 'sky', title: 'Warm Wool', giver: 'mabbin', desc: 'Since the harps went quiet the wind over Aerie has turned cold. Mabbin the weaver needs Stormwool for blankets.',
    steps: [
      { id: 'find', text: g => `Collect Stormwool from Stormlings (${Math.min(4, g.prog.items.stormwool || 0)}/4)`, where: campWith('stormling'), check: g => (g.prog.items.stormwool || 0) >= 4 },
      { id: 'back', text: 'Bring the wool to *Mabbin*', where: npc('mabbin') }
    ], reward: { amber: 35, items: { dew: 1 } } },
  glass: { kind: 'side', era: 'sky', title: 'Windows of Light', giver: 'vela', desc: 'The temple\'s windows of light cracked when the Gloom came. Sister Vela can mend them with Shardscales.',
    steps: [
      { id: 'find', text: g => `Collect Shardscales from Shardlings (${Math.min(4, g.prog.items.shardscale || 0)}/4)`, where: campWith('shardling'), check: g => (g.prog.items.shardscale || 0) >= 4 },
      { id: 'back', text: 'Bring the Shardscales to *Sister Vela*', where: npc('vela') }
    ], reward: { amber: 40, items: { dew: 2 } } }
});
// Year Zero (the first sky quest) leads on to the harps
QUESTS.dawn.next = 'silent';
