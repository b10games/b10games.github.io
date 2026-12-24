# Time Tree: where the work stopped (24 December 2026)

The game was put aside on this day, to make room for other ideas. This file is for whoever picks it up again.

## What is live
`main` (commit c3ee2b4) holds the published game: the whole story from the first morning in Mossbrook to the Dark King,
the ending and Lantern Night, in all three ages, with everything that is ticked in `games/time-tree/ROADMAP.md`.
How it is built: `games/time-tree/DESIGN.md`. What was asked for: `games/time-tree/SPEC.md`.

## What is only on this branch (`claude/time-tree-weapons`)
- **Lake Glimmer under water**: light and fog down there, the drowned village Old Glimmer, its Mayor (a very big catfish
  called Whiskerby), the mill wheel, the bell, Old Tolly's chest and log, the Breathing Moss (Sprig can dive: C down,
  Space up, Alt slowly), five shy clams with Lake Pearls, fish and moon jellies, Old Fennick on the shore, two films,
  music and 38 sounds. Quests `glimmer` ("The Mayor of the Lake") and `chain` ("The Mayor's Chain").
  Files: world/old_glimmer.js, glimmer_things.js, underwater.js; actors/mayor.js, mayor_model.js, clams.js, lake_fish.js;
  game/lake.js, lake_story.js, lake_films.js; audio/lake_audio.js, kitchen_lake.js; and small changes in about twenty others.
- Both quests were played from start to end with real keys in the running game. Not done: the full regression on this version.
- **Burdock, the giant beetle** (actors/beetle.js, beetle_model.js, game/forest_rides.js) and the empty tops of the four
  giant trees (world/treetops.js) are finished as body and place, and are on main too, but nothing in the game gives him
  to the player yet: `flags.burdock` is set nowhere. The lake needs him. So the next step is his own quest (below).

## What is left of the list
1. Burdock's quest "The Missing Hill", his entry on the Steeds page, map marks; then publish him and the lake together.
2. "Four Nice Views": something to do on top of the four giant trees.
3. The lantern owl, a steed that flies in the Magic Forest.
4. Crafting with materials from all ages, and a home to build and defend.
5. Dungeons and time puzzles, one at least in every age.
6. More villages, people, side quests and races in every age.
7. Polish: graphics, animation, sound, speed on slower computers, save slots.

## Design: "The Missing Hill" (nothing of it is built yet)
Burdock is so old and slow that a garden grows on him, and somebody once put up a signpost on his back: NICE VIEW. For
years beans have sat on him and said "what a nice view". He keeps his head in, so he has never seen one. One day he goes to look.
- **Juni at the west gate** (after the first boss): "Quick question. How many hills can you see from the east road? There
  should be *four*. I had my lunch on *Burdock Hill* on *Monday*. And on *Tuesday* there was no hill."
- **The hole** at (308, 814), a natural hollow 20 m and more from the east road: a bare round patch like the place under a
  flowerpot, half a sandwich that fell from about as high as a hill, and holes round as plates, six at a time.
- **The trail**, about 420 m, never steeper than 18 degrees until the edge: (308,814) (330,782) (352,766) (378,752) (398,730)
  (402,695) (396,655) (402,612) (408,570) (424,530) (452,500) (478,478) (494,474). Small red mushrooms and clover have sown
  themselves in his footprints and shine at night. On the way: a flat place where he sat and looked back at Mossbrook; a ring
  of nibbled glowcaps, only the smallest one left; a careful circle on tiptoe round a lark's nest; a snail's silver trail
  that *overtakes* him; the edge (494,474) with the whole of Lake Glimmer below, where somebody leaned forward a little too far.
- **Down the slope** (508,477) (524,482) to the shelf by the shore (545, 493): he lies on his back, six legs in the air, the
  birch sticking out sideways. E pushes in time with his rocking; three good pushes turn him over. Then he plays hill, because
  he is shy. Three glowcaps: one eye, the head, up he gets. `flags.burdock = 1`.
- **Home**: ride him back to the hole, where Juni waits. He sits down exactly in it. She writes "Hill. ...*Moves*." and he
  eats the north-east corner of the map ("We don't need it."). Reward: `oldmap` (the item exists) and Amber.
- It must work in any order (the trail or Burdock may be found before Juni has said anything) and survive save and load.
  When he is not out with Sprig he should sit at home as a hill.

## Design: "Four Nice Views"
He has found out that he loves views. Take him to the tops of the four Skyspires (only he can climb them): the Fiddler (strings
that sing in the wind), Grandmother (the owl's nest), the Lookout (a twig chair with its back to the evening; Orin sat there),
Little Tim (a measuring stick with dates). Each opens the map in a wide circle. Afterwards Juni repaints his sign: NICEST VIEW.

## Design: the lantern owl
Big round head, eyes like two lamps, midnight-blue back, cream belly, about 11 m from wing to wing; sleepy by day; lives on
Grandmother. Quest "Good Night, Mossbrook" (Pip cannot sleep): her lamps have gone out, and three moonmoths over the other
three trees carry the light. Flaps cost breath, gliding is free, she makes no sound. (The name "Hush" is taken by a quest.)

## Small things not checked yet
The lake's signs, the bell's three strokes at six in the evening, loading a save in the middle of the lake's story, the lake on
low quality, loading time with Old Glimmer, chest count 15 in the docs, memory with all three ages open for several minutes.

## The tools in this folder
They were written for a scratch folder; the path `/tmp/claude-0/s/796632787297/scratchpad` stands in them (SP below) and has to be
replaced. SP/arms is a copy of this branch, SP/pub a link to the published one.
- `tt/`: tests in a real browser (Playwright). `on.sh` runs them one after another. `t41_walk.js` plays the story with keys only
  and follows the marker. `live.js` + `lv.sh` keep one game open, so that small programs from `live/` run in it in seconds.
  `mini/` are light pages for one model, film or fight. `lib.js` and `help.js` are shared.
- `nodechk/`: checks without a browser (`talkgate`, `linesclash`, `trail`, `hmap`, `lake_sounds`, …), run through `loader.mjs`.
- `lint/`: ESLint. `release_check.sh`: run before every commit. `release_from.sh`: publishes a frozen copy. `save.sh`: saves to this branch.
