"""The greatblade "Slab": seven swords that are longer than the bean, and what they throw or raise -> assets/w_greatblade.glb"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *

GRIP2 = -.36
IRON, IRON_D, IRON_L, CLOTH, BRASS = C('#8f9dbb', 'metal'), C('#4a5474', 'metal'), C('#dfe7f8', 'metal'), C('#c9402f'), C('#c98a3a', 'metal')


# ------------------------------------------------------------------ helpers: a blade stands in the Y-Z plane, points are (forward, up)
def side(outline, t, col, h=0, x=0, bev=.03, edge=None, tilt=0):
    """a plate seen from the side, thickness t along X"""
    return plate([(-f, u) for f, u in outline], t, bev, col, edge).rot(0, 0, tilt).rot(0, 0, 90).move(x, 0, h)


def sharp(outline, t, col, edge, kf=.5, ku=.93, f0=0, h=0, x=0):
    """a blade with a real cutting edge all around: the flat in the middle is kf as wide and ku as long"""
    us = [u for _, u in outline]; c = (min(us) + max(us)) / 2
    return blade([(-f, u) for f, u in outline], [(-(f0 + (f - f0) * kf), c + (u - c) * ku) for f, u in outline], t, col, edge).rot(0, 0, 90).move(x, 0, h)


def lump(pts, col, h=0):
    """hull of points (x, forward, up)"""
    return hull([(x, -f, h + u) for x, f, u in pts], col)


def handle(m, z0, z1, col, wrap, r=.050, w=(-.52, .08), end=None):
    """the shaft, wound with a bandage in tilted stripes, one end of it is loose"""
    m.add(loft([R((0, 0, z0), r * .98), R((.006, .003, z0 + .2), r * .9, turn=12), R((-.004, 0, (w[1] + z0) / 2 + .2), r * .92, turn=-5), R((0, 0, z1), r * 1.15, col=end)], 6, col, flat=True))
    dark = mix(wrap, INK, .28); a, b = w; q = r * 1.26; n = 6; l = (b - a) / n
    p = loft([R((0, 0, a - .012), r * .9), R((0, 0, a), q * 1.05, turn=8), R((0, 0, a + l * 1.6), q * .97, turn=2), R((0, 0, b - l * 1.4), q * 1.02, turn=11), R((0, 0, b), q, turn=5), R((0, 0, b + .012), r * .9)], 7, wrap, flat=True)
    for i in range(1, n): p.cut((0, 0, a + l * i), ((.42 if i % 2 else -.42), .16, 1), dark if i % 2 else wrap)
    m.add(p)


def marks(n, tip, base):
    empty(n + '_tip', tip); empty(n + '_base', base); empty(n + '_grip2', (0, 0, GRIP2))


def ribbon(m, p, l, col, dark, s=1):
    """a strip of cloth that hangs from the pommel"""
    x, y, z = p; m.add(lump([(x - .012, y, 0), (x + .012, y, 0), (x - .012, y + .05 * s, .05), (x + .012, y + .05 * s, .05), (x - .02, y + l * .55 * s, -.10), (x + .015, y + l * .55 * s, -.03)], col, z)); m.add(lump([(x - .02, y + l * .55 * s, -.10), (x + .015, y + l * .55 * s, -.03), (x - .01, y + l * s, .02), (x - .015, y + l * 1.02 * s, -.07), (x + .02, y + l * .6 * s, -.08)], dark, z))


# ------------------------------------------------------------------ Slab: a broken piece of an even bigger sword
def slab():
    m = Model('greatblade'); handle(m, -.60, .20, C('#5f3a2c'), CLOTH, r=.052)
    m.add(loft([R((0, 0, -.76), .045), R((0, 0, -.73), .098, turn=20), R((0, 0, -.65), .108, turn=10), R((0, 0, -.59), .070)], 6, IRON_D, flat=True)); ribbon(m, (0, .06, -.66), .42, CLOTH, C('#8c2a26'))
    edge = [(-.17, .24), (-.20, .62), (-.185, 1.10), (-.20, 1.50), (-.10, 1.60), (-.13, 1.76), (.03, 2.02), (.12, 1.90), (.20, 1.97), (.275, 1.70), (.265, 1.46), (.165, 1.375), (.27, 1.27), (.275, 1.02), (.20, .955), (.26, .86), (.245, .52), (.21, .24)]
    w = lambda o, k=1.24: [(f * k + .01, u) for f, u in o]
    m.add(sharp(w(edge), .16, IRON, IRON_L, .52, .94, .0))
    m.add(side(w([(-.03, .28), (.085, .28), (.095, .80), (.055, .90), (.095, 1.02), (.085, 1.30), (.02, 1.62), (-.045, 1.34), (-.035, .90)]), .178, IRON_D, bev=.012, edge=IRON))                                         # the dark groove
    m.add(side(w([(-.215, .22), (-.105, .22), (-.115, .80), (-.13, 1.18), (-.225, 1.30), (-.245, .85)]), .20, IRON_D, bev=.03, edge=IRON))                                                                                # the thick back
    for u, k, t in ((.66, 1, 4), (1.08, .97, -7)): m.add(box((.225 * k, .635, .095), (0, -.02, u), .022, (.96, .98), .004, int(u * 9), BRASS).rot(t, 0, 0, (0, 0, u)))                                                      # it has been mended
    for s, l, z in ((-1, .36, .06), (1, .27, .0)): m.add(lump([(-.085, 0, .13), (.085, 0, .13), (-.085, 0, .27), (.085, 0, .27), (-.07, -s * l * .7, .12 + z * .5), (.07, -s * l * .7, .12 + z * .5), (-.075, -s * l * .8, .245 + z), (.075, -s * l * .8, .245 + z), (-.03, -s * l, .20 + z * 1.6), (.03, -s * l, .20 + z * 1.6)], IRON_D))      # guard
    m.add(box((.20, .22, .20), (0, 0, .20), .045, (.86, .9), .006, 5, BRASS)); marks('greatblade', (0, -.24, 1.95), (0, -.24, .34)); return m.build(ground=False)


# ------------------------------------------------------------------ Sunsplitter: two golden halves, light has split them
SUNG, SUNG_D, CREAM, ORANGE, RAY = C('#ffc22e', 'gold'), C('#d9781c', 'gold'), C('#fff0cc', 'satin'), C('#e8622c', 'satin'), C('#ffb420', 'glow')


def sunsplitter():
    m = Model('greatblade_a'); handle(m, -.60, .16, ORANGE, C('#f3e2c0'), r=.052); m.add(loft([R((0, 0, -.80), 0), R((0, 0, -.70), .092, turn=15), R((0, 0, -.63), .098, turn=5), R((0, 0, -.58), .06)], 6, SUNG, flat=True))
    front = [(.045, .26), (.20, .26), (.285, .60), (.255, .98), (.335, 1.34), (.325, 1.80), (.15, 2.42), (.115, 2.02), (.045, 1.86), (.105, 1.56), (.028, 1.36), (.095, 1.06), (.022, .86), (.080, .54)]
    back = [(-.045, .26), (.012, .54), (-.045, .86), (.028, 1.06), (-.040, 1.36), (.038, 1.56), (-.022, 1.86), (.030, 2.00), (-.02, 2.16), (-.215, 1.70), (-.235, 1.30), (-.175, .95), (-.225, .60), (-.165, .26)]
    a = side(front, .15, SUNG, bev=.055, edge=CREAM); a.cut((0, -.2, .74), (0, -.35, -1), SUNG_D); m.add(a); b = side(back, .15, SUNG, bev=.050, edge=CREAM); b.cut((0, .1, .62), (0, .5, -1), SUNG_D); m.add(b)
    m.add(side([(-.03, .24), (.07, .24), (.075, .54), (.02, .86), (.09, 1.06), (.02, 1.36), (.10, 1.56), (.03, 1.86), (.10, 2.02), (.085, 2.62), (.0, 2.06), (-.03, 1.86), (.04, 1.56), (-.05, 1.36), (.03, 1.06), (-.05, .86), (.01, .54)], .075, RAY, bev=.012))      # the light between them
    for i, (w, l) in enumerate(((18, .34), (-14, .46), (-46, .30), (162, .30), (194, .42), (226, .28))): a = rad(w); d = V((0, -cos(a), sin(a))); m.add(spike(V((0, 0, .16)) + d * .10, V((0, 0, .16)) + d * (l + .08), .090, 4, (0, 0, 0), 2, SUNG if i % 3 else ORANGE, flat=.62, full=.15))                          # a half sun as guard
    m.add(loft([R((-.115, 0, .16), .10), R((-.085, 0, .16), .165), R((.085, 0, .16), .165), R((.115, 0, .16), .10)], 8, SUNG_D, side=(0, 1, 0))); m.add(gem(.095, .27, 6, (0, 0, .16), RAY).rot(0, 90, 0, (0, 0, .16)))
    marks('greatblade_a', (0, -.26, 2.35), (0, -.24, .40)); return m.build(ground=False)


# ------------------------------------------------------------------ Dawnbringer: twice as long, with feathers of gold
def dawnbringer():
    m = Model('greatblade_a1'); handle(m, -.66, .02, C('#c65a24', 'satin'), CREAM, r=.054, w=(-.56, .0)); m.add(crystal((0, 0, -.60), (0, 0, -1.0), .088, 6, .4, .5, RAY, 3)); m.add(loft([R((0, 0, -.72), .075), R((0, 0, -.70), .112, turn=9), R((0, 0, -.62), .105), R((0, 0, -.58), .06)], 7, SUNG, flat=True)); ribbon(m, (0, .08, -.66), .55, ORANGE, C('#a83c22'))
    m.add(sharp([(-.09, .30), (.10, .30), (.17, .82), (.145, 1.50), (.20, 2.25), (.185, 2.78), (.03, 3.50), (-.12, 2.86), (-.15, 2.25), (-.105, 1.50), (-.13, .82)], .15, SUNG, CREAM, .42, .92, .01))
    m.add(side([(-.02, .46), (.045, .46), (.03, .95), (.065, 1.06), (.02, 1.75), (.06, 1.86), (.03, 2.45), (.055, 2.56), (.015, 3.12), (.0, 2.60), (-.022, 2.50), (.0, 1.92), (-.03, 1.80), (.0, 1.12), (-.03, 1.00)], .172, RAY, bev=.006))
    for i in range(4):                                                                                                                                                                                                      # feathers, longer below
        for s in (1, -1):
            u = .56 + i * .54 + (0 if s > 0 else .15); l = (.98, .86, .72, .56)[i]; w = (.40, .36, .33, .29)[i]; o = [(s * .07, u), (s * (w * .72), u + l * .30), (s * w, u + l * .62), (s * (w + .045), u + l), (s * (w * .62), u + l * .74), (s * .09, u + l * .52)]
            m.add(sharp(o if s > 0 else o[::-1], .10, (SUNG, SUNG_D)[i % 2] if s > 0 else (SUNG_D, SUNG)[i % 2], CREAM, .6, .84, s * w * .55, x=.012 * (1 if i % 2 else -1)))
    m.add(ring(.31, .042, 14, 4, SUNG, .055).rot(0, 90, 0).move(0, 0, .16)); m.add(blob((.105, .125, .125), (0, 0, .16), 1, .1, 0, 3, RAY))
    for i in range(9): a = rad(i * 40 + 270); l = .25 if i % 2 else .16; d = V((0, cos(a), sin(a))); m.add(spike(V((0, 0, .16)) + d * .31, V((0, 0, .16)) + d * (.34 + l), .070, 4, (0, 0, 0), 1, SUNG_D if i % 2 else SUNG, flat=.6))
    marks('greatblade_a1', (0, -.18, 3.40), (0, -.20, .55)); return m.build(ground=False)


# ------------------------------------------------------------------ Eclipse: a black blade in a corona
NIGHT, NIGHT_L, CORONA, FLARE = C('#1b1330', 'satin'), C('#3a2a5c', 'satin'), C('#ff8a1c', 'glow'), C('#ffe2a0', 'hot')


def eclipse():
    m = Model('greatblade_a2'); handle(m, -.60, .10, C('#2a1c3c'), C('#8c2436'), r=.053, w=(-.52, .02)); m.add(loft([R((0, 0, -.88), 0), R((0, 0, -.74), .095, turn=15), R((0, 0, -.64), .105, turn=5), R((0, 0, -.58), .06)], 5, NIGHT, flat=True))
    o = [(.15, .40), (.275, .78), (.235, 1.12), (.355, 1.52), (.340, 1.98), (.12, 2.60), (-.045, 2.14), (-.235, 2.30), (-.145, 1.80), (-.355, 1.86), (-.195, 1.34), (-.395, 1.30), (-.175, .84), (-.15, .40)]
    m.add(side(o, .15, NIGHT, bev=.050, edge=NIGHT_L)); cx = sum(p[0] for p in o) / len(o); g = []
    for i, (f, u) in enumerate(o):                                                                                                                                                                                          # the same shape a little bigger behind it: its rim glows
        (f0, u0), (f1, u1) = o[i - 1], o[(i + 1) % len(o)]; a, b = V((f - f0, u - u0)).normalized(), V((f1 - f, u1 - u)).normalized(); n = V((a.y + b.y, -a.x - b.x)); n = n / max(.55, n.length ** 2 / 2) ; g.append((f + n.x * .028, u + n.y * .028))
    m.add(side(g, .055, CORONA, bev=.008))
    m.add(side([(.055, .74), (.12, .96), (.075, 1.20), (.16, 1.56), (.13, 1.94), (.085, 2.12), (.06, 1.80), (-.02, 1.50), (.01, 1.16), (-.03, .92)], .166, NIGHT_L, bev=.010))
    c = V((0, 0, .20)); m.add(blob((.135, .225, .225), c, 1, .05, 6, 3, C('#0d081c', 'gem'))); m.add(ring(.255, .030, 14, 4, CORONA, .035).rot(0, 90, 0).move(0, 0, .20)); m.add(ring(.225, .014, 14, 4, FLARE, .070).rot(0, 90, 0).move(0, 0, .20))
    for i in range(11):
        w = i * 360 / 11 + 12
        if 60 < w % 360 < 120: continue
        a = rad(w); l = (.30, .16, .22, .13)[i % 4]; d = V((0, -cos(a), sin(a))); q = V((0, sin(a), cos(a))) * .07; m.add(spike(c + d * .25, c + d * (.27 + l), .060, 4, q, 2, CORONA if i % 2 else NIGHT, tipcol=None if i % 2 else CORONA, at=.55, flat=.5))
    marks('greatblade_a2', (0, -.24, 2.50), (0, -.22, .50)); return m.build(ground=False)


# ------------------------------------------------------------------ Icebreaker: a splinter of a glacier in an iron fist
ICE, ICE_L, ICE_D, SNOW, NAVY, NAVY_L, COLD = C('#74c3f2', 'gem'), C('#b9e8fd', 'gem'), C('#3f86d6', 'gem'), C('#f4fbff'), C('#243566', 'metal'), C('#5b74b8', 'metal'), C('#7df1ff', 'glow')


def shell(pts, col, seed=1, jit=.0):
    """a block of ice: [(up, front, back, half thickness)] slices, sharp in front and at the back"""
    p = []
    for u, f, b, t in pts: c = f * .30 + b * .70; p += [(0, f, u), (t, c, u - .02), (-t, c, u + .02), (t * .5, b, u + .03), (-t * .5, b, u)]
    return lump(p, col)


def icebreaker():
    m = Model('greatblade_b'); handle(m, -.60, .16, NAVY, C('#dfeaf6'), r=.052); m.add(loft([R((0, 0, -.78), .05), R((0, 0, -.74), .100, turn=20), R((0, 0, -.65), .106, turn=10), R((0, 0, -.58), .066)], 6, NAVY, flat=True))
    m.add(shell([(.30, .20, -.19, .10), (.60, .30, -.23, .135), (.98, .25, -.20, .125)], ICE_D)); m.add(shell([(.90, .275, -.215, .118), (1.20, .355, -.27, .140), (1.60, .285, -.19, .120)], ICE)); m.add(shell([(1.52, .315, -.175, .110), (1.80, .335, -.16, .110), (2.10, .20, -.08, .070), (2.46, .06, .04, .012)], ICE_L))
    for u, s in ((.94, 1), (1.56, .9)): m.add(shell([(u - .030, .268 * s, -.205 * s, .124), (u + .030, .285 * s, -.200 * s, .124)], COLD))                                                                                 # cold light between the blocks
    for b, t, r, c in (((0, .13, .66), (0, .52, 1.22), .105, ICE_L), ((0, .14, 1.16), (0, .46, 1.66), .092, ICE), ((0, .08, 1.62), (0, .29, 2.06), .072, ICE_D), ((.05, -.10, .40), (.13, -.36, .86), .080, ICE_L)): m.add(crystal(b, t, r, 5, .45, .8, c, int(r * 99), tipcol=SNOW if c is not SNOW else None))
    for s in (-1, 1): m.add(side([(-.17, .24), (.17, .24), (.24, .56), (.13, .50), (.10, .84), (.0, .58), (-.08, 1.02), (-.12, .60), (-.24, .72)], .050, NAVY, x=.112 * s, bev=.016, edge=NAVY_L, tilt=-3 * s))                    # iron claws hold it
    for s, l in ((-1, .44), (1, .36)):                                                                                                                                                                                       # guard: two horns of iron with ice on them
        m.add(loft([R((0, 0, .20), .105, .095), R((0, s * l * .55, .16), .088, .082, turn=8), R((0, s * l * .95, .25), .062, .060, turn=3), R((0, s * l * 1.12, .46), 0)], 6, NAVY, side=(1, 0, 0)).cut((0, s * l * .86, .2), (0, s, .55), ICE_L))
    m.add(loft([R((0, 0, .06), .085), R((0, 0, .10), .150, turn=0, zig=.028), R((0, 0, .19), .165, turn=9), R((0, 0, .27), .130, turn=4)], 10, SNOW, flat=True)); marks('greatblade_b', (0, -.26, 2.36), (0, -.26, .42)); return m.build(ground=False)


# ------------------------------------------------------------------ Winterheart: a frozen tree with a heart in it
def winterheart():
    m = Model('greatblade_b1'); handle(m, -.62, .02, NAVY, C('#dfeaf6'), r=.054, w=(-.54, .0)); m.add(crystal((0, 0, -.58), (0, 0, -.94), .10, 6, .4, .6, ICE_L, 2)); m.add(loft([R((0, 0, -.70), .08), R((0, 0, -.68), .118, turn=9), R((0, 0, -.60), .112), R((0, 0, -.56), .06)], 7, NAVY, flat=True))
    core = loft([R((0, 0, .34), .10, .16), R((0, 0, .80), .150, .235, turn=0), R((0, 0, 1.55), .135, .200), R((0, 0, 2.20), .110, .165), R((0, 0, 2.95), 0)], 6, ICE, flat=True, start=0); core.cut((0, 0, 2.12), (0, .35, 1), ICE_L).cut((0, 0, 1.25), (0, -.3, -1), ICE_D); m.add(core)
    for i, (u, l, r) in enumerate(((.72, .80, .120), (1.18, .70, .108), (1.60, .56, .094), (1.96, .40, .078))):                                                                                                               # branches of a snowflake
        for s in (1, -1):
            b = V((0, s * .10, u + (0 if s < 0 else .10))); d = V((0, s * .80, .62)).normalized(); t = b + d * l; m.add(crystal(b, t, r, 5, .55, .7, ICE_L if (i + (s > 0)) % 2 else ICE, i * 2 + 3, tipcol=SNOW)); q = b + d * l * .52
            if i < 3: m.add(crystal(q, q + V((0, s * .10, .30 - .05 * i)), r * .52, 4, .5, .8, ICE_D, i)); m.add(crystal(q, q + V((0, s * .30 - s * .05 * i, .0)), r * .46, 4, .5, .8, ICE_D, i + 5))
    h = V((0, 0, .30))                                                                                                                                                                                                       # the heart: warm, and frozen in
    for s in (1, -1): m.add(crystal(h + V((0, s * .115, .13)), h + V((0, -s * .03, -.20)), .108, 6, .22, .72, C('#ff4f86', 'glow'), 4))
    for s in (1, -1):
        m.add(loft([R((0, 0, .10), .125, .10), R((0, s * .22, .02), .100, .095, turn=8), R((0, s * .42, .13), .080, .075, turn=3), R((0, s * .50, .40), .052, .050, turn=9), R((0, s * .43, .66), 0)], 6, NAVY, side=(1, 0, 0)).cut((0, s * .30, .1), (0, s, .5), ICE_L)); m.add(crystal((0, s * .32, .04), (0, s * .52, -.24), .062, 5, .4, .8, ICE_L, 6))
    marks('greatblade_b1', (0, -.30, 2.85), (0, -.30, .60)); return m.build(ground=False)


# ------------------------------------------------------------------ Shardstorm: nine pieces, and a hilt that calls them
STEELI, EDGEI = C('#7ab4e8', 'metal'), C('#eaf8ff', 'metal'); LEN = (.27, .28, .29, .29, .28, .27, .26, .25, .46)


def shards():
    """the pieces of the blade around their own middle, and where they belong: [(part, up)]"""
    w = lambda u: .150 + .085 * sin(min(1, u / 2.3) * pi) - .02 * sin(u * 9); out = []; u = 0
    for i, l in enumerate(LEN):
        a, b = u + .038, u + l - .038; s0, s1 = (.055 if i % 2 else -.055), (-.055 if i % 2 else .055); c = (a + b) / 2; wa, wb = w(a), w(b)
        o = [(-wa, a + s0 - c), (wa, a - s0 - c), (wa * .5 + wb * .5 + (.05 if i % 3 == 0 else .015), 0), (wb, b - s1 - c), (-wb, b + s1 - c), (-(wa * .5 + wb * .5) - (.045 if i % 3 == 1 else .01), .03)] if i < 8 else [(-wa, a + s0 - c), (wa, a - s0 - c), (wa * .82, .02), (.03, b - c + .10), (-wa * .74, -.02)]
        p = join(sharp(o, .115, STEELI if i % 2 else NAVY_L, EDGEI, .52, .70), side([(-.030, -.05), (.030, -.07), (.036, .05), (-.022, .07)], .125, COLD, bev=.006)); out.append((p, c)); u += l
    return out


def shardstorm():
    def hilt(m):
        handle(m, -.60, .10, NAVY, C('#dfeaf6'), r=.050, w=(-.50, .02)); m.add(crystal((0, 0, -.56), (0, 0, -.86), .080, 6, .4, .6, COLD, 2)); m.add(loft([R((0, 0, -.66), .070), R((0, 0, -.64), .100, turn=9), R((0, 0, -.57), .095), R((0, 0, -.54), .055)], 7, NAVY_L, flat=True))
        for s in (1, -1):
            m.add(side([(s * .04, .06), (s * .22, .02), (s * .42, .16), (s * .47, .42), (s * .32, .27), (s * .20, .24), (s * .26, .46), (s * .11, .32), (s * .04, .30)][::s], .105, NAVY, bev=.03, edge=NAVY_L)); m.add(crystal((0, s * .24, .16), (0, s * .33, .62), .052, 5, .4, .7, ICE_L, 4))
        m.add(gem(.105, .26, 6, (0, 0, .18), COLD).rot(0, 90, 0, (0, 0, .18))); m.add(loft([R((-.10, 0, .18), .08), R((-.07, 0, .18), .135), R((.07, 0, .18), .135), R((.10, 0, .18), .08)], 7, NAVY_L, side=(0, 1, 0)))
    m = Model('greatblade_b2'); hilt(m); B = shards()
    for p, u in B: m.add(p.copy().move(0, 0, .42 + u))
    for i in range(6): a = i * 1.05 + .4; m.add(crystal((0, cos(a) * .36, .55 + i * .33), (.03, cos(a) * .40, .70 + i * .33), .032, 4, .5, .4, ICE_L, i))
    marks('greatblade_b2', (0, -.18, 2.95), (0, -.20, .50)); m.build(ground=False)
    m = Model('greatblade_b2h'); hilt(m); m.add(sharp([(-.10, .30), (.11, .30), (.13, .52), (.02, .66), (-.05, .50), (-.12, .56)], .10, STEELI, EDGEI, .5, .7)); marks('greatblade_b2h', (0, -.10, .64), (0, -.12, .20)); m.build(ground=False)
    for i, (p, u) in enumerate(B): m = Model(f'shard{i + 1}'); m.add(p); m.build(ground=False, ao=.2)


# ------------------------------------------------------------------ things
def arc(r, a0, a1, n, cx=0, cy=0):
    return [(cx + cos(rad(a0 + (a1 - a0) * i / n)) * r, cy + sin(rad(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]


def sun_things():
    # a burning crescent that lies flat and flies ahead (-Y), 2.6 m wide
    m = Model('crescent'); f = lambda pts: [(x, y) for x, y in pts]
    m.add(plate(f(arc(1.32, 196, 344, 12, 0, .42) + [(.98, .02), (.80, .22), (.60, -.18), (.34, .10), (.10, -.30), (-.18, .06), (-.42, -.22), (-.66, .20), (-.88, .00)]), .16, .05, C('#ff7a14', 'glow'), C('#ffb52e', 'glow')).rot(90, 0, 0))
    m.add(plate(f(arc(1.20, 204, 336, 12, 0, .42) + arc(1.32, 322, 218, 10, 0, .78)), .20, .03, C('#fff0b0', 'hot')).rot(90, 0, 0)); m.build(ground=False, ao=0)
    # the rolling sun: a wheel in the plane of the way it goes, radius .85
    m = Model('sundisc'); m.add(loft([R((-.10, 0, 0), .30), R((-.07, 0, 0), .50), R((.07, 0, 0), .50), R((.10, 0, 0), .30)], 11, C('#ffd04a', 'hot'), side=(0, 1, 0))); m.add(ring(.55, .085, 11, 4, SUNG, .115).rot(0, 90, 0))
    for i in range(11): a = 2 * pi * i / 11; d, t = V((0, cos(a), sin(a))), V((0, -sin(a), cos(a))); l = .42 if i % 2 else .28; m.add(spike(d * .58, d * (.60 + l) + t * .16, .130, 4, t * -.03, 2, ORANGE if i % 2 else SUNG, tipcol=C('#ffb52e', 'glow'), at=.55, flat=.55))
    m.build(ground=False, ao=.2)
    # High Noon: the sword of the sky, point down, 10 m
    m = Model('sunsword'); k = 1
    m.add(sharp([(.0, 0), (.82, 1.7), (.98, 3.2), (.80, 4.6), (.86, 6.6), (-.86, 6.6), (-.80, 4.6), (-.98, 3.2), (-.82, 1.7)], .75, SUNG, CREAM, .46, .92)); m.add(side([(.0, .7), (.20, 1.9), (.10, 2.9), (.24, 3.1), (.12, 4.4), (.26, 4.6), (.16, 6.5), (-.16, 6.5), (-.26, 4.8), (-.12, 4.6), (-.24, 3.3), (-.10, 3.1), (-.20, 2.0)], .82, RAY, bev=.03))
    for s in (1, -1):
        for i, (f, u, l) in enumerate(((1.0, 5.9, 1.5), (1.05, 6.6, 1.9), (.9, 7.2, 1.3))): m.add(spike((0, -s * .55, 6.75), (0, -s * (f + l * .75), u + .15 * i), .36, 4, (0, 0, .12), 2, SUNG if i % 2 else SUNG_D, flat=.6, full=.1))
    m.add(loft([R((-.44, 0, 6.8), .40), R((-.32, 0, 6.8), .78), R((.32, 0, 6.8), .78), R((.44, 0, 6.8), .40)], 9, SUNG_D, side=(0, 1, 0))); m.add(gem(.50, 1.1, 7, (0, 0, 6.8), RAY).rot(0, 90, 0, (0, 0, 6.8))); m.add(loft([R((0, 0, 7.3), .21), R((0, 0, 8.9), .19, turn=20)], 7, CREAM, flat=True)); m.add(loft([R((0, 0, 8.8), .26), R((0, 0, 9.1), .42, turn=12), R((0, 0, 9.4), .36), R((0, 0, 9.9), 0)], 7, SUNG, flat=True)); m.build(ground=False, ao=.25)
    # the slow black sun, radius .6
    m = Model('blacksun'); m.add(blob((.50, .50, .50), sub=2, jit=.05, flat=12, seed=4, col=C('#0f0a20', 'gem'))); m.add(ring(.64, .060, 16, 4, CORONA, .030, jit=.012).rot(0, 90, 0)); m.add(ring(.585, .030, 16, 4, FLARE, .05).rot(0, 90, 0))
    for i in range(12): a = 2 * pi * i / 12; d, t = V((0, cos(a), sin(a))), V((0, -sin(a), cos(a))); m.add(spike(d * .64, d * (.82 + (.24, .10, .16)[i % 3]) + t * .10, .095, 4, (0, 0, 0), 1, CORONA, flat=.5))
    m.build(ground=False, ao=0)


def ice_things():
    for n, hh, w, s in (('ice1', 2.0, .42, 3), ('ice2', 1.65, .46, 8)):                                                                                                                                                      # blocks for walls and ridges
        r = random.Random(s); m = Model(n)
        for i, (x, y, k, q) in enumerate(((0, 0, 1, 1), (.40, .10, .62, .66), (-.38, .16, .74, .60), (.10, -.34, .44, .54))):
            a = r.uniform(0, 60); t = hh * k; lx, ly = r.uniform(-.10, .10), r.uniform(-.06, .06); p = loft([R((x, y, -.45), w * q * .92, turn=a), R((x + lx * .5, y + ly * .5, t * .55), w * q, turn=a + 5), R((x + lx, y + ly, t * .84), w * q * .74, turn=a + 2), R((x + lx * 1.8, y + ly * 1.6, t), .02)], 6, (ICE, ICE_L, ICE_D, ICE)[i], flat=True, jit=.015, seed=s + i); m.add(p.cut((0, 0, t * .80), (r.uniform(-.4, .4), r.uniform(-.4, .4), 1), SNOW))
        m.add(loft([R((0, 0, -.02), w * 1.9, turn=10), R((0, 0, .10), w * 1.55, turn=16), R((0, 0, .16), w * 1.1)], 8, SNOW, flat=True, jit=.02, seed=s)); m.build(ao=.35)
    # Ice Age: a tower of ice, 6 m high
    m = Model('glacier'); r = random.Random(12); m.add(loft([R((0, 0, -.8), 1.25), R((0, 0, 1.6), 1.05, turn=6), R((.08, 0, 4.2), .70, turn=2), R((.10, 0, 6.4), 0)], 7, ICE, flat=True, jit=.05, seed=2).cut((0, 0, 4.4), (.3, .2, 1), ICE_L).cut((0, 0, 1.7), (-.2, .3, -1), ICE_D))
    for i in range(9): a = i * 2.4 + .3; l = r.uniform(1.5, 3.1); d = V((cos(a), sin(a), 0)); m.add(crystal(d * .55 + V((0, 0, -.2)), d * (1.0 + l * .52) + V((0, 0, l)), r.uniform(.34, .52), 5, .45, .8, (ICE_L, ICE, ICE_D)[i % 3], i, tipcol=SNOW))
    for s in (1, -1): m.add(crystal((0, -.70 + 0 * s, 2.55), (s * .30, -.98, 3.15), .20, 5, .5, .6, C('#ff4f86', 'glow'), 3))
    m.add(loft([R((0, 0, -.1), 2.5, turn=8), R((0, 0, .16), 2.0, turn=14), R((0, 0, .34), 1.4)], 11, SNOW, flat=True, jit=.06, seed=4)); m.build(ao=.4)


if __name__ == '__main__':
    for f in (slab, sunsplitter, dawnbringer, eclipse, icebreaker, winterheart, shardstorm, sun_things, ice_things): f()
    export('w_greatblade')
