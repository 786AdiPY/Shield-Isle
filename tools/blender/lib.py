"""Small modelling kit on top of Blender. Everything is measured in the game's own space: x to his left hand, y up, z forward."""
import bpy,bmesh,math,random,numpy as np
from mathutils import Vector,Matrix,Euler,Quaternion
CLOTH,CLOTH2,IVORY,METAL,TRIM,FUR,LEATHER,LEATHER2,SOLE,SKIN,PANTS,GEM,EYE,PUPIL,HAIR,LIP=range(16)
PLUME=16
TAU=math.tau; clamp=lambda x,a=0.,b=1.:max(a,min(b,x)); smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(clamp((x-a)/(b-a)))
DET=.62
STEPK=[1.]; seg=lambda n,lo=5:max(lo,round(n*DET))
class Shape(tuple): # points, faces, and for every face its corners on a flat sheet, in metres
    def __new__(c,P,F,U=None): o=super().__new__(c,(P,F)); o.uv=U; return o
def flat_uv(P,F): # no sheet of its own: seen from the side it faces most
    U=[]
    for f in F:
        n=Vector((0,0,0)); q=[Vector(P[i]) for i in f]
        for a,b in zip(q,q[1:]+q[:1]): n+=Vector(((a.y-b.y)*(a.z+b.z),(a.z-b.z)*(a.x+b.x),(a.x-b.x)*(a.y+b.y)))
        k=max(range(3),key=lambda i:abs(n[i])); s=1 if n[k]>0 else -1; i,j=[(2,1),(0,2),(0,1)][k]; U.append([(p[i]*s+k*50+(s>0)*20,p[j]) for p in q])
    return U
def B(p): return Vector((p[0],-p[2],p[1]))           # game -> Blender
class Part:
    """Collects shapes. Each vertex knows its colour group, a shade, and the one or two bones it follows."""
    def __init__(s): s.v=[];s.f=[];s.reg=[];s.tone=[];s.w=[];s.flat=[];s.noUV=[];s.uv=[];s.isl=0;s.nr=[];s.st=[];s.hr=[]
    def put(s,sh,reg,bone=0,**k): return s.add(sh[0],sh[1],reg,bone,uv=getattr(sh,'uv',None),**k)
    def add(s,vs,fs,reg,bone=0,tone=1.,flat=False,nouv=False,uv=None,nrm=None,stria=None,hair=0):
        n=len(s.v); o=0; s.hr+=[hair]*len(vs); s.nr+=list(nrm) if nrm else [None]*len(vs); s.st+=list(stria) if stria else [0.]*len(vs); s.uv+=[[(u+o,v) for u,v in c] for c in (uv or flat_uv(vs,fs))]; s.v+=[tuple(p) for p in vs]; s.f+=[tuple(i+n for i in f) for f in fs]; s.reg+=[reg]*len(fs); s.flat+=[flat]*len(fs); s.noUV+=[nouv]*len(fs)
        s.tone+=[tone(p) if callable(tone) else tone for p in vs]; s.w+=[bone(*p) if callable(bone) else (bone,0,0.) for p in vs]; return s
    def bm(s,b,reg,bone=0,M=None,**k):
        if M is not None: b.transform(M)
        b.verts.ensure_lookup_table(); b.verts.index_update(); s.add([tuple(v.co) for v in b.verts],[[v.index for v in f.verts] for f in b.faces],reg,bone,**k); b.free(); return s
def XF(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=None,sz=None,order='XYZ'):
    sy=sx if sy is None else sy; sz=sx if sz is None else sz; return Matrix.Translation((x,y,z))@Euler((rx,ry,rz),order).to_matrix().to_4x4()@Matrix.Diagonal((sx,sy,sz,1))
