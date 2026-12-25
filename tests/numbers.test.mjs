// node --test tests/numbers.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import {readFileSync} from "node:fs"; import {execFileSync} from "node:child_process"; import {fileURLToPath} from "node:url";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const C=new Function(read("web/core.js")+";return{rift,riftCut,T,fit,span,octs,PX,PY,sn,params,profile,fft,centroid,partials,diffDb,synth,phaseAt,BASE,LN,HMAX,RATE}")();
const ref=JSON.parse(read("tests/reference.json"));
test("規則の式が論文の生成器と一致する",()=>{for(const[k,v]of Object.entries(ref.params)){const[V,A]=k.split(",").map(Number),p=C.params({mode:"rule",V,A});[p.f,p.s,p.g].forEach((x,i)=>assert.ok(Math.abs(x-v[i])<1e-12))}});
test("重心と音の差が論文の生成器と一致する",()=>{let q=null,n=0;for(const r of ref.rows){const F=C.fft(C.profile(r.f,r.g,r.eps,r.N)),H=C.partials(F);
  assert.ok(Math.abs(C.centroid(F)*C.BASE-r.hz)<.01,JSON.stringify(r));
  if(r.diff!==null&&r.diff>-110)assert.ok(Math.abs(C.diffDb(H,q)-r.diff)<.05,JSON.stringify(r)+C.diffDb(H,q));q=H;n++}assert.equal(n,90)});
test("4 オクターブの切り口も論文の生成器と一致する",()=>{let q=null;assert.equal(ref.cut4.length,40);for(const r of ref.cut4){const F=C.fft(C.profile(r.f,r.g,0,r.N,4)),H=C.partials(F);
  assert.ok(Math.abs(C.centroid(F)*C.BASE-r.hz)<.01,JSON.stringify(r));if(r.diff!==null)assert.ok(Math.abs(C.diffDb(H,q)-r.diff)<.05,JSON.stringify(r));q=H;
  assert.ok(.32*Math.max(...C.synth(H).map(Math.abs))<1)}});
test("min-max: 4 オクターブでも最小が -1、最大が 1 になり、割れない",()=>{for(const f of[3,5,5.25,7])for(const g of[.9,2.0475,2.6])for(const e of[0,.353]){const q=C.fit(f,g,e,4),[a,b]=C.span(f,4);
  assert.ok(Math.abs(C.T(a,g,e)*q.k+q.c+1)<1e-12&&Math.abs(C.T(b,g,e)*q.k+q.c-1)<1e-12);const z=C.profile(f,g,e,1024,4);assert.ok(z.every(v=>Math.abs(v*q.k+q.c)<1.01));
  assert.ok(.32*q.k*Math.max(...C.synth(C.partials(C.fft(z))).map(Math.abs))<1)}
  const o=C.fit(5,2,0,1);assert.ok(o.k===1&&Math.abs(o.c)===0)});
test("4 オクターブ: f が整数なら丸めで重心が止まり、整数でなければ増え続ける",()=>{const c=(f,g,e,N)=>C.centroid(C.fft(C.profile(f,g,e,N,4)));
  assert.ok(Math.abs(c(5,2.0475,.353,16384)/c(5,2.0475,.353,1024)-1)<.001);for(const[g,e]of[[1,0],[2.0475,.353],[.9,0]])for(let k=8;k<14;k++)assert.ok(c(5.25,g,e,2**(k+1))>1.02*c(5.25,g,e,2**k))});
test("合成した波形を測ると、入れた倍音が戻り、ほかは無い",()=>{const H=C.partials(C.fft(C.profile(5,2.0475,0,1024))),x=C.synth(H);
  for(const k of[1,5,15,55,101,255,500,511]){let a=0,b=0;for(let i=0;i<C.LN;i++){const t=2*Math.PI*11*k*i/C.LN;a+=x[i]*Math.cos(t);b+=x[i]*Math.sin(t)}assert.ok(Math.hypot(a*2/C.LN-H.a[k],b*2/C.LN-H.b[k])<1e-9,k)}
  let e=0,s=0;for(const v of x)e+=v*v;for(let k=1;k<=C.HMAX;k++)s+=(H.a[k]**2+H.b[k]**2)/2;assert.ok(Math.abs(e/C.LN-s)<1e-9)});
test("いちばん大きい音でも割れない",()=>{for(const r of ref.rows.filter(r=>r.N<=1024)){const x=C.synth(C.partials(C.fft(C.profile(r.f,r.g,r.eps,r.N))));assert.ok(.32*Math.max(...x.map(Math.abs))<1)}});
test("位相合わせ: 続きの標本から始まる",()=>{assert.equal(C.phaseAt(1000+3*C.LN+77,1000),77);assert.equal(C.phaseAt(1000,1000),0)});
test("頁は組み立て直したものと同じで、外へ通信しない",()=>{execFileSync("python3",[fileURLToPath(new URL("../tools/build.py",import.meta.url)),"--check"]);for(const f of["workbench","index","alt/flow"])assert.ok(!/<script[^>]+src=|<link[^>]+href=|fetch\(|XMLHttpRequest|sendBeacon|localStorage/.test(read(f+".html")),f)});
test("頁のスクリプトは文法として正しい",()=>{for(const f of["workbench","index","alt/flow"])new Function(read(f+".html").match(/<script>([\s\S]*)<\/script>/)[1])});
test("深淵: 高さも音も有限で割れず、押し込めると浅く、音も小さくなる",()=>{const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length),snd=a=>C.synth(C.partials(C.fft(C.riftCut(a,2048))));
  for(const a of[[0,0,0],[1,0,0],[1,1,0],[1,1,.5],[1,1,1],[.4,.7,.8]]){const z=C.riftCut(a,2048),x=snd(a);assert.ok(z.every(Number.isFinite));assert.ok(3*.32*Math.max(...x.map(Math.abs))<1)}
  assert.ok(C.rift(0,-.05,[1,1,1]).h>-.14&&C.rift(0,-.05,[1,1,.5]).h<-.7);const d=20*Math.log10(rms(snd([1,1,1]))/rms(snd([1,1,.5])));assert.ok(Math.abs(d-20*Math.log10(.15))<1e-6);
  const P=[[0,0,0],[1,0,0],[1,1,0]].map(a=>C.partials(C.fft(C.riftCut(a,2048))));assert.ok(C.diffDb(P[1],P[0])>-20&&C.diffDb(P[2],P[1])>-20);});
test("言葉の鍵は、ボタンの名前と説明文で使い回さない",()=>{const t=read("web/template.html"),lab=new Set([...t.matchAll(/data-[ta]="(\w+)"/g)].map(m=>m[1]));
  const said=[...t.matchAll(/return join\(([^;]*)/g)].flatMap(m=>[...m[1].matchAll(/(?<!===)"(\w+)"/g)].map(x=>x[1]));assert.ok(said.includes("round")&&said.includes("deepsay"));
  for(const l of["ja","en"]){const ui=JSON.parse(read(`web/words.${l}.json`)).ui;for(const k of said){assert.ok(!lab.has(k),k);assert.ok(ui[k],k)}for(const k of lab)assert.ok(ui[k],k)}});
