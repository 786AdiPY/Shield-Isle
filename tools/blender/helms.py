from model import *
H=lambda a,y,q=0.:(math.sin(a)*(hr(y)[0]+q),HY+y,HZ+math.cos(a)*(hr(y)[1]+q))
PR=[(-.24,.205,.21),(-.17,.182,.188),(-.12,.166,.173),(-.06,.158,.168),(0,.162,.172),(.05,.156,.166),(.1,.133,.142),(.14,.098,.104),(.165,.055,.058),(.175,.0,.0)]
def hr(y):
    for a,b in zip(PR,PR[1:]):
        if y<=b[0]: k=clamp((y-a[0])/(b[0]-a[0])); return (a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k)
    return PR[-1][1:]
def bowl(t,reg=METAL,y0=0.,k=1.,top=.175,n=32,flute=0.,start=0.,tone=1.):
    R=[]; 
    for j in range(11): u=j/10; y=y0+(top-y0)*math.sin(u*math.pi/2); c=max(.004,math.cos(u*math.pi/2)); w=(1-((y-y0)/(top-y0))**2)**.5 if y<top else 0; R.append([HY+y,max(.002,.162*k*w),max(.002,.172*k*w),0,HZ])
    t.put(loft(R,n,fn=(lambda a,y:flute*abs(math.sin(a*8))) if flute else None),reg,0,tone=tone)
def band(t,y,rx,rz,q,reg=TRIM,tl=0.,n=32,arc=1.,start=0.,k=6): # broad and flat, with a bevel, when it is a real band. A thin one stays round
    if q>=.009 and arc>=1: t.put(tf(loft([[a,b,c] for a,b,c in ring(-q*1.5,q*1.5,rx-q*.7,rz-q*.7,q*1.25)],n),XF(0,HY+y,HZ,tl)),reg,0)
    else: t.put(tf(hoop(rx,rz,q,n,arc,start,k),XF(0,HY+y,HZ,tl)),reg,0)
