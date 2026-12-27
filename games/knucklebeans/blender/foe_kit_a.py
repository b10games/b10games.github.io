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
