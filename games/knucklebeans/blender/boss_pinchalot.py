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
B = [('root', None, T, (0, 0, .5)), ('base', 'root', (0, .1, 1.5), (0, .1, 2.0)), ('body', 'base', (0, -.2, 1.6), (0, -.2, 2.3)), ('stalks', 'body', (0, -1.25, 2.5), (0, -1.25, 3.1)),
     ('stalkL', 'stalks', STK, EYE), ('eyeL', 'stalkL', EYE, (.5, -1.9, 3.74)), ('lidL', 'eyeL', EYE, (.5, -1.9, 3.9)), ('pupL', 'eyeL', (.5, -1.82, 3.74), (.5, -2.1, 3.74)),
     ('helm', 'stalks', HELM, (0, -1.36, 5.0)), ('visor', 'helm', (0, -1.40, 4.46), (0, -2.1, 4.40)), ('plume', 'helm', (0, -1.24, 5.02), (0, -.5, 5.8)),
     ('mouL', 'body', (.08, -1.80, 1.98), (1.0, -1.9, 2.1)), ('jaw', 'body', (0, -1.35, 1.66), (0, -1.85, 1.52)), ('blush', 'body', (0, -1.60, 2.05), (0, -1.9, 2.05)), ('antL', 'body', (.70, -1.52, 2.34), (1.7, -2.3, 3.6)),
     ('barma', 'body', BIG[0], BIG[1]), ('barmb', 'barma', BIG[1], BIG[2]), ('bclaw', 'barmb', BIG[2], tuple(V(BIG[2]) + BIG_TO)), ('bthumb', 'bclaw', tuple(V(BIG[2]) + BIG_TO * 1.8), tuple(V(BIG[2]) + BIG_TO * 2.9)),
     ('sarma', 'body', QCK[0], QCK[1]), ('sarmb', 'sarma', QCK[1], QCK[2]), ('sclaw', 'sarmb', QCK[2], tuple(V(QCK[2]) + QCK_TO)), ('sthumb', 'sclaw', tuple(V(QCK[2]) + QCK_TO * .62), tuple(V(QCK[2]) + QCK_TO * 1.2)),
     ('shell', 'base', (0, .75, 1.7), (0, .75, 2.6)), ('tail1', 'body', (0, .55, 1.80), (0, 1.25, 1.86)), ('tail2', 'tail1', (0, 1.25, 1.86), (-.18, 1.90, 1.66)), ('tail3', 'tail2', (-.18, 1.90, 1.66), (-.85, 2.10, 1.10)),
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
# ------------------------------------------------------------------ clips. base = he and his house, body = he alone. The feet are planted by IK, and in many clips the claws too:
# (x, y, z) of the wrist from its place in the model, then how the claw is turned: (62, 0, 0) = the lance points straight ahead
FT = ('footaL', 'footaR', 'footbL', 'footbR'); LEGS = ('legaL', 'legaR', 'legbL', 'legbR')
def plus(f, o): return lambda t: tuple(p + q for p, q in zip(f(t), tuple(o) + (0,) * (6 - len(o))))
def put(x=0, ya=0, yb=-.5, z=0): return {f: (lambda q: lambda t: q)(((-x if 'L' in f else x), yb if 'b' in f[4] else ya, z)) for f in FT}
def gait(v, dur, duty=.6, lift=.35, x=0, yb=-.5, ya=0, ph=(0, .5, .5, 0)): return {f: plus(stride(v, dur, duty, lift, q, 0, 18, 8), (-x if 'L' in f else x, yb if 'b' in f[4] else ya, 0)) for f, q in zip(FT, ph)}
def blend(a, b, t0, t1, k=.1):
    """b instead of a from t0 to t1"""
    def one(f, g):
        def h(t):
            w = smooth((t - t0) / k) * smooth((t1 - t) / k)
            if w <= 0: return f(t)
            p, q = kb_pad(f(t)), kb_pad(g(t)); return tuple(i + (j - i) * w for i, j in zip(p, q))
        return h
    return {f: one(a[f], b[f]) for f in a}
def kb_pad(v): return tuple(v) + (0, 0, 0, 0, 0, 0, 1)[len(v):]
def steps(dur, lift=.3, x=0, yb=-.5, ya=0): return gait(0, dur, .5, lift, x, yb, ya)
def loose(feet, t0, t1, k=.12):
    """the legs belong to nobody from t0 to t1 (their keys count)"""
    return {f: (lambda g: lambda t: kb_pad(g(t))[:6] + (kb_pad(g(t))[6] * (1 - smooth((t - t0) / k) * smooth((t1 - t) / k)),))(g) for f, g in feet.items()}
def paddle(t0, t1, hz=2.6, amp=34, up=-30):
    """add= for legs that kick in the air"""
    def f(t, b, r, l, s):
        if b in LEGS and t0 < t < t1: w = smooth((t - t0) / .15) * smooth((t1 - t) / .15); i = LEGS.index(b); m = 1 if b[-1] == 'L' else -1; r = (r[0] + w * amp * sin(t * hz * 2 * pi + i * 1.7), r[1] + w * m * up, r[2]); return r, l, s
    return f
def shiver(names, amp, hz, t0=0, t1=99):
    def f(t, b, r, l, s):
        if b in names and t0 < t < t1: k = names.index(b); return (r[0] + amp * sin(t * hz * 2 * pi + k), r[1], r[2] + amp * cos(t * hz * 2 * pi * 1.13 + k * 2)), l, s
    return f
def twice(*fs):
    def f(t, b, r, l, s):
        for g in fs: q = g(t, b, r, l, s); r, l, s = q if q else (r, l, s)
        return r, l, s
    return f
FREE, UPB = (0, 0, 0, 0, 0, 0, 0), (0, .15, .2, -8, 0, 0, 1)
LANCE, RAISED, SMASH, DOWN = (.80, -.42, -.36, 62, 0, 6, 1), (.45, 1.15, 1.35, -58, 0, 10, 1), (.95, -.40, -.75, 92, 0, 6, 1), (.2, .1, -.9, 70, 0, 25, 1)
TOWEL, BEHIND = (1.10, -.25, -.62, -22, 78, 12, 1), (-.10, 2.75, .30, -30, 0, -168, 1)                # the big claw hides his front, the small one tries to hide the rest
WIDE = {'lidL': (-46, 0, 0), 'lidR': (-46, 0, 0), 'pupL': {'s': .66}, 'pupR': {'s': .66}}
PROUD = {'lidL': (10, 0, 0), 'lidR': (10, 0, 0), 'pupL': {'s': 1}, 'pupR': {'s': 1}}
SHUT = {'lidL': (62, 0, 0), 'lidR': (62, 0, 0)}
def eyes(d, t, ease='auto'): return (t, d, ease)
def mous(a, t, ease='auto'): return (t, {'mouL': (0, -a, 0), 'mouR': (0, a, 0)}, ease)
def look(t, x, z, ease='auto', **k): return (t, {'stalks': (x, 0, z), **k}, ease)

# in his house: a proud, heavy walk, and he likes his moustache
rig.act('idle', 3.2, [(0, {'base': {'l': T, 'r': T}, 'shell': T, 'stalks': T, 'helm': T}), (.8, {'base': {'l': (0, 0, -.09)}, 'shell': (0, 1.2, 0), 'stalks': (0, 0, 13)}), (1.6, {'base': {'l': T}, 'shell': T, 'helm': (0, 4, 0)}), (1.7, {'stalks': (4, 0, 6)}), (2.4, {'base': {'l': (0, 0, -.09)}, 'shell': (0, -1.2, 0), 'stalks': (-3, 0, -14)}),
    (0, {'mouL': T, 'jaw': T}), (1.25, {'mouL': T}), (1.45, {'mouL': (0, -24, 0)}), (1.6, {'mouL': (0, 6, 0)}), (1.8, {'mouL': (0, -26, 0)}), (1.95, {'mouL': (0, 6, 0)}), (2.15, {'mouL': (0, -14, 0)}), (2.5, {'mouL': T}), (0, {'barma': T}), (1.0, {'barma': (-4, 0, 0)}), (2.2, {'barma': (3, 0, 0)}),
    (0, {'lidL': (4, 0, 0), 'lidR': (4, 0, 0)}), (2.86, {'lidL': (4, 0, 0), 'lidR': (4, 0, 0)}), (2.96, SHUT), (3.06, {'lidL': (4, 0, 0), 'lidR': (4, 0, 0)})], loop=True,
    feet={**put(), 'sclaw': path([(0, FREE), (.7, FREE), (1.2, (.73, .32, .36, 0, 0, -95, 1)), (1.45, (.68, .28, .52, 0, 0, -88, 1)), (1.65, (.76, .34, .34, 0, 0, -98, 1)), (1.9, (.68, .28, .52, 0, 0, -88, 1)), (2.2, (.74, .32, .40, 0, 0, -95, 1)), (2.7, FREE), (3.2, FREE)])})
MV = .84
rig.act('move', MV, [(0, {'base': {'l': (0, 0, -.02), 'r': (3, 3.5, 2)}, 'shell': (0, -4, 0), 'stalks': (0, 0, -3), 'helm': (0, -4, 0)}), (MV / 4, {'base': {'l': (0, 0, .10)}, 'stalks': {'r': (3, 0, 0)}}), (MV / 2, {'base': {'l': (0, 0, -.02), 'r': (3, -3.5, -2)}, 'shell': (0, 4, 0), 'stalks': (0, 0, 3), 'helm': (0, 4, 0)}), (MV * .75, {'base': {'l': (0, 0, .10)}, 'stalks': {'r': (3, 0, 0)}}),
    (0, {'barma': (-7, 0, 0), 'sarma': (16, 0, 0), 'mouL': (0, -6, 0), 'mouR': (0, 6, 0)}), (MV / 2, {'barma': (7, 0, 0), 'sarma': (-20, 0, 0), 'mouL': (0, 5, 0), 'mouR': (0, -5, 0)})], loop=True, drag={'shell': .07, 'helm': .1, 'mouL': .05, 'mouR': .05}, feet=gait(2.7, MV, .62, .42))
rig.act('stun', 1.6, [(0, {'base': {'l': (0, 0, -.55), 'r': (6, 5, 0)}, 'stalks': (10, 16, 0), 'stalkL': (0, 0, 0), 'helm': (0, 14, 0)}), (.4, {'stalks': (24, 0, 0)}), (.8, {'base': {'l': (0, 0, -.50), 'r': (6, -5, 0)}, 'stalks': (10, -16, 0), 'helm': (0, -14, 0)}), (1.2, {'stalks': (-6, 0, 0)}), (0, {'lidL': (34, 0, 0), 'lidR': (18, 0, 0), 'mouL': (0, 22, 0), 'mouR': (0, -22, 0), 'jaw': (14, 0, 0)}), (.8, {'lidL': (18, 0, 0), 'lidR': (34, 0, 0)}),
    (0, {'pupL': {'l': (.10, 0, .02)}, 'pupR': {'l': (.10, 0, -.02)}}), (.4, {'pupL': {'l': (0, 0, .10)}, 'pupR': {'l': (0, 0, -.1)}}), (.8, {'pupL': {'l': (-.10, 0, 0)}, 'pupR': {'l': (-.10, 0, 0)}}), (1.2, {'pupL': {'l': (0, 0, -.10)}, 'pupR': {'l': (0, 0, .1)}})], loop=True,
    feet={**put(-.25, .1), 'bclaw': wave([(0, DOWN), (.5, (.15, .1, -.98, 74, 0, 28, 1))], 1.6), 'sclaw': wave([(0, (.1, .2, -.9, 62, 0, -20, 1)), (.5, (.1, .2, -.98, 66, 0, -26, 1))], 1.6)})

# without a house: tiptoe, tiny steps, blushing
RN = .34
rig.act('nude_run', RN, [(0, {'base': {'l': (0, 0, .30), 'r': (9, 5, 3)}, 'tail1': (-14, 0, 13), 'stalks': (-16, 0, -8), 'helm': (-8, -9, 0)}), (RN / 4, {'base': {'l': (0, 0, .44)}}), (RN / 2, {'base': {'l': (0, 0, .30), 'r': (9, -5, -3)}, 'tail1': (-14, 0, -13), 'stalks': (-16, 0, 8), 'helm': (-8, 9, 0)}), (RN * .75, {'base': {'l': (0, 0, .44)}}), (0, {**WIDE, 'mouL': (0, 16, 0), 'mouR': (0, -16, 0), 'jaw': (20, 0, 0)})], loop=True,
    feet={**gait(4.6, RN, .5, .42, .75, -.45, .35), 'bclaw': wave([(0, TOWEL), (.5, (1.10, -.25, -.50, -22, 82, 12, 1))], RN), 'sclaw': wave([(0, BEHIND), (.5, (.05, 2.70, .40, -30, 0, -160, 1))], RN)})
rig.act('nude_idle', 1.4, [(0, {'base': {'l': (0, 0, .06), 'r': (4, 0, 0)}, 'stalks': (-8, 0, 34), 'helm': (0, 6, 0), 'tail1': (-8, 0, 9)}), (.35, {'stalks': (-8, 0, 36)}), (.7, {'base': {'l': (0, 0, .16), 'r': (4, 0, 0)}, 'stalks': (-8, 0, -34), 'helm': (0, -6, 0), 'tail1': (-8, 0, -9)}), (1.05, {'stalks': (-8, 0, -36)}), (0, {**WIDE, 'mouL': (0, 18, 0), 'mouR': (0, -18, 0)})], loop=True, add=shiver(['base', 'tail2'], 1.2, 11),
    feet={**put(1.05, .35, -.35), 'bclaw': (lambda t: TOWEL), 'sclaw': (lambda t: BEHIND)})
BR = .5
rig.act('bare_idle', .84, [(0, {'base': {'l': (0, 0, -.22), 'r': (6, 0, 4)}, 'stalks': (4, 0, -4)}), (.21, {'base': {'l': (0, 0, .10)}}), (.42, {'base': {'l': (0, 0, -.22), 'r': (6, 0, -4)}, 'stalks': (4, 0, 4)}), (.63, {'base': {'l': (0, 0, .10)}}), (0, {'lidL': (22, 16, 0), 'lidR': (22, -16, 0), 'mouL': (0, -26, 0), 'mouR': (0, 26, 0), 'tail1': (12, 0, 8)}), (.42, {'tail1': (12, 0, -8)})], loop=True,
    feet={**put(-.2, .05, -.35), 'bclaw': wave([(0, (.35, .10, .35, -4, 0, 4, 1)), (.5, (.45, -.25, .15, 8, 0, 8, 1))], .84), 'sclaw': wave([(0, (-.25, -.10, .55, -14, 0, 0, 1)), (.5, (-.10, .25, .75, -24, 0, 0, 1))], .84)})
rig.act('bare_move', BR, [(0, {'base': {'l': (0, 0, -.12), 'r': (11, 5, 3)}, 'stalks': (-4, 0, -3), 'helm': (0, -5, 0), 'tail1': (6, 0, 12)}), (BR / 4, {'base': {'l': (0, 0, .08)}}), (BR / 2, {'base': {'l': (0, 0, -.12), 'r': (11, -5, -3)}, 'stalks': (-4, 0, 3), 'helm': (0, 5, 0), 'tail1': (6, 0, -12)}), (BR * .75, {'base': {'l': (0, 0, .08)}}), (0, {'lidL': (22, 16, 0), 'lidR': (22, -16, 0), 'mouL': (0, -24, 0), 'mouR': (0, 24, 0)})], loop=True,
    feet={**gait(4.4, BR, .56, .5, -.1, -.35), 'bclaw': wave([(0, (.35, .10, .35, -4, 0, 4, 1)), (.5, (.40, -.20, .20, 4, 0, 8, 1))], BR), 'sclaw': wave([(0, (-.25, -.20, .55, -10, 0, 0, 1)), (.5, (-.15, .15, .65, -20, 0, 0, 1))], BR)})

# the lance: visor shut, he paws the ground, runs - and it sticks
def rush(t0, t1, back): return blend(blend(put(), {f: plus(g, (0, .35 if f != 'footaR' else 0)) for f, g in put().items()}, 0, t0 + .05, .3), gait(9, .17, .5, .5), t0, t1, .05)
sk = {f: plus(g, (0, -.5 if 'a' in f[4] else -.2)) for f, g in put().items()}
rig.act('lance', 3.2, [(0, {'base': {'l': T, 'r': T}, 'visor': (-40, 0, 0), 'stalks': T}), (.12, {'visor': (-78, 0, 0)}), (.30, {'visor': (0, 0, 0)}, 'in'), (.42, {'base': {'l': (0, .55, -.30), 'r': (7, 0, 0)}, 'stalks': (-6, 0, 0), 'helm': (6, 0, 0)}), (.92, {'base': {'l': (0, .70, -.36), 'r': (9, 0, 0)}, 'stalks': (-8, 0, 0)}), (1.02, {'base': {'l': (0, -.35, -.10), 'r': (15, 0, 0)}, 'stalks': (-30, 0, 0), 'helm': (-14, 0, 0)}, 'out'), (1.52, {'base': {'l': (0, -.35, -.05), 'r': (13, 0, 0)}, 'stalks': (-30, 0, 0)}),
    (1.66, {'base': {'l': (0, .45, -.25), 'r': (-7, 0, 0)}, 'stalks': (30, 0, 0), 'helm': (18, 0, 0)}), (1.84, {'base': {'l': (0, -.10, -.42), 'r': (15, 0, 0)}, 'stalks': (4, 0, 0)}), (2.05, {'base': {'l': (0, .20, -.30), 'r': (9, 0, 0)}}), (2.2, {'base': {'l': (0, -.05, -.40), 'r': (14, 0, 0)}}), (2.4, {'base': {'l': (0, .28, -.26), 'r': (7, 0, 0)}}), (2.52, {'base': {'l': (0, -.05, -.40), 'r': (14, 0, 0)}}), (2.78, {'base': {'l': (0, .45, -.10), 'r': (-7, 0, 0)}, 'visor': T, 'stalks': (-14, 0, 0)}), (2.95, {'visor': (-64, 0, 0)}), (3.2, {'base': {'l': T, 'r': T}, 'visor': (-40, 0, 0), 'stalks': T, 'helm': T}),
    (0, PROUD), (1.7, PROUD), (1.85, WIDE), (2.7, WIDE), (3.2, PROUD)],
    feet={**blend(rush(.98, 1.56, 0), sk, 1.56, 3.0, .12), 'bclaw': path([(0, FREE), (.12, (0, .2, .3, -20, 0, 0, 1)), (.42, (LANCE[0], .25, *LANCE[2:])), (.95, (LANCE[0], .45, *LANCE[2:])), (1.03, (LANCE[0], -.75, *LANCE[2:])), (1.55, (LANCE[0], -.70, *LANCE[2:])), (1.72, (.85, -.55, -.62, 84, 0, 6, 1)), (2.05, (.85, -.42, -.55, 80, 0, 4, 1)), (2.2, (.85, -.55, -.62, 84, 0, 6, 1)), (2.4, (.85, -.38, -.52, 78, 0, 4, 1)), (2.52, (.85, -.55, -.62, 84, 0, 6, 1)), (2.76, (.5, .6, .4, 10, 0, 0, 1)), (3.2, FREE)]),
        'sclaw': path([(0, FREE), (.42, (.3, 1.1, -.1, 10, 0, -30, 1)), (1.55, (.3, 1.1, -.1, 10, 0, -30, 1)), (1.8, (-.3, -.3, -.2, 40, 0, -20, 1)), (2.7, (-.3, -.3, -.2, 40, 0, -20, 1)), (3.2, FREE)])})
# jab, jab with the small claw - then the big one from above
rig.act('jabs', 2.9, [(0, {'base': {'l': T, 'r': T}, 'body': T, 'stalks': T}), (.45, {'base': {'l': (0, .25, -.15), 'r': (-3, 0, 0)}, 'body': (0, 0, -20), 'stalks': (0, 0, 18)}), (.68, {'base': {'l': (0, .28, -.16)}, 'body': (0, 0, -22)}), (.74, {'base': {'l': (0, -.35, -.15), 'r': (5, 0, 0)}, 'body': (0, 0, 14), 'stalks': (0, 0, -10)}, 'out'), (.88, {'body': (0, 0, -10)}), (.99, {'body': (0, 0, -12)}), (1.05, {'base': {'l': (0, -.55, -.15)}, 'body': (0, 0, 16)}, 'out'), (1.25, {'body': (0, 0, 0)}), (1.55, {'base': {'l': (0, .40, .22), 'r': (-13, 0, 0)}, 'body': (0, -6, -12), 'stalks': (12, 0, 8)}), (1.66, {'base': {'l': (0, .42, .24), 'r': (-14, 0, 0)}}), (1.75, {'base': {'l': (0, -.60, -.48), 'r': (18, 0, 0)}, 'body': (0, 0, 6), 'stalks': (-14, 0, 0)}, 'in'),
    (2.0, {'base': {'l': (0, -.35, -.36), 'r': (12, 0, 0)}}), (2.12, {'base': {'l': (0, -.60, -.46), 'r': (17, 0, 0)}}), (2.3, {'base': {'l': (0, -.25, -.30), 'r': (9, 0, 0)}}), (2.42, {'base': {'l': (0, -.58, -.45), 'r': (16, 0, 0)}}), (2.62, {'base': {'l': (0, .25, 0), 'r': (-6, 0, 0)}, 'stalks': (6, 0, 0)}), (2.9, {'base': {'l': T, 'r': T}, 'body': T, 'stalks': T}), (0, PROUD), (.4, {'lidL': (24, 14, 0), 'lidR': (24, -14, 0)}), (1.7, {'lidL': (24, 14, 0), 'lidR': (24, -14, 0)}), (1.9, WIDE), (2.5, WIDE), (2.9, PROUD)],
    feet={**put(), 'sclaw': path([(0, FREE), (.40, (.28, 1.12, .22, -10, 0, -20, 1)), (.67, (.30, 1.20, .24, -10, 0, -20, 1)), (.74, (-.62, -.80, -.05, 22, 0, 0, 1), 'out'), (.88, (0, .55, .1, 0, 0, -10, 1)), (.98, (0, .60, .1, 0, 0, -10, 1)), (1.05, (-.70, -1.0, .05, 20, 0, 6, 1), 'out'), (1.5, (.2, .7, -.2, 0, 0, -10, 1)), (2.5, (.2, .3, -.3, 10, 0, -10, 1)), (2.9, FREE)]),
        'bclaw': path([(0, FREE), (.9, (0, .3, .2, -14, 0, 0, 1)), (1.45, RAISED), (1.66, (.45, 1.25, 1.42, -66, 0, 12, 1)), (1.75, (.95, -.95, -.70, 92, 0, 6, 1), 'in'), (2.0, (.95, -.80, -.62, 86, 0, 6, 1)), (2.12, (.95, -.95, -.70, 92, 0, 6, 1)), (2.3, (.95, -.75, -.58, 84, 0, 6, 1)), (2.42, (.95, -.95, -.70, 92, 0, 6, 1)), (2.62, (.5, .5, .6, 0, 0, 0, 1)), (2.9, FREE)])})

# the galleon: he shows his flank, ducks, fires - and the guns throw him over (the roll itself comes from the game, it depends on the side)
rig.act('broadside', 5.4, [(0, {'base': {'l': T}, 'stalks': T, 'visor': (-40, 0, 0)}), (.6, {'base': {'l': (0, 0, -.32)}, 'stalks': {'r': (6, 0, 0), 'l': (0, 0, -.25)}}), (1.2, {'base': {'l': (0, 0, -.40)}, 'stalks': {'r': (10, 0, 0), 'l': (0, .1, -.55)}, 'visor': (0, 0, 0)}), (2.80, {'base': {'l': (0, 0, -.40)}, 'stalks': {'r': (10, 0, 0), 'l': (0, .1, -.55)}}), (2.98, {'base': {'l': (0, 0, .35)}, 'stalks': {'r': (-12, 0, 0), 'l': (0, 0, .1)}, 'visor': (-80, 0, 0)}), (3.4, {'base': {'l': (0, 0, .30)}, 'stalks': {'r': (-10, 14, 0), 'l': T}}), (3.8, {'stalks': (-10, -14, 0)}), (4.2, {'stalks': (-10, 14, 0)}), (4.6, {'base': {'l': (0, 0, .25)}, 'stalks': (-6, 0, 0)}), (4.95, {'base': {'l': (0, 0, -.30)}}), (5.4, {'base': {'l': T}, 'stalks': T, 'visor': (-40, 0, 0)}),
    (0, PROUD), (1.0, SHUT), (2.8, SHUT), (2.95, WIDE), (4.8, WIDE), (5.4, PROUD), *[k for s0 in (1.55, 1.70, 1.85, 2.45, 2.60) for k in ((s0 - .03, {'shell': (0, 0, 0)}), (s0 + .04, {'shell': (3, 0, 0)}), (s0 + .13, {'shell': (0, 0, 0)}))]], add=paddle(2.95, 4.75, 2.8, 36, -24),
    feet={**loose(blend(put(), steps(.3, .35), 0, .72), 2.86, 4.82), 'bclaw': path([(0, FREE), (.9, FREE), (1.3, (.9, .1, .3, 10, 34, 20, 1)), (2.8, (.9, .1, .3, 10, 34, 20, 1)), (3.0, (-.3, .3, .9, -30, -30, 0, 1)), (3.3, (-.2, 0, .5, 0, -20, 0, 1)), (3.7, (-.3, .3, .9, -30, -30, 0, 1)), (4.1, (-.2, 0, .5, 0, -20, 0, 1)), (4.6, (-.3, .3, .7, -20, -20, 0, 1)), (5.4, FREE)]),
        'sclaw': path([(0, FREE), (.9, FREE), (1.3, (-.5, .6, .9, 0, 0, -70, 1)), (2.8, (-.5, .6, .9, 0, 0, -70, 1)), (3.0, (.3, .3, .9, -40, 0, 30, 1)), (3.4, (.3, .3, .5, 0, 0, 30, 1)), (3.8, (.3, .3, .9, -40, 0, 30, 1)), (4.2, (.3, .3, .5, 0, 0, 30, 1)), (4.6, (.3, .3, .9, -40, 0, 30, 1)), (5.4, FREE)])})

# the tower: "Fire!" and arrows fall in every second field
rig.act('arrows', 4.9, [(0, {'base': {'l': T, 'r': T}, 'stalks': T}), (.32, {'base': {'l': (0, .1, .12), 'r': (-5, 0, 0)}, 'stalks': (-14, 0, 0)}), (.50, {'base': {'l': (0, -.1, -.42), 'r': (6, 0, 0)}, 'stalks': (4, 0, 0)}, 'in'), *[k for i in range(3) for k in ((.62 + .92 * i, {'base': {'l': (0, 0, .10), 'r': (-4, 0, 0)}}), (.86 + .92 * i, {'base': {'l': (0, 0, -.30), 'r': T}}), (1.36 + .92 * i, {'base': {'l': (0, 0, -.36), 'r': (4, 0, 0)}}))], (3.3, {'base': {'l': (0, 0, -.62), 'r': (7, 0, 0)}, 'stalks': (22, 0, 0)}), (3.7, {'base': {'l': (0, 0, -.52)}}), (4.1, {'base': {'l': (0, 0, -.62)}, 'stalks': (20, 0, 0)}), (4.5, {'base': {'l': (0, 0, -.50)}}), (4.9, {'base': {'l': T, 'r': T}, 'stalks': T}),
    (.5, PROUD), (3.2, PROUD), (3.4, {'lidL': (40, 0, 0), 'lidR': (40, 0, 0)}), (4.5, {'lidL': (40, 0, 0), 'lidR': (40, 0, 0)}), (4.9, PROUD), (.45, {'stalks': (-8, 0, 0)}), (1.0, {'stalks': (-20, 0, 24)}), (1.9, {'stalks': (-20, 0, -24)}), (2.8, {'stalks': (-20, 0, 20)}), *[(3.4 + .3 * i, {'jaw': (18 if i % 2 == 0 else 2, 0, 0)}) for i in range(5)]],
    feet={**put(-.1), 'bclaw': path([(0, FREE), (.32, (.2, .3, 1.25, -34, 0, 0, 1)), (.50, (.6, -.5, .1, 44, 0, 0, 1), 'in'), (1.0, (.6, -.5, .1, 40, 0, 0, 1)), (1.24, (.2, .3, 1.15, -30, 0, 0, 1)), (1.42, (.6, -.5, .1, 44, 0, 0, 1), 'in'), (2.16, (.2, .3, 1.15, -30, 0, 0, 1)), (2.34, (.6, -.5, .1, 44, 0, 0, 1), 'in'), (3.0, (.6, -.5, .1, 40, 0, 0, 1)), (3.4, DOWN), (4.4, DOWN), (4.9, FREE)]), 'sclaw': path([(0, FREE), (3.0, FREE), (3.4, (.1, .2, -.9, 62, 0, -20, 1)), (4.4, (.1, .2, -.9, 62, 0, -20, 1)), (4.9, FREE)])})
# he ducks, and the drawbridge comes down over his head
IN = {'l': (0, .55, -.35)}
rig.act('bridge', 4.8, [(0, {'base': {'l': T, 'r': T}, 'body': {'l': T}, 'stalks': {'r': T, 'l': T, 's': 1}}), (.35, {'base': {'l': (0, .15, .10), 'r': (-7, 0, 0)}}), (.75, {'base': {'l': (0, .20, -.10), 'r': (-9, 0, 0)}, 'body': IN, 'stalks': {'r': (30, 0, 0), 'l': (0, .35, -1.35), 's': .8}}), (.95, {'base': {'l': (0, .22, -.10), 'r': (-10, 0, 0)}}), (1.13, {'base': {'l': (0, -.30, -.62), 'r': (12, 0, 0)}}, 'in'), (1.25, {'base': {'l': (0, -.25, -.52), 'r': (9, 0, 0)}}), (3.45, {'base': {'l': (0, -.25, -.55), 'r': (10, 0, 0)}, 'body': IN, 'stalks': {'r': (30, 0, 0), 'l': (0, .35, -1.35), 's': .8}}),
    (1.7, {'stalks': {'r': (30, 0, 0)}}), (1.95, {'stalks': {'r': (24, 44, 0)}}), (2.35, {'stalks': {'r': (24, 46, 0)}}), (2.65, {'stalks': {'r': (24, -44, 0)}}), (3.1, {'stalks': {'r': (24, -46, 0)}}), (3.9, {'base': {'l': (0, .20, .05), 'r': (-6, 0, 0)}, 'body': {'l': T}}), (4.2, {'stalks': {'r': (-10, 0, 0), 'l': T, 's': 1}}), (4.8, {'base': {'l': T, 'r': T}, 'body': {'l': T}, 'stalks': {'r': T, 'l': T, 's': 1}}), (0, PROUD), (.6, SHUT), (1.6, SHUT), (1.9, WIDE), (3.4, WIDE), (4.8, PROUD)], add=shiver(['base'], .8, 13, .3, .95),
    feet={**put(-.35, .15, -.4), 'bclaw': path([(0, FREE), (.7, (-.35, .75, -.75, 66, 0, -46, 1)), (3.5, (-.35, .75, -.75, 66, 0, -46, 1)), (3.9, (0, .3, .6, -20, 0, 0, 1)), (4.8, FREE)]), 'sclaw': path([(0, FREE), (.7, (.45, .85, -.95, 40, 0, 50, 1)), (2.5, (.45, .85, -.95, 40, 0, 50, 1)), (3.5, (.45, .85, -.95, 40, 0, 50, 1)), (4.8, FREE)])})
# everything goes inside - and the tower turns like a top. Then he is dizzy
HID = {b: {'s': .01} for b in LEGS + ('barma', 'sarma', 'stalks', 'antL', 'antR')}; OUT_ = {b: {'s': 1} for b in HID}
rig.act('spin', 6.6, [(0, {'base': {'l': T, 'r': T}, 'body': {'l': T, 's': 1}, **OUT_}), (.22, {'base': {'l': (0, 0, .16)}, 'legaL': {'s': 1}, 'legbR': {'s': 1}}), (.34, {'legaL': {'s': .01}, 'legbR': {'s': .01}, 'legaR': {'s': 1}, 'legbL': {'s': 1}, 'sarma': {'s': 1}}), (.46, {'legaR': {'s': .01}, 'legbL': {'s': .01}, 'sarma': {'s': .01}, 'barma': {'s': 1}, 'stalks': {'s': 1}, 'base': {'l': (0, 0, -.05)}}), (.62, {'barma': {'s': .01}, 'stalks': {'s': .01}, 'antL': {'s': .01}, 'antR': {'s': .01}, 'base': {'l': (0, 0, -.16)}, 'body': {'l': (0, .3, 0)}}, 'in'), (.78, {'body': {'l': (0, 2.1, -.1), 's': .55}}), (4.35, {'body': {'l': (0, 2.1, -.1), 's': .55}, 'base': {'l': (0, 0, -.16)}, **HID}), (4.55, {'body': {'l': (0, -.2, 0), 's': 1.05}, 'base': {'l': (0, 0, .2)}, **OUT_}, 'out'), (4.75, {'body': {'l': T, 's': 1}, 'base': {'l': (0, 0, -.4)}}),
    (4.6, {'stalks': (0, 0, 0), 'base': {'r': T}}), (4.9, {'stalks': (20, 24, 0), 'base': {'r': (5, 8, 0)}}), (5.15, {'stalks': (30, -10, 0)}), (5.4, {'stalks': (8, -26, 0), 'base': {'r': (5, -8, 0)}}), (5.65, {'stalks': (-10, 6, 0)}), (5.9, {'stalks': (20, 22, 0), 'base': {'r': (5, 7, 0)}}), (6.2, {'stalks': (14, -10, 0), 'base': {'r': (2, -4, 0)}}), (6.6, {'stalks': T, 'base': {'l': T, 'r': T}}), (0, PROUD), (4.5, {'lidL': (30, 0, 0), 'lidR': (10, 0, 0)}), (6.1, {'lidL': (10, 0, 0), 'lidR': (30, 0, 0)}), (6.6, PROUD),
    *[(4.6 + .15 * i, {'pupL': {'l': (.1 * cos(i * 1.57), 0, .1 * sin(i * 1.57))}, 'pupR': {'l': (.1 * cos(i * 1.57 + 2), 0, .1 * sin(i * 1.57 + 2))}}) for i in range(12)], (6.6, {'pupL': {'l': T}, 'pupR': {'l': T}})], feet=loose(blend(put(), {f: plus(g, (.16 * sin(i), 0)) for i, (f, g) in enumerate(put(-.3).items())}, 4.6, 6.4, .3), .2, 4.55, .06))

# the chest: coins roll out, and he cannot leave one lying there
rig.act('coins', 4.7, [(0, {'base': {'l': T, 'r': T}, 'stalks': T, 'body': T}), (.4, {'base': {'l': (0, 0, -.42), 'r': (4, 0, 0)}, 'stalks': (-20, 0, 0)}), (.88, {'base': {'l': (0, 0, -.48), 'r': (5, 0, 0)}}), (.98, {'base': {'l': (0, 0, .30), 'r': (-6, 0, 0)}}, 'out'), (1.25, {'base': {'l': (0, 0, -.42), 'r': (4, 0, 0)}}), (1.72, {'base': {'l': (0, 0, -.48), 'r': (5, 0, 0)}}), (1.82, {'base': {'l': (0, 0, .30), 'r': (-6, 0, 0)}, 'stalks': (-20, 0, 0)}, 'out'), (2.1, {'base': {'l': T, 'r': T}, 'stalks': (0, 0, 20)}), (2.4, {'stalks': {'r': (34, 0, 6), 'l': (0, -.1, 0)}}), (2.75, {'base': {'l': (0, -.35, -.50), 'r': (15, 0, 0)}, 'stalks': {'r': (30, 0, 10)}}), (3.05, {'base': {'l': (0, -.35, -.50), 'r': (15, 0, 0)}}), (3.4, {'base': {'l': (0, 0, -.1), 'r': (-2, 0, 0)}, 'stalks': {'r': (14, 0, 12), 'l': T}}), (3.65, {'stalks': (16, 14, 14)}), (3.9, {'stalks': (16, -6, 10)}), (4.15, {'stalks': (10, 0, 10)}), (4.32, {'base': {'l': (0, .1, .1), 'r': (-6, 0, 0)}, 'stalks': (-24, 0, 0)}), (4.7, {'base': {'l': T, 'r': T}, 'stalks': T}),
    (0, PROUD), (2.2, PROUD), (2.35, WIDE), (3.3, WIDE), (3.5, {'lidL': (-10, 0, 0), 'lidR': (-10, 0, 0), 'pupL': {'s': 1.3}, 'pupR': {'s': 1.3}}), (4.2, {'lidL': (30, 0, 0), 'lidR': (30, 0, 0), 'pupL': {'s': 1.3}, 'pupR': {'s': 1.3}}), (4.7, PROUD), mous(0, 2.2), mous(22, 3.4), mous(26, 4.2), mous(0, 4.7)], add=shiver(['base'], 1.1, 12, .3, .95),
    feet={**put(-.1), 'sclaw': path([(0, FREE), (2.2, FREE), (2.75, (-.75, -.75, -1.05, 34, 0, 0, 1)), (3.05, (-.75, -.80, -1.10, 36, 0, 0, 1)), (3.4, (-.60, .0, .95, -28, 0, -14, 1)), (4.1, (-.60, .0, 1.0, -30, 0, -20, 1)), (4.30, (0, 1.2, 1.2, -100, 0, 0, 1)), (4.7, FREE)])})
# the chest bites backwards, three times, and he walks behind first
def back3(ts):
    f = put(-.1)
    for t0 in ts: f = blend(f, gait(-3.6, .3, .5, .35, -.1), t0, t0 + .36, .06)
    return f
rig.act('snap', 5.0, [(0, {'base': {'l': T, 'r': T}, 'stalks': T, 'shell': T}), (.55, {'base': {'l': (0, 0, -.1), 'r': (8, 0, 0)}, 'stalks': (-34, 0, 40)}), *[k for i, t0 in enumerate((1.15, 2.1, 3.05)) for k in ((t0 - .30, {'base': {'l': (0, 0, .10), 'r': (12, 0, 0)}, 'shell': (8, 0, 0)}), (t0, {'base': {'l': (0, .35, -.22), 'r': (-13, 0, 0)}, 'shell': (-6, 0, 0)}, 'in'), (t0 + .24, {'base': {'l': (0, 0, -.05), 'r': (4, 0, 0)}, 'shell': T}))],
    (2.0, {'stalks': (-34, 0, -44)}), (3.0, {'stalks': (-34, 0, 40)}), (3.4, {'base': {'l': (0, -.4, -.2), 'r': (12, 0, 0)}, 'stalks': (-10, 0, 0)}), (3.6, {'base': {'l': (0, .1, -.1), 'r': (4, 0, 0)}}), (3.8, {'base': {'l': (0, -.45, -.25), 'r': (14, 0, 0)}}), (4.0, {'base': {'l': (0, .1, -.1), 'r': (4, 0, 0)}}), (4.2, {'base': {'l': (0, -.5, -.3), 'r': (15, 0, 0)}}), (4.45, {'base': {'l': (0, .2, .1), 'r': (-5, 0, 0)}, 'stalks': (4, 0, 0)}), (5.0, {'base': {'l': T, 'r': T}, 'stalks': T}), (0, PROUD), (3.2, PROUD), (3.4, WIDE), (4.4, WIDE), (5.0, PROUD)],
    feet={**back3((.62, 1.55, 2.5)), 'bclaw': path([(0, FREE), (.6, (.1, -.1, .3, 10, 0, 0, 1)), (3.2, (.1, -.1, .3, 10, 0, 0, 1)), (3.5, (.3, .2, -.5, 40, 0, 10, 1)), (4.3, (.3, .2, -.5, 40, 0, 10, 1)), (5.0, FREE)])})
# golden light: he shuts his visor, everybody else is blinded
rig.act('shine', 4.8, [(0, {'base': {'l': T, 'r': T}, 'stalks': T, 'visor': (-40, 0, 0)}), (.6, {'base': {'l': (0, 0, .05), 'r': (12, 0, 0)}, 'stalks': (-12, 0, 30), 'visor': (-70, 0, 0)}), (.9, {'visor': (0, 0, 0)}, 'in'), (1.0, {'base': {'l': (0, 0, .12), 'r': (15, 0, 0)}, 'stalks': (-6, 0, 0)}), (3.0, {'base': {'l': (0, 0, .12), 'r': (15, 0, 0)}, 'stalks': (-6, 0, 0), 'visor': (0, 0, 0)}), (3.3, {'base': {'l': (0, .1, -.5), 'r': (4, 0, 0)}, 'stalks': (24, 0, 0)}), (3.8, {'base': {'l': (0, .1, -.42)}}), (4.3, {'base': {'l': (0, .1, -.5)}, 'stalks': (22, 0, 0)}), (4.8, {'base': {'l': T, 'r': T}, 'stalks': T, 'visor': (-40, 0, 0)}), (0, PROUD), (.8, SHUT), (3.0, SHUT), (3.3, {'lidL': (36, 0, 0), 'lidR': (36, 0, 0)}), (4.4, {'lidL': (36, 0, 0), 'lidR': (36, 0, 0)}), (4.8, PROUD)], add=shiver(['base'], .6, 9, .9, 3.0),
    feet={**blend(blend(put(-.1), steps(.3, .3, -.1), 0, .62), steps(.5, .25, -.1), 1.1, 3.0), 'bclaw': path([(0, FREE), (.8, (1.0, .35, .75, 10, 30, 10, 1)), (3.0, (1.0, .35, .75, 10, 30, 10, 1)), (3.4, DOWN), (4.4, DOWN), (4.8, FREE)]), 'sclaw': path([(0, FREE), (.8, (-.6, .5, 1.1, -10, 0, -60, 1)), (3.0, (-.6, .5, 1.1, -10, 0, -60, 1)), (3.4, (.1, .2, -.8, 60, 0, -20, 1)), (4.4, (.1, .2, -.8, 60, 0, -20, 1)), (4.8, FREE)])})

# without a house, for good: small claw, big claw, small claw ...
ANG = {'lidL': (24, 16, 0), 'lidR': (24, -16, 0), 'mouL': (0, -26, 0), 'mouR': (0, 26, 0)}
def stab(t0, big): return [(t0 - .10, (.35, .8, .45, 0, 0, -10, 1) if big else (.2, .9, .4, -10, 0, -20, 1)), (t0, (.85, -.85, .05, 60, 0, 14, 1) if big else (-.65, -.95, .05, 22, 0, 4, 1), 'out')]
rig.act('flurry', 3.9, [(0, {'base': {'l': T, 'r': T}, 'body': T, 'stalks': T}), (.5, {'base': {'l': (0, .45, -.30), 'r': (-4, 0, 0)}, 'body': (0, 0, -18)}), *[k for i in range(6) for k in ((.72 + .26 * i, {'base': {'l': (0, -.1, -.28), 'r': (7, 0, 0)}, 'body': (0, 0, 20 if i % 2 == 0 else -24)}, 'out'), (.84 + .26 * i, {'base': {'l': (0, .12, -.22)}}))], (2.25, {'base': {'l': (0, .1, -.3), 'r': (6, 0, 0)}, 'body': T, 'stalks': (10, 0, 0)}), (2.6, {'base': {'l': (0, 0, -.62), 'r': (9, 0, 0)}, 'stalks': (26, 0, 0)}), (2.9, {'base': {'l': (0, 0, -.48)}}), (3.2, {'base': {'l': (0, 0, -.62)}}), (3.5, {'base': {'l': (0, 0, -.48)}, 'stalks': (22, 0, 0)}), (3.9, {'base': {'l': T, 'r': T}, 'stalks': T}), (0, ANG), (2.3, ANG), (2.6, {'lidL': (38, 0, 0), 'lidR': (38, 0, 0), 'mouL': (0, 16, 0), 'mouR': (0, -16, 0)}), (3.4, {'lidL': (38, 0, 0), 'lidR': (38, 0, 0), 'mouL': (0, 16, 0), 'mouR': (0, -16, 0)}), (3.9, ANG), *[(2.5 + .15 * i, {'jaw': (20 if i % 2 else 3, 0, 0)}) for i in range(8)], (3.9, {'jaw': T})],
    feet={**blend(put(-.2, .05, -.35), gait(3.4, .26, .5, .3, -.2, -.35), .6, 2.1), 'sclaw': path([(0, FREE), (.45, (.3, 1.1, .3, -10, 0, -20, 1)), *stab(.72, 0), *stab(1.24, 0), *stab(1.76, 0), (2.3, (0, .4, 0, 0, 0, 0, 1)), (2.6, (.1, .2, -.9, 62, 0, -20, 1)), (3.4, (.1, .2, -.9, 62, 0, -20, 1)), (3.9, FREE)]), 'bclaw': path([(0, FREE), (.45, (.2, .4, .4, -14, 0, 0, 1)), *stab(.98, 1), *stab(1.50, 1), *stab(2.02, 1), (2.6, DOWN), (3.4, DOWN), (3.9, FREE)])})
# he claps his claws together; the bang runs over the ground, twice
CLB, CLS = (1.25, -.75, .25, 44, 0, 34, 1), (-.95, -.45, .75, 6, 0, -40, 1)
rig.act('clap', 3.7, [(0, {'base': {'l': T, 'r': T}, 'stalks': T}), (.55, {'base': {'l': (0, .35, .30), 'r': (-15, 0, 0)}, 'stalks': (10, 0, 0)}), (.80, {'base': {'l': (0, .38, .34), 'r': (-16, 0, 0)}}), (.88, {'base': {'l': (0, -.35, -.40), 'r': (12, 0, 0)}, 'stalks': (-10, 0, 0)}, 'in'), (1.3, {'base': {'l': (0, .2, 0), 'r': (-4, 0, 0)}}), (1.62, {'base': {'l': (0, .38, .34), 'r': (-16, 0, 0)}, 'stalks': (10, 0, 0)}), (1.70, {'base': {'l': (0, -.35, -.40), 'r': (12, 0, 0)}, 'stalks': (-10, 0, 0)}, 'in'), (2.1, {'base': {'l': (0, 0, -.35), 'r': (6, 0, 0)}, 'stalks': (14, 0, 0)}), (2.6, {'base': {'l': (0, 0, -.5)}, 'stalks': (22, 12, 0)}), (3.0, {'base': {'l': (0, 0, -.4)}, 'stalks': (22, -12, 0)}), (3.7, {'base': {'l': T, 'r': T}, 'stalks': T}), (0, ANG), (1.8, ANG), (2.1, WIDE), (3.0, WIDE), (3.7, ANG)],
    feet={**put(-.3, .05, -.35), 'bclaw': path([(0, FREE), (.55, (-.55, .75, .75, -10, -34, -34, 1)), (.80, (-.6, .8, .8, -12, -36, -36, 1)), (.88, CLB, 'in'), (1.1, CLB), (1.5, (-.55, .75, .75, -10, -34, -34, 1)), (1.62, (-.6, .8, .8, -12, -36, -36, 1)), (1.70, CLB, 'in'), (1.9, CLB), *[(2.2 + .12 * i, (-.1, .1, .1 + .12 * (i % 2), 10, -12, -10, 1)) for i in range(8)], (3.7, FREE)]), 'sclaw': path([(0, FREE), (.55, (.45, 1.0, .9, -30, 0, 60, 1)), (.80, (.45, 1.05, .95, -30, 0, 66, 1)), (.88, CLS, 'in'), (1.1, CLS), (1.5, (.45, 1.0, .9, -30, 0, 60, 1)), (1.62, (.45, 1.05, .95, -30, 0, 66, 1)), (1.70, CLS, 'in'), (1.9, CLS), *[(2.2 + .12 * i, (.1, .1, .1 + .12 * ((i + 1) % 2), -10, 0, 20, 1)) for i in range(8)], (3.7, FREE)])})

# what happens to him between two houses
rig.act('shock', 1.8, [(0, {'base': {'l': T, 'r': T}, 'stalks': T, 'tail1': T, 'helm': T}), (.10, {'base': {'l': (0, 0, -.35), 'r': (-6, 0, 0)}}), (.24, {'base': {'l': (0, 0, .05), 'r': T}, 'stalks': T}), (.42, {'stalks': (-20, 0, 95), 'helm': (0, -8, 0)}), (.72, {'stalks': (-22, 0, 118)}), (.80, {'base': {'l': (0, 0, -.25)}, 'stalks': (0, 0, 20)}), (.95, {'base': {'l': (0, 0, .95), 'r': (4, 0, 0)}, 'stalks': {'r': (-24, 0, 0), 'l': (0, 0, .35)}, 'helm': {'r': T, 'l': (0, 0, .55)}}, 'out'), (1.16, {'base': {'l': (0, 0, -.10)}, 'stalks': {'r': (0, 0, 0), 'l': T}, 'helm': {'l': T}}, 'in'), (1.4, {'base': {'l': (0, 0, .10), 'r': (4, 0, 0)}, 'stalks': (-8, 0, 34)}), (1.8, {'base': {'l': (0, 0, .08), 'r': (4, 0, 0)}, 'stalks': (-8, 0, -30)}), (0, PROUD), (.24, PROUD), (.42, WIDE), (1.8, WIDE), mous(0, 0), mous(0, .4), mous(-18, 1.0), mous(-18, 1.8), (0, {'jaw': T}), (.7, {'jaw': T}), (.9, {'jaw': (34, 0, 0)}), (1.3, {'jaw': (10, 0, 0)}), (1.8, {'jaw': (16, 0, 0)}), (.2, {'tail1': (-10, 0, 0)}), (.5, {'tail1': (-12, 0, 16)}), (.7, {'tail1': (-12, 0, -14)}), (1.8, {'tail1': (-8, 0, 9)})], add=shiver(['base', 'tail2'], 1.2, 11, 1.1, 9),
    feet={**{f: (lambda f, m: path([(0, (0, -.5 if 'b' in f[4] else 0, 0)), (.80, (0, -.4 if 'b' in f[4] else 0, 0)), (.95, (m * .5, 0, .62)), (1.16, (m * 1.05, -.35 if 'b' in f[4] else .35, 0), 'in')]))(f, -1 if 'L' in f else 1) for f in FT}, 'bclaw': path([(0, FREE), (.80, FREE), (.95, (-.4, .3, 1.1, -30, -30, 0, 1)), (1.18, TOWEL), (1.8, TOWEL)]), 'sclaw': path([(0, FREE), (.80, FREE), (.95, (.4, .3, 1.0, -40, 0, 40, 1)), (1.18, BEHIND), (1.8, BEHIND)])})
rig.act('panic', 2.0, [(0, {'base': {'l': (0, 0, .1), 'r': T}, 'stalks': T}), (.5, {'base': {'l': (0, .1, -.25), 'r': (0, 0, 55)}, 'stalks': (-6, 0, -40)}), (.74, {'base': {'l': (0, .1, -.28), 'r': (0, 0, 62)}}), (1.16, {'base': {'l': (0, 0, -.12), 'r': (0, 0, -320)}, 'stalks': (-6, 0, 10)}, 'lin'), (1.35, {'base': {'l': (0, 0, -.25), 'r': (6, 8, -368)}, 'stalks': (14, 14, 0)}), (1.6, {'base': {'r': (4, -6, -358)}, 'stalks': (10, -12, 0)}), (2.0, {'base': {'l': (0, 0, .1), 'r': (0, 0, -360)}, 'stalks': T}), (0, WIDE), (.6, SHUT), (1.2, SHUT), (1.4, WIDE), mous(-14, 0)], feet=loose(put(.6, .2, -.35), .42, 1.9), add=paddle(.42, 1.9, 5, 16, 6),
    )
rig.act('don', 1.7, [(0, {'base': {'l': (0, 0, .1), 'r': T}, 'stalks': (-26, 0, 60), 'body': {'l': T}}), (.4, {'base': {'l': (0, 0, .1), 'r': (3, 0, 0)}, 'stalks': (-26, 0, 70)}), (.58, {'base': {'l': (0, -.2, -.5), 'r': (10, 0, 0)}, 'stalks': (-10, 0, 0)}), (.72, {'base': {'l': (0, 0, .5), 'r': (-10, 0, 0)}, 'stalks': (-30, 0, 0)}), (1.06, {'base': {'l': (0, 0, .2), 'r': (-4, 0, 0)}, 'body': {'l': T}}), (1.12, {'base': {'l': (0, 0, -.45), 'r': T}, 'body': {'l': (0, .5, -.1)}, 'stalks': (10, 0, 0)}, 'in'), (1.24, {'base': {'l': (0, 0, -.30), 'r': (0, 6, 0)}, 'body': {'l': (0, .3, 0), 'r': (0, 0, 10)}}), (1.36, {'base': {'r': (0, -6, 0)}, 'body': {'r': (0, 0, -10)}}), (1.48, {'base': {'l': (0, 0, .22), 'r': T}, 'body': {'l': (0, -.1, 0), 'r': T}, 'stalks': (-14, 0, 0)}, 'out'), (1.7, {'base': {'l': T, 'r': T}, 'body': {'l': T, 'r': T}, 'stalks': T}), (0, WIDE), (1.1, SHUT), (1.4, SHUT), (1.7, PROUD), (0, {'visor': (-40, 0, 0)}), (1.44, {'visor': (-85, 0, 0)}), (1.56, {'visor': (-40, 0, 0)})],
    feet={**loose(blend(put(.8, .35, -.35), put(), 1.0, 9, .2), .62, 1.06, .06), 'bclaw': path([(0, TOWEL), (.5, TOWEL), (.75, (0, .3, .8, -20, -20, 0, 1)), (1.2, (.2, .2, .4, 0, 0, 0, 1)), (1.46, (.1, .2, 1.2, -20, 0, 0, 1)), (1.7, FREE)]), 'sclaw': path([(0, BEHIND), (.5, BEHIND), (.75, (.3, .3, .8, -30, 0, 30, 1)), (1.2, (0, .2, .2, 0, 0, 0, 1)), (1.7, FREE)])}, add=paddle(.62, 1.06, 3, 20, -16))
# he sat down, but the house was gone
rig.act('plump', 2.7, [(0, {'base': {'l': (0, 0, .5), 'r': (-10, 0, 0)}, 'stalks': (-30, 0, 0), 'tail1': T}), (.22, {'base': {'l': (0, .3, -.95), 'r': (-34, 0, 0)}, 'stalks': (30, 0, 0), 'helm': {'l': (0, 0, .5)}, 'tail1': (24, 0, 0)}, 'in'), (.36, {'base': {'l': (0, .3, -.72), 'r': (-26, 0, 0)}, 'stalks': (-16, 0, 0), 'helm': {'l': (0, 0, .55)}}), (.5, {'base': {'l': (0, .3, -.95), 'r': (-32, 0, 0)}, 'stalks': (14, 0, 0), 'helm': {'l': T}}), (.9, {'stalks': (10, 20, 0)}), (1.2, {'stalks': (24, 0, 0)}), (1.5, {'stalks': (10, -20, 0)}), (1.8, {'stalks': (0, 0, 0), 'base': {'l': (0, .3, -.95), 'r': (-32, 0, 0)}}), (2.1, {'base': {'l': (0, -.2, -.5), 'r': (8, 0, 0)}, 'stalks': (-20, 0, 60), 'tail1': (0, 0, 0)}), (2.7, {'base': {'l': (0, 0, .1), 'r': (4, 0, 0)}, 'stalks': (-8, 0, 34)}), (0, WIDE), (.22, SHUT), (.6, SHUT), (.8, {'lidL': (30, 0, 0), 'lidR': (12, 0, 0)}), (1.8, {'lidL': (12, 0, 0), 'lidR': (30, 0, 0)}), (2.1, WIDE), mous(-20, 0)], add=paddle(.1, 1.9, 1.6, 14, -40),
    feet={**loose(put(.4, .1, -.35), -1, 2.0), 'bclaw': path([(0, (0, .3, .8, -20, -20, 0, 1)), (.22, (-.4, .4, 1.0, -30, -40, 0, 1)), (.6, (-.3, .9, -.9, 40, -20, -30, 1)), (1.8, (-.3, .9, -.9, 40, -20, -30, 1)), (2.2, TOWEL), (2.7, TOWEL)]), 'sclaw': path([(0, (.3, .3, .8, -30, 0, 30, 1)), (.22, (.4, .5, 1.0, -50, 0, 40, 1)), (.6, (.4, 1.1, -.9, 50, 0, 30, 1)), (1.8, (.4, 1.1, -.9, 50, 0, 30, 1)), (2.2, BEHIND), (2.7, BEHIND)])})
# strike! his own house has run him over
rig.act('bowled', 3.5, [(0, {'base': {'l': T, 'r': T}, 'stalks': T}), (.18, {'base': {'l': (0, 0, 1.3), 'r': (-90, 0, 0)}}, 'lin'), (.40, {'base': {'l': (0, .3, -.35), 'r': (-184, 0, 0)}}, 'in'), (.54, {'base': {'l': (0, .3, .10), 'r': (-176, 0, 0)}}), (.68, {'base': {'l': (0, .3, -.35), 'r': (-181, 6, 0)}}), (1.1, {'base': {'r': (-181, -7, 0)}}), (1.6, {'base': {'r': (-181, 7, 0)}}), (2.1, {'base': {'r': (-181, -7, 0)}}), (2.6, {'base': {'l': (0, .3, -.35), 'r': (-181, 8, 0)}}), (2.75, {'base': {'l': (0, .1, -.1), 'r': (-200, 0, 0)}}), (3.0, {'base': {'l': (0, 0, .9), 'r': (-300, 0, 0)}}), (3.16, {'base': {'l': (0, 0, -.3), 'r': (-360, 0, 0)}}, 'in'), (3.5, {'base': {'l': (0, 0, .1), 'r': (-360, 0, 0)}}), (.4, {'stalks': (0, 20, 0)}), (.9, {'stalks': (0, -20, 0)}), (1.4, {'stalks': (0, 20, 0)}), (1.9, {'stalks': (0, -20, 0)}), (2.4, {'stalks': (0, 14, 0)}), (3.0, {'stalks': T}), (0, WIDE), (.4, {'lidL': (36, 0, 0), 'lidR': (10, 0, 0)}), (2.6, {'lidL': (10, 0, 0), 'lidR': (36, 0, 0)}), (3.0, WIDE), mous(-16, 0)], add=paddle(.1, 3.05, 2.4, 30, -14), feet=loose(put(.5, .2, -.35), -1, 3.12, .06))
# no house comes any more. He looks up, he looks at his claws. Then he gets angry
rig.act('rage', 3.1, [(0, {'base': {'l': (0, 0, .08), 'r': T}, 'stalks': (-8, 0, -30), 'helm': T}), (.35, {'stalks': (-48, 0, 0)}), (.95, {'stalks': (-50, 0, 14)}), (1.1, {'stalks': (8, 0, -34), 'base': {'l': (0, 0, -.05)}}), (1.45, {'stalks': (10, 0, 26)}), (1.62, {'stalks': (22, 0, 0), 'base': {'l': (0, .1, -.55), 'r': (8, 0, 0)}, 'helm': (12, 0, 0)}), (2.02, {'stalks': (24, 0, 0), 'base': {'l': (0, .1, -.62), 'r': (9, 0, 0)}}), (2.14, {'base': {'l': (0, 0, .55), 'r': (-12, 0, 0)}, 'stalks': (-20, 0, 0), 'helm': {'r': (-10, 0, 0), 'l': (0, 0, .3)}}, 'out'), (2.36, {'base': {'l': (0, 0, -.40), 'r': (5, 0, 0)}, 'helm': {'r': T, 'l': T}}, 'in'), (2.8, {'base': {'l': (0, 0, -.15), 'r': (5, 0, 0)}, 'stalks': T}), (3.1, {'base': {'l': (0, 0, -.20), 'r': (6, 0, 4)}, 'stalks': (4, 0, -4)}), (0, WIDE), (1.4, WIDE), (1.7, {'lidL': (30, 18, 0), 'lidR': (30, -18, 0), 'pupL': {'s': 1}, 'pupR': {'s': 1}}), (3.1, {'lidL': (24, 16, 0), 'lidR': (24, -16, 0)}), mous(-18, 0), mous(-18, 1.5), mous(30, 2.1), mous(26, 3.1), (0, {'jaw': (10, 0, 0)}), (2.0, {'jaw': T}), (2.14, {'jaw': (36, 0, 0)}), (2.7, {'jaw': (30, 0, 0)}), (2.9, {'jaw': T}), (0, {'tail1': (-8, 0, 9)}), (1.8, {'tail1': (10, 0, 0)}), (3.1, {'tail1': (12, 0, 8)})], add=twice(shiver(['base'], 1.4, 14, 1.65, 2.1), shiver(['stalks', 'mouL', 'mouR'], 3, 12, 2.2, 2.8)),
    feet={**{f: (lambda f, m: path([(0, (m * 1.05, -.35 if 'b' in f[4] else .35, 0)), (1.5, (m * 1.0, -.35 if 'b' in f[4] else .3, 0)), (1.75, (m * -.2, -.35 if 'b' in f[4] else .05, 0)), (2.06, (m * -.2, -.35 if 'b' in f[4] else .05, 0)), (2.18, (m * -.3, -.35 if 'b' in f[4] else .05, .45)), (2.36, (m * -.2, -.35 if 'b' in f[4] else .05, 0), 'in')]))(f, -1 if 'L' in f else 1) for f in FT}, 'bclaw': path([(0, TOWEL), (1.0, TOWEL), (1.3, (.7, -.3, .2, 10, 20, 0, 1)), (1.6, (.5, -.1, -.3, 20, 0, 0, 1)), (2.02, (.5, -.1, -.4, 24, 0, 0, 1)), (2.14, (-.3, .4, 1.1, -30, -26, 0, 1), 'out'), (2.75, (-.3, .4, 1.1, -30, -26, 0, 1)), (3.1, (.35, .10, .35, -4, 0, 4, 1))]), 'sclaw': path([(0, BEHIND), (1.0, BEHIND), (1.35, (-.4, .2, .8, -10, 0, -30, 1)), (1.6, (-.2, .2, -.2, 20, 0, -10, 1)), (2.02, (-.2, .2, -.3, 24, 0, -10, 1)), (2.14, (.4, .4, 1.1, -50, 0, 40, 1), 'out'), (2.75, (.4, .4, 1.1, -50, 0, 40, 1)), (3.1, (-.25, -.10, .55, -14, 0, 0, 1))])})

# ------------------------------------------------------------------ the two films
# a wreck in the sand. Two eyes. A claw with a helmet. A knight!
rig.act('intro', 5.4, [(0, {'base': {'l': (0, 0, -.72), 'r': (0, 7, 0)}, 'body': {'l': (0, 2.3, -.3), 's': .55}, **HID, 'helm': {'s': .01}, 'plume': {'s': .01}}), (.55, {'base': {'l': (0, 0, -.72), 'r': (0, 7, 0)}}), (.72, {'base': {'l': (0, 0, -.52), 'r': (0, 4, 0)}}), (.9, {'base': {'l': (0, 0, -.72), 'r': (0, 7, 0)}}), (1.02, {'body': {'l': (0, 2.3, -.3), 's': .55}, 'stalks': {'s': .01, 'l': (0, 0, -.3)}}), (1.22, {'body': {'l': (0, 1.05, -.25), 's': 1}, 'stalks': {'s': 1.1, 'l': (0, -.35, -.75), 'r': (26, 0, 0)}}, 'out'), (1.35, {'stalks': {'s': 1, 'r': (24, 0, 34)}}), (1.75, {'stalks': {'r': (24, 0, 40)}}), (1.95, {'stalks': {'r': (24, 0, -36)}}), (2.3, {'stalks': {'r': (24, 0, -40), 'l': (0, -.35, -.75)}}),
    (2.2, {'sarma': {'s': .01}, 'helm': {'s': .01, 'l': (1.2, -.9, -.9), 'r': (0, 40, 0)}, 'plume': {'s': .01}}), (2.42, {'sarma': {'s': 1}, 'helm': {'s': 1, 'l': (1.35, -.75, -.75)}, 'plume': {'s': 1}}, 'out'), (2.62, {'stalks': {'r': (12, 0, 4)}, 'helm': {'l': (.7, -.1, .75), 'r': (0, 24, 0)}}), (2.84, {'stalks': {'r': (6, 0, 0), 'l': (0, -.35, -.80)}, 'helm': {'l': T, 'r': T}}, 'in'), (2.92, {'stalks': {'l': (0, -.35, -1.0)}}), (3.02, {'stalks': {'l': (0, -.35, -.7)}}), (3.05, {'base': {'l': (0, 0, -.72), 'r': (0, 7, 0)}, 'body': {'l': (0, 1.05, -.25)}, **{b: {'s': .01} for b in LEGS + ('barma', 'antL', 'antR')}}), (3.18, {b: {'s': 1} for b in LEGS + ('barma', 'antL', 'antR')}, 'out'), (3.35, {'base': {'l': (0, 0, -.55), 'r': (0, 0, 0)}, 'body': {'l': (0, .3, -.1)}}), (3.75, {'base': {'l': (0, .1, .42), 'r': (-9, 0, 0)}, 'body': {'l': (0, -.1, 0)}, 'stalks': {'r': (-14, 0, 0), 'l': T}}), (4.35, {'base': {'l': (0, .1, .40), 'r': (-9, 0, 0)}, 'body': {'l': T}, 'stalks': {'r': (-14, 0, 0)}}), (4.62, {'stalks': {'r': (6, 0, 0)}}), (4.8, {'base': {'l': (0, 0, .1), 'r': (-2, 0, 0)}}), (5.4, {'base': {'l': T, 'r': T}, 'stalks': T}),
    (0, {'visor': (-70, 0, 0)}), (4.02, {'visor': (-76, 0, 0)}), (4.12, {'visor': (12, 0, 0)}, 'in'), (4.2, {'visor': T}), (4.6, {'visor': T}), (4.86, {'visor': (-52, 0, 0)}), (5.4, {'visor': (-40, 0, 0)}), (0, WIDE), (1.5, WIDE), (1.58, SHUT), (1.68, WIDE), (2.05, WIDE), (2.12, SHUT), (2.2, WIDE), (2.9, WIDE), (3.3, PROUD), (4.05, PROUD), (4.15, SHUT), (4.5, SHUT), (4.62, WIDE), (4.95, PROUD), (5.4, PROUD), mous(0, 3.3), mous(22, 3.8), mous(22, 4.3), mous(0, 5.0)],
    feet={**{f: (lambda f, m: path([(0, (-m * .6, -.2 if 'b' in f[4] else .5, 0, 0, 0, 0, 1)), (3.2, (-m * .6, -.2 if 'b' in f[4] else .5, 0)), (3.45, (-m * .2, -.45 if 'b' in f[4] else .1, .25)), (3.62, (0, -.5 if 'b' in f[4] else 0, 0))]))(f, 1 if 'L' in f else -1) for f in FT},
        'sclaw': path([(0, (0, .6, -.8, 0, 0, 0, 1)), (2.2, (.2, .5, -.9, 0, 0, 0, 1)), (2.42, (.35, .1, -.55, -20, 0, 0, 1), 'out'), (2.64, (-.3, .35, 1.2, -60, 0, -34, 1)), (2.86, (-.7, .5, 1.15, -40, 0, -60, 1), 'in'), (3.1, (-.3, .5, .6, -20, 0, -20, 1)), (3.5, (.1, .3, 0, 0, 0, 0, 1)), (3.9, FREE), (4.5, FREE), (4.72, (-.55, .45, 1.2, -40, 0, -50, 1)), (4.88, (-.55, .55, 1.4, -50, 0, -50, 1)), (5.2, FREE), (5.4, FREE)]),
        'bclaw': path([(0, (.6, .6, -.8, 40, 0, 0, 1)), (3.2, (.6, .6, -.8, 40, 0, 0, 1)), (3.5, (.3, -.1, -.2, 30, 0, 0, 1)), (3.85, (.25, .1, 1.35, -26, 0, 0, 1)), (4.3, (.25, .1, 1.35, -24, 0, 0, 1)), (4.7, (.1, 0, .2, 0, 0, 0, 1)), (5.1, FREE), (5.4, FREE)])})
# beaten and without a house. Something falls down - and fits
rig.act('die', 5.6, [(0, {'base': {'l': T, 'r': T}, 'stalks': T, 'tail1': T}), (.25, {'base': {'l': (0, 0, .5), 'r': (-14, 0, 0)}, 'stalks': (-20, 0, 0)}), (.55, {'base': {'l': (0, 0, -1.12), 'r': (0, 0, 0)}, 'stalks': {'r': (44, 0, 0), 'l': (0, 0, -.2)}, 'helm': (20, 0, 0)}, 'in'), (.68, {'base': {'l': (0, 0, -.95)}}), (.8, {'base': {'l': (0, 0, -1.12)}}), (1.45, {'base': {'l': (0, 0, -1.12)}, 'stalks': {'r': (48, 0, 0), 'l': (0, 0, -.2)}, 'helm': (22, 0, 0)}), (1.6, {'base': {'l': (0, 0, -.75)}, 'stalks': {'r': (-6, 0, 50), 'l': (0, 0, .3)}, 'helm': {'r': T, 'l': (0, 0, .35)}}, 'out'), (1.75, {'base': {'l': (0, 0, -1.0)}, 'stalks': {'r': (0, 0, 60), 'l': T}, 'helm': {'l': T}}), (2.15, {'stalks': (6, 0, 64)}), (2.35, {'base': {'l': (0, 0, -.2), 'r': (0, 0, 0)}, 'stalks': (-14, 0, 40)}), (2.55, {'base': {'l': (0, 0, -.55), 'r': (8, 0, 0)}, 'stalks': (-10, 0, 0)}), (2.72, {'base': {'l': (0, 0, .9), 'r': (-10, 0, 0)}, 'stalks': (-20, 0, 0)}, 'out'), (3.0, {'base': {'l': (0, 0, -.50), 'r': T}, 'body': {'l': T}}, 'in'), (3.1, {'body': {'l': (0, .35, 0), 'r': (0, 0, 10)}, 'base': {'l': (0, 0, -.35), 'r': (0, 5, 0)}}), (3.22, {'body': {'r': (0, 0, -10)}, 'base': {'r': (0, -5, 0)}}), (3.36, {'body': {'l': T, 'r': T}, 'base': {'l': (0, 0, .15), 'r': T}, 'stalks': (-12, 0, 0)}, 'out'), (3.55, {'base': {'l': T}, 'stalks': T}), (3.62, {'stalks': {'l': (0, 0, -.28)}, 'helm': {'l': (0, 0, -.1)}}), (3.74, {'stalks': {'l': T}, 'helm': {'l': T}}),
    (3.95, {'base': {'l': (0, .1, .30), 'r': (-7, 0, 0)}, 'stalks': (-14, 10, 0)}), (4.35, {'base': {'l': (0, .1, .30), 'r': (-7, 0, 0)}, 'stalks': (-14, -10, 0)}), (4.6, {'base': {'l': T, 'r': T}, 'stalks': (0, 14, 0)}), *[(4.6 + .125 * i, {'base': {'r': (0, 4 if i % 2 else -4, 0)}}) for i in range(9)], (5.0, {'stalks': (0, -14, 0)}), (5.6, {'stalks': (0, 12, 0)}), (0, WIDE), (.5, SHUT), (1.5, SHUT), (1.6, WIDE), (2.9, WIDE), (3.05, SHUT), (3.3, SHUT), (3.45, WIDE), (3.65, {'lidL': (52, 0, 0), 'lidR': (52, 0, 0), 'pupL': {'s': 1}, 'pupR': {'s': 1}}), (3.8, {'lidL': (-14, 0, 0), 'lidR': (-14, 0, 0), 'pupL': {'s': 1.3}, 'pupR': {'s': 1.3}}), (5.6, {'lidL': (-14, 0, 0), 'lidR': (-14, 0, 0), 'pupL': {'s': 1.3}, 'pupR': {'s': 1.3}}), mous(-26, .5), mous(-26, 1.5), mous(0, 2.0), mous(10, 3.0), mous(30, 3.9), mous(30, 5.6), (3.3, {'jaw': T}), (3.8, {'jaw': (20, 0, 0)}), (5.6, {'jaw': (20, 0, 0)}), (.5, {'tail1': (14, 0, 0)}), (1.5, {'tail1': (14, 0, 0)}), (1.7, {'tail1': T})],
    feet={**{f: (lambda f, m, b: (lambda sp, sc: lambda t: sp(t) if t < 4.62 else tuple(p + q for p, q in zip(sc(t), sp(t)[:3] + (0, 0, 0))))(path([(0, (0, -.35 * b, 0)), (.25, (m * .3, -.35 * b, .35)), (.55, (-m * .55, -.35 * b, 0), 'in'), (2.2, (-m * .55, -.35 * b, 0)), (2.36, (0, -.35 * b, 0)), (2.58, (0, -.35 * b, 0)), (2.74, (m * .4, 0, .9), 'out'), (3.0, (0, -.4 * b, 0), 'in')]), stride(-4.2, .25, .5, .32, .5 if f in ('footaR', 'footbL') else 0, 0, 0, 0)))(f, -1 if 'L' in f else 1, 1 if 'b' in f[4] else 0) for f in FT},
        'bclaw': path([(0, FREE), (.25, (-.3, .3, 1, -30, -30, 0, 1)), (.55, (.1, -.2, -1.35, 78, 0, 20, 1), 'in'), (1.5, (.1, -.2, -1.35, 78, 0, 20, 1)), (2.3, (.3, .1, -.6, 40, 0, 0, 1)), (2.55, (.3, .3, -.2, 0, 0, 0, 1)), (2.74, (-.3, .3, .9, -20, -30, 0, 1)), (3.05, (.2, .1, .1, 0, 0, 0, 1)), (3.6, FREE), (3.95, (.25, .1, 1.35, -26, 0, 0, 1)), *[(4.2 + .24 * i, (.25 + (.5 if i % 2 else -.3), .1, 1.3, -20, 26 if i % 2 else -30, 0, 1)) for i in range(6)], (5.6, (.25, .1, 1.3, -20, 0, 0, 1))]),
        'sclaw': path([(0, FREE), (.25, (.3, .3, 1, -40, 0, 40, 1)), (.55, (.2, -.1, -1.5, 34, 0, -10, 1), 'in'), (1.5, (.2, -.1, -1.5, 34, 0, -10, 1)), (1.9, (-.2, 0, -.6, 10, 0, 40, 1)), (2.4, (-.1, .2, 0, 0, 0, 0, 1)), (2.74, (.3, .3, .9, -40, 0, 40, 1)), (3.05, (0, .1, .1, 0, 0, 0, 1)), (3.5, FREE), (5.6, FREE)])})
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

m = Model('lid'); PRO = [(.0, .0), (.05, .74), (.70, 1.36), (1.72, 1.58), (2.72, 1.34), (3.38, .72), (3.46, .0)]
ld = hull([(s * 2.0, y, z) for s in (1, -1) for y, z in PRO], VIO_L); ld.paint(VIO, lambda c, n: abs(n.x) > .9 or n.y < -.5); ld.paint(HOLE, lambda c, n: n.z < -.9); m.add(ld)
for x0, x1, k in ((-2.07, -1.70, 1.045), (-.24, .24, 1.04), (1.70, 2.07, 1.045)): m.add(hull([(x, 1.73 + (y - 1.73) * k, z * k - (.02 if z == 0 else 0)) for x in (x0, x1) for y, z in PRO], GO))
m.add(bar((4.12, .18, .24), (0, 3.50, .10), GO))
for i, x in enumerate((-1.30, -.65, 0, .65, 1.30)): m.add(fang(x, 3.46, .02, 1.05 if i in (0, 2, 4) else .8, -1))
for s in (1, -1):                                                               # the chest looks at whoever stands behind him
    e = [(-.40, -.10), (.0, -.26), (.40, -.06), (.36, .16), (-.06, .22), (-.40, .30)]; g = join(plate([(x * 1.22, z * 1.32) for x, z in e], .12, .05, VIO_D, GO), tile(e, 0, 0, C('#7dffe9', 'glow')).move(0, -.075, 0), tile([(-.10, -.18), (.10, -.18), (.08, .16), (-.08, .18)], 0, 0, HOLE).move(-.04, -.085, 0))
    m.add((g if s > 0 else flip(g)).rot(-44, 0, 0).rot(0, 0, 180).move(s * .95, 3.12, 1.08))
m.build(ao=.4, light=.08, reach=1.2, ground=False)
m = Model('coin'); m.add(coin()); m.build(ao=0)

# ------------------------------------------------------------------ and what fits him in the end
m = Model('teapot')
pt = loft([R((0, 0, 0), .78), R((0, 0, .14), .66), R((0, 0, .50), 1.24), R((0, 0, 1.10), 1.50), R((0, 0, 1.70), 1.30), R((0, 0, 2.05), 1.04, col=GO), R((0, 0, 2.18), 1.10), R((0, 0, 2.20), .96, col=HOLE), R((0, 0, 1.95), .90)], 12, CREAM, flat=True); pt.zigzag((0, 0, 1.16), (0, 0, 1), 1.5, .16, 12, below=TEAL); m.add(clean(pt))
m.add(loft([R((-1.25, 0, .95), .34, .30, col=TEAL), R((-1.90, 0, 1.25), .24, .22, col=CREAM), R((-2.15, 0, 1.85), .17, .16), R((-2.42, 0, 2.12), .22, .18, col=GO), R((-2.50, 0, 2.18), .16, .13)], 7, CREAM, side=(0, 1, 0)))
m.add(tube([(1.15, 0, 1.75), (1.85, 0, 1.95), (2.20, 0, 1.45), (1.95, 0, .85), (1.38, 0, .72)], [.12, .16, .17, .15, .12], 6, GO)); m.add(tile([(0, -.24), (.24, .02), (.25, .18), (.14, .25), (0, .16), (-.14, .25), (-.25, .18), (-.24, .02)], 0, 0, C('#ff5f86', 'satin')).scale(1.2).rot(20, 0, 0).move(0, -1.42, 1.52))
m.build(ao=.4, light=.08, ground=False)
m = Model('potlid'); m.add(loft([R((0, 0, 0), 1.06, col=GO), R((0, 0, .10), 1.10, col=CREAM), R((0, 0, .34), .66), R((0, 0, .44), .20, col=TEAL), R((0, 0, .58), .28), R((0, 0, .76), 0)], 12, CREAM, flat=True)); m.build(ao=.3, ground=False)
for o in bpy.data.objects: o.location = (0, 0, 0)                              # each piece hangs at its own origin
export('b_pinchalot_houses', clips=False)
