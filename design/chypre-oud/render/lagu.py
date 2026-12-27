# Music for Chypre Oud's page (Dekito, 26 Dec 2026): a moss forest after rain, wild roses, late light, then a cool dark.
# Classic and a little dark, like the perfume. An original tune written and synthesised here, no recording used: a soft
# felt piano in D minor, slow, in three, over a low bowed drone, with rain still dripping from the leaves.
# One loop of 20 bars of 3/4 at 60 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=60; BEAT=60/BPM; BAR=3*BEAT; rng=np.random.default_rng(11)
hz=lambda m: 440*2**((m-69)/12)
# chords, bass first
CH=[[38,57,60,64,65],[34,53,57,62,65],[31,55,58,62,65],[33,52,57,61,64],
    [38,57,62,65,69],[36,55,60,64,67],[34,53,58,62,65],[33,52,55,61,64],
    [41,57,60,65,69],[36,55,60,64,67],[34,53,58,62,67],[31,55,58,62,65],
    [38,57,60,65,69],[29,57,60,65,69],[31,55,58,62,67],[33,55,57,61,64],
    [34,53,57,62,65],[31,53,58,62,65],[33,52,57,61,64],[38,57,62,65,69]]
# the tune: (bar, beat, note, length in beats)
TUNE=[(0,0,77,1.5),(0,1.5,76,.5),(0,2,74,1),(1,0,72,2),(1,2,74,1),(2,0,70,1.5),(2,1.5,72,.5),(2,2,74,1),(3,0,73,3),
      (4,0,77,1),(4,1,81,1),(4,2,79,1),(5,0,76,2),(5,2,72,1),(6,0,74,1.5),(6,1.5,77,.5),(6,2,74,1),(7,0,73,2),(7,2,76,1),
      (8,0,81,1.5),(8,1.5,79,.5),(8,2,77,1),(9,0,76,2),(9,2,79,1),(10,0,77,1.5),(10,1.5,74,.5),(10,2,70,1),(11,0,74,3),
      (12,0,77,1),(12,1,76,1),(12,2,74,1),(13,0,72,1.5),(13,1.5,74,.5),(13,2,77,1),(14,0,79,2),(14,2,74,1),(15,0,73,2),(15,2,69,1),
      (16,0,70,1),(16,1,74,1),(16,2,77,1),(17,0,74,2),(17,2,70,1),(18,0,69,1.5),(18,1.5,73,.5),(18,2,76,1),(19,0,74,3)]
N=20; L=int(round(N*BAR*SR)); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def piano(at,m,amp,pan,dur=3.5):
    """A felt piano: a few slightly stretched partials, the high ones dying first, a soft thump at the start."""
    f=hz(m); n=int((dur+2)*SR); t=np.arange(n)/SR; B=.0004; y=np.zeros(n)
    for k in range(1,9):
        fk=f*k*np.sqrt(1+B*k*k)
        if fk>9000: break
        y+=np.sin(2*np.pi*fk*t+rng.uniform(0,6))*np.exp(-t*(.55+.45*k*k*f/440))/k**1.3
    y+=.25*np.sin(2*np.pi*f*t)*np.exp(-t*.25)
    y*=np.minimum(1,t/.004); y+=rng.normal(size=n)*np.exp(-t/.006)*.03
    y=sosfilt(butter(1,min(5000,f*6),'low',fs=SR,output='sos'),y)
    put((at+rng.normal(0,.006))*SR,y*amp,pan,.45)
def bow(at,m,dur,amp,pan):
    """A low bowed string: a soft saw with a slow swell and a little vibrato."""
    f=hz(m); n=int((dur+2)*SR); t=np.arange(n)/SR; vib=1+.003*np.sin(2*np.pi*5*t)*np.minimum(1,t/1.5)
    ph=2*np.pi*f*np.cumsum(vib)/SR; y=sum(np.sin(k*ph)/k for k in range(1,12))
    y=sosfilt(butter(2,700,'low',fs=SR,output='sos'),y)
    env=np.minimum(1,t/1.2)*np.where(t>dur,np.exp(-(t-dur)/.8),1); put(at*SR,y*env*amp,pan,.7)
for b,ch in enumerate(CH):
    bow(b*BAR,ch[0],BAR,.05,-.15)
    if b%2==0: bow(b*BAR,ch[0]+12,2*BAR,.02,.3)
    piano(b*BAR,ch[0]+12,.10,-.3,4)
    for k,m in enumerate(ch[1:4]): piano(b*BAR+BEAT*(1+.5*k)+.02*k,m,.055,-.1+.15*k,3)          # the soft broken chord under the tune
for b,beat,m,d in TUNE: piano(b*BAR+beat*BEAT,m,.17,.15,max(2,d+1.5))
# rain still dripping from the leaves, and the hush of the forest after it
def drip(at,amp,pan):
    f=rng.uniform(1400,2600); n=int(.25*SR); t=np.arange(n)/SR; sweep=f*(1+1.2*t/.25)
    y=np.sin(2*np.pi*np.cumsum(sweep)/SR)*np.exp(-t/.03); put(at*SR,y*amp,pan,.6)
for k in range(70): drip(rng.uniform(0,N*BAR),rng.uniform(.01,.03),rng.uniform(-.8,.8))
t=np.arange(L)/SR; noise=rng.normal(size=(L,2)); hush=sosfilt(butter(2,[300,5000],'band',fs=SR,output='sos'),noise,axis=0)*.007
dry[:L]+=hush
t=np.arange(int(3.8*SR))/SR; sos=butter(2,[150,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.6)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.45*w; x=sosfilt(butter(2,7000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('chypre-oud.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
