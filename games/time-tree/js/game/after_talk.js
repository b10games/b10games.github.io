// What everybody says once the story is over: the first time Sprig comes by, and from then on. (Quests, shops, beds and
// jobs go on as they were: only what people say when there is nothing else to say has changed.) They have all been to
// the same party, in the same village, on the same evening, and they live twelve thousand years apart; so they write to
// each other, under the Green Door.
// And: Hazel, who can always be talked into another Lantern Night, and what people have left behind under her tables.
import { LINES, TALK, MORE_BARKS, has, take } from './story.js';
import { QUESTS } from './quests.js';
import { QUEST_ARMOR } from './gear.js';
import { ITEMS } from './items.js';
import { ZONE_NAMES } from './restore.js';

const F = (g) => g.prog.flags, Q = (g) => g.quests;
// the story is over, and so is that evening
export const after = (g) => !!F(g).homecoming && !F(g).lanternNight;
const dark = (g) => Object.keys(ZONE_NAMES).some(id => !(g.prog.healed || {})[id]);
const spill = (g, n) => { if (g.player.hp < g.player.maxHp) g.combat.heal(n); };

// ---------- the first time ----------
// who: [what they say, the lines it may stand in for]
const FIRST = {
  rowan: ['aw_rowan', 'rowan_idle', 'rowan_do'], juni: ['aw_juni', 'juni_idle', 'juni_after'], bramble: ['aw_bramble', 'bramble_idle'], marigold: ['aw_mari', 'mari_0'], fennick: ['aw_fen', 'fen_idle', 'fen_0', 'fen_wait'], oswin: ['aw_oswin', 'oswin_0'],
  thistle: ['aw_thistle', 'thistle_0', 'thistle_d0'], pip: ['aw_pip', 'pip_0', 'pip_d0'], posy: ['aw_posy', 'posy_0'], glimmer: ['aw_glim', 'glim_idle'], oldnimbus: ['aw_old', 'old_hub'],
  wren: ['aw_wren', 'wren_idle'], lio: ['aw_lio', 'lio_idle'], skye: ['aw_skye', 'skye_0', 'skye_f'], wick: ['aw_wick', 'wick_0'], una: ['aw_una', 'una_free'], vela: ['aw_vela', 'vela_idle'], orin: ['aw_orin', 'orin_idle', 'orin_a0'], halcyon: ['aw_hal', 'roc_idle'],
  vesper: ['aw_ves', 'ves_idle'], byte: ['aw_byte', 'byte_h'], juno: ['aw_juno', 'juno_0', 'juno_d0'], rook: ['aw_rook', 'rook_idle', 'rook_board', 'rook_0', 'rook_wait'], sable: ['aw_sable', 'sable_idle', 'sable_0', 'sable_wait'], pixel: ['aw_pixel', 'pixel_idle', 'pixel_0', 'pixel_d0'],
  marrow: ['aw_mar', 'mar_idle'], dex: ['aw_dex', 'dex_idle', 'dex_0'], quill: ['aw_quill', 'quill_0'], cf3: ['aw_cf3', 'cityfolk_0'], cf4: ['aw_cf4', 'cityfolk_0'], aegis: ['aw_aegis', 'aegis_idle']
};

const rest = { t: `Can I rest here?`, n: 'hazel_rest' }, bye = { t: `Bye, Hazel.` };
const HUB = [
  { t: `Could we have another Lantern Night?`, n: 'hz_wish' },
  { t: `Your lanterns look a little dark.`, n: 'hz_caps', if: g => Q(g).state('lanterns') === -1 },
  { t: g => `About those glowcaps...`, n: 'hazel_wait', if: g => Q(g).state('lanterns') !== -1 && Q(g).state('lanterns') !== 'done' },
  { t: `Have you lost something?`, n: 'lo_haz', if: g => Q(g).state('lost') === -1 && Q(g).state('lanterns') === 'done' },
  { t: `Everybody has got their things back.`, n: 'lo_haz_done', if: g => Q(g).on('lost', 'tell') },
  rest, bye
];

