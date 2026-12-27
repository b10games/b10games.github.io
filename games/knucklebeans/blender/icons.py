"""The upgrade pictures: one small object per upgrade id, about 1 x 1 x 1 around the origin, front is -Y, Z up.
They are only for drawing the atlas (tools/icons.mjs): the glb is moved to the scratch folder and never ships with the game."""
import sys, os, shutil; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *; import kb

SCRATCH = os.environ.get('KB_ICONS', '/tmp/claude-0/s/796632787297/scratchpad/kb/icons')
INK2, CRE, CRE_D = '#26233f', '#fbf1dc', '#d9c3a0'
COR, COR_D = C('#ff5f4c', 'satin'), '#c23e38'
TEA, TEA_D = C('#2fc4b2', 'satin'), '#178078'
GD, GD_D = C('#ffd23f', 'satin'), C('#f09a20', 'satin')
STL, STL_D = C('#c3cde6', 'metal'), C('#66719c', 'metal')
WD, WD_D = '#c98a55', '#7d4a34'
ORA, ORA_D = C('#ffac2e', 'satin'), '#d9721f'
RED, RED_D = C('#ef3b52', 'satin'), '#a8213c'
GRN, GRN_D = C('#74d24e', 'satin'), '#3d8f46'
BLU, BLU_D = C('#4aa8ff', 'satin'), '#2a66c4'
PUR, PUR_D = C('#9b6bf0', 'satin'), '#6441b8'
ICE, ICE_D = C('#bdeeff', 'gem'), C('#62bdf0', 'gem')
YGLOW, OGLOW, CGLOW = C('#ffe14a', 'soft'), C('#ff8a1f', 'glow'), C('#5cf0ff', 'soft')
WHITE, EYE = C('#fffdf6', 'soft'), C('#fffdf6', 'satin')


def one(name, *parts):
    m = Model(name)
    for p in parts: m.add(p)
    return m.build(ground=False, ao=.5, rays=20)


def star(n, r0, r1, turn=0): return [(sin(pi * i / n + turn) * (r1 if i % 2 else r0), cos(pi * i / n + turn) * (r1 if i % 2 else r0)) for i in range(2 * n)]
def sheet(pts, t, col, edge=None, y=0, bev=None): return plate(pts, t, t * .28 if bev is None else bev, col, edge or col).move(0, y, 0)
def bolt(s=1, t=.12, col=YGLOW, edge=GD): return plate([(x * s, z * s) for x, z in [(.04, .5), (.3, .5), (.08, .1), (.27, .1), (-.18, -.5), (-.04, -.05), (-.24, -.05)]], t, .025 * s, col, edge)
def heart(s=1, t=.16, col=RED, edge=RED_D, bulge=.05): return plate([(x * s, z * s) for x, z in [(0, .24), (.14, .38), (.34, .39), (.46, .24), (.45, .04), (.25, -.19), (0, -.42), (-.25, -.19), (-.45, .04), (-.46, .24), (-.34, .39), (-.14, .38)]], t, .05 * s, col, edge, bulge=bulge * s)


def disc(rx, rz, t, col, n=8, y=0):
    return loft([R((0, t + y, 0), rx, rz), R((0, y, 0), rx, rz), R((0, y - t, 0), rx * .82, rz * .84)], n, col, side=(1, 0, 0))


def eye(x, y, z, s=1.0, turn=0, look=(0, 0)):
    e = disc(.088 * s, .12 * s, .022 * s, EYE)
    e += disc(.056 * s, .08 * s, .012 * s, INK2, 7).move(look[0] * s, -.026 * s, look[1] * s - .008 * s)
    e += plate([(-.018 * s, -.016 * s), (.018 * s, -.018 * s), (.02 * s, .018 * s), (-.012 * s, .022 * s)], .008 * s, .002 * s, WHITE).move(look[0] * s + .018 * s, -.042 * s, look[1] * s + .028 * s)
    return e.rot(0, 0, turn).move(x, y, z)


def brow(x, y, z, s, tilt):
    return box((.19 * s, .06 * s, .055 * s), (0, 0, 0), .014 * s, col=INK2).rot(0, tilt, 0).move(x, y, z)


BEAN = [(-.5, 0), (-.47, .22), (-.34, .355), (-.12, .385), (.1, .345), (.3, .30), (.43, .20), (.5, 0)]
def bean(col=ORA, s=1.0, at=(0, 0, 0), eyes=True, mood=0, dark=None, turn=0, mouth=True, n=9, eyecol=None):
    """mood: 1 = grumpy brows. Height s, centre `at`."""
    b = loft([R((0, 0, z), r, r * .92) for z, r in BEAN], n, col, flat=True)
    if dark: b.zigzag((0, 0, -.22), (0, 0, 1), .37, .045, 7, below=dark)
    if eyes:
        for k in (1, -1):
            if eyecol: b += disc(.07, .085, .03, eyecol, 7).move(k * .13, -.33, .11)
            else: b += eye(k * .125, -.325, .11, 1.0, k * 16)
            if mood: b += brow(k * .135, -.355, .255, 1.05, -k * 24)
        if mouth: b += plate([(-.07, .014), (-.04, -.02), (.03, -.024), (.075, .016), (.0, -.002)] if not mood else [(-.075, -.028), (-.04, .014), (.04, .016), (.075, -.026), (0, -.004)], .05, .004, INK2).move(0, -.352, -.075)
    return b.rot(0, 0, turn).scale(s).move(at)


def fist(col=ORA, dark=ORA_D, cuff=CRE, s=1.0):
    """knuckles to the front (-Y), thumb on the left, cuff at the back and below"""
    p = box((.60, .34, .44), (0, .08, -.02), .09, col=col, jit=.006)
    for i in range(4):
        x = -.225 + i * .15; h = [0, .02, .012, -.018][i]
        p += box((.138, .28, .22), (x, -.16, .12 + h), .048, col=col, jit=.004, seed=i)
        p += box((.128, .20, .17), (x, -.17, -.085 + h), .04, col=dark, jit=.004, seed=i + 5)
    p += box((.20, .22, .36), (0, 0, 0), .065, taper=(.82, .85), col=col).rot(0, 60, 0).move(-.17, -.26, -.17)
    p += box((.48, .36, .18), (0, .12, -.33), .06, taper=(1.08, 1.05), col=cuff)
    return p.scale(s)


