"""The commander of Shield Isles, second build, after the detailed sheet: heroic proportions, heavy layered plates with broad gold borders,
a thick fur mantle with two lion clasps. t: what the game shows. x: what is only baked into the surface (engraving, rivets, stitches, lions)."""
from lib import *
import lib as lib9
HIP,THIGH,SHIN,WAIST,NECK,SHX,SHY,UPPER,FORE,HX=.97,.45,.43,.13,.44,.325,.37,.29,.27,.135
REST=[(0,HIP,0),(0,HIP+WAIST,0),(0,HIP+WAIST+NECK,.01),(SHX,HIP+WAIST+SHY,0),(SHX,HIP+WAIST+SHY-UPPER,0),(-SHX,HIP+WAIST+SHY,0),(-SHX,HIP+WAIST+SHY-UPPER,0),(HX,.95,0),(HX,.5,0),(HX,.07,0),(-HX,.95,0),(-HX,.5,0),(-HX,.07,0),(SHX,.945,0),(-SHX,.945,0)]
ELB=REST[4][1]; HY,HZ=1.735,.012; HEADC,HEADS=(0,1.585,.008),.8     # head and helmets are made life size, then brought to scale
g=lambda x,m,s:math.exp(-((x-m)/s)**2)
def table(R):
    def f(y):
        if y<=R[0][0]: return R[0][1:]
        for a,b in zip(R,R[1:]):
            if y<=b[0]: k=(y-a[0])/(b[0]-a[0]); k=k*k*(3-2*k)*.5+k*.5; return tuple(p+(q-p)*k for p,q in zip(a[1:],b[1:]))
        return R[-1][1:]
    return f
def waist(x,y,z): return (0,1,clamp((y-1.04)/.14))
def hem(x,y,z): return (0,7 if x>0 else 10,clamp((.97-y)/.34)*.6*clamp(abs(x)/.08))
def over(x,y,z): return (1,3 if x>0 else 5,clamp((abs(x)-.18)/.2)*.4)
def specks(x,S,u0,u1,v0,v1,n,bone,seed): # little places where the gilding was, or has worn through
    random.seed(seed)
    for i in range(n): u,v=random.uniform(u0,u1),random.uniform(v0,v1); a=random.random()*TAU; L=random.uniform(.004,.013); engrave(x,[(u,v),(u+math.cos(a)*L*.5+random.uniform(-.003,.003),v+math.sin(a)*L*.5),(u+math.cos(a)*L,v+math.sin(a)*L)],S,random.uniform(.0022,.0045),.0025,bone,2)
def medal(t,x,M,r,bone): # a turned gold clasp, a lion's face in the middle
    t.put(tf(lathe([(r*.96,-.012),(r,-.006),(r,.004),(r*.93,.0085),(r*.8,.0085),(r*.74,.004),(r*.7,.002),(0,.002)],28),M),TRIM,bone); dc=lathe([(r*.72,.0005),(r*.7,.004),(r*.5,.0065),(0,.008)],24); dc.uv=[[(a*2.6,b*2.6) for a,b in f] for f in dc.uv] if dc.uv else dc.uv; t.put(tf(dc,M),METAL,bone,tone=.62)
    k=r/.043; q=lambda px,py,pz,s,sx=1,sy=1,sz=1,tone=1.1:x.put(tf(sphere(s*k,18,12),M@XF(px*k,pz*k,-py*k,0,0,0,sx,sz,sy)),TRIM,bone,tone=tone)
    for i in range(13): a=i/13*TAU; q(math.sin(a)*.0225,math.cos(a)*.0225+.001,.0075,.0085,.8,1.0,.55,.85)
    q(0,.002,.0085,.0165,.95,1.12,.5); q(0,-.0095,.0125,.0085,1.,.8,.7,1.2); q(0,-.0045,.0165,.0042,1.2,.8,.7,.7); q(0,.0015,.0135,.004,.7,2.,.8,1.2)
    for s in(-1,1): q(s*.0065,.0048,.0125,.0034,1.3,.7,.6,.45); q(s*.0068,.0088,.0128,.0045,1.5,.5,.7,1.2); q(s*.0142,.0145,.0095,.005,1,1,.6,1.1); q(s*.0052,-.0115,.0142,.0042,1.1,.8,.6,1.2)
def band(t,rows,reg,bone,n=26,x=0,z=0,tone=1.): t.put(tf(loft(rows,n),XF(x,0,z)),reg,bone,tone=tone)
def ring(y0,y1,rx,rz,out,lip=.35): # the section of a rolled metal band standing out from what it holds
    h=y1-y0; return [[y0,rx-.004,rz-.004],[y0,rx+out*.7,rz+out*.7],[y0+h*lip*.5,rx+out,rz+out],[y1-h*lip*.5,rx+out,rz+out],[y1,rx+out*.7,rz+out*.7],[y1,rx-.004,rz-.004]]
