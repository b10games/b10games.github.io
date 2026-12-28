# KNUCKLEBEANS - maps

Read `STYLE.md` first (the look and the three bans), then this file, then the chapters of `SPEC.md` that belong to your job.

A **map** is a whole run with its own story: four regions one after the other, a boss at the end of each, its own enemies, light, music and sounds. The time line, the weapons and the upgrades are the same everywhere (`SPEC.md` 2).

| | id | Name | In one line |
|---|---|---|---|
| 1 | `climb` | KING'S CLIMB | up the mountain to the Unfinished King (`SPEC.md` 1, 7, 8) |
| 2 | `tangle` | TANGLEWILD | a magic forest that grew over everything, up to the crown of the world tree |
| 3 | `court` | THE DROWNED COURT | down into the sea, to a court that never left its castle |
| 4 | `ember` | EMBERWORKS | up a volcano that somebody turned into a machine, and down into its fire |
| 5 | `neon` | NEON HEIGHTS | up through a city that never goes dark, to the one who runs it |

All of them are in the land of Facet, and everything that attacks is a Carving: angular, cut, and it **shatters** when it is beaten. Beans are the only round things.

## 1. The files of a map
| Files | What | Whose |
|---|---|---|
| `js/maps/<map>.js` | the data of the map (chapter 2) | the director; the world owner may change `bounds`, `moods`, `deck`, `sign`, `hill`, `sky`, `entry`, `boss`, `lobby` |
| `blender/world_<region>.py` -> `assets/world_<region>.glb`, `js/world/<region>.js` | the four regions | world |
| `blender/props_<map>.py` -> `assets/props_<map>.glb` | things that stand there many times | world |
| `blender/far_<map>.py` -> `assets/far_<map>.glb` | what is seen far away | world |
| `js/world/maps/<map>.js` | what only this map can do (chapter 3) | world |
| `js/game/bosses/<id>.js`, `blender/boss_<id>.py`, `assets/b_<id>*.glb` | a boss (`SPEC.md` 4.4) | its owner |
| `blender/far_<last boss>.py` -> `assets/far_<last boss>.glb` | the last boss as a giant far away (chapter 5) | owner of the last boss |
| `js/game/foes/<id>.js`, `blender/foe_<id>.py`, `assets/f_<id>.glb` | an enemy (`SPEC.md` 4.3; chapter 6) | its owner |
| `js/audio/tunes/<map>.js` | the ten tunes of the map | music |

A map that is not finished is not in `MAPS` (`js/maps/index.js`); every tool opens it with `--map <id>`. Things that are still missing (a boss, an enemy, a tune, the far figure) are left out with a warning; the four regions and the props file must be there.

## 2. `js/maps/<map>.js`
`at` = middle of a region in the world (x, y, z; **-z is ahead, +x is right**, in Blender: y = -z), `entry` / `boss` = x and z from there · `bridges` are found by themselves from region to region, 48 m from both middles, `bow` = how far they bend, `half` = half their width ·
`seat` = where the last boss sits or stands (`place: 'throne'`) · `lobby` = place and turn of the lobby isle: from there the camera looks at region 1 · `bounds` = the floor that is computed (all regions + 72 m) ·
`sign` = light and dark colour of the name on the first screen of a region, `hill` = the hill on the result screen (light, dark, height) · `deck` = the stones of the bridge **into** this region: three tones on top, side, below, rail, and the flash when a piece locks ·
`moods` = light and air of the regions, like `MOODS` in `js/core/palette.js` · `menu` = `[enemy, how often, seconds after the region began]`, `beside` = who comes during the boss, `swarm`, `champ` · `words` = what the run says.

`sky` (a part that is missing is not made): `figure` (chapter 5) · `far` = own file with far models · `sea` = colours of the sea of clouds 31 m below, one per region · `clouds` = haze of the clouds per region (0 clear, 1 gone) · `stars`, `aurora` = strength per region ·
`moon` = region from which it rises · `birds` · `air` = what floats around the player per region: `{ c: [two colours], s: size, v: [m/s], w: how much it wavers, k: brightness, shape: 'leaf' | 'spark' | 'bubble' | 'streak' (rain), blink: speed, a: alpha, n: how many (0..1), own: 1 = not coloured by the sun }`.

## 3. World
**Region script**: read `blender/world_gorge.py` (best example), `blender/world_kit.py`, `blender/world_props.py`. One script per region, the props of the map in one library:
```python
# blender/props_tangle.py
from world_props import *            # all helpers of the first map (tones, tier, tuft, ...)
OWN = { 'puff_a': lambda: puff('a'), ... }
if __name__ == '__main__': props(OWN, 'props_tangle')
# blender/world_puffcap.py
from props_tangle import *
P = Region(seed, [(OUT, height), (BACK, height)], 46, dents=(...), lib=OWN)     # directions of the bridges in degrees from north to the east: table below
```
| Region | ways | | Region | ways | | Region | ways | | Region | ways |
|---|---|---|---|---|---|---|---|---|---|---|
| puffcap | out -22.5 | | coral | out 24.2 | | cinder | out -25.9 | | backstreet | out 27.6 |
| lantern | back 157.5, out 28.2 | | kelp | back -155.8, out -26.6 | | foundry | back 154.1, out 11.5 | | arcade | back -152.4, out -11.5 |
| thornwater | back -151.8, out -9.1 | | wreck | back 153.4, out 11.5 | | dragonbone | back -168.5, out 30.3 | | skyway | back 168.5, out -29.3 |
| heartwood | back 170.9 | | abyss | back -168.5 | | crucible | back -149.7 | | zero | back 150.7 |

