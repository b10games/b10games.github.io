// The Keepers' Door: the words. What the door, the Singing Stones, the names and the four paintings say, the
// quest that leads there, what Elder Rowan knows about it, and what Orin (still a boy, in Year 0) answers when
// Sprig has seen how his story ends. The place itself is world/keepers.js, the films are in vault.js.
import { NAMES, LINES, TALK } from './story.js';
import { QUESTS } from './quests.js';
import { ITEMS } from './items.js';
import { HARP_IDS, HARP_INFO } from './harps.js';
import { RELAY_IDS } from '../world/city_relays.js';

const Q = g => g.quests, F = g => g.prog.flags;
export const harpsLit = g => HARP_IDS.filter(id => g.prog.harps && g.prog.harps[id]).length;
export const relaysLit = g => RELAY_IDS.filter(id => g.prog.relays && g.prog.relays[id]).length;
export const vaultReady = g => harpsLit(g) + relaysLit(g) >= HARP_IDS.length + RELAY_IDS.length;
export const muralsSeen = g => [1, 2, 3, 4].filter(k => F(g)['mural' + k]).length;
const site = g => g.threads && g.threads.vault && g.threads.vault.site;
const stoneName = (id) => HARP_INFO[id].name.replace(/^The /, '').replace(/ Harp$/, '') + ' Stone';
export { stoneName };

ITEMS.ribbon = { name: 'Orin\'s Ribbon', cat: 'quest', icon: 'ribbon', color: '#6fb4ff', desc: 'Half of a blue ribbon. Orin tore it in two in Year 0 and tied this half round your wrist: "Now you can\'t forget I said it. And if I ever do, you show me."' };

Object.assign(NAMES, {
  keepdoor: { name: 'The Keepers\' Door', title: 'Ruins of Aldermoor', color: '#ffe0a0' },
  keepstone: { name: 'Singing Stone', title: 'Ruins of Aldermoor', color: '#bfeeff' },
  keepnames: { name: 'The Step', title: 'The Keepers\' hall', color: '#e8dcc0' },
  mural1: { name: 'The First Day', title: 'A painting', color: '#ffe0a0' }, mural2: { name: 'The Seven Keepers', title: 'A painting', color: '#ffe0a0' },
  mural3: { name: 'The Years', title: 'A painting', color: '#ffc890' }, mural4: { name: 'The Last Picture', title: 'Painted over in black', color: '#c79aff' }
});