Object.assign(LINES, {
  // ---------- Mossbrook, Year 1,024 ----------
  aw_rowan: { t: `*(Rowan has one hand on the Heartling.)* Can you feel it, little sprout? *Two* of them. The small one and the big one. It took them a whole day to agree on the beat, like an old couple.`, c: [{ t: `You kept this one alive.`, n: 'aw_rowan2' }, { t: `What happens now?`, n: 'aw_rowan3' }] },
  aw_rowan2: { t: `I *watered* it. That is all a Keeper does, in the end. You water it, and you don't know, and you go to bed.`, c: [{ t: `What happens now?`, n: 'aw_rowan3' }] },
  aw_rowan3: { t: `Now? *Thursday*, I should think. *(Rowan tries the word again, very slowly.)* Thursday. ...Do you know how long it is since I could be sure of one?` },
  aw_juni: { t: `I finished it! The *map*! Every road in the valley! *(Juni holds it up. In the very middle there is a door.)* And then I saw that, and now I need a bigger piece of paper.`, c: [{ t: `How much bigger?`, n: 'aw_juni2' }] },
  aw_juni2: { t: `Twelve thousand years! Lio's drawing the sky, Byte's drawing the city, and we push them to each other under the Door. Byte was finished after *four minutes*. He's unbearable.` },
  aw_bramble: { t: `Hmph. *(Bramble looks at you. Then at your blade. Then at you.)* You went to the end of *time* with that edge on it?`, c: [{ t: `It held.`, n: 'aw_bramble2' }] },
  aw_bramble2: { t: `Course it held. I made sure of that. *(Bramble turns round and looks for something that isn't there.)* ...It's good you're back. Don't spread it about.` },
  aw_mari: { t: `Sprig, sweetpea! That Juno and I have shaken hands on it. First in the whole world: *honey noodles*!`, c: [{ t: `Are they any good?`, n: 'aw_mari2' }, { t: `What else have you got?`, n: 'mari_shop' }] },
  aw_mari2: { t: `They are *terrible*. We've sold out twice.`, n: 'mari_shop' },
  aw_fen: { t: `Caught one this morning as big as my boat. We looked at each other for a good long while, and then I put it back. *(Fennick looks out over the water.)* It'll still be there tomorrow, you see. *That's* new.` },
  aw_hazel: { t: `It's very quiet, isn't it, dear? After all that. *(Hazel looks round, as if she had lost something.)* I found a *feather* in the bath this morning. It was longer than the bath.`, c: HUB },
  hazel_a: { t: `...`, c: HUB },
  hz_caps: { t: `They burned all night, dear, the poor things. Not a spark left in them. Five fresh *glowcaps*, and they'd be ready for the next time. They grow in Whisperwood, under the giant trees.`, c: [{ t: `I'll find you some.`, n: 'hazel_2' }, { t: `Maybe later.` }] },
  hz_wish: { t: g => F(g).nights ? `*Again?* *(Hazel has already got the calendar in her hand.)* I thought you'd never ask.` : `*Another* one? Dear, there is only *one* Lantern Night in a year.`, c: [{ t: g => F(g).nights ? `Is it far?` : `What a pity.`, n: 'hz_wish2' }, { t: `Not today.` }] },
  hz_wish2: { t: g => F(g).nights ? `*(She tears off a whole handful of pages without looking.)* It's *tonight*! It's always tonight, dear. That's the nice thing about it.` : `*(She looks at you. She looks at the calendar on the wall. She tears off a great many pages, one after the other.)* Well, would you look at that. It's *tonight*.`, c: [{ t: `Light the lanterns!`, do: g => { g.wantNight = true; } }, { t: `On second thoughts...`, n: 'hz_wish3' }] },
  hz_wish3: { t: `Then I'll just stick them on again. There's no hurry, dear. There really *isn't*, any more.` },
  aw_oswin: { t: `What do you call a bean who comes home from the end of time? *(Oswin is already laughing.)* Well-*seasoned*! Because of all the *THYME*!`, c: [{ t: `*(Laugh.)*`, n: 'aw_oswin2' }, { t: `*(Don't laugh.)*`, n: 'aw_oswin3' }] },
  aw_oswin2: { t: `You laughed! HAZEL! Sprig *laughed*!` },
  aw_oswin3: { t: `...I saw that. The corner of your mouth. That was *nearly* one.` },
  aw_thistle: { t: `One of them went grey again last night. *Grey!* I ran all the way to Rowan's in my socks. *(Thistle goes rather red.)* Turns out that's just what the moon does. ...It's a *lovely* pumpkin.` },
  aw_pip: { t: `Is it true? That the Dark King was just *old*? And *sad*?`, c: [{ t: `Yes. That was all.`, n: 'aw_pip2' }] },
  aw_pip2: { t: `...Did anybody give him some *soup*?`, c: [{ t: `I'll ask Hazel for some.`, n: 'aw_pip3', do: g => { F(g).pipSoup = 1; } }, { t: `He's got tea.`, n: 'aw_pip4', do: g => { F(g).pipSoup = 2; } }] },
  aw_pip3: { t: `With *bread*. And a spoon! *(Pip thinks very hard.)* And tell him he's *IT*.` },
  aw_pip4: { t: `Oh. Tea's all right. *(Pip thinks very hard.)* Tell him he's *IT*.` },
  aw_posy: { t: `I let go of *cake* on Lantern Night. And now I can't remember what it tastes like. *(Posy looks up at you with enormous eyes.)* Somebody will have to *show* me.`, c: [{ t: `*(Give her a honey bread.)*`, n: 'aw_posy2', if: g => has(g, 'honeybread'), do: g => take(g, 'honeybread') }, { t: `Nice try, Posy.`, n: 'aw_posy3' }] },
  aw_posy2: { t: `That's not cake. *(Munch.)* But it's cake's *cousin*. THANK YOU!` },
  aw_posy3: { t: `It was worth a go.` },
  aw_glim: { t: `I was drinking at the river when it came home. The water turned gold, and beat against my nose. *(Glimmerhorn lowers his great head.)* I carried the Keepers of old across this forest, little sprout. What I had forgotten was which one of them kept *falling off*.`, c: [{ t: `Orin?`, n: 'aw_glim2' }] },
  aw_glim2: { t: `Every single time. And then he would sit in the ferns and write down how *often*.` },
  aw_old: { t: `*(One enormous eye opens.)* There you are. Lie down. No, properly, with your ear on the ground. ...*There.* Do you hear it?`, c: [{ t: `It's the Heart.`, n: 'aw_old2' }] },
  aw_old2: { t: `I had to hum it myself, all that time, so that somebody did. And I never could keep the beat. *(The whole hill sighs, very comfortably.)* Now I can sleep with *both* eyes.` },
  aw_old3: { t: `And?`, c: [{ t: `He said their names. Twice.`, n: 'aw_old4' }] },
  aw_old4: { t: `*(The old dragon is silent for so long that a butterfly sits down on his nose.)* ...Good. He always did like a beginning, that boy. He only forgot how *many* there are.`, do: g => { F(g).oldEggs = 1; } },

  // ---------- the Sky Isles, Year 0 ----------
  aw_wren: { t: `The bell has not rung by itself since that evening. Not once. *(Elder Wren looks up at it.)* ...I confess that I went out in the night and rang it *myself*. One gets used to things.`, c: [{ t: `So there will be no more storms?`, n: 'aw_wren2' }, { t: `Can I rest at your house?`, n: 'wren_rest' }] },
  aw_wren2: { t: `Oh, there will be storms. *Ordinary* ones. With washing in them. I can hardly wait.` },
  aw_lio: { t: `It went so HIGH! The kite with the lantern on its tail! And then the string was all gone, and so was the kite, and I thought: now I'm going to be sad. *(Lio waits, in case it is coming.)* But somebody's going to *find* it! Somebody gets a *KITE*!` },
  aw_una: { t: `Shh. He's *sleeping*. *(Something small and grey is floating over Una's shoulder.)* He came back the morning after your Lantern Night. I found him in my hat.`, c: [{ t: `Is that... *Gerald*?`, n: 'aw_una2' }] },
  aw_una2: { t: `Gerald the *Second*. He's got *one* drop in him so far, and he is terribly proud of it. *(It lands on her nose.)* ...You see?`, c: [{ t: `He's adorable.`, n: 'aw_una3' }, { t: `Will he grow?`, n: 'aw_una4' }] },
  aw_una3: { t: `Don't say that so he can hear it. He thinks he's *frightening*.`, c: [{ t: `Will he grow?`, n: 'aw_una4' }] },
  aw_una4: { t: `Oh, I hope so! And one day he'll blow away, the way they do. *(Una thinks about it.)* And I'll wave. And then I'll have my tea. And then I expect there'll be another one.` },
  aw_skye: { t: `Wick said I made it all up. So I showed him my *shoelace*. *(It glows.)* Pixel gave me one and kept the other one. So now we're *tied together*, and there's twelve thousand years in between, and it doesn't even pull!` },
  aw_wick: { t: `Skye danced with a ROBOT, and I was *asleep*! Nobody EVER wakes me up for ANYTHING!`, c: [{ t: `Next time I'll wake you.`, n: 'aw_wick2' }, { t: `The robot asked about you.`, n: 'aw_wick3' }] },
  aw_wick2: { t: `*Promise?* ...You have to say it with a SCREEECH, or it doesn't count.`, c: [{ t: `*Screeeech.*`, n: 'aw_wick4' }] },
  aw_wick3: { t: `It DID? *(Wick stands up very straight.)* What did it say?`, c: [{ t: `*Bip.*`, n: 'aw_wick4' }] },
  aw_wick4: { t: `...That's the best thing anybody's ever said to me.` },
  aw_vela: { t: `*(There is a small paper lantern beside the First Light. It has gone out.)* I know, traveller. It is of no use at all. For sixty years I have kept a light because it was my *duty*. I am keeping this one because it is *pretty*.`, c: [{ t: `That's a good reason.`, n: 'aw_vela2' }, { t: `How is Orin?`, n: 'aw_vela3' }] },
  aw_vela2: { t: `It is a *marvellous* reason. I am quite giddy with it.` },
  aw_vela3: { t: `Asleep. At *noon*! With his book under the table, holding up the short leg. ...I have never been so proud of anybody in my life.` },
  aw_orin: { t: `Sprig! I've done something *terrible*. *(Orin holds out his book.)* Look. Here. *Yesterday.*`, c: [{ t: `There's nothing there.`, n: 'aw_orin2' }] },
  aw_orin2: { t: `There isn't *anything*! I was going to write it down, and then it was evening, and then I was asleep! I don't even know what we had for supper!`, c: [{ t: `Was it a good day?`, n: 'aw_orin3' }] },
  aw_orin3: { t: `...It was a *really* good day. *(He looks at the empty page for a while. Then he turns it.)*` },
  aw_hal: { s: 'halcyon', t: `Something fell past me that night, small one, very far down and very bright. I thought: *there goes the end*. And then I thought: no. It is going the wrong *way* for an end.`, c: [{ t: `He let go.`, n: 'aw_hal2' }] },
  aw_hal2: { s: 'halcyon', t: `I know. I had kept a crumb of his sorrow, and this morning I looked for it, and there was only a small dry place. *(She shakes out every feather she has.)* I have put a *song* in it.` },

  // ---------- Neon City, Year 12,000 ----------
  aw_ves: { t: `Sprig! Sit! No, don't sit, *look*! *(Dr. Kade points at a screen. There is nothing on it.)* No alarms! No violet! I've been staring at it since breakfast. It's the most beautiful thing I ever built, and I didn't *do* anything!`, c: [{ t: `What will you build next?`, n: 'aw_ves2' }, { t: `How is Byte?`, n: 'aw_ves3' }, { t: `He was just frightened, you know.`, n: 'aw_ves4' }] },
  aw_ves2: { t: `A *candle*. *(She holds up something black and bent.)* This is the fourteenth. The first one exploded. Hazel's never do that, and I don't understand it. It's *string*.` },
  aw_ves3: { t: `Writing letters! To somebody called Pip. He asked me for a *stamp*. I had to look up what that was.` },
  aw_ves4: { t: `...I had eleven theories. *(Dr. Kade cleans her glasses for quite a while.)* That was the only one without any *maths* in it.` },
  aw_byte: { s: 'byte', t: `*Bip!* (BYTE'S SCREEN: POST RECEIVED. FROM: PIP. YEAR: 1,024. CONTENTS: "BIP BIP".)`, c: [{ t: `What does it mean?`, n: 'aw_byte2' }] },
  aw_byte2: { s: 'byte', t: `...*Bweeee.* (BYTE'S SCREEN: UNKNOWN. READ 19 TIMES. BEST LETTER.)` },
  aw_juno: { t: `Sweetpea! *Turnips!* I put one in the pot for a joke, and now there's a queue round the corner! *(Juno leans over the counter.)* And I've *seen* it now. The well. It's right here, right under my soup. I dropped a noodle in. For luck.`, n: 'juno_shop' },
  aw_rook: { t: `A parcel came. No stamp. It was in the *wall*, behind the plaster, wrapped in oilcloth. *(Rook holds up a hammer, very old and very well kept.)* There's a note: *"Hmph. Yours now. B."* ...That's been lying there for eleven thousand years.`, c: [{ t: `Everything breaks...`, n: 'aw_rook2' }] },
  aw_rook2: { t: `*This* didn't.` },
  aw_sable: { t: `The smoke has stopped showing me the boy with the book. *(Sable waves it away with one hand.)* There is nothing to *see* any more, little one. He is only sitting in the sun.` },
  aw_pixel: { t: `Professor Marrow's got a thing in her glass case! It says *"Cord. Twelve thousand years old. Purpose unknown."* That's my SHOELACE! I gave it to *Skye*! *(Pixel hops up and down on one foot.)* And it still GLOWS!` },
  aw_mar: { t: `A child walked up to my oldest exhibit this morning, pointed at it, and asked if they could have it *back*. *(The Professor takes off her glasses.)* It matched the other shoe. Sprig. It matched the other *shoe*.` },
  aw_dex: { t: `Nothing to report. *(Officer Dex turns the page.)* Nothing. *Nothing.* I'm going to have it *framed*.` },
  aw_quill: { t: `I've put a new verse on the old song. The one with the lanterns. *(Quill tunes a string.)* And do you know, in all those years I never noticed that we always stopped one note too soon? I play it right to the end now. It goes down, and then it goes *home*.` },
  aw_cf3: { t: `We went up on the roof, to look for that light. There was nothing there at all. *(Lumi is smiling.)* We're going again tonight.` },
  aw_cf4: { t: `I always used to walk home the quick way. ...There are *four* other ways home. Did you know? One of them takes two *hours*.` },
  aw_aegis: { s: 'aegis', t: `I have something to report, small one. *(AEGIS lowers her voice. The whole field hums.)* A baker from the first year has sent me a *loaf*. It is warm. It floats. I do not eat. I am *holding* it.`, c: [{ t: `Is that against the rules?`, n: 'aw_aegis2' }, { t: `And the one who put you to sleep?`, n: 'aw_aegis3' }] },
  aw_aegis2: { s: 'aegis', t: `I have looked it up. There are *no* rules about bread.`, c: [{ t: `And the one who put you to sleep?`, n: 'aw_aegis3' }, { t: `Then hold on tight.` }] },
  aw_aegis3: { s: 'aegis', t: `He came out of the Tree with the Heart in his arms, and he asked to be forgiven. That was a hundred years ago, and nobody answered him. *(Something inside her clicks, very softly.)* I have answered him now. I sent it by *post*.`, do: g => { F(g).aegisPost = 1; } }
});