def flame(base, h, w, col, tip, lean=0, t=.12):
    pts = [(0, -.05), (.45, .06), (.5, .3), (.3, .55), (.38, .52), (.2, .75), (lean, 1.0), (-.08, .66), (-.3, .80), (-.26, .5), (-.48, .42), (-.44, .1)]
    return plate([(x * w, z * h) for x, z in pts], t, .035, col, tip, bulge=.04).move(base)


def crystalp(base, tip, r, col=ICE, n=5): return crystal(base, tip, r, n, waist=.66, foot=.7, col=col)


# 1 Heavy Hands: a fist that lugs an iron weight
w = loft([R((0, 0, -.55), .40, .24, sq=5), R((0, 0, -.50), .44, .28, sq=5), R((0, 0, -.08), .30, .20, sq=5), R((0, 0, -.03), .25, .16, sq=5)], 8, STL_D, flat=True)
one('heavy', w, ring(.19, .065, 8, 4, STL, ry=.065).rot(90, 0, 0).move(0, 0, .05), fist(s=.82).rot(0, 0, 0).move(0, -.02, .32), sheet([(-.13, -.37), (.13, -.37), (.08, -.22), (-.08, -.22)], .05, GD, y=-.26))
# 2 Quick Hands: a punch with speed streaks
def streak(x, z, l, h, col=WHITE): return sheet([(x - l, z), (x, z + h), (x + .05, z), (x, z - h)], .07, col)
one('quick', fist(s=.95).rot(0, 0, 68).move(.2, 0, 0), streak(-.19, .25, .46, .065, CGLOW), streak(-.22, .0, .58, .075), streak(-.19, -.26, .42, .065, CGLOW))
# 3 Long Arms: a stretched-out accordion arm
seg = []
for i in range(5):
    t = i / 4; p = (-.62 + .78 * t, 0, -.52 + .66 * t)
    seg.append(loft([R((0, 0, -.075), .085), R((0, 0, 0), .20 if i % 2 == 0 else .15), R((0, 0, .075), .085)], 8, TEA if i % 2 == 0 else CRE, side=(1, 0, 0)).rot(0, 50, 0).move(p))
one('reach', *seg, fist(s=.9).rot(0, 0, 0).rot(0, 50, 0).move(.36, 0, .34))
# 4 Sharp Eye
alm = [(-.62, 0), (-.36, .25), (0, .37), (.36, .27), (.62, 0), (.34, -.27), (0, -.35), (-.34, -.25)]
one('crit', sheet(alm, .16, EYE, INK2, bev=.07), disc(.25, .27, .05, BLU, 10, -.085), disc(.135, .165, .03, INK2, 8, -.135), sheet(star(4, .17, .04), .03, WHITE, y=-.18).move(.12, 0, .13),
    *[spike((x, 0, z), (x * 1.5, 0, z + h), .055, 4, col=INK2) for x, z, h in ((-.34, .26, .20), (0, .37, .24), (.34, .27, .20))],
    tube([(-.66, -.03, .0), (-.36, -.07, .28), (0, -.08, .41), (.36, -.07, .30), (.66, -.03, .0)], [.03, .06, .07, .06, .03], 5, PUR_D))
# 5 Weak Spot: a target with a dart in the middle and a crack
rings = [disc(r, r, .05, c, 14, -i * .045) for i, (r, c) in enumerate(((.50, RED), (.38, CRE), (.26, RED), (.13, GD)))]
one('critx', *rings, spike((.0, -.19, 0), (.30, -.50, .22), .06, 6, col=STL), loft([R((.24, -.44, .175), .045), R((.42, -.62, .31), .045)], 6, WD_D),
    *[sheet([(0, 0), (.20, .03), (.27, .17), (.07, .13)], .03, TEA).rot(0, a, 0).move(.40, -.63, .30) for a in (0, -115, 125)],
    sheet([(-.02, -.12), (-.15, -.22), (-.11, -.26), (-.28, -.42), (-.23, -.46), (-.06, -.29), (-.10, -.25), (.04, -.13)], .03, INK2, y=-.215))
# 6 Grand Finale: a fist in front of a big bang
one('finale', sheet(star(10, .66, .40), .09, C('#ff5f4c', 'satin'), '#ff8a3c', y=.22), sheet(star(10, .47, .28, pi / 10), .07, YGLOW, GD, y=.12), fist(C('#8a5cf0', 'satin'), '#5d3ab8', CRE, .68).move(0, -.12, -.02),
    *[sheet(star(4, .14, .045), .05, WHITE, y=-.1).move(x, 0, z) for x, z in ((.48, .42), (-.47, -.40))])
# 7 Rhythm: two beamed notes
def note(x, z, col, dk): return loft([R((0, .11, 0), .19, .14), R((0, -.11, 0), .19, .14)], 8, col, side=(1, 0, 0)).rot(0, -22, 0).move(x, 0, z), box((.085, .10, .66), (x + .14, 0, z + .34), .025, col=dk)
one('rhythm', *note(-.33, -.34, COR, COR_D), *note(.26, -.20, TEA, TEA_D), sheet([(-.235, .32), (.445, .48), (.445, .29), (-.235, .13)], .14, GD, GD_D),
    sheet(star(4, .13, .04), .05, YGLOW).move(-.40, 0, .34))
