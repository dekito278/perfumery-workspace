# J'adore la Vetiver: grade the rendered field (afternoon sun) and the earth below (dark, then lit amber from beneath), a
# short fall to dark as the camera goes into the soil, an amber bloom rising from below, then the cream. No bottle photo
# of it exists yet, so none is composited; it joins the end once Dekito sends one.
# python vetpost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_vet'+SUF; OUT=('jw' if WIDE else 'j')+'_vet'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.6 if WIDE else .5
DIVE=80; SOIL=np.array([.05,.03,.015])

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def frame(i):
    p=min(i,NB-1)/(NB-1)
    x=load(min(i,NB-1)); out=float(sst(.70,1,p))
    under=p>.40; lum=x.mean(2,keepdims=True)
    if not under:                                                             # afternoon sun
        x=x*.92+lum*.08*np.array([1,.96,.88]); x=x*np.array([1.04,1.0,.93])
        halo=np.exp(-(((X-(.72 if WIDE else .7))/.6)**2+((Y-.05)/.45)**2))*.10; x=x+halo[...,None]*np.array([1,.88,.62])
    else:                                                                     # the earth, lit amber from beneath
        g=float(sst(.42,1,p)); x=np.clip(x,0,None)**(1/(1+.35*(1-g)))
        rise=np.exp(-((1-Y)/(.25+.6*g))**2)*(.05+.45*g**1.4); x=x+rise[...,None]*np.array([1,.66,.30])
    glow=gaussian_filter(np.clip(x-.62,0,None),(H/50,H/50,0))*(.6+.5*out); x=x+glow*np.array([1,.84,.6])
    dv=float(np.exp(-((i-DIVE)/2.6)**2)); x=x*(1-.92*dv)+SOIL*.92*dv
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
