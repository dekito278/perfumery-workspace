# Music for L'iris's page (Dekito, 26 Dec 2026): a pale iris, roots drying for years, powder, white suede. An original tune
# written and synthesised here, no recording used: soft and powdery, in G major, a reed (oboe d'amore-like) carrying the
# tune over plucked strings and a warm low pad. 60 s loop (16 bars of 4/4 at 64 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(23); N=16; L=int(round(N*BAR*SR)); TAIL=6*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def reed(at,m,dur,amp,pan=-.1):
    f=hz(m); n=int((dur+.8)*SR); t=np.arange(n)/SR; vib=1+.004*np.sin(2*np.pi*5.2*t)*np.clip((t-.25)/.5,0,1)
    ph=2*np.pi*f*np.cumsum(vib)/SR; y=sum((1/k)*(1 if k%2 else .55)*np.sin(k*ph) for k in range(1,9))
    y=sosfilt(butter(2,[f*.9,3200],'band',fs=SR,output='sos'),y); y+=sosfilt(butter(2,[900,1400],'band',fs=SR,output='sos'),y)*.6
    env=np.clip(t/.09,0,1)*np.where(t>dur,np.exp(-(t-dur)/.18),1); put(at*SR,y*env*amp,pan,.5)
def pluck(at,m,amp,pan):
    f=hz(m); n=int(1.6*SR); t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(3+2*k))/k**1.3 for k in range(1,6))
    put((at+rng.normal(0,.006))*SR,y*np.minimum(1,t/.003)*amp,pan,.4)
def pad(at,ms,dur,amp):
    n=int((dur+2)*SR); t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*hz(m)*k*t*(1+d)+rng.uniform(0,6))/k**1.6 for m in ms for k in (1,2,3) for d in (-.001,.001))
    y=sosfilt(butter(2,[120,1400],'band',fs=SR,output='sos'),y); put(at*SR,y*np.clip(t/1.2,0,1)*np.where(t>dur,np.exp(-(t-dur)/.8),1)*amp,0,.6)
G=[43,[55,59,62]]; Em=[40,[55,59,64]]; C=[36,[55,60,64]]; D=[38,[54,57,62]]; Am=[45,[57,60,64]]; Bm=[47,[54,59,62]]
CH=[G,Em,C,D, G,Bm,C,Am, Em,C,G,D, C,Am,D,G]
TUNE=[(0,0,71,2),(0,2,74,1),(0,3,72,1),(1,0,71,3),(1,3,67,1),(2,0,69,1.5),(2,1.5,71,.5),(2,2,72,2),(3,0,69,4),
      (4,0,71,2),(4,2,74,2),(5,0,78,1.5),(5,1.5,76,.5),(5,2,74,2),(6,0,76,2),(6,2,72,2),(7,0,72,1),(7,1,71,1),(7,2,69,2),
      (8,0,67,1),(8,1,71,1),(8,2,76,2),(9,0,74,2),(9,2,72,2),(10,0,71,1.5),(10,1.5,72,.5),(10,2,74,2),(11,0,69,4),
      (12,0,72,2),(12,2,76,2),(13,0,74,1),(13,1,72,1),(13,2,69,2),(14,0,72,1),(14,1,71,1),(14,2,69,2),(15,0,67,4)]
for b,(root,up) in enumerate(CH):
    t0=b*BAR; pad(t0,[root+12]+up,BAR*.95,.012)
    for k in range(4): pluck(t0+k*BEAT,(up[k%3] if k else root+12),.05 if k else .07,(-.3,.3)[k%2])
for b,beat,m,d in TUNE: reed(b*BAR+beat*BEAT,m,d*BEAT*.95,.06)
t=np.arange(int(2.8*SR))/SR; sos=butter(2,[200,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.2)*np.minimum(1,t/.02) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.42*w; x=sosfilt(butter(2,7000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('iris.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
