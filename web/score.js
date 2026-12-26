/* 作品の流れと、鳴らす順。時刻 t（秒）だけで決まるので、頁でも書き出しでも同じになる。
   版は 2 つ。flow = 細かくなる → 丸まる → 深淵、abyss = 深淵だけ */
const ease=x=>x*x*(3-2*x),key=(t,...K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const[a,p]=K[i-1],[b,q]=K[i];return p+(q-p)*ease((t-a)/(b-a))}return K.at(-1)[1]};
const line=(t,...K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const[a,p]=K[i-1],[b,q]=K[i];return p+(q-p)*(t-a)/(b-a)}return K.at(-1)[1]};
const R0=params({mode:"rule",V:-1,A:0}),EPS=.353,LIFT=.24,BANDS=2*R0.f;
/* zc: 形がどこまで現れたか（-1 奥 〜 1 手前）。y: 鳴っている線。m: 起伏から深淵へ。e: 丸め。a: 削ぐ・丸める・押し込める。cam: 向き・見下ろす角度・遠さ・上下のずれ */
const SHOW={
 flow:{end:150,at:t=>({zc:line(t,[3,-1],[49,1],[137,1],[146,-1]),y:line(t,[3,-1],[49,1],[62,0],[69,-.05],[78,-.05],[88,.5],[102,-.6],[118,.55],[130,-.05],[137,1],[146,-1]),
   m:key(t,[60,0],[73,1]),e:EPS*key(t,[50,0],[61,1]),a:[key(t,[76,0],[86,1]),key(t,[88,0],[102,1]),key(t,[104,0],[116,.5],[122,.5],[134,1])],
   cam:[key(t,[0,-.70],[49,-.36],[75,-.22],[104,-.42],[150,-.70]),key(t,[0,.42],[49,.66],[60,.70],[74,1.02],[80,1.02],[92,.76],[104,.80],[137,.80],[150,.42]),key(t,[0,3.1],[49,4.3],[60,4.3],[74,3.7],[80,3.7],[92,4.4],[104,4.6],[137,4.6],[150,3.1]),key(t,[0,.36],[60,.34],[74,.38],[80,.38],[104,.36],[150,.36])]})},
 abyss:{end:120,at:t=>({zc:line(t,[3,-1],[33,1],[107,1],[116,-1]),y:line(t,[3,-1],[33,1],[42,-.05],[50,-.05],[60,.5],[74,-.6],[90,.55],[101,-.05],[107,1],[116,-1]),
   m:1,e:EPS,a:[key(t,[46,0],[56,1]),key(t,[59,0],[73,1]),key(t,[75,0],[87,.5],[94,.5],[105,1])],
   cam:[key(t,[0,-.70],[33,-.36],[46,-.22],[75,-.42],[120,-.70]),key(t,[0,.42],[33,.70],[44,1.02],[50,1.02],[62,.76],[75,.80],[107,.80],[120,.42]),key(t,[0,3.2],[33,4.4],[44,3.7],[50,3.7],[62,4.4],[75,4.6],[107,4.6],[120,3.2]),key(t,[0,.32],[33,.32],[44,.38],[50,.38],[75,.36],[120,.32])]})}};
/* 面の高さ。画面の GLSL の H() と同じ式。起伏は奥から手前へ帯ごとに点が 2 倍になる。奥行きの点は帯の境に必ず乗せる（帯の数の倍数に切り上げる）。
   境では sin が 0 で高さも 0 なので、継ぎ目がない。横の点の数、つまり鳴る切り口の点の数は 2 の冪のまま */
const band=y=>Math.max(0,Math.min(BANDS-1,Math.floor((y+1)/2*BANDS)));
function hill(x,y,e){const n=2**(5+band(y)),t=v=>sn(R0.f*v),X=(x+1)/2,Y=(y+1)/2,h=(p,q)=>LIFT*T(t(p)*t(q),R0.g,e);if(n>=512)return h(X,Y);
  const N=Math.ceil(n/BANDS)*BANDS,i=Math.floor(X*n),j=Math.floor(Y*N),u=X*n-i,v=Y*N-j;return(h(i/n,j/N)*(1-u)+h((i+1)/n,j/N)*u)*(1-v)+(h(i/n,(j+1)/N)*(1-u)+h((i+1)/n,(j+1)/N)*u)*v}
