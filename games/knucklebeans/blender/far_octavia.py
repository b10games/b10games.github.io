"""The last boss of THE DROWNED COURT far away (MAPS 5): EMPRESS OCTAVIA sits in her shell, in the real size and with the origin of her first form (boss_octavia.py). She also sits in her arena like this until the fight begins."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boss_octavia_kit import *

at = lambda n, u, p, d: (n, u, V(p), V(p) + V(d))
KEEP = {'head', 'mantle1', 'mantle2', 'crown', 'lidL', 'lidR'}
rig = use(Rig([at('root', None, (0, MID, 0), (0, 0, 1)), at('chest', 'root', (0, 3.9, 4.0), (0, 0, 2)), at('collar', 'chest', (0, 5, 8.0), (0, 0, 3)), at('neck', 'chest', NECK1 - V((0, 0, .5)), (0, 0, .6))] + [b for b in bust_bones(NECK1, 1) if b[0] in KEEP], 'octavia_rig'))
m, e = Model('octavia'), Model('octavia_eyes'); m.add(gown(14), 'root'); roots(m, 'root', ((-64, 0), (-24, 1.6), (22, .6), (62, 1.0)), False)
bodice(m, NECK1, 1); m.add(collar(1).move(NECK1), 'collar'); bust(m, NECK1, 1, 1, eyes=e); rig.bind(m.build(ao=.55, reach=2.5)); rig.bind(e.build(ao=0))


def held(chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), lid=30, hair=0, breath=0, fan=0):
    return {'chest': dict(r=chest, s=(1 + breath, 1 + breath * 1.4, 1 + breath * .5)), 'neck': neck, 'head': head, 'lidL': (-lid, 0, 0), 'lidR': (-lid, 0, 0), 'mantle1': (hair, 0, 0), 'mantle2': (hair * 1.3, 0, 0), 'collar': (-fan, 0, 0)}
def loop(name, dur, a, b, blink=()):
    rig.clip(name, dur, [(0, a), (dur * .46, b, 'inout'), (dur, a, 'inout')] + [(t, {'lidL': (-k, 0, 0), 'lidR': (-k, 0, 0)}, 'lin') for t, k in blink], loop=True)
loop('sleep', 6, held((5, 0, 0), (6, 0, 0), (17, 7, -5), 0, 4), held((3.5, 0, 0), (5, 0, 0), (15, 8, -5), 0, 6, .02, 2))
loop('eyes', 5.5, held((2, 0, 0), (3, 0, 0), (9, 5, 4), 34, 2), held((1, 0, 0), (2, 0, 0), (7, 4, 6), 34, 4, .018, 1), ((3.0, 34), (3.12, 0), (3.3, 34)))
loop('head', 6, held((-2, 0, 0), (-2, 0, 0), (-3, -4, -16), 46, 0, 0, 2), held((-3, 0, 0), (-3, 0, 0), (-1, 5, 15), 46, 2, .018, 4), ((4.4, 46), (4.52, 0), (4.7, 46)))
loop('stand', 5, held((9, 0, 0), (4, 0, 0), (5, 0, 3), 70, 5, 0, 10), held((11, 0, 0), (6, 0, 0), (3, 0, -3), 76, 9, .02, 16))
export('far_octavia', [rig.obj, m.obj, e.obj])
