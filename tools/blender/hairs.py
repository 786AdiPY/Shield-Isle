"""Four locks of hair as a picture: where there is hair, how light it is, how it bulges. u runs from root to tip, v across."""
import numpy as np
def strip(W,H,seed=4): # returns shade, cover, height, each H x W
    r=np.random.default_rng(seed); w=W//4; SH=np.full((H,W),.62,np.float32); CO=np.zeros((H,W),np.float32); HT=np.zeros((H,W),np.float32); v=(np.arange(H)+.5)/H
    for k in range(4):
        x0=k*w; order=[]
        for i in range(95):
            root=r.uniform(.12,.88); cl=round(root*3)/3; tip=.5+(cl-.5)*.72+r.normal(0,.035); L=r.uniform(.66,.99)*(1-.42*abs(tip-.5)); order.append((r.random(),root,tip,L,r.uniform(.024,.05),r.uniform(.56,.78),r.uniform(-.05,.05)))
        for z,root,tip,L,wd,sh,b in sorted(order):
            for x in range(w):
                u=x/w/L
                if u>=1: break
                c=root+(tip-root)*u**1.25+b*np.sin(u*3.1); ww=wd*(1-u**2.6)*.62+.004; d=(v-c)/ww; m=np.abs(d)<1; h=np.sqrt(np.clip(1-d*d,0,1)); SH[m,x0+x]=(sh*(.72+.36*h))[m]; CO[m,x0+x]=1; HT[m,x0+x]=(z*.35+h*.3)[m]
    return SH,CO,HT
def normal(HT,k=2.2): gy,gx=np.gradient(HT); n=np.stack([-gx*k,-gy*k,np.ones_like(HT)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return n*.5+.5
if __name__=='__main__':
    from PIL import Image; S,C,H=strip(1024,150); Image.fromarray((np.dstack([S,S,S,C])*255).astype(np.uint8)[::-1]).save('/home/claude/blend/hair.png')