// ---------- and from then on ----------
// [what they say (instead of the line with that name), only if]
const THEN = {
  rowan_idle: [[`There are still dark roots out there, little sprout, in every age. But there is no hurry. That is the whole *point*. There is time.`, dark], [`Not one dark root left in my whole wood. I walked it twice, to be sure. My knees would like a word with you.`, g => !dark(g)],
    [`We sing the old song with all *seven* names in it again. The children wanted to know who the seventh one was. I said: somebody who kept something for us, until the end.`], [`I still water the Heartling every morning. It doesn't need me any more. ...I find that isn't why I did it.`], [`Elder Wren and I write to each other. A thousand years for the post in one direction, and none at all in the other! I have complained about it in *every* letter.`]],
  juni_idle: [[`I counted the stars again last night. *None* of them blinked twice.`], [`There are six new stars next to the Tree. They're golden, and they don't move at all, and they look *friendly*. I've put them on the map.`], [`I walked the road past the mountains! All the way to the end! And do you know what's there? *More road!*`], [`Race you to the bridge! The one who loses buys the pies.`]],
  bramble_idle: [[`Hmph. Steel is honest. ...The Gloom was mostly just *sad*, it turns out. Harder to know where to hit.`], [`Horseshoes. And now we've *got* a horse. Three yards tall, antlers like a hay wagon, and he won't wear shoes.`, g => !!F(g).gloamhorn], [`I've walled up my second-best hammer, behind the forge. With a note. *(Bramble shrugs.)* He'll find it. Give it a while.`], [`Hmph. That mechanic wrote down how I temper a blade. With a *pencil*. Nobody ever wrote me down before.`]],
  mari_0: [[`Sprig, sweetpea! Honey bread, Dew Tonics, and honey noodles. *(Marigold lowers her voice.)* Take the honey *bread*.`], [`Everything a hero needs, sweetpea! And now that the world isn't ending, they've all started asking me for *cushions*.`]],
  fen_idle: [[`The river runs downhill. Every single day. You wouldn't believe how *restful* that is.`], [`My grandfather said there's a door to *when* at the bottom of the lake. Hah! It's up on the hill, Grandad. And people come through it for the soup.`], [`Noodles. *(Fennick looks at his line for a long time.)* ...It's just very thin fishing, if you think about it.`]],
  oswin_0: [[`The wheel goes round the right way, the sacks fill up, the sun goes down. Yesterday I stood and watched the *whole day*.`], [`What do you get if you grind a lantern? *Light* flour! ...Hazel had to sit down.`], [`That bird has written to me! One feather, in an envelope! I think it means *the mill was fun*.`]],
  thistle_0: [[`Look at that one! It's as big as the *shed*! I don't know whether to eat it or move in.`], [`Rain on Tuesday. Sun on Wednesday. I'd clean forgotten that they come in an *order*.`], [`I sent one to that flower lady in the city. In a box. I wrote on it: *handle with pride*.`]],
  pip_0: [[`I wrote back to Byte! I wrote *BIP BIP*! Juni put it under the Door for me. It takes ELEVEN THOUSAND YEARS and he got it *yesterday*!`], [`When I grow up I'm going to be a BIRD as big as the INN!`], [`You're it! ...You're not even *running*. Are you all right? You look all *happy*.`]],
  posy_0: [[`When I grow up I'm going to have a Sproutblade too. A pink one. And I'm going to fight the end of time and *win*, and be home for supper.`], [`Skye says I can come and see her island when I'm bigger. I've been bigger since *yesterday*.`], [`Is it Lantern Night *again* yet? ...How about now?`]],
  folk_0: [[`Somebody asked me what day it was this morning. And I *knew*!`], [`Have you seen the Tree at night? I left the curtains open. I haven't slept a wink. It's *wonderful*.`], [`There's a very big dent in the grass by the west road, where the metal giant stood. Nobody wants to fill it in.`], [`My gran says that it was the best Lantern Night since *before* there was Lantern Night.`], [`I met a man from the clouds at the party. He held on to the table all evening, in case he sank.`]],
  board_0: [[`*LANTERN NIGHT* is over. Thank you all for coming, from *wherever* and *whenever*. *Found:* one blue feather, as long as a ladder. Three smaller things: ask Hazel. *Wanted:* bigger paper. Juni. *To whom it may concern:* no more honey noodles, please.`]],
  glim_idle: [[`Shall we run? There is a whole morning out there, and nobody has used it yet.`], [`The fen sings again. The frogs have learned a new one. I am fairly certain that it is about *noodles*.`, g => !!g.prog.healed.arena], [`Your small ones have hung a lantern on my left antler. Nobody must take it down. I am *very* fond of it.`]],
  old_hub: [[`Sit, small friend. I have a great deal of time. So do you, now. It suits you.`]],

  wren_idle: [[`The wind told me that you would come. ...No, that isn't true. I saw you from the window. But I was *pleased*.`], [`Rowan of Mossbrook complains about the post in every letter. A thousand years! I have replied that I am eighty-one, and I am not in any hurry.`], [`Skye has asked me if she may be Windkeeper when she is seven. I told her that she must wait until she is *eight*.`]],
  lio_idle: [[`I flew one so high that it touched the Heart of the Tree! Well. It touched a *leaf*. Well. It's stuck. But it's stuck really *high up*!`], [`Juni says that where she lives the ground just goes on and on, and you can't fall off *any* of it. I felt quite dizzy.`], [`Race you to the end of the dock! Elder Wren has had it made three planks longer. She says it was for the *boats*. She *winked*.`]],
  skye_0: [[`I'm going to be Windkeeper when I'm *eight*. I asked.`], [`Do you think Posy could come here, if I held on to her really, really hard?`], [`The big bird sang me to sleep! All the way from over there! She does the high notes, and the thunder does the low ones.`, g => !!F(g).roc]],
  una_free: [[`Day forty: blue, with *one* small cloud in the corner. He wanted to be in the picture.`], [`He did a *thunder* this morning! *(Una claps her hands together, very softly.)* It sounded just like that.`], [`I've bought an umbrella at last. A very, very small one. It's for *him*. He doesn't like getting wet.`]],
  wick_0: [[`BOOOOM! I'm the STORM BIRD! ...You're supposed to give me a *hug*.`, g => !!F(g).roc], [`SCREEEECH! ...You're *still* supposed to dodge.`], [`I'm staying awake until the next party. I've been awake since *breakfast*.`]],
  tam_0: [[`Welcome, love! Skye came home with her pockets full of *turnips*, and now the whole town wants soup. Do you know what it is to keep a *soup* from floating off?`], [`Dew Tonics, love, and cloudbread on a string. The string is new. It was Skye's idea.`]],
  corra_idle: [[`Lio lost my best kite on your Lantern Night. *(Corra is already cutting the next one.)* That's what it was *for*.`], [`A good kite wants to fly. You just have to let it. ...I've been saying that for years. I think somebody finally *listened*.`]],
  bo_0: [[`I've had an order from the future! One loaf, for a *metal lady*! I asked her what she eats. She said that she only wanted to *hold* it.`], [`The Orchard isle has stopped drifting. It hasn't come back, mind you. It has just decided that it likes it *there*.`]],
  mab_idle: [[`Every blanket in Aerie has a little storm woven into it. This one hasn't. I put an *evening* in it. Here, feel how quiet it is.`]],
  skyfolk_0: [[`The bridges don't creak any more. I rather miss it. ...No, I don't.`], [`Orin says that a golden light fell past the temple. My aunt saw it too! She thought it was one of Bo's loaves.`], [`If you hold your breath at night, you can hear the young Tree from here. Boom. ...Boom. I sleep like a stone.`], [`An island came *back* this morning. Nobody knew that they could do that.`]],
  vela_idle: [[`Orin hummed the song this morning, all the way to the end. The last note and everything. And then he looked round to see who had done it.`], [`Peace, traveller. *(Sister Vela thinks about it.)* I mean the *other* kind, today. The kind with cake in it.`], [`He asked me what the last page of my prayer book says. I have had it for sixty years. We looked it up *together*.`]],
  orin_idle: [[`My mother's island went by this morning. *By!* It isn't lost, Sprig. It's going *round*! I waved, and I waved, and somebody waved *back*!`], [`Do you think that somebody has found my lantern by now? ...You're doing the *face* again.`], [`Sister Vela says the Heart beats once for every day. I tried to count them again. I got to nine, and then I went out to *play*.`], [`I've planted an apple. Not to *keep* it. I just want to see what it does.`]],
  roc_idle: [[`I told the winds about your Lantern Night. I have had to tell it three times. They have stopped dropping off before the *end*.`], [`I spoke with the metal one. She stands guard over a field, so that children may climb on her. We understood each other *at once*.`], [`My great-great-grandchildren will be very small, and very blue, and very fond of fish. And now I have met a *fisherman*. It is going to be all right.`]],

  ves_idle: [[`Candle number *twenty-six*! It burned for a whole minute! Otto cried. That may have been the smoke.`], [`The grid is at a hundred percent. I've stopped checking. *(She checks.)* ...Still a hundred.`], [`Byte asked me what a *purpose* was. I got out the whiteboard. By the time I turned round, he was carrying Lin's shopping.`]],
  byte_h: [[`*Bip.* (BYTE'S SCREEN: CANDLES IN THIS CITY: 1. IT IS CROOKED. IT IS THE BEST ONE.)`], [`*Bzzt-bip!* (BYTE'S SCREEN: PURPOSE CHECK. STILL FOUND.)`], [`*Bwip.* (BYTE'S SCREEN: LETTER TO PIP: "BIP." TOO MUCH? BYTE WILL SLEEP ON IT.)`]],
  aegis_idle: [[`All districts: green. All machines: calm. I used to check every hour. I now check every hour, *and then I look at the sky*.`], [`Nine small ones have climbed on me today. One of them has forgotten a *mitten*. I am wearing it on my smallest finger. It fits very well.`], [`The bread is still warm. I do not know how. I have decided not to *measure* it.`]],
  lin_0: [[`Shh, I'm watching the grid. It's all *green*. Still. It's been green for days. *(Lin yawns.)* It's *wonderfully* boring.`]],
  otto_0: [[`They're full! Every crate! Look, they *glow*! I don't have to carry them about any more. ...I just like to.`]],
  juno_0: [[`What'll it be, sweetpea? The *Fennick* has got a fish in it. The *Marigold* has got honey in it. Nobody has ever ordered that one twice.`], [`Back again, sweetpea? Mind the step. There's a *well* under there. I've met it.`]],
  rook_idle: [[`Everything breaks. That's good news. And some things just wait there until you come and *fix* them.`], [`A hammer! By *hand*! My thumb's the size of a melon. I've never been so happy.`]],
  rook_board: [[`Everything breaks. That's good news. And some things just wait there until you come and *fix* them.`], [`A hammer! By *hand*! My thumb's the size of a melon. I've never been so happy.`], [`How's Sparrow? If she pulls towards the plaza now, that's only the Tree. She likes the *humming*.`]],
  sable_idle: [[`They used to come and ask me what the future holds, and I said: *beware*. Now I say: *bring a chair*.`], [`I see a journey. I see a great many noodles. ...The smoke is in a very good mood tonight.`]],
  pixel_idle: [[`I counted the stars again and there's SEVENTEEN! There's six new ones, right next to the Tree! They're not even *advertisements*!`], [`I lay down on the grass in Rootwood Park. Officer Dex told me off. And then Dex lay down *too*.`], [`Vrrrrooom! Zippy and me have got a new trick. It's called *the Skye*. You have to do it with only one shoelace.`]],
  mar_idle: [[`All my books say that the seventh Keeper's name has been lost. I have written it in, in the margin. With a *pen*.`], [`It seems that history isn't over. That is *extremely* good news for my profession.`]],
  dex_idle: [[`Move along, citizen. Nicely. ...Or *don't*. It's a lovely evening. Stand about for as long as you like.`]],
  mei_0: [[`Holo trinkets! This one shows a village, with a well, and a metal giant with lanterns on her head. Everybody wants it. Nobody knows *why*.`]],
  fern_0: [[`Somebody has sent me a *pumpkin*. A real one! It came in a box. *"Thistle, Mossbrook. Handle with pride."* I cried on it.`]],
  taro_0: [[`Bubble tea! Glow-berry, sky-melon, and *turnip*. Don't look at me like that. Juno started it.`]],
  kip_0: [[`Skewers! Hot off the grill! I lit it with one of Dr. Kade's *candles* today. We're getting a new roof on Monday.`]],
  gus_0: [[`Parts and pieces! I've sold the left-handed sprocket! After *nineteen years*! To a fisherman. He said it was the prettiest lure he'd ever seen.`]],
  quill_0: [[`One more time, right to the end. *(Quill smiles.)* My gran would have a fit. And then she'd *dance*.`], [`Somebody asked me who wrote it. I said I'd *met* him. And then I had to laugh, and they gave me a coin.`]],
  basil_0: [[`I read a whole book last night, by the light of the Tree. And then, do you know, I read the *last page*, and I closed it, and I slept like a baby.`]],
  nova_0: [[`Can't stop! Training! ...I ran all the way home in the dark, and it wasn't *dark*! It was gold! Bye!`]],
  juniper_0: [[`The fish in the fountain have stopped asking me about the light. *(Juniper leans closer.)* They say they knew it all along.`]],
  cityfolk_0: [[`It's *gold*! The Tree! At night! I thought that the neighbours had got a new sign.`], [`They say that the little green bean came back. *(They look at your leaf.)* ...No. Taller, I think.`], [`A light fell right past my window the other night, in the middle of the rain. I made a wish. My toaster has stopped *growling*.`], [`I switched everything off last night, just to look at the Tree. The whole street had done the same.`]]
};
LINES.hazel_a.t = g => pick(g, 'hazel_a', [[`I still find wax in the strangest places. There was some on the *cat*.`], [`Oswin says the mill wheel went the right way round *all week*. I said: Oswin, dear, that's what they *do*.`], [`Somebody has left a note under a pillow. *"Thank you for the evening. I have not written down how nice it was."* Isn't that sweet, dear? I don't understand a word of it.`], [`Soup's on, dear! And wipe your boots. I've only just got the *stardust* out of the carpet.`]]);

