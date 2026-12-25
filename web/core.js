/* 計算の核。頁にそのまま埋め込まれ、tests/ と tools/ からも同じものを読む。
   式は論文の生成器（affective-relief-audit の src/atact/mapping.py・transform.py・descriptors.py）と同じ。 */
const BASE=44, SMAX=.30, RATE=48000, LN=12000, HMAX=512;
function params(S){ if(S.mode==="free")return{f:S.f,s:S.s,g:S.g};
  const p=(S.A+1)/2,q=(1-S.V)/2;return{f:3+4*p,s:.06+.24*q,g:.9+1.7*(.65*p+.35*q)} }
function T(u,g,e){ return e>0? u*Math.pow(u*u+e*e,(1/g-1)/2)/Math.pow(1+e*e,(1/g-1)/2) : Math.sign(u)*Math.pow(Math.abs(u),1/g) }
/* sin の丸め誤差で 0 が 1e-16 になると冪で膨らむので、0 に戻す */
const sn=t=>{const v=Math.sin(2*Math.PI*t);return Math.abs(v)<1e-12?0:v};
/* 4 オクターブの面（論文の面）。位相は論文の生成器が seed 42 で引く値（周期を 1 とする）。振幅の和 1.875 で割る。
   論文は面の最大値で割るが、eps = 0 なら違いは全体の倍率だけ */
const PX=[0.7739560485559633, 0.8585979199113825, 0.09417734788764952, 0.761139701990353], PY=[0.43887843975205226, 0.6973680290593639, 0.9756223516367558, 0.7860643052769538];
/* o 重ねた面の、格子 j 行 i 列の F。o = 1 は sin × sin（位相 0） */
const octs=(f,o,t,ph)=>Array.from({length:o},(_,k)=>o===1?sn(f*t):sn(f*2**k*t+ph[k])*.5**k/1.875);
/* 切る位置（0 から 1）。1 オクターブでは、そこの sin がちょうど 1 になる */
const cutY=f=>(Math.floor(.9*f-.25)+.25)/f;
/* 面の F の最小と最大。4 オクターブは ±1 に届かないので、min-max の書き出しに要る。T は単調なので、高さの最小と最大は T を通せばよい */
const SPAN={};
function span(f,o){if(o===1)return[-1,1];if(SPAN[f])return SPAN[f];const n=512,X=[],Y=[];let lo=9,hi=-9;for(let i=0;i<n;i++){X.push(Array.from({length:o},(_,k)=>sn(f*2**k*i/n+PX[k])));Y.push(octs(f,o,i/n,PY))}
  for(const a of X)for(const b of Y){let u=0;for(let k=0;k<o;k++)u+=a[k]*b[k];if(u<lo)lo=u;if(u>hi)hi=u}return SPAN[f]=[lo,hi]}
/* min-max で書き出すときの倍率とずれ。最小が -1、最大が 1 になる */
function fit(f,g,e,o){const[a,b]=span(f,o).map(u=>T(u,g,e));return{k:2/(b-a),c:-(a+b)/(b-a)}}
function profile(f,g,e,N,o=1){const z=new Float64Array(N);if(o===1){for(let i=0;i<N;i++)z[i]=T(sn(f*i/N),g,e);return z}
  const c=octs(f,o,cutY(f),PY);for(let i=0;i<N;i++){let u=0;for(let k=0;k<o;k++)u+=c[k]*sn(f*2**k*i/N+PX[k]);z[i]=T(u,g,e)}return z}
function fft(z){const n=z.length,re=Float64Array.from(z),im=new Float64Array(n);
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){const t=re[i];re[i]=re[j];re[j]=t}}
  for(let L=2;L<=n;L<<=1)for(let i=0;i<n;i+=L)for(let k=0;k<L/2;k++){const a=-2*Math.PI*k/L,c=Math.cos(a),s=Math.sin(a),p=i+k,q=p+L/2,
    x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}
  return{re,im}}
