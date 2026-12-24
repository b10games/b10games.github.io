# the walking player's steps between two times: wlog.py <log> <from> <to> [from to ...]
import sys, json
L = [json.loads(l[l.index('{'):]) for l in open(sys.argv[1]) if l.lstrip()[:1].isdigit() and '{"t"' in l]
a = [float(x) for x in sys.argv[2:]]
for i in range(0, len(a), 2):
    for e in L:
        if a[i] <= e['t'] <= a[i + 1]: print(round(e['t']), e['step'], 'gd', round(e['gd']), 'pos', e['pos'], e['kind'], e['mk'], 'st', e['st'], 'hp', e['hp'], 'falls', e['falls'], 'foes', e['foes'])
    print('--')
