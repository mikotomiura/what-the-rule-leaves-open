# 記事の図 1〜3 を並べる。使い方: uv run --with matplotlib --with pillow --with numpy python tools/figures.py <絵のフォルダ> <出力のフォルダ>
# 絵のフォルダは tools/figures.mjs の出力。静止絵は media/still-4800x3200.png を使う
import json,sys,pathlib
import numpy as np, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
raw,out=map(pathlib.Path,sys.argv[1:3]); out.mkdir(parents=True,exist_ok=True); root=pathlib.Path(__file__).parent.parent
INK,SOFT,BLUE,RED="#1c2b36","#51626b","#2b4c86","#a23a45"
plt.rcParams.update({"font.family":"Helvetica","font.size":7.5,"text.color":INK,"axes.labelcolor":SOFT,"xtick.color":SOFT,"ytick.color":SOFT,"axes.edgecolor":"#a9b6b7","axes.linewidth":.6,"xtick.major.width":.6,"ytick.major.width":.6,"xtick.major.size":2.5,"ytick.major.size":2.5,"pdf.fonttype":42})
img=lambda p,b=None,w=1400:(lambda i:i.resize((w,round(w*i.height/i.width)),Image.LANCZOS) if i.width>w else i)((Image.open(p).convert("RGB").crop(b) if b else Image.open(p).convert("RGB")))
def bare(a):a.set_xticks([]);a.set_yticks([]);[s.set_visible(False) for s in a.spines.values()]
def save(f,n):f.savefig(out/f"{n}.pdf",dpi=300);f.savefig(out/f"{n}.png",dpi=200);plt.close(f)
# 図 1
# 絵の縦横の比を保つ。大きさはインチで決める（a は 3:2、コマは 1380x930 に切る）
FW,FH,PW,PH=6.3,7.13,6.3*.3267,6.3*.3267*930/1380
f=plt.figure(figsize=(FW,FH)); a=f.add_axes([0,1-4.2/FH,1,4.2/FH]); a.imshow(img(root/"media/still-4800x3200.png",w=2000),aspect="auto"); bare(a); a.text(.012,.975,"a",transform=a.transAxes,va="top",weight="bold",size=10)
for i,t in enumerate([20,47,57,73,92,106]):
    a=f.add_axes([(i%3)*.3367,(1-i//3)*(PH+.065)/FH,.3267,PH/FH]); a.imshow(img(raw/f"piece-{t:03d}.png",(30,10,1410,940)),aspect="auto"); bare(a)
    a.text(.03,.95,"bcdefg"[i],transform=a.transAxes,va="top",weight="bold",size=9); a.text(.97,.95,f"0:{t}" if t<60 else f"1:{t-60:02d}",transform=a.transAxes,va="top",ha="right",size=7.5)
save(f,"fig1")
# 図 2
B=json.load(open(raw/"board.json")); C=[("grid-32","32 points"),("grid-1024","1024 points"),("round","1024 points,\nrounded"),("shallow-common","Shallow surface,\ncommon scale"),("shallow-each","Shallow surface,\nper-image scale")]
f=plt.figure(figsize=(6.3,5.4)); L,W,G=.08,.168,.0185; ref=max(B["grid-1024"]["amp"])
for i,(k,name) in enumerate(C):
    v=B[k]; x=L+i*(W+G); lv=v["level"]
    a=f.add_axes([x,.785,W,.148]); a.imshow(img(raw/f"board-{k}.png",(360,240,1460,1050),900),aspect="auto"); bare(a); a.set_title(name,size=8,color=INK,pad=4)
    a=f.add_axes([x,.585,W,.17]); n=v["N"]; m=int(n*.2)+1 if n>32 else 7; z=np.array(v["cut"]+v["cut"][:1])*lv; t=np.arange(n+1)/n
    a.axhline(0,color="#a9b6b7",lw=.6); a.plot(t[:m+1],z[:m+1],color=RED,lw=1.4,marker="o" if n==32 else None,ms=2.6); a.set_xlim(-.004,.204); a.set_ylim(-1.12,1.12); a.set_xticks([0,.1,.2],["0","0.1",""]); a.set_yticks([-1,0,1],["−1","0","1"] if i==0 else []); a.spines[["top","right"]].set_visible(False)
    if i==0:a.set_ylabel("Height of the cut")
    if i==2:a.set_xlabel("Position along the cut (one wave of five)",labelpad=1)
    a=f.add_axes([x,.32,W,W*6.3/5.4]); a.scatter(v["x"],v["y"],s=.05,color=INK,lw=0,rasterized=True); a.set_xlim(-1,1); a.set_ylim(1,-1); a.set_xticks([]); a.set_yticks([])
    if i==0:a.set_ylabel("Particles from above")
    a=f.add_axes([x,.078,W,.2]); A=np.array(v["amp"])*lv/ref; h=np.arange(len(A)); q=A>10**(-70/20)
    a.vlines(h[q]*44,-70,20*np.log10(A[q]),color=BLUE,lw=.7); a.set_xscale("log"); a.set_xlim(36,24000); a.set_ylim(-70,4); a.set_xticks([100,1000,10000],["100","1k","10k"]); a.minorticks_off(); a.set_yticks([-60,-40,-20,0],["−60","−40","−20","0"] if i==0 else []); a.spines[["top","right"]].set_visible(False)
    a.axvline(v["hz"],color=RED,lw=1.3); a.axvline(v["power"],color=RED,lw=1.1,ls=(0,(2,1.5)))
    a.text(.97,.97,f"{v['hz']:,.0f} Hz\n({v['power']:.0f} Hz)",transform=a.transAxes,ha="right",va="top",size=7,backgroundcolor="white")
    if i==0:a.set_ylabel("Partials (dB)")
    if i==2:a.set_xlabel("Frequency (Hz)",labelpad=1)
save(f,"fig2")
# 図 3
f=plt.figure(figsize=(6.3,1.62))
for i,(p,b) in enumerate([("ring.png",(650,200,2250,1460)),("island.png",(600,210,2200,1470)),(None,(468,0,4532,3200))]):
    q=root/"media/still-4800x3200.png" if p is None else raw/p; a=f.add_axes([i*.3367,0,.3267,1]); im=img(q,b,1100); a.set_facecolor("#d5dcdb"); a.imshow(im,aspect="auto"); bare(a)
    a.text(.03,.96,"abc"[i],transform=a.transAxes,va="top",weight="bold",size=9)
save(f,"fig3")