Mesh names and prop names decide how things behave: see the top of `js/world/region.js` (`floor*` can be walked on, `water*` flows, `floor_ice` mirrors, `moving: { mesh: { at, spin, bob, swing } }` in the data file, `tree_* pine_* sway_*` move in the wind, `*_b *_c` cast no shadow).
Own code: `js/world/maps/<map>.js`, hooks at the top of `js/world/land.js` (own materials, moving things, light shafts, traffic, a bubble around the lobby isle). Use `mat({ key, patch })` from `js/world/mats.js`, `L.sky.quads(...)`, `L.sky.far()`; everything it adds goes into `r.group` or `L.group`.

**What every region needs**
1. **The arena**: 20 m around the boss spot is flat (the floor differs by less than 0.3 m) and empty, except for low grass; its floor has a beautiful drawn pattern (rays, rings, wedges; no grid of tiles, no dots). It belongs to the boss, who brings his own things (at most 19 m from the spot). Everything solid stands further out.
2. One **landmark** that you remember (10-20 m), one more surprise, a clear edge all around (the edge is where the floor ends or a wall begins), at the bridges open view and two gate posts (`P.gate`).
3. 8-14 solid obstacles between arena and edge, with at least 4 m between them, so that crowds of 80 enemies flow around. No dead ends, no pockets, no steps higher than 0.35 m, slopes below 0.4.
4. From the usual camera (7 m behind, 4 m above the bean) the bean must always be easy to see: floor calm and matte, beans are bright. Bright, warm floors swallow bright beans; so do glowing ones.
5. The whole view is composed: foreground (grass, stones), middle (landmarks), far (silhouettes in the haze). Look at it from the entry, from the bridge, from the arena and from the lobby.
6. In the **last region** the side of the seat is open: nothing higher than 2 m within 35 degrees of north, the edge of the floor is there, and behind it is empty space for the giant (up to 30 m tall, 45 m wide).
7. Budget: at most 60 000 triangles per region and about 60 draw calls in all; many small things = props (instanced). `scenery` is one mesh. Files: all of a map's world together at most 2.5 MB.

**Learned from the first map**: bean washed out on sunny ground -> darker, calmer floor · a cliff swallowed a gate post -> keep 3 m around the posts free · slopes at brooks too steep · straight shadows on a mirror floor are needed or everything floats · slow parts: many different meshes, so join what does not move.

**Test**: `tools/slot.sh node tools/worldtest.mjs --map tangle --only 1` (floor, ways, walkers, edge), `tools/slot.sh node tools/worldshot.mjs --map tangle --r 0 --set game --out X.jpg` (sets: game pano top bridge walk king lobby), `node tools/worldfind.mjs 0 tangle` (free places).

## 4. Bosses
`SPEC.md` 4.4 has everything a boss file can do. On top of that: `sounds: { cr_croak: [.6, S => {...}, { heavy: true }] }` (loudness, recipe for the `Sketch` of `js/audio/synth.js`, flags; helpers `boom rumble zap chain run chord` can be imported from `js/audio/sounds.js`; enemies may bring sounds too; prefix them with two letters of your boss) ·
`moods: { name: {...} }` = light that only this fight needs: `a.run.world.mood('name', 1.5)`; the light of the region comes back by itself when the boss is gone · `music: '<map>_boss1'` … (names in chapter 7).
Examples: `js/game/bosses/totempest.js` (parts that break, moves with data, openings), `prism.js` (things on the field that can be hit, copies), `king.js` (three forms, giant hands, films); their models in `blender/boss_*.py`.

**Rules for every boss**
1. **One trick**: something the players can *do* that opens him (it stands in the texts below). The trick is a help, never a must: whoever only hits him wins too, only slower. Teach it: the thing glows or moves when it can be used, a short `a.run.announce` is allowed the first time.
2. 6-9 attacks with clearly different answers (step aside, jump, run through, get behind, stand in the gap, hit something). Each one has a warning on the ground, a wind-up pose and a sound at least 0.7 s before it hurts. After heavy attacks he is open for 1.5-3 s.
3. **It gets harder**: two phases (`.66`, `.33`) for bosses 1-3, each with a new or sharper attack and something you can see; three forms for the last boss.
4. Life: region 1: `3800`, region 2 and 3: `5000`, last boss `4200 + 4600 + 3600` (the time of the run multiplies it). With our robot a fight should last 35-70 s, the last one 100-160 s; it should win about 6 of 10 against the last boss, 8 of 10 against the others. Normal hits take 12-22 % of a bean's life (100 at the start), nothing takes more than 35 %.
5. The body can be reached by people who punch: a boss that flies or is a giant comes down (or his hands do) at least every 8 s.
6. An **entrance** (3-5 s) that shows his character and a **farewell** (3-4 s) that is funny or touching, never gruesome. The last boss has a longer farewell that tells `words.endText` of the map file, and every last boss wears his **crown** (all others have none).
7. In a party the same thing happens on every machine: `c.rand()` / `a.rand()` and `data`, never `Math.random()`.
8. 4000-9000 triangles for the whole boss (last ones up to 14 000 over all forms), one skeleton per form. Not the same silhouette as any other boss.
9. His colours stand out from the floor of his region (moods and colours of the regions: `js/maps/<map>.js` and below). Danger red `#ff3b30` and orange `#ff8a3c` are for warnings.

