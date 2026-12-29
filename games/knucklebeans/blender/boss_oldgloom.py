"""OLD GLOOM (`oldgloom`, map 3): an anglerfish as long as a bus. Far too many teeth, two tiny sad eyes, and a rod with a lamp that he looks after very well.
-> b_oldgloom.glb (the fish), b_oldgloom_things.glb (jelly: a false lamp, jaw_up / jaw_low: teeth that walk by themselves)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

GREEN, GREEN_D, GREEN_L = '#3d8f74', '#2b6b60', '#68b88c'
VIOLET, VIOLET_D, VIOLET_L = '#75418c', '#4c2a66', '#a466b0'
PALE, PALE_D = '#f0e8b8', '#c9cc94'
MOUTH, MOUTH_D, TONGUE = '#5a1f4a', '#2a0f2c', '#b04a7c'
TOOTH, TOOTH_T, TOOTH_D, GILT = C('#fbf3d8', 'satin'), C('#b9ad86', 'soft'), '#cdbb88', C('#ffc83d', 'gold')
FIN_D, FIN_E = '#5d3080', '#d977a4'
LAMP, LAMP_C, CAP = C('#ffc04a', 'glow'), C('#ffe9a6', 'hot'), '#3a2a5e'
MAST, MAST_D, RAG, RAG_D = '#9a6d4c', '#5f4034', '#efe6cf', '#4fb3a4'


# ------------------------------------------------------------------ shapes
def cage(rows, colour, cap0=False, cap1=False, twist=1):
    """a body from hand-set rings: rows = [(y, [(x, z), ...] from the top round its left side to the bottom)], mirrored; colour(i, k, side of the diagonal) -> colour"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); V_ = []
    for y, half in rows:
        row = [bm.verts.new((x, y + (0 if len(p) < 3 else p[2]), z)) for p in half for x, z in [p[:2]]]
        V_.append((row, [r if half[k][0] < 1e-6 else bm.verts.new((-half[k][0], r.co.y, half[k][1])) for k, r in enumerate(row)]))
    def face(q, c):
        q = [v for i, v in enumerate(q) if v not in q[:i]]
        if len(q) > 2: bm.faces.new(q)[lay] = kb._paint_id(c)
    for i in range(len(rows) - 1):
        for s in (0, 1):
            a, b = V_[i][s], V_[i + 1][s]
            for k in range(len(a) - 1):
                q = [a[k], a[k + 1], b[k + 1], b[k]]
                if s: q = [b[k], b[k + 1], a[k + 1], a[k]]
                c0, c1 = colour(i, k, 0), colour(i, k, 1)
                if (i + k + twist) % 2: A, B = [a[k], a[k + 1], b[k]], [a[k + 1], b[k + 1], b[k]]        # the diagonal changes from field to field: colour borders become jagged
                else: A, B = [a[k], b[k + 1], b[k]], [a[k], a[k + 1], b[k + 1]]
                if s: A.reverse(); B.reverse()
                face(A, c0); face(B, c1)
    for on, i, c in ((cap0, 0, None), (cap1, -1, None)):
        if on: face(V_[i][0] + list(reversed(V_[i][1])), on)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


def web(rays, col, edge, t=.05, notch=.3, bone=None):
    """a torn fin: rays = [[root, middle, tip], ...]; between two rays the skin hangs back by `notch`; two skins with a rim"""
    pts = [[V(p) for p in r] for r in rays]; n = (pts[-1][1] - pts[0][0]).cross(pts[0][-1] - pts[0][0]).normalized() * t; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); c0, c1 = kb._paint_id(col), kb._paint_id(edge)
    def side(o, back):
        g = [[bm.verts.new(p + o * (1 if j == 0 else .6 if j == 1 else .1)) for j, p in enumerate(r)] for r in pts]
        for a, b, ra, rb in zip(g, g[1:], pts, pts[1:]):
            m = (ra[2] + rb[2]) / 2; m = bm.verts.new(m.lerp((ra[1] + rb[1]) / 2, notch * 2) + o * .1)
            for q, c in (([a[0], a[1], b[1], b[0]], c0), ([a[1], m, b[1]], c0), ([a[1], a[2], m], c1), ([m, b[2], b[1]], c1)): bm.faces.new(q if not back else q[::-1])[lay] = c
    side(n, False); side(-n, True); p = Part(bm, None)
    for r in pts: join(p, tube(r, [t * 2.6, t * 2.0, t * .5], 4, edge))
    return p


