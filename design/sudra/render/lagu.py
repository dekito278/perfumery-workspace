# Music for Sudra's page (Dekito, 26 Dec 2026): a rice field before sunrise, cold turning warm, quiet work. An original tune
# written and synthesised here, no recording used: a breathy bamboo flute (suling-like) over soft metallophone notes and a
# low warm drone, on a five-note scale (pelog-like: 1 2 3 5 6), slow, one loop of 64 s.
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=1.0; rng=np.random.default_rng(9)
CENT={1:0,2:120,3:270,5:690,6:800}; hz=lambda n,o=0: 220*2**(CENT[n]/1200+o)
N=64; L=int(N*BEAT*SR); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=max(0,s); n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def suling(at,f,dur,amp,bend=0):
    n=int((dur+.6)*SR); t=np.arange(n)/SR
    vib=1+.006*np.sin(2*np.pi*5.2*t)*np.clip((t-.35)/.4,0,1); fr=f*vib*(1+bend*np.exp(-t/.12))
    ph=2*np.pi*np.cumsum(fr)/SR; y=np.sin(ph)+.18*np.sin(2*ph)+.06*np.sin(3*ph)
    br=sosfilt(butter(2,[f*.8,f*3.5],'band',fs=SR,output='sos'),rng.normal(size=n))*.35
    env=np.minimum(1,t/.18)*np.where(t>dur,np.exp(-(t-dur)/.18),1)
    put(int(at*SR),(y+br)*env*amp,.15,.6)
def gender(at,f,amp,pan):
    n=int(5*SR); t=np.arange(n)/SR; y=(np.sin(2*np.pi*f*t)*np.exp(-t/2.2)+.12*np.sin(2*np.pi*f*2.01*t)*np.exp(-t/.7)+.05*np.sin(2*np.pi*f*3.9*t)*np.exp(-t/.2))*(1+.2*np.cos(2*np.pi*1.3*t))*np.minimum(1,t/.006)
    put(int(at*SR),y*amp,pan,.55)
def drone(at,f,dur,amp):
    n=int((dur+2)*SR); t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*f*d*t+p) for d,p in ((1,0),(1.002,1),(2.001,2)))/3
    env=np.minimum(1,t/3)*np.where(t>dur,np.exp(-(t-dur)/1.5),1); put(int(at*SR),y*env*amp,0,.8)
# the backing: a slow ostinato of soft metallophone notes, two per beat bar of four
OST=[1,3,5,3, 2,5,6,5, 1,3,5,6, 5,3,2,1]
for i in range(N):
    n=OST[i%16]; gender(i*BEAT,hz(n,-1),.11,-.3+.1*(i%3)); 
    if i%2==1: gender(i*BEAT+.5,hz(OST[(i+1)%16],0),.05,.35)
for i in range(0,N,16): drone(i*BEAT,hz(1,-2),16,.06); drone(i*BEAT,hz(5,-2),16,.035)
# the flute: long breaths, rests between them, like work that does not hurry
TUNE=[(2,5,2.5),(5,6,1),(6,5,1),(7,3,3),(11,2,1),(12,3,1.5),(13.5,5,.5),(14,3,1.5),(16,2,3),
      (20,1,2),(22,2,1),(23,3,1),(24,5,3),(28,6,1),(29,1,2.5,1),(32,6,1),(33,5,3),
      (38,5,2),(40,6,1),(41,1,2,1),(43,2,1,1),(44,1,3,1),(48,6,1),(49,5,1),(50,3,3),
      (54,2,1),(55,3,1),(56,2,2),(58,1,4)]
for e in TUNE:
    at,n,d=e[:3]; o=e[3] if len(e)>3 else 0; suling(at*BEAT,hz(n,1+o),d*BEAT*.95,.16,-.03 if rng.random()<.5 else 0)
t=np.arange(int(3.5*SR))/SR; sos=butter(2,[150,5000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.8)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.45*w; x=sosfilt(butter(2,6500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]; y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('sudra.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
