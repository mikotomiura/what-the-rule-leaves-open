/* 鳴らし方。音の元は起伏の切り口（core.js の partials）で、ここでは高さ・強弱・響き・左右だけを決める。
   頁（AudioContext）と書き出し（OfflineAudioContext）の両方で同じものを使う。 */
/* 決まった乱数。何度作っても同じ音になる */
const dice=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 風: 切り口の倍音を 1 本ずつ細い帯に広げ、雑音にする。形の倍音の並びは残り、弦や電子音のような線の音にはならない。
   layers: 倍音 {H, ratio 高さの比, fc これより上を弱める, slope, width 帯の広さ（割合）, gain}。bands: 形によらない帯 {f 中心, w 広さ（オクターブ）, gain}。
   左右は別の雑音なので、音が広がる。長さは CLOUD 標本（約 1.4 秒） */
const CLOUD=65536,TW={};
/* 長い並びの逆変換（割り算なし）。re と im を入れ替えて渡すと順変換になる */
function turnBack(re,im){const n=re.length,[C,S]=TW[n]??=[Math.cos,Math.sin].map(f=>new Float64Array(n/2).map((_,i)=>f(2*Math.PI*i/n)));for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let L=2;L<=n;L<<=1){const h=L>>1,st=n/L;for(let o=0;o<n;o+=L)for(let k=0,w=0;k<h;k++,w+=st){const p=o+k,q=p+h,c=C[w],s=S[w],x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}}
function cloud(ctx,{layers=[],bands=[]},seed){const df=RATE/CLOUD,half=CLOUD/2,pw=new Float64Array(half),r=dice(seed),put=(hz,sg,p)=>{const a=Math.max(1,Math.floor((hz-3.5*sg)/df)),b=Math.min(half-1,Math.ceil((hz+3.5*sg)/df)),q=p*df/(sg*2.5066);for(let i=a;i<=b;i++){const z=(i*df-hz)/sg;pw[i]+=q*Math.exp(-.5*z*z)}};
  for(const l of layers){const A=[];let top=0;for(let k=1;k<=HMAX;k++){const hz=k*BASE*l.ratio;if(hz>9000)break;const v=(l.H.a[k]**2+l.H.b[k]**2)*Math.pow(1+(hz/l.fc)**2,-l.slope)/(1+((l.from??0)/hz)**6);A.push([hz,v]);if(v>top)top=v}for(const[hz,v]of A)if(v>top*1e-5)put(hz,Math.max(1.2,hz*l.width),v*l.gain**2)}
  for(const b of bands)if(b.gain>0)put(b.f,b.f*b.w*.35,b.gain**2);
  const re=new Float64Array(CLOUD),im=new Float64Array(CLOUD);for(let i=1;i<half;i++){if(pw[i]<1e-16)continue;const m=Math.sqrt(pw[i])/2,p=6.2832*r(),q=6.2832*r(),a=m*Math.cos(p),b=m*Math.sin(p),c=m*Math.cos(q),d=m*Math.sin(q);re[i]=a-d;im[i]=b+c;re[CLOUD-i]=a+d;im[CLOUD-i]=c-b}
  turnBack(re,im);const B=ctx.createBuffer(2,CLOUD,RATE);B.getChannelData(0).set(re);B.getChannelData(1).set(im);return B}
/* 強さ（実効値） */
const power=H=>{let s=0;for(let k=1;k<=HMAX;k++)s+=H.a[k]**2+H.b[k]**2;return Math.sqrt(s/2)};
/* 響き。高い音ほど早く消える残響を作る */
const ROOM={sec:7,wet:.55};
/* 低い音は響かせない。響かせると細かくふくらんで縮み、エンジンのように聞こえる */
const LOWCUT=1-Math.exp(-2*Math.PI*260/48000);
function tail(){const n=RATE*ROOM.sec|0,pre=RATE*.025|0;return[0,1].map(c=>{const r=dice(9+c),d=new Float32Array(n);let y=0,e=0,u=0,v=0;for(let i=pre;i<n;i++){const t=(i-pre)/RATE,q=.5*Math.exp(-t*1.4)+.025;y+=q*(r()*2-1-y);u+=LOWCUT*(y-u);v+=LOWCUT*(y-u-v);d[i]=(y-u-v)*Math.exp(-6.9*t/ROOM.sec)*Math.min(1,t/.04);e+=d[i]**2}
    const g=1/Math.sqrt(e);return d.map(v=>v*g)})}
/* 頁で鳴らすとき */
function space(ctx,out){const I=ctx.createBuffer(2,RATE*ROOM.sec|0,RATE),w=ctx.createGain(),cv=ctx.createConvolver(),inp=ctx.createGain();tail().forEach((d,c)=>I.getChannelData(c).set(d));cv.normalize=false;cv.buffer=I;w.gain.value=ROOM.wet;inp.connect(out);inp.connect(cv).connect(w).connect(out);return inp}
/* 書き出すとき。Chrome の残響の部品は、実時間より速く書き出すと間に合わずに途切れることがあり、結果も毎回変わる。だから自分で畳み込む。
   残響は実数なので、2 つの区間を実部と虚部に入れて一度に計算する */
