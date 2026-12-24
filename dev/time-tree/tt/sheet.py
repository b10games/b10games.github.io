# python3 sheet.py out.png cols width name name ... : pictures side by side
import sys
from PIL import Image, ImageDraw
out, cols, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = sys.argv[4:]
ims = [Image.open(n + '.png').convert('RGB') for n in L]
w, h = ims[0].size; H = int(h * W / w); rows = (len(L) + cols - 1) // cols
o = Image.new('RGB', (cols * (W + 6), rows * (H + 6)), (20, 24, 40)); d = ImageDraw.Draw(o)
for i, m in enumerate(ims):
    x, y = (i % cols) * (W + 6), (i // cols) * (H + 6); o.paste(m.resize((W, int(m.size[1] * W / m.size[0]))), (x, y)); d.text((x + 6, y + H - 16), L[i], fill=(255, 255, 120))
o.save(out); print(o.size)
