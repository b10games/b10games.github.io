"""Helpers for the enemies of region 1 and 2: a Rig whose clips can also plant feet (IK) and let soft parts swing by themselves (springs), and eyes."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
import kb


class Puppet(Rig):
    """rig.act(...) = rig.clip(...) plus
    feet = {foot bone: fn(t) -> (x, y, z, rx, ry, rz, w)}: the ankle stays x, y, z metres from its place in the rest pose, whatever the body does (upper and lower leg = its
           parents, solved here); r = turn of the foot in degrees; w = 1 planted .. 0 free (then the keys of the leg count). Values left out are 0 (w: 1).
    soft = {bone: (Hz, damping, gravity[, most degrees = 40])}: the bone lags behind and swings on; `wind` = metres that its tip is pushed. self.soft is used when nothing is given."""

    def __init__(self, bones, name='rig', soft=None):
        super().__init__(bones, name); self.soft = soft or {}; self._feet, self._soft, self._loop, self._wind = {}, {}, False, V((0, 0, 0))

    def act(self, name, dur, keys, loop=False, drag=None, add=None, feet=None, soft=None, wind=(0, 0, 0)):
        self._feet, self._soft, self._loop, self._wind = feet or {}, self.soft if soft is None else soft, loop, V(wind)
        r = self.clip(name, dur, keys, loop, drag, 30, add); self._feet, self._soft = {}, {}; return r

    def matrix(self, b, pose, mp):
        r, l, s = pose; h = self.head[b]; r0 = self.rest[b]
        d = r.to_matrix() if isinstance(r, Quaternion) else Euler([rad(a) for a in r], 'XYZ').to_matrix()
        return mp @ Matrix.Translation(h + V(l)) @ (d @ r0 @ Matrix.Diagonal(s) @ r0.inverted()).to_4x4() @ Matrix.Translation(-h)

    def _leg(self, ft, goal, mp):
        """turns (as quaternions) of upper leg, lower leg and foot so that the ankle gets to `goal`"""
        lo = self.parent[ft]; up = self.parent[lo]; h, k, a = self.head[up], self.head[lo], self.head[ft]; rp = mp.to_quaternion().to_matrix()
        l1, l2 = (k - h).length, (a - k).length; n = (k - h).cross(a - k).normalized(); H = mp @ h; g = V(goal[:3]) + a; d = g - H
        e = d.normalized(); dist = max(abs(l1 - l2) * 1.02 + 1e-4, min(d.length, (l1 + l2) * .998)); N = rp @ n; N = (N - e * N.dot(e)).normalized()
        al = math.acos(max(-1, min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)))); u1 = Matrix.Rotation(-al, 3, N) @ e; u2 = (H + e * dist - H - u1 * l1).normalized()
        def frame(x, y): return Matrix((x, y, x.cross(y))).transposed()
        w1 = frame(u1, N) @ frame((k - h).normalized(), n).transposed(); w2 = frame(u2, N) @ frame((a - k).normalized(), n).transposed()
        wf = Euler([rad(x) for x in goal[3:6]], 'XYZ').to_matrix()
        return [(up, (rp.transposed() @ w1).to_quaternion()), (lo, (w1.transposed() @ w2).to_quaternion()), (ft, (w2.transposed() @ wf).to_quaternion())]

    def _bake(self, name, dur, fn, bones, fps=30):
        feet, soft, loop = self._feet, self._soft, self._loop
        if not feet and not soft: return super()._bake(name, dur, fn, bones, fps)
        n = max(1, round(dur * fps)); order = [b[0] for b in self.bones]; table = []; state = {}; ups = {self.parent[self.parent[f]]: f for f in feet}
        for step in range((5 if loop and soft else 1) * n + 1):
            t = min(dur, (step % n if loop and step < 5 * n and soft else step) / fps); mats, pose, legs = {None: Matrix.Identity(4)}, {}, {}
            for b in order:
                p = [x for x in fn(b, t)]; mp = mats[self.parent[b]]
                if b in ups:
                    g = tuple(feet[ups[b]](t)); g = g + (0, 0, 0, 0, 0, 0, 1)[len(g):]
                    if g[6] > 0: legs.update({x: (q, g[6]) for x, q in self._leg(ups[b], g, mp)})
                if b in legs:
                    q, w = legs[b]; own = p[0] if isinstance(p[0], Quaternion) else Euler([rad(a) for a in p[0]], 'XYZ').to_quaternion()
                    p = [own.slerp(q, w), [x * (1 - w) for x in p[1]], p[2]]
                m = self.matrix(b, p, mp)
                if b in soft:
                    hz, damp, grav, most = (*soft[b], 40)[:4]; w = 2 * pi * hz; h = m @ self.head[b]; d = m @ self.tail[b] - h; reach = max(.2, d.length); goal = h + d.normalized() * reach + self._wind
                    if b not in state: state[b] = [goal.copy(), V((0, 0, 0)), goal.copy()]
                    P, vel, old = state[b]; k = 6; dt = 1 / fps / k
                    if step:
                        for i in range(k):
                            vel += ((old.lerp(goal, (i + 1) / k) - P) * w * w - vel * 2 * damp * w + V((0, 0, -grav))) * dt; P += vel * dt
                    state[b] = [P, vel, goal.copy()]; q = d.rotation_difference(P - h); ax, an = q.to_axis_angle(); q = Quaternion(ax, max(-rad(most), min(rad(most), an)))
                    rp = mp.to_quaternion(); own = p[0] if isinstance(p[0], Quaternion) else Euler([rad(a) for a in p[0]], 'XYZ').to_quaternion()
                    p[0] = rp.inverted() @ q @ rp @ own; m = self.matrix(b, p, mp)
                mats[b], pose[b] = m, p
            table.append(pose)
        table = table[-(n + 1):]
        used = set(bones) | set(soft) | {x for f in feet for x in (f, self.parent[f], self.parent[self.parent[f]])}
        return super()._bake(name, dur, lambda b, t: table[min(n, round(t * fps))][b], used, fps)


def stride(speed, dur, duty=.6, lift=.12, phase=0, side=0, toe=25, heel=15):
    """a walking foot for `feet`: on the ground for `duty` of the cycle (sliding back exactly as fast as the body goes forward), then swung to the front. The clip covers speed * dur metres."""
    a = speed * dur * duty / 2
    def f(t):
        u = (t / dur + phase) % 1
        if u < duty: k = u / duty; return (side, -a + 2 * a * k, 0, toe * max(0, (k - .75) / .25) - heel * max(0, (.18 - k) / .18), 0, 0)
        k = (u - duty) / (1 - duty); e = smooth(k); return (side * (1 + .5 * sin(pi * k)), a - 2 * a * e, lift * sin(pi * k ** .8), toe * (1 - k) ** 1.5 - heel * k ** 3, 0, 0)
    return f


def _pad(v): return tuple(v) + (0, 0, 0, 0, 0, 0, 1)[len(v):]


def path(keys):
    """a curve for `feet`: [(time, (x, y, z, rx, ry, rz, w), ease)] -> fn(t)"""
    ch = [[(k[0], float(_pad(k[1])[i]), k[2] if len(k) > 2 else 'auto') for k in keys] for i in range(7)]
    return lambda t: tuple(kb._hermite(c, t) for c in ch)


def wave(keys, dur, phase=0, flip=False):
    """a closed curve for `feet` in loops: [(0..1, (x, y, z, rx, ry, rz, w))] -> fn(t); phase .5 = half a cycle later, flip = for the other side"""
    ch = [[(k[0], float(_pad(k[1])[i]), 'auto') for k in keys] for i in range(7)]
    for c in ch:
        if c[-1][0] < 1: c.append((c[0][0] + 1, c[0][1], 'auto'))
    ch = [kb._loop_slopes(c, 1) for c in ch]; k = -1 if flip else 1
    def f(t):
        v = [kb._hermite(c, (t / dur + phase) % 1) for c in ch]; return (v[0] * k, v[1], v[2], v[3], v[4] * k, v[5] * k, v[6])
    return f


def still(t): return (0, 0, 0)


def tile(outline, t=.02, inset=.01, col=BONE, edge=None):
    """a flat piece without a back, for eyes and markings that lie on a surface: outline [(x, z), ...] seen from the front, its face looks to -Y. t = 0: only the face"""
    if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(outline, outline[1:] + outline[:1])) < 0: outline = outline[::-1]
    n = len(outline); bm = bmesh.new(); f = [bm.verts.new((p[0], -t, p[1])) for p in (kb._offset(outline, inset) if t and inset else outline)]; bm.faces.new(f)
    if t:
        b = [bm.verts.new((p[0], 0, p[1])) for p in outline]
        for i in range(n): bm.faces.new([b[i], b[(i + 1) % n], f[(i + 1) % n], f[i]])
    bm.normal_update(); p = Part(bm, edge or col); bm.faces.ensure_lookup_table(); bm.faces[0][p.lay] = kb._paint_id(col); return p


def chop(part, co, no, col):
    """takes a corner off (the side the normal points to) like a chisel; the cut shows `col`, the raw material"""
    co, no = V(co), V(no).normalized(); part.cut(co, no, keep='neg'); bmesh.ops.recalc_face_normals(part.bm, faces=part.bm.faces); part.bm.normal_update()
    return part.paint(col, lambda c, n: abs((c - co).dot(no)) < 1e-4 and n.dot(no) > .99)


def clean(part, angle=1.5):
    """after zigzag, patch and chop: joins faces of one colour that lie in one plane again (saves many triangles, looks the same)"""
    for f in part.bm.faces: f.material_index = f[part.lay]
    bmesh.ops.dissolve_limit(part.bm, angle_limit=rad(angle), verts=part.bm.verts, edges=part.bm.edges, delimit={'MATERIAL'})
    for f in part.bm.faces: f.material_index = 0
    return part


def drop(part, where):
    """removes faces nobody can see: where(centre, normal)"""
    part.bm.normal_update(); fs = [f for f in part.bm.faces if where(f.calc_center_median(), f.normal)]; bmesh.ops.delete(part.bm, geom=fs, context='FACES'); return part


def eye(w, h, glow, dark, slant=.5, pupil=None, t=.03):
    """an angry eye that looks to -Y (its left one: the inner corner is at -X): a dark socket, the glowing slit and, if wanted, a dark pupil"""
    s = tile([(-w * .62, -h * .42), (-w * .1, -h * .72), (w * .55, -h * .60), (w * .74, h * .1), (w * .60, h * .74), (-w * .15, h * .5), (-w * .66, h * .02)], t, t * .5, dark)
    join(s, tile([(-w * .44, -h * .30), (0, -h * .48), (w * .42, -h * .38), (w * .52, h * .48), (-w * .02, h * (.42 - slant * .5)), (-w * .48, h * (.28 - slant))], 0, 0, glow).move(0, -t - .004, 0))
    if pupil: join(s, tile([(-w * .13, -h * .34), (w * .06, -h * .36), (w * .10, h * .18), (-w * .11, h * .10)], 0, 0, pupil).move(0, -t - .008, 0))
    return s


def flip(part):
    """the other side's twin of a part that is still at the origin (bones stay as they are)"""
    return part.mat(Matrix.Diagonal((-1, 1, 1, 1)))