def sphere(q=1,u=16,v=10,cut=None):
    u=seg(u,6);v=seg(v,4) # y is the pole. cut: keep only the top, down to this share of the way round
    P=[];F=[];n=v; top=math.pi*(cut or 1)
    P.append((0,q,0))
    for j in range(1,n+(1 if cut and cut<1 else 0)):
        a=j/n*top
        for i in range(u): b=i/u*TAU; P.append((math.sin(a)*math.sin(b)*q,math.cos(a)*q,math.sin(a)*math.cos(b)*q))
    rows=(len(P)-1)//u
    for i in range(u): F.append((0,1+i,1+(i+1)%u))
    for j in range(rows-1):
        for i in range(u): a=1+j*u+i; b=1+j*u+(i+1)%u; F.append((a,a+u,b+u,b))
    if not(cut and cut<1): P.append((0,-q,0)); L=len(P)-1; F+=[(L,1+(rows-1)*u+(i+1)%u,1+(rows-1)*u+i) for i in range(u)]
    def uv(f):
        o=[]; an=[math.atan2(P[i][0],P[i][2])%TAU if abs(P[i][0])+abs(P[i][2])>1e-9 else None for i in f]; m=[a for a in an if a is not None]; w=max(m)-min(m)>math.pi
        an=[None if a is None else a+TAU if w and a<math.pi else a for a in an]; m=[a for a in an if a is not None]; c=sum(m)/len(m)
        for i,a in zip(f,an): o.append(((c if a is None else a)*q*.7,math.acos(max(-1,min(1,P[i][1]/q)))*-q))
        return o
    return Shape(P,F,[uv(f) for f in F])
def tf(PF,M):
    u=getattr(PF,'uv',None); s=M.to_scale(); k=(s[0]+s[1]+s[2])/3; return Shape([tuple(M@Vector(p)) for p in PF[0]],PF[1],None if u is None else [[(a*k,b*k) for a,b in c] for c in u])
def loft(R,n=16,open_=0.,fn=None,caps=(0,0),start=0.): # rings [y,rx,rz,ox,oz]; open_: share left out in front
    n=seg(n,6); P=[];F=[];U=[];m=n+1 if open_ else n
    for r in R:
        r=list(r)+[0]*(5-len(r))
        for i in range(m):
            a=start+(open_/2+(1-open_)*i/n)*TAU; x=math.sin(a)*r[1];z=math.cos(a)*r[2]; k=fn(a,r[0]) if fn else 0; P.append((r[3]+x*(1+k),r[0],r[4]+z*(1+k)))
    up=R[-1][0]>R[0][0]; w=max((r[1]+r[2])/2 for r in R)*TAU*(1-open_); h=[0]
    for a,b in zip(R,R[1:]): h.append(h[-1]+math.hypot(b[0]-a[0],(b[1]+b[2]-a[1]-a[2])/2))
    for j in range(len(R)-1):
        for i in range(n):
            a=j*m+i;b=j*m+(i+1)%m; q=(a,b,b+m,a+m); F.append(q if up else q[::-1]); c=[(i/n*w,h[j]),((i+1)/n*w,h[j]),((i+1)/n*w,h[j+1]),(i/n*w,h[j+1])]; U.append(c if up else c[::-1])
    for e,on in zip((0,len(R)-1),caps):
        if on: ring=[e*m+i for i in range(m)]; ring=ring[::-1] if (e==0)==up else ring; F.append(tuple(ring)); U.append([(P[i][0]+30+e,P[i][2]) for i in ring])
    return Shape(P,F,U)
