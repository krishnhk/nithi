import fs from 'fs'; import puppeteer from 'puppeteer-core';
const OUT=process.argv[2]; const {W,H,P}=JSON.parse(fs.readFileSync(OUT+'/prims.json','utf8'));
const ids=[...new Set(P.filter(p=>p.t==='img').map(p=>p.id))];
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox']}); const pg=await b.newPage();
const imgs={};
for(const id of ids){ const d='data:image/jpeg;base64,'+fs.readFileSync('shots/'+id+'.jpg').toString('base64');
  imgs[id]=await pg.evaluate(async(d)=>{const i=new Image(); i.src=d; await i.decode(); const land=i.width>i.height; const w=land?844:390,h=land?390:844; const c=document.createElement('canvas'); c.width=w;c.height=h; c.getContext('2d').drawImage(i,0,0,w,h); return c.toDataURL('image/jpeg',0.8);},d); }
await b.close();
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
let n=2; const cells=[]; const RED='#e60000';
const cell=(style,x,y,w,h,v='')=>cells.push(`<mxCell id="c${n++}" value="${esc(v)}" style="${style}" vertex="1" parent="1"><mxGeometry x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" as="geometry"/></mxCell>`);
cell('rounded=0;fillColor=#dcdcdc;strokeColor=none;',0,0,W,H);
for(const p of P){
  if(p.t==='rect') cell(`rounded=1;arcSize=${Math.min(50,p.r/Math.min(p.w,p.h)*100).toFixed(0)};fillColor=${p.fill==='none'?'none':p.fill};strokeColor=${p.stroke==='none'?'none':p.stroke};strokeWidth=${p.sw||1};`,p.x,p.y,p.w,p.h);
  else if(p.t==='img') cell(`shape=image;aspect=fixed;imageAspect=0;image=${imgs[p.id].replace(';base64','')};`,p.x,p.y,p.w,p.h);
  else if(p.t==='circle') cell(`ellipse;fillColor=${p.fill};strokeColor=${p.stroke||'none'};strokeWidth=2;fontColor=${p.color||'#000000'};fontStyle=1;fontSize=${Math.round(p.d*0.45)};`,p.x,p.y,p.d,p.d,p.text||'');
  else if(p.t==='text'){ const lines=Math.max(1,Math.ceil(p.text.length*p.size*0.52/p.w)); cell(`text;html=1;whiteSpace=wrap;verticalAlign=top;align=${p.align||'left'};spacing=0;fontSize=${Math.round(p.size*0.8)};fontColor=${p.color};fontStyle=${(p.weight||400)>=600?1:0};${p.bg?'fillColor=#dcdcdc;':''}`,p.x,p.y,p.w,Math.ceil(lines*p.size*1.3)+4,p.text); }
  else if(p.t==='line'){ const q=p.pts, mid=q.slice(1,-1).map(a=>`<mxPoint x="${Math.round(a[0])}" y="${Math.round(a[1])}"/>`).join('');
    cells.push(`<mxCell id="c${n++}" style="endArrow=classic;endFill=1;html=1;rounded=0;strokeColor=${RED};strokeWidth=2.5;${p.dash?'dashed=1;dashPattern=3 7;':''}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${Math.round(q[0][0])}" y="${Math.round(q[0][1])}" as="sourcePoint"/><mxPoint x="${Math.round(q.at(-1)[0])}" y="${Math.round(q.at(-1)[1])}" as="targetPoint"/><Array as="points">${mid}</Array></mxGeometry></mxCell>`); }
}
const xml=`<mxfile host="app.diagrams.net"><diagram name="NITHI screen flow" id="nithi"><mxGraphModel dx="1400" dy="900" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" pageWidth="${W}" pageHeight="${H}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel></diagram></mxfile>`;
fs.writeFileSync(OUT+'/nithi-screen-flow.drawio',xml); console.log('drawio KB',Math.round(xml.length/1024),'cells',n);