# 8 Running Start: a bean at full speed
foot = lambda x, z, a, col: box((.30, .24, .16), (0, 0, 0), .06, col=col).rot(0, a, 0).move(x, -.02, z)
one('running', bean(ORA, .82, (0, 0, 0), dark=ORA_D, mouth=True).rot(0, 24, 0).rot(0, 0, 18).move(.14, 0, .05), foot(.38, -.40, -15, COR_D), foot(-.14, -.34, 50, COR),
    streak(-.22, .26, .36, .055, CGLOW), streak(-.30, .02, .40, .065), streak(-.34, -.22, .28, .055, CGLOW))
# 9 Clean Cut: a crystal stone sliced in two by one stroke
def half(sgn):
    s = chunk((.82, .60, .82), 18, 4, BLU, boxy=.35); s.cut((0, 0, 0), (-.55, 0, .83), keep='pos' if sgn > 0 else 'neg')
    s.paint(C('#e4fbff', 'soft'), lambda c, n: abs(n.x * -.55 + n.z * .83) > .97 and abs(c.x * -.55 + c.z * .83) < .02)
    return s.rot(16 * (sgn > 0), 0, 0).move(.02 * sgn - .07 * sgn, 0, .15 * sgn)
one('clean', half(1), half(-1), sheet([(-.72, -.50), (-.02, -.06), (.74, .50), (.04, -.02)], .05, WHITE, y=-.33), sheet(star(4, .17, .045), .05, YGLOW, y=-.36).move(.45, 0, .32))
# 10 Domino: three tiles tipping into each other
def tile(x, a, col, col2):
    t = box((.19, .36, .72), (0, 0, .36), .04, col=col); t += box((.20, .37, .05), (0, 0, .36), .008, col=INK2); t += box((.11, .372, .20), (0, 0, .54), .012, col=col2); t += box((.11, .372, .20), (0, 0, .18), .012, col=col2)
    return t.rot(0, 0, -28).rot(0, a, 0).move(x, 0, -.38)
one('domino', tile(-.46, 34, COR, CRE), tile(-.03, 17, GD, CRE), tile(.40, 0, TEA, CRE), sheet([(-.48, .44), (-.2, .52), (-.24, .60), (.02, .50), (-.19, .34), (-.19, .43), (-.45, .36)], .06, WHITE))
# 11 Crown Breaker: a crown broken in two
def crownhalf(k):
    o = [(0, -.28), (.46, -.28), (.56, .36), (.33, .08), (.20, .40), (.04, .10), (.10, -.02), (-.02, -.10), (.08, -.18)]
    p = plate([(x * k, z) for x, z in (o if k > 0 else [(0, -.28), (.46, -.28), (.56, .36), (.33, .08), (.20, .40), (.04, .10), (.10, -.02), (-.02, -.10), (.08, -.18)])], .26, .05, GD, GD_D)
    p += box((.44, .31, .12), (k * .26, 0, -.25), .03, col=GD_D); p += gem(.085, .12, 6, (0, 0, 0), C('#ff4d8d', 'hot')).rot(90, 0, 0).move(k * .27, -.17, -.09)
    return p.rot(0, k * 13, 0).move(k * .09, 0, 0)
one('crown', crownhalf(1), crownhalf(-1), sheet([(-.05, .50), (.03, .28), (-.04, .26), (.05, .02), (-.09, .22), (-.02, .25), (-.12, .48)], .08, WHITE, y=-.1))
# 12 Ember Knuckles
one('ember', flame((0, .20, -.30), 1.0, .95, OGLOW, C('#ff4a1f', 'glow'), .12), flame((.0, .10, -.28), .70, .62, YGLOW, OGLOW, -.1), fist(C('#d8433a', 'satin'), '#8f2632', INK2, .78).rot(0, -12, 0).move(0, -.16, -.20))
# 13 Cold Fingers
one('frost', fist(C('#63b9f2', 'satin'), '#2f74c0', CRE, .88).move(0, 0, -.14),
    *[crystalp(a, b, r, c) for a, b, r, c in (((-.18, .02, .02), (-.38, -.02, .60), .11, ICE), ((.02, .04, .06), (.05, .0, .70), .13, ICE_D), ((.20, .02, .0), (.50, -.02, .46), .10, ICE), ((.26, .05, -.20), (.60, .0, -.05), .08, ICE_D))],
    *[spike((x, -.29, -.14), (x, -.30, -.14 - h), .05, 4, col=ICE) for x, h in ((-.13, .18), (.07, .26), (.19, .14))])
# 14 Static Socks
sk = loft([R((-.04, 0, .50), .21, .19), R((-.04, 0, .34), .20, .18, col=CRE), R((-.04, 0, .26), .195, .175, col=TEA), R((-.04, 0, .12), .19, .17, col=CRE), R((-.04, 0, .04), .19, .17, col=TEA), R((-.04, 0, -.20), .21, .19), R((.06, 0, -.34), .22, .20, col=TEA), R((.28, 0, -.40), .19, .17, col=COR), R((.48, 0, -.40), .13, .12), R((.54, 0, -.40), 0)], 8, TEA, side=(0, 1, 0))
cf = loft([R((-.04, 0, .42), .245, .225), R((-.04, 0, .56), .25, .23), R((-.04, 0, .57), .17, .15, col=INK2)], 8, COR, side=(0, 1, 0), flat=True)
one('static', sk.move(-.14, 0, 0), cf.move(-.14, 0, 0), bolt(.74).rot(0, 8, 0).move(.37, -.14, .14), bolt(.42).rot(0, -30, 0).move(-.52, -.14, -.22))
# 15 Pocket Twister
tw = []
for i, (z, r, x) in enumerate(((-.46, .10, .06), (-.30, .17, -.07), (-.13, .25, .06), (.06, .34, -.05), (.27, .46, .03))):
    tw.append(loft([R((x * .6, 0, z - .08), r * .55), R((x, 0, z + .01), r), R((x * 1.2, 0, z + .07), r * .78, col=BLU_D)], 9, (C('#eafffb', 'satin'), C('#22b5c9', 'satin'))[i % 2], flat=True).rot(0, 7 if i % 2 else -7, 0, about=(x, 0, z)))