def tooth(at, d, l, r, col=TOOTH, seed=1, lean=.12):
    q = random.Random(seed); at, d = V(at), V(d).normalized(); b = V((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-.3, .3))) * l * lean
    return loft([R(at - d * .12, r * 1.05, r * .85, turn=q.uniform(0, 90), col=TOOTH_D if col is TOOTH else col), R(at + d * l * .2, r, r * .8, turn=q.uniform(0, 90), col=col), R(at + d * l * .55 + b, r * .6, r * .5, col=TOOTH_T if col is TOOTH else col), R(at + d * l + b * .4, 0)], 4, col)


def on_path(pts, u):
    """a point on a line of points, u = 0..1 by length"""
    pts = [V(p) for p in pts]; L = [(b - a).length for a, b in zip(pts, pts[1:])]; s = u * sum(L)
    for a, b, l in zip(pts, pts[1:], L):
        if s <= l: return a.lerp(b, s / l)
        s -= l
    return pts[-1]


def lamp(k=1):
    """the lamp, its top at the origin: a drop of light in a cap with five points, and two short threads"""
    p = loft([R((0, 0, -.30), .16, col=LAMP), R((0, 0, -.62), .44, turn=20), R((0, 0, -.98), .40, turn=48, col=LAMP_C), R((0, 0, -1.30), .20, turn=20, col=LAMP), R((0, 0, -1.56), 0)], 6, LAMP)
    join(p, loft([R((0, 0, .04), .07), R((0, 0, -.12), .17, col=CAP), R((0, 0, -.32), .34, col=VIOLET_L), R((0, 0, -.40), .36), R((0, 0, -.36), .12)], 5, CAP))
    for i in range(5):
        a = i * 2 * pi / 5 + .3; o = V((cos(a), sin(a), 0)); join(p, spike(o * .30 + V((0, 0, -.32)), o * .56 + V((0, 0, -.80 - .12 * (i % 2))), .13, 4, tuple(o * .10), 2, VIOLET_L if i % 2 else CAP, flat=.5))
    for s in (-1, 1): join(p, tube([(s * .10, 0, -1.36), (s * .20, .05, -1.72), (s * .10, .02, -2.0 - .12 * s)], [.045, .035, .012], 4, C('#ffd98a', 'soft')))
    return p.scale(k)


# ------------------------------------------------------------------ skeleton
ROD = [V(p) for p in ((0, -1.75, 5.35), (0, -2.05, 6.75), (0, -2.85, 7.95), (0, -4.15, 8.5), (0, -5.45, 8.05))]
bones = [('root', None, (0, 0, 0), (0, 0, 1)), ('body', 'root', (0, .8, 3.2), (0, 2.2, 3.2)), ('head', 'body', (0, .1, 3.3), (0, -2.8, 3.9)), ('jaw', 'head', (0, -.35, 2.15), (0, -4.1, 2.1)),
         ('tongue', 'jaw', (0, -1.0, 1.6), (0, -2.9, 1.7)), ('beard', 'jaw', (0, -3.7, 1.5), (0, -3.9, .4)),
         ('rod1', 'head', ROD[0], ROD[1]), ('rod2', 'rod1', ROD[1], ROD[2]), ('rod3', 'rod2', ROD[2], ROD[3]), ('rod4', 'rod3', ROD[3], ROD[4]), ('lure', 'rod4', ROD[4], ROD[4] + V((0, -.05, -1.6))),
         ('dors', 'body', (0, .6, 5.7), (0, 1.3, 7.1)), ('tail1', 'body', (0, 2.6, 3.1), (0, 4.0, 3.05)), ('tail2', 'tail1', (0, 4.0, 3.05), (0, 5.4, 3.0)), ('tail3', 'tail2', (0, 5.4, 3.0), (0, 7.6, 3.2)),
         ('mast', 'body', (.95, 1.5, 4.9), (1.75, 2.6, 7.2)), ('rag', 'mast', (1.62, 2.42, 6.8), (2.3, 3.7, 6.5))]
