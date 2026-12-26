# Lintang Asmoro: grade the rendered shot, give the one star its light (where lintang.py says it stands, frame by frame),
# and end on cream with the bottle from Dekito's own photo (bottle_lintang.png; nothing of the bottle is drawn), where the
# star comes down and stays as a glint.
# python lintangpost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_lintang'+SUF; OUT=('jw' if WIDE else 'j')+'_lintang'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.62 if WIDE else .5
STAR={int(k):v for k,v in json.load(open(SRC+'/star.json')).items()}

BOT=Image.open('bottle_lintang.png').convert('RGBA')
bh=int(H*(.62 if WIDE else .42)); bw=int(BOT.width*bh/BOT.height); BOT=np.asarray(BOT.resize((bw,bh),Image.LANCZOS)).astype(float)/255
BX=int(W*(.68 if WIDE else .5))-bw//2; BY0=int(H*(.5 if WIDE else .40))-bh//2
GLINT=(BX+bw*.50, BY0+bh*.37)                                                            # the gold collar under the cap

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):                                                             # a preview while frames still render
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def grade(x,i):
    glow=gaussian_filter(np.clip(x-.82,0,None),(H/70,H/70,0))*.7
    x=x+glow
    x=np.where(x>.72,.72+(x-.72)*.55,x)                                                  # a soft shoulder: washing close to the lens stays cloth, not a white hole
    v=((X-CX)/(1.0 if WIDE else 1.25))**2+((Y-.45)/1.05)**2; x=x*(1-.45*np.clip(v*1.6,0,1)[...,None])
    if WIDE: x=x*(1-.25*sst(.45,0,X)[...,None])
    return np.clip(x,0,1)

def star(x,px,py,size,amp,tint,ray=1.):
    """One star: a hard core, a soft halo and four long rays, the way a bright star looks through wet eyes."""
    if amp<=0 or not (-.1*W<px<1.1*W and -.1*H<py<1.1*H): return x
    dx=xx-px; dy=yy-py; r=np.hypot(dx,dy); u=H/700*size
    core=np.exp(-(r/(1.6*u))**2); halo=np.exp(-(r/(9*u))**2)*.35+np.exp(-(r/(30*u))**2)*.10
    L=26*u*ray; rays=(np.exp(-(dy/(.8*u))**2)*np.exp(-(dx/L)**2)+np.exp(-(dx/(.8*u))**2)*np.exp(-(dy/L)**2))*.6
    rays+=(np.exp(-((dx-dy)/(1.3*u))**2)+np.exp(-((dx+dy)/(1.3*u))**2))*np.exp(-r/(18*u))*.18
    a=np.clip((core+halo+rays)*amp,0,1.6)[...,None]
    return x+a*np.array(tint)*(1-x*.5)

def frame(i):
    if i<NB:
        x=grade(load(i),i); sx,sy,dn=STAR[i]; px,py=sx*W,(1-sy)*H
        if not WIDE: py-=H*.13*(1-float(sst(150,190,i)))                               # on a phone the name stands where the star was: lift it clear
    else:
        x=None; px,py,dn=GLINT[0],GLINT[1],1
    k=float(sst(166,202,i))
    if x is None: x=CREAM[None,None,:]*np.ones((H,W,1))
    elif k>0: x=x*(1-k)+CREAM*k
    # the bottle rises out of the cream
    a=float(sst(184,210,i))
    if a>0:
        y0=BY0+int((1-a)*H*.035); sh=np.exp(-(((X-(BX+bw/2)/W)/(bw/W*.55))**2+((Y-(y0+bh*.985)/H)/(.012 if WIDE else .008))**2))
        x=x*(1-.22*a*sh[...,None]); y1,y2=max(0,y0),min(H,y0+bh); x1,x2=max(0,BX),min(W,BX+bw)
        tile=BOT[y1-y0:y2-y0,x1-BX:x2-BX]; al=tile[...,3:4]*a; x[y1:y2,x1:x2]=x[y1:y2,x1:x2]*(1-al)+tile[...,:3]*al
    # where the star is drawn: its place in the sky, then down onto the bottle as the cream comes
    m=float(sst(170,204,i)); gx,gy=GLINT[0],GLINT[1]+(int((1-a)*H*.035) if a>0 else H*.035)
    px,py=px*(1-m)+gx*m,py*(1-m)+gy*m
    tw=1+.22*np.sin(i*1.9)+.12*np.sin(i*4.3+1)                                                   # it twinkles as the page breathes
    size=(1.0+1.2*dn)*(1-.35*m)*tw; amp=(1.0+.4*dn)*(1-.55*float(sst(206,225,i)))
    tint=(np.array([.86,.92,1])*(1-dn)+np.array([1,.86,.62])*dn) if i<NB else np.array([1,.84,.55])
    on_cream=float(sst(180,200,i))
    if on_cream>0: x=x*(1-.25*on_cream*np.exp(-(np.hypot(xx-px,yy-py)/(H/700*14))**2)[...,None])  # on cream a glint needs a shade under it
    x=star(x,px,py,size,amp,tint,1-.55*m)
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