**Test**: `tools/slot.sh node tools/film.mjs --boss bigcroak --do tongue --view game --out X.jpg` (works on any map, also before the world of the boss exists; with `--map tangle --region 0` in its own region), `node tools/balance.mjs --mode normal --runs 4 --weapon axes --form b,b1 --boss bigcroak --place 0 --level 6` (fights only; levels when he comes: 6, 11, 18, 21), `node tools/online.mjs --map tangle --test boss --boss bigcroak` (two players; needs the world, otherwise ask the director to run it later).
**Learned**: the last blow runs in slow motion when one plays alone, the camera of the film does not: keep `outro` and `cam` in step · bones that are mirrored need names that end in a letter before L/R (`arm2L` is not mirrored, `armbL` is) · `flash` on glowing faces washes colours out · hold openings long enough to walk there (2.5 s and more).

## 5. The last boss far away
From everywhere on the map he can be seen as a giant in the distance, and he moves when a boss falls: asleep, opens his eyes, lifts his head, stands up. `assets/far_<id>.glb`: a simple version of his first form (2000-3500 triangles, 8-14 bones) **in its real size and with the same origin as the boss model**, clips `sleep`, `eyes`, `head`, `stand` (loops of 5-6 s with a slow breath, all of them different poses),
and a second mesh called `<id>_eyes` that glows. Example: the first half of `blender/world_far.py`. In regions 1 and 2 he is shown several times bigger at `sky.figure.far` on top of the model `mount` from `far_<map>.glb` (its top is at the origin: he stands on it), later at his real place.
When the fight begins his boss file calls `a.run.world.king('gone')`.

## 6. Enemies
Per map four new ones (own model) and four **skins**: an old one in other colours, with its own name, numbers, sounds and at least one changed or new move:
```js
export default { id: 'thornroll', name: 'Thornroll', like: 'burrgle', skin: [['#old', '#new'], ...], hp: 34, attacks: { roll: {...} }, think(f, dt, H) {...} }
```
Everything that is not said is taken from the old one. `skin` recolours every face whose colour is near `#old` and keeps its shade; the colours stand in the model script of the old enemy. The new colours must fit the map and make the enemy look like somebody else.
Numbers of the same role as in the first map (`js/game/foes/*.js`): small swarm enemy 24 life, speed 4.6, cost 1 · small with a trick 26-34 life, cost 2 · middle 130-150, cost 4-6 · big 170-210, cost 6-7. Every enemy can be read from its silhouette in a crowd of 80, warns before it hits, and can be answered in one sentence.
Test: `tools/film.mjs --foe sporeling --do think --view game`, and a fight in a crowd.

## 7. Music and sound
`js/audio/tunes/<map>.js` exports `TRACKS` (and `INST`, `DRUMS` for own instruments): `<map>1` … `<map>4` (regions), `<map>_boss1`, `<map>_boss2`, `<map>_boss3`, `<map>_king1`, `<map>_king2`, `<map>_king3`. Written like the tracks in `js/audio/music.js`, with the same loudness. Every map has its own band:
- *Tanglewild*: wooden flute, kalimba and harp plucks, soft hand drums, choir like wind; the bosses with stomping drums and a growling reed. Playful, a little spooky, 6/8 allowed.
- *The Drowned Court*: glass harp, slow bells, a court harpsichord under water, deep sub notes; bosses: a sea shanty that lost its mind, then a waltz for the Empress.
- *Emberworks*: hammers on anvils as drums, low brass, marching 4/4, bellows as breath; the forge works in the rhythm.
- *Neon Heights*: synth bass, arpeggios, clap and hat, 100-128 bpm; `neon_boss2` is a dance track with exactly 128 bpm (the boss dances to it).

## 8. Choosing a map: the MAP button, the window and the wheel
- **MAP** (`js/ui/maps.js`, `mapButton`) is directly above PLAY / READY in the lobby and shows the picture and the name of the chosen map. It opens the window (`Maps`): one card per map with a clear picture, dark cards "Coming soon" for the maps in `SOON` (`js/maps/index.js`), **RANDOMIZE** last. Alone or as the leader of a party a click chooses; a guest only looks. The choice is `App.setMap(id)`: it is saved, told to the party (`info.map`), and `App.follow()` loads the map while the lobby stays usable and then moves the lobby there.
- **Pictures**: `assets/maps/<id>.webp` (800 x 520), taken in the real world of the map: `tools/slot.sh node tools/mappics.mjs <id>`; the camera stands in `VIEW` of that file. Make the picture again when the world of the map has changed.
- **RANDOMIZE** (`App.spin` -> `App.film`): the leader's machine draws the map and a seed and sends `{ t:'wheel', map, seed }`; everybody in the lobby sees the same film, `WheelFilm` in `js/world/wheel.js`. The bean of the leader rubs its gloves, jumps, hangs on a handle until the wheel gives way, is thrown around and lands next to its friends, who cheer (alone: nobody else is there). The map loads during the film. SKIP goes to the result, once more to the lobby. When the film ends the leader's machine chooses the map like a click would.
  - The wheel is real physics, calculated before the film begins (`spin(speed)`: angle and pointer 240 times a second, the time of every tick), so that all machines see the same and the sounds are exact. Which field is under the pointer is arranged by colouring the fields after that.
  - Times are the constants `RUB, GO, HANG, SLAM, FREE, DROP`; the tune `wheel` is written for them (the gallop begins when the wheel gives way), sounds are in `js/audio/show.js`.
  - Model: `blender/wheel.py` (stage, wheel, emblem `em_<map>` per map, audience), `blender/anim_wheel.py` (clips `wheel_*`). A new map needs its emblem there.