# ------------------------------------------------------------------ the three-sided blocks of totemite and totemask
SUN, SUN_D, RED, RED_D, BLUE, BLUE_D, POST, TRIM, LIT, TEAR = C('#ffc313', 'satin'), '#f2542d', C('#e3143c', 'satin'), '#8f1238', C('#2462f2', 'satin'), '#143a9c', C('#4a2350', 'satin'), '#ffeccb', C('#fff07a', 'glow'), C('#8ff4ff', 'glow')


def hexa(k, z, f=1):
    """the outline of a block: three long sides (the first looks to -Y) and three short corners"""
    w, r = .33 * k * f, .3175 * k * f; o = []
    for q in range(3):
        c, s = cos(q * 2 * pi / 3), sin(q * 2 * pi / 3); o += [(x * c + r * s, x * s - r * c, z) for x in (-w, w)]
    return o


def mask_block(k=1.0):
    """a wooden block (its foot is at z = 0) with three carved faces: laughing in front, raging on its left (120 degrees), weeping on its right"""
    h = .58; b = hull(hexa(1, 0, .9) + hexa(1, .05) + hexa(1, h - .05) + hexa(1, h, .9), POST); q = 2 * pi / 3
    for i, c in enumerate((SUN, RED, BLUE)): b.paint(c, lambda _, n, i=i: n.x * sin(q * i) - n.y * cos(q * i) > .97)
    b = join(b, drop(hull(hexa(1, h - .10, 1.02) + hexa(1, h - .075, 1.12) + hexa(1, h - .02, 1.10) + hexa(1, h, .96), TRIM), lambda c, n: abs(n.z) > .99))
    two = lambda o, t, col, y=0: [tile(o, t, t * .4, col).move(0, y, 0), tile([(-x, z) for x, z in o], t, t * .4, col).move(0, y, 0)]
    laugh = [*two([(-.265, .275), (-.165, .395), (-.055, .30), (-.085, .265), (-.165, .335), (-.235, .245)], .02, POST), tile([(-.285, .235), (-.12, .20), (.12, .20), (.285, .235), (.22, .09), (.09, .025), (-.09, .025), (-.22, .09)], .0, 0, '#6b1440').move(0, -.004, 0),
             tile([(-.245, .222), (-.02, .197), (-.03, .135), (-.20, .150)], .015, .004, TRIM), tile([(.045, .197), (.245, .222), (.20, .150), (.05, .135)], .015, .004, TRIM), tile([(-.12, .075), (.02, .095), (.13, .07), (.07, .03), (-.07, .03)], 0, 0, '#ff6f8d').move(0, -.007, 0), *two([(-.315, .245), (-.285, .285), (-.255, .235), (-.285, .19)], 0, SUN_D, -.002)]
    rage = [tile([(-.315, .47), (-.06, .335), (0, .365), (.06, .335), (.315, .47), (.29, .365), (.075, .255), (0, .29), (-.075, .255), (-.29, .365)], .05, .012, POST), *two([(-.265, .345), (-.08, .255), (-.095, .205), (-.235, .25)], 0, LIT, -.004), hull([(-.05, 0, .19), (.05, 0, .19), (-.03, 0, .30), (.03, 0, .30), (0, -.07, .20), (0, -.04, .29)], RED_D),
            tile([(-.25, .165), (.25, .165), (.285, .03), (.18, .01), (-.18, .01), (-.285, .03)], .02, .005, TRIM), tile([(-.265, .085), (-.19, .120), (-.12, .060), (-.045, .115), (.03, .060), (.10, .115), (.18, .060), (.27, .095), (.27, .065), (.18, .030), (.10, .085), (.03, .030), (-.045, .085), (-.12, .030), (-.19, .090), (-.265, .055)], 0, 0, '#6b1440').move(0, -.024, 0)]
    weep = [*two([(-.29, .345), (-.035, .465), (-.025, .41), (-.27, .295)], .03, BLUE_D), *two([(-.265, .275), (-.065, .345), (-.055, .285), (-.12, .235), (-.225, .22)], 0, LIT, -.004), *two([(-.225, .235), (-.13, .245), (-.12, .06), (-.155, .012), (-.215, .05)], 0, TEAR, -.008), tile([(-.095, .03), (-.085, .11), (0, .155), (.085, .11), (.095, .03), (.045, .07), (0, .085), (-.045, .07)], .02, .005, POST)]
    for i, f in enumerate((laugh, rage, weep)): b = join(b, join(*f).move(0, -.3175, 0).rot(0, 0, 120 * i))
    return b.scale(k)


def stub(x, y=0, k=1):
    """one of their feet: a broad stump with two pale toes"""
    p = hull([(-.09, -.15, 0), (.09, -.15, 0), (-.10, .10, 0), (.10, .10, 0), (-.08, -.12, .07), (.08, -.12, .07), (-.08, .09, .13), (.08, .09, .13)], '#c98a4e')
    for q in (-.048, .048): join(p, hull([(q - .042, -.21, 0), (q + .042, -.21, 0), (q - .046, -.12, 0), (q + .046, -.12, 0), (q - .03, -.17, .075), (q + .03, -.17, .075), (q, -.10, .085)], TRIM))
    return drop(p, lambda c, n: n.z < -.95).scale(k).move(x, y, 0)
