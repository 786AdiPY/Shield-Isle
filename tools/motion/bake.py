from mo import *
R=Rig('Xbot.glb'); sk=R.j['skins'][0]; ib=R.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
rest={R.N[n]['name'].replace('mixamorig:',''):np.linalg.inv(m) for n,m in zip(sk['joints'],ib)}
def rot(m): u,_,v=np.linalg.svd(m[:3,:3]); return u@v
RR={k:rot(m) for k,m in rest.items()}; HIP=rest['Hips'][1,3]; ANK=rest['LeftFoot'][1,3]; SC=.88/.889; N=48
def eul(m): # three.js order XYZ
    y=np.arcsin(np.clip(m[0,2],-1,1)); return [np.arctan2(-m[1,2],m[2,2]),y,np.arctan2(-m[0,1],m[0,0])]
def arm(u,f):
    u=u/np.linalg.norm(u); f=f/np.linalg.norm(f); c=np.clip(u@f,-1,1); w=f-c*u; w0=np.array([0,0,1.])-u[2]*u; w=w/max(1e-6,np.linalg.norm(w)); k=min(1,np.arccos(c)/.35); w=w*k+w0/np.linalg.norm(w0)*(1-k); w-=(w@u)*u; w/=np.linalg.norm(w); y=-u; x=np.cross(y,w); return eul(np.stack([x,y,w],1))+[-np.arccos(c)]
NAMES='px py pz hx hy hz cx cy cz nx ny nz lx ly lz le rx ry rz re ax ay az ap aw bx by bz bp bw'.split()
MIR={'px':('px',-1),'hy':('hy',-1),'hz':('hz',-1),'cy':('cy',-1),'cz':('cz',-1),'ny':('ny',-1),'nz':('nz',-1)}
for a,b in('lr','ab'):
    for n in NAMES:
        if n[0]==a: s=-1 if (a=='l' and n[1] in'yz') or (a=='a' and n[1] in 'xw') else 1; MIR[n]=(b+n[1:],s); MIR[b+n[1:]]=(n,s)
def frame(ch,t):
    p=R.pose(ch,t); q=lambda k:rot(p[k])@RR[k].T; P=lambda k:p[k][:3,3]; h,c,n=q('Hips'),q('Spine2'),q('Head'); o={}
    mid=(P('LeftUpLeg')+P('RightUpLeg'))/2
    o['px'],o['py'],o['pz']=P('Hips')[0]*SC,(P('Hips')[1]-HIP)*SC,0
    o['hx'],o['hy'],o['hz']=eul(h); o['cx'],o['cy'],o['cz']=eul(h.T@c); o['nx'],o['ny'],o['nz']=eul(c.T@n)
    for s,k in(('l','Left'),('r','Right')): v=arm(c.T@(P(k+'ForeArm')-P(k+'Arm')),c.T@(P(k+'Hand')-P(k+'ForeArm'))); [o.__setitem__(s+a,x) for a,x in zip('xyze',v)]
    for s,k in(('a','Left'),('b','Right')):
        f=q(k+'Foot'); d=f@np.array([0,0,1.]); o[s+'x']=P(k+'Foot')[0]*SC; o[s+'y']=(P(k+'Foot')[1]-ANK)*SC; o[s+'z']=(P(k+'Foot')[2]-mid[2])*SC; o[s+'p']=-np.arcsin(np.clip(d[1],-1,1)); o[s+'w']=np.arctan2(d[0],d[2])
    return [o[n] for n in NAMES]
out={}
for c in('walk','run','idle'):
    ch,T=R.clip(c); L=T; D=np.array([frame(ch,L*i/N) for i in range(N)]); D=np.unwrap(D,axis=0); I={n:i for i,n in enumerate(NAMES)}
    if c!='idle':
        # stance: foot low and moving steadily back
        z=D[:,I['az']]; vz=-np.gradient(np.r_[z,z,z])[N:2*N]*N/T; ylow=D[:,I['ay']]+0
        # phase 0 = left foot most forward, just before it comes down
        i0=int(np.argmax(z)); D=np.roll(D,-i0,0)
        M=np.zeros_like(D)
        for n in NAMES: m,s=MIR.get(n,(n,1)); M[:,I[n]]=s*np.roll(D[:,I[m]],-N//2)
        D=D*.4+M*.6 if False else (D+M)/2
        z=D[:,I['az']]; y=D[:,I['ay']]; vz=-np.gradient(np.r_[z,z,z])[N:2*N]*N/T; mid=vz>0; V=np.median(vz[(vz>0)&(y<np.sort(y)[N//3])]); con=(abs(vz-V)<V*.35)&(y<.09 if c=='walk' else y<.1); print(c,'T',T,'V',V.round(2),'stride',(V*T).round(2),'stance',np.where(con)[0],'lift',y.max().round(2)); print(' ankle z',z[::4].round(2),'y',y[::4].round(2),'p',D[::4,I['ap']].round(2),'x',D[::4,I['ax']].round(2))
        out[c]=(D,T,V*T,con)
    else: out[c]=(D,T,0,None)
    for g in('px py pz','hx hy hz','cx cy cz','nx ny nz','lx ly lz le','rx ry rz re'): print('  ',g,[ (D[:,I[n]].min().round(2),D[:,I[n]].max().round(2)) for n in g.split()])
np.save('clips.npy',out,allow_pickle=True)