- **Tests**: `tools/slot.sh node tools/maptest.mjs [--shots dir]` clicks through everything in the real game · `node tools/online.mjs --map tangle --test map` (leader, guest, late guest) · `tools/uitest.mjs` · `tools/slot.sh node tools/wheelshot.mjs --friends 2 --map tangle --from 0 --every .5 --out X.jpg` (contact sheet of the film; `--times 0,.5,w-.1,w1`: w = the moment when it stops).

---
# TANGLEWILD (`tangle`)
**Story**: The King once threw a seed away because it was not straight. It fell into the valley and grew, crooked and happy, for a hundred years. Now it has a queen, and she has decided that nothing will ever be cut again: not trees, not stone, not beans. What stands still for too long is overgrown.
**Look**: lush, overgrown, magical. Teal-green and violet instead of meadow green, warm lights in cool shade, everything bigger than it should be. Mushrooms have layered caps, bands and gills (**no dots on them**). Beauty first: this is the map with the most plants.

| Region | light | ground | wood, stone | accents | glow |
|---|---|---|---|---|---|
| 1 Puffcap Glade | misty morning, mint sky | `#6fb58c` `#9ad6a0` `#4a8f78` | `#8a6a4e` `#5a4038` | caps coral `#ff7f6a` `#ffb08a`, cream `#fff0d6`, amber `#f0b04a` | mint `#9dffcf` |
| 2 Lantern Hollow | deep blue shade under old trees | `#2f6a70` `#3f8a86` `#1f4a5a` | `#3a3a5c` `#262648` | lanterns `#ffb64d` `#ff8a3c` | `#ffe2a6`, blue fungi `#5fd8ff` |
| 3 Thornwater Ruins | bright noon | `#7fb06a` `#4f8f5c` | `#e2d3a8` `#cdbd90` `#a08a66` | flowers magenta `#ff4fa0` `#ffa0cc`, yellow `#ffd84a` | `#ffe45c` |
| 4 Heartwood Crown | golden evening above the clouds | rings of wood `#d9a066` `#c98a55` `#a8643f` | bark `#6a3a34` `#4a2830` | leaves `#ff8a3c` `#ffb64a` `#d84a3c` | sap `#c8ff7a` |

1. **Puffcap Glade**: a clearing in the morning mist. Mushrooms 5-14 m tall with several caps one above the other, some of them houses (crooked door, warm window, chimney, tiny stairs). Landmark: a fallen hollow trunk, big enough to run through (6 m wide inside), shelf mushrooms on it like steps. A brook with flat stones, ferns, clover. Edge: roots as high as houses, grey-green trunks in the mist behind.
2. **Lantern Hollow**: the floor of an ancient forest where no sun comes. Trunks 4-6 m thick all around that go up out of sight; tree houses, rope bridges and hundreds of paper lanterns between them (up there, not in the way); a black pond that mirrors them; blue glowing fungi; landmark: a shrine with one giant stone lantern. The light is the point: cool dark, warm spots. The bean must still be easy to see.
3. **Thornwater Ruins**: terraces of an old temple in full sun, vines everywhere, three waterfalls from the rim into channels around the outside of the arena, flowers 3-5 m tall that slowly open and close, columns, broken statues of a woman with a flower instead of a face (that is she). Landmark: a temple gate with a tree growing through its middle.
4. **Heartwood Crown**: the top of the world tree. The floor is cut wood with growth rings (big calm bands), branches as thick as houses curve up around it like a crown, red and golden leaves in jagged clouds, glowing sap in the cracks, holes with clouds below. In the middle of the arena (the `seat`) stands the closed bud of the queen (radius 5 m; it comes from the owner of the boss).
Far away (`mount`: `worldtree`): the world tree, a trunk of twisted roots with a wide golden-red crown that is flat on top: there she sits.

**Bosses**
- **BIG CROAK, the Puffcap Toad** (`bigcroak`): an enormous, comfortable toad, 6 m wide and 5 m high, mushrooms and a small crooked mushroom house on his back, wide mouth, heavy eyelids. Lazy until he is hungry. Skin teal `#2f9a84` / `#57c79a`, belly cream, caps coral and violet, eyes amber; warts are flat facets, not bumps.
  *Tongue* straight out 14 m (whom it catches it pulls in, he chews and spits them out), *belly flop* on you with a ring to jump over, *croak* (three rings), *spore cough* (clouds that stay), *gulp* (sucks everything in; small enemies he swallows he spits back as shots), hops in a row when he is angry, double tongue.
  **Trick**: swollen puffballs grow in the arena. If his tongue hits one of them (stand behind it!), he swallows it, it bursts in his belly, he rolls on his back: belly open, damage x2, 4 s. In phase 3 the mushrooms on his back smoke and he calls sporelings.
- **LADY LANTERNWING** (`lanternwing`): a moth as elegant as a duchess, 12 m of wings like painted paper lanterns (frames deep blue `#2a3a8c`, panes amber to pink, softly glowing), fur collar in jagged layers, feather antennae, a mask for a face, body midnight violet. She hovers low (1.5 m) when she attacks.
  *Swoop* along a line, *dust* (a cone that makes you slow), *fans of light*, *lamp bombs*, *moon dance* (circles above, dust falls in marked circles), a cloak of fireflies that she throws one by one, calls leafwings.
  **Trick**: she cannot resist light. Four dead lanterns stand around the arena (hers, about 16 m from the middle). Hit one until it burns: she flies into it, bump, dazzled on the floor for 4 s; the lantern is dead for 25 s. In phase 2 she puts all lights out: the arena gets darker, only her wings and the lanterns glow.
