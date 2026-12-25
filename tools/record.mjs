// 旧い版（workbench.html）の通しを録る道具。作品の動画は tools/film.mjs で作る。
// 通しを実際の速さで動かし、画面と音を 1 本の動画にする。通しの長さもここで測る。
// 使い方: node tools/record.mjs <ja|en> <出力.mp4> [--sec=最長の秒数] [--board]
// --board: 通しの代わりに、操作盤で格子・丸め・書き出しを 1 つずつ変える短い録画を作る（記事に添える）
// Chrome（macOS）と ffmpeg が要る。音はスピーカーに出さず、頁の Web Audio から直接録る。
// 人の操作の代わりに、決めた間（下の READ と LISTEN）で次へ進む。読む速さは仮の値で、人を測ったものではない。
import{spawn}from"node:child_process";import{mkdtempSync,rmSync,writeFileSync,statSync}from"node:fs";import{tmpdir}from"node:os";import{join,resolve,dirname}from"node:path";import{fileURLToPath}from"node:url";
const[lang,out,...rest]=process.argv.slice(2);if(!["ja","en"].includes(lang)||!out){console.error("使い方: node tools/record.mjs <ja|en> <出力.mp4> [--sec=秒]");process.exit(1)}
const MAX=+(rest.find(a=>a.startsWith("--sec="))?.slice(6)??Infinity);
const BOARD=rest.includes("--board"),ROOT=resolve(dirname(fileURLToPath(import.meta.url)),".."),D=mkdtempSync(join(tmpdir(),"rec-")),W=1920,H=1080,Z=4/3,FPS=30; /* Z: 文字が動画で読めるよう、1440x810 の窓を 4/3 倍で描く */
/* 1 秒に読む文字の数（日本語は約 480 字/分、英語は約 200 語/分にあたる）と、音を聞く間（秒） */
const READ={ja:8,en:19}[lang],LISTEN=4;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chrome=spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",["--headless=new","--user-data-dir="+join(D,"p"),"--remote-debugging-port=0","--use-angle=metal","--hide-scrollbars","--no-first-run","--mute-audio","--autoplay-policy=no-user-gesture-required",`--window-size=${W},${H}`,"about:blank"],{stdio:["ignore","ignore","pipe"]});
let ff;const end=()=>{try{chrome.kill()}catch{}try{ff?.kill()}catch{}};process.on("exit",()=>{end();try{rmSync(D,{recursive:true,force:true})}catch{}});
const wsUrl=await new Promise((ok,no)=>{let s="";chrome.stderr.on("data",d=>{s+=d;const m=s.match(/ws:\/\/\S+/);if(m)ok(m[0])});chrome.on("exit",()=>no(Error("Chrome が起動しない\n"+s)))});
const port=new URL(wsUrl).port,page=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==="page");
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
let id=0;const wait=new Map(),on={};ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const[ok,no]=wait.get(m.id);wait.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}else on[m.method]?.(m.params)};
const send=(method,params={})=>new Promise((ok,no)=>{wait.set(++id,[ok,no]);ws.send(JSON.stringify({id,method,params}))});
const js=async x=>{const r=await send("Runtime.evaluate",{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
const errors=[];on["Runtime.exceptionThrown"]=p=>errors.push(p.exceptionDetails.exception?.description??p.exceptionDetails.text);
await send("Page.enable");await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride",{width:W/Z,height:H/Z,deviceScaleFactor:Z,mobile:false});
/* 出口につながる音を、可逆（PCM）で録る側にもつなぐ */
await send("Page.addScriptToEvaluateOnNewDocument",{source:`{const c=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){const r=c.call(this,d,...a);
 if(d instanceof AudioDestinationNode&&d.context instanceof AudioContext&&!window.__rec){const m=d.context.createMediaStreamDestination();c.call(this,m);const q=[],R=window.__rec=new MediaRecorder(m.stream,{mimeType:"audio/webm;codecs=pcm"});R.q=q;R.ondataavailable=e=>q.push(e.data);R.onstart=()=>R.t0=Date.now()/1000;R.start(1000)}return r}}`});
await send("Page.navigate",{url:`file://${ROOT}/workbench.html?lang=${lang}${BOARD?"#scene=relief&mode=rule&V=-1&A=0&k=5&eps=0&exp=common":""}`});await sleep(2500);
/* 画面: 届いたコマを、時刻に合わせて一定の間隔で ffmpeg に流す（コマをディスクに溜めない） */
const mute=join(D,"v.mp4");ff=spawn("ffmpeg",["-y","-loglevel","error","-f","image2pipe","-framerate",String(FPS),"-c:v","mjpeg","-i","-","-vf",`scale=${W}:${H}:in_range=pc:out_range=tv,format=yuv420p`,"-c:v","libx264","-preset","veryfast","-crf","19",mute],{stdio:["pipe","inherit","inherit"]});
const ffDone=new Promise(r=>ff.on("exit",r));let last=null,t0=0,sent=0,got=0;
const upto=t=>{while(last&&t0+sent/FPS<t){ff.stdin.write(last);sent++}};
on["Page.screencastFrame"]=p=>{send("Page.screencastFrameAck",{sessionId:p.sessionId}).catch(()=>{});const t=p.metadata.timestamp;if(!t0)t0=t;upto(t);last=Buffer.from(p.data,"base64");got++};
/* 録音は、音が出てから約 3 秒の間は無音になることがある。操作盤の録画では、先に鳴らしてから撮り始める */
if(BOARD){await js(`document.querySelector("#panel .play").click()`);await sleep(5000)}
await send("Page.startScreencast",{format:"jpeg",quality:93,maxWidth:W,maxHeight:H,everyNthFrame:1});await sleep(300);
const start=Date.now(),log=[];let name="";const stop=()=>(Date.now()-start)/1000>MAX;
const text=()=>js(`document.querySelector("#say").textContent.length+document.querySelector("#small").textContent.length`);
const step=async(label,sec)=>{const s=(Date.now()-start)/1000;log.push({at:+s.toFixed(1),label});console.log(s.toFixed(1).padStart(6),label);await sleep(sec*1000)};
/* 読む時間 + 聞く時間 */
const read=async(label,listen=LISTEN)=>step(label,Math.max(4,await text()/READ+listen));
const press=async q=>{const r=await js(`(()=>{const b=${q};if(!b||b.disabled)return false;b.click();return true})()`);if(!r)throw Error("押せない: "+q)};
const next=()=>press(`document.querySelector("#next")`),act=i=>`document.querySelectorAll("#acts button")[${i}]`;
const ready=async()=>{for(let i=0;i<40;i++){if(await js(`!${act(1)}.disabled`))return;await sleep(100)}throw Error("印のボタンが押せるようにならない")};
/* 操作盤の部品を、人が触るのと同じ経路で動かす */
const slide=async(q,from,to,n,ms)=>{for(let i=1;i<=n;i++){await js(`(()=>{const e=document.querySelector(${JSON.stringify(q)});e.value=${from+(to-from)*i/n};e.oninput({target:e})})()`);await sleep(ms)}},pick=e=>press(`document.querySelector('#exp button[data-e="${e}"]')`);
if(BOARD){const V='#inputs input[data-k="V"]',todo=[()=>step("grid 32",3.5),
  ...[6,7,8,9,10].map(k=>async()=>{await slide("#n",k-1,k,1,0);await step("grid "+2**k,3)}),
  async()=>{await slide("#eps",0,.353,12,170);await step("smoothing 0.353",4)},async()=>{await slide("#eps",.353,0,6,120);await step("smoothing 0",3)},
  async()=>{await slide(V,-1,1,12,150);await step("shallow surface, common scale",4)},async()=>{await pick("minmax");await step("shallow surface, per-image scale",4)},
  async()=>{await slide(V,1,-1,12,150);await step("deep surface, per-image scale",4)},async()=>{await pick("common");await step("deep surface, common scale",3)}];
 for(const f of todo){await f();if(stop())break}}
else run:{
 await read("1 入口",1);if(stop())break run;
 await next();await read("2 断面");if(stop())break run;
 await next();await read("3 格子 32 点");
 /* 512 点で印を付ける（作者の耳が止まった所） */
 for(let k=6;k<=9;k++){await press(act(0));if(k===6)await read("3 格子 64 点");else await step(`3 格子 ${2**k} 点`,LISTEN);if(stop())break run}
 await ready();await press(act(1));await read("3 印 512 点");
 for(let k=10;k<=14;k++){await press(act(0));if(k===10)await read("3 格子 1024 点");else await step(`3 格子 ${2**k} 点`,LISTEN);if(stop())break run}
 await next();await read("4 丸めない");await press(act(1));await read("4 丸めた");if(stop())break run;
 await next();await read("5 波 5");await press(act(1));await read("5 波 5.25");if(stop())break run;
 /* 並びは 深い面・浅い面・同じ尺度・1 枚ごと */
 await next();await read("6 同じ尺度 深い面");await press(act(1));await step("6 同じ尺度 浅い面",LISTEN);await press(act(3));await read("6 1 枚ごと 浅い面");await press(act(0));await step("6 1 枚ごと 深い面",LISTEN);if(stop())break run;
 await next();for(let i=0;i<4;i++){if(i)await next();await read(`7 深淵 ${i+1}`,i===3?7:LISTEN)}
}
const total=(Date.now()-start)/1000;await press(`document.querySelector("${BOARD?"#panel":"#piece"} .play")`);await sleep(1200);
await send("Page.stopScreencast");upto(Date.now()/1000);ff.stdin.end();if(await ffDone)throw Error("ffmpeg（画面）が失敗した");
const n=await js(`new Promise(r=>{const R=window.__rec;R.onstop=async()=>{window.__b=new Uint8Array(await new Blob(R.q).arrayBuffer());r(window.__b.length)};R.stop()})`),parts=[];
for(let i=0;i<n;i+=3e6)parts.push(Buffer.from(await js(`(()=>{const b=window.__b.subarray(${i},${i+3e6});let s="";for(let j=0;j<b.length;j+=8192)s+=String.fromCharCode(...b.subarray(j,j+8192));return btoa(s)})()`),"base64"));
const a0=await js("window.__rec.t0");
const mux=spawn("ffmpeg",["-y","-loglevel","error","-i",mute,"-itsoffset",(a0-t0).toFixed(3),"-i","-","-map","0:v","-map","1:a","-c:v","copy","-af","aresample=48000:async=1:first_pts=0","-c:a","aac","-b:a","320k","-movflags","+faststart",out],{stdio:["pipe","inherit","inherit"]});mux.stdin.end(Buffer.concat(parts)); /* 可逆の音は大きいので、ディスクに置かずに渡す */
if(await new Promise(r=>mux.on("exit",r)))throw Error("ffmpeg（音を合わせる）が失敗した");
writeFileSync(out.replace(/\.mp4$/,"")+".json",JSON.stringify({lang,seconds:+total.toFixed(1),readCharsPerSecond:READ,listenSeconds:LISTEN,framesFromPage:got,averageFps:+(got/total).toFixed(1),errors,steps:log},null,1)+"\n");
console.log(`長さ ${total.toFixed(1)} 秒、画面のコマ ${got}（平均 ${(got/total).toFixed(1)} fps）、${(statSync(out).size/1e6).toFixed(1)} MB、頁の誤り ${errors.length}`);
await new Promise(r=>{chrome.on("exit",r);chrome.kill()});rmSync(D,{recursive:true,force:true,maxRetries:5,retryDelay:200});process.exit(errors.length?1:0);
