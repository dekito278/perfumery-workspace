# Music for Jata Bhumi's page (Dekito, 26 Dec 2026): a boat at sea during Nadran, a bright sky, a sun shower. An original
# tune written and synthesised here, no recording used, in the spirit of Indramayu's coastal guitar-and-flute music: a
# plucked guitar figure, a bamboo flute on a pelog-like scale, a soft hand-drum pulse and the hush of waves; a 60 s loop.
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
from scipy.io import wavfile
SR=44100; BEAT=60/64; rng=np.random.default_rng(21)
CENT={1:0,2:120,3:270,5:690,6:800}; hz=lambda n,o=0: 196*2**(CENT[n]/1200+o)
N=64; L=int(N*BEAT*SR); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=max(0,s); n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def pluck(at,f,amp,pan,dur=3.):
    n=int(dur*SR); p=int(SR/f); buf=rng.uniform(-1,1,p); buf=lfilter([.5,.5],[1],buf); y=np.zeros(n); y[:p]=buf
    for i in range(p,n): y[i]=.996*.5*(y[i-p]+y[i-p-1])
    y=sosfilt(butter(2,3800,'low',fs=SR,output='sos'),y)*np.minimum(1,np.arange(n)/40)
    put(int(at*SR),y*amp,pan,.45)
def suling(at,f,dur,amp):
    n=int((dur+.6)*SR); t=np.arange(n)/SR
    vib=1+.007*np.sin(2*np.pi*5.4*t)*np.clip((t-.3)/.4,0,1); fr=f*vib*(1-.025*np.exp(-t/.08))
    ph=2*np.pi*np.cumsum(fr)/SR; y=np.sin(ph)+.16*np.sin(2*ph)+.05*np.sin(3*ph)
    br=sosfilt(butter(2,[f*.8,f*3.5],'band',fs=SR,output='sos'),rng.normal(size=n))*.3
    env=np.minimum(1,t/.12)*np.where(t>dur,np.exp(-(t-dur)/.16),1); put(int(at*SR),(y+br)*env*amp,.2,.6)
def drum(at,amp,low=True):
    n=int(.5*SR); t=np.arange(n)/SR; f=(95 if low else 210)*(1+.6*np.exp(-t/.02))
    y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/(.18 if low else .07)); put(int(at*SR),y*amp,-.15,.25)
# the guitar figure: arpeggios over two shapes, two bars each
SH=[(1,5,1,3),(6,3,6,1),(5,2,5,6),(1,3,5,3)]
for b in range(N//4):
    sh=SH[b%4]
    for k in range(8):
        n=sh[k%4]; o=-1 if k%4==0 else 0; pluck(b*4*BEAT+k*BEAT/2,hz(n,o),.20 if k%4==0 else .12,-.35+.1*(k%3))
for i in range(N):
    drum(i*BEAT,.18 if i%4 in (0,2) else .0); 
    if i%2==1: drum(i*BEAT+BEAT/2,.06,False)
# the flute comes in after the first phrase and breathes
TUNE=[(8,5,1.5),(9.5,6,.5),(10,1,2,1),(12,6,1),(13,5,1),(14,3,2),(16,2,1),(17,3,1),(18,5,3),
      (24,6,1),(25,1,1,1),(26,2,2,1),(28,1,1,1),(29,6,1),(30,5,2),(32,3,1),(33,5,1),(34,6,3),
      (40,1,1.5,1),(41.5,2,.5,1),(42,3,2,1),(44,2,1,1),(45,1,1,1),(46,6,2),(48,5,1),(49,3,1),(50,2,2),(52,1,1),(53,2,1),(54,3,1),(55,1,5)]
for e in TUNE:
    at,n,d=e[:3]; o=e[3] if len(e)>3 else 0; suling(at*BEAT,hz(n,1+o),d*BEAT*.95,.15)
# the sea: slow swells of filtered noise
t=np.arange(L)/SR; sea=sosfilt(butter(2,[180,1400],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)
sea*= (0.5+0.5*np.sin(2*np.pi*t/(BEAT*8))**2)[:,None]*.05; dry[:L]+=sea
tt=np.arange(int(3.2*SR))/SR; sos=butter(2,[150,5500],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=tt.size))*np.exp(-tt*2.0)*np.minimum(1,tt/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.42*w; x=sosfilt(butter(2,7000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]; y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); outp=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('jata.wav',SR,(outp*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
