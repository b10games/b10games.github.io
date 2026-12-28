"""The last boss of TANGLEWILD far away (MAPS 5): the closed bud of MOTHER THORN in her real size, with the same origin as her first form. She also stands in her arena like this until the fight begins."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boss_motherthorn_kit import *

rig = Rig([b for b in bud_bones() if b[0][0] != 'q'], 'motherthorn_rig')
m = Model('motherthorn'); bud(m, eye=False, inner='bud'); rig.bind(m.build(ao=.6, reach=2.2))
e = Model('motherthorn_eyes'); [e.add(p.move((0, -3.08, 7.2)), 'eye') for p in eyes()]; rig.bind(e.build(ao=0))


def tip(w, a):
    """leans outward (+) or inward by a degrees, for a part that stands at the angle w"""
    return (-a * cos(rad(w)), a * sin(rad(w)), 0) if False else (a * cos(rad(w)), a * sin(rad(w)), 0)
def held(open_s=0, open_p=0, lean=(0, 0, 0), eye=1, breath=0, crown=0, turn=0):
    p = {'stem': (lean[0] * .4, lean[1] * .4, 0), 'bud': dict(r=(lean[0] * .6, lean[1] * .6, turn), s=(1 + breath, 1 + breath * .5, 1 + breath)), 'eye': dict(s=(1, eye, 1)), 'crown': dict(r=(0, 0, crown * 2), l=(0, 0, crown * .04))}
    for i, w in enumerate(SEPAL): p[f's{i + 1}'] = tip(w, open_s * (1 if i else .5))
    for i, w in enumerate(PETAL): p[f'p{i + 1}'] = tip(w, open_p)
    return p
def loop(name, dur, a, b, blink=()):
    rig.clip(name, dur, [(0, a), (dur * .46, b, 'inout'), (dur, a, 'inout')] + [(t, {'eye': dict(s=(1, k, 1))}, 'lin') for t, k in blink], loop=True)
loop('sleep', 6, held(eye=.04, lean=(7, 5, 0)), held(eye=.04, lean=(8.5, 4, 0), breath=.018, open_s=1.5))
loop('eyes', 5.5, held(eye=.75, lean=(3, 2, 0)), held(eye=.75, lean=(1.5, 3, 0), breath=.016, open_s=2), ((3.1, .75), (3.2, .05), (3.35, .75)))
loop('head', 6, held(lean=(9, -8, 0), turn=-14, eye=1, open_s=3), held(lean=(11, 7, 0), turn=13, eye=1.1, breath=.018, open_s=5), ((4.5, 1.05), (4.6, .05), (4.75, 1.05)))
loop('stand', 5, held(lean=(-3, 0, 0), open_s=13, open_p=4, eye=1.2, crown=1), held(lean=(-4, 0, 0), open_s=17, open_p=6, eye=1.35, crown=4, breath=.025))
export('far_motherthorn', [rig.obj, m.obj, e.obj])
