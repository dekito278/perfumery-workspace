# Music for Bloody Luwak's page (Dekito, 26 Dec 2026): night in a coffee garden, beans roasting, damp jasmine, an animal
# side. An original piece written and synthesised here, no recording used: slow and dark, a metallophone in a pelog-like
# scale (paired, slightly detuned keys that shimmer), a low gong every four bars, a soft hand drum, night insects and the
# crackle of beans in a pan. 60 s loop (16 bars of 4/4 at 64 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(53); N=16; L=int(round(N*BAR*SR)); TAIL=7*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
PEL=[0,120,270,540,670,800,950]                     # a pelog-like set of steps, in cents
def fq(deg,base=196.0): o,d=divmod(deg,7); return base*2**(o+PEL[d]/1200)
def metal(at,deg,amp,pan,base=196.0):
    f=fq(deg,base); n=int(4*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for df in (0,4.5):                                # two keys tuned a few Hz apart: the shimmer
        y+=sum(np.sin(2*np.pi*(f+df)*r*t)*np.exp(-t*d)*a for r,d,a in ((1,.9,1),(2.74,2.5,.35),(5.1,6,.12)))
    put((at+rng.normal(0,.01))*SR,y*np.minimum(1,t/.002)*amp*.5,pan,.55)
def gong(at,amp):
    n=int(7*SR); t=np.arange(n)/SR; f=58; y=sum(np.sin(2*np.pi*f*r*t+.4*np.sin(2*np.pi*.7*t))*np.exp(-t*d)*a for r,d,a in ((1,.35,1),(1.48,.6,.4),(2.03,.9,.3),(2.87,1.5,.15)))
    put(at*SR,y*np.minimum(1,t/.01)*amp,0,.6)
def drum(at,amp,low=True):
    n=int(.4*SR); t=np.arange(n)/SR; f=(95 if low else 210)*np.exp(-t*(8 if low else 18))+(60 if low else 150); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*(9 if low else 22))
    y+=sosfilt(butter(2,[800,3000],'band',fs=SR,output='sos'),rng.normal(size=n))*np.exp(-t*60)*.3; put((at+rng.normal(0,.008))*SR,y*amp,rng.uniform(-.2,.2),.25)
for b in range(N):
    t0=b*BAR
    if b%4==0: gong(t0,.045)
    for k,(off,low,a) in enumerate([(0,True,.10),(1.5,False,.05),(2,True,.07),(3,False,.04),(3.5,False,.03)]): drum(t0+off*BEAT,a,low)
TUNE=[(0,0,7),(0,2,8),(1,0,10),(1,2,9),(2,0,8),(2,3,7),(3,0,4),(4,0,7),(4,1,8),(4,2,10),(5,0,11),(5,2,10),(6,0,9),(6,2,8),(7,0,7),
      (8,0,10),(8,2,11),(9,0,14),(9,2,12),(10,0,11),(10,2,10),(11,0,8),(12,0,7),(12,1.5,8),(12,2,9),(13,0,8),(13,2,7),(14,0,4),(14,2,3),(15,0,7)]
for b,beat,dg in TUNE: metal(b*BAR+beat*BEAT,dg,.09,rng.uniform(-.3,.3))
for b in range(N):
    for k in range(4): metal(b*BAR+k*BEAT+BEAT/2,TUNE[(b*2)%len(TUNE)][2]-7,.025,.4)
n=L; t=np.arange(n)/SR
ins=sosfilt(butter(4,[4200,5200],'band',fs=SR,output='sos'),rng.normal(size=(n,2)),axis=0)*((np.sin(2*np.pi*14*t)>.3)*(np.sin(2*np.pi*.3*t)*.5+.5))[:,None]*.010
dry[:L]+=ins
for k in range(260):
    at=rng.uniform(0,L/SR); m=int(.02*SR); tt=np.arange(m)/SR; put(at*SR,sosfilt(butter(2,[1500,7000],'band',fs=SR,output='sos'),rng.normal(size=m))*np.exp(-tt*300)*rng.uniform(.01,.03),rng.uniform(-.6,.6),.1)
t=np.arange(int(4*SR))/SR; sos=butter(2,[150,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.4)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.45*w; x=sosfilt(butter(2,8000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('luwak.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
