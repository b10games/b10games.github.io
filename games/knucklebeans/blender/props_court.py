"""Things of the map THE DROWNED COURT -> assets/props_court.glb (one object each, on z = 0). First the building blocks that the four regions share: corals, weed, shells, marble, arms of an octopus."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *

SAND, SAND_L, SAND_D = '#a99a84', '#b9aa93', '#938570'
LAWN, LAWN_L, LAWN_D = '#598c7c', '#6da28a', '#477670'
REEF, REEF_D, REEF_L, REEF_V = '#648b9c', '#395f7a', '#8fb2b4', '#6a6ea2'
MARB, MARB_L, MARB_D, MARB_F = '#d8d0c4', '#f5ebde', '#a3aebb', '#a3a3a0'
PINK, PINK_L, PINK_D, PEACH, PEACH_L, PEACH_D, VIOL, VIOL_L, VIOL_D = '#ff7f9a', '#ffc4c8', '#cf4f7c', '#ffb06a', '#ffe0a8', '#d9784f', '#b06ad8', '#dcaaf0', '#8a56bc'
AQUA, PEARL, WARM = C('#8ffff0', 'soft'), C('#e6c4d4', 'soft'), C('#ffd48a', 'glow')
WEED, WEED_L, WEED_D, NACRE, NACRE_D, BRASS, GOLD_, DRIFT_, DRIFT_D = '#3f9a86', '#6cc49a', '#26706e', C('#ffe6da', 'satin'), C('#ff9aa8', 'satin'), C('#d8a94e', 'gold'), C('#f0c86a', 'gold'), '#9a7a66', '#6b5058'


def turned(d, tilt, a):
    """a direction that leaves `d` by `tilt` degrees, to the side `a`"""
    u = d.orthogonal().normalized(); w = d.cross(u); return (d * cos(rad(tilt)) + (u * cos(rad(a)) + w * sin(rad(a))) * sin(rad(tilt))).normalized()


def bow(pts, step=.8):
    """a soft line in space through points"""
    P = [V(p) for p in pts]; n = len(P); out = []
    for i in range(n - 1):
        a, b, c, d = (P[max(0, min(n - 1, i + k))] for k in (-1, 0, 1, 2)); m = max(1, round((c - b).length / step))
        for k in range(m): t = k / m; out.append(((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return out + [P[-1]]


def look(part, n, at):
    """a part that was made looking to -Y (front) now looks along n"""
    return part.mat(V((0, -1, 0)).rotation_difference(V(n).normalized()).to_matrix().to_4x4()).move(at)


# ------------------------------------------------------------------ corals
def horn(seed, h, cols, levels=3, spread=40, thick=.060):
    """antler coral: limbs that fork at sharp angles and turn up again, every end is light"""
    q = random.Random(seed); P = []; main, light, dark = cols
    def limb(a, d, l, r, k):
        b = a + d * l; t = q.uniform(0, 60)
        if not k: P.append(spike(a, b, r, 5, (d.orthogonal() * l * .05), 2, main, light, .55, r * .35, turn=t, full=.3)); return
        P.append(loft([R(a - d * r * .3, r * (1.35 if k == levels else 1.04), col=dark if k == levels else main, turn=t), R(a.lerp(b, .5) + d.orthogonal() * r * q.uniform(-.35, .35), r * .92, col=main, turn=t + 10), R(b, r * .84, turn=t + 20), R(b + d * r * .5, r * .3, turn=t + 20)], 6, main)); n = 3 if k == levels else 2; o = q.uniform(0, 360)
        for i in range(n): e = turned(d, spread * q.uniform(.85, 1.15), o + i * 360 / n + q.uniform(-16, 16)); limb(b - d * r * .2, (e + V((0, 0, .42))).normalized(), l * q.uniform(.66, .84), r * .72, k - 1)
    limb(V((0, 0, -.2)), V((q.uniform(-.12, .12), q.uniform(-.12, .12), 1)).normalized(), h * .33, h * thick, levels)
    return join(*P, *[spike((0, 0, h * .03), (cos(a) * h * .14, sin(a) * h * .14, -.12), h * .042, 5, col=dark, segs=1) for a in (.5, 2.5, 4.6)])


def fan(seed, h, cols, levels=4, spread=21, w=.040):
    """sea fan: a flat tree in one plane, its branches fork again and again"""
    q = random.Random(seed); P = []; main, light, dark = cols
    def limb(a, g, l, r, k, y):
        b = a + V((sin(rad(g)) * l, y, cos(rad(g)) * l)); c = dark if k > levels - 1 else main; s = V((cos(rad(g)), 0, -sin(rad(g))))
        P.append(loft([R(a, r, r * .55, col=c), R(a.lerp(b, .55) + s * q.uniform(-.06, .06) * l, r * .88, r * .5), R(b, r * .78 if k else 0, r * .42 if k else 0, col=light if not k else c)] if k else [R(a, r, r * .5, col=main), R(a.lerp(b, .4), r * 1.12, r * .55, col=light), R(b, 0)], 4, c, side=s))
        for d in ((-1, 1) if k else ()): limb(b - (b - a) * .04, g * .94 + d * spread * q.uniform(.75, 1.2), l * q.uniform(.68, .92), r * .76, k - 1, q.uniform(-.03, .03) * h)
    P.append(loft([R((0, 0, -.3), h * .10, h * .08, col=dark), R((0, 0, h * .05), h * .06, h * .05)], 6, dark, flat=True))
    for g in (-30, 2, 32): limb(V((0, 0, h * .02)), g + q.uniform(-4, 4), h * .26, h * w, levels - 1, 0)
    return join(*P)


def shelf(r, h, at, cols, n=12, seed=1, tilt=(0, 0), ry=None):
    """a plate of coral: jagged rim, light on top with a dark heart, dark below"""
    q = random.Random(seed); main, light, dark = cols; S = [(1.08 if i % 2 else .93) + q.uniform(-.07, .07) for i in range(n)]; ry = ry or r; t = q.uniform(0, 60)
    p = loft([R((0, 0, -h * 1.7), r * .20, ry * .20, col=dark, turn=t), R((0, 0, -h * .12), r * .97, ry * .97, col=main, turn=t, shape=S, zig=-h * .12), R((0, 0, h * .30), r, ry, col=light, turn=t, shape=S, zig=h * .16), R((0, 0, h * .42), r * .80, ry * .80, col=main, turn=t, shape=S, zig=h * .10), R((0, 0, h * .30), r * .36, ry * .36, turn=t), R((0, 0, h * .12), 0)], n, main, flat=True)
    return p.rot(tilt[0], tilt[1], 0).move(at)


def disc(r, h, at, cols, n=9, seed=1, tilt=(0, 0)):
    """the same for places further away: 45 triangles"""
    q = random.Random(seed); main, light, dark = cols; S = [(1.10 if i % 2 else .92) + q.uniform(-.07, .07) for i in range(n)]; t = q.uniform(0, 60)
    return loft([R((0, 0, -h * 1.5), r * .22, col=mix(main, dark, .5), turn=t), R((0, 0, 0), r, col=light, turn=t, shape=S, zig=h * .14), R((0, 0, h * .30), r * .72, col=main, turn=t, shape=S), R((0, 0, h * .12), 0)], n, main, flat=True).rot(tilt[0], tilt[1], 0).move(at)


def table(seed, h, cols, n=3):
    """table coral: plates one above the other on a crooked stem, light on top"""
    q = random.Random(seed); main, light, dark = cols; w = h * .52; x = y = 0; P = []; path = [(0, 0, -.3)]
    for i in range(n):
        t = (i + 1) / n; x, y = x + q.uniform(-.10, .10) * h, y + q.uniform(-.10, .10) * h; z = h * (.24 + .72 * t ** .9); r = w * (1.08 - .30 * i) * q.uniform(.92, 1.08); a = q.uniform(0, 360) if i < n - 1 else 0; k = r * (.42 if i < n - 1 else .05)
        cx, cy = x + cos(rad(a)) * k, y + sin(rad(a)) * k; path.append((x, y, z)); P.append(shelf(r, h * .115, (cx, cy, z), cols, 12, seed * 5 + i, (q.uniform(-6, 6), q.uniform(-6, 6))))
    return join(loft([R(p, h * (.075 - .016 * i) * (1.5 if i == 0 else 1), col=dark, turn=i * 14) for i, p in enumerate(path)], 6, dark, flat=True), *P)


def tubes(seed, h, cols, n=6):
    """tube sponges: open pipes with a light rim"""
    q = random.Random(seed); main, light, dark = cols; P = [boulder((h * .7, h * .62, h * .28), seed, dark, n=12)]
    for i in range(n):
        a = i * 2.4 + q.uniform(-.3, .3); d = h * .19 * math.sqrt(i) * .95; k = h * (1 - .11 * i) * q.uniform(.85, 1.05); r = h * .105 * q.uniform(.85, 1.15); o = V((cos(a) * d, sin(a) * d, 0)); l = V((cos(a) * .10 * i ** .5, sin(a) * .10 * i ** .5, 1)).normalized() * k
        P.append(loft([R(o + V((0, 0, -.1)), r * .7, col=dark), R(o + l * .45, r * .95, col=main, turn=15, zig=r * .25), R(o + l * .93, r * 1.18, col=light, turn=30), R(o + l, r * 1.22, turn=30), R(o + l * .985, r * .80, col='#4a3440', turn=30), R(o + l * .80, r * .4, turn=30)], 6, main))
    return join(*P)


def rose(seed, r, cols):
    """lettuce coral: a rose of cut leaves"""
    q = random.Random(seed); main, light, dark = cols; P = [chunk((r * 1.0, r * 1.0, r * .7), 12, seed, dark, (0, 0, r * .18))]
    for j, (n, tilt, l, z) in enumerate(((6, 60, 1.0, .10), (5, 34, .92, .20), (3, 12, .78, .30))):
        for i in range(n):
            a = 360 * (i + j * .5) / n + q.uniform(-7, 7); w = r * .56 * l; o = [(-w * .45, 0), (w * .45, 0), (w, r * .46 * l), (w * .5, r * .92 * l), (0, r * .78 * l), (-w * .5, r * q.uniform(.85, 1.0) * l), (-w, r * .44 * l)]
            P.append(plate(o, r * .08, r * .03, main if j else dark, light if j else main).rot(tilt, 0, 0).rot(0, 0, a).move(cos(rad(a - 90)) * r * .12, sin(rad(a - 90)) * r * .12, r * z))
    return join(*P)


def brain(seed, r, cols, n=14):
    """brain coral: a dome with a maze of furrows"""
    q = random.Random(seed); main, light, dark = cols; S = [(1.05 if i % 2 else .95) + q.uniform(-.04, .04) for i in range(n)]; Z = ((-.15, .96, dark), (.16, 1.03, light), (.34, 1.0, dark), (.42, .95, light), (.58, .84, dark), (.65, .76, light), (.76, .56, dark), (.80, .46, light), (.88, 0, light))
    return loft([R((0, 0, r * z), r * k, col=c, shape=S, zig=r * .07 * (k > .1), turn=0) for i, (z, k, c) in enumerate(Z)], n, main, flat=True)


def anemone(seed, r, cols, n=11, h=1.0):
    """a cup full of thick arms that wave"""
    q = random.Random(seed); body, arm_, tip = cols; P = [loft([R((0, 0, -.1), r * .62, col=body), R((0, 0, r * .30 * h), r * .5, turn=14, zig=r * .05), R((0, 0, r * .52 * h), r * .64, turn=28), R((0, 0, r * .50 * h), r * .4, turn=28)], 8, body, flat=True)]
    for i in range(n + 5):
        o = i < n; m = n if o else 5; a = 2 * pi * (i + (0 if o else .5)) / m + q.uniform(-.14, .14); R0 = r * (.50 if o else .24); l = r * (1.15 if o else 1.35) * q.uniform(.82, 1.1); b = V((cos(a) * R0, sin(a) * R0, r * .46 * h)); t = b + V((cos(a) * l * (.72 if o else .26), sin(a) * l * (.72 if o else .26), l * (.78 if o else 1.0))); P.append(spike(b, t, r * .115, 4, (cos(a) * r * .20, sin(a) * r * .20, -r * .05), 3, arm_, tip, .70, 0, 1, seed=i, full=.35))
    return join(*P)


def reefstone(kind):
    if kind == 'a': return join(boulder((3.2, 2.6, 2.5), 31, REEF, REEF_L, REEF_D, 22), boulder((1.5, 1.3, 1.1), 8, REEF_D, REEF, None, 14).move(1.7, -.8, 0), shelf(1.15, .28, (-1.0, -.9, 1.15), (PINK, PINK_L, PINK_D), 10, 4, (8, -14)), shelf(.75, .22, (-.55, -1.25, .62), (PEACH, PEACH_L, PEACH_D), 9, 7, (10, -6)))
    if kind == 'b': return boulder((1.15, .95, .75), 12, REEF, REEF_L, REEF_D, 14)
    return join(boulder((2.6, 2.2, 3.4), 19, REEF_D, REEF, None, 20), boulder((1.9, 1.7, 2.0), 23, REEF, REEF_L, REEF_D, 16).move(1.35, .35, 0), shelf(1.0, .26, (-.95, -.75, 1.9), (VIOL, VIOL_L, VIOL_D), 10, 14, (10, -12)), shelf(.8, .22, (-1.1, -.3, 1.15), (VIOL, VIOL_L, VIOL_D), 9, 15, (4, -16)))


# ------------------------------------------------------------------ weed and small things on the ground
def leaf(b, t, w, col, side, bend=.0):
    """a cut blade with a ridge: 8 triangles"""
    b, t, s = V(b), V(t), V(side).normalized() * w; m = b.lerp(t, .46) + V((0, 0, bend)); n = (t - b).cross(s).normalized() * w * .35; bm = bmesh.new(); f = bm.faces.layers.int.new('c'); v = [bm.verts.new(p) for p in (b, m - s, t, m + s, m + n, m - n * .6)]; c = kb._paint_id(col)
    for ids in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)): x = bm.faces.new([v[j] for j in ids]); x[f] = c
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


KELP = ('#3f8a4a', '#7fb04a', '#c4c85a')
def kelp(seed, h, n=3, cols=KELP, gap=1.5, w=.50, ln=2.7, stem='#2f6a44', foot=REEF_D):
    """a bundle of kelp as high as a tower: long leaves left and right of every stalk"""
    q = random.Random(seed); P = [boulder((1.7, 1.5, .8), seed, foot, n=12)]
    for k in range(n):
        a = 2.1 * k + q.uniform(-.4, .4); x, y = cos(a) * .45 * (k > 0), sin(a) * .45 * (k > 0); H = h * (1 - .17 * k) * q.uniform(.92, 1.04); m = max(4, int(H / 3)); C0 = lambda z, x=x, y=y, a=a, H=H: V((x + sin(z * .55 + a) * .30 + cos(a) * z * .035, y + cos(z * .47 + a) * .30 + sin(a) * z * .035, z))
        P.append(loft([R(C0(H * i / m), .13 * (1 - .72 * i / m) + .02, col=stem) for i in range(m + 1)], 4, stem, flat=True)); z = 1.0 + .4 * k; j = 0; u = q.uniform(0, 6)
        while z < H:
            f = z / H; u += 2.5 + q.uniform(-.5, .5); d = V((cos(u), sin(u), 0)); l = ln * (.65 + .55 * math.sin(pi * min(1, f * 1.1))) * q.uniform(.85, 1.15); b = C0(z); c = cols[0 if f < .45 and j % 3 else 1 if f < .82 or j % 2 else 2]; P.append(leaf(b, b + d * l * .72 + V((0, 0, l * .72)), w * q.uniform(.85, 1.15), c, (-d.y, d.x, .25 * (1 if j % 2 else -1)), .12)); z += gap * q.uniform(.75, 1.2); j += 1
        t = C0(H); P.append(leaf(t, t + V((q.uniform(-.4, .4), q.uniform(-.4, .4), ln)), w, cols[2], (1, .3, 0)))
    return join(*P)


def star(r, col, mid, tilt=0):
    """a starfish"""
    return loft([R((0, 0, -.05), r * .5, shape=[1.9, .62] * 5), R((0, 0, r * .10), r * .5, shape=[1.95, .66] * 5), R((0, 0, r * .30), r * .12, col=mid), R((0, 0, r * .34), 0)], 10, col, flat=True).rot(tilt, 0, 0)


def eels(seed, n=5, cols=('#f0b45c', '#fff0c8', '#c9784a')):
    """garden eels: thin necks out of the sand, all look the same way"""
    q = random.Random(seed); P = []
    for i in range(n):
        a = i * 2.4; x, y = cos(a) * .42 * i ** .5, sin(a) * .42 * i ** .5; h = q.uniform(.75, 1.25); P.append(tube([(x, y, -.2), (x, y + .06, h * .5), (x, y - .02, h * .85), (x, y - .20, h)], [.07, .075, .08, .085], 5, cols[i % 3 // 2 * 2])); P.append(chunk((.17, .32, .17), 10, i, cols[1], (x, y - .30, h + .01))); P += [chunk((.05, .07, .07), 6, 3, INK, (x + s * .075, y - .32, h + .05)) for s in (-1, 1)]
    return join(*P)


# ------------------------------------------------------------------ shells
def valve(r, cols, ribs=8, spread=66, deep=.20, seed=1, rows=(.0, .17, .36, .55, .73, .88, 1.0)):
    """one half of a scallop, standing on its hinge (origin), the hollow side to -Y. cols: outside 1 and 2, inside, heart, rim"""
    q = random.Random(seed); o1, o2, inn, heart, rim = cols; n = ribs * 2; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); G = []
    for s in (-1, 1):
        rowsv = []
        for j, t in enumerate(rows):
            row = []
            for i in range(n + 1): u = i / n * 2 - 1; a = rad(u * spread); e = 1 if i % 2 else -1; t1 = t + .020 * e * (0 < j < len(rows) - 1); L = r * (1 - .13 * u * u) * (.07 + .93 * t1) * (1 + .034 * e * t1 * t1); y = r * deep * math.sin(pi * min(1, .06 + .88 * t1)) * (1 - .35 * u * u) + r * .032 * e * t1 + s * r * (.026 - .013 * t1); row.append(bm.verts.new((sin(a) * L, y, cos(a) * L)))
            rowsv.append(row)
        G.append(rowsv)
    def face(v, c): x = bm.faces.new(v); x[lay] = kb._paint_id(c)
    m = len(rows) - 1; F, B = G
    for j in range(m):
        for i in range(n): face((F[j][i], F[j][i + 1], F[j + 1][i + 1], F[j + 1][i]), heart if j < 2 else rim if j == m - 1 else inn if j % 2 else mix(inn, heart, .34)); face((B[j][i + 1], B[j][i], B[j + 1][i], B[j + 1][i + 1]), rim if j == m - 1 else (o1, o2)[j % 2])
        for i, s in ((0, 1), (n, 0)): face((F[j][i], F[j + 1][i], B[j + 1][i], B[j][i]) if s else (F[j + 1][i], F[j][i], B[j][i], B[j + 1][i]), rim)
    for i in range(n): face((F[-1][i], F[-1][i + 1], B[-1][i + 1], B[-1][i]), rim); face((F[0][i + 1], F[0][i], B[0][i], B[0][i + 1]), o1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return join(Part(bm, None), plate([(-r * .30, -r * .03), (r * .30, -r * .03), (r * .25, r * .13), (r * .07, r * .17), (-r * .07, r * .17), (-r * .25, r * .13)], r * .10, r * .015, o1, rim).move(0, r * .035, 0))


SHELL1 = (PEACH_D, PEACH, NACRE, NACRE_D, PINK_L)
class Turban:
    """a spiral shell that stands on its wide end; its mouth looks to -Y at x = a * R. at(turn in degrees back from the mouth, height on the tube in degrees) -> point and direction outwards"""
    def __init__(self, r, turns=3.1, k=.60, n=9, seg=13, a=.54, c=.50, up=1.5): self.r, self.turns, self.k, self.n, self.seg, self.a, self.c, self.up = r, turns, k, n, seg, a, c, up
    def at(self, turn, g, out=1.0):
        s = self.k ** (turn / 360); e = V((cos(rad(turn)), sin(rad(turn)), 0)); f = out * (1 + .13 * max(0, 1 - abs(g - 48) / 26)); p = e * self.r * s * (self.a + self.c * f * cos(rad(g))) + V((0, 0, self.r * (self.c * .92 + self.up * (1 - s) + self.c * s * f * sin(rad(g))))); return p, (e * cos(rad(g)) + V((0, 0, sin(rad(g))))).normalized()
    def part(self, cols, seed=1, flame=3):
        """cols: base, bands, stripes, lip"""
        c0, c1, c2, lip = cols; q = random.Random(seed); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); N, n = int(self.turns * self.seg), self.n; rows = []
        for i in range(N + 1): rows.append([bm.verts.new(self.at(i * 360 / self.seg, (j + (i % 2) * .5) * 360 / n + 8, 1 + q.uniform(-.02, .02))[0]) for j in range(n)])
        def face(v, c): x = bm.faces.new(v); x[lay] = kb._paint_id(c)
        for i in range(N):
            a, b = rows[i], rows[i + 1]
            for j in range(n):
                k = (j + 1) % n; g = (j + .5) * 360 / n % 360; band = c1 if 28 < g < 72 or g > 318 else c0; st = c2 if i % flame == 0 and (g < 75 or g > 300) else band
                if i % 2: face((a[j], b[k], b[j]), st); face((a[j], a[k], b[k]), band)
                else: face((a[j], a[k], b[j]), st); face((a[k], b[k], b[j]), band)
        tip = bm.verts.new(self.at(self.turns * 360 + 40, 90)[0])
        for j in range(n): face((rows[-1][j], rows[-1][(j + 1) % n], tip), c1)
        L = [rows[0]]                                                    # the lip of the mouth: turned out, thick, light
        for o, d in ((1.20, -.02), (1.24, -.075), (1.0, -.085), (.90, .02)): L.append([bm.verts.new(self.at(0, j * 360 / n + 8, o)[0] + V((0, d * self.r, 0))) for j in range(n)])
        for a, b in zip(L, L[1:]):
            for j in range(n): k = (j + 1) % n; face((a[j], b[j], b[k], a[k]), lip)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)
    def mouth(self, col, deep=.02):
        """a wall that closes the mouth"""
        P = [self.at(0, j * 360 / self.n + 8, .93)[0] + V((0, deep * self.r, 0)) for j in range(self.n)]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new(p) for p in P]); f.normal_update(); f.normal.y > 0 and f.normal_flip(); return Part(bm, col)


def porthole(r=.5, glow=WARM, rim=BRASS):
    """a round window that looks to -Y"""
    return join(loft([R((0, 0, 0), r * 1.32, col=rim), R((0, 0, r * .30), r * 1.22), R((0, 0, r * .30), r * .92), R((0, 0, r * .10), r * .88, col=glow), R((0, 0, r * .10), 0)], 10, rim, flat=True).rot(90, 0, 0), box((r * 1.8, r * .12, r * .14), (0, -r * .20, 0), .01, col=rim), box((r * .14, r * .12, r * 1.8), (0, -r * .20, 0), .01, col=rim))


def ammonite(r, cols, turns=2.4, n=8, seg=14, seed=1, thick=.30):
    """a flat spiral shell that stands on its edge, seen from the front (-Y)"""
    c0, c1, c2 = cols; k = .46; N = int(turns * seg); q = random.Random(seed); rows = []; bm = bmesh.new(); lay = bm.faces.layers.int.new('c')
    for i in range(N + 1):
        s = k ** (i / seg); a = rad(-60 + i * 360 / seg); e = V((cos(a), 0, sin(a))); rib_ = 1.07 if i % 2 else .95; rows.append([bm.verts.new(e * r * s * (.66 + .34 * rib_ * cos(2 * pi * (j + .5) / n)) + V((0, r * thick * s * rib_ * sin(2 * pi * (j + .5) / n), 0))) for j in range(n)])
    def face(v, c): x = bm.faces.new(v); x[lay] = kb._paint_id(c)
    for i in range(N):
        for j in range(n): face((rows[i][j], rows[i][(j + 1) % n], rows[i + 1][(j + 1) % n], rows[i + 1][j]), (c0, c1)[i % 2] if i % 6 else c2)
    face(rows[0], '#5a4450'); face(rows[-1], c1); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


# ------------------------------------------------------------------ marble of the sunken court
def slab(w, d, h, z, col=MARB, bev=.08): return box((w, d, h), (0, 0, z + h / 2), bev, col=col)
def column(h, r=.6, seed=1, broken=0, cols=(MARB, MARB_L, MARB_D), n=12, weed=LAWN, head=True):
    """a fluted column: foot, shaft, a head that opens like a shell; broken: ends jagged at this share of its height"""
    m, l, d = cols; q = random.Random(seed); F = [1.0, .87]; H = h * (broken or 1); P = [slab(r * 3.1, r * 3.1, .75, -.4, d, .09), loft([R((0, 0, .34), r * 1.42, col=l), R((0, 0, .50), r * 1.44), R((0, 0, .66), r * 1.12)], n, l, flat=True)]
    Z = [.62] + ([.62 + q.uniform(.5, 1.1)] if weed else []) + [H * .5, H - (0 if broken else r * 1.5)]; rs = [R((0, 0, z), r * (1.04 - .20 * z / h), col=(weed if weed and i == 0 else m), shape=F, zig=(.28 if i == 1 and weed else 0), turn=0) for i, z in enumerate(Z)]
    if broken: rs[-1] = R((0, 0, H), r * (1.04 - .2 * broken), col=l, shape=F, rot=(q.uniform(10, 26), q.uniform(-22, 22), 0), zig=r * .22); rs.append(R((q.uniform(-.2, .2) * r, 0, H + r * .12), r * .4, col=l))
    P.append(loft(rs, n, m, flat=True))
    if not broken and head: P += [loft([R((0, 0, h - r * 1.55), r * .80, col=l), R((0, 0, h - r * 1.40), r * 1.0, col=l), R((0, 0, h - r * 1.30), r * .88, col=m), R((0, 0, h - r * .45), r * 1.46, col=l, shape=[1.12, .92], zig=r * .06), R((0, 0, h - r * .40), r * 1.1)], n, l, flat=True), slab(r * 2.9, r * 2.9, r * .42, h - r * .42, l, .06)]
    return join(*P)


def stones(pts, t, d, cols, gap=.03, seed=1, key=None):
    """an arch of cut stones along points in the plane x z (from left to right): t thick, d deep. key: colour of the stone at the top"""
    q = random.Random(seed); P = [V((p[0], 0, p[1])) for p in pts]; n = len(P); N = []; out = []
    for i in range(n): e = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); N.append(V((-e.z, 0, e.x)))
    for i in range(n - 1):
        a, b = P[i].lerp(P[i + 1], gap), P[i + 1].lerp(P[i], gap); k = key and i == (n - 1) // 2; g = 1.35 if k else q.uniform(.96, 1.06); y = d / 2 * (1.14 if k else q.uniform(.95, 1.03)); out.append(hull([p + m * s + V((0, w * y, 0)) for p, m in ((a, N[i]), (b, N[i + 1])) for s in (0, t * g) for w in (-1, 1)], key if k else cols[i % len(cols)]))
    return join(*out)


def round_arch(w, rise, n=9): return [(-cos(pi * i / n) * w / 2, sin(pi * i / n) * rise) for i in range(n + 1)]
def pointed(w, rise, n=4):
    """a gothic arch: two bows that meet in a point"""
    R0 = (rise * rise + w * w / 4) / w; g = math.asin(min(1, rise / R0)); L = [(-w / 2 + R0 - cos(g * i / n) * R0, sin(g * i / n) * R0) for i in range(n + 1)]; return L + [(-x, z) for x, z in reversed(L[:-1])]


def urn(seed=1, h=1.5, plant=(PINK, PINK_L, PINK_D), cols=(MARB, MARB_L, MARB_D)):
    m, l, d = cols; r = h * .36; P = [slab(r * 1.5, r * 1.5, h * .16, -.05, d, .04), loft([R((0, 0, h * .10), r * .42, col=l), R((0, 0, h * .20), r * .30, col=m), R((0, 0, h * .42), r * .82, zig=h * .02), R((0, 0, h * .66), r * 1.0, col=l), R((0, 0, h * .72), r * .82, col=m), R((0, 0, h * .84), r * .86, col=l), R((0, 0, h * .92), r * 1.12, shape=[1.06, .94]), R((0, 0, h * .90), r * .7, col=SAND_D)], 10, m, flat=True)]
    if plant: q = random.Random(seed); P += [spike((0, 0, h * .85), (cos(a) * h * .42 * k, sin(a) * h * .42 * k, h * (1.25 + .35 * (1 - k))), h * .085, 5, (cos(a) * .1, sin(a) * .1, -.05), 2, plant[0], plant[1], .55, h * .02, turn=i * 9, full=.4) for i, (a, k) in enumerate([(i * 1.05 + q.uniform(-.2, .2), 1) for i in range(6)] + [(i * 2.1 + .4, .4) for i in range(3)])]
    return join(*P)


def planter(w, d, h=1.0): return join(slab(w * 1.06, d * 1.1, .5, -.3, MARB_D), slab(w, d, h, .1, MARB, .07), box((w * 1.10, d * 1.16, .22), (0, 0, h + .10), .06, col=MARB_L), *[fanplate(h * .62).move(0, s * d * .5, .20) for s in (-1, 1)])
def fanplate(r, cols=(MARB_L, MARB_D), t=.12, n=5):
    """a small carved scallop"""
    o = [(-r * .16, 0), (r * .16, 0)] + [(sin(rad(a)) * r * k, cos(rad(a)) * r * k) for i, a in enumerate((62, 46, 31, 15, 0, -15, -31, -46, -62)) for k in ((1.0 if i % 2 == 0 else .84),)]; return plate(o, t, .02, *cols)


# ------------------------------------------------------------------ the Empress, in marble or cut out of coral
def arm(pts, r0, r1, col, light=None, n=6, step=.8, inner=None, power=.85):
    """one arm of an octopus: thick where it begins, thin where it ends, light on the side of the suckers (below, or towards the point `inner`)"""
    L = bow(pts, step); m = len(L) - 1; p = tube(L, [r0 + (r1 - r0) * (i / m) ** power for i in range(m + 1)], n, col); p.bm.normal_update()
    if light: p.paint(light, (lambda c, k: k.z < -.45) if inner is None else (lambda c, k: k.dot((V(inner) - c).normalized()) > .55))
    return p


def curled(a, r, z, up=.9, size=1.0, tight=.55):
    """points of an arm that leaves the middle in the direction a (radians), lies on the ground and rolls up at its end"""
    e = V((cos(a), sin(a), 0)); s = V((-sin(a), cos(a), 0)); w = size * tight; o = e * r; return [e * .35 * size + V((0, 0, z)), e * .85 * size + V((0, 0, z * .62)), e * r * .62 + V((0, 0, .16 * size)), o + s * .12 * size + V((0, 0, .15 * size)), o + e * w * .75 + s * .2 * size + V((0, 0, up * .45 * size)), o + e * w * .35 + s * .22 * size + V((0, 0, up * .95 * size)), o - e * w * .20 + s * .2 * size + V((0, 0, up * .78 * size)), o - e * w * .02 + s * .16 * size + V((0, 0, up * .46 * size))]


def empress(cols=(MARB, MARB_L, MARB_D), gold=BRASS, seed=1, lid=INK):
    """a statue of Empress Octavia, about 3.6 m high with her crown: chin up, eyes closed, eight arms, one with a fan and one with a cup"""
    m, l, d = cols; q = random.Random(seed); P = [loft([R((0, 0, .35), .95, .90, col=d), R((0, 0, .75), .66, .62, col=m), R((0, .02, 1.15), .78, .72, col=m), R((0, .16, 1.75), 1.02, .94, col=l, zig=.05), R((0, .42, 2.45), .98, .90, col=m), R((0, .70, 3.0), .62, .56, col=l), R((0, .84, 3.25), .18)], 9, m, flat=False)]
    for i in range(8):
        a = rad(22.5 + i * 45 + q.uniform(-6, 6))
        if i in (5, 6): continue
        P.append(arm(curled(a, q.uniform(1.6, 2.1), .72, q.uniform(.7, 1.1)), .34, .07, m, l, 6, .42))
    P.append(arm([(.4, -.5, .8), (1.0, -.95, .85), (1.35, -1.25, 1.35), (1.15, -1.45, 1.95), (.95, -1.5, 2.15)], .30, .11, m, l, 6, .42)); P.append(arm([(-.4, -.5, .8), (-1.05, -.8, .7), (-1.6, -1.0, 1.2), (-1.65, -1.1, 1.8), (-1.45, -1.2, 2.1)], .30, .11, m, l, 6, .42))
    P += [fanplate(.95, (l, d), .10).rot(0, 24, 0).move(-1.5, -1.25, 2.05), loft([R((0, 0, 0), .12, col=l), R((0, 0, .08), .30), R((0, 0, .36), .36, col=m), R((0, 0, .34), .28)], 8, l, flat=True).move(.95, -1.5, 2.2)]
    for s in (-1, 1): P += [box((.52, .16, .10), (0, 0, 0), .03, col=lid).rot(18, s * 9, s * 24).move(s * .40, -.72, 1.62), box((.62, .24, .15), (0, 0, 0), .04, col=l).rot(18, s * 14, s * 24).move(s * .42, -.68, 1.90)]
    P += [ring(.13, .055, 7, 4, col=d).rot(80, 0, 0).move(0, -.80, 1.28), loft([R((0, 0, 0), .60, col=gold), R((0, 0, .22), .66), R((0, 0, .2), .5)], 10, gold, flat=True).rot(-22, 0, 0).move(0, .45, 2.82)] + [spike((cos(a) * .58, sin(a) * .58, .1), (cos(a) * .82, sin(a) * .82, .78 if i % 2 else .56), .14, 4, col=gold, segs=2, full=.4).rot(-22, 0, 0).move(0, .45, 2.82) for i, a in enumerate([k * pi / 4 + .39 for k in range(8)])]
    return join(*P)


# ------------------------------------------------------------------ hedges of coral, cut into shapes, on marble boxes
def swan(c=(PINK, PINK_L, PINK_D)):
    P = [planter(3.4, 2.0), tones(loft([R((0, 2.3, 3.0), .12), R((0, 1.7, 2.35), .72, .52), R((0, .5, 2.0), 1.22, .92), R((0, -.7, 2.05), 1.12, .90), R((0, -1.5, 2.45), .62, .62), R((0, -1.8, 2.7), .2)], 8, c[0]), *c)]
    P += [tones(arm([(0, -1.2, 2.3), (0, -2.0, 3.0), (0, -2.0, 3.9), (0, -1.45, 4.6), (0, -1.45, 5.3), (0, -1.95, 5.65)], .56, .32, c[0], None, 7, .7), *c), chunk((.72, 1.0, .74), 16, 5, c[0], (0, -2.15, 5.72)), spike((0, -2.5, 5.68), (0, -3.25, 5.42), .24, 5, col=PEACH, segs=2)]
    for s in (-1, 1): P.append(plate([(-1.5, 0), (-.7, -.5), (.6, -.45), (1.5, .45), (2.45, 1.55), (1.75, 1.45), (1.95, 2.25), (1.15, 1.85), (1.05, 2.65), (.35, 1.95), (-.1, 2.35), (-.75, 1.25)], .36, .09, c[0], c[1]).rot(0, 0, 90).rot(0, s * 20, 0).move(s * 1.0, .1, 2.35))
    return join(*P)


def crown_hedge(c=(PEACH, PEACH_L, PEACH_D), g=(PINK, PINK_L, PINK_D)):
    P = [planter(2.9, 2.9), tones(chunk((2.4, 2.4, 1.5), 20, 4, VIOL, (0, 0, 2.1)), VIOL, VIOL_L, VIOL_D), loft([R((0, 0, 1.25), 1.40, col=c[2]), R((0, 0, 1.55), 1.50, col=c[0]), R((0, 0, 2.05), 1.56, col=c[1]), R((0, 0, 2.25), 1.60, col=c[1]), R((0, 0, 2.25), 1.2)], 12, c[0], flat=True)]
    for i in range(6): a = i * pi / 3; e = V((cos(a), sin(a), 0)); P += [spike(e * 1.42 + V((0, 0, 2.1)), e * 1.95 + V((0, 0, 4.0)), .60, 5, e * .12, 2, c[0], c[1], .55, .12, .55, full=.3), chunk((.52, .52, .52), 12, i, g[0], e * 1.98 + V((0, 0, 4.15)))]
    return join(*P)


def teapot(c=(VIOL, VIOL_L, VIOL_D)):
    P = [planter(2.7, 2.2), tones(blob((1.65, 1.6, 1.28), (0, 0, 2.55), 2, .06, 16, 3, c[0]), *c), tones(loft([R((0, 0, 3.55), 1.0), R((0, 0, 3.8), .92), R((0, 0, 4.0), .4), R((0, 0, 4.12), .22)], 9, c[0], flat=True), *c), chunk((.55, .55, .5), 12, 2, PEACH, (0, 0, 4.4))]
    return join(*P, tones(arm([(-1.3, 0, 2.2), (-2.1, 0, 2.5), (-2.35, 0, 3.2), (-2.9, 0, 3.75)], .46, .22, c[0], None, 7, .5), *c), tones(ring(.82, .20, 12, 6, c[0]).rot(90, 0, 0).move(1.75, 0, 2.65), *c))


# ------------------------------------------------------------------ what moves by itself (js/world/maps/court.js puts it there)
def clam(top):
    """a giant clam, its hinge at the origin, open to -Y: the lower half with the pearl, or the upper half"""
    p = valve(2.6, ('#8d7fb0', '#b9a6cf', C('#7fe0d8', 'satin'), C('#4fb8c4', 'satin'), '#e9d8ee'), 4, 74, .30, 5, (.0, .3, .62, .86, 1.0)).rot(90, 0, 0)      # now lies flat, hollow side up
    return p.move(0, 0, .06) if top else join(p.scale(1, 1, -1), loft([R((0, 0, -.62), .1), R((0, 0, -.42), .42), R((0, 0, 0), .58), R((0, 0, .42), .42), R((0, 0, .58), .1)], 9, PEARL, flat=True, stagger=True).move(0, -1.35, .10))


def ray():
    """a big gentle ray, looks to -Y; the wings beat in the shader"""
    top, low, edge = '#4a78a8', '#eef4f0', '#365c8c'; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); X = (0, .55, 1.25, 2.1, 2.9); F = (-1.35, -1.10, -.72, -.10, .62); Bk = (1.45, 1.20, .85, .62, .78); T = (.34, .27, .15, .07, .0); U, D = {}, {}
    for s in (-1, 1):
        for i, (x, f, b, t) in enumerate(zip(X, F, Bk, T)):
            for j, (y, h) in enumerate(((f, .0), (f * .45 + b * .55 - .55, 1.0), (b, .0))):
                k = (s * i if i else 0, j)
                if k not in U: U[k] = bm.verts.new((s * x, y, t * h + .02)); D[k] = bm.verts.new((s * x, y, -t * h * .7 - .02))
    def face(v, c):
        try: x = bm.faces.new(v); x[lay] = kb._paint_id(c)
        except ValueError: pass
    for i in range(-4, 4):
        for j in range(2): c = edge if abs(i + .5) > 3 else top; face((U[i, j], U[i + 1, j], U[i + 1, j + 1], U[i, j + 1]), c); face((D[i, j + 1], D[i + 1, j + 1], D[i + 1, j], D[i, j]), low)
        face((U[i, 0], D[i, 0], D[i + 1, 0], U[i + 1, 0]), edge); face((U[i + 1, 2], D[i + 1, 2], D[i, 2], U[i, 2]), edge)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return join(Part(bm, None), tube([(0, 1.3, 0), (0, 2.6, .02), (0, 4.4, .06)], [.10, .05, .005], 4, edge), *[spike((s * .34, -1.15, 0), (s * .30, -1.85, -.10), .13, 4, (s * .08, 0, 0), 2, edge) for s in (-1, 1)], *[chunk((.10, .16, .12), 7, 2, INK, (s * .50, -.92, .10)) for s in (-1, 1)], *[plate([(0, 0), (.35, .1), (.16, .32)], .02, .005, low).rot(-90, 0, 0).scale(s, 1, 1).move(s * .35, .1, .30) for s in (-1, 1)])


def sock(c1, c2, s=1.0):
    """hangs from the origin; stripes"""
    p = plate([(-.16, 0), (.16, 0), (.17, -.55), (.52, -.72), (.56, -.92), (.40, -1.02), (-.06, -.98), (-.17, -.74)], .13, .035, c1); [p.cut((0, 0, z), (0, 0, 1)) for z in (-.10, -.26, -.42, -.58)]; p.paint(c2, lambda c, n: -.26 < c.z < -.10 or -.58 < c.z < -.42 or c.x > .34); return join(p, box((.07, .16, .16), (0, 0, .02), .01, col=DRIFT_)).scale(s)


def ladder(h, w=.8): return join(*[box((.11, .09, h), (s * w / 2, 0, h / 2), .02, col=DRIFT_) for s in (-1, 1)], *[box((w, .08, .09), (0, 0, .4 + i * .55), .02, col=DRIFT_D) for i in range(int((h - .3) / .55))])
def shears(): return join(*[join(plate([(-.05, 0), (.10, 0), (.16, .9), (.03, 1.35), (-.07, .8)], .05, .02, STEEL, '#ffffff').rot(0, s * 9, 0), tube([(0, 0, 0), (s * .16, 0, -.35), (s * .30, 0, -.75)], .05, 5, DRIFT_), ring(.15, .045, 8, 4, '#e4506a').rot(90, 0, 0).move(s * .33, 0, -.90)) for s in (-1, 1)], chunk((.12, .16, .12), 8, 1, BRASS))
def can(c=C('#4fa8a8', 'satin'), l=C('#8fd8cc', 'satin')):
    """a watering can, its spout to -X"""
    return join(loft([R((0, 0, 0), .52, col=c), R((0, 0, .20), .55, col=l), R((0, 0, .36), .54, col=c), R((0, 0, .80), .46), R((0, 0, .86), .50, col=l), R((0, 0, .94), .50), R((0, 0, .90), .38, col='#2a4a5a')], 10, c, flat=True), tube([(-.42, 0, .25), (-.95, 0, .50), (-1.30, 0, .98)], [.15, .10, .08], 6, c), loft([R((0, 0, 0), .09, col=c), R((0, 0, .18), .26, col=l), R((0, 0, .22), .24)], 8, c).aim((-1, 0, .9), 0, (-1.28, 0, .94)), ring(.40, .055, 12, 5, l).rot(90, 0, 0).scale(1, 1, 1.15).move(.42, 0, .62))


def chorister():
    """an eel of the choir: a ruff around its neck, eyes closed, its mouth round"""
    a, l = '#e2a25e', '#ffe9bc'; P = [tube([(0, 0, -.4), (0, .05, .5), (0, .02, 1.0), (0, -.06, 1.5)], [.17, .15, .16, .20], 6, a), loft([R((0, .02, 1.02), .16, col=MARB_L), R((0, 0, 1.10), .50, zig=.08), R((0, 0, 1.24), .46, zig=-.08), R((0, -.02, 1.26), .16)], 14, MARB_L, flat=True), chunk((.46, .70, .46), 18, 4, l, (0, -.26, 1.70)).paint(a, lambda c, n: n.z > .35 or c.y > -.1)]
    P += [ring(.10, .045, 7, 4, '#c96a5a').rot(84, 0, 0).move(0, -.60, 1.62), chunk((.17, .05, .17), 7, 1, INK, (0, -.585, 1.62))] + [box((.13, .04, .035), (0, 0, 0), .01, col=INK).rot(0, s * 16, s * 30).move(s * .17, -.47, 1.80) for s in (-1, 1)]
    return join(*P)


def lantern(kind):
    """hangs from the origin on its chain: 'g' a censer of the cathedral, 's' a lantern of a ship"""
    gothic = kind == 'g'; glow, metal, L = (C('#e6ff9a', 'glow'), BRASS, 2.6) if gothic else (C('#9dffc0', 'glow'), C('#6f7f8f', 'metal'), 1.5); n = 6 if gothic else 5
    P = [box((.07, .07, .34), (0, 0, -.2 - i * .42), .02, col=metal).rot(0, 0, 45 * (i % 2)) for i in range(int(L / .42))]
    P += [loft([R((0, 0, -L + .12), .05), R((0, 0, -L - .10), .16), R((0, 0, -L - .34), .50, zig=.03), R((0, 0, -L - .42), .46)], n, metal, flat=True), loft([R((0, 0, -L - .40), .36), R((0, 0, -L - .74), .42), R((0, 0, -L - 1.12), .28)], n, glow, flat=True), loft([R((0, 0, -L - 1.08), .32), R((0, 0, -L - 1.20), .40), R((0, 0, -L - 1.36), .16), R((0, 0, -L - 1.70), 0)], n, metal, flat=True)]
    return join(*P, *[tube([(cos(a) * .44, sin(a) * .44, -L - .38), (cos(a) * .50, sin(a) * .50, -L - .74), (cos(a) * .36, sin(a) * .36, -L - 1.14)], .035, 3, metal) for a in [2 * pi * (i + .5) / n for i in range(n)]])


# ------------------------------------------------------------------ what lies around where ships sank
WOOD, WOOD_L, WOOD_D, IRON, IRON_L, CLOTH, CLOTH_D = '#6f5a58', '#8d7263', '#4d424e', C('#4f5f78', 'metal'), C('#7f93ae', 'metal'), '#93a1b8', '#6b7a98'
def cannon():
    """on its little wagon, looks to -Y"""
    P = [loft([R((0, 1.25, 1.0), .05, col=IRON_L), R((0, 1.12, 1.0), .16), R((0, .98, 1.0), .14, col=IRON), R((0, .90, 1.0), .36), R((0, .74, 1.0), .40, col=IRON_L), R((0, .66, 1.0), .36, col=IRON), R((0, -.10, 1.02), .32, col=IRON_L), R((0, -.20, 1.02), .32, col=IRON), R((0, -1.45, 1.06), .24, col=IRON_L), R((0, -1.52, 1.06), .33), R((0, -1.76, 1.06), .31), R((0, -1.76, 1.06), .18, col=INK), R((0, -1.3, 1.05), .16)], 8, IRON)]
    P += [plate([(-.75, .28), (1.05, .28), (1.05, .62), (.62, .62), (.62, .86), (.14, .86), (.14, 1.06), (-.42, 1.06), (-.75, .8)], .16, .03, WOOD, WOOD_L).rot(0, 0, 90).move(s * .42, 0, 0) for s in (-1, 1)] + [box((1.0, .16, .16), (0, y, .34), .02, col=WOOD_D) for y in (-.5, .75)]
    return join(*P, *[loft([R((s * .56, y, .27), .27, col=WOOD_L), R((s * .72, y, .27), .27)], 8, WOOD_D) for s in (-1, 1) for y in (-.5, .75)])


def barrel(): return loft([R((0, 0, 0), .42, col=WOOD_D), R((0, 0, .16), .50, col=IRON), R((0, 0, .27), .54, col=WOOD), R((0, 0, .62), .60, col=WOOD_L), R((0, 0, .98), .54, col=IRON), R((0, 0, 1.09), .50, col=WOOD_D), R((0, 0, 1.25), .42), R((0, 0, 1.25), .36, col=WOOD), R((0, 0, 1.19), .34)], 9, WOOD, flat=True)
def crate(): return join(box((1.12, 1.12, 1.12), (0, 0, .58), .03, col=WOOD), *[box((1.24, 1.24, .17), (0, 0, z), .03, col=WOOD_L) for z in (.10, 1.08)], *[box((.17, .17, .9), (x * .54, y * .54, .58), .02, col=WOOD_L) for x in (-1, 1) for y in (-1, 1)], *[box((.15, .06, 1.12), (0, 0, 0), .02, col=WOOD_D).rot(0, 42, 0).move(0, -.58, .58).rot(0, 0, a) for a in (0, 90, 180)])
def chest(full=1):
    """a treasure chest that nobody closed"""
    b = C('#c9a35a', 'gold'); P = [box((1.7, 1.05, .80), (0, 0, .42), .05, (1.06, 1.08), col=WOOD)] + [box((.16, 1.16, .84), (x, 0, .43), .02, (1.06, 1.08), col=b) for x in (-.6, .6)] + [box((1.86, 1.2, .10), (0, 0, .82), .02, col=b), box((.30, .10, .34), (0, -.60, .72), .02, col=b)]
    lid = plate([(-.60, 0), (.60, 0), (.54, .28), (.32, .48), (0, .56), (-.32, .48), (-.54, .28)], 1.84, .04, WOOD_L, b).rot(0, 0, 90); P.append(lid.move(0, -.60, 0).rot(-74 if full else -16, 0, 0).move(0, .60, .88))
    if full: P += [chunk((1.45, .9, .62), 26, 5, C('#ffd45e', 'gold'), (0, 0, .92)), gem(.17, None, 6, (.36, -.22, 1.24), C('#ff5f7f', 'gem')), gem(.14, None, 6, (-.30, -.10, 1.28), C('#5fc4ff', 'gem')), loft([R((-.5, .1, 1.14), .15), R((-.5, .1, 1.18), .24), R((-.5, .1, 1.40), .27), R((-.5, .1, 1.38), .2)], 7, C('#ffe9a8', 'gold'), flat=True).rot(0, 18, 0)]
    return join(*P)


def sail(seed=1):
    """what is left of a sail; hangs from its upper edge"""
    q = random.Random(seed); o = [(-2.7, .1), (2.7, .1), (2.55, -1.6), (2.7, -3.1), (1.9, -2.7), (1.55, -4.6), (.9, -3.5), (.35, -5.2), (-.35, -3.9), (-1.0, -4.4), (-1.3, -2.6), (-2.1, -3.6), (-2.3, -1.9)]; return join(plate(o, .07, .02, CLOTH, CLOTH_D), plate([(-1.9, -.5), (-.9, -.45), (-1.0, -1.5), (-1.75, -1.4)], .10, .02, CLOTH_D), plate([(.7, -1.6), (1.6, -1.5), (1.5, -2.4), (.8, -2.5)], .10, .02, '#7f6a8a'), *[box((.12, .16, .3), (x, 0, .14), .02, col=WOOD_L) for x in (-2.4, -1.2, 0, 1.2, 2.4)])


# ------------------------------------------------------------------ the court of the Empress
def jelly(c, l, core):
    """a jellyfish that works as a chandelier; the origin is the rim of its bell"""
    g = BRASS; P = [loft([R((0, 0, -.05), 1.75, col=l), R((0, 0, .10), 2.05, col=c, zig=.10), R((0, 0, .75), 1.92, zig=.06), R((0, 0, 1.45), 1.38, col=l), R((0, 0, 1.95), .62), R((0, 0, 2.15), 0)], 12, c, flat=True), loft([R((0, 0, -.55), 0), R((0, 0, -.25), .55), R((0, 0, .15), .62)], 7, core, flat=True), ring(2.10, .09, 12, 4, g).move(0, 0, .12), loft([R((0, 0, 2.05), .26, col=g), R((0, 0, 2.3), .34), R((0, 0, 2.75), 0)], 6, g, flat=True)]
    for i in range(6): a = i * pi / 3; e = V((cos(a), sin(a), 0)); P += [tube([e * 1.0 + V((0, 0, -.1)), e * 1.15 + V((0, 0, -1.2)), e * .95 + V((0, 0, -2.4)), e * 1.1 + V((0, 0, -3.8 - (i % 2)))], [.26, .22, .15, .02], 4, l if i % 2 else c), loft([R(e * 2.12 + V((0, 0, .02)), .02), R(e * 2.12 + V((0, 0, -.18)), .13), R(e * 2.12 + V((0, 0, -.42)), 0)], 5, C('#fff2dc', 'glow'), flat=True)]
    return join(*P)


def lord(kind):
    """spectators in their boxes, all with a ruff"""
    c, l, d = {'a': ('#f09a5c', '#ffe6c0', '#c0603f'), 'b': ('#4fb8b4', '#d8fff0', '#2f7f94'), 'c': ('#b06ad8', '#f0d4ff', '#7a44ac')}[kind]; w = {'a': .62, 'b': 1.0, 'c': .74}[kind]; h = {'a': 2.5, 'b': 1.8, 'c': 2.1}[kind]
    RUFF = C('#b4acd8', 'soft'); P = [loft([R((0, 0, -.2), w * .85, col=d), R((0, 0, .35), w * 1.05, col=c), R((0, 0, h * .40), w * .80), R((0, 0, h * .46), w * .55)], 9, c, flat=True), loft([R((0, 0, h * .42), w * .5, col=RUFF), R((0, 0, h * .46), w * 1.55, zig=.10), R((0, 0, h * .53), w * 1.45, zig=-.10), R((0, 0, h * .55), w * .5)], 16, RUFF, flat=True)]
    P += [loft([R((0, 0, h * .50), w * .55, col=l), R((0, -.06, h * .66), w * .86, w * .92), R((0, -.02, h * .72), w * .88, w * .92, col=c, zig=.05), R((0, .04, h * .88), w * .66), R((0, .05, h * 1.0), w * .16)], 10, c, flat=True), ring(w * .20, w * .10, 8, 4, d).rot(84, 0, 0).move(0, -w * .95, h * .62)]
    P += [plate([(0, 0), (w * .9, w * .5), (w * .7, -w * .05), (w * .85, -w * .5), (w * .1, -w * .35)], .08, .02, d, l).scale(s, 1, 1).rot(0, 0, s * 24).move(s * w * .80, .05, h * .30) for s in (-1, 1)]
    for s in (-1, 1): P += [chunk((w * .42, w * .20, w * .46), 10, 2, C('#e8e4f4', 'soft'), (s * w * .42, -w * .78, h * .76)), chunk((w * .20, w * .12, w * .24), 8, 1, INK, (s * w * .38, -w * .89, h * .75)), box((w * .52, w * .20, w * .16), (0, 0, 0), .03, col=c).rot(0, s * (14 if kind != 'b' else -10), 0).move(s * w * .43, -w * .80, h * .76 + w * .22)]
    if kind == 'a': P += [chunk((w * .8, w * .8, w * .7), 12, k, '#f4f0ff', (x * w, y * w, z)) for k, (x, y, z) in enumerate(((0, .1, h * 1.0), (.62, .15, h * .86), (-.62, .15, h * .86), (.70, .2, h * .68), (-.70, .2, h * .68)))]
    if kind == 'b': P += [spike((0, .1, h * .95), (.35, .3, h * 1.55), .16, 4, (.12, .1, 0), 3, PINK, PINK_L, .5, flat=.4), loft([R((0, 0, h * .93), w * .55, col=PINK_D), R((0, 0, h * 1.0), w * .5), R((0, 0, h * 1.02), w * .1)], 8, PINK, flat=True), fanplate(.75, (PINK_L, PINK_D), .06).rot(0, -24, 0).move(-w * 1.0, -w * .75, h * .24)]
    if kind == 'c': P += [loft([R((0, 0, h * .93), w * .92, col=INK), R((0, 0, h * .96), w * .92), R((0, 0, h * .96), w * .56), R((0, 0, h * 1.03), w * .57, col=GOLD_), R((0, 0, h * 1.09), w * .57, col=INK), R((0, 0, h * 1.36), w * .64), R((0, 0, h * 1.36), w * .1)], 9, INK, flat=True).rot(0, 9, 0), ring(w * .30, .035, 9, 3, GOLD_).rot(90, 0, 0).move(w * .42, -w * .94, h * .76)]
    return join(*P)


CORALS = {'pink': (PINK, PINK_L, PINK_D), 'peach': (PEACH, PEACH_L, PEACH_D), 'viol': (VIOL, VIOL_L, VIOL_D), 'cream': ('#f2dcc0', '#fff6e4', '#c9a08c'), 'red': ('#e4506a', '#ff9f98', '#9c2f5c')}
OWN = {
    'tree_horn_a': lambda: horn(3, 7.0, CORALS['peach']), 'tree_horn_b': lambda: horn(8, 4.6, CORALS['pink'], 2, 42, .068), 'tree_fan_a': lambda: fan(4, 6.0, CORALS['pink']), 'tree_fan_b': lambda: fan(9, 3.6, CORALS['viol'], 3),
    'tree_table_a': lambda: table(5, 5.6, CORALS['viol']), 'tree_table_b': lambda: table(12, 3.8, CORALS['peach']), 'tubes_a': lambda: tubes(4, 2.6, ('#f2c14e', '#fff0b8', '#b5793f')), 'rose_a': lambda: rose(6, 1.5, CORALS['pink']), 'brain_a': lambda: brain(3, 1.25, ('#c8a56a', '#e6cf98', '#a07a58')),
    'soft_anem_a': lambda: anemone(3, .62, (VIOL_D, VIOL_L, C('#fff0f6', 'satin'))), 'soft_anem_b': lambda: anemone(5, .5, (PEACH_D, PEACH, PEACH_L), 9), 'soft_fan': lambda: fan(21, 1.5, CORALS['red'], 3, 24, .05), 'soft_eel': lambda: eels(2), 'soft_star': lambda: star(.42, PEACH_D, PEACH_L), 'soft_shell': lambda: valve(.42, (PEACH, PINK, NACRE, NACRE_D, PEACH_L), 3, 62, .22, 2, (.0, .5, 1.0)).rot(-68, 0, 0).move(0, 0, .04),
    'grass_w': lambda: tuft(1, [WEED, WEED_L], 7, .75, .45, .07), 'grass_x': lambda: tuft(4, [WEED_D, WEED], 6, .55, .6, .07), 'reef_a': lambda: reefstone('a'), 'reef_b': lambda: reefstone('b'), 'reef_c': lambda: reefstone('c'),
    'sway_kelp_a': lambda: kelp(3, 17), 'sway_kelp_b': lambda: kelp(8, 11, 3), 'soft_hang_sock_a': lambda: sock('#e4506a', '#fff0dc'), 'soft_hang_sock_b': lambda: sock('#4f86c8', '#ffd98a'), 'soft_hang_censer': lambda: lantern('g'), 'soft_hang_light': lambda: lantern('s'), 'soft_choir': chorister, 'cannon_a': cannon, 'barrel_a': barrel, 'crate_a': crate, 'chest_a': chest, 'chest_c': lambda: chest(0), 'soft_hang_sail': sail, 'soft_jelly_a': lambda: jelly(C('#4fc8e8', 'soft'), C('#a8f6ff', 'soft'), C('#e0ffff', 'glow')), 'soft_jelly_b': lambda: jelly(C('#e070c8', 'soft'), C('#ffc0ec', 'soft'), C('#fff0fa', 'glow')), 'soft_lord_a': lambda: lord('a'), 'soft_lord_b': lambda: lord('b'), 'soft_lord_c': lambda: lord('c'), 'x_clam': lambda: clam(0), 'x_clamtop': lambda: clam(1), 'x_ray': ray,
}
if __name__ == '__main__': props(OWN, 'props_court')
