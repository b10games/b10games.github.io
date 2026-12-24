import math, itertools
def rx(a,v): x,y,z=v; return (x, y*math.cos(a)-z*math.sin(a), y*math.sin(a)+z*math.cos(a))
def rz(c,v): x,y,z=v; return (x*math.cos(c)-y*math.sin(c), x*math.sin(c)+y*math.cos(c), z)
def add(a,b): return tuple(p+q for p,q in zip(a,b))
SH=(-1.86,4.66,0)
def wrist(a,c,e):
    up=rx(a,rz(c,(0,-1.42,0)))
    fo=rx(a,rz(c,rx(e,(0,-1.46,0))))
    el=add(SH,up); return el, add(el,fo)
# check the guard pose
print('guard', wrist(-1.05,0.38,-0.95))
target=(-1.05,3.05,2.05)
best=None
for a in [i*0.02 for i in range(-90,1)]:
  for c in [i*0.02 for i in range(0,40)]:
    for e in [i*0.02 for i in range(-90,1)]:
      el,w=wrist(a,c,e); d=math.dist(w,target)
      # keep the elbow out to the side a little and the forearm pointing forward-down
      pen = d + 0.05*abs(e+0.5)
      if best is None or pen<best[0]: best=(pen,a,c,e,el,w)
print('brace', [round(x,3) if isinstance(x,float) else tuple(round(y,2) for y in x) for x in best])