for s, S in ((1, 'L'), (-1, 'R')):
    bones += [('brow' + S, 'head', (s * 1.0, -2.6, 4.9), (s * 1.7, -2.4, 4.6)), ('eye' + S, 'head', (s * 1.0, -2.56, 4.36), (s * 1.12, -3.0, 4.4)), ('lid' + S, 'head', (s * 1.0, -2.50, 4.36), (s * 1.0, -2.55, 4.85)),
              ('fin' + S + '1', 'body', (s * 2.1, .7, 2.0), (s * 3.3, 1.3, 1.75)), ('fin' + S + '2', 'fin' + S + '1', (s * 3.3, 1.3, 1.75), (s * 4.7, 2.1, 1.45))]
SOFT = dict(rod2=(1.5, .28, 0, 30), rod3=(1.7, .25, 0, 34), rod4=(1.9, .25, 0, 38), lure=(.62, .10, 0, 70), beard=(1.3, .3, 0, 60), rag=(1.4, .25, 0, 50), finL2=(1.6, .4, 0, 30), finR2=(1.7, .4, 0, 30), tail3=(2.2, .4, 0, 30))
rig = Puppet(bones, 'rig', SOFT)

# ------------------------------------------------------------------ the fish
m = Model('oldgloom')
#             top        ridge        flank        side        lip / low    roof / belly   middle
ROWS = [(-3.55, [(0, 3.66), (.40, 3.64), (.80, 3.52), (1.00, 3.34), (.96, 3.10), (.52, 3.06), (0, 3.06)]),
        (-3.05, [(0, 4.18), (.52, 4.16), (1.12, 3.92), (1.56, 3.46), (1.58, 3.00), (.95, 3.10), (0, 3.22)]),
        (-2.35, [(0, 5.02), (.66, 4.96), (1.42, 4.50), (1.98, 3.62), (2.06, 2.84), (1.30, 3.12), (0, 3.36)]),
        (-1.45, [(0, 5.62), (.74, 5.46), (1.66, 4.86), (2.32, 3.72), (2.40, 2.58), (1.60, 3.02), (0, 3.36)]),
        (-.50, [(0, 6.02), (.70, 5.78), (1.76, 5.06), (2.52, 3.80), (2.52, 2.24), (1.60, 2.62), (0, 2.90)]),
        (.30, [(0, 5.96), (.78, 5.80), (1.66, 5.12), (2.46, 3.86), (2.34, 2.20), (1.36, .98), (0, .62)]),
        (1.45, [(0, 5.78), (.62, 5.50), (1.52, 4.78), (2.10, 3.52), (1.96, 2.10), (1.14, .92), (0, .60)]),
        (2.65, [(0, 4.98), (.50, 4.82), (1.06, 4.26), (1.50, 3.26), (1.36, 2.16), (.76, 1.30), (0, 1.02)]),
        (3.80, [(0, 4.26), (.32, 4.10), (.70, 3.78), (.94, 3.12), (.86, 2.44), (.48, 1.90), (0, 1.70)]),
        (4.85, [(0, 3.72), (.20, 3.64), (.40, 3.42), (.52, 3.04), (.46, 2.64), (.26, 2.36), (0, 2.26)]),
        (5.65, [(0, 3.52), (.14, 3.46), (.26, 3.30), (.32, 3.04), (.28, 2.80), (.16, 2.60), (0, 2.54)])]


def skin(i, k, h):
    if i < 4 and k > 3: return MOUTH if k == 4 else MOUTH_D
    if i == 4 and k > 3: return MOUTH_D
    if k > 3: return PALE if k == 5 or h else PALE_D
    if k == 3: return (GREEN_D if h else GREEN) if i < 4 else (PALE if h else GREEN_D)
    if k == 2: return GREEN if (i + h) % 3 else GREEN_L
    if k == 1: return VIOLET if h or i < 2 else GREEN
    return VIOLET_D if (i + h) % 2 else VIOLET


spine = [('head', (0, -3.5, 3.6), (0, .1, 3.4)), ('body', (0, .1, 3.4), (0, 2.6, 3.1)), ('tail1', (0, 2.6, 3.1), (0, 4.0, 3.05)), ('tail2', (0, 4.0, 3.05), (0, 5.4, 3.0)), ('tail3', (0, 5.4, 3.0), (0, 7.4, 3.0))]
SPINE = along(spine, .42)
trunk = cage(ROWS, skin, MOUTH, VIOLET_D)
for s in (-1, 1):         # three dark slashes: the gills
    for i in range(3): trunk.patch((s * 2.45, .55 + i * .52, 3.5 - i * .12), (s, .12, .1), [(-.09, -.75 + .1 * i), (.16, -.35), (.05, .02), (.17, .42), (-.05, .85 - .14 * i), (-.12, .3), (-.02, 0), (-.16, -.4)], VIOLET_D, depth=.9)
