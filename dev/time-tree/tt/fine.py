import json,re,sys
prev=None; n=0; lines=[]
for l in open(sys.argv[1]):
    m=re.search(r'>\s*(\{.*\})\s*$',l)
    if m: lines.append(json.loads(m.group(1)))
lim=float(sys.argv[2]) if len(sys.argv)>2 else 9
for i,s in enumerate(lines):
    if i and (abs(s['x']-lines[i-1]['x'])+abs(s['z']-lines[i-1]['z'])>lim or s.get('fall') or s['y']<lines[i-1]['y']-6):
        n+=1
        if n<30: print(i, s)
print(len(lines), lines[-1] if lines else '')
