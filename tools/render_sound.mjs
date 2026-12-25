// 作品の音だけを WAV にする。使い方: node tools/render_sound.mjs <出力のフォルダ> [flow abyss]（2 つを同時に作る）
import{readFileSync,writeFileSync,mkdirSync}from"node:fs";import{open,wav}from"./chrome.mjs";
const[out,...names]=process.argv.slice(2);if(!out)throw Error("出力のフォルダが要る");mkdirSync(out,{recursive:true});const rd=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
await Promise.all((names.length?names:["flow","abyss"]).map(async n=>{const c=await open();await c.js(["core","voice","score"].map(f=>rd(`web/${f}.js`)).join("\n")+";0");const t=Date.now();
  const b=await c.bytes(`await (async()=>{const b=await whole(${JSON.stringify(n)}),L=b.getChannelData(0),R=b.getChannelData(1),x=new Int16Array(2*L.length);window.over=0;for(let i=0;i<L.length;i++){for(const[j,v]of[[0,L[i]],[1,R[i]]]){if(!Number.isFinite(v))throw Error("音が壊れている");if(Math.abs(v)>=1)window.over++;x[2*i+j]=Math.round(32767*Math.max(-1,Math.min(1,v)))}}return new Uint8Array(x.buffer)})()`);
  writeFileSync(`${out}/${n}.wav`,wav(b));console.log(n,"割れた標本",await c.js("over"),"誤り",c.errors.length,(Date.now()-t)/1000,"秒");await c.close()}));process.exit(0);