const MET = {
  pixel_0: `You're the one who can dance AND run! *(Pixel looks at your scarf.)* Are you a racer? You've *got* to be a racer.`,
  rook_0: `You again. Good. Hold still. ...Still not a machine. *(Rook puts the screwdriver away.)* Shame. I'd have fixed you up lovely.`,
  mab_0: `Brr. The wind's still cold, dear, harps or no harps. It's a very *polite* sort of cold these days. But my old bones feel every gust.`
};
const turn = {};
function pick(g, id, L) { const A = L.filter(q => !q[1] || q[1](g)); turn[id] = (turn[id] ?? Math.floor(Math.random() * A.length)) + 1; return A[turn[id] % A.length][0]; }

// ---------- what they call out ----------
const CALLS = {
  rowan: [`Good morning, little sprout. And I *mean* it.`, `Listen to it beat.`], juni: [`Race you to the bridge! *Now!*`, `I need more paper!`], bramble: [`Hmph.`, `Morning. ...Hmph.`], marigold: [`Honey noodles! ...No? Honey bread!`, `Fresh honey bread, sweetpea!`], fennick: [`Downhill. All day. Lovely.`, `Shh... they're *biting*.`],
  thistle: [`Look at the *size* of it!`, `Morning, Sprig! A proper one!`], hazel: [`Soup's on, dear!`, `Wipe your boots!`], oswin: [`What do you call... oh, you've gone.`, `Flour to you!`], pip: [`You're it! *Bip!*`, `Can't catch me!`], posy: [`I'm the DRAGON! Rawr!`, `Is it Lantern Night *yet*?`],
  _forest: [`It's *Thursday*, Sprig!`, `Lovely day for it. For *all* of it!`, `That was some evening, wasn't it?`],
  wren: [`Listen... It's only the wind. *Good.*`], lio: [`Higher, higher! ...Oh. It's gone. *Wheee!*`, `Don't tangle my line!`], vela: [`Good morning, First Light. Good morning, *second* light.`, `Peace, traveller.`], orin: [`Nine... ten... oh, who cares!`, `Hello, Sprig! It's a good one today!`], una: [`Gently, Gerald. *Gently!*`, `Who's a big storm, then?`, `Oh, well done! A *drop*!`], skye: [`I'm EIGHT soon!`, `Rumble rumble! *Nice* rumble!`],
  _sky: [`Fair winds!`, `They're drifting *back*! Have you seen?`, `Lovely day above the clouds.`],
  vesper: [`It's only *string*!`, `Twenty-seven... no. Twenty-eight.`, `Marvellous. Marvellous!`], rook: [`By *hand*. Ow.`, `Clang! ...clang.`], quill: [`♪ ...and then it goes *home*... ♪`], pixel: [`Vrrrrrooom!`, `SEVENTEEN stars!`], dex: [`Lovely evening, citizen.`], marrow: [`The other *shoe*...`, `Fascinating...`],
  _city: [`Look, it's *gold*!`, `What a night!`, `I left the lights off. It's nicer.`]
};

