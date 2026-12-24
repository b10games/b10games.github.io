# Time Tree: The Stolen Heart (design notes)

This file describes the game as it is planned. What is built so far is listed in [ROADMAP.md](ROADMAP.md).
The original brief is in [SPEC.md](SPEC.md).

## The story

At the centre of all the ages grows the **Time Tree**. Its roots reach into every age, and in a hollow high on
its trunk beats the **Heart of the Time Tree**, which holds the ages together.

One night the **Dark King** takes the Heart. The Tree's light goes out, and the **Gloom** spreads through time:
the Magic Forest wilts, the floating isles of the first days start to crumble, and the machines of the far future
go wrong. The game stays colourful. The Gloom is violet and strange, not grey.

The hero is **Sprig**, a young bean of Mossbrook. Elder Rowan, Keeper of the **Heartling** (a seedling of the Time
Tree in the village square), wakes Sprig's Sproutblade and sends Sprig to heal the forest.

### The big secret (revealed late)

The Dark King is **Orin**, the first Keeper of the Tree, from Year 0. He saw that the ages would one day end, and
he took the Heart to stop time before that could happen. He is sad, not cruel. The ending is about letting time
move on: Sprig wins the Heart back and Orin gets the chance to let go.

### Story beats

1. **A Sprout in Mossbrook.** The Heartling turns violet. Sprig meets Rowan, Bramble and Juni.
2. **Seeds in the Dark.** The Wilted Glade, the first Timeseed and the first Root Shrine healed.
3. **The Blighted Guardian.** Gloamhorn, the great stag of Whisperwood, taken by the Gloom. Freed, he becomes
   **Glimmerhorn**, Sprig's first steed.
4. **The Green Door.** All Root Shrines near the Tree healed, the Tree opens a green portal: time travel.
5. **Sky Isles, Year 0.** The first days. Lio of the sky villages and **Nimbus**, a young cloud dragon who bonds
   with Sprig. Orin's past is seen for the first time. When all five harps sing, the storm that never ends turns out
   to be somebody crying: **Mournwing**, who once was Halcyon, the first kingfisher. The Dark King asked her to carry
   the Heart to the end of time, and when she said no, he laid his own sorrow on her instead.
6. **Neon City, Year 12,000.** **Dr. Vesper Kade** and her robot **Byte**. The city's machines fail, the
   Heartline is cut. Flying cars and the hoverboard.
