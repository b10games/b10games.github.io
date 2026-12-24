# spec.py out.png name name …: spectrograms of the dumped sounds, stacked (low notes at the bottom, a log scale)
import sys, numpy as np
from PIL import Image, ImageDraw
W,H=900,170; names=sys.argv[2:]; im=Image.new('RGB',(W+90,H*len(names)),(12,12,20)); dr=ImageDraw.Draw(im)
for k,n in enumerate(names):
    x=np.fromfile('out/snd_'+n+'.f32',dtype='<f4'); N=2048; hop=max(1,(len(x)-N)//W); w=np.hanning(N)
    F=np.array([np.abs(np.fft.rfft(x[i*hop:i*hop+N]*w)) if i*hop+N<=len(x) else np.zeros(N//2+1) for i in range(W)])
    f=np.geomspace(60,12000,H); b=np.clip((f/32000*N),0,N//2-1); lo=b.astype(int); fr=b-lo; S=F[:,lo]*(1-fr)+F[:,lo+1]*fr; S=20*np.log10(S+1e-3); S=np.clip((S-S.max()+62)/62,0,1)
    a=np.zeros((H,W,3),np.uint8); s=S.T[::-1]; a[...,0]=(np.clip(s*1.6-0.3,0,1)*255); a[...,1]=(np.clip(s*1.8-0.75,0,1)*255); a[...,2]=(np.clip(s*1.2,0,1)*180)
    im.paste(Image.fromarray(a),(90,k*H)); dr.text((4,k*H+6),n,fill=(255,255,255)); dr.text((4,k*H+22),'%.1f s'%(len(x)/32000),fill=(180,180,200))
    for q in (100,250,500,1000,2000,4000,8000): y=int(k*H+H-1-np.log(q/60)/np.log(200)*H); dr.text((52,y-6),str(q),fill=(140,150,180))
    dr.line((0,k*H,W+90,k*H),fill=(60,60,90))
im.save('out/'+sys.argv[1])