// ---------- what people left behind ----------
ITEMS.orinquill = { name: 'A Chewed Quill', cat: 'quest', icon: 'quill', color: '#9fc4ff', desc: 'A blue quill, chewed at one end by somebody who was thinking. It was lying under the table with the paper lanterns. Somebody in Year 0 went home without it, and has not even noticed.' };
ITEMS.brolly = { name: 'A Pink Umbrella', cat: 'quest', icon: 'umbrella', color: '#ff7ab8', desc: 'A see-through umbrella from Neon City, still a little wet. It is just big enough for two, if they stand very close together. It was forgotten on the dance floor.' };
ITEMS.ladle = { name: 'Juno\'s Ladle', cat: 'quest', icon: 'ladle', color: '#ffc46a', desc: 'A big, dented, much-loved ladle. It smells of pepper, seaweed and turnip. A noodle cook without a ladle is only somebody standing in the steam.' };
const LOST = { orinquill: 'orin', brolly: 'cf4', ladle: 'juno' }, given = (g) => g.prog.lost || (g.prog.lost = {}), left = (g) => Object.keys(LOST).filter(k => !given(g)[k]);
const back = (k) => (g) => { given(g)[k] = 1; take(g, k); };
Object.assign(LINES, {
  lo_haz: { t: `Not *me*, dear. *Them!* *(Hazel puts a box on the counter.)* I swept under the tables, and look: a chewed *quill*, a pink *umbrella*, and the biggest *ladle* I ever saw.`, c: [{ t: `I know whose they are.`, n: 'lo_haz2' }, { t: `Keep them safe for now.` }] },
  lo_haz2: { t: `I thought you might. It's only twelve thousand years, there and back. And wipe your feet *whenever* you go, dear.`, do: g => { for (const k in LOST) { g.prog.items[k] = 1; g.hud.item(k, 1); } if (!g.prog.track) g.prog.track = 'lost'; Q(g).start('lost'); } },
  lo_haz_done: { t: `All three? In *one afternoon*? *(Hazel counts on her fingers.)* The post can't even manage *Aldermoor* in a week. Sit down, dear. This one's on the house.`, do: g => { spill(g, 200); Q(g).advance('lost', 'tell'); } },
  lo_orin: { t: `My *quill*! Where was it? I've been looking... *(He stops.)* I *haven't* been looking. I've been all over the isle with Lio. For *days*.`, c: [{ t: `Do you want it back?`, n: 'lo_orin2' }] },
  lo_orin2: { t: `Of course! There's so much to write down! *(Outside, somebody laughs. He looks at the page. He looks at the window.)* ...*Later.*`, do: back('orinquill') },
  lo_odo: { t: `Our umbrella! *(Odo looks at it. Then at Lumi's window. Then at the sky.)* It's rained every night this week. We've had to run all the way home, holding a *newspaper*. We've been wet right down to the socks.`, c: [{ t: `Sorry it took so long.`, n: 'lo_odo2' }] },
  lo_odo2: { t: `No, no, that's... *(He holds it out to you again.)* You couldn't lose it for just *one* more day?`, do: back('brolly') },
  lo_juno: { t: `My LADLE! *(Juno kisses it.)* I've been stirring with a *spanner*, sweetpea! Rook wants it back by Friday. Here! Two bowls. *Big* ones. And you never saw the spanner.`, do: g => { back('ladle')(g); g.prog.items.noodles = (g.prog.items.noodles || 0) + 2; g.hud.item('noodles', 2); }, n: 'juno_shop' }
});
const whose = (g) => {
  const L = left(g); for (const k of L) { const v = g.town && g.town.find && g.town.find(LOST[k]); if (v) return [v.pos.x, v.pos.z, v.pos.y + 2.3]; }
  const D = g.era && g.era.portal; return D ? [D.x, D.z, D.gy + 9] : null;
}, WHAT = { orinquill: 'the *quill* to *Orin* (Sky Isles)', brolly: 'the *umbrella* to *Odo* (Neon City)', ladle: 'the *ladle* to *Juno* (Neon City)' };
QUESTS.lost = { kind: 'side', era: 'forest', title: 'Lost and Found', giver: 'hazel', desc: 'Three things were lying under the tables of the Sleepy Acorn after Lantern Night. They are a little further from home than lost things usually are.',
  steps: [{ id: 'back', era: 'any', text: g => 'Return ' + left(g).map(k => WHAT[k]).join(', '), where: whose, check: g => !left(g).length },
    { id: 'tell', text: 'Tell *Hazel* that everybody has got their things back', where: g => { const v = g.town && g.town.find && g.town.find('hazel'); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; } }],
  reward: { amber: 300, items: { honeybread: 3 } } };
