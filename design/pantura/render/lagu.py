# Music for Pantura's page (Dekito, 26 Dec 2026): the long road home along the north coast, a jam in the midday heat,
# dusk. An original tune written and synthesised here, no recording used, with a nod to the slow dangdut and tarling heard
# from roadside stalls on that road: a hand-drum "tak-dut", a round bass, a picked guitar on a minor scale with its raised
# seventh, and a tremolo mandolin melody that sounds like going home; a 60 s loop.
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
from scipy.io import wavfile
SR=44100; BEAT=60/64; rng=np.random.default_rng(31)
A=220.; ST={'A':0,'B':2,'C':3,'D':5,'E':7,'F':8,'G#':11}
def hz(n,o=0): return A*2**((ST[n]+12*o)/12)
N=64; L=int(N*BEAT*SR); TAIL=8*SR
dry=np.zeros((L+TAIL,2)); wet=np.zeros((L+TAIL,2))
def put(s,y,pan,send):
    s=max(0,s); n=min(len(y),L+TAIL-s); st=np.stack([y[:n]*np.cos((pan+1)*np.pi/4),y[:n]*np.sin((pan+1)*np.pi/4)],1)*1.414
    dry[s:s+n]+=st*(1-send*.4); wet[s:s+n]+=st*send
def pluck(at,f,amp,pan,dur=2.5,bright=3800,decay=.996,send=.4):
    n=int(dur*SR); p=int(SR/f); buf=rng.uniform(-1,1,p); buf=lfilter([.5,.5],[1],buf); y=np.zeros(n); y[:p]=buf
    for i in range(p,n): y[i]=decay*.5*(y[i-p]+y[i-p-1])
    y=sosfilt(butter(2,bright,'low',fs=SR,output='sos'),y)*np.minimum(1,np.arange(n)/40)
    put(int(at*SR),y*amp,pan,send)
def bass(at,f,amp,dur):
    n=int((dur+.3)*SR); t=np.arange(n)/SR; y=(np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t))*np.exp(-t/.9)*np.minimum(1,t/.01)*np.where(t>dur,np.exp(-(t-dur)/.08),1)
    put(int(at*SR),y*amp,0,.1)
def kendang(at,kind,amp):
    n=int(.6*SR); t=np.arange(n)/SR
    if kind=='dut':   f=82*(1+.55*np.clip(t/.09,0,1)); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.22)       # the low skin, bent up
    elif kind=='dang': f=70*(1+.3*np.exp(-t/.03)); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.28)
    else:
        y=np.sin(2*np.pi*np.cumsum(330*(1+.4*np.exp(-t/.01)))/SR)*np.exp(-t/.05)+sosfilt(butter(2,[1500,6000],'band',fs=SR,output='sos'),rng.normal(size=n))*np.exp(-t/.02)*.5
    put(int(at*SR),y*amp,-.1,.2)
def mandolin(at,f,dur,amp,pan=.25):
    k=0; step=.085
    while k*step<dur:
        pluck(at+k*step,f,amp*(.9 if k==0 else .55+.1*np.sin(k)),pan,dur=.6,bright=5200,decay=.995,send=.55); k+=1
# chords, two beats each: Am Am Dm E | Am F E Am, over and over
PROG=[('A','C','E'),('A','C','E'),('D','F','A'),('E','G#','B'),('A','C','E'),('F','A','C'),('E','G#','B'),('A','C','E')]
ROOT=['A','A','D','E','A','F','E','A']
for c in range(N//2):
    ch=PROG[c%8]; t0=c*2*BEAT; r=ROOT[c%8]
    bass(t0,hz(r,-2),.30,BEAT*.9); bass(t0+BEAT*1.5,hz(ch[2],-2),.18,BEAT*.4)
    for k,nn in enumerate((ch[0],ch[1],ch[2],ch[1])):
        pluck(t0+k*BEAT/2,hz(nn,-1 if k==0 else 0),.11 if k else .15,-.4+.12*k)
for i in range(0,N,2):                                                    # tak - dut, the walk of the road
    t0=i*BEAT; kendang(t0,'dang',.32); kendang(t0+BEAT*.75,'tak',.10); kendang(t0+BEAT*1.0,'tak',.07); kendang(t0+BEAT*1.5,'dut',.30)
    if i%8==6: kendang(t0+BEAT*1.75,'tak',.07)
# the mandolin tune comes in after the first phrase; beat, note, octave, length
TUNE=[(8,'E',1,1),(9,'F',1,.5),(9.5,'E',1,.5),(10,'D',1,1),(11,'C',1,1),(12,'B',0,1.5),(13.5,'C',1,.5),(14,'B',0,2),
      (16,'A',0,1),(17,'B',0,.5),(17.5,'C',1,.5),(18,'D',1,1),(19,'E',1,1),(20,'G#',0,1.5),(21.5,'B',0,.5),(22,'A',0,2),
      (24,'C',1,1),(25,'D',1,.5),(25.5,'E',1,.5),(26,'F',1,1.5),(27.5,'E',1,.5),(28,'D',1,1),(29,'C',1,1),(30,'B',0,2),
      (32,'E',1,1),(33,'D',1,.5),(33.5,'C',1,.5),(34,'B',0,1),(35,'C',1,1),(36,'A',0,4),
      (42,'A',1,1),(43,'G#',0,.5),(43.5,'A',1,.5),(44,'F',1,1.5),(45.5,'E',1,.5),(46,'D',1,2),
      (48,'C',1,1),(49,'D',1,.5),(49.5,'E',1,.5),(50,'B',0,1.5),(51.5,'C',1,.5),(52,'A',0,2),(54,'E',1,1),(55,'C',1,1),(56,'A',0,5)]
for at,n,o,d in TUNE: mandolin(at*BEAT,hz(n,o),d*BEAT*.92,.70)
tt=np.arange(int(3.0*SR))/SR; sos=butter(2,[150,6000],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(sos,rng.normal(size=tt.size))*np.exp(-tt*2.3)*np.minimum(1,tt/.03) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:L+TAIL] for c in (0,1)],1)
x=dry+.40*w; x=sosfilt(butter(2,7500,'low',fs=SR,output='sos'),x,axis=0)
y=x[:L].copy(); y[:TAIL]+=x[L:]; y-=y.mean(0); y*=.5/np.abs(y).max()
PAD=int(.5*SR); outp=np.concatenate([y[-PAD:],y,y[:PAD]])
wavfile.write('pantura.wav',SR,(outp*32767).astype(np.int16)); print('loop %.4f s'%(L/SR))