def fold(P,F,amp,seed,f=(9,31)): return P,F
def legs(t,x):
    for s in(-1,1):
        X=s*HX;L=7 if s>0 else 10;S0=L+1;Fo=L+2; knee=lambda x,y,z:(L,S0,smooth(.58,.44,y))
        # trousers of heavy grey cloth, bunched over the knee
        fo=lambda a,y:.03*math.sin(a*2+y*44)*smooth(.8,.6,y)*smooth(.5,.56,y)+.022*math.sin(a*3-y*63+1)*smooth(.95,.6,y)+.05*g(y,.625,.028)*(.6+.4*math.sin(a*2+1))
        t.put(loft([[y,rx,rz,X,z] for y,rx,rz,z in[(.42,.07,.075,0),(.5,.078,.084,0),(.56,.086,.092,.004),(.6,.092,.098,.006),(.64,.094,.1,.004),(.69,.092,.099,.002),(.75,.096,.105,0),(.83,.1,.112,0),(.92,.092,.116,0),(1.0,.06,.11,0)]],22,fn=fo),PANTS,knee,tone=lambda p:.78+.22*smooth(.55,.72,p[1]))
        # tall boot
        cal=table([(.08,.064,.072),(.14,.061,.068),(.2,.067,.077),(.28,.078,.092),(.35,.083,.096),(.41,.081,.09),(.45,.08,.088)])
        t.put(loft([[y,*[r+.004 for r in cal(y)],X,-.012] for y in(.075,.1,.13,.17,.22,.28,.34,.4,.43)],22,fn=lambda a,y:.02*math.sin(a*2+y*70)*g(y,.12,.04)),LEATHER,S0,tone=.92)
        for y0,y1,o in((.405,.437,.010),(.165,.183,.006)): band(t,[[a,b,c,X,-.012] for a,b,c in ring(y0,y1,*cal((y0+y1)/2),o+.004)],LEATHER2 if y0<.3 else TRIM,S0)
        for y in(.174,.23,.3): t.put(tf(block(.024,.022,.012,.003),XF(X-s*.0,y,-.012-cal(y)[1]-.008)),TRIM,S0) if y<.2 else t.put(tf(block(.13,.018,.012,.004),XF(X,y,-.012-cal(y)[1]+.012)),LEATHER2,S0)
        # the foot: broad last, two folds of leather over the instep, a welted sole
        R=[(-.098,.034,.05,.05),(-.088,.05,.075,.052),(-.06,.061,.105,.055),(-.02,.062,.125,.062),(.02,.0615,.118,.058),(.05,.063,.1,.05),(.052,.0665,.103,.05),(.085,.068,.085,.044),(.087,.0715,.088,.044),(.12,.0725,.076,.04),(.15,.071,.068,.036),(.18,.064,.058,.032),(.202,.05,.046,.03),(.216,.026,.034,.027)]; P=[];F=[];U=[];n=18
        for j,(z,w,hh,c) in enumerate(R):
            for i in range(n):
                a=i/n*TAU; sx,cy=math.sin(a),math.cos(a); sx=math.copysign(abs(sx)**.75,sx); y=.028+(hh-.028)*(max(0,cy)**.8) if cy>0 else .028+.004*cy; bulge=1+.06*(cy<.3)*(cy>-.5); P.append((X+sx*w*bulge+s*.008*smooth(.05,.2,z),y,z)); U.append((i/n*w*5,z))
        for j in range(len(R)-1):
            for i in range(n): a=j*n+i;b=j*n+(i+1)%n; F.append((a,a+n,b+n,b))
        fu=[[(i/n*.33,R[j][0]),(i/n*.33,R[j+1][0]),((i+1)/n*.33,R[j+1][0]),((i+1)/n*.33,R[j][0])] for j in range(len(R)-1) for i in range(n)]; t.add(P,F,LEATHER,Fo,uv=fu); t.add([P[i] for i in range(n)],[tuple(range(n))],LEATHER,Fo); t.add([P[-n+i] for i in range(n)],[tuple(range(n))[::-1]],LEATHER,Fo)
        so=[(X+k*(w+.0095)+s*.008*smooth(.05,.2,z),z+(.008 if z>.2 else -.006 if z<-.09 else 0)) for k,l in((1,R),(-1,R[::-1])) for z,w,hh,c in l if not .05<z<.053 and not .086<z<.088]; m=len(so)
        for y0,y1,z0,z1,gr in((.0135,.031,-1,1,1),(0,.0135,-1,-.028,.985),(0,.0135,.03,1,.985)):
            q=[(px,z) for px,z in so if z0<=z<=z1]; mm=len(q); q=[(X+(px-X)*gr,z) for px,z in q]; Q=[(px,y,z) for y in(y0,y1) for px,z in q]; t.put(solid((Q,[tuple(range(mm)),tuple(range(2*mm-1,mm-1,-1))]+[(i,mm+i,mm+(i+1)%mm,(i+1)%mm) for i in range(mm)]),bevel=dict(width=.003,segments=1,limit_method='ANGLE',angle_limit=1.)),SOLE,Fo)
        bt=Surf(lambda u,v,X=X:(X+math.sin(u/.07)*(.066+(v-.1)*-.02),v,math.cos(u/.07)*.062+.004),lambda u,v,X=X:(X,v,0)); 
        t.put(tf(loft([[-.02,.068,.074],[-.008,.0735,.08],[.012,.0725,.079],[.02,.067,.073]],22),XF(X,.128,-.01,.1)),LEATHER2,S0); t.put(tf(lathe([(.017,0),(.017,.006),(.012,.009),(0,.0095)],12),XF(X+s*.074,.13,-.012,0,0,-s*math.pi/2)),TRIM,S0)
        # greave
        gv=Surf(lambda u,v,X=X:(X+math.sin(u/.088)*(cal(v)[0]+.014),v,-.012+math.cos(u/.088)*(cal(v)[1]+.016)+.016*g(u,0,.02)),lambda u,v,X=X:(X,v,-.012))
        armour(t,rnd([(-.108,.402),(.108,.402),(.112,.3),(.098,.2),(.082,.158),(.03,.142),(0,.128),(-.03,.142),(-.082,.158),(-.098,.2),(-.112,.3)],.012,1),gv,S0,.0145,.008,tone=.95,step=.034)
        engrave(x,[(0,.38),(0,.3),(0,.18)],gv,.003,.004,S0,taper=True)
        for k in(-1,1): engrave(x,[(k*.05,.2),(k*.066,.215),(k*.058,.235),(k*.04,.225),(k*.045,.205)],gv,.004,.003,S0); engrave(x,[(k*.02,.37),(k*.055,.345),(k*.07,.3),(k*.06,.255)],gv,.003,.003,S0)
        specks(x,gv,-.07,.07,.2,.37,9,S0,3+s)
        # knee: one big pointed cup that stands well forward
        kn=Surf(lambda u,v,X=X:(X+math.sin(u/.088)*(.096+.012*g(v,.5,.07)),v,.004+math.cos(u/.088)*(.1+.03*g(v,.51,.055))+.012*g(u,0,.022)*smooth(.6,.55,v)),lambda u,v,X=X:(X,v,0))
        armour(t,rnd([(0,.608),(.06,.588),(.092,.54),(.086,.48),(.05,.44),(0,.408),(-.05,.44),(-.086,.48),(-.092,.54),(-.06,.588)],.01,1),kn,S0,.0165,.0105,.004,tone=1.12,step=.03)
        engrave(x,[(0,.58),(0,.52),(0,.45)],kn,.0034,.008,S0)
        for k in(-1,1): engrave(x,[(k*.012,.5),(k*.035,.515),(k*.055,.545),(k*.05,.56)],kn,.0036,.007,S0); p=kn(k*.105,.515,.004); t.put(tf(lathe([(.026,-.012),(.026,.004),(.021,.008),(.014,.008),(.012,.005),(.009,.009),(0,.0105)],16),XF(*p,0,0,-k*math.pi/2+k*.25)),TRIM,S0)
        specks(x,kn,-.05,.05,.46,.56,5,S0,9+s)