one('twister', *tw, spike((.40, 0, .34), (.66, 0, .48), .07, 4, (0, 0, -.08), col=CRE), spike((-.36, 0, .10), (-.62, 0, .0), .06, 4, (0, 0, .07), col=TEA), chunk((.14, .12, .12), 9, 2, GD, (-.48, -.1, .34)), chunk((.11, .10, .10), 8, 5, COR, (.40, -.15, -.20)))
# 16 Aftershock: the ground breaks open
def slab(k, a): return hull([(0, -.34, -.34), (k * .58, -.28, -.32), (k * .64, .28, -.30), (0, .34, -.34), (.04 * k, -.30, -.10), (k * .56, -.24, -.12), (k * .60, .24, -.10), (.08 * k, .30, -.10), (k * .34, -.1, -.46), (k * .1, 0, -.52)], WD_D).paint_top(GRN, .7).rot(0, -k * a, 0).move(k * .07, 0, 0)
one('after', slab(1, 13), slab(-1, 13), sheet([(-.13, -.40), (-.02, -.20), (-.11, -.10), (.0, -.02), (.13, -.12), (.05, -.20), (.12, -.40)], .30, OGLOW, C('#ff5a1f', 'glow'), y=-.14),
    crystalp((0, 0, -.15), (-.03, 0, .62), .18, CRE), crystalp((-.10, -.03, -.2), (-.48, 0, .28), .14, CRE_D), crystalp((.10, -.03, -.2), (.50, 0, .34), .14, CRE_D),
    chunk((.17, .15, .15), 10, 3, WD, (-.46, -.1, .50)), chunk((.13, .12, .12), 9, 8, STL, (.36, -.1, .56)))
# 17 Sneeze Spores: a puffball mushroom that sneezes a green cloud
cap = loft([R((0, 0, -.04), .26, col=CRE_D), R((0, 0, -.03), .43), R((0, 0, .10), .40, turn=12), R((0, 0, .26), .27, turn=20), R((0, 0, .34), 0)], 9, PUR, flat=True)
st = loft([R((0, 0, -.48), .19), R((0, 0, -.36), .16), R((0, 0, -.02), .13)], 8, CRE, flat=True)
m1 = join(st, cap, eye(-.075, -.135, -.21, .72, -14), eye(.075, -.135, -.21, .72, 14)).rot(0, -14, 0).move(-.16, 0, -.02)
one('spores', m1, chunk((.36, .32, .34), 16, 3, C('#9ee64a', 'soft'), (.34, -.12, .24), boxy=.15), chunk((.26, .24, .24), 13, 6, GRN, (.50, -.10, .00), boxy=.15), chunk((.22, .2, .21), 12, 9, GRN_D, (.14, -.1, .46), boxy=.15), chunk((.13, .12, .12), 9, 2, C('#9ee64a', 'soft'), (.55, -.15, .48)))
# 18 Echo Strike: a punch and its rings going out
def arc(r, th, col, a0=-48, a1=48):
    return ring(r, th, 7, 4, col, a0=a0, a1=a1, taper=lambda t: .45 + .75 * sin(pi * t)).rot(90, 0, 0)
one('echo', fist(s=.90).rot(0, 0, 62).move(-.36, -.05, -.02), arc(.36, .055, CRE).move(-.10, 0, 0), arc(.55, .065, CGLOW).move(-.10, 0, 0), arc(.74, .072, BLU).move(-.10, 0, 0))
# 19 Your Own Shadow
one('shadow', bean(C('#6a48c8', 'satin'), 1.02, (.24, .30, .10), dark='#43298c', eyecol=C('#ff5fd0', 'hot'), mouth=False), bean(ORA, .80, (-.17, -.18, -.12), dark=ORA_D))
# 20 Old Friends: a friendly ghost fist
gh = fist(C('#8ff2ea', 'soft'), C('#4cc9d8', 'soft'), C('#d8fffa', 'soft'), .82).move(0, 0, .12)
tail = loft([R((0, .08, -.16), .22, .16), R((-.08, .08, -.32), .17, .12), R((-.02, .08, -.44), .09, .07), R((-.26, .08, -.56), 0)], 7, C('#4cc9d8', 'soft'))
one('friend', gh, tail, eye(-.11, -.30, .26, .9, -6), eye(.13, -.30, .26, .9, 6), sheet(star(4, .14, .04), .05, WHITE).move(.45, 0, .48), sheet(star(4, .10, .03), .05, CGLOW).move(-.48, 0, -.10))
# 21 Short Fuse: a bomb
bm_ = chunk((.82, .82, .82), 42, 7, C('#4b4a86', 'satin'), (-.08, 0, -.12), boxy=.05)
one('cdr', bm_, loft([R((0, 0, 0), .15), R((0, 0, .13), .14), R((0, 0, .15), .10, col=INK2)], 8, STL, flat=True).rot(0, 38, 0).move(.14, 0, .20),
    tube([(.22, 0, .31), (.30, 0, .44), (.40, 0, .45)], .035, 5, CRE_D), sheet(star(7, .24, .10), .07, OGLOW).move(.44, -.02, .45), sheet(star(7, .13, .06, pi / 7), .05, YGLOW, y=-.07).move(.44, 0, .45),
    sheet([(-.34, .0), (-.31, .08), (-.22, .15), (-.25, .06)], .03, WHITE, y=-.40))
# 22 Restless: a battery filling with power
one('charge', box((.62, .36, .90), (0, 0, -.05), .09, col=GRN_D), box((.66, .40, .10), (0, 0, -.45), .03, col=STL_D), box((.66, .40, .10), (0, 0, .34), .03, col=STL), box((.28, .24, .14), (0, 0, .45), .04, col=STL),
    box((.46, .06, .20), (0, -.19, -.28), .02, col=C('#8dff5a', 'soft')), box((.46, .06, .20), (0, -.19, -.05), .02, col=C('#8dff5a', 'soft')), bolt(.82, .13).rot(0, 6, 0).move(0, -.29, -.02))
