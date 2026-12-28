"""SIR PINCHALOT, Knight of Three Houses: a hermit crab who is a knight and lives in what he finds.
Writes assets/b_pinchalot.glb (the crab; the bone `shell` stands upright, so a house hangs on it in the axes of the model) and
assets/b_pinchalot_houses.glb (galleon, tower, chest, their moving parts, what he throws, and the teapot at the end)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

RED, RED_L, RED_D, WINE = C('#e2502f', 'satin'), C('#ff7d50', 'satin'), C('#a82c34', 'satin'), '#5a1832'
CREAM, SKIN, ROSE = '#ffeccb', '#ffd0ac', '#ff9c94'
STL, STL_D, GO, GO_D = C('#cfd8ea', 'metal'), C('#75819f', 'metal'), C('#ffc83d', 'gold'), C('#c9812a', 'gold')
TEAL, TEAL_L, TEAL_D, NAVY = C('#17a195', 'satin'), '#55dcc6', '#0d6470', C('#28397c', 'satin')
T = (0, 0, 0)


def sym(pts, col): return hull([q for x, y, z in pts for q in ((x, y, z), (-x, y, z))], col)
def flat(o, y, col, t=0): return tile(o, t, min(.02, t * .4), col).move(0, y, 0)
def lp(a, b, t): return tuple(p + (q - p) * t for p, q in zip(a, b))


# ------------------------------------------------------------------ skeleton
HIP_A, KNEE_A, ANK_A, TIP_A = (.92, -.62, 1.62), (2.05, -1.18, 2.42), (2.72, -1.62, .98), (2.98, -1.80, 0)
HIP_B, KNEE_B, ANK_B, TIP_B = (.90, .18, 1.62), (2.12, .42, 2.36), (2.86, .62, .98), (3.16, .72, 0)
BIG = [(-1.05, -1.02, 1.86), (-2.02, -1.62, 1.50), (-2.16, -2.12, 2.02)]
QCK = [(1.05, -1.06, 1.82), (1.84, -1.74, 1.46), (1.62, -2.42, 1.78)]
BIG_TO, BIG_ROLL, QCK_TO, QCK_ROLL = V((.02, -.50, .86)).normalized(), -26, V((-.22, -.88, .42)).normalized(), 20
EYE, STK, HELM = (.50, -1.46, 3.74), (.30, -1.30, 2.60), (0, -1.36, 4.10)
B = [('root', None, T, (0, 0, .5)), ('body', 'root', (0, -.2, 1.6), (0, -.2, 2.3)), ('stalks', 'body', (0, -1.25, 2.5), (0, -1.25, 3.1)),
     ('stalkL', 'stalks', STK, EYE), ('eyeL', 'stalkL', EYE, (.5, -1.9, 3.74)), ('lidL', 'eyeL', EYE, (.5, -1.9, 3.9)), ('pupL', 'eyeL', (.5, -1.82, 3.74), (.5, -2.1, 3.74)),
     ('helm', 'stalks', HELM, (0, -1.36, 5.0)), ('visor', 'helm', (0, -1.40, 4.46), (0, -2.1, 4.40)), ('plume', 'helm', (0, -1.24, 5.02), (0, -.5, 5.8)),
     ('mouL', 'body', (.08, -1.80, 1.98), (1.0, -1.9, 2.1)), ('jaw', 'body', (0, -1.35, 1.66), (0, -1.85, 1.52)), ('blush', 'body', (0, -1.60, 2.05), (0, -1.9, 2.05)), ('antL', 'body', (.70, -1.52, 2.34), (1.7, -2.3, 3.6)),
     ('barma', 'body', BIG[0], BIG[1]), ('barmb', 'barma', BIG[1], BIG[2]), ('bclaw', 'barmb', BIG[2], tuple(V(BIG[2]) + BIG_TO)), ('bthumb', 'bclaw', tuple(V(BIG[2]) + BIG_TO * 1.8), tuple(V(BIG[2]) + BIG_TO * 2.9)),
     ('sarma', 'body', QCK[0], QCK[1]), ('sarmb', 'sarma', QCK[1], QCK[2]), ('sclaw', 'sarmb', QCK[2], tuple(V(QCK[2]) + QCK_TO)), ('sthumb', 'sclaw', tuple(V(QCK[2]) + QCK_TO * .62), tuple(V(QCK[2]) + QCK_TO * 1.2)),
     ('shell', 'body', (0, .75, 1.7), (0, .75, 2.6)), ('tail1', 'body', (0, .55, 1.80), (0, 1.25, 1.86)), ('tail2', 'tail1', (0, 1.25, 1.86), (-.18, 1.90, 1.66)), ('tail3', 'tail2', (-.18, 1.90, 1.66), (-.85, 2.10, 1.10)),
     ('legaL', 'body', HIP_A, KNEE_A), ('shinaL', 'legaL', KNEE_A, ANK_A), ('footaL', 'shinaL', ANK_A, TIP_A), ('legbL', 'body', HIP_B, KNEE_B), ('shinbL', 'legbL', KNEE_B, ANK_B), ('footbL', 'shinbL', ANK_B, TIP_B)]
X = lambda p: (-p[0], p[1], p[2])
B += [(swap_lr(n), swap_lr(p), X(h), X(t)) for n, p, h, t in B if swap_lr(n) != n]
rig = Puppet(B, 'pinchalot_rig', soft={'plume': (2.4, .16, 0, 34), 'antL': (1.7, .14, 0, 30), 'antR': (1.85, .14, 0, 30), 'tail2': (2.6, .16, 0, 22), 'tail3': (2.2, .14, 0, 34)})
m = Model('pinchalot')

# ------------------------------------------------------------------ body: a breastplate of his own
sh = sym([(0, -1.62, 2.30), (.52, -1.58, 2.28), (1.06, -1.18, 2.24), (1.42, -.86, 2.12), (1.30, -.20, 2.02), (.98, .52, 1.98), (.44, .86, 2.02), (0, -1.06, 2.76), (.46, -.90, 2.72), (.76, -.24, 2.58), (0, -.16, 2.84), (.34, .48, 2.50), (0, .58, 2.52),
          (.92, -1.22, 1.74), (.46, -1.54, 1.62), (0, -1.60, 1.58), (1.12, -.40, 1.50), (.78, .52, 1.52), (0, .70, 1.52), (.56, -1.0, 1.26), (0, -1.06, 1.20), (.52, .18, 1.24), (0, .30, 1.20)], RED)
sh.zigzag((0, -.35, 1.80), (0, 0, 1), 1.25, .085, 13, below=CREAM); m.add(clean(sh), 'body')
# five shingles over his back, each with a pale raw edge, and three blunt thorns
def shingle(w, l, col, rim=RED_L):
    o = [(-w * .42, -l * .5), (w * .42, -l * .5), (w * .55, l * .08), (w * .30, l * .36), (0, l * .55), (-w * .30, l * .36), (-w * .55, l * .08)]
    p = hull([(x, y, -.10) for x, y in o] + [(x, y, .02) for x, y in o] + [(x * .80, y * .82 - .03, .12) for x, y in o] + [(0, -l * .1, .17)], col); p.bm.normal_update(); return p.paint(rim, lambda c, n: abs(n.z) < .8 and c.y > -l * .2)
for x, y, z, w, l, rx, ry, c in ((0, .42, 2.50, 1.0, 1.0, -26, 0, RED_D), (.66, .30, 2.30, .92, 1.0, -20, 36, RED_D), (0, -.30, 2.80, 1.10, 1.05, -6, 0, RED), (.80, -.36, 2.50, 1.0, 1.05, -4, 36, RED)):
    q = shingle(w, l, c).rot(rx, 0, 0).rot(0, ry, 0).move(x, y, z); (m.both if x else m.add)(q, 'body')
for y, z, k in ((-.58, 2.92, 1), (-.02, 2.84, .9), (.50, 2.54, .8)): m.add(hull([(-.12 * k, y - .18 * k, z - .1), (.12 * k, y - .18 * k, z - .1), (-.14 * k, y + .18 * k, z - .1), (.14 * k, y + .18 * k, z - .1), (0, y + .22 * k, z + .32 * k), (0, y - .02, z + .22 * k)], CREAM), 'body')
# face: a muzzle, the mouth with a jaw, the moustache of a gentleman
m.add(sym([(.56, -1.50, 2.16), (.62, -1.46, 1.74), (.30, -1.80, 2.10), (.34, -1.82, 1.76), (.36, -1.50, 1.52), (0, -1.86, 2.12), (0, -1.90, 1.78)], RED_D), 'body'); m.add(flat([(-.30, 1.70), (.30, 1.70), (.22, 1.52), (-.22, 1.52)], -1.80, WINE), 'body')
j = sym([(.34, -1.40, 1.62), (.36, -1.76, 1.60), (.16, -1.88, 1.58), (.30, -1.40, 1.36), (.22, -1.72, 1.36), (0, -1.90, 1.56), (0, -1.76, 1.32)], RED); j.paint(WINE, lambda c, n: n.z > .75); m.add(j, 'jaw')
m.both(loft([R((.0, -1.88, 1.95), .15, .13), R((.34, -2.08, 1.84), .25, .18), R((.80, -2.12, 1.80), .21, .15, turn=12), R((1.22, -2.0, 2.04), .14, .10, turn=20), R((1.42, -1.88, 2.50), 0)], 6, CREAM, stagger=True), 'mouL')
m.add(hull([(-.09, -1.80, 1.98), (.09, -1.80, 1.98), (0, -1.80, 2.18), (-.07, -2.02, 1.92), (.07, -2.02, 1.92), (0, -1.98, 2.08)], RED_D), 'body')
m.both(tile([(-.17, -.06), (.02, -.11), (.17, -.02), (.10, .09), (-.10, .08)], 0, 0, C('#ff6f8e', 'soft')).rot(0, 0, 32).move(.66, -1.62, 2.10), 'blush')
m.both(tube([(.70, -1.52, 2.34), (.95, -1.86, 2.86), (1.42, -2.10, 3.36), (2.16, -2.06, 3.62), (2.72, -1.86, 3.46)], [.085, .06, .05, .038, .0], 4, RED_D), 'antL')

# ------------------------------------------------------------------ eyes: half closed, he looks down on everybody
def drum(k, col, seed=1): return loft([R((0, -.36, 0), .27 * k), R((0, -.17, 0), .41 * k), R((0, .12, 0), .40 * k), R((0, .33, 0), .23 * k)], 8, col)
e = drum(1, BONE).move(EYE); m.both(e, 'eyeL'); m.both(tile([(-.15, -.21), (.15, -.21), (.21, 0), (.15, .21), (-.15, .21), (-.21, 0)], 0, 0, TEAL).move(.485, -1.826, 3.74), 'pupL'); m.both(tile([(-.09, -.14), (.09, -.14), (.13, 0), (.09, .14), (-.09, .14), (-.13, 0)], 0, 0, INK).move(.475, -1.832, 3.74), 'pupL'); m.both(tile([(.0, -.02), (.10, .0), (.07, .09), (-.01, .07)], 0, 0, C('#ffffff', 'soft')).move(.475, -1.838, 3.74), 'pupL')
l = drum(1.18, RED_D).scale(1, 1.10, 1).cut((0, 0, .02), (0, 0, 1), keep='pos'); l.paint(RED, lambda c, n: n.z > .75); m.both(l.rot(2, 0, 0).move(EYE), 'lidL')
m.both(loft([R(STK, .20, .19), R(lp(STK, EYE, .22), .15, .14, col=RED), R(lp(STK, EYE, .6), .12, .11), R(lp(STK, EYE, .86), .17, .16, col=CREAM), R(lp(STK, EYE, 1), .15)], 6, CREAM, stagger=True), {'stalkL': 1})
m.add(sym([(0, -1.56, 2.62), (.46, -1.46, 2.58), (.62, -1.16, 2.52), (.36, -.98, 2.76), (0, -1.0, 2.80), (0, -1.46, 2.80), (.32, -1.40, 2.76), (.5, -1.3, 2.3)], RED_D), 'stalks')

# ------------------------------------------------------------------ a helmet that is much too small, and far too proud a plume
def H(pts): return [(x + HELM[0], y + HELM[1], z + HELM[2]) for x, y, z in pts]
hm = loft([R((0, .02, -.02), .50, .54), R((0, .02, .10), .53, .57), R((0, .02, .16), .47, .51), R((0, .03, .50), .45, .49), R((0, .06, .78), .28, .31), R((0, .12, .98), 0)], 8, STL, flat=True); hm.paint(GO, lambda c, n: c.z < .15); m.add(hm.move(HELM), 'helm')
m.add(hull(H([(-.045, -.40, .56), (.045, -.40, .56), (-.05, .10, .98), (.05, .10, .98), (-.05, .52, .52), (.05, .52, .52), (0, -.40, .72), (0, .12, 1.14), (0, .56, .60)]), GO), 'helm')
vz = sym(H([(.49, -.10, .18), (.50, -.12, .50), (.36, -.44, .16), (.34, -.46, .56), (0, -.80, .30), (0, -.60, .60), (0, -.62, .14), (.10, -.74, .36)]), STL_D); vz.paint(STL, lambda c, n: n.z > .3); m.add(vz, 'visor')
for q in (.33, .24): m.both(hull(H([(.06, -.76, q + .02), (.06, -.76, q - .02), (.40, -.42, q + .10), (.40, -.42, q + .04), (.05, -.70, q)]), INK), 'visor')
def feather(L, w, c, tip, back):
    o = [(-.05, 0), (.05, 0), (w * .46, L * .36), (w * .5, L * .70), (w * .1, L), (-w * .34, L * .82), (-w * .5, L * .42)]; p = hull([(x, 0, z) for x, z in o] + [(x * .4, y, z * .86 + .07) for x, z in o[2:] for y in (.08, -.08)], c)
    for s in (1, -1): p.cut((0, 0, L * .60), (s * w * .34, 0, -w / 2.2))
    return p.paint(tip, lambda q, n: q.z > L * .60 + .62 * abs(q.x) - .02).map(lambda v: V((v.x, v.y + back * (v.z / L) ** 2, v.z - .30 * back * (v.z / L) ** 3)))
for a, z, L, w, c, tp, bk in ((0, -4, 1.75, .56, TEAL, CREAM, .75), (-24, 8, 1.50, .48, TEAL_L, NAVY, .70), (24, 8, 1.50, .48, TEAL_L, NAVY, .70), (-46, 26, 1.15, .40, TEAL, CREAM, .60), (46, 26, 1.15, .40, TEAL, CREAM, .60)): m.add(feather(L, w, c, tp, bk).rot(-z, 0, 0).rot(0, a, 0).move(0, HELM[1] + .10, HELM[2] + .96), 'plume')

# ------------------------------------------------------------------ the giant claw: a shield whose tip is a lance
def tooth(x, z, k, s=1): return hull([(x, -.09 * k, z - .13 * k), (x, -.09 * k, z + .13 * k), (x, .09 * k, z - .13 * k), (x, .09 * k, z + .13 * k), (x + .19 * k * s, 0, z + .03 * k)], CREAM)
def claw():
    o = [(-.32, -.05), (.34, -.05), (.92, .50), (1.08, 1.10), (.92, 1.66), (.30, 1.96), (-.55, 2.02), (-.98, 1.24), (-.84, .46)]
    p = hull([(x, y, z) for x, z in o for y in (-.10, .10)] + [(x, -.42, z) for x, z in ((0, .45), (.52, .78), (.56, 1.30), (-.42, 1.62), (-.60, 1.16), (-.48, .66))] + [(x, .34, z) for x, z in ((0, .4), (.5, .8), (.5, 1.3), (-.45, 1.5), (-.5, .7))], RED); p.paint(RED_L, lambda c, n: n.y < -.95)
    r = plate([(x * 1.09, z * 1.03 + (-.02 if z < 1 else .02)) for x, z in o], .24, .07, GO, GO_D); g = join(p, r)
    f = loft([R((-.42, 0, 1.66), .56, .34), R((-.60, 0, 2.20), .42, .27), R((-.58, 0, 2.70), .29, .20), R((-.40, -.02, 3.14), .17, .13, col=CREAM, zig=.10), R((-.10, -.04, 3.56), 0)], 6, RED, start=0); join(g, f)
    for x, z, k in ((-.14, 2.14, 1.0), (-.28, 2.50, .9), (-.30, 2.84, .7)): join(g, tooth(x, z, k))
    e = [(-.44, .36), (.44, .36), (.48, .02), (.30, -.28), (0, -.46), (-.30, -.28), (-.48, .02)]; join(g, plate(e, .14, .05, NAVY, GO).move(.02, -.44, 1.06))
    hs = [(-.13, 0), (.13, 0), (.13, .15), (0, .27), (-.13, .15)]
    for x, z in ((-.19, .02), (.19, .02), (0, -.30)): join(g, tile([(a + x, b + z) for a, b in hs], .03, .01, CREAM).move(.02, -.51, 1.06))
    return g
def bigthumb():
    t = loft([R((.62, 0, 1.56), .34, .27), R((.84, 0, 2.02), .33, .25), R((.74, 0, 2.52), .25, .19), R((.44, -.02, 2.94), .15, .12, col=CREAM, zig=.09), R((.08, -.04, 3.22), 0)], 6, RED_L, start=0)
    for x, z, k in ((.52, 2.06, 1.0), (.50, 2.40, .85), (.40, 2.72, .6)): join(t, tooth(x, z, k, -1))
    return t
for part, bone in ((claw(), 'bclaw'), (bigthumb(), 'bthumb')): m.add(part.scale(1.14).aim(BIG_TO, BIG_ROLL, BIG[2]), bone)
def quick():
    p = hull([(-.13, -.10, 0), (.13, -.10, 0), (-.13, .10, 0), (.13, .10, 0), (-.27, -.15, .34), (.27, -.13, .30), (-.27, .13, .34), (.27, .12, .30), (.05, -.23, .32), (.25, -.08, .60), (-.20, -.08, .66), (.25, .08, .60), (-.20, .08, .66)], RED)
    join(p, loft([R((-.13, 0, .56), .15, .11), R((-.18, 0, .88), .11, .08, col=CREAM, zig=.05), R((-.04, 0, 1.26), 0)], 6, RED, start=0)); return join(p, plate([(-.30, .20), (.30, .18), (.31, .36), (-.30, .40)], .34, .04, GO))
def quickthumb(): return loft([R((.15, 0, .54), .12, .10), R((.21, 0, .84), .10, .08, col=CREAM, zig=.05), R((.02, 0, 1.18), 0)], 6, RED_L, start=0)
for part, bone in ((quick(), 'sclaw'), (quickthumb(), 'sthumb')): m.add(part.scale(1.22).aim(QCK_TO, QCK_ROLL, QCK[2]), bone)

# ------------------------------------------------------------------ arms and shoulder plates (the one of the lance arm is bigger)
def limb(p, q, r0, r1, r2, bone, col=RED, n=6): m.add(loft([R(p, r0 * .8, r0 * .8, col=CREAM), R(lp(p, q, .16), r1, r1 * .92, col=col), R(lp(p, q, .78), r2, r2 * .92), R(lp(p, q, 1), r2 * .66, r2 * .62, col=CREAM)], n, CREAM, stagger=True), bone)
limb(BIG[0], BIG[1], .30, .33, .40, 'barma', RED_D); limb(BIG[1], BIG[2], .34, .42, .40, 'barmb', RED_L); limb(QCK[0], QCK[1], .22, .24, .22, 'sarma', RED_D); limb(QCK[1], QCK[2], .20, .25, .19, 'sarmb', RED_L)
def pauldron(k, s):
    g = None
    for i, (z, r, c) in enumerate(((.0, .62, STL_D), (.16, .56, STL), (.32, .42, STL))):
        p = loft([R((0, 0, z - .16), r * 1.02, r * .94, col=GO if i < 2 else STL), R((0, 0, z - .08), r * 1.06, r * .98, col=c), R((.05, 0, z + .14), r * .72, r * .68), R((.06, 0, z + .24), r * .24)], 7, c, flat=True, seed=i + 3, jit=.012); g = join(g, p) if g else p
    return g.scale(k).rot(0, 38 * s, 0)
m.add(pauldron(1.30, -1).move(-1.26, -1.0, 2.20), {'body': .45, 'barma': .55}); m.add(pauldron(.86, 1).move(1.22, -1.04, 2.12), {'body': .45, 'sarma': .55})

# ------------------------------------------------------------------ four legs on tiptoe, knee plates like a knight
def leg(h, k, a, f, up, lo, ft, s, steel):
    m.both(loft([R(h, .17 * s, .19 * s, col=CREAM), R(lp(h, k, .14), .23 * s, .27 * s, col=RED_D), R(lp(h, k, .62), .27 * s, .31 * s), R(lp(h, k, .92), .20 * s, .23 * s, col=CREAM), R(k, .15 * s)], 6, RED, stagger=True), up)
    m.both(loft([R(k, .15 * s, .15 * s, col=CREAM), R(lp(k, a, .12), .22 * s, .25 * s, col=RED_L), R(lp(k, a, .66), .18 * s, .21 * s), R(lp(k, a, .93), .13 * s, .15 * s, col=CREAM), R(a, .10 * s)], 6, RED_L, stagger=True), lo)
    m.both(loft([R(a, .10 * s, .11 * s, col=CREAM), R(lp(a, f, .14), .17 * s, .20 * s, col=RED), R(lp(a, f, .46), .13 * s, .15 * s, col=WINE, zig=.07), R(f, 0)], 6, RED), ft)
    if steel: d = (V(k) - (V(h) + V(a)) / 2).normalized(); m.both(join(loft([R((0, 0, -.20), .30, .32, col=GO), R((0, 0, -.12), .32, .34, col=STL), R((0, 0, .06), .22, .24), R((0, 0, .26), 0)], 6, STL)).aim(d, 0, tuple(V(k) + d * .16)), up)
leg(HIP_A, KNEE_A, ANK_A, TIP_A, 'legaL', 'shinaL', 'footaL', 1.12, True); leg(HIP_B, KNEE_B, ANK_B, TIP_B, 'legbL', 'shinbL', 'footbL', 1, False)

# ------------------------------------------------------------------ what nobody should see: his soft behind, in striped bathing trunks
TL = [((0, .42, 1.80), .56), ((0, .82, 1.86), .70), ((0, 1.26, 1.86), .84), ((-.08, 1.70, 1.74), .80), ((-.30, 2.06, 1.48), .60), ((-.66, 2.20, 1.18), .42), ((-1.02, 2.06, .98), .26), ((-1.22, 1.84, 1.02), 0)]
t = loft([R(p, r, r * .92, col=ROSE if i in (5, 7) else SKIN) for i, (p, r) in enumerate(TL)], 10, SKIN); seg = along(rig.seg('tail1', 'tail2', 'tail3'), .3); m.add(t, seg)
tr = loft([R((0, .74, 1.85), .74, .70), R((0, .84, 1.86), .77, .73), R((0, 1.26, 1.86), .90, .85), R((-.08, 1.70, 1.74), .88, .82), R((-.20, 1.92, 1.60), .80, .75), R((-.22, 1.94, 1.58), .66, .62)], 14, TEAL, side=(1, 0, 0))
for i, f in enumerate(tr.bm.faces): f.index = i
tr.bm.faces.ensure_lookup_table(); ci = kb._paint_id(CREAM); gi = kb._paint_id(GO)
for f in tr.bm.faces:
    if len(f.verts) != 4: continue
    k = f.index % 14; f[tr.lay] = gi if f.index < 14 else ci if k % 2 else f[tr.lay]
tr.patch((.10, 1.98, 2.20), (.10, .62, .78), [(0, -.30), (.30, .02), (.31, .22), (.17, .31), (0, .20), (-.17, .31), (-.31, .22), (-.30, .02)], C('#ff5f86', 'satin'), depth=.7); m.add(clean(tr), seg)

m.build(ao=.62, light=.08, reach=1.7); rig.bind(m.obj)
rig.act('idle', 1.0, [(0, {'body': T}), (.5, {'body': (1, 0, 0)}), (1, {'body': T})], loop=True)
export('b_pinchalot')

# ================================================================== THE HOUSES. Modelled in the place they have on the crab; the origin is the bone `shell` (or the hinge)
reset()
SOCK = (0, .75, 1.7)
HOLE, WOOD, RAW = '#2c1536', C('#c98848', 'satin'), '#ffd9a0'
SEA, SEA_D, SEA_L, LAMP = C('#2b4bb0', 'satin'), '#182a66', C('#4f86e8', 'satin'), C('#ffd257', 'glow')
STONE, STONE_L, STONE_D = '#a9a2dc', '#e6e0ff', '#6a61a8'
VIO, VIO_L, VIO_D = C('#7a3fc4', 'satin'), C('#a468ee', 'satin'), '#41217a'
CORAL, CORAL_L = '#ff5f8f', '#ffb06a'


def skin(rows, col, about):
    """a skin over rows of points (all of one length), its faces look away from `about`; col(i, j) or one colour"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); vs = [[bm.verts.new(p) for p in r] for r in rows]
    for i in range(len(rows) - 1):
        for j in range(len(rows[0]) - 1): bm.faces.new([vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]])[lay] = kb._paint_id(col(i, j) if callable(col) else col)
    bm.normal_update(); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.dot(f.calc_center_median() - V(about)) < 0]); return Part(bm, None)


