# Sudra: grade the rendered shot and end on cream. The sun's bloom grows into the cream; no bottle is drawn, because no
# photo of Sudra's bottle exists yet (it joins here once Dekito sends one).
# python sudrapost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_sudra'+SUF; OUT=('jw' if WIDE else 'j')+'_sudra'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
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
    x=load(min(i,NB-1))
    glow=gaussian_filter(np.clip(x-.7,0,None),(H/50,H/50,0))*(.6+1.0*float(sst(.4,.9,p)))
    x=x+glow*np.array([1,.85,.65])
    x=np.where(x>.75,.75+(x-.75)*.6,x)
    v=((X-CX)/(1.0 if WIDE else 1.25))**2+((Y-.45)/1.05)**2; x=x*(1-.42*np.clip(v*1.6,0,1)[...,None])
    if WIDE: x=x*(1-.25*sst(.45,0,X)[...,None])
    # the sun's bloom, low behind the hills, then over everything
    sb=float(sst(150,200,i)); sx,sy=(.56 if WIDE else .52),.36
    bloom=np.exp(-(((X-sx)*(W/H))**2+(Y-sy)**2)/(.02+.5*sb**2))[...,None]
    x=x+bloom*np.array([1,.82,.55])*(.25+.9*sb)
    k=float(sst(170,206,i)); x=x*(1-k)+CREAM*k
    x=np.clip(x,0,1)
    return Image.fromarray((x*255+np.random.default_rng(i).uniform(-1.2,1.2,(H,W,1))).clip(0,255).astype(np.uint8))

def one(i): frame(i).save(f'{OUT}/{i:03d}.webp',quality=60 if WIDE else 58,method=5)

if __name__=='__main__':
    if sys.argv[1]=='look':
        a=[frame(int(i)) for i in sys.argv[2:]]; th=488; w=int(W*th/H)
        o=Image.new('RGB',((w+4)*len(a),th)); [o.paste(x.resize((w,th)),(k*(w+4),0)) for k,x in enumerate(a)]; o.save('t.png')
    else:
        os.makedirs(OUT,exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv)>2 else 3) as p: p.map(one,range(N))
        s=[os.path.getsize(f'{OUT}/{i:03d}.webp') for i in range(N)]; print(N,'frames',sum(s)//1024,'KB largest',max(s)//1024)