m.add(clean(trunk, 1), SPINE)

JAW = [(-.10, [(0, 1.70), (1.50, 1.86), (2.24, 2.22), (2.60, 2.18), (2.54, 1.42), (1.50, .66), (0, .46)]),
       (-1.20, [(0, 1.28), (1.50, 1.44), (2.24, 2.16), (2.66, 2.12), (2.56, 1.26), (1.48, .42), (0, .24)]),
       (-2.35, [(0, 1.16), (1.30, 1.40), (1.96, 2.26), (2.36, 2.26), (2.28, 1.34), (1.26, .46), (0, .30)]),
       (-3.35, [(0, 1.30), (.95, 1.55), (1.40, 2.46), (1.78, 2.52), (1.74, 1.62), (.96, .80), (0, .64)]),
       (-4.05, [(0, 1.68), (.50, 1.86), (.72, 2.70), (1.04, 2.82), (1.04, 2.06), (.60, 1.36), (0, 1.20)]),
       (-4.42, [(0, 2.20), (.22, 2.24), (.30, 2.82), (.52, 2.96), (.52, 2.40), (.30, 1.94), (0, 1.84)])]


def chin(i, k, h):
    if k < 2: return MOUTH_D if k == 0 or i > 2 else MOUTH
    if k == 2: return VIOLET_L if h else VIOLET
    if k == 3: return PALE_D if h else GREEN_L
    if k == 4: return PALE if h or i % 2 else PALE_D
    return PALE


m.add(clean(cage(JAW, chin, MOUTH_D, VIOLET), 1), 'jaw')
m.add(loft([R((0, -.7, 1.55), .75, .22), R((0, -1.6, 1.66), .80, .26), R((0, -2.5, 1.74), .62, .22), R((0, -3.1, 1.86), .22, .12), R((0, -3.25, 1.88), 0)], 6, TONGUE, side=(1, 0, 0)).paint(MOUTH, lambda c, n: abs(c.x) < .16 and n.z > .5), 'tongue')

# teeth: along both lips, every one as it likes
rnd = random.Random(11); low = [(x, y, z) for y, h in JAW for x, z in [((h[2][0] + h[3][0]) / 2, (h[2][1] + h[3][1]) / 2)]]; upp = [(h[4][0] - .08, y, h[4][1] + .04) for y, h in ROWS[:5]][::-1]
for name, path_, up, n, bone in (('low', low, 1, 8, 'jaw'), ('up', upp, -1, 8, 'head')):
    for s in (1, -1):
        for i in range(n):
            u = (i + .55 + rnd.uniform(-.18, .18)) / n; p = on_path(path_, u); l = (.42 + 1.05 * rnd.random() ** 1.4) * (.75 + .55 * sin(pi * u * .8)); out = V((p.x, p.y + 1.6, 0)).normalized() * rnd.uniform(.05, .30)
            if i == n - 1: l = max(l, 1.15)
            gold = bone == 'jaw' and s < 0 and i == 5; stump = bone == 'head' and s > 0 and i == 5
            t = tooth((s * p.x, p.y, p.z), (s * out.x + rnd.uniform(-.1, .1), out.y + rnd.uniform(-.1, .1), up), 1.25 if gold else l, .125 + .055 * l, GILT if gold else TOOTH, rnd.randrange(999))
            if stump: chop(t, (s * p.x, p.y, p.z + up * .42), (.3, .1, up), TOOTH_D)
            m.add(t, bone)
    for s in (1, -1):                                   # and a second row behind them
        for i in range(4):
            p = on_path(path_, (i + .9) / 4.6); m.add(tooth((s * (p.x - .42), p.y + .25, p.z - up * .06), (rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), up), rnd.uniform(.35, .7), .12, TOOTH, rnd.randrange(999)), bone)