def tube(path,rad,n=8,closed=False,flat=1.,caps=True): # a round bar along points; rad: number or per point
    n=max(4,round(n*(DET+.12))); P=[];F=[];U=[];ln=[0];L=len(path);pts=[Vector(p) for p in path]; prev=None
    for i,p in enumerate(pts):
        d=(pts[(i+1)%L]-pts[i-1]) if closed or 0<i<L-1 else (pts[1]-pts[0] if i==0 else pts[-1]-pts[-2]); d.normalize()
        if prev is None: ref=Vector((0,1,0)) if abs(d.y)<.9 else Vector((1,0,0)); a=d.cross(ref).normalized()
        else: a=(prev-d*prev.dot(d)).normalized()
        prev=a; b=d.cross(a); r=rad[i] if isinstance(rad,(list,tuple)) else rad
        for k in range(n): t=k/n*TAU; P.append(tuple(p+a*math.cos(t)*r+b*math.sin(t)*r*flat))
    for a,b in zip(pts,pts[1:]+pts[:1]): ln.append(ln[-1]+(b-a).length)
    w=(max(rad) if isinstance(rad,(list,tuple)) else rad)*TAU
    for i in range(L if closed else L-1):
        for k in range(n): a=i*n+k;b=i*n+(k+1)%n;j=(i+1)%L; F.append((a,b,j*n+(k+1)%n,j*n+k)); U.append([(k/n*w,ln[i]),((k+1)/n*w,ln[i]),((k+1)/n*w,ln[i+1]),(k/n*w,ln[i+1])])
    if not closed and caps: F+=[tuple(range(n))[::-1],tuple((L-1)*n+k for k in range(n))]; U+=[[(math.cos(k/n*TAU)*w/TAU+9,math.sin(k/n*TAU)*w/TAU) for k in range(n)]]*2
    return Shape(P,F,U)
def hoop(rx,rz,t,n=28,arc=1.,start=0.,k=6):
    n=seg(n,8); return tube([(math.sin(start+i/n*TAU*arc)*rx,0,math.cos(start+i/n*TAU*arc)*rz) for i in range(n if arc>=1 else n+1)],t,k,closed=arc>=1)
def solid(PF,**mods): # run Blender modifiers over a shape and hand the result back
    me=bpy.data.meshes.new('t'); me.from_pydata(*[PF[0],[],PF[1]]); u=getattr(PF,'uv',None) or flat_uv(PF[0],PF[1]); L=me.uv_layers.new(name='u'); L.data.foreach_set('uv',[x for c in u for p in c for x in p]); ob=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(ob)
    for k,o in mods.items():
        m=ob.modifiers.new(k,{'solid':'SOLIDIFY','bevel':'BEVEL','sub':'SUBSURF','weld':'WELD','tri':'TRIANGULATE'}[k.split('_')[0]]); [setattr(m,a,b) for a,b in o.items()]
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); r=([tuple(v.co) for v in e.vertices],[tuple(p.vertices) for p in e.polygons]); r=Shape(r[0],r[1],flat_uv(*r)); ob.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return r
def block(w,h,d,bev=.004,sg=2,sub=0): # a box with soft edges
    P=[(x*w/2,y*h/2,z*d/2) for y in(-1,1) for z in(-1,1) for x in(-1,1)]; F=[(0,1,3,2)[::-1],(4,5,7,6),(0,1,5,4),(2,3,7,6)[::-1],(0,2,6,4)[::-1],(1,3,7,5)]
    return solid((P,F),bevel=dict(width=min(bev,w*.45,h*.45,d*.45),segments=max(1,sg-1),limit_method='NONE'),**({'sub':dict(levels=sub)} if sub else {}))
def disc(r,h,n=20,bev=.004): return solid(loft([[-h/2,r,r],[h/2,r,r]],n,caps=(1,1)),bevel=dict(width=bev,segments=1,limit_method='ANGLE',angle_limit=.9))
def wrap(poly,at,step=.03,thick=.007): # a plate cut to a flat outline (a, y), then laid on a surface at(a, y) -> point, with thickness inwards
    b=bmesh.new(); vs=[b.verts.new((p[0],p[1],0)) for p in poly]; es=[b.edges.new((vs[i],vs[(i+1)%len(vs)])) for i in range(len(vs))]; bmesh.ops.triangle_fill(b,edges=es,use_beauty=True)
    for _ in range(4):
        long=[e for e in b.edges if e.calc_length()>step]
        if not long: break
        bmesh.ops.subdivide_edges(b,edges=long,cuts=1,use_grid_fill=False); bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>3]); bmesh.ops.beautify_fill(b,faces=b.faces[:],edges=[e for e in b.edges if len(e.link_faces)==2])
    b.verts.index_update(); P=[at(v.co.x,v.co.y) for v in b.verts]; F=[]
    for f in b.faces: i=[v.index for v in f.verts]; F.append(i)
    b.free(); C=np.mean(np.array(P),0)
    def out(i): a,c,d=(Vector(P[k]) for k in i[:3]); return (c-a).cross(d-a)
    ctr=Vector((0,C[1],0)); F=[f if out(f).dot(Vector(P[f[0]])-ctr)>0 else f[::-1] for f in F]
    return solid((P,F),solid=dict(thickness=thick,offset=-1)) if thick else (P,F)
