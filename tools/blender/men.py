"""The swordsman of Shield Isles, after his own sheet: medium build, light plate, a gilded face guard, red and ivory cloth, a short cape.
He has the commander's bones, so every move of the commander is his too."""
import sys; sys.path.insert(0,'/home/claude/blend'); import lib; lib.DET=.36; lib.STEPK[0]=1.75
from helms import *
import model
def recolour(p,n,f):
    for i in range(n,len(p.f)):
        q=p.f[i]; c=[sum(p.v[k][j] for k in q)/len(q) for j in range(3)]; r=f(p.reg[i],*c)
        if r is not None: p.reg[i]=r
def tunic(t,x): # chest: one bright plate, crossed leather straps with a gilt edge
    S=torsoS(.004); t.put(loft([[y,*TR(y)] for y in(.97,1.08,1.2,1.35,1.44,1.5)],22),CLOTH,waist,tone=.85)
    fr=[(-.345,1.15),(-.17,1.13),(0,1.12),(.17,1.13),(.345,1.15),(.352,1.27),(.3,1.38),(.2,1.46),(.1,1.475),(0,1.455),(-.1,1.475),(-.2,1.46),(-.3,1.38),(-.352,1.27)]
    armour(t,fr,S,waist,.0145,.009,.002,tone=1.12,step=.045); armour(t,[(math.pi*.225+u,v) for u,v in fr],S,waist,.0145,.009,.002,tone=1.05,step=.06); engrave(x,[(0,1.43),(0,1.3),(0,1.16)],S,.004,.005,waist); specks(x,S,-.25,.25,1.17,1.4,16,waist,8)
    for k in(-1,1):
        L=[(k*.29,1.165),(k*.17,1.245),(k*.03,1.325),(-k*.12,1.4),(-k*.2,1.455)]; w=.019; P=[]
        for sg in(1,-1):
            for i,(u,v) in enumerate(L if sg>0 else L[::-1]): P.append((u+k*w*.55*sg,v+w*sg))
        armour(t,P,S,waist,.0045,.006,.013+.004*(k>0),LEATHER,TRIM,step=.05,tone=1.05)
    t.put(tf(lathe([(.02,-.004),(.02,.004),(.012,.009),(0,.0105)],12),XF(*S(0,1.31,.022),math.pi/2)),TRIM,waist)
