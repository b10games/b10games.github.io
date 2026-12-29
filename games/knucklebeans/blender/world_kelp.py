"""Region 2, Kelp Cathedral: a gothic hall without a roof under kelp as high as towers. A rose window that throws its colours on the floor, an organ that plays bubbles, a choir of eels, the bell that fell -> assets/world_kelp.glb, js/world/kelp.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
BACK, OUT = -155.8, -26.6; P = Region(42, [(OUT, 0), (BACK, 0)], 46, lib=OWN); q = P.q; BOSS = V((2, 4)); bx, by = BOSS; AX = 22
S1, S2, S3, S4, S5 = '#a0aa97', '#c6cdb4', '#7b918b', '#4f6f70', '#37595f'; MOSS, MOSS_L, FOG = '#4b7a56', '#7aa35f', '#2a8078'; PAT, PAT_L, PAT_D = C('#5f9c86', 'metal'), C('#a6d6ac', 'metal'), C('#3f7470', 'metal')
GEMS = [C(c, 'glow') for c in ('#ff5f7f', '#ffc04a', '#4fe08a', '#4fb8ff', '#a87aff', '#ff8a4a')]; FLAME, WAX = C('#ffd98a', 'hot'), '#f0e6c8'
ux, uy = polar(AX, 1); px, py = uy, -ux
def hall(s, t): return (bx + px * s + ux * t, by + py * s + uy * t)          # metres to the right of the middle of the nave, and along it
def height(x, y):
    h = .5 * n2(x, y, 24, 9) + .9 * bump(x, y, 34, -26, 16) + .8 * bump(x, y, -40, 30, 14); w = flat(math.hypot(x - bx, y - by), 22, 32); return P.level(x, y, h * (1 - w))


SIDE = [(a, w, h, s) for a, w, h, s in ((47, 9.0, 10.5, 1), (58.5, 9.4, 13.0, 2), (70, 9.2, 9.5, 3), (122.5, 9.0, 9.0, 4), (134, 9.4, 12.5, 5), (145.5, 8.4, 7.5, 6), (-45.5, 8.0, 8.0, 7), (-56.5, 9.2, 12.0, 8), (-91.5, 9.2, 11.5, 9), (-103, 9.2, 9.0, 10), (-114.5, 9.4, 13.5, 11), (-126, 9.0, 9.0, 12), (-137, 8.0, 6.0, 13))]
RIM = P.rim(lambda a: any(abs((a - b + 180) % 360 - 180) < 6 for b, *_ in SIDE) or 60 < a < 124 or 2 < a < 44 or 270 < a < 306); T = P.T = Terrain(RIM, height, S4, .08, 4.8, 5)
def place(p, turn, at, z=None, obj='scenery'): return P.add(p.rot(0, 0, turn).move(at[0], at[1], T.z(at[0], at[1]) if z is None else z), obj)

# ------------------------------------------------------------------ the floor: a carpet of pale stone down the nave, moss, and the rose once more under our feet
for i, (x, y, r, c) in enumerate(((-36, -4, 9, S5), (-34, 26, 7, MOSS), (36, 4, 9, S5), (33, -28, 9, MOSS), (-4, -40, 7, S5), (-30, -28, 8, MOSS), (4, 38, 6, S5), (42, 14, 6, MOSS), (-42, 12, 6, MOSS), (20, -36, 6, S5))): T.layer(jag(circle(x, y, r, 14, 0, r * .18, i + 3), r * .12, i + 40), c, .08)
for l, w, s in ((curve([polar(BACK, 52), polar(BACK, 40), hall(0, -30), hall(0, -17)], 2.4), 6.2, 3), (curve([hall(-13, 14), hall(-20.5, 17.6), polar(OUT, 42), polar(OUT, 52)], 2.4), 5.6, 8), (curve([hall(0, 17), hall(0, 39)], 2.4), 7.4, 5), (curve([hall(17, 0), hall(27, 1), hall(35, 3.6)], 2.4), 4.4, 6), (curve([hall(-17, -5), hall(-27, -7)], 2.4), 4.2, 9)):
    T.layer(strip(l, w, .16, s), S3, .14, .16, S5); T.layer(strip(l, w - 1.3, .2, s), '#809b8f', .14)
T.layer(circle(bx, by, 20.4, 44), S5, .14); T.layer(circle(bx, by, 19.6, 44), '#809b8f', .14, .10, S5); T.layer(circle(bx, by, 18.4, 44), S4, .14); T.layer(circle(bx, by, 17.9, 44), '#6b8784', .14)
W = lambda a, L: [V(polar(a + AX + u, r, bx, by)) for u, r in L]
for i in range(12):
    a = i * 30; T.layer(W(a, ((-1.5, 5.4), (-11, 10.4), (0, 13.0), (11, 10.4), (1.5, 5.4))), S4, None); T.layer(W(a, ((-1.6, 6.6), (-8.4, 10.3), (0, 12.1), (8.4, 10.3), (1.6, 6.6))), ('#8fab9c', '#7d9a92')[i % 2], None)
    T.layer(W(a + 15, [(math.degrees(math.atan2(sin(rad(k * 45)) * 1.9, 15.1 + cos(rad(k * 45)) * 1.9)), math.hypot(15.1 + cos(rad(k * 45)) * 1.9, sin(rad(k * 45)) * 1.9)) for k in range(8)]), ('#7d9a92', '#8fab9c')[i % 2], None)
T.layer(circle(bx, by, 4.6, 12, .5), S4, None); T.layer(circle(bx, by, 4.0, 12, .5), '#809b8f', None); T.layer([V(polar(i * 30 + AX, 3.4 if i % 2 else 1.5, bx, by)) for i in range(12)], '#a4b9a8', None)
P.add(skirt(RIM, T.z, [(-.6, .3, .1, .1, S3), (-4, .2, .8, .3, S4), (-10, .6, 1.4, .5, S5), (-38, 2, 4, 1.2, '#1f4a50')], 6), 'skirt')

# ------------------------------------------------------------------ gothic stones
F = [1.13, .80]
def pier(h=9.2, seed=1, broken=0):
    """thin columns in a bundle, a head of leaves. broken: the share of its height that is left"""
    Q = random.Random(seed); H = h * (broken or 1); k = dict(shape=F); m = 1.4 + Q.uniform(.5, 1.5)
    p = [box((3.0, 3.0, 1.35), (0, 0, .28), .34, col=S4), loft([R((0, 0, .93), 1.32, col=S2, **k), R((0, 0, 1.20), 1.32, **k), R((0, 0, 1.42), 1.0, **k)], 16, S2, flat=True)]
    L = [R((0, 0, 1.4), .98, col=MOSS if seed % 3 else S3, **k), R((0, 0, m), .97, col=S1, zig=.3, **k)]
    if broken: return join(*p, loft(L + [R((0, 0, H), .95, col=S2, zig=.35, rot=(14, -10, 0), **k), R((.1, 0, H + .1), .4)], 16, S1, flat=True))
    L += [R((0, 0, h * .52), .94, **k), R((0, 0, h * .52), 1.12, col=S2, **k), R((0, 0, h * .555), 1.12, **k), R((0, 0, h * .555), .93, col=S1, **k), R((0, 0, h - 1.4), .90, **k)]
    return join(*p, loft(L, 16, S1, flat=True), loft([R((0, 0, h - 1.55), .95, col=S2), R((0, 0, h - 1.38), 1.14), R((0, 0, h - 1.24), .96, col=S3), R((0, 0, h - .46), 1.55, col=S2, shape=[1.15, .86], zig=.14), R((0, 0, h - .40), 1.2)], 12, S2, flat=True), box((2.8, 2.8, .5), (0, 0, h - .18), .12, col=S1))


def crockets(a, b, n, side, r=.24):
    """hooks of stone on a slope from a to b"""
    a, b = V(a), V(b); return [spike(a.lerp(b, (i + .6) / n), a.lerp(b, (i + .6) / n) + V((side * r * 2.2, 0, r * 2.0)), r, 4, (side * r * .7, 0, -r * .4), 2, S2, flat=1.5) for i in range(n)]
def bay(state, seed):
    """between two heads 8.4 m apart: a pointed arch, over it a gable with hooks. z = 0 on the heads"""
    A = pointed(6.1, 6.2, 4); k = (1.05, 1.5, (S1, S2, S3), .03, seed)
    if state == 'half': return join(stones(A[:5] if seed % 2 else A[4:], *k))
    if state == 'stub': return join(stones(A[:3], *k), stones(A[-3:], *k))
    p = [stones(A, *k, S2)]
    if state == 'gable':
        for s in (-1, 1): p += [box((.72, 1.25, 9.0), (0, 0, 0), .12, col=S1).rot(0, -s * 26, 0).move(s * 2.05, 0, 8.4), *crockets((s * 3.9, 0, 5.4), (s * .5, 0, 12.2), 4, s)]
        p += [ring(.92, .19, 10, 4, S2, 1.0).rot(90, 0, 0).move(0, 0, 8.7), loft([R((0, 0, 12.0), .55), R((0, 0, 12.7), .30), R((0, 0, 13.1), .52, col=S2, shape=[1.25, .6]), R((0, 0, 13.5), .24), R((0, 0, 14.5), 0)], 8, S3, flat=True)]
    return join(*p)


def buttress(seed):
    """an outer pier with a half arch that leans on the nave. x from the foot (0) to the row (8.8)"""
    L = [(.7, 6.4), (2.5, 8.8), (4.9, 10.5), (7.9, 11.6)]; return join(box((2.2, 2.2, 1.3), (0, 0, .3), .28, col=S4), box((1.8, 1.8, 7.6), (0, 0, 4.4), .2, (.84, .84), col=S1), box((2.2, 2.2, .42), (0, 0, 8.3), .1, col=S2), loft([R((0, 0, 8.45), .82, sq=4), R((0, 0, 9.0), .66, sq=4), R((0, 0, 12.0), 0)], 4, S3, flat=True), *crockets((-.55, 0, 8.7), (0, 0, 11.8), 3, -1, .18), *crockets((.55, 0, 8.7), (0, 0, 11.8), 3, 1, .18), stones(L, .75, 1.0, (S1, S2, S3), .02, seed))


def lancet(w, h, col, frame=S2, t=.3):
    """a narrow window with a point"""
    o = lambda k: [(-w / 2 - k, -k), (w / 2 + k, -k), (w / 2 + k, h * .72), (w * .24 + k, h * .9), (0, h + k * 1.6), (-w * .24 - k, h * .9), (-w / 2 - k, h * .72)]; return join(plate(o(w * .16), t, .03, frame), plate(o(0), t + .10, .02, col))


def wallbit(w, h, seed, glass=1):
    """a piece of the side aisle with one window, broken off on top"""
    Q = random.Random(seed); A = pointed(3.5, 3.9, 4); sill, sp = 2.6, 5.5; p = []
    for s in (-1, 1):
        u = [h * Q.uniform(.55, .85), h * Q.uniform(.75, 1.0), h * Q.uniform(.9, 1.06), h]; top = [(w / 2, u[0]), (w * .40, u[0] + .5), (w * .36, u[1]), (w * .24, u[1] + .4), (w * .20, u[2]), (w * .07, u[2] + .3), (0, max(h, sp + 4.9))]
        p.append(plate([(x * s, z) for x, z in [(0, -3), (w / 2, -3)] + top + [(abs(a), sp + b) for a, b in A[4:]] + [(1.75, sill), (0, sill)]][::s], 1.4, .10, S1, S2))
        p += [box((.42, 1.9, sp - sill), (s * 1.95, 0, (sp + sill) / 2), .08, col=S2), box((1.4, 2.6, h * .52), (s * (w / 2 - .5), -.4, h * .18), .2, (.8, .6), col=S3)]
    p += [stones([(x * 1.02, z + sp) for x, z in A], .42, 1.9, (S2, S1), .02, seed), box((4.7, 2.2, .45), (0, 0, sill - .05), .1, col=S2), box((.24, .4, sp - sill + .5), (0, 0, (sp + sill) / 2), .05, col=S2), ring(.82, .15, 8, 4, S2).rot(90, 0, 0).move(0, 0, sp + 1.35)]
    if glass:                                      # what is left of the glass
        for s in (-1, 1): k = Q.uniform(.4, 1); c = GEMS[Q.randrange(6)]; z = sill + .2 + (sp - sill - .2) * k; p.append(plate([(s * .16, sill + .2), (s * 1.70, sill + .2), (s * 1.70, z - .3), (s * 1.2, z + .4), (s * .8, z - .5), (s * .16, z + .2)][::s], .10, .02, c)); k > .7 and p.append(plate([(s * .16, z + .32), (s * .76, z - .3), (s * 1.18, z + .55), (s * .9, sp + .5), (s * .16, sp + .2)][::s], .10, .02, GEMS[Q.randrange(6)]))
        p.append(plate([(cos(a) * .66, sp + 1.35 + sin(a) * .66) for a in [i * pi / 4 for i in range(8)]], .10, .02, GEMS[Q.randrange(6)]))
    return join(*p, *[spike((Q.uniform(-w / 2, w / 2), -.6, h * .62), (Q.uniform(-w / 2, w / 2), -1.4, h * .2), .3, 4, (0, -.5, 0), 2, MOSS, MOSS_L, .6, flat=.5) for _ in range(3)])


# ------------------------------------------------------------------ the nave
STATE = {1: ('gable', 'gable', 'stub', 'gable', 'gable'), -1: ('stub', 'half', 'gable', 'gable', 'gable')}; ROW = [-21 + 8.4 * k for k in range(6)]
for s in (-1, 1):
    for k, t in enumerate(ROW):
        at = hall(s * 23.5, t); z = T.z(*at); b = .44 if (s, k) == (-1, 1) else 0; place(pier(9.2, k * 7 + s + 20, b), -AX, at); P.circle(*at, 1.55); T.around(*at, 1.55, 8)
        if k < 5: st = STATE[s][k]; m = hall(s * 23.5, t + 4.2); place(bay(st, k * 2 + (s < 0)).move(0, 0, 0), 90 - AX, m, 9.27 + T.z(*m) * 0)
    for k in ((3, 4) if s < 0 else (0, 4)): at = hall(s * 32.3, ROW[k]); place(buttress(k + 3), (0 if s < 0 else 180) - AX, at); P.circle(*at, 1.3); T.around(*at, 1.3)
for a, w, h, s in SIDE: place(wallbit(w, h, s, s % 4 != 3), -a, polar(a, P.edge(a) + .9), -.1)
for i, (s, t, l, a) in enumerate(((-27.4, -12.2, 3.6, -22), (-41.5, -17.5, 2.4, 60))):       # the head of the broken pier
    at = hall(s, t); place(loft([R((-l / 2, 0, .78), .95, col=S2, shape=F, zig=.2 * i), R((l / 2 - .2, 0, .78), .93, col=S1, shape=F), R((l / 2, 0, .78), .6)], 16, S1, side=(0, 0, 1)), a, at); P.box(*at, l / 2, .95, a)

# ------------------------------------------------------------------ the front with the rose window
FRONT = hall(0, 41); RZ, RR = 14.6, 6.9; G = []
arc = [(sin(rad(a)) * RR, RZ + cos(rad(a)) * RR) for a in range(0, 181, 18)]; door = [(0, 6.6), (1.25, 5.3), (2.05, 3.8), (2.3, 2.6), (2.3, -3)]
for s, top in ((-1, [(9, 20.5), (8.2, 21.2), (7.6, 23.0), (5.6, 23.6), (4.9, 25.2), (2.6, 26.0), (0, 28.6)]), (1, [(9, 15.8), (8.1, 16.4), (7.7, 19.2), (6.3, 20.0), (5.6, 22.6), (3.4, 23.4), (2.4, 26.2), (0, 28.6)])): G.append(plate([(x * s, z) for x, z in [(9, -4)] + top + arc + door][::s], 2.2, .16, S1, S2))
G += [ring(RR - .1, .62, 30, 5, S2, 1.5).rot(90, 0, 0).move(0, 0, RZ), ring(RR + .95, .22, 30, 4, S3, 1.0).rot(90, 0, 0).move(0, -1.15, RZ), ring(1.72, .22, 12, 4, S2, 1.2).rot(90, 0, 0).move(0, 0, RZ), ring(4.72, .13, 24, 4, S2, 1.2).rot(90, 0, 0).move(0, 0, RZ)]
for i in range(12):
    a = i * 30; o = lambda L: [(sin(rad(a + g)) * r, RZ + cos(rad(a + g)) * r) for g, r in L]; c = GEMS[i % 6]
    G += [plate(o(((-3, 2.0), (-11.5, 3.7), (0, 4.55), (11.5, 3.7), (3, 2.0))), .22, .05, c), box((.20, .5, 3.0), (0, 0, 3.2), .05, col=S2).rot(0, a + 15, 0).move(0, 0, RZ)]
    x, z = sin(rad(a + 15)) * 5.60, RZ + cos(rad(a + 15)) * 5.60; G.append(plate([(x + sin(rad(k * 45 + a + 15)) * .74, z + cos(rad(k * 45 + a + 15)) * .74) for k in range(8)], .22, .05, GEMS[(i + 3) % 6])); i % 2 or G.append(plate([(sin(rad(a + g)) * r, RZ + cos(rad(a + g)) * r) for g, r in ((0, .15), (-30, 1.2), (0, 1.5), (30, 1.2))], .22, .04, GEMS[1]))
for k, (w, z) in enumerate(((2.9, 2.6), (2.55, 2.6))): G.append(stones([(x, y + z) for x, y in pointed(w * 2 - .4, 4.6 - k * .4, 4)], .55, 3.0 - k * .5, (S2, S1) if k else (S1, S3), .02, k + 2, None))
G += [box((.62, 2.8 - .3, 3.4), (s * 2.8, -.2, 1.0), .1, col=S2) for s in (-1, 1)] + [plate([(-2.3, 0), (2.3, 0), (2.3, 2.6), (2.05, 3.8), (1.25, 5.3), (0, 6.6), (-1.25, 5.3), (-2.05, 3.8), (-2.3, 2.6)], .5, .06, '#4f5f52', '#37504a').move(0, .3, 0), box((.10, .2, 6.0), (0, 0, 3.0), .02, col=S5)] + [box((3.9, .16, .20), (0, 0, z), .03, col=PAT_L) for z in (1.0, 3.0)] + [ring(.30, .07, 8, 4, BRASS).rot(90, 0, 0).move(s * .5, -.08, 1.9) for s in (-1, 1)]
G += [join(box((.60, 3.2, 5.4), (0, 0, 0), .10, col=S1).rot(0, -s * 48, 0).move(s * 2.05, -.4, 7.3), *crockets((s * 3.7, -.6, 6.4), (s * .6, -.6, 9.1), 3, s, .26)) for s in (-1, 1)] + [fanplate(1.15, (S2, S3), .4).move(0, -1.4, 6.9)]
def tower(h, up, spire, seed):
    """a tower of the front; up: the height of the second floor, spire: whether it still has its roof"""
    p = [box((7.2, 6.8, 5), (0, 0, -.8), .35, col=S4), box((6.4, 6.0, h), (0, 0, h / 2), .2, (.95, .95), col=S1), box((6.9, 6.5, .6), (0, 0, h), .15, col=S2)] + [box((1.5, 1.4, h * .84), (s * 2.9, f * 2.8, h * .42), .16, (.62, .62), col=S3) for s in (-1, 1) for f in (-1, 1)] + [lancet(1.3, 4.6, S5).move(s * 1.25, -2.92, h * .52) for s in (-1, 1)] + [lancet(1.0, 2.6, C('#e6ff9a', 'glow')).move(0, -3.0, h * .24)]
    if not spire: return join(*p, *[plate([(-2.9, 0), (2.9, 0), (2.9, a * up), (1.9, a * up + .6), (1.3, b * up), (.2, b * up - .7), (-.8, c * up), (-2.1, c * up + .5), (-2.9, d * up)], .8, .08, S1, S2).rot(0, 0, t).move(x, y, h) for x, y, t, a, b, c, d in ((0, -2.5, 0, .3, .6, .9, 1.2), (0, 2.5, 180, .8, 1.2, 1.5, 1.6), (-2.6, 0, 90, 1.2, 1.4, 1.2, 1.5), (2.6, 0, -90, .5, .3, .7, .4))])
    z = h + up; p += [box((5.6, 5.2, up), (0, 0, h + up / 2), .2, (.95, .95), col=S1), box((6.2, 5.8, .5), (0, 0, z), .12, col=S2)] + [lancet(1.5, up * .72, GEMS[3 + s]).move(s * 1.3, -2.58, h + up * .14) for s in (-1, 1)]
    p += [loft([R((0, 0, z + .2), 3.4, col=S3, turn=22.5), R((0, 0, z + spire * .33), 2.2, col=S1, turn=22.5), R((0, 0, z + spire * .40), 2.0, col=S3, turn=22.5), R((0, 0, z + spire * .68), 1.02, col=S1, turn=22.5), R((0, 0, z + spire * .74), .85, col=S3, turn=22.5), R((0, 0, z + spire), .06, turn=22.5)], 8, S3, flat=True)] + [spike((s * 2.5, f * 2.3, z + .2), (s * 2.5, f * 2.3, z + 4.6), .55, 4, col=S2, segs=2, full=.4) for s in (-1, 1) for f in (-1, 1)]
    for s in (-1, 1): p += crockets((s * 3.0, -1.0, z + 1), (s * .3, -.1, z + spire - .6), 6, s, .26)
    return join(*p, plate([(-1.5, 0), (-.7, .7), (.5, .6), (1.3, .05), (2.0, .75), (1.8, -.05), (2.0, -.8), (1.2, -.2), (.4, -.65), (-.7, -.6)], .16, .03, BRASS).move(0, 0, z + spire + .8))     # its weather vane is a fish
G += [tower(17, 9, 13, 1).move(-12.0, .3, 0), tower(13, 5, 0, 2).move(12.0, .3, 0)]
place(join(*G), -AX, FRONT, 0); P.box(*FRONT, 15.4, 2.4, -AX); [P.circle(*hall(s * 12, 40.4), 3.7) for s in (-1, 1)]
for i in range(9): s, t = q.uniform(-7, 7), q.uniform(31.5, 36.5); w = q.uniform(.25, .5); place(plate([(-w, 0), (w * .3, -w * .4), (w, w * .5), (-w * .1, w)], .05, .01, GEMS[i % 6]).rot(q.uniform(70, 110), 0, 0), q.uniform(0, 360), hall(s, t), T.z(*hall(s, t)) + .08)      # broken panes

# ------------------------------------------------------------------ music: the organ that plays bubbles, and its choir
ORG = hall(41.5, 4); OT = -AX - 90; O = [box((12.4, 3.0, 4.0), (0, .6, 1.6), .25, col='#5f5548'), box((12.8, 3.3, .5), (0, .55, 3.7), .1, col=S2), box((4.4, 2.0, 1.5), (0, -1.6, .75), .12, col='#75685a'), box((4.0, 1.0, .16), (0, -2.0, 1.62), .03, col=MARB_L)]; PIPES = []
for i in range(11): i in (2, 6, 9) or O.append(box((.16, .55, .16), (-1.75 + i * .35, -1.85, 1.74), .02, col=INK))
O += [plate([(-1.0, 0), (1.0, 0), (.92, 1.15), (0, 1.05), (-.92, 1.15)], .08, .02, '#fff6dc').rot(-18, 0, 0).move(0, -1.35, 2.1)] + [box((.5, .04, .06), (s * .45, -1.52 + .10 * k, 2.4 + .22 * k), .01, col=INK).rot(-18, 6 * s, 0) for s in (-1, 1) for k in range(3)] + [loft([R((0, -3.4, 0), .5), R((0, -3.4, .15), .16), R((0, -3.4, .9), .16), R((0, -3.4, .95), .62, col=PINK_D), R((0, -3.4, 1.15), .58)], 8, BRASS, flat=True)]
for i in range(-6, 7):
    h = 5.6 + (1.05 * abs(i) if abs(i) > 2 else 5.4 - 1.5 * abs(i)) + .4 * (i % 2); r = .34 + .05 * (h - 5); x, y, a, b = i * .93, .5 - .25 * (abs(i) < 3), (PAT, PAT_L) if i % 2 else (BRASS, C('#ffdf96', 'gold')), 3.8; c, l = a; PIPES.append((x, y, b + h))
    O += [loft([R((x, y, b), r * .35, col=l), R((x, y, b + 1.0), r, col=c), R((x, y, b + h * .62), r), R((x, y, b + h * .62), r * 1.12, col=l), R((x, y, b + h * .66), r * 1.12), R((x, y, b + h * .66), r, col=c), R((x, y, b + h - .3), r), R((x, y, b + h), r * 1.3, col=l), R((x, y, b + h), r * 1.0), R((x, y, b + h - .5), r * .7, col='#21443f')], 8, c, flat=True), plate([(-r * .6, 0), (r * .6, 0), (0, r * 1.5)], .12, .02, '#21443f').move(x, y - r * .92, b + 1.1)]
O += [join(box((.5, 3.0, 11 - 3 * (s > 0)), (s * 6.5, .5, 5.6 - 1.5 * (s > 0)), .1, col=S2), spike((s * 6.5, .5, 11 - 3 * (s > 0)), (s * 6.5, .5, 14.4 - 3 * (s > 0)), .7, 4, col=S3, segs=2)) for s in (-1, 1)] + [disc(1.5, .4, (-5.2, -1.2, 4.0), CORALS['pink'], 9, 3), disc(1.0, .35, (-4.4, -1.4, 4.5), CORALS['peach'], 9, 4), disc(1.2, .35, (5.4, -1.1, 4.0), CORALS['viol'], 9, 5)]
place(join(*O), OT, ORG, T.z(*ORG) - .1); P.box(*ORG, 6.7, 2.6, OT); P.circle(*hall(37.8, 4), 1.2); P.circle(*hall(44.4, -2.6), 1.5); P.circle(*hall(44.4, 0), 1.6); M = Matrix.Rotation(rad(OT), 3, 'Z'); BUB = [[M @ V((x, y, z)) + V((*ORG, 0)), 4] for x, y, z in PIPES]
CH = hall(36.6, -12.7); CT = -AX - 66; Cc = [box((6.8 - .8 * k, 1.2, .55 * (k + 1)), (0, k * 1.15, .275 * (k + 1) - .05), .08, col=('#75685a', '#87786a', '#75685a')[k]) for k in range(3)]; place(join(*Cc), CT, CH); M2 = Matrix.Rotation(rad(CT), 3, 'Z')
for k in range(3):
    for i in range(5 - k % 2): v = M2 @ V(((i - (4 - k % 2) / 2) * (1.35 - .12 * k), k * 1.15 + .05, 0)); P.stand('soft_choir', CH[0] + v.x, CH[1] + v.y, CT, q.uniform(.86, 1.08), z=T.z(*CH) + .5 + .55 * k)
c_ = M2 @ V((0, 1.0, 0)); P.box(CH[0] + c_.x, CH[1] + c_.y, 3.5, 1.9, CT); v = M2 @ V((0, -2.0, 0)); LEC = (CH[0] + v.x, CH[1] + v.y)
place(join(loft([R((0, 0, -.1), .55, col=S3), R((0, 0, .12), .5), R((0, 0, .2), .13, col=BRASS), R((0, 0, 1.1), .10), R((0, 0, 1.25), .22)], 8, S3, flat=True), box((1.5, .10, 1.05), (0, 0, 0), .03, col='#75685a').rot(-58, 0, 0).move(0, .05, 1.42), *[plate([(0, 0), (s * .68, .05), (s * .66, .92), (0, .86)][::s], .07, .02, '#fff6dc').rot(-58, 0, 0).move(0, .02, 1.22) for s in (-1, 1)]), CT + 180, LEC); P.circle(*LEC, .5)

# ------------------------------------------------------------------ the bell and the tower it fell from
BELL = hall(-36.4, -5.0); BT = 24; R0 = 2.7; H = 4.7
b_ = loft([R((0, 0, H * .78), R0 * .30, col='#27504c'), R((0, 0, H * .45), R0 * .54), R((0, 0, H * .08), R0 * .86, col=PAT_L), R((0, 0, 0), R0 * .95), R((0, 0, .02), R0 * 1.06, col=BRASS), R((0, 0, H * .07), R0 * 1.02, col=PAT), R((0, 0, H * .22), R0 * .82), R((0, 0, H * .24), R0 * .83, col=BRASS), R((0, 0, H * .29), R0 * .78, col=PAT), R((0, 0, H * .52), R0 * .63), R((0, 0, H * .78), R0 * .57, col=PAT_L), R((0, 0, H * .83), R0 * .55, col=PAT), R((0, 0, H * .95), R0 * .40), R((0, 0, H), R0 * .16)], 14, PAT, flat=True)
bell = join(b_, ring(.52, .17, 8, 5, PAT_D).rot(90, 0, 0).move(0, 0, H + .42), tube([(0, 0, H * .72), (.5, .2, H * .2), (.9, .4, -.9)], [.10, .10, .13], 5, PAT_D), chunk((1.0, 1.0, 1.1), 14, 3, PAT_D, (.98, .45, -1.2)), *[plate([(-.55, 0), (.55, 0), (.42, 1.0), (.16, .62), (0, 1.25), (-.16, .62), (-.42, 1.0)], .10, .02, BRASS).rot(12, 0, 0).move(0, -R0 * .74, H * .40).rot(0, 0, i * 60) for i in range(6)])
place(bell.rot(-76, 0, 0).move(0, -1.8, R0 * .80), BT, BELL, -.25); P.box(*BELL, 2.8, 2.7, BT); P.circle(*(V(BELL) + V((sin(rad(BT)), -cos(rad(BT)))) * 2.9), .6); place(chunk((7.4, 6.6, .9), 16, 3, S5, boxy=.2), BT, BELL, -.2)
a = -74; TW = polar(a, P.edge(a) + 3.2); W4 = lambda w, L: plate([(x * w, z) for x, z in L], .9, .08, S1, S2)
place(join(box((8.6, 7.6, 6), (0, 0, -1), .4, col=S4), box((7.6, 6.8, 11), (0, 0, 6.5), .25, (.94, .94), col=S1), box((8.2, 7.4, .6), (0, 0, 12), .15, col=S2), lancet(1.5, 4.6, S5).move(-1.6, -3.36, 4.6), lancet(1.5, 4.6, GEMS[2]).move(1.6, -3.36, 4.6), *[box((1.3, 1.3, 7.2), (s * 2.9, f * 2.5, 15.8), .14, (.86, .86), col=S1) for s, f in ((-1, 1), (1, 1), (-1, -1))], box((1.3, 1.3, 2.6), (2.9, -2.5, 13.4), .14, col=S1), stones([(x, z + 17.6) for x, z in pointed(4.6, 3.2, 3)], .8, 1.2, (S1, S2), .02, 3).move(0, 2.5, 0), stones([(x, z + 17.6) for x, z in pointed(4.2, 3.0, 3)], .8, 1.2, (S2, S1), .02, 4).rot(0, 0, 90).move(-2.9, 0, 0), box((7.4, .5, .5), (0, 0, 0), .06, col=DRIFT_D).rot(0, 32, 8).move(1.4, -.6, 15.6), tube(bow([(2.0, -.8, 14.9), (2.3, -1.6, 12.4), (2.2, -3.6, 11.6), (2.3, -4.0, 8.0)], 1), [.11] * len(bow([(2.0, -.8, 14.9), (2.3, -1.6, 12.4), (2.2, -3.6, 11.6), (2.3, -4.0, 8.0)], 1)), 5, '#a48c62')), -a, TW, -.2)

# ------------------------------------------------------------------ a saint with fins, candles, benches
def candle(h, r=.2): return join(loft([R((0, 0, 0), r * 1.2), R((0, 0, h * .4), r, zig=.03), R((0, 0, h), r * .95), R((0, 0, h - .05), r * .5)], 7, WAX, flat=True), loft([R((0, 0, h - .05), .02), R((0, 0, h + .20), r * .62), R((0, 0, h + .62), 0)], 5, FLAME, flat=True))
def saint():
    """Saint Puff: a round bishop who prays"""
    p = [box((2.7, 2.7, .7), (0, 0, .2), .12, col=S4), box((2.2, 2.2, 1.5), (0, 0, 1.2), .14, (.92, .92), col=S1), box((2.5, 2.5, .3), (0, 0, 2.05), .08, col=S2), loft([R((0, 0, 2.1), 1.05, col=S3), R((0, 0, 2.5), .62, col=S1), R((0, 0, 3.0), 1.15), R((0, -.05, 3.9), 1.50, 1.35, col=S2), R((0, 0, 4.8), 1.22, 1.15, col=S1), R((0, 0, 5.35), .5)], 10, S1, flat=True)]
    p += [plate([(-.62, 0), (.62, 0), (.80, .62), (0, 1.75), (-.80, .62)], .26, .06, S2, S1).rot(f * 14, 0, 0).move(0, -f * .32, 5.15) for f in (1, -1)] + [ring(.26, .11, 8, 4, S3).rot(80, 0, 0).move(0, -1.30, 4.15)] + [box((.52, .16, .09), (0, 0, 0), .03, col=S4).rot(10, s * 12, s * 30).move(s * .60, -1.05, 4.66) for s in (-1, 1)] + [plate([(-.5, -.3), (.1, -.35), (.45, .5), (.1, .75), (-.4, .4)], .16, .04, S2, S3).scale(s, 1, 1).rot(28, -s * 38, s * 20).move(s * .42, -1.35, 3.25) for s in (-1, 1)]
    return join(*p, tube([(1.55, -.5, 2.1), (1.55, -.5, 5.6)], [.09, .08], 5, BRASS), ring(.42, .09, 9, 4, BRASS, a0=-60, a1=230).rot(90, 0, 0).move(1.55, -.5, 6.0), *[spike((s * 1.2, .1, z), (s * (1.75 + .1 * k), .15, z + .3), .20, 4, col=S3, segs=1) for s in (-1, 1) for k, z in enumerate((3.4, 4.3))], star(.36, PINK, PINK_L).rot(70, 0, 0).move(.3, -1.18, 4.42), tuft(3, [MOSS, MOSS_L], 6, .7, .3, .08).move(-.3, -.2, 6.55))
SAINT = hall(-15.5, -33.5); place(saint(), 34, SAINT); P.circle(*SAINT, 1.75); T.around(*SAINT, 1.75)
for x, y, h in ((-1.5, -1.6, .7), (-.6, -2.0, 1.1), (.4, -1.9, .5), (1.4, -1.6, .9)): v = Matrix.Rotation(rad(34), 3, 'Z') @ V((x, y, 0)); place(candle(h), 0, (SAINT[0] + v.x, SAINT[1] + v.y))
RACK = hall(35.2, 21.8); RT = -AX - 40; r_ = [box((5.4 - .5 * k, .55, .14), (0, .55 * k, .75 + .62 * k), .03, col=PAT_D) for k in range(3)] + [box((.14, 1.9, .14), (s * 2.2, .5, .5), .02, col=PAT_D).rot(-30, 0, 0) for s in (-1, 1)] + [box((.14, .14, 2.2), (s * 2.1, 1.1, 1.0), .02, col=PAT_D) for s in (-1, 1)]
for k in range(3):
    for i in range(6 - k): r_.append(candle(q.uniform(.35, .95), .17).move((i - (5 - k) / 2) * .86 + q.uniform(-.1, .1), .55 * k, .82 + .62 * k))
place(join(*r_), RT, RACK); P.box(*(V(RACK) + V((-sin(rad(RT)), cos(rad(RT)))) * .5), 2.8, 1.0, RT)
def bench(): return join(box((5.0, .85, .16), (0, 0, .82), .04, col='#87786a'), box((5.0, .14, 1.0), (0, .46, 1.35), .04, col='#75685a').rot(-8, 0, 0), *[plate([(-.5, 0), (.62, 0), (.66, 1.9), (.44, 2.05), (.34, .9), (-.42, .9)], .16, .03, '#87786a', '#5f5548').rot(0, 0, 90).move(s * 2.5, 0, 0) for s in (-1, 1)])
for s, t, r, roll in ((11.0, -34.5, 10, 0), (17.0, -33.6, -4, 90), (12.0, -37.0, 6, 0)): at = hall(s, t); b = bench(); place(b if not roll else b.rot(roll, 0, 0).move(0, .3, .75), -AX + r, at); P.box(*at, 2.7, .75, -AX + r)
at = hall(11.8, -34.4); place(join(loft([R((0, 0, .90), .52, col=INK), R((0, 0, .96), .52), R((0, 0, .96), .32), R((0, 0, 1.08), .33, col='#e4506a'), R((0, 0, 1.18), .33, col=INK), R((0, 0, 1.55), .36), R((0, 0, 1.56), .1)], 10, INK, flat=True), tube([(-1.2, .3, 0), (-1.5, .1, 1.5), (-1.55, .08, 1.8)], [.04, .04, .05], 4, DRIFT_)), -AX + 10, at)         # someone comes back for the hat

# ------------------------------------------------------------------ the way on, weed, and what stands behind in the haze
def post(s):
    A = pointed(10.4, 6.4, 5); return join(box((3.1, 3.1, 2.0), (0, 0, .5), .35, col=S4), box((2.4, 2.4, 6.0), (0, 0, 4.2), .24, (.88, .88), col=S1), box((2.8, 2.8, .5), (0, 0, 7.2), .12, col=S2), lancet(1.0, 3.0, GLOW_).move(0, -1.12, 3.0), stones([(x + 5.7, z + 6.6) for x, z in A[:5]], 1.0, 1.5, (S1, S2, S3), .03, 4), loft([R((0, 0, 7.4), 1.30, turn=22.5, col=S1), R((0, 0, 9.4), 1.05, turn=22.5, col=S2), R((0, 0, 9.4), 1.35, turn=22.5), R((0, 0, 9.8), 1.25, turn=22.5, col=S3), R((0, 0, 14.2), .05, turn=22.5)], 8, S1, flat=True), *crockets((-1.1, 0, 10.2), (-.1, 0, 13.8), 4, -1, .22), *crockets((1.1, 0, 10.2), (.1, 0, 13.8), 4, 1, .22), chunk((.7, .7, .7), 10, 2, GLOW_, (0, 0, 14.5)))
GLOW_ = C('#e6ff9a', 'glow'); P.gate(OUT, post); LAMPS = [[*hall(34.8, 21.0), 2.6, 9, 0], [SAINT[0] + .9, SAINT[1] - 1.6, 1.6, 6, 0], [*polar(OUT - 6.8, 44.6), 4.5, 9, 1], [*polar(OUT + 6.8, 44.6), 4.5, 9, 1], [*hall(37.6, 4), 3.0, 8, 0]]
for s in (-1, 1):
    for k in range(5): STATE[s][k] == 'gable' and P.stand('soft_hang_censer', *hall(s * 23.5, ROW[k] + 4.2), 0, 1.0, z=15.3); STATE[s][k] == 'gable' and k in (1, 3) and LAMPS.append([*hall(s * 23.5, ROW[k] + 4.2), 7.0, 11, 1])
for i in range(52):
    a = i * 360 / 52 + q.uniform(-2, 2)
    if P.free_way(a, 11) and not (8 < a < 36): d = P.edge(a) + q.uniform(2.6, 5.5); P.stand('sway_kelp_a' if i % 3 else 'sway_kelp_b', *polar(a, d), s=q.uniform(1.0, 1.5), z=-q.uniform(4, 8))
for a, k in ((-62.5, .9), (-51, .75), (-85, 1.0), (-97.5, .8), (-109, .9), (-132, .75), (52.5, .8), (64.5, 1.0), (117, .85), (128.5, .9), (140, .7)): P.stand('sway_kelp_a', *polar(a, P.edge(a) + .5), s=k, z=-.3)
def trunk(x, y, h, seed, hz):
    """giant kelp far behind: a stalk with leaves in two rows"""
    Q = random.Random(seed); m = lambda c: mix(c, FOG, hz); c0 = lambda z: V((x + sin(z * .09 + seed) * 2.2, y + cos(z * .08 + seed) * 2.0, z)); p = [loft([R(c0(-34 + (h + 34) * i / 6), 1.0 - .13 * i, col=m('#2f6a4a')) for i in range(7)], 5, m('#2f6a4a'), flat=True)]
    for j in range(int(h / 3.2)): z = 1 + j * 3.2; b = c0(z); u = Q.uniform(-.5, .5) + (0 if j % 2 else pi) + math.atan2(-x, y); d = V((cos(u), sin(u), 0)); l = Q.uniform(6, 9) * (1 - .35 * z / h); p.append(leaf(b, b + d * l * .8 + V((0, 0, l * .55)), 1.1, m(('#3f8a4a', '#7fb04a', '#5a9a4a')[j % 3]), (-d.y, d.x, .3), .3))
    return join(*p)
for i, (a, d, h) in enumerate(((44, 66, 34), (62, 74, 44), (78, 64, 38), (95, 72, 50), (112, 64, 40), (130, 74, 46), (146, 66, 32), (-44, 70, 36), (-60, 62, 42), (-82, 76, 50), (-98, 66, 38), (-116, 70, 46), (-134, 64, 34), (20, 82, 52), (6, 72, 36), (54, 104, 60), (86, 108, 64), (122, 106, 58), (-70, 108, 62), (-104, 104, 66), (-50, 112, 56), (182, 88, 34), (164, 80, 30), (-170, 96, 36))): P.add(trunk(*polar(a, d), h, i, .12 + .22 * (d > 90)), 'skirt')
def far_church(at, turn, k, hz):
    m = lambda c: mix(c, FOG, hz); p = [box((16, 10, 58), (0, 0, -14), .4, col=m(S3)), loft([R((-9, 0, 15), 5.6, 7.6, sq=4, col=m(S4)), R((9, 0, 15), 5.6, 7.6, sq=4)], 4, m(S4))]
    for x, h in ((-10, 36), (10, 28)): p += [box((6.4, 6.4, h + 34), (x, -4, h / 2 - 17), .3, col=m(S1)), loft([R((x, -4, h), 4.0, turn=22.5, col=m(S4)), R((x, -4, h + 15), .1, turn=22.5)], 8, m(S4), flat=True), lancet(1.6, 6, m(S5)).move(x, -7.2, h - 10)]
    return join(*p, *[box((1.2, 9, 1.2), (x, -9, 6), .1, col=m(S2)).rot(34, 0, 0) for x in (-4, 0, 4)]).scale(k).rot(0, 0, turn).move(at[0], at[1], -4)
P.add(far_church(polar(-72, 96), 60, 1.1, .30), 'skirt'); P.add(far_church(polar(104, 100), -112, 1.0, .30), 'skirt')
for i in range(6): a = 86 + i * 7.5; c = polar(a, 84 + 3 * sin(i)); d = polar(a + 7.5, 84); P.add(join(loft([R((*c, -36), 2.6, sq=3, col=mix(S4, FOG, .2)), R((*c, 12), 1.8, sq=3)], 6, mix(S3, FOG, .2), flat=True), stones([(x, z + 12) for x, z in pointed(8.4, 7, 3)], 1.6, 1.8, [mix(S1, FOG, .2)], .0, i).rot(0, 0, -a - 4).move((c[0] + d[0]) / 2, (c[1] + d[1]) / 2, 0)), 'skirt')
AVOID = [l['poly'] for l in T.L[10:20]] + [circle(bx, by, 20.8, 30)]
P.scatter(300, lambda x, y, near: near * .8 + max(0, n2(x, y, 9, 13)) * .5, lambda q, x, y, e: q.choices(('grass_w', 'grass_x', 'reef_b', 'soft_anem_b', 'soft_fan', 'soft_star', 'soft_shell'), (30, 34, 12, 6, 7, 3, 4))[0], AVOID)
gx = lambda v: [round(c, 2) for c in (v[0], v[2], -v[1])]
P.data.update(boss=[bx, -by], entry=[-14, 35], bubbles=[[*gx(p), n] for p, n in BUB], rose=[*gx((*FRONT, RZ)), RR, round(-ux, 4), round(uy, 4), round(px, 4), round(-py, 4), .54], lamps=[[*gx((x, y, z)), r, k] for x, y, z, r, k in LAMPS], eyes=[[*gx((BELL[0] + .3, BELL[1] - .2, 2.0)), round(rad(BT), 3), .30]])
P.add(T.build(), 'ground')
P.build(T, opts={'ground': dict(ao=.62, gain=1), 'skirt': dict(fade=lambda co: (smooth((-4 - co.z) / 28) * .82, (.08, .34, .32)), ao=.45)}); P.save('kelp'); export('world_kelp')