def poly(pts, col, to):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(p) for p in pts]); bm.normal_update()
    if f.normal.dot(V(to)) < 0: bmesh.ops.reverse_faces(bm, faces=[f])
    return Part(bm, col)


def beam(a, b, r, col, n=4, r1=None): return loft([R(a, r), R(b, r if r1 is None else r1)], n, col)
def bar(size, c, col): return box(size, c, 0, col=col)
def around(p, to): return p.rot(0, 0, math.degrees(math.atan2(to[0], -to[1])))
def window(w, h, col=LAMP, frame=GO, t=.12):
    o = [(-w, -h * .6), (0, -h), (w, -h * .6), (w, h * .6), (0, h), (-w, h * .6)]
    return join(plate([(x * 1.0 + (.09 if x > 0 else -.09 if x < 0 else 0), z * (1 + .10 / h)) for x, z in o], t, t * .4, frame), tile(o, 0, 0, col).move(0, -t * .5 - .015, 0))
def crest(k):
    g = plate([(-.44, .36), (.44, .36), (.48, .02), (.30, -.28), (0, -.46), (-.30, -.28), (-.48, .02)], .14, .05, SEA_D, GO); hs = [(-.13, 0), (.13, 0), (.13, .15), (0, .27), (-.13, .15)]
    for x, z in ((-.19, .02), (.19, .02), (0, -.30)): join(g, tile([(a + x, b + z) for a, b in hs], 0, 0, CREAM).move(0, -.08, 0))
    return g.scale(k)
