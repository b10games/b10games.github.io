// The words round the weapons: what the three smiths say when Sprig puts one on their bench, Bramble's second-best
// hammer, Tansy's stew that is perfect for exactly ninety seconds, the clock in the floor of the Keepers' hall, and
// the three black pools where the night was hidden. And the little things neighbours in every age have heard about
// weapons nobody has held for a long time (they stop talking about one when Sprig has found it).
// What happens is in game/rests.js, game/rest_gifts.js and game/deliveries.js.
import { NAMES, LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import { ITEMS } from './items.js';
import { ARMS, owns, giveArm } from './arms.js';

const Q = g => g.quests, F = g => g.prog.flags, hour = g => g.sky.time % 24;
const npc = (id) => Object.assign((g) => { const v = g.town && g.town.find(id); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; }, { who: id });      // (who: they wait there for Sprig, npc.js)
export const AGES = ['forest', 'sky', 'city'];
export const shards = g => AGES.filter(e => F(g)['shard_' + e]).length;

ITEMS.nightshard = { name: 'Shard of Night', cat: 'quest', icon: 'nightshard', color: '#9a6cff', desc: 'A splinter of the night, with stars in it. If you hold it to your ear you hear nothing at all: not even your own breath.' };

Object.assign(NAMES, {
  dial: { name: 'The Clock in the Floor', title: 'The Keepers\' hall', color: '#8dffc8' },
  pool: { name: 'Black Water', title: 'It is very quiet here', color: '#b48aff' }
});

// ---------- the smiths ----------
// (the page opens a moment after the talk has ended, so the game is back in play first)
const bench = (who) => (g) => setTimeout(() => { if (g.state !== 'play' || g.director) return; const J = g.journal; J.arms.smith = who; J.arms.sel = g.prog.weapon; J.open('arms'); }, 0);
const lift = (id) => (g) => setTimeout(() => { if (g.rests) g.rests.gift(id); }, 0);
// Sprig may carry the bowls: not while the hands are full of something else
const carry = (g) => { if (g.deliveries) g.deliveries.start('stew'); };
const give = (id) => (g, who) => { if (g.deliveries) g.deliveries.give(id, who); };
const day = g => hour(g) > 7.2 && hour(g) < 15.4;

Object.assign(LINES, {
  smith_bramble: { t: 'Hmph. Put it on the anvil.', after: bench('bramble') },
  bramble_ham: { t: 'That? That\'s *Old Faithful*. My second-best hammer. Shod every pony in the valley. And a goat, once. By mistake.', n: 'bramble_ham1' },
  bramble_ham1: { t: 'A hundred and sixty *Amber*. And you carry it yourself.', c: [
    { t: 'I\'ll take it. (*160 Amber*)', n: 'bramble_ham2', if: g => g.prog.amber >= ARMS.oldfaithful.rest.price },
    { t: 'I\'ll take it.', n: 'bramble_poor', if: g => g.prog.amber < ARMS.oldfaithful.rest.price },
    { t: 'What happened to the goat?', n: 'bramble_goat' }, { t: 'Not today.' }] },
  bramble_goat: { t: 'It walked funny for a day. Then it won the race to Aldermoor.', n: 'bramble_ham1' },
  bramble_poor: { t: g => `Hmph. That's *${g.prog.amber}*. I can count, Sprig. Come back when your pockets clink.` },
  bramble_ham2: { t: 'Hmph. Swing it from the hips, and let the weight do the work. ...And if you see the goat, say sorry from me.', do: g => { if (!owns(g.prog, 'oldfaithful')) { g.prog.amber -= ARMS.oldfaithful.rest.price; g.bus.emit('buy'); } }, after: lift('oldfaithful') },
  smith_corra: { t: 'A weapon? Oh, I only do kites. ...Well. Kites, sails, and one anchor. Let me see it. A blade is only a kite that got angry.', after: bench('corra') },
  smith_rook: { t: 'Put it on the bench. No receipt, no refund, no smoke. Well. *Some* smoke.', after: bench('rook') },

  // ---------- Tansy's stew ----------
  stew_0: { t: 'Sprig! Quick, put your nose here. Smell that? Carrots, barley, a little thyme. I\'ve been stirring since before the birds were up.', n: 'stew_1' },
  stew_1: { t: 'It\'s *perfect*. And it will be perfect for exactly *ninety seconds*. After that it\'s only soup.', c: [{ t: 'Who is it for?', n: 'stew_2' }, { t: 'But soup is nice too.', n: 'stew_1b' }] },
  stew_1b: { t: '*Soup is nice too.* Out of my sight. ...No, wait, come back. I need your legs.', n: 'stew_2' },
  stew_2: { t: '*Old Fennick* on his jetty, *Thistle* in the field, and *Juni* up at the north gate. At it since sunrise, and not one of them has had a bite. My knees won\'t do it. Yours will.', do: g => Q(g).start('stew'), n: 'stew_3' },
  stew_3: { t: 'Three bowls, on your head, on your own two feet. *No stags.* Ready?', c: [{ t: 'Ready!', do: carry }, { t: 'Let me tie my boots first.', n: 'stew_later' }] },
  stew_later: { t: 'Don\'t dawdle. A good stew waits for nobody.' },
  stew_again: { t: g => F(g).stewCold ? 'Cold? Cold stew is only soup with regrets. Never mind, dear, the pot is still on the fire. Another three bowls?' : 'There you are! Three bowls, ninety seconds, no stags. Ready?', c: [{ t: 'Ready!', do: carry }, { t: 'In a moment.' }] },
  stew_morning: { t: g => Q(g).state('stew') === -1 ? 'I\'ve a stew in mind. A *good* one. Come and find me in the *morning*, would you? I need somebody with quick feet.' : 'Not now, dear, they\'ve all gone home. Come in the *morning*, when people are hungry and the pot is hot.' },
  stew_hurry: { t: 'What are you still doing *here*? Run!' },
  stew_fennick: { t: 'Shh, the fish... Is that *stew*? ...The fish can wait.', do: give('fennick') },
  stew_thistle: { t: g => 'Stew! Tansy\'s an *angel*.' + (owns(g.prog, 'harvestmoon') ? ' ...Hot! Hot hot hot. Worth it.' : ' ...Say, if you\'re ever out at *Thistledown*, have a look at the scarecrow. It has got hold of something. And it *shines* at night.'), do: give('thistle') },
  stew_juni: { t: 'You ran here? With *soup* on your head? ...You\'re my favourite.', do: give('juni') },
  stew_back: { t: g => `All three bowls, and every one of them still steaming!${F(g).stewBest > 1 ? ` With *${F(g).stewBest} seconds* to spare!` : ''} Sprig, you're a marvel.`, n: 'stew_back2' },
  stew_back2: { t: 'Here, I\'ve a pan to spare. My old *skillet*. Two hundred years old and not a scratch on it. Whatever you throw at it comes straight back.', do: g => Q(g).advance('stew', 'back'), after: lift('skillet') },
  stew_idle: { t: g => ['How\'s my old pan? Don\'t you *dare* wash it with soap.', 'My grandmother knocked out a troll with that pan. Or a cow. She told it both ways.', 'I\'ve got something on the fire. When haven\'t I got something on the fire?'][Math.floor(g.t / 30) % 3], c: [{ t: 'Any stew to carry?', n: 'stew_more', if: day }, { t: 'Bye, Tansy.' }] },
  stew_more: { t: g => 'Always! Same three, same ninety seconds.' + (F(g).stewBest > 0 ? ` Your best is *${F(g).stewBest} seconds* to spare. Mine was twelve, when I was your age.` : ''), c: [{ t: 'Ready!', do: carry }, { t: 'Not now.' }] },

  // ---------- the clock in the floor ----------
  dial_0: { t: 'A clock face, let into the floor: twelve gold marks, and one long hand, as long as you are. There is no other hand. There is no clockwork you can see.', n: 'dial_1' },
  dial_1: { t: g => F(g).vaultOpen && !F(g).vaultEye ? 'It isn\'t moving. It doesn\'t look *broken*. It looks as if it is waiting for somebody to see everything there is to see in here.' : 'It isn\'t moving. It looks as if it is waiting.' },

  // ---------- the black pools ----------
  pool_0: { t: g => 'Still black water, in a ring of stones. You lean over it. There are *stars* in there. ' + (hour(g) > 6 && hour(g) < 18 ? 'It is the middle of the day.' : 'Not the ones over your head.'), do: g => { F(g)['pool_' + g.era.id] = 1; }, n: 'pool_1' },
  pool_1: { t: g => shards(g) ? 'The shard in your bag goes cold. Another one is down there. It will not come up while there is light to see by.' : 'Something down there is looking back up at you. It will not come any closer while there is light to see by.', c: [{ t: 'Wait here until dark.', do: g => g.rests.dusk() }, { t: 'Leave it alone.' }] },
  pool_2: { t: 'Black water. The stars in it have gone out.' }
});
{ // the smiths' and the neighbours' own lines get something new to choose
  const bed = LINES.hazel_rest; bed.t = 'A room\'s always free for you, dear. When shall I wake you?'; bed.c[0].t = 'In the morning.'; bed.c.splice(1, 0, { t: 'When it gets dark.', n: 'hazel_dusk', do: g => g.rests.dusk(true) }); LINES.hazel_dusk = { t: 'Psst. It\'s dark out, dear. I kept the kettle warm for you.' };
  const smithy = LINES.bramble_idle.c; smithy.splice(smithy.length - 1, 0, { t: 'Can you make my weapon better?', n: 'smith_bramble', if: g => !!F(g).bramble }, { t: 'Is that hammer for sale?', n: 'bramble_ham', if: g => !!F(g).bramble && !owns(g.prog, 'oldfaithful') });
}
// (called when the game is ready: by then everybody's own lines are in the list)
export function hookArmsTalk() {
  if (TALK._arms) return; TALK._arms = () => null;
  const ask = (id, t, n, bye) => { const L = LINES[id]; if (!L) return; const c = L.c || (L.c = [{ t: bye }]); c.splice(c.length - 1, 0, { t, n }); };
  ask('corra_0', 'Can you work on my weapon?', 'smith_corra'); ask('corra_wait', 'Can you work on my weapon?', 'smith_corra', 'I\'ll find them.'); ask('corra_idle', 'Can you work on my weapon?', 'smith_corra', 'Fair winds, Corra.');
  ask('rook_wait', 'Can you tune up my weapon?', 'smith_rook', 'I\'m on it.'); ask('rook_idle', 'Can you tune up my weapon?', 'smith_rook', 'See you, Rook.'); ask('rook_board', 'Can you tune up my weapon?', 'smith_rook', 'See you, Rook.');
  const tansy = TALK.tansy;
  TALK.tansy = g => {
    const q = Q(g), st = q.state('stew'); if (g.deliveries && g.deliveries.on) return 'stew_hurry';
    if (st === -1) return q.state('sprout') === 'done' ? (day(g) ? 'stew_0' : 'stew_morning') : tansy(g);
    if (st === 'done') return 'stew_idle'; if (q.on('stew', 'back')) return 'stew_back';
    return day(g) ? 'stew_again' : 'stew_morning';
  };
  for (const id of ['fennick', 'thistle', 'juni']) { const own = TALK[id]; TALK[id] = g => g.deliveries && g.deliveries.wants(id) ? 'stew_' + id : own(g); }
  Object.assign(TALK, { dial: () => 'dial_0', pool: g => F(g)['shard_' + g.era.id] || owns(g.prog, 'hush') ? 'pool_2' : 'pool_0' });
  // the neighbours: now and then something they have heard about a weapon Sprig has not found
  LINES.rumour = { t: g => { const L = rumours(g); return L[Math.floor(g.t / 11) % L.length] || '...'; } };
  for (const id of ['basil', 'clover', 'moss', 'peony', 'pell', 'nim', 'dot', 'arlo', 'hollis', 'cf1', 'cf2', 'cf3', 'cf4']) { const own = TALK[id]; if (own) TALK[id] = g => { const n = (F(g).chat = (F(g).chat || 0) + 1); return n % 2 === 0 && rumours(g).length ? 'rumour' : own(g); }; }
}
const RUMOURS = {
  forest: {
    cinderbriar: 'There\'s a stump out in the *Amber Fields* that has been smouldering since my grandfather\'s day. Nobody has ever dared to pour water on it.',
    mossmother: 'Deep in *Whisperwood* there\'s a ring of mushrooms nobody picks. They say the stick in the middle is still *growing*.',
    harvestmoon: 'The scarecrow behind *Thistledown* has got hold of something. It shines when the moon is out. The crows don\'t mind it. They *bow*.',
    tidebreaker: 'An anchor washed up on the south-west shore of *Lake Glimmer*. An anchor! It\'s a *lake!* Where would a ship come from?',
    oldfaithful: 'Bramble has a second-best hammer leaning on the smithy wall. It\'s the grumpiest thing in there. After Bramble.',
    secondhand: 'My grandmother said there\'s a clock in the old tower in *Aldermoor*. When she was small you could hear it tick through the wall.',
    hush: 'My cousin swears there\'s a pool out in *Gloomfen* with stars in it. In the middle of the *day*. He won\'t go back.'
  },
  sky: {
    galecaller: 'Sit on *Windstep* for a while and you\'ll hear somebody whistling. There\'s nobody there. Only a staff, stuck in a stone.',
    skysplitter: 'Lightning never strikes the same place twice, they say. They haven\'t been to *Stormcrown*.',
    firstray: 'The very first sunbeam landed on the *Roost*. Sister Vela says it never left. She says it\'s stuck in the floor.',
    oldtoll: 'They never took the bell down from the *Old Rookery*. The birds left, the people left. It\'s still up there, sulking.',
    hush: 'There\'s a corner of the *Crystal Hollows* where the crystals don\'t shine. The glowmoths fly round it. All the way round.'
  },
  city: {
    neonfangs: 'You know the dead sign in the back lanes by *Lumen Row*? Half of it still tries. OPEN, it says. Nothing there has been open for years.',
    frostline: 'There\'s a cold store in the *Lowlines* nobody has the key to. Been humming for a hundred years. I\'d like to know who pays the bill.',
    bassline: 'There\'s a stage down by the *bay* that still plays to itself at night. Best show in town. Nobody ever claps.',
    hush: 'The streetlights go out in one yard down in the *Lowlines*. New bulbs, new wires, doesn\'t matter. There\'s a puddle there that never dries.'
  }
};
// (Hush has a shard in every age: that one is found when its shard is)
function rumours(g) { const L = RUMOURS[g.era ? g.era.id : 'forest'] || {}; return Object.keys(L).filter(id => !owns(g.prog, id) && !(id === 'hush' && F(g)['shard_' + g.era.id])).map(id => L[id]); }

// ---------- the jobs ----------
const WHERE = { forest: 'deep in *Gloomfen*', sky: 'in the *Crystal Hollows*', city: 'down in the *Lowlines*' };
const poolAt = g => { const K = g.rests && g.rests.list().find(K => K.w === 'hush'); return K && !K.taken && (F(g)['rest_hush_' + g.era.id] || F(g)['pool_' + g.era.id]) ? [K.s.x, K.s.z, K.s.y + 3] : null; };
Object.assign(QUESTS, {
  stew: { kind: 'side', era: 'forest', title: 'While It\'s Hot', giver: 'tansy', desc: 'Tansy\'s stew is perfect for exactly ninety seconds. Old Fennick, Thistle and Juni have worked since sunrise and had nothing to eat.',
    steps: [
      { id: 'run', who: 'tansy', text: g => g.deliveries && g.deliveries.on ? `Bring them the stew while it is hot (${g.deliveries.given}/3)` : 'Ask *Tansy* for three bowls of stew' + (day(g) ? '' : ', in the *morning*'), where: g => g.deliveries && g.deliveries.on ? g.deliveries.target() : npc('tansy')(g), check: g => !!F(g).stewDone },
      { id: 'back', text: 'Tell *Tansy* that everybody has eaten', where: npc('tansy') }
    ], reward: { amber: 40, items: { honeybread: 2 } } },
  hush: { kind: 'thread', era: 'forest', title: 'A Piece of the Night', desc: 'Somebody broke a piece out of the night, and hid the splinters where it is darkest: one in every age, at the bottom of a pool of black water. They only come up when the sun is gone.',
    steps: [
      { id: 'shards', era: 'any', text: g => `Find the black pools after dark (${shards(g)}/3)` + (AGES.some(e => !F(g)['shard_' + e]) ? ': ' + AGES.filter(e => !F(g)['shard_' + e]).map(e => WHERE[e]).join(', ') : ''), where: poolAt, check: g => shards(g) >= 2 },
      { id: 'hold', era: 'any', text: g => { const e = AGES.find(e => !F(g)['shard_' + e]); return `The last shard is ${e ? WHERE[e] : 'waiting'}. Hold on to it, whatever it does`; }, where: poolAt, check: g => owns(g.prog, 'hush') }
    ], reward: { amber: 250 } }
});
export { giveArm };
