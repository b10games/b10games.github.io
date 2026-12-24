# Time Tree: roadmap

What is built and what is still planned. Everything marked done can be played in the browser today.
The design is in [DESIGN.md](DESIGN.md), the original brief in [SPEC.md](SPEC.md).

**Where it stands:** Phase 1 (the foundation in the Magic Forest) is done. Phase 2 is well on the way: the Green
Door at the Time Tree, the time tunnel and the Sky Isles (Year 0) can be played from start to end, with their
people, creatures, Windharps and quests. Neon City (Year 12,000) can be explored; its machines, Viridian Cells,
Heartline Relays, people, quests, its boss, the hoverboard and Vesper's flying car are in. Three threads of time are
in too: Orin's acorn, planted in Year 0, is the Firstday Oak of the forest and of Neon City; the Keepers' Door in the
forest opens for the harps of Year 0 and the relays of Year 12,000; and a strip of red, tied to a young dragon's
horn, is still there a thousand and twelve thousand years later. Of Phase 3 the armor, the sixteen weapons,
Mournwing, the boss of the Sky Isles, and Nimbus the cloud dragon are done. Every age has its boss, and the story can be
played to its end: the Last Evening, the Dark King, the way home and Lantern Night. Still to come: two more steeds,
crafting and building, dungeons and time puzzles, more villages and races, and the polish of Phase 4.

## Phase 1: the foundation (Magic Forest)

Done:
- [x] three.js renderer with HDR light, bloom, sun rays, soft shadows and four quality levels (Low to Ultra)
- [x] Sky with a full day and night (24 minutes), moving clouds, stars and a moon
- [x] A 3.2 by 3.2 km world with 12 named regions, streamed terrain, river, lake, waterfall, grass and flowers
- [x] The Time Tree (230 m tall) with the hollow where the Heart was; Skyspire trees, ruins, the Hollow Stump
- [x] Sprig, the bean hero: walk, sprint, dash, jump, double jump, glide, swim, climb shelf fungus
- [x] Over-the-shoulder camera that pulls back a little in a fight
- [x] Melee combat: the Sproutblade combo, charged attack, dodge, Bramble Line, Dew Tonic, hit stop, knockback
- [x] Four Gloom enemies (Gloomling, Thornback, Murkwisp, Gloomling Brute) in camps
- [x] Mossbrook with 15 villagers who keep daily routines (10 of them with their own conversations), and a shop;
      people a quest sends you to wait for you, and doors can be knocked on at night
- [x] The Gloom in 9 zones, 9 Root Shrines, hidden Timeseeds, a planting film and a restoration wave that
      brings back colour, flowers, clear water and creatures
- [x] Quests: 3 main ("A Sprout in Mossbrook", "Seeds in the Dark", "The Blighted Guardian") and 3 side quests
- [x] First boss: Gloamhorn, three phases, with films before and after. Whoever loses to a boss wakes outside its ring
- [x] First steed: Glimmerhorn (call with H, gallop, leap, Antler Sweep, trample, swim)
- [x] Opening film: the Dark King takes the Heart
- [x] Saving: automatic every 30 seconds and after every quest step
- [x] Map screen (M): a painted map of the whole forest with every tree and house, fog over the parts you have
      not seen yet, regions, shrines, quests, camps and found places, zoom and drag, and your own pin
- [x] Quest log (J): main and side quests with their steps, follow a quest, show it on the map
- [x] Bag (I): weapon, armor slots, seeds, tonics and keepsakes
- [x] Settings (in the game and on the title screen): quality, mouse speed, invert Y, sound and music volume
- [x] Fast travel between healed Root Shrines (not while a Gloom creature is chasing you)
- [x] Sound, all made in code (no sound files): 92 sounds for the blade, hits, steps, the steed, the boss, the
      shrines, the menus and the films; sounds come from where they happen (left, right, far away, with echo)
- [x] Music that follows the game: the title, day, night, Mossbrook, the Gloom, fights, the boss and the films
- [x] Sounds of the land: wind, leaves, brooks, the waterfall, birds by day, crickets and owls at night

