# Music for Everyone Like Dark Fragrance's page (Dekito, 26 Dec 2026): the comfortable dark, and then going past it. An
# original piece written and synthesised here, no recording used: a slow lounge in B-flat minor (a warm electric piano, an
# upright bass) with something underneath that will not settle: a low cello drone that rubs a semitone against the chords,
# and the crackle of an old room. 60 s loop (16 bars of 4/4 at 64 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(61); N=16; L=int(round(N*BAR*SR)); TAIL=6*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def ep(at,m,dur,amp,pan=0):                       # FM electric piano
    f=hz(m); n=int((dur+1.5)*SR); t=np.arange(n)/SR; I=1.6*np.exp(-t*3)
    y=np.sin(2*np.pi*f*t+I*np.sin(2*np.pi*f*t))*np.exp(-t*.9)+.15*np.sin(2*np.pi*f*7*t)*np.exp(-t*12)
    y*=np.minimum(1,t/.003)*np.where(t>dur,np.exp(-(t-dur)/.25),1)*(1+.12*np.sin(2*np.pi*4.5*t)); put((at+rng.normal(0,.006))*SR,y*amp,pan,.4)
def bass(at,m,dur,amp):
    f=hz(m); n=int((dur+.5)*SR); t=np.arange(n)/SR; y=(np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)+.1*np.sin(6*np.pi*f*t))*np.exp(-t*1.6)*np.minimum(1,t/.01)
    put(at*SR,y*np.where(t>dur,np.exp(-(t-dur)/.1),1)*amp,0,.1)
def cello(at,m,dur,amp):
    f=hz(m); n=int((dur+1.5)*SR); t=np.arange(n)/SR; ph=2*np.pi*f*np.cumsum(1+.003*np.sin(2*np.pi*4.6*t))/SR
    y=sum(np.sin(k*ph)/k for k in range(1,12)); y=sosfilt(butter(2,[f*.8,1800],'band',fs=SR,output='sos'),y)
    put(at*SR,y*np.clip(t/1.5,0,1)*np.where(t>dur,np.exp(-(t-dur)/.8),1)*amp,-.3,.5)
Bbm=(46,[61,65,68,72]); Gb=(42,[61,65,70,73]); Ebm=(39,[61,66,70,73]); F=(41,[60,63,69,72]); Db=(37,[60,65,68,72])
CH=[Bbm,Bbm,Gb,F, Bbm,Ebm,Gb,F, Db,Gb,Ebm,F, Bbm,Gb,F,Bbm]
for b,(root,up) in enumerate(CH):
    t0=b*BAR
    for k,m in enumerate(up): ep(t0+k*.03,m,BAR*.9,.035,(-.3,-.1,.1,.3)[k])
    ep(t0+2.5*BEAT,up[1]+12,BEAT*.8,.03,.2)
    bass(t0,root,BEAT*1.8,.20); bass(t0+2*BEAT,root+7,BEAT*.9,.15); bass(t0+3*BEAT,root+(5 if b%2 else 10),BEAT*.9,.13)
    if b%4==0: cello(t0,root-12+1 if b%8==4 else root-12,BAR*4,.030)        # the semitone rub every other phrase
MEL=[(1,0,77,1.5),(1,2,75,1),(1,3,73,1),(3,0,72,3),(5,0,78,1.5),(5,2,77,1),(6,0,73,2),(7,0,72,3),(9,0,80,1),(9,1,78,1),(9,2,77,2),(11,0,75,3),(13,0,77,1),(13,1.5,73,1.5),(14,0,72,2),(15,0,70,3)]
for b,beat,m,d in MEL: ep(b*BAR+beat*BEAT,m,d*BEAT*.9,.05,.15)
for k in range(700):
    at=rng.uniform(0,L/SR); m=int(.004*SR); put(at*SR,rng.normal(size=m)*np.exp(-np.arange(m)/SR*1500)*rng.uniform(.005,.02),rng.uniform(-.5,.5),0)
dry[:L]+=sosfilt(butter(2,[300,3000],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.0015
t=np.arange(int(3*SR))/SR; sos=butter(2,[200,5500],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.2)*np.minimum(1,t/.02) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.4*w; x=sosfilt(butter(2,6500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('eldf.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