const form=(x,y,s)=>(s.m<1?(1-s.m)*hill(x,y,s.e):0)+(s.m>0?s.m*rift(x,y,s.a).h:0);
/* 線の所の切り口の倍音 */
const level0=z=>{let m=0;for(const v of z)m+=v;m/=z.length;return z.map(v=>v-m)};
function hillCut(y,e){const N=2**(5+band(y)),Y=(y+1)/2,z=new Float64Array(N),row=(q,w)=>{const v=sn(R0.f*q);if(w)for(let i=0;i<N;i++)z[i]+=w*T(sn(R0.f*i/N)*v,R0.g,e)};
  /* 粗い帯では、奥行きも画面の面と同じように点の間をつなぐ */
  if(N>=512)row(Y,1);else{const M=Math.ceil(N/BANDS)*BANDS,j=Math.floor(Y*M),t=Y*M-j;row(j/M,1-t);row((j+1)/M,t)}return partials(fft(z))}
const deepCut=(y,a)=>partials(fft(level0(new Float64Array(2048).map((_,i)=>rift(i/1024-1,y,a).h))));
/* 息の高さの比。帯ごとに変える */
const PITCH=[1,.75,9/8,.75,1.5,1,9/8,.75,1.5,1],STEP=.6;
/* 下の持続に残る強さ。線の場所ごとの大きさの差をならすのに使う */
const felt=H=>{let s=0;for(let k=1;k<=60;k++)s+=(H.a[k]**2+H.b[k]**2)/Math.pow(1+(k/3)**2,1.8);return Math.sqrt(s/2)};
/* 水と地鳴りは作るのが重いので、数種類を 1 度だけ作って使い回す */
const SHELF={},stock=(ctx,k,j)=>SHELF[k+j]??=k==="water"?stream(ctx,8100+j,2*STEP+.05,700,300,1100):ground(ctx,9200);
/* i 番目の雲（STEP 秒ごと、2 つずつ重なる）を時刻 when から鳴らす */
function grain(ctx,room,i,s,y,when){const r=dice(1000+i),show=Math.min(1,(s.zc+1)*6),L=[],B=[];if(show<=0)return;
  if(s.m<1){const H=hillCut(y,s.e),p=PITCH[band(y)],g=(1-s.m)*show,w=power(H);
    L.push({H,ratio:p,fc:900-400*s.e/EPS,slope:1.3,width:.022,gain:.085*g},{H,ratio:p/2,fc:260,slope:2,width:.03,gain:.05*g});B.push({f:620*p,w:1.1,gain:.016*g*w})}
  if(s.m>0){const H=deepCut(y,s.a),deep=Math.exp(-(((y+.05)/.42)**2)),n=Math.pow(Math.max(felt(H),.004)/.06,-.9),press=1-.4*Math.max(0,2*s.a[2]-1),/* 満ち引き。約 9 秒で寄せて返す。平らに鳴り続けないようにする */
    tide=.22+.78*Math.pow(.5-.5*Math.cos(2*Math.PI*(i+4)/15),1.3),g=s.m*show*press*tide*(.45+.85*deep),h=g*n;
    /* 裂け目を吹き上げる風。裂け目に近いほど厚い */
    L.push({H,ratio:2.5,fc:330,slope:1.7,width:.10,from:210,gain:.8*h});
    /* 地鳴りと、深い所の風。ゆっくり揺れる。低い倍音を細く並べるとエンジンに聞こえるので並べない */
    const sway=.75+.25*Math.sin(i*.37)*Math.sin(i*.153+1);
    under(ctx,room,stock(ctx,"low",0),i,STEP,when,.2*g*(.4+.6*deep));
    B.push({f:300+110*sway,w:.8,gain:.055*g*(.4+.6*deep)*sway},{f:520+260*sway,w:.7,gain:.024*g*sway},{f:1300+500*sway,w:.9,gain:.006*g*sway})}
  drift(ctx,room,cloud(ctx,{layers:L,bands:B},7000+i),when,2*STEP);
  const cut=s.m>.5?4*s.a[0]*(1-s.a[0]):0,near=Math.exp(-(((y+.05)/.3)**2)),pressed=Math.max(0,2*s.a[2]-1);
  if(s.m>.5){
    /* うなる風: 裂け目の縁を越えるとき、次の切り口へ向かって高さが滑る。押し込められると止む */
    if(i%20===17&&pressed<.6){const H=deepCut(y,s.a),e=1/Math.max(.02,felt(H)),d=.02+.03*r();howl(ctx,room,cloud(ctx,{layers:[{H,ratio:5,fc:620,slope:2,width:.05,gain:.02*e}]},7700+i),{t:when,dur:10+3*r(),from:1-d*(r()<.5?1:-1)/2,to:1+d*(r()<.5?1:-1)/2,gain:s.m*show*(1-pressed)*(.6+.4*r()),pan:.7*(r()*2-1)})}
    /* 底を流れる水: 線が裂け目の真上にいる間だけ聞こえる */
    const wet=near*(1-.8*cut)*s.m*show;if(wet>.06)drift(ctx,room,stock(ctx,"water",i%6),when,2*STEP,VEIL.map(v=>v*.03*wet*(1-.6*pressed)));
    /* 遠い崩れ: 削がれる間に 2 度ほど、長く低く */
    if(cut>.35&&i%7===0){gust(ctx,room,cloud(ctx,{bands:[{f:260,w:.9,gain:.13},{f:480,w:1.2,gain:.08}]},8800+i),{t:when,gain:.8,rise:1.6,decay:6,pan:.6*(r()*2-1)})}}
  /* 岩: 削がれていく間、低く重い割れ */
  if(cut>.05&&r()<.55*cut+.1){const f=220+100*r();gust(ctx,room,cloud(ctx,{bands:[{f,w:.9,gain:.09},{f:f*3.5,w:1.3,gain:.035}]},9000+i),{t:when+.4*r(),gain:.6+.5*r(),rise:.22,decay:1.8+r(),pan:r()-.5});}
  /* 砂: 丸まっていく間だけ流れる */
  const dust=Math.max(s.m<1?key(s.e/EPS,[0,0],[.4,1],[1,0])*(1-s.m):0,s.m*key(s.a[1],[0,0],[.3,1],[1,0])*(1-s.a[2]))*show;
  if(dust>.02)gust(ctx,room,cloud(ctx,{bands:[{f:2600+900*r(),w:.9,gain:.026},{f:5200,w:.8,gain:.013}]},9500+i),{t:when+.3*r(),gain:dust*(.5+r()),rise:.25,decay:.9,pan:1.4*r()-.7})}
