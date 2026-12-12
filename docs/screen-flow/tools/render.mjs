import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const OUT=process.argv[2]; const {W,H,sec}=JSON.parse(fs.readFileSync(OUT+'/prims.json','utf8'));
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--allow-file-access-from-files']});
const VH=Math.min(H,8000); const p=await b.newPage(); await p.setViewport({width:W,height:VH,deviceScaleFactor:1});
await p.goto('file:///'+path.resolve(OUT+'/flow.html').split(path.sep).join('/'),{waitUntil:'load'}); await new Promise(r=>setTimeout(r,2500));
if(process.argv[3]!=='quick'){ for(let y=0,k=0;y<H;y+=VH,k++){ await p.screenshot({path:`${OUT}/part-${k}.png`,clip:{x:0,y,width:W,height:Math.min(VH,H-y)}}); } }
const only=process.argv[3]==='quick'?[+process.argv[4]]:sec.map((_,i)=>i);
await p.setViewport({width:W,height:VH,deviceScaleFactor:2});
for(const i of only){ const s=sec[i]; await p.screenshot({path:`${OUT}/section-${i+1}.png`,clip:{x:0,y:s.top-10,width:W,height:s.height+20}}); }
if(process.argv[3]!=='quick'){ await p.setViewport({width:W,height:H,deviceScaleFactor:1}); await p.pdf({path:OUT+'/nithi-screen-flow-complete.pdf',width:W+'px',height:H+'px',printBackground:true,pageRanges:'1'}); }
await b.close();
