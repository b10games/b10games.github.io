# the front page picture: one Tree, three ages (sky | forest | city), divided by two slanting golden lines
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
S, F, C, out = sys.argv[1:5]; W, H = 1152, 720
def load(n): i = Image.open(n + '.png').convert('RGB'); return i.crop(((1280 - W) // 2, 0, (1280 + W) // 2, 720))
s, f, c = load(S), load(F), load(C); K = 4
def line(x0, x1): return (x0 * W, x1 * W)
A, B = line(0.375, 0.285), line(0.715, 0.625)
def mask(poly): m = Image.new('L', (W * 2, H * 2), 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in poly], fill=255); return m.resize((W, H), Image.LANCZOS)
img = f.copy(); img.paste(s, (0, 0), mask([(0, 0), (A[0], 0), (A[1], H), (0, H)])); img.paste(c, (0, 0), mask([(B[0], 0), (W, 0), (W, H), (B[1], H)]))
glow = Image.new('RGB', (W, H), 0); d = ImageDraw.Draw(glow)
for a in (A, B): d.line([(a[0], -4), (a[1], H + 4)], fill=(255, 196, 96), width=9)
img = ImageChops.screen(img, glow.filter(ImageFilter.GaussianBlur(9)))
top = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(top)
for a in (A, B): d.line([(a[0] * 2, -8), (a[1] * 2, H * 2 + 8)], fill=255, width=7)
img.paste(Image.new('RGB', (W, H), (255, 244, 214)), (0, 0), top.resize((W, H), Image.LANCZOS))
img.resize((800, 500), Image.LANCZOS).save(out, quality=88, optimize=True); print(out)
