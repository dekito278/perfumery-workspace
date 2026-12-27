# Patchouli so sexy: an old paper sea chart of Sumatra and Java (Natural Earth 1:10m land, public domain), drawn in ink,
# no words on it. Writes map_col.png (colour) and map_h.png (height: land a little raised, paper creases).
import json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
LON0,LON1,LAT0,LAT1=93.,117.,7.,-10.; W=4096; H=int(W*(LAT0-LAT1)/(LON1-LON0))
def px(lon,lat): return ((lon-LON0)/(LON1-LON0)*W,(LAT0-lat)/(LAT0-LAT1)*H)
R=np.random.default_rng(3)
rings=json.load(open('archi.json'))
m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
for r in rings: d.polygon([px(*c) for c in r],fill=255)
land=np.asarray(m).astype(float)/255
def noise(s,oct_=5):
    a=np.zeros((H,W))
    for o in range(oct_):
        f=2**o; g=R.normal(size=(int(H/s*f)+2,int(W/s*f)+2)); a+=np.asarray(Image.fromarray(g.astype(np.float32)).resize((W,H),Image.BICUBIC))/f
    return a
n1=noise(900); n2=noise(140,3)
# paper: warm parchment, stained, darker and burnt towards the edges
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
edge=np.minimum.reduce([X,1-X,Y,1-Y]); burn=np.clip(1-edge/.07,0,1)**2
paper=np.array([.86,.75,.55])[None,None]*(1+.05*n1[...,None]+.02*n2[...,None])
paper=paper*(1-.45*burn[...,None])*np.array([1,.97,.93])
# water: lines following the coast, fading out to sea
dw=distance_transform_edt(1-land); dl=distance_transform_edt(land)
hach=((np.sin(dw/9*np.pi)**2>.92)&(dw<70)&(dw>3)).astype(float)*np.clip(1-dw/75,0,1)
ink=np.array([.20,.12,.06])
col=paper.copy()
# land: a little warmer and darker, stippled
col=col*(1-.10*land[...,None])+land[...,None]*np.array([.06,.02,-.02])*1
stip=(R.random((H,W))<.035*np.clip(1-dl/60,0,1)+.006)*land
col=col*(1-.35*gaussian_filter(stip.astype(float),.7)[...,None])
# graticule every 2 degrees, faint
gr=np.zeros((H,W))
for lon in np.arange(94,117,2): x=int(px(lon,0)[0]); gr[:,max(0,x-1):x+2]=1
for lat in np.arange(-10,8,2): y=int(px(0,lat)[1]); gr[max(0,y-1):y+2,:]=1
gr=gaussian_filter(gr,.8)*(1-land)*.25
# a wind rose in the Indian Ocean with its rhumb lines
rose=Image.new('L',(W,H),0); rd=ImageDraw.Draw(rose); cx,cy=px(97.2,-6.6); Rr=330
for k in range(32):
    a=k*np.pi/16; rd.line([(cx,cy),(cx+np.cos(a)*W*1.5,cy+np.sin(a)*W*1.5)],fill=60 if k%2 else 110,width=2)
for k in range(16):
    a=k*np.pi/8; L=Rr*(1 if k%4==0 else (.62 if k%2==0 else .42)); w=.16 if k%4==0 else .2
    p=[(cx+np.cos(a)*L,cy+np.sin(a)*L),(cx+np.cos(a+np.pi/2)*Rr*w*.35,cy+np.sin(a+np.pi/2)*Rr*w*.35),(cx,cy),(cx+np.cos(a-np.pi/2)*Rr*w*.35,cy+np.sin(a-np.pi/2)*Rr*w*.35)]
    rd.polygon(p,outline=255,fill=255 if k%2==0 else 170)
rd.ellipse([cx-Rr*.18,cy-Rr*.18,cx+Rr*.18,cy+Rr*.18],outline=255,width=5); rd.ellipse([cx-Rr*1.08,cy-Rr*1.08,cx+Rr*1.08,cy+Rr*1.08],outline=200,width=4)
ro=np.asarray(rose).astype(float)/255*(1-land)
# coast in ink, a fine double line
coast=((dl>0)&(dl<3.2)).astype(float)+.5*((dw>7)&(dw<9)).astype(float)
inkk=np.clip(.85*coast+.55*hach+gr+.55*ro,0,1)
inkk=gaussian_filter(inkk,.6)*(.8+.2*np.clip(n2,-1,1)[...])
col=col*(1-inkk[...,None])+ink*inkk[...,None]*.9
# a frame line round the chart
fr=np.zeros((H,W)); b=70; fr[b:b+5,b:W-b]=1; fr[H-b-5:H-b,b:W-b]=1; fr[b:H-b,b:b+5]=1; fr[b:H-b,W-b-5:W-b]=1
fr=gaussian_filter(fr,.7); col=col*(1-.8*fr[...,None])+ink*.8*fr[...,None]
# creases where the chart was folded: a lighter ridge with a dark side
cr=np.zeros((H,W))
for x0 in (W/3,2*W/3): cr+=np.exp(-((xx-x0)/6)**2)
cr+=np.exp(-((yy-H/2)/6)**2)
col=col*(1-.10*cr[...,None]); col=np.clip(col,0,1)
Image.fromarray((col*255).astype(np.uint8)).save('map_col.png')
h=gaussian_filter(land,10)*.7+gaussian_filter(land*np.clip(dl/120,0,1),25)*.6+.03*n2-.6*cr*0+.25*gaussian_filter(cr,3)
h=(h-h.min())/(h.max()-h.min())
Image.fromarray((h*65535).astype(np.uint16)).save('map_h.png')
Image.fromarray((col*255).astype(np.uint8)).resize((1024,int(1024*H/W))).save('map_prev.png')
print(W,H,'aceh',px(95.32,5.55),'java',px(108.3,-7.2))
