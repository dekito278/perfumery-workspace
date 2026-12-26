from lib import *
N=int(os.environ.get('N',150)); TAU=2*math.pi
def build(spp=40,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.max_bounces=2; cam(s,(0,-13,0),(0,0,0),62,5.6,13); s.world.node_tree.nodes['Background'].inputs[0].default_value=(.5,.42,.32,1); s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
    m,p,n,l=principled('silk',Base_Color=(.90,.80,.64,1),Roughness=.36,Sheen_Weight=.5,Sheen_Roughness=.3,Sheen_Tint=(1,.95,.86,1),Specular_IOR_Level=.55,Anisotropic=.6,Subsurface_Weight=0.)
    tc=n.new('ShaderNodeTexCoord'); wv=n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=60; b=n.new('ShaderNodeBump'); b.inputs[0].default_value=.02; l.new(tc.outputs['Object'],wv.inputs[0]); l.new(wv.outputs[1],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    X=np.linspace(-8.4,8.4,440) if WIDE else np.linspace(-2.6,2.6,150); Z=np.linspace(-4.6,4.6,260); x,z=np.meshgrid(X,Z); x=x.ravel(); z=z.ravel(); U=len(X); f=[(j*U+i,j*U+i+1,(j+1)*U+i+1,(j+1)*U+i) for j in range(len(Z)-1) for i in range(U-1)]
    o=mesh(s,'silk',np.stack([x,0*x,z],1),f,m)
    if WIDE: area(s,(-13,-8,8),(0,0,0),4,6200,(1,.95,.87),6); area(s,(11,-9,-5),(0,0,0),5,1000,(1,.78,.55)); area(s,(7,-5,12),(1,0,1),3,1500,(1,.9,.76),5)
    else: area(s,(-5,-3.5,4),(0,0,0),2.2,820,(1,.95,.87),4); area(s,(5,-5,-3),(0,0,0),3,170,(1,.78,.55)); area(s,(3,-2.0,6),(0,0,1),1.2,260,(1,.9,.76),3)
    ridge=lambda a,k: 1.02-np.sqrt(np.sin(a)**2+.035)
    def at(k):
        t=TAU*k; X_=x+.42*np.sin(.75*z+t)+.22*np.sin(1.5*z-.8*x-t+1); Z_=z+.35*np.sin(.9*x+t+2)
        y=.62*ridge(.95*X_+.42*Z_+.35*np.sin(t),.8)+.30*ridge(1.7*X_-.35*Z_+1.1+.4*np.sin(t+1.3),.9)+.13*np.sin(3.1*X_+.8*Z_+t)+.05*np.sin(6.3*X_-1.1*Z_-t)+.22*np.sin(.5*Z_-t)
        setv(o,np.stack([x+.10*np.sin(1.3*z+t),-y,z],1))
    return s,at
if __name__=='__main__':
    if sys.argv[1]=='still': s,at=build(int(sys.argv[2])); at(.1); out(s,os.path.abspath('t_silk'+SUF+'.png'))
    else:
        s,at=build(int(sys.argv[2])); os.makedirs('f_silk'+SUF,exist_ok=True)
        for i in [*range(0,N,2),*range(1,N,2)]:
            p=os.path.abspath(f'f_silk{SUF}/{i:04d}.png')
            if not os.path.exists(p): at(i/N); out(s,p)
