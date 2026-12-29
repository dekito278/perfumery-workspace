# Music for Jason Voorhees's page (Dekito, 26 Dec 2026): a lake and its forest after dark; not for everyone. An original
# piece written and synthesised here, no recording used: slow and uneasy but not a horror cliche, in E minor (phrygian
# touches): a low bowed drone, a detuned old upright piano playing a few sparse notes, a distant metallic chime like a chain
# moving in wind, water lapping. 60 s loop (15 bars of 4/4 at 60 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=1.0; BAR=4*BEAT; rng=np.random.default_rng(37); N=15; L=int(N*BAR*SR); TAIL=8*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def piano(at,m,amp,pan=0):
    f=hz(m); n=int(5*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for dt in (-.12,.0,.15):          # three strings, out of tune with each other
        ff=f*2**(dt/1200*10); y+=sum(np.sin(2*np.pi*ff*k*t*np.sqrt(1+.0004*k*k))*np.exp(-t*(.6+.5*k))/k**1.2 for k in range(1,9))
    y*=np.minimum(1,t/.004); put(at*SR,y*amp/3,pan,.5)
def drone(at,ms,dur,amp):
    n=int((dur+3)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for m in ms:
        for dt in (-.06,.06):
            f=hz(m)*2**(dt/12); ph=2*np.pi*f*t+.3*np.sin(2*np.pi*.2*t+rng.uniform(0,6)); y+=sum(np.sin(k*ph)*(.7**k) for k in range(1,8))
    y=sosfilt(butter(2,[60,900],'band',fs=SR,output='sos'),y); env=np.clip(t/3,0,1)*np.where(t>dur,np.exp(-(t-dur)/1.5),1)*(1+.15*np.sin(2*np.pi*.13*t)); put(at*SR,y*env*amp,0,.6)
def chime(at,amp,pan):
    n=int(3*SR); t=np.arange(n)/SR; fs=np.array([1240,1871,2563,3311])*rng.uniform(.97,1.03); y=sum(np.sin(2*np.pi*f*t)*np.exp(-t*(2+i))/(1+i) for i,f in enumerate(fs))
    put(at*SR,y*amp*np.minimum(1,t/.002),pan,.8)
for b in range(0,N,3): drone(b*BAR,[28,35] if b%6==0 else [28,36],BAR*3,.010)
NOTES=[(0,0,64),(0,3,71),(1,2,67),(2,0,65),(3,0,64),(3,2.5,59),(4,1,60),(5,0,64),(6,0,71),(6,2,72),(7,1,71),(8,0,67),(9,0,65),(9,3,64),(10,2,59),(11,0,64),(12,0,76),(12,2,71),(13,0,72),(13,3,71),(14,0,64)]
for b,beat,m in NOTES: piano(b*BAR+beat*BEAT+rng.normal(0,.03),m,.07,rng.uniform(-.3,.3))
for k in range(8): chime(rng.uniform(0,N*BAR),.012,rng.uniform(-.8,.8))
n=L; lap=sosfilt(butter(2,[150,900],'band',fs=SR,output='sos'),rng.normal(size=(n,2)),axis=0)
t=np.arange(n)/SR; lap*=(.5+.5*np.sin(2*np.pi*.18*t)**8)[:,None]*.010; dry[:L]+=lap
t=np.arange(int(5*SR))/SR; sos=butter(2,[150,5000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.1)*np.minimum(1,t/.04) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.5*w; x=sosfilt(butter(2,6000,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('jason.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