- **SNAPTRIO** (`snaptrio`), "Three heads, one lunch": three flower heads on long necks out of one bulb. BITE (magenta: lunges and snaps), SPIT (yellow: seeds that become puddles), SING (blue-violet: rings and a song that pulls you closer). They argue with each other. Each head has its own life.
  *Snap* x3, *double bite* from two sides, *seed rain*, *song*, *whip* (a neck sweeps over the ground: jump), *roots* that burst out in lines, "dinner": all three at once.
  **Trick**: a beaten head droops and wakes up after 13 s. All three down at the same time: the bulb opens and its heart is free (x2.2) for 6 s. At half life the bulb tears itself out of the ground and *walks on its roots*.
- **MOTHER THORN, the Overgrown Queen** (`motherthorn`), last boss. *Form 1, the Bud*: a closed bud, 14 m tall, dark green with crimson petals, in the middle of the arena; four root arms around it (parts with life) slam, sweep, stab from below and grow walls of thorns; every broken arm opens the bud a little; all four: it springs open and she sits dazed inside.
  *Form 2, the Queen*: 9 m tall, pale birch wood, skirt of roots on which she glides, a wooden mask, crown of branches and flowers, braids of vines, two whips. Whip combos, thorn waves, a garden: seeds that become shooting bushes unless somebody tramples (hits) them, a cage of roots around one bean, petals that cut in spirals. *Form 3, Withered*: the leaves fall, dry gold cracks glow, light and fast: a fencer with one thorn arm, leaf storm, falling branches; her heart, a small crooked seed, glows in her chest.
  Farewell: she dries up and bows until only a very small, very crooked sprout is left. A bean waters it.

**Enemies**: **sporeling** (swarm; a walking mushroom that butts with its cap; when it breaks a small cloud slows whoever stands in it) · **nutcase** (an acorn with arms that throws nuts in an arc from far away and closes its cap like a helmet when you come near) · **vinelash** (a whip plant that stands still, lashes in a wide arc, dives and comes up elsewhere) · **mossback** (big beetle with moss and a little tree on its shell; charges; if it hits something it lies on its back, legs in the air).
Skins: **thornroll** (burrgle), **leafwing** (glazewing: a leaf that became a moth), **barkbrute** (grumpstump, darker, with fungi colours), **dewweaver** (frostweaver: silk and dew instead of ice).

---
# THE DROWNED COURT (`court`)
**Story**: The Empress was asked to move out before the sea came. She said that the sea could wait like everybody else. It did not. The castle sank, and the whole court went on as if nothing had happened: there are still balls, parades and audiences. Beans have not been announced.
**Look**: under water, and one must feel it at every moment: soft fog, light shafts, moving light patterns on the floor (caustics, drawn as sharp angular shapes), bubbles, shoals of fish, everything soft sways slowly. The way goes **down**: from bright turquoise to black-blue with living light. Beans walk normally; they have simply decided to breathe.

| Region | light | ground | stone | accents | glow |
|---|---|---|---|---|---|
| 1 Coral Gardens | bright turquoise, sun from above | sand `#f0dfb8` `#ffeccb` `#d9bf9a` | `#6a8fa0` `#3f6a84`, marble `#f4efe2` | coral `#ff7f9a` `#ffb06a` `#b06ad8` | aqua `#8ffff0` |
| 2 Kelp Cathedral | green shafts through windows | `#6f9a86` `#8fae9a` `#4f7a74` | `#a8c4a8` `#5f8a80` | kelp `#3f8a4a` `#7fb04a` `#c4c85a`, window panes in gem colours | `#e6ff9a` |
| 3 The Wreckyard | dark blue, ghost light | silt `#4a5f84` `#3a4a70` `#5f7898` | `#2c3f64` | wood `#6f5a58` `#8a6e60`, brass `#c9a35a` | ghost green `#9dffc0` |
| 4 The Abyss Throne | black-blue, living light | nacre `#b4aede` `#8a86c4` `#6a68ac` | `#2a2860` `#1c1a48` | gold `#f0c86a`, pearl `#ffe9f6` | cyan `#7ff6ff`, pink `#ff8fe0` |

1. **Coral Gardens**: the palace garden. Coral trees that branch at angles, hedges of coral cut into shapes (a swan, a crown), a dry marble fountain, giant shells, arches; landmark: a gate made of two halves of a giant shell. Looking up you see the shimmering surface far above.
2. **Kelp Cathedral**: a gothic hall without a roof: rows of pointed arches, a rose window 12 m wide whose panes glow and throw coloured light on the floor (landmark), a fallen bell, kelp as high as towers at the edges, rays that glide past.
3. **The Wreckyard**: ships that did not get past the court. A galleon broken in two (one can run through the hull), masts like dead trees, anchors with chains as thick as a bean, cannons, chests, ghost lanterns that swing. Dark, but readable.
4. **The Abyss Throne**: a round ballroom of mother-of-pearl at the edge of a trench, columns like curling tentacles, chandeliers of jellyfish, a floor with great rings and rays. The north side is open: there, behind the edge, stands the open shell in which the Empress sits (the shell belongs to the world, stands behind the edge around `seat`, and is 30 m wide).
Far away (`mount`: `pearl`): the drowned palace on its cliff, towers and the great shell on top. The lobby isle floats in a big bubble here (`lobby(L, on)`).

