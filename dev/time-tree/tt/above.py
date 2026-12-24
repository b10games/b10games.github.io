import json,sys
from PIL import Image, ImageDraw
D='/tmp/claude-0/s/796632787297/scratchpad/tt/out/'; n=sys.argv[1] if len(sys.argv)>1 else 'v'
im=Image.open(D+'lv_'+n+'_above.png').convert('RGB'); d=ImageDraw.Draw(im); W,H=im.size
for k,x,y,a,b in json.load(open(D+'above.json')):
    X,Y=x*W,y*H; d.ellipse([X-3,Y-3,X+3,Y+3],fill=(255,40,40)); d.text((X+5,Y-6),k,fill=(255,255,0))
im.save(D+'above_t.png')