def outline(poly,at,t,sub=2,k=6): pts=[]; n=len(poly); [pts.append(at(poly[i][0]+(poly[(i+1)%n][0]-poly[i][0])*j/sub,poly[i][1]+(poly[(i+1)%n][1]-poly[i][1])*j/sub)) for i in range(n) for j in range(sub)]; return tube(pts,t,k,closed=True)
def lock(p,d,L,w,droop=.35,side=0.,curl=.0): # one tuft of fur: three sides, bending down to a point
    d=Vector(d).normalized(); up=Vector((0,1,0)); a=d.cross(up); a=a.normalized() if a.length>.01 else Vector((1,0,0)); b=a.cross(d); P=[];q=Vector(p)
    for i,(k,r) in enumerate([(0,1.),(.5,.72)]):
        c=q+d*L*k+Vector((0,-droop*L*k*k,0))+a*side*L*k*k
        for j in range(3): t=j/3*TAU+.5; P.append(tuple(c+a*math.cos(t)*w*r*.5+b*math.sin(t)*w*r*.32))
    P.append(tuple(q+d*L+Vector((0,-droop*L,0))+a*side*L)); F=[]
    for j in range(3): F+=[(j,(j+1)%3,3+(j+1)%3,3+j),(3+j,3+(j+1)%3,6)]
    return P,F
BONES=['hips','chest','head','upperarm.L','forearm.L','upperarm.R','forearm.R','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R','hand.L','hand.R']
def inset(p,d): # move every side of an outline inwards by d
    n=len(p); A=sum(p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1] for i in range(n)); sg=1 if A>0 else -1; o=[]
    for i in range(n):
        a,b,c=Vector(p[i-1]).to_2d(),Vector(p[i]).to_2d(),Vector(p[(i+1)%n]).to_2d(); e,f=(b-a),(c-b)
        if e.length<1e-7 or f.length<1e-7: o.append(tuple(b)); continue
        e.normalize();f.normalize(); m=Vector((-e.y,e.x))*sg; k=Vector((-f.y,f.x))*sg; t=m+k; L=t.length
        if L<1e-4: o.append(tuple(b+m*d)); continue
        t/=L; o.append(tuple(b+t*(d/max(.38,t.dot(m)))))
    return o
def dense(p,step): # no side longer than step, so a plate can follow a curve
    o=[]; n=len(p)
    for i in range(n):
        a,b=p[i],p[(i+1)%n]; k=max(1,math.ceil(math.hypot(b[0]-a[0],b[1]-a[1])/step)); o+=[(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k) for j in range(k)]
    return o
def rnd(p,r,k=2): # soften the corners of an outline
    o=[]; n=len(p)
    for i in range(n):
        a,b,c=Vector(p[i-1]),Vector(p[i]),Vector(p[(i+1)%n]); e=min(r,(a-b).length*.45); f=min(r,(c-b).length*.45); s=b+(a-b).normalized()*e; t=b+(c-b).normalized()*f
        for j in range(k+1): u=j/k; o.append(tuple(s*(1-u)**2+b*2*u*(1-u)+t*u*u))
    return o
