# Music for Ayang-ayang's page (Dekito, 26 Dec 2026: sad, but warming). An original slow tune written and synthesised
# here, no recording used: a soft felt piano over a warm pad, A minor turning to C major, one loop of 16 bars.
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=66; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(3)
hz=lambda m: 440*2**((m-69)/12)
# chords per bar (MIDI notes), and the tune: (bar, beat, note, length in beats)
A3,C4,E4,F3,G3,B3,D4,A4=57,60,64,53,55,59,62,69
CH=[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62],
    [45,57,60,64],[41,57,60,65],[48,55,60,64],[40,56,59,64],
    [41,57,60,65],[43,55,59,62],[40,55,59,64],[45,57,60,64],
    [41,57,60,65],[43,55,59,62],[48,55,60,64],[48,55,60,62]]
TUNE=[(0,0,76,1.5),(0,1.5,74,.5),(0,2,72,2),(1,0,72,1),(1,1,69,1),(1,2,72,2),
      (2,0,71,1),(2,1,72,1),(2,2,76,2),(3,0,74,3),(3,3,71,1),
      (4,0,76,1.5),(4,1.5,74,.5),(4,2,72,2),(5,0,77,1),(5,1,76,1),(5,2,72,2),
      (6,0,71,1),(6,1,72,1),(6,2,74,1),(6,3,76,1),(7,0,76,3),(7,3,75,1),
      (8,0,77,2),(8,2,76,1),(8,3,74,1),(9,0,74,2),(9,2,72,1),(9,3,71,1),
      (10,0,71,2),(10,2,72,1),(10,3,74,1),(11,0,72,4),
      (12,0,72,1),(12,1,74,1),(12,2,77,2),(13,0,76,1),(13,1,74,1),(13,2,71,2),
      (14,0,72,2),(14,2,76,2),(15,0,74,4)]
N=16; L=int(round(N*BAR*SR)); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=max(0,s); n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def piano(at,m,dur,amp,pan=0):
    f=hz(m); n=int((dur+3.5)*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for k,(a,q) in enumerate([(1,2.6),(.42,1.5),(.16,.9),(.07,.6),(.03,.4)],1):
        if f*k<7000: y+=a*np.exp(-t/q)*np.sin(2*np.pi*f*k*(1+.0004*k*k)*t+rng.uniform(0,6.28)*(k>1))
    y*=np.minimum(1,t/.012)*np.where(t>dur,np.exp(-(t-dur)/.45),1)          # felt hammer, pedal let go after the note
    put(int((at+rng.normal(0,.006))*SR),y*amp,pan,.55)
def pad(at,m,dur,amp,pan):
    f=hz(m); n=int((dur+2.5)*SR); t=np.arange(n)/SR
    y=sum(np.sin(2*np.pi*f*d*t+p) for d,p in ((1,0),(1.003,1.1),(.997,2.3)))/3+.18*np.sin(2*np.pi*f*2*t)
    env=np.minimum(1,t/1.6)*np.where(t>dur,np.exp(-(t-dur)/1.1),1); put(int(at*SR),y*env*amp,pan,.8)
for b,ch in enumerate(CH):
    at=b*BAR
    for i,m in enumerate(ch): pad(at,m,BAR,.045 if i else .06,(-.5,-.15,.2,.5)[i])
    for k,m in enumerate([ch[0]+12,ch[1],ch[2],ch[3]]): piano(at+k*BEAT*.98+BEAT*.5*(k>0),m,BEAT*1.6,.10,-.3+.2*k)   # broken chord
for b,beat,m,d in TUNE: piano(b*BAR+beat*BEAT,m,d*BEAT,.22,.1)
# a few high notes, like petals
for b in (1,3,5,9,13): piano(b*BAR+3.5*BEAT,CH[b][2]+24,BEAT,.045,.55)
t=np.arange(int(3.2*SR))/SR; sos=butter(2,[150,5200],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.1)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.42*w; lp=butter(2,7000,'low',fs=SR,output='sos'); x=sosfilt(lp,x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('lagu.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