for at, d, l in (((1.30, -3.95, 2.25), (.75, -.5, .55), .62), ((-1.92, -3.0, 1.95), (-.9, -.25, .5), .55), ((-.42, -4.48, 2.30), (-.2, -.9, .45), .5)): m.add(tooth(at, d, l, .13, TOOTH, 5), 'jaw')      # these grew where they wanted

# the eyes: tiny, wet and sorry
ball = blob(.36, sub=1, jit=0, flat=0, col=C('#d8f2e2', 'soft')); join(ball, loft([R((0, -.27, -.02), .21, .24, turn=8), R((0, -.385, -.02), .13, .155, turn=8)], 6, '#141c34', side=(1, 0, 0)), tile([(-.02, .02), (.09, .03), (.10, .14), (0, .13)], 0, 0, C('#ffffff', 'glow')).move(-.03, -.40, 0))
sock = loft([R((0, .16, 0), .40, .40), R((0, -.10, 0), .56, .52, col=VIOLET_L), R((0, -.19, 0), .40, .38, col=VIOLET_D), R((0, .0, 0), .36, .35)], 7, VIOLET_D, side=(1, 0, 0), cap1=True)
bag = hull([(-.40, -.14, -.34), (.52, -.10, -.48), (-.34, -.28, -.40), (.44, -.24, -.54), (-.14, -.32, -.58), (.22, -.30, -.70), (-.26, .1, -.64), (.52, .12, -.74)], VIOLET_L).paint(VIOLET, lambda c, n: n.z < -.2)
lid = hull([(-.42, -.36, .16), (.44, -.34, -.04), (-.46, .06, .10), (.50, .06, -.06), (-.36, -.14, .48), (.40, -.10, .40), (0, -.41, .28), (.02, .02, .48)], VIOLET).paint(VIOLET_L, lambda c, n: n.y < -.5)
brow = hull([(-.60, -.34, .42), (-.52, -.16, .80), (-.64, .20, .46), (.80, -.20, -.16), (.90, .02, .16), (.80, .28, -.08), (.08, -.46, .32), (.14, -.24, .68), (.0, .24, .4)], GREEN_L).paint(GREEN, lambda c, n: n.z < .1)
AT = (1.0, -2.56, 4.36)
for part, bone in ((ball, 'eyeL'), (sock, 'head'), (bag, 'head'), (lid, 'lidL'), (brow, 'browL')): m.both(part.rot(-6, 0, 20).move(AT), bone)
for s in (1, -1): m.add(loft([R((s * .34, -3.36, 3.86), .10, .06), R((s * .32, -3.44, 3.84), .13, .08, col=VIOLET_D), R((s * .32, -3.38, 3.84), .06, .04)], 5, VIOLET_L), 'head')      # nostrils

# the rod: six joints like a good old fishing rod, and the lamp
rods = [(b, rig.head[b], rig.tail[b]) for b in ('rod1', 'rod2', 'rod3', 'rod4')]; pts = [on_path(ROD, i / 9) for i in range(10)]; rr = []
for i, p in enumerate(pts): k = .21 - .15 * i / 9; rr += [R(p - (pts[min(9, i + 1)] - pts[max(0, i - 1)]).normalized() * .10, k * .82, col=VIOLET if i % 2 else VIOLET_D), R(p, k * 1.45, col=VIOLET_L), R(p + (pts[min(9, i + 1)] - pts[max(0, i - 1)]).normalized() * .10, k * .9, col=VIOLET if i % 2 else VIOLET_D)]
m.add(loft(rr, 5, VIOLET), along(rods, .4)); m.add(loft([R((0, -1.55, 5.1), .55, .5), R((0, -1.75, 5.55), .36, .34, col=VIOLET_L), R((0, -1.80, 5.75), .20)], 6, VIOLET_D), 'head')
m.add(lamp().move(ROD[4]), 'lure')

