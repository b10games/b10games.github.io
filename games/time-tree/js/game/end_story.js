// The Last Evening: the words. How Sprig finds the way behind the last year (AEGIS, the Keepers' Door, Elder Rowan, a boy
// with a blue ribbon), what the Dark King has written about the three moments he will not let go, what stands on his
// stones, and the goodbye he never sent. The waves of ink are keeping.js, the films are end_films.js, the place itself is
// world/end_world.js and everything beside it.
import { NAMES, LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import { ITEMS } from './items.js';
import './city_talk.js';
import { vaultReady, harpsLit, relaysLit } from './vault_story.js';
import { THINGS } from '../world/end_kept.js';
import { MOMENTS } from '../world/end_world.js';
import { lastDoorFilm } from './end_films.js';
import { THREE, lerp, smooth } from '../core/engine.js';

const HOLLOW = new THREE.Vector3(0, 24, -142);      // (the hollow in the Tree where the Heart should be)

const Q = g => g.quests, F = g => g.prog.flags, S = g => g.prog.end || {}, K = g => g.era.sys && g.era.sys.keeping;
const npc = (id) => Object.assign((g) => { const v = g.town && g.town.find && g.town.find(id); return v ? [v.pos.x, v.pos.z, v.pos.y + 2.3] : null; }, { who: id });      // (who: they wait there for Sprig, npc.js)
const portalAt = g => { const P = g.era && g.era.portal; return P ? [P.x, P.z, P.gy + 9] : null; };
export const letGo = g => MOMENTS.filter(id => S(g)[id]).length;
export const keptGone = g => THINGS.filter(q => (S(g).kept || {})[q.id]).length;

ITEMS.eveink = { name: 'Evening Ink', cat: 'end', icon: 'eveink', color: '#8a6aff', desc: 'Ink that has forgotten what it was so angry about. Hold it up to the light and it is not black at all, but the blue that comes just after a sunset.' };
ITEMS.keptpage = { name: 'Kept Page', cat: 'end', icon: 'keptpage', color: '#ffe0a8', desc: 'A page the wind has taken out of his book. The writing is so small and so careful that it hurts to look at: "...and she had flour on her sleeve, and she did not know it, and I did not tell her."' };

Object.assign(NAMES, {
  page_moss: { name: 'His Page', title: 'Mossbrook, a Tuesday', color: '#ffe0a8' }, page_kite: { name: 'His Page', title: 'Aerie, a windy day', color: '#ffe0a8' }, page_rain: { name: 'His Page', title: 'Neon City, the last rain', color: '#ffe0a8' },
  endlog: { name: 'His Evening Book', title: 'Beside the Last Door', color: '#ffe0a8' }, endempty: { name: 'The Empty Stone', title: 'There is nothing on it', color: '#e8d8d0' }, endbird: { name: 'The Paper Bird', title: 'It was never sent', color: '#fff0c8' },
  endorin: { name: 'Orin', title: 'The seventh Keeper', color: '#9fc4ff' }
});

const stay = { t: 'Let me look at them a little longer.' }, go = (id) => ({ t: '*Let it go.*', do: g => { const k = K(g); if (k) k.want = id; } });
Object.assign(LINES, {
  // ---------- AEGIS: a door without a number ----------
  aegis_e0: { s: 'aegis', t: 'You are walking like somebody with a question, small one. I can hear it in the grass.', c: [{ t: 'Where did the Dark King go?', n: 'aegis_e1' }, { t: 'I\'m going after him. *How?*', n: 'aegis_e1' }] },
  aegis_e1: { s: 'aegis', t: 'I have played my memory of that night nine thousand times. A door in the Tree has a *number*. The year it opens on. Yours says 1,024. The islands\' says 0.', n: 'aegis_e2' },
  aegis_e2: { s: 'aegis', t: 'His door had no number. My makers gave my clock five digits. It stops at 99,999. After that I can only say: *after*. He came from behind the last year. And he went back there, with the Heart in his arms.', c: [{ t: 'How do you open a door with no number?', n: 'aegis_e3' }] },
  aegis_e3: { s: 'aegis', t: 'Not by force. I tried force. But a door in the Tree is a kind of memory. It opens for whoever it knows. It would open for something that was *his*, once. Before the crown.', n: 'aegis_e4' },
  aegis_e4: { s: 'aegis', t: 'There was one thing on him that was not black. Here, across his brow: a strip of *blue cloth*, torn. He put his hand on it when he thought nobody was looking. I do not believe he remembered what it was.', c: [{ t: '*(Look at the ribbon round your wrist.)*', n: 'aegis_e5', if: g => !!F(g).orinRibbon }, { t: 'If it is torn... then somebody has the *other half*.', n: 'aegis_e6', if: g => !F(g).orinRibbon }] },
  aegis_e5: { s: 'aegis', t: '...Yes. *(Something inside her hums, very low.)* The edges are the same. Hold it up to the Green Door at the foot of *your* Tree. And walk in the way you walked onto my field: as if nobody had told you that it could not be done.', do: g => Q(g).advance('lastdoor', 'ask') },
  aegis_e6: { s: 'aegis', t: 'That is what I have come to think. Find out who he was, before he was that. The first Keepers of the Tree wrote everything down. If anybody knew his name, they did.', do: g => Q(g).advance('lastdoor', 'ask') },
  // ---------- the three pages ----------
  page_moss_0: { t: '*"Mossbrook. A Tuesday.* Oswin has dropped the flour. In one second somebody will be very cross. *I stopped it before that."*', n: 'page_moss_1' },
  page_moss_1: { s: 'me', t: 'That\'s *home*. That\'s everybody. And they\'ve been looking at one sack of flour for nine thousand years. ...You never even found out what happened.', c: [go('moss'), stay] },
  page_kite_0: { t: '*"Aerie. The day I laughed until I fell over.* I can\'t remember why. I look and I look, *and I can\'t remember."*', n: 'page_kite_1' },
  page_kite_1: { s: 'me', t: 'Of course you can\'t. You stopped it one second *before* the funny part. The kite is still up there. The hat is still up there. Nobody\'s laughing yet.', c: [go('kite'), stay] },
  page_rain_0: { t: '*"Neon City. The last rain.* She has asked him. I stopped it before he answered. *It could have been no."*', n: 'page_rain_1' },
  page_rain_1: { s: 'me', t: 'Every drop is just hanging there. And she\'s still holding her breath. *(You find that you are, too.)* ...It could have been *yes*.', c: [go('rain'), stay] },
  page_moss_e: { t: 'The page is empty now. Somebody has left a floury handprint on it.' }, page_kite_e: { t: 'The page is empty now. A straw has blown in between the lines.' }, page_rain_e: { t: 'The page is empty now, and a little wet.' },
  // ---------- beside the Door ----------
  endlog_0: { t: g => S(g).done ? 'The last line is in somebody else\'s hand, or in his own, from a long time ago. *"Evening 1. The sun went down. I watched it. It was all right."*' : letGo(g) ? '*"Evening 3,287,252. Somebody is walking on the water. Somebody is laughing. I had forgotten that it was so loud."*' : '*"Evening 3,287,250. Nobody has come through the Door. Good.* Evening 3,287,251. Nobody has come through the Door."', n: 'endlog_1' },
  endlog_1: { if: g => !S(g).done && !letGo(g), else: 'endlog_1b', s: 'me', t: 'There isn\'t a *"Good"* after the last one.' },
  endlog_1b: { t: g => S(g).done ? 'Under it there is a very small drawing of a kite.' : 'There is a cup of tea beside it. The steam has begun to move.' },
  endempty_0: { t: 'A stone like all the others, but there is nothing on it. The card says: *"One goodbye. I never said it, so there is nothing here."*', n: 'endempty_1' },
  endempty_1: { s: 'me', t: g => { const n = keptGone(g); return n ? `The dust has a shape in it. Something folded has lain here, small as a hand. Somebody took it away. ...*(${n} of his twelve things have been let go.)*` : 'The dust has a shape in it. Something folded has lain here, small as a hand. Somebody took it away again.'; } },
  endempty_gone: { t: 'There is nothing on the stone. This time that is all right. Somebody has turned the card over, and written on the back: *"Sent."*' },
  // ---------- the goodbye he never sent ----------
  endbird_0: { t: 'A bird, folded out of a page. It wasn\'t here before. The paper is soft from being opened and closed again, many, many times.', c: [{ t: 'Unfold it.', n: 'endbird_1' }, { t: 'It isn\'t mine. Not yet.' }] },
  endbird_1: { t: '*"Maelis. Tobb. Ferrow. Sanna. Ilk. Wyn.* You all said \'see you tomorrow\', and I said it back. And every time, I knew. I should have said the other thing. *I was afraid that if I said it, it would be true."*', n: 'endbird_2' },
  endbird_2: { t: '*"So I say it here, where nobody comes. Goodbye. Thank you for all of it. It was the best thing that ever happened to anybody. — Orin."*', n: 'endbird_3' },
  endbird_3: { s: 'me', t: 'You folded it into a bird. And then you never let it *fly*.', c: [{ t: '*Throw it.*', do: g => { const k = K(g); if (k) k.throwBird = true; } }] },
  // ---------- in the heap of his cloak ----------
  endorin_0: { t: 'Is it still there? *The sun?* ...I do not like to look.', c: [{ t: 'It hasn\'t moved.', n: 'endorin_1' }, { t: 'Are you angry with me?', n: 'endorin_2' }, { t: 'You look so tired.', n: 'endorin_3' }, { t: 'I\'ll be right here.' }] },
  endorin_1: { t: 'No. It would not. *I told it not to.* ...Go on, then. The page. I will keep my eyes shut.' },
  endorin_2: { t: 'With *you*? You let the flour fall. And the hat. And you let her hear him say *yes*. I sat up here and I listened to all of it. ...Nobody has laughed like that here for nine thousand years.' },
  endorin_3: { t: 'Three million, two hundred and eighty-seven thousand, two hundred and fifty-two evenings. *It was always the same one.* I know every leaf of it by name. ...I would have liked to know one *morning*.' }
});
Object.assign(TALK, {
  page_moss: g => S(g).moss ? 'page_moss_e' : 'page_moss_0', page_kite: g => S(g).kite ? 'page_kite_e' : 'page_kite_0', page_rain: g => S(g).rain ? 'page_rain_e' : 'page_rain_0',
  endlog: () => 'endlog_0', endempty: g => S(g).bird ? 'endempty_gone' : 'endempty_0', endbird: () => 'endbird_0', endorin: () => 'endorin_0'
});
export function hookEndTalk() {
  if (TALK._end) return; TALK._end = () => null; const aegis = TALK.aegis;
  TALK.aegis = g => { const id = aegis(g); return id === 'aegis_idle' && Q(g).on('lastdoor', 'ask') ? 'aegis_e0' : id; };
  // (sent to Rowan and to young Orin: that comes first, whatever else they have on their minds)
  const rowan = TALK.rowan, orin = TALK.orin;
  TALK.rowan = g => Q(g).on('lastdoor', 'rowan') && F(g).vaultEye && !F(g).rowanVault ? 'rowan_v0' : rowan(g);
  TALK.orin = g => Q(g).on('lastdoor', 'orin') && F(g).vaultEye && !F(g).orinRibbon ? 'orin_v0' : orin(g);
}

// ---------- the quests ----------
const vaultWhere = g => { const st = QUESTS.vault.steps, q = g.prog.quests.vault, s = st[q && !q.done ? Math.min(q.step, 2) : vaultReady(g) ? 1 : 0]; return s && s.where ? s.where(g) : null; };
const atDoor = g => { const D = g.era.portal, p = g.player.pos; return !!D && g.era.id === 'forest' && g.state === 'play' && !g.director && !g.player.ride && g.player.ground && !g.player.inCombat && Math.hypot(p.x - D.x, p.z - D.z) < 13; };
QUESTS.aegis.next = 'lastdoor';
Object.assign(QUESTS, {
  lastdoor: { kind: 'main', era: 'city', title: 'Behind the Last Year', desc: 'The Dark King came out of the Time Tree through a door with no number on it, and went back the same way with the Heart in his arms. Somewhere behind the last year of all there must be a place where he lives.',
    steps: [
      { id: 'ask', text: 'Ask *AEGIS* where the Dark King went', where: g => g.boss && g.boss.pos && F(g).aegis ? [g.boss.pos.x, g.boss.pos.z, 9.5] : null },
      { id: 'keepers', era: 'any', text: g => F(g).vaultOpen ? 'Look at the last painting in the *Keepers\' hall*, in the *Ruins of Aldermoor*' : vaultReady(g) ? 'All thirteen gems are burning. Open the *Keepers\' Door* in the *Ruins of Aldermoor*' : `Wake the thirteen gems of the *Keepers' Door*: *Windharps* ${harpsLit(g)}/5 · *Heartline Relays* ${relaysLit(g)}/8`, where: g => vaultReady(g) && g.era.id !== 'forest' ? portalAt(g) : vaultWhere(g), check: g => !!F(g).vaultEye },
      { id: 'rowan', era: 'forest', text: 'Tell *Elder Rowan* what you saw in the last painting', where: npc('rowan'), check: g => !!F(g).rowanVault },
      { id: 'orin', era: 'sky', text: 'Find young *Orin* in Year 0. He is still wearing his whole blue ribbon', where: npc('orin'), check: g => !!F(g).orinRibbon },
      { id: 'door', era: 'forest', text: 'Bring *Orin\'s Ribbon* to the *Green Door* by the Time Tree', where: portalAt, check: g => { if (F(g).lastOpen) return true; if (F(g).orinRibbon && atDoor(g)) lastDoorFilm(g); return false; } },
      { id: 'go', era: 'any', text: 'Step through the *Green Door*, to *the Last Evening* (E)', where: portalAt, check: g => !!F(g).endVisited }
    ], reward: { amber: 250, items: { dew: 3 } }, next: 'evening' },
  evening: { kind: 'main', era: 'end', title: 'The Last Evening', desc: 'A sea like a mirror, and a sun that never sets. He stopped everything here one breath before it could be over, and wrote it all down. Three walls of his pages stand round the Time Tree, and each of them is held up by a moment he will not let go.',
    steps: [
      { id: 'keep', text: g => `Read his page at each of the three kept moments, and *let it go* (${letGo(g)}/3)`, where: g => { const k = K(g); return k ? k.nextDesk() : null; }, check: g => letGo(g) >= 3 },
      { id: 'king', text: g => !F(g).kingMet ? 'The last wall is gone. Walk to the *Court of the Clock* under the Tree' : g.boss && g.boss.awake ? 'Take back the *Heart* from the *Dark King*' : 'He is still holding the *Heart*. Go back to the *Court of the Clock*', where: g => g.era.court && !(g.boss && g.boss.awake) ? [g.era.court.x, g.era.court.z, 9] : null, check: g => !!F(g).kingDown },
      { id: 'heart', text: g => S(g).small ? 'There is one page left in his book. *Turn it*' : 'He won\'t let go of the Heart. *Show him the ribbon*', where: g => { const B = g.boss; return !B || !B.pos ? null : S(g).small && B.fallen ? [B.fallen.x, B.fallen.z, 3.4] : [B.pos.x, B.pos.z, 6]; }, check: g => !!S(g).done }
    ], reward: { amber: 1000, items: { dew: 5 } } },
  everything: { kind: 'side', era: 'end', title: 'One of Everything', desc: 'He kept one of everything, so that nothing would be lost: an apple, a birthday, a dog. Twelve things on twelve stones, each stopped in the middle. They have been waiting a very long time to be over.',
    steps: [
      { id: 'all', text: g => `Let go of the things he kept (${keptGone(g)}/12)`, where: g => { const k = K(g); return k ? k.nextThing() : null; }, check: g => keptGone(g) >= 12 },
      { id: 'bird', text: 'Something has been laid on the *empty stone* beside the Last Door', where: g => { const k = K(g); return k ? k.emptyAt() : null; }, check: g => !!S(g).bird }
    ], reward: { amber: 500, items: { dew: 3, keptpage: 6 } } }
});

// where Sprig's half of the ribbon is drawn to: towards its other half. Once the Dark King has been heard of it reaches for
// the Green Door by the Time Tree, and at the end of time for the one who wears it (called twice a second)
export function ribbonPull(g) {
  const F0 = g.prog.flags, E = g.era, p = g.player.pos; if (!F0.orinRibbon || (g.prog.end && g.prog.end.done)) return null;
  if (E.id === 'end') { const b = g.boss && g.boss.brow, q = b || HOLLOW, d = Math.hypot(q.x - p.x, q.z - p.z); return { p: q, k: lerp(0.95, 0.42, smooth(20, 420, d)) }; }
  const D = E.portal; if (!D || !(F0.lastOpen || g.quests.state('lastdoor') !== -1)) return null; const d = Math.hypot(D.x - p.x, D.z - p.z); return d < 90 ? { p: D.centre, k: smooth(90, 16, d) * 0.9 } : null;
}
