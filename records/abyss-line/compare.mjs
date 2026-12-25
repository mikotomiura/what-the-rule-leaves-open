import {readFileSync} from "node:fs";
const C=new Function(readFileSync(process.argv[2],"utf8")+";return{rift,partials,fft,diffDb,centroid,synth}")();
const st=[[0,0,0],[1,0,0],[1,1,0],[1,1,.5],[1,1,1]],N=2048,F=(fn,a)=>C.fft(new Float64Array(N).map((_,i)=>fn(i/N*2-1,a)));
const show=(n,fn)=>{const L=st.map(a=>F(fn,a)),P=L.map(C.partials),lv=P.map(p=>{let s=0;for(let k=1;k<513;k++)s+=p.a[k]**2+p.b[k]**2;return Math.sqrt(s/2)});console.log(n.padEnd(10),"diff",P.slice(1).map((p,i)=>C.diffDb(p,P[i]).toFixed(1)).join(" "),"| Hz",L.map(f=>Math.round(44*C.centroid(f))).join(" "),"| rms",lv.map(v=>v.toFixed(3)).join(" "))};
for(let y=-.8;y<.85;y+=.05)show("y="+y.toFixed(2),(x,a)=>C.rift(x,y,a).h);
