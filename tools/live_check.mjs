// 頁を実際の速さで動かし、コマの速さ・触れたときの反応・音が出ることを確かめる。使い方: node tools/live_check.mjs <flow|abyss|頁.html> [触れる直前の秒] [コマを置くフォルダか -] [幅x高さ]
import{writeFileSync}from"node:fs";import{open,pageOf}from"./chrome.mjs";const[n="flow",at="78",dir_="-",size="1440x810"]=process.argv.slice(2),dir=dir_==="-"?null:dir_,[w,h]=size.split("x").map(Number),c=await open(),nap=s=>new Promise(r=>setTimeout(r,s*1000));
await c.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:false});await c.send("Page.navigate",{url:pageOf(n)});await nap(1.5);
await c.js(`clock=${+at};window.F=[];{let l=0;const f=t=>{if(l)F.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)}0`);await nap(2);
const fps=async s=>{const v=await c.js(`(()=>{const a=F.splice(0).sort((x,y)=>x-y);return[1000*a.length/a.reduce((x,y)=>x+y,0),a[a.length*.95|0],a.at(-1)].map(v=>+v.toFixed(1))})()`);console.log(s,"平均 fps / 95% の間隔 ms / 最大 ms:",...v,"画の倍率",await c.js("quality.toFixed(1)+' '+cv.width+'x'+cv.height"))};
await fps("音なし");
/* 画面の面（GLSL）と、触れた所を探す式（JS の form）が同じ高さか */
console.log("面の高さの差の最大",await c.js(`(()=>{let m=0;for(const t of[20,56,66,90,110]){const s=soft(t);Object.assign(press,{x:.1,y:.2,force:1});stir=t;for(let i=0;i<40;i++)ripple(1/120,.5,.6);draw(t,s,s.y,[0,0],1);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);const b=new Float32Array(HM*HM*4);gl.readPixels(0,0,HM,HM,gl.RGBA,gl.FLOAT,b);gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(let i=0;i<400;i++){const x=(i*389+7)%HM,y=(i*611+13)%HM,X=((x+.5)/HM*2-1)*HM/(HM-1),Y=((y+.5)/HM*2-1)*HM/(HM-1),h=Math.max(FLOOR+.03,form(X,Y,s)+wave(X,Y));m=Math.max(m,Math.abs(h-b[4*(y*HM+x)]))}}press.force=0;skin.fill(0);sv.fill(0);stir=0;return m.toFixed(5)})()`));await c.js("F.length=0;0");const shot=async f=>{if(dir){const r=await c.send("Page.captureScreenshot",{format:"jpeg",quality:90});writeFileSync(`${dir}/${n}-${f}.jpg`,Buffer.from(r.data,"base64"))}};await shot("before");
const mouse=(type,x,y)=>c.send("Input.dispatchMouseEvent",{type,x,y,button:"left",buttons:type==="mouseReleased"?0:1,clickCount:1});
console.log("触れる前の音:",await c.js(`typeof ac==="undefined"||!ac?"なし":ac.state`));
/* 触れた瞬間に画面が止まる長さと、線が触れた所へ 9 割寄るまでの時間 */
await c.js(`window.D=[];for(const k of["onpointerdown","onpointermove"]){const f=cv[k];cv[k]=e=>{const t=performance.now();f(e);D.push([k,performance.now()-t]);if(k==="onpointerdown"&&!window.T0){T0=t;Y0=lineAt(soft(clock));const g=()=>{const y=lineAt(soft(clock));if(Math.abs(y-hy)<=.1*Math.abs(Y0-hy))T1=performance.now();else requestAnimationFrame(g)};requestAnimationFrame(g)}}}0`);
const X=x=>x*w/1440,Yy=y=>y*h/810;await mouse("mousePressed",X(780),Yy(560));await nap(.35);await shot("touch");
console.log("触れた所",await c.js("JSON.stringify([press.x.toFixed(2),press.y.toFixed(2),press.force.toFixed(2),ac.state])"));
await c.js(`window.an=ac.createAnalyser();an.fftSize=32768;out.connect(an);window.lv=()=>{const b=new Float32Array(32768);an.getFloatTimeDomainData(b);return+(20*Math.log10(Math.sqrt(b.reduce((s,v)=>s+v*v,0)/b.length)+1e-9)).toFixed(1)};0`);
await nap(.6);await c.js("F.length=0;0");
/* 4 秒間、押したまま動かし続ける */
for(let i=0,t=Date.now();Date.now()-t<4000;i++){const q=(Date.now()-t)/1000;await mouse("mouseMoved",X(780+200*Math.sin(q*2)),Yy(530+60*Math.sin(q*3.1)));await nap(.008)}await fps("引いている間");await shot("drag");await mouse("mouseReleased",X(780),Yy(500));
console.log("触れた瞬間に止まる ms",await c.js("D[0][1].toFixed(1)"),"動きの処理の最大 ms",await c.js("Math.max(...D.slice(1).map(v=>v[1])).toFixed(1)"),"線が 9 割寄るまで ms",await c.js("typeof T1==='undefined'?'届かない':(T1-T0).toFixed(0)"));const L=[];await c.js("F.length=0;0");for(let i=0;i<8;i++){await nap(1);L.push(await c.js("lv()"))}
console.log("音の大きさ dB（1 秒ごと）",...L);await fps("音あり");console.log("線の寄り",await c.js("pull[0].toFixed(2)"));
const t0=await c.js("turn[0][0]");await mouse("mousePressed",60,60);await mouse("mouseMoved",160,90);await mouse("mouseReleased",160,90);console.log("余白を引くと向きが変わる",t0,"→",(await nap(.5),await c.js("turn[0][0]")));
await c.js(`clock=SH.end-1;zero=null;0`);await nap(5);console.log("終わりから頭へ",await c.js("clock.toFixed(1)"),"音",await c.js("lv()"),"画面の文字",JSON.stringify(await c.js("document.body.innerText.trim()")));console.log("誤り",c.errors);await c.close();process.exit(c.errors.length?1:0);
