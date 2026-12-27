"""Region 1, Dawnfield: soft hills of cut turf, a brook, cream cliffs, a sun clock and a windmill -> assets/world_dawn.glb, js/world/dawn.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *
P = Place(); q = random.Random(11)
SOIL, PATH, PATH_D, SLAB, SLAB_D, ROSE, OCHRE, CREAM_L = '#a97c58', '#e2c99d', '#d3b488', '#dccaa9', '#cdb08f', '#dc9279', '#e2b878', '#fbeed5'
GATE, BOSS, ENTRY = V((15.7, 45.4)), V((2, 11)), V((-3, -38)); GDIR = GATE.normalized()

# ------------------------------------------------------------------ the shape of the land
BROOK = curve([(-41, 29), (-33, 21), (-25.5, 11), (-20.5, 0), (-12, -9.5), (-1, -13.5), (12, -14.5), (24, -18), (36, -20.5), (56, -27)], 1.6)
BX, BY = np.array([p.x for p in BROOK]), np.array([p.y for p in BROOK])


def brook(x, y):
    d = np.hypot(BX - x, BY - y); i = int(d.argmin()); return d[i], i / (len(BROOK) - 1)


def height(x, y):
    h = .75 * n2(x, y, 27, 2) + 1.5 * bump(x, y, -37, -8, 24) + 1.3 * bump(x, y, 38, 4, 22) + .7 * bump(x, y, 20, -38, 20) + .4 * bump(x, y, -20, -36, 18)
    d, t = brook(x, y); w = flat(d, 2.5, 13); h = h * (1 - w) + (.55 - 1.0 * t) * w
    w = flat(math.hypot(x - BOSS.x, y - BOSS.y), 17.5, 27); h = h * (1 - w) + .2 * w
    w = flat((V((x, y)) - GATE).length, 5, 17); return h * (1 - w)


def edge_r(a):          # how far one can walk in each direction
    a = (a + 180) % 360 - 180; r = 46 + 2.2 * n2(sin(rad(a)) * 3, cos(rad(a)) * 3, 1, 5) + 1.0 * n2(sin(rad(a)) * 9, cos(rad(a)) * 9, 1, 7)
    r -= 5.5 * math.exp(-((a + 66) / 15) ** 2) + 2.5 * math.exp(-((a - 62) / 20) ** 2); w = math.exp(-((a - 19.1) / 7) ** 2); return r * (1 - w) + 47 * w


GAP = (-40, 4)          # to the north-west the land is open: there sits the King
def cliffy(a): a = (a + 180) % 360 - 180; return -112 < a < GAP[0] or GAP[1] < a < 104


RIM = []
for i in range(132):
    a = i * 360 / 132; d = abs((a - 19.1 + 180) % 360 - 180)
    if d < 5.2: s = math.tan(rad(a - 19.1)) * 48.05; RIM.append(GDIR * 48.05 + V((GDIR.y, -GDIR.x)) * s); continue
    RIM.append(V(polar(a, edge_r(a) + (3.5 if cliffy(a) else 1.5 + .35 * (1 if i % 2 else -1)))))
P.data['edge'] = [round(v, 2) for a in range(0, 360, 4) for v in (lambda p: (p[0], -p[1]))(polar(a, edge_r(a)))]

T = Terrain(RIM, height, TURF, .2, 4.6, 4)
for pts, amp, c in (((( -30, -24), (-14, -27), (-9, -36), (-20, -44), (-36, -36)), .55, 0), (((14, -24), (30, -27), (42, -30), (36, -40), (20, -44), (9, -34)), .55, 0), (((-44, -4), (-32, 4), (-27, -6), (-34, -17), (-45, -14)), .55, 0),
                    (((26, 2), (36, 12), (45, 8), (46, -8), (34, -13), (24, -8)), .55, 0), (((-14, 33), (0, 34), (4, 42), (-8, 46), (-20, 40)), .5, 0), (((27, 34), (36, 30), (34, 40), (26, 43)), .5, 0)):
    T.layer(jag(curve(pts, 2.6, True), amp, int(pts[0][0]) + 99), '#86cb63', .2)
way = [curve(p, 2.2) for p in ([(-5, -52), (-3, -38), (-5.5, -27), (-2, -13), (1, -4)], [(9, 25), (10, 34), (13.6, 41), (17.2, 51)], [(-13, 13), (-25, 11), (-33, 8.5)])]
for l, w, s in zip(way, (4.4, 4.6, 2.8), (3, 5, 9)): T.layer(strip(l, w, .34, s), PATH, .02, .24, SOIL)
T.layer(strip(BROOK, lambda t: 4.6 + .7 * sin(t * 19), .28, 21), '#4fae9f', -.55, .75, PATH_D)
# the sun clock's floor: a ring of slabs, a rosy band, twelve rays
bx, by = BOSS; T.layer(jag(circle(bx, by, 17.4, 44, 0, .15), .30, 3), SLAB_D, .15, .3, SOIL); T.layer(circle(bx, by, 16.2, 26, 0, .12, 2), SLAB, .15); T.layer(circle(bx, by, 11.4, 22, .3, .1, 4), '#d6ad92', .15); T.layer(circle(bx, by, 10.5, 22, .3, .1, 4), SLAB, .15)
for i in range(12):
    a, k = i * 30 + 6, 1 if i % 3 == 0 else .72; T.layer([V(polar(a - 1.5 * k, 3.6, bx, by)), V(polar(a - 5.4 * k, 10 * k ** .3, bx, by)), V(polar(a, 14.6 * k ** .4, bx, by)), V(polar(a + 5.4 * k, 10 * k ** .3, bx, by)), V(polar(a + 1.5 * k, 3.6, bx, by))], '#c9a585' if i % 3 else '#d08f76', .15)
T.layer(jag(circle(bx, by, 3.0, 16), .34, 8), '#e6bd72', .15)


def clear(x, y, r=0): return min(dist(RIM, np.array([x]), np.array([y]))[0], 99) > r


def stand(name, x, y, turn=None, s=1, sy=1, solid=0, sink=0):
    m = MODELS.get(name) or MODELS.setdefault(name, LIB[name]()); P.prop(name, x, y, T.z(x, y) - sink, q.uniform(0, 360) if turn is None else turn, s, sy, m, solid)
    if solid: T.around(x, y, solid * s)


MODELS = {}
# ------------------------------------------------------------------ cliffs
def strata(k):
    A = [(.24, 0, CREAM), (.09, .22, ROSE, .10), (.20, -.10, CREAM), (.07, .16, OCHRE, .08), (.26, -.02, CREAM_L), (.14, .18, CREAM)]
    B = [(.16, .0, CREAM_L), (.10, .20, OCHRE, .10), (.30, -.08, CREAM), (.12, .24, ROSE, .12), (.32, .02, CREAM_L)]
    return A if k % 2 else B


CAP = dict(col='#86cb63', side='#58a95a', h=.75, out=.35, teeth=.34, dome=.25); tops = []
a = -110
while a < 102:
    if GAP[0] - 3 < a < GAP[1] + 5: a = GAP[1] + 5
    g = abs(a - 19.1); hi = 6.5 + 4.2 * q.random() + 3.5 * math.exp(-((a - 19) / 16) ** 2) + 3 * math.exp(-((a + 72) / 14) ** 2) - 3.0 * math.exp(-((a - 95) / 22) ** 2) - 2.5 * math.exp(-((a + 105) / 14) ** 2) - 2 * math.exp(-((a + 43) / 8) ** 2); r = q.uniform(4.6, 7.0)
    if g < 9.5: a = 28.8; continue
    x, y = polar(a, edge_r(a) + r * .86 + .3); z = height(*polar(a, edge_r(a))); m = mesa(x, y, r, z - 1.2, z + hi, strata(int(a * 7)), CAP, 10, int(a * 13) + 900, ry=r * q.uniform(.8, 1.15)); P.add(m); tops.append((x, y, z + hi + .55, r))
    if q.random() < .7:     # a lower block in front of it or a higher one behind
        b = a + q.uniform(-3, 3); rr = r * q.uniform(.45, .62); d = edge_r(b) + rr * .8 + .2; x, y = polar(b, d); h2 = hi * q.uniform(.28, .5); P.add(mesa(x, y, rr, z - 1, z + h2, strata(int(a * 3)), CAP, 8, int(a * 5) + 77)); tops.append((x, y, z + h2 + .5, rr * .6))
    a += (r * 1.52) / 47 * 57.3
# the outside of the plateau, down into the mist
def skirt(rim, f, rows, seed=1):
    r = random.Random(seed); n = len(rim); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); prev = [bm.verts.new((p.x, p.y, f(p.x, p.y))) for p in rim]; w = [r.uniform(-1, 1) for _ in rim]; w = [(w[i - 1] + w[i] * 2 + w[(i + 1) % n]) / 4 for i in range(n)]
    for dz, out, amp, zig, col in rows:
        row = []
        for i, p in enumerate(rim): d = p.normalized(); s = out + w[i] * amp + r.uniform(-.1, .1) * abs(amp); row.append(bm.verts.new((p.x + d.x * s, p.y + d.y * s, f(p.x, p.y) * (1 if dz > -3 else 0) + dz + (zig if i % 2 else -zig) + r.uniform(-.06, .06) * abs(dz) * .5)))
        for i in range(n): j = (i + 1) % n; x = bm.faces.new((prev[i], prev[j], row[j], row[i])); x[lay] = kb._paint_id(col)
        prev = row
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


top = lambda x, y: T.z(x, y)
P.add(skirt(RIM, top, [(-.45, .35, 0, .3, '#58a95a'), (-.5, -.15, .2, .28, SOIL), (-2.6, .1, .6, .1, CREAM), (-3.2, -.3, .8, .25, ROSE), (-7.5, .3, 1.2, .2, CREAM_L), (-8.6, -.2, 1.4, .3, OCHRE), (-16, .6, 2, .6, CREAM), (-36, 1.5, 4, 1.5, CREAM_D)], 4), 'skirt')

# ------------------------------------------------------------------ the windmill, on its rock
WM = V((-43.5, 9.5)); wz = height(-38, 9) + 3.3; face = math.degrees(math.atan2(WM.y - 6, WM.x + 4)) + 90      # it looks at the middle
P.add(mesa(WM.x, WM.y, 7.4, wz - 5, wz, strata(1), dict(CAP, dome=0, h=.6), 12, 5)); wz += .45; wood, roof = WOOD, '#e2726e'


def windmill():
    A = [loft([R((0, 0, -.2), 2.9, col=CREAM_D), R((0, 0, .55), 2.75, turn=4), R((0, 0, .6), 2.35, col=CREAM, turn=4), R((0, 0, 2.6), 2.02, col=ROSE, turn=8, zig=.12), R((0, 0, 3.3), 1.9, col=CREAM_L, turn=8, zig=.12), R((0, 0, 5.3), 1.62, turn=10), R((0, 0, 6.3), 1.5, col=OCHRE, turn=10), R((0, 0, 6.7), 1.75, col=wood, turn=10), R((0, 0, 6.95), 1.75, turn=10)], 8, CREAM, flat=True, jit=.035, seed=3)]
    A += [loft([R((0, .15, 6.9), 1.95, 2.15, col='#b9505a'), R((0, .12, 7.35), 1.98, 2.2, col=roof, turn=6, zig=.16), R((0, .1, 8.6), 1.25, 1.45, turn=12), R((0, .3, 9.7), .5, .62, turn=18), R((0, .5, 10.3), 0)], 8, roof, flat=True)]
    A += [loft([R((0, .3, 7.95), .42, sq=3), R((0, -1.9, 7.95), .36, sq=3, turn=20), R((0, -2.25, 7.95), .5, col=GOLD_D, sq=3, turn=20), R((0, -2.6, 7.95), .18, turn=20)], 6, WOOD_D)]
    for i in range(8):          # the gallery
        a = i * 45 + 10; x, y = sin(rad(a)), -cos(rad(a)); A += [box((1.62, 1.0, .14), (0, 0, 0), .04, jit=.03, seed=i, col=wood).rot(0, 0, a).move(x * 2.35, y * 2.35, 3.95), box((.12, .12, .8), (0, 0, 0), .03, col=WOOD_D).rot(0, 0, a).move(x * 2.75 + y * .7, y * 2.75 - x * .7, 4.35), box((1.75, .1, .12), (0, 0, 0), .03, jit=.02, seed=i, col=wood).rot(0, 0, a).move(x * 2.78, y * 2.78, 4.72), spike((x * 1.8, y * 1.8, 3.0), (x * 2.6, y * 2.6, 3.95), .16, 4, col=WOOD_D, segs=1)]
    A += [plate([(-.62, 0), (.62, 0), (.66, 1.5), (.3, 2.05), (-.3, 2.05), (-.66, 1.5)], .3, .1, WOOD_D, CREAM_D).rot(-6).move(0, -2.33, .55), plate([(-.4, 0), (.4, 0), (.42, 1.3), (0, 1.7), (-.42, 1.3)], .34, .06, '#3fa583').rot(-6).move(0, -2.36, .6)]
    for x, z in ((-.75, 4.9), (.55, 5.6)): A += [plate([(-.3, -.4), (.3, -.4), (.34, .25), (0, .6), (-.34, .25)], .2, .07, INK, wood).rot(-5).move(x, -1.72 + abs(x) * .14, z)]
    return join(*A)


P.add(windmill().rot(0, 0, face).move(WM.x, WM.y, wz)); hub = V((0, -2.45, 7.95)); f = Matrix.Rotation(rad(face), 4, 'Z') @ hub; P.data['sails'] = [round(WM.x + f.x, 2), round(wz + hub.z, 2), round(-(WM.y + f.y), 2), round(rad(face), 3)]
S = Place()
for i in range(4):
    A = [loft([R((0, 0, .1), .17, sq=4), R((.02, 0, 5.4), .09, sq=4)], 4, WOOD_D)]; A += [box((1.35 - .1 * k, .08, .1), (.62 - .05 * k, 0, 1.2 + k * 1.05), .02, jit=.02, seed=k, col=wood) for k in range(5)]
    A += [plate([(.12, 1.0), (1.35, 1.1), (1.05, 1.8), (1.36, 2.35), (1.02, 3.0), (1.26, 3.6), (.95, 4.2), (1.1, 5.0), (.12, 5.25)], .05, .02, CREAM_L if i % 2 else '#f58f85').move(0, .06, 0), box((.1, .1, 4.1), (1.2, 0, 3.05), .03, col=wood).rot(0, -1.5, 0, about=(1.2, 0, 1))]
    S.add(join(*A).rot(0, 12, 0).rot(0, i * 90, 0), 'sails')
S.add(loft([R((0, .25, 0), .34), R((0, -.12, 0), .42), R((0, -.45, 0), .12)], 8, C(GOLD, 'gold')), 'sails')

# ------------------------------------------------------------------ the sun clock: a stone fin inside of broken rings
def clock():
    gold, st = C(GOLD, 'gold'), CREAM; A = [mesa(0, 0, 4.3, -.5, .55, [(1, 0, CREAM_D)], None, 12, 8, slope=.05), mesa(0, 0, 3.4, .5, 1.15, [(1, 0, CREAM)], None, 11, 9, slope=.05)]
    fin = [(-2.7, 1.0), (2.3, 1.0), (2.5, 2.0), (1.95, 2.3), (1.7, 4.6), (1.05, 5.0), (.85, 7.6), (.2, 8.0), (.0, 10.3), (-.45, 11.6), (-.9, 9.4), (-1.6, 5.8), (-2.3, 2.6)]
    A += [plate(fin, 1.15, .22, st, CREAM_L).cut((0, 0, 3.1), (.15, 0, 1), ROSE).cut((0, 0, 3.75), (.15, 0, 1), st).cut((0, 0, 6.6), (.12, 0, 1), OCHRE).cut((0, 0, 7.05), (.12, 0, 1), CREAM_L)]
    A += [blade([(-3.0, .9), (-2.62, 2.6), (-1.9, 5.8), (-1.2, 9.4), (-.55, 12.3), (-.3, 11.7), (-.75, 9.3), (-1.45, 5.7), (-2.15, 2.5), (-2.45, .9)], None, .7, gold, gold, .14)]
    for s in (-1, 1):       # a sun on each side
        k = 12; A += [plate([(cos(2 * pi * i / k / 2) * (1.15 if i % 2 else .66), sin(2 * pi * i / k / 2) * (1.15 if i % 2 else .66)) for i in range(k * 2)], .16, .05, gold).move(-.35, s * .62, 5.2) if False else plate([(cos(pi * i / 10) * (1.2 if i % 2 else .68), sin(pi * i / 10) * (1.2 if i % 2 else .68)) for i in range(20)], .16, .04, gold).move(-.35, s * .62, 5.15), gem(.42, .3, 7, (0, 0, 0), C('#ffe76a', 'soft')).rot(90 * s, 0, 0).move(-.35, s * .72, 5.15)]
    A += [ring(4.7, .24, 22, 4, gold, .5, 20, 318, .03).rot(58, 0, 24).move(0, 0, 5.3), ring(5.5, .3, 20, 4, st, .55, -62, 196, .05).rot(24, 0, 0).rot(0, 0, 70).move(0, 0, 4.9)]
    r = random.Random(5)
    for i in range(6): a = 205 + i * 21; A += [box((.9, .6, .55), (0, 0, 0), .1, jit=.06, seed=i, col=st if i % 2 else CREAM_D).rot(r.uniform(-30, 30), r.uniform(-30, 30), a).move(cos(rad(a)) * (5.6 + r.uniform(-.5, .9)), sin(rad(a)) * (5.6 + r.uniform(-.5, .9)), r.uniform(-.05, .25))]
    return join(*A)


CL = V((25.5, 24)); cz = T.z(CL.x, CL.y); P.add(clock().scale(1.12).rot(0, 0, 200).move(CL.x, CL.y, cz)); P.circle(CL.x, CL.y, 4.9); T.around(CL.x, CL.y, 4.9, 16, 1.4)
for i in range(12):         # the hours
    a = i * 30 + 6; x, y = polar(a, 18.9, bx, by)
    if (V((x, y)) - CL).length < 7.5 or i in (0, 6) or brook(x, y)[0] < 3.4: continue
    h = q.uniform(.75, 1.05) if i % 3 else 1.35; z = T.z(x, y); b = box((1.15, .7, h + .4), (0, 0, h / 2 - .2), .14, (.82, .8), .05, i, CREAM if i % 2 else CREAM_L).rot(q.uniform(-6, 6), q.uniform(-6, 6), 0); b.cut((0, 0, h * .62), (.1, 0, 1), ROSE).cut((0, 0, h * .80), (.1, 0, 1), CREAM_L)
    b + box((.24, .12, h * .34), (0, -.36, h * .3), .03, col=C(GOLD, 'gold')); P.add(b.rot(0, 0, -a).move(x, y, z)); P.circle(x, y, .72); T.around(x, y, .7, 6, .7)

# ------------------------------------------------------------------ half carved animals
def strokes(n, w, h, at, turn, col, seed=1):
    """marks of a chisel on a rough face that looks to -Y"""
    r = random.Random(seed); return join(*[box((.07, .10, r.uniform(.35, .7) * h), (0, 0, 0), .02, col=col).rot(0, r.uniform(18, 34), 0).move((i / (n - 1) - .5) * w + r.uniform(-.05, .05), 0, r.uniform(-.15, .15) * h) for i in range(n)]).rot(0, 0, turn).move(at)


def chisel(l=1.9):
    return join(loft([R((0, 0, -l * .5), .0), R((0, 0, -l * .28), .15, .05, sq=4), R((0, 0, l * .06), .11, .10, sq=3), R((0, 0, l * .1), .16, col=C(GOLD, 'gold')), R((0, 0, l * .16), .16, col=WOOD), R((0, 0, l * .44), .19, col=WOOD_D), R((0, 0, l * .5), .15)], 6, C(STEEL, 'metal'), flat=True))


def tortoise():
    k = CREAM; A = [box((3.9, 3.0, 2.7), (0, 1.9, 1.05), .22, (.88, .9), .14, 5, CREAM_D), box((2.6, 1.2, .8), (.3, 3.5, .2), .15, (.8, .8), .1, 2, BAND)]
    sh = loft([R((0, .2, .75), 1.95, 2.15, col=BAND), R((0, .2, 1.05), 2.28, 2.5, col=ROSE, zig=.10), R((0, .2, 1.45), 2.12, 2.32, col=TEAL), R((0, .3, 2.2), 1.62, 1.8), R((0, .4, 2.85), .85, .95, turn=12), R((0, .4, 3.05), .3, .34, turn=12)], 10, TEAL, flat=True, jit=.04, seed=4)
    sh.inset(lambda c, n: 1.5 < c.z < 2.9 and c.y < 1.15, .13, .10, '#63c08c'); sh.cut((0, 1.15, 0), (0, 1, -.15), keep='neg'); A += [sh]
    A += [loft([R((0, -1.6, 1.0), .72, .62), R((.05, -2.35, 1.35), .56, .55, turn=10), R((.05, -2.85, 1.75), .74, .66, turn=20), R((.05, -3.45, 1.72), .62, .52, turn=20), R((.05, -3.85, 1.55), .22, .2, turn=20)], 7, k, seed=2, jit=.03)]
    for s in (-1, 1): A += [loft([R((s * 1.35, -1.2, 1.05), .55), R((s * 1.85, -1.75, .7), .52, turn=15), R((s * 2.05, -2.1, .28), .56, turn=25), R((s * 2.1, -2.25, -.15), .66, turn=25)], 6, k), box((.34, .12, .20), (.05 + s * .42, -3.36, 1.98), .04, col=INK).rot(0, s * 12, s * 38), box((.44, .2, .10), (.05 + s * .43, -3.34, 2.10), .03, col=CREAM_L).rot(0, s * 16, s * 38)] + [spike((s * 2.1 + d, -2.55, .06), (s * 2.1 + d * 1.5, -3.0, -.08), .13, 4, col=CREAM_L, segs=1) for d in (-.34, 0, .34)]
    A += [strokes(6, 2.6, 1.6, (1.95, 1.9, 1.3), 90, BAND, 4), strokes(6, 2.6, 1.6, (-1.95, 1.9, 1.3), -90, BAND, 5), strokes(5, 2.4, 1.3, (0, 3.36, 1.55), 180, BAND, 6)]
    A += [mesa(0, 2.2, 1.7, 2.1, 2.5, [(1, 0, SOIL)], dict(CAP, h=.4, teeth=.2, out=.2, dome=.1), 10, 3, ry=1.25)]; return join(*A, chisel(2.3).rot(24, 18, 0).move(1.0, 2.7, 3.3))


def owl():
    A = [box((3.0, 2.7, 2.1), (0, .1, .75), .2, (.92, .9), .12, 7, CREAM_D), box((1.4, 1.2, .9), (1.6, -.9, .2), .14, (.8, .8), .1, 8, BAND)]
    b = loft([R((0, .05, 1.6), 1.2, 1.05, col=CREAM), R((0, 0, 2.5), 1.42, 1.22, turn=5), R((0, -.05, 3.35), 1.22, 1.08, turn=8), R((0, -.12, 3.8), 1.30, 1.12, turn=10), R((0, -.12, 4.5), 1.18, 1.0, turn=14), R((0, -.05, 5.05), .6, .5, turn=14)], 8, CREAM, flat=True, jit=.03, seed=3); A += [b]
    A += [plate([(0, -.72), (.62, -.30), (1.0, .30), (.86, .78), (.42, .82), (0, .46), (-.42, .82), (-.86, .78), (-1.0, .30), (-.62, -.30)], .3, .1, CREAM_L, ROSE).rot(6).move(0, -1.16, 4.12), spike((0, -1.3, 4.18), (0, -1.55, 3.62), .17, 4, col=OCHRE, segs=2)]
    for s in (-1, 1):
        A += [loft([R((s * .44, -1.28, 4.35), .34), R((s * .44, -1.38, 4.35), .34, col=OCHRE), R((s * .44, -1.40, 4.35), .24, col=INK), R((s * .44, -1.44, 4.35), .2)], 8, CREAM_L)]
        for j, (z, w, l) in enumerate(((3.3, .52, 1.15), (2.8, .50, 1.05), (2.3, .46, .9))):
            for i in range(3): a = s * (52 + i * 34); A += [plate([(-w * .5, 0), (w * .5, 0), (w * .5, -l * .62), (0, -l), (-w * .5, -l * .62)], .13, .04, ROSE if (i + j) % 2 else CREAM_L, CREAM).rot(-10, 0, a).move(sin(rad(a)) * (1.42 - j * .03), -cos(rad(a)) * (1.24 - j * .03), z)]
    A += [plate([(-.3, 0), (.3, 0), (.32, -.5), (0, -.8), (-.32, -.5)], .12, .04, c_, CREAM).rot(-4).move(x, -1.22, z) for x, z, c_ in ((-.36, 3.2, OCHRE), (.36, 3.2, OCHRE), (0, 2.75, ROSE))]
    A += [strokes(6, 2.2, 1.2, (0, -1.27, .95), 0, BAND, 3), strokes(5, 2.0, 1.2, (1.45, .2, 1.0), 90, BAND, 4), strokes(5, 2.0, 1.2, (-1.45, .2, 1.0), -90, BAND, 9)]; return join(*A)


def snail():
    A = [loft([R((0, 1.35, .0), .12, .08), R((0, .9, .12), .46, .2), R((0, .1, .2), .56, .3), R((0, -.75, .28), .46, .34), R((0, -1.15, .62), .34, .3), R((0, -1.25, 1.05), .36, .32), R((0, -1.3, 1.35), .2, .18)], 7, CREAM, side=(1, 0, 0), jit=.02)]
    for r, x, w, c_, z in ((.92, 0, .42, ROSE, 1.05), (.68, .0, .58, CREAM_L, 1.1), (.44, 0, .72, OCHRE, 1.14), (.2, 0, .84, CREAM_L, 1.16)): A += [loft([R((-w, .25, z), r * .82), R((-w * .6, .25, z), r, turn=14), R((w * .6, .25, z), r, turn=14), R((w, .25, z), r * .82)], 9, c_, side=(0, 1, 0))]
    for s in (-1, 1): A += [tube([(s * .14, -1.3, 1.3), (s * .26, -1.5, 1.72)], [.07, .05], 4, CREAM), gem(.12, .2, 6, (s * .27, -1.52, 1.8), INK)]
    return join(*A, box((1.5, 1.0, .5), (.1, 1.15, .02), .12, (.8, .8), .06, 3, CREAM_D))


for fn, x, y, turn, s, solids in ((tortoise, 34, -3, -96, 1.0, ((0, 1.6, 2.3), (0, -.9, 2.1), (0, -2.9, .9))), (owl, -30.5, -22, 128, .95, ((0, 0, 1.8),)), (snail, 7.5, -33.5, -62, 1, ((0, .2, .95), (0, -.9, .6)))):
    z = min(T.z(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)); P.add(fn().scale(s).rot(0, 0, turn).move(x, y, z - .02)); m = Matrix.Rotation(rad(turn), 3, 'Z')
    for a, b, r in solids: p = m @ V((a * s, b * s, 0)); P.circle(x + p.x, y + p.y, r * s); T.around(x + p.x, y + p.y, r * s, 9)

# ------------------------------------------------------------------ the carved bridge over the brook, stepping stones, the gate
def crossing():
    A, F = [], []; n = 9
    for i in range(n):
        u = (i + .5) / n * 2 - 1; z = .62 * (1 - u * u) + .02; sl = -math.degrees(math.atan(.62 * 2 * u / 4.6)); F += [box((3.9 + .25 * (i % 2), 1.06, .34), (0, 0, 0), .07, jit=.02, seed=i, col=(CREAM_L, CREAM, SLAB)[i % 3]).rot(sl, 0, 0).move(.04 * (i % 2), u * 4.6, z)]
    for s in (-1, 1):
        for i in range(5):
            u = (i / 4) * 2 - 1; z = .62 * (1 - u * u); big = i in (0, 4); h = 1.15 if big else .72; A += [box((.46 if big else .34, .46 if big else .34, h + .5), (s * 1.95, u * 4.5, z + h / 2 - .1), .08, (.8, .8), .02, i + 3, CREAM)]
            if big: A += [gem(.26, .5, 6, (s * 1.95, u * 4.5, z + h + .32), CORAL)]
        for i in range(4):
            a, b = (i / 4) * 2 - 1, ((i + 1) / 4) * 2 - 1; za, zb = .62 * (1 - a * a), .62 * (1 - b * b); l = 2.25; A += [box((.24, l * .98, .2), (0, 0, 0), .05, jit=.015, seed=i, col=ROSE).rot(math.degrees(math.atan2(zb - za, l)), 0, 0).move(s * 1.95, (a + b) / 2 * 4.5, (za + zb) / 2 + .66)]
    A += [loft([R((0, u * 4.4, -.85), .0) if False else R((x, u * 1.9, -1.1), .5, .7, sq=4), R((x, u * 1.7, .35), .42, .55, sq=4)], 6, CREAM_D) for x in (-1.1, 1.1) for u in (-1, 1)]
    return join(*A), join(*F)


cx, cy, ct = -2.4, -13.6, 4; A, F = crossing(); z = .12
for part, ob in ((A, 'scenery'), (F, 'floor_bridge')): P.add(part.rot(0, 0, ct).move(cx, cy, z), ob)
for s in (-1, 1): p = Matrix.Rotation(rad(ct), 3, 'Z') @ V((s * 2.0, 0, 0)); P.box(cx + p.x, cy + p.y, .26, 4.75, ct)
for i, (x, y) in enumerate(((-27.2, 11.6), (-25.4, 10.6), (-23.8, 11.4), (-22.2, 10.5))): P.add(chunk((1.35, 1.2, .9), 14, i + 5, SLAB, boxy=.6).cut((0, 0, .18), (0, .05, 1), keep='neg').paint_top(CREAM_L, .8).rot(0, 0, i * 70).move(x, y, .02), 'floor_bridge')


def pillar(seed, s=1):
    """one side of the gate: a crooked monolith with a glowing stone on top"""
    m = loft([R((0, 0, -1), 1.75, 1.55, col=CREAM_D), R((0, 0, .9), 1.6, 1.42, turn=3), R((0, 0, 1.0), 1.28, 1.12, col=CREAM, turn=3), R((.05, 0, 3.6), 1.12, 1.0, col=ROSE, turn=7, zig=.14), R((.06, 0, 4.3), 1.08, .96, col=CREAM_L, turn=7, zig=.14), R((.16, 0, 6.6), .92, .82, turn=10), R((.18, 0, 6.7), 1.22, 1.08, col=OCHRE, turn=10), R((.2, 0, 7.3), 1.12, 1.0, col=CREAM, turn=10), R((.24, 0, 7.9), .6, .54, turn=14)], 6, CREAM, flat=True, jit=.05, seed=seed)
    A = [m, crystal((.26, 0, 8.1), (.3, 0, 10.3), .52, 6, .45, .25, C('#ffe76a', 'soft'))]
    for i in range(3): A += [plate([(-.12, 0), (.12, .1), (.16, .9), (0, 1.15), (-.16, .8)], .1, .03, C('#ffe76a', 'soft')).rot(-3).move(-.1 + .1 * i, -1.13 + .07 * i, 1.5 + i * 1.9 if i < 2 else 5.0)]
    return join(*A)


side = V((GDIR.y, -GDIR.x))
for s in (-1, 1): p = GDIR * 47.2 + side * s * 5.6; P.add(pillar(3 + s).scale(s * -1, 1, 1).rot(0, 0, -19.1 + s * 14).move(p.x, p.y, 0)); P.circle(p.x, p.y, 1.75)

# ------------------------------------------------------------------ water
def water(line, w, lift, name, drop=None):
    """a ribbon of facets; uv: metres along it, -1..1 across"""
    n = len(line); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); rows = []; r = random.Random(4); cs = [kb._paint_id(C(c, 'satin')) for c in ('#35bdb9', '#45cbc3', '#2fb0b4')]
    for i, p in enumerate(line):
        d = (line[min(n - 1, i + 1)] - line[max(0, i - 1)]).normalized(); s = V((-d.y, d.x)); z = height(p.x, p.y) + lift; rows.append([bm.verts.new((p.x + s.x * w * k + r.uniform(-.2, .2) * (abs(k) < 1), p.y + s.y * w * k + r.uniform(-.2, .2) * (abs(k) < 1), z)) for k in (-1, -.35, .3, 1)])
    for i in range(n - 1):
        for k in range(3):
            a, b, c, d = rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]
            for t in ((a, c, b), (a, d, c)) if (i + k) % 2 else ((a, d, b), (b, d, c)): f = bm.faces.new(t); f[lay] = cs[r.randrange(3)]
    bm.normal_update(); uv = bm.loops.layers.uv.new('zone'); at = {v: (i * 1.6 / 128, k / 3) for i, row in enumerate(rows) for k, v in enumerate(row)}
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
        for l in f.loops: l[uv].uv = at[l.vert]
    P.add(Part(bm, None), name)


inner = [p for p in BROOK if one(inside, RIM, p.x, p.y)]; water([BROOK[1]] + inner[1:] + [inner[-1] + (inner[-1] - inner[-2]) * .9], 2.75, -.27, 'water')
def fall(x, y, z0, z1, w, turn, out=.8):
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); r = random.Random(8); rows = []; cs = [kb._paint_id(C(c, 'satin')) for c in ('#45cbc3', '#7fe3d6', '#35bdb9')]; m = 7
    for i in range(m + 1):
        t = i / m; z = z0 + (z1 - z0) * t; rows.append([bm.verts.new(((k / 3 - .5) * w * (1 + .18 * t) + r.uniform(-.12, .12), -out * smooth(t * 3) - r.uniform(0, .35) * (k in (1, 2)) - t * .5, z)) for k in range(4)])
    for i in range(m):
        for k in range(3):
            a, b, c, d = rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]
            for t in ((a, c, b), (a, d, c)) if (i + k) % 2 else ((a, d, b), (b, d, c)): f = bm.faces.new(t); f[lay] = cs[r.randrange(3)]
    bm.normal_update()
    if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    uv = bm.loops.layers.uv.new('zone'); at = {v: (.5 + i * abs(z1 - z0) / m / 200, k / 3) for i, row in enumerate(rows) for k, v in enumerate(row)}
    for f in bm.faces:
        for l in f.loops: l[uv].uv = at[l.vert]
    return Part(bm, None).rot(0, 0, turn).move(x, y, 0)


bz = height(BROOK[1].x, BROOK[1].y) - .3; fx, fy = BROOK[0]; ft = math.degrees(math.atan2(BROOK[3].y - fy, BROOK[3].x - fx)) + 90
P.add(fall(fx - .6, fy + .5, bz + 8.6, bz, 3.4, ft), 'water'); P.add(mesa(fx - 4.2, fy + 3.6, 4.6, bz - 2, bz + 8.4, strata(3), CAP, 10, 41)); tops.append((fx - 5.6, fy + 5, bz + 9, 2.4))
for s in (-1, 1): d = V((sin(rad(ft)), -cos(rad(ft)))); u = V((d.y, -d.x)); p = V((fx, fy)) + u * s * 3.6 - d * .6; P.add(mesa(p.x, p.y, 2.5, bz - 1, bz + (6.6 if s > 0 else 4.6), strata(s + 4), CAP, 9, 50 + s))
for i in range(7): x, y = fx + q.uniform(-2.2, 2.2), fy + q.uniform(-2.6, .4); P.add(boulder((q.uniform(.8, 1.5), q.uniform(.7, 1.2), q.uniform(.6, 1.0)), i + 60, CREAM, CREAM_L, BAND, 14).rot(0, 0, i * 50).move(x + 1.6 * d.x, y + 1.6 * d.y, bz - .2))

# ------------------------------------------------------------------ trees, stones, grass
for name, x, y, s in (('blossom_a', -14, -25, 1), ('blossom_b', 21.5, -8.5, .95), ('blossom_a', 31, -30, 1.05), ('blossom_c', 12, -41, 1.1), ('blossom_a', -39, -17.5, 1.05), ('blossom_b', -21.5, -39, 1.0), ('blossom_c', -17.5, 27.5, 1.05), ('blossom_a', -9, 41.5, .95), ('blossom_b', 40.5, 8, 1.05), ('blossom_c', 41, -24.5, 1), ('blossom_b', 31, 36.5, 1), ('blossom_c', 3.5, 39.5, .95), ('blossom_b', -33.5, -3.5, .9)):
    stand(name, x, y, s=s, sy=q.uniform(.95, 1.1), solid=.5 if name[-1] == 'a' else .36, sink=.05)
for x, y, z, r in tops:
    if r < 2: continue
    for k in range(1 if r < 5 else 2):
        a, d = q.uniform(0, 6.28), q.uniform(.05, .42) * r; name = q.choice(['blossom_a', 'blossom_a', 'blossom_b', 'blossom_c', 'bush_a']); m = MODELS.get(name) or MODELS.setdefault(name, LIB[name]()); P.prop(name, x + cos(a) * d, y + sin(a) * d, z - .1, q.uniform(0, 360), q.uniform(.8, 1.15), q.uniform(.9, 1.15), m)
for name, x, y, s in (('stone_c', -36.5, -29, 1.1), ('stone_a', -8.5, -21, 1), ('stone_c', 26, -39.5, 1), ('stone_a', 43, -14, 1.2), ('stone_c', -24, 34.5, .9), ('stone_a', 17, -21.5, .9), ('stone_a', 34.5, 14, 1.1), ('stone_b', -29.5, 1, 1.4)): stand(name, x, y, s=s, solid={'c': 1.5, 'a': .95, 'b': .5}[name[-1]])


def taken(x, y): return any(math.hypot(x - s[0], -y - s[1]) < (s[2] if len(s) == 3 else max(s[2], s[3])) + .25 for s in P.data['solids'])
paths = [l['poly'] for l in T.L[1:] if l['col'] in (PATH, SLAB_D, '#4fae9f')]
def turfy(x, y, m=.35): X, Y = np.array([x]), np.array([y]); return inside(RIM, X, Y)[0] and dist(RIM, X, Y)[0] > .5 and not any(inside(p, X, Y)[0] or dist(p, X, Y)[0] < m for p in paths) and not taken(x, y)


n = 0
for k in range(6000):       # grass grows at the borders and around things, the middle of the meadows stays calm
    a, d = q.uniform(0, 360), math.sqrt(q.random()) * 52; x, y = polar(a, d); near = max(0, 1 - abs(edge_r(a) - d) / 7, 1 - (brook(x, y)[0] - 2.6) / 2.6, .9 if any(math.hypot(x - s[0], -y - s[1]) < s[2] + 1.6 for s in P.data['solids'] if len(s) == 3) else 0, .5 + n2(x, y, 9, 33) * 2 - .85)
    if q.random() > near * .75 or not turfy(x, y): continue
    g = q.random(); name = 'reed' if brook(x, y)[0] < 3.6 and g < .22 else q.choice(['flower_a', 'flower_b', 'flower_c']) if g < .2 and n2(x, y, 12, 4) > -.05 else 'bush_b' if g > .97 else 'bush_a' if g > .955 and abs(edge_r(a) - d) < 4 else 'grass_a' if g < .7 else 'grass_b'
    P.prop(name, x, y, T.z(x, y), q.uniform(0, 360), q.uniform(.8, 1.35), q.uniform(.85, 1.25)); n += 1
    if n > 560: break

P.add(T.build(), 'ground')
P.data.update(boss=[bx, -by], entry=[ENTRY.x, -ENTRY.y])
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.80, .88, .93))
obs = P.build(reach=7.5, opts={'ground': dict(ao=.62, vary=.022, light=.0), 'water': dict(ao=.25, vary=.05), 'skirt': dict(fade=mist, ao=.5)}) + S.build(reach=2, ao=.4)
P.save('dawn'); export('world_dawn')
