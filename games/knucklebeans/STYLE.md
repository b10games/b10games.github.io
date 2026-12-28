# KNUCKLEBEANS - style guide (read this before you make anything that can be seen)

The look: **stylised, sculpted, high quality low-poly**. Everything looks as if a master carver cut it out of coloured stone,
wood and gems with a few sure strokes: big clean planes, sharp edges, strong silhouettes, a handful of clean colours, small glowing accents.

Reference pictures (style only, **never the creatures in them**): `$KB_REF/18.jpg`, `$KB_REF/19.jpg`, `$KB_REF/20.jpg`
(`KB_REF=/tmp/claude-0/s/796632787297/scratchpad/kb/ref`). Look at them before you start, and again whenever you judge your own work.

## Three absolute bans
1. **No studs.** No round bumps, pegs, dots, grids or brick patterns on any surface, ever. The pictures come from a game with studs; we have none.
   (Even a decorative row of rivets is banned: use a plate, a wedge or a cut line instead.)
2. **None of the creatures in the pictures**, nor anything close: no foxes, wolves, dogs or cats, no animals with several fluffy tails, no white-and-red
   animals, no rhinos, no horned four-legged stone beasts, no bell collars, no crescent on a forehead.
3. **No textures and no smooth shading.** Colour comes from faces (vertex colours). Every face is flat.

## How the look is made
- **Silhouette first.** Black out the model in your head: is it still clear what it is and which way it looks, at 64 pixels? Exaggerate: big heads, hands, feet and
  weapons; thin waists; clear gaps between arms and body. One shape rules, the rest supports it.
- **Facets are designed, not random.** Big calm planes next to groups of smaller ones (at joints, faces, tips, edges). Irregular polygons of different sizes.
  Never a regular ball, tube or grid: vary ring radii, turn rings, move points. A cylinder with straight sides is a mistake.
- **Taper and bevel everything.** Limbs get wider towards hand and foot. Boxes have chamfered edges and slightly crooked sides. Blades have a ridge and a cut edge.
- **Layers.** Plates over bodies, cuffs, collars, tufts, straps, shoulder pieces, claws and toes as their own shapes that overlap with a clear step. That is where "detailed" comes from.
- **Zigzag borders.** Where two colours meet on a limb, body, blade or cloth, the border is jagged teeth cut into the geometry (as on the paws and tail tips in the pictures).
- **Few, clean colours.** 60 % main colour, 25 % second, 10 % accent, 5 % glow. One light and one dark material on everything. Neighbouring faces differ by a hair (the library does it).
- **Glow is rare and small**: eyes, cracks, gems, runes. It means "alive", "magic" or "danger". If everything glows, nothing does.
- **Shade is baked in** by the library (soft dark in corners, a touch darker near the ground), so models sit well in any light.
- **Asymmetry** makes it hand-made: one bigger shoulder plate, a chipped edge, a tilted crown.

## Shapes with a meaning
- **Beans are the only round things in the world.** Enemies, weapons and places are angular. Beans are faceted too, but their form is a soft bean.
- Friendly / helpful = wide, low, warm. Fast = narrow, pointing forward. Heavy = wide on top, short legs. Magic = floating pieces.

## Colours (`js/core/palette.js` and `blender/lib/kb.py` have the same ones)
| | |
|---|---|
| Ink (darkest, never pure black) | `#1d1b2e` |
| Bone white | `#f6efe2` |
| Steel light / dark | `#c9d3e6` / `#5a6484` |
| Gold light / dark | `#ffc83d` / `#c9812a` |
| Wood light / dark | `#c98a55` / `#6e4030` |
| Danger (only for warnings and enemy attacks) | `#ff3b30` / `#ff8a3c` |
| XP shards | `#4df0c0` |
| Hearts | `#ff4f7b` |
| Rarity common / rare / epic / legendary | `#cfd6e6` / `#3fa7ff` / `#b45cff` / `#ffb62e` |

Regions
| | light | ground | rock | accent | glow |
|---|---|---|---|---|---|
| 1 Dawnfield (morning) | warm peach sun, light blue sky | `#79cf6b` `#b8e06a` `#3fae86` | `#f1dfc0` `#d9a98a` | coral blossom `#ff8d85` `#ffc2b0` | `#ffe76a` |
| 2 Amber Gorge (afternoon) | golden, turquoise sky | `#f0a254` `#dd7a3d` | `#b9512f` `#7a2e3b` cream bands `#f8dca6` | teal cactus `#2fa79a` | cyan `#3df0e6` |
| 3 Glasspeak (dusk) | violet to teal, aurora | `#eaf3ff` `#bcd9f7` | `#4a4f8f` `#2c2f63` | ice `#7fd0ff` | pink `#ff74d8` |
| 4 The Unfinished Throne (night) | moonlight, stars, clouds below | `#efe9dd` `#cfc6d8` | `#8d86a8` `#3b3a66` | gold `#f5b83d`, navy `#1c2453` | rose `#ff4d8d` |

The colours of the other maps stand in `MAPS.md`.

## Budgets (triangles)
Bean 900-1500 · small enemy 400-900 · big enemy 900-2000 · boss 4000-9000 (the King up to 14000) · weapon 250-900, final forms up to 1600 ·
prop 20-600 · landmark up to 4000 · one region in all (ground + scenery, instances not counted twice) up to 60000.

## Motion
Anticipation, action, follow-through, settle. Nothing starts or stops at the same time everywhere: hips lead, chest follows, head and tips come last.
Attacks: a readable wind-up, a very fast strike (2-4 frames), a held end pose, a soft recovery. Loops must loop without a jump. Nothing alive is ever completely still.

## Judge your own work (every model, every time)
1. View it with `tools/view.mjs` from the front, side, back, three-quarter, and small.
2. Ask: Is the silhouette strong? Do I see big planes *and* small ones? Zigzag borders? Layers? Light and dark? Would it stand next to the pictures without shame?
3. Name the three weakest things and fix them. Do at least three rounds. "It is recognisable" is not enough; it must look **designed**.
