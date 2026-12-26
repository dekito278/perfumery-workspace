# Music for Lintang Asmoro's page (Dekito, 26 Dec 2026): a night of being in love, looking at one star. An original tune
# written and synthesised here, no recording used: celesta-like high notes over felt piano and a warm pad, in D major
# with a lifted fourth, one loop of 16 bars at 64 bpm (60 s).
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=64; BEAT=60/BPM; BAR=4*BEAT; rng=np.random.default_rng(3)
hz=lambda m: 440*2**((m-69)/12)
# chords per bar (MIDI notes), and the tune: (bar, beat, note, length in beats)
# D major: D Bm G A / D F#m G Gm, then Em A F#m Bm / G A D D(sus)
CH=[[38,57,62,66],[47,54,59,62],[43,55,59,62],[45,52,57,61],
    [38,57,62,66],[42,54,57,61],[43,55,59,62],[43,55,58,62],
    [40,55,59,64],[45,52,57,61],[42,54,57,61],[47,54,59,62],
    [43,55,59,62],[45,52,57,61],[38,54,57,62],[38,55,57,62]]
TUNE=[(0,0,74,1),(0,1,73,.5),(0,1.5,74,.5),(0,2,78,2),(1,0,76,1.5),(1,1.5,74,.5),(1,2,71,2),
      (2,0,71,1),(2,1,74,1),(2,2,79,1.5),(2,3.5,78,.5),(3,0,76,3),(3,3,73,1),
      (4,0,74,1),(4,1,73,.5),(4,1.5,74,.5),(4,2,81,2),(5,0,78,1),(5,1,76,1),(5,2,73,2),
      (6,0,71,1),(6,1,74,1),(6,2,79,1),(6,3,78,1),(7,0,77,2),(7,2,74,2),
      (8,0,76,1),(8,1,79,1),(8,2,83,2),(9,0,81,1),(9,1,79,1),(9,2,76,2),
      (10,0,78,1.5),(10,1.5,76,.5),(10,2,73,1),(10,3,74,1),(11,0,71,4),
      (12,0,74,1),(12,1,76,1),(12,2,79,2),(13,0,78,1),(13,1,76,1),(13,2,73,2),(14,0,74,3),(14,3,76,1),(15,0,74,4)]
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
def celesta(at,m,amp,pan):
    f=hz(m); n=int(3*SR); t=np.arange(n)/SR
    y=(np.sin(2*np.pi*f*t)*np.exp(-t/1.1)+.35*np.sin(2*np.pi*f*4.01*t)*np.exp(-t/.25)+.12*np.sin(2*np.pi*f*7.1*t)*np.exp(-t/.08))*np.minimum(1,t/.003)
    put(int(at*SR),y*amp,pan,.75)
for b,beat,m,d in TUNE:
    if b%4 in (1,3) and d>=1.5: celesta(b*BAR+(beat+d*.5)*BEAT,m+12,.05,-.45)    # the star answering
# a few high notes, like petals
for b in (1,3,5,9,13): celesta(b*BAR+3.5*BEAT,CH[b][2]+24,.04,.55)
t=np.arange(int(3.2*SR))/SR; sos=butter(2,[150,5200],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*2.1)*np.minimum(1,t/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.42*w; lp=butter(2,7000,'low',fs=SR,output='sos'); x=sosfilt(lp,x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('lintang.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
