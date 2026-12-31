from voice import *
import subprocess
T=10.0; D=73.42; N=lambda s:D*2**(s/12); q=.62; m=Mix(T+1); near=Mix(T+1); B=lambda n:1.0+q*n
def load(k,sec,start=2.):
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(start),'-t',str(sec),'-i',f'/home/claude/game/sounds/{k}.mp3','-ar',str(SR),'-ac','2',f'/tmp/_{k}.wav'],check=True); return wavfile.read(f'/tmp/_{k}.wav')[1].astype(float)/32768
def env(n,pts):
    k=np.arange(n)/SR; return np.interp(k,*zip(*pts))
def bow(f,d,v=1.,att=.02,rel=.12,cut=1500):
    """a few low strings together"""
    n=int((d+rel)*SR); k=np.arange(n)/SR; o=np.zeros((n,2))
    for j in range(5):
        ph=(np.cumsum(f*2**((R.normal(0,.07)+.08*np.sin(2*np.pi*(5+R.random())*k+R.random()*6))/12)*np.ones(n))/SR+R.random())%1; s=2*ph-1; p=R.uniform(-.6,.6); o+=np.stack([s*(1-p)/2,s*(1+p)/2],1)
    e=np.clip(k/att,0,1)*np.where(k<d,1,np.clip(1-(k-d)/rel,0,1)**2); return np.stack([lp(o[:,c],cut) for c in (0,1)],1)*e[:,None]*v/2.4
# air: wind over the meadow, the sea in the third scene
w=load('wind',9); near.add(w*env(len(w),[(0,0),(.7,1),(3.4,.6),(5.9,.5),(7.8,.9),(9.2,.3),(9.5,0)])[:,None],0,.55)
s=load('waves',3.2); near.add(s*env(len(s),[(0,0),(.25,1),(1.9,.9),(2.6,0)])[:,None],5.85,.8)
# drone, and the ground under everything
for f,v in ((N(-12),.5),(N(0),.32),(N(7),.12)):
    x=bow(f,8.7,1,1.0,.5,520); m.add(x*env(len(x),[(0,.6),(.9,1),(3.4,.8),(7.8,1.1),(9.2,.0)])[:,None],.05,v)
# a hum before the shout: something is coming
m.add(choir([(N(0),1),(N(7),.6),(N(12),.7)],.62,n=5,v0='mm',v1='oh',att=.35,rel=.15,grit=.15,morph=.55),.28,.16)
x=bp(R.standard_normal((int(.9*SR))),500,5000)*np.linspace(0,1,int(.9*SR))**3; m.add(x,.1,.10)
# the war cry
for i in (0,1):
    at=B(i)-.045; m.add(choir([(N(0),1),(N(12),1.1),(N(19),.7)],.2,n=8,v0='oh',v1='uh',att=.03,rel=.2,scoop=2.5,grit=.9,vib=0,fall=4),at,.44+.05*i); m.add(rec('crowd',i)[:int(.55*SR)]*np.linspace(1,0,int(.55*SR)),at-.02,.85,.3-.6*i); m.add(taiko(1.6),B(i),1); m.add(boom(46),B(i),.9)
at=B(2)-.05; m.add(choir([(N(0),1.1),(N(7),.7),(N(12),1.2),(N(15),.55),(N(19),.95),(N(24),.8)],.95,n=8,v0='oh',v1='ah',att=.05,rel=.5,scoop=3,grit=.55,morph=.18),at,.46); m.add(rec('crowd',2,.95),at-.05,.9,.2); m.add(rec('crowd',1,.86),at,.7,-.4); m.add(taiko(2,.7),B(2)); m.add(boom(40,2.2),B(2),1.4)
for sm,v in ((0,.5),(7,.3),(12,.34)): m.add(horn(N(sm),.95,.05,.5),at,v*.5)
m.add(taiko(.6),B(3),1,.3); m.add(taiko(.7),B(3)+q/2,1,-.3)
# cuts: a deep hit each
cut=[B(4),B(8),B(11)]
for c,v in zip(cut,(1.2,1.05,1.7)): m.add(boom(38,2.4),c,v); m.add(taiko(1.5*v,.66),c,1); r=bp(R.standard_normal(int(.5*SR)),800,7000)*np.linspace(0,1,int(.5*SR))**4; m.add(r,c-.5,.12)
# the walk through the gate and the harbour: low strings that will not sit still, drums closing in
ost=[0,0,3,0,0,0,2,0]*8; k=0; t=B(4)
while t<B(11)-.05:
    g=(t-B(4))/(B(11)-B(4)); m.add(bow(N(ost[k%8]),q/4*.55,1,.006,.07,900+1500*g),t,.36+.34*g+(.2 if k%4==0 else 0)); 
    if g>.35: m.add(bow(N(ost[k%8]+12),q/4*.5,1,.006,.06,1600+1500*g),t,.14+.2*g)
    k+=1; t+=q/4
for i in range(4,11): 
    m.add(taiko(.75,.72),B(i),.9); m.add(taiko(.4,.85),B(i)+q*.75,.8,.35)
    if i>=8: m.add(taiko(.5,.95),B(i)+q*.5,.8,-.35)
for j in range(6): m.add(taiko(.35+j*.1,.9),B(10)+q*j/6,.8,(-1)**j*.4)
hold=lambda notes,at,d,v,v0,v1: m.add(choir(notes,d,n=6,v0=v0,v1=v1,att=.3,rel=.35,grit=.12,morph=.8),at,v)
hold([(N(0),.8),(N(8),.7),(N(12),.9),(N(15),.7),(N(20),.6)],B(4)+.05,q*3.9,.15,'oo','oh')   # Bb over D
hold([(N(-2),.9),(N(10),.8),(N(14),.7),(N(17),.7),(N(22),.6)],B(8),q*2.9,.21,'oh','ah')  # C, rising
# the wall at evening: the chord opens to major
m.add(choir([(N(-12),.8),(N(0),1.1),(N(7),.8),(N(12),1.1),(N(16),.75),(N(19),.9),(N(24),.8),(N(28),.45)],1.05,n=8,v0='oh',v1='ah',att=.06,rel=.9,scoop=.6,grit=.2,morph=.3),B(11)-.04,.36)
for sm,v in ((-12,.5),(0,.5),(7,.34),(12,.36),(16,.2)): m.add(horn(N(sm),.95,.05,.9),B(11)-.02,v*.55)
for sm in (0,7,12,16,19): m.add(bow(N(sm),1.0,1,.05,.8,2200),B(11),.3)
x=room(m.b,2.6,.02,.42)[:int(T*SR)]; x+=near.b[:len(x)]*1.0
x*=env(len(x),[(0,0),(.12,0),(.5,.75),(.95,1),(8.75,1),(9.35,.35),(9.8,0),(10,0)])[:,None]
out(x,'score.wav',-1.2,1.0)
