/* 操作盤（web/template.html の toRelief）の粒子は、隣の点との高さの差の 2 乗に比例した確率で置かれる。
   格子・丸め・端・書き出しで、その置かれ方がどう変わるかを数える（乱数で置いた粒ではなく、確率そのものを数える）。
   half: 粒子の半分が入る、いちばん小さい面積の割合（%）。小さいほど、狭い所に集まっている。
   seam: 領域の継ぎ目（最後の行と最後の列）のマスに入る割合（%）。
   条件: 1 オクターブ、V = -1・A = 0（f = 5、γ = 2.0475）。丸めは ε = 0.353。端は f = 5 と 5.25（γ = 1）。
   対照: 一様に置けば half は 50。書き出しは全体の倍率なので、値は変わらないはず。
   粒子の格子は操作盤と同じく 1024 点まで。使い方: node records/particle-check/run.mjs */
import{readFileSync}from"node:fs";
const src=readFileSync(new URL("../../web/core.js",import.meta.url),"utf8"),{T,sn,params}=new Function(src+";return{T,sn,params}")();
const R=params({mode:"rule",V:-1,A:0});
function row(name,f,g,eps,N,scale=1){const s=Float64Array.from({length:N},(_,i)=>sn(f*i/N)),H=new Float64Array(N*N),w=new Float64Array(N*N);
  for(let j=0,m=0;j<N;j++)for(let i=0;i<N;i++,m++)H[m]=scale*T(s[i]*s[j],g,eps);
  let tot=0,seam=0;for(let j=0,m=0;j<N;j++)for(let i=0;i<N;i++,m++){const v=(H[j*N+(i+1)%N]-H[m])**2+(H[((j+1)%N)*N+i]-H[m])**2;w[m]=v;tot+=v;if(i===N-1||j===N-1)seam+=v}
  const q=w.slice().sort();let a=0,c=0;for(let k=q.length-1;a<tot/2;k--){a+=q[k];c++}
  console.log([name,`f=${f}`,`g=${g}`,`eps=${eps}`,`N=${N}`,`half=${(100*c/N/N).toFixed(2)}`,`seam=${(100*seam/tot).toFixed(2)}`].join("  "))}
for(const N of[32,64,128,256,512,1024])row("grid",R.f,R.g,0,N);
for(const N of[32,64,128,256,512,1024])row("round",R.f,R.g,.353,N);
for(const f of[5,5.25])for(const N of[32,128,512,1024])row("edge",f,1,0,N);
row("scale-1",R.f,R.g,0,512,1);row("scale-0.2",R.f,R.g,0,512,.2);
