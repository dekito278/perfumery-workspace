# Ayang-ayang: grade the rendered shot, put the misted window in front of its first frames, and end on cream with the
# bottle from Dekito's photos (bottle.png, cut out of his own picture; nothing of the bottle is drawn).
# python ayangpost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_ayang'+SUF; OUT='jw' if WIDE else 'j'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.62 if WIDE else .5
rng=np.random.default_rng(4)
# drops of water on the glass: clear spots in the mist, each with a bright rim on top
drops=np.zeros((H,W)); rim=np.zeros((H,W))
for _ in range(260 if WIDE else 200):
    x,y=rng.uniform(0,W),rng.uniform(0,H); r=rng.choice([2,3,4,6,9],p=[.35,.3,.18,.12,.05])*H/700
    d=np.hypot(xx-x,(yy-y)*1.15)
    drops=np.maximum(drops,np.clip((r-d)/1.2+.5,0,1)); rim=np.maximum(rim,np.exp(-((d-r*.75)**2)/(r*.18+.5)**2)*(yy<y))
drops=gaussian_filter(drops,.6); smear=gaussian_filter(rng.normal(size=(H//8+1,W//8+1)),2)
smear=np.kron(smear,np.ones((8,8)))[:H,:W]; smear=(smear-smear.min())/(np.ptp(smear)+1e-6)

BOT=Image.open('bottle.png').convert('RGBA')
bh=int(H*(.64 if WIDE else .44)); bw=int(BOT.width*bh/BOT.height); BOT=np.asarray(BOT.resize((bw,bh),Image.LANCZOS)).astype(float)/255
BX=int(W*(.68 if WIDE else .5))-bw//2; BY0=int(H*(.5 if WIDE else .40))-bh//2

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):                                                         # a preview while frames still render
        have=sorted(int(f[:4]) for f in os.listdir(SRC)); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    im=Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS); return np.asarray(im).astype(float)/255

def grade(x,i):
    p=i/(NB-1)
    lum=x.mean(2,keepdims=True)
    glow=gaussian_filter(np.clip(x-.55,0,None),(H/60,H/60,0))*1.4                 # light that bleeds from the petals
    x=x+glow
    v=((X-CX)/(1.0 if WIDE else 1.25))**2+((Y-.47)/1.05)**2; x=x*(1-.55*np.clip(v*1.6,0,1)[...,None])
    if WIDE: x=x*(1-.25*sst(.45,0,X)[...,None])                                      # a darker left for the words
    return np.clip(x,0,1)

def mist(x,i):
    f=float(sst(26,2,i))                                                              # the window clears as the page moves
    if f<=0: return x
    b=gaussian_filter(x,(H/45,H/45,0)); fogc=np.array([.42,.55,.53])
    fog=b*.62+fogc*(.20+.10*smear[...,None])
    # through a drop the night is sharp, a little bent
    dy=(drops*0)+(gaussian_filter(drops,3)-drops)*8; sharp=np.stack([map_coordinates(x[...,c],[yy+dy,xx],order=1,mode='nearest') for c in range(3)],-1)
    fog=fog*(1-drops[...,None])+sharp*drops[...,None]*1.08+rim[...,None]*.35
    m=f*(1-.25*sst(.2,.9,1-Y))[...,None]
    return np.clip(x*(1-m)+fog*m,0,1)

def cream_glow():
    g=np.exp(-(((X-(.68 if WIDE else .5))/.55)**2+((Y-.42)/.55)**2))
    c=CREAM[None,None,:]*(1-.05*(1-g[...,None]))+np.array([1,.86,.62])*.06*g[...,None]
    return np.clip(c,0,1)
CG=cream_glow()

def bottle(x,i):
    a=float(sst(184,210,i))
    if a<=0: return x
    y0=BY0+int((1-a)*H*.035); sh=np.exp(-(((X-(BX+bw/2)/W)/(bw/W*.55))**2+((Y-(y0+bh*.985)/H)/(.012 if WIDE else .008))**2))
    x=x*(1-.22*a*sh[...,None])                                                       # its shadow on the cream
    y1,y2=max(0,y0),min(H,y0+bh); x1,x2=max(0,BX),min(W,BX+bw)
    tile=BOT[y1-y0:y2-y0,x1-BX:x2-BX]; al=tile[...,3:4]*a
    x[y1:y2,x1:x2]=x[y1:y2,x1:x2]*(1-al)+tile[...,:3]*al
    return x

def frame(i):
    if i<NB: x=mist(grade(load(i),i),i)
    else: x=CG.copy()
    k=float(sst(166,202,i))
    if k>0 and i<NB: x=x*(1-k)+CG*k
    x=bottle(x,i)
    if i>=NB-10:                                                                       # gold motes still drifting by the bottle
        r=np.random.default_rng(99); n=40
        for j in range(n):
            px=(r.uniform(0,1)+.0015*(i-NB)*r.uniform(-1,1))%1; py=(r.uniform(0,1)-.004*(i-NB)*r.uniform(.4,1))%1; s=r.uniform(.6,2.2)*H/700
            d=np.hypot(xx-px*W,yy-py*H); m=(np.exp(-(d/s)**2)*.55*(1-float(sst(NB+18,N,i))))[...,None]; x=x*(1-m)+np.array([.86,.6,.26])*m
    x=np.clip(x,0,1)
    return Image.fromarray((x*255+rng.uniform(-1.2,1.2,(H,W,1))).clip(0,255).astype(np.uint8))

def one(i):
    frame(i).save(f'{OUT}/{i:03d}.webp',quality=60 if WIDE else 58,method=5)

if __name__=='__main__':
    if sys.argv[1]=='look':
        a=[frame(int(i)) for i in sys.argv[2:]]; th=488; w=int(W*th/H)
        o=Image.new('RGB',((w+4)*len(a),th)); [o.paste(x.resize((w,th)),(k*(w+4),0)) for k,x in enumerate(a)]; o.save('t.png')
    else:
        os.makedirs(OUT,exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv)>2 else 3) as p: p.map(one,range(N))
        s=[os.path.getsize(f'{OUT}/{i:03d}.webp') for i in range(N)]; print(N,'frames',sum(s)//1024,'KB largest',max(s)//1024)
