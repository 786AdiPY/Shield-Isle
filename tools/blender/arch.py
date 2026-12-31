"""The archer of Shield Isles, after his sheet: a riveted cone of steel with a curtain of gilt scales, a short red cloak, light plate over a
red tunic, leather bracers and greaves, quiver on the back, a recurved bow."""
S0=open('/home/claude/blend/men.py').read(); exec(S0[:S0.index("exec(open('/home/claude/blend/build.py')")])
def coat(t,x): # the tunic: broad red panels with a gilt hem, ivory ones between
    fo=lambda a,y:.05*math.sin(a*9)*smooth(1.0,.65,y); t.put(loft([[y,SK(y)[0]-.012,SK(y)[1]-.012] for y in(.655,.67,.76,.85,.95,1.03)],44,fn=fo),CLOTH,hem,tone=lambda p:.78+.24*smooth(1.0,.72,p[1]))
    n=12
    for i in range(n):
        a=(i-n/2+.5)/n*TAU; u=a*.21; iv=i%2==0; w=.032 if iv else .058; y0=.67 if iv else .69
        armour(t,[(u-w*.8,1.0),(u+w*.8,1.0),(u+w*1.12,y0),(u-w*1.12,y0)],skirtS,hem,.0035,.0045,.002+.004*(not iv),IVORY if iv else CLOTH,IVORY if iv else CLOTH,step=.055,tone=.78 if iv else .92)
        if not iv: armour(t,[(u-w*1.08,y0+.03),(u+w*1.08,y0+.03),(u+w*1.13,y0+.004),(u-w*1.13,y0+.004)],skirtS,hem,.004,.005,.009,TRIM,TRIM,step=.07,tone=.9)
def quiver(t,x):
    M=XF(-.075,1.25,-.345,.10,0,.40); bn=lambda a,b,c:(1,1,0)
    t.put(tf(loft([[-.33,.043,.036],[-.325,.05,.042],[-.1,.056,.047],[.17,.062,.052],[.2,.063,.053],[.2,.054,.044],[.12,.05,.04]],16,caps=(1,1)),M),LEATHER,bn,tone=.95)
    for y,h,q in((.185,.035,.067),(-.05,.022,.0605),(-.31,.03,.053)): t.put(tf(loft([[y-h/2,q*.93,q*.78],[y-h/2+.004,q,q*.84],[y+h/2-.004,q,q*.84],[y+h/2,q*.93,q*.78]],16),M),LEATHER2 if y>-.2 else TRIM,bn)
    random.seed(2)
    for i in range(8):
        a=i/8*TAU; X,Z=math.sin(a)*.032*(i>0),math.cos(a)*.026*(i>0); L=.37+random.uniform(-.02,.03); q=M@XF(X,0,Z,random.uniform(-.05,.05),random.random()*3,random.uniform(-.05,.05)); t.put(tf(tube([(0,.1,0),(0,L+.02,0)],.0045,5),q),LEATHER2,bn,tone=1.3)
        for k in range(2):
            c,s=math.cos(k*math.pi/2),math.sin(k*math.pi/2); V=[tuple(q@Vector(p)) for p in((-.03*c,L-.1,-.03*s),(.03*c,L-.1,.03*s),(.03*c,L+.0,.03*s),(0,L+.02,0),(-.03*c,L+.0,-.03*s))]; t.add(V,[(0,1,2,3,4)],IVORY,bn,tone=1.3); t.add(V,[(4,3,2,1,0)],IVORY,bn,tone=1.3)