class Surf: # a curved surface measured in metres, u across and v up. S(u,v,h): the point h above it
    def __init__(s,f,out=None): s.f=f; s.out=out
    def n(s,u,v):
        e=.0025; a=Vector(s.f(u+e,v))-Vector(s.f(u-e,v)); b=Vector(s.f(u,v+e))-Vector(s.f(u,v-e)); m=a.cross(b)
        if m.length<1e-12: return Vector((0,0,1))
        m.normalize(); p=Vector(s.f(u,v)); c=Vector(s.out(u,v)) if s.out else Vector((0,p.y,0)); return m if m.dot(p-c)>=0 else -m
    def __call__(s,u,v,h=0): p=Vector(s.f(u,v)); return tuple(p+s.n(u,v)*h) if h else tuple(p)
def fillin(poly,step): # triangles inside an outline, no edge longer than step
    b=bmesh.new(); vs=[b.verts.new((p[0],p[1],0)) for p in poly]; es=[b.edges.new((vs[i],vs[(i+1)%len(vs)])) for i in range(len(vs))]; bmesh.ops.triangle_fill(b,edges=es,use_beauty=True)
    for _ in range(5):
        long=[e for e in b.edges if e.calc_length()>step and len(e.link_faces)==2]
        if not long: break
        bmesh.ops.subdivide_edges(b,edges=long,cuts=1); bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>3]); bmesh.ops.beautify_fill(b,faces=b.faces[:],edges=[e for e in b.edges if len(e.link_faces)==2]); inn=[v for v in b.verts if not v.is_boundary]; bmesh.ops.smooth_vert(b,verts=inn,factor=.5,use_axis_x=True,use_axis_y=True) if inn else 0
    b.verts.index_update(); P=[(v.co.x,v.co.y) for v in b.verts]; F=[[v.index for v in f.verts] for f in b.faces]; b.free(); return P,F
def armour(T,poly,S,bone,bw=.02,h=.009,off=0.,inner=METAL,rim=TRIM,step=.03,tone=1.,rtone=1.,skirt=.008,sink=.3,only=None,back=True):
    """The building stone of his armour: a plate laid on a surface, with a broad bevelled border standing proud of it."""
    n=len(poly); A=sum(poly[i][0]*poly[(i+1)%n][1]-poly[(i+1)%n][0]*poly[i][1] for i in range(n)); step*=STEPK[0]; poly=dense(poly if A>0 else poly[::-1],step); n=len(poly)
    R=[(inset(poly,-.002),off-skirt),(poly,off+h*.35),(inset(poly,bw*.2),off+h),(inset(poly,bw*.78),off+h),(inset(poly,bw),off+h*sink)]
    P=[];N=[];U=[];F=[];FU=[]
    for j,(q,hh) in enumerate(R):
        for i,(u,v) in enumerate(q): P.append(S(u,v,hh)); U.append((u,v) if j else inset(poly,-.007)[i] if n<3 else (u,v))
    U[:n]=inset(poly,-.007)
    p0=[Vector(p) for p in P]; ctr=S.n(*map(lambda k:sum(q[k] for q in poly)/n,(0,1)))
    for j in range(4):
        for i in range(n): a=j*n+i;b=j*n+(i+1)%n; F.append((a,b,b+n,a+n))
    q0=F[2*n]; nn=(p0[q0[1]]-p0[q0[0]]).cross(p0[q0[2]]-p0[q0[0]]); fl=nn.dot(S.n(*poly[0]))<0; F=[f[::-1] if fl else f for f in F]
    T.add(P,F,rim,bone,tone=rtone,uv=[[U[i] for i in f] for f in F])
    ip=R[4][0]; FP,FF=fillin(ip,step*1.5); P=[S(u,v,off+h*sink) for u,v in FP]; N=[tuple(S.n(u,v)) for u,v in FP]
    o=[]
    for f in FF: a,b,c=(Vector(P[i]) for i in f[:3]); o.append(f if (b-a).cross(c-a).dot(Vector(N[f[0]]))>0 else f[::-1])
    T.add(P,o,inner,bone,tone=tone,uv=[[FP[i] for i in f] for f in o],nrm=N)