# 23 Light Boots
def boot():
    b = loft([R((-.08, 0, .34), .19, .17), R((-.08, 0, .02), .17, .16), R((-.06, 0, -.16), .22, .20), R((-.05, 0, -.26), .22, .2)], 8, COR, flat=True)
    b += loft([R((-.20, 0, -.24), .14, .18), R((.05, 0, -.23), .22, .21), R((.34, 0, -.27), .17, .18), R((.46, 0, -.29), 0)], 8, COR, side=(0, 1, 0))
    b += box((.70, .44, .11), (.10, 0, -.40), .035, col=WD_D); b += loft([R((-.08, 0, .28), .215, .195), R((-.08, 0, .42), .23, .21), R((-.08, 0, .43), .15, .13, col=INK2)], 8, CRE, flat=True)
    return b
wing = [(0, -.06), (-.06, .14), (-.24, .30), (-.52, .40), (-.42, .24), (-.50, .18), (-.34, .08), (-.40, .0), (-.22, -.06), (-.20, -.12)]
one('swift', boot().move(.10, 0, -.04), sheet(wing, .08, EYE, C('#bfe8ff', 'satin'), y=-.23).move(-.08, 0, .10), sheet(wing, .08, C('#bfe8ff', 'satin'), y=.20).rot(0, -10, 0).move(.02, 0, .18))
# 24 Spare Step: a bean that dashes, leaves copies of itself behind, plus one
def plus(s, t, col, edge): return plate([(x * s, z * s) for x, z in [(-.11, .33), (.11, .33), (.11, .11), (.33, .11), (.33, -.11), (.11, -.11), (.11, -.33), (-.11, -.33), (-.11, -.11), (-.33, -.11), (-.33, .11), (-.11, .11)]], t, .035 * s, col, edge)
ghost = lambda x, c, k: bean(c, k, (x, .12, .06), eyes=False).rot(0, 0, 0)
one('step', ghost(-.50, C('#2a66c4', 'satin'), .58), ghost(-.27, C('#4aa8ff', 'satin'), .70), bean(C('#8ff2ea', 'satin'), .84, (.04, -.06, .08), dark=TEA).rot(0, 14, 0),
    plus(.74, .18, GRN, GRN_D).move(.38, -.46, -.27))
# 25 Razor Roll: a bean rolling inside a saw blade
saw = []
for i in range(9): a = 2 * pi * i / 9; saw += [(sin(a) * .42, cos(a) * .42), (sin(a + .50) * .66, cos(a + .50) * .66), (sin(a + .52) * .44, cos(a + .52) * .44)]
one('razor', sheet(saw, .12, STL, C('#eef4ff', 'metal'), bev=.04, y=.08), disc(.36, .36, .07, ORA, 10, -.02), eye(-.12, -.10, .04, 1.1, -5), eye(.14, -.10, .04, 1.1, 5),
    brow(-.13, -.15, .20, 1.1, 20), brow(.15, -.15, .20, 1.1, -20), plate([(-.10, .03), (.10, .04), (.06, -.05), (-.06, -.05)], .05, .008, INK2).move(.01, -.10, -.17))
# 26 Last Second: a stopwatch just before the top
wedge = [(0, 0)] + [(sin(rad(a)) * .33, cos(rad(a)) * .33) for a in (-78, -52, -26, 0)]
one('second', ring(.43, .09, 14, 5, RED).rot(90, 0, 0).move(0, 0, -.08), disc(.40, .40, .06, EYE, 14).move(0, 0, -.08), sheet(wedge, .03, C('#ff8a3c', 'soft'), y=-.07).move(0, 0, -.08),
    box((.16, .16, .14), (0, 0, .45), .03, col=GD_D), box((.30, .20, .10), (0, 0, .55), .035, col=GD), box((.12, .14, .16), (0, 0, 0), .03, col=GD_D).rot(0, 45, 0).move(.36, 0, .33),
    spike((0, -.10, -.08), (-.07, -.10, .26), .05, 4, col=INK2), spike((0, -.10, -.08), (.20, -.10, -.08), .045, 4, col=INK2), gem(.06, .08, 6, (0, 0, 0), GD).rot(90, 0, 0).move(0, -.13, -.08))
# 27 Bean Bounce: a bean springing up
coil = [(cos(i * pi / 3) * .27, sin(i * pi / 3) * .22, -.54 + i * .022) for i in range(17)]
one('bounce', tube(coil, .045, 4, STL), box((.74, .54, .09), (0, 0, -.57), .03, col=COR_D), box((.60, .48, .08), (0, 0, -.15), .03, col=COR), bean(GRN, .68, (0, 0, .28), dark=GRN_D),
    *[spike((k * .34, 0, .0), (k * .56, 0, -.14), .05, 4, col=WHITE) for k in (1, -1)], *[spike((k * .36, 0, .20), (k * .62, 0, .20), .05, 4, col=WHITE) for k in (1, -1)])
# 28 Left Behind: a straw bean on a stick
STRAW, STRAW_D = '#f2cf62', '#c9993a'
sb = bean(STRAW, .80, (0, 0, .08), eyes=False, dark=STRAW_D)
cross = lambda x: join(box((.17, .04, .045), (0, 0, 0), .01, col=INK2).rot(0, 45, 0), box((.17, .04, .045), (0, 0, 0), .01, col=INK2).rot(0, -45, 0)).move(x, -.30, .17)
one('decoy', sb, cross(-.11), cross(.11), *[box((.03, .03, .09), (x, -.31, -.01 - .008 * abs(x * 10)), .006, col=INK2).rot(0, 0, 0) for x in (-.09, -.03, .03, .09)], box((.26, .03, .03), (0, -.31, -.01), .006, col=INK2),
    tube([(0, 0, -.30), (0, 0, -.60)], .06, 5, WD_D), tube([(-.52, 0, -.04), (.52, 0, -.04)], .045, 5, WD),
    *[spike((k * .48, 0, -.04), (k * .68, dy, -.04 + dz), .06, 4, col=STRAW) for k in (1, -1) for dy, dz in ((0, .12), (-.03, -.02), (0, -.15))],
    *[spike((x, 0, .42), (x * 2.6, 0, .66), .065, 4, col=STRAW) for x in (-.08, .0, .09)], *[spike((x, -.02, -.28), (x * 1.5, -.04, -.45), .07, 4, col=STRAW_D) for x in (-.18, 0, .18)],
    box((.18, .05, .16), (0, 0, 0), .01, col=COR).rot(0, 18, 0).move(.17, -.31, -.14))
