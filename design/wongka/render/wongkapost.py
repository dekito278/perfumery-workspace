# Wongka!: grade the rendered falls, let the mist breathe with the water (three breaths, as in the render), let the
# glittering drops bloom, then the cream. There is no clean photo of the Wongka! bottle yet, so nothing of it is shown.
# python wongkapost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_wongka'+SUF; OUT=('jw' if WIDE else 'j')+'_wongka'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.6 if WIDE else .5
FOG=gaussian_filter(np.random.default_rng(5).normal(size=(H//8+8,W//8+8)),3)

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def frame(i):
    p=min(i,NB-1)/(NB-1)
    x=load(min(i,NB-1))
    breath=.5-.5*np.cos(2*np.pi*3*p)                                     # the falls breathe three times
    # mist low in the picture, drifting sideways, thicker on the in-breath
    o=int(i*.6)%8; fog=np.kron(FOG[o//2:o//2+H//8+1,o:o+W//8+1],np.ones((8,8)))[:H,:W]
    mist=np.clip(sst(.35,1.0,Y)*(.55+.45*fog/np.abs(FOG).max()),0,1)*(.10+.12*breath)*(1-sst(.6,.9,p)*.5)
    x=x*(1-mist[...,None])+np.array([.86,.92,.90])*mist[...,None]
    # cool green shade, a little lift in the light parts
    lum=x.mean(2,keepdims=True); x=x*.86+lum*np.array([.86,1.02,.96])*.14
    glow=gaussian_filter(np.clip(x-.70,0,None),(H/70,H/70,0))*(.55+.9*sst(.40,.62,p)); x=x+glow*np.array([1,.98,.85])
    x=np.where(x>.82,.82+(x-.82)*.55,x)
    v=((X-CX)/(1.1 if WIDE else 1.35))**2+((Y-.45)/1.1)**2; x=x*(1-.30*np.clip(v*1.5,0,1)[...,None])
    if WIDE: x=x*(1-.16*sst(.45,0,X)[...,None])
    k=float(sst(166,206,i)); x=x*(1-k)+CREAM*k
    x=np.clip(x,0,1)
    return Image.fromarray((x*255+np.random.default_rng(i).uniform(-1.2,1.2,(H,W,1))).clip(0,255).astype(np.uint8))

def one(i):
    im=frame(i); q=60 if WIDE else 44; cap=(58 if WIDE else 29)*1024
    while True:
        im.save(f'{OUT}/{i:03d}.webp',quality=q,method=5)
        if os.path.getsize(f'{OUT}/{i:03d}.webp')<cap or q<=20: break
        q-=4

if __name__=='__main__':
    if sys.argv[1]=='look':
        a=[frame(int(i)) for i in sys.argv[2:]]; th=488; w=int(W*th/H)
        o=Image.new('RGB',((w+4)*len(a),th)); [o.paste(x.resize((w,th)),(k*(w+4),0)) for k,x in enumerate(a)]; o.save('look/t.png')
    else:
        os.makedirs(OUT,exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv)>2 else 3) as p: p.map(one,range(N))
        s=[os.path.getsize(f'{OUT}/{i:03d}.webp') for i in range(N)]; print(N,'frames',sum(s)//1024,'KB largest',max(s)//1024)
