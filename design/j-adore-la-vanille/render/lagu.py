# Music for J'adore la Vanille's page (Dekito, 26 Dec 2026): old vanilla, benzoin burning slowly in a closed wooden room.
# An original tune written and synthesised here, no recording used: a slow waltz in C minor, two bowed cellos holding the
# harmony, a felt piano carrying the tune, and the faint crackle of an ember.
# One loop of 18 bars of 3/4 at 54 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=54; BEAT=60/BPM; BAR=3*BEAT; rng=np.random.default_rng(57)
hz=lambda m: 440*2**((m-69)/12)
Cm=(36,[55,60,63]); Ab=(32,[56,60,63]); Fm=(41,[56,60,65]); G=(31,[55,59,62]); Eb=(39,[55,58,63]); Bb=(34,[53,58,62])
CH=[Cm,Cm,Ab,Ab,Fm,Fm,G,G, Cm,Eb,Bb,Ab, Fm,Cm,Ab,G,G,Cm]
TUNE=[(0,1,67,1),(0,2,68,1),(1,0,67,3),(2,0,72,1.5),(2,1.5,70,.5),(2,2,68,1),(3,0,67,3),(4,0,68,1),(4,1,72,1),(4,2,75,1),(5,0,74,2),(5,2,72,1),
      (6,0,71,2),(6,2,67,1),(7,0,74,3),(8,0,75,1.5),(8,1.5,74,.5),(8,2,72,1),(9,0,70,3),(10,0,74,1),(10,1,72,1),(10,2,70,1),(11,0,72,3),
      (12,0,68,1),(12,1,72,1),(12,2,77,1),(13,0,75,2),(13,2,72,1),(14,0,72,1.5),(14,1.5,70,.5),(14,2,68,1),(15,0,67,3),(16,0,71,1),(16,1,74,1),(16,2,77,1),(17,0,72,3)]
N=18; L=int(round(N*BAR*SR)); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def cello(at,m,dur,amp,pan):
    """A bowed cello: a band-limited saw, slow bow in and out, a slow vibrato, the body's warmth."""
    f=hz(m); n=int((dur+1.5)*SR); t=np.arange(n)/SR; vib=1+.003*np.sin(2*np.pi*5*t+rng.uniform(0,6))*np.clip((t-.3)/.8,0,1)
    ph=2*np.pi*f*np.cumsum(vib)/SR; y=sum(np.sin(k*ph)/k for k in range(1,int(5000/f)))
    y=sosfilt(butter(2,[f*.9,2400],'band',fs=SR,output='sos'),y); y=sosfilt(butter(2,[180,900],'band',fs=SR,output='sos'),y)*.6+y*.6
    env=np.clip(t/.45,0,1)**1.5*np.where(t>dur,np.exp(-(t-dur)/.5),1); put(at*SR,y*env*amp,pan,.55)
def piano(at,m,amp,pan,dur):
    """A felt piano: soft hammer, a round tone that fades slowly."""
    f=hz(m); n=int((dur+2.5)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for k in range(1,8): y+=np.sin(2*np.pi*f*k*(1+.0004*k*k)*t+rng.uniform(0,6))*np.exp(-t*(.6+.5*k))/k**1.6
    y*=np.minimum(1,t/.006)*np.where(t>dur,np.exp(-(t-dur)/.35),1); y=sosfilt(butter(1,1600,'low',fs=SR,output='sos'),y); put((at+rng.normal(0,.006))*SR,y*amp,pan,.5)
for b,(root,up) in enumerate(CH):
    t0=b*BAR
    cello(t0,root+12,BAR*.98,.040,-.3); cello(t0,up[1]-12,BAR*.98,.022,.3)
    for k,m in enumerate(up): piano(t0+(k+1)*BEAT*.98 if k else t0+BEAT,m-12 if k==0 else m-12,.030,.1,BEAT*1.6)
for b,beat,m,d in TUNE: piano(b*BAR+beat*BEAT,m,.085,-.05,d*BEAT)
# the ember: a faint crackle, now and then a small snap
cr=np.zeros((L,2)); k=rng.integers(0,L,500); cr[k,rng.integers(0,2,500)]=rng.uniform(-1,1,500)*rng.uniform(.1,1,500)**4
cr=sosfilt(butter(2,[1200,6000],'band',fs=SR,output='sos'),cr,axis=0)*.35; dry[:L]+=cr
dry[:L]+=sosfilt(butter(2,[100,1500],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.0025
t=np.arange(int(2.6*SR))/SR; sos=butter(2,[150,5000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.4)*np.minimum(1,t/.015) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.40*w; x=sosfilt(butter(2,6500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('van.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR), 'rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
