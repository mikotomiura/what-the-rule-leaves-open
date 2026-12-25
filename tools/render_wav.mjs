// 各場面の音を WAV にし、条件・値・SHA-256 を records/<名前>/ に残す。
// 使い方: node tools/render_wav.mjs <名前>   （例: v0）。既にある名前には書かない。
import {readFileSync,writeFileSync,mkdirSync} from "node:fs"; import {createHash} from "node:crypto";
const name=process.argv[2]; if(!/^[\w.-]+$/.test(name||"")) throw Error("名前が要る");
const root=new URL("../",import.meta.url), core=readFileSync(new URL("web/core.js",root),"utf8");
const C=new Function(core+";return{params,profile,fft,centroid,centroidP,partials,diffDb,synth,BASE,SMAX,LN,RATE}")();
const dir=new URL(`records/${name}/`,root); mkdirSync(new URL("records/",root),{recursive:true}); mkdirSync(dir);
const rule=(V,o={})=>({mode:"rule",V,A:0,eps:0,exp:"common",N:1024,...o}), free=f=>({mode:"free",f,s:.3,g:1,eps:0,exp:"common",N:1024});
const list=[...[5,6,7,8,9,10,11,12,13,14].map(k=>[`grid-${String(2**k).padStart(5,"0")}`,rule(-1,{N:2**k})]),
  ["round-on",rule(-1,{eps:.353})],["edge-5",free(5)],["edge-5.25",free(5.25)],
  ["export-common-deep",rule(-1)],["export-common-shallow",rule(1)],["export-each-deep",rule(-1,{exp:"minmax"})],["export-each-shallow",rule(1,{exp:"minmax"})]];
// 頁の音量 0.5 のときの倍率は 0.08。記録は聞き比べのため 0.32 でそろえる
const GAIN=.32, REP=4; let prev=null; const rows=[];
for(const [id,S] of list){
  const p=C.params(S),F=C.fft(C.profile(p.f,p.g,S.eps,S.N)),H=C.partials(F),lv=S.exp==="minmax"?1:p.s/C.SMAX,x=C.synth(H),n=C.LN*REP;
  const b=Buffer.alloc(44+2*n); b.write("RIFF",0);b.writeUInt32LE(36+2*n,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
  b.writeUInt32LE(C.RATE,24);b.writeUInt32LE(2*C.RATE,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(2*n,40);
  for(let i=0;i<n;i++){const v=x[i%C.LN]*lv*GAIN;if(Math.abs(v)>=1)throw Error("割れる: "+id);b.writeInt16LE(Math.round(v*32767),44+2*i)}
  writeFileSync(new URL(id+".wav",dir),b);
  rows.push({id,...S,f:p.f,s:p.s,g:p.g,centroid_hz:+(C.centroid(F)*C.BASE).toFixed(3),power_centroid_hz:+(C.centroidP(F)*C.BASE).toFixed(3),
    diff_from_previous_grid_db:id.startsWith("grid")&&prev?+C.diffDb(H,prev).toFixed(2):null,sha256:createHash("sha256").update(b).digest("hex")});
  prev=H;
}
writeFileSync(new URL("values.json",dir),JSON.stringify({core_sha256:createHash("sha256").update(core).digest("hex"),gain:GAIN,seconds:C.LN*REP/C.RATE,rows},null,1)+"\n");
console.log(rows.length,"files");