def archer(p,x):
    sg=lambda q:(lambda a:q if a>0 else -q); legs(p,x); recolour(p,0,lambda r,X,y,z:LEATHER if r==METAL and y<.405 else None); [bulk(q,0,sg(HX),0,lambda y:1.0+.03*smooth(.86,.62,y)) for q in(p,x)]; nv,nx,nf=len(p.v),len(x.v),len(p.f); arms(p,x); [bulk(q,k,sg(SHX),0,lambda y:1.+.02*smooth(1.42,1.26,y)) for q,k in((p,nv),(x,nx))]
    recolour(p,nf,lambda r,X,y,z:(CLOTH if y>1.2 else SKIN) if r==PANTS else LEATHER if r==METAL and y<1.18 else None)
    for s in(-1,1):
        X=s*.262; bn=lambda a,b,c,s=s:(1,3 if s>0 else 5,clamp((abs(a)-.2)/.2)*.45); p.put(tf(sphere(1,18,12,.55),XF(X,1.4,0,0,0,0,.132,.09,.13)),CLOTH,bn)
    coat(p,x); tunic(p,x); belts(p,x,False); k9=len(p.v); neck_head(p,x); fs={i for q in range(len(p.f)) if p.reg[q]!=CLOTH2 for i in p.f[q] if p.v[i][1]>1.56 and abs(p.v[i][0])<.2 and i>=k9}; p.tone=[a*.84 if i in fs else a for i,a in enumerate(p.tone)]
    cowl(p,x,CLOTH,False); cape(p,x,.66,.05); quiver(p,x)
def spangen(t,x): # four riveted plates to a point, a gilt band, and below it rows of gilt scales round cheeks and neck
    pr=table([(.03,.166,.177),(.07,.163,.173),(.12,.147,.155),(.17,.119,.125),(.22,.083,.087),(.27,.044,.046),(.305,.017,.018),(.315,.004,.004)]); ys=[.03,.07,.12,.17,.22,.27,.305,.315]
    t.put(tf(loft([[y,*pr(y)] for y in ys],28,caps=(0,1)),XF(0,HY,HZ)),METAL,0,tone=1.05)
    for i in range(6):
        a=i/6*TAU+math.pi/6*0; L=[(math.sin(a)*(pr(y)[0]+.003),HY+y,HZ+math.cos(a)*(pr(y)[1]+.003)) for y in(.03,.08,.13,.18,.23,.28,.305)]; t.put(tube(L,[.013,.0125,.0115,.010,.0085,.007,.006],6,flat=.6),TRIM,0)
        for y in(.09,.15,.21): x.put(tf(sphere(.0055,8,6),XF(math.sin(a)*(pr(y)[0]+.0105),HY+y,HZ+math.cos(a)*(pr(y)[1]+.0105))),TRIM,0,tone=1.2)
    t.put(tf(loft([[a,b,c] for a,b,c in ring(.012,.056,.166,.177,.0125)],36),XF(0,HY,HZ)),TRIM,0)
    for i in range(18): a=i/18*TAU; x.put(tf(sphere(.0055,8,6),XF(math.sin(a)*.1785,HY+.034,HZ+math.cos(a)*.1895)),TRIM,0,tone=1.25)
    t.put(tf(lathe([(.02,-.012),(.021,0),(.013,.008),(.012,.014),(.0205,.026),(.0205,.036),(.011,.048),(0,.051)],12),XF(0,HY+.31,HZ)),TRIM,0)
    op=.60; back=lambda a,v:(lambda k:(math.sin(a)*(.163+.012*v+.062*v**2.4),HY+.016-.212*v-.012*v*max(0,-math.cos(a)),HZ+math.cos(a)*(.173+.012*v+.05*v**2.4)-.012*v))(0)
    n=22; m=5; P=[back(op+(TAU-2*op)*i/n,j/m) for j in range(m+1) for i in range(n+1)]; F=[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(m) for i in range(n)]; t.add(P,F,LEATHER2,0,tone=.6); t.add([(X*.97,y,HZ+(z-HZ)*.97) for X,y,z in P],[f[::-1] for f in F],LEATHER2,0,tone=.45)
    R=6; K=27
    for r in range(R):
        for k in range(K):
            c=op+(TAU-2*op)*(k+.5+(r%2)*.5-.25)/K; v=(r+.02)/R; w=(TAU-2*op)/K*.55; h=1.42/R
            def q(da,dv,o): vv=min(1.05,v+dv); a=c+da; b=Vector(back(a,vv)); nr=Vector((math.sin(a),.35,math.cos(a))).normalized(); return tuple(b+nr*o)
            V=[q(-w,0,.003),q(w,0,.003),q(w,h*.62,.010),q(w*.55,h*.93,.013),q(0,h,.0135),q(-w*.55,h*.93,.013),q(-w,h*.62,.010),q(0,h*.5,.0135)]; f=[(7,j,(j+1)%7) for j in range(7)]; A,B1,C=(Vector(V[i]) for i in f[0]); f=[g9[::-1] for g9 in f] if (B1-A).cross(C-A).dot(Vector((math.sin(c),0,math.cos(c))))<0 else f; t.add(V,f,TRIM,0,tone=.72+.34*((k*7+r*5)%6)/6)
    for s in(-1,1): L=[(lambda p:(p[0]+s*.002,p[1],p[2]+.006))(back(s*op,j/6*1.02)) for j in range(7)]; t.put(tube(L,.0085,6),TRIM,0)
