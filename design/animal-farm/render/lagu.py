# Music for Animal Farm's page (Dekito, 26 Dec 2026): a farmyard early in the morning, wild, messy and honest. An original
# tune written and synthesised here, no recording used: a loose, earthy front-porch groove in G (mixolydian), fingerpicked
# steel strings, an upright bass, brushes on a box, and a bending reed like a harmonica. 60 s loop (20 bars of 4/4 at 80 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
from scipy.io import wavfile
SR=44100; BPM=80; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(29); N=20; L=int(round(N*BAR*SR)); TAIL=4*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def ks(f,dur,bright=.5,decay=.996):
    n=int(dur*SR); P=max(2,int(SR/f)); buf=rng.uniform(-1,1,P); buf=lfilter([bright,1-bright],[1],buf); y=np.zeros(n)
    for i in range(0,n,P):
        k=min(P,n-i); y[i:i+k]=buf[:k]; buf=decay*.5*(buf+np.roll(buf,-1))
    return y
def pick(at,m,amp,pan): put((at+rng.normal(0,.008))*SR,ks(hz(m),1.8,.6)*amp,pan,.25)
def bass(at,m,dur,amp):
    f=hz(m); n=int((dur+.3)*SR); t=np.arange(n)/SR; y=(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.exp(-t*2.2)*np.minimum(1,t/.008)
    put(at*SR,y*amp,0,.1)
def brush(at,amp,long=False):
    n=int((.25 if long else .09)*SR); t=np.arange(n)/SR; y=sosfilt(butter(2,[2000,9000],'band',fs=SR,output='sos'),rng.normal(size=n))*np.exp(-t*(12 if long else 40))
    put((at+rng.normal(0,.006))*SR,y*amp,rng.uniform(-.2,.2),.2)
def box(at,amp):
    n=int(.2*SR); t=np.arange(n)/SR; f=110*np.exp(-t*20)+60; y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*18); put(at*SR,y*amp,0,.15)
def reed(at,m,dur,amp,bend=0):
    f0=hz(m); n=int((dur+.3)*SR); t=np.arange(n)/SR; f=f0*2**((bend*np.exp(-t*6))/12)*(1+.006*np.sin(2*np.pi*5.5*t)*np.clip(t-.2,0,1))
    ph=2*np.pi*np.cumsum(f)/SR; y=np.tanh(1.8*sum(np.sin(k*ph)/k for k in range(1,7)))
    y=sosfilt(butter(2,[400,3500],'band',fs=SR,output='sos'),y)+.2*rng.normal(size=n)*.05
    env=np.clip(t/.05,0,1)*np.where(t>dur,np.exp(-(t-dur)/.08),1); put(at*SR,y*env*amp,.2,.35)
G=(43,[55,59,62]); F=(41,[53,57,60]); C=(36,[52,55,60]); D=(38,[54,57,62])
CH=[G,G,F,G, G,G,C,C, G,F,C,G, D,C,G,G, G,F,C,G]
for b,(root,up) in enumerate(CH):
    t0=b*BAR
    for k in range(4):
        bass(t0+k*BEAT,(root if k%2==0 else root+7),BEAT*.9,.22)
        box(t0+k*BEAT,.10 if k%2==0 else .04); brush(t0+k*BEAT+BEAT/2,.03); brush(t0+k*BEAT+BEAT*.83,.015)
        if k%2: brush(t0+k*BEAT,.05,True)
    for k,(off,m) in enumerate([(0,root+12),(.5,up[2]+12),(1,up[1]),(1.5,up[2]),(2,root+19),(2.5,up[2]+12),(3,up[1]),(3.5,up[0]+12)]):
        pick(t0+off*BEAT,m,.06 if k%2 else .08,(-.35,.35)[k%2])
TUNE=[(4,0,74,1.5,-1),(4,2,71,1,0),(4,3,74,1,0),(5,0,77,2,-2),(5,2.5,74,1.5,0),(6,0,72,2,-1),(6,2,71,1,0),(7,0,67,3,0),
      (12,0,74,1,0),(12,1,77,1,-2),(12,2,79,2,0),(13,0,77,1.5,-1),(13,2,74,2,0),(14,0,71,1,0),(14,1,72,1,0),(14,2,74,2,-1),(15,0,67,3.5,0)]
for b,beat,m,d,bd in TUNE: reed(b*BAR+beat*BEAT,m,d*BEAT*.92,.05,bd)
t=np.arange(int(1.6*SR))/SR; sos=butter(2,[200,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*4)*np.minimum(1,t/.01) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.35*w; x=sosfilt(butter(2,7500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('farm.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