7. **Threads of time.** What is done in one age changes the others (a seed planted in Year 0 grows into a tree
   that is a landmark in the forest; a relay fixed in the city lights the forest's old ruins).
8. **The Last Evening.** AEGIS remembers a door without a number: behind the last year. Orin's half of a blue ribbon
   opens the Green Door a fourth time. Sprig lets go of the three moments the Dark King would not let end, meets him
   in the Court of the Clock, and no weapon ends the fight: the ribbon does. Behind the page he never turned there is
   not an end but a beginning.
9. **The way home.** The last seed falls down through all the ages on to the first morning of all; the Heart beats again
   in every Tree; and everybody Sprig has met comes to Mossbrook for **Lantern Night**.
10. **The next morning.** The story goes on after the story: the end of time has mornings now, and somebody to sit
   beside.

## The three ages

| Age | Year | Look | Restoration | Getting around |
| --- | --- | --- | --- | --- |
| Sky Isles | 0 | Floating islands, sky waterfalls, temples, crystal caves, storms | **Aria Crystals** set into **Windharps**: the islands stop drifting apart, storms calm, bridges of wind form | Gliding, wind currents, the dragon Nimbus |
| Magic Forest | 1,024 | Giant trees, wide meadows, lakes, mountains, ruins, villages | **Timeseeds** planted in **Root Shrines**: the Gloom pulls back, colour, flowers and creatures return, paths open | On foot, gliding, climbing, steeds |
| Neon City | 12,000 | Pink and cyan neon, rooftops, parks, labs, stations, the underground | **Viridian Cells** plugged into **Heartline Relays**: power and green light flow back into the city | Hoverboard, flying cars, trains |

All three come from the Tree: the seeds are its fruit, the crystals are its sap from the first days, and the cells
are a copy of its Heart that the city's scientists built.

## The Magic Forest

About 3.2 by 3.2 km, ringed by mountains. Regions: **Mossbrook** (the village), **Sunpetal Meadows**,
**Heartroot Hill** with the Time Tree, **Whisperwood** (trees as tall as towers, with shelf fungus to climb),
**Gloomfen**, **the Antler Ring**, **Lake Glimmer** with its island, **Silverfall Heights**, **Amber Fields**,
**Thistledown Farms**, **the Ruins of Aldermoor**, **Highcrag Peaks**, **the Hollow Stump**,
**the Wilted Glade** and **the Echo Caverns**.

**Walls that fit.** The trunks and roots of the Time Tree and the four Skyspires are as solid as they look and no
wider: their walls are worked out from the bark itself (`js/world/bark.js`). Every giant tree has one root that is a
way up, and the shelf fungus begins where that root ends.

**Nights** are dark blue, not black: the moon gives enough light to find the way, dusk and dawn go through pink and
violet, and the leaf on Sprig's head glows softly.

**Strays.** Healed land stays quiet for good, but out on the open meadows, where no shrine reaches, four small bands of
strays go about and come back a while after a fight (two of Thornbacks, one of Murkwisps, and a Brute far out in the
south-east). So no errand can ever run out of the creatures it needs, and its marker points at the nearest ones left.

Nine Root Shrines lie in the Gloom. Each needs a Timeseed: some are hidden, some come from quests, one from the
first boss.

## People of Mossbrook

- **Elder Rowan**, Keeper of the Heartling. Lives in a hollow tree on the road north of the square.
- **Juni**, scout of the old roads, keeps watch at the north gate.
- **Bramble**, the smith, who wakes the Sproutblade.
- **Marigold**, the merchant (honey bread, Dew Tonics; buys Gloom Dust and other finds).
- **Old Fennick**, the fisher. **Thistle**, the farmer. **Hazel**, keeper of the Sleepy Acorn inn.
- **Oswin**, the miller. **Pip and Posy**, two children who run all over the village.

The villagers have daily routines: they go to work, visit each other and, most of them, go home at night. The jetty,
the mill and Thistle's field all lie at the edge of the village, and nobody ever leaves it.

**Finding people.** This holds in every age:

- Whoever a quest sends Sprig to waits at one fixed place, by day and by night, until Sprig has been there.
- The people Sprig needs most (Rowan, Juni, Bramble, Marigold, Hazel) never sleep behind a closed door.
- Everybody else who is indoors can be woken: knock on their door with E.
- People stop when Sprig walks up to them, and stand still while they talk.

## The Sky Isles

About 3 by 3 km of open sky: 54 floating islands over a sea of clouds, in 21 named places (Heartspring with the
young Time Tree, Aerie, Sunfield Isle, the Cascades, the Temple of First Light, the Crystal Hollows, Stormcrown,
the Orchard, the Old Rookery, the Wind Stair, Nimbus's Roost, the Sky Road, Galewatch, the five Windharp isles, and three that
only wings can reach: Dragonrest, the Moonwell and the Hall of Winds).

Restoration: five **Windharps** stand on their own islands, silent since the Heart was stolen. Gloom crystals
ring a harp until the creatures camped by it are driven off. Set an **Aria Crystal** in it (E) and it sings: the
Gloom melts off its islands, a bridge of wind grows to the next island, the rising air the Gloom had choked
carries Sprig up again, and every harp gives +10 max health. With four harps singing the storm over Stormcrown
weakens enough to fly into its eye. The fifth harp plays the **Song of the Isles** and heals the Old Rookery.

The five Aria Crystals: Lio's, the one on the Temple dome, one deep in the Crystal Hollows, one carried by the
Brute of the Old Rookery and one in the eye of the storm.

**Finding the way.** The marker of a quest in the Sky Isles does not point across the open sky. It leads Sprig there
one step at a time and says what the step is: *Bridge*, *Stepping stone*, *Rising air*, *Up*, *Glide*, *Land here* (well
inside the edge of the next isle), *Stairs*, *Jump off here*,
and *Catch your breath* before a long flight that a tired Sprig would not get through. The map draws the whole way as
a dotted line, with a badge where the air rises. Whoever falls into the clouds is put back with a fresh breath.
Everything the story needs can be reached on foot and with the leaf, with an ordinary Sprig's stamina, and there is
always a way home. Which flights are possible is worked out beforehand by `node tools/skyways.mjs` (run it again after
moving an island, a stone or a column of rising air; `--check` tells whether that has been forgotten), and the way
itself is found while playing (`js/game/sky_guide.js`).

**The Keepers' Stair** winds up the hill from the meadow to the Temple of First Light, with a parapet, lanterns and a
landing at the turn, so nobody has to climb the cliff. The golden dome is one smooth dome to walk up on.

**Steep ground** stops Sprig and never throws him anywhere, however fast he runs into it or falls on it. Aerie's meadow
goes up and down in soft steps that can all be walked. The game never saves Sprig in mid-air: whoever closes the game
while gliding begins again on the last good ground.

**Bridges.** A rope bridge is level over the grass at both ends and one smooth slope in between, with a railing on each
side, so W alone takes Sprig across. The bridge from Sunfield up to the Rook Gate broke long ago (it was far too steep
for anybody's knees): its two ends still hang there, and the air that rises out of the gap carries Sprig up instead.

Creatures of the sky Gloom (in 15 camps):
- **Stormling**: a little thundercloud. It marks the ground under Sprig with a ring of light, then strikes it
  with lightning: step out of the ring.
- **Gale Harrier**: circles overhead, screeches, then dives. A missed dive leaves it dizzy on the ground.
- **Shardling**: has a crystal back. It curls up and rolls at Sprig; blows glance off while it is curled or
  rolling, and rolling into a rock dazes it.
- Any creature knocked off an island falls into the clouds.
- They drop **Storm Wool**, **Gale Feathers** and **Shardscales**.

### Nimbus, the last of the cloud dragons

Halcyon, once she is free, tells Sprig who has been humming half a tune behind the clouds: the last cloud dragon of
the sky, alone on the Roost with two eggs that have been cold for two hundred years. The main quest **The Last Cloud
Dragon**:

1. **The Wind Stair.** Four columns of rising air and three small islands go up to the Roost. (Halcyon's Plume makes
   them strong enough to carry a bean on a leaf.)
2. **The eye in the nest.** A film, and then patience: Nimbus is shy. When it looks, stand still; when it looks away,
   walk (Alt). Startle it and it hides again.
3. **Half a song.** It hums a few notes, Sprig answers with W, A, S and D. Together they find the second half.
4. **Tag.** Three times round the nest. It loses on purpose if it has to.
5. **The Last Nest.** Gloom creatures come for the eggs in three waves. They go for the eggs, not for Sprig, so
   keep them busy. If Sprig falls, he wakes by the nest and the wave starts again.
6. **The first flight**, and all of Aerie out on the plaza to see it.

From then on Nimbus comes when it is called (H) anywhere in the Sky Isles, catches Sprig when he falls off an
island, and lives on the Roost with a mood of its own: it yawns, preens, sneezes, chases its tail and sleeps. E at its
nose strokes it. (Nimbus is "it": nobody has asked yet.)

**Small suns.** An egg that has been cold for so long can only be warmed by the first light of the world. Seven
**Sunpearls** fell into places only a dragon can go, each with its own riddle: in the mouth of the first dragon on
Dragonrest (its ribs still remember a tune, if something with wings plays it), at the bottom of the Moonwell (blow the
night away), in a lantern at the Old Dock under Aerie, in the Hall of Winds (seven empty nests and five bells), in a
painted grotto behind the Cascades, inside the tallest crystal of the Hollows, and on the very tip of the Temple.
Five of them hatch the eggs (a film): **Cirra** and **Tuft**, two very small dragons who live in the nest afterwards.
All seven bring back, for one breath, the first morning of the world.

**Faster Than the Wind.** Three runs through wreaths of cloud: the Long Splash along the waterfalls of the Cascades,
the Morning Stair round, over and under the Temple, and Halcyon's Round, a race against the storm bird. Each wreath
plays the next note of the flight song and gives Nimbus breath; the best run flies along as a star.

**Coats.** Dawn is the one it was born with. Dusk, Aurora and Storm are won in the three runs, First Morning comes
with all seven suns, and Old Silver with the thread "A Strip of Red". They are changed on the Steeds page (Y).

## People of Aerie and the Temple

- **Elder Wren**, Windkeeper of Aerie, who sends Sprig to the harps.
- **Lio**, the kite-flyer, who found the first Aria Crystal.
- **Tamsin**, the trader (Cloud Bread, Dew Tonics). **Bo**, the baker. **Corra**, the kite maker.
  **Mabbin**, the weaver.
- **Sister Vela**, Keeper of the First Light, and young **Orin**, her apprentice, in the Temple of First Light.
- **Una**, the storm-watcher, alone on Galewatch with a telescope and thirty-two drawings of the same storm. She calls
  it Gerald. She knows the way through it, lets Sprig look through the telescope, and when the storm is over she finds
  that you can miss a thing and still be glad that it is gone.
- Hollis, Wick, Skye, Pell, Nim, Dot and Arlo live in Aerie too. Like the folk of Mossbrook, they all have a
  daily routine and go home at night.

Main quests: **Year Zero**, **The Silent Harps**, **The First Light**, **Songs in the Dark**, **The Eye of the
Storm** and **The Storm that Weeps** (go up into the ring of black rocks on Stormcrown and free Mournwing; she tells
Sprig where the Dark King went: forward, as far as forward goes). Side quests: **Tails for Kites** (Corra), **Warm Wool** (Mabbin) and **Windows of Light** (Vela).

## Neon City

An island city of about 3.2 by 3.2 km, 11,000 years after the Magic Forest. The ancient Time Tree still stands
in **Heartline Plaza**, its bark gone silver, ringed by a metal collar with six **Heartlines** running out across
the plaza to the city's relays (dark and violet now: the Heart is gone). Round the Tree: blossom trees in
planters, benches, fountains, kiosks.

Places: **Downtown** (the tallest glass towers), **Lumen Row** (the night market, strings of lights), **Glimmer
Bay** (a harbour with **Arcade Pier** and its Ferris wheel), **Rootwood Park** (the last of the giant trees, a
pond), **the Lowlines** (the old Gloomfen, sunk eight metres below the streets), **Antler Stadium** (hover
races), **Amber Yards** (cranes and scrap), **Kade Labs** (where the Viridian Cells are made), **Silverfall
Station** (the maglev), **Skyline Heights** (towers above the clouds). A canal runs from a spring in the Heights
to the bay. Flying cars keep to air lanes over the avenues; grav-lifts on tall buildings carry you to the roofs.

The island ends at a sea wall. Past it: the Glass Sea and **the Shield**, a curtain of faint light standing in
the sea that keeps the storms of Year 12,000 away (it is also the edge of the playable area). Far across the
water stand the other shores of the city: scenery only, they can't be reached.

### The machines

When the Heart was stolen, the Gloom got into the city's machines. Four kinds now roam the districts, in 19
camps (eight round the dead relays, eight more out in the districts, and three gangs that wander and come back):

- **Glitch Drone**: hovers out of reach, locks a pink targeting line on Sprig, then sweeps the street with a
  laser beam. Move out of the line while it locks on.
- **Scrap Hound**: a robot dog of rusty plating and piston legs. It crouches (a ring shows on the ground where it
  will land), then pounces. Its jaw snaps.
- **Holo-Wisp**: blinks from place to place and appears beside Sprig, then bursts into blocks of light. Strike
  it when it appears.
- **Sentinel**: a big security robot that raises both fists and slams the ground. Slow, heavy and tough.

They drop **Glitched Circuits**, **Scrap Plating** and **Holo Shards**, which the people of Lumen Row buy.

### Viridian Cells and Heartline Relays

Dr. Vesper Kade caught the last of the Tree's light in glass before it died: the **Viridian Cells**. One cell in
a **Heartline Relay** lights a whole district again. There are eight relays, one in each district (Kade Labs,
Glimmer Bay, Rootwood Park, Silverfall Station, Skyline Heights, Amber Yards, the Lowlines, Antler Stadium), each
guarded by machines and sealed by Gloom crystals until they are gone. There are eight cells: Vesper's own, six
hidden round the city (on a rooftop, at the end of the pier, at the spring in the Heights, down in the Lowlines,
on the station platform, in the park pond) and one carried by a Sentinel in Amber Yards. The Sentinel keeps walking about with it until somebody has stopped it,
also when the light is back in Amber Yards, and when its cell is the nearest the quest says so and the marker goes there.

When a quest leads up on a roof or a platform, the marker first shows the **grav-lift** that goes up there
(`js/game/city_guide.js`).

Plugging a cell in is a short film: the cell clicks into the socket, the rings of the relay light up one by one
and a green beam shoots up into the sky. The district heals (its Gloom fades and its machines stop coming back),
its Heartline turns green, and the relay becomes a place to rest and fast-travel to. With all eight lit, the
whole city and Heartline Plaza light up.

### People of Neon City

- **Dr. Vesper Kade**, who made the Viridian Cells, works in the yard in front of Kade Labs with her assistants
  **Lin** and **Otto**. A big screen there shows the eight Heartlines and how many are lit.
- **Byte**, Vesper's little round robot with a screen for a face. It goes along with Sprig once the first relay
  is lit, flies beside Sprig's shoulder, listens for Viridian Cells (it darts off to point the way, and its
  antenna blinks faster the nearer one is) and gives a hint when asked (**B**).
- **Lumen Row**, the night market, a street closed to everything but feet: **Juno Vale**'s noodle bar (Noodle
  Bowls and Dew Tonics; she buys the circuits, plating and shards the machines drop), **Rook**'s repair stand,
  **Old Sable**'s fortune tent, a holo-trinket stall, the last real flowers in the city, bubble tea, skewers on a
  glowing grill and a stall of parts. **Pixel** (a kid with a toy drone), **Mei**, **Fern**, **Taro**, **Kip**,
  **Gus** and other shoppers live and work there.
