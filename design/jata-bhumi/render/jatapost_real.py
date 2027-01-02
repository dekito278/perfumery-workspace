# Jata Bhumi, post for the realistic re-render (jata_real.py): the shared photographic finish (realkit/finish.py), the sun
# shower Dekito asked for (rain on a bright sky: streaks, rings on the water, drops on the lens, a faint rainbow as it
# passes), then the cream and the bottle from his own photo (../bottle_jata.png; nothing of the bottle is drawn).
#   python jatapost_real.py run [procs] | look i i …      WIDE=1 for the laptop pictures
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'realkit'))
from finish import *
from PIL import ImageDraw, ImageFilter
P = Post('jata', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bottle_jata.png'))
WIDE, W, H, xx, yy, Y = P.WIDE, P.W, P.H, P.xx, P.yy, P.Y; SIZE = (W, H)
R=np.random.default_rng(11); NS=700 if WIDE else 520
STREAK=np.c_[R.uniform(0,1,NS),R.uniform(0,1,NS),R.uniform(.6,1.4,NS),R.uniform(.3,1,NS)]       # x, y phase, speed, brightness
RING=np.c_[R.uniform(0,1,300),R.uniform(0,1,300),R.uniform(0,30,300)]                                # x, depth, birth
DROP=np.c_[R.uniform(0,1,14),R.uniform(0,1,14),R.uniform(.012,.03,14),R.uniform(0,200,14)]           # lens drops: x, y, size, birth

def horizon(x):
    """Where the sea meets the sky in this picture: the row where brightness jumps."""
    g=gaussian_filter(x.mean(2),3); col=g[:, W//3:2*W//3].mean(1); d=np.diff(col)
    return int(np.argmin(d[int(H*.1):int(H*.9)])+H*.1)

def rain(x,i,amt):
    if amt<=0: return x
    im=Image.new('L',SIZE,0); dr=ImageDraw.Draw(im); L=H*.06
    for sx,sy,sp,b in STREAK:
        yv=((sy+i*.11*sp)%1.2-.1)*H; xv=(sx+.04*yv/H)*W
        dr.line([(xv,yv),(xv+L*.18*sp,yv+L*sp)],fill=int(150*b*amt),width=1)
    a=np.asarray(im.filter(ImageFilter.GaussianBlur(1.0))).astype(float)[...,None]/255     # soft, as rain is on a photograph
    x=x*(1-.06*amt)+a*.26*np.array([.95,.98,1])
    hz=horizon(x)
    if hz<H*.92:                                                                          # rings on the water below the horizon
        im=Image.new('L',SIZE,0); dr=ImageDraw.Draw(im)
        for rx,dz,bt in RING:
            age=(i-bt)%30/30.; yv=hz+(H-hz)*dz**1.6; s=(4+40*dz**1.6)*(H/1172)*(.3+age*1.4)
            dr.ellipse([rx*W-s,yv-s*.22,rx*W+s,yv+s*.22],outline=int(120*(1-age)*amt),width=1)
        x=x+np.asarray(im.filter(ImageFilter.GaussianBlur(.5))).astype(float)[...,None]/255*.45
    for dx,dy,ds,bt in DROP:                                                              # a few drops on the lens, sliding down
        if not (bt<i*1.6 and i>60): continue
        cx,cy=dx*W,(dy+(i-60)*.002)*H; r=ds*H
        m=np.exp(-((xx-cx)**2+(yy-cy)**2*.7)/(r*r)); x=x*(1-.25*m[...,None]*amt)+gaussian_filter(x,(6,6,0))*(.25*m[...,None]*amt)+.10*m[...,None]*amt
    return x

def rainbow(x,amt):
    if amt<=0: return x
    cx,cy=(.75 if WIDE else .85)*W,.72*H; r=np.hypot(xx-cx,yy-cy)/H; R0=.58 if WIDE else .55
    band=(r-R0)/.045; cols=np.stack([np.exp(-(band-k)**2*3) for k in (1,.5,0,-.5,-1)],-1)
    rgb=cols@np.array([[1,.2,.2],[1,.7,.1],[.4,1,.3],[.2,.5,1],[.5,.2,.9]]); fade=sst(.75,.2,Y)[...,None]
    return x+rgb*.12*amt*fade

def frame(i):
    p = P.p(i); x = P.load(i)
    x = P.look(x, contrast=1.08, gamma=1.04, bloom=.45, vig=.24)
    amt = float(sst(.30, .42, p) * (1 - sst(.74, .86, p)))
    x = rain(x, i, amt); x = rainbow(x, float(sst(.62, .76, p) * (1 - sst(.86, .96, p))))
    return P.end(x, i)

if __name__ == '__main__': P.main(frame)
