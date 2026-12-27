# Music for La rose's page (Dekito, 26 Dec 2026): a garden of Javanese roses in the morning, a bee, honey. Tender and
# bright, like the perfume. An original tune written and synthesised here, no recording used: a plucked harp in E major,
# in three, under a soft breathy flute, a light string pad, and a few birds in the garden.
# One loop of 24 bars of 3/4 at 72 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=72; BEAT=60/BPM; BAR=3*BEAT; rng=np.random.default_rng(23)
hz=lambda m: 440*2**((m-69)/12)
E=(40,[64,68,71]); Cm=(37,[64,68,73]); A=(33,[64,69,73]); B_=(35,[63,66,71]); Gm=(32,[63,68,71]); Fm=(42,[61,66,69]); B7=(35,[63,66,69])
CH=[E,Cm,A,B_, E,Gm,A,B7, Cm,Gm,A,E, Fm,B7,E,E, A,B_,Gm,Cm, Fm,B7,E,E]
TUNE=[(0,0,76,1.5),(0,1.5,78,.5),(0,2,80,1),(1,0,76,2),(1,2,73,1),(2,0,81,1.5),(2,1.5,80,.5),(2,2,78,1),(3,0,75,2),(3,2,78,1),
      (4,0,80,1),(4,1,83,1),(4,2,80,1),(5,0,78,2),(5,2,75,1),(6,0,76,1),(6,1,78,1),(6,2,81,1),(7,0,78,3),
      (8,0,80,1.5),(8,1.5,78,.5),(8,2,76,1),(9,0,75,2),(9,2,71,1),(10,0,73,1),(10,1,76,1),(10,2,81,1),(11,0,80,3),
      (12,0,81,1.5),(12,1.5,80,.5),(12,2,78,1),(13,0,75,1),(13,1,78,1),(13,2,81,1),(14,0,80,2),(14,2,76,1),(15,0,76,3),
      (16,0,73,1),(16,1,76,1),(16,2,81,1),(17,0,83,2),(17,2,81,1),(18,0,80,1.5),(18,1.5,78,.5),(18,2,75,1),(19,0,76,2),(19,2,80,1),
      (20,0,81,1),(20,1,80,1),(20,2,78,1),(21,0,75,1.5),(21,1.5,78,.5),(21,2,81,1),(22,0,80,2),(22,2,78,1),(23,0,76,3)]
N=24; L=int(round(N*BAR*SR)); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def harp(at,m,amp,pan,dur=3.):
    """A plucked harp string: bright at the pluck, the upper partials fading fast, a round body left ringing."""
    f=hz(m); n=int((dur+1.5)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for k in range(1,10):
        fk=f*k*(1+.0002*k*k)
        if fk>10000: break
        y+=np.sin(2*np.pi*fk*t+rng.uniform(0,6))*np.exp(-t*(.9+.6*k*k*f/440))*(1/k**1.1)*(1 if k!=2 else 1.3)
    y*=np.minimum(1,t/.002); y=sosfilt(butter(1,min(6500,f*8),'low',fs=SR,output='sos'),y)
    put((at+rng.normal(0,.005))*SR,y*amp,pan,.5)
def flute(at,m,dur,amp,pan):
    """A soft flute: almost a pure tone, a little breath, a slow vibrato that comes in late."""
    f=hz(m); n=int((dur+1.2)*SR); t=np.arange(n)/SR; vib=1+.004*np.sin(2*np.pi*5.2*t)*np.clip((t-.25)/.6,0,1)
    ph=2*np.pi*f*np.cumsum(vib)/SR; y=np.sin(ph)+.18*np.sin(2*ph+.3)+.05*np.sin(3*ph)
    br=sosfilt(butter(2,[f*.8,f*3],'band',fs=SR,output='sos'),rng.normal(size=n))*.10
    env=np.minimum(1,t/.09)*np.where(t>dur,np.exp(-(t-dur)/.25),1)*(1-.12*np.clip(t/max(dur,.1),0,1))
    put(at*SR,(y+br)*env*amp,pan,.55)
def pad(at,ms,dur,amp):
    n=int((dur+2)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for m in ms:
        f=hz(m)
        for d in (-.002,.002): y+=sum(np.sin(2*np.pi*f*k*(1+d)*t)/k**1.5 for k in range(1,6))
    y=sosfilt(butter(2,1800,'low',fs=SR,output='sos'),y); env=np.minimum(1,t/1.0)*np.where(t>dur,np.exp(-(t-dur)/.9),1); put(at*SR,y*env*amp,0,.7)
for b,(bass,up) in enumerate(CH):
    harp(b*BAR,bass+12,.11,-.35,4)
    arp=[up[0],up[1],up[2],up[1]+12,up[2],up[0]+12]
    for k,m in enumerate(arp): harp(b*BAR+k*BEAT/2,m,.05+.012*(k==3),-.1+.08*k,2.5)
    pad(b*BAR,[bass+24,*up],BAR,.006)
for b,beat,m,d in TUNE: flute(b*BAR+beat*BEAT,m,d*BEAT*.95,.11,.2)
# a few birds in the garden, far and near
def chirp(at,amp,pan):
    f0=rng.uniform(3200,5200); k=int(rng.integers(2,5)); n=int(.09*SR); t=np.arange(n)/SR
    for q in range(k):
        sw=f0*(1+.35*np.sin(np.pi*t/.09))*(1+.08*q); y=np.sin(2*np.pi*np.cumsum(sw)/SR)*np.sin(np.pi*t/.09)**2
        put((at+q*.11)*SR,y*amp,pan,.65)
for k in range(22): chirp(rng.uniform(0,N*BAR),rng.uniform(.006,.016),rng.uniform(-.9,.9))
t=np.arange(L)/SR; air=sosfilt(butter(2,[400,6000],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.004
dry[:L]+=air
t=np.arange(int(3.2*SR))/SR; sos=butter(2,[200,7000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.9)*np.minimum(1,t/.02) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.42*w; x=sosfilt(butter(2,8000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('rose.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR), 'rms %.3f'%np.sqrt((y**2).mean()))