# 29 Beans Away: a jumping bean that goes bang
mb = bean(C('#d83f4e', 'satin'), .78, (0, 0, .03), mood=1, dark=RED_D)
one('mines', mb.rot(0, 14, 0), tube([(.09, 0, .41), (.18, 0, .55), (.32, 0, .54)], .035, 5, CRE_D), sheet(star(6, .19, .07), .07, YGLOW, OGLOW).move(.39, -.02, .53),
    *[box((.24, .22, .13), (0, 0, 0), .05, col=INK2).rot(0, k * 25, 0).move(k * .22, -.03, -.37) for k in (1, -1)],
    *[spike((x, 0, -.50), (x * 1.6, 0, -.66), .065, 4, col=WHITE) for x in (-.24, 0, .24)])
# 30 Big Bean: a big happy bean with a heart and a plus
one('bean', bean(ORA, 1.12, (-.08, .05, 0), dark=ORA_D), heart(.55, .14).rot(0, 12, 0).move(.37, -.36, -.26), plus(.26, .10, WHITE, CRE).move(.37, -.50, -.25))
# 31 Stubborn: a grumpy bean with folded arms and a headband
tb = bean(C('#7d8ac4', 'satin'), 1.0, (0, 0, .02), mood=1, dark='#55609a')
arm = lambda k, z: join(tube([(k * .38, -.04, -.06), (k * .24, -.36, z), (-k * .20, -.40, z + .02)], [.085, .085, .08], 6, C('#a9b4e8', 'satin')), box((.17, .15, .16), (-k * .23, -.40 - .0, z + .03), .045, col=ORA))
one('tough', tb, arm(1, -.21), arm(-1, -.14), ring(.30, .05, 10, 4, RED, ry=.06).move(0, 0, .345), spike((.28, .08, .34), (.52, .16, .20), .08, 4, col=RED, flat=.4))
# 32 Thick Shell: a bean peeking out of a thick shell
def shellhalf(zs, col): return loft([R((0, 0, z), r, r * .9) for z, r in zs], 9, col, flat=True)
low = shellhalf(((-.52, .0), (-.47, .30), (-.28, .48), (-.06, .50)), TEA).zigzag((0, 0, -.06), (0, 0, 1), .50, .085, 7, below=TEA)
top = shellhalf(((.20, .50), (.34, .44), (.47, .26), (.54, .0)), TEA)
rim = ring(.48, .055, 9, 4, CRE, ry=.07).move(0, 0, -.06); rim2 = ring(.48, .055, 9, 4, CRE, ry=.07).move(0, 0, .22)
one('shell', low, rim, top.rot(-6, 0, 0), rim2.rot(-6, 0, 0), loft([R((0, 0, z), r, r * .9) for z, r in ((-.10, .38), (.10, .37), (.28, .30))], 9, ORA, flat=True), eye(-.14, -.34, .085, 1.0, -16), eye(.14, -.34, .085, 1.0, 16),
    *[spike((x, y, z), (x * 1.5, y, z + .16), .08, 4, col=CRE_D) for x, y, z in ((0, 0, .50), (-.28, 0, .42), (.28, 0, .42))])
# 33 Prickly Mood: a thorn ball in a bad temper
th = [chunk((.70, .66, .70), 30, 3, GRN_D, boxy=.1)]
for x, z, y in ((0, 1, 0), (.72, .72, 0), (-.72, .72, 0), (1, 0, 0), (-1, 0, 0), (.72, -.72, 0), (-.72, -.72, 0), (0, -1, 0), (.55, .25, -.75), (-.55, .25, -.75), (.4, .8, -.45), (-.45, -.75, -.5), (.5, -.7, -.5)):
    d = V((x, y, z)).normalized(); th.append(spike(d * .26, d * .66, .12, 5, col=GRN, tipcol=CRE, at=.6))
one('thorns', *th, eye(-.13, -.34, .02, 1.15, -8), eye(.13, -.34, .02, 1.15, 8), brow(-.14, -.40, .18, 1.2, 25), brow(.14, -.40, .18, 1.2, -25), plate([(-.10, -.03), (-.03, .035), (.0, -.005), (.04, .035), (.10, -.03), (.0, -.045)], .05, .004, INK2).move(0, -.36, -.17))
# 34 Sip of Life: a heart full of juice with a straw
one('sip', heart(1.0, .34, RED, RED_D, .06).move(0, 0, -.10), tube([(.04, 0, .0), (.20, 0, .50), (.45, 0, .60)], .055, 6, CRE), tube([(.158, 0, .37), (.20, 0, .50), (.30, 0, .545)], .064, 6, TEA),
    sheet([(-.33, .02), (-.34, .16), (-.22, .22), (-.25, .08)], .03, WHITE, y=-.245))
