# Music for J'adore la Vetiver's page (Dekito, 26 Dec 2026): vetiver from Garut, down into the earth. An original tune
# written and synthesised here, no recording used: in the manner of Sundanese kacapi suling, a plucked zither and a
# bamboo flute in a salendro-like scale (five equal steps to the octave), over a low earth drone that warms at the end.
# One loop of 60 beats at 60 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=1.0; rng=np.random.default_rng(41)
F0=146.83                                                  # D3
def sl(d): return F0*2**(d/5)                               # salendro degree d (5 to the octave)
N=60; L=int(N*BEAT*SR); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def kacapi(at,f,amp,pan,dur=3.5):
    """A plucked zither string (Karplus-Strong): bright pluck, a long soft ring with a touch of buzz."""
    n=int(dur*SR); p=int(SR/f); buf=rng.uniform(-1,1,p); buf=sosfilt(butter(1,.5,'low',output='sos'),buf); y=np.zeros(n)
    for i in range(n):
        y[i]=buf[i%p]; buf[i%p]=.4985*(buf[i%p]+buf[(i+1)%p])
    y*=np.minimum(1,np.arange(n)/40); put((at+rng.normal(0,.008))*SR,y*amp,pan,.45)
def suling(at,f,dur,amp,pan,slide=0):
    """A bamboo flute: breathy, a slide into the note, a little vibrato late in it."""
    n=int((dur+1)*SR); t=np.arange(n)/SR; fr=f*(1+slide*np.exp(-t/.08))*(1+.006*np.sin(2*np.pi*5.5*t)*np.clip((t-.4)/.6,0,1))
    ph=2*np.pi*np.cumsum(fr)/SR; y=np.sin(ph)+.25*np.sin(2*ph+.4)+.06*np.sin(3*ph)
    br=sosfilt(butter(2,[f*.9,f*4],'band',fs=SR,output='sos'),rng.normal(size=n))*.22
    env=np.minimum(1,t/.06)*np.where(t>dur,np.exp(-(t-dur)/.2),1)*(1-.2*np.clip(t/max(dur,.1),0,1)); put(at*SR,(y+br)*env*amp,pan,.6)
# kacapi: a slow running figure over the low strings, its shape changing every 12 beats
FIG=[[0,2,4,5,4,2],[0,3,5,7,5,3],[1,3,5,6,5,3],[0,2,5,7,6,4],[0,2,4,5,7,5]]
for blk in range(5):
    fig=FIG[blk]
    for b in range(12):
        t0=blk*12+b
        kacapi(t0,sl(fig[b%6]),.16,-.25+.08*(b%6),3)
        if b%2==1: kacapi(t0+.5,sl(fig[(b+3)%6]+5),.08,.25,2.5)
        if b%6==0: kacapi(t0,sl(-5),.22,-.1,5)
# suling: phrases that rise and fall back to the home note
SUL=[(1,10,2,.03),(3,12,1,.02),(4,11,1,0),(5,10,3,.03),(9,8,1.5,.02),(10.5,7,1.5,0),(12,10,4,.03),
     (17,12,2,.03),(19,13,1,.02),(20,12,1,0),(21,10,2,.02),(23,11,3,.03),(27,10,1,0),(28,8,4,.02),
     (33,15,2,.04),(35,13,1,.02),(36,12,2,0),(38,10,2,.02),(40,11,4,.03),(45,10,2,.02),(47,8,1,0),(48,7,1.5,0),(49.5,8,1.5,.02),
     (52,10,2,.03),(54,7,2,.02),(56,5,3.5,.03)]
for b,d,dur,slide in SUL: suling(b,sl(d),dur*.95,.12,.15,slide)
# the earth: a low drone, warming towards the end of the loop and back
t=np.arange(L)/SR; dr=sum(np.sin(2*np.pi*F0/2*k*t*(1+.0015*np.sin(t*.3*k)))/k**1.3 for k in range(1,7))
dr=sosfilt(butter(2,500,'low',fs=SR,output='sos'),dr)*(.035+.02*np.sin(np.pi*t/(N*BEAT))**2); dry[:L,0]+=dr; dry[:L,1]+=dr*.95
dry[:L]+=sosfilt(butter(2,[300,5000],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.003
t=np.arange(int(3.5*SR))/SR; sos=butter(2,[200,7000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.7)*np.minimum(1,t/.02) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.42*w; x=sosfilt(butter(2,8000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('vet.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR), 'rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
