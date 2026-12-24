# every pair of numbers in the game's code that is a place near (x, z): nearxz.py <js folder> x z r
import re, sys, os
root, x, z, r = sys.argv[1], *map(float, sys.argv[2:5])
num = re.compile(r'(-?\d+(?:\.\d+)?)')
for d, _, fs in os.walk(root):
    for f in sorted(fs):
        if not f.endswith('.js'): continue
        for n, l in enumerate(open(os.path.join(d, f), encoding='utf-8'), 1):
            ms = list(num.finditer(l))
            for i, m in enumerate(ms):
                for j in (i + 1, i + 2):
                    if j >= len(ms) or ms[j].start() - m.end() > 14: continue
                    a, b = float(m.group()), float(ms[j].group())
                    if (a - x) ** 2 + (b - z) ** 2 < r * r: print(f'{os.path.relpath(os.path.join(d, f), root)}:{n}: ({a:g}, {b:g})  …{l[max(0, m.start() - 50):ms[j].end() + 40].strip()}…')
