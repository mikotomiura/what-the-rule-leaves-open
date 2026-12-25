"""照合の値を論文の生成器（~/Affective-Tactility の src/atact）だけから作る。作品の JS は使わない。
使い方: cd ~/Affective-Tactility && PYTHONPATH=src uv run --no-sync python <この repo>/tests/make_reference.py"""
import json, pathlib, subprocess, numpy as np
from atact.transform import t_gamma, t_gamma_eps
from atact.descriptors import centroid_1d
from atact.mapping import params
from atact.field import _octave
rows=[]
g0=float(params(-1,0)[2]); g1=float(params(1,0)[2])
for f,g,e in [(5,1,0),(5,2.6,0),(5,.9,0),(5,2.6,.353),(5.25,1,0),(5.25,2.6,0),(5,g0,0),(5,g0,.353),(5,g1,0)]:
    prev=None
    for k in range(5,15):
        n=2**k; u=np.sin(2*np.pi*f*np.arange(n)/n); u[np.abs(u)<1e-12]=0
        z=t_gamma_eps(u,g,e) if e else t_gamma(u,g)
        Z=np.fft.rfft(z)*2/n; Z[-1]/=2
        a=np.zeros(513,complex); m=min(512,n//2); a[1:m+1]=Z[1:m+1]
        d=None if prev is None else float(10*np.log10((abs(a-prev)**2).sum()/(abs(a)**2).sum()+1e-15)); prev=a
        rows.append(dict(f=f,g=g,eps=e,N=n,hz=float(centroid_1d(z))*44,diff=d))
# 4 オクターブの面の切り口（seed 42、位相は生成器と同じ順に引く。振幅の和で割る）
cut=[]
for f,g in [(5,g0),(5,.9),(4,2.6),(5.25,g0)]:
    rng=np.random.default_rng(42); ph=[rng.uniform(0,2*np.pi,2) for _ in range(4)]; y=(np.floor(.9*f-.25)+.25)/f; prev=None
    for k in range(5,15):
        n=2**k; F=sum(.5**o*_octave(np.arange(n)/n,y,f*2**o,*ph[o]) for o in range(4))/1.875
        z=t_gamma(F,g); Z=np.fft.rfft(z)*2/n; Z[-1]/=2
        a=np.zeros(513,complex); m=min(512,n//2); a[1:m+1]=Z[1:m+1]
        d=None if prev is None else float(10*np.log10((abs(a-prev)**2).sum()/(abs(a)**2).sum())); prev=a
        cut.append(dict(f=f,g=g,N=n,hz=float(centroid_1d(z))*44,diff=d))
commit=subprocess.run(["git","rev-parse","HEAD"],capture_output=True,text=True,check=True).stdout.strip()
out=dict(source="affective-relief-audit src/atact",commit=commit,params={f"{V},{A}":[float(v) for v in params(V,A)] for V,A in [(-1,0),(1,0),(.3,-.7)]},rows=rows,cut4=cut)
(pathlib.Path(__file__).parent/"reference.json").write_text(json.dumps(out,indent=1)+"\n")