# fins, beard, and what the last ship left in his back
m.add(web([[(0, -.75, 5.9), (0, -.55, 6.5), (0, -.05, 7.15)], [(0, .1, 5.9), (0, .45, 6.9), (0, 1.1, 7.85)], [(0, .95, 5.75), (0, 1.5, 6.6), (0, 2.25, 7.3)], [(0, 1.8, 5.4), (0, 2.4, 6.0), (0, 3.1, 6.5)], [(0, 2.6, 4.9), (0, 3.1, 5.3), (0, 3.7, 5.6)]], FIN_D, FIN_E, .06, .30), lambda c: {'dors': smooth((c.z - 5.2) / 1.1), 'body': 1 - smooth((c.z - 5.2) / 1.1)})
m.add(web([[(0, 5.45, 3.4), (0, 6.3, 4.6), (0, 7.2, 6.1)], [(0, 5.55, 3.25), (0, 6.7, 4.1), (0, 8.0, 5.0)], [(0, 5.6, 3.05), (0, 6.8, 3.45), (0, 7.7, 3.75)], [(0, 5.55, 2.85), (0, 6.7, 2.7), (0, 7.9, 2.45)], [(0, 5.45, 2.65), (0, 6.2, 1.9), (0, 7.0, .95)]], FIN_D, FIN_E, .06, .28), 'tail3')
fin = web([[(2.15, .35, 2.45), (3.2, .55, 2.75), (4.5, .75, 3.0)], [(2.2, .55, 2.25), (3.6, 1.1, 2.3), (5.2, 1.65, 2.25)], [(2.15, .8, 2.0), (3.4, 1.6, 1.75), (4.9, 2.6, 1.45)], [(2.05, 1.0, 1.75), (3.0, 1.9, 1.25), (4.0, 3.0, .85)]], FIN_D, FIN_E, .06, .28)
m.both(fin, along(rig.seg('finL1', 'finL2'), .4))
m.add(web([[(0, 3.2, 1.35), (0, 3.6, .9), (0, 4.0, .35)], [(0, 3.9, 1.75), (0, 4.4, 1.3), (0, 5.0, .85)], [(0, 4.5, 2.1), (0, 5.0, 1.85), (0, 5.5, 1.6)]], FIN_D, FIN_E, .05, .3), along(spine, .42))
for i, (x, l) in enumerate(((-.62, .95), (-.25, 1.35), (.12, 1.15), (.48, 1.4), (.80, .8))):
    y = -4.25 + abs(x) * .55; m.add(loft([R((x, y, 1.75 + abs(x) * .1), .17, .07), R((x * 1.1, y - .08, 1.75 - l * .5), .15, .05, turn=10), R((x * 1.15, y + .06, 1.75 - l), 0)], 4, GREEN_L if i % 2 else GREEN_D), lambda c: {'beard': smooth((1.8 - c.z) / .7), 'jaw': 1 - smooth((1.8 - c.z) / .7)})
mast = loft([R((.72, 1.2, 4.3), .22), R((1.62, 2.42, 6.9), .17, col=MAST), R((1.86, 2.75, 7.6), .15, col=MAST_D), R((1.98, 2.86, 7.95), .02)], 6, MAST); join(mast, tube([(1.05, 2.15, 6.55), (1.55, 2.33, 6.70), (2.15, 2.52, 6.85)], [.07, .10, .06], 5, MAST_D), ring(.24, .07, 8, 4, C('#d9a441', 'metal')).aim((.32, .45, .95), at=(1.28, 1.98, 5.95)))
m.add(mast, 'mast')
m.add(web([[(1.10, 2.10, 6.5), (1.45, 2.95, 6.1), (1.85, 3.75, 5.75)], [(1.60, 2.36, 6.65), (1.95, 3.2, 6.3), (2.30, 4.2, 6.15)], [(2.10, 2.54, 6.8), (2.4, 3.2, 6.55), (2.7, 3.8, 6.5)]], RAG, RAG_D, .035, .34), lambda c: {'rag': smooth((c.y - 2.3) / .9), 'mast': 1 - smooth((c.y - 2.3) / .9)})
for at, d, r in (((1.75, .1, 5.05), (.7, -.2, .75), .34), ((1.95, .55, 4.75), (.85, .2, .5), .24), ((-1.3, 2.0, 4.75), (-.6, .3, .8), .3), ((-1.55, 1.6, 4.55), (-.8, 0, .6), .2)): m.add(crystal(at, V(at) + V(d) * r * 2.4, r, 5, .3, 1.0, GREEN_L, 3, tipcol=PALE_D), SPINE)
body = m.build(ao=.6, reach=1.9, rays=30, vary=.04, light=.08); rig.bind(body)

rig.act('idle', 3.6, [(0, {'body': (0, 0, 0)}), (3.6, {'body': (0, 0, 0)})], loop=True)
export('b_oldgloom', [rig.obj, body])
