import numpy as np
from atact.transform import t_gamma
from atact.descriptors import centroid_1d
from atact.mapping import params
f,s,g=[float(v) for v in params(-1,0)]
KS=range(5,15)
def coef(z):
    n=len(z);Z=np.fft.rfft(z)*2/n;Z[-1]/=2
    a=np.zeros(513,complex);m=min(512,n//2);a[1:m+1]=Z[1:m+1];return a
def run(octv,seed,y,g,f=f):
    r=np.random.default_rng(seed);ph=[r.uniform(0,2*np.pi,2) for _ in range(octv)]
    hz=[];d=[];p=None
    for k in KS:
        n=2**k;x=np.arange(n)/n
        F=sum(.5**o*np.sin(2*np.pi*f*2**o*x+ph[o][0])*np.sin(2*np.pi*f*2**o*y+ph[o][1]) for o in range(octv))
        F[abs(F)<1e-12]=0
        z=t_gamma(F,g);a=coef(z);hz.append(centroid_1d(z)*44)
        d.append(np.nan if p is None else 10*np.log10((abs(a-p)**2).sum()/(abs(a)**2).sum()));p=a
    return np.array(hz),np.array(d),p
if __name__=="__main__":
    print("f,s,g",f,s,g);np.set_printoptions(linewidth=170,precision=2,suppress=True)
    print("N       ",[2**k for k in KS])
    for gg in (g,.9,1.25,2.6):
        print("=== gamma",round(gg,3))
        for o in (1,4):
            H=[];D=[]
            for seed in range(20):
                for y in np.random.default_rng(1000+seed).uniform(0,1,10):
                    h,d,_=run(o,seed,y,gg);H.append(h);D.append(d)
            H=np.array(H);D=np.array(D);R=H[:,1:]/H[:,:-1]
            print(o,"oct hz med",np.median(H,0).round(0));print("   ratio med",np.median(R,0));print("   ratio min",R.min(0));print("   ratio max",R.max(0))
            print("   diff med",np.nanmedian(D[:,1:],0));print("   diff min",D[:,1:].min(0));print("   diff max",D[:,1:].max(0))
    # 切る場所で音がどれだけ変わるか（N=1024、各切り口の強さをそろえ、符号を合わせて比べる）
    for o in (1,4):
        out=[]
        for seed in range(20):
            A=[]
            for y in np.random.default_rng(1000+seed).uniform(0,1,10):
                a=run(o,seed,y,g)[2];A.append(a/np.linalg.norm(a))
            for i in range(10):
                for j in range(i):
                    out.append(10*np.log10(min(np.linalg.norm(A[i]-A[j]),np.linalg.norm(A[i]+A[j]))**2+1e-15))
        print(o,"oct: cut-to-cut diff dB  median",np.median(out).round(1),"min",min(out).__round__(1),"max",max(out).__round__(1))
