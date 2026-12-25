// 決めた時刻のコマを 1 枚ずつ書き出す（見て確かめるため）。使い方: node tools/shots.mjs <flow|abyss> <出力のフォルダ> <秒,秒,...> [幅x高さ]
import{writeFileSync,mkdirSync}from"node:fs";import{open,pageOf}from"./chrome.mjs";const[n,out,ts,size="960x540"]=process.argv.slice(2),[w,h]=size.split("x").map(Number);mkdirSync(out,{recursive:true});
const c=await open();await c.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:false});await c.send("Page.navigate",{url:pageOf(n)+"#hold"});await new Promise(r=>setTimeout(r,1500));
if(c.errors.length){console.error(c.errors.join("\n"));process.exit(1)}
for(const t of ts.split(",")){const d=await c.js(`shot(${+t});cv.toDataURL("image/jpeg",.92)`);writeFileSync(`${out}/${n}-${t.padStart(3,"0")}.jpg`,Buffer.from(d.split(",")[1],"base64"))}
console.log("誤り",c.errors.length);await c.close();process.exit(0);
