# Music for Samhain's page (Dekito, 26 Dec 2026): one night a year, a circle in a field, a fire, nobody speaks. An original
# piece written and synthesised here, no recording used: an old-folk feel in D dorian, a reedy drone like a hurdy-gurdy, a
# frame drum beating slowly like a heart, a wooden flute that wanders, wind over the field and the fire crackling.
# 60 s loop (15 bars of 4/4 at 60 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=1.0; BAR=4*BEAT; rng=np.random.default_rng(71); N=15; L=int(N*BAR*SR); TAIL=6*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
n=L; t=np.arange(n)/SR; y=np.zeros(n)
for m,a in ((38,1),(45,.7),(50,.5)):
    f=hz(m); ph=2*np.pi*f*t+.2*np.sin(2*np.pi*.17*t); y+=a*sum(np.sin(k*ph)*(.8**k)*(1 if k%2 else .6) for k in range(1,14))
y=sosfilt(butter(2,[90,2400],'band',fs=SR,output='sos'),y)*(1+.08*np.sin(2*np.pi*1.3*t)); dry[:L]+=np.stack([y,y],1)*.006
def drum(at,amp):
    m=int(.6*SR); tt=np.arange(m)/SR; f=70*np.exp(-tt*6)+48; d=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*5)+sosfilt(butter(2,[200,1200],'band',fs=SR,output='sos'),rng.normal(size=m))*np.exp(-tt*25)*.3
    put(at*SR,d*amp,0,.3)
for b in range(N):
    for k,(off,a) in enumerate(((0,.16),(.35,.09),(2,.13),(2.35,.07))): drum(b*BAR+off*BEAT,a)
def flute(at,m,dur,amp):
    f=hz(m); n=int((dur+.5)*SR); tt=np.arange(n)/SR; vib=1+.005*np.sin(2*np.pi*5*tt)*np.clip((tt-.3)/.4,0,1); ph=2*np.pi*f*np.cumsum(vib)/SR
    y=np.sin(ph)+.12*np.sin(2*ph)+.04*np.sin(3*ph); y+=sosfilt(butter(2,[f*.9,f*3],'band',fs=SR,output='sos'),rng.normal(size=n))*.15
    env=np.clip(tt/.12,0,1)*np.where(tt>dur,np.exp(-(tt-dur)/.15),1); put(at*SR,y*env*amp,.2,.55)
MEL=[(1,0,74,1.5),(1,1.5,72,.5),(1,2,69,2),(2,0,67,1),(2,1,69,1),(2,2,65,2),(3,0,62,4),(5,0,69,1),(5,1,72,1),(5,2,74,1.5),(5,3.5,76,.5),(6,0,77,2),(6,2,76,1),(6,3,74,1),(7,0,72,4),
     (9,0,74,1),(9,1,77,1),(9,2,76,2),(10,0,74,1.5),(10,1.5,72,.5),(10,2,69,2),(11,0,72,2),(11,2,71,2),(12,0,69,4),(13,2,65,1),(13,3,67,1),(14,0,62,4)]
for b,beat,m,d in MEL: flute(b*BAR+beat*BEAT,m,d*BEAT*.95,.05)
wind=sosfilt(butter(2,[200,1400],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*(.5+.5*np.sin(2*np.pi*t/9)**2)[:,None]*.010; dry[:L]+=wind
for k in range(500):
    at=rng.uniform(0,L/SR); m=int(.015*SR); tt=np.arange(m)/SR; put(at*SR,sosfilt(butter(2,[1200,6000],'band',fs=SR,output='sos'),rng.normal(size=m))*np.exp(-tt*250)*rng.uniform(.005,.03),rng.uniform(-.3,.3),.1)
tt=np.arange(int(4*SR))/SR; sos=butter(2,[150,5000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=tt.size))*np.exp(-tt*1.3)*np.minimum(1,tt/.04) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.5*w; x=sosfilt(butter(2,7000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('samhain.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
