// 頁で鳴る音が、書き出した音と同じ大きさかを比べる。使い方: node tools/live_sound.mjs <flow|abyss> <始まりの秒> [秒数]
// 頁の側は余白を押して音を出すだけで、形には触れない
import{open,pageOf}from"./chrome.mjs";const[n,at,sec="12"]=process.argv.slice(2),c=await open(),nap=s=>new Promise(r=>setTimeout(r,s*1000));
await c.send("Emulation.setDeviceMetricsOverride",{width:960,height:540,deviceScaleFactor:1,mobile:false});await c.send("Page.navigate",{url:pageOf(n)});await nap(1);
await c.js(`window.ref=whole("${n}").then(b=>window.R=b);ref.then(()=>0)`);for(const type of["mousePressed","mouseReleased"])await c.send("Input.dispatchMouseEvent",{type,x:20,y:20,button:"left",clickCount:1});
await c.js(`clock=${+at}-3;zero=null;window.an=ac.createAnalyser();an.fftSize=32768;out.connect(an);0`);await nap(3);const L=[];
for(let i=0;i<+sec;i++){await nap(1);L.push(await c.js(`(()=>{const b=new Float32Array(32768),t=clock;an.getFloatTimeDomainData(b);const db=(v)=>20*Math.log10(Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length)+1e-9),e=Math.round(t*RATE),l=R.getChannelData(0).subarray(e-32768,e),r=R.getChannelData(1).subarray(e-32768,e);return[t,db(b),db(l.map((v,i)=>.45*(v+r[i])))].map(v=>+v.toFixed(1))})()`))}
console.log(n,"秒 / 頁 dB / 書き出し dB");console.log(L.map(a=>a.join(" / ")).join("\n"));const d=L.map(a=>a[1]-a[2]);console.log("差の平均",(d.reduce((a,b)=>a+b)/d.length).toFixed(1),"最大",Math.max(...d.map(Math.abs)).toFixed(1),"誤り",c.errors.length);await c.close();process.exit(0);
