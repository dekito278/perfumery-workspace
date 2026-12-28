# Music for Ambar Sagara's page (Dekito, 26 Dec 2026; the Prive line, more special): the sea, years passing, gold at the
# bottom. An original piece written and synthesised here, no recording used: slow, wide and deep, in D (lydian colour), harp
# arpeggios rippling like light on water, a soft wordless choir pad, a low cello line, the swell of the sea, and a small bell
# when the gold is found. 60 s loop (16 bars of 4/4 at 64 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(43); N=16; L=int(round(N*BAR*SR)); TAIL=8*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def harp(at,m,amp,pan):
    f=hz(m); n=int(3.5*SR); t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(.9+.8*k))/k**1.5 for k in range(1,7))
    put((at+rng.normal(0,.01))*SR,y*np.minimum(1,t/.003)*amp,pan,.6)
def choir(at,ms,dur,amp):
    n=int((dur+3)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for m in ms:
        for dt in (-.07,0,.07):
            f=hz(m)*2**(dt/12)*(1+.003*np.sin(2*np.pi*4.8*t+rng.uniform(0,6))); ph=2*np.pi*np.cumsum(f)/SR; y+=sum(np.sin(k*ph)*(.55**k) for k in range(1,7))
    y=sosfilt(butter(2,[300,1200],'band',fs=SR,output='sos'),y)*.6+sosfilt(butter(2,[2200,3200],'band',fs=SR,output='sos'),y)*.25   # an "ah" vowel
    env=np.clip(t/2.5,0,1)*np.where(t>dur,np.exp(-(t-dur)/1.5),1); put(at*SR,y*env*amp,0,.75)
def cello(at,m,dur,amp):
    f=hz(m); n=int((dur+1)*SR); t=np.arange(n)/SR; vib=1+.004*np.sin(2*np.pi*5*t)*np.clip(t-.3,0,1); ph=2*np.pi*f*np.cumsum(vib)/SR
    y=sum(np.sin(k*ph)/k for k in range(1,12)); y=sosfilt(butter(2,[f*.8,2500],'band',fs=SR,output='sos'),y)
    put(at*SR,y*np.clip(t/.6,0,1)*np.where(t>dur,np.exp(-(t-dur)/.4),1)*amp,-.2,.5)
def bell(at,m,amp):
    f=hz(m); n=int(6*SR); t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*f*r*t)*np.exp(-t*d)*a for r,d,a in ((1,.5,1),(2.76,1.2,.4),(5.4,2.5,.2),(8.9,4,.1)))
    put(at*SR,y*amp,.3,.8)
D=[50,[62,66,69,73]]; E=[52,[64,68,71,74]]; Bm=[47,[62,66,71,74]]; G=[43,[62,67,71,74]]; A=[45,[61,64,69,73]]
CH=[D,E,D,E, Bm,G,D,A, D,E,Bm,G, G,A,D,D]
for b,(root,up) in enumerate(CH):
    t0=b*BAR
    if b%2==0: choir(t0,[up[0],up[2]],BAR*2,.010)
    cello(t0,root,BAR*.95,.030)
    arp=[up[0],up[1],up[2],up[3],up[2]+12,up[3],up[2],up[1]]
    for k,m in enumerate(arp): harp(t0+k*BEAT/2,m,.05*(1 if k%4==0 else .75),np.sin(k*.9)*.5)
for b in (8,12): bell(b*BAR,86,.02)
n=L; t=np.arange(n)/SR; sw=sosfilt(butter(2,[80,700],'band',fs=SR,output='sos'),rng.normal(size=(n,2)),axis=0)
dry[:L]+=sw*(.5+.5*np.sin(2*np.pi*t/7.5)**2)[:,None]*.012
t=np.arange(int(6*SR))/SR; sos=butter(2,[200,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*.9)*np.minimum(1,t/.05) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.55*w; x=sosfilt(butter(2,7500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('ambar.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