def kilt(t,x): # red cloth, ivory and red strips over it, studded, the middle one long with a gilt hem
    fo=lambda a,y:.05*math.sin(a*11)*smooth(1.0,.65,y); t.put(loft([[y,SK(y)[0]-.012,SK(y)[1]-.012] for y in(.665,.68,.76,.85,.95,1.03)],44,fn=fo),CLOTH,hem,tone=lambda p:.78+.24*smooth(1.0,.72,p[1]))
    n=17
    for i in range(n):
        a=(i-n//2)/n*TAU; u=a*.21; odd=(i-n//2)%2; w=.036 if not odd else .021; y0=.7 if i!=n//2 else .635; mid=i==n//2
        if mid: w=.056
        armour(t,[(u-w*.8,1.0),(u+w*.8,1.0),(u+w*1.12,y0),(u-w*1.12,y0)],skirtS,hem,.0035,.0045,.002+.004*(not odd)+.003*mid,CLOTH if odd else IVORY,CLOTH if odd else TRIM if mid else IVORY,step=.055,tone=.9 if odd else .78)
        if mid:
            armour(t,[(u-.018,.985),(u+.018,.985),(u+.021,.715),(u,.7),(u-.021,.715)],skirtS,hem,.003,.004,.013,CLOTH,CLOTH,step=.06); armour(t,[(u-.064,.657),(u+.064,.657),(u+.066,.63),(u-.066,.63)],skirtS,hem,.004,.005,.009,TRIM,TRIM,step=.06,tone=.9); x.put(tf(sphere(.007,8,6),XF(*skirtS(u,.725,.018))),TRIM,hem)
        else:
            for q in(-1,1): x.put(tf(sphere(.0058,8,6),XF(*skirtS(u+q*w*.6*(not odd),y0+.03,.0075))),TRIM,hem)
def cowl(t,x,reg=IVORY,clasp=True): # a folded ivory hood lying on shoulders and back, two round clasps
    gap=lambda v:.55+.1*v; n=30; rows=[0,.12,.28,.46,.64,.82,.96,1.]; P=[];U=[]
    def at(a,v): side=abs(math.sin(a)); bk=max(0,-math.cos(a)); return Vector((math.sin(a)*(.098+.262*v**.9),1.552-.012*v-(.125+.075*bk-.03*side)*v**1.7+.02*math.sin(v*math.pi)*side,math.cos(a)*(.094+(.105+.075*bk)*v**.9)-.008))
    for j,v in enumerate(rows):
        for i in range(n+1): a=gap(v)+(TAU-2*gap(v))*i/n; c=at(a,v); o=(c-Vector((0,1.35,0))).normalized(); P.append(tuple(c+o*(.004+(.009*math.sin(a*8+v*7)+.006*math.sin(a*13))*v-.016*(j==len(rows)-1)))); U.append((a*(.12+.22*v),v*.3))
    F=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(len(rows)-1) for i in range(n)]; A,B1,C=(Vector(P[i]) for i in F[n//2][:3]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).y<0 else F
    t.add(P,F,reg,over,tone=lambda p:(.74 if reg==IVORY else .8)+.06*math.sin(p[0]*40),uv=[[U[i] for i in f] for f in F])
    t.put(tube([tuple(at(gap(.02)+(TAU-2*gap(.02))*i/20,.02)+Vector((0,.004,0))) for i in range(21)],[.02+.004*math.sin(i*1.7) for i in range(21)],7,flat=.8),reg,over,tone=.72)
    for s in((-1,1) if clasp else ()): p=at(s*(gap(.8)-.05),.82); M=XF(p.x,p.y+.006,p.z+.022,math.pi/2-.42,0,-s*.3); t.put(tf(lathe([(.034,-.012),(.036,.002),(.03,.008),(.022,.006),(.018,.012),(0,.017)],16),M),TRIM,1)
def cape(t,x,bot=.4,sk=0.): # short and full. stria: how freely each part of it swings
    n,m=18,10; P=[];U=[];S9=[]
    for j in range(m+1):
        k=j/m; y=1.43-(1.43-bot)*k; rx=.30+.1*k; rz=.18+.14*k
        for i in range(n+1): q=i/n*2-1; a=q*1.42; f=(.022*math.cos(q*13)+.01*math.cos(q*21+1))*min(1,k*1.6)*(1+k); P.append((math.sin(a)*(rx+f),y+sk*q*k+.02*(1-abs(q))*(1-k),-math.cos(a)*(rz+f)-.02)); U.append((q*.42,k*1.05)); S9.append(clamp((k-.08)/.92)**1.3)
    F=[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(m) for i in range(n)]; c=(n+1)*(m//2)+n//2; A,B1,C=(Vector(P[i]) for i in F[n*(m//2)+n//2][:3]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).z>0 else F
    w=lambda X,y,z:(1,0,clamp((1.3-y)/.5)*.8); uv=[[U[i] for i in f] for f in F]; t.add(P,F,CLOTH,w,tone=lambda p:(.66+.17*math.cos(math.atan2(p[0],-(p[2]+.02))/1.42*13)*smooth(1.35,.9,p[1])+.1*smooth(1.0,.4,p[1])),uv=uv,stria=S9)
    P2=[(px*.985,y,z+.007) for px,y,z in P]; t.add(P2,[f[::-1] for f in F],CLOTH2,w,tone=.8,uv=[u[::-1] for u in uv],stria=S9)
def man(p,x):
    sg=lambda q:(lambda a:q if a>0 else -q); legs(p,x); [bulk(q,0,sg(HX),0,lambda y:1.0+.06*smooth(.86,.62,y)) for q in(p,x)]; nv,nx,nf=len(p.v),len(x.v),len(p.f); arms(p,x); [bulk(q,k,sg(SHX),0,lambda y:1.+.05*smooth(1.42,1.26,y)) for q,k in((p,nv),(x,nx))]
    recolour(p,nf,lambda r,X,y,z:(CLOTH if y>1.265 else SKIN) if r==PANTS else None)
    for s in(-1,1): # the shoulder: red cloth, a broad gilt-edged plate over it
        X=s*.262; dome9=Surf(lambda u,v,X=X,s=s:(X+math.sin(u/.13)*.135*math.cos(v/.12),1.405+math.cos(u/.13)*math.cos(v/.12)*.098,math.sin(v/.12)*.135),lambda u,v,X=X:(X,1.36,0)); p.put(tf(sphere(1,18,12,.55),XF(X,1.4,0,0,0,0,.132,.09,.13)),CLOTH,lambda a,b,c,s=s:(1,3 if s>0 else 5,clamp((abs(a)-.2)/.2)*.45))
        armour(p,[(s*a,b) for a,b in[(-.11,-.075),(.0,-.115),(.12,-.105),(.15,0),(.12,.105),(0,.115),(-.11,.075)]],dome9,lambda a,b,c,s=s:(1,3 if s>0 else 5,clamp((abs(a)-.2)/.2)*.45),.018,.009,.004,step=.05,tone=1.1)
    kilt(p,x); tunic(p,x); belts(p,x,False); k9=len(p.v); scabbard(p,x,XF(.3,.98,.03,.16,0,-.05)); neck_head(p,x); fs={i for q in range(len(p.f)) if p.reg[q]!=CLOTH2 for i in p.f[q] if i>=k9 and p.v[i][1]>1.56 and abs(p.v[i][0])<.2}; p.tone=[a*.84 if i in fs else a for i,a in enumerate(p.tone)]; cowl(p,x); cape(p,x)
def legion(t,x): # domed crown quartered with gilt ribs, a flat brim, an engraved face guard, a flared neck
    bowl(t,y0=.04,n=28,top=.182,k=1.0); Y=.043
    t.put(tf(loft([[-.011,.15,.16],[-.011,.186,.197],[-.007,.19,.201],[.007,.19,.201],[.011,.186,.197],[.012,.15,.16]],32),XF(0,HY+Y,HZ)),TRIM,0)
    for a0 in(0,math.pi/2): P=[(math.sin(k)*.165*(a0>0),HY+.04+(math.cos(k))*.1445,HZ+math.sin(k)*.175*(a0==0)) for k in[(-1+2*i/16)*1.5 for i in range(17)]]; t.put(tube(P,.0115,6,flat=.75),TRIM,0)
    t.put(tf(lathe([(.03,-.006),(.031,.008),(.021,.014),(.017,.026),(.03,.04),(.038,.06),(.035,.082),(.02,.098),(0,.103)],16),XF(0,HY+.18,HZ)),TRIM,0)
    # steel round the back of the head, sweeping out over the neck, with a gilt edge
    P=[];n=20; rows=[(.034,1.0,0),(-.05,1.0,0),(-.11,1.03,.0),(-.15,1.14,.012),(-.178,1.34,.03),(-.182,1.35,.03)]
    for y,k,b in rows:
        for i in range(n+1): a=math.pi*.5+.12+(math.pi-.24)*i/n; P.append((math.sin(a)*.166*k,HY+y-.012*(k>1.1)*abs(math.cos(a)),HZ+math.cos(a)*(.176*k+b)))
    F=[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(len(rows)-1) for i in range(n)]; A,B1,C=(Vector(P[i]) for i in F[n//2][:3]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).z>0 else F; uv=[[((i%(n+1))/n*.5,rows[i//(n+1)][0]) for i in f] for f in F]; t.add(P,F,METAL,0,uv=uv); t.add([(X*.97,y,HZ+(z-HZ)*.97) for X,y,z in P],[f[::-1] for f in F],METAL,0,tone=.5,uv=uv)
    e=P[-(n+1):]; t.put(tube(e,.0115,6),TRIM,0)
    BS=Surf(lambda u,v:H(u/.165,max(v,-.02),.012),lambda u,v:(0,HY+v,HZ)); armour(t,[(-.27,.034),(-.1,.036),(0,.036),(.1,.036),(.27,.034),(.272,-.028),(.2,-.034),(.1,-.03),(.05,-.034),(0,-.05),(-.05,-.034),(-.1,-.03),(-.2,-.034),(-.272,-.028)],BS,0,.009,.008,.002,TRIM,TRIM,step=.024,tone=.88,rtone=1.08)
    for k in(-1,1): # scrolling leaves along the brow
        for i in range(4): c=k*(.045+i*.052); engrave(x,[(c-.02*k,-.012),(c-.006*k,.018),(c+.012*k,.014),(c+.014*k,-.004),(c+.002*k,-.008)],BS,.0065,.004,0); engrave(x,[(c+.012*k,.012),(c+.03*k,.02)],BS,.005,.004,0); engrave(x,[(c+.01*k,-.006),(c+.03*k,-.014)],BS,.005,.004,0)
        engrave(x,[(0,.026),(k*.014,.004),(0,-.03)],BS,.0065,.004,0)
        CS=Surf(lambda u,v:(lambda p:(p[0]*(1-.08*smooth(-.06,-.2,v)),p[1],p[2]+.014*smooth(.18,.03,abs(u))))(H(u/.165,v,.01)),lambda u,v:(0,HY+v,HZ))
        armour(t,[(k*u,v) for u,v in [(.262,-.026),(.25,-.09),(.2,-.165),(.13,-.215),(.062,-.232),(.04,-.2),(.05,-.12),(.072,-.1),(.105,-.082),(.118,-.05),(.15,-.03)]],CS,0,.0105,.009,.003,TRIM,TRIM,step=.024,tone=.86,rtone=1.08)
        engrave(x,[(k*.09,-.2),(k*.09,-.15),(k*.13,-.12),(k*.16,-.08)],CS,.005,.004,0); engrave(x,[(k*.1,-.14),(k*.13,-.165),(k*.15,-.16)],CS,.0045,.004,0)
        p=H(k*1.62,-.004,.016); t.put(tf(lathe([(.031,-.014),(.031,.004),(.024,.01),(.017,.006),(.012,.013),(0,.0155)],14),XF(*p,0,0,-k*math.pi/2)),TRIM,0)
SHR=.62; SHS=Surf(lambda u,v:(math.sin(u/SHR)*SHR,v,(math.cos(u/SHR)-1)*SHR-.10*v*v),lambda u,v:(0,v,-9)); SHB=Surf(lambda u,v:(math.sin(u/SHR)*SHR,v,(math.cos(u/SHR)-1)*SHR-.10*v*v-.016),lambda u,v:(0,v,9))
def leaf9(x,S,u,v,a,L,w,s): # one laurel leaf in raised gold
    P=[];m=7
    for i in range(m): k=i/(m-1); P.append((u+math.sin(a)*L*k,v+math.cos(a)*L*k,math.sin(k*math.pi)**.8*w))
    c,s9=math.cos(a),math.sin(a); R=[(p[0]+c*p[2],p[1]-s9*p[2]) for p in P]+[(p[0]-c*p[2],p[1]+s9*p[2]) for p in P[-2:0:-1]]; V=[S(a9,b9,.0053) for a9,b9 in R]; V.append(S(u+s9*L*.5,v+c*L*.5,.0066)); n=len(R); F=[(i,(i+1)%n,n) for i in range(n)]; A,B1,C=(Vector(V[i]) for i in F[0]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).z<0 else F; x.add(V,F,TRIM,0)
def laurel(x,S,rx,ry,y0,k9=1.):
    for s in(-1,1):
        for k in range(8): a=.25+k*.31; X,Y=s*math.sin(a)*rx,y0-math.cos(a)*ry; leaf9(x,S,X,Y,s*(.85-k*.17),(.082-.003*k)*k9,.017*k9,s); leaf9(x,S,X,Y,-s*(.35+k*.09),(.066-.003*k)*k9,.014*k9,s)
        leaf9(x,S,s*.006,y0-ry-.01,s*2.2,.07*k9,.014*k9,s)
CUR=.40; SCS=Surf(lambda u,v:(math.sin(u/CUR)*CUR,v,(math.cos(u/CUR)-1)*CUR),lambda u,v:(0,v,-9)); SCB=Surf(lambda u,v:(math.sin(u/CUR)*CUR,v,(math.cos(u/CUR)-1)*CUR-.018),lambda u,v:(0,v,9))
def scutum(wreath):
    def f(t,x): # a tall bowed board: gilt rim, a shaped plate on every corner, a round boss
        W,Hh=.305,.53; o=rnd([(-W,-Hh),(W,-Hh),(W,Hh),(-W,Hh)],.05,3); armour(t,o,SCS,0,.03,.014,0,CLOTH,TRIM,step=.06,sink=.35); armour(t,[(u*.99,v*.99) for u,v in o],SCB,0,.02,.004,0,LEATHER,LEATHER2,step=.1)
        for a in(-1,1):
            for b in(-1,1): armour(t,[(a*(W-.02),b*(Hh-.02)),(a*(W-.115),b*(Hh-.02)),(a*(W-.1),b*(Hh-.05)),(a*(W-.065),b*(Hh-.065)),(a*(W-.05),b*(Hh-.1)),(a*(W-.02),b*(Hh-.12))],SCS,0,.008,.006,.007,TRIM,TRIM,step=.05,tone=.92); engrave(x,[(a*(W-.09),b*(Hh-.035)),(a*(W-.055),b*(Hh-.05)),(a*(W-.035),b*(Hh-.095))],SCS,.005,.012,0)
        t.put(tf(lathe([(.062,-.004),(.062,.008),(.052,.014),(.046,.012),(.04,.026),(.022,.038),(0,.042)],42),XF(*SCS(0,0,.004),math.pi/2)),TRIM,0)
        if wreath: laurel(x,SCS,.165,.215,.0,1.2)
        else:
            for a in(-1,1): engrave(x,[(a*.02,.42),(a*.19,.38),(a*.235,.2),(a*.235,-.2),(a*.19,-.38),(a*.02,-.42)],SCS,.009,.0045,0)
    return f
def spear(t,x): # ash shaft, leather grip, gilt collars, a long leaf of steel with a ridge down the middle
    t.put(loft([[-1.0,.0165,.0165],[-.2,.019,.019],[.9,.018,.018],[1.15,.016,.016]],14,caps=(1,1)),LEATHER,0,tone=1.25); t.put(loft([[-.13,.023,.023],[-.12,.025,.025],[.12,.025,.025],[.13,.023,.023]],14),LEATHER2,0)
    for y,h,r in((1.1,.05,.03),(1.17,.03,.026),(-.99,.06,.024)): t.put(tf(loft([[-h/2,r*.8,r*.8],[-h/2+.006,r,r],[h/2-.006,r,r],[h/2,r*.8,r*.8]],16,caps=(1,1)),XF(0,y,0)),TRIM,0)
    P=[];rows=[(1.18,.016,.013),(1.23,.03,.013),(1.29,.054,.014),(1.36,.05,.013),(1.46,.03,.01),(1.55,.0015,.001)]
    for y,w,d in rows: P+=[(w,y,0),(0,y,d),(-w,y,0),(0,y,-d)]
    t.add(P,[(j*4+i,(j+1)*4+i,(j+1)*4+(i+1)%4,j*4+(i+1)%4)[::-1] for j in range(len(rows)-1) for i in range(4)],METAL,0,tone=1.5,flat=True)
def tower(t,x): # tall, bowed, pointed below: planks under red leather, gilt rim, a laurel in gold leaf
    o=[]
    for i in range(30): a=i/30*TAU; X,Y=math.sin(a),math.cos(a); o.append((.285*math.copysign(abs(X)**.72,X)*(1 if Y>-.05 else max(0,1+Y+.05)**.62),.40+.055*Y if Y>.35 else .4193+(Y-.35)*.2 if Y>0 else .3493+Y*.86))
    armour(t,o,SHS,0,.034,.013,.0,CLOTH,TRIM,step=.05,sink=.35); armour(t,[(u*.99,v*.99) for u,v in o],SHB,0,.02,.004,.0,LEATHER,LEATHER2,step=.09)
    laurel(x,SHS,.128,.21,.02)
    t.put(tf(lathe([(.062,-.004),(.062,.008),(.052,.014),(.046,.012),(.04,.026),(.022,.038),(0,.042)],42),XF(*SHS(0,.03,.004),math.pi/2)),TRIM,0)
def gladius(t,x): blade(t,.74,.078,0,.2,.0095); guard(t,.092,.0165,.0,ends=True); grip(t,.15,.018); t.put(tf(sphere(.029,12,8),XF(0,-.1,0,0,0,0,.9,1,1.05)),TRIM,0)
exec(open('/home/claude/blend/build.py').read().split("def head_part")[0].split("from helms import *")[1]); 
exec("def head_part"+open('/home/claude/blend/build.py').read().split("def head_part")[1].split("def body")[0])
new('man',man,True); new('mhelm',lambda p,x:head_part(p,x,legion)); new('msword',gladius); new('mshield',tower); new('mscutum',scutum(1)); new('mplain',scutum(0)); new('mspear',spear)
for n,o in OB.items(): print(n,len(o.data.vertices),'v',sum(len(p.vertices)-2 for p in o.data.polygons),'tris')
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/blend/men.blend')
