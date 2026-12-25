// 振幅の重心を、すべての倍音で取った値と、操作盤が鳴らす倍音（44 Hz の 512 倍 = 22.5 kHz まで）だけで取った値で比べる。
// 使い方: node records/band-centroid/run.mjs > records/band-centroid/result.txt
import{readFileSync}from"node:fs";
const C=new Function(readFileSync(new URL("../../web/core.js",import.meta.url),"utf8")+";return{params,profile,fft,partials,centroid,BASE,HMAX}")();
const played=H=>{let a=0,b=0;for(let k=1;k<=C.HMAX;k++){const m=Math.hypot(H.a[k],H.b[k]);a+=k*m;b+=m}return a/b*C.BASE};
console.log("V  gamma  s  eps  N  all_Hz  played_Hz");
for(const V of[-1,1])for(const e of[0,.353]){const p=C.params({mode:"rule",V,A:0});
  for(let k=5;k<=14;k++){const F=C.fft(C.profile(p.f,p.g,e,2**k));console.log(V,p.g.toFixed(4),p.s.toFixed(2),e,2**k,(C.centroid(F)*C.BASE).toFixed(0),played(C.partials(F)).toFixed(0))}}