def coral(p, k, col, seed=1):
    r = random.Random(seed); g = None
    for a, l in ((-34, .8), (4, 1.15), (38, .7)):
        q = spike(T, (math.sin(rad(a)) * l, r.uniform(-.2, .2), math.cos(rad(a)) * l), .15, 5, segs=2, col=col, full=.5); g = join(g, q) if g else q
    return g.scale(k).move(p)


# ------------------------------------------------------------------ 1. the stern of a galleon
m = Model('ship'); MID = (0, 2.2, 2.5)
SEC = [(.30, [(0, .62), (.95, .70), (1.62, 1.22), (1.98, 1.98), (2.08, 2.78), (2.04, 3.36)]), (1.5, [(0, .42), (1.0, .52), (1.78, 1.10), (2.18, 1.96), (2.26, 2.78), (2.16, 3.44)]),
       (2.9, [(0, .50), (.90, .62), (1.68, 1.22), (2.12, 2.06), (2.24, 2.92), (2.14, 3.90)]), (4.05, [(0, 1.05), (.62, 1.15), (1.26, 1.62), (1.80, 2.34), (2.0, 3.16), (2.0, 4.30)])]
ROW = [SEA_D, SEA_D, SEA, CREAM, SEA]
def at(i, j, s=1): y, q = SEC[i]; x, z = q[j]; return (s * x, y + (.2 * (z - 1) if i == 3 else 0), z)
r_ = random.Random(4)
for s in (1, -1):
    m.add(skin([[at(i, j, s) for j in range(6)] for i in range(4)], lambda i, j: ROW[j], MID))
    for j in (3, 4): m.add(tube([tuple(V(at(i, j, s)) + V((s * .03, 0, 0))) for i in range(4)], .055, 4, GO))
    m.add(tube([at(i, 5, s) for i in range(3)], .13, 4, RAW))
    for j in range(5):                                                          # where the ship broke in two
        a, b = V(at(0, j, s)), V(at(0, j + 1, s)); c = (a + b) / 2
        for p, q in ((a, c), (c, b)):
            t = (p + q) / 2 + V((0, -r_.uniform(.22, .75), 0)); w = [p, q, t, p + V((0, .1, 0)), q + V((0, .1, 0))]; k = hull([tuple(v) for v in w] + [tuple(v.lerp(V((0, v.y, 2.1)), .07)) for v in w], ROW[j])
            k.bm.normal_update(); o = (c - V((0, .3, 2.1))); m.add(k.paint(RAW, lambda c, n: n.dot(o) < .25))
    for y in (.95, 1.95, 2.95): m.add(around(window(.24, .30, HOLE), (s, 0)).rot(0, s * 6, 0).move(s * (2.27 if y > 1 else 2.21), y, 2.42))
    m.add(skin([[(s * 2.16, 2.45, 3.72), (s * 2.06, 2.45, 4.62)], [(s * 2.14, 2.9, 3.90), (s * 2.05, 3.4, 4.74)], [at(3, 5, s), (s * 1.98, 4.85, 5.10)]], SEA_L, MID))
    m.add(tube([(s * 2.06, 2.45, 4.66), (s * 2.05, 3.4, 4.78), (s * 1.98, 4.85, 5.14)], .11, 4, GO)); m.add(around(window(.22, .28), (s, 0)).move(s * 2.12, 3.45, 4.32))