def arms(t,x):
    for s in(-1,1):
        X=s*SHX;U=3 if s>0 else 5;L=U+1;Hd=13 if s>0 else 14; elbow=lambda x,y,z:(U,L,smooth(ELB+.055,ELB-.055,y))
        fo=lambda a,y:.035*math.sin(a*2+y*58)*smooth(1.42,1.3,y)+.03*math.sin(a*3-y*80)*g(y,1.24,.05)
        t.put(loft([[y,rx,rz,X,z] for y,rx,rz,z in[(1.1,.056,.06,0),(1.15,.06,.064,0),(1.19,.063,.067,-.002),(1.23,.068,.072,0),(1.28,.073,.078,.003),(1.34,.078,.084,.003),(1.4,.08,.087,0),(1.47,.076,.084,0)]],20,fn=fo),PANTS,elbow,tone=.9)
        # leather cuff, then the vambrace: a flared tube of steel with a heavy band at each end
        t.put(loft([[1.12,.067,.071,X],[1.165,.072,.076,X],[1.19,.075,.079,X],[1.195,.071,.075,X],[1.185,.062,.066,X]],20),LEATHER,L)
        vr=table([(.955,.047,.053),(1.0,.053,.06),(1.06,.061,.069),(1.12,.071,.079),(1.16,.077,.085)])
        band(t,[[y,*vr(y),X] for y in(.955,.98,1.01,1.05,1.09,1.13,1.15)],METAL,L,24,tone=.95); band(t,[[a,b,c,X] for a,b,c in ring(1.132,1.17,*vr(1.15),.0125)],TRIM,L,26); band(t,[[a,b,c,X] for a,b,c in ring(.957,.985,*vr(.97),.0105)],TRIM,L,24)
        va=Surf(lambda u,v,X=X,s=s:(X+s*math.cos(u/.065)*(vr(v)[0]+.001),v,math.sin(u/.065)*(vr(v)[1]+.001)),lambda u,v,X=X:(X,v,0))
        armour(t,[(-.052,1.128),(.052,1.128),(.045,.99),(-.045,.99)],va,L,.011,.0065,.002,tone=1.08,step=.04)
        for k in(-1,1): engrave(x,[(k*.004,1.03),(k*.012,1.06),(k*.028,1.085),(k*.036,1.112)],va,.0055,.004,L); engrave(x,[(k*.003,1.0),(k*.014,1.015),(k*.026,1.02)],va,.0035,.004,L); engrave(x,[(k*.01,1.075),(k*.02,1.1),(k*.018,1.118)],va,.003,.004,L)
        engrave(x,[(0,1.0),(0,1.04),(0,1.09),(0,1.12)],va,.003,.004,L); specks(x,va,-.03,.03,1.0,1.11,5,L,21+s)
        # glove: a real fist round a grip that runs forward
        gx,gy,gz=X-s*.007,.868,.02; hb=lambda x,y,z:(L,Hd,smooth(.965,.94,y))
        t.put(loft([[.915,.043,.05,X,.012],[.94,.046,.053,X,.006],[.968,.047,.052,X,.002]],18),LEATHER2,hb); t.put(tf(block(.05,.088,.096,.02,3),XF(X+s*.014,.9,.018)),LEATHER2,Hd)
        for i in range(4):
            z=gz-.036+i*.0245; r=[.0135,.0145,.014,.0122][i]; arc=[.62,-.05,-.7,-1.35,-2.05,-2.8,-3.45]; t.put(tube([(gx+math.cos(a)*s*.031,gy+math.sin(a)*.031,z) for a in arc],[r*1.12,r*1.05,r*1.12,r*.98,r*1.06,r*.94,r*.7],9),LEATHER2,Hd,tone=1.12)
            t.put(tf(block(.012,.02,.021,.005),XF(gx+s*.0455,gy-.004,z,0,0,s*.12)),LEATHER2,Hd,tone=.82)
        t.put(tube([(X+s*.006,.918,.055),(X-s*.02,.905,.076),(X-s*.04,.885,.07),(X-s*.04,.862,.052)],[.018,.0172,.0155,.011],9),LEATHER2,Hd,tone=1.12)
        hp=Surf(lambda u,v,X=X,s=s:(X+s*(.0435+.004*math.cos(u*22)-.02*smooth(.93,.96,v)*0),v,.018+u),lambda u,v,X=X:(X,v,.018)); armour(t,rnd([(-.043,.945),(.043,.945),(.05,.905),(.03,.872),(-.03,.872),(-.05,.905)],.008,1),hp,Hd,.0105,.007,.002,tone=1.05,step=.05); engrave(x,[(-.02,.93),(0,.89),(.02,.93)],hp,.004,.003,Hd)
        # pauldron: three broad lames hanging one under the other
        pr=table([(1.215,.115,.127),(1.27,.124,.138),(1.33,.13,.14),(1.38,.12,.12),(1.42,.095,.092),(1.45,.065,.064),(1.475,.032,.034)]); pad=lambda x,y,z:(1,U,.5+.45*clamp((1.46-y)/.18))
        pa=Surf(lambda u,v,X=X,s=s:(X-s*.018+s*math.cos(u/.14)*pr(v)[0],v,math.sin(u/.14)*pr(v)[1]),lambda u,v,X=X,s=s:(X-s*.03,v,0))
        for k,(y0,y1,w,o,bw,dip) in enumerate([(1.228,1.305,.175,0,.0165,.014),(1.29,1.378,.195,.0095,.0185,.018),(1.35,1.462,.205,.017,.02,.022)]):
            po=[(-w,y0-dip*.2),(-w*.6,y0+.004),(0,y0-dip*.45),(w*.6,y0+.004),(w,y0-dip*.2),(w*.93,(y0+y1)/2),(w*.8,y1-.008),(w*.3,y1),(-w*.3,y1),(-w*.8,y1-.008),(-w*.93,(y0+y1)/2)]; armour(t,po,pa,pad,bw,.0095,o,tone=[.92,1.,1.12][k],step=.042)
            for q in(-1,1): engrave(x,[(q*.02,y0+.034),(q*.06,y0+.03),(q*.1,y0+.04),(q*.13,y0+.034)],pa,.0036,o+.004,pad); 
        specks(x,pa,-.13,.13,1.26,1.4,10,pad,31+s)
