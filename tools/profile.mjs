// 1 コマの内訳を測る（描く所ごとの GPU の時間、音づくりと当たり判定の時間）。使い方: node tools/profile.mjs <flow|abyss> [幅x高さ] [画素の倍率]
// 描く命令のたびに 1 画素を読み戻して待つので、合計は実際のコマより少し長い
import{open,pageOf}from"./chrome.mjs";const[n="abyss",size="1440x810",dpr="2"]=process.argv.slice(2),[w,h]=size.split("x").map(Number),c=await open();
await c.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:+dpr,mobile:false});await c.send("Page.navigate",{url:pageOf(n)+"#hold"});await new Promise(r=>setTimeout(r,1500));
console.log(await c.js(`(async()=>{const px=new Uint8Array(4),wait=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px),pf=new Float32Array(4),T={},names=new Map([[map,"高さの表"],[face,"面"],[side,"側面"],[red,"線"],[dust,"粉"]]);let prog=null,rec=false,fb=null;
const up=gl.useProgram.bind(gl);gl.useProgram=p=>{prog=p;up(p)};const bf=gl.bindFramebuffer.bind(gl);gl.bindFramebuffer=(a,b)=>{fb=b;bf(a,b)};const sync=()=>fb?gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,pf):wait();
for(const k of["drawArrays","drawElements"]){const f=gl[k].bind(gl);gl[k]=(...a)=>{if(!rec)return f(...a);sync();const t=performance.now();f(...a);sync();const m=names.get(prog)??"ほか";(T[m]??=[]).push(performance.now()-t)}}
const out=[],med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},DPR=Math.min(2,devicePixelRatio);Object.assign(press,{x:0,y:.3,force:1});stir=1;for(let i=0;i<40;i++)ripple(1/120,.5,.6);
for(const t of[20,47,60,90]){shot(t,DPR);wait();for(const k in T)delete T[k];const all=[];for(let i=0;i<12;i++){rec=false;const a=performance.now();stir++;shot(t+i*.02,DPR);wait();all.push(performance.now()-a);rec=true;shot(t+i*.02,DPR)}rec=false;
  out.push(t+" 秒: 1 コマ "+med(all).toFixed(1)+" ms  "+Object.entries(T).map(([k,v])=>k+" "+(med(v)*v.length/12).toFixed(1)).join("  "))}
const time=(f,m=9)=>{const a=[];for(let i=0;i<m;i++){const t=performance.now();f(i);a.push(performance.now()-t)}return med(a).toFixed(1)+" (最大 "+Math.max(...a).toFixed(1)+")"},s=SHOW[NAME].at(60),x=new OfflineAudioContext(2,RATE*9,RATE);
out.push("膜 1 刻み "+time(()=>ripple(1/120,.5,.6),40)+" ms");out.push("音: 切り口 "+time(()=>deepCut(.5,s.a))+"  雲 "+time(i=>cloud(x,{layers:[{H:deepCut(.5,s.a),ratio:2.5,fc:700,slope:1.5,width:.05,gain:.05}],bands:[{f:150,w:.8,gain:.05}]},i))+"  当たり判定 "+time(()=>pick(innerWidth/2,innerHeight/2,s))+"  響きの準備 "+time(()=>tail(),2)+" ms");
out.push("画素 "+cv.width+"x"+cv.height+"  高さの表 "+HM+"  "+(gl.getExtension("WEBGL_debug_renderer_info")?gl.getParameter(37446):""));return out.join("\\n")})()`));console.log("誤り",c.errors);await c.close();process.exit(0);