QUEST_ARMOR.lost = [{ set: 'glimmer', slot: 'chest', rarity: 'epic' }];

// ---------- all of it goes into the conversations that are already there ----------
let done = false;
export function hookAfterTalk() {
  if (done) return; done = true;
  for (const id in THEN) { const L = LINES[id]; if (!L) continue; const old = L.t, say = g => typeof old === 'function' ? old(g) : old; L.t = g => !after(g) || (id === 'bo_0' && !F(g).boBread) || (id === 'byte_h' && lit(g) < 8) ? say(g) : pick(g, id, THEN[id]); }
  LINES.skye_f.t = (t => g => after(g) ? pick(g, 'skye_0', THEN.skye_0) : t)(LINES.skye_f.t); const hug = LINES.skye_f.c; LINES.skye_f.c = hug.map(c => ({ ...c, if: g => !after(g) }));
  for (const id in FIRST) {
    const [line, ...over] = FIRST[id], old = TALK[id], L = LINES[line], f = 'aw_' + id, act = L.do; L.do = (g, who) => { F(g)[f] = 1; if (act) act(g, who); };
    TALK[id] = g => { const was = old ? old(g) : null; return after(g) && !F(g)[f] && (!was || over.includes(was)) ? line : was; };
  }
  // somebody who has a job for Sprig, and has already danced with Sprig
  for (const id in MET) { const L = LINES[id], old = L.t; L.t = g => after(g) ? MET[id] : typeof old === 'function' ? old(g) : old; }
  // Hazel: her own four things to talk about
  const hazel = TALK.hazel; LINES.aw_hazel.do = g => { F(g).aw_hazel = 1; };
  TALK.hazel = g => { const was = hazel(g); return !after(g) || was === 'hazel_done' ? was : F(g).aw_hazel ? 'hazel_a' : 'aw_hazel'; };
  // the lost things come before anything else
  for (const [id, k, line] of [['orin', 'orinquill', 'lo_orin'], ['cf4', 'brolly', 'lo_odo'], ['juno', 'ladle', 'lo_juno']]) { const old = TALK[id]; TALK[id] = g => after(g) && has(g, k) ? line : old(g); }
  // the old dragon hears about the eggs
  const O = LINES.old_hub; if (O && O.c) { const i = O.c.findIndex(c => c.n === 'old_o0'); if (i >= 0) { const c = O.c[i], had = c.if; O.c[i] = { ...c, if: g => (!had || had(g)) && !F(g).toldEggs }; O.c.splice(i, 0, { t: `I told him about the eggs.`, n: 'aw_old3', if: g => !!F(g).toldEggs && !F(g).oldEggs }); } }
  for (const id in CALLS) { const old = MORE_BARKS[id]; MORE_BARKS[id] = g => after(g) ? CALLS[id] : old ? old(g) : null; }
  LINES.board_0.t = (t => g => F(g).lanternNight ? `*LANTERN NIGHT!* *Tonight!* Lanterns at Hazel's table. Bring somebody you like. (If they are from another century: come through the Green Door, and mind the step.)` : t(g))(LINES.board_0.t);
}
const lit = (g) => Object.keys(g.prog.relays || {}).length;