SK=table([(.6,.306,.256),(.7,.29,.24),(.82,.264,.213),(.93,.23,.182),(1.02,.198,.157),(1.06,.188,.15)])
skirtS=Surf(lambda u,v:(math.sin(u/.21)*SK(v)[0],v,math.cos(u/.21)*SK(v)[1]))
def skirt(t,x):
    fo=lambda a,y:.045*math.sin(a*13)*smooth(1.0,.65,y); t.put(loft([[y,SK(y)[0]-.016,SK(y)[1]-.016] for y in(.645,.66,.72,.8,.88,.96,1.03)],60,fn=fo),CLOTH2,hem,tone=lambda p:.75+.25*smooth(1.0,.72,p[1]))
    def tas(a0,a1,y0,y1,skew=0.,o=.004,tone=1.,key=0): # one heavy skirt plate
        u0,u1=a0*.21,a1*.21; w=u1-u0; m=(u0+u1)/2; armour(t,[(u0+w*.05,y1),(u1-w*.05,y1),(u1,(y0+y1)/2),(u1,y0-skew),(m,y0),(u0,y0+skew),(u0,(y0+y1)/2)],skirtS,hem,.0215,.0105,o,tone=tone,step=.045)
        for px,py,q in((u0+.036,y0+skew+.04,1),(u1-.036,y0-skew+.04,-1)): engrave(x,[(px,py+.028),(px+q*.002,py+.006),(px+q*.02,py)],skirtS,.0045,o+.004,hem); engrave(x,[(px+q*.006,py+.016),(px+q*.014,py+.024),(px+q*.022,py+.02)],skirtS,.003,o+.004,hem)
        engrave(x,[(m,y1-.06),(m-.0,y0+.13),(m,y0+.06)],skirtS,.0022,o+.0035,hem); specks(x,skirtS,u0+.03,u1-.03,y0+.05,y1-.06,6,hem,int(a0*90)+key)
    for s in(-1,1):
        A=lambda a,b:(min(s*a,s*b),max(s*a,s*b)); tas(*A(.25,1.08),.63,1.015,s*-.012,.006,1.); tas(*A(1.24,1.98),.665,1.01,0,.004,.92); tas(*A(2.12,2.95),.665,1.01,0,.004,.92)
    def cloth(a0,a1,y0,y1,o,bot=.03): # red cloth between them, a deep gold hem
        u0,u1=a0*.21,a1*.21; armour(t,[(u0,y1),(u1,y1),(u1,y0),((u0+u1)/2,y0-.006),(u0,y0)],skirtS,hem,.007,.005,o,CLOTH,TRIM,step=.045,rtone=.95); m=(u0+u1)/2; w=(u1-u0)
        armour(t,[(u0-.003,y0+bot+.02),(u0+w*.18,y0+bot),(u1-w*.18,y0+bot),(u1+.003,y0+bot+.02),(u1+.003,y0-.004),(m,y0-.012),(u0-.003,y0-.004)],skirtS,hem,.0075,.008,o+.004,TRIM,TRIM,step=.045,tone=.82); engrave(x,[(u0+w*.25,y0+.014),(m,y0+.004),(u1-w*.25,y0+.014)],skirtS,.0035,o+.008,hem)
    cloth(-.2,.2,.64,1.0,.0155); 
TR=table([(.97,.19,.152),(1.03,.187,.149),(1.08,.187,.149),(1.13,.193,.152),(1.19,.209,.161),(1.26,.231,.171),(1.33,.245,.176),(1.39,.243,.17),(1.44,.226,.156),(1.485,.18,.13),(1.52,.12,.1)])
def torsoS(o=0.):
    def f(u,v):
        a=u/.225; rx,rz=TR(v); f=smooth(1.5,.9,abs(a)); k=.012*f*g(v,1.35,.07)*g(abs(a),.5,.45)-.006*f*g(a,0,.1)*g(v,1.34,.1)+.006*smooth(1.8,2.4,abs(a))*g(v,1.36,.1); return (math.sin(a)*(rx+k+o),v,math.cos(a)*(rz+k+o))
    return Surf(f)
def upper(t,x): # shared by every kingdom: the bright pointed breast collar with the emblem
    S=torsoS(.013); f=S.f; S=Surf(lambda u,v:(lambda p:(p[0],p[1],p[2]+.012*g(u,0,.028)))(f(u,v)))
    armour(t,[(0,1.282),(.07,1.325),(.15,1.372),(.235,1.418),(.262,1.47),(.2,1.5),(.1,1.5),(.052,1.482),(0,1.44),(-.052,1.482),(-.1,1.5),(-.2,1.5),(-.262,1.47),(-.235,1.418),(-.15,1.372),(-.07,1.325)],S,1,.0235,.012,.004,tone=1.4,step=.035)
    E=[[(0,1.432),(0,1.4),(0,1.368)],[(0,1.415),(.013,1.4),(0,1.382),(-.013,1.4),(0,1.415)]]
    for k in(-1,1): E+=[[(k*.004,1.412),(k*.024,1.428),(k*.05,1.433),(k*.074,1.448)],[(k*.006,1.404),(k*.026,1.412),(k*.046,1.413)],[(k*.004,1.38),(k*.016,1.37),(k*.026,1.377)],[(k*.05,1.36),(k*.09,1.385),(k*.135,1.4)],[(k*.16,1.43),(k*.18,1.45),(k*.17,1.47)]]
    for q in E: engrave(x,q,S,.0068 if abs(q[0][0])<.01 else .0045,.008,1)
    q=[S(px,py,.009) for px,py in[(0,1.432),(.014,1.404),(0,1.366),(-.014,1.404)]]; c=S(0,1.404,.016); t.add(q+[c],[(0,4,1),(1,4,2),(2,4,3),(3,4,0)],TRIM,1,flat=True); specks(x,S,-.16,.16,1.38,1.46,7,1,71)
    # leather yoke straps running up under the fur
    B9=torsoS(.004); 
    for k in(-1,1): armour(t,[(k*.215,1.12),(k*.25,1.12),(k*.27,1.3),(k*.262,1.42),(k*.225,1.42),(k*.232,1.3)],B9,waist,.004,.005,.016,LEATHER,LEATHER2,step=.05); t.put(tf(hoop(.021,.015,.0042,14),XF(*B9(k*.245,1.21,.026),math.pi/2,k*1.05,0)),TRIM,waist)
