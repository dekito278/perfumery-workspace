# Patchouli so sexy: grade the rendered chart and the notes (dark and a little cold at first, then candle-warm), a warm
# bloom as it rises into the light, then the cream and the bottle from his own photo (bottle_patch.png; nothing of the
# bottle is drawn).
# python patchpost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_patch'+SUF; OUT=('jw' if WIDE else 'j')+'_patch'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.6 if WIDE else .5
BOT=Image.open('bottle_patch.png').convert('RGBA')
bh=int(H*(.62 if WIDE else .42)); bw=int(BOT.width*bh/BOT.height); BOT=np.asarray(BOT.resize((bw,bh),Image.LANCZOS)).astype(float)/255
BX=int(W*(.68 if WIDE else .5))-bw//2; BY0=int(H*(.5 if WIDE else .40))-bh//2

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def frame(i):
    p=min(i,NB-1)/(NB-1)
    x=load(min(i,NB-1)); out=float(sst(.70,1,p))
    # dark and a little cold at first (but never black), candle-warm once the light comes in
    wm=float(sst(.04,.22,p)); lum=x.mean(2,keepdims=True)
    x=x*.9+lum*.1*np.array([1,.95,.88]); x=x*(np.array([.97,1.0,1.06])*(1-wm)+np.array([1.05,1.0,.92])*wm)
    dark=float(np.clip(1-lum.mean()/.12,0,1)); x=np.clip(x,0,None)**(1/(1+.5*dark))
    halo=np.exp(-(((X-(.75 if WIDE else .7))/.6)**2+((Y-.1)/.5)**2))*(.03+.05*wm+.16*out); x=x+halo[...,None]*np.array([1,.80,.55])
    glow=gaussian_filter(np.clip(x-.62,0,None),(H/50,H/50,0))*(.6+.5*out); x=x+glow*np.array([1,.82,.6])
    x=np.where(x>.86,.86+(x-.86)*.45,x)
    v=((X-CX)/(1.1 if WIDE else 1.35))**2+((Y-.45)/1.1)**2; x=x*(1-.28*np.clip(v*1.5,0,1)[...,None])
    if WIDE: x=x*(1-.14*sst(.45,0,X)[...,None])
    k=float(sst(166,202,i)); x=x*(1-k)+CREAM*k
    a=float(sst(184,210,i))
    if a>0:
        y0=BY0+int((1-a)*H*.035); sh=np.exp(-(((X-(BX+bw/2)/W)/(bw/W*.42))**2+((Y-(y0+bh*.985)/H)/(.012 if WIDE else .008))**2))
        x=x*(1-.22*a*sh[...,None]); y1,y2=max(0,y0),min(H,y0+bh); x1,x2=max(0,BX),min(W,BX+bw)
        tile=BOT[y1-y0:y2-y0,x1-BX:x2-BX]; al=tile[...,3:4]*a; x[y1:y2,x1:x2]=x[y1:y2,x1:x2]*(1-al)+tile[...,:3]*al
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
        o=Image.new('RGB',((w+4)*len(a),th)); [o.paste(x.resize((w,th)),(k*(w+4),0)) for k,x in enumerate(a)]; os.makedirs('look',exist_ok=True); o.save('look/t.png')
    else:
        os.makedirs(OUT,exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv)>2 else 3) as p: p.map(one,range(N))
        s=[os.path.getsize(f'{OUT}/{i:03d}.webp') for i in range(N)]; print(N,'frames',sum(s)//1024,'KB largest',max(s)//1024)