def bow(t,x): # held upright by the grip at the origin, belly to the archer (-z). The string is its own part
    L=[(0,-.66,.03),(0,-.64,-.005),(0,-.585,-.055),(0,-.5,-.07),(0,-.38,-.035),(0,-.24,.012),(0,-.1,.03),(0,0,.022),(0,.1,.03),(0,.24,.012),(0,.38,-.035),(0,.5,-.07),(0,.585,-.055),(0,.64,-.005),(0,.66,.03)]; t.put(tube([(a,b*1.0,c) for a,b,c in L],[.010,.012,.0145,.0175,.0205,.023,.0245,.025,.0245,.023,.0205,.0175,.0145,.012,.010],8,flat=.8),LEATHER,0,tone=1.3)
    t.put(loft([[-.062,.027,.027,0,.024],[-.056,.031,.031,0,.024],[.056,.031,.031,0,.024],[.062,.027,.027,0,.024]],12),LEATHER2,0)
    for y,z,q in((.1,.031,.03),(-.1,.031,.03),(.6,-.04,.0175),(-.6,-.04,.0175)): t.put(tf(loft([[-.012,q*.9,q*.9],[-.009,q,q],[.009,q,q],[.012,q*.9,q*.9]],12),XF(0,y,z,.0 if abs(y)<.3 else -.6*(1 if y>0 else -1))),TRIM,0)
def string(t,x): # two strands from the tips to the middle: its middle vertices follow the fingers. y>0 upper half
    for s in(-1,1): t.put(tube([(0,s*.625,-.022),(0,s*.001,-.022)],.0028,4),IVORY,lambda a,b,c:(16,18,1. if abs(b)<.3 else 0.),nouv=True,tone=.8)
def arrow(t,x): # lies along +y, the nock at the origin
    t.put(tube([(0,0,0),(0,.74,0)],.0048,6),LEATHER2,0,tone=1.4); t.add(*(lambda V:(V,[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,1,0)]))([(.014,.735,0),(0,.735,.006),(-.014,.735,0),(0,.735,-.006),(0,.81,0)]),METAL,0,tone=1.4,flat=True)
    for k in range(3): a=k*TAU/3; c,s=math.cos(a),math.sin(a); V=[(0,.03,0),(.022*c,.022,.022*s),(.022*c,.1,.022*s),(0,.125,0)]; t.add(V,[(0,1,2,3)],IVORY,0); t.add(V,[(3,2,1,0)],IVORY,0)
exec(open('/home/claude/blend/build.py').read().split("def head_part")[0].split("from helms import *")[1])
exec("def head_part"+open('/home/claude/blend/build.py').read().split("def head_part")[1].split("def body")[0])
new('archer',archer,True); new('ahelm',lambda p,x:head_part(p,x,spangen)); new('abow',bow); new('aarrow',arrow)
for n,o in OB.items(): print(n,len(o.data.vertices),'v',sum(len(p.vertices)-2 for p in o.data.polygons),'tris')
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/blend/arch.blend')