def torso_plate(t,x):
    S=torsoS(.004); t.put(loft([[y,*TR(y)] for y in(.97,1.05,1.12,1.2,1.28,1.35,1.42,1.48,1.52)],30),PANTS,waist,tone=.8)
    fr=[(-.345,1.165),(-.24,1.142),(-.12,1.158),(0,1.2),(.12,1.158),(.24,1.142),(.345,1.165),(.352,1.26),(.31,1.36),(.27,1.43),(.18,1.47),(-.18,1.47),(-.27,1.43),(-.31,1.36),(-.352,1.26)]; armour(t,fr,S,waist,.0185,.0095,.002,tone=.9,step=.04)
    armour(t,[(math.pi*.225+u,v) for u,v in fr],S,waist,.0185,.0095,.002,tone=.9,step=.05)
    for k in(-1,1): # the crossing bands
        armour(t,[(k*.33,1.232),(k*.33,1.272),(k*.19,1.322),(k*.085,1.35),(k*.065,1.315),(k*.17,1.283)],S,waist,.0105,.0075,.009,tone=1.02,step=.04)
        engrave(x,[(k*.05,1.29),(k*.07,1.262),(k*.075,1.23),(k*.06,1.205)],S,.0065,.004,waist); engrave(x,[(k*.075,1.24),(k*.092,1.232),(k*.105,1.24)],S,.0045,.004,waist); engrave(x,[(k*.16,1.25),(k*.2,1.225),(k*.215,1.19)],S,.0042,.004,waist); engrave(x,[(k*.12,1.19),(k*.16,1.196),(k*.18,1.21)],S,.0035,.004,waist)
        for v in(1.18,1.245,1.3): x.put(tf(sphere(.0045,10,7),XF(*S(k*.325,v,.012))),TRIM,waist)
    engrave(x,[(0,1.285),(0,1.25),(0,1.225)],S,.0035,.004,waist); specks(x,S,-.24,.24,1.17,1.3,22,waist,5)
def torso_scale(t,x):
    t.put(loft([[y,*TR(y)] for y in(.97,1.05,1.12,1.2,1.28,1.35,1.42,1.48,1.52)],30),LEATHER2,waist); S=torsoS(.004); n=26
    for r in range(7):
        y=1.165+r*.043
        for k in range(n):
            a=(k+r%2*.5)/n*TAU; u=(a if a<math.pi else a-TAU)*.225; w=.0285; p=lambda du,dv,h:S(u+du*w,y+dv,h); P=[p(-.95,.026,.003),p(.95,.026,.003),p(.95,-.01,.0065),p(.62,-.026,.009),p(0,-.034,.0105),p(-.62,-.026,.009),p(-.95,-.01,.0065),p(0,-.002,.0125)]; f=[(7,j,(j+1)%7) for j in range(7)]; A,B1,C=(Vector(P[i]) for i in f[0]); f=[q[::-1] for q in f] if (B1-A).cross(C-A).dot(S.n(u,y))<0 else f
            t.add(P,f,METAL,waist,tone=.82+.3*((k*7+r*5)%6)/6,flat=True); x.put(tf(sphere(.0032,8,6),XF(*p(0,.012,.012))),TRIM,waist)
    band(t,ring(1.125,1.15,*[q+.002 for q in TR(1.137)],.013),TRIM,waist,40)
def belts(t,x,back=True):
    c=lambda y,o:[y,TR(y)[0]+o,TR(y)[1]+o]
    t.put(loft([c(.985,.004),c(1.0,.012),c(1.08,.013),c(1.12,.011),c(1.148,.009),c(1.15,.002)],40),LEATHER,waist,tone=.8); S=torsoS(.013)
    armour(t,[(-.2,1.118),(-.1,1.132),(0,1.172),(.1,1.132),(.2,1.118),(.2,1.085),(-.2,1.085)],S,waist,.006,.006,.0,LEATHER,LEATHER2,step=.045,tone=.9)
    # the broad command belt
    t.put(loft([c(1.03,.014),c(1.031,.0235),c(1.036,.0255),c(1.084,.0255),c(1.089,.0235),c(1.09,.014)],48),LEATHER,0); Sb=torsoS(.0255)
    for v in(1.0375,1.0825):
        for k in range(64): u=(k/64-.5)*TAU*.225; engrave(x,[(u,v),(u+.012,v)],Sb,.0024,.0006,0,1,False) if False else x.put(tf(sphere(.0021,6,4),XF(*Sb(u,v,.0004))),LEATHER2,0,tone=1.5)
    for u in(-.34,-.175,-.105,.105,.175,.34):
        p=Sb(u,1.06,.003); a=u/.225; t.put(tf(block(.026 if abs(u)>.12 else .02,.07,.013,.004),XF(*p,0,math.atan2(math.sin(a)*TR(1.06)[1],math.cos(a)*TR(1.06)[0]))),LEATHER2,0)
        if abs(u)>.12: x.put(tf(sphere(.0048,10,7),XF(*Sb(u,1.06,.0105))),TRIM,0)
    for u in(-.27,-.24,.24,.27): x.put(tf(sphere(.0042,8,6),XF(*Sb(u,1.06,.001))),TRIM,0)
    medal(t,x,XF(0,1.06,Sb(0,1.06)[2]+.014,math.pi/2),.051,0)
    # a second, pointed belt hangs under it
    armour(t,[(-.235,1.032),(-.225,.995),(-.12,.985),(-.055,.965),(0,.935),(.055,.965),(.12,.985),(.225,.995),(.235,1.032)],Surf(lambda u,v:(math.sin(u/.21)*(SK(v)[0]+.018),v,math.cos(u/.21)*(SK(v)[1]+.02))),0,.0065,.006,.006,LEATHER,LEATHER2,step=.045)
    t.put(loft([[.99,SK(.99)[0]+.014,SK(.99)[1]+.014],[.992,SK(.99)[0]+.021,SK(.99)[1]+.021],[1.026,SK(1.02)[0]+.021,SK(1.02)[1]+.021],[1.03,SK(1.02)[0]+.012,SK(1.02)[1]+.012]],40),LEATHER,0,tone=.85)
    for px,py,pz,w,h,d,ry in[(-.236,.93,.142,.12,.13,.07,-1.02),(.268,.94,.088,.085,.1,.058,1.2),(-.17,.94,-.195,.1,.1,.055,-2.5)][:3 if back else 2]:
        M=XF(px,py,pz,-.08,ry); t.put(tf(block(w,h,d,.024,4,1),M),LEATHER,0,tone=.95); t.put(tf(block(w*1.07,h*.44,d*1.16,.014,3),M@XF(0,h*.27,.001)),LEATHER,0,tone=1.12); t.put(tf(block(w*1.11,.017,d*1.22,.005),M@XF(0,h*.44,.001)),TRIM if w>.1 else LEATHER2,0); t.put(tf(block(.02,h*.5,.011,.004),M@XF(0,h*.12,d*.6)),LEATHER2,0); x.put(tf(sphere(.007,10,7),M@XF(0,-h*.02,d*.67)),TRIM,0)
        for k in(-1,1): x.put(tf(sphere(.0055,8,6),M@XF(k*w*.36,h*.2,d*.57)),TRIM,0)
