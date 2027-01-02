"""The rider of Sword Isles, after the cavalry sheet: a visored knight on a sturdy bay with a pale mane, both under one cloth of the kingdom's colour.
The horse is one volume, blended from muscles and bones, then cut into a surface. The cloth is draped: every thread falls from the widest place above it."""
import sys; sys.path.insert(0,'/home/claude/blend'); import lib; lib.DET=.42; lib.STEPK[0]=1.6
from helms import *
import model
from skimage import measure
COAT,MANE,HOOF=17,18,19
np.random.seed(4); random.seed(4)
SHIFT=Vector((0,.58,-.02)) # from the standing man to the saddle
JOINTS=dict(hips=0,chest=1,head=2,uaL=3,faL=4,uaR=5,faR=6,haL=7,haR=8,lance=9,barrel=10,pelvis=11,neck1=12,neck2=13,hhead=14,FL=15,FR=18,HL=21,HR=25,tail1=29,tail2=30)
# ---------- the shape of the horse
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
TK=np.array([[-1.0,1.30,1.10,.07],[-.92,1.385,1.0,.19],[-.78,1.455,.88,.268],[-.58,1.485,.80,.298],[-.36,1.455,.79,.285],[-.15,1.405,.745,.283],[.05,1.39,.72,.292],[.24,1.415,.715,.29],[.4,1.465,.735,.268],[.56,1.44,.79,.248],[.7,1.37,.87,.218],[.81,1.26,.97,.16],[.87,1.2,1.05,.07]])
from scipy.interpolate import PchipInterpolator as PI
TF=[PI(TK[:,0],TK[:,i]) for i in(1,2,3)]
def trunk(x,y,z):
    q=np.clip(z,-1.0,.87); t,b,w=(f(q) for f in TF); c=b+(t-b)*.52; h=np.where(y>c,t-c,c-b); r=(np.abs(x/w)**2.2+np.abs((y-c)/h)**2.2)**(1/2.2); d=(r-1)*np.minimum(w,h)*.85; return np.hypot(np.maximum(d,0),z-q)+np.minimum(d,0)
def rc(a,b,ra,rb,sx=1.):
    a,b=np.array(a,float),np.array(b,float)
    def f(x,y,z):
        px,py,pz=(x-a[0]),y-a[1],z-a[2]; e=b-a; L=max((e**2).sum(),1e-9); t=np.clip((px*e[0]+py*e[1]+pz*e[2])/L,0,1); return np.sqrt(((px-t*e[0])/sx)**2+(py-t*e[1])**2+(pz-t*e[2])**2)*(.5+.5*sx if sx<1 else 1)-(ra+(rb-ra)*t)*(.5+.5*sx if sx<1 else 1)
    return f
def el(c,r):
    def f(x,y,z): k=np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2); return (k-1)*min(r)
    return f
NECK=[(rc((0,1.17,.54),(0,1.44,.75),.30,.25,.66),12),(rc((0,1.44,.75),(0,1.70,.90),.25,.195,.62),12),(rc((0,1.70,.90),(0,1.93,1.03),.195,.148,.64),13),(el((0,1.13,.68),(.21,.23,.20)),10)]
HEAD=[(rc((0,1.94,1.06),(0,1.90,1.14),.128,.122,.74),14),(rc((0,1.80,1.12),(0,1.73,1.19),.135,.108,.6),14),(rc((0,1.90,1.16),(0,1.61,1.385),.102,.074,.76),14),(rc((0,1.60,1.385),(0,1.55,1.415),.080,.073,.86),14),(rc((0,1.64,1.27),(0,1.535,1.37),.056,.046,.8),14)]
SH=[(el((.165,1.07,.5),(.105,.27,.175)),10)]; HA=[(el((.165,1.13,-.60),(.128,.30,.255)),11)]
FLEG=[(rc((.17,1.0,.46),(.155,.80,.44),.128,.094),15),(rc((.155,.80,.44),(.148,.52,.452),.094,.06),15),(rc((.148,.53,.46),(.148,.475,.46),.067,.062),16),(rc((.148,.47,.452),(.148,.22,.45),.052,.045),16),(rc((.148,.185,.45),(.148,.17,.455),.056,.056),17),(rc((.148,.17,.455),(.148,.07,.49),.05,.058),17)]
HLEG=[(rc((.175,1.06,-.54),(.17,.87,-.43),.17,.125),21),(rc((.17,.86,-.42),(.148,.60,-.70),.12,.062),22),(rc((.148,.56,-.735),(.148,.60,-.765),.062,.042),23),(rc((.148,.56,-.735),(.148,.24,-.71),.058,.047),23),(rc((.148,.19,-.71),(.148,.175,-.70),.057,.056),24),(rc((.148,.175,-.70),(.148,.07,-.66),.051,.059),24)]
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def body(x,y,z,neck=True,legs=True,head=True):
    ax=np.abs(x); d=trunk(x,y,z)
    for f,_ in SH+HA: d=smin(d,f(ax,y,z),.09)
    if legs:
        for f,_ in FLEG+HLEG: d=smin(d,f(ax,y,z),.035)
    if neck:
        for f,_ in NECK: d=smin(d,f(x,y,z),.075)
    if head:
        h=None
        for f,_ in HEAD: v=f(x,y,z); h=v if h is None else smin(h,v,.05)
        for c,r in(((.054,1.605,1.447),.022),((.0,1.54,1.47),.012)): h=-smin(-h,np.sqrt((ax-c[0])**2+(y-c[1])**2+(z-c[2])**2)-r,.018)     # nostrils, the line of the mouth
        h=smin(h,np.sqrt((ax-.084)**2+(y-1.888)**2+(z-1.157)**2)-.037,.03); d=smin(d,h,.05) # brow
    return d
def surface(f,lo,hi,s):
    n=[int(round((b-a)/s))+1 for a,b in zip(lo,hi)]; g=[lo[i]+np.arange(n[i])*s for i in range(3)]; X,Y,Z=np.meshgrid(*g,indexing='ij'); D=f(X,Y,Z); V,F,_,_=measure.marching_cubes(D,0,spacing=(s,)*3); V+=np.array(lo); return V,F
