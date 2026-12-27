"""The place in front of the game -> assets/lobby.glb: a boxing ring on a small floating isle at the edge of Dawnfield.
The canvas is z = 0, the beans look to -Y (to the player). Objects: isle, ring, bag (hangs from its origin), bell, cloth (the two long flags), empties rack0..rack5 for the weapons."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_kit import *; import kb

NV, NV_D, CRE, CRE_D, COR, COR_D, TEA, TEA_D = '#2c2a55', '#1e1c3d', '#f4e6ca', '#dcc59b', C('#ff6b57', 'satin'), '#c9443c', C('#27b3a6', 'satin'), '#17807c'
GD, GD_D = C('#ffc83d', 'gold'), C('#c9812a', 'gold'); WD, WD_D = '#a9714a', '#6e4030'; q = random.Random(5); H = 3.3


def octo(h, c): return [(h, -h + c), (h, h - c), (h - c, h), (-h + c, h), (-h, h - c), (-h, -h + c), (-h + c, -h), (h - c, -h)]
def slab(poly, z0, z1, col, top=None, d=0):
    p = hull([(x * k, y * k, z) for z, k in ((z0, 1 + d), (z1, 1)) for x, y in poly], col)
    return p.paint_top(top) if top else p
def sheet(pts, z, col):
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in pts]); f[lay] = kb._paint_id(col); f.normal_update()
    if f.normal.z < 0: f.normal_flip()
    return Part(bm, None)
def star(n, r0, r1, turn=0): return [(sin(rad(turn + 180 * i / n)) * (r1 if i % 2 else r0), cos(rad(turn + 180 * i / n)) * (r1 if i % 2 else r0)) for i in range(2 * n)]
def disc(r, n=20, turn=0): return [(sin(2 * pi * (i + turn) / n) * r, cos(2 * pi * (i + turn) / n) * r) for i in range(n)]


# ------------------------------------------------------------------ the sign of the game: a fist, four beans for knuckles (x right, y up, about 1.7 wide)
def fist_shapes():
    F = []; X = [-.80, -.38, .05, .47]; W = [.37, .38, .37, .33]; T = [.55, .68, .64, .50]
    for x, w, t in zip(X, W, T): F.append([(x + .06, -.12), (x + w - .05, -.12), (x + w, .02), (x + w, t - .17), (x + w - .1, t), (x + .11, t), (x, t - .15), (x, .04)])
    F.append([(-.80, -.20), (.30, -.18), (.52, -.02 - .13), (.62, -.30), (.42, -.46), (-.30, -.50), (-.74, -.42)])                 # the thumb
    F.append([(-.62, -.56), (.40, -.53), (.46, -.60), (.40, -.92), (-.52, -.95), (-.66, -.70)])                                     # the wrist
    return F


# ------------------------------------------------------------------ the ring
r = Model('ring')
r.add(slab(octo(4.05, 1.15), -1.15, -.80, CRE_D, CRE, .03).jitter(.03, 2)); r.add(slab(octo(3.74, .98), -.84, -.14, NV_D)); r.add(slab(octo(3.90, 1.02), -.15, -.03, WD, WD_D))
for k in range(4):                                                      # the cloth around it, with teeth, and a sign in the middle of the front
    n = 11; w = 5.5; o = [(-w / 2, -.06), (w / 2, -.06)] + [(w / 2 - w * i / (n - 1), (-.74 if i % 2 else -.42) + q.uniform(-.03, .03)) for i in range(n)]
    p = plate(o, .07, .02, COR if k % 2 == 0 else TEA, COR_D if k % 2 == 0 else TEA_D).move(0, -3.82, 0); r.add(p.rot(0, 0, 90 * k))
    g = join(plate([(-w / 2, -.05), (w / 2, -.05), (w / 2, -.15), (-w / 2, -.15)], .1, .02, GD).move(0, -3.83, 0)); r.add(g.rot(0, 0, 90 * k))
    c = slab([(-.55, -.2), (.55, -.2), (.4, .2), (-.4, .2)], -.80, .02, NV, NV, .06).rot(0, 0, 45).move(3.33, -3.33, 0); r.add(c.rot(0, 0, 90 * k))
r.add(plate([(-.95, -.02), (.95, -.02), (1.08, -.36), (.7, -.92), (0, -1.12), (-.7, -.92), (-1.08, -.36)], .14, .05, NV, GD).move(0, -3.90, 0))
for f in fist_shapes(): r.add(plate([(x * .56, y * .56 - .50) for x, y in f], .06, .012, CRE).move(0, -4.0, 0))
# the canvas: layers of colour, a few millimetres apart
z = 0
for pts, col in ((octo(3.66, .92), CRE), (octo(3.36, .82), NV), (octo(3.24, .78), '#efdcb4'), (star(8, 2.75, 1.75, 0), '#e6cc9c'), (disc(1.62, 24), GD_D), (disc(1.54, 24), COR_D), (disc(1.42, 24), C('#f0604f'))): r.add(sheet(pts, z, col)); z += .006
for f in fist_shapes(): r.add(sheet([(x * 1.12, y * 1.12 + .10) for x, y in f], z, CRE))
# corner posts with cushions and lamps, ropes
P = 3.30
for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
    tall = 1.62; x, y = sx * P, sy * P; a = math.degrees(math.atan2(-sx, sy)); red = sx * sy > 0
    r.add(loft([R((x, y, -.1), .30, col=GD_D), R((x, y, .10), .25), R((x, y, .11), .185, col=NV, turn=8), R((x, y, .8), .165, turn=14), R((x, y, tall - .08), .15, turn=20), R((x, y, tall - .07), .235, col=GD), R((x, y, tall + .06), .25), R((x, y, tall + .12), .13)], 6, NV, flat=True))
    cu = box((.40, .20, 1.10), (0, 0, .78), .07, taper=(.92, .92), jit=.012, seed=int(10 + sx + 3 * sy), col=COR if red else TEA); cu = bands(cu, [(-1, COR if red else TEA), (.60, CRE), (.84, COR if red else TEA)], (.0, 0)); r.add(cu.move(0, -.26, 0).rot(0, 0, a).move(x, y, 0))
    r.add(crystal((x, y, tall + .08), (x, y, tall + .62), .135, 6, .5, .5, C('#ffd58a', 'glow')))
    for k in range(3): b = 2 * pi * k / 3 + .4; r.add(spike((x + cos(b) * .15, y + sin(b) * .15, tall + .04), (x + cos(b) * .10, y + sin(b) * .10, tall + .46), .045, 4, (cos(b) * .09, sin(b) * .09, 0), col=GD))
ROPES = ((.46, TEA), (.86, CRE), (1.26, COR))
for (ax, ay), (bx, by) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((-1, 1), (-1, -1))):
    A, B = V((ax * P, ay * P, 0)), V((bx * P, by * P, 0)); d = (B - A).normalized(); inn = V((-(ax + bx) / 2, -(ay + by) / 2, 0)) * .17
    for h, c in ROPES:
        z = V((0, 0, h)); a, b = A + d * .42 + inn + z, B - d * .42 + inn + z; r.add(tube([a.lerp(b, i / 6) - V((0, 0, .06 * 4 * (i / 6) * (1 - i / 6))) for i in range(7)], .042, 5, c)); yaw = math.degrees(math.atan2(d.y, d.x))
        for e, g in ((A + d * .12 + inn * .6 + z, a), (B - d * .12 + inn * .6 + z, b)): r.add(tube([e, g], [.05, .062], 4, GD_D))
    for t in (.33, .67): s = A.lerp(B, t) + inn; r.add(box((.05, .05, .92), (s.x, s.y, .83), .015, col=NV))
# a stool and a bucket in the corner at the back
r.add(join(loft([R((0, 0, .42), .25, turn=10), R((0, 0, .50), .27, turn=10), R((0, 0, .55), .22, col=COR, turn=10)], 7, WD, flat=True), *[tube([(cos(b) * .13, sin(b) * .13, .44), (cos(b) * .24, sin(b) * .24, 0)], .032, 4, WD_D) for b in (.5, 2.6, 4.7)]).move(2.35, 2.55, .02))
r.add(join(loft([R((0, 0, .0), .15, turn=4), R((0, 0, .10), .165, turn=4), R((0, 0, .11), .18, col=GD_D, turn=4), R((0, 0, .16), .185, turn=4), R((0, 0, .17), .175, col=C('#7f8fb5', 'metal'), turn=4), R((0, 0, .34), .21, turn=4), R((0, 0, .33), .17, col='#3d4a75', turn=4)], 8, C('#7f8fb5', 'metal'), flat=True), box((.34, .14, .05), (.05, 0, .37), .02, jit=.02, seed=4, col=CRE).rot(0, 18, 25)).move(1.82, 2.80, .02))
r.build(ao=.7, reach=.9, rays=24)

# ------------------------------------------------------------------ the isle
TURF, SIDE, TOP = '#7fc46a', '#4e9e58', -1.02; S = [7.4, 7.0, 7.5, 6.6, 7.1, 7.7, 6.8, 7.2, 7.6, 6.7, 7.3, 6.9, 7.5, 7.1]; n = len(S); sh = [s / 7 for s in S]
i = Model('isle')
rows = [(-10.2, .35, '#a99886'), (-8.9, 1.3, '#a99886'), (-7.4, 2.3, CRE_D), (-7.3, 2.5, '#d08a74'), (-6.7, 2.95, '#d08a74'), (-6.6, 2.75, CRE_D), (-4.9, 4.2, CRE_D), (-4.8, 4.5, '#e2b878'), (-4.2, 4.95, '#e2b878'), (-4.1, 4.7, CRE_D), (-2.6, 5.9, CRE), (-1.9, 6.3, CRE)]
i.add(loft([R((.3 * sin(z), .25 * cos(z * 1.7), z), k, col=c, turn=z * 5 % 9, shape=[v * (1 + q.uniform(-.09, .09)) for v in sh]) for z, k, c in rows] + [R((0, 0, -1.72), 6.95, col=SIDE, zig=.30, shape=sh), R((0, 0, TOP - .06), 6.8, col=TURF, shape=sh), R((0, 0, TOP + .05), 5.6, shape=sh), R((0, 0, TOP + .06), 1)], n, CRE, flat=True))
for k in range(6): b = k * 1.05 + .3; rr = q.uniform(1.2, 3.6); i.add(crystal((cos(b) * rr, sin(b) * rr, -7.0 + rr * .9), (cos(b) * rr * 1.1, sin(b) * rr * 1.1, -8.6 - q.random() + rr * .9), .28, 5, .6, .5, C('#5fd8e8', 'gem')))
i.add(sheet([(p.x, p.y) for p in jag(circle(0, 0, 5.35, 26, 0, .2, 3), .22, 4)], TOP + .075, '#d9c08f'))        # the ground around the ring is worn
# the stand of the punching bag, to the right behind the ring
BX, BY = 2.75, 5.0; base = TOP + .05
i.add(join(loft([R((0, 0, 0), .42, .34, sq=4), R((0, 0, .16), .36, .28, sq=4)], 8, WD_D, flat=True), tube([(0, 0, .1), (.04, 0, 1.8), (0, 0, 3.3)], [.13, .11, .10], 6, WD), tube([(-.12, 0, 3.12), (-1.36, 0, 3.22)], [.10, .075], 5, WD), tube([(0, 0, 2.35), (-.72, 0, 3.12)], .06, 4, WD_D), box((.2, .24, .16), (0, 0, 3.32), .04, col=GD_D), box((.12, .2, .2), (-1.36, 0, 3.22), .03, col=GD_D)).move(BX, BY, base))
# the rack for the weapons, to the left behind the ring
RX, RY = -1.55, 5.05
for s in (-1, 1): i.add(join(box((.14, .5, .12), (0, 0, .06), .03, col=WD_D), tube([(0, .12, .05), (0, .04, 1.25)], [.075, .06], 5, WD), spike((0, .04, 1.2), (0, .04, 1.48), .075, 5, col=GD)).move(RX + s * 1.62, RY, base))
i.add(join(box((3.5, .10, .13), (0, .05, 1.02), .03, jit=.01, seed=3, col=WD), box((3.4, .16, .10), (0, -.06, .24), .03, jit=.01, seed=5, col=WD_D)).move(RX, RY, base))
i.build(ao=.62, reach=2.2, rays=22, ground=False)
for k in range(6): empty(f'rack{k}', (RX - 1.32 + k * .53, RY - .05, base + .30))
# the poles of the flags stand behind the ring
for name, s in (('L', -1), ('R', 1)): empty('flag' + name, (s * 4.35, 4.5, base + 5.1))
m = Model('poles')
for s in (-1, 1): m.add(join(loft([R((0, 0, 0), .34), R((0, 0, .3), .28), R((0, 0, .31), .10, col=WD), R((.03, 0, 3), .085), R((0, 0, 5.3), .065), R((0, 0, 5.32), .13, col=GD), R((0, 0, 5.42), .13), R((0, 0, 5.75), 0)], 6, WD_D, flat=True), tube([(-.08 * s, -.02, 5.12), (-1.36 * s, -.02, 5.06)], [.045, .035], 4, GD_D)).move(s * 4.35, 4.5, base))
for s in (-1, 1):                                                       # small flags from the poles down to the edge of the isle
    a, b = V((s * 4.35, 4.5, base + 4.9)), V((s * 6.7, -1.2, base + 1.55)); m.add(rope(a, b, .5, .02, WD_D, 6)); d = b - a
    for k in range(9): t = (k + .8) / 9.6; pt = a + d * t - V((0, 0, .5 * 4 * t * (1 - t))); m.add(plate([(-.17, 0), (.17, 0), (.02, -.46)], .03, .01, (COR, CRE, TEA, GD)[k % 4]).rot(0, 0, math.degrees(math.atan2(d.y, d.x))).move(pt))
    m.add(tube([(s * 6.7, -1.2, base - .1), (s * 6.7, -1.2, base + 1.6)], [.07, .05], 5, WD)); m.add(crystal((s * 6.7, -1.2, base + 1.58), (s * 6.7, -1.2, base + 1.95), .1, 6, .5, .5, C('#ffd58a', 'glow')))
m.build(ao=.5, reach=.8, ground=False, rays=16)

# ------------------------------------------------------------------ the long flags: strips that JavaScript lets wave (hang from their top, 0..-3.3)
def flag(name, c, d, s):
    f = Model(name); w = .56; rows = 9; L = 3.3
    for k in range(rows):
        z0, z1 = -L * k / rows, -L * (k + 1) / rows; last = k == rows - 1; pts = [(-w, z0), (w, z0), (w, z1)] + ([(w * .5, z1 - .02), (0, z1 + .30), (-w * .5, z1 - .02)] if last else []) + [(-w, z1)]
        for y, flip in ((-.012, False), (.012, True)):
            bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); fa = bm.faces.new([bm.verts.new((x, y, z)) for x, z in pts]); fa[lay] = kb._paint_id(c if 0 < k < rows - 1 else d); fa.normal_update()
            if (fa.normal.y > 0) != flip: fa.normal_flip()
            f.add(Part(bm, None))
    for g in fist_shapes(): f.add(plate([(x * .5, y * .5 - 1.5) for x, y in g], .02, .004, CRE).move(0, -.016, 0))
    f.add(plate([(0, -.42), (.16, -.6), (0, -.78), (-.16, -.6)], .02, .004, GD).move(0, -.016, 0)); f.add(plate([(0, -2.3), (.16, -2.48), (0, -2.66), (-.16, -2.48)], .02, .004, GD).move(0, -.016, 0))
    f.build(ao=0, ground=False)
flag('cloth_L', COR, COR_D, 1); flag('cloth_R', TEA, TEA_D, -1)

# ------------------------------------------------------------------ the bag: hangs from its origin
b = Model('bag'); L0 = -.55
b.add(loft([R((0, 0, L0 - .02), .10, col=GD_D), R((0, 0, L0 - .10), .30, col=NV, turn=6), R((0, 0, L0 - .30), .335, col=COR, turn=9), R((.01, 0, L0 - .72), .33, turn=5), R((.01, 0, L0 - .73), .345, col=CRE, turn=5), R((0, 0, L0 - .92), .345, turn=2), R((0, 0, L0 - .93), .33, col=COR, turn=2), R((0, 0, L0 - 1.35), .34, turn=-3), R((0, 0, L0 - 1.36), .35, col=NV, turn=-3), R((0, 0, L0 - 1.52), .31, turn=-5), R((0, 0, L0 - 1.58), .1, turn=-5)], 9, COR, flat=True))
for k in range(3): a_ = 2 * pi * k / 3; b.add(tube([(0, 0, -.03), (cos(a_) * .24, sin(a_) * .24, L0 - .07)], .018, 4, C('#8f9cc0', 'metal')))
b.add(plate([(-.12, .10), (.10, .13), (.13, -.09), (-.09, -.12)], .03, .01, GD).rot(0, 0, 12).move(.03, -.345, L0 - 1.14))      # a patch
b.build(ao=.5, ground=False)

# ------------------------------------------------------------------ the bell, turns around its origin
g = Model('bell'); g.add(loft([R((0, 0, .02), .05), R((0, 0, -.04), .12), R((0, 0, -.16), .17), R((0, 0, -.27), .21), R((0, 0, -.34), .27), R((0, 0, -.36), .22, col=GD_D), R((0, 0, -.2), .14)], 9, GD, flat=True)); g.add(gem(.055, .1, 6, (0, 0, -.38), NV)); g.build(ao=.5, ground=False)
empty('bell_at', (3.3 + .34, -.9, 1.02)); empty('bag_at', (BX - 1.36, BY, base + 3.14))
export('lobby')
