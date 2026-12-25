// 記事の図のもとになる絵と値を書き出す。並べるのは tools/figures.py。
// 使い方: node tools/figures.mjs <出力のフォルダ>。Chrome（macOS）が要る。輪と島は、作品の古い版の頁 records/endings/ を撮る
import{writeFileSync,mkdirSync}from"node:fs";import{join}from"node:path";import{fileURLToPath}from"node:url";import{open,pageOf}from"./chrome.mjs";
const out=process.argv[2];if(!out)throw Error("使い方: node tools/figures.mjs <出力のフォルダ>");mkdirSync(out,{recursive:true});
const root=fileURLToPath(new URL("../",import.meta.url)),sleep=ms=>new Promise(r=>setTimeout(r,ms)),png=async(c,f)=>writeFileSync(join(out,f),Buffer.from((await c.send("Page.captureScreenshot",{format:"png"})).data,"base64"));
const page=async(url,w,h,z)=>{const c=await open();await c.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:z,mobile:false});await c.send("Page.navigate",{url});await sleep(3000);return c};
const done=async c=>{if(c.errors.length)throw Error(c.errors.join("\n"));await c.close()};
/* 図 2: 操作盤の 5 つの状態。粒子は落ち着いた後の位置をそのまま読む */
const board={"grid-32":{V:-1,k:5,eps:0,exp:"common"},"grid-1024":{V:-1,k:10,eps:0,exp:"common"},"round":{V:-1,k:10,eps:.353,exp:"common"},"shallow-common":{V:1,k:10,eps:0,exp:"common"},"shallow-each":{V:1,k:10,eps:0,exp:"minmax"}};
const choice=async([id,s])=>{const c=await page(`file://${root}workbench.html?lang=en#${new URLSearchParams({scene:"relief",mode:"rule",A:0,...s,still:1})}`,900,600,2);await png(c,`board-${id}.png`);
  const v=JSON.parse(await c.js(`JSON.stringify({N:cur.N,f:cur.f,g:cur.g,eps:S.eps,level:cur.lv,hz:cur.C*BASE,power:cur.Cp*BASE,cut:[...cur.z],amp:[...cur.H.a].map((a,k)=>Math.hypot(a,cur.H.b[k])),x:[...tgt].filter((_,i)=>i%3===0).map(v=>+v.toFixed(4)),y:[...tgt].filter((_,i)=>i%3===2).map(v=>+v.toFixed(4))})`));await done(c);return[id,v]};
/* 図 3: 最後の場面の前の 2 つの案。言葉と操作の部品は隠す */
const old=async name=>{const c=await page(`file://${root}records/endings/${name}.html?lang=ja#piece=6`,1440,960,2);
  await c.js(`(async()=>{for(let i=0;ring<5;i++){if(i>30)throw Error("最後の場面へ進めない: ${name} ring="+ring);document.querySelector("#next").click();await new Promise(r=>setTimeout(r,200))}const s=document.createElement("style");s.textContent="header,nav,#side,#panel,#piece,#labels{visibility:hidden!important}";document.head.append(s)})()`);await sleep(8000);await png(c,name+".png");await done(c)};
/* 図 1: 作品のコマ */
const frames=async()=>{const c=await page(pageOf("abyss")+"#hold",1440,960,1);for(const t of[20,47,57,73,92,106]){const d=await c.js(`shot(${t});cv.toDataURL("image/png")`);writeFileSync(join(out,`piece-${String(t).padStart(3,"0")}.png`),Buffer.from(d.split(",")[1],"base64"))}await done(c)};
const[rows]=await Promise.all([Promise.all(Object.entries(board).map(choice)),old("ring"),old("island"),frames()]);
writeFileSync(join(out,"board.json"),JSON.stringify(Object.fromEntries(rows)));for(const[k,v]of rows)console.log(k,v.N,v.hz.toFixed(1),v.power.toFixed(1),v.level);process.exit(0);
