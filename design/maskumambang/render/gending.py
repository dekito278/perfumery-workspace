# Bubaran Udan Mas as a quiet loop, synthesised here from the traditional balungan (no recording is used).
# Notation: gamelan.org "udanmasbonang.pdf" (Pak Cokro c. 1972, notated by J. Diamond), slendro manyura; played here in its
# usual pelog barang form, where 1 becomes 7.
import numpy as np, sys
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BEAT=.96; rng=np.random.default_rng(7)
CENT={2:120,3:258,5:675,6:785,7:943}; hz=lambda n,o=0: 296*2**(CENT[n]/1200+o)
A=[6,5,3,2, 6,5,3,2, 3,3,2,3, 6,5,3,2]; B=[7,5,6,7, 5,6,7,2, 0,7,6,5, 6,7,6,5]
SEQ=A+A+B+B; N=len(SEQ); L=int(round(N*BEAT*SR)); TAIL=9*SR
bus={k:np.zeros((L+TAIL,2)) for k in('dry','wet')}
def strike(at,f,dur,parts,amp,pan=0,send=.5,att=.006,damp=None,beat=0):
    n=int(dur*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for r,a,q in parts:
        if f*r<9000: y+=a*np.exp(-t/q)*np.sin(2*np.pi*f*r*t+rng.uniform(0,6.28)*(r!=1))
    if beat: y*=1+.28*np.cos(2*np.pi*beat*t)
    y*=np.minimum(1,t/att)*np.minimum(1,(dur-t)/.05)
    if damp is not None: y*=np.where(t>damp,np.exp(-(t-damp)/.16),1)
    y=y*amp; s=int(at*SR)+int(rng.normal(0,.004)*SR); s=max(0,s)
    st=np.stack([y*np.cos((pan+1)*np.pi/4),y*np.sin((pan+1)*np.pi/4)],1)*1.414
    e=min(s+n,L+TAIL); bus['dry'][s:e]+=st[:e-s]*(1-send*.5); bus['wet'][s:e]+=st[:e-s]*send
SLEN=[(1,1,2.8),(2,.05,.8),(2.74,.07,.35)]                      # slenthem: round, almost a pure tone
GEND=[(1,1,2.0),(2.01,.10,.7),(3.9,.05,.18)]                    # gender: an octave up, soft mallet
PEK=[(1,1,.55),(2.7,.06,.12)]
KEN=[(1,1,1.7),(1.52,.16,1.0),(2.02,.2,1.1),(2.9,.05,.4)]
PUL=[(1,1,1.9),(1.49,.12,.5),(2.0,.07,.4)]
GONG=[(1,1,5.2),(1.5,.22,2.2),(2.0,.42,3.0),(2.98,.13,1.3),(4.1,.05,.7)]
on=[i for i,n in enumerate(SEQ) if n]
nxt={i:((on[k+1] if k+1<len(on) else N+on[0])-i)*BEAT for k,i in enumerate(on)}
# beat i of the balungan sounds at (i+1)*BEAT, so the loop opens on the gong that closed the round before
for i,n in enumerate(SEQ):
    at=(i+1)*BEAT; g=i%16; last=g==15; acc=1.12 if g%4==3 else 1-.05*rng.random()
    if n:
        strike(at,hz(n,-1),5,SLEN,.34*acc,-.12,.45,.010,nxt[i])
        strike(at+.004,hz(n),4,GEND,.25*acc,.14,.6,.007,nxt[i]+.03)
    nn=SEQ[(i+1)%N] or 7                                           # peking: each note twice, a breath ahead
    strike(at-BEAT/4,hz(n or 7,1),1.4,PEK,.030,.4,.8); strike(at-BEAT/4+BEAT/2,hz(nn,1),1.4,PEK,.022,.4,.8)
    seleh=SEQ[i//4*4+3]
    if g%4==3 and not last: strike(at,hz(seleh),6,KEN,.13,-.42,.7,.008)
    if g%4==1 and g!=1: strike(at,hz(n or 7,-1),5,PUL,.13,.36,.7,.012)
    if last: strike(at,hz(5,-3) if SEQ[i]==5 else hz(6,-3),9,GONG,.50,0,.55,.03,None,1.7); strike(at,hz(6,-2),7,GONG,.16,0,.5,.02,None,1.7)
# room: a short, dark pendopo
t=np.arange(int(2.4*SR))/SR; sos=butter(2,[180,3200],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=t.size))*np.exp(-t*3.6)*np.minimum(1,t/.02) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(bus['wet'][:,c],ir[:,c])[:L+TAIL] for c in(0,1)],1)
x=bus["dry"]+.32*wet
y=x[:L].copy(); y[:TAIL]+=x[L:]                                    # what still rings at the end carries into the start
y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); out=np.concatenate([y[-PAD:],y,y[:PAD]])           # half a second each side, so the player can loop inside it
wavfile.write('gending.wav',SR,(out*32767).astype(np.int16)); print('loop %.4f s'%(L/SR),'rms %.1f dB'%(20*np.log10(np.sqrt((y**2).mean()))))
b=np.sqrt((y.mean(1)[:L//4410*4410].reshape(-1,4410)**2).mean(1)); print('loudest/softest tenth dB',round(20*np.log10(b.max()/np.percentile(b,3)),1))