**Bosses**
- **SIR PINCHALOT, Knight of Three Houses** (`pinchalot`): a hermit crab who is a knight and lives in what he finds. Body orange-red with cream joints, one giant claw like a lance shield, one small quick one, eyes on stalks under a tiny helmet. Three shells = three ways to fight: the **stern of a galleon** (broadside: cannonballs in marked circles; ramming), a **castle tower** (arrow rain, drawbridge slam, hides inside and spins), a **treasure chest** (coins, the lid snaps, golden shine).
  **Trick**: a shell is a part with life. When it breaks he runs around naked and ashamed (damage x1.8, he covers himself with his claws) to the next shell that falls into the arena; hit that shell first and it rolls away: he stays naked longer. No shell left: he fights with his bare claws, fast and offended.
- **PUFFMAJOR BOOM** (`puffmajor`): a blowfish general with a sash, epaulettes and a baton, walking on his fins; yellow-green `#d8c84a` with a white belly and violet spines. When insulted he blows himself up from 3 m to 6 m and is a ball of spines.
  *Spine volley* in all directions (gaps), *bounce* x3, *water cannon* (line), *deep breath* (pulls), *parade*: three rows of nibblets swim across the arena, walk through the gaps; torpedo urchins.
  **Trick**: blown up he weighs nothing: hits push him like a ball. Five spiky coral pillars stand around the arena (his): push him into one, he pops, whistles through the air and lies flat for 4 s (x2). In the last phase he fills himself up with something that glows.
- **OLD GLOOM** (`oldgloom`): an anglerfish as long as a bus with far too many teeth and tiny, sad eyes. The light goes out (`moods`): only the lure on his forehead, his teeth and the eyes of the beans can be seen. Dark green-violet with pale belly; lure warm yellow.
  He swims through the dark around the arena and through the floor. *Bite* from the dark (the lure comes first), *false lures* (small jellies that look nearly the same and burst), *suction*, *tail sweep*, *flash*, *swarm of teeth*, *down the throat*: a long charge.
  **Trick**: only one light is his: it swings slowly like something on a rod, the false ones flicker. Hit the true one and he comes up howling, stunned 4 s, and the light is on again for a while. The arena must stay playable: warnings glow, every bean has a small light.
- **EMPRESS OCTAVIA** (`octavia`), last boss, an octopus in violet, wine red and pearl with a crown of coral and gold. *Form 1, Audience*: she does not get up. She sits in her shell behind the edge (20 m tall), eight arms come up all around the arena, each with something in it (sword, bell, anchor, mirror, chandelier, trident, fan, tea cup): every thing is another attack. Arms are parts; a beaten arm drops its thing, and hitting the fallen **bell** makes her cover her ears (open). Four arms down: she loses her patience.
  *Form 2, the Ball*: she steps down, 9 m tall, a dress of arms, veil, trident. She dances: waltz turns around the arena, trident combos, ink that hides the floor, a whirlpool in the middle, invites one bean to dance (grab: the others can free it). *Form 3, High Tide*: her body becomes glowing water: see-through, faster, splits into waves (jump), arms from every side.
  Farewell: she lays down the crown and gives back everything she ever took, one thing per arm. It takes all eight.

**Enemies**: **nibblet** (swarm; a little fish with a big jaw that swims at knee height and nips) · **clamjaw** (a clam that hops; closed nothing gets through, when it snaps its pearl is free: x2) · **jellybell** (drifting jellyfish like a glass bell; pulses a ring; gives others a bubble shield; break it first) · **dredger** (an old diving suit with a light inside and nobody in it; drags an anchor, wide slow swings, throws it and pulls you in).
Skins: **reefcrab** (scuttler), **urchin** (burrgle), **deepfin** (sandfin), **coralfist** (pricklefist).

---
# EMBERWORKS (`ember`)
**Story**: The King needed chisels. So somebody dug a forge into a volcano, and then a bigger one, until the mountain itself was the machine. The Forgemaster has made everything there is: swords, bells, dragons. He was never asked to stop, so he has not.
**Look**: black ash, glowing cracks, brass and green old copper; steam, sparks, big slow wheels. Dark with warm light, and always one cool colour against it (teal). Lava is bright, everything else is calm.

| Region | light | ground | rock, metal | accents | glow |
|---|---|---|---|---|---|
| 1 Cinder Slopes | late sun through smoke | ash `#5a4a58` `#6c5a66` `#4a3c4c` | basalt `#3a2e44` `#241c30` | rust `#b0503a`, brass `#d98a3d` | lava `#ff7a2c` |
| 2 The Foundry | teal shade, warm furnace light | plates `#46565f` `#5c7078` `#33424c` | old copper `#2f9a8c` `#5fc0a8` | brass `#d9a04a` | `#ffb84d` |
| 3 Dragonbone Ridge | red dusk, wind | red earth `#b8605a` `#d08a70` `#8a3c4c` | `#5a2c40` | bone `#f4e6d0` `#d8c0a4`, cloth `#c4263a`, steel | `#ff7a5a` |
| 4 The Crucible | night in the crater, light from below | iron `#3c3040` `#5a4450` | `#2a2030` | gold `#ffc04a`, cooling water `#6fd8ff` | `#fff0a0` |