## Phase 2: time travel

Done:
- [x] The Green Door at the foot of the Time Tree. It sleeps until the Root Shrine by the Tree is healed, then
      wakes in a short film. Step through it (E) and pick an age in the menu.
- [x] The time tunnel: a green rush of light with a year counter that runs back to the new age, a loading line
      while the new age is built, a white flash and the arrival title ("SKY ISLES / YEAR 0")
- [x] A new main quest, "The Green Door" (Elder Rowan, a Timeseed by the roots, the shrine, the Door), and
      "Year Zero", the first quest in the Sky Isles
- [x] Sky Isles (Year 0): 54 floating islands over a sea of clouds, about 3 by 3 km, in 21 named places (Heartspring
      with the young Time Tree, Aerie, Sunfield Isle, the Cascades, the Temple of First Light, the Crystal
      Hollows, Stormcrown, the Orchard, the Old Rookery, Nimbus's Roost, the Sky Road and the five Windharp
      isles). Rivers that run off the edges, bridges, updrafts to glide on, a storm that never ends, crystal caves.
      Fall off an island and you come back where you last stood, with a little less health.
- [x] The way from isle to isle: the quest marker leads over bridges and stepping stones, into rising air and down again
      (and says which), the map draws the way, and everything in the story can be reached. Five places could not, at
      first: the golden dome, the Golden Harp, the Storm Harp, Stormcrown and the Rook Gate
- [x] Rope bridges that can simply be walked: they were invisible stairs with their railings across
- [x] Galewatch, the lookout on the way to the storm, with Una, her telescope and her drawings
- [x] The Keepers' Stair up to the Temple of First Light, a dome one can walk on, and soft hills in Aerie
- [x] Played through from the first quest to AEGIS by a player who only uses the keys and follows the marker. It found (and
      they are mended): the eighth Viridian Cell that was lost for good once Amber Yards was lit, a next quest that never
      began when the game was closed too soon, saves made in mid-air, a dash into a steep slope that threw Sprig off the isle,
      and a storm bird that waited in her ring while the marker pointed at her nest
- [x] Neon City's marker shows the grav-lift when the way goes up on a roof
- [x] Each age keeps its own map (with its own fog of war), its own sky and light, music and wind
- [x] The game saves which age you are in and starts there again
- [x] Sky Isles restoration: five Windharps and five Aria Crystals. A singing harp clears the Gloom from its
      islands, grows a bridge of wind, frees the rising air and gives +10 max health. Four harps calm the storm,
      and the fifth plays the Song of the Isles. Singing harps are fast-travel points on the map.
- [x] Aerie and the Temple of First Light: 15 people with daily routines, a trader, Elder Wren, Lio, Sister Vela
      and young Orin
- [x] Three new creatures (Stormling, Gale Harrier, Shardling) in 15 camps. A creature knocked off an island
      falls into the clouds.
- [x] Five main quests and three side quests in the Sky Isles. New items (Cloud Bread, Storm Wool, Gale Feathers,
      Shardscales, Aria Crystals), and food can now be eaten from the bag.
- [x] Rising air you can circle up on, and new sounds: harp notes, lightning, screeches, the Song of the Isles

- [x] Neon City (Year 12,000), the city as a place: an island city of about 3.2 by 3.2 km that you reach through
      the Green Door once the Sky Isles are done ("A Light from Far Ahead", then "Year 12,000").
      - About 1,500 buildings (glass towers, office blocks, neon blocks, warehouses, old brick, labs and spires
        up to about 340 m), drawn by the graphics card: thousands of windows, rooms that light up at night,
        neon along the rooflines, signs and screens on the walls, things on the roofs
      - Streets, avenues, crossings, sidewalks and puddles that catch the neon; about 3,700 street lamps
      - 11 named places: Heartline Plaza with the ancient Time Tree, Downtown, Lumen Row (the night market),
        Glimmer Bay with Arcade Pier and its Ferris wheel, Rootwood Park, the Lowlines (the old fen, sunk below
        the streets), Antler Stadium, Amber Yards, Kade Labs, Silverfall Station and Skyline Heights
      - A canal with bridges, a maglev line on pillars, about 250 flying cars in air lanes, 14 grav-lifts that
        carry you up to the rooftops
      - The island ends at a sea wall; past it lie the Glass Sea, the Shield (a curtain of light in the sea that
        is the edge of where you can go) and the far shores of the city (towers you can see but not reach)
      - The city's own music (synths and a drum machine: by day, at night, at the night market, in the Gloom)
        and sounds (the city's hum, flying cars going over)

- [x] Neon City's machines: Glitch Drones (a targeting line, then a laser sweep), Scrap Hounds (a crouch, then a
      pounce), Holo-Wisps (they blink beside you, then burst) and Sentinels (big fists, a ground slam), in 19 camps
