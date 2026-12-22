# Time Tree: roadmap

What is built and what is still planned. Everything marked done can be played in the browser today.
The design is in [DESIGN.md](DESIGN.md), the original brief in [SPEC.md](SPEC.md).

**Where it stands:** Phase 1 (the foundation in the Magic Forest) is done. Phase 2 is well on the way: the Green
Door at the Time Tree, the time tunnel and the Sky Isles (Year 0) can be played from start to end, with their
people, creatures, Windharps and quests. Neon City (Year 12,000) comes next.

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
- [x] Mossbrook with 15 villagers who keep daily routines (10 of them with their own conversations), and a shop
- [x] The Gloom in 9 zones, 9 Root Shrines, hidden Timeseeds, a planting film and a restoration wave that
      brings back colour, flowers, clear water and creatures
- [x] Quests: 3 main ("A Sprout in Mossbrook", "Seeds in the Dark", "The Blighted Guardian") and 3 side quests
- [x] First boss: Gloamhorn, three phases, with films before and after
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
- [x] Sky Isles (Year 0): 43 floating islands over a sea of clouds, about 3 by 3 km, in 16 named places (Heartspring
      with the young Time Tree, Aerie, Sunfield Isle, the Cascades, the Temple of First Light, the Crystal
      Hollows, Stormcrown, the Orchard, the Old Rookery, Nimbus's Roost, the Sky Road and the five Windharp
      isles). Rivers that run off the edges, bridges, updrafts to glide on, a storm that never ends, crystal caves.
      Fall off an island and you come back where you last stood, with a little less health.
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

Still to do:
- [ ] Neon City (Year 12,000): streets and rooftops, Heartline Relays and Viridian Cells
- [ ] Changes in one age that show up in the others

## Phase 3: more to play

- [ ] More regions, enemies and bosses (beetle, storm roc, city guardian, the Dark King)
- [ ] More weapons (elemental and plain, rare dark ones)
- [ ] Armor with five rarities and fusion (5 Common = 1 Uncommon, 4 Uncommon = 1 Rare, 3 Rare = 1 Epic,
      2 Epic = 1 Legendary), sets and resistances
- [ ] More steeds: beetle, owl, the cloud dragon Nimbus; hoverboard and flying cars in Neon City
- [ ] Dungeons, puzzles, races, crafting and building
- [ ] More villages, villagers and side quests in every age

## Phase 4: polish

- [ ] Graphics, animation, lighting and sound
- [ ] Menus and the HUD
- [ ] Speed on slower computers
- [ ] More save slots