const count = (g) => { const h = harpsLit(g), r = relaysLit(g); return h + r === 0 ? 'All of them are dark.' : h + r === 13 ? '*All thirteen are burning.*' : `*${h + r} of them ${h + r === 1 ? 'is' : 'are'} lit:* ${h} of the five, ${r} of the eight.`; };
Object.assign(LINES, {
  // ---------- the door ----------
  keepdoor_0: { t: g => 'A door of grey stone with a tree carved on it. No handle, no lock. Thirteen gems are set round the tree: five above its branches, eight among its roots. ' + count(g), n: 'keepdoor_1' },
  keepdoor_1: { t: g => harpsLit(g) + relaysLit(g) >= 13 ? 'The stone is warm. Something behind it has begun to turn.' : 'The five are cut like little harps. The eight are cut like... lamps? And over the arch, worn almost smooth: *"Closed for a day that has not come yet. The Keepers of the Tree."*', do: g => { Q(g).start('vault'); }, c: [{ t: 'Where would I find five harps?', n: 'keepdoor_h', if: g => harpsLit(g) < 5 }, { t: 'What are the eight roots?', n: 'keepdoor_r', if: g => relaysLit(g) < 8 }, { t: 'Leave it for now.', if: g => harpsLit(g) + relaysLit(g) < 13 }] },
  keepdoor_h: { t: g => F(g).skyVisited ? 'Five tall stones ring the tower, and each has a harp cut into it. *Windharps*, like the ones that hold the Sky Isles together. When one of them sings in *Year 0*, its stone here must hear it.' : 'Five tall stones ring the tower, and each has a harp cut into it. You have never seen harps like that. Not in this age.' },
  keepdoor_r: { t: g => F(g).cityVisited ? 'Eight dead roots run out from under the tower, thick as your leg and hard as glass. The *Heartline*. In *Neon City* its light runs through eight Relays... but the Tree\'s roots go through every age at once.' : 'Eight dead roots run out from under the tower, thick as your leg and hard as glass. You put a hand on one. It is waiting for something. Something that has not been built yet.' },
  // ---------- the Singing Stones ----------
  keepstone_0: { t: (g) => { const s = site(g), st = s && s.stones[g.threads.vault.stoneI]; if (!st) return '...'; const nm = HARP_INFO[st.id].name.replace(/^The/, 'the'); return st.lit ? `The harp cut in the stone is shining, and the stone *hums* under your hand. A thousand years ago, high above here, *${nm}* is singing.` : `A tall stone with a harp cut into it. You put your ear against it. Nothing. It is a stone that has forgotten its song: the song of *${nm}*.`; } },
  // ---------- inside ----------
  keepnames_0: { t: 'Names, cut into the step: *Maelis. Tobb. Ferrow. Sanna. Ilk. Wyn.* Each has a line through it, and beside it a number: how old they were.', n: 'keepnames_1' },
  keepnames_1: { t: 'The seventh name has no line and no number. *Orin.*' },
  mural1_0: { if: g => !!F(g).oakPlanted, else: 'mural1_0b', do: g => { F(g).mural1 = 1; }, t: 'A boy with a blue ribbon kneels in a ring of seven stones, and an acorn shines between his hands. Somebody kneels beside him. Somebody small and green, with two leaves on their head.', n: 'mural1_1' },
  mural1_1: { s: 'me', t: 'That\'s... that\'s *me*. He painted me.' },
  mural1_0b: { do: g => { F(g).mural1 = 1; }, t: 'A boy with a blue ribbon kneels in a ring of seven stones, and an acorn shines between his hands. Beside him the painter has left an empty place: only an outline, as if somebody *should* have been there.' },
  mural2_0: { do: g => { F(g).mural2 = 1; }, t: 'The boy is grown up. He holds the *Heart* of the Time Tree in both hands, and six friends stand round him with their arms in the air. You can almost hear them cheering.', n: 'mural2_1' },
  mural2_1: { t: 'Underneath, somebody wrote *"We will keep it until the end."* Later, somebody scratched out the last word. Deep.' },
  mural3_0: { do: g => { F(g).mural3 = 1; }, t: 'The same place, in autumn. He is old now, and his beard is white. Where his six friends stood there are only outlines. Their robes hang in the branches.', n: 'mural3_1' },
  mural3_1: { t: 'He holds the light very close, with both arms, as if somebody might come and take that too.' },
  mural4_0: { do: g => { F(g).mural4 = 1; }, t: 'This one has been painted over in black, in great furious strokes. Where the black has cracked, something looks out: a crown like broken branches. One violet eye. A hand, closed round a golden light.', n: 'mural4_1' },
  mural4_1: { t: 'And across his brow, a strip of *blue ribbon*. Words are scratched into the wall below: *"If it cannot end, it cannot be lost. — O."*', c: [{ t: 'That ribbon. That\'s *Orin\'s* ribbon.', n: 'mural4_2', if: g => !!F(g).metOrin }, { t: 'O. Who is O?', n: 'mural4_2b' }], after: g => { g.threads.vault.want = 'eye'; } },
  mural4_2: { s: 'me', t: g => 'A boy who was afraid of endings. Who wrote everything down so nothing would ever be gone... No. *No.* ' + (F(g).orinOakTold ? 'He laughed so hard about the oak.' : 'He was counting *clouds*.') + ' It can\'t be him.', after: g => { g.threads.vault.want = 'eye'; } },
  mural4_2b: { s: 'me', t: 'You were happy once. You had six friends, and a ribbon. ...What happened to you?', after: g => { g.threads.vault.want = 'eye'; } },
  // ---------- Elder Rowan, afterwards ----------
  rowan_v0: { t: 'You opened the *Keepers\' Door*. ...No, don\'t say anything yet. I can see it in your face. What was behind it?', c: [{ t: 'Paintings. A boy with a blue ribbon, who grew old.', n: 'rowan_v1' }, { t: 'The Dark King. He had a *name*.', n: 'rowan_v1' }] },
  rowan_v1: { t: 'I told you a story once, about a bean who wanted to stop time, so that nothing he loved could ever end. "Only a story", I said. *(Rowan looks at the Heartling for a long while.)* It was easier to say.', n: 'rowan_v2' },
  rowan_v2: { t: 'There is a verse we never sing for the little ones. *"Six he laid beneath the leaves, and would not lay the seventh."* The seventh was the Tree, Sprig. The Heart had shown him how the last day ends. And he could not say goodbye one more time.', c: [{ t: 'So the Dark King is *Orin*. The first Keeper.', n: 'rowan_v3' }, { t: 'He isn\'t a monster. He\'s *sad*.', n: 'rowan_v3' }] },
  rowan_v3: { t: 'Then you know something about him that he has forgotten himself. Keep it safe, little sprout. A blade may open the way to him. It will not bring him back.', do: g => { F(g).rowanVault = 1; } },
  // ---------- Orin, the boy, afterwards ----------
  orin_v0: { t: 'Sprig? Why are you looking at me like that? Have I got ink on my nose?', c: [{ t: 'I saw a painting of you, in my time.', n: 'orin_v1' }, { t: 'What would you do if all your friends were gone?', n: 'orin_v2' }] },
  orin_v1: { t: 'Of *me*? Was I a good Keeper? Did I look happy?', c: [{ t: 'In the first one you did.', n: 'orin_v1b' }, { t: 'You were holding on very hard.', n: 'orin_v1b' }] },
  orin_v1b: { t: '...Oh. *(He winds the end of his blue ribbon round and round his finger.)* I do that, don\'t I. I tie things down, so they can\'t float away.', n: 'orin_v3' },
  orin_v2: { t: 'That\'s a horrible question. *(He thinks about it anyway. Of course he does.)* I\'d write down everything they ever said. And then I\'d hold on to whatever was left. As hard as I could.', n: 'orin_v3' },
  orin_v3: { t: '...You\'re doing that face again.', c: [{ t: 'Promise me something. When it hurts, don\'t hold on all alone.', n: 'orin_v4' }] },
  orin_v4: { t: 'That\'s a strange thing to promise. ...All right. *(He pulls off his blue ribbon, tears it in two, and ties one half round your wrist.)* There. Now you can\'t forget I said it. And if I ever do, you show me.', do: g => { if (!F(g).orinRibbon) { F(g).orinRibbon = 1; g.prog.items.ribbon = 1; g.hud.item('ribbon', 1); g.bus.emit('acornGive'); if (g.save) g.save(); } } }
});

