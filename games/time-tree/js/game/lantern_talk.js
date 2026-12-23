// What everybody says on Lantern Night: the guests from the other ages, and Mossbrook's own people (they talk about the
// evening first, and afterwards about whatever they always talk about).
import { NAMES, LINES, TALK, MORE_BARKS } from './story.js';
import { greet } from './free_evening.js';

const on = (g) => !!(g.party && g.party.on && g.era && g.era.id === 'forest'), F = (g) => g.prog.flags, said = (g) => g.party.said;
const spill = (g, n) => { if (g.player.hp < g.player.maxHp) g.combat.heal(n); };

// ---------- the guests ----------
Object.assign(LINES, {
  // Year 0
  ln_vela: { t: 'Sixty years I have kept the First Light in one small room, traveller. I thought that was how you kept a light. *(Sister Vela looks up.)* Nobody ever told me you could let it out for the evening.', c: [{ t: 'How is Orin?', n: 'ln_vela2' }, { t: 'That musician knows your song.', n: 'ln_vela3' }, { t: 'Good evening, Sister.' }] },
  ln_vela2: { t: 'He let go of something tonight. On *purpose*. And he has forgotten to write it down! ...I think I will do that for him.' },
  ln_vela3: { t: 'Orin hums it over the sweeping, every morning, and it always stops one note too soon. I used to think he had forgotten how it ends. Now I think it simply hadn\'t ended *yet*.' },
  ln_orin: { t: g => said(g).orin > 1 ? 'It\'s still up there. That one. No, *that* one. It hasn\'t got any smaller, you know. It\'s only got further up.' : 'Sprig! I saw something this morning. A light. It fell past my ledge, all the way down, and it was *golden*, and nobody believes me. I\'m going to wonder about it all my life.', do: g => { said(g).orin = (said(g).orin || 0) + 1; }, c: [{ t: 'What do you think it was?', n: 'ln_orin2' }, { t: 'I believe you.', n: 'ln_orin3' }, { t: 'What did you write on your lantern?', n: 'ln_orin4' }] },
  ln_orin2: { t: 'I think it was on its way somewhere. It didn\'t look *lost*. It looked like somebody going home.' },
  ln_orin3: { t: 'Do you? ...You\'ve got that face again. As if you know the last page of something, and won\'t say.', c: [{ t: 'It\'s a good last page.', n: 'ln_orin5' }] },
  ln_orin4: { t: 'You\'re only supposed to write one word. I wanted "goodbye", but then I thought: whoever finds it won\'t have met me yet! That would be very rude.', n: 'ln_orin6' },
  ln_orin5: { t: '...Then I\'ll try not to skip ahead.' },
  ln_orin6: { t: 'So I wrote *hello*.' },
  ln_wren: { t: 'They told me there would be *wind* here. *(Wren holds up one finger.)* There is a breeze. It is doing its best.', c: [{ t: 'How do you like the future?', n: 'ln_wren2' }, { t: 'What were you and Rowan talking about?', n: 'ln_wren3' }] },
  ln_wren2: { t: 'It is lower down than I expected. But the soup is excellent, and nobody has fallen off anything.' },
  ln_wren3: { t: 'About you. We agreed on everything. I have not enjoyed an evening so much in thirty years.' },
  ln_lio: { t: 'Juni knows all the best hills and I know all the best *kites*. We\'ve been friends for an hour. We\'re going to be *unbearable*.', c: [{ t: 'A kite, at night?', n: 'ln_lio2' }] },
  ln_lio2: { t: 'With a lantern on its tail! Then you can see where the wind lives.' },
  ln_skye: { t: 'We\'re playing tag and NOBODY is from the same year! Pixel cheats. Those shoes *glow*.', c: [{ t: 'Who\'s winning?', n: 'ln_skye2' }] },
  ln_skye2: { t: 'Me! I\'m the oldest. I\'m twelve THOUSAND years older than Pixel!' },
  // Year 12,000
  ln_vesper: { t: 'I brought four instruments to measure this evening with. They are back in my bag. *(Dr. Kade is holding a paper lantern in both hands, very carefully.)*', c: [{ t: 'What did Hazel tell you?', n: 'ln_vesper2' }, { t: 'And the Heartlines?', n: 'ln_vesper3' }] },
  ln_vesper2: { t: 'That one doesn\'t *measure* a candle, one *lights* it. I have two doctorates, Sprig. It had honestly never come up.' },
  ln_vesper3: { t: 'Beating. All of them, all through the city, *together*. I switched off every alarm in the lab and just sat there and listened. Lin and Otto thought I was ill.' },
  ln_juno: { t: 'Eleven thousand years back, sweetpea, and what do they put in a bowl? *Soup.* With *turnips*. Well! Not tonight.', c: [{ t: 'One bowl, please.', n: 'ln_juno2' }, { t: 'What does Marigold say?', n: 'ln_juno3' }] },
  ln_juno2: { t: 'On the house. On *every* house! Slurp responsibly.', do: g => { spill(g, 60); g.fx.burst('heal', g.player.pos.x, g.player.pos.y + 0.8, g.player.pos.z, 14, 1.6, { up: 1 }); } },
  ln_juno3: { t: 'She wants to know what a "noodle" costs, how many I have, and whether I would consider a *partnership*. I like her.' },
  ln_rook: { t: 'That Bramble bends metal with a *hammer*. By *hand*. Over a *fire*. ...I may have had something in my eye.', c: [{ t: 'Did you show Bramble Sparrow?', n: 'ln_rook2', if: g => !!F(g).hoverboard }, { t: 'Everything breaks. That\'s good news.', n: 'ln_rook3' }] },
  ln_rook2: { t: 'I did. Bramble looked at it for a long time, and then said "Hmph". I believe that\'s the highest honour they have here.' },
  ln_rook3: { t: '...If you fix things. *(Rook looks up at the Tree, all gold.)* Aye. You can put that on a sign.' },
  ln_pixel: { t: 'There\'s GRASS! Everywhere! You can just lie *down* on it, and nobody tells you off!', c: [{ t: 'And the stars?', n: 'ln_pixel2' }] },
  ln_pixel2: { t: 'I counted them. I got to ninety and then I got a bit dizzy. We\'ve only got eleven at home. The rest are advertisements.' },
  ln_quill: { t: 'I only know the one song. My gran had it from her gran, and she had it from *hers*. I come all this way back, and they know it *here*! Somebody must have started it.', c: [{ t: '*(Look at the boy with the book.)*', n: 'ln_quill2' }, { t: 'Play it again?', n: 'ln_quill3' }] },
  ln_quill2: { t: '*(Quill looks too. The boy is humming. He doesn\'t know that he is doing it.)* ...*No.* ...Really?' },
  ln_quill3: { t: 'All night. It\'s a very good song for dancing. I always thought it was meant to be sad.' },
  ln_cf3: { t: 'We nearly didn\'t come. We were standing in the rain, and I was just going to say something, and then a *light* fell out of the sky.', c: [{ t: 'What were you going to say?', n: 'ln_cf32' }] },
  ln_cf32: { t: '*(Lumi looks at Odo. Odo looks at Lumi.)* ...I\'ve said it now.' },
  ln_cf4: { t: 'Lumi is laughing. I thought: I want to remember this. And then I thought, no. I want to be *here* for it. That\'s better, isn\'t it?', c: [{ t: 'Much better.' }] },
  ln_byte: { s: 'byte', t: '*Bip.* Light sources counted: four hundred and twelve. Candles: four hundred and twelve. Purpose: *bzzt*. Purpose not found.', c: [{ t: 'Do you like it?', n: 'ln_byte2' }, { t: 'Pip wants to know if you do tricks.', n: 'ln_byte3' }, { t: g => F(g).photo ? 'You weren\'t in the picture, Byte.' : 'Could you take a picture of everybody?', n: 'ln_byte4' }] },
  ln_byte2: { s: 'byte', t: '...*Bip.* Purpose found.' },
  ln_byte3: { s: 'byte', t: 'Byte asked: does PIP do tricks? Pip did a cartwheel. *Beep!* Nine out of ten.' },
  ln_byte4: { s: 'byte', t: g => F(g).photo ? '*Bip.* Byte is not in the picture. Byte *is* the picture. Shall Byte take another one?' : '*Bip!* Everybody is here, and nobody is blinking. Probability of this: *bzzt*. Very small. *Quick.*', c: [{ t: 'Everybody say *noodle*!', do: g => { if (g.party) g.party.wantPhoto = true; } }, { t: 'Not now.' }] },
  ln_aegis: { s: 'aegis', t: 'I have stood guard for eleven thousand years so that an evening like this could be *boring*. *(A lantern on one of her antlers bobs in the breeze.)* It is not boring. I was mistaken.', c: [{ t: 'Who hung the lanterns on you?', n: 'ln_aegis2' }, { t: 'He was here once. The one with the ribbon.', n: 'ln_aegis3' }, { t: 'Good night, AEGIS.' }] },
  ln_aegis2: { s: 'aegis', t: 'The small ones. They asked if I would hold still. I am *very* good at holding still.' },
  ln_aegis3: { s: 'aegis', t: 'I know. He is over there, with a book. I have looked at him for some time. *(Something hums, deep inside her.)* He gave me his lantern to hold while he tied his boot. He said *thank you*.' },
  // ---------- Mossbrook ----------
  ln_rowan: { t: 'Listen to it, little sprout! I have walked past that Tree every morning of my life, and I never knew it was *quiet*.', c: [{ t: 'Is it over now?', n: 'ln_rowan2' }, { t: 'What did you write on your lantern?', n: 'ln_rowan3' }] },
  ln_rowan2: { t: 'The Heart is home. But a wound doesn\'t close because somebody says sorry. There are roots out there that still need a seed, in every age. ...*Tomorrow.* Tonight we look up.' },
  ln_rowan3: { t: 'Seven names. Six, I knew from the old song. I never could make out the seventh; somebody had scratched it away. *(Rowan smiles.)* Now, who might have told me that one?' },
  ln_hazel: { t: 'Every bed taken, every lantern sold, and a *metal giant* in my flower bed. Best Lantern Night I ever had, dear.' },
  ln_pip: { t: 'There\'s a ROBOT! And a GIANT robot! And a bird as big as the INN! And I let go *FIRST*!' },
  ln_posy: { t: 'I wrote "cake" on mine. You\'re supposed to write what you don\'t want to forget.' },
  ln_juni: { t: 'I\'ve scouted these hills all my life. Now there\'s somebody here who has scouted *clouds*. ...I have so many questions.' },
  ln_bramble: { t: 'Hmph. *(Bramble watches the mechanic turn a horseshoe over and over.)* ...Good hands, that one. For somebody who\'s never been burnt.' },
  ln_marigold: { t: 'Noodles, Sprig! Long, long, long bread that you *drink*! I am going to be so very rich.' },
  ln_fennick: { t: 'Fourth bowl. *(Slurp.)* If the fish could see me now.' },
  ln_thistle: { t: 'They haven\'t got a single pumpkin, up in that city. Not one! I\'ve put twelve in the giant\'s arms. She said she would guard them with her life.' },
  ln_oswin: { t: 'That bird went round my mill four times. Four! The sails went *backwards*. Haven\'t laughed like that since the flood.' }
});