m.add(poly([at(0, j) for j in range(5)] + [at(0, j, -1) for j in range(4, 0, -1)], HOLE, (0, -1, 0)).move(0, .34, 0))
m.add(poly([(-2.0, .32, 3.1), (2.0, .32, 3.1), (2.2, 1.5, 3.1), (2.16, 2.5, 3.1), (-2.16, 2.5, 3.1), (-2.2, 1.5, 3.1)], WOOD, (0, 0, 1))); m.add(bar((3.9, .2, .2), (0, .34, 3.04), RAW))
for x, d in ((-1.3, .34), (-.2, .6), (.9, .28)): m.add(hull([(x - .34, .4, 3.0), (x + .34, .4, 3.0), (x - .34, .4, 3.12), (x + .34, .4, 3.12), (x + .1, .3 - d, 3.03), (x + .1, .3 - d, 3.10)], RAW))
# the stern castle: its front looks over his head, with two windows and a door like a face
m.add(poly([(-2.14, 2.45, 3.1), (2.14, 2.45, 3.1), (2.06, 2.45, 4.62), (-2.06, 2.45, 4.62)], SEA_L, (0, -1, 0))); m.add(bar((4.36, .26, .2), (0, 2.42, 4.68), GO))
for x in (-1.22, 1.22): m.add(window(.36, .40).rot(0, -8 if x > 0 else 8, 0).move(x, 2.40, 3.98))
m.add(plate([(-.42, 0), (.42, 0), (.42, .72), (.22, 1.02), (-.22, 1.02), (-.42, .72)], .14, .07, WOOD, GO).move(0, 2.40, 3.12)); m.add(gem(.07, .1, 5, col=GO).move(.2, 2.28, 3.55))
m.add(poly([(-2.06, 2.45, 4.62), (2.06, 2.45, 4.62), (2.05, 3.4, 4.72), (1.98, 4.85, 5.06), (-1.98, 4.85, 5.06), (-2.05, 3.4, 4.72)], WOOD, (0, 0, 1)))
for x in (-1.9, -.65, .65, 1.9): m.add(beam((x, 2.44, 4.7), (x, 2.44, 5.16), .09, GO))
m.add(bar((4.1, .16, .13), (0, 2.44, 5.2), CREAM))
# the transom with three high windows, a golden shell and the lantern
o = [(.66, 1.1), (1.36, 1.6), (1.94, 2.34), (2.16, 3.16), (2.14, 4.5), (1.9, 5.30), (1.1, 5.56)]; tr = plate([(0, 1.0)] + o + [(0, 5.95)] + [(-x, z) for x, z in reversed(o)], .24, .10, SEA, GO)
join(tr, tile([(-1.98, 2.60), (1.98, 2.60), (2.02, 2.92), (-2.02, 2.92)], 0, 0, CREAM).rot(0, 0, 180).move(0, .135, 0))
for x in (-1.2, 0, 1.2): join(tr, window(.36, .68).rot(0, 0, 180).move(x, .12, 3.88))
join(tr, plate([(-.24, -.34), (.24, -.34), (.80, .16), (.64, .52), (.32, .68), (0, .74), (-.32, .68), (-.64, .52), (-.80, .16)], .12, .05, GO, GO_D, bulge=.12).move(0, .16, 5.12)); m.add(tr.map(lambda v: V((v.x, v.y + 4.12 + .2 * (v.z - 1), v.z))))
m.add(loft([R((0, 5.08, 5.86), .07, col=GO), R((0, 5.10, 6.10), .07), R((0, 5.10, 6.14), .24, col=LAMP), R((0, 5.10, 6.46), .30, col=GO), R((0, 5.10, 6.56), .36), R((0, 5.10, 6.84), 0)], 6, GO, flat=True))
m.add(plate([(0, .45), (.62, .55), (.78, 1.3), (.50, 2.5), (.10, 2.5)], .16, .06, WOOD, GO).rot(0, 0, 90).move(0, 4.05, 0))
# a broken mast with what is left of his flag
m.add(loft([R((-.30, 3.35, 4.6), .20), R((-.50, 3.45, 7.1), .13, col=RAW, zig=.10), R((-.54, 3.47, 7.5), 0)], 6, WOOD)); m.add(beam((-2.15, 3.26, 7.02), (1.15, 3.26, 6.62), .08, WOOD, 5))
sl = plate([(-2.0, 6.98), (1.0, 6.62), (1.12, 5.72), (.74, 5.86), (.50, 5.30), (.06, 5.62), (-.46, 5.08), (-.98, 5.52), (-1.48, 5.14), (-1.82, 6.0)], .06, .03, CREAM)
for z, c in ((6.4, None), (5.84, None)): sl.cut((0, 0, z), (.12, 0, 1))
sl.paint(TEAL, lambda c, n: c.z - .12 * -c.x * .9 < 5.74); m.add(sl.map(lambda v: V((v.x, v.y + 3.24 - .30 * (1 - ((v.z - 6.0) / 1.0) ** 2), v.z)))); m.add(crest(1.0).move(-.45, 2.90, 6.28))
# an anchor on one side, coral and a star on the other
A = lambda y, z: (-2.42, .98 + y, 1.9 + z)
for q in (beam(A(0, .1), A(0, -1.05), .08, STL_D), beam(A(-.32, -.08), A(.32, -.08), .07, STL_D), spike(A(0, -1.0), A(-.55, -.55), .13, 4, segs=2, col=STL), spike(A(0, -1.0), A(.55, -.55), .13, 4, segs=2, col=STL), beam(A(0, .1), (-2.12, .98, 3.4), .04, RAW)): m.add(q)
m.add(coral((2.05, 3.7, 2.0), .9, CORAL).rot(0, 0, 0)); m.add(coral((-1.85, 3.95, 5.0), .7, CORAL_L, 3))
st = [(math.sin(i * pi / 5) * (.42 if i % 2 == 0 else .18), math.cos(i * pi / 5) * (.42 if i % 2 == 0 else .18)) for i in range(10)]; m.add(around(plate(st, .08, .03, CORAL_L, bulge=.08), (1, 0)).move(2.30, 1.0, 3.12))
m.build(ao=.55, light=.08, reach=1.5, origin=SOCK)

