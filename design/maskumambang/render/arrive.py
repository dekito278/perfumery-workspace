# Two shots of the gold drop. fall: it breaks through the water and comes to rest where the loop (drop.py) begins.
# dive: the camera swims into it. Both use the loop's own scene, so they join it without a jump.
import sys; MODE=sys.argv[1]; A=sys.argv[2:]; sys.argv=['drop.py','x','12']
from drop import *
import bmesh
NF=72 if MODE=='fall' else 46; T0=.42
def build2(spp,w,h):
    s,at=build(spp,w,h); d=bpy.data.objects['drop']; inc=[o for o in s.objects if o.name.split('.')[0]=='i']; cm=s.camera; C0=cm.location.copy()
    if MODE=='dive':
        def f(p):
            at(.10*p); e=p*p*(3-2*p)*.5+.5*p**1.6; dist=13*(1-e)+1.32*e; c=d.location; cm.location=(c.x*e,-dist,c.z*e+.10*e); cm.rotation_euler=(Vector((c.x*e,0,c.z*e))-cm.location).to_track_quat('-Z','Y').to_euler(); cm.data.dof.focus_distance=max(.3,dist-1.05*e-.3*(1-e)); cm.data.dof.aperture_fstop=.9-.55*e
        return s,f
    G=170; X,Y=np.meshgrid(np.linspace(-7,7,G),np.linspace(-9,6,G)); wm,n,l=mat('water'); n.clear(); o_=n.new('ShaderNodeOutputMaterial'); g=n.new('ShaderNodeBsdfGlossy'); g.inputs['Color'].default_value=(1,.55,.42,1); g.inputs['Roughness'].default_value=.07; tp=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); l.new(tp.outputs[0],mx.inputs[1]); l.new(g.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o_.inputs[0])
    for o in s.objects:
        if o.name.startswith('card'): o.visible_glossy=False
    # the surface thins out with the distance instead of ending in a line
    tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); mr=n.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; mr.inputs[1].default_value=5.2; mr.inputs[2].default_value=-1.5; mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; l.new(tc.outputs['Object'],sx.inputs[0]); l.new(sx.outputs[1],mr.inputs[0]); l.new(mr.outputs[0],mu.inputs[0]); l.new(mu.outputs[0],mx.inputs[0])
    ga=n.new('ShaderNodeAttribute'); ga.attribute_name='crest'; em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,.42,.16,1); m2=n.new('ShaderNodeMath'); m2.operation='MULTIPLY'; l.new(ga.outputs['Fac'],m2.inputs[0]); l.new(mu.outputs[0],m2.inputs[1]); l.new(m2.outputs[0],em.inputs[1]); ad=n.new('ShaderNodeAddShader'); l.new(mx.outputs[0],ad.inputs[0]); l.new(em.outputs[0],ad.inputs[1]); l.new(ad.outputs[0],o_.inputs[0])
    W0=2.42; wa=mesh(s,'water',np.stack([X.ravel(),Y.ravel(),0*X.ravel()+W0],1),[(j*G+i,j*G+i+1,(j+1)*G+i+1,(j+1)*G+i) for j in range(G-1) for i in range(G-1)],wm); r=np.hypot(X-PX,Y)
    cr=wa.data.attributes.new('crest','FLOAT','POINT')
    R=np.random.default_rng(2); sv,sf=ico(3); bm=principled('b2',Base_Color=(1,.9,.8,1),Transmission_Weight=1.,IOR=1.10,Roughness=0.)[0]; bb=[(mesh(s,'w',sv*R.uniform(.02,.075),sf,bm),R.uniform(0,TAU),R.uniform(.1,.55),R.uniform(0,.5),R.uniform(.5,1.3)) for _ in range(26)]
    def f(i):
        t=i/30; at((i-NF)/150); c=d.location.copy(); q=t-T0; zt=W0+.9-7.2*(q+.12) if q<0 else None
        fall=(W0+.04-c.z)*math.exp(-3.1*max(q,0))*math.cos(1.5*max(q,0)) if q>=0 else W0-c.z+1.4+(-q)*7
        st=1+(.75*math.exp(-3.4*q)*math.cos(8.5*q) if q>=0 else .75); st=max(st,.62); sq=1/math.sqrt(st); n_=len(d.data.vertices); V=np.empty(n_*3,np.float32); d.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); tail=max(0,1-q*2.2)*.45 if q>=0 else .45
        k=np.clip(V[:,2],0,None); V=np.stack([V[:,0]*sq*(1-tail*k*.7).clip(.1),V[:,1]*sq*(1-tail*k*.7).clip(.1),V[:,2]*st*(1+tail*k*.5)],1); setv(d,V); d.location=c+Vector((0,0,fall))
        for o in inc: v=o.location-c; o.location=d.location+Vector((v.x*sq,v.y*sq,v.z*st))
        a=max(q,0); z=0*r
        for j,(am,dl) in enumerate(((.17,0),(.12,.16),(.08,.34),(.05,.55))):
            b=a-dl
            if b>0: rr=2.6*b; z+=am*np.exp(-1.5*b)*np.cos((r-rr)*7.5)*np.exp(-((r-rr)/.42)**2)
        cr.data.foreach_set('value',(np.clip(z*14,0,1)**2*1.5).ravel().astype(np.float32))
        z+=.012*np.sin(1.7*X+2.1*Y+t*2)+.010*np.sin(2.9*X-1.3*Y-t*2.6); setv(wa,np.stack([X.ravel(),Y.ravel(),(W0+z).ravel()],1)); u=float(np.clip((t-1.15)/1.0,0,1)); mu.inputs[1].default_value=1-u*u*(3-2*u); wa.hide_render=u>=1
        for o,ph,rad,dl,sp in bb:
            b=q-dl*.5; o.hide_render=b<0 or q>1.95
            if b>=0: g_=min(1,b*4)*max(0,min(1,(1.95-q)*2.5)); o.scale=(g_,)*3; o.location=(PX+rad*math.cos(ph)*(1+b*.5),rad*math.sin(ph),W0-.25-2.0*(1-math.exp(-2.6*b))*(1-dl*.6)+sp*b*.9)
    return s,f
if A[0]=='still':
    s,f=build2(10,RW*55//100,RH*55//100)
    for a in A[1:]: f(float(a) if MODE=='dive' else int(a)); out(s,os.path.abspath(f'a_{a}.png'))
else:
    s,f=build2(int(A[1]),RW,RH); D='f_'+MODE+SUF; os.makedirs(D,exist_ok=True)
    for i in range(NF):
        p=os.path.abspath(f'{D}/{i:04d}.png')
        if not os.path.exists(p): f(i if MODE=='fall' else i/(NF-1)); out(s,p)
