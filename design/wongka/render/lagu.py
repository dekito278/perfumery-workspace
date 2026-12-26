# Music for Wongka!'s page (Dekito, 26 Dec 2026): a waterfall that seems to breathe, wet leaves, a calm with a sense of
# play and a little magic. An original tune written and synthesised here, no recording used: kalimba-like plucks in
# G major pentatonic with a lydian C# for the magic, over a pad that swells like a breath every two bars, soft falling
# water and a few chimes. One loop of 16 bars at 64 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(7)
hz=lambda m: 440*2**((m-69)/12)
CH=[[43,62,67,71],[40,59,64,67],[36,60,64,67],[38,57,62,66],
    [43,62,67,71],[47,59,62,66],[36,60,64,69],[37,61,64,67],     # the C# chord: the trick behind the calm
    [40,59,64,67],[36,60,64,67],[43,62,67,71],[38,57,62,66],
    [36,60,64,69],[38,57,62,66],[43,62,67,71],[43,62,66,69]]
# the tune: (bar, beat, note, length)
TUNE=[(0,0,74,.5),(0,.5,76,.5),(0,1,79,1),(0,2.5,76,.5),(0,3,74,1),(1,0,71,1.5),(1,2,74,.5),(1,2.5,76,1.5),
      (2,0,79,.5),(2,.5,81,.5),(2,1,83,1),(2,2,81,.5),(2,2.5,79,.5),(2,3,76,1),(3,0,78,2),(3,2.5,74,1.5),
      (4,0,74,.5),(4,.5,76,.5),(4,1,79,1),(4,2.5,83,.5),(4,3,86,1),(5,0,83,1),(5,1,81,.5),(5,1.5,78,2.5),
      (6,0,76,.5),(6,.5,79,.5),(6,1,81,1),(6,2,84,1),(6,3,81,1),(7,0,73,.5),(7,.5,76,.5),(7,1,79,1),(7,2,85,2),
      (8,0,83,1),(8,1,79,.5),(8,1.5,76,1),(8,2.5,79,1.5),(9,0,76,1),(9,1,79,1),(9,2,72,2),
      (10,0,74,.5),(10,.5,79,.5),(10,1,83,.5),(10,1.5,86,1.5),(10,3,83,1),(11,0,81,1),(11,1,78,1),(11,2,74,2),
      (12,0,76,.5),(12,.5,81,.5),(12,1,84,1),(12,2,81,1),(12,3,76,1),(13,0,78,1),(13,1,81,.5),(13,1.5,74,2.5),
      (14,0,79,1),(14,1,76,.5),(14,1.5,74,.5),(14,2,71,2),(15,0,74,1),(15,1,73,1),(15,2,74,2)]
N=16; L=int(round(N*BAR*SR)); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def kalimba(at,m,amp,pan):
    f=hz(m); n=int(2.6*SR); t=np.arange(n)/SR
    y=(np.sin(2*np.pi*f*t)*np.exp(-t/.9)+.28*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.09)+.12*np.sin(2*np.pi*f*2.01*t)*np.exp(-t/.35))
    y*=np.minimum(1,t/.002); put((at+rng.normal(0,.005))*SR,y*amp,pan,.5)
def pad(at,m,dur,amp,pan):
    f=hz(m); n=int((dur+2.5)*SR); t=np.arange(n)/SR
    y=sum(np.sin(2*np.pi*f*d*t+p) for d,p in ((1,0),(1.004,1.3),(.996,2.1)))/3+.12*np.sin(2*np.pi*f*2*t)
    breath=.55+.45*np.sin(np.pi*np.clip(t/(2*BAR),0,1))**2                 # in and out over two bars
    env=np.minimum(1,t/1.8)*np.where(t>dur,np.exp(-(t-dur)/1.2),1); put(at*SR,y*env*breath*amp,pan,.85)
for b in range(0,N,2):
    for i,m in enumerate(CH[b]): pad(b*BAR,m,2*BAR,.05 if i else .065,(-.55,-.2,.2,.55)[i])
    for i,m in enumerate(CH[b+1][1:]): pad((b+1)*BAR,m,BAR,.025,(-.3,0,.3)[i])
for b,ch in enumerate(CH):
    for k,m in enumerate([ch[0]+12,ch[2],ch[1]+12,ch[3]]): kalimba(b*BAR+k*BEAT+BEAT*.5,m,.06,-.4+.25*k)   # the soft patter under the tune
for b,beat,m,d in TUNE: kalimba(b*BAR+beat*BEAT,m,.20,.12)
for b,beat,m,d in TUNE:                                                         # a playful echo, one beat later, higher and quiet
    if b%2==1 and d>=1: kalimba(b*BAR+(beat+1)*BEAT,m+12,.05,-.5)
def chime(at,m,amp,pan):
    f=hz(m); n=int(4*SR); t=np.arange(n)/SR
    y=sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t/q) for a,r,q in ((1,1,1.8),(.5,2.76,.9),(.25,5.4,.4),(.12,8.9,.2)))*np.minimum(1,t/.002)
    put(at*SR,y*amp,pan,.9)
for b in (3,7,11,15): [chime(b*BAR+(2+.25*k)*BEAT,m,.035,.6-.3*k) for k,m in enumerate((86,90,93,98))]   # the magic, a small sparkle
# falling water, breathing with the pad
t=np.arange(L)/SR; noise=rng.normal(size=(L,2)); water=sosfilt(butter(2,[400,3200],'band',fs=SR,output='sos'),noise,axis=0)
water*=(.012+.010*np.sin(np.pi*(t%(2*BAR))/(2*BAR))**2)[:,None]; dry[:L]+=water
t=np.arange(int(3.6*SR))/SR; sos=butter(2,[150,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.8)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.45*w; x=sosfilt(butter(2,7500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('wongka.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