- [x] Viridian Cells and Heartline Relays: eight relays, one in each district, guarded and sealed by Gloom
      crystals; eight cells to find (six hidden round the city, one from Vesper, one carried by a Sentinel).
      Plugging one in is a film; the district heals, its Heartline turns green, and the relay is a place to rest
      and travel to. New sounds for the machines and the relays.
- [x] One health rule for all three ages: 100, plus 10 for each shrine, harp and relay

- [x] Neon City's people: Dr. Vesper Kade and her assistants in the lab yard, her robot Byte (it goes with you,
      listens for cells and gives hints on B), the night market Lumen Row with eight stalls (Juno's noodle bar,
      Rook's repairs, Old Sable's fortune tent and more) and 13 people, six more in Heartline Plaza; all with a
      day of their own
- [x] Neon City's quests: The Viridian Cells and Light the Heartlines (main), Spare Parts, Pixel's Drone, A Fortune
      for Shards, The Patrol and What Lies Beneath (side), with three memory stones from the forest's age

- [x] AEGIS, the guardian machine of Neon City (boss): three phases in Antler Stadium behind walls of hard light,
      its films, its memory of the Dark King, and the main quest The Guardian of Neon City

- [x] Sparrow, the hoverboard: Rook builds it round AEGIS's gravity core (a film at his bench), the side quest
      Small Things Fly Best, carving and drifts, boost, the hop and the Gravity Leap, floating down, skimming the
      canals, the spin and rams, its own sounds and hum
- [x] The Lark, Vesper's flying car: the side quest The Lark Flies Again, the film where it wakes on its pad,
      flying anywhere over the city (climb, sink, boost, banking, bumping off towers, landing on roofs), calling
      it with C, its horn and engine hum, and the Sky Rings, a timed run over Glimmer Bay with a best time

- [x] Threads of time, the first one: Orin's Acorn. Planted in the Cradle in Year 0 (its own film), it is the
      Firstday Oak in the forest (a reveal film, roots that have lifted the Cradle's stones, shelf fungus to climb
      to the Acorn Loft and its chest, a stone carved by Orin) and in Neon City (the oldest living thing in
      Rootwood Park, its rail and lanterns and plaque); without the acorn only the stones are there. Its quest has
      its own place in the quest log (Threads of Time), the map shows the oak, and Orin wants to know how it grew

- [x] Threads of time, the second one: the Keepers' Door in the Ruins of Aldermoor. Five Singing Stones hum for the
      Windharps of Year 0, eight roots of light glow for the Heartline Relays of Year 12,000, and when all thirteen
      burn the tower's door opens (a film). Inside: the names of the first Keepers, four paintings that tell what
      became of Orin, a Legendary chest, and something in the last picture that looks back. Its own quest, new talks
      with Elder Rowan and young Orin, and Orin's Ribbon (which opens the last door, and ends the last fight)

- [x] Things to pick up by hand (E): 46 patches of glowcaps in the forest (most of them in Whisperwood; they shine at
      night and grow back), golden branches of heartwood under the Time Tree in every age and beside each shrine,
      harp and relay you have healed, and a wisp by Lake Glimmer with something copper in its glow. With them the
      side quests Lantern Lights and Fennick's Big Catch can be finished (before this, nothing in the game gave what
      they ask for)