const GUEST = { vela: 'ln_vela', orin: 'ln_orin', wren: 'ln_wren', lio: 'ln_lio', skye: 'ln_skye', vesper: 'ln_vesper', juno: 'ln_juno', rook: 'ln_rook', pixel: 'ln_pixel', quill: 'ln_quill', cf3: 'ln_cf3', cf4: 'ln_cf4', byte: 'ln_byte', aegis: 'ln_aegis' };
const OURS = ['rowan', 'hazel', 'pip', 'posy', 'juni', 'bramble', 'marigold', 'fennick', 'thistle', 'oswin'];
// (what they call out when somebody walks past)
const CALL = { vela: ['So many of them...', 'Like the first morning, but slower.'], orin: ['It\'s still going up.', 'La la la... *hm*.'], wren: ['Hm. A breeze.'], lio: ['Did you see it? Did you SEE it?'], skye: ['You\'re it, Pixel!', 'Can\'t catch year zero!'], vesper: ['Do not measure. Do *not* measure.', 'Paper. It is only paper.'], juno: ['Noodles! Hot noodles! Any year!'], rook: ['By HAND!'], pixel: ['GRASS!', 'Vrrrooom!'], quill: ['And once more!', '♪ ...further up, further up... ♪'], cf3: ['Turn, turn!', 'You dance like a lamp post, Odo.'], cf4: ['Left. No, the other left.'],
  rowan: ['Tonight we look up.', 'Listen. It\'s beating.'], hazel: ['Mind the candles, dears!'], pip: ['You\'re it!', 'I let go first!'], posy: ['Wait for me!'], bramble: ['Hmph. Not bad.'], marigold: ['Noodles! *Noodles!*'], fennick: ['Slurp.'], tansy: ['Round and round!'], basil: ['One, two, and *hop*!'] };

let done = false;
export function hookPartyTalk() {
  if (done) return; done = true;
  for (const id in GUEST) { const old = TALK[id]; TALK[id] = g => { if (on(g)) { greet(g, id); return GUEST[id]; } return old ? old(g) : null; }; }
  for (const id of OURS) { const old = TALK[id]; TALK[id] = g => { if (on(g) && !said(g)[id]) { said(g)[id] = 1; return 'ln_' + id; } return old ? old(g) : null; }; }
  for (const id in CALL) { const old = MORE_BARKS[id]; MORE_BARKS[id] = g => on(g) ? CALL[id] : old ? old(g) : null; }
  if (!NAMES.quill) NAMES.quill = { name: 'Quill', title: 'Street Musician', color: '#ffc8a8' };
}
