"""Region 4, The Unfinished Throne: marble terraces above the clouds, a colossal throne of which only one half is carved -> assets/world_throne.glb, js/world/throne.js
The King (boss_king1.py) sits at (0, 51): x -16..16, y 43..63, z 0..27 stay free."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *
BACK = 157.8; P = Region(44, [(BACK, 0)], 46, wob=(1.2, .5)); q = P.q; BOSS = V((0, 10)); base = P.edge
P.edge = lambda a: (lambda b, r: min(49.6 / cos(rad(b)), 23.2 / max(.01, abs(sin(rad(b))))) if abs(b) < 30 else r)((a + 180) % 360 - 180, base(a))
M1, M2, M3, SIDE, WAY, LINE, WARM = '#9b8f9f', '#b0a4b0', '#8a7f92', '#5a5080', '#5b60a6', C('#d6a548', 'satin'), C('#5c4a4c', 'soft')
def height(x, y): return P.level(x, y, .22 * n2(x, y, 30, 3) * (1 - flat(math.hypot(x - BOSS.x, y - BOSS.y), 22, 32)) * (1 - flat(abs(x), 26, 32) * smooth((y - 30) / 8)))


RIM = P.rim(lip=1.9, jagged=.2); side = [(27, y) for y in range(69, 40, -4)]; top = [(x, 69) for x in range(0, 25, 4)]
RIM = P.rim_ = [V(p) for p in top + side] + [p for p in RIM if not (p.y > 37 and abs(p.x) < 28.5)] + [V((-x, y)) for x, y in reversed(side)] + [V((-x, y)) for x, y in reversed(top[1:])]
T = P.T = Terrain(RIM, height, M1, .0, 5.4, 9)
cutp = lambda pts: [V(p) for p in pts]
for pts, o, c in ((((-29, -14), (-25.5, 6), (-30, 25), (-41, 36), (-60, 24), (-60, -24), (-42, -33)), .34, M2), (((-37, -9), (-34.5, 7), (-39, 20), (-60, 20), (-60, -14)), .68, M1), (((29, -8), (26.5, 8), (31, 27), (41, 34), (60, 26), (60, -20), (41, -24)), .34, M3), (((37.5, -4), (36, 9), (40, 21), (60, 21), (60, -10)), .68, M2), (((-20, -30), (-4, -33), (2, -40), (-2, -60), (-30, -60), (-31, -36)), .34, M3), (((-19, -37), (-8, -39), (-8, -60), (-27, -60)), .68, M2)):
    T.layer(cutp(pts), c, o, .12, SIDE)
for l, w in (([V(polar(BACK, 52)), V(polar(BACK, 40)), V((8, -14)), V((4, -8))], 6.6), ([V((0, 28)), V((0, 34)), V((0, 44)), V((0, 50.4))], 9.4)):
    n_ = [V((-(l[min(3, i + 1)] - l[max(0, i - 1)]).y, (l[min(3, i + 1)] - l[max(0, i - 1)]).x)).normalized() for i in range(4)]
    for k, c in ((1, LINE), (.93, WAY)): T.layer([p + m * w / 2 * k for p, m in zip(l, n_)] + [p - m * w / 2 * k for p, m in reversed(list(zip(l, n_)))], c, None)
# the emblem in the floor: a sun with a crown in it, a third of it still to be cut
def ringp(r0, r1, a0, a1, n): return [V(polar(a0 + (a1 - a0) * i / n, r0, *BOSS)) for i in range(n + 1)] + [V(polar(a1 + (a0 - a1) * i / n, r1, *BOSS)) for i in range(n + 1)]
T.layer(circle(*BOSS, 19.4, 36), M2, None); T.layer(ringp(18.3, 19.3, -148, 96, 26), WAY, None); T.layer(ringp(17.75, 18.05, -150, 90, 26), LINE, None); T.layer(ringp(17.9, 18.1, 100, 204, 10), M3, None)
for i in range(12):
    a = i * 30; done = not 95 < a < 215; ln = 16.4 if i % 3 == 0 else 13.6; c = (WAY, LINE)[i % 3 == 0] if done else M3
    T.layer([V(polar(a - 8, 8.2, *BOSS)), V(polar(a, ln if done else ln - 2.5, *BOSS)), V(polar(a + 8, 8.2, *BOSS)), V(polar(a, 6.4, *BOSS))], c, None)
T.layer([V((BOSS.x + x * .92, BOSS.y + y * .92)) for x, y in ((-4.4, -3.2), (4.4, -3.2), (4.9, 3.4), (2.5, .9), (0, 4.6), (-2.5, .9), (-4.9, 3.4))], LINE, None); T.layer([V((BOSS.x + x * .92, BOSS.y + y * .92)) for x, y in ((-3.6, -2.4), (3.6, -2.4), (3.9, 1.2), (2.4, -.5), (0, 2.6), (-2.4, -.5), (-3.9, 1.2))], WAY, None)
for i, (x0, y0, x1, y1) in enumerate(((-27, 30, -40, 14.5), (20, -26, 33, -15), (-24, -20, -10, -34), (24, 30, 33, 16))): d = (V((x1, y1)) - V((x0, y0))).normalized() * .06; m = V((-d.y, d.x)); mid = V(((x0 + x1) / 2 + 1.2, (y0 + y1) / 2 + .8)); T.layer([V((x0, y0)) + m, mid + m, V((x1, y1)) + m, V((x1, y1)) - m, mid - m, V((x0, y0)) - m], SIDE, None)      # long joints
LAMPS = [polar(a, 22.6, *BOSS) for a in (22, 58, 122, 178, 238, 302, 338)]
for t in (.34, .64): p = V((4, -8)).lerp(V(polar(BACK, 44)), t); d = V((8, -14)) - V(polar(BACK, 40)); d = V((-d.y, d.x)).normalized(); LAMPS += [(p.x + d.x * s * 4.6, p.y + d.y * s * 4.6) for s in (-1, 1)]
for i, (x, y) in enumerate(LAMPS): T.layer(jag(circle(x, y, 2.5, 9, i * 31, .16, i), .35, i, soft=0), WARM, None); T.layer(jag(circle(x, y, 1.35, 7, i * 17, .14, i + 40), .2, i, soft=0), C('#8a6a4c', 'soft'), None)
P.add(skirt(RIM, T.z, [(-.55, .30, .02, .0, MB_L), (-1.5, -.2, .1, .1, MB), (-5.5, .3, .7, .3, RAW), (-6.2, -.3, .5, .2, RAW_D), (-15, .9, 2.0, .9, '#9a90b8'), (-36, 3, 5, 1.8, '#5f588f')], 6), 'skirt')

# ------------------------------------------------------------------ parts
CROWN = [(-1.25, 0), (1.25, 0), (1.5, 1.35), (.78, .72), (0, 1.75), (-.78, .72), (-1.5, 1.35)]
def column(h, kind, seed, r=1.3):
    """fluted marble; 'half': still a block below, 'broken': the top is missing"""
    q_ = random.Random(seed); z0 = .9; FL = [1.06, .86] * 6; O = [loft([R((0, 0, -.6), r * 1.62, col=NV, sq=5), R((0, 0, .45), r * 1.56, sq=5), R((0, 0, .5), r * 1.35, col=GD, sq=4), R((0, 0, .72), r * 1.28, col=MB, sq=4), R((0, 0, 1.0), r * 1.1, sq=3)], 8, NV, flat=True)]
    if kind == 'half': z0 = h * q_.uniform(.36, .5); O += [box((r * 2.5, r * 2.4, z0 + .3), (0, 0, z0 / 2), .16, (.97, .97), .06, seed, RAW), strokes(6, r * 2, z0 * .4, (0, -r * 1.24, z0 * .62), 0, RAW_D, seed), strokes(6, r * 2, z0 * .4, (r * 1.27, 0, z0 * .55), 90, RAW_D, seed + 1), box((r * 2.2, r * 2.1, .5), (0, 0, z0 + .25), .14, col=MB_D)]
    sh = loft([R((0, 0, z0), r, shape=FL), R((0, 0, z0 + (h - z0) * .4), r * .98, shape=FL), R((0, 0, h), r * .84, shape=FL)], 12, MB_L, flat=True)
    if kind == 'broken': sh.cut((0, 0, h * .9), (q_.uniform(-.7, .7), q_.uniform(-.7, .7), .9), keep='neg'); O += [chunk((r * 1.3, r * 1.1, r * .9), 14, seed, MB, (r * 2.1, -r * .9, .3), .5)]
    else: O.append(loft([R((0, 0, h - .05), r * .95, col=GD, sq=3), R((0, 0, h + .28), r * 1.0, sq=3), R((0, 0, h + .3), r * .92, col=MB, sq=3), R((0, 0, h + 1.2), r * 1.5, sq=4), R((0, 0, h + 1.25), r * 1.7, col=MB_L if kind == 'full' else RAW, sq=6), R((0, 0, h + 1.8), r * 1.7, sq=6)], 8, MB, flat=True))
    return join(*O, sh)


def banner(w=2.4, h=6.4): return join(box((w + .9, .16, .16), (0, 0, .1), .04, col=GD), plate([(-w / 2, 0), (w / 2, 0), (w / 2, -h * .86), (w / 4, -h), (0, -h * .84), (-w / 4, -h), (-w / 2, -h * .86)], .10, .03, NV, GD), plate([(x * w * .26, z * w * .26 - h * .44) for x, z in CROWN], .14, .04, GD).move(0, -.05, 0), plate([(0, -h * .56), (.28, -h * .62), (0, -h * .70), (-.28, -h * .62)], .14, .03, ROSY).move(0, -.05, 0))


def scaffold(w, d, n, lh=3.1, seed=1):
    r = random.Random(seed); H = n * lh; O = [box((.24, .24, H + r.uniform(.6, 1.8)), (x, y, H / 2), .04, col=WOOD).rot(r.uniform(-.8, .8), r.uniform(-.8, .8), 0) for x in (-w / 2, w / 2) for y in (-d / 2, d / 2)]
    for k in range(1, n + 1):
        z = k * lh; O += [box((w + r.uniform(.6, 1.3), d / 3.2, .13), (r.uniform(-.15, .15), (j - 1) * d / 3, z), .03, col=('#a86a44', WOOD, '#b97a50')[(j + k) % 3]) for j in range(3)]; O += [box((w, .11, .11), (0, s * d / 2, z + 1.0), .02, col=WOOD) for s in (-1, 1)]
        t = math.degrees(math.atan2(lh, w)) * (1 if k % 2 else -1); O.append(box((math.hypot(w, lh), .12, .12), (0, 0, 0), .02, col='#7a5140').rot(0, -t, 0).move(0, -d / 2 - .06, z - lh / 2))
    O.append(join(*[box((.09, .09, H), (s * .3, 0, H / 2), .02, col='#7a5140') for s in (-1, 1)], *[box((.6, .07, .09), (0, 0, .5 + j * .7), .02, col='#b97a50') for j in range(int(H / .7))]).rot(-4, 0, 0).move(w * .22, -d / 2 - .2, 0)); return join(*O)


def light(x, y, z, s=1, c=LIT): return join(rope((x, y, z + 1.2 * s), (x, y, z + .5 * s), 0, .03, GD_D, 1), crystal((x, y, z - .55 * s), (x, y, z + .5 * s), .3 * s, 6, .5, .4, c))


# ------------------------------------------------------------------ the throne, seen from the front (origin: middle of the front edge of the seat)
A = []; r = random.Random(3)
# its left arm is finished, the right one is still a block
A += [box((7.2, 17.6, 1.1), (-20.4, 5.4, .3), .2, col=NV), box((6.9, 17.2, .34), (-20.4, 5.4, 1.0), .1, col=GD), box((5.7, 16.2, 8.2), (-20.4, 5.4, 5.2), .4, (.95, .985), col=MB_L), box((7.0, 17.5, .5), (-20.4, 5.4, 9.5), .14, col=GD), box((7.3, 17.8, 1.0), (-20.4, 5.4, 10.2), .28, col=MB)]
A += [plate([(-2.0, -2.6), (2.0, -2.6), (2.0, 1.9), (0, 3.2), (-2.0, 1.9)], .4, .12, NV, GD).move(-20.4, -2.8, 5.1), plate([(x * 1.0, z * 1.0) for x, z in CROWN], .4, .1, GD).move(-20.4, -3.05, 4.6), gem(.42, .5, 6, (0, 0, 0), ROSY).rot(90, 0, 0).move(-20.4, -3.2, 3.6), loft([R((-20.4, -.9, 10.6), 1.5, col=GD, sq=3), R((-20.4, -.9, 11.1), 1.35, sq=3), R((-20.4, -.9, 11.2), .9, col=NV, sq=3), R((-20.4, -.9, 12.1), 1.7, col=GD), R((-20.4, -.9, 13.3), 1.9), R((-20.4, -.9, 14.6), 1.2), R((-20.4, -.9, 15.0), 0)], 8, GD, flat=True)]
A += [box((7.6, 18, 5.4), (20.6, 5.2, 2.2), .3, (.98, .99), .12, 5, RAW), box((7.0, 13.5, 5.2), (20.4, 7.2, 7.0), .4, (.95, .96), .18, 8, RAW).cut((20, -1.5, 9.0), (-.15, -.55, .8), MB), strokes(12, 6.4, 3.0, (20.6, -3.82, 2.6), 0, RAW_D, 4), strokes(9, 5.6, 2.6, (20.4, .38, 6.6), 0, RAW_D, 6), strokes(12, 12, 3, (16.75, 6, 2.6), -90, RAW_D, 9), chunk((2.2, 1.9, 1.4), 14, 6, RAW, (18.6, -5.4, .3)), chunk((1.4, 1.3, 1.0), 12, 9, MB, (21.8, -5.2, .2))]
# the back: carved on the left
A += [box((15.2, 4.4, 2.6), (-7.2, 15.6, 1.0), .3, col=NV), box((14.4, 3.6, 40), (-7.0, 16.0, 20), .4, col=MB), plate([(-12.2, 9), (-1.2, 9), (-1.2, 39.5), (-5.0, 36.6), (-8.8, 35.0), (-12.2, 31.5)], .7, .22, NV, GD).move(0, 14.0, 0), box((14.9, 4.3, .55), (-7.0, 15.9, 8.4), .14, col=GD)]
for i, (x, h) in enumerate(((-13.6, 41), (-10.0, 44.6), (-6.4, 47.6), (-2.6, 50))): A += [box((3.5, 4.4, h - 38), (x, 16, 38 + (h - 38) / 2), .25, col=MB_L if i % 2 else MB), box((3.9, 4.8, .5), (x, 16, h), .14, col=GD), loft([R((x, 16, h + .2), 1.1, col=NV, sq=3), R((x, 16, h + 1.3), .8, sq=3), R((x, 16, h + 1.35), 1.05, col=GD, sq=3), R((x, 16, h + 2.0), .9, sq=3), R((x, 16, h + 5.4 + i * .5), 0)], 6, GD, flat=True)]
A.append(join(column(33.5, 'full', 5, 1.9), loft([R((0, 0, 35.2), 1.6, col=NV, sq=3), R((0, 0, 36.6), 1.2, sq=3), R((0, 0, 36.7), 1.7, col=GD), R((0, 0, 38.2), 1.4), R((0, 0, 43.5), 0)], 8, GD, flat=True)).move(-16.6, 14.6, 0)); A.append(banner(3.2, 11).move(-16.6, 12.2, 31))
# ... and on the right only the raw block with the marks of the chisels
A += [box((8.6, 5.2, 36), (4.6, 16.2, 17.5), .5, (.97, .97), .2, 12, RAW).cut((4, 14, 33.5), (.42, -.2, .9), MB, keep='neg'), box((8.4, 6.0, 25.5), (12.4, 16.0, 12.2), .6, (.94, .96), .25, 15, RAW_D).cut((12, 14, 23.2), (.5, -.25, .8), RAW, keep='neg'), box((6.0, 6.2, 12.5), (18.6, 16.4, 5.6), .5, (.9, .95), .2, 18, RAW).cut((18, 14, 10.6), (.4, -.3, .9), MB, keep='neg')]
A += [strokes(9, 7.0, 4.6, (4.6, 13.5, 28), 0, RAW_D, 1), strokes(9, 7.0, 4.6, (4.9, 13.5, 12.5), 0, RAW_D, 2), strokes(8, 6.8, 4.2, (12.2, 12.86, 17.5), 0, '#756d97', 3), strokes(7, 4.6, 3.4, (18.6, 13.2, 6.5), 0, RAW_D, 7), plate([(-.14, 0), (.14, 0), (.34, 5.2), (.1, 9.6), (.5, 14.6), (.22, 14.8), (-.22, 9.6), (.06, 5.2)], .4, .05, ROSY).rot(0, 6, 0).move(9.0, 13.1, 6.5)]
# the sun behind his head: rays of gold, on the right still marble, some missing
C0 = V((0, 13.3, 21)); A.append(ring(9.7, .55, 14, 6, GD, .55, 86, 262).rot(90, 0, 0).move(C0)); A.append(ring(9.7, .5, 9, 5, MB_D, .5, -58, 84).rot(90, 0, 0).move(C0))
for i in range(19):
    an = -108 + i * 12; gold = an < 9; l = (20.5 if i % 2 else 15.6) * (1 if gold else (.80, .62, .74, .5)[i % 4]) + (3.2 if an == 0 else 0)
    if an in (36, 84): continue
    d = V((sin(rad(an)), 0, cos(rad(an)))); A.append(loft([R(C0 + d * 10.1, .62 if i % 2 else .5, .40, col=GD if gold else MB), R(C0 + d * (10 + (l - 10) * .42), 1.25 if i % 2 else .95, .46, col=GD if gold else MB), R(C0 + d * l, 0)], 4, GD, side=(cos(rad(an)), 0, -sin(rad(an))), start=0))
A += [gem(1.7, 2.4, 8, (0, 0, 0), ROSY).rot(90, 0, 0).move(0, 12.6, 33.2), ring(1.9, .28, 8, 4, GD).rot(90, 0, 0).move(0, 12.7, 33.2)]
# men at work: a scaffold, a crane with a stone on its hook
A += [scaffold(5.6, 3.2, 8, 3.2, 4).move(14.4, 11.0, 0), scaffold(4.6, 2.8, 3, 3.0, 9).rot(0, 0, 90).move(25.6, 7, 0), light(11.0, 9.0, 12.4, 1.2), light(17.8, 9.1, 22.0, 1.2), light(24.0, 4.4, 8.0)]
A += [tube([(7.6, 15.6, 31), (7.8, 15.4, 39.5)], .42, 6, WOOD), tube([(5.0, 16.4, 37.6), (13.5, 13.2, 42.0), (21.5, 10.2, 44.6)], [.42, .38, .26], 6, '#a86a44'), rope((7.8, 15.4, 39.6), (17.5, 11.7, 43.4), 0, .08, '#7a5140', 1), rope((21.2, 10.3, 44.4), (21.2, 10.3, 33.4), 0, .09, '#7a5140', 1), box((4.4, 3.4, 3.0), (21.2, 10.3, 30.2), .24, (.96, .96), .08, 21, MB).cut((21, 10, 30.6), (.1, .1, 1), MB_L), box((4.6, .22, 3.2), (21.2, 10.3, 30.2), .04, col='#7a5140'), box((.22, 3.6, 3.2), (21.2, 10.3, 30.2), .04, col='#7a5140')]
P.add(join(*A).move(0, 51, 0))
for s in (-1, 1): P.box(s * 24, 57.5, 7.3, 10.5)
P.box(25.6, 58, 1.7, 2.7); P.circle(18.6, 45.6, 1.2); P.circle(21.8, 45.8, .8)

# ------------------------------------------------------------------ statues
def idol():
    """a Bean of stone with a crown, still in the block up to its belly"""
    O = [box((6.4, 5.8, 4.8), (0, 0, 1.9), .3, (.96, .96), .14, 31, RAW), strokes(8, 5.4, 2.4, (0, -2.95, 2.0), 0, RAW_D, 5), strokes(8, 5.0, 2.4, (3.2, 0, 2.0), 90, RAW_D, 6), loft([R((0, 0, 3.8), 2.35, 2.05, col=MB_D), R((0, -.05, 5.0), 2.55, 2.2, col=MB_L), R((0, -.1, 7.4), 2.45, 2.1), R((0, 0, 9.4), 2.0, 1.75), R((0, .1, 10.6), 1.05, .95), R((0, .1, 11), 0)], 10, MB_L, flat=True, jit=.05, seed=4)]
    O += [loft([R((0, .05, 9.75), 1.98, 1.75, col=GD), R((0, .05, 10.3), 1.96, 1.74), R((0, .05, 10.35), 2.02, 1.8, col=GD), R((0, .05, 11.4), 2.2, 1.95, zig=.75), R((0, .05, 10.5), 1.7, 1.5, col=GD_D)], 10, GD, flat=True), gem(.36, .4, 6, (0, 0, 0), ROSY).rot(90, 0, 0).move(0, -1.78, 10.1)]
    for s in (-1, 1): O += [box((.95, .2, .22), (0, 0, 0), .05, col=NV).rot(0, s * -9, 0).move(s * .92, -2.08, 7.7), box((1.1, .28, .3), (0, 0, 0), .07, col=MB).rot(0, s * -14, 0).move(s * .95, -2.05, 8.25)]
    return join(*O, plate([(-1.5, .1), (0, .42), (1.5, .1), (1.75, -.5), (.7, -.2), (0, -.36), (-.7, -.2), (-1.75, -.5)], .5, .12, MB).move(0, -2.2, 6.75), tube([(-2.3, -.2, 6.6), (-3.5, -.6, 7.2), (-3.9, -1.0, 8.8)], [.62, .58, .5], 6, MB_L), chunk((1.9, 1.8, 1.8), 18, 6, MB_L, (-3.95, -1.05, 10), .6), tube([(2.3, -.2, 6.4), (3.1, -.9, 5.2), (2.2, -1.9, 4.9)], [.62, .58, .5], 6, MB))


def fist():
    """a fist that breaks out of the marble"""
    O = [box((6.0, 5.6, 4.0), (0, 0, 1.5), .3, (.92, .92), .2, 33, RAW), strokes(8, 5.0, 2.2, (0, -2.75, 1.7), 0, RAW_D, 8), strokes(7, 4.6, 2.2, (-2.95, 0, 1.7), -90, RAW_D, 9), loft([R((0, 0, 3.0), 2.0, 1.75, col=MB_D, sq=3), R((0, 0, 4.6), 1.75, 1.5, sq=3), R((0, 0, 4.65), 2.0, 1.75, col=GD, sq=3), R((0, 0, 5.4), 2.05, 1.8, sq=3), R((0, 0, 5.45), 1.8, 1.55, col=MB, sq=3), R((0, 0, 6.3), 2.0, 1.7, sq=3)], 8, MB, flat=True), box((4.9, 3.2, 4.2), (0, .3, 8.2), .7, (1.06, 1), .06, 3, MB_L)]
    for i, x in enumerate((-1.86, -.62, .62, 1.86)): z = (.1, .32, .25, -.05)[i]; O += [box((1.17, 2.0, 1.5), (0, 0, 0), .26, col=MB_L if i % 2 else MB).rot(-16, 0, 0).move(x, -1.5, 9.7 + z), box((1.13, 1.25, 1.95), (0, 0, 0), .24, col=MB if i % 2 else MB_L).rot(8, 0, 0).move(x, -2.05, 8.15 + z), box((1.08, 1.4, .95), (0, 0, 0), .2, col=MB_D).move(x, -1.4, 7.0 + z)]
    return join(*O, box((3.5, 1.15, 1.2), (0, 0, 0), .3, (.8, .8), col=MB_L).rot(0, -14, 0).move(.4, -2.75, 6.9), box((1.35, 1.5, .5), (0, 0, 0), .12, col=GD).rot(8, 0, 0).move(.62, -2.05, 8.3), gem(.42, .5, 6, (0, 0, 0), ROSY).rot(98, 0, 0).move(.62, -2.85, 8.35))


for part, x, y, t, s, w in ((idol(), -35.5, 31, 38, 1.05, 3.5), (fist(), 35, 30, -42, 1.1, 3.4)): P.add(part.scale(s).rot(0, 0, t).move(x, y, T.z(x, y))); P.box(x, y, w, w - .2, t); T.around(x, y, w * 1.2, 10, 1.2)
P.add(scaffold(6.4, 2.6, 3, 3.1, 14).rot(0, 0, 38).move(-37.6, 35.0, .3)); P.add(light(-34, 33.5, 9.0))

# ------------------------------------------------------------------ the giant tools
def tool(p, x, y, z, rx, ry, rz): return p.rot(rx, ry, 0).rot(0, 0, rz).move(x, y, z)
CHZ = join(loft([R((0, 0, -3.4), 2.1, .10, col=C('#e3e9ff', 'metal'), sq=5), R((0, 0, -.6), 2.0, .55, col=STL, sq=5), R((0, 0, 3.4), 1.45, .95, sq=4), R((0, 0, 7.2), 1.0, .95, sq=3)], 8, STL), loft([R((0, 0, 7.0), 1.3, col=GD), R((0, 0, 8.1), 1.4), R((0, 0, 8.15), 1.05, col=NV), R((0, 0, 10.5), 1.35), R((0, 0, 13.6), 1.1), R((0, 0, 13.65), 1.35, col=GD), R((0, 0, 14.4), 1.35), R((0, 0, 14.45), 1.0, col=NV_L), R((0, 0, 15.5), 1.15), R((0, 0, 15.6), 1.6, col=STL), R((0, 0, 16.5), 1.45), R((0, 0, 16.8), .8)], 8, NV, flat=True))
bx, by = -41.4, 1; bz = T.z(bx, by); P.add(join(box((7.4, 7.0, 4.6), (0, 0, 1.9), .35, (.96, .96), .16, 41, RAW), strokes(9, 6.0, 2.4, (0, -3.55, 2.2), 0, RAW_D, 11), strokes(9, 6.0, 2.4, (3.72, 0, 2.2), 90, RAW_D, 12), hull([(-.2, -3.7, 4.3), (.3, -3.7, 4.3), (.9, 0, 4.36), (.1, 3.6, 4.3), (-.3, 3.6, 4.3), (-.7, 0, 4.36), (.1, 0, 2.5)], '#4f4878'), chunk((1.7, 1.5, 1.2), 14, 3, MB, (4.6, -2.6, .3)), chunk((1.2, 1.1, .8), 12, 4, RAW, (4.4, 1.9, .2))).rot(0, 0, 8).move(bx, by, bz)); P.add(tool(CHZ, bx, by, bz + 5.2, 3, -13, 8)); P.box(bx, by, 3.9, 3.7, 8); P.circle(bx + 4.6, by - 2.2, 1.0); T.around(bx, by, 5.0, 14, 1.4)
HAM = join(box((8.6, 4.4, 4.4), (0, 0, 0), .55, col=STL), *[box((1.0, 4.8, 4.8), (x, 0, 0), .4, col=GD) for x in (-2.7, 2.7)], box((3.0, 4.6, 4.6), (0, 0, 0), .3, col=NV), *[plate([(x * .85, z * .85 - .7) for x, z in CROWN], .3, .08, GD).move(0, s * 2.4, 0) for s in (-1, 1)], loft([R((0, 0, 1.8), .85, col=GD), R((0, 0, 3.1), .85), R((0, 0, 3.15), .58, col=WOOD), R((0, 0, 10), .52), R((0, 0, 10.05), .72, col=GD), R((0, 0, 10.7), .72), R((0, 0, 10.75), .62, col=NV), R((0, 0, 15.4), .70), R((0, 0, 15.45), .95, col=GD), R((0, 0, 16.3), .8), R((0, 0, 16.6), .3)], 8, WOOD, flat=True))
hx, hy = 41.2, 3; hz = T.z(hx, hy); P.add(tool(HAM, hx, hy, hz + 1.9, -20, 26, 74)); P.box(hx, hy, 2.8, 4.7, -16 + 0); P.add(join(*[chunk((1.6 - i * .16, 1.4 - i * .14, .9), 12, 50 + i, (RAW, MB)[i % 2], boxy=.6).move(hx - 3.4 + i * .3, hy - 5.2 + i * 2.1, hz + .15) for i in range(5)])); T.around(hx, hy, 5.0, 14, 1.4)

# ------------------------------------------------------------------ columns, border stones, stones in the air
for i, (a, d, h, k) in enumerate(((58, 43.4, 13, 'half'), (76, 44.5, 15, 'full'), (103, 44.0, 14, 'full'), (118, 43.2, 11, 'half'), (134, 43.6, 15, 'full'), (178, 43.0, 9.5, 'broken'), (193, 43.2, 14.5, 'full'), (208, 43.2, 12.5, 'half'), (224, 43.4, 15.5, 'full'), (240, 43.4, 8.0, 'broken'), (255, 44.2, 15, 'full'), (286, 44.2, 13, 'half'), (299, 43.4, 16, 'full'))):
    x, y = polar(a, P.edge(a) - .7); z = T.z(x, y); P.add(column(h, k, i + 60).rot(0, 0, -a).move(x, y, z)); P.circle(x, y, 2.0); T.around(x, y, 1.9, 10)
    if k == 'full': dx, dy = -V((x, y)).normalized(); P.add(banner().rot(0, 0, -a + 180 + 180).move(x + dx * 1.75, y + dy * 1.75, z + h - .3))
a = 33.0
while a < 327:
    if P.free_way(a, 9) and not any(abs(a - b) < 3.4 for b in (58, 76, 103, 118, 134, 178, 193, 208, 224, 240, 255, 286, 299)):
        x, y = polar(a, P.edge(a) + .75); L = q.uniform(2.6, 3.9); f = q.random() < .55; P.add(box((L, 1.0, q.uniform(.9, 1.2) if f else q.uniform(.5, 1.0)), (0, 0, .35), .12, (.98, .92), .05 if f else .12, int(a * 9), MB_L if f else RAW).rot(0, q.uniform(-1, 1) * (0 if f else 5), -a + q.uniform(-3, 3)).move(x, y, T.z(*polar(a, P.edge(a) - .2)) + .1))
        if f: P.add(box((L * .96, .62, .2), (0, 0, 1.0), .06, col=GD if q.random() < .5 else NV_L).rot(0, 0, -a).move(x, y, T.z(*polar(a, P.edge(a) - .2)) + .1))
    a += 4.7
P.gate(BACK, lambda s: join(loft([R((0, 0, -1), 1.75, 1.6, col=NV, sq=4), R((0, 0, .9), 1.65, 1.5, sq=4), R((0, 0, .95), 1.4, 1.28, col=GD, sq=4), R((0, 0, 1.3), 1.34, 1.22, col=MB_L, sq=4), R((0, 0, 6.6), .92, .84, sq=4), R((0, 0, 6.65), 1.2, 1.1, col=GD, sq=4), R((0, 0, 7.2), 1.1, 1.0, sq=4), R((0, 0, 7.25), .8, .74, col=NV, sq=4), R((0, 0, 8.0), .6, .55, sq=4)], 8, MB, flat=True), crystal((0, 0, 7.9), (0, 0, 10.6), .55, 6, .42, .4, LIT), plate([(x * .55, z * .55) for x, z in CROWN], .2, .06, GD).move(0, -1.2, 3.8)))
r = random.Random(77)
for i in range(26):
    a = 34 + i * 292 / 26 + r.uniform(-4, 4) if i < 20 else (-34, 30, -40, 38, -48, 46)[i - 20]; d = r.uniform(56, 80) if i < 20 else r.uniform(66, 78); s = r.uniform(1.6, 5.4); x, y = polar(a, d)
    if min(abs((a - BACK + 180) % 360 - 180), 99) < 12: continue
    z = r.uniform(-7, 15) if i < 20 else r.uniform(16, 44); st = (box((s * 1.25, s, s * .8), (0, 0, 0), s * .07, (.94, .94), s * .04, i, (MB, RAW, MB_L)[i % 3]) if i % 3 else chunk((s * 1.2, s, s * 1.3), 16, i, RAW, boxy=.6)).cut((0, 0, s * .1), (r.uniform(-.3, .3), r.uniform(-.3, .3), 1), MB_L)
    if i % 4 == 1: st = join(st, plate([(-s * .36, -s * .05), (s * .1, -s * .1), (s * .4, s * .06), (s * .1, -.02), (-s * .1, s * .08)], .1, .02, ROSY).move(0, -s * .52, -s * .05))
    P.add(st.rot(r.uniform(-25, 25), r.uniform(-25, 25), r.uniform(0, 360)).move(x, y, z), 'float')

# ------------------------------------------------------------------ lights, blocks, flowers in the joints
for x, y in LAMPS: P.stand('lamp', x, y, 0, 1.15, solid=.42)
for n_, x, y, s, r_ in (('block_a', -22, -33.5, 1.2, 1.55), ('block_a', 30, -24, 1.3, 1.55), ('block_a', -31, -24, 1.15, 1.55), ('block_a', 29.5, 37.5, 1.2, 1.55), ('block_a', -28, 39, 1.0, 1.55), ('block_b', -25, -30.8, 1.3, .75), ('block_b', 27.6, -26, 1.2, .75), ('block_b', 33, -27.5, 1.4, .75), ('block_a', 36, 14, 1.0, 1.55), ('block_b', 33.6, 12.2, 1.2, .75), ('block_a', -4.5, -41, 1.1, 1.55), ('block_b', -30.5, 38, 1.2, .75), ('block_a', -38, 12.8, 1.0, 1.55)): P.stand(n_, x, y, s=s, solid=r_)
def pick(q, x, y, e): g = q.random(); return 'block_c' if g < .42 else 'block_b' if g < .47 else 'flower_n' if g < .66 else 'tuft_n'
P.scatter(170, lambda x, y, near: near * .7 + max(0, n2(x, y, 9, 13) - .32) * (.5 if math.hypot(x - BOSS.x, y - BOSS.y) > 23 and y < 40 else 0), pick, [l['poly'] for l in T.L[1:] if l['col'] in (WAY, LINE, WARM)])
g = T.build(); P.add(g, 'ground'); P.data.update(boss=[BOSS.x, -BOSS.y], entry=[polar(BACK, 38)[0], -polar(BACK, 38)[1]])
mist = lambda co: (smooth((-5 - co.z) / 26) * .85, (.30, .28, .55))
P.build(T, ('scenery', 'skirt', 'float'), reach=8, opts={'ground': dict(ao=.55, gain=.935), 'skirt': dict(fade=mist, ao=.45), 'float': dict(ao=.4)}); P.save('throne'); export('world_throne')
