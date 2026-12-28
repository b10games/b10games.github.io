"""SNAPTRIO (MAPS 6): three flower heads on long necks out of one bulb. BITE (magenta trap), SPIT (a daffodil with hay fever), SING (a bell flower, the diva).
All bones stand upright in the rest pose; necks (bi1-6, sp1-6, si1-6) and legs (l1a, l1b ...) hang on the root, and js/game/bosses/snaptrio.js lays them on curves. The clips hold such poses for the viewer."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
import kb

PL0, PL1, PL2, PL3, CREAM, CREAM_D = '#432650', '#6b3a7b', '#9a569f', '#d79fd0', '#f4e7c6', '#d8bd92'
TE0, TE1, TE2, LIME, LIME_L = '#12423f', '#1d655a', '#38966f', '#a6d94c', '#dcf58a'
MA0, MA1, MA2, MA3 = '#7d1a55', '#d92f7c', '#ff5fa8', '#ffb3d6'
YE0, YE1, YE2, YE3 = '#b8741c', '#eeaa2a', '#ffd84a', '#fff3b0'
VI0, VI1, VI2, VI3, SKIN = '#2c2c80', '#5558de', '#8a8aff', '#d9d8ff', '#fbf6ff'
BARK0, BARK1, BARK2, MOUTH = '#3d2a47', '#694c6c', '#96798f', '#45133d'
EYE, SEED, SEED_L = C('#e8ff6a', 'glow'), C('#ffcf3a', 'glow'), C('#fff2a0', 'glow')


def petal(path, w, col, front=(0, 0, 1), back=None, tip=None, at=2, zig=.06, cup=.2, t=.06, n=5, rib=0):
    """a curved petal: its middle line runs along `path`, `w` = its half widths there (0 = a point); `front` = where its inner side looks to, its sides bend that way by cup * width.
    From row `at` on it has the colour `tip`, with a jagged border. col / back: one colour, or a list for stripes"""
    P = [V(p) for p in path]; m = len(P); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); F = V(front); rows = []; end = None
    A, B = [[kb._paint_id(c) for c in (x if isinstance(x, list) else [x])] for x in (col, back or col)]; T1 = kb._paint_id(tip) if tip else None
    for i, p in enumerate(P):
        T = (P[min(m - 1, i + 1)] - P[max(0, i - 1)]).normalized(); N = (F - T * F.dot(T)).normalized(); S = T.cross(N)
        if w[i] < 1e-5: rows.append(None); end = bm.verts.new(p); continue
        a, b = [], []
        for k in range(n):
            u = 2 * k / (n - 1) - 1; q = p + S * (u * w[i]) + N * (cup * w[i] * u * u) + T * (zig * (1 if k % 2 else -1) if tip and i == at else 0)
            v = bm.verts.new(q); a.append(v); b.append(v if k in (0, n - 1) else bm.verts.new(q - N * (t * (1 - abs(u)) ** .5 + (rib if k == n // 2 else 0))))
        rows.append((a, b))
    def face(q, c):
        q = list(dict.fromkeys(q))
        if len(q) > 2: f = bm.faces.new(q); f[lay] = c
    for i in range(m - 1):
        a, b = rows[i]; late = T1 is not None and i >= at
        for k in range(n - 1):
            ca, cb = T1 if late else A[k % len(A)], T1 if late else B[k % len(B)]
            if rows[i + 1] is None: face([a[k], a[k + 1], end], ca); face([b[k + 1], b[k], end], cb)
            else: c, d = rows[i + 1]; face([a[k], a[k + 1], c[k + 1], c[k]], ca); face([b[k + 1], b[k], d[k], d[k + 1]], cb)
    for r in (rows[0], rows[-1]):
        if r: face(r[0] + r[1][-2:0:-1], B[0])
    p = Part(bm, None); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return p


def round_y(rings, n, col, lo=1, hi=1, start=0, **k):
    """a loft that lies along -Y: rings (how far forward, half width, half height, colour); its lower / upper half is pressed together by lo / hi"""
    return loft([R((0, 0, r[0]), r[1], r[2], col=r[3] if len(r) > 3 else None, zig=r[4] if len(r) > 4 else 0) for r in rings], n, col, flat=True, start=start, **k).rot(90, 0, 0).map(lambda p: V((p.x, p.y, p.z * (hi if p.z > 0 else lo))))


# ------------------------------------------------------------------ skeleton
SEG, NECK, THIGH, SHIN = .84, 6, 1.45, 2.45
HOME = dict(bi=V((0, -8, 0)), sp=V((8, 0, 0)), si=V((-8, 0, 0)))          # where the necks stand in the rest pose
FACE = dict(bi=dict(u=(0, .22, .08), j=(0, .22, 0), t=(0, -.1, .04), m=(0, .1, .15), bL=(.5, -.95, .74), bR=(-.5, -.95, .74), e=(0, -1.0, .62)),
            sp=dict(p=(0, .05, 0), t=(0, -.1, 0), c=(0, -.35, -.18), e=(0, -.6, .90), l=(0, -.6, 1.30)),
            si=dict(r=(0, 0, .28), m=(0, -.70, .66), e=(0, -.70, 1.10), l=(0, -.70, 1.17), q=(0, .1, 1.75)))
UP = dict(bi_t='bi_j', bi_bL='bi_u', bi_bR='bi_u', bi_e='bi_u')
SCALE, LEAF = [30, 90, 150, 210, 270, 330], [52, 131, 222, 308]
def ring_at(deg, r, z): return V((sin(rad(deg)) * r, -cos(rad(deg)) * r, z))
def stick(n, up, p, l): return (n, up, V(p), V(p) + V((0, 0, l)))
TOP = {h: o + V((0, 0, SEG * NECK)) for h, o in HOME.items()}
bones = [stick('root', None, (0, 0, 0), .5), stick('bulb', 'root', (0, 0, 0), 1), stick('heart', 'bulb', (0, 0, .7), .8)]
bones += [stick(f'sc{i + 1}', 'bulb', ring_at(w, .8, .12), .8) for i, w in enumerate(SCALE)] + [stick(f'lf{i + 1}', 'bulb', ring_at(w, .3, 2.25), .4) for i, w in enumerate(LEAF)]
for h, o in HOME.items():
    bones += [stick(f'{h}{i + 1}', 'root', o + V((0, 0, SEG * i)), SEG) for i in range(NECK)] + [stick(h + 'h', 'root', TOP[h], .6)]
    bones += [stick(f'{h}_{n}', UP.get(f'{h}_{n}', h + 'h'), TOP[h] + V(p), .3) for n, p in FACE[h].items()]
LEG = [15, 75, 130, 188, 240, 310]
for i, w in enumerate(LEG): bones += [stick(f'l{i + 1}a', 'root', ring_at(w, 3.8, 0), THIGH), stick(f'l{i + 1}b', 'root', ring_at(w, 5.4, 0), SHIN)]
rig = Rig(bones, 'snaptrio_rig')
m = Model('snaptrio')


def on(h):
    """adds parts of a head: written around the end of its neck"""
    def f(p, b, both=False):
        q = p.mirror() if both else None; m.add(p.move(TOP[h]), f'{h}_{b}' if b else h + 'h')
        if q: m.add(q.move(TOP[h]), f'{h}_{b[:-1]}R' if b in ('bL',) else f'{h}_{b}' if b else h + 'h')
    return f


# ------------------------------------------------------------------ BITE: big mouth, small thoughts
def bite():
    put = on('bi')
    up = round_y([(-.5, .34, .32), (-.28, .82, .62), (.22, 1.10, .84), (.85, 1.17, .74), (1.42, 1.02, .52), (1.82, .70, .34), (2.0, .36, .2)], 12, MA1, lo=.12).jitter(.03, 4, lambda c: c.z < .06)
    up.paint_top(MA2, .72).zigzag((0, -.02, 0), (0, 1, 0), 1.0, .13, 7, above=MA0).zigzag((0, -.7, .2), (0, 0, 1), 1.1, .07, 10, below=MA3)
    put(up.paint(MOUTH, lambda c, n: n.z < -.55), 'u')
    low = round_y([(-.36, .42, .3), (0, .88, .5), (.6, 1.12, .66), (1.25, 1.14, .62), (1.78, .92, .47), (2.12, .56, .3), (2.24, .28, .16)], 12, PL1, hi=.1).jitter(.03, 7, lambda c: c.z > -.06)
    low.zigzag((0, -.8, -.2), (0, 0, 1), 1.1, .07, 9, above=MA2); put(low.paint(MOUTH, lambda c, n: n.z > .55), 'j')
    put(loft([R((0, 0, .02), .3, .07), R((0, -.65, .13), .40, .1), R((0, -1.2, .2), .36, .09), R((0, -1.62, .19), .16, .05)], 6, LIME).paint(LIME_L, lambda c, n: n.z > .8 and abs(c.x) < .2), 't')
    def rim(w, a, y0, b, z): return V((a * sin(rad(w)), y0 - b * cos(rad(w)), z))
    for w, l, r in ((-13, .30, .12), (13, .40, .13), (-37, .56, .16), (38, .50, .15), (-61, .36, .13), (60, .40, .13), (-84, .27, .11), (83, .24, .11)):
        a = rim(w, 1.05, -.55, 1.34, .06); put(spike(a, a + V((sin(rad(w)) * .10, -.06, -l)), r, 4, col=BONE, segs=2, full=.25, turn=w), 'u')
    for w, l, r in ((0, .26, .11), (-25, .36, .13), (24, .30, .12), (-49, .72, .19), (50, .62, .18), (-73, .32, .12), (74, .36, .13)):
        a = rim(w, 1.08, -.6, 1.52, -.05); put(spike(a, a + V((sin(rad(w)) * .16, -.05, l)), r, 4, col=BONE, segs=2, full=.25, bend=(sin(rad(w)) * .06, 0, 0), turn=w), 'j')
    # eyes in dark sockets, thorny brows, a few warts of leaf green would be too much: calm cheeks
    slit = [(-.30, -.02), (-.10, .10), (.20, .19), (.33, .10), (.16, -.09), (-.14, -.12)]
    for k, b, t, c in ((1.42, None, .05, MA0), (1, 'e', .10, EYE)):
        p = plate([(x * k, z * k) for x, z in slit], t, .02, c).rot(-46, 0, 0).rot(0, 0, 16).move((.50, -1.05, .635)); put(p, b or 'u', True)
    put(plate([(-.05, -.09), (.06, -.05), (.07, .10), (-.03, .07)], .12, .01, PL0).rot(-46, 0, 0).rot(0, 0, 16).move((.44, -1.075, .65)), 'e', True)
    put(spike((.06, -1.34, .66), (1.42, -.34, 1.30), .23, 5, bend=(.0, -.14, .06), segs=4, col=TE1, tipcol=LIME, at=.6, zig=.05, full=.7, flat=.62), 'bL', True)
    for i, (y, l) in enumerate(((-.62, .42), (-.18, .62), (.22, .7))): put(petal([(0, y, .74), (0, y + .12, .74 + l * .6), (0, y + .5 + l * .3, .74 + l)], [.13, .16, 0], MA2, front=(1, 0, 0), back=MA1, t=.09, n=3), 'u')
    # the mane: hair of petals, blown back
    for i in range(9):
        a = rad(-116 + 29 * i + (3 if i % 2 else -2)); u = V((sin(a), 0, cos(a))); k = 1 if i % 2 == 0 else .8; c = V((0, .05, .12)); y = V((0, 1, 0)); big = i % 2 == 0
        put(petal([c + u * .36, c + u * 1.04 + y * .10, c + u * 1.50 * k + y * .55, c + u * 1.72 * k + y * 1.15, c + u * 1.62 * k + y * 1.75 * k], [.18, .34, .32, .20, 0], MA2 if big else MA1, front=(0, -1, 0), back=MA1 if big else MA0,
                  tip=PL1 if big else MA3, at=3 if big else 2, zig=.09, cup=.22, t=.07, rib=.04), 'm')
    put(petal([(.80, .2, -.02), (1.2, .45, -.25), (1.36, .85, -.55), (1.30, 1.3, -.9)], [.2, .32, .22, 0], TE2, front=(1, -.4, .3), back=TE1, tip=LIME, at=2, zig=.06), None, True)
    put(loft([R((0, .75, -.05), .26), R((0, .42, 0), .40), R((0, .05, .02), .62, .5)], 8, TE1), None)


# ------------------------------------------------------------------ SPIT: a daffodil with hay fever
def spit():
    put = on('sp')
    put(loft([R((0, 1.0, 0), .2), R((0, .62, 0), .3), R((0, .28, 0), .52), R((0, .02, 0), .6)], 8, TE1), None)
    def star(deg, path, w, *a, **k): return petal([(0, y, r) for r, y in path], w, *a, front=(0, -1, 0), **k).rot(0, deg, 0)
    for i in range(5): put(star(i * 72 + 20, [(.36, .28), (.72, .32), (1.05, .62)], [.16, .22, 0], TE2, back=TE1, cup=.1), None)
    for i in range(6): put(star(i * 60 + 30 + (4 if i % 2 else -3), [(.3, .06), (.82, .02), (1.18, .14), (1.40, .36)], [.22, .42, .32, 0], YE1, back=YE0, tip=YE0, at=2, zig=.07, cup=.16), 'p')
    for i in range(6):
        bent = i == 1; path = [(.3, -.04), (.80, -.24), (1.10, -.66), (1.02, -1.12)] if bent else [(.3, -.04), (.82, -.16), (1.24, -.12), (1.56 - .1 * (i % 2), .12)]
        put(star(i * 60 + (6 if i in (2, 5) else -2), path, [.24, .46, .38, 0], YE2, back=YE1, tip=YE3, at=2, zig=.08, cup=.2, rib=.03), 'p')
    # the trumpet: outside, frill, and the dark inside
    t = loft([R((0, 0, z), r, col=c, zig=q, shape=s) for z, r, c, q, s in ((0, .50, YE1, 0, None), (.42, .36, None, 0, None), (.80, .38, None, 0, None), (1.02, .52, YE3, .05, None), (1.24, .82, YE1, 0, [1, .84]), (1.15, .60, YE0, 0, None), (.84, .34, MOUTH, 0, None), (.50, .16, None, 0, None))], 12, YE1, flat=True, start=0)
    put(t.rot(90, 0, 0).jitter(.02, 3).rot(9, 0, 0).move(0, 0, -.12), 't')
    def ball(r, k=1): return round_y([(-.1, r * .8, r * .9), (.16, r, r * 1.14), (.30, r * .62, r * .72)], 8, BONE, start=.5).scale(k)
    for x, z, r, px in ((.40, .96, .42, -.15), (-.42, .84, .31, .12)):
        at = V((x, -.52, z)); put(ball(r).paint(YE0, lambda c, n: n.y > -.1).move(at), 'e'); put(hull([V((px + a * r * .36, y, b * r * .5 - .02)) for a, b in ((-1, 0), (0, -1), (1, 0), (0, 1)) for y in (-.28, -.34)], PL0).move(at), 'e')
        put(ball(r, 1.13).cut((0, 0, r * .10), (.25 if x > 0 else -.3, 0, 1), keep='pos').paint(YE1).paint(YE0, lambda c, n: n.z < -.5).move(at), 'l'); put(ball(r, 1.12).cut((0, 0, -r * .50), (0, 0, 1), keep='neg').paint(PL3).move(at), None)
    put(chunk((.56, .56, .52), 18, 5, YE3, (.60, -.46, -.30), .2).paint(YE2, lambda c, n: n.z < -.2), 'c', True)


# ------------------------------------------------------------------ SING: the diva
def sing():
    put = on('si')
    put(loft([R((0, 0, -.12), .17), R((0, 0, .2), .19), R((0, .0, .5), .16)], 7, TE1), None)
    putf = lambda p, *q: put(p.scale(1.12, 1.12, 1.12, about=(0, 0, .4)).move(0, -.17, .02), *q)
    putf(loft([R((0, .0, .36), .13, .12), R((0, -.02, .5), .32, .30), R((0, -.02, .78), .52, .46), R((0, .02, 1.12), .57, .52), R((0, .06, 1.45), .46, .46), R((0, .1, 1.72), .2, .2)], 10, SKIN, start=0).map(lambda p: V((p.x, max(p.y, -.40 - .10 * (1 - abs(p.x))), p.z))).patch((.33, -.4, .80), (.35, -1, 0), [(-.12, 0), (0, .07), (.13, .02), (.02, -.08)], '#ff9ed6').patch((-.33, -.4, .80), (-.35, -1, 0), [(-.13, .02), (0, .07), (.12, 0), (-.02, -.08)], '#ff9ed6'), None)
    putf(hull([(-.07, -.40, .80), (.07, -.40, .80), (0, -.62, .82), (0, -.44, 1.06), (.05, -.36, .74), (-.05, -.36, .74)], '#e4d6ff'), None)
    dia = lambda a, b, t, c: plate([(-a, 0), (0, -b), (a, 0), (0, b)], t, .015, c)
    putf(dia(.19, .17, .08, C('#8dfff0', 'glow')).rot(0, 0, 12).move((.235, -.47, 1.04)), 'e', True); putf(dia(.07, .11, .13, VI0).rot(0, 0, 12).move((.225, -.475, 1.04)), 'e', True)
    lid = plate([(-.21, .02), (-.12, -.10), (.02, -.14), (.17, -.08), (.23, .04), (.12, .15), (-.10, .16)], .12, .03, VI2).rot(0, 0, 12).move((.235, -.48, 1.05)); putf(lid, 'l', True)
    putf(join(*[spike((x, 0, z), (x2, -.05, z2), .035, 3, col=VI0, segs=2, full=.4) for x, z, x2, z2 in ((-.16, -.07, -.21, -.20), (0, -.13, .0, -.29), (.12, -.10, .20, -.27), (.19, -.03, .38, -.17))], plate([(-.24, -.01), (-.13, -.12), (.02, -.165), (.18, -.10), (.26, .04), (.17, -.03), (.02, -.08), (-.12, -.045)], .15, .01, VI0)).rot(0, 0, 12).move((.235, -.48, 1.05)), 'l', True)
    putf(spike((.10, -.50, 1.24), (.44, -.36, 1.33), .035, 4, bend=(0, -.02, .10), segs=3, col=VI0, full=1.4), None, True)
    lips = ring(.13, .06, 8, 4, '#c23fc6').scale(1, .92, 1).rot(90, 0, 0) + hull([V((cos(rad(i * 45)) * .12, y, sin(rad(i * 45)) * .11)) for i in range(8) for y in (0, .05)], MOUTH); putf(lips.move((0, -.52, .64)), 'm')
    putf(dia(.035, .045, .05, VI0).move((.24, -.45, .58)), None)
    # the bell: her hat and her hair
    def lobe(deg, path, w, at=4, k=1): return petal([(0, -r, z) for r, z in path], w, VI0, front=(0, 1, -.2), back=[VI1, VI2, VI2, VI1], tip=VI3, at=at, zig=.08, cup=.40, t=.07, rib=.03).rot(0, 0, deg)
    for i, w in enumerate((100, -97, 155, -152)): k = 1 + .06 * (i % 2); put(lobe(w, [(.08, 1.84), (.50, 1.76), (.92, 1.42), (1.08, .94), (1.22 * k, .52), (1.68 * k, .30 + .05 * i)], [.10, .40, .62, .62, .44, 0]), None)
    for w, z in ((60, .86), (-62, .98)): put(lobe(w, [(.08, 1.90), (.56, 1.84), (.98, 1.52), (1.14, 1.14), (1.54, z)], [.10, .34, .44, .36, 0], 3), None)
    put(petal([(0, -.05, 1.90), (0, -.46, 1.90), (0, -.82, 1.68), (0, -.84, 1.46)], [.12, .30, .24, 0], VI1, front=(0, 1, 0), back=[VI2, VI1, VI1, VI2], cup=.3), None)
    put(loft([R((0, .02, 1.74), .24), R((0, .06, 1.96), .16), R((.03, .16, 2.18), .08), R((.12, .20, 2.36), .05), R((.26, .14, 2.40), .035), R((.32, .06, 2.30), 0)], 6, TE1), 'q')
    for s, h in ((1, 0), (-1, .14)):
        pts = [(s * .1, .05, 1.86), (s * .34, -.05, 2.22 + h), (s * .72, -.22, 2.34 + h), (s * 1.02, -.36, 2.14 + h)]; put(tube(pts, [.045, .035, .03, .025], 4, VI2), 'q'); put(crystal(V(pts[-1]) + V((0, 0, .06)), V(pts[-1]) + V((s * .05, -.03, -.26)), .10, 5, .6, .3, C('#9ff6ff', 'glow')), 'q')
    for i in range(10):
        k = i % 2; put(petal([(0, -.15, .24), (0, -.58, .36 - .05 * k), (0, -.98 + .1 * k, .27 - .1 * k), (0, -1.24 + .22 * k, .08 - .12 * k)], [.10, .24, .19, 0], VI3 if k else '#f6f4ff', back=VI2, tip=VI1, at=2, zig=.05, cup=-.12, t=.04).rot(0, 0, i * 36 + 9), 'r')


# ------------------------------------------------------------------ necks
def neck(h, radii, col, belly, turn=0):
    """a tube over the six neck bones with a jagged lighter belly"""
    n = len(radii) - 1; o = HOME[h]; L = SEG * NECK; p = loft([R((0, 0, L * i / n), r, turn=turn) for i, r in enumerate(radii)], 7, col, flat=True, start=0).rot(0, 0, 90); p.bm.normal_update()
    p.paint(belly, lambda c, q: q.y < (-.80 if int(c.z / L * n) % 2 else -.35)); m.add(p.move(o), along(rig.seg(*[f'{h}{i + 1}' for i in range(NECK)]), .5)); return o


def necks():
    seg = lambda h, z: f'{h}{min(NECK, int(z / SEG) + 1)}'
    o = neck('bi', [.46, .42, .36, .39, .34, .36, .31, .34, .29, .31, .27, .30, .27], TE1, LIME)
    for i, z in enumerate((.7, 1.5, 2.3, 3.05, 3.75, 4.4)): m.add(spike((0, .22, z), (.04 * (-1) ** i, .86 - .05 * i, z + .34), .15 - .01 * i, 4, col=PL1, tipcol=LIME_L, at=.5, zig=.03, segs=2).move(o), seg('bi', z))
    for z, r in ((1.75, .34), (3.45, .29)):
        for i in range(5): m.add(petal([(0, -r * .8, z - .1), (0, -r - .24, z + .16), (0, -r - .52, z + .1), (0, -r - .70, z - .18)], [.12, .2, .15, 0], TE2, front=(0, 0, 1), back=TE1, tip=LIME, at=2, zig=.04, n=5).rot(0, 0, 72 * i + z * 30).move(o), seg('bi', z))
    o = neck('sp', [.34, .24, .22, .30, .20, .19, .27, .18, .17, .25, .17, .17, .22], TE2, LIME_L, 12)
    for z, w, l in ((1.35, 60, 1.0), (2.9, 215, .85), (4.0, 100, .6)): m.add(petal([(0, -.12, z), (0, -.12 - l * .45, z + l * .34), (0, -.12 - l * .85, z + l * .12), (0, -.1 - l * 1.05, z - l * .4)], [.08, .22 * l, .2 * l, 0], TE2, front=(0, 0, 1), back=TE1, tip=YE2, at=2, zig=.05).rot(0, 0, w).move(o), seg('sp', z))
    o = neck('si', [.32, .28, .25, .23, .22, .21, .20, .19, .18, .18, .17, .17, .17], TE1, '#4bb3a0', 5)
    k = 24; pts = [V((sin(i * .62) * (.36 - .2 * i / k), -cos(i * .62) * (.36 - .2 * i / k), .15 + 4.7 * i / k)) for i in range(k + 1)]
    m.add(loft([R(p, .10 if 0 < i < k else .03, .035) for i, p in enumerate(pts)], 4, VI2).move(o), along(rig.seg(*[f'si{i + 1}' for i in range(NECK)]), .5))
    for z, w, l in ((1.0, 300, 1.0), (2.2, 90, .8), (3.3, 200, .6)): m.add(petal([(0, -.12, z), (0, -.12 - l * .4, z + l * .5), (0, -.12 - l * .8, z + l * .7), (0, -.1 - l * 1.15, z + l * .45)], [.07, .16 * l, .15 * l, 0], TE2, front=(0, 0, 1), back=TE1, tip=VI2, at=2, zig=.05).rot(0, 0, w).move(o), seg('si', z))


# ------------------------------------------------------------------ the bulb, its heart, leaves, legs
def bulb():
    m.add(loft([R((0, 0, -.16), .62), R((0, 0, .06), 1.0), R((0, 0, .30), .92), R((0, 0, .52), .52, col=CREAM_D), R((0, 0, .74), .34)], 9, BARK0, jit=.04, seed=5), 'bulb')
    for w, r in ((60, .13), (180, .15), (300, .13)): m.add(loft([R(ring_at(w, .55, .3), r * 1.3), R(ring_at(w, .86, .95), r), R(ring_at(w, .78, 1.6), r * .9), R(ring_at(w, .3, 2.2), r * 1.2)], 6, CREAM), 'bulb')
    m.add(loft([R((0, 0, 1.98), .30), R((0, 0, 2.2), .56), R((0, 0, 2.44), .50), R((0, 0, 2.56), .2)], 8, TE1, jit=.03), 'bulb')
    # the heart: a seed in the shape of a heart
    half = lambda s: hull([V((s * x, y, z)) for x, z, d in ((-.04, 0, .06), (.30, .34, .16), (.46, .70, .20), (.40, .98, .16), (.22, 1.08, .12), (-.06, .86, .14), (-.06, .4, .2)) for y in (-d, d)] + [V((s * .2, -.32, .66)), V((s * .2, .32, .66))], SEED)
    m.add((half(1) + half(-1)).paint(SEED_L, lambda c, n: n.z > .35).scale(1.3).move((0, 0, .66)), 'heart')
    IN = ([.56, 1.20, 1.50, 1.30, .86, .74, .98], [.05, .32, .92, 1.56, 2.12, 2.56, 2.98], [.36, .74, .94, .76, .46, .26, 0]); OUT = ([.60, 1.42, 1.78, 1.58, 1.34, 1.52], [.0, .26, .84, 1.42, 1.84, 2.22], [.40, .88, 1.08, .82, .42, 0])
    for i, w in enumerate(SCALE):
        r, z, hw = OUT if i % 2 else IN; k = 1 + .05 * math.sin(i * 2.4); torn = i == 5
        p = petal([(0, -a, b * k) for a, b in zip(r, z)], [x * (.9 if torn else 1) for x in hw], CREAM, front=(0, 1, .1), back=[PL1, PL0, PL1, PL1, PL0, PL1] if i % 2 else [PL2, PL1, PL2, PL2, PL1, PL2], tip=(PL2 if i % 2 else PL3), at=3 if i % 2 else 4, zig=.12, cup=.34, t=.12, n=7, rib=.05)
        m.add(p.rot(0, 0, w), f'sc{i + 1}')
    for i, w in enumerate(LEAF):
        l = (1.0, .84, 1.08, .92)[i]; p = petal([(0, -.24, 2.24), (0, -.80 * l, 2.86), (0, -1.55 * l, 2.96), (0, -2.25 * l, 2.42), (0, -2.62 * l, 1.66)], [.14, .40 * l, .50 * l, .36 * l, 0], TE2, front=(0, 0, 1), back=TE0, tip=LIME, at=3, zig=.1, cup=.3, t=.06, rib=.05).paint(TE1, lambda c, n: n.z > .2 and c.x > 0 and c.z > 2.3)
        m.add(p.rot(0, 0, w), f'lf{i + 1}')


def legs():
    r = random.Random(12)
    for i, w in enumerate(LEG):
        a, b = ring_at(w, 3.8, 0), ring_at(w, 5.4, 0); f = r.uniform(.9, 1.12); j = lambda: r.uniform(-.05, .05)
        m.add(loft([R((0, 0, -.12), .28), R((j(), j(), .3), .40 * f), R((j(), j(), .85), .30 * f), R((0, 0, 1.28), .37 * f, col=BARK2, zig=.05), R((0, 0, 1.55), .2)], 6, BARK1, jit=.03, seed=i, flat=True).move(a), f'l{i + 1}a')
        m.add(loft([R((0, 0, -.14), .22, col=BARK2), R((0, 0, .14), .33 * f), R((j(), j(), .6), .24 * f, col=BARK1, zig=.05), R((j(), j(), 1.25), .20 * f), R((0, 0, 1.85), .13, col=BARK0, zig=.04), R((0, 0, 2.5), 0)], 6, BARK1, jit=.02, seed=i + 9, flat=True).move(b), f'l{i + 1}b')
        for k in range(3): q = rad(k * 120 + i * 40 + r.uniform(-20, 20)); z = r.uniform(1.35, 1.75); m.add(spike((0, 0, z), (cos(q) * .46, sin(q) * .46, z + r.uniform(.42, .66)), .09, 4, bend=(cos(q) * .1, sin(q) * .1, -.05), segs=2, col=BARK0).move(b), f'l{i + 1}b')


bite(); spit(); sing(); necks(); bulb(); legs()
rig.bind(m.build(ao=.62, reach=1.6))


# ------------------------------------------------------------------ small things (a thousand times too small, see `prop` in the js file)
def prop(name, *parts):
    q = Model(name); [q.add(p) for p in parts]; o = q.build(ao=.5); o.scale = (.001,) * 3; return o
seed = prop('seed', round_y([(-.36, 0, 0), (-.16, .17, .17), (.10, .22, .22), (.34, .12, .12, PL1), (.52, 0, 0)], 6, YE2).paint(YE3, lambda c, n: n.z > .5 and c.y > -.3))
note = prop('note', plate([(-.24, -.42), (-.04, -.54), (.14, -.42), (.02, -.26), (-.16, -.26)], .12, .03, C(VI2, 'soft')), plate([(.02, -.40), (.12, -.42), (.13, .34), (.34, .20), (.40, -.06), (.48, .22), (.30, .46), (.12, .62), (.03, .60)], .08, .02, C(VI3, 'soft')))
r = random.Random(5); clods = []
for i in range(15):
    w = i * 24 + r.uniform(-6, 6); s = r.uniform(.7, 1.25); tile = i % 3 != 1; at = ring_at(w, r.uniform(1.75, 2.35), .04)
    clods.append((box((.95 * s, .8 * s, .24), (0, 0, 0), .05, col='#d9c79c' if i % 2 else '#c4b184', jit=.06, seed=i).paint('#a08a66', lambda c, n: n.z < .5).rot(-30 - 16 * r.random(), 0, r.uniform(-20, 20)) if tile else chunk((.8 * s, .7 * s, .6 * s), 13, i, '#6b4e44' if i % 2 else '#83624c')).rot(0, 0, w).move(at))
soil = prop('soil', *clods)
def bud(x, z, c0, c1, tilt): return [tube([(0, 0, .28), (x * .45, 0, z * .62), (x, 0, z)], [.05, .04, .03], 5, TE2), loft([R((0, 0, -.06), .05), R((0, 0, .06), .13, col=c0), R((0, 0, .2), .11, col=c1, zig=.02), R((0, 0, .36), 0)], 6, TE1).rot(0, tilt, 0).move((x, 0, z))]
sprout = prop('sprout', loft([R((0, 0, -.1), .1), R((0, 0, .08), .27), R((0, 0, .22), .19, col=PL3, zig=.02), R((0, 0, .36), .06)], 8, PL2), *bud(0, .98, MA1, MA3, 6), *bud(.32, .74, YE1, YE3, 34), *bud(-.30, .82, VI1, VI3, -30),
              *[petal([(0, -.05, .3), (0, -.26, .46), (0, -.52, .36)], [.05, .11, 0], TE2, back=TE1).rot(0, 0, w) for w in (70, 200, 310)])


# ------------------------------------------------------------------ poses: necks and legs on their curves (the same way as in the js file)
def frame(d, side):
    """turns an upright bone so that it looks along d, with its front on the lower side"""
    d = d.normalized(); f = side.cross(d); f.normalize(); x = d.cross(f); return Matrix((x, -f, d)).transposed()


def pose(t, act='idle'):
    out = {}; T = 2 * pi * t / 4.8; w = lambda k, o=0: math.sin(T * k + o)
    out['bulb'] = (Matrix.Rotation(rad(1.5 * w(1)), 3, 'Y'), V((0, 0, 0)), (1 - .012 * w(2), 1 + .02 * w(2), 1 - .012 * w(2)))
    H = dict(bi=(V((.2 + .5 * w(1, 1), -4.0 + .3 * w(2), 3.0 + .25 * w(1, 2))), V((.1 * w(1), -1, -.18 + .06 * w(2))), 6 * w(1)), sp=(V((3.0 + .15 * w(3), -2.0, 4.6 + .2 * w(2, 1))), V((-.25, -1, -.12 + .05 * w(4))), -9 + 4 * w(2)), si=(V((-2.7 + .35 * w(1, 4), -1.0, 5.1 + .22 * w(1, 3))), V((.35, -1, .05)), 8 * w(1, 4)))
    for h, (p, look, roll) in H.items():
        look.normalize(); u = V((0, 0, 1)); u = (u - look * u.dot(look)).normalized(); D = Matrix((u.cross(look), -look, u)).transposed(); D = Matrix.Rotation(rad(roll), 3, -look) @ D
        base = dict(bi=V((0, -.30, 2.3)), sp=V((.3, .1, 2.3)), si=V((-.3, .15, 2.3)))[h]; back = -look if h != 'si' else D @ V((0, 0, -1)); end = p + back * (dict(bi=.7, sp=.95, si=.1)[h])
        o = V((end.x - base.x, end.y - base.y, 0)); o = o.normalized() if o.length > .05 else V((0, -1, 0)); side = V((0, 0, 1)).cross(o); L = (end - base).length
        c = [base, base + (V((0, 0, 1)) * .9 + V((base.x, base.y, 0)) * .5) * L * .5, end + back * L * .42, end]; B = lambda s: c[0] * (1 - s) ** 3 + c[1] * 3 * s * (1 - s) ** 2 + c[2] * 3 * s * s * (1 - s) + c[3] * s ** 3
        q = [B(i / 24) for i in range(25)]; l = [0]; [l.append(l[-1] + (q[i + 1] - q[i]).length) for i in range(24)]
        def at(x):
            i = next(i for i in range(24) if l[i + 1] >= x - 1e-6); return q[i].lerp(q[i + 1], (x - l[i]) / (l[i + 1] - l[i]))
        pts = [at(l[-1] * i / NECK) for i in range(NECK + 1)]; k = l[-1] / NECK / SEG
        for i in range(NECK): out[f'{h}{i + 1}'] = (frame(pts[i + 1] - pts[i], side), pts[i], (1, (pts[i + 1] - pts[i]).length / SEG * 1.02, 1))
        out[h + 'h'] = (D, p, (1, 1, 1))
    for i, a in enumerate(LEG):
        hip, knee, foot = ring_at(a, .72, .24), ring_at(a + 4 * (-1) ** i, 2.1, .26), ring_at(a + 10 * (-1) ** i, 4.3, -.75); side = V((0, 0, 1)).cross(ring_at(a, 1, 0))
        out[f'l{i + 1}a'] = (frame(knee - hip, side), hip, (1, (knee - hip).length / THIGH, 1)); out[f'l{i + 1}b'] = (frame(foot - knee, side), knee, (1, (foot - knee).length / SHIN, 1))
    X = lambda a: Matrix.Rotation(rad(a), 3, 'X'); j = 5 + 5 * w(2, 1); out['bi_u'] = (X(-j), None, (1, 1, 1)); out['bi_j'] = (X(j * 1.4), None, (1, 1, 1)); out['si_m'] = (X(0), None, (.6, .3, 1)); out['si_e'] = (X(0), None, (1, .01, 1))
    for i in range(4): out[f'lf{i + 1}'] = (Matrix.Rotation(rad(4 * w(1, i)), 3, V((cos(rad(LEAF[i])), sin(rad(LEAF[i])), 0))), None, (1, 1, 1))
    if act == 'open':
        for i, a in enumerate(SCALE): out[f'sc{i + 1}'] = (Matrix.Rotation(rad(72 if i % 2 else 60), 3, V((cos(rad(a)), sin(rad(a)), 0))), None, (1, 1, 1))
        out['heart'] = (X(0), None, (1.1 + .1 * w(3),) * 3)
    return out


def clip(name, dur, act):
    memo = {}
    def add(t, b, r, l, s):
        q = memo.get(t) or memo.setdefault(t, pose(t, act))
        if b not in q: return None
        D, p, k = q[b]; return [math.degrees(a) for a in D.to_euler('XYZ')], list(p - rig.head[b]) if p is not None else [0, 0, 0], list(k)
    rig.clip(name, dur, [(0, {}), (dur, {})], loop=True, add=add)
clip('idle', 4.8, 'idle'); clip('stun', 4.8, 'open')
export('b_snaptrio', [rig.obj, m.obj, seed, note, soil, sprout])