# 35 Warm Soup
bowl = loft([R((0, 0, -.50), .20), R((0, 0, -.45), .24, col=BLU), R((0, 0, -.25), .46), R((0, 0, -.06), .54), R((0, 0, .0), .55, col=CRE), R((0, 0, .02), .47, col=CRE), R((0, 0, -.02), .44, col=ORA), R((0, 0, -.01), 0)], 11, BLU_D, flat=True)
steam = [tube([(x, 0, .08), (x + .09, 0, .22), (x - .05, 0, .38), (x + .05, 0, .52 + h)], [.035, .06, .05, .012], 5, EYE) for x, h in ((-.24, -.06), (.02, .08), (.27, -.04))]
one('soup', bowl, *steam, chunk((.17, .15, .10), 10, 2, RED, (-.16, -.12, .02)), chunk((.14, .13, .09), 9, 5, GRN, (.14, -.18, .02)), tube([(.20, .02, -.02), (.62, -.04, .22)], [.04, .055], 5, WD),
    sheet([(-.5, -.17), (-.25, -.12), (0, -.19), (.25, -.12), (.5, -.17), (.46, -.25), (.25, -.21), (0, -.28), (-.25, -.21), (-.46, -.25)], .03, CRE, y=-.485))
# 36 Second Wind: a heart that bursts with light and flies up
one('wind2', sheet(star(12, .66, .38), .07, YGLOW, GD, y=.20), heart(.82, .2).move(0, -.02, -.04), sheet([(0, .28), (.22, .02), (.09, .02), (.09, -.22), (-.09, -.22), (-.09, .02), (-.22, .02)], .07, WHITE, y=-.19))
# 37 Shard Halo
sh = []
for i in range(5):
    a = 2 * pi * i / 5 + .35; c = V((cos(a) * .53, sin(a) * .36, sin(a) * .27 + .02)); d = V((-sin(a) * .2, 0, .34))
    sh.append(crystalp(c - d * .5, c + d * .62, .115, (ICE, ICE_D)[i % 2], 5))
one('halo', bean(ORA, .66, (0, 0, -.02), dark=ORA_D), ring(.52, .018, 16, 4, CGLOW).scale(1, .7, 1).rot(33, 0, 0), *sh)
# 38 Little Buddy: a tiny bean with a big glove beside a big one
one('buddy', bean(ORA, 1.05, (-.22, .22, .06), dark=ORA_D, turn=8), bean(TEA, .60, (.26, -.30, -.26), mood=1, dark=TEA_D),
    chunk((.27, .26, .25), 22, 4, RED, (.53, -.40, -.20), boxy=.4), box((.11, .14, .16), (.40, -.40, -.24), .03, col=CRE))
# 39 Falling Stars
one('stars', sheet(star(5, .38, .17, pi - .5), .20, YGLOW, GD, bev=.06).move(.22, -.04, -.22), sheet([(.02, .03), (-.62, .56), (-.12, -.14)], .07, OGLOW, y=.10), sheet([(.20, .10), (-.30, .66), (.07, .0)], .06, COR, y=.14),
    sheet([(.10, -.14), (-.58, .14), (.04, -.32)], .06, ORA, y=.12), sheet(star(4, .14, .04), .05, WHITE).move(.45, 0, .34), sheet(star(4, .10, .03), .05, CGLOW).move(-.36, 0, -.30))
# 40 Glass Bean: see-through blue with a big crack
gb = bean(C('#a5e4ff', 'gem'), 1.12, mouth=False, dark=C('#5fb6ee', 'gem'), n=8)
crack = lambda pts, r: tube([(x, y, z) for x, y, z in pts], r, 4, INK2)
one('glass', gb, crack([(.02, -.22, .55), (.13, -.36, .36), (.01, -.40, .24), (.07, -.43, .02), (-.08, -.45, -.14), (.02, -.44, -.28)], [.015, .025, .025, .03, .026, .01]), crack([(.07, -.43, .02), (.22, -.38, -.05), (.34, -.27, -.17)], [.025, .02, .008]),
    crack([(-.08, -.45, -.14), (-.24, -.39, -.18), (-.31, -.32, -.30)], [.022, .018, .008]), crystalp((.38, -.10, .12), (.66, -.14, .34), .085, ICE), crystalp((.45, -.15, -.18), (.64, -.2, -.30), .055, ICE_D),
    sheet([(-.27, -.02), (-.28, -.20), (-.20, -.30), (-.20, -.08)], .02, WHITE, y=-.36))
# 41 Cornered: a fierce bean with its back in a corner
brick = '#8d86b8'
one('corner', box((.14, .72, .95), (-.54, -.02, -.02), .03, col=brick), box((1.0, .14, .95), (-.04, .40, -.02), .03, col='#6b6498'), box((1.1, .9, .10), (-.04, 0, -.54), .03, col='#4e487a'),
    *[box((.02, .73, .04), (-.465, -.02, z), .004, col=INK2) for z in (-.2, .14)], *[box((.90, .02, .04), (.0, .325, z), .004, col=INK2) for z in (-.2, .14)],
    sheet(star(9, .46, .33), .05, C('#ff3b30', 'soft'), y=.20).move(.04, 0, -.04), bean(ORA, .80, (.04, -.08, -.10), mood=1, dark=ORA_D))
# 42 Wild Card: three fanned cards with a big question mark
def card(a, col, edge, y): return plate([(-.27, -.02), (.27, -.02), (.27, .76), (-.27, .76)], .05, .05, col, edge).rot(0, a, 0).move(0, y, -.42)
qm = tube([(-.15, -.14, .16), (-.10, -.14, .30), (.06, -.14, .33), (.16, -.14, .21), (.12, -.14, .07), (.0, -.14, -.01), (.0, -.14, -.11)], .06, 6, PUR)
one('wild', card(-36, TEA, CRE, .10), card(36, COR, CRE, .05), card(0, EYE, GD, -.05), qm, gem(.085, .12, 6, (0, 0, 0), PUR).rot(90, 0, 0).move(0, -.13, -.27))
# 43 Lucky Pebble: a smooth stone with a four-leaf clover
peb = chunk((.96, .62, .56), 26, 11, C('#9aa6cc', 'satin'), (0, 0, -.24), boxy=.15, flatbase=True)
leaf = [(0, .03), (.15, .14), (.21, .31), (.12, .40), (0, .34), (-.12, .40), (-.21, .31), (-.15, .14)]
one('pebble', peb, *[sheet(leaf, .09, GRN, GRN_D).rot(0, a, 0).move(0, -.18, .22) for a in (45, 135, 225, 315)], tube([(0, -.16, .22), (.05, -.2, .02), (.14, -.24, -.06)], .03, 5, GRN_D),
    gem(.07, .09, 6, (0, 0, 0), GD).rot(90, 0, 0).move(0, -.25, .22), sheet(star(4, .15, .04), .05, YGLOW).move(.45, -.1, .26), sheet(star(4, .10, .03), .05, WHITE).move(-.47, -.1, .40))
