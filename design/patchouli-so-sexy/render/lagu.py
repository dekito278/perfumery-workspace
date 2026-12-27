# Music for Patchouli so sexy's page (Dekito, 26 Dec 2026): patchouli that is usually called old and dark, made seductive.
# An original tune written and synthesised here, no recording used: a slow late-night ballad in D minor, swung, an
# electric piano comping, an upright bass, brushes, and a low clarinet carrying the tune; a faint crackle like an old record.
# One loop of 16 bars of 4/4 at 64 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(31)
hz=lambda m: 440*2**((m-69)/12)
Dm=(38,[53,57,60,64]); Gm=(43,[58,62,65,69]); Bb=(46,[57,62,65,69]); A7=(45,[55,61,65,70]); C9=(36,[52,58,62]); F=(41,[57,60,64]); Em=(40,[55,58,62])
CH=[Dm,Dm,Gm,Gm,Bb,A7,Dm,Dm, Gm,C9,F,Bb,Em,A7,Dm,A7]
TUNE=[(0,1,69,1),(0,2,72,1.5),(0,3.5,69,.5),(1,0,65,3.5),(2,1,70,1),(2,2,74,1.5),(2,3.5,72,.5),(3,0,69,3.5),
      (4,.5,74,1),(4,1.5,72,1),(4,2.5,69,1.5),(5,0,73,2),(5,2,70,2),(6,0,69,1.5),(6,1.5,65,.5),(6,2,67,1),(6,3,69,1),(7,0,65,1),(7,1,62,2.8),
      (8,1,70,1),(8,2,74,1),(8,3,77,1),(9,0,76,2),(9,2,74,1),(9,3,70,1),(10,0,72,3),(10,3,69,1),(11,0,74,2),(11,2,69,2),
      (12,0,70,1.5),(12,1.5,67,.5),(12,2,70,1),(12,3,72,1),(13,0,73,2),(13,2,76,2),(14,0,74,1.5),(14,1.5,72,.5),(14,2,69,2),(15,0,73,2),(15,2,76,1),(15,3,73,1)]
N=16; L=int(round(N*BAR*SR)); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def sw(b): return np.floor(b)+(.66 if abs(b%1-.5)<1e-6 else b%1)            # swing the off-beat eighths
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def rhodes(at,m,amp,pan,dur):
    """An electric piano: a sine bent by a sine of its own pitch (bright at the strike, mellow after), a little tine ping."""
    f=hz(m); n=int((dur+1.8)*SR); t=np.arange(n)/SR; I=1.6*np.exp(-t*3.5)+.25
    y=np.sin(2*np.pi*f*t+I*np.sin(2*np.pi*f*t))+.05*np.sin(2*np.pi*f*13.9*t)*np.exp(-t*25)
    env=np.minimum(1,t/.003)*np.exp(-t*.55)*np.where(t>dur,np.exp(-(t-dur)/.18),1)
    y=sosfilt(butter(1,3500,'low',fs=SR,output='sos'),y*env)*(1+.12*np.sin(2*np.pi*4.5*t))
    put((at+rng.normal(0,.006))*SR,y*amp,pan,.45)
def bass(at,m,amp,dur):
    f=hz(m); n=int((dur+1)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for k in range(1,7): y+=np.sin(2*np.pi*f*k*t+rng.uniform(0,6))*np.exp(-t*(1.0+1.4*k))/k**.9
    y*=np.minimum(1,t/.012)*np.where(t>dur,np.exp(-(t-dur)/.08),1); y=sosfilt(butter(2,900,'low',fs=SR,output='sos'),y)
    put(at*SR,y*amp,-.1,.2)
def clarinet(at,m,dur,amp,pan):
    """A low clarinet: mostly odd partials, breathy, a slow vibrato that comes in late."""
    f=hz(m); n=int((dur+1.2)*SR); t=np.arange(n)/SR; vib=1+.0035*np.sin(2*np.pi*4.8*t)*np.clip((t-.35)/.7,0,1)
    ph=2*np.pi*f*np.cumsum(vib)/SR; y=np.sin(ph)+.42*np.sin(3*ph+.2)+.22*np.sin(5*ph+.5)+.10*np.sin(7*ph)+.05*np.sin(2*ph)
    y=sosfilt(butter(2,2200,'low',fs=SR,output='sos'),y)
    br=sosfilt(butter(2,[f*1.5,f*6],'band',fs=SR,output='sos'),rng.normal(size=n))*.08
    env=np.minimum(1,t/.07)**1.5*np.where(t>dur,np.exp(-(t-dur)/.22),1)*(1-.15*np.clip(t/max(dur,.1),0,1))
    put(at*SR,(y+br)*env*amp,pan,.55)
def brush(at,amp,length,pan):
    n=int((length+.3)*SR); t=np.arange(n)/SR; y=sosfilt(butter(2,[1800,9000],'band',fs=SR,output='sos'),rng.normal(size=n))
    env=np.sin(np.pi*np.clip(t/length,0,1))**1.5; put(at*SR,y*env*amp,pan,.3)
def tap(at,amp,pan):
    n=int(.25*SR); t=np.arange(n)/SR; y=sosfilt(butter(2,[1500,7000],'band',fs=SR,output='sos'),rng.normal(size=n))*np.exp(-t*28); put(at*SR,y*amp,pan,.3)
for b,(root,up) in enumerate(CH):
    t0=b*BAR
    for k,beat in enumerate((0,2.5) if b%2==0 else (0,1.5,3)):
        for q,m in enumerate(up): rhodes(t0+sw(beat)*BEAT+q*.012,m,.045 if k==0 else .03,.15+.05*q,(2.4 if k==0 else .7)*BEAT)
    fifth=root+7; nxt=CH[(b+1)%N][0]
    for beat,m,d in ((0,root,1.9),(2,fifth if b%2==0 else root+12,1.4),(3.5,nxt+(1 if nxt<root else -1),.45)):
        bass(t0+sw(beat)*BEAT,m,.20,d*BEAT)
    for beat in range(4): brush(t0+beat*BEAT,.010+.006*(beat%2),BEAT*.95,.3)
    for beat in (1,3): tap(t0+beat*BEAT,.035,.35)
    for beat in (1.5,3.5): tap(t0+sw(beat)*BEAT,.016,.4)
for b,beat,m,d in TUNE: clarinet(b*BAR+sw(beat)*BEAT,m-12,d*BEAT*.95,.16,-.2)
# an old record's faint crackle
cr=np.zeros((L,2)); k=rng.integers(0,L,900); cr[k,rng.integers(0,2,900)]=rng.uniform(-1,1,900)*rng.uniform(.1,1,900)**3
cr=sosfilt(butter(2,[800,7000],'band',fs=SR,output='sos'),cr,axis=0)*.12; dry[:L]+=cr
dry[:L]+=sosfilt(butter(2,[300,4000],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.002
t=np.arange(int(3.0*SR))/SR; sos=butter(2,[200,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.2)*np.minimum(1,t/.02) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.40*w; x=sosfilt(butter(2,7000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('patch.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR), 'rms %.3f'%np.sqrt((y**2).mean()))
seg=[np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)]; print('rms per 5 s',' '.join('%.3f'%v for v in seg))
