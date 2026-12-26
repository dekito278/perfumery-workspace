# Jata Bhumi: grade the rendered shot, add the sun shower Dekito asked for (rain on a bright sky: streaks, rings on the
# water, drops on the lens, a faint rainbow as it passes), then the cream and the bottle from his own photo
# (bottle_jata.png; nothing of the bottle is drawn).
# python jatapost.py run [procs] | look i i i ...      WIDE=1 for the laptop pictures
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''
SRC='f_jata'+SUF; OUT=('jw' if WIDE else 'j')+'_jata'; SIZE=(1280,720) if WIDE else (540,1172); W,H=SIZE
NB=200; N=226
CREAM=np.array([241,230,210])/255.
sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
CX=.6 if WIDE else .5
BOT=Image.open('bottle_jata.png').convert('RGBA')
bh=int(H*(.62 if WIDE else .42)); bw=int(BOT.width*bh/BOT.height); BOT=np.asarray(BOT.resize((bw,bh),Image.LANCZOS)).astype(float)/255
BX=int(W*(.68 if WIDE else .5))-bw//2; BY0=int(H*(.5 if WIDE else .40))-bh//2
R=np.random.default_rng(11); NS=700 if WIDE else 520
STREAK=np.c_[R.uniform(0,1,NS),R.uniform(0,1,NS),R.uniform(.6,1.4,NS),R.uniform(.3,1,NS)]       # x, y phase, speed, brightness
RING=np.c_[R.uniform(0,1,300),R.uniform(0,1,300),R.uniform(0,30,300)]                                # x, depth, birth
DROP=np.c_[R.uniform(0,1,14),R.uniform(0,1,14),R.uniform(.012,.03,14),R.uniform(0,200,14)]           # lens drops: x, y, size, birth

def load(i):
    p=f'{SRC}/{i:04d}.png'
    if not os.path.exists(p):
        have=sorted(int(f[:4]) for f in os.listdir(SRC) if f[:4].isdigit()); p=f'{SRC}/{min(have,key=lambda k:abs(k-i)):04d}.png'
    return np.asarray(Image.open(p).convert('RGB').resize(SIZE,Image.LANCZOS)).astype(float)/255

def horizon(x):
    """Where the sea meets the sky in this picture: the row where brightness jumps."""
    g=gaussian_filter(x.mean(2),3); col=g[:, W//3:2*W//3].mean(1); d=np.diff(col)
    return int(np.argmin(d[int(H*.1):int(H*.9)])+H*.1)

def rain(x,i,amt):
    if amt<=0: return x
    im=Image.new('L',SIZE,0); dr=ImageDraw.Draw(im); L=H*.06
    for sx,sy,sp,b in STREAK:
        yv=((sy+i*.11*sp)%1.2-.1)*H; xv=(sx+.04*yv/H)*W
        dr.line([(xv,yv),(xv+L*.18*sp,yv+L*sp)],fill=int(150*b*amt),width=1)
    a=np.asarray(im.filter(ImageFilter.GaussianBlur(.6))).astype(float)[...,None]/255
    x=x*(1-.06*amt)+a*.42*np.array([.95,.98,1])
    hz=horizon(x)
    if hz<H*.92:                                                                          # rings on the water below the horizon
        im=Image.new('L',SIZE,0); dr=ImageDraw.Draw(im)
        for rx,dz,bt in RING:
            age=(i-bt)%30/30.; yv=hz+(H-hz)*dz**1.6; s=(4+40*dz**1.6)*(H/1172)*(.3+age*1.4)
            dr.ellipse([rx*W-s,yv-s*.22,rx*W+s,yv+s*.22],outline=int(120*(1-age)*amt),width=1)
        x=x+np.asarray(im.filter(ImageFilter.GaussianBlur(.5))).astype(float)[...,None]/255*.45
    for dx,dy,ds,bt in DROP:                                                              # a few drops on the lens, sliding down
        if not (bt<i*1.6 and i>60): continue
        cx,cy=dx*W,(dy+(i-60)*.002)*H; r=ds*H
        m=np.exp(-((xx-cx)**2+(yy-cy)**2*.7)/(r*r)); x=x*(1-.25*m[...,None]*amt)+gaussian_filter(x,(6,6,0))*(.25*m[...,None]*amt)+.10*m[...,None]*amt
    return x

def rainbow(x,amt):
    if amt<=0: return x
    cx,cy=(.75 if WIDE else .85)*W,.72*H; r=np.hypot(xx-cx,yy-cy)/H; R0=.58 if WIDE else .55
    band=(r-R0)/.045; cols=np.stack([np.exp(-(band-k)**2*3) for k in (1,.5,0,-.5,-1)],-1)
    rgb=cols@np.array([[1,.2,.2],[1,.7,.1],[.4,1,.3],[.2,.5,1],[.5,.2,.9]]); fade=sst(.75,.2,Y)[...,None]
    return x+rgb*.12*amt*fade

def frame(i):
    p=min(i,NB-1)/(NB-1)
    x=load(min(i,NB-1))
    glow=gaussian_filter(np.clip(x-.8,0,None),(H/60,H/60,0))*.6; x=x+glow
    x=np.where(x>.8,.8+(x-.8)*.6,x)
    v=((X-CX)/(1.1 if WIDE else 1.35))**2+((Y-.45)/1.1)**2; x=x*(1-.30*np.clip(v*1.5,0,1)[...,None])
    if WIDE: x=x*(1-.18*sst(.45,0,X)[...,None])
    amt=float(sst(.30,.42,p)*(1-sst(.74,.86,p)))
    x=rain(x,i,amt); x=rainbow(x,float(sst(.62,.76,p)*(1-sst(.86,.96,p))))
    k=float(sst(166,202,i)); x=x*(1-k)+CREAM*k
    a=float(sst(184,210,i))
    if a>0:
        y0=BY0+int((1-a)*H*.035); sh=np.exp(-(((X-(BX+bw/2)/W)/(bw/W*.55))**2+((Y-(y0+bh*.985)/H)/(.012 if WIDE else .008))**2))
        x=x*(1-.22*a*sh[...,None]); y1,y2=max(0,y0),min(H,y0+bh); x1,x2=max(0,BX),min(W,BX+bw)
        tile=BOT[y1-y0:y2-y0,x1-BX:x2-BX]; al=tile[...,3:4]*a; x[y1:y2,x1:x2]=x[y1:y2,x1:x2]*(1-al)+tile[...,:3]*al
    x=np.clip(x,0,1)
    return Image.fromarray((x*255+np.random.default_rng(i).uniform(-1.2,1.2,(H,W,1))).clip(0,255).astype(np.uint8))

def one(i): frame(i).save(f'{OUT}/{i:03d}.webp',quality=60 if WIDE else 40,method=5)

if __name__=='__main__':
    if sys.argv[1]=='look':
        a=[frame(int(i)) for i in sys.argv[2:]]; th=488; w=int(W*th/H)
        o=Image.new('RGB',((w+4)*len(a),th)); [o.paste(x.resize((w,th)),(k*(w+4),0)) for k,x in enumerate(a)]; o.save('t.png')
    else:
        os.makedirs(OUT,exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv)>2 else 3) as p: p.map(one,range(N))
        s=[os.path.getsize(f'{OUT}/{i:03d}.webp') for i in range(N)]; print(N,'frames',sum(s)//1024,'KB largest',max(s)//1024)
