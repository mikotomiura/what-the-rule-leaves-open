// 作品の「押し込める」場面で、風が何 dB 小さくなるかをコードの式から計算する（音では測っていない）。
// 押し込める前（a[2] = 0.5、裂け目は元の深さ）と後（a[2] = 1、0.15 倍）を、切り口 41 本で比べる。使い方: node records/levelling/run.mjs > records/levelling/result.txt
import{readFileSync}from"node:fs";
const rd=f=>readFileSync(new URL("../../web/"+f,import.meta.url),"utf8"),src=rd("score.js"),line=k=>src.split("\n").find(l=>l.startsWith(k));
if(!src.includes("n=Math.pow(Math.max(felt(H),.004)/.06,-.9),press=1-.4*Math.max(0,2*s.a[2]-1)"))throw Error("score.js の式が変わった。この計算を合わせること");
const C=new Function(rd("core.js")+line("const level0")+line("const deepCut")+line("const felt")+";return{deepCut,felt}")();
const db=x=>20*Math.log10(x),n=q=>Math.pow(Math.max(q,.004)/.06,-.9);let near=0,floor=0;
console.log("y  strength_before  strength_after  faithful_dB  levelled_dB  after_at_limit");
for(let i=0;i<41;i++){const y=-1+i/20,p=C.felt(C.deepCut(y,[1,1,.5])),q=C.felt(C.deepCut(y,[1,1,1])),f=db(q/p),l=db(q*n(q)/(p*n(p)));if(Math.abs(l+1.65)<.05)near++;if(q<=.004)floor++;
  console.log(y.toFixed(2),p.toFixed(4),q.toFixed(4),f.toFixed(1),l.toFixed(1),q<=.004?"yes":"")}
console.log(`fade added to the pressed scene: ${db(.6).toFixed(1)} dB. levelled fall of 1.6 dB: ${near} of 41 cuts; at the limit of 0.004: ${floor} of 41`);