Object.assign(TALK, {
  keepdoor: () => 'keepdoor_0', keepstone: () => 'keepstone_0', keepnames: () => 'keepnames_0',
  mural1: () => 'mural1_0', mural2: () => 'mural2_0', mural3: () => 'mural3_0', mural4: () => 'mural4_0'
});
// Rowan and young Orin have something new to say once the last painting has been seen (called when the game is
// ready, so everybody's own lines are in the list by then)
export function hookTalk() {
  if (TALK._vault) return; TALK._vault = () => null;
  const rowan = TALK.rowan, orin = TALK.orin;
  TALK.rowan = g => { const id = rowan(g); return id === 'rowan_idle' && F(g).vaultEye && !F(g).rowanVault ? 'rowan_v0' : id; };
  TALK.orin = g => { const id = orin(g); return id === 'orin_idle' && F(g).vaultEye && !F(g).orinRibbon ? 'orin_v0' : id; };
}

// where to go next to wake the door: its own place in the forest, or the nearest harp or relay still silent
function sleeper(g) {
  const E = g.era, p = g.player.pos, list = E.id === 'sky' ? [E.harps, HARP_IDS, g.prog.harps, 8] : E.id === 'city' ? [E.relays, RELAY_IDS, g.prog.relays, 11] : null;
  if (!list || !list[0]) return null; let best = null, bd = 1e9;
  for (const id of list[1]) { const h = list[0][id]; if (!h || (list[2] && list[2][id])) continue; const d = Math.hypot(h.x - p.x, h.z - p.z); if (d < bd) { bd = d; best = [h.x, h.z, h.gy + list[3]]; } }
  return best;
}
const doorAt = g => { const s = site(g); return s && g.era.id === 'forest' ? [s.doorPos.x, s.doorPos.z, s.gy + 6.4] : null; };
// (outside: the door; in front of the open door: a few steps into the hall)
const stepIn = (g, s, p) => { const D = s.doorPos, dx = s.x - D.x, dz = s.z - D.z, d = Math.hypot(dx, dz) || 1; return F(g).vaultOpen && Math.hypot(p.x - D.x, p.z - D.z) < 7 ? [s.x - dx / d * 3.4, s.z - dz / d * 3.4, s.gy + 4.2] : doorAt(g); };
const muralAt = g => { const s = site(g), p = g.player.pos; if (!s || g.era.id !== 'forest') return null; if (!s.inside(p)) return stepIn(g, s, p); let best = null, bd = 1e9; for (const M of s.murals) { if (F(g)[M.id]) continue; const d = Math.hypot(M.pos.x - p.x, M.pos.z - p.z); if (d < bd) { bd = d; best = [M.pos.x, M.pos.z, M.pos.y + 0.6]; } } return best; };
Object.assign(QUESTS, {
  vault: { kind: 'thread', era: 'forest', title: 'The Keepers\' Door', desc: 'The old tower in the Ruins of Aldermoor has a door with no handle and thirteen gems. Five standing stones ring it, each with a harp cut into it, and eight dead roots run out from under it. The first Keepers closed it for a day that had not come yet.',
    steps: [
      { id: 'wake', era: 'any', text: g => `Wake the thirteen gems: *Windharps* in the *Sky Isles* ${harpsLit(g)}/5 · *Heartline Relays* in *Neon City* ${relaysLit(g)}/8`, where: sleeper, check: vaultReady },
      { id: 'open', text: 'All thirteen gems must be burning. Go back to the *Keepers\' Door* in the *Ruins of Aldermoor*', where: doorAt, check: g => !!F(g).vaultOpen },
      { id: 'murals', text: g => `Look at the four paintings in the Keepers' hall (${muralsSeen(g)}/4)`, where: muralAt, check: g => muralsSeen(g) >= 4 && !!F(g).vaultEye }
    ], reward: { amber: 300, items: { dew: 3 } } }
});