1. **Cinder Slopes**: the side of the volcano. Waves of ash, bundles of basalt columns, thin streams of lava at the outside, burnt trees with leaves of embers, rails with a tipped cart, wooden cranes; landmark: a dredger wheel as big as a house, half sunk in the ash, still turning.
2. **The Foundry**: halls without a roof. Wheels that turn in the walls, pipes as thick as houses, a crucible on chains that pours glowing metal into a channel (landmark), stamps that beat in rhythm at the edge. Floor of large clean metal wedges, **no rivets, no grids**.
3. **Dragonbone Ridge**: the skeleton of a dragon, ribs 14 m high that one runs through like a hall, a skull with an open jaw (landmark), swords of giants in the ground, torn banners, wind.
4. **The Crucible**: a round iron platform in the crater, held by chains as thick as trees above a lake of lava (glowing floor far below), moulds for a sword and a crown, cooling pipes at the rim, a hammer as big as a house hanging above the edge. Open to the north: there the master rises from the lava.
Far away (`mount`: `volcano`): the mountain with wheels and chimneys in its sides, lava running down, smoke; he stands in the crater.

**Bosses**
- **KETTLEGUT** (`kettlegut`), "Under a lot of pressure": a boiler that learned to walk. Round belly of brass plates with a **pressure gauge** as a face (its needle is his mood), short legs, arms of pipes, chimney hat, furnace mouth.
  *Steam jets* (cones), *coal throw* (cinderlings hatch), *stamp*, *whistle charge* like a train, *boiling rain*, *hug* (pulls in and steams). The pressure rises all the time; at the top he blows up in a huge blast (run!).
  **Trick**: three valves (parts on shoulders and back). Hit one: steam shoots out there and the pressure falls. Let all three off while the needle is in the red: he is empty and sits down, cold, for 5 s (x2).
- **TINK & TONK** (`tinktonk`), "They finish each other's swords": two smiths, one thin and hasty with a small hammer (Tink), one wide and slow with a giant one (Tonk), leather aprons, goggles, beards of wire. One life bar for both, each is hit on his own.
  Between them stands their anvil. *Hammer combos*, *Tonk throws Tink*, *hot ball*: they play a glowing piece of metal to each other over the arena - hit it back and whoever catches it is stunned -, *quench* (steam cloud), *sparks*. If nobody disturbs them they **forge**: after ten blows a finished weapon flies through the arena on its own (blade wheel, spear, bell).
  **Trick**: interrupt the forging (hit the one who strikes) and the piece bursts in their faces. When one is beaten the other takes his hammer too, sad and furious.
- **KNIVERN** (`knivern`), "Two hundred swords, one bad mood": a wyvern built from blades, two legs, wings like fans of swords, a tail of knives, a furnace in the chest that glows between the plates. Steel, dark blue and brass, red cloth ribbons.
  In the air: *fire line* along the arena, *sword rain* (blades stay in the ground as obstacles), *dive*; on the ground: *wing sweep*, *tail cut* (jump), *bite*, *fan* (holds her wings closed as a shield), *breath* cone.
  **Trick**: three old harpoon throwers at the arena (hers). When she passes in front of one, hit it: the chain drags her down, she lies tied up for 5 s and the furnace is open (x2).
- **THE FORGEMASTER** (`forgemaster`), last boss, living molten metal with a crust of black iron and a crown that is still a mould. *Form 1, the Pour*: he rises out of the lava behind the edge, 22 m, one arm a hammer, one a ladle: hammer blows, pours lines of metal, throws moulds that open. Four cooling pipes with a valve hang over the arena (his): when a fist lies under one, hit the valve: water, steam, the arm turns black and brittle and breaks.
  *Form 2, the Smith*: 9 m, steps onto the platform, his body becomes what he needs: sword (long cuts), hammer (rings), spear wheel (rolls), shield. Quenched under a pipe he is brittle: x2 for 5 s. *Form 3, White Hot*: everything glows, he is fast, drops of him stay as puddles, and with every hit he gets **smaller**, from 9 m to 3 m.
  Farewell: he tries to become a sword, a crown, a giant, always smaller and duller; in the end he is a teaspoon. It falls over: *cling*.

**Enemies**: **cinderling** (swarm; a coal with two legs and burning cracks; nips, and hisses when it dies) · **bellowbug** (a bellows on six legs: breathes in, swells, blows a cone of fire; hit it while it is full and it flies away backwards) · **anvilhead** (brute with an anvil as a head: head blow, block from the front, gets stuck) · **cogroller** (a gear wheel with an angry face in the hub, rolls in straight lines and bounces off walls).
Skins: **smokebeak** (beakon), **brasstotem** (totemite; falls apart into cinderlings), **ashwick** (fusewick), **ironguard** (chiselguard).

---
# NEON HEIGHTS (`neon`)
**Story**: Long after the King somebody found his drawings and built them again, this time out of light. The city has nine million lamps and one administrator. Admin likes order: every light has a number. Beans do not have a number. That is an error.
**Look**: a city carved out of dark glass and coloured light. Big dark calm shapes, thin bright lines, few colours per place, reflections on wet ground. **It must not become a mess of lights**: dark first, light as an accent. Signs show invented pictures (a bowl, a fish, a moon, a bean); no real brands, no readable words, no letters.

