// 作品を 1 コマずつ描いて、音つきの動画にする。使い方: node tools/film.mjs <flow|abyss> <出力.mp4> [同時に動かす数=4]
// 実時間で録らないので、コマ落ちがなく、何度作っても同じ絵になる。Chrome（macOS）と ffmpeg が要る
import{spawn}from"node:child_process";import{mkdtempSync,rmSync,writeFileSync,statSync}from"node:fs";import{tmpdir}from"node:os";import{join}from"node:path";import{open,wav,pageOf}from"./chrome.mjs";
const[n,out,par="4"]=process.argv.slice(2);if(!["flow","abyss"].includes(n)||!out)throw Error("使い方: node tools/film.mjs <flow|abyss> <出力.mp4>");
const FPS=30,W=1920,H=1080,K=+par,D=mkdtempSync(join(tmpdir(),"film-")),run=(a,feed)=>{const p=spawn("ffmpeg",["-y","-loglevel","error",...a],{stdio:[feed?"pipe":"ignore","inherit","inherit"]});p.done=new Promise((ok,no)=>p.on("exit",c=>c?no(Error("ffmpeg "+c)):ok()));return p},t0=Date.now();
const start=async()=>{const c=await open();await c.send("Emulation.setDeviceMetricsOverride",{width:W,height:H,deviceScaleFactor:1,mobile:false});await c.send("Page.navigate",{url:pageOf(n)+"#hold"});await new Promise(r=>setTimeout(r,1500));return c};
let total=0;const part=async j=>{const c=await start(),N=await c.js(`SH.end*${FPS}`),a=Math.round(N*j/K),b=Math.round(N*(j+1)/K);total=N;
  const f=run(["-f","image2pipe","-framerate",FPS+"","-c:v","mjpeg","-i","-","-vf","scale=in_range=pc:out_range=tv,format=yuv420p","-c:v","libx264","-preset","fast","-crf","23",join(D,j+".mp4")],true);
  for(let i=a;i<b;i++){const s=await c.js(`shot(${i/FPS});cv.toDataURL("image/jpeg",.93).slice(23)`);if(!f.stdin.write(Buffer.from(s,"base64")))await new Promise(r=>f.stdin.once("drain",r))}
  f.stdin.end();await f.done;if(c.errors.length)throw Error(c.errors.join());await c.close()};
const sound=async()=>{const c=await start(),b=await c.bytes(`await (async()=>{const b=await whole("${n}"),L=b.getChannelData(0),R=b.getChannelData(1),x=new Int16Array(2*L.length);for(let i=0;i<L.length;i++){if(Math.abs(L[i])>=1||Math.abs(R[i])>=1)throw Error("音が割れる");x[2*i]=Math.round(32767*L[i]);x[2*i+1]=Math.round(32767*R[i])}return new Uint8Array(x.buffer)})()`);writeFileSync(join(D,"a.wav"),wav(b));await c.close()};
await Promise.all([...Array(K).keys()].map(part).concat(sound()));writeFileSync(join(D,"l.txt"),[...Array(K).keys()].map(j=>`file '${join(D,j+".mp4")}'\n`).join(""));
await run(["-f","concat","-safe","0","-i",join(D,"l.txt"),"-i",join(D,"a.wav"),"-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","320k","-shortest","-movflags","+faststart",out]).done;rmSync(D,{recursive:true,force:true});
console.log(n,total,"コマ",(statSync(out).size/1e6).toFixed(1),"MB",((Date.now()-t0)/1000).toFixed(0),"秒");process.exit(0);
