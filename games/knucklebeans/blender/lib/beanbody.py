"""The Bean: its skeleton (shared by every animation file) and its body."""
from kb import *

BONES = [
    ('root', None, (0, 0, 0), (0, 0, .1)),
    ('hips', 'root', (0, 0, .36), (0, 0, .52)),
    ('body1', 'hips', (0, 0, .52), (0, 0, .80)),
    ('body2', 'body1', (0, 0, .80), (0, 0, 1.08)),
    ('body3', 'body2', (0, 0, 1.08), (0, 0, 1.44)),
    ('hat', 'body3', (0, -.05, 1.47), (0, -.05, 1.57), (0, -1, 0)),
    ('face', 'body3', (0, -.33, 1.12), (0, -.33, 1.22), (0, -1, 0)),
    ('eyeL', 'face', (.135, -.335, 1.14), (.135, -.335, 1.24), (0, -1, 0)), ('eyeR', 'face', (-.135, -.335, 1.14), (-.135, -.335, 1.24), (0, -1, 0)),
    ('browL', 'face', (.14, -.36, 1.28), (.14, -.36, 1.34), (0, -1, 0)), ('browR', 'face', (-.14, -.36, 1.28), (-.14, -.36, 1.34), (0, -1, 0)),
    ('mouth', 'face', (0, -.37, .985), (0, -.37, 1.03), (0, -1, 0)),
    ('back', 'body2', (0, .39, .92), (0, .39, 1.02), (0, -1, 0)),
    ('sash1', 'hips', (.30, .24, .56), (.37, .33, .40)), ('sash2', 'sash1', (.37, .33, .40), (.42, .40, .22)),
]
for s, x in (('L', 1), ('R', -1)):
    BONES += [
        ('arm%s1' % s, 'body2', (.345 * x, 0, .83), (.485 * x, .01, .66)),
        ('arm%s2' % s, 'arm%s1' % s, (.485 * x, .01, .66), (.545 * x, -.04, .47)),
        ('hand' + s, 'arm%s2' % s, (.545 * x, -.04, .47), (.56 * x, -.07, .33)),
        ('grip' + s, 'hand' + s, (.555 * x, -.09, .37), (.555 * x, -.09, .47), (0, -1, 0)),
        ('leg%s1' % s, 'hips', (.17 * x, 0, .37), (.18 * x, -.02, .235)),
        ('leg%s2' % s, 'leg%s1' % s, (.18 * x, -.02, .235), (.185 * x, .01, .10)),
        ('foot' + s, 'leg%s2' % s, (.185 * x, .01, .10), (.19 * x, -.19, .04)),
    ]

W1, W2, W3, W4 = C('#ffffff', 'satin', 1), C('#ffffff', 'matte', 2), C('#ffffff', 'satin', 3), C('#ffffff', 'matte', 4)     # colour zones: body, belly, gloves and boots, sash
W1d = C('#dcdcec', 'satin', 1)
WRAP, DARK, EYE = C('#f3ead9'), C('#262238'), C('#fffdf6', 'satin')


def ends(chain, last, rig, reach):
    """weights along a limb whose end belongs to the hand or foot, so that it can stretch without a gap"""
    f, h = along(rig.seg(*chain), .5), rig.head[last]
    def w(co):
        k = 1 - smooth((co - h).length / reach); r = {n: x * (1 - k) for n, x in f(co).items()}; r[last] = r.get(last, 0) + k; return r
    return w


