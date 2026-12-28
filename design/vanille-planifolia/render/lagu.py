# Music for Vanille Planifolia's page (Dekito, 26 Dec 2026): a vanilla flower on its vine, a pod sinking into whisky that
# turns creamy. An original tune written and synthesised here, no recording used: unhurried, warm, in F major, a
# fingerpicked nylon guitar (plucked-string synthesis), a vibraphone carrying the tune, a soft upright bass.
# One loop of 16 bars of 4/4 at 64 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(91)
hz=lambda m: 440*2**((m-69)/12)
F=(41,[57,60,64,65]); Bb=(46,[57,62,65,69]); Gm=(43,[58,62,65,69]); C=(36,[55,58,64,67]); Dm=(38,[57,60,65,69]); Am=(45,[55,60,64,67])
CH=[F,F,Bb,Bb, Gm,C,F,Dm, Bb,Am,Gm,C, F,Dm,Gm,C]
TUNE=[(0,0,72,1.5),(0,1.5,74,.5),(0,2,76,2),(1,0,77,1),(1,1,76,1),(1,2,72,2),(2,0,74,3),(2,3,72,1),(3,0,69,4),
      (4,0,70,1.5),(4,1.5,72,.5),(4,2,74,2),(5,0,76,1),(5,1,74,1),(5,2,72,2),(6,0,72,4),(7,0,69,2),(7,2,72,2),
      (8,0,74,1.5),(8,1.5,77,.5),(8,2,81,2),(9,0,79,1),(9,1,77,1),(9,2,76,2),(10,0,74,2),(10,2,77,2),(11,0,76,4),
      (12,0,77,1.5),(12,1.5,76,.5),(12,2,72,2),(13,0,74,1),(13,1,72,1),(13,2,69,2),(14,0,70,2),(14,2,74,2),(15,0,72,4)]
N=16; L=int(round(N*BAR*SR)); TAIL=6*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def guitar(at,m,amp,pan,dur=2.2):
    """A nylon string: Karplus-Strong with a soft pluck, a gentle low-pass in the loop and a body resonance."""
    f=hz(m); n=int(dur*SR); P=int(SR/f); buf=sosfilt(butter(1,2500,'low',fs=SR,output='sos'),rng.uniform(-1,1,P)); y=np.zeros(n); y[:P]=buf
    a=.996 if m<55 else .994
    for i in range(P,n): y[i]=a*.5*(y[i-P]+y[i-P-1])
    y=sosfilt(butter(2,[90,4000],'band',fs=SR,output='sos'),y); y+=sosfilt(butter(2,[180,260],'band',fs=SR,output='sos'),y)*.6
    put((at+rng.normal(0,.008))*SR,y*amp*np.minimum(1,np.arange(n)/40),pan,.35)
def vib(at,m,amp,pan,dur):
    """A vibraphone: bar partials (1, 4, 10) with the motor's slow tremolo."""
    f=hz(m); n=int((dur+2.5)*SR); t=np.arange(n)/SR
    y=np.sin(2*np.pi*f*t)*np.exp(-t*.9)+.25*np.sin(2*np.pi*f*3.99*t)*np.exp(-t*4)+.06*np.sin(2*np.pi*f*10.1*t)*np.exp(-t*9)
    y*=(1+.28*np.sin(2*np.pi*5.2*t))*np.minimum(1,t/.003)*np.where(t>dur+.3,np.exp(-(t-dur-.3)/.4),1); put(at*SR,y*amp,pan,.55)
def bass(at,m,amp,dur):
    f=hz(m); n=int((dur+.6)*SR); t=np.arange(n)/SR; y=np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.12*np.sin(6*np.pi*f*t)
    y*=np.minimum(1,t/.02)*np.exp(-t*1.2)*np.where(t>dur,np.exp(-(t-dur)/.12),1); put(at*SR,y*amp,0,.2)
PICK=[0,2,1,3,0,2,1,3]
for b,(root,up) in enumerate(CH):
    t0=b*BAR; bass(t0,root,.09,BEAT*1.8); bass(t0+2*BEAT,root+7 if root<43 else root-5,.07,BEAT*1.8)
    guitar(t0,root+12,.10,-.25,3)
    for k,ix in enumerate(PICK): guitar(t0+(k*.5+(.06 if k%2 else 0))*BEAT,up[ix]-12 if up[ix]>64 else up[ix],.075,-.2+.1*(ix%2))
for b,beat,m,d in TUNE: vib(b*BAR+beat*BEAT,m,.075,.25,d*BEAT)
dry[:L]+=sosfilt(butter(2,[150,3000],'band',fs=SR,output='sos'),rng.normal(size=(L,2)),axis=0)*.002
t=np.arange(int(2.2*SR))/SR; sos=butter(2,[200,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.8)*np.minimum(1,t/.012) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.35*w; x=sosfilt(butter(2,7500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('plan.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR), 'rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