def grad(f,P,e=.004): o=[]; [o.append(f(*(P+np.eye(3)[i]*e).T)-f(*(P-np.eye(3)[i]*e).T)) for i in range(3)]; g=np.stack(o,1); return g/np.linalg.norm(g,axis=1,keepdims=True).clip(1e-9)
def weights(V): # which bone, from how near the bones are
    x,y,z=V.T; ax=np.abs(x); L=[(f(x,y,z),np.full(len(V),j)) for f,j in NECK+HEAD]; r=x<0
    L+=[(f(ax,y,z),np.where(r,j+3,j)) for f,j in FLEG]+[(f(ax,y,z),np.where(r,j+4,j)) for f,j in HLEG]
    t=trunk(x,y,z); bk=sm(-.2,-.5,z); L+=[(t-.012+.3*(bk<=.02)*0+(1-bk)*0,np.where(bk>.5,11,10))]+[(f(ax,y,z),np.full(len(V),j)) for f,j in SH+HA]
    W=np.zeros((len(V),31)); 
    for d,j in L: np.maximum.at(W,(np.arange(len(V)),j.astype(int)),np.exp(-np.clip(d+.03,0,9)/.034))
    m=np.maximum(W[:,10],W[:,11]); W[:,10]=m*(1-bk); W[:,11]=m*bk
    # the legs hang from the trunk, softly
    o=np.argsort(-W,1)[:,:2]; a=W[np.arange(len(V)),o[:,0]]; b=W[np.arange(len(V)),o[:,1]]; k=b/(a+b); k=np.where(k<.06,0,k); return [(int(o[i,0]),int(o[i,1]),float(k[i])) for i in range(len(V))]