m = Model('cannon'); m.add(loft([R((0, .62, 0), .10), R((0, .50, 0), .24), R((0, -.24, 0), .19, col=GO), R((0, -.30, 0), .25), R((0, -.42, 0), .25, col=STL_D), R((0, -.44, 0), .19), R((0, -.62, 0), .25), R((0, -.70, 0), .25)], 8, STL_D)); m.add(tile([(math.cos(i * pi / 4) * .17, math.sin(i * pi / 4) * .17) for i in range(8)], 0, 0, INK).move(0, -.715, 0)); m.build(ao=.3, ground=False)
m = Model('ball'); b = loft([R((0, 0, -.5), .16), R((0, 0, -.34), .40), R((0, 0, 0), .52), R((0, 0, .34), .40), R((0, 0, .5), .16)], 8, C('#34306a', 'satin'), stagger=True); b.zigzag(T, (0, 0, 1), .5, .06, 8, above=None); m.add(b.paint(GO, lambda c, n: abs(c.z) < .12)); m.build(ao=0)

# ------------------------------------------------------------------ 2. a castle tower, torn out with its foundations
m = Model('tower')
tw = loft([R((0, 2.45, .62), 1.96, 1.80, col=STONE_D), R((0, 2.52, 1.5), 1.96, 1.80, col=STONE), R((0, 2.70, 3.7), 1.70, 1.62), R((0, 2.80, 5.0), 1.66, 1.60, col=STONE_L), R((0, 2.84, 5.42), 2.12, 2.04), R((0, 2.88, 5.86), 2.18, 2.10)], 10, STONE, start=0, flat=True)
tw.zigzag((0, 2.72, 4.06), (0, 0, 1), 1.7, .17, 10, above=TEAL, where=lambda c: c.z < 5.0); m.add(clean(tw))
for i in range(8):
    a = (i + .5) * pi / 4; h = .62 + .16 * (i * 5 % 3); b = hull([(x, y, z) for x in (-.40, .40) for y in (-.20, .20) for z in (-.1, h - .16)] + [(-.30, 0, h), (.30, 0, h)], STONE_L); b.paint(CREAM, lambda c, n: n.z > .3)
    m.add(b.rot(0, 0, math.degrees(a) + 90).move(cos(a) * 1.92, 2.88 + sin(a) * 1.84, 5.86))
