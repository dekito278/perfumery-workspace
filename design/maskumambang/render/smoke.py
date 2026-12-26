# Incense smoke: a small 2D fluid simulation, thin threads carried by a buoyant, swirling flow. Looped by cross-fading.
import numpy as np, math, time
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.fft import rfft2, irfft2
import os; WIDE=bool(os.environ.get('WIDE')); W,H=(420 if WIDE else 225),488; DT=1.; N=150; F=30; WARM=230
rng=np.random.default_rng(4); u=np.zeros((H,W),np.float32); v=np.zeros_like(u); d=np.zeros_like(u); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
ky=np.fft.fftfreq(H)[:,None]*2*np.pi; kx=np.fft.rfftfreq(W)[None]*2*np.pi; k2=kx**2+ky**2; k2[0,0]=1; SX,SY=W*.5,H*.80
adv=lambda q,b,o=1: map_coordinates(q,b,order=o,mode='constant')
out=[]; t0=time.time(); TOT=WARM+N+F
for i in range(TOT):
    for _ in range(2):
        T=i+_*.5; sx=SX+2.2*math.sin(T*.043)+1.1*math.sin(T*.11+1); src=np.exp(-((xx-sx)/2.5)**2-((yy-SY)/3.)**2)
        d=np.minimum(d+src*.55,1.35); w=gaussian_filter(d,1.2); v-=w*.050; v-=np.exp(-((xx-SX)/16)**2)*.0075*(yy<SY)
        h=1-yy/SY; u+=(.0085*np.sin(yy*.045+T*.055)+.0075*np.sin(yy*.10+xx*.03-T*.085+1.5))*np.clip(h,0,1)*np.exp(-((xx-SX)/60)**2)
        c=np.roll(v,-1,1)-np.roll(v,1,1)-np.roll(u,-1,0)+np.roll(u,1,0); a=np.abs(c); gx=np.roll(a,-1,1)-np.roll(a,1,1); gy=np.roll(a,-1,0)-np.roll(a,1,0); g=np.hypot(gx,gy)+1e-4; u+=.012*gy/g*c; v-=.012*gx/g*c
        u=gaussian_filter(u,.95); v=gaussian_filter(v,.95)
        U,V=rfft2(u),rfft2(v); dv=(1j*kx*U+1j*ky*V)/k2; u=irfft2(U+1j*kx*dv,s=u.shape).astype(np.float32)*.997; v=irfft2(V+1j*ky*dv,s=u.shape).astype(np.float32)*.997
        b=[yy-v*DT,xx-u*DT]; u,v,d=adv(u,b),adv(v,b),adv(d,b,2).clip(0)*.9972
    if i>=WARM: out.append(d.copy())
o=np.stack(out); m=(np.arange(F)/F)[:,None,None]; m=m*m*(3-2*m); L=o[:N].copy(); L[:F]=o[:F]*m+o[N:N+F]*(1-m)
fade=np.clip(yy/H*5,0,1)*np.clip((SY+2-yy)/6,0,1)*np.clip(np.minimum(xx,W-1-xx)/(45 if WIDE else 1),0,1); L=np.stack([gaussian_filter(q,.7) for q in L]); L=np.clip(1-np.exp(-L*1.5),0,1)*fade; np.save('smoke_w.npy' if WIDE else 'smoke.npy',L.astype(np.float16)); print('smoke',L.shape,round(time.time()-t0),'s max',L.max(),'mean',L.mean(), 'speed',np.abs(v).max())
from PIL import Image
Image.fromarray((np.concatenate([L[j] for j in (0,30,60,100,149)],1)*255).astype(np.uint8)).resize((W*3,300)).save('t_smoke.png')
