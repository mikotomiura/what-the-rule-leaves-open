"""音を数で確かめる（聞く代わりにはならない）。使い方: python3 tools/listen.py <wav...>
ざらつき: 近い高さの部分音どうしのうなり（Vassilakis 2001 の式）を、強い 40 本で足したもの。相対の比べだけに使う。線の音の値で、風のような雑音には当てはまらない。"""
import sys, numpy as np
from scipy.io import wavfile
from scipy.signal import find_peaks
from concurrent.futures import ThreadPoolExecutor
fs_=sys.argv[1:]
def rough(m,sr):
    n=len(m); X=np.abs(np.fft.rfft(m*np.hanning(n)))/n*4; f=np.fft.rfftfreq(n,1/sr); p,_=find_peaks(X,height=X.max()*1e-3); p=p[(f[p]>30)]; p=p[np.argsort(-X[p])[:40]]
    if len(p)<2: return 0.
    a,b=np.meshgrid(p,p); q=a<b; F1,F2,A1,A2=f[a][q],f[b][q],X[a][q],X[b][q]; lo,hi=np.minimum(A1,A2),np.maximum(A1,A2); s=.24/(.0207*np.minimum(F1,F2)+18.96); d=np.abs(F2-F1)
    r=(lo*hi)**.1*.5*(2*lo/(lo+hi))**3.11*(np.exp(-3.5*s*d)-np.exp(-5.75*s*d)); return float((r*lo*hi).sum()/(X[p]**2).sum())
def one(path):
    sr,x=wavfile.read(path); x=x/32768; m=x.mean(1); w=sr; L=[]
    for i in range(0,len(m)-w,w):
        s=m[i:i+w]; e=np.sqrt((s**2).mean())+1e-9; X=np.abs(np.fft.rfft(s*np.hanning(w)))**2; f=np.fft.rfftfreq(w,1/sr); X[f<20]=0; X+=1e-30
        L.append((20*np.log10(e),(X*f).sum()/X.sum(),X[f<150].sum()/X.sum(),X[f>2000].sum()/X.sum(),np.abs(s).max()/e,rough(s,sr) if e>3e-3 else np.nan))
    return sr,x,m,np.array(L)
with ThreadPoolExecutor(4) as ex: R=list(ex.map(one,fs_))
for p,(sr,x,m,L) in zip(fs_,R):
    on=L[:,0]>-50; print(f"\n{p}\n  秒ごと dB: "+" ".join(f"{v:.0f}" for v in L[:,0])); 
    print("  重心 Hz: "+" ".join(f"{v:.0f}" for v in L[:,1])); print("  山/平均: "+" ".join(f"{v:.1f}" for v in L[:,4]))
    print(f"  150 Hz 未満 {L[on,2].mean():.2f} / 2 kHz 超 {L[on,3].mean():.4f} / ざらつき {np.nanmean(L[:,5]):.4f} / 左右の相関 {np.corrcoef(x[:,0],x[:,1])[0,1]:.2f}")
