"""TOTEMPEST: a serpent of stacked totem masks that swims through the sand. Rest pose: the pole stands upright (stone, wind, fire, thunder, head), the rest of the body is below the floor.
Every block is a bone of its own (child of root): the game lays them along a curve (js/game/bosses/totempest.js). face_* = the mask itself (gone when broken), lit_* = its burning eyes and mouth.
The clips only move the head. The prop `mound` is stored a thousand times too small."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

TEAL, TEAL_L, TEAL_D = C('#17b5aa', 'satin'), C('#4fe0cc', 'satin'), '#0d6f7c'
POSTC, POST_L, POST_D, CREAMC, RAW = C('#613070', 'satin'), '#8a4f9c', '#331841', '#ffeccb', '#dba372'
RD, RD_D, OR, YE = C('#e8402a', 'satin'), '#9c1f34', C('#ff8a2e', 'satin'), '#ffc52e'
NV, NV_D, GO, GO_D = C('#2c3f9e', 'satin'), '#1b2360', C('#ffc62b', 'satin'), '#d98a24'
ST1, ST2, ST3 = '#a394c4', '#6f5f94', '#473a68'
WINE, CLAW = '#6b1440', '#2c2446'
CY, CYH = C('#3df0e6', 'glow'), C('#d8fffb', 'hot')
LIT = {'stone': C('#c58bff', 'glow'), 'wind': C('#7ff4ff', 'glow'), 'fire': C('#ff8f2a', 'glow'), 'thunder': C('#fff07a', 'glow')}
T = (0, 0, 0)
AT = {'stone': .75, 'wind': 2.22, 'fire': 3.69, 'thunder': 5.16, 'v1': -.62, 'v2': -1.82, 'v3': -2.90, 'tail': -3.80}
HZ = 6.02
B = [('root', None, T, (0, 0, .5)), ('head', 'root', (0, 0, HZ), (0, 0, HZ + 1)), ('jaw', 'head', (0, .12, HZ + .34), (0, -1.9, HZ + .20)), ('crest', 'head', (0, .30, HZ + 1.15), (0, .9, HZ + 2.8)), ('crestL', 'head', (.75, .35, HZ + .6), (1.5, 1.0, HZ + .8)), ('crestR', 'head', (-.75, .35, HZ + .6), (-1.5, 1.0, HZ + .8)),
     ('browL', 'head', (.45, -.62, HZ + .98), (.9, -.3, HZ + 1.1)), ('browR', 'head', (-.45, -.62, HZ + .98), (-.9, -.3, HZ + 1.1)), ('tongue', 'jaw', (0, -.5, HZ + .28), (0, -1.7, HZ + .28))]
for n in ('thunder', 'fire', 'wind', 'stone'): B += [('seg_' + n, 'root', (0, 0, AT[n]), (0, 0, AT[n] + .6)), ('face_' + n, 'seg_' + n, (0, -.4, AT[n]), (0, -1.0, AT[n])), ('lit_' + n, 'face_' + n, (0, -.4, AT[n]), (0, -1.0, AT[n]))]
B += [('seg_' + n, 'root', (0, 0, AT[n]), (0, 0, AT[n] + .5)) for n in ('v1', 'v2', 'v3', 'tail')]
rig = Puppet(B, 'totempest_rig', soft={'crest': (2.6, .2, 0, 24), 'crestL': (2.2, .2, 0, 30), 'crestR': (2.35, .2, 0, 30), 'tongue': (1.8, .15, 2, 40)})
m = Model('totempest')


def leaf(w, h, col, edge=None, t=.07, top=.62, mid=.34, low=.70, lw=.74, ridge=.055, tip=None, at=.55, bev=.05):
    """a carved blade that hangs down from the origin and looks to -Y; tip = colour of its lower end (jagged border)"""
    o = [(-w * top / 2, 0), (w * top / 2, 0), (w / 2, -h * mid), (w * lw / 2, -h * low), (0, -h), (-w * lw / 2, -h * low), (-w / 2, -h * mid)]
    p = hull([(x, y * t, z) for y in (0,) for x, z in o] + [(q.x, -t, q.y) for q in kb._offset(o, bev)] + [(0, -t - ridge, -h * .20), (0, -t - ridge, -h * .62)], col); p.bm.normal_update()
    if edge: p.paint(edge, lambda c, n: abs(n.y) < .80)
    if tip:
        a = w * .30
        for s in (1, -1): p.cut((0, 0, -h * at - a * .5), (s * a, 0, -w / 2))
        p.paint(tip, lambda c, n: c.z < -h * at - a * .5 + a * abs(c.x) / (w / 2))
    return p


def fan(at, blades, lean=0, out=0):
    """blades = [(degrees from up, length, width, colours)] in one plane that looks to -Y, leaning back by `lean`"""
    return join(*[leaf(w, L, c[0], c[1], t=.07, ridge=.06, tip=c[2], at=.58, lw=.92, low=.62, mid=.42, top=.42).rot(0, 180 + a, 0).move(sin(rad(a)) * out, .03 * (i % 2), cos(rad(a)) * out) for i, (a, L, w, c) in enumerate(blades)]).rot(-lean, 0, 0).move(at)


def sym(pts, col): return hull([q for x, y, z in pts for q in ((x, y, z), (-x, y, z))], col)
def put(part, n, bone): return m.add(part.move(0, 0, AT[n]), bone)
def pair(part, n, bone): p = part.move(0, 0, AT[n]); m.add(p, bone); q = p.mirror(); m.add(q, bone)
def flat(o, y, col, t=0): return tile(o, t, min(.02, t * .4), col).move(0, y, 0)
def mir(o): return [(-x, z) for x, z in o]


def drum(r, h, col, seed=1, trim=CREAMC, zig=None):
    """a block of the body: eight sides, a pale collar at both ends, a dark joint between the blocks"""
    p = loft([R((0, 0, -h * .50), r * .66, r * .62, col=trim), R((0, 0, -h * .44), r * 1.02, r * .98, col=trim), R((0, 0, -h * .30), r * 1.05, r * 1.0, col=col), R((0, 0, 0), r * 1.10, r * 1.05, turn=4), R((0, 0, h * .30), r * 1.04, r, col=trim), R((0, 0, h * .44), r * 1.0, r * .96, col=trim), R((0, 0, h * .48), r * .62, r * .60, col=POST_D), R((0, 0, h * .56), r * .56, r * .54)], 8, col, flat=True, jit=.012, seed=seed)
    if zig: p.zigzag((0, 0, 0), (0, 0, 1), r * 1.08, h * .10, 6, below=zig)
    return clean(p)


# ------------------------------------------------------------------ the blocks under the masks: raw wood in front, blades on the back
for i, n in enumerate(('thunder', 'fire', 'wind', 'stone')):
    p = drum(.80, 1.44, POSTC, i + 2, zig=POST_L); p.patch((0, -.85, .02), (0, -1, 0), [(-.52, -.38), (-.22, -.48), (.10, -.36), (.40, -.50), (.55, -.20), (.46, .10), (.56, .40), (.20, .34), (-.05, .48), (-.36, .36), (-.58, .42), (-.48, .0)], RAW, depth=.6)
    p.patch((-.05, -.86, .0), (0, -1, 0), [(-.05, -.34), (.05, -.08), (.16, -.14), (.06, .06), (.12, .30), (-.03, .12), (-.12, .20), (-.06, .0)], WINE, depth=.6); put(p, n, 'seg_' + n)
    for s, k in ((0, 1), (1, .82), (-1, .82)): put(leaf(.62 * k, 1.05 * k, TEAL if s else (OR, TEAL_L, GO, ST1)[i], CREAMC, t=.09, tip=TEAL_D if s else RD, ridge=.07).rot(-38, 0, 0).rot(0, 0, 180 + 44 * s).move(sin(rad(44 * s)) * .74, cos(rad(44 * s)) * .74, .46), n, 'seg_' + n)
for i, (n, r, h) in enumerate((('v1', .76, 1.22), ('v2', .66, 1.10), ('v3', .55, .98))):
    put(drum(r, h, POSTC if i % 2 else TEAL, i + 7, zig=POST_L if i % 2 else TEAL_D), n, 'seg_' + n)
    for s in (0,): put(leaf(.52 * r / .7, .9 * r / .7, (GO, TEAL, OR)[i] if not s else TEAL_L, CREAMC, t=.08, tip=RD, ridge=.06).rot(-40, 0, 0).rot(0, 0, 180 + 48 * s).move(sin(rad(48 * s)) * r * .92, cos(rad(48 * s)) * r * .92, h * .32), n, 'seg_' + n)
for i, (z, r) in enumerate(((.10, .44), (-.38, .36), (-.78, .28))): put(drum(r, .46, GO if i % 2 else POSTC, i + 11).move(0, 0, z), 'tail', 'seg_tail')
for s in (0, 90): put(leaf(.62, 1.25, GO, CREAMC, t=.09, tip=RD, ridge=.07, top=.3).rot(0, 0, s).move(0, 0, -.96), 'tail', 'seg_tail')

# ------------------------------------------------------------------ STONE: square, one heavy brow, tusks from below
f = 'face_stone'; put(sym([(1.08, -.42, -.60), (1.10, -.42, .56), (.98, -.98, -.52), (1.0, -.96, .46), (.52, -1.06, .52), (.50, -1.08, -.60), (.90, -.40, .66), (.88, -.40, -.68)], ST1), 'stone', f)
put(sym([(1.16, -.90, .22), (1.14, -.90, .58), (1.02, -1.24, .20), (.98, -1.18, .50), (.18, -1.30, .10), (.20, -1.26, .42), (1.10, -.62, .60)], ST2), 'stone', f); put(sym([(.20, -1.05, -.24), (.13, -1.05, .30), (.24, -1.34, -.22), (.10, -1.36, .16), (.16, -1.20, -.30)], ST2), 'stone', f)
put(sym([(.98, -1.02, -.66), (.92, -1.00, -.40), (.80, -1.26, -.62), (.76, -1.22, -.42), (.60, -.96, -.72)], ST3), 'stone', f); put(flat([(-.80, -.42), (.80, -.42), (.70, -.24), (.24, -.30), (-.24, -.30), (-.70, -.24)], -1.10, CLAW), 'stone', f)
pair(loft([R((.56, -1.20, -.44), .15, .13), R((.60, -1.26, -.18), .11, .10), R((.55, -1.22, .10), 0)], 4, CREAMC), 'stone', f); pair(hull([(.24, -1.16, -.44), (.40, -1.16, -.44), (.25, -1.22, -.26), (.38, -1.22, -.28), (.32, -1.10, -.24)], CREAMC), 'stone', f)
e = [(.30, -.06), (.72, .0), (.76, .20), (.32, .12)]; pair(flat(e, -1.115, CLAW), 'stone', f); pair(flat([(.36, -.02), (.68, .03), (.70, .17), (.37, .09)], -1.135, LIT['stone']), 'stone', 'lit_stone'); put(flat([(-.62, -.39), (.62, -.39), (.55, -.28), (.20, -.33), (-.20, -.33), (-.55, -.28)], -1.125, LIT['stone']), 'stone', 'lit_stone')
ear = hull([(1.04, -.55, -.42), (1.04, -.20, -.40), (1.02, -.58, .46), (1.02, -.18, .50), (1.52, -.60, -.30), (1.50, -.26, -.34), (1.62, -.56, .34), (1.56, -.22, .42), (1.40, -.72, .02)], ST2); chop(ear, (1.50, 0, .30), (.8, -.2, .7), ST1); pair(ear, 'stone', f)

# ------------------------------------------------------------------ WIND: puffed cheeks and a little round mouth, wings for ears
f = 'face_wind'; put(sym([(.95, -.40, -.36), (.98, -.40, .30), (.62, -.42, .66), (.60, -.42, -.66), (.80, -.98, -.30), (.82, -.96, .24), (.46, -1.02, .54), (.44, -1.02, -.56), (.20, -1.10, .10)], TEAL), 'wind', f)
pair(hull([(.30, -.98, -.28), (.36, -1.22, .02), (.62, -1.36, -.06), (.92, -1.18, .0), (1.02, -.92, -.14), (.88, -1.24, -.34), (.60, -1.32, -.44), (.36, -1.16, -.46), (.70, -.94, .16), (.62, -.94, -.60)], CREAMC), 'wind', f)
pair(flat([(.52, -.30), (.74, -.34), (.84, -.18), (.72, -.02), (.54, -.06), (.62, -.14), (.72, -.13), (.74, -.22), (.66, -.25)], -1.375, TEAL_D), 'wind', f)
put(loft([R((0, -.95, -.22), .24, .24), R((0, -1.30, -.22), .20, .20), R((0, -1.46, -.22), .28, .27), R((0, -1.50, -.22), .20, .19), R((0, -1.36, -.22), .14, .14, col=CLAW)], 7, TEAL_D), 'wind', f)
put(loft([R((0, -1.36, -.22), .13, .13), R((0, -1.53, -.22), .18, .18), R((0, -1.60, -.22), 0)], 7, LIT['wind']), 'wind', 'lit_wind')
e = [(.20, .16), (.46, .34), (.76, .20), (.74, .10), (.46, .22), (.22, .07)]; pair(flat(e, -1.10, CLAW, .02), 'wind', f); pair(flat([(.24, .14), (.46, .30), (.72, .18), (.71, .125), (.46, .245), (.25, .09)], -1.135, LIT['wind']), 'wind', 'lit_wind')
for a, L in ((-32, .42), (0, .56), (32, .42)): put(leaf(.30, L, CREAMC, TEAL_L, t=.06, ridge=.05, top=.5).rot(0, 180 + a, 0).move(a * .009, -1.06, .30), 'wind', f)
pair(fan((.86, -.52, .05), [(28, .78, .34, (CREAMC, TEAL_L, TEAL)), (62, 1.0, .38, (CREAMC, TEAL_L, TEAL)), (96, .92, .36, (CREAMC, TEAL_L, TEAL)), (128, .70, .32, (CREAMC, TEAL_L, TEAL))]).rot(0, 0, 0), 'wind', f)

# ------------------------------------------------------------------ FIRE: a roaring mouth, flames all around
f = 'face_fire'; put(sym([(.92, -.40, -.62), (1.02, -.40, .40), (.56, -.42, .68), (.80, -.98, -.54), (.86, -.98, .30), (.42, -1.08, .56), (.30, -1.10, -.62), (.12, -1.14, .20)], RD), 'fire', f)
o = [(-.66, -.52), (.66, -.52), (.76, -.10), (.34, .02), (-.34, .02), (-.76, -.10)]; put(flat(o, -1.115, WINE), 'fire', f); put(flat([(x * .86, z * .80 - .05) for x, z in o], -1.14, LIT['fire']), 'fire', 'lit_fire'); put(flat([(-.34, -.44), (.34, -.44), (.40, -.24), (0, -.14), (-.40, -.24)], -1.155, C('#fff2a8', 'hot')), 'fire', 'lit_fire')
put(sym([(.82, -.98, -.66), (.76, -1.22, -.62), (.70, -1.20, -.44), (.36, -1.26, -.62), (.34, -1.24, -.48), (.60, -.92, -.74)], RD_D), 'fire', f)
for x, L in ((.24, .24), (.54, .36)): pair(loft([R((x, -1.16, .04), .11, .09), R((x * 1.03, -1.22, .04 - L), 0)], 4, CREAMC), 'fire', f)
pair(loft([R((.40, -1.20, -.50), .10, .09), R((.40, -1.25, -.24), 0)], 4, CREAMC), 'fire', f)
put(sym([(.22, -1.06, .02), (.14, -1.06, .34), (.26, -1.30, .06), (.10, -1.32, .20), (.10, -1.28, .02)], RD_D), 'fire', f)
pair(hull([(.12, -1.10, .16), (.92, -.96, .52), (.98, -.94, .34), (.14, -1.28, .20), (.84, -1.18, .56), (.16, -1.24, .38), (.70, -1.08, .68), (.90, -1.14, .42)], OR), 'fire', f)
e = [(.26, .10), (.68, .16), (.78, .36), (.30, .19)]; pair(flat(e, -1.12, CLAW), 'fire', f); pair(flat([(.32, .12), (.66, .17), (.72, .31), (.34, .19)], -1.15, LIT['fire']), 'fire', 'lit_fire')
FL = (OR, YE, YE); pair(fan((.80, -.58, .0), [(18, .78, .38, FL), (52, 1.04, .45, (RD, OR, YE)), (88, .84, .40, FL), (124, .96, .42, (RD, OR, YE))]), 'fire', f)

# ------------------------------------------------------------------ THUNDER: jagged from ear to ear
f = 'face_thunder'; put(sym([(.96, -.40, -.16), (.88, -.40, .54), (.46, -.42, .68), (.50, -.42, -.62), (.82, -.98, -.12), (.76, -.96, .44), (.38, -1.04, .56), (.34, -1.06, -.60), (0, -1.12, .10), (0, -1.04, -.70)], GO), 'thunder', f)
put(tile([(-.86, .34), (-.56, .52), (-.40, .34), (-.16, .54), (0, .36), (.16, .54), (.40, .34), (.56, .52), (.86, .34), (.60, .20), (.42, .10), (.20, .28), (0, .08), (-.20, .28), (-.42, .10), (-.60, .20)][::-1], .10, .03, NV).move(0, -1.06, 0), 'thunder', f)
z = [(-.72, -.16), (-.46, -.36), (-.24, -.18), (0, -.38), (.24, -.18), (.46, -.36), (.72, -.16)]; put(tile(z + [(x * 1.0, y - .20) for x, y in reversed(z)], .06, .015, NV_D).move(0, -1.06, 0), 'thunder', f); put(tile([(x * .92, y - .06) for x, y in z] + [(x * .92, y - .15) for x, y in reversed(z)], 0, 0, LIT['thunder']).move(0, -1.135, 0), 'thunder', 'lit_thunder')
e = [(.20, .0), (.60, .06), (.72, .24), (.40, .14)]; pair(flat(e, -1.125, NV_D), 'thunder', f); pair(flat([(.27, .02), (.58, .075), (.66, .19), (.41, .115)], -1.145, LIT['thunder']), 'thunder', 'lit_thunder')
put(gem(.20, .34, 6, col=CY).rot(90, 0, 0).move(0, -1.16, .50), 'thunder', 'lit_thunder'); put(sym([(.16, -1.02, -.16), (.10, -1.04, .10), (.18, -1.26, -.14), (.07, -1.28, .04)], GO_D), 'thunder', f)
bolt = [(.0, -.18), (.42, .02), (.34, .12), (.86, .34), (.76, .44), (1.36, .92), (.62, .62), (.70, .52), (.18, .36), (.26, .26), (-.06, .16)]; pair(plate(bolt, .16, .04, NV, YE).move(.80, -.62, -.10), 'thunder', f); pair(plate([(x * .62, z * -.55) for x, z in bolt], .14, .035, GO, NV).move(.80, -.54, -.22), 'thunder', f)

# ------------------------------------------------------------------ the head
H = lambda pts: [(x, y, z + HZ) for x, y, z in pts]
m.add(drum(.70, .60, POSTC, 21).move(0, .05, HZ - .02), 'head')
m.add(sym(H([(.52, .72, .10), (.66, .15, .22), (.56, -.40, .36), (.84, .62, .56), (.98, .0, .60), (.80, -.62, .54), (.62, .80, 1.02), (.80, .10, 1.16), (.60, -.52, 1.04), (.24, .60, 1.34), (.32, -.05, 1.44), (.26, -.56, 1.24)]), TEAL), 'head')
sn = sym(H([(.70, -.40, .36), (.62, -.40, .96), (.22, -.40, 1.22), (.64, -1.20, .33), (.52, -1.20, .76), (.20, -1.20, .94), (.52, -1.92, .32), (.42, -1.90, .66), (.16, -1.92, .78), (.24, -2.22, .38), (.18, -2.18, .60)]), TEAL_L); sn.paint(WINE, lambda c, n: n.z < -.7); m.add(sn, 'head')
m.add(sym(H([(.42, -1.70, .62), (.16, -1.40, .93), (.40, -2.02, .60), (.18, -2.24, .60), (.14, -2.06, .84), (.30, -1.72, .84), (.12, -2.30, .44)]), GO), 'head'); m.both(hull(H([(.10, -2.18, .72), (.24, -2.10, .74), (.26, -1.94, .80), (.12, -2.24, .62), (.24, -2.14, .64)]), CLAW), 'head')
for i, (x, y) in enumerate(((.62, -.62), (.60, -.92), (.57, -1.22), (.53, -1.50), (.24, -2.12))): m.both(loft([R((x, y, HZ + .38), .085, .10), R((x * .98, y - .02, HZ + .14), 0)], 4, CREAMC, start=0), 'head')
m.both(loft([R((.46, -1.82, HZ + .42), .13, .15), R((.47, -1.86, HZ + .08), .09, .10), R((.42, -1.78, HZ - .26), 0)], 5, CREAMC), 'head')
jw = sym(H([(.56, .28, .30), (.62, -.40, .30), (.52, -1.30, .28), (.36, -1.92, .28), (.12, -2.08, .28), (.46, .24, .02), (.46, -.45, -.06), (.36, -1.30, -.02), (.18, -1.88, .06)]), POSTC); jw.paint(WINE, lambda c, n: n.z > .8); jw.paint(CREAMC, lambda c, n: n.z < -.75); m.add(jw, 'jaw')
for x, y, L in ((.52, -.80, .20), (.48, -1.10, .22), (.42, -1.42, .20), (.28, -1.90, .34)): m.both(loft([R((x, y, HZ + .24), .075, .09), R((x * .97, y, HZ + .26 + L), 0)], 4, CREAMC, start=0), 'jaw')
m.add(hull(H([(-.15, -.3, .28), (.15, -.3, .28), (-.13, -1.3, .31), (.13, -1.3, .31), (0, -.8, .40), (0, -1.45, .33)]), C('#ff5a78', 'satin')), 'tongue'); m.both(hull(H([(0, -1.35, .30), (.12, -1.28, .30), (.20, -1.86, .34), (.08, -1.40, .37)]), C('#ff5a78', 'satin')), 'tongue')
def onface(p, bone): m.both(p.rot(6, 0, 47).move(.74, -.62, HZ + .76), bone)
onface(tile([(-.34, -.10), (-.10, -.19), (.26, -.14), (.36, .06), (.14, .17), (-.26, .10)], .06, .02, POST_D), 'head'); onface(tile([(-.27, -.07), (-.08, -.14), (.21, -.10), (.28, .05), (.11, .12), (-.20, .07)], 0, 0, CY).move(0, -.066, 0), 'head'); onface(tile([(-.03, -.13), (.05, -.13), (.09, .0), (.05, .11), (-.02, .11), (-.06, .0)], 0, 0, INK).move(0, -.075, 0), 'head')
m.both(hull(H([(.30, -.98, .86), (.74, -.92, .88), (.98, -.50, .98), (1.52, .50, 1.36), (.86, .02, 1.26), (.40, -.60, 1.16), (.92, -.34, 1.18), (.34, -1.00, 1.00), (.70, -.94, 1.02)]), GO), 'browL'); m.both(hull(H([(.42, -.60, 1.14), (.90, -.30, 1.17), (.90, .10, 1.30), (.50, .06, 1.36), (.62, -.26, 1.30)]), RD), 'browL')
m.add(crystal((0, -.42, HZ + 1.06), (0, -.98, HZ + 1.42), .20, 5, col=CY, tipcol=CYH), 'head')
A1, A2, A3 = (TEAL, CREAMC, RD), (CREAMC, TEAL_L, OR), (POST_L, CREAMC, GO)
m.add(fan((0, .34, HZ + .95), [(-78, 1.55, .46, A2), (-52, 1.90, .52, A1), (-26, 2.10, .54, A3), (0, 2.35, .60, A1), (26, 2.10, .54, A3), (52, 1.90, .52, A1), (78, 1.55, .46, A2)], lean=20, out=.25), 'crest'); m.add(fan((0, .18, HZ + .95), [(-54, 1.08, .44, (RD, CREAMC, YE)), (-19, 1.28, .46, A2), (19, 1.28, .46, A2), (54, 1.08, .44, (RD, CREAMC, YE))], lean=16, out=.28), 'crest')
o = [(-.62, -.10)] + [(-.62 * cos(pi * i / 6), .62 * sin(pi * i / 6)) for i in range(7)] + [(.62, -.10)]; m.add(hull([(x, .06, z) for x, z in o] + [(x * .84, -.10, z * .84) for x, z in o], GO).rot(-14, 0, 0).move(0, .02, HZ + 1.12), 'crest')
for a, L, w, c in ((-6, .95, .40, A2), (20, 1.20, .44, A1), (46, 1.0, .40, (RD, CREAMC, YE))): m.both(leaf(w, L, c[0], c[1], t=.07, ridge=.06, tip=c[2], top=.45).rot(0, 0, 0).rot(0, -(90 + a), 0).rot(0, 0, 38).move(.72, .30, HZ + .55), 'crestL')
m.build(ao=.62, ground=False, light=.08, reach=1.9); rig.bind(m.obj)

# the sand that is pushed up around him
x = Model('mound'); r = random.Random(5)
for i in range(9): a = i / 9 * 2 * pi; k = r.uniform(.8, 1.25); x.add(chunk((1.4 * k, 1.1 * k, 1.0 * k), 9, i + 3, ('#e8a05a', '#d98446', '#f0b46e')[i % 3], (cos(a) * 1.55, sin(a) * 1.55, .05), .5))
x.add(loft([R((0, 0, -.1), 2.35), R((0, 0, .12), 2.0, turn=9), R((0, 0, .42), 1.45), R((0, 0, .30), 1.1)], 11, '#e6a05c', jit=.09, cap0=False), None); x.build(ao=.5, ground=False); x.obj.scale = (.001,) * 3

# ------------------------------------------------------------------ clips: only the head, the game does the rest
def P(jaw=0, hd=T, crest=0, side=0, brow=0, up=0, tg=0): return {'jaw': (jaw, 0, 0), 'head': hd, 'crest': (crest, 0, 0), 'crestL': (0, 0, -side), 'crestR': (0, 0, side), 'browL': {'r': (0, -brow, 0), 'l': (0, 0, up)}, 'browR': {'r': (0, brow, 0), 'l': (0, 0, up)}, 'tongue': (tg, 0, 0)}
def A(name, dur, keys, **k): rig.act(name, dur, keys, **k)
ST = P(6); SH = lambda t, p, n, a, dt=.09: [(t + dt * i, {**p, 'head': tuple(q + b * (-1) ** i for q, b in zip(p['head'], a))}) for i in range(n)]
A('idle', 2.8, [(0, P(6)), (.5, P(10, (3, 0, 7), 2, 4)), (1.3, P(5, (0, 3, 0), -2, 0)), (1.9, P(14, (4, 0, -8), 3, 6, 4, 0, -10)), (2.05, P(8, (4, 0, -8), 3, 6, 4, 0, -14)), (2.8, P(6))], loop=True)
A('move', 1.2, [(0, P(3, (-4, 0, 0), -26, -26)), (.3, P(8, (2, 0, 5), -30, -30)), (.6, P(3, (-4, 0, 0), -26, -26)), (.9, P(8, (2, 0, -5), -30, -30)), (1.2, P(3, (-4, 0, 0), -26, -26))], loop=True)
RO = P(54, (-24, 0, 0), 22, 34, 14, .04, 18)
A('roar', 2.2, [(0, ST), (.45, P(0, (18, 0, 0), -18, -20, 10), 'out'), (.62, RO, 'back'), *SH(.72, RO, 10, (2, 2, 3)), (1.75, P(20, (-8, 0, 0), 8, 10, 8)), (2.2, ST)])
A('cast', 3.4, [(0, ST), (.5, P(0, (14, 0, 0), -10, -14, 8), 'out'), (.95, P(0, (18, 0, 0), -14, -18, 10)), (1.15, P(34, (-10, 0, 0), 16, 26, 12), 'back'), (2.6, P(30, (-8, 0, 0), 14, 22, 12)), (3.4, ST)])
A('bite', 1.9, [(0, ST), (.55, P(50, (-30, 0, 0), 12, 20, 12), 'out'), (.72, P(58, (-34, 0, 0), 14, 24, 14), 'lin'), (.82, P(0, (24, 0, 0), -26, -28, 10), 'in'), (.96, P(4, (20, 0, 0), -20, -20, 8)), (1.35, P(10, (4, 0, 0), 0, 0, 4)), (1.9, ST)])
A('stun', 1.6, [(1.6 * i / 8, P(26 + 6 * sin(2 * pi * i / 8), (6 * sin(2 * pi * i / 8), 8 * cos(2 * pi * i / 8), 12 * sin(2 * pi * i / 8)), -14, -18, -14, .05, 14)) for i in range(9)], loop=True)
A('intro', 5.0, [(0, P(0, (10, 0, 0), -20, -26, 8)), (2.0, P(0, (10, 0, 0), -20, -26, 8)), (2.9, P(4, (16, 0, 0), -14, -20, 10)), (3.1, RO, 'back'), *SH(3.2, RO, 11, (2, 2, 3)), (4.4, P(16, (-6, 0, 0), 8, 10, 8)), (5.0, ST)])
A('die', 4.4, [(0, P(40, (-20, 0, 0), 10, 20, -14, .06)), *SH(.1, P(44, (-16, 0, 0), 8, 14, -14, .06), 7, (4, 6, 10), .14), (1.3, P(10, (10, 0, 0), -10, -14, -12, .05)), (2.0, P(30, (-18, 0, 12), 0, 0, -16, .07)), (2.6, P(6, (0, 0, 0), -10, -10, -14, .06)), (4.4, P(0, (12, 0, 0), -20, -24, -14, .05))])
export('b_totempest')