def engrave(T,pts,S,w=.004,off=.003,bone=0,sub=4,taper=True): # baked only: an inlaid line of gold
    q=[]; n=len(pts)
    for i in range(n-1):
        a,b,c,d=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(n-1,i+2)]
        for j in range(sub): u=j/sub; q.append(tuple(.5*((2*b[k])+(-a[k]+c[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(-a[k]+3*b[k]-3*c[k]+d[k])*u**3) for k in(0,1)))
    q.append(pts[-1]); m=len(q); P=[]
    for i,(u,v) in enumerate(q):
        a,b=q[max(0,i-1)],q[min(m-1,i+1)]; d=Vector((b[0]-a[0],b[1]-a[1])); d=d.normalized() if d.length>1e-9 else Vector((1,0)); k=w*.5*(math.sin(min(1,(i+.35)/m*1.0+0)*math.pi)**.5 if taper else 1)
        for s,hh in((-1,0),(0,.0022),(1,0)): P.append(S(u-d.y*k*s,v+d.x*k*s,off+hh))
    F=[]
    for i in range(m-1):
        for k in(0,1): a=i*3+k; F.append((a,a+1,a+4,a+3))
    a,b,c=(Vector(P[i]) for i in F[0][:3]); fl=(b-a).cross(c-a).dot(S.n(*q[0]))<0; T.add(P,[f[::-1] if fl else f for f in F],TRIM,bone)
def lathe(prof,n=20): # a turned shape: [radius, height], its axis is y
    return loft([[h,max(r,1e-4),max(r,1e-4)] for r,h in prof],n)
def make(name,part,arm=None):
    me=bpy.data.meshes.new(name); me.from_pydata([B(p) for p in part.v],[],part.f); L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',[x for c in part.uv for p in c for x in p]); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    a=me.attributes.new('_REGION','FLOAT','POINT'); a2=me.attributes.new('_TONE','FLOAT','POINT'); reg=[0]*len(part.v)
    for f,r in zip(part.f,part.reg):
        for i in f: reg[i]=r
    a.data.foreach_set('value',[float(r) for r in reg]); a2.data.foreach_set('value',part.tone); me.polygons.foreach_set('use_smooth',[not k for k in part.flat]); me.set_sharp_from_angle(angle=math.radians(46)); lf=[i for i,k in enumerate(part.noUV) if k]; sh=me.attributes.get('sharp_edge')
    if sh and lf:
        ek={}; [ek.setdefault(k,i) for i,k in enumerate(me.edge_keys)]; val=[d.value for d in sh.data]
        for i in lf:
            if part.reg[i] in(FUR,HAIR,CLOTH,GEM,PLUME):
                for k in me.polygons[i].edge_keys: val[ek[k]]=False
        sh.data.foreach_set('value',val)
    if any(n is not None for n in part.nr):
        cn=[tuple(c.vector) for c in me.corner_normals]; me.normals_split_custom_set([tuple(B(part.nr[l.vertex_index])) if part.nr[l.vertex_index] is not None else cn[i] for i,l in enumerate(me.loops)])
    a3=me.attributes.new('_STR','FLOAT','POINT'); a3.data.foreach_set('value',part.st); a4=me.attributes.new('_HAIR','FLOAT','POINT'); a4.data.foreach_set('value',[float(h) for h in part.hr])
    if arm:
        for i,b in enumerate(BONES): ob.vertex_groups.new(name=b)
        for i,(x,y,k) in enumerate(part.w):
            if k<1: ob.vertex_groups[int(x)].add([i],1-k,'ADD')
            if k>0: ob.vertex_groups[int(y)].add([i],k,'ADD')
    ob['noUV']=[int(x) for x in part.noUV]; return ob
