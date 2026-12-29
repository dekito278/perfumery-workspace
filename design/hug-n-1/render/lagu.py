# Music for HUG N°1's page (Dekito, 29 Dec 2026): a delivery room at night that turns warm; the first embrace. He posted it
# with a well-known song; we may not use that, so this is an original lullaby written and synthesised here, no recording
# used: in F major and in three, a music box carrying a simple tune, soft bowed strings underneath, a slow soft heartbeat at
# the start of each round that the strings warm over. 60 s loop (25 bars of 3/4 at 75 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=60/75; BAR=3*BEAT; rng=np.random.default_rng(11); N=25; L=int(N*BAR*SR); TAIL=8*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def musicbox(at,m,amp,pan=0):
    f=hz(m); n=int(3.5*SR); t=np.arange(n)/SR
    y=np.sin(2*np.pi*f*t)*np.exp(-t*1.6)+.45*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*4)+.2*np.sin(2*np.pi*f*5.43*t)*np.exp(-t*7)+.15*np.sin(2*np.pi*f*8.2*t)*np.exp(-t*12)
    put(at*SR,y*np.minimum(1,t/.002)*amp,pan,.55)
def strings(at,ms,dur,amp):
    n=int((dur+2.5)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for m in ms:
        for dt in (-.07,0,.07):
            f=hz(m)*2**(dt/12)*(1+.003*np.sin(2*np.pi*5*t+rng.uniform(0,6))); ph=2*np.pi*np.cumsum(f)/SR; y+=sum(np.sin(k*ph)/k**1.3 for k in range(1,7))
    y=sosfilt(butter(2,[150,2600],'band',fs=SR,output='sos'),y); env=np.clip(t/1.2,0,1)*np.where(t>dur,np.exp(-(t-dur)/1.0),1); put(at*SR,y*env*amp,rng.uniform(-.3,.3),.7)
def heart(at,amp):
    for dt,a in ((0,1),(.28,.6)):
        n=int(.4*SR); t=np.arange(n)/SR; f=55+25*np.exp(-t*25); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*12)
        put((at+dt)*SR,sosfilt(butter(2,200,'low',fs=SR,output='sos'),y)*amp*a,0,.15)
F,BB,C,DM=[53,57,60],[58,62,65],[60,64,67],[50,53,57]
PROG=[F,F,BB,F,DM,BB,C,C,F,F,BB,F,DM,C,F,F,BB,BB,F,DM,BB,C,F,F,F]
TUNE=[(0,0,72),(0,1,69),(0,2,72),(1,0,74),(1,2,72),(2,0,70),(2,1,69),(2,2,67),(3,0,69),(4,0,69),(4,1,65),(4,2,69),(5,0,70),(5,2,74),(6,0,72),(6,2,67),(7,0,67),
      (8,0,72),(8,1,69),(8,2,72),(9,0,77),(9,2,76),(10,0,74),(10,1,72),(10,2,70),(11,0,69),(12,0,69),(12,1,70),(12,2,72),(13,0,70),(13,2,67),(14,0,65),
      (16,0,70),(16,1,69),(16,2,70),(17,0,74),(17,2,72),(18,0,72),(18,1,69),(18,2,65),(19,0,69),(19,2,65),(20,0,70),(20,2,74),(21,0,72),(21,2,76),(22,0,77)]
for b,beat,m in TUNE: musicbox(b*BAR+beat*BEAT+rng.normal(0,.008),m,.05,rng.uniform(-.25,.25))
for b in range(N):
    ch=PROG[b]; musicbox(b*BAR,ch[0]-12+12,.02,-.3)
    if b>=2: strings(b*BAR,[ch[0]-12]+ch,BAR,.006*min(1,(b-1)/4))
for b in range(0,4): heart(b*BAR,.13*(1-b/5))
for b in (12,13): heart(b*BAR,.06)
t=np.arange(int(5*SR))/SR; sos=butter(2,[200,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.1)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.55*w; x=sosfilt(butter(2,7500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('hug.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(12)))
