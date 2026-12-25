// node --test tests/piece.test.mjs   作品（flow と abyss）の流れと鳴らし方
import test from "node:test"; import assert from "node:assert/strict"; import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const C=new Function(["core","voice","score"].map(k=>read(`web/${k}.js`)).join("\n")+";return{SHOW,form,hill,hillCut,deepCut,power,band,BANDS,R0,LIFT,EPS,cloud,RATE,CLOUD,reverb,ROOM,rift,partials,fft,profile,sn,T}")();
test("流れは途切れず、値は決めた範囲に入り、終わりは始まりにつながる",()=>{for(const[n,S]of Object.entries(C.SHOW)){let q=S.at(0);for(let t=0;t<=S.end;t+=1/30){const s=S.at(t);
  assert.ok(Math.abs(s.zc)<=1&&s.y<=s.zc+1e-9&&s.y>=-1,`${n} ${t}`);assert.ok(s.m>=0&&s.m<=1&&s.e>=0&&s.e<=C.EPS&&s.a.every(v=>v>=0&&v<=1));
  for(const[a,b]of[[s.zc,q.zc],[s.y,q.y],[s.m,q.m],...s.a.map((v,i)=>[v,q.a[i]]),...s.cam.map((v,i)=>[v,q.cam[i]])])assert.ok(Math.abs(a-b)<.02,`${n} ${t} が飛ぶ`);q=s}
  const a=S.at(0),b=S.at(S.end);assert.equal(b.zc,-1);assert.equal(a.zc,-1);a.cam.forEach((v,i)=>assert.ok(Math.abs(v-b.cam[i])<1e-9))}});
test("帯は 10 本で、境の高さは 0。点は奥から手前へ 2 倍ずつ",()=>{assert.equal(C.BANDS,10);for(let j=0;j<=10;j++)for(let x=-.97;x<1;x+=.13)assert.ok(Math.abs(C.hill(x,Math.max(-1,j/5-1-1e-13),0))<1e-4*1e2,`${j}`);assert.deepEqual([0,.5,9].map(j=>C.band(j/5-1+.05)),[0,0,9])});
test("鳴る切り口は、画面の面を同じ点で読んだものと同じ（粗い帯も細かい帯も、丸めの途中も）",()=>{for(const e of[0,.1,C.EPS])for(let j=0;j<10;j++)for(const d of[.13,.5,.81]){const y=(j+d)/5-1,N=2**(5+j),H=C.hillCut(y,e),R=C.partials(C.fft(Float64Array.from({length:N},(_,i)=>C.hill(i/N*2-1,y,e)/C.LIFT)));
  for(let i=1;i<=512;i++)assert.ok(Math.abs(H.a[i]-R.a[i])<1e-9&&Math.abs(H.b[i]-R.b[i])<1e-9,`${e} ${j} ${d} ${i}`)}});
test("線が帯の真ん中を通るとき、音色は論文の生成器で N 点を計算したものと同じ",()=>{for(let j=4;j<10;j++){const H=C.hillCut((j+.5)/5-1,0),R=C.partials(C.fft(C.profile(C.R0.f,C.R0.g,0,2**(5+j)))),k=H.b[5]/R.b[5];for(let i=1;i<=512;i++)assert.ok(Math.abs(H.a[i]-k*R.a[i])<1e-9&&Math.abs(H.b[i]-k*R.b[i])<1e-9)}});
test("面の高さはどこも有限で、箱の中に収まる",()=>{for(const S of Object.values(C.SHOW))for(let t=0;t<S.end;t+=2.3){const s=S.at(t);for(let i=0;i<200;i++){const h=C.form((i*.618)%1*2-1,(i*.414)%1*2-1,s);assert.ok(Number.isFinite(h)&&h>-.92&&h<=1.2,`${t} ${h}`)}}});
test("画面に出る文字が無い。作り手の言葉は txt に一字も変えずにある",()=>{const h=read("web/piece.html"),b=h.slice(h.indexOf("<body>"),h.indexOf("<script>")).replace(/<[^>]*>/g,"").trim();assert.equal(b,"");assert.ok(!/fillText|createElement|innerHTML|textContent/.test(h));
  const w=JSON.parse(read("web/words.ja.json")).steps[6].says;for(const l of[w[0],w[1],w[3]])assert.ok(read("concept.txt").includes(l),l)});
test("雲: 帯の所だけが鳴り、強さは決めたとおり、左右は別の雑音",()=>{const ch=[new Float32Array(C.CLOUD),new Float32Array(C.CLOUD)],x={createBuffer:()=>({getChannelData:c=>ch[c]})};C.cloud(x,{bands:[{f:200,w:.5,gain:.1}]},5);
  for(const d of ch){let p=0;for(const v of d)p+=v*v;assert.ok(Math.abs(p/C.CLOUD/(.01/2)-1)<.03,p/C.CLOUD);const F=C.fft(Float64Array.from(d));let a=0,b=0;for(let k=1;k<C.CLOUD/2;k++){const e=F.re[k]**2+F.im[k]**2;b+=e;if(Math.abs(k*C.RATE/C.CLOUD-200)<110)a+=e}assert.ok(a/b>.98)}
  let c=0,p=0;for(let i=0;i<C.CLOUD;i++){c+=ch[0][i]*ch[1][i];p+=ch[0][i]**2}assert.ok(Math.abs(c/p)<.2)});
test("響きの計算は、定義どおりの畳み込みと同じ",()=>{const x=new Float32Array(5000).map((_,i)=>Math.sin(i*i)*.5),h=new Float32Array(300).map((_,i)=>Math.cos(3*i)*Math.exp(-i/80)),o=C.reverb(x,h,1024);for(let i=0;i<5000;i+=7){let v=x[i];for(let j=0;j<300&&j<=i;j++)v+=C.ROOM.wet*x[i-j]*h[j];assert.ok(Math.abs(o[i]-v)<1e-5,i)}});