def body(rig, face=True):
    m = Model('bean')
    # the bean itself: a bent bean (belly and head forward, the small of the back in), big calm planes
    prof = [(.265, .16, -.015), (.33, .30, -.012), (.47, .392, -.010), (.655, .412, .002), (.84, .378, .022), (1.02, .352, .026), (1.19, .346, .008), (1.34, .292, -.022), (1.44, .188, -.045), (1.492, .07, -.058)]
    b = loft([R((0, y, z), r, r * (.95 if z < 1 else .97), turn=(8, 0, 5, -4, 3, -3, 4, 0, 6, 0)[i]) for i, (z, r, y) in enumerate(prof)], n=9, col=W1, stagger=True, flat=True, jit=.007, seed=8)
    b.simplify(8)
    b.zigzag((0, -.02, 1.295), (0, -.16, 1), .31, .042, 7, above=W1d, turn=.35)                         # darker cap
    r = [.215, .165, .235, .17, .225, .16, .205, .155, .24, .175, .23, .16, .21, .165]                  # belly: a jagged oval
    b.patch((0, -.38, .715), (0, -1, .06), [(cos(a) * k * .98, sin(a) * k * .94) for k, a in ((k, (i + .3) / len(r) * 2 * pi) for i, k in enumerate(r))], W2)
    m.add(b, along(rig.seg('hips', 'body1', 'body2', 'body3'), .5))
    # sash: a crooked belt, a knot and two tails
    belt = loft([R((0, -.006, .475), .402, .384, turn=4), R((0, -.008, .497), .437, .418, turn=4), R((0, -.008, .578), .440, .42, turn=4), R((0, -.006, .604), .408, .39, turn=4)], n=10, col=W4, flat=True, jit=.006, seed=9)
    belt.rot(4, -5, 0, about=(0, 0, .54)); m.add(belt, {'hips': .55, 'body1': .45})
    m.add(chunk((.18, .15, .17), 12, 4, W4, boxy=.35).rot(20, 0, 30).move(.325, .235, .54), 'hips')
    t1 = loft([R((.33, .27, .55), .035, .03), R((.375, .33, .44), .078, .022), R((.40, .37, .33), .09, .02), R((.43, .40, .19), .102, .018, zig=.026)], n=4, col=W4, side=(1, .6, 0), start=0)
    m.add(t1, along(rig.seg('sash1', 'sash2'), .5))
    t2 = loft([R((.31, .30, .54), .03, .03), R((.30, .37, .43), .068, .02), R((.29, .41, .29), .082, .018, zig=.02)], n=4, col=W4, side=(1, .3, 0), start=0)
    m.add(t2, {'sash1': 1})
    # arms: a tapered arm, wound boxing bandage, a big fist with a thumb
    def limb(p, col, n, chain, soft=.5, **k): return loft(p, n, col, **k).bone(along(rig.seg(*chain), soft))
    m.both(limb([R((.27, .02, .885), .07), R((.355, .012, .825), .100), R((.485, .01, .665), .086, turn=20), R((.545, -.04, .47), .080, turn=8)], W1, 6, ('armL1', 'armL2'), side=(0, -1, 0)), ends(('armL1', 'armL2'), 'handL', rig, .18))
    for z, r, tw, tilt in ((.545, .104, 0, 9), (.492, .112, 25, -7)):
        k = (.545 - z) / .103; c = (.526 + .022 * k, -.02 - .026 * k, z)
        m.both(loft([R((0, 0, -.028), r * .92), R((0, 0, -.018), r), R((0, 0, .02), r * 1.01), R((0, 0, .029), r * .92)], 7, WRAP, flat=True).rot(tilt, -12, tw).move(c), 'handL')
    f = fist().rot(4, 8, -8).move(.562, -.085, .345); m.both(f, 'handL')
    # legs: short, then a boot that is wide and heavy at the toe, with a jagged cuff
    m.both(limb([R((.165, 0, .40), .10), R((.18, -.01, .27), .094, turn=20), R((.185, .005, .13), .086, turn=8)], W1, 6, ('legL1', 'legL2'), side=(1, 0, 0)), ends(('legL1', 'legL2'), 'footL', rig, .15))
    m.both(loft([R((.184, .002, .10), .104), R((.184, .0, .165), .120), R((.184, -.002, .215), .114, zig=.022), R((.184, 0, .19), .085)], 8, W3, flat=True, cap0=False), 'footL')
    boot = hull([(-.085, .125, 0), (.085, .125, 0), (.115, -.02, 0), (.13, -.17, 0), (.06, -.265, .0), (-.055, -.27, 0), (-.105, -.17, 0), (-.095, -.02, 0),
                 (-.09, .13, .06), (.09, .13, .06), (.134, -.16, .055), (.06, -.278, .05), (-.055, -.282, .05), (-.11, -.165, .055), (-.075, .09, .135), (.078, .09, .135), (.085, -.06, .145), (-.075, -.06, .145), (.055, -.215, .11), (-.05, -.22, .11)], W3)
    boot.cut((0, 0, .034), (0, 0, -1), DARK).rot(0, 0, 4).move(.186, .005, 0); m.both(boot, 'footL')
    if face: faces(m)
    o = m.build(ao=.55, reach=.42, vary=.03); rig.bind(o); return o