def scabbard(t,x,M=None):
    M=M or XF(.31,1.0,-.075,.42,0,-.03); L=.76
    t.put(tf(loft([[-L,.013,.008],[-L+.03,.03,.012],[-L*.6,.0355,.0155],[-.05,.038,.0175],[.02,.039,.0185]],16,caps=(1,1)),M),LEATHER2,0)
    for y,h,k in[(-.0,.055,1.14),(-.2,.032,1.13),(-L+.06,.12,1.15)]: r=.0385 if y>-.3 else .031; t.put(tf(loft([[y-h/2,r*(.62 if y<-.5 else 1),.016],[y-h/2,r*k*(.62 if y<-.5 else 1),.0185],[y+h/2,r*k,.0195],[y+h/2,r,.016]],16,caps=(1,0)),M),TRIM,0)
    t.put(tf(block(.02,.1,.012,.004),M@XF(-.0,.03,.03,-.5)),LEATHER,0)
def head_xf(t0,f): # everything above the neck is made life size and then brought to scale
    n0=len(t0.v); f(); c=Vector(HEADC)
    for i in range(n0,len(t0.v)): t0.v[i]=tuple(c+(Vector(t0.v[i])-c)*HEADS)
def neck_head(t,x):
    t.put(loft([[1.47,.07,.074],[1.53,.064,.068,0,.002],[1.58,.057,.062,0,.006],[1.63,.055,.06,0,.008]],18),SKIN,lambda x,y,z:(1,2,smooth(1.5,1.6,y)),tone=.7)
    # scarf: thick rolls of cloth, no two alike
    for y,rx,rz,q,tl,tz,k in[(1.512,.102,.096,.03,-.16,.05,0),(1.542,.09,.085,.03,.1,-.07,1),(1.572,.08,.076,.026,-.05,.08,2)]:
        P=[(math.sin(a)*rx*(1+.03*math.sin(a*3+k)),.006*math.sin(a*2+k*2),math.cos(a)*rz*(1+.03*math.cos(a*2+k))) for a in[i/26*TAU for i in range(26)]]; t.put(tf(tube(P,[q*(1+.16*math.sin(i*1.1+k)) for i in range(26)],11,closed=True,flat=.85),XF(0,y,.008,tl,0,tz)),CLOTH2,lambda x,y,z:(1,2,clamp((y-1.53)/.1)*.45),tone=1.05-.12*k)
    head_xf(t,lambda:face9(t))
# ---------- The head: a skull, not a ball. For each height: half width, how far the face stands forward, how far the back of the head goes back
SKULL=table([(-.163,.016,.052,.02),(-.156,.036,.082,.03),(-.143,.053,.098,.05),(-.125,.0705,.1045,.068),(-.105,.081,.104,.082),(-.083,.0865,.1035,.092),(-.06,.0935,.104,.103),(-.034,.0985,.107,.115),(-.008,.0975,.1055,.122),(.018,.0985,.112,.127),(.045,.1005,.1135,.129),(.075,.097,.107,.124),(.1,.086,.09,.11),(.122,.066,.064,.084),(.138,.04,.036,.052),(.146,.004,.004,.006)])
def skull(px,py,pz,grow=0.,drop=0.): # a direction from the middle of the head: the point of the face that lies there. Heights are measured from the eyes
    y=py*.1545-.0085; w,fz,bz=SKULL(y); r=math.hypot(px,pz); s,c=(px/r,pz/r) if r>1e-7 else (0,1); n=2.35 if c>0 else 2.05; k=(abs(s)**n+abs(c)**n)**(-1/n); X=s*k*w; Z=c*k*(fz if c>0 else bz); f=clamp(c*1.25)**.7; a=abs(X)
    if c>0:
        Z+=f*(.0085*g(a,.03,.024)*g(y,.0245,.0095)+.004*g(X,0,.012)*g(y,.028,.012)                     # brow
          -.0165*g(a,.0365,.0195)*g(y,-.003,.0145)                                                      # eye sockets
          +.0165*g(X,0,.0088)*g(y,.004,.02)+.0195*g(X,0,.0105)*g(y,-.024,.0165)+.0265*g(X,0,.0145)*g(y,-.0425,.0118)+.0135*g(a,.0155,.0068)*g(y,-.0475,.0078) # bridge, ridge, tip, wings
          -.005*g(a,.0085,.004)*g(y,-.0555,.004)                                                        # nostrils
          +.0095*g(a,.064,.019)*g(y,-.026,.0135)-.0075*g(a,.056,.016)*g(y,-.071,.02)                      # cheekbone, hollow cheek
          -.0042*g(a,.036-.32*(y+.06),.0052)*smooth(-.044,-.056,y)*smooth(-.094,-.08,y)                  # the fold from nose to mouth
          +.0068*g(X,0,.03)*g(y,-.075,.019)-.0032*g(X,0,.004)*g(y,-.0635,.006)                            # the mouth stands forward, the groove above it
          +.0062*g(a,.0085,.0135)*g(y,-.0725,.0048)+.0078*g(X,0,.0165)*g(y,-.0858,.0056)-.0062*g(X,0,.0275)*g(y,-.079,.0026)-.003*g(a,.03,.005)*g(y,-.0785,.006) # lips and the line between them
          -.0062*g(X,0,.024)*g(y,-.0995,.0066)+.0105*g(X,0,.0195)*g(y,-.1255,.0135)-.002*g(X,0,.0035)*g(y,-.128,.008)) # under the lip, chin
        X*=1+.03*g(y,-.026,.014)*f
    X*=1+.045*g(y,-.098,.017)*g(c,.18,.42)-.03*g(y,.03,.03)*g(c,.45,.3) # the corner of the jaw, the temples
    q=Vector((X,y,Z)); 
    if grow: q=q+Vector((X,(y+.03)*.5,Z)).normalized()*grow
    return (q.x,HY-.012+q.y-drop*smooth(-.09,-.16,y),HZ+q.z)
