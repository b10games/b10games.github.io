"""Region 2, Lantern Hollow: the floor of an ancient forest; trunks as thick as houses, huts and rope bridges high above, a black pond, a shrine with one giant stone lantern -> assets/world_lantern.glb, js/world/lantern.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_tangle import *
BACK, OUT = 157.5, 28.2; P = Region(52, [(BACK, 0), (OUT, 0)], 46, dents=((95, 18, 2.2), (215, 14, 1.6)), lib=OWN); q = P.q; BOSS = V((2, 4)); bx, by = BOSS; ENTRY, SHR = V((14, -35)), V((-14.5, 33))
G1, G2, G3, G4, SL, SL_L, SL_D, POND = '#28595f', '#38766f', '#1e4550', '#2d6468', '#53617c', '#6b7a94', '#2c3554', '#0e2434'; NIGHT, NMOSS = (DK, DK_L, DK_D), (SH_L, '#58a89a')


def height(x, y):
    h = .8 * n2(x, y, 23, 4) + 1.3 * bump(x, y, 37, -12, 17) + 1.0 * bump(x, y, -10, -37, 14) + .9 * bump(x, y, 33, 24, 14)
    h *= 1 - flat(math.hypot((x + 31) / 13, (y - 1) / 25), 1.0, 1.4); w = flat((V((x, y)) - SHR).length, 6, 12); h = h * (1 - w) + .2 * w
    w = flat(math.hypot(x - bx, y - by), 18, 28); return P.level(x, y, h * (1 - w) + .05 * w)


RIM = open_rim(P, lambda a: P.free_way(a, 9)); T = P.T = Terrain(RIM, height, G1, .12, 4.6, 5)
for pts, c in ((((20, -22), (34, -22), (38, -34), (22, -38)), G3), (((30, 6), (42, 4), (42, 20), (28, 18)), G2), (((-14, -24), (-6, -40), (-22, -38), (-26, -26)), G2), (((-8, 38), (6, 30), (12, 42), (0, 47)), G3), (((-30, 30), (-22, 28), (-24, 40), (-34, 36)), G2), (((-4, -28), (4, -30), (2, -42), (-6, -38)), G3)): T.layer(jag(curve(pts, 2.8, True), .7, int(pts[0][0]) + 60), c, .12)
POOL = T.layer(jag(curve([(-21.5, -12), (-28, -20), (-37, -16.5), (-42, -5), (-41, 9), (-35, 20), (-27, 24), (-21.5, 20), (-21, 12), (-23, 3), (-21, -5)], 2.2, True), .5, 7), POND, -.30, 1.1, '#1c3444')
WAYS = [curve(p, 1.9) for p in ([polar(BACK, 53), (16, -37), (11, -26), (5.5, -15.8)], [(11, 22), (17.5, 32), polar(OUT, 42), polar(OUT, 53)], [(-4.5, 22.6), (-9, 26.5), (-12, 28.5)])]
for l, w, s in zip(WAYS, (4.4, 4.4, 3.6), (3, 5, 9)): T.layer(strip(l, w, .42, s), '#2f4a5a', .04, .22, SL_D)
patches(T, RIM, 44, ((G2, '#478a80'), (G3, '#193b47'), ('#235059', '#2f6a6c')), 5, lambda x, y, r: math.hypot(x - bx, y - by) > 20 + r and not one(inside, POOL, x, y) and one(dist, POOL, x, y) > r + 1.4 and off_ways(WAYS, 2.6)(x, y, r) and (V((x, y)) - SHR).length > 6 + r)
# the floor of the arena: a lamp that shines in eight directions
T.layer(jag(circle(bx, by, 18.9, 44, 0, .2), .5, 3), G3, .12); T.layer(jag(circle(bx, by, 17.7, 44, .5), .45, 5), '#265a62', .12)
for i in range(8):
    a = i * 45 + 10; T.layer([V(polar(a + k, r_, bx, by)) for k, r_ in ((0, 6.0), (-9.5, 12.4), (0, 17.2), (9.5, 12.4))], '#458f86', None); T.layer([V(polar(a + k, r_, bx, by)) for k, r_ in ((0, 7.6), (-4.6, 12.2), (0, 15.4), (4.6, 12.2))], '#6ab8a4', None)
    T.layer([V(polar(a + 22.5 + k, r_, bx, by)) for k, r_ in ((0, 8.6), (-3.2, 13.4), (0, 16.6), (3.2, 13.4))], '#1a404d', None)
T.layer(jag(circle(bx, by, 6.0, 20), .3, 8), SL, .12); T.layer(jag(circle(bx, by, 4.9, 18), .3, 8), '#224f5a', None); T.layer([V(polar(i * 22.5, 4.1 if i % 2 else 1.9, bx, by)) for i in range(16)], '#5ca696', None)
r = random.Random(8)
for l, w in zip(WAYS, (1.1, 1.1, .9)):            # slabs in the way
    for i, p in enumerate(l[1:-1]):
        if not one(inside, RIM, *p): continue
        d = (l[min(len(l) - 1, i + 2)] - l[i]).normalized(); c = p + V((-d.y, d.x)) * w * (1 if i % 2 else -1) * r.uniform(.5, .9); k = r.uniform(.78, 1.1); T.layer([V((c.x + sin(2 * pi * j / 7 + i) * k * r.uniform(.84, 1.12), c.y + cos(2 * pi * j / 7 + i) * k * r.uniform(.78, 1.05))) for j in range(7)], (SL, '#5c6b87', '#4a5873')[i % 3], .14, .12, SL_D)

# ------------------------------------------------------------------ the trees
TRK = []
for a0, a1, n in ((OUT + 13.5, BACK - 13.5, 8), (BACK + 13.5, OUT - 13.5 + 360, 15)):
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n + (q.uniform(-2, 2) if 0 < i < n else 0); r_ = q.uniform(2.3, 3.3); x, y = polar(a, P.edge(a) + 1.3 + r_ * 1.12); TRK.append((a, x, y, r_))
        P.add(trunk(x, y, r_, -2, q.uniform(40, 48), len(TRK) + 11, NIGHT, NMOSS, 10, q.uniform(30, 70), (q.uniform(-2, 2), q.uniform(-2, 2)), 3, 1.05, .74, 4, (a + 118, a - 118, a + 62)))
def tree(a): return min(TRK, key=lambda t: abs((t[0] - a + 180) % 360 - 180))
HAZE = ('#33507a', '#406a90', '#284468')
for i in range(24):
    a = i * 15 + q.uniform(-5, 5); d = q.uniform(64, 90); x, y = polar(a, d); r_ = q.uniform(2.6, 4.4); P.add(trunk(x, y, r_, -34, 46, i + 90, HAZE, None, 8, 40, (q.uniform(-4, 4), q.uniform(-4, 4)), 0, rows=3, taper=.7), 'skirt')
for i in range(17):                 # their crowns, seen from the other regions
    a = i * 21.2 + q.uniform(-6, 6); d = q.uniform(56, 82); P.add(mound(q.uniform(13, 18), q.uniform(9, 13), i + 1200, ('#3a7a80', '#4f9896', '#2c6470'), 9, 1, (*polar(a, d), q.uniform(33, 44)), (q.uniform(-6, 6), q.uniform(-6, 6))), 'skirt')
LV = ('#1f5f62', '#2f7f78', '#154552')
for i, (a, x, y, r_) in enumerate(TRK):           # leaves far above; open to the north-east, where the light comes from
    for k in range(2):
        b, z = a + q.uniform(-8, 8), q.uniform(25, 38); d = q.uniform(36, 50)
        if abs((b - 39 + 180) % 360 - 180) < 26 and k: continue
        P.add(mound(q.uniform(6, 9), q.uniform(4.5, 6.5), i * 7 + k, LV, 9, 1, (*polar(b, d), z - 1), (q.uniform(-8, 8), q.uniform(-8, 8))), 'cliffs'); P.add(root([(x, y, z - 4), (*polar(b, (d + 52) / 2), z - 1), (*polar(b, d), z + .5)], [r_ * .4, r_ * .26, r_ * .12], i + k, NIGHT, None, 5), 'cliffs')
for x, y, r_ in ((33, -13, 2.0), (-15, -35.5, 1.8), (34.5, 21, 1.9)): P.add(trunk(x, y, r_, T.z(x, y) - .3, 44, int(x) + 200, NIGHT, NMOSS, 9, 60, (q.uniform(-3, 3), q.uniform(-3, 3)), 6, .75, .72, 5)); P.circle(x, y, r_ * 1.28); T.around(x, y, r_ * 1.5, 10, 1.2)
P.add(skirt(RIM, T.z, [(-.5, .4, .1, .22, SH_D), (-.6, -.1, .2, .2, DK_D), (-4.2, .3, .7, .3, '#33406a'), (-5, -.2, .7, .2, DK_D), (-12, .5, 1.4, .5, '#2c3c64'), (-22, 1.0, 2.2, .8, '#28486a'), (-40, 2, 4, 1.4, '#28506c')], 6), 'skirt')
for i in range(30): a = q.uniform(0, 360); E = P.edge(a) + 2; l = q.uniform(4, 13); P.add(root([(*polar(a, E), .1), (*polar(a + 1, E + 1.6), -.8), (*polar(a + q.uniform(-2, 3), E + 1.5), -l * .5), (*polar(a + q.uniform(-3, 4), E + 1.1), -l)], [.4, .42, .26, .05], i + 40, NIGHT, NMOSS, 5), 'skirt')

# ------------------------------------------------------------------ huts, bridges and lanterns up there
HUTS = [(t, z) for t, z in ((tree(-6), 11.5), (tree(-52), 9.5), (tree(-84), 13.5), (tree(-118), 9.0), (tree(62), 12.0), (tree(92), 8.8), (tree(196), 11.0))]; C_ = []
for i, ((a, x, y, r_), z) in enumerate(HUTS): u = V((-sin(rad(a)), -cos(rad(a)))); c = V((x, y)) + u * (r_ + 1.5); C_.append(V((c.x, c.y, z))); P.add(hut(i + 3, NIGHT, (('#3f8a86', '#58a89a', SH), ('#c9683f', '#ff9a5a', '#8a4040'), ('#7a5f9c', '#a088c0', '#4f3f74'))[i % 3], face=q.uniform(-25, 25)).rot(0, 0, -a).move(c.x, c.y, z), 'cliffs')
for i, j, s in ((0, 1, 1.6), (1, 2, 1.8), (2, 3, 2.0), (4, 5, 1.7)): d = (C_[j] - C_[i]); d.z = 0; d.normalize(); P.add(span(C_[i] + d * 2.7, C_[j] - d * 2.7, s, 1.2, NIGHT), 'cliffs')
def string(a0, z0, a1, z1, sag, gap=3.3, s=(1.1, 1.8)):
    t0, t1 = tree(a0), tree(a1); A, B = [V((t[1] - sin(rad(t[0])) * t[3], t[2] - cos(rad(t[0])) * t[3], z)) for t, z in ((t0, z0), (t1, z1))]; P.add(rope(A, B, sag, .045, DK_D, 8), 'ropes'); n = max(2, round((B - A).length / gap))
    for k in range(n): t = (k + .5) / n; p = A.lerp(B, t) - V((0, 0, sag * 4 * t * (1 - t))); P.prop('lantern_' + q.choice('aaabbcd'), p.x, p.y, p.z, q.uniform(0, 360), q.uniform(*s), 1, P.model('lantern_a'), 0)
for k in ((-72, 13, -8, 14, 2.6), (44, 13, 110, 12, 2.4), (128, 12, 205, 13, 3.0), (214, 12, 268, 13, 2.6), (-104, 15, -34, 14, 2.6), (58, 17, -62, 17, 3.6, 4.2), (84, 18, 232, 18, 3.8, 4.6), (15, 15, 70, 15, 2.2), (-90, 18, 200, 17, 3.2, 4.4)): string(*k)
for i in range(40):                 # and some on long ropes out of the dark
    a, d = q.uniform(0, 360), q.uniform(25, 45); x, y = polar(a, d); z = q.uniform(6.5, 13); P.add(rope((x, y, z + q.uniform(12, 18)), (x, y, z), 0, .03, DK_D, 1), 'ropes'); P.prop('lantern_' + q.choice('abbcdd'), x, y, z, q.uniform(0, 360), q.uniform(1.0, 2.1), 1, P.model('lantern_b'), 0)

# ------------------------------------------------------------------ the shrine
def shrine():
    c, l, d = '#76839f', '#98a6bd', '#4c5678'; A = [loft([R((0, 0, -.5), 5.3, col=d, shape=[1.03, .97]), R((0, 0, .30), 5.2, shape=[1.03, .97]), R((0, 0, .34), 4.7, col=SL, shape=[1.03, .97]), R((0, 0, .72), 4.5), R((0, 0, .76), 4.0, col=c), R((0, 0, 1.2), 3.8)], 8, l, flat=True)]
    A.append(loft([R((0, 0, 1.0), 2.5, col=d, turn=8), R((0, 0, 1.8), 2.3, col=c, turn=8), R((0, 0, 2.2), 1.35, turn=8), R((.05, 0, 3.6), 1.05, turn=14, col=l), R((0, .05, 5.0), 1.0, turn=20, col=c), R((0, 0, 5.6), 1.9, col=d, turn=20), R((0, 0, 6.2), 2.35, col=l, turn=20), R((0, 0, 6.7), 2.25, col=c, turn=20), R((0, 0, 6.75), 1.5, turn=20)], 6, c, flat=True, jit=.05, seed=3))
    A.append(loft([R((0, 0, 6.7), 1.25, turn=20), R((0, 0, 9.0), 1.35, turn=20)], 6, LAMP3, flat=True))
    for i in range(6): a = rad(20 + i * 60); b = rad(50 + i * 60); A += [box((.42, .42, 2.5), (cos(a) * 1.55, sin(a) * 1.55, 7.85), .08, (.9, .9), .04, i, d).rot(0, 0, 0), loft([R((cos(b) * 1.32, sin(b) * 1.32, 7.85), .5, col=l), R((cos(b) * 1.42, sin(b) * 1.42, 7.85), .42, col=c)], 5, c, side=(0, 0, 1)) if i % 2 else box((.14, .14, 2.3), (cos(b) * 1.38, sin(b) * 1.38, 7.85), .03, col=d)]
    for i, (z, k, h) in enumerate(((8.95, 3.5, 1.55), (10.35, 2.1, 1.3))):
        S = [1.18, .90] * 6; A.append(loft([R((0, 0, z + .18), k * .55, col=d, turn=20), R((0, 0, z), k * .98, shape=S, turn=20, col=d), R((0, 0, z + .28), k * 1.02, shape=S, turn=20, col=c, zig=.10), R((0, 0, z + h * .55), k * .62, turn=20, col=SH_L, shape=[1.06, .96], zig=.10), R((0, 0, z + h), k * .34, turn=20)], 12, c, flat=True))
    A.append(loft([R((0, 0, 11.6), .75, col=l), R((0, 0, 12.0), .95), R((0, 0, 12.4), .60, col=c), R((0, 0, 13.0), .52), R((0, 0, 13.9), 0)], 6, l, flat=True)); A += [vine([(sin(t) * (1.9 + .1 * t), cos(t) * (1.9 + .1 * t), 1.6 + t * 1.15) for t in range(5)], .09, 4, (SH_L, '#58a89a'), 14, .5), vine([(2.9, 1.2, 9.4), (3.2, 1.0, 8.2), (3.0, 1.2, 7.0)], .05, 5, (SH_L, '#58a89a'), 7, .4), vine([(-2.4, -2.4, 9.3), (-2.7, -2.5, 8.4), (-2.5, -2.6, 7.6)], .05, 6, (SH_L, '#58a89a'), 6, .4)]; return join(*A)


a = math.degrees(math.atan2(-(bx - SHR.x), -(by - SHR.y))); P.add(shrine().rot(0, 0, -a).move(SHR.x, SHR.y, T.z(*SHR))); P.circle(SHR.x, SHR.y, 5.0); T.around(SHR.x, SHR.y, 5.2, 14)
def gate(s): return join(root([(-.3, 0, -1.2), (0, 0, .8), (-.5, .1, 3.2), (-.35, 0, 5.4), (.5, 0, 7.2), (2.0, 0, 7.9), (3.1, 0, 7.3)], [1.5, 1.15, .85, .72, .60, .40, .2], 80 + s, NIGHT, NMOSS, 9), *[root([(-.1, 0, .8), (sin(b) * 1.6, cos(b) * 1.6, .3), (sin(b) * 2.4, cos(b) * 2.4, -.5)], [.55, .4, .12], int(b * 7) + 9, NIGHT, NMOSS, 5) for b in (.4, 1.9, 3.3, 4.9)], paper('a' if s > 0 else 'b').scale(1.9).move(2.9, 0, 7.3), fungi('a').scale(1.1).move(.9, -1.1, 0), cap(.8, .5, ('#4f9fd0', BLU, C('#8fe6ff', 'soft'), BLU_L, BLU), 9, 5, FLAT, hole=.4).cut((0, .1, 0), (0, 1, 0), keep='neg').move(-.4, -.75, 3.2), cap(.6, .4, ('#4f9fd0', BLU, C('#8fe6ff', 'soft'), BLU_L, BLU), 8, 6, FLAT, hole=.4).cut((0, .1, 0), (0, 1, 0), keep='neg').move(-.5, -.7, 4.2))
for a in (BACK, OUT): P.gate(a, gate)

# ------------------------------------------------------------------ on the ground
for i in range(34):                 # roots that creep over the floor from the trunks
    a = q.uniform(0, 360); E = P.edge(a); l = q.uniform(4, 8); k = q.uniform(-5, 5)
    if P.free_way(a, 13) and not one(inside, POOL, *polar(a + k, E - l * .7)): r_ = q.uniform(.34, .55); pts = [polar(a, E + 2), polar(a + k * .2, E - l * .3), polar(a + k, E - l * .7), polar(a + k * 2, E - l)]; P.add(root([(x, y, T.z(x, y) + dz) for (x, y), dz in zip(pts, (.5, .02, -.12, -.5))], [r_ * 1.7, r_, r_ * .7, r_ * .3], i + 700, NIGHT, NMOSS, 5), 'low')
def snail():
    """sleeps with its house on its back, and the house is a lantern; it looks to -Y"""
    b, l, d = '#7a78a8', '#a3a0cc', '#55527f'; S_ = [1.0, .94] * 5
    A = [loft([R((0, 2.9, .10), .12, .10, col=d), R((0, 2.0, .26), .55, .30, col=b), R((0, .8, .42), .92, .52), R((0, -.6, .46), .98, .58), R((0, -1.6, .62), .82, .70, col=l), R((0, -2.35, .95), .74, .78), R((0, -2.85, 1.0), .52, .58), R((0, -3.1, .98), .2, .26)], 10, b, side=(1, 0, 0), jit=.02), loft([R((0, 3.0, .02), .2, .05, col=d), R((0, 1.8, .06), 1.15, .10), R((0, -.6, .08), 1.35, .12), R((0, -2.2, .10), .95, .12), R((0, -2.8, .12), .3, .08)], 8, l, side=(1, 0, 0))]
    for s in (-1, 1): A += [tube([(s * .30, -2.45, 1.5), (s * .46, -2.65, 2.15), (s * .62, -2.75, 2.5)], [.13, .10, .09], 5, l), loft([R((s * .64, -2.76, 2.42), .10), R((s * .66, -2.78, 2.56), .21), R((s * .66, -2.78, 2.72), .19, col=b), R((s * .66, -2.78, 2.84), .05)], 7, l, flat=True), box((.30, .05, .05), (s * .66, -2.985, 2.55), .015, col='#2c2850').rot(0, s * 9, 0, (s * .66, -2.9, 2.55)), tube([(s * .18, -2.95, .82), (s * .30, -3.25, .62)], [.07, .03], 4, l)]
    A.append(box((.42, .05, .05), (0, -3.06, .78), .015, col='#2c2850'))
    c = V((0, .55, 1.95)); n = 12                    # the shell: a wheel of paper with ribs, a spiral on each side
    A.append(loft([R(c - V((1.02, 0, 0)), .55, col=LAMP2), R(c - V((.86, 0, 0)), 1.25, col=LAMP), R(c - V((.42, 0, 0)), 1.68, col=LAMP3), R(c + V((.42, 0, 0)), 1.68, col=LAMP), R(c + V((.86, 0, 0)), 1.25, col=LAMP2), R(c + V((1.02, 0, 0)), .55)], n, LAMP, side=(0, 1, 0)))
    for i in range(n): a = rad(i * 30 + 15); u = V((0, cos(a), sin(a))); A.append(tube([c + u * .62 - V((1.06, 0, 0)), c + u * 1.30 - V((.90, 0, 0)), c + u * 1.74 - V((.42, 0, 0)), c + u * 1.74 + V((.42, 0, 0)), c + u * 1.30 + V((.90, 0, 0)), c + u * .62 + V((1.06, 0, 0))], .055, 4, FRAME))
    for s in (-1, 1): A.append(tube([c + V((s * (1.12 - .14 * t / 11), cos(rad(t * 62)) * (.10 + .125 * t), sin(rad(t * 62)) * (.10 + .125 * t))) for t in range(12)], [.10 - .004 * t for t in range(12)], 4, FRAME))
    A += [bunch(((0, 0, .42, .06, .22, .18, 'peach', DOME, .02), (.22, .1, .28, .05, .16, .12, 'coral', DOME, .02))).move(.1, .5, 3.66), cap(.5, .24, ('#4f9fd0', BLU, C('#8fe6ff', 'soft'), BLU_L, BLU), 7, 3, FLAT).move(-.7, 1.6, .9)]; return join(*A)


SN = V((31.5, 2.5)); P.add(snail().scale(1.12).rot(0, 0, -72).move(SN.x, SN.y, T.z(*SN))); P.box(SN.x, SN.y, 1.35, 2.9, -72); T.around(SN.x, SN.y, 2.6, 12)
TORO = []
for n_, x, y, s, r_ in (('toro', -19.8, -16, 1.0, .75), ('toro', 21.8, 21.5, 1.0, .75), ('toro', 7.5, -34, 1.05, .75), ('toro', -27.5, 28.5, .9, .75), ('toro', -6.2, 36.5, .9, .75), ('toro', 25.5, -10.5, 1.0, .75), ('mossy_n', 24.5, -27, 1.15, 1.45), ('mossy_n', 40.5, 9.5, 1.1, 1.45), ('mossy_n', -3.5, -32, 1.0, 1.45), ('mossy_n', 5, 37.5, 1.05, 1.45), ('fungi_a', 28, 12.5, 2.1, .30), ('fungi_a', -26.5, -29, 2.4, .30), ('fungi_a', 36, -24, 2.2, .30)): P.stand(n_, x, y, s=s, solid=r_); n_ == 'toro' and TORO.append((x, y))
for i in range(44):
    a = q.uniform(0, 360); x, y = polar(a, P.edge(a) + q.uniform(-1.2, .8))
    if P.free_way(a, 9): P.stand(('fungi_a', 'soft_fern_n', 'fungi_b', 'soft_broad_n')[i % 4], x, y, s=q.uniform(.9, 1.6))
def pick(q, x, y, e):
    g = q.random(); return 'fungi_b' if g < .10 else 'soft_fern_n' if g < .36 else 'soft_broad_n' if g < .54 else 'mossy_nb' if g < .59 else 'grass_n'


keep = [l['poly'] for l in T.L[1:] if l['col'] in ('#2f4a5a', POND)]
P.scatter(430, lambda x, y, near: 0 if math.hypot(x - bx, y - by) < 21 else near * .66 + max(0, n2(x, y, 9, 13) - .1) * 1.1, pick, keep, .5, 12000); P.scatter(34, lambda x, y, near: max(0, n2(x, y, 7, 31) - .1) * 1.2 * (math.hypot(x - bx, y - by) < 19), lambda q, x, y, e: 'grass_n', (), .4)
LAMPS = [(SHR.x + 2.6, 6.8, -SHR.y + 5.0, 24)] + [(x, z_ + 1.75, -y, 12.5) for x, y, z_ in [(x, y, T.z(x, y)) for x, y in TORO]]          # x, height, z, reach of the lights that reach the ground (game coordinates)
for a in (BACK, OUT):
    d = P.dir[a]; n = V((d.y, -d.x)); LAMPS += [(d.x * 47.2 + n.x * s * 2.9, 5.4, -(d.y * 47.2 + n.y * s * 2.9), 12.5) for s in (-1, 1)]
LAMPS += [(SN.x - 1, 3.4, -SN.y, 14)] + [(c.x, c.z + 1.4, -c.y, 13) for c in C_]
g = T.build(); P.add(split(g, (POND,)), 'floor_ice'); P.add(g, 'ground'); P.data.update(boss=[bx, -by], entry=[ENTRY.x, -ENTRY.y], mirror=-.30, mirrored='^(lantern|toro)', pond=[-31.5, -1.5, 12.5, 24.5], lamps=[[round(v, 1) for v in l] for l in LAMPS])
def mist(co): d = math.hypot(co.x, co.y); return max(smooth((-3 - co.z) / 26) * .9, smooth((d - 56) / 46) * .62), (.075, .22, .33)


P.build(T, ('scenery', 'cliffs', 'low', 'ropes', 'skirt'), reach=8, opts={'ground': dict(ao=.55, gain=.95), 'floor_ice': dict(ao=.3), 'skirt': dict(fade=mist, ao=.5)}); P.save('lantern'); export('world_lantern')
