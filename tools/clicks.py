"""音のプチッという途切れを探す。6 kHz より上が、前後より急に強くなる所を出す。使い方: python3 tools/clicks.py <wav...>"""
import sys, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, medfilt
for p in sys.argv[1:]:
    sr,x=wavfile.read(p); h=sosfilt(butter(6,6000,"high",fs=sr,output="sos"),x/32768,axis=0); w=sr//500; n=len(h)//w
    e=np.sqrt((h[:n*w].reshape(n,-1)**2).mean(1)); b=np.maximum(medfilt(e,101),1.5e-5); i=np.flatnonzero(e/b>8)
    print(p,"見つかった所（秒, 倍, dB）:",[(round(j*w/sr,3),round(e[j]/b[j]),round(20*np.log10(e[j]))) for j in i[np.r_[True,np.diff(i)>25]][:20]] if len(i) else "なし")
