# The scent leaving the flower: one tall smoke simulation (two screens high) that starts from nothing. Not looped, the scroll plays it.
import numpy as np, math, time
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.fft import rfft2, irfft2
W,H=256,960; N=90; STEP=6
u=np.zeros((H,W),np.float32); v=np.zeros_like(u); d=np.zeros_like(u); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
ky=np.fft.fftfreq(H)[:,None]*2*np.pi; kx=np.fft.rfftfreq(W)[None]*2*np.pi; k2=kx**2+ky**2; k2[0,0]=1; SX,SY=W*.5,H-70
adv=lambda q,b,o=1: map_coordinates(q,b,order=o,mode='constant')
out=[]; t0=time.time()
for i in range(N*STEP):
    sx=SX+3*math.sin(i*.043)+1.5*math.sin(i*.11+1)
    src=sum(np.exp(-((xx-sx-o)/2.4)**2-((yy-SY)/3.)**2)*a for o,a in ((0,1),(-13,.55),(12,.6)))
    d=np.minimum(d+src*.5,1.3); w=gaussian_filter(d,1.3); v-=w*.052; v-=np.exp(-((xx-SX)/20)**2)*.0085*(yy<SY)
    h=1-yy/SY; u+=(.0080*np.sin(yy*.030+i*.05)+.0045*np.sin(yy*.07+xx*.03-i*.08+1.5))*np.clip(h*1.4,0,1)*np.exp(-((xx-SX)/70)**2)
    c=np.roll(v,-1,1)-np.roll(v,1,1)-np.roll(u,-1,0)+np.roll(u,1,0); a=np.abs(c); gx=np.roll(a,-1,1)-np.roll(a,1,1); gy=np.roll(a,-1,0)-np.roll(a,1,0); g=np.hypot(gx,gy)+1e-4; u+=.007*gy/g*c; v-=.007*gx/g*c
    u=gaussian_filter(u,.95); v=gaussian_filter(v,.95); Uf,V=rfft2(u),rfft2(v); dv=(1j*kx*Uf+1j*ky*V)/k2; u=irfft2(Uf+1j*kx*dv,s=u.shape).astype(np.float32)*.9975; v=irfft2(V+1j*ky*dv,s=u.shape).astype(np.float32)*.9975
    b=[yy-v*1.35,xx-u*1.35]; u,v,d=adv(u,b),adv(v,b),adv(d,b,2).clip(0)*.9985
    if i%STEP==STEP-1: out.append(d.copy())
o=np.stack(out); o=np.clip(1-np.exp(-np.stack([gaussian_filter(q,.8) for q in o])*1.6),0,1); o*=np.clip((SY+2-yy)/8,0,1)*np.clip(np.minimum(xx,W-1-xx)/30,0,1)
np.save('rise.npy',o.astype(np.float16)); top=[int(np.argmax(q.max(1)>.1)) for q in o]; print(o.shape,round(time.time()-t0),'s','front',top[::10])
from PIL import Image
Image.fromarray((np.concatenate([o[j] for j in (8,20,35,50,70,89)],1)*255).astype(np.uint8)).save('t.png')
