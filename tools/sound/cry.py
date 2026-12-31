from voice import *
D=73.42; N=lambda s:D*2**(s/12); m=Mix(5.4)
B=[.5,1.12,1.74]
# the breath before, a low roll and a horn far behind
for i in range(6): m.add(taiko(.16+i*.05,.95),.02+i*.078,1,(-1)**i*.35)
m.add(bp(R.standard_normal(int(.5*SR)),350,1600)*np.linspace(0,1,int(.5*SR))**2*.05,0)
for i,b in enumerate(B[:2]):
    at=b-.045; m.add(choir([(N(0),1),(N(12),1.1),(N(19),.7)],.2,n=7,v0='oh',v1='uh',att=.03,rel=.2,scoop=2.5,grit=.9,vib=0,fall=4),at,.42+.06*i); m.add(rec('crowd',i,1.0)[:int(.55*SR)]*np.linspace(1,0,int(.55*SR)),at-.02,.8,.3-.6*i); m.add(taiko(1.5),b,1); m.add(boom(46),b,.8)
b=B[2]; at=b-.05
m.add(choir([(N(0),1.1),(N(7),.7),(N(12),1.2),(N(15),.55),(N(19),.95),(N(24),.8)],1.05,n=7,v0='oh',v1='ah',att=.05,rel=.95,scoop=3,grit=.55,vib=.35,morph=.18),at,.42)
m.add(rec('crowd',2,.95),at-.05,.9,.2); m.add(rec('crowd',1,.86),at,.7,-.4); m.add(taiko(1.9,.7),b); m.add(boom(40,2.2),b,1.3); m.add(taiko(.45,.8),b+.31,1,.3); m.add(taiko(.6,.75),b+.62,1,-.3)
for s,v in ((0,.5),(7,.3),(12,.34)): m.add(horn(N(s),1.1,.05,.9),at,v*.5)
x=room(m.b,2.8,.025,.5)[:int(4.6*SR)]; x[-int(1.2*SR):]*=np.linspace(1,0,int(1.2*SR))[:,None]**1.5
out(x,'warcry.wav',-1.5,1.1)
