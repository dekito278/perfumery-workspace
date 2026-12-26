# Joins dive -> bloom -> smoke -> cloth into one numbered run of pictures that the scroll plays.
import numpy as np, sys, os, math, json
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from concurrent.futures import ProcessPoolExecutor
WIDE=bool(os.environ.get('WIDE')); SUF='_w' if WIDE else ''; W,H=(960,540) if WIDE else (450,976); CX=.66 if WIDE else .5; TAU=2*math.pi; ND,NB,NC,OV=46,150,46,8; N=ND+NB+NC-OV; OUT='jw' if WIDE else 'j'; SIZE=(1280,720) if WIDE else (540,1172)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=xx/W-.5; Y=yy/H
rng=np.random.default_rng(3); T1=gaussian_filter(rng.normal(size=(64,1024)),(5,16),mode='wrap'); T1/=np.abs(T1).max()
sst=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,k:a+(b-a)*k
def shafts(k):
    sx=(X*(3.85 if WIDE else 1)+.55*Y*.45)*(1.15-.35*Y); a=TAU*k; f=lambda s,o,r: map_coordinates(T1,[np.full(sx.shape,32+20*math.sin(a+o)+12*math.cos(a+o)),(sx*s+o*97+r*math.sin(a+o))%1024],order=1,mode='wrap')
    return np.clip(.55*f(300,0,14)+.45*f(620,2,20)+.12,0,1)**1.7*np.clip(1.05-Y*1.05,0,1)**1.1
def grade(im,k,amt,tint,bloom,vig):
    x=(im.astype(np.float32)/255)**2.2
    if amt: x=x+shafts(k)[...,None]*np.array(tint,np.float32)*amt
    b=np.stack([gaussian_filter(np.clip(x[...,c]-.35,0,None),14*H/976) for c in range(3)],-1); x=x+b*bloom
    d=((xx/W-CX)*(1.0 if WIDE else 1.15))**2+((Y-.47)*.92)**2; return x*(1-vig*np.clip(d*2.6,0,1))[...,None]
def load(d,i):
    for q in range(200):
        for j in (i-q,i+q):
            p=f'{d}/{j:04d}.png'
            if os.path.exists(p):
                try: return np.array(Image.open(p).convert('RGB'))
                except Exception: pass
SM=np.load('rise.npy',mmap_mode='r'); SPOT=json.load(open('spot'+SUF+'.json')); SC=3.3 if WIDE else 2.17
def smoke(j,sx,sy,grow,off=0):
    j=min(max(j,0),89); a0=int(j); f=j-a0; t=SM[a0].astype(np.float32)*(1-f)+SM[min(a0+1,89)].astype(np.float32)*f
    u=(xx-sx)/SC+128; v=(yy-sy)/SC+886; a=map_coordinates(t,[v,u],order=1,mode='constant'); h=(sy-yy)/H
    a=a*(1-sst(grow-.45,grow,h))*sst(-.01,.05,h)
    q=H/976; m=np.clip((.75-Y)/.6,0,1); return np.clip((a*(1-.55*m)+gaussian_filter(a,2.4*q)*.6*m)*.75+.65*gaussian_filter(a,10*q),0,1)
GOLD=np.array([.82,.29,.045],np.float32); WARM=np.array([1.,.76,.50],np.float32)
def bloomf(i):
    x=grade(load('f_bloom'+SUF,i),i/150,.20*(.55 if WIDE else 1),(1,.30,.14),.42,.62)
    k=max(0,1-i/20)                                                   # leaving the gold: it thins like honey in water
    if k: g=k**1.35; r=np.hypot((xx/W-CX)*W,(Y-.47)*H)/H; veil=np.clip(g*(1.15+.9*r),0,1)[...,None]; x=x*(1-veil)+mix(np.array([.52,.075,.012],np.float32),GOLD,k**.8)*veil*(1.05-.35*r[...,None])
    if i>86: x=over(x,smoke(26+(i-86)*.72,*SPOT[i],.12+1.75*sst(86,146,i)*1.),.62*sst(86,100,i))
    return x
def over(x,a,o): a=a[...,None]*o; return x*(1-a*.55)+WARM*a*.80
def cloth(i):
    q=i/(NC-1); base=load('f_bloom'+SUF,149); x=grade(base,1,.20*(1-q),(1,.30,.14),.42,.62); sx,sy=SPOT[149]; s=smoke(71.4+i*.4,sx,sy+i*3*H/976,1.9); x=over(x,s,.62)
    im=load('f_silk'+SUF,(i*2)%150); y=(im.astype(np.float32)/255)**2.2; l=y.mean(-1); r=(gaussian_filter(l,(22*H/976,3*H/976))-.30)/.55; r=np.clip(r,0,1)*.80+.28*gaussian_filter(s,8)+.10*(1-Y)
    th=mix(1.02,-.62,sst(0,1,q)**.9); m=sst(th-.02,th+.62,r)[...,None]; tint=mix(np.array([1.,.66,.40]),np.ones(3),sst(.25,.95,q)); y=y*tint*mix(.8,1.,q); return x*(1-m)+y*m
def frame(n):
    if n<ND-OV: x=grade(load('f_dive'+SUF,n),n/150*.8,.30*(1-n/ND),(1,.24,.12),.55,.75*(1-.8*(n/ND)**3))
    elif n<ND: k=(n-ND+OV+1)/(OV+1); x=mix(grade(load('f_dive'+SUF,n),n/150*.8,0,(1,1,1),.55,.15),bloomf(n-ND+OV),k)
    elif n<ND+NB-OV: x=bloomf(n-ND+OV)
    else: x=cloth(n-ND-NB+OV)
    im=Image.fromarray((np.clip(x,0,1)**(1/2.2)*255+rng.uniform(0,1,(H,W,1))).clip(0,255).astype(np.uint8)); return im
def one(n):
    im=frame(n)
    if OUT=='look': im.resize((SIZE[0]*488//SIZE[1],488)).save(f'look/{n:03d}.png'); return 0
    p=f'{OUT}/{n:03d}.webp'; im.resize(SIZE,Image.LANCZOS).save(p,quality=int(os.environ.get('Q',58)),method=6); return os.path.getsize(p)
if __name__=='__main__':
    if sys.argv[1]=='look': OUT='look'; L=[int(a) for a in sys.argv[2:]]
    else: L=list(range(N))
    os.makedirs(OUT,exist_ok=True)
    with ProcessPoolExecutor(4 if OUT=='j' else 2) as e: b=list(e.map(one,L))
    print(N,'frames',sum(b)//1024,'KB','largest',max(b)//1024)
    if OUT=='look': a=[Image.open(f'look/{n:03d}.png') for n in L]; w=a[0].width+4; o=Image.new('RGB',(w*len(a),488)); [o.paste(x,(i*w,0)) for i,x in enumerate(a)]; o.save('t.png')
