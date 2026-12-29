# Everyone Like Dark Fragrance: grade the rendered film (warm candlelit room, then the cold dark barn, earth, moss, tar
# smoke), then the cream. No bottle photo of it exists yet (its picture is a name card); it joins the end, as in rosepost.py,
# once he sends one.
# python eldfpost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_eldf'+SUF; OUT=('jw' if WIDE else 'j')+'_eldf'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.6 if WIDE else .5

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def frame(i):
    p=min(i,NB-1)/(NB-1)
    x=load(min(i,NB-1)); out=float(sst(.70,1,p))
    # lift the dark just enough to read; the room warm, the barn cold
    bn=float(sst(.30,.50,p)); x=x*(1.15+.35*bn)+.006*bn*np.array([.6,.7,1.0])
    lum=x.mean(2,keepdims=True); x=x*(1-.2*bn)+lum*.2*bn
    x=np.where(x>.86,.86+(x-.86)*.45,x)
    v=((X-CX)/(1.1 if WIDE else 1.35))**2+((Y-.45)/1.1)**2; x=x*(1-.28*np.clip(v*1.5,0,1)[...,None])
    if WIDE: x=x*(1-.14*sst(.45,0,X)[...,None])
    k=float(sst(166,202,i)); x=x*(1-k)+CREAM*k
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
