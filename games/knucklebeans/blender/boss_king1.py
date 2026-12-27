"""The Unfinished King, phase 1: the Colossus on his throne -> assets/b_king1.glb
Origin: the middle of the seat's front edge on the arena floor. He looks to -Y. From the waist down he is still one with the block."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boss_king_kit import *

K, EYES = 1.62, (0, 3.4, 20.5)
SHO, ELB, WRI = V((7.0, 5.6, 16.2)), V((12.9, 3.6, 9.9)), V((11.6, -4.6, 3.6))          # left arm in the rest pose
FING = {'idx': (-1.60, 1.08, (1.75, 1.25, 1.05)), 'mid': (-.52, 1.12, (1.95, 1.40, 1.10)), 'rin': (.56, 1.06, (1.80, 1.30, 1.05)), 'pin': (1.56, .96, (1.45, 1.00, .95))}
KNU = -3.5                                                                              # knuckles, seen from the wrist
THUMB = [V((-1.55, -.75, -.25)), V((-2.75, -1.75, -.55)), V((-3.45, -2.95, -.75)), V((-3.75, -4.15, -.85))]


def on(a, b, t): return V(a).lerp(V(b), t)


def bones():
    B = [('root', None, (0, 0, 0), (0, 0, 1)), ('waist1', 'root', (0, 6.6, 8.4), (0, 6.6, 9.3)), ('waist2', 'waist1', (0, 6.5, 9.4), (0, 6.4, 10.3)), ('waist3', 'waist2', (0, 6.3, 10.4), (0, 6.2, 11.2)),
         ('chest', 'waist3', (0, 6.1, 11.4), (0, 5.4, 16.6)), ('chestL', 'chest', (.3, 3.4, 14), (3, 3.2, 14)), ('chestR', 'chest', (-.3, 3.4, 14), (-3, 3.2, 14)), ('heart', 'chest', (0, 5, 14), (0, 5, 15)),
         ('neck', 'chest', (0, 5.4, 17.0), (0, 4.4, 18.6)), *HEAD_BONES(K, EYES), ('chisel', 'root', (-15, 5, 10), (-15, 5, 11)),
         ('cloak1', 'chest', (0, 9.2, 16.6), (0, 10, 13.6)), ('cloak2', 'cloak1', (0, 10, 13.6), (0, 10.4, 11)), ('cloak3', 'cloak2', (0, 10.4, 11), (0, 10.4, 8.6))]
    for s, x in (('L', 1), ('R', -1)):
        f = lambda p: (p[0] * x, p[1], p[2])
        B += [('shoulder' + s, 'chest', f((4.6, 6.2, 16.8)), f((8.6, 6.2, 17.2))), ('arm%s1' % s, 'root', f(on(SHO, ELB, .06)), f(on(SHO, ELB, .74))), ('arm%s2' % s, 'root', f(ELB), f(ELB + V((0, 0, 1)))),
              ('arm%s3' % s, 'root', f(on(ELB, WRI, .14)), f(on(ELB, WRI, .72))), ('clamp' + s, 'root', f(on(ELB, WRI, .74)), f(on(ELB, WRI, .97))), ('hand' + s, 'root', f(WRI), f(WRI + V((0, KNU, 0))))]
        for i in range(1, 5): B.append(('link%s%d' % (s, i), 'root', f((9, 12, 2 + i * 2)), f((9, 12, 3 + i * 2))))      # light between the stones: one metre long, stretched by the animator
        for n, (fx, w, L) in FING.items():
            p = WRI + V((fx, KNU, .05)); pa = 'hand' + s
            for i, l in enumerate(L): B.append(('%s%s%d' % (n, s, i + 1), pa, f(p), f(p + V((0, -l, 0))))); p = p + V((0, -l, 0)); pa = '%s%s%d' % (n, s, i + 1)
        pa = 'hand' + s
        for i in range(3): B.append(('thu%s%d' % (s, i + 1), pa, f(WRI + THUMB[i]), f(WRI + THUMB[i + 1]))); pa = 'thu%s%d' % (s, i + 1)
    return B


def fine_hand():
    """his left hand: finished, almost human"""
    P = []; S = 'L'
    def phal(p, q, w, bone, tip=False):
        d = V(q) - V(p); L = d.length
        g = loft([R((0, 0, -.10), w * .44, w * .42), R((0, 0, .10), w * .56, w * .53), R((0, 0, L * .45), w * .53, w * .50, turn=8), R((0, 0, L * .84), w * .55, w * .52), R((0, 0, L * (1.0 if tip else 1.02)), w * (.30 if tip else .44), w * (.26 if tip else .42))], 6, IV, start=0 if tip else .5)
        P.append((g.aim(d, 0, p), bone))
        k = hull([(-w * .30, .0, -.10), (w * .30, .0, -.10), (w * .40, .0, .16), (-w * .40, .0, .16), (-w * .22, .0, .52), (w * .22, 0, .52), (-w * .22, -w * .20, .06), (w * .22, -w * .20, .06), (0, -w * .13, .42)], IVD).move(0, w * -.42, 0).rot(0, 0, 180); P.append((k.aim(d, 0, p), bone))
        if tip: P.append((plate([(-w * .24, .0), (w * .24, .0), (w * .27, .38), (0, .56), (-w * .27, .38)], .10, .04, C('#fff6ea', 'satin')).rot(0, 0, 180).move(0, w * .43, L * .46).aim(d, 0, p), bone))
    for n, (x, w, L) in FING.items():
        p = V((x, KNU, .05))
        for i, l in enumerate(L): phal(p, p + V((0, -l, 0)), w, '%sL%d' % (n, i + 1), i == 2); p = p + V((0, -l, 0))
    for i in range(3): phal(THUMB[i], THUMB[i + 1], 1.22 - .08 * i, 'thuL%d' % (i + 1), i == 2)
    palm = hull([(-1.0, .5, -.75), (1.0, .5, -.75), (1.15, .5, .55), (-1.15, .5, .55), (-1.75, -.9, -.95), (1.75, -.9, -.95), (1.95, -.9, .45), (-1.75, -.9, .50), (-2.10, -3.3, -.62), (2.02, -3.05, -.62), (2.05, -3.0, .30), (-2.12, -3.35, .36), (-.5, -3.62, .60), (.6, -3.55, .58), (-.5, -1.0, .78), (.5, -1.0, .78)], IV)
    P.append((palm, 'handL')); P.append((hull([(-1.2, -.1, -.9), (-2.3, -1.2, -.95), (-2.35, -2.1, -.7), (-1.2, -2.5, -1.05), (-.5, -1.2, -1.2), (-1.6, -.5, .2), (-2.2, -1.9, .1)], IVD), 'handL')); P.append((hull([(1.0, 0, -.9), (1.9, -1.2, -1.0), (1.8, -2.8, -.9), (.9, -2.6, -1.1), (.6, -1.0, -1.15), (1.6, -1.0, 0)], IVD), 'handL'))
    for n, (x, w, L) in FING.items():       # sinews and knuckles
        P.append((hull([(x * .45 - .12, -.6, .72), (x * .45 + .12, -.6, .72), (x - .30, KNU + .35, .50), (x + .30, KNU + .35, .50), (x, KNU + .5, .84), (x * .5, -1.0, .90)], IVD), 'handL'))
        P.append((hull([(x - w * .46, KNU + .42, .42), (x + w * .46, KNU + .42, .42), (x - w * .46, KNU - .34, .30), (x + w * .46, KNU - .34, .30), (x - .2, KNU + .26, .82), (x + .2, KNU + .26, .82), (x, KNU - .16, .78)], IV), 'handL'))
    return P


def raw_hand():
    """his right hand: nobody can carve the hand that carves"""
    P = []; r = random.Random(4)
    def stone(p, q, w, bone, s, col, tip=False):
        d = V(q) - V(p); L = d.length; w *= 1.08
        b = brick((-w * .52, w * .52), (-w * .50, w * .50), (-.06, L * (1.0 if tip else .96)), col, 5 if tip else 3, .16 if tip else .11, s, .06); P.append((b.aim(d, 0, p), bone))
    c = [RAW, RAWL, RAWD, RAW]; j = 0
    for n, (x, w, L) in FING.items():
        p = V((-x, KNU, .05))
        for i, l in enumerate(L): j += 1; stone(p, p + V((0, -l, 0)), w, '%sR%d' % (n, i + 1), 20 + j, c[(j * 2 + i) % 4], i == 2); p = p + V((0, -l, 0))
    m = lambda v: V((-v.x, v.y, v.z))
    for i in range(3): stone(m(THUMB[i]), m(THUMB[i + 1]), 1.25 - .05 * i, 'thuR%d' % (i + 1), 40 + i, c[i], i == 2)
    P.append((brick((-2.15, 2.2), (-3.45, -1.35), (-.85, .80), RAW, 8, .30, 51, .07), 'handR')); P.append((brick((-1.7, 1.75), (-1.5, .55), (-.95, .98), RAWD, 7, .30, 52, .07), 'handR'))
    P.append((brick((-1.9, .3), (-3.2, -1.7), (.55, 1.12), RAWL, 6, .20, 53, .08), 'handR')); P.append((brick((.6, 2.45), (-2.6, -.3), (-1.05, .2), RAWD, 6, .25, 54, .08), 'handR'))
    palm = P[-4][0]; P.append((skin(palm, [(1.9, -1.6, .5), (.9, -2.0, .8), (1.0, -2.6, .8), (.35, -3.3, .8)], .24, ROSE, (0, 0, 1), .03, 3, .5), 'handR'))
    return P


def arm(raw):
    """upper arm, elbow stone, forearm, golden clamp: each hangs in the air by itself, light shines from the broken ends"""
    P = []; X = -1 if raw else 1; S = 'R' if raw else 'L'; f = lambda p: V((p[0] * X, p[1], p[2])); d1, d2 = f(ELB) - f(SHO), f(WRI) - f(ELB)
    core = lambda r, z0, z1: loft([R((0, 0, z0 - .55), 0), R((0, 0, z0), r), R((0, 0, z1), r), R((0, 0, z1 + .55), 0)], 6, ROSE)
    a1, a3 = on(f(SHO), f(ELB), .06), on(f(ELB), f(WRI), .14)
    if raw:
        u = brick((-1.55, 1.55), (-1.45, 1.45), (0, 5.8), RAW, 10, .45, 61, .10); P += [(u.copy().aim(d1, 0, a1), 'armR1'), (brick((-.2, 1.9), (-1.9, .6), (1.2, 4.6), RAWD, 7, .3, 62, .10).aim(d1, 0, a1), 'armR1')]
        e = brick((-1.45, 1.45), (-1.45, 1.45), (-1.35, 1.25), RAWD, 8, .4, 63, .12); P.append((e.move(f(ELB)), 'armR2'))
        w = brick((-1.75, 1.75), (-1.65, 1.65), (0, 5.9), RAW, 11, .5, 64, .09); P += [(w.copy().aim(d2, 0, a3), 'armR3'), (brick((-2.15, .1), (-2.05, .4), (2.0, 5.4), RAWL, 7, .3, 65, .08).aim(d2, 0, a3), 'armR3')]
        P.append((skin(w, [(.3, -2, .4), (.9, -2, 1.7), (.2, -2, 2.6), (.8, -2, 4.0), (.5, -2, 5.6)], .3, ROSE, (0, -1, 0), .04, 5, .7).aim(d2, 0, a3), 'armR3'))
    else:
        u = loft([R((0, 0, 0), 1.0, .95), R((0, 0, .5), 1.42, 1.32), R((0, -.12, 2.4), 1.68, 1.55, turn=9), R((0, 0, 4.4), 1.36, 1.30, turn=-6), R((0, 0, 5.4), 1.55, 1.45), R((0, 0, 5.8), 1.10, 1.05)], 7, IV, stagger=True).simplify(5); P.append((u.aim(d1, 0, a1), 'armL1'))
        for z, r in ((3.9, 1.62), (4.75, 1.70)): P.append((loft([R((0, 0, z), r * .94), R((0, 0, z + .12), r * 1.04), R((0, 0, z + .42), r * 1.02), R((0, 0, z + .54), r * .9)], 8, GO if z > 4 else NAVY).aim(d1, 0, a1), 'armL1'))
        P.append((chunk((2.5, 2.5, 2.4), 18, 8, IVD, boxy=.35).move(ELB), 'armL2')); P.append((hull([(-.8, 1.0, -.9), (.8, 1.0, -.9), (-.9, .9, .8), (.9, .9, .8), (0, 2.5, .3), (0, 1.8, -.8), (-.5, 1.5, .9), (.5, 1.5, .9)], GO).move(ELB), 'armL2'))
        w = loft([R((0, 0, 0), 1.05, 1.0), R((0, 0, .5), 1.50, 1.42), R((0, .1, 1.9), 1.86, 1.72, turn=8), R((0, 0, 4.0), 1.62, 1.50, turn=-5), R((0, 0, 5.5), 1.72, 1.62), R((0, 0, 5.9), 1.3, 1.2)], 7, IV, stagger=True).simplify(5); P.append((w.aim(d2, 0, a3), 'armL3'))
        g = plate([(-.95, .3), (0, -.35), (.95, .3), (1.25, 2.6), (.8, 4.6), (0, 5.5), (-.8, 4.6), (-1.25, 2.6)], .5, .18, IV, GO, bulge=.28).move(0, -1.66, 0); g + plate([(-.42, 1.2), (.42, 1.2), (.55, 2.6), (0, 4.3), (-.55, 2.6)], .3, .1, NAVY).move(0, -2.02, 0); P.append((g.rot(0, 0, 150).aim(d2, 0, a3), 'armL3'))
    for c, z, b, at, d in ((.62, 5.8, 'arm%s1', a1, d1), (.62, 5.9, 'arm%s3', a3, d2)): P.append((core(c, 0, z).aim(d, 0, at), b % S))
    P.append((loft([R((0, 0, -1.9), 0), R((0, 0, 0), .6), R((0, 0, 1.9), 0)], 6, ROSE).aim(d1 + d2, 0, f(ELB)), 'arm%s2' % S))
    # the clamp: a thick shackle of gold with a wedge that locks it
    c = loft([R((0, 0, .05), 1.95, 1.85), R((0, 0, .22), 2.30, 2.18), R((0, 0, 1.75), 2.42, 2.30), R((0, 0, 1.95), 2.05, 1.95)], 8, GO, jit=.03, seed=4)
    for z in (.42, 1.30): c + loft([R((0, 0, z), 2.30, 2.18), R((0, 0, z + .05), 2.46, 2.34), R((0, 0, z + .22), 2.47, 2.35), R((0, 0, z + .27), 2.32, 2.20)], 8, NAVY, cap0=False, cap1=False)
    c + hull([(-.75, -2.0, -.15), (.75, -2.0, -.15), (-1.0, -2.0, 2.15), (1.0, -2.0, 2.15), (-.55, -2.85, .1), (.55, -2.85, .1), (-.75, -2.95, 1.95), (.75, -2.95, 1.95), (-.9, -1.6, 1), (.9, -1.6, 1)], GO)
    c + gem(.42, .5, 6, col=ROSE).rot(90, 0, 0).move(0, -2.92, 1.15)
    for a in (72, 144, 216, 288): c + hull([(-.42, -2.1, .15), (.42, -2.1, .15), (-.5, -2.1, 1.85), (.5, -2.1, 1.85), (-.24, -2.62, .45), (.24, -2.62, .45), (0, -2.72, 1.6)], GOD).rot(0, 0, a)
    P.append((c.rot(0, 0, 180).aim(d2, 0, on(f(ELB), f(WRI), .76)), 'clamp' + S))
    return P


def shingle(w, h, col=NAVY, hem=GO, seed=1, t=.35, cut=.5):
    """one plate of the cloak: hangs down from (0, 0, 0), pointed hem with a golden edge"""
    r = random.Random(seed); j = lambda a: a * (1 + r.uniform(-.12, .12))
    o = [(-w * .46, 0), (w * .46, 0), (w * .54, -h * .55), (w * .50, -j(h * .84)), (w * .26, -j(h * .74)), (w * .08, -h), (-w * .14, -j(h * .78)), (-w * .34, -j(h * .93)), (-w * .52, -h * .58)]
    p = plate(o, t, t * .35, col, NAVYL if col == NAVY else None, bulge=t * .5)
    if hem: p + plate([(-w * .50, -h * .5), (w * .50, -h * .5)] + [(x * 1.03, z - .10 * h) for x, z in o[2:]], t * .5, t * .15, hem).move(0, t * .30, 0)
    return p


def torso(m):
    # core of light, waist of three loose stones
    m.add(chunk((3.0, 2.6, 4.6), 22, 5, ROSE, (0, 5.2, 13.9), .25), 'heart')
    for i, (d, l, r) in enumerate([((.2, -1, .25), 3.0, .75), ((-.7, -.8, .5), 2.8, .6), ((.9, -.7, .1), 2.7, .6), ((-.5, -.9, -.5), 2.6, .55), ((.5, -.8, -.7), 2.7, .6), ((-1, -.2, -.1), 2.9, .55), ((1, -.1, .6), 2.9, .55), ((.1, -.4, 1), 3.4, .7), ((-.3, -.2, -1), 3.2, .6), ((.0, -1, -.15), 2.3, .5)]):
        v = V(d).normalized(); m.add(crystal(V((0, 5.2, 13.9)) + v * .9, V((0, 5.2, 13.9)) + v * l, r, 5, .5, .7, (ROSE, ROSES, HOT)[i % 3] if i % 3 < 2 else C('#ff79a8', 'glow'), i + 2), 'heart')
    m.add(tube([(0, 6.6, 8.0), (0, 6.4, 10.0), (0, 5.9, 12)], [1.3, .9, 1.2], 5, ROSE), along([('waist1', (0, 6.6, 8.4), (0, 6.6, 9.3)), ('waist2', (0, 6.5, 9.4), (0, 6.4, 10.3)), ('waist3', (0, 6.3, 10.4), (0, 6.2, 11.2))]))
    for b, z, x, y, s, c in (('waist1', 8.45, 3.9, 3.0, 71, RAW), ('waist2', 9.45, 3.25, 2.7, 72, IVD), ('waist3', 10.42, 3.5, 2.9, 73, RAWD)):
        a = brick((-x, x * .96), (6.4 - y, 6.4 + y), (z, z + .90), c, 7, .26, s, .10); a.paint(IV if b != 'waist3' else IVD, lambda p, n: p.x > .4); m.add(a, b)
    # his right half: two raw blocks with a burning seam
    a = slab([(-6.0, 3.6, 13.8), (.10, 3.0, 13.75), (-.12, 2.7, 15.2), (.22, 2.9, 16.3), (-.1, 4.2, 17.3), (-6.2, 4.4, 17.3), (-5.8, 2.7, 16.4), (-5.9, 8.6, 13.9), (-.1, 8.6, 13.9), (-6.2, 8.6, 17.3), (-.1, 8.6, 17.3)], RAW, 6, .45, 81); b = slab([(-4.7, 3.7, 11.1), (.12, 3.2, 11.1), (-.10, 2.9, 12.4), (.16, 3.1, 13.55), (-5.3, 3.4, 13.55), (-4.7, 8.4, 11.1), (0, 8.4, 11.1), (-5.3, 8.4, 13.55), (0, 8.4, 13.55)], RAWD, 5, .45, 82)
    m.add(a, 'chestR'); m.add(b, 'chestR'); m.add(brick((-5.4, -2.6), (2.35, 4.2), (14.4, 16.6), RAWL, 7, .35, 83, .10), 'chestR')
    m.add(skin(b, [(-1.0, 0, 13.4), (-1.6, 0, 12.7), (-1.1, 0, 12.2), (-1.9, 0, 11.4)], .32, ROSE, (0, -1, 0), .05, 6, .6), 'chestR')
    # his left half: a carved breastplate, three ribs of armour, gold
    pec = hull([(.32, 2.5, 14.0), (.10, 2.3, 15.2), (.44, 2.5, 16.3), (.3, 3.6, 17.1), (3.0, 1.95, 15.9), (3.2, 2.05, 14.4), (4.9, 3.3, 16.9), (5.7, 4.0, 16.0), (5.2, 3.7, 14.3), (2.4, 2.9, 13.55), (4.2, 3.6, 13.6), (.5, 3.4, 13.7), (1.0, 6, 16.9), (5.5, 6, 16.9), (5.2, 6, 14)], IV); m.add(pec, 'chestL')
    m.add(plate([(-2.5, 1.35), (-2.35, .2), (-.3, -.62), (1.9, .0), (2.45, 1.2), (2.1, .72), (-.3, -.10), (-2.0, .62)], .5, .14, GO).rot(0, 0, 12).move(2.85, 2.55, 13.95), 'chestL')
    for i, z in enumerate((12.95, 12.2, 11.5)):
        k = 1 - .11 * i; m.add(hull([(.34 - .1 * i, 2.75 + .1 * i, z + .52), (.30 - .1 * i, 2.6 + .1 * i, z - .1), (2.4 * k, 2.65 + .1 * i, z + .62), (2.4 * k, 2.45 + .1 * i, z - .05), (4.4 * k, 3.7, z + .75), (4.5 * k, 3.6, z + .10), (4.5 * k, 6.5, z + .8), (4.5 * k, 6.5, z + .15), (.4, 6, z + .6), (.4, 6, z)], IVD if i % 2 == 0 else IV), 'chestL')
    m.add(hull([(4.0, 4.0, 11.6), (5.4, 5.0, 14.2), (5.6, 5.4, 16.4), (5.0, 8.6, 16.6), (4.4, 8.6, 11.8), (1, 8.8, 16.4), (1, 8.6, 11.6), (3, 5, 12)], IVD), 'chestL')
    # spine side, collar, neck
    m.add(brick((-4.6, 1.2), (7.6, 9.2), (11.4, 17.0), RAWD, 8, .6, 84, .08), 'chest')
    m.add(loft([R((0, 5.5, 16.5), 3.5, 3.0), R((0, 5.4, 16.9), 3.7, 3.2), R((0, 5.2, 17.5), 2.7, 2.5), R((0, 5.1, 17.7), 2.3, 2.1)], 9, GO, flat=True, jit=.05).rot(7, 0, 0, about=(0, 5.4, 17)), 'chest')
    m.add(loft([R((0, 5.2, 16.8), 1.7, 1.6), R((0, 4.9, 18.0), 1.5, 1.45, turn=10), R((0, 4.4, 19.4), 1.65, 1.6)], 7, IVD, flat=True, stagger=True), 'neck')
    # shoulders: three carved plates on the left, a cube of the mountain on the right
    sp = lambda k, z, c, e: hull([V((x * k, y * k, zz * k)) for x, y, zz in [(-1.7, -2.3, -.1), (-1.7, 2.3, -.1), (1.9, -2.6, -.9), (1.9, 2.6, -.9), (3.1, -1.5, -1.9), (3.1, 1.5, -1.9), (-1.5, -1.5, 1.1), (-1.5, 1.5, 1.1), (.9, -1.5, 1.05), (.9, 1.5, 1.05), (2.3, 0, .35), (3.2, 0, -1.7)]], c).move(0, 0, z)
    for k, z, c, dx in ((1.0, -1.45, IVD, .95), (1.10, -.72, NAVY, .55), (1.16, 0, IV, 0)):
        p = sp(k, z, c, None)
        if c == IV: p + trim(p, [V(q) * k for q in ((.3, -2.35, .1), (1.7, -2.25, -.35), (2.75, -1.3, -.85), (2.9, 0, -.5), (2.75, 1.3, -.85), (1.7, 2.25, -.35), (.3, 2.35, .1))], .46, .15, GO, (1, 0, 1.1))
        m.add(p.rot(0, 14, 0).move(6.3 + dx, 6.1, 17.1), 'shoulderL')
    m.add(gem(.8, .9, 7, col=ROSE).rot(74, 0, 38).move(6.1, 3.5, 17.35), 'shoulderL'); m.add(loft([R((0, 0, -.2), 1.25), R((0, 0, .1), 1.3), R((0, 0, .4), .95)], 7, GO).rot(74, 0, 38).move(6.1, 3.72, 17.3), 'shoulderL')
    A = brick((-10.7, -4.9), (2.7, 9.7), (14.5, 19.1), RAW, 6, .55, 91, .03); m.add(strokes(A, (-9.9, 0, 17.9), (.35, 0, -1), 5, (.85, 0, -.1), 1.9, .34, RAWD, seed=3), 'shoulderR'); m.add(skin(A, [(-5.4, 0, 15.0), (-6.4, 0, 15.6), (-6.2, 0, 16.4), (-7.4, 0, 17.0), (-7.2, 0, 17.8), (-8.0, 0, 18.7)], .34, ROSE, (0, -1, 0), .05, 8, .7), 'shoulderR'); m.add(A, 'shoulderR')
    m.add(brick((-10.4, -5.6), (4.5, 9.6), (18.9, 21.4), RAWL, 6, .5, 92, .04), 'shoulderR'); m.add(brick((-9.9, -6.7), (6.3, 9.4), (21.2, 23.2), RAWD, 5, .5, 93, .05), 'shoulderR'); m.add(brick((-11.3, -8.3), (1.9, 5.2), (14.0, 16.4), RAWL, 6, .45, 94, .06), 'shoulderR')
    # cloak: hangs from the left shoulder and down his back
    W = along([('cloak1', (0, 9.2, 16.6), (0, 10, 13.6)), ('cloak2', (0, 10, 13.6), (0, 10.4, 11)), ('cloak3', (0, 10.4, 11), (0, 10.4, 8.6))], .5); n = 0
    for z, y, h, xs in ((10.9, 10.2, 3.4, (-3.6, -.9, 1.9, 4.6, 7.0)), (13.8, 9.9, 3.7, (-4.6, -1.7, 1.2, 4.1, 7.0)), (17.0, 9.4, 4.1, (-3.0, .2, 3.4, 6.6))):
        for x in xs: n += 1; m.add(shingle(3.15, h, NAVY if x > -2.4 else RAWD, GO if x > -2.4 else None, n, .4).rot(-6, 0, x * -1.4).move(x, y, z), W)


def block(m):
    """what he sits in: raw stone with one finished leg and the plan of the other one"""
    m.add(brick((-8.4, 1.3), (1.6, 11.5), (0, 8.2), RAW, 14, 1.0, 101, .05), 'root'); m.add(brick((.2, 8.6), (2.6, 11.5), (0, 7.0), RAWD, 12, .9, 102, .05), 'root')
    f = brick((-7.4, -.9), (-1.0, 3.2), (0, 7.4), RAW, 9, .7, 103, .04); m.add(f, 'root'); m.add(strokes(f, (-6.6, 0, 1.6), (.2, 0, 1), 6, (.72, 0, 0), 1.7, .28, RAWD, seed=6), 'root'); m.add(brick((-8.8, -5.0), (-1.9, 2.6), (0, 3.3), RAWD, 9, .7, 104, .06), 'root'); m.add(brick((-3.6, .4), (-2.4, 1.0), (0, 1.7), RAWL, 8, .45, 105, .08), 'root')
    for w in ([(-6.6, 0, 6.6), (-5.2, 0, 7.1), (-3.0, 0, 7.0), (-1.7, 0, 6.3)], [(-6.3, 0, 6.5), (-6.0, 0, 5.0), (-5.4, 0, 3.6)], [(-2.0, 0, 6.2), (-2.3, 0, 4.6), (-2.6, 0, 2.2)], [(-5.3, 0, 6.0), (-4.2, 0, 5.2), (-3.0, 0, 5.9)]): m.add(skin(f, w, .26, DARK, (0, -1, 0), .03, 7, .8), 'root')      # the plan of a leg
    # finished left leg: thigh plates, knee, greave, foot
    m.add(hull([(2.2, 1.0, 8.5), (5.9, 1.0, 8.4), (1.9, 6.5, 8.9), (6.6, 6.5, 8.8), (1.9, 1.2, 6.2), (6.2, 1.2, 6.2), (1.6, 6.5, 6), (6.8, 6.5, 6), (3.9, .6, 8.8), (4.2, 6.5, 9.4)], IVD), 'root')
    m.add(hull([(2.6, -1.3, 7.6), (5.4, -1.3, 7.6), (4.0, -2.25, 7.4), (2.3, -.3, 8.6), (5.8, -.3, 8.5), (4.0, -.8, 9.0), (2.4, .9, 8.8), (5.8, .9, 8.7), (2.5, -.9, 6.2), (5.5, -.9, 6.2), (4.0, -1.9, 6.0)], IV), 'root')
    m.add(plate([(-1.5, .9), (0, 1.5), (1.5, .9), (1.15, -.5), (0, -1.4), (-1.15, -.5)], .5, .18, GO, GOD, bulge=.25).move(4.0, -2.15, 7.2), 'root')
    m.add(loft([R((4.0, .4, 6.5), 1.75, 1.7), R((4.0, .5, 4.8), 2.0, 2.0, turn=6), R((4.05, .3, 2.6), 1.45, 1.5, turn=-4), R((4.1, .2, 1.1), 1.35, 1.45)], 8, IV, flat=True, stagger=True).simplify(5), 'root')
    g = plate([(-1.25, 6.2), (0, 5.5), (1.25, 6.2), (1.45, 4.2), (.95, 1.8), (0, 1.0), (-.95, 1.8), (-1.45, 4.2)], .6, .2, IV, GO, bulge=.35).move(4.03, -1.35, 0); g + plate([(-.5, 4.9), (0, 4.4), (.5, 4.9), (.55, 3.8), (0, 2.2), (-.55, 3.8)], .3, .1, NAVY).move(4.03, -1.85, 0); m.add(g, 'root')
    m.add(hull([(2.7, 1.8, 0), (5.5, 1.8, 0), (2.5, -2.6, 0), (5.9, -2.6, 0), (2.9, 1.4, 1.6), (5.3, 1.4, 1.6), (3.0, -.9, 1.7), (5.3, -.9, 1.7), (2.6, -2.7, .8), (5.8, -2.7, .8)], IV), 'root')
    for i, (x, w, l) in enumerate(((3.05, 1.0, 1.25), (3.95, .8, 1.2), (4.72, .72, 1.0), (5.42, .7, .75))): m.add(box((w, 1.6, .85), (x, -2.6 - l / 2 + .4, .43), .16, (.8, .85), .03, i, IVD if i % 2 else IV), 'root')
    m.add(plate([(-1.5, .35), (1.5, .35), (1.3, -.35), (-1.3, -.35)], .4, .12, GO).rot(24, 0, 0).move(4.15, -1.7, 1.55), 'root')
    # the cloak over his lap, falling between the knees
    for i, (x, y, z, w, h, rx, rz) in enumerate([(.6, -.9, 5.0, 2.7, 4.2, 3, 4), (-.6, -1.1, 7.0, 2.8, 3.9, 6, -6), (1.4, -1.0, 7.3, 2.6, 3.6, 7, 8), (.3, .2, 8.9, 3.3, 3.4, 26, 0), (7.0, 1.5, 6.4, 2.8, 4.2, 4, 24), (7.2, 2.4, 8.6, 3.0, 3.6, 12, 30), (3.0, 3.4, 9.5, 3.0, 3.2, 62, 10), (5.6, 3.9, 9.3, 3.0, 3.2, 58, 24)]):
        m.add(shingle(w, h, NAVY, GO, 30 + i, .42).rot(-rx, 0, rz).move(x, y, z), 'root')


def chisel_part(L=15.0):
    """his tool: point down, `L` metres long, the middle of the grip at the origin"""
    a = -L * .62; b = L * .38
    p = loft([R((0, 0, a + 3.6), .62), R((0, 0, a + 4.4), .78, turn=8), R((0, 0, b - 4.6), .66, turn=-6), R((0, 0, b - 4.2), .8)], 6, C('#5d6488', 'metal'), flat=True)
    p + blade([(-1.55, a), (1.55, a + .75), (1.05, a + 3.0), (.8, a + 4.6), (-.8, a + 4.6), (-1.05, a + 3.0)], [(-.75, a + 1.35), (.80, a + 1.75), (.62, a + 3.0), (.5, a + 4.3), (-.5, a + 4.3), (-.62, a + 3.0)], 1.0, C('#c9d3e6', 'metal'), C('#f2f5ff', 'metal'))
    p + loft([R((0, 0, b - 4.4), .95), R((0, 0, b - 4.2), 1.15), R((0, 0, b - 3.7), 1.15), R((0, 0, b - 3.5), .9)], 8, GO, flat=True); p + loft([R((0, 0, a + 4.1), 1.0), R((0, 0, a + 4.35), 1.2), R((0, 0, a + 4.8), 1.15), R((0, 0, a + 5.0), .8)], 8, GO, flat=True)
    p + loft([R((0, 0, b - 3.5), .74), R((0, 0, b - 2.0), .86, turn=10), R((0, 0, b - 1.0), .80)], 7, NAVY, flat=True, stagger=True); p + loft([R((0, 0, b - 1.1), .95), R((0, 0, b - .7), 1.35, turn=9), R((0, 0, b - .15), 1.25), R((0, 0, b), .9)], 8, GOD, flat=True, jit=.05)
    p + skin(p, [(.0, 0, a + 2.0), (.12, 0, a + 3.2), (-.1, 0, a + 4.0)], .16, ROSE, (0, -1, 0), .03, 2, .5)
    return p


def build():
    rig = Rig(bones()); m = Model('king1')
    king_head(m, K, EYES, True, (6, 0, 0)); torso(m); block(m)
    for p, b in fine_hand(): m.add(p.move(WRI), b)
    W2 = V((-WRI.x, WRI.y, WRI.z))
    for p, b in raw_hand(): m.add(p.move(W2), b)
    for r in (False, True):
        for p, b in arm(r): m.add(p, b)
    for s, x in (('L', 1), ('R', -1)):
        for i in range(1, 5): m.add(loft([R((0, 0, 0), 0), R((0, 0, .22), .34), R((0, 0, .78), .34), R((0, 0, 1), 0)], 5, ROSE).move(9 * x, 12, 2 + i * 2), 'link%s%d' % (s, i))
    m.add(chisel_part().rot(4, -5, 0).move(-15, 5, 10), 'chisel')
    rig.bind(m.build(reach=5.5)); return rig


# ------------------------------------------------------------------ movement
from boss_king_anim import *

L1, L2 = (ELB - SHO).length, (WRI - ELB).length
FLAT = (0, -1, 0, 0, 0, -1)                                     # a hand: where the fingers point, where the palm looks
BASE = dict(lean=(4, 0, 0), chest=(0, 0, 0), slide=(0, 0, 0), head=(2, 0, 0), jaw=0, brow=(0, 0), lid=(.12, .12), look=(0, 0), open=0, burst=0, crown=(0, 0, 0), chis=0,
            L=(12.6, -5.2, 2.35), R=(-12.8, -5.6, 2.45), La=(-.10, -1, -.16, 0, .16, -1), Ra=(.10, -1, -.16, 0, .16, -1), Lp=(1, .5, .35), Rp=(-1, .5, .35), Lc=(.16, .14, .16, .2), Rc=(.14, .16, .14, .16), Lt=.1, Rt=.1, Ls=5, Rs=4, sho=(0, 0))
SWAP = [('L', 'R'), ('La', 'Ra'), ('Lp', 'Rp'), ('Lc', 'Rc'), ('Lt', 'Rt'), ('Ls', 'Rs')]
FLIP = dict(lean=(1, -1, -1), chest=(1, -1, -1), slide=(-1, 1, 1), head=(1, -1, -1), look=(-1, 1), L=(-1, 1, 1), R=(-1, 1, 1), La=(-1, 1, 1, -1, 1, 1), Ra=(-1, 1, 1, -1, 1, 1), Lp=(-1, 1, 1), Rp=(-1, 1, 1))
def other(keys): return [(k[0], {('sho' + n[3:] if n.startswith('sho') else n): (v[::-1] if n.startswith('sho') else v) for n, v in k[1].items()}) + tuple(k[2:]) for k in mirror(keys, SWAP, FLIP)]
HOME = (eul((4, -5, 0)), V((-15, 5, 10)))                       # where the chisel stands


def solve(p, c, t):
    p.fk('root'); lx, ly, lz = c['lean']; s = V(c['slide']); br = c['burst'][0]
    for b, k in (('waist1', .18), ('waist2', .24), ('waist3', .26)): p.fk(b, (lx * k, ly * k, lz * k), s * .3 + V((0, 0, br * .5)))
    cx, cy, cz = c['chest']; p.fk('chest', (lx * .32 + cx, ly * .32 + cy, lz * .32 + cz), s * .1)
    o = c['open'][0]; p.fk('chestL', (-6 * o, -5 * o, 26 * o), (1.9 * o, -.8 * o, .3 * o)); p.fk('chestR', (-4 * o, 6 * o, -24 * o), (-2.0 * o, -.7 * o, .2 * o)); p.fk('heart', (0, 0, 0), (0, -.6 * o, 0), 1 + .25 * o)
    hx, hy, hz = c['head']; p.fk('neck', (hx * .4, hy * .4, hz * .4)); p.fk('head', (hx * .6, hy * .6, hz * .6)); p.fk('jaw', (c['jaw'][0], 0, 0)); k = c['crown']; p.fk('crown', (k[0], k[1], 0), (0, 0, k[2]))
    for i, S in enumerate('LR'):
        x = 1 if S == 'L' else -1; a = c['brow'][i]; p.fk('brow' + S, (0, a * 7 * x, 0), (0, 0, a * .16)); l = max(-.2, min(1, c['lid'][i])); p.fk('lid' + S, (0, 0, 0), (0, -.02 * l, -.33 * l))
        p.fk('eye' + S, (0, 0, 0), (c['look'][0] * .16, 0, c['look'][1] * .1), (1, 1, max(.02, 1 - max(0, l) * .96)))
        p.fk('shoulder' + S, (0, -c['sho'][i] * 9 * x, 0), (br * 3 * x, 0, c['sho'][i] * .9 + br))
        # floating arm: the stones share the way from the shoulder to the wrist
        A = p.pt('shoulder' + S, (SHO.x * x, SHO.y, SHO.z)); W = V(c[S]); d = W - A; q = max(1, d.length / (.985 * (L1 + L2))); a1, a2 = L1 * q, L2 * q; u = d.normalized(); D = max(d.length, abs(a1 - a2) + .3)
        pole = V(c[S + 'p']); sd = (pole - u * pole.dot(u)).normalized(); h = (a1 * a1 - a2 * a2 + D * D) / (2 * D); E = A + u * h + sd * math.sqrt(max(0, a1 * a1 - h * h))
        S0, E0, W0 = [V((v.x * x, v.y, v.z)) for v in (SHO, ELB, WRI)]; n0 = (E0 - S0).cross(W0 - E0); n = (E - A).cross(W - E); n = n if n.length > .4 else u.cross(sd) * -1
        R1, R2 = turned(E0 - S0, n0, E - A, n), turned(W0 - E0, n0, W - E, n); e1, e2 = (E - A).normalized(), (W - E).normalized()
        f = c[S + 'a']; RH = turned((0, -1, 0), (0, 0, -1), f[:3], f[3:]); out = V((x, -.3, .1)) * br * 6
        p.put('arm%s1' % S, R1, A + e1 * (.06 * L1 + (a1 - L1) * .35) + out * .5); p.put('arm%s2' % S, slerp(R1, R2, .5), E + out * .8); p.put('arm%s3' % S, R2, E + e2 * (.14 * L2 + (a2 - L2) * .55) + out)
        p.put('clamp' + S, R2, W - e2 * .26 * L2 + out); p.put('hand' + S, RH, W + out)
        ends = [(A, p.P['arm%s1' % S]), (p.P['arm%s1' % S] + e1 * 5.9, E - e1 * 1.2), (E + e2 * 1.2, p.P['arm%s3' % S]), (p.P['arm%s3' % S] + e2 * 6, p.P['clamp' + S])]
        for j, (v, w) in enumerate(ends):
            g = w - v; m = g.length if g.dot(e1 if j < 2 else e2) > 0 else .02; p.put('link%s%d' % (S, j + 1), turned((0, 0, 1), (0, -1, 0), g if m > .02 else e1, (0, -1, .2)), v, (max(.45, 1.15 - m * .05), max(.02, m), max(.45, 1.15 - m * .05)))
        spread = c[S + 's'][0]
        for j, fn in enumerate(('idx', 'mid', 'rin', 'pin')):
            k = c[S + 'c'][j]; y = (-1.2, -.35, .45, 1.3)[j] * spread * x
            p.fk('%s%s1' % (fn, S), (k * 78, 0, y)); p.fk('%s%s2' % (fn, S), (k * 98, 0, 0)); p.fk('%s%s3' % (fn, S), (k * 62, 0, 0))
        k = c[S + 't'][0]; p.fk('thu%s1' % S, (16 * k, -38 * k * x, 46 * k * x)); p.fk('thu%s2' % S, (10 * k, -26 * k * x, 42 * k * x)); p.fk('thu%s3' % S, (0, -10 * k * x, 46 * k * x))
    if c['chis'][0] > .5: R = p.R['handR']; p.put('chisel', R @ turned((0, 0, -1), (0, -1, 0), (-1, 0, -.12), (0, -.3, -1)), p.pt('handR', (-WRI.x + .1, WRI.y - 3.6, WRI.z - 1.45)))
    else: p.put('chisel', *HOME)
    for i, b in enumerate(('cloak1', 'cloak2', 'cloak3')): p.fk(b, (-lx * (.30, .2, .15)[i] if lx < 40 else -8, 0, 0))


FIST = dict(c=(1, 1, 1, 1), t=1.0, s=0); OPEN = dict(c=(.02, .0, .02, .04), t=-.1, s=16)
def h(S, pos=None, aim=None, **k):
    """controls of one hand: h('L', (x, y, z), aim, **FIST)"""
    d = {}
    if pos: d[S] = pos
    if aim: d[S + 'a'] = aim
    for n, v in k.items(): d[S + n] = v
    return d


def clips(a):
    def breathe(n=1, k=1.): 
        def f(t, c): s = sin(2 * pi * t * n); c['lean'][0] -= 1.3 * k * s; c['head'][0] += 1.6 * k * sin(2 * pi * t * n - .7); c['sho'][0] += .16 * k * s; c['sho'][1] += .14 * k * sin(2 * pi * t * n - .4); c['slide'][2] += .12 * k * s
        return f
    # --- rest: slow breath, the left hand drums on the floor, he looks from bean to bean
    drum = [(2.9 + i * .09, {'Lc': tuple(.16 - (.22 if j == 3 - i else 0) for j in range(4))}) for i in range(4)] + [(3.35 + i * .07, {'Lc@snap': tuple(.2 if j <= 3 else .16 for j in range(4))}) for i in range(1)]
    a.clip('idle', 6, [(0, {'head': (2, 0, 0), 'look': (0, 0)}), (1.4, {'head': (4, 0, 9), 'look': (.6, 0)}), (2.6, {'head': (4, 1, 8), 'look': (.5, 0)}), (3.6, {'head': (3, 0, -3), 'look': (-.3, 0)}), (4.6, {'head': (4, -2, -10), 'look': (-.6, 0)}), (5.5, {'head': (3, 0, -4), 'look': (-.2, 0)}),
           (2.7, {'Lc': BASE['Lc']}), (3.9, {'Lc': BASE['Lc']})] + drum, loop=True, add=breathe(1 / 3))
    # --- fist: strike at 1.20 s on (9, -24)
    A = (9, -24)
    slam = [(.35, {'lean': (-2, -3, 5), 'head': (6, 0, 14), **h('L', (14, -11, 8), (-.1, -1, .15, 0, -.15, -1), c=(.6, .6, .6, .6), t=.5, s=2)}, 'inout'),
            (.95, {'lean': (-7, -6, 11), 'head': (12, 0, 15), 'sho': (1.2, 0), 'slide': (0, 1.0, .6), 'brow': (-.8, -.8), **h('L', (A[0] + 3.5, A[1] + 9.5, 21.5), (-.1, -.62, .8, 0, -.8, -.6), **FIST), 'Lp': (1, .4, .8)}, 'out'),
            (1.08, {**h('L', (A[0] + 3.2, A[1] + 9, 22.2), (-.1, -.55, .85, 0, -.85, -.55))}, 'inout'),
            (1.20, {'lean': (17, 4, -6), 'head': (6, 0, 10), 'sho': (-.8, 0), 'slide': (0, -1.6, -.4), **h('L', (A[0], A[1] + 3.2, 2.0), (0, -1, -.05, 0, .05, -1), c=(1, 1, 1, 1))}, 'in'),
            (1.27, {**h('L', (A[0], A[1] + 3.2, 2.5))}, 'out'), (1.40, {**h('L', (A[0], A[1] + 3.2, 2.0)), 'lean': (15, 4, -5)}), (2.5, {'lean': (13, 3, -4), 'head': (4, 0, 9), **h('L', (A[0], A[1] + 3.2, 2.0), (0, -1, -.05, 0, .05, -1), **FIST), 'brow': (-.4, -.4), 'slide': (0, -1.4, -.3), 'sho': (-.6, 0)}),
            (2.95, {'lean': (6, 0, 2), **h('L', (12.5, -14, 6), (-.1, -1, -.05, 0, .05, -1), c=(.5, .5, .5, .5), t=.4, s=3)})]
    a.clip('slam_L', 3.5, slam); a.clip('slam_R', 3.5, other(slam))
    # --- palm sweep: the hand stands on its edge and wipes across, round the throne at 25 m; from 1.25 to 2.15 s
    def arc(deg, z=2.6, r=25): return (r * sin(rad(deg)), -r * cos(rad(deg)) + 3.5 * cos(rad(deg)), z)
    def edge(deg, back=0): a_ = rad(deg); f = V((sin(a_ + back), -cos(a_ + back), -.10)); n = V((-cos(a_ + back), -sin(a_ + back), 0)); return (*f, *n)
    sweep = [(.4, {'lean': (0, -4, 12), 'head': (6, 0, 20), **h('L', (19, -8, 9), edge(50), **OPEN)}, 'inout'), (.95, {'lean': (2, -8, 24), 'head': (8, 0, 14), 'slide': (1.2, 0, 0), 'sho': (.8, 0), 'brow': (-.7, -.7), 'Lp': (1, .9, .5), **h('L', arc(70, 4.2, 26), edge(66, .12), **OPEN)}, 'out'),
             (1.22, {'lean': (5, -9, 27), 'head': (8, 0, 12), **h('L', arc(74, 2.7, 26), edge(70, .2), **OPEN)}), (1.70, {'lean': (13, 0, 2), 'head': (6, 0, 2), 'Lp': (1, .7, .6), **h('L', arc(4, 2.6, 25), edge(4, -.25), c=(.10, .08, .10, .12), t=0, s=12)}, 'lin'),
             (2.14, {'lean': (12, 7, -24), 'head': (5, 0, -14), 'slide': (-1.6, -1, 0), **h('L', arc(-62, 2.8, 25), edge(-58, -.3), c=(.12, .1, .12, .14), t=0, s=10)}, 'lin'), (2.34, {**h('L', arc(-70, 4.2, 24), edge(-66, .15)), 'lean': (10, 8, -27)}, 'out'),
             (3.0, {'lean': (8, 5, -18), 'head': (4, 0, -12), 'brow': (-.3, -.3), **h('L', (-13, -20, 5.2), (-.35, -1, -.15, -.6, 0, -1), c=(.2, .2, .2, .2), t=.1, s=6)}), (3.6, {'lean': (5, 1, -4), **h('L', (5, -16, 7.5), (-.1, -1, -.1, -.2, .1, -1))})]
    a.clip('sweep_L', 4.2, sweep); a.clip('sweep_R', 4.2, other(sweep))
    # --- flick: middle finger behind the thumb, let go at 1.05 s, twice more at 1.55 and 2.05
    F = (10.5, -10.5, 2.9); fa = (-.08, -1, .10, -.25, -.1, -1); cock = dict(c=(.34, .86, .30, .30), t=.95, s=4); shot = dict(c=(.30, .02, .28, .28), t=.55, s=4)
    flick = [(.40, {'lean': (9, -4, 7), 'head': (13, 6, 13), 'brow': (-.5, .4), **h('L', (F[0] + .6, F[1] + 2.5, 4.0), fa, **cock)}, 'inout'), (.95, {'lean': (11, -5, 8), 'head': (15, 9, 12), 'slide': (.4, -.8, -.5), **h('L', (F[0], F[1] + 1.6, F[2]), fa, **cock)}, 'out')]
    for t in (1.05, 1.55, 2.05): flick += [(t - .10, {**h('L', (F[0], F[1] + 1.6, F[2]), fa, **cock)}, 'inout'), (t, {**h('L', (F[0], F[1] + .4, F[2] + .5), (-.08, -1, .24, -.25, -.24, -1), **shot)}, 'in'), (t + .16, {**h('L', (F[0], F[1] + .9, F[2] + .3), fa, **shot)})]
    flick += [(2.5, {'lean': (8, -2, 4), 'head': (8, 2, 8)})]
    a.clip('flick_L', 3.0, flick); a.clip('flick_R', 3.0, other(flick))
    # --- grab: a cage of fingers falls on (9, -24) at 1.45 s, closes, lifts, opens
    CL = dict(c=(.30, .26, .30, .36), t=.45, s=20)
    grab = [(.5, {'lean': (3, -3, 6), 'head': (10, 0, 14), **h('L', (A[0] + 2, A[1] + 7, 12), (0, -1, -.1, 0, .1, -1), **CL)}, 'inout'), (1.15, {'lean': (0, -4, 8), 'head': (14, 2, 13), 'sho': (.8, 0), 'brow': (.6, -.6), 'slide': (0, .6, .4), **h('L', (A[0], A[1] + 4.2, 13.5), (0, -1, .05, 0, -.05, -1), c=(.22, .18, .22, .28), t=.3, s=22)}, 'out'),
            (1.45, {'lean': (15, 3, -3), 'slide': (0, -1.4, -.4), 'sho': (-.5, 0), **h('L', (A[0], A[1] + 4.0, 4.3), (0, -1, -.05, 0, .05, -1), c=(.42, .38, .42, .48), t=.55, s=20)}, 'in'), (1.62, {**h('L', c=(.72, .70, .72, .76), t=.85, s=6)}, 'snap'), (2.0, {'lean': (13, 2, -2), **h('L', (A[0], A[1] + 4.0, 4.3), c=(.74, .72, .74, .78), t=.88, s=5)}),
            (2.45, {'lean': (2, -2, 6), 'head': (8, 0, 13), 'brow': (.3, -.8), **h('L', (A[0], A[1] + 6, 13), (0, -1, .1, 0, -.1, -1), c=(.74, .72, .74, .78), t=.88, s=5)}, 'inout'), (2.75, {**h('L', c=(.05, .0, .05, .1), t=0, s=20)}, 'snap'), (3.1, {**h('L', (A[0] + 1, A[1] + 9, 10), (0, -1, -.1, 0, .1, -1))})]
    a.clip('grab_L', 3.9, grab); a.clip('grab_R', 3.9, other(grab))
    # --- clap: both palms meet at (0, -23) at 1.35 s
    pal = lambda x: (-.04 * x, -1, .02, -x, 0, -.02)
    def two(tm, d, pos, aim, e='auto', **k): r = (tm, {**d, **h('L', pos, aim, **k), **h('R', (-pos[0], pos[1], pos[2]), (-aim[0], aim[1], aim[2], -aim[3], aim[4], aim[5]), **k)}, e); return r
    a.clip('clap', 3.8, [two(.45, {'lean': (-3, 0, 0), 'head': (8, 0, 0)}, (18, -12, 8), pal(1), 'inout', **OPEN), two(1.05, {'lean': (-9, 0, 0), 'chest': (-5, 0, 0), 'head': (16, 0, 0), 'brow': (-.8, -.8), 'sho': (1, 1), 'slide': (0, 1.2, .5), 'Lp': (1, .9, .4), 'Rp': (-1, .9, .4)}, (25, -19, 6.5), pal(1), 'out', **OPEN),
                         two(1.18, {}, (25.6, -19, 6.2), pal(1)), two(1.35, {'lean': (15, 0, 0), 'chest': (4, 0, 0), 'head': (4, 0, 0), 'sho': (-.6, -.6), 'slide': (0, -1.8, -.4)}, (.95, -19.5, 4.4), pal(1), 'in', c=(.02, 0, .02, .04), t=0, s=6), two(1.42, {}, (1.6, -19.5, 4.5), pal(1), 'out'), two(1.52, {}, (.95, -19.5, 4.4), pal(1)),
                         two(2.5, {'lean': (12, 0, 0), 'head': (4, 0, 0), 'brow': (-.3, -.3)}, (1.2, -19, 4.2), pal(1), c=(.1, .08, .1, .12), t=0, s=4), two(3.1, {'lean': (6, 0, 0)}, (8, -12, 6.5), (-.1, -1, -.05, -.5, 0, -1), c=(.2, .2, .2, .2), t=.1, s=5)])
    # --- both fists: the floor jumps at 1.55 s, at (+-6, -15)
    up = (0, -.45, .9, 0, -.9, -.45); dn = (0, -1, -.05, 0, .05, -1)
    a.clip('quake', 4.0, [two(.45, {'lean': (6, 0, 0), 'head': (6, 0, 0)}, (11, -8, 7), dn, 'inout', c=(.7, .7, .7, .7), t=.6, s=1), two(1.25, {'lean': (-14, 0, 0), 'chest': (-7, 0, 0), 'head': (-6, 0, 0), 'jaw': 16, 'brow': (-1, -1), 'sho': (1.6, 1.6), 'slide': (0, 1.6, 1)}, (8.5, -2, 27), up, 'out', **FIST), two(1.40, {'head': (-8, 0, 0)}, (8.3, -1.5, 27.6), up, **FIST),
                          two(1.55, {'lean': (22, 0, 0), 'chest': (6, 0, 0), 'head': (-4, 0, 0), 'sho': (-1, -1), 'slide': (0, -2.4, -.7)}, (6, -11.8, 2.0), dn, 'in', **FIST), two(1.62, {}, (6, -11.8, 2.6), dn, 'out'), two(1.76, {'lean': (20, 0, 0)}, (6, -11.8, 2.0), dn), two(2.9, {'lean': (17, 0, 0), 'chest': (3, 0, 0), 'head': (-2, 0, 0), 'jaw': 4, 'brow': (-.4, -.4), 'slide': (0, -2.2, -.6)}, (6, -11.8, 2.0), dn, **FIST), two(3.4, {'lean': (9, 0, 0)}, (10, -9, 5), dn, c=(.4, .4, .4, .4), t=.3, s=3)])
    # --- the giant chisel: takes it from beside the throne (.55 s), stabs the floor, draws a line, 1.6 to 2.7 s. carve: from (0, -66) towards himself; carve_side: from his right to his left at 26 m
    G = (-10.4, 5.6, 11.6); gr = (0, .1, -.1, .0, 1, 0); hold = dict(c=(.92, .92, .92, .92), t=.9, s=0)
    # the point of the chisel sits 9.3 m from the grip on the little finger's side: a hand that draws has its thumb up, the point down and a little ahead
    dg = lambda tilt=0, yaw=0: (*(V((sin(rad(yaw)), -cos(rad(yaw)), 0))), *(V((cos(rad(yaw)) * cos(rad(tilt)), sin(rad(yaw)) * cos(rad(tilt)), sin(rad(tilt))))))
    take = [(.28, {'lean': (0, 5, -14), 'head': (4, 0, -26), **h('R', (-16.5, -2.0, 11.5), (0, .0, .0) and (.05, -1, 0, 1, 0, 0), c=(.3, .3, .3, .3), t=.2, s=8)}, 'inout'), (.50, {'lean': (0, 7, -18), 'head': (4, 0, -28), **h('R', (-14.9, 8.4, 11.6), (-.05, -1, 0, 1, -.05, 0), c=(.35, .35, .35, .35), t=.2, s=5)}, 'inout'), (.58, {**h('R', **hold), 'chis@hold': 1})]
    def draw(p0, p1, y0, y1): return take + [
        (1.05, {'lean': (-6, -4, -12), 'head': (8, 0, -6), 'sho': (0, 1.4), 'brow': (-.6, -.2), 'slide': (0, .8, .4), **h('R', (p0[0] * .7 - 5, p0[1] * .55, 24), dg(-10, y0), **hold), 'Rp': (-1, .5, .9)}, 'out'), (1.36, {**h('R', (p0[0], p0[1], 19), dg(-8, y0), **hold)}), (1.50, {'lean': (13, 2, 4), 'sho': (0, -.4), 'slide': (0, -1.4, -.3), **h('R', (p0[0], p0[1], 8.6), dg(-12, y0), **hold)}, 'in'),
        (1.62, {**h('R', (p0[0], p0[1], 8.9), dg(-14, y0), **hold)}), (2.70, {'lean': (8, 5, -8) if p1[1] > -14 else (12, -6, 22), 'head': (12, 0, 2) if p1[1] > -14 else (8, 0, 20), **h('R', (p1[0], p1[1], 8.9), dg(-16, y1), **hold)}, 'inout'), (2.95, {**h('R', (p1[0], p1[1] + 1.5, 12.5), dg(-6, y1), **hold), 'brow': (-.8, -.6)}, 'out'),
        (3.5, {'lean': (1, 5, -12), 'head': (5, 0, -14), **h('R', (-17, -3, 14), dg(-5, 0), **hold), 'sho': (0, .4)}), (3.98, {'lean': (0, 7, -18), 'head': (4, 0, -26), **h('R', (-14.9, 8.4, 11.6), (-.05, -1, 0, 1, -.05, 0), **hold)}), (4.0, {'chis@hold': 0}), (4.15, {**h('R', (-15.6, 6, 11.5), (-.05, -1, 0, 1, -.05, 0), c=(.2, .2, .2, .2), t=.1, s=8)})]
    a.clip('carve', 4.9, draw((0, -62), (0, -8.5), 0, 0)); a.clip('carve_side', 4.9, draw((-30, -21), (31, -21), 25, -35))
    # --- a clamp breaks: the arm jerks up, he looks at it
    jerk = [(.10, {'lean': (-8, -8, 14), 'head': (-4, 0, 24), 'jaw': 18, 'brow': (1, 1), 'sho': (1.5, 0), **h('L', (17, -12, 13), (.3, -.7, .7, .3, -.7, -.7), **OPEN)}, 'snap'), (.55, {'lean': (-5, -6, 16), 'head': (12, 0, 28), 'jaw': 8, 'brow': (.6, .6), **h('L', (14.5, -9, 14.5), (.1, -.4, .9, -.3, 1, .4), c=(.3, .35, .4, .45), t=.3, s=12)}, 'inout'), (1.0, {'head': (14, 0, 27), **h('L', (14, -8.6, 14.2), (.1, -.35, .9, -.4, 1, .4), c=(.5, .55, .6, .6), t=.4, s=8)})]
    a.clip('hurt_L', 1.7, jerk); a.clip('hurt_R', 1.7, other(jerk))
    # --- bow: both clamps gone; he falls forward, crown and forehead hit the floor at 1.15 s
    limp = lambda k=0: {**h('L', (15.5, -9.5 - k, 1.5), (.55, -1, -.02, .15, 0, 1), c=(.25, .3, .32, .35), t=.1, s=9), **h('R', (-15.0, -10.5 - k, 1.6), (-.45, -1, -.02, -.1, 0, 1), c=(.3, .28, .3, .3), t=.1, s=8)}
    LOW = {'lean': (78, 5, -4), 'chest': (6, 0, 0), 'slide': (.6, -6.6, -1.7), 'head': (13, 8, 24), 'jaw': 7, 'brow': (.5, .4), 'lid': (.55, .4), 'crown': (3, 2, 0)}
    a.clip('bow', 1.8, [(.25, {'lean': (-10, 3, 2), 'head': (-14, 0, 0), 'jaw': 20, 'brow': (1, 1), 'sho': (1.4, 1.4), **h('L', (15, -7, 10), (.3, -.8, .4, 0, -.4, -.8), **OPEN), **h('R', (-15, -7, 11), (-.3, -.8, .4, 0, -.4, -.8), **OPEN)}, 'out'), (.55, {'lean': (0, 3, 2), 'slide': (0, 0, 0)}),
                        (1.13, {**LOW, 'sho': (-.5, -.5), **limp()}, 'in'), (1.24, {'slide': (.6, -6.4, -1.0), 'lean': (75, 5, -4), 'crown': (-4, 3, .3)}, 'out'), (1.42, {**LOW, 'sho': (0, 0), **limp()}), (1.8, {**LOW, 'sho': (0, 0), **limp()})], back=False)
    def pant(t, c): s = sin(2 * pi * t / 1.25); c['lean'][0] += 1.1 * s; c['slide'][2] += .16 * s; c['head'][0] -= 1.2 * sin(2 * pi * t / 1.25 - .8); c['Rc'] = [q + .05 * sin(2 * pi * t / 2.5 + i) for i, q in enumerate(c['Rc'])]; c['Lc'] = [q + .05 * sin(2 * pi * t / 2.5 + 2 + i) for i, q in enumerate(c['Lc'])]
    a.clip('stun', 2.5, [(0, {})], loop=True, start={**LOW, **{k: v for k, v in limp().items()}}, add=pant)
    a.clip('rise', 2.6, [(.4, {**h('L', (12, -9, 2.4), (0, -1, -.1, 0, .1, -1), c=(.1, .1, .1, .1), t=0, s=10), **h('R', (-12, -9.5, 2.4), (0, -1, -.1, 0, .1, -1), c=(.1, .1, .1, .1), t=0, s=10), 'lean': (76, 4, -3)}, 'inout'), (1.25, {'lean': (36, 2, -2), 'chest': (4, 0, 0), 'slide': (0, -2.4, -1.4), 'head': (-14, 2, 2), 'lid': (.1, .1), 'brow': (-1, -1), 'jaw': 10}, 'inout'),
                         (1.75, {'lean': (-8, 0, 0), 'chest': (-3, 0, 0), 'slide': (0, .8, .3), 'head': (-4, 0, 0), 'jaw': 14, 'crown': (0, 0, 0)}, 'out')], start={**LOW, **limp()})
    # --- waking up: chin on his chest, the light in his eyes, the head, the hands, a roar (4.6 s)
    ASL = {'lean': (12, 0, 3), 'head': (24, 6, 4), 'lid': (1, 1), 'brow': (.2, .2), 'sho': (-.5, -.5)}
    a.clip('intro', 6.6, [(1.0, {**ASL, 'lid': (1, 1)}), (1.5, {'lid': (.45, .3)}, 'inout'), (1.75, {'lid': (.6, .5)}), (2.1, {'lid': (.1, .05), 'brow': (-.3, -.3), 'head': (22, 5, 4), 'lean': (12, 0, 3)}, 'out'), (3.1, {'head': (-2, 0, 0), 'lean': (3, 0, 0), 'sho': (0, 0)}, 'inout'),
                          two(2.5, {}, (12.6, -5.2, 2.35), BASE['La'], c=(.16, .14, .16, .2), t=.1, s=5), two(3.4, {'head': (4, 0, 0)}, (13, -7, 8), (-.1, -1, .2, 0, -.2, -1), 'inout', c=(.5, .5, .5, .5), t=.4, s=4), two(4.1, {'lean': (-11, 0, 0), 'head': (4, 0, 0), 'sho': (1.4, 1.4), 'brow': (-1, -1)}, (17, -6, 20), (.1, -.5, .85, 0, -.85, -.5), 'out', **FIST),
                          two(4.35, {'lean': (13, 0, 0), 'chest': (0, 0, 0), 'head': (-18, 0, 0), 'jaw': 26, 'slide': (0, -1.8, 0)}, (13, -9.5, 2.0), dn, 'in', **FIST), (5.3, {'lean': (11, 0, 0), 'head': (-20, 0, 3), 'jaw': 27, 'slide': (0, -1.7, 0)}), two(5.6, {'jaw': 6, 'head': (-4, 0, 0), 'brow': (-.6, -.6)}, (13, -9.5, 2.0), dn, **FIST)], start=ASL)
    a.clip('roar', 2.6, [two(.5, {'lean': (12, 0, 0), 'head': (14, 0, 0), 'brow': (-1, -1), 'sho': (1, 1)}, (11, -6, 8), dn, 'inout', **FIST), two(.85, {'lean': (-8, 0, 0), 'chest': (-8, 0, 0), 'head': (-20, 0, 0), 'jaw': 28, 'sho': (.4, .4)}, (19, -4, 11), (.35, -.8, .1, 0, -.1, -1), 'out', **OPEN), two(1.8, {'lean': (-9, 0, 0), 'chest': (-8, 0, 0), 'head': (-22, 0, 2), 'jaw': 28}, (19.6, -4, 11.5), (.35, -.8, .15, 0, -.15, -1), **OPEN)])
    # --- the end of the block: he grips his own chest (1.6 s) and tears himself open (3.3 s)
    G1 = lambda x=2.6, y=-.9, z=14.6: dict(pos=(x, y, z), aim=(-1, .35, -.1, .3, 1, 0)); g1 = dict(c=(.45, .45, .45, .45), t=.4, s=4); g2 = dict(c=(.62, .62, .62, .62), t=.7, s=2)
    a.clip('phase', 5.0, [two(.35, {'lean': (-6, 3, 0), 'head': (-10, 6, 0), 'jaw': 18, 'brow': (1, 1)}, (15, -7, 9), (.2, -.9, .2, 0, -.2, -1), 'out', **OPEN), two(1.0, {'lean': (8, 0, 0), 'head': (20, 0, 0), 'jaw': 4, 'brow': (.4, .4)}, (10, -7, 13), (-.8, -.3, .2, 0, 1, -.2), 'inout', c=(.2, .2, .2, .2), t=.1, s=10),
                          two(1.55, {'lean': (14, 0, 0), 'head': (18, 0, 0), 'brow': (-1, -1)}, G1()['pos'], G1()['aim'], 'in', **g1), two(1.9, {'lean': (16, 0, 0), 'jaw': 10}, (2.5, -.7, 14.4), G1()['aim'], **g2), two(2.7, {'lean': (13, 0, 0), 'head': (10, 0, 0), 'jaw': 20, 'open': .22, 'sho': (.8, .8)}, (3.3, -1.3, 14.4), G1()['aim'], 'inout', **g2),
                          two(3.1, {'open': .30, 'lean': (15, 0, 0), 'head': (14, 0, 0), 'jaw': 12}, (3.5, -1.3, 14.4), G1()['aim'], **g2), two(3.35, {'open': 1.5, 'lean': (-14, 0, 0), 'chest': (-8, 0, 0), 'head': (-24, 0, 0), 'jaw': 28, 'sho': (1.2, 1.2)}, (15, -5, 16), (-.2, -.8, .5, 0, -.5, -1), 'snap', **OPEN), (3.36, {'burst': 0}), two(5.0, {'open': 2.6, 'burst': 1.6, 'lean': (-16, 0, 0), 'chest': (-8, 0, 0), 'head': (-26, 0, 0), 'jaw': 24}, (20, -7, 19), (0, -.8, .5, 0, -.5, -1), 'out', **OPEN)], back=False)


if __name__ == '__main__':
    rig = build(); clips(Act(rig, solve, BASE, tol=(.3, .03)))
    if 'KB_OUT' in os.environ: kb.ASSETS = os.environ['KB_OUT']
    export('b_king1')
