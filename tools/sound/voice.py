"""Voices, drums and rooms for the war cry and the trailer. Everything sung or blown is made here from plain waves; drums and the crowd come from the game's own CC0 recordings."""
import numpy as np, re
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=44100; R=np.random.default_rng(7)
_f=wavfile.read('/home/claude/cry/foley.wav')[1].astype(float)/32768
_s=open('/home/claude/game/soundmap.js').read()
_on=np.argmax(np.abs(_f[:int(SR*.45)])>.3)/SR-.1
def rec(k,i=0,r=1.0):
    L=re.search(r'\b'+k+r': \[((?:\[[^\]]*\](?:, )?)+)\]',_s).group(1); a=[tuple(map(float,x.split(','))) for x in re.findall(r'\[([^\]]*)\]',L)][i]
    x=_f[int((a[0]+_on)*SR):int((a[0]+_on+a[1])*SR)]; n=int(len(x)/r); y=np.interp(np.arange(n)*r,np.arange(len(x)),x); y[-200:]*=np.linspace(1,0,200); return y
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
class Mix:
    def __init__(s,d): s.n=int(d*SR); s.b=np.zeros((s.n,2))
    def add(s,x,at,v=1,pan=0):
        i=int(at*SR); 
        if i<0: x=x[-i:]; i=0
        n=min(len(x),s.n-i)
        if n<=0: return
        x=x[:n]; x=np.stack([x*np.sqrt((1-pan)/2)*1.414,x*np.sqrt((1+pan)/2)*1.414],1) if x.ndim==1 else x
        s.b[i:i+n]+=x*v
def room(x,t=2.6,pre=.02,wet=.4,dark=3200,seed=3):
    r=np.random.default_rng(seed); n=int(t*1.3*SR); k=np.arange(n)/SR; o=np.zeros((len(x)+n+int(pre*SR),2)); o[:len(x)]=x
    for c in (0,1):
        ir=r.standard_normal(n)*np.exp(-6.9*k/t); ir=lp(ir,dark,1)*.9+lp(ir,900,2)*.6; ir[:int(.012*SR)]*=np.linspace(0,1,int(.012*SR)); ir/=np.sqrt((ir**2).sum())
        y=fftconvolve(x[:,c]*.75+x[:,1-c]*.25,ir); i=int(pre*SR); o[i:i+len(y),c]+=y*wet
    return o
F={'oo':(320,800,2300,3000),'oh':(430,820,2450,3100),'ah':(660,1080,2500,3150),'uh':(560,1050,2400,3100),'mm':(240,900,2200,2900)}
def singer(f,d,v0='oh',v1='ah',att=.06,rel=.3,scoop=.0,vib=.35,grit=.25,morph=.3,fall=0.):
    """One man: a rough buzzing throat through four resonances."""
    n=int((d+rel)*SR); k=np.arange(n)/SR; w=lambda s: np.interp(k,np.linspace(0,d+rel,max(3,int((d+rel)*s))),R.standard_normal(max(3,int((d+rel)*s))))
    p=f*2**((R.normal(0,.09)+w(7)*.07-scoop*np.exp(-k/.05)+vib*np.sin(2*np.pi*(R.uniform(4.6,5.6)*k+R.random()))*np.clip((k-.35)/.5,0,1)*.6-fall*np.clip((k-d)/rel,0,1))/12)
    ph=np.cumsum(p)/SR+R.random(); fr=ph%1; g=np.where(fr<.42,.5-.5*np.cos(np.pi*fr/.42),np.where(fr<.57,np.cos(np.pi/2*(fr-.42)/.15),0)); g=np.diff(g,prepend=g[0])*SR/f/6
    g*=1+grit*w(38)*.6; g+=R.standard_normal(n)*.05*(.4+.6*(fr<.5))
    s=R.uniform(.94,1.07); y=np.zeros(n); m=np.clip((k-.03)/morph,0,1); B=(80,95,150,210); G=(1,.8,.55,.42)
    for v,e in ((v0,1-m),(v1,m)):
        if v0==v1 and v is v1 and e is m and False: continue
        for fq,b,a in zip(F[v],B,G):
            r=np.exp(-np.pi*b*1.25/SR); th=2*np.pi*fq*s/SR; y+=lfilter([(1-r)*1.6],[1,-2*r*np.cos(th),r*r],g)*a*e*(fq/500)**.5
    env=np.clip(k/att,0,1)**1.3*np.where(k<d,1,np.clip(1-(k-d)/rel,0,1)**1.7); return y*env
def choir(notes,d,n=5,wide=.8,loose=.03,**o):
    """n men on every note, none of them quite together."""
    L=int((d+o.get('rel',.3)+loose+.1)*SR); m=Mix(L/SR)
    for i,(f,v) in enumerate(notes):
        for j in range(n): m.add(singer(f,d,**o),R.random()*loose,v/np.sqrt(n),R.uniform(-wide,wide))
    return m.b
def horn(f,d,att=.12,rel=.5,bright=1.):
    n=int((d+rel)*SR); k=np.arange(n)/SR; e=np.clip(k/att,0,1)*np.where(k<d,1,np.clip(1-(k-d)/rel,0,1)**1.5)*(.8+.2*np.clip(k/d,0,1)); y=0
    for det in (-.05,.04,0): 
        ph=2*np.pi*np.cumsum(f*2**((det-.6*np.exp(-k/.05)+.06*np.sin(2*np.pi*5*k)*np.clip(k-.4,0,1))/12))/SR
        for h in range(1,12): y=y+np.sin(ph*h)*np.exp(-(h-1)/(1.2+3.2*e*bright))/3
    return y*e
def boom(f=52,d=1.4,v=1.):
    n=int(d*SR); k=np.arange(n)/SR; return (np.sin(2*np.pi*np.cumsum(f*(1+1.6*np.exp(-k/.035)))/SR)*np.exp(-k/(d*.28))+lp(R.standard_normal(n),260)*np.exp(-k/.05)*1.2)*v
def taiko(v=1,r=.8): x=rec('taiko',0,r); b=boom(50*r/.8,1.3)*.55; n=max(len(x),len(b)); y=np.zeros(n); y[:len(x)]+=x*1.2; y[:len(b)]+=b; return y*v
def out(x,fn,peak=-1.0,drive=1.0):
    x=np.stack([hp(x[:,c],32) for c in (0,1)],1); x/=np.abs(x).max(); x=np.tanh(x*drive*1.6)/np.tanh(drive*1.6); x*=10**(peak/20)/np.abs(x).max(); wavfile.write(fn,SR,(x*32767).astype(np.int16)); return x
