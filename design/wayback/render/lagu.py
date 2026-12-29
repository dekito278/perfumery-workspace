# Music for .Wayback's page (Dekito, 29 Dec 2026): a night of red flares, a crowd, the wrong road home. He posted it with a
# well-known song; we may not use that, so this is an original piece written and synthesised here, no recording used: slow
# and dark, lo-fi, in B minor (i - VI - iv - V): a soft worn electric piano, a deep round sub bass, a muffled kick and a quiet
# rim like a heartbeat, a crowd chanting far off (filtered, wordless, never close) and the hiss of a flare. 58 s loop
# (16 bars of 4/4 at 66 bpm).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=60/66; BAR=4*BEAT; rng=np.random.default_rng(29); N=16; L=int(N*BAR*SR); TAIL=8*SR
hz=lambda m: 440*2**((m-69)/12)
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=int(s)%L; n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def epiano(at,m,dur,amp,pan=0):
    f=hz(m); n=int((dur+2.5)*SR); t=np.arange(n)/SR
    mod=np.sin(2*np.pi*f*t)*(1.4*np.exp(-t*3)+.25)                       # a little FM bell on the attack, like a worn Rhodes
    y=np.sin(2*np.pi*f*t+mod)+.25*np.sin(2*np.pi*2*f*t)*np.exp(-t*2)
    env=np.minimum(1,t/.006)*np.exp(-t*.55)*np.where(t>dur,np.exp(-(t-dur)/.35),1)
    y*=env*(1+.12*np.sin(2*np.pi*4.6*t)); put(at*SR,y*amp,pan,.45)
def bass(at,m,dur,amp):
    f=hz(m); n=int((dur+.6)*SR); t=np.arange(n)/SR; y=np.tanh(1.6*np.sin(2*np.pi*f*t))/1.6+.15*np.sin(4*np.pi*f*t)
    env=np.minimum(1,t/.015)*np.where(t>dur,np.exp(-(t-dur)/.12),1)*np.exp(-t*.25); put(at*SR,y*env*amp,0,.05)
def kick(at,amp):
    n=int(.5*SR); t=np.arange(n)/SR; f=48+70*np.exp(-t*30); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*7); put(at*SR,y*amp,0,.1)
def rim(at,amp):
    n=int(.25*SR); t=np.arange(n)/SR; y=sosfilt(butter(2,[900,4000],'band',fs=SR,output='sos'),rng.normal(size=n))*np.exp(-t*40)+.4*np.sin(2*np.pi*1700*t)*np.exp(-t*60)
    put(at*SR,y*amp,.15,.5)
def chant(at,dur,amp,pan):
    # many voices far away: noise through two vowel formants, swelling and falling, wordless
    n=int((dur+2)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for f1,f2,g in ((700,1150,1.),(500,900,.7),(400,800,.5)):
        y+=g*(sosfilt(butter(2,[f1*.85,f1*1.15],'band',fs=SR,output='sos'),rng.normal(size=n))+.5*sosfilt(butter(2,[f2*.9,f2*1.1],'band',fs=SR,output='sos'),rng.normal(size=n)))
    sw=np.sin(np.pi*np.clip(t/dur,0,1))**2*(1+.5*np.sin(2*np.pi*(1/BEAT)/2*t)**4); put(at*SR,y*sw*amp,pan,.95)
CH=[(47,[59,62,66,69]),(43,[59,62,67,71]),(40,[59,64,67,71]),(42,[58,61,66,69])]      # Bm9-ish, Gmaj7, Em, F#
for b in range(N):
    root,ch=CH[(b//2)%4]
    if b%2==0:
        for k,m in enumerate(ch): epiano(b*BAR+k*.03+rng.normal(0,.01),m,2*BAR-.2,.085,(k-1.5)*.25)
    else:
        top=ch[-1]+(2 if b%4==1 else -2); epiano(b*BAR+2.5*BEAT,top,1.2,.06,.3)
    bass(b*BAR,root,1.4*BEAT,.075); bass(b*BAR+2.5*BEAT,root+(7 if b%2 else 0),1.2*BEAT,.055)
    if b>=2:
        kick(b*BAR,.16); kick(b*BAR+2.5*BEAT,.11); rim(b*BAR+BEAT,.05); rim(b*BAR+3*BEAT,.05)
for b in range(1,N,4): chant(b*BAR+rng.uniform(0,BEAT),3*BAR,.0045,rng.uniform(-.6,.6))
n=L; hiss=sosfilt(butter(2,[2500,9000],'band',fs=SR,output='sos'),rng.normal(size=(n,2)),axis=0)*.003
cr=(rng.random((n,2))>.9993)*rng.normal(0,.05,(n,2)); dry[:L]+=hiss+sosfilt(butter(2,3000,'low',fs=SR,output='sos'),cr,axis=0)
t=np.arange(int(5*SR))/SR; sos=butter(2,[150,5000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*1.0)*np.minimum(1,t/.04) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.55*w; x=sosfilt(butter(2,5200,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('wayback.wav',SR,(out*32767).astype(np.int16)); print('rms %.3f'%np.sqrt((y**2).mean()))
print('rms per 5 s',' '.join('%.3f'%np.sqrt((y[i*SR*5:(i+1)*SR*5]**2).mean()) for i in range(11)))
