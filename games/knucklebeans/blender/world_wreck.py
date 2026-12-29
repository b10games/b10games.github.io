"""Region 3, The Wreckyard: ships that did not get past the court. Half a galleon one can run through, its bow with a golden bean, an anchor as high as a house, the lost and found office, an arm out of the deep that plays with a boat -> assets/world_wreck.glb, js/world/wreck.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
BACK, OUT = 153.4, 11.5; P = Region(53, [(OUT, 0), (BACK, 0)], 46, lib=OWN); q = P.q; BOSS = V((2, 4)); bx, by = BOSS
S1, S2, S3, S4 = '#5a6884', '#69779a', '#485672', '#38465f'; RK, RK_L, RK_D, FOG = '#33476f', '#4c6590', '#243759', '#1c3e70'
GH, GO, RED, BLUE = C('#9dffc0', 'glow'), C('#c9a35a', 'gold'), '#a85a5e', '#5c8aac'; WD0, WD1, WD2, WD3 = '#54465a', '#7a6466', '#947a72', '#ac927f'
def hsh(*k): return random.Random(sum(v * p for v, p in zip(k, (7919, 104729, 1299709))) + 5).random()
def height(x, y):
    h = .8 * n2(x, y, 22, 11) + 1.0 * bump(x, y, 26, -38, 14) + .8 * bump(x, y, -40, -14, 13); w = max(flat(math.hypot(x - bx, y - by), 21, 30), flat(math.hypot(x + 29, y - 8), 14, 22)); return P.level(x, y, h * (1 - w))


RIM = P.rim(lambda a: abs((a - 94 + 180) % 360 - 180) < 14); T = P.T = Terrain(RIM, height, S1, .06, 4.8, 5)
def place(p, turn, at, z=None, obj='scenery'): return P.add(p.rot(0, 0, turn).move(at[0], at[1], T.z(at[0], at[1]) if z is None else z), obj)

# ------------------------------------------------------------------ the floor: dark silt, trodden ways, and in the middle a pale place with a compass rose
for i, (x, y, r, c) in enumerate(((-38, 6, 8, S4), (-18, -34, 9, S4), (34, 24, 9, S4), (30, -32, 8, S2), (-20, 36, 8, S2), (40, 6, 7, S4), (-42, -10, 7, S2), (4, -40, 7, S4), (22, 38, 6, S4), (-32, 28, 6, S4))): T.layer(jag(circle(x, y, r, 14, 0, r * .20, i + 3), r * .12, i + 40), c, .06)
for l, w, s in ((curve([polar(BACK, 52), polar(BACK, 40), (12, -26), (6, -15)], 2.2), 6.4, 3), (curve([(4, 23), (7, 32), polar(OUT, 42), polar(OUT, 52)], 2.2), 6.0, 8), (curve([(-16, 1), (-24, -5), (-30, -12)], 2.2), 4.4, 5), (curve([(-29, 21), (-26, 30), (-17, 24), (-11, 17)], 2.2), 4.0, 6)): T.layer(jag(strip(l, w, .5, s), .3, s), S2, .08)
T.layer(jag(circle(bx, by, 20.8, 44), .6, 3), S3, .10, .12, S4); T.layer(jag(circle(bx, by, 19.6, 44), .35, 4), '#8492a8', .10); T.layer(circle(bx, by, 17.6, 40), '#75839c', .10); T.layer(circle(bx, by, 17.1, 40), '#929fb2', .10)
for i in range(8):
    a = i * 45 + 11.5; l = 15.6 if i % 2 == 0 else 10.6
    for s, c in ((-1, '#a3afbf'), (1, '#7f8ca4')): T.layer([V(polar(a, l, bx, by)), V(polar(a + s * 22.5, 4.6, bx, by)), V((bx, by))], c, None)
P.add(skirt(RIM, T.z, [(-.6, .3, .1, .2, S3), (-4, .2, .8, .3, RK), (-10, .6, 1.4, .5, RK_D), (-38, 2, 4, 1.2, '#182748')], 6), 'skirt')
def needle(x, y, r, h, seed, obj='scenery', m=lambda c: c, z0=-7):
    """a tooth of rock, the kind that ships do not see"""
    Q = random.Random(seed); S = outline(7, seed, .26); lx, ly = Q.uniform(-.16, .16) * h, Q.uniform(-.16, .16) * h; t = Q.uniform(0, 50); g = lambda z, f, c, k=0, zg=0: R((x + lx * k, y + ly * k, z), r * f, r * f * .85, col=m(c), shape=S, turn=t, zig=zg * r)
    P.add(loft([g(z0, 1.6, RK_D), g(.3, 1.12, RK), g(h * .42, .80, RK, .4), g(h * .46, .66, RK_L, .45, .10), g(h * .80, .34, RK_L, .8, .06), g(h, .03, RK_L, 1)], 7, m(RK), flat=True), obj)


# ------------------------------------------------------------------ how ships are built
HULL = [WD0, WD1, WD2, RED, WD3, WD2, BLUE, WD3, RED]
def tab(z, T_):
    for (a, u), (b, v) in zip(T_, T_[1:]):
        if z <= b: return u + (v - u) * max(0, (z - a) / (b - a))
    return T_[-1][1]
def shell(ST, Z, beam, rail, shift=lambda y, z: 0, gone=lambda s, i, j: False, t=.24, cols=HULL, seed=1):
    """both sides of a hull, plank by plank. ST: places along y, Z: heights of the seams, beam(y, z): half width, rail(y): how high, gone: planks that the sea took"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); N, M = len(ST) - 1, len(Z) - 1
    for s in (-1, 1):
        ok = lambda i, j: 0 <= i < N and 0 <= j < M and Z[j + 1] <= rail((ST[i] + ST[i + 1]) / 2) + .1 and not gone(s, i, j)
        for i in range(N):
            for j in range(M):
                if not ok(i, j): continue
                e0, e1 = (0 if ok(i - 1, j) or i == 0 else -.9 * hsh(i, j, s + seed)), (0 if ok(i + 1, j) else .9 * hsh(i, j, s + seed + 9)); p = lambda k, l, o, e: V((s * (beam(ST[k], Z[l]) + o), ST[k] + e + shift(ST[k], Z[l]), Z[l])); d = .5 * (e1 != 0)
                A, B, D, E = p(i, j, .13, e0), p(i + 1, j, .13, e1), p(i + 1, j + 1, 0, e1 - d), p(i, j + 1, 0, e0); a, b, d_, e = p(i, j, .13 - t, e0), p(i + 1, j, .13 - t, e1), p(i + 1, j + 1, -t, e1 - d), p(i, j + 1, -t, e0); c = cols[j % len(cols)]; c = mix(c, '#ffffff', .07) if (i // 3 + j) % 2 else c
                for f, k in (((A, B, D, E), c), ((e, d_, b, a), WOOD_D), ((E, D, d_, e), c), ((a, b, B, A), c), *((((A, E, e, a), WOOD_L),) if not ok(i - 1, j) else ()), *((((B, b, d_, D), WOOD_L),) if not ok(i + 1, j) else ())): x = bm.faces.new([bm.verts.new(v) for v in f]); x[lay] = kb._paint_id(k)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


def window(w, h, glow=GH, frame=GO, bars=1): return join(plate([(-w / 2 - .14, -.14), (w / 2 + .14, -.14), (w / 2 + .14, h * .8), (w * .26, h + .16), (-w * .26, h + .16), (-w / 2 - .14, h * .8)], .20, .03, frame), plate([(-w / 2, 0), (w / 2, 0), (w / 2, h * .76), (w * .22, h), (-w * .22, h), (-w / 2, h * .76)], .30, .02, glow), *[box((.09, .38, h), (0, 0, h / 2), .01, col=frame)] * bars, *[box((w, .38, .09), (0, 0, h * .46), .01, col=frame)] * bars)
def biglamp(): return join(loft([R((0, 0, 0), .16, col=GO), R((0, 0, .5), .12), R((0, 0, .6), .42)], 6, GO, flat=True), loft([R((0, 0, .6), .40), R((0, 0, 1.1), .52), R((0, 0, 1.6), .38)], 6, GH, flat=True), loft([R((0, 0, 1.58), .56, col=GO), R((0, 0, 1.75), .50), R((0, 0, 2.1), .16), R((0, 0, 2.5), 0)], 6, GO, flat=True))
def mast(h, r=.42, yards=(), nest=0, foot=0):
    """yards: (height, length, tilt)"""
    p = [loft([R((0, 0, foot), r, col=WOOD_D), R((0, 0, foot + 1.4), r, col=WOOD), R((0, 0, h * .6), r * .86, col=WOOD_L), R((0, 0, h * .62), r * .84, col=WOOD), R((0, 0, h), r * .70, zig=.25), R((.05, 0, h + .3), .1)], 6, WOOD, flat=True)]
    for z, l, t in yards: p.append(join(loft([R((-l / 2, 0, 0), .10), R((-l * .3, 0, 0), .20), R((l * .3, 0, 0), .20), R((l / 2, 0, 0), .10)], 5, WOOD_D, side=(0, 0, 1)), ring(r * 1.1, .10, 6, 4, IRON).move(0, .1, 0)).rot(0, t, 0).move(0, -r - .1, z))
    if nest: p.append(loft([R((0, 0, nest - .5), r * 1.1, col=WOOD_D), R((0, 0, nest), 1.10, col=WOOD_L), R((0, 0, nest + .12), 1.15, col=WOOD), R((0, 0, nest + 1.0), 1.32, col=WOOD_L), R((0, 0, nest + 1.0), 1.16, col=WOOD_D), R((0, 0, nest + .2), 1.0)], 9, WOOD, flat=True))
    return join(*p)


# ------------------------------------------------------------------ the galleon: the half with the cabin, lit by nobody
ST = [2.0 * i for i in range(14)]; ZL = [-.9, 1.1, 2.7, 4.3, 5.9, 7.5, 9.1, 10.7, 12.3, 14.0]; LEAN = math.tan(rad(8))
def beam_a(y, z): return (5.2 + .9 * sin(min(1, y / 13) * pi / 2)) * tab(z, ((-1, .92), (1.1, .98), (2.7, 1.03), (4.3, 1.06), (5.9, 1.04), (7.5, .98), (9.1, .92), (10.7, .87), (12.3, .83), (14.0, .80)))
def rail_a(y): return 14.0 if y < 6 else 10.7 if y < 10.5 else 7.5
def gone_a(s, i, j):
    y, z = ST[i] + 1, ZL[j]; return (s > 0 and 13 < y < 20.5 and z < 5.4 and not (z < -.5)) or (y > 20 and z > 4) or (y > 22 and z > 2.5 and hsh(i, j, s) < .6) or (y > 24 and z > 1) or (y > 11 and z > 2 and hsh(i, j, s + 3) < .13)
A = [shell(ST, ZL, beam_a, rail_a, lambda y, z: -max(0, z - 4) * LEAN * max(0, 1 - y / 4), gone_a)]
for i in range(1, 14):
    for s in (-1, 1):
        y = 2 * i; top = rail_a(y - .5) + (.5 if y < 20 else 1.2 + 2.2 * hsh(i, s, 4)); low = 5.6 if s > 0 and 13.5 < y < 20.5 else -.9; A.append(tube([V((s * (beam_a(y, z) - .40 + (.25 * (z - 7.5) if y > 19 and z > 7.5 else 0)), y + hsh(i, s, 2) * .3, z)) for z in [z for z in (-.9, 2.7, 5.9, 7.5) if z >= low - .1] + [top]], .21, 4, WOOD_D if i % 2 else '#5c4c52'))
for y in range(1, 26, 4): b = beam_a(y, 7.2) - .3; cut = y > 17; A.append(box((b * (1.1 if cut else 2), .36, .40), (-b * .45 if cut else 0, y, 7.2), .05, col=WOOD_D))
for k, (z, n, L0, L1) in enumerate(((7.52, 5, 9.6, 12.5), (10.75, 5, 5.4, 6.6))):
    for i in range(n): L_ = L0 + (L1 - L0) * hsh(i, k, 1); b = beam_a(4, z) - .25; A.append(box((b * 2 / n - .05, L_, .16), (-b + (i + .5) * b * 2 / n, L_ / 2 - .3, z), .03, col=(WOOD, WOOD_L)[(i + k) % 2]))
A += [box((beam_a(10.4, 9) * 2 - .4, .24, 3.1), (0, 10.3, 9.1), .05, col=WOOD), box((beam_a(10, 10.7) * 2 + .3, .5, .22), (0, 10.4, 10.8), .05, col=GO), window(1.1, 1.5).rot(0, 0, 180).move(-2.6, 10.5, 8.5), window(1.1, 1.5).rot(0, 0, 180).move(2.6, 10.5, 8.5), box((1.4, .34, 2.3), (0, 10.35, 8.75), .04, col=WOOD_D)]
for s in (-1, 1):
    for y, z in ((3, 5.1), (7, 5.1), (11, 5.1), (23, 5.1)) if s > 0 else ((5, 5.1), (9, 5.1), (15, 5.1)):          # gun ports: a frame, green light, the lid up, a cannon that looks out
        b = beam_a(y, z) + .10; i = int(y); A += [box((.34, 1.55, 1.40), (s * b, y, z), .04, col=GO), box((.42, 1.22, 1.08), (s * b, y, z), .03, col=C('#5fd09a', 'soft') if i % 4 != 3 or s < 0 else '#1b2440'), plate([(-.72, 0), (.72, 0), (.68, 1.2), (-.68, 1.2)], .10, .03, RED, WOOD_L).rot(62, 0, 0).rot(0, 0, 90 * s).move(s * (b + .10), y, z + .70)]
        if i % 4 == 3: A.append(loft([R((s * (b - .4), y, z), .30, col=IRON), R((s * (b + 1.05), y, z + .10), .23, col=IRON_L), R((s * (b + 1.12), y, z + .10), .32), R((s * (b + 1.32), y, z + .12), .29), R((s * (b + 1.32), y, z + .12), .17, col=INK), R((s * (b + .8), y, z + .1), .1)], 8, IRON, side=(0, 0, 1)))
    for y in (1.6, 3.6, 5.6, 8.2): A.append(window(.95, 1.25).rot(0, 0, 90 * s).move(s * (beam_a(y, 8.3) + .02), y - (.6 if y < 2 else 0), 7.8))
    for y in (2.4, 4.6): A.append(window(.8, 1.1).rot(0, 0, 90 * s).move(s * (beam_a(y, 11.6) + .02), y - .5, 11.05))
    for a_, b_, z in ((-1.4, 6.0, 14.15), (6.0, 10.6, 10.85), (10.6, 19.0, 7.65)): A.append(box((.42, b_ - a_, .26), (s * (beam_a((a_ + b_) / 2, z) - .1), (a_ + b_) / 2, z), .06, col=GO if z > 8 else WOOD_L))
B0 = lambda z: beam_a(0, z)
G = [plate([(-B0(3.4) - .1, 3.4), (-4.2, 4.4), (-3.1, 4.0), (-2.0, 5.1), (-.7, 4.6), (.7, 5.3), (2.1, 4.5), (3.3, 5.0), (4.3, 4.0), (B0(3.4) + .1, 3.4), (B0(5.9) + .1, 5.9), (B0(9.1) + .1, 9.1), (B0(12.3) + .1, 12.3), (4.5, 14.2), (3.7, 15.2), (2.4, 15.5), (1.5, 16.8), (0, 17.3), (-1.5, 16.8), (-2.4, 15.5), (-3.7, 15.2), (-4.5, 14.2), (-B0(12.3) - .1, 12.3), (-B0(9.1) - .1, 9.1), (-B0(5.9) - .1, 5.9)], .5, .10, RED, GO)]
G += [window(1.15, 2.3).move(x, -.24, 7.1) for x in (-3.5, -1.75, 0, 1.75, 3.5)] + [window(1.0, 1.7).move(x, -.24, 11.0) for x in (-2.0, 0, 2.0)] + [box((10.9, .5, .34), (0, -.3, z), .08, col=GO) for z in (10.2, 13.5)] + [box((11.6, 1.7, .30), (0, -.9, 6.5), .08, col=WOOD_L), box((11.4, .16, .16), (0, -1.6, 7.5), .03, col=GO)] + [box((.14, .14, 1.0), (x * .95, -1.6, 7.0), .03, col=GO) for x in range(-6, 7)]
G += [fanplate(1.7, (GO, C('#ffe2a0', 'gold')), .5, 5).move(0, -.35, 13.9)] + [plate([(s * .3, 0), (s * 1.6, .25), (s * 2.6, -.35), (s * 2.0, .6), (s * 1.1, .8), (s * .3, .5)][::s], .3, .06, GO).move(s * .7, -.35, 14.1) for s in (-1, 1)] + [plate([(-1.0, .9), (1.0, .9), (.8, 1.9), (0, 1.5), (-.8, 1.9)], .3, .05, GO).move(0, -.25, 4.6)] + [biglamp().scale(k).move(x, -.2, z) for x, z, k in ((-3.3, 15.2, .95), (0, 17.2, 1.2), (3.3, 15.2, .95))]
A += [join(*G).rot(8, 0, 0, about=(0, 0, 4))] + [plate([(s * 3.7, -.9), (s * (B0(0) + .1), -.9), (s * (B0(3.5) + .1), 3.6), (s * 4.3, 4.2), (s * 4.0, 2.4), (s * 3.5, 1.2)][::s], .4, .08, WOOD_D, WOOD_L) for s in (-1, 1)]
A += [mast(21, .46, ((16.5, 9.5, 11),), 18.2, 7.4).rot(-5, 4, 0, about=(0, 8, 7.4)).move(0, 8, 0), ring(.95, .10, 10, 4, WOOD_L).rot(90, 0, 0).move(0, 4.4, 12.1), box((.24, .5, 1.3), (0, 4.6, 11.4), .04, col=WOOD_D), *[box((.09, .10, 2.4), (0, 4.4, 12.1), .02, col=WOOD_L).rot(0, a, 0, about=(0, 4.4, 12.1)) for a in (0, 45, 90, 135)]]
A += [disc(1.5, .4, (beam_a(6, 2) + .5, 6.4, 2.0), CORALS['pink'], 9, 3, (0, 8)), disc(1.0, .35, (beam_a(5, 3) + .4, 4.8, 3.0), CORALS['viol'], 9, 4, (0, 8)), disc(1.7, .4, (beam_a(9, 1) + .4, 10.0, 1.1), CORALS['viol'], 9, 5, (0, 6)), disc(1.2, .35, (beam_a(21, 2) + .5, 22.0, 2.2), CORALS['peach'], 9, 6, (0, 8)), disc(1.4, .4, (-beam_a(9, 3) - .4, 9.0, 2.6), CORALS['pink'], 9, 7, (0, -8)), disc(1.1, .35, (-4.6, -.5, 4.9), CORALS['peach'], 9, 8, (6, 0))]
MA = Matrix.Translation((-30.5, -5.0, 0)) @ Matrix.Rotation(rad(-6), 4, 'Z') @ Matrix.Rotation(rad(6), 4, 'Y'); SH = lambda x, y, z=0: MA @ V((x, y, z)); P.add(join(*A).mat(MA))
for s, y, l in ((1, 6.4, 6.9), (1, 23.6, 2.6), (-1, 12.8, 13.4)): c = SH(s * 5.55, y); P.box(c.x, c.y, .75, l, -6)
for s in (-1, 1): c = SH(s * 4.45, -.2); P.circle(c.x, c.y, .85)
for y, z in ((5.0, 7.2), (17.0, 7.1)): c = SH(0, y, z); P.stand('soft_hang_light', c.x, c.y, 0, 1.0, z=c.z)
c = SH(0, 8.3, 16.3); P.stand('soft_hang_sail', c.x, c.y, -6, 1.0, z=c.z)
c = SH(-3.4, 16.5); P.stand('chest_a', c.x, c.y, 58, 1.35, z=T.z(c.x, c.y) - .1); P.circle(c.x, c.y, 1.1); CH1 = c
for (x, y, z), (u, v, w), s in (((.6, 9.4, 19.4), (5.0, 1.0, 14.2), 1.0), ((.6, 9.4, 19.4), (-5.0, 1.0, 14.2), 1.0), ((.6, 9.4, 19.4), (5.9, 14.5, 7.7), 1.2), ((.6, 9.4, 19.4), (-5.9, 14.5, 7.7), 1.2), ((.6, 9.4, 19.4), (5.9, 18.5, 7.7), 1.6)): P.add(rope(SH(x, y, z), SH(u, v, w), s, .06, '#8a7a62', 6))

# ------------------------------------------------------------------ the bow, its nose in the air
S5 = [0, 2, 4, 6, 8, 10, 12, 13.6, 15, 16.2, 17]; Z5 = [0, 1.0, 2.2, 3.6, 5.0, 6.4, 7.8]
def beam_b(y, z): return max(.12, 5.4 * max(0, 1 - (max(0, y) / 17.3) ** 2.6) ** .7 * tab(z, ((0, .05), (1.0, .45), (2.2, .72), (3.6, .90), (5.0, .98), (6.4, 1.0), (7.8, .97))))
rake = lambda y, z: (y / 17) ** 3 * z * .38; B = [shell(S5, Z5, beam_b, lambda y: 7.8 if y > 9 else 6.4, rake, lambda s, i, j: (i == 0 and hsh(i, j, s) < .6) or (i in (1, 2) and j in (2, 3) and hsh(i, j, s) < .45) or (i == 4 and j == 3 and s < 0), .24, [WD0, WD1, WD2, RED, WD3, WD2])]
B += [tube([V((0, y, -.05)) for y in (-.6, 6, 12, 16)] + [V((0, 17 + .05 + rake(17, z), z)) for z in (1.2, 4, 7.9)], [.30, .30, .30, .32, .32, .30, .26], 5, WOOD_D)] + [tube([V((s * (beam_b(y, z) - .38), y, z)) for z in (.6, 2.2, 5.0, 6.4)] + [V((s * (beam_b(y, 6.4) - .3), y, 7.0 + 1.6 * hsh(i, s, 8) * (y < 5)))], .19, 4, '#5c4c52') for i, y in enumerate((-.4, 1, 3, 5, 7)) for s in (-1, 1)]
for i in range(11): y = 1.0 + i * 1.3; i in (2, 5) or B.append(box((beam_b(y, 6) * 2 - .5, 1.22, .16), (0, y, 6.05), .03, col=(WOOD, WOOD_L)[i % 2]))
B += [box((.40, 7.6, .26), (0, 0, 0), .06, col=GO).rot(0, 0, s * 26).move(s * (beam_b(12.6, 7.8) - .1), 12.4 + rake(12.6, 7.8), 7.95) for s in (-1, 1)] + [tube([(0, 13, 7.0), (0, 18, 9.0), (0, 27, 13.2)], [.42, .38, .16], 6, WOOD_L), tube([(0, 16, 1.0), (0, 18.4, 3.2), (0, 20.2, 6.2)], [.24, .30, .22], 5, GO), disc(1.5, .4, (-beam_b(6, 2) - .3, 6.2, 2.0), CORALS['pink'], 9, 3, (0, -20)), disc(1.1, .35, (-beam_b(8, 1) - .3, 8.4, 1.2), CORALS['peach'], 9, 4, (0, -20)), disc(1.3, .4, (-beam_b(3, 3) - .3, 3.4, 3.4), CORALS['viol'], 9, 5, (0, -14))]
def golden_bean():
    """the figure below the bowsprit: fists first"""
    g, l = C('#d9a63f', 'gold'), C('#ffe39a', 'gold'); p = [loft([R((0, 0, -.3), .2, col=g), R((0, 0, .05), .66), R((0, 0, .8), .84), R((0, 0, 1.55), .80, col=l), R((0, 0, 2.15), .56), R((0, 0, 2.45), .0)], 9, g, flat=True), loft([R((0, 0, .55), .90, col=C('#b57f2e', 'gold')), R((0, 0, .78), .90)], 9, g, flat=True)]
    for s in (-1, 1): p += [chunk((.34, .16, .42), 10, 1, '#fff4dc', (s * .27, -.72, 1.62)), chunk((.17, .10, .24), 8, 2, INK, (s * .25, -.81, 1.62)), box((.44, .14, .12), (0, 0, 0), .03, col=C('#8a5f24', 'gold')).rot(0, s * 20, 0).move(s * .28, -.76, 1.98), tube([(s * .72, -.1, 1.15), (s * .95, -.7, 1.25), (s * .62, -1.3, 1.5 + .25 * s)], .17, 5, g), chunk((.72, .80, .72), 16, 3 + s, l, (s * .60, -1.75, 1.55 + .3 * s))]
    return join(*p)
MB = Matrix.Translation((41.2, -6.5, -1.5)) @ Matrix.Rotation(rad(24), 4, 'Z') @ Matrix.Rotation(rad(27), 4, 'X') @ Matrix.Rotation(rad(-7), 4, 'Y'); BO = lambda x, y, z=0: MB @ V((x, y, z)); P.add(join(*B).mat(MB)); P.add(golden_bean().scale(1.25).rot(0, 0, 180).rot(-38, 0, 0).mat(Matrix.Translation(BO(0, 20.4, 6.0)) @ Matrix.Rotation(rad(24), 4, 'Z')))
c = BO(0, 3.4); P.box(c.x, c.y, 5.3, 5.0, 24); c = BO(0, 9.6); P.box(c.x, c.y, 1.5, 1.5, 24); c = BO(0, 23.6, 11.4); P.stand('soft_hang_light', c.x, c.y, 0, 1.0, z=c.z); BL = c

# ------------------------------------------------------------------ the anchor with its chain, a mast like a dead tree, a fallen one
def anchor(h=9.4):
    f = [(sin(rad(a)) * 3.5, 0, 3.6 - cos(rad(a)) * 3.5) for a in range(-72, 73, 18)]; p = [loft([R((0, 0, .1), .46, sq=3), R((0, 0, h - 1.2), .32, sq=3), R((0, 0, h), .40, sq=3, col=IRON_L), R((0, 0, h + .2), .2)], 8, IRON, flat=True), tube(f, [.16, .28, .38, .44, .50, .44, .38, .28, .16], 6, IRON), ring(.74, .16, 10, 5, IRON_L).rot(90, 0, 0).move(0, 0, h + .75)]
    p += [box((.62, 6.0, .62), (0, 0, h - 1.6), .12, (.8, 1), col=WOOD), *[box((.74, .30, .74), (0, y, h - 1.6), .04, col=IRON_L) for y in (-2.0, -.6, .6, 2.0)]] + [plate([(-1.05, -.2), (1.05, -.2), (.55, 1.0), (0, 1.9), (-.55, 1.0)], .24, .08, IRON_L, IRON).rot(0, 0, 90).rot(0, s * 34, 0).move(s * 2.95, 0, 2.0) for s in (-1, 1)]
    return join(*p, disc(.9, .3, (.5, -.2, 5.2), CORALS['pink'], 9, 3), disc(.6, .25, (.4, .25, 6.0), CORALS['peach'], 9, 4))
AN = (31.8, -20.6); MN = Matrix.Translation((*AN, T.z(*AN) - 1.9)) @ Matrix.Rotation(rad(8), 4, 'Z') @ Matrix.Rotation(rad(-15), 4, 'Y') @ Matrix.Rotation(rad(9), 4, 'X') @ Matrix.Scale(1.5, 4); P.add(anchor().mat(MN)); P.circle(*AN, 1.6)
for u in (-2.4, -1.2, 1.2, 2.4): c = MN @ V((u, 0, 1.6)); P.circle(c.x, c.y, 1.2)
T.around(*AN, 2.4)
top = MN @ V((0, 0, 9.4 + .5)); g = lambda x, y, u=0: V((x, y, T.z(x, y) + .2 + u)); CHN = bow([top, top + V((1.6, 1.0, -4.4)), g(39.0, -15.4, 2.0), g(40.0, -17.6), g(41.0, -21.6), g(41.6, -26.2), V((45.0, -29.4, -1.2)), V((46.8, -31.0, -7)), V((47.6, -32.0, -14))], 1.30)
for i, (a, b) in enumerate(zip(CHN, CHN[1:])): d = (b - a).normalized(); s = d.orthogonal() if abs(d.z) > .9 else V((-d.y, d.x, 0)).normalized(); u = d.cross(s); m = Matrix((d, s, u) if i % 2 else (d, u, -s)).transposed().to_4x4(); P.add(ring(.64, .19, 8, 4, IRON_L if i % 3 else IRON).scale(1.32, .80, 1).mat(Matrix.Translation((a + b) / 2) @ m))
MA2 = (-24.5, -26.0); place(mast(15.5, .55, ((9.2, 9.0, -9), (13.0, 6.0, 14)), 10.6).rot(4, -7, 0), 28, MA2, T.z(*MA2) - .5); P.circle(*MA2, .8); T.around(*MA2, .8)
for x, z, k, y in ((-1.0, 9.0, .95, -.4), (.4, 12.8, .62, -.6)): c = Matrix.Rotation(rad(28), 3, 'Z') @ V((x - z * .12, y - z * .07, 0)); P.stand('soft_hang_sail', MA2[0] + c.x, MA2[1] + c.y, 28, k, z=T.z(*MA2) + z)
for (x, y), s in (((-29.5, -31.5), 1.4), ((-17.5, -29.5), 1.2)): P.add(rope((MA2[0] - 1.5, MA2[1] - 1, 13.4), (x, y, T.z(x, y) + .1), s, .06, '#8a7a62', 6))
FA = (31.6, 31.0); place(mast(19, .60, ((11, 7.0, 0),), 14.0).rot(-84, 0, 0).move(0, -8.5, .75), -44, FA); P.box(31.4, 31.2, .85, 9.0, -44)

# ------------------------------------------------------------------ lost and found: somebody lives below a boat
def skiff(cols=(WOOD_L, RED, WOOD)):
    """a rowing boat"""
    p = loft([R((0, -2.7, 1.15), .10, .10, col=cols[0]), R((0, -1.9, 1.05), .80, .66), R((0, 0, .95), 1.12, .90), R((0, 1.9, 1.02), .86, .70), R((0, 2.5, 1.10), .55, .50)], 8, cols[0], side=(1, 0, 0)).cut((0, 0, 1.02), (0, 0, 1), keep='neg'); p.paint(cols[1], lambda c, n: abs(n.x) > .75).paint(cols[2], lambda c, n: n.z > .9)
    return join(p, *[plate([(-2.5, 0), (2.6, 0), (2.4, .22), (-2.3, .22)], .14, .03, GO).rot(0, 0, 90).rot(0, 0, s * 5).move(s * .98, 0, .92) for s in (-1, 1)])
HUT = polar(-162, 43.6); HT = 152; h = [skiff().rot(0, 180, 0).scale(1.55, 1.5, 1.35).rot(0, 0, 90).move(0, 0, 3.7), box((5.0, 2.6, 2.3), (0, 0, 1.15), .1, col=WOOD_D), box((1.3, .2, 1.9), (-.7, -1.32, .95), .03, col='#141c38'), *[box((.16, .30, 2.05), (x, -1.34, 1.0), .03, col=WOOD_L) for x in (-1.45, .05)], box((1.8, .30, .18), (-.7, -1.34, 2.05), .03, col=WOOD_L), window(.8, .8, C('#ff9ac0', 'glow'), WOOD_L).move(1.4, -1.32, .9), box((2.0, .10, .75), (0, 0, 0), .04, col=WOOD_L).rot(0, 5, 0).move(-.7, -1.75, 2.75), plate([(-.62, 0), (-.30, .20), (.10, .20), (.40, .03), (.66, .22), (.66, -.22), (.40, -.03), (.10, -.20), (-.30, -.20)], .06, .01, C('#9dffc0', 'soft')).move(-.7, -1.82, 2.75)]
h += [box((1.5, .9, .10), (3.4, -1.6, .75), .02, col=WOOD_L), *[box((.09, .09, .75), (3.4 + x, -1.6 + y, .37), .01, col=WOOD_D) for x in (-.6, .6) for y in (-.3, .3)], loft([R((3.2, -1.6, .80), .12), R((3.2, -1.6, 1.02), .17), R((3.2, -1.6, 1.0), .1)], 7, '#fff0dc', flat=True), loft([R((-3.5, -1.5, 2.15), 0), R((-3.5, -1.5, 1.95), .55, zig=.10), R((-3.5, -1.5, 1.62), 1.05, zig=.12, col=PINK), R((-3.5, -1.5, 1.66), .9, col=PINK_D)], 10, PINK, flat=True), tube([(-3.5, -1.5, 0), (-3.5, -1.5, 2.3)], .045, 4, WOOD_L), loft([R((-2.5, -1.9, 0), .20, .32, col='#5a6f9a'), R((-2.5, -1.95, .20), .20, .30), R((-2.5, -1.75, .30), .17, .18), R((-2.5, -1.75, .85), .21, col='#7f93b8'), R((-2.5, -1.75, .95), .22), R((-2.5, -1.75, .9), .14, col=INK)], 7, '#5a6f9a', flat=True)]
place(join(*h), HT, HUT); P.box(*HUT, 4.0, 2.0, HT); T.around(*HUT, 2.4); HV = lambda x, y, z=0: Matrix.Rotation(rad(HT), 3, 'Z') @ V((x, y, z)) + V((*HUT, T.z(*HUT)))

# ------------------------------------------------------------------ guns, chests, barrels; posts with lanterns
EYES = [[HV(-.7, -1.46, 1.25), HT, .17]]
for x, y, t, s in ((-19.5, -13.5, 48, 1.25), (26.5, 6.5, -70, 1.25), (-8.0, 31.6, 25, 1.25)): P.stand('cannon_a', x, y, t, s); P.circle(x, y, 1.35); T.around(x, y, 1.35)
for n, x, y, t, s in (('chest_a', 25.2, 24.2, 118, 1.3), ('barrel_a', 23.4, 25.8, 0, 1.15), ('crate_a', 24.4, 26.8, 30, 1.2), ('chest_c', 4.6, -44.0, 160, 1.35), ('barrel_a', 29.5, -24.2, 20, 1.1), ('barrel_a', -11.0, 32.2, 0, 1.1), ('crate_a', -36.8, -8.2, 18, 1.3), ('barrel_a', -37.4, -6.6, 0, 1.2), ('crate_a', -16.6, -39.2, 40, 1.1)): P.stand(n, x, y, t, s)
P.circle(24.4, 25.6, 1.9); P.circle(4.6, -44.0, 1.2); P.circle(-37.0, -7.4, 1.6); v = Matrix.Rotation(rad(160), 3, 'Z') @ V((0, -.72, 1.30)); EYES.append([V((4.6, -44.0, T.z(4.6, -44.0))) + v, 160, .13])
def lpost(h=5.6): return join(loft([R((0, 0, -.6), .30, col=WOOD_D), R((.05, 0, h * .4), .22, col=WOOD), R((-.10, 0, h * .8), .19, col=WOOD_L), R((0, 0, h + .3), .15)], 5, WOOD, flat=True), tube([(-.35, 0, h - .7), (.6, 0, h - .05), (1.55, 0, h)], [.10, .10, .07], 4, WOOD_D), chunk((1.2, 1.1, .5), 12, 3, RK_L, (0, 0, .05)))
LAMPS = []; RB = {}
for x, y, t in ((10.8, -25.5, 180), (23.8, -30.5, 200), (-13.2, 27.0, -60), (23.8, 15.4, 30)):
    v = Matrix.Rotation(rad(t), 3, 'Z') @ V((1.5, 0, 0)); place(lpost(), t, (x, y)); P.circle(x, y, .5); z = T.z(x, y); P.stand('soft_hang_light', x + v.x, y + v.y, 0, .85, z=z + 5.55); LAMPS.append([x + v.x, y + v.y, z + 3.5, 10, 2, 1.7])
def post(s):
    """two ribs of a ship that bend over the way"""
    r_ = lambda k, h, y: tube(bow([(-.2, y, -1), (-1.0 * k, y, h * .28), (-.7 * k, y, h * .60), (1.0 * k, y, h * .88), (3.6 * k, y, h)], 1.4), [.62 * k - .032 * k * i for i in range(len(bow([(-.2, y, -1), (-1.0 * k, y, h * .28), (-.7 * k, y, h * .60), (1.0 * k, y, h * .88), (3.6 * k, y, h)], 1.4)))], 5, WOOD if y else WOOD_L)
    return join(r_(1.0, 12.5, 0), r_(.84, 10.0, 1.5), chunk((3.2, 3.0, 1.3), 16, 4, RK, (0, .3, .1)), *[box((2.4 - .3 * k, 2.2, .18), (-.7, .8, 2.2 + 2.0 * k), .03, col=(WOOD, RED)[k % 2]).rot(0, 6 * k - 6, 0) for k in range(3)], disc(1.0, .3, (.5, -.9, 1.1), CORALS['viol'], 9, 6))
P.gate(OUT, post); dg = P.dir[OUT]; sg = V((dg.y, -dg.x))
for s in (-1, 1): c = dg * 47.0 + sg * s * 2.1; P.stand('soft_hang_light', c.x, c.y, 0, 1.0, z=12.3); LAMPS.append([c.x, c.y, 9.9, 13, 2, 2.2])
for (x, y, z), r, k, l in ((SH(0, 5.0, 4.8), 10, 2, 2.2), (SH(0, 17.0, 4.7), 12, 2, 2.2), (SH(0, -4.6, 7.0), 12, 2, 0), (HV(1.0, -3.0, 2.2), 7, 4, 0), (BL - V((0, 0, 2.4)), 11, 2, 2.2), (BO(-3.0, 21.0, 9.0), 12, 6, 0), ((30.5, 3.0, 3.6), 15, 3, 0)): LAMPS.append([x, y, z, r, k] + ([l] if l else []))

# ------------------------------------------------------------------ rocks at the edge, and somebody big who plays with a boat
for i in range(44):
    a = i * 360 / 44 + q.uniform(-2.5, 2.5); d = (a + 180) % 360 - 180
    if not P.free_way(a, 13) or -172 < d < -152 or 78 < d < 112: continue
    hh = q.uniform(4, 10) * (.55 if -50 < d < 40 else 1.0 if abs(d) < 125 else .75); r = q.uniform(1.6, 2.9); x, y = polar(a, P.edge(a) + r * .95); needle(x, y, r, hh, i); q.random() < .55 and needle(*polar(a + q.uniform(2.2, 3.6), P.edge(a) + r * 1.3), r * .62, hh * .55, i + 90)
AR = V(polar(-27, 57)); e, t_ = AR.normalized(), V((AR.y, -AR.x)).normalized(); w3 = lambda out, side, z: V((*(AR + e * out + t_ * side), z)); BC = w3(.2, 6.0, 20.2)
VIO, VIO_L = '#8a5fc0', '#f0b4d8'; P.add(arm([w3(5, -6, -36), w3(3, -5, -16), w3(0, -1.5, -2), w3(1.0, -4.2, 7), w3(1.6, -3.2, 12.5), w3(1.4, 1.0, 16.4), w3(.6, 6.4, 17.3), w3(0, 11.2, 19.0), w3(-.4, 13.0, 22.6), w3(-.6, 11.2, 25.4), w3(-.6, 8.9, 24.6), w3(-.5, 9.2, 22.9)], 3.8, .30, VIO, VIO_L, 9, 1.7, None, .60), 'arm')
bt = join(skiff((WOOD_L, BLUE, WOOD)), tube([(0, -.3, .9), (0, -.2, 5.2)], [.10, .07], 5, WOOD_D), plate([(.1, 0), (2.0, .2), (.2, 3.4)], .06, .02, CLOTH, CLOTH_D).rot(0, 0, 90).move(0, -.2, 1.5), chunk((.42, .42, .52), 9, 2, C('#8ff0ff', 'hot'), (0, -2.35, 1.80)), box((.08, .08, .6), (0, -2.35, 1.3), .01, col=WOOD_D)).scale(1.9); P.add(bt.rot(0, 0, 90 + 27 + 14).rot(0, 8, 0).move(*(BC + V((0, 0, -.6)))), 'arm'); LAMPS += [[*(BC + V((0, 0, 1.6)) + V((-e.x, -e.y, 0)) * 3), 15, 3], [30.0, -23.6, 3.4, 13, 6]]
for i, y in enumerate([-33 + 8.3 * k for k in range(9)]):          # the biggest ship of all: one only sees after a while that one stands in it
    for s in (-1, 1):
        x = s * 40
        for _ in range(6): E = P.edge(math.degrees(math.atan2(x, y))) + 2.4; x = s * math.sqrt(max(1, E * E - y * y))
        n_ = V((x, y)).normalized(); k = (1.0 - .22 * abs(y) / 33) * (1, .62, 1.06, .94, .50, 1.02, .98, .70, 1)[(i * 2 + (s > 0) * 3) % 9]; H = 25 * k; F_ = lambda z, o: V((x + n_.x * o, y + n_.y * o * .6, z)); full = k > .66; PT = [F_(-9, -2.4), F_(-1, .2), F_(H * .24, 2.6), F_(H * .48, 3.2), F_(H * .70, 1.9), F_(H * .87, -1.4), F_(H, -6.4)] if full else [F_(-9, -2.4), F_(-1, .2), F_(H * .5, 2.4), F_(H, 3.0 + hsh(i, s, 3))]
        hz_ = lambda c_: mix(c_, '#86a6d8', .30) if s > 0 else c_; L_ = bow(PT, 2.6); P.add(join(tube(L_, [1.15 - (.62 if full else .30) * j / (len(L_) - 1) for j in range(len(L_))], 5, hz_(WD1 if i % 2 else WD2)).paint(hz_(WD3), lambda c_, nn, n_=n_: nn.x * n_.x + nn.y * n_.y < -.6), chunk((3.6, 3.2, 1.8), 14, i * 2 + (s > 0), RK, (x + n_.x * .4, y + n_.y * .4, .1))))
        if i and abs(y) < 38:
            for j in range(6):                   # what is left of its planks: a wall below, single ones above
                z = 1.0 + 1.75 * j
                if j > 5.4 * hsh(i, s, 5) + .4 and hsh(i, s, j) > .16: continue
                o_ = 1.6 + 1.5 * min(1, z / 7); a_, b_ = V((RB[s][0] + RB[s][2] * o_, RB[s][1] + RB[s][3] * o_ * .6, z)), V((x + n_.x * o_, y + n_.y * o_ * .6, z)); d = b_ - a_; cut = 1.0 if hsh(i, s, j + 1) > .42 else .42 + .4 * hsh(i, s, j + 2); left = hsh(i, s, j + 3) < .5; u_ = (0 if left else 1 - cut, cut if left else 1); m_ = a_ + d * (u_[0] + u_[1]) / 2
                P.add(box((d.length * cut + .5, .30, 1.62), (0, 0, 0), .06, (1, .86), .07, i * 7 + j, col=hz_((WD0, WD1, WD2, BLUE, WD2, WD1)[j])).rot(-9 if s > 0 else 9, (hsh(i, s, j + 4) - .5) * (4 if cut == 1 else 22), 0).rot(0, 0, math.degrees(math.atan2(d.y, d.x))).move(*m_))
        RB[s] = (x, y, n_.x, n_.y)
def far_ship(at, turn, k, hz, kind):
    """what the haze shows of others"""
    m = lambda c: mix(c, FOG, hz)
    if kind == 0: p = [tube(bow([(s * .3, y, -1), (s * w, y, 2.5), (s * w * 1.05, y + .3, 6), (s * w * .62, y + .6, 9.5 + (i % 3))], 2), [.55, .5, .42, .34, .28, .2, .14, .1][:len(bow([(s * .3, y, -1), (s * w, y, 2.5), (s * w * 1.05, y + .3, 6), (s * w * .62, y + .6, 9.5 + (i % 3))], 2))], 4, m(WOOD_D)) for s in (-1, 1) for i, (y, w) in enumerate(((-10, 3.4), (-6.5, 5), (-3, 5.6), (.5, 5.6), (4, 5.2), (7.5, 4)))] + [box((.9, 24, 1.2), (0, -1, -.6), .1, col=m(WOOD))]
    else: p = [plate([(-15, 0), (12, -1), (15, 3), (18.5, 8.6), (11, 7), (3, 6.2), (-7, 7), (-8, 10.5), (-13, 11.5), (-14, 15), (-18, 15.6), (-17, 7)], 8, .5, m(WOOD_D), m(WOOD)), *[loft([R((x, 0, 5), .6), R((x + 1.5, 0, h_), .28)], 5, m(WOOD), flat=True) for x, h_ in ((-6, 25), (4, 30), (11, 20))], *[box((l_, .5, .5), (x, -.6, z), .05, col=m(WOOD_D)).rot(0, a_, 0, about=(x, 0, z)) for x, z, l_, a_ in ((-5, 19, 9, 8), (5, 22, 12, -12), (5.4, 27, 7, -10), (11.6, 16, 7, 16))], plate([(-4, 0), (4, .4), (3, -5), (1, -3.4), (-1.6, -6.4), (-3.4, -4)], .2, .04, m(CLOTH_D)).move(5, -1.0, 21.5)]
    P.add(join(*p).rot(0, 9 * (1 if kind else 0), 0).scale(k).rot(0, 0, turn).move(*at), 'skirt')
for i, (a, d, z, t, k, kind) in enumerate(((-68, 84, -7, 28, 1.25, 1), (48, 92, -8, -62, 1.35, 1), (118, 80, -7, 70, 1.15, 0), (-128, 88, -8, 20, 1.3, 1), (-100, 74, -9, 70, 1.1, 0), (-14, 118, -12, 10, 1.5, 1), (30, 74, -10, 40, 1.1, 0), (178, 92, -10, -14, 1.2, 1), (84, 116, -10, 100, 1.5, 1))): far_ship((*polar(a, d), z), t, k, .16 + .16 * (d > 85), kind)
for i in range(46): a, d = i * 360 / 46 + q.uniform(-3, 3), q.uniform(62, 112); P.free_way(a, 9) and needle(*polar(a, d), q.uniform(3, 6.5), q.uniform(6, 24) * (.6 if -45 < (a + 180) % 360 - 180 < 45 else 1), i + 300, 'skirt', lambda c, h_=.10 + (d - 60) * .006: mix(c, FOG, h_), -36)
AVOID = [l['poly'] for l in T.L[10:]] + [[V((SH(x, y).x, SH(x, y).y)) for x, y in ((-6, -2), (6, -2), (6, 28), (-6, 28))]]
P.scatter(210, lambda x, y, near: near * .8 + max(0, n2(x, y, 9, 13)) * .4, lambda q, x, y, e: q.choices(('grass_x', 'grass_w', 'reef_b', 'soft_star', 'soft_shell', 'soft_fan', 'soft_anem_a'), (36, 14, 18, 6, 8, 8, 8))[0], AVOID)
gx = lambda v: [round(c_, 2) for c_ in (v[0], v[2], -v[1])]
P.data.update(boss=[bx, -by], entry=[17, 34], lamps=[[*gx(l[:3]), l[3], l[4], *l[5:]] for l in LAMPS], eyes=[[*gx(p), round(rad(t), 3), s] for p, t, s in EYES], bubbles=[[*gx(SH(-3.4, 16.5, .8)), 7], [*gx(HV(1.4, 0, 4.6)), 8], [*gx(BO(0, 4, 5)), 9]])
P.add(T.build(), 'ground')
P.build(T, opts={'ground': dict(ao=.60, gain=1), 'skirt': dict(fade=lambda co: (smooth((-4 - co.z) / 28) * .85, (.06, .13, .28)), ao=.45), 'arm': dict(ao=.5)}); P.save('wreck'); export('world_wreck')
