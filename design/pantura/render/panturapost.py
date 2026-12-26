# Pantura: grade the rendered road, lay the midday heat shimmer on the far road (where the horizon is, per picture, from
# hz_pantura.json), let the brake lights bloom as the light goes, then the cream and the bottle from his own photo
# (bottle_pantura.png; nothing of the bottle is drawn).
# python panturapost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_pantura'+SUF; OUT=('jw' if WIDE else 'j')+'_pantura'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
HZ=json.load(open(f'hz_pantura{SUF}.json'))
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.6 if WIDE else .5
BOT=Image.open('bottle_pantura.png').convert('RGBA')
bh=int(H*(.62 if WIDE else .42)); bw=int(BOT.width*bh/BOT.height); BOT=np.asarray(BOT.resize((bw,bh),Image.LANCZOS)).astype(float)/255
BX=int(W*(.68 if WIDE else .5))-bw//2; BY0=int(H*(.5 if WIDE else .40))-bh//2

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def shimmer(x,i,amt,hz):
    """Hot air over the far asphalt: rows near the horizon sway sideways and a little up and down."""
    if amt<=0: return x
    d=(Y-hz)/.10; band=np.exp(-np.clip(d,-1,None)**2*1.4)*(d>-.5)
    t=i*.9; A=amt*band*(H/1172)
    dx=A*(2.2*np.sin(yy*.55+t)+1.3*np.sin(yy*1.7-t*1.3+xx*.02))
    dy=A*(1.1*np.sin(xx*.05+yy*.3+t*1.1))
    out=np.stack([map_coordinates(x[...,c],[np.clip(yy+dy,0,H-1),np.clip(xx+dx,0,W-1)],order=1,mode='nearest') for c in range(3)],-1)
    mir=np.exp(-((Y-hz-.006)/.006)**2)[...,None]*amt*.10                      # a thin silver mirage just above the far road
    return out+mir*np.array([.9,.92,.95])

def frame(i):
    p=min(i,NB-1)/(NB-1)
    x=load(min(i,NB-1)); dk=float(sst(.44,.76,p)); noon=1-dk
    x=shimmer(x,i,noon*(1-sst(.33,.42,p)*(1-sst(.56,.64,p))*.8),HZ[min(i,NB-1)])
    # midday: a hot white glare and dust in the air; dusk: amber light and a blue shade, the lamps bloom
    hz=HZ[min(i,NB-1)]; haze=np.exp(-((Y-hz)/.09)**2)[...,None]
    x=x*(1-.18*haze*noon)+np.array([.95,.88,.74])*.18*haze*noon
    x=x*(1+.10*noon)
    red=np.clip(x[...,0]-np.maximum(x[...,1],x[...,2])*1.3,0,None)*(x[...,0]>.45)
    x=x+gaussian_filter(red,H/140)[...,None]*np.array([1,.18,.08])*(1.2+5*dk)
    glow=gaussian_filter(np.clip(x-.78,0,None),(H/60,H/60,0))*.5; x=x+glow
    lum=x.mean(2,keepdims=True); shade=np.array([.20,.22,.36]); amber=np.array([1.0,.62,.34])
    x=x*(1-.42*dk)+(lum*amber*.55+shade*.10)*dk*.62
    x=np.where(x>.8,.8+(x-.8)*.6,x)
    v=((X-CX)/(1.1 if WIDE else 1.35))**2+((Y-.45)/1.1)**2; x=x*(1-(.26+.18*dk)*np.clip(v*1.5,0,1)[...,None])
    if WIDE: x=x*(1-.18*sst(.45,0,X)[...,None])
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
        o=Image.new('RGB',((w+4)*len(a),th)); [o.paste(x.resize((w,th)),(k*(w+4),0)) for k,x in enumerate(a)]; o.save('look/t.png')
    else:
        os.makedirs(OUT,exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv)>2 else 3) as p: p.map(one,range(N))
        s=[os.path.getsize(f'{OUT}/{i:03d}.webp') for i in range(N)]; print(N,'frames',sum(s)//1024,'KB largest',max(s)//1024)
