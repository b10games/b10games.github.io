"""Things that stand on the map THE DROWNED COURT many times -> assets/props_court.glb (one object each, on z = 0)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *

SAND, SAND_L, SAND_D, REEF, REEF_D, REEF_L = '#dcc79c', '#ead8b0', '#c4a880', '#6a8fa0', '#3f6a84', '#93b4b8'
MARB, MARB_L, MARB_D = '#dfe0d6', '#f4efe2', '#aebcc0'
PINK, PINK_L, PINK_D, PEACH, PEACH_L, PEACH_D, VIOL, VIOL_L, VIOL_D = '#ff7f9a', '#ffc4c8', '#cf4f7c', '#ffb06a', '#ffe0a8', '#d9784f', '#b06ad8', '#dcaaf0', '#7a44ac'
AQUA, WEED, WEED_L, WEED_D = C('#8ffff0', 'soft'), '#3f9a86', '#6cc49a', '#26706e'


def turned(d, tilt, a):
    """a direction that leaves `d` by `tilt` degrees, to the side `a`"""
    u = d.orthogonal().normalized(); w = d.cross(u); return (d * cos(rad(tilt)) + (u * cos(rad(a)) + w * sin(rad(a))) * sin(rad(tilt))).normalized()


# ------------------------------------------------------------------ corals
def horn(seed, h, cols, levels=2, lean=.12):
    """antler coral: thick limbs that fork at sharp angles, every end is light"""
    q = random.Random(seed); P = []; main, light, dark = cols
    def limb(a, d, l, r, k, side):
        b = a + d * l; m = a.lerp(b, .5) + d.orthogonal().normalized() * r * q.uniform(-.3, .3); t = q.uniform(0, 60)
        if not k: P.append(spike(a, b + d * l * .25, r, 6, segs=2, col=main, tipcol=light, at=.52, zig=r * .32, full=.55, turn=t)); return
        P.append(loft([R(a - d * r * .4, r * (1.25 if k == levels else 1.0), col=dark if k == levels else main, turn=t), R(m, r * .92, col=main, turn=t + 12), R(b, r * .86, turn=t + 24), R(b + d * r * .55, r * .3, turn=t + 24)], 6, main))
        n = 3 if k == levels else 2; o = q.uniform(0, 360)
        for i in range(n): e = turned(d, q.uniform(34, 50) if n == 3 else q.uniform(26, 40), o + i * 360 / n + q.uniform(-18, 18)); e = (e + V((0, 0, .35))).normalized(); limb(b - d * r * .2, e, l * q.uniform(.66, .86), r * .70, k - 1, i)
    limb(V((0, 0, -.2)), V((lean, lean * .4, 1)).normalized(), h * .36, h * .085, levels, 0)
    return join(*P, *[spike((0, 0, h * .03), (cos(a) * h * .16, sin(a) * h * .16, -.12), h * .05, 5, col=dark, segs=1) for a in (.5, 2.5, 4.6)])


def fan(seed, h, cols, n=6):
    """sea fan: flat flames side by side with gaps between them"""
    q = random.Random(seed); main, light, dark = cols; P = [loft([R((0, 0, -.3), h * .075, h * .06, col=dark), R((.02, 0, h * .10), h * .05, h * .045), R((0, 0, h * .24), h * .06, h * .035)], 6, dark, flat=True)]
    for i in range(n):
        a = (i / (n - 1) - .5) * 128 + q.uniform(-4, 4); l = h * (1 - abs(a) / 165) * q.uniform(.78, .95); w = h * .115; o = []
        for k in range(5): t = k / 5; o.append((w * (.34 + .9 * math.sin(pi * min(1, t * 1.15 + .12))) * (1.22 if k % 2 else .8), l * (.06 + t * .94)))
        p = plate([(-w * .16, 0), (w * .16, 0)] + o + [(q.uniform(-.1, .1) * w, l)] + [(-x * q.uniform(.85, 1.1), z + l * .06) for x, z in reversed(o)], h * .035, h * .012, main, light)
        p.zigzag((0, 0, l * .60), (0, 0, 1), w, l * .05, 5, above=light); P.append(p.rot(q.uniform(-7, 7), a, 0).move(sin(rad(a)) * h * .05, (i % 2 - .5) * h * .05, h * .17))
    return join(*P)


def table(seed, h, cols, n=3):
    """table coral: plates one above the other on a crooked stem, light on top"""
    q = random.Random(seed); main, light, dark = cols; w = h * .52; x = y = 0; P = []; path = [(0, 0, -.3)]
    for i in range(n):
        t = (i + 1) / n; x, y = x + q.uniform(-.10, .10) * h, y + q.uniform(-.10, .10) * h; z = h * (.24 + .72 * t ** .9); r = w * (1.08 - .30 * i) * q.uniform(.92, 1.08); a = q.uniform(0, 360) if i < n - 1 else 0; k = r * (.42 if i < n - 1 else .05)
        cx, cy = x + cos(rad(a)) * k, y + sin(rad(a)) * k; path.append((x, y, z)); P.append(shelf(r, h * .115, (cx, cy, z), cols, 12, seed * 5 + i, (q.uniform(-6, 6), q.uniform(-6, 6))))
    return join(loft([R(p, h * (.075 - .016 * i) * (1.5 if i == 0 else 1), col=dark, turn=i * 14) for i, p in enumerate(path)], 6, dark, flat=True), *P)


def shelf(r, h, at, cols, n=12, seed=1, tilt=(0, 0), ry=None, teeth=.10):
    """a plate of coral: jagged rim, light on top with a dark heart, dark below"""
    q = random.Random(seed); main, light, dark = cols; S = [(1.08 if i % 2 else .93) + q.uniform(-.07, .07) for i in range(n)]; ry = ry or r; t = q.uniform(0, 60)
    p = loft([R((0, 0, -h * 1.7), r * .20, ry * .20, col=dark, turn=t), R((0, 0, -h * .12), r * .97, ry * .97, col=main, turn=t, shape=S, zig=-h * .12), R((0, 0, h * .30), r, ry, col=light, turn=t, shape=S, zig=h * .16), R((0, 0, h * .42), r * .80, ry * .80, col=main, turn=t, shape=S, zig=h * .10), R((0, 0, h * .30), r * .36, ry * .36, turn=t), R((0, 0, h * .12), 0)], n, main, flat=True)
    return p.rot(tilt[0], tilt[1], 0).move(at)


def tubes(seed, h, cols, n=6):
    """tube sponges: open pipes with a light rim"""
    q = random.Random(seed); main, light, dark = cols; P = [boulder((h * .7, h * .62, h * .28), seed, dark, n=12)]
    for i in range(n):
        a = i * 2.4 + q.uniform(-.3, .3); d = h * .19 * math.sqrt(i) * .95; k = h * (1 - .11 * i) * q.uniform(.85, 1.05); r = h * .105 * q.uniform(.85, 1.15); x, y = cos(a) * d, sin(a) * d; l = V((cos(a) * .10 * i ** .5, sin(a) * .10 * i ** .5, 1)).normalized() * k
        P.append(loft([R((x, y, -.1), r * .7, col=dark), R(V((x, y, 0)) + l * .45, r * .95, col=main, turn=15, zig=r * .25), R(V((x, y, 0)) + l * .93, r * 1.18, col=light, turn=30), R(V((x, y, 0)) + l, r * 1.22, turn=30), R(V((x, y, 0)) + l * 1.0, r * .82, col=INK, turn=30), R(V((x, y, 0)) + l * .80, r * .5, turn=30)], 6, main))
    return join(*P)


def rose(seed, r, cols):
    """lettuce coral: a rose of cut leaves"""
    q = random.Random(seed); main, light, dark = cols; P = [chunk((r * 1.0, r * 1.0, r * .7), 14, seed, dark, (0, 0, r * .18))]
    for j, (n, tilt, l, z) in enumerate(((7, 62, 1.0, .10), (6, 38, .92, .20), (4, 14, .78, .30))):
        for i in range(n):
            a = 360 * (i + j * .5) / n + q.uniform(-7, 7); w = r * .50 * l; o = [(-w * .5, 0), (w * .5, 0), (w * .95, r * .42 * l), (w * .55, r * .62 * l), (w * .42, r * .92 * l), (0, r * .80 * l), (-w * .42, r * q.uniform(.85, 1.0) * l), (-w * .6, r * .60 * l), (-w * .95, r * .40 * l)]
            p = plate(o, r * .07, r * .02, main if j else dark, light); p.zigzag((0, 0, r * .55 * l), (0, 0, 1), w, r * .06, 4, above=light if j > 0 else main); P.append(p.rot(tilt, 0, 0).rot(0, 0, a).move(-sin(rad(a)) * 0 + cos(rad(a - 90)) * r * .12, sin(rad(a - 90)) * r * .12, r * z))
    return join(*P)


def anemone(seed, r, cols, n=11, h=1.0):
    """a cup full of thick arms that wave"""
    q = random.Random(seed); body, arm, tip = cols; P = [loft([R((0, 0, -.1), r * .62, col=body), R((0, 0, r * .30 * h), r * .5, turn=14, zig=r * .05), R((0, 0, r * .52 * h), r * .64, turn=28), R((0, 0, r * .50 * h), r * .4, turn=28)], 8, body, flat=True)]
    for i in range(n + 5):
        o = i < n; m = n if o else 5; a = 2 * pi * (i + (0 if o else .5)) / m + q.uniform(-.14, .14); R0 = r * (.50 if o else .24); l = r * (1.15 if o else 1.35) * q.uniform(.82, 1.1); b = V((cos(a) * R0, sin(a) * R0, r * .46 * h)); t = b + V((cos(a) * l * (.72 if o else .26), sin(a) * l * (.72 if o else .26), l * (.78 if o else 1.0))); P.append(spike(b, t, r * .115, 4, (cos(a) * r * .20, sin(a) * r * .20, -r * .05), 3, arm, tip, .70, 0, 1, seed=i, full=.35))
    return join(*P)


# ------------------------------------------------------------------ weed
def leaf(b, t, w, col, side, bend=.0):
    """a cut blade with a ridge: 10 triangles"""
    b, t, s = V(b), V(t), V(side).normalized() * w; m = b.lerp(t, .46) + V((0, 0, bend)); n = (t - b).cross(s).normalized() * w * .35; bm = bmesh.new(); f = bm.faces.layers.int.new('c'); v = [bm.verts.new(p) for p in (b, m - s, t, m + s, m + n, m - n * .6)]; c = kb._paint_id(col)
    for ids in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)): x = bm.faces.new([v[j] for j in ids]); x[f] = c
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


def kelp(seed, h, n=3, cols=('#3f8a4a', '#7fb04a', '#c4c85a'), gap=1.25, w=.36, ln=1.9):
    """a bundle of kelp as high as a tower: long leaves left and right of every stalk"""
    q = random.Random(seed); P = [boulder((1.7, 1.5, .8), seed, REEF_D, n=12)]
    for k in range(n):
        a = 2.1 * k + q.uniform(-.4, .4); x, y = cos(a) * .45 * (k > 0), sin(a) * .45 * (k > 0); H = h * (1 - .17 * k) * q.uniform(.92, 1.04); m = max(4, int(H / 3)); C0 = lambda z, x=x, y=y, a=a, H=H: V((x + sin(z * .55 + a) * .30 + cos(a) * z * .035, y + cos(z * .47 + a) * .30 + sin(a) * z * .035, z))
        P.append(loft([R(C0(H * i / m), .13 * (1 - .72 * i / m) + .02, col='#2f6a44') for i in range(m + 1)], 4, '#2f6a44', flat=True)); z = 1.0 + .4 * k; j = 0; u = q.uniform(0, 6)
        while z < H:
            f = z / H; u += 2.5 + q.uniform(-.5, .5); d = V((cos(u), sin(u), 0)); l = ln * (.65 + .55 * math.sin(pi * min(1, f * 1.1))) * q.uniform(.85, 1.15); b = C0(z); c = cols[0 if f < .45 and j % 3 else 1 if f < .82 or j % 2 else 2]; P.append(leaf(b, b + d * l * .72 + V((0, 0, l * .72)), w * q.uniform(.85, 1.15), c, (-d.y, d.x, .25 * (1 if j % 2 else -1)), .12)); z += gap * q.uniform(.75, 1.2); j += 1
        t = C0(H); P.append(leaf(t, t + V((q.uniform(-.4, .4), q.uniform(-.4, .4), ln)), w, cols[2], (1, .3, 0)))
    return join(*P)


# ------------------------------------------------------------------ stones and marble
def reefstone(kind):
    if kind == 'a': return join(boulder((3.2, 2.6, 2.5), 31, REEF, REEF_L, REEF_D, 22), boulder((1.5, 1.3, 1.1), 8, REEF_D, REEF, None, 14).move(1.7, -.8, 0), shelf(1.15, .28, (-1.0, -.9, 1.15), (PINK, PINK_L, PINK_D), 10, 4, (8, -14)), shelf(.75, .22, (-.55, -1.25, .62), (PEACH, PEACH_L, PEACH_D), 9, 7, (10, -6)))
    if kind == 'b': return boulder((1.15, .95, .75), 12, REEF, REEF_L, REEF_D, 14)
    return join(boulder((2.6, 2.2, 3.4), 19, REEF_D, REEF, None, 20), boulder((1.9, 1.7, 2.0), 23, REEF, REEF_L, REEF_D, 16).move(1.35, .35, 0), shelf(1.0, .26, (-.95, -.75, 1.9), (VIOL, VIOL_L, VIOL_D), 10, 14, (10, -12)), shelf(.8, .22, (-1.1, -.3, 1.15), (VIOL, VIOL_L, VIOL_D), 9, 15, (4, -16)))


def scallop(r, cols, ribs=9, seed=1, a0=-68, a1=68, deep=.16, thick=.07):
    """one half of a shell: ribs that spread from the hinge, a wavy rim. Stands on the hinge (origin), opens to -Y"""
    q = random.Random(seed); c1, c2, inn, rim = cols; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); n = ribs * 2; ts = (.06, .34, .62, .86, 1.0); F, B = [], []
    for j, t in enumerate(ts):
        f, b = [], []
        for i in range(n + 1): a = rad(a0 + (a1 - a0) * i / n); e = 1 if i % 2 else -1; l = r * t * (1 - .10 * (i / n * 2 - 1) ** 2) * (1 + (.035 * e if j > 2 else 0)); y = -r * deep * 4 * (t - t * t) * -1 + r * .035 * e * t; f.append(bm.verts.new((sin(a) * l, y - r * thick * .5 * (1 - t * .6), cos(a) * l))); b.append(bm.verts.new((sin(a) * l, y + r * thick * .5 * (1 - t * .6), cos(a) * l)))
        F.append(f); B.append(b)
    def face(v, c): x = bm.faces.new(v); x[lay] = kb._paint_id(c)
    for j in range(len(ts) - 1):
        for i in range(n): face((F[j][i], F[j][i + 1], F[j + 1][i + 1], F[j + 1][i]), inn if j < 3 else rim); face((B[j][i + 1], B[j][i], B[j + 1][i], B[j + 1][i + 1]), (c1, c2, c1, rim)[j] if j != 1 else (c2 if (i // 2) % 2 else c1))
    for i in range(n): face((F[-1][i], F[-1][i + 1], B[-1][i + 1], B[-1][i]), rim); face((F[0][i + 1], F[0][i], B[0][i], B[0][i + 1]), c1)
    for i, s in ((0, 1), (n, 0)):
        for j in range(len(ts) - 1): face((F[j][i], F[j + 1][i], B[j + 1][i], B[j][i]) if s else (F[j + 1][i], F[j][i], B[j][i], B[j + 1][i]), rim)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


CORALS = {'pink': (PINK, PINK_L, PINK_D), 'peach': (PEACH, PEACH_L, PEACH_D), 'viol': (VIOL, VIOL_L, VIOL_D)}
OWN = {
    'tree_horn_a': lambda: horn(3, 6.2, CORALS['peach']), 'tree_horn_b': lambda: horn(8, 4.4, CORALS['pink']), 'tree_fan_a': lambda: fan(4, 6.4, CORALS['pink']), 'tree_fan_b': lambda: fan(9, 4.8, CORALS['viol'], 5),
    'tree_table_a': lambda: table(5, 5.6, CORALS['viol']), 'tree_table_b': lambda: table(12, 3.8, CORALS['peach']), 'tubes_a': lambda: tubes(4, 2.6, ('#f2c14e', '#fff0b8', '#b5793f')), 'rose_a': lambda: rose(6, 1.5, CORALS['pink']),
    'soft_anem_a': lambda: anemone(3, .62, (VIOL_D, VIOL_L, C('#fff0f6', 'satin'))), 'soft_anem_b': lambda: anemone(5, .5, (PEACH_D, PEACH, PEACH_L), 9),
    'grass_w': lambda: tuft(1, [WEED, WEED_L], 7, .75, .45, .07), 'grass_x': lambda: tuft(4, [WEED_D, WEED], 6, .55, .6, .07), 'reef_a': lambda: reefstone('a'), 'reef_b': lambda: reefstone('b'), 'reef_c': lambda: reefstone('c'),
    'sway_kelp_a': lambda: kelp(3, 17), 'sway_kelp_b': lambda: kelp(8, 11, 3),
}
if __name__ == '__main__': props(OWN, 'props_court')
