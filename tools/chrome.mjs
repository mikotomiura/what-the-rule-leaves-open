// 画面なしの Chrome を動かす部品（macOS）。書き出しの道具が共通で使う。普段使いの設定には触らない
import{spawn}from"node:child_process";import{mkdtempSync,rmSync}from"node:fs";import{tmpdir}from"node:os";import{join}from"node:path";
export async function open(args=[]){const D=mkdtempSync(join(tmpdir(),"atact-")),p=spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",["--headless=new","--user-data-dir="+join(D,"p"),"--remote-debugging-port=0","--use-angle=metal","--hide-scrollbars","--no-first-run","--mute-audio","--autoplay-policy=no-user-gesture-required",...args,"about:blank"],{stdio:["ignore","ignore","pipe"]});
  process.on("exit",()=>{try{p.kill()}catch{}try{rmSync(D,{recursive:true,force:true})}catch{}});
  const url=await new Promise((ok,no)=>{let s="";p.stderr.on("data",d=>{s+=d;const m=s.match(/ws:\/\/\S+/);if(m)ok(m[0])});p.on("exit",()=>no(Error("Chrome が起動しない\n"+s)))});
  const page=(await(await fetch(`http://127.0.0.1:${new URL(url).port}/json`)).json()).find(t=>t.type==="page"),ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
  let id=0;const wait=new Map(),on={},errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const[ok,no]=wait.get(m.id);wait.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}else on[m.method]?.(m.params)};
  const send=(method,params={})=>new Promise((ok,no)=>{wait.set(++id,[ok,no]);ws.send(JSON.stringify({id,method,params}))});
  const js=async x=>{const r=await send("Runtime.evaluate",{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
  on["Runtime.exceptionThrown"]=q=>errors.push(q.exceptionDetails.exception?.description??q.exceptionDetails.text);await send("Page.enable");await send("Runtime.enable");
  /* 頁の中の Uint8Array（式 x）を取り出す */
  const bytes=async x=>{const n=await js(`(async()=>(window.__b=${x}).length)()`),L=[];for(let i=0;i<n;i+=3e6)L.push(Buffer.from(await js(`(()=>{const b=window.__b.subarray(${i},${i+3e6});let s="";for(let j=0;j<b.length;j+=8192)s+=String.fromCharCode(...b.subarray(j,j+8192));return btoa(s)})()`),"base64"));return Buffer.concat(L)};
  return{send,js,on,errors,bytes,close:()=>new Promise(r=>{p.on("exit",r);p.kill()})}}
export function wav(pcm,rate=48000,ch=2){const h=Buffer.alloc(44),n=pcm.length;h.write("RIFF",0);h.writeUInt32LE(36+n,4);h.write("WAVEfmt ",8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(ch,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*ch*2,28);h.writeUInt16LE(ch*2,32);h.writeUInt16LE(16,34);h.write("data",36);h.writeUInt32LE(n,40);return Buffer.concat([h,pcm])}
/* 版の名前から頁の場所へ。.html で終わる場所を渡すと、その頁（前の版と比べるとき） */
export const pageOf=n=>n.endsWith(".html")?new URL(n,"file://"+process.cwd()+"/").href:new URL({abyss:"../index.html",flow:"../alt/flow.html"}[n]??(()=>{throw Error("版の名前は abyss か flow: "+n)})(),import.meta.url).href;