for i, (x, y, l) in enumerate(((-1.3, 1.6, .40), (.1, 2.2, .34), (1.35, 1.7, .5), (-1.4, 3.0, .5), (1.3, 3.2, .4), (0, 3.8, .46))): m.add(hull([(x - .5, y - .4, .66), (x + .5, y - .3, .66), (x + .3, y + .5, .66), (x - .4, y + .4, .66), (x + .1, y, .66 - l)], STONE_D))
# the gate house he looks out of; above it the drawbridge covers a warm room, and somebody left a teapot there
gh = box((3.36, 1.5, 3.1), (0, 1.14, 2.14), .16, taper=(.92, 1), col=STONE); gh.paint(STONE_D, lambda c, n: c.z < .75); m.add(gh)
m.add(poly([(-1.25, .375, .72), (1.25, .375, .72), (1.28, .375, 2.35), (.80, .375, 3.10), (0, .375, 3.32), (-.80, .375, 3.10), (-1.28, .375, 2.35)], HOLE, (0, -1, 0)))
m.add(tube([(-1.36, .36, .62), (-1.40, .34, 2.36), (-.90, .34, 3.22), (0, .34, 3.48), (.90, .34, 3.22), (1.40, .34, 2.36), (1.36, .36, .62)], .19, 4, STONE_L)); m.add(bar((3.3, .3, .22), (0, .5, 3.72), GO))
m.add(bar((1.72, .5, 1.76), (0, 1.10, 4.62), STONE_L)); m.add(tile([(-.66, 3.90), (.66, 3.90), (.66, 5.0), (.36, 5.34), (-.36, 5.34), (-.66, 5.0)], 0, 0, LAMP).move(0, .835, 0))
m.add(tile([(-.34, 3.92), (.30, 3.92), (.36, 4.16), (.56, 4.42), (.46, 4.44), (.30, 4.30), (.20, 4.46), (.05, 4.50), (.02, 4.58), (-.06, 4.58), (-.08, 4.50), (-.24, 4.46), (-.34, 4.32), (-.54, 4.38), (-.52, 4.12), (-.40, 4.10)], 0, 0, VIO_D).move(0, .82, 0))
for x, y, z, to in ((-1.74, 2.7, 3.2, (-1, 0)), (1.76, 2.7, 2.9, (1, 0)), (.0, 4.34, 3.1, (0, 1))): m.add(around(window(.13, .52), to).move(x, y, z))
# a little side turret under a pointed roof, and his flag
m.add(loft([R((1.72, 2.5, 3.35), 0, col=STONE_D), R((1.86, 2.5, 4.15), .60, col=STONE_L), R((1.90, 2.5, 5.60), .56, col=GO), R((1.90, 2.5, 5.66), .78), R((1.90, 2.5, 5.76), .78, col=TEAL), R((1.96, 2.52, 6.7), .32), R((2.06, 2.56, 7.6), 0)], 7, STONE_L, flat=True)); m.add(gem(.13, .24, 5, col=GO).move(2.06, 2.56, 7.66)); m.add(around(window(.13, .30), (.5, -1)).move(2.15, 1.98, 4.95))
m.add(beam((-1.0, 3.3, 5.8), (-1.15, 3.35, 8.0), .07, GO, 5)); fl = plate([(0, 0), (1.75, .16), (1.35, .56), (1.80, .98), (0, 1.0)], .06, .03, TEAL, CREAM).cut((.9, 0, 0), (1, 0, 0)).map(lambda v: V((v.x, v.y + .16 * math.sin(v.x * 3.2), v.z))); m.add(fl.move(-1.10, 3.35, 6.92)); m.add(crest(.62).move(-.55, 3.30, 7.42))
m.add(coral((-1.55, 1.5, 3.5), .8, CORAL)); m.add(coral((1.65, 3.4, 1.6), 1.0, CORAL_L, 3))
m.build(ao=.55, light=.08, reach=1.5, origin=SOCK)