- **Heartline Plaza**: **Officer Dex** walks his rounds, **Professor Ilsa Marrow** reads on a bench by the
  roots of the Time Tree, **Quill** plays a lyre by the fountain, and **Basil**, **Nova** and **Juniper** pass
  the day there.

Like the people of Mossbrook and Aerie, they all have a day: they open their stalls in the morning, eat lunch,
and the sellers stay open late while everyone else goes home.

Main quests: **The Viridian Cells** (Vesper gives Sprig the first cell; clear the drones at Kade Labs and plug
it into the relay there; Byte joins) and **Light the Heartlines** (light four relays, then all eight; with the
whole city lit, AEGIS, the city's guardian machine, wakes up) and **The Guardian of Neon City** (free AEGIS in
Antler Stadium, hear what its eye recorded, tell Vesper). Side quests: **Spare Parts** (Rook needs scrap
plating for a hoverboard), **Pixel's Drone** (Zippy is stuck on a rooftop: take a grav-lift up), **A Fortune for
Shards** (Old Sable reads the future in holo shards, and sees a boy with a book long ago), **The Patrol** (Dex:
beat the three machine gangs), and **What Lies Beneath** (Professor Marrow: touch three old stones from the age of
the forest still standing in the city, the Old Well, the Old Mill and the Old Bridge; they show what the place
once was, and the professor finds a child's drawing in an old book: "Sprig, who woke the Tree"). Once AEGIS
is free: **Small Things Fly Best** (bring its gravity core to Rook, who builds Sparrow, the hoverboard). Once
the whole city is lit: **The Lark Flies Again** (Vesper gives Sprig the key to her old flying car; wake it on its
pad, fly it through her six Sky Rings over Glimmer Bay, and tell her the time: beat her 34 seconds and she pays).

## The Last Evening (after the last year)

The fourth way in the Green Door leads to the end of time, where the Dark King has kept one evening for nine thousand
years. A sea like a mirror under a sun that never sets, a bare Time Tree with every leaf it ever had hanging in the
air, three rings of pages that turn round it, and the **Court of the Clock**, whose hands stand at one minute to
twelve. No wind, no birds, no night.

**The way in** (*Behind the Last Year*): AEGIS, the paintings behind the Keepers' Door, Elder Rowan, young Orin and his
ribbon, and then the Green Door, which opens for something that was *his*, once.

**The Keeping** (*The Last Evening*). Three isles hold one stopped moment each: a sack of flour over Mossbrook, a hat
over Aerie, the last rain in Neon City. Beside each lies the page he wrote about it. Whoever lets a moment go fights the
ink it was held with, and then it simply goes on: people laugh, the rain lands, she hears his answer. On stones in the
water stand twelve small things (an apple that has not landed, a bell about to ring, a dog and a ball) that can be let go
as well: *One of Everything*. The thirteenth stone is empty, until there is a goodbye on it.

- **Inkling**: a drop of ink with a quill for a tail; it glides in under Sprig as a puddle and stabs up.
- **Scribe**: a ghost in a robe of pages. Its lines run along the ground: jump over, dash through or cut them. Whoever is
  touched is *written down* and can hardly move, until a dash or a blow shakes the words off.
- **The Inkwell**: pours, lobs and stamps; its ink sticks.

**Afterwards** (*homecoming.js* and the files it calls) one chain of films without a gap, each of which can be skipped,
and which begins again if the game is closed on the way: the seed that falls through all the ages, the first morning in
Year 0, the Heart home in the forest, the city that finds out what it has been measuring, Lantern Night with everybody
from every age, the lanterns let go, the names, and one last lantern that has been on its way for ninety-eight thousand years.

**When the story is over** the free evening of Lantern Night lasts until dawn (say good evening to everybody; Byte takes
a picture with the player's Sprig in it, which hangs on the notice board afterwards). The Gloom stays gone from the sky
of every age, everybody has new words, Hazel can be talked into another Lantern Night, things left under her tables go
back to their owners (*Lost and Found*), and behind the Last Door it is morning: old Orin sits in his chair and writes
down everything he sees, and Sprig can sit beside him while a day goes by.

## Threads of time

What Sprig does in one age is still there in the ages after it. Each thread is a small story told across all
three ages, and the world itself changes to show it.

**Orin's Acorn (the Firstday Oak).** After Sprig takes the Aria Crystal from the temple dome, young Orin shows
Sprig the first acorn the Time Tree ever dropped. He is afraid that everything up here drifts away in the end,
so he asks Sprig to plant it in **the Cradle**, a ring of seven stones on Sunfield that the first people cut "for
something that hadn't come yet". If Sprig can find out that it grew, then "not everything ends".
- *Year 0:* kneel at the Cradle and plant it (a short film: the seven runes light one by one, a sapling springs
  up, a whole day flies past). Orin ties a blue ribbon round its stem, goes down on a kite to see it, and asks
  Sprig to come back and tell him how big it got.
- *Year 1,024:* the same spot is deep in Whisperwood, and the acorn is **the Firstday Oak**, the broadest tree in
  the forest. Its roots have lifted the Cradle's stones off the ground; its crown is gold-green and hung with
  acorns that glow. Shelf fungus winds up the trunk to **the Acorn Loft**, where a chest waits. An old stone at
  its foot has words cut in it by Orin, who came back every year: and below them, much deeper and much later,
  by a hand that shook, *"Nothing should ever have to end."* (the first hint of what Orin became).
- *Year 12,000:* the oak is the oldest living thing in Neon City, the heart of Rootwood Park, ringed with a lit
  rail and strings of lanterns, its plaque asking people not to climb it.
- If the acorn is never planted, only the seven stones stand there in the forest and in the city.
- Rewards: Amber, Dew Tonics, an Epic Temple Robe, and the Acorn Loft's Epic chest.

**The Keepers' Door.** In the Ruins of Aldermoor stands an old tower. Its door has no handle: only the Time Tree
carved in the stone, and thirteen dark gems round it, "closed for a day that has not come yet".
- *Year 0* wakes five of them: a **Singing Stone** stands round the tower for each Windharp of the Sky Isles, and
  hums (one can hear it from far off) once its harp has been healed.
- *Year 12,000* wakes the other eight: a dead root runs out from under the tower for each Heartline Relay of Neon
  City, and lights up when its relay does. (The Heartline runs through the Time Tree's roots in every age at once.)
- *Year 1,024* is where they meet. When all thirteen burn and Sprig comes close, the door opens by itself (a film:
  the stones flare, light runs in along the roots, the gems climb a scale, the slab goes down into the ground).
- Behind it is the round hall of the first Keepers: their seven names, six of them struck through with the age each
  grew to and the seventh, *Orin*, with no line and no number; a Legendary chest; and **four paintings** that tell
  his story. *The First Day* (the boy with the blue ribbon plants the acorn; Sprig is in the picture if the acorn was
  planted, and only an empty outline if it was not), *The Seven Keepers* (Orin grown, the Heart in his hands: "We will
  keep it until the end", with the last word scratched out), *The Years* (Orin old, his friends only outlines, their
  robes hung in the Tree), and *The Last Picture*, painted over in black: a crown like broken branches, one violet
  eye, a strip of blue ribbon, and "If it cannot end, it cannot be lost. — O." And then, for a moment, the eye opens.
- Afterwards Elder Rowan admits that the old story was true (the Dark King is Orin), and in Year 0 the boy Orin, who
  does not know any of this yet, tears his ribbon in two and ties half of it round Sprig's wrist. **Orin's Ribbon** is
  meant for the last fight.

**A Strip of Red.** What became of the last cloud dragon. The Roost has come down a long time ago, but its place on
the map is the same in every age.
- *Before the eggs hatch* there is a dragon of stone in the Amber Fields of Year 1,024, curled round an empty place,
  and in Neon City the same stone is **Obstacle 114**: the streets were built round it, please do not park.
- *When they have hatched*, the sky over the forest is full of dragons (a film), and in a ring of blossom trees lies
  **Old Nimbus**, one thousand and twenty-four years old and as big as a hill, with flowers on its back, two
  grandchildren in its hair (**Drizzle** and **Thunder**, who can be tickled) and a faded strip of red round one
  horn. It is very glad to see Sprig, and says a little too much: somebody still has to go and tie it there.
- *Year 0:* Sprig tears off the end of his scarf and ties it round Nimbus's horn, "so I can find you". The scarf stays
  short, and the ribbon stays on.
- *Year 12,000:* Obstacle 114 has become **Dragon Square**. The old dragon carried the rain for nine thousand years
  and then lay down here; lanterns, benches, chalk drawings and hundreds of red ribbons are round it, and nobody
  remembers who began it. Living dragons fly between the towers.
- Old Nimbus also remembers the boy with the blue ribbon, who could not bear it when the old ones went to stone.
- Rewards: Amber, Dew Tonics, and the coat Old Silver for the Nimbus of Year 0.

### Things to pick up

Some things simply lie or grow in the world, and are picked with E (`game/gather.js`; where they are:
`world/gather_spots.js`):

- **Glowcaps** grow in patches by the giant trees of Whisperwood and in a few damp corners of the forest. By day they
  are small blue-green mushrooms, at night they are lamps you can see from far away. A picked patch comes back after a
  while.
- **Heartwood**: golden branches the Time Tree has dropped. In every age some lie under the Tree (they come back), and
  one lies beside each shrine, harp and relay once it is healed (only once). In the Magic Forest nothing falls from the
  Tree until its own roots are healed.
- **Somebody is carrying it**: a creature in one camp can hold a lost thing (Fennick's lucky lure hangs in the glow of
  a wisp by Lake Glimmer). If the lake is healed before that, one wisp comes back alone and still carries it.

### Health in all three ages

Every age's healing makes Sprig stronger, by the same rule: max health is 100, plus 10 for every Root Shrine
healed in the Magic Forest, every Windharp singing in the Sky Isles and every Heartline Relay lit in Neon City.

## Combat

Melee comes first. Every weapon has a combo, a charged blow (hold the right button), a blow in the air, a falling blow
and a special move on Q. Shift is a dash that dodges, **Dew Tonic** heals. Enemies are knocked back and stagger, and
hits freeze the action for a blink.

### Weapons

Sixteen of them, in nine kinds. Each kind moves in its own way (`game/movesets.js`: the poses, the timing, how far and
how wide each blow reaches), each weapon has its own model, trail, sounds and special move, and most have an element.

| Weapon | Kind | Element | Rarity | Special move (Q) | Where |
|---|---|---|---|---|---|
| Sproutblade | sword | nature | Rare | Bramble Line | Sprig has it from the start |
| Old Faithful | hammer | none | Uncommon | Anvil Song | Bramble sells it |
| Cinderbriar | sword | fire | Rare | Wildfire Waltz | a smouldering stump, Amber Fields |
| Mossmother | staff | nature | Rare | Mother's Garden | a fairy ring in Whisperwood |
| Harvest Moon | scythe | light | Epic | Moonrise | the scarecrow behind Thistledown |
| Tidebreaker | greatblade | water | Rare | High Tide | the shore of Lake Glimmer |
| Tansy's Skillet | hammer | none | Common | Pancake Flip | Tansy's gift for the stew run |
| Galecaller | staff | air | Rare | Little Cyclone | the islet of Windstep |
| Skysplitter | sword | storm | Epic | Thunderstep | Stormcrown |
| First Ray | spear | light | Epic | Daybreak | Nimbus's Roost |
| Old Toll | chain bell | sound | Rare | Toll the Hour | the Old Rookery |
| Neon Fangs | twin blades | storm | Rare | Afterimages | the back lanes by Lumen Row |
| Frostline | sword | ice | Epic | Absolute Zero | a cold store in the Lowlines |
| Bassline | gauntlets | earth | Rare | Drop the Bass | a stage by Glimmer Bay |
| The Second Hand | greatblade | time | Legendary | Rewind | the hall behind the Keepers' Door |
| Hush | scythe | dark | Legendary | Silence | three shards of night, one in each age |

**Elements** (`game/elements.js`): fire sets creatures alight; ice chills, and the fourth chill freezes solid (the next
blow shatters it); every third hit of storm leaps on to others close by; every fourth hit of nature makes a flower
spring up that gives a little health back; air throws them further, and they take harm when they come down; water soaks
them (a quarter more from everything, and lightning jumps twice as far); earth cracks their guard, up to a third more
damage; light marks them, and the third mark bursts; sound has a beat, and a blow struck in time with it lands half as
hard again; time lets every blow happen twice; dark drinks a little health, and grows with every creature it takes. The
two weapons without an element hit a fifth harder and are critical more often.

**Resting places** (`game/rests.js`, `world/rest_props.js`): eleven weapons sleep somewhere in the three ages, each in a
little scene of its own under a double thread of light that can be seen from afar. Take hold of the weapon (E) and its
**trial** begins: a ring closes and two waves of creatures come. In the second the weapon joins in itself, each in its
own way (fire out of the ground, lightning, rings of sound or spores to jump over, gusts that push everybody one way), and
what it does hurts the creatures too. Losing costs nothing but the try. Win, and Sprig lifts it out in a short film.

Two are found in other ways. **The Second Hand** is the long hand of the clock in the floor of the Keepers' hall, which
starts to tick only once the eye in the last painting has opened. **Hush** is broken in three. In every age a pool of
black water shows stars in the middle of the day, and at night a shard rises out of it. The first two can simply be
lifted; the third fights back (the *Trial of Silence*: a blade of shadow sweeps round the ring, and has to be jumped).

In Neon City a block is a hundred metres wide, so the four places there are dressed as places of their own
(`world/rest_lots.js`): the back lanes of the night market with containers to climb, a cold store with silos, an open-air
dance floor whose tiles light up on the beat, and a forgotten square where the lamps bend down towards the pool.

**People and weapons.** Three smiths improve weapons: Bramble in Mossbrook, Corra in Aerie and Rook in Neon City. Hazel's
stew run (three hot bowls on Sprig's head, no riding, no travelling) earns Tansy's Skillet.

**Levels.** A weapon goes from level 1 to 5 for Amber and materials, some of which grow in another age. Level 2 and level
4 let you pick one of two **tempers** (Keen Edge, Swift, Thirsty, Long Reach ...), level 3 makes the special move a bigger
one (Bramble Line becomes Bramble Grove), and at level 5 the weapon awakens: it glows, and the last blow of its combo
lets its element burst. A temper can be changed later for a little Amber.

Three weapons sit in the quick slots (1, 2, 3 or the mouse wheel). The **Weapons page** (T) shows them all: the ones you
have on a stage where Sprig tries the blows, the others as shadows with a riddle about where they are.

### Armor

Rarities: Common, Uncommon, Rare, Epic, Legendary. Fusion:

- 5 Common = 1 Uncommon
- 4 Uncommon = 1 Rare
- 3 Rare = 1 Epic
- 2 Epic = 1 Legendary

Each piece has a slot (head, chest, legs, feet), a set and a rarity. Its armour grows with the rarity (x1, x1.45,
x2, x2.7, x3.6), and so does the number of extra lines it rolls (none on a Common, four on a Legendary): health,
stamina, attack, speed, and resistance to each age's own harm (Gloom in the forest, Storm in the isles, Glitch in
the city). Higher rarities also look finer on the bean: plain cloth on a Common, the set's trim on an Uncommon,
gems on a Rare, glowing seams on an Epic, gold on a Legendary.

Nine sets, each with a 2-piece and a 4-piece bonus and its own look:

| Set | Age | 2 pieces | 4 pieces |
|---|---|---|---|
| Wanderer | forest | +20 stamina | heal out of a fight |
| Thornguard | forest | +10% attack | thorns: a third of each blow hits back |
| Glimmerhorn (Gloamhorn's gift) | forest | +8% speed | every hit heals a little |
| Windwalker | sky | gliding costs half | a third jump in the air |
| Stormguard | sky | +15% storm resistance | the charged spin hits half again as hard |
| First Light | sky | +20 health | once a fight, a knock-out blow leaves 1 health |
| Halcyon (Mournwing's gift) | sky | +8% attack, +10 stamina | tap Shift while gliding: a wing beat, up and forward |
| Runner | city | +10% speed | boosting on the board, the car and the steed costs half |
| Guardian (AEGIS's gift) | city | +15% glitch resistance | a shield of hard light blocks one blow every 20 seconds |

Where armour comes from: creatures sometimes leave a piece behind (a beam of light in its rarity's colour marks it;
big creatures more often and better), each boss gives an Epic piece of its own set when freed (and its set can drop
afterwards), jobs and quests pay pieces, beating Vesper's time over the Sky Rings pays an Epic, and 34 old chests are
hidden in the three ages (12 in the forest, 10 in the isles, 10 in the city; the Armor page has a riddle for each).

The Armor page (G, or from the Bag) shows the bean in what it wears, the four slots, the totals and set bonuses,
every piece with a comparison against the worn one, and fusion: pick the base piece, add the others of the same
rarity (or fill with spares), and the result is shown exactly before it is made. Locked pieces never go in, and worn
pieces only after a clear red warning and a second click.

## Bosses

Losing to a boss is not a long walk: Sprig wakes just outside the ring it was lost in.

1. **Gloamhorn, the Blighted Guardian** (Antler Ring): a giant stag in three phases, on a round floor of old slabs
   with his own likeness in the middle. Freed, he becomes **Glimmerhorn**.
2. **Mournwing, the Storm that Weeps** (the crown of Stormcrown, Sky Isles): Halcyon, the first kingfisher, who taught
   the winds when to blow and when to sleep, as big as a house and drenched in somebody else's sorrow. A thorn from the
   Dark King's crown sits in her breast. While the harps are silent only her shadow circles in the storm; when all five
   sing she comes down to her nest of ships' masts and kites, and her crying can be heard over the island. Step into the
   ring of black rocks and a wall of wind closes it. Three phases: **the bird** (three stabs of the beak, the last one
   sticks in the floor: that is the moment to strike; both wings brought down; a gust to stand against or jump; dives
   out of the sky at a shadow that grows), **the harp** (long feathers of light stuck in the floor, which find each other
   and burn along the lines between them; hit a feather and it flies back at her; tears that call lightning where they
   land) and **the thorn** (the wind closes in, the whole floor is struck, and only the calm circle that wanders over it
   is safe; she sweeps low over the ring and then lies spent). Beaten, she falls, and Sprig pulls the thorn out: the
   violet runs off her feathers, blue and white and orange come back, and she sings the winds to sleep. Freed, she sits
   on her nest or flies a round over the isles. She gives **Halcyon's Plume**: gliding sinks slower and costs half the
   stamina, and rising air lifts Sprig higher. In her nest hangs Lio's lost kite.
3. **AEGIS, the Gloom in the Machine** (Antler Stadium, Neon City): the city's guardian machine, eight metres of
   white and gold on a hover skirt, with a lance of light, a shield of seven hexagons of hard light and a crown of
   antlers made in memory of the forest's stag. It wakes once all eight relays are lit, and walls of hard light
   close round the field. Three phases: **Guardian Protocol** (its shield turns blows from in front, so get round
   it; the lance thrust leaves it open; bait its shield rush into the lit relay in the middle of the field and
   the Tree's light shocks it), **Overload** (the shield breaks into a turning fence of hexagons that throws Sprig
   back: slip in through a gap; an eye beam to jump over, a low lance sweep, Glitch Drones) and **Gloom Core**
   (its chest opens: strike the core from the front; it flies up on its thrusters and slams down in shockwaves).
   Freed, its lights turn cyan. It shows Sprig the last thing its eye recorded, the Dark King stepping out of the
   Time Tree a hundred years ago ("If time stops, nothing ever has to end"), and gives Sprig its spare
   **Gravity Core**.
4. **The Dark King** (the Court of the Clock, at the end of time). He is not cruel, and he is not a monster: he has held
   on for so long that there is nobody left to hold on with. **He Reads**: rings of writing that close (jump or dash
   through), pens out of the floor, pages like knives that a good blow sends back at him. **He Remembers**: he shuts the
   book, and the stag, the storm bird and the machine climb out of his ink, one after the other; and then somebody
   whistles, and the real ones come, on Sprig's side. **He Holds On**: the hands of the great clock begin to sweep over the
   floor, and his six old friends stand in the way, asleep, made of paper: three good blows wake each of them, and each
   has something to say to him. His ink does not mind the dark, and evening light hurts it. When he is on his knees no
   weapon is any use: walk up to him and show him the ribbon (E).
5. Planned: a corrupted giant beetle in the Echo Caverns.

## Steeds

- **Glimmerhorn** (stag): fast, leaps, Antler Sweep, tramples small enemies, leaves a trail of flowers.
- **Sparrow** (hoverboard, Neon City only): Rook builds it round the gravity core AEGIS gives Sprig. H drops it
  under Sprig's feet (on the street, in the air or in deep water); W/A/S/D carve, tight when slow and wide when
  fast, and a hard turn at speed slides into a drift. Shift boosts (it spends the gravity charge, the cyan bar).
  Hold Space and let go: a tap is a little hop, a full charge a Gravity Leap of about nine metres, onto kiosks,
  the stadium's stands or the lowest roofs; hold Space while falling and the core floats Sprig down. Left click
  spins the board right round (knocking machines away), and riding fast rams them aside. It skims over the
  canals and the bay, climbs kerbs and steps, bumps off walls, and hums higher the faster it goes. E or H steps
  off. It stays folded while a guardian is awake.
- **The Lark** (Vesper's flying car, Neon City only): a pearl-and-plum capsule with a glass bubble, swept fins,
  pink neon and four spinning hover rings. It ran on the Heartlines and fell asleep on its pad when the light
  went out; Vesper's key and a zap from Byte wake it (a short film). E gets in and out (low, it settles and Sprig
  steps down; high, Sprig jumps and it waits in the air), C on foot calls it down out of the sky. W/A/S/D fly
  where the camera looks (the nose follows, tight when slow and wide when fast), Space climbs, C sinks, Shift
  boosts (the pink bar), left click toots its horn. It holds its height, banks and tips with its moves, bumps
  off towers, rests on roofs, skims water, backs out of a guardian's fight, and hums higher the faster it goes.
  Vesper's **Sky Rings**: six hoops of light over the bay, a timed run with the best time kept.
- **Nimbus** (cloud dragon, Sky Isles only): H calls it from anywhere: it lands by Sprig's side, walks the last steps
  itself, or picks him out of the air. Look where you want to fly; Space beats the wings and climbs, C sinks, S slows
  down, Shift spends breath on speed, and diving gives speed for nothing. A and D turn, Q is a roll. Left click
  breathes a ring of cloud that knocks creatures over. Near the ground and slow it lands by
  itself, and then it walks, trots and gallops. E gets off (high up, Sprig jumps and can glide), and it follows.
- The **Steeds page** (Y) shows every steed on a stage: its story, how it moves, its keys, its speed beside the others,
  where it can come, and Nimbus's coats.
- Planned: a giant beetle (rough ground and cliffs) and an owl (flight).

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look around |
| Space | Jump, double jump, hold to glide |
| Shift | Dash, hold to sprint |
| Left mouse | Attack combo |
| Right mouse (hold) | Charged attack |
| Q | The weapon's special move |
| 1 2 3, mouse wheel | Change weapon |
| E | Talk, read, plant, rest, ride, climb down |
| R | Dew Tonic (heal) |
| H | Call your steed |
| C | Call the Lark (Neon City); on Nimbus or in the Lark: sink |
| M J I T G Y | Map, quests, bag, weapons, armor, steeds |
| B | Ask Byte for a hint (Neon City, once Byte goes with you) |
| Esc | Menu, or skip a film |

## Code

`index.html` loads `js/main.js` (three.js 0.170 from a CDN). It first reads `files.json`, which says which version of
every file is the newest, so that a reload right after an update never runs old files. Run `node tools/stamp.mjs` before
every release to write it. Folders: `js/core` (renderer, post effects, input,
noise), `js/world` (terrain, sky, water, plants, village, landmarks; each age has its own files: `forest_*`,
`sky_*`, `city_*`, `end_*`), `js/actors` (hero, camera, enemies,
villagers, bosses, steeds; the Dark King is `king_*`), `js/game` (combat, quests, dialogue, story, restoration, films, save) and `js/ui`
(HUD, icons). The end of the story: `end_story.js` (words), `keeping.js`, `king_films.js`, `ending.js`, `homecoming.js`,
`lantern_*.js`, `credits.js`, `morning_one.js`, and what goes on afterwards in `next_morning.js` and `after_talk.js`.