def fist(col=None, wrap=None, k=1.0):
    """a big left fist: hangs down (knuckles to -Z), thumb to -X/-Y"""
    col, wrap = col or W3, wrap or WRAP
    a = hull([(x * k, y * k, z * k) for x, y, z in [
        (-.085, -.150, .095), (.095, -.145, .100), (.130, .110, .105), (-.105, .115, .100),                        # wrist side
        (-.125, -.185, .045), (.135, -.180, .050), (.165, .125, .035), (-.140, .130, .030),
        (-.130, -.190, -.070), (.140, -.185, -.065), (.165, .115, -.085), (-.135, .120, -.090),                    # knuckles
        (-.085, -.135, -.150), (.100, -.130, -.148), (.115, .075, -.150), (-.090, .080, -.152)]], col)
    a.cut((0, -.055 * k, 0), (0, 1, .10)).cut((0, .045 * k, 0), (0, 1, .06))
    a.paint(wrap, lambda c, n: -.055 * k - c.z * .1 < c.y < .045 * k - c.z * .06)                                   # one wide bandage around the fist
    t = hull([(x * k, y * k, z * k) for x, y, z in [(0, .05, .06), (-.055, .045, .035), (-.06, -.11, .01), (-.02, -.165, -.02), (.055, -.150, -.045), (.05, -.05, -.05), (-.045, -.06, -.055), (.0, -.155, -.075), (-.05, -.13, -.06), (.03, .02, .045), (.03, -.13, .02)]], col)
    return join(a, t.move(-.115 * k, -.045 * k, .012 * k))


def faces(m):
    """big eyes, thick brows, a small mouth: each on its own bone, so that the game can make faces"""
    def disc(rx, rz, n, t, col, turn=0, sq=2.4):       # a flat many-sided piece that looks to -Y
        return loft([R((0, t, 0), rx, rz, turn=turn, sq=sq), R((0, -t * .2, 0), rx, rz, turn=turn, sq=sq), R((0, -t, 0), rx * .84, rz * .88, turn=turn, sq=sq)], n, col, side=(1, 0, 0))
    m.both(disc(.098, .136, 8, .022, EYE).rot(7, 0, 17).move(.132, -.318, 1.135), 'eyeL')
    m.both(disc(.060, .092, 7, .010, DARK).rot(7, 0, 17).move(.120, -.344, 1.128), 'eyeL')
    g = plate([(-.020, -.018), (.018, -.022), (.023, .016), (-.011, .026)], .008, .003, C('#ffffff', 'soft'))
    m.add(g.copy().rot(7, 0, 17).move(.140, -.3515, 1.168), 'eyeL'); m.add(g.copy().rot(7, 0, -17).move(-.098, -.3555, 1.168), 'eyeR')
    b = hull([(-.100, .03, -.020), (.105, .04, -.004), (.110, .02, .034), (.02, .012, .056), (-.097, .008, .028), (-.090, -.020, -.012), (.092, -.014, .0), (.090, -.018, .026), (.0, -.028, .042), (-.085, -.028, .018)], DARK)
    m.both(b.rot(8, -8, 17).move(.142, -.308, 1.290), 'browL')
    mo = plate([(-.062, .014), (-.045, -.012), (.0, -.024), (.050, -.010), (.070, .024), (.036, .010), (0, .001), (-.034, .003)], .030, .004, DARK)
    m.add(mo.move(0, -.326, .965), 'mouth')