# 44 Fast Learner: an open book with a glowing shard
def page(k):
    p = sheet([(0, -.34), (k * .56, -.22), (k * .58, .30), (k * .28, .34), (0, .22)], .12, EYE, CRE_D)
    p += sheet([(0, -.41), (k * .64, -.28), (k * .66, .34), (k * .60, .34), (k * .59, -.22), (0, -.35)], .14, BLU, BLU_D, y=.05)
    p += sheet([(k * .03, -.33), (k * .58, -.23), (k * .60, .30), (k * .03, .2)], .05, BLU_D, y=.09)
    for z in (.12, -.02, -.16): p += sheet([(k * .10, z - .02), (k * .46, z + .05), (k * .46, z + .095), (k * .10, z + .025)], .02, INK2, y=-.065)
    return p.rot(0, 0, -k * 14)
one('bookworm', *[page(k).rot(-18, 0, 0).move(0, 0, -.18) for k in (1, -1)], gem(.17, .30, 6, (0, -.08, .40), C('#4df0c0', 'soft')), sheet(star(4, .11, .03), .05, WHITE).move(.33, 0, .48), sheet(star(4, .08, .025), .05, C('#4df0c0', 'soft')).move(-.30, 0, .34))
# 45 Titan Bean: a huge bean above tiny mountains
def peak(x, y, h, r, col):
    p = loft([R((x, y, -.60), r), R((x + .02, y, -.60 + h * .62), r * .40, zig=.03), R((x, y, -.60 + h), 0)], 6, col, flat=True)
    return p.zigzag((x, y, -.60 + h * .64), (0, 0, 1), r * .4, .025, 3, above=CRE)
crn = sheet([(-.17, 0), (.17, 0), (.20, .20), (.09, .09), (0, .23), (-.09, .09), (-.20, .20)], .10, GD, GD_D)
one('titan', bean(ORA, .92, (0, .06, .06), mood=1, dark=ORA_D), crn.move(0, -.02, .48), peak(-.45, -.20, .42, .24, TEA_D), peak(-.18, -.36, .28, .18, BLU_D), peak(.46, -.18, .50, .26, BLU_D), peak(.20, -.36, .26, .17, TEA_D))
# 46 Storm Season
CL = C('#8f93c4', 'satin')
one('storm', chunk((.62, .46, .46), 22, 3, CL, (0, 0, .25), boxy=.2, flatbase=True), chunk((.48, .40, .36), 18, 5, C('#a9adde', 'satin'), (.30, -.04, .17), boxy=.2, flatbase=True), chunk((.46, .40, .34), 18, 8, C('#6e72a8', 'satin'), (-.33, -.02, .17), boxy=.2, flatbase=True),
    bolt(.80, .12).move(.0, -.10, -.24), bolt(.42, .09).rot(0, 25, 0).move(-.40, 0, -.20), bolt(.42, .09).rot(0, -18, 0).move(.43, 0, -.22))
# 47 Gravity Pocket: a swirl that sucks stones in
sw = [disc(.19, .19, .05, C('#140f2c', 'matte'), 10, -.06), ring(.23, .05, 12, 4, C('#ff74d8', 'glow')).rot(90, 0, 0)]
for i in range(4):
    a = i * pi / 2
    pts = [(.20, 0), (.34, .12), (.50, .12), (.62, -.02)]
    sw.append(tube([(cos(a + t) * r, 0, sin(a + t) * r) for r, t in ((.22, 0), (.33, .55), (.45, 1.1), (.56, 1.65))], [.10, .085, .055, .008], 5, (PUR, C('#c9a0ff', 'soft'))[i % 2]))
one('pocket', *sw, chunk((.18, .16, .17), 11, 2, GD, (.45, -.08, .42)), chunk((.15, .14, .14), 10, 6, TEA, (-.46, -.08, -.40)), chunk((.12, .11, .11), 9, 9, COR, (-.45, -.08, .40)), chunk((.10, .1, .1), 8, 4, CRE, (.46, -.08, -.38)))
# 48 Borrowed Time: an hourglass
glass = loft([R((0, 0, -.40), .29), R((0, 0, -.22), .27), R((0, 0, -.02), .065, col=ICE), R((0, 0, .02), .065), R((0, 0, .14), .17), R((0, 0, .15), .18, col=C('#bdeeff', 'satin')), R((0, 0, .40), .29)], 8, ICE, flat=True)
sand = join(loft([R((0, 0, -.41), .305), R((0, 0, -.33), .30), R((0, 0, -.14), 0)], 8, OGLOW if False else C('#ffb52e', 'soft'), flat=True), loft([R((0, 0, .015), .05), R((0, 0, .14), .195), R((0, 0, .24), .235)], 8, C('#ffb52e', 'soft'), flat=True))
glass.cut((0, -.02, 0), (0, -1, 0), keep='neg', fill=False)
one('clock', glass, sand, box((.07, .07, .30), (0, -.05, -.02), .01, col=C('#ffb52e', 'soft')).scale(.45, .45, 1, about=(0, -.05, -.02)), *[loft([R((0, 0, z), .38), R((0, 0, z + .12), .38)], 8, c, flat=True) for z, c in ((-.53, GD_D), (.41, GD))],
    *[tube([(k * .33, -.04, -.43), (k * .33, -.04, .43)], .04, 5, WD) for k in (1, -1)])

out = export('icons')
os.makedirs(SCRATCH, exist_ok=True); shutil.move(out, os.path.join(SCRATCH, 'icons.glb'))
