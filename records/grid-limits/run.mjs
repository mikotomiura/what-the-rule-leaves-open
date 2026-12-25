// (1) 操作盤が鳴らす倍音のうち、面の本来の倍音（波が 5 本なので 5, 15, 25, … 番）だけで取った振幅の重心と、すべてで取った重心を比べる。
//     残りは、点の数が 5 で割り切れないため、上限より高い倍音が低い側へ折り返したもの。(2) 粒子の半分が集まる面積の割合を、格子ごとに取る。
// 使い方: node records/grid-limits/run.mjs > records/grid-limits/result.txt
import{readFileSync}from"node:fs";
const C=new Function(readFileSync(new URL("../../web/core.js",import.meta.url),"utf8")+";return{params,profile,fft,partials,BASE}")(),p=C.params({mode:"rule",V:-1,A:0});
console.log("N  played_Hz  own_partials_only_Hz  strongest_other_dB  weakest_level_above_11.3kHz_dB  strongest_level_above_11.3kHz_dB");
for(const N of[512,1024,2048,4096,8192,16384]){const H=C.partials(C.fft(C.profile(p.f,p.g,0,N))),m=Array.from(H.a,(x,k)=>Math.hypot(x,H.b[k])),M=Math.max(...m),db=x=>x>0?(20*Math.log10(x/M)).toFixed(1):"-";
  let a=0,b=0,c=0,d=0,o=0;const hi=[];m.forEach((x,k)=>{if(!k)return;a+=k*x;b+=x;if(k%10===5){c+=k*x;d+=x;if(k>256&&N>512)hi.push(x)}else o=Math.max(o,x)});
  console.log(N,(C.BASE*a/b).toFixed(0),(C.BASE*c/d).toFixed(0),db(o),hi.length?db(Math.min(...hi)):"-",hi.length?db(Math.max(...hi)):"-")}
console.log("\nN  half_area_percent");
for(const N of[32,128,512,1024,2048]){const s=Array.from({length:N},(_,i)=>{const v=Math.sin(2*Math.PI*p.f*i/N);return Math.abs(v)<1e-12?0:v}),h=(i,j)=>{const u=s[i%N]*s[j%N];return Math.sign(u)*Math.abs(u)**(1/p.g)},W=new Float64Array(N*N);let t=0;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const z=h(i,j),w=(h(i+1,j)-z)**2+(h(i,j+1)-z)**2;W[i*N+j]=w;t+=w}
  W.sort();let c=0,n=0;for(let i=N*N-1;c<t/2;i--){c+=W[i];n++}console.log(N,(100*n/N/N).toFixed(2))}
