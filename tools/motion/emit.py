import numpy as np
out=np.load('clips.npy',allow_pickle=True).item(); from bake import NAMES
I={n:i for i,n in enumerate(NAMES)}; N=48; BODY='px py hx hy hz cx cy cz nx ny nz lx ly lz le rx ry rz re'.split(); txt=[]
WIN={'walk':(1,29),'run':(2,17)}
for c in('walk','run'):
    D,T,S,_=out[c]; a,b=WIN[c]; at=lambda n,f: np.interp(f%N,np.arange(N+1),np.r_[D[:,I[n]],D[0,I[n]]]); at=np.vectorize(at,excluded=[0]); per=lambda f,z0=0:f
    body=[[round(float(at(n,a+48*i/32)),3) for i in range(32)] for n in BODY]
    st=np.linspace(a,b,13); sw=np.linspace(b,a+N,17); lin=lambda v:v-np.linspace(v[0],v[-1],len(v))
    # standing on it: what the ankle does while the sole rolls from heel to toe. V: the pace of the ground in this clip
    V=S/N; g=at('az',st)+V*(st-a); mid=g[4]; roll=g-mid; bump=lin(at('az',sw)); f=lambda v:[round(float(x),3) for x in v]
    print(c,'duty',(b-a)/N,'roll',f(roll),'bump',f(bump),'y',f(at('ay',st)),f(at('ay',sw)))
    txt.append(f"{c}: {{ stride: {S:.3f}, duty: {(b-a)/N:.3f}, body: {body}, roll: {f(roll)}, up: {f(np.maximum(0,at('ay',st)))}, tip: {f(at('ap',st))}, bump: {f(bump)}, lift: {f(np.maximum(0,at('ay',sw)))}, swing: {f(at('ap',sw))} }}".replace(', ',',').replace('0.','.'))
open('gait_data.txt','w').write('const GAIT9 = { body: '+repr(BODY).replace(' ','')+',\n  '+',\n  '.join(txt)+' };\n'); print(len(open('gait_data.txt').read()))
