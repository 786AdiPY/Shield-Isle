"""Mixamo clips (walk, run, idle) from the three.js sample characters -> the commander's own joints. Writes game/gait.js"""
import json,struct,numpy as np,sys
CT={5126:('f4',4),5123:('u2',2),5125:('u4',4),5121:('u1',1)}; NC={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}
def quat(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
class Rig:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]; s.N=s.j['nodes']; s.par=[-1]*len(s.N)
        for i,x in enumerate(s.N):
            for c in x.get('children',[]): s.par[c]=i
        s.id={x.get('name','').replace('mixamorig:',''):i for i,x in enumerate(s.N)}
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t,z=CT[a['componentType']]; k=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0) or z*k
        return np.array([np.frombuffer(s.b,t,k,o+st*q) for q in range(a['count'])]).astype(float)
    def clip(s,name):
        a=[x for x in s.j['animations'] if x['name'].lower()==name][0]; ch={}
        for c in a['channels']: p=a['samplers'][c['sampler']]; ch[(c['target']['node'],c['target']['path'])]=(s.acc(p['input'])[:,0],s.acc(p['output']))
        return ch,max(t[-1] for t,_ in ch.values())
    def pose(s,ch,t):
        W={}
        def w(i):
            if i<0: return np.eye(4)
            if i in W: return W[i]
            n=s.N[i]; T=np.array(n.get('translation',[0,0,0]),float); Q=np.array(n.get('rotation',[0,0,0,1]),float); S=np.array(n.get('scale',[1,1,1]),float)
            if ch:
                for p in('translation','rotation','scale'):
                    if (i,p) in ch:
                        k,v=ch[(i,p)]; q=min(max(np.searchsorted(k,t)-1,0),len(k)-2) if len(k)>1 else 0; f=np.clip((t-k[q])/(k[q+1]-k[q]),0,1) if len(k)>1 else 0; a0=v[q]; b0=v[q+1] if len(k)>1 else a0
                        if p=='rotation' and a0@b0<0: b0=-b0
                        r=a0+(b0-a0)*f
                        if p=='rotation': Q=r/np.linalg.norm(r)
                        elif p=='translation': T=r
                        else: S=r
            m=np.eye(4); m[:3,:3]=quat(Q)*S; m[:3,3]=T; W[i]=w(s.par[i])@m; return W[i]
        return {n:w(i) for n,i in s.id.items() if n}
if __name__=='__main__':
    for f in('Soldier','Xbot'):
        R=Rig(f+'.glb')
        # rest pose from the skin's inverse bind matrices
        sk=R.j['skins'][0]; ib=R.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
        rest={R.N[n]['name'].replace('mixamorig:',''):np.linalg.inv(m) for n,m in zip(sk['joints'],ib)}
        g=lambda k:rest[k][:3,3]
        print(f,'rest hip',g('Hips').round(3),'thigh',np.linalg.norm(g('LeftUpLeg')-g('LeftLeg')).round(3),'shin',np.linalg.norm(g('LeftLeg')-g('LeftFoot')).round(3),'ankle',g('LeftFoot').round(3),'toe',g('LeftToeBase').round(3),'arm',g('LeftArm').round(3),g('LeftHand').round(3))
        for c in('walk','run','idle'):
            ch,T=R.clip(c); print(c,T); 
            for t in np.linspace(0,T,9)[:-1]:
                p=R.pose(ch,t); print('  ',*[f"{k[:9]}{p[k][:3,3].round(2)}" for k in('Hips','LeftFoot','LeftToeBase','RightFoot')])