| Region | light | ground | walls | accents | glow |
|---|---|---|---|---|---|
| 1 Backstreet Nine | orange-pink sunset after rain | wet street `#4c4668` `#3a3556` | `#d98a8a` `#b06a8a` `#6a4a80` | awnings `#2fb0a8` `#ff9a4d` | pink `#ff5a9a`, `#ffd27a` |
| 2 Arcade Row | night, party | `#2c2858` `#3a367a` | `#241f4c` | cyan `#25d8ff`, magenta `#ff4fd8`, yellow `#ffd23f` | the same |
| 3 Skyway Loop | blue night above the clouds | road `#3a4470` `#4a568a` | `#232a50` | kerbs yellow `#ffd23f` and white `#eef2ff` | `#ffe98a`, `#5fb4ff` |
| 4 The Zero Floor | black and white, one colour | black glass `#14162a` `#1e2038` | `#0e1022` | white `#eafffa` | mint `#4dffd2` |

1. **Backstreet Nine**: a small square between crooked houses, wet from the rain, sunset at the end of the street. Noodle stalls with awnings and steam, paper lanterns and cables above, water tanks, stairs, a parked scooter, puddles that mirror; landmark: a giant neon carp that swims slowly around a roof.
2. **Arcade Row**: a street of game halls: cabinets as high as houses, a claw machine with a claw that moves, holo fish between the roofs, a stage. The arena is a dance floor of wedge-shaped plates in rings that pulse in the rhythm (own material; no square tiles).
3. **Skyway Loop**: a race track on the roofs, high above clouds of light. The region is the infield and the wide road around it with kerbs, a start gate (landmark), stands with a holo crowd, flying cars that pass in lanes outside, billboards with pictures.
4. **The Zero Floor**: the roof of the highest tower: black glass that mirrors, thin lines of light that run to the middle, silent black towers with one slit of light, panes that float. Below: the whole city as a sea of light. Open to the north: there Admin's screen hangs in the air.
Far away (`mount`: `tower`): the tower of the city, high and narrow, with lines of light and smaller towers around it.

**Bosses**
- **VENDETTA** (`vendetta`), "Exact change only": a vending machine on two legs, 6 m tall, arms of cans, coin slot as a mouth, three windows full of goods, painted magenta `#d83a9a` and cream (not red: red is for danger). Her **display** shows with a picture what comes next.
  *Can throw* (cans roll and burst), *shaken bottle* (spray line), *coin rain*, *tilt* (she lets herself fall on you), *hug of the flap* (snatches a bean), *restock* (bitbugs), *special offer*: everything at once.
  **Trick**: windows are parts; a broken one spills hearts. Sometimes something is stuck: she shakes herself, makes a painful face; kick her now (any hit within 3 s at the glowing side) and she falls on her front: 4 s, x2.
- **DJ OVERDRIVE** (`djoverdrive`), "The beat never lets you go": a slim robot with a turntable as a chest, giant headphones, a hovering desk. Everything happens **on the beat** of `neon_boss2` (128 bpm; count time from the start of the fight, all machines the same): the floor pulses before it hurts.
  *Rings* on the beat (jump), *laser fans* that turn, *scratch* (time jerks back: he repeats his last attack), *drop* (silence, then a huge blow: only the marked wedge is safe), *crowd surf* on neonwings, records as saws.
  **Trick**: four loudspeaker towers around the arena (his) make him strong. Break one and there is feedback: he holds his ears for 3 s, and one layer of his attacks is gone. In the last phase they come back once.
- **REDLINE** (`redline`), "No brakes. No need": a racer grown together with her one-wheeled machine; white and orange, helmet with a slit of light, one long blade of light. Leaves a **wall of light** behind her that stays for 7 s.
  *Drive-by* cut, *three lines* (marked, then she comes along them), *doughnut* (turns around you, the ring closes), *jump*, *wheelie*, *turbo*.
  **Trick**: she cannot stop. Stand so that her own wall is between you and her: she crashes into it, flies off and lies there for 4 s (x2). At half life the machine splits into two wheels.
- **ADMIN, the Last Login** (`admin`), last boss. *Form 1, the Screen*: a face of light on a screen 24 m wide behind the edge and two giant hands that point, click and drag: *delete* (a wedge of the floor is marked, blinks and is gone for 8 s), *pop-ups* (windows that stand in the way: hit the X or they burst), *loading bar* (it fills; stand in the safe field when it is full), *drag* (a hand pushes everything across the floor), *scan*. Hands are parts; both down: the screen cracks.
  *Form 2, the Avatar*: 9 m, white and black, perfectly symmetrical, a crown of floating bars; appears here and there, *copy and paste*: dark copies of the beans that fight with fists, *undo* (gets back the last bit of life unless you hit the arrow), *select all*. *Form 3, Safe Mode*: the shell bursts. Inside sat a small, furious robot with a crown that is too big (1.8 m tall, very fast), hides behind pop-ups, throws a tantrum, jumps, runs out of battery.
  Farewell: the lights of the city go out one after the other. It is only a very small robot, and it does not want to be alone in the dark. A bean pats it. One lamp goes on again.

**Enemies**: **bitbug** (swarm; a small hovering drone like an angular beetle, stings with a spark) · **flashsign** (a neon sign that walks on its cable legs: flickers, then flashes in a cone: look out of the way or be dazzled = slow) · **skatepunk** (small robot with a mohawk on a hoverboard: circles, then cuts through in a line; falls off when it hits a wall) · **bouncer** (a door with arms: two shield fists, "not tonight": pushes everybody away, slams; open from behind).
Skins: **fizzlamp** (fusewick), **neonwing** (glazewing), **holoknight** (glassknight), **glitchclock** (sandclock).