/* 振幅で重みを付けた重心（論文の式 A1。k と N−k の両方を数える） */
function centroid(F){const n=F.re.length;let a=0,b=0;for(let k=1;k<n;k++){const m=Math.hypot(F.re[k],F.im[k]);a+=Math.min(k,n-k)*m;b+=m}return a/b}
/* 重みだけをパワーにした重心（知覚の研究が使う形） */
function centroidP(F){const n=F.re.length;let a=0,b=0;for(let k=1;k<=n/2;k++){const p=(F.re[k]**2+F.im[k]**2)*(k===n/2?.25:1);a+=k*p;b+=p}return a/b}
/* 鳴らせる倍音の振幅。44 Hz の 512 倍（22.5 kHz）まで。それより上の倍音は、数には入るが音には入らない */
function partials(F){const n=F.re.length,h=Math.min(n/2,HMAX),a=new Float64Array(HMAX+1),b=new Float64Array(HMAX+1);
  for(let k=1;k<=h;k++){const w=(k===n/2?1:2)/n;a[k]=w*F.re[k];b[k]=-w*F.im[k]}return{a,b}}
/* 音どうしの差の大きさ（dB。0 が元の音と同じ強さ） */
function diffDb(p,q){let d=0,s=0;for(let k=1;k<=HMAX;k++){d+=(p.a[k]-q.a[k])**2+(p.b[k]-q.b[k])**2;s+=p.a[k]**2+p.b[k]**2}return 10*Math.log10(d/s+1e-15)}
/* 48 kHz で 12000 標本 = 44 Hz のちょうど 11 周期。PeriodicWave は高い倍音を落とすので、自分で足し合わせる */
const CS=new Float64Array(LN).map((_,i)=>Math.cos(2*Math.PI*i/LN));
function synth({a,b}){const x=new Float64Array(LN);
  for(let k=1;k<=HMAX;k++){if(Math.abs(a[k])+Math.abs(b[k])<1e-9)continue;const st=k*11%LN;
    for(let i=0,c=0,s=LN*3/4;i<LN;i++){x[i]+=a[k]*CS[c]+b[k]*CS[s];c+=st;if(c>=LN)c-=LN;s+=st;if(s>=LN)s-=LN}}
  return x}
/* 切り替えの位相合わせ: 時刻 t（標本の番号）に、前の音と同じ位相から始める */
const phaseAt=(t,t0)=>((t-t0)%LN+LN)%LN;
/* 深淵の高さ。a = [削ぐ, 丸める, 押し込める]、どれも 0 から 1。押し込めるは、半分までで外側が、残りで裂け目ごと浅くなる。
   深さや幅の配り方は絵のための作りもの。template.html の GLSL の H() と同じ式 */
const TOP=.17,LOW=.15,sst=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v)};
function rift(x,y,a){const g=params({mode:"rule",V:-1,A:0}).g,t=Math.abs(y-.02+.13*Math.sin(2.3*x+.6)+.05*Math.sin(5.1*x)),w=.25+.07*Math.sin(1.7*x+2.),d=t-w,kr=a[1]*sst(.10,.42,d),kp=Math.min(1,2*a[2])*sst(.02,.40,d);
  let v=0;for(let k=0;k<4;k++)v+=.5**k*(k?1-.92*kr:1)*Math.sin(2*Math.PI*(2.2*2**k*x+PX[k]))*Math.sin(2*Math.PI*(2.2*2**k*y+PY[k]));v/=1.35;
  const amp=(.13+.36*Math.exp(-(((d-.03)/.15)**2)))*(1-.55*kr)*(1-.72*kp),hole=t<w?-.86*Math.pow(1-(t/w)**2,1/g):0;
  return{h:Math.max(-.88,Math.min(hole+amp*T(v,g,1.1*kr),1+(TOP-1)*a[0]))*(1+(LOW-1)*Math.max(0,2*a[2]-1)),k:kr}}
/* 鳴らす線: 手前を横切るまっすぐな線。削ぐ・丸める・押し込めるの 3 つがどれも音に届く所を、records/abyss-line の計算で選んだ */
const CUTY=.5,riftCut=(a,N)=>new Float64Array(N).map((_,i)=>rift(i/N*2-1,CUTY,a).h);
