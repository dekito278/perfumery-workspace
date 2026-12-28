# Music for Aquilaria tuberosa's page (Dekito, 26 Dec 2026): night, a tuberose under the moon, the smoke of agarwood.
# An original tune written and synthesised here, no recording used: a plucked lute (plucked-string synthesis) in a
# Hijaz-like mode on D, rubato, over a low bowed drone, with soft night insects. 60 s loop.
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; rng=np.random.default_rng(77); L=60*SR; TAIL=6*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def lute(at,m,amp,pan=0,dur=2.6):
    f=hz(m); n=int(dur*SR); P=int(SR/f); y=np.zeros(n); y[:P]=sosfilt(butter(1,3500,'low',fs=SR,output='sos'),rng.uniform(-1,1,P))
    for i in range(P,n): y[i]=.995*.5*(y[i-P]+y[i-P-1])
    y=sosfilt(butter(2,[110,5000],'band',fs=SR,output='sos'),y); y+=sosfilt(butter(2,[240,420],'band',fs=SR,output='sos'),y)*.7
    put(at*SR,y*amp,pan,.45)
# D Hijaz-like: D Eb F# G A Bb C D
SC=[62,63,66,67,69,70,72,74]
PH=[[(0,0,1.2),(1.2,1,.4),(1.6,2,.9),(2.5,3,1.4),(3.9,2,.4),(4.3,1,.5),(4.8,0,2.2)],
    [(0,3,.8),(.8,4,.8),(1.6,5,.5),(2.1,4,.5),(2.6,3,.9),(3.5,2,.6),(4.1,1,.5),(4.6,2,2.4)],
    [(0,4,1.0),(1.0,5,.4),(1.4,6,.4),(1.8,7,1.4),(3.2,6,.5),(3.7,5,.5),(4.2,4,.6),(4.8,3,2.2)],
    [(0,2,.9),(.9,3,.5),(1.4,2,.5),(1.9,1,1.0),(2.9,0,3.1)]]
t=0; bars=0
for k in range(10):
    ph=PH[k%4]
    for (o,ix,d) in ph:
        at=t+o+rng.normal(0,.03); lute(at,SC[ix],.11,-.1)
        if d>1.2: lute(at+.12,SC[ix]-12,.04,.1)
        if d>.8 and rng.random()<.5: lute(at+d*.5,SC[ix],.05,-.05,1.4)
    t+=6.0
# the drone: D and A, bowed, breathing slowly
tt=np.arange(L)/SR
dr=sum(a*np.sin(2*np.pi*hz(m)*tt*k+rng.uniform(0,6))/k for m,a in ((38,.05),(45,.03)) for k in range(1,5))
dr*= .7+.3*np.sin(2*np.pi*tt/15)
dry[:L,0]+=dr*.9; dry[:L,1]+=dr
# night insects: soft high chirps in pulses
ins=np.zeros(L)
for s in rng.integers(0,L,90):
    n=int(.35*SR); x=np.arange(n)/SR; ins[s:s+n][:len(ins[s:s+n])]+=(np.sin(2*np.pi*4300*x)*(np.sin(2*np.pi*28*x)>0)*np.sin(np.pi*x/.35)*.006)[:len(ins[s:s+n])]
dry[:L,0]+=ins*.8; dry[:L,1]+=np.roll(ins,9000)
t=np.arange(int(3*SR))/SR; sos=butter(2,[150,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.0)*np.minimum(1,t/.02) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.45*w; x=sosfilt(butter(2,7000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('aq.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
