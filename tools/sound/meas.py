import sys,numpy as np
from scipy.io import wavfile
sr,x=wavfile.read(sys.argv[1]); x=x.astype(float)/32768; x=x.mean(1) if x.ndim>1 else x
E=[20,60,120,250,500,1000,2000,4000,8000,16000]; st=float(sys.argv[2]) if len(sys.argv)>2 else .25; n=int(st*sr)
print('t    '+' '.join(f'{a:>5}' for a in E[:-1])+'   rms')
for i in range(0,len(x)-n,n):
    s=np.abs(np.fft.rfft(x[i:i+n]*np.hanning(n)))**2; f=np.fft.rfftfreq(n,1/sr); print(f'{i/sr:4.2f} '+' '.join(f'{10*np.log10(s[(f>=a)&(f<b)].sum()/n**2+1e-12):5.0f}' for a,b in zip(E,E[1:])),f'{20*np.log10(np.sqrt((x[i:i+n]**2).mean())+1e-9):6.1f}')
