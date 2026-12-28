# Music for La tulipe's page (Dekito, 26 Dec 2026): a cold, silent morning, one pale tulip, dew. An original tune written
# and synthesised here, no recording used: very sparse, a glassy celesta-like bell and a soft high string pad in E major,
# much silence between the notes. 60 s loop (15 bars of 4/4 at 60 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=1.0; BAR=4*BEAT; rng=np.random.default_rng(13); N=15; L=int(N*BAR*SR); TAIL=8*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.5); wet[s:s+n]+=st*send
def bell(at,m,amp,pan):
    f=hz(m); n=int(4.5*SR); t=np.arange(n)/SR
    y=np.sin(2*np.pi*f*t)*np.exp(-t*.8)+.35*np.sin(2*np.pi*f*2.0*t)*np.exp(-t*1.8)+.12*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*5)+.05*np.sin(2*np.pi*f*8.9*t)*np.exp(-t*9)
    put(at*SR,y*np.minimum(1,t/.002)*amp,pan,.65)
def pad(at,ms,dur,amp):
    n=int((dur+3)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for m in ms:
        for dt in (-.08,0,.08): f=hz(m)*2**(dt/12); y+=sum(np.sin(2*np.pi*f*k*t+rng.uniform(0,6))/k**1.5 for k in (1,2,3))
    y=sosfilt(butter(2,[200,2500],'band',fs=SR,output='sos'),y); env=np.clip(t/2.5,0,1)*np.where(t>dur,np.exp(-(t-dur)/1.2),1); put(at*SR,y*env*amp,0,.7)
CH=[[64,68,71],[64,68,71],[61,64,68],[61,64,68],[57,61,64],[57,61,64],[59,63,66],[59,63,66],[64,68,71],[64,68,71],[61,64,69],[61,64,69],[57,61,66],[59,63,66],[64,68,71]]
for b,ch in enumerate(CH):
    if b%2==0: pad(b*BAR,[m+12 for m in ch],BAR*2,.010)
TUNE=[(0,0,83),(0,2.5,80),(1,1,76),(2,0,81),(2,3,80),(3,2,73),(4,0,81),(4,2,76),(5,1.5,73),(6,0,78),(6,2,75),(7,1,71),
      (8,0,83),(8,1.5,85),(9,0,80),(10,0,81),(10,2,76),(11,1,73),(12,0,78),(12,3,81),(13,1,75),(14,0,76),(14,2,71)]
for b,beat,m in TUNE: bell(b*BAR+beat*BEAT+rng.normal(0,.02),m,.10,rng.uniform(-.4,.4))
for b in range(0,N,3): bell(b*BAR+3.2,95+rng.integers(-2,3),.02,rng.uniform(-.7,.7))   # a drop of dew
dry[:L]+=sosfilt(butter(2,[400,4000],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.0012
t=np.arange(int(4*SR))/SR; sos=butter(2,[300,7000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.5)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.5*w; x=sosfilt(butter(2,8000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.45/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('tul.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