m = Model('bridge')                                                             # one of three pieces; hinge at the bottom edge, its underside looks forward when it is closed
m.add(plate([(-.98, 0), (.98, 0), (.98, 2.1), (-.98, 2.1)], .18, .07, WOOD, GO))
for x in (-.60, 0, .60): m.add(tile([(x - .22, .16), (x + .22, .16), (x + .22, 1.94), (x - .22, 1.94)], 0, 0, RAW if x else '#eab877').move(0, -.10, 0))
for z in (.45, 1.65): m.add(bar((1.9, .26, .16), (0, 0, z), GO_D))
m.build(ao=.3, ground=False)
m = Model('arrow'); m.add(beam((0, .95, 0), (0, -.75, 0), .05, RAW)); m.add(spike((0, -.70, 0), (0, -1.15, 0), .17, 4, segs=1, col=GO))
for a in (0, 120, 240): m.add(plate([(0, 0), (.24, .12), (.24, .52), (0, .40)], .03, .012, TEAL).rot(-90, 0, 0).rot(0, a, 0).move(0, .42, 0))
m.build(ao=0)

# ------------------------------------------------------------------ 3. a treasure chest: hinge above his head, its mouth behind him
m = Model('chest')
bx = hull([(s * x, y, z) for s in (1, -1) for x, y, z in ((1.62, .60, .72), (1.62, 3.45, .72), (1.80, .42, 1.2), (1.80, 3.70, 1.2), (1.96, .40, 3.24), (1.96, 3.86, 3.24))], VIO); bx.paint(VIO_D, lambda c, n: c.z < 1.0 and n.z < .3); m.add(bx)
for z, w, y0, y1 in ((3.14, 2.02, .33, 3.94), (1.14, 1.86, .34, 3.76)):
    for c, d in (((0, y0, z), (2 * w + .2, .16, .26)), ((0, y1, z), (2 * w + .2, .16, .26)), ((-w, (y0 + y1) / 2, z), (.16, y1 - y0, .26)), ((w, (y0 + y1) / 2, z), (.16, y1 - y0, .26))): m.add(bar(d, c, GO))