def headgrid(lon,lat): # finer in front and round eyes, nose and mouth
    ys=[]; tot=0; w=[]; k=400
    for i in range(k): y=-.163+(i+.5)/k*.309; w.append(1+1.7*g(y,-.03,.05)+.8*smooth(.12,.146,y)+.8*smooth(-.145,-.163,y)); tot+=w[-1]
    ac=0;j=1
    for i in range(k):
        ac+=w[i]
        while j<lat and ac>=tot*j/lat: ys.append(-.163+(i+1)/k*.309); j+=1
    P=[(0,-1,0)];
    for y in ys:
        py=max(-.999,min(.999,(y+.0085)/.1545))
        for i in range(lon): u=(i/lon*2-1)*math.pi; a=u-.62*math.sin(u); P.append((math.sin(a),py,math.cos(a)))
    P.append((0,1,0)); n=len(ys); F=[(0,1+(i+1)%lon,1+i) for i in range(lon)]+[(1+j*lon+i,1+j*lon+(i+1)%lon,1+(j+1)*lon+(i+1)%lon,1+(j+1)*lon+i) for j in range(n-1) for i in range(lon)]+[(1+(n-1)*lon+i,1+(n-1)*lon+(i+1)%lon,len(P)-1) for i in range(lon)]
    U=[];h=[-.163]+[y for y in ys]+[.146]
    for q,f in enumerate(F):
        c=(q%lon)/lon; o=[]
        for i in f:
            if i==0: o.append(((c+.5/lon)*.6,-.163))
            elif i==len(P)-1: o.append(((c+.5/lon)*.6,.146))
            else: x=(i-1)%lon; x=lon if x==0 and q%lon==lon-1 else x; o.append((x/lon*.6,h[1+(i-1)//lon]))
        U.append(o)
    return P,F,U
def on_face(x,y): # how far forward the face is at this place
    best=None; k=0.
    for i in range(60): a=(i/59)*1.2*(1 if x>=0 else -1); p=skull(math.sin(a),(y+.0085)/.1545,math.cos(a)); d=abs(p[0]-x); best=(d,p[2]) if best is None or d<best[0] else best
    return best[1]
def face9(t):
    P,F,UV=headgrid(48,38) if lib9.DET>.5 else headgrid(36,30); ty=lambda y:y-(HY-.012); Q=[skull(*p) for p in P]
    def tone(p):
        y,a,fr=ty(p[1]),abs(p[0]),smooth(.02,.09,p[2]-HZ); s=.9-.17*g(a,.0365,.017)*g(y,-.002,.012)*fr-.1*smooth(-.052,-.085,y)*smooth(.02,-.09,abs(y+.095)-.05)*fr-.1*smooth(.075,.1,y)-.12*smooth(-.12,-.16,y) # shadow under the brow, a day or two of beard, cropped hair
        return s+.06*g(a,.064,.02)*g(y,-.03,.014)*fr+.05*g(p[0],0,.014)*g(y,-.042,.012)*fr
    t.add(Q,F,SKIN,2,tone=tone,uv=UV)
    for s in(-1,1):
        ex,ey=s*.0362,-.0035; ez=on_face(ex,ey)-HZ-.0052
        t.put(tf(sphere(.0136,14,10),XF(ex,HY-.012+ey,HZ+ez)),EYE,2,nouv=True,tone=.72); t.put(tf(sphere(.0066,12,8),XF(ex,HY-.0128+ey,HZ+ez+.0108,0,0,0,1,1,.55)),PUPIL,2,nouv=True)
        t.put(tf(sphere(.0152,14,10,.36),XF(ex,HY-.0108+ey,HZ+ez,.36,0,s*.12)),SKIN,2,nouv=True,tone=.74); t.put(tf(sphere(.0147,14,10,.25),XF(ex,HY-.0132+ey,HZ+ez,2.72)),SKIN,2,nouv=True,tone=.8)
        t.put(tube([(s*x,HY-.012+y,on_face(s*x,y)+.0004) for x,y in((.064,.0165),(.05,.0245),(.033,.0245),(.017,.0185))],[.002,.0044,.0052,.0034],7,flat=.6),HAIR,2,nouv=True,tone=1.05)
        E9=XF(s*.0985,HY-.034,HZ-.006,0,s*.42,s*-.08); t.put(tf(sphere(.029,14,10),E9@XF(0,0,0,0,0,0,.3,1.12,.66)),SKIN,2,tone=.84); t.put(tf(tube([(.004*s,math.cos(a)*.029,math.sin(a)*.0175) for a in[i/12*4.9-2.1 for i in range(13)]],.0042,6),E9),SKIN,2,nouv=True,tone=.9)
    L=[(-.0245,-.0795),(-.0135,-.0775),(0,-.0785),(.0135,-.0775),(.0245,-.0795)]; t.put(tube([(x,HY-.012+y+.0034,on_face(x,y+.004)-.0006) for x,y in L],[.0012,.0034,.003,.0034,.0012],6,flat=.7),LIP,2,nouv=True,tone=.86); t.put(tube([(x*.88,HY-.012+y-.0062,on_face(x*.88,y-.006)-.0008) for x,y in L],[.0012,.0036,.0046,.0036,.0012],6,flat=.7),LIP,2,nouv=True,tone=.98)
def stubble(t,k,bone=0): # a trimmed beard, its shape follows the jaw
    P,F,UV=headgrid(32,30); Q=[skull(*p,grow=.0055+.006*k*smooth(-.06,-.12,p[1]*.1545),drop=.022*k) for p in P]; C9=[skull(*p) for p in P]
    def keep(f): c=[sum(C9[i][j] for i in f)/len(f) for j in range(3)]; y,a,z=c[1]-(HY-.012),abs(c[0]),c[2]-HZ; return z>-.02 and y<-.082+.95*max(0,a-.048) and not(a<.03 and -.094<y and z>.05)
    t.add(Q,[f for f in F if keep(f)],HAIR,0,uv=[u for f,u in zip(F,UV) if keep(f)],tone=lambda p:.92+.16*math.sin(p[0]*260+p[1]*70))
    if k>.5:
        for i in range(26): a=(i/25-.5)*1.8; p=skull(math.sin(a)*.6,-.86,math.cos(a)*.6); t.put(lock((p[0],p[1]-.004,p[2]-.004),(math.sin(a)*.35,-1,.3),.03*k+.018,.024,.1),HAIR,0,nouv=True,tone=.8+.3*random.random())
    for s in(-1,1): t.put(tube([(s*x,HY-.012+y,on_face(s*x,y)+.0022) for x,y in((.001,-.0655),(.014,-.066),(.027,-.0735),(.036,-.086))],[.0045,.0056,.005,.0026],6),HAIR,0,nouv=True)
# ---------- The mantle
def fur_at(a,v): # a: round the neck, 0 in front. v: from the collar to the edge
    v=max(0,v)
    side=abs(math.sin(a)); fr=max(0,math.cos(a)); bk=max(0,-math.cos(a)); rx=.1+.325*v**.85; rz=.095+(.172+.03*bk-.03*fr+.035*side**3)*v**.9; y=1.592+.052*math.sin(min(1,v*1.2)*math.pi)-(.2+.06*bk+.04*fr)*v**2.2+.015*side*math.sin(v*math.pi); return Vector((math.sin(a)*rx,y,math.cos(a)*rz-.012))
def fur_n(a,v): e=.004; d1=fur_at(a+e,v)-fur_at(a-e,v); d2=fur_at(a,min(1.04,v+e))-fur_at(a,v-e); n=d2.cross(d1); n.normalize(); return n if n.dot(fur_at(a,v)-Vector((0,1.3,0)))>0 else -n
def tuft(p,d,n,L,w,bend,side): # a thick lock: a bowed card that carries a painted lock of hair, lit by the coat it belongs to
    s=d.cross(n).normalized(); P=[];N=[];K=[(0,.8,.0),(.5,1.0,.3),(1.,.8,.5)]; k0=random.randrange(4); U=[]
    for k,r,up in K:
        c=p+d*L*k+n*(math.sin(k*2.6)*.022-.004)*(L/.1)-Vector((0,1,0))*bend*L*k*k+s*side*L*k*k
        for j,(sx,hh) in enumerate([(-.5,-.04),(0,.24),(.5,-.04)]): P.append(tuple(c+s*w*r*sx+n*w*r*hh)); N.append(tuple((n*1.0+s*sx*1.0+d*.25*k).normalized())); U.append((k0+.015+.97*k,.02+.96*j/2))
    F=[]
    for i in range(2):
        for j in range(2): a=i*3+j; F.append((a,a+1,a+4,a+3))
    A,B1,C=(Vector(P[i]) for i in F[0][:3]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).dot(n)<0 else F; return P,F,N,[[U[i] for i in f] for f in F]
def loose(t,T,reg,bone,tone): t.add(T[0],T[1],reg,bone,nouv=True,nrm=T[2],tone=tone,uv=T[3],hair=1)
def bulk(P,n,X,z0,f): # thicken a limb about its own axis
    for i in range(n,len(P.v)): a,y,z=P.v[i]; k=f(y); P.v[i]=(X(a)+(a-X(a))*k,y,z0+(z-z0)*k)
def mantle(t,x):
    random.seed(5); gap=lambda v:.5-.16*v; n=44; rows=[0,.12,.28,.46,.64,.82,.97]; P=[];N=[]
    for v in rows:
        for i in range(n+1): a=gap(v)+(TAU-2*gap(v))*i/n; p=fur_at(a,v)-fur_n(a,v)*.012; P.append(tuple(p)); N.append(tuple(fur_n(a,v)))
    F=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(len(rows)-1) for i in range(n)]; A,B1,C=(Vector(P[i]) for i in F[n//2][:3]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).dot(Vector(N[n//2]))<0 else F
    t.add(P,F,FUR,over,tone=.6,nrm=N,uv=[[(P[i][0],P[i][2]) for i in f] for f in F])
    def put(a,v,L,w,br,dv=0.): # br: how light this lock is
        p=fur_at(a,v)-fur_n(a,v)*.01; m=fur_n(a,v); d=(fur_at(a,min(1.03,v+.05))-fur_at(a,v-.05)).normalized(); tz=(fur_at(a+.05,v)-fur_at(a-.05,v)).normalized(); d=(d+tz*(dv+random.uniform(-.3,.3))+m*random.uniform(.08,.42)).normalized(); T=tuft(p,d,m,L,w,random.uniform(.05,.3),random.uniform(-.35,.35)); b0=Vector(T[0][1]); loose(t,T,FUR,over,lambda q:br*(.66+.5*min(1,(Vector(q)-b0).length/(L*.8))))
    for v,cnt,L,w in[(.95,56,.09,.08),(.84,54,.098,.08),(.72,52,.1,.08),(.6,48,.1,.078),(.48,44,.095,.075),(.36,40,.09,.07),(.25,36,.08,.064),(.14,32,.07,.056),(.04,28,.055,.046)]:
        for i in range(cnt): vv=clamp(v+random.uniform(-.05,.05),.02,1); g0=gap(vv)+.05; a=g0+(TAU-2*g0)*(i+random.uniform(.1,.9))/cnt; put(a,vv,L*random.uniform(.78,1.25),w*random.uniform(.8,1.25),random.uniform(.86,1.1))
    for s in(-1,1): # the two edges in front roll inwards
        for i in range(15): v=.08+i/14*.88; put(s*(gap(v)+.03),v,.085*random.uniform(.8,1.2),.07,random.uniform(.9,1.1),-s*1.1)
    for s in(-1,1): p=fur_at(s*(gap(.86)-.05),.86); medal(t,x,XF(p.x,p.y+.004,p.z+.05,math.pi/2-.36,0,-s*.34),.06,1)