/* 触れた音: 手の下から風が起こる。谷の底ほど低く長い。n: 何回目に触れたか */
function reply(ctx,room,x,y,z,s,f,n){const H=s.m<.5?hillCut(y,s.e):deepCut(y,s.a),e=1/Math.max(.02,felt(H)),low=Math.max(0,Math.min(1,(.3-z)/1.1)),up=s.m<.5?1:2.5;
  gust(ctx,room,cloud(ctx,{layers:[{H,ratio:up,fc:700-450*low,slope:1.5,width:.05,gain:.055*e}],bands:[{f:150-90*low,w:.8,gain:.05+.10*low},{f:900-500*low,w:1,gain:.02}]},n*31+5),{gain:f,rise:.07+.08*low,decay:2+3*low,pan:x*.7})}
/* 出口: 響きは room の中。大きすぎる所だけを抑える */
function guard(ctx,out){const v=ctx.createGain();v.gain.value=.45;const c=ctx.createDynamicsCompressor();c.threshold.value=-7;c.ratio.value=6;c.knee.value=6;c.attack.value=.004;c.release.value=.3;v.connect(c).connect(out);return v}
/* 作品の音を通しで書き出す。15 秒ずつ同時に作って足し合わせ、響きを付けてから、出口を通す */
async function whole(name,PART=15,TAIL=7){const S=SHOW[name],n=RATE*S.end,sum=[new Float32Array(n),new Float32Array(n)],jobs=[],IR=tail(),per=Math.round(PART/STEP);
  for(let p=0;p*per*STEP<S.end;p++){const from=p*per*STEP,ctx=new OfflineAudioContext(2,RATE*(PART+TAIL),RATE),room=ctx.destination;
    for(let i=p*per;i<(p+1)*per&&(i+2)*STEP<S.end;i++){const s=S.at((i+1)*STEP);grain(ctx,room,i,s,s.y,(i-p*per)*STEP)}
    jobs.push(ctx.startRendering().then(b=>()=>{const o=Math.round(from*RATE);for(const c of[0,1]){const d=b.getChannelData(c),m=Math.min(d.length,n-o);for(let i=0;i<m;i++)sum[c][o+i]+=d[i]}}))}
  /* 足す順をそろえると、何度作ってもほぼ同じになる */
  for(const add of await Promise.all(jobs))add();const ctx=new OfflineAudioContext(2,n,RATE),B=ctx.createBuffer(2,n,RATE),o=ctx.createBufferSource(),g=ctx.createGain();sum.forEach((d,c)=>B.getChannelData(c).set(reverb(d,IR[c])));o.buffer=B;
  g.gain.setValueAtTime(1,S.end-3);g.gain.linearRampToValueAtTime(0,S.end);o.connect(g).connect(guard(ctx,ctx.destination));o.start();return ctx.startRendering()}
