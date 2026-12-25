// 音の試作（2026-12-23）。同じ筋（細かくなる → 丸まる → 深淵）を鳴らし方だけ変えて書き出す。使い方: node records/sound-trial-20261223/render.mjs <出力のフォルダ> [now breath drops both のうち書き出すもの]
import{spawnSync}from"node:child_process";import{readFileSync,writeFileSync,mkdirSync}from"node:fs";import{open,wav}from"../../tools/chrome.mjs";
const KIND=[["now","0-now"],["breath","1-breath"],["drops","2-drops"],["both","3-breath-and-drops"]];
const out=process.argv[2];if(!out)throw Error("出力のフォルダが要る");mkdirSync(out,{recursive:true});
const rd=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const run=async(k,f)=>{const c=await open();
await c.js(rd("../../web/core.js")+rd("voice.js")+";0");
await c.js(`(${function(){
const R0=params({mode:"rule",V:-1,A:0}),cutH=(k,e)=>partials(fft(profile(R0.f,R0.g,e,2**k))),dry=x=>{const m=x.reduce((s,v)=>s+v,0)/x.length;return x.map(v=>v-m)};
const deep=(y,a)=>partials(fft(dry(new Float64Array(2048).map((_,i)=>rift(i/1024-1,y,a).h))));
/* 息: 線が起伏の山か谷を 1 つ渡るときの強弱。形の式そのもの */
const lobe=Array.from({length:64},(_,i)=>{const w=i/63;return T(Math.sin(Math.PI*w),R0.g,0)*Math.min(1,w*5,(1-w)*3)});
/* 深淵を手前から奥へ渡る。削ぐ → 丸める → 押し込める */
const way=u=>({y:.9-1.75*u,a:[Math.min(1,u*4),Math.max(0,Math.min(1,(u-.3)*3)),Math.max(0,Math.min(1,(u-.6)*2.5))]});
const END=34,KS=[5,6,7,8,9,10];
window.trial=async kind=>{const ctx=new OfflineAudioContext(2,RATE*(END+5),RATE),bus=ctx.createGain();bus.connect(ctx.destination);
 if(kind==="now"){const g=(H,t,d,lv)=>{const B=ctx.createBuffer(1,LN,RATE);B.getChannelData(0).set(synth(H));const o=ctx.createBufferSource(),v=ctx.createGain();o.buffer=B;o.loop=true;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(lv,t+.05);v.gain.setValueAtTime(lv,t+d);v.gain.linearRampToValueAtTime(0,t+d+.05);o.connect(v).connect(bus);o.start(t);o.stop(t+d+.1)};
   KS.forEach((k,i)=>g(cutH(k,0),i*2.6,2.6,1));g(cutH(10,.353),15.6,4,1);[[0,0,0],[1,0,0],[1,1,0],[1,1,.5]].forEach((a,i)=>g(partials(fft(riftCut(a,2048))),19.6+i*3.6,3.6,3))}
 else{const breath=kind!=="drops",drops=kind!=="breath",room=space(ctx,bus,{sec:kind==="drops"?6:5,wet:kind==="drops"?.55:.45});
   /* 山は高く、谷は低く。高さの比は切り口の倍音の並び（2:3:4）から取る */
   const lift=[1,.75,9/8,.75,1.5,1],L=2.6;
   KS.concat([99,99]).forEach((k,i)=>{const round=k===99,H=round?cutH(10,.353):cutH(k,0),t=.1+i*L*.97,r=round?[.75,1][i-6]:lift[i];
     if(breath){const B=cycle(ctx,H,{ratio:r,fc:round?900:1500,slope:1.3,seed:3+i,blur:.12});hold(ctx,room,B,{t,dur:L*1.25,ratio:r,gain:round?.5:.36,curve:lobe});if(kind==="both")hold(ctx,room,cycle(ctx,H,{ratio:r/2,fc:260,slope:2,seed:20+i}),{t,dur:L*1.25,ratio:r/2,gain:.12,curve:lobe})}
     if(drops){const B=cycle(ctx,H,{ratio:r,fc:2200,seed:40+i,blur:.1}),q=kind==="drops"?[0,.9,1.7]:[.25];q.forEach((d,j)=>strike(ctx,room,B,{t:t+d,ratio:r*[1,1.5,2][j],gain:(kind==="drops"?.42:.42)*[1,.6,.4][j],decay:3.2,bright:3000,pan:[-.25,.3,.05][j]*(i%2?-1:1)}))}});
   /* 粉: 丸まり始めてから、細かい粒が散る */
   if(drops){const r=dice(77),B=cycle(ctx,cutH(10,.353),{ratio:4,fc:2000});for(let i=0;i<46;i++){const u=r(),t=15.5+17*u;strike(ctx,room,B,{t,ratio:[2,3,4,4.5,6][r()*5|0],gain:(kind==="both"?1.8:1)*(.028+.035*r()),decay:.5+.7*r(),bright:5000,pan:r()*1.7-.85,rise:.004})}}
   /* 深淵: 線がゆっくり渡り、音色が形とともに動く */
   const t0=20.4,D=12,st=.6,n=D/st;for(let i=0;i<n;i++){const u=i/n,w=way(u),H=deep(w.y,w.a),q=Math.pow(power(H)/.1,-.85),t=t0+i*st,fade=Math.min(1,(i+1)/3);
     if(breath){hold(ctx,room,cycle(ctx,H,{ratio:2,fc:300,slope:1.6,blur:1,seed:5}),{t,dur:2*st,ratio:2,gain:3*q*fade,curve:hann(32)});hold(ctx,room,cycle(ctx,H,{ratio:4,fc:1000,slope:1.3,blur:1,seed:6}),{t,dur:2*st,ratio:4,gain:1.7*q*fade,curve:hann(32)})}
     if(drops&&i%(kind==="drops"?2:5)===0)strike(ctx,room,cycle(ctx,H,{ratio:1.5,fc:900,blur:1,seed:8}),{t:t+.05,ratio:[2,1.5,3,4][(i/(kind==="drops"?2:5))%4|0],gain:(kind==="drops"?2.1:1.5)*q,decay:4.5,bright:1800,pan:.5*Math.sin(i),rise:.015})}}
 const b=await ctx.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1),x=new Float32Array(2*l.length);for(let i=0;i<l.length;i++){x[2*i]=l[i];x[2*i+1]=r[i]}return new Uint8Array(x.buffer)}
}})();0`);
const raw=await c.bytes(`await trial("${k}")`),x=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
  const p=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0);if(!Number.isFinite(p)||x.some(Number.isNaN))throw Error("音が壊れている: "+k);
  const probe=g=>{const o=Buffer.alloc(x.length*2);x.forEach((v,i)=>o.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*g*32767))),2*i));return wav(o)};
  /* 聞き比べのため、聞こえの大きさ（LUFS）をそろえる */
  const e=spawnSync("ffmpeg",["-i","-","-af","ebur128","-f","null","-"],{input:probe(.5/p),maxBuffer:1e9}).stderr.toString(),I=+e.match(/I:\s+(-[\d.]+) LUFS(?![\s\S]*I:\s+-[\d.]+ LUFS)/)[1],g=.5/p*10**((-21-I)/20);
  writeFileSync(`${out}/${f}.wav`,probe(g));console.log(f,"peak",(20*Math.log10(p*g)).toFixed(1),"dBFS / gain",g.toFixed(2));
if(c.errors.length)throw Error(c.errors.join());await c.close()};
/* 4 つを同時に書き出す */
const only=process.argv.slice(3);await Promise.all(KIND.filter(a=>!only.length||only.includes(a[0])).map(a=>run(...a)));process.exit(0);