HS=Surf(lambda u,v:H(u/.165,v,.004),lambda u,v:(0,HY+v,HZ))
def plume(t,x,a0,a1,R,h,w,y0,reg=PLUME,lean=0.,n=40): # a dense brush: one soft body combed from root to edge, and loose hairs along the rim
    random.seed(3); hh=lambda k:h*(.80+.32*math.sin(min(1,k*1.25+.12)*math.pi))*(1-.12*k); prof=[(0,.36),(.12,.6),(.35,.82),(.62,.96),(.84,.92),(.95,.68),(1.,.0)]; P=[];N=[];S9=[];U=[];F=[]; full=[(d,b) for d,b in prof]+[(d,-b) for d,b in prof[-2::-1]]; m=len(full)
    for i in range(n+1):
        k=i/n; a=a0+(a1-a0)*k; H0=hh(k)*(1+.018*math.sin(k*61)); er=Vector((0,math.cos(a),-math.sin(a)))
        for d,b in full: P.append(tuple(Vector((b*w*.5,HY+y0,HZ))+er*(R+H0*d))); N.append(tuple((Vector((b*1.6,0,0))+er*(d**3*1.4+.05)).normalized())); S9.append((a-a0)*(R+h*.5)*1.0); 
    for i in range(n):
        for j in range(m-1): a=i*m+j; F.append((a,a+1,a+m+1,a+m))
    A,B1,C=(Vector(P[i]) for i in F[m*(n//2)+1][:3]); fl=(B1-A).cross(C-A).dot(Vector(N[F[m*(n//2)+1][0]]))<0; F=[f[::-1] for f in F] if fl else F
    uv=[[(S9[i],full[i%m][0]*h*(1 if i%m<m/2 else -1)) for i in f] for f in F]; t.add(P,F,reg,0,nrm=N,stria=S9,uv=uv)
    for e in(0,n): c=[e*m+i for i in range(m-1)]; t.add([P[i] for i in c],[tuple(range(m-1)) if e==0 else tuple(range(m-1))[::-1]],reg,0,tone=.7)
    m9=int((a1-a0)*17); prof2=lambda d:next(p[1]+(q[1]-p[1])*(d-p[0])/(q[0]-p[0]) for p,q in zip(prof,prof[1:]) if d<=q[0])
    for lay in range(2): # combed cards lie over the whole flank, root to rim
        for sd in(-1,1):
            for i in range(m9):
                k=min(1,max(0,(i+random.uniform(.2,.8))/m9)); a=a0+(a1-a0)*k; er=Vector((0,math.cos(a),-math.sin(a))); H1=hh(k); st=[.08,.5][lay]; L9=H1*(1.04-st)*random.uniform(.96,1.06); q=Vector((sd*(prof2(st)*w*.5+.001),HY+y0,HZ))+er*(R+H1*st); e=Vector((sd*(prof2(.8 if lay else .55)*w*.5+.003),HY+y0,HZ))+er*(R+H1*(.8 if lay else .55)); d=(e-q).normalized(); nn=Vector((sd,0,0)); nn=(nn-d*nn.dot(d)).normalized(); T=tuft(q,d,nn,L9,(R+H1*.6)*(a1-a0)/m9*1.75,(sd and 0),random.uniform(-.05,.05)); tn=random.uniform(.88,1.14); loose(t,T,reg,0,lambda p:tn*(.62+.5*min(1,(Vector(p)-q).length/(L9*.8))))
    er=Vector((0,math.cos(a0),-math.sin(a0))); fw=Vector((0,math.sin(-a0),math.cos(a0)))
    for i in range(12): b=((i%4)-1.5)/2*.8; st=[.06,.3,.55][i//4]; q=Vector((b*w*prof2(st)*.5,HY+y0,HZ))+er*(R+hh(0)*st)+fw*.004; T=tuft(q,(er+Vector((b*.12,0,0))).normalized(),fw,hh(0)*(1.03-st),w*.62,0,b*.08); loose(t,T,reg,0,lambda p:.66+.4*min(1,(Vector(p)-q).length/(hh(0)*.7)))
    for i in range(34): k=(i+.5)/34; a=a0+(a1-a0)*k; er=Vector((0,math.cos(a),-math.sin(a))); H1=hh(k); q=Vector((random.uniform(-.2,.2)*w,HY+y0,HZ))+er*(R+H1*.86); T=tuft(q,er,Vector((0,-math.sin(a),-math.cos(a))),H1*.24,w*.9,0,random.uniform(-.2,.2)); loose(t,T,reg,0,random.uniform(.95,1.2))
def rail(t,a0,a1,R,w,y0,reg=TRIM,h=.016,n=28): # the channel that holds the brush
    P=[];F=[]; S0=[(-w/2-.004,-.012),(-w/2-.004,h*.7),(-w/2,h),(-w/2+.007,h),(-w/2+.007,h*.3),(w/2-.007,h*.3),(w/2-.007,h),(w/2,h),(w/2+.004,h*.7),(w/2+.004,-.012)]; m=len(S0)
    for i in range(n+1): a=a0+(a1-a0)*i/n; er=Vector((0,math.cos(a),-math.sin(a))); P+=[tuple(Vector((x,HY+y0,HZ))+er*(R+d)) for x,d in S0]
    F=[(i*m+j,i*m+j+1,i*m+m+j+1,i*m+m+j)[::-1] for i in range(n) for j in range(m-1)]; F+=[tuple(range(m)),tuple(n*m+j for j in range(m))[::-1]]; A,B1,C=(Vector(P[i]) for i in F[(n//2)*(m-1)][:3]); F=[f[::-1] for f in F] if (B1-A).cross(C-A).x>0 else F; t.add(P,F,reg,0)
def boss(t,x,a,y,r,q=.012):
    for s in(-1,1): p=H(s*a,y,q); M=XF(*p,0,0,-s*math.pi/2); t.put(tf(lathe([(r,-.016),(r,.003),(r*.9,.0075),(r*.72,.0075),(r*.66,.003),(r*.5,.003),(r*.46,.0085),(r*.3,.0125),(0,.014)],22),M),TRIM,0)
def crest(t,R,h,w,a0,a1,n,reg=CLOTH,rag=.12,y0=.012):
    random.seed(3)
    for i in range(n):
        u=i/(n-1); a=a0+(a1-a0)*u; H0=h*(.62+.38*math.sin(min(1,u*1.15+.08)*math.pi))*(1+random.uniform(-rag,rag)*.5); dw=(a1-a0)/(n-1)*.62
        P=[]
        for r,ww,sp in[(R,w*.62,1.),(R+H0*.55,w*1.05,1.),(R+H0*.94,w*.85,1.02),(R+H0,w*.4,1.)]:
            for sa,sx in((-1,-1),(-1,1),(1,1),(1,-1)): b=a+sa*dw*.52*sp*(1.0 if r>R+.01 else .8)*1.5; P.append((sx*ww/2,HY+y0+math.cos(b)*r,HZ-math.sin(b)*r))
        F=[(j*4+k,j*4+(k+1)%4,j*4+4+(k+1)%4,j*4+4+k)[::-1] for j in range(3) for k in range(4)]+[(12,13,14,15)[::-1]]; t.add(P,F,reg,0,tone=(1.14 if i%2 else .84)+random.uniform(-.06,.06),flat=False,nouv=True)
    t.put(tube([(0,HY+y0+math.cos(a)*(R+.004),HZ-math.sin(a)*(R+.004)) for a in[a0+(a1-a0)*i/26 for i in range(27)]],.0125,8,flat=1.3),TRIM,0)
def sm(p,k=4): # round the corners of an outline
    n=len(p); o=[]
    for i in range(n):
        a,b,c,d=p[i-1],p[i],p[(i+1)%n],p[(i+2)%n]
        for j in range(k): u=j/k; o.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*u+(2*a[q]-5*b[q]+4*c[q]-d[q])*u*u+(-a[q]+3*b[q]-3*c[q]+d[q])*u**3) for q in(0,1)))
    return o
def cheeks(t,D=0):
    for s in(-1,1): armour(t,[(s*u,v) for u,v in [(.23,-.008),(.228,-.09),(.2,-.15),(.14,-.18),(.095,-.165),(.088,-.12),(.1,-.08),(.095,-.05),(.115,-.008)]],HS,0,.0125,.0085,.004,step=.03)
    boss(t,None,1.4,-.002,.03)
def nape(t,reg=METAL,n=3,w=.05): # lames down the back of the neck
    for i in range(n): y=-.012-i*.05; q=i*w/n; t.put(loft([[HY+y-.058,.176+q+.014,.184+q+.016,0,HZ],[HY+y-.02,.168+q,.177+q,0,HZ],[HY+y,.163+q,.172+q,0,HZ]],28,.46),reg,0); t.put(tf(hoop(.176+q+.015,.184+q+.017,.0055,26,.54,.23*TAU),XF(0,HY+y-.058,HZ)),TRIM,0)
def roman(t,x):
    bowl(t,y0=-.012,n=36,top=.172); S=HS
    # the brow: a broad gold plate from temple to temple, rising to a point, its lower edge standing out as a visor
    f=lambda u,v:(lambda p,k:(p[0]*(1+.03*k),p[1],p[2]+.036*k*math.cos(min(1.5,abs(u/.165)))))(H(u/.165,v,.006),smooth(.02,-.03,v)); BS=Surf(f,lambda u,v:(0,HY+v,HZ))
    armour(t,[(-.232,-.012),(-.15,-.017),(-.075,-.024),(0,-.034),(.075,-.024),(.15,-.017),(.232,-.012),(.232,.022),(.15,.027),(.075,.04),(.028,.062),(0,.094),(-.028,.062),(-.075,.04),(-.15,.027),(-.232,.022)],BS,0,.0095,.0075,.003,TRIM,TRIM,step=.03,tone=.8,rtone=1.08)
    for k in(-1,1): engrave(x,[(k*.004,.0),(k*.012,.03),(k*.004,.066)],BS,.005,.004,0); engrave(x,[(k*.02,.012),(k*.06,.012),(k*.11,.006),(k*.17,.004)],BS,.004,.004,0)
    t.put(tf(loft([[a,b,c] for a,b,c in ring(-.014,.022,.159,.169,.009)],36,.42),XF(0,HY,HZ)),TRIM,0); boss(t,x,1.44,.002,.036,.014)
    # cheek guards: they come forward almost to the nose, cut back under the eye
    for s in(-1,1):
        CS=Surf(lambda u,v,s=s:(lambda p:(p[0]*(1-.1*smooth(-.06,-.2,v)),p[1],p[2]+.012*smooth(.18,.03,abs(u))))(H(u/.165,v,.006)),lambda u,v:(0,HY+v,HZ))
        po=[(.225,-.012),(.222,-.09),(.19,-.165),(.12,-.195),(.052,-.222),(.036,-.2),(.044,-.14),(.05,-.112),(.082,-.098),(.1,-.062),(.128,-.048),(.165,-.03)]; armour(t,[(s*u,v) for u,v in po],CS,0,.0135,.0095,.004,tone=.95,step=.026)
        engrave(x,[(s*.07,-.18),(s*.074,-.15),(s*.088,-.125),(s*.115,-.115)],CS,.0045,.004,0); engrave(x,[(s*.074,-.15),(s*.09,-.158),(s*.1,-.172)],CS,.0035,.004,0); specks(x,CS,min(s*.09,s*.18),max(s*.09,s*.18),-.15,-.06,5,0,60+s)
        # the neck: a flaring plate behind the ear
        NS=Surf(lambda u,v:(lambda p,k:(p[0]*(1+k),p[1],HZ+(p[2]-HZ)*(1+k)))(H(u/.165,max(v,-.12),.008),.16*smooth(-.05,-.19,v)) if v>-.12 else (lambda p,k:(p[0]*(1+k),HY+v,HZ+(p[2]-HZ)*(1+k)))(H(u/.165,-.12,.008),.16*smooth(-.05,-.19,v)),lambda u,v:(0,HY+v,HZ))
        armour(t,[(s*u,v) for u,v in [(.262,-.016),(.518,-.016),(.518,-.178),(.38,-.182),(.268,-.172),(.258,-.09)]],NS,0,.014,.0095,.004,tone=.95,step=.032); engrave(x,[(s*.29,-.15),(s*.3,-.12),(s*.3,-.09),(s*.325,-.06)],NS,.0045,.004,0); engrave(x,[(s*.3,-.115),(s*.33,-.14),(s*.38,-.15)],NS,.0035,.004,0)
    x.put(tube([(0,HY+.17,HZ+.02),(.012,HY+.165,HZ+.06)],.002,5),METAL,0); specks(x,S,-.12,.12,.05,.11,8,0,66)
    rail(t,-.86,1.98,.181,.034,.006); plume(t,x,-.8,2.3,.186,.172,.074,.006)
def byz(t,x=None):
    t.put(loft([[HY-.0,.164,.174,0,HZ],[HY+.05,.158,.167,0,HZ],[HY+.1,.135,.142,0,HZ],[HY+.15,.1,.105,0,HZ],[HY+.2,.06,.062,0,HZ],[HY+.245,.022,.022,0,HZ],[HY+.26,.012,.012,0,HZ]],32,fn=lambda a,y:.03*abs(math.sin(a*4))),METAL,0)
    for i in range(8): a=i*TAU/8; t.put(tube([(math.sin(a)*r*.164*1.03,HY+y,HZ+math.cos(a)*r*.174*1.03) for y,r in[(.0,1),(.05,.97),(.1,.82),(.15,.61),(.2,.37),(.245,.15)]],.006,6),TRIM,0)
    band(t,.004,.169,.179,.012); 
    for i in range(12): a=i*TAU/12; p=H(a,.004,.014); t.put(tf(sphere(.0095,8,6),XF(*p)),GEM if i%2 else METAL,0,nouv=True)
    t.put(tf(sphere(.02,12,8),XF(0,HY+.268,HZ)),TRIM,0); random.seed(2)
    for i in range(34): a=random.random()*TAU; t.put(lock((0,HY+.28,HZ),(math.sin(a)*.35,1,math.cos(a)*.35-.55),.17+random.random()*.05,.03,1.1+random.random()*.4),CLOTH,0,nouv=True,tone=.75+random.random()*.5)
    t.put(loft([[HY-.225,.222,.222,0,HZ],[HY-.17,.192,.197,0,HZ],[HY-.1,.171,.18,0,HZ],[HY-.0,.164,.174,0,HZ]],40,.3,fn=lambda a,y:.02*math.sin(a*20)*smooth(-.0,-.2,y-HY)),METAL,0,tone=.62); band(t,-.226,.223,.223,.006,arc=.7,start=.15*TAU)
    t.put(tube([H(0,.0,.012),H(0,-.03,.022),(0,HY-.068,HZ+.19)],[.011,.01,.013],8,flat=.6),TRIM,0); stubble(t,.35)
def turban(t,x=None):
    t.put(loft([[HY+.09,.12,.126,0,HZ],[HY+.16,.105,.11,0,HZ],[HY+.23,.07,.073,0,HZ],[HY+.29,.028,.03,0,HZ],[HY+.33,.008,.008,0,HZ],[HY+.41,.004,.004,0,HZ]],28,fn=lambda a,y:.05*abs(math.sin(a*6))),METAL,0); t.put(tf(sphere(.014,10,7),XF(0,HY+.34,HZ)),TRIM,0)
    random.seed(8)
    for i in range(9): # wound cloth
        y=-.012+i*.0155; r=1.0-.028*i+ .05*math.sin(i/8*math.pi); tl=.24*math.sin(i*2.1); t.put(tf(hoop(.163*r,.172*r,.0245,34,k=9),XF(0,HY+y+.012,HZ,tl*.7,0,tl*.6)),IVORY,0,tone=.9+.16*(i%3)/2)
    p=(0,HY+.05,HZ+.205); t.put(tf(disc(.034,.014,24),XF(*p,math.pi/2-.1)),TRIM,0); t.put(tf(sphere(.018,14,9),XF(p[0],p[1],p[2]+.007,0,0,0,1,1.2,.6)),GEM,0)
    for i in range(9): x=(i-4)*.018; t.put(tube([(x*.2,HY+.07,HZ+.195),(x*.7,HY+.16,HZ+.19),(x*1.3,HY+.25,HZ+.165),(x*1.6,HY+.3-abs(x)*.6,HZ+.13)],[.004,.013,.014,.004],5,flat=.3),IVORY if i%2 else CLOTH,0,nouv=True)
    t.put(tube([(.1,HY-.02,HZ-.15),(.12,HY-.12,HZ-.17),(.1,HY-.24,HZ-.19)],[.03,.035,.03],8,flat=.4),IVORY,0); stubble(t,1.)
def steppe(t,x=None):
    t.put(loft([[HY+.0,.166,.176,0,HZ],[HY+.06,.155,.164,0,HZ],[HY+.13,.118,.124,0,HZ],[HY+.2,.066,.07,0,HZ],[HY+.26,.024,.025,0,HZ],[HY+.29,.012,.012,0,HZ]],30),METAL,0)
    for i in range(6): a=i*TAU/6+.5; t.put(tube([(math.sin(a)*r*.17,HY+y,HZ+math.cos(a)*r*.18) for y,r in[(.02,1),(.07,.92),(.13,.7),(.2,.4),(.26,.16)]],.0065,6),TRIM,0)
    t.put(tube([(0,HY+.28,HZ),(0,HY+.4,HZ)],[.012,.008],8),TRIM,0); t.put(tf(sphere(.02,10,8),XF(0,HY+.36,HZ)),TRIM,0); random.seed(4)
    for i in range(44): a=random.random()*TAU; t.put(lock((0,HY+.355,HZ),(math.sin(a)*.5,.35,math.cos(a)*.5-.35),.17+random.random()*.06,.026,1.5+random.random()*.5),HAIR if i%4 else CLOTH,0,nouv=True,tone=.7+random.random()*.6)
    t.put(tf(hoop(.17,.18,.03,30,k=8),XF(0,HY+.012,HZ)),FUR,0,tone=.75)
    for i in range(170): a=i*2.39996; v=random.random(); b=(v-.5)*2.6; t.put(lock((math.sin(a)*(.176+math.cos(b)*.02),HY+.012+math.sin(b)*.024,HZ+math.cos(a)*(.186+math.cos(b)*.02)),(math.sin(a)*math.cos(b)+random.uniform(-.4,.4),math.sin(b)*.9-.1,math.cos(a)*math.cos(b)+random.uniform(-.4,.4)),.045+random.random()*.02,.03,.3),FUR,0,nouv=True,tone=.75+random.random()*.4)
    for s in(-1,1):
        poly=[(s*a,y) for a,y in[(1.05,0),(1.75,0),(1.7,-.12),(1.5,-.19),(1.2,-.18),(1.0,-.1)]]; t.put(wrap(poly,lambda a,y:H(a,y,.006),thick=.012),LEATHER,0)
        for i in range(24): a=s*(1.05+random.random()*.6); y=-.03-random.random()*.13; t.put(lock(H(a,y,.01),(math.sin(a)*.6,-1,math.cos(a)*.6),.05,.03,.2),FUR,0,nouv=True,tone=.7+random.random()*.4)
    stubble(t,.4)
def crown(t,x=None):
    bowl(t,CLOTH,0,1.02,.15,tone=.85); random.seed(6)
    for i in range(8): y=.0+i*.0175; r=1.03-.055*max(0,i-2); tl=.3*math.sin(i*1.9+.4); t.put(tf(hoop(.163*r,.172*r,.025,34,k=9),XF(0,HY+y+.01,HZ,tl*.7,0,tl*.6)),CLOTH,0,tone=.82+.3*(i%3)/2)
    band(t,-.002,.176,.186,.0095); band(t,.026,.178,.19,.006,arc=.42,start=-.21*TAU)
    for i in range(9): a=(i-4)*.27; h=.075+.06*math.cos((i-4)*.33)**2; p=H(a,.02,.016); q=(p[0]*1.05,p[1]+h,HZ+(p[2]-HZ)*1.03); t.put(tube([p,((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2),q],[.02,.022,.002],8,flat=.35),TRIM,0); t.put(tf(sphere(.008,8,6),XF((p[0]+q[0])/2,p[1]+h*.42,(p[2]+q[2])/2+.012)),GEM if i%2==0 else METAL,0,nouv=True)
    for i in range(7): x=(i-3)*.02; t.put(tube([(x*.2,HY+.12,HZ+.165),(x,HY+.22,HZ+.16),(x*1.5,HY+.31-abs(x)*.8,HZ+.12)],[.004,.016,.003],5,flat=.3),IVORY if i%2 else GEM,0,nouv=True)
    for s in(-1,1): t.put(tf(hoop(.026,.026,.006,16),XF(s*.128,HY-.088,HZ,math.pi/2,0,0)),TRIM,0); t.put(tf(sphere(.01,8,6),XF(s*.128,HY-.115,HZ)),GEM,0,nouv=True)
    stubble(t,.6)
def corinthian(t,x=None):
    bowl(t,k=1.03,top=.182); band(t,.0,.17,.18,.006)
    def at(a,y): r=hr(y); f=1+.05*smooth(-.02,-.17,y)*smooth(1.6,.3,abs(a)); return (math.sin(a)*(r[0]+.008)*f*(1-.1*smooth(-.05,-.2,y)*smooth(2.,1.,abs(a))),HY+y,HZ+math.cos(a)*(r[1]+.01)*f)
    for s in(-1,1):
        poly=[(s*a,y) for a,y in[(.06,.004),(.1,-.022),(.3,-.03),(.52,-.018),(.6,-.034),(.48,-.054),(.24,-.058),(.12,-.072),(.1,-.19),(.4,-.215),(.8,-.2),(1.3,-.17),(1.9,-.165),(2.5,-.185),(3.14,-.195),(3.14,.004),(2.4,.004),(1.6,.004),(.8,.004)]]
        t.put(wrap(poly,at,.06,.009),METAL,0); t.put(tube([at(a,y) for a,y in[(s*.1,-.022),(s*.3,-.03),(s*.52,-.018),(s*.6,-.034),(s*.48,-.054),(s*.24,-.058),(s*.12,-.072),(s*.1,-.13),(s*.1,-.19),(s*.4,-.215),(s*.8,-.2),(s*1.3,-.17),(s*1.9,-.165),(s*2.5,-.185),(s*3.1,-.195)]],.0055,6),TRIM,0)
        t.put(tube([at(s*a,y) for a,y in[(.14,.02),(.4,.035),(.7,.02),(.9,-.02)]],[.004,.008,.007,.003],6),TRIM,0)
    t.put(tube([(0,HY+.02,HZ+.186),(0,HY-.03,HZ+.194),(0,HY-.085,HZ+.2)],[.015,.0135,.018],8,flat=.55),METAL,0)
    rail(t,-1.05,2.2,.19,.03,.01); plume(t,x,-1.05,2.5,.195,.17,.07,.01)
def plumed(t,x=None):
    bowl(t,flute=.02); band(t,.004,.169,.179,.0125)
    for i in range(8): a=i*TAU/8; t.put(tube([(math.sin(a)*.166*k,HY+y,HZ+math.cos(a)*.176*k) for y,k in[(.01,1),(.06,.955),(.11,.8),(.15,.56),(.17,.3)]],.0045,6),TRIM,0)
    t.put(loft([[HY+.165,.05,.05,0,HZ],[HY+.185,.028,.028,0,HZ],[HY+.21,.02,.02,0,HZ],[HY+.23,.03,.03,0,HZ]],16,caps=(0,1)),TRIM,0); random.seed(9)
    for i in range(52): a=random.random()*TAU; r=random.random(); t.put(lock((math.sin(a)*.012,HY+.225,HZ+math.cos(a)*.012),(math.sin(a)*.4,1.0,math.cos(a)*.4-.45),.2+random.random()*.08,.03,1.3+random.random()*.6),GEM,0,nouv=True,tone=.75+random.random()*.55)
    nape(t,METAL,4,.075)
    for s in(-1,1): poly=[(s*a,y) for a,y in[(1.0,-.004),(1.6,-.004),(1.55,-.1),(1.35,-.17),(1.08,-.15),(.96,-.08)]]; armour(t,[(a*.165,y) for a,y in poly],HS,0,.0125,.008,.007,step=.03)
    p=(0,HY+.055,HZ+.18); t.put(tf(disc(.04,.012,6),XF(*p,math.pi/2-.2)),TRIM,0); t.put(tf(sphere(.018,12,8),XF(p[0],p[1]+.002,p[2]+.007,0,0,0,1,1,.6)),GEM,0); stubble(t,.45)
def kabuto(t,x=None):
    bowl(t,flute=.012,k=1.02); 
    for i in range(16): a=i*TAU/16; t.put(tube([(math.sin(a)*.168*k,HY+y,HZ+math.cos(a)*.178*k) for y,k in[(.01,1),(.06,.95),(.11,.79),(.15,.55),(.168,.3)]],.003,5),TRIM,0)
    band(t,.004,.17,.18,.009); t.put(tf(disc(.026,.02,16),XF(0,HY+.178,HZ)),TRIM,0)
    P=[H(a,.02,.002) for a in[(i/14-.5)*2.3 for i in range(15)]]; Q=[(p[0]*1.12,p[1]-.03,HZ+(p[2]-HZ)+.06*math.cos((i/14-.5)*2.3*.7)) for i,p in enumerate(P)]; t.put(solid((P+Q,[(i,i+1,16+i,15+i) for i in range(14)]),solid=dict(thickness=.008,offset=0)),METAL,0); t.put(tube(Q,.005,6),TRIM,0)
    for i in range(5): y=-.0-i*.036; q=.012+i*.021; t.put(loft([[HY+y-.045,.19+q,.196+q,0,HZ],[HY+y-.012,.178+q,.185+q,0,HZ],[HY+y,.168+q*.7,.176+q*.7,0,HZ]],30,.33),METAL,0); t.put(tf(hoop(.191+q,.197+q,.0065,28,.67,.165*TAU),XF(0,HY+y-.043,HZ)),CLOTH if i%2==0 else TRIM,0)
    for s in(-1,1): # turned-back wings and the crescent
        poly=[(s*a,y) for a,y in[(.95,.012),(1.3,.012),(1.34,-.06),(1.16,-.075),(.98,-.05)]]; t.put(wrap(poly,lambda a,y:(math.sin(a)*(.205+.03*(1.5-abs(a))),HY+y,HZ+math.cos(a)*.2+.055)),METAL,0); t.put(outline(poly,lambda a,y:(math.sin(a)*(.207+.03*(1.5-abs(a))),HY+y,HZ+math.cos(a)*.2+.057),.005),TRIM,0)
    cr=[(math.sin(a)*.19*(1+.05*abs(a)),HY+.275-math.cos(a)*.17+.05*abs(a),HZ+.2-.035*abs(a)) for a in[(i/22-.5)*4.0 for i in range(23)]]; t.put(tube(cr,[.003+.019*math.sin(i/22*math.pi)**.7 for i in range(23)],8,flat=.35),TRIM,0); t.put(tf(disc(.034,.014,22),XF(0,HY+.09,HZ+.19,math.pi/2-.15)),TRIM,0); t.put(tf(sphere(.021,12,8),XF(0,HY+.09,HZ+.197,0,0,0,1,1,.6)),GEM,0)
    # half mask
    SH=sphere(1,28,18); Pm,F=SH; Qm=[]; 
    for x,y,z in Pm: f=clamp(z)**.5; X,Y,Z=x*.121,y*.146,z*.128; X*=1-.30*smooth(-.1,-1,y)*(1-.2*f); Z*=1-.10*smooth(-.2,-1,y); Z+=(.012*g(X,0,.03)*g(Y,-.113,.02)+.012*g(abs(X),.05,.02)*g(Y,-.05,.016)+.008*g(X,0,.03)*g(Y,-.06,.012))*f; Qm.append((X*1.09,HY-.017+Y*1.05,HZ+Z*1.09))
    t.add(Qm,[f for f in F if (lambda c:c[1]<-.27 and c[2]>-.35)(np.mean([Pm[i] for i in f],0))],METAL,0,uv=[[(a*.13,b*.13) for a,b in q] for f,q in zip(F,SH.uv) if (lambda c:c[1]<-.27 and c[2]>-.35)(np.mean([Pm[i] for i in f],0))]); t.put(tube([(-.034,HY-.092,HZ+.139),(0,HY-.086,HZ+.15),(.034,HY-.092,HZ+.139)],[.002,.006,.002],6),PUPIL,0,nouv=True)
    for s in(-1,1): t.put(tube([(s*.008,HY-.07,HZ+.152),(s*.04,HY-.072,HZ+.145),(s*.066,HY-.088,HZ+.12)],[.006,.008,.002],5),HAIR,0,nouv=True)
def capp(t,x=None):
    bowl(t,LEATHER); band(t,.002,.168,.178,.013,LEATHER2)
    for i in range(3): t.put(tube([H(a,.0+0,.0) if False else (math.sin(a+i*TAU/6)*.168*k*s,HY+y,HZ+math.cos(a+i*TAU/6)*.178*k*s) for s,y,k,a in[(1,.01,1,0),(1,.07,.93,0),(1,.13,.67,0),(1,.176,.1,0),(-1,.13,.67,0),(-1,.07,.93,0),(-1,.01,1,0)]],.009,6,flat=.6),METAL,0)
    t.put(tf(sphere(.018,10,8),XF(0,HY+.178,HZ)),TRIM,0); cheeks(t); stubble(t,.8)
HELMS=dict(roman=roman,byzantine=byz,turban=turban,steppe=steppe,crown=crown,corinthian=corinthian,plumed=plumed,kabuto=kabuto,cap=capp)
# ---------- Blades. The grip is at 0, the blade points along +y, its edge to +z
def blade(t,L,w,bend,point=.18,ridge=.008,full=True):
    n=18; P=[];F=[]
    for j in range(n+1):
        k=j/n; y=.085+L*k; z=-bend*L*k*k*.55; q=w/2*(1-.14*k)*(1 if k<1-point else max(.0,1-((k-1+point)/point)**(1.7 if not bend else 1.3))); r=ridge*(1-.45*k)*(1 if k<.985 else .1)
        for x,e in[(0,1),(r*.8,.5),(r if not full or k>.66 else r*.45,0),(r*.8,-.5),(0,-1),(-r*.8,-.5),(-(r if not full or k>.66 else r*.45),0),(-r*.8,.5)]: P.append((x,y,z+e*q))
    for j in range(n):
        for i in range(8): a=j*8+i;b=j*8+(i+1)%8; F.append((a,a+8,b+8,b))
    F.append(tuple(range(8))); t.add(P,F,METAL,0,tone=1.35)
def grip(t,l=.15,r=.0165,*a,**k): grip0(t,l*1.04,r*1.13,*a,**k)
def grip0(t,l=.15,r=.0165,reg=LEATHER2,wire=True,y=0):
    t.put(loft([[y-l/2,r*.95,r*1.05],[y-l*.2,r*1.12,r*1.22],[y+l*.2,r*1.02,r*1.12],[y+l/2,r*.95,r*1.05]],12,caps=(1,1)),reg,0)
    if wire: t.put(tube([(math.sin(a)*r*1.12,y-l*.46+l*.92*i/60,math.cos(a)*r*1.22) for i in range(61) for a in[i/60*TAU*6.5]],.0022,4),TRIM,0,nouv=True)
def guard(t,w,q=.012,droop=.02,y=.082,ends=True):
    t.put(tube([(0,y+droop*abs(k)**2,k*w) for k in[-1,-.6,-.25,0,.25,.6,1]],[q*.85,q*.8,q,q*1.35,q,q*.8,q*.85],10),TRIM,0)
    if ends:
        for s in(-1,1): t.put(tf(sphere(q*1.6,12,8),XF(0,y+droop,s*w)),TRIM,0)
def sw_roman(t): blade(t,.82,.072,0,.2,.0095); guard(t,.098,.0145,.014); grip(t,.15,.018); t.put(tf(sphere(.027,14,10),XF(0,-.098,0,0,0,0,.85,1,1.05)),TRIM,0); t.put(tf(disc(.017,.05,16),XF(0,-.098,0,0,0,math.pi/2)),GEM,0); t.put(tf(disc(.019,.03,14),XF(0,.085,0,0,0,math.pi/2)),TRIM,0)
def sw_byz(t): blade(t,.86,.056,0,.14); guard(t,.075,.012,0); grip(t); t.put(tf(disc(.03,.02,20),XF(0,-.1,0,0,0,math.pi/2)),TRIM,0); t.put(tf(sphere(.012,10,7),XF(0,-.1,0,0,0,0,1.4,1,1)),GEM,0)
def sw_kilij(t): blade(t,.84,.052,.36,.2,.007,False); guard(t,.08,.011,.0); grip(t,.14,.0155,PUPIL,False); t.put(tube([(0,-.07,0),(0,-.095,.008),(0,-.112,.03)],[.018,.02,.014],10),PUPIL,0); t.put(tube([(0,.05,0),(0,.13,0)],[.012,.004],8),TRIM,0)
def sw_steppe(t): blade(t,.8,.05,.3,.16,.007,False); guard(t,.062,.011,.0,ends=False); t.put(tf(disc(.034,.01,16),XF(0,.08,0)),TRIM,0); grip(t,.15); t.put(tf(sphere(.021,10,8),XF(0,-.09,0)),TRIM,0)
def sw_khanda(t): blade(t,.82,.078,0,.07,.008); t.put(tf(loft([[.07,.018,.052],[.1,.012,.046],[.15,.006,.03]],14,caps=(1,1)),XF()),TRIM,0); guard(t,.078,.012,-.012); grip(t); t.put(tf(disc(.045,.012,20),XF(0,-.082,0)),TRIM,0); t.put(tube([(0,-.085,0),(0,-.13,0),(0,-.16,0)],[.02,.012,.004],10),TRIM,0); t.put(tube([(0,.07,.075),(0,.0,.082),(0,-.08,.045)],.007,8),TRIM,0)
def sw_xiphos(t):
    n=16;L=.62;P=[];F=[]
    for j in range(n+1): k=j/n; y=.085+L*k; q=(.03-.011*math.sin(k*math.pi*1.25) if k<.55 else .03-.011*math.sin(.55*math.pi*1.25)+.016*math.sin((k-.55)/.45*math.pi*.62))*(1 if k<.78 else max(0,1-((k-.78)/.22)**1.6)); r=.0085*(1-.4*k); P+=[(0,y,q),(r,y,0),(0,y,-q),(-r,y,0)]
    for j in range(n):
        for i in range(4): a=j*4+i;b=j*4+(i+1)%4; F.append((a,a+4,b+4,b))
    t.add(P,F,METAL,0,tone=1.3); guard(t,.055,.013,0,ends=False); grip(t,.14); t.put(tf(sphere(.026,12,8),XF(0,-.09,0,0,0,0,.8,.8,1.2)),TRIM,0)
def sw_jian(t): blade(t,.9,.044,0,.1,.0075,False); guard(t,.05,.014,-.022,ends=False); grip(t,.16); t.put(tf(disc(.027,.03,8),XF(0,-.1,0)),TRIM,0); t.put(tube([(0,-.115,0),(0,-.17,.01)],.004,6),CLOTH,0,nouv=True); [t.put(lock((0,-.165,.01),(math.sin(i)*.25,-1,math.cos(i)*.25),.13,.014,.1),CLOTH,0,nouv=True) for i in range(12)]
def sw_katana(t):
    blade(t,.92,.036,.2,.07,.0075,False); t.put(tf(disc(.046,.009,24),XF(0,.074,0)),TRIM,0); t.put(tf(disc(.02,.03,14),XF(0,.095,0,0,0,0,.6,1,1.2)),TRIM,0); t.put(loft([[-.2,.0165,.021],[-.05,.0155,.0195],[.07,.0165,.021]],12,caps=(1,1)),CLOTH2,0)
    for i in range(9): y=-.185+i*.029; [t.put(tube([(s*.0165,y,-.018),(s*.019,y+.0145,0),(s*.0165,y+.029,.018)],.0032,4,flat=.6),PUPIL,0,nouv=True) for s in(-1,1)]; [t.put(tube([(s*.0165,y+.029,-.018),(s*.019,y+.0145,0),(s*.0165,y,.018)],.0032,4,flat=.6),PUPIL,0,nouv=True) for s in(-1,1)]
    t.put(tf(disc(.021,.02,14),XF(0,-.205,0,0,0,0,.85,1,1.1)),TRIM,0)
def sw_plain(t): blade(t,.72,.058,0); guard(t,.075,.011,.0); grip(t); t.put(tf(sphere(.024,12,8),XF(0,-.095,0)),METAL,0)
SWORDS=[sw_roman,sw_byz,sw_kilij,sw_steppe,sw_khanda,sw_xiphos,sw_jian,sw_katana,sw_plain]
# ---------- Shields face +z. The painted face is a separate mesh with its own flat coordinates
def heater(a): x,y=math.sin(a),math.cos(a); return (x*.27*(1 if y>0 else max(0,1+y)**.5*1.0+0*(y)),min(.31,y*.6) if y>0 else y*.47)
def kite(a): x,y=math.sin(a),math.cos(a); return (x*.25*(1 if y>0 else max(0,1+y)**.42),y*.27 if y>0 else y*.62)
OUT=dict(heater=heater,kite=kite,round=lambda a:(math.sin(a)*.31,math.cos(a)*.31),aspis=lambda a:(math.sin(a)*.41,math.cos(a)*.41))
def shield(kind,t,face):
    f=OUT[kind]; n=56; deep=.075 if kind!='aspis' else .11; z=lambda r:deep*(1-r**2.2); rr=[0,.25,.5,.72,.88,1.]
    pt=lambda r,k,o=0:(f(k/n*TAU)[0]*r,f(k/n*TAU)[1]*r,z(r)+o); P=[pt(0,0)]+[pt(r,k) for r in rr[1:] for k in range(n)]; F=[(0,1+(k+1)%n,1+k)[::-1] for k in range(n)]+[(1+j*n+k,1+j*n+(k+1)%n,1+(j+1)*n+(k+1)%n,1+(j+1)*n+k)[::-1] for j in range(4) for k in range(n)]
    c=[Vector(P[i]) for i in F[0]]; flip=(c[1]-c[0]).cross(c[2]-c[0]).z<0; F=[q[::-1] if flip else q for q in F]; face.add(P,F,CLOTH,0)
    t.add([(x,y,zz-.014) for x,y,zz in P],[q[::-1] for q in F],LEATHER2,0); rim=[(*f(k/n*TAU),.0) for k in range(n)]; t.put(tube(rim,.0165,8,closed=True),TRIM,0); t.put(tube([(x*.93,y*.93,z(.93)+.002) for x,y,_ in rim],.0045,5,closed=True),TRIM,0)
    for k in range(0,n,4): x,y,_=rim[k]; t.put(tf(sphere(.0075,6,4),XF(x*.985,y*.985,.017)),METAL,0,nouv=True)
    y0=.05 if kind=='heater' else .03 if kind=='kite' else 0
    if kind!='aspis': t.put(tf(sphere(.054,20,8,.5),XF(0,y0,z(.12)-.004,math.pi/2,0,0,1,.75,1)),METAL,0); t.put(tf(hoop(.056,.056,.0065,26),XF(0,y0,z(.12)+.002,math.pi/2)),TRIM,0); t.put(tf(sphere(.012,10,7),XF(0,y0,z(.12)+.04)),TRIM,0)
    t.put(tube([(0,.1,.02),(0,.09,-.03),(0,0,-.045),(0,-.09,-.03),(0,-.1,.02)],.012,8,flat=.7),LEATHER,0)
