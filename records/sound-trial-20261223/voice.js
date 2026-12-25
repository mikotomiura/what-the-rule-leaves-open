/* 鳴らし方。音の元は起伏の切り口（core.js の partials）で、ここでは高さ・強弱・響き・左右だけを決める。
   頁（AudioContext）と書き出し（OfflineAudioContext）の両方で同じものを使う。 */
/* 決まった乱数。何度作っても同じ音になる */
const dice=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 切り口の 1 周期。fc より上の倍音をなだらかに弱め、blur で倍音の位相をずらして鋭い山を鈍らせる（強さは変えない）。
   左右で違う位相にすると、音が広がる */
function cycle(ctx,H,{ratio=1,fc=1200,slope=1,blur=0,seed=1}={}){
  const B=ctx.createBuffer(2,LN,RATE);
  for(const c of[0,1]){const r=dice(seed*7+c),a=new Float64Array(HMAX+1),b=new Float64Array(HMAX+1);
    for(let k=1;k<=HMAX;k++){const p=2*Math.PI*r()*blur,hz=k*BASE*ratio,w=hz>12000?0:Math.pow(1+(hz/fc)**2,-slope/2),C=Math.cos(p),D=Math.sin(p);a[k]=w*(H.a[k]*C+H.b[k]*D);b[k]=w*(H.b[k]*C-H.a[k]*D)}
    /* 聞こえないほど弱い倍音は足さない（作る時間を短くする） */
    let top=0;for(let k=1;k<=HMAX;k++)top=Math.max(top,Math.hypot(a[k],b[k]));for(let k=1;k<=HMAX;k++)if(Math.hypot(a[k],b[k])<top*1.5e-3)a[k]=b[k]=0;
    B.getChannelData(c).set(synth({a,b}))}
  return B}
/* 分けて書き出すときの、その部分の始まり（秒）。粒どうしの位相を通しでそろえる */
let ORIGIN=0;
/* 強さ（実効値） */
const power=H=>{let s=0;for(let k=1;k<=HMAX;k++)s+=H.a[k]**2+H.b[k]**2;return Math.sqrt(s/2)};
/* 響き。高い音ほど早く消える残響を作る */
function space(ctx,out,{sec=5,wet=.5,seed=9}={}){const n=RATE*sec|0,I=ctx.createBuffer(2,n,RATE),pre=RATE*.025|0;
  for(const c of[0,1]){const r=dice(seed+c),d=I.getChannelData(c);let y=0,e=0;for(let i=pre;i<n;i++){const t=(i-pre)/RATE,q=.5*Math.exp(-t*1.4)+.025;y+=q*(r()*2-1-y);d[i]=y*Math.exp(-6.9*t/sec)*Math.min(1,t/.04);e+=d[i]**2}
    const g=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=g}
  const dry=ctx.createGain(),w=ctx.createGain(),cv=ctx.createConvolver(),inp=ctx.createGain();cv.normalize=false;cv.buffer=I;w.gain.value=wet;inp.connect(dry).connect(out);inp.connect(cv).connect(w).connect(out);return inp}
/* 持続: 時刻 t から dur 秒。強弱は curve（0 から 1 の並び）。少し高さの違う 2 つを左右に重ねる。
   片方を弱くして、うなりで音が消えきらないようにする */
function hold(ctx,out,B,{t,dur,ratio=1,gain=1,curve,wide=.0012}){const g=ctx.createGain();g.gain.value=0;g.gain.setValueCurveAtTime(Float32Array.from(curve,v=>v*gain),t,dur);g.connect(out);
  for(const s of[-1,1]){const o=ctx.createBufferSource(),p=ctx.createStereoPanner(),v=ctx.createGain(),r=ratio*(1+s*wide);v.gain.value=s<0?1:.4;o.buffer=B;o.loop=true;o.playbackRate.value=r;p.pan.value=.3*s;o.connect(v).connect(p).connect(g);o.start(t,((t+ORIGIN)*r)%(LN/RATE));o.stop(t+dur+.02)}
  return g}
/* 触れた音: 立ち上がって、高い倍音から先に消える */
function strike(ctx,out,B,{t,ratio=1,gain=.5,decay=3,bright=2400,pan=0,rise=.008}){const o=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner();
  o.buffer=B;o.loop=true;o.playbackRate.value=ratio;f.type="lowpass";f.Q.value=.3;f.frequency.setValueAtTime(bright,t);f.frequency.exponentialRampToValueAtTime(Math.max(90,bright*.12),t+decay*.6);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+rise);g.gain.setTargetAtTime(0,t+rise,decay/5);p.pan.value=pan;o.connect(f).connect(g).connect(p).connect(out);o.start(t);o.stop(t+decay*1.6)}
const hann=n=>Array.from({length:n},(_,i)=>Math.sin(Math.PI*i/(n-1))**2);