for x, y in ((-1.9, .42), (1.9, .42), (-1.9, 3.8), (1.9, 3.8), (-1.98, 2.1), (1.98, 2.1), (-.98, 3.84), (.98, 3.84)): m.add(bar((.34, .34, 2.0), (x * .985, y, 2.15), GO if abs(y - 2.1) > 1 and abs(x) > 1.5 else GO_D))
for x, y in ((-1.5, .75), (1.5, .75), (-1.5, 3.3), (1.5, 3.3)): m.add(loft([R((x, y, .92), .34), R((x, y, .52), .22), R((x, y, .40), .30)], 5, GO, flat=True))
m.add(poly([(math.cos(i * pi / 6) * (1.30 if i % 2 else 1.12), .385, 1.9 + math.sin(i * pi / 6) * (1.14 if i % 2 else .98)) for i in range(12)], RAW, (0, -1, 0))); m.add(poly([(math.cos(i * pi / 6 + .1) * (1.12 if i % 2 else 1.0), .37, 1.9 + math.sin(i * pi / 6 + .1) * (1.0 if i % 2 else .86)) for i in range(12)], HOLE, (0, -1, 0)))
hp = blob((1.72, 1.52, .72), (0, 2.12, 3.12), 2, .22, 16, 5, GO); hp.cut((0, 0, 3.1), (0, 0, 1), keep='pos'); hp.paint(C('#ffe27a', 'glow'), lambda c, n: n.z > .93); m.add(hp)
def coin(): g = plate([(cos(i * pi / 4 + .39) * .46, sin(i * pi / 4 + .39) * .46) for i in range(8)], .16, .07, GO, GO_D); mk = [(-.12, -.20), (.12, -.20), (.20, .02), (.10, .22), (.02, .04), (-.02, .04), (-.10, .22), (-.20, .02)]; return join(g, tile(mk, 0, 0, C('#fff0a8', 'gold')).move(0, -.09, 0), tile(mk, 0, 0, C('#fff0a8', 'gold')).rot(0, 0, 180).move(0, .09, 0))
for x, y, z, a, b in ((-1.1, 3.1, 3.62, 62, 20), (.5, 3.3, 3.60, 40, -30), (1.25, 1.5, 3.62, 70, 70), (-.3, 1.0, 3.70, 28, 10)): m.add(coin().scale(.8).rot(a, 0, b).move(x, y, z))
for x, y, z, r, c in ((-.45, 2.9, 3.82, .26, CORAL), (1.0, 2.5, 3.78, .30, C('#3fe0d0', 'gem')), (-1.2, 1.7, 3.70, .24, VIO_L)): m.add(gem(r, None, 6, col=c).rot(20, 14, 0).move(x, y, z))
def fang(x, y, z, k, up=1): return hull([(x - .20 * k, y - .10, z), (x + .20 * k, y - .10, z), (x - .20 * k, y + .10, z), (x + .20 * k, y + .10, z), (x, y + .03, z + .52 * k * up)], CREAM)
for i, x in enumerate((-1.62, -.98, -.32, .32, .98, 1.62)): m.add(fang(x, 3.86, 3.24, 1.1 if i in (1, 4) else .85))
m.add(plate([(-.42, .40), (.42, .40), (.50, -.06), (.24, -.46), (0, -.60), (-.24, -.46), (-.50, -.06)], .22, .08, GO, GO_D).move(0, 3.98, 2.74)); m.add(tile([(-.10, .06), (-.13, .20), (0, .28), (.13, .20), (.10, .06), (.16, -.24), (-.16, -.24)], 0, 0, HOLE).rot(0, 0, 180).move(0, 4.10, 2.72))
m.add(coral((1.72, .72, 3.2), .8, CORAL_L, 5)); m.build(ao=.55, light=.08, reach=1.4, origin=SOCK)

m = Model('lid'); HINGE = (0, .42, 3.28); PRO = [(.0, .0), (.05, .74), (.70, 1.36), (1.72, 1.58), (2.72, 1.34), (3.38, .72), (3.46, .0)]
ld = hull([(s * 2.0, y, z) for s in (1, -1) for y, z in PRO], VIO_L); ld.paint(VIO, lambda c, n: abs(n.x) > .9 or n.y < -.5); ld.paint(HOLE, lambda c, n: n.z < -.9); m.add(ld)
for x0, x1, k in ((-2.07, -1.70, 1.045), (-.24, .24, 1.04), (1.70, 2.07, 1.045)): m.add(hull([(x, 1.73 + (y - 1.73) * k, z * k - (.02 if z == 0 else 0)) for x in (x0, x1) for y, z in PRO], GO))
m.add(bar((4.12, .18, .24), (0, 3.50, .10), GO))
for i, x in enumerate((-1.30, -.65, 0, .65, 1.30)): m.add(fang(x, 3.46, .02, 1.05 if i in (0, 2, 4) else .8, -1))
for s in (1, -1):                                                               # the chest looks at whoever stands behind him
    e = [(-.40, -.10), (.0, -.26), (.40, -.06), (.36, .16), (-.06, .22), (-.40, .30)]; g = join(plate([(x * 1.22, z * 1.32) for x, z in e], .12, .05, VIO_D, GO), tile(e, 0, 0, C('#7dffe9', 'glow')).move(0, -.075, 0), tile([(-.10, -.18), (.10, -.18), (.08, .16), (-.08, .18)], 0, 0, HOLE).move(-.04, -.085, 0))
    m.add((g if s > 0 else flip(g)).rot(-44, 0, 0).rot(0, 0, 180).move(s * .95, 3.12, 1.08))
m.build(ao=.4, light=.08, reach=1.2, ground=False).location = HINGE
m = Model('coin'); m.add(coin()); m.build(ao=0)

# ------------------------------------------------------------------ and what fits him in the end
m = Model('teapot')
pt = loft([R((0, 0, 0), .78), R((0, 0, .14), .66), R((0, 0, .50), 1.24), R((0, 0, 1.10), 1.50), R((0, 0, 1.70), 1.30), R((0, 0, 2.05), 1.04, col=GO), R((0, 0, 2.18), 1.10), R((0, 0, 2.20), .96, col=HOLE), R((0, 0, 1.95), .90)], 12, CREAM, flat=True); pt.zigzag((0, 0, 1.16), (0, 0, 1), 1.5, .16, 12, below=TEAL); m.add(clean(pt))
m.add(loft([R((-1.25, 0, .95), .34, .30, col=TEAL), R((-1.90, 0, 1.25), .24, .22, col=CREAM), R((-2.15, 0, 1.85), .17, .16), R((-2.42, 0, 2.12), .22, .18, col=GO), R((-2.50, 0, 2.18), .16, .13)], 7, CREAM, side=(0, 1, 0)))
m.add(tube([(1.15, 0, 1.75), (1.85, 0, 1.95), (2.20, 0, 1.45), (1.95, 0, .85), (1.38, 0, .72)], [.12, .16, .17, .15, .12], 6, GO)); m.add(tile([(0, -.24), (.24, .02), (.25, .18), (.14, .25), (0, .16), (-.14, .25), (-.25, .18), (-.24, .02)], 0, 0, C('#ff5f86', 'satin')).scale(1.2).rot(20, 0, 0).move(0, -1.42, 1.52))
m.build(ao=.4, light=.08, ground=False)
m = Model('potlid'); m.add(loft([R((0, 0, 0), 1.06, col=GO), R((0, 0, .10), 1.10, col=CREAM), R((0, 0, .34), .66), R((0, 0, .44), .20, col=TEAL), R((0, 0, .58), .28), R((0, 0, .76), 0)], 12, CREAM, flat=True)); m.build(ao=.3, ground=False)
export('b_pinchalot_houses', clips=False)
