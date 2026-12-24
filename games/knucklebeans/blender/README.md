# Making models with Blender (4.0, no window, Python scripts)

```
blender/build.sh foe_chipper.py                                   # runs the script, writes assets/f_chipper.glb
node tools/view.mjs f_chipper --out /tmp/claude-0/s/796632787297/scratchpad/kb/<you>/a.png --views q,front,side,back,qb,game --cols 3 --size 420
node tools/view.mjs f_chipper --out .../run.png --clip move --frames 8 --loop yes --views q,side --size 220
```
Then open the picture (Read tool) and be strict. The whole circle takes about 6 seconds: go round it often.
Always go through `build.sh` (it waits for a free slot of the machine); for browser pictures use `tools/slot.sh node tools/view.mjs ...` when others are busy.

`blender/lib/kb.py` is the kit; read its functions once, they are short. `blender/lib/beanbody.py` (the Bean) is the example of the wanted quality.

## A model in short
```python
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
rig = Rig([('root', None, (0,0,0), (0,0,.1)), ('body', 'root', (0,0,.3), (0,0,.7)), ('legL', 'body', (.15,0,.3), (.15,0,0)), ('legR', 'body', (-.15,0,.3), (-.15,0,0))])
m = Model('chipper')
m.add(loft([R((0,0,.25), .10), R((0,0,.45), .28), R((0,-.03,.75), .22, zig=.03), R((0,-.05,.95), 0)], n=8, col='#ff7a59', stagger=True, flat=True), 'body')
m.both(tube([(.15,0,.3), (.17,.02,.15), (.15,-.05,.03)], [.06,.05,.08], 5, '#fff1d6'), 'legL')      # and the mirror image on legR
rig.bind(m.build())
rig.clip('move', .5, [(0, {'legL': (30,0,0), 'legR': (-30,0,0), 'body': {'l': (0,0,0)}}), (.125, {'body': {'l': (0,0,.08)}}), (.25, {'legL': (-30,0,0), 'legR': (30,0,0), 'body': {'l': (0,0,0)}}), (.375, {'body': {'l': (0,0,.08)}})], loop=True)
export('f_chipper')
```
- **Axes**: Z up, looks to **-Y**, its left is **+X**. Feet on z = 0. Rotations in clips are degrees around the model's own X / Y / Z directions (see `Rig`): X+ leans an upright body forward and swings a hanging limb back.
- **Colours**: `'#hex'`, or `C('#hex', 'metal')` with matte, satin, metal, gold, gem, soft (glow), glow, hot. `zone=1..4` only for beans and cosmetics.
- **Shapes**: `loft`/`R` (limbs, bodies, heads: the work horse), `hull` (from points: the best way to a *designed* chunk), `box` (chamfered), `chunk` (stone), `blob`, `spike` (horns, claws, tufts, leaves), `crystal`, `gem`,
  `plate` (cut from a sheet), `blade` (sharpened), `ring`, `tube`. Then `.zigzag(...)` for jagged borders around a limb, `.patch(...)` for jagged markings, `.cut(...)`, `.paint(...)`, `.simplify(8)` to melt small faces into big irregular ones, `.mirror()`, `.aim(...)`.
- `stagger=True` in `loft` turns quads into crisp triangles between twisted rings; `turn=` per ring breaks regularity; `n` of 5-9 is plenty for most things.
- `m.build()` triangulates, bakes the soft shade and prints the number of triangles. `m.both(part, 'armL')` adds left and right.
- One file per asset; objects without a skeleton (weapons, props) stay at the origin: `m.build()` for each, plus `empty('name', at)` for named points, then `export('w_hammer')`.
- Crowd enemies: exactly **one** `Model`/mesh, one rig, at most 28 bones.
- Bosses may have more parts; put spots that can be hit on bones of their own.

## Clips
`rig.clip(name, seconds, [(time, {bone: pose}, ease)], loop=False, drag={bone: seconds})`. The default curve flows through the keys; `snap`, `out`, `in`, `back`, `spring`, `hold`, `lin` shape the way *to* a key. Give the tips of tails, ears and cloth a `drag`.
A strike is: wind-up (slow, `out`), strike (`snap`, 2-4 frames), hold a little too far, settle (`auto`). Clip names: letters, digits and `_`.
