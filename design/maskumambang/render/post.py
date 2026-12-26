# Light and grade on top of the renders: shafts of light through water, glow around bright parts, vignette, smoke.
import numpy as np, sys, os, math, subprocess
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
TAU=2*math.pi; K=sys.argv[1]; one=len(sys.argv)>2 and sys.argv[2]=='still'; WIDE=bool(os.environ.get('WIDE')); W,H=(960,540) if WIDE else (450,976); SUF='_w' if WIDE else ''; Q=H/976; N=150
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=xx/W-.5; Y=yy/H
rng=np.random.default_rng(3); T1=gaussian_filter(rng.normal(size=(64,1024)),(5,16),mode='wrap'); T1/=np.abs(T1).max()
def shafts(k):
    sx=(X*(3.85 if WIDE else 1)+.12*np.sin(0)+.55*Y*.45)*(1.15-.35*Y); a=TAU*k
    f=lambda s,o,r: map_coordinates(T1,[np.full(sx.shape,32+20*math.sin(a+o)+ (12*math.cos(a*1+o))),(sx*s+o*97+r*math.sin(a+o))%1024],order=1,mode='wrap')
    v=np.clip(.55*f(300,0,14)+.45*f(620,2,20)+.12,0,1)**1.7; return v*np.clip(1.05-Y*1.05,0,1)**1.1
def grade(im,k,amt,tint,bloom,vig):
    x=(im.astype(np.float32)/255)**2.2
    if K=='flower':
        w=.45*np.clip((x.min(-1)-.05)/.3,0,1)[...,None]; l=x.mean(-1,keepdims=True); x=x*(1-w)+w*(l**.84)*np.array([1.09,.99,.84],np.float32)*(.35+.65*x/np.maximum(l,1e-3))
    if amt: x+=shafts(k)[...,None]*np.array(tint,np.float32)*amt
    b=np.stack([gaussian_filter(np.clip(x[...,c]-.35,0,None),14*Q) for c in range(3)],-1); x+=b*bloom
    d=(X*1.15)**2+((Y-.47)*.92)**2; x*=(1-vig*np.clip(d*2.6,0,1))[...,None]; return (np.clip(x,0,1)**(1/2.2)*255+.5).astype(np.uint8)
P={'drop':(.30,(1,.24,.12),.55,.75),'calm':(.16,(1,.55,.22),.5,.7),'flower':(.34,(1,.28,.14),.35,.6),'silk':(0,(0,0,0),0,.1)}[K]
if WIDE: P=(P[0]*.55,)+P[1:]
smoke=None
if K=='calm' and os.path.exists(f'smoke{SUF}.npy'): smoke=np.load(f'smoke{SUF}.npy',mmap_mode='r')
SW=round(420/488*H) if WIDE else W; DY=-11 if WIDE else 17; CX=round(W/2+2.5/13*62/36*H)
def place(a):
    if not WIDE: return a
    o=np.zeros((H,W),np.float32); x0=CX-SW//2; x1=min(W,x0+SW); o[:,x0:x1]=a[:,:x1-x0]; return o
def frame(im,i):
    x=grade(im,i/N,*P)
    if smoke is not None:
        a=smoke[i].astype(np.float32); a=np.array(Image.fromarray(a).resize((SW,H),Image.BICUBIC)).clip(0,1); a=np.roll(a,DY,0); a[:max(DY,0)]=0; a=place(a); k_=(yy/H)[...]; soft=gaussian_filter(a,2.6*Q); m_=np.clip((.62-k_)/.45,0,1); a=np.clip((a*(1-.75*m_)+soft*(.75*m_))*(.62+.25*(1-m_))+.6*gaussian_filter(a,9*Q),0,1)[...,None]; x=(x*(1-a*.5)+np.array([255,226,184],np.float32)*a*.5).astype(np.uint8)
    return x
if one: Image.fromarray(frame(np.array(Image.open(f't_{K}{SUF}.png').convert('RGB')),20)).save(f't_{K}{SUF}.png')
else:
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-vf',f'scale={"1280:720" if WIDE else "540:1172"}:flags=lanczos','-c:v','libx264','-preset','slow','-crf',sys.argv[3] if len(sys.argv)>3 else '25','-pix_fmt','yuv420p','-movflags','+faststart',f'{K}{SUF}.mp4'],stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(frame(np.array(Image.open(f'f_{K}{SUF}/{i:04d}.png').convert('RGB')),i).tobytes())
    p.stdin.close(); p.wait(); print(K,os.path.getsize(f'{K}{SUF}.mp4')//1024,'KB')