def smartuv(V,F): # flat pieces for the picture, in metres
    me=bpy.data.meshes.new('h'); me.from_pydata([tuple(p) for p in V],[],[tuple(int(i) for i in f) for f in F]); ob=bpy.data.objects.new('h',me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    m=ob.modifiers.new('d','DECIMATE'); m.ratio=smartuv.n/len(F); bpy.ops.object.modifier_apply(modifier='d'); me=ob.data; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=0,area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT'); uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); P=np.array([v.co[:] for v in me.vertices]); Fs=[tuple(p.vertices) for p in me.polygons]; lp=[list(p.loop_indices) for p in me.polygons]
    A=sum(p.area for p in me.polygons); B9=sum(abs((lambda a,b:a[0]*b[1]-a[1]*b[0])(uv[l[1]]-uv[l[0]],uv[l[2]]-uv[l[0]]))/2 for l in lp); k=math.sqrt(A/B9)*.72; U=[[tuple(uv[i]*k) for i in l] for l in lp]; bpy.data.objects.remove(ob); print('horse',len(Fs),'tris, uv scale',round(k,2),flush=True); return P,Fs,U
smartuv.n=15000
def ray(f,O,D,far,n=60): # the last place where a ray leaves the body
    t=np.linspace(0,far,n); P=np.array(O)[None]+np.array(D)[None]*t[:,None]; v=f(*P.T); i=np.where(v<0)[0]
    if not len(i): return 0.
    i=i[-1]; 
    if i==n-1: return far
    a,b=t[i],t[i+1]
    for _ in range(12):
        m=(a+b)/2; p=np.array(O)+np.array(D)*m; a,b=(m,b) if f(*p[:,None])[0]<0 else (a,m)
    return a
def oriented(P,F,U,ctr): # faces look away from ctr(point)
    o=[];u=[]
    for f,c in zip(F,U):
        a,b,d=(Vector(P[i]) for i in f[:3]); n=(b-a).cross(d-a); m=sum((Vector(P[i]) for i in f),Vector())/len(f); s=n.dot(m-Vector(ctr(m)))>=0; o.append(f if s else f[::-1]); u.append(c if s else c[::-1])
    return o,u
def horse(t,x):
    V,F=surface(body,(-.44,.055,-1.12),(.44,2.12,1.53),.0125); P,F,U=smartuv(V,F); V=P; F,U=(lambda g:g)( (F,U) ); G=grad(body,V)
    a,b,c=(V[np.array([f[i] for f in F])] for i in range(3)); n=np.cross(b-a,c-a); fl=(n*G[np.array([f[0] for f in F])]).sum(1)<0; F=[f[::-1] if q else f for f,q in zip(F,fl)]; U=[u[::-1] if q else u for u,q in zip(U,fl)]
    y,z=V[:,1],V[:,2]; ax=np.abs(V[:,0]); low=1-sm(.3,.62,y); ton=1.02-.34*low+.85*(1-sm(.10,.27,y))+.12*sm(1.1,1.5,y)-.42*sm(1.36,1.43,z)*(y<1.75)-.2*np.exp(-((ax-.078)**2+(y-1.885)**2+(z-1.165)**2)/.0016)+.05*np.sin(V[:,0]*23+z*17+y*9)
    blaze=np.exp(-(V[:,0]/.026)**4)*sm(1.60,1.66,y)*(1-sm(1.9,1.96,y))*(z>1.14)*(G[:,2]>.35); ton=ton+1.15*blaze
    t.add([tuple(p) for p in V],F,COAT,lambda *p:W9[i9.__next__()],tone=[float(k) for k in ton].__getitem__ if 0 else (lambda it:lambda p:next(it))(iter([float(k) for k in ton])),uv=U,nrm=[tuple(g) for g in G]) if 0 else None
    w=weights(V); it=iter(w); it2=iter(ton); t.add([tuple(map(float,p)) for p in V],F,COAT,lambda a,b,c:next(it),tone=lambda p:float(next(it2)),uv=U,nrm=[tuple(map(float,g)) for g in G])
    for s in(-1,1):
        o3,o4=(0,0) if s>0 else (3,4)
        for zc,j in((.505,17+o3),(-.648,24+o4)): t.put(tf(loft([[-.001,.076,.083],[.012,.077,.085],[.068,.060,.064,0,-.012],[.085,.052,.056,0,-.016]],14,caps=(1,1)),XF(s*.148,0,zc)),HOOF,j)
        # eyes, ears
        t.put(tf(sphere(1,12,8),XF(s*.0935,1.872,1.170,0,0,0,.019,.023,.025)),PUPIL,14); t.put(tf(sphere(1,8,6),XF(s*.1065,1.881,1.178,0,0,0,.006,.006,.006)),EYE,14)
        R=[(0,.030,.026),(.035,.037,.03),(.085,.034,.02),(.13,.018,.011),(.158,.002,.002)]; M=XF(s*.066,1.995,1.05,-.28,s*.5,-s*.2,1.12); t.put(tf(loft([[h,a,b,0,0] for h,a,b in R],12,caps=(1,0)),M),COAT,14,tone=.95); t.put(tf(loft([[h*.92+.012,a*.62,b*.35,0,b*.8] for h,a,b in R],8),M),COAT,14,tone=.42)
        for zc,j in((.448,17+o3),(-.705,24+o4)): # long hair over the hooves
            for i in range(9): a=(i/9)*TAU; T9=tuft(Vector((s*.148+math.sin(a)*.05,.185,zc+math.cos(a)*.052)),Vector((math.sin(a)*.42,-1,math.cos(a)*.42)).normalized(),Vector((math.sin(a),.3,math.cos(a))).normalized(),.155,.066,.02,0); loose(t,T9,MANE,j,.92)
    mane(t); tail(t); tack(t,x)
def crest_at(k): # along the top of the neck, k from withers to poll
    c=[Vector((0,1.45,.50)),Vector((0,1.62,.68)),Vector((0,1.80,.79)),Vector((0,1.96,.90)),Vector((0,2.04,1.01)),Vector((0,2.035,1.09))]; q=k*(len(c)-1); i=min(int(q),len(c)-2); f=q-i; a,b,d,e=c[max(0,i-1)],c[i],c[i+1],c[min(len(c)-1,i+2)]; p=.5*((2*b)+(d-a)*f+(2*a-5*b+4*d-e)*f*f+(3*b-a-3*d+e)*f**3); h=ray(lambda *q:body(*q),(0,p.y-.2,p.z+.06),(0,.95,-.3),.45); return Vector((0,p.y-.2+.95*h,p.z+.06-.3*h))
def mane(t): # thick locks, most of them falling to the right, a few to the left
    jn=lambda a,b,c:(12,13,clamp((b-1.45)/.35)) if c<.98 else (13,14,clamp((c-.98)/.08))
    # a thick combed sheet under the locks, down the right side of the neck and a little over the left
    n=16; P=[];U=[]; cs=[(.10,-1),(.05,-1),(.0,0),(.05,1),(.12,1),(.19,1),(.26,1)]
    for i in range(n+1):
        k=i/n; p=crest_at(k); p2=crest_at(min(1,k+.02)); p1=crest_at(max(0,k-.02)); tg=(p2-p1).normalized(); dn=Vector((0,-tg.z,tg.y)).normalized(); dn=dn if dn.y<0 else -dn; L=1.05-.35*abs(k-.45)
        for q,(h,sd) in enumerate(cs):
            if sd==0: P.append(tuple(p-dn*.028)); U.append((k*.8,0)); continue
            c=p+dn*h*L*(1+.12*math.sin(i*2.1)*(q in(0,6))); rr=ray(body,(0,c.y,c.z),(-sd,0,0),.4); P.append((-sd*(rr+.026*(1-h*2.2)+.006),c.y,c.z)); U.append((k*.8,-h*sd))
    m=len(cs); F=[(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(n) for j in range(m-1)]; F,u=oriented(P,F,[[U[i] for i in f] for f in F],lambda q:(0,q[1]-.12,q[2]+.05)); t.add(P,F,MANE,jn,tone=lambda p:.74+.12*math.sin(p[2]*70+p[1]*40),uv=u)
    for r in range(4):
        for i in range(22):
            k=(i+.27*r)/22; p=crest_at(min(1,k)); s=1 if (i*7+r*3)%7==0 else -1; L=.27+.07*math.sin(k*3)+.025*math.sin(i*2.3); h=.0 if r<2 else .07; c=p+Vector((0,-h,h*.6)); rr=ray(body,(0,c.y,c.z),(s,0,0),.4) if h else .012; d=Vector((s*(.34-.05*r),-.92,.10+.1*math.sin(i*1.3+r))).normalized(); T9=tuft(Vector((s*(rr+.018),c.y+.012,c.z)),d,Vector((s,.35,-.1)).normalized(),L*(1.05-.1*r)*(1 if s<0 else .6),.085,.03,.05*math.sin(i*1.9)); loose(t,T9,MANE,jn,.9+.07*r+.08*math.sin(i*3.1))
    for i in range(7): a=(i-3)*.2; T9=tuft(Vector((a*.10,2.03,1.09)),Vector((a*.6,-.75,.66)).normalized(),Vector((a*.3,.6,.75)).normalized(),.2-.02*abs(i-3),.06,.03,a*.1); loose(t,T9,MANE,14,.95+.05*math.sin(i*2.))
def tail(t):
    C9=[Vector((0,1.345,-.95)),Vector((0,1.33,-1.06)),Vector((0,1.2,-1.14)),Vector((0,.95,-1.17)),Vector((0,.66,-1.15)),Vector((0,.42,-1.11))]; j=lambda a,b,c:(29,30,clamp((1.15-b)/.45)); RR=[.045,.06,.082,.092,.07,.012]; t.put(tube([tuple(p) for p in C9],RR,10),MANE,j,tone=.62)
    for r in range(4):
        for i in range(12): a=(i+.5*(r%2))/12*TAU; q=C9[min(r,3)] if r else C9[0].lerp(C9[1],.55); e=C9[min(r+1,5)] if r else C9[2]; rr=RR[min(r,3)]*(.7 if r else .55); p=q+Vector((math.sin(a)*rr,.012*(r==0),math.cos(a)*rr*.7)); d=((e-q).normalized()+Vector((math.sin(a)*.22,-.1,math.cos(a)*.16))).normalized(); T9=tuft(p,d,Vector((math.sin(a),.2,math.cos(a)-.3)).normalized(),.40+.05*math.sin(i*2.7),.085,.03,.04*math.sin(i*1.7)); loose(t,T9,MANE,j,.8+.06*r+.08*math.sin(i*2.2))
def around(O,ax,up,off,n=22,f=None,a0=0.,a1=TAU,far=.32): # a strap laid round the body in a plane
    ax=Vector(ax).normalized(); up=Vector(up); up=(up-ax*up.dot(ax)).normalized(); sd=up.cross(ax); o=[]
    for i in range(n if a1-a0>TAU-.01 else n+1): a=a0+(a1-a0)*i/n; d=up*math.cos(a)+sd*math.sin(a); r=ray(f or body,O,tuple(d),far)+off; o.append(tuple(Vector(O)+d*r))
    return o
def tack(t,x): # bridle, bit, reins
    fc=Vector((0,-.27,.215)).normalized(); nose=(0,1.69,1.305); t.put(tube(around(nose,fc,(0,1,1),.006,20),.0125,6,closed=True,flat=.6),LEATHER2,14); t.put(tube(around((0,1.86,1.15),(0,-.75,.66),(0,1,1),.007,20,far=.24),.012,6,closed=True,flat=.6),LEATHER2,14)
    for s in(-1,1):
        on=lambda y,z:(lambda r:(s*(r+.007),y,z))(ray(body,(0,y,z),(s,0,0),.24)); P=[on(1.67,1.285),on(1.74,1.245),on(1.81,1.19),on(1.90,1.11),on(1.96,1.055)]; t.put(tube(P,.011,6,flat=.6),LEATHER2,14); b=Vector(on(1.592,1.345)); t.put(tube([b,Vector(on(1.67,1.285))],.009,5),LEATHER2,14); t.put(tf(tube([(math.sin(a)*.026,math.cos(a)*.026,0) for a in[i/14*TAU for i in range(14)]],.0065,6,closed=True),XF(b.x+s*.006,b.y,b.z,0,math.pi/2,0)),TRIM,14)
        for q in(P[0],P[2],P[4]): t.put(tf(sphere(.0155,10,6),XF(*q,0,0,0,.6,1,1)),TRIM,14)
        # the reins: one end at the bit, the other in his left hand. Both ends pull, the middle follows
        h=Vector((.325,1.45,-.0)); m=14; pts=[]; 
        for i in range(m+1): k=i/m; pts.append(b.lerp(h+Vector((s*.012,0,0)),k))
        rn=tube([tuple(p) for p in pts],.0085,5,flat=.55); it=[(p-b).dot(h-b)/(h-b).length_squared for p in map(Vector,rn[0])]; w=iter(it); t.put(rn,LEATHER2,lambda a,b9,c:(14,7,clamp(next(w))))
    p=around((0,1.90,1.16),(0,-.75,.66),(0,1,1),.004,1,a0=0,a1=.001)[0]; M=XF(p[0],p[1]-.03,p[2]+.02,math.pi/2-.88); t.put(tf(lathe([(.034,-.008),(.034,.005),(.024,.010),(.017,.007),(.011,.015),(0,.018)],16),M),TRIM,14)
# ---------- the cloth
trk=lambda x,y,z:np.minimum(body(x,y,z,neck=False,legs=False,head=False),np.minimum(np.minimum(FLEG[0][0](np.abs(x),y,z),HLEG[0][0](np.abs(x),y,z)),smin(trunk(x,y,z),NECK[3][0](x,y,z),.075)))-.004
class Drape: # u runs round from his left edge to his right, v from the back bone down to the hem
    def __init__(s,edge,cen,sgn,hem,nu=54,off=.02,seed=1):
        s.e,s.c,s.g=edge,cen,sgn; L=abs(cen-edge); Rr=.40; tot=2*L+math.pi*Rr; s.nu=nu; s.tot=tot; s.hem=hem; yc=1.05; phi=[0,.16,.34,.55,.78,1.02,1.28,math.pi/2]; s.rows=[]; ys=[1-.0]+[0]*0
        dn=[.98,.9,.82,.74,.67,hem]; s.v=[]; P=[]
        for i in range(nu+1):
            u=i/nu*tot
            if u<L: O=(0,yc,edge+sgn*u); D=(1,0,0)
            elif u>L+math.pi*Rr: O=(0,yc,edge+sgn*(tot-u)); D=(-1,0,0)
            else: a=(u-L)/Rr; O=(0,yc,cen); D=(math.cos(a),0,sgn*math.sin(a))
            col=[]; mx=0; fold=math.sin(u*17+seed)*.55+math.sin(u*31+seed*2)*.45
            for f in phi: r=ray(trk,O,(D[0]*math.sin(f),math.cos(f),D[2]*math.sin(f)),.75)+off; h=r*math.sin(f); mx=max(mx,h); col.append((mx if f>.7 else h,yc+r*math.cos(f)))
            for y in dn: r=ray(trk,(0,y,O[2]),D,.75)+off if y>.74 else 0; mx=max(mx,r); k=(1-y)/(1-hem); col.append((mx+.045*max(0,k)**1.5+.024*fold*max(0,k),y+.012*fold*(y==hem)))
            P.append([(O[0]+D[0]*r,y,O[2]+D[2]*r) for r,y in col])
        s.P=np.array(P); d=np.linalg.norm(np.diff(s.P,axis=1),axis=2).mean(0); s.vv=np.concatenate([[0],np.cumsum(d)]); du=np.linalg.norm(np.diff(s.P[:,9],axis=0),axis=1); s.uu=np.concatenate([[0],np.cumsum(du)])
    def __call__(s,a,b,h=0): # a: 0..1 round, b: height in metres
        q=clamp(a)*s.nu; i=min(int(q),s.nu-1); f=q-i; c=s.P[i]*(1-f)+s.P[i+1]*f; ys=c[:,1]; k=np.searchsorted(-ys,-b); k=min(max(k,1),len(ys)-1); g=(b-ys[k-1])/(ys[k]-ys[k-1]-1e-9); p=c[k-1]+(c[k]-c[k-1])*clamp(g); 
        if h: 
            e=.01; A=Vector(s(a+e,b))-Vector(s(a-e,b)); B9=Vector(s(a,b+.02))-Vector(s(a,b-.02)); n=A.cross(B9); n.normalize(); o=Vector((p[0],0,p[2]-s.c)); n=n if n.dot(o)>0 else -n; p=np.array(p)+np.array(n)*h
        return tuple(p)
def clothw(front):
    a,b=(15,18) if front else (21,25); zc=.46 if front else -.55; base=10 if front else 11
    def w(x,y,z): k=clamp((1.02-y)/.42)*.62*math.exp(-((z-zc)/.26)**2)*clamp((abs(x)-.08)/.12); return (base,a if x>0 else b,k)
    return w
def cloth(t,x,mark):
    for D,front in((Drape(.10,.47,1,.60,seed=1),True),(Drape(-.24,-.60,-1,.58,seed=4),False)):
        w=clothw(front); n,m=D.P.shape[0]-1,D.P.shape[1]; P=[tuple(q) for q in D.P.reshape(-1,3)]; F=[];U=[]
        for i in range(n):
            for j in range(m-1): a=i*m+j; F.append((a,a+1,a+m+1,a+m)); U.append([(D.uu[i],-D.vv[j]),(D.uu[i],-D.vv[j+1]),(D.uu[i+1],-D.vv[j+1]),(D.uu[i+1],-D.vv[j])])
        ctr=lambda q,c=D.c:(0,min(q[1],1.02),c if abs(q[2])>abs(c) else q[2]); F,U=oriented(P,F,U,ctr); st=[clamp((.98-p[1])/.4)**1.4*.34 for p in P]; fo=lambda p:.86+.1*math.sin(p[0]*21+p[2]*19)*smooth(1.1,.7,p[1])-.10*smooth(.8,.58,p[1]); t.add(P,F,CLOTH,w,tone=fo,uv=U,stria=st)
        P2=[]; [P2.append(tuple(Vector(p)-(Vector(p)-Vector(ctr(p))).normalized()*(.010+.018*smooth(.95,.7,p[1])))) for p in P]; t.add(P2,[f[::-1] for f in F],CLOTH2,w,tone=.62,uv=[u[::-1] for u in U],stria=st)
        # a broad gold hem, a thin line above it, and gold up both open edges
        def strip(line,wd,h,tone=1.): # line: list of (a,b), wd: height of the band
            P=[];F=[];U=[];L=0
            for i,(a,b) in enumerate(line): 
                for q,hh in((0,-.002),(.001,h),(1,h),(1.001,-.002)): P.append(D(a,b+wd*q,hh))
                if i: L+=(Vector(P[-4])-Vector(P[-8])).length
                U.append(L)
            for i in range(len(line)-1):
                for q in range(3): a=i*4+q; F.append((a,a+1,a+5,a+4)); U0=[0,.004,wd,wd+.004]; F_=[(U[i],U0[q]),(U[i],U0[q+1]),(U[i+1],U0[q+1]),(U[i+1],U0[q])]; UV.append(F_)
            return P,F
        UV=[]; sb=[clamp((.98-D.hem)/.4)**1.4*.34]; N=60; P3,F3=strip([(i/N,D.hem) for i in range(N+1)],.052,.011); F3,u3=oriented(P3,F3,UV,ctr); t.add(P3,F3,TRIM,w,tone=.95,uv=u3,stria=sb*len(P3))
        UV=[]; P3,F3=strip([(i/N,D.hem+.072) for i in range(N+1)],.013,.010); F3,u3=oriented(P3,F3,UV,ctr); t.add(P3,F3,TRIM,w,tone=.95,uv=u3,stria=sb*len(P3))
        for e in(0,1): # the edges by the saddle
            c=D.P[0 if e==0 else -1]; pts=[tuple(q) for q in c]; t.add(*tube(pts,.013,6,flat=.8),TRIM,w,uv=tube(pts,.013,6,flat=.8).uv,stria=[clamp((.98-p[1])/.4)**1.4*.34 for p in tube(pts,.013,6,flat=.8)[0]])
        if front is False or True: # fringe: short cords
            M9=104; P=[];F=[];U=[]
            for i in range(M9): a,b=(i+.08)/M9,(i+.92)/M9; p,q=Vector(D(a,D.hem+.004)),Vector(D(b,D.hem+.004)); c=(p+q)/2+Vector((0,-.055,0)); k=len(P); P+=[tuple(p),tuple(q),tuple(c+(q-p)*.22),tuple(c-(q-p)*.22)]; F.append((k,k+1,k+2,k+3)); U.append([(.0,0),(.02,0),(.015,.05),(.005,.05)])
            F,U=oriented(P,F,U,ctr); t.add(P,F,TRIM,w,tone=lambda p:.72+.18*math.sin(p[0]*60+p[2]*70),uv=U,stria=[sb[0]*1.05]*len(P),nouv=True); t.add(P,[f[::-1] for f in F],TRIM,w,tone=.5,uv=[u[::-1] for u in U],stria=[sb[0]*1.05]*len(P),nouv=True)
        # places for the arms of the house
        def patch(a,b,sz,k=5):
            c=Vector(D(a,b)); da=.01; per=(Vector(D(a+da,b))-Vector(D(a-da,b))).length/(2*da); P=[];U=[];F=[]
            for i in range(k+1):
                for j in range(k+1): P.append(D(a+(i/k-.5)*sz/per,b+(j/k-.5)*sz,.0085)); U.append((i/k,j/k))
            for i in range(k):
                for j in range(k): q=i*(k+1)+j; F.append((q,q+1,q+k+2,q+k+1))
            F,_=oriented(P,F,F,ctr); A,B9,C=(Vector(P[i]) for i in F[0][:3]); lf=(Vector(D(a+da,b))-Vector(D(a-da,b))).normalized().cross(Vector((0,1,0))).dot(c-Vector((0,c.y,D.c)))<0; U=[(1-u,v) for u,v in U] if lf else U; mark.add(P,F,CLOTH,w,uv=[[U[i] for i in f] for f in F],stria=[clamp((.98-p[1])/.4)**1.4*.34 for p in P])
        L=abs(D.c-D.e)/D.tot
        if front: patch(L*.95,.97,.30); patch(1-L*.95,.97,.30); patch(.5,.93,.25)
        else: patch(L*1.05,1.0,.36); patch(1-L*1.05,1.0,.36)
    # the cloth's collar: a red band round the root of the neck with a gold edge
    ax=Vector((0,.72,.69)).normalized(); rows=[]; 
    for h,o in((-.05,.05),(.0,.032),(.055,.022),(.075,.024)): c=Vector((0,1.36,.745))+ax*h; rows.append(around(tuple(c),ax,(0,1,-1),o,26,f=lambda *q:body(*q,legs=False,head=False),far=.42))
    n=26; P=[p for r in rows for p in r]; F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(3) for i in range(n)]; U=[[(i*.045,j*.05),((i+1)*.045,j*.05),((i+1)*.045,(j+1)*.05),(i*.045,(j+1)*.05)] for j in range(3) for i in range(n)]; F,U=oriented(P,F,U,lambda q:tuple(Vector((0,1.36,.745))+ax*(Vector(q)-Vector((0,1.36,.745))).dot(ax))); nw=lambda a,b,c:(10,12,.5); t.add(P,F,CLOTH,nw,tone=.95,uv=U); t.put(tube(rows[3],.0155,7,closed=True,flat=.8),TRIM,nw); t.put(tube(rows[0],.012,6,closed=True),TRIM,nw)
ST=(.40,.775,.33)
def saddle(t,x):
    # blanket under it, girth, leather flaps, a seat with a high front and back, stirrups
    P=[];n=22;zs=[-.30,-.12,.06,.2]; U=[]
    for z in zs:
        for i in range(n+1): a=(i/n*2-1)*1.9; r=ray(trk,(0,1.05,z),(math.sin(a),math.cos(a),0),.7)+.012; P.append((math.sin(a)*r,1.05+math.cos(a)*r,z)); U.append((a*.4,z))
    F=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(3) for i in range(n)]; u=[[U[i] for i in f] for f in F]; F,u=oriented(P,F,u,lambda q:(0,1.05,q[2])); t.add(P,F,LEATHER,10,tone=.72,uv=u)
    g=[around((0,1.05,z),(0,0,1),(0,1,0),.02,26,f=trk,a0=1.5,a1=TAU-1.5,far=.7) for z in(.17,.235)]; [t.put(tube(q,.017,6,flat=.55),LEATHER2,10) for q in g]
    for s in(-1,1): # flaps
        S=Surf(lambda a,b,s=s:(s*(ray(trk,(0,max(b,.8),a),(s,0,0),.6)+.026),b,a),lambda a,b:(0,b,a)); armour(t,rnd([(-.16,.93),(.13,.90),(.2,1.0),(.17,1.3),(-.14,1.33)],.06,3),S,10,.014,.007,0,LEATHER,LEATHER2,step=.09,tone=.95); t.put(tube([S(.12,1.3,.02),S(.2,1.1,.04),(s*ST[0],ST[1]+.12,ST[2])],.0095,5,flat=.5),LEATHER2,10)
        a=.055; t.put(tf(tube([(-a,0,0),(-a,.05,0),(-.03,.125,0),(.03,.125,0),(a,.05,0),(a,0,0)],.0095,6,closed=True),XF(ST[0]*s,ST[1],ST[2],0,.1*s,0)),TRIM,10)
    rows=[(-.27,.13,1.60,.03),(-.23,.165,1.575,.045),(-.14,.15,1.475,.05),(-.02,.125,1.45,.05),(.1,.115,1.475,.05),(.165,.105,1.56,.04),(.19,.075,1.585,.02)]; P=[];n=14; U=[]
    for z,w,y,h in rows:
        for i in range(n): a=i/n*TAU; c,s=math.sin(a),math.cos(a); P.append((c*w,y+(s*h if s>0 else s*(y-1.36)*1.0)-.05*c*c*(s>0),z)); U.append((a*.12,z))
    F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n)]+[tuple(range(n)),tuple((len(rows)-1)*n+i for i in range(n))]; u=[[(U[i][0] if not(i%n==0 and max(k%n for k in f)>n//2) else TAU*.12,U[i][1]) for i in f] for f in F]; F,u=oriented(P,F,u,lambda q:(0,1.42,q[2]*.8)); t.add(P,F,LEATHER,10,tone=.9,uv=u); t.put(tube([tuple(P[i]) for i in(list(range(n-4,n))+list(range(0,5)))],.011,6),TRIM,10); e=(len(rows)-1)*n; t.put(tube([tuple(P[e+i]) for i in(list(range(n-4,n))+list(range(0,5)))],.010,6),TRIM,10)
# ---------- the rider
def visor(t,x): # a round skull, a pointed face guard with slits, gold along every edge, a plume falling backwards
    bowl(t,y0=.02,n=26,top=.178,k=1.02); t.put(tf(loft([[.035,.158,.168],[.04,.163,.173],[.055,.163,.173],[.06,.158,.168]],28),XF(0,HY,HZ)),TRIM,0)
    P=[];n=22; rows=[(.03,1.02,0),(-.06,1.02,0),(-.12,1.0,0),(-.17,1.03,.0),(-.215,1.2,.02)]
    for y,k,b in rows:
        for i in range(n+1): a=math.pi*.42+(TAU-math.pi*.84)*i/n; P.append((math.sin(a)*.160*k,HY+y,HZ+math.cos(a)*(.170*k+b)))
    F=[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(4) for i in range(n)]; uv=[[((i%(n+1))/n*.8,rows[i//(n+1)][0]) for i in f] for f in F]; F,uv=oriented(P,F,uv,lambda q:(0,q[1],HZ)); t.add(P,F,METAL,0,uv=uv); t.add([(X*.97,y,HZ+(z-HZ)*.97) for X,y,z in P],[f[::-1] for f in F],METAL,0,tone=.45,uv=[u[::-1] for u in uv]); t.put(tube(P[-(n+1):],.0105,6),TRIM,0)
    def V9(u,v): # the face guard comes to a ridge in front
        a=u*1.62; r=1.07; pt=math.exp(-(a/.62)**2)*(.055+.06*smooth(.03,-.1,v)*(1-smooth(-.13,-.24,v))); y=v; k=1-.16*smooth(-.12,-.235,v); return (math.sin(a)*.166*r*k,HY+y,HZ+math.cos(a)*.176*r*k+pt)
    S=Surf(V9,lambda u,v:(0,HY+v,HZ-.02)); armour(t,[(-.86,.045),(-.4,.062),(0,.075),(.4,.062),(.86,.045),(.88,-.02),(.74,-.13),(.42,-.215),(0,-.245),(-.42,-.215),(-.74,-.13),(-.88,-.02)],Surf(lambda u,v:V9(u,v),lambda u,v:(0,HY+v,HZ-.02)),0,.035,.007,.0,METAL,TRIM,step=.16,tone=1.12,sink=.2)
    for s in(-1,1): # sights and breaths: dark slits set into the steel
        def slit(u0,u1,v0,v1,h): q=[(u0,v0-h),(u1,v1-h),(u1,v1+h),(u0,v0+h)]; q=dense(q,.08); FP,FF=fillin(q if s>0 else q[::-1],.2); PP=[S(u,v,.0045) for u,v in FP]; F9,u9=oriented(PP,[tuple(f) for f in FF],[[(0,0)]*3 for f in FF],lambda q:(0,q[1],HZ-.02)); t.add(PP,F9,PUPIL,0,tone=.35,uv=u9,nouv=True)
        slit(s*.10,s*.62,-.002,.012,.0085)
        for k in range(4): slit(s*(.12+k*.105),s*(.145+k*.105),-.085-.004*k,-.158+.012*k,.0) if 0 else slit(s*(.12+k*.1),s*(.155+k*.1),-.12+.008*k,-.12+.008*k,.034-.004*k)
        p=V9(s*.9,.01); t.put(tf(lathe([(.034,-.014),(.034,.006),(.026,.013),(.018,.009),(.012,.016),(0,.019)],14),XF(p[0]*1.02,p[1]+.004,p[2],0,0,-s*math.pi/2)),TRIM,0)
    t.put(tf(lathe([(.026,-.006),(.028,.01),(.017,.02),(.015,.04),(.022,.052)],12),XF(0,HY+.172,HZ-.01)),TRIM,0)
    base=Vector((0,HY+.215,HZ-.012))
    core=[base,base+Vector((0,.085,-.03)),base+Vector((0,.115,-.115)),base+Vector((0,.06,-.21)),base+Vector((0,-.05,-.27)),base+Vector((0,-.16,-.285))]; t.put(tube([tuple(p) for p in core],[.02,.05,.062,.058,.042,.008],9),PLUME,0,tone=.72)
    for r in range(4):
        for i in range(10): a=i/10*TAU+r*.3; q=core[min(r,3)]; e=core[min(r+1,5)]; d=((e-q).normalized()+Vector((math.sin(a)*.42,math.cos(a)*.34,0))).normalized(); T9=tuft(q+Vector((math.sin(a)*.026,math.cos(a)*.022,0)),d,Vector((math.sin(a),math.cos(a)+.2,-.1)).normalized(),.215,.07,.075,.03*math.sin(i*2.1)); loose(t,T9,PLUME,0,.85+.09*r+.08*math.sin(i*1.7))
def pose_legs(p): # sit him down: the legs are bent once and stay round the horse
    ms=[Matrix.Identity(4) for _ in range(15)]
    for s,(a,b,c) in((1,(7,8,9)),(-1,(10,11,12))):
        th=Matrix.Translation(REST[a])@Euler((-1.02,0,0)).to_matrix().to_4x4(); th=Matrix.Translation(REST[a])@(Matrix.Rotation(-s*.0,4,'Y')@Matrix.Rotation(s*.46,4,'Z')@Matrix.Rotation(-.98,4,'X')); ms[a]=th@Matrix.Translation(-Vector(REST[a]))
        k=ms[a]@Vector(REST[b]); ms[b]=Matrix.Translation(k)@(Matrix.Rotation(s*.10,4,'Z')@Matrix.Rotation(s*.12,4,'Y')@Matrix.Rotation(.20,4,'X'))@Matrix.Translation(-Vector(REST[b])); f=ms[b]@Vector(REST[c]); ms[c]=Matrix.Translation(f)@(Matrix.Rotation(s*.22,4,'Y')@Matrix.Rotation(-.10,4,'X'))@Matrix.Translation(-Vector(REST[c])); ankle.append((s,tuple(k+SHIFT),tuple(f+SHIFT)))
    for i,(a,b,k) in enumerate(p.w):
        v=Vector(p.v[i]); p.v[i]=tuple(ms[a]@v*(1-k)+ms[b]@v*k)
        if p.nr[i] is not None: p.nr[i]=tuple((ms[a if k<.5 else b].to_3x3()@Vector(p.nr[i])).normalized())
ankle=[]
REMAP={0:0,1:1,2:2,3:3,4:4,5:5,6:6,7:0,8:0,9:0,10:0,11:0,12:0,13:7,14:8}
def rider(t,x,mark):
    sg=lambda q:(lambda a:q if a>0 else -q)
    p,h=Part(),Part(); legs(p,h); [bulk(q,0,sg(HX),0,lambda y:1.03) for q in(p,h)]; [pose_legs(q) for q in(p,h)]; nv,nx=len(p.v),len(h.v)
    arms(p,h); [bulk(q,k,sg(SHX),0,lambda y:1.05) for q,k in((p,nv),(h,nx))]
    for s in(-1,1): # round plates over the shoulders, in three lames
        X=s*.268; wq=lambda a,b,c,s=s:(1,3 if s>0 else 5,clamp((abs(a)-.2)/.2)*.5)
        for i,(yy,g) in enumerate(((1.31,.122),(1.36,.135),(1.415,.15))): p.put(tf(sphere(1,18,10,.5),XF(X+s*.02*(2-i),yy,0,0,0,-s*.18*(3-i),g,.105,g*1.02)),METAL,wq,tone=1.05+.05*i); p.put(tf(tube([(math.sin(a)*g,0,math.cos(a)*g*1.02) for a in[k/22*TAU for k in range(22)]],.009,6,closed=True),XF(X+s*.02*(2-i),yy+.003,0,0,0,-s*.18*(3-i))),TRIM,wq)
    S=torsoS(.004); p.put(loft([[y,*TR(y)] for y in(.97,1.08,1.2,1.35,1.44,1.5)],22),CLOTH,waist,tone=.7)
    for k,c in((0,1),(math.pi*.225,-1)): # the tabard over chest and back, gold down both sides
        fr=[(-.16,1.0),(0,1.0),(.16,1.0),(.185,1.2),(.17,1.42),(.10,1.49),(0,1.495),(-.10,1.49),(-.17,1.42),(-.185,1.2)]; armour(p,[(k+u,v) for u,v in fr],S,waist,.017,.007,.012,CLOTH,TRIM,step=.07,tone=.98)
        if c>0: a5=[]; P=[];U=[];F=[];n=5; [(P.append(S((i/n-.5)*.235,1.29+(j/n-.5)*.235,.0205)),U.append((i/n,j/n))) for i in range(n+1) for j in range(n+1)]; F=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]; F,_=oriented(P,F,F,lambda q:(0,q[1],0)); mark.add([tuple(Vector(q)+SHIFT) for q in P],F,CLOTH,1,uv=[[U[i] for i in f] for f in F])
    belts(p,h,False)
    q9=(CLOTH,TRIM) # its skirts, spread over the saddle: two in front over the thighs, one behind
    def flap(pts,w,reg=CLOTH): # pts: centre line from belt to hem, w: half widths
        n=6; P=[];U=[]; L=0
        for i,(c,hw) in enumerate(zip(pts,w)):
            c,sd,up=c; L+=0 if i==0 else (Vector(c)-Vector(pts[i-1][0])).length
            for j in range(n+1): k=j/n*2-1; P.append(tuple(Vector(c)+Vector(sd)*hw*k-Vector(up)*.035*k*k)); U.append((k*hw,-L))
        F=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(len(pts)-1) for j in range(n)]; ctr=lambda q:(q[0]*.6,q[1]-.25,q[2]); F2,u=oriented(P,F,[[U[i] for i in f] for f in F],ctr); st=[.12*(i//(n+1))/(len(pts)-1) for i in range(len(P))]; p.add(P,F2,reg,0,tone=lambda a:.92+.06*math.sin(a[0]*30),uv=u,stria=st); p.add([tuple(Vector(a)-Vector((0,.006,0))) for a in P],[f[::-1] for f in F2],CLOTH2,0,tone=.6,uv=[a[::-1] for a in u],stria=st)
        m=n+1; edge=[P[i*m] for i in range(len(pts))]+[P[(len(pts)-1)*m+j] for j in range(1,n+1)]+[P[i*m+n] for i in range(len(pts)-2,-1,-1)]; p.put(tube(edge,.0115,6,flat=.8),TRIM,0)
    for s in(-1,1): # over each thigh
        a=Vector((s*.11,1.02,.12)); k=Vector(ankle[0 if s>0 else 1][1])-SHIFT; d=(k-Vector((s*.135,.95,0))); q=[(tuple(a),(1,0,-.2*s),(0,.4,1)),(tuple(Vector((s*.135,.95,0))+d*.42+Vector((s*.02,.115,.03))),(.8,-.35*s,-.5*s),(s*.4,.9,.2)),(tuple(Vector((s*.135,.95,0))+d*.78+Vector((s*.045,.105,.02))),(.62,-.5*s,-.6*s),(s*.5,.85,.2)),(tuple(Vector((s*.135,.95,0))+d*1.02+Vector((s*.075,.035,.055))),(.55,-.55*s,-.62*s),(s*.6,.7,.4))]; flap(q,[.10,.135,.14,.135])
    flap([((0,1.02,-.135),(1,0,0),(0,.3,-1)),((0,.95,-.24),(1,0,0),(0,.8,-.6)),((0,.945,-.36),(1,0,0),(0,1,-.1)),((0,.915,-.50),(1,0,0),(0,1,-.1))],[.15,.2,.225,.235])
    scabbard(p,h,XF(.29,1.0,-.10,.95,0,-.10)); p.put(tf(lathe([(.10,-.05),(.095,.0),(.105,.05),(.1,.052)],18),XF(0,1.515,0)),METAL,lambda a,b,c:(1,2,.3))
    p2,h2=Part(),Part(); visor(p2,h2); c=Vector(HEADC); 
    for a,b in((p,p2),(h,h2)):
        o=len(a.v); a.v+=[tuple(c+(Vector(v)-c)*HEADS*1.06) for v in b.v]; a.f+=[tuple(i+o for i in f) for f in b.f]; a.w+=[(2,0,0.)]*len(b.v)
        for k in('reg','tone','flat','noUV','uv','nr','st','hr'): getattr(a,k).extend(getattr(b,k))
    mantle(p,h); cape9(p,mark)
    for a,b in((p,t),(h,x)): # up into the saddle, bones renamed
        o=len(b.v); b.v+=[tuple(Vector(v)+SHIFT) for v in a.v]; b.f+=[tuple(i+o for i in f) for f in a.f]; b.w+=[(REMAP[i],REMAP[j],k) for i,j,k in a.w]
        for k in('reg','tone','flat','noUV','uv','nr','st','hr'): getattr(b,k).extend(getattr(a,k))
def cape9(t,mark): # from the shoulders, back over the croup
    n,m=18,11; P=[];U=[];S9=[]; at=lambda q,k:(lambda a,rx:(math.sin(a)*rx,1.43-.52*k**1.15+.02*(1-abs(q))*(1-k)-.03*abs(q)*k,-math.cos(a)*(.18+.10*k)-.02-.46*k**1.7))(q*1.36,.30+.10*k+(.016*math.cos(q*13)+.01*math.cos(q*21+1))*min(1,k*1.6))
    for j in range(m+1):
        for i in range(n+1): q=i/n*2-1; P.append(at(q,j/m)); U.append((q*.42,-j/m*.85)); S9.append(clamp((j/m-.08)/.92)**1.3*.8)
    F=[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(m) for i in range(n)]; w=lambda X,y,z:(1,0,clamp((1.3-y)/.45)*.75); F,uv=oriented(P,F,[[U[i] for i in f] for f in F],lambda q:(0,q[1]-.1,q[2]+.4)); t.add(P,F,CLOTH,w,tone=lambda p:.8+.12*math.cos(p[0]*34)*smooth(1.35,.95,p[1]),uv=uv,stria=S9); t.add([(a*.98,b-.006,c+.008) for a,b,c in P],[f[::-1] for f in F],CLOTH2,w,tone=.62,uv=[u[::-1] for u in uv],stria=S9)
    e=[(j*(n+1)) for j in range(2,m+1)]+[m*(n+1)+i for i in range(1,n+1)]+[j*(n+1)+n for j in range(m-1,1,-1)]; tb=tube([P[i] for i in e],.0125,6,flat=.8); near=[min(range(len(e)),key=lambda q:(Vector(P[e[q]])-Vector(v)).length_squared) for v in tb[0]]; t.add(tb[0],tb[1],TRIM,w,uv=tb.uv,stria=[S9[e[q]] for q in near])
    k5=5; Q=[];V=[];ss=[]
    for i in range(k5+1):
        for j in range(k5+1): q=(i/k5-.5)*.62; k=.38+(1-j/k5)*.40; p=Vector(at(q,k)); Q.append(tuple(p+Vector((0,.35,-1)).normalized()*.011+SHIFT)); V.append((1-i/k5,j/k5)); ss.append(clamp((k-.08)/.92)**1.3*.8)
    F=[(i*(k5+1)+j,i*(k5+1)+j+1,(i+1)*(k5+1)+j+1,(i+1)*(k5+1)+j) for i in range(k5) for j in range(k5)]; F,_=oriented(Q,F,F,lambda q:(0,q[1]-.1,q[2]+.4)); w2=lambda X,y,z:(1,0,clamp((1.3-(y-SHIFT.y))/.45)*.75); mark.add(Q,F,CLOTH,w2,uv=[[V[i] for i in f] for f in F],stria=ss)
def lance(t,x,mark): # ash, a steel leaf, gold collars, a small swallow-tailed pennon
    t.put(loft([[-.95,.017,.017],[-.2,.0215,.0215],[.9,.020,.020],[1.72,.0165,.0165]],12,caps=(1,1)),LEATHER,9,tone=1.2); t.put(loft([[-.16,.026,.026],[-.15,.028,.028],[.15,.028,.028],[.16,.026,.026]],12),LEATHER2,9)
    for y,h,r in((1.68,.05,.03),(1.75,.03,.026),(-.94,.06,.025),(1.18,.016,.026)): t.put(tf(loft([[-h/2,r*.8,r*.8],[-h/2+.006,r,r],[h/2-.006,r,r],[h/2,r*.8,r*.8]],14,caps=(1,1)),XF(0,y,0)),TRIM,9)
    P=[];rows=[(1.76,.016,.014),(1.82,.034,.014),(1.90,.054,.015),(1.98,.046,.013),(2.10,.024,.009),(2.2,.0015,.001)]
    for y,w,d in rows: P+=[(w,y,0),(0,y,d),(-w,y,0),(0,y,-d)]
    t.add(P,[(j*4+i,(j+1)*4+i,(j+1)*4+(i+1)%4,j*4+(i+1)%4)[::-1] for j in range(len(rows)-1) for i in range(4)],METAL,9,tone=1.5,flat=True)
    n=9; Q=[];U=[];st=[]
    for i in range(n+1):
        k=i/n; hh=.17*(1-.35*k); 
        for j in(-1,0,1): Q.append((.006,1.42+j*hh-.05*k,-.018-.62*k*(1 if j else .74))); U.append((-k*.62,j*hh)); st.append(k*.75)
    F=[]; 
    for i in range(n):
        for j in(0,1): a=i*3+j; F.append((a,a+1,a+4,a+3))
    A,B9,C=(Vector(Q[i]) for i in F[0][:3]); F=[f[::-1] for f in F] if (B9-A).cross(C-A).x<0 else F; uv=[[U[i] for i in f] for f in F]; t.add(Q,F,CLOTH,9,tone=lambda p:.95+.08*math.sin(p[2]*16),uv=uv,stria=st); t.add([(-.006,b,c) for a,b,c in Q],[f[::-1] for f in F],CLOTH,9,tone=lambda p:.85+.08*math.sin(p[2]*16),uv=[u[::-1] for u in uv],stria=st)
    for s in(1,-1):
        R=[(s*.010,1.42-.012+(j-.5)*.2,-.05-.2*i) for i in(0,1) for j in(0,1)]; f=(0,1,3,2); A,B9,C=(Vector(R[i]) for i in f[:3]); f=f if (B9-A).cross(C-A).x*s>0 else f[::-1]; V=[((1-i) if s>0 else i,j) for i in(0,1) for j in(0,1)]; mark.add(R,[f],CLOTH,9,uv=[[V[i] for i in f]],stria=[.06,.06,.3,.3])
JN9=['j%d'%i for i in range(31)]
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True); lib.BONES[:]=JN9; mk=Part()
    for n,fs in(('horse',(horse,)),('caprs',(lambda p,x:cloth(p,x,mk),saddle)),('knight',(lambda p,x:rider(p,x,mk),)),('hlance',(lambda p,x:lance(p,x,mk),))):
        p,x=Part(),Part(); [f(p,x) for f in fs]; o=make(n,p,True); 
        if x.v: make('hi_'+n,x)
        print(n,len(o.data.vertices),'v',sum(len(q.vertices)-2 for q in o.data.polygons),'tris',flush=True)
    print('ankle',ankle[:2]); make('hmark',mk,True); print('mark',len(mk.f)); bpy.ops.wm.save_as_mainfile(filepath='/home/claude/blend/cav.blend')
if __name__=='__main__' or True: build()