function reverb(x,ir,M=1<<20){const hop=M-ir.length,out=Float32Array.from(x),hr=new Float64Array(M),hi=new Float64Array(M);hr.set(ir);turnBack(hi,hr);
  for(let s=0;s<x.length;s+=2*hop){const re=new Float64Array(M),im=new Float64Array(M);re.set(x.subarray(s,s+hop));im.set(x.subarray(s+hop,s+2*hop));turnBack(im,re);
    for(let i=0;i<M;i++){const a=re[i],b=im[i];re[i]=a*hr[i]-b*hi[i];im[i]=a*hi[i]+b*hr[i]}turnBack(re,im);
    for(const[d,o]of[[re,s],[im,s+hop]])for(let i=0,n=Math.min(M,x.length-o);i<n;i++)out[o+i]+=ROOM.wet*d[i]/M}
  return out}
/* 雲を 1 つ流す。隣の雲と半分ずつ重ねる。別々の雑音なので、強さの 2 乗の和が一定になる窓を使う */
const VEIL=Array.from({length:33},(_,i)=>Math.sin(Math.PI*i/32));
function drift(ctx,out,B,t,dur,curve=VEIL){const o=ctx.createBufferSource(),g=ctx.createGain();o.buffer=B;g.gain.value=0;g.gain.setValueCurveAtTime(Float32Array.from(curve),t,dur);o.connect(g).connect(out);o.start(t);o.stop(t+dur+.02)}
/* うなり: 切り口の倍音を細めの風にして、高さを from から to へ滑らせる。ゆっくり寄せて、ゆっくり引く */
function howl(ctx,out,B,{t,dur,from,to,gain,pan}){const o=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();o.buffer=B;o.loop=true;o.playbackRate.setValueAtTime(from,t);o.playbackRate.linearRampToValueAtTime(to,t+dur);p.pan.setValueAtTime(pan,t);p.pan.linearRampToValueAtTime(-pan,t+dur);
  g.gain.value=0;g.gain.setValueCurveAtTime(Float32Array.from(VEIL,v=>gain*v*v),t,dur);o.connect(g).connect(p).connect(out);o.start(t);o.stop(t+dur+.02)}
/* 水: 小さな泡の音（高さが少し上がりながら消える）をたくさん重ねた流れ。1 粒ずつは聞き分けられない密さにする */
function stream(ctx,seed,sec,rate,low=320,high=1500){const n=RATE*sec|0,B=ctx.createBuffer(2,n,RATE),r=dice(seed),L=[B.getChannelData(0),B.getChannelData(1)];
  for(let q=0;q<rate*sec;q++){const f=low*Math.pow(high/low,Math.pow(r(),1.4)),tau=.012+9/f*r(),m=Math.min(n,Math.ceil(tau*6*RATE)),o=r()*(n-m)|0,amp=(.4+.6*r())*Math.sqrt(low/f),pan=r(),up=.2+.6*r();let ph=0;
    for(let i=0;i<m;i++){const s=i/RATE;ph+=2*Math.PI*f*(1+up*s)/RATE;const v=amp*Math.sin(ph)*Math.exp(-s/tau)*Math.min(1,s/.003);L[0][o+i]+=v*Math.sqrt(1-pan);L[1][o+i]+=v*Math.sqrt(pan)}}
  return B}
/* 地鳴り: 低い雑音は、そのままだと 1 秒に何度もふくらんで縮み、エンジンのように聞こえる。ふくらみをならし、長い 1 本をつなぎ目なく流す */
const GROUND={rate:8000,n:1<<17};
function ground(ctx,seed){const{rate,n}=GROUND,B=ctx.createBuffer(2,n,rate),r=dice(seed);
  for(const c of[0,1]){const re=new Float64Array(n),im=new Float64Array(n);for(let i=1;i<n/2;i++){const hz=i*rate/n;if(hz>400)break;const m=Math.exp(-.5*(Math.log(hz/56)/.42)**2)/Math.sqrt(hz),p=6.2832*r();re[i]=m*Math.cos(p);im[i]=m*Math.sin(p)}
    turnBack(re,im);let e=0;for(let i=0;i<n;i++)e+=re[i]**2+im[i]**2;e=Math.sqrt(e/n);const d=B.getChannelData(c);for(let i=0;i<n;i++)d[i]=1.414*re[i]/e/Math.pow((re[i]**2+im[i]**2)/e**2+.02,.43)}
  return B}
/* 地鳴りの i 番目の一切れ。隣と同じ音の続きなので、和が 1 になる窓で重ねる */
function under(ctx,out,B,i,step,t,gain){const o=ctx.createBufferSource(),g=ctx.createGain();o.buffer=B;o.loop=true;g.gain.value=0;g.gain.setValueCurveAtTime(Float32Array.from(VEIL,v=>gain*v*v),t,2*step);o.connect(g).connect(out);o.start(t,(i*step)%B.duration);o.stop(t+2*step+.02)}
/* 立ち上がって消える雑音（岩、砂、触れた音）。rise が短くても、弾いた弦のようには聞こえないよう、音程の線を持たせない */
function gust(ctx,out,B,{t=ctx.currentTime+.01,gain=1,rise=.02,decay=1,pan=0}){const o=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();o.buffer=B;o.loop=true;p.pan.value=pan;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+rise);g.gain.setTargetAtTime(0,t+rise,decay/4);o.connect(g).connect(p).connect(out);o.start(t);o.stop(t+rise+decay*1.6)}
