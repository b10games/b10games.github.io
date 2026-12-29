"""EMPRESS OCTAVIA, form 1: the audience (see boss_octavia_kit.py). She sits; her eight arms a1-a8 (seven bones, h = the end that holds a thing, g = where a bean can hit it) stand here in two rows, js/game/bosses/octavia.js lays
them on curves. -> assets/b_octavia.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boss_octavia_kit import *

SEG, N = 1.5, 7
HOME = [V((s * (7.5 + 3.4 * j), -17 + (j % 2) * 1.5, 0)) for j in range(4) for s in (1, -1)]
up = lambda n, u, p, l: (n, u, V(p), V(p) + V((0, 0, l)))
bones = [up('root', None, (0, MID, 0), 1), up('gown', 'root', (0, MID, .4), 2), up('chest', 'root', (0, 3.9, 4.0), 2), ('collar', 'chest', NECK1 + V((0, 1.7, -.4)), NECK1 + V((0, 3.2, 3))), up('neck', 'chest', NECK1 - V((0, 0, .5)), .6)] + bust_bones(NECK1, 1)
for i, o in enumerate(HOME): bones += [up(f'a{i + 1}{k + 1}', 'root', o + V((0, 0, SEG * k)), SEG) for k in range(N)] + [up(f'h{i + 1}', 'root', o + V((0, 0, SEG * N)), 1), up(f'g{i + 1}', 'root', o, 1)]
rig = use(Puppet(bones, 'octavia1_rig', {'earL': (1.3, .16, 0, 30), 'earR': (1.3, .16, 0, 30), 'mantle2': (1.5, .28, 0, 14), 'curlL': (1.8, .22, 0, 16), 'curlR': (1.8, .22, 0, 16), 'collar': (2.4, .3, 0, 8)}))
m = Model('octavia1'); m.add(gown(), 'gown'); roots(m, 'gown', ((-70, 0), (-38, 1.2), (-8, .2), (20, 1.4), (48, .4), (74, .8))); bodice(m, NECK1, 1); m.add(collar().move(NECK1), 'collar'); bust(m, NECK1, 1)
for i, o in enumerate(HOME):
    m.add(limb(.92, .40, SEG * N, N + 1, 6, seed=i).move(o), along(rig.seg(*[f'a{i + 1}{k + 1}' for k in range(N)]), .45)); m.add(cuff(.44).move(o + V((0, 0, SEG * N - .35))), f'a{i + 1}{N}'); m.add(grip(.42).move(o + V((0, 0, SEG * N))), f'h{i + 1}')
rig.bind(m.build(ao=.6, reach=2.5))


def pose(chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), lid=38, lidr=None, brow=0, browz=0, mouth=1, hair=0, fan=0, crown=(0, 0, 0), breath=0, gown=0, ls=None):
    """lid: degrees open (0 closed, 38 bored, 75 wide)"""
    r = lid if lidr is None else lidr
    return {'chest': dict(r=chest, s=(1 + breath, 1 + breath * 1.4, 1 + breath * .5)), 'neck': neck, 'head': head, 'lidL': (-lid, 0, 0), 'lidR': (-r, 0, 0), 'browL': dict(r=(0, -browz, 0), l=(0, 0, brow)), 'browR': dict(r=(0, browz, 0), l=(0, 0, brow)),
            'jaw': dict(s=(mouth, 1 + (mouth - 1) * .8, mouth)), 'mantle1': (hair, 0, 0), 'mantle2': (hair * 1.3, 0, 0), 'collar': (-fan, 0, 0), 'crown': crown, 'gown': dict(s=(1 + gown, 1 + gown, 1 - gown))}
P = pose
A = P(head=(-3, 0, 0))
rig.act('idle', 6, [(0, P((0, 0, 0), (0, 0, 0), (-3, 0, 4), 38)), (1.6, P((-1, 2, 0), (-1, 0, 0), (-4, 3, 12), 38, breath=.014), 'inout'), (3.1, P((0, 0, 0), (0, 0, 0), (-2, -2, -2), 38), 'inout'), (4.5, P((-1, -2, 0), (-1, 0, 0), (-5, -4, -12), 36, 42, .1, breath=.014), 'inout'), (6, P((0, 0, 0), (0, 0, 0), (-3, 0, 4), 38), 'inout')], True)
rig.act('stun', 1.2, [(0, P((14, 0, 0), (8, 0, 0), (12, 0, 7), 6, brow=-.15, browz=-16, mouth=1.3, hair=8)), (.3, P((15, 0, 0), (8, 0, 0), (14, 4, -8), 0, brow=-.2, browz=-18, mouth=1.5, hair=10), 'inout'), (.6, P((14, 0, 0), (8, 0, 0), (12, 0, 7), 4, brow=-.15, browz=-16, mouth=1.3, hair=8), 'inout'), (.9, P((15, 0, 0), (8, 0, 0), (14, -4, -8), 0, brow=-.2, browz=-18, mouth=1.5, hair=10), 'inout'), (1.2, P((14, 0, 0), (8, 0, 0), (12, 0, 7), 6, brow=-.15, browz=-16, mouth=1.3, hair=8), 'inout')], True)
rig.act('command', 2.4, [(0, A), (.34, P((-7, 0, 0), (-6, 0, 0), (-12, 0, -6), 30, 34, .25, mouth=.8, hair=-4), 'out'), (.62, P((9, 0, 0), (7, 0, 0), (8, 0, 3), 60, brow=.1, browz=14, mouth=1.7, hair=9, fan=6), 'in'), (.78, P((8, 0, 0), (6, 0, 0), (7, 0, 3), 58, brow=.1, browz=14, mouth=1.5, hair=2, fan=4), 'out'), (1.5, P((5, 0, 0), (4, 0, 0), (2, 0, -3), 44, brow=.05, browz=6, mouth=1), 'inout'), (2.4, A, 'inout')])
rig.act('stare', 3.4, [(0, A), (.5, P((-5, 0, 0), (-5, 0, 0), (-9, 0, 0), 0, brow=.2, mouth=.8, hair=-4), 'inout'), (1.25, P((-4, 0, 0), (-4, 0, 0), (-8, 0, 0), 0, brow=.25, mouth=.8), 'hold'), (1.42, P((13, 0, 0), (9, 0, 0), (4, 0, 0), 88, brow=.5, browz=10, mouth=1.1, hair=8, fan=10), 'snap'), (2.6, P((13, 0, 0), (9, 0, 0), (4, 0, 0), 84, brow=.45, browz=10, mouth=1.1, hair=4, fan=10), 'hold'), (3.4, A, 'inout')])
laugh = [(0, A), (.3, P((-6, 0, 0), (-6, 0, 0), (-12, 0, 6), 12, 20, .3, mouth=1.2, hair=-6), 'out')]
for i in range(5): laugh += [(.42 + i * .22, P((-3, 0, 0), (-4, 0, 0), (-8, 0, 4), 8, 16, .3, mouth=1.0, hair=2), 'in'), (.53 + i * .22, P((-7, 0, 0), (-7, 0, 0), (-14, 0, 8), 6, 12, .35, mouth=1.7, hair=-6), 'out')]
rig.act('laugh', 2.2, laugh + [(2.2, A, 'inout')])
rig.act('intro', 8.4, [(0, P((6, 0, 0), (5, 0, 0), (13, 8, -7), 0, hair=5)), (1.5, P((5, 0, 0), (5, 0, 0), (12, 8, -7), 0, hair=6, breath=.02), 'inout'), (2.0, P((5, 0, 0), (5, 0, 0), (12, 8, -7), 0, 44, .2, hair=6), 'out'), (2.9, P((5, 0, 0), (5, 0, 0), (11, 8, -7), 0, 50, .3, hair=6), 'hold'), (3.7, P((-4, 0, 0), (-4, 0, 0), (-9, 0, 0), 34, brow=.1, hair=-5, fan=2), 'inout'), (4.6, P((-3, 0, 0), (-3, 0, 0), (-7, 4, 9), 34, 40, .2, hair=0, fan=4), 'inout'),
    (6.9, P((-4, 0, 0), (-4, 0, 0), (-9, -4, -9), 32, 38, .2, fan=6), 'inout'), (7.3, P((8, 0, 0), (6, 0, 0), (5, 0, 0), 62, brow=.2, browz=12, mouth=1.8, hair=8, fan=12), 'in'), (7.7, P((7, 0, 0), (5, 0, 0), (4, 0, 0), 60, brow=.2, browz=12, mouth=1.6, hair=2, fan=10), 'out'), (8.4, A, 'inout')])
# she loses her patience, and pulls herself together: an octopus fits through any keyhole, even through her own collar
shake = lambda i: P((-6, 0, 0), (-7, 3 if i % 2 else -3, 0), (-14, 5 if i % 2 else -5, 0), 92, brow=.5, browz=20, mouth=2.4 if i % 2 else 2.1, hair=-9 if i % 2 else 5, fan=18)
rig.act('leave', 5.2, [(0, P((8, 0, 0), (6, 0, 0), (9, 0, 0), 10, brow=-.2, hair=6)), (.5, P((9, 0, 0), (7, 0, 0), (11, 0, 0), 30, 12, brow=-.1, browz=8, hair=7), 'inout'), (.95, P((10, 0, 0), (8, 0, 0), (12, 0, 0), 70, brow=-.1, browz=20, mouth=.7, hair=8), 'inout'), (1.2, shake(0), 'snap')] + [(1.2 + i * .1, shake(i), 'lin') for i in range(1, 12)]
    + [(2.6, P((4, 0, 0), (4, 0, 0), (4, 0, 0), 50, brow=.1, browz=16, mouth=1, fan=8, gown=-.05), 'inout'), (3.0, {**P((-2, 0, 0), (0, 0, 0), (-4, 0, 0), 90, brow=.5, mouth=1.5, fan=20, gown=-.10), 'head': dict(r=(-4, 0, 0), l=(0, 0, .8), s=(.92, .92, 1.12))}, 'out'),
       (3.35, {**P(lid=90, mouth=.6, fan=24, gown=.10), 'head': dict(l=(0, 0, -3.2), s=(.42, .42, .5)), 'neck': dict(s=(.8, .8, .5)), 'chest': dict(s=(1.25, 1.25, .8))}, 'in'), (3.6, {**P(lid=90, fan=-6, gown=.05), 'head': dict(l=(0, 0, -4.6), s=(.05, .05, .05)), 'neck': dict(s=(.3, .3, .1)), 'chest': dict(s=(1.3, 1.3, .62))}, 'in'),
       (3.9, {**P(lid=90, fan=22, gown=.16), 'head': dict(l=(0, 0, -5.0), s=(.03, .03, .03)), 'neck': dict(s=(.2, .2, .1)), 'chest': dict(r=(10, 0, 4), s=(1.1, 1.1, .5))}, 'out'), (5.2, {**P(lid=90, fan=30, gown=.30), 'head': dict(l=(0, 0, -5.0), s=(.03, .03, .03)), 'neck': dict(s=(.2, .2, .1)), 'chest': dict(r=(16, 4, 6), s=(1.0, 1.0, .42))}, 'inout')])
export('b_octavia', [rig.obj, m.obj])
