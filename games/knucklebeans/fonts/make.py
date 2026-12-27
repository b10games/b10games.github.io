# Makes the lettering of the game: python3 fonts/make.py   (needs: pip install fonttools brotli skia-pathops)
#   knuckle.woff2       display letters: Tektur Black, re-cut with straight facets, slightly crooked and slanted (both fonts: SIL Open Font License, see OFL.txt)
#   signika.woff2       text letters: Signika, latin
#   ../js/ui/glyphs.js  the same display letters as polygons, for words cut out of stone (js/ui/cut.js)
import os, re, sys, json, math, random, subprocess
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
import pathops
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = os.environ.get('KB_TMP', '/tmp'); SHEAR = .125
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
def curl(u): return subprocess.run(['curl', '-sS', '--fail', '-A', UA, u], check=True, capture_output=True).stdout
def google(q, out):
    if not os.path.exists(out):
        css = curl('https://fonts.googleapis.com/css2?family=' + q).decode(); open(out, 'wb').write(curl(re.search(r'/\* latin \*/.*?url\(([^)]+)\)', css, re.S).group(1)))
    return out

def ang(a, b, c): x1, y1, x2, y2 = b[0]-a[0], b[1]-a[1], c[0]-b[0], c[1]-b[1]; return abs(math.degrees(math.atan2(x1*y2-y1*x2, x1*x2+y1*y2)))
def flat(rec):                                                    # curves become one or two straight cuts
    cs, cur = [], []
    for op, a in rec:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; st = ((pts[-1][0]+pts[0][0])/2, (pts[-1][1]+pts[0][1])/2); cur = [st]; pts.append(st)
            p0 = cur[-1]
            while pts:
                if len(pts) > 2: c = pts[0]; e = ((c[0]+pts[1][0])/2, (c[1]+pts[1][1])/2); pts = pts[1:]
                else: c, e = pts[0], pts[-1]; pts = []
                n = 1 if ang(p0, c, e) < 25 else 2
                for i in range(1, n+1): s = i/n; m = 1-s; cur.append(tuple(m*m*p0[k]+2*m*s*c[k]+s*s*e[k] for k in (0, 1)))
                p0 = e
        else:
            if len(cur) > 2: cs.append(cur)
            cur = []
    return cs
def clean(c, short=20):
    c = list(c); go = True
    while go and len(c) > 4:
        go = False
        for i in range(len(c)):
            a, b, d = c[i-1], c[i], c[(i+1) % len(c)]
            if math.dist(a, b) < 4 or ang(a, b, d) < 7: del c[i]; go = True; break
            if math.dist(b, d) < short: c[i] = ((b[0]+d[0])/2, (b[1]+d[1])/2); del c[(i+1) % len(c)]; go = True; break
    return c
def area(c): return sum(c[i-1][0]*c[i][1]-c[i][0]*c[i-1][1] for i in range(len(c)))/2
def inside(p, c):
    r = False
    for i in range(len(c)):
        a, b = c[i-1], c[i]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: r = not r
    return r
def crooked(name, cs, w):                                         # the hand of the carver: every letter leans a little in its own way
    r = random.Random('kb' + name); xs = [p[0] for c in cs for p in c]; ys = [p[1] for c in cs for p in c]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); W, H = max(1, x1-x0), max(1, y1-y0)
    k = min(1, W/400) * min(1, H/500); q = [((r.random()-.5)*34*k, (r.random()-.5)*26*k) for _ in range(4)]
    def f(p):
        u, v = (p[0]-x0)/W, (p[1]-y0)/H; dx = (q[0][0]*(1-u)+q[1][0]*u)*(1-v)+(q[2][0]*(1-u)+q[3][0]*u)*v; dy = (q[0][1]*(1-u)+q[1][1]*u)*(1-v)+(q[2][1]*(1-u)+q[3][1]*u)*v
        return (p[0]+dx+(r.random()-.5)*11*k, p[1]+dy+(r.random()-.5)*9*k)
    return [[f(p) for p in c] for c in cs]

src = google('Tektur:wght@900', TMP + '/tektur.woff2'); f = TTFont(src); gs = f.getGlyphSet(); cmap = f.getBestCmap(); glyf = f['glyf']; done = {}
marks = {n for n in f.getGlyphOrder() if n in ('gravecomb', 'acutecomb') or 'comb' in n}
for n in f.getGlyphOrder():
    pen = pathops.Path(); gs[n].draw(pen.getPen(glyphSet=gs)); pen.simplify(clockwise=True); rec = DecomposingRecordingPen(gs); pen.draw(rec); cs = [clean(c) for c in flat(rec.value)]
    if cs and n not in marks: cs = crooked(n, cs, gs[n].width)
    o = []
    for i, c in enumerate(cs):
        hole = sum(inside(c[0], d) for j, d in enumerate(cs) if j != i) % 2; o.append(c[::-1] if (area(c) > 0) != bool(hole) else c)      # outside: clockwise on screen
    done[n] = o
for n, cs in done.items():
    p = TTGlyphPen(None)
    for c in cs:
        q = [(round(x+y*SHEAR), round(y)) for x, y in c]; p.moveTo(q[0]); [p.lineTo(z) for z in q[1:]]; p.closePath()
    glyf[n] = p.glyph() if cs else Glyph()
    aw = f['hmtx'][n][0]; f['hmtx'][n] = (aw, min([round(x+y*SHEAR) for c in cs for x, y in c], default=0))
for t in ('prep', 'fpgm', 'cvt ', 'STAT', 'gasp'):
    if t in f: del f[t]
for rec in f['name'].names:
    if rec.nameID in (1, 3, 4, 6, 16): rec.string = {6: 'Knuckle-Black'}.get(rec.nameID, 'Knuckle')
f['name'].setName('Based on Tektur, Copyright 2023 The Tektur Project Authors (https://www.github.com/hyvyys/Tektur)', 0, 3, 1, 0x409)
f.flavor = 'woff2'; f.save(HERE + '/knuckle.woff2')
K = 100 / f['OS/2'].sCapHeight; G = {}
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?'-&.,:+/%\u00c6\u00d8\u00c5":
    n = cmap[ord(ch)]; G[ch] = [round(f['hmtx'][n][0]*K, 1), [[[round(x*K, 1), round(100-y*K, 1)] for x, y in c] for c in done[n]]]
open(HERE + '/../js/ui/glyphs.js', 'w').write('// Letters as polygons, made by fonts/make.py: letter: [width, [outline, ...]], capitals are 100 high.\nexport const GLYPHS = ' + json.dumps(G, separators=(',', ':'), ensure_ascii=False) + ';\n')
s = TTFont(google('Signika:wght@300..700', TMP + '/signika.woff2')); s.flavor = 'woff2'; s.save(HERE + '/signika.woff2')
open(HERE + '/OFL.txt', 'wb').write(curl('https://raw.githubusercontent.com/google/fonts/main/ofl/tektur/OFL.txt').replace(b'This Font Software is', b'Copyright 2018 The Signika Project Authors (https://github.com/googlefonts/Signika).\nknuckle.woff2 is a changed version of Tektur made for this game.\n\nThis Font Software is', 1))
for n in ('knuckle.woff2', 'signika.woff2', '../js/ui/glyphs.js'): print(n, os.path.getsize(HERE + '/' + n))