## Phase 3: more to play

- [x] Mournwing, the Storm that Weeps, boss of the Sky Isles: a kingfisher as big as a house in the crown of
      Stormcrown, a ring of black rocks with her nest of ships' masts and kites. Three phases on the ground and in the
      air (the beak that sticks in the floor, wings, gusts, dives, feathers of light that can be knocked back at her,
      tears that call lightning, and the eye of the storm), two films, her own sounds and music, the main quest The
      Storm that Weeps between the last harp and Neon City, and what she says when she is free. She gives Halcyon's
      Plume (gliding sinks slower, costs half, and rising air lifts higher) and the ninth armor set
- [x] The Last Evening, a fourth place at the end of time: a mirror sea, a sun that never sets, the bare Time Tree, the
      Court of the Clock, three stopped moments that can be let go (each with its waves of ink and its own film), twelve
      small stopped things, three new creatures (Inkling, Scribe, Inkwell) and two main quests
- [x] The Dark King: a fight in three parts with five films, echoes of the three guardians, the friends who come to help, the
      hands of the great clock, six Keepers to wake, his own music, and an end that no weapon can bring
- [x] The ending: the ribbon, the last page (Sprig turns it), six goodbyes, the first sunset; the way home through all the
      ages; Lantern Night with guests from every age, the lanterns, the curtain call and the last lantern. All of it is
      played in the game's own world, and every part can be skipped
- [x] After the story: the free evening of Lantern Night and a picture of everybody, new words for everybody in every age,
      the Heart in every Tree and no Gloom in the skies, Lost and Found, more Lantern Nights, and the mornings at the end
      of time with old Orin
- [ ] More regions, enemies and bosses (a corrupted beetle)
- [x] Sixteen weapons in nine kinds (sword, greatblade, hammer, staff, scythe, spear, twin blades, gauntlets, chain
      bell), each with its own model, combo, charged blow, air blows, sounds and special move. Fourteen have an
      element (fire, ice, storm, nature, air, water, earth, light, sound, time, dark), two are plain, and two are
      Legendary: the Second Hand (time) and Hush (dark)
- [x] Eleven weapons sleep in resting places in the three ages and are won in a trial each: a ring closes, two waves
      of creatures come, and the weapon joins in itself; the others are bought, given, or hidden behind the threads
      of time
- [x] Three quick slots (1, 2, 3 or the mouse wheel), a Weapons page (T) with a stage where Sprig tries the blows,
      and five levels at three smiths, with tempers to choose between and a bigger special move at level 3
- [x] Armor with five rarities and fusion (5 Common = 1 Uncommon, 4 Uncommon = 1 Rare, 3 Rare = 1 Epic,
      2 Epic = 1 Legendary): nine sets with 2- and 4-piece bonuses and their own looks on the bean, resistance to
      each age's harm, drops from creatures, boss pieces, quest rewards, 34 hidden chests, the Armor page (G) with
      the turning bean, comparisons and the fusion bench, and sounds for all of it
- [x] Nimbus, the last of the cloud dragons: a main quest in six parts (the Wind Stair, being trusted, half a song, tag,
      the fight for the eggs, the first flight), then a steed for all of the Sky Isles that flies, dives, rolls,
      breathes clouds, lands and walks, and catches Sprig when he falls
- [x] Six new islands that only a dragon can reach, seven Sunpearls with a riddle each, two eggs that hatch, three
      runs through wreaths of cloud (one of them a race against the storm bird) and six coats
- [x] The third thread of time, "A Strip of Red": Old Nimbus in the forest, a sky full of dragons, and Dragon Square in
      Neon City
- [x] The Steeds page (Y)
- [x] New clouds and a new sea of clouds for all three ages
- [ ] More steeds: beetle, owl
- [ ] Dungeons, puzzles, races, crafting and building
- [ ] More villages, villagers and side quests in every age

## Phase 4: polish

- [ ] Graphics, animation, lighting and sound
- [ ] Menus and the HUD
- [ ] Speed on slower computers
- [ ] More save slots
